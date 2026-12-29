/* global THREE */
// The drowned town as something that goes on (Session 3818; world/seatown.js built it): how it is seen through the water, its weed and its fish, the
// mill that still goes round, the bell on the tower and the one that answers it, the room with air in it, the two chests, the gulls, and the rope a ship is tied up with.
//   All of it is kept in the tower's own numbers, which are the sea's while a ship is near (`Town.pinned`; game/crossing.js moves them there), and is put away while they are not.
//   Nothing here is remembered but the chests: a rope is cast off when she sails, and a bell stops.
import { SHIP, half, railY } from './ship.js';
import { BERTHS, Gangway } from './gangway.js';
import { G, say } from '../game/ctx.js';
import { KIT } from '../core/audio.js';
import { townSounds } from '../core/townsounds.js';
import { addSpot, after, fadeTo } from '../game/play.js';
import { Input } from '../core/input.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { under } from './under.js';
import { GLOWS } from './cavedark.js';
import { gloomVolume } from '../render/gloom.js';
import { perch } from '../render/perched.js';
import { U, lambert } from '../render/shared.js';
import { Mesher, SURF, kitMaterial, makeKitMaterial } from './kit.js';
import { Swell } from './swell.js';
import { HALTS } from './seatown-rocks.js';
import { GLOW, roomBits } from './seatown-room.js';
import { SPIRE, STONE, W, YAW as LEANS } from './seaspire.js';
import { earnStone } from '../game/earned.js';
import { THINGS } from './seachart.js';
import { SeaDead } from './sea-dead.js'; import { Roofs } from './seatown-roofs.js'; import { LIES, Lane, SLEEP, mid } from './seatown-lane.js'; import { outside } from './seatown-ring.js';   /* those who drowned here (Session 3825) */
import { flag, setFlag } from '../game/state.js';
import { LURE, Lure } from './sea-dead-lure.js';
import { AIR, CAMP, FOOT, MIDDLE, MILL, SPOTS, TOP, YAW, at, bedAt, roofsAt } from './seatown.js';
import { Rope } from './ropes.js';
import { angDelta, clamp, damp, lerp, rng, smooth } from '../core/util.js';

townSounds(KIT.def, KIT);
const V3 = THREE.Vector3, _v = new V3(), _q = new V3(), _m = new THREE.Matrix4(), _o = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _t = new THREE.Quaternion(), _s = new V3();
const D = Math.PI / 180, DX = 0.6, DZ = 0.8;   /* down the slide */

/* ---------------- seen through the water ----------------
   A stuff that lies under the sea is seen from over it as clear water shows it: raised, for water looks shallower than it is; losing its red first and then the rest, by how
   far the light has come down to it and back up to the eye; with the net of light the ripples throw moving on whatever faces up. From under it, none of that: fx/underwater.js has the whole picture then */
