// The ground truth of the region that is loaded: heights, river, roads, masks. Data only; rendering reads it.
// One unit is one metre. North is -z, east is +x. The sea and the river sit at y = 0.
/* One region is loaded at a time (backlog 4.1; Session 3331). A region's land is a definition, a plain object:
     id, name   what it is called in the code and on the screen
     raw(x, z)  the height of its land at any point, on its square or off it, worked out and never stored
     river      its river's line, or none; roads, fields, places: its own, as the vale's below
     forest(x, z)   where woods grow, 0..1
     paint(g, T)    mask A, painted on the canvas with T's `X`, `Z`, `stroke` and `disc`
     holes      where its land is not drawn (render/terrain.js)
     high       how far up its hill country begins: metres added to the heights at which grass gives way to scrub, wood
                to bare flank and rock to snow (0 in the vale, whose floor is at the sea's level)
     flora      its own rules for what is scattered on it (render/flora.js, `RULES`)
     origin     where its middle lies in the world, [x, z], the vale's being [0, 0]: two regions that join overlap by a
                strip in which their land is the same land (world/regions.js)
     ways       where it is walked out of into a neighbour (world/regions.js, `wayAt`): the edge ('w', 'e', 'n' or 's'),
                `at` and `half`, the middle and half the width of the way along that edge, and `to`, the neighbour
   `use(def)` bakes one into the grids below, in place, and everything here then answers for that region: `heightAt`,
   `maskAt`, `forestAt`, `riverDist`. The vale's definition, `VALE`, is this file's, and what it bakes is to the bit
   what this file baked before there were regions. The named lists below (`PLACES`, `RIVER`, `ROADS`, `FIELDS`,
   `TRACK`, `HOLES`) are the vale's, whatever is loaded; `region()` is the definition that is. The others are listed in
   world/regions.js */
import { sheet, fill } from './sheet.js';
import { clamp, lerp, sat, smooth, smax, gauss, fbm, ridged, hash2, spline, distToPath, pathNear, drain } from '../core/util.js';
import { HOUSES, ORATORY, TORS, CELLAR, SITES, denLine, DEN, TALL, SHRINE, HAMLET, jettyAt } from './layout.js';
import { farmPaint } from './farmstead.js';
import { hermitPaint } from './hermitage.js';   /* the hermit's garden (Session 3417), on a line of its own */
import { millPaint } from './mill.js';   /* the old windmill (Session 3440), on a line of its own */
import { woodcutPaint } from './woodcut.js';   /* the woodcutters' clearing (Session 3505), on a line of its own */
import * as Quarry from './quarry.js';   /* the old quarry (Session 3506), on a line of its own */
import * as Rath from './rath.js';   /* the ring fort under the west scarp (Session 3551), on a line of its own */
import { whalePaint } from './whale.js';   /* the whale's bones on the south-east strand (Session 3557), on a line of its own */
import * as Swallow from './sinkhole.js';   /* the swallow hole in the south meadow (Session 3559), on a line of its own */
import { oakPaint } from './oldoak.js';   /* the old oak in the south-west wood (Session 3560), on a line of its own */
import { chapelPaint } from './chapel.js';   /* the chapel in the wood south of the bay (Session 3581), on a line of its own */
import { enginePaint } from './engine.js';   /* the old war engine in the wood north of the west road (Session 3608), on a line of its own */
import { columnsPaint } from './columns.js';   /* the basalt columns south of the crypt hill (Session 3631), on a line of its own */
import { towerPaint } from './roundtower.js';   /* the round tower at the foot of the south wood (Session 3637), on a line of its own */
import { caravanPaint } from './caravan.js';   /* the broken caravan below the west road (Session 3692), on a line of its own */
import { bouldersPaint } from './boulders.js';   /* the rockfall under the west mountain (Session 3695), on a line of its own */
import { minePaint } from './minehead.js';   /* the old mine head in the south wood (Session 3713), on a line of its own */
import { crannogPaint } from './crannog.js';   /* the crannog off the south-east shore (Session 3752), on a line of its own */
import { barnPaint } from './barn.js';   /* the old tithe barn in the west meadow (Session 3772), on a line of its own */
import { lodgePaint } from './huntlodge.js';   /* the old hunting lodge in the west wood (Session 3820), on a line of its own */
import { tiltPaint } from './tiltyard.js';   /* the old tiltyard in the west meadow (Session 3865), on a line of its own */
import { cliffPaint } from './cliffstair.js';   /* the cliff stair in the north-east wood (Session 3883), on a line of its own */
import { keepPaint } from './keepworks.js';   /* the unfinished keep on the far west heights (Session 3889), on a line of its own */
import { dovePaint } from './dovecote.js';   /* the old dovecote under the west rock face (Session 4109), on a line of its own */
import { theatrePaint } from './theatre.js';   /* the old theatre south of the pasture (Session 3639), on a line of its own */
import { climbWorld } from './layout.js';   /* the broken walk on the crypt hill (Session 3392), on a line of its own */
import { BARROW, barrowAt } from './layout.js';   /* the barrow (Session 3389), on a line of its own */
import * as Pass from './pass.js';
import { hollowPaint } from './hollow.js';
import { vcaveHoles } from './valecave.js';   /* the cave behind the falls (Session 3428), on a line of its own */

export const SIZE = 2048, RES = 2, N = SIZE / RES + 1, HALF = SIZE / 2, WATER = 0;

export const PLACES = {
  spawn: { x: 6, z: 540 },
  crypt: { x: 4, z: 566 },
  village: { x: -40, z: 150, r: 95, y: 7.2 },
  bridge: { x: 112, z: 30 },
  camp: { x: 60, z: -394, y: 6.2 },
  gate: { x: 60, z: -436 },
  tower: { x: 540, z: -130 },
  falls: { x: -140, z: -430 },
  lake: { x: 540, z: 370 },
  farm: { x: 110, z: 250 },
};

export const RIVER = spline([[-140, -428], [-128, -380], [-96, -300], [-40, -210], [20, -130], [72, -55], [112, 30], [165, 125], [240, 215], [330, 290], [430, 340], [540, 370]], 4);
export const ROADS = {
  /* over An Dearg the road keeps the bridge's own line (world/build.js, `bridge`: turned 0.311 rad, 19 m each way) and turns only past its ends (Session 4150) */
  main: spline([[2, 552], [6, 500], [-12, 430], [-44, 340], [-52, 250], [-46, 196], [-40, 150], [-22, 104], [30, 62], [84, 38], [92.9, 36.1], [112, 30], [131, 23.9], [137.7, 21.7], [148, 8], [158, -40], [150, -120], [122, -210], [92, -300], [66, -356], [60, -400], [60, -438]], 3),
  east: spline([[158, -40], [230, -52], [320, -40], [420, -70], [490, -108], [536, -128]], 3),
  west: spline([[-40, 150], [-110, 158], [-200, 150], [-320, 128], [-460, 110], [-620, 70], [-800, 40], [-1000, 30]], 3),
  farm: spline([[-40, 150], [10, 190], [70, 236], [94, 251.5], [112, 253], [132, 253], [156, 268], [250, 300], [282, 312], [294, 331], [297, 349]], 3),   /* on into the hamlet at the river's mouth (Session 3366; it ended on the bank at (318, 316)); through the farmyard, between the house and the barn, about 5 m from each wall, the barn moved 2 m south for it (Session 3415: it ran through the barn) */
};
// Tilled and walled fields: centre, half sizes, rotation, kind.
export const FIELDS = [
  { x: 74, z: 306, hx: 44, hz: 32, rot: 0.2, kind: 'wheat' },
  { x: 168, z: 214, hx: 34, hz: 28, rot: -0.15, kind: 'wheat' },
  { x: -150, z: 262, hx: 40, hz: 30, rot: 0.1, kind: 'pasture' },
  { x: -18, z: 300, hx: 20, hz: 24, rot: 0.05, kind: 'wheat' },
];

/* Ashenmoor's garden walls (Session 4193; raised by world/ashenmoor-walls.js, which says what each word means; the plan:
   docs/regions/ashenmoor-finished.md). They are here because the ground is painted by them: no bush against a wall's foot, and a trodden way through each gate.
   A `ring` runs round and back to where it began. Who walks where decides the gates: each stands where the village's own ways cross its wall */
