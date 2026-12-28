/* global THREE */
/* The house with the burgundy door (Session 3930): what Lord Caldric gives in place of a contract (docs/quest_writing.md, "Caldric
   Safehouse grant scene"; game/act-two-talk.js). A house of the kit's on the back lane in the south-west of Low Town, its door
   painted here over the one it had. It is locked until the world's flag is set (`GIVEN`, game/act-two.js), and yours for good after:
   a bed to rest in and travel to (`beds.js`) and a chest that keeps what you put in it (`LET`, game/lodging.js), for nothing.

   Whose it was: a sworn man, dead two years, and his widow gone to the capital. So it is swept and nearly bare. There are pale
   places on the wall where her pictures were, two pegs by the door, one worn, and his shield, which nobody took.

   THE ROOM'S FRAME: its middle at the origin, the street door in its +z wall, as the house has it. One storey is built */
import { G, say } from '../game/ctx.js';
import { flag, setFlag, foundRest, give, earn } from '../game/state.js';
import { stow } from '../game/lodging.js';
import { Mesher } from './kit.js';
import { Joiner, W, SURF } from './ironhaven-rooms-joinery.js';
import { BED } from './ironhaven-rooms-sworn-bed.js';
import { Kept } from './ironhaven-rooms-loft-kept.js';
import { buildChest, HINGE } from './chests.js';

const ID = 'iron-sworn', GIVEN = 'sworn_house', PI = Math.PI, BURGUNDY = [0x3e0a18, 0x470d1c, 0x370815];
/* the kit's house, as Low Town's rows lay it (`lowtown:26:0l:0`): its middle, how it is turned, its floor, its door's face and size */
const H0 = { x: -145.458, z: -157.601, yaw: 3.1252, y: 228.055, door: 4.01, hw: 0.575, dh: 2.15 };
const out = (lx, lz) => [H0.x + lx * Math.cos(H0.yaw) + lz * Math.sin(H0.yaw), H0.z - lx * Math.sin(H0.yaw) + lz * Math.cos(H0.yaw)];
const X = 2.95, Z = 3.85, H = 2.95, CHEST = [BED.x, 0, BED.z + BED.hz + 0.46], FIRE = -0.55;
const FRONT = [[-2.3, -1.2, 0.95, 2.05], [1.2, 2.3, 0.95, 2.05]], BACK = [[0.55, 1.75, 1.0, 2.1]];
/* what you keep, hung on the wall across from the fire: `Kept` has the contract */
const SHOW = { lay: [2.3, 1.98, 1.66, 1.34].map((y) => [-X + 0.16, y, 0.25]), stand: [[-X + 0.2, 1.62, 1.2], [-X + 0.2, 1.62, 1.5]], shields: [[-X + 0.2, 1.85, 2.15], [-X + 0.2, 1.05, 2.15]], post: [-X + 0.5, 0.1, 2.95], gloves: [-X + 0.13, 0.55, 3.5] };
const given = () => flag(GIVEN);

let lid = null, hung = null, open = 0, want = 0, asked = false;
G.on('panel', (name) => { if (name !== 'store') want = 0; });

function* build(g, zone) {
  const K = new Joiner(zone, 3930);
  K.lit([{ x: 1.7, y: 0.8, z: FIRE, r: 3.2 }, { x: 0.3, y: 2.1, z: 1.7, r: 2.8 }, { x: -2.5, y: 1.3, z: -3.4, r: 1.8 }, { x: 1.1, y: 1.6, z: -3.4, r: 2.2 }], 0.5);
  shell(K); yield; bed(K); keep(K); yield; hearth(K); board(K); hers(K);
  const o = K.done(g, ID); yield; chest(g, zone);
  o.spots = [{ id: ID + ':chest', x: CHEST[0], z: CHEST[2] + 0.85, y: 0, r: 1.35, label: 'Open your chest', act: (q, play) => { if (asked) return; asked = true; want = 1; say('chest', G.player.pos); play.after(0.45, () => { asked = false; if (G.zone === ID && !G.player.dead) G.Panels.open('store', { id: ID }); else want = 0; }); } }];
  return o;
}

