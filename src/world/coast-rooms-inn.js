/* The Gilded Coast, piece 20 (Session 3734): the sailors' inn on the low quays, inside. A taproom under pale joists with nets,
   herbs and a ship hung from them; over it a room of hammocks and one good bed for a night; over that a chamber let by the
   week and the linen; and last a stair like a ship's into the hut on its flat roof, and out among the chimneys.
   Its house is `HOUSES.inn` (coast-rooms-houses.js) and everything below is in that house's own metres */
import { SURF } from './kit.js';
import { Mesher } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { shelter } from './shelter.js';
import { lodge } from './lodgings.js';
import { lying } from './beds.js';
import { doors } from './roomkit.js';
import { paid } from '../game/lodging.js';

const H = HOUSES.inn, [, F1, F2] = H.sy, E = H.E, hx = 3.42, hz = 4.13, SX = -2.42, PX = -1.45, MID = 0.2;   /* SX the stairs' side, PX the wall of the chambers, MID the wall between them */
const HUT = { x0: -3.24, x1: -1.5, z0: -4.1, z1: -1.98, top: E + 2.16 };
/* the bed for one night, over the door; and the one in the chamber to rent */
const NIGHT = { x: 2.3, z: 1.15, top: 0.56, y: F1 }, LETBED = { x: 2.3, z: 1.15, top: 0.6, y: F2 };
const DOORS = { night: [2.35, 3.2], cots: [-2.4, -1.5], let: [2.35, 3.2], linen: [-2.4, -1.5] };
/* where its keeper stands and its guests sit and lie, for whoever is put here: the house's metres, `yaw` in the house's turn */
export const PLACES = [
  { id: 'keeper', x: 1.4, z: -2.5, y: 0, yaw: Math.PI }, { id: 'pot', x: 2.5, z: -3.1, y: 0, yaw: -1.2 }, { id: 'bar', x: 0.9, z: -0.75, y: 0, yaw: 0 }, { id: 'window', x: 2.35, z: 3.55, y: 0, yaw: 0, sit: 0.46 }, { id: 'window2', x: 1.5, z: 2.1, y: 0, yaw: Math.PI, sit: 0.46 },
  { id: 'side', x: 2.95, z: 0.6, y: 0, yaw: Math.PI / 2, sit: 0.46 }, { id: 'side2', x: 1.35, z: 0.3, y: 0, yaw: -Math.PI / 2, sit: 0.5 }, { id: 'cots', x: 0.2, z: -1.2, y: F1, yaw: 0.6 }, { id: 'roof', x: 1, z: 1.5, y: E, yaw: 2, out: true },
];

