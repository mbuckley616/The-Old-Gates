// The Deepwood road: the second region, west of the vale, as land only (backlog 4.1 and 4.2; Session 3331).
/* The map he approved (docs/regions/deepwood-road.md; his A on #2762, 21 Dec 2026) as a landform and nothing more: the
   two levels, the scarp between them, the mountains to the west, the vale's hills to the east with the pass in them,
   An Dearg's valley across the upland, the road's line, and where the wood is close and where open. It is the empty
   region that regions in the code are tried on, and a stand-in for the places builder, who makes the place: nothing is
   built here, nobody lives here, the road is painted over the scarp and not yet cut into it, and An Dearg has a valley
   and no water (water lies at y = 0, and this river runs at 120 m: a river at a height is owed). Every number is a
   first guess. Points are the map's own, [x, z], north -z; the square is the vale's size */
import { lerp, smooth, gauss, fbm, ridged, spline, rng, distToPath } from '../core/util.js';
import { heightAt, riverOf, riverTOf, VALE, HALF } from './land.js';
import { Mesher, SURF } from './kit.js';
import * as Pass from './pass.js';
import { fallsMaterial } from './cascade.js';
import { MERE, mereAt, mereHalf, shelfAt, stackAt, buildMere, CHESTS as MERE_CHESTS, FOES as MERE_FOES } from './mere.js';

const DEARG = [[-1024, -250], [-860, -300], [-700, -290], [-520, -200], [-330, -170], [-150, -200], [-40, -200], [90, -260], [260, -350], [450, -390], [640, -420], [820, -455], [1024, -470]];
/* the brook (Session 3341): from a spring on the upland south to the scarp's lip, over it at x = 250, down its gorge and
   south through Hearthwick to the low hills; straight north and south where it falls (world: `FALL`, below) */
const BROOK = [[234, -262], [240, -200], [246, -140], [250, -90], [250, -60], [250, -36], [250, 0], [250, 40], [252, 70], [258, 100], [266, 140], [300, 230], [310, 330], [290, 420], [330, 560], [300, 760], [340, 1024]];
const ROAD = [[1024, 360], [880, 372], [720, 392], [560, 402], [420, 392], [300, 380], [214, 320], [170, 230], [150, 150], [110, 92], [190, 52], [90, 10], [40, -60], [10, -140], [-30, -200], [-90, -260], [-140, -340], [-170, -430], [-150, -520], [-60, -600], [80, -680], [240, -760], [400, -850], [540, -930], [620, -970], [680, -1024]];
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
  // the upland: from the scarp's lip it rises north through the wood, with An Dearg's valley across it
  const n = along(SCARP, x) + fbm(x * 0.006, z * 0.002, 2, 217) * 28 - z;   // metres north of the scarp's foot
  let up = LEVEL.lip + smooth(0, 1150, n) * (LEVEL.north - LEVEL.lip) + fbm(x * 0.0024, z * 0.0024, 4, 219) * 16 + fbm(x * 0.009, z * 0.009, 3, 221) * 5 + fbm(x * 0.04, z * 0.04, 2, 223) * 0.8;
  // the scarp between them: about ninety metres in a hundred and fifty, steep to walk and nowhere a wall
  let h = lerp(low, up, smooth(LEVEL.face[0], LEVEL.face[1], n + fbm(x * 0.02, z * 0.02, 2, 225) * 10));
  // west, the mountains: a wall, and higher beyond the square
  const west = smooth(-830, -1020, x + fbm(z * 0.004, 5.5, 2, 227) * 50);
  if (west > 0) h += west * (70 + ridged(x * 0.003 + 3, z * 0.003, 5, 229) * 260) + smooth(-1024, -2600, x) * 220;
  // south, low hills; north, past the square, the wood goes on rising
  const south = smooth(840, 1100, z + fbm(x * 0.004, 1.9, 2, 235) * 50);
  if (south > 0) h += south * (14 + ridged(x * 0.003, z * 0.003 + 4, 4, 237) * 70);
  h += smooth(-1000, -2200, z) * (40 + ridged(x * 0.0026, z * 0.0026, 4, 239) * 160);
  // An Dearg's channel and its valley, cut down to the river's own level (below; Session 3340)
  if (!far) { h = carve(h, x, z); if (Math.abs(x - MERE.rock.x) < 12 && Math.abs(z - MERE.rock.z) < 12) h = Math.max(h, stackAt(x, z, rockLevel())); /* the stack in the broad water (world/mere.js; Session 3386) */ h = brookCarve(h, x, z); h = grottoCarve(h, x, z); }   /* and the grotto behind the scarp falls (Session 3373) */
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
export const FALL = { x: 250, lip: -36, pool: 45, shelf: 75, shelfD: 7, shelfW: 7, bowlC: 18, bowlR: 16, gorge: 8, gorgeEnd: 100, wall: 6, plunge: 15,
  /* how fast the brook leaves the lip, m/s: 2.4 until Session 3373, which threw the fall 6 m further out at its foot so
     that a ledge runs dry behind it, wide enough to walk with the camera out of the water (GROTTO) */
  v0: 4.0 };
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
  }
  return 0.5 * (h + bed - Math.sqrt((h - bed) * (h - bed) + 1));
}
/* 0..1, where nothing grows: the brook's water and gravel, the bowl's and the gorge's floors, the shelf */
function brookBare(x, z) {
  // the grotto behind the fall and its ledge (Session 3373): gravel, and no grass under the slab
  const g = Math.max(inRect(GROTTO.room, x, z, 1.5), inRect(GROTTO.ledge, x, z, 1));
  const b = brookAt(x, z); if (!b) return g;
  if (g > 0) return g;
  if (b.S < 0) return smooth(BROOK_W.wide + 4, BROOK_W.wide + 1.5, b.d);
  if (b.S < FALL.shelfD) return b.d < FALL.shelfW + 1.5 ? 1 : 0;
  const hb = bowlHalf(b.S).half; return smooth(hb + 3, hb, b.d);
}

