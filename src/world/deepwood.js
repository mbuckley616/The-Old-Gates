// The Deepwood road: the second region, west of the vale, as land only (backlog 4.1 and 4.2; Session 3331).
/* The map he approved (docs/regions/deepwood-road.md; his A on #2762, 21 Dec 2026) as a landform and nothing more: the
   two levels, the scarp between them, the mountains to the west, the vale's hills to the east with the pass in them,
   An Dearg's valley across the upland, the road's line, and where the wood is close and where open. It is the empty
   region that regions in the code are tried on, and a stand-in for the places builder, who makes the place: nothing is
   built here, nobody lives here, the road is painted over the scarp and not yet cut into it, and An Dearg has a valley
   and no water (water lies at y = 0, and this river runs at 120 m: a river at a height is owed). Every number is a
   first guess. Points are the map's own, [x, z], north -z; the square is the vale's size */
import { lerp, smooth, gauss, fbm, ridged, spline, rng, distToPath, pathNear } from '../core/util.js';
import { heightAt, riverOf, riverTOf, VALE, HALF } from './land.js';
import { Mesher, SURF } from './kit.js';
import * as Pass from './pass.js';
import { fallsMaterial } from './cascade.js';
import { buildCave, caveHole, caveChest, caveWet } from './fallscave.js';
import { darkDeepwood } from './cavedark.js';   /* the falls' cave gone dark (Session 3488), on a line of its own */
import { buildRocks, woodClear } from './updraft.js';
import { buildLookout, bare as lookoutBare, swept as lookoutSwept, paint as lookoutPaint, FOES as LOOKOUT_FOES } from './lookout.js';
import { PACKS as CAMP_PACKS, CAMPS, campClear, buildCamps } from './woodcamps.js';
import { buildWoodDen } from './woodden.js';
import { giantAt, rideBare, GREAT } from './greatwood.js';   /* where the great trees stand (Session 3426), on a line of its own */
import { paddock } from './paddock.js';   /* a paddock and its horses in the southern farmland (Session 3485), on a line of its own */
import { rideCourse } from './ridecourse.js';   /* a rail and a log to jump on the road's verge (Session 3517), on a line of its own */
import { standingStones } from './circle.js';   /* the Standing Stones, deep in the close wood (Session 3483), on a line of its own */
import { thorngate } from './thorngate.js';   /* Thorngate, the walled post where the road goes into the old wood (Session 3482), on a line of its own */
import { limeKiln } from './kiln.js';
import { duelCourt } from './duelcourt.js';   /* the sword court in the far north wood (Session 4049), on a line of its own */
import { lesserGate } from './gate2ruin.js';   /* the lesser gate in the Greenmeadow (Session 3437), on a line of its own */
import { hearthwick } from './hearthwick.js';   /* Hearthwick, the town (Session 3480), on a line of its own */
import { wickStable } from './wickstable.js';   /* the horses in Hearthwick's stable (Session 3503), on a line of its own */
import { porteGrise } from './portegrise.js';   /* La Porte Grise, the Crown's post at the road's north end (Session 3484), on a line of its own */
import { FallsHint } from './fallshint.js';   /* what gives the cave away (Session 3404), on a line of its own */
import { buildClimb } from './climb.js';
import { buildBridge, bridgeLand, bridgeClear, offBridge, CROSSING, BRIDGE } from './droichead.js';
import { mapMark, mapOf } from './mapmarks.js';   /* what the Deepwood's map marks (Session 3492), on a line of its own */
import { woodMood } from '../game/woodmusic.js';   /* the region's music by where you stand (Session 3494) */
import { townMusic } from '../game/townmusic.js';   /* and Hearthwick's, laid over it (Session 3523) */
import { MERE, mereAt, mereHalf, shelfAt, stackAt, buildMere, CHESTS as MERE_CHESTS, FOES as MERE_FOES } from './mere.js';
import { WOODLIFE } from './woodlife.js';   /* its wildlife (Session 3493), on a line of its own */
import { buildNests } from './nests.js';   /* the spiders' nests among the great trees (Session 3449), on a line of its own */
import { buildWayshrines } from './wayshrines.js';   /* the Deepwood's wayshrines (Session 3487), on a line of its own */
import { buildLair, lairLand, lairBare, FOES as LAIR_FOES } from './lair.js';   /* the troll's lair at the western mountains' foot (Session 3436) */
import { greywatch } from './greywatch.js';   /* Greywatch, the fort between Droichead and Thorngate (Session 3481), on a line of its own */
import { G } from '../game/ctx.js';   /* whether the way north is open (Session 3700), on a line of its own */
import { herbRows } from './herbs.js';   /* yarrow by the waystone (Session 3495) */

const DEARG = [[-1024, -250], [-860, -300], [-700, -290], [-520, -200], [-330, -170], [-150, -200], [-40, -200], [90, -260], [260, -350], [450, -390], [640, -420], [820, -455], [1024, -470]];
/* the brook (Session 3341): from a spring on the upland south to the scarp's lip, over it at x = 250, down its gorge and
   south through Hearthwick to the low hills; straight north and south where it falls (world: `FALL`, below) */