function shell(K0) {
  const lime = (K) => K.ink(W.lime, SURF.plaster, 0);
  K0.shellOf((K) => {
    lime(K); K.wall(-X, X, 0, H, Z, -1, FRONT, 0.4); K.wall(-X, X, 0, H, -Z, 1, BACK, 0.4);
    for (const e of [-1, 1]) K.sub(e * X, 0, 0, -e * PI / 2, () => K.wall(-Z, Z, 0, H, 0, 1, [], 0.4));
    K.boards(-X, X, -Z, Z, H, 0.26, 'x', [W.board2, W.oak3, W.board], -1);
  });
  const K = K0; for (const w of FRONT) K.window(w, Z, -1, { th: 0.4 }); for (const w of BACK) K.window(w, -Z, 1, { th: 0.4 });
  K.boards(-X, X, -Z, Z, 0, 0.26, 'x', [W.board, W.oak3, W.board3]);
  for (const e of [-1, 1]) { K.solid(-X - 1, X + 1, -1, H + 1, e > 0 ? Z : -Z - 1, e > 0 ? Z + 1 : -Z); K.solid(e > 0 ? X : -X - 1, e > 0 ? X + 1 : -X, -1, H + 1, -Z - 1, Z + 1); }
  /* the frame: posts, a rail round the top, and the beams the floor above lies on */
  const oak = () => K.ink(W.oak, SURF.wood, 0.05); oak();
  for (const x of [-X + 0.09, X - 0.09]) for (const z of [-Z + 0.09, Z - 0.09]) K.b(x - 0.09, x + 0.09, 0, H, z - 0.09, z + 0.09);
  for (const z of [-2.55, -1.3, 0, 1.3, 2.55]) K.b(-X, X, H - 0.22, H - 0.01, z - 0.1, z + 0.1);
  for (const e of [-1, 1]) { K.b(-X, X, H - 0.2, H - 0.01, e * Z - (e > 0 ? 0.1 : 0), e * Z + (e > 0 ? 0 : 0.1)); K.ink(W.oak2, SURF.wood, 0.04); K.b(-X, X, 0, 0.16, e * Z - (e > 0 ? 0.04 : 0), e * Z + (e > 0 ? 0 : 0.04)); K.b(e * X - (e > 0 ? 0.04 : 0), e * X + (e > 0 ? 0 : 0.04), 0, 0.16, -Z, Z); oak(); }
  /* the door, burgundy on this side too, the key in it, and two pegs beside it: one worn to a shine */
  K.sub(0, 0, Z, PI, () => { K.door(0, 0, 0, 0.56, 2.12, { ink: BURGUNDY[0] }); K.M.ink(W.brass, SURF.plain, 0.02).box(0.41, 0.9, 0.12, 0.008, 0.008, 0.05); K.b(0.385, 0.435, 0.875, 0.925, 0.165, 0.175);
    K.ink(W.oak3, SURF.wood, 0.05); K.b(-1.12, -0.72, 1.62, 1.7, 0, 0.04); K.ink(0x9a7a50, SURF.wood, 0.02); K.b(-1.035, -1.005, 1.64, 1.67, 0.04, 0.14); K.ink(W.oak2, SURF.wood, 0.02); K.b(-0.835, -0.805, 1.64, 1.67, 0.04, 0.14); });
  K.rug(0, Z - 0.75, 0.55, 0.36, 0x4c4a40, 0x35332c); K.lantern(0.3, H - 0.62, 1.7, 0.4, 0.85); K.glows.push({ x: 0.3, y: H - 0.55, z: 1.7, r: 0.35, reach: 7 });
}

