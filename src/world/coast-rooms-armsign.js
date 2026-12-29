/* The Gilded Coast, piece 20 (Session 4057): what the armourer's has in the street. Its two houses are the Avenue's own (coast-avenue.js) and
   are not touched: this hangs between them, on the pier they share, a helm over crossed swords in red gold and steel; sets two lamps by the door;
   and gives the forge's chimney its smoke. North is −z and the street lies that way */
import { Mesher, SURF } from './kit.js';
import { HOUSES } from './coast-rooms-houses.js';

const H = HOUSES.arms, Y = HOUSES.forge, FRONT = H.z - H.d / 2, X = (H.x + H.w / 2 + Y.x - Y.w / 2) / 2, IRON = 0x33363b, GILT = 0xb08a3c, STEEL = 0xaab2bb, RED = 0xb4633a;
/* the board itself, `k` its size: dark blue, round, with a gilt rim; on each face of `faces` two swords crossed, and a helm with its face shut over them */
function board(M, X, Y0, Z, yaw, k, faces) {
  M.at(X, Y0, Z, yaw); const S = 28, R = 0.86 * k, r = 0.77 * k, P = (a, q, f) => [f, Math.sin(a) * q, Math.cos(a) * q], box = (x, y, z, hx, hy, hz) => M.box(x * k, y * k, z * k, hx * k, hy * k, hz * k);
  for (let i = 0; i < S; i++) { const a = i / S * 6.2832, b = (i + 1) / S * 6.2832; for (const f of faces) { M.ink(0x24384f, SURF.plain, 0.02).tri([f * 0.045, 0, 0], P(a, r, f * 0.045), P(b, r, f * 0.045)); M.ink(GILT, SURF.plain, 0.03).quad(P(a, r, f * 0.07), P(b, r, f * 0.07), P(b, R, f * 0.07), P(a, R, f * 0.07)); M.quad(P(a, r, f * 0.045), P(b, r, f * 0.045), P(b, r, f * 0.07), P(a, r, f * 0.07)); } M.ink(GILT, SURF.plain, 0.03).quad(P(a, R, -0.07), P(b, R, -0.07), P(b, R, 0.07), P(a, R, 0.07)); }
  for (const f of faces) {
    const x = f * 0.075 / k, bar = (hex, a, b, w, d) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / n, uy = (b[1] - a[1]) / n, p = [-uy * w, ux * w], c = (q, s, o) => [(x + f * o) * k, (q[1] + p[1] * s) * k, (q[0] + p[0] * s) * k]; M.ink(hex, SURF.plain, 0.02).quad(c(a, -1, d), c(b, -1, d), c(b, 1, d), c(a, 1, d)); for (const s of [-1, 1]) M.quad(c(a, s, -0.03), c(b, s, -0.03), c(b, s, d), c(a, s, d)); };
    for (const s of [-1, 1]) { bar(STEEL, [-s * 0.3, -0.36], [s * 0.5, 0.42], 0.035, 0.012 + 0.01 * s); bar(GILT, [-s * 0.4, -0.24], [-s * 0.18, -0.46], 0.03, 0.03); bar(0x5a3a26, [-s * 0.32, -0.38], [-s * 0.47, -0.53], 0.028, 0.03); }
    M.ink(RED, SURF.plain, 0.03); box(x + f * 0.02, 0.02, 0, 0.035, 0.2, 0.19); box(x + f * 0.02, 0.26, 0, 0.035, 0.05, 0.14); box(x + f * 0.02, -0.22, 0, 0.035, 0.05, 0.24); M.ink(0x14110f, SURF.plain, 0); box(x + f * 0.05, 0.08, 0, 0.01, 0.022, 0.15); for (const e of [-0.08, 0.08]) box(x + f * 0.05, -0.08, e, 0.01, 0.055, 0.014); M.ink(GILT, SURF.plain, 0.03); box(x + f * 0.055, -0.02, 0, 0.012, 0.23, 0.018); box(x + f * 0.03, 0.36, 0, 0.03, 0.07, 0.03);
  }
}
export function armsSign(g) {
  const M = new Mesher(40571), F = H.F, y = F + 5.5, z = FRONT - 1.3; M.at(0, 0, 0);
  /* the arm and its hangers, with the board on it to be seen along the street; and a smaller one flat on the arcade by the door, for whoever stands before it */
  M.ink(IRON, SURF.plain, 0.02).box(X, y + 1.2, FRONT - 1.05, 0.03, 0.035, 1.05).box(X, y + 1.35, FRONT - 0.05, 0.05, 0.4, 0.05); for (const e of [-0.45, 0.45]) M.box(X, y + 1.0, z + e, 0.012, 0.2, 0.012);
  board(M, X, y, z, 0, 1, [-1, 1]); board(M, H.x + 2.98, F + 3.42, FRONT - 0.09, Math.PI / 2, 0.46, [1]); M.at(0, 0, 0);
  /* two lamps on the ground floor's front, either side of the door */
  const lamps = [], zf = FRONT + H.A; for (const e of [-1.45, 1.45]) { const lx = H.x + 4.46 + e; if (lx > H.x + H.w / 2 - 0.2 && e > 0) continue; M.ink(IRON, SURF.plain, 0.02).box(lx, F + 2.72, zf - 0.18, 0.02, 0.02, 0.18).drum(lx, F + 2.6, zf - 0.34, 0.13, 0.02, 0.14, 6, false); M.ink(0xffd9a0, SURF.window, 0.02).drum(lx, F + 2.28, zf - 0.34, 0.07, 0.11, 0.32, 6); lamps.push([lx, F + 2.4, zf - 0.5, 1, 0.62, 0.3, 6]); }
  const m = M.mesh('coast:rooms-city:armourer'); m.castShadow = true; g.add(m);
  const [sx, sz, sy] = Y.stack; return { lit: lamps, smokes: [{ x: Y.x - sx, y: F + sy + 0.6, z: Y.z - sz, k: 0.7 }] };
}
