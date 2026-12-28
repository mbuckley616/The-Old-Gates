/* global THREE */
// The ship on the rock as something that goes on (Session 3838; world/seaperch.js built her). She does not stir, and everything aboard her does: her lamps swing, her people's
// hammocks, the water in her hold and the cup on her table all lean together, over and back every `BEAT` seconds, to a swell that is forty metres under her. The water she shipped
// runs from her scuppers and off the rock's edge into the sea. One of the fish is alive. Nothing says anything about it.
//   All of it is kept in the pillar's own numbers, which are the sea's while a ship is near (`Perch.pinned`; game/crossing.js), and is put away while they are not.
//   Her ratlines are climbed by going on at them: forward is up and back is down, whichever way one looks, and a jump lets go. So are the battens up her side from the rock.
import { G, say } from '../game/ctx.js';
import { KIT } from '../core/audio.js';
import { Input } from '../core/input.js';
import { wayOf } from '../actors/climb.js';
import { perchSounds } from '../core/perchsounds.js';
import { addSpot } from '../game/play.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { under } from './under.js';
import { GLOWS } from './cavedark.js';
import { gloomVolume } from '../render/gloom.js';
import { perch } from '../render/perched.js';
import { U, lambert } from '../render/shared.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { lantern, spar } from './fogship-kit.js';
import { FLAP, LEDGE, battens, boards, climbs, fish, perchSurf, radius, ratlines } from './seaperch.js';
import { INK, P, SPOTS, TOP, Y0, deckY, half, out } from './seaperch-plan.js';
import { CABIN, HAMMOCKS, POOL, cloth } from './seaperch-below.js';
import { clamp, lerp, rng } from '../core/util.js';

perchSounds(KIT.def, KIT);
const V3 = THREE.Vector3, _v = new V3(), BEAT = 6.4, LEAN = Math.PI * 2 / BEAT, PULL = 0.6, mv = [0, 0];
/* how far over she would be, were she at sea: -1 to 1, a little uneven */
const heel = (t, late = 0) => Math.sin((t - late) * LEAN) * (0.82 + 0.18 * Math.sin((t - late) * 0.37));

/* water that falls or runs, in ribbons: across, how far it has come, and its own number */
const RUN = /* glsl */`uniform sampler2D noiseTex; uniform float uTime, uNight; uniform vec3 uSunColor, uSkyColor; varying vec3 vQ; varying float vF, vD;
void main(){ float x = vQ.x * 2.0 - 1.0, y = vQ.y, s = vQ.z; float w = 0.16 * sin(y * 0.55 + s * 7.0) + 0.1 * sin(y * 1.3 - uTime * 2.0 + s * 3.0);
  float a = texture2D(noiseTex, vec2(x * 0.16 + s * 0.37, y * 0.035 - uTime * 0.21 - s)).r, b = texture2D(noiseTex, vec2(x * 0.43 + s * 0.71, y * 0.09 - uTime * 0.47 + s)).g;
  float torn = smoothstep(4.0, 26.0, y) * vF, body = smoothstep(0.95, 0.15 + 0.35 * a, abs(x - w)); float k = body * smoothstep(0.24 + 0.3 * torn, 0.62 + 0.24 * torn, a * 0.62 + b * 0.5); k *= mix(0.9, 0.5, torn);
  k = max(k, body * (1.0 - torn) * 0.25); vec3 lit = uSkyColor * 0.75 + uSunColor * 0.16; vec3 c = mix(vec3(0.34, 0.45, 0.5), vec3(0.95, 1.0, 1.0), b) * max(lit, vec3(0.05, 0.065, 0.09));
  gl_FragColor = vec4(c, clamp(k * vD, 0.0, 0.92)); }`;
