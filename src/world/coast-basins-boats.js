/* global THREE */
/* The basins' boats (Session 3722). Along the walls lie barges, small craft and one two-masted lugger with her sails out to
   dry: solid, walked on, with rungs up their sides. Two barges go round by themselves, up the first canal, along the cross one,
   down the second and home by the sea; where each is is read off the hour, so all who ask are told the same and nothing is
   saved. A moving one is a `Deck` (world/deck.js): whoever stands on it is carried.
   A boat's own frame: z along it, the bow at -z, the water at y 0 */
import { G } from '../game/ctx.js';
import { rng, clamp, lerp } from '../core/util.js';
import { Deck } from './deck.js';
import { Wake } from '../render/wake.js';
import { Build, C, SURF, pick } from './coast-basins-kit.js';
import { boat as small, HULL } from './hamlet.js';
import { MID } from './coast-basins-plan.js';

const S = SURF, P = Math.PI;
/* half the breadth at t (-1 the bow to 1 the stern) */
const girth = (o, t) => (o.beam / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t < 0 ? 2.6 : 5)), 0.6) * (t > 0 ? 1 - 0.12 * t * t : 1);
const lift = (o, t) => (o.sheer || 0.4) * Math.abs(t) ** 3 * (t < 0 ? 1.3 : 1);
/* a hull into `M`: planked in strakes, tarred below; a deck at `o.deck`, a low side round it */
export function hull(M, o, R) {
  const L = o.len / 2, n = 14, side = o.side || 0.3, ys = [side + o.deck, o.deck - 0.02, o.deck * 0.45, -0.25, -0.85], ws = [1.02, 1, 0.97, 0.84, 0.42], cols = [o.band, pick(R, [C.wood, C.wood2, 0x86684a]), C.tar, C.tar], at = (t, j, s, k = 0) => [s * Math.max(0, girth(o, t) * ws[j] - k), ys[j] + lift(o, t) * (1 - j / 5), t * L];
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n;
    for (const s of [-1, 1]) {
      const F = (p, q, r, u, ka, kb) => (s > 0 ? M.quad(q, p, u, r, ka, ka, kb, kb) : M.quad(p, q, r, u, ka, ka, kb, kb));
      for (let j = 0; j < 4; j++) { M.ink(cols[j], S.wood, 0.1); F(at(a, j + 1, s), at(b, j + 1, s), at(b, j, s), at(a, j, s), 0.86, 1); }
      M.ink(C.wood2, S.wood, 0.08); F(at(b, 1, s, 0.12), at(a, 1, s, 0.12), at(a, 0, s, 0.12), at(b, 0, s, 0.12), 0.75, 0.9); M.ink(o.rail || C.dkwood, S.wood, 0.05); const A = at(a, 0, s, -0.04), B = at(b, 0, s, -0.04), D = at(b, 0, s, 0.17), E = at(a, 0, s, 0.17); if (s > 0) M.quad(A, E, D, B); else M.quad(E, A, B, D);
    }
    M.ink(pick(R, [0xa08a68, 0x94805f, 0xab9672]), S.wood, 0.08).quad(at(a, 1, -1, 0.1), at(b, 1, -1, 0.1), at(b, 1, 1, 0.1), at(a, 1, 1, 0.1));
    if (M.zone) { const w = Math.max(0.3, Math.min(girth(o, a), girth(o, b)) * 0.55 + Math.max(girth(o, a), girth(o, b)) * 0.45), z = ((a + b) / 2) * L, y = o.deck + lift(o, (a + b) / 2) * 0.8; M.sol(0, (y - 1.1) / 2, z, w, (y + 0.9) / 2, L / n, 0, false).floor(0, y, z, w, L / n + 0.02); }
  }
  /* stem, sternpost, rudder */
  M.ink(C.dkwood, S.wood).box(0, o.deck * 0.5 + 0.25, -L - 0.02, 0.09, o.deck * 0.5 + 0.7, 0.13).box(0, o.deck * 0.5 - 0.1, L + 0.1, 0.05, o.deck * 0.5 + 0.8, 0.28); if (!o.wheel) M.bar([0, o.deck + 0.55, L + 0.15], [0.12, o.deck + 0.95, L - 1.5], 0.045);
  return M;
}
/* bow and stern lines to the quay: `s` which side the wall is, `d` how far, at height y */
function ties(M, o, s, d, y = 3.35) { M.ink(C.rope, S.plain, 0.1); for (const k of [-0.72, 0.72]) M.rope([s * girth(o, k) * 0.9, o.deck + 0.35, k * o.len / 2], [s * (o.beam / 2 + d + 0.55), y, k * o.len / 2 * 1.12], 0.028, 0.35); for (const k of [-0.72, 0.72]) post(M, s * (o.beam / 2 + d + 0.62), k * o.len / 2 * 1.12); }
/* what she is made fast to, on the quay */
const post = (M, x, z) => { M.ink(0xb9a884, S.plain, 0.1).cyl(x, 3.06, z, 0.17, 0.15, 0.4, 7, true, false).drum(x, 3.46, z, 0.2, 0.12, 0.1, 7); };
export function crate(M, x, y, z, s, yaw = 0, top = true) { M.ink(pick(M.R, [C.wood, 0x8f6d48, 0x9a7a52]), S.wood, 0.1).blk(x, y + s, z, s, s, s, yaw, top); M.ink(C.wood2, S.wood).box(x, y + 0.06, z, s * 1.04, 0.06, s * 1.04, yaw).box(x, y + s * 2 - 0.06, z, s * 1.04, 0.07, s * 1.04, yaw); }
export function barrel(M, x, y, z, k = 1, top = true) { const h = 0.95 * k; M.ink(pick(M.R, [0x7a5638, 0x86623e, 0x6a4a2e]), S.wood, 0.08).drum(x, y, z, 0.31 * k, 0.38 * k, h / 2, 9, false).drum(x, y + h / 2, z, 0.38 * k, 0.31 * k, h / 2, 9, true); M.ink(C.iron).drum(x, y + h * 0.2, z, 0.362 * k, 0.375 * k, 0.05, 9, false).drum(x, y + h * 0.74, z, 0.375 * k, 0.36 * k, 0.05, 9, false); M.post(x, y, z, 0.37 * k, h, top); }
export function sacks(M, x, y, z, n = 3, yaw = 0) { const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < n; i++) { const u = i < 2 ? (i - 0.5) * 0.72 : 0, v = i < 2 ? 0 : 0.36; M.ink(pick(M.R, [0xc4ad7c, 0xb89c68, 0xd0bc90]), S.cloth, 0.05).lump(x + u * c, y + 0.24 + v, z - u * s, 0.44, 0.27, 0.32, 8, 4, 0.04, yaw + (M.R() - 0.5) * 0.4); } M.sol(x, y + (n > 2 ? 0.42 : 0.24), z, 0.72, n > 2 ? 0.42 : 0.24, 0.32, yaw, true); }
export function coil(M, x, y, z, r = 0.34) { M.ink(C.rope, S.thatch, 0.15); for (let i = 0; i < 3; i++) M.drum(x, y + i * 0.08, z, r - i * 0.02, r - i * 0.02, 0.09, 10, i === 2); }
/* a mast, its yard with a sail furled on it or hanging out to dry; the yard and the head are stood on */
function mast(M, o, z, y, h, yl, set, yaw = 0.25) {
  M.ink(0x8a6a44, S.wood, 0.06).drum(0, y - 0.1, z, 0.17, 0.09, h, 8, true); M.post(0, y, z, 0.2, h - 0.05); M.sol(0, y + h, z, 0.26, 0.05, 0.26, 0, 'high', true);
  if (yl) {
    const yy = y + h * 0.8, c = Math.cos(yaw), s = Math.sin(yaw), Q = (u, v, w = 0) => [u * c + w * s, v, z - 0.24 - u * s + w * c]; M.ink(0x7a5a3a, S.wood).bar(Q(-yl, yy), Q(yl, yy), 0.085).floor(0, yy + 0.09, z - 0.24, yl, 0.2, yaw, true);
    if (set) { const k = 6, foot = y + 2.3; M.ink(o.sail || C.sail, S.cloth, 0.04); for (let i = 0; i < k; i++) { const u0 = -yl * 0.94 + (yl * 1.88 * i) / k, u1 = -yl * 0.94 + (yl * 1.88 * (i + 1)) / k, b = (u) => 0.35 * Math.cos((u / yl) * 1.4), m = (yy + foot) / 2; M.cloth(Q(u0, yy - 0.08), Q(u1, yy - 0.08), Q(u1, m, b(u1) + 0.2), Q(u0, m, b(u0) + 0.2), 0.25); M.cloth(Q(u0, m, b(u0) + 0.2), Q(u1, m, b(u1) + 0.2), Q(u1, foot + 0.2 * Math.abs(i - 2.5), b(u1)), Q(u0, foot + 0.2 * Math.abs(i - 3.5), b(u0)), 0.5); } }
    else { M.ink(o.sail || C.sail, S.cloth, 0.05); for (let i = 0; i < 5; i++) M.bar(Q(-yl * 0.9 + yl * 0.36 * i, yy - 0.16 - (i % 2) * 0.03), Q(-yl * 0.9 + yl * 0.36 * (i + 1), yy - 0.16 - ((i + 1) % 2) * 0.03), 0.14); M.ink(C.rope); for (let i = 0; i < 5; i++) { const p = Q(-yl * 0.72 + yl * 0.36 * i, yy - 0.12); M.box(p[0], p[1], p[2], 0.03, 0.2, 0.18, yaw); } }
    M.ink(C.rope, S.plain); for (const q of [-1, 1]) M.rope(Q(q * yl * 0.95, yy), [0, y + h - 0.2, z], 0.018);
  }
  M.ink(C.tar, S.plain); const w = girth(o, z / (o.len / 2)); for (const q of [-1, 1]) for (const d of [0.5, 1.2]) M.rope([q * w * 0.98, y + 0.25, z + d], [0, y + h * 0.92, z], 0.02);
}
/* what a barge carries: 0 casks, 1 sacks and crates, 2 bales under a cloth, 3 stone blocks, 4 empty, with a cabin at the stern */
function cargo(M, o, k, R) {
  const y = o.deck, L = o.len / 2, z1 = o.cabin === false ? L - 1.5 : L - 4.2;
  if (o.cabin !== false) { M.ink(o.band, S.wood, 0.06).blk(0, y + 0.62, L - 2.9, o.beam * 0.33, 0.62, 1.15); M.ink(0x8a6a4c, S.wood, 0.06).box(0, y + 1.29, L - 2.9, o.beam * 0.33 + 0.14, 0.05, 1.3).floor(0, y + 1.34, L - 2.9, o.beam * 0.33 + 0.1, 1.25); M.ink(C.dkwood, S.wood).box(0.1, y + 0.55, L - 4.06, 0.32, 0.5, 0.03); M.ink(0xb39a6a, S.window).box(-o.beam * 0.33 - 0.01, y + 0.8, L - 2.9, 0.02, 0.17, 0.2).box(o.beam * 0.33 + 0.01, y + 0.8, L - 2.9, 0.02, 0.17, 0.2); M.ink(C.iron).drum(-0.5, y + 1.3, L - 2.4, 0.09, 0.08, 0.6, 7, true); }
  const z0 = -L + 2.6, w = o.beam / 2 - 0.75;
  if (k === 0) for (let z = z0; z < z1; z += 0.95) for (let x = -w; x <= w + 0.01; x += 0.86) { if (R() < 0.78) barrel(M, x, y, z + (R() - 0.5) * 0.08, 1); }
  else if (k === 1) for (let z = z0 + 0.3; z < z1; z += 1.7) for (const s of [-1, 1]) { const q = R(); if (q < 0.4) crate(M, s * w * 0.62, y, z, 0.42 + R() * 0.16, R() * 0.4); else if (q < 0.8) sacks(M, s * w * 0.62, y, z, 3, 0.2 * R()); }
  else if (k === 2) { const m = (z0 + z1) / 2, h = (z1 - z0) / 2; M.ink(pick(R, [0xb4553e, 0xc89a4a, 0x6f8f98]), S.cloth, 0.06); for (let i = 0; i < 6; i++) { const a = m - h + (h * 2 * i) / 6, b = a + h / 3, ha = 1.05 + 0.12 * Math.sin(i * 2.1), hb = 1.05 + 0.12 * Math.sin(i * 2.1 + 2.1); for (const s of [-1, 1]) { const A = [[s * (w + 0.25), y, a], [s * (w + 0.1), y + ha * 0.7, a], [0, y + ha, a]], B = [[s * (w + 0.25), y, b], [s * (w + 0.1), y + hb * 0.7, b], [0, y + hb, b]]; for (let j = 0; j < 2; j++) if (s > 0) M.quad(B[j], A[j], A[j + 1], B[j + 1], 0.85, 0.85, 1, 1); else M.quad(A[j], B[j], B[j + 1], A[j + 1], 0.85, 0.85, 1, 1); } } M.quad([-w - 0.2, y, m - h], [-w - 0.1, y + 0.72, m - h], [w + 0.1, y + 0.72, m - h], [w + 0.2, y, m - h]).quad([w + 0.2, y, m + h], [w + 0.1, y + 0.72, m + h], [-w - 0.1, y + 0.72, m + h], [-w - 0.2, y, m + h]); M.sol(0, y + 0.45, m, w + 0.1, 0.45, h, 0, true); M.ink(C.rope); for (let i = 1; i < 6; i++) M.box(0, y + 1.1, m - h + (h * i) / 3, w * 0.5, 0.02, 0.03); }
  else if (k === 3) for (let z = z0 + 0.4; z < z1; z += 1.25) { const h = 0.3 + R() * 0.12; M.ink(C.stone, S.slab, 0.08).blk((R() - 0.5) * 0.3, y + h, z, w * 0.75, h, 0.5, (R() - 0.5) * 0.1); }
  coil(M, w * 0.5, y, -L + 1.7); if (k !== 0) barrel(M, -w * 0.6, y, -L + 2, 0.8);
}
const BANDS = [0x9a4a38, 0x5f7f8a, 0xc49a4a, 0x6c8064, 0xd8cdb0, 0x4f6a78];

