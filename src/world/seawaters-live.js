/* global THREE */
// The five waters, as they are about you (Session 4173; where they lie and how the sea is drawn in them: world/seawaters.js). Each has a light, a swell and a sound:
//   the sky's own colours are turned by how far in one is (`paint`, asked by render/sky.js through `SEA.waters`), before the weather is laid over them, so day, night and rain are still themselves;
//   the swell is the sea's own five waves (`WAVES`, world/swell.js) let grow or lie down, so the water that is drawn, a body in it and the ship on it still ask one sum;
//   what is heard is the game's own sounds at their own times, and in the Hush nearly nothing: the wind itself goes.
//   One round of sky is drawn over the sky's (`airs`): the Drum's wall, which stands over the sea for ten minutes' sail, with its lightning; and the lights over the Floes by night.
// Nothing here is saved, met or harmful: lightning and ice are looked at.
import { G } from '../game/ctx.js';
import { FOG, HEAD, MURK, U } from '../render/shared.js';
import { weatherAt } from '../render/weather.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import { BED, SMALL, THINGS } from './seachart.js';
import { SURF } from './kit.js';
import { BANK } from './fogbank.js';
import { Swell, WAVES } from './swell.js';
import { IDS, WATERS, WATERS_GL, WATERS_U, offEdge, shoalBed, waterIn } from './seawaters.js';

/* how much of each of the sea's five waves, longest first, there is in each water. Bounds, not taste: in a stiff wind with her bow to them these still stay under her deck on every heading; the
   second and third, which she is too slow to climb, are what comes aboard (at 2 and 0.5 of them in the Long Blue the sea took a man off her foredeck) */
export const WAVE = { green: [0.4, 0.38, 0.45, 0.6, 0.7], blue: [2.1, 0.3, 0.3, 0.5, 0.7], drum: [1.3, 1, 0.9, 1.4, 1.4], hush: [0.07, 0.05, 0.03, 0.05, 0.1], floes: [0.4, 0.16, 0.04, 0.02, 0.02] };
const OWN = WAVES.map((w) => w.a);
/* near a place that stands in the sea its waves are no higher than they were: its landing, its floors and its rocks were built for those. Metres: where that is whole, and where it ends */
const KEEPS = [...Object.values(THINGS), ...Object.values(SMALL)], KEEP = [320, 950];

/* ---------------- the light ----------------
   each colour as its own hue times how bright the hour's is; `k`: how far it is turned to that. `sun`, `amb`, `fog`: times the hour's; `cover`: fewer clouds as it is more (past 1 none); `bank`: clouds heaped round the horizon */
const PAINT = {
  green: { zen: [0.2, 1.06, 2.15], hor: [0.74, 1.16, 1.24], amb: [0.78, 1.08, 1.06], k: 0.85, sun: 1.08, amb_: 1.08, fog: 0.75, cover: 0.62, disc: 1, bank: 0.85 },
  blue: { zen: [0.16, 0.55, 2.0], hor: [0.5, 0.92, 1.72], amb: [0.7, 0.98, 1.6], k: 0.9, sun: 1.06, amb_: 0.95, fog: 0.5, cover: 0.7, disc: 1, bank: 0.35 },
  drum: { zen: [0.13, 0.155, 0.17], hor: [0.19, 0.235, 0.225], amb: [0.45, 0.55, 0.58], glow: [0.06, 0.06, 0.06], cl: [0.085, 0.1, 0.105], cd: [0.08, 0.095, 0.11], k: 0.92, sun: 0.55, amb_: 0.72, fog: 0.9, cover: 0.3, disc: 0, bank: 0 },
  hush: { zen: [1.42, 1.5, 1.52], hor: [0.84, 0.87, 0.87], amb: [0.95, 1, 1.02], gnd: [1.5, 1.55, 1.5], glow: [0.16, 0.16, 0.155], cl: [0.6, 0.6, 0.6], cd: [1, 1, 1], sunc: [1, 1, 1], k: 1, sun: 0.13, amb_: 1.12, fog: 3.6, cover: 1.5, disc: 0, bank: 0 },
  floes: { zen: [0.42, 0.98, 1.85], hor: [1.28, 1.0, 0.66], glow: [1.75, 0.95, 0.3], amb: [0.78, 1, 1.4], sunc: [1.5, 0.95, 0.42], cl: [1.3, 1, 0.75], k: 0.75, sun: 1.15, amb_: 1.05, fog: 0.55, cover: 0.66, disc: 1.3, bank: 0.3 },
};
const COL = { zen: 'zen', hor: 'hor', amb: 'amb', gnd: 'gnd', glow: 'glow', cl: 'cl', cd: 'cd', sunc: 'sun' };
const own = { sun: 1, amb: 1, fog: 1, bank: 0, disc: 1 };

