/* The Gilded Coast, piece 20 (Session 3734): the small inn before the great church, inside. One low taproom with a hearth and a
   cat that has the best place at it; and a stair to one room under the roof. Everyone who has slept there has hung up a shell.
   The window at the back of that room lets out onto the tiles of the house next door, and from there two runs of planks go up,
   roof by roof, to the stone bridge and the church's bells.
   Its house is `HOUSES.shells` (coast-rooms-houses.js); everything below is in that house's own metres */
import { SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { round, seat, through } from './coast-rooms-suite.js';
import { cat, cot, outdoors, pitch, rafters, scallop } from './coast-rooms-lane.js';
import { shelter } from './shelter.js';
import { lying } from './beds.js';
import { doors } from './roomkit.js';

const H = HOUSES.shells, F1 = H.sy[1], E = H.E, hx = 3.12, hz = 3.08, SX = 2.3, up = pitch(H), FIRE = -1.13, RED = 0x8a4a3a, INKS = [0xe6d6c0, 0xd9b8a2, 0xe9dfcf, 0xcf9f8c, 0xdcc7a4, 0xc7b3a8];
const NIGHT = { x: -2.25, z: 1.75, top: 0.5, y: F1 }, WIN = -2.27;
export const PLACES = [{ id: 'keeper', x: 0.7, z: -2.4, y: 0, yaw: Math.PI }, { id: 'fire', x: -1.72, z: -0.62, y: 0, yaw: Math.PI / 2, sit: 0.46 }, { id: 'window', x: 0.05, z: 2.86, y: 0, yaw: 0, sit: 0.46 }, { id: 'window2', x: 1.0, z: 2.86, y: 0, yaw: 0, sit: 0.46 }, { id: 'stool', x: 0.6, z: 1.35, y: 0, yaw: Math.PI, sit: 0.5 }, { id: 'loft', x: 0.5, z: 0.6, y: F1, yaw: 0.8 }];

function taproom(K) {
  const { M } = K; K.pavers(-hx, hx, -hz, hz, 0.004, 0.42, [0xa8906a, 0x9c8460, 0xb39b76, 0x927a58], SURF.slab); K.face('F_', hx, hz, () => K.leafDoor(K.openings.find((o) => o.door), { ink: RED }));
  /* boards to the height of a hand, dark with backs; the plaster over them smoked by the fire */
  for (const [side, half] of [['F_', hx], ['B', hx], ['L', hz], ['R', hz]]) K.face(side, hx, hz, () => { const gaps = K.openings.filter((o) => o.side === side && !o.k).map((o) => [o.u - o.w / 2 - 0.08, o.u + o.w / 2 + 0.08, o.door]); if (side === 'L') gaps.push([-FIRE - 0.75, -FIRE + 0.75, true]); const n = Math.round(2 * half / 0.17); for (let i = 0; i < n; i++) { const a = -half + 2 * half * i / n, b = a + 2 * half / n, g = gaps.find((q) => (a + b) / 2 > q[0] && (a + b) / 2 < q[1]); if (g && g[2]) continue; K.ink([0x6d5238, 0x614830, 0x785c40][i % 3], SURF.wood, 0.08); K.b(a + 0.003, b - 0.003, 0, 0.98, 0, 0.02); } });
  /* the hearth on the left wall: a deep brick mouth, a pot on its crane, a shelf of mugs */
  K.face('L', hx, hz, () => K.sub(-FIRE, 0, 0, 0, () => { M.ink(0x9c6a4c, SURF.stone, 0.05); for (const s of [-1, 1]) K.b(s * 0.6 - 0.12, s * 0.6 + 0.12, 0, 1.25, 0, 0.55); K.b(-0.72, 0.72, 1.25, 1.42, 0, 0.55); M.ink(0x2a211a, SURF.stone, 0.05); K.b(-0.48, 0.48, 0, 1.25, 0.0, 0.06); M.ink(C.stone2, SURF.slab, 0.04); K.b(-0.8, 0.8, 0, 0.09, 0, 0.75); K.ink(W.oak, SURF.wood, 0.05); K.b(-0.82, 0.82, 1.42, 1.5, 0, 0.66);
    M.ink(0xb89a72, SURF.plaster, 0); K.Q([-0.7, 1.5, 0.5], [0.7, 1.5, 0.5], [0.5, F1 - 0.13, 0.22], [-0.5, F1 - 0.13, 0.22], [0, 0.3, 1]); for (const s of [-1, 1]) K.Q([s * 0.7, 1.5, 0], [s * 0.7, 1.5, 0.5], [s * 0.5, F1 - 0.13, 0.22], [s * 0.5, F1 - 0.13, 0], [s, 0.3, 0]);
    K.logs(0, 0.09, 0.3, 0.55, 0.62); K.lamp(0, 0.7, 0.85, 1.25, 6); M.ink(W.iron2, SURF.plain, 0.03); K.beam([-0.42, 1.15, 0.3], [0.12, 1.15, 0.3], 0.02, 0.02); K.beam([0.05, 1.15, 0.3], [0.05, 0.86, 0.3], 0.01, 0.01); M.drum(0.05, 0.6, 0.3, 0.11, 0.17, 0.12, 12, false).drum(0.05, 0.72, 0.3, 0.17, 0.14, 0.12, 12, true); for (const [x, k] of [[-0.6, 0], [-0.42, 1], [0.45, 0], [0.62, 2]]) K.mug(x, 1.5, 0.45 - 0.05 * k, 1.05); K.candle(-0.1, 1.5, 0.42, 0.12); K.jug(0.2, 1.5, 0.44, RED); K.solid(-0.72, 0.72, 0, 2.6, 0, 0.56); K.dark(-0.6, 0.6, 1.3, 2.6, 0, 0.35); }));
  /* the cat in its basket, on somebody's old red shawl, with the warm side of the hearth to itself; its saucer */
  K.sub(-2.6, 0, 0.12, 0.5, () => { M.ink(0xa98a56, SURF.thatch, 0.1); for (let i = 0; i < 4; i++) M.drum(0, i * 0.035, 0, 0.24 + i * 0.022, 0.255 + i * 0.022, 0.036, 16, false); K.heap(0, 0.02, 0, 0.29, 0.29, 0.09, 0x9a3a30, 4); cat(K, 0, 0.07, 0, 0.4, 0xb8763a, 1.12, 0xe8ddc8); K.solid(-0.25, 0.25, 0, 0.16, -0.25, 0.25); }); M.ink(C.tile, SURF.plain, 0.02).drum(-2.12, 0.006, 0.42, 0.05, 0.085, 0.025, 12, false); M.ink(0xe6e2d6, SURF.plain, 0).drum(-2.12, 0.016, 0.42, 0.075, 0.075, 0.003, 12);
  /* a low chair at the other side, the stocking left on it with its needles through, the ball rolled off under the cat's nose */
  seat(K, -1.7, -0.66, Math.PI / 2 + Math.PI, 0x7a6a4a, W.oak3); K.sub(-1.7, 0.505, -0.66, 0.4, () => { K.ink(0x4f6a7a, SURF.cloth, 0.05); K.b(-0.05, 0.05, 0, 0.018, -0.16, 0.05); K.b(-0.05, 0.1, 0, 0.018, 0.05, 0.13); K.ink(W.steel || 0xb8b8b0, SURF.plain, 0); K.beam([-0.13, 0.02, -0.17], [0.12, 0.03, -0.12], 0.006, 0.006); K.beam([-0.09, 0.03, -0.08], [0.1, 0.02, -0.2], 0.006, 0.006); }); K.ball(-2.12, 0.05, -0.12, 0.05, 0x4f6a7a, SURF.cloth, 9); M.ink(0x4f6a7a, SURF.cloth, 0); K.bend([[-1.7, 0.5, -0.5], [-1.76, 0.2, -0.42], [-1.8, 0.012, -0.36], [-1.95, 0.012, -0.22], [-2.1, 0.03, -0.12]], 0.006, 0.006);
  /* the counter at the back, and all there is to drink behind it */
  K.ink(0x6d5238, SURF.wood, 0.06); K.b(-0.7, 1.95, 0, 0.98, -1.72, -1.34); K.ink(W.board3, SURF.wood, 0.08); for (let i = 0; i < 3; i++) K.b(-0.78, 1.98, 0.98, 1.04, -1.78 + i * 0.16 + 0.002, -1.78 + (i + 1) * 0.16 - 0.002, 0.95); K.top(-0.75, 1.95, 1.04, -1.78, -1.3); K.dark(-0.7, 1.95, 0, 0.98, -1.72, -1.34); K.sub(0, 0, -1.34, 0, () => { K.ink(0x7d6044, SURF.wood, 0.06); for (let i = 0; i < 5; i++) K.b(-0.62 + i * 0.52, -0.2 + i * 0.52, 0.12, 0.86, 0, 0.015); });
  for (const x of [-0.45, 0.25]) K.cask(x, 0.86, -2.78, 0.27, 0.27); K.ink(W.oak2, SURF.wood, 0.06); K.b(-0.85, 0.65, 0.5, 0.6, -3.05, -2.5); for (const x of [-0.75, 0.55]) K.b(x - 0.05, x + 0.05, 0, 0.5, -3.0, -2.55); K.solid(-0.85, 0.65, 0, 1.15, -3.08, -2.5); K.shelves(0.75, 2.2, -hz + 0.02, -hz + 0.22, [1.2, 1.6, 2.0], 0.13, (x, y, z, i) => (y > 1.9 ? K.jug(x, y, z, [RED, C.clay, C.tile][i % 3]) : i % 3 === 1 ? K.mug(x, y, z) : K.bottle(x, y, z))); K.jug(1.2, 1.04, -1.6, C.tile); K.plate(0.5, 1.04, -1.55, 1); K.mug(0.1, 1.04, -1.5); K.lemons(1.65, 1.04, -1.55, 0.15, 7); K.candle(-0.55, 1.04, -1.6, 0.1);
  /* the seat built in under the window, its table, two suppers at it and one not finished */
  K.ink(0x6d5238, SURF.wood, 0.06); K.b(-0.62, 1.75, 0, 0.42, 2.72, hz); K.ink(RED, SURF.cloth, 0.05); K.b(-0.6, 1.73, 0.42, 0.48, 2.7, hz - 0.02, 1); K.top(-0.62, 1.75, 0.48, 2.72, hz); K.table(0.55, 2.05, 0.82, 0.36, 0.76); K.stool(0.6, 1.4, 0.5); K.stool(-0.1, 1.42, 0.5); K.plate(0.2, 0.76, 2.18, 1); K.plate(0.95, 0.76, 2.2, 2); K.mug(0.5, 0.76, 2.25); K.jug(0.65, 0.76, 1.9, C.tile); K.candle(0.05, 0.76, 1.9, 0.1); K.lamp(0.1, 1.15, 1.9, 0.6, 4);
  /* shells: one on a thread for everybody who has slept upstairs. They hang the length of every joist and are nailed over the wainscot at the back */
  for (let i = 0; i < 96; i++) { const j = i % 8, x = -2.7 + j * 0.62 + 0.03 * roll(i, 5), z = -1.15 + (i >> 3) * 0.33 + 0.1 * roll(i, 7); if (x > 2.2 || (x < -2.1 && z < 0)) continue; const d = 0.1 + 0.17 * roll(i, 9); scallop(K, x, F1 - 0.29 - d, z, 0.042 + 0.022 * roll(i, 11), roll(i, 13) * 6.28, INKS[i % 6], d); }
  K.tread(SX, hx, 1.9, -1.4, 0, F1, 15, { tiled: false, ink: 0x8d7452, riser: 0x6d5238 }); K.rail([SX, 0, 1.85], [SX, F1, -1.35], { ends: 1, cap: 0x4a3826, ink: 0x6d5238 }); K.lantern(1.2, F1 - 0.85, 0.35, 0.3, 0.8); K.lamp(1.2, F1 - 0.85, 0.35, 0.8, 5.5); K.lamp(0.6, 1.6, -2.1, 0.6, 4);
}
function loft(K) {
  const { M } = K; K.storey(F1, [[-hx, SX, -hz, hz], [SX, hx, -hz, -1.4], [SX, hx, 1.7, hz]], { along: 'z', paint: 0xb79c76, beams: 0x54402c, gap: 0.62 }); K.rail([SX, F1, 1.7], [SX, F1, -1.35], { ends: 3 }); K.rail([SX, F1, 1.7], [hx, F1, 1.7], { ends: 0 }); rafters(K, H, hx, hz, { wall: 0xd9c4a0, boards: 0x8e7450 });
  K.ink(W.oak, SURF.wood, 0.05); for (const x of [-0.95, 1.5]) { K.beam([x, E - 0.02, -hz], [x, E - 0.02, hz], 0.16, 0.18); K.beam([x, E, 0], [x, up(0) - 0.2, 0], 0.12, 0.12); }
  K.sub(0, F1, 0, 0, () => {
    cot(K, NIGHT.x, NIGHT.z, { hw: 0.7, hl: 1.02, top: NIGHT.top, ink: 0x9a4a3a, stripe: 0xd9a95a, wood: 0x6d5238, head: 1.15, n: 2 }); K.kist(-1.2, 0.95, 0.22, 0.2, 0.5, W.oak3); K.candle(-1.2, 0.5, 0.95, 0.12); K.lamp(-1.2, 0.95, 1.0, 0.9, 5); K.book(-1.12, 0.5, 1.05, 0.4, RED); K.rug(-0.6, 1.9, 0.62, 0.9, RED, 0xd9a95a);
    /* under the window that is a way out: a chest to step up by, the casement thrown wide, a geranium moved aside from the sill for whoever last went */
    K.kist(-2.8, WIN, 0.28, 0.55, 0.42, 0x7a5c3c); K.top(-3.08, -2.5, 0.42, WIN - 0.55, WIN + 0.55); K.sub(-2.45, 0, -1.35, 0, () => { M.ink(C.clay, SURF.plain, 0.05).drum(0, 0, 0, 0.09, 0.13, 0.2, 10); M.ink(0x5c7a44, SURF.plain, 0.12); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.08 + 0.05 * roll(i, 3); M.box(Math.cos(a) * r, 0.24 + 0.1 * roll(i, 5), Math.sin(a) * r, 0.035, 0.008, 0.03, a); } M.ink(0xb8402f, SURF.plain, 0.06); for (let i = 0; i < 5; i++) K.ball(Math.cos(i * 2.2) * 0.08, 0.37 + 0.02 * i, Math.sin(i * 2.2) * 0.08, 0.028, 0xb8402f, SURF.plain, 5); }); for (let i = 0; i < 9; i++) { M.ink(0x7a5a3c, SURF.plain, 0.1); const x = -2.42 + 0.5 * roll(i, 21), z = -1.75 + 0.35 * roll(i, 23); M.box(x, 0.004, z, 0.012, 0.002, 0.009, i); }
    round(K, 0.35, 1.9, 0.4, 0.74, null); K.open(0.32, 0.745, 1.92, 0.5); K.candle(0.55, 0.74, 1.7, 0.09); seat(K, 0.35, 1.2, 0, 0x7a6a4a, W.oak3); K.sub(-0.1, 0, -2.75, 0, () => { K.table(0, 0, 0.36, 0.22, 0.78, { trestle: false }); M.ink(C.tile, SURF.plain, 0.03).drum(-0.08, 0.78, 0, 0.09, 0.17, 0.09, 12, false).drum(-0.08, 0.785, 0, 0.09, 0.165, 0.085, 12, true); K.jug(0.22, 0.78, 0.02, C.tile); }); K.boots(1.7, 0, 2.7, 0.3); K.basket(2.1, 0, 2.6, 0.22, 0.3, C.sail); K.hung([-1.3, 1.75, -hz + 0.08], [-0.85, 1.75, -hz + 0.08], 1.05, 0x4c5a5e); K.ink(W.oak, SURF.wood, 0.03); K.b(-1.45, -0.5, 1.78, 1.86, -hz, -hz + 0.05);
    K.lantern(0.6, 1.72, -0.6, up(-0.6) - F1 - 1.72 - 0.396, 0.9, true); K.lamp(0.6, 1.75, -0.6, 1.0, 6);
  });
  for (let i = 0; i < 46; i++) { const x = i % 2 ? 1.5 : -0.95, z = -2.8 + (i >> 1) * 0.25, d = 0.12 + 0.24 * roll(i, 31); scallop(K, x + 0.1 * (roll(i, 33) - 0.5), E - 0.12 - d, z, 0.045 + 0.025 * roll(i, 35), roll(i, 37) * 6.28, INKS[(i * 5) % 6], d); }
  /* a swallow's cup of mud where the ridge meets the gable, two heads over its edge */
  K.sub(-hx + 0.1, up(0.45) - 0.42, 0.45, 0, () => { M.ink(0x7d6648, SURF.stone, 0.1).drum(0, 0, 0, 0.05, 0.13, 0.13, 10, false); for (const z of [-0.05, 0.05]) { K.ball(0.05, 0.15, z, 0.032, 0x232a38, SURF.plain, 7); K.ball(0.075, 0.138, z, 0.018, 0xb0583a, SURF.plain, 6); } });
}

