/* global THREE */
// The Sky Leviathan's body (Session 3671; Michael's choice of 26 Dec 2026, DECISION #3184: "Bone and thin sails, as long
// as a house"). OG-088's own creature: a long pale skull like a fish's and a bird's with one great dark blue eye a side, a
// body of open ribs and woven bone with a cold light in it, bare spines with torn, see-through sails between them. No flesh.
//
// It is built lying straight, its nose toward -z, its middle line on the z axis, and hung on a chain of NODES joints
// STEP metres apart, one skull, one jaw and two joints a sail. actors/leviathan.js says where the chain is each frame
// (`Body.set`); nothing of the body decides anything (what it does brought down is the foot of this file). Two skinned meshes (bone, sails) and one of points (the light): three draws.
import { lambert } from '../render/shared.js';
import { rng, clamp, damp, lerp, smooth, sat, TAU } from '../core/util.js';
import { G } from '../game/ctx.js';
import { Shots } from '../game/shots.js';
import { cry } from './leviathan-sounds.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
export const NODES = 21, STEP = 0.68, LONG = (NODES - 1) * STEP;   /* 13.6 m of spine behind a skull of 2.7 */
export const SAILS = 6;   /* 0..2 the right side, front to back; 3..5 the left */
/* how thick it is at a distance behind the skull */
const RAD = [[-0.4, 0.52], [0.5, 0.5], [1.4, 0.78], [2.8, 1.12], [4.2, 1.1], [5.8, 0.8], [7.4, 0.5], [9.5, 0.27], [11.8, 0.13], [13.6, 0.04]];
export function thick(z) { for (let i = 1; i < RAD.length; i++) if (z <= RAD[i][0]) { const a = RAD[i - 1], b = RAD[i]; return lerp(a[1], b[1], smooth(a[0], b[0], z)); } return 0.04; }
/* each pair of sails: where along it they grow, how long the great spine is, how far back it lies (radians), the web's back corner */
export const RIG = [{ z: 2.0, len: 5.7, back: 0.62, tail: 3.0 }, { z: 3.9, len: 4.9, back: 0.8, tail: 2.9 }, { z: 6.0, len: 3.9, back: 0.95, tail: 2.7 }];
const JB = { skull: NODES, jaw: NODES + 1, sail: (i, k) => NODES + 2 + i * 2 + k }, JOINTS = NODES + 2 + SAILS * 2;
const side = (i) => (i < 3 ? 1 : -1), rootOf = (i, o = new V3()) => { const r = RIG[i % 3], t = thick(r.z); return o.set(side(i) * t * 0.82, t * 0.42, r.z); };
/* a point of a sail at rest: `u` along the great spine, `v` across the web to its back corner */
function sailPt(i, u, v, o = new V3()) {
  const r = RIG[i % 3], s = side(i), root = rootOf(i, o), a = r.back + v * 0.92, l = r.len * u * lerp(1, 0.66, v) * (1 - 0.3 * Math.sin(v * Math.PI) * u);   /* the web is drawn in between its two spines */
  o.x = root.x + s * Math.cos(a) * l; o.z = root.z + Math.sin(a) * l; o.y = root.y + 0.5 * Math.sin(u * 2.2) * (1 - v * 0.5) - v * u * (0.5 + r.len * 0.2); return o;
}

// ---- the mesh
class Cut {
  constructor() { this.p = []; this.c = []; this.i = []; this.si = []; this.sw = []; this.inf = []; }
  v(x, y, z, c, B, k = 0, g = 0) { this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); const b = B(x, y, z); this.si.push(b[0], b[1], 0, 0); this.sw.push(1 - b[2], b[2], 0, 0); this.inf.push(k, g); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /* a bent rod through points, its thickness at each */
  rod(pts, rad, seg, col, B, k = 0, flat = 1) {
    const n = pts.length, T = new V3(), U = new V3(), W = new V3(), up = new V3(0, 1, 0); let last = null;
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); if (!i) { U.crossVectors(T, Math.abs(T.y) > 0.9 ? new V3(1, 0, 0) : up).normalize(); } else U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);
      const ring = [], r = Math.max(rad[i], 0.004); for (let s = 0; s < seg; s++) { const a = s / seg * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r * flat; ring.push(this.v(pts[i].x + U.x * x + W.x * y, pts[i].y + U.y * x + W.y * y, pts[i].z + U.z * x + W.z * y, col, B, k)); }
      if (last) for (let s = 0; s < seg; s++) this.quad(last[s], ring[s], ring[(s + 1) % seg], last[(s + 1) % seg]); last = ring;
    }
  }
  /* a skin over a grid of points, both faces of it standing apart only by its shader */
  grid(nu, nv, at, B, k = 0, closed = false) {
    const first = this.p.length / 3; for (let u = 0; u <= nu; u++) for (let v = 0; v < (closed ? nv : nv + 1); v++) { const q = at(u / nu, v / nv); this.v(q.x, q.y, q.z, q.c, B, k, q.g || 0); }
    const w = closed ? nv : nv + 1; for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = first + u * w + v, b = first + u * w + (v + 1) % w; this.quad(a, a + w, b + w, b); }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.inf, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
const onSpine = (x, y, z) => { const j = clamp(z / STEP, 0, NODES - 1.001), a = Math.floor(j); return [a, a + 1, j - a]; };
const onSail = (i) => { const r = RIG[i % 3], q = rootOf(i); return (x, y, z) => { const d = Math.hypot(x - q.x, z - q.z) / r.len; return [JB.sail(i, 0), JB.sail(i, 1), smooth(0.3, 0.72, d)]; }; };
const one = (j) => () => [j, j, 0];
const mixc = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k));
const PALE = [0.47, 0.375, 0.26], BONE = [0.33, 0.255, 0.17], DARK = [0.17, 0.13, 0.09], OLD = [0.225, 0.172, 0.115];
const tone = (R, c, k = 0.12) => { const m = 1 + (R() - 0.5) * 2 * k; return [c[0] * m, c[1] * m, c[2] * m]; };

/* the skull: short and deep, a domed brow that runs back in one curve into the neck, a blunt snout, a heavy cheek; a skin
   laid round a line from the nape to the snout, pressed in where the eye is sunk. `z` runs back */