/* ---------------- the wall of the Drum, and the lights of the north ---------------- */
const UNI = { uFrom: { value: new THREE.Vector2(9, 0) }, uWall: WATERS_U.uWall, uBolt: { value: new THREE.Vector4(1, 0, 0, 0) }, uStroke: { value: new THREE.Vector4(1, 0, 0.1, 0) }, uNorth: WATERS_U.uNorth };
const VERT = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 5000.0 + cameraPosition, 1.0); gl_Position = p.xyww; }';
const FRAG = MURK + /* glsl */`
uniform sampler2D noiseTex; uniform float uTime, uWall, uNorth; uniform vec3 uHorizon, uCloudLit, uCloudDark, uSkyColor, uSunDir; uniform vec2 uFrom; uniform vec4 uBolt, uStroke; varying vec3 vDir;
void main(){
  vec3 dir = normalize(vDir), col = vec3(0.0); float a = 0.0, l = max(length(dir.xz), 1e-4), up = dir.y / l; vec2 h2 = dir.xz / l;
  if (uWall > 0.0 && dir.y > -0.06) {
    /* the round of the storm, met by a line from the eye: how near its middle the line goes by, and how far off it enters */
    vec2 R = vec2(${WATERS.drum.rx.toFixed(1)}, ${WATERS.drum.rz.toFixed(1)}), o = uFrom, d = h2 / R; float A = dot(d, d), B = dot(o, d), C = dot(o, o) - 1.0, q = sqrt(max(dot(o, o) - B * B / A, 0.0)), t = (-B - sqrt(max(B * B - A * C, 0.0))) / A;
    if (B < 0.0) {
      /* drawn on a sheet through the storm's middle that faces the eye, in metres: along it, and up. It is wider aloft than at its foot */
      float s = (o.x * d.y - o.y * d.x) / sqrt(A) * 2130.0, high = up * t; vec2 uv = vec2(s + uTime * 1.3, high - uTime * 0.9) * 0.00042; uv += 0.09 * (texture2D(noiseTex, uv * 0.8 + 0.2).rg - 0.5);
      vec2 tw = vec2(uSunDir.x * h2.y - uSunDir.z * h2.x > 0.0 ? -0.035 : 0.035, 0.05);
      float big = texture2D(noiseTex, uv * 0.55).r, mid = texture2D(noiseTex, uv * 1.5 + 0.3).g, sml = texture2D(noiseTex, uv * 4.1 + 0.6).b, puff = big * 0.62 + mid * 0.28 + sml * 0.1;
      float puff2 = texture2D(noiseTex, (uv + tw) * 0.55).r * 0.62 + texture2D(noiseTex, (uv + tw) * 1.5 + 0.3).g * 0.28 + texture2D(noiseTex, (uv + tw) * 4.1 + 0.6).b * 0.1;
      float aloft = smoothstep(450.0, 1900.0, high), slant = high * 0.00013, edge = 0.84 + 0.34 * aloft + (puff - 0.5) * (0.25 + 0.75 * aloft), top = 1750.0 + 2600.0 * (puff - 0.5) + 900.0 * (texture2D(noiseTex, vec2(s * 0.00016, 0.13)).r - 0.5) - 900.0 * smoothstep(0.55, 1.15, q);
      float soft = mix(0.11, 0.05, aloft), side = smoothstep(edge + soft, edge - soft, q), body = smoothstep(top + 130.0, top - 260.0, high);
      float foot = 1.0 - smoothstep(240.0, 620.0, high + (mid - 0.5) * 520.0), streak = texture2D(noiseTex, vec2(s * 0.0008 + slant, 0.4 + uTime * 0.004 + high * 0.00005)).g * 0.6 + texture2D(noiseTex, vec2(s * 0.0021 + slant * 2.0, 0.7 + uTime * 0.007 + high * 0.00012)).r * 0.4, lit = clamp((puff - puff2) * 7.0 + 0.4, 0.0, 1.0), crown = smoothstep(500.0, 2100.0, high + (puff - 0.5) * 800.0);
      vec3 dark = uCloudDark * vec3(0.058, 0.058, 0.062) + 0.0012, cloud = mix(dark, uCloudDark * vec3(0.32, 0.36, 0.43), lit * (0.16 + 0.84 * crown)); cloud += uCloudLit * 0.4 * crown * lit * lit; vec3 rain = mix(dark, uSkyColor * vec3(0.07, 0.065, 0.06), smoothstep(0.3, 0.75, streak));
      col = mix(cloud, rain, foot); col = mix(col, uHorizon * 0.5, (1.0 - exp(-t / 26000.0)) * (0.5 + 0.5 * smoothstep(700.0, 0.0, high)));
      a = side * body * uWall;
      if (uBolt.w > 0.0) { float c = dot(h2, uBolt.xy), w = exp(-(1.0 - c) * 130.0), s = h2.x * uBolt.y - h2.y * uBolt.x; col += vec3(0.5, 0.6, 1.0) * uBolt.w * w * (0.05 + 1.1 * puff * puff) * (1.0 - 0.75 * foot); }
    }
  }
  if (uStroke.w > 0.0) {
    /* the stroke itself: a line from the cloud to the sea that leans and forks */
    float c = dot(h2, uStroke.xy), s = h2.x * uStroke.y - h2.y * uStroke.x, y = up / uStroke.z; if (c > 0.0 && y > -0.05 && y < 1.0) { float k = uStroke.z, j = (texture2D(noiseTex, vec2(y * 0.11, uStroke.x * 7.0)).r - 0.5) * 0.9 + (texture2D(noiseTex, vec2(y * 0.5, uStroke.y * 5.0)).g - 0.5) * 0.3, f = j + (0.55 - y) * 0.7 * step(y, 0.55) + (texture2D(noiseTex, vec2(y * 0.3, 0.7)).b - 0.5) * 0.4 * step(y, 0.55); float w = max(0.0013, k * 0.012), m = abs(s - j * k), n = abs(s - f * k); float e = (smoothstep(w, w * 0.25, m) + 0.55 * smoothstep(w * 0.7, 0.0, n) * step(0.16, y) * step(y, 0.55)) + 0.22 * exp(-m / (w * 7.0)); col += vec3(0.85, 0.9, 1.0) * 3.2 * e * uStroke.w * smoothstep(1.0, 0.85, y); }
  }
  if (uNorth > 0.0 && dir.y > 0.02) {
    /* curtains that hang from high up, their feet sharp and their tops let go: the same fold asked at heights over one another */
    vec3 s = vec3(0.0); float was = 0.0; vec2 p0 = dir.xz / (dir.y + 0.16) * 0.16 + vec2(uTime * 0.0011, 0.0), sway = 0.1 * (texture2D(noiseTex, p0 * 0.7 + uTime * 0.0013).rg - 0.5); float here = smoothstep(0.36, 0.6, texture2D(noiseTex, p0 * 0.4 + 0.5).g);
    /* (fourteen heights, each begun a part of a step on by the place on the screen, or they show as steps) */
    float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    if (here > 0.0) for (int i = 0; i < 14; i++) { float z = (float(i) + j) / 14.0; vec2 p = (p0 + sway) * (1.0 + 0.5 * z); vec4 n = texture2D(noiseTex, p * vec2(0.55, 1.5) + 0.2); float fold = pow(max(1.0 - abs(n.r - 0.5) * 11.0, 0.0), 2.0) * (0.45 + 1.1 * texture2D(noiseTex, p * 5.0).b); was = mix(fold, was, 0.25); s += was * mix(vec3(0.05, 0.95, 0.42), vec3(0.42, 0.12, 0.72), smoothstep(0.2, 0.9, z)) * exp(-z * 2.1) * smoothstep(0.0, 0.06, z); }
    s *= 1.57 * here;
    col = col * a + s * 0.16 * uNorth * smoothstep(0.02, 0.2, dir.y); 
  } else col *= max(a, uWall > 0.0 ? a : 0.0) + (uStroke.w > 0.0 ? 1.0 - a : 0.0);
  float m = uMurk.w > 0.0 ? 1.0 - murkOn(dir, 1e5, uSunDir).a : 1.0; gl_FragColor = vec4(col * m, a * m); if (gl_FragColor.a + col.r + col.g + col.b < 0.002) discard;
}`;
function airs() {
  const q = G.sky.mat.uniforms, m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...UNI, uTime: U.uTime, noiseTex: U.noiseTex, uSkyColor: U.uSkyColor, uMurk: U.uMurk, uMurkB: U.uMurkB, uMurkC: U.uMurkC, uFogColor: U.uFogColor, uSunDir: q.uSunDir, uHorizon: q.uHorizon, uCloudLit: q.uCloudLit, uCloudDark: q.uCloudDark } });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); o.name = 'sea:airs'; o.frustumCulled = false; o.renderOrder = 1; o.visible = false; return o;
}
/* the floor of the Shoals, for one who goes under: from above it is painted in the water itself (render/water.js). A net that goes with the eye, its corners on the same places of the sea wherever it is */
const CELL = 7, N = 64;
function floor() {
  const g = new THREE.PlaneGeometry(CELL * N, CELL * N, N, N); g.rotateX(-Math.PI / 2); const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...WATERS_U, uSea: G.water.u.uSea },
    vertexShader: WATERS_GL + 'uniform vec2 uSea; varying vec3 vW; varying vec2 vAt; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xz + uSea; w.y = mix(' + BED.toFixed(1) + ', bedAt(vAt), smoothstep(0.0, 0.6, inGreen(vAt, 0.0))); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: HEAD + FOG + WATERS_GL + 'uniform sampler2D noiseTex; varying vec3 vW; varying vec2 vAt; void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); n *= sign(n.y); vec4 k = bedInk(vAt, noiseTex); float net = pow(max(1.0 - abs(texture2D(noiseTex, vAt * 0.06 + uTime * vec2(0.009, 0.006)).r - texture2D(noiseTex, vAt * 0.052 - uTime * vec2(0.007, 0.01)).g) * 4.0, 0.0), 3.0); k.rgb *= 0.72 + 0.56 * texture2D(noiseTex, vAt * 0.9).r * (0.6 + 0.8 * texture2D(noiseTex, vAt * 0.37).g) + 0.1; vec3 c = k.rgb * (uSkyColor * 0.9 + uSunColor * max(dot(n, uSunDir), 0.0) * (0.22 + 0.4 * net)) * vec3(0.5, 0.92, 0.84); gl_FragColor = vec4(applyFog(c, vW), 1.0); }' });
  const o = new THREE.Mesh(g, m); o.name = 'sea:shoalfloor'; o.frustumCulled = false; o.visible = false; return o;
}

