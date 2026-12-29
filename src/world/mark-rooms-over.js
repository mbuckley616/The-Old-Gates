/* global THREE */
/* The Mark, piece 16: the house over the drop, within (Session 4043). `mark:west:over`, on the seaward lip of the ravine on the fifth terrace, its back half out over nothing on struts. That half of its floor is
   boards laid a hand apart, and the ravine is under them: thirty metres of black rock, a bridge, the frozen beck. The wind comes up between them and brings snow.
   WHOSE IT IS, told by things and by nothing else. One who was the look-out of a ship, is old, lives alone and has one leg. One chair and one of everything on the table; a boot by the door without its fellow, a
   crutch, and a leg of whalebone. The mast-head barrel they stood in is up in the loft at the window toward the sea, with a glass on its rim, and every ship that came in is a stroke on the boards beside it. On the long
   shelf are seven small ships, one for each captain's; there is a place for an eighth, and a candle burns in it. They have slept over a drop all their life and cannot sleep without one.
   Nobody is in it (piece 17). In the house's metres: x along its front, z out of its door, the floor at 0; the ravine lies toward -z */
import { G } from '../game/ctx.js';
import { Berth, N, W, SURF, spot, keepOf, roll, DIM, DAY } from './mark-rooms-kit.js';
import { walls } from './mark-rooms-house.js';

const PI = Math.PI, TAU = PI * 2, YAW = 1.26865, HX = 3.62, HZ = 4.68, LOFT = 3.56, TOP = 7.2;
/* the boards begin at LIP; the loft is over the half that stands on rock */
const LIP = -0.35, EDGE = 0.05, GAP = 0.085, BOARD = 0.23, HOLE = { x: -2.35, z: -3.3, r: 0.46 };
const LIGHTS = { F_: [[-2.6, 1.45, 0.72, 0.87], [2.6, 1.45, 0.72, 0.87], [-2.6, 5.01, 0.72, 0.87], [0, 5.01, 0.72, 0.87], [2.6, 5.01, 0.72, 0.87]], L: [[0, 1.45, 0.72, 0.87], [-2.6, 4.72, 1.25, 1.15]], R: [[3.3, 1.45, 0.72, 0.87], [-3.3, 5.01, 0.72, 0.87]], B: [[-1.9, 1.2, 1.0, 1.2], [1.9, 1.2, 1.0, 1.2], [0, 4.5, 1.1, 1.3]] };
const INKS = [0x4a3a2c, 0x3e3024, 0x56442f, 0x352920, 0x5f4c38];

