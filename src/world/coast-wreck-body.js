/* global THREE */
// The body of what lives in the wreck (Session 3715): a hermit crab as long as a barge, and the broken warship it wears.
// This file cuts the two of them and hangs them on their joints; how it fights is world/coast-wreck-crab.js's.
//
// THE HULL is the forward two thirds of a ship, torn across: `z` runs from the tear (0) to the stem, `y` up from the keel,
// `x` across; `secX`, `half`, `keel` and `deckY` are its shape, and everything that must know where its planks are (what is
// solid, what a blade meets, the way in) asks them. Its last nine metres are a joint of their own: they come off at half
// its health. Its deck has two hatches, each with a grating that falls outward as a gangway when the ship is on its side.
// THE CRAB comes out of the tear: a carapace, eight legs of three joints each, a great claw and a small one, and a soft
// tail that lies curled in the hold, which is the only part of it that a blade is of any use on.
//
// One skinned mesh, one draw. A joint's matrix is where that part is in the world, and each part is cut in its own space
// (a limb lies along -z from its root), so there is nothing to undo at rest but for the tail, which is bent.
import { lambert } from '../render/shared.js';
import { rng, clamp, lerp, smooth, sat, TAU } from '../core/util.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
export const HULL = { len: 15, bow: 24, axis: 3.2, half: 4.6, deck: 6.4, hatch: [{ z0: 4.2, z1: 9.4, w: 2.75 }, { z0: 11.4, z1: 13.9, w: 2.5 }], mast: [{ z: 2.6, h: 3.2, r: 0.5 }, { z: 10.4, h: 8.2, r: 0.42 }] };
/* half its breadth at the deck, how far its keel has risen, and the height of its deck, by `z` */
export const half = (z) => HULL.half * (z < 9 ? 1 - 0.06 * ((9 - z) / 9) ** 2 : Math.pow(Math.max(0, 1 - ((z - 9) / 15) ** 2.3), 0.62));
export const keel = (z) => (z < 14 ? 0 : 4.6 * ((z - 14) / 10) ** 2);
export const deckY = (z) => HULL.deck + 1.0 * (z / 20) ** 2;
/* across the section, from the keel to the rail: how far out and how high, as parts of the half breadth and the depth */
const SEC = [[0, 0], [0.34, 0.015], [0.62, 0.075], [0.82, 0.18], [0.94, 0.33], [0.995, 0.52], [1, 0.68], [0.975, 0.85], [0.94, 1], [0.925, 1.14]];
const sec = (q, o) => { const a = clamp(q, 0, 0.99999) * (SEC.length - 1), i = Math.floor(a), t = a - i, p = SEC[Math.max(0, i - 1)], b = SEC[i], c = SEC[i + 1], d = SEC[Math.min(SEC.length - 1, i + 2)], h = (k) => 0.5 * (2 * b[k] + (c[k] - p[k]) * t + (2 * p[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - p[k] - 3 * c[k] + d[k]) * t * t * t); o[0] = Math.max(0, h(0)); o[1] = h(1); return o; };
/* how far out the planks are at a height over the keel line, or 0 under them and over the rail */
export function secX(y, z) { const k = keel(z), D = deckY(z) - k, v = (y - k) / D; if (v <= 0 || v > 1.14 || z < -0.6 || z > HULL.bow) return 0; for (let i = 1; i < SEC.length; i++) if (v <= SEC[i][1]) { const a = SEC[i - 1], b = SEC[i]; return half(z) * lerp(a[0], b[0], (v - a[1]) / (b[1] - a[1] || 1)); } return half(z) * 0.925; }

/* the joints, by number */
export const J = { hull: 0, bow: 1, body: 2, eyeR: 3, eyeL: 4, grate: (i) => 5 + i, heap: (i) => 7 + i, leg: (i, k) => 9 + i * 3 + k, claw: (i, k) => 33 + i * 4 + k, soft: (i) => 41 + i, hind: (i, k) => 50 + i * 2 + k };
export const LEGS = 8, SOFT = 9, JOINTS = 54;
/* how long each part of a limb is. The legs go 0 to 3 down the right side from the front, 4 to 7 down the left */
export const LEG = [[1.0, 4.3, 6.1], [1.0, 4.7, 6.7], [1.0, 4.7, 6.8], [1.0, 4.2, 6.2]], CLAW = [[3.4, 3.1, 5.4], [2.7, 2.4, 3.0]];
export const HIP = [[2.0, -0.3, -2.7], [2.45, -0.2, -1.6], [2.65, -0.1, -0.5], [2.6, 0.0, 0.5]], SHOULDER = [[1.55, -0.2, -3.5], [-1.5, -0.3, -3.5]];
/* the tail at rest, before it is bent: how thick it is at each of its joints, 1.2 m apart; and the two small legs behind its others,
   hooked, that hold it in the ship (Session 4000): a thigh and a shin each */
export const TAIL = { step: 1.2, fan: 2, r: [1.15, 1.5, 1.62, 1.52, 1.34, 1.13, 0.92, 0.7, 0.42] }, HIND = [2.3, 2.7];

/* the crab's back, from behind its neck (0) to its brow (1), seven metres: half its width, and its height; it is stood on too (coast-wreck-deck.js) */
export const BACK = { wide: [[0, 1.9], [0.3, 2.5], [0.62, 2.35], [0.85, 1.75], [1, 0.75]], top: [[0, 1.3], [0.3, 1.75], [0.55, 1.6], [0.8, 1.15], [1, 0.35]] };

// ---- the mesh
const SHELL = 0, WOOD = 1, FLESH = 2, EYE = 3, HOLE = 4, ROPE = 5, STONE = 6, SAND = 7;
class Cut {
  constructor() { this.p = []; this.c = []; this.i = []; this.si = []; this.sw = []; this.inf = []; }
  v(x, y, z, c, B, k = 0, g = 0) { this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); if (typeof B === 'number') { this.si.push(B, B, 0, 0); this.sw.push(1, 0, 0, 0); } else { const b = B(x, y, z); this.si.push(b[0], b[1], 0, 0); this.sw.push(1 - b[2], b[2], 0, 0); } this.inf.push(k, g); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /* one flat face with corners of its own, so its edges are hard */
  face(P, c, B, k) { const q = P.map((p, i) => this.v(p[0], p[1], p[2], Array.isArray(c[0]) ? c[i] : c, B, k)); this.quad(q[0], q[1], q[2], q[3]); }
  box(cx, cy, cz, hx, hy, hz, c, B, k = WOOD, turn = null) {
    const P = (x, y, z) => { let q = [x * hx, y * hy, z * hz]; if (turn) q = turn(q); return [cx + q[0], cy + q[1], cz + q[2]]; };
    for (const [a, b, d, e, s] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], 0.9], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], 0.9], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], 0.82], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], 0.82], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], 1], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], 0.6]]) this.face([P(...a), P(...b), P(...d), P(...e)], c.map((q) => q * s), B, k);
  }
  rod(pts, rad, seg, col, B, k = 0, flat = 1) {
    const n = pts.length, T = new V3(), U = new V3(), W = new V3(), up = new V3(0, 1, 0); let last = null;
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); if (!i) U.crossVectors(T, Math.abs(T.y) > 0.9 ? new V3(1, 0, 0) : up).normalize(); else U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);
      const ring = [], r = Math.max(rad[i], 0.004), c = typeof col === 'function' ? col(i / (n - 1)) : col; for (let s = 0; s < seg; s++) { const a = s / seg * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r * flat; ring.push(this.v(pts[i].x + U.x * x + W.x * y, pts[i].y + U.y * x + W.y * y, pts[i].z + U.z * x + W.z * y, c, B, k)); }
      if (last) for (let s = 0; s < seg; s++) this.quad(last[s], last[(s + 1) % seg], ring[(s + 1) % seg], ring[s]); last = ring;
    }
  }
  grid(nu, nv, at, B, k = 0, closed = false, flip = false) {
    const first = this.p.length / 3, w = closed ? nv : nv + 1; for (let u = 0; u <= nu; u++) for (let v = 0; v < w; v++) { const q = at(u / nu, v / nv); this.v(q.x, q.y, q.z, q.c, B, k, q.g || 0); }
    for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = first + u * w + v, b = first + u * w + (v + 1) % w; if (flip) this.quad(a, b, b + w, a + w); else this.quad(a, a + w, b + w, b); }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.inf, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