export const ASHEN = {
  walls: [
    { id: 'c3', ring: true, h: 1.1, pts: [[-58.2, 247], [-79, 245], [-80, 204], [-53.6, 201.5], [-55.6, 215.2], [-57, 231]] }, { id: 'c3-orchard', h: 0.95, pts: [[-56.3, 222.5], [-79.5, 224]] },
    { id: 'c4', ring: true, h: 1.1, pts: [[-45.6, 247], [-43.9, 223], [-41.3, 203.5], [-12, 205], [-12, 246]] }, { id: 'c4-orchard', h: 0.95, pts: [[-44.5, 231.5], [-12, 232]] },
    { id: 'mira', ring: true, h: 1.0, pts: [[-38.6, 201], [-37.4, 187], [-34.9, 177.7], [-23, 174.8], [-9, 183.5], [-13, 201]] },
    { id: 'edna', ring: true, h: 1.05, pts: [[-62.5, 147], [-62, 122], [-118, 124], [-119, 153], [-106.2, 152], [-79.8, 149.2]] }, { id: 'edna-c2', h: 0.95, pts: [[-93, 150.6], [-93, 123.1]] },
    { id: 'fold', h: 1.15, pts: [[-89.2, 174.7], [-68.5, 172.5], [-68, 160.5], [-96.8, 162.8], [-112, 164], [-112.4, 174.7]] },   /* its south side by the oratory is the churchyard's own wall */
    { id: 'c1', ring: true, h: 1.05, pts: [[-38, 126.3], [-31, 110], [-26.3, 97], [-36, 88], [-61.7, 94], [-61.7, 121.7]] },
    { id: 'paddock', h: 1.1, pts: [[-11.3, 131.3], [-9.5, 132.2], [5, 133], [26, 106], [13, 90.5], [-8.5, 109.3], [-17, 113.5]] },
    { id: 'lane', h: 0.9, pts: [[-66, 246.4], [-66, 262]] },
  ],
  hurdles: [[[-89, 162.6], [-89, 174.5]], [[-1.5, 103.6], [8.5, 114], [13, 122.3]], [[-11.1, 120.7], [-11.1, 110.9]], [[-45.6, 124.6], [-46, 117], [-57, 112], [-61.3, 112]]],
  /* `w` the clear way between its stones, `way` the path trodden through it, from the road in to the door */
  gates: [
    { wall: 'c3', x: -55.6, z: 215.2, w: 2.2, hinge: -1, way: [[-50.5, 216.1], [-55.6, 215.2], [-58.6, 214.7]] }, { wall: 'c4', x: -43.5, z: 220.1, w: 2.2, way: [[-47.5, 219.3], [-43.5, 220.1], [-31.8, 222.4]] },
    { wall: 'c1', x: -30.7, z: 109.2, w: 2.2, hinge: -1, way: [[-28, 111.4], [-30.7, 109.2], [-36.5, 104.7]] }, { wall: 'mira', x: -37.4, z: 187, w: 2.8, way: [[-42.5, 186.9], [-37.4, 187], [-34, 187.6]] },
    { wall: 'edna', x: -79.8, z: 149.2, w: 2.2, way: [[-79.4, 153.5], [-79.8, 149.2], [-80.7, 145.7]] }, { wall: 'edna', x: -106.2, z: 152, w: 2.2, hinge: -1, way: [[-106.4, 155.8], [-106.2, 152], [-105.7, 145.6]] },
    { wall: 'paddock', x: -5.5, z: 106.7, w: 2.4, field: true, way: [[-19, 106], [-10.5, 104.6], [-5.5, 106.7], [-2.5, 109.5]] },
    { wall: 'fold', x: -103.4, z: 163.3, w: 2.4, bare: true, way: [[-103.3, 159.5], [-103.4, 163.3], [-104, 176]] }, { wall: 'fold', x: -96.8, z: 162.8, w: 2, field: true, way: [[-96.5, 159.5], [-96.8, 162.8], [-97, 165]] }, { wall: 'fold', x: -78, z: 161.3, w: 2.4, field: true, shut: true },
    { wall: 'c3-orchard', x: -71, z: 223.45, w: 1.5, bare: true }, { wall: 'c4-orchard', x: -31, z: 231.7, w: 1.5, bare: true },
  ],
  /* the green in the square, its oak, and the gardens' beds [x, z, yaw, half its length, half its depth, what grows in it] (Session 4194; raised by world/ashenmoor-green.js) */
  green: { x: -45.1, z: 150.3, r: 9.6 }, oak: { x: -52.65, z: 148.7 },
  beds: [
    [-76, 211, 1.5708, 2.4, 1.3, 'kale'], [-37.6, 217.3, 0, 2.8, 1.5, 'kale'], [-37.8, 212.6, 0, 3, 1.5, 'kale'], [-38.5, 228.4, 0, 3.2, 1.5, 'beans'], [-34.5, 208, 0, 3, 1.5, 'turnips'],
    [-34.3, 197, 0, 2.6, 1.6, 'herbs'], [-27.5, 196.5, 0, 2.2, 1.2, 'lavender'], [-67, 141, 1.5708, 3.6, 1.6, 'physic'], [-71, 143.5, 1.5708, 2.2, 1.2, 'herbs'],
    [-98.5, 147, 0, 2.6, 1.4, 'beans'], [-34.5, 99, 0.9, 2.6, 1.3, 'leeks'], [-37.5, 114.8, 0, 2.2, 1.1, 'turnips'],
  ],
};

let heights = null;                      // the loaded region's, as every grid below: `use` sets them, `look` for as long as something is worked out
let R = null;                            // the region that is loaded
let riverDF = null, riverDT = null;
const DFN = 513, DFS = SIZE / (DFN - 1);
let maskData = null;                     // RGBA bytes of mask A at 1 m: R road, G cobble, B crop
export const MASK_N = 2048;
export let maskCanvas = null;
export let maskB = null;                 // 512² RGBA: R forest shade, G flowers, B wet, A 1 less what hares graze (render/life.js)
export const MASKB_N = 512;

/* how far each point lies from a region's river and how far along it: worked out once a region and kept with its
   definition (2 MB), since a neighbour's land is asked for its height while another's is loaded */
