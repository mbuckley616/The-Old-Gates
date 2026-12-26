/* The Vault of the Tide, V3: the passage and the hall of pillars (Session 3655). Low, dark and wet; the only daylight is the round of
   lake in its roof. Twenty columns stood in it, cut with a fish's scales or with a twist, and two have come down: one lies across the
   straight way from the door, one shuts the west lane, so that the way to the second bell bends between them. The salmon in the walls
   take the way round with you: out of the passage, west along the wall, and south to the well's door. */
import { T } from './ironhaven-vault-plan.js';
import { K, salmon } from './ironhaven-vault-nacre.js';
import { hauntOf, SKEW } from '../game/mimics.js';
import { rng } from '../core/util.js';

const PI = Math.PI, { FLOOR } = T, P = T.pillars, H = T.pass, W = T.well, TOP = FLOOR + P.high;
export const DOOR = 12.6;   /* how high the way to the well is */
/* the two that fell: which column, how tall its stump is, and where its shaft lies, from and to */
const FELL = [{ x: 14.4, z: 94, stump: 1.5, lie: [13.0, 95.4, 7.0, 97.7] }, { x: -1.5, z: 87.5, stump: 2.6, lie: [-0.5, 89.0, 3.2, 91.9] }];
const fell = (x, z) => FELL.find((f) => f.x === x && f.z === z);

/* a stretch of wall from a to b, foot to head: a pale foot, slabs, a band of waves, a pale cove. `gap` [u0, u1, y]: a doorway in it */
export function wall(C, ax, az, bx, bz, nx, nz, y0, y1, { band = y1 - 2.3, foot = 0.5, gap = null, high = 0.75, cove = true } = {}) {
  const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, q = (u, v, o) => [ax + dx * u + nx * o, v, az + dz * u + nz * o];
  const piece = (u0, u1, lo, hi) => {
    if (u1 - u0 < 0.02 || hi - lo < 0.02) return; const f = (kind, a, b, o, uv) => { a = Math.max(a, lo); b = Math.min(b, hi); if (b - a > 0.01) C.of(kind, kind === K.DARK ? 1 : 0).quad(q(u0, a, o), q(u1, a, o), q(u1, b, o), q(u0, b, o), 1, 1, 1, 1, uv); };
    f(K.DARK, y0, y1, 0); f(K.PALE, y0, y0 + foot, 0.05); if (y0 + foot > lo && foot) C.of(K.PALE).quad(q(u0, y0 + foot, 0), q(u1, y0 + foot, 0), q(u1, y0 + foot, 0.05), q(u0, y0 + foot, 0.05));
    if (band > lo - 0.01 && band + high < hi + 0.01) { f(K.WAVE, band, band + high, 0.04, [u0 / (high * 0.95), 0, u1 / (high * 0.95), 1]); f(K.PALE, band - 0.12, band, 0.06); f(K.PALE, band + high, band + high + 0.12, 0.06); }
    if (cove && hi > y1 - 0.02) f(K.PALE, y1 - 0.34, y1, 0.05);
  };
  if (gap) { piece(0, gap[0], y0, y1); piece(gap[1], l, y0, y1); piece(gap[0], gap[1], gap[2], y1); } else piece(0, l, y0, y1);
  return q;
}
/* a shoal along a wall: `q` its places, from u0 to u1, about the height y; `sense` -1 swims the other way along it */
export function shoal(C, q, u0, u1, y, seed, { big = 0.95, rows = 3, wide = 1.0, sense = 1, lines = true, tilt = 0 } = {}) {
  const R = rng('vault:shoal:' + seed), map = (u, v, o) => q(u, v, o + 0.01); let u = u0 + big * 0.5;
  while (u < u1 - big * 0.4) { for (let r = 0; r < rows; r++) { if (R() < 0.24) continue; const long = big * (0.78 + R() * 0.42), x = u + (R() - 0.5) * big * 0.7; if (x - long / 2 < u0 || x + long / 2 > u1) continue; salmon(C, map, x, y + ((r + 0.5) / rows - 0.5) * 2 * wide + (R() - 0.5) * 0.18 + tilt * (x - u0), long, (sense > 0 ? 0 : PI) + (R() - 0.5) * 0.22 + tilt * sense, 0.04 + R() * 0.03, 0.8 + R() * 0.35); } u += big * 1.12; }
  if (lines) for (const e of [-1.15, -0.4, 0.38, 1.12]) { const n = Math.max(2, Math.round((u1 - u0) / 0.8)), Y = (t) => y + e * wide + 0.14 * Math.sin(t * 1.1 + e * 4) + tilt * (t - u0); C.of(K.LINE).lay(n, 1, (a, b) => { const t = u0 + (u1 - u0) * a; return q(t, Y(t) + (b - 0.5) * (0.035 + 0.02 * Math.sin(t * 2.3 + e)), 0.02); }); }
}
/* weed, hung on a line of a wall or round a column */
const weed = (C, R, p, n, long) => { C.of(K.WEED); const [x, y, z, nx, nz] = p, tx = -nz, tz = nx; for (let i = 0; i < n; i++) { const s = (R() - 0.5) * 0.8, w = 0.03 + R() * 0.05, l = long * (0.35 + R() * 0.75), o = 0.05 + R() * 0.05, a = (u, d, e) => [x + tx * (s + u) + nx * e, y - d, z + tz * (s + u) + nz * e], b = (R() - 0.5) * 0.14; C.quad(a(-w, 0, o), a(w, 0, o), a(w * 0.8 + b, l * 0.6, o + 0.05), a(-w * 0.8 + b, l * 0.6, o + 0.05), 0.9, 0.9, 1, 1).tri(a(-w * 0.8 + b, l * 0.6, o + 0.05), a(w * 0.8 + b, l * 0.6, o + 0.05), a(b * 1.6, l, o + 0.02)); } };