const BROOK = [[234, -262], [240, -200], [246, -140], [250, -90], [250, -60], [250, -36], [250, 0], [250, 40], [252, 70], [258, 100], [266, 140], [300, 230], [310, 330], [290, 420], [330, 560], [300, 760], [340, 1024]];
const ROAD = [[1024, 360], [880, 372], [720, 392], [560, 402], [420, 392], [300, 380], [214, 320], [170, 230], [150, 150], [110, 92], [190, 52], [90, 10], [40, -60], ...CROSSING /* onto the bridge of Droichead, over it and off (world/droichead.js; Session 3425) */, [-140, -340], [-170, -430], [-150, -520], [-60, -600], [80, -680], [240, -760], [400, -850], [540, -930], [620, -970], [680, -1024]];
/* the foot of the scarp, west to east, and the edge of the close wood north of An Dearg */
const SCARP = [[-1024, 90], [-820, 60], [-600, 80], [-380, 40], [-160, 60], [40, 40], [250, 30], [470, 10], [700, -30], [880, -60], [1024, -80]];
const WOOD = [[-1024, -310], [-880, -340], [-700, -330], [-480, -240], [-250, -260], [-60, -290], [100, -330], [300, -420], [600, -470], [820, -500], [1024, -520]];
/* z along a line that runs west to east, at x */
function along(line, x) {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const a = line[i - 1], b = line[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return line[line.length - 1][1];
}
/* the levels: the farmland, the upland at the scarp's lip and at the north edge, and how wide the scarp's face is */
export const LEVEL = { low: 40, lip: 128, north: 233, face: [-60, 90], high: 150 };
/* Where it lies in the world (Session 3333): its east edge 40 m inside the vale's west edge, with the vale's west road's
   end (-1000, 30) on its own road's beginning. In that strip, `JOIN.same` wide, its land is the vale's land, the same
   function asked at the same place, so that one who crosses stands where they stood; and for `JOIN.band` west of the
   strip the vale's western hills come down into its own ground */
const ORIGIN = [-2008, -330], JOIN = { same: 40, band: 170, wide: 330, reach: [200, 440] };
/* how much of the vale's land there is at (x, z). About the pass the band is `JOIN.wide` wider (Session 3353): over
   170 m the vale's western hills came down to the farmland as two bald knobs either side of the road, and from the
   farmland the pass was a slot between them; over 500 they come down as foothills, which the pass's valley opens out
   of (world/pass.js, `OPEN`). Away from the road, over `reach`, it is as it was */
const joinAt = (x, z) => {
  const band = JOIN.band + JOIN.wide * smooth(JOIN.reach[1], JOIN.reach[0], Math.abs(z - 360));
  return smooth(HALF - JOIN.same - band, HALF - JOIN.same, x);
};
export const PLACES = {
  pass: { x: 1024, z: 360 }, arrive: { x: 800, z: 382 },
  hearthwick: { x: 300, z: 380 }, meadow: { x: 460, z: 165 }, falls: { x: 250, z: 30 }, droichead: { x: -30, z: -200 },
  greywatch: { x: -310, z: -332 }, thorngate: { x: -170, z: -430 }, stones: { x: -520, z: -720 }, lair: { x: -700, z: -560 }, grise: { x: 620, z: -970 },
};

/* `far`: asked for a neighbour's backdrop, coarsely: An Dearg's valley is left out, whose field would have to be worked
   out for it (half a second at every start of the game, for a dip the backdrop's grid cannot show) */
function raw(x, z, far) {
  // east, it is the vale: its western hills from behind, and the pass through them
  const join = joinAt(x, z);
  if (join >= 1) return VALE.raw(x + ORIGIN[0], z + ORIGIN[1]);
  // the farmland, low and rolling
  const low = LEVEL.low + fbm(x * 0.0021, z * 0.0021, 4, 211) * 13 + fbm(x * 0.0075, z * 0.0075, 3, 213) * 5 + fbm(x * 0.03, z * 0.03, 2, 215) * 0.9;
  let h = low;
  const n0 = along(SCARP, x);
  /* (what is nothing whatever its noise says is not asked for it: world/land.js, `valeRaw`; Session 3759) */
  if (n0 + 28 - z + 10 > LEVEL.face[0]) {
  // the upland: from the scarp's lip it rises north through the wood, with An Dearg's valley across it
  const n = n0 + fbm(x * 0.006, z * 0.002, 2, 217) * 28 - z;   // metres north of the scarp's foot
  const up = LEVEL.lip + smooth(0, 1150, n) * (LEVEL.north - LEVEL.lip) + fbm(x * 0.0024, z * 0.0024, 4, 219) * 16 + fbm(x * 0.009, z * 0.009, 3, 221) * 5 + fbm(x * 0.04, z * 0.04, 2, 223) * 0.8;
  // the scarp between them: about ninety metres in a hundred and fifty, steep to walk and nowhere a wall
  h = lerp(low, up, smooth(LEVEL.face[0], LEVEL.face[1], n + fbm(x * 0.02, z * 0.02, 2, 225) * 10));
  }
  // west, the mountains: a wall, and higher beyond the square
  const west = x - 50 >= -830 ? 0 : smooth(-830, -1020, x + fbm(z * 0.004, 5.5, 2, 227) * 50);
  if (west > 0) h += west * (70 + ridged(x * 0.003 + 3, z * 0.003, 5, 229) * 260) + smooth(-1024, -2600, x) * 220;
  // south, low hills; north, past the square, the wood goes on rising
  const south = z + 50 <= 840 ? 0 : smooth(840, 1100, z + fbm(x * 0.004, 1.9, 2, 235) * 50);
  if (south > 0) h += south * (14 + ridged(x * 0.003, z * 0.003 + 4, 4, 237) * 70);
  if (z < -1000) h += smooth(-1000, -2200, z) * (40 + ridged(x * 0.0026, z * 0.0026, 4, 239) * 160);
  h = lairLand(h, x, z);   /* level ground under the troll's lair and before its mouth (world/lair.js; Session 3436) */
  // An Dearg's channel and its valley, cut down to the river's own level (below; Session 3340)
  if (!far) { h = carve(h, x, z); if (Math.abs(x - MERE.rock.x) < 12 && Math.abs(z - MERE.rock.z) < 12) h = Math.max(h, stackAt(x, z, rockLevel())); /* the stack in the broad water (world/mere.js; Session 3386) */ h = brookCarve(h, x, z); }
  if (!far) h = bridgeLand(h, x, z, deargAt);   /* the road brought level to each end of Droichead's bridge (world/droichead.js; Session 3425) */
  // the pass out of the vale, on this side's own ground too, so that the two agree across the strip (world/pass.js; Session 3337)
  h = Pass.cut(h, x + ORIGIN[0], z + ORIGIN[1]);
  return join > 0 ? lerp(h, VALE.raw(x + ORIGIN[0], z + ORIGIN[1]), join) : h;
}

/* An Dearg, water at a height (Session 3340; backlog 4.1, "water that lies above y = 0"). It rises from the rock at
   the western mountains' foot and runs east across the upland, and at the far end it goes in under the vale's hills,
   toward the plateau over the vale's falls (the map's "runs east toward the plateau above the falls"). Its level comes
   down all the way: each point of its line is `below` under the lowest ground across it, as the land was before the
   river, or `fall` a metre lower than the point upstream, whichever is lower; so where the upland rises east under it
   the river has cut itself a valley, deepest at the end. The channel is `wide` either side of the middle and `deep` at
   most, a wade and no swim (the rules ask `p.y < 0` for water; `waterAt` in world/land.js is what they would ask);
   its banks rise `side` a metre, walkable, and at the spring and at the sink the rock stands `head` a metre over it.
   Every number is a first guess */
export const DEARG_W = { from: -850, to: 790, wide: 6, deep: 1.0, below: 3.5, fall: 0.004, side: 0.62, shelf: 3, head: 4, reach: 15 };
let LV = null;
function levels() {
  if (LV) return LV;
  const P = DEEPWOOD.river, W = DEARG_W, L = new Float32Array(P.length);
  let i0 = P.findIndex((p) => p.x >= W.from), i1 = i0, lv = Infinity;
  for (let i = i0; i < P.length && P[i].x <= W.to; i++) i1 = i;
  for (let i = i0; i <= i1; i++) {
    const p = P[i], q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], tx = q.x - o.x, tz = q.z - o.z, tl = Math.hypot(tx, tz) || 1;
    let g = Infinity;
    for (let k = -W.reach; k <= W.reach; k += 7.5) g = Math.min(g, raw(p.x - (tz / tl) * k, p.z + (tx / tl) * k, true));
    lv = i === i0 ? g - W.below : Math.min(g - W.below, lv - W.fall * (p.d - P[i - 1].d));
    L[i] = lv;
  }
  for (let i = 0; i < i0; i++) L[i] = L[i0];
  for (let i = i1 + 1; i < P.length; i++) L[i] = L[i1];
  return (LV = { L, i0, i1, t0: P[i0].t, t1: P[i1].t, len: P.length_ });
}
/* the river's level at `t` along its line */
export function deargLevel(t) {
  const P = DEEPWOOD.river, { L } = levels();
  let a = 0, b = P.length - 1;
  if (t <= 0) return L[0]; if (t >= 1) return L[b];
  while (b - a > 1) { const m = (a + b) >> 1; if (P[m].t <= t) a = m; else b = m; }
  return lerp(L[a], L[b], (t - P[a].t) / (P[b].t - P[a].t || 1));
}
/* how far a place is from the water's middle, the spring's and the sink's rock counted steeper; and the level there */
export function deargAt(x, z) {
  const d = riverOf(DEEPWOOD, x, z); if (d > 95) return { e: 99, level: 0 };
  const W = DEARG_W, V = levels(), t = riverTOf(DEEPWOOD, x, z), past = Math.max(0, V.t0 - t, t - V.t1) * V.len;
  return { e: Math.hypot(d, past * W.head / W.side), level: deargLevel(Math.min(V.t1, Math.max(V.t0, t))) };
}
/* half the water's width at a place: the river's, and the broad water's where that lies (world/mere.js; Session 3386) */
function deargHalf(x, z, m = mereAt(x)) {
  const w = DEARG_W.wide * (0.95 + fbm(x * 0.011, z * 0.011, 2, 253) * 0.7);   // wider and narrower along its length
  return m > 0 ? lerp(w, mereHalf(x, z), m) : w;
}
let RL = null;
const rockLevel = () => (RL === null ? (RL = deargAt(MERE.rock.x, MERE.rock.z).level) : RL);
function carve(h, x, z) {
  const { e, level } = deargAt(x, z); if (e > 94) return h;
  /* a shelf of gravel shallows before the bank rises */
  const W = DEARG_W, m = mereAt(x), w = deargHalf(x, z, m);
  let s = e - w, rough = 1;
  if (m > 0 && s > 0) {
    /* the broad water: its bank is held over the water for `berm` back from it, where the valley's floor would lie
       under the river's level; and on the north bank a shelf stands over it, where the outlaws camp */
    const lo = level + Math.min(s, W.shelf) * 0.12 + Math.max(0, s - W.shelf) * 0.06;
    if (lo > h) h += (lo - h) * smooth(MERE.berm, MERE.berm - 8, s) * Math.min(1, m * 4);
    const T = MERE.shelf, t = z < along(DEARG, x) ? shelfAt(x) * Math.min(1, m * 2) : 0;
    if (t > 0) { s = lerp(s, s < T.s0 ? s : s < T.s1 ? T.s0 : s - (T.s1 - T.s0), t); rough = 1 - t; }
  }
  const bed = s < 0 ? level - lerp(W.deep, MERE.deep, m) * (1 - (e / w) ** (2 + m)) : level + Math.min(s, W.shelf) * 0.12 + Math.max(0, s - W.shelf) * W.side * (1 + fbm(x * 0.05, z * 0.05, 2, 251) * 0.3 * rough);
  return 0.5 * (h + bed - Math.sqrt((h - bed) * (h - bed) + 4));   // the lower of the two, softened
}