function riverField(def) { for (const _ of riverRows(def)); return def.field; }
/* (a few rows at a time, for `ahead`; the definition has it when it is whole, and not before) */
function* riverRows(def) {
  if (def.field) return;
  const riverDF = new Float32Array(DFN * DFN), riverDT = new Float32Array(DFN * DFN), RIVER = def.river;
  if (!RIVER) { riverDF.fill(99); def.field = { df: riverDF, dt: riverDT }; return; }
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (const p of RIVER) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); minz = Math.min(minz, p.z); maxz = Math.max(maxz, p.z); }
  const near = pathNear(RIVER), at = [0, 0];
  for (let j = 0; j < DFN; j++) { if (j % 8 === 7) { yield; if (def.field) return; } for (let i = 0; i < DFN; i++) {
    const x = i * DFS - HALF, z = j * DFS - HALF;
    const k = j * DFN + i;
    if (x < minx - 90 || x > maxx + 90 || z < minz - 90 || z > maxz + 90) { riverDF[k] = 99; riverDT[k] = 0; continue; }
    near(x, z, at);
    riverDF[k] = at[0]; riverDT[k] = at[1];
  } }
  if (!def.field) def.field = { df: riverDF, dt: riverDT };   /* (someone may have needed it meanwhile and worked it out) */
}
function sampleGrid(arr, n, cell, x, z) {
  const fx = clamp((x + HALF) / cell, 0, n - 1.001), fz = clamp((z + HALF) / cell, 0, n - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const k = j * n + i;
  return (arr[k] * (1 - u) + arr[k + 1] * u) * (1 - v) + (arr[k + n] * (1 - u) + arr[k + n + 1] * u) * v;
}
export const riverDist = (x, z) => sampleGrid(riverDF, DFN, DFS, x, z);
/* the same of a region's own river, whichever is loaded: for a definition's `raw` */
export const riverOf = (def, x, z) => sampleGrid((def.field || riverField(def)).df, DFN, DFS, x, z);
export const riverT = (x, z) => sampleGrid(riverDT, DFN, DFS, x, z);
export const riverTOf = (def, x, z) => sampleGrid((def.field || riverField(def)).dt, DFN, DFS, x, z);
/* where water lies at a place of the loaded region: the sea's level, or a river's that runs at a height (a definition's
   `water`; the Deepwood's An Dearg, Session 3340). For the rules of wading and swimming to ask, as `p.y < 0` asks today */
/* `y`, for one who can be under it: a room in the rock below a river (the Gilded Coast's falls; Session 3702) */
export const waterAt = (x, z, y) => (R.swell ? R.swell(x, z, y) /* the open sea's own, which goes under the sea's level as well as over it (world/swell.js; Session 3805) */ : R.water ? Math.max(WATER, R.water(x, z, y)) : WATER);

// The height of the land at any point, on or off the playable square. Analytic, so the far backdrop uses it too.
export function rawHeight(x, z) { return R.raw(x, z); }
/* (Noise lies between -1 and 1, so where a term is nothing whatever its noise says, the noise is not asked: every such line below
   begins with the farthest it could reach. The same land to the bit in half the sums; Session 3759) */
function valeRaw(x, z) {
  let h = 11 + fbm(x * 0.0023, z * 0.0023, 4, 11) * 15 + fbm(x * 0.0063 + 50, z * 0.0063, 3, 31) * 11 + fbm(x * 0.014, z * 0.014, 3, 23) * 2.8 + fbm(x * 0.05, z * 0.05, 2, 29) * 0.6;
  h = smax(h, 1.7, 4);

  // the hill you wake on, and the knoll the watchtower keeps
  h += gauss(Math.hypot(x - 2, (z - 570) * (z < 570 ? 1.0 : 0.6)), 125) * 80;
  h += gauss(Math.hypot(x - 540, z + 130), 62) * 15;

  // southern hills behind the start, and the western range with the road's pass through it
  const south = z + 60 <= 700 ? 0 : smooth(700, 1050, z + fbm(x * 0.004, 1.7, 2, 3) * 60);
  if (south > 0) h += south * (24 + ridged(x * 0.003 + 5, z * 0.003, 5, 44) * 190);
  const west = x - 60 >= -640 ? 0 : smooth(-640, -1000, x + fbm(z * 0.004, 7.7, 2, 6) * 60) * (1 - 0.8 * gauss(z - 44, 80));
  if (west > 0) h += west * (30 + ridged(x * 0.003 + 9, z * 0.003, 5, 42) * 260);

  // the lake, and the sea it opens to in the south-east
  let ld = Math.hypot(x - 540, (z - 370) * 1.15);
  if (ld - 46 < 330) {
    ld += fbm(x * 0.01, z * 0.01, 2, 8) * 46;
    h = lerp(h, 0.7, smooth(330, 250, ld) * 0.85);
    h = lerp(h, -9, smooth(246, 150, ld));
  }
  if (x > 640 && z + 90 > -120) h = lerp(h, -22, smooth(640, 940, x) * smooth(-120, 160, z + fbm(x * 0.003, 2.2, 2, 12) * 90));

  // the river: a floodplain, then the channel
  let wet = 0;
  if (z > -440) {
    const vf = VALE.field || riverField(VALE), rd = sampleGrid(vf.df, DFN, DFS, x, z);
    if (rd < 80) {
      const w = lerp(6, 11.5, sampleGrid(vf.dt, DFN, DFS, x, z));
      wet = smooth(w + 44, w + 5, rd);
      h = lerp(h, Math.min(h, 1.25), wet * 0.92);
      h = lerp(h, -2.6, smooth(w, w * 0.25, rd));
    }
    const pd = Math.hypot(x + 140, z + 414);
    wet = Math.max(wet, smooth(44, 20, pd));
    h = lerp(h, -3.4, smooth(30, 13, pd));
  }

  // pads: the village on its rise, the camp at the gate's foot
  const vd = Math.hypot(x + 40, z - 150);
  h = lerp(h, 7.2 + (h - 7.2) * 0.2, smooth(125, 58, vd));
  const cd = Math.hypot((x - 60) * 0.8, z + 398);
  const pad = Math.max(smooth(78, 40, cd), smooth(47, 41.5, Math.abs(x - 60)) * smooth(-520, -511, z) * smooth(-412, -428, z));
  h = lerp(h, 6.2, pad);

  // the northern wall: a cliff the gate is cut into, and the mountains behind it
  const calm = smooth(70, 230, Math.abs(x - 60));
  const nz = z - 46 >= -330 ? 0 : z + fbm(x * 0.0045, 3.3, 2, 5) * 46 * calm;
  let mont = smooth(-440, -1010, nz);
  h += smooth(-330, -420, nz) * 9 * (1 - pad) * (1 - wet);
  if (nz < -415) {
    // two tiers with a ledge between, ribbed into buttresses; one sheer face where the gate stands
    // buttresses every twenty metres or so, standing out of the face (Session 3219), but not within a hundred metres of the falls, where the glide flies
    const rib = (fbm(x * 0.03, z * 0.004, 2, 71) * 10 + (ridged(x * 0.045, 1.7, 2, 83) - 0.5) * 9 * smooth(60, 110, Math.abs(x + 140))) * smooth(45, 130, Math.abs(x - 60));
    const ledge = (24 + fbm(x * 0.008, 9.1, 2, 73) * 16) * calm;
    /* Session 3310 (his note on 3296: "looks like I used the cliff/elevation eraser tool, and just flattened the mountain
       straight down ... the edges of the cliffs are way too square"). Away from the gate's sheer face and the falls' own
       cleft: the line of each tier's edge wanders at the scale of a few metres as well as tens (`wob`), a fifth of each
       tier's height comes as a wider, gentler apron, so the lip rounds over and the foot spreads (`soft`), and the face
       between is lumped, more at its middle than at its lip or foot (`lump`). The tops of the tiers stay where they were */
    const wild = calm * smooth(8, 30, Math.abs(x + 140));
    const wob = (fbm(x * 0.045, z * 0.045, 3, 77) * 7 + fbm(x * 0.13, z * 0.13, 2, 79) * 2) * wild;
    const sa = (a, b, v, foot) => lerp(smooth(a, b, v), smooth(a + foot, b - 9, v), 0.22 * wild);
    /* the upper tier's foot stays where it stood and its edge wanders only back into the wall: the ledge between them is the way to the pool */
    let cliffA = sa(-420, -436, nz + rib + wob, 7), cliffB = sa(-436 - ledge, -452 - ledge, nz + rib * 1.7 + Math.max(wob * 1.3, -0.5), 0);
    const lump = fbm(x * 0.07, z * 0.07, 3, 78) * wild;
    const notch = smooth(41, 38.5, Math.abs(x - 60)) * smooth(-482, -479, z);
    const cleft = smooth(9, 5, Math.abs(x + 140)) * smooth(-470, -462, z) * 0.55;
    const cut = 1 - Math.max(notch, cleft);
    cliffA *= cut; cliffB *= cut; mont *= 1 - notch;
    const hA = 52 + fbm(x * 0.011, 4.4, 2, 74) * 14 * calm, top = 112 + fbm(x * 0.02, z * 0.02, 3, 9) * 9;
    h += cliffA * hA + cliffB * (top - hA) + mont * (40 + ridged(x * 0.0032, z * 0.0032, 5, 41) * 430);
    h += lump * (cliffA * (1 - cliffA) * 4 * 5 + cliffB * (1 - cliffB) * 4 * 6);
  }
  if (x > TRACK.box[0] && x < TRACK.box[1] && z > TRACK.box[2] && z < TRACK.box[3]) h = trackCut(h, x, z);
  if (x > -134 && x < -40 && z > -462 && z < -438 && !walking) h = walkCut(h, x, z);
  // the west road's pass out of the vale: a defile between rock walls to a crest at the edge (world/pass.js; Session 3337)
  h = Pass.cut(h, x, z);
  h = Quarry.cut(h, x, z);   /* the old quarry in the south ridge's east flank (world/quarry.js; Session 3506): its floor, benches and haul road */
  h = Rath.cut(h, x, z);   /* the ring fort under the west scarp (world/rath.js; Session 3551): its green, bank, ditch and causeway */
  h = Swallow.cut(h, x, z);   /* the swallow hole in the south meadow (world/sinkhole.js; Session 3559): its floor and the ground fallen in round it */
  return h;
}

/* The worn way along the tier from the track's top to the pool (`TRACK.on`; Session 3316, his note on 3310: "the bottom two
   rows of images still look way off. We have random jagged spikes of terrain, but the path texture is painted over them as
   if they're not extremely jagged"). The way was only painted on the land: where the upper tier's foot wanders out
   towards the lower tier's lip the ledge between them is a hogback, and the way ran up and over its points. Now it is
   worn into the ledge: its height along it is the land's own, evened over some metres, it is level across for `w` either
   side, and it meets the land beside it over `fil` metres, a fillet up to the face or a rounded edge down to the lip.
   Its first point is the track's last, at the track's height */
const WALK = { w: 1.7, fil: 2.6, even: 7 };
let walking = false, walkLine = null;
function walkProfile() {
  walking = true;
  const P = TRACK.on, line = [], top = TRACK.pts[TRACK.pts.length - 1][2];
  let t = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += 1) line.push({ x: ax + (bx - ax) * s / L, z: az + (bz - az) * s / L, t: t + s });
    t += L;
  }
  const [ex, ez] = P[P.length - 1]; line.push({ x: ex, z: ez, t });
  const raw = line.map((q) => valeRaw(q.x, q.z));
  /* evened: a running mean over `even` metres either side, which takes the hogback's points out and keeps the ledge's rise */
  line.forEach((q, k) => { let a = 0, n = 0; for (let j = Math.max(0, k - WALK.even); j <= Math.min(raw.length - 1, k + WALK.even); j++) { a += raw[j]; n++; } q.y = a / n; });
  /* from the track's top it eases over its first eight metres from the track's height to the ledge's own */
  line.forEach((q) => { q.y = lerp(top, q.y, smooth(0, 8, q.t)); });
  walking = false;
  return line;
}
function walkCut(h, x, z) {
  if (!walkLine) walkLine = walkProfile();
  const [e, t] = distToPath(walkLine, x, z);
  if (e > WALK.w + WALK.fil) return h;
  const k = Math.min(walkLine.length - 2, Math.max(0, Math.floor(t))), y = lerp(walkLine[k].y, walkLine[k + 1].y, clamp(t - k, 0, 1));
  /* fading out over the last metres of each end, where it meets the track and the pool's edge */
  const end = smooth(0, 3, t) * smooth(walkLine[walkLine.length - 1].t, walkLine[walkLine.length - 1].t - 3, t);
  return lerp(h, y, smooth(WALK.w + WALK.fil, WALK.w, e) * end);
}