/* the floor over the drop: boards a hand apart on two great beams and their joists; one stands on all of it alike */
function open(K) {
  const n = Math.floor(2 * HX / (BOARD + GAP)), w = 2 * HX / n; for (let i = 0; i < n; i++) { const a = -HX + i * w + GAP / 2, b = -HX + (i + 1) * w - GAP / 2; const ends = [-HZ + 0.02, -HZ + 1.2 + 1.8 * roll(i, 3), LIP].sort((p, q) => p - q); for (let k = 0; k < 2; k++) { const z0 = ends[k] + 0.01, z1 = ends[k + 1] - 0.01, cut = a < HOLE.x + HOLE.r && b > HOLE.x - HOLE.r; K.ink([N.deck[0], N.deck[2], N.deck[4], N.grey][(roll(i, k, 5) * 4) | 0], SURF.wood, 0.1); for (const [p, q] of cut ? [[z0, Math.min(z1, HOLE.z - HOLE.r)], [Math.max(z0, HOLE.z + HOLE.r), z1]] : [[z0, z1]]) if (q > p + 0.02) K.b(a, b, -0.055, 0.004 * roll(i, k), p, q); } }
  K.ink(W.oak2, SURF.wood, 0.05); for (const z of [LIP - 0.12, -1.55, -2.72, -3.88, -HZ + 0.12]) K.b(-HX, HX, -0.24, -0.06, z - 0.075, z + 0.075); for (const x of [-2.7, 0, 2.7]) K.beam([x, -0.4, LIP + 1], [x, -0.4, -HZ - 0.4], 0.3, 0.3);
  /* the struts under it, back to the rock */
  for (const x of [-2.7, 0, 2.7]) { K.beam([x, -0.5, -HZ + 0.5], [x, -5.2, LIP + 0.4], 0.24, 0.24); K.beam([x, -0.5, -2.3], [x, -3.0, LIP + 0.35], 0.18, 0.18); }
  K.deck(-HX, HX, -HZ, LIP, 0, 0.3);
}
/* the hatch, its kerb, and the winch that brings the water up out of the beck */
function winch(K) {
  const { x, z, r } = HOLE; K.ink(W.oak3, SURF.wood, 0.05); for (const e of [-1, 1]) { K.b(x - r - 0.07, x + r + 0.07, 0.006, 0.42, z + e * (r + 0.035) - 0.035, z + e * (r + 0.035) + 0.035); K.b(x + e * (r + 0.035) - 0.035, x + e * (r + 0.035) + 0.035, 0.006, 0.42, z - r, z + r); } K.solid(x - r - 0.07, x + r + 0.07, 0, 0.42, z - r - 0.07, z + r + 0.07); K.solid(x - r + 0.02, x + r - 0.02, 0, 1.3, z - 0.12, z + 0.12);
  for (const e of [-1, 1]) { K.ink(W.oak, SURF.wood, 0.05); for (const q of [-1, 1]) K.beam([x + e * (r + 0.14), 0, z + q * 0.36], [x + e * (r + 0.14), 1.14, z], 0.08, 0.08); } K.M.ink(W.oak3, SURF.wood, 0.05).log(x, 1.12, z, 0.1, r + 0.24, 10, 0); K.M.ink(N.rope, SURF.thatch, 0.1); for (let i = 0; i < 7; i++) K.M.log(x - 0.2 + i * 0.06, 1.12, z, 0.13, 0.028, 10, 0);
  K.ink(W.iron2, SURF.plain, 0.02); K.beam([x + r + 0.26, 1.12, z], [x + r + 0.26, 0.8, z + 0.12], 0.035, 0.035); K.beam([x + r + 0.24, 0.8, z + 0.12], [x + r + 0.44, 0.8, z + 0.12], 0.035, 0.035); K.M.ink(N.rope, SURF.thatch); K.beam([x + 0.04, 1.05, z + 0.11], [x + 0.04, -21, z + 0.11], 0.024, 0.024); K.bucket(x + 0.04, -21.6, z + 0.11, 0.17, 0.3);
  K.bucket(x + r + 0.55, 0.004, z - 0.55, 0.17, 0.3, true);
}
/* a rope for a hand, where another house has a rail */
function rope(K, pts, posts = true) { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], P = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? 0.12 * Math.sin(t * PI) : 0)), n = 6; K.M.ink(N.rope, SURF.thatch, 0.06); for (let k = 0; k < n; k++) K.beam(P(k / n), P((k + 1) / n), 0.028, 0.028); } if (posts) for (const p of pts) { K.ink(W.oak2, SURF.wood, 0.05); K.b(p[0] - 0.05, p[0] + 0.05, p[1] - 0.95, p[1] + 0.06, p[2] - 0.05, p[2] + 0.05); } }