const mixc = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k)), mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/* the ship's wood, long dry: grey over brown; its paint, faded; weed and salt low down. And the crab's own colours */
const OAK = [0.155, 0.118, 0.082], OAK2 = [0.115, 0.086, 0.06], GREY = [0.235, 0.2, 0.16], TAR = [0.04, 0.033, 0.028], OCHRE = [0.245, 0.175, 0.092], RED = [0.15, 0.058, 0.042], WEED = [0.05, 0.068, 0.035], GILT = [0.27, 0.2, 0.09], RAG = [0.4, 0.35, 0.27], CORD = [0.25, 0.195, 0.12];
const RUST = [0.27, 0.075, 0.03], DEEP = [0.12, 0.03, 0.022], CREAM = [0.5, 0.33, 0.19], TIP = [0.045, 0.03, 0.032], CHALK = [0.5, 0.47, 0.4], PINK = [0.52, 0.235, 0.17], SANDY = [0.42, 0.33, 0.215];

function hull(C, R) {
  const o = [0, 0], N = 17, tear = Array.from({ length: N }, (_, i) => -1.5 + R() * 2.4 + 0.7 * Math.sin(i * 1.7)), tearL = Array.from({ length: N }, (_, i) => -1.3 + R() * 2.4 + 0.8 * Math.sin(i * 1.3 + 2));
  /* strakes: each a plank's width up the side, lapped a little over the one below it, broken off where the ship was torn */
  const pt = (q, z, s, out = 0) => { sec(q, o); const k = keel(Math.max(z, 0)), w = half(Math.max(z, 0)) * o[0] + out; return [s * w, k + (deckY(Math.max(z, 0)) - k) * o[1], z]; };
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const q0 = i / N, q1 = (i + 1) / N, rail = i >= N - 2, base = i === N - 1 ? OAK2 : i === N - 2 ? OCHRE : i === 11 || i === 13 ? OCHRE : i === 12 ? RED : i < 6 ? mixc(TAR, OAK, 0.75) : i % 2 ? OAK : GREY;
    let z = (s > 0 ? tear : tearL)[i]; const seams = []; while (z < 23.9) { seams.push(z); z = z < HULL.len && z + 4.6 > HULL.len ? HULL.len : Math.min(23.9, z + 2.6 + R() * 2.4); if (z > 23) z = 23.9; } seams.push(23.9);
    for (let j = 0; j < seams.length - 1; j++) {
      const a = seams[j], b = seams[j + 1], B = a >= HULL.len - 0.01 ? J.bow : J.hull, tone = 0.78 + R() * 0.44, lift = (R() - 0.3) * 0.035, gone = !rail && i > 7 && i !== 12 && a > 2 && b < 22 && R() < 0.05; if (gone) continue;
      const n = Math.max(1, Math.round((b - a) / 1.2)), low = (q) => sat(1 - q * 3.1), col = (q) => mixc(mul(base, tone), WEED, 0.5 * low(q));
      const rows = []; for (let m = 0; m <= n; m++) { const zz = lerp(a, b, m / n), e = j === 0 && m === 0 ? (R() - 0.5) * 0.5 : 0; rows.push([pt(Math.max(0.004, q0 - 0.4 / N), zz + e, s, 0.075 + lift), pt(q1, zz - e, s, lift)]); }
      for (let m = 0; m < n; m++) { const f = [rows[m][0], rows[m + 1][0], rows[m + 1][1], rows[m][1]], c = [mul(col(q0), 0.72), mul(col(q0), 0.72), col(q1), col(q1)]; if (s > 0) C.face(f.reverse(), c.reverse(), B, WOOD); else C.face(f, c, B, WOOD); }
    }
  }
  /* the gun ports on the red strake: a black square, its frame, and a lid hanging by one hinge or gone */
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) {
    const z = 2.4 + i * 3.0, B = z > HULL.len ? J.bow : J.hull, y = 4.35 + (deckY(z) - HULL.deck) * 0.7, w = secX(y, z), g = (h, d, r) => [s * (secX(y + h, z + d) + r), y + h, z + d], h = 0.47, sq = [[-h, -h], [-h, h], [h, h], [h, -h]];
    const f = sq.map(([a, b]) => g(a, b, 0.07)); C.face(s > 0 ? f.slice().reverse() : f, [0.004, 0.004, 0.005], B, HOLE); void w;
    for (let k = 0; k < 4; k++) { const a = sq[k], b = sq[(k + 1) % 4]; C.rod([new V3(...g(a[0], a[1], 0.07)), new V3(...g(b[0], b[1], 0.07))], [0.075, 0.075], 5, mul(OCHRE, 0.8), B, WOOD); }
    if (R() < 0.7) { const t = -0.5 - R() * 0.7, c = g(h, 0, 0.1); C.box(c[0] + s * 0.36, c[1] + Math.sin(t + 1.1) * 0.34, z + (R() < 0.3 ? 0.16 : 0), 0.45, 0.05, h, mul(RED, 0.9), B, WOOD, ([x, yy, zz]) => { const a = s * (t + 1.1); return [x * Math.cos(a) - yy * Math.sin(a), x * Math.sin(a) + yy * Math.cos(a), zz]; }); }
  }
  /* wales, the keel, the stem and what was carved on it */
  for (const s of [1, -1]) for (const q of [0.62, 0.86, 1]) for (const [a, b, B] of [[0.2, HULL.len, J.hull], [HULL.len, 23.6, J.bow]]) { const P = []; for (let i = 0; i <= 12; i++) P.push(new V3(...pt(q, lerp(a, b, i / 12), s, 0.07))); C.rod(P, P.map(() => (q === 1 ? 0.17 : 0.12)), 6, q === 1 ? mul(GREY, 0.95) : OAK2, B, WOOD); }
  for (const [a, b, B] of [[-1.6, HULL.len, J.hull], [HULL.len, 24, J.bow]]) { const P = []; for (let i = 0; i <= 10; i++) { const z = lerp(a, b, i / 10); P.push(new V3(0, keel(Math.max(0, z)) - 0.16, z)); } C.rod(P, P.map(() => 0.27), 6, mixc(TAR, WEED, 0.4), B, WOOD); }
  { const B = J.bow, P = [[0, 4.3, 23.8], [0, 5.6, 24.2], [0, 7.2, 24.7], [0, 8.0, 25.1], [0, 8.6, 25.6]].map((q) => new V3(...q)); C.rod(P, [0.3, 0.32, 0.28, 0.22, 0.12], 7, OAK2, B, WOOD); C.rod([[0, 7.7, 20.6], [0, 8.75, 23.6], [0, 9.9, 27.2]].map((q) => new V3(...q)), [0.27, 0.23, 0.19], 8, GREY, B, WOOD);
    /* a sea-woman with no arms, gilt once */
    C.rod([[0, 6.7, 24.9], [0, 7.1, 25.1], [0, 7.55, 25.3], [0, 7.95, 25.5], [0, 8.3, 25.66], [0, 8.55, 25.8]].map((q) => new V3(...q)), [0.12, 0.19, 0.17, 0.24, 0.2, 0.08], 9, GILT, B, WOOD); C.grid(8, 10, (u, v) => { const a = v * TAU, q = u * Math.PI; return { x: Math.sin(q) * Math.cos(a) * 0.2, y: 8.72 + Math.cos(q) * 0.25, z: 25.92 + Math.sin(q) * Math.sin(a) * 0.21, c: GILT }; }, B, WOOD, true); }
  /* the frames inside it, the beams that carry the deck, and a wall of planks across where the bow begins */
  for (let z = 0.4; z < 22; z += 1.22) for (const s of [1, -1]) { const B = z > HULL.len - 0.2 ? J.bow : J.hull, P = [], top = z < 1 ? 0.7 + R() * 0.35 : 1; for (let i = 0; i <= 9; i++) P.push(new V3(...pt(i / 9 * 0.9 * top, z, s, -0.13))); C.rod(P, P.map(() => 0.14), 5, OAK2, B, WOOD); }
  const inHatch = (z) => HULL.hatch.find((h) => z > h.z0 - 0.05 && z < h.z1 + 0.05);
  for (let z = 1.0; z < 22; z += 1.22) { const B = z > HULL.len ? J.bow : J.hull, w = half(z) * 0.93, h = inHatch(z), y = deckY(z) - 0.2; for (const [a, b] of h ? [[-w, -h.w], [h.w, w]] : [[-w, w]]) if (b - a > 0.15) C.box((a + b) / 2, y, z, (b - a) / 2, 0.13, 0.12, OAK2, B); }
  for (const [zz, B] of [[HULL.len - 0.06, J.hull], [HULL.len + 0.06, J.bow]]) for (let x = -4.2; x < 4.3; x += 0.42) { let lo = 0; while (lo < 5 && secX(lo + 0.05, zz) < Math.abs(x) + 0.2) lo += 0.1; if (lo < 5) C.box(x, (lo + deckY(zz)) / 2, zz, 0.2, (deckY(zz) - lo) / 2, 0.045, mul(R() < 0.5 ? OAK : OAK2, 0.8 + R() * 0.4), B); }
  /* the deck: planks along it, stopped at the hatches; a few are gone */
  for (let x = -4.35; x < 4.4; x += 0.29) {
    let z = 0.2 + R() * 1.2; while (z < 22.6) {
      let e = Math.min(22.6, z + 2.4 + R() * 3); if (z < HULL.len && e > HULL.len) e = HULL.len; const h = HULL.hatch.find((q) => Math.abs(x) < q.w && z < q.z1 && e > q.z0); if (h) { if (z >= h.z0 - 0.01) { z = h.z1; continue; } e = h.z0; } const m = (z + e) / 2; if (e - z < 0.05) { z = e + 0.01; continue; }
      if (Math.abs(x) < half(e) * 0.93 && !(R() < 0.045 && z > 1)) { const c = mul(GREY, 0.75 + R() * 0.5), y0 = deckY(z), y1 = deckY(e), B = m > HULL.len ? J.bow : J.hull; C.box(x, (y0 + y1) / 2, m, 0.135, 0.045, (e - z) / 2 - 0.012, c, B, WOOD, ([px, py, pz]) => [px, py + pz * (y1 - y0) / (e - z), pz]); }
      z = e + 0.001;
    }
  }
  for (const h of HULL.hatch) { const y = deckY((h.z0 + h.z1) / 2) + 0.12, m = (h.z0 + h.z1) / 2, l = (h.z1 - h.z0) / 2; for (const s of [1, -1]) { C.box(s * (h.w + 0.1), y, m, 0.13, 0.24, l + 0.2, OAK2, J.hull); C.box(0, y, m + s * (l + 0.1), h.w + 0.2, 0.24, 0.13, OAK2, J.hull); } }
  /* what is left of two masts: one a stump, one with its top gone, a yard still slung on it and rags on the yard */
  for (const m of HULL.mast) { const n = 12, y0 = deckY(m.z) - 5, H = m.h + 5, sp = Array.from({ length: n }, () => R()); C.grid(6, n, (u, v) => { const a = v * TAU, k = Math.round(v * n) % n, r = m.r * (1 - 0.12 * u) * (u > 0.99 ? 0.55 + 0.4 * sp[k] : 1); return { x: Math.cos(a) * r, y: y0 + u * H + (u > 0.99 ? (sp[k] - 0.35) * 1.1 : 0), z: m.z + Math.sin(a) * r, c: mul(GREY, 0.8 + 0.3 * sp[k]) }; }, J.hull, WOOD, true, true); for (const y of [0.35, 1.5, 2.6]) C.rod(Array.from({ length: 13 }, (_, i) => new V3(Math.cos(i / 12 * TAU) * (m.r + 0.03), deckY(m.z) + y, m.z + Math.sin(i / 12 * TAU) * (m.r + 0.03))), new Array(13).fill(0.055), 5, CORD, J.hull, ROPE); }
  { const m = HULL.mast[1], y = deckY(m.z) + 6.2; C.rod([[-3.6, y - 0.9, m.z - 0.5], [-1.4, y - 0.25, m.z - 0.5], [1.2, y + 0.5, m.z - 0.5], [2.6, y + 0.9, m.z - 0.5]].map((q) => new V3(...q)), [0.11, 0.17, 0.16, 0.08], 7, OAK, J.hull, WOOD);
    for (const [x0, x1, L] of [[-3.3, -2.0, 2.3], [-1.7, -0.7, 1.2], [0.7, 1.8, 3.0]]) C.grid(8, 5, (u, v) => { const x = lerp(x0, x1, v), t = 0.3 * (x + 0.5); return { x: x + 0.12 * Math.sin(u * 5 + v * 3), y: y + t - u * L * (0.6 + 0.4 * Math.sin(v * 7 + x0)), z: m.z - 0.5 + 0.35 * Math.sin(u * 3 + v * 4) * u, c: mul(RAG, 0.8 + 0.3 * R()) }; }, J.hull, ROPE);
    /* the stays: from the head of it to the rails, and two that hang */
    for (const [x, z] of [[4.1, 7.6], [4.15, 9.0], [-4.1, 8.2], [-4.15, 12.4], [4.0, 13]]) { const P = []; for (let i = 0; i <= 7; i++) { const u = i / 7; P.push(new V3(lerp(0, x, u), lerp(y + 0.8, deckY(z) + 0.8, u) - 0.5 * Math.sin(u * Math.PI), lerp(m.z, z, u))); } C.rod(P, P.map(() => 0.035), 4, CORD, J.hull, ROPE); } }
  /* barnacles and shells, in crowds, low on its sides: this one hull has no weed on its upper planks */
  for (let i = 0; i < 260; i++) { const s = R() < 0.5 ? 1 : -1, z = R() * 21, q = 0.14 + 0.36 * R() * R() + 0.08 * Math.sin(z * 1.3), p = pt(q, z, s, 0.05), r = 0.05 + R() * 0.09, n = new V3(p[0], 0, 0).normalize(); n.y = -0.55 * (1 - q * 2); n.normalize(); C.rod([new V3(...p), new V3(p[0] + n.x * r * 1.3, p[1] + n.y * r * 1.3, p[2])], [r, r * 0.45], 6, mul(CHALK, 0.6 + R() * 0.5), z > HULL.len ? J.bow : J.hull, STONE); }
  /* the hatches' gratings, hinged on their lower edge: cut lying out along +x from the hinge; and the sand that runs in behind them */
  HULL.hatch.forEach((h, i) => { const l = (h.z1 - h.z0) / 2 - 0.08, W = h.w * 2 - 0.12, B = J.grate(i); for (let x = 0.12; x < W; x += 0.36) C.box(x, 0, 0, 0.09, 0.07, l, mul(OAK, 0.85 + R() * 0.4), B); for (let z = -l; z <= l + 0.01; z += l / 4) C.box(W / 2, 0.075, z, W / 2, 0.05, 0.085, mul(GREY, 0.75 + R() * 0.3), B);
    C.grid(9, 14, (u, v) => { const z = (v - 0.5) * 2 * (l + 0.5), x = -u * 3.4, e = 1 - Math.abs(v - 0.5) * 2; return { x, y: 1 - u - (1 - Math.min(1, e * 2.6)) * 0.4 * (1 - u) + 0.05 * Math.sin(z * 3 + x * 2), z, c: SANDY }; }, J.heap(i), SAND); });
}