const HEAD = { back: 0.6, nose: -1.55, eye: new V3(0.5, 0.1, -0.74), eyeR: 0.29 }, HINGE = new V3(0, -0.44, -0.24);
const prof = (t, P) => { for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return lerp(P[i - 1][1], P[i][1], smooth(P[i - 1][0], P[i][0], t)); return P[P.length - 1][1]; };
/* t: 0 the back of it, 1 the end of the snout */
const wide = (t) => prof(t, [[0, 0.5], [0.25, 0.7], [0.45, 0.74], [0.66, 0.6], [0.84, 0.46], [0.95, 0.34], [1, 0.01]]), top = (t) => prof(t, [[0, 0.6], [0.2, 0.78], [0.4, 0.82], [0.62, 0.66], [0.82, 0.4], [0.94, 0.2], [1, -0.08]]), low = (t) => prof(t, [[0, -0.5], [0.28, -0.6], [0.44, -0.5], [0.58, -0.34], [0.85, -0.27], [0.96, -0.24], [1, -0.1]]);
const tOf = (z) => (HEAD.back - z) / (HEAD.back - HEAD.nose);
function skull(C, R) {
  const B = one(JB.skull), J = one(JB.jaw), e = HEAD.eye;
  C.grid(72, 64, (u, v) => {
    const t = 1 - Math.pow(1 - u, 1.35), z = lerp(HEAD.back, HEAD.nose, t), a = v * TAU, w = wide(t), T = top(t), L = low(t), s = Math.sin(a), c = Math.cos(a), mid = (T + L) / 2, h = (T - L) / 2;
    let x = Math.sign(s) * Math.pow(Math.abs(s), 0.86) * w, y = mid + c * h; const ax = Math.abs(x), sg = Math.sign(x) || 1;
    /* seams that run to the snout, a low keel down the brow */
    const ridge = Math.sin(a * 11 + Math.sin(z * 2.9) * 1.5 + z * 1.6) * 0.02 * Math.min(1, (1 - t) * 6) * Math.min(1, t * 6); x += s * ridge; y += c * ridge;
    y += Math.exp(-(x * x) / 0.008) * 0.05 * (c > 0 ? 1 : 0) * Math.sin(Math.min(1, t * 1.1) * Math.PI);
    /* the socket: deep, its rim thick, thickest above */
    const dy = y - e.y, dz = z - e.z, k = Math.hypot(dy * 1.12, dz) / HEAD.eyeR; let col = BONE, g = 0;
    if (ax > 0.12) { const pit = 1 - smooth(0.95, 1.6, k), rim = Math.exp(-(((k - 1.75) / 0.3) ** 2)) * (dy > 0 ? 1 : 0.45 + 0.55 * smooth(-0.2, 0.3, dz)); x -= sg * pit * Math.min(0.32, Math.max(0, ax - 0.22)); x += sg * rim * (dy > 0 ? 0.13 : 0.07); y += rim * (dy > 0 ? 0.03 : -0.01); col = pit > 0.35 ? [0.025, 0.022, 0.024] : mixc(BONE, PALE, 0.35 + rim * 0.65); }
    const nd = Math.hypot((z + 1.3) * 4.2, (y + 0.0) * 9); if (nd < 1 && ax > 0.1) { x *= 1 - 0.2 * (1 - nd * nd); if (nd < 0.8) col = DARK; }
    return { x, y, z, c: col, g };
  }, B, 0, true);
  const knob = (o, r, col, b) => C.grid(9, 12, (u, v) => { const a = v * TAU, q = u * Math.PI, m = r * (1 + 0.1 * Math.sin(a * 3 + q * 4)); return { x: o.x + Math.cos(q) * m * 0.75, y: o.y + Math.sin(q) * Math.cos(a) * m, z: o.z + Math.sin(q) * Math.sin(a) * m * 1.15, c: col }; }, b, 0, true);
  for (const s of [1, -1]) {
    const P = (l) => l.map((q) => new V3(q[0] * s, q[1], q[2]));
    /* the brow, heavy over the eye, going back into the first of the spines; two more spines from the crown; the cheek's arch down to the hinge */
    C.rod(P([[0.22, 0.2, -1.36], [0.46, 0.4, -1.1], [0.68, 0.47, -0.78], [0.74, 0.4, -0.4], [0.7, 0.46, 0.05], [0.72, 0.64, 0.6], [0.84, 0.74, 1.15], [1.02, 0.66, 1.62]]), [0.02, 0.085, 0.13, 0.13, 0.115, 0.085, 0.045, 0.004], 9, PALE, B);
    C.rod(P([[0.3, 0.72, -0.35], [0.38, 0.86, 0.15], [0.42, 1.06, 0.65], [0.5, 1.14, 1.15], [0.58, 1.06, 1.5]]), [0.05, 0.09, 0.065, 0.032, 0.004], 8, BONE, B);
    C.rod(P([[0.36, -0.16, -1.3], [0.56, -0.2, -0.98], [0.7, -0.26, -0.62], [0.76, -0.34, -0.3], [0.74, -0.3, 0.1], [0.78, -0.16, 0.55], [0.92, -0.14, 0.98], [1.06, -0.26, 1.24]]), [0.02, 0.07, 0.095, 0.12, 0.1, 0.065, 0.03, 0.004], 9, BONE, B);
    knob(new V3(0.66 * s, HINGE.y, HINGE.z), 0.17, PALE, B); knob(new V3(0.6 * s, HINGE.y - 0.04, HINGE.z - 0.04), 0.17, OLD, J);
    for (let i = 0; i < 7; i++) { const z = -0.72 - i * 0.105, t = tOf(z), x = wide(t) * 0.8; C.rod(P([[x, low(t) + 0.06, z], [x * 0.98, low(t) - 0.03, z + 0.015], [x * 0.95, low(t) - 0.075 - 0.04 * R(), z + 0.045]]), [0.03, 0.022, 0.003], 5, PALE, B); }
    /* the eye */
    const cx = (e.x - 0.2) * s; C.grid(18, 26, (u, v) => { const a = v * TAU, b = u * Math.PI, r = HEAD.eyeR * 0.98; return { x: cx + s * Math.cos(b) * r, y: e.y + Math.sin(b) * Math.cos(a) * r, z: e.z + Math.sin(b) * Math.sin(a) * r * s, c: [0.02, 0.03, 0.06], g: 0 }; }, B, 2, true);
    /* the under jaw's edge, from the hinge to the chin, its few teeth, and a barb under it */
    C.rod(P([[0.6, -0.44, -0.24], [0.6, -0.5, -0.55], [0.5, -0.45, -0.9], [0.36, -0.4, -1.2], [0.08, -0.4, -1.42]]), [0.11, 0.1, 0.075, 0.06, 0.05], 8, PALE, J);
    for (let i = 0; i < 5; i++) { const z = -0.86 - i * 0.11, x = wide(tOf(z)) * 0.72 * s; C.rod([new V3(x, -0.42, z), new V3(x * 0.98, -0.34, z), new V3(x * 0.95, -0.28 + 0.03 * R(), z + 0.03)], [0.024, 0.017, 0.003], 5, PALE, J); }
    C.rod(P([[0.3, -0.52, -1.0], [0.34, -0.72, -0.85], [0.42, -0.86, -0.55], [0.5, -0.84, -0.3]]), [0.05, 0.036, 0.018, 0.003], 6, BONE, J);
  }
  /* the under jaw itself: two thirds of what is over it, closed all round and rounded at both ends */
  C.grid(26, 26, (u, v) => { const z = lerp(-0.12, -1.45, u), a = v * TAU, end = Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.8)))), w = wide(tOf(z)) * 0.84 * end, h = lerp(0.2, 0.1, u) * end; return { x: Math.sin(a) * w, y: -0.5 + 0.08 * u + Math.cos(a) * h * (Math.cos(a) > 0 ? 0.6 : 1) + 0.012 * Math.sin(a * 9 + z * 6), z, c: Math.cos(a) > 0.3 ? DARK : BONE, g: 0 }; }, J, 0, true);
}
function trunk(C, R) {
  const B = onSpine, P = (a, z, k = 1, o = new V3()) => { const r = thick(z) * k; return o.set(Math.sin(a) * r, Math.cos(a) * r * 1.06, z); };
  /* the back: a chain of bones, each with a spur, tall over the shoulders */
  for (let i = 0; i < 44; i++) {
    const z = 0.1 + i * 0.305, r = thick(z), y = r * 1.0, s = 0.05 + r * 0.11, c = tone(R, PALE); if (z > LONG - 0.2) break;
    C.rod([new V3(0, y, z - 0.15), new V3(0, y + s * 0.3, z - 0.05), new V3(0, y + s * 0.3, z + 0.06), new V3(0, y, z + 0.15)], [s * 0.7, s * 1.35, s * 1.25, s * 0.6], 8, c, B);
    const h = (0.16 + 0.75 * Math.exp(-(((z - 2.6) / 2.2) ** 2)) + (i % 3 ? 0 : 0.22) * r) * (0.8 + R() * 0.4), k = z / LONG; C.rod([new V3(0, y + s, z), new V3((R() - 0.5) * 0.06, y + s + h * 0.55, z + h * 0.4), new V3((R() - 0.5) * 0.1, y + s + h, z + h * 1.05)], [s * 0.62, s * 0.4, 0.006], 6, c, B); if (k > 0.8) i++;
  }
  /* ribs: each springs from the back, bellies out and comes to a point below, never closing */
  for (let i = 0; i < 25; i++) for (const s of [1, -1]) {
    const z = 0.75 + i * 0.335 + (R() - 0.5) * 0.07, q = [], w = [], end = lerp(2.75, 2.2, sat((z - 4) / 5)) - R() * 0.22, sweep = 0.35 + 0.4 * sat(z / 8), wd = 0.055 + 0.035 * thick(z), c = tone(R, i % 4 ? BONE : PALE);
    for (let k = 0; k <= 11; k++) { const u = k / 11, a = u * end * s; q.push(P(a, z + sweep * u * u * 1.3, 1 + 0.05 * Math.sin(u * 5 + i))); w.push(wd * (u < 0.12 ? 0.8 : 1.15 - 0.95 * u * u)); } q[11].y -= 0.08; C.rod(q, w, 6, c, B, 0, 1.5);
  }
  /* the weave over them: long strands that wander round the cage from the neck to the tail, as OG-088's bone is woven */
  for (let i = 0; i < 26; i++) { const a0 = (R() - 0.5) * 4.6, tw = (R() - 0.5) * 1.5, z0 = -0.2 + R() * 3.2, z1 = z0 + 3 + R() * 6.5, q = [], w = [], n = 26, f = R() * 6; for (let k = 0; k <= n; k++) { const u = k / n, z = Math.min(z0 + (z1 - z0) * u, LONG); q.push(P(a0 + tw * u + 0.16 * Math.sin(u * 9 + f), z, 1.045 + 0.02 * Math.sin(u * 14 + f))); w.push((0.026 + 0.028 * (i % 3 === 0 ? 1 : 0.3)) * Math.sin(Math.min(1, u * 4 + 0.15) * 1.57) * (1 - u * 0.75)); } C.rod(q, w, 5, tone(R, i % 3 ? OLD : BONE), B, 0, 0.7); }
  /* the neck: great round bones, each lapped by the one before it, broader toward the shoulders */
  for (let i = 0; i < 8; i++) { const z = 0.12 + i * 0.27, L = 0.46, c = mixc(BONE, PALE, 0.2 + 0.25 * R()); C.grid(9, 34, (u, v) => { const a = v * TAU, zz = z + (u - 0.12) * L, under = sat(-Math.cos(a) * 1.4), r = thick(z) * (0.8 + 0.3 * Math.sin(Math.min(1, u * 1.15 + 0.1) * 2.6)) * (1 - 0.14 * under) * (1 + 0.035 * Math.sin(a * 7 + i * 2)); return { x: Math.sin(a) * r, y: Math.cos(a) * r * 1.06, z: zz, c: u > 0.88 ? OLD : c, g: 0 }; }, B, 0, true); }
  /* and inside the ribs something dark and sinewy, that is not flesh: what light there is comes out between its cords */
  C.grid(64, 30, (u, v) => { const z = lerp(1.7, 11.5, u), a = v * TAU + 0.5 * Math.sin(z * 0.9), r = thick(z) * (0.8 + 0.07 * Math.sin(a * 6 + z * 2.2) + 0.04 * Math.sin(a * 11 - z * 3.1)); return { x: Math.sin(a) * r, y: Math.cos(a) * r, z, c: [0.045, 0.038, 0.036], g: 0 }; }, B, 9, true);
  /* two long bare limbs hanging from the breast, that only trail: fins that have lost their web */
  for (const s of [1, -1]) for (const [z, L, a] of [[2.5, 3.4, 2.25], [3.1, 2.7, 2.5], [6.3, 2.4, 2.2]]) { const o = P(a * s, z), q = [], w = []; for (let k = 0; k <= 10; k++) { const u = k / 10; const h = sat((u - 0.8) / 0.2) ** 2; q.push(new V3(o.x + s * (0.35 * Math.sin(u * 2.4) - 0.12 * h), o.y - L * 0.55 * Math.sin(u * 2.0) - 0.3 * h, o.z + L * u * (0.45 + 0.6 * u) - 0.16 * h)); w.push(0.1 * (1 - u) ** 0.85 * (1 + 0.5 * Math.exp(-(((u - 0.36) / 0.05) ** 2)))); } C.rod(q, w, 6, BONE, B); }
}
function spars(C, R) {
  for (let i = 0; i < SAILS; i++) {
    const B = onSail(i), L = RIG[i % 3].len, run = (v, u0, u1, r0, over, col) => { const q = [], w = [], n = 20; for (let k = 0; k <= n; k++) { const u = lerp(u0, u1, k / n) * (1 + over * (k / n)); const o = sailPt(i, u, v), h = v === 0 || v === 1 ? sat((u - 0.93) / 0.22) ** 2 : 0; o.y -= h * 0.5; o.z += h * 0.42; o.x -= side(i) * h * 0.2; q.push(o); w.push(r0 * Math.pow(1 - k / n, 0.75) * (1 + 0.35 * Math.exp(-(((k / n - 0.46) / 0.05) ** 2))) + 0.003); } C.rod(q, w, 7, col, B, 3 + i); };
    run(0, 0, 1, 0.12 + L * 0.008, 0.16, PALE); run(0.34, 0.03, 0.92, 0.06, 0.12, BONE); run(0.67, 0.03, 0.95, 0.055, 0.12, BONE); run(1, 0.02, 1, 0.075, 0.14, BONE);
    const q = rootOf(i); C.rod([new V3(q.x * 0.35, q.y + 0.35, q.z - 0.3), new V3(q.x * 0.8, q.y + 0.2, q.z - 0.1), new V3(q.x * 1.08, q.y, q.z), new V3(q.x * 1.1, q.y - 0.25, q.z + 0.35)], [0.07, 0.17, 0.2, 0.05], 8, tone(R, PALE), one(JB.sail(i, 0)));
  }
}
/* the sails' webs. aSail: which, how far out, how far across; and the tail's fan, which is nobody's to break (-1) */
function webs() {
  const p = [], uv = [], si = [], sw = [], idx = [], add = (q, a, u, v, b) => { p.push(q.x, q.y, q.z); uv.push(a, u, v); si.push(b[0], b[1], 0, 0); sw.push(1 - b[2], b[2], 0, 0); return p.length / 3 - 1; };
  const sheet = (nu, nv, at, id, B) => { const o = p.length / 3; for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) { const q = at(i / nu, k / nv); add(q, id, i / nu, k / nv, B(q.x, q.y, q.z)); } for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const a = o + i * (nv + 1) + k; idx.push(a, a + nv + 1, a + nv + 2, a, a + nv + 2, a + 1); } };
  for (let i = 0; i < SAILS; i++) sheet(16, 15, (u, v) => { const q = sailPt(i, 0.05 + u * 0.93, v); q.y -= 0.16 * Math.sin(((v * 3) % 1) * Math.PI) * u; return q; }, i, onSail(i));
  /* the crest over the shoulders, and the fan at the tail's end, up and down */
  sheet(24, 5, (u, v) => { const z = 0.9 + u * 5.2, r = thick(z); return new V3(0.02 * Math.sin(u * 30), r * 1.05 + v * (0.12 + 0.85 * Math.exp(-(((z - 2.8) / 1.9) ** 2))), z + v * 0.75); }, -1, onSpine);
  for (const s of [1, -1]) sheet(12, 9, (u, v) => { const a = lerp(0.15, 1.15, v), l = u * (2.5 - 1.1 * Math.sin(v * Math.PI)); return new V3(0.03 * Math.sin(v * 12), s * Math.sin(a) * l, 11.3 + Math.cos(a) * l); }, -1, onSpine);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aSail', new THREE.Float32BufferAttribute(uv, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function tail(C) { for (const s of [1, -1]) for (const [v, L] of [[0.15, 2.7], [0.48, 1.6], [0.82, 1.7], [1.15, 2.6]]) { const q = [], w = []; for (let k = 0; k <= 8; k++) { const u = k / 8, l = u * L; q.push(new V3(0, s * Math.sin(v) * l, 11.3 + Math.cos(v) * l)); w.push(0.045 * (1 - u) + 0.005); } C.rod(q, w, 5, BONE, onSpine); } }