function low(K) {
  /* the floor on the rock, and what is by the door: one boot, a crutch, a coat for all weathers */
  K.decking(-HX, HX, LIP, HZ); K.ink(W.oak2, SURF.wood, 0.05); K.b(-HX, HX, -0.05, 0.03, LIP - 0.05, LIP + 0.05);
  K.sub(1.28, 0, 4.35, PI + 0.3, () => { K.M.ink(W.leather, SURF.plain, 0.05).drum(0, 0.03, -0.05, 0.06, 0.075, 0.36, 8); K.b(-0.055, 0.055, 0, 0.1, -0.12, 0.15); }); K.ink(W.board3, SURF.wood, 0.06); K.beam([1.62, 0.01, 4.3], [1.72, 1.24, 4.6], 0.045, 0.045); K.beam([1.5, 1.26, 4.58], [1.94, 1.24, 4.62], 0.06, 0.07);
  K.sub(0, 0, HZ, PI, () => { K.ink(W.oak3, SURF.wood, 0.05); K.b(-2.02, -1.24, 1.72, 1.8, 0.08, 0.12); }); K.sub(1.62, 0, HZ - 0.14, PI, () => { K.hung([-0.28, 1.76, 0.08], [0.22, 1.76, 0.08], 1.15, 0x4b5350, 3); });
  /* the stove, one chair at it, one cup; the bearskin; wood split small */
  K.stove(-2.55, 1.05, LOFT - 0.16, PI / 2); K.gilded(-1.25, 1.55, -PI / 2 - 0.35, 0x4f6a5a); K.skin(-1.4, 0, 0.85, 1.3, 1.8, N.fur); K.stool(-1.5, 2.35, 0.42); K.mug(-1.52, 0.42, 2.33);
  for (let i = 0; i < 10; i++) { K.M.ink([W.oak3, W.board2, 0x5d4a37][i % 3], SURF.wood, 0.1); K.M.log(-3.25 + (i % 4) * 0.13 + (i > 7 ? 0.12 : i > 3 ? 0.06 : 0), 0.07 + (i > 7 ? 2 : i > 3 ? 1 : 0) * 0.12, 2.35, 0.06, 0.3, 7, 1); } K.solid(-3.4, -2.75, 0, 0.42, 2.0, 2.7);
  /* the table under the front window: laid for one. The other stool is up on it, legs in the air */
  K.table(-2.35, 4.02, 0.72, 0.42, 0.76); K.plate(-2.6, 0.76, 3.92, 1); K.mug(-2.32, 0.76, 3.85); K.candle(-2.05, 0.76, 4.15, 0.1); K.stool(-2.55, 3.35, 0.44); K.sub(-1.92, 1.26, 4.02, 0.4, () => { K.M.ink(W.oak3, SURF.wood, 0.08).drum(0, -0.5, 0, 0.16, 0.16, 0.045, 10); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; K.beam([Math.cos(a) * 0.09, -0.46, Math.sin(a) * 0.09], [Math.cos(a) * 0.15, -0.06, Math.sin(a) * 0.15], 0.035, 0.035); } });
  /* the shelf over the drop: seven ships, and a candle where the eighth should be */
  K.sub(0, 0, -HZ, 0, () => { const y = 2.72; K.ink(W.oak3, SURF.wood, 0.05); K.b(-2.75, 2.75, y - 0.06, y, 0.1, 0.42); for (const x of [-2.3, -0.8, 0.8, 2.3]) { K.b(x - 0.04, x + 0.04, y - 0.3, y - 0.06, 0.08, 0.14); K.beam([x, y - 0.28, 0.12], [x, y - 0.06, 0.36], 0.05, 0.05); }
    for (let i = 0; i < 8; i++) { const x = -2.4 + i * 0.686; if (i === 5) { K.candle(x, y, 0.27, 0.1); K.M.ink(W.brass, SURF.plain, 0.05).drum(x, y, 0.27, 0.07, 0.08, 0.02, 10); K.lamp(x, y + 0.2, 0.42, 0.75, 3.4); continue; } K.sub(x, y + 0.09, 0.27, 0.12 * (roll(i, 4) - 0.5), () => { K.ship(0, 0, 0, 0, 0.5 + 0.06 * roll(i, 2), -0.03); K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) K.b(e * 0.11 - 0.012, e * 0.11 + 0.012, -0.088, -0.05, -0.05, 0.05); }); } });
  /* between the back windows: the bench where one sits to carve the next, chips under it; and the leg */
  K.sub(0.0, 0, -4.1, 0, () => { K.ink(W.oak3, SURF.wood, 0.06); K.b(-0.78, 0.78, 0.7, 0.77, -0.3, 0.3); for (const e of [-1, 1]) for (const q of [-1, 1]) K.beam([e * 0.66, 0.0, q * 0.24], [e * 0.6, 0.72, q * 0.2], 0.07, 0.07); K.top(-0.78, 0.78, 0.77, -0.3, 0.3); K.sub(-0.3, 0.86, 0, 0.3, () => { const { M } = K; for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const f = (k) => { const t = k / 4 - 1; return [t * 0.25, 0.05 * t * t, e * 0.07 * Math.sqrt(1 - t * t)]; }, a = f(i), b = f(i + 1); M.ink(W.board3, SURF.wood, 0.05); K.Q([a[0], -0.075, a[2] * 0.3], [b[0], -0.075, b[2] * 0.3], b, a, [0, -0.3, e]); } }); K.sub(0.25, 0.775, 0.08, 0.7, () => { K.M.ink(W.steel, SURF.plain, 0.03); K.b(0, 0.13, 0, 0.012, -0.012, 0.012); K.ink(W.oak3, SURF.wood); K.b(-0.1, 0, 0, 0.026, -0.016, 0.016); }); for (let i = 0; i < 14; i++) { K.M.ink(W.board3, SURF.wood, 0.15); const a = roll(i, 1) * 3; K.sub(0.62 * (roll(i, 2) - 0.3), 0.771, 0.24 * (roll(i, 3) - 0.5), a, () => K.b(-0.03, 0.03, 0, 0.008, -0.009, 0.009)); } }); K.stool(0.05, -3.45, 0.5);
  K.sub(1.02, 0, -4.32, 0, () => { K.tube([[0, 0.02, 0.12], [0, 0.3, 0.06], [0, 0.5, 0.02]], 0.028, 0.05); K.M.ink(W.leather, SURF.plain, 0.05).drum(0, 0.49, 0.02, 0.07, 0.1, 0.17, 10, false); });
  /* what is left of the wall: a net nobody mends now, floats, a fish */
  K.sub(HX, 0, 2.0, -PI / 2, () => { K.net([-1.2, 2.55, 0.18], [1.5, 2.35, 0.18], 0.9, { sag: 0.3, n: 11, m: 6 }); K.float(-0.6, 1.72, 0.24, 0.11); K.float(0.9, 1.6, 0.24, 0.13, 0x35566c); }); K.barrel(3.2, 4.25, 0.28, 0.8); K.sack(3.2, 3.55, 0.25, 0.5);
  K.sub(HX, 0, 0.55, -PI / 2, () => { K.kist(0, 0.3, 0.46, 0.25, 0.44, 0x35566c); });
  K.lamp1(-0.6, 2.2, 2.6, LOFT - 0.14, 1.9, 8);
}
/* the loft over the rock: the barrel, the glass, the strokes on the wall; and the hammock, slung out over the drop */
function loft(K) {
  K.storey(LOFT, [[-HX, HX, EDGE, HZ]], { along: 'x', joist: 'z', paint: 0x3a2c20, beams: W.oak2, gap: 0.8, inks: N.deck }); K.ink(W.oak2, SURF.wood, 0.05); K.beam([-HX, LOFT - 0.2, EDGE + 0.06], [HX, LOFT - 0.2, EDGE + 0.06], 0.2, 0.3); K.b(-1.4, -1.24, 0, LOFT - 0.34, EDGE - 0.02, EDGE + 0.14); K.b(1.84, 2.0, 0, LOFT - 0.34, EDGE - 0.02, EDGE + 0.14); K.solid(-1.4, -1.24, 0, 3.2, EDGE - 0.02, EDGE + 0.14); K.solid(1.84, 2.0, 0, 3.2, EDGE - 0.02, EDGE + 0.14);
  /* the stair, steep, with a rope beside it */
  K.flight(2.55, 3.45, -4.0, EDGE, 0, LOFT, 15, { ink: W.board2 }); rope(K, [[2.5, 0.95, -4.0], [2.5, 2.7, -2.0], [2.5, LOFT + 0.95, EDGE + 0.1]]); rope(K, [[2.5, LOFT + 0.95, EDGE + 0.1], [0.4, LOFT + 0.95, EDGE + 0.1], [-1.6, LOFT + 0.95, EDGE + 0.1], [-HX + 0.1, LOFT + 0.95, EDGE + 0.1]]); K.solid(-HX, 2.5, LOFT, LOFT + 0.95, EDGE - 0.04, EDGE + 0.16);
  K.sub(0, LOFT, 0, 0, () => {
    /* the mast-head barrel, at the window toward the sea, a piece of the mast still through its floor */
    const x = -2.62, z = 2.6, { M } = K; K.ink(W.oak2, SURF.wood, 0.05); K.b(x - 0.6, x + 0.6, 0.004, 0.12, z - 0.6, z + 0.6); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU, m = (a + b) / 2; if (Math.cos(m) > 0.72) continue; const P = (t, y, s) => { const r = 0.5 + 0.07 * Math.sin(y / 1.1 * PI) + s; return [x + Math.cos(t) * r, 0.12 + y, z + Math.sin(t) * r]; }; for (let k = 0; k < 3; k++) for (const s of [0.035, 0]) { M.ink([W.board3, 0xb0a48c, 0x8d8672][i % 3], SURF.wood, 0.08); K.Q(P(a, k * 0.37, s), P(b, k * 0.37, s), P(b, (k + 1) * 0.37, s), P(a, (k + 1) * 0.37, s), [Math.cos(m) * (s ? 1 : -1), 0, Math.sin(m) * (s ? 1 : -1)]); } K.Q(P(a, 1.11, 0), P(b, 1.11, 0), P(b, 1.11, 0.035), P(a, 1.11, 0.035), [0, 1, 0]); M.ink(W.iron2, SURF.plain, 0.03); for (const y of [0.16, 0.86]) K.Q(P(a, y, 0.045), P(b, y, 0.045), P(b, y + 0.07, 0.045), P(a, y + 0.07, 0.045), [Math.cos(m), 0, Math.sin(m)]); }
    for (let i = 0; i < 7; i++) { const a = 0.95 + i * 0.73; K.solid(x + Math.cos(a) * 0.55 - 0.13, x + Math.cos(a) * 0.55 + 0.13, 0, 1.2, z + Math.sin(a) * 0.55 - 0.13, z + Math.sin(a) * 0.55 + 0.13); } K.stool(x - 0.02, z, 0.62, 0.15);
    /* the glass, on the window's sill */
    M.ink(W.brass, SURF.plain, 0.04); K.tube([[-3.3, 1.42, 2.95], [-3.02, 1.47, 2.7]], 0.045, 0.036, { n: 10 }); K.tube([[-3.02, 1.47, 2.7], [-2.82, 1.505, 2.52]], 0.03, 0.026, { n: 10 }); K.ink(W.oak2, SURF.wood); K.beam([-3.12, 1.12, 2.79], [-3.12, 1.42, 2.79], 0.03, 0.03); K.b(-3.62, -3.05, 1.08, 1.13, 1.95, 3.25);
    /* every ship that came in, a stroke; five to a bundle. The last is of this year, and pale */
    K.sub(-HX, 0, 0, PI / 2, () => { for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) { if (r === 8 && i > 2) break; const u = -4.42 + i * 0.17, y = 2.3 - r * 0.21; if (Math.abs(u + 2.6) < 0.85) continue; M.ink(r === 8 && i === 2 ? 0xe0d2b0 : 0xa8957a, SURF.plain, 0.05); for (let k = 0; k < 4; k++) K.b(u + k * 0.026, u + k * 0.026 + 0.011, y, y + 0.13, 0.09, 0.094); K.beam([u - 0.02, y + 0.02, 0.1], [u + 0.1, y + 0.11, 0.1], 0.01, 0.006); } });
    K.sub(0, 0, HZ, PI, () => { K.chart(1.45, 1.55, 0.13, 0.42, 0.6); K.ink(W.oak3, SURF.wood, 0.05); K.b(-1.75, -0.95, 1.72, 1.8, 0.08, 0.13); K.hung([-1.6, 1.74, 0.17], [-1.2, 1.74, 0.17], 0.9, N.blue, 3); });
    K.kist(0.1, 4.25, 0.5, 0.26, 0.45, 0x5a3a2a); K.sub(-0.12, 0.45, 4.22, 0.2, () => K.open(0, 0, 0, 0)); K.candle(0.42, 0.45, 4.2, 0.08); K.sack(3.2, 4.2, 0.24, 0.5); K.fake(3.1, 0.004, 3.3, 0.28, 5); K.lamp1(-0.7, 2.0, 2.5, TOP - LOFT - 0.12, 1.9, 8);
  });
  /* the hammock goes from a post of the loft out to the wall over the drop */
  K.ink(W.oak2, SURF.wood, 0.05); K.b(-0.3, -0.14, LOFT + 0.004, TOP - 0.12, EDGE + 0.02, EDGE + 0.18); K.hammock([-0.22, LOFT + 1.6, EDGE], [-1.2, LOFT + 1.7, -HZ + 0.12], 0.75, N.sail, 0.4);
  /* the ceiling, a floor nobody goes up to any more */
  K.shellOf(() => { K.M.ink(INKS[1], SURF.wood, 0); K.sheet([-HX, TOP, -HZ], [2 * HX, 0, 0], [0, 0, 2 * HZ], [0, -1, 0], 1); }); for (let i = 0; i < 8; i++) { K.ink(W.oak2, SURF.wood, 0.07); const z = -HZ + 2 * HZ * (i + 0.5) / 8; K.b(-HX, HX, TOP - 0.2, TOP - 0.004, z - 0.08, z + 0.08); }
  K.solid(-HX, HX, TOP, TOP + 1, -HZ, HZ);
}

