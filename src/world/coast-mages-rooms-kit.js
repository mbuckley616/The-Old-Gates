/* global THREE */
/* What the mages' three rooms are built with (Session 3731). They are round, and everything here is laid round a room's own
   middle: x east, z south, the floor at y 0, an angle `a` counted from the east toward the south, as the court outside has it
   (coast-hill-court.js), so the sun comes in at the window it should.

   `Round`       a mason for a round room: draws into a RoomMesher and makes solid from the same numbers
   `drum`        the wall, `n` flat faces, each a `wall` of the rooms' own light kit, with its windows and its door
   `seaGlass`    clear panes with the coast behind them: what is seen is worked out from the way one looks, so it stays where
                 it is as one walks past. No picture, nothing drawn out there
   `mirror`      what lies in still water: the room's own mesh laid upside down under the floor, seen through the pool
   Nothing here is a room, and nothing here knows of one */
import { whenBuilt } from './roomwork.js';
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { frame } from './ironhaven-garrison-kit.js';
import { RoomMesher, wall, glass, PANE, surface, SURF, DAY } from './ironhaven-rooms-light.js';

export const TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k;
export const HUE = { white: 0xe6dfcf, light: 0xd9d0bd, stone: 0xbfb49d, dark: 0x8b8474, blue: 0x2f4a63, night: 0x1c2f4c, sea: 0x3c6f78, gilt: 0xb58d4c, brass: 0x8d744c, wood: 0x7a5a3c, wood2: 0x5e432c, iron: 0x2b2d31, cloth: 0x3f6470 };
export const P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
export const yawOf = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));   /* a frame that looks at the middle */

