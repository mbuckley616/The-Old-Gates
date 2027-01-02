/* global THREE */
/* Ironhaven: the room to rent, up under the roof of the inn in Low Town (backlog 5.4; Session 3599). The row is
   `ironhaven-rooms.js`'s and the house `ironhaven-lowtown-inn.js`'s, and this keeps to it: the frame is the inn's own (its
   middle at the origin, x east, z south, the ground floor at 0), and every window, the bay and the west stack are where the
   outside has them. It is the storey over the chamber over the carriage arch, which nothing had been built in.

     the way in   a door at the north-west corner of the inn's gallery, and behind it a stair of eighteen steps going up
                  west between the chamber's back wall and the yard, under two windows
     the room     x -15.2 to -4.6 and the whole depth of the house, its floor at 8.4, open to the collars at 12.9: a bed under
                  the window that looks over the yard and the old town to the mountains (`…-loft-view.js`), the chest at its foot,
                  a hearth on the back of the inn's west stack, a table, and the south bay over the street with a seat in it.
                  On the west wall pegs and a post show the best of what the chest holds (`…-loft-kept.js`)

   WHOSE IT IS is game/lodging.js's: `iron-room`, by the week. The board is by the keys at the inn's desk; the same paper is
   offered at the locked door, and lies on the room's own table. Its bed is the rest point `iron-room` (world/beds.js).
   Nobody speaks. Every number is a first guess but the house's own, and every word on the screen is a plain draft */
import { SURF, Mesher } from './kit.js';
import { cityY } from './ironhaven.js';
import { G, say } from '../game/ctx.js';
import { earn, give, foundRest } from '../game/state.js';
import { W } from './ironhaven-rooms-kit.js';
import { Joiner } from './ironhaven-rooms-joinery.js';
import { breast, baluster, newel } from './ironhaven-rooms-inn.js';
import { BED } from './ironhaven-rooms-loft-bed.js';
import { View } from './ironhaven-rooms-loft-view.js';
import { Kept } from './ironhaven-rooms-loft-kept.js';
import { buildChest, HINGE } from './chests.js';
import { paid, lapsed, daysLine, payRent, stow } from '../game/lodging.js';

const ID = 'iron-room', Y = () => cityY(57, -113) + 0.12;
export const LOFT_AT = { x0: -15.2, x1: -4.6, z: 5.5, low: 4.8, y: 8.4, eaves: 11.8, collar: 12.9, slope: (18 - 11.8) / 5.5, bay: [-10, -4.6, 6.55, 11.5], well: [-11.2, -3.6], n: 18 };
const R = LOFT_AT, F = R.y, [WX, WZ] = R.well, LAND = -5.6, GO = (LAND - WX) / R.n, RI = (F - R.low) / R.n;
const ZC = R.z - (R.collar - R.eaves) / R.slope;   /* how far from the ridge the slopes meet the collars' boards */
const CHEST = [BED.x, F, BED.z + BED.hz + 0.46], DOOR_IN = { x: -3.75, z: -4.2, y: 4.8 };
const NORTH = [-13.1, -9.7, -6.3].map((x) => [x - 0.62, x + 0.62, 9.25, 11]), SOUTH = [[-13.82, -12.58, 9.25, 11]], BAY = [-9.3, -4.75, 9.15, 11.1];
const stepY = (x) => (x >= LAND ? R.low : Math.min(F, R.low + RI * Math.ceil((LAND - x) / GO - 1e-6)));
const SHOW = { lay: [[R.x0 + 0.16, F + 2.3, -1.15], [R.x0 + 0.16, F + 1.98, -1.15], [R.x0 + 0.16, F + 1.66, -1.15], [R.x0 + 0.16, F + 1.34, -1.15]], stand: [[R.x0 + 0.2, F + 1.62, 0.15], [R.x0 + 0.2, F + 1.62, 0.55]], shields: [[R.x0 + 0.2, F + 1.85, 1.35], [R.x0 + 0.2, F + 1.05, 1.35]], post: [R.x0 + 0.62, F + 0.1, 2.6], gloves: [R.x0 + 0.13, F + 0.55, 3.4] };

let lid = null, heap = null, hung = null, view = null, open = 0, want = 0, fresh = true, asked = false;