/* ---------------- ice that stands up out of the Floes ---------------- */
/* tables and broken hills of it, far enough apart that one is always a thing by itself: from the Floes' middle [east, south, half as long, half as wide, high, turned, how broken] */
export const BERGS = [[-900, 260, 88, 46, 31, 0.5, 0.1], [520, -420, 60, 34, 40, 2.1, 0.7], [1380, 330, 112, 60, 26, 1.2, 0], [-1750, -250, 46, 30, 34, 0.1, 0.8], [2150, -180, 70, 40, 36, 2.7, 0.5], [60, 560, 30, 22, 17, 1.8, 0.9], [-300, -760, 130, 70, 33, 0.9, 0.05]];
export function buildBergs(thing) {
  BERGS.forEach(([x, z, a, b, h, yaw, rough], n) => thing('berg' + n, WATERS.floes.x + x, WATERS.floes.z + z, (M, Z) => {
    const R = rng('sea:berg:' + n), S = 30, c = Math.cos(yaw), s = Math.sin(yaw), gully = (i) => (i * 7 + n * 3) % 10 === 0, cut = Array.from({ length: S }, (_, i) => R.range(0.9, 1.06) * (gully(i) ? 0.87 : 1)), L = [[-7, 1.05], [-0.8, 1.0], [0.8, 0.94], [1.3, 1.0], [h * 0.36, 0.985], [h * 0.7, 0.97], [h * 0.93, 0.945], [h + 0.6, 0.88], [h + 1.6, 0.6]];
    const lean = [R.range(-1, 1) * rough * h * 0.5, R.range(-1, 1) * rough * h * 0.5], top = (u, v) => 1 - rough * clamp(0.5 + 0.6 * (u * Math.cos(n) + v * Math.sin(n)), 0, 0.8);
    const P = L.map(([y, k], j) => Array.from({ length: S }, (_, i) => { const w = i / S * Math.PI * 2, e = Math.pow(Math.abs(Math.cos(w)), 0.7) * Math.sign(Math.cos(w)), g = Math.pow(Math.abs(Math.sin(w)), 0.7) * Math.sign(Math.sin(w)), wall = j > 3 && j < 7, q = cut[i] * k * (1 + (j > 3 ? R.range(-0.022, 0.022) * (1 + 2 * rough) : 0)), u = e * a * q, v = g * b * q, Y = y > 1.5 ? (y + (wall ? R.range(-0.09, 0.09) * h : j === 7 ? R.range(-0.05, 0.03) * h * (0.4 + 2 * rough) : 0)) * top(e, g) : y, t = clamp(Y / h, 0, 1); return [u * c + v * s + lean[0] * t, Y, -u * s + v * c + lean[1] * t]; }));
    /* blue where the sea has washed it and deep in its clefts, white above */
    const ICE = [0x2f7f8c, 0x3f9aa6, 0x86c3d2, 0xa9d0de, 0xc3dce8, 0xd3e5ee, 0xe2edf4, 0xeef4f8]; M.at(0, 0, 0);
    for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < S; i++) { const k = (i + 1) % S; M.ink(j > 2 && j < 6 && gully(k) ? 0xb0d5e2 : ICE[j], SURF.plain, 0.03); M.quad(P[j][k], P[j][i], P[j + 1][i], P[j + 1][k]); }
    const T = P[L.length - 1], m = T.reduce((q, p) => [q[0] + p[0] / S, q[1] + p[1] / S, q[2] + p[2] / S], [0, 0, 0]); M.ink(0xf2f6f8, SURF.plain, 0.02); for (let i = 0; i < S; i++) M.tri(m, T[(i + 1) % S], T[i]);
    /* solid: as it is drawn, a stretch at a time along it */
    const W = 7; for (let i = 0; i < W; i++) { const u = (i + 0.5) / W * 2 - 1, half = b * 0.9 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), 0.5), px = u * a * 0.93, H = h * top(u, 0), X = px * c + lean[0] * 0.8, Q = -px * s + lean[1] * 0.8; if (half < 4) continue; Z.box(X, Q, a * 0.93 / W + 0.5, half, yaw, -8, H); Z.floor(X, Q, a * 0.93 / W + 0.5, half, yaw, H + 0.3); }
    return Math.max(a, b) * 1.15;
  }));
}

