/* global THREE */
/* Ironhaven, the farms and their little houses outside the walls (Session 3562; laid out empty by Session 3580).
   Michael, 25 Dec 2026: "we need some little houses / hamlets outside of the city walls for farmers and whatnot".
   Three hamlets, each where it is for a reason, and three lone cottages between them:
   - the south one, in the crook of the road at the causeway's foot, where carts and herds wait for the bridge: pens and
     a tether rail by the road, eight low houses either side of a lane, three more by the shore way under the Brow, boats drawn up;
   - the west one, on the old road west of the lake, where there is only grass and peat: four longhouses end on to the
     wind, stone folds, stacks of peat and hay. No sheep: the game has no body for one yet;
   - the east one, by La Route Royale, one great farm of oats and barley: a slated house, a barn, a kiln to dry the corn
     and a granary on stone feet.
   Every door is shut and nobody is about; smoke, washing and, after dark, lit windows say they are indoors. In each is one
   small thing to walk to, a chest: under an upturned boat, in an old stone cell among the folds, on the granary's porch.
   The names on the map are plain drafts. What it is all drawn with is `ironhaven-farms-kit.js`.
   Everything this piece makes lives here or in files named `ironhaven-farms-*.js`. The row's keys are told in
   `world/ironhaven.js` over `PARTS`. A piece edits neither that file, nor `ironhaven-parts.js`, nor `game/jumps.js`, nor another piece */
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';
import { G } from '../game/ctx.js';
import { Horses } from '../actors/horse.js';
import { mapMark } from './mapmarks.js';
import { shelter } from './shelter.js';
import { boat, HULL } from './hamlet.js';
import { nearFar, beam } from './ironhaven-outside-kit.js';
import { smoke } from './ironhaven-hammers-fire.js';
import { plot, longhouse, cottage, kiln, rick, peats, cart, hurdles, dykes, THINGS, windowLights, finish, INK, H, roll } from './ironhaven-farms-kit.js';

/* ---------------- where things are ----------------
   Metres in the region, north -z. A thing's `yaw` turns its front (its own +z) to (sin yaw, cos yaw) */
