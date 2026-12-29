/* The rocks round the drowned town (Session 3944). Michael, 28 Dec 2026: "There should be jagged rocks all around the village that actually prevent you from entering with your
   ship, as Orla describes." Until now one could sail over its roofs. It stood on a hill, with a wall about it; the hill's edge went first, and what is left of both stands out of the sea
   in a ring, a hundred metres off the tower to landward: teeth of rock, and lengths of the wall between them. Every one is solid to the bottom. Between any two there is less water than a
   ship is wide (`HULL`), and never so little that one who swims or skates cannot get through; on the three ways home from the tower there is a gap to be aimed for (`GATES`).
   Orla's rock, where a ship does lie, is outside it.
     A ship that comes against one is stopped as she is by any rock (`touch`, game/sail.js): her sails come in, and nothing is hurt. What says so in time is white water about each foot,
   by day and by night (`foam`, world/seatown-lane.js, which is handed them). Drawn and held from one list. First guesses, all the numbers */
import { SURF } from './kit.js';
import { rng, lerp } from '../core/util.js';
import { bulging } from './collide.js';

export const HULL = 7.6 /* a ship's beam */, WAY = 6 /* metres clear in a gate */, RING = { u: 60, v: 15, a: 125, b: 93 };
/* the ways home that go through it, from and to, [u, v]: off the bridge's end, out of the hole in the left row, and round the far end of the street */
export const GATES = [[[0, 40], [-3, 205]], [[63, 72], [-1, 208]], [[126, 88], [0, 211]]];
/* the line it stands on */
const on = (t) => { const k = 1 + 0.03 * Math.sin(t * 3 + 1) + 0.02 * Math.sin(t * 7); return [RING.u + RING.a * k * Math.cos(t), RING.v + RING.b * k * Math.sin(t)]; };
const gateAt = ([p, q]) => { const inside = (s) => { const u = lerp(p[0], q[0], s) - RING.u, v = lerp(p[1], q[1], s) - RING.v, t = Math.atan2(v / RING.b, u / RING.a), [x, y] = on(t); return Math.hypot(u, v) < Math.hypot(x - RING.u, y - RING.v); }; let s = 0; while (s < 1 && inside(s)) s += 0.001; return [lerp(p[0], q[0], s), lerp(p[1], q[1], s)]; };

/* how far outside it a place is, in the loaded sea's own numbers, or less than nothing within it: how far the dead come after one (world/sea-dead-chase.js; Session 3969) */
export const outside = (x, z) => { const u = x * 0.6 + z * 0.8 - RING.u, v = z * 0.6 - x * 0.8 - RING.v, r = Math.hypot(u, v), k = Math.hypot(u / RING.a, v / RING.b); return k < 1e-3 ? -RING.b : r * (1 - 1 / k); };

