// The Deepwood's life (backlog 4.4, "the wood itself"; Session 3493): the table render/life.js and render/wildlife.js
// read, as the vale's is read (`VALE_LIFE`, render/life.js). The wood had nothing moving in it but enemies. Each thing
// here is met within a minute of walking and none asks for attention; none is saved, hunted, solid or in anything's way.
//   the farmland   hares as the vale's; larks going up singing from the fields; crows low over them; swallows over
//                  the brook where Hearthwick will stand; a pair of buzzards over the scarp
//   the open wood  deer in threes and fours, drawn only (the wood's deer that are hunted are its packs', world/deepwood.js);
//                  woodpigeons that clatter up; squirrels that run up a trunk and round it; a woodpecker heard
//   the water      fish in An Dearg and the broad water; a heron in the shallows; dragonflies over the broad water
//   the deep wood  fewer and stranger: ravens over the great trees, an owl crossing at dusk without a sound, fireflies
//                  and moths in the dark, and a stillness when the quilled stalker is near (render/wildlife.js)
// Every place and number is a first guess. This file is read through `DEEPWOOD.life`, a function, and reaches back into
// world/deepwood.js only from inside functions: the two import each other.
import * as Land from './land.js';
import { DEEPWOOD, deargAt, DEARG_W } from './deepwood.js';
import { mereAt, mereHalf } from './mere.js';
import { WOOD_STOCK } from './livestock.js';   /* Hearthwick's cattle and hens (Session 3586) */
import { G } from '../game/ctx.js';

/* where the two jump-ins stand, and what each looks at: the south bank of An Dearg above the broad water, in the open
   wood, 135 m from any enemy's round; and under great trees in the north-east, 175 m from one and 400 m from the
   nearest ground the stalker hunts */
export const WOOD_AT = { day: { x: -422, z: -157, to: [-458, -166] }, dusk: { x: 370, z: -920, to: [352, -896] }, heron: { x: -439.4, z: -169.3, to: [-451.5, -172.6] } };

/* the brook's line, coarsely, for ground a hare keeps off */
const brookFar = (x, z) => { let d = 1e9; for (const q of DEEPWOOD.brook) { const e = Math.abs(q.x - x) + Math.abs(q.z - z); if (e < d) d = e; } return d; };
/* the farmland: low, open, dry and gentle, off the road and the brook, and west of where the vale's hills come down */
function farm(x, z) {
  const h = Land.heightAt(x, z);
  if (h > 78 || x > 860 || Land.slopeAt(x, z) > 0.42 || Land.forestAt(x, z) > 0.3) return false;
  if (h < Land.waterAt(x, z) + 0.6 || brookFar(x, z) < 14) return false;
  return Land.maskAt(x, z, 0) < 0.3 && Land.maskAt(x, z, 1) < 0.2;
}
/* how deep under great trees a place is, 0 to 1: three of them within thirty-five metres is the deep wood */
function deep(x, z) {
  const L = (G.flora && G.flora.greats) || []; let n = 0;
  for (const g of L) { const dx = g.x - x, dz = g.z - z; if (dx > -35 && dx < 35 && dz > -35 && dz < 35 && dx * dx + dz * dz < 1225 && ++n >= 6) break; }
  return Math.min(1, n / 3);
}

