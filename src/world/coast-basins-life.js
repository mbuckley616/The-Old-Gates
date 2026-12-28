/* What stands about the basins (Session 3722): the work of the quays with nobody at it. Cranes, lamps, casks and nets, the
   sailmakers' lines, a hull on the stocks, signs over four shut doors, cats asleep where cats sleep, and the vault's secret.
   A thing one can stand on is solid as it is drawn */
import { rng, lerp, clamp } from '../core/util.js';
import { Build, C, SURF, pick } from './coast-basins-kit.js';
import { barrel, crate, sacks, coil, hull } from './coast-basins-boats.js';
import { TOP, Q, VAULT, TERRACE } from './coast-basins-plan.js';
import { vine } from './coast-basins-walls.js';

const S = SURF, P = Math.PI, WARM = [1, 0.62, 0.28];

/* ---------------- lamps ---------------- */
const LAMPS = [[530, 52.6], [571, 52.6], [612, 52.6], [650, 51], [530, 71.4], [590, 71.4], [634, 71.4], [557, 126.6], [604, 126.6], [650, 126.6], [530, 145.4], [571, 145.4], [636, 145.4], [583.6, 168.4], [620.6, 168.4], [530, 200.6], [566, 200.6], [611, 200.6], [650, 200.6], [502.4, 82], [502.4, 120], [502.4, 160], [522, 185], [522, 84], [659.5, 98], [661, 170], [662.5, 234], [540, 20], [600, 19], [502, 40], [502, 226], [536, 236], [620, 262], [575, 262]];
function lamp(M, x, z, lit) {
  M.at(x, TOP, z).ink(C.iron, S.plain, 0.04).drum(0, 0, 0, 0.17, 0.12, 0.35, 8, true).drum(0, 0.35, 0, 0.065, 0.045, 2.65, 7, false).drum(0, 1.2, 0, 0.09, 0.09, 0.08, 8, true).box(0, 2.72, 0, 0.32, 0.02, 0.02).post(0, 0, 0, 0.14, 3.9);
  M.box(0, 3.02, 0, 0.17, 0.02, 0.17).ink(0xd8c288, S.window, 0.02); M.box(0, 3.27, 0, 0.13, 0.23, 0.13); M.ink(C.iron, S.plain); for (const a of [-1, 1]) for (const b of [-1, 1]) M.box(a * 0.14, 3.27, b * 0.14, 0.016, 0.24, 0.016); M.drum(0, 3.5, 0, 0.27, 0.04, 0.22, 4 * 2, true); lit.push([x, TOP + 3.27, z, ...WARM, 11]);
}
/* ---------------- a treadwheel crane, its arm out along +z over the water ---------------- */
function crane(M, x, z, yaw, load) {
  const R = M.R; M.at(x, TOP, z, yaw); const h = 6.4;
  M.ink(C.cope, S.stone, 0.05).blk(0, 0.2, 0, 1.5, 0.2, 1.5); M.ink(C.dkwood, S.wood, 0.08).drum(0, 0.4, 0, 0.27, 0.22, h, 8, true).post(0, 0.4, 0, 0.27, h, true); for (const s of [[1, 0], [-1, 0], [0, 1], [0, -1]]) M.bar([s[0] * 1.3, 0.4, s[1] * 1.3], [0, 2.7, 0], 0.09);
  /* the arm, which can be run up to its end; its stay; the rope over the wheel at its head */
  const a = [0, 4.7, -1.6], b = [0, 8.7, 6.2]; M.ink(C.wood2, S.wood, 0.06); for (const s of [-1, 1]) M.bar([s * 0.2, a[1], a[2]], [s * 0.2, b[1], b[2]], 0.11); for (let i = 0; i < 16; i++) { const t = i / 15; M.box(0, lerp(a[1], b[1], t) + 0.13, lerp(a[2], b[2], t), 0.32, 0.03, 0.13); }
  M.floor(0, (lx, lz) => lerp(a[1], b[1], clamp((lz + 3.9) / 7.8, 0, 1)) + 0.16, 2.3, 0.36, 3.95, 0, true); M.bar([0, 6.6, 0], [0, 7.2, 3.2], 0.08).bar([0, 2.6, 0], [0, 6.1, 1.6], 0.1); M.ink(C.iron).log(0, b[1] - 0.16, b[2] + 0.12, 0.22, 0.09, 10);
  const y1 = load ? 2.2 : 5.4; M.ink(C.rope).rope([0, b[1] - 0.2, b[2] + 0.34], [0, y1, b[2] + 0.34], 0.03).rope([0, b[1] + 0.05, b[2]], [0, 2.9, -2.1], 0.025); M.ink(C.iron).box(0, y1 - 0.1, b[2] + 0.34, 0.05, 0.14, 0.03).box(0.06, y1 - 0.25, b[2] + 0.34, 0.09, 0.03, 0.03);
  if (load) { M.ink(0xb39a68, S.cloth, 0.08).lump(0, y1 - 1.0, b[2] + 0.34, 0.75, 0.62, 0.75, 9, 5, 0.05); M.ink(C.rope); for (let i = 0; i < 6; i++) { const q = i * P / 3; M.rope([Math.cos(q) * 0.78, y1 - 1.0, b[2] + 0.34 + Math.sin(q) * 0.78], [0, y1 - 0.12, b[2] + 0.34], 0.02).rope([Math.cos(q) * 0.78, y1 - 1.0, b[2] + 0.34 + Math.sin(q) * 0.78], [0, y1 - 1.66, b[2] + 0.34], 0.02); } M.sol(0, y1 - 1.0, b[2] + 0.34, 0.6, 0.62, 0.6, 0, true); }
  /* the wheel men walk in, and its little roof */
  const wy = 2.35, wz = -2.1, r = 1.75; M.ink(C.wood, S.wood, 0.08); for (const s of [-1, 1]) { const X = s * 0.62; for (let i = 0; i < 14; i++) { const p = (i / 14) * P * 2, q = ((i + 1) / 14) * P * 2; M.bar([X, wy + Math.cos(p) * r, wz + Math.sin(p) * r], [X, wy + Math.cos(q) * r, wz + Math.sin(q) * r], 0.075); } for (let i = 0; i < 4; i++) { const p = (i / 4) * P + 0.2; M.bar([X, wy + Math.cos(p) * r, wz + Math.sin(p) * r], [X, wy - Math.cos(p) * r, wz - Math.sin(p) * r], 0.05); } } for (let i = 0; i < 26; i++) { const p = (i / 26) * P * 2; M.bar([-0.62, wy + Math.cos(p) * r, wz + Math.sin(p) * r], [0.62, wy + Math.cos(p) * r, wz + Math.sin(p) * r], 0.045); }
  M.ink(C.iron).log(0, wy, wz, 0.12, 1.1, 8); M.ink(C.dkwood, S.wood); for (const s of [-1, 1]) { M.blk(s * 0.98, 1.2, wz, 0.12, 1.2, 0.14, 0, false); M.blk(s * 0.98, 2.3, wz + 1.95, 0.09, 2.3, 0.09, 0, false).blk(s * 0.98, 2.3, wz - 1.95, 0.09, 2.3, 0.09, 0, false); }
  M.sol(0, wy, wz, 0.72, r, 0.9, 0, false).sol(0, wy, wz, 0.72, 0.9, r, 0, false); M.ink(C.tile, S.wood, 0.12).roof(0, 4.6, wz, 2.2, 1.25, 0.6, P / 2, C.wood2, 0.12); for (const s of [-1, 1]) M.floor(s * 0.65, (lx) => 5.2 - ((s * lx + 0.65) / 1.3) * 0.6 , wz, 0.65, 2.2); M.sol(0, 4.75, wz, 1.2, 0.2, 2.2, 0, false);
}
/* ---------------- small things ---------------- */
function cat(M, x, y, z, yaw, col) { M.at(x, y, z, yaw).ink(col, S.plain, 0.06).lump(0, 0.1, 0, 0.23, 0.11, 0.17, 9, 5).lump(0.17, 0.13, 0.1, 0.085, 0.075, 0.08, 7, 5); for (const s of [-1, 1]) M.tri([0.17 + s * 0.05 - 0.025, 0.19, 0.11], [0.17 + s * 0.05 + 0.025, 0.19, 0.11], [0.17 + s * 0.055, 0.25, 0.1]).tri([0.17 + s * 0.05 + 0.025, 0.19, 0.11], [0.17 + s * 0.05 - 0.025, 0.19, 0.11], [0.17 + s * 0.055, 0.25, 0.1]); M.rope([-0.2, 0.05, 0.04], [0.06, 0.04, 0.2], 0.022, -0.04, 4); }
function nets(M, x, z, yaw, w = 4) { /* on a rail to dry, with its corks */
  M.at(x, TOP, z, yaw).ink(C.grey, S.wood); const n = Math.round(w / 2); for (let i = 0; i <= n; i++) { const u = -w / 2 + (w * i) / n; M.box(u, 0.85, 0, 0.06, 0.85, 0.06); M.bar([u, 0, 0.55], [u, 1.2, 0], 0.045); } M.box(0, 1.7, 0, w / 2 + 0.2, 0.05, 0.05).sol(0, 0.85, 0, w / 2, 0.85, 0.1, 0, 'high');
  M.ink(0x6f5a3a, S.plain, 0.1); const k = Math.round(w * 4); for (let i = 0; i <= k; i++) { const u = -w / 2 + (w * i) / k, d = 1.15 + 0.12 * Math.sin(i * 0.9); M.rope([u, 1.74, 0.07], [u + 0.12, 1.74 - d, 0.2], 0.008); } for (let j = 1; j < 6; j++) M.rope([-w / 2, 1.74 - j * 0.21, 0.09 + j * 0.022], [w / 2, 1.74 - j * 0.21, 0.09 + j * 0.022], 0.008); M.ink(0xc27a44, S.plain); for (let i = 0; i < k; i += 2) M.lump(-w / 2 + (w * i) / k, 1.78, 0.02, 0.07, 0.06, 0.07, 5, 3);
}
function baskets(M, x, z, yaw, fish) { M.at(x, TOP, z, yaw); for (const [u, v] of [[0, 0], [0.75, 0.15], [0.3, 0.72]]) { M.ink(0x8a7448, S.thatch, 0.12).drum(u, 0, v, 0.27, 0.35, 0.34, 9, false); M.ink(fish ? 0xa9b7bd : 0xc9803f, S.plain, 0.25).lump(u, 0.29, v, 0.3, 0.12, 0.3, 8, 4, 0.2); } M.sol(0.35, 0.17, 0.3, 0.6, 0.17, 0.5); }
function handcart(M, x, z, yaw) { M.at(x, TOP, z, yaw).ink(C.wood, S.wood, 0.08).box(0, 0.62, 0, 0.55, 0.04, 0.95).box(-0.55, 0.78, 0, 0.03, 0.16, 0.95).box(0.55, 0.78, 0, 0.03, 0.16, 0.95).bar([-0.45, 0.62, 0.9], [-0.35, 0.3, 2], 0.035).bar([0.45, 0.62, 0.9], [0.35, 0.3, 2], 0.035); for (const s of [-1, 1]) { M.ink(C.wood2, S.wood).log(s * 0.68, 0.48, -0.1, 0.48, 0.04, 12); M.ink(C.iron).log(s * 0.68, 0.48, -0.1, 0.1, 0.09, 7); } M.sol(0, 0.33, 0, 0.75, 0.33, 0.95); sacks(M, 0, 0.66, -0.3, 3); }
function timbers(M, x, z, yaw, l = 3) { M.at(x, TOP, z, yaw); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) M.ink(pick(M.R, [0x9a7a50, 0x8a6a44, 0xa88a5e]), S.wood, 0.1).log(M.R() * 0.3, 0.2 + r * 0.34, (i - (3 - r) / 2) * 0.42, 0.2, l + M.R() * 0.3, 7); M.sol(0, 0.2, 0, l, 0.2, 0.84).sol(0, 0.55, 0, l, 0.16, 0.6).sol(0, 0.88, 0, l, 0.18, 0.4); }
function anchor(M, x, z, yaw) { M.at(x, TOP, z, yaw).ink(0x3e3a36, S.plain, 0.05).bar([0, 0.12, -1.1], [0, 0.5, 0.9], 0.08).bar([-0.75, 0.55, 0.62], [0, 0.12, -1.1], 0.001).bar([-0.7, 0.55, 0.75], [0.7, 0.4, 0.75], 0.06); for (const s of [-1, 1]) { M.bar([0, 0.12, -1.1], [s * 0.55, 0.14, -0.75], 0.07).bar([s * 0.55, 0.14, -0.75], [s * 0.72, 0.2, -0.3], 0.05); } M.sol(0, 0.22, 0, 0.5, 0.22, 1.1); }
/* a sail hung between two poles to dry; the bar it hangs from is a beam to run along */
function sheet(M, x, z, yaw, w, col) { M.at(x, TOP, z, yaw).ink(0x8a6a44, S.wood, 0.06); const h = 5.6; for (const s of [-1, 1]) M.cyl(s * w, 0, 0, 0.12, 0.09, h + 0.3, 7, true, false).bar([s * w, 0, 1.4], [s * w, 2.6, 0.05], 0.05).bar([s * w, 0, -1.4], [s * w, 2.6, -0.05], 0.05); M.bar([-w - 0.3, h, 0], [w + 0.3, h, 0], 0.1).floor(0, h + 0.1, 0, w + 0.3, 0.2, 0, true); M.ink(col, S.cloth, 0.04); const n = 7; for (let i = 0; i < n; i++) { const a = -w * 0.92 + (w * 1.84 * i) / n, b = a + (w * 1.84) / n, f = (u) => 0.22 * Math.sin(u * 1.7), lo = (u) => 1.1 + 0.9 * (u + w) / (2 * w); M.cloth([a, h - 0.1, 0], [b, h - 0.1, 0], [b, h * 0.55, f(b)], [a, h * 0.55, f(a)], 0.2); M.cloth([a, h * 0.55, f(a)], [b, h * 0.55, f(b)], [b, lo(b), f(b) * 1.6], [a, lo(a), f(a) * 1.6], 0.55); } }
/* a line of washing between two points of the world */
function washing(M, a, b, sag = 0.5) { M.at(0, 0, 0).ink(C.rope).rope(a, b, 0.018, sag, 8); const l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], n = Math.floor(l / 0.95); for (let i = 1; i < n; i++) { if (M.R() < 0.22) continue; const t0 = i / n, w = (0.28 + M.R() * 0.36) / l, t1 = Math.min(0.97, t0 + w * 1.1), y = (t) => lerp(a[1], b[1], t) - sag * 4 * t * (1 - t) - 0.02, h = 0.5 + M.R() * 0.6, p = (t, d) => [lerp(a[0], b[0], t), y(t) - d, lerp(a[2], b[2], t)]; M.ink(pick(M.R, [0xe9e2d0, 0xe9e2d0, 0xb4695a, 0x6f8f98, 0xd2b070, 0x8a9a78]), S.cloth, 0.04).cloth(p(t0, 0), p(t1, 0), p(t1, h), p(t0, h), 0.6); } }

