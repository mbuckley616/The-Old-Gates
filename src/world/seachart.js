// The sea between the islands, in numbers (Session 3789; docs/regions/the-sea.md): the chart of Session 3689 (docs/regions/the-sea-chart.mjs), which was
// paper, made something the game can ask. Metres in the world: x east, north -z, the vale's middle at [0, 0]. A region's own land is
// always its own (`landAt` asks its `raw`); what lies between and beyond the regions is a first guess, to be built over.
//   Made wide in Session 4097 (Michael, 29 Dec 2026: "make the distances between the islands at least twice as vast. Getting to another island should feel like a real
// journey"). The two islands in the north went out as they were, each by its own `by`; the home coast and the way along it are the land's, and did not move. EVERY NUMBER OF
// THE SEA IS HERE: whoever wants a place at sea asks `THINGS`, `HARBOURS`, `SMALL`, or `onWay` for one on a crossing, and writes none of them out again. What moves here again
// wants a step in game/save.js (`WIDE` there is this one), or whoever saved at sea wakes on nothing.
import { clamp, fbm, lerp, smooth } from '../core/util.js';

const HOME = [[-3250, 900], [-3500, -300], [-3250, -1500], [-2500, -2500], [-2300, -3300], [-1500, -3750], [-300, -3700], [700, -3520], [1500, -3330], [1760, -3050], [1680, -2250], [1650, -1400], [1500, -1050], [1330, -700], [1260, -100], [1000, 160], [640, 700], [620, 1250], [100, 1420], [-1000, 1300], [-2200, 1250]];
/* how far the two of the north have been moved out, with all that is on them: their shapes are worked out where they lay before, so that they are the same islands */
const OUT = { mark: [-2200, -7220], aurenne: [2220, -4600] }, moved = (P, [x, z]) => P.map((p) => [p[0] + x, p[1] + z]);
const MARK = [[-1720, -6350], [-1560, -7000], [-1900, -7800], [-2300, -8300], [-2500, -9200], [-2900, -10050], [-3900, -10350], [-4850, -9900], [-5000, -8800], [-4300, -8000], [-4000, -7000], [-3500, -6100], [-2500, -5950]];
const AURENNE = [[2700, -5850], [2650, -6500], [2900, -7300], [3300, -8000], [3350, -9000], [3800, -9700], [4900, -9750], [5600, -9000], [5450, -7900], [4900, -7300], [4950, -6400], [4500, -5550], [3500, -5400]];
/* `cell`: metres between two points of its rough copy; `high`: how high its middle stands */
export const ISLES = [
  { id: 'home', pts: HOME, cell: 40, high: 260 }, { id: 'mark', pts: moved(MARK, OUT.mark), by: OUT.mark, cell: 70, high: 420 }, { id: 'aurenne', pts: moved(AURENNE, OUT.aurenne), by: OUT.aurenne, cell: 70, high: 210 },
];
for (const s of ISLES) { const X = s.pts.map((p) => p[0]), Z = s.pts.map((p) => p[1]), m = 260; s.x0 = Math.floor((Math.min(...X) - m) / s.cell) * s.cell; s.z0 = Math.floor((Math.min(...Z) - m) / s.cell) * s.cell; s.nx = Math.ceil((Math.max(...X) + m - s.x0) / s.cell) + 1; s.nz = Math.ceil((Math.max(...Z) + m - s.z0) / s.cell) + 1; }

/* the square of the world that a chart of all of it shows: its middle, and metres from side to side (the book's, ui/seachart-ink.js; the cabin's, world/ship-below.js) */
export const SQUARE = { x: 300, z: -7900, span: 20600 };
/* each coast a ship can come in to, and how far out its mist lies: metres from the middle of its square, to every side */
export const GATES = { vale: 1300, coast: 1250 };
/* the harbours one can make for: where a ship lies off each, which way she faces there, the island, and the region it is in once that is built
   (`region`; the others are grey, in the sea itself). `say`: what it is called at the wheel */