export const WOODLIFE = {
  seeds: { hares: 'woodlife:hares', fish: 'woodlife:fish', birds: 'woodlife:birds', hare: 'woodlife:hare:' },
  // -- the farmland's hares: a few always by the road where a traveller from the pass comes down onto it
  hares: 24, warrens: [{ x: 742, z: 420, n: 3 }], area: [-880, 860, 120, 960], open: farm, roads: () => Object.values(DEEPWOOD.roads),
  // -- the flocks, each height over its own ground (kinds: render/life.js, the birds' shader)
  ground: true,
  flocks: [
    { x: 700, z: 330, y: 14, r: 14, n: 3, kind: 3 },      // larks over the fields by the road in from the pass
    { x: 470, z: 470, y: 15, r: 16, n: 3, kind: 3 },
    { x: 120, z: 330, y: 14, r: 16, n: 3, kind: 3 },
    { x: -330, z: 420, y: 15, r: 18, n: 3, kind: 3 },
    { x: 610, z: 450, y: 10, r: 26, n: 5, kind: 0 },      // crows low over the fields
    { x: -60, z: 520, y: 12, r: 30, n: 4, kind: 0 },
    { x: 304, z: 318, y: 3.2, r: 24, n: 7, kind: 4 },     // swallows over the brook by Hearthwick's site
    { x: 262, z: 118, y: 3.5, r: 16, n: 4, kind: 4 },     // and where it comes out of its gorge
    { x: 60, z: 30, y: 78, r: 70, n: 2, kind: 2 },        // buzzards on the air off the scarp
    { x: 372, z: -884, y: 56, r: 34, n: 2, kind: 5 },     // ravens over the great trees
    { x: -470, z: -690, y: 58, r: 40, n: 2, kind: 5 },
    { x: -40, z: -820, y: 60, r: 44, n: 3, kind: 5 },
  ],
  // -- fish: the length of An Dearg's water, which is a wade but for the broad water, so they hold shallower
  fish: {
    n: 110, min: 0.5, line: () => DEEPWOOD.river,
    span: (RV) => { let a = 0, b = RV.length - 2; RV.forEach((q, i) => { if (q.x < DEARG_W.from + 40) a = i; if (q.x < DEARG_W.to - 40) b = i; }); return [a + 1, b]; },
    half: (a) => { const m = mereAt(a.x); return (m > 0 ? DEARG_W.wide + (mereHalf(a.x, a.z) - DEARG_W.wide) * m : DEARG_W.wide) * 1.7; },
    level: (a) => deargAt(a.x, a.z).level, dist: (x, z) => Land.riverOf(DEEPWOOD, x, z),
  },
  /* the way the water runs at a place, for a heron that leaves along it */
  water: { dir: (x, z) => { const R = DEEPWOOD.river; let k = 1, d = 1e9; for (let i = 1; i < R.length - 1; i++) { const e = Math.abs(R[i].x - x) + Math.abs(R[i].z - z); if (e < d) { d = e; k = i; } } const tx = R[k + 1].x - R[k - 1].x, tz = R[k + 1].z - R[k - 1].z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l]; } },
  // -- what kind of place a spot is, for what is heard there; and how deep under the great trees
  where(x, z) {
    if (deep(x, z) >= 1) return 'deep';
    if (Land.heightAt(x, z) < 84) return 'field';
    return deargAt(x, z).e < 34 ? 'water' : 'wood';
  },
  deep,
  /* what the small things go quiet for (actors/stalker.js; world/wild.js has it in the wood by night) */
  hunters: ['stalker'],
  // -- the open wood's deer, drawn only: a stag and two or three hinds to a herd
  stock: WOOD_STOCK,
  deer: [
    { id: 'bank', x: -464, z: -166, n: 4 },        // on the south bank above the broad water, in sight of the jump-in
    { id: 'eastwood', x: 566, z: -276, n: 3 },     // the open wood east of the brook's spring
    { id: 'roadwood', x: 88, z: -40, n: 4 },       // thirty metres off the road where it comes up onto the upland
  ],
  herons: [{ x: -449, z: -177, near: 9 /* it lets you to nine metres: the jump-in `wood-life-heron` stands twelve off */ }, { x: -212, z: -150 }, { x: 420, z: -378 }, { x: 306, z: 300 }],
  pigeons: [{ x: -440, z: -141, n: 4 }, { x: 62, z: -34, n: 5 }, { x: -118, z: -306, n: 4 }, { x: 150, z: 118, n: 3 }, { x: 430, z: -160, n: 4 }, { x: -640, z: -230, n: 3 }],
  /* squirrels: [x, z, within, how many] of the stoutest plain trees there */
  squirrels: [[-434, -152, 14, 2], [70, -50, 40, 3], [-125, -318, 40, 3], [160, 130, 40, 2], [36, -150, 40, 2], [-300, -110, 40, 2], [520, -330, 50, 2], [-170, -440, 40, 2]],
  dragonflies: [{ x: -300, z: -150, n: 8 }, { x: -232, z: -150, n: 8 }, { x: -350, z: -160, n: 6 }, { x: -180, z: -165, n: 6 }, { x: -428, z: -172, n: 5 }, { x: -260, z: -245, n: 6 }],
  /* fireflies and moths under the great trees: how many in the cell that goes with the eye, how many of them moths,
     the cell's width, and the light of each (it goes into the bloom) */
  glow: { n: 140, moths: 18, cell: 52, fire: [0.5, 0.85, 0.12], moth: [0.05, 0.048, 0.04] },
  owl: { first: 7 },
  /* what calls, by place: the sound (core/lifesounds.js), seconds between, how far off, how high, and by night or day */
  calls: {
    field: [{ name: 'lark', every: [5, 9], far: [14, 34], up: 22, vol: 1 }, { name: 'crow_caw', every: [16, 38], far: [25, 55], up: 8, vol: 1 }, { name: 'swallow', every: [22, 50], far: [8, 20], up: 5, vol: 0.8 }],
    wood: [{ name: 'woodpecker', every: [16, 40], far: [22, 46], up: 9, vol: 1.6 }, { name: 'pigeon_coo', every: [15, 34], far: [14, 36], up: 8, vol: 1.2 }, { name: 'crow_caw', every: [40, 90], far: [30, 60], up: 14, vol: 0.8 }],
    water: [{ name: 'pigeon_coo', every: [24, 50], far: [22, 44], up: 8, vol: 1 }, { name: 'woodpecker', every: [30, 70], far: [30, 50], up: 9, vol: 1.4 }],
    deep: [{ name: 'raven_croak', every: [22, 52], far: [18, 44], up: 34, vol: 1.8 }, { name: 'woodpecker', every: [50, 110], far: [30, 50], up: 12, vol: 1.2 }],
  },
};