/* a limb's part, from its root along -z: `prof` is [how far along, half its width, half its height] */
const along = (P, t, k) => { for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return lerp(P[i - 1][k], P[i][k], smooth(P[i - 1][0], P[i][0], t)); return P[P.length - 1][k]; };
function part(C, R, L, P, B, { seg = 14, n = 14, thorn = 0, crust = 0, tip = 0, bend = 0, dark = 0 } = {}) {
  const f = R() * 9, y0 = (t) => bend * Math.sin(t * Math.PI);
  C.grid(n, seg, (u, v) => { const a = v * TAU, s = Math.sin(a), c = Math.cos(a), w = along(P, u, 1), h = along(P, u, 2), lump = 1 + 0.05 * Math.sin(a * 5 + u * 9 + f) + 0.04 * Math.sin(u * 23 + a * 2 + f), keelK = 1 + 0.12 * Math.max(0, c) ** 6; let col = mixc(CREAM, RUST, smooth(-0.75, -0.1, c)); col = mixc(col, DEEP, 0.55 * smooth(0.45, 1, c) + dark); if (tip) col = mixc(col, TIP, smooth(1 - tip, 1 - tip * 0.4, u)); const r = u < 0.06 || u > 0.95 ? 0.8 : 1; if (u < 0.07) col = mixc(col, CREAM, 0.7); return { x: s * w * lump * r, y: y0(u) + c * h * lump * keelK * r, z: -u * L, c: col }; }, B, SHELL, true);
  for (let i = 0; i < thorn; i++) { const u = 0.12 + 0.78 * (i + R() * 0.7) / thorn, a = (R() - 0.5) * 2.4, w = along(P, u, 1), h = along(P, u, 2), p = new V3(Math.sin(a) * w * 0.95, y0(u) + Math.cos(a) * h * 1.02, -u * L), l = (0.12 + 0.3 * R()) * Math.min(1, w * 1.4), d = new V3(Math.sin(a), Math.cos(a), -0.6).normalize(); C.rod([p, p.clone().addScaledVector(d, l * 0.6), p.clone().addScaledVector(d, l).add(new V3(0, 0, -l * 0.25))], [l * 0.42, l * 0.25, 0.008], 6, (t) => mixc(RUST, TIP, t), B, SHELL); }
  for (let i = 0; i < crust; i++) { const u = 0.1 + R() * 0.75, a = (R() - 0.5) * 2.6, w = along(P, u, 1), h = along(P, u, 2), p = new V3(Math.sin(a) * w, y0(u) + Math.cos(a) * h, -u * L), r = 0.05 + R() * 0.1, d = new V3(Math.sin(a), Math.cos(a), 0); C.rod([p, p.clone().addScaledVector(d, r * 1.2)], [r, r * 0.5], 7, mul(CHALK, 0.6 + R() * 0.45), B, STONE); }
}
const ball = (C, x, y, z, r, col, B, k, sy = 1) => C.grid(10, 14, (u, v) => { const a = v * TAU, q = u * Math.PI; return { x: x + Math.sin(q) * Math.cos(a) * r, y: y + Math.cos(q) * r * sy, z: z + Math.sin(q) * Math.sin(a) * r, c: col }; }, B, k, true, true);