export class Round {
  constructor(zone, seed, cell = 1) { this.M = new RoomMesher(seed, cell); this.zone = zone; this.K = frame(this.M, zone, true); this.K.at(0, 0, 0, 0); }
  ink(hex, surf = SURF.plain, jit = 0.04) { this.M.ink(hex, surf, jit); return this; }
  /* a flat ring looking up (or down), and an upright one looking out (or in) */
  ring(r0, r1, y, a0 = 0, a1 = TAU, n = 48, up = 1, k = 1) { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n); this.K.Q(P(a, r0, y), P(b, r0, y), P(b, r1, y), P(a, r1, y), [0, up, 0], k, k, k, k); } return this; }
  skirt(r, y0, y1, out = 1, a0 = 0, a1 = TAU, n = 48, r1 = r, k = 0.86) { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), c = (a + b) / 2; this.K.Q(P(a, r, y0), P(b, r, y0), P(b, r1, y1), P(a, r1, y1), [Math.cos(c) * out, 0, Math.sin(c) * out], k, k, 1, 1); } return this; }
  /* a turned thing; `out` -1 is one seen from inside (a dome over one's head) */
  turn(x, y, z, prof, seg = 24, out = 1, a0 = 0, a1 = TAU) {
    const M = this.M, n = prof.length, c = M.col, N = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1; return [dh / l * out, -dr / l * out]; });
    const put = (i, j) => { const a = lerp(a0, a1, j / seg), C = Math.cos(a), S = Math.sin(a), [r, h] = prof[i], [nr, ny] = N[i]; M.p.push(x + C * r, y + h, z + S * r); M.n.push(C * nr, ny, S * nr); M.c.push(c.r, c.g, c.b); M.s.push(M.surf, 0); };
    for (let i = 1; i < n; i++) for (let j = 0; j < seg; j++) { const q = out > 0 ? [[i - 1, j], [i, j], [i, j + 1], [i - 1, j], [i, j + 1], [i - 1, j + 1]] : [[i, j + 1], [i, j], [i - 1, j], [i - 1, j + 1], [i, j + 1], [i - 1, j]];
      const t = out > 0 ? [prof[i][0] > 1e-3, prof[i - 1][0] > 1e-3] : [prof[i][0] > 1e-3, prof[i - 1][0] > 1e-3]; if (t[0]) for (let k = 0; k < 3; k++) put(...q[k]); if (t[1]) for (let k = 3; k < 6; k++) put(...q[k]); }
    return this;
  }
  /* a hoop in any plane: `u` and `v` its two axes; `w` how thick */
  hoop(c, r, w, u, v, n = 40, w2 = w) { const at = (a) => [0, 1, 2].map((i) => c[i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r), s = this.M.cell; this.M.cell = 0; for (let i = 0; i < n; i++) this.tube(at(i / n * TAU), at((i + 1.04) / n * TAU), w, w2, 6); this.M.cell = s; return this; }
  tube(a, b, r0, r1 = r0, n = 6) { const s = this.M.cell; this.M.cell = 0; this.K.tube(a, b, r0, r1, n); this.M.cell = s; return this; }
  ball(x, y, z, r, seg = 12, rows = 8) { return this.turn(x, y, z, Array.from({ length: rows + 1 }, (_, i) => { const l = i / rows * Math.PI; return [Math.max(0, Math.sin(l) * r), -Math.cos(l) * r]; }), seg); }
  /* a sector of a ring: floor, or solid, by its two angles and radii */
  plate(a0, a1, r0, r1, y, high = false) { const a = (a0 + a1) / 2, d = (a1 - a0) / 2, r = (r0 + r1) / 2; return this.zone.floor(Math.cos(a) * r, Math.sin(a) * r, r1 * Math.tan(d) + 0.02, (r1 - r0) / 2, yawOf(a), y, high); }
  block(a0, a1, r0, r1, y0, y1) { const a = (a0 + a1) / 2, d = (a1 - a0) / 2, r = (r0 + r1) / 2; return this.zone.box(Math.cos(a) * r, Math.sin(a) * r, r1 * Math.tan(d) + 0.02, (r1 - r0) / 2, yawOf(a), y0, y1); }
  plates(a0, a1, n, r0, r1, y) { for (let i = 0; i < n; i++) this.plate(lerp(a0, a1, i / n), lerp(a0, a1, (i + 1) / n), r0, r1, y); return this; }
  blocks(a0, a1, n, r0, r1, y0, y1) { for (let i = 0; i < n; i++) this.block(lerp(a0, a1, i / n), lerp(a0, a1, (i + 1) / n), r0, r1, y0, y1); return this; }
  /* a rail of turned posts round part of a circle, solid */
  rail(r, y, a0, a1, n, { h = 0.95, hue = HUE.white, posts = 3, slope = 0 } = {}) {
    for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), ya = y + slope * (a - a0), yb = y + slope * (b - a0); this.ink(hue);
      for (const [lo, hi, w] of [[0, 0.1, 0.1], [h - 0.13, h, 0.12]]) { const q = (t, rr, yy, v) => P(t, rr, yy + v); this.K.Q(q(a, r - w, ya, hi), q(b, r - w, yb, hi), q(b, r + w, yb, hi), q(a, r + w, ya, hi), [0, 1, 0]); this.K.Q(q(a, r - w, ya, lo), q(b, r - w, yb, lo), q(b, r + w, yb, lo), q(a, r + w, ya, lo), [0, -1, 0], 0.6, 0.6, 0.6, 0.6); for (const o of [-1, 1]) this.K.Q(q(a, r + w * o, ya, lo), q(b, r + w * o, yb, lo), q(b, r + w * o, yb, hi), q(a, r + w * o, ya, hi), [Math.cos(a) * o, 0, Math.sin(a) * o]); }
      for (let k = 0; k < posts; k++) { const t = lerp(a, b, (k + 0.5) / posts), p = P(t, r, 0), yy = y + slope * (t - a0); this.turn(p[0], yy + 0.1, p[2], [[0.05, 0], [0.035, 0.1], [0.075, 0.28], [0.03, 0.55], [0.05, h - 0.24]], 6); }
      this.block(a, b, r - 0.1, r + 0.1, Math.min(ya, yb) - 0.2, Math.max(ya, yb) + h); }
    return this;
  }
}