function column(C, Z, x, z, i, R) {
  const r = P.r, scales = i % 2, f = fell(x, z); C.of(K.PALE).box(x, FLOOR + 0.25, z, r + 0.25, 0.25, r + 0.25, 0, 0.85);
  Z.box(x, z, r + 0.25, r + 0.25, 0, -50, FLOOR + 0.5); Z.floor(x, z, r + 0.25, r + 0.25, 0, FLOOR + 0.5);
  C.of(K.BRONZE).turned(x, z, FLOOR + 0.5, [[r + 0.16, 0, 0.75], [r + 0.2, 0.09], [r + 0.14, 0.2], [r, 0.26]], 16);
  if (f) {   /* a stump, broken off slantwise; what stands on it stands on its level middle */
    const lip = Array.from({ length: 15 }, () => (R() - 0.35) * 0.3); lip[14] = lip[0]; const X = (u, h) => [x + r * Math.sin(u * 2 * PI), h, z - r * Math.cos(u * 2 * PI)], top = FLOOR + 0.5 + f.stump;
    C.of(scales ? K.SCALES : K.TWIST).lay(14, 2, (u, v) => X(u, FLOOR + 0.74 + (top + lip[Math.round(u * 14)] - FLOOR - 0.74) * v), (u, v) => [1, u * (scales ? 12 : 7), v * (scales ? 5 : 1) * f.stump / 1.9], true); C.of(K.PALE); for (let q = 0; q < 14; q++) C.tri(X(q / 14, top + lip[q]), X((q + 1) / 14, top + lip[q + 1]), [x, top - 0.02, z], 0.75);
    Z.circle(x, z, r, -50, top - 0.05); Z.floor(x, z, r * 0.72, r * 0.72, 0, top);
    C.of(K.PALE).lay(9, 1, (u, v) => { const a = u * 2 * PI, k = v ? 0.05 : r * (0.75 + 0.25 * Math.sin(u * 23)); return [x + k * Math.sin(a), TOP - 0.03 - v * 0.12, z - k * Math.cos(a)]; }, () => [0.5, 0, 0]);   /* where it broke from the roof */
    return;
  }
  C.of(scales ? K.SCALES : K.TWIST).turned(x, z, FLOOR + 0.74, [[r, 0], [r * 0.985, 2.2], [r * 0.95, 4.4], [r * 0.9, 6.4]], 16, scales ? 12 : 7, scales ? 17 : 2.4);
  const y = FLOOR + 7.14; C.of(K.BRONZE).turned(x, z, y, [[r * 0.9, 0], [r * 0.98, 0.05], [r * 0.98, 0.15], [r * 0.9, 0.2]], 16);
  C.of(K.PALE).lay(24, 3, (u, v) => { const a = u * 2 * PI, e = r * 0.9 + (0.62 + 0.09 * Math.cos(u * 2 * PI * 12)) * v * v; return [x + e * Math.sin(a), y + 0.2 + 1.2 * v, z - e * Math.cos(a)]; }, (u, v) => [0.72 + 0.28 * v, 0, 0], true);   /* its head, opened like a shell */
  C.box(x, TOP - 0.13, z, r + 0.66, 0.13, r + 0.66, 0, 0.8, true); Z.circle(x, z, r, -50, 200);
  if (R() < 0.6) { const a = R() * 2 * PI; weed(C, R, [x + r * 0.93 * Math.sin(a), FLOOR + 4.9 + R() * 0.5, z - r * 0.93 * Math.cos(a), Math.sin(a), -Math.cos(a)], 4, 2.2); }
}
/* a shaft on its side. Round as it is, one may stand along its top: solid to its shoulders, and a floor over them that is as round as it */
function lying(C, Z, [x0, z0, x1, z1], scales, R) {
  const r = P.r * 0.96, l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = FLOOR + r - 0.08, yaw = Math.atan2(-dz, dx);
  /* in two lengths, a hand apart: it broke again as it landed */
  for (const [a, b] of [[0, l * 0.62], [l * 0.62 + 0.16, l]]) {
    const n = 16, ends = [0, 1].map(() => Array.from({ length: n + 1 }, () => (R() - 0.5) * 0.18)); for (const e of ends) e[n] = e[0]; const at = (u, v, k = r) => { const g = u * 2 * PI, i = Math.round(u * n), s = a + (b - a) * v + ends[0][i] * (1 - v) + ends[1][i] * v; return [x0 + dx * s - dz * k * Math.sin(g), y + k * Math.cos(g), z0 + dz * s + dx * k * Math.sin(g)]; };
    C.of(scales ? K.SCALES : K.TWIST).lay(n, 3, (u, v) => at(u, v), (u, v) => [0.62 + 0.38 * Math.cos(u * 2 * PI), u * (scales ? 12 : 7), v * (b - a) * (scales ? 2.65 : 0.36)], true); C.of(K.PALE); for (const v of [0, 1]) for (let i = 0; i < n; i++) C.tri(at(i / n, v), at((i + 1) / n, v), [x0 + dx * (a + (b - a) * v), y, z0 + dz * (a + (b - a) * v)], 0.7);
  }
  Z.box(cx, cz, l / 2, r, yaw, -50, y + r * 0.42); Z.box(cx, cz, l / 2, r * 0.72, yaw, -50, y + r * 0.66); Z.floor(cx, cz, l / 2, r * 0.8, yaw, (lx, lz) => y + Math.sqrt(Math.max(0, r * r - lz * lz)));
}