function crab(C, R) {
  /* the carapace: a broad shield from the back of its neck to its brow, ridged, with a groove across it; cream beneath */
  const B = J.body, wide = (t) => along(BACK.wide, t, 1), top = (t) => along(BACK.top, t, 1);
  C.grid(26, 34, (u, v) => { const a = v * TAU, s = Math.sin(a), c = Math.cos(a), z = 2.2 - u * 7.0, w = wide(u), h = c > 0 ? top(u) : 1.15 - 0.55 * u, groove = 0.13 * Math.exp(-(((u - 0.46 + 0.1 * Math.abs(s)) / 0.035) ** 2)) * (c > 0 ? 1 : 0), lump = 1 + 0.03 * Math.sin(a * 9 + u * 14) * (c > 0 ? 1 : 0.3) + 0.05 * Math.sin(u * 17) * Math.max(0, c); let col = mixc(CREAM, RUST, smooth(-0.35, 0.12, c)); col = mixc(col, DEEP, 0.7 * smooth(0.55, 1, c) + groove * 3); return { x: s * w * lump, y: c * h * lump - groove, z, c: col }; }, B, SHELL, true);
  for (let i = 0; i < 46; i++) { const u = 0.1 + R() * 0.85, a = (R() - 0.5) * 2.5, w = wide(u), h = top(u), p = new V3(Math.sin(a) * w, Math.cos(a) * h, 2.2 - u * 7), l = 0.12 + 0.34 * R() * (0.4 + Math.abs(a) * 0.6), d = new V3(Math.sin(a), Math.cos(a), -0.7).normalize(); C.rod([p, p.clone().addScaledVector(d, l)], [l * 0.45, 0.01], 6, (t) => mixc(RUST, TIP, t), B, SHELL); }
  for (let i = 0; i < 40; i++) { const u = 0.05 + R() * 0.6, a = (R() - 0.5) * 2, w = wide(u), h = top(u), p = new V3(Math.sin(a) * w, Math.cos(a) * h, 2.2 - u * 7), r = 0.06 + R() * 0.14; C.rod([p, p.clone().add(new V3(Math.sin(a) * r, Math.cos(a) * r, 0))], [r, r * 0.5], 7, mul(CHALK, 0.6 + R() * 0.4), B, STONE); }
  /* its brow comes to three points; under it the mouth, a row of plates and hanging feelers round a dark place */
  for (const x of [-0.65, 0, 0.65]) C.rod([new V3(x, 0.32, -4.4), new V3(x * 1.1, 0.35, -5.0), new V3(x * 1.2, 0.2, -5.5 + Math.abs(x) * 0.4)], [0.3, 0.2, 0.01], 8, (t) => mixc(DEEP, TIP, t), B, SHELL, 0.6);
  ball(C, 0, -0.55, -4.25, 0.72, [0.012, 0.008, 0.01], B, HOLE, 0.8);
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const x = s * (0.14 + k * 0.23), P = []; for (let i = 0; i <= 5; i++) { const u = i / 5; P.push(new V3(x + s * 0.12 * Math.sin(u * 2.6), -0.15 - u * (1.55 - k * 0.12), -4.75 + 0.28 * Math.sin(u * 3) + k * 0.13)); } C.rod(P, [0.17, 0.19, 0.16, 0.13, 0.09, 0.02], 7, (t) => mixc(k % 2 ? RUST : CREAM, DEEP, t * 0.8), B, SHELL, 0.65); }
  /* four long feelers */
  for (const s of [1, -1]) for (const [x, L, up] of [[0.45, 5.2, 0.32], [0.85, 7.4, 0.1]]) { const P = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n; P.push(new V3(s * (x + L * 0.42 * u * u + 0.25 * u), 0.15 + L * (up * Math.sin(u * 2.2) - 0.18 * u * u), -4.6 - L * 0.62 * u + 0.6 * u * u * u)); } C.rod(P, P.map((_, i) => 0.075 * (1 - i / n) + 0.012), 5, (t) => mixc(RUST, CREAM, t), B, SHELL); }
  /* the eyes, on stalks of their own */
  for (const [B1, s] of [[J.eyeR, 1], [J.eyeL, -1]]) { part(C, R, 1.25, [[0, 0.21, 0.21], [0.5, 0.15, 0.15], [0.9, 0.24, 0.24], [1, 0.2, 0.2]], B1, { seg: 9, n: 7 }); ball(C, 0, 0, -1.35, 0.33, [0.006, 0.006, 0.01], B1, EYE); void s; }
  /* the legs: a short hip, a long thigh, and a shin that comes to a point */
  for (let i = 0; i < LEGS; i++) { const L = LEG[i % 4]; part(C, R, L[0], [[0, 0.62, 0.62], [0.6, 0.66, 0.66], [1, 0.5, 0.5]], J.leg(i, 0), { n: 6 }); part(C, R, L[1], [[0, 0.42, 0.5], [0.3, 0.46, 0.68], [0.8, 0.36, 0.5], [1, 0.38, 0.42]], J.leg(i, 1), { thorn: 9, crust: 5, bend: 0.22 }); part(C, R, L[2], [[0, 0.36, 0.42], [0.2, 0.34, 0.44], [0.6, 0.24, 0.3], [0.9, 0.11, 0.13], [1, 0.015, 0.015]], J.leg(i, 2), { thorn: 11, n: 18, tip: 0.35, bend: 0.3 }); ball(C, 0, 0, -L[0], 0.5, CREAM, J.leg(i, 0), SHELL); ball(C, 0, 0, -L[1] + 0.02, 0.41, mixc(CREAM, RUST, 0.6), J.leg(i, 1), SHELL); }
  /* the claws */
  for (const [i, m] of [[0, 1], [1, 0.62]]) {
    const L = CLAW[i], big = i === 0; part(C, R, L[0], [[0, 0.62 * m, 0.62 * m], [0.5, 0.66 * m, 0.78 * m], [1, 0.6 * m, 0.6 * m]], J.claw(i, 0), { thorn: 7, crust: 6 }); part(C, R, L[1], [[0, 0.6 * m, 0.62 * m], [0.45, 0.85 * m, 0.95 * m], [0.85, 0.75 * m, 0.8 * m], [1, 0.62 * m, 0.62 * m]], J.claw(i, 1), { thorn: 9, crust: 9, n: 16 }); ball(C, 0, 0, -L[0], 0.6 * m, CREAM, J.claw(i, 0), SHELL); ball(C, 0, 0, -L[1], 0.62 * m, CREAM, J.claw(i, 1), SHELL);
    /* the hand: deep and heavy, flat at the sides, its lower finger part of it; the upper finger is a joint of its own, hinged at the top */
    const H = L[2] * 0.56, sc = big ? 1.42 : 0.66; part(C, R, H, [[0, 0.5 * sc, 0.55 * sc], [0.2, 0.74 * sc, 1.0 * sc], [0.6, 0.82 * sc, 1.28 * sc], [0.9, 0.66 * sc, 1.12 * sc], [1, 0.4 * sc, 0.7 * sc]], J.claw(i, 2), { seg: 20, n: 22, thorn: big ? 16 : 8, crust: big ? 34 : 6 });
    const finger = (B1, up) => { const N = 13, F = L[2] - H, P = [], W = []; for (let k = 0; k <= N; k++) { const u = k / N; P.push(new V3(0, up ? (0.1 + 0.62 * Math.sin(u * 2.5)) * sc : (-0.62 + 0.1 * Math.sin(u * 3) + 0.62 * u * u) * sc, up ? -u * (F + 0.35) : -H * 0.8 - u * (F + H * 0.2))); W.push((0.62 * (1 - u) ** 0.65 + 0.03) * sc); } C.rod(P, W, 12, (t) => mixc(mixc(RUST, DEEP, 0.3), TIP, smooth(0.35, 0.8, t)), B1, SHELL, 0.75); for (let k = 2; k < N - 1; k++) { const p = P[k], w = W[k] * 0.72, r = (0.11 + 0.1 * (k % 3 === 0)) * sc; C.rod([new V3(0, p.y + (up ? -w : w) * 0.8, p.z), new V3(0, p.y + (up ? -w : w) * 0.8 + (up ? -r : r) * 1.3, p.z)], [r, r * 0.35], 7, mul(CHALK, 0.8), B1, STONE); } };
    finger(J.claw(i, 2), false); finger(J.claw(i, 3), true);
  }
}
/* the tail: soft, ringed, nothing on it that would turn a blade; two hooked feet at its end that hold it in the ship */
const onTail = (x, y, z) => { const j = clamp(z / TAIL.step, 0, SOFT - 1.001), a = Math.floor(j); return [J.soft(a), J.soft(a + 1), j - a]; };
function tail(C, R) {
  const L = (SOFT - 1) * TAIL.step, N = 11, rad = (t) => { const j = t * (SOFT - 1), a = Math.min(SOFT - 2, Math.floor(j)); return lerp(TAIL.r[a], TAIL.r[a + 1], j - a); }, SALLOW = [0.33, 0.265, 0.15], ASH = [0.27, 0.25, 0.2], UMBER = [0.17, 0.092, 0.04], HORN = [0.29, 0.145, 0.058], EDGE = [0.4, 0.3, 0.17];
  /* a hermit crab's hind body (his note through Session 4000): sallow and grey, mottled brown, flat-backed, ringed, each fold dark; `g` on it is how deep in a fold it is, where the blood is seen to go */
  C.grid(N * 9, 30, (u, v) => { const a = v * TAU, end = Math.sqrt(sat((1 - u) * 14)), h = (u * N) % 1, fold = 1 - Math.pow(Math.sin(h * Math.PI), 0.36), s = Math.sin(a), c = Math.cos(a), r = rad(u) * end * (1.03 - 0.2 * fold) * (1 + 0.05 * Math.sin(a * 7 + u * 31) * (1 - fold)), under = smooth(0.1, -0.8, c); let col = mixc(SALLOW, ASH, 0.5 + 0.5 * Math.sin(a * 2 + u * 17)); col = mixc(col, UMBER, 0.55 * smooth(0.2, 0.8, Math.sin(a * 5 + 3 * Math.sin(u * 23)) * Math.sin(u * 41 + a * 3))); col = mixc(col, [0.36, 0.31, 0.21], 0.6 * under); col = mixc(col, [0.05, 0.026, 0.02], 0.9 * fold); return { x: s * r * 1.06, y: c * r * 0.9, z: u * (L + 0.35), c: col, g: fold }; }, onTail, FLESH, true, true);
  /* the plates down its back, one to a ring, each lapped over the next like tiles and hinged at its fore edge: `g` is how far back from the hinge, and they lift by it */
  for (let k = 0; k < 9; k++) {
    const z0 = 0.35 + k * 0.99, len = 1.32 - 0.025 * k, r0 = (z) => rad(clamp(z / L, 0, 1)), A = 1.12 - 0.03 * k; for (const under of [0, 1]) C.grid(7, 16, (u, v) => { const a = (v - 0.5) * 2 * A, scal = 0.12 * Math.abs(Math.sin(v * Math.PI * 4)) * smooth(0.6, 1, u), z = z0 + u * len * (1 - 0.22 * Math.abs(v - 0.5) * 2) + scal, q = r0(z) * 1.0 + 0.045 + 0.1 * u + 0.05 * Math.exp(-(((v - 0.5) / 0.05) ** 2)) - under * 0.05, rim = smooth(0.74, 0.96, u) + smooth(0.86, 1, Math.abs(v - 0.5) * 2); return { x: Math.sin(a) * q * 1.06, y: Math.cos(a) * q * 0.9, z, c: under ? [0.07, 0.025, 0.02] : mixc(mixc(HORN, UMBER, 0.5 + 0.5 * Math.sin(u * 15 + v * 3)), EDGE, 0.75 * sat(rim)), g: 0.02 + 0.98 * u }; }, onTail, SHELL, false, !under);
    for (let b = 0; b < 5; b++) { const v = 0.1 + b * 0.2, a = (v - 0.5) * 2 * A, z = z0 + len * 0.96, q = r0(z) + 0.14, from = C.inf.length; C.rod([new V3(Math.sin(a) * q * 1.06, Math.cos(a) * q * 0.9, z - 0.1), new V3(Math.sin(a) * (q + 0.1), Math.cos(a) * (q + 0.1), z + 0.3)], [0.075, 0.008], 5, TIP, onTail, SHELL); for (let n = from + 1; n < C.inf.length; n += 2) C.inf[n] = 1; }
  }
  /* coarse bristles, out of the folds, down its flanks */
  for (let k = 1; k < N; k++) for (let n = 0; n < 16; n++) { const s = n % 2 ? 1 : -1, a = s * (1.05 + 1.25 * R()), z = (k + (R() - 0.5) * 0.16) / N * (L + 0.35), q = rad(clamp(z / L, 0, 1)) * 0.86, l = 0.28 + 0.34 * R(), x = Math.sin(a), y = Math.cos(a); C.rod([new V3(x * q, y * q * 0.9, z), new V3(x * (q + l * 0.6), y * (q + l * 0.6) * 0.9 - 0.02, z + 0.1), new V3(x * (q + l), y * (q + l) * 0.9 - 0.08, z + 0.24)], [0.028, 0.018, 0.003], 3, mixc(TIP, HORN, 0.4 * R()), onTail, ROPE); }
  /* and its end: a fan of seven spiked blades, all hung on one place. `g` is 3, and by how much to one side of it, as each is turned when the fan opens */
  for (let k = 0; k < 7; k++) { const w = (k - 3) / 3, len = 2.15 - 0.45 * w * w, from = C.inf.length, B = J.soft(SOFT - 1), W = (u) => 0.33 * Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI * 0.86) ** 0.7 * (1 - 0.25 * u) + 0.02;
    C.grid(10, 8, (u, v) => { const a = v * TAU, tooth = 1 + 0.35 * Math.max(0, Math.sin(u * 38)) * Math.abs(Math.sin(a)) * smooth(0.25, 0.5, u); return { x: Math.sin(a) * W(u) * (1 - u ** 6) * tooth, y: 0.05 + 0.03 * k % 0.06 + Math.cos(a) * 0.065 * (1 - 0.6 * u) + 0.32 * u * u, z: L - 0.1 + u * len, c: mixc(mixc(HORN, UMBER, 0.5 + 0.5 * Math.sin(u * 20)), EDGE, 0.65 * smooth(0.6, 1, u)) }; }, B, SHELL, true, true);
    C.rod([new V3(0, 0.35, L - 0.1 + len * 0.94), new V3(0, 0.5, L + len + 0.3)], [0.07, 0.006], 5, TIP, B, SHELL); for (let n = from + 1; n < C.inf.length; n += 2) C.inf[n] = 3 + w * 0.9; }
  /* the small legs that hold it in: a thin thigh, and a shin that is all hook */
  for (let i = 0; i < 2; i++) {
    part(C, R, HIND[0], [[0, 0.3, 0.32], [0.25, 0.26, 0.34], [0.8, 0.19, 0.25], [1, 0.21, 0.23]], J.hind(i, 0), { seg: 11, n: 10, thorn: 5, bend: 0.12 }); ball(C, 0, 0, -HIND[0], 0.25, CREAM, J.hind(i, 0), SHELL);
    const P = [], W = []; for (let k = 0; k <= 14; k++) { const u = k / 14; P.push(new V3(0, 0.42 * Math.sin(u * Math.PI * 0.95) - 0.1 * u, -HIND[1] * (u < 0.86 ? u * 1.06 : 0.9116 + (u - 0.86) * 0.63))); W.push(0.21 * (1 - u) ** 0.55 + 0.012); } C.rod(P, W, 9, (t) => mixc(mixc(CREAM, RUST, smooth(0, 0.35, t)), TIP, smooth(0.45, 0.85, t)), J.hind(i, 1), SHELL, 1.25);
    for (let k = 4; k < 12; k++) { const p = P[k], w = W[k]; C.rod([p, new V3(0, p.y - w * 1.2 - 0.17, p.z - 0.05)], [w * 0.5, 0.008], 5, TIP, J.hind(i, 1), SHELL); }
  }
}