function bed(K, x, z, { hw = 0.72, hl = 1.02, ink = C.sea, top = 0.56, fine = false } = {}) {   /* its head to -z */
  K.ink(W.oak, SURF.wood, 0.06); for (const a of [-1, 1]) { K.b(x + a * hw - 0.04, x + a * hw + 0.04, 0, fine ? 1.35 : 1.0, z - hl - 0.04, z - hl + 0.04); K.b(x + a * hw - 0.04, x + a * hw + 0.04, 0, 0.72, z + hl - 0.04, z + hl + 0.04); K.b(x + a * hw - 0.02, x + a * hw + 0.02, 0.2, 0.36, z - hl, z + hl); }
  K.ink(K.paint, SURF.wood, 0.06); K.b(x - hw, x + hw, 0.5, fine ? 1.22 : 0.9, z - hl - 0.02, z - hl + 0.02); K.b(x - hw, x + hw, 0.32, 0.6, z + hl - 0.02, z + hl + 0.02);
  K.ink(C.tile, SURF.cloth, 0.03); K.b(x - hw + 0.03, x + hw - 0.03, 0.3, top - 0.05, z - hl + 0.04, z + hl - 0.04, 0.9); for (const s of [-0.5, 0.5]) { K.b(x + s * hw - 0.27, x + s * hw + 0.27, top - 0.05, top + 0.07, z - hl + 0.08, z - hl + 0.42, 0.9); }
  K.ink(ink, SURF.cloth, 0.04); K.sheet([x - hw - 0.02, top + 0.005, z - hl + 0.62], [2 * hw + 0.04, 0, 0], [0, 0, hl * 2 - 0.66], [0, 1, 0], 0.5); for (const a of [-1, 1]) K.sheet([x + a * (hw + 0.02), top + 0.005, z - hl + 0.62], [0, 0, hl * 2 - 0.66], [0, -0.3, 0], [a, 0, 0], 0.5); K.M.ink(C.tile, SURF.cloth, 0.03); for (let i = 0; i < 4; i++) K.b(x - hw - 0.022, x + hw + 0.022, top + 0.004, top + 0.009, z - hl + 0.85 + i * 0.3, z - hl + 0.92 + i * 0.3, 1);
  return K.top(x - hw, x + hw, top, z - hl, z + hl);
}
/* a chamber's wall along z at x, with its doorway [z0, z1] */
function party(K, y0, y1, gaps) {
  const th = 0.12, H2 = 2.12, cuts = [-hz, ...gaps.flat(), hz];
  K.sub(PX, y0, 0, Math.PI / 2, () => { K.M.ink(C.lime, SURF.plaster, 0); K.wall(-hz, hz, 0, y1 - y0, th / 2, 1, gaps.map(([a, b]) => [-b, -a, 0, H2, true]), th, 0.9); });
  for (let i = 0; i < cuts.length; i += 2) { K.solid(PX - th / 2, PX + th / 2, y0, y1, cuts[i], cuts[i + 1]); K.dark(PX - 0.05, PX + 0.05, y0, y1, cuts[i], cuts[i + 1]); }
  for (const [a, b] of gaps) { K.solid(PX - th / 2, PX + th / 2, y0 + H2, y1, a, b); K.dark(PX - 0.05, PX + 0.05, y0 + H2, y1, a, b); K.ink(K.paint, SURF.wood, 0.05); for (const z of [a, b]) K.b(PX - 0.09, PX + 0.09, y0, y0 + H2 + 0.08, z - 0.04, z + 0.04); K.b(PX - 0.09, PX + 0.09, y0 + H2 - 0.02, y0 + H2 + 0.08, a, b); }
}
function between(K, y0, y1) { const th = 0.12; K.sub(0, y0, MID, 0, () => { K.M.ink(C.lime, SURF.plaster, 0); K.wall(PX, hx, 0, y1 - y0, th / 2, 1, [], th, 0.9); }); K.solid(PX, hx, y0, y1, MID - th / 2, MID + th / 2); K.dark(PX, hx, y0, y1, MID - 0.05, MID + 0.05); }
function washstand(K, x, y, z, yaw) { K.sub(x, y, z, yaw, () => { K.table(0, 0, 0.34, 0.2, 0.78, { trestle: false }); K.M.ink(C.tile, SURF.plain, 0.03).drum(-0.08, 0.78, 0, 0.09, 0.17, 0.09, 12, false).drum(-0.08, 0.785, 0, 0.09, 0.165, 0.085, 12, true); K.jug(0.2, 0.78, 0.02, C.tile); K.M.ink(C.tileblue, SURF.plain, 0).drum(-0.08, 0.86, 0, 0.172, 0.175, 0.014, 12, false); }); }

