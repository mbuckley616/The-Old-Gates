/* The Gilded Coast, piece 20 (Session 3734): the wine warehouse, inside. One tall well from the quay to the rafters with a
   gallery round it on every floor, great tuns below, and loads hanging in it from the hoist. The ladders are drawn up: one
   climbs it by its cargo, crate and bale and slung load, to a few boards laid over the beams under the ridge.
   Its house is `HOUSES.cask` (coast-rooms-houses.js); everything below is in that house's own metres */
import { SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { shelter } from './shelter.js';

const H = HOUSES.cask, [, F1, F2, F3] = H.sy, E = H.E, hx = 4.32, hz = 3.97, WX = 1.9, WB = -2.2, WF = 2.6, BEAM = E + 0.02;
const under = (x) => E + (H.top - E) * (1 - Math.min(1, Math.abs(x) / (H.w / 2))) - 0.24;
/* the loads that hang in the well: middle, half its width, its top. Each is a stride up from the one before and the floor after */
export const LOADS = [{ x: -1.12, z: -0.75, r: 0.52, y: 3.32, kind: 0 }, { x: -0.85, z: 1.25, r: 0.56, y: 5.9, kind: 1 }, { x: 1.12, z: -0.6, r: 0.54, rz: 1.12, y: 7.76, kind: 2 }];
export const PLACES = [{ id: 'keeper', x: 1.7, z: 2.9, y: 0, yaw: 0.6 }, { id: 'hand', x: -1.7, z: 0.9, y: 0, yaw: -1 }, { id: 'hoist', x: 0.8, z: 3.2, y: F1, yaw: Math.PI }];

function ground(K) {
  const { M } = K; K.pavers(-hx, hx, -hz, hz, 0.004, 0.62, [0x9a8a70, 0x8c7c64, 0xa79679, 0x94836a], SURF.plaster);
  K.face('F_', hx, hz, () => K.leafDoor(K.openings.find((o) => o.door), { ink: C.sage }));
  /* great tuns down both sides, their heads to the middle */
  for (const s of [-1, 1]) for (const [z, r] of [[-2.75, 0.88], [-0.75, 0.95], [1.3, 0.9]]) K.tun(s * 3.22, z, r, 1.0, { yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2 });
  /* jars bedded in sand along the back, and small casks by the door */
  { const y = 0.3; K.ink(W.oak3, SURF.wood, 0.1); K.b(-1.95, 1.95, 0, y, -hz + 0.72, -hz + 0.78); M.ink(0xd9c08c, SURF.plaster, 0); K.sheet([-1.95, y - 0.05, -hz], [3.9, 0, 0], [0, 0, 0.72], [0, 1, 0], 0.6); K.top(-1.95, 1.95, y - 0.04, -hz, -hz + 0.78); for (let i = 0; i < 9; i++) K.amphora(-1.7 + i * 0.42, y - 0.18, -hz + 0.3 + (i % 2) * 0.16, 0.95 + 0.12 * roll(i, 4), [C.clay, 0xc07b4c, 0xa35a38][i % 3], false); K.solid(-1.95, 1.95, 0, 1.1, -hz, -hz + 0.55); }
  K.barrel(2.0, 3.35, 0.33, 0.92); K.barrel(2.72, 3.5, 0.33, 0.92); K.barrel(2.4, 2.75, 0.3, 0.86); K.barrel(-3.9, 3.45, 0.33, 0.92); K.barrel(-3.2, 3.5, 0.33, 0.92);
  /* the tasting board: a plank on two casks, cups, a jug, a candle, a slate of tallies */
  K.sub(-2.2, 0, 2.95, 0, () => { K.barrel(-0.42, 0, 0.27, 0.8); K.barrel(0.42, 0, 0.27, 0.8); K.ink(W.board3, SURF.wood, 0.08); K.b(-0.85, 0.85, 0.8, 0.85, -0.24, 0.24); K.top(-0.85, 0.85, 0.85, -0.24, 0.24, 0.78); for (let i = 0; i < 4; i++) K.mug(-0.5 + i * 0.22, 0.85, -0.05 + (i % 2) * 0.12, 0.8); K.jug(0.45, 0.85, 0, C.clay); K.candle(0.68, 0.85, 0.08, 0.12); K.lamp(0.68, 1.15, 0.08, 0.7, 4.5); });
  /* sums in pencil on the plaster by the door, over the board: strokes in fives, a line ruled under, and more; none of it reads */
  K.face('F_', hx, hz, () => { M.ink(0x4a4438, SURF.plain, 0); let k = 0; for (let r = 0; r < 6; r++) { const y = 1.72 - r * 0.105 - (r > 3 ? 0.05 : 0), n = [4, 3, 4, 2, 1, 2][r]; for (let g = 0; g < n; g++) { const u = 1.5 + g * 0.17 + 0.02 * roll(k, 51); for (let i = 0; i < 4; i++) { const a = u + i * 0.022, l = 0.03 + 0.01 * roll(k++, 53); K.beam([a, y - l, 0.004], [a + 0.006, y + l, 0.004], 0.004, 0.003); } if (r + g !== 4) K.beam([u - 0.012, y - 0.026, 0.005], [u + 0.08, y + 0.026, 0.005], 0.004, 0.003); } } K.beam([1.46, 1.332, 0.004], [2.16, 1.345, 0.004], 0.005, 0.003); });
  /* the way up begins with what has just been landed: a crate, two crates, and a load still on its rope */
  K.crate(1.15, -0.15, 0.62, 0.55, 1.12, { ink: 0xa98f66, yaw: 0.06 }); K.crate(0.42, -1.42, 0.68, 0.55, 1.22, { ink: 0x9a8058 }); K.crate(0.36, -1.45, 0.58, 0.5, 1.12, { y: 1.22, yaw: -0.09, ink: 0xb39a70 }); K.crate(1.35, 0.95, 0.34, 0.34, 0.55, { yaw: 0.5, ink: C.sage });
  K.sub(1.3, 1.12, -0.2, 0, () => { K.lemons(0, 0, 0, 0.14, 7); });
}
function load(K, q, top) {
  const { M } = K, { x, z, r, y, kind } = q, rz = q.rz || r, h = [0.8, 0.7, 0.42][kind], y0 = y - h; K.ink(W.oak3, SURF.wood, 0.1); if (kind < 2) for (let i = 0; i < 5; i++) K.b(x - r, x + r, y0 - 0.06, y0, z - r + 2 * r * i / 5 + 0.01, z - r + 2 * r * (i + 1) / 5 - 0.01, 1); else for (const e of [-0.7, 0.7]) K.b(x - r, x + r, y0 - 0.1, y0, z + e * rz - 0.06, z + e * rz + 0.06);
  if (kind === 0) K.sub(0, y0, 0, 0, () => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.barrel(x + a * r * 0.48, z + b * r * 0.48, r * 0.47, h - 0.05); K.ink(W.board3, SURF.wood, 0.1); for (let i = 0; i < 4; i++) K.b(x - r * 0.95, x + r * 0.95, h - 0.05, h, z - r * 0.95 + r * 1.9 * i / 4 + 0.01, z - r * 0.95 + r * 1.9 * (i + 1) / 4 - 0.01, 1); }); else if (kind === 1) K.bale(x, z, r * 0.95, r * 0.9, h, { y: y0, yaw: 0.05 }); else for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) { const a = x - r + 2 * r * i / 4, o = 0.05 * (roll(k * 4 + i, 31) - 0.5); K.ink([W.board, W.board2, W.board3, W.oak3][(roll(k * 4 + i, 17) * 4) | 0], SURF.wood, 0.08); K.b(a + 0.006, a + r / 2 - 0.006, y0 + k * 0.07, y0 + (k + 1) * 0.07 - 0.006, z - rz + o, z + rz + o); }   /* deals, slung in a stack */
  K.top(x - r * 0.97, x + r * 0.97, y, z - rz * 0.97, z + rz * 0.97, y0 - 0.06); const hold = rz * (kind === 2 ? 0.7 : 1); M.ink(C.rope, SURF.thatch, 0.06); for (const a of [-1, 1]) for (const b of [-1, 1]) { K.beam([x + a * r, y0 - 0.05, z + b * hold], [x + a * r * 0.98, y, z + b * hold * 0.98], 0.03, 0.03); K.beam([x + a * r * 0.98, y, z + b * hold * 0.98], [x, y + 2.05, z], 0.03, 0.03); } K.block(x, y + 2.2, z, 1.4); M.ink(C.rope, SURF.thatch, 0.06); K.beam([x, y + 2.35, z], [x, top, z], 0.035, 0.035);
}
function galleries(K) {
  const { M } = K;
  for (const [k, y] of [[1, F1], [2, F2], [3, F3]]) {
    K.storey(y, [[-hx, -WX, -hz, hz], [WX, hx, -hz, hz], [-WX, WX, -hz, WB], [-WX, WX, WF, hz]], { along: 'z', joist: 'x', wide: 0.3, paint: C.lime2, gap: 0.7 });
    /* the edge of the well: a beam all round, and a rail of rope between posts, left open where a load is brought in */
    K.ink(W.oak, SURF.wood, 0.06); for (const s of [-1, 1]) K.beam([s * WX, y - 0.22, -hz], [s * WX, y - 0.22, hz], 0.2, 0.3); for (const z of [WB, WF]) K.beam([-WX, y - 0.22, z], [WX, y - 0.22, z], 0.2, 0.3);
    const posts = [[-WX, WB], [WX, WB], [-WX, WF], [WX, WF]]; for (const [x, z] of posts) { K.ink(W.oak, SURF.wood, 0.06); K.b(x - 0.1, x + 0.1, y, k < 3 ? [F2, F3][k - 1] - 0.3 : E - 0.1, z - 0.1, z + 0.1); K.solid(x - 0.1, x + 0.1, y, y + 3.1, z - 0.1, z + 0.1); }
    const open = { 1: 'L', 2: 'F', 3: 'B' }[k], out = { 1: 'F', 2: 'R', 3: '' }[k];
    for (const [id, a, b] of [['L', [-WX, WB], [-WX, WF]], ['R', [WX, WB], [WX, WF]], ['B', [-WX, WB], [WX, WB]], ['F', [-WX, WF], [WX, WF]]]) { if (id === open || (k === 1 && id === 'L') || (k === 2 && id === 'R')) continue; M.ink(C.rope, SURF.thatch, 0.06); for (const h of [0.55, 0.98]) K.bend(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [a[0] + (b[0] - a[0]) * t, y + h - 0.09 * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t]; }), 0.028, 0.028); }
  }
  for (const [x, z] of [[-WX, WB], [WX, WB], [-WX, WF], [WX, WF]]) { K.ink(W.oak, SURF.wood, 0.06); K.b(x - 0.12, x + 0.12, 0.12, F1 - 0.3, z - 0.12, z + 0.12); M.ink(C.stone, SURF.plaster, 0.04); K.b(x - 0.2, x + 0.2, 0, 0.14, z - 0.2, z + 0.2); K.solid(x - 0.13, x + 0.13, 0, F1, z - 0.13, z + 0.13); K.dark(x - 0.1, x + 0.1, 0, F1, z - 0.1, z + 0.1); }
  /* first: wool in bales, one at the edge to step up on */
  K.sub(0, F1, 0, 0, () => { K.bale(-2.62, 1.3, 0.6, 0.62, 0.8); K.bale(-3.72, 1.55, 0.55, 0.7, 1.0, { ink: 0xc4b08a }); K.bale(-3.7, 0.0, 0.55, 0.66, 1.0); K.bale(-3.72, 0.8, 0.5, 0.72, 0.85, { y: 1.0, yaw: 0.07 }); K.bale(3.65, -0.3, 0.6, 0.7, 1.0, { ink: 0xc4b08a }); K.bale(3.65, 1.25, 0.6, 0.7, 1.0); K.bale(3.68, 0.5, 0.52, 0.7, 0.9, { y: 1.0, yaw: -0.05, ink: 0xa8946c }); for (let i = 0; i < 4; i++) K.sack(-3.95 + (i % 2) * 0.5, -3.55 + (i / 2 | 0) * 0.55, 0.25, 0.6); K.sack(3.0, -3.5, 0.25, 0.6); K.sack(3.6, -3.4, 0.25, 0.6);
    /* the ladder that would have been the way, laid along the wall */ K.ink(W.board3, SURF.wood, 0.06); for (const z of [-hz + 0.1, -hz + 0.5]) K.beam([-1.5, 0.05, z], [1.8, 0.05, z], 0.07, 0.07); for (let i = 0; i < 9; i++) K.beam([-1.3 + i * 0.37, 0.05, -hz + 0.1], [-1.3 + i * 0.37, 0.05, -hz + 0.5], 0.04, 0.04); K.lantern(-2.6, 1.9, -2.7, 0.5, 1); K.lamp(-2.6, 1.95, -2.7, 0.9, 6); });
  /* second: oil in jars, tiles in crates */
  K.sub(0, F2, 0, 0, () => { K.crate(3.05, 0.35, 0.42, 0.4, 0.7, { ink: 0xa98f66 }); K.crate(3.75, -2.0, 0.5, 0.5, 1.3, { ink: 0x8f7a55 }); K.crate(3.7, 0.5, 0.52, 0.6, 0.95); K.crate(3.75, 1.75, 0.5, 0.5, 1.15, { ink: C.sage, yaw: 0.08 }); for (let i = 0; i < 8; i++) K.amphora(-4.0 + (i % 2) * 0.46, 0, -2.9 + (i / 2 | 0) * 0.52 + (i % 2) * 0.2, 0.86, [C.clay, 0xc07b4c][i % 2]); K.barrel(-3.9, 1.3, 0.32, 0.9); K.barrel(-3.9, 2.1, 0.32, 0.9); K.barrel(-3.2, 1.75, 0.32, 0.9); K.coil(-1.1, 0, 3.4, 0.26); K.lantern(2.7, 1.9, 2.9, 0.5, 1); K.lamp(2.7, 1.95, 2.9, 0.9, 6); });
  /* third: the windlass that lifts it all, cork, and the stack under the beam */
  K.sub(0, F3, 0, 0, () => { K.sub(0, 0, 3.25, 0, () => { K.ink(W.oak, SURF.wood, 0.06); for (const s of [-1, 1]) { K.beam([s * 0.95, 0, -0.35], [s * 0.95, 1.15, 0], 0.12, 0.12); K.beam([s * 0.95, 0, 0.35], [s * 0.95, 1.15, 0], 0.12, 0.12); } M.ink(W.oak3, SURF.wood, 0.08).log(0, 1.0, 0, 0.16, 0.95, 12, 0); M.ink(C.rope, SURF.thatch, 0.1); for (let i = 0; i < 9; i++) M.log(-0.4 + i * 0.075, 1.0, 0, 0.2, 0.035, 12, 0); K.ink(W.oak3, SURF.wood, 0.06); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; K.beam([s * 1.1, 1.0 - Math.cos(a) * 0.55, -Math.sin(a) * 0.55], [s * 1.1, 1.0 + Math.cos(a) * 0.55, Math.sin(a) * 0.55], 0.05, 0.05); } K.solid(-1.15, 1.15, 0, 1.2, -0.4, 0.4); });
    K.crate(-1.32, -3.1, 0.62, 0.6, 1.05, { ink: 0xa98f66 }); K.crate(-1.28, -3.15, 0.5, 0.5, 0.98, { y: 1.05, yaw: 0.12, ink: 0xb39a70 }); K.crate(-0.15, -3.38, 0.5, 0.45, 0.9, { ink: 0x9a8058 }); for (let i = 0; i < 5; i++) K.basket(3.2 + (i % 2) * 0.62, 0, -2.6 + i * 0.6, 0.27, 0.4, 0xb78a50); K.bale(-3.6, 0.2, 0.6, 0.7, 1.0); K.bale(-3.6, 1.75, 0.6, 0.7, 1.0, { ink: 0xc4b08a }); K.lantern(-2.6, 1.7, -1.2, under(-2.6) - F3 - 1.7 - 0.44, 1, true); K.lamp(-2.6, 1.75, -1.2, 0.9, 6); });
}
function rafters(K) {
  const { M } = K, th = 0.3;
  /* the gables over the eaves, and the roof's boards on their rafters */
  for (const side of ['F_', 'B']) K.face(side, hx, hz, () => K.shellOf(() => { K.M.ink(C.lime2, SURF.plaster, 0); const n = 8; for (let i = 0; i < n; i++) { const a = -hx + 2 * hx * i / n, b = -hx + 2 * hx * (i + 1) / n; for (const [z, d] of [[0, 1], [-th, -1]]) K.Q([a, E, z], [b, E, z], [b, under(b) + 0.1, z], [a, under(a) + 0.1, z], [0, 0, d]); } }));
  for (const s of [-1, 1]) { K.shellOf(() => { K.M.ink(0x8a7452, SURF.wood, 0); const n = 6, m = 8; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = s * hx * i / n, b = s * hx * (i + 1) / n, c = -hz + 2 * hz * j / m, d = -hz + 2 * hz * (j + 1) / m; K.Q([a, under(a), c], [b, under(b), c], [b, under(b), d], [a, under(a), d], [-s * 0.5, -1, 0]); } }); K.ink(W.oak3, SURF.wood, 0.08); for (let j = 0; j < 9; j++) { const z = -hz + 0.2 + (2 * hz - 0.4) * j / 8; K.beam([0, under(0) - 0.09, z], [s * hx, under(hx) - 0.09, z], 0.1, 0.16); } K.beam([s * hx * 0.5, under(hx * 0.5) - 0.2, -hz], [s * hx * 0.5, under(hx * 0.5) - 0.2, hz], 0.14, 0.18); }
  K.ink(W.oak, SURF.wood, 0.05); K.beam([0, under(0) - 0.14, -hz], [0, under(0) - 0.14, hz], 0.16, 0.24);
  /* three tie beams, broad enough to walk, a king post on each; and the boards somebody has laid between two of them */
  for (const z of [WB, 0.2, WF]) { K.ink(W.oak, SURF.wood, 0.05); K.beam([-hx, BEAM - 0.16, z], [hx, BEAM - 0.16, z], 0.36, 0.32); K.top(-hx, hx, BEAM, z - 0.18, z + 0.18, BEAM - 0.3); if (z !== WB) { K.b(-0.09, 0.09, BEAM, under(0) - 0.2, z - 0.09, z + 0.09); K.solid(-0.09, 0.09, BEAM, under(0), z - 0.09, z + 0.09); } for (const s of [-1, 1]) K.beam([s * 0.05, BEAM + 0.9, z], [s * 1.3, under(1.3) - 0.2, z], 0.1, 0.12); }
  K.ink(W.board3, SURF.wood, 0.12); for (const [a, b] of [[-1.62, -1.32], [-1.3, -0.98]]) K.b(a, b, BEAM, BEAM + 0.04, WB - 0.1, 0.4, 1); K.top(-1.62, -0.98, BEAM + 0.04, WB - 0.1, 0.4, BEAM - 0.05); for (let i = 0; i < 9; i++) { const a = -1.75 + i * 0.32; K.ink([W.board, W.board2, W.board3][i % 3], SURF.wood, 0.1); K.b(a, a + 0.305, BEAM, BEAM + 0.04, 0.0 + 0.05 * (i % 3), 3.1 - 0.06 * (i % 2), 1); } K.top(-1.75, 1.13, BEAM + 0.04, 0.02, 3.05, BEAM - 0.05);
  /* what whoever sleeps here has: a pallet, a candle, a bottle; and the chest at the far end */
  K.sub(0, BEAM + 0.04, 0, 0, () => { K.heap(-1.15, 0, 1.6, 0.42, 0.8, 0.14, C.sail, 3); K.heap(-1.1, 0.1, 2.0, 0.34, 0.42, 0.1, 0x9a3f2a, 5); K.bottle(-0.55, 0, 1.1); K.candle(-0.6, 0, 1.3, 0.1); K.lamp(-0.6, 0.4, 1.35, 0.7, 5); K.lemon(-0.45, 0, 1.45); });
  for (const q of LOADS) load(K, q, under(q.x) - 0.1);
}
let tick = null;
const CHEST = spot(H, 0.62, 2.62);
export const CASK = rowOf(H, {
  id: 'coast-cask', name: 'The Wine Warehouse', within: 'Within the wine warehouse on the canals', stand: [0, 3.2], leave: [0, 3.35], light: { day: { ...LIGHT.day, ambI: 0.3 }, night: LIGHT.night },
  roof: (x) => under(x), step: (x, z, y) => (y < 0.2 ? 'step_stone' : 'step_wood'), plan: [planOf(H, -hx, -hz, hx, hz)],
  *build(g, zone) {
    const K = new Port(zone, H, 37342, 'sun'); K.paint = C.sage; K.shell({ hx, hz, ink: (side, k) => [k ? C.lime2 : 0xc9b48e, SURF.plaster], out: (side) => ({ out: side === 'F_' ? 24 : 15, low: -0.24, wet: side === 'F_' }), mode: (side, o, i) => ['half', 'low', 'open', 'half', 'shut'][(i + o.k) % 5] }); yield;
    ground(K); yield; galleries(K); yield; rafters(K); for (const [x, z] of [[-0.2, WF]]) { K.lantern(x, 2.4, z, F1 - 0.37 - 2.4 - 0.528, 1.2, true);   /* from the well’s front beam */ K.lamp(x, 2.45, z, 1.3, 7); }
    shelter({ id: 'coast-cask', zone: 'coast-cask', kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: E, rise: H.top - E, ridge: 'z', floor: F2 });
    const out = K.close(g, 'coast-cask', { sea: { side: 'F_', k: 0.84, reach: 3.6 }, sky: 2.6 }); tick = out.tick;
    return { ...out, chests: [{ id: 'coast-cask:rafters', x: CHEST[0], z: CHEST[1], yaw: H.yaw, y: BEAM + 0.04, reach: 2 }] };
  },
  tick: (p, dt) => tick && tick(p, dt),
});
