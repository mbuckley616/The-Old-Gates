/* The great stair of the Mark, what stands along it (Session 4024): the beasts at each flight's foot and the fires before them, its banners, the snow lying against its walls, and the two carved gates. The
   steps themselves are the kit's (world/mark-kit.js, `D.stair`), as `STAIRS` has them. The frame is mark-street-draw.js's */
import { STAIRS } from './mark-plan.js';
import { M, SNOW, TIMBER, STONE, IRON, GOLD, at, deck, edge, lerp, cutout, BEASTS, OF, banner, logs, icicle } from './mark-street-draw.js';
import { FLAGS } from './mark-street-fires.js';

const PI = Math.PI;
export const FLIGHT = Object.fromEntries(STAIRS.filter((t) => !t.side).map((t) => [t.k, t]));
export function flight(S, k, out) {
  const { b, t, K, r } = S, f = FLIGHT[k], y = deck(k), H = f.y1 - f.y0, len = f.w0 - f.w1, up = (z) => f.y0 + 0.12 + H * (f.w0 - z) / len, z0 = f.w0;
  for (const q of [-1, 1]) {
    /* a block at the wall's foot with the terrace's beast on it, looking out over the water; and before it a bowl of fire on a pillar */
    const x0 = Math.min(q * 8.46, q * 10.15), x1 = Math.max(q * 8.46, q * 10.15), xm = q * 9.3, h = y + 2.5; b.ink(STONE[1], M.block, 0.02).box(x0, x1, y - 0.2, h, z0 - 2.9, z0 - 0.1, 63, 0.75).ink(0x7a7e86, M.plain, 0.03).box(x0 - 0.12, x1 + 0.12, h, h + 0.24, z0 - 3.02, z0 + 0.02, 63).box(x0 - 0.1, x1 + 0.1, y - 0.1, y + 0.4, z0 - 3.0, z0, 63).ink(SNOW, M.snow, 0).box(x0 - 0.08, x1 + 0.08, h + 0.24, h + 0.38, z0 - 2.98, z0 - 0.02, 63); K.hard(x0 - 0.1, x1 + 0.1, y - 0.5, h + 0.24, z0 - 3.02, z0); K.hold(x0, x1, z0 - 3, z0, h + 0.38);
    const poly = BEASTS[OF[k]], low = Math.min(...poly.flat().map((p) => p[1])); cutout(b, poly, xm, h + 0.34 - low * 1.35, z0 - 1.5, { k: 1.35, dir: -PI / 2, th: 0.2, col: k === 5 ? 0x33302e : k === 2 ? 0x5a6a72 : TIMBER[2] });
    /* a carved face on the block: a band of gold and one of knots */
    t.ink(TIMBER[4], M.carved, 0.03).box(x0 + 0.12, x1 - 0.12, y + 1.0, y + 1.9, z0 - 0.16, z0 - 0.02, 61);
    const bx = q * 9.75, bz = z0 + 1.5; b.ink(STONE[3], M.rubble, 0.04).drum(bx, y - 0.1, bz, 0.58, 0.42, 1.25, 8).ink(0x7a7e86, M.plain).drum(bx, y + 1.15, bz, 0.52, 0.56, 0.16, 8).ink(IRON, M.iron).drum(bx, y + 1.31, bz, 0.3, 0.72, 0.42, 10, false); logs(S, bx, y + 1.5, bz, 0.56); t.ink(IRON, M.iron).drum(bx, y + 1.7, bz, 0.74, 0.74, 0.07, 10, false); K.round(bx, bz, 0.6, y - 0.2, y + 1.95); { const [X, Z] = at(bx, bz); out.fires.push({ x: X, y: y + 2.0, z: Z, r: 0.75 }); }
    /* its banners, up the wall */
    const n = k === 6 ? 5 : 3; for (let i = 0; i < n; i++) { const z = z0 - lerp(6.5, len - 2.5, i / (n - 1)), Y = up(z), x = q * 8.79; b.ink(TIMBER[0], M.grain).box(x - 0.11, x + 0.11, Y + 0.5, Y + 7.6, z - 0.11, z + 0.11, 63).ink(GOLD, M.iron).drum(x, Y + 7.6, z, 0.14, 0, 0.6, 6); b.ink(TIMBER[0], M.grain).beam(x, Y + 7.1, z, x + q * 1.9, Y + 7.1, z, 0.07); banner(S, x + q * 1.05, Y + 7.0, z, 0.8, 4.2, FLAGS[k], i % 2 ? null : OF[k], { pole: false }); banner(S, x + q * 1.05, Y + 7.0, z - 0.04, 0.8, 4.2, FLAGS[k], null, { pole: false }); K.hard(x - 0.13, x + 0.13, Y + 0.5, Y + 7.6, z - 0.13, z + 0.13); }
    /* snow swept to the sides and left there: a bank a foot deep, thinning in toward the feet */
    const m = Math.round(H / 0.3); for (let i = 0; i < m; i += 3) { const w = 0.7 + 0.5 * Math.sin(i * 0.37 + q + k) + 0.35 * r(), za = z0 - len * i / m, zb = z0 - len * Math.min(m, i + 3) / m, ya = up(za) + 0.25, yb = up(zb) + 0.2, xa = q * 8.4, xb = q * (8.4 - w); b.ink(SNOW, M.snow, 0.01); const Q = [[xa, ya + 0.42, za], [xb, ya - 0.05, za], [xb, yb - 0.05, zb], [xa, yb + 0.42, zb]]; q > 0 ? b.quad(...Q[1], ...Q[0], ...Q[3], ...Q[2], 0.97, 1) : b.quad(...Q[0], ...Q[1], ...Q[2], ...Q[3], 0.97, 1); const e = [[xb, ya - 0.05, za], [xa, ya + 0.42, za], [xa, ya - 0.3, za], [xb, ya - 0.3, za]]; b.two(...e[3], ...e[2], ...e[1], ...e[0]); }
  }
}
/* a gate over the stair's foot, of two trunks and a beam, carved and gilt, a ship's prow at either end: at the bottom of the street, and where the captains' own flight begins */
export function gate(S, k) {
  const { b, t, K, r } = S, y = deck(k), z = FLIGHT[k].w0 + 5.2, X = 10.4, T = y + 9.6; for (const q of [-1, 1]) { b.ink(TIMBER[1], M.carved, 0.02).box(q * X - 0.52, q * X + 0.52, y + 0.9, T, z - 0.52, z + 0.52, 63).ink(STONE[1], M.block).box(q * X - 0.95, q * X + 0.95, y - 0.2, y + 0.9, z - 0.95, z + 0.95, 63).ink(SNOW, M.snow, 0).box(q * X - 0.92, q * X + 0.92, y + 0.9, y + 1.02, z - 0.92, z + 0.92, 63); for (const h of [2.4, 5.2, 8.0]) b.ink(GOLD, M.iron).box(q * X - 0.57, q * X + 0.57, y + h, y + h + 0.16, z - 0.57, z + 0.57, 63); K.hard(q * X - 0.95, q * X + 0.95, y - 0.3, y + 1.0, z - 0.95, z + 0.95); K.hard(q * X - 0.52, q * X + 0.52, y + 0.9, T, z - 0.52, z + 0.52); b.ink(TIMBER[0], M.grain).beam(q * X, T - 3.0, z, q * (X - 3.4), T - 0.1, z, 0.22); }
  b.ink(TIMBER[0], M.carved, 0.02).box(-X - 1.2, X + 1.2, T, T + 0.85, z - 0.45, z + 0.45, 63).box(-X + 1.4, X - 1.4, T + 1.7, T + 2.2, z - 0.3, z + 0.3, 63); for (const x of [-6, -2, 2, 6]) b.box(x - 0.2, x + 0.2, T + 0.85, T + 1.7, z - 0.22, z + 0.22, 63); b.ink(SNOW, M.snow, 0).box(-X - 1.2, X + 1.2, T + 0.85, T + 1.05, z - 0.42, z + 0.42, 63).box(-X + 1.4, X - 1.4, T + 2.2, T + 2.4, z - 0.3, z + 0.3, 63);
  /* the ends of the beam rise and curl over, as a prow does */
  for (const q of [-1, 1]) { let p = [q * (X + 1.0), T + 0.4]; for (const [dx, dy, R] of [[1.4, 1.0, 0.34], [2.1, 2.5, 0.28], [2.0, 3.9, 0.23], [1.3, 4.7, 0.2], [0.6, 4.4, 0.17]]) { const n = [q * (X + 1.0 + dx), T + 0.4 + dy]; b.ink(TIMBER[2], M.carved, 0.02).beam(p[0], p[1], z, n[0], n[1], z, R); p = n; } }
  const P = BEASTS[OF[k]], low = Math.min(...P.flat().map((p) => p[1])); cutout(b, P, 0, T + 2.35 - low * 1.7, z, { k: 1.7, th: 0.2, col: GOLD }); for (const q of [-1, 1]) banner(S, q * 7.2, T - 0.15, z + 0.1, 0.75, 4.0, FLAGS[k], OF[k], { pole: false }); for (let i = 0; i < 12; i++) icicle(S, lerp(-X, X, (i + r()) / 12), z + 0.4, T - lerp(0.4, 1.5, r()), T + 0.05, 0.01, 0.07, 4, 2, i); K.hard(-X - 1.2, X + 1.2, T, T + 0.85, z - 0.45, z + 0.45); K.hold(-X - 1.2, X + 1.2, z - 0.45, z + 0.45, T + 1.0);
}
void edge;
