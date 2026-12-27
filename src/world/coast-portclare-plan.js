/* Portclare: every measured number of the piece (Session 3723), taken from `PORT` and `PLAN` of coast-plan.js. Metres, the
   region's own frame, north -z, the sea at 0. Only `world/coast-portclare*.js` reads it */
import * as L from './coast-plan.js';
import { lerp, sat, smooth } from '../core/util.js';

const W = L.PORT;
export const QUAY = 2.75;                     // the quays' top; the town's flat ground is at 2.6 behind them
/* the gate is a square block set cornerwise in the north wall, so that its passage looks straight down the street to the
   ship. `d` is the way in, `n` is across it */
const dl = Math.hypot(110, 113);
export const GATE = { x: 341, z: 603.2, d: [110 / dl, 113 / dl], n: [113 / dl, -110 / dl], half: 6.9, deep: 6, way: 2.7, head: 5.6 };
export const gateAt = (a, b) => [GATE.x + GATE.d[0] * a + GATE.n[0] * b, GATE.z + GATE.d[1] * a + GATE.n[1] * b];   /* a metres in, b across */
/* the wall: its line, in two runs, from the south-west corner round by the gate to the north arm, and from the south arm back.
   The tower at each end stands clear of its arm on the sea's side, and leaves the arm its way */
export const TOWERS = [[W[11][0], W[11][1]], [W[0][0], W[0][1]], [W[2][0], W[2][1] - 1], [W[3][0] + 1, W[3][1] - 1], [553.4, 633.4], [491, 813.4], [W[9][0], W[9][1] + 1], [W[10][0] - 1, W[10][1] + 1]];
export const TR = 5.6;                        // a tower's radius
export const RUNS = [
  { t: [0, 1], pts: [TOWERS[0], TOWERS[1]] }, { t: [1, -1], pts: [TOWERS[1], [W[1][0], W[1][1]], [GATE.x, GATE.z]] }, { t: [-1, 2], pts: [[GATE.x, GATE.z], TOWERS[2]] },
  { t: [2, 3], pts: [TOWERS[2], TOWERS[3]] }, { t: [3, 4], pts: [TOWERS[3], TOWERS[4]] }, { t: [5, 6], pts: [TOWERS[5], TOWERS[6]] }, { t: [6, 7], pts: [TOWERS[6], TOWERS[7]] }, { t: [7, 0], pts: [TOWERS[7], TOWERS[0]] }];
export const HIGH = 11, THICK = 2.4;
export const BREACH = { x: 404, half: 2 }; // in the south wall: a leap wide
/* the pool's edge: the quays' line from the north arm round to the south one, then out along the arms */
export const EDGE = [[545.4, 644.6], [474, 664], [447, 702], [447, 770], [489.4, 801.1]];
export const NORTH_ARM = [[548, 640], [592, 664], [602, 694]], SOUTH_ARM = [[490, 806], [560, 800], [596, 772], [602, 746]];
export const ARM = { half: 5, top: 3.5, foot: 2.8 };
export const POOL = [...EDGE, [490, 806], [560, 800], [596, 772], [602, 746], [602, 694], [592, 664], [548, 640]];
export const DRUMS = [{ x: 602, z: 692, from: -112, turn: -1, id: 'north' }, { x: 602, z: 748, from: 104, turn: 1, id: 'south' }];
export const DRUM = { r: 8.4, wide: 2.2, top: 21, chain: 8.4, low: 2.1 };
/* the town's ground: what lies inside its walls and its quays */
export const TOWN = [[280, 800], [276, 640], [318, 604], [420, 600], [520, 616], [553, 634], [545.4, 644.6], [474, 664], [447, 702], [447, 770], [489.4, 801.1], [491, 813], [470, 836], [340, 842]];
export const FORT = { x: 313, z: 656, half: 18, y: 11.4, high: 9.8, keep: { x: 313, z: 646.5, half: 7, top: 24.9 } };
export const SHIP_AT = { x: 451.7, z: 716, yaw: Math.PI };   /* against the inner quay, her bow to the south */
export const PIERS = [{ a: [447, 757], b: [492, 757], half: 3.6 }, { a: [512, 653.6], b: [519, 684], half: 3.6 }];

