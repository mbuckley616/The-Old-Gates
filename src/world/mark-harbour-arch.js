/* global THREE */
/* The Mark's harbour, its stone: three rows of three great arches, the ribbed vault they carry, the two side walls and the back one, and on top of it all the deck, which is the ground the great stair begins on.
   Each bay between two rows is the meeting of two round vaults, so its edges lie on the grid it is drawn by (both ways are cut at the same angles). What is solid is stepped under it. */
import { STONE, SNOW, IRON, TIMBER, ICE, icicle, trod, banner, cutout, HEAD, clamp } from './mark-street-draw.js';
import { M, lerp, face, TOP, W, E, MIDS, R, SP, RISE, PIERS, ROWS, BACK, LIP, UNDER, QUAY, QY, HOLE, HATCH, RIVER, STAIR, stairY } from './mark-harbour-plan.js';

const PI = Math.PI, N = 14, arc = (m, i, n = N, d = 0) => { const a = PI * i / n; return [m - Math.cos(a) * (R + d), SP + Math.sin(a) * (RISE + d)]; };
const high = (u) => (Math.abs(u) >= 1 ? SP : SP + RISE * Math.sqrt(1 - u * u));

/* a row of three arches through a wall from z0 (inward) to z1 (the water's side) */
function arcade(S, [z0, z1], foot, { plinth = true } = {}) {
  const { b, t, K } = S, zm = (z0 + z1) / 2;
  for (const [x0, x1] of PIERS) {
    b.ink(STONE[0], M.block, 0.02).box(Math.max(x0, W - 1), Math.min(x1, E + 1), foot, SP, z0, z1, 63 & ~16, 0.8); K.hard(x0, x1, foot - 2, UNDER, z0, z1);
    if (plinth) for (const [h, o, c] of [[1.5, 0.7, STONE[2]], [2.3, 0.35, STONE[1]]]) { b.ink(c, M.block, 0.02).box(Math.max(x0 - o, W), Math.min(x1 + o, E), foot, h, z0 - o, z1 + o, 63, 0.8); K.hard(x0 - o, x1 + o, foot, h, z0 - o, z1 + o); }
    /* the band the arches spring from */ b.ink(STONE[3], M.block, 0.02).box(Math.max(x0 - 0.35, W), Math.min(x1 + 0.35, E), SP - 0.9, SP - 0.1, z0 - 0.35, z1 + 0.35, 63);
  }
  for (const m of MIDS) for (let i = 0; i < N; i++) {
    const A = arc(m, i), B = arc(m, i + 1), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L = Math.hypot(mid[0] - m, mid[1] - SP), n = [(m - mid[0]) / L, (SP - mid[1]) / L, 0];
    b.ink(STONE[i % 2 ? 2 : 0], M.block, 0.03); face(b, [[A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1], [A[0], A[1], z1]], n, 0.8, 0.8);
    b.ink(STONE[0], M.block, 0.015); for (const [z, s] of [[z1, 1], [z0, -1]]) face(b, [[A[0], A[1], z], [B[0], B[1], z], [B[0], UNDER + 0.9, z], [A[0], UNDER + 0.9, z]], [0, 0, s], 0.9, 1);
    /* solid down to the lower of its two ends */ const y = Math.max(A[1], B[1]); if (y < UNDER - 1.2) K.hard(A[0], B[0], y, UNDER, z0, z1);
  }
  for (const [x0, x1] of PIERS) { b.ink(STONE[0], M.block, 0.015); for (const [z, s] of [[z1, 1], [z0, -1]]) face(b, [[Math.max(x0, W - 1), SP, z], [Math.min(x1, E + 1), SP, z], [Math.min(x1, E + 1), UNDER + 0.9, z], [Math.max(x0, W - 1), UNDER + 0.9, z]], [0, 0, s], 0.9, 1); }
  void t; void zm;
}
/* the stones round an arch's head, standing out from the wall at z the way `s` says: from `d0` to `d1` metres off its edge, `out` proud of it, and down its two sides to `foot` */
function ring(P, m, z, s, d0, d1, out, n, cols, mat, foot) {
  for (let i = 0; i < n; i++) { const a0 = arc(m, i, n, d0), a1 = arc(m, i + 1, n, d0), b0 = arc(m, i, n, d1), b1 = arc(m, i + 1, n, d1), Z = z + s * out, up = [(b0[0] + b1[0]) / 2 - m, (b0[1] + b1[1]) / 2 - SP, 0]; P.ink(cols[i % cols.length], mat, 0.05); face(P, [[...a0, Z], [...a1, Z], [...b1, Z], [...b0, Z]], [0, 0, s]); face(P, [[...b0, z], [...b1, z], [...b1, Z], [...b0, Z]], up, 0.9, 0.9); face(P, [[...a0, z], [...a1, z], [...a1, Z], [...a0, Z]], up.map((v) => -v), 0.7, 0.7); }
  for (const q of [-1, 1]) { const x0 = m + q * (R + d0), x1 = m + q * (R + d1), z1 = z + s * out; P.ink(cols[0], mat, 0.03).box(Math.min(x0, x1), Math.max(x0, x1), foot, SP, Math.min(z, z1), Math.max(z, z1), 63); }
}
/* one bay of the vault, over mid `m` and from z0 to z1; and the plain round vaults that join it to the next over the piers */
function bay(S, m, z0, z1) {
  const { b, t, K } = S, n = 12, zm = (z0 + z1) / 2, H = (z1 - z0) / 2, X = (i) => m - Math.cos(PI * i / n) * R, Z = (j) => zm - Math.cos(PI * j / n) * H, Y = (i, j) => SP + RISE * Math.max(Math.sin(PI * i / n), Math.sin(PI * j / n)), P = (i, j) => [X(i), Y(i, j), Z(j)];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); b.ink(STONE[(i + j) % 2 ? 2 : 0], M.rubble, 0.03); if (i === j) { face(b, [A, B, C], [0, -1, 0], 0.72, 0.72); face(b, [A, C, D], [0, -1, 0], 0.72, 0.72); } else if (i + j === n - 1) { face(b, [A, B, D], [0, -1, 0], 0.72, 0.72); face(b, [B, C, D], [0, -1, 0], 0.72, 0.72); } else face(b, [A, B, C, D], [0, -1, 0], 0.72, 0.72); }
  for (let i = 0; i < n; i++) for (const j of [i, n - i]) { const k = j === i ? 1 : -1, A = P(i, j), B = P(i + 1, j + k); b.ink(STONE[3], M.block, 0.04).beam(A[0], A[1] - 0.12, A[2], B[0], B[1] - 0.12, B[2], 0.3); }
  b.ink(STONE[3], M.block).drum(m, SP + RISE - 0.75, zm, 0.55, 0.95, 0.7, 8);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x0 = lerp(m - R, m + R, i / 6), x1 = lerp(m - R, m + R, (i + 1) / 6), a = lerp(z0, z1, j / 6), c = lerp(z0, z1, (j + 1) / 6), y = Math.max(high(((x0 + x1) / 2 - m) / R), high(((a + c) / 2 - zm) / H)) + 0.6; if (y < UNDER - 1.5) K.hard(x0, x1, y, UNDER, a, c); }
  void t;
}
function over(S, x0, x1, z0, z1) { const { b, K } = S, n = 12, zm = (z0 + z1) / 2, H = (z1 - z0) / 2; for (let j = 0; j < n; j++) { const p = (k) => [zm - Math.cos(PI * k / n) * H, SP + Math.sin(PI * k / n) * RISE], [a, ya] = p(j), [c, yc] = p(j + 1), n_ = [0, SP - (ya + yc) / 2, zm - (a + c) / 2]; b.ink(STONE[j % 2 ? 2 : 0], M.block, 0.03); face(b, [[x0, ya, a], [x1, ya, a], [x1, yc, c], [x0, yc, c]], n_, 0.72, 0.72); const y = Math.max(ya, yc); if (y < UNDER - 1.5) K.hard(x0, x1, y, UNDER, a, c); } }

