// How one gets up on to the blue ice (Session 3874). Its shelf can be got on to out of the water at one end and nowhere else, where it runs down under the sea, and from a
// ship's deck that end was one more white edge. Whoever slept in the lee of it (`camp`, world/seaice-live.js) came ashore there, and this is what they did: hauled their boat
// out on the slope, made her line fast to a spar let into the ice, cut the way they walked into steps, and strewed it with the ash of their fire so as not to slip.
//   In the ice's own numbers (world/seaice.js), and lying on the same slope its shelf is made by.
import { Mesher, SURF } from './kit.js';
import { iceAt } from './seaice.js';
import { rng } from '../core/util.js';

/* her keel's line: which way she lies (up the slope, a little across it), her middle, and how far she has gone over on her side */
export const BOAT = { x: -31.2, z: 55.2, yaw: 0.16, tip: 0.34, L: 2.7 }, POST = [-19.6, 53.6];
/* the way they walked, from the water to the fire */
const PATH = [[-37.6, 60.4], [-34, 60.6], [-30, 60], [-26, 59], [-21.6, 57.8], [-16.6, 56.6], [-11, 55.4], [-5.4, 54.6], [0.2, 54.2]];
const TAR = [0x4a3a2b, 0x55432f, 0x3f3227], ASH = [0x7d7f7c, 0x92948f, 0x666864];
const y0 = (x, z) => Math.max(iceAt(x, z), -1.2);
const beam = (M, a, b, w, h = w) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, k = Math.hypot(d[0], d[2]) || 1e-3, s = [-d[2] / k * w / 2, 0, d[0] / k * w / 2], u = [-d[0] * d[1] / k / l * h / 2, k / l * h / 2, -d[2] * d[1] / k / l * h / 2]; const c = (p, i, j) => [p[0] + s[0] * i + u[0] * j, p[1] + s[1] * i + u[1] * j, p[2] + s[2] * i + u[2] * j], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const m = q[i], n = q[(i + 1) % 4]; M.quad(c(a, ...m), c(b, ...m), c(b, ...n), c(a, ...n)); } M.quad(c(a, -1, -1), c(a, -1, 1), c(a, 1, 1), c(a, 1, -1)); M.quad(c(b, 1, -1), c(b, 1, 1), c(b, -1, 1), c(b, -1, -1)); };