// ---- what it is drawn with. `uTorn`: how far each sail is gone; `uLit`: the light in it; `uHit`, `uFlash`: where it was struck
function mats() {
  const u = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) }, lit: { value: 0.5 }, hit: { value: new V3() }, torn: { value: [0, 0, 0, 0, 0, 0] }, sore: { value: [0, 0, 0, 0, 0, 0] } };
  const U_ = { uFlash: u.flash, uTint: u.tint, uGlow: u.glow, uLit: u.lit, uHit: u.hit, uTorn: u.torn, uSore: u.sore };
  const bone = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'leviathan', uniforms: U_, vpars: 'attribute vec2 aInfo; varying vec2 vInfo; varying vec3 vRest; varying vec3 vRN;', vnormal: 'vInfo = aInfo; vRest = position; vRN = normal;',
    fpars: 'uniform sampler2D noiseTex; varying vec2 vInfo; varying vec3 vRest; varying vec3 vRN; uniform float uFlash, uLit; uniform vec3 uTint, uGlow, uHit; uniform float uSore[6];',
    fcolor: /* glsl */`{
      /* what of it is this near the eye is let through, grain by grain (as the stone giant is): a skull at the shoulder would be the whole picture */
      float nearK = smoothstep(0.9, 2.6, distance(vWPos, cameraPosition)); if (nearK < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > nearK) discard;
      float n1 = texture2D(noiseTex, vRest.zy * 0.35 + vRest.x * 0.2).r, n2 = texture2D(noiseTex, vec2(vRest.z * 0.5, vRest.y * 2.6 + vRest.x * 2.1)).g, n3 = texture2D(noiseTex, vRest.zx * 2.4 + vRest.y).b;
      vec3 c = diffuseColor.rgb * uTint * (0.6 + 0.6 * n1) * (0.62 + 0.76 * n2) * (0.8 + 0.4 * n3);
      c = mix(c, c * vec3(0.24, 0.21, 0.21), smoothstep(0.46, 0.86, n2 + 0.4 * (n3 - 0.5)) * 0.8); 
      /* bone catches the light along its upper side and is dark beneath */
      vec3 Nv = gl_FrontFacing ? vRN : -vRN; c *= 0.26 + 0.86 * smoothstep(-0.55, 0.8, Nv.y);
      if (vInfo.x > 8.5) { float cord = texture2D(noiseTex, vec2(vRest.z * 0.28 + 0.15 * vRest.y, atan(vRest.x, vRest.y) * 0.55 + vRest.z * 0.07)).r; c = diffuseColor.rgb * (0.35 + 1.1 * cord); }
      if (vInfo.x > 1.5 && vInfo.x < 2.5) c = vec3(0.004, 0.008, 0.02);
      diffuseColor.rgb = c; }`,
    flight: /* glsl */`{
      vec3 Vd = normalize(vViewPosition); float br = 0.8 + 0.4 * texture2D(noiseTex, vRest.xz * 0.2 + uTime * 0.07).r;
      if (vInfo.x > 1.5 && vInfo.x < 2.5) {   /* the eye: near black, blue in its depth, a wet light on it */
        vec3 q = vec3(abs(vRest.x) - 0.3, vRest.y - 0.1, vRest.z + 0.74) / 0.284; float r = length(q.yz);
        float iris = smoothstep(0.66, 0.6, r) * smoothstep(0.5, 0.57, r), ray = 0.85 + 0.15 * sin(atan(q.y, q.z) * 23.0 + 3.0 * n0(q));
        outgoingLight = vec3(0.0002, 0.0004, 0.0012) + vec3(0.0016, 0.008, 0.04) * iris * ray * (0.6 + uLit) + vec3(0.0002, 0.0006, 0.002) * smoothstep(0.95, 0.4, r);
        vec3 h = normalize(vec3(0.0, 0.75, 0.0) + vec3(0.0, 0.0, 0.7)); float sp = pow(max(dot(normalize(normal), h), 0.0), 60.0), rim = pow(max(1.0 - abs(dot(normalize(normal), Vd)), 0.0), 3.0);
        outgoingLight += vec3(0.75, 0.85, 1.0) * sp * 0.5 + vec3(0.004, 0.008, 0.016) * rim;
      } else {
        /* lit from inside: whatever of it looks inward, about the breast; and the seams it leaks from */
        float ax = 0.0; vec3 N = normalize(vRN); if (vInfo.x < 0.5 && vRest.z > 0.2 && vRest.z < 11.0) { vec2 rd = normalize(vRest.xy + 1e-4); ax = max(-dot(gl_FrontFacing ? N.xy : -N.xy, rd), 0.0) * exp(-pow(abs(vRest.z - 3.2) / 3.4, 2.0)) * smoothstep(1.35, 1.05, length(vRest.xy)) * smoothstep(1.2, 1.8, vRest.z); }
        float leak = smoothstep(0.7, 0.8, texture2D(noiseTex, vec2(vRest.z * 0.22 + 0.3, vRest.y * 0.6 + vRest.x * 0.5)).a) * (vRest.z > 0.9 ? 0.2 : 0.0) + vInfo.y;
        /* thin seams it shows through, on the skull and the neck too */
        vec4 sa = texture2D(noiseTex, vec2(vRest.z * 0.31 + 0.4, vRest.y * 0.37 + abs(vRest.x) * 0.29)); leak += (1.0 - smoothstep(0.0, 0.016, abs(sa.r - 0.5))) * smoothstep(0.5, 0.6, sa.g) * (vInfo.x < 0.5 && vRest.z > -1.15 ? 0.6 : 0.0);
        if (vInfo.x > 8.5) { float cr = texture2D(noiseTex, vec2(vRest.z * 0.2, atan(vRest.x, vRest.y) * 0.4 + vRest.z * 0.1)).r; float ck = (1.0 - smoothstep(0.0, 0.03 + 0.05 * uLit, abs(cr - 0.5))); ax = ck * ck * exp(-pow(abs(vRest.z - 3.2) / 3.4, 2.0)) * 0.95; leak = 0.0; }
        outgoingLight += vec3(0.1, 0.42, 1.05) * (ax * 0.75 + leak * 0.5) * uLit * br;
        if (vInfo.x > 2.5) { int k = int(vInfo.x - 2.5); float s = 0.0; for (int j = 0; j < 6; j++) if (j == k) s = uSore[j]; outgoingLight += vec3(0.12, 0.4, 0.9) * s * 0.5 * br; }
      }
      vec3 hd = vWPos - uHit; outgoingLight = mix(outgoingLight, vec3(1.2, 1.3, 1.45), uFlash * exp(-dot(hd, hd) * 2.0)) + uGlow; }`,
  });
  const was = bone.onBeforeCompile; bone.onBeforeCompile = (sh) => { was(sh); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'float n0(vec3 q){ return texture2D(noiseTex, q.yz * 0.7).r; }\nvoid main() {'); };
  bone.userData = u;
  const web = lambert({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }, {
    key: 'leviathan-web', uniforms: U_, vpars: 'attribute vec3 aSail; varying vec3 vSail; varying vec3 vRest;', vnormal: 'vSail = aSail; vRest = position;',
    fpars: 'uniform sampler2D noiseTex; varying vec3 vSail; varying vec3 vRest; uniform float uFlash, uLit; uniform vec3 uHit; uniform float uTorn[6]; uniform float uSore[6];',
    fcolor: /* glsl */`
      if (distance(vWPos, cameraPosition) < 0.9) discard;
      float torn = 0.0, sore = 0.0; int wk = int(vSail.x + 0.5); if (vSail.x > -0.5) for (int j = 0; j < 6; j++) if (j == wk) { torn = uTorn[j]; sore = uSore[j]; }
      float wu = clamp(vSail.y, 0.0, 1.0), wv = clamp(vSail.z, 0.0, 1.0), a1 = texture2D(noiseTex, vRest.xz * 0.21 + vRest.y * 0.13 + vSail.x * 0.37).r, a2 = texture2D(noiseTex, vRest.xz * 0.75 + vRest.y * 0.6).g, a3 = texture2D(noiseTex, vRest.xz * 2.2).b;
      /* torn at its free edge, in long rags, with holes in it: more as it is hurt */
      float edge = wu + 0.34 * (a1 - 0.5) + 0.3 * (a2 - 0.5), gone = max(sore * 0.42, torn * 1.7); if (edge > 1.02 - gone * 0.75 && vSail.x > -0.5) discard; if (vSail.x < -0.5 && max(wu, wv) + 0.5 * (a2 - 0.5) > 1.0) discard;
      if (smoothstep(0.62, 0.66, a2 * 0.75 + a3 * 0.25 + 0.16 * wu + gone * 0.3 - 0.1) > 0.5) discard;
      if (torn > 0.985) discard;
      float vein = 1.0 - smoothstep(0.0, 0.055, abs(fract(wv * 12.0 + 0.5 * a1) - 0.5)); vein = max(vein, 0.7 * (1.0 - smoothstep(0.0, 0.05, abs(fract(wu * 7.0 + 1.6 * a1 + wv) - 0.5))));
      float web = 0.36 + 0.24 * a2; diffuseColor.rgb = mix(vec3(0.3, 0.42, 0.52), vec3(0.8, 0.82, 0.82), vein * 0.75); diffuseColor.a = web + vein * 0.4 + 0.3 * smoothstep(0.93, 1.0, edge + gone * 0.75);`,
    flight: 'outgoingLight += vec3(0.07, 0.2, 0.4) * (0.4 + vein * 0.6) * (uLit * (1.0 - wu * 0.6) + sore * 0.6); vec3 hd = vWPos - uHit; outgoingLight += vec3(1.0, 1.1, 1.25) * uFlash * exp(-dot(hd, hd) * 1.6);',
  });
  return { bone, web };
}
const GV = 'attribute vec4 aCol; attribute float aSize; varying vec4 vCol; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aSize * uScale / max(-mv.z, 0.1), 420.0); vCol = aCol; }';
const GF = 'varying vec4 vCol; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); a *= a; gl_FragColor = vec4(vCol.rgb * a * vCol.a, 0.0); }';
const LAMPS = 9;   /* beads of light down the inside of the ribs; the third is the heart */