export function* stone(S) {
  const { b, t, K, r } = S;
  arcade(S, ROWS.a, -15); yield; arcade(S, ROWS.b, -15); yield; arcade(S, ROWS.c, QY - 0.1, { plinth: false }); yield;
  const B = [[ROWS.b[1], ROWS.a[0]], [ROWS.c[1], ROWS.b[0]]];
  for (const [z0, z1] of B) { for (const m of MIDS) bay(S, m, z0, z1); for (const [x0, x1] of PIERS) over(S, Math.max(x0, W), Math.min(x1, E), z0, z1); yield; }
  /* the ceiling over the stair and the lifts, but for the holes in it, is the deck's own underside. The side walls and the back */
  for (const [x0, x1] of [[W - 5, W], [E, E + 5]]) { b.ink(STONE[2], M.block, 0.02).box(x0, x1, -15, UNDER + 0.1, -153.5, LIP - 0.4, 63, 0.7); K.hard(x0, x1, -16, UNDER, -155, LIP - 0.4); K.hold(x0, x1, -152, LIP - 0.4, UNDER + 0.1); }
  b.ink(STONE[2], M.block, 0.02).box(W, E, -8, TOP - 0.2, BACK - 1.6, BACK, 1, 0.8); K.hard(W, E, -10, TOP - 0.2, BACK - 1.6, BACK);
  /* what faces the water: three orders of stones round each arch, the middle one carved; lamps in the outer one; the cornice on its corbels */
  for (const m of MIDS) { ring(b, m, ROWS.a[1], 1, 0, 1.15, 0.3, 17, [STONE[3], STONE[1]], M.block, -3); ring(b, m, ROWS.a[1], 1, 1.15, 1.85, 0.55, 21, [0x7c8088, 0x767a82], M.carved, -3); ring(b, m, ROWS.a[1], 1, 1.85, 2.7, 0.8, 19, [STONE[0], STONE[2]], M.block, -3); ring(b, m, ROWS.a[0], -1, 0, 1, 0.3, 17, [STONE[3], STONE[1]], M.block, -3); ring(b, m, ROWS.b[1], 1, 0, 1, 0.3, 17, [STONE[3], STONE[1]], M.block, -3); ring(b, m, ROWS.b[0], -1, 0, 1, 0.3, 17, [STONE[3], STONE[1]], M.block, -3); ring(b, m, ROWS.c[1], 1, 0, 0.8, 0.25, 17, [STONE[3], STONE[1]], M.block, QY);
    for (let i = 1; i < 12; i++) { const [x, y] = arc(m, i, 12, 2.25), z = ROWS.a[1] + 1.15; if (Math.abs(x - RIVER.x) < 5.4 && y > 10) continue; b.ink(IRON, M.iron).box(x - 0.26, x + 0.26, y + 0.34, y + 0.44, z - 0.3, z + 0.26, 63).box(x - 0.2, x + 0.2, y - 0.42, y - 0.34, z - 0.2, z + 0.2, 63).ink(0xffa850, M.fire, 0.03).box(x - 0.17, x + 0.17, y - 0.34, y + 0.34, z - 0.17, z + 0.17, 15); } yield; }
  b.ink(STONE[1], M.block, 0.02).box(W - 5.4, E + 5.4, UNDER + 0.9, UNDER + 2.0, ROWS.a[1] - 0.2, LIP - 0.5, 63).ink(STONE[3], M.block, 0.02).box(W - 5.6, E + 5.6, UNDER + 2.0, UNDER + 2.7, ROWS.a[1] - 0.2, LIP - 0.15, 63);
  for (let x = W - 4; x < E + 5; x += 2.4) { if (Math.abs(x - RIVER.x) < 4.8) continue; t.ink(STONE[2], M.block, 0.04).box(x - 0.42, x + 0.42, UNDER - 0.2, UNDER + 0.9, ROWS.a[1], ROWS.a[1] + 1.05, 63); }
  /* a prow's head looks out from over each pier but the river's, and a long cloth hangs under it */
  for (const [x, beast, c] of [[12, 'ship', 0x7a1c16], [42.6, 'whale', 0x22252b], [-50.6, 'raven', 0x22252b]]) { const y = 29.2, z = ROWS.a[1]; b.ink(STONE[2], M.block).box(x - 1.1, x + 1.1, y - 1.6, y + 1.8, z, z + 1.7, 63); for (const o of [-0.42, 0, 0.42]) cutout(b, HEAD, x + o, y - 0.1, z + 4.0, { k: o ? 3.1 : 3.4, dir: -PI / 2, th: 0.24, col: TIMBER[o ? 3 : 2], mat: M.carved }); b.ink(0xffb050, M.fire).box(x - 0.72, x - 0.66, y + 0.75, y + 1.1, z + 4.6, z + 5.0, 63).box(x + 0.66, x + 0.72, y + 0.75, y + 1.1, z + 4.6, z + 5.0, 63); banner(S, x, y - 2.0, z + 1.1, 1.7, 13, c, beast); }
  /* ice: from the cornice, a whole winter of it either side of the fall, and round the piers' feet */
  for (let i = 0; i < 74; i++) { const x = lerp(W - 4, E + 4, r()), d = Math.abs(x - RIVER.x); if (d < 4.6) continue; const near = Math.max(0, 1 - (d - 4.6) / 8), l = lerp(1, 3.4, r()) + near * lerp(3, 15, r()); icicle(S, x, LIP - 0.35 + r() * 0.3, UNDER + 1.9 - l, UNDER + 2.0, 0.04, lerp(0.16, 0.3, r()) + near * 0.35, 6, near ? 6 : 3, i); }
  for (const [z0, z1] of [ROWS.a, ROWS.b]) for (const [x0, x1] of PIERS) for (let i = 0; i < 9; i++) { const u = r(), a = Math.max(x0 - 0.9, W), c = Math.min(x1 + 0.9, E), side = i % 3, x = side === 0 ? lerp(a, c, u) : side === 1 ? a : c, z = side === 0 ? z1 + 0.9 : lerp(z0 - 0.7, z1 + 0.7, u); if (x <= W || x >= E) continue; b.ink(ICE[i % 3], M.ice, 0.05).drum(x, -0.5, z, lerp(0.6, 1.3, r()), lerp(0.3, 0.8, r()), lerp(0.62, 0.9, r()), 7).ink(SNOW, M.snow, 0).drum(x, 0.25, z, 0.5, 0.2, 0.22, 6); }
}