export function pillarHall(k, C, out) {
  const Z = k.zone, R = rng('vault:pillarhall'), h0 = T.R - 2.2;
  /* THE PASSAGE: slabs, a band of waves at the springing, a roof of glazed tile with pale ribs */
  { const cx = (H.x0 + H.x1) / 2, hw = (H.x1 - H.x0) / 2, z0 = T.R - 2, l = H.z1 - z0; C.of(K.FLOOR).quad([H.x0, FLOOR, H.z1], [H.x1, FLOOR, H.z1], [H.x1, FLOOR, h0], [H.x0, FLOOR, h0]);
    const arch = (u, o = 0) => [cx - Math.cos(u * PI) * (hw - o), 7.5 + Math.sin(u * PI) * (hw - o)], w = wall(C, H.x0, z0, H.x0, H.z1, 1, 0, FLOOR, 7.5, { band: 6.6, cove: false }), e = wall(C, H.x1, z0, H.x1, H.z1, -1, 0, FLOOR, 7.5, { band: 6.6, cove: false });
    C.of(K.TILE).lay(12, 1, (u, v) => [arch(u)[0], arch(u)[1], z0 + l * v], (u, v) => [1, u * hw * PI, v * l]); for (const z of [z0 + 0.3, z0 + 4.6, z0 + 8.9, H.z1 - 0.3]) { C.of(K.PALE).lay(12, 1, (u, v) => [arch(u, 0.12)[0], arch(u, 0.12)[1], z - 0.28 + 0.56 * v]); for (const s of [-1, 1]) C.lay(12, 1, (u, v) => { const p = arch(u, 0.12 * v); return [p[0], p[1], z + s * 0.28]; }); }
    shoal(C, w, 0.3, l - 0.2, 5.55, 'west', { big: 0.92, wide: 0.72 }); shoal(C, e, 0.3, l - 0.2, 5.55, 'east', { big: 0.92, wide: 0.72 });
  }
  /* THE HALL: its floor, its four walls, its roof */
  C.of(K.FLOOR).quad([P.x0, FLOOR, P.z1], [P.x1, FLOOR, P.z1], [P.x1, FLOOR, P.z0], [P.x0, FLOOR, P.z0]);
  const north = wall(C, P.x1, P.z0, P.x0, P.z0, 0, 1, FLOOR, TOP, { gap: [P.x1 - H.x1, P.x1 - H.x0, 11] }), west = wall(C, P.x0, P.z0, P.x0, P.z1, 1, 0, FLOOR, TOP, { gap: [W.z - W.door - P.z0, W.z + W.door - P.z0, DOOR] }), south = wall(C, P.x1, P.z1, P.x0, P.z1, 0, -1, FLOOR, TOP), east = wall(C, P.x1, P.z0, P.x1, P.z1, -1, 0, FLOOR, TOP);
  void east;
  /* round its two doors, pale marble and bronze. The passage's comes down in an arch */
  { const cx = 11.3, hw = 3.5, A = (u, r) => [cx - Math.cos(u * PI) * r, 7.5 + Math.sin(u * PI) * r], z = P.z0 + 0.09; C.of(K.DARK, 1).lay(12, 1, (u, v) => { const a = A(u, hw); return [a[0], v ? 11.02 : a[1], P.z0]; }); C.of(K.PALE).lay(16, 1, (u, v) => [...A(u, hw + 0.6 * v), z]); C.of(K.BRONZE).lay(16, 1, (u, v) => [...A(u, hw + 0.24 + 0.1 * v), z + 0.02]); C.of(K.PALE); for (const s of [-1, 1]) { C.quad([cx + s * hw, FLOOR, z], [cx + s * (hw + 0.6), FLOOR, z], [cx + s * (hw + 0.6), 7.5, z], [cx + s * hw, 7.5, z]); }
    const x = P.x0 + 0.09, d = W.door; for (const s of [-1, 1]) C.of(K.PALE).quad([x, FLOOR, W.z + s * d], [x, FLOOR, W.z + s * (d + 0.6)], [x, TOP - 0.02, W.z + s * (d + 0.6)], [x, TOP - 0.02, W.z + s * d]); }
  { const x0 = W.x + Math.sqrt(W.r ** 2 - W.door ** 2), arc = (z) => W.x + Math.sqrt(W.r ** 2 - (z - W.z) ** 2); for (const s of [-1, 1]) wall(C, s < 0 ? x0 : P.x0, W.z + s * W.door, s < 0 ? P.x0 : x0, W.z + s * W.door, 0, -s, FLOOR, DOOR, { band: 6.6 }); C.of(K.TILE).lay(8, 1, (u, v) => { const z = W.z - W.door + 2 * W.door * u; return [arc(z) + (P.x0 - arc(z)) * v, DOOR, z]; }, (u, v) => [1, u * 6, v * 1.6]); }
  /* its roof: tile, in fields, between pale beams from column to column; a ring of bronze round the light */
  C.of(K.TILE).quad([P.x0, TOP, P.z0], [P.x1, TOP, P.z0], [P.x1, TOP, P.z1], [P.x0, TOP, P.z1], 1, 1, 1, 1, [0, 0, P.x1 - P.x0, P.z1 - P.z0]);
  for (const z of P.zs) C.of(K.PALE).box((P.x0 + P.x1) / 2, TOP - 0.1, z, (P.x1 - P.x0) / 2, 0.1, 0.42, 0, 0.8, true); for (const x of P.xs) C.box(x, TOP - 0.08, (P.z0 + P.z1) / 2, 0.42, 0.08, (P.z1 - P.z0) / 2, 0, 0.8, true);
  { const b = T.beacon; C.of(K.BRONZE).turned(b.x, b.z, TOP - 0.3, [[b.r + 0.34, 0.3], [b.r + 0.3, 0.02], [b.r + 0.05, 0], [b.r, 0.3]], 28); }
  { let i = 0; for (const x of P.xs) for (const z of P.zs) { column(C, Z, x, z, i++ + Math.round(z), R); } for (const f of FELL) lying(C, Z, f.lie, (P.xs.indexOf(f.x) * 4 + P.zs.indexOf(f.z) + Math.round(f.z)) % 2, R); }
  /* the run: out of the passage's door and west, then south to the well's; and along the far wall to it */
  const nx = P.x1 - H.x0; shoal(C, north, nx + 0.9, P.x1 - P.x0 - 0.3, 7.5, 'north', { big: 1.15, wide: 1.25 }); shoal(C, west, 0.3, W.z - W.door - P.z0 - 0.9, 7.5, 'west2', { big: 1.15, wide: 1.25 }); shoal(C, south, 8, P.x1 - P.x0 - 0.3, 7.5, 'south', { big: 1.15, wide: 1.1, rows: 2 });
  for (let i = 0; i < 26; i++) { const n = i % 4, u = 0.12 + R() * 0.76, y = 9.4 + R() * 1.1; if (n === 0) { const x = P.x1 + (P.x0 - P.x1) * u; if (x > H.x0 - 1 && x < H.x1 + 1) continue; weed(C, R, [x, y, P.z0, 0, 1], 5, 2.4); } else if (n === 1) { const z = P.z0 + 24 * u; weed(C, R, [P.x0, y, z, 1, 0], 5, 2.4); } else if (n === 2) weed(C, R, [P.x1 + (P.x0 - P.x1) * u, y, P.z1, 0, -1], 5, 2.6); else weed(C, R, [P.x1, y, P.z0 + 36 * u, -1, 0], 5, 2.6); }
  /* three lamps, and two chests: one by the first, in the corner out of the way; and a slab where another might stand (game/mimics.js) */
  out.lamp([21.8, FLOOR, 79.6]); out.lamp([-5.7, FLOOR, 100.4]); out.lamp([19.4, FLOOR, 110.6]);
  out.chests.push({ id: 'vault:pillars', x: 20.7, z: 77.3, yaw: PI, tier: 3, reach: 1 });
  { const p = hauntOf('vault-pillars').at(); C.of(K.PALE).box(p.x, FLOOR + 0.02, p.z, 0.74, 0.03, 0.5, p.yaw); void SKEW; }
}
