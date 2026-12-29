/* global THREE */
/* The Mark, piece 16: the hot baths on the third terrace, within (Session 4043). `mark:east:baths`, a long hall of logs with a louvre. The mountain comes in at its far end: black rock, and out of the rock the
   hot spring that fills the four pools outside as well. It runs from the mouth of a ship's figurehead into a pool ten metres long, which one gets into by its steps and warms in, quicker than by any fire.
   What was taken is at work: three marble columns of some temple hold up the roof at the pool's edge, and a mast where the fourth was lost; its floor under the water is a sea laid in little tiles; benches from a
   church, a font to wash one's face in, a guard's round shield that carries cups over the water. Behind the board screen one leaves one's clothes, by a stove, and takes linen; and beyond that is the cold plunge,
   with the ice still in it. Nobody is in it (piece 17): `keep` says who would be where, and that they wear linen.
   In the house's metres: x along its front, z out of its door, the floor at 0; the water is under it */
import { G, say } from '../game/ctx.js';
import { Berth, N, W, SURF, spot, back, keepOf, roll, DIM, DAY } from './mark-rooms-kit.js';
import { walls, gabled, underRoof } from './mark-rooms-house.js';
import { U } from '../render/shared.js';

const PI = Math.PI, TAU = PI * 2, YAW = -0.30215, H = { hx: 11.7, hz: 3.9, E: 3.09, rise: 5.75 };
/* the great pool, its four steps down from its near end, and the seat along its far side; the plunge, and its steps */
const POOL = { x0: -2.1, x1: 9.1, z0: -3.05, z1: 1.15, top: -0.1, deep: -1.14, steps: 4, go: 0.42 }, SEAT = { x0: 1.2, z1: -2.5, y: -0.58 }, SEAT2 = { x0: 4.6, z0: 0.6, y: -0.58 };   /* (and a ledge along this side too, so that they face each other over the water; Session 4089) */
const COLDP = { x0: -9.2, x1: -6.9, z0: -3.2, z1: -1.5, top: -0.07, deep: -1.2, steps: 4, go: 0.3 };
const inP = (P, x, z) => x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1;
const bedOf = (P, x, way) => { const i = Math.floor((way > 0 ? x - P.x0 : P.x1 - x) / P.go); return i >= P.steps ? P.deep : P.deep * (i + 1) / P.steps; };
const ground = (x, z) => (inP(POOL, x, z) ? ((x > SEAT.x0 && z < SEAT.z1) || (x > SEAT2.x0 && z > SEAT2.z0) ? SEAT.y : bedOf(POOL, x, 1)) : inP(COLDP, x, z) ? bedOf(COLDP, x, -1) : 0);
const LIGHTS = { F_: [-10.67, -8, -5.33, 2.67, 5.33, 8].map((u) => [-u, 1.45, 0.73, 0.88]), B: [-10.67, -8, 5.33].map((u) => [u, 1.45, 0.73, 0.88]), L: [[2.79, 1.45, 0.73, 0.88], [0, 1.45, 0.73, 0.88]], R: [] };
const STONES = [0x4f525a, 0x595c63, 0x44474e, 0x62656b, 0x4a4b50];