// Where woods grow, 0..1: copses on the farmland, the scarp's face wooded, open wood to An Dearg and the close wood beyond
function forest(x, z) {
  const h = heightAt(x, z), join = joinAt(x, z);
  if (join >= 1) return VALE.forest(x + ORIGIN[0], z + ORIGIN[1], h);   // in the strip that is the vale's too, the vale's woods
  if (h - LEVEL.high > 235) return 0;
  const n = along(SCARP, x) - z, deep = along(WOOD, x) + fbm(x * 0.005, z * 0.005, 2, 243) * 40 - z;   // metres north of the scarp's foot, and of the wood's edge
  let f = smooth(0.5, 0.7, fbm(x * 0.0058, z * 0.0058, 3, 241) * 0.5 + 0.5) * 0.75;
  f = Math.max(f * smooth(60, -40, n), smooth(-70, 10, n) * (0.5 + fbm(x * 0.012, z * 0.012, 2, 245) * 0.25));
  f = Math.max(f, smooth(-50, 0, n) * smooth(130, 40, n) * 0.85);     // the face
  f = Math.max(f, smooth(-30, 90, deep) * 1.15);                      // the Deepwood proper
  f *= 1 - smooth(190, 110, Math.hypot(x - PLACES.hearthwick.x, z - PLACES.hearthwick.z));   // where Hearthwick will stand
  f *= 1 - smooth(110, 70, Math.hypot(x - PLACES.meadow.x, z - PLACES.meadow.z));           // the Greenmeadow
  f *= 1 - smooth(60, 30, Math.hypot(x - PLACES.droichead.x, z - PLACES.droichead.z));
  f *= 1 - Pass.bare(x + ORIGIN[0], z + ORIGIN[1]);
  { const m = mereAt(x), w = m > 0 ? deargHalf(x, z, m) + 1 : DEARG_W.wide * 1.3; f *= smooth(w + 4, w + 11, deargAt(x, z).e); if (m > 0) f *= 1 - smooth(30, 17, Math.hypot(x - MERE.camp.x, z - MERE.camp.z)); }   // nothing grows in An Dearg or on its gravel
  f *= 1 - brookBare(x, z);                                                          // nor in the brook, its gorge or on the ledge
  f = Math.min(1, Math.max(0, f));
  return join > 0 ? lerp(f, VALE.forest(x + ORIGIN[0], z + ORIGIN[1], h), join) : f;
}