/* metres from a place in the world to the nearest of them, as the crow flies to its middle */
function offBerg(x, z) { let m = 1e9; for (const [bx, bz, a, b, , yaw] of BERGS) { const dx = x - WATERS.floes.x - bx, dz = z - WATERS.floes.z - bz, c = Math.cos(yaw), s = Math.sin(yaw), d = Math.hypot(dx, dz), k = Math.hypot((dx * c - dz * s) / (a * 1.22), (dx * s + dz * c) / (b * 1.22)); m = Math.min(m, k <= 1 ? 0 : d * (1 - 1 / k)); } return m; }
/* the small ice lies thick about a hill of it and takes the way off a ship that comes at one: she touches it at a walk, which costs her nothing (`HURT.from`, world/hull.js). Until ice is to hurt her (the brief of the Floes' own places), this is why it does not */
const SOFT = { at: 1.8, per: 0.22, bow: 13 };
function brash(X, Z) { const s = G.sail; if (!s || !s.on || s.zone !== 'sea' || s.v <= SOFT.at) return; const x = X + s.fx * SOFT.bow, z = Z + s.fz * SOFT.bow, d = offBerg(x, z); if (d < 60 && offBerg(x + s.fx * 3, z + s.fz * 3) < d + 0.01) s.v = Math.min(s.v, SOFT.at + d * SOFT.per); }

