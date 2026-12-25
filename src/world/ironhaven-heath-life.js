/* Ironhaven's life (Session 3571): the region's one `life` table, read by render/life.js and render/wildlife.js as the
   Deepwood's is (world/woodlife.js). Drawn only: nothing here is hunted, solid, saved or in anything's way.
     the heath    red deer in fives and sixes, hares, larks going up, crows low over the fields, grouse (the wood's
                  pigeons, which sit in the heather in fives and clatter up when walked on)
     the lake     gulls over the harbour, the pier and the west shore; herons in its shallows; swallows by the causeway's
                  foot; fish where it is deep, a leap now and then
     the crags    two eagles in the warm air under the eyrie, low, which is what shows where that air is; ravens over the
                  mine; a pair of buzzards on the wind over the Brow
   The deer that are hunted are a pack's (world/ironhaven-heath.js, `ih-deer`), before the hunter's hide. Every place and
   number is a first guess. It reaches into world/ironhaven.js only from inside functions: the two import each other */
import * as Land from './land.js';
import { IRONHAVEN, H } from './ironhaven.js';
import { IRON_STOCK } from './livestock.js';   /* the farms' sheep, cattle and hens (Session 3586) */
import { EYRIE } from './ironhaven-heath-reach.js';

const LAKE = { x0: -560, x1: 700, z: 150 };
const byLake = (x, z) => Math.max(0, Math.hypot(Math.max(LAKE.x0 - x, 0, x - LAKE.x1), Math.abs(z - LAKE.z)) - 150);
function heath(x, z) {
  const h = Land.heightAt(x, z);
  if (h < H.lake + 3.5 || h > 285 || Land.slopeAt(x, z) > 0.42 || Land.forestAt(x, z) > 0.3) return false;
  if (x > -330 && x < 330 && z > -620 && z < -20) return false;   /* the city and what is under its walls */
  return Land.maskAt(x, z, 0) < 0.3 && Land.maskAt(x, z, 1) < 0.2;
}
export const IRONLIFE = {
  seeds: { hares: 'heathlife:hares', fish: 'heathlife:fish', birds: 'heathlife:birds', hare: 'heathlife:hare:' },
  hares: 26, warrens: [{ x: -210, z: 600, n: 3 }], area: [-760, 940, -560, 900], open: heath, roads: () => Object.values(IRONHAVEN.roads),
  ground: true,
  flocks: [
    { x: EYRIE.air.x, z: EYRIE.air.z, y: 34, r: 17, n: 2, kind: 2 },   // the eagles, turning in the rising air
    { x: 60, z: 600, y: 62, r: 60, n: 2, kind: 2 },       // buzzards over the Brow
    { x: -110, z: -30, y: 20, r: 36, n: 8, kind: 1 },     // gulls: over the harbour's quays,
    { x: 402, z: 40, y: 14, r: 26, n: 6, kind: 1 },       // the broken pier,
    { x: -610, z: 170, y: 13, r: 30, n: 5, kind: 1 },     // the west shore and its boat,
    { x: 20, z: 280, y: 16, r: 34, n: 6, kind: 1 },       // and the causeway
    { x: -300, z: 470, y: 15, r: 18, n: 3, kind: 3 },     // larks over the heath by both roads
    { x: 300, z: 480, y: 15, r: 20, n: 3, kind: 3 },
    { x: -620, z: -180, y: 15, r: 20, n: 3, kind: 3 },
    { x: 620, z: -330, y: 11, r: 28, n: 6, kind: 0 },     // crows about the fields
    { x: 480, z: 620, y: 12, r: 26, n: 5, kind: 0 },      // and over the Crypt's grey ones
    { x: 20, z: 316, y: 3.4, r: 18, n: 6, kind: 4 },      // swallows at the causeway's foot
    { x: -500, z: -720, y: 52, r: 44, n: 3, kind: 5 },    // ravens over the Old Workings
  ],
  /* the lake's fish: along its length, wherever there is a man's depth at the lowest water */
  fish: { n: 90, min: 1.2, line: () => [-540, -440, -340, -240, -140, -40, 60, 160, 260, 360, 460, 560, 660].map((x) => ({ x, z: LAKE.z })), span: (L) => [0, L.length - 2], half: () => 250, level: () => H.lake - 1.2, dist: byLake },
  water: { dir: () => [1, 0] },
  where(x, z) { const h = Land.heightAt(x, z); if (h > 285) return 'crag'; if (byLake(x, z) < 45) return 'shore'; return x > -240 && x < 240 && z > -545 && z < -40 ? null : 'heath'; },
  stock: IRON_STOCK,
  deer: [
    { id: 'brow', x: -400, z: 560, n: 5 },        // under the Brow's west end, seen from the old road
    { id: 'east', x: 560, z: 330, n: 6 },         // the open heath east of the lake's south shore
    { id: 'north', x: -430, z: -400, n: 5 },      // between the west gate and the mine
    { id: 'crypt', x: 330, z: 560, n: 4 },
  ],
  herons: [{ x: -560, z: 60 }, { x: 330, z: -20 }, { x: 560, z: 290 }, { x: -250, z: 300 }],
  pigeons: [{ x: -330, z: 610, n: 5 }, { x: 180, z: 520, n: 6 }, { x: -560, z: -260, n: 5 }, { x: 700, z: 300, n: 5 }, { x: 420, z: 500, n: 4 }, { x: -120, z: 480, n: 5 }],
  calls: {
    heath: [{ name: 'lark', every: [6, 12], far: [16, 38], up: 22, vol: 1 }, { name: 'crow_caw', every: [22, 50], far: [30, 60], up: 9, vol: 0.9 }],
    shore: [{ name: 'swallow', every: [14, 34], far: [10, 24], up: 5, vol: 0.8 }, { name: 'crow_caw', every: [40, 90], far: [40, 70], up: 10, vol: 0.6 }],
    crag: [{ name: 'raven_croak', every: [18, 44], far: [20, 50], up: 26, vol: 1.5 }],
  },
};