/* The brook and its fall off the scarp (Session 3341; the map's place 4, "the scarp falls"). It rises from a seep on
   the upland a little south of An Dearg's valley and runs south, a stride across and shin deep, to the scarp's lip at
   x = 250, where it leaves the rock and falls `FALL.top - FALL.pool` metres into a pool. The pool lies in a bowl the
   water has cut back into the scarp, sheer on three sides, and the bowl opens south into a gorge that comes out on the
   farmland above Hearthwick, where the brook runs on through the town as a ford. Behind the fall, a third of the way
   up the back wall, the rock has a shelf (`FALL.shelf`): the place "that only moving well reaches" (backlog section 3).
   Nothing walks up to it: the glide from the rim or the great jump from the pool gets there. Along the line, `S` is
   metres downstream of the lip; across it, the distance from the water's middle. Every number is a first guess */
export const FALL = { x: 250, lip: -36, pool: 45, shelf: 75, shelfD: 7, shelfW: 7, bowlC: 18, bowlR: 16, gorge: 8, gorgeEnd: 100, wall: 6, plunge: 12 };
export const BROOK_W = { wide: 1.1, deep: 0.5, below: 1.5, fall: 0.004, low: 0.012, side: 0.62, head: 4, reach: 6 };
const BLINE = spline(BROOK, 3), BDEF = { river: BLINE };
/* the spring's hollow at the brook's head (Session 3351): the pool's radius and depth, how steeply its sides rise, and how
   much lower than the brook's own depth under the ground its water lies there */
const SPRING = { r: 3.4, deep: 0.7, wall: 1.1, sink: 1.1 };
let BV = null;
function brookLevels() {
  if (BV) return BV;
  const P = BLINE, W = BROOK_W, L = new Float32Array(P.length);
  let iLip = 0; for (let i = 0; i < P.length; i++) if (P[i].z <= FALL.lip) iLip = i;
  const sLip = P[iLip].d + (FALL.lip - P[iLip].z), len = P.length_;
  let lv = Infinity;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], S = p.d - sLip, q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], tx = q.x - o.x, tz = q.z - o.z, tl = Math.hypot(tx, tz) || 1;
    let g = Infinity;
    for (let k = -W.reach; k <= W.reach; k += 3) g = Math.min(g, raw(p.x - (tz / tl) * k, p.z + (tx / tl) * k, true));
    // at the head the water lies lower, sunk in the spring's hollow, and comes up to its reach's own depth in a few strides
    const below = W.below + SPRING.sink * smooth(SPRING.r * 3, 0, p.d);
    if (S <= 0) lv = i === 0 ? g - below : Math.min(g - below, lv - W.fall * (p.d - P[i - 1].d));
    else if (S < FALL.bowlC + FALL.bowlR) lv = FALL.pool;                 // the pool and the bowl
    else lv = Math.min(g - W.below - 0.2, lv - W.low * (p.d - P[i - 1].d));
    L[i] = lv;
  }
  return (BV = { L, iLip, sLip, len, top: L[iLip] });
}
function brookLevel(t) {
  const P = BLINE, { L } = brookLevels();
  let a = 0, b = P.length - 1;
  if (t <= 0) return L[0]; if (t >= 1) return L[b];
  while (b - a > 1) { const m = (a + b) >> 1; if (P[m].t <= t) a = m; else b = m; }
  return lerp(L[a], L[b], (t - P[a].t) / (P[b].t - P[a].t || 1));
}
/* how wide the floor between the walls is at S, and how steep the walls are: the bowl, round; the gorge; then a brook's banks */
function bowlHalf(S) {
  const F = FALL, out = smooth(F.gorgeEnd, F.gorgeEnd + 40, S);
  const c = Math.sqrt(Math.max(0, F.bowlR * F.bowlR - (S - F.bowlC) * (S - F.bowlC)));
  return { half: lerp(Math.max(c, F.gorge), BROOK_W.wide + 1.5, out), wall: lerp(F.wall, BROOK_W.side, out) };
}
/* where the brook is at a place: across (d), downstream of the lip (S) and the water's level there */
export function brookAt(x, z) {
  let d = riverOf(BDEF, x, z); if (d > 70) return null;
  const V = brookLevels(); let t = riverTOf(BDEF, x, z);
  /* the field is kept on a 4 m grid, coarse for a channel three metres across: near the water, measured exactly
     against the stretch of line about where the field says */
  if (d < 14) {
    const P = BLINE; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].t <= t) a = m; else b = m; }
    [d, t] = distToPath(P.slice(Math.max(0, a - 10), Math.min(P.length, a + 12)), x, z);
  }
  const S = t * V.len - V.sLip;
  return { d, S, t, level: brookLevel(t) };
}
/* the basin under the fall (Session 3350): an oval in the bowl, `along` metres either way of `S` and `across` either way of
   the line, its edge wandered by `wander`; how far out a place is, 1 at the water's edge. First guesses */
export const POOL = { S: 17, along: 12.5, across: 11.5, wander: 0.13, deep: 1.4 };
/* the deep of it: how far down, between which of the basin's own radii the bed goes down to it, how far downstream of
   the lip the band along the back wall reaches, and how far short of the side walls it shelves. First guesses */