// ---- what it is drawn with. `sand`: how much of the beach still lies on it; `beat`: the soft part flushing; `wet`: come out of the sea
export const SORES = 8;   /* places on the soft of it that have been struck: where, as it lies unbent, and how fresh (Session 4000) */
function material() {
  const u = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) }, hit: { value: new V3() }, sand: { value: 0 }, beat: { value: 0 }, wet: { value: 0.35 }, within: { value: 0 }, sandY: { value: 0 }, crack: { value: new Float32Array(LEGS + 2) }, spread: { value: 0 }, dent: { value: new THREE.Vector4(0, 0, -99, 0) }, sore: { value: Array.from({ length: SORES }, () => new THREE.Vector4(0, 0, -99, 0)) } };   /* `crack`: how near each leg is to giving, 0 to 1; and after them each claw (Session 3965) */
  const m = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'wreck-crab', uniforms: { uFlash: u.flash, uTint: u.tint, uGlow: u.glow, uHit: u.hit, uSand: u.sand, uBeat: u.beat, uDamp: u.wet, uSandY: u.sandY, uWithin: u.within, uCrack: u.crack, uSore: u.sore, uSpread: u.spread, uDent: u.dent }, vpars: 'attribute vec2 aInfo; uniform float uSpread; uniform vec4 uDent; varying float vLeg; varying vec2 vInfo; varying vec3 vRest; varying vec3 vRN; varying vec3 vWN2;', vnormal: 'vInfo = aInfo; vLeg = skinIndex.x; vRest = position; vRN = normal;', vmain: /* glsl */`vWN2 = objectNormal; if (abs(uDent.w) > 0.002 && skinIndex.x > 40.5 && skinIndex.x < 49.5) { /* where it was struck a moment ago the flesh is in, and stands up round it */ float dd = distance(position, uDent.xyz); transformed.xy -= normalize(position.xy + vec2(0.0, 0.001)) * uDent.w * (exp(-dd * dd * 2.2) - 0.35 * exp(-(dd - 1.0) * (dd - 1.0) * 5.0)); } if (aInfo.x < 0.5 && aInfo.y > 0.01) {
      if (aInfo.y < 1.5) { /* a plate of its back, from its hinge: lying, it breathes; lifted, it beats against its neighbours */ float pl = uSpread * (0.62 + 0.3 * sin(uTime * 47.0 + floor(position.z * 1.01) * 2.3)) + 0.05 + 0.04 * sin(uTime * 2.3 + position.z); transformed.xy += normalize(position.xy + vec2(0.0, 0.25)) * aInfo.y * aInfo.y * pl; }
      else { /* a blade of the fan */ float fa = (aInfo.y - 3.0) * (0.55 + 0.75 * uSpread + 0.07 * sin(uTime * 2.6) + 0.06 * uSpread * sin(uTime * 41.0)); vec2 fq = vec2(position.x, position.z - 9.4); float fc = cos(fa), fs = sin(fa); transformed.x = fc * fq.x + fs * fq.y; transformed.z = 9.4 - fs * fq.x + fc * fq.y; transformed.y += uSpread * 0.45 * max(0.0, fq.y); } }`,
    fpars: 'uniform sampler2D noiseTex; varying float vLeg; uniform float uCrack[10]; uniform vec4 uSore[8]; varying vec2 vInfo; varying vec3 vRest; varying vec3 vRN; varying vec3 vWN2; uniform float uFlash, uSand, uBeat, uDamp, uSandY, uWithin; uniform vec3 uTint, uGlow, uHit;',
    fcolor: /* glsl */`float hk = floor(vInfo.x + 0.5); float upN = (gl_FrontFacing ? 1.0 : -1.0) * normalize(vWN2).y; float hn1, hn2;
      { /* what of it is this near the eye is let through, grain by grain: inside the ship or under a claw it would be the whole picture */
      bool soft_ = hk > 1.5 && hk < 2.5; if (soft_ && uWithin > 0.5 && distance(vWPos, cameraPosition) < 4.0) discard; /* a view from within the soft of it, one's back to it in the hold, sees out */ float nearK = smoothstep(0.7, soft_ ? 2.8 : 2.0, distance(vWPos, cameraPosition)); if (nearK < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > nearK) discard;
      hn1 = texture2D(noiseTex, vRest.zy * 0.13 + vRest.x * 0.11).r; hn2 = texture2D(noiseTex, vRest.zx * 0.9 + vRest.y * 0.7).b;
      vec3 c = diffuseColor.rgb * uTint;
      if (hk < 0.5) { float pit = texture2D(noiseTex, vRest.zy * 1.9 + vRest.x * 1.3).g; c *= (0.62 + 0.62 * hn1) * (0.72 + 0.56 * pit); c = mix(c, c * vec3(0.4, 0.45, 0.5), smoothstep(0.6, 0.8, hn1 + 0.3 * (pit - 0.5)) * 0.6); float sp = smoothstep(0.7, 0.78, texture2D(noiseTex, vRest.zy * 0.7 + vRest.x * 0.5).a); c = mix(c, vec3(0.45, 0.27, 0.15), sp * 0.5);
        if (vLeg > 8.5 && vLeg < 40.5) { /* a leg that is giving: its shell splits, wider with each blow, pale flesh in the split and a dark lip to it */
          float ck = uCrack[vLeg < 32.5 ? int((vLeg - 8.99) / 3.0) : 8 + int((vLeg - 32.99) / 4.0)]; if (ck > 0.01) { float a1 = abs(texture2D(noiseTex, vRest.zy * vec2(0.21, 0.33) + vRest.x * 0.17).r - 0.5), a2 = abs(texture2D(noiseTex, vRest.zx * vec2(0.37, 0.29) + 0.31).g - 0.5), cw = 0.014 + 0.05 * ck, cd = min(a1, a2 + 0.06 * (1.0 - ck)); c *= 1.0 - 0.75 * (1.0 - smoothstep(cw, cw * 1.9, cd)); c = mix(c, vec3(0.78, 0.56, 0.4), 1.0 - smoothstep(cw * 0.55, cw * 0.95, cd)); } } }
      else if (hk < 1.5) { float acr = abs(vRN.y) > 0.7 ? vRest.x : vRest.y, alo = vRest.z; if (vRest.y > 7.9 && vRest.z < 15.0) { alo = vRest.y; acr = vRest.x + vRest.z; } float gr = texture2D(noiseTex, vec2(alo * 0.12, acr * 1.9)).g, fine = texture2D(noiseTex, vec2(alo * 0.5, acr * 4.6)).r; c *= (0.6 + 0.65 * gr) * (0.72 + 0.56 * fine) * (0.8 + 0.4 * hn1); c = mix(c, vec3(dot(c, vec3(0.4))) * vec3(1.05, 1.0, 0.92), 0.3 * hn2); if (!gl_FrontFacing) c *= 0.72; }
      else if (hk < 2.5) { float ve = 1.0 - smoothstep(0.0, 0.035, abs(texture2D(noiseTex, vec2(vRest.z * 0.16, atan(vRest.x, vRest.y) * 0.22)).r - 0.5)); float mo = texture2D(noiseTex, vec2(vRest.z * 0.31, atan(vRest.x, vRest.y) * 0.42)).g; c = mix(c, vec3(0.125, 0.075, 0.035), 0.72 * smoothstep(0.52, 0.66, mo)); c = mix(c, vec3(0.12, 0.07, 0.05), ve * 0.4); c *= 0.75 + 0.45 * hn2; /* the blood in it is dark, and goes along the folds in beats */ float bl = smoothstep(0.12, 0.6, vInfo.y) * uBeat * (0.45 + 0.55 * sin(uTime * 15.0 - vRest.z * 2.2)); c = mix(c, vec3(0.085, 0.002, 0.004), clamp(bl * 1.25, 0.0, 1.0));
        for (int i = 0; i < 8; i++) { vec3 sd = vRest - uSore[i].xyz; float sr = length(sd) + 0.35 * (hn2 - 0.5), sk = uSore[i].w; c = mix(c, vec3(0.34, 0.03, 0.04), 0.85 * sk * (1.0 - smoothstep(0.22, 0.75, sr))); c = mix(c, vec3(0.09, 0.004, 0.01), sk * (1.0 - smoothstep(0.08, 0.2, sr))); } }
      else if (hk > 6.5) c *= 0.85 + 0.3 * hn2;
      /* sand lies on whatever of it looks up, and to a hand over the beach it is wet and dark */
      float drift = smoothstep(2.3, 0.6, vWPos.y - uSandY + 1.6 * (hn1 - 0.5)); float lie = uSand * max(smoothstep(0.1, 0.75, upN + 0.5 * (hn2 - 0.5)) * 0.8, hk < 0.5 ? 0.86 : drift * 0.7); if (hk < 6.5 && hk != 3.0) c = mix(c, vec3(0.4, 0.315, 0.205) * (0.8 + 0.4 * hn1), lie);
      float damp_ = smoothstep(1.5, 0.0, vWPos.y - uSandY); if (hk < 1.5 || hk > 5.5) c *= 1.0 - 0.4 * damp_; diffuseColor.rgb = c; }`,
    flight: /* glsl */`{ vec3 Vd = normalize(vViewPosition), Nn = normalize(normal); float fr = pow(max(1.0 - abs(dot(Nn, Vd)), 0.0), 3.0);
      float gl = hk < 0.5 ? (vInfo.y > 0.01 ? 0.13 : 0.5) : hk < 1.5 ? 0.05 : hk < 2.5 ? 0.5 : hk < 3.5 ? 2.2 : 0.0; vec3 hv = normalize((viewMatrix * vec4(normalize(vec3(0.35, 0.8, 0.3)), 0.0)).xyz + Vd);
      outgoingLight += uSkyColor * gl * (pow(max(dot(Nn, hv), 0.0), hk > 2.5 ? 90.0 : 26.0) * (0.35 + 1.1 * hn2) * 0.75 + fr * 0.16) * (1.0 - 0.75 * uSand) * (1.0 - gloomAt(vWPos, upN));
      if (hk > 2.5 && hk < 3.5) { /* a wet eye: dark amber with a darker place in it that is always toward whoever looks, and the sky and the beach lying on it */
        float f0 = max(dot(Nn, Vd), 0.0); vec3 up3 = inverseTransformDirection(reflect(-Vd, Nn), viewMatrix); float sk = smoothstep(-0.04, 0.10, up3.y);
        outgoingLight = mix(vec3(0.020, 0.008, 0.004), vec3(0.002), smoothstep(0.72, 0.95, f0)) * (0.5 + 0.5 * uSkyColor); outgoingLight += mix(vec3(0.17, 0.13, 0.085), uSkyColor * (0.55 + 0.45 * up3.y), sk) * (0.045 + 0.5 * pow(max(1.0 - f0, 0.0), 3.5)) * (1.0 - 0.8 * uSand);
        outgoingLight += uSunColor * 1.6 * smoothstep(0.984, 0.995, dot(up3, uSunDir)) * (1.0 - 0.9 * uSand); }
      if (hk > 1.5 && hk < 2.5) outgoingLight += diffuseColor.rgb * vec3(0.26, 0.24, 0.2);
      vec3 hd = vWPos - uHit; outgoingLight = mix(outgoingLight, vec3(1.25, 1.1, 0.9), uFlash * exp(-dot(hd, hd) * 1.6)) + uGlow; }`,
  });
  m.userData = u; return m;
}
let shape = null;
function* build() { const C = new Cut(), R = rng('wreck:body'); hull(C, R); yield; crab(C, R); yield; tail(C, R); yield; return C.geo(); }
/* its shape cut ahead, a part at a time (Session 3873) */
export function* shapeSteps() { if (!shape) { const s = yield* build(); shape = shape || s; } }