const ROADS = { main: spline(ROAD, 3) };
/* The grotto behind the fall (Session 3373; his note on the pool, 22 Dec 2026: "We should add a cave behind the waterfall
   with a chest in it, because of course we should"). The land is one surface and cannot run under itself, and a body
   walking on it is held to the rise of the land under its feet (actors/actor.js), so no cave is dug into the back wall:
   under the shelf, thirty metres of rock, it would leave the shelf's own walk broken. It is made as such caves are made:
   in the pool's north-west corner, between the back wall and the bowl's west wall, great blocks have come down off the
   face, and a slab of the rock fell across them and lies there leaning on the walls. Under it is a room, its back and
   its west side the cliff's own rock, its front the fallen blocks, its mouth turned east, away from the pool, onto a
   ledge of gravel that runs along the foot of the back wall behind the falling water to the east beach. From the pool
   the corner reads as a rockfall under the fall's spray; only one who goes behind the water finds the way in. The
   ledge and the room's floor are the land, levelled (`grottoCarve`), so they are walked as any ground is. Sizes, metres:
   `floor` the levelled ground; `ledge` and `room` the rectangles levelled, the ledge's front sloping into the pool over
   `edge`; `slab` the fallen slab, `under` its underside over the floor's middle and `top` its upper face. First guesses */
export const GROTTO = { floor: 45.4, ledge: { x0: 236, x1: 262, z0: -29.2, z1: -25.4, edge: 1.4 }, room: { x0: 232, x1: 246.8, z0: -29.2, z1: -21.0 },
  slab: { x0: 232.6, x1: 247.4, z0: -30.2, z1: -20.4, under: 49.6, top: 51.9 }, mouth: [-28.4, -24.2], chest: { x: 239.2, z: -26.9, yaw: -2.1 } };
const inRect = (r, x, z, e = 0) => Math.min(smooth(r.x0 - e - 0.01, r.x0, x), smooth(r.x1 + e + 0.01, r.x1, x), smooth(r.z0 - e - 0.01, r.z0, z), smooth(r.z1 + e + 0.01, r.z1, z));
function grottoCarve(h, x, z) {
  const G = GROTTO; if (x < 228 || x > 266 || z < -31 || z > -16) return h;
  // only what lies low is levelled: the walls, and the face up to the shelf, stand as they were, their feet rounded off
  const w = Math.max(inRect(G.ledge, x, z, G.ledge.edge), inRect(G.room, x, z)) * smooth(G.floor + 3.4, G.floor + 1.2, h);
  return h + (G.floor - h) * w;
}
/* the slab's two faces over a point: its underside, highest where it leans on the walls and sagging toward the blocks
   it lies on, with lumps in it; and its upper face, tipped down toward the pool, mossed where it lies flat */