const DIVE = { deep: 2.6, rim: [0.92, 0.55], back: [19, 13], side: [0.3, 3.2] };
function poolR(x, z, d, S) {
  return Math.hypot(d / POOL.across, (S - POOL.S) / POOL.along) * (1 + fbm(x * 0.07, z * 0.07, 2, 271) * POOL.wander);
}
function brookCarve(h, x, z) {
  const b = brookAt(x, z); if (!b) return h;
  const { d, S, t, level } = b, F = FALL, W = BROOK_W, V = brookLevels();
  const w = W.wide * (0.9 + fbm(x * 0.03, z * 0.03, 2, 261) * 0.5);
  let bed;
  if (S < 0) {
    // the upland reach: a channel with a little gravel either side, the seep's head cut steeper
    const e = d, s = e - w;   // at the seep, the channel rounds off where the line begins
    bed = s < 0 ? level - W.deep * (1 - (e / w) ** 2) : level + Math.min(s, 1.5) * 0.25 + Math.max(0, s - 1.5) * W.side;
    /* the spring (Session 3351; his note, 21 Dec: the brook "just 'starts' ... it just appears above the surface"): a round
       hollow sunk into the slope with a pool in it, its back wall standing over the water's end */
    const hr = Math.hypot(x - BLINE[0].x, z - BLINE[0].z);
    if (hr < SPRING.r + 6) bed = Math.min(bed, hr < SPRING.r ? level - SPRING.deep * (1 - (hr / SPRING.r) ** 2) : level + (hr - SPRING.r) * SPRING.wall);
  } else if (S < F.shelfD) {
    // the shelf behind the fall, in its niche; beside it the rock stands as it was
    const end = F.shelfW + fbm(x * 0.2, z * 0.2, 2, 263) * 1.2;
    if (d > end) return h;
    bed = F.shelf + Math.max(0, d - end + 1.2) * 4 + fbm(x * 0.4, z * 0.4, 2, 265) * 0.15;
  } else {
    // the bowl and the gorge: a floor of gravel, the brook in it and the pool under the fall, walls all but sheer
    const { half, wall } = bowlHalf(S), hb = half * (1 + fbm(x * 0.035, z * 0.035, 2, 267) * 0.14), o = Math.max(0, d - hb);
    const rough = 1 + fbm(x * 0.09, z * 0.09, 2, 269) * 0.35;
    bed = level + 0.3 + o * wall * rough;
    if (d < w + 0.6) bed = Math.min(bed, level - W.deep * (1 - (d / (w + 0.6)) ** 2));
    /* the basin (Session 3350; his note, 21 Dec: "add a pool/basin at the bottom of the waterfall"): the bowl's floor is
       water from the back wall nearly to the gorge, its edge wandering, a chest-deep wade with a gravel beach between
       it and the walls; deeper again where the fall comes down. Its level is the brook's (`FALL.pool`) */
    const pr = poolR(x, z, d, S);
    if (pr < 1.25) bed = Math.min(bed, pr < 1 ? level - POOL.deep * (1 - pr ** 2) ** 0.6 : level + 0.4 * (pr - 1) / 0.25);
    const r = Math.hypot(d, S - F.plunge);
    if (r < 10) bed = Math.min(bed, level - 2.4 * (1 - (r / 10) ** 2));   // the plunge pool
    /* deep enough to fall into (Session 3387's follow-up; the climb to the shelf, Session 3393, found that a fall off
       the back wall's strip landed in 1.4 m of water or less, and died): the pool's middle, and a band along the back
       wall's foot from side to side, lie `DIVE.deep` under the water, more than the two metres that break a fall
       (actors/player.js, `SWIM.soft`). The rim is as it was: the beach, and the wade in over the pool's own shallow edge */
    const dive = DIVE.deep * Math.max(smooth(DIVE.rim[0], DIVE.rim[1], pr), smooth(DIVE.back[0], DIVE.back[1], S) * smooth(hb - DIVE.side[0], hb - DIVE.side[1], d));
    if (dive > 0) bed = Math.min(bed, level - dive);
  }
  return 0.5 * (h + bed - Math.sqrt((h - bed) * (h - bed) + 1));
}
/* 0..1, where nothing grows: the brook's water and gravel, the bowl's and the gorge's floors, the shelf */
function brookBare(x, z) {
  const b = brookAt(x, z); if (!b) return 0;
  if (b.S < 0) return smooth(BROOK_W.wide + 4, BROOK_W.wide + 1.5, b.d);
  if (b.S < FALL.shelfD) return b.d < FALL.shelfW + 1.5 ? 1 : 0;
  const hb = bowlHalf(b.S).half; return smooth(hb + 3, hb, b.d);
}

// Where woods grow, 0..1: copses on the farmland, the scarp's face wooded, open wood to An Dearg and the close wood beyond
function forest(x, z) {
  const h = heightAt(x, z), join = joinAt(x, z);
  if (join >= 1) return VALE.forest(x + ORIGIN[0], z + ORIGIN[1], h);   // in the strip that is the vale's too, the vale's woods
  if (h - LEVEL.high > 235) return 0;
  const n = along(SCARP, x) - z, edge = along(WOOD, x);   // metres north of the scarp's foot, and the wood's edge
  let f = 1.15;                                                       // the Deepwood proper, which is more than anything below it comes to
  if (edge - 40 - z < 90) {   /* (Session 3759: the noise of the rest is asked only where it is to be seen) */
    f = n >= 60 ? 0 : smooth(0.5, 0.7, fbm(x * 0.0058, z * 0.0058, 3, 241) * 0.5 + 0.5) * 0.75 * smooth(60, -40, n);
    if (n > -70) f = Math.max(f, smooth(-70, 10, n) * (0.5 + fbm(x * 0.012, z * 0.012, 2, 245) * 0.25));
    f = Math.max(f, smooth(-50, 0, n) * smooth(130, 40, n) * 0.85);     // the face
    if (edge + 40 - z > -30) f = Math.max(f, smooth(-30, 90, edge + fbm(x * 0.005, z * 0.005, 2, 243) * 40 - z) * 1.15);   // and its edge
  }
  if (f > 0) {   /* (nothing below adds to it) */
  f *= 1 - smooth(190, 110, Math.hypot(x - PLACES.hearthwick.x, z - PLACES.hearthwick.z));   // where Hearthwick will stand
  f *= 1 - smooth(110, 70, Math.hypot(x - PLACES.meadow.x, z - PLACES.meadow.z));           // the Greenmeadow
  f *= 1 - smooth(60, 30, Math.hypot(x - PLACES.droichead.x, z - PLACES.droichead.z));
  f *= bridgeClear(x, z);   /* nothing grows through Droichead's bridge or on the way up to it (Session 3425) */
  f *= 1 - Pass.bare(x + ORIGIN[0], z + ORIGIN[1]);
  { const m = mereAt(x), w = m > 0 ? deargHalf(x, z, m) + 1 : DEARG_W.wide * 1.3; f *= smooth(w + 4, w + 11, deargAt(x, z).e); if (m > 0) f *= 1 - smooth(30, 17, Math.hypot(x - MERE.camp.x, z - MERE.camp.z)); }   // nothing grows in An Dearg or on its gravel
  f *= campClear(x, z);                                                              // nor on the lookout, the wallow or the den (world/woodcamps.js; Session 3402)
  f *= 1 - lairBare(x, z);                                                           // nor through the troll's lair (world/lair.js; Session 3436)
  f *= 1 - brookBare(x, z);                                                          // nor in the brook, its gorge or on the ledge
  f *= woodClear(x, z);                                                              // nor through the spur and the crag, or in the first column's ring (world/updraft.js; Session 3395)
  f *= 1 - lookoutBare(x, z);                                                        // nor under the hunters' lookout, whose own trees are built (world/lookout.js; Session 3403)
  f *= 1 - rideBare(x, z);                                                           // nor on the ride through the great trees (world/greatwood.js; Session 3426)
  }
  f = Math.min(1, Math.max(0, f));
  return join > 0 ? lerp(f, VALE.forest(x + ORIGIN[0], z + ORIGIN[1], h), join) : f;
}

const ROADS = { main: spline(ROAD, 3) };
/* how likely a great tree is at a place (Session 3426): the rule is world/greatwood.js's, and what it is asked with is
   measured here: metres north of the close wood's edge (as `forest` has it), from the road, from An Dearg, and west of
   where the vale's hills begin to come down into this ground */
const ROAD_COARSE = spline(ROAD, 12), roadFrom = pathNear(ROAD_COARSE), NEAR = [0, 0];
function giants(x, z) {
  const deep = along(WOOD, x) + fbm(x * 0.005, z * 0.005, 2, 243) * 40 - z; if (deep <= 0 || joinAt(x, z) > 0) return 0;
  const band = JOIN.band + JOIN.wide * smooth(JOIN.reach[1], JOIN.reach[0], Math.abs(z - 360));
  return giantAt(x, z, deep, roadFrom(x, z, NEAR)[0], deargAt(x, z).e - deargHalf(x, z, mereAt(x)), HALF - JOIN.same - band - x, DEEPWOOD.packs, DEEPWOOD.foes);
}
/* What stands here (Session 3334): nothing of the place itself, which is the places builder's to make from the map.
   One waystone and a chest beside the road where the farmland begins (and, until Session 3402, two wolves down the road) are
   here to show that a region's own buildings, chests and enemies are made, kept and saved (world/regions.js, `raise`;
   actors/foes.js, `table`). Stand-ins, to be taken out when the first real thing is built */