function bed(K) {
  const { M } = K, B = BED, x0 = B.x - B.hx, x1 = B.x + B.hx, z0 = B.z - B.hz, z1 = B.z + B.hz;
  K.ink(W.oak, SURF.wood, 0.05); for (const x of [x0, x1]) { K.b(x - 0.05, x + 0.05, 0, 1.0, z0 - 0.04, z0 + 0.06); K.b(x - 0.05, x + 0.05, 0, 0.8, z1 - 0.05, z1 + 0.05); K.b(x - 0.035, x + 0.035, 0.24, 0.44, z0, z1); }
  K.b(x0, x1, 0.2, 0.92, z0 - 0.02, z0 + 0.03); K.b(x0, x1, 0.18, 0.7, z1 - 0.03, z1 + 0.02);
  K.ink(W.cream, SURF.cloth, 0.02); K.b(x0 + 0.05, x1 - 0.05, 0.42, 0.66, z0 + 0.05, z1 - 0.05); K.ink(0x5a5f64, SURF.cloth, 0.03); K.b(x0 - 0.04, x1 + 0.04, 0.46, B.top, z0 + 0.72, z1 - 0.05); K.ink(W.cream, SURF.cloth, 0.02); K.b(x0 - 0.045, x1 + 0.045, 0.5, B.top + 0.015, z0 + 0.58, z0 + 0.76);
  K.ink(0xd8d0bc, SURF.cloth, 0.02); K.b(B.x - 0.36, B.x + 0.36, 0.64, 0.78, z0 + 0.12, z0 + 0.52);   /* one pillow */
  M.ink(0x4a1420, SURF.cloth, 0.05); K.b(x0 - 0.05, x1 + 0.05, 0.52, B.top + 0.03, z1 - 0.6, z1 - 0.12);   /* a burgundy blanket folded across the foot */
  K.top(x0, x1, B.top, z0, z1); K.solid(x0, x1, 0, 0.98, z0 - 0.05, z0 + 0.05); K.solid(x0, x1, 0, 0.78, z1 - 0.05, z1 + 0.05);
  K.table(-0.85, -3.5, 0.24, 0.24, 0.62, { trestle: false }); K.candle(-0.92, 0.62, -3.55, 0.17); K.glows.push({ x: -0.92, y: 0.86, z: -3.55, r: 0.25, reach: 4 }); K.rug(-0.72, -2.35, 0.36, 0.62, 0x4a1420, W.gold);
}

/* the wall you hang things on: boards with pegs, a post for mail and a helm */
function keep(K) {
  const { M } = K; K.sub(-X, 0, 0, PI / 2, () => {
    const L = SHOW.lay[0][2]; K.ink(W.oak3, SURF.wood, 0.05); for (const z of [L - 0.55, L + 0.55]) K.b(-z - 0.07, -z + 0.07, 1.1, 2.5, 0, 0.05); K.b(-1.65, -1.05, 2.42, 2.52, 0, 0.05); K.b(-2.4, -1.9, 2.2, 2.3, 0, 0.05); K.b(-2.4, -1.9, 1.4, 1.5, 0, 0.05); K.b(-3.72, -3.28, 1.68, 1.77, 0, 0.05);
    M.ink(W.brass, SURF.plain, 0.02); for (const q of SHOW.lay) for (const z of [L - 0.55, L + 0.55]) K.b(-z - 0.015, -z + 0.015, q[1] - 0.07, q[1] - 0.04, 0.05, 0.2); for (const q of SHOW.stand) K.b(-q[2] - 0.05, -q[2] + 0.05, 2.44, 2.46, 0.05, 0.16); for (const q of SHOW.shields) K.b(-q[2] - 0.02, -q[2] + 0.02, q[1] + 0.38, q[1] + 0.4, 0.05, 0.14); for (const e of [-0.09, 0.09]) K.b(-3.5 + e - 0.012, -3.5 + e + 0.012, 1.63, 1.66, 0.05, 0.19);
  });
  K.sub(SHOW.post[0], 0, SHOW.post[2], 0, () => { M.ink(W.oak, SURF.wood, 0.05).drum(0, 0, 0, 0.26, 0.22, 0.08, 10); K.b(-0.035, 0.035, 0.08, 1.62, -0.035, 0.035); K.b(-0.03, 0.03, 1.36, 1.42, -0.2, 0.2); M.ink(W.oak3, SURF.wood, 0.03).drum(0, 1.62, 0, 0.05, 0.085, 0.07, 9).drum(0, 1.69, 0, 0.085, 0.05, 0.1, 9); K.round(0, 0, 0.24, 0, 1.75); });
}