function slabUnder(x, z) { const S = GROTTO.slab; return S.under + 0.45 * smooth(240, S.x0, x) + 0.3 * smooth(-25, S.z0, z) - 0.25 * smooth(-23, S.z1, z) + fbm(x * 0.35, z * 0.35, 2, 281) * 0.22; }
function slabTop(x, z) { const S = GROTTO.slab; return S.top + 0.5 * smooth(S.x1, S.x0, x) + 0.4 * smooth(S.z1, S.z0, z) + fbm(x * 0.22, z * 0.22, 3, 283) * 0.35; }
function grotto(M, zone) {
  const G = GROTTO, S = G.slab, R = rng('dw-grotto');
  M.at(0, 0, 0, 0);
  /* the slab: its two faces on a metre's grid, thinned to a rounded edge all round, and sides joining them */
  const NX = 15, NZ = 12, P = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NZ, x = S.x0 + (S.x1 - S.x0) * u, z = S.z0 + (S.z1 - S.z0) * v;
    const e = Math.min(u, 1 - u, v, 1 - v), round = 1 - smooth(0.12, 0, e) * 0.6, lo = slabUnder(x, z), hi = Math.max(lo + 0.3, lo + (slabTop(x, z) - lo) * round);
    P.push({ x, z, lo, hi });
  }
  const at = (i, j) => P[j * (NX + 1) + i], top = (q) => [q.x, q.hi, q.z], bot = (q) => [q.x, q.lo, q.z];
  const grey = [0x6e6a62, 0x77726a, 0x66625a, 0x7c766c], moss = [0x50602f, 0x5a6834, 0x4a5a2c];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    const flat = Math.abs(a.hi - c.hi) + Math.abs(b.hi - d.hi) < 0.5 && fbm(a.x * 0.3, a.z * 0.3, 2, 285) > -0.1;
    M.ink(flat ? R.pick(moss) : R.pick(grey), SURF.plain, 0.12).quad(top(a), top(d), top(c), top(b), 1, 1, 1, 1);
    // the underside, in the dark: damp, and darker toward the back
    const k = (q) => 0.42 + 0.3 * smooth(S.z0 + 2, S.z1, q.z) * smooth(S.x0 + 3, S.x1, q.x);
    M.ink(R.pick([0x4e4b45, 0x55514a, 0x48453f]), SURF.plain, 0.1).quad(bot(a), bot(b), bot(c), bot(d), k(a), k(b), k(c), k(d));
  }
  const rim = (q0, q1) => M.ink(R.pick(grey), SURF.plain, 0.12).quad(bot(q0), bot(q1), top(q1), top(q0), 0.7, 0.7, 0.95, 0.95);
  for (let i = 0; i < NX; i++) { rim(at(i + 1, 0), at(i, 0)); rim(at(i, NZ), at(i + 1, NZ)); }
  for (let j = 0; j < NZ; j++) { rim(at(0, j), at(0, j + 1)); rim(at(NX, j + 1), at(NX, j)); }
  /* the blocks it lies on: along the front, and one at the mouth's south side, from under the gravel to the slab's
     underside; smaller ones in the gaps, and fallen stones inside and on the ledge */
  const blocks = [[235.6, -22.0, 2.4, 2.5, 1.7], [239.7, -21.7, 2.2, 2.4, 1.6], [243.6, -22.2, 2.1, 2.4, 1.7], [246.2, -23.6, 1.5, 2.4, 1.4],
    [237.8, -21.1, 1.2, 1.5, 1.0], [241.9, -21.0, 1.1, 1.3, 1.0], [245.3, -21.8, 1.0, 1.2, 0.9]];
  for (const [x, z, rx, ry, rz] of blocks) {
    const y = G.floor - 0.6 + ry * 0.55, s = Math.max(rx, rz);
    rock(M, R, x, y, z, rx, ry, rz, R.range(0, 6.28));
    zone.circle(x, z, s * 0.82, y - ry, y + ry * 0.9);
  }
  for (let i = 0; i < 26; i++) {
    const inside = i < 14, x = inside ? R.range(G.room.x0 + 4, G.room.x1 - 1.5) : R.range(G.ledge.x0 + 11, G.ledge.x1 - 3), z = inside ? R.range(-28.4, -24.4) : R.range(-28.4, -26.4);
    const s = R.range(0.12, 0.42) * (R() < 0.15 ? 2 : 1);
    if (inside && Math.hypot(x - G.chest.x, z - G.chest.z) < 1.4) continue;
    rock(M, R, x, G.floor + s * 0.25, z, s, s * R.range(0.5, 0.8), s * R.range(0.8, 1.2), R.range(0, 6.28));
  }
  // what stops a body: the slab overhead, and its upper face to stand on for one who comes down on it
  const cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2, hx = (S.x1 - S.x0) / 2, hz = (S.z1 - S.z0) / 2;
  zone.box(cx, cz, hx - 0.3, hz - 0.3, 0, S.under - 0.05, S.top + 0.8);
  zone.floor(cx, cz, hx - 0.4, hz - 0.4, 0, (lx, lz) => slabTop(cx + lx, cz + lz) - 0.05);
}
/* a block of the face come down: an icosahedron pushed about by noise and stretched to its three sizes, grey with moss
   on what faces up, darker toward its foot, as the basin's boulders */
