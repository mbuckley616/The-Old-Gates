/* The hollow tower (Session 3728; docs/regions/gilded-coast.md, places for the powers, 10): a round watchtower of the old
   kings, forty-two metres of it under a roof that still keeps the rain out, standing alone at the head of the oak wood.
   Its stair wound up the inside of the wall, and has fallen: a first turn of it is left inside the door, going up to
   nothing, and the holes its treads were set in go on round and up. Four floors are left over the first, each with a side
   fallen away, and never the same side twice running: a leap goes up through one hole, comes down beside it on the floor
   it was in, and meets the next floor's boards if it was too great. Or it goes the whole way up outside, onto the beam, and in by the hoist's door, which stands open under a small
   roof of its own (Session 3795; it was barred from within: his note, 27 Dec 2026). Each floor is somewhere: a hearth with its bed and
   table; a window seat that looks to the capital; a last piece of stair up to a window that looks at the falls; and at the
   top, under the roof, the winding wheel, a door over nothing and a beam out of it. Through the middle of every floor its
   boards have rotted from its joists, so that from the ground one sees up between them to the light under the roof.
   One with no leap has the stair's foot, a chest on its last sound tread, and the sight of all of that.
   What holds a body is laid from the same numbers as what is drawn. Every size and colour is a first guess */
import { Mesher, SURF } from './kit.js';
import { shelter } from './shelter.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { TOWER as P, holeAt, towerAt } from './coast-oakwood-plan.js';
import { rng, lerp, sat, hash2, fbm, angDelta } from '../core/util.js';

const TAU = Math.PI * 2, N = P.seg, dA = TAU / N, Y = P.y, A0 = P.a0 - dA / 2;   /* piece 0 is the door's */
const STONE = [0xb0a588, 0xa89d82, 0xb8ad92, 0xa0967c, 0xb3a68a], DARK = [0xc9bfa4, 0xc2b79a, 0xd2c8ae], LIME = [0xf4e9cf], TIMBER = [0x6e5536, 0x644c30, 0x785e3e], OLD = [0x54422e, 0x4a3a28], TILE = [0x8a4f36, 0x945a3e, 0x7d4732, 0x9a6448];
export const outer = (y) => lerp(P.ro[0], P.ro[1], sat(y / P.top)), inner = (y) => outer(y) - lerp(P.th[0], P.th[1], sat(y / P.top));
const W = (a, r, y) => { const [x, z] = towerAt(a, r); return [x, Y + y, z]; };
const piece = (b) => ((Math.round((b - P.a0) / dA) % N) + N) % N;

/* ---------------- what is open in the wall ----------------
   [bearing, pieces wide, from, to, mullion]. The last is the door over nothing */
export const LOOK = { road: 0.72, city: -0.86, falls: -1.79 };   /* where the three great windows look, as bearings: the wood's crowns, the capital, the falls */
const OPEN = [
  { b: P.a0, w: 2, y0: P.F[0], y1: P.F[0] + 3.1 },
  { b: LOOK.road, w: 3, y0: P.F[1] + 0.8, y1: P.F[1] + 4, bar: true }, { b: LOOK.road + 2.3, w: 1, y0: P.F[1] + 1.2, y1: P.F[1] + 2.7, bar: true },
  { b: LOOK.city, w: 4, y0: P.F[2] + 0.7, y1: P.F[2] + 4.9, bar: true }, { b: LOOK.city + 2.7, w: 1, y0: P.F[2] + 1.2, y1: P.F[2] + 2.8, bar: true },
  { b: LOOK.falls, w: 3, y0: P.F[3] + 2.9, y1: P.F[3] + 6.2, bar: true }, { b: LOOK.falls + 2.9, w: 1, y0: P.F[3] + 1.2, y1: P.F[3] + 2.8, bar: true },
  { b: 0.9, w: 1, y0: 5.2, y1: 7.2, bar: true }, { b: 3.4, w: 1, y0: 4.6, y1: 6.6, bar: true }, { b: 2.2, w: 1, y0: 15, y1: 17, bar: true }, { b: 0.1, w: 1, y0: 25.4, y1: 27.4, bar: true }, { b: 3.9, w: 1, y0: 26.2, y1: 28, bar: true }, { b: 2.4, w: 1, y0: 35.6, y1: 37.6, bar: true },
  { b: P.a0, w: 3, y0: P.F[4], y1: P.top, door: true, hoist: true },
  ...[1.1, 2.1, 3.1, 4.1, 5.1].map((d) => ({ b: P.a0 + d, w: 1, y0: P.F[4] + 0.7, y1: P.F[4] + 1.7, bar: true })),
];
const first = (o) => piece(o.b) - Math.floor((o.w - 1) / 2);
const cutsAt = (j) => OPEN.filter((o) => (((j - first(o)) % N) + N) % N < o.w).map((o) => [o.y0, o.y1]);
const midOf = (o) => { const p = first(o); return A0 + (p + o.w / 2) * dA; };
const spans = (lo, hi, cuts) => { let out = [[lo, hi]]; for (const [a, b] of cuts) { const nx = []; for (const [s, e] of out) { if (b <= s || a >= e) { nx.push([s, e]); continue; } if (a > s) nx.push([s, a]); if (b < e) nx.push([b, e]); } out = nx; } return out.filter(([s, e]) => e - s > 0.02); };

/* ---------------- the floors ----------------
   `whole(k, x, z)`: is there floor k at a place (from the tower's middle)? A side of it is gone, its edge ragged by the board */
const BOARD = 0.42;
export function whole(k, x, z) {
  const r = Math.hypot(x, z); if (r > inner(P.F[k]) + 0.15) return false; if (r < P.eye) return true;
  const a = Math.abs(angDelta(Math.atan2(z, x), holeAt(k))), n = hash2(Math.round((x * Math.cos(holeAt(k)) + z * Math.sin(holeAt(k))) / BOARD) + 40, k, 372) - 0.5; return a > P.hole + n * 0.24 + Math.max(0, 2.6 - r) * 0.12;
}