/* the ravine under it: drawn plain, in its own light, and never stood on. `mat` is made darker and lighter by the hour */
function below(g) {
  const pos = [], col = [], c = new THREE.Color(), cy = Math.cos(YAW), sy = Math.sin(YAW), put = (p) => pos.push(p[0] * cy + p[2] * sy, p[1], -p[0] * sy + p[2] * cy), FLOOR = -30, R = [0x3b4048, 0x31353c, 0x464b53, 0x2b2f36], SNOW = [0xd6dfe6, 0xc6d2db, 0xe2e8ec];
  const tri = (a, b, d, ink, j) => { for (const p of [a, b, d]) { put(p); c.setHex(ink); const depth = Math.min(1, -p[1] / 34); const k = (1 - 0.34 * depth) * (0.9 + 0.2 * j); col.push(c.r * k + 0.05 * depth, c.g * k + 0.06 * depth, c.b * k + 0.075 * depth); } }, quad = (a, b, d, e, ink, j) => { tri(a, b, d, ink, j); tri(a, d, e, ink, j); };
  /* its two walls, in ledges, and snow on each ledge */
  for (const [z0, way, seed] of [[LIP - 0.2, -1, 1], [-25, 1, 2]]) { const nx = 26, ny = 15, P = (i, j) => { const x = -26 + i * 2, t = j / ny, s = Math.floor(t * 5) * 0.55; return [x, -0.35 + (FLOOR + 0.35) * t, z0 + way * (s + 1.3 * t * roll(i, j, seed) + 0.5 * roll(i, j, seed + 4))]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1), out = Math.abs(d[2] - b[2]) + Math.abs(e[2] - a[2]), snow = out > 0.95 && roll(i, j, seed + 9) < 0.75; quad(a, b, d, e, snow ? SNOW[(i + j) % 3] : R[(roll(i, j, seed + 6) * 4) | 0], roll(i, j, 1)); } }
  /* its floor: snow, and the beck frozen down the middle of it, black where it still runs */
  for (let i = 0; i < 26; i++) for (let j = 0; j < 12; j++) { const P = (u, v) => [-26 + u * 2, FLOOR + 0.5 * roll(u, v, 11) + (Math.abs(v - 6) > 1.5 ? 0.9 : 0), -3 - v * 1.9], mid = Math.abs(j + 0.5 - 6) < 1.4, run = mid && roll(i, 3) < 0.4 && j === 5; quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), run ? 0x10202a : mid ? [0x86aebd, 0x9cc0cc, 0x7aa3b4][(i * 3 + j) % 3] : SNOW[(i * 5 + j) % 3], roll(i, j, 2)); }
  /* a bridge of stone a long way down, trodden snow on it, and a lamp at the middle of it */
  { const y = -15, x0 = 3.6, x1 = 6.4; for (let i = 0; i < 12; i++) { const z = (k) => -2 - k * 1.95, arch = (k) => y - 0.9 - 5 * Math.pow(Math.abs(k - 6) / 6, 2.4); quad([x0, y, z(i)], [x1, y, z(i)], [x1, y, z(i + 1)], [x0, y, z(i + 1)], SNOW[i % 3], 0.4); for (const x of [x0, x1]) { quad([x, y + 0.7, z(i)], [x, y + 0.7, z(i + 1)], [x, arch(i + 1), z(i + 1)], [x, arch(i), z(i)], R[i % 4], 0.6); const w = x === x0 ? -0.35 : 0.35; quad([x, y + 0.7, z(i)], [x, y + 0.7, z(i + 1)], [x + w, y + 0.7, z(i + 1)], [x + w, y + 0.7, z(i)], SNOW[2], 0.7); } } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.name = 'mark-over:ravine'; g.add(m); return m.material;
}