/* The track at the falls (Session 3289; the plan's 2.7, "routes at the falls that pay"). The north wall's first tier, the
   ledge between An Dearg's two leaps, 70 to 77 m up, was reached by nothing but the glide. A track is cut across the face
   east of the lower fall: from the grass at its foot it climbs west to a turn under the spur beside the fall, then back
   east to the tier, and along the tier west you come to the ledge by the high fall's pool. Half way up the second leg
   the face has come down across it (world/build.js, `rockfall`): two pulls up a jumble of fallen blocks, where the
   track goes on 3.2 m higher. Each leg: points [x, z, y]; `step` is that rise, at `at` metres along the second leg and
   `len` long. The track is `w` either side of its line, the face over it a wall rising at least 2.5 m a metre, which the
   land's own rule makes a wall (actors/actor.js, a rise too steep to walk), and under it the face as it falls.
   First guesses, all of them */
export const TRACK = {
  w: 2.4, box: [-112, -14, -456, -412],
  pts: [[-26, -423, 15.5], [-86, -431, 38], [-88, -436.5, 38], [-36, -441.5, 67.5], [-49, -448, 70.6]],
  step: { leg: 2, at: 15, len: 4, rise: 3.2 },
  /* Session 3296 (his verdict on 3289: "the path continues forward uphill, but then dead ends"). The second leg came out
     facing east into the bank, with the tier behind you. Now its last leg turns back west onto the tier (no bank over it:
     the tier is its own way on), and `on` is the worn line west along the tier to the chest by the pool, cairns beside it
     (world/build.js, `rockfall`) */
  open: [1, 3],
  on: [[-49, -448], [-64, -449], [-82, -449.5], [-100, -450], [-116, -451.5], [-124, -452.5]],
};
/* the track's height at `s` metres along leg i (from its first point) */
export function trackY(i, s) {
  const [a, b] = [TRACK.pts[i], TRACK.pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), st = TRACK.step;
  if (i !== st.leg) return lerp(a[2], b[2], clamp(s / L, 0, 1));
  const g = (b[2] - a[2] - st.rise) / (L - st.len), run = Math.min(s, st.at) + Math.max(0, s - st.at - st.len);
  return a[2] + g * clamp(run, 0, L - st.len) + st.rise * smooth(st.at, st.at + st.len, s);
}
/* Session 3310: a leg is not a ruled line. Its middle wanders up to 1.4 m either side of the straight (`bend`), its
   half width breathes between about 1.9 and 2.9 m (`wide`), and both are nothing at the legs' ends, where they meet, and
   across the rockfall, whose blocks are laid on the straight (world/build.js) */