function drawFloor(M, R, k) {
  const y = P.F[k], ri = inner(y) + 0.1, h = holeAt(k), c = Math.cos(h), s = Math.sin(h), at = (u, v) => [u * c - v * s, u * s + v * c];   /* u toward the hole, v along the boards */
  const run = (u, step, f, each) => { let from = null; for (let v = -ri; v <= ri + step; v += step) { const [x, z] = at(u, v), on = Math.abs(v) <= ri && f(x, z); if (on && from === null) from = v; else if (!on && from !== null) { each(from, v - step / 2); from = null; } } };
  M.at(P.x, Y + y, P.z, -h);
  for (let i = -Math.ceil(ri / BOARD); i <= ri / BOARD; i++) { const u = i * BOARD, eye = Math.abs(u) < P.eye; run(u, 0.14, (x, z) => whole(k, x, z), (a, b) => {
    /* over the middle the boards are gone from the joists but for one here and there */
    const parts = eye && hash2(i, k, 5) > 0.18 ? [[a, Math.min(b, -P.eye - R() * 0.9)], [Math.max(a, P.eye + R() * 0.9), b]] : [[a, b]];
    for (const [p, q] of parts) if (q - p > 0.1) M.ink(R.pick(TIMBER), SURF.wood, 0.14).box(u, -0.05, (p + q) / 2, BOARD / 2 - 0.015, 0.05, (q - p) / 2, 0, 0.9); }); }
  for (let v = -Math.floor(ri / 1.05) * 1.05; v <= ri; v += 1.05) { const e = Math.sqrt(Math.max(0, ri * ri - v * v)); let end = -e; for (let u = -e; u <= e; u += 0.15) { const [x, z] = at(u, v); if (whole(k, x, z)) end = u; } end = Math.min(e, end + (end > e - 0.3 ? 0.4 : R() * 1.3)); if (end + e > 0.4) M.ink(R.pick(OLD), SURF.wood, 0.1).box((end - e) / 2, -0.27, v, (end + e) / 2, 0.16, 0.1, 0, 0.8); }
  for (const u of [-3.1, 1.9]) { const e = Math.sqrt(ri * ri - u * u); if (u < 0 || k === 4) M.ink(OLD[0], SURF.wood, 0.08).box(u, -0.62, 0, 0.17, 0.2, e, 0, 0.75); }
}

/* what is left of the limewash: one skin a finger proud of the stone, its edge wandering, gone at the foot of each storey, and
   stained down from every window where the rain has come in */
function* limewash(M) {
  const n = 96, dy = 0.45, m = Math.ceil((P.top - 0.4) / dy), da = TAU / n;
  const f = (a, y) => {
    const c = Math.cos(a), s = Math.sin(a), k = P.F.findIndex((v, i) => y >= v && y < (P.F[i + 1] || 99)), up = y - P.F[Math.max(0, k)];
    let v = 0.17 + fbm(c * 1.5 + 7, y * 0.17 + s * 1.5, 3, 373) + 0.3 * fbm(c * 6 + 3, y * 0.9 + s * 6, 3, 374) - 0.3 * sat(1 - up / 1.6);
    for (const o of OPEN) { const e = Math.max(Math.abs(angDelta(a, midOf(o))) - o.w * dA / 2, 0) * 6, h = Math.max(o.y0 - y, y - o.y1, 0), d = Math.hypot(e, h); if (d < 0.9) v -= (0.9 - d) * 1.1; } v += 0.8 * sat(1.6 - Math.hypot((angDelta(a, midOf(OPEN[3])) - 0.71) * 6, y - P.F[2] - 1.7)); return v; };
  const stain = (a, y) => { let k = 1; for (const o of OPEN) { const e = Math.abs(angDelta(a, midOf(o))) - o.w * dA / 2, d = o.y0 - y; if (e < 0.05 && d > 0 && d < 7) k = Math.min(k, 1 - 0.72 * (1 - d / 7) * sat(0.35 + 1.4 * fbm(a * 22, y * 0.12, 2, 375))); } return k * (0.9 + 0.12 * fbm(Math.cos(a) * 3, y * 0.4 + Math.sin(a) * 3, 2, 376)); };
  const V = []; for (let j = 0; j <= m; j++) for (let i = (j % 12 || (yield), 0); i < n; i++) V.push(f(i * da, 0.25 + j * dy)); const at = (i, j) => V[j * n + (i % n)];
  M.at(0, 0, 0, 0).ink(LIME[0], SURF.plaster, 0);
  for (let j = 0; j < m; j++) for (let i = (j % 12 || (yield), 0); i < n; i++) {
    const C = [[i + 1, j], [i + 1, j + 1], [i, j + 1], [i, j]], v = C.map(([a, b]) => at(a, b)), poly = [];
    for (let q = 0; q < 4; q++) { const w = (q + 1) % 4, A = C[q], B = C[w]; if (v[q] > 0) poly.push(A); if (v[q] > 0 !== v[w] > 0) { const t = v[q] / (v[q] - v[w]); poly.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t)]); } }
    if (poly.length < 3) continue; const p = poly.map(([a, b]) => { const y = 0.25 + b * dy; return [W(a * da, inner(y) * Math.cos(Math.PI / N) - 0.012, y), stain(a * da, y)]; });
    for (let q = 1; q + 1 < p.length; q++) M.tri(p[0][0], p[q][0], p[q + 1][0], p[0][1], p[q][1], p[q + 1][1]);
  }
}

