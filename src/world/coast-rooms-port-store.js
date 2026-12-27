/* The warehouse on Portclare's inner quay (Session 3730): shelves for a hundred ships and goods for one. Under it is its boat cellar, a
   hall cut below the quay with a gate on the harbour, and the harbour comes in: high at seven in the morning and in the
   evening, gone from it by one. What is kept there is on a ledge too high to climb to from the floor, and level with the
   boat when the water is up.
   Front (+z) is the quay. The floor at 0, the gallery's at 2.8, the cellar's at -4.4 */
import { SURF, W, P, room, inside, water, G } from './coast-rooms-port-kit.js';

const ID = 'coast-warehouse', X = 3.05, Z = 5, F = 2.8, TOP = 5.6, CY = -4.4, ZQ = 9, MID = -3.1, SWING = 1.45, HIGH = 7, WELL = [-X, -2.0, -4.7, 0.1], LEDGE = { x0: 1.5, z1: -2.7, y: -1.5 }, BOAT = { x: 0.75, z: 2.6, hx: 0.62, hz: 1.75 };
/* how high the water stands at an hour, and the boat's boards on it */
export const level = (h) => MID + SWING * Math.cos((h - HIGH) / 12 * Math.PI * 2);
const now = () => level(G.sky ? G.sky.hour : 12), boards = () => Math.max(CY + 0.3, now() + 0.12), st = {};
const goods = (K, n) => (x, y, z, i) => { const r = (i * 7 + n * 3 + Math.round(y * 4)) % 11; if (r === 1) K.jug(x, y, z, W.clay); else if (r === 4) K.M.ink([P.grey, P.patch][i % 2], SURF.wood, 0.1).box(x, y + 0.11, z, 0.15, 0.11, 0.13); else if (r === 8) K.M.ink(0x9a8a68, SURF.cloth, 0.08).drum(x, y, z, 0.13, 0.08, 0.2, 7); };
function build(K, g, zone) {
  K.pools([[0, 1.8, 3.6, 4], [0, 1.6, -2, 3], [0, F + 1.6, -3, 3.4], [-1.4, -1.2, -3.2, 2.6], [0, -2.6, 8.6, 4], [0.5, -1.4, 1.5, 2.4]], 0.42);
  K.shellOf(() => { K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y1: TOP, win: { s: [[-2.5, -1.5, 1.2, 2.3, 'open'], [-1.0, 1.0, F + 0.6, F + 2.2, 'open']], n: [[-0.7, 0.7, F + 0.8, F + 1.9, 'shut']], e: [[2.0, 3.2, F + 0.7, F + 1.9, 'board']] } }); K.over(-X, X, -Z, Z, TOP, { along: 'x', gap: 1.3, d: 0.26, w: 0.2 });
    /* the cellar: weed as high as the water comes, bare stone over it */
    K.walls({ x0: -X, x1: X, z0: -Z, z1: ZQ, y0: CY - 0.3, y1: -1.55, ink: 0x4a5142, surf: SURF.stone, damp: 0, th: 0.6, win: { s: [[-1.6, 1.6, CY - 0.2, -1.6, 'slit']] } }); K.walls({ x0: -X, x1: X, z0: -Z, z1: ZQ, y0: -1.55, y1: -0.1, ink: P.stone, surf: SURF.stone, damp: 0, th: 0.6, win: { s: [[-1.6, 1.6, -1.55, -1.0, 'slit']] } }); });
  { const q = K.pt(0, (ZQ - Z) / 2); zone.pit(q[0], q[1], X, (ZQ + Z) / 2, K.turn, CY); }
  const [a, b, c, d] = WELL, flat = (x0, x1, z0, z1) => { K.deckBoards(x0, x1, z0, z1, 0, 'x', 0.26); K.over(x0, x1, z0, z1, -0.08, { along: 'x', gap: 1.1, d: 0.24, w: 0.2 }); const q = K.pt((x0 + x1) / 2, (z0 + z1) / 2), sw = Math.abs(K.ts) > 0.5; zone.floor(q[0], q[1], (sw ? z1 - z0 : x1 - x0) / 2, (sw ? x1 - x0 : z1 - z0) / 2, 0, 0); K.on(0, 0, 0).solid(x0, x1, -0.3, -0.06, z0, z1); }; flat(b, X, -Z, Z); flat(a, b, d, Z); flat(a, b, -Z, c);
  K.on(0, 0, 0); K.over(-X, X, Z, ZQ, -0.1, { along: 'x', gap: 1, d: 0.3, w: 0.26 }); K.solid(-X, X, -0.3, 2, Z, ZQ); K.side('s', Z).way(0.4, 2.2, 0.6, P.red);
  /* down: a stair with a rail, its foot in the water half the day */
  K.on(0, 0, 0).flight(a + 0.02, b, d, c, 0, CY, 19, { ink: P.grey3, riser: P.grey2, string: P.grey2 }); K.rail([b + 0.05, 0, c], [b + 0.05, 0, d], { gap: 0.6, ink: P.grey3, cap: P.grey2 }); K.flags(-X, X, -Z, ZQ, CY, 0x4d5148);
  /* the ledge at the back with what is kept on it */
  K.on(0, 0, 0); K.M.ink(P.stone2, SURF.stone, 0.05); K.b(LEDGE.x0, X, CY, LEDGE.y - 0.12, -Z, LEDGE.z1); K.M.ink(P.stone, SURF.slab, 0.05); K.b(LEDGE.x0 - 0.06, X, LEDGE.y - 0.12, LEDGE.y, -Z, LEDGE.z1 + 0.06); K.top(LEDGE.x0, X, LEDGE.y, -Z, LEDGE.z1, CY); K.barrel(X - 0.4, -4.55, 0.3, 0.8, LEDGE.y);
  for (const z of [0.6, 5]) { K.on(-1.55, 0, z); K.M.ink(P.stone2, SURF.stone, 0.05); K.b(-0.24, 0.24, CY, -0.3, -0.24, 0.24); K.solid(-0.24, 0.24, CY, 0, -0.24, 0.24); } K.on(0, 0, ZQ); K.M.ink(W.iron2, SURF.plain, 0.08); for (let i = 0; i < 9; i++) K.b(-1.5 + i * 0.375 - 0.03, -1.5 + i * 0.375 + 0.03, CY, -1.0, -0.12, -0.06); for (const y of [-3.6, -2.4, -1.3]) K.b(-1.6, 1.6, y - 0.04, y + 0.04, -0.13, -0.05); K.on(0, 0, 0).net([-2.95, -0.7, 2], [-2.95, -0.7, 4.6], 1.2); K.hang([1.4, -0.45, 1.0], [0.75, -0.45, 3.9], 0.5);
  /* the boat, up and down with the water */
  st.boat = K.part(g, ID + ':boat', BOAT.x, 0, BOAT.z, 0, (Q) => { const R = [[-2.1, 0.02, 0.5], [-1.6, 0.42, 0.12], [-0.8, 0.66, -0.12], [0.2, 0.72, -0.16], [1.2, 0.62, -0.08], [1.8, 0.46, 0.05]]; for (let i = 0; i < 5; i++) { const [z, w, y] = R[i], [z2, w2, y2] = R[i + 1]; for (const e of [-1, 1]) { Q.M.ink(e > 0 ? 0x47606a : 0x425a64, SURF.wood, 0.05); Q.Q([e * w, 0.42 + (i < 1 ? 0.2 : 0), z], [e * w2, 0.42, z2], [e * w2 * 0.6, y2, z2], [e * w * 0.6, y, z], [e, -0.4, 0]); Q.M.ink(P.grey, SURF.wood, 0.05); Q.Q([e * w, 0.42 + (i < 1 ? 0.2 : 0), z], [e * w2, 0.42, z2], [e * w2 * 0.6, y2, z2], [e * w * 0.6, y, z], [-e, 0.4, 0]); Q.ink(P.grey2, SURF.wood, 0.04); Q.beam([e * w, 0.44 + (i < 1 ? 0.2 : 0), z], [e * w2, 0.44, z2], 0.06, 0.05); } } Q.ink(P.grey3, SURF.wood, 0.08); Q.b(-0.5, 0.5, -0.03, 0, -1.5, 1.7); for (const z of [-0.7, 0.4, 1.35]) Q.b(-0.62, 0.62, 0.26, 0.3, z - 0.12, z + 0.12); Q.Q([-0.46, 0.42, 1.8], [0.46, 0.42, 1.8], [0.28, 0.0, 1.8], [-0.28, 0.0, 1.8], [0, 0, 1]); Q.beam([0.3, 0.35, -1.2], [0.42, 0.36, 1.5], 0.05, 0.04); });
  K.loose(BOAT.x, BOAT.z, BOAT.hx, BOAT.hz, boards); st.water = water(g, ID + ':water', (x, z) => K.pt(x, z), -X, X, -Z, ZQ);
  /* the gallery and its stair */
  K.deckBoards(-X, X, -Z, -0.4, F, 'x', 0.26); K.over(-X, X, -Z, -0.4, F - 0.06, { along: 'x', gap: 1.1 }); K.on(0, 0, 0).deck(-X, X, -Z, -0.4, F, 0.24); K.flight(2.05, X, 4.1, -0.4, 0, F, 12, { ink: P.grey3, riser: P.grey2, string: P.grey2 }); K.rail([-X, F, -0.45], [2.0, F, -0.45], { gap: 0.6, ink: P.grey3, cap: P.grey2 }); K.ink(P.grey2, SURF.wood, 0.08); for (const x of [-1.6, 1.6]) { K.b(x - 0.1, x + 0.1, 0, F - 0.2, -0.65, -0.45); K.solid(x - 0.1, x + 0.1, 0, F, -0.65, -0.45); }
  /* shelves to the ceiling with a jar here and there, scales with nothing to weigh, the hoist */
  K.side('n', -Z).shelves(-1.7, 2.9, 0, 0.5, [0.35, 0.9, 1.45, 2.0], 0.4, goods(K, 1)); K.solid(-1.7, 2.9, 0, 2.4, 0, 0.5); K.on(X, 0, 0, -Math.PI / 2).shelves(-4.4, -0.9, 0, 0.45, [0.35, 0.9, 1.45, 2.0], 0.4, goods(K, 2)); K.solid(-4.4, -0.9, 0, 2.4, 0, 0.45); K.on(-X, F, 0, Math.PI / 2).shelves(0.8, 4.6, 0, 0.45, [0.35, 0.95, 1.55], 0.42, goods(K, 5)); K.solid(0.8, 4.6, 0, 1.95, 0, 0.45);
  K.on(-0.2, 0, 1.6, 0.05).table(0, 0, 0.75, 0.42, 0.85); K.M.ink(W.brass, SURF.plain, 0.05).drum(0, 0.85, 0, 0.1, 0.02, 0.5, 8).box(0, 1.35, 0, 0.32, 0.012, 0.012); for (const e of [-1, 1]) { K.strand([e * 0.3, 1.34, 0], [e * 0.3, 1.0, 0], 0.006); K.M.ink(W.brass, SURF.plain, 0.05).drum(e * 0.3, 0.98, 0, 0.05, 0.11, 0.03, 9); } K.open(0.5, 0.85, 0.15, -0.3); K.candle(-0.55, 0.85, 0.15, 0.13);
  K.crate(-2.4, 3.9, 0, 0.42, 0.75, 0.1); K.crate(-2.45, 3.0, 0, 0.38, 0.65, -0.15); K.on(0, 0, 0).sack(-1.5, 4.4, 0.26, 0.5); K.on(0.6, F, -2.6).crate(0, 0, 0, 0.42, 0.75, 0.3); K.crate(0.5, 0.75, 0, 0.35, 0.6, -0.2); K.on(1.9, F, -4.2).barrel(0, 0, 0.33, 0.9); K.on(0, 0, 0); K.ink(P.grey2, SURF.wood, 0.06); K.b(-0.1, 0.1, TOP - 0.5, TOP - 0.3, -0.5, Z); K.strand([0, TOP - 0.5, 1.0], [0, 2.6, 1.0], 0.02); K.M.ink(W.iron2, SURF.plain, 0.03).drum(0, 2.45, 1.0, 0.05, 0.08, 0.16, 8);
  K.lamp(0.9, 2.1, -1.6, 0.4, 7); K.lamp(-1.0, 3.5, 2.6, TOP - 4.1, 8); K.lamp(-1.3, -1.25, -3.6, 0.6, 8); K.lamp(1.3, -1.2, 5.6, 0.55, 8);
  return { chests: [K.chest('cellar', 2.3, -4.0, LEDGE.y, Math.PI, { reach: 1 })] };
}
function tick() { const y = now(); if (st.water) { st.water.position.y = y; st.water.visible = y > CY + 0.03; } if (st.boat) { st.boat.position.y = boards(); st.boat.rotation.z = y > CY + 0.35 ? 0.018 * Math.sin(G.t * 0.9) : 0.12; st.boat.rotation.x = y > CY + 0.35 ? 0.012 * Math.sin(G.t * 0.7 + 1) : 0; } }
export const STORE = room(Math.PI / 2, {
  id: ID, name: 'The Quay Warehouse', within: 'Within the warehouse on the quay at Portclare', seed: 37305, door: { x: 434.4, z: 746.55, y: 2.67, yaw: Math.PI / 2 + Math.PI }, stand: [0.4, 4.1, 0, 0], sun: true, air: 0.5,
  roof: () => TOP - 0.2, plan: [[-X, -Z, X, Z]], build, tick, zone(Z0) { Z0.water = () => now(); }, step: (x, z, y) => (y < -4 ? (now() > CY + 0.05 ? 'step_water' : 'step_stone') : y < -1 && y > -1.7 && x > 1.4 ? 'step_stone' : 'step_wood'),
  keep: [{ id: 'scales', x: -0.2, z: 0.75, yaw: Math.PI, does: 'write' }, { id: 'hauling', x: 0.9, z: 3.2, yaw: 0.6, does: 'stand' }],
  jumps: () => ({
    'coast-warehouse': { name: 'Portclare: the boat cellar', what: 'at the foot of the stair under the warehouse on the quay, at seven in the evening with the water in. The boat floats level with a stone ledge at the back, and there is a chest on it. At one o’clock the same cellar is dry', hour: 19, zone: ID, say: 'Swim to the boat, and from it to the ledge.', at: inside(STORE, -1.0, -1.5, -2.2), y: level(19) - 1.2, setup() {} },
    'coast-warehouse-dry': { name: 'Portclare: the boat cellar, dry', what: 'the same cellar at one in the afternoon, when the water has gone out of it', hour: 13, zone: ID, say: 'The water comes back by evening.', at: inside(STORE, -1.0, -1.5, -2.2), y: CY, setup() {} },
  }),
});