const STONE = { x: 786, z: 376.4, yaw: 0.25 };
/* (in steps, as every place's own that is wrapped round it is: `yield` ends one; world/regions.js, `made`; Session 3880) */
function* build(g, zone) {
  const y = heightAt(STONE.x, STONE.z) - 0.1, M = new Mesher(3334);
  M.at(STONE.x, y, STONE.z, STONE.yaw);
  M.ink(0x8d8a80, SURF.stone, 0.1).box(0, 0.12, 0, 0.42, 0.12, 0.42).box(0, 0.86, 0, 0.26, 0.62, 0.2);
  M.ink(0x9a978c, SURF.stone, 0.08).box(0, 1.53, 0, 0.3, 0.06, 0.24).box(0, 1.63, 0, 0.2, 0.05, 0.16);
  // the two stones at the pass's crest, as the vale has them (world/pass.js; Session 3337)
  Pass.stones(M, rng('pass-stones'), heightAt, zone, ORIGIN);
  yield; sink(M);
  seep(M); cairn(M, zone); basin(M, zone);
  darkDeepwood(zone.name);   /* and it is dark inside (world/cavedark.js; Session 3488) */
  yield; buildCave(M, zone, FALL.pool);   // the cave behind the fall (world/fallscave.js; Session 3387)
  const cc = caveChest();
  yield; buildClimb(M, zone, FALL);                 // the climb up the bowl's east wall to the shelf (world/climb.js; Session 3393)
  yield; buildBridge(M, zone, ROADS.main, deargAt);   // Droichead's bridge, where the road meets An Dearg (world/droichead.js; Session 3393)
  yield; const fires = []; buildMere(M, zone, boulder, rockLevel(), fires);   // the broad water's stack and camp (world/mere.js; Session 3386)
  yield; const up = buildRocks(zone, heightAt); g.add(up.mesh);   // the spur and the crag the rising air takes you to (world/updraft.js; Session 3395)
  yield; const nests = yield* buildNests(g, zone); yield;   // the spiders' nests among the great trees (world/nests.js; Session 3449)
  const lookout = buildLookout(g, zone); yield;   // the hunters' lookout in the close wood (world/lookout.js; Session 3403)
  yield; buildCamps(M, zone, boulder, fires); yield;   // the lookout, the wallow and the den (world/woodcamps.js; Session 3402)
  const den = yield* buildWoodDen(g, zone); yield;   // the den's inside: the way in, two chambers and a chest (world/woodden.js; Session 3522)
  yield; g.add(M.mesh('deepwood:waystone'));
  zone.circle(STONE.x, STONE.z, 0.42, y - 1, y + 1.7);
  const smokes = [];
  g.add(cascade(smokes));
  yield; const lair = yield* buildLair(g, zone, boulder, fires, smokes);   // the troll's lair: its cave, its fire and the smoke from its roof (world/lair.js; Session 3436)
  yield; FallsHint.build(g);   /* a dipper through the fall, and the noon sun in the cave's mouth (world/fallshint.js; Session 3404) */
  yield; const ways = buildWayshrines(g, zone, 'deepwood');   /* four wayshrines along the road and in the Greenmeadow (world/wayshrines.js; Session 3487) */
  return { smokes, fires, spots: ways.spots, updraft: up, herbs: herbRows('deepwood') /* yarrow by the waystone (world/herbs.js; Session 3495) */, chests: [...MERE_CHESTS, ...nests.chests, ...lookout.chests, ...den.chests, { id: 'dw-road', x: STONE.x - 2.4, z: STONE.z - 0.9, yaw: 0.1, reach: 0 },
    // on the shelf behind the brook's fall, at its west end, out of the water's way (Session 3341)
    { id: 'dw-falls', x: FALL.x - 4.2, z: FALL.lip + 3.4, yaw: Math.PI, reach: 1 },
    /* at the back of the cave behind the fall (Session 3387): a hard one to come to (`reach`, game/loot.js). `up` takes it down from
       the land over the cave, where a chest is stood, to the cave's own floor */
    { id: 'dw-cave', x: cc.x, z: cc.z, yaw: cc.yaw, up: cc.y - zone.groundAt(cc.x, cc.z, 1e9), reach: 2 },
    lair.chest,   /* the troll's hoard, at the back of its chamber (world/lair.js; Session 3436) */
    up.chest] };   /* the crag's, last: filled after the rest, so it changes none of them (game/loot.js) */
}
/* the brook's fall (Session 3341): it leaves the lip at a walking pace and drops free, a sheet and four strands spreading
   as they fall, past the front of the shelf and into the pool; foam where it lands, and spray. In the look of the vale's
   falls (world/cascade.js), one mesh */