export const HARBOURS = {
  redmouth: { say: 'Redmouth', x: 900, z: 400, at: [640, 385, -Math.PI / 2], region: 'vale' },
  portclare: { say: 'Portclare', x: 1700, z: -1468, at: [1800, -1475, Math.PI / 2], region: 'coast' },
  slige: { say: 'Caer Slige', x: -3700, z: -13700, at: [-3440, -13620, Math.PI / 2] },
  aurenne: { say: 'Aurenne', x: 4700, z: -10500, at: [4550, -10420, 0] },
};
/* the ways between them, as they are sailed: no land lies within `LANE` of one. Eleven and a half minutes, sixteen and a half and ten and a half in an ordinary wind */
export const LANE = 170;
export const WAYS = [
  { from: 'portclare', to: 'aurenne', pts: [[1700, -1468], [2130, -1700], [2500, -3600], [3100, -6000], [4200, -8600], [4660, -10480]] },
  { from: 'portclare', to: 'slige', pts: [[1700, -1468], [2130, -1700], [2150, -3500], [900, -6200], [-1500, -9600], [-3640, -13680]] },
  { from: 'slige', to: 'aurenne', pts: [[-3640, -13680], [-1800, -13300], [1500, -12100], [4660, -10480]] },
  { from: 'redmouth', to: 'portclare', pts: [[640, 390], [1400, 400], [2000, -100], [2160, -1250], [1700, -1468]] },
];
export const lengthOf = (P) => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
/* the way between two harbours, or the two that meet at Portclare */
export function wayBetween(a, b) {
  const one = (p, q) => { const w = WAYS.find((o) => (o.from === p && o.to === q) || (o.from === q && o.to === p)); return w ? lengthOf(w.pts) : 0; };
  return one(a, b) || one(a, 'portclare') + one('portclare', b);
}
/* a place on a crossing, `m` metres along it, and the heading there: { x, z, yaw } */
export function onWay(from, to, m) {
  const w = WAYS.find((o) => (o.from === from && o.to === to) || (o.from === to && o.to === from)), P = w.from === from ? w.pts : w.pts.slice().reverse(); let i = 1, l = 0;
  for (; i < P.length; i++) { l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (m <= l || i === P.length - 1) break; m -= l; } const a = P[i - 1], dx = (P[i][0] - a[0]) / l, dz = (P[i][1] - a[1]) / l; return { x: a[0] + dx * m, z: a[1] + dz * m, yaw: Math.atan2(-dx, -dz) };
}
/* small things beside the ways, for the long part of one between two of the seven: the stacks and the arch on the way to Aurenne, the whales before the Mark */
export const SMALL = { arch: { x: 4560, z: -9300 }, whales: { x: -2350, z: -11500 }, stacks: { x: 3540, z: -7500 } };
/* the seven worth sailing to. Each is where one would stop: the ship on the rock four minutes out for Aurenne; the drowned town where the way to the Mark leaves the home coast behind,
   the fog half way along it and the ice at the end; the rings between the two islands; and the lighthouse in the middle of all three ways, two to three kilometres from each, for its
   lamp is to be seen from any of them. Between them there are minutes with nothing, and those are meant (Session 4097) */
export const THINGS = {
  light: { x: 800, z: -9000, say: 'the dark lighthouse' }, perch: { x: 3450, z: -4700, say: 'the ship on the rock' }, town: { x: 650, z: -5300, say: 'the drowned town' }, rings: { x: -300, z: -11900, say: 'the five rings' },
  fog: { x: -1150, z: -8050, say: 'the fog that stays' }, back: { x: 5400, z: -6300, say: 'a low green island' } /* where it lies today: world/seaisle.js, `placeOf` (Session 3854) */, ice: { x: -2200, z: -14600, say: 'the blue ice' } /* it wanders: `ICE` is the middle of that */,
};
export const ICE = [THINGS.ice.x, THINGS.ice.z];

const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const laneD = (x, z) => { let d = 1e9; for (const w of WAYS) for (let i = 1; i < w.pts.length; i++) d = Math.min(d, segD(x, z, w.pts[i - 1], w.pts[i])); return d; };
/* the sea's floor where there is no land: as deep as the water is drawn */
export const BED = -24;
/* the height of the land at a place in the world, as a ship sees it: a region's own inside its square, fading over 360 m into the
   island's rough shape outside it. `regions`: the definitions that are joined into the home island */
export function landAt(x, z, isle, regions) {
  let d = 1e9; for (let i = 0; i < isle.pts.length; i++) d = Math.min(d, segD(x, z, isle.pts[i], isle.pts[(i + 1) % isle.pts.length])); if (!inside(x, z, isle.pts)) d = -d;
  const u = isle.by ? x - isle.by[0] : x, v = isle.by ? z - isle.by[1] : z; d += fbm(u * 0.0017, v * 0.0017, 4, 61) * 190;
  const hills = 0.35 + 0.65 * Math.abs(fbm(u * 0.0014 + 9, v * 0.0014, 4, 17)) * 2.4;
  let h = d < 0 ? Math.max(BED, d * 0.3) : 14 * smooth(0, 35, d) + 26 * smooth(60, 420, d) + isle.high * smooth(140, 1100, d) * hills;
  h = lerp(BED, h, smooth(LANE - 40, LANE + 90, laneD(x, z)));
  if (isle.id !== 'home') return h;
  let sum = 0, got = 0;
  for (const R of regions) { const lx = x - R.origin[0], lz = z - R.origin[1], e = 1024 - Math.max(Math.abs(lx), Math.abs(lz)), k = smooth(-360, 0, e); if (k > 0) { sum += k * R.raw(lx, lz); got += k; } }
  return got > 0 ? (got >= 1 ? sum / got : sum + h * (1 - got)) : h;
}
