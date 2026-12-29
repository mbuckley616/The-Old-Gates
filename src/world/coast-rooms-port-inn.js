/* Portclare's inn (Session 3730): the one house on the harbour with a fire lit all day. Cradles for six casks and two casks; three
   tables and stools for one of them. Over it is a room to rent by the week, the cheapest on the coast: a row of `LET`
   (game/lodging.js), added here, its bed a rest and a place to travel to like the others.
   Front (+z) is the street. Below: the floor at 0, the landing at 2.96. The room is a zone of its own, its floor at 0 */
import { SURF, W, P, room, inside, Mesher, G, say } from './coast-rooms-port-kit.js';
import { hearth, counter, cot } from './coast-rooms-port-home.js';
import { earn, foundRest, give } from '../game/state.js';
import { LET, paid, lapsed, daysLine, payRent, stow } from '../game/lodging.js';
import { buildChest, HINGE } from './chests.js';
import { lying } from './beds.js';

const ID = 'coast-port-inn', RID = 'coast-room', LID = 'coast-lodging', X = 2.9, Z = 4.2, H = 2.96, TOP = 5.4, IN = 1.82, FOOT = 2.5, HEAD = -2.55, DOOR = [2.3, -3.4];
LET[LID] = { name: 'Your Room at Portclare', where: 'the inn at Portclare', short: 'Room at the inn, Portclare', week: 20, most: 12, up: 'Up the stair.',
  has: 'A bed, a window on the harbour, and a chest that keeps whatever you put in it. You can travel here once you have slept here.', shut: 'the door is locked, and your things stay in the chest' };