function* build(g, zone) {
  const K = new Joiner(zone, 3599);
  K.lit([{ x: -6, y: F + 0.7, z: -1.6, r: 3.4 }, { x: -13.1, y: F + 1.8, z: -5, r: 2.6 }, { x: -7.3, y: F + 1.8, z: 5.6, r: 3.4 }, { x: -13.2, y: F + 1.8, z: 5, r: 2.2 }, { x: -9.8, y: F + 2.5, z: 1.2, r: 3.6 }, { x: -8, y: 9.8, z: -5, r: 2.6 }, { x: -5.4, y: 6.4, z: -4.6, r: 1.6 }], 0.55);
  shell(K); floors(K); yield; timbers(K); stairs(K); hearth(K); bed(K); yield; sitting(K); walls(K); solids(K, zone);
  const out = K.done(g, ID); yield; chest(g, zone, K); view = new View(g, [-12, F + 1.7, -6], [57 - 12, Y() + F + 1.7, -107 - 6]);
  const rent = () => G.Panels.open('rent', { id: ID });
  out.spots = [
    { id: 'iron-room:chest', x: CHEST[0], z: CHEST[2] + 0.85, y: F, r: 1.35, label: 'Open your chest', act: (q, play) => { if (asked) return; asked = true; want = 1; say('chest', G.player.pos); play.after(0.45, () => { asked = false; if (G.zone === ID && !G.player.dead) G.Panels.open('store', { id: ID }); else want = 0; }); } },
    { id: 'iron-room:bill', x: -7.7, z: 3.55, y: F, r: 1.3, trade: { only: true }, when() { this.label = 'The rent: ' + (paid(ID) ? daysLine(ID) : 'it has run out'); return true; }, label: 'The rent', act: rent },
    { id: 'iron-room:unpaid', x: BED.x + 1.35, z: BED.z + 0.3, y: F, r: 1.5, when: () => !paid(ID), label: 'Pay the rent to sleep here', act: rent },
  ];
  return out;
}
G.on('panel', (name) => { if (name !== 'store') want = 0; });

function shell(K0) {
  const [bx0, bx1, bz, by] = R.bay;
  K0.shellOf((K) => {
    const lime = () => K.ink(W.lime, SURF.plaster, 0);
    /* a gable's middle part, from the eaves to the collars, narrowing with the roof */
    const gable = () => { const n = 2; for (let i = 0; i < n; i++) { const y0 = R.eaves + (R.collar - R.eaves) * i / n, y1 = R.eaves + (R.collar - R.eaves) * (i + 1) / n, a = R.z + (ZC - R.z) * i / n, b = R.z + (ZC - R.z) * (i + 1) / n, c = 8; for (let k = 0; k < c; k++) { const L = (h, t) => -h + 2 * h * t / c; K.Q([L(a, k), y0, 0], [L(a, k + 1), y0, 0], [L(b, k + 1), y1, 0], [L(b, k), y1, 0], [0, 0, 1]); } } };
    lime(); K.wall(R.x0, WX, F, R.eaves, -R.z, 1, [NORTH[0]]); K.wall(WX, R.x1, R.low, R.eaves, -R.z, 1, NORTH.slice(1));
    K.wall(R.x0, R.x1, F, R.eaves, R.z, -1, [...SOUTH, [bx0, bx1, F, by, true]]); K.wall(bx0, bx1, F, by, bz, -1, [BAY], 0.35); for (const [x, d] of [[bx0, 1], [bx1, -1]]) K.sheet([x, F, R.z], [0, 0, bz - R.z], [0, by - F, 0], [d, 0, 0]); K.ink(W.board2, SURF.wood, 0).sheet([bx0, by, 5.0], [bx1 - bx0, 0, 0], [0, 0, bz - 5.0], [0, -1, 0]);
    lime(); K.at(R.x0, 0, 0, Math.PI / 2); K.wall(-R.z, R.z, F, R.eaves, 0, 1); gable(); K.at(R.x1, 0, 0, -Math.PI / 2); K.wall(-R.z, WZ, R.low, F, 0, 1, []); K.wall(-R.z, R.z, F, R.eaves, 0, 1); gable(); K.at(0, 0, 0);
    /* the stair's inner side, under the room's floor */
    K.wall(WX, R.x1, R.low, F - 0.02, WZ, -1, [], 0.15);
    /* the roof's two slopes and the boards laid over the collars */
    K.ink(W.board2, SURF.wood, 0); for (const e of [-1, 1]) K.sheet([R.x0, R.eaves, e * R.z], [R.x1 - R.x0, 0, 0], [0, R.collar - R.eaves, e * (ZC - R.z)], [0, -1, -e]);
    K.boards(R.x0, R.x1, -ZC - 0.04, ZC + 0.04, R.collar - 0.02, 0.3, 'x', [W.board2, W.oak3, W.board], -1);
  });
  /* the glass: the north windows have only their leads, and are looked out of; the two on the street are old glass, as the inn's are */
  const K = K0, panes = K.P; K.P = new Mesher(1); K.at(0, 0, 0); for (const w of NORTH) K.window(w, -R.z, 1); K.P = panes; K.at(0, 0, 0);
  const STAINED = [0xb03a24, 0xc8902c, 0x3a5a9a]; for (const w of SOUTH) K.window(w, R.z, -1, { badge: STAINED }); K.window(BAY, R.bay[2], -1, { lights: 5, th: 0.35, badge: STAINED });
}

