/* global THREE */
/* The Crypt of Embers' ways between its rooms (Session 3641): a vaulted flight or passage along a line of its own, drawn and
   made solid from the same numbers, and the day that falls down a shaft. Only the dungeon's pieces call this.
   A way is { o: [x, z] where it begins, ax: [dx, dz] which way it goes, len, y0, y1 (its floor at each end), hz, h, rise,
   n (its steps; none, a level floor) }. `s` is how far along it, `u` how far across */
import { wall, headAt, SURF } from './ironhaven-rooms-light.js';
import { INK, frame, niche, rib } from './embers-fire.js';

export const way = (o) => {
  const w = { x: 0, y: 0, w: o.hz * 2, h: o.h, rise: o.rise }, v = [-o.ax[1], o.ax[0]];
  return { ...o, w, v, at: (x, z) => [(x - o.o[0]) * o.ax[0] + (z - o.o[1]) * o.ax[1], (x - o.o[0]) * v[0] + (z - o.o[1]) * v[1]],
    to: (s, u) => [o.o[0] + o.ax[0] * s + v[0] * u, o.o[1] + o.ax[1] * s + v[1] * u],
    y: (s) => o.y0 + (o.y1 - o.y0) * Math.min(1, Math.max(0, s / o.len)),
    within(x, z, pad = 0) { const [s, u] = this.at(x, z); return s >= 0 && s <= o.len && Math.abs(u) <= o.hz + pad; },
    floor(x, z) { return this.y(this.at(x, z)[0]); },
    roof(x, z) { const [s, u] = this.at(x, z); return this.y(s) + headAt(w, u); } };
};
/* `dead`: a niche of the laid dead in each wall, bay by bay; `ribs`: how far between two ribs */
export function drawWay(M, W, kit, { dead = false, ribs = 4, floor = INK.floor } = {}) {
  const K = frame(M, W.o, W.ax, W.v), Q = K.Q, { hz, len, n } = W, spring = headAt(W.w, hz);
  if (n) {
    const dx = len / n, dy = (W.y1 - W.y0) / n, us = [-hz, -hz * 0.5, 0, hz * 0.5, hz], dip = (u) => 0.05 * (1 - (u / hz) ** 2);
    for (let i = 0; i < n; i++) { const s = i * dx, y = W.y0 + i * dy; M.ink(i % 3 ? floor : INK.trim, SURF.block, 0.12);
      for (let k = 0; k + 1 < us.length; k++) { const a = us[k], b = us[k + 1], ya = y - dip(a), yb = y - dip(b), y1 = y + dy; Q([s - 0.03, ya, a], [s + dx, ya, a], [s + dx, yb, b], [s - 0.03, yb, b], [0, 1, 0], 0.8, 1, 1, 0.8); Q([s + dx, ya, a], [s + dx, yb, b], [s + dx, y1 - 0.06, b], [s + dx, y1 - 0.06, a], [1, 0, 0], 0.95, 0.95, 0.55, 0.55); } }
  } else { M.ink(floor, SURF.slab, 0.1); Q([0, W.y0, -hz], [len, W.y0, -hz], [len, W.y0, hz], [0, W.y0, hz], [0, 1, 0]); }
  const bays = Math.max(1, Math.round(len / ribs)), bl = len / bays;
  for (const e of [-1, 1]) {
    const o = W.to(0, e * hz), S = frame(M, o, W.ax, [-W.v[0] * e, -W.v[1] * e]);
    for (let b = 0; b < bays; b++) { const u0 = b * bl, u1 = u0 + bl, m = (u0 + u1) / 2, wins = dead && (b + (e > 0 ? 1 : 0)) % 2 === 0 && bl > 2.6 ? [{ x: m, y: W.y(m) + 0.75, w: 1.75, h: 0.62, rise: 0.26, deep: 0.62, open: true }] : [];
      wall(S, { u0, u1, lo: Math.min(W.y(u0), W.y(u1)) - 0.1, top: (u) => W.y(u) + spring, wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false, foot: 0.7 }); wins.forEach((w) => niche(S, w, b + (e > 0 ? 3 : 0))); }
    const a = W.to(0, e * hz), c = W.to(len, e * hz), i = W.to(len / 2, 0); kit.hold(...a, ...c, ...i, Math.min(W.y0, W.y1) - 3, Math.max(W.y0, W.y1) + 5);
  }
  const m = 10, uu = []; for (let i = 0; i <= m; i++) uu.push(-Math.cos(i / m * Math.PI) * hz); const N = Math.max(1, Math.round(len / 2)), crown = (s, u) => W.y(s) + headAt(W.w, u); M.ink(INK.deep, SURF.stone, 0.08);
  for (let i = 0; i < N; i++) for (let k = 0; k < m; k++) { const a = len * i / N, b = len * (i + 1) / N; Q([a, crown(a, uu[k]), uu[k]], [b, crown(b, uu[k]), uu[k]], [b, crown(b, uu[k + 1]), uu[k + 1]], [a, crown(a, uu[k + 1]), uu[k + 1]], [0, -1, -(uu[k] + uu[k + 1]) * 0.4]); }
  if (ribs < 90) for (let b = 0; b <= bays; b++) { const s = Math.min(len - 0.21, Math.max(0.21, b * bl)); rib(M, Q, (u) => crown(s, u), hz, s, 0.42, 0.2, 12, false); }
}
/* the day that comes straight down a shaft whose mouth is a disc at (x, y, z) `r` across from its middle: added to the second of a
   mesh's two lights. `occ`: boxes in its way */
export function dayDown(M, a, { x, y, z, r, gain = 1, occ = [] }) {
  const P = M.p, N = M.n; for (let i = 0; i < P.length / 3; i++) {
    const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], dx = x - px, dy = y - py, dz = z - pz; if (dy < 0.05) { continue; }
    const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), nd = (N[i * 3] * dx + N[i * 3 + 1] * dy + N[i * 3 + 2] * dz) / d; let v = gain * (Math.max(0, nd) * 0.85 + 0.15) * (dy / d) * r * r / (d2 * 0.5 + r * r);
    for (const b of occ) { let t0 = 0.02, t1 = 1, hit = true; for (const [p, q, lo, hi] of [[px, dx, b[0], b[3]], [py, dy, b[1], b[4]], [pz, dz, b[2], b[5]]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) hit = false; continue; } let u = (lo - p) / q, w = (hi - p) / q; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); } if (hit && t0 < t1) { v *= 0.12; break; } }
    a[i * 2 + 1] += v;
  }
  return a;
}
void THREE;