const RUNV = 'attribute vec4 aRun; varying vec3 vQ; varying float vF, vD; void main(){ vQ = aRun.xyz; vF = aRun.w; vec4 m = viewMatrix * modelMatrix * vec4(position, 1.0); vD = 1.0 - 0.55 * smoothstep(300.0, 900.0, -m.z); gl_Position = projectionMatrix * m; }';
/* standing water, on her planks and in her hold: what is under it, darker, and the sky lying in it */
const WET = /* glsl */`uniform sampler2D noiseTex; uniform float uTime, uNight, uIn; uniform vec3 uSunDir, uSunColor, uSkyColor; varying vec3 vW; varying vec2 vQ;
void main(){ vec3 V = normalize(cameraPosition - vW); vec2 a = texture2D(noiseTex, vW.xz * 0.21 + uTime * vec2(0.013, 0.021)).rg - 0.5, b = texture2D(noiseTex, vW.xz * 0.63 - uTime * vec2(0.031, 0.017)).rg - 0.5; vec3 N = normalize(vec3((a.x + b.x * 0.6) * (0.1 + 0.3 * uIn), 1.0, (a.y + b.y * 0.6) * (0.1 + 0.3 * uIn)));
  float f = 0.03 + 0.97 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0); vec3 R = reflect(-V, N); vec3 sky = uSkyColor * mix(0.9, 0.55, clamp(R.y, 0.0, 1.0)) * (1.0 - 0.86 * uIn) + vec3(0.5, 0.26, 0.09) * uIn * pow(max(R.y, 0.0), 6.0) * 0.5; float sun = pow(max(dot(R, uSunDir), 0.0), 180.0) * (1.0 - uIn);
  vec3 deep = mix(vec3(0.02, 0.018, 0.013), vec3(0.018, 0.05, 0.047), uIn) * (uSkyColor * 0.7 + 0.06); float n = texture2D(noiseTex, vW.xz * 0.37).r, edge = uIn > 0.5 ? 1.0 : smoothstep(1.0, 0.62, length(vQ) + (n - 0.5) * 0.75);
  gl_FragColor = vec4(mix(deep, sky, f) + uSunColor * sun * 1.4, edge * mix(0.42 + 0.5 * f, 0.7 + 0.25 * f, uIn)); }`;
const WETV = 'attribute vec2 aQ; varying vec3 vW; varying vec2 vQ; void main(){ vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const shared = () => ({ noiseTex: U.noiseTex, uTime: U.uTime, uNight: U.uNight, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyColor: U.uSkyColor });