function build(K) {
  K.pools([[-2.2, 0.9, 0.2, 3.6], [0, 1.9, 2.6, 2.6], [-0.6, 1.8, -2.4, 2.6], [2.4, 4.4, -3, 2.6]], 0.45);
  K.shellOf(() => { K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y1: TOP, damp: 1.3, win: { s: [[-2.1, -0.6, 1.0, 2.2, 'open']], n: [[2.05, 2.65, H + 1, H + 1.9, 'open']], w: [[2.3, 3.3, 1.1, 2.2, 'shut']] }, ink: 0xa39880 }); K.over(-X, IN, -Z, Z, H - 0.2, { gap: 0.75 }); K.over(IN, X, FOOT, Z, H - 0.2); K.over(IN, X, -Z, FOOT, TOP); K.on(IN, 0, 0, Math.PI / 2); K.M.ink(0xa39880, SURF.plaster, 0); K.wall(-FOOT, Z, H - 0.24, TOP, 0, 1, [], 0.12); K.on(0, 0, FOOT, Math.PI); K.wall(-X, -IN, H - 0.24, TOP, 0, 1, [], 0.12); });
  K.on(0, 0, 0).solid(IN - 0.12, IN, H - 0.24, TOP, -Z, FOOT); K.solid(IN, X, H - 0.24, TOP, FOOT, FOOT + 0.12); K.solid(-X, IN, H - 0.24, H, -Z, Z); K.solid(IN, X, H - 0.24, H, FOOT, Z);
  K.deckBoards(-X, X, -Z, Z, 0, 'z'); K.side('s', Z).way(-1.1, 2.15, 0.55, P.red);
  /* the stair, the landing, the door of the room to rent */
  K.on(0, 0, 0).flight(IN + 0.03, X - 0.02, FOOT, HEAD, 0, H, 14, { ink: P.grey3, riser: P.grey2, string: P.grey2 }); K.deckBoards(IN, X, -Z, HEAD, H, 'x', 0.22); K.over(IN, X, -Z, HEAD, H - 0.05); K.on(0, 0, 0).tread(IN, X, -Z, HEAD, H, 0.22); K.on(IN + 0.01, 0, 0, Math.PI / 2).way(-DOOR[1], 2.05, 0.45, P.green, H); K.on(0, 0, 0); K.ink(P.grey2, SURF.wood, 0.05); K.b(IN - 0.05, IN + 0.05, 0, H - 0.2, -0.05, 0.05); K.b(IN - 0.05, IN + 0.05, 0, H - 0.2, FOOT - 0.05, FOOT + 0.05); K.planks(IN, IN + 0.02, 0, 0.01, 0); K.rail([IN - 0.02, 0, FOOT - 0.1], [IN - 0.02, 0, 1.0], { gap: 0.4, ink: P.grey3, cap: P.grey2, ends: 3 });
  const y = hearth(K, 'w', -X, 0.1, { hw: 1.05, top: H - 0.2, r: 0.7 }); K.candle(-0.4, y, 0.12, 0.14); K.jug(0.0, y, 0.14, P.blue); K.mug(0.6, y, 0.14); K.on(-1.5, 0, -1.1, -0.86).chair(0, 0, 0, { arms: true, ink: P.red });
  /* the bar, its casks, the board the room's paper is on */
  K.on(0, 0, 0); counter(K, -1.7, 0.7, -2.4, 0.55, 1.02); for (const [x, k] of [[-1.3, 0], [-0.9, 0], [0.3, 1]]) k ? K.jug(x, 1.02, -2.4, W.clay) : K.mug(x, 1.02, -2.3); K.candle(-0.2, 1.02, -2.5, 0.16); K.side('n', -Z); K.ink(P.grey2, SURF.wood, 0.06); for (const h of [0.45, 1.2]) { K.b(-2.7, 1.3, h - 0.1, h, 0.05, 0.12); K.b(-2.7, 1.3, h - 0.1, h, 0.55, 0.62); } for (const x of [-2.7, -1.35, 0, 1.25]) K.b(x - 0.05, x + 0.05, 0, 1.9, 0.05, 0.62); K.cask(-2.0, 0.78, 0.36, 0.32, 0.3); K.cask(-0.65, 0.78, 0.36, 0.32, 0.3); K.solid(-2.75, 1.3, 0, 1.9, 0, 0.65); K.shelves(-2.6, 1.2, 0, 0.22, [2.15], 0.33, (x, yy, z, i) => { if (i % 3 === 0) K.bottle(x, yy, z); else if (i % 5 === 1) K.mug(x, yy, z); });
  K.on(1.35, 0, -Z); K.ink(P.grey3, SURF.wood, 0.05); K.b(-0.02, 0.44, 1.2, 1.85, 0, 0.04); K.M.ink(W.cream, SURF.plain, 0.02); K.b(0.08, 0.34, 1.35, 1.72, 0.04, 0.046); K.M.ink(0x5a4c3a, SURF.plain, 0); for (let i = 0; i < 5; i++) K.b(0.12, 0.29 - (i % 2) * 0.04, 1.64 - i * 0.05, 1.65 - i * 0.05, 0.046, 0.048);
  K.side('e', X); K.pale(-3.4, 1.7, 0.36, 0.26); K.side('w', -X); K.pale(2.4, 1.75, 0.3, 0.38); K.on(0, 0, 0);
  /* tables */
  K.on(-1.5, 0, 2.9).table(0, 0, 0.7, 0.4, 0.76); K.stool(-0.45, -0.7, 0.45); K.stool(0.4, 0.68, 0.45); K.candle(0.1, 0.76, 0, 0.1); K.mug(-0.3, 0.76, -0.1); K.plate(0.35, 0.76, 0.12, 1); K.on(0.55, 0, 0.6, 0.2).table(0, 0, 0.6, 0.38, 0.76); K.stool(0, 0.7, 0.45); K.on(0, 0, 0).net([-2.85, 2.3, 1.6], [-2.85, 2.3, 3.8], 0.5); K.on(1.2, 0, 3.6).barrel(1.3, 0.1, 0.3, 0.85); K.on(0, 0, 0);
  K.lamp(-0.3, 2.15, 1.7, 0.25, 7); K.lamp(-0.5, 2.15, -1.6, 0.25, 7); K.lamp(2.35, H + 1.9, -2.2, 0.2, 6);
  return { spots: [K.spot('room-board', 1.4, -3.35, 0, { r: 1.2, trade: { only: true }, label: '', when() { this.label = paid(LID) ? 'Your room upstairs: ' + daysLine(LID) : lapsed(LID) ? 'Your room upstairs: the rent has run out' : 'Rent a room'; return true; }, act: () => G.Panels.open('rent', { id: LID }) })] };
}
export const INN = room(-Math.PI / 2, {
  id: ID, name: 'The Inn at Portclare', within: 'Within the inn at Portclare', seed: 37306, door: { x: 418.7, z: 680.6, y: 2.67, yaw: -0.8 + Math.PI }, stand: [1.1, 3.5, 0, 0], leave: { x: 1.1, z: 3.6, r: 1.3 }, sun: true, air: 0.5, step: 'step_wood', plan: [[-X, -Z, X, Z]], build,
  roof: () => TOP - 0.2, keep: [{ id: 'bar', x: -0.6, z: -3.1, yaw: Math.PI, does: 'stand' }, { id: 'fire', x: -1.5, z: -1.1, yaw: Math.PI * 0.85 + Math.PI, does: 'sit' }, { id: 'table', x: -1.95, z: 2.2, yaw: Math.PI, does: 'sit' }],
  jumps: () => ({ 'coast-port-inn': { name: 'Portclare: the inn', what: 'inside the inn at the old harbour, in the evening, with 200 gold. The paper on the back wall rents you the room upstairs by the week: twenty gold, the cheapest there is. Its door is at the top of the stair on the right', hour: 18.6, zone: ID, say: 'Read the paper on the back wall, then go up the stair.', at: inside(INN, 1.1, 2.6, 0.1), y: 0, setup() { earn(200, true); } } }),
});