/* a place of the boat's in the ice's numbers: across her, up, and along her, bow first */
function boatFrame() {
  const { x, z, yaw, tip, L } = BOAT, c = Math.cos(yaw), s = Math.sin(yaw), a = y0(x - c * L * 0.8, z - s * L * 0.8), b = y0(x + c * L * 0.8, z + s * L * 0.8), rise = Math.atan2(b - a, L * 1.6), cr = Math.cos(rise), sr = Math.sin(rise), ct = Math.cos(tip), st = Math.sin(tip), y = (a + b) / 2 + 0.1;
  return (u, v, w) => { const U = u * ct - v * st, V = u * st + v * ct, W = w * cr - V * sr, H = w * sr + V * cr; return [x + W * c - U * s, y + H, z + W * s + U * c]; };
}
export function wayUp() {
  const M = new Mesher(3874), R = rng('sea:ice:way'), P = boatFrame(), L = BOAT.L, N = 12, S = 6;
  const half = (s) => 0.92 * Math.pow(Math.max(0, 1 - Math.abs(s / L) ** 2.3), 0.72) + 0.03, sheer = (s) => 0.76 + 0.3 * (s / L) ** 2, at = (i, j, d) => { const s = -L + 2 * L * i / N, k = j / S * 2 - 1, r = half(s) - d, keel = 0.3 * (s / L) ** 4; return P(Math.sin(k * 1.35) / Math.sin(1.35) * r, keel + d + (sheer(s) - keel) * (1 - Math.cos(k * 1.5)) / (1 - Math.cos(1.5)), s); };
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { M.ink(TAR[(j + (i >> 2)) % 3], SURF.wood, 0.12); M.quad(at(i, j, 0), at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0)); M.ink(0x6d5a45, SURF.wood, 0.12); M.quad(at(i + 1, j, 0.05), at(i + 1, j + 1, 0.05), at(i, j + 1, 0.05), at(i, j, 0.05)); }
  M.ink(0x33291f, SURF.wood, 0.1); for (let i = 0; i < N; i++) { beam(M, at(i, S / 2, -0.04), at(i + 1, S / 2, -0.04), 0.08, 0.1); for (const j of [0, S]) beam(M, at(i, j, 0.02), at(i + 1, j, 0.02), 0.09, 0.07); }
  for (const s of [-1.2, 0.2, 1.5]) { const h = half(s) - 0.04; beam(M, P(-h, 0.52, s), P(h, 0.52, s), 0.24, 0.05); }
  /* her mast is still stepped, and the sail she came under is frozen to it as it hung */
  M.ink(0x5b4a38, SURF.wood, 0.08); beam(M, P(0, 0.1, 0.55), P(0.05, 4.7, 0.42), 0.11); beam(M, P(-0.05, 3.9, 0.2), P(0.16, 3.0, -1.9), 0.07);
  const sail = (u, v) => P(0.03 + 0.1 * u + 0.16 * Math.sin(v * 9 + u * 4) * (0.3 + v), (3.8 - 0.86 * u) - v * (2.5 - 0.9 * u - 0.35 * Math.abs(Math.sin(u * 7 + 1))), 0.18 - 2.0 * u + 0.12 * Math.sin(v * 5)); for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { M.ink((i + j) % 5 ? 0xb8ad93 : 0xa1967e, SURF.cloth, 0.08); M.cloth(sail(i / 8, j / 6), sail((i + 1) / 8, j / 6), sail((i + 1) / 8, (j + 1) / 6), sail(i / 8, (j + 1) / 6), 0); }
  M.ink(0x8a764e, SURF.cloth, 0.1); beam(M, P(0.05, 4.6, 0.42), P(0, 0.95, L - 0.1), 0.025); for (const e of [-1, 1]) beam(M, P(0.05, 4.4, 0.42), P(e * 0.86, 0.72, -0.3), 0.022);
  /* her line, from her stem up to the spar they drove into the ice, with the slack lying where it fell; and an oar laid by */
  { const [px, pz] = POST, h = y0(px, pz); M.ink(0x5b4a38, SURF.wood, 0.1); beam(M, [px + 0.12, h - 0.5, pz], [px - 0.1, h + 1.05, pz + 0.05], 0.15); M.ink(0x8a764e, SURF.cloth, 0.12); let q = P(0, 0.9, L); const a = q; for (let i = 1; i <= 14; i++) { const f = i / 14, x = a[0] + (px - a[0]) * f, z = a[2] + (pz - a[2]) * f + Math.sin(f * 9) * 0.22 * Math.sin(f * 3.14), g = y0(x, z) + 0.05, l = Math.max(g, f < 0.2 ? a[1] + (g - a[1]) * f * 5 : f > 0.86 ? g + (h + 0.6 - g) * (f - 0.86) / 0.14 : g), n = [x, l, z]; beam(M, q, n, 0.05); q = n; } for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const b = i * 1.047, c = b + 1.047, y = h + 0.5 + k * 0.05; beam(M, [px + Math.cos(b) * 0.11, y, pz + Math.sin(b) * 0.11], [px + Math.cos(c) * 0.11, y, pz + Math.sin(c) * 0.11], 0.045); } }
  { M.ink(0x7a6750, SURF.wood, 0.1); const a = [-29.6, y0(-29.6, 57.4) + 0.05, 57.4], b = [-26.4, y0(-26.4, 57.0) + 0.05, 57.0], c = [-25.6, y0(-25.6, 56.9) + 0.05, 56.9]; beam(M, a, b, 0.06); beam(M, b, c, 0.17, 0.035); }
  /* the steps: each a tread cut across the slope with what was cut from it thrown down on its low side, and ash on it; thinner as it nears the fire, where it is level and nobody slips */
  let left = 0; for (let i = 1; i < PATH.length; i++) { const [ax, az] = PATH[i - 1], [bx, bz] = PATH[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, yaw = Math.atan2(-uz, ux); for (; left < l; left += 0.62) {
    const x = ax + ux * left, z = az + uz * left, h = y0(x, z), steep = y0(x + ux * 0.4, z + uz * 0.4) - y0(x - ux * 0.4, z - uz * 0.4), n = x < -21 ? 13 : 8;
    if (steep > 0.03) { const e = (R() - 0.5) * 0.24, w = 0.3 + R() * 0.16; M.ink(0x86b7c6, SURF.stone, 0.1).box(x + ux * 0.16 - uz * e, h + 0.012, z + uz * 0.16 + ux * e, 0.04, 0.035, w, yaw + (R() - 0.5) * 0.3); if (R() < 0.6) { const q = R() < 0.5 ? -1 : 1, o = 0.6 + R() * 0.35, g = 0.04 + R() * 0.05, X = x - uz * o * q, Z = z + ux * o * q; M.ink(0xc4dce2, SURF.stone, 0.06).box(X, y0(X, Z) + g * 0.6, Z, g * 1.4, g, g, R() * 3); } }
    for (let k = 0; k < n; k++) { const s = (R() + R() - 1) * 0.72, f = (R() - 0.5) * 0.8, w = (0.07 + R() * 0.17) * (1.2 - Math.abs(s)), X = x + ux * f - uz * s, Z = z + uz * f + ux * s, a = R() * 6.3, o = [0, 1, 2, 3, 4, 5, 6].map((e) => { const b = a + e * 0.8976, r = w * (0.6 + R() * 0.6), px = X + Math.cos(b) * r, pz = Z + Math.sin(b) * r; return [px, y0(px, pz) + 0.016 + k * 0.001, pz]; }); M.ink(ASH[k % 3], 0, 0.1); for (let e = 1; e < 6; e++) M.tri(o[0], o[e + 1], o[e]); }
  } left -= l; }
  return M.mesh('ice:way');
}
/* what of it is solid: `put(kind, x, z, …)` in the ice's own numbers. Her side is stepped up on to, as a boat's is */
export function waySolids(circle) {
  const P = boatFrame(); for (const s of [-1.9, -0.95, 0, 0.95, 1.9]) { const a = P(0, 0, s), b = P(0, 0.8, s); circle(a[0], a[2], s === 1.9 || s === -1.9 ? 0.5 : 0.8, a[1] - 1, b[1]); } const h = y0(...POST); circle(POST[0], POST[1], 0.14, h - 1, h + 1.05);
}