/* ---------------- signs over the shut doors ---------------- 
   the board's picture: boxes [x, y, half w, half h, colour] on a board of 1 by 1.1 */
const ART = {
  inn: [[0, -0.02, 0.17, 0.24, 0xe4c878], [0, 0.26, 0.2, 0.07, 0xf4ecd4], [0.26, 0.08, 0.035, 0.1, 0xe4c878], [0.22, 0.17, 0.06, 0.03, 0xe4c878], [0.22, -0.03, 0.06, 0.03, 0xe4c878], [0, 0.1, 0.17, 0.02, 0x8a5a2c], [0, -0.17, 0.17, 0.02, 0x8a5a2c]],
  cask: [[0, 0, 0.17, 0.27, 0xb98448], [0, 0, 0.23, 0.15, 0xb98448], [0, 0.14, 0.215, 0.025, 0x2c2822], [0, -0.14, 0.215, 0.025, 0x2c2822]],
  fish: [[-0.04, 0, 0.2, 0.1, 0xdfe6e4], [-0.04, 0, 0.13, 0.14, 0xdfe6e4], [0.24, 0.09, 0.05, 0.06, 0xdfe6e4], [0.24, -0.09, 0.05, 0.06, 0xdfe6e4], [0.19, 0, 0.04, 0.05, 0xdfe6e4], [-0.16, 0.04, 0.022, 0.022, 0x2c2822]],
  rope: [[0, 0.2, 0.2, 0.05, 0xd9c08a], [0, -0.2, 0.2, 0.05, 0xd9c08a], [0.22, 0, 0.05, 0.19, 0xd9c08a], [-0.22, 0, 0.05, 0.19, 0xd9c08a], [0, 0.08, 0.1, 0.03, 0xd9c08a], [0, -0.08, 0.1, 0.03, 0xd9c08a], [0.1, 0, 0.03, 0.08, 0xd9c08a], [-0.1, 0, 0.03, 0.08, 0xd9c08a], [0.27, -0.28, 0.03, 0.1, 0xd9c08a]],
};
function signs(M, houses, lit) {
  const door = (h) => { const lx = -h.w / 2 + (Math.max(0, h.di) + 0.5) * h.bw; return [h.x + lx * h.cs + h.zf * h.sn, h.z - lx * h.sn + h.zf * h.cs]; }, used = [], find = (store, x, z) => { let b = null, d = 1e9; for (const h of houses) { if (used.includes(h) || h.di < 0 || (h.look === 'store') !== store || (!store && (h.shop || h.stair)) || h.A && store) continue; const q = door(h), e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; b = h; } } used.push(b); return b; }, out = [];
  for (const [art, store, x, z, col] of [['inn', false, 600, 125, 0x3f6072], ['cask', true, 596, 74, 0x6d3a2c], ['fish', true, 556, 198, 0x3f5e6a], ['rope', true, 560, 148, 0x56683f]]) {
    const h = find(store, x, z); if (!h) continue; const lx = -h.w / 2 + (h.di + 0.5) * h.bw, big = art === 'inn' ? 1.35 : 1.15, X = clamp(lx + (h.dw / 2 + 0.65) * (lx > 0 ? -1 : 1), -h.w / 2 + 0.3, h.w / 2 - 0.3), y = 3.5; M.at(h.x, h.F, h.z, h.yaw); const f = h.zf + (h.zs ? h.zs[1] || 0 : 0), z0 = f + 0.35, cz = z0 + 0.55 * big;
    M.ink(C.iron, S.plain).bar([X, y, f], [X, y, z0 + 1.2 * big], 0.03).bar([X, y - 0.5, f], [X, y, f + 0.6], 0.02); const cy = y - 0.12 - 0.55 * big; M.ink(C.dkwood, S.wood).box(X, cy, cz, 0.04, 0.55 * big, 0.5 * big); M.ink(col, S.plain, 0.02).box(X, cy, cz, 0.055, 0.49 * big, 0.44 * big); for (const s of [-1, 1]) M.ink(C.iron).box(X, y - 0.06, cz + s * 0.35, 0.012, 0.08, 0.012);
    ART[art].forEach(([u, v, a, b, c], i) => M.ink(c, S.plain, 0.02).box(X, cy + v * big * 1.15, cz + u * big * 1.15, 0.06 + i * 0.002, b * big * 1.15, a * big * 1.15)); M.sol(X, cy, cz, 0.06, 0.55 * big, 0.5 * big, 0, false);
    const W = (a, b) => [h.x + a * h.cs + b * h.sn, h.z - a * h.sn + b * h.cs]; out.push({ art, h, at: W(lx, h.zf + 1.6) }); if (art === 'inn') { M.ink(C.dkwood, S.wood).blk(-X * 0.6, 0.02, h.zf + 0.75, 0.9, 0.24, 0.2); lit.push([...(() => { const q = W(X, cz); return [q[0], h.F + y - 0.4, q[1]]; })(), ...WARM, 8]); }
  }
  return out;
}