export const S = { id: 'south', name: 'Causeway End', x: -10, z: 398 }, W = { id: 'west', name: 'The Folds', x: -632, z: 300 }, E = { id: 'east', name: 'Kiln Farm', x: 520, z: -288 };
/* the tracks: `w` how wide the bare earth is */
const TRACKS = [
  { w: 5, pts: [[-78, 351], [-60, 366], [-36, 385], [-8, 391], [18, 390], [42, 379], [70, 371], [112, 368], [170, 371], [232, 380], [300, 384], [386, 384], [396, 420], [398, 500], [420, 590], [440, 648]] },   /* the lane of the south hamlet, on past its fields to the Crypt's */
  { w: 4, pts: [[-112, 362], [-180, 352], [-250, 356], [-320, 366], [-400, 380], [-460, 385], [-522, 369]] },   /* the shore way, from the causeway to the old road */
  { w: 4, pts: [[4, 392], [6, 408], [16, 424], [38, 440]] },
  { w: 3.4, pts: [[76, 370], [84, 360], [98, 357]] },
  { w: 4.5, pts: [[-586, 292], [-604, 300], [-622, 312], [-648, 318], [-664, 322]] },
  { w: 3.4, pts: [[-618, 310], [-612, 330], [-604, 346], [-580, 356], [-548, 352], [-520, 369]] },
  { w: 5, pts: [[522, -240], [524, -258], [524, -276], [522, -300], [520, -322], [548, -338], [566, -346], [600, -396]] },
  { w: 3.4, pts: [[524, -290], [500, -296], [486, -298]] },
  { w: 3, pts: [[-545, 60], [-530, -10], [-521, -34]] },
];
const ROADS = [[[-222, 490], [-196, 440], [-120, 368], [-40, 338], [0, 330]], [[-520, 370], [-680, 180]], [[380, -290], [520, -240], [700, -210], [800, -205]], ...TRACKS.map((t) => t.pts)];
const toLine = (P, x, z) => { let b = 1e9; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return b; };
const onRoad = (x, z) => ROADS.some((P) => toLine(P, x, z) < 4.2);
/* fields: the land's own six (`FIELDS`, world/ironhaven.js), and three more; `pale` is stubble, with its stooks on it */
const CROPS = [[[-562, 262], [-496, 272], [-490, 330], [-532, 334]], [[444, -214], [518, -206], [556, -150], [452, -146]]];
const STUBBLE = [[716, -366], [792, -350], [786, -292], [706, -300]];
const box = (P) => [...P, P[0]];
const WALLS = [
  { pts: box([[-196, 376], [-76, 388], [-86, 474], [-214, 459]]) }, { pts: box([[56, 376], [204, 380], [200, 474], [52, 464]]) }, { pts: box([[236, 396], [384, 388], [388, 474], [240, 484]]) }, { pts: box([[-524, 416], [-396, 426], [-406, 524], [-534, 509]]) },
  { pts: box([[416, -424], [544, -404], [534, -326], [406, -346]]) }, { pts: box([[576, -384], [704, -354], [694, -276], [566, -306]]) }, { pts: box(CROPS[0].map(([x, z]) => [x + (x < -530 ? -3 : 3), z + (z < 300 ? -3 : 3)])) }, { pts: box([[440, -218], [521, -210], [561, -147], [448, -142]]) }, { pts: [[704, -372], [796, -354], [790, -288], [698, -296]] },
];
/* the kale yards: low walls from house to house. `gate`: where each is left open, within a step */
const YARDS = [
  { pts: [[-42, 405.5], [-46, 414], [-42, 422], [-18, 421], [0, 417], [-2.5, 406.5]], gate: [-29, 421.5] }, { pts: [[0.8, 377.5], [-1.5, 366], [14.5, 364.5], [12, 377.5]], gate: [7, 365.2] }, { pts: [[23, 403.5], [22, 416], [40, 418], [37, 407], [31, 404.5]], gate: [38.6, 412.5] }, { pts: [[45.5, 361.5], [42, 353.5], [55, 351.8], [54, 359.5]], gate: [48.5, 352.6] },
  { pts: [[-626, 264.5], [-623, 251], [-611, 254], [-613.5, 264]], gate: [-617, 252.5] }, { pts: [[-592, 281], [-586, 272], [-596, 264], [-603, 272.5], [-602, 279]], gate: [-591, 268] },
  { pts: [[496.5, -272.5], [496, -281.5], [470, -283], [469, -266], [486, -262.5], [496, -267]], gate: [469.5, -274.5] }, { pts: [[495, -311.5], [484, -313], [484, -326], [506, -325.5], [505, -316.5]], gate: [484, -319.5] },
];
/* the houses. `t`: long (a longhouse), cot (a cottage) */
const door = (x, w = 0.92, y1 = 1.68) => ({ x, w, y0: 0.05, y1, kind: 'door' }), win = (x, y0 = 0.85, w = 0.52, h = 0.55) => ({ x, w, y0, y1: y0 + h, kind: 'window' }), slit = (x, y0 = 0.8, h = 0.7) => ({ x, w: 0.18, y0, y1: y0 + h, kind: 'slit' });
const long = (id, at, x, z, yaw, L, o) => ({ id, at, x, z, yaw, t: 'long', L, W: 2.7, h: 1.95, rise: 2.35, roof: 'thatch', ...o }), cot = (id, at, x, z, yaw, L, o) => ({ id, at, x, z, yaw, t: 'cot', L, W: 2.7, h: 2.35, rise: 2.3, ...o });
export const HOUSES = [
  /* the south: a lane with a bend in it */
  cot('s0', S, -30, 373.5, 0.1, 5.6, { W: 3, h: 3.1, rise: 2.6, open: { front: [win(-4.2), win(-2, 0.95, 0.6, 0.7), door(0, 1, 1.85), win(2, 0.95, 0.6, 0.7), win(4.2), ], back: [win(-2.4), win(2.4)] }, ends: [[2.9, 3.4, 0.22], [2.9, 3.4, 0.22]], stacks: [-5.1, 5.1], smoke: 1.3, bed: 23.4 }),
  long('s1', S, 6, 380.5, 0.02, 5.8, { open: { front: [win(-2.4), door(-0.9), win(0.6), door(2.3, 1.1, 1.7)], back: [slit(-1.5), win(1.4)] }, stack: -1.7, smoke: 1, bed: 21.9 }),
  long('s2', S, -8, 402.5, Math.PI + 0.12, 5.2, { roof: 'turf', open: { front: [win(-1.9), door(-0.4), win(1.2)], back: [slit(0)] }, stack: 1.3, smoke: 0.9, bed: 21.5 }),
  cot('s3', S, 27, 400, Math.PI - 0.42, 4.2, { open: { front: [win(-2.5), door(-0.6), win(1.4)], back: [win(0.6)] }, stacks: [3.75], ends: [null, [1.1, 1.6, 0.18]], smoke: 1, bed: 22.6 }),
  long('s4', S, -36, 401, Math.PI - 0.34, 6.4, { open: { front: [win(-3), door(-1.5), win(0.2), door(2.6, 1.15, 1.7)], back: [slit(-2.4), slit(0), win(2)] }, stack: -2.1, smoke: 1, bed: 22.2 }),
  cot('s5', S, 50, 364, 0.5, 3.9, { open: { front: [door(-1.8), win(0.2), win(2.2)], back: [win(0)] }, stacks: [-3.4], smoke: 0.9, bed: 21.7 }),
  long('s6', S, 92, 362.5, -0.05, 3.9, { W: 2.3, h: 1.8, rise: 1.95, open: { front: [win(-1.2), door(0.4)], back: [win(0)] }, stack: 0.9, smoke: 0.8, bed: 21.2 }),
  /* and three below the Brow, on the shore side of the road, where one coming down it first sees them */
  cot('s8', S, -138, 347, 0.12, 4.6, { open: { front: [win(-2.9), door(-1), win(0.8), win(2.9)], back: [win(-1.5), win(1.5)] }, stacks: [4.15], ends: [[2.5, 2.9, 0.16], null], smoke: 1.1, bed: 22.8 }),
  long('s9', S, -163, 368, Math.PI + 0.16, 5.6, { open: { front: [win(-2.4), door(-0.8), win(0.8), door(2.4, 1.1, 1.7)], back: [slit(-1.2), win(1.2)] }, stack: -1.8, smoke: 1, bed: 22 }),
  long('s10', S, -186, 341, -0.1, 4.8, { roof: 'turf', open: { front: [win(-1.7), door(-0.2), win(1.4)], back: [slit(0)] }, stack: 1.1, smoke: 0.9, bed: 21.4 }),
  long('s7', S, 27, 427, 2.2, 4.4, { roof: 'turf', open: { front: [door(-0.6, 1.2, 1.7), slit(1.4)], back: [slit(0)] }, stack: null }),
  /* the west: longhouses end on to the wind off the lake */
  long('w0', W, -606, 288, 2.26, 7.2, { open: { front: [win(-3.6), door(-2), win(-0.4), door(3.4, 1.2, 1.7)], back: [win(-2.6), slit(1.4), slit(3.4)] }, stack: -2.9, smoke: 1.1, bed: 22.4 }),
  long('w1', W, -628, 299, 2.26 + Math.PI, 6.4, { open: { front: [win(-2.8), door(-1.2), win(0.4), slit(2.8)], back: [win(-1), slit(2)] }, stack: 1.3, smoke: 1, bed: 21.6 }),
  long('w2', W, -632, 274, 2.4, 5.6, { roof: 'turf', open: { front: [win(-1.8), door(-0.2), win(1.6)], back: [slit(0)] }, stack: 0.9, smoke: 0.9, bed: 22.0 }),
  long('w3', W, -596, 326, 2.0, 5.2, { roof: 'turf', open: { front: [door(0.6, 1.3, 1.7), slit(-1.4)], back: [slit(-1.2), slit(1.2)] }, stack: null }),
  /* the east: one farm about its yard */
  cot('e0', E, 503, -270, 0.12, 6.8, { W: 3.2, h: 3.9, rise: 2.9, open: { front: [win(-5, 0.9, 0.62, 0.8), win(-2.6, 0.9, 0.62, 0.8), { x: 0, w: 1.05, y0: 0.05, y1: 2, kind: 'door' }, win(2.6, 0.9, 0.62, 0.8), win(5, 0.9, 0.62, 0.8)], back: [win(-3.6, 0.9, 0.6, 0.7), door(-1), win(2.4, 0.9, 0.6, 0.7)] }, ends: [[2.9, 3.7, 0.28], [2.9, 3.7, 0.28]], stacks: [-6.25, 6.25], smoke: 1.4, bed: 23 }),
  cot('e1', E, 547, -298, -Math.PI / 2, 13, { W: 4.4, h: 4.3, rise: 4.5, open: { front: [slit(-10, 1.5, 1.1), slit(-5.6, 1.5, 1.1), { x: 0, w: 3.3, y0: 0.05, y1: 3.7, kind: 'cart' }, slit(5.6, 1.5, 1.1), slit(10, 1.5, 1.1)], back: [slit(-10, 1.5, 1.1), slit(-5.6, 1.5, 1.1), { x: 0, w: 3.3, y0: 0.05, y1: 3.7, kind: 'cart' }, slit(5.6, 1.5, 1.1), slit(10, 1.5, 1.1)] }, ends: [[5.6, 6.5, 0.3], [5.6, 6.5, 0.3]], but: [-12.4, -8, -3.2, 3.2, 8, 12.4] }),
  long('e2', E, 500, -314, 0.05, 5.4, { open: { front: [win(-2.2), door(-0.6), win(1), slit(2.4)], back: [win(0)] }, stack: 1.9, smoke: 1, bed: 21.8 }),
  /* the lone ones */
  long('l0', null, -520, -42, 0.5, 4.4, { open: { front: [win(-1.4), door(0), win(1.3)], back: [slit(0)] }, stack: 1.0, smoke: 0.9, bed: 22.3 }),
  cot('l1', null, 122, 731, 1.2, 3.9, { open: { front: [win(-2), door(-0.2), win(1.7)], back: [win(0)] }, stacks: [3.4], smoke: 0.9, bed: 21.4 }),
  long('l2', null, 262, 800, 2.6, 3.3, { W: 2.1, h: 1.7, rise: 1.75, roof: 'turf', open: { front: [door(0.2, 0.85, 1.55), win(-0.9, 0.8, 0.4, 0.4)], back: [] }, stack: 0.7, smoke: 0.8, bed: 20.8 }),
];
/* the chests' places, and the three small things they are in */
export const BOAT = { x: 108, z: 362, yaw: 1.35, len: 6.4, up: 1.05 }, CELL = { x: -676, z: 306, yaw: 1.75, r: 1.75 }, GRAN = { x: 512, z: -298, yaw: 0.35, hx: 1.9, hz: 1.45, y: 1.5, porch: 1.5 };
const PADDOCK = { x: 612, z: -258, hx: 17, hz: 11 };
const FOLDS = [[-655, 296, 9], [-668, 328, 11], [-646, 340, 7.5]];

