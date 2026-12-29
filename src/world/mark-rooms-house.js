/* The Mark, piece 16 (Session 4043): one of the kit's houses, from within. mark-kit-house.js says how big it is and where its lights are; this lays the same walls and the same roof seen from the room.

     inside(K, { hx, hz, E, rise, lights: { F_: [[u, y0, w, h, open]], B, L, R }, … })       in the HOUSE'S metres: x along its front, z out of its door, its floor at 0

   `hx`, `hz` are the room's own half sizes, a wall's thickness in from the kit's. A wall's own frame has u to the right along it, y up and the room at +z, as `face` of coast-rooms-kit.js has it.
   A wall is of whole logs ('log') or of planks on end ('board'), behind them a dark sheet with the lights cut out of it. The roof goes up from the eaves to the ridge along x, on trusses */
import { N, W, SURF, roll } from './mark-rooms-kit.js';

const LOG = 0.27;
/* the runs of [a, b] that none of `cuts` covers */
const runs = (a, b, cuts) => { const out = []; let p = a; for (const [c, d] of [...cuts].sort((x, y) => x[0] - y[0])) { if (c > p + 0.03) out.push([p, Math.min(c, b)]); p = Math.max(p, d); } if (b > p + 0.03) out.push([p, b]); return out; };

/* one wall, in its own frame. `cuts` what is left open in it: [u0, u1, y0, y1] */
export function logs(K, half, y0, y1, cuts = [], { inks = N.tar, seed = 1, round = 0.075 } = {}) {
  K.shellOf(() => { K.M.ink(0x1c1510, SURF.wood, 0); K.wall(-half, half, y0, y1, 0, 1, cuts.map(([a, b, c, d]) => (c > y0 ? [a - 0.04, b + 0.04, c - 0.04, d + 0.04] : [a, b, c, d + 0.04])) /* (under the frame, not in one plane with it) */, 0.32); });
  const n = Math.max(1, Math.round((y1 - y0) / LOG)), h = (y1 - y0) / n, P = [[0, 0.004], [0.2, round], [0.8, round], [1, 0.004]], nm = [[0, -0.8, 0.8], [0, 0, 1], [0, 0.8, 0.8]];
  for (let j = 0; j < n; j++) { const a = y0 + j * h, c = cuts.filter((q) => q[2] < a + h - 0.03 && q[3] > a + 0.03).map((q) => [q[0] - 0.02, q[1] + 0.02]); let t = roll(j, seed, 3);
    for (const [u0, u1] of runs(-half, half, c)) { const m = Math.max(1, Math.ceil((u1 - u0) / 1.5)); for (let i = 0; i < m; i++) { if (roll(i, j, seed) < 0.22) t = roll(i, j, seed + 7); K.M.ink(inks[(t * inks.length) | 0], SURF.wood, 0.07); const l = u0 + (u1 - u0) * i / m, r = u0 + (u1 - u0) * (i + 1) / m;
      for (let k = 0; k < 3; k++) K.Q([l, a + P[k][0] * h, P[k][1]], [r, a + P[k][0] * h, P[k][1]], [r, a + P[k + 1][0] * h, P[k + 1][1]], [l, a + P[k + 1][0] * h, P[k + 1][1]], nm[k], k === 1 ? 1 : 0.72, k === 1 ? 1 : 0.72); } } }
  return K;
}
export function planked(K, half, y0, y1, cuts = [], { inks = N.tar, seed = 1, wide = 0.24, z = 0.02 } = {}) {
  K.shellOf(() => { K.M.ink(0x1c1510, SURF.wood, 0); K.wall(-half, half, y0, y1, 0, 1, cuts.map(([a, b, c, d]) => (c > y0 ? [a - 0.04, b + 0.04, c - 0.04, d + 0.04] : [a, b, c, d + 0.04])) /* (under the frame, not in one plane with it) */, 0.32); });
  const n = Math.max(1, Math.round(2 * half / wide)); for (let i = 0; i < n; i++) { const a = -half + 2 * half * i / n + 0.006, b = -half + 2 * half * (i + 1) / n - 0.006, m = (a + b) / 2; K.M.ink(inks[(roll(i, seed, 5) * inks.length) | 0], SURF.wood, 0.08); for (const [p, q] of runs(y0, y1, cuts.filter((c) => c[0] < m + 0.08 && c[1] > m - 0.08).map((c) => [c[2] - 0.02, c[3] + 0.02]))) { const s = Math.max(1, Math.ceil((q - p) / 1.3)); for (let k = 0; k < s; k++) K.Q([a, p + (q - p) * k / s, z + 0.012 * (i % 2)], [b, p + (q - p) * k / s, z + 0.012 * (i % 2)], [b, p + (q - p) * (k + 1) / s, z + 0.012 * (i % 2)], [a, p + (q - p) * (k + 1) / s, z + 0.012 * (i % 2)], [0, 0, 1]); } }
  return K;
}
/* the four walls. `door`: { u, hw, h }, in the front one, which is shut behind you */
export function walls(K, { hx, hz, E, y0 = 0, lights = {}, door = null, kind = 'log', inks = N.tar, gain = 1.7, frame = 0.14, paint = 0x3b5560 }) {
  let s = 1; for (const side of ['F_', 'B', 'L', 'R']) K.face(side, hx, hz, () => { const half = side === 'F_' || side === 'B' ? hx : hz, L = lights[side] || [], cuts = L.map(([u, y, w, h]) => [u - w / 2, u + w / 2, y, y + h]), d = side === 'F_' && door; if (d) cuts.push([d.u - d.hw, d.u + d.hw, y0, d.h]);
    (kind === 'log' ? logs : planked)(K, half, y0, E, cuts, { inks, seed: s++ }); for (const [u, y, w, h] of L) K.pane(u, y, w, h, 0.0, { gain, deep: 0.13, frame });
    if (d) { K.door(d.u, y0, -0.1, d.hw - 0.02, d.h - 0.02, { leaves: d.hw > 0.62 ? 2 : 1, ink: paint, frame: W.oak2 }); K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) K.b(d.u + e * (d.hw + 0.09) - 0.09, d.u + e * (d.hw + 0.09) + 0.09, y0, d.h + 0.16, -0.05, 0.15); K.b(d.u - d.hw - 0.2, d.u + d.hw + 0.2, d.h, d.h + 0.2, -0.05, 0.18); K.solid(d.u - d.hw, d.u + d.hw, y0, d.h, -0.3, 0.02); }
    K.solid(-half - 0.4, half + 0.4, y0 - 0.6, E, -0.7, 0.05); });
  /* the corner posts, and the plate the roof stands on */
  K.ink(W.oak2, SURF.wood, 0.05); for (const a of [-1, 1]) for (const b of [-1, 1]) K.b(a * hx - 0.13, a * hx + 0.13, y0, E, b * hz - 0.13, b * hz + 0.13); for (const e of [-1, 1]) { K.beam([-hx, E + 0.02, e * (hz - 0.06)], [hx, E + 0.02, e * (hz - 0.06)], 0.24, 0.2); K.beam([e * (hx - 0.06), E + 0.024, -hz], [e * (hx - 0.06), E + 0.024, hz], 0.2, 0.18); }
  return K;
}
/* how high the roof is over a place, for a room's `roof` */
export const underRoof = ({ hz, E, rise }, z) => E + rise * Math.max(0, 1 - Math.abs(z) / hz) - 0.16;
/* the roof over a room: two slopes of planks to a ridge along x, rafters, and a truss at each of `at`. `ends`: the lights in its two gables, [u, y, w, h] */
export function gabled(K, { hx, hz, E, rise, at = [], ends = {}, inks = N.tar, tie = 0.16, king = true, purlins = [0.36, 0.68], gain = 1.6 }) {
  const P = (x, t, e, d = 0) => { const l = Math.hypot(hz, rise); return [x, E + rise * t - d * hz / l, e * (hz * (1 - t) - d * rise / l)]; };
  const m = Math.round(2 * hx / 0.32), rows = 6; K.shellOf(() => { for (const e of [-1, 1]) for (let i = 0; i < m; i++) { const a = -hx + 2 * hx * i / m, b = -hx + 2 * hx * (i + 1) / m; let k = inks[(roll(i, e + 3, 17) * inks.length) | 0]; for (let j = 0; j < rows; j++) { if (roll(i, j, e + 21) < 0.2) k = inks[(roll(i, j, e + 23) * inks.length) | 0]; K.M.ink(k, SURF.wood, 0.05); const d = 0.014 * (i % 2); K.Q(P(a, j / rows, e, d), P(b, j / rows, e, d), P(b, (j + 1) / rows, e, d), P(a, (j + 1) / rows, e, d), [0, -hz, -e * rise]); } } });
  K.ink(W.oak2, SURF.wood, 0.06); K.beam([-hx, E + rise - 0.16, 0], [hx, E + rise - 0.16, 0], 0.2, 0.26); for (const t of purlins) for (const e of [-1, 1]) K.beam(P(-hx, t, e, 0.12), P(hx, t, e, 0.12), 0.16, 0.18);
  const n = Math.round(2 * hx / 1.0); for (let i = 1; i < n; i++) { const x = -hx + 2 * hx * i / n; if (at.some((q) => Math.abs(q - x) < 0.3)) continue; for (const e of [-1, 1]) { K.ink(W.oak3, SURF.wood, 0.07); K.beam(P(x, 0, e, 0.06), P(x, 1, e, 0.06), 0.1, 0.12); } }
  for (const x of at) { K.ink(W.oak, SURF.wood, 0.06); for (const e of [-1, 1]) K.beam(P(x, 0, e, 0.12), P(x, 1, e, 0.12), 0.2, 0.24); K.beam([x, E + tie, -hz], [x, E + tie, hz], 0.22, 0.26); if (king) { K.beam([x, E + tie, 0], [x, E + rise - 0.1, 0], 0.18, 0.18); for (const e of [-1, 1]) K.beam([x, E + tie + 0.3, 0], P(x, 0.5, e, 0.2), 0.13, 0.13); } }
  /* the gables, boarded, each with its light */
  for (const [side, x] of [['L', -hx], ['R', hx]]) K.face(side, hx, hz, () => { const L = ends[side] || [], top = (u) => E + rise * (1 - Math.abs(u) / hz), c = Math.round(2 * hz / 0.26); K.shellOf(() => { for (let i = 0; i < c; i++) { const a = -hz + 2 * hz * i / c, b = -hz + 2 * hz * (i + 1) / c, u = (a + b) / 2, z = 0.02 * (i % 2), w = L.find((q) => Math.abs(u - q[0]) < q[2] / 2 + 0.13); K.M.ink(inks[(roll(i, x, 9) * inks.length) | 0], SURF.wood, 0.07); const lay = (p0, p1, q0, q1) => { const s = Math.max(1, Math.ceil(Math.max(q0 - p0, q1 - p1) / 1.4)); for (let k = 0; k < s; k++) K.Q([a, p0 + (q0 - p0) * k / s, z], [b, p1 + (q1 - p1) * k / s, z], [b, p1 + (q1 - p1) * (k + 1) / s, z], [a, p0 + (q0 - p0) * (k + 1) / s, z], [0, 0, 1]); }; if (w) { lay(E, E, w[1], w[1]); lay(w[1] + w[3], w[1] + w[3], Math.max(w[1] + w[3], top(a)), Math.max(w[1] + w[3], top(b))); } else lay(E, E, top(a), top(b)); } }); for (const [u, y, w, h] of L) K.pane(u, y, w, h, 0.02, { gain, deep: 0.1, frame: 0.16 }); });
  return K;
}
