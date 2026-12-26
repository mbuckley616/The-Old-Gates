/* The sea on paper: its chart, in numbers (Session 3689; backlog stage 7). NOT THE GAME: nothing in src/ reads this.
   Metres in the world, x east and north -z, the vale's middle at [0, 0]. The home island's coast inside its four regions is
   those regions' own land; everything else is a first guess. The page (the-sea.html) and the pictures read this file. */
import { fbm, sat, smooth } from '../../src/core/util.js';

export const SPEED = { best: 16, fair: 14, against: 10, reef: 6 };          // metres a second: before the wind, most of the time, into it, sails half down
export const REGIONS = [['vale', 0, 0], ['deepwood', -2008, -330], ['ironhaven', -1028, -2338], ['coast', 980, -2188]];
export const FAR = [['The Mark, first region', -2700, -7150], ['The Mark, second region', -3700, -9130], ['Aurenne, first region', 3750, -6550], ['Aurenne, second region', 4500, -8530]];
/* the islands' outlines, before their edges are roughened */
export const HOME = [[-3250, 900], [-3500, -300], [-3250, -1500], [-2500, -2500], [-2300, -3300], [-1500, -3750], [-300, -3700], [700, -3520], [1500, -3330], [1760, -3050], [1680, -2250], [1650, -1400], [1500, -1050], [1330, -700], [1260, -100], [1000, 160], [640, 700], [620, 1250], [100, 1420], [-1000, 1300], [-2200, 1250]];
export const MARK = [[-1720, -6350], [-1560, -7000], [-1900, -7800], [-2300, -8300], [-2500, -9200], [-2900, -10050], [-3900, -10350], [-4850, -9900], [-5000, -8800], [-4300, -8000], [-4000, -7000], [-3500, -6100], [-2500, -5950]];
export const AURENNE = [[2700, -5850], [2650, -6500], [2900, -7300], [3300, -8000], [3350, -9000], [3800, -9700], [4900, -9750], [5600, -9000], [5450, -7900], [4900, -7300], [4950, -6400], [4500, -5550], [3500, -5400]];
const seg = (x, z, P) => { let b = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], q = P[(i + 1) % P.length], dx = q[0] - a[0], dz = q[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); b = Math.min(b, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)); } return b; };
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/* metres inland of an outline, under 0 at sea */
export const within = (x, z, P) => (inP(x, z, P) ? 1 : -1) * seg(x, z, P) + fbm(x * 0.0011, z * 0.0011, 4, 61) * 420;

/* the harbours, at their mouths. In the canon: Portclare, Coeur de Vie, Caer Slige; Redmouth is the vale's */
export const HARBOURS = [
  { id: 'A', name: 'Portclare', x: 1690, z: -1468, side: 1 }, { id: 'B', name: 'Coeur de Vie', x: 1660, z: -2100, side: 1 }, { id: 'C', name: 'Redmouth', x: 900, z: 400, side: 1 },
  { id: 'D', name: 'Caer Slige', x: -1500, z: -6480, side: 1 }, { id: 'E', name: 'the Mark’s north harbour', x: -2200, z: -8750, side: 1 }, { id: 'F', name: 'Aurenne’s first port', x: 2480, z: -5900, side: -1 }, { id: 'G', name: 'Aurenne’s second port', x: 3080, z: -8500, side: -1 }];
/* the ways between them, as they are sailed */
export const WAYS = [
  { id: 'aurenne', from: 'Portclare', to: 'Aurenne', pts: [[1690, -1468], [2130, -1700], [2350, -2700], [2380, -4200], [2480, -5900]] },
  { id: 'mark', from: 'Portclare', to: 'the Mark', pts: [[1690, -1468], [2130, -1700], [2150, -3300], [1300, -4450], [-300, -5450], [-1500, -6480]] },
  { id: 'across', from: 'the Mark', to: 'Aurenne', pts: [[-1500, -6480], [-300, -6350], [1300, -6250], [2480, -5900]] },
  { id: 'home', from: 'Portclare', to: 'Redmouth', pts: [[1690, -1468], [2080, -1250], [1900, -100], [1400, 420], [900, 400]] },
];
/* the handful worth sailing to */
export const THINGS = [
  { n: 1, id: 'light', x: 620, z: -5250, name: 'The dark lighthouse', sub: 'climb it and light it, and it burns every night after. A bed in it' },
  { n: 2, id: 'perch', x: 2950, z: -3650, name: 'The ship on the rock', sub: 'a whole ship, forty metres up a pillar of stone. Only the great jump reaches her deck' },
  { n: 3, id: 'town', x: 1080, z: -3980, name: 'The drowned town', sub: 'roofs under your keel, one church tower dry. Climb it; dive, if diving stays' },
  { n: 4, id: 'rings', x: 620, z: -7250, name: 'The five rings', sub: 'stone rings on five sheer rocks, in a line. Glide through all five' },
  { n: 5, id: 'fog', x: -1050, z: -4750, name: 'The fog that stays', sub: 'eleven ships moored side by side in it, nobody aboard. Walk them deck to deck' },
  { n: 6, id: 'back', x: 4250, z: -4350, name: 'The island that breathes', sub: 'never twice in one place. When it dives, only the magic sprint gets you off' },
  { n: 7, id: 'ice', x: -950, z: -8250, name: 'The blue ice', sub: 'a drifting mountain of ice. Walk into its hall. There is something in the hall' },
];
export const len = (P) => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
export const at = (P, d) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l || i === P.length - 1) { const t = Math.min(1, d / l); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } d -= l; } };
/* the longest anyone sails a way with nothing nearer than `far` metres to steer for, in seconds */
export function empty(w, far = 1500) { const L = len(w.pts); let run = 0, worst = 0; for (let d = 0; d < L; d += 20) { const [x, z] = at(w.pts, d), near = Math.min(...THINGS.map((t) => Math.hypot(t.x - x, t.z - z)), ...HARBOURS.map((t) => Math.hypot(t.x - x, t.z - z))); run = near > far ? run + 20 : 0; worst = Math.max(worst, run); } return worst / SPEED.fair; }