/* The round wall: `n` faces, the first looking at `a0`. `wins(i, a)` gives a face its windows, `top` its height. Returns the panes */
export function drum(R, { r, n = 24, a0 = 0, lo = 0, top, wins, ink, trim, thick = 0.6, panes = [], foot = 0.9, skin = false }) {
  const hw = r * Math.tan(Math.PI / n) + 0.002;
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, p = P(a, r, 0); R.K.in(p[0], 0, p[2], yawOf(a), () => wall(R.K, { u0: -hw, u1: hw, lo, top, wins: wins(i, a) || [], thick, ink, trim, out: panes, foot })); }
  if (skin) { R.ink(HUE.stone); R.skirt(r + 0.5, lo - 0.3, lo + 1.7, -1, 0, TAU, n); }   /* a second skin outside the wall's foot: a sun's shadow begins a hand's breadth behind what throws it, and lit the foot of the wall */
  return panes;
}
/* a pair of leaves standing in an open face of the wall, shut; `w` across, `h` high, `d` back in the wall */
export function leaves(R, a, r, w, h, d, hue = 0x4a5f6b) {
  const p = P(a, r, 0); R.K.in(p[0], 0, p[2], yawOf(a), () => { const { K } = R; for (const s of [-1, 1]) { R.ink(hue, SURF.wood, 0.05); K.B(Math.min(0.01 * s, w / 2 * s), Math.max(0.01 * s, w / 2 * s), 0, h, -d - 0.1, -d, 1); R.ink(hue, SURF.plain, 0.03); for (const [y0, y1] of [[0.25, h * 0.36], [h * 0.42, h * 0.93]]) K.B(Math.min(0.14 * s, (w / 2 - 0.12) * s), Math.max(0.14 * s, (w / 2 - 0.12) * s), y0, y1, -d, -d + 0.035, 1); } R.ink(HUE.gilt); for (const s of [-1, 1]) K.B(Math.min(0.05 * s, 0.09 * s), Math.max(0.05 * s, 0.09 * s), h * 0.36, h * 0.42 + 0.12, -d, -d + 0.09, 1); K.solid(-w / 2 - 0.4, w / 2 + 0.4, -1, h + 1.4, -d - 0.8, -d); });
}
/* gilt and brass: the room's surface, and over it what polished metal shows of the room: the bright windows in a band about
   the middle, the pale dome above, the dark floor below, all by the hour */
export function metal(key, k = 1) {   /* `k` under 1: old brass, which shows less of it */
  const m = surface(key), own = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { own(sh, r); sh.fragmentShader = sh.fragmentShader.replace('outgoingLight += kEm', `{ vec3 v_ = normalize(cameraPosition - vWPos), n_ = normalize(vWN), r_ = reflect(-v_, n_); float a_ = atan(r_.z, r_.x), w_ = smoothstep(0.1, 0.95, 0.5 + 0.5 * cos(a_ * 3.0 + 0.6)) * smoothstep(-0.12, 0.08, r_.y) * smoothstep(0.75, 0.45, r_.y), f_ = pow(1.0 - clamp(dot(v_, n_), 0.0, 1.0), 4.0);
    vec3 e_ = uSkyIn * (0.12 + 0.75 * w_ + 0.16 * smoothstep(0.3, 0.9, r_.y)) + uLampCol * (0.05 + 0.5 * pow(max(0.5 + 0.5 * cos(a_ * 3.0 + 1.5), 0.0), 5.0) * smoothstep(0.3, 0.0, abs(r_.y))); outgoingLight = outgoingLight * ${(1 - 0.62 * k).toFixed(3)} + ${k.toFixed(2)} * mix(diffuseColor.rgb * 1.15, vec3(1.0, 0.95, 0.85), 0.04 + f_ * 0.45) * e_; }\n outgoingLight += 0.4 * kEm`); };
  m.customProgramCacheKey = () => 'ogmetal' + key + k; return m;
}
export const domeAt = (r, rise, y) => (x, z) => y + rise * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (r * r)));
export const domeProf = (r, rise, y, k0 = 0, k1 = Math.PI / 2, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(k0, k1, i / n); return [Math.cos(a) * r, y + Math.sin(a) * rise]; });

/* ---------------- the coast behind clear glass ----------------
   Colour by direction alone: the sky with its haze and clouds, the sea from the north round to the south-east with the sun
   on it, and inland the terraces and the long cliff, far and pale. First guesses at all their colours */