function floors(K) {
  const [bx0, bx1, bz] = R.bay, inks = [W.board, W.oak3, W.board3];
  K.boards(R.x0, WX, -R.z, WZ, F, 0.26, 'x', inks); K.boards(R.x0, R.x1, WZ, R.z, F, 0.26, 'x', inks); K.boards(bx0, bx1, R.z, bz, F, 0.26, 'x', inks); K.boards(LAND, R.x1, -R.z, WZ, R.low, 0.26, 'x', inks);
  /* the edge of the floor over the stair */
  K.ink(W.oak, SURF.wood, 0.05); K.b(WX, R.x1, F - 0.3, F + 0.015, WZ - 0.06, WZ + 0.06); K.b(WX - 0.06, WX + 0.03, F - 0.3, F + 0.015, -R.z, WZ);
}

function timbers(K) {
  const oak = (h = W.oak) => K.ink(h, SURF.wood, 0.05), sl = (z) => R.eaves + (R.z - Math.abs(z)) * R.slope, xs = [R.x0 + 0.12, -11.9, -8.6, R.x1 - 0.12];
  for (const x of xs) {
    oak(); for (const e of [-1, 1]) { const over = e > 0 && x > R.bay[0] && x < R.bay[1] - 0.2, foot = over ? R.bay[3] : e < 0 && x > WX ? R.low : F; K.b(x - 0.11, x + 0.11, foot, R.eaves, Math.min(e * R.z, e * (R.z - 0.14)), Math.max(e * R.z, e * (R.z - 0.14)));
      K.beam([x, R.eaves - 0.05, e * (R.z - 0.02)], [x, sl(ZC) - 0.1, e * ZC], 0.2, 0.2); if (!over) K.bend([[x, F + 1.95, e * (R.z - 0.12)], [x, F + 2.75, e * (R.z - 0.3)], [x, F + 3.55, e * (R.z - 0.85)], [x, R.collar - 0.3, e * (R.z - 1.75)]], 0.16, 0.18); }
    K.beam([x, R.collar - 0.14, -ZC], [x, R.collar - 0.14, ZC], 0.22, 0.26);
  }
  for (const e of [-1, 1]) { K.beam([R.x0, R.eaves - 0.08, e * (R.z - 0.07)], [R.x1, R.eaves - 0.08, e * (R.z - 0.07)], 0.16, 0.24); for (let x = R.x0 + 0.6; x < R.x1; x += 0.66) K.beam([x, R.eaves, e * (R.z - 0.02)], [x, R.collar, e * ZC], 0.08, 0.08); }
  for (const x of [R.x0 + 0.04, R.x1 - 0.04]) K.beam([x, R.eaves, -R.z], [x, R.eaves, R.z], 0.12, 0.2);
  K.beam([R.x0, R.collar - 0.32, 0], [R.x1, R.collar - 0.32, 0], 0.24, 0.26); const [bx0, bx1] = R.bay; oak(); K.beam([bx0, R.bay[3] - 0.02, R.z - 0.08], [bx1, R.bay[3] - 0.02, R.z - 0.08], 0.22, 0.24); K.b(bx0 - 0.1, bx0 + 0.08, F, R.bay[3], R.z - 0.16, R.z + 0.02);
}

function stairs(K) {
  const z0 = -R.z, z1 = WZ - 0.06;
  for (let i = 0; i < R.n; i++) { const xa = LAND - GO * i, xb = xa - GO, y = R.low + RI * (i + 1); K.ink(i % 2 ? W.board3 : W.board, SURF.wood, 0.06); K.b(xb - 0.02, xa + 0.03, y - 0.05, y, z0, z1); K.ink(W.oak3, SURF.wood, 0.06); K.b(xb, xa, y - RI, y - 0.05, z0, z1, 0.7, 3); }
  /* a rope to climb by along its wall, and the rail round the well above */
  K.ink(W.oak3, SURF.wood, 0.03).beam([LAND + 0.2, R.low + 0.95, -R.z + 0.1], [WX, F + 0.95, -R.z + 0.1], 0.06, 0.07);
  const n = 34; for (let i = 0; i < n; i++) baluster(K, WX + 0.2 + (R.x1 - WX - 0.3) * (i + 0.5) / n, F + 0.1, WZ, 0.86); K.ink(W.oak3, SURF.wood, 0.03).beam([WX, F + 1.0, WZ], [R.x1, F + 1.0, WZ], 0.12, 0.08).beam([WX, F + 0.07, WZ], [R.x1, F + 0.07, WZ], 0.1, 0.08);
  newel(K, WX + 0.02, F, WZ, 1.12, true); newel(K, -7.9, F, WZ, 1.08, false); newel(K, R.x1 - 0.1, F, WZ, 1.08, false);
  /* the door at its foot, shut behind you */
  K.at(R.x1, 0, 0, -Math.PI / 2); K.door(-4.2, R.low, 0, 0.5, 2.1); K.at(0, 0, 0); K.lantern(-6.6, 8.6, -4.55, R.collar - 0.02 - 8.6 - 0.374, 0.85); K.glows.push({ x: -6.6, y: 8.7, z: -4.55, r: 0.35, reach: 6 });
}