function cascade(smokes) {
  const V = brookLevels(), y0 = V.top + 0.12, R = rng('dw-falls'), pos = [], uv = [], steep = [], kick = [], idx = [], G = 9.8, v0 = 2.4;
  const land = Math.sqrt(2 * (y0 - FALL.pool) / G), zLand = FALL.lip + v0 * land;
  for (let k = 0; k < 5; k++) {
    const sheet = k === 0, off = sheet ? 0 : (k - 2.5) / 2.2 + R.range(-0.1, 0.1), ph = R.range(0, 6.28), v1 = v0 * (sheet ? 1 : R.range(0.9, 1.15)), u0 = R.range(0, 400);
    /* the last three metres of the channel are drawn by the fall itself, lying on the water, then over the edge */
    let run = 0, py = null, pz = null, n = 0, tau = -3 / v1;
    while (true) {
      const z = FALL.lip + v1 * tau, y = y0 - 0.5 * G * Math.max(0, tau) ** 2, fell = y0 - y, w = 2.6 + Math.min(fell, 60) * 0.06;
      const cx = FALL.x + off * w * 0.5 + (sheet ? 0 : Math.sin(fell * 0.09 + ph) * 0.4 + Math.sin(fell * 0.31 + ph * 3) * 0.18);
      const half = (sheet ? 1.0 : R.range(0.2, 0.3)) * w * (sheet ? 0.5 : 0.7 + 0.45 * Math.sin(fell * 0.13 + ph * 2) ** 2);
      if (py !== null) run += Math.hypot(z - pz, y - py); py = y; pz = z;
      const zo = z + (sheet ? 0 : 0.12 + 0.05 * k);   // the strands in front of the sheet
      pos.push(cx - half, y, zo, cx, y, zo + 0.08, cx + half, y, zo); uv.push(k, run + u0, k + 0.5, run + u0, k + 1, run + u0);
      const st = Math.min(G * Math.max(0, tau) / v1 / 2.5, 1) * 0.999 + k * 4, kc = Math.abs(tau) < 0.3 ? 0.6 : 0;
      steep.push(st, st, st); kick.push(kc, kc, kc);
      if (n > 0) { const b = pos.length / 3 - 3, a = b - 3; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
      if (y <= FALL.pool + 0.05) break;
      tau += 1 / Math.max(G * Math.max(0, tau), v1); n++;
    }
  }
  // foam: a disc on the pool where the fall lands, wider downstream than across, and a little at the lip
  const H = heightAt, foam = (cx, cz, rx, rz, base) => {
    const c = pos.length / 3, RINGS = 6, SEG = 24; pos.push(cx, Math.max(H(cx, cz), base), cz); uv.push(0, 0); steep.push(36); kick.push(0);
    for (let i = 1; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
      const a = j / SEG * Math.PI * 2, r = i / RINGS, x = cx + Math.sin(a) * rx * r, z = cz + Math.cos(a) * rz * r * (Math.cos(a) > 0 ? 1 : 0.55);
      pos.push(x, Math.max(H(x, z), base), z); uv.push(j / SEG * 3, r); steep.push(36); kick.push(0);
      if (j > 0) { const p = c + 1 + (i - 1) * (SEG + 1) + j; if (i === 1) idx.push(c, p - 1, p); else { const q = p - (SEG + 1); idx.push(q - 1, p - 1, p, q - 1, p, q); } }
    }
  };
  foam(FALL.x, zLand + 1, 7, 8, FALL.pool + 0.06);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aSteep', new THREE.Float32BufferAttribute(steep, 1)); geo.setAttribute('aKick', new THREE.Float32BufferAttribute(kick, 1)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, fallsMaterial()); m.name = 'deepwood:falls'; m.renderOrder = 2; m.matrixAutoUpdate = false;
  for (const q of [[0, 1, 3, 2.4], [-3, 0, 2, 1.8], [3, 0, 2, 1.8], [0, 5, 1.5, 2.6]]) smokes.push({ x: FALL.x + q[0], y: FALL.pool + 0.6, z: zLand + q[1], k: q[2], s: q[3], mist: true });
  smokes.push({ x: FALL.x, y: FALL.shelf + 1, z: FALL.lip + 5, k: 0.8, s: 1.2, mist: true });   // some drifts onto the shelf
  return m;
}
/* boulders round the basin's edge (Session 3350): fallen off the walls and rolled smooth, some half in the water, a gap
   left where the brook goes out down the gorge and none under the fall; the big ones are solid */
function basin(M, zone) {
  const R = rng('dw-basin'), lip = FALL.lip;
  M.at(0, 0, 0, 0);
  for (let i = 0; i < 26; i++) {
    const a = (i + R.range(-0.3, 0.3)) / 26 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    if (ca > 0.82 || ca < -0.75) continue;                              // the outlet south, and the fall's foot north
    // out along the ray from the basin's middle to where its edge lies, then a little past it or a little short
    let k = 0.5; while (k < 1.6) { const d = Math.abs(sa) * POOL.across * k, S = POOL.S + ca * POOL.along * k; if (poolR(FALL.x + sa * POOL.across * k, lip + S, d, S) >= 1) break; k += 0.02; }
    k *= R.range(0.97, 1.12);
    const x = FALL.x + sa * POOL.across * k, z = lip + POOL.S + ca * POOL.along * k, s = R.range(0.5, 1.2) * (R() < 0.2 ? 1.9 : 1), y = Math.max(heightAt(x, z), FALL.pool - 0.5) - s * 0.12;
    boulder(M, R, x, y, z, s);
    if (s > 0.9) zone.circle(x, z, s * 0.85, y - 1, y + s * 0.95);
  }
}
/* one boulder: an icosahedron pushed about by noise and squashed, as the land's strewn rocks are (render/flora.js,
   `makeRock`), grey with moss on what faces up; the faces flat, which the rocks' own shading also is from a few metres */
const ICO = new THREE.IcosahedronGeometry(1, 1).toNonIndexed().attributes.position.array;
function boulder(M, R, x, y, z, s) {
  const seed = Math.floor(R() * 1000), sq = [R.range(0.85, 1.35), R.range(0.55, 0.85), R.range(0.85, 1.35)], rot = R.range(0, 6.28), c = Math.cos(rot), n = Math.sin(rot);
  const grey = R.pick([0x6c665e, 0x77716a, 0x625e57]), vs = [];
  for (let i = 0; i < ICO.length; i += 3) {
    const vx = ICO[i], vy = ICO[i + 1], vz = ICO[i + 2], d = (1 + fbm(vx * 1.3 + seed, vy * 1.3 + vz * 1.7, 2, seed) * 0.34) * s;
    const ax = vx * d * sq[0], az = vz * d * sq[2];
    vs.push([x + ax * c - az * n, y + vy * d * sq[1], z + ax * n + az * c]);
  }
  for (let i = 0; i < vs.length; i += 3) {
    const [a, b, e] = [vs[i], vs[i + 1], vs[i + 2]], up = (a[1] + b[1] + e[1]) / 3 - y;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = e[0] - a[0], wy = e[1] - a[1], wz = e[2] - a[2];
    const ny = uz * wx - ux * wz, nl = Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx) || 1;
    M.ink(ny / nl > 0.8 && up > s * 0.25 ? 0x4f5d2e : grey, SURF.plain, 0.1).tri(a, b, e, 0.8 + 0.25 * Math.min(1, up / s + 0.5));
  }
  return vs;   /* its corners as drawn, three to a face, for one who makes it solid as it is drawn (the den; Session 3469) */
}
/* where the brook rises: water out from among mossy stones in a hollow of the upland, round and half sunk */
function seep(M) {
  const P = BLINE, a = P[0], b = P[3], l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, R = rng('dw-seep');
  M.at(0, 0, 0, 0);
  for (let i = 0; i < 9; i++) {
    // on the hollow's back wall and round its rim, mossy lumps as the basin's (Session 3351: they were stepped drums)
    const ang = R.range(-2.2, 2.2) + Math.PI, r = R.range(SPRING.r + 0.6, SPRING.r + 3.2), x = a.x + (tx * Math.cos(ang) - tz * Math.sin(ang)) * r, z = a.z + (tz * Math.cos(ang) + tx * Math.sin(ang)) * r, s = R.range(0.4, 0.9) * (i === 0 ? 1.7 : 1), y = heightAt(x, z) - s * 0.15;
    boulder(M, R, x, y, z, s);
  }
}
/* a cairn at the shelf's east end, by its edge: a lump on the skyline of the shelf seen from the pool, the one sign from
   below that somebody has been up there */
function cairn(M, zone) {
  const x = FALL.x + 4.6, z = FALL.lip + 6.3, y = FALL.shelf, R = rng('dw-cairn');
  M.at(0, 0, 0, 0);
  for (let i = 0, h = y - 0.3; i < 7; i++) { const r = 0.46 - i * 0.05, t = R.range(0.1, 0.16); M.ink(R.pick([0x8a857a, 0x7c776c, 0x948e82]), SURF.stone, 0.12).drum(x + R.range(-0.05, 0.05), h, z + R.range(-0.05, 0.05), r, r * 0.85, t * 2, 7, true); h += t * 2 - 0.02; }
  zone.circle(x, z, 0.48, y - 0.5, y + 1.5);
}

/* where An Dearg goes in under the hills (Session 3340): a low black mouth in the rock at the water's end, ragged stone
   round it. Found by walking on down the river's line from where its water ends to where the rock first stands up */
function sink(M) {
  const V = levels(), P = DEEPWOOD.river, a = P[V.i1 - 1], b = P[V.i1], l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, lv = V.L[V.i1];
  let f = 0; while (f < 40 && heightAt(b.x + tx * f, b.z + tz * f) < lv + 0.5) f += 0.25;
  const cx = b.x + tx * (f - 0.6), cz = b.z + tz * (f - 0.6), nx = -tz, nz = tx, R = rng('dearg-sink');
  const pt = (u, v, o = 0) => [cx + nx * u - tx * o, lv + v, cz + nz * u - tz * o];   // across, up, and out from the rock
  const HW = 5.2, HH = 4.6, K = 14, arc = (k, sc = 1) => { const a = Math.PI * k / K; return [Math.cos(a) * HW * sc, Math.sin(a) * HH * sc + (1 - sc) * 0.3]; };
  M.at(0, 0, 0, 0); M.ink(0x070605, SURF.plain, 0.02);
  for (let k = 0; k < K; k++) { const [u0, v0] = arc(k), [u1, v1] = arc(k + 1); M.tri(pt(0, -1.2), pt(u1, v1), pt(u0, v0), 0.4, 0.4, 0.4).tri(pt(0, -1.2), pt(u0, v0), pt(u1, v1), 0.4, 0.4, 0.4); }
  M.quad(pt(-HW, -1.2), pt(HW, -1.2), pt(HW, 0), pt(-HW, 0), 0.4, 0.4, 0.4, 0.4).quad(pt(-HW, 0), pt(HW, 0), pt(HW, -1.2), pt(-HW, -1.2), 0.4, 0.4, 0.4, 0.4);
  // the lip: rough blocks round the arch, standing a little out of the face
  M.ink(0x77736b, SURF.stone, 0.12);
  for (let k = 0; k <= K; k += 1 + (R() < 0.4 ? 1 : 0)) {
    const [u, v] = arc(k, 1.1 + R() * 0.18), sz = 0.8 + R() * 1.3;
    M.box(...pt(u + (R() - 0.5) * 0.8, v + 0.3 + (R() - 0.5) * 0.6, 0.1 + R() * 0.6), sz * (0.7 + R() * 0.5), sz * (0.5 + R() * 0.6), sz * 0.9, R() * 6.3);
  }
  return { x: cx, z: cz, y: lv };
}
/* the two stand-in wolves on the road (Session 3334) are gone: the packs are the real thing (Session 3402) */
const FOES = [...MERE_FOES, ...LOOKOUT_FOES];
FOES.push(...LAIR_FOES);   /* the cave troll, in its lair (world/lair.js; Session 3436) */
/* Its packs that roam (backlog 1.14; Session 3394), as the vale's are (world/layout.js, `PACKS`): twelve, each on a round
   read off the hour. In the close wood north of An Dearg, tier 3, three packs of wolves behind an alpha and one without;
   on the upland between the river and the scarp, wolves west of the broad water, boars in the glades east of the brook
   and deer beyond them; on the farmland two pairs of boars and a herd of deer; and two bands of outlaws that walk the
   road, there and back, one across the farmland east of where Hearthwick will stand and one in the wood north of the
   crossing. Every point and leg was found by a script on ground that is dry, level and clear of trunks and rocks, 55 m
   from the road (but for the bands), 130 m from where a traveller from the pass arrives, 150 m from the falls, the gorge,
   the pool and the camp on the broad water, and 110 m from every jump-in: a new one, or land that moves under one,
   wants the same check (the `jumps` suite makes it). None crosses An Dearg, the broad water or the brook */
