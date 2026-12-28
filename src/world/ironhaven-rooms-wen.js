/* global THREE */
/* Ironhaven: Wen's, in Low Town, and the room at the top of it (Session 3830; docs/story/the-sitters.md; every word she says is in
   game/sitters-words.js). The row is `ironhaven-rooms.js`'s. The house is the kit's on the south side of the upper street (`lowtown:9:0l:4`), four storeys,
   no shop under it. She has the top of it: a kitchen two flights up, a stair in the open against its west wall, and the room her mother has never seen,
   whose window looks over the city's wall to the lake. The kitchen's looks there too, and must: it is what the boy points at.
   The room's own metres: x east, z south, the kitchen's floor at 0.

   What it is goes by the world's flag `orla`. Nothing yet: the top room is swept, its bed made, its door open; the boy has his egg at the table's end.
   'soup': its door is shut, and from the next visit there is a man who goes up to it with a candle. 'told': Orla has her back to the window and the boy
   on her knee, and upstairs the bed has been turned round. A visit is a coming in at the door: what is said on the next one is not said on this.
   The view is drawn (`view`): the city is not there while one is in a room of it. Every number is a first guess */
import { G, say } from '../game/ctx.js';
import { stage, setStage, Talk } from '../game/quests.js';
import { S, setFlag } from '../game/state.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { home, seaway, soup } from '../game/sitters-errands.js';
import { WEN } from '../game/sitters-words.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { Mesher, SURF } from './kit.js';
import { Joiner, W } from './ironhaven-rooms-joinery.js';

const ID = 'iron-wen', Q = 'one_more_winter', PI = Math.PI, TAU = PI * 2;
/* x and z are half its size; `up` the top room's floor, `top` its ceiling; the stair runs south against the west wall, `sw` its side to the kitchen */
export const WENS = { x: 3.9, z: 3.5, h: 2.85, up: 3.08, top: 5.7, sw: -2.65, foot: -2.25, head: 1.7, well: -1.7 };
const R = WENS, X = R.x, Z = R.z, STREET = { x: -73.26, z: -191.75, y: 231.25 };
const TABLE = { x: 0.9, z: 1.45, hx: 1.05, hz: 0.48 }, WIN = [0.0, 1.9, 0.92, 2.25], WIN2 = [0.2, 2.1, R.up + 0.85, R.up + 2.05];
const T = { later: false, leaf: 1, shut: null, asked: false, lodger: null, went: 0 };

/* ---- the talk */
export const Wen = sitter('wen', { words: WEN, when: {
  'The first time, before you have said it woke or eaten the soup': () => true,
  'She has asked you, and Orla has not come': () => !!sat('wen:asked') && !soup() && !home(),
  'You said nothing to Orla': () => soup(),
  'You said nothing to Orla: later visits': () => soup() && T.later,
  'You told Orla': () => home(),
  'You told Orla: later visits': () => home() && T.later,
  'she asked you to bring her': () => !!sat('wen:asked'), 'she never asked you': () => !sat('wen:asked'),
  'you asked Orla': () => !!sat('orla:asked'), 'you have not': () => !sat('orla:asked'), 'you have met Orla': () => !!sat('orla:met'),
  'you have met her': () => !!sat('wen:met'), 'you have never met her': () => !sat('wen:met'),
}, does: {
  first: () => sit('wen:met'),
  go: () => { sit('wen:asked'); if (!stage(Q) && seaway()) setStage(Q, 10); },
  gone: () => { sit('wen:over'); if (stage(Q) === 40) setStage(Q, 100); },
  lodger: () => { if (!T.went) T.went = G.t; },
  boots: () => { sit('wen:over'); if (stage(Q) === 40) setStage(Q, 100); },
} });
LINE_MOOD.wen = { '*': 'calm', first: 'wary', mother: 'sad', know: 'noticing', been: 'sad', ask: 'sad', wont: 'sad', go: 'noticing', back: 'noticing', said: 'sad', notyet: 'sad', gone: 'noticing', whose: 'sad', let: 'sad', well: 'sad', lodger: 'calm', boots: 'noticing', told: 'sad', how: 'pleased', glad: 'noticing', orla: 'calm', table: 'pleased', orla2: 'calm' };