function hearth(K) {
  const { M } = K, y = F + 1.63;
  K.at(R.x1, 0, -1.6, -Math.PI / 2); breast(K, 1.15, 0.75, R.collar, 0.62, 1.05, 0.5, F, -0.03);
  for (const x of [-0.95, 0.95]) K.candle(x, y, 0.92, 0.2); K.jug(0.55, y, 0.9, W.blue); K.plate(-0.45, y, 0.92); K.mug(0.2, y, 0.95); K.picture(0, F + 2.5, 0.72, 0.62, 0.45, [0x243240, 0x4c6474, 0xa8a48c, 0xd0b078]);
  /* logs by it, the irons, a copper of water */
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { M.ink([0x4a3626, 0x3e2d20, 0x55402c][(i + r) % 3], SURF.wood, 0.1); M.log(1.55 + r * 0.08 + i * 0.19, 0.1 + r * 0.17 + F, 0.42, 0.09, 0.34, 7, Math.PI / 2); } K.solid(1.42, 2.22, F, F + 0.55, 0.06, 0.78);
  M.ink(W.iron, SURF.plain, 0.02); for (let i = 0; i < 3; i++) K.beam([-1.0 - i * 0.1, F + 0.08, 0.86], [-1.02 - i * 0.1, F + 1.0, 0.76], 0.018, 0.018); K.at(0, 0, 0);
}

function bed(K) {
  const { M } = K, B = BED, x0 = B.x - B.hx, x1 = B.x + B.hx, z0 = B.z - B.hz, z1 = B.z + B.hz;
  K.at(0, F, 0);
  /* four posts, a low head under the sill, a panelled foot; the tick, a coverlet turned down over the sheet, two pillows, a fur across the end */
  K.ink(W.oak, SURF.wood, 0.05); for (const x of [x0, x1]) { K.b(x - 0.05, x + 0.05, 0, 0.98, z0 - 0.04, z0 + 0.06); K.b(x - 0.05, x + 0.05, 0, 0.9, z1 - 0.05, z1 + 0.05); K.b(x - 0.035, x + 0.035, 0.26, 0.46, z0, z1); for (const [z, h] of [[z0 + 0.01, 0.98], [z1, 0.9]]) M.ink(W.oak3, SURF.wood, 0.03).drum(x, h, z, 0.045, 0.085, 0.06, 8, false).drum(x, h + 0.06, z, 0.085, 0.02, 0.09, 8); K.ink(W.oak, SURF.wood, 0.05); }
  K.b(x0, x1, 0.2, 0.84, z0 - 0.02, z0 + 0.03); K.b(x0, x1, 0.18, 0.78, z1 - 0.03, z1 + 0.02); K.ink(W.oak3, SURF.wood, 0.04); for (let i = 0; i < 3; i++) K.b(x0 + 0.1 + i * 0.5, x0 + 0.54 + i * 0.5, 0.3, 0.7, z1 + 0.02, z1 + 0.035);
  K.ink(W.cream, SURF.cloth, 0.02); K.b(x0 + 0.05, x1 - 0.05, 0.42, 0.66, z0 + 0.05, z1 - 0.05); K.ink(W.blue, SURF.cloth, 0.03); K.b(x0 - 0.045, x1 + 0.045, 0.46, B.top, z0 + 0.72, z1 - 0.05); K.ink(W.cream, SURF.cloth, 0.02); K.b(x0 - 0.05, x1 + 0.05, 0.5, B.top + 0.015, z0 + 0.58, z0 + 0.76); K.ink(W.gold, SURF.cloth, 0.02); K.b(x0 - 0.05, x1 + 0.05, 0.48, B.top + 0.006, z0 + 0.84, z0 + 0.9);
  M.ink(0x6e5a44, SURF.thatch, 0.14); K.b(x0 - 0.06, x1 + 0.06, 0.52, B.top + 0.03, z1 - 0.62, z1 - 0.12); K.ink(0xd8d0bc, SURF.cloth, 0.02); for (const e of [-1, 1]) K.b(B.x + e * 0.38 - 0.32, B.x + e * 0.38 + 0.32, 0.64, 0.78, z0 + 0.12, z0 + 0.52);
  K.top(x0, x1, B.top, z0, z1); K.solid(x0, x1, 0, 0.88, z1 - 0.05, z1 + 0.05); K.solid(x0, x1, 0, 0.96, z0 - 0.05, z0 + 0.05);
  /* curtains to its window, drawn back */
  K.ink(W.iron, SURF.plain, 0.02).beam([-14.25, 2.78, -5.3], [-11.95, 2.78, -5.3], 0.03, 0.03); for (const [x, d] of [[-14.15, 1], [-12.05, -1]]) for (let i = 0; i < 5; i++) { K.ink(i % 2 ? W.crimson : 0x6a1816, SURF.cloth, 0.02); const a = x + d * i * 0.07, b = a + d * 0.07; K.b(Math.min(a, b), Math.max(a, b), 0.98, 2.76, -5.36 - (i % 2) * 0.03, -5.27 + (i % 2) * 0.025); }
  /* a candle and a book by the head, a rug to put your feet on */
  K.table(-14.55, -4.95, 0.26, 0.26, 0.66, { trestle: false }); K.candle(-14.68, 0.66, -5.05, 0.18); K.book(-14.45, 0.66, -4.86, 0.3, W.green); K.rug(-13.1, -1.62, 1.05, 0.7, W.crimson); K.boots(-14.25, 0, -3.6, 0.2);
  K.at(0, 0, 0);
}