function hearth(K) {
  K.sub(X, 0, FIRE, -PI / 2, () => { const y = K.chimney(0, 1.05, 0.5, H - 0.02, 0.6, 0.95, 0.55, { shelf: 0.24 }); K.candle(-0.7, y, 0.6, 0.12); K.jug(0.62, y, 0.6, W.pewter); });
  const { M } = K; for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) { M.ink([0x4a3626, 0x3e2d20, 0x55402c][(i + r) % 3], SURF.wood, 0.1); M.log(X - 0.4, 0.1 + r * 0.17, 0.75 + r * 0.09 + i * 0.19, 0.09, 0.3, 7, 0); } K.solid(X - 0.72, X - 0.08, 0, 0.45, 0.64, 1.24);
  K.sub(1.15, 0, FIRE + 0.15, 0, () => K.chair(0, 0, PI / 2, { arms: true, ink: 0x3e0a18 }));
}

/* a table that sat two, laid for one; and a dresser with three of everything gone from it */
function board(K) {
  const y = 0.78; K.table(1.75, 2.55, 0.62, 0.42, y, { trestle: false }); K.sub(0.8, 0, 2.55, 0, () => K.chair(0, 0, PI / 2)); K.plate(1.35, y, 2.5, 1); K.mug(1.5, y, 2.25); K.candle(1.9, y, 2.6, 0.18); K.jug(2.15, y, 2.7, W.clay); K.stool(2.1, 1.75, 0.46);
  K.sub(2.25, 0, -Z, 0, () => { K.shelves(-0.42, 0.62, 0.02, 0.3, [0.85, 1.3, 1.75], 0.3, (x, h, z, i) => { if (i % 3 === 0) K.jug(x, h, z, W.blue); else if (i % 3 === 1) K.mug(x, h, z); }); K.solid(-0.45, 0.65, 0, 2.15, 0, 0.34); });
  K.basket(0.05, 0, -3.45, 0.22, 0.24, W.leaf); K.bucket(2.55, 0, 3.45, 0.16, 0.28, true);
}

/* what is left of them: his shield over the bed's foot, and the plaster paler where three pictures hung */
function hers(K) {
  K.sub(-0.35, 0, -Z, 0, () => K.shield(0.05, 1.95, 0.05, 0.36, 0x4a0e1c, 1));
  K.sub(-X, 0, 0, PI / 2, () => { K.M.ink(0xb9ad92, SURF.plaster, 0); for (const [u, y, a, b] of [[1.35, 1.75, 0.24, 0.3], [2.0, 1.85, 0.3, 0.22], [2.7, 1.72, 0.2, 0.26]]) { K.sheet([u - a, y - b, 0.006], [2 * a, 0, 0], [0, 2 * b, 0], [0, 0, 1], 0.5); K.b(u - 0.008, u + 0.008, y + b + 0.05, y + b + 0.066, 0, 0.03); } });
}

/* the chest at the bed's foot, its lid on a hinge of its own, and a heap in it while it holds anything */
function chest(g, zone) {
  const [x, y, z] = CHEST, [body, top] = buildChest('gilt'), root = new THREE.Group(); root.name = ID + ':chest'; root.position.set(x, y, z); lid = top; lid.position.set(...HINGE); root.add(body, lid); root.rotation.y = PI;
  const M = new Mesher(41); M.at(0, 0, 0); for (let i = 0; i < 8; i++) { M.ink([0x6a1816, 0x243a5c, 0x7a6040, 0x5a5a52][i % 4], SURF.cloth, 0.08).drum(-0.34 + (i % 4) * 0.22, 0.1, i < 4 ? -0.1 : 0.11, 0.1, 0.05, 0.1 + 0.05 * (i % 3), 7); }
  const heap = M.mesh(ID + ':heap'); root.add(heap); g.add(root); zone.box(x, z, 0.52, 0.32, 0, y, y + 0.55); zone.floor(x, z, 0.5, 0.3, 0, y + 0.58, true);
  hung = new Kept(g, ID, SHOW, heap); hung.hang();
}