export function* buildTower(g, zone, out) {
  const M = new Mesher(3728), R = rng('coast:oakwood:tower'), I = () => M.at(0, 0, 0, 0);
  const wallSpans = Array.from({ length: N }, (_, j) => spans(-2, P.top, cutsAt(j)));
  /* ---- the wall: courses, each its own shade, outside and in; ledges round it at two floors */
  const face = (a, b, y0, y1, out1) => { for (let y = y0; y < y1 - 1e-3;) { const t = Math.min(y1, Math.floor(y / 0.62 + 1.001) * 0.62), r = out1 ? outer : inner; M.ink(R.pick(out1 ? STONE : DARK), SURF.stone, 0.1);
    const p = W(a, r(y), y), q = W(b, r(y), y), u = W(b, r(t), t), v = W(a, r(t), t), k = out1 ? 1 : 0.86; if (out1) M.quad(p, v, u, q, k, k, k, k); else M.quad(q, u, v, p, k, k, k, k); y = t; } };
  const cap = (a, b, y, up) => { M.ink(R.pick(STONE), SURF.stone, 0.08); const p = W(a, inner(y), y), q = W(b, inner(y), y), u = W(b, outer(y), y), v = W(a, outer(y), y); if (up) M.quad(p, q, u, v); else M.quad(p, v, u, q, 0.6, 0.6, 0.6, 0.6); };
  const jamb = (a, y0, y1, f) => { M.ink(R.pick(STONE), SURF.stone, 0.08); const p = W(a, inner(y0), y0), q = W(a, outer(y0), y0), u = W(a, outer(y1), y1), v = W(a, inner(y1), y1); if (f > 0) M.quad(p, q, u, v, 0.85, 0.85, 0.85, 0.85); else M.quad(p, v, u, q, 0.85, 0.85, 0.85, 0.85); };
  const hoist = (j) => { const q = ((j + 1) % N + N) % N; return q < 3; };   /* the three pieces the top door is in */
  I();
  for (let j = 0; j < N; j++) {
    const a = A0 + j * dA, b = a + dA, here = wallSpans[j], there = wallSpans[(j + 1) % N], am = a + dA / 2;
    for (const [y0, y1] of here) {
      face(a, b, y0, y1, true); face(a, b, y0, y1, false); if (y1 < P.top) { cap(a, b, y1, true); const rm = (outer(y1) + inner(y1)) / 2, [x, z] = towerAt(am, rm); zone.floor(x, z, Math.sin(dA / 2) * outer(y1), (outer(y1) - inner(y1)) / 2, -am + Math.PI / 2, Y + y1); } if (y0 > -1.9) cap(a, b, y0, false);
      for (let y = y0; y < y1 - 1e-3; y += 6) { const t = Math.min(y1, y + 6), ym = (y + t) / 2, [x, z] = towerAt(am, (outer(ym) + inner(ym)) / 2); zone.box(x, z, Math.sin(dA / 2) * outer(ym) + 0.03, (outer(ym) - inner(ym)) / 2, -am + Math.PI / 2, Y + y, Y + t); }
    }
    for (const [s, e] of here) for (const [p, q] of spans(s, e, there)) jamb(b, p, q, 1);
    for (const [s, e] of there) for (const [p, q] of spans(s, e, here)) jamb(b, p, q, -1);
    /* the footing, two string courses and the corbels the roof sits on */
    for (const [y, h, o] of [[-1.2, 2, 0.35], [P.F[1] - 0.3, 0.34, 0.16], [P.F[3] - 0.3, 0.34, 0.16], [P.top - 0.5, 0.5, 0.34]]) { if ((y < 0 && cutsAt(j).some((c) => c[0] < 1)) || (y > P.F[4] && hoist(j))) continue; const top = y + h, r0 = outer(y) + o, r1 = outer(top) + (y < 0 ? 0.05 : o); M.ink(0xbdb296, SURF.stone, 0.06); M.quad(W(a, r0, y), W(a, r1, top), W(b, r1, top), W(b, r0, y), 0.95, 1, 1, 0.95); if (y > 0) { M.quad(W(a, outer(y), y), W(a, r0, y), W(b, r0, y), W(b, outer(y), y), 0.6, 0.6, 0.6, 0.6); M.quad(W(a, r1, top), W(a, outer(top) - 0.05, top), W(b, outer(top) - 0.05, top), W(b, r1, top)); } }
    if (j % 2 && !hoist(j)) { const [x, , z] = W(am, outer(P.top - 1) + 0.2, 0); M.ink(0xa89d82, SURF.block, 0.08).at(x, Y + P.top - 0.85, z, -am).box(0, 0, 0, 0.32, 0.36, 0.16); I(); }
  }
  /* ---- windows: dressed heads and sills, and a stone bar up the middle; solid, so nobody comes in by them */
  for (const o of OPEN) { if (o.hoist) continue; const a = midOf(o), half = Math.sin(o.w * dA / 2), r = outer((o.y0 + o.y1) / 2), [x, , z] = W(a, r + 0.02, 0), yaw = -a + Math.PI / 2;
    M.at(x, Y + o.y1, z, yaw).ink(0xc4b99c, SURF.block, 0.05).box(0, 0.2, 0, half * r + 0.3, 0.2, 0.14); if (!o.door) M.at(x, Y + o.y0, z, yaw).box(0, -0.1, 0, half * r + 0.22, 0.1, 0.2); for (const s of [-1, 1]) M.at(x, Y + (o.y0 + o.y1) / 2, z, yaw).box(s * (half * r + 0.1), 0, 0, 0.14, (o.y1 - o.y0) / 2, 0.12);
    if (o.bar) { const q = inner(o.y0) + 0.45, w = 2 * half * q, n = Math.ceil(w / 0.62), [bx, , bz] = W(a, q, 0), X = (u) => [bx + Math.cos(yaw) * u, bz - Math.sin(yaw) * u], tall = (o.y1 - o.y0) / 2;   /* iron bars, and stone posts and a cross-piece in a great one */
      for (let i = 1; i < n; i++) { const [ux, uz] = X((i / n - 0.5) * w); M.at(ux, Y + o.y0, uz, yaw).ink(0x3d3a35, SURF.plain, 0.05).box(0, tall, 0, 0.022, tall, 0.022); zone.circle(ux, uz, 0.06, Y + o.y0, Y + o.y1); }
      if (o.w > 1) { for (const u of o.w === 4 ? [0] : [-w / 6, w / 6]) { const [ux, uz] = X(u); M.at(ux, Y + o.y0, uz, yaw).ink(0xc4b99c, SURF.block, 0.05).box(0, tall, 0, 0.1, tall, 0.14); zone.circle(ux, uz, 0.13, Y + o.y0, Y + o.y1); } const [ux, uz] = X(0); M.at(ux, Y + lerp(o.y0, o.y1, 0.68), uz, yaw).box(0, 0, 0, w / 2, 0.09, 0.13); } }
  }
  limewash(M);
  /* ---- the ground inside, and the floors */
  M.at(P.x, Y, P.z, 0).ink(0x8d836c, SURF.slab, 0.08).drum(0, -0.6, 0, inner(0) + 0.2, inner(0) + 0.2, 0.6 + P.F[0], 24); { const [x, z] = towerAt(P.a0, (inner(0) + outer(0)) / 2 + 0.2); M.at(x, Y + P.F[0] - 0.3, z, -P.a0).box(0, 0, 0, 1.05, 0.3, 1.6); zone.floor(x, z, 1.05, 1.6, -P.a0, Y + P.F[0]); }
  zone.floor(P.x, P.z, inner(0), inner(0), 0, (x, z) => (Math.hypot(x, z) < inner(0) + 0.2 ? Y + P.F[0] : -1e9));
  for (let k = 1; k <= 4; k++) { drawFloor(M, R, k); const y = Y + P.F[k], e = inner(P.F[k]); zone.floor(P.x, P.z, e + 0.1, e + 0.1, 0, (x, z) => (whole(k, x, z) ? y : -1e9)); }
  furnish(M, R, zone, out);
  /* ---- the roof: tiles in bands over rafters one sees from the top floor */
  const rr = P.ro[1] + 0.75; I();
  for (let b = 0; b < 12; b++) for (let j = 0; j < N; j++) { const t0 = b / 12, t1 = (b + 1) / 12, a = A0 + j * dA, q = (an, t, lift) => W(an, rr * (1 - t), P.top - 0.35 + P.cone * t + 0.12 * Math.sin(t * Math.PI) * -4 + lift); if ((b === 6 && (j === 9 || j === 10)) || (b < 3 && hoist(j))) continue;   /* two tiles' breadth gone, where the light falls in */
    M.ink(TILE[(j * 7 + b * 3) % 4], SURF.thatch, 0.14).quad(q(a + dA, t0, 0.1 / 3), q(a, t0, 0.1 / 3), q(a, t1, 0), q(a + dA, t1, 0), 0.86, 0.86, 1, 1); if (b < 11) M.ink(0x8d7350, SURF.wood, 0.1).quad(q(a, t0, -0.07), q(a + dA, t0, -0.07), q(a + dA, t1, -0.07), q(a, t1, -0.07), 0.6, 0.6, 0.6, 0.6); }
  for (let j = 0; j < 16; j++) { const a = A0 + j * TAU / 16, cut = Math.abs(angDelta(a, P.a0)) < 0.32, p = cut ? W(a, 5.3, P.top + 1.9) : W(a, P.ro[1] - 0.5, P.top - 0.1), q = W(a, 0.25, P.top + P.cone - 1.4), l = Math.hypot(q[0] - p[0], q[2] - p[2]); M.ink(OLD[j % 2], SURF.wood, 0.1); const s = [-Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08], lo = (v, d) => [v[0] + s[0], v[1] - d, v[2] + s[2]], hi = (v, d) => [v[0] - s[0], v[1] - d, v[2] - s[2]]; M.quad(lo(p, 0.3), hi(p, 0.3), hi(q, 0.3), lo(q, 0.3), 0.7, 0.7, 0.7, 0.7); M.quad(lo(p, 0), lo(p, 0.3), lo(q, 0.3), lo(q, 0)); M.quad(hi(p, 0.3), hi(p, 0), hi(q, 0), hi(q, 0.3)); }
  M.at(P.x, Y + P.top + P.cone - 0.8, P.z, 0).ink(0x5d6a60, SURF.plain, 0.05).drum(0, 0, 0, 0.42, 0.1, 1.3, 8).drum(0, 1.3, 0, 0.16, 0.16, 0.2, 8).box(0, 2.3, 0, 0.03, 0.9, 0.03).box(0.35, 2.8, 0, 0.45, 0.2, 0.02);
  zone.floor(P.x, P.z, rr, rr, 0, (x, z) => { const r = Math.hypot(x, z), u = x * Math.cos(P.a0) + z * Math.sin(P.a0), v = z * Math.cos(P.a0) - x * Math.sin(P.a0); return r > rr || (u > LUC.u0 + 0.6 && Math.abs(v) < LUC.v) ? -1e9 : Y + P.top - 0.35 + P.cone * (1 - r / rr); });
  lucam(M, R, zone);
  shelter({ id: 'coast:oakwood:tower', zone: 'coast', kind: 'stone', x: P.x, z: P.z, yaw: 0, hx: 5.4, hz: 5.4, top: Y + P.top, rise: P.cone });

  const near = M.mesh('coast:oakwood:tower'), F = new Mesher(3729); F.at(P.x, Y, P.z, 0).ink(0xada283, 0, 0.05).drum(0, -2, 0, P.ro[0] + 0.1, P.ro[1], P.top + 2, 14, false).ink(0x8b523a, 0, 0.06).drum(0, P.top - 0.35, 0, rr, 0, P.cone, 14, false);
  F.at(0, 0, 0, 0).ink(0x2c2822, 0); for (const o of OPEN) if (o.w > 1) { const a = midOf(o), h = o.w * dA / 2, q = (s, y) => W(a + s * h, outer(y) + 0.12, y); F.quad(q(1, o.y0), q(-1, o.y0), q(-1, o.y1), q(1, o.y1)); }
  nearFar(g, 'coast:oakwood:tower', [P.x, Y + 20, P.z], near, F.mesh('coast:oakwood:tower:far'), 190);
}