function sitting(K) {
  const { M } = K, [bx0, bx1, bz] = R.bay; K.at(0, F, 0);
  /* by the fire: a rug, a deep chair, a stool for the feet and a small table with a bottle */
  K.rug(-7.35, -1.35, 0.95, 1.35, W.green, W.gold); K.chair(-8.05, -1.0, Math.PI / 2 + 0.25, { arms: true }); K.stool(-7.05, -0.75, 0.38, 0.2); K.table(-8.05, -2.15, 0.27, 0.27, 0.56, { trestle: false }); K.bottle(-8.15, 0.56, -2.2); K.mug(-7.95, 0.56, -2.08); K.book(-8.0, 0.56, -2.32, 1.2, W.crimson);
  /* the table in the light of the bay: the house's bill on it, supper laid, two chairs */
  K.table(-7.3, 4.35, 0.95, 0.46, 0.76, { trestle: false }); K.chair(-7.75, 3.6, 0); K.chair(-6.05, 4.35, -Math.PI / 2); K.candle(-7.2, 0.76, 4.5, 0.24); K.candle(-7.08, 0.76, 4.6, 0.17); K.plate(-6.65, 0.76, 4.3, 1); K.plate(-6.75, 0.76, 4.62, 2); K.mug(-6.95, 0.76, 4.18); K.jug(-7.9, 0.76, 4.65, W.pewter); M.ink(W.cream, SURF.plain, 0.01).box(-7.72, 0.765, 4.18, 0.13, 0.004, 0.17, 0.12); M.ink(0x5a4c3a, SURF.plain, 0); for (let i = 0; i < 5; i++) K.b(-7.8, -7.66 + (i % 2) * 0.04, 0.7695, 0.7705, 4.06 + i * 0.045, 4.068 + i * 0.045); M.ink(W.crimson, SURF.plain, 0).drum(-7.66, 0.769, 4.3, 0.022, 0.018, 0.008, 9);
  /* the bay's seat, its cushions, curtains */
  K.ink(W.oak, SURF.wood, 0.06); K.b(bx0 + 0.05, bx1 - 0.05, 0, 0.4, 6.08, bz); K.ink(W.crimson, SURF.cloth, 0.05); for (let i = 0; i < 4; i++) K.b(bx0 + 0.1 + i * 1.31, bx0 + 1.36 + i * 1.31, 0.4, 0.5, 6.1, bz - 0.04); K.ink(W.gold, SURF.cloth, 0.04); for (const x of [-9.6, -5.05]) K.b(x - 0.2, x + 0.2, 0.5, 0.8, bz - 0.2, bz - 0.06); K.top(bx0 + 0.05, bx1 - 0.05, 0.5, 6.08, bz);
  for (const [x, d] of [[bx0 + 0.12, 1], [bx1 - 0.05, -1]]) for (let i = 0; i < 6; i++) { K.ink(i % 2 ? W.blue : 0x1c2f49, SURF.cloth, 0.02); const a = x + d * i * 0.075, b = a + d * 0.075; K.b(Math.min(a, b), Math.max(a, b), 0.05, 2.95, 5.36 - (i % 2) * 0.04, 5.43 + (i % 2) * 0.03); }
  /* a second chair to the fire, for whoever comes; the great rug in the middle, a settle on it with its back to the bed's end of the room */
  K.chair(-6.35, 0.55, Math.PI - 0.35, { arms: true, ink: W.green }); K.rug(-11.0, 1.35, 1.75, 1.3, W.crimson, W.gold); K.table(-11.0, 1.35, 0.62, 0.4, 0.5, { trestle: false }); K.open(-11.15, 0.5, 1.35, 0.25); K.candle(-10.62, 0.5, 1.22, 0.16); K.bottle(-10.72, 0.5, 1.56); K.settle(-11.0, 2.55, Math.PI, 0.95, 1.3);
  /* a lantern over the middle of the floor */
  K.at(0, 0, 0); K.lantern(-10.4, F + 2.45, 1.0, R.collar - 0.02 - F - 2.45 - 0.462, 1.05); K.glows.push({ x: -10.4, y: F + 2.5, z: 1.0, r: 0.55, reach: 9 });
  K.glows.push({ x: -7.15, y: F + 1.2, z: 4.4, r: 0.35, reach: 5.5 });
}