/* ---------------- what each place is made of ----------------
   Drawn once fine and once plain, the same calls: `K` is the frame, `K.zone` set the first time only */
const seed = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 9973; };
function house(K, h) {
  const f = [h.x + Math.sin(h.yaw) * h.W, h.z + Math.cos(h.yaw) * h.W]; K.at(h.x, Math.max(H(...f), H(h.x, h.z)) + 0.05, h.z, h.yaw);
  (h.t === 'long' ? longhouse : cottage)(K, { ...h, seed: seed(h.id) });
}
const south = (K) => {
  const T = THINGS;
  /* the stance, where herds and carts wait their turn at the bridge */
  hurdles(K, [[-84, 368], [-72, 380], [-83, 391.5], [-95, 379.5]], 11); hurdles(K, [[-95, 379.5], [-90.5, 374.8]], 12); hurdles(K, [[-72, 380], [-62, 390], [-73, 401.5], [-83, 391.5]], 13); K.on(-66, 372.5, 0.8); T.trough(K); K.on(-50, 357.5, 0.65); T.rail(K);
  K.on(-52, 384, 2.5); cart(K, 1, 'hay'); K.on(-58.5, 379, 2.3); cart(K, 2); K.on(-43, 352.5, -1.2); cart(K, 3, 'peat');
  K.on(16, 396.8, 0.3); T.well(K); K.on(-21.5, 379.5, 1.5); T.churns(K, 1); K.on(-41, 381, 0.1); T.wood(K, 3); K.on(13.5, 375, 0.02); T.wood(K, 4); K.on(-9, 412, 0.1); T.washing(K, 5); K.on(49, 399, -0.5); T.washing(K, 6); K.on(-46, 409.5, 0.6); T.midden(K, 2); K.on(18, 431.5, 0); T.midden(K, 4);
  K.on(-24, 412.5, 0); T.kale(K, 8, 4, 3); K.on(31, 411, -0.3); T.kale(K, 9, 3, 2.4); K.on(6, 370.5, 0); T.kale(K, 10, 5, 2.6); K.on(44, 426, 0.5); rick(K, 2.1, 3.9, 31); K.on(39, 432, 0.5); rick(K, 1.8, 3.3, 32); K.on(-52, 418, 0.2); rick(K, 1.9, 3.5, 33); K.on(40, 389.5, -0.5); T.skeps(K, 1);
  K.on(-150, 339, 0.1); T.washing(K, 21); K.on(-178, 370, 0.4); rick(K, 1.9, 3.5, 35); K.on(-150.5, 370.5, 0.2); T.wood(K, 22); K.on(-172, 335.5, 0.1); T.kale(K, 23, 4, 2.4); K.on(-128, 354.5, 1.7); cart(K, 8); K.on(-196, 350, 0); peats(K, 1.7, 0.8, 1.2, 27);
  K.on(78, 359.5, 0.35); T.nets(K); K.on(66, 361, -0.2); T.churns(K, 2); K.on(120, 420, 0.4); T.scarecrow(K);
  const M = K.M, R = rng(41); for (const b of [{ x: 72, z: 353.5, yaw: 0.25, len: 6.6 }, { x: 81, z: 352.8, yaw: -0.15, len: 5.8 }, { x: 101, z: 354.2, yaw: 0.1, len: 7.4 }]) {
    const y = Math.max(H(b.x, b.z), H(b.x + Math.sin(b.yaw) * 1.5, b.z + Math.cos(b.yaw) * 1.5)) + 0.4; K.at(b.x, y, b.z, b.yaw); boat(M, { len: b.len, bare: true, norig: b.len < 7, band: [0x3e5560, 0x5b4632, 0x6d3a2c][Math.round(b.len) % 3] }, R);
    M.ink(INK.timber, SURF.wood, 0.1); for (const s of [-1, 1]) for (const z of [-b.len * 0.22, b.len * 0.2]) beam(M, [s * (b.len * 0.145 + 0.35), K.land(s * (b.len * 0.145 + 0.35), z) - 0.1, z], [s * b.len * 0.12, 0.35, z], 0.09, 0.09);
    const c = HULL.beam * b.len / 2; for (const [q, w] of [[0, 1], [0.27, 0.86], [-0.27, 0.86], [0.41, 0.5], [-0.41, 0.5]]) K.solid(-c * w, c * w, -0.9, q === 0 ? 0.68 : 0.8, q * b.len - b.len * 0.13, q * b.len + b.len * 0.13); K.floor(-c * 0.86, c * 0.86, -b.len * 0.4, b.len * 0.4, 0.68);
  }
  upturned(K);
};
/* a boat laid keel up on four posts for a shed, boarded on its lake side: what the ferryman of somebody's youth left */
function upturned(K) {
  const b = BOAT, M = K.M, y = Math.max(H(b.x, b.z), H(b.x + 1, b.z)); K.at(b.x, y + b.up - 0.45, b.z, b.yaw); boat(M, { len: b.len, over: true, bare: true, norig: true, band: 0x4a5a58 }, rng(43));
  K.at(b.x, y, b.z, b.yaw); const c = HULL.beam * b.len / 2; M.ink(INK.timber, SURF.wood, 0.12); for (const s of [-1, 1]) for (const z of [-1.9, 1.9]) { K.B(s * c * 0.84 - 0.08, s * c * 0.84 + 0.08, K.land(s * c, z) - 0.3, 1.45, z - 0.08, z + 0.08, 0.7); K.solid(s * c * 0.84 - 0.08, s * c * 0.84 + 0.08, -0.6, 1.45, z - 0.08, z + 0.08); }
  const n = K.fine ? 14 : 1; for (let i = 0; i < n; i++) { const a = -1.9 + 3.8 * i / n, e = -1.9 + 3.8 * (i + 1) / n, d = K.fine ? 0.02 : 0; M.ink(i % 3 ? INK.grey : INK.timber2, SURF.wood, 0.2); K.B(c * 0.84 - 0.03, c * 0.84 + 0.03, -0.35, 1.5 - (K.fine ? 0.1 * roll(9, i) : 0), a + d, e - d, 0.7); } K.solid(c * 0.84 - 0.06, c * 0.84 + 0.06, -0.6, 1.5, -1.9, 1.9);
  /* its keel, stood on where the hull is drawn (`HULL`, world/hamlet.js) */
  const L = b.len / 2, up = b.up - 0.45 + 1.55, sh = (t) => HULL.rim + HULL.rise * Math.pow(Math.abs(t), 3.5), kl = (t) => HULL.keel + (sh(t) - HULL.keel) * Math.pow(Math.abs(t), 7), wide = (t) => c * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.62), deck = (x, z) => { const t = z / L, k = kl(t), d = sh(t) - k, u = Math.abs(x) / Math.max(0.05, wide(t)); return up - k - d * (u < 0.7 ? 0.2 * u / 0.7 : u < 0.97 ? 0.2 + 0.44 * (u - 0.7) / 0.27 : 0.7); };
  for (const z of [-0.72, -0.36, 0, 0.36, 0.72]) { const w = wide(z); K.solid(-w, w, up - sh(z), deck(w * 0.9, z * L) - 0.05, z * L - L * 0.18, z * L + L * 0.18); K.solid(-w * 0.6, w * 0.6, up - sh(z), deck(w * 0.6, z * L) - 0.05, z * L - L * 0.18, z * L + L * 0.18); }
  K.floor(-c, c, -L, L, deck, true, (x, z) => Math.abs(x) < wide(z / L));
}
const west = (K) => {
  const T = THINGS, M = K.M;
  K.on(-619, 281, 0.7); peats(K, 2.6, 0.95, 1.5, 21); K.on(-640, 288, 0.7); peats(K, 2.1, 0.9, 1.35, 22); K.on(-613, 303.5, 2.26); T.wood(K, 6); K.on(-645, 268, 2.4); peats(K, 1.8, 0.85, 1.2, 24);
  K.on(-606, 316, 0); rick(K, 2.2, 4.1, 41); K.on(-611, 321.5, 1); rick(K, 1.9, 3.6, 42); K.on(-584, 319, 0); rick(K, 2, 3.7, 43); K.on(-592, 303, 0.9); cart(K, 4, 'peat'); K.on(-619.5, 268, 2.3); T.washing(K, 11); K.on(-640, 310, 0.6); T.trough(K); K.on(-616, 293, 0.4); T.churns(K, 3); K.on(-643, 280, 0); T.midden(K, 5); K.on(-619, 258, 2.4); T.kale(K, 14, 4, 2.6);
  hurdles(K, [[-650.5, 318.3], [-655.5, 317.6]], 17); hurdles(K, [[-659, 318], [-656.6, 321.4]], 18);
  cell(K);
};
/* an old round cell of dry stone, its top fallen in: nobody at the folds built it */
function cell(K) {
  const c = CELL, M = K.M, n = K.fine ? 16 : 9, rows = K.fine ? 8 : 4, h = 3.1; K.on(c.x, c.z, c.yaw);
  const R0 = c.r + 0.75, out = (t) => R0 - 1.35 * Math.pow(t, 1.7), inn = (t) => c.r - 1.2 * Math.pow(t, 1.8), P = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q], gap = (i, t) => { const a = ((i + 0.5) / n + 0.5) % 1 - 0.5; return Math.abs(a) < 0.6 / n && t < 0.58; }, off = (i) => { const a = i / n * 6.28319 - 3.9; return Math.round((rows * 0.24) * (1 + Math.cos(a)) / 2 + 0.8 * roll(3, (i + n) % n)); };
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    if (gap(i, (r + 0.5) / rows) || r >= rows - off(i)) continue; const a = (i - 0.5 + 0.5) / n * 6.28319, b = (i + 1) / n * 6.28319, m = (a + b) / 2, t0 = r / rows, t1 = (r + 1) / rows, y0 = r ? h * t0 : -0.7, y1 = h * t1, w = [Math.sin(m), 0.1, Math.cos(m)], j = K.fine ? 0.07 * roll(5, r, i) : 0;
    M.ink([0x72716c, 0x7a786c, 0x646660, 0x6d705c][Math.floor(roll(6, r, i) * 4)], SURF.stone, 0.12); K.Q(P(a, out(t0) + j, y0), P(b, out(t0) + j, y0), P(b, out(t1) + j, y1), P(a, out(t1) + j, y1), w, r ? 0.85 : 0.65, r ? 0.85 : 0.65, 1, 1); K.Q(P(a, inn(t0), y0), P(b, inn(t0), y0), P(b, inn(t1), y1), P(a, inn(t1), y1), w.map((v) => -v), 0.5, 0.5, 0.6, 0.6); K.Q(P(a, inn(t1), y1), P(b, inn(t1), y1), P(b, out(t1) + j, y1), P(a, out(t1) + j, y1), [0, 1, 0], 0.8, 0.8, 0.95, 0.95);
    if (gap(i - 1, (r + 0.5) / rows)) K.Q(P(a, inn(t0), y0), P(a, out(t0) + j, y0), P(a, out(t1) + j, y1), P(a, inn(t1), y1), [-Math.cos(a), 0, Math.sin(a)], 0.6, 0.7, 0.75, 0.65); if (gap(i + 1, (r + 0.5) / rows)) K.Q(P(b, inn(t0), y0), P(b, out(t0) + j, y0), P(b, out(t1) + j, y1), P(b, inn(t1), y1), [Math.cos(b), 0, -Math.sin(b)], 0.6, 0.7, 0.75, 0.65);
  }
  const g = Math.sin(Math.PI / n) * R0 + 0.3; M.ink(INK.quoin, SURF.carved, 0.08); K.B(-g, g, h * 0.58, h * 0.58 + 0.24, c.r - 0.45, out(0.55) + 0.12, 0.8);
  /* its broken top and its shoulders, stood on (the doorway's head is the lintel) */
  K.floor(-R0, R0, -R0, R0, (x, z) => { const i = Math.floor(((Math.atan2(x, z) / 6.28319 + 1) % 1) * n) % n, t = (rows - off(i)) / rows, d = Math.hypot(x, z); return d < out(t) ? h * t : h * Math.min(t, Math.pow((R0 - d) / 1.35, 1 / 1.7)); }, true, (x, z) => { const i = Math.floor(((Math.atan2(x, z) / 6.28319 + 1) % 1) * n) % n, t = (rows - off(i)) / rows, d = Math.hypot(x, z); return d < R0 && d > inn(t) - 0.1 && !(gap(i, 0.1) && d > out(0.6)); });
  if (K.zone) { const step = 14; for (let i = 0; i < step; i++) { const a = (i + 0.5) / step * 6.28319, da = ((a + Math.PI) % 6.28319) - Math.PI; if (Math.abs(da) < 0.45) continue; for (const [t, y0, y1] of [[0.05, -0.7, 1], [0.45, 1, 1.8], [0.72, 1.8, 2.4]]) { const q = (out(t) + inn(t)) / 2, w = K.w(Math.sin(a) * q, Math.cos(a) * q); K.zone.box(w[0], w[1], q * 0.26, (out(t) - inn(t)) / 2, c.yaw + a, K.y + y0, K.y + y1); } } K.solid(-g, g, h * 0.58, h * 0.58 + 0.24, c.r - 0.45, out(0.55)); }
  M.ink(0x72716c, SURF.carved, 0.12); for (let i = 0; i < (K.fine ? 9 : 0); i++) { const a = 0.9 + i * 0.63, q = R0 + 0.5 + 1.4 * roll(8, i), s = 0.14 + 0.16 * roll(8, i, 1), x = Math.sin(a) * q, z = Math.cos(a) * q; M.box(x, K.land(x, z) + s * 0.4, z, s * 1.3, s * 0.7, s, a, 0.7); }
}
const east = (K) => {
  const T = THINGS, M = K.M;
  K.on(480, -300, Math.PI / 2); kiln(K, { r: 2.5, h: 3.5, rise: 3.6, seed: 77, smoke: 1.5 });
  granary(K);
  K.on(531, -282, 0.2); cart(K, 5, 'hay'); K.on(516.4, -303.2, 0.35); cart(K, 6); K.on(533, -318, 1.9); cart(K, 7);
  K.on(536, -277, 0); rick(K, 2.4, 4.6, 51); K.on(557, -281, 1); rick(K, 2.2, 4.2, 52); K.on(559.5, -287.5, 2); rick(K, 2, 3.8, 53); K.on(514, -282, 0.12); T.well(K); K.on(496, -280, 0.12); T.wood(K, 7); K.on(490, -261, 0.4); T.washing(K, 13); K.on(478, -275, 0); T.kale(K, 17, 5, 3.4); K.on(489, -285, 0); T.kale(K, 18, 3.6, 2.6);
  K.on(486.5, -291, 0.5); peats(K, 1.9, 0.85, 1.25, 26); K.on(531, -307, 0); T.midden(K, 7); K.on(538.8, -288, 0); T.churns(K, 5); K.on(589, -247.5, 1.57); T.trough(K); K.on(492, -266.2, 0.12); T.skeps(K, 2); K.on(470, -376, 0.7); T.scarecrow(K); K.on(505, -176, -0.4); T.scarecrow(K);
};
/* the granary, up off the damp and the rats on six stone feet with flat stone caps; its porch is as high as a cart's bed is, and a jump */
function granary(K) {
  const g = GRAN, M = K.M, e = 0.35, H0 = g.y + 1.95, { hx, hz, y, porch } = g; K.on(g.x, g.z, g.yaw); M.ink(INK.quoin, SURF.carved, 0.1);
  for (const x of [-hx + 0.3, hx - 0.3]) for (const z of [-hz + 0.25, hz - 0.05, hz + porch - 0.3]) { const q = K.fine ? 9 : 5; M.drum(x, -0.5, z, 0.26, 0.17, y - 0.42 + 0.5 - 0.14, q, false, 0.7).drum(x, y - 0.56, z, 0.16, 0.4, 0.12, q, false).drum(x, y - 0.44, z, 0.4, 0.3, 0.12, q, true); K.circle(x, z, 0.28, -0.6, y - 0.3); }
  M.ink(INK.timber, SURF.wood, 0.08); K.B(-hx, hx, y - 0.32, y - 0.1, -hz, hz, 0.7); for (const x of [-hx + 0.1, 0, hx - 0.1]) K.B(x - 0.09, x + 0.09, y - 0.32, y - 0.1, hz, hz + porch, 0.7);
  const n = K.fine ? 9 : 1; for (let i = 0; i < n; i++) { M.ink(INK.grey, SURF.wood, 0.18); K.B(-hx, hx, y - 0.1, y, hz + porch * i / n + 0.01, hz + porch * (i + 1) / n - 0.01, 0.8); }
  const m = K.fine ? 7 : 1; for (let i = 0; i < m; i++) { const a = y - 0.1 + (H0 - y + 0.1) * i / m, b = y - 0.1 + (H0 - y + 0.1) * (i + 1) / m, d = K.fine ? 0.03 : 0; for (const s of [-1, 1]) { M.ink(INK.timber2, SURF.wood, 0.14); K.Q([-hx, a, s * (hz + d)], [hx, a, s * (hz + d)], [hx, b, s * hz], [-hx, b, s * hz], [0, 0, s], 0.72, 0.72, 1, 1); K.Q([s * (hx + d), a, -hz], [s * (hx + d), a, hz], [s * hx, b, hz], [s * hx, b, -hz], [s, 0, 0], 0.72, 0.72, 1, 1); } }
  M.ink(INK.timber); for (const q of [-1, 1]) { K.Q([-hx, y - 0.1, q * (hz - 0.02)], [hx, y - 0.1, q * (hz - 0.02)], [hx, H0, q * (hz - 0.02)], [-hx, H0, q * (hz - 0.02)], [0, 0, q]); K.Q([q * (hx - 0.02), y - 0.1, -hz], [q * (hx - 0.02), y - 0.1, hz], [q * (hx - 0.02), H0, hz], [q * (hx - 0.02), H0, -hz], [q, 0, 0]); }
  M.ink(INK.timber, SURF.wood, 0.08); for (const z of [hz + porch + e - 0.12, -hz - e + 0.02]) K.B(-hx - e, hx + e, H0 - 0.22, H0 + 0.02, z - 0.05, z + 0.05);
  M.ink(INK.door[2], SURF.wood, 0.1); K.B(-1.45, -0.6, y + 0.02, y + 1.6, hz, hz + 0.06); M.ink(INK.iron); if (K.fine) for (const v of [0.35, 1.3]) K.B(-1.45, -0.75, y + v, y + v + 0.05, hz + 0.05, hz + 0.075);
  M.ink(INK.thatch[1], SURF.thatch, 0.12); const rise = 1.7; M.roof(0, H0, porch / 2 - 0.1, hz + porch / 2 + e, hx + e, rise, Math.PI / 2, INK.timber2, 0.22); M.ink(INK.timber2, SURF.wood, 0.1); K.T([-hx, H0 - 0.02, hz], [hx, H0 - 0.02, hz], [0, H0 + rise * hx / (hx + e), hz], [0, 0, 1]); K.Q([-hx - e, H0 - 0.2, hz], [hx + e, H0 - 0.2, hz], [hx + e, H0 - 0.2, hz + porch + e - 0.15], [-hx - e, H0 - 0.2, hz + porch + e - 0.15], [0, -1, 0], 0.6, 0.6, 0.7, 0.7); K.B(-hx, hx, H0 - 0.2, H0, hz + porch - 0.18, hz + porch - 0.02); for (const s of [-1, 1]) K.B(s * (hx - 0.08) - 0.08, s * (hx - 0.08) + 0.08, H0 - 0.2, H0, hz, hz + porch); M.ink(INK.timber, SURF.wood, 0.1); for (const s of [-1, 1]) { K.B(s * (hx - 0.1) - 0.07, s * (hx - 0.1) + 0.07, y, H0, hz + porch - 0.16, hz + porch - 0.02); K.solid(s * (hx - 0.1) - 0.07, s * (hx - 0.1) + 0.07, y, H0, hz + porch - 0.16, hz + porch - 0.02); }
  K.solid(-hx, hx, y - 0.34, y - 0.02, -hz, hz + porch); K.solid(-hx, hx, y - 0.1, H0 + 0.1, -hz, hz); K.floor(-hx, hx, hz, hz + porch, y);
  const z0 = -hz - e - 0.1, z1 = hz + porch + e - 0.1; K.floor(-hx - e, hx + e, z0, z1, (x) => H0 + rise * (1 - Math.abs(x) / (hx + e)), true); for (const f of [0.1, 0.4, 0.7]) K.solid(-(hx + e) * (1 - f), (hx + e) * (1 - f), H0 - 0.05, H0 + rise * f - 0.02 + (f < 0.2 ? 0 : -0.1), z0, z1);
}