/* ---------------- moored ---------------- 
   [kind, x, z, yaw, which side the wall is (1: the boat's +x), what she carries] */
const N_ = P / 2, Sx = -P / 2;   /* bow to the west; bow to the east */
export const MOORED = [
  ['barge', 560, 56.4, N_, 1, 1], ['barge', 603, 67.5, Sx, 1, 0], ['barge', 640, 56.4, N_, 1, 2], ['small', 531, 68.6, N_, -1], ['small', 612, 55.5, Sx, -1], ['small', 653, 68.4, Sx, 1],
  ['barge', 506.5, 88, 0, -1, 3], ['small', 518.4, 112, P, -1], ['small', 518.5, 184, 0, 1], ['barge', 506.4, 190, 0, -1, 1], ['small', 505.6, 137, P, 1],
  ['barge', 560, 130.4, N_, 1, 2], ['small', 604, 129.6, Sx, -1], ['barge', 645, 141.6, Sx, 1, 1], ['small', 533, 142.5, N_, -1],
  ['lugger', 588.8, 155.4, P, 1], ['small', 616.3, 150, P, -1], ['small', 616.2, 158.8, 0, 1],
  ['barge', 604, 204.4, N_, 1, 0], ['small', 562, 203.6, Sx, -1], ['small', 548, 216.2, Sx, 1], ['small', 571, 216.3, N_, -1], ['small', 598, 216.3, Sx, 1], ['barge', 635, 204.5, N_, 1, 4], ['small', 612, 216.2, N_, -1], ['small', 635, 216.2, Sx, 1],
  ['small', 580, 68.5, N_, -1], ['small', 548, 55.6, Sx, -1], ['small', 584, 142.4, N_, -1], ['small', 624.5, 129.6, Sx, -1], ['small', 518.5, 92, 0, 1], ['small', 505.6, 160, P, 1], ['lugger', 667.2, 192, 0, -1],
  ['small', 650.2, 27.2, -2.62, 1], ['small', 668.2, 180, 0, -1], ['barge', 667.6, 112, 0, -1, 1], ['small', 668.5, 238, P, 1],
];
/* rungs up a boat's side, on the water's: { x, z, nx, nz: out from her, y, deck } */
export const SIDES = [];
export function* moored(M) {
  const R = rng('coast:basins:boats'); M.R = R; let n = 0;
  for (const [kind, x, z, yaw, wall, k] of MOORED) {
    yield;
    const tilt = 0; M.at(x, tilt, z, yaw);
    if (kind === 'small') {
      const len = 5.2 + R() * 1.6, half = (len * HULL.beam) / 2; small(M, { len, band: pick(R, BANDS), gear: R() < 0.6, oars: R() < 0.5, norig: R() < 0.45 }, R); M.ink(C.rope).rope([wall * 0.2, 0.9, -len / 2], [wall * (half + 0.9), z > 214 && z < 217 ? 1.7 : 3.3, -len / 2 - 0.9], 0.02, 0.3); if (z < 214 || z > 217) post(M, wall * (half + 0.95), -len / 2 - 0.9);
      for (let i = -2; i <= 2; i++) M.sol(0, -0.2, i * len * 0.18, half * (1 - 0.13 * i * i), 0.34, len * 0.09, 0, false).floor(0, 0.17, i * len * 0.18, half * (1 - 0.13 * i * i), len * 0.09);
      const [a, b] = M.W(-wall * (half + 0.25), 0.3), [c, d] = M.W(-wall, 0), [e, f] = M.W(0, 0); SIDES.push({ x: a, z: b, nx: c - e, nz: d - f, y: 0.17, in: half + 0.2, rung: -0.2, bare: true, up: 0.35 }); n++; continue;
    }
    const big = kind === 'lugger', o = big ? { len: 17, beam: 4.9, deck: 1.35, side: 0.34, band: 0x9a4a38, sheer: 0.9, wheel: true } : { len: 13 + R() * 2, beam: 3.9, deck: 0.8, band: pick(R, BANDS) }; hull(M, o, R); ties(M, o, wall, kind === 'barge' ? 0.4 : 0.6);
    if (big) { mast(M, o, -3.4, o.deck, 11.5, 3.6, true, 0.3); mast(M, o, 3.6, o.deck, 9.4, 2.9, true, 0.3); M.ink(0x8a6a44, S.wood).bar([0, 1.9, -8.2], [0, 3.1, -12.6], 0.11, 0.07); M.ink(C.wood2, S.wood).blk(0, o.deck + 0.3, 0.2, 1.2, 0.3, 1.3); M.ink(C.rope).rope([0, 3.05, -12.4], [0, 12.6, -3.4], 0.02).rope([0, 12.7, -3.4], [0, 10.5, 3.6], 0.02); coil(M, 1.2, o.deck, -5.4); barrel(M, -1.3, o.deck, 5.6, 0.9); crate(M, 1.0, o.deck, 6, 0.38); }
    else cargo(M, o, k, R);
    /* rungs, hung on her outer side */
    const s = -wall, w = girth(o, 0.12), y = o.deck; M.ink(C.dkwood, S.wood); for (const q of [-1, 1]) M.box(s * (w + 0.06), (y - 1.1) / 2 + 0.15, 0.7 + q * 0.26, 0.03, (y + 1.3) / 2, 0.03); for (let h = -0.9; h < y; h += 0.33) M.box(s * (w + 0.06), h, 0.7, 0.03, 0.03, 0.26);
    const [a, b] = M.W(s * (w + 0.4), 0.7), [c, d] = M.W(s, 0), [e, f] = M.W(0, 0); SIDES.push({ x: a, z: b, nx: c - e, nz: d - f, y, in: 1.1, rung: -0.31 });
    if (!big) { M.ink(C.rope, S.thatch, 0.1); for (const q of [-0.45, 0.4]) M.drum(wall * (girth(o, q) + 0.14), 0.25, q * o.len / 2, 0.16, 0.16, 0.55, 7); }
  }
}