// ---- how a limb is laid: from `a` toward `b`, its own up as near `up` as it goes; and an elbow between two ends
const _x = new V3(), _y = new V3(), _z = new V3(), _u = new V3();
export function lay(m, a, b, up, k = 1) { _z.subVectors(a, b); if (_z.lengthSq() < 1e-9) _z.set(0, 0, 1); _z.normalize(); _x.crossVectors(up, _z); if (_x.lengthSq() < 1e-7) _x.set(1, 0, 0).addScaledVector(_z, -_z.x); _x.normalize(); _y.crossVectors(_z, _x); m.makeBasis(_x, _y, _z).setPosition(a); if (k !== 1) m.scale(_u.set(k, k, k)); return m; }
/* where the joint between two parts of lengths l0 and l1 is, bent toward `way`; an end out of reach is brought in */
export function elbow(a, b, l0, l1, way, out) { _z.subVectors(b, a); let d = _z.length() || 1e-4; const far = (l0 + l1) * 0.995; if (d > far) { b.copy(a).addScaledVector(_z, far / d); d = far; _z.subVectors(b, a); } const near = Math.abs(l0 - l1) * 1.02 + 0.05; _z.normalize(); const dd = Math.max(d, near), x = clamp((l0 * l0 - l1 * l1 + dd * dd) / (2 * dd), -l0, l0), h = Math.sqrt(Math.max(0, l0 * l0 - x * x)); _y.copy(way).addScaledVector(_z, -way.dot(_z)); if (_y.lengthSq() < 1e-7) _y.set(0, 1, 0); _y.normalize(); return out.copy(a).addScaledVector(_z, x).addScaledVector(_y, h); }