/* ---------------- the piece ---------------- */
function raise(g, zone) {
  const t0 = performance.now(), out = { lights: [], smokes: [] }, made = {};
  const place = (id, c, dist, extra) => {
    const M = [new Mesher(3562), new Mesher(3562)], mine = HOUSES.filter((h) => (c.id ? h.at === c : h === c.h));
    M.forEach((m, i) => { const K = plot(m, i ? null : zone, !i, i ? null : out); for (const h of mine) house(K, h); if (extra) extra(K); });
    const y = H(c.x, c.z); nearFar(g, 'farms:' + id, [c.x, y, c.z], finish(M[0], 'farms:' + id), finish(M[1], 'farms:' + id + ':far'), dist);
  };
  place('south', S, 210, south); place('west', W, 190, west); place('east', E, 200, east);
  for (const h of HOUSES.filter((q) => !q.at)) place(h.id, { h, x: h.x, z: h.z }, 150, (K) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), at = (x, z, yaw) => K.on(h.x + x * c + z * s, h.z - x * s + z * c, h.yaw + yaw); at(h.L + 2.2, 0.5, 0.3); peats(K, 1.5, 0.8, 1.1, seed(h.id)); at(-h.L - 2.4, -1, 1.3); rick(K, 1.6, 2.9, seed(h.id)); at(-1.5, 6.5, 0.2); THINGS.kale(K, 3, 3, 2); if (h.id !== 'l2') { at(2, -6, 0.1); THINGS.washing(K, seed(h.id)); } });
  /* the walls of the fields and the folds, one mesh */
  const D = new Mesher(4), fold = FOLDS.map(([x, z, r], k) => ({ h: 1.35, pts: Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 6.28319 + 1.2 + k; const q = r * (1 + 0.08 * Math.sin(a * 2 + k)); return [x + Math.sin(a) * q, z + Math.cos(a) * q]; }) }));
  const P = PADDOCK;
  dykes(D, zone, [...WALLS, { pts: box([[P.x - P.hx, P.z - P.hz], [P.x + P.hx, P.z - P.hz], [P.x + P.hx, P.z + P.hz], [P.x - P.hx, P.z + P.hz]]), h: 1.3 }], onRoad, 100);
  dykes(D, zone, YARDS.map((q) => ({ ...q, h: 0.95 })), (x, z) => YARDS.some((q) => Math.hypot(x - q.gate[0], z - q.gate[1]) < 1.7), 300);
  dykes(D, zone, fold, (x, z) => [[-655, 317, 0], [-647.5, 303, 2.4], [-657.8, 324.3, 2.6], [-650.5, 333, 2.2]].some(([a, b, r]) => Math.hypot(x - a, z - b) < r), 200);
  const dm = finish(D, 'farms:dykes'); g.add(dm);
  /* the stubble's stooks, one finish */
  const T = new Mesher(5), TK = plot(T, zone, false, null); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const x = 718 + j * 10.5 + 1.5 * roll(12, i, j) + i, z = -355 + i * 12 + j * 1.6 + 1.5 * roll(13, i, j); TK.on(x, z, 0.4 + 0.3 * roll(14, i, j)); THINGS.stook(TK, i * 7 + j); } g.add(finish(T, 'farms:stooks'));
  g.add(windowLights(out.lights));
  g.add(Object.assign(smoke(out.smokes.map((s) => ({ x: s.x, y: s.y, z: s.z, tall: 20 + 12 * s.k, wide: 2.6 + 1.5 * s.k, dark: 0.16, hot: 0 }))), { name: 'farms:smoke' }));
  if (G.fx) for (const s of out.smokes) G.fx.smokes.push({ x: s.x, y: s.y, z: s.z, k: s.k * 0.35, zone: 'ironhaven' });
  for (const h of [Horses.add({ id: 'farms:east:0', zone: 'ironhaven', keep: { box: [P.x, P.z, P.hx - 1.4, P.hz - 1.4, 0] }, x: P.x - 6, z: P.z + 3, yaw: 2.1, coat: 'bay', habit: 'graze' }), Horses.add({ id: 'farms:east:1', zone: 'ironhaven', keep: { box: [P.x, P.z, P.hx - 1.4, P.hz - 1.4, 0] }, x: P.x + 8, z: P.z - 4, yaw: 0.6, coat: 'chestnut', habit: 'curious' }), Horses.add({ id: 'farms:south:0', zone: 'ironhaven', keep: { box: [-52.3, 359.2, 0.9, 1.5, 0.65 + Math.PI] }, x: -52.3, z: 359.2, yaw: 0.65 + Math.PI, coat: 'black', habit: 'stall' })]) g.add(h.root);
  /* the three small things' chests */
  const w = (p, lx, lz) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; }, b = w(BOAT, 0.25, 0.5), c = w(CELL, 0, -0.95), n = w(GRAN, 0.85, GRAN.hz + 0.45);
  made.chests = [{ id: 'ironhaven:farms:boat', x: b[0], z: b[1], yaw: BOAT.yaw + Math.PI / 2, reach: 0 }, { id: 'ironhaven:farms:cell', x: c[0], z: c[1], yaw: CELL.yaw + Math.PI, reach: 1 }, { id: 'ironhaven:farms:granary', x: n[0], z: n[1], yaw: GRAN.yaw + Math.PI, reach: 1, small: true }];
  shelter({ id: 'farms:boat', zone: 'ironhaven', x: BOAT.x, z: BOAT.z, hx: HULL.beam * BOAT.len / 2, hz: BOAT.len * 0.36, yaw: BOAT.yaw, top: H(BOAT.x, BOAT.z) + 1.7, rise: 0.6, open: 0.7, floor: H(BOAT.x, BOAT.z) - 0.5, kind: 'wood' });
  { const q = w(GRAN, 0, GRAN.hz + GRAN.porch / 2); shelter({ id: 'farms:granary', zone: 'ironhaven', x: q[0], z: q[1], hx: GRAN.hx, hz: GRAN.porch / 2 + 0.2, yaw: GRAN.yaw, top: H(GRAN.x, GRAN.z) + GRAN.y + 1.95, rise: 1.4, open: 0.8, floor: H(GRAN.x, GRAN.z) + GRAN.y - 0.5, kind: 'thatch' }); }
  made.ms = Math.round(performance.now() - t0); return made;
}
/* what a region built hands over its chests by is the top of what `build` answers, and Ironhaven's answers by piece: these are moved up there before the game reads it (`G.on('built')`, game/play.js) */
G.on('built', (id, out) => { if (id === 'ironhaven' && out && out.farms && out.farms.chests) out.chests = [...(out.chests || []), ...out.farms.chests]; });