/* on the tiles: planks from the lower roof next door up to this one, and from this one's ridge up to the taller house's, as roofers leave them */
function roofs(g, zone) {
  outdoors(H, zone, 97, (K) => { const { M } = K, run = (x0, x1, z0, z1, y0, y1, n) => { K.tread(x0, x1, z0, z1, y0, y1, n, { tiled: false, ink: 0x9a8260, riser: 0x86704f, ladder: true }); K.ink(0x7a6446, SURF.wood, 0.08); for (const x of [x0 + 0.05, x1 - 0.05]) for (const t of [0.3, 0.95]) { const z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t - 0.12, a = K.w(x, z), f = zone.groundAt(a[0], a[1], K.o[1] + y - 0.05) - K.o[1]; if (y - f > 0.12 && y - f < 5) K.beam([x, f - 0.1, z], [x, y, z], 0.08, 0.08); } };
    /* a stage at each one's head, level with the tiles beside it, and a rail across it: one turns there onto the roof */
    const stage = (x0, x1, z, y, wall) => { for (let i = 0; i < 4; i++) { K.ink([0x9a8260, 0x86704f][i % 2], SURF.wood, 0.1); K.b(x0, x1, y - 0.05, y, z + i * 0.21 + 0.008, z + (i + 1) * 0.21 - 0.008, 0.95); } K.top(x0, x1, y, z, z + 0.84, y - 0.1); K.rail([x0, y, z + 0.8], [x1, y, z + 0.8], { ends: 3, gap: 0.3, ink: 0x86704f, cap: 0x7a6446 }); K.ink(0x7a6446, SURF.wood, 0.08); for (const q of [z + 0.08, z + 0.76]) K.beam([wall, y - 0.75, q], [wall < x0 ? x1 - 0.06 : x0 + 0.06, y - 0.08, q], 0.07, 0.07); };
    run(-4.25, -3.62, -5.3, -2.35, 3.95, 6.0, 9); stage(-4.25, -3.62, -2.35, 6.0, -3.36); run(2.75, 3.38, -0.2, 2.9, 7.12, 8.8, 8); stage(2.75, 3.38, 2.9, 8.8, 3.38); M.ink(C.rope, SURF.thatch, 0.1); K.coil(2.0, 6.98, 0.45, 0.2); K.bucket(1.4, 7.0, 0.32, 0.15, 0.26); }, g, 'coast:rooms-city:planks');
}