const RAISE = 0.8;
const SEEN = /* glsl */`if (vWPos.y < 0.0) {
  vec3 up_ = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; float face_ = dot(normal, up_), n_ = texture2D(noiseTex, vWPos.xz * 0.037 + vWPos.y * 0.011).r, n2_ = texture2D(noiseTex, vWPos.xz * 0.31 + vWPos.y * 0.07).g;
  float grown = smoothstep(0.1, 0.85, face_) * smoothstep(0.32, 0.72, n_ + (n2_ - 0.5) * 0.5) * GROWN; float l_ = dot(gl_FragColor.rgb, vec3(0.35, 0.5, 0.15));
  if (vWPos.y < AIRY || length(vWPos.xz - AIRXZ) > 4.4) gl_FragColor.rgb = mix(gl_FragColor.rgb, l_ * vec3(0.62, 0.72, 0.36), grown * 0.72);   /* (but not in the dry room) */
  if (cameraPosition.y > 0.0) {
    float deep = -vWPos.y; vec3 V_ = normalize(vec3(cameraPosition.x, cameraPosition.y, cameraPosition.z) - vec3(vWPos.x, vWPos.y * RAISE, vWPos.z)); float path = deep / sqrt(1.0 - (1.0 - V_.y * V_.y) / 1.77);
    vec2 g_ = vWPos.xz + uSunDir.xz / max(uSunDir.y, 0.35) * deep * 0.7; float a_ = texture2D(noiseTex, g_ * 0.031 + uTime * vec2(0.0062, 0.0041)).r, b_ = texture2D(noiseTex, g_ * 0.037 - uTime * vec2(0.0049, 0.0067)).g, net_ = clamp(1.0 - abs(a_ - b_) * 6.0, 0.0, 1.0);
    gl_FragColor.rgb *= 1.0 + smoothstep(0.1, 0.8, face_) * exp(-deep * 0.05) * (net_ * net_ * 0.85 - 0.18) * (1.0 - uNight_) * (1.0 - uCloud * 0.8);
    vec3 lit_ = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28, body_ = vec3(0.016, 0.06, 0.085) * lit_, near_ = vec3(0.04, 0.096, 0.092) * lit_;
    gl_FragColor.rgb = gl_FragColor.rgb * exp(-(path + deep * 0.35) * vec3(0.074, 0.026, 0.031)) * 1.1 + mix(near_, body_, 1.0 - exp(-path * 0.055)) * (1.0 - exp(-path * 0.047));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15))) * vec3(0.85, 1.0, 0.98), uCloud * 0.45);
  }
}
`;
const PIN = { value: 0 };
export function sunk(mat, grown = 1) {
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + ':sunk' + grown; mat.onBeforeCompile = (sh, r) => {
    was.call(mat, sh, r); const f = sh.fragmentShader; sh.uniforms.uNight_ = U.uNight; if (!sh.uniforms.noiseTex) sh.uniforms.noiseTex = U.noiseTex;
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif (cameraPosition.y > 0.0) { vec4 w_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w_ = instanceMatrix * w_;\n#endif\n float y_ = (modelMatrix * w_).y; if (y_ < 0.0) { mvPosition.xyz += viewMatrix[1].xyz * (y_ * (' + (RAISE - 1).toFixed(3) + ')); gl_Position = projectionMatrix * mvPosition; } }\n');
    /* the two houses one goes in to are dark within their walls as they are drawn (render/gloom.js knows no box that is turned: what it is told of them is a round, for whoever is in them) */
    const box = (q, ha, hb, top, k) => `{ vec2 d = p.xz - vec2(${q[0].toFixed(2)}, ${q[1].toFixed(2)}); if (abs(dot(d, vec2(0.6, 0.8))) < ${ha.toFixed(2)} && abs(dot(d, vec2(-0.8, 0.6))) < ${hb.toFixed(2)} && p.y < ${top.toFixed(2)}) return ${k.toFixed(2)}; }`;
    const C = at(72.5, 12); sh.uniforms.uPin = PIN; sh.fragmentShader = f.replace('void main() {', `uniform float uPin; float dark_(vec3 p, float up_) { if (uPin < 0.5) return 0.0; ${box([AIR.x, AIR.z], 3.3, 3.5, AIR.level + AIR.high, 0.86)} ${box(C, 3.6, 4.2, bedAt(...C) + 7, 0.7)} return 0.0; }\n#define gloomAt dark_\nvoid main() {`).replace('#include <common>', '#include <common>\nuniform float uNight_;\n' + (/uniform sampler2D noiseTex/.test(f) ? '' : 'uniform sampler2D noiseTex;\n')).replace('gl_FragColor.rgb = mix(applyFog(', SEEN.replace('GROWN', grown.toFixed(2)).replace('AIRY', (AIR.level - 0.2).toFixed(2)).replace('AIRXZ', `vec2(${AIR.x.toFixed(2)}, ${AIR.z.toFixed(2)})`).replace('RAISE', RAISE.toFixed(3)) + 'gl_FragColor.rgb = mix(applyFog(');
  };
  return mat;
}

/* ---------------- weed ---------------- */
function weed() {
  const P = [], C = [], S = [], I = [], R = rng('sea:town:weed'), INK = [[0.13, 0.135, 0.035], [0.17, 0.125, 0.035], [0.1, 0.14, 0.05], [0.2, 0.155, 0.05]];
  const strand = (x, y, z, tall, wide, yaw, col, ph) => { const n = Math.max(3, Math.min(8, Math.round(tall / 0.7))), c = Math.cos(yaw) * wide, s = Math.sin(yaw) * wide, b = P.length / 3, k = Math.pow(tall, 0.62); for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82)) * (i % 2 ? 1 : 0.72), sh = 0.6 + 0.8 * u; for (const q of [-1, 1]) { P.push(x + c * w * q, y + tall * u, z + s * w * q); C.push(col[0] * sh, col[1] * sh, col[2] * sh); S.push(u * k, ph); } if (i) { const o = b + i * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); } } };
  const inside = (x, z) => [[60, -10.5, 4.4, 4.6], [72.5, 12, 4.7, 5.3], [43, 20, 6, 5]].some(([u, v, a, b]) => Math.abs(x * DX + z * DZ - u) < a && Math.abs(z * DX - x * DZ - v) < b);
  const clump = (x, y, z, n, tall, r) => { if (inside(x, z)) return; const col = R.pick(INK), ph = x * 0.12 + z * 0.09, most = TOP - 0.35 - y; if (most < 0.6) return; for (let i = 0; i < n; i++) { const a = R() * 6.28, q = R() * r; strand(x + Math.cos(a) * q, y - 0.1, z + Math.sin(a) * q, Math.min(most, tall * R.range(0.55, 1.1)), R.range(0.1, 0.22), R() * 3.14, col, ph + R() * 0.7); } };
  for (const [x, z, eave, , ha, hb] of roofsAt()) for (let i = 0; i < 2; i++) { const a = R() < 0.5 ? -1 : 1, b = R() < 0.5 ? -1 : 1, c = Math.cos(YAW), s = Math.sin(YAW), la = a * (ha + 0.5), lb = b * (hb + 0.7) * R.range(0.4, 1.1), X = x + la * c + lb * s, Z = z - la * s + lb * c; clump(X, bedAt(X, Z), Z, R.int ? 6 : 6, R.range(2.5, 7), 0.8); if (R() < 0.4) clump(x, eave, z, 3, 1.4, ha * 0.5); }
  for (let i = 0; i < 120; i++) { const u = R.range(-45, 100), v = R.range(-55, 55); if (Math.abs(v) < 4 && u > 24 && u < 84) continue; if (u > 28 && u < 53 && Math.abs(v) < 14) continue; const [x, z] = at(u, v), y = bedAt(x, z); if (y === null || y < -22) continue; clump(x, y, z, 5, R.range(1.2, 6.5), 1); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const [x, z] = at(i * 1.9 - 4, s * 5.2); clump(x, FOOT, z, 5, 5.5, 0.6); }
  const g = new THREE.BufferGeometry(), nn = new Float32Array(P.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, sunk(lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'town:weed', vpars: 'attribute vec2 aSway;', vmain: `{ float ph = aSway.y + uTime * 0.7, k = aSway.x; transformed.x += (sin(ph) * 0.32 + 0.2) * k * k + sin(ph * 2.3 + k * 2.0) * 0.05 * k; transformed.z += (cos(ph * 0.83 + 1.0) * 0.24 + 0.24) * k * k; transformed.y -= 0.05 * k * k; }` }), 0)); m.name = 'sea:town:weed'; m.receiveShadow = true; return m;
}