/* on the street: the door painted, the paint a hair proud of the boards it is on, a ring to it, and the key in the lock */
function paint(g) {
  const M = new Mesher(39301), D = H0, z = D.door + 0.012, box = (x0, x1, y0, y1, a, b, f = 0.9) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (a + b) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (b - a) / 2, 0, f); M.at(D.x, D.y, D.z, D.yaw);
  const n = 6, w = 2 * D.hw / n; for (let i = 0; i < n; i++) { M.ink(BURGUNDY[i % 3], SURF.wood, 0.03); box(-D.hw + i * w + 0.004, -D.hw + (i + 1) * w - 0.004, 0.01, D.dh - 0.01, z, z + 0.035); }
  M.ink(0x1d1e21, SURF.plain, 0.03); for (const y of [0.42, D.dh - 0.45]) box(-D.hw + 0.01, D.hw * 0.62, y - 0.04, y + 0.04, z + 0.035, z + 0.05); box(0.33, 0.47, 0.92, 1.12, z + 0.035, z + 0.05);
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; M.box(Math.cos(a) * 0.075, 1.42 + Math.sin(a) * 0.075, z + 0.06, 0.022, 0.013, 0.013, 0); } M.box(0, 1.51, z + 0.05, 0.03, 0.03, 0.02);
  M.ink(0x9a7634, SURF.plain, 0.02); M.box(0.4, 1.0, z + 0.08, 0.008, 0.008, 0.035); box(0.37, 0.43, 0.97, 1.03, z + 0.11, z + 0.118);
  g.add(M.mesh(ID + ':door'));
}

const at = out(0, 5.0), step = out(0, 5.5);
export const SWORN = {
  id: ID, name: 'Your House', within: 'Within your house, in Low Town', street: 'Low Town',
  door: { x: step[0], z: step[1], y: H0.y - 0.1, yaw: H0.yaw + PI }, stand: [0, 3.2, 0, 0], leave: { x: 0, z: 3.5, r: 1.3 }, air: 0.4, step: 'step_wood',
  roof: () => H - 0.24, plan: [[-X, -Z, X, Z]], light: { day: { ambI: 1.5, keyI: 0.7 }, night: { ambI: 0.9 } },
  build, outside(g) { paint(g); },
  doors: () => [
    { id: ID + ':in', zone: 'ironhaven', x: at[0], z: at[1], y: H0.y - 0.1, r: 1.6, door: true, get label() { return given() ? 'Go in: Your House' : 'Locked'; }, act: (q, play) => (given() ? play.enterZone(ID, { x: 0, z: 3.2, yaw: 0, y: 0, name: 'Your House' }) : say('deny')) },
    { id: ID + ':out', zone: ID, x: 0, z: 3.5, y: 0, r: 1.3, label: 'Go out to the street', door: true, act: (q, play) => play.enterZone('ironhaven', { x: step[0], z: step[1], yaw: H0.yaw + PI, y: H0.y - 0.1, name: 'Low Town' }) },
  ],
  tick(p, dt) { const was = open; open += Math.max(-1, Math.min(1, want - open)) * (1 - Math.exp(-9 * Math.max(dt, 0))); if (lid && open !== was) lid.rotation.x = 1.75 * open; if (hung) hung.hang(); },
  jumps: () => ({
    'ironhaven-sworn': { name: 'The house with the burgundy door', what: 'The lane in the south-west of Ironhaven’s Low Town, before the house Lord Caldric gives you. Go in: a bed, a fire, and a chest that keeps what you put in it. You can travel here from any wayshrine.', hour: 11, zone: 'ironhaven', say: 'The burgundy door is yours. Go in.', at: [...out(1.2, 6.4), H0.yaw + 0.2], y: H0.y, setup() { setFlag(GIVEN); foundRest(ID); earn(60, true); for (const k of ['steel_sword', 'crown_helm', 'round_shield', 'bread']) give(k, 1, true); for (const k of ['steel_sword', 'round_shield', 'crown_helm']) stow(ID, k, 1); } },
  }),
};