let tick = null;
export const SHELLS = rowOf(H, {
  id: 'coast-shells', name: 'The Inn before the Church', within: 'Within the small inn before the church', y: H.F - 0.07, stand: [-2.05, 2.1, -0.35], leave: [-2.28, 2.6], light: LIGHT,
  roof: (x, z) => up(spot(H, x, z)[1]), step: (x, z, y) => (y < 0.2 ? 'step_stone' : 'step_wood'), plan: [planOf(H, -hx, -hz, hx, hz)],
  *build(g, zone) {
    const K = new Port(zone, H, 37341, 'tar'); K.paint = 0x8d6a52;
    K.shell({ hx, hz, ink: (side, k) => [k ? 0xdcc8a6 : 0xc9a676, SURF.plaster], out: (side, o) => (side === 'L' && o.k ? { roofs: true, low: F1 + 1.05 } : { out: 9, low: 0 }), mode: (side, o) => (side === 'L' && o.k && o.u > 1 ? 'open' : side === 'L' && !o.k ? 'bars' : ['open', 'half', 'low'][o.i % 3] || 'half') }); yield;
    taproom(K); yield; loft(K); shelter({ id: 'coast-shells', zone: 'coast-shells', kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: E, rise: H.top - E, ridge: 'x', floor: F1 });
    const [bx, bz] = spot(H, 1.05, -2.7), out = K.close(g, 'coast-shells', { sky: 2.4 }); tick = out.tick;
    return { ...out, chests: [{ id: 'coast-shells:loft', x: bx, z: bz, yaw: H.yaw + Math.PI, y: F1, reach: 1, small: true }] };
  },
  tick: (p, dt) => tick && tick(p, dt), outside: roofs,
});
SHELLS.doors = () => [...doors({ ...SHELLS, doors: null }), ...through(H, spot, SHELLS, { id: 'window', q: [-2.2, WIN], o: [-4.55, -2.85], y: F1, yo: 3.6, label: 'Climb out onto the roofs', back: 'Go in at the window: The Inn before the Church', name: 'The Roofs', r: 1.05, iy: -Math.PI / 2, oy: Math.PI / 2 })];
const lie = (b) => { const [x, z] = spot(H, b.x, b.z + 0.22), [sx, sz] = spot(H, b.x + 1.2, b.z + 0.4), [a, c] = spot(H, 0, -1); return lying([x, z], [a, c], b.y + b.top, [sx, sz, b.y]); };
export const SHELLS_BEDS = [{ id: 'coast-shells-bed', region: 'coast', zone: 'coast-shells', door: true, name: 'The Inn before the Church', cost: 8, room: () => lie(NIGHT) }];