/* ---------------- fish, in three shoals that turn together ---------------- */
const EACH = 80, SHOALS = [{ c: at(41, 0), r: 7.5, y: -7.4, v: 0.16 }, { c: at(4, 2), r: 21, y: -4.2, v: -0.085 }, { c: at(91, -4), r: 11, y: -12, v: 0.12 }];
class Shoals {
  constructor() {
    const P = [], n = [[0, 0, -0.5, 0], [0, 0.15, -0.15, 0.06], [0, 0.13, 0.18, 0.045], [0, 0, 0.38, 0]], v = (...a) => P.push(...a); for (const s of [1, -1]) { for (let i = 0; i < 3; i++) { const a = n[i], b = n[i + 1], q = [[0, a[1], a[2]], [s * a[3], 0, a[2]], [0, -a[1], a[2]]], w = [[0, b[1], b[2]], [s * b[3], 0, b[2]], [0, -b[1], b[2]]]; for (let k = 0; k < 2; k++) { const t = [q[k], q[k + 1], w[k + 1], q[k], w[k + 1], w[k]]; if (s < 0) t.reverse(); for (const o of t) v(...o); } } const t = [[0, 0, 0.35], [0, 0.17, 0.6], [0, -0.17, 0.6]]; if (s < 0) t.reverse(); for (const o of t) v(...o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); this.m = new THREE.InstancedMesh(g, sunk(lambert({ color: 0xc6d2cf }, { key: 'town:fish' }), 0), EACH * SHOALS.length); this.m.frustumCulled = false; this.m.name = 'sea:town:fish'; const R = rng('sea:town:fish'); this.k = Array.from({ length: EACH * SHOALS.length }, () => [R.range(-1, 1), R.range(-1, 1), R.range(-1, 1), R() * 6.28, R.range(0.6, 1.1)]); this.wild = 0;
  }
  draw(dt, t, who) {
    this.wild = damp(this.wild, 0, 0.35, dt); const w = this.wild;
    SHOALS.forEach((q, j) => { for (let i = 0; i < EACH; i++) {
      const f = this.k[j * EACH + i], a = t * q.v + f[2] * 5 / q.r * (1 + w), r = q.r + f[0] * 1.7 * (1 + w * 2.2) + Math.sin(t * 0.37 + f[3] * 0.3) * 0.8 + Math.sin(a * 3) * 1.6, s = Math.sign(q.v); _v.set(q.c[0] + Math.cos(a) * r, q.y + f[1] * 0.7 * (1 + w * 1.5) + Math.sin(t * 0.4 + f[3]) * 0.12 + Math.sin(a * 2) * 0.35, q.c[1] + Math.sin(a) * r);
      if (who) { const dx = _v.x - who.x, dy = _v.y - who.y - 0.9, dz = _v.z - who.z, d = Math.hypot(dx, dy, dz) || 1; if (d < 3) { const k = (3 - d) / d; _v.x += dx * k; _v.y += dy * k * 0.5; _v.z += dz * k; } }
      const flash = Math.max(0, Math.sin(t * 0.9 - a * 6)) ** 8; _e.set(0, -a + (s > 0 ? Math.PI : 0) + Math.sin(t * 9 * f[4] + f[3]) * 0.14, flash * 1.1); _t.setFromEuler(_e); _s.setScalar(f[4]); this.m.setMatrixAt(j * EACH + i, _m.compose(_v, _t, _s));
    } }); this.m.instanceMatrix.needsUpdate = true;
  }
}

/* ---------------- the rest that moves ---------------- */
function sails() {   /* four lattices, one of them with nothing left on it but its spar */
  const M = new Mesher(66); M.ink(0x5a4833, SURF.wood).box(0, 0, 0.2, 0.3, 0.3, 0.9);
  for (let i = 0; i < 4; i++) { M.m.makeRotationZ(i * Math.PI / 2); const l = i === 2 ? 3.4 : MILL.r; M.ink(0x5a4833, SURF.wood, 0.1).box(0, l / 2, 0.6, 0.09, l / 2, 0.08); if (i === 2) continue; M.box(0.95, l * 0.58, 0.6, 0.05, l * 0.36, 0.04); for (let k = 0; k < 8; k++) M.box(0.5, 1.5 + k * (l - 1.7) / 7, 0.6, 0.55, 0.035, 0.035); M.ink(0x9b8d69, SURF.cloth, 0.2); for (let k = 0; k < 6; k++) if ((k * 7 + i * 3) % 5) { const y = 1.6 + k * 0.68; M.quad([0.05, y, 0.64], [0.95, y, 0.64], [0.95 - (k % 3) * 0.14, y + 0.62, 0.68], [0.05, y + 0.62, 0.66]); } }
  M.m.identity(); return M.mesh('sea:town:sails');
}
/* the bell, cast: a line turned round, hung by its crown */
const BELL = [[0.02, 0], [0.3, -0.04], [0.42, -0.16], [0.46, -0.42], [0.52, -0.74], [0.63, -1.02], [0.78, -1.18], [0.8, -1.25], [0.7, -1.25], [0.6, -1.1], [0.02, -0.2]];
function bellMesh() {
  const g = new THREE.LatheGeometry(BELL.map(([r, y]) => new THREE.Vector2(r, y)), 28), m = new THREE.Mesh(g, lambert({ color: 0x5f7a62, side: THREE.DoubleSide }, { key: 'town:bell', fpars: 'uniform sampler2D noiseTex;', fcolor: '{ float n = texture2D(noiseTex, vWPos.xz * 0.5 + vWPos.y * 0.3).r; diffuseColor.rgb = mix(vec3(0.2, 0.125, 0.045), diffuseColor.rgb, smoothstep(0.35, 0.65, n)); }' })); m.castShadow = m.receiveShadow = true; return m;
}
const STAIN = /* glsl */`uniform sampler2D noiseTex; uniform float uTime, uNight; varying vec2 vQ; varying vec3 vW;
void main(){ vec2 n = texture2D(noiseTex, vW.xz * 0.045 + uTime * vec2(0.008, 0.005)).rg - 0.5, f = texture2D(noiseTex, vW.xz * 0.21 - uTime * vec2(0.021, 0.013)).gb - 0.5; float d = length(vQ + n * 0.5 + f * 0.16), k = clamp(1.0 - d, 0.0, 1.0), rip = 0.72 + 1.5 * f.x + 0.9 * f.y; gl_FragColor = vec4(vec3(1.0, 0.5, 0.17) * k * k * (0.35 + 0.65 * k) * max(rip, 0.1) * 0.3 * uNight * uNight * (1.0 + 0.09 * sin(uTime * 6.0) * sin(uTime * 2.3)), 1.0); }`;
const SHEET = /* glsl */`uniform sampler2D noiseTex; uniform float uTime; uniform float uNight; varying vec3 vW;
void main(){ vec2 a = texture2D(noiseTex, vW.xz * 0.16 + uTime * vec2(0.02, 0.013)).rg, b = texture2D(noiseTex, vW.xz * 0.43 - uTime * vec2(0.017, 0.024)).gb; vec2 g = (a - 0.5) * 0.4 + (b - 0.5) * 0.3; vec3 N = normalize(vec3(g.x, 1.6, g.y)), V = normalize(cameraPosition - vW); if (V.y < 0.0) N = -N; float f = 0.04 + 0.96 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0); vec3 R = reflect(-V, N);
  float day = 1.0 - 0.9 * uNight; vec3 c = vec3(0.012, 0.075, 0.075) * day + vec3(0.62, 0.36, 0.15) * f * 0.5 + vec3(1.0, 0.62, 0.28) * pow(max(dot(R, normalize(vec3(-0.5, 0.75, 0.4))), 0.0), 30.0) * 0.5; gl_FragColor = vec4(c, V.y > 0.0 ? 0.72 + 0.2 * f : 0.5); }`;
/* she lies along the ledge of Orla's rock (`CAMP`, world/orlarock.js), 220 m off along the bridge's line: her middle, down the slide and across it; the ledge's two rings; and how far off a ship may be tied up from */
const FACE = CAMP.u - CAMP.ledge, BERTH = [FACE - 4.6, CAMP.v], RINGS = [CAMP.v - CAMP.rings, CAMP.v + CAMP.rings];
/* her place at the ledge, for the gangway. The plank stands on the ledge a step in from its edge (the step inside her rail is where it is at every berth) */
const mooring = (T) => { const [x, z] = at(...BERTH), [fx, fz] = at(FACE + 0.8, CAMP.v); return { region: 'sea', get on() { return T.pinned; }, ship: [x, z, Math.atan2(DZ, -DX)], foot: [fx, CAMP.quay + 0.08, fz], rail: [-3.4, 3.12, BERTHS.redmouth.rail[2]], run: [-2.9, 2.9] }; };
const ROPE = W(-1.5, 26, -2.7) /* where one stands to ring it: from the rope to the gap in the wall */, [BX, BY, BZ] = SPIRE.bell, TOPV = SPIRE.top[1] - 0.8;
const gulls = () => [[4.7, 30.62, -4.7], [4.6, 31.52, 4.8], [-4.8, 33.02, 4.7], [-2, 26.92, -5.3], [0.6, 26.92, -5.3], [-5.3, 26.92, 1.5], [-5.3, 26.92, -1], [5.3, 26.92, -2.4], [-2.6, 26.92, 5.3]].map(([u, v, w]) => { const p = W(u, v, w); return [...p, u * 1.7 + w]; });

export const Town = {
  pinned: false, made: false, tied: false, tie: 0, rang: -1e9, struck: 0, swing: 0, sv: 0, cote: 0, cv: 0, boxes: [], chests: [], rest: [], str: 0, slap: 2,
  build(root) {
    if (this.made) return; this.made = true; const g = this.group = new THREE.Group(); g.name = 'sea:town:all'; root.add(g);
    const low = SPOTS.low.mesh('sea:town:low'); SPOTS.low = null; low.material = sunk(makeKitMaterial()); this.mat = low.material; g.add(low);
    this.foam = Lane.foam(); g.add(this.foam);
    this.weed = weed(); g.add(this.weed); this.shoals = new Shoals(); g.add(this.shoals.m);
    const s = sails(); s.material = low.material; s.matrixAutoUpdate = true; const hub = this.hub = new THREE.Group(); hub.position.set(...SPOTS.mill); hub.rotation.y = YAW; s.position.z = 2.1; hub.add(s); this.sails = s; g.add(hub);
    this.bell = bellMesh(); this.bell.position.set(BX, BY, BZ); this.bell.rotation.order = 'YXZ'; this.bell.rotation.y = YAW; g.add(this.bell); const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), lambert({ color: 0x3c3a36 }, { key: 'town:tongue' })); tongue.position.y = -1.16; this.bell.add(tongue);
    this.under = bellMesh(); this.under.material = sunk(this.under.material); this.under.scale.setScalar(0.62); this.under.position.set(SPOTS.answer[0], SPOTS.answer[1], SPOTS.answer[2]); this.under.rotation.order = 'YXZ'; this.under.rotation.y = YAW; g.add(this.under);
    /* the light that gets out at its shutters, and the candle's own flame */
    { const M = new Mesher(5); M.ink(0xffb35a); const c = Math.cos(YAW), sn = Math.sin(YAW); SPOTS.chinks.forEach(([x, y, z], i) => { const side = i < 3, w = side ? [0.035, 0.55, 0.02] : [0.02, 0.55, 0.035]; M.box(x, y, z, ...w, YAW); M.box(x, y + 0.6, z, side ? 0.5 : 0.02, 0.025, side ? 0.02 : 0.5, YAW); }); const [x, y, z] = SPOTS.candle; M.box(x, y, z, 0.014, 0.045, 0.014, 0.7); const l = this.lamp = M.mesh('sea:town:lamp'); l.material = sunk(lambert({ vertexColors: true }, { key: 'town:lamp', flight: 'outgoingLight = vColor * (1.7 + 0.25 * sin(uTime * 7.0) * sin(uTime * 3.1));' }), 0); l.castShadow = false; g.add(l); }
    /* and what that light makes of the water round it: seen from a ship's wheel at night, a window is lit down there */
    { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(SPOTS.chinks.flatMap(([x, y, z], i) => [x + (i === 3 ? DX : i === 4 ? -DX : i === 2 ? DZ : -DZ) * 0.5, y, z + (i === 3 ? DZ : i === 4 ? -DZ : i === 2 ? -DX : DX) * 0.5]), 3));
      const h = this.halo = new THREE.Points(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uDark: U.uNight },
        vertexShader: 'varying float vF; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; vF = smoothstep(1.5, 6.0, -m.z); gl_PointSize = min(4200.0 / max(-m.z, 1.0), 420.0); }',
        fragmentShader: 'uniform float uTime, uDark; varying float vF; void main() { float d = min(length(gl_PointCoord - 0.5) * 2.0, 1.0), k = 1.0 - d; gl_FragColor = vec4(vec3(1.0, 0.56, 0.22) * k * k * k * vF * (0.05 + 0.5 * uDark) * (1.0 + 0.12 * sin(uTime * 7.0) * sin(uTime * 3.1)), 1.0); }' }));
      h.renderOrder = -1; h.name = 'sea:town:halo'; g.add(h); }
    { const [x, z, hx, hz] = SPOTS.well, p = new THREE.PlaneGeometry(hx * 2, hz * 2); p.rotateX(-Math.PI / 2); const m = this.sheet = new THREE.Mesh(p, new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: SHEET, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { noiseTex: U.noiseTex, uTime: U.uTime, uNight: U.uNight } })); m.position.set(x, AIR.level, z); m.rotation.y = YAW; m.renderOrder = 4; m.name = 'sea:town:sheet'; g.add(m); }
    g.add(...roomBits());
    /* and at night its light comes up to the top of the sea over it: a stain on the water, seen from a deck before anything of the house is */
    { const p = new THREE.PlaneGeometry(26, 26); p.rotateX(-Math.PI / 2); const m = this.stain = new THREE.Mesh(p, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { noiseTex: U.noiseTex, uTime: U.uTime, uNight: U.uNight }, vertexShader: 'varying vec2 vQ; varying vec3 vW; void main(){ vQ = position.xz / 13.0; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: STAIN })); m.position.set(AIR.x, 0.04, AIR.z); m.renderOrder = 6; m.name = 'sea:town:stain'; g.add(m); }
    /* rings that go out over the flat water */
    this.waves = Array.from({ length: 9 }, () => { const r = new THREE.RingGeometry(0.972, 1, 72); r.rotateX(-Math.PI / 2); const m = new THREE.Mesh(r, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 7; m.name = 'sea:town:ring'; m.userData = { at: 9, last: 1 }; g.add(m); return m; });
    /* and the rope */
    this.ropes = RINGS.map(() => { const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 4 * 3), 3)); p.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(13 * 4 * 3).fill(0.577), 3)); const I = []; for (let i = 0; i < 12; i++) for (const o of [0, 2]) { const a = i * 4 + o; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } p.setIndex(I); const m = new THREE.Mesh(p, lambert({ color: 0x9c8558, side: THREE.DoubleSide }, { key: 'town:rope' })); m.frustumCulled = false; m.visible = false; m.castShadow = true; m.name = 'sea:town:rope'; g.add(m); return m; });

    Gangway.add('orla', mooring(this)); const n = Zones.sea.n, spot = SPOTS.chest.at, [rx, ry, rz] = SPIRE.ringers, [px, pz] = at(FACE + 1.6, CAMP.v), here = () => this.pinned;
    G.emit('built', 'sea', { chests: [{ id: 'sea-town', zone: 'sea', x: rx, z: rz, y: ry, yaw: Math.atan2(-DX, -DZ), small: true, reach: 1 }, { id: 'sea-town-deep', zone: 'sea', x: spot[0], z: spot[2], y: spot[1], yaw: SPOTS.chest.yaw, reach: 3 }],
      spots: [{ id: 'sea:town:bell', x: ROPE[0], z: ROPE[2], y: BY - 4.2, r: 2.3, label: 'Ring the bell', when: () => here() && G.t - this.rang > 4, act: () => this.ring() }, { id: 'sea:town:tie', x: px, z: pz, y: CAMP.quay, r: 3.2, label: 'Tie up the ship', when: () => here() && this.canTie(), act: () => this.moor() }] });
    /* the old stone at the top, on its level round: skating (game/earned.js). Its own look is one design for all of them, to come */
    /* they gather as the tower is climbed; the stone is asleep until they have; and they follow whoever takes its gift home over the water. A few lie along the swim in */
    this.dead = SeaDead.lay({ id: 'town', at: THINGS.town, n: 11, ring: [11, 19], lies: LIES.map(([u, v]) => at(u, v)), sleep: SLEEP.map(([u, v]) => at(u, v)), edge: outside, first: 5, top: STONE.y, run: 420, strays: [[4, 168], [-9, 128], [3, 92], [-14, 58]].map(([u, v]) => at(u, v)), home: { x: CAMP.x, z: CAMP.z, r: 18 } });
    this.dead.lure = new Lure(this.dead, [34, 65]);
    Roofs.build(g, (u, off) => { const [x, z] = at(u, mid(u) + off); return [x, bedAt(x, z), z]; }, { on: here, zone: Zones.sea, sunk, raise: RAISE });
    this.stone = earnStone({ id: 'stone:spire', zone: 'sea', x: STONE.x, z: STONE.z, y: STONE.y, yaw: LEANS + Math.PI / 2, move: 'uisce:sprint', size: 3.9, parent: g, off: () => !here(), when: () => this.dead.gathered() || this.dead.lure.holds(), then: () => this.dead.woke() }); this.line();
    this.chests = (G.chests || []).filter((q) => /^sea-town/.test(q.def.id)); for (const l of Zones.sea.grid.values()) for (const it of l) if (it.id >= n && !this.boxes.includes(it)) this.boxes.push(it);
    (Zones.sea.landings || (Zones.sea.landings = [])).push(...[[0, 0, 4], [...at(1.5, 9), 7], [...at(-7.7, 6), 4], [...at(CAMP.u - 7.1, CAMP.v - 5), 9], ...HALTS.map(([u, v]) => [...at(u, v), 4])].map(([x, z, r]) => ({ x, z, r, wide: r, town: true })));   /* the room at the tower's foot, the fallen wall the porch's steps, and the rock's landing with its slip: out of the water onto them */
    this.flock = perch({ region: 'sea', id: 'sea:town', kind: 'gull', at: gulls(), near: 7, r: 17, up: 6, far: 420, when: here });
    this.glow = { zone: 'sea', x: GLOW()[0], y: SPOTS.candle[1] + 0.4, z: GLOW()[1] /* (a step into the room from its flame, or the wall behind it burns white) */, glow: true, dark: 1, r: 0.5, reach: 9, color: [0.9, 0.55, 0.26] };
    const off = () => (this.pinned ? 0.86 : 0), T = (x, z) => ({ zone: 'sea', x, z, mouth: [1e4, 1e4], ramp: [0, 1] }); gloomVolume({ ...T(AIR.x, AIR.z), hx: 3.3, hz: 3.3, round: true, top: AIR.level + AIR.high, dark: off }); { const [x, z] = at(72.5, 12); gloomVolume({ ...T(x, z), hx: 3.6, hz: 3.6, round: true, top: bedAt(x, z) + 6.9, dark: () => off() * 0.8 }); }
    const [ux, uz] = [MIDDLE.x, MIDDLE.z]; under({ id: 'sea:town:water', zone: 'sea', kind: 'water', size: 10, box: [ux - 1e3, ux + 1e3, uz - 1e3, uz + 1e3], at: () => (G.diving && G.diving.under ? { k: 1 } : null) });
    under({ id: 'sea:town:air', zone: 'sea', kind: 'chamber', size: 6, box: [AIR.x - 5, AIR.x + 5, AIR.z - 5, AIR.z + 5], at: (x, y, z) => (this.level(x, z, y) !== null ? { k: 1 } : null) });
    { const Z = Zones.sea, was = Z.shot; Z.shot = (s) => { if (was) was(s); this.shot(s); }; }
    this.pin(false, true);
  },
  /* the water's own height in the one room that has air over it; null: the sea's */
  level(x, z, y) {
    if (!this.pinned || y === undefined || y < AIR.level - 1.9 || y > AIR.level + AIR.high) return null; const dx = x - AIR.x, dz = z - AIR.z, c = Math.cos(AIR.yaw), s = Math.sin(AIR.yaw); return Math.abs(dx * c - dz * s) < AIR.ha + 0.4 && Math.abs(dx * s + dz * c) < AIR.hb + 0.4 ? AIR.level : null;
  },
  pin(on, now) {
    if (on === this.pinned && !now) return; this.pinned = on; for (const b of this.boxes) b.dead = !on; for (const c of this.chests) c.group.visible = on && G.zone === 'sea'; this.hull(on); PIN.value = on ? 1 : 0;
    for (const q of Zones.sea.landings || []) if (q.town) q.r = on ? q.wide : 0;
    const r = (id, x, z, hx, hz, top, floor) => shelter({ id: 'sea:town:' + id, zone: 'sea', kind: 'stone', x, z, yaw: YAW, hx: on ? hx : 0, hz: on ? hz : 0, top, floor }); r('tower', ...(([x, , z]) => [x, z])(W(0, 13, 0)), 4.3, 4.3, TOPV, -1); r('air', AIR.x, AIR.z, 3.4, 3.6, AIR.level + AIR.high, AIR.level - 5);
    const i = GLOWS.indexOf(this.glow); if (on && i < 0) GLOWS.push(this.glow); else if (!on && i >= 0) GLOWS.splice(i, 1);
  },

  /* what is under the ship's own waterline is seen through the same clear water, or she hangs in the air over the roofs */
  hull(on) { const s = this.ship, from = on ? kitMaterial() : this.mat, to = on ? this.mat : kitMaterial(); if (s && s.ship) s.ship.root.traverse((o) => { if (o.isMesh && o.material === from) o.material = to; }); },

  /* ---- tied up */
  get ship() { return G.crossing && G.crossing.sail; },
  get berth() { return at(...BERTH); },
  /* by the one rule for every place to tie up (world/gangway.js; Session 3943): from the wheel, or from the ledge, once she lies close along it. She was hauled in from 46 metres off before that */
  get tied() { return !!Gangway.tied && Gangway.tied.id === 'orla'; },
  canTie() { const r = Gangway.offer(this.ship); return !!r && r.q.id === 'orla'; },
  moor() { const s = this.ship; if (this.canTie() ? Gangway.make(s) : Gangway.adopt(s, 'orla')) this.tie = 0; },
  rope() {
    const s = this.ship, on = this.tied && s; this.ropes.forEach((m, i) => {
      m.visible = !!on; if (!on) return; const [ax, az] = at(FACE - 0.13, RINGS[i]), e = Math.abs(angDelta(s.yaw, Math.atan2(DZ, -DX))) < Math.PI / 2 ? 1 : -1, z1 = (i ? -1 : 1) * e * 7.5, d = s.ship.deck.world(-half(z1 / (SHIP.len / 2)) * e, railY(z1 / (SHIP.len / 2)) + 0.02, z1, _q), l = Math.hypot(d.x - ax, d.z - az), sag = Math.min(1.1, 0.35 + l * 0.05), P = m.geometry.attributes.position; for (let j = 0; j < 13; j++) { const t = j / 12 * this.tie, x = lerp(ax, d.x, t), z = lerp(az, d.z, t), y = lerp(CAMP.quay - 0.55, d.y, t) - Math.sin(Math.PI * t) * sag; P.setXYZ(j * 4, x, y - 0.045, z); P.setXYZ(j * 4 + 1, x, y + 0.045, z); P.setXYZ(j * 4 + 2, x - 0.045 * DZ, y, z + 0.045 * DX); P.setXYZ(j * 4 + 3, x + 0.045 * DZ, y, z - 0.045 * DX); } P.needsUpdate = true;
    });
  },

  /* the rope from the ringers' floor: let down once, and after that it is the way up from the foot (the world remembers: 'sea:town:rope') */
  line() {
    const M = new Mesher(3819), K = new Mesher(3820), up = W(3.2, 13, 1.7), foot = W(3.4, 1.8, 0.4), here = () => this.pinned, down = () => !!flag('sea:town:rope'); M.ink(0x9c8558, SURF.cloth, 0.1); K.ink(0x9c8558, SURF.cloth, 0.12);
    for (let i = 0; i < 22; i++) { const q = (t) => { const p = W(3.4, 12.95 - t * 11, 0.42), k = Math.sin(t * 9) * 0.004; return [p[0] + k, p[1], p[2] + k]; }, a = q(i / 22), b = q((i + 1) / 22), e = i & 1 ? 0.025 : 0.028; const at = (p, k, r) => [p[0] + Math.cos(k * 1.0472) * r, p[1], p[2] + Math.sin(k * 1.0472) * r]; for (let k = 0; k < 6; k++) M.quad(at(a, k + 1, e), at(a, k, e), at(b, k, e), at(b, k + 1, e)); }   /* (round, as a hand shuts on it: it was two flat strips crossed; Session 4007) */
    const c = W(3.4, 13, 1.1); for (let i = 0; i < 4; i++) K.drum(c[0], c[1] + i * 0.07, c[2], 0.34 - i * 0.03, 0.32 - i * 0.03, 0.08, 10, i === 3); const hung = M.mesh('sea:town:line'), coil = K.mesh('sea:town:coil'); hung.material = coil.material; this.group.add(hung, coil);
    /* it sways, and is walked into (world/ropes.js; Session 3955) */ const A = W(3.4, 1.95, 0.42), B = W(3.4, 12.95, 0.42), R = this.climbed = new Rope({ zone: 'sea', foot: A, top: B, out: [foot[0] - A[0], foot[2] - A[2]], mesh: hung }), there = () => R.shut(here() && down()); there(); this.sway = (dt) => { if (hung.visible !== down()) show(); /* (another world, read in) */ there(); if (here() && down()) R.step(dt); if (this.roped) hang(dt); }; R.cap = 7;   /* (a floor over that has only the hole the rope comes through: the rest of the way is a dark, as it is going up) */
    /* and down it again from the ringers' floor (Session 3986): taken hold of in the dark, and then the player's own: forward is up, back is down, and with sprint held a slide */
    const mv = [0, 0], land = (p) => { this.roped = false; p.mode = 'move'; p.u = 0; p.pos.set(up[0], up[1] + 0.05, up[2]); p.vel.set(0, 0, 0); p.yaw = LEANS + Math.PI / 2; };
    const hang = (dt) => {
      const p = G.player; if (p.mode !== 'ride' || p.hung !== R.way || p.dead || p.down || G.zone !== 'sea' || !here()) { this.roped = false; R.free(p); return; }
      const go = G.control && !G.paused && Input.move(mv) ? mv[1] : 0, by = go > 0.3 ? 1 : go < -0.3 ? -1 : 0; if (G.control && Input.buffered('jump', 0.13)) { const o = R.o0; this.roped = false; R.leave(p, o[0] * 2.4, 3.4, o[1] * 2.4); say('jump', p.pos, 0.6); return; }
      const r = R.ride(p, dt, by, Input.down('sprint')), v = R.way.slip || 0; if (v > 0 && G.sound) G.sound.hold('slide_rope', smooth(0.5, 2.2, v), Math.min(1, v / 4)); if (R.moved) { R.moved = false; if (!v) say('fog_rope', p.pos, 0.22); }
      if (r === 'foot') { this.roped = false; if (R.fast) say('land', p.pos, 0.4); } else if (by > 0 && R.s >= R.cap - 0.01 && G.control) { G.control = false; fadeTo(1, 0.45); after(0.6, () => { if (p.hung === R.way) R.leave(p); land(p); say('town_rope', p.pos, 0.6); fadeTo(0, 0.6); G.control = true; }); }
    };
    addSpot({ id: 'sea:town:down', zone: 'sea', x: up[0], y: up[1], z: up[2], r: 1.7, label: 'Climb down the rope', when: () => here() && down() && !this.roped, act: (s, { fadeTo, after }) => { const p = G.player; G.control = false; say('town_rope', p.pos, 0.9); fadeTo(1, 0.4); after(0.5, () => { const y = R.foot[1] + R.cap - 0.4, a = R.at(y); p.pos.set(a[0] + R.o0[0] * 0.35, y, a[1] + R.o0[1] * 0.35); R.take(p); this.roped = true; G.cam.yaw = p.yaw = Math.atan2(R.o0[0], R.o0[1]); fadeTo(0, 0.6); G.control = true; }); } });
    const show = () => { hung.visible = down(); coil.visible = !down(); }; show(); G.on('flag', show);
    addSpot({ id: 'sea:town:rope', zone: 'sea', x: up[0], y: up[1], z: up[2], r: 1.7, label: 'Let the rope down', when: () => here() && !down(), act: () => { setFlag('sea:town:rope'); show(); say('town_rope', G.player.pos, 0.9); } });
    addSpot({ id: 'sea:town:climb', zone: 'sea', x: foot[0], y: foot[1], z: foot[2], r: 1.7, label: 'Climb the rope', when: () => here() && down(), act: (s, { fadeTo, after }) => { const p = G.player; G.control = false; say('town_rope', p.pos, 0.9); { const y0 = p.pos.y, o = R.way.out, a = R.at(y0 + 1).slice(), b = R.at(y0 + 2.1).slice(); p.pos.x = a[0] + o[0] * 0.32; p.pos.z = a[1] + o[1] * 0.32; p.vel.set(0, 0, 0); p.act = null; p.block = false; p.yaw = Math.atan2(o[0], o[1]); p.mode = 'mantle'; p.u = 0; p.man = { x0: p.pos.x, y0, z0: p.pos.z, x: b[0] + o[0] * 0.32, y: y0 + 1.1, z: b[1] + o[1] * 0.32, on: true, way: R.way }; R.load = y0 + 1.5; R.kick(o[1] * 0.25, -o[0] * 0.25); } /* hand over hand till the dark is down (actors/climb.js; Session 3905) */ after(0.8, () => fadeTo(1, 0.7)); after(1.6, () => { R.load = null; p.mode = 'move'; p.u = 0; p.pos.set(up[0], up[1] + 0.05, up[2]); p.vel.set(0, 0, 0); p.yaw = LEANS + Math.PI / 2; say('town_rope', p.pos, 0.6); fadeTo(0, 0.6); G.control = true; }); } });
  },

  /* ---- the bell: three strokes. Then, from the other end of the town and from under the water, three more; and whatever is in the water comes to the first of them, the one over your head, which goes on by its own weight a minute and a half (world/sea-dead-lure.js).
     An arrow rings it too (`by`), or a dart: from a ship's deck, before one swims in */
  shot(s) { if (this.pinned && G.t - this.rang > 4 && Math.hypot(s.p.x - BX, s.p.z - BZ) < 0.85 && s.p.y > BY - 1.4 && s.p.y < BY + 0.1) this.ring(true); },
  ring(by) {
    this.rang = this.tolled = G.t; this.struck = 0; this.dead.lure.call(); this.sv = 2.4; if (!by) say('town_rope', G.player.pos, 0.8); const b = this.flock.birds; b.forEach((q, i) => { if (q.mode !== 'up') { q.mode = 'up'; q.t = 0; q.wait = 0.35 + (i % 4) * 0.12; q.stay = 26 + i * 0.7; q.cry = i < 4; } });
  },
  wave(x, z, last, wide, k = 1) { const m = this.waves.find((q) => !q.visible) || this.waves[0]; m.visible = true; m.position.set(x, 0.05, z); Object.assign(m.userData, { at: 0, last, wide, k }); },
  bells(dt) {
    const t = G.t - this.rang, H = [0.55, 2.75, 4.95, 9.2, 11.6, 14]; while (this.struck < 6 && t >= H[this.struck] && t < 20) {
      const i = this.struck++; if (i < 3) { say('town_bell', _v.set(BX, BY, BZ), 1); this.wave(0, 0, 7.5, 95, 0.8); this.shoals.wild = 1; if (i) this.sv += this.sv < 0 ? -1.6 : 1.6; }
      else { const [x, , z] = SPOTS.answer; this.tolled = G.t; say('town_answer', _v.set(x, 0, z), 1); this.cv = i % 2 ? 2.6 : -2.6; this.wave(x, z, 5.5, 26, 1); this.boil = G.t + 2; const U_ = G.post.water; if (U_ && U_.on) for (let k = 0; k < 40; k++) U_.bubble(x + (Math.random() - 0.5) * 1.2, SPOTS.answer[1] - 0.6 * Math.random(), z + (Math.random() - 0.5) * 1.2, 0.02 + Math.random() ** 2 * 0.09, Math.random() - 0.5, 0.5, Math.random() - 0.5); }
    }
    /* and it goes on, slower and fainter, for as long as they stay for it: the last strokes are how one knows that it is nearly over */
    { const l = this.dead.lure; if (this.struck >= 6 && l.on && l.left > 0.04 && G.t - this.tolled > LURE.toll) { this.tolled = G.t; const k = 0.25 + 0.6 * l.left; say('town_bell', _v.set(BX, BY, BZ), k); this.sv += this.sv < 0 ? -1.5 * k : 1.5 * k; this.wave(0, 0, 6, 60, 0.7 * k); } }
    const osc = (a, v, w) => { const k = -w * w * Math.sin(a) - 0.22 * v; v += k * dt; return [a + v * dt, v]; }; [this.swing, this.sv] = osc(this.swing, this.sv, 2.85); [this.cote, this.cv] = osc(this.cote, this.cv, 2.6);
    this.bell.rotation.x = this.swing; this.bell.children[0].position.z = clamp(-this.swing * 0.9, -0.5, 0.5); this.under.rotation.x = this.cote;
    if (this.boil > G.t && !G.noDraw && G.fx) { const [x, , z] = SPOTS.answer; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.7; G.fx.soft.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, Math.cos(a) * 0.5, 0.5 + Math.random() * 0.8, Math.sin(a) * 0.5, 0.6 + Math.random() * 0.5, 0.1 + Math.random() * 0.16, 0.86, 0.92, 0.94, 0.5, 6, 0.6, 0.3); } }
  },

  update(dt) {
    if (!this.made) return; const p = G.player; for (const c of this.chests) c.group.visible = this.pinned && G.zone === 'sea'; if (this.tied) this.tie = Math.min(1, this.tie + dt / 1.2); else this.tie = 0;
    if (this.sway) this.sway(dt); if (!this.pinned) return; Roofs.update(); Lane.update(dt); this.bells(dt);
    /* the sea in the tower's foot */
    if ((this.slap -= dt) <= 0) { this.slap = 1.7 + Math.random() * 2.2; if (Math.hypot(p.pos.x, p.pos.z) < 12 && p.pos.y > -2 && p.pos.y < 14) { say('ship_slap', _v.set(0.6, 0, 0.4), 0.3); if (G.fx && !G.noDraw && p.pos.y < 6) G.fx.ripple(0.8 + Math.random(), 0.6 + Math.random(), 0.8, 10); } }
    /* a string of air that gets out under the eaves of one house, for ever: seen from under as bubbles, and from over as rings where they come up */
    if ((this.str -= dt) <= 0) { this.str = 0.28 + Math.random() * 0.5; const [x, y, z] = SPOTS.leak, U_ = G.post.water; if (U_ && U_.on) for (let i = 0; i < 2; i++) U_.bubble(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3, 0.02 + Math.random() * 0.035); else if (Math.random() < 0.35) this.wave(x + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8, 2.2, 2.4, 0.5); }
  },
  /* `x`, `z`: where the tower is in the loaded numbers */
  draw(dt, x, z) {
    if (!this.made) return; const g = this.group, e = G.camera.position, d = Math.hypot(e.x - x - MIDDLE.x, e.z - z - MIDDLE.z); g.position.set(x, 0, z); g.visible = d < 2600; if (!g.visible) return;
    const near = d < 420, night = U.uNight.value || 0; this.weed.visible = this.shoals.m.visible = near; for (const o of [this.hub, this.lamp, this.halo, this.sheet, this.under]) o.visible = near; if (this.pinned) this.rope(); else for (const r of this.ropes) r.visible = false; if (!near) return;
    this.shoals.draw(dt, G.t, G.diving && G.diving.under && this.pinned ? G.player.pos : null); this.sails.rotation.z -= dt * (0.16 + 0.03 * Math.sin(G.t * 0.21));
    const l = 0.12 + 0.88 * (1 - night); for (const m of this.waves) { if (!m.visible) continue; const q = m.userData; q.at += dt; const t = q.at / q.last; if (t >= 1) { m.visible = false; continue; } const r = 0.4 + q.wide * (1 - (1 - t) ** 1.6); m.scale.set(r, 1, r); m.material.opacity = 0.34 * q.k * (1 - t) ** 1.3 * smooth(0, 0.06, t); m.material.color.setScalar(0.9 * l); }
  },
};
G.seatown = Town;