const poolD = (x, z) => L.polyD(x, z, POOL);
export { poolD };
/* metres from the wall's middle line, inside the town; big on the quays' side, where there is no wall */
const LINE = [[491, 813.4], [470, 837], [339, 843], [280, 800], [276, 640], [318, 604], [420, 599], [521, 615], [553.4, 633.4]];
export const wallD = (x, z) => L.seg(x, z, LINE);
/* the ground handed over: the pool is dredged for ships, the quays' ground made level behind them, and the fort's */
export const LAND = [
  /* and the slope the coast road comes down before the gate. The plan's own ground falls there by six metres at one step (its
     `inland` jumps where the nearest shore changes), right across the road: nobody could walk back up it. It lies between the
     boxes, on nobody's ground */
  { box: [262, 436, 534, 598], y: (x, z, h) => lerp(h, lerp(L.own(x, 534), L.own(x, 598), smooth(0, 1, (z - 534) / 64)), smooth(262, 290, x) * smooth(436, 412, x)) },
  { box: [436, 612, 636, 812], y: (x, z, h) => { const d = poolD(x, z); if (d > 16) return h; if (L.polyD(x, z, TOWN) < 0.5) h = Math.max(h, lerp(2.6, h, smooth(11, 16, d))); return d < 4.2 ? Math.min(h, lerp(-6.6, h, smooth(0.6, 4.2, d))) : h; } },
  { box: [287, 339, 630, 682], y: (x, z, h) => { const q = Math.max(Math.abs(x - FORT.x), Math.abs(z - FORT.z)) - FORT.half; return lerp(FORT.y, h, smooth(1.5, 7.5, q)); } }];

/* where the town has drawn in: plots with nothing on them but grass and the foot of a wall, [x0, x1, z0, z1], the chapel's
   green the first of them; and the strip under the walls */
export const LOTS = [[357, 391, 694.5, 735.5], [304, 319, 746, 789], [403.5, 440, 774, 793.5], [357, 392, 745, 763], [402, 420.5, 641, 657]];
export const STRIP = 15.5;

/* ---- the streets: the straight one from the gate to the ship first, then the plan's own, then the quays' fronts ---- */
const off = (P, d) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; }, u = i ? t(a, p) : t(p, b), v = i < P.length - 1 ? t(p, b) : u, n = [-(u[1] + v[1]), u[0] + v[0]], l = Math.hypot(n[0], n[1]), k = d / (l * 0.5 * l * 0.5 || 1) * 0.5; return [p[0] + n[0] * k, p[1] + n[1] * k]; });
export const MAIN = [gateAt(9, 0), gateAt(143, 0)];
export const APRON = off(EDGE, 7.2);
/* every street, in the order it is laid and paved. The one from the gate is narrow, with houses close on both sides all the
   way down, so that the ship stands at the end of it: her masts first, over the roofs */
const P = L.STREETS.port;
export const WAYS = [{ pts: MAIN, wide: 6.4 }, { pts: [[318, 689.5], [430, 686]], wide: 6 }, { pts: [[352, 690], [350, 830]], wide: 5.5 }, { pts: P[2].pts, wide: 6 }, { pts: P[3].pts, wide: 6 }, { pts: [[397, 664], [398, 830]], wide: 5 }, { pts: [[380, 640], [470, 636]], wide: 6 },
  ...[[[324, 690], [324, 822]], [[300, 767], [432, 768]], [[330, 819], [452, 818]], [[424, 640], [426, 670]], [[488, 634], [530, 630]]].map((pts) => ({ pts, wide: 5 }))];
export { off, lerp, sat };