function walls(K) {
  const { M } = K;
  /* panels to the elbow, on every wall that has the room for them */
  const dado = (a, b) => { const n = Math.max(1, Math.round((b - a) / 0.6)); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; K.ink(W.oak2, SURF.wood, 0); K.sheet([p, F, 0.02], [q - p, 0, 0], [0, 0.8, 0], [0, 0, 1], 0.7); K.ink(W.oak, SURF.wood, 0.06); K.b(p - 0.035, p + 0.035, F, F + 0.8, 0, 0.05); K.b(p, q, F, F + 0.15, 0, 0.055); K.b(p, q, F + 0.7, F + 0.8, 0, 0.055); } K.ink(W.oak3, SURF.wood, 0.03); K.b(a, b, F + 0.8, F + 0.85, 0, 0.09); };
  K.at(R.x0, 0, 0, Math.PI / 2); dado(-R.z, R.z);
  /* west: the boards the pegs are in, a pair to each thing that is laid across them, hooks for two shields, and the post */
  K.ink(W.oak3, SURF.wood, 0.05); for (const z of [-0.6, -1.7]) K.b(-z - 0.07, -z + 0.07, F + 1.1, F + 2.5, 0, 0.05); K.b(-0.85, 0.08, F + 2.42, F + 2.52, 0, 0.05); K.b(-1.6, -1.1, F + 2.2, F + 2.3, 0, 0.05); K.b(-1.6, -1.1, F + 1.4, F + 1.5, 0, 0.05);
  M.ink(W.brass, SURF.plain, 0.02); for (const q of SHOW.lay) for (const z of [-0.6, -1.7]) K.b(-z - 0.015, -z + 0.015, q[1] - 0.07, q[1] - 0.04, 0.05, 0.2); for (const q of SHOW.stand) K.b(-q[2] - 0.05, -q[2] + 0.05, F + 2.44, F + 2.46, 0.05, 0.16); for (const q of SHOW.shields) K.b(-1.37, -1.33, q[1] + 0.38, q[1] + 0.4, 0.05, 0.14);
  { const z = -SHOW.gloves[2]; K.ink(W.oak3, SURF.wood, 0.05); K.b(z - 0.24, z + 0.24, F + 1.68, F + 1.77, 0, 0.05); M.ink(W.brass, SURF.plain, 0.02); for (const e of [-0.09, 0.09]) K.b(z + e - 0.012, z + e + 0.012, F + 1.63, F + 1.66, 0.05, 0.19); }
  { const [px, , pz] = SHOW.post; K.at(px, F, pz); M.ink(W.oak, SURF.wood, 0.05).drum(0, 0, 0, 0.26, 0.22, 0.08, 10); K.b(-0.035, 0.035, 0.08, 1.62, -0.035, 0.035); K.b(-0.03, 0.03, 1.36, 1.42, -0.2, 0.2); M.ink(W.oak3, SURF.wood, 0.03).drum(0, 1.62, 0, 0.05, 0.085, 0.07, 9).drum(0, 1.69, 0, 0.085, 0.05, 0.1, 9); K.round(0, 0, 0.24, 0, 1.75); }
  /* a hanging over by the washstand, a picture by the bed */
  K.at(R.x0, 0, 0, Math.PI / 2); K.banner(-4.35, F + 3.0, 0.08, 0.62, 1.75, W.blue); K.picture(3.55, F + 1.75, 0, 0.62, 0.44, [0x20303a, 0x3f5a62, 0x86907c, 0xc8a870]);
  /* the south-west corner: the washstand under its window, a press for clothes */
  K.at(0, F, 0); K.table(-13.2, 5.16, 0.52, 0.27, 0.8, { trestle: false }); M.ink(W.cream, SURF.plain, 0.02).drum(-13.3, 0.8, 5.16, 0.1, 0.21, 0.1, 14, false).drum(-13.3, 0.82, 5.16, 0.17, 0.17, 0.02, 14); K.jug(-12.9, 0.8, 5.2, W.cream); K.bucket(-14.3, 0, 5.05, 0.17, 0.3, true);
  { K.at(-11.15, F, R.z, Math.PI); K.ink(W.oak, SURF.wood, 0.05); K.b(-0.8, 0.8, 0, 2.2, 0, 0.55); K.ink(W.oak3, SURF.wood, 0.04); K.b(-0.88, 0.88, 2.2, 2.32, 0, 0.62); K.b(-0.88, 0.88, 0, 0.14, 0, 0.62); for (const x of [-0.4, 0.4]) { K.b(x - 0.33, x + 0.33, 0.28, 1.1, 0.55, 0.575); K.b(x - 0.33, x + 0.33, 1.25, 2.06, 0.55, 0.575); } M.ink(W.brass, SURF.plain, 0.02).box(-0.06, 1.16, 0.59, 0.02, 0.05, 0.02).box(0.06, 1.16, 0.59, 0.02, 0.05, 0.02); K.solid(-0.88, 0.88, 0, 2.32, 0, 0.6); K.basket(0.3, 2.32, 0.32, 0.2, 0.2); }
  /* east, south of the fire: books, and pegs with a cloak on them */
  K.at(R.x1, 0, 0, -Math.PI / 2); dado(-0.4, 4.9); K.shelves(1.0, 2.9, 0, 0.26, [F + 1.35, F + 1.8, F + 2.25], 0.08, (x, y, z, i) => { const t = M.rnd(); if (t < 0.8) { const h = 0.2 + 0.1 * M.rnd(); K.ink([W.crimson, W.green, W.leather, W.blue, W.gold, W.oak3][(M.rnd() * 6) | 0], SURF.plain, 0.05); K.b(x - 0.03, x + 0.03, y, y + h, z - 0.09, z + 0.08); } else if (t < 0.9 && i % 5 === 0) K.jug(x, y, z, W.clay); });
  K.ink(W.oak3, SURF.wood); K.b(3.4, 4.6, F + 1.75, F + 1.82, 0, 0.06); M.ink(W.iron, SURF.plain, 0); for (let i = 0; i < 4; i++) M.box(3.55 + i * 0.3, F + 1.73, 0.1, 0.012, 0.035, 0.05); M.ink(0x3a4436, SURF.cloth, 0.06); K.b(3.7, 4.02, F + 0.75, F + 1.72, 0.05, 0.16); K.bench(4.0, 0.3, 0.6);   /* (its own frame is the wall's) */
  K.at(0, 0, 0);
}