const PACKS = [
  { id: 'greywood', who: ['alpha', 'wolf', 'wolf'], route: [[-534, -444], [-575, -493], [-512, -504]] },
  { id: 'northwood', who: ['alpha', 'wolf', 'wolf'], route: [[93, -400], [30, -388], [52, -449]] },
  { id: 'eastwood', who: ['alpha', 'wolf', 'wolf'], route: [[543, -639], [518, -707], [589, -694]] },
  { id: 'farwood', kind: 'wolf', n: 3, route: [[-285, -843], [-341, -811], [-341, -875]] },
  { id: 'westbank', kind: 'wolf', n: 3, route: [[-552, -120], [-624, -78], [-624, -162]] },
  { id: 'upland', kind: 'boar', n: 2, route: [[468, -188], [413, -220], [469, -252]] },
  { id: 'westfields', kind: 'boar', n: 2, route: [[-266, 307], [-288, 247], [-225, 258]] },
  { id: 'southfields', kind: 'boar', n: 2, route: [[42, 640], [-21, 676], [-21, 604]] },
  { id: 'eastbank', kind: 'deer', n: 3, route: [[715, -217], [652, -206], [674, -266]] },
  { id: 'farfields', kind: 'deer', n: 3, route: [[-473, 701], [-519, 646], [-448, 633]] },
  { id: 'lowroad', who: ['bandit', 'archer', 'bandit'], route: [[640, 397], [520, 400.5]] },   /* 125 m east of where it was (Session 3480): its west end was at Hearthwick's last cottage */
  { id: 'woodroad', who: ['bandit', 'archer', 'bandit'], route: [[-132, -324], [-164, -399]] },
];
export const DEEPWOOD = {
  /* the pass (Session 3332): out of the east edge onto the vale's west road */
  origin: ORIGIN, ways: [{ id: 'pass', to: 'vale', edge: 'e', at: 360, half: 100 },
    { id: 'grise', to: 'ironhaven', edge: 'n', at: 660, half: 100, get shut() { return !(G.act && G.act.road()); } }],   /* north to Ironhaven, beyond La Porte Grise: joined and shut (world/ironhaven.js; Session 3530) */
  /* the plan's tiers (backlog 4.4): 2 on the road and the farmland, 3 in the close wood north of An Dearg. And the names
     of its places, as the vale's: [x, z, within, the name], the map's own and only of what is there to stand at */
  life: () => WOODLIFE,   /* what lives in it: the table render/life.js reads (world/woodlife.js; Session 3493) */
  music: (x, z) => woodMood(along(SCARP, x) - z, along(WOOD, x) - z),   /* which of its three pieces plays here, south to north (game/woodmusic.js; Session 3494) */
  tier: (x, z) => (along(WOOD, x) - z > 0 ? 3 : 2), names: [[PLACES.droichead.x, PLACES.droichead.z, 40, 'An Dearg'], [MERE.rock.x, MERE.rock.z + 25, 80, MERE.name]],
  /* where the wood is old and close, 0 to 1: the map inks it darker, with taller trees (ui/mapink.js; Session 3492) */
  close: (x, z) => smooth(-30, 90, along(WOOD, x) + fbm(x * 0.005, z * 0.005, 2, 243) * 40 - z) * (1 - joinAt(x, z)),
  id: 'deepwood', name: 'The Deepwood Road', build, foes: FOES, packs: [...PACKS, ...CAMP_PACKS] /* 3394's twelve, then the thirty-six of world/woodcamps.js (Session 3402) */, raw, river: spline(DEARG, 4), brook: spline(BROOK, 4), roads: ROADS, fields: [], places: PLACES, forest, holes: [caveHole()], high: LEVEL.high,
  // the road, a soft shoulder and a worn core, as the vale's
  *paint(g, { X, Z, stroke, disc, cut }) {
    for (const r of offBridge(ROADS.main)) { stroke(r, 6.5, '#700000', 2.2); yield; stroke(r, 3.4, '#900000', 0.8); }   /* not under the bridge, or across the water's bed (Session 3425) */
    // An Dearg's bed and its gravel margin (green: no grass, tree or strewn rock, and the ground drawn as stones and earth)
    const V = levels(), bed = DEEPWOOD.river.slice(V.i0, V.i1 + 1);
    yield; g.lineCap = 'butt';   // square at the spring and the sink: a round end lay up the rock over each as a pale disc
    stroke(bed, DEARG_W.wide * 2.6 + 8, '#003800', 3); yield; stroke(bed, DEARG_W.wide * 2.2, '#007000', 1.5);
    g.lineCap = 'round';
    yield; /* the broad water (Session 3386): its bed and its margin as the shore lies, wander and all, each a shape filled */
    for (const [out, col, blur] of [[5, '#003800', 3], [-1.5, '#007000', 1.5]]) {
      const P = DEEPWOOD.river, L = [], Rt = [];
      for (let i = 1; i < P.length - 1; i++) {
        const p = P[i], m = mereAt(p.x); if (m <= 0.02) continue;
        const tx = P[i + 1].x - P[i - 1].x, tz = P[i + 1].z - P[i - 1].z, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
        for (const [sd, to] of [[1, L], [-1, Rt]]) { let e = MERE.half; for (let k = 0; k < 3; k++) e = deargHalf(p.x + nx * sd * e, p.z + nz * sd * e, m); to.push([p.x + nx * sd * (e + out), p.z + nz * sd * (e + out)]); }
      }
      const all = [...L, ...Rt.reverse()], xs = all.map((q) => X(q[0])), zs = all.map((q) => Z(q[1]));
      cut(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), blur * 4 + 4, () => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); all.forEach((q, i) => (i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1])))); g.closePath(); g.fill(); });   /* (in a window of its own: world/land.js, `cut`; Session 3587) */
    }
    yield; disc(MERE.rock.x, MERE.rock.z, MERE.rock.r + 3, '#003800', 2); disc(MERE.camp.x, MERE.camp.z, 5, '#003800', 4);
    lookoutPaint(disc);   // the earth about the lookout's great trunks and its fire (Session 3403)
    for (const k in CAMPS) for (const [dx, dz, r] of CAMPS[k].bare) disc(CAMPS[k].x + dx, CAMPS[k].z + dz, r, '#008000', 2);   // the lookout, the wallow and the den, trodden bare (Session 3402)
    { const d = CAMPS.den; disc(d.x, d.z - 3.4, 6.2, '#600000', 5); disc(d.x + 0.4, d.z - 2.6, 3.6, '#900000', 3); disc(d.x, d.z - 6.4, 2.6, '#a00000', 2); disc(d.x - 0.6, d.z + 2.4, 2.4, '#500000', 3); }   // and the den's is earth, soft-edged, out from the mouth (Session 3522): the bare disc alone was pale stone with a hard edge
    yield; // the brook's (Session 3341): its bed and gravel the length of it, and the floor of its bowl and gorge
    const B = brookLevels(), up = BLINE.filter((p) => p.d - B.sLip < 0), down = BLINE.filter((p) => p.d - B.sLip > FALL.shelfD);
    for (const line of [up, down]) { stroke(line, BROOK_W.wide * 2 + 5, '#003800', 2); stroke(line, BROOK_W.wide * 2, '#007000', 1); }
    stroke(down.filter((p) => p.d - B.sLip < FALL.gorgeEnd + 20), FALL.gorge * 2, '#003800', 2);
    disc(FALL.x, FALL.lip + FALL.bowlC, FALL.bowlR, '#003800', 2);
    disc(BLINE[0].x, BLINE[0].z, SPRING.r + 1.2, '#003800', 2);   // the spring's hollow (Session 3351)
  },
  /* An Dearg's water, a ribbon along it at its level (render/water.js), on past the spring and the sink into their rock */
  rivers() {
    const V = levels(), P = DEEPWOOD.river, line = [];
    for (let i = Math.max(0, V.i0 - 6); i <= Math.min(P.length - 1, V.i1 + 6); i++) { const m = mereAt(P[i].x); line.push({ x: P[i].x, z: P[i].z, y: V.L[i], half: m > 0 ? lerp(DEARG_W.wide * 1.7 + 14, MERE.half * (1 + MERE.wander) + 10, m) : undefined }); }
    const B = brookLevels(), up = [], down = [];
    { const a = BLINE[0], b = BLINE[3], l = Math.hypot(b.x - a.x, b.z - a.z), k = SPRING.r + 3;   // from inside the spring's back wall (Session 3351)
      up.push({ x: a.x - (b.x - a.x) / l * k, z: a.z - (b.z - a.z) / l * k, y: B.L[0], half: SPRING.r + 2 }); }
    BLINE.forEach((p, i) => { const S = p.d - B.sLip; if (S <= -2.5) up.push({ x: p.x, z: p.z, y: B.L[i], half: i < 3 ? SPRING.r + 2 : undefined }); else if (S >= 3) down.push({ x: p.x, z: p.z, y: B.L[i], half: bowlHalf(S).half + 5 }); });
    return [{ line, half: DEARG_W.wide * 1.7 + 14, speed: 1.1, shallow: 0x8a5a26, deep: 0x1c2216 },
      // the brook, off the upland's peat but quick and thin over gravel: tea-brown where deep, the gravel showing through
      { line: up, half: BROOK_W.wide + 4, speed: 1.4, shallow: 0x7d7a5c, deep: 0x1e1a0e }, { line: down, half: 8, speed: 1.2, shallow: 0x7d7a5c, deep: 0x1e1a0e }];
  },
  /* what of its water is heard at a place, each 0 to 1, for the mix (game/play.js; Session 3355, owed on backlog 4.1):
     An Dearg from 42 m off as the vale's river is, the brook from 16 m and quieter, and the scarp fall from 180 m off
     its pool, as the vale's falls are. First guesses */
  heard(x, z) {
    const a = deargAt(x, z), b = brookAt(x, z), near = (d, reach) => Math.min(1, Math.max(0, 1 - d / reach));
    return { river: Math.max(near(a.e, 42) * (1 - 0.65 * mereAt(x)) /* the broad water is slow, and quiet */, b ? near(b.d, 16) * 0.5 : 0), falls: near(Math.hypot(x - FALL.x, z - (FALL.lip + FALL.plunge)), 180) ** 2 };
  },
  /* where water lies: An Dearg's level near it, and none (below the sea) elsewhere */
  water(x, z) {
    const a = deargAt(x, z), b = brookAt(x, z); let w = a.e < Math.max(DEARG_W.wide + 30, deargHalf(x, z) + 10) ? a.level : -1e9;
    // the brook's, but not on the shelf or the lip, where its level goes from the top of the fall to the pool's
    if (b && (b.S < -1 || b.S > FALL.shelfD) && b.d < (b.S < 0 ? BROOK_W.wide + 4 : bowlHalf(b.S).half + 3)) w = Math.max(w, b.level);
    if (caveWet(x, z)) w = Math.max(w, FALL.pool);   // the pool goes in under the rock at the cave's mouth (Session 3387)
    return w;
  },
  // the scarp's face is wooded, steep as it is
  flora: { great: giants, thin: GREAT.thin, hide: GREAT.hide, hideFar: GREAT.hideFar, bushFar: 450 /* the great trees, and what pays for them (Session 3426) */, scree: (x, z) => Pass.scree(x + ORIGIN[0], z + ORIGIN[1]), swept: lookoutSwept, town: (x, z) => Math.hypot(x - PLACES.hearthwick.x, z - PLACES.hearthwick.z), steep: 1.05 },
};
paddock(DEEPWOOD);   /* a rail fence, a trough and three horses, south-east of Hearthwick (world/paddock.js; Session 3485) */
rideCourse(DEEPWOOD);   /* a rail and a fallen trunk on the road's verge east of Hearthwick, for the test horse (world/ridecourse.js; Session 3517) */
/* The Deepwood's map (world/mapmarks.js; Session 3492): the names of what stands here now, the canon's as the drawing
   Michael approved has them (docs/regions/deepwood-road.md). A place built later marks itself, in its own module */