/* ---------------- what is heard ----------------
   [the sound, how often (seconds, from and to), how loud, how high or low, how far off (metres, from and to), how high up]: the game's own, by its own names */
const HEARD = {
  green: [['gull', 2.5, 7, 0.5, 1.75, 14, 60, 12], ['gull', 6, 15, 0.35, 1.5, 40, 90, 20], ['ship_slap', 5, 11, 0.4, 0.8, 6, 16, 0]],
  blue: [['timber_groan', 5, 11, 0.55, 0.85, 3, 10, 1], ['ship_creak', 3, 8, 0.5, 0.9, 3, 9, 2], ['ship_canvas', 9, 20, 0.5, 0.8, 5, 11, 12]],
  drum: [['ship_slap', 2, 5, 0.9, 0.6, 4, 12, 0], ['timber_groan', 4, 9, 0.7, 0.75, 3, 9, 1]],
  hush: [['ship_creak', 14, 30, 0.35, 1.05, 4, 10, 2], ['fog_lap', 9, 20, 0.35, 1, 4, 12, 0], ['fog_bell', 34, 70, 0.28, 0.9, 90, 190, 2]],
  floes: [['mark_ice_far', 7, 18, 0.6, 0.9, 40, 150, 0], ['mark_ice_groan', 11, 26, 0.5, 0.85, 20, 90, 0], ['mark_ice_crack', 8, 19, 0.4, 1, 10, 40, 0]],
};
const _p = { x: 0, y: 0, z: 0 }, zero = () => Object.fromEntries(IDS.map((id) => [id, 0]));