/* ---------------- the yard south of the last street: a ship half built ---------------- */
export const YARD = { x: 602, z: 270.5, len: 26 };
function shipyard(M) {
  const R = M.R, Y = YARD, L = Y.len / 2, keel = 1.35, b = (t) => 3.7 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t < 0 ? 2.4 : 3.6)), 0.6), top = (t) => 4.7 + 1.4 * Math.abs(t) ** 2.4; M.at(Y.x, TOP, Y.z, -P / 2);   /* bow to the sea */
  M.ink(C.wood2, S.wood, 0.08); for (let i = -4; i <= 4; i++) { const z = i * 2.8; for (let k = 0; k < 3; k++) M.box(0, 0.2 + k * 0.38, z, 0.8 - k * 0.15, 0.18, 0.24); M.sol(0, 0.55, z, 0.7, 0.55, 0.24, 0, false); }
  M.ink(0x9a7a50, S.wood, 0.06).box(0, keel, 0, 0.2, 0.22, L * 0.94).floor(0, keel + 0.22, 0, 0.3, L * 0.94, 0, true).sol(0, keel, 0, 0.2, 0.2, L * 0.94, 0, false); M.bar([0, keel, -L * 0.93], [0, top(-1) + 1.4, -L * 1.13], 0.2, 0.16).bar([0, keel, L * 0.93], [0, top(1) + 1.1, L * 1.0], 0.2, 0.18);
  const rib = (t, s, k) => { const w = b(t), u = Math.sin((k * P) / 2) ** 0.8, v = 1 - Math.cos((k * P) / 2); return [s * w * u, keel + 0.2 + (top(t) - keel) * (0.12 * k + 0.88 * v ** 1.15), t * L]; }, n = 17;
  for (let i = 0; i < n; i++) { const t = -0.92 + (1.84 * i) / (n - 1), cut = i > 11 ? 0.62 : 1; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { if ((k + 1) / 6 > cut + 0.01) break; M.ink(pick(R, [0xa8875a, 0x9a7a50, 0xb09266]), S.wood, 0.06).bar(rib(t, s, k / 6), rib(t, s, (k + 1) / 6), 0.1); } }
  /* planked to the turn of the bilge, more of it forward */
  for (let i = 0; i < n - 1; i++) { const a = -0.92 + (1.84 * i) / (n - 1), c = -0.92 + (1.84 * (i + 1)) / (n - 1), m = i < 5 ? 5 : i < 9 ? 4 : i < 14 ? 3 : 2; for (const s of [-1, 1]) for (let k = 0; k < m; k++) { const O = (p) => [p[0] * 1.035 + s * 0.05, p[1] - 0.05, p[2]], A = O(rib(a, s, k / 6)), B = O(rib(c, s, k / 6)), D = O(rib(c, s, (k + 0.96) / 6)), E = O(rib(a, s, (k + 0.96) / 6)); M.ink(pick(R, [0xb8955f, 0xa8875a, 0xc2a26e]), S.wood, 0.1); M.quad(A, B, D, E).quad(B, A, E, D, 0.7, 0.7, 0.7, 0.7); } }
  for (let i = -4; i <= 4; i++) { const t = i / 5; M.sol(0, 1.7, t * L, b(t) * 0.72, 0.9, L / 10, 0, false).sol(0, 3.2, t * L, b(t) * 0.95, 0.7, L / 10, 0, false); }   /* stout enough: one walks round it, not through its side */
  M.ink(0xa08a68, S.wood, 0.1); for (let i = -8; i <= 5; i++) { const t = i / 10; M.box(0, 4.0, t * L, b(t) * 0.95, 0.06, 0.62); } for (let i = -4; i <= 2; i++) { const t = i / 5; M.floor(0, 4.06, t * L, b(t) * 0.95, L / 10 + 0.05); }
  /* the staging both sides, on poles, at two heights, with a ramp up to it: the way up on foot */
  for (const s of [-1, 1]) { M.ink(C.grey, S.wood, 0.1); for (let i = -4; i <= 4; i++) { const z = i * 2.9; M.box(s * 5.6, 2.9, z, 0.08, 2.9, 0.08).box(s * 4.55, 2.2, z, 0.07, 2.2, 0.07).box(s * 5.05, 4.0, z, 0.7, 0.06, 0.07).box(s * 5.05, 2.0, z, 0.7, 0.06, 0.07); M.post(s * 5.6, 0, z, 0.1, 5.75); } for (const [y, z0, z1] of [[4.12, -11.6, 11.6], [2.12, -11.6, s > 0 ? 11.6 : 2]]) { const h = (z1 - z0) / 2, m = (z0 + z1) / 2; for (const u of [-0.32, 0, 0.32]) M.ink(pick(R, [0xa08a68, 0x94805f, 0xab9672]), S.wood, 0.1).box(s * 5.05 + u, y, m, 0.14, 0.035, h); M.floor(s * 5.05, y + 0.035, m, 0.52, h).sol(s * 5.05, y - 0.05, m, 0.5, 0.06, h, 0, false); } M.ink(C.grey, S.wood).box(s * 5.6, 5.0, 0, 0.04, 0.05, 11.7); }
  for (const z of [-9, 3]) { M.ink(0xa08a68, S.wood).box(-4.2, 4.12, z, 0.5, 0.04, 0.4).box(4.2, 4.12, z, 0.5, 0.04, 0.4); for (const s of [-1, 1]) M.floor(s * 4.1, 4.16, z, 0.9, 0.42); }
  const ramp = (x, z0, z1, ya, yb) => { const m = (z0 + z1) / 2, h = Math.abs(z1 - z0) / 2, q = (z) => lerp(ya, yb, (z - z0) / (z1 - z0)); M.ink(0x9a845f, S.wood, 0.1); const Z = [Math.min(z0, z1), Math.max(z0, z1)]; for (const [u0, u1] of [[-0.55, -0.19], [-0.18, 0.18], [0.19, 0.55]]) M.quad([x + u0, q(Z[1]), Z[1]], [x + u1, q(Z[1]), Z[1]], [x + u1, q(Z[0]), Z[0]], [x + u0, q(Z[0]), Z[0]]).quad([x + u1, q(Z[1]) - 0.06, Z[1]], [x + u0, q(Z[1]) - 0.06, Z[1]], [x + u0, q(Z[0]) - 0.06, Z[0]], [x + u1, q(Z[0]) - 0.06, Z[0]], 0.6, 0.6, 0.6, 0.6); for (let i = 1; i < 14; i++) { const z = lerp(Z[0], Z[1], i / 14); M.ink(C.wood2, S.wood).box(x, q(z) + 0.02, z, 0.5, 0.025, 0.035); } M.floor(x, (lx, lz) => q(m + lz), m, 0.55, h); };
  ramp(-5.05, 11.4, 2.0, 0.02, 2.155); ramp(6.25, 11.4, 1.6, 2.155, 4.155); M.ink(0xa08a68, S.wood).box(5.85, 2.12, 11.9, 1.0, 0.035, 0.6).box(5.85, 4.12, 1.2, 1.0, 0.035, 0.6); M.floor(5.85, 2.155, 11.9, 1.0, 0.6).floor(5.85, 4.155, 1.2, 1.0, 0.6); ramp(5.05, 21.4, 12.4, 0.02, 2.155);
  /* greased ways down into the sea: a launching place, and a way out of the water */
  const zs = -(664.4 - Y.x), ze = -(677 - Y.x), q = (z) => lerp(-0.12, -5.1, clamp((z - zs) / (ze - zs), 0, 1)); for (const s of [-1, 1]) M.ink(C.wood2, S.wood, 0.08).bar([s * 1.6, q(zs) + 0.05, zs + 0.2], [s * 1.6, q(ze), ze], 0.2); for (let i = 0; i < 26; i++) { const z = lerp(zs, ze, (i + 0.5) / 26); M.ink(pick(R, [0x8a7656, 0x7a684a]), S.wood, 0.1).box(0, q(z) + 0.1, z, 2.2, 0.06, 0.24); } M.floor(0, (lx, lz) => q((zs + ze) / 2 + lz) + 0.16, (zs + ze) / 2, 2.2, (zs - ze) / 2); for (const s of [-1, 1]) M.ink(C.wood2, S.wood).box(s * 1.6, 0.08, (zs - L) / 2 - 1, 0.18, 0.08, (-zs - L) / 2);
}
/* the rope walk: a long roof on posts, a rope half laid down the middle of it */
export const WALK = { x: 552, z: 279, hx: 19, hz: 2.6 };
function ropewalk(M) {
  const K = WALK, h = 3.1; M.at(K.x, TOP, K.z); for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const u = -K.hx + (K.hx * 2 * i) / 8; M.ink(C.wood2, S.wood, 0.08).blk(u, h / 2, s * K.hz, 0.13, h / 2, 0.13, 0, false).bar([u - 0.7, h - 0.05, s * K.hz], [u, h - 0.8, s * K.hz], 0.05); }
  M.ink(0xb96a44, S.wood, 0.16).roof(0, h, 0, K.hx + 0.5, K.hz + 0.6, 1.5, 0, C.wood, 0.14); for (const s of [-1, 1]) M.floor(0, (lx, lz) => h + 1.5 * (1 - clamp((s * lz + (K.hz + 0.6) / 2) / (K.hz + 0.6), 0, 1)), s * (K.hz + 0.6) / 2, K.hx + 0.5, (K.hz + 0.6) / 2); M.sol(0, h + 0.3, 0, K.hx, 0.4, K.hz * 0.8, 0, false);
  M.ink(C.wood2, S.wood).blk(-K.hx + 1.4, 0.7, 0, 0.18, 0.7, 0.9, 0, false); M.ink(C.wood, S.wood).log(-K.hx + 1.75, 1.1, 0, 0.55, 0.08, 14); M.ink(C.rope); for (const z of [-0.35, 0, 0.35]) M.rope([-K.hx + 1.85, 1.1 + z * 0.5, z], [K.hx - 3.4, 1.0, z * 0.2], 0.03, 0.12, 9); for (let i = 1; i < 6; i++) { const u = -K.hx + 2 + (i * (K.hx * 2 - 6)) / 6; M.ink(C.wood2, S.wood).box(u, 0.42, 0, 0.05, 0.42, 0.05).box(u, 0.86, 0, 0.05, 0.05, 0.55); }
  M.ink(C.wood, S.wood).blk(K.hx - 2.8, 0.45, 0, 0.7, 0.2, 0.45); for (const u of [-9, 1, 10]) coil(M, u, 0, 1.7, 0.42);
}