export const FARMS = {
  id: 'farms', order: 12, build: raise,
  paint(bare, stroke, crops) {
    const L = (pts) => pts.map(([x, z]) => ({ x, z }));
    /* nothing strewn or grown wild where there are houses: too faint an earth to see */
    for (const [pts, w] of [[[[-88, 384], [-40, 384], [44, 388], [44, 424]], 46], [[[-20, 408], [30, 420]], 40], [[[60, 366], [112, 362]], 24], [[[-196, 350], [-130, 356]], 44], [[[524, -240], [566, -266]], 26], [[[-30, 430], [36, 436]], 36], [[[-600, 290], [-640, 285], [-660, 325], [-604, 325]], 46], [[[482, -296], [560, -296]], 52], [[[490, -268], [540, -270]], 30], [[[596, -258], [628, -258]], 30], ...HOUSES.filter((h) => !h.at).map((h) => [[[h.x - 6, h.z], [h.x + 6, h.z]], 24])]) stroke(L(pts), w, '#0a0000', 4);
    for (const t of TRACKS) { stroke(L(t.pts), t.w, '#600000', 2.2); stroke(L(t.pts), t.w * 0.45, '#780000', 0.8); }
    for (const [pts, w] of [[[[-66, 366], [-52, 380], [-46, 388]], 13], [[[-86, 379], [-74, 390]], 14], [[[8, 393], [20, 393]], 9], [[[522, -274], [526, -318]], 17], [[[500, -299], [522, -299]], 9], [[[-640, 308], [-616, 306]], 8]]) stroke(L(pts), w, '#5a0000', 3);
    /* and trodden before every door */
    for (const h of HOUSES) { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), d = h.W + 1.3, l = h.L * 0.72, at = (x) => [h.x + x * c + d * s, h.z - x * s + d * c]; stroke(L([at(-l), at(l)]), 3.4, '#780000', 1.4); }
    for (const [x, z, r] of FOLDS) stroke(L([[x - 1, z], [x + 1, z]]), r * 1.7, '#4c0000', 4);
    { const c = [752, -328]; stroke(L([[c[0] - 24, c[1] - 4], [c[0] + 24, c[1] + 4]]), 54, '#580000', 1.5); }
    for (const P of CROPS) crops(P);
  },
  jumps({ facing, leaper, S: st }) {
    const legs = () => { leaper(200); st.c.glide = true; };
    return {
      'ironhaven-farms': { name: 'The hamlet by the causeway', what: 'A clear morning among the houses at the south end of the bridge into Ironhaven: a bent lane between low stone houses under thatch and turf, pens and carts by the road, boats drawn up on the shore, and the city across the water. Every door is shut; the people are indoors. Something is kept under an upturned boat on the shore. You have the great jump and the glide.', hour: 9, zone: 'ironhaven', say: 'Walk down the lane to the shore. A boat stands upside down on posts at its far end.', at: facing(-9, 440, -6, 380), setup: legs },
      'ironhaven-westfarm': { name: 'The sheep farm west of the lake', what: 'A clear morning on the old road west of the lake: four long low houses, stacks of peat and hay, and round stone folds behind them. There are no sheep yet. An old round stone hut stands beyond the folds with something in it. You have the great jump and the glide.', hour: 9.4, zone: 'ironhaven', say: 'Go through to the folds. The round stone hut behind them is older than the farm.', at: facing(-571, 298, -612, 294), setup: legs },
      'ironhaven-eastfarm': { name: 'The great farm east of the city', what: 'A clear morning on the road east of Ironhaven, at the way into a big farm: a slate-roofed house, a great stone barn, a round kiln with smoke at its top, and a small store on stone legs in the yard. Two horses are in the paddock by the road. You have the great jump and the glide.', hour: 9.4, zone: 'ironhaven', say: 'Into the yard. A little store stands on stone legs beside a cart: jump up to its porch.', at: facing(527, -237, 524, -290), setup: legs },
    };
  },
};
for (const [p, side] of [[S, 's'], [W, 'w'], [E, 'e']]) mapMark('ironhaven', p.name, p.x, p.z, 'post', { side, small: true, at: p === S ? 'at Causeway End' : p === W ? 'at the Folds' : 'at Kiln Farm', near: 75 });