function streams() {
  const p = [], q = [], I = []; const strip = (pts, w, s, torn, from = 0) => { /* pts: [x, y, z, across x, across z] */ const n0 = p.length / 3; let d = from; pts.forEach((a, i) => { if (i) { const b = pts[i - 1]; d += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); } const W = typeof w === 'function' ? w(i / (pts.length - 1)) : w; for (const u of [-1, 0, 1]) { p.push(a[0] + a[3] * u * W, a[1], a[2] + a[4] * u * W); q.push((u + 1) / 2, d, s, torn); } if (i) for (const u of [0, 1]) { const k = n0 + (i - 1) * 3 + u; I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } }); return d; };
  const rows = []; for (const z of P.scuppers) for (const e of [-1, 1]) rows.push([z, e]);
  rows.forEach(([z, e], i) => {
    const s = i * 0.317 + 0.11, y = deckY(z) + 0.07, x0 = e * (out(z, y) + 0.14); let x = x0, d = 0; const lands = Math.hypot(x0 + e * 0.7, z) < radius(Math.atan2(z, x0), TOP) - 0.15, foot = lands ? TOP - Y0 + 0.05 : -4, A = [];
    for (let k = 0; k <= 10; k++) { const f = k / 10, yy = lerp(y, foot, f); x = x0 + e * 0.7 * Math.sqrt(f); A.push([x, yy + Y0, z, 0, 1]); } d = strip(A, (f) => 0.13 + 0.1 * f, s, 0);
    /* over the rock to its edge */
    let a = Math.atan2(z, x) + 0.05 * Math.sin(i * 5), r = Math.hypot(x, z); if (lands) { const rim = radius(a, TOP), B = []; for (let k = 0; k <= 6; k++) { const f = k / 6, R = lerp(r, rim + 0.12, f); B.push([Math.cos(a) * R, TOP + 0.05 - (k === 6 ? 0.1 : 0), Math.sin(a) * R, -Math.sin(a), Math.cos(a)]); } d = strip(B, (f) => 0.24 + 0.16 * f, s, 0, d); r = rim + 0.12; }
    /* and down, in the air until the stone comes out to meet it */
    const C = [], y0 = A[10][1] < TOP ? A[10][1] : TOP; for (let k = 0; k <= 90; k++) { const yy = lerp(y0, 0.05, k / 90); if (k) r = Math.max(r + 0.012, radius(a, yy) + 0.14); C.push([Math.cos(a) * r, yy, Math.sin(a) * r, -Math.sin(a), Math.cos(a)]); } strip(C, (f) => lerp(lands ? 0.4 : 0.23, 0.42 + 0.85 * f, Math.min(1, f * 7)), s, 1, d); FALLS.push([Math.cos(a) * r, Math.sin(a) * r]);
  });
  /* what still comes off her keel at both ends, straight down through the air */
  for (const [z, w] of [[12.9, 0.12], [-12.2, 0.1], [15.2, 0.07]]) for (const c of [[1, 0], [0, 1]]) { const A = []; for (let k = 0; k <= 48; k++) { const f = k / 48; A.push([0.05 * Math.sin(k), lerp(z > 15 ? Y0 + P.waist - 0.1 : Y0 - 1.1, 0.05, f), z + (z > 0 ? 0.5 : -0.5) * f, ...c]); } strip(A, (f) => w * (1 + 1.6 * f), z * 0.13, 1, 15); if (c[0]) FALLS.push([0, z + (z > 0 ? 0.5 : -0.5)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aRun', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared(), vertexShader: RUNV, fragmentShader: RUN })); m.renderOrder = 5; m.name = 'sea:perch:falls'; return m;
}
const FALLS = [];
function puddles() {
  const p = [], q = [], R = rng('sea:perch:wet'), I = [], one = (x, z, rx, rz, y) => { const n = p.length / 3; p.push(x, y, z); q.push(0, 0); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.2832, X = clamp(x + Math.cos(a) * rx, -half(z) + 0.2, half(z) - 0.2); p.push(X, y, z + Math.sin(a) * rz); q.push(Math.cos(a), Math.sin(a)); if (i) I.push(n, n + i + 1, n + i); } };
  for (const z of P.scuppers) for (const e of [-1, 1]) one(e * (half(z) - 0.75), z, 0.9, R.range(0.9, 1.6), deckY(z) + 0.012); for (let i = 0; i < 26; i++) { const z = R.range(-8.2, 13.4), y = deckY(z); if (Math.abs(z - P.zq) < 1.1 || (z < P.hatch[2] + 0.7 && z > P.hatch[1] - 0.9)) continue; one(R.range(-1, 1) * (half(z) - 0.9), z, R.range(0.35, 1.1), R.range(0.5, 1), y + 0.01 + i * 0.0002); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(I); return wet(g, 0, 'puddles');
}
function wet(g, within, name) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...shared(), uIn: { value: within } }, vertexShader: WETV, fragmentShader: WET })); m.renderOrder = 4; m.name = 'sea:perch:' + name; return m; }
function pool() {
  const p = [], q = [], I = [], [a, b] = P.holdZ, n = 34; for (let i = 0; i <= n; i++) { const z = lerp(a + 0.03, b - 0.03, i / n), w = out(z, POOL) - 0.17; for (const u of [-1, -0.5, 0, 0.5, 1]) { p.push(u * w, 0, z); q.push(u, i / n); } if (i) for (let k = 0; k < 4; k++) { const c = (i - 1) * 5 + k; I.push(c, c + 5, c + 1, c + 1, c + 5, c + 6); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(I); return wet(g, 1, 'hold');
}

const FLAME = [1, 0.62, 0.3];
export const Perch = {
  pinned: false, made: false, boxes: [], hung: [], lamps: [], on: null, push: 0, run: 0, wash: 0, creak: 3, last: 0, flap: 2, flop: -9, chest: null,
  build(root) {
    if (this.made) return; this.made = true; const g = this.group = new THREE.Group(); g.name = 'sea:perch:all'; root.add(g); const near = this.near = new THREE.Group(); g.add(near); const mat = kitMaterial(), put = (M, name, to = near) => { const m = M.mesh('sea:perch:' + name); m.material = mat; m.castShadow = m.receiveShadow = m.matrixAutoUpdate = true; to.add(m); return m; };
    put(SPOTS.near, 'near'); SPOTS.near = null; g.add(this.falls = streams(), perchSurf()); const aboard = this.aboard = new THREE.Group(); aboard.position.y = Y0; near.add(aboard); aboard.add(puddles()); aboard.add(this.pool = pool()); this.pool.position.y = POOL;
    /* two lamps that hang and swing, and the two that are fast to her: her stern's and the one at her head */
    for (const [k, drop] of [['cabinLamp', 0.62], ['holdLamp', 0.5], ['deckLamp', 0.42]]) { const h = new THREE.Group(); h.position.set(...SPOTS[k]); const M = new Mesher(3); M.ink(0x2a2724); spar(M, [0, 0, 0], [0, -drop + 0.2, 0], 0.012, 0.012, 5); lantern(M, 0, -drop, 0, 1.15); put(M, k, h); aboard.add(h); this.hung.push({ o: h, k: 0.2, late: 0.35 }); this.lamps.push({ h, drop, size: 0.85, reach: 11, r: k === 'cabinLamp' ? 0.42 : 0.7, hold: k === 'holdLamp', k: 1 }); }
    for (const [k, size, reach, r] of [['stern', 2.6, 16, 0.5], ['head', 2, 13, 0.4]]) this.lamps.push({ at: SPOTS[k], size, reach, r });
    this.lamps.forEach((l) => { l.glow = { zone: 'sea', x: 0, y: 0, z: 0, glow: true, r: l.r, reach: l.reach, dark: 1, color: FLAME }; }); { const M = new Mesher(4); M.ink(0xffffff); for (let i = 0; i < 6; i++) M.drum(0, -0.02, 0, 0.034, 0.004, 0.13, 7); const f = M.mesh('f').geometry, m = lambert({ color: 0xffb45c }, { key: 'perch:flame', flight: 'outgoingLight = vec3(3.4, 1.75, 0.62) * (0.9 + 0.12 * sin(uTime * 9.0) * sin(uTime * 3.7));' }); this.flames = this.lamps.map((l) => { const o = new THREE.Mesh(f, m); o.name = 'sea:perch:flame'; o.scale.setScalar(l.size); g.add(o); return o; }); }
    { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.lamps.length * 3 + 9), 3)); b.setAttribute('aS', new THREE.Float32BufferAttribute([...this.lamps.map((l) => l.size), 1.5, 2, 1.5], 1)); const h = this.halo = new THREE.Points(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uNight: U.uNight, uTime: U.uTime }, vertexShader: 'attribute float aS; varying float vF; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; vF = aS > 1.2 ? smoothstep(26.0, 60.0, -m.z) : smoothstep(0.6, 3.0, -m.z); gl_PointSize = clamp(640.0 * aS / max(-m.z, 0.5), 9.0 * aS, 300.0); }', fragmentShader: 'uniform float uNight, uTime; varying float vF; void main(){ float d = min(length(gl_PointCoord - 0.5) * 2.0, 1.0), k = 1.0 - d; gl_FragColor = vec4(vec3(1.0, 0.6, 0.27) * (k * k * k * 0.75 + exp(-d * d * 60.0) * 1.8) * vF * (0.12 + 0.88 * uNight) * (1.0 + 0.08 * sin(uTime * 7.0)), 1.0); }' })); [-1.65, 0, 1.65].forEach((x, i) => b.attributes.position.setXYZ(this.lamps.length + i, x, Y0 + 3.4, P.L + 0.25)) /* (and what comes out at her stern windows) */; h.frustumCulled = false; h.renderOrder = 8; h.name = 'sea:perch:halo'; g.add(h); }
    /* the hammocks, each with the shape of one who has got out of it */
    HAMMOCKS.forEach(([x, a, b], i) => { const h = new THREE.Group(), l = (b - a) / 2, M = new Mesher(20 + i); h.position.set(x, P.waist - 0.24, (a + b) / 2); cloth(M, 14, 8, (u, v) => { const s = u * 2 - 1, w = v * 2 - 1, open = Math.pow(Math.max(0, 1 - s * s), 0.45); return [w * 0.36 * open + 0.05 * w, -0.86 + 0.6 * s * s + 0.24 * w * w * open, s * (l - 0.5)]; }, 0xb9ac8c, 0xa79a7a); M.ink(INK.rope, SURF.cloth, 0.1); for (const s of [-1, 1]) for (const w of [-1, -0.4, 0.4, 1]) spar(M, [w * 0.05, -0.26 + 0.24 * 0, s * (l - 0.5)], [0, 0, s * l], 0.008, 0.008, 4, false); if (i % 2) cloth(M, 8, 5, (u, v) => { const w = v * 2 - 1, q = Math.sqrt(1 - (u * 2 - 1) ** 2 * 0.5); return [w * 0.33 * q, -0.79 + 0.24 * w * w * q + 0.03 * Math.sin(u * 11 + v * 5), -0.5 + u * 1.1]; }, i > 2 ? 0x5f3a35 : 0x31505a, undefined); put(M, 'hammock', h); aboard.add(h); this.hung.push({ o: h, k: 0.24, late: 0.5 + i * 0.13 }); });
    /* the wheel, that is held by nobody and is eased a spoke or two each way */
    { const w = this.wheel = new THREE.Group(), M = new Mesher(5), at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, 0]; w.position.set(0, P.quarter + 0.98, P.helm); M.ink(INK.mast, SURF.wood, 0.06); for (let i = 0; i < 20; i++) spar(M, at(i / 20 * 6.2832, 0.55), at((i + 1) / 20 * 6.2832, 0.55), 0.045, 0.045, 6, false); for (let i = 0; i < 8; i++) { M.ink(i ? INK.mast : INK.band, SURF.wood, 0.05); spar(M, at(i / 8 * 6.2832, 0.05), at(i / 8 * 6.2832, 0.78), 0.028, 0.022, 6); } M.ink(INK.band, SURF.gilt); spar(M, [0, 0, -0.1], [0, 0, 0.12], 0.1, 0.1, 10); put(M, 'wheel', w); aboard.add(w); }
    /* the cup that rolls on the cabin's table; the pot's steam; her pennant; the fish that is not dead, and two in her hold that are doing well */
    { const M = new Mesher(6); M.ink(0x8f8f88, SURF.gilt, 0.03); spar(M, [0, 0, -0.05], [0, 0, 0.05], 0.036, 0.042, 14, false); spar(M, [0, 0, -0.05], [0, 0, -0.045], 0.036, 0.036, 14); spar(M, [0, 0, 0.046], [0, 0, 0.052], 0.045, 0.045, 14, false); M.ink(0x3a3833); spar(M, [0, 0, 0.05], [0, 0, -0.044], 0.036, 0.032, 14, false); const c = this.cup = new THREE.Group(); c.position.set(...SPOTS.cup); put(M, 'cup', c); aboard.add(c); }
    { const n = 22, p = new THREE.PlaneGeometry(6.2, 1, n, 1); p.translate(3.1, 0, 0); p.rotateY(Math.PI / 2); const A = p.attributes.position; for (let i = 0; i < A.count; i++) { const k = -A.getZ(i) / 6.2; A.setY(i, A.getY(i) * 0.62 * (1 - k * 0.82)); } p.computeVertexNormals(); const m = this.flag = new THREE.Mesh(p, lambert({ color: 0x2c5a5c }, { key: 'perch:flag', vmain: 'float k_ = -position.z / 6.2; transformed.x += k_ * 0.55 * sin(position.z * 1.7 + uTime * 5.2); transformed.y += k_ * 0.24 * sin(position.z * 1.1 + uTime * 3.9) - k_ * k_ * 0.5;' })); m.position.set(0, Y0 + P.masts[1][1] - 0.9, P.masts[1][0]); m.castShadow = true; m.name = 'sea:perch:flag'; g.add(m); }
    const F = (n, l) => { const o = new THREE.Group(), M = new Mesher(n); fish(M, 0, 0, 0, 0, l, 0x8d9aa0, n > 40); put(M, 'fish', o); aboard.add(o); return o; }; this.live = F(31, 0.42); this.live.rotation.order = 'YXZ'; this.live.position.set(FLAP[0], P.waist + 0.01, FLAP[1]); this.swims = [F(41, 0.34), F(42, 0.28)];

    const n = Zones.sea.n, [cx, cz] = CABIN.chest, here = () => this.pinned; G.emit('built', 'sea', { chests: [{ id: 'sea-perch', zone: 'sea', x: cx, z: cz, y: Y0 + P.waist, yaw: 0, reach: 3 }] });
    this.chest = (G.chests || []).find((q) => q.def.id === 'sea-perch'); for (const l of Zones.sea.grid.values()) for (const it of l) if (it.id >= n && !this.boxes.includes(it)) this.boxes.push(it);
    (Zones.sea.landings || (Zones.sea.landings = [])).push({ x: LEDGE.x, z: LEDGE.z, r: 9, wide: 9, perch: true });
    /* the ways up: her ratlines on both sides, and her battens from the rock. Offered once at the foot of each, and at the top to come down by */
    this.ways = [...climbs.map((p, i) => ({ id: 'mast' + i, e: i ? -1 : 1, rest: 7, p })), ...boards.map((p, i) => ({ id: 'side' + i, e: i ? -1 : 1, rest: 99, p }))].map((w) => ({ ...w, p: w.p.map(([x, y, z]) => [x, y + Y0, z]) }));
    for (const w of this.ways) for (const [i, label] of w.rest < 99 ? [[0, 'Climb the mast'], [w.rest, 'Climb to the top']] : [[0, 'Climb aboard']]) { const [x, y, z] = w.p[i]; addSpot({ id: 'sea:perch:' + w.id + ':' + i, zone: 'sea', x, y, z, r: 1.1, label, when: () => here() && !this.on, act: () => this.take(w, i) }); }
    /* her cabin's door, tried from the deck: it answers, and in the words every barred door has (Session 3874) */
    addSpot({ id: 'sea:perch:door', zone: 'sea', x: 0, y: Y0 + P.waist, z: P.zq - 0.35, r: 1.3, label: 'Try the door', when: () => here() && !this.on && G.player.pos.z < P.zq && Math.abs(G.player.pos.y - Y0 - P.waist) < 0.8, act: () => { say('deny'); G.emit('note', 'It is barred from the other side.'); } });
    const low = [[14.8, 0.72, 3.9], [13.1, 0.72, -5.1], [15.6, 0.72, -1.4], [-13.6, 1.1, 7.5], [-15.8, 0.4, 3.2], [6.5, 0.7, -15.2]].map(([x, y, z], i) => [x, y + 0.02, z, i * 1.3, i < 3 ? 0.5 : 0.2]); perch({ region: 'sea', id: 'sea:perch', kind: 'gull', at: low, near: 7, r: 24, far: 420, when: here });   /* on the rocks at the foot. None sits on her */
    const box = (z0, z1, hx, y0, y1, dark) => gloomVolume({ zone: 'sea', x: 0, z: (z0 + z1) / 2, hx, hz: (z1 - z0) / 2, mouth: [1e4, 1e4], ramp: [0, 1], top: Y0 + y1, dark: () => (this.pinned ? dark : 0) }); box(P.holdZ[0], P.holdZ[1], 3.6, P.hold, P.waist - 0.06, 0.5);
    under({ id: 'sea:perch:hold', zone: 'sea', kind: 'chamber', size: 7, box: [-3.5, 3.5, P.holdZ[0], P.holdZ[1]], at: (x, y, z) => (this.pinned && y > Y0 + P.hold - 0.5 && y < Y0 + 0.9 && z > P.holdZ[0] && z < P.holdZ[1] ? { k: 0.8 } : null) });
    const was = G.surfaceAt; G.surfaceAt = (x, z) => (this.pinned && G.zone === 'sea' && G.player.pos.y > TOP + 0.4 ? 'step_wood' : was(x, z)); this.pin(false, true);
  },
  pin(on, now) {
    if (on === this.pinned && !now) return; this.pinned = on; for (const b of this.boxes) b.dead = !on; if (this.chest) this.chest.group.visible = on && G.zone === 'sea'; if (!on) this.on = null; for (const q of Zones.sea.landings || []) if (q.perch) q.r = on ? q.wide : 0;
    const roof = (id, z0, z1, hx, floor, top) => shelter({ id: 'sea:perch:' + id, zone: 'sea', kind: 'wood', x: 0, z: (z0 + z1) / 2, hx: on ? hx : 0, hz: on ? (z1 - z0) / 2 : 0, top: Y0 + top, floor: Y0 + floor }); roof('hold', P.holdZ[0], P.holdZ[1], 2.9, P.hold - 0.2, P.waist - 0.1); roof('cabin', P.zq, P.L, 3.2, P.waist - 0.2, P.quarter - 0.1);
    for (const l of this.lamps) { const i = GLOWS.indexOf(l.glow); if (on && i < 0) GLOWS.push(l.glow); else if (!on && i >= 0) GLOWS.splice(i, 1); }
  },

  /* ---- up her ropes and her side */
  take(w, i) { const p = G.player; this.on = { w, i, to: i, held: true }; p.act = null; p.block = false; p.leaping = p.gliding = false; p.charge = -1; this.pull(1); },
  pull(by) {
    const c = this.on, p = G.player, n = c.i + by; if (n < 0 || n >= c.w.p.length) return this.off(); const [x, y, z] = c.w.p[n]; c.to = n; c.by = by; p.mode = 'mantle'; p.u = 0; p.vel.set(0, 0, 0); p.yaw = c.w.e * Math.PI / 2; p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x, y, z, secs: PULL, ...this.holds(c.w, Math.min(c.i, n), by > 0 && (n === c.w.rest || n === c.w.p.length - 1 || (n === 1 && c.w.rest < 99))) }; c.hang = false; say('fog_rope', p.pos, 0.35);
  },
  /* what the hands and feet are on between place i of a way and the next (actors/climb.js; Session 3905): `over`, the pull that ends on something to stand on */
  holds(w, i, over) {
    const H = w.on || (w.on = w.rest < 99 ? ratlines(w.e).map((o) => wayOf(o)) : [wayOf(battens(w.e))]), rail = (o) => (over || w.rest === 99 && i === 2 ? { rise: Math.max(0, o.edge[1] - w.p[i + 1][1]) } : null);
    if (w.rest === 99) return { way: H[0], on: !over, slow: true, ...rail(H[0]) }; return i === 0 ? { lip: H[0].p[0], on: false } : { way: H[i < w.rest ? 0 : 1], on: !over, slow: true };
  },
  off() { const p = G.player; this.on = null; if (p.mode === 'mantle') { p.mode = 'move'; p.u = 0; } p.grounded = true; p.airT = 0; p.vel.set(0, 0, 0); },
  climb() {
    const c = this.on, p = G.player; if (!c) return; if (p.dead || p.down || G.zone !== 'sea') { this.on = null; return; }
    if (!c.hang) { if (p.mode === 'mantle') return; c.i = c.to; const end = c.w.p.length - 1; c.done = c.i === 0 || c.i === end || c.i === c.w.rest; c.hang = true; }
    /* held where the last pull ended: the hands on the rung over it */
    const [x, y, z] = c.w.p[c.i]; if (Input.pressed('jump')) { this.on = null; p.mode = 'move'; p.u = 0; p.grounded = false; p.vel.set(c.w.e * 2.6, 5, 0); return; }
    Input.move(mv); /* at a place to stand, he is let go of once the way that brought him there is */ if (c.done) { if (mv[1] * c.by > 0.35) { p.mode = 'mantle'; p.man = { x0: x, y0: y, z0: z, x, y, z, secs: 1e5, ...this.holds(c.w, Math.min(c.i, c.w.p.length - 2), false) }; p.u = 0; p.pos.set(x, y, z); return; } return this.off(); }
    if (mv[1] > 0.35) return this.pull(1); if (mv[1] < -0.35) return this.pull(-1); const up = c.w.p[c.i + 1]; p.mode = 'mantle'; p.u = 0; p.pos.set(x, y, z); p.man = { x0: x, y0: y, z0: z, x: up[0], y: up[1], z: up[2], secs: 1e5, ...this.holds(c.w, c.i, false) };
  },

  update(dt) {
    if (!this.made) return; const p = G.player; if (this.chest) this.chest.group.visible = this.pinned && G.zone === 'sea'; if (!this.pinned) return; this.climb(); const t = G.t, y = p.pos.y - Y0, on = y > -1.6 && Math.abs(p.pos.x) < 9 && Math.abs(p.pos.z) < 18, d = Math.hypot(p.pos.x, p.pos.z), below = on && y < 1 && y > -0.8 && d < 9.7 && Math.abs(p.pos.x) < 3;
    if (on) {
      if ((this.run -= dt) <= 0) { this.run = 2.3; let best = 99, bz = 0, be = 1; for (const z of P.scuppers) for (const e of [-1, 1]) { const q = Math.hypot(p.pos.x - e * half(z), p.pos.z - z); if (q < best) { best = q; bz = z; be = e; } } if (!below && y < 9) say('perch_run', _v.set(be * half(bz), Y0 + 1, bz), clamp(0.55 - best * 0.05, 0.12, 0.5)); }
      const h = heel(t, 0.4); if (Math.sign(h) !== this.last) { this.last = Math.sign(h) || 1; if (below || (y > 1.5 && y < 3 && p.pos.z < P.zq)) say('perch_wash', _v.set(-this.last * 1.8, Y0 + POOL, clamp(p.pos.z, -7, 9)), below ? 0.7 : 0.12); if (p.pos.z > P.zq && y > 1.5 && y < 3.4) say('perch_cup', _v.set(SPOTS.cup[0], Y0 + SPOTS.cup[1], SPOTS.cup[2]), 0.45); }
      if ((this.creak -= dt) <= 0) { this.creak = 3.2 + Math.random() * 5; say(Math.random() < 0.25 && !below ? 'ship_canvas' : 'ship_creak', _v.set((Math.random() - 0.5) * 4, Y0 + (below ? 1 : 4), p.pos.z + (Math.random() - 0.5) * 6), below ? 0.55 : 0.32); }
      if ((this.flap -= dt) <= 0) { this.flap = 3.5 + Math.random() * 5; this.flop = t; if (y > 1.5 && Math.hypot(p.pos.x - FLAP[0], p.pos.z - FLAP[1]) < 12) say('perch_flap', _v.set(FLAP[0], Y0 + P.waist, FLAP[1]), 0.5); }
    }
    /* where it comes down into the sea; and a drop of it here and there from her sails and her rigging */
    if (!G.noDraw && G.fx) {
      if (y < 4 && d < 90) for (let i = 0; i < 2; i++) { const f = FALLS[Math.floor(Math.random() * FALLS.length)], a = Math.random() * 6.28; G.fx.soft.emit(f[0] + (Math.random() - 0.5) * 1.1, 0.12, f[1] + (Math.random() - 0.5) * 1.1, Math.cos(a) * 0.9, 0.9 + Math.random() * 1.3, Math.sin(a) * 0.9, 0.5 + Math.random() * 0.4, 0.1 + Math.random() * 0.14, 0.85, 0.92, 0.95, 0.5, 7, 0.6, 0.4); }
      if (on && !below && Math.random() < dt * 34) G.fx.soft.emit((Math.random() - 0.5) * 9, Y0 + 5 + Math.random() * 5, -9 + Math.random() * 20, 0, -2, 0, 0.9, 0.028, 0.75, 0.84, 0.88, 0.8, 16, 0);
      if (on && p.pos.z > P.zq && Math.random() < dt * 9) { const q = SPOTS.pot; G.fx.soft.emit(q[0] + (Math.random() - 0.5) * 0.1, Y0 + q[1] + 0.05, q[2] + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.06, 0.24 + Math.random() * 0.12, (Math.random() - 0.5) * 0.06, 1.7, 0.09, 0.8, 0.78, 0.74, 0.16, -0.02, 0.4, 0.13); }
    }
  },
  /* `x`, `z`: where the pillar is in the loaded numbers */
  draw(dt, x, z) {
    if (!this.made) return; const g = this.group, e = G.camera.position, d = Math.hypot(e.x - x, e.z - z), t = G.t; g.position.set(x, 0, z); g.visible = d < 4200; if (!g.visible) return; this.near.visible = d < 260; this.falls.visible = d < 1500;
    const A = this.halo.geometry.attributes.position; this.lamps.forEach((l, i) => { if (l.h) { const a = heel(t, 0.35) * 0.2; _v.set(l.h.position.x + Math.sin(a) * l.drop, l.h.position.y - Math.cos(a) * l.drop, l.h.position.z); } else _v.set(...l.at); this.flames[i].position.set(_v.x, _v.y + Y0 - 0.06 * l.size, _v.z); A.setXYZ(i, _v.x, _v.y + Y0, _v.z); l.glow.x = _v.x; l.glow.y = _v.y + Y0 - (l.h ? 0.35 : 0.2); l.glow.z = _v.z + (l.at ? -0.3 : 0); /* (light goes through planks: seen from over them, hers in the hold is let down) */ if (l.hold) l.k = lerp(l.k, G.player.pos.y < Y0 + 0.9 ? 1 : 0.12, Math.min(1, dt * 4)); l.glow.r = l.r * (l.k ?? 1) * (0.92 + 0.08 * Math.sin(t * 7 + i) * Math.sin(t * 2.9)); }); A.needsUpdate = true; this.halo.visible = d > 14 || (U.uNight.value || 0) > 0.2; if (!this.near.visible) return;
    for (const h of this.hung) h.o.rotation.z = heel(t, h.late) * h.k; this.pool.rotation.z = -heel(t, 0.8) * 0.036; this.wheel.rotation.z = heel(t, -0.9) * 0.55 + 0.1 * Math.sin(t * 0.9);
    { const a = heel(t, 0.7), c = SPOTS.cup; this.cup.position.x = c[0] - 0.17 + a * 0.16; this.cup.rotation.z = -a * 0.16 / 0.04; this.cup.rotation.y = 0; }
    { const q = t - this.flop, k = q > 0 && q < 0.75 ? Math.abs(Math.sin(q * 12.6)) * (1 - q / 0.75) : 0; this.live.position.y = P.waist + 0.01 + k * 0.13; this.live.rotation.set(k * 0.5, 0.9 + 0.7 * Math.sin(Math.floor(this.flop * 3.1)) + k * 0.8, k * 0.45); }
    this.swims.forEach((o, i) => { const a = t * (0.23 + i * 0.07) * (i ? -1 : 1) + i * 2, rx = 1.05 + i * 0.25, rz = 1.5 + i * 0.6, zc = i ? 4.6 : -5.6; o.position.set(Math.cos(a) * rx, POOL - 0.13, zc + Math.sin(a) * rz); const dx = -Math.sin(a) * rx * (i ? -1 : 1), dz = Math.cos(a) * rz * (i ? -1 : 1); o.rotation.y = Math.atan2(dz, -dx) + 0.12 * Math.sin(t * 6 + i); });
  },
};
G.seaperch = Perch;