let shape = null;   /* cut once a page and shared */
function build() { const C = new Cut(), R = rng('leviathan'); skull(C, R); trunk(C, R); spars(C, R); tail(C); return { bone: C.geo(), web: webs() }; }

const _m = new M4(), _n = new M4(), _r = new M4(), _x = new V3(), _y = new V3(), _z = new V3(), _a = new V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), UP = new V3(0, 1, 0);
const basis = (m, p, fwd, roll) => { _z.copy(fwd).negate(); _x.crossVectors(UP, _z); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); if (roll) { const c = Math.cos(roll), s = Math.sin(roll); _a.copy(_x).multiplyScalar(c).addScaledVector(_y, s); _y.multiplyScalar(c).addScaledVector(_x, -s); _x.copy(_a); } return m.makeBasis(_x, _y, _z).setPosition(p); };
export class Body {
  constructor() {
    shape = shape || build(); const { bone, web } = mats(), list = [], inv = [];
    const rest = (x, y, z) => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; list.push(b); inv.push(new M4().makeTranslation(-x, -y, -z)); };
    for (let i = 0; i < NODES; i++) rest(0, 0, i * STEP); rest(0, 0, 0.2); rest(0, HINGE.y, HINGE.z);
    this.root0 = []; this.mid0 = []; for (let i = 0; i < SAILS; i++) { const a = rootOf(i), b = sailPt(i, 0.5, 0.12); this.root0.push(a); this.mid0.push(b); rest(a.x, a.y, a.z); rest(b.x, b.y, b.z); }
    this.bones = list; this.skeleton = new THREE.Skeleton(list, inv); const own = (g) => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); return o; };
    this.mesh = new THREE.SkinnedMesh(own(shape.bone), bone); this.web = new THREE.SkinnedMesh(own(shape.web), web); for (const m of [this.mesh, this.web]) { m.bind(this.skeleton, new M4()); m.frustumCulled = false; m.receiveShadow = true; } this.mesh.castShadow = true; this.web.renderOrder = 4;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LAMPS * 3), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(LAMPS * 4), 4)); g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(LAMPS), 1));
    this.lamps = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: GV, fragmentShader: GF, uniforms: { uScale: { value: 700 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation })); this.lamps.frustumCulled = false; this.lamps.renderOrder = 6;
    this.root = new THREE.Group(); this.root.add(this.mesh, this.web, this.lamps); this.u = bone.userData;
    this.at = list.map(() => new M4()); this.p = Array.from({ length: NODES }, () => new V3()); this.dir = Array.from({ length: NODES }, () => new V3(0, 0, -1));
    this.head = new V3(); this.nose = new V3(); this.heart = new V3(); this.tri = Array.from({ length: SAILS }, () => [new V3(), new V3(), new V3(), new V3()]); this.sailMid = Array.from({ length: SAILS }, () => new V3());
    this.rest4 = []; for (let i = 0; i < SAILS; i++) this.rest4.push([rootOf(i), sailPt(i, 0.55, 0), sailPt(i, 1, 0), sailPt(i, 0.95, 1)]);
  }
  /* `s`: roll (each node's, a function of j), turn and nod of the head, the jaw's gape, and for each sail `flap` (up +) and `fold` (laid back +), with `lag` for its outer half */
  set(s) {
    const P = this.p, A = this.at;
    for (let j = 0; j < NODES; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(NODES - 1, j + 1)]; this.dir[j].subVectors(a, b); if (this.dir[j].lengthSq() < 1e-8) this.dir[j].set(0, 0, -1); else this.dir[j].normalize(); basis(A[j], P[j], this.dir[j], s.roll(j)); }
    /* the skull on the first of them, turned by itself */
    _m.copy(A[0]).multiply(_n.makeTranslation(0, 0, 0.2)).multiply(_r.makeRotationFromEuler(_e.set(s.nod || 0, s.turn || 0, 0, 'YXZ'))).scale(_a.set(1.28, 1.28, 1.28)); A[JB.skull].copy(_m);
    A[JB.jaw].copy(_m).multiply(_n.makeTranslation(0, HINGE.y, HINGE.z - 0.2)).multiply(_r.makeRotationX(-(s.gape || 0)));
    for (let i = 0; i < SAILS; i++) {
      const o = this.root0[i], m = this.mid0[i], sd = side(i), z = o.z / STEP, j = Math.floor(z), f = s.flap[i], b = s.fold[i], l = s.lag[i];
      _m.copy(A[j]).multiply(_n.makeTranslation(o.x, o.y, o.z - j * STEP)).multiply(_r.makeRotationFromEuler(_e.set(0, -sd * b, sd * f, 'ZYX'))); A[JB.sail(i, 0)].copy(_m);
      A[JB.sail(i, 1)].copy(_m).multiply(_n.makeTranslation(m.x - o.x, m.y - o.y, m.z - o.z)).multiply(_r.makeRotationFromEuler(_e.set(0, -sd * b * 0.25, sd * l, 'ZYX')));
      const T = this.tri[i], Q = this.rest4[i]; T[0].setFromMatrixPosition(_m); for (let k = 1; k < 4; k++) T[k].copy(Q[k]).sub(m).applyMatrix4(A[JB.sail(i, 1)]); this.sailMid[i].copy(T[0]).multiplyScalar(0.22).addScaledVector(T[1], 0.38).addScaledVector(T[2], 0.14).addScaledVector(T[3], 0.26);
    }
    for (let i = 0; i < A.length; i++) this.bones[i].matrixWorld.copy(A[i]);
    this.head.set(0, 0.05, -0.8).applyMatrix4(A[JB.skull]); this.nose.set(0, -0.1, -1.65).applyMatrix4(A[JB.skull]); this.heart.copy(P[5]);
    const L = this.lamps.geometry, lp = L.attributes.position.array, lc = L.attributes.aCol.array, ls = L.attributes.aSize.array, lit = this.u.lit.value;
    for (let k = 0; k < LAMPS; k++) { const j = 1.6 + k * 1.35, a = Math.floor(j), q = _a.lerpVectors(P[a], P[a + 1], j - a), h = k === 2 ? 1 : 0, w = 0.75 + 0.25 * Math.sin(s.t * 2.1 + k * 1.7); lp[k * 3] = q.x; lp[k * 3 + 1] = q.y - 0.08; lp[k * 3 + 2] = q.z; const e = lit * w * (h ? 0.62 : 0.2) * (1 - k * 0.07) * (s.gone > 0 ? sat(((16 - j * STEP) / 17.7 - (s.gone * 1.24 - 0.12)) * 12) : 1);   /* (each goes out as the end comes to it: fx/unmake.js) */ lc[k * 4] = 0.16 * e; lc[k * 4 + 1] = 0.52 * e; lc[k * 4 + 2] = 1.15 * e; lc[k * 4 + 3] = 1; ls[k] = thick(j * STEP) * (h ? 3.0 : 2.3); }
    for (const k in L.attributes) L.attributes[k].needsUpdate = true;
  }
  dispose() { this.web.geometry.dispose(); this.web.material.dispose(); this.lamps.geometry.dispose(); this.lamps.material.dispose(); }
}