/* ---------------- going round ---------------- */
const ROUND = [[690, MID.c1 - 6], [676, MID.c1 - 0.5], [640, MID.c1], [560, MID.c1], [526, MID.c1], [516.5, MID.c1 + 2.4], [512.4, MID.c1 + 8], [512, 84], [512, 116], [512.4, MID.c2 - 8], [516.5, MID.c2 - 2.4], [526, MID.c2], [580, MID.c2], [640, MID.c2], [676, MID.c2 + 0.5], [690, MID.c2 - 5], [695, MID.c2 - 22], [696, 98], [695, 74]];
const LAPS = 7;   /* in a day: a slow walk's pace */
function round(pts) {   /* an even line through the corners: [x, z] every half metre */
  const n = pts.length, raw = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n], q = (p, r) => { const l = Math.hypot(p[0] - r[0], p[1] - r[1]); return Math.max(Math.sqrt(l), 1e-3); }, t1 = q(a, b), t2 = t1 + q(b, c), t3 = t2 + q(c, d); for (let j = 0; j < 40; j++) { const t = t1 + ((t2 - t1) * j) / 40, w = (u) => { const A1 = ((t1 - t) * a[u] + t * b[u]) / t1, A2 = ((t2 - t) * b[u] + (t - t1) * c[u]) / (t2 - t1), A3 = ((t3 - t) * c[u] + (t - t2) * d[u]) / (t3 - t2), B1 = ((t2 - t) * A1 + t * A2) / t2, B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1); return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1); }; raw.push([w(0), w(1)]); } }
  raw.push(raw[0]); const out = []; let s = 0, len = 0; for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); const step = len / Math.round(len * 2); let k = 0; for (let i = 1; i < raw.length; i++) { const p = raw[i - 1], q = raw[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); while (k * step <= s + l && out.length < Math.round(len * 2)) { const t = (k * step - s) / l; out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]); k++; } s += l; } return { pts: out, len, step };
}
export const PATH = round(ROUND);
export const MOVING = [];
/* where barge `i` is at an hour: x, z, yaw (its bow and its stern each on the line, so she turns as a barge does) */
export function bargeAt(i, hour) {
  const { pts, len, step } = PATH, n = pts.length, s = (((hour / 24) * LAPS + i / 2) % 1) * len, at = (u) => { const f = ((u % len) + len) % len / step, k = Math.floor(f) % n, t = f - Math.floor(f), p = pts[k], q = pts[(k + 1) % n]; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; }, b = at(s + 4.2), a = at(s - 4.2);
  return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) };
}
export function sailing(g) {
  MOVING.length = 0;
  for (let i = 0; i < 2; i++) {
    const R = rng('coast:basins:round:' + i), o = { len: 12.5, beam: 3.5, deck: 0.8, band: BANDS[i * 2], rail: C.dkwood }, D = new Deck('coast:basins:barge:' + i, 'coast', { out: (x, z) => Math.max(Math.abs(x) - 1.75, Math.abs(z) - 6.3), reach: 24, low: 0.7 }), M = new Build(3760 + i, D.body); M.R = R; M.at(0, 0, 0);
    hull(M, o, R); cargo(M, o, i ? 1 : 0, R); M.ink(C.dkwood, S.wood); for (const s of [-1, 1]) { const w = girth(o, 0.12); for (const q of [-1, 1]) M.box(s * (w + 0.06), 0.05, 0.7 + q * 0.26, 0.03, 0.95, 0.03); for (let h = -0.8; h < 0.8; h += 0.33) M.box(s * (w + 0.06), h, 0.7, 0.03, 0.03, 0.26); }
    M.ink(0x8a6a44, S.wood).bar([1.35, 1.3, 4.6], [0.7, 1.55, -5.2], 0.045);   /* her pole, laid along the deck */
    const m = M.mesh('coast:basins:barge:' + i); g.add(m); D.lay(); const w = new Wake((t) => girth(o, t), o.len / 2); g.add(w.group); MOVING.push({ i, deck: D, mesh: m, wake: w, x: 0, z: 0, set: false });
  }
}
let was = null;
export function sail(dt, p, hour) {
  for (const b of MOVING) {
    const q = bargeAt(b.i, hour), jump = !b.set || Math.hypot(q.x - b.x, q.z - b.z) > 3, near = Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 160; if (!near && b.set && !jump && b.idle && (b.skip = (b.skip || 0) + 1) % 6) continue;
    const t = G.t || 0, v = dt > 0 && !jump ? Math.hypot(q.x - b.x, q.z - b.z) / dt : 0; b.idle = !near; b.set = true; b.x = q.x; b.z = q.z; b.deck.set(q.x, 0.025 * Math.sin(t * 0.9 + b.i), q.z, q.yaw, 0.006 * Math.sin(t * 0.7 + b.i), 0.012 * Math.sin(t * 0.8 + 2 * b.i), jump);
    if (near && !jump) b.deck.step(dt); b.mesh.matrix.copy(b.deck.m); b.mesh.matrixWorldNeedsUpdate = true; const f = [-Math.sin(q.yaw), -Math.cos(q.yaw)]; b.wake.update(jump ? 0 : dt, q.x, q.z, q.yaw, q.x - f[0] * 6.2, q.z - f[1] * 6.2, near ? Math.min(v * 2.4, 4) : 0);
  }
}
/* the rungs up the sides of one that moves */
export const rungsOf = (b) => [-1, 1].map((s) => { const D = b.deck, w = 1.75 + 0.4, p = D.world(s * w, 0, 0.7).clone(), q = D.world(s * (w - 1.1), 0.8, 0.7).clone(), c = Math.cos(D.yaw), n = Math.sin(D.yaw); return { x: p.x, z: p.z, nx: s * c, nz: -s * n, y: q.y, in: 1.1, deck: D, s, girth: 1.84, top: 0.8 }; });