/* ---- Wen is thirty-eight, floured to the elbow; the boy five; Orla in her daughter's shawl and no coat; the lodger neat, and nobody */
LOOKS.wen = { fair: 0.5, woman: true, skin: 0xc4977a, hair: 0x6b4a33, hairStyle: 'bun', tunic: 0x7a4f3e, dress: 0x7a4f3e, sleeve: 0xc2b79c, trousers: 0x2f2a24, boots: 0x33241a, leather: 0x4a3626, trim: 0x553628, skirt: 'long', apron: 0xd6ccb2, bulk: 0.95, shoulders: 0.92 };
LOOKS.wen_boy = { fair: 0.6, skin: 0xd3a888, hair: 0x7a5538, hairStyle: 'short', tunic: 0x9a7a3e, sleeve: 0xc8bea4, trousers: 0x5a4c3a, boots: 0x8a7a62, leather: 0x4a3a2a, trim: 0x7a5e30, headScale: 1.34, child: 6, kid: 1, bulk: 0.9, skirt: 'tunic' }; SCALE.wen_boy = 0.55;
LOOKS.orla_home = { fair: 0.5, woman: true, skin: 0xb98b6c, hair: 0xb9b4a8, hairStyle: 'bun', tunic: 0x6c6a5a, dress: 0x6c6a5a, sleeve: 0x8f8a74, trousers: 0x2f2a24, boots: 0x3a2c20, leather: 0x4a3a2a, trim: 0x55523f, skirt: 'long', bulk: 0.9, shoulders: 0.94 }; SCALE.orla_home = 0.97;
LOOKS.wen_lodger = { fair: 0.35, skin: 0xb78a6c, hair: 0x2e2620, hairStyle: 'short', tunic: 0x3c3e44, armour: 0x3c3e44, coat: 0x34363c, sleeve: 0x3c3e44, trousers: 0x2c2b2a, boots: 0x201a16, leather: 0x2c241c, trim: 0x55565a, skirt: 'tunic', bulk: 0.9, shoulders: 0.92 };
const at = (x, z, yaw, o) => ({ x, z, yaw, ...o }), CHAIR = { x: TABLE.x, z: 2.3 }, KID = { x: 2.28, z: 1.45 };
const CUT = at(0.2, 0.62, PI, { does: 'crust', turns: false }), TOLD = at(0.2, 0.62, PI, { does: 'talk' }), POT = at(2.72, -0.75, -PI / 2, { does: 'stir', turns: false }), SEW = at(-0.85, -1.9, -0.6, { seat: 0.45, rest: 'chair', does: 'mend' });
const EGG = at(KID.x, KID.z, PI / 2, { seat: 0.52, rest: 'stool', does: 'eat', tall: 0.78, y: 0 }), KNEE = at(CHAIR.x + 0.14, CHAIR.z - 0.28, PI / 2, { seat: 0.62, rest: 'stool', y: 0, turns: false }), OVER = { ...KNEE, yaw: PI * 1.04, does: 'over' };
const LAP = at(CHAIR.x, CHAIR.z, 0, { seat: 0.46, rest: 'chair', does: 'hug', away: true, y: 0 }), FOLD = at(0.35, 2.34, 0, { does: 'fold', away: true, turns: false, y: 0 }), FOLD2 = at(1.35, 2.34, 0, { does: 'fold', away: true, turns: false, y: 0 });
const DOWN = at(-2.15, -2.75, PI, { does: 'taper' }), UP = at(-3.27, 2.35, PI, { y: R.up, does: 'taper', by: [[-3.27, -2.5]] });
const here = () => G.zone === ID, late = () => home() && T.later;
function people() {
  if (T.wen) return; const who = (id, o) => sitting(id, { zone: ID, x: 0, z: 0, ...o });
  /* she cuts bread by day, and is at the fire about the meals; of a night she sews */
  T.wen = who('wen', { ...CUT, name: 'Wen', where: () => { const h = G.sky.hour; if (Talk.id === 'wen' && (T.at || CUT) === CUT && Talk.nid !== 'first') return TOLD; if (Talk.id === 'wen') return T.at || CUT; return (T.at = home() ? ((h > 11 && h < 13) || (h > 17 && h < 19) ? POT : h > 20 || h < 5 ? SEW : CUT) : h > 20.5 || h < 5 ? SEW : (h > 16.8 && h < 18.5) ? POT : CUT); }, shown: here, round: [[2.28, 1.45, 0.4]] });
  T.boy = who('wen_boy', { ...EGG, name: 'Wen’s boy', where: () => (late() ? FOLD2 : home() ? (Talk.id === 'wen' && Talk.nid === 'orla' ? OVER : KNEE) : EGG), shown: () => here() && (G.sky.hour > 6 && G.sky.hour < 21), scaled: true });
  T.orla = who('orla_home', { ...LAP, name: 'Orla', where: () => (late() ? FOLD : LAP), shown: () => here() && home() && G.sky.hour > 5.5 && G.sky.hour < 22.5 });
  T.lodger = who('wen_lodger', { ...DOWN, name: 'The lodger', where: () => (T.went ? UP : DOWN), shown: () => here() && soup() && T.later && T.leaf > 0.02 });
  for (const f of [T.boy, T.orla, T.lodger]) { const was = f.sits; f.sits = (dt, d) => { was(dt, d); f.mute = true; }; }   /* they are seen, and speak to nobody but each other */
}
const visit = () => { T.later = !!sat('wen:over'); T.went = 0; T.leaf = soup() && !T.later ? 0 : 1; for (const f of [T.wen, T.boy, T.orla, T.lodger]) if (f) f.settle(); leaf(); };