/* where each stands: { u, v, r, top } a tooth, `long` and `way` too a length of wall */
export const ROCKS = (() => {
  const R = rng('sea:town:ring'), L = [], N = 6000, G = GATES.map(gateAt), P = Array.from({ length: N }, (_, i) => on(i / N * Math.PI * 2)), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), gate = (p) => G.findIndex((g) => d(p, g) < WAY / 2 + 9);
  /* the gates first: a tall tooth on either hand */
  for (const g of G) { let i = 0; P.forEach((p, k) => { if (d(p, g) < d(P[i], g)) i = k; }); const a = P[(i + 20) % N], b = P[(i + N - 20) % N], l = d(a, b), n = [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; for (const s of [-1, 1]) { const r = R.range(2.3, 2.9); L.push({ u: g[0] + n[0] * s * (WAY / 2 + r), v: g[1] + n[1] * s * (WAY / 2 + r), r, top: R.range(7.5, 9.5), k: i }); } }
  const posts = L.slice().sort((p, q) => Math.atan2((p.v - RING.v) / RING.b, (p.u - RING.u) / RING.a) - Math.atan2((q.v - RING.v) / RING.b, (q.u - RING.u) / RING.a)), out = [...L];
  const angle = (p) => (Math.atan2((p.v - RING.v) / RING.b, (p.u - RING.u) / RING.a) + Math.PI * 2) % (Math.PI * 2);
  /* then from each post to the next, round the whole of it */
  posts.sort((p, q) => angle(p) - angle(q)); posts.forEach((from, i) => {
    const to = posts[(i + 1) % posts.length], mid = [(from.u + to.u) / 2, (from.v + to.v) / 2]; if (G.some((g) => d(mid, g) < 1)) return;   /* (the gate itself) */
    const a0 = angle(from), a1 = angle(to) + (angle(to) < a0 ? Math.PI * 2 : 0), Q = []; for (let t = a0; t <= a1; t += 0.001) Q.push(on(t)); const S = [0]; for (let k = 1; k < Q.length; k++) S.push(S[k - 1] + d(Q[k], Q[k - 1])); const all = S[S.length - 1], put = (s) => { let k = 0; while (k < Q.length - 2 && S[k + 1] < s) k++; return { p: Q[k], n: [Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]] }; };
    /* teeth and walls with their gaps, as long as there is room; then the gaps are drawn in till it fits */
    const row = []; let s = from.r, w = 0; while (s < all - to.r - 4) { const wall = ++w % 8 === 4, half = wall ? R.range(4.5, 7) : R.range(1.6, 3.1), gap = R.range(2.6, 4.2); row.push({ s: s + gap + half, half, wall }); s += gap + half * 2; }
    const spare = all - to.r - s, fit = (spare - 3.4) / row.length; row.forEach((q, k) => { const { p, n } = put(q.s + fit * (k + 1)), l = Math.hypot(...n), off = q.wall ? 0 : R.range(-1.4, 1.4), h = { u: p[0] - n[1] / l * off, v: p[1] + n[0] / l * off, r: q.half, top: q.wall ? R.range(2, 3.6) : k % 5 === 2 ? R.range(6, 9) : R.range(2, 5.4) }; if (q.wall) { h.long = q.half; h.way = Math.atan2(n[1], n[0]); } out.push(h); });
  });
  /* and smaller ones strewn on either side of the line, clear of the gates: they only narrow what is narrow */
  for (let i = 0, n = 0; i < 900 && n < 74; i++) { const [u, v] = on(R.range(0, Math.PI * 2)), a = R.range(0, 6.28), o = R.range(5, 13), r = R.range(0.6, 1.5), q = { u: u + Math.cos(a) * o, v: v + Math.sin(a) * o, r, top: R.range(0.6, 2.6) }; if (gate([q.u, q.v]) >= 0 || out.some((p) => d([p.u, p.v], [q.u, q.v]) < (p.long || p.r) + r + 2.4) || GATES.some(([p, e]) => { const l = d(p, e), k = Math.max(0, Math.min(1, ((q.u - p[0]) * (e[0] - p[0]) + (q.v - p[1]) * (e[1] - p[1])) / l / l)); return d([q.u, q.v], [lerp(p[0], e[0], k), lerp(p[1], e[1], k)]) < 6; })) continue; out.push(q); n++; }
  return out;
})();