// ---- brought down ----
// The Sky Leviathan brought down (Session 3793; Michael, 27 Dec 2026: "while it's grounded, it should try to whip it's head back
// at you and bite you every 3-5 seconds, depending on which side you're on. It should also be more obvious when it's about to
// be grounded ... the whole leviathan should react with a flinch/wobble that shows it's in pain, and there should be more of a
// 'thud' as it lands"). Three things, each a part of leviathan.js's mind and of its body:
//   REEL    the second sail gone, and before it falls: it folds round the hurt, one side of it fluttering, and drops in three
//           lurches (`reel`). A sail lost that does not bring it down has the same in little (`e.wince`).
//   LYING   while it is down it answers every side of itself, 3 to 5 seconds from one to the next. BITE: the neck coils away, the
//           jaw opens, it growls, and the head comes round to whoever stands within its reach, left or right. ROLL: for one by its
//           ribs or behind a wing, it leans away and comes over on them. TAIL: for one at that end. Roll, guard, or step off.
//           Missed or stopped, it lies stretched out with its jaw on the stone, and takes more (`GR.more`) until it draws back.
//   LANDING dust in a ring, chips off the floor, arrows that were stuck there jumping (`thud`). All of that is only seen.
// `kit`: what leviathan.js lends (its blows, its rolls, the stone under a place). Which it does is where you stand; when is off its stream.
const _gp = new V3(), _gq = new V3();
export const GR = {
  first: [1.2, 2], gap: [3.1, 5], apart: 0.35 /* no two gaps running are nearer alike than this */, tell: { bite: 0.85, roll: 0.95, tail: 0.95 }, least: 0.62 /* its warning is never shorter */, lock: 0.24 /* before it lets go, where you stand is settled */,
  swing: { bite: 0.27, roll: 0.3, tail: 0.38 }, lies: 1.45, back: 0.55, more: 1.35, neck: 6, turn: 2.2, tail: 10, wag: 1.9, reach: 3.1 /* how far from its spine its side comes down */,
  reel: { secs: 1.65, lurch: [0.38, 0.84, 1.28], drop: 1.9 /* metres a second */ },
};
const BITE = { name: 'lv_bite', dmg: 1.15, post: 2.2, big: true, parry: false, stop: 0.1 }, OVER = { name: 'lv_heave', dmg: 1.1, post: 2.4, big: true, parry: false, stop: 0.1 }, SWEEP = { name: 'lv_sweep', dmg: 1.0, post: 2, big: true, parry: false, stop: 0.09 };
const AWAY = { fling: 4.5, up: 3.4, lie: 0.35, rise: 0.7 };
export const still = () => ({ neck: 0, reach: 1, lift: 0, over: 0, wag: 0, high: 0 });   /* how it lies: its neck's turn, stretch and height; how far it is rolled; its tail's turn and height */