const FV = `uniform vec3 uPlayer; attribute vec4 mid; varying vec3 vP; varying vec2 vUv; varying vec3 vN; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; vUv = uv; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); ${PANE} }`;
export const SEEN = /* glsl */`
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return n2(p) * 0.55 + n2(p * 2.1 + 7.0) * 0.28 + n2(p * 4.3 + 3.0) * 0.17; }
vec3 coastSeen(vec3 d, vec3 day, vec3 sun, float lit, float t){
  float az = atan(d.z, d.x), up = max(d.y, 0.0), day1 = clamp(day.g, 0.0, 1.0); vec3 hor = day * vec3(0.86, 0.95, 1.0), zen = day * vec3(0.26, 0.45, 0.8);
  vec3 c = mix(hor, zen, 1.0 - pow(1.0 - min(up, 1.0), 3.2)); float cl = fb(d.xz / (up + 0.16) * 1.3 + t * 0.004); c = mix(c, day * vec3(1.12, 1.08, 1.02), smoothstep(0.5, 0.78, cl) * 0.75 * smoothstep(0.01, 0.12, up));
  float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.8, 0.5) * lit * (pow(s, 60.0) * 0.7 + pow(s, 6.0) * 0.12);
  if (day1 < 0.35) c += step(0.9985, h1(floor(vec2(az * 260.0, d.y * 260.0)))) * (0.35 - day1) * 1.4 * step(0.02, d.y);
  /* the sea */
  float wet = smoothstep(-1.75, -1.5, az) * (1.0 - smoothstep(0.7, 0.95, az)), dn = max(-d.y, 0.0), far = 0.07 / (dn + 0.004); vec3 w = mix(day * vec3(0.05, 0.2, 0.27), hor * vec3(0.55, 0.78, 0.85), exp(-dn * 9.0));
  float g = n2(vec2(az * 260.0, far * 34.0 + t * 0.35)); g = mix(g, 0.5, smoothstep(0.1, 0.4, dn)); w *= 0.86 + 0.28 * g; vec2 sd = normalize(sun.xz + 1e-4); float gl = (1.0 - smoothstep(0.12, 0.45, dn)) * pow(max(dot(normalize(d.xz + 1e-4), sd), 0.0), 26.0); w += vec3(1.0, 0.86, 0.6) * lit * gl * smoothstep(0.55, 0.95, g) * 1.3;
  /* the land: fields and roofs falling away below, the great cliff along the west */
  float cliff = 0.018 + 0.115 * smoothstep(1.7, 2.9, abs(az)) + 0.016 * fb(vec2(az * 9.0, 1.0)); vec3 near = day * mix(vec3(0.24, 0.27, 0.13), vec3(0.42, 0.33, 0.2), smoothstep(0.35, 0.65, n2(vec2(az * 40.0, far * 7.0)))); near = mix(near, day * vec3(0.5, 0.24, 0.14), step(0.8, h1(floor(vec2(az * 60.0, far * 9.0)))) * 0.7 * smoothstep(0.02, 0.12, dn));
  near = mix(near, day * vec3(0.3, 0.29, 0.17), smoothstep(0.15, 0.4, dn)); vec3 land = mix(near, hor * vec3(0.72, 0.8, 0.86), exp(-dn * 5.0) * 0.8); float ridge = (1.0 - wet) * step(d.y, cliff); vec3 rock = mix(hor * vec3(0.72, 0.76, 0.8), day * vec3(0.62, 0.52, 0.42), 0.35 + 0.25 * n2(vec2(az * 34.0, d.y * 50.0)));
  if (d.y > 0.0) c = mix(c, rock, ridge); else c = mix(land, w, wet); return c; }`;
const VIEW = { uDay: { value: null }, uDir: { value: null }, uSun: { value: 0 } };
/* `bar`: how far apart its glazing bars stand, across and up */
export function seaGlass(panes, name, { bar = [0.42, 0.62], gain = 0.8 } = {}) {
  const m = glass(panes, name); VIEW.uDay.value = DAY.col; VIEW.uDir.value = DAY.dir;
  m.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: FV, uniforms: { uPlayer: U.uPlayer, ...VIEW, uTime: U.uTime, uBar: { value: new THREE.Vector2(...bar) }, uGain: { value: gain } }, fragmentShader: `uniform vec3 uDay; uniform vec3 uDir; uniform float uSun; uniform float uTime; uniform vec2 uBar; uniform float uGain; varying vec3 vP; varying vec2 vUv; varying vec3 vN; ${SEEN}
    void main(){ vec3 d = normalize(vP - cameraPosition + 0.006 * vec3(n2(vUv * 9.0), n2(vUv * 9.0 + 5.0), 0.0)); if (vP.y < -0.5) d.y = -d.y; /* the window that lies in the water */ vec3 c = coastSeen(d, uDay, uDir, uSun, uTime) * uGain; c *= vec3(0.95, 1.0, 0.99);
      vec2 q = vec2(abs(fract(vUv.x / uBar.x) - 0.5), abs(fract(vUv.y / uBar.y) - 0.5)) * uBar, w = fwidth(vUv), e = smoothstep(uBar * 0.5 - 0.022 - w, uBar * 0.5 - 0.022 + w, q); float b = max(e.x, e.y) * clamp(1.2 - max(w.x, w.y) * 5.0, 0.25, 1.0);
      gl_FragColor = vec4(mix(c, uDay * 0.16 + 0.004, b), 1.0); }` });
  m.userData.tick = () => { VIEW.uSun.value = DAY.sun; }; return m;
}