/* a hole in the floor with its steps and its four sides */
function pit(K, P, way, ink, side) {
  const xs = way > 0 ? [P.x0 + P.steps * P.go, P.x1] : [P.x0, P.x1 - P.steps * P.go]; K.shellOf(() => {
    K.M.ink(side[0], side[1], 0); for (const [z, d] of [[P.z0, 1], [P.z1, -1]]) K.sheet([P.x0, P.deep, z], [P.x1 - P.x0, 0, 0], [0, -P.deep, 0], [0, 0, d], 0.7); for (const [x, d] of [[P.x0, 1], [P.x1, -1]]) K.sheet([x, P.deep, P.z0], [0, 0, P.z1 - P.z0], [0, -P.deep, 0], [d, 0, 0], 0.7);
    if (ink) { K.M.ink(ink, SURF.stone, 0); K.sheet([xs[0], P.deep, P.z0], [xs[1] - xs[0], 0, 0], [0, 0, P.z1 - P.z0], [0, 1, 0], 0.7); } });
  for (let i = 0; i < P.steps - 1; i++) { const y = P.deep * (i + 1) / P.steps, a = way > 0 ? P.x0 + i * P.go : P.x1 - (i + 1) * P.go; K.ink(N.rock3, SURF.slab, 0.1); K.b(a, a + P.go, P.deep, y, P.z0 + 0.012, P.z1 - 0.012); }
  /* solid along its sides, from under the floor's edge: one gets out by the steps */
  const u = -0.12; K.solid(P.x0 - 0.5, P.x1 + 0.5, P.deep - 0.4, u, P.z0 - 0.7, P.z0); K.solid(P.x0 - 0.5, P.x1 + 0.5, P.deep - 0.4, u, P.z1, P.z1 + 0.7); if (way > 0) K.solid(P.x1, P.x1 + 0.7, P.deep - 0.4, u, P.z0, P.z1); else K.solid(P.x0 - 0.7, P.x0, P.deep - 0.4, u, P.z0, P.z1);
}
/* the floor of the pool: a sea, in the little tiles of a house of Aurenne: waves, and a sun of gilt in the middle of it */
function mosaic(K) {
  const x0 = POOL.x0 + POOL.steps * POOL.go, y = POOL.deep, n = Math.round((POOL.x1 - x0) / 0.13), m = Math.round((POOL.z1 - POOL.z0) / 0.13), a = (POOL.x1 - x0) / n, b = (POOL.z1 - POOL.z0) / m, { M } = K; M.ink(0x5d6a68, SURF.plain, 0); K.sheet([x0, y - 0.006, POOL.z0], [POOL.x1 - x0, 0, 0], [0, 0, POOL.z1 - POOL.z0], [0, 1, 0], 1);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (roll(i, j, 91) < 0.035) continue; const x = x0 + (i + 0.5) * a, z = POOL.z0 + (j + 0.5) * b, dx = x - 4.6, dz = z + 0.75, r = Math.hypot(dx, dz), t = Math.atan2(dz, dx), edge = Math.min(x - x0, POOL.x1 - x, POOL.z1 - z), wave = Math.sin(x * 2.6 + 0.9 * Math.sin(z * 2.1)) + Math.sin(z * 3.4 + x * 0.7);
    M.ink(edge < 0.3 ? (edge > 0.13 ? 0xb98d38 : 0x294e5e) : r < 0.46 ? 0xd1a13c : r < 0.98 && Math.cos(t * 12) > (r - 0.46) * 2.6 - 0.75 ? 0xc48a35 : r < 1.1 ? 0x24485a : wave > 0.85 ? 0xc9d3c5 : wave > 0.1 ? 0x5f9b9a : wave > -0.8 ? 0x3f7a86 : 0x2f5f73, SURF.plain, 0.1); const e = 0.007; K.Q([x - a / 2 + e, y, z - b / 2 + e], [x + a / 2 - e, y, z - b / 2 + e], [x + a / 2 - e, y, z + b / 2 - e], [x - a / 2 + e, y, z + b / 2 - e], [0, 1, 0]); }
}
/* the mountain, come in at the end wall */
function rock(K) {
  const n = 20, m = 15, x = (i, j) => { const z = -1 + 2 * i / n, y = j / m, bulge = 1.25 + 0.7 * Math.sin(i * 0.9 + 1.4) * (1 - y) + 0.5 * roll(i, j, 5) + 0.35 * roll(i >> 1, j >> 1, 8); return H.hx - 0.02 - bulge * Math.pow(1 - y, 0.55) * (1 - 0.35 * z * z); }, P = (i, j) => [x(i, j) + (j === 0 ? -0.1 : 0), j === 0 ? -1.2 : 4.7 * j / m + (i && i < n ? 0.12 * (roll(i, j, 2) - 0.5) : 0), -H.hz + 2 * H.hz * i / n];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), wet = Math.abs((i + 0.5) / n * 2 * H.hz - H.hz + 0.95) < 0.55 && j < 6; K.M.ink([0x3a3d43, 0x33363c, 0x43464d, 0x2e3136][(roll(i, j, 3) * 4) | 0], SURF.plain, 0.1); if (wet) K.M.col.multiplyScalar(0.7); const f = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; const k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...k) || 1; return k.map((g) => (k[0] > 0 ? -g : g) / l); }; if ((i + j) % 2) { K.T(a, b, c, f(a, b, c)); K.T(a, c, d, f(a, c, d)); } else { K.T(a, b, d, f(a, b, d)); K.T(b, c, d, f(b, c, d)); } }
  /* (the same rock, solid: a slice of it to each metre) */
  for (let i = 0; i < n; i++) for (const [j, y0, y1] of [[1, -1.2, 0.9], [4, 0.9, 2], [8, 2, 4.6]]) { const q = Math.min(x(i, j), x(i + 1, j)); K.solid(q, H.hx + 0.5, y0, y1, -H.hz + 2 * H.hz * i / n, -H.hz + 2 * H.hz * (i + 1) / n); }
}
/* a column out of a temple */
function column(K, x, z, top) { const { M } = K, r = 0.19; M.ink(N.marble, SURF.plaster, 0.03); K.b(x - 0.29, x + 0.29, 0, 0.12, z - 0.29, z + 0.29); M.drum(x, 0.12, z, 0.27, 0.22, 0.12, 16, false); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, m = (a + b) / 2, P = (t, q, y) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q]; for (let k = 0; k < 4; k++) { const y = 0.24 + (top - 0.66) * k / 4, Y = 0.24 + (top - 0.66) * (k + 1) / 4, q = r * (1 - 0.03 * k), Q = r * (1 - 0.03 * (k + 1)); M.ink(N.marble, SURF.plaster, 0.02); K.Q(P(a, q, y), P(m, q - 0.022, y), P(m, Q - 0.022, Y), P(a, Q, Y), [Math.cos(a + 0.5), 0, Math.sin(a + 0.5)]); K.Q(P(m, q - 0.022, y), P(b, q, y), P(b, Q, Y), P(m, Q - 0.022, Y), [Math.cos(b - 0.5), 0, Math.sin(b - 0.5)]); } }
  M.ink(N.marble, SURF.plaster, 0.03).drum(x, top - 0.42, z, 0.19, 0.31, 0.24, 12, false); K.b(x - 0.32, x + 0.32, top - 0.18, top - 0.07, z - 0.32, z + 0.32); for (const e of [-1, 1]) M.log(x + e * 0.26, top - 0.25, z, 0.08, 0.27, 9, 1); K.round(x, z, 0.27, 0, top); }