/* the way it lies, along its spine toward its head, and the side of it a turn over 0 goes to */
const F = { x: 0, z: 0 };
const facing = (B, a, b) => { const x = B.p[a].x - B.p[b].x, z = B.p[a].z - B.p[b].z, l = Math.hypot(x, z) || 1; F.x = x / l; F.z = z / l; return F; };
/* a bow of `n` lengths from node `at`, bent by `turn` in all, `s` as long as it lies: calls back with each point and which way it runs there */
function bow(x, z, fx, fz, n, turn, s, fn) { for (let i = 1; i <= n; i++) { const a = turn * (i - 0.5) / n, c = Math.cos(a), w = Math.sin(a), dx = fx * c - fz * w, dz = fz * c + fx * w; x += dx * STEP * s; z += dz * STEP * s; fn(i, x, z, dx, dz); } }
/* how the head best comes at a place: [how near its jaws get, the turn, the stretch] */
function biteAt(B, o) {
  const p = B.p[GR.neck], f = facing(B, GR.neck, GR.neck + 2), fx = f.x, fz = f.z; let best = [1e9, 0, 1];
  for (let t = -GR.turn; t <= GR.turn + 1e-6; t += 0.1) for (const s of [0.78, 1, 1.22]) { let d = 0; bow(p.x, p.z, fx, fz, GR.neck, t, s, (i, x, z, dx, dz) => { if (i === GR.neck) d = Math.hypot(x + dx * 1.5 - o.pos.x, z + dz * 1.5 - o.pos.z); }); if (d + 0.06 * Math.abs(t) < best[0] + 0.06 * Math.abs(best[1])) best = [d, t, s]; }
  return best;
}
function tailAt(B, o) {
  const n = NODES - 1 - GR.tail, p = B.p[GR.tail], f = facing(B, GR.tail, GR.tail - 2), fx = f.x, fz = f.z; let best = [1e9, 0];
  for (let t = -GR.wag; t <= GR.wag + 1e-6; t += 0.1) { let d = 1e9; bow(p.x, p.z, fx, fz, n, t, 1, (i, x, z) => { if (i > 2) d = Math.min(d, Math.hypot(x - o.pos.x, z - o.pos.z)); }); if (d + 0.05 * Math.abs(t) < best[0] + 0.05 * Math.abs(best[1])) best = [d, t]; } return best;
}
/* where one stands by it: the nearest length of its spine, how far off, and on which side */
function by(B, o) { let b = 1e9, at = 0, s = 1; for (let j = 2; j < NODES - 1; j++) { const q = B.p[j], d = Math.hypot(o.pos.x - q.x, o.pos.z - q.z); if (d < b) { b = d; at = j; const f = facing(B, j - 1, j + 1); s = (o.pos.x - q.x) * -f.z + (o.pos.z - q.z) * f.x >= 0 ? 1 : -1; } } return [b, at, s]; }
/* what it does about somebody: their side of it has its own answer. One who is out of reach of all of it is snapped at all the same */
export function answer(f, o) {
  const B = f.lv.body, near = !!o && Math.abs(o.pos.y - B.p[5].y + 0.9) < 2.4; if (!o) return { k: 'bite', at: 0.9, reach: 1 };
  const [d, t, s] = biteAt(B, o), [w, j, side] = by(B, o); if (near) { if (d < 0.95) return { k: 'bite', at: t, reach: s }; if (j >= 4 && j <= 13 && w < GR.reach + 0.6) return { k: 'roll', at: side, reach: 1 }; const [dt, tt] = tailAt(B, o); if (dt < 1) return { k: 'tail', at: tt, reach: 1 }; }
  return { k: 'bite', at: t, reach: Math.max(1, s) };
}