/* ---- the room to rent: from the stair's wall to the far side of the house, under the roof */
const RX = [-2.9, 1.65], EAVE = 2.45, RIDGE = 4.6, BED = { x: -2.25, z: -2.95, top: 0.58 }, CH = [-1.0, -3.8], st = { lid: null, open: 0, want: 0, asked: false };
const slope = (x) => EAVE + (RIDGE - EAVE) * (1 - Math.min(1, Math.abs(x) / X));
function buildRoom(K, g, zone) {
  K.pools([[-1, 1.8, 0.4, 3.4], [-1, 1.7, 3.6, 3], [-2.2, 1.4, -3, 2.2]], 0.5);
  K.shellOf(() => { K.walls({ x0: RX[0], x1: RX[1], z0: -Z, z1: Z, y1: EAVE, damp: 0, win: { s: [[-1.7, -0.3, 0.9, 2.15, 'open']], n: [[-0.4, 0.5, 1.0, 2.0, 'shut']] } }); K.on(0, 0, 0); K.M.ink(P.lime, SURF.plaster, 0); for (const f of [1, -1]) { K.Q([RX[0], EAVE, -f * Z], [RX[1], EAVE, -f * Z], [RX[1], slope(RX[1]), -f * Z], [0, RIDGE, -f * Z], [0, 0, f]); K.T([RX[0], EAVE, -f * Z], [RX[1], EAVE, -f * Z], [0, RIDGE, -f * Z], [0, 0, f]); } K.sheet([RX[1], EAVE - 0.01, -Z], [0, 0, 2 * Z], [0, slope(RX[1]) - EAVE, 0], [-1, 0, 0]); K.rafters(X, -Z, Z, EAVE, RIDGE, { gap: 1.2, sky: 1, seed: 1 }); });
  K.deckBoards(RX[0], RX[1], -Z, Z, 0, 'z'); K.side('e', RX[1]).way(-3.4, 2.0, 0.45, P.green); hearth(K, 'w', RX[0], -0.9, { hw: 0.75, top: EAVE, r: 0.45 });
  cot(K, BED.x, BED.z, 0, 0, P.blue); K.on(-1.4, 0, 3.0).table(0, 0, 0.6, 0.4, 0.76); K.candle(0.2, 0.76, 0.1, 0.15); K.M.ink(W.cream, SURF.plain, 0.02).box(-0.2, 0.765, 0, 0.12, 0.004, 0.16, 0.2); K.jug(0.42, 0.76, -0.15, P.blue); K.on(-1.4, 0, 2.2).chair(0, 0, 0, { ink: P.green }); K.on(0, 0, 0).rug(-0.9, 0.6, 0.85, 0.6, 0x5a4440, 0x8a7a5a); K.on(1.25, 0, 3.7).bucket(0, 0, 0, 0.17, 0.3, true); K.side('e', RX[1]); K.pegs(0.2, 1.8, 1.7, 0.4, (i, x, y) => { if (i === 1) { K.M.ink(P.tan, SURF.cloth, 0.05); K.b(x - 0.16, x + 0.16, y - 1.0, y - 0.03, 0.06, 0.15); } }); K.lamp(-0.7, 2.3, 0.4, RIDGE - 3.1, 7);
  { const [x, z] = CH, [body, top] = buildChest('plain'), root = new THREE.Group(), q = K.pt(x, z); root.name = RID + ':chest'; root.position.set(q[0], 0, q[1]); root.rotation.y = Math.PI + K.turn; st.lid = top; top.position.set(...HINGE); root.add(body, top); g.add(root); K.on(x, 0, z).top(-0.52, 0.52, 0.58, -0.32, 0.32); }
  const rent = () => G.Panels.open('rent', { id: LID });
  return { spots: [
    K.spot('room-chest', CH[0], CH[1] + 0.85, 0, { r: 1.25, label: 'Open your chest', act: (q, play) => { if (st.asked) return; st.asked = true; st.want = 1; say('chest', G.player.pos); play.after(0.45, () => { st.asked = false; if (G.zone === RID && !G.player.dead) G.Panels.open('store', { id: LID }); else st.want = 0; }); } }),
    K.spot('room-bill', -1.4, 2.2, 0, { r: 1.1, trade: { only: true }, label: 'The rent', when() { this.label = 'The rent: ' + (paid(LID) ? daysLine(LID) : 'it has run out'); return true; }, act: rent }),
    K.spot('room-unpaid', BED.x + 1.05, BED.z + 0.2, 0, { r: 1.3, when: () => !paid(LID), label: 'Pay the rent to sleep here', act: rent }),
  ] };
}
G.on('panel', (name) => { if (name !== 'store') st.want = 0; });
const at = { x: 1.1, z: -3.4 };
export const RENT = room(-Math.PI / 2, {
  id: RID, name: 'Your Room at Portclare', within: 'Within the inn at Portclare, in the room you rent', seed: 37307, door: { ...INN.door }, stand: [at.x, at.z, Math.PI / 2, 0], sun: true, air: 0.6, step: 'step_wood', plan: [[RX[0], -Z, RX[1], Z]], build: buildRoom, roof: (x) => slope(x) - 0.1,
  tick(p, dt) { const o = st.open; st.open += (st.want - st.open) * (1 - Math.exp(-9 * Math.max(dt, 0))); if (st.lid && o !== st.open) st.lid.rotation.x = 1.75 * st.open; },
  doors() {
    const s = this.stand, d = INN.pt(...DOOR);
    return [
      { id: RID + ':in', zone: ID, x: d[0], z: d[1], y: H, r: 1.2, door: true, label: '', when() { this.label = paid(LID) ? 'Go in to your room (' + daysLine(LID) + ')' : lapsed(LID) ? 'Locked. The rent has run out' : 'Locked. This room is to rent'; return true; }, act: (q, play) => { if (paid(LID)) play.enterZone(RID, { x: s[0], z: s[1], yaw: s[2], y: 0, name: 'Your Room at Portclare' }); else { say('deny'); G.Panels.open('rent', { id: LID }); } } },
      { id: RID + ':out', zone: RID, x: s[0], z: s[1], y: 0, r: 1.2, door: true, label: 'Go out to the stair', act: (q, play) => play.enterZone(ID, { x: d[0], z: d[1], yaw: Math.PI + INN.turn, y: H, name: INN.name }) },
    ];
  },
  jumps: () => ({ 'coast-room': { name: 'Portclare: a room of your own', what: 'the room you rent over the inn at the old harbour, in the morning, paid for two weeks, with a few things in its chest', hour: 8.6, zone: RID, say: 'Your room at Portclare. The chest and the bed are yours.', at: inside(RENT, -0.4, -1.9, 0.3), y: 0, setup() { earn(200, true); payRent(LID, 2); foundRest(LID); for (const [k, n] of [['iron_mace', 1], ['bread', 4], ['wolf_pelt', 3]]) { give(k, n, true); stow(LID, k, n); } } } }),
});
export const BEDROW = { id: LID, region: 'coast', zone: RID, door: true, name: LET[LID].name, cost: 0, lapsed: () => { if (paid(LID)) return null; const q = INN.pt(0.3, 1.8); return { zone: ID, x: q[0], y: 0, z: q[1], yaw: INN.turn }; },
  room: () => { const b = RENT.pt(BED.x, BED.z), h = RENT.pt(0, -1), s = RENT.pt(BED.x + 1.0, BED.z + 0.3); return lying(b, h, BED.top, [s[0], s[1], 0]); } };
void Mesher;