function pews(K, x, z, yaw, hx) { K.sub(x, 0, z, yaw, () => { K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) { K.b(e * hx - 0.05, e * hx + 0.05, 0, 0.98, -0.3, 0.26); K.M.ink(W.oak3, SURF.wood, 0.04).drum(e * hx, 0.98, -0.12, 0.06, 0.1, 0.1, 7, false).drum(e * hx, 1.08, -0.12, 0.1, 0.02, 0.16, 7, false); K.ink(W.oak2, SURF.wood, 0.05); } K.b(-hx, hx, 0.4, 0.46, -0.26, 0.2); K.ink(W.oak3, SURF.wood, 0.05); for (let i = 0; i < 5; i++) K.b(-hx + 2 * hx * i / 5 + 0.02, -hx + 2 * hx * (i + 1) / 5 - 0.02, 0.46, 0.9, -0.3, -0.26); K.top(-hx, hx, 0.46, -0.26, 0.2); K.solid(-hx, hx, 0.4, 0.95, -0.33, -0.24); }); }
const LINEN = [N.white, 0xd8d0bd, 0xbdb6a4];
/* linen, folded, in a heap of `n` */
function folded(K, x, y, z, n, seed = 0) { for (let i = 0; i < n; i++) { K.M.ink(LINEN[(roll(i, seed, 3) * 3) | 0], SURF.cloth, 0.04); const d = 0.015 * (roll(seed, i, 4) - 0.5); K.b(x - 0.17 + d, x + 0.17 + d, y + i * 0.062, y + i * 0.062 + 0.054, z - 0.12, z + 0.12); } }
/* pegs in this frame's wall, and what hangs on them */
function pegs(K, x0, x1, y, what) { K.ink(W.oak3, SURF.wood, 0.05); K.b(x0, x1, y - 0.05, y + 0.05, 0.08, 0.12); const n = what.length; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; K.ink(W.oak, SURF.wood, 0.05); K.beam([x, y, 0.1], [x, y + 0.03, 0.24], 0.03, 0.03); const w = what[i]; if (!w) continue; const [ink, l, k] = w; for (const [s, e] of [[1, 0.31], [-1, 0.16]]) for (let j = 0; j < 4; j++) { const p = (j / 4 - 0.5) * k, q = ((j + 1) / 4 - 0.5) * k, f = (j % 2 ? 0.045 : 0) * s, g = (j % 2 ? 0 : 0.045) * s; K.M.ink(ink, SURF.cloth, 0.04); K.Q([x + p, y - l, e + f], [x + q, y - l, e + g], [x + q * 0.35, y, 0.235 + g * 0.3 + 0.012 * s], [x + p * 0.35, y, 0.235 + f * 0.3 + 0.012 * s], [0, 0, s], 0.75, 0.75, 1, 1); } } }