/* down, moment by moment: `e.ga` is what it is about, `e.lie` how it lies. True while it is about something, for it does not get up in the middle of it */
export function lying(f, dt, tg, left, quick, kit) {
  const e = f.lv, L = e.lie, B = e.body; let a = e.ga;
  if (!a) {
    settle(L, dt, 5); if (e.nextGa === undefined) { e.nextGa = e.t + kit.roll(f, 'first').range(...GR.first); e.lastGap = 0; }
    if (e.t < e.nextGa || left < 2 || !tg) return false;
    let g = kit.roll(f, 'gap').range(...GR.gap); if (Math.abs(g - e.lastGap) < GR.apart) g += g > 4 ? -2 * GR.apart : 2 * GR.apart; e.lastGap = g; e.nextGa = e.t + g;
    a = e.ga = { ...answer(f, tg), t: 0, who: new Set(), n: 0, out: null }; a.tell = Math.max(GR.least, GR.tell[a.k] / quick); a.swing = GR.swing[a.k]; if (a.k === 'bite') a.from = a.at > 0 ? -0.75 : 0.75; else if (a.k === 'tail') a.from = a.at > 0 ? -0.8 : 0.8; cry(a.k === 'tail' ? 'lv_coil' : 'lv_growl', a.k === 'tail' ? B.p[15] : B.head, 1); e.gaCount = (e.gaCount || 0) + 1;
  }
  a.t += dt; const T = a.tell, W = a.swing, u = sat((a.t - T) / W), told = a.t < T;
  if (told) {   /* it follows you with its aim until it is nearly let go, on the side it chose */
    if (tg && T - a.t > GR.lock) { if (a.k === 'bite') { const [d, t, s] = biteAt(B, tg); if (d < 2.6 && t * a.from < 0.12) { a.at = t; a.reach = s; } } else if (a.k === 'tail') { const [d, t] = tailAt(B, tg); if (d < 2 && t * a.from < 0) a.at = t; } }
    const k = smooth(0, T * 0.62, a.t); if (a.k === 'bite') { L.neck = lerp(0, a.from, k); L.lift = 1.15 * k; L.reach = lerp(1, 0.82, k); } else if (a.k === 'roll') { L.over = -0.42 * a.at * k; L.lift = 0.45 * k; L.neck = 0.35 * a.at * k; } else { L.wag = lerp(0, a.from, k); L.high = 0.7 * k; }
  } else if (u < 1 || !a.did) {
    if (!a.did) { a.did = true; cry(a.k === 'bite' ? 'lv_bite' : a.k === 'roll' ? 'lv_heave' : 'lv_lash', a.k === 'tail' ? B.p[15] : a.k === 'roll' ? B.heart : B.head, 1); }
    const k = u * u * (3 - 2 * u); if (a.k === 'bite') { L.neck = lerp(a.from, a.at, k); L.lift = lerp(1.15, 0.42, u); L.reach = lerp(0.82, a.reach, k); } else if (a.k === 'roll') { L.over = lerp(-0.42, 1, k) * a.at; L.lift = 0.45 * (1 - u); L.neck = lerp(0.35, 0.15, u) * a.at; } else { L.wag = lerp(a.from, a.at * 1.12, k); L.high = 0.7; }
    struck(f, a, u, kit);
  } else {
    if (!a.out) { struck(f, a, 1, kit); a.out = a.got ? 'hit' : 'miss'; a.end = a.t + (a.got ? 0.2 : GR.lies); if (!a.got) e.laid = G.t; if (a.k === 'roll') G.cam?.shake(0.22 * sat(1.6 - B.heart.distanceTo(G.player.pos) / 14)); }
    if (a.t < a.end) { L.lift = damp(L.lift, 0, 9, dt); L.high = damp(L.high, 0, 7, dt); if (a.k !== 'bite') L.neck = damp(L.neck, a.got ? 0 : 0.5 * Math.sign(a.at), 6, dt); L.reach = damp(L.reach, a.got ? 1 : 1.16, 6, dt); if (a.k === 'roll') L.over = damp(L.over, 0.45 * a.at, 3, dt); }
    else { settle(L, dt, 6); if (a.t > a.end + GR.back) e.ga = null; }
  }
  return !!e.ga;
}
const settle = (L, dt, k) => { L.neck = damp(L.neck, 0, k, dt); L.reach = damp(L.reach, 1, k, dt); L.lift = damp(L.lift, 0, k, dt); L.over = damp(L.over, 0, k, dt); L.wag = damp(L.wag, 0, k, dt); L.high = damp(L.high, 0, k, dt); };
export const laid = (e) => e.state === 'down' && !!e.ga && e.ga.out === 'miss' && e.ga.t < e.ga.end;   /* stretched out, and taking more */
/* whom it catches, once each */
function struck(f, a, u, kit) {
  const B = f.lv.body, land = (o, def, q, from, T) => { a.who.add(o); if (kit.hits(f, o, def, q.x, q.y, q.z, from.x, from.z, T) === 'hit') a.got = true; };
  for (const o of kit.marks(f)) {
    if (a.who.has(o)) continue; const y = o.pos.y;
    if (a.k === 'bite') { if (u > 0.35) for (const [q, r] of [[B.nose, 0.85], [B.head, 0.85], [B.p[0], 0.6]]) if (Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < r + o.radius && q.y > y - 0.7 && q.y < y + o.height + 0.8) { land(o, BITE, _gp.set(o.pos.x, y + 1.1, o.pos.z), B.p[4], null); break; } }
    else if (a.k === 'roll') { if (u > 0.55) { const [w, j, side] = by(B, o); if (side === a.at && j >= 3 && j <= 14 && w < GR.reach - 1.25 * Math.abs(f.lv.lie.over) + o.radius && Math.abs(B.p[j].y - y - 0.6) < 2) land(o, OVER, _gp.set(o.pos.x, y + 1, o.pos.z), B.p[j], AWAY); } }
    else for (let j = GR.tail + 2; j < NODES; j++) { const q = B.p[j]; if (Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < 0.4 + o.radius + thick(j * STEP) && q.y > y - 0.1 && q.y < y + o.height + 0.3) { land(o, SWEEP, _gp.copy(q), _gq.set(o.pos.x + (q.x - o.pos.x) * 3, 0, o.pos.z + (q.z - o.pos.z) * 3), AWAY); break; } }
  }
}
/* the chain laid as `e.lie` says: its neck and its tail bowed, its middle thrown over */
export function layDown(e, under) {
  const L = e.lie, P = e.body.p; if (Math.abs(L.over) > 0.004) for (let j = 1; j < 15; j++) { const f = facing(e.body, Math.max(0, j - 1), j + 1), b = Math.sin(Math.PI * (j - 0.5) / 14.5), s = 1.25 * L.over * b; _gp.set(-f.z * s, 0.5 * b * Math.max(0, 1 - Math.abs(L.over)) * Math.min(1, Math.abs(L.over) * 3), f.x * s); e.push[j].copy(_gp); } if (Math.abs(L.over) > 0.004) for (let j = 1; j < 15; j++) P[j].add(e.push[j]);
  const go = (at, n, turn, s, dir, lift) => { const p = P[at], f = facing(e.body, at, at - 2 * dir), fx = f.x, fz = f.z; bow(p.x, p.z, fx, fz, n, turn, s, (i, x, z) => { const q = P[at + dir * i], v = i / n, r = thick((at + dir * i) * STEP) * 0.8 + 0.1; q.x = x; q.z = z; q.y = Math.max(under(x, p.y + 1, z) + r, p.y - 1.5) + lift * smooth(0, 0.9, v) + (dir < 0 ? 0.12 * Math.sin(Math.PI * v) * lift : 0); }); };
  if (Math.abs(L.neck) > 0.004 || L.lift > 0.004 || Math.abs(L.reach - 1) > 0.004) go(GR.neck, GR.neck, L.neck, L.reach, -1, L.lift);
  if (Math.abs(L.wag) > 0.004 || L.high > 0.004) go(GR.tail, NODES - 1 - GR.tail, L.wag, 1, 1, L.high);
}

// ---- hurt, and falling
/* Pain (Session 3834; Michael: "His recoiling when in pain balls him up / twists him unnaturally and he can get stuck that way until he
   lands"). A blow is a shudder that begins where it was struck and runs to both ends of it, the head thrown away from it, and
   its height lost and caught again: `throes` lays that on the chain, and it is over in PAIN.secs. There is one at a time
   (`smart`): a newer one begins from where the body is and what was left of the last fades under it, so they never add up.
   Whatever is laid on the chain, `spine` then holds each joint and the whole curve to what a back could do. */
export const PAIN = { secs: 1.25, light: 0.5, wave: 0.3, run: 0.03 /* seconds from one joint to the next */, beat: 0.4, head: 0.95, sag: 0.8, most: 1.3, joint: 0.61 /* 35 degrees between one length and the next */, whole: 3.3 /* 190 from any length to any other */, seg: [0.45, 0.98], line: 0.44 /* 25 of them for the line it lies on, which leaves its neck's arch, its wave and its pain the rest */ };
/* it is hurt: on which side (1 its right), at which joint, how much (1 a sail gone). A light one never cuts short a heavy one */
export function smart(e, side, at_, size, o = {}) {
  const w = e.wince; if (size < 0.5 && w && w.size >= 0.5 && G.t - w.at < PAIN.secs) return w; const T = e.throe || (e.throe = { l: new Float32Array(NODES), h: new Float32Array(NODES), l0: new Float32Array(NODES), h0: new Float32Array(NODES), low: 0 }); T.l0.set(T.l); T.h0.set(T.h);
  return (e.wince = { at: G.t, side, at_, size, i: -1, big: false, ...o });
}
/* how much its wings, its jaw and its light have of it, 0 to 1: a sail gone; or the last of them that it could spare, and then till it is down */
export function pain(e) { const w = e.wince; if (e.state === 'reel') return w ? smooth(0, 0.12, e.t) : 0; if (e.state === 'fall') return w && w.big && !e.landed ? 0.55 : 0; if (!w || w.size < 0.5) return 0; const u = G.t - w.at; return u > 0.95 ? 0 : 0.55 * smooth(0, 0.09, u) * (1 - smooth(0.4, 0.95, u)); }
/* what it does to its length, worked out once a frame: `l` to its right and `h` up, in metres. `room`: how far it may sink */
export function throes(e, room, dt) {
  const T = e.throe, w = e.wince; if (!T) return null; const u = w ? G.t - w.at : 99, len = w && w.size < 0.5 ? PAIN.light : PAIN.secs; if (u >= len) { if (T.on) { T.l.fill(0); T.h.fill(0); T.on = false; } if (w && !w.big) e.wince = null; return null; }
  T.on = true; T.low = damp(T.low, clamp(room, 0, PAIN.sag), 12, dt); const left = 1 - smooth(0, 0.24, u), out = 1 - smooth(len * 0.6, len, u), z = w.size, M = PAIN.most;
  for (let j = 0; j < NODES; j++) {
    const v = u - Math.abs(j - w.at_) * PAIN.run, g = v > 0 ? smooth(0, 0.07, v) * Math.sin(v / PAIN.beat * TAU) * Math.exp(-v * 2.6) : 0, n = Math.max(0, 1 - j / 7), s = u - j * 0.012, thrown = smooth(0.02, 0.16, u) * (1 - smooth(0.3, 0.8, u)), sunk = smooth(0.05, 0.38, s) * (1 - 1.18 * smooth(0.45, 0.8, s) + 0.18 * smooth(0.8, 1.05, s));
    T.l[j] = clamp(T.l0[j] * left + z * out * w.side * (PAIN.wave * (0.7 + 0.5 * j / NODES) * g - (z < 0.5 ? 0 : PAIN.head * n * n * thrown)), -M, M); T.h[j] = clamp(T.h0[j] * left + (z < 0.5 ? 0 : z * out * (0.4 * n * n * thrown - T.low * sunk)), -M, M);
  }
  return T;
}
/* what is left of its flight before it falls: it veers toward the hurt and loses height, and three times it is wrung again. True when that is over */
export function reeling(f, dt, kit) {
  const e = f.lv, R = GR.reel, w = e.wince, u = e.t, s = w ? w.side : 1; e.v += clamp(5.5 - e.v, -16 * dt, 8 * dt);
  while (e.lurch < R.lurch.length && u > R.lurch[e.lurch]) { e.lurch++; cry('lv_lurch', e.head, 0.75 + 0.12 * e.lurch); smart(e, e.lurch % 2 ? -s : s, 5 + 2 * e.lurch, 1.2, { big: true, i: w ? w.i : -1 }); G.cam?.shake(0.14 * sat(1.4 - e.head.distanceTo(G.player.pos) / 30)); }
  /* (no tighter than its length can follow: the lurches are in its body, and the line it leaves behind it is a smooth one) */
  const dy = -R.drop * smooth(0, 0.5, u) * dt, turn = (e.fallTo * 0.3 + 0.35 * Math.sin(u * 5)) * dt, c = Math.cos(turn), n = Math.sin(turn), hx = Math.hypot(e.dir.x, e.dir.z) || 1, dx = (e.dir.x * c - e.dir.z * n) / hx, dz = (e.dir.z * c + e.dir.x * n) / hx, st = e.v * dt;
  for (const [k, h] of [[1, 1], [1, 0], [0, 1]]) { const x = e.head.x + dx * st * k, y = e.head.y + dy * h, z = e.head.z + dz * st * k; if (!kit.clear(x, y, z, 0.6) || (h && y < kit.under(x, y, z) + 1.6)) continue; kit.moveTo(e, x, y, z); e.dir.set(dx, 0, dz); break; }
  return u > R.secs;
}
/* its back, held to what a back could do: from the skull down, no length of it turns from the one before by more than `joint`, nor
   lies further round from any other than `whole` (counted round and round, so a coil is counted as one). What is within that is
   left as it is */