function taproom(K) {
  const { M } = K;
  K.pavers(-hx, hx, -hz, hz);
  /* white and blue tiles to the elbow, all round but behind the shelves and the stair */
  for (const [side, half] of [['F_', hx], ['B', hx], ['L', hz], ['R', hz]]) K.face(side, hx, hz, () => K.tiles(-half, half, 0, 1.0, 0.012, 0.2, C.tile, C.tileblue, K.openings.filter((o) => o.side === side && o.k === 0).map((o) => [o.u - o.w / 2 - 0.08, o.u + o.w / 2 + 0.08, o.sill - 0.08, 9])));
  K.face('F_', hx, hz, () => K.leafDoor(K.openings.find((o) => o.door)));
  /* the bar: tiled before, a pale oak top worn round, a flap at its left */
  { const z0 = -1.95, z1 = -1.5, x0 = 0.15, x1 = hx; K.ink(W.oak2, SURF.wood, 0.08); K.b(x0, x1, 0, 1.0, z0 + 0.06, z1 - 0.06); K.sub(0, 0, z1 - 0.06, 0, () => K.tiles(x0, x1, 0.1, 0.92, 0.01, 0.205, 0xe6d9b8, 0x3f7f74)); K.sub(x0, 0, (z0 + z1) / 2, -Math.PI / 2, () => K.tiles(-0.17, 0.17, 0.1, 0.92, 0.01, 0.2, 0xe6d9b8, 0x3f7f74));
    for (let i = 0; i < 5; i++) { K.ink(W.board3, SURF.wood, 0.12); K.b(x0 - 0.08, x1, 1.0, 1.06, z0 - 0.02 + i * 0.1 + 0.002, z0 - 0.02 + (i + 1) * 0.1 - 0.002, 0.95); } K.top(x0 - 0.05, x1, 1.06, z0, z1); K.dark(x0, x1, 0, 1, z0, z1);
    K.lemons(0.55, 1.06, -1.72, 0.17, 10); for (const [x, z] of [[1.15, -1.66], [1.3, -1.78], [1.42, -1.62]]) K.mug(x, 1.06, z, 1.1); K.jug(1.75, 1.06, -1.75, C.sea); K.plate(2.2, 1.06, -1.7, 1); K.plate(2.55, 1.06, -1.72, 2); for (let i = 0; i < 3; i++) K.bottle(2.95 + i * 0.12, 1.06, -1.8 + (i % 2) * 0.12); }
  /* behind it: casks on a stillage, shelves, and the charcoal stove under its hood in the corner where the stack is */
  K.sub(0.75, 0, -3.62, 0, () => { K.ink(W.oak2, SURF.wood, 0.08); K.b(-1.05, 1.05, 0.42, 0.52, -0.42, 0.34); for (const e of [-0.95, 0, 0.95]) K.b(e - 0.05, e + 0.05, 0, 0.42, -0.4, 0.32); for (const [x, r] of [[-0.68, 0.3], [0, 0.32], [0.68, 0.3]]) K.cask(x, 0.54 + r, -0.05, r, 0.36); K.solid(-1.05, 1.05, 0, 1.2, -0.45, 0.36); K.dark(-1, 1, 0.5, 1.15, -0.4, 0.3); });
  K.shelves(-0.3, 1.85, -hz + 0.02, -hz + 0.22, [1.5, 1.92], 0.13, (x, y, z, i) => (y > 1.8 ? (i % 3 ? K.bottle(x, y, z) : K.jug(x, y, z, [C.sea, C.clay, C.tile][(i / 3 | 0) % 3])) : i % 2 ? K.bottle(x, y, z) : K.mug(x, y, z)));
  K.sub(2.72, 0, -3.62, 0, () => { M.ink(C.lime2, SURF.plaster, 0.02); K.b(-0.62, 0.68, 0, 0.84, -0.5, 0.36, 0.9); K.sub(0, 0, 0.36, 0, () => K.tiles(-0.62, 0.68, 0.12, 0.78, 0.01, 0.2, 0xe6d9b8, 0x3f7f74, [[-0.3, 0.3, 0.1, 0.5]])); M.ink(0x1c1510, SURF.plain, 0); K.b(-0.26, 0.26, 0.14, 0.46, 0.355, 0.378); M.ink(C.terra[0], SURF.plain, 0.1); K.b(-0.64, 0.7, 0.84, 0.88, -0.5, 0.39);
    K.embers(-0.22, 0.12, 0.12, -0.2, 0.885, 0.9, 1.2); M.ink(0x1a1816, SURF.plain, 0.04).drum(-0.05, 0.98, -0.04, 0.15, 0.2, 0.2, 12, false).drum(-0.05, 1.18, -0.04, 0.2, 0.19, 0.03, 12, true); for (const e of [-1, 1]) M.box(-0.05 + e * 0.17, 0.93, -0.04, 0.012, 0.06, 0.14); M.ink(W.copper, SURF.plain, 0.05).drum(0.42, 0.88, -0.05, 0.13, 0.15, 0.12, 12, true);
    M.ink(C.lime, SURF.plaster, 0); { const y0 = 1.75, y1 = F1 - 0.13, P = (a, y, d) => [a, y, d]; K.Q(P(-0.66, y0, 0.4), P(0.7, y0, 0.4), P(0.62, y1, -0.05), P(-0.3, y1, -0.05), [0, 0.3, 1]); K.Q(P(-0.66, y0, -0.5), P(-0.66, y0, 0.4), P(-0.3, y1, -0.05), P(-0.3, y1, -0.5), [-1, 0.3, 0]); K.Q(P(-0.66, y0, -0.5), P(0.7, y0, -0.5), P(0.7, y0, 0.4), P(-0.66, y0, 0.4), [0, -1, 0], 0.5, 0.5, 0.6, 0.6); K.ink(W.oak, SURF.wood, 0.05); K.b(-0.7, 0.7, y0 - 0.07, y0 + 0.03, 0.36, 0.45); K.solid(-0.66, 0.7, y0, y1, -0.5, 0.42); }
    for (let i = 0; i < 4; i++) { M.ink([W.copper, W.iron2, W.copper, W.brass][i], SURF.plain, 0.05); const x = -0.42 + i * 0.27; K.beam([x, 1.68, 0.44], [x, 1.48, 0.45], 0.014, 0.014); K.sub(x, 1.42, 0.44, 0, () => { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, b = (k + 1) / 10 * 6.283, r = 0.07 + 0.015 * (i % 2); K.T([0, 0, 0.03], [Math.cos(a) * r, Math.sin(a) * r, 0.01], [Math.cos(b) * r, Math.sin(b) * r, 0.01], [0, 0, 1]); } }); } K.solid(-0.64, 0.7, 0, 0.88, -0.5, 0.4); K.dark(-0.6, 0.68, 0, 0.8, -0.5, 0.33); K.lamp(-0.05, 1.05, 0.25, 0.8, 4); });
  /* tables: scrubbed board, no two set alike */
  K.table(1.9, 2.85, 0.85, 0.38, 0.76); K.bench(1.9, 3.5, 0.85, 0.15); K.bench(1.9, 2.25, 0.8, 0.14); K.lemons(1.45, 0.76, 2.85, 0.13, 6); K.plate(1.9, 0.76, 3.0, 3); K.mug(2.2, 0.76, 2.7); K.mug(2.35, 0.76, 3.02); K.jug(2.55, 0.76, 2.86, C.tileblue); K.candle(1.75, 0.76, 2.75, 0.1);
  K.sub(2.5, 0, 0.45, Math.PI / 2, () => { K.table(0, 0, 0.72, 0.36, 0.76); K.bench(0, 0.62, 0.7, 0.14); K.mug(0.2, 0.76, -0.1); K.mug(-0.35, 0.76, 0.12); K.open(0.05, 0.765, 0.1, 0.3); /* two hands of cards laid face down, as if whoever held them will be back, and what was played */
    const card = (x, z, a, y, ink = C.sea2) => K.sub(x, 0.762 + y, z, a, () => { K.M.ink(C.tile, SURF.plain, 0); K.b(-0.032, 0.032, 0, 0.0025, -0.048, 0.048); K.M.ink(ink, SURF.plain, 0); K.b(-0.026, 0.026, 0.0025, 0.0032, -0.042, 0.042); }); for (const [x, z, t] of [[-0.12, 0.24, 0], [0.3, -0.24, Math.PI]]) for (let i = 0; i < 5; i++) { const a = t + (i - 2) * 0.2; card(x - Math.sin(-a) * 0.07 * (t ? -1 : 1) + (i - 2) * 0.006, z + 0.01 * Math.abs(i - 2), -a, i * 0.0034); } for (let i = 0; i < 5; i++) card(0.36 + 0.045 * roll(i, 41), 0.08 + 0.05 * roll(i, 43), 5 * roll(i, 47), i * 0.0034, 0x96402f); });
  K.stool(1.5, 0.05, 0.48); K.stool(1.62, 0.85, 0.48); K.stool(0.7, -1.05, 0.62); K.stool(1.6, -1.05, 0.62);
  /* overhead: herbs, garlic and peppers on the joists by the stove, a net with its floats in the far corner, a ship over the way in, a finch at the window */
  for (let i = 0; i < 11; i++) K.bunch(0.3 + (i % 6) * 0.55, F1 - 0.42, -2.35 - (i / 6 | 0) * 0.42, [0, 3, 1, 2, 4, 0, 2, 1, 3, 0, 4][i], 0.9 + 0.2 * roll(i, 2));
  K.net([hx - 0.05, F1 - 0.35, -1.2], [hx - 0.35, F1 - 0.35, 3.9], 0.55, { sag: 0.3, n: 22, m: 6, swag: 0.25, lean: 0.12 }); K.float(hx - 0.3, F1 - 0.95, 1.55, 0.11); K.float(hx - 0.32, F1 - 0.86, 0.3, 0.09, 0x6f8f4a); K.float(hx - 0.3, F1 - 0.9, 2.7, 0.1, 0x3f7086);
  K.ship(-0.2, F1 - 0.95, 1.6, 0.25, 0.95, 0.52); K.cage(0.35, F1 - 0.95, 3.62, 0.35);
  K.sub(-hx, 0, 3.05, Math.PI / 2, () => K.chart(0, 1.62, 0.02, 0.55, 0.36));
  /* and the lanterns */
  for (const [x, z] of [[1.7, 1.55], [1.5, -1.25], [-0.95, 0.1]]) { K.lantern(x, F1 - 0.98, z, 0.42, 1); K.lamp(x, F1 - 0.95, z, 1.15, 6.5); }
  /* under the stair, behind the barrels: where a thief would look */
  K.barrel(-2.62, -1.25, 0.3, 0.86); K.barrel(-2.02, -3.72, 0.31, 0.9); K.sub(-2.95, 0, -1.75, 0, () => K.fake(0, 0, 0, 0.26, 4)); K.basket(-1.6, 0, -3.85, 0.2, 0.26); K.amphora(-1.32, 0, -3.55, 0.8);
}
function upstairs(K) {
  const { M } = K;
  /* first floor: a corridor with a window at its end, a room of hammocks behind, one good bed before */
  K.storey(F1, [[SX, hx, -hz, hz], [-hx, SX, 0.6, hz], [-hx, SX, -hz, -2.8]]); party(K, F1, F2 - 0.13, [DOORS.night, DOORS.cots]); between(K, F1, F2 - 0.13);
  K.rail([SX, F1, 0.6], [SX, F1, -2.72], { ends: 3 }); K.rail([-hx + 0.05, F1, 0.6], [SX, F1, 0.6], { ends: 0 });
  K.tread(-hx, SX, 1.0, -2.8, 0, F1, 15); K.rail([SX + 0.03, 0, 0.95], [SX + 0.03, F1 - 0.35, -2.35], { ends: 1 });
  K.sub(0, F1, 0, 0, () => {
    bed(K, NIGHT.x, NIGHT.z + 0.22, { ink: C.sea2 }); K.rug(0.6, 2.2, 0.5, 0.95, 0x8c4d3c, C.lemon); washstand(K, -1.0, 0, 1.0, Math.PI / 2); K.kist(0.75, 3.75, 0.42, 0.24, 0.44, K.paint); K.chair(2.95, 3.3, -2.4); K.candle(0.62, 0.44, 3.72, 0.12); K.lamp(0.62, 0.7, 3.72, 0.8, 5); K.sub(-1.38, 0, 1.75, Math.PI / 2, () => K.picture(0, 1.5, 0, 0.2, 0.28, [C.sea2, 0x7fa0a8, 0xd8c79c]));
    K.lantern(0.9, 1.72, 2.0, 0.5, 0.9); K.lamp(0.9, 1.75, 2.0, 1, 5.5); K.wash([-1.3, 2.05, 3.95], [0.9, 2.05, 3.95], [null, C.tile, null, null, null], 0.5);
    /* the hammocks, slung from posts to the wall, what belongs to those who lie in them under each */
    for (const [z, ink, i] of [[-0.62, C.sail, 0], [-1.95, 0xb98f6a, 1], [-3.35, 0x8fa3a0, 2]]) { K.ink(W.oak, SURF.wood, 0.06); K.b(-0.48, -0.36, 0, F2 - F1 - 0.2, z - 0.06, z + 0.06); K.solid(-0.5, -0.34, 0, 2.6, z - 0.08, z + 0.08); K.hammock([-0.34, 1.62, z], [hx - 0.02, 1.62, z], 0.72, ink); if (i !== 1) K.kist(2.6, z + (i ? -0.32 : 0.3), 0.36, 0.2, 0.36, [C.sage, 0, 0x8c4d3c][i]); else K.sack(2.75, z - 0.3, 0.2, 0.5); K.boots(1.9, 0, z + (i ? 0.28 : -0.22), 1.2 + i); }
    K.lantern(1.5, 1.95, -2.65, 0.3, 0.8); K.lamp(1.5, 1.95, -2.65, 0.8, 5); K.float(-0.42, 1.95, -3.35, 0.08); K.coil(-0.42, 1.2, -1.88, 0.14, true); K.lantern(-1.95, 1.95, 1.2, 0.35, 0.8); K.lamp(-1.95, 1.95, 1.2, 0.7, 5); K.amphora(-1.75, 0, 3.75, 0.75, C.sea);
  });
  /* second floor: the chamber to rent before, the linen behind, the way up to the roof */
  K.storey(F2, [[SX, hx, -hz, hz], [-hx, SX, 3.0, hz], [-hx, SX, -hz, -0.6]]); party(K, F2, E - 0.13, [DOORS.let, DOORS.linen]); between(K, F2, E - 0.13);
  K.tread(-hx, SX, 3.2, -0.6, F1, F2, 14, { tiled: false, riser: W.oak3 }); K.rail([SX, F2, 3.0], [SX, F2, -0.55], { ends: 3 }); K.rail([-hx + 0.05, F2, 3.0], [SX, F2, 3.0], { ends: 0 });
  K.sub(0, F2, 0, 0, () => {
    bed(K, LETBED.x, LETBED.z + 0.24, { hw: 0.8, hl: 1.05, ink: 0x8c4d3c, top: 0.6, fine: true }); K.rug(0.5, 2.35, 0.6, 1.0, C.sea2, C.tile); washstand(K, 2.95, 0, 3.75, Math.PI); K.table(0.9, 3.72, 0.5, 0.26, 0.76, { trestle: false }); K.open(0.85, 0.765, 3.72, 3.0); K.candle(1.25, 0.76, 3.7, 0.14); K.lamp(1.2, 1.1, 3.6, 0.7, 5); K.chair(0.85, 3.2, Math.PI); K.lemon(0.55, 0.76, 3.68); K.lemon(0.62, 0.76, 3.6);
    K.lantern(0.9, 1.65, 1.9, 0.5, 0.9); K.lamp(0.9, 1.7, 1.9, 1, 5.5); K.sub(hx, 0, 2.3, -Math.PI / 2, () => K.chart(-0.9, 1.55, 0.02, 0.3, 0.2));
    /* the linen: lines of it across the light, a press, baskets */
    K.wash([PX + 0.08, 2.1, -1.0], [hx, 2.1, -1.0], [C.tile, C.tile, 0x9fb4b8, null, C.tile], 1.15); K.wash([PX + 0.08, 2.05, -2.1], [hx, 2.05, -2.1], [null, null, C.tile, 0xc98a62, C.tile, C.tile], 1.0); K.wash([PX + 0.08, 2.1, -3.2], [hx, 2.1, -3.2], [null, C.tile, C.sail, null, C.tile], 1.1);
    K.basket(0.1, 0, -0.35, 0.28, 0.32, C.tile); K.basket(2.9, 0, -3.75, 0.26, 0.3, 0x9fb4b8); K.shelves(0.3, 2.3, -hz + 0.02, -hz + 0.36, [0.5, 0.95], 0.4, (x, y, z, i) => { M.ink([C.tile, C.sail, 0x9fb4b8, C.tile][i % 4], SURF.cloth, 0.05); for (let k = 0; k < 3 + i % 2; k++) K.b(x - 0.14, x + 0.14, y + k * 0.055, y + k * 0.055 + 0.05, z - 0.12, z + 0.12); }); K.solid(0.3, 2.3, 0, 1.4, -hz, -hz + 0.36); K.bucket(-1.0, 0, -3.8, 0.18, 0.3, true);
    K.lantern(-1.95, 1.8, 1.6, 0.4, 0.8); K.lamp(-1.95, 1.8, 1.6, 0.7, 5);
  });
  /* the roof's underside, but for the stair's hut; and the hut */
  const C0 = -1.95, C1 = -3.46, CX = -2.42; K.storey(E, [[-1.5, hx, -hz, hz], [-hx, -1.5, HUT.z1, hz], [CX, HUT.x1, HUT.z0, HUT.z1], [-hx, CX, HUT.z0, C1]], { floor: false }); K.boards(CX, HUT.x1, HUT.z0, HUT.z1, E, 0.2, 'z'); K.boards(-hx, CX, HUT.z0, C1, E, 0.2, 'z'); K.deck(CX, HUT.x1, HUT.z0, HUT.z1, E, 0.3); K.deck(HUT.x0, CX, HUT.z0, C1 - 0.34, E, 0.3); { const q = K.w((HUT.x0 + CX) / 2, C1 - 0.17); K.zone.floor(q[0], q[1], (CX - HUT.x0) / 2, 0.17, K.o[3], E); } for (const r of [[-1.5, hx, -hz, hz], [-hx, -1.5, HUT.z1, hz]]) { K.solid(r[0], r[1], E - (r[1] < 0 ? 0.04 : 0.3), E - 0.02, r[2], r[3]); K.dark(r[0], r[1], E - 0.1, E, r[2], r[3]); }
  K.tread(HUT.x0, CX, C0, C1, F2, E, 13, { tiled: false, riser: W.oak3, ladder: true }); K.solid(HUT.x0, CX, F2, F2 + 0.8, C1, C0 - 0.75); K.beam([CX + 0.02, F2 + 0.95, C0 - 0.1], [CX + 0.02, E + 0.75, C1 + 0.1], 0.05, 0.05); K.rail([CX, E, HUT.z1 - 0.06], [CX, E, C1 + 0.16], { h: 0.85, ends: 0 });
  const { x0, x1, z0, z1, top } = HUT; K.shellOf(() => { K.M.ink(C.lime2, SURF.plaster, 0); K.sheet([x0, E, z0], [x1 - x0, 0, 0], [0, top - E, 0], [0, 0, 1], 0.8); K.sheet([x0, E - 0.3, z1], [x1 - x0, 0, 0], [0, top - E + 0.3, 0], [0, 0, -1], 0.8); K.sheet([x0, E - 0.3, z0], [0, 0, z1 - z0], [0, top - E + 0.3, 0], [1, 0, 0], 0.8); K.sheet([x1, E, z0], [0, 0, z1 - z0], [0, top - E, 0], [-1, 0, 0], 0.8); K.sheet([x0, top, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 0.8); });
  K.solid(x0 - 0.3, x1 + 0.3, E, top + 0.3, z0 - 0.4, z0); K.solid(x0 - 0.3, x1 + 0.3, E, top + 0.3, z1, z1 + 0.3); K.solid(x0 - 0.3, x0, E, top + 0.3, z0, z1); K.solid(x1, x1 + 0.3, E, top + 0.3, z0, z1); K.solid(x0, x1, top, top + 0.3, z0, z1);
  K.sub(-1.96, E, z1, Math.PI, () => { K.door(0, 0, 0, 0.38, 1.86, { ink: K.paint, frame: W.oak }); }); K.lantern(-1.75, E + 1.55, -3.5, 0.3, 0.7); K.lamp(-1.75, E + 1.5, -3.4, 0.7, 4); K.oar([-1.58, E, -3.95], [-1.62, E + 1.95, -3.7]); K.oar([-1.72, E, -4.0], [-1.7, E + 1.9, -3.95]);
}
function letRoom(K, g, zone) {   /* the chest that keeps things, the pegs, the paper and the door that is locked */
  const D = new Mesher(37341), lw = DOORS.let[1] - DOORS.let[0] - 0.06, lh = 2.08; for (let i = 0; i < 5; i++) D.ink(C.sea, SURF.wood, 0.1).box(0, lh / 2, lw * (i + 0.5) / 5, 0.024, lh / 2, lw / 10 - 0.004, 0, 0.9); D.ink(W.iron, SURF.plain, 0.02); for (const y of [0.35, lh - 0.35]) D.box(0, y, lw * 0.34, 0.03, 0.03, lw * 0.34); for (const s of [-1, 1]) D.box(s * 0.05, 1.0, lw - 0.12, 0.012, 0.09, 0.03);
  const spots = lodge(g, zone, { id: 'coast-inn-room', zone: 'coast-inn', at: [0, 0, 0, H.yaw], y: F2, kind: 'bound', chest: [0.95, 0.72, Math.PI], pegs: { lay: [1.8, 1.5, 1.2].map((y) => [PX + 0.2, F2 + y, 1.15]), wall: PX + 0.06, face: 1 }, paper: [PX - 0.06, F2 + 1.45, 1.85, Math.PI / 2], bed: [LETBED.x - 1.1, LETBED.z + 0.6], door: { x: PX, z0: DOORS.let[0], z1: DOORS.let[1], h: 2.12, in: 1, room: [PX, MID, hx, hz], leaf: D.mesh('door:coast-inn-room') } });
  K.sub(0, F2, 0, 0, () => K.solid(0.4, 1.5, 0, 0.62, 0.36, 1.08)); return spots;
}

const ROOFOUT = spot(H, -1.96, -1.1), wall = (x, z) => { const [a, b] = spot(H, x, z); return a > -hx && a < 0 && b < HUT.z1 && b > -hz && a > HUT.x0 && a < HUT.x1; };
let tick = null;
export const INN = rowOf(H, {
  id: 'coast-inn', name: 'The Inn on the Canals', within: 'Within the inn on the canals', stand: [-0.93, 3.35], leave: [-0.93, 3.5], light: LIGHT,
  roof: (x, z) => (wall(x, z) ? HUT.top : E - 0.13), step: (x, z, y) => (y < 0.3 ? 'step_stone' : 'step_wood'), plan: [planOf(H, -hx, -hz, hx, hz)],
  *build(g, zone) {
    const K = new Port(zone, H, 3734, 'sun'); K.paint = C.sea;
    K.shell({ hx, hz, ink: (side, k) => [k === 0 ? C.lime : k === 1 ? 0xd8c6a4 : 0xd6b99a, SURF.plaster], out: (side) => ({ out: side === 'R' ? 7 : side === 'B' ? 16 : 12, low: -0.1, wet: side === 'B' }), skip: (side, o) => side === 'B' && o.k === 0 && o.u < 2,
      mode: (side, o, i) => (o.k === 0 ? (side === 'F_' ? ['half', 'low', 'half', 'open'][i % 4] : ['half', 'shut', 'half', 'low'][i % 4]) : ['half', 'shut', 'half', 'open', 'shut'][(i + o.k) % 5]) }); yield;
    taproom(K); yield; upstairs(K); yield; const spots = letRoom(K, g, zone);
    shelter({ id: 'coast-inn', zone: 'coast-inn', kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: E, rise: 0, floor: F2 }); yield;
    const [bx, bz] = spot(H, -3.05, -3.62), out = K.close(g, 'coast-inn', { sea: { side: 'F_', k: 0.38, reach: 2.2 }, sky: 2.0 }); tick = out.tick;
    return { ...out, spots, chests: [{ id: 'coast-inn:stair', x: bx, z: bz, yaw: H.yaw - Math.PI / 2, y: 0, small: true, reach: 1 }] };
  },
  tick: (p, dt) => tick && tick(p, dt),
});
/* four spots: the street door, and the hut's on the roof. A door drawn on the hut out of doors, which the street left plain */
const up = spot(H, -1.96, -2.45);
export const ROOFWAY = { in: { x: H.x + ROOFOUT[0], z: H.z + ROOFOUT[1], y: H.F + E, yaw: H.yaw + Math.PI }, stand: { x: up[0], z: up[1], y: E, yaw: H.yaw } };
INN.doors = () => [...doors({ ...INN, doors: null }),
  { id: 'coast-inn:roof', zone: 'coast-inn', x: ROOFWAY.stand.x, z: ROOFWAY.stand.z, y: E, r: 1.1, label: 'Go out onto the roof', door: true, act: (q, play) => play.enterZone('coast', { ...ROOFWAY.in, name: 'The Roofs' }) },
  { id: 'coast-inn:hut', zone: 'coast', x: ROOFWAY.in.x, z: ROOFWAY.in.z, y: ROOFWAY.in.y, r: 1.4, label: 'Go in: The Inn on the Canals', door: true, act: (q, play) => play.enterZone('coast-inn', { ...ROOFWAY.stand, name: INN.name }) }];
INN.outside = (g) => { const K = new Port({ box() {}, floor() {}, circle() {} }, H, 99, 'sun'); K.sub(0, 0, 0, 0, () => {}); K.o = [H.x, H.F, H.z, H.yaw]; K.at(...K.o); K.sub(-1.96, E, -1.9, 0, () => K.door(0, 0, 0, 0.38, 1.86, { ink: C.sea, frame: W.oak })); const m = K.M.mesh('coast:rooms-city:hut'); g.add(m); };

/* the bed for a night, and the chamber's by the week */
const lie = (b) => { const [x, z] = spot(H, b.x, b.z + 0.22), [sx, sz] = spot(H, b.x - 1.15, b.z + 0.5), [hx1, hz1] = spot(H, 0, -1); return lying([x, z], [hx1, hz1], b.y + b.top, [sx, sz, b.y]); };
export const INN_BEDS = [
  { id: 'coast-inn-bed', region: 'coast', zone: 'coast-inn', door: true, name: 'The Inn on the Canals', cost: 12, room: () => lie(NIGHT) },
  { id: 'coast-inn-room', region: 'coast', zone: 'coast-inn', door: true, name: 'Your Room on the Canals', cost: 0, lapsed: () => { if (paid('coast-inn-room')) return null; const [x, z] = spot(H, -0.4, 2.2); return { zone: 'coast-inn', x, y: 0, z, yaw: H.yaw }; }, room: () => lie(LETBED) },
];