function rock(M, R, x, y, z, rx, ry, rz, rot) {
  const seed = Math.floor(R() * 1000), c = Math.cos(rot), n = Math.sin(rot), grey = R.pick([0x6c665e, 0x77716a, 0x625e57, 0x706b62]), vs = [];
  for (let i = 0; i < ICO.length; i += 3) {
    const vx = ICO[i], vy = ICO[i + 1], vz = ICO[i + 2], d = 1 + fbm(vx * 1.3 + seed, vy * 1.3 + vz * 1.7, 2, seed) * 0.3;
    const ax = vx * d * rx, az = vz * d * rz;
    vs.push([x + ax * c - az * n, y + vy * d * ry, z + ax * n + az * c]);
  }
  for (let i = 0; i < vs.length; i += 3) {
    const [a, b, e] = [vs[i], vs[i + 1], vs[i + 2]], up = ((a[1] + b[1] + e[1]) / 3 - y) / ry;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = e[0] - a[0], wy = e[1] - a[1], wz = e[2] - a[2];
    const ny = uz * wx - ux * wz, nl = Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx) || 1;
    M.ink(ny / nl > 0.75 && up > 0.3 ? 0x4f5d2e : grey, SURF.plain, 0.1).tri(a, b, e, 0.72 + 0.3 * Math.min(1, up * 0.5 + 0.5));
  }
}
/* What stands here (Session 3334): nothing of the place itself, which is the places builder's to make from the map.
   One waystone and a chest beside the road where the farmland begins, and two wolves down the road from them, are
   here to show that a region's own buildings, chests and enemies are made, kept and saved (world/regions.js, `raise`;
   actors/foes.js, `table`). Stand-ins, to be taken out when the first real thing is built */
const STONE = { x: 786, z: 376.4, yaw: 0.25 };
function build(g, zone) {
  const y = heightAt(STONE.x, STONE.z) - 0.1, M = new Mesher(3334);
  M.at(STONE.x, y, STONE.z, STONE.yaw);
  M.ink(0x8d8a80, SURF.stone, 0.1).box(0, 0.12, 0, 0.42, 0.12, 0.42).box(0, 0.86, 0, 0.26, 0.62, 0.2);
  M.ink(0x9a978c, SURF.stone, 0.08).box(0, 1.53, 0, 0.3, 0.06, 0.24).box(0, 1.63, 0, 0.2, 0.05, 0.16);
  // the two stones at the pass's crest, as the vale has them (world/pass.js; Session 3337)
  Pass.stones(M, rng('pass-stones'), heightAt, zone, ORIGIN);
  sink(M);
  seep(M); cairn(M, zone); basin(M, zone); grotto(M, zone);
  const fires = []; buildMere(M, zone, boulder, rockLevel(), fires);   // the broad water's stack and camp (world/mere.js; Session 3386)
  g.add(M.mesh('deepwood:waystone'));
  zone.circle(STONE.x, STONE.z, 0.42, y - 1, y + 1.7);
  const smokes = [];
  g.add(cascade(smokes));
  return { smokes, fires, chests: [...MERE_CHESTS, { id: 'dw-road', x: STONE.x - 2.4, z: STONE.z - 0.9, yaw: 0.1, loot: [['draught', 1]], gold: 12 },
    // on the shelf behind the brook's fall, at its west end, out of the water's way (Session 3341)
    { id: 'dw-falls', x: FALL.x - 4.2, z: FALL.lip + 3.4, yaw: Math.PI, loot: [['ember', 2], ['draught', 2]], gold: 50 },
    /* in the grotto behind the fall, at its back (Session 3373). `up`: a chest is set on the highest thing over its
       place, here the slab, so it is set down from the slab's top to the floor under it. What it holds is a stand-in */
    { id: 'dw-grotto', x: GROTTO.chest.x, z: GROTTO.chest.z, yaw: GROTTO.chest.yaw, up: GROTTO.floor - slabTop(GROTTO.chest.x, GROTTO.chest.z) + 0.05, loot: [['steel_sword', 1], ['tonic', 1]], gold: 40 }] };
}
/* the brook's fall (Session 3341): it leaves the lip at a walking pace and drops free, a sheet and four strands spreading
   as they fall, past the front of the shelf and into the pool; foam where it lands, and spray. In the look of the vale's
   falls (world/cascade.js), one mesh */