const at = (x, z) => spot({ yaw: YAW }, x, z), STAND = at(0, 3.95), CO = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * HX, b * HZ)); let live = null, blow = 0;
export const OVER = {
  id: 'mark-west-over', name: 'The House over the Drop', within: 'Within the house over the drop', door: { x: 555.463, z: -13.483, y: 70.12, yaw: 4.4102 }, stand: [STAND[0], STAND[1], YAW], leave: { x: STAND[0], z: STAND[1], r: 1.3 },
  roof: () => TOP - 0.2, light: DIM, air: 0.6, step: 'step_wood', plan: [[Math.min(...CO.map((p) => p[0])), Math.min(...CO.map((p) => p[1])), Math.max(...CO.map((p) => p[0])), Math.max(...CO.map((p) => p[1]))]],
  *build(g, zone) {
    const K = new Berth(zone, 40432, YAW); K.h.sy = [LOFT]; K.hx = HX; K.hz = HZ; walls(K, { hx: HX, hz: HZ, E: TOP, lights: LIGHTS, door: { u: 0, hw: 0.85, h: 2.15 }, inks: INKS, gain: 2.0, paint: 0x5c2f27 }); yield;
    open(K); winch(K); yield; low(K); yield; loft(K); yield; const mat = below(g); yield; const out = K.close(g, 'mark-west-over', { lamp: [1.6, 2.5] }); live = { tick: out.tick, mat }; return out;
  },
  tick(p, dt) {
    if (!live) return; live.tick(p, dt); const k = DAY.k; live.mat.color.setRGB(0.045 + 0.62 * k, 0.06 + 0.66 * k, 0.095 + 0.68 * k); if (G.noDraw || !G.fx) return;
    /* the wind, up through the boards, and snow on it: it comes in breaths */
    const R = Math.random, w = Math.max(0, Math.sin((G.t || 0) * 0.43) + 0.5 * Math.sin((G.t || 0) * 1.13)); blow += dt * (3 + 26 * w); while (blow > 1) { blow--; const n = Math.floor(R() * (2 * HX / (BOARD + GAP))), q = at(-HX + n * (BOARD + GAP), LIP - R() * 4.1), l = 0.35 + 0.6 * k; G.fx.soft.emit(q[0], 0.02, q[1], (R() - 0.5) * 0.4, 0.7 + R() * 1.3 * (0.4 + w), (R() - 0.5) * 0.4, 1.8 + R() * 1.6, 0.018 + R() * 0.014, l * 0.95, l, l * 1.05, 0.7, 0.55, 0.5, 0); }
  },
  /* for piece 17: [who, x, z, the way they look, what they do, how high] */
  keep: keepOf(YAW, [['lookout', -2.64, 2.6, PI / 2, 'sit', LOFT], ['lookout-chair', -1.25, 1.55, PI / 2 - 0.35, 'sit'], ['lookout-carving', 0.05, -3.45, 0, 'sit']]),
};