/* ---------------- still water ----------------
   `of` meshes laid upside down about y = `y`. A corner keeps the light it has overhead (its normal is not turned), so the room
   in the water is as light as the room; only the corners' order is, to be seen from above */
export function mirror(of, y, name) {
  const g = new THREE.Group(); g.name = name;
  for (const m of of) { const q = m.geometry, b = new THREE.BufferGeometry(), I = q.index && q.index.array; for (const k in q.attributes) { const A = q.attributes[k], w = A.itemSize, n = I ? I.length : A.count, o = new Float32Array(n * w); const fill = () => { for (let i = 0; i < n; i++) { const t = i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i, s = I ? I[t] : t; for (let c = 0; c < w; c++) o[i * w + c] = A.array[s * w + c]; if (k === 'position') o[i * w + 1] = Math.min(y - 0.25, 2 * y - o[i * w + 1]); /* and never over the water: the wall goes down behind the floor, and its copy stood up through it */ } }; if (k === 'aLamp') whenBuilt((function* () { yield; fill(); })()); /* that light is itself laid when the room is built (world/roomwork.js) */ else fill(); b.setAttribute(k, new THREE.BufferAttribute(o, w)); }
    const r = new THREE.Mesh(b, m.material); r.name = name; r.castShadow = false; r.receiveShadow = false; r.matrixAutoUpdate = false; g.add(r); }
  return g;
}
/* the water over it: what it takes from the picture, deeper where one looks straight down, and a slow light on it */
export function still(r, y, name, { deep = [0.02, 0.09, 0.11], seg = 48 } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, seg), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uDay: VIEW.uDay, uDeep: { value: new THREE.Vector3(...deep) }, uR: { value: r } }, vertexShader: 'varying vec3 vP; varying vec2 vQ; void main(){ vQ = position.xy; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uDay; uniform vec3 uDeep; uniform float uR; varying vec3 vP; varying vec2 vQ; ${SEEN}
      void main(){ vec3 v = normalize(cameraPosition - vP); float f = pow(1.0 - clamp(v.y, 0.0, 1.0), 2.0), w = n2(vQ * 1.7 + uTime * 0.07) + n2(vQ * 2.9 - uTime * 0.05), l = smoothstep(0.03, 0.0, abs(w - 1.0)) * 0.1, e = smoothstep(uR - 0.16, uR, length(vQ)); gl_FragColor = vec4(uDeep * (0.3 + uDay.g) + uDay * l, mix(0.7, 0.3, f) + l + e * 0.25); }` }));
  VIEW.uDay.value = DAY.col; m.rotation.x = -Math.PI / 2; m.position.y = y; m.name = name; m.renderOrder = 2; m.castShadow = m.receiveShadow = false; return m;
}
/* a lamp of glass and brass on a wall's face or a post: what burns in it is drawn; its light is the room's (`lamps`) */
export function sconce(R, a, r, y, lamps, p = 0.9) { const q = P(a, r - 0.32, y), w = P(a, r, y - 0.1); R.ink(HUE.gilt); R.tube(w, P(a, r - 0.32, y - 0.16), 0.02, 0.02, 5); R.turn(q[0], y - 0.16, q[2], [[0.02, 0], [0.09, 0.03], [0.09, 0.05], [0.03, 0.06]], 8); R.ink(0xffc880, SURF.ember, 0); R.turn(q[0], y - 0.1, q[2], [[0.05, 0], [0.075, 0.09], [0.05, 0.2], [0, 0.24]], 8); R.ink(HUE.gilt); R.turn(q[0], y + 0.13, q[2], [[0.07, 0], [0.02, 0.06], [0, 0.1]], 8); lamps.push({ x: q[0], y, z: q[2], p }); }
export { G };