function west(K) {
  /* the screen between the leaving of clothes and the water: boards, not to the roof, a way round its end */
  const X = -3.5; K.ink(W.oak2, SURF.wood, 0.05); for (const z of [-3.86, -1.6, 0.55]) K.b(X - 0.08, X + 0.08, 0, 2.35, z - 0.07, z + 0.07); K.sub(X, 0, 0, PI / 2, () => K.planks(-0.5, 3.86, 0.02, 2.2, -0.02, W.board2, 0.22)); K.b(X - 0.1, X + 0.1, 2.2, 2.32, -3.86, 0.62); K.solid(X - 0.09, X + 0.09, 0, 2.35, -3.9, 0.62);
  /* where clothes are left: benches from a church, pegs, boots under them; the stove that dries it all */
  K.sub(X - 0.04, 0, -1.6, -PI / 2, () => { pegs(K, -1.9, 1.9, 1.75, [[N.blue, 1.05, 0.5], null, [N.fur, 1.15, 0.56], [0x59626a, 0.85, 0.42], null, [N.red, 1.0, 0.46], [LINEN[0], 0.8, 0.4]]); }); pews(K, X - 0.45, -1.6, -PI / 2, 1.5); K.boots(X - 0.72, 0, -0.55, -PI / 2); K.boots(X - 0.8, 0, -2.3, -PI / 2 + 0.3); K.boots(X - 0.72, 0, -2.85, -PI / 2);
  K.stove(-10.75, 0.55, underRoof(H, 0.55), PI / 2); K.wash([-11.45, 2.55, -1.3], [-9.3, 2.75, 2.5], [LINEN[0], LINEN[1], null, LINEN[2], LINEN[0]], 0.72);
  K.sub(-8.0, 0, 3.86, PI, () => { K.shelves(-1.35, 1.35, 0.03, 0.42, [0.45, 0.9, 1.3], 9, () => 0); for (const [y, k] of [[0.45, 1], [0.9, 2]]) for (let i = 0; i < 5; i++) folded(K, -1.0 + i * 0.5, y + 0.03, 0.24, 2 + ((i * 3 + k) % 4), i + k * 7); }); K.basket(-6.2, 0, 3.35, 0.32, 0.5, LINEN[0]);
  K.tubseat(-9.6, 1.45, PI * 0.72, N.white); K.stool(-9.55, -0.35, 0.44); K.skin(-9.4, 0, 0.6, 0.3, 1.7, N.white, true);
  /* a font, out of the church the benches came from: warm water to wash one's face, and the looking-glass over it off some lady's table */
  K.sub(-4.7, 0, 3.15, 0, () => { const { M } = K; M.ink(N.rock3, SURF.slab, 0.04).drum(0, 0, 0, 0.27, 0.27, 0.12, 8, true).drum(0, 0.12, 0, 0.16, 0.13, 0.5, 8, false).drum(0, 0.62, 0, 0.17, 0.4, 0.24, 8, false).drum(0, 0.86, 0, 0.4, 0.41, 0.1, 8, false); M.ink(0x6fa3a0, SURF.plain, 0).drum(0, 0.92, 0, 0.36, 0.36, 0.012, 8, true); M.ink(N.rock3, SURF.slab, 0.04); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; K.Q([Math.cos(a) * 0.35, 0.96, Math.sin(a) * 0.35], [Math.cos(b) * 0.35, 0.96, Math.sin(b) * 0.35], [Math.cos(b) * 0.41, 0.96, Math.sin(b) * 0.41], [Math.cos(a) * 0.41, 0.96, Math.sin(a) * 0.41], [0, 1, 0]); } K.round(0, 0, 0.38, 0, 0.96); });
  K.sub(-4.7, 0, H.hz, PI, () => { K.M.ink(N.gilt, SURF.plain, 0.06); K.b(-0.27, 0.27, 1.3, 1.36, 0.1, 0.17); K.b(-0.27, 0.27, 1.98, 2.04, 0.1, 0.17); for (const e of [-1, 1]) K.b(e * 0.24 - 0.03, e * 0.24 + 0.03, 1.36, 1.98, 0.1, 0.17); K.M.ink(0x8d9a9d, SURF.plain, 0.02); K.b(-0.21, 0.21, 1.36, 1.98, 0.1, 0.125); });
  /* about the plunge: kerb, a rope to hold, ice stacked by it with the saw still in */
  const P = COLDP; K.ink(N.rock3, SURF.slab, 0.1); K.b(P.x0 - 0.28, P.x1 + 0.02, 0, 0.09, P.z0 - 0.28, P.z0); K.b(P.x0 - 0.28, P.x1 + 0.02, 0, 0.09, P.z1, P.z1 + 0.28); K.b(P.x0 - 0.28, P.x0, 0, 0.09, P.z0, P.z1); K.top(P.x0 - 0.28, P.x1 + 0.02, 0.09, P.z0 - 0.28, P.z0); K.top(P.x0 - 0.28, P.x1 + 0.02, 0.09, P.z1, P.z1 + 0.28); K.top(P.x0 - 0.28, P.x0, 0.09, P.z0, P.z1);
  K.M.ink(0xbfd6de, SURF.plain, 0.05); for (const [x, y, z, a] of [[-10.55, 0, -2.75, 0.1], [-10.5, 0, -2.15, -0.08], [-10.5, 0.34, -2.45, 0.35]]) K.sub(x, y, z, a, () => K.b(-0.4, 0.4, 0.004, 0.33, -0.26, 0.26)); K.solid(-11, -10.05, 0, 0.67, -3.05, -1.85);
  K.sub(-10.45, 0.68, -2.45, 0.35, () => { K.M.ink(W.steel, SURF.plain, 0.03); K.b(-0.3, 0.32, 0, 0.012, -0.05, 0.05); K.ink(W.oak3, SURF.wood); K.b(0.32, 0.5, -0.004, 0.03, -0.06, 0.06); });
  /* ice in it still */
  for (const [x, z, s, a] of [[-8.95, -2.93, 0.22, 0.3], [-7.9, -1.76, 0.2, 1.1], [-7.75, -2.95, 0.17, 2]]) K.sub(x, P.top - 0.02, z, a, () => { K.M.ink(0xd5e6ea, SURF.plain, 0.03); K.b(-s, s, -0.05, 0.045, -s * 0.7, s * 0.6); });
}
function hall(K) {
  /* what holds the roof at the water's edge: three columns, and a mast */
  const Z = POOL.z1 + 0.42; for (const x of [0.35, 6.05, 8.9]) column(K, x, Z, H.E - 0.08); K.M.ink(W.oak3, SURF.wood, 0.05).drum(3.2, 0, Z, 0.2, 0.17, H.E - 0.08, 12, false); K.M.ink(N.rope, SURF.thatch, 0.06); for (const y of [0.5, 1.9, 2.05]) K.M.drum(3.2, y, Z, 0.215, 0.215, 0.12, 12, false); K.round(3.2, Z, 0.21, 0, H.E); K.ink(W.oak2, SURF.wood, 0.05); K.beam([-3.5, H.E + 0.03, Z], [H.hx, H.E + 0.03, Z], 0.24, 0.26);
  /* the pool's edge: worn slabs, a hand's breadth over the water */
  K.ink(N.rock3, SURF.slab, 0.12); for (let i = 0; i < 12; i++) { const a = POOL.x0 + (POOL.x1 - POOL.x0) * i / 12, b = POOL.x0 + (POOL.x1 - POOL.x0) * (i + 1) / 12; K.b(a + 0.006, b - 0.006, -0.16, 0.018, POOL.z1 - 0.05, POOL.z1 + 0.4); K.b(a + 0.006, b - 0.006, -0.16, 0.018, POOL.z0 - 0.4, POOL.z0 + 0.05); }
  K.ink(N.rock3, SURF.slab, 0.1); for (let i = 0; i < Math.round((POOL.x1 - SEAT.x0) / 0.9); i++) { const l = (POOL.x1 - SEAT.x0) / Math.round((POOL.x1 - SEAT.x0) / 0.9), a = SEAT.x0 + i * l; K.b(a + 0.005, a + l - 0.005, POOL.deep, SEAT.y, POOL.z0 + 0.01, SEAT.z1); } K.solid(SEAT.x0, POOL.x1, POOL.deep - 0.2, SEAT.y - 0.05, POOL.z0, SEAT.z1);
  for (let i = 0; i < 5; i++) { const l = (POOL.x1 - SEAT2.x0) / 5, a = SEAT2.x0 + i * l; K.b(a + 0.005, a + l - 0.005, POOL.deep, SEAT2.y, SEAT2.z0, POOL.z1 - 0.01); } K.solid(SEAT2.x0, POOL.x1, POOL.deep - 0.2, SEAT2.y - 0.05, SEAT2.z0, POOL.z1);
  /* the spring: a seal off some ship's bow, the rock's water running out from under it */
  K.head('seal', 9.85, 1.3, -0.95, -PI / 2, 1.35, 0x41616a); K.M.ink(N.gilt, SURF.plain, 0.05); K.sub(9.42, 1.16, -0.95, -PI / 2, () => { K.tube([[0, 0.05, -0.55], [0, 0.02, -0.1], [0, -0.03, 0.1]], 0.13, 0.12, { n: 12, cap: false }); });
  /* along the front wall: benches, linen on pegs over them; and the bell of a ship, for who has sat too long */
  pews(K, 5.35, 3.45, PI, 1.25); pews(K, 8.45, 3.45, PI, 1.1); K.sub(6.9, 0, H.hz, PI, () => pegs(K, -0.42, 0.42, 1.7, [[LINEN[0], 0.85, 0.42], [LINEN[2], 0.8, 0.4]])); K.sub(4.0, 0, H.hz, PI, () => pegs(K, -0.42, 0.42, 1.7, [[LINEN[1], 0.85, 0.4], [N.green, 1.0, 0.48]])); K.boots(4.9, 0, 3.05, PI); folded(K, 8.9, 0.46, 3.45, 3, 11); K.sub(2.75, 0, 3.35, PI, () => { K.kist(0, 0, 0.5, 0.26, 0.46, 0x3b5560); folded(K, -0.2, 0.47, 0, 4, 5); folded(K, 0.24, 0.47, 0.02, 2, 6); });
  /* and by the door what they came in: coats and furs on pegs either side of it, with the boots under them (Session 4089) */
  K.sub(1.72, 0, H.hz, PI, () => pegs(K, -0.72, 0.72, 1.72, [[N.fur, 1.12, 0.54], [0x4d4238, 0.95, 0.44], [N.blue, 1.02, 0.46], [0x59463a, 1.1, 0.5]])); K.sub(-1.66, 0, H.hz, PI, () => pegs(K, -0.66, 0.66, 1.72, [[0x6b5f50, 1.05, 0.48], [N.red, 0.92, 0.42], [N.white, 1.1, 0.54]])); for (const [x, z, a] of [[1.2, 3.62, 0.1], [1.62, 3.6, -0.12], [2.05, 3.63, 0.2], [-1.3, 3.6, 0.1], [-1.72, 3.63, -0.15], [-2.1, 3.58, 0.3]]) K.boots(x, 0, z, PI + a);
  K.bell(1.55, 2.0, 3.2, 0.13, H.E + 0.1, undefined, 0.35);
  /* a shield that carries cups over the water, a chair by the steps for whoever only came to talk, a painted lady too stout for any door, who minds the coats */
  K.sub(5.6, POOL.top + 0.045, -1.75, 0.4, () => { K.tray(0, 0, 0, 0.42); K.jug(-0.12, 0.04, 0.08, 0x35566c); K.mug(0.14, 0.04, 0.1); K.mug(0.1, 0.04, -0.14); K.plate(-0.16, 0.04, -0.16, 1); });
  K.gilded(-1.6, 2.35, PI * 0.8, 0x4f6a5a); K.lady(-2.75, -3.1, PI * 0.28, { coat: LINEN[1], hat: true });
  K.sub(1.7, 0, -H.hz, 0, () => { K.portrait(0, 2.0, 0.09, 0.62, 0.42, 2); });
  for (const [x, z, y] of [[-1.1, 1.2, 2.55], [4.6, 2.35, 2.55], [8.0, -0.6, 3.2], [2.4, -1.2, 3.3]]) K.lamp1(x, y, z, H.E + 0.1 + (z < 1.3 ? H.rise * (1 - Math.abs(z) / H.hz) : 0), 1.9, 9); K.lamp1(-6.2, 2.4, 0.75, underRoof(H, 0.75), 1.9, 9);
}