function cascade(smokes) {
  const V = brookLevels(), y0 = V.top + 0.12, R = rng('dw-falls'), pos = [], uv = [], steep = [], kick = [], idx = [], G = 9.8, v0 = FALL.v0;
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
      const a = j / SEG * Math.PI * 2, r = i / RINGS, x = cx + Math.sin(a) * rx * r, z = cz + Math.cos(a) * rz * r * (Math.cos(a) > 0 ? 1 : 0.3);   /* toward the back wall, short of the ledge (Session 3373: it lay up on it, 0.55) */
      pos.push(x, Math.max(H(x, z), base), z); uv.push(j / SEG * 3, r); steep.push(36); kick.push(0);
      if (j > 0) { const p = c + 1 + (i - 1) * (SEG + 1) + j; if (i === 1) idx.push(c, p - 1, p); else { const q = p - (SEG + 1); idx.push(q - 1, p - 1, p, q - 1, p, q); } }
    }
  };
  foam(FALL.x, zLand + 1, 7, 8, FALL.pool + 0.06);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aSteep', new THREE.Float32BufferAttribute(steep, 1)); geo.setAttribute('aKick', new THREE.Float32BufferAttribute(kick, 1)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, fallsMaterial()); m.name = 'deepwood:falls'; m.renderOrder = 2; m.matrixAutoUpdate = false;
  for (const q of [[0, 1.5, 3, 2.4], [-3, 1.5, 2, 1.8], [3, 1.5, 2, 1.8], [0, 5, 1.5, 2.6]])   /* spray, pushed a metre and a half out off the ledge behind the water (Session 3373) */ smokes.push({ x: FALL.x + q[0], y: FALL.pool + 0.6, z: zLand + q[1], k: q[2], s: q[3], mist: true });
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
    /* none where the grotto and its ledge are (Session 3373): drawn into nothing, so that the rest come off the stream as before */
    const off = inRect(GROTTO.room, x, z, 1) > 0 || inRect(GROTTO.ledge, x, z, 0.6) > 0;
    boulder(off ? new Mesher() : M, R, x, y, z, s);
    if (s > 0.9 && !off) zone.circle(x, z, s * 0.85, y - 1, y + s * 0.95);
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
const FOES = [{ id: 'dw-road:0', kind: 'wolf', x: 636, z: 388 }, { id: 'dw-road:1', kind: 'wolf', x: 644, z: 383 }, ...MERE_FOES];
export const DEEPWOOD = {
  /* the pass (Session 3332): out of the east edge onto the vale's west road */
  origin: ORIGIN, ways: [{ id: 'pass', to: 'vale', edge: 'e', at: 360, half: 100 }],
  /* the plan's tiers (backlog 4.4): 2 on the road and the farmland, 3 in the close wood north of An Dearg. And the names
     of its places, as the vale's: [x, z, within, the name], the map's own and only of what is there to stand at */
  tier: (x, z) => (along(WOOD, x) - z > 0 ? 3 : 2), names: [[PLACES.droichead.x, PLACES.droichead.z, 40, 'An Dearg'], [MERE.rock.x, MERE.rock.z + 25, 80, MERE.name]],
  id: 'deepwood', name: 'The Deepwood Road', build, foes: FOES, raw, river: spline(DEARG, 4), brook: spline(BROOK, 4), roads: ROADS, fields: [], places: PLACES, forest, holes: [], high: LEVEL.high,
  // the road, a soft shoulder and a worn core, as the vale's
  paint(g, { X, Z, stroke, disc }) {
    stroke(ROADS.main, 6.5, '#700000', 2.2); stroke(ROADS.main, 3.4, '#900000', 0.8);
    // An Dearg's bed and its gravel margin (green: no grass, tree or strewn rock, and the ground drawn as stones and earth)
    const V = levels(), bed = DEEPWOOD.river.slice(V.i0, V.i1 + 1);
    g.lineCap = 'butt';   // square at the spring and the sink: a round end lay up the rock over each as a pale disc
    stroke(bed, DEARG_W.wide * 2.6 + 8, '#003800', 3); stroke(bed, DEARG_W.wide * 2.2, '#007000', 1.5);
    g.lineCap = 'round';
    /* the broad water (Session 3386): its bed and its margin as the shore lies, wander and all, each a shape filled */
    for (const [out, col, blur] of [[5, '#003800', 3], [-1.5, '#007000', 1.5]]) {
      const P = DEEPWOOD.river, L = [], Rt = [];
      for (let i = 1; i < P.length - 1; i++) {
        const p = P[i], m = mereAt(p.x); if (m <= 0.02) continue;
        const tx = P[i + 1].x - P[i - 1].x, tz = P[i + 1].z - P[i - 1].z, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
        for (const [sd, to] of [[1, L], [-1, Rt]]) { let e = MERE.half; for (let k = 0; k < 3; k++) e = deargHalf(p.x + nx * sd * e, p.z + nz * sd * e, m); to.push([p.x + nx * sd * (e + out), p.z + nz * sd * (e + out)]); }
      }
      g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); [...L, ...Rt.reverse()].forEach((q, i) => (i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1])))); g.closePath(); g.fill();
    }
    disc(MERE.rock.x, MERE.rock.z, MERE.rock.r + 3, '#003800', 2); disc(MERE.camp.x, MERE.camp.z, 5, '#003800', 4);
    // the brook's (Session 3341): its bed and gravel the length of it, and the floor of its bowl and gorge
    const B = brookLevels(), up = BLINE.filter((p) => p.d - B.sLip < 0), down = BLINE.filter((p) => p.d - B.sLip > FALL.shelfD);
    for (const line of [up, down]) { stroke(line, BROOK_W.wide * 2 + 5, '#003800', 2); stroke(line, BROOK_W.wide * 2, '#007000', 1); }
    stroke(down.filter((p) => p.d - B.sLip < FALL.gorgeEnd + 20), FALL.gorge * 2, '#003800', 2);
    disc(FALL.x, FALL.lip + FALL.bowlC, FALL.bowlR, '#003800', 2);
    disc(BLINE[0].x, BLINE[0].z, SPRING.r + 1.2, '#003800', 2);   // the spring's hollow (Session 3351)
    /* the grotto's floor and its ledge behind the fall (Session 3373): gravel, no grass */
    { const L = GROTTO.ledge, Rm = GROTTO.room;
      stroke([{ x: L.x0 - 1, z: (L.z0 + L.z1) / 2 }, { x: L.x1 + 1, z: (L.z0 + L.z1) / 2 }], L.z1 - L.z0 + 3, '#003800', 1.5);
      stroke([{ x: (Rm.x0 + Rm.x1) / 2, z: Rm.z0 - 1 }, { x: (Rm.x0 + Rm.x1) / 2, z: Rm.z1 + 1 }], Rm.x1 - Rm.x0 + 3, '#003800', 1.5); }
  },
  /* An Dearg's water, a ribbon along it at its level (render/water.js), on past the spring and the sink into their rock */
  rivers() {
    const V = levels(), P = DEEPWOOD.river, line = [];
    for (let i = Math.max(0, V.i0 - 6); i <= Math.min(P.length - 1, V.i1 + 6); i++) { const m = mereAt(P[i].x); line.push({ x: P[i].x, z: P[i].z, y: V.L[i], half: m > 0 ? lerp(DEARG_W.wide * 1.7 + 14, MERE.half * (1 + MERE.wander) + 10, m) : undefined }); }
    const B = brookLevels(), up = [], down = [];
    { const a = BLINE[0], b = BLINE[3], l = Math.hypot(b.x - a.x, b.z - a.z), k = SPRING.r + 3;   // from inside the spring's back wall (Session 3351)
      up.push({ x: a.x - (b.x - a.x) / l * k, z: a.z - (b.z - a.z) / l * k, y: B.L[0], half: SPRING.r + 2 }); }
    BLINE.forEach((p, i) => { const S = p.d - B.sLip; if (S <= -2.5) up.push({ x: p.x, z: p.z, y: B.L[i], half: i < 3 ? SPRING.r + 2 : undefined }); else if (S >= 3) down.push({ x: p.x, z: p.z, y: B.L[i], half: bowlHalf(S).half + 5 }); });
    return [{ line, half: DEARG_W.wide * 1.7 + 14, speed: 1.1, shallow: 0x8a5a26, deep: 0x1c0f06 },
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
    return w;
  },
  // the scarp's face is wooded, steep as it is
  flora: { scree: (x, z) => Pass.scree(x + ORIGIN[0], z + ORIGIN[1]), town: (x, z) => Math.hypot(x - PLACES.hearthwick.x, z - PLACES.hearthwick.z), steep: 1.05 },
};