export class Body {
  constructor() {
    if (!shape) for (const _ of shapeSteps()); this.at = Array.from({ length: JOINTS }, () => new M4()); const list = this.at.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; }), inv = list.map((_, i) => (i >= J.soft(0) && i < J.hind(0, 0) ? new M4().makeTranslation(0, 0, -(i - J.soft(0)) * TAIL.step) : new M4()));
    const g = new THREE.BufferGeometry(); for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]); g.setIndex(shape.index);
    this.bones = list; this.skeleton = new THREE.Skeleton(list, inv); this.mesh = new THREE.SkinnedMesh(g, material()); this.mesh.bind(this.skeleton, new M4()); this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 62); /* a shin that has come off lies where it fell (Session 3965); a round that goes where the body goes (`set`) and that no leg leaves: without one it was drawn, and its shadow, from everywhere in the region (Session 3753) */ this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.name = 'coast:wreck:body'; this.root = new THREE.Group(); this.root.add(this.mesh); this.u = this.mesh.material.userData;
  }
  set() { for (let i = 0; i < this.at.length; i++) this.bones[i].matrixWorld.copy(this.at[i]); this.mesh.worldToLocal(this.mesh.boundingSphere.center.setFromMatrixPosition(this.at[0])); }
  dispose() { this.skeleton.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
export const tris = () => (shape ? shape.index.count / 3 : 0);