/* ---------------- the hoist's own roof, over the top door ----------------
   a small gable that stands out of the great one over the beam, open to the front, so that the way in at the head of a leap is
   three metres high and is seen from the wood. In metres out along the door's bearing (u), across it (v), over the wall's top */
const LUC = { u0: 4.9, u1: 8.5, v: 1.9, eave: 0.62, ridge: 2.45, out: 0.4 };
function lucam(M, R, zone) {
  const L = LUC, a = P.a0, len = L.u1 - L.u0, mid = (L.u0 + L.u1) / 2, [mx, mz] = towerAt(a, mid), top = Y + P.top, side = (v) => towerAt(a + Math.atan2(v, 6.4), Math.hypot(v, 6.4));
  M.at(P.x, top, P.z, -a);
  /* the sides: boards up from the wall to the eaves */
  for (const s of [-1, 1]) { for (let u = 5.35; u < 7.05; u += 0.26) M.ink(R.pick(TIMBER), SURF.wood, 0.12).box(u, L.eave / 2 - 0.1, s * (L.v + 0.04), 0.125, L.eave / 2 + 0.25, 0.035); const [x, z] = side(s * (L.v + 0.04)); zone.box(x, z, 0.95, 0.06, -a, top, top + L.eave); }
  /* the frame in front: posts on the wall's head, a tie, two struts and the boards of the gable */
  M.ink(OLD[0], SURF.wood, 0.08); for (const s of [-1, 1]) { M.box(6.92, (L.eave - 2) / 2, s * (L.v - 0.02), 0.13, (L.eave + 2) / 2, 0.13); const [x, z] = towerAt(a + Math.atan2(s * (L.v - 0.02), 6.92), Math.hypot(L.v, 6.92)); zone.box(x, z, 0.13, 0.13, -a, top - 2, top + L.eave); M.quad([6.92, L.eave - 0.75, s * (L.v - 0.12)], [6.92, L.eave + 0.1, s * (L.v - 0.95)], [6.92, L.eave + 0.28, s * (L.v - 0.85)], [6.92, L.eave - 0.5, s * (L.v - 0.12)]).quad([6.92, L.eave - 0.5, s * (L.v - 0.12)], [6.92, L.eave + 0.28, s * (L.v - 0.85)], [6.92, L.eave + 0.1, s * (L.v - 0.95)], [6.92, L.eave - 0.75, s * (L.v - 0.12)]); }
  M.box(6.92, L.eave + 0.24, 0, 0.12, 0.13, L.v + 0.1); for (let v = -L.v + 0.15; v <= L.v - 0.1; v += 0.3) { const h = (L.ridge - L.eave - 0.45) * (1 - Math.abs(v) / L.v); if (h > 0.12) M.ink(R.pick(TIMBER), SURF.wood, 0.12).box(6.92, L.eave + 0.37 + h / 2, v, 0.03, h / 2, 0.14); }
  M.ink(OLD[1], SURF.wood, 0.08).box(mid + 0.1, L.ridge - 0.2, 0, len / 2, 0.12, 0.09);   /* the ridge, whose end stands out for the block */
  /* its two slopes of tiles, seen from above and from under */
  const slope = L.ridge - L.eave, e = L.v + L.out, y = (v) => L.ridge - slope * v / L.v;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const v0 = e * i / 4, v1 = e * (i + 1) / 4, q = (u, v, d) => [u, y(v) + d, s * v]; for (let k = 0; k < 4; k++) { const u0 = L.u0 + len * k / 4, u1 = L.u0 + len * (k + 1) / 4, A = [q(u0, v1, 0.05), q(u1, v1, 0.05), q(u1, v0, 0), q(u0, v0, 0)], B = [q(u0, v0, -0.07), q(u1, v0, -0.07), q(u1, v1, -0.02), q(u0, v1, -0.02)]; if (s < 0) { A.reverse(); B.reverse(); } M.ink(TILE[(i * 3 + k + (s > 0 ? 1 : 0)) % 4], SURF.thatch, 0.14).quad(...A); M.ink(0x8d7350, SURF.wood, 0.1).quad(...B, 0.7, 0.7, 0.7, 0.7); } }
  for (const s of [-1, 1]) { const f = [L.u1, L.ridge + 0.06, 0], b = [L.u1, y(e) + 0.08, s * e], dn = (p) => [p[0], p[1] - 0.2, p[2]]; M.ink(OLD[0], SURF.wood, 0.06).quad(f, b, dn(b), dn(f)).quad(dn(f), dn(b), b, f); }
  zone.floor(mx, mz, len / 2, e, -a, (u, v) => top + y(Math.abs(v)));
  M.at(0, 0, 0, 0);
}