function calmAt(i, s, L) {
  let k = smooth(0, 7, s) * smooth(L, L - 7, s); const st = TRACK.step;
  if (i === st.leg) k *= 1 - smooth(st.at - 7, st.at - 3, s) * smooth(st.at + st.len + 6, st.at + st.len + 2, s);
  return k;
}
export const trackBend = (i, s, L) => fbm(s * 0.07, i * 5.3, 2, 91) * 2.2 * calmAt(i, s, L);
export const trackWide = (i, s, L) => TRACK.w + fbm(s * 0.11, i * 3.1, 2, 93) * 0.9 * calmAt(i, s, L);
/* where a point lies to leg i: metres along it, metres across it (+ toward the face, north) from its wandering middle, and whether it is beside it */
export function trackAt(i, x, z) {
  const [a, b] = [TRACK.pts[i], TRACK.pts[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  let nx = uz, nz = -ux; if (nz > 0) { nx = -nx; nz = -nz; }
  const px = x - a[0], pz = z - a[1], s = px * ux + pz * uz, sc = clamp(s, 0, L);
  const d0 = px * nx + pz * nz;   /* across from the straight: which leg is nearest is judged on this, as before the bend */
  return { s, d: d0 - trackBend(i, sc, L), d0, L, w: trackWide(i, sc, L), beside: s >= 0 && s <= L };
}
/* the track's wandering middle, a point every two metres */
export function trackLine() {
  const out = [];
  for (let i = 0; i < TRACK.pts.length - 1; i++) {
    const [a, b] = [TRACK.pts[i], TRACK.pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let nx = uz, nz = -ux; if (nz > 0) { nx = -nx; nz = -nz; }
    for (let s = 0; s < L; s += 2) { const m = trackBend(i, s, L); out.push({ x: a[0] + ux * s + nx * m, z: a[1] + uz * s + nz * m }); }
  }
  const e = TRACK.pts[TRACK.pts.length - 1]; out.push({ x: e[0], z: e[1] });
  return out;
}
function trackCut(h, x, z) {
  const n = TRACK.pts.length - 1;
  /* the bank first: over the track the face is a wall (the turn, leg 1, has none: the spur is its wall; nor the last, onto the tier). Under it the
     face falls away by itself. Its rise is never less than 2.2 m a metre, which the land's rule makes a wall; it steepens and
     eases along the track, and is lumped, so it reads as the face it was cut from (Session 3310) */
  for (let i = 0; i < n; i++) {
    if (TRACK.open.includes(i)) continue;
    const t = trackAt(i, x, z), W = t.w; if (!t.beside || t.d <= W || t.d > W + 9) continue;
    const u = t.d - W, rise = (2.8 + fbm(t.s * 0.09, i * 2.7, 2, 95) * 0.6) * u + fbm(x * 0.11, z * 0.11, 2, 96) * 1.1 * smooth(0.5, 3.5, u);
    h = lerp(h, Math.max(h, trackY(i, t.s) + rise), smooth(W + 9, W + 6, t.d));
  }
  /* then the track itself, the nearest leg's, a little high at the face's foot and low at its outer edge, smoothed into
     the bank over a metre; and beyond its outer edge the lip rounds over before the face drops (Session 3310: the edge
     was a ruled line, cut square) */
  let best = null;
  for (let i = 0; i < n; i++) {
    const t = trackAt(i, x, z), s = clamp(t.s, 0, t.L), e0 = t.beside ? Math.abs(t.d0) : Math.hypot(t.s - s, t.d0);
    if (!best || e0 < best.e0) best = { e0, e: t.beside ? Math.abs(t.d) : Math.hypot(t.s - s, t.d), y: trackY(i, s), d: t.d, w: t.w, out: t.d < 0 };
  }
  const { e, y, w: W } = best, tilt = clamp(best.d, -W, W) * 0.06;
  if (best.out) {
    const u = Math.max(0, e - W), lip = y + tilt - 0.35 * u - 0.5 * u * u + fbm(x * 0.15, z * 0.15, 2, 97) * 0.25 * smooth(0, 1, u);
    if (u < 4.5) h = lerp(h, Math.max(h, lip), smooth(4.5, 3, u));
  }
  /* Session 3316 (his note on 3310: "random jagged spikes of terrain ... we need to smooth those sections out better"). The
     land is drawn on a grid of two metres: a lump finer than that, or a bank whose foot turned up within a metre of the
     track's edge, came out as teeth along the track. The lumps of the bank and the lip are a few metres across now, and
     the track meets what stands over it in a rounded foot two metres wide, a grid's cell, falling from the bank's own rise */
  return e < W + 2 ? lerp(h, y + tilt, smooth(W + 2, W, e)) : h;
}


/* where the land is not drawn: the cellar under the inn, whose room lies below it (Session 3304). A turned rectangle,
   x and z its middle, hx and hz its half sizes along the house's own axes, yaw the house's (render/terrain.js) */
export const HOLES = [CELLAR].map((c) => { const h = HOUSES.find((q) => q.id === c.house), mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2;
  return { x: h.x + mx * Math.cos(h.yaw) + mz * Math.sin(h.yaw), z: h.z - mx * Math.sin(h.yaw) + mz * Math.cos(h.yaw), hx: (c.x1 - c.x0) / 2 + 0.05, hz: (c.z1 - c.z0) / 2 + 0.05, yaw: h.yaw }; });
HOLES.push(...vcaveHoles());   /* the mouth of the cave behind the falls, in the cliff's foot (world/valecave.js; Session 3428) */
HOLES.push(...Rath.rathHoles());   /* the stair's well down into the ring fort's souterrain (world/rath.js; Session 3551) */
HOLES.push(...Swallow.swallowHoles());   /* the swallow hole, under its rim (world/sinkhole.js; Session 3559) */
export function heightAt(x, z) {
  if (x < -HALF || x > HALF || z < -HALF || z > HALF) return rawHeight(x, z);
  const fx = clamp((x + HALF) / RES, 0, N - 1.0001), fz = clamp((z + HALF) / RES, 0, N - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * N + i;
  // match the mesh's triangle split (diagonal from (i,j+1) to (i+1,j))
  const a = heights[k], b = heights[k + 1], c = heights[k + N], d = heights[k + N + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function normalAt(x, z, out) {
  const e = 1.5;
  const dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  const l = Math.hypot(dx, 2 * e, dz);
  out.x = -dx / l; out.y = (2 * e) / l; out.z = -dz / l;
  return out;
}
export function slopeAt(x, z) {
  const e = 1.5;
  const dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}
export const heightGrid = () => heights;

// Mask A, painted with a canvas at 1 m a pixel: R the dirt road, G cobbles and trodden pads, B crops.
// The one canvas is painted over for each region that is loaded (the ground's texture is made from it, render/shared.js).
const buildMasks = () => drain(maskRows(maskCanvas || (maskCanvas = document.createElement('canvas'))));
/* on the canvas `c`: a `paint` that is itself in steps is painted in steps, and what a step laid is worked out before the next (Session 3802) */
function* maskRows(c) {
  c.width = c.height = MASK_N;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.filter = 'none'; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000'; g.fillRect(0, 0, MASK_N, MASK_N);
  const X = (x) => (x + HALF) * (MASK_N / SIZE), Z = (z) => (z + HALF) * (MASK_N / SIZE);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round'; g.lineJoin = 'round';
  /* A blurred shape is drawn inside a window cut to fit it (Session 3413). The canvas blurs a layer as large as what it
     may draw on, so each small disc cost as much as the whole map (65 ms here, 114 of them): five places added in one
     night took the vale's load from 4 s to 8.5 s. The window is whole pixels and wider than the blur reaches. Drawn so,
     111 of the vale's 114 come out the same to the bit; three differ by a level in a few pixels (the canvas rounds a
     layer by where it lies), and the masks, and the trees scattered from them, must be what they were (the `saves` suite
     hashes them). It is how far the layer lies across that counts, so those have a window that begins at the map's west edge
     and is as short as any (Session 3759; until then they were drawn whole, and four shapes and the theatre's and the columns'
     were 0.75 s of the vale's 0.85). `WEST` names them by where they are, in quarter pixels: the crypt hill's tor and two
     discs of the hollow; and one of the Deepwood's 24, by its road. A shape added later needs no entry, but must be drawn
     through `cut`, `disc` or `stroke` */
  const WEST = R === VALE ? ['4056,6508,80', '7584,3820,48', '7622,3772,29'] : R.id === 'deepwood' ? ['2956,3124,80'] : [];
  const cut = (x0, z0, x1, z1, pad, draw) => {
    const west = WEST.includes(Math.round((x0 + x1) * 2) + ',' + Math.round((z0 + z1) * 2) + ',' + Math.round(pad * 4));
    g.save(); g.beginPath(); const a = west ? 0 : Math.floor(x0 - pad), b = Math.floor(z0 - pad); g.rect(a, b, Math.ceil(x1 + pad) - a, Math.ceil(z1 + pad) - b); g.clip(); draw(); g.restore();
  };
  const stroke = (path, w, col, blur) => {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of path) { const x = X(p.x), z = Z(p.z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    cut(x0, z0, x1, z1, w / 2 + (blur || 0) * 4 + 4, () => {
      g.filter = blur ? `blur(${blur}px)` : 'none';
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); path.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke();
    });
  };
  const disc = (x, z, r, col, blur) => cut(X(x) - r, Z(z) - r, X(x) + r, Z(z) + r, blur * 4 + 4, () => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); });
  const w = R.paint(g, { X, Z, stroke, disc, cut }); if (w && w.next) for (const _ of w) { g.getImageData(0, 0, 1, 1); yield; }
  g.getImageData(0, 0, 1, 1); yield;   /* (what was asked for is drawn as a pixel of it is read) */
  g.filter = 'none'; g.globalCompositeOperation = 'source-over';
  /* read a band at a time: all of it at once is a tenth of a second (Session 3886) */
  const all = new ImageData(MASK_N, MASK_N), by = 64; for (let y = 0; y < MASK_N; y += by) { all.data.set(g.getImageData(0, y, MASK_N, Math.min(by, MASK_N - y)).data, y * MASK_N * 4); yield; }
  return all;
}
const PASS = [{ x: -996, z: 30 }, { x: -1008, z: 31.2 }, { x: -1030, z: 33.6 }];
function valePaint(g, { X, Z, stroke, disc, cut }) {
  // crops first (blue)
  for (const f of FIELDS) {
    if (f.kind !== 'wheat') continue;
    const e = Math.hypot(f.hx, f.hz);   /* (in a window of its own, as a disc is: `cut`; Session 3587) */
    cut(X(f.x) - e, Z(f.z) - e, X(f.x) + e, Z(f.z) + e, 8, () => { g.save(); g.translate(X(f.x), Z(f.z)); g.rotate(-f.rot); g.filter = 'blur(1.2px)';   /* (the canvas turns the other way from the walls, its y being z; Session 4198) */
      g.fillStyle = '#0000ff'; g.beginPath(); g.rect(-f.hx + 1, -f.hz + 1, f.hx * 2 - 2, f.hz * 2 - 2); g.rect(-f.hx * 0.08 - 1.9, -f.hz + 1, 3.8, 6); g.fill('evenodd'); g.restore(); });   /* (none is sown in the gateway: the second square is left out of the first) */
  }
  /* along every field's wall a strip too faint to see, in which no tree, bush or strewn rock stands (render/flora.js asks for less than 0.03), and at the gap in its
     north wall (0.42 to 0.5 of the way along; world/build.js, `farm`) the ground worn by carts, a little way out and in (Session 4198) */
  for (const f of FIELDS) {
    const c = Math.cos(f.rot), s = Math.sin(f.rot), P = (lx, lz) => ({ x: f.x + lx * c + lz * s, z: f.z - lx * s + lz * c }), gx = -f.hx * 0.08;
    stroke([P(-f.hx, -f.hz), P(f.hx, -f.hz), P(f.hx, f.hz), P(-f.hx, f.hz), P(-f.hx, -f.hz)], 8, '#0c0000', 0);
    stroke([P(gx, -f.hz - 4), P(gx, -f.hz + 5.5)], 3, '#700000', 1.4); stroke([P(gx, -f.hz - 2), P(gx, -f.hz + 4.5)], 1.8, '#700000', 0.9);
  }
  /* Ashenmoor's garden walls (Session 4193): the same faint strip along each, and the way trodden through each gate, under the roads they come to */
  { const L = (pts) => pts.map(([x, z]) => ({ x, z })); for (const w of ASHEN.walls) stroke(L(w.ring ? [...w.pts, w.pts[0]] : w.pts), 5, '#0c0000', 0); for (const q of ASHEN.gates) if (q.way) { stroke(L(q.way), 2.4, '#600000', 0.9); stroke(L(q.way), 1.5, '#a00000', 0.6); } }
  // roads (red): a soft shoulder and a worn core
  for (const k in ROADS) { stroke(ROADS[k], k === 'main' ? 6.5 : 5, '#700000', 2.2); stroke(ROADS[k], k === 'main' ? 3.4 : 2.6, '#900000', 0.8); }
  // the west road's last of the vale, from where it ended to the edge, onto the Deepwood road's beginning (Session 3333)
  stroke(PASS, 5, '#700000', 2.2); stroke(PASS, 2.6, '#900000', 0.8);
  // cobbles and trodden ground (green)
  disc(-40, 150, 17, '#00ff00', 3);
  stroke(ROADS.main.filter((p) => p.z > 84 && p.z < 214), 7, '#00c000', 2);
  stroke(ROADS.west.filter((p) => p.x > -96), 6, '#00c000', 2);
  stroke(ROADS.farm.filter((p) => p.x < 0), 6, '#00c000', 2);
  /* the green in the square is laid over the cobbles: grass, with trodden earth under the oak's seat; and the turned earth of the gardens' beds (Session 4194) */
  { const q = ASHEN.green, o = ASHEN.oak; cut(X(q.x) - q.r, Z(q.z) - q.r, X(q.x) + q.r, Z(q.z) + q.r, 8, () => { g.globalCompositeOperation = 'source-over'; g.filter = 'blur(0.6px)'; g.fillStyle = '#0c0000'; g.beginPath(); g.arc(X(q.x), Z(q.z), q.r, 0, 7); g.fill(); }); disc(o.x, o.z, 2, '#a00000', 0.7);
    for (const [x, z, a, w, d] of ASHEN.beds) { const c = Math.cos(a) * (w - d), s = Math.sin(a) * (w - d); stroke([{ x: x - c, z: z + s }, { x: x + c, z: z - s }], d * 2 + 0.8, '#900000', 0.6); } }
  disc(60, -396, 20, '#009000', 7);
  disc(60, -428, 26, '#00d000', 5);
  cut(X(21), Z(-514), X(99), Z(-430), 16, () => { g.filter = 'blur(3px)'; g.fillStyle = '#00ff00'; g.fillRect(X(21), Z(-514), X(99) - X(21), Z(-430) - Z(-514)); });
  disc(540, -130, 13, '#006000', 5);
  // the track at the falls, worn (no rock is strewn on it, render/flora.js)
  // and on from its top along the tier to the pool, a trodden core down both so the grass gives way (Session 3296)
  const way = [...trackLine(), ...TRACK.on.slice(1).map(([x, z]) => ({ x, z }))];   /* along the track's wandering middle (Session 3310) */
  stroke(way, 2.6, '#600000', 1.2); stroke(way, 1.3, '#8c0000', 0.8);
  // the tor on the crypt hill (world/build.js, `TOR`): no tree or strewn rock grows through it, and the ground round it is a little worn
  for (const t of TORS) disc(t.x, t.z, 13 - (t.skip || 0), '#300000', 4);   /* and the four dotted about the vale since Session 3302 */
  /* the broken walk on the crypt hill's east brow (world/cryptclimb.js; Session 3392): no tree or strewn rock through it */
  { const P = (lz) => { const [x, z] = climbWorld(0, lz); return { x, z }; }; stroke([P(17), P(0), P(-18)], 9, '#300000', 4); }
  disc(TALL.x, TALL.z, 15, '#300000', 5);   /* the tall ruin (world/build.js, `tall`; Session 3354): no tree through it, its foot worn */
  disc(SHRINE.x, SHRINE.z, 19, '#300000', 5);   /* the hilltop shrine (world/shrine.js; Session 3381): no tree or strewn rock through it, its foot worn */
  /* the hamlet at the river's mouth (world/hamlet.js; Session 3362): no tree or strewn rock through a house or the shed, the ground
     before each door worn, and a trodden way from the doors down to the jetty */
  for (const h of HOUSES) if (h.at === 'hamlet') disc(h.x, h.z, 7, '#300000', 3);
  disc(HAMLET.shed.x, HAMLET.shed.z, 9, '#300000', 3);
  { const [fx, fz] = jettyAt(0, 1.5), foot = { x: fx, z: fz }, way = (h) => { const d = { x: h.x - Math.sin(h.yaw) * 4.5, z: h.z - Math.cos(h.yaw) * 4.5 }; return [d, { x: (d.x + fx) / 2, z: (d.z + fz) / 2 }, foot]; };
    for (const h of HOUSES) if (h.at === 'hamlet') { stroke(way(h), 2.2, '#600000', 1.4); stroke(way(h), 1.1, '#800000', 0.8); } }
  farmPaint({ stroke, disc });   /* the burnt farmstead in the south-west (world/farmstead.js; Session 3382): its floors and its yard, bare */
  /* the barrow (world/barrow.js; Session 3389): no tree or strewn rock through the mound, the way to its door trodden, and
     no grass through the floor of its passage and chamber */
  { const B = BARROW, at = (lx, lz) => { const [x, z] = barrowAt(lx, lz); return { x, z }; }, way = [at(0, -B.face + 1), at(0.3, -B.r - 2), at(-0.8, -B.r - 9)];
    disc(B.x, B.z, B.r + 4, '#300000', 5); stroke(way, 3.4, '#500000', 1.8); stroke(way.slice(0, 2), 2.6, '#008000', 1);
    g.filter = 'none'; g.fillStyle = '#00ff00'; g.save(); g.translate(X(B.x), Z(B.z)); g.rotate(-B.yaw);
    g.fillRect(-B.pass.hw - 0.3, -B.face, B.pass.hw * 2 + 0.6, B.face + B.room.z0); g.fillRect(-B.room.hw - 0.3, B.room.z0 - 0.3, B.room.hw * 2 + 0.6, B.room.z1 - B.room.z0 + 0.6); g.restore(); }
  /* the wolves' den (Session 3321): no tree or strewn rock through its hump, bare earth on its floor and trodden out from
     its mouth to where the pack lies */
  { const L0 = denLine(), Q = L0[L0.length - 1], L = [...L0, { ...Q, x: Q.x + Q.tx * 2.5, z: Q.z + Q.tz * 2.5 }], side = (k, e) => [...L.map((q) => ({ x: q.x - q.tz * (q.w * k + e), z: q.z + q.tx * (q.w * k + e) })), ...L.slice().reverse().map((q) => ({ x: q.x + q.tz * (q.w * k + e), z: q.z - q.tx * (q.w * k + e) }))];
    const fill = (pts, col, blur) => cut(Math.min(...pts.map((p) => X(p.x))), Math.min(...pts.map((p) => Z(p.z))), Math.max(...pts.map((p) => X(p.x))), Math.max(...pts.map((p) => Z(p.z))), blur * 4 + 4, () => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.closePath(); g.fill(); });
    /* the floor, out past the walls' foot and on past the last ring to under the back, which closes 1.3 m beyond it: to the
       walls' foot only, softened, and stopping at the last ring, it let grass grow up the chamber's right-hand foot and
       across its back (Session 3322) */
    fill(side(1, DEN.thick + 4), '#300000', 3); fill(side(1, 1.8), '#900000', 0.6);
    stroke([L[0], { x: SITES.den.x + 1, z: SITES.den.z - 12 }, { x: SITES.den.x, z: SITES.den.z - 3 }], 4, '#500000', 2.5); }
  disc(-802, -312, 9.5, '#300000', 2.5); disc(-804.4, -311.4, 4.4, '#780000', 2.4); disc(-803.2, -311.4, 2.1, '#a00000', 1.2); disc(-798.6, -314.2, 1.9, '#780000', 1.2); disc(-903.9, -318.4, 1.5, '#8c0000', 1); stroke([{ x: -806, z: -313 }, { x: -812.5, z: -318.6 }, { x: -831, z: -319.4 }, { x: -858, z: -320 }, { x: -876, z: -320 }], 1.3, '#500000', 0.9);   /* Hodge's camp by the ring fort, nine years trodden, and his way from it in to the stone (world/hodge.js; Session 3830) */
  g.save(); g.filter = 'none'; g.fillStyle = '#00ff00'; g.fillRect(X(-810.4), Z(-313.4), X(-806.7) - X(-810.4), Z(-308) - Z(-313.4)); g.fillRect(X(-810.2), Z(-308), X(-806.6) - X(-810.2), Z(-303.7) - Z(-308)); g.fillRect(X(-808.8), Z(-318), X(-806.2) - X(-808.8), Z(-317) - Z(-318)); g.restore();   /* and no grass through his floor or her straw (world/hodgehouse.js; Session 3964) */
  hermitPaint(g, { X, Z, stroke, disc });   /* the hermit's garden behind the crypt hill (world/hermitage.js; Session 3417): no tree through it, its way trodden, no grass through the cell's floor or the beds */
  millPaint(g, { X, Z, stroke, disc });   /* the old windmill over the pasture (world/mill.js; Session 3440): no tree through it, a cart track up to its door */
  Quarry.quarryPaint(g, { X, Z, stroke, disc });   /* the old quarry in the south ridge (world/quarry.js; Session 3506): its floor bare, its haul road and cart track trodden */
  Rath.rathPaint(g, { X, Z, stroke, disc });   /* the ring fort under the west scarp (world/rath.js; Session 3551): no tree on it or in it, a trodden way in */
  Swallow.swallowPaint(g, { X, Z, stroke, disc });   /* the swallow hole in the south meadow (world/sinkhole.js; Session 3559): no tree or strewn rock in it or round it, a sheep's path round the rim */
  oakPaint(g, { X, Z, stroke, disc });   /* the old oak in the south-west wood (world/oldoak.js; Session 3560): no other tree or strewn rock under its crown, a deer's trail past it */
  chapelPaint(g, { X, Z, stroke, disc });   /* the chapel in the wood south of the bay (world/chapel.js; Session 3581): no tree or strewn rock in its churchyard, a path worn to its door */
  enginePaint(g, { X, Z, stroke, disc });   /* the old war engine north of the west road (world/engine.js; Session 3608): no tree or strewn rock in its clearing, the cart's old way in grown to a trail */
  columnsPaint(g, { X, Z, stroke, disc, cut });   /* the basalt columns south of the crypt hill (world/columns.js; Session 3631): no tree or strewn rock in its clearing, no grass through its pavement */
  towerPaint(g, { X, Z, stroke, disc });   /* the round tower at the foot of the south wood (world/roundtower.js; Session 3637): no tree or strewn rock round it or under its fallen cap, a path up the meadow to its door */
  caravanPaint(g, { X, Z, stroke, disc });   /* the broken caravan below the west road (world/caravan.js; Session 3692): no tree or strewn rock in or round its camp, the wagons' ruts down from the road */
  bouldersPaint(g, { X, Z, stroke, disc });   /* the rockfall under the west mountain (world/boulders.js; Session 3695): no tree or strewn rock in the field, earth worn round the blocks and along their furrows */
  minePaint(g, { X, Z, stroke, disc });   /* the old mine head in the south wood (world/minehead.js; Session 3713): no tree or strewn rock in its clearing, bare earth round its works, a cart track grown to a trail */
  crannogPaint(g, { X, Z, stroke, disc });   /* the crannog off the south-east shore (world/crannog.js; Session 3752): no tree or strewn rock where its causeway comes ashore, a trail in through the wood */
  barnPaint(g, { X, Z, stroke, disc });   /* the old tithe barn in the west meadow (world/barn.js; Session 3772): no tree or strewn rock in or round it or its stackyard, bare earth at its doors, a cart track out to the west road */
  lodgePaint(g, { X, Z, stroke, disc });   /* the old hunting lodge in the west wood (world/huntlodge.js; Session 3820): no tree or strewn rock in its clearing or along the fallen oak, bare earth in the root's pit and at the door, a ride out through the wood */
  tiltPaint(g, { X, Z, stroke, disc });   /* the old tiltyard in the west meadow (world/tiltyard.js; Session 3865): no strewn rock in the lists or round the stand, the riders' two lanes worn, bare earth under the stand, the old way in from the west road */
  keepPaint(g, { X, Z, stroke, disc });   /* the unfinished keep on the far west heights (world/keepworks.js; Session 3889): no tree or strewn rock in its bailey, bare earth trodden round the keep, the lodge and the stacks, a cart track out toward the west road */
  dovePaint(g, { X, Z, stroke, disc });   /* the old dovecote under the west rock face (world/dovecote.js; Session 4109): no tree or strewn rock round the tower, its heap, the manor's footings and the well; bare earth inside it and at its door, a path to where the house stood */
  cliffPaint(g, { X, Z, stroke, disc });   /* the cliff stair in the north-east wood (world/cliffstair.js; Session 3883): no tree or strewn rock under the stair or on the ledge by the hut, its foot worn, an old track into the wood */
  theatrePaint(g, { X, Z, stroke, disc, cut });   /* the old theatre south of the pasture (world/theatre.js; Session 3639): no tree or strewn rock in it or round it, no grass through its stone, a path up the meadow to its middle door */
  whalePaint(g, { X, Z, stroke, disc });   /* the whale's bones on the south-east strand (world/whale.js; Session 3557): no tree or strewn rock on the bones or under the arch, a path down */
  woodcutPaint(g, { X, Z, stroke, disc });   /* the woodcutters' clearing south of the farm (world/woodcut.js; Session 3505): no tree in it or at the landing, its track trodden */
  hollowPaint(g, { X, Z, stroke, disc });   /* the hollow, the boars' cave over the bay (world/hollow.js; Session 3391) */
  // no grass grows through the floor of a house you can go into (its yaw turns it the other way on the canvas, whose y is z)
  g.filter = 'none'; g.fillStyle = '#00ff00';
  for (const h of [...HOUSES, ORATORY]) if (h.room) { g.save(); g.translate(X(h.x), Z(h.z)); g.rotate(-h.yaw); g.fillRect(-(h.w / 2 - 0.3), -(h.d / 2 - 0.3), h.w - 0.6, h.d - 0.6); g.restore(); }
}
// [road, cobble, crop] in 0..1
export function maskAt(x, z, ch) {
  const i = clamp(Math.round(x + HALF), 0, MASK_N - 1), j = clamp(Math.round(z + HALF), 0, MASK_N - 1);
  return maskData[(j * MASK_N + i) * 4 + ch] / 255;
}

// Where woods grow, 0..1. Trees are scattered from it, and the ground under them is shaded by it.
export function forestAt(x, z) { return R.forest(x, z); }
const TURN = FIELDS.flatMap((fd) => [Math.cos(fd.rot), Math.sin(fd.rot)]);
/* (`h`, the ground's height there, is handed in by a neighbour that asks while its own land is the one loaded) */
function valeForest(x, z, h = heightAt(x, z)) {
  if (h < 0.9 || h > 235) return 0;
  let f = smooth(0.46, 0.66, fbm(x * 0.0058, z * 0.0058, 3, 77) * 0.5 + 0.5) * 0.85;
  f = Math.max(f, gauss(Math.hypot(x - 230, (z + 230) * 0.9), 150) * 1.25);      // the Greywood
  f = Math.max(f, gauss(Math.hypot(x + 300, z + 220), 130) * 1.1);                // the western wood
  f = Math.max(f, gauss(Math.hypot(x + 190, z - 430), 90) * 0.9);
  f = Math.max(f, smooth(120, 200, h) * 0.8);                                     // pines on the flanks
  f *= 1 - smooth(150, 100, Math.hypot(x + 40, z - 150));                         // the village's clearing
  f *= 1 - gauss(Math.hypot(x - 6, z - 520), 60);                                 // the hill you wake on stays open
  f *= 1 - smooth(60, 34, Math.hypot(x - 60, z + 396));                           // the camp
  f *= 1 - smooth(46, 30, Math.hypot(x - 540, z + 130));
  f *= 1 - smooth(75, 50, Math.hypot(x - HAMLET.x, z - HAMLET.z));               // the hamlet at the river's mouth
  f *= 1 - Pass.bare(x, z);                                                       // the pass's floor and walls
  f *= 1 - Quarry.bare(x, z);                                                     // the old quarry (Session 3506)
  f *= 1 - Rath.bare(x, z);                                                       // the ring fort (Session 3551)
  f *= 1 - Swallow.bare(x, z);                                                    // the swallow hole (Session 3559)
  if (f > 0) for (let i = 0; i < FIELDS.length; i++) {
    const fd = FIELDS[i], c = TURN[i * 2], s = TURN[i * 2 + 1], dx = x - fd.x, dz = z - fd.z;
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    f *= 1 - smooth(8, 0, Math.max(Math.abs(lx) - fd.hx, Math.abs(lz) - fd.hz));
  }
  return sat(f);
}

function maskBRow(j, from = 0, to = MASKB_N) {
  const n = MASKB_N, cell = SIZE / n, high = R.high || 0;
  for (let i = from; i < to; i++) {
    const x = (i + 0.5) * cell - HALF, z = (j + 0.5) * cell - HALF, k = (j * n + i) * 4;
    const f = forestAt(x, z);
    const h = heightAt(x, z);
    const meadow = f === 1 || h <= 1.5 || h - high >= 140 ? 0 : smooth(0.5, 0.75, fbm(x * 0.009 + 40, z * 0.009, 3, 91) * 0.5 + 0.5) * (1 - f) * smooth(1.5, 4, h) * smooth(140, 90, h - high);
    maskB[k] = f * 255; maskB[k + 1] = meadow * 255; maskB[k + 2] = smooth(2.2, 0.4, h) * 255; maskB[k + 3] = 255;
  }
}

/* what the vale's trees and rocks go by that is the vale's own (render/flora.js, `RULES`) */
const ROOMS = [...HOUSES, ORATORY].filter((h) => h.room), VILLAGE = (x, z) => Math.hypot(x + 40, z - 150);
export const VALE = {
  /* the west road's pass (Session 3332): out of the vale's west edge onto the Deepwood road, at its pass */
  origin: [0, 0], ways: [{ id: 'pass', to: 'deepwood', edge: 'w', at: 30, half: 100 }],
  id: 'vale', name: 'Ashenmoor Vale', raw: valeRaw, river: RIVER, roads: ROADS, fields: FIELDS, places: PLACES, forest: valeForest, paint: valePaint, holes: HOLES, high: 0,
  trod: { x: -20.45, z: 126, hx: 2.3, hz: 4.9 },   /* the floor of the forge's porch: drawn bare, the paint itself left as it is (Session 3770) */
  flora: {
    // no tree stands within 5 m of a house you can go into: its crown came through the roof into the room (the farmhouse's, Session 3303)
    roofed: (x, z) => ROOMS.some((h) => { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.yaw), s = Math.sin(h.yaw); return Math.abs(dx * c - dz * s) < h.w / 2 + 5 && Math.abs(dx * s + dz * c) < h.d / 2 + 5; }),
    autumn: (x, z) => (Math.hypot(x - 230, z + 230) < 300 ? 0.5 : 0.16),   // the Greywood turns
    pines: (x, z) => z < -350,                                              // under the north wall
    town: VILLAGE,                                                          // metres from the village's middle
    scree: (x, z) => (z < -380 && z > -430 ? 0.3 : 0) + Pass.scree(x, z),    // rock strewn at the wall's foot, and in the pass
    swept: (x, z) => VILLAGE(x, z) < 80,                                    // and none in the village
  },
};
export const region = () => R;
/* What a region's land came to is kept (Session 3587): 25 MB each, against the seconds it takes to work out. Coming back to a
   region set the same ten million sums again. `KEPT[id]` is one region's grids: `use` puts them in place, and nothing
   here writes to them once they are baked but the hares (render/life.js, the fourth channel of maskB), whose cropping a
   region that is loaded begins without, as it always has */
const KEPT = {};
const hold = (o) => { R = o.def; heights = o.heights; riverDF = o.field.df; riverDT = o.field.dt; maskData = o.mask && o.mask.data; maskB = o.maskB; };
const held = () => ({ def: R, heights, field: { df: riverDF, dt: riverDT }, mask: maskData && { data: maskData }, maskB });
const kept = (def) => { let o = KEPT[def.id]; if (!o) {
  o = KEPT[def.id] = { def, heights: new Float32Array(N * N), field: null, mask: null, maskB: new Uint8Array(MASKB_N * MASKB_N * 4), work: null, ahead: false }; o.work = grids(o);
  /* the two sheets it is worked out in, by this thread and any that helps (world/sheet.js, world/aside.js; Session 3774) */
  o.H = sheet(o.heights, N, 16, 1, (j, a, b) => { for (let i = a; i < b; i++) o.heights[j * N + i] = def.raw(i * RES - HALF, j * RES - HALF); });
  o.B = sheet(o.maskB, MASKB_N * 4, 8, 4, (j, a, b) => { const was = held(); try { o.field = def.field || riverField(def); hold(o); maskBRow(j, a, b); } finally { hold(was); } }, o.H);
} return o; };
/* the same for whoever helps, and for the start that has help: the sheets, what they lean on (its river's field) and the work. One whose pieces
   lay its woods bare (`unlaid`) can have its heights and no more before they have come */
export const hands = (def) => {
  const o = kept(def), line = () => JSON.stringify(def.river);
  return { sheets: def.unlaid ? { h: o.H } : { h: o.H, b: o.B }, work: () => (def.unlaid ? early(def) : ahead(def)),
    lean: (k) => { for (const _ of fields(def)); return k ? null : { field: def.field, line: line() }; },
    take: (d) => { if (d.line !== line()) return false; if (!def.field) def.field = d.field; return true; } };
};
/* what a region's `raw` leans on, which is worked out once and first: its river's distances, and what its definition says it has
   besides (`begin`, a generator) */
export function* fields(def) { yield* riverRows(def); if (def.begin) yield* def.begin(); }
/* a region's grids but for its painted mask, a row at a time: how far each point lies from its river, its heights, and what
   is worked out from its heights and its woods. Another region may be the one that is loaded meanwhile. `raw` answers for its
   own region whichever that is; what asks the loaded land is asked with this one's in place, for the length of a row */
function* grids(o) {
  yield* fields(o.def); o.field = o.def.field;
  do { yield* fill(o.H); if (!o.rows) { o.rows = true; yield; } yield* fill(o.B); } while (o.H.left || o.B.left);   /* (again, if what a thread gave was refused) */
  o.ahead = true;
}
function bake(def) {
  const o = kept(def); if (o.mask) return o;
  for (const _ of o.work); hold(o);
  o.mask = buildMasks(); shown = o;
  return o;
}
/* What can be worked out before a region is loaded, to be done in spare time (core/idle.js; Session 3587): most of what its land
   takes. A region that is loaded before it is finished finishes it there and then, and is the same land to the bit */
export function* ahead(def) { const o = kept(def); while (KEPT[def.id] === o && !o.ahead && !o.work.next().done) yield; }
/* and its painted mask, on a canvas of its own, for a region made while another is played in (world/regions.js, `ahead`; Session 3802) */
export function* masksAhead(def) {
  const o = kept(def); if (o.mask) return; for (const _ of o.work); const w = maskRows(document.createElement('canvas'));
  for (;;) { const was = held(); let r; try { hold(o); r = w.next(); } finally { hold(was); } if (o.mask) return; if (r.done) { o.mask = r.value; return; } yield; }
}
/* and what can be of one whose pieces lay no land (`unlaid`), before they have come: its heights and no more (main.js, as a start waits for
   their files; Session 3771) */
export function* early(def) { const o = def.unlaid && kept(def); while (o && KEPT[def.id] === o && !o.rows && !o.work.next().done) yield; }
let shown = null;   /* the one whose masks lie on the canvas */
const lay = (o) => { if (shown === o) return; maskCanvas.getContext('2d').putImageData(o.mask, 0, 0); shown = o; };
/* Load a region: its land is baked into the grids, or put back in place if it has been before, and this module answers for
   it from then on. What is drawn from the grids is rebuilt by whoever asked (world/regions.js, `loadRegion`). Returns the
   milliseconds it took */
export function use(def) {
  const t0 = performance.now(), o = bake(def);
  hold(o); lay(o); for (let i = 3; i < maskB.length; i += 4) maskB[i] = 255;
  return performance.now() - t0;
}
/* Ask another region's land something: `fn` runs with that region's grids in place, and the loaded one's come back after it */
export function look(def, fn) {
  const was = held(), top = shown;
  try { const o = bake(def); hold(o); return fn(); } finally { hold(was); if (top) lay(top); }
}
/* `fn` run as if `def` were the loaded region, for what asks no more than its definition (`region`, `rawHeight`): a backdrop */
export function asIf(def, fn) { const was = R; R = def; try { return fn(); } finally { R = was; } }
/* for a check: what is kept thrown away, so that the next load of a region works its land out again */
export function forget() { for (const id in KEPT) delete KEPT[id]; }
export const buildLand = () => use(VALE);