/* ---- the room */
function* build(g, zone) {
  const K = new Joiner(zone, 3831), { M } = K; T.zone = zone;
  K.lit([{ x: 3.1, y: 0.9, z: -0.75, r: 2.6 }, { x: 0.95, y: 1.7, z: 2.9, r: 2.4 }, { x: -1.0, y: 1.8, z: -1.6, r: 2.0 }, { x: 1.1, y: R.up + 1.4, z: 2.7, r: 2.4 }, { x: -3.2, y: 3.6, z: -0.6, r: 1.8 }], 0.4);
  const lime = (v = 0) => K.ink([0xb5a98e, 0xa9a493][v], SURF.plaster, 0), th = 0.42;
  /* the shell: two rooms and the stair's well */
  K.M.ink(0x2a211a, SURF.plain, 0); K.sheet([-X, -0.012, -Z], [2 * X, 0, 0], [0, 0, 2 * Z], [0, 1, 0], 3); K.boards(-X, X, -Z, Z, 0, 0.3, 'x');
  lime(); K.wall(-X, X, 0, R.top, -Z, 1, [], th); lime(); K.wall(-X, X, 0, R.top, Z, -1, [WIN, WIN2], th); for (const e of [-1, 1]) K.sub(e * X, 0, 0, -e * PI / 2, () => { lime(); K.wall(-Z, Z, 0, R.top, 0, 1, [], th); });
  for (const e of [-1, 1]) { K.solid(-X - 1, X + 1, -1, 7, e * (Z - 0.04), e * (Z + 1)); K.solid(e * (X - 0.04), e * (X + 1), -1, 7, -Z - 1, Z + 1); }
  K.ink(0x6a604e, SURF.wood, 0.05); for (const e of [-1, 1]) K.b(-X, X, 0, 0.13, e * Z, e * (Z - 0.03)); K.b(X - 0.03, X, 0, 0.13, -Z, Z);
  /* the floor between, and what holds it; the well is open from the stair to the roof as far as the top step */
  const slab = (x0, x1, z0, z1) => { K.ink(W.board2, SURF.wood, 0.05); K.sheet([x0, R.h, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 1.4); K.boards(x0, x1, z0, z1, R.up, 0.28, 'z'); K.top(x0, x1, R.up, z0, z1, R.h); };
  slab(R.well, X, -Z, Z); slab(-X, R.well, R.head, Z); K.ink(W.oak, SURF.wood, 0.06); for (const z of [-2.5, -1.05, 0.4, 1.85]) K.b(R.well, X, R.h - 0.17, R.h, z - 0.09, z + 0.09); K.b(R.well - 0.1, R.well + 0.08, R.h - 0.2, R.up + 0.02, -Z, R.head); K.b(-X, R.well, R.h - 0.2, R.up + 0.01, R.head - 0.02, R.head + 0.12);
  K.ink(W.board3, SURF.wood, 0.05); K.sheet([-X, R.top, -Z], [2 * X, 0, 0], [0, 0, 2 * Z], [0, -1, 0], 1.6); K.ink(W.oak, SURF.wood, 0.06); for (const z of [-2.4, -0.4, 1.6]) K.b(-X, X, R.top - 0.16, R.top, z - 0.08, z + 0.08);
  K.solid(-X, X, R.top, R.top + 1, -Z, Z);
  stair(K); partition(K, lime);
  /* a window: two lights with one bar across, no glass drawn, and a sill */
  for (const [a, b, c, d] of [WIN, WIN2]) { K.ink(W.oak3, SURF.wood, 0.05); const z = Z + 0.26; for (const x of [a + 0.03, (a + b) / 2, b - 0.03]) K.b(x - 0.03, x + 0.03, c, d, z - 0.03, z + 0.03); for (const y of [c + 0.03, c + (d - c) * 0.66, d - 0.03]) K.b(a, b, y - 0.03, y + 0.03, z - 0.03, z + 0.03); K.ink(W.oak2, SURF.wood, 0.05); K.b(a - 0.1, b + 0.1, c - 0.05, c, Z - 0.12, Z + th - 0.02); K.solid(a, b, c, d, z - 0.05, z + 0.2); }
  kitchen(K, zone); above(K); yield;
  const out = K.done(g, ID); T.view = view(g); T.shut = door(g); T.beds = [bed(g, false), bed(g, true)]; yield; people(); yield;
  T.gate = null; visit(); return out;
}
function stair(K) {
  const n = 14, run = (R.head - R.foot) / n, x0 = -X, x1 = R.sw; for (let i = 0; i < n; i++) { const y = R.up * (i + 1) / n, a = R.foot + run * i; K.ink(i % 2 ? W.oak3 : W.board2, SURF.wood, 0.05); K.b(x0, x1, y - 0.045, y, a - 0.03, a + run); K.ink(W.board3, SURF.wood, 0.04); K.b(x0, x1, y - R.up / n, y - 0.045, a, a + 0.02); K.zone.floor((x0 + x1) / 2, a + run / 2, (x1 - x0) / 2, run / 2 + 0.01, 0, y); }
  /* boarded in under the string, a rail over it */
  const S0 = [R.sw, 0.1, R.foot], S1 = [R.sw, R.up + 0.02, R.head]; K.ink(W.oak, SURF.wood, 0.05); K.beam(S0, S1, 0.05, 0.3); K.ink(W.board, SURF.wood, 0.08); const m = 16; for (let i = 0; i < m; i++) { const a = R.foot + (R.head - R.foot) * i / m, b = R.foot + (R.head - R.foot) * (i + 1) / m, h = R.up * i / m; if (h > 0.1) K.b(R.sw - 0.02, R.sw + 0.015, 0, h, a + 0.004, b - 0.004); }
  for (let i = 0; i <= 5; i++) { const t = i / 5, z = R.foot + (R.head - R.foot) * t, y = R.up * t; K.ink(W.oak3, SURF.wood, 0.05); K.b(R.sw - 0.025, R.sw + 0.025, y, y + 0.98, z - 0.025, z + 0.025); } K.ink(W.oak, SURF.wood, 0.05); K.beam([R.sw, 0.95, R.foot], [R.sw, R.up + 0.95, R.head], 0.06, 0.05);
  for (let i = 0; i < 8; i++) { const a = R.foot + (R.head - R.foot) * i / 8, b = R.foot + (R.head - R.foot) * (i + 1) / 8; K.solid(R.sw - 0.04, R.sw + 0.04, i < 3 ? -0.1 : 0, R.up * (i + 1) / 8 + 0.95, a, b); }
}
/* the wall between the top room and the well, and the one across the stair's head with the door in it, which looks down the stair */
const LEAF = { x0: -3.72, x1: -2.84, h: 1.95 };
function partition(K, lime) {
  K.sub(0, 0, 0, 0, () => { lime(1); for (const s of [1, -1]) K.sheet([R.well + s * 0.05, R.up, -Z], [0, 0, R.head + Z + 0.05], [0, R.top - R.up, 0], [s, 0, 0], 1.1); K.solid(R.well - 0.06, R.well + 0.06, R.up - 0.1, R.top, -Z, R.head + 0.06);
    const y0 = R.up, y1 = R.top, z = R.head + 0.06; for (const s of [1, -1]) { const zz = z + s * 0.05; for (const [a, b, c, d] of [[-X, LEAF.x0, y0, y1], [LEAF.x1, R.well + 0.05, y0, y1], [LEAF.x0, LEAF.x1, y0 + LEAF.h, y1]]) K.sheet([a, c, zz], [b - a, 0, 0], [0, d - c, 0], [0, 0, s], 1.1); }
    K.ink(W.oak, SURF.wood, 0.05); for (const x of [LEAF.x0 - 0.04, LEAF.x1 + 0.04]) K.b(x - 0.05, x + 0.05, y0, y0 + LEAF.h + 0.09, z - 0.08, z + 0.08); K.b(LEAF.x0 - 0.09, LEAF.x1 + 0.09, y0 + LEAF.h, y0 + LEAF.h + 0.1, z - 0.08, z + 0.08);
    K.solid(-X, LEAF.x0, y0, y1, z - 0.06, z + 0.06); K.solid(LEAF.x1, R.well, y0, y1, z - 0.06, z + 0.06); K.solid(LEAF.x0, LEAF.x1, y0 + LEAF.h, y1, z - 0.06, z + 0.06); });
}
function kitchen(K, zone) {
  const { M } = K;
  /* the way in */
  K.sub(STAND[0], 0, -Z, 0, () => K.door(0, 0, 0, 0.5, 2.05)); K.rug(STAND[0], -Z + 0.65, 0.5, 0.32, 0x6b5a48, 0x8a6a4a);
  /* the fire, in the east wall, a pot on its crane */
  K.sub(X, 0, -0.75, -PI / 2, () => { const y = K.chimney(0, 0.95, 0.5, R.h, 0.55, 1.15, 0.6, { shelf: 0.2 }); K.jug(-0.55, y, 0.58, 0x6a7a80); K.plate(-0.2, y, 0.58); K.plate(0.08, y, 0.58); K.mug(0.4, y, 0.6); K.candle(0.66, y, 0.6); M.ink(0x1c1b1c, SURF.plain, 0.03).drum(0, 0.52, 0.4, 0.13, 0.2, 0.08, 12, false).drum(0, 0.6, 0.4, 0.2, 0.2, 0.16, 12, false).drum(0, 0.755, 0.4, 0.215, 0.215, 0.02, 12); K.beam([0, 0.77, 0.4], [0, 1.1, 0.4], 0.016, 0.016); });
  /* the table before the window. Bread, a board, a knife, an egg in a cup at the end of it */
  K.table(TABLE.x, TABLE.z, TABLE.hx, TABLE.hz); const y = 0.78; K.sub(-0.6, 0, 0, 0, () => { M.ink(W.board3, SURF.wood, 0.04); K.b(0.55, 1.05, y, y + 0.025, 1.06, 1.38);
  M.ink(0x8a5a2c, SURF.plain, 0.08).drum(1.38, y, 1.2, 0.13, 0.15, 0.08, 12, false).drum(1.38, y + 0.08, 1.2, 0.15, 0.06, 0.07, 12); for (const [x, z] of [[0.7, 1.24], [0.9, 1.2]]) { M.ink(0xdcc795, SURF.plain, 0.03); K.b(x - 0.065, x + 0.065, y + 0.025, y + 0.045, z - 0.055, z + 0.055); } M.ink(0x9a6a34, SURF.plain, 0.05); for (const [a, b] of [[0.62, 1.34], [0.8, 1.32], [1.0, 1.33]]) K.b(a, a + 0.1, y + 0.025, y + 0.04, b, b + 0.014);
  M.ink(0xb9c0c4, SURF.plain, 0.02); K.b(1.0, 1.02, y + 0.026, y + 0.034, 1.08, 1.28); }); K.plate(1.72, y, 1.45, 0); M.ink(0xc9b48a, SURF.plain, 0.03).drum(1.7, y + 0.016, 1.42, 0.022, 0.03, 0.035, 8, false); M.ink(0xe9dcc2, SURF.plain, 0.02).drum(1.7, y + 0.045, 1.42, 0.03, 0.012, 0.05, 9); K.mug(1.55, y, 1.68, 0.8); K.jug(0.1, y, 1.75);
  K.sub(CHAIR.x, 0, CHAIR.z, PI, () => K.chair(0, 0, 0)); K.stool(KID.x, KID.z, 0.52); K.stool(-0.45, 1.5, 0.48);
  /* the dresser on the north wall, and what a kitchen has on it; onions, herbs, a line of small washing over the well */
  K.sub(-0.75, 0, -Z, 0, () => { K.ink(W.oak2, SURF.wood, 0.06); K.b(-0.85, 0.85, 0, 0.86, 0, 0.46); K.ink(W.oak3, SURF.wood, 0.05); K.b(-0.9, 0.9, 0.86, 0.9, 0, 0.5); for (const e of [-1, 1]) K.b(e * 0.85 - 0.025, e * 0.85 + 0.025, 0.9, 2.05, 0, 0.24); for (const h of [1.28, 1.66, 2.03]) K.b(-0.85, 0.85, h, h + 0.03, 0, 0.24); for (const e of [-1, 1]) { K.ink(W.board, SURF.wood, 0.06); K.b(e * 0.42 - 0.38, e * 0.42 + 0.38, 0.1, 0.8, 0.46, 0.475); M.ink(W.iron, SURF.plain, 0).box(e * 0.1, 0.5, 0.49, 0.012, 0.03, 0.012); }
    for (let i = 0; i < 6; i++) K.plate(-0.65 + i * 0.26, 1.31, 0.12); for (let i = 0; i < 5; i++) K.mug(-0.6 + i * 0.28, 1.69, 0.12); K.jug(-0.5, 0.9, 0.25, 0x7a6a4a); K.basket(0.45, 0.9, 0.25, 0.17, 0.12, 0xa06a34); K.solid(-0.9, 0.9, 0, 2.06, 0, 0.5); });
  K.sub(SEW.x, 0, SEW.z, SEW.yaw + PI, () => K.chair(0, 0, 0)); K.basket(-0.3, 0, -1.55, 0.18, 0.18, 0x8a8f94); K.bucket(3.45, 0, 0.75, 0.16, 0.28, true); K.basket(3.4, 0, -2.0, 0.24, 0.26, 0x6a4a30);
  for (const [x, z] of [[0.2, -1.05], [1.0, -1.05], [1.8, 0.4]]) { M.ink(x === 1 ? 0xa8622c : 0x6a7a48, SURF.plain, 0.15); for (let i = 0; i < 6; i++) M.drum(x + (i % 2 ? 0.03 : -0.03), R.h - 0.3 - i * 0.075, z, 0.03, 0.042, 0.06, 7); K.beam([x, R.h - 0.18, z], [x, R.h - 0.75, z], 0.008, 0.008); }
  K.hung([-1.72, 2.5, -2.6], [-1.72, 2.5, -1.7], 0.5, 0xc8bea4, 3); K.hung([-1.72, 2.5, -1.6], [-1.72, 2.5, -1.1], 0.36, 0x9a7a3e, 2); K.lantern(-0.9, 1.95, 0.4, 0.75);
}
/* the room at the top: it is dry, and the chimney is swept */
function above(K) {
  const { M } = K, y = R.up; K.sub(0, y, 0, 0, () => { K.sub(X, 0, -0.75, -PI / 2, () => { const t = K.chimney(0, 0.8, 0.4, R.top - R.up, 0.42, 0.85, 0.5, { shelf: 0.16, fire: false }); K.candle(-0.5, t, 0.46); K.jug(0.45, t, 0.46, 0x6a7a80); M.ink(0x4a3a2c, SURF.wood, 0.1); for (let i = 0; i < 5; i++) K.beam([-0.22 + i * 0.1, 0.12 + (i % 2) * 0.07, 0.12], [-0.18 + i * 0.1, 0.12 + (i % 2) * 0.07, 0.5], 0.06, 0.06); });
  K.rug(0.4, -0.9, 0.8, 0.6, 0x3e5a6a, 0xb7a680); K.sub(2.95, 0, 2.55, 0.5, () => K.chair(0, 0, 0)); K.sub(-1.0, 0, -Z + 0.02, 0, () => { K.ink(W.oak2, SURF.wood, 0.06); K.b(-0.55, 0.55, 0.05, 0.55, 0.02, 0.5); K.ink(W.oak3, SURF.wood, 0.05); K.b(-0.58, 0.58, 0.55, 0.61, 0, 0.53); K.solid(-0.58, 0.58, 0, 0.61, 0, 0.53); });
  K.sub(1.7, 0, -Z, 0, () => { for (let i = 0; i < 4; i++) K.ink(W.oak3, SURF.wood, 0.05).beam([-0.6 + i * 0.4, 1.7, 0.02], [-0.6 + i * 0.4, 1.73, 0.12], 0.025, 0.025); K.ink(W.oak2, SURF.wood, 0.05); K.b(-0.75, 0.75, 1.64, 1.74, 0, 0.025); }); });
}
/* her bed: made for eleven years with its foot to the window, so that one woke to the lake; and turned round */
function bed(g, turned) {
  const M = new Mesher(38311), y = R.up, x = 1.15, z = 1.5, b = (x0, x1, y0, y1, z0, z1) => M.box(x + (x0 + x1) / 2, y + (y0 + y1) / 2, z + (z0 + z1) / 2 * f, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), f = turned ? -1 : 1;
  M.ink(W.oak3, SURF.wood, 0.05); for (const e of [-1, 1]) { b(e * 0.5 - 0.035, e * 0.5 + 0.035, 0, 0.95, -1.03, -0.96); b(e * 0.5 - 0.035, e * 0.5 + 0.035, 0, 0.62, 0.96, 1.03); } b(-0.5, 0.5, 0.24, 0.36, -1, 1); b(-0.5, 0.5, 0.45, 0.9, -1.01, -0.97); b(-0.5, 0.5, 0.4, 0.58, 0.97, 1.01);
  M.ink(0xcfc6ae, SURF.cloth, 0.03); b(-0.46, 0.46, 0.36, 0.48, -0.95, 0.95); b(-0.34, 0.34, 0.48, 0.58, -0.9, -0.56); M.ink(0x4a6478, SURF.cloth, 0.05); b(-0.49, 0.49, 0.37, 0.515, -0.4, 0.94); M.ink(0xd8d0ba, SURF.cloth, 0.03); b(-0.495, 0.495, 0.37, 0.52, -0.5, -0.36);
  M.ink(0x7c7f80, SURF.cloth, 0.04); b(-0.44, 0.44, 0.515, 0.6, 0.6, 0.9); const m = M.mesh('wen:bed'); m.visible = false; g.add(m); if (!turned) T.zone.box(x, z, 0.52, 1.03, 0, y, y + 0.55); return m;
}
/* the leaf at the stair's head: open, it lies back against the top room's west wall */
function door(g) {
  const M = new Mesher(38312), w = LEAF.x1 - LEAF.x0, h = LEAF.h; for (let i = 0; i < 4; i++) { M.ink([W.oak3, W.board2][i % 2], SURF.wood, 0.07); M.box(-(i + 0.5) * w / 4, h / 2, 0, w / 8 - 0.003, h / 2, 0.022); } M.ink(W.iron, SURF.plain, 0.02); for (const y of [0.35, 1.6]) M.box(-w * 0.4, y, 0.03, w * 0.38, 0.025, 0.008).box(-w * 0.4, y, -0.03, w * 0.38, 0.025, 0.008); M.box(-w + 0.09, 1.0, -0.045, 0.02, 0.05, 0.025).box(-w + 0.09, 1.0, 0.045, 0.02, 0.05, 0.025);
  const m = M.mesh('wen:leaf'); m.matrixAutoUpdate = true; m.position.set(LEAF.x1, R.up + 0.01, R.head + 0.08); g.add(m); return m;
}
function leaf() {
  if (!T.shut) return; T.shut.rotation.y = T.leaf * 1.75; const shut = T.leaf < 0.5;
  if (shut && !T.gate) T.gate = T.zone.box((LEAF.x0 + LEAF.x1) / 2, R.head + 0.08, (LEAF.x1 - LEAF.x0) / 2, 0.05, 0, R.up, R.up + LEAF.h); if (!shut && T.gate) { T.zone.remove(T.gate); T.gate = null; }
}
/* what is out of both windows: slates going down the hill, the wall and its teeth, and the lake, wide and flat, to a far shore. It has its own light, by
   the hour, because nothing in the room lights it */
const SKY = [[0, 0x0a0f1c, 0x141b2c], [5, 0x141b30, 0x3a3a4c], [6.8, 0x4a6488, 0xd8a47c], [9, 0x5f8cb8, 0xc4d3da], [16, 0x5f8cb8, 0xc8d2d2], [19, 0x465f8c, 0xe0a070], [20.6, 0x1c2440, 0x5a4a58], [22, 0x0a0f1c, 0x141b2c], [24, 0x0a0f1c, 0x141b2c]];
function view(g) {
  const P = [], C = [], K = [], tri = (a, b, c, col, k) => { for (const q of [a, b, c]) { P.push(...q); C.push(...col); K.push(k); } }, quad = (a, b, c, d, col, k) => { tri(a, b, c, col, k); tri(a, c, d, col, k); }, hex = (h, f = 1) => { const c = new THREE.Color(h); return [c.r * f, c.g * f, c.b * f]; };
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* roofs, nearest the lowest, each a ridge along x with its gable's shadow, and a stack */
  for (let k = 0; k < 5; k++) for (let i = -9; i <= 9; i++) { const z = 17 + k * 13, x = i * 8.6 + r() * 3, y = -7.5 - k * 1.1 - r() * 2.2, w = 4 + r() * 1.4, d = 4.6, c = hex([0x4a5560, 0x424d5a, 0x535a60, 0x4c5a68][(r() * 4) | 0]); quad([x - w, y, z], [x + w, y, z], [x + w, y - 5, z - d], [x - w, y - 5, z - d], c, 1); quad([x - w, y, z], [x + w, y, z], [x + w, y - 5, z + d], [x - w, y - 5, z + d], c.map((v) => v * 0.8), 1); tri([x - w, y, z], [x - w, y - 5, z - d], [x - w, y - 5, z + d], hex(0x7c776c), 1); tri([x + w, y, z], [x + w, y - 5, z - d], [x + w, y - 5, z + d], hex(0x7c776c), 1); const u = x + (r() - 0.5) * w; quad([u - 0.6, y - 1.5, z - 0.5], [u + 0.6, y - 1.5, z - 0.5], [u + 0.6, y + 1.4, z - 0.5], [u - 0.6, y + 1.4, z - 0.5], hex(0x6e685e), 1); }
  /* the wall, one tower standing up out of it */
  const wall = hex(0x8a857a), dark = hex(0x6c685f); quad([-160, -30, 92], [160, -30, 92], [160, -9.6, 92], [-160, -9.6, 92], wall, 1); for (let x = -160; x < 160; x += 3.2) quad([x, -9.6, 92], [x + 1.9, -9.6, 92], [x + 1.9, -8.3, 92], [x, -8.3, 92], wall, 1); for (const x of [-41, 58]) { quad([x - 5, -30, 90], [x + 5, -30, 90], [x + 5, -4.4, 90], [x - 5, -4.4, 90], dark, 1); for (let k = -5; k < 5; k += 2.2) quad([x + k, -4.4, 90], [x + k + 1.3, -4.4, 90], [x + k + 1.3, -3, 90], [x + k, -3, 90], dark, 1); }
  /* the lake: bands of it, paler as it goes; then the far shore in two lines of hills, and the sky */
  const L = -24, Zs = [95, 150, 230, 340, 480, 660]; for (let i = 0; i < Zs.length - 1; i++) { const c = hex(0x3f6478).map((v, j) => v + (hex(0x9db6bd)[j] - v) * (i / 5)); quad([-900, L, Zs[i]], [900, L, Zs[i]], [900, L, Zs[i + 1]], [-900, L, Zs[i + 1]], c, 2); } for (let i = 0; i < 70; i++) { const z = 130 + r() * r() * 480, x = (r() - 0.5) * 2 * z, w = 5 + r() * 22; quad([x - w, L + 0.05, z], [x + w, L + 0.05, z], [x + w, L + 0.05, z + 1.2 + z * 0.006], [x - w, L + 0.05, z + 1.2 + z * 0.006], hex(0xb9ced2), 2); }
  for (const [z, h, c] of [[664, 26, 0x5d7266], [760, 64, 0x7d929c]]) for (let i = 0; i < 60; i++) { const y = (k) => L + h * (0.45 + 0.3 * Math.sin(k * 0.43 + z) + 0.25 * Math.sin(k * 0.17 + 2)), a = -900 + i * 30; quad([a, L, z], [a + 30, L, z], [a + 30, y(i + 1), z], [a, y(i), z], hex(c), 3); }
  for (let i = 0; i < 6; i++) { const a = -40 + i * 70, b = a + 70; quad([-1500, a, 900], [1500, a, 900], [1500, b, 900], [-1500, b, 900], [i / 6, (i + 1) / 6, 0], 4 + (i ? 1 : 1) * 0); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1));
  const u = { sky: { value: new THREE.Color() }, low: { value: new THREE.Color() }, day: { value: 1 } }, m = new THREE.Mesh(q, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec3 color; attribute float kind; varying vec3 vC; varying float vK; varying float vY; void main() { vC = color; vK = kind; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 sky; uniform vec3 low; uniform float day; varying vec3 vC; varying float vK; varying float vY; void main() { vec3 s = mix(low, sky, clamp(vY / 260.0, 0.0, 1.0)); vec3 c = vC * day; if (vK > 3.5) c = s; else if (vK > 2.5) c = mix(vC * day, low, 0.45); else if (vK > 1.5) c = mix(vC * day, low, 0.42); gl_FragColor = vec4(c, 1.0); }' })); m.name = 'wen:view'; m.frustumCulled = false; g.add(m); T.sky = u; return m;
}
const _a = new THREE.Color(), _b = new THREE.Color();
function light() { const h = G.sky.hour, u = T.sky; if (!u) return; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++; const [h0, a0, b0] = SKY[i], [h1, a1, b1] = SKY[i + 1], k = Math.min(1, Math.max(0, (h - h0) / (h1 - h0))); u.sky.value.set(a0).lerp(_a.set(a1), k); u.low.value.set(b0).lerp(_b.set(b1), k); u.day.value = 0.1 + 0.9 * Math.min(1, Math.max(0, h < 13 ? (h - 5.2) / 2.6 : (20.8 - h) / 2.4)); }

const STAND = [2.35, -2.55, PI];
export const WENROOM = {
  id: ID, name: 'Wen’s House', within: 'Within Wen’s house, in Low Town', street: 'Low Town',
  door: { x: STREET.x, z: STREET.z, y: STREET.y, yaw: 0 }, spot: { x: STREET.x, z: STREET.z + 0.6, r: 1.5 }, stand: STAND, leave: { x: STAND[0], z: -2.9, r: 1.1 }, air: 0.35, step: 'step_wood',
  roof: (x, z) => R.top - 0.2, plan: [[-X, -Z, X, Z]],
  light: { day: { amb: [0.66, 0.62, 0.54], ambI: 1.15, gnd: [0.34, 0.27, 0.19], fogD: 0.004, key: [0.95, 0.95, 0.92], keyI: 0.8, dir: [0.1, 0.5, 0.86], fill: 0.35 }, night: { amb: [0.5, 0.4, 0.3], ambI: 0.75, gnd: [0.24, 0.16, 0.1], fogD: 0.006, keyI: 0.4, dir: [0.1, 0.9, 0.4], fill: 0.4 } },
  build,
  tick(p, dt) {
    light(); if (T.beds) { T.beds[0].visible = !home(); T.beds[1].visible = home(); }
    /* the man goes up as she speaks of him, and the door is shut after him */
    if (T.went && T.leaf > 0 && T.lodger && T.lodger.pos.z > R.head + 0.45) { T.leaf = Math.max(0, T.leaf - dt * 1.4); if (T.leaf === 0) say('door', T.lodger.pos, 0.5); leaf(); }
  },
  jumps: () => ({
    'ironhaven-wen': { name: 'Wen, who keeps a room', what: 'A kitchen high in Low Town, at the top of a tall house. Wen asks you to bring her mother home from the sea. Go up the stair: the room is ready, and its window looks over the wall to the lake.', hour: 9.4, zone: ID, say: 'Speak to Wen.', at: [1.4, -1.5, PI], setup() {} },
    'ironhaven-wen-let': { name: 'Wen, if you said nothing to Orla', what: 'The same kitchen after you ate Orla’s soup and did not tell her. Talk to Wen, go out, and come in again: somebody else is going up the stair.', hour: 18.9, zone: ID, say: 'Speak to Wen.', at: [1.4, -1.5, PI], setup() { sit('wen:met'); sit('wen:asked'); sit('orla:met'); sit('orla:asked'); sit('orla:marked', 'fountain'); setFlag('orla', 'soup'); setStage(Q, 40); } },
    'ironhaven-wen-home': { name: 'Wen, if you told Orla', what: 'The same kitchen with Orla in it, her back to the window and the boy on her knee. Try to say something to her.', hour: 9.8, zone: ID, say: 'Speak to Wen.', at: [1.4, -1.5, PI], setup() { sit('wen:met'); sit('wen:asked'); sit('orla:met'); sit('orla:asked'); setFlag('orla', 'told'); setStage(Q, 40); } },
  }),
};
/* a visit begins at her door, and at a save that wakes in here */
let was = null; G.actors.push({ id: 'wen:visit', team: 'folk', act: null, dead: true, zone: 'none', pos: new THREE.Vector3(0, -999, 0), hitting: () => false, update() { if (G.zone !== was) { was = G.zone; if (was === ID) visit(); } } });