/* ---------------- what is on the floors ---------------- */
export const STAIR = { from: P.a0 + 0.62, step: 0.125, rise: 0.21, n: 14, d: 1.5 };
export const BEAM = { r0: inner(40) - 0.2, r1: 11.4, half: 0.85 };
function furnish(M, R, zone, out) {
  const at = (a, r, y, yaw = -a) => { const [x, z] = towerAt(a, r); M.at(x, Y + y, z, yaw); return [x, z]; }, box = (a, r, hx, hz, y0, y1, turn = 0) => { const [x, z] = towerAt(a, r); zone.box(x, z, hx, hz, -a + turn, Y + y0, Y + y1); };
  /* treads of the old stair out of the wall: [first bearing, height of the first, how many]; the last `land` ones level and broad */
  const stair = (a0, y0, n, land = 0) => { for (let i = 0; i < n; i++) { const up = Math.min(i, n - land), a = a0 + i * STAIR.step, y = y0 + (up + 1) * STAIR.rise, ri = inner(y), r0 = ri - STAIR.d, h = STAIR.step / 2 + 0.012, q = (s, r, d) => W(a + s * h, r, y - d); M.at(0, 0, 0, 0); M.ink(R.pick(STONE), SURF.block, 0.1);
    M.quad(q(-1, r0, 0), q(1, r0, 0), q(1, ri + 0.1, 0), q(-1, ri + 0.1, 0)); M.quad(q(1, r0, 0.34), q(1, r0, 0), q(-1, r0, 0), q(-1, r0, 0.34), 0.8, 0.95, 0.95, 0.8); M.quad(q(-1, r0, 0.34), q(-1, ri + 0.1, 0.34), q(1, ri + 0.1, 0.34), q(1, r0, 0.34), 0.6, 0.6, 0.6, 0.6); M.quad(q(-1, r0, 0.34), q(-1, r0, 0), q(-1, ri, 0), q(-1, ri, 0.34), 0.8, 0.8, 0.8, 0.8); M.quad(q(1, ri, 0.34), q(1, ri, 0), q(1, r0, 0), q(1, r0, 0.34), 0.8, 0.8, 0.8, 0.8);
    const rm = (r0 + ri) / 2, [x, z] = towerAt(a, rm); zone.floor(x, z, STAIR.d / 2 + 0.05, Math.tan(h) * ri + 0.04, -a, Y + y); } return a0 + (n - 1) * STAIR.step; };
  const lastA = stair(STAIR.from, P.F[0], STAIR.n + 5, 5);
  /* under it the wall that carried it, as far as it still stands */
  for (let i = 0; i < STAIR.n + 3; i++) { const a = STAIR.from + i * STAIR.step, y = P.F[0] + (Math.min(i, STAIR.n) + 1) * STAIR.rise - 0.34; if (y < 0.4) continue; const r = inner(y) - STAIR.d + 0.12, [x, z] = at(a, r, (P.F[0] + y) / 2); M.ink(R.pick(DARK), SURF.stone, 0.1).box(0, 0, 0, 0.16, (y - P.F[0]) / 2, Math.tan(STAIR.step / 2) * r + 0.02); zone.box(x, z, 0.16, 0.36, -a, Y, Y + y - 0.02); }
  /* and where its treads were set, going on round and up: from the ground one reads by them what the tower was */
  for (let a = lastA + STAIR.step, y = P.F[0] + STAIR.rise * (STAIR.n + 2); y < P.F[4] - 1; a += STAIR.step * 1.9, y += STAIR.rise * 1.9) { if (cutsAt(((Math.floor((a - A0) / dA) % N) + N) % N).some((c) => y > c[0] - 0.4 && y < c[1] + 0.4) || P.F.some((f) => Math.abs(f - y) < 0.7)) continue; at(a, inner(y) + 0.005, y); if (R() < 0.3) M.ink(R.pick(STONE), SURF.block, 0.1).box(-0.16, 0, 0, 0.26, 0.13, 0.3); else M.ink(0x2e2a22, SURF.plain, 0.1).box(0, 0, 0, 0.02, 0.15, 0.3); }
  out.chests.push({ id: 'coast:oakwood:stair', zone: 'coast', x: towerAt(lastA - 0.12, inner(3) - 0.62)[0], z: towerAt(lastA - 0.12, inner(3) - 0.62)[1], yaw: -(lastA - 0.12) + Math.PI + Math.PI / 2 * -1 + Math.PI, up: P.F[0] + STAIR.rise * (STAIR.n + 1), base: Y, reach: 1 });
  /* the ground: what fell. The heap lies under the first floor's hole, and takes no one anywhere */
  { const h = holeAt(1); for (let i = 0; i < 46; i++) { const a = h + R.range(-1, 1) * 0.75, r = 1.2 + Math.sqrt(R()) * 4.6, s = R.range(0.14, 0.52) * (r > 3 ? 1 : 0.7), [x, z] = at(a, r, P.F[0] + s * 0.45, R.range(0, 6.3)); M.ink(R.pick(STONE), SURF.block, 0.14).box(0, 0, 0, s * R.range(0.7, 1.3), s * 0.62, s * 0.8); if (s > 0.36) zone.circle(x, z, s * 0.8, Y, Y + P.F[0] + s); }
    for (let i = 0; i < 7; i++) { at(h + R.range(-0.7, 0.7), R.range(1.8, 4.6), P.F[0] + 0.35 + i * 0.1, R.range(0, 6.3)); M.ink(R.pick(OLD), SURF.wood, 0.12).box(0, 0, 0, R.range(1, 2), 0.1, 0.13, 0); } }
  /* ---- the first floor: its hearth, a table, a bed */
  { const y = P.F[1], a = P.a0 + Math.PI / 2 + 0.25, r = inner(y); at(a, r - 0.45, y); M.ink(0xb9ae91, SURF.block, 0.07); for (const s of [-1, 1]) M.box(0, 0.85, s * 1.25, 0.5, 0.85, 0.26); M.box(-0.06, 1.86, 0, 0.62, 0.17, 1.72); M.ink(DARK[1], SURF.stone, 0.08); { const q = (f, x, z) => [x, f, z]; for (const s of [-1, 1]) M.quad(...(s > 0 ? [q(2.03, -0.55, 1.5), q(2.03, 0.55, 1.5), q(4.6, 0.55, 0.6), q(4.6, 0.1, 0.6)] : [q(2.03, 0.55, -1.5), q(2.03, -0.55, -1.5), q(4.6, 0.1, -0.6), q(4.6, 0.55, -0.6)])); M.quad(q(2.03, -0.55, -1.5), q(2.03, -0.55, 1.5), q(4.6, 0.1, 0.6), q(4.6, 0.1, -0.6)); }
    M.ink(0x1d1915, SURF.plain, 0.1).box(0.36, 0.85, 0, 0.05, 0.85, 1).box(-0.1, 0.05, 0, 0.55, 0.05, 1.2); M.ink(0x3a322a, SURF.wood, 0.2); for (let i = 0; i < 4; i++) M.box(0.05, 0.16 + i * 0.05, -0.4 + i * 0.24, 0.3, 0.06, 0.07, 0.5 * i); box(a, r - 0.45, 0.6, 1.6, y, y + 4.4);
    /* somebody cooked here after the stair went: a pot on its hook, and ash */
    at(a, r - 0.75, y); M.ink(0x2b2a29, SURF.plain, 0.05).box(0, 1.05, 0, 0.012, 0.4, 0.012).drum(0, 0.34, 0, 0.17, 0.24, 0.16, 10, false).drum(0, 0.5, 0, 0.24, 0.19, 0.16, 10).ink(0x8b857a, SURF.plain, 0.1).drum(0, 0.1, 0, 0.5, 0.2, 0.07, 9);
    at(a - 0.75, 3.6, y, 0.7); M.ink(TIMBER[0], SURF.wood, 0.1).box(0, 0.74, 0, 0.95, 0.05, 0.48); for (const s of [-1, 1]) for (const t of [-1, 1]) M.box(s * 0.8, 0.36, t * 0.36, 0.05, 0.36, 0.05); M.ink(0x8a8273, SURF.plain).drum(0.3, 0.79, 0.1, 0.1, 0.13, 0.16, 8); M.ink(0xb09a6a, SURF.plain).drum(-0.35, 0.79, -0.1, 0.05, 0.05, 0.2, 7); { const [x, z] = towerAt(a - 0.75, 3.6); zone.box(x, z, 0.95, 0.48, 0.7, Y + y, Y + y + 0.79); }
    const b = a + 0.95; at(b, r - 0.75, y); M.ink(TIMBER[2], SURF.wood, 0.1).box(0, 0.3, 0, 0.55, 0.08, 1.05).box(0, 0.45, 1.05, 0.55, 0.45, 0.05).box(0, 0.32, -1.05, 0.55, 0.32, 0.05); M.ink(0x9a8f6d, SURF.cloth, 0.12).box(0, 0.44, 0, 0.5, 0.08, 0.98).ink(0x7a4a3c, SURF.cloth, 0.1).box(-0.02, 0.53, -0.3, 0.53, 0.03, 0.66); box(b, r - 0.75, 0.56, 1.08, y, y + 0.56); }
  /* ---- the second: a seat in the great window, and what a watcher had by it */
  { const y = P.F[2], a = midOf(OPEN[3]), r = inner(y); for (const s of [-1, 1]) { const b = a + s * 0.44; at(b, r - 0.36, y); M.ink(0xb9ae91, SURF.block, 0.06).box(0, 0.24, 0, 0.4, 0.24, 0.62).ink(0x7d3f34, SURF.cloth, 0.1).box(-0.02, 0.52, 0, 0.36, 0.05, 0.56); box(b, r - 0.36, 0.4, 0.62, y, y + 0.57); }
    at(a, r - 0.2, y); M.ink(0xb9ae91, SURF.block, 0.05).box(0.05, 0.12, 0, 0.4, 0.12, 0.6); { const [x, z] = towerAt(a, r - 0.15); zone.floor(x, z, 0.4, 0.6, -a, Y + y + 0.24); }
    const b = a - 1.3; at(b, r - 0.3, y); M.ink(OLD[0], SURF.wood, 0.1); for (const s of [-1, 1]) M.box(0, 1, s * 0.85, 0.24, 1, 0.04); for (let i = 0; i < 4; i++) { M.ink(OLD[1], SURF.wood).box(0, 0.15 + i * 0.55, 0, 0.24, 0.03, 0.85); let u = -0.75; while (u < 0.7) { const w = R.range(0.04, 0.09), h = R.range(0.14, 0.2); if (R() < 0.62) M.ink(R.pick([0x6b3a2c, 0x3f4a3a, 0x7a6236, 0x4a3a4a]), SURF.plain, 0.1).box(-0.02, 0.19 + i * 0.55 + h, u, 0.15, h, w / 2); u += w + 0.02; } } box(b, r - 0.3, 0.26, 0.9, y, y + 2);
    /* days counted on the plaster beside it, in fives; the last five not finished */
    for (let i = 0; i < 43; i++) { const g5 = Math.floor(i / 5), row = Math.floor(g5 / 3), c = a + 0.62 + (g5 % 3) * 0.085 + (i % 5 < 4 ? (i % 5) * 0.0145 : 0.022), yy = y + 1.95 - row * 0.34; M.at(0, 0, 0, 0).ink(0x3a3026, SURF.plain, 0.1); const w = 0.0028, h = 0.11 + 0.02 * R(), sl = i % 5 === 4 ? 0.03 : 0.001, rr = inner(yy) - 0.07; M.quad(W(c + w + sl, rr, yy - h), W(c + w - sl, rr, yy + h), W(c - w - sl, rr, yy + h), W(c - w + sl, rr, yy - h)); }
    at(a - 0.75, r - 1.7, y, 0.4); M.ink(TIMBER[1], SURF.wood, 0.1).drum(0, 0, 0, 0.3, 0.26, 0.46, 9); }
  /* ---- the third: the last of the stair, up to the window over it */
  { const y = P.F[3], a = midOf(OPEN[5]), n = 13; stair(a - (n - 3) * STAIR.step, y, n, 4); const b = a + 1.9; at(b, inner(y) - 0.6, y, -b + 0.3); M.ink(TIMBER[0], SURF.wood, 0.1).box(0, 0.38, 0, 0.4, 0.38, 0.55).ink(0x5a5f62, SURF.plain).box(-0.41, 0.42, 0, 0.02, 0.09, 0.08); { const [x, z] = towerAt(b, inner(y) - 0.6); zone.box(x, z, 0.4, 0.55, -b + 0.3, Y + y, Y + y + 0.76); } }
  /* a bed made of sails: folded canvas on boards, a sail hung over it from the wall, a lamp and a cup by it */
  { const y = P.F[3], b = P.a0 + 1.35, r = inner(y), [x, z] = at(b, r - 1, y); M.ink(TIMBER[1], SURF.wood, 0.1).box(0, 0.08, 0, 0.62, 0.08, 1.15); M.ink(0xc8bb98, SURF.cloth, 0.06).box(0, 0.24, 0, 0.58, 0.09, 1.1).box(0.05, 0.38, 0.75, 0.42, 0.08, 0.3).ink(0xb5a47c, SURF.cloth, 0.08).box(-0.03, 0.36, -0.35, 0.6, 0.04, 0.68); zone.box(x, z, 0.62, 1.15, -b, Y + y, Y + y + 0.4);
    M.ink(0xd0c4a2, SURF.cloth, 0.05); for (let i = 0; i < 6; i++) { const u0 = -1.5 + i * 0.5, u1 = u0 + 0.5, sag = (u) => 0.22 * (1 - (u / 1.5) ** 2), hi = (u) => [0.93 - 0.1 * (u / 1.5) ** 2, 2.5 - sag(u) * 0.6, u], lo = (u) => [-0.95, 1.65 - sag(u) * 1.2, u * 0.92]; M.quad(hi(u0), hi(u1), lo(u1), lo(u0), 1, 1, 0.92, 0.92); M.quad(hi(u0), lo(u0), lo(u1), hi(u1), 0.7, 0.62, 0.62, 0.7); }
    M.ink(OLD[0], SURF.wood, 0.1); for (const s of [-1, 1]) M.box(-0.95, 0.83, s * 1.36, 0.04, 0.83, 0.04); M.ink(0x6d6a60, SURF.plain, 0.05).drum(-0.85, 0, 1.75, 0.09, 0.07, 0.2, 8).ink(0x9a7b46, SURF.plain, 0.05).drum(-0.6, 0, 1.6, 0.045, 0.05, 0.09, 7); }
  /* ---- the top: the winding wheel and its rope, the beam out of the door, and what was wound up last */
  { const y = P.F[4], a = P.a0; at(a, -0.4, y); M.ink(TIMBER[1], SURF.wood, 0.08); for (const s of [-1, 1]) { M.box(-3.0, 0.95, s * 1.05, 0.12, 0.95, 0.12).box(-3.0, 0.1, s * 1.05, 0.7, 0.1, 0.12); } { const [x, z] = towerAt(a, -3.4); zone.box(x, z, 0.5, 1.2, -a, Y + y, Y + y + 1.6); }
    { const [x, z] = towerAt(a, -3.4); M.at(x, Y + y + 1.35, z, -a + Math.PI / 2).ink(OLD[0], SURF.wood).log(0, 0, 0, 0.12, 1.35, 8).ink(0xa58e5e, SURF.cloth, 0.12).log(0, 0, 0, 0.24, 0.62, 10); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; M.ink(TIMBER[0], SURF.wood).box(1.32, Math.sin(t) * 0.4, Math.cos(t) * 0.4, 0.04, 0.4 * Math.abs(Math.sin(t)) + 0.04, 0.4 * Math.abs(Math.cos(t)) + 0.04); } }
    /* its rope, over a block under the roof and down through the middle of two floors to a frayed end: too high for anyone below */
    { const h = holeAt(0), px = P.x - Math.sin(h) * 0.5, pz = P.z + Math.cos(h) * 0.5, [wx, wz] = towerAt(a, -3.4), top = Y + y + 3.4, end = Y + 25.2, cord = (p, q, w) => { const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz), s = l > 0.1 ? [-dz / l * w, 0, dx / l * w] : [w, 0, 0], o = l > 0.1 ? [0, w, 0] : [0, 0, w]; for (const v of [s, o]) for (const g of [1, -1]) M.quad([p[0] - v[0] * g, p[1] - v[1] * g, p[2] - v[2] * g], [p[0] + v[0] * g, p[1] + v[1] * g, p[2] + v[2] * g], [q[0] + v[0] * g, q[1] + v[1] * g, q[2] + v[2] * g], [q[0] - v[0] * g, q[1] - v[1] * g, q[2] - v[2] * g]); };
      M.at(px, top, pz, 0).ink(OLD[0], SURF.wood, 0.05).box(0, 0.35, 0, 0.09, 0.42, 0.09).ink(0x4a4c4e, SURF.plain).drum(0, -0.12, 0, 0.13, 0.13, 0.1, 10); M.at(0, 0, 0, 0).ink(0xa58e5e, SURF.cloth, 0.12); cord([wx, Y + y + 1.55, wz], [px, top - 0.05, pz], 0.028); for (let v = top; v > end; v -= 1.5) cord([px, v, pz], [px, Math.max(end, v - 1.5), pz], 0.03); for (let i = 0; i < 5; i++) cord([px, end, pz], [px + (hash2(i, 1, 9) - 0.5) * 0.1, end - 0.3 - 0.2 * hash2(i, 2, 9), pz + (hash2(i, 3, 9) - 0.5) * 0.1], 0.008); }
    /* the beam, planked on its top: walked out on to its end */
    const L = (BEAM.r1 - BEAM.r0) / 2, mid = (BEAM.r1 + BEAM.r0) / 2, [bx, bz] = at(a, mid, y); M.ink(OLD[1], SURF.wood, 0.08); for (const s of [-1, 1]) M.box(0, -0.2, s * 0.52, L, 0.17, 0.12); M.ink(TIMBER[2], SURF.wood, 0.14); for (let u = -L + 0.14; u < L; u += 0.3) M.box(u, -0.02, R.range(-0.03, 0.03), 0.14, 0.025, BEAM.half + R.range(-0.06, 0.06)); zone.floor(bx, bz, L, BEAM.half, -a, Y + y + 0.005);
    M.ink(0x4a4c4e, SURF.plain).drum(L - 0.4, -0.62, 0, 0.14, 0.14, 0.12, 10).ink(0xa58e5e, SURF.cloth).box(L - 0.4, -2.2, 0, 0.025, 1.6, 0.025); for (const s of [-1, 1]) { at(a, outer(y) + 1.4, y); M.ink(OLD[0], SURF.wood).quad([0.9, -0.36, s * 0.46], [-1.5, -2.2, s * 0.46], [-1.5, -1.9, s * 0.46], [1.2, -0.36, s * 0.46]).quad([1.2, -0.36, s * 0.46], [-1.5, -1.9, s * 0.46], [-1.5, -2.2, s * 0.46], [0.9, -0.36, s * 0.46]); }
    const [cx, cz] = towerAt(a - 2.0, inner(y) - 1.0); out.chests.push({ id: 'coast:oakwood:tower', zone: 'coast', x: cx, z: cz, yaw: Math.atan2(-(P.x - cx), -(P.z - cz)), up: y, base: Y, reach: 3 }); }
  doors(M);
}

/* the hoist's door: its two leaves folded back inside against the wall, and one of them off its upper hinge. Nothing bars the way */
function doors(M) {
  const y = P.F[4], r = inner(y) - 0.12, H = 2.5, w = 1.45;
  for (const s of [-1, 1]) { const a = P.a0 + s * (Math.asin(1.72 / r) + 0.02), [x, z] = towerAt(a, r), lean = s > 0 ? 0.07 : 0; M.at(x, Y + y + 0.02, z, -(a + s * 0.13)); for (let i = 0; i < 5; i++) M.ink(TIMBER[i % 3], SURF.wood, 0.1).box(-lean * i, H / 2 - lean * i * 0.6, s * (i + 0.5) * w / 5, 0.04, H / 2, w / 10 - 0.01); M.ink(0x3c3a36, SURF.plain); for (const h of [0.35, H - 0.4]) M.box(-0.055, h, s * w / 2, 0.015, 0.05, w / 2 - 0.05); }
  M.at(0, 0, 0, 0);
}
