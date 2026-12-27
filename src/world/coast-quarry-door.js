/* The barge tunnel's doors (Session 3795): a pair of plank leaves under a round arch, wide enough for a barge, drawn the same from
   outside and from within. Until then one leaf hung in each arch and the other was not there (his note, 27 Dec 2026) */
import { SURF } from './kit.js';

const PLANK = [0x675138, 0x5c4832, 0x6f593e, 0x614b34], IRON = 0x45413b;
/* one leaf: hung at (x, y, z), `e` which side of the way it hangs (-1, 1), `s` which way out is along z, `turn` how far it stands open,
   outward; `w` half the way's width, `sp` where the arch springs. Solid as it stands */
export function leaf(M, zone, { x, y, z, e, s, turn, w, sp }) {
  const yaw = Math.atan2(-s * Math.sin(turn), -e * Math.cos(turn)), n = 7, d = (w - 0.03) / n, top = (u) => sp + Math.sqrt(Math.max(0, w * w - (w - u) ** 2)) - 0.04;
  M.at(x, y, z, yaw); for (let i = 0; i < n; i++) { const u = i * d, a = Math.max(0.3, top(u + 0.02)), b = top(u + d - 0.02), T = 0.055, x0 = u + 0.006, x1 = u + d - 0.006; M.ink(PLANK[(i * 3 + (e > 0 ? 1 : 0)) % 4], SURF.wood, 0.1);
    M.quad([x0, 0.03, T], [x1, 0.03, T], [x1, b, T], [x0, a, T]).quad([x1, 0.03, -T], [x0, 0.03, -T], [x0, a, -T], [x1, b, -T]).quad([x0, a, T], [x1, b, T], [x1, b, -T], [x0, a, -T]).quad([x1, 0.03, T], [x1, 0.03, -T], [x1, b, -T], [x1, b, T]).quad([x0, 0.03, -T], [x0, 0.03, T], [x0, a, T], [x0, a, -T]); }
  /* a strap across at top and foot on both faces, a rail behind the join, and a ring to pull it by */
  M.ink(IRON, SURF.plain, 0.05); for (const h of [0.55, sp - 0.35]) for (const f of [-1, 1]) M.box((w - 0.1) / 2, h, f * 0.07, (w - 0.1) / 2, 0.075, 0.018); for (const f of [-1, 1]) M.box(w - 0.32, 1.25, f * 0.085, 0.09, 0.11, 0.025).ink(0x6a645a, SURF.plain, 0.05).box(w - 0.32, 1.13, f * 0.12, 0.055, 0.055, 0.014).ink(IRON, SURF.plain, 0.05);
  M.at(0, 0, 0, 0); if (!zone) return null; const m = w / 2; return zone.box(x + Math.cos(yaw) * m, z - Math.sin(yaw) * m, m, 0.07, yaw, y - 0.5, y + sp);
}
/* the pair. `open` is how far each stands: [the one on the low side of x, the other] */
export const pair = (M, zone, o, open) => [-1, 1].map((e, i) => leaf(M, zone, { ...o, x: o.x + e * o.w, e, turn: open[i] }));
/* dressed stone round a shut pair within: blocks up the sides and a ring over them, `d` out from the wall toward -`s` */
export function ring(M, { x, y, z, s, w, sp, hex }) {
  const T = 0.3, n = 9; M.at(x, y, z); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) M.ink(hex(), SURF.stone, 0.05).box(e * (w + T / 2 + (i % 2) * 0.04), (i + 0.5) * sp / 4, 0, T / 2 + (i % 2) * 0.04, sp / 8 - 0.005, 0.2, 0, 1);
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, p = (t, r, d) => [Math.cos(t) * r, sp + Math.sin(t) * r, -s * d], q = (...c) => (s < 0 ? M.quad(...c) : M.quad(c[3], c[2], c[1], c[0])); M.ink(hex(), SURF.stone, 0.05); q(p(b, w, 0.2), p(a, w, 0.2), p(a, w + T, 0.2), p(b, w + T, 0.2)); q(p(a, w, 0.2), p(b, w, 0.2), p(b, w, -0.2), p(a, w, -0.2)); q(p(b, w + T, 0.2), p(a, w + T, 0.2), p(a, w + T, -0.2), p(b, w + T, -0.2)); }
  M.at(0, 0, 0, 0);
}