export const Waters = {
  w: zero(), low: 0, calm: 1, force: null, still: 0, next: 4, flash: 0, rolls: [], off: false,
  build(root) { for (const id in HEARD) HEARD[id].forEach((q) => { q.at = q[1] + Math.random() * (q[2] - q[1]); }); this.root = root; root.add(this.airs = airs(), this.floor = floor()); for (const o of [this.airs, this.floor]) { o.visible = true; for (const _ of G.post.warm(o, G.camera, G.scene)); o.visible = false; if (o.parent !== root) root.add(o); } },
  /* the ground at a place in the world (world/sea.js, `rough`) */
  bed: (x, z) => shoalBed(x, z, BED),
  /* where the player is, in the world */
  at() { const o = this.origin || [0, 0], p = G.player.pos; return [p.x + o[0], p.z + o[1]]; },
  /* how far in each water the player is; asked every step, and by the light */
  weigh() {
    const on = !this.off && G.zone === 'sea' && !!this.origin, [X, Z] = on ? this.at() : [0, 0]; for (const id of IDS) this.w[id] = on ? waterIn(id, X, Z) : 0;
    this.low = on ? waterIn('floes', X, Z, 1700) : 0;   /* the sun goes down the sky over three minutes, not one */
    this.calm = on ? smooth(BANK.r * 0.5, BANK.r, Math.hypot(X - THINGS.fog.x, Z - THINGS.fog.z)) : 1;   /* the fog that stays is the Hush's middle and keeps its own light */
    return on;
  },
  /* once a step, after the ship has moved (`Seas.update`): `dt` seconds */
  step(dt, origin) {
    this.origin = origin; const on = this.weigh(); if (!on && this.still) G.still = this.still = 0; const w = this.w, [X, Z] = on ? this.at() : [0, 0];
    let near = 1; if (on) for (const q of KEEPS) near = Math.min(near, smooth(KEEP[0], KEEP[1], Math.hypot(X - q.x, Z - q.z)));
    WAVES.forEach((v, i) => { let m = 1; for (const id of IDS) m += w[id] * (WAVE[id][i] - 1); v.a = OWN[i] * (m > 1 ? lerp(1, m, near) : m); });
    if (w.floes > 0 && G.sail) brash(G.sail.x + origin[0], G.sail.z + origin[1]); this.storm(dt, on, X, Z); if (on && dt > 0) this.hear(dt); this.draw(on, X, Z);
  },
  /* the Drum's weather, laid over the day's own and taken off again; and its lightning. Another's hand on the weather is left alone */
  storm(dt, on, X, Z) {
    const k = this.w.drum, W = G.weather; if (W && (!W.force || W.force === this.force)) { if (k > 0.002) { const q = weatherAt(G.S.w.day || 1, G.sky.hour), s = smooth(0, 0.75, k); W.force = this.force = { rain: Math.max(q.rain, 0.85 * smooth(0.25, 1, k)), cloud: Math.max(q.cloud, s), mist: q.mist * (1 - s), wet: Math.max(q.wet, s) }; } else if (this.force) { W.force = this.force = null; } } else this.force = null;
    const far = on ? offEdge('drum', X, Z) : 1e9; this.flash = Math.max(0, this.flash - dt * (this.flash > 0.5 ? 6 : 2.2)); UNI.uStroke.value.w = Math.max(0, UNI.uStroke.value.w - dt * 3.6); UNI.uBolt.value.w = Math.max(0, UNI.uBolt.value.w - dt * 2.4);
    if (far < 9000 && (this.next -= dt) <= 0) {
      this.next = (far > 3000 ? 4 : 3) + Math.random() * 7; const q = WATERS.drum, into = k > 0.3, a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.85, d0 = into ? 500 + Math.random() * 1500 : 0, x = into ? X + Math.cos(a) * d0 : q.x + Math.cos(a) * r * q.rx, z = into ? Z + Math.sin(a) * d0 : q.z + Math.sin(a) * r * q.rz; this.strike(x - X, z - Z);
    }
    for (const q of this.rolls) q.t += dt; this.rolls = this.rolls.filter((q) => q.t < q.wait + 8);
    let v = 0; for (const q of this.rolls) { const t = q.t - q.wait; if (t < 0) continue; if (!q.said) { q.said = true; if (q.d < 1400) { _p.x = G.player.pos.x + q.x / q.d * 30; _p.y = 20; _p.z = G.player.pos.z + q.z / q.d * 30; G.sound?.play('ship_rock', { at: _p, vol: 1.1 * (1 - q.d / 1900), pitch: 0.3, carry: [60, 240] }); } } v = Math.max(v, q.vol * smooth(0, 0.25 + q.d / 4000, t) * Math.pow(Math.max(0, 1 - t / 8), 1.6) * (0.6 + 0.4 * Math.sin(t * 5.3 + q.d) * Math.sin(t * 2.1))); }
    if (v > 0.004 && on) G.sound?.hold('lv_rumble', v * (1 - 0.8 * this.w.hush) * (1 - this.w.floes), 0.15);   /* thunder, out of what the game has: a great low roll that is let up and dies away, as late as it is far */
  },
  /* lightning, this far from the player. What is drawn of it is where it is; the sound comes as long after as it is far off, as it does */
  strike(x, z) { const d = Math.hypot(x, z) || 1; UNI.uBolt.value.set(x / d, z / d, 0, d > 4000 ? 0.9 : 1.1); if (Math.random() < 0.7) UNI.uStroke.value.set(x / d, z / d, clamp(1000 / d, 0.07, 1.3), 1); this.flash = clamp(900 / d, 0, 1) * this.w.drum; this.rolls.push({ x, z, d, t: 0, wait: d / 340, vol: 0.85 / (1 + d / 1900) }); if (this.rolls.length > 6) this.rolls.shift(); },
  hear(dt) { for (const id in HEARD) { const k = this.w[id]; if (k < 0.15) continue; for (const q of HEARD[id]) if ((q.at -= dt) <= 0) { q.at = q[1] + Math.random() * (q[2] - q[1]); const a = Math.random() * Math.PI * 2, r = q[5] + Math.random() * (q[6] - q[5]), p = G.player.pos; _p.x = p.x + Math.cos(a) * r; _p.y = p.y + q[7] * (0.6 + 0.8 * Math.random()); _p.z = p.z + Math.sin(a) * r; if (q[0] === 'gull' && U.uNight.value > 0.6) continue; G.sound?.play(q[0], { at: _p, vol: q[3] * smooth(0.1, 0.7, k), pitch: q[4] * (0.92 + Math.random() * 0.16), carry: [70, 260] }); } } },
  /* what the sea's beds are told (`SEA.heard`, game/play.js, asked just before they are mixed): far surf on the reefs, the roar of the Drum; and in the Hush and among ice the wind goes down */
  heard() { const w = this.w; G.airless = Math.max(G.airless || 0, 0.92 * w.hush * this.calm, 0.55 * w.floes, 0.45 * w.green); G.still = this.still = Math.min(1, w.green + w.blue + w.drum + w.hush + w.floes) /* (no bird of the woods sings out here: the sea has gulls) */; return { river: 0, falls: clamp(0.16 * w.green + 0.42 * w.drum + 0.1 * w.blue, 0, 1) }; },
  draw(on, X, Z) {
    if (!this.airs) return; const q = WATERS.drum, far = on ? offEdge('drum', X, Z) : 1e9; let a = (X - q.x) / q.rx, b = (Z - q.z) / q.rz; const l = Math.hypot(a, b) || 1; if (l < 1.05) { a *= 1.05 / l; b *= 1.05 / l; } UNI.uFrom.value.set(a, b);
    UNI.uWall.value = on ? smooth(10500, 7600, far) * (1 - smooth(0.25, 0.95, this.w.drum)) : 0; const n = on ? this.w.floes * smooth(0.55, 0.95, U.uNight.value) * (1 - 0.9 * (G.weather ? G.weather.now.cloud : 0)) : 0; WATERS_U.uNorth.value = n; WATERS_U.uFlash.value = on ? this.flash * 0.5 : 0;
    this.airs.visible = on && (UNI.uWall.value > 0.003 || n > 0.003 || UNI.uStroke.value.w > 0.01);
    const eye = G.camera.position, o = this.origin; this.floor.visible = on && this.w.green > 0.01 && eye.y < Swell.at(eye.x, eye.z) + 0.3; if (this.floor.visible) this.floor.position.set(Math.round((eye.x + o[0]) / CELL) * CELL - o[0], 0, Math.round((eye.z + o[1]) / CELL) * CELL - o[1]);
  },
  /* ---------------- asked by render/sky.js, each frame, before the day's light is worked out ---------------- */
  /* among the Floes the sun never climbs: it goes round low in the south, and is gold all day */
  sun(d) { this.weigh(); const k = this.low; if (k <= 0 || d.y <= 0.1) return; const y = lerp(d.y, 0.1 + 0.07 * Math.min(1, (d.y - 0.1) * 1.6), k), h = Math.hypot(d.x, d.z) || 1, s = Math.sqrt(1 - y * y) / h; d.x *= s; d.z *= s; d.y = y; },
  paint(sky, k, e) {
    const w = this.w; own.sun = own.amb = own.fog = own.disc = 1; own.bank = 0; let cover = 0.5 - 0.17 * (U.uCorrupt.value || 0), moved = false;
    for (const id of IDS) {
      const q = PAINT[id], v = w[id] * (id === 'hush' ? this.calm : 1); if (v <= 0) continue; moved = true; const t = v * q.k;
      for (const n in COL) { const to = q[n]; if (!to) continue; const c = k[COL[n]], L = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; for (let i = 0; i < 3; i++) c[i] = lerp(c[i], L * to[i], t); }
      own.sun *= lerp(1, q.sun, v); own.amb *= lerp(1, q.amb_, v); own.fog *= lerp(1, q.fog, v); own.disc *= lerp(1, q.disc, v); own.bank += q.bank * v * smooth(-0.05, 0.1, e); cover = lerp(cover, q.cover, v);
    }
    if (this.flash > 0) { const g = this.flash; k.zen[0] += 0.22 * g; k.zen[1] += 0.26 * g; k.zen[2] += 0.36 * g; k.hor[0] += 0.3 * g; k.hor[1] += 0.34 * g; k.hor[2] += 0.44 * g; own.amb *= 1 + 1.2 * g; }
    if (moved) sky.cover = cover; own.bank = clamp(own.bank, 0, 1); return own;
  },
};