/* the chest at the bed's foot: gilt and green, its lid on a hinge of its own, and a heap in it while it holds anything */
function chest(g, zone, K) {
  const [x, y, z] = CHEST, [body, top] = buildChest('gilt'), root = new THREE.Group(); root.name = 'iron-room:chest'; root.position.set(x, y, z); root.rotation.y = Math.PI; lid = top; lid.position.set(...HINGE); root.add(body, lid);
  const M = new Mesher(41); M.at(0, 0, 0); for (let i = 0; i < 9; i++) { M.ink([0x6a1816, 0x243a5c, 0x7a6040, 0x5a5a52, 0x8a7a5a][i % 5], SURF.cloth, 0.08); M.drum(-0.34 + (i % 5) * 0.17, 0.1, i < 5 ? -0.1 : 0.11, 0.1, 0.05, 0.1 + 0.05 * (i % 3), 7); } M.ink(0xb8922f, SURF.plain, 0.03).drum(0.2, 0.24, 0.02, 0.05, 0.035, 0.12, 8).box(-0.12, 0.27, 0.0, 0.16, 0.012, 0.02, 0.5);
  heap = M.mesh('iron-room:heap'); root.add(heap); g.add(root); zone.box(x, z, 0.52, 0.32, 0, y, y + 0.55); zone.floor(x, z, 0.5, 0.3, 0, y + 0.58, true);
  hung = new Kept(g, ID, SHOW, heap); hung.hang();
}

function solids(K, zone) {
  const s = (...a) => K.solid(...a), [bx0, bx1, bz, by] = R.bay;
  s(R.x0 - 1, R.x1 + 1, R.low - 1, 18, -R.z - 0.6, -R.z); s(R.x0 - 0.6, R.x0, R.low, 18, -R.z - 1, R.z + 1); s(R.x1, R.x1 + 0.6, R.low - 1, 18, -R.z - 1, R.z + 1.6);
  s(R.x0 - 1, bx0, F - 0.3, 18, R.z, R.z + 0.6); s(bx0 - 0.6, bx0, F - 0.3, 18, R.z, 7.1); s(bx0, bx1 + 0.4, F - 0.3, 18, bz - 0.03, 7.1); s(bx0, bx1, by, 18, R.z, bz);
  s(WX, R.x1, R.low - 1, F - 0.06, WZ - 0.06, WZ + 0.2);   /* the stair's inner wall */
  const deck = (x0, x1, z0, z1, y) => { zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y, true); s(x0, x1, y - 0.28, y - 0.06, z0, z1); };
  deck(R.x0, WX, -R.z, WZ, F); deck(R.x0, R.x1, WZ, R.z, F); deck(bx0, bx1, R.z, bz, F); deck(LAND, R.x1, -R.z, WZ, R.low);
  const f = zone.floor((LAND + WX) / 2, (-R.z + WZ) / 2, (LAND - WX) / 2, (WZ + R.z) / 2, 0, (lx) => { const x = (LAND + WX) / 2 + lx; return R.low + (F - R.low) * Math.min(1, Math.max(0, (LAND - x) / (LAND - WX))); }); f.stair = true;
  for (let i = 0; i < R.n; i++) { const xa = LAND - GO * i; if (stepY(xa - GO) - R.low > 0.6) s(xa - GO, xa, R.low, stepY(xa - 0.01) - 0.3, -R.z, WZ); }
  s(WX - 0.06, R.x1, F - 0.1, F + 1.04, WZ - 0.06, WZ + 0.06);   /* the rail */
}