Object.assign(mapOf('deepwood'), { sub: 'The farmland, the scarp and the wood beyond An Dearg', abroad: 'on the Deepwood road' });
mapMark('deepwood', 'The Deepwood', -330, -800, 'wood');
mapMark('deepwood', 'The Farmland', -420, 560, 'land');
mapMark('deepwood', 'An Dearg', 560, -428, 'water', { turn: -9 });
mapMark('deepwood', MERE.name, MERE.rock.x - 10, MERE.rock.z + 62, 'water', { small: true, at: 'by ' + MERE.name[0].toLowerCase() + MERE.name.slice(1), near: 110 });
mapMark('deepwood', 'Droichead', BRIDGE.x - BRIDGE.ax * BRIDGE.hl, BRIDGE.z - BRIDGE.az * BRIDGE.hl, 'bridge', { to: [BRIDGE.x + BRIDGE.ax * BRIDGE.hl, BRIDGE.z + BRIDGE.az * BRIDGE.hl], side: 'e', at: 'at Droichead, the bridge over An Dearg', near: 70 });
mapMark('deepwood', 'The scarp falls', FALL.x, FALL.lip + FALL.plunge, 'falls', { side: 'e', small: true, at: 'by the scarp falls', near: 70 });
mapMark('deepwood', 'The Greenmeadow', PLACES.meadow.x, PLACES.meadow.z, 'stones', { at: 'in the Greenmeadow', near: 90 });
mapMark('deepwood', 'To the vale', 1004, PLACES.pass.z, 'way', { yaw: -Math.PI / 2, side: 'w', small: true, at: 'at the pass to the vale', near: 120 });
greywatch(DEEPWOOD);   /* Greywatch, the fort: its level ground, ring wall and tower, its path and its outlaws (world/greywatch.js; Session 3481) */
standingStones(DEEPWOOD);   /* the Standing Stones: the ring, its clear ground, its chest and its name (world/circle.js; Session 3483) */
thorngate(DEEPWOOD);   /* Thorngate: the land under it, the post, its path and the wood about it (world/thorngate.js; Session 3482) */
limeKiln(DEEPWOOD);   /* the old lime kiln in the farmland west of the road, burning, and the fire elemental on its black ground (world/kiln.js; Session 3934) */
lesserGate(DEEPWOOD);   /* the lesser gate: its ruin in the Greenmeadow, the path to it, and the rooms within (world/gate2ruin.js, world/gate2.js; Session 3437) */
hearthwick(DEEPWOOD);   /* Hearthwick: the town, the ground under it, its fields and copses (world/hearthwick.js; Session 3480) */
townMusic(DEEPWOOD);   /* in the town the music is the town's own, by the hour and by whether you are in its inn (game/townmusic.js; Session 3523) */
wickStable(DEEPWOOD);   /* seven horses in the inn's nine stalls and one at the rail (world/wickstable.js; Session 3503); after Hearthwick, whose stalls they stand in */
porteGrise(DEEPWOOD);   /* La Porte Grise: the post, the ground levelled under it, its yard and its name (world/portegrise.js; Session 3484) */
duelCourt(DEEPWOOD);   /* the sword court: a walled court of the sword in the far north wood, its round, its walk, its tower and the chest in its loft (world/duelcourt.js; Session 4049) */