const _s0 = new V3(), _s1 = new V3(), _ax = new V3();
export function spine(P, joint = PAIN.joint, whole = PAIN.whole) {
  let lo = 0, hi = 0, cum = 0;
  for (let j = 1; j < NODES; j++) {
    const q = P[j]; _s1.subVectors(q, P[j - 1]); const l = _s1.length(), m = clamp(l, PAIN.seg[0], PAIN.seg[1]); let moved = m !== l; if (l > 1e-5) _s1.divideScalar(l); else { _s1.copy(j > 1 ? _s0 : UP); moved = true; }
    if (j > 1) {
      if (Math.acos(clamp(_s0.dot(_s1), -1, 1)) > joint) { _ax.crossVectors(_s0, _s1); if (_ax.lengthSq() < 1e-8) _ax.copy(UP); else _ax.normalize(); _s1.copy(_s0).applyAxisAngle(_ax, joint); moved = true; }
      cum += Math.atan2(_s0.z * _s1.x - _s0.x * _s1.z, _s0.x * _s1.x + _s0.z * _s1.z) * smooth(0.12, 0.5, Math.min(Math.hypot(_s0.x, _s0.z), Math.hypot(_s1.x, _s1.z))); const over = Math.max(0, cum - lo - whole) + Math.min(0, cum - hi + whole); if (over) { _s1.applyAxisAngle(UP, -over); cum -= over; moved = true; } lo = Math.min(lo, cum); hi = Math.max(hi, cum);
    }
    if (moved) q.copy(P[j - 1]).addScaledVector(_s1, m); _s0.copy(_s1);
  }
}
/* the line of it: each length is drawn along by the one before, as a rope is, and eased onto the way its head went (`at(j, out)`). A way
   that doubles back on itself is come round to, then, and no part of it is ever anywhere but near where it was */
const _t = new V3();
export function follow(line, head, at, dt) {
  const L = line.p || (line.p = Array.from({ length: NODES }, () => new V3())), far = !line.on || L[0].distanceTo(head) > 3; line.on = true; L[0].copy(head); const k = 1 - Math.exp(-14 * dt);
  for (let j = 1; j < NODES; j++) { const o = L[j]; at(j, _t); if (far) { o.copy(_t); continue; } _s1.subVectors(o, L[j - 1]); const l = _s1.length(); if (l > 1e-5) o.copy(L[j - 1]).addScaledVector(_s1, STEP / l); _s1.subVectors(_t, o); const d = _s1.length(), m = Math.min(d * k, 9 * dt); if (d > 1e-6) o.addScaledVector(_s1, m / d); }
  spine(L, PAIN.line); return L;
}
/* how it rides the blow of the floor: up off it once and again, less each time, its length one after another */
export const bounce = (e, j) => { const u = G.t - e.thudT - j * 0.014; return u > 0 && u < 1.6 ? 0.55 * Math.exp(-3 * u) * Math.abs(Math.sin(u * 7.2)) : 0; };

// ---- what the floor does
const CHIPS = 42, S0 = (r) => (Math.random() * 2 - 1) * r, CM = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Euler(), SC = new V3(); let geo = null;
export class Floor {
  constructor(root) { geo = geo || new THREE.DodecahedronGeometry(1, 0); this.m = new THREE.InstancedMesh(geo, lambert({ color: 0x8f8c86 }), CHIPS); this.m.frustumCulled = false; this.m.visible = false; this.m.castShadow = true; this.list = []; this.t = 99; this.hop = []; root.add(this.m); }
  /* the blow: at the middle of it, along the way it lies */
  thud(e, under) {
    const B = e.body, S = G.fx && !G.noDraw ? G.fx.soft : null; this.t = 0; this.list.length = 0; this.m.visible = !!S; if (!S) return;
    const soft = (q, a, v, up, size, life, al) => S.emit(q.x + Math.cos(a) * 0.6, under(q.x, q.y, q.z) + 0.15, q.z + Math.sin(a) * 0.6, Math.cos(a) * v, up, Math.sin(a) * v, life, size, 0.2, 0.2, 0.215, al, 0.5, 1.9, 1.5);
    for (const [j, n, v] of [[4, 90, 12], [8, 40, 8], [1, 36, 8]]) for (let i = 0; i < n; i++) soft(B.p[j], i / n * TAU + S0(0.06), v * (0.8 + 0.35 * Math.random()), 0.5 + Math.random() * 1.1, 0.35 + Math.random() * 0.3, 1.3 + Math.random() * 0.8, 0.26); for (let i = 0; i < 46; i++) soft(B.p[Math.floor(Math.random() * 12)], Math.random() * TAU, 1.5 + Math.random() * 3, 2 + Math.random() * 4, 0.5, 1.8, 0.22);
    for (let i = 0; i < CHIPS; i++) { const q = B.p[2 + Math.floor(Math.random() * 9)], a = Math.random() * TAU, r = 1.2 + Math.random() * 6, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = under(x, q.y, z); if (Math.abs(y - under(q.x, q.y, q.z)) > 1.2) continue; const k = 1.25 - r / 9; this.list.push({ x, y, z, g: y, vx: Math.cos(a) * 1.6 * k + S0(0.5), vy: (3.2 + Math.random() * 3) * k, vz: Math.sin(a) * 1.6 * k + S0(0.5), s: 0.05 + Math.random() * 0.09, a: Math.random() * 6, w: 6 + Math.random() * 9 }); }
    this.hop = Shots.stuck.filter((s) => s.m && Math.hypot(s.m.position.x - B.p[5].x, s.m.position.z - B.p[5].z) < 11).map((s) => ({ m: s.m, y: s.m.position.y }));
  }
  update(dt) {
    if (this.t > 9) return; this.t += dt; for (const h of this.hop) h.m.position.y = h.y + (this.t < 0.36 ? 0.3 * Math.sin(Math.PI * this.t / 0.36) : 0); if (this.t > 0.4) this.hop.length = 0;
    let n = 0; for (const c of this.list) { c.vy -= 15 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < c.g + c.s * 0.6) { c.y = c.g + c.s * 0.6; c.vy = c.vy < -1.2 ? -0.36 * c.vy : 0; c.vx *= 0.5; c.vz *= 0.5; c.w *= 0.45; } c.a += c.w * dt; SC.setScalar(c.s * (1 - smooth(7, 8.6, this.t))); CM.compose(_gp.set(c.x, c.y, c.z), Q.setFromEuler(X.set(c.a, c.a * 0.7, 0)), SC); this.m.setMatrixAt(n++, CM); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.t > 8.8) { this.m.visible = false; this.t = 99; }
  }
  dispose() { this.m.material.dispose(); this.m.dispose(); }
}