const inIt = { x: -5.15, z: -4.55, yaw: Math.PI / 2, y: R.low, name: 'Your Room at the Inn' };
export const LOFT = {
  id: ID, name: 'Your Room at the Inn', within: 'Within the inn in Low Town, in the room you rent',
  get door() { return { x: 60.2, z: -100.55, y: Y(), yaw: Math.PI }; },   /* the inn's own door on the street (the map, and roads) */
  stand: [inIt.x, inIt.z, inIt.yaw, inIt.y], sun: true, climb: true, air: 0.4, step: 'step_wood',
  roof: (x, z) => (z > R.z ? R.bay[3] : Math.min(R.collar, R.eaves + Math.max(0, R.z - Math.abs(z)) * R.slope)),
  plan: [[R.x0, WZ, R.x1, R.z], [R.x0, -R.z, WX, WZ], [WX, -R.z, R.x1, WZ], [R.bay[0], R.z, R.bay[1], R.bay[2]]],
  light: { day: { ambI: 2.5, sunI: 7, keyI: 0.9 }, night: { ambI: 0.8 } },
  build,
  doors: () => [
    { id: ID + ':in', zone: 'iron-inn', ...DOOR_IN, r: 1.45, door: true, label: '', when() { this.label = paid(ID) ? 'Go up to your room (' + daysLine(ID) + ')' : lapsed(ID) ? 'Locked. The rent has run out' : 'Locked. This room is to rent'; return true; },
      act: (q, play) => { if (paid(ID)) { fresh = true; play.enterZone(ID, { ...inIt }); } else { say('deny'); G.Panels.open('rent', { id: ID }); } } },
    { id: ID + ':board', zone: 'iron-inn', x: -3.55, z: -4.85, y: 0, r: 1.5, trade: { only: true }, label: '', when() { this.label = paid(ID) ? 'Your room upstairs: ' + daysLine(ID) : lapsed(ID) ? 'Your room upstairs: the rent has run out' : 'Rent a room'; return true; }, act: () => G.Panels.open('rent', { id: ID }) },
    { id: ID + ':out', zone: ID, x: inIt.x, z: inIt.z, y: R.low, r: 1.4, label: 'Go out to the gallery', door: true, act: (q, play) => play.enterZone('iron-inn', { x: DOOR_IN.x + 0.35, z: DOOR_IN.z, yaw: -Math.PI / 2, y: DOOR_IN.y, name: 'The Inn in Low Town' }) },
  ],
  tick(p, dt) {
    const last = open; open += Math.max(-1, Math.min(1, want - open)) * (1 - Math.exp(-9 * Math.max(dt, 0))); if (lid && open !== last) lid.rotation.x = 1.75 * open;
    if (hung && fresh) hung.hang(); if (view) view.tick(Math.max(dt, 1 / 60), fresh && !G.noDraw); if (!G.noDraw) fresh = false;
  },
  jumps: () => ({
    'ironhaven-room': { name: 'Ironhaven: a room of your own', what: 'the room you rent at the top of the inn, in the morning, paid for two weeks. The chest is before you with a few things in it, your pack is full, and the window over the bed looks out on the city', hour: 8.4, zone: ID, say: 'Your room at the inn. The chest is yours to fill.', at: [CHEST[0] + 0.35, CHEST[2] + 1.35, 0.15], y: F, setup() { ready(true); } },
    'ironhaven-room-rent': { name: 'Ironhaven: a room to rent', what: 'at the desk inside the inn, with 400 gold and no room yet. The paper on the board rents you one; its door is up the stair, at the end of the gallery', hour: 17.2, zone: 'iron-inn', say: 'Read the board, then go up the stair.', at: [-2.45, -4.7, Math.PI / 2 - 0.1], y: 0, setup() { ready(false); } },
  }),
};
/* the two jump-ins' saves, made with the game's own named changes */
function ready(yours) {
  earn(400, true); for (const [k, n] of [['steel_sword', 1], ['iron_mace', 1], ['wood_axe', 1], ['hunting_bow', 1], ['arrow', 60], ['crown_mail', 1], ['crown_helm', 1], ['iron_greaves', 1], ['iron_gauntlets', 1], ['round_shield', 1], ['wolf_pelt', 7], ['bread', 5], ['apple', 9], ['moonwort', 6], ['yarrow', 11], ['draught', 2], ['lockpick', 8], ['bear_pelt', 1], ['ember', 3], ['wolf_charm', 1]]) give(k, n, true);
  if (!yours) return; payRent(ID, 2); foundRest(ID); fresh = true;
  for (const [k, n] of [['steel_sword', 1], ['iron_mace', 1], ['crown_helm', 1], ['crown_mail', 1], ['wolf_pelt', 4], ['round_shield', 1]]) stow(ID, k, n);
}
