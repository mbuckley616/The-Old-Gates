// Where the farms' animals are (Session 3586): the vale's flock and Tom's cattle and hens, the hill flocks and the cattle
// of Ironhaven's farms, and Hearthwick's few. About eighty, and never more than thirty in one view. Drawn and heard, never
// hunted or saved: how they live is render/livestock.js, and each region's `life` table hands its rows over as `stock`.
//   { id, x, z, and r, or hx, hz and rot: the ground they keep to; ewe, ram, lamb, cow, calf, hen, cock: how many;
//     coat: the colours of a hen's feathers or a cow's hair, taken in turn }
// A row says only where: what is walled, wet, steep, a road, a pack's round, an enemy's stand or a jump-in's is found by
// the ground itself when the row is first come near (`offLimits`, below), so a thing built here later moves the sheep and
// is never stood on by one. No flock is on the north pasture: the sheep will not graze it (game/quests.js).
import * as Land from './land.js';
import { PACKS } from './layout.js';

/* a hen's feathers and a cow's hair, as what the body's own colour is multiplied by */
export const COATS = {
  buff: [1.08, 0.92, 0.7], red: [0.72, 0.36, 0.2], white: [1.35, 1.5, 1.75], black: [0.16, 0.15, 0.16], speckled: [0.62, 0.62, 0.68],
  russet: [1, 0.86, 0.8], dun: [1.35, 1.6, 1.85], dark: [0.28, 0.27, 0.3],
};
export const VALE_STOCK = [
  { id: 'southfield', x: -150, z: 262, hx: 37, hz: 27, rot: 0.1, ewe: 10, ram: 1, lamb: 4 },        // the walled pasture south-west of the village
  { id: 'toms-cattle', x: 113, z: 221, hx: 19, hz: 12, rot: 0, cow: 3, calf: 1, coat: ['russet', 'dun', 'russet', 'dark'] },   // the grass behind Tom's house
  { id: 'toms-hens', x: 104, z: 261, hx: 11, hz: 4.5, rot: 0, hen: 6, cock: 1, coat: ['buff', 'red', 'speckled'] },   // his yard, between the house and the barn
  { id: 'ednas-hens', x: -95, z: 142, r: 7, hen: 4, coat: ['red', 'white'] },
  { id: 'lane-hens', x: -82, z: 213, r: 6.5, hen: 4, coat: ['black', 'buff', 'speckled'] },
];
export const WOOD_STOCK = [
  { id: 'hearthwick-cattle', x: 385, z: 326, hx: 18, hz: 16, rot: 0, cow: 4, calf: 1, coat: ['russet', 'dark', 'dun', 'russet', 'russet'] },   // the walled grass north of the town, beside the paddock
  { id: 'hearthwick-hens', x: 343, z: 413, hx: 14, hz: 6, rot: 0, hen: 5, cock: 1, coat: ['buff', 'white', 'red'] },   // behind the houses south of the street
];
export const IRON_STOCK = [
  { id: 'fold-ewes', x: -655, z: 296, r: 8, ewe: 5, lamb: 3 },              // the ewes with lambs, folded by the houses
  { id: 'hill-flock', x: -668, z: 328, r: 9.5, ewe: 6, ram: 1 },
  { id: 'out-ewes', x: -697, z: 303, r: 17, ewe: 7 },                       // out on the hill past the old hut
  { id: 'kiln-cattle', x: 568, z: -262, hx: 14, hz: 13, rot: 0, cow: 3, calf: 1, coat: ['dark', 'russet', 'dun', 'dark'] },   // the grass between the barn and the horses' paddock
  { id: 'kiln-hens', x: 508, z: -292, r: 8, hen: 5, cock: 1, coat: ['white', 'red', 'black'] },
  { id: 'causeway-hens', x: -28, z: 411, hx: 18, hz: 8, rot: 0, hen: 5, coat: ['speckled', 'buff'] },
];

/* what a jump-in stands on, handed over by game/jumps.js, which imports half the game: asked for, never imported */
let standsOf = () => [];
export function stockStands(fn) { standsOf = fn; }
/* how near an animal may come: to a road's middle, a pack's round, an enemy's post, where a jump-in stands a player */
export const OFF = { road: 4.2, pack: 9, foe: 9, stand: 3.4 };
const toSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/* everything within `r` of (cx, cz) that an animal must keep off, as a test of a place: made once for a flock */
export function offLimits(region, cx, cz, r) {
  const near = (x, z, m) => Math.hypot(x - cx, z - cz) < r + m, D = Land.region(), T = [], segs = [];
  for (const k in D.roads || {}) { const R = D.roads[k]; for (let i = 1; i < R.length; i++) if (near(R[i].x, R[i].z, OFF.road + 8)) segs.push([[R[i - 1].x, R[i - 1].z], [R[i].x, R[i].z], OFF.road]); }
  for (const p of PACKS[region] || []) p.route.forEach((a, i) => { const b = p.route[(i + 1) % p.route.length]; if (toSeg(cx, cz, a, b) < r + OFF.pack) segs.push([a, b, OFF.pack]); });
  for (const f of D.foes || []) if (near(f.x, f.z, OFF.foe)) T.push([f.x, f.z, OFF.foe]);
  for (const s of standsOf(region)) if (near(s[0], s[1], OFF.stand)) T.push([s[0], s[1], OFF.stand]);
  return (x, z) => T.some((t) => Math.hypot(x - t[0], z - t[1]) < t[2]) || segs.some((s) => toSeg(x, z, s[0], s[1]) < s[2]);
}
/* where the grass is kept short, by those who eat it: the discs that cover each row's ground (render/life.js crops them) */
export function grazed(rows) {
  const L = [];
  for (const q of rows) {
    if (q.r) { L.push({ x: q.x, z: q.z, r: q.r * 1.25 }); continue; }
    const s = Math.max(5, Math.min(q.hx, q.hz) * 0.75), nx = Math.max(1, Math.round(q.hx / s)), nz = Math.max(1, Math.round(q.hz / s)), c = Math.cos(q.rot || 0), n = Math.sin(q.rot || 0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const lx = ((i + 0.5) / nx * 2 - 1) * q.hx, lz = ((j + 0.5) / nz * 2 - 1) * q.hz; L.push({ x: q.x + lx * c + lz * n, z: q.z - lx * n + lz * c, r: s * 1.7 }); }
  }
  return L;
}