/* water one sees into: what is under it, greener with depth, and on it the light of the lamps and windows broken up. `warm` or the other */
const water = (warm) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uSky: { value: new THREE.Color() }, uTint: { value: new THREE.Color(warm ? 0x2f6f70 : 0x16303a) }, uGlow: { value: new THREE.Color(warm ? 0xffb066 : 0xbfd8e6) }, uA: { value: warm ? 0.36 : 0.62 }, uP: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec3 vW; varying vec2 vU; void main() { vU = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uTime, uA; uniform sampler2D noiseTex; uniform vec3 uSky, uTint, uGlow, uP; varying vec3 vW; varying vec2 vU;
    float h(vec2 p) { return texture2D(noiseTex, p * 0.11 + uTime * vec2(0.012, 0.007)).r + 0.6 * texture2D(noiseTex, p * 0.29 - uTime * vec2(0.009, 0.021)).g; }
    void main() { vec2 e = vec2(0.09, 0.0); float a = h(vU), d1 = h(vU + e) - a, d2 = h(vU + e.yx) - a; float pr = length(vU - uP.xy); float ring = sin(pr * 13.0 - uTime * 7.0) * exp(-pr * 1.4) * uP.z; vec3 n = normalize(vec3(d1 * 1.5 + ring * 0.12, 1.0, d2 * 1.5 + ring * 0.12)), v = normalize(cameraPosition - vW), r = reflect(-v, n);
      float f = 0.04 + 0.96 * pow(max(1.0 - max(dot(n, v), 0.0), 0.0), 5.0); float lamp = pow(max(0.5 + 0.5 * sin(r.x * 9.0 + 1.0) * cos(r.z * 7.0), 0.0), 6.0) * smoothstep(0.15, 0.9, r.y);
      vec3 c = uTint * (0.25 + 0.55 * uSky) + uSky * (f * 0.7 + 0.05) + uGlow * (lamp * 0.22 + 0.1 * f); gl_FragColor = vec4(c * 0.8, clamp(uA + f * 0.6 + lamp * 0.15, 0.0, 0.94)); }` });
function waters(g) {
  const flat = (P, warm, name) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0).rotateX(-PI / 2).translate((P.x0 + P.x1) / 2, P.top, (P.z0 + P.z1) / 2), water(warm)); m.rotation.y = YAW; m.name = name; m.renderOrder = 3; m.updateMatrix(); g.add(m); return m; }, hot = flat(POOL, true, 'mark-baths:hot'), cold = flat(COLDP, false, 'mark-baths:cold');
  /* what falls from the spout */
  const F = new THREE.PlaneGeometry(1, 1, 5, 12), p = F.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), s = p.getX(i); p.setXYZ(i, 9.33 - 0.3 * Math.sqrt(t) - 0.05 * Math.cos(s * 3), 1.17 - t * 1.29, -0.95 + s * (0.2 + 0.16 * t)); }
  const fall = new THREE.Mesh(F, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uSky: hot.material.uniforms.uSky }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uTime; uniform sampler2D noiseTex; uniform vec3 uSky; varying vec2 vU; void main() { float a = texture2D(noiseTex, vec2(vU.x * 0.5, vU.y * 0.12 + uTime * 0.5)).r, b = texture2D(noiseTex, vec2(vU.x * 1.4, vU.y * 0.25 + uTime * 0.8)).g, k = smoothstep(0.35, 0.8, a * 0.6 + b * 0.6), e = smoothstep(0.0, 0.16, vU.x) * smoothstep(1.0, 0.84, vU.x); gl_FragColor = vec4(vec3(0.12, 0.13, 0.12) + uSky * 0.35 * (0.4 + k), e * (0.28 + 0.5 * k)); }' })); fall.rotation.y = YAW; fall.name = 'mark-baths:fall'; fall.renderOrder = 4; g.add(fall);
  return { hot: hot.material.uniforms, cold: cold.material.uniforms };
}

const CHANGE = [-5.1, -1.0];
const at = (x, z) => spot({ yaw: YAW }, x, z), STAND = at(0, 3.15), CO = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * H.hx, b * H.hz)); let live = null, was = '', pour = 0;
export const BATHS = {
  id: 'mark-east-baths', name: 'The Hot Baths', within: 'Within the hot baths of the Mark', door: { x: 802.693, z: 84.34, y: 54.12, yaw: 2.8395 }, stand: [STAND[0], STAND[1], YAW], leave: { x: STAND[0], z: STAND[1], r: 1.3 },
  roof: (X, Z) => underRoof(H, back(YAW, X, Z)[1]), light: { ...DIM, day: { ...DIM.day, fogD: 0.016, fog: [0.11, 0.115, 0.115] }, night: { ...DIM.night, fogD: 0.018, fog: [0.055, 0.04, 0.03] } }, air: 0.3, step: (X, Z) => (back(YAW, X, Z)[0] < -3.5 ? 'step_wood' : 'step_stone'),
  plan: [[Math.min(...CO.map((p) => p[0])), Math.min(...CO.map((p) => p[1])), Math.max(...CO.map((p) => p[0])), Math.max(...CO.map((p) => p[1]))]],
  zone: (Z) => { Z.ground = (X, Zz) => { const [x, z] = back(YAW, X, Zz); return ground(x, z); }; Z.water = (X, Zz) => { const [x, z] = back(YAW, X, Zz); return inP(POOL, x, z) ? POOL.top : inP(COLDP, x, z) ? COLDP.top : -60; }; Z.bath = (X, Zz) => { const [x, z] = back(YAW, X, Zz); return inP(POOL, x, z) ? 'hot' : inP(COLDP, x, z) ? 'ice' : null; }; },
  deep: POOL.deep,
  /* whether one behind the screen, where clothes are changed, is out of your sight and the camera's (Session 4089) */
  hid: (p) => [p.pos, G.camera.position].every((q) => { const [x, z] = back(YAW, q.x, q.z), b = CHANGE; return x > -3.3 && b[1] + (z - b[1]) * (-3.5 - b[0]) / (x - b[0]) < 0.35; }),
  *build(g, zone) {
    const K = new Berth(zone, 40431, YAW); walls(K, { ...H, lights: LIGHTS, door: { u: 0, hw: 0.85, h: 2.15 }, inks: [0x5a4a3a, 0x4d3f31, 0x64523f, 0x453829], gain: 2.0 }); yield; gabled(K, { ...H, at: [-8, -3.5, 0.35, 3.2, 6.05, 8.9], ends: { L: [[0, 4.04, 0.72, 0.85]], R: [[0, 5.6, 0.72, 0.85]] }, gain: 2.4 }); yield;
    /* the floor: flags about the water, boards where one stands in bare feet */
    for (const [a, b, c, d] of [[-3.5, H.hx, POOL.z1 + 0.4, H.hz], [-3.5, POOL.x0, -H.hz, POOL.z1 + 0.4], [POOL.x0, POOL.x1, -H.hz, POOL.z0 - 0.4], [POOL.x1, H.hx, -H.hz, POOL.z1 + 0.4]]) { K.pavers(a, b, c, d, 0.0, 0.62, STONES, SURF.slab); yield; }
    for (const [a, b, c, d] of [[-H.hx, -3.5, COLDP.z1, H.hz], [-H.hx, COLDP.x0, -H.hz, COLDP.z1], [COLDP.x0, COLDP.x1, -H.hz, COLDP.z0], [COLDP.x1, -3.5, -H.hz, COLDP.z1]]) K.decking(a, b, c, d); yield;
    pit(K, POOL, 1, null, [0x3e6f76, SURF.plain]); mosaic(K); yield; pit(K, COLDP, -1, 0x33373e, [0x3a3e45, SURF.stone]); rock(K); yield; west(K); yield; hall(K); yield;
    const c = K.chestAt('baths', -11.05, 3.2, 0, PI * 0.62, { small: true, reach: 1 }), out = K.close(g, 'mark-east-baths', { lamp: [1.6, 2.5] }), u = waters(g); live = { tick: out.tick, u }; return { ...out, chests: [c] };
  },
  tick(p, dt) {
    if (!live) return; live.tick(p, dt); const k = DAY.k, [x, z] = back(YAW, p.pos.x, p.pos.z), in1 = inP(POOL, x, z) && p.wet > 0.1, in2 = inP(COLDP, x, z) && p.wet > 0.1, go = Math.hypot(p.vel.x, p.vel.z);
    for (const w of [live.u.hot, live.u.cold]) { w.uSky.value.setRGB(0.09 + 0.36 * k, 0.065 + 0.42 * k, 0.045 + 0.47 * k); const on = w === live.u.hot ? in1 : in2; w.uP.value.set(x, z, on ? 0.25 + Math.min(1, go / 2) * 0.75 : w.uP.value.z * Math.max(0, 1 - 3 * dt)); }
    /* (what each does to you is game/coldland.js's: `bath`, on the zone; Session 4089) */
    const now = in1 ? 'hot' : in2 ? 'cold' : ''; if (now !== was) { if (now === 'hot') say('step_water', p.pos, 1); was = now; } 
    if (G.noDraw || !G.fx) return; const R = Math.random, light = 0.2 + 0.5 * k;
    /* steam off it all the time, thicker by the spout, leaning up to the louvre */
    pour += dt * 20; while (pour > 1) { pour--; const near = R() < 0.3, X = near ? 8.4 + R() * 0.8 : POOL.x0 + R() * (POOL.x1 - POOL.x0), Zz = near ? -1.6 + R() * 1.3 : POOL.z0 + R() * (POOL.z1 - POOL.z0), q = at(X, Zz); G.fx.soft.emit(q[0], POOL.top + 0.12, q[1], (R() - 0.5) * 0.18, 0.2 + R() * 0.28, (R() - 0.5) * 0.18, 4 + R() * 2.5, 0.4 + R() * 0.3, light * 1.04, light, light * 0.94, near ? 0.09 : 0.075, -0.02, 0.1, 0.32); }
  },
  /* who sits and stands where (mark-folk-bath.js): [who, x, z, the way they look, what they do, how high]. In the water they have the pool's edge at their back */
  keep: keepOf(YAW, [['west-1', 2.3, -2.72, PI, 'sit', SEAT.y], ['west-2', 4.2, -2.72, PI - 0.25, 'sit', SEAT.y], ['west-3', 5.35, -2.72, PI + 0.25, 'sit', SEAT.y], ['west-4', 7.7, -2.72, PI, 'sit', SEAT.y], ['east-1', 5.3, 0.83, 0.1, 'sit', SEAT2.y], ['east-2', 7.35, 0.83, -0.05, 'sit', SEAT2.y],
    ['brink', -6.15, -2.35, PI / 2, 'stand'], ['plunge', -8.45, -2.35, -PI / 2, 'stand', COLDP.deep], ['dress-1', -4.1, -2.3, PI / 2, 'sit'], ['dress-2', -4.1, -1.2, PI / 2, 'sit'], ['changing', ...CHANGE, -PI / 2, 'stand'],
    ['bench-1', 4.9, 3.35, 0, 'sit'], ['bench-2', 8.2, 3.35, 0, 'sit'], ['talker', -1.6, 2.35, -PI * 0.2, 'sit'], ['keeper', -5.4, 1.9, PI / 2, 'work'], ['stove', -9.6, 1.45, PI * 0.35, 'sit']]),
};
