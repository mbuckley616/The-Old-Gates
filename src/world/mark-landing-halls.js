/* The far shore's halls (Session 4032; world/mark-landing.js): where they live who break ships for firewood. Two long halls, a third house and a smithy, on benches cut into the two sides of the cove, each with a way to the road.
   The houses are the kit's (world/mark-kit.js); what stands about them came off ships: stems for doorposts, a fence of strakes, oars, anchors, and at the smithy the nails, which are worth more than the wood.
     Places are said by the line, `[s, w]`. No door here opens, so no lamp burns at one */
import { rng, smooth, lerp } from '../core/util.js';
import * as P from './mark-plan.js';
import { begin } from './mark-kit.js';
import { C, S } from './mark-landing-kit.js';
import { planks } from './mark-landing-prows.js';

/* the benches: from s0 to s1 and w0 to w1, level at y; and how far their edges run out */
const BENCH = [
  { s0: 390.5, s1: 412, w0: 125, w1: 138.5, y: 21.3, out: 5 },
  { s0: 438.5, s1: 456, w0: 120.5, w1: 132.5, y: 20.6, out: 4.5 },
  { s0: 440.5, s1: 459, w0: 141, w1: 162, y: 35.8, out: 4.5 },
  { s0: 384, s1: 402, w0: 143.5, w1: 159, y: 28.6, out: 4 },
];
/* and the ways from them to the road (or to one another): [s, w, y] */
export const WAYS = [
  [[409, 136, 21.3], [414.5, 142.5, 22], [421.5, 149, 21.9]],
  [[441, 130, 20.6], [436.5, 138, 21.6], [429, 147.5, 21.4]],
  [[443, 158, 35.8], [440, 167, 37.3], [434, 177, 38.6], [422, 187, 37.2], [413, 193, 37.2]],
  [[400, 151, 28.6], [407.5, 156, 28.6], [415.5, 163, 27.8]],
];
const near = (s, w, b) => Math.hypot(Math.max(b.s0 - s, 0, s - b.s1), Math.max(b.w0 - w, 0, w - b.w1));
export function shelf(x, z, h) {
  const [s, w] = P.off(x, z); if (s < 376 || s > 466 || w < 112 || w > 198) return h; let y = h;
  for (const L of WAYS) { let d = 1e9, at = 0; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((s - a[0]) * u + (w - a[1]) * v) / (u * u + v * v))), q = Math.hypot(s - a[0] - u * t, w - a[1] - v * t); if (q < d) { d = q; at = lerp(a[2], b[2], t); } } if (d < 5.5) y = lerp(y, at, smooth(5.5, 2, d)); }
  for (const b of BENCH) { const d = near(s, w, b); if (d < b.out) y = lerp(y, b.y, smooth(b.out, 0.3, d)); }
  return y;
}
const HOUSES = [
  { id: 'breakers', kind: 'hall', s: 399, w: 131.8, face: 'in', width: 8.6, depth: 14.5, crest: 1, wood: 0, paint: 1, snow: 0.9, lit: 0.8, smoke: true, bare: true },
  { id: 'nails', kind: 'smithy', s: 449, w: 126.3, face: 'out', width: 8, bare: true },
  { id: 'high', kind: 'hall', s: 449.5, w: 154.6, face: 'cliff', width: 8.2, depth: 13.5, crest: 0, wood: 3, paint: 3, snow: 1, lit: 0.7, smoke: true, bare: true },
  { id: 'oars', kind: 'house', s: 390.8, w: 151.5, face: 'in', width: 8, wood: 6, paint: 2, lit: 0.6, bare: true },
];
export const DOORS = {};   /* (for a check: where one stands at each) */
/* the houses: what `yield*` of it hands back is the kit's { fires, smokes, lamps, houses, lit }. `M` takes what is put out before them */
export function* halls(g, zone, M) {
  const D = begin(g, zone, { id: 'landing' }), R = rng('mark:halls'), K = {}; for (const h of HOUSES) { K[h.id] = D.house(h); DOORS[h.id] = K[h.id].door; }
  D.thing('logs', { s: 401, w: 138.6, y: 21.3, face: 'cliff' }); D.thing('hides', { s: 398.5, w: 158.8, face: 'cliff' }); D.thing('sledge', { s: 401, w: 144, face: 'water' }); D.thing('barrel', { s: 443.8, w: 161.6, face: 'cliff' }); yield;   /* (the kit's 'water' is the city's: from this shore it looks inland) */
  const front = (id) => { const H = K[id]; return M.at(H.door.x, H.door.y, H.door.z, H.yaw); };   /* x along the front, z out from the door */
  /* the stems of a big ship either side of the hall's door, bowed in over it */
  front('breakers'); for (const s of [-1, 1]) { const m = M.m.clone(); M.m.multiply(new THREE.Matrix4().makeTranslation(s * 2.9, 0, 0.5)); if (s > 0) M.m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); M.loft([[-0.5, -0.6, 0.17, 0.3], [-0.62, 1.2, 0.16, 0.29], [-0.45, 2.7, 0.15, 0.26], [0.05, 4.1, 0.13, 0.22], [0.75, 5.0, 0.1, 0.16], [1.2, 5.25, 0.05, 0.08]], (i) => M.ink(i === 2 ? 0x6b2c22 : C.log2, S.wood, 0.1)); M.m.copy(m); M.post(s * 3.4, 0.5, 0.34, -0.6, 3); }
  /* planks in heaps beside it, and an anchor */
  M.mid(409.4, 127, BENCH[0].y, Math.PI / 2); planks(M, R, 1.5, 0.75, 7); anchor(M, 408.6, 131.8 + 6.2, BENCH[0].y, 0.5);
  /* a fence of strakes along the edge of the bench, over the drop */
  fence(M, R, [[392, 124.7], [401, 124.4], [411.6, 124.7]], BENCH[0].y); fence(M, R, [[441, 141], [450, 140.7], [458.6, 141.2]], BENCH[2].y); fence(M, R, [[440, 120.4], [455.6, 120.4]], BENCH[1].y);
  /* the smithy's: nails by the tub, iron in a heap, anchors against the wall */
  const y = BENCH[1].y; for (const [s, w, r] of [[440.8, 122.6, 0.42], [441.9, 121.9, 0.36], [440.6, 123.8, 0.34]]) { M.mid(s, w, y); M.ink(C.log2, S.wood).drum(0, 0, 0, r * 0.85, r, 0.6, 10); M.ink(C.iron, 0).drum(0, 0.18, 0, r * 0.93, r * 0.95, 0.06, 10, false).drum(0, 0.44, 0, r * 0.99, r, 0.06, 10, false); M.ink(0x5a3a2a, 0, 0.2).drum(0, 0.56, 0, r * 0.9, r * 0.35, 0.16, 8); for (let i = 0; i < 7; i++) { const a = R() * 6.3, q = r * R() * 0.7; M.beam([Math.cos(a) * q, 0.6, Math.sin(a) * q], [Math.cos(a) * q + R.range(-0.08, 0.08), 0.79, Math.sin(a) * q], 0.035); } M.post(0, 0, r, 0, 0.7); }
  anchor(M, 440.4, 131.4, y, 1.2); M.mid(443.5, 132, y, 0.1); planks(M, R, 1.4, 0.5, 4);
  /* the high hall's: a sail, black and red, spread to dry on a mast laid over two trestles */
  M.mid(456.6, 145.6, BENCH[2].y, Math.PI / 2); M.ink(C.log2, S.wood); for (const x of [-2.6, 2.6]) { for (const z of [-0.7, 0.7]) M.beam([x, -0.3, z], [x, 2.15, z * -0.12], 0.13); M.post(x, 0, 0.2, -0.3, 2.1); } M.beam([-3.4, 2.15, 0], [3.4, 2.15, 0], 0.17);
  for (let i = 0; i < 8; i++) { const a = -2.4 + i * 0.6, b = a + 0.6; for (const s of [-1, 1]) { const d = (x) => 0.5 + 0.14 * Math.sin(x * 2.3 + s), q = (x, k) => [x, k ? d(x) : 2.25, s * (0.1 + (k ? 0.24 + 0.09 * Math.sin(x * 4.1) : 0))]; M.ink(i % 2 ? C.sail : C.red, S.cloth, 0.05).face([q(a, 0), q(b, 0), q(b, 1), q(a, 1)], [0, 0.2, s]); } } M.hard(0, 1.1, 0, 2.5, 1.1, 0.35);
  /* oars, stood against the third house's wall by the door */
  front('oars'); { const e = 2.9; for (let i = 0; i < 7; i++) { const x = -e + i * 0.2, z = 0.35 + R() * 0.12; M.ink(R.pick([C.plank, C.plank2, C.grey]), S.wood, 0.1).beam([x, 0, z], [x + R.range(-0.05, 0.05), 3.3 + R() * 0.3, -0.55], 0.065).box(x, 0.45, z - 0.04, 0.085, 0.5, 0.02); } }
  yield; return yield* D.done();
}
/* an anchor of iron with its stock of wood, leaning */
function anchor(M, s, w, y, a) {
  M.mid(s, w, y, a); M.ink(C.iron, 0, 0.1).beam([0, 0.12, 0.25], [0, 2.05, -0.35], 0.1); for (const k of [-1, 1]) { let was = [0, 0.12, 0.25]; for (const [x, h] of [[0.35, 0.16], [0.66, 0.36], [0.84, 0.68]]) { const q = [k * x, h, 0.25 - h * 0.28]; M.beam(was, q, 0.1); was = q; } M.beam(was, [k * 0.62, 0.72, was[2]], 0.05, 0.2); } M.ink(C.log2, S.wood).beam([-0.15, 1.8, -1], [0.15, 1.8, 0.45], 0.15); M.ink(C.rope, 0).drum(0.55, 0, -0.55, 0.36, 0.34, 0.24, 9); M.hard(0, 0.9, -0.05, 0.7, 0.9, 0.4);
}
/* old strakes, nailed end to end along posts: no two of one height */
function fence(M, R, L, y) {
  for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.1)); M.mid(a[0], a[1], y, Math.atan2(b[1] - a[1], b[0] - a[0]));
    for (let k = 0; k <= n; k++) M.ink(C.log2, S.wood).beam([k * l / n, -0.8, 0], [k * l / n, 1.02 + R() * 0.15, 0], 0.12); for (const h of [0.38, 0.82]) for (let k = 0; k < n; k++) M.ink(R.pick([C.plank2, C.log2, 0x4f4336, 0x5c2a24]), S.wood, 0.1).beam([k * l / n - 0.1, h + R.range(-0.06, 0.06), 0.09 + (k & 1) * 0.03], [(k + 1) * l / n + 0.1, h + R.range(-0.06, 0.06), 0.09 + (k & 1) * 0.03], 0.05, 0.24); M.hard(l / 2, 0.5, 0.05, l / 2, 0.6, 0.12); }
}