const DRY = [0x5b5a55, 0x67645c, 0x504f4d], WET = [0x2f332d, 0x383b33, 0x2a2e2b], STONE = [0x8a8272, 0x7d7566, 0x6f6a5d];
/* `up` draws what is out of the water and `low` what is in it; `wet`: where the white water goes, a row each */
export function buildRing(up, low, Z, at, bed, Put, YAW, wet) {
  const R = rng('sea:town:teeth');
  for (const q of ROCKS) {
    const [x, z] = at(q.u, q.v), y0 = (bed(x, z) ?? -24) - 1;
    if (q.long) { wall(q, x, z, y0); continue; }
    tooth(x, z, q.r, q.top, y0, true); if (q.r > 1.5) { const a = R.range(0, 6.28), k = R.range(0.42, 0.6); tooth(x + Math.cos(a) * q.r * 0.72, z + Math.sin(a) * q.r * 0.72, q.r * k, q.top * R.range(0.4, 0.75), y0, false); }   /* and a splinter of it beside it */
  }
  function tooth(x, z, r_, top, y0, white) {
    const q = { r: r_, top };   /* seven faces from the bottom to a point that leans, broken off at another height on each side */
    const n = 7, t0 = R.range(0, 6.28), W = Array.from({ length: n }, () => R.range(0.78, 1.12)), lx = R.range(-0.55, 0.55) * q.r, lz = R.range(-0.55, 0.55) * q.r, H = [[y0, 2.1], [-6, 1.5], [-1.2, 1.16], [0.12, 1], [q.top * 0.42, 0.68], [q.top * 0.78, 0.3]], P = H.map(([y, k], j) => W.map((w, i) => { const a = t0 + i / n * 6.2832 + (j > 3 ? R.range(-0.16, 0.16) : 0), r = q.r * k * (j > 3 ? R.range(0.72, 1.2) : 1) * w, l = Math.max(0, y) / q.top; return [x + Math.cos(a) * r + lx * l, y + (j > 3 ? R.range(-0.14, 0.14) * q.top : 0), z + Math.sin(a) * r + lz * l]; })), tip = [x + lx, q.top, z + lz];
    for (let j = 0; j < H.length - 1; j++) { const M = j < 3 ? low : up; for (let i = 0; i < n; i++) { const k = (i + 1) % n; M.ink(j < 4 ? WET[(i + j) % 3] : DRY[(i * 2 + j) % 3], SURF.ruin, 0.14).quad(P[j][k], P[j][i], P[j + 1][i], P[j + 1][k]); } }
    for (let i = 0; i < n; i++) up.ink(DRY[i % 3], SURF.ruin, 0.14).tri(P[5][(i + 1) % n], P[5][i], tip);
    /* held as it is drawn, in three lifts */
    for (const [j, a, b] of [[1, y0, -1.2], [3, -1.2, q.top * 0.42], [4, q.top * 0.42, q.top * 0.85]]) Z.prism(bulging(P[j].map((p) => [p[0], p[2]])), a, b);
    if (white) wet.push({ x, z, yaw: 0, ha: q.r, hb: q.r, round: P[3].map((p) => [p[0], p[2]]) });
  }
  /* a length of the town's own wall, thick as a man is tall, its head gone in a ragged line */
  function wall(q, x, z, y0) {
    const D = new Put(low, Z, x, 0, z, -q.way), U = new Put(up, Z, x, 0, z, -q.way), n = Math.max(6, Math.round(q.long * 2 / 1.3)), w = q.long / n, th = 0.9; let top = q.top * R.range(0.5, 1);
    D.box(0, (y0 - 0.1) / 2, 0, q.long, (-0.1 - y0) / 2, th + 0.12, WET[0], SURF.block);
    for (let i = 0; i < n; i++) { const a = -q.long + w * (2 * i + 1); top = Math.max(0.7, Math.min(q.top, top + R.range(-0.95, 0.95) * (i > n - 3 ? 1.5 : 1))); const hi = i === 0 || i === n - 1 ? Math.min(top, 1.1) : top; for (let y = -0.1, k = 0; y < hi - 0.12; y += 0.42, k++) { const h = Math.min(0.42, hi - y); U.box(a + (k % 2 ? w * 0.18 : -w * 0.18), y + h / 2, R.range(-0.04, 0.04), w * 1.02, h / 2 - 0.008, th, k ? STONE[(i + k * 2) % 3] : WET[i % 3], SURF.block, { solid: false, jit: 0.16 }); } U.box(a, (hi - 0.1) / 2, 0, w, (hi + 0.1) / 2, th, 0, 0, { draw: false, stand: true }); }
    /* and on the town's side a piece of it that has come down whole and lies against its foot, its lower end under the water: a swimmer walks up it, and is out of the drowned's reach (world/sea-dead-chase.js;
       Session 3969). It was the only way to get your breath between the roofs and the open sea */
    const f = (o) => outside(...D.w(0, o)), s = f(3) < f(-3) ? 1 : -1, far = 5, near = th - 0.05, lo = -1.75, hi = 0.85, hw = 1.7, thick = 0.4, at = (o) => lo + (hi - lo) * (far - o) / (far - near), mid = (far + near) / 2, [fx, fz] = D.w(0, s * mid);
    Z.floor(fx, fz, hw, (far - near) / 2, D.yaw, (lx, lz) => at(mid + s * lz));
    const cut = far - (0.02 - lo) / (hi - lo) * (far - near); for (const [M, a, b] of [[D, far, cut], [U, cut, near]]) M.draw((K) => { K.ink(M === U ? STONE[1] : WET[1], SURF.block, 0.08); const c = (x, o, y) => [x, y, s * o], T = [c(-hw, a, at(a)), c(hw, a, at(a)), c(hw, b, at(b)), c(-hw, b, at(b))], B = [c(-hw, a, at(a) - thick), c(hw, a, at(a) - thick), c(hw, b, at(b) - thick), c(-hw, b, at(b) - thick)], F = (p, q, r, t) => (s > 0 ? K.quad(p, q, r, t) : K.quad(q, p, t, r)); F(T[0], T[1], T[2], T[3]); F(B[1], B[0], B[3], B[2]); F(B[0], B[1], T[1], T[0]); F(B[1], B[2], T[2], T[1]); F(B[3], B[0], T[0], T[3]); });
    wet.push({ x, z, yaw: D.yaw, ha: q.long, hb: th + 0.1 });
  }
}
