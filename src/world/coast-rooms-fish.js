/* global THREE */
/* The Gilded Coast, piece 20 (Session 3734): the fish store, inside. Above, wet stone, slabs of ice-bright fish, racks of them
   drying and nets hung to mend, open to the south light. Under a trap in its floor, a cellar whose floor is the canal: a skiff
   on black water, and a tunnel out through the quay to the daylight, by which one may swim in and out.
   Its house is `HOUSES.fish` (coast-rooms-houses.js); everything below is in that house's own metres. The water is the city's */
import { SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, DAY, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { doors } from './roomkit.js';
import { shelter } from './shelter.js';
import { U } from '../render/shared.js';

const full = HOUSES.fish, H = { ...full, sy: [0], E: full.sy[1] }, F1 = H.E, hx = 4.45, hz = 3.93;
const WAT = -H.F, LEDGE = WAT + 0.62, BED = WAT - 2.2, CEIL = -0.42, LX = -1.55, SHELF = { x0: 3.15, z1: -1.2, y: WAT + 0.42 };
const T = { x0: 0.35, x1: 2.75, end: 11.05, spring: WAT + 1.15, crown: WAT + 2.05 };   /* the tunnel under the quay: its end is the quay's face */
const TRAP = { x0: -4.4, x1: -3.4, z0: 1.7, z1: -2.5, open: 1.72 }, PORT = { x0: 0.75, x1: 2.55, z0: -1.55, z1: 0.25 };   /* the stair's trap, and the hatch over the boat */
export const PLACES = [{ id: 'keeper', x: 2.9, z: 1.6, y: 0, yaw: Math.PI / 2 }, { id: 'nets', x: -2.2, z: 2.9, y: 0, yaw: 0.8, sit: 0.46 }, { id: 'salter', x: -0.85, z: -2.55, y: 0, yaw: Math.PI }];
const wet = (x, z) => (x > LX && x < hx && z > -hz && z < hz && !(x > SHELF.x0 && z < SHELF.z1)) || (x > T.x0 && x < T.x1 && z >= hz && z < T.end + 0.4);

function above(K) {
  const { M } = K, flags = [0x8d8474, 0x7f7768, 0x99907e, 0x857c6b], cut = [[-hx, TRAP.x0, -hz, hz], [TRAP.x0, TRAP.x1, TRAP.open, hz], [TRAP.x0, TRAP.x1, -hz, TRAP.z1], [TRAP.x1, PORT.x0, -hz, hz], [PORT.x0, PORT.x1, -hz, PORT.z0], [PORT.x0, PORT.x1, PORT.z1, hz], [PORT.x1, hx, -hz, hz]];
  for (const [a, b, c, d] of cut) { if (b - a > 0.2) K.pavers(a, b, c, d, 0, 0.6, flags, SURF.plaster); K.deck(a, b, c, d, 0, 0.36); K.dark(a, b, -0.3, -0.05, c, d); }
  K.storey(F1, [[-hx, hx, -hz, hz]], { floor: false, joist: 'z', gap: 0.75 }); K.solid(-hx, hx, F1 - 0.13, F1 + 0.3, -hz, hz); K.ink(W.oak, SURF.wood, 0.05); for (const x of [-1.5, 1.5]) K.beam([x, F1 - 0.36, -hz], [x, F1 - 0.36, hz], 0.24, 0.3);
  for (const [side, half] of [['F_', hx], ['B', hx], ['L', hz], ['R', hz]]) K.face(side, hx, hz, () => K.tiles(-half, half, 0, 1.3, 0.012, 0.22, C.tile, 0x3f7f74, K.openings.filter((o) => o.side === side).map((o) => [o.u - o.w / 2 - 0.08, o.u + o.w / 2 + 0.08, o.sill - 0.08, 9])));
  K.face('F_', hx, hz, () => K.leafDoor(K.openings.find((o) => o.door)));
  /* the slabs: stone tables down the right side, heaped with the catch, a gutter before them */
  for (const [z0, z1] of [[-0.9, 1.0], [1.35, 3.2]]) { const x0 = 3.35, x1 = 4.3; M.ink(C.tile, SURF.slab, 0.03); K.b(x0, x1, 0.8, 0.88, z0, z1); M.ink(C.stone, SURF.plaster, 0.05); for (const z of [z0 + 0.15, z1 - 0.15]) K.b(x0 + 0.1, x1 - 0.1, 0, 0.8, z - 0.09, z + 0.09); K.top(x0, x1, 0.88, z0, z1); K.dark(x0, x1, 0.7, 0.88, z0, z1);
    for (let i = 0; i < 18; i++) K.sub(x0 + 0.16 + (i % 3) * 0.28, 0.9 + 0.01 * (i % 4), z0 + 0.16 + (i / 3 | 0) * 0.3, 0.25 * (roll(i, 7) - 0.5) + (i % 2) * 0.12, () => K.fishOf(-0.1, 0.01, 0, 0.62 + 0.3 * roll(i, 9), true, [C.fish, 0xb4b8b4, 0xb07a68, 0x6f8894][(roll(i, 3) * 4) | 0])); }
  K.M.ink(0x4e5a58, SURF.plain, 0); K.b(3.06, 3.2, 0.001, 0.004, -1.2, 3.4, 1);
  K.lemons(3.55, 0.88, 0.82, 0.12, 6); K.sub(3.6, 0.88, 1.5, 0.4, () => { K.M.ink(W.steel, SURF.plain, 0.03).box(0, 0.012, 0, 0.13, 0.004, 0.02); K.ink(W.oak, SURF.wood).b(-0.24, -0.12, 0, 0.025, -0.014, 0.014); });
  /* the middle of the floor: the block they are cleaned on, the day's boxes on a sledge, wet all round */
  K.sub(-1.05, 0, 0.75, 0.12, () => { K.ink(W.oak2, SURF.wood, 0.06); for (const [x, z] of [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]]) K.b(x - 0.07, x + 0.07, 0, 0.74, z - 0.07, z + 0.07); K.ink(W.board3, SURF.wood, 0.08); K.b(-0.8, 0.8, 0.74, 0.88, -0.45, 0.45); K.top(-0.8, 0.8, 0.88, -0.45, 0.45, 0.7); K.dark(-0.8, 0.8, 0.1, 0.88, -0.45, 0.45); for (let i = 0; i < 4; i++) K.sub(-0.5 + i * 0.24, 0.9, -0.1 + 0.08 * (i % 2), 0.2 * (i - 1.5), () => K.fishOf(0, 0, 0, 0.95, true, [0xb07a68, C.fish][i % 2])); K.M.ink(W.steel, SURF.plain, 0.02); K.b(0.42, 0.66, 0.881, 0.89, 0.12, 0.17); K.ink(W.oak, SURF.wood); K.b(0.66, 0.78, 0.88, 0.9, 0.125, 0.165); K.bucket(0.95, 0, 0.2, 0.18, 0.32, true); });
  K.sub(-0.2, 0, 2.15, -0.25, () => { K.ink(W.oak3, SURF.wood, 0.08); for (const x of [-0.42, 0.42]) K.b(x - 0.05, x + 0.05, 0, 0.14, -0.62, 0.62); for (let k = 0; k < 2; k++) for (const z of [-0.29, 0.29]) { const y = 0.14 + k * 0.2; if (k && z > 0) continue; K.ink([W.board2, C.sage][k], SURF.wood, 0.1); K.b(-0.46, 0.46, y, y + 0.03, z - 0.26, z + 0.26); for (const s of [-1, 1]) { K.b(-0.46, 0.46, y, y + 0.17, z + s * 0.26 - 0.012, z + s * 0.26 + 0.012); K.b(s * 0.46 - 0.012, s * 0.46 + 0.012, y, y + 0.17, z - 0.26, z + 0.26); } K.M.ink(C.salt, SURF.plain, 0.04); K.b(-0.45, 0.45, y + 0.03, y + 0.1, z - 0.25, z + 0.25); for (let i = 0; i < 6; i++) K.sub(-0.3 + (i % 3) * 0.28, y + 0.12, z - 0.1 + (i / 3 | 0) * 0.2, 0.15, () => K.fishOf(0, 0, 0, 0.6, true, [C.fish, 0xb4b8b4, 0x6f8894][i % 3])); } K.solid(-0.48, 0.48, 0, 0.5, -0.6, 0.6); });
  /* the balance over them, its two pans */
  K.M.ink(W.brass, SURF.plain, 0.04); K.beam([3.75, F1 - 0.3, 1.18], [3.75, 2.05, 1.18], 0.012, 0.012); K.beam([3.75, 2.05, 0.82], [3.75, 2.05, 1.54], 0.02, 0.03); for (const s of [-1, 1]) { K.beam([3.75, 2.05, 1.18 + s * 0.35], [3.75, 1.55 - s * 0.05, 1.18 + s * 0.35], 0.006, 0.006); K.M.drum(3.75, 1.5 - s * 0.05, 1.18 + s * 0.35, 0.08, 0.15, 0.045, 12); }
  /* fish drying from poles across the back; vats of brine and salt under them */
  for (const [z, y] of [[-3.2, 2.75], [-2.45, 2.95], [-1.75, 2.75]]) { K.ink(W.oak3, SURF.wood, 0.08); K.beam([-3.3, y, z], [0.55, y, z], 0.05, 0.05); for (const x of [-3.2, -1.4, 0.45]) K.beam([x, y, z], [x, F1 - 0.2, z], 0.012, 0.012); for (let i = 0; i < 15; i++) { const x = -3.15 + i * 0.255; if (roll(i, z * 10 | 0) < 0.12) continue; K.fishOf(x, y - 0.03, z + 0.03 * (i % 2), 1.05 + 0.35 * roll(i, 21), false, [0xb49a78, 0x9f8d74, 0xc0a988][i % 3]); } }
  for (const [x, z, k] of [[-2.65, -3.25, 0], [-1.45, -3.2, 1], [-0.25, -3.25, 0]]) { const r = 0.5, h = 0.72; M.ink(W.board2, SURF.wood, 0.1).drum(x, 0, z, r, r * 0.94, h, 14, false); M.ink(W.iron2, SURF.plain, 0.03); for (const q of [0.14, 0.55]) M.drum(x, q, z, r + 0.008 - q * 0.04, r + 0.008 - q * 0.04, 0.04, 14, false, 1); M.ink(k ? C.salt : 0x46605e, SURF.plain, 0.02).drum(x, h - 0.12, z, r * 0.92, k ? r * 0.3 : r * 0.92, k ? 0.2 : 0.01, 14); K.round(x, z, r, 0, h, false); K.dark(x - 0.35, x + 0.35, 0, h, z - 0.35, z + 0.35); if (k) { K.ink(W.board3, SURF.wood); K.beam([x + 0.1, h, z], [x + 0.35, h + 0.65, z + 0.2], 0.035, 0.035); } }
  /* nets hung to mend by the front windows, the stool before them, the pots piled in the corner, baskets */
  K.net([-hx + 0.25, 2.85, 1.2], [-1.75, 2.85, 3.3], 2.1, { sag: 0.25, n: 22, m: 14, swag: 0.22 }); K.ink(W.oak3, SURF.wood, 0.08); K.beam([-hx + 0.02, 2.9, 1.0], [-1.6, 2.9, 3.42], 0.06, 0.06); K.stool(-2.2, 2.35, 0.46); K.basket(-1.7, 0, 2.7, 0.24, 0.26, C.net);
  for (const [x, z, y, a] of [[-4.0, 3.45, 0, 0], [-3.2, 3.5, 0, 0.1], [-3.6, 3.48, 0.32, -0.08], [-4.05, 2.9, 0, 1.4]]) K.pot(x, y, z, a, 1.05); K.solid(-4.4, -2.85, 0, 0.55, 3.2, 3.8);
  for (const [x, z, f] of [[2.6, 3.3, C.fish], [2.05, 3.5, 0xb07a68], [2.35, -3.3, C.fish], [3.0, -3.45, C.salt]]) { K.basket(x, 0, z, 0.27, 0.32, f); K.round(x, z, 0.26, 0, 0.36); } K.barrel(3.9, -3.3, 0.34, 0.92); K.barrel(4.02, -2.5, 0.32, 0.88); K.crate(3.6, -1.75, 0.42, 0.32, 0.5, { ink: C.sea }); K.bucket(2.75, 0, 0.1, 0.17, 0.3, true);
  /* the hatch over the boat: a kerb to stop a barrow, a tripod's block, a basket half let down */
  { const { x0, x1, z0, z1 } = PORT, h = 0.16; K.ink(W.oak, SURF.wood, 0.06); for (const [a, b, c, d] of [[x0 - 0.14, x1 + 0.14, z0 - 0.14, z0], [x0 - 0.14, x1 + 0.14, z1, z1 + 0.14], [x0 - 0.14, x0, z0, z1], [x1, x1 + 0.14, z0, z1]]) { K.b(a, b, 0, h, c, d); K.top(a, b, h, c, d, 0); } for (const [a, b, c, d] of [[x0 - 0.02, x0, z0, z1], [x1, x1 + 0.02, z0, z1], [x0, x1, z0 - 0.02, z0], [x0, x1, z1, z1 + 0.02]]) { M.ink(C.stone2, SURF.stone, 0.03); K.b(a, b, CEIL, 0, c, d, 1); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; K.block(cx, F1 - 0.72, cz, 1.7); M.ink(C.rope, SURF.thatch, 0.05); K.beam([cx, F1 - 0.6, cz], [cx, F1 - 0.35, cz], 0.03, 0.03); K.beam([cx, F1 - 0.8, cz], [cx, 0.62, cz], 0.028, 0.028); K.beam([cx, F1 - 0.7, cz - 0.05], [2.95, 1.0, -1.5], 0.026, 0.026); K.basket(cx, 0.02, cz, 0.3, 0.34, C.fish); for (const a of [0, 1, 2]) K.beam([cx + Math.cos(a * 2.1) * 0.3, 0.35, cz + Math.sin(a * 2.1) * 0.3], [cx, 0.68, cz], 0.012, 0.012); K.ink(W.oak, SURF.wood); K.b(2.88, 3.02, 0, 1.1, -1.57, -1.43); K.solid(2.88, 3.02, 0, 1.1, -1.57, -1.43); }
  /* the stair's trap: its leaf stood back against the wall, a rail at its foot */
  K.sub(-hx, 0, (TRAP.open + TRAP.z1) / 2, Math.PI / 2, () => { for (let i = 0; i < 10; i++) { K.ink(K.paint, SURF.wood, 0.1); K.b(-2.07 + i * 0.414, -2.07 + (i + 1) * 0.414 - (i === 4 ? 0.05 : 0.008), 0.03, 1.02, 0.03, 0.08); } K.M.ink(W.iron, SURF.plain, 0); for (const y of [0.25, 0.8]) K.b(-2.07, 2.06, y - 0.03, y + 0.03, 0.08, 0.095); }); K.rail([TRAP.x1 + 0.04, 0, TRAP.open], [TRAP.x1 + 0.04, 0, TRAP.z1], { ends: 3 }); K.rail([TRAP.x0, 0, TRAP.z1 - 0.04], [TRAP.x1, 0, TRAP.z1 - 0.04], { ends: 0 });
  for (const [x, z] of [[0.2, 2.2], [-1.6, -0.6], [2.95, -2.6]]) { K.lantern(x, F1 - 1.35, z, 0.85, 1.1); K.lamp(x, F1 - 1.3, z, 1.2, 7); }
}
function below(K) {
  const { M } = K, S = (fn) => K.shellOf(fn), stone = (i = 0) => K.M.ink([C.wet, 0x6a6456][i], SURF.stone, 0);
  /* four walls down to the bed, one with the tunnel's mouth in it; the ledge, its face; the bed itself, seen dimly */
  S(() => { for (const [side, half] of [['F_', hx], ['B', hx], ['L', hz], ['R', hz]]) K.face(side, hx, hz, () => { stone(); if (side === 'F_') { const a = -T.x1, b = -T.x0; K.wall(-half, half, BED, CEIL, 0, 1, [[a, b, BED, T.crown]], 0.3, 0.9); K.head((a + b) / 2, (b - a) / 2, T.spring, T.crown, 0, 1, 0.3, { ring: 0.24 }); } else K.sheet([-half, BED, 0], [2 * half, 0, 0], [0, CEIL - BED, 0], [0, 0, 1], 0.9); }); });
  for (const [a, b, c, d] of [[-hx - 0.4, -hx, -hz, hz], [hx, hx + 0.4, -hz, hz], [-hx, hx, -hz - 0.4, -hz], [-hx, T.x0, hz, hz + 0.4], [T.x1, hx, hz, hz + 0.4]]) K.solid(a, b, BED - 1, 0, c, d);
  M.ink(0x3a4038, SURF.stone, 0); K.sheet([LX, BED, -hz], [hx - LX, 0, 0], [0, 0, 2 * hz], [0, 1, 0], 1); K.pavers(-hx, LX, -hz, hz, LEDGE, 0.7, [C.wet, 0x666052, 0x6e6757], SURF.plaster); M.ink(0x4a5044, SURF.stone, 0); K.sheet([LX, BED, -hz], [0, 0, 2 * hz], [0, LEDGE - BED, 0], [1, 0, 0], 0.8);
  const flat = (a, b, c, d, y) => { const q = K.w((a + b) / 2, (c + d) / 2); K.zone.floor(q[0], q[1], (b - a) / 2, (d - c) / 2, K.o[3], y); K.solid(a, b, BED - 1, y - 0.04, c, d); K.dark(a, b, BED, y - 0.05, c, d); }; flat(-hx, LX, -hz, hz, LEDGE); flat(SHELF.x0, hx, -hz, SHELF.z1, SHELF.y);
  K.pavers(SHELF.x0, hx, -hz, SHELF.z1, SHELF.y, 0.55, [C.wet, 0x666052], SURF.plaster); M.ink(0x4a5044, SURF.stone, 0); K.sheet([SHELF.x0, BED, -hz], [0, 0, SHELF.z1 + hz], [0, SHELF.y - BED, 0], [-1, 0, 0], 0.8); K.sheet([SHELF.x0, BED, SHELF.z1], [hx - SHELF.x0, 0, 0], [0, SHELF.y - BED, 0], [0, 0, 1], 0.8);
  /* its ceiling: the floor above on three round ribs of stone and two of wood */
  { const cut = [[-hx, TRAP.x0, -hz, hz], [TRAP.x0, TRAP.x1, TRAP.open, hz], [TRAP.x0, TRAP.x1, -hz, TRAP.z1], [TRAP.x1, PORT.x0, -hz, hz], [PORT.x0, PORT.x1, -hz, PORT.z0], [PORT.x0, PORT.x1, PORT.z1, hz], [PORT.x1, hx, -hz, hz]]; for (const [a, b, c, d] of cut) S(() => { K.M.ink(0x8c8168, SURF.plaster, 0); K.sheet([a, CEIL, c], [b - a, 0, 0], [0, 0, d - c], [0, -1, 0], 0.7); }); }
  M.ink(C.stone2, SURF.slab, 0.05); for (const z of [-2.75, 0.75, 2.6]) { const n = 12, x0 = LX, x1 = hx, y0 = WAT + 0.9, y1 = CEIL - 0.02; K.bend(Array.from({ length: n + 1 }, (_, i) => { const t = Math.sin((i / n - 0.5) * Math.PI), c = (x0 + x1) / 2, h = (x1 - x0) / 2; return [c + h * t, y0 + (y1 - y0 - 0.12) * Math.sqrt(Math.max(0, 1 - t * t)), z]; }), 0.3, 0.26); K.b(LX - 0.16, LX + 0.16, LEDGE, y0 + 0.05, z - 0.17, z + 0.17); K.beam([LX, y0, z], [LX, CEIL, z], 0.26, 0.26); K.solid(LX - 0.16, LX + 0.16, LEDGE, CEIL, z - 0.17, z + 0.17); K.b(hx - 0.34, hx, y0 - 0.34, y0 - 0.02, z - 0.2, z + 0.2); K.b(hx - 0.2, hx, y0 - 0.6, y0 - 0.34, z - 0.15, z + 0.15); }
  /* the stair down */
  K.flight(TRAP.x0, TRAP.x1, TRAP.z1, TRAP.z0, LEDGE, 0, 19, { ink: C.stone2, riser: C.stone, string: C.stone2 });
  /* two stairs up out of the water, for a swimmer has no hold on an edge: one to the ledge, by a landing, one to the shelf */
  flat(LX, LX + 1.0, -1.0, 0.3, LEDGE); K.pavers(LX, LX + 1.0, -1.0, 0.3, LEDGE + 0.003, 0.5, [C.wet, 0x666052], SURF.plaster); M.ink(0x4a5044, SURF.stone, 0); K.sheet([LX + 1.0, BED, -1.0], [0, 0, 1.3], [0, LEDGE - BED, 0], [1, 0, 0], 0.8); K.sheet([LX, BED, -1.0], [1.0, 0, 0], [0, LEDGE - BED, 0], [0, 0, -1], 0.8);
  K.flight(LX + 0.02, LX + 1.0, 3.4, 0.3, WAT - 1.5, LEDGE, 15, { ink: 0x5e6656, riser: 0x4a5044, string: 0x4a5044, under: 0x3a4038 }); K.flight(3.45, hx, 1.5, SHELF.z1, WAT - 1.5, SHELF.y, 14, { ink: 0x5e6656, riser: 0x4a5044, string: 0x4a5044, under: 0x3a4038 });
  /* the tunnel: its sides, its round head, its bed, and a grating stood open at the far end */
  { const cx = (T.x0 + T.x1) / 2, hw = (T.x1 - T.x0) / 2, z0 = hz, L = T.end - hz, n = 10; S(() => { stone(1); for (const s of [-1, 1]) K.sheet([cx + s * hw, BED, z0], [0, 0, L], [0, T.spring - BED, 0], [-s, 0, 0], 0.9); for (let i = 0; i < n; i++) { const P = (k) => { const a = Math.PI * k / n; return [cx + Math.cos(a) * hw, T.spring + Math.sin(a) * (T.crown - T.spring)]; }, a = P(i), b = P(i + 1); for (let k = 0; k < 8; k++) K.Q([a[0], a[1], z0 + L * k / 8], [b[0], b[1], z0 + L * k / 8], [b[0], b[1], z0 + L * (k + 1) / 8], [a[0], a[1], z0 + L * (k + 1) / 8], [cx - (a[0] + b[0]) / 2, T.spring - (a[1] + b[1]) / 2 - 0.01, 0]); } K.M.ink(0x3a4038, SURF.stone, 0); K.sheet([T.x0, BED, z0], [T.x1 - T.x0, 0, 0], [0, 0, L], [0, 1, 0], 1); });
    for (const s of [-1, 1]) { const a = s < 0 ? T.x0 - 0.4 : T.x1; K.solid(a, a + 0.4, BED - 1, 0, z0, T.end + 0.6); } K.solid(T.x0, T.x1, T.crown - 0.12, 0, z0, T.end + 0.6); K.solid(T.x0, T.x1, BED - 1, 0, T.end + 0.3, T.end + 0.8);
    M.ink(W.iron, SURF.plain, 0.05); K.sub(T.x1 - 0.04, 0, T.end - 0.5, -0.25, () => { for (let i = 0; i < 6; i++) K.b(-0.02, 0.02, WAT - 0.9, WAT + 1.2 + 0.1 * i, -0.02 - i * 0.18, 0.02 - i * 0.18); for (const y of [WAT + 0.25, WAT + 1.0]) K.b(-0.025, 0.025, y - 0.03, y + 0.03, -0.95, 0.03); });
    /* the day at the end of it */
    const a = K.w(0, T.end), x = K.w(1, T.end), i = K.w(0, T.end - 1), pl = { o: a, ax: [x[0] - a[0], x[1] - a[1]], nm: [i[0] - a[0], i[1] - a[1]] }; K.outs.push({ ...pl, x: cx, y: WAT - 0.02, w: hw * 2, h: T.crown - WAT + 0.1, out: 17, low: WAT, wet: true }); for (const z of [T.end - 0.1, hz + 1.2]) { const o = K.w(0, z); K.L.panes.push({ ...pl, o, x: cx, y: WAT + 0.05, w: hw * 2, h: 1.8, d: 0, gain: z > 8 ? 2 : 1.1, flat: true }); } }
  /* what light falls through the hatch */
  /* on the ledge: jars, cork floats, a coil, the oars; across the water, on its shelf, the chest nobody mentions */
  for (let i = 0; i < 5; i++) K.amphora(-3.9 + i * 0.42, LEDGE, -3.55 + (i % 2) * 0.25, 0.85, [C.clay, 0x8f5a3c][i % 2]); K.sub(0, LEDGE, 0, 0, () => { K.fake(-2.2, 0, 3.1, 0.34, 5); K.pot(-3.3, 0, 3.4, 0.2); K.pot(-3.95, 0, 3.2, 1.2); K.barrel(-1.95, -0.6, 0.3, 0.84); K.oar([-3.3, 0.03, 2.5], [-2.0, 0.03, 0.9]); K.oar([-3.55, 0.03, 2.35], [-2.15, 0.03, 0.75]); for (const z of [1.6, -1.6]) { K.M.ink(W.iron2, SURF.plain, 0.03).drum(LX - 0.14, 0, z, 0.06, 0.05, 0.22, 8).drum(LX - 0.14, 0.22, z, 0.09, 0.07, 0.05, 8); K.round(LX - 0.14, z, 0.08, 0, 0.26); } K.lantern(-2.4, 1.35, -1.2, 0.3, 1); K.lamp(-2.4, 1.35, -1.2, 1.2, 7); });
  K.crate(3.45, -3.6, 0.24, 0.22, 0.4, { y: SHELF.y }); K.float(3.5, SHELF.y + 0.5, -3.6, 0.1);
}
/* the skiff on its water */
function skiff(K, g) {
  const B = new Port({ box() {}, floor() {}, circle() {} }, H, 37349, 'sun'), n = 14, L = 1.75, P = (i, v) => { const t = i / n * 2 - 1, w = 0.62 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.8)), 0.6) * (t > 0 ? 1 : 0.92 + 0.08 * Math.cos(t)), rise = 0.2 * Math.pow(Math.abs(t), 3); return [w * (0.6 + 0.4 * v), -0.16 + 0.56 * v + rise, t * L]; }; B.o = [0, 0, 0, 0]; B.at(0, 0, 0, 0);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const F = (a, v, o = 0) => { const p = P(a, v); return [s * Math.max(0, p[0] - o), p[1], p[2]]; }; for (let j = 0; j < 3; j++) { B.M.ink([C.sea2, C.sea2, C.tile][j], SURF.wood, 0.06); B.Q(F(i, j / 3), F(i + 1, j / 3), F(i + 1, (j + 1) / 3), F(i, (j + 1) / 3), [s, -0.3, 0]); B.ink(W.board3, SURF.wood, 0.08); B.Q(F(i, j / 3, 0.03), F(i + 1, j / 3, 0.03), F(i + 1, (j + 1) / 3, 0.03), F(i, (j + 1) / 3, 0.03), [-s, 0.3, 0]); } B.ink(W.oak3, SURF.wood, 0.05); const a = F(i, 1), b = F(i + 1, 1); B.beam([a[0], a[1], a[2]], [b[0], b[1], b[2]], 0.05, 0.05); B.ink(W.board2, SURF.wood, 0.08); B.Q([0, -0.06, F(i, 0)[2]], [0, -0.06, F(i + 1, 0)[2]], [F(i + 1, 0.2)[0], -0.06, F(i + 1, 0)[2]], [F(i, 0.2)[0], -0.06, F(i, 0)[2]], [0, 1, 0]); }
  B.ink(W.board3, SURF.wood, 0.06); for (const z of [-0.75, 0.15, 0.95]) B.b(-0.55, 0.55, 0.2, 0.24, z - 0.12, z + 0.12); B.oar([0.25, 0.27, -1.3], [0.32, 0.3, 1.45]); B.coil(-0.1, -0.05, -1.15, 0.16); B.basket(-0.2, -0.05, 0.55, 0.2, 0.22, C.fish);
  B.leaves = []; B.L = { lamps: K.L.lamps.map((l) => { const c = Math.cos(H.yaw), s = Math.sin(H.yaw); return { ...l, x: l.x * c - l.z * s - 1.75, y: l.y - WAT, z: l.x * s + l.z * c + 0.55 }; }), panes: [], occ: [], base: [0.1, 0.16] };
  return B;
}
function water(g) {
  const c = [spot(H, LX, -hz), spot(H, hx, hz), spot(H, T.x0, hz), spot(H, T.x1, T.end + 0.3)], P = [], add = (a, b) => { const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]); P.push(x0, WAT, z0, x0, WAT, z1, x1, WAT, z1, x0, WAT, z0, x1, WAT, z1, x1, WAT, z0); }; add(c[0], c[1]); add(c[2], c[3]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const mouth = spot(H, (T.x0 + T.x1) / 2, T.end), lamp = spot(H, -2.4, -1.2), hatch = spot(H, 1.65, -0.65);
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime: U.uTime, uSky: { value: DAY.col }, uMouth: { value: new THREE.Vector2(...mouth) }, uLamp: { value: new THREE.Vector3(lamp[0], LEDGE + 1.5, lamp[1]) }, uHatch: { value: new THREE.Vector2(...hatch) }, uNight: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime; uniform vec3 uSky; uniform vec2 uMouth; uniform vec3 uLamp; uniform vec2 uHatch; uniform float uNight; varying vec3 vP;
      vec2 wave(vec2 p){ float t = uTime; return vec2(cos(p.x * 3.1 + t * 0.9 + sin(p.y * 1.7 + t * 0.4)) * 0.5 + cos(p.x * 7.3 - p.y * 4.1 + t * 1.6) * 0.3, cos(p.y * 2.7 - t * 0.8 + sin(p.x * 2.1 - t * 0.5)) * 0.5 + cos(p.y * 8.1 + p.x * 3.3 - t * 1.4) * 0.3); }
      void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vec3(wave(vP.xz) * 0.045, 1.0).xzy), r = reflect(-v, n); float f = 0.05 + 0.95 * pow(clamp(1.0 - v.y, 0.0, 1.0), 4.0), far = length(vP.xz - uMouth), day = 1.0 / (1.0 + far * far * 0.03);
        vec2 to = normalize(uMouth - vP.xz); float look = smoothstep(0.8, 0.995, dot(normalize(r.xz + 1e-4), to)) * smoothstep(0.5, 0.0, abs(r.y)); vec3 l = normalize(uLamp - vP); float lamp = pow(max(dot(r, l), 0.0), 60.0);
        vec3 c = vec3(0.003, 0.011, 0.011) + uSky * vec3(0.006, 0.022, 0.02) * day + uSky * look * f * 0.35 + vec3(1.0, 0.6, 0.28) * lamp * (0.5 + 1.2 * uNight) + uSky * vec3(0.03, 0.075, 0.065) * 0.3 / (1.0 + dot(vP.xz - uHatch, vP.xz - uHatch) * 0.8);
        gl_FragColor = vec4(c, 0.96); }` });
  const m = new THREE.Mesh(geo, mat); m.name = 'coast-fish:water'; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.renderOrder = 2; g.add(m); return () => { mat.uniforms.uNight.value = 1 - DAY.k; };
}

let tick = null, boat = null, wave = null;
const CHEST = spot(H, 3.95, -3.2), MOUTH = spot(H, (T.x0 + T.x1) / 2, T.end - 0.9), STEP = { x: H.x + spot(H, (T.x0 + T.x1) / 2, 0)[0], z: 202.95, y: 0.26 };
export const FISH = rowOf(H, {
  id: 'coast-fish', name: 'The Fish Store', within: 'Within the fish store on the canals', stand: [0, 3.0], leave: [0, 3.3], light: { day: { ...LIGHT.day, ambI: 0.22 }, night: LIGHT.night },
  roof: () => F1 - 0.13, step: 'step_stone', plan: [planOf(H, -hx, -hz, hx, hz), planOf(H, T.x0, hz, T.x1, T.end)],
  zone(Z) { Z.ground = (x, z) => { const [a, b] = spot(H, x, z); return wet(a, b) ? BED : LEDGE - 0.02; }; Z.water = (x, z) => { const [a, b] = spot(H, x, z); return wet(a, b) ? WAT : -1e6; }; },
  build(g, zone) {
    const K = new Port(zone, H, 37344, 'sun'); K.paint = C.sea2; K.shell({ hx, hz, top: F1, ink: () => [C.lime, SURF.plaster], out: (side) => ({ out: side === 'F_' ? 24 : 13, low: -0.24, wet: side === 'F_' }), mode: (side, o, i) => ['half', 'open', 'low', 'half'][(i + (side === 'B' ? 1 : 0)) % 4] });
    above(K); below(K); const B = skiff(K, g); shelter({ id: 'coast-fish', zone: 'coast-fish', kind: 'wood', x: 0, z: 0, yaw: H.yaw, hx, hz, top: F1, rise: 0, floor: -0.5 });
    const out = K.close(g, 'coast-fish', { sea: { side: 'F_', k: 0.95, reach: 5 }, sky: 2.4 }), small = B.close(g, 'coast-fish:skiff', { motes: 0 }); boat = new THREE.Group(); for (const m of [...g.children]) if (m.name.startsWith('coast-fish:skiff')) boat.add(m); g.add(boat); wave = water(g);
    const [bx, bz] = spot(H, 1.75, -0.55), q = K.w(1.75, -0.55); boat.position.set(bx, WAT, bz); boat.rotation.y = H.yaw + 0.06; zone.floor(q[0], q[1], 0.5, 1.45, H.yaw + 0.06, WAT + 0.02); K.solid(1.2, 2.3, WAT - 0.5, WAT - 0.05, -2.0, 0.9);
    tick = (p, dt) => { out.tick(p, dt); small.tick(p, dt); };
    return { ...out, chests: [{ id: 'coast-fish:cellar', x: CHEST[0], z: CHEST[1], y: SHELF.y, yaw: H.yaw + Math.PI, reach: 1 }] };
  },
  tick(p, dt) { if (tick) tick(p, dt); if (wave) wave(); if (boat) { const t = U.uTime.value; boat.position.y = WAT + 0.018 * Math.sin(t * 0.9); boat.rotation.z = 0.022 * Math.sin(t * 0.7); boat.rotation.x = 0.012 * Math.sin(t * 0.53 + 1); boat.updateMatrixWorld(true); } },
});
/* four spots: the street door, and the water gate, inside and out on the canal */
const wayIn = { x: MOUTH[0], z: MOUTH[1], y: WAT - 1.25, yaw: H.yaw }, wayOut = { x: STEP.x, z: STEP.z, y: STEP.y, yaw: Math.PI };
FISH.doors = () => [...doors({ ...FISH, doors: null }),
  { id: 'coast-fish:water', zone: 'coast-fish', x: MOUTH[0], z: MOUTH[1], y: WAT - 1.2, r: 1.7, label: 'Go out to the canal', door: true, act: (q, play) => play.enterZone('coast', { ...wayOut, name: 'The Canals' }) },
  { id: 'coast-fish:gate', zone: 'coast', x: wayOut.x, z: wayOut.z, y: wayOut.y, r: 1.6, label: 'Go in under the quay', door: true, act: (q, play) => play.enterZone('coast-fish', { ...wayIn, name: FISH.name }) }];
/* its mouth in the quay's face, which the street left plain: a round head of dressed stone, the dark, a grating, a step at the water */
FISH.outside = (g, zone) => {
  const K = new Port(zone, H, 99, 'sun'), M = K.M, hw = (T.x1 - T.x0) / 2, r = 0.9, n = 10; K.at(STEP.x, 0, 202.03, 0); const P = (i, k = 1, o = 0) => { const a = Math.PI * i / n; return [Math.cos(a) * (hw * k + o), 1.0 + Math.sin(a) * (r * k + o)]; };
  M.ink(0x0a0d0c, SURF.plain, 0); K.b(-hw, hw, -0.6, 1.0, -0.01, 0.01, 1); for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); K.T([0, 1.0, 0.01], [a[0], a[1], 0.01], [b[0], b[1], 0.01], [0, 0, 1]); }
  for (let i = 0; i < n; i++) { M.ink(i % 2 ? 0xb8a684 : 0xa89674, SURF.plaster, 0.06); const a = P(i), b = P(i + 1), c = P(i + 1, 1, 0.26), d = P(i, 1, 0.26); K.Q([a[0], a[1], 0.09], [b[0], b[1], 0.09], [c[0], c[1], 0.09], [d[0], d[1], 0.09], [0, 0, 1]); K.Q([d[0], d[1], 0.09], [c[0], c[1], 0.09], [c[0], c[1], -0.05], [d[0], d[1], -0.05], [d[0], d[1] - 0.9, 0]); K.Q([a[0], a[1], 0.09], [b[0], b[1], 0.09], [b[0], b[1], 0], [a[0], a[1], 0], [-a[0], 0.9 - a[1], 0]); } M.ink(0xb0a07e, SURF.plaster, 0.06); for (const s of [-1, 1]) K.b(s * hw, s * (hw + 0.26), -0.5, 1.0, -0.05, 0.09);
  M.ink(W.iron, SURF.plain, 0.04); for (let i = 1; i < 6; i++) { const x = -hw + 2 * hw * i / 6 * 0.5, y = 1.0 + r * Math.sqrt(Math.max(0, 1 - (x / hw) ** 2)); K.b(x - 0.025, x + 0.025, -0.4, y, 0.03, 0.07); } for (const y of [0.45, 1.05]) K.b(-hw, 0, y - 0.03, y + 0.03, 0.03, 0.07);
  M.ink(0xa89674, SURF.plaster, 0.05); K.b(-hw - 0.2, hw + 0.2, -0.7, 0.26, 0.1, 1.45); zone.floor(STEP.x, 202.8, hw + 0.2, 0.68, 0, 0.26); zone.box(STEP.x, 202.8, hw + 0.2, 0.68, 0, -0.8, 0.22); const m = K.M.mesh('coast:rooms-city:watergate'); g.add(m);
};