/* ---------------- the deck ---------------- */
const X0 = W - 0.6, X1 = E + 0.6;
export function* top(S) {
  const { b, t, K, p } = S, holes = [HOLE, ...HATCH], river = [RIVER.x - 5.1, RIVER.x + 5.1], cuts = (i, lo, hi) => [...new Set([lo, hi, ...holes.flatMap((h) => [h[i], h[i + 1]]).filter((v) => v > lo && v < hi)])].sort((a, c) => a - c);
  const xs = cuts(0, X0, X1), zs = cuts(2, -152.15, LIP), open = (x, z) => holes.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3]), near = (d, a) => clamp(1 - d / a, 0, 1);
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0, a; i < xs.length - 1; i++) { a = i; if (open((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; while (i < xs.length - 2 && !open((xs[i + 1] + xs[i + 2]) / 2, (zs[j] + zs[j + 1]) / 2)) i++;
    const x0 = xs[a], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1]; b.ink(STONE[1], M.block, 0.02).box(x0, x1, UNDER, TOP - 0.12, z0, z1, 63, 0.8); K.hard(x0, x1, UNDER, TOP - 0.1, z0, z1); K.hold(x0, x1, z0, z1, TOP);
    const worn = (x, z) => 0.16 + Math.max(near(Math.abs(x) - 5, 8), near(Math.abs(z + 144) - 2, 5) * 0.9, near(Math.abs(z + 121) - 2, 7) * (x > 0 ? 0.95 : 0.5), near(Math.abs(z + 112) - 1, 6) * (x < 0 ? 0.8 : 0)) * 0.8 - near(z + 92 > 0 ? 0 : -92 - z, 3) * 0.4;
    for (const [u0, u1] of [[x0, Math.min(x1, river[0])], [Math.max(x0, river[1]), x1]]) if (u1 - u0 > 0.1) trod(p, u0, u1, z0, z1, TOP, worn, 2); yield; }
  /* the parapet: along the water but for the river, and down both sides to the terrace */
  const rail = (x0, x1, z0, z1, h = 1.1) => { b.ink(STONE[1], M.block, 0.02).box(x0, x1, TOP - 0.3, TOP + h, z0, z1, 63).ink(SNOW, M.snow, 0).box(x0 - 0.05, x1 + 0.05, TOP + h, TOP + h + 0.16, z0 - 0.05, z1 + 0.05, 63); K.hard(x0, x1, TOP - 0.3, TOP + h + 0.1, z0, z1); };
  rail(X0, river[0], LIP - 0.7, LIP); rail(river[1], X1, LIP - 0.7, LIP); rail(X0, X0 + 0.6, -152, LIP); rail(X1 - 0.6, X1, -152, LIP);
  for (let x = X0 + 0.5; x < X1; x += 8.03) if (Math.abs(x - RIVER.x) > 6) { b.ink(STONE[3], M.block).box(x - 0.55, x + 0.55, TOP - 0.4, TOP + 1.75, LIP - 0.95, LIP + 0.2, 63).ink(SNOW, M.snow, 0).drum(x, TOP + 1.75, LIP - 0.38, 0.75, 0.2, 0.34, 6); K.hard(x - 0.55, x + 0.55, TOP - 0.4, TOP + 1.8, LIP - 0.95, LIP + 0.2); }
  /* round the head of the stair: open to the east, where one comes out */
  rail(HOLE[0] - 0.5, HOLE[1] - 0.6, HOLE[3], HOLE[3] + 0.45, 1.0); rail(HOLE[0] - 0.5, HOLE[0], HOLE[2], HOLE[3], 1.0); rail(HOLE[0] - 0.5, HOLE[1] - 0.6, HOLE[2] - 0.35, HOLE[2], 1.0);
  /* its two gateposts */ for (const z of [HOLE[3] + 0.3, HOLE[2] + 0.02]) { b.ink(TIMBER[2], M.carved).box(HOLE[1] - 0.75, HOLE[1] - 0.25, TOP - 0.1, TOP + 3.4, z - 0.25, z + 0.25, 63).ink(SNOW, M.snow, 0).drum(HOLE[1] - 0.5, TOP + 3.4, z, 0.42, 0.06, 0.3, 6); K.hard(HOLE[1] - 0.75, HOLE[1] - 0.25, TOP, TOP + 3.4, z - 0.25, z + 0.25); }
  t.ink(TIMBER[0], M.grain).beam(HOLE[1] - 0.5, TOP + 3.1, HOLE[2] - 0.6, HOLE[1] - 0.5, TOP + 3.1, HOLE[3] + 0.7, 0.16);
}

/* ---------------- the quay and the stair up out of it ---------------- */
export function* quay(S) {
  const { b, t, K, p, w, r } = S, [zq, zb] = QUAY;
  b.ink(STONE[1], M.block, 0.02).box(W, E, -9, QY - 0.1, BACK, zq, 1, 0.7).ink(STONE[3], M.block, 0.03).box(W, E, QY - 0.5, QY - 0.02, zq - 0.9, zq + 0.12, 1 | 16 | 32); K.hard(W, E, -15, QY - 0.1, zb, zq + 0.1); K.hold(W, E, zb, zq + 0.1, QY);
  trod(p, W, E, BACK, zq + 0.12, QY, (x, z) => 0.95 - 0.4 * clamp((z + 139.4) / 1.4, 0, 1), 2);
  /* three ways up out of the water, along the quay's face: eleven steps under the sea and out of it */
  for (const [x0, x1] of [[7.5, 1], [43.4, 37.4], [-44.4, -50.4]]) { const n = 16, z0 = zq + 0.1, z1 = zq + 1.9, len = x1 - x0; for (let i = 0; i < n; i++) { const a = x0 + len * i / n, c = x0 + len * (i + 1) / n, y = lerp(QY, -1.7, (i + 1) / n); w.ink(STONE[i % 2 ? 1 : 3], M.block, 0.05).box(Math.min(a, c), Math.max(a, c), -9, y, z0, z1, 63, 0.8); } const lo = Math.min(x0, x1), hi = Math.max(x0, x1); K.hold(lo, hi, z0, z1, (x) => lerp(QY, -1.7, (x - x0) / len)); for (let i = 0; i < 6; i++) { const a = x0 + len * i / 6, c = x0 + len * (i + 1) / 6; K.hard(Math.min(a, c), Math.max(a, c), -15, lerp(QY, -1.7, (i + 1) / 6) - 0.15, z0, z1); } }
  yield;
  /* the great stair's foot: 144 steps along the back wall */
  const n = 144, { x0, x1, y0, y1, z0, z1 } = STAIR; for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), y = lerp(y0, y1, (i + 1) / n), q = lerp(y0, y1, i / n); w.ink(STONE[i % 2 ? 1 : 3], M.block, 0.04); face(w, [[a, y, z0], [c, y, z0], [c, y, z1], [a, y, z1]], [0, 1, 0]); face(w, [[a, q, z0], [a, q, z1], [a, y, z1], [a, y, z0]], [-1, 0, 0], 0.7, 0.8); }
  K.hold(x0, x1, z0, z1, (x) => lerp(y0, y1, (x - x0) / (x1 - x0))); yield;
  for (let i = 0; i < 25; i++) { const a = lerp(x0, x1, i / 25), c = lerp(x0, x1, (i + 1) / 25), y = stairY(a) - 0.2; if (a < x1 - 2.1) K.hard(a, c, y0 - 0.5, Math.max(y0, y), z0, z1); }
  /* its outer wall, raked, with a rail of stone along its top; store-room doors in it, barred, and slits over them */
  const Z = z1 + 0.42, h = 1.0, m = 25; for (let i = 0; i < m; i++) { const a = lerp(x0, x1, i / m), c = lerp(x0, x1, (i + 1) / m), ya = Math.min(stairY(a) + h, TOP + h), yc = Math.min(stairY(c) + h, TOP + h); b.ink(STONE[2], M.block, 0.015); face(b, [[a, y0, Z], [c, y0, Z], [c, yc, Z], [a, ya, Z]], [0, 0, 1], 0.8, 1); face(b, [[a, y0, z1], [c, y0, z1], [c, yc, z1], [a, ya, z1]], [0, 0, -1]); b.ink(STONE[3], M.plain, 0.02).beam(a, ya + 0.06, (z1 + Z) / 2, c, yc + 0.06, (z1 + Z) / 2, 0.12, 0.3); K.hard(a, c, y0 - 0.5, (ya + yc) / 2, z1, Z); }
  face(b.ink(STONE[2], M.block), [[x0, y0, z1], [x0, y0, Z], [x0, y0 + h, Z], [x0, y0 + h, z1]], [-1, 0, 0]);
  for (const x of [0.5, 5.5, 18, 22.5]) { const y = QY; t.ink(STONE[3], M.block).box(x - 1.15, x + 1.15, y, y + 3.0, Z - 0.02, Z + 0.22, 63).ink(TIMBER[3], M.board).box(x - 0.8, x + 0.8, y + 0.02, y + 2.55, Z + 0.1, Z + 0.26, 63).ink(IRON, M.iron).box(x - 0.8, x + 0.8, y + 0.55, y + 0.7, Z + 0.24, Z + 0.3, 63).box(x - 0.8, x + 0.8, y + 1.8, y + 1.95, Z + 0.24, Z + 0.3, 63).ink(TIMBER[1], M.grain).box(x - 1.0, x + 1.0, y + 1.15, y + 1.35, Z + 0.24, Z + 0.4, 63); K.hard(x - 1.15, x + 1.15, y, y + 3, Z - 0.1, Z + 0.3); }
  void r;
}