/* what lies about the yard: small boats hauled out, a saw trestle with its log, planks set up to season, the pitch pot, and
   the low wall that shuts it off from the strand's grass, open in two places */
export const GATES = [[538, 541.4], [618, 624]];
function yardLitter(M) {
  const R = M.R, ashore = (x, z, yaw, o) => { M.at(x, TOP + 0.95, z, yaw); hull(M, { sheer: 0.35, deck: 0.3, ...o }, R); M.at(x, TOP, z, yaw).ink(C.wood2, S.wood, 0.08); for (const k of [-0.5, 0.5]) M.box(0, 0.12, k * o.len / 2, o.beam * 0.5, 0.12, 0.13); for (const k of [-0.25, 0.3]) for (const w of [-1, 1]) M.bar([w * o.beam * 0.62, 0, k * o.len], [w * o.beam * 0.42, 1.05, k * o.len], 0.06); };
  ashore(533, 263, 0.35, { len: 6.4, beam: 1.9, band: 0x4f7488 }); ashore(541.5, 266.5, 0.2, { len: 7.4, beam: 2.1, band: 0xa8432f }); ashore(648, 280, 1.35, { len: 6.8, beam: 2, band: 0x5e7a4e });
  /* the saw trestle: a log up on two frames, half cut into boards, dust under it */
  M.at(565.5, TOP, 261.5, 0.25).ink(C.wood2, S.wood, 0.08); for (const u of [-1.7, 1.7]) { for (const w of [-1, 1]) M.bar([u, 0, w * 0.8], [u, 1.75, w * 0.2], 0.08); M.box(u, 1.62, 0, 0.09, 0.09, 0.55); } M.ink(0xa88a5e, S.wood, 0.1).log(0, 1.98, 0, 0.27, 2.9, 9); M.ink(C.iron).box(0.5, 1.7, 0, 0.02, 0.85, 0.09).box(0.5, 2.6, 0, 0.03, 0.03, 0.35); M.sol(0, 1.1, 0, 2.8, 1.12, 0.4); M.ink(0xd2b27c, S.thatch, 0.1).lump(0.4, 0.02, 0, 1.3, 0.16, 0.8, 9, 4, 0.1);
  /* planks standing on edge against a rail, and lying crossed to dry */
  for (const [x, z, yaw] of [[612, 259.8, 0.06], [574, 281.5, -0.05], [549, 260.8, 0.1]]) { M.at(x, TOP, z, yaw); for (let r = 0; r < 6; r++) { M.ink(pick(R, [0xb09266, 0xa08258, 0xbc9e70]), S.wood, 0.1); for (let i = -2; i <= 2; i++) M.box(r % 2 ? 0 : i * 0.95, 0.09 + r * 0.17, r % 2 ? i * 0.42 : 0, r % 2 ? 2.3 : 0.09, 0.07, r % 2 ? 0.19 : 1.05); } M.sol(0, 0.52, 0, 2.3, 0.52, 1.05); }
  /* the pitch pot on its stones */
  M.at(590.5, TOP, 279.8); M.ink(0x7a746a, S.plain, 0.1); for (let i = 0; i < 6; i++) M.lump(Math.cos(i * 1.05) * 0.62, 0.1, Math.sin(i * 1.05) * 0.62, 0.24, 0.2, 0.2, 6, 4); M.ink(C.iron).drum(0, 0.28, 0, 0.36, 0.5, 0.55, 10, false); M.ink(0x15120f).drum(0, 0.6, 0, 0.44, 0.44, 0.06, 10, true); M.post(0, 0, 0, 0.6, 0.85, true); barrel(M, 1.5, 0, 0.3); barrel(M, 1.7, 0, -0.6, 0.9);
  /* the wall */
  let a = 495; for (const [b, c] of [...GATES, [655, 655]]) { const n = Math.round((b - a) / 5); for (let i = 0; i < n; i++) { const w = (b - a) / n, u = a + w * (i + 0.5), h = 0.43 + R() * 0.05; M.at(u, TOP, 287.2).ink(pick(R, [C.stone, 0xd0be96, 0xdccca6]), S.stone, 0.05).box(0, h - 0.1, 0, w / 2, h + 0.1, 0.24, 0, 0.88); M.ink(C.cope, S.slab, 0.05).box(0, h * 2 + 0.05, 0, w / 2 + 0.01, 0.06, 0.3); M.sol(0, h, 0, w / 2, h + 0.1, 0.27); } for (const x of c > b ? [b, c] : [b]) M.at(x, TOP, 287.2).ink(C.stone, S.plain, 0.05).blk(0, 0.7, 0, 0.32, 0.8, 0.32).ink(C.cope).box(0, 1.56, 0, 0.4, 0.09, 0.4); a = c; }
}
/* the trees on the quays: a clipped plane in a ring of stone, its leaves turned out from a dark middle */
const TREES = [[553, 50.8], [597, 50.8], [640, 50.6], [560, 73.4], [622, 124.4], [595, 124.4], [556, 147.4], [648, 147.6], [642, 199], [600, 199], [582, 170.4], [622, 170.4], [500.6, 66], [500.6, 130], [500.6, 200], [524, 114], [524, 158], [516, 48], [524, 238], [560, 246], [604, 246]];
function tree(M, x, z) {
  const R = M.R, h = 2.5 + R() * 0.5, r = 1.75 + R() * 0.45, y = h + r * 0.8; M.at(x, TOP, z, R() * 6); M.ink(C.cope, S.plain, 0.04); for (let i = 0; i < 8; i++) { const a = (i * P) / 4; M.box(Math.sin(a) * 0.72, 0.09, Math.cos(a) * 0.72, 0.29, 0.1, 0.1, a); }
  M.ink(0x7d6a52, S.plain, 0.1).drum(0, 0, 0, 0.19, 0.14, h, 7, false); M.post(0, 0, 0, 0.22, h); for (let i = 0; i < 4; i++) { const a = i * 1.6 + R(); M.bar([0, h - 0.2, 0], [Math.sin(a) * r * 0.6, y, Math.cos(a) * r * 0.6], 0.08, 0.04); }
  M.ink(0x33421f, S.cloth, 0.1).lump(0, y, 0, r * 0.76, r * 0.6, r * 0.76, 8, 5, 0.12);
  for (let i = 0, n = 150; i < n; i++) { const v = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, w = Math.sqrt(1 - v * v), k = 0.78 + R() * 0.28, X = [w * Math.sin(a), v, w * Math.cos(a)], c = [X[0] * r * k, y + v * r * 0.8 * k, X[2] * r * k], T0 = [Math.cos(a), 0, -Math.sin(a)], B = [X[1] * T0[2] - X[2] * T0[1], X[2] * T0[0] - X[0] * T0[2], X[0] * T0[1] - X[1] * T0[0]], g = 0.24 + R() * 0.16, q = R() * 6, cs = Math.cos(q) * g, sn = Math.sin(q) * g, V = (e, f, o) => [0, 1, 2].map((j) => c[j] + T0[j] * e + B[j] * f + X[j] * o), l = 0.62 + 0.38 * (v * 0.5 + 0.5);
    M.ink(pick(R, [C.leaf, C.leaf2, 0x6d7d3c, 0x5c7034]), S.cloth, 0.2).quad(V(-cs - sn, cs - sn, 0.1), V(-cs + sn, -cs - sn, -0.05), V(cs + sn, sn - cs, 0.1), V(cs - sn, cs + sn, -0.05), l, l, l, l); }
}
/* what climbs the houses: from the paving to over the first windows, at a corner */
function climbers(M, houses) {
  const R = M.R; let k = 0; for (const h of houses) { if (h.arcade || h.di === undefined || R() > 0.3 || k > 13) continue; k++; const s = h.di * 2 > h.w / h.bw ? -1 : 1, H = 4 + R() * 3; M.at(h.x, h.F, h.z, h.yaw); vine(M, R, s * (h.w / 2 - 0.55), H, H, h.zf + 0.02); vine(M, R, s * (h.w / 2 - 1.1), H * 0.8, H * 0.45, h.zf + 0.02); M.ink(0x5f4d38, S.plain).bar([s * (h.w / 2 - 0.5), 0, h.zf + 0.05], [s * (h.w / 2 - 0.6), H * 0.8, h.zf + 0.04], 0.045, 0.02); }
}
/* the shipwrights' shed: open to the south, a bench, a forge for bolts and nails with its soot up the wall, and a dry floor */
export const SHED = { x: 634, z: 261.4, hx: 5, hz: 3.2, h: 3.3 };
function shed(M, lit) {
  const R = M.R, K = SHED, { hx, hz, h } = K; M.at(K.x, TOP, K.z); const board = () => M.ink(pick(R, [0x8f7e62, 0x9c8a6a, 0x84735a, 0xa08c68]), S.wood, 0.1);
  for (let i = 0, n = 26; i < n; i++) { const u = -hx + (2 * hx * (i + 0.5)) / n; board().box(u, h / 2, -hz, hx / n - 0.012, h / 2, 0.05); } for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const v = -hz + (2 * hz * (i + 0.5)) / 16; board().box(s * hx, h / 2, v, 0.05, h / 2, hz / 16 - 0.012); }
  M.sol(0, h / 2, -hz, hx, h / 2, 0.1, 0, false).sol(-hx, h / 2, 0, 0.1, h / 2, hz, 0, false).sol(hx, h / 2, 0, 0.1, h / 2, hz, 0, false);
  M.ink(C.wood2, S.wood, 0.08); for (const u of [-hx, -hx / 3, hx / 3, hx]) M.blk(u, h / 2, hz, 0.12, h / 2, 0.12, 0, false); M.box(0, h - 0.1, hz, hx + 0.2, 0.13, 0.12); for (const u of [-hx / 3, hx / 3]) M.box(u, h - 0.1, 0, 0.1, 0.12, hz);
  M.ink(0xb0603c, S.wood, 0.16).roof(0, h, 0, hx + 0.5, hz + 0.6, 1.7, 0, C.wood, 0.14); for (const s of [-1, 1]) M.floor(0, (lx, lz) => h + 1.7 * (1 - clamp((s * lz + (hz + 0.6) / 2) / (hz + 0.6), 0, 1)), s * (hz + 0.6) / 2, hx + 0.5, (hz + 0.6) / 2);
  M.sol(0, h + 0.3, 0, hx + 0.3, 0.32, hz + 0.1, 0, false).sol(0, h + 0.9, 0, hx * 0.8, 0.35, hz * 0.55, 0, false);
  /* the bench, its vice and what lies on it */
  M.ink(0xa58a60, S.wood, 0.08).blk(-2.7, 0.88, -2.5, 1.9, 0.07, 0.42).ink(C.wood2, S.wood); for (const u of [-4.3, -1.1]) M.box(u, 0.42, -2.5, 0.08, 0.42, 0.36); M.ink(C.iron).box(-3.9, 1.06, -2.2, 0.1, 0.12, 0.1).box(-2.6, 0.98, -2.45, 0.35, 0.02, 0.05, 0.4).box(-1.8, 1.0, -2.6, 0.06, 0.05, 0.14, 0.3); M.ink(C.wood, S.wood).box(-1.8, 1.0, -2.4, 0.02, 0.02, 0.2, 0.3);
  /* the forge: a hearth of stone, a hood, coals, an anvil on its block */
  M.ink(0x8d8474, S.stone, 0.06).blk(3.5, 0.42, -2.35, 1.0, 0.42, 0.7).box(3.5, 1.9, -2.9, 0.8, 1.1, 0.18).box(3.5, h + 0.9, -2.75, 0.42, 1.6, 0.34); M.ink(0x1d1a17, S.plain, 0.2).lump(3.5, 0.86, -2.3, 0.62, 0.12, 0.42, 9, 4, 0.15); M.ink(0xff8a3a, S.window).box(3.5, 0.95, -2.3, 0.2, 0.04, 0.14);
  M.ink(0x2a2521, S.plain, 0.12).quad([2.35, 0.9, -3.135], [4.65, 0.9, -3.135], [4.2, 3.1, -3.135], [2.8, 3.1, -3.135]); M.ink(C.wood2, S.wood).cyl(2.0, 0, -1.3, 0.3, 0.28, 0.55, 9, true); M.ink(C.iron).box(2.0, 0.66, -1.3, 0.13, 0.1, 0.12).box(2.0, 0.8, -1.3, 0.3, 0.06, 0.12);
  coil(M, -4.2, 0, 1.6, 0.4); sacks(M, -3.2, 0, 1.9, 3); crate(M, 4.2, 0, 1.6, 0.42, 0.2); M.ink(0xd8bd88, S.thatch, 0.1).lump(-2.4, 0, -1.4, 1.2, 0.1, 0.6, 9, 4, 0.12);
  lit.push([K.x + 3.5, TOP + 1.2, K.z - 2, 1, 0.5, 0.2, 7]);
}
/* the steaming box, where a plank is made soft enough to bend: a long chest on trestles, fed from an iron boiler */
export const STEAM = { x: 621, z: 281 };
function steamer(M) {
  M.at(STEAM.x, TOP, STEAM.z); M.ink(C.wood2, S.wood, 0.08); for (const u of [-2.6, 0, 2.6]) M.box(u, 0.4, 0, 0.1, 0.4, 0.4); M.ink(0x8a7658, S.wood, 0.1).box(0, 1.1, 0, 3.6, 0.3, 0.34); M.ink(C.iron); for (const u of [-3, -1, 1, 3]) M.box(u, 1.1, 0, 0.04, 0.32, 0.36); M.sol(0, 0.7, 0, 3.6, 0.7, 0.36);
  M.ink(0x7a746a, S.plain, 0.1).box(-4.6, 0.25, 0, 0.62, 0.25, 0.55).ink(C.iron).drum(-4.6, 0.5, 0, 0.42, 0.5, 0.7, 10, true).bar([-4.4, 1.15, 0], [-3.5, 1.15, 0], 0.07); M.post(-4.6, 0, 0, 0.66, 1.2, true); M.ink(0xb09266, S.wood, 0.1).box(3.9, 1.05, 0.05, 1.1, 0.05, 0.14);
}
/* patches where the plaster has come off the houses and the wall shows, and the damp that climbs from the paving */
function wear(M, houses) {
  const R = M.R; for (const h of houses) { if (h.di === undefined) continue; for (const s of [-1, 1]) { if (R() < 0.45 || h.arcade) continue; M.at(h.x, h.F, h.z, h.yaw); const X = s * (h.w / 2 - 0.42), y = 0.9 + R() * 4.6, a = 0.22 + R() * 0.16, b = 0.35 + R() * 0.7, z = h.zf + 0.035, n = 9, P0 = []; for (let i = 0; i < n; i++) { const t = (i / n) * P * 2, k = 0.7 + R() * 0.4; P0.push([X + Math.cos(t) * a * k, y + Math.sin(t) * b * k, z]); }
    M.ink(pick(R, [0xa9835c, 0x9f7a58, 0xb59a72]), S.stone, 0.06); for (let i = 0; i < n; i += 2) M.quad([X, y, z], P0[i], P0[(i + 1) % n], P0[(i + 2) % n]); } }
}
/* ---------------- everywhere ---------------- */
export function* life(M, houses) {
  const R = rng('coast:basins:life'), lit = []; M.R = R;
  for (const [x, z] of LAMPS) lamp(M, x, z, lit);
  crane(M, 604.5, 72.4, P, true); crane(M, 646, 126, 0, false); crane(M, 552, 200.4, 0, false); crane(M, 657.5, 108, P / 2, true);
  const spill = [[566, 51.6, 0], [608, 51.5, 0.1], [549, 72.6, P], [614, 72.8, P], [560, 126.2, 0], [634, 125.9, 0.1], [548, 146, P], [628, 146.2, P], [596, 200.6, 0], [634, 200.3, 0], [501.6, 109, P / 2], [502, 176, P / 2], [522.8, 181, -P / 2], [660, 84, P / 2], [661.4, 160, P / 2], [662, 188, P / 2], [662.6, 226, P / 2], [644, 32, 0.6], [608, 18, 0.3]];
  spill.forEach(([x, z, yaw], i) => { M.at(x, TOP, z, yaw); const k = i % 5; if (k === 0) { barrel(M, 0, 0, 0); barrel(M, 0.85, 0, 0.1); barrel(M, 0.4, 0, -0.75); barrel(M, 0.42, 0.95, -0.2, 0.9); crate(M, -1.1, 0, -0.2, 0.42, 0.2); } else if (k === 1) { crate(M, 0, 0, 0, 0.55, 0.1); crate(M, 1.25, 0, -0.1, 0.5, -0.2); crate(M, 0.1, 1.1, 0, 0.4, 0.5); sacks(M, -1.5, 0, 0, 3, 0.2); } else if (k === 2) { sacks(M, 0, 0, 0, 3, 0.1); sacks(M, 1.6, 0, -0.2, 3, -0.3); coil(M, -1.2, 0, 0.2); } else if (k === 3) { crate(M, 0, 0, 0, 0.62, 0); barrel(M, 1.2, 0, 0); barrel(M, 1.4, 0, -0.85); coil(M, -1.1, 0, 0); } else { baskets(M, x, z, yaw, i % 2); M.at(x, TOP, z, yaw); barrel(M, -1.2, 0, 0); } });
  yield; nets(M, 584, 201, P, 3.2); nets(M, 663, 206 - 12, P / 2, 5); nets(M, 502.2, 142, P / 2, 5); nets(M, 636, 24, 0.4, 5); nets(M, 640, 256, 0, 6); nets(M, 664 - 1.6, 246, P / 2, 5);
  baskets(M, 660.6, 200.5, 0.4, true); baskets(M, 503.4, 146.6, 1, true); handcart(M, 572, 98, 1.4); handcart(M, 610, 174, -1.7); handcart(M, 625, 262, 2.6); handcart(M, 508, 24, 1.1); anchor(M, 505, 44, 0.5); anchor(M, 655, 262, 1.9); anchor(M, 562, 24.6, 1.3);
  sheet(M, 510, 268, 0.12, 4.4, C.sail); sheet(M, 521, 274, 0.12, 4.4, 0xb8674a); sheet(M, 509, 279.5, 0.12, 4.4, 0xe0cfa4);
  timbers(M, 583, 263.5, 0.05, 3.2); timbers(M, 575, 268, 0.1, 2.6); timbers(M, 636, 281, 0, 3.4); shipyard(M); ropewalk(M); yardLitter(M); for (const [x, z] of TREES) tree(M, x, z); climbers(M, houses); wear(M, houses); shed(M, lit); steamer(M); for (const [x, z, a] of [[556, 268.5, 0.1], [578, 274, 0.25], [628, 276.2, 0.04], [528, 271, 1.4]]) timbers(M, x, z, a, 3); for (const [x, z, a] of [[566, 263, 1.5], [597, 262.4, 1.1], [619, 262, 1.3], [588, 283, 1]]) { for (let i = 0; i < 46; i++) { const t = R() * 7, d = Math.sqrt(R()) * a, u = R() * 6; M.at(x + Math.cos(t) * d, TOP, z + Math.sin(t) * d * 0.7, u).ink(pick(R, [0xd8bd88, 0xc8aa74, 0xe0c898]), S.plain, 0.1).box(0, 0.015, 0, 0.05 + R() * 0.09, 0.015, 0.02); } }; { const Rr = R; for (const [x, z] of [[570, 48.6], [618, 74.6], [543, 123], [610, 149.4], [574, 196], [638, 197], [499, 96], [500, 154], [526, 178], [654, 90], [655, 210]]) { M.at(x, TOP, z, Rr() * 6); sacks(M, 0, 0, 0, 2 + (Rr() * 2 | 0)); } } M.at(0, 0, 0);
  yield; /* washing over the terraces' arches and between the poles of the high one */
  for (const [z0, z1, x, y] of [[46, 56, 490.4, 15.2], [66, 77, 490.4, 15.2], [146, 158, 490.2, 15.2], [176, 187, 484.6, 25.2], [70, 82, 484.6, 25.2], [204, 214, 490.4, 15.2]]) { for (const z of [z0, z1]) M.at(x, y - 3.2, z).ink(C.grey, S.wood).cyl(0, 0, 0, 0.07, 0.05, 3.3, 6, true, false); washing(M, [x, y, z0], [x, y, z1], 0.45); }
  yield; /* pots of green and benches on the terraces; a trellis with a vine over a table on the bastion */
  for (let z = 32; z < 280; z += 8.5 + R() * 4) { if (z > 232 && z < 262) continue; for (const [x, y, s] of [[488, 12.06, 1], [483.4, 22.06, 1]]) { if (R() < 0.35) continue; M.at(x + R() * 0.8, y, z + R() * 3, R() * 6); if (R() < 0.5) { M.ink(0xb4623c, S.plain, 0.08).cyl(0, 0, 0, 0.3, 0.42, 0.62, 9, true); M.ink(pick(R, [C.leaf, C.leaf2, 0x7d8a4a]), S.cloth, 0.3).lump(0, 1.05, 0, 0.62, 0.6, 0.62, 8, 5, 0.18); } else { M.ink(C.cope, S.plain).blk(0, 0.24, 0, 0.8, 0.24, 0.22); } } }
  { M.at(487, 12.06, 9); for (const a of [-2.4, 0, 2.4]) for (const b of [-3, 0, 3]) M.ink(C.grey, S.wood).cyl(a, 0, b, 0.1, 0.08, 2.7, 6, true, false); M.ink(C.wood2, S.wood); for (const a of [-2.4, 0, 2.4]) M.box(a, 2.75, 0, 0.07, 0.07, 3.5); for (let b = -3.3; b <= 3.31; b += 0.82) M.box(0, 2.88, b, 2.9, 0.05, 0.05); M.floor(0, 2.94, 0, 2.9, 3.4).sol(0, 2.8, 0, 2.8, 0.08, 3.4, 0, false); for (let i = 0; i < 150; i++) { const a = (R() - 0.5) * 5.9, b = (R() - 0.5) * 7, s = 0.2 + R() * 0.2, y = 2.96 + R() * 0.12; M.ink(pick(R, [C.leaf, C.leaf2, 0x7d8a4a, 0x8a8f4a]), S.cloth, 0.3).quad([a - s, y, b + s], [a + s, y + 0.06, b + s * 0.8], [a + s * 0.8, y, b - s], [a - s, y - 0.05, b - s * 0.7]).quad([a - s, y - 0.05, b - s * 0.7], [a + s * 0.8, y, b - s], [a + s, y + 0.06, b + s * 0.8], [a - s, y, b + s], 0.55, 0.55, 0.55, 0.55); } M.ink(C.wood, S.wood).blk(0, 0.72, 0, 0.5, 0.05, 1.3, 0, true).box(0, 0.36, 0, 0.08, 0.36, 0.9); for (const s of [-1, 1]) M.ink(C.wood2, S.wood).blk(s * 0.95, 0.22, 0, 0.18, 0.22, 1.2); lit.push([487, 14.3, 9, ...WARM, 9]); M.ink(C.iron).box(0, 2.45, 0, 0.012, 0.28, 0.012).ink(0xd8c288, S.window).box(0, 2.06, 0, 0.11, 0.15, 0.11).ink(C.iron).drum(0, 2.2, 0, 0.18, 0.03, 0.12, 8, true); }
  yield; /* cats: on a warm bollard, a boat's cover, a parapet, a sill, a heap of nets */
  for (const [x, y, z, yaw, c] of [[571.6, TOP + 0.95, 200.8, 0.5, 0x2b2826], [540.8, 5.92, 128.2, 1.8, 0xc98a4a], [487, 22.88, 60, 1.2, 0x9a948a], [493.05, 12.88, 88, 1.6, 0xc98a4a], [651.3, TOP, 124.5, 2.4, 0xe4dccb], [602.6, TOP, 169.2, 0.6, 0x57514a], [488.2, 12.88, 10.5, 2, 0x2b2826], [552.6, TOP + 0.02, 279.8, 0.2, 0xd8cfc0]]) cat(M, x, y, z, yaw, c);
  const doors = signs(M, houses, lit); yield;
  /* what gives the vault away: green over its mouth, a rope running in */
  M.at(580, 0, 202).ink(C.leaf); for (const u of [-1.7, 1.75]) { M.at(580, 0, 202); vine(M, R, u, 2.7, 1.9, 0.02); } for (const u of [-0.8, 0.1, 0.9]) vine(M, R, u, 2.6, 1.0, 0.02); M.at(0, 0, 0).ink(C.rope).rope([581.9, 1.5, 202.12], [580.9, 0.35, 200.6], 0.03, 0.15).rope([580.9, 0.35, 200.6], [581.4, 0.55, 197.2], 0.03, 0.18);
  return { lit, doors };
}
/* what lies in the vault: a skiff, goods nobody paid the toll on, a lamp, and the chest */
export const CHEST = { id: 'coast:basins:vault', x: 582.1, z: 192.6, yaw: Math.PI, reach: 1 };
export function hoard(M, lit) {
  const V = VAULT, y = V.ledge; M.R = rng('coast:basins:hoard'); M.at(580, 0, 0);
  crate(M, -2.7, y, 191.4, 0.5, 0.1); crate(M, -1.6, y, 191.2, 0.45, -0.15); crate(M, -2.6, y + 1, 191.4, 0.36, 0.4); barrel(M, -0.3, y, 191.1, 0.95); sacks(M, -2.9, y, 193.3, 3, P / 2); coil(M, 0.9, y, 194.2, 0.36); M.ink(0x7a3a44, S.cloth, 0.05).log(0.55, y + 0.16, 191.15, 0.15, 0.5, 8).log(0.5, y + 0.42, 191.1, 0.14, 0.48, 8); M.sol(0.55, y + 0.28, 191.15, 0.5, 0.28, 0.2);
  M.ink(C.iron).box(1.2, 2.05, 191, 0.012, 0.25, 0.012).ink(0xd8c288, S.ember).box(1.2, 1.66, 191, 0.1, 0.14, 0.1).ink(C.iron).drum(1.2, 1.8, 191, 0.16, 0.03, 0.1, 8, true).box(1.2, 1.5, 191, 0.12, 0.02, 0.12); lit.push([581.2, 1.66, 191.2, ...WARM, 9]);
}
