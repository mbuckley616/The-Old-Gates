// Ironhaven: the third region, north of the Deepwood: its land (backlog 5.1, piece 0 of docs/regions/ironhaven.md; Session 3530).
/* The drawing he said yes to (Session 3527; his A on each of its five questions, 24 Dec 2026) as a landform and nothing
   more: the High Heath in the south, the Brow that hides the city until the road tops it, the Tidewater in its bowl,
   the city's ground climbing from the north shore to the crag, the Ferrous Mountains a wall to the north and west,
   the land falling away east, and the roads painted on it. The city is built by its pieces (`PARTS`, below). Every one
   stands on this land, so what it needs to know is written down once, in `PLAN` at the foot of the numbers,
   and no later piece measures the paper again.
   Points are the paper's own (docs/regions/ironhaven.html), [x, z], north -z, the square the vale's size.
   Names. The canon's: Ironhaven, La Porte Grise, La Route Royale, the Ferrous Mountains, the Ferrous Reach. Drafts,
   every one, as on the paper: the Tidewater, the Brow, the High Heath, the King's Way, the King's Square, the four
   gates, the five districts.
   Every number is a first guess but those of `PLAN`, which the pieces after this one are built to. */
import { G } from '../game/ctx.js';
import { lerp, smooth, gauss, fbm, ridged, spline, pathNear } from '../core/util.js';
import { heightAt, slopeAt, HALF } from './land.js';
import { DEEPWOOD } from './deepwood.js';
import { mapMark, mapOf } from './mapmarks.js';
import { Mesher } from './kit.js';
import { footingSteps } from './ironhaven-footing.js';
import { hillY, hillGreen, hillEdge } from './ironhaven-greatgate-hill.js';   /* the crag water's great gate is cut in (Session 3788) */

/* ---------------- where it lies ----------------
   Measured, as the paper asked ("to be measured when the land is made"). The Deepwood's road leaves its north edge at
   its own (680, -1024). The two squares share the usual 40 m, so Ironhaven's south edge is the Deepwood's z = -984, and
   its origin is set so that the road's last point is the paper's x = -300: the origin is (-1028, -2338), 20 m west of
   the paper's guess. A place of the Deepwood's, [x, z], is [x - DX, z - DZ] here. The Deepwood's square covers only
   this one's x < 44 along the south edge: east of that, south of this region, are the mountains north of the vale */
const ORIGIN = [-1028, -2338], DX = ORIGIN[0] - DEEPWOOD.origin[0], DZ = ORIGIN[1] - DEEPWOOD.origin[1];
/* in the shared strip (z over HALF - JOIN.same) the land is the Deepwood's own, the same function asked at the same
   place; over `band` north of it the Deepwood's upland comes down into the heath; east of x = -150 the strip is this
   region's own ground again: nobody crosses there, and from about there east the Deepwood's own land is the vale's
   western hills coming down into it, which would stand here as one thin ridge seen end on */
const JOIN = { same: 40, band: 220, east: [-140, -220] };
const joinAt = (x, z) => smooth(HALF - JOIN.same - JOIN.band, HALF - JOIN.same, z) * smooth(JOIN.east[0], JOIN.east[1], x);

/* ---------------- the numbers, the paper's ---------------- */
/* the heights: the lake at its middle water, the Lake Gate's threshold, the King's Square, the Close behind it, the
   crag's top, the heath, and the beacon's top over the keep (for sight lines) */
export const H = { lake: 215, gate: 219, square: 243, close: 249, crag: 296, heath: 236, beacon: 340, wall: 14, tower: 22 };
const WALL = [[-190, -92], [0, -80], [190, -92], [240, -180], [248, -300], [225, -410], [150, -490], [60, -528], [-60, -528], [-150, -494], [-205, -430], [-240, -300], [-232, -180]];
const LAKE = [[-600, 170], [-480, 60], [-300, 0], [-140, -40], [0, -60], [180, -60], [300, -40], [420, -12], [560, 0], [690, 40], [760, 130], [700, 230], [540, 290], [340, 320], [160, 332], [-20, 318], [-200, 304], [-380, 290], [-540, 258]];
const CRAG = { x: 0, z: -455, rx: 78, rz: 52, flat: 0.8 };
const BROW = { x: -236, z: 548, rise: 30, wide: 78, notch: 0.2 };
/* the feet of the mountains: the north range's, west to east, as z at x; the west range's, north to south, as x at z */
const NFOOT = [[-1024, -420], [-760, -480], [-560, -600], [-320, -640], [-150, -625], [130, -625], [260, -610], [480, -640], [760, -560], [1024, -520]];
const WFOOT = [[-480, -760], [-200, -740], [100, -800], [380, -760], [700, -840], [1024, -800]];
/* the edge of the last of the Deepwood's trees, in the south-west: z at x */
const WOODS = [[-1024, 640], [-840, 700], [-620, 620], [-420, 720], [-120, 800], [60, 900], [160, 1024], [400, 1300]];
const FIELDS = [[[-200, 380], [-80, 392], [-90, 470], [-210, 455]], [[60, 380], [200, 384], [196, 470], [56, 460]], [[240, 400], [380, 392], [384, 470], [244, 480]], [[-520, 420], [-400, 430], [-410, 520], [-530, 505]], [[420, -420], [540, -400], [530, -330], [410, -350]], [[580, -380], [700, -350], [690, -280], [570, -310]]];
/* the streets inside the wall, as lanes of earth for now, so the plan can be read off the ground */
const STREETS = [[[-150, -494], [-120, -420], [-60, -390], [-45, -372]], [[-185, -200], [-90, -190], [-8, -190]], [[8, -190], [100, -200], [200, -210]], [[-150, -300], [-160, -200], [-140, -110]], [[150, -300], [160, -200], [140, -110]], [[45, -372], [90, -400], [120, -436], [70, -470]], [[-190, -400], [-120, -420]]];
/* the north royal road's defile through the wall, and the side valley to where the mine will be: [x, z, floor] */
const NORTH = [[-150, -494, 249], [-200, -640, 262], [-262, -800, 279], [-240, -1024, 300], [-230, -1400, 330]];
const MINE = [[-262, -800, 279], [-380, -770, 286], [-470, -722, 292]];
const along = (line, x) => {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const a = line[i - 1], b = line[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return line[line.length - 1][1];
};

/* ---------------- the tide ----------------
   The Tidewater rises and falls as the canon's sea does, far from any sea: six hours coming in, six going out, high
   water at midnight and noon and low at six and six. Read off the game's hour (`G.sky.hour`), never a timer of its
   own, so everyone who asks gets the same answer and a load or a rest at another hour only finds the water at that
   hour's level. `half` either side of the middle water, 2.4 m in all: on the shore's slope (`SHORE.beach`, 8 cm a
   metre) the water's edge walks 30 m. A body asks the water's level every frame and is borne up to it (actors/actor.js),
   so one who was standing on the bed at low water and comes back at high water is swimming, and nothing more */
export const TIDE = { mean: H.lake, half: 1.2, period: 12, high: 0 };
export const tideAt = (hour) => TIDE.mean + TIDE.half * Math.cos(((hour - TIDE.high) / TIDE.period) * Math.PI * 2);
const tideNow = () => tideAt(G.sky && isFinite(G.sky.hour) ? G.sky.hour : 9);

/* ---------------- the lake ----------------
   How far a place is from the shore at middle water, under 0 in the lake: the paper's outline rounded (a closed
   curve through its points), kept on a grid of its own of 4 m, since this land is asked for its height while another
   region is the one loaded (the Deepwood's backdrop) */
function closed(P, n) {
  const out = [], L = P.length, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < L; i++) { const p0 = P[(i + L - 1) % L], p1 = P[i], p2 = P[(i + 1) % L], p3 = P[(i + 2) % L]; for (let k = 0; k < n; k++) out.push([cr(p0[0], p1[0], p2[0], p3[0], k / n), cr(p0[1], p1[1], p2[1], p3[1], k / n)]); }
  return out;
}
/* the shore wanders up to 34 m either way of the paper's oval, in bays and points a few hundred metres across; not
   where the causeway crosses it (within 110 m of x = 0) */
const SHORELINE = closed(LAKE, 10).map(([x, z], i, P) => {
  const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1;
  const n = (fbm(x * 0.0065, z * 0.0065, 3, 349) * 34 + fbm(x * 0.021, z * 0.021, 2, 351) * 6) * smooth(30, 110, Math.abs(x));
  return [x + (tz / tl) * n, z - (tx / tl) * n];
});
const inPoly = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
/* (the side that was nearest last time is asked first, and one whose own box is farther off than the best so far is passed over: the same
   answer, and the lake's field in a fifth of the time; Session 3745) */
const SIDES = new Map(), sidesOf = (pts) => { let S = SIDES.get(pts); if (!S) { S = { last: 0, box: pts.map((a, i) => { const q = pts[(i + 1) % pts.length]; return [Math.min(a[0], q[0]), Math.max(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[1], q[1])]; }) }; SIDES.set(pts, S); } return S; };
const ringDist = (x, z, pts) => { const S = sidesOf(pts), n = pts.length, from = S.last; let b = 1e18; for (let k = 0; k < n; k++) { const i = (from + k) % n, B = S.box[i], ox = B[0] - x > 0 ? B[0] - x : x - B[1] > 0 ? x - B[1] : 0, oz = B[2] - z > 0 ? B[2] - z : z - B[3] > 0 ? z - B[3] : 0; if (ox * ox + oz * oz > b * 1.000001 + 1e-9) continue; const a = pts[i], q = pts[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), ex = x - a[0] - t * dx, ez = z - a[1] - t * dz; const e2 = ex * ex + ez * ez; if (e2 < b) { b = e2; S.last = i; } } return Math.sqrt(b); };
const signed = (x, z, pts) => (inPoly(x, z, pts) ? -1 : 1) * ringDist(x, z, pts);
const LF = { x0: -880, z0: -340, cell: 4, nx: 0, nz: 0, d: null, whole: false, far: 280 };
/* (A place of it nobody has asked for yet is NaN. A neighbour asks for a few thousand, for its backdrop or for the strip the two
   share, and each corner is worked out as it is asked: the whole was a quarter of a second of the Deepwood's start and of the
   Coast's; Session 3759) */
const lakeGrid = () => { LF.nx = Math.round((1040 - LF.x0) / LF.cell) + 1; LF.nz = Math.round((620 - LF.z0) / LF.cell) + 1; return (LF.d = new Float32Array(LF.nx * LF.nz).fill(NaN)); };
const corner = (D, k) => { const j = Math.floor(k / LF.nx); return (D[k] = signed(LF.x0 + (k - j * LF.nx) * LF.cell, LF.z0 + j * LF.cell, SHORELINE)); };
/* (the whole, a row at a time, for the region's `begin`; Session 3587. Which side of the shore a point is on: where the shore
   crosses a row is worked out once for the row) */
function* lakeRows() {
  if (LF.whole) return; const D = LF.d || lakeGrid(), P = SHORELINE, n = P.length, at = [];
  for (let j = 0; j < LF.nz; j++) {
    const z = LF.z0 + j * LF.cell; at.length = 0;
    for (let i = 0, k = n - 1; i < n; k = i++) { const xi = P[i][0], zi = P[i][1], xj = P[k][0], zj = P[k][1]; if ((zi > z) !== (zj > z)) at.push((xj - xi) * (z - zi) / (zj - zi) + xi); }
    for (let i = 0, o = j * LF.nx; i < LF.nx; i++, o++) { const x = LF.x0 + i * LF.cell; let c = false; for (let q = 0; q < at.length; q++) if (x < at[q]) c = !c; D[o] = (c ? -1 : 1) * ringDist(x, z, P); }
    yield;
  }
  LF.whole = true;
}
export function lakeD(x, z) {
  if (x < LF.x0 || z < LF.z0 || x > 1036 || z > 616) return LF.far;
  const D = LF.d || lakeGrid(), fx = (x - LF.x0) / LF.cell, fz = (z - LF.z0) / LF.cell;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * LF.nx + i;
  let a = D[k], b = D[k + 1], c = D[k + LF.nx], d = D[k + LF.nx + 1];
  if (!(a + b + c + d === a + b + c + d)) { if (a !== a) { corner(D, k); a = D[k]; } if (b !== b) { corner(D, k + 1); b = D[k + 1]; } if (c !== c) { corner(D, k + LF.nx); c = D[k + LF.nx]; } if (d !== d) { corner(D, k + LF.nx + 1); d = D[k + LF.nx + 1]; } }
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
/* the shore's own shape: a beach of 8 cm a metre for 25 m either side of middle water (so the tide's 2.4 m walks its
   edge 30 m and the highest water stands 15 m up it), then meadow rising gently behind and the bed going down to
   `deep` under middle water in front; within `full` of the water the land is this shape whatever it was, and it is
   the country's own again by `reach` */
const SHORE = { beach: 0.08, band: 25, back: 0.035, deep: 9.5, bed: [-25, -120], full: 110, reach: 260 };
const shoreY = (d) => (d >= 0 ? H.lake + Math.min(d, SHORE.band) * SHORE.beach + Math.max(0, d - SHORE.band) * SHORE.back
  : H.lake + Math.max(d, -SHORE.band) * SHORE.beach - (SHORE.deep - SHORE.band * SHORE.beach) * smooth(SHORE.bed[0], SHORE.bed[1], d));

/* ---------------- the city's ground ----------------
   One rule, and it is `cityY`: south of the Lake Gate's line it is level at the gate's threshold; from there it
   climbs evenly north, 24 m in the King's Way's 220 (11 cm a metre, a walk); from the cross street at z = -300 to the
   square's north side it is level; behind that it rises 6 m to the Close. It is the same the whole width of the
   city, so every district is an even slope south to north and level east to west. On it stands the crag: level on
   top inside `CRAG.flat` of its oval, and a rock face down to the city's ground at the oval's edge */
const wallD = (x, z) => (x < -420 || x > 430 || z < -720 || z > 100 ? 200 : signed(x, z, WALL));
export const streetY = (z) => (z >= -80 ? H.gate : z >= -300 ? H.gate + (H.square - H.gate) * (-80 - z) / 220 : z >= -380 ? H.square : H.square + (H.close - H.square) * smooth(-380, -500, z));
const cragAt = (x, z) => Math.hypot((x - CRAG.x) / CRAG.rx, (z - CRAG.z) / CRAG.rz);
export function cityY(x, z) {
  const base = streetY(z), c = cragAt(x, z), F = CRAG.flat; if (c >= 1.3) return base;
  if (c <= F) return H.crag;   /* the top is level to the bit */
  /* the face: all but sheer at its foot and square at its lip, ribbed into buttresses, with a skirt of fallen rock */
  const rib = (ridged(x * 0.05, z * 0.05, 2, 353) - 0.5) * 0.1 + fbm(x * 0.11, z * 0.11, 2, 354) * 0.03 + fbm(x * 0.021, z * 0.021, 2, 356) * 0.09, cc = c + rib * smooth(F, F + 0.05, c);
  const t = Math.max(0, Math.min(1, (1 - cc) / (1 - F))), face = Math.pow(t, 0.6), skirt = 5 * smooth(1.26, 1, cc) * (1 - face);
  return lerp(base + skirt, H.crag, face);
}

/* ---------------- the mountains ----------------
   metres into the mountains from their foot, under 0 short of it: the north range and the west, whichever is more.
   The west range dies away to the south, where the Deepwood's wooded upland comes up to the heath instead */
function mount(x, z) {
  const dn = along(NFOOT, x) - z + fbm(x * 0.006, z * 0.003, 2, 317) * 16;
  const dw = along(WFOOT, z) - x + fbm(z * 0.006, x * 0.003, 2, 319) * 16 - smooth(520, 880, z) * 460;
  return Math.max(dn, dw);
}
/* the most `mount` could be, whatever its noise says */
const mountMost = (x, z) => Math.max(along(NFOOT, x) - z + 16, along(WFOOT, z) - x + 16 - smooth(520, 880, z) * 460) + 1e-6;
/* a cut through them along a line of [x, z, floor]: a floor `half` either side of it and walls too steep to walk */
function defile(h, x, z, line, half, bowl) {
  let best = 1e9, y = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), e = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    if (e < best) { best = e; y = lerp(a[2], b[2], t); }
  }
  if (bowl) { const l = line[line.length - 1], e = Math.hypot(x - l[0], z - l[1]) - bowl; if (e < best - half) { best = Math.max(0, e) + half; y = l[2]; } }
  if (best > 140) return h;
  const side = Math.max(0, best - half), cut = y + side * 1.7 * (1 + fbm(x * 0.03, z * 0.03, 2, 355) * 0.22) + fbm(x * 0.09, z * 0.09, 2, 357) * 0.5 * smooth(0, 6, side);
  return 0.5 * (h + cut - Math.sqrt((h - cut) * (h - cut) + 6));   /* the lower of the two, softened */
}
/* the wall: the ground rises to its foot, then a ribbed face about 150 m tall, more than the 90 m that holds the great
   jump (backlog 2.8) and higher than the beacon's top, so no glide from the keep lands on it; behind it the range */
const FACE = { foot: 26, wide: 60, tall: 150 };

function own(x, z) {
  // the High Heath: open upland, rolling a little
  let h = H.heath + fbm(x * 0.0022, z * 0.0022, 4, 311) * 7 + fbm(x * 0.008, z * 0.008, 3, 313) * 3 + fbm(x * 0.035, z * 0.035, 2, 315) * 0.6;
  // the Brow: a ridge across the heath, with the road's notch in it; it dies out east, toward the grey fields
  h += BROW.rise * gauss(z - BROW.z - 0.00022 * (x - BROW.x) * (x - BROW.x), BROW.wide) * (1 - smooth(150, 520, x)) * (1 - BROW.notch * gauss(x - BROW.x, 42));
  // the land falls away east, where La Route Royale goes, and goes on falling beyond the square
  h -= 55 * smooth(560, 1100, x) + 60 * smooth(1024, 2600, x);
  /* south-east, the mountains that stand north and west of the vale, seen from behind: the Old Gate is in their far
     side. They begin at this region's south edge east of the road (the Deepwood's own land there is already the
     vale's hills, world/deepwood.js), so the heath's last 160 m rise to their foot */
  if (z > 860 && x > -60) h += smooth(-60, 240, x) * smooth(860, 1040, z) * 34 + smooth(-40, 70, x) * smooth(1010, 1500, z) * (70 + ridged(x * 0.003 + 7, z * 0.003, 5, 331) * 380);
  // the Ferrous Mountains
  const m = mountMost(x, z) <= -70 ? -999 : mount(x, z);   /* (its noise is asked only where they could begin; Session 3759) */
  if (m > -70) {
    h += 22 * smooth(-70, FACE.foot, m);
    if (m + 15 > FACE.foot) {
    const rib = fbm(x * 0.03, z * 0.03, 2, 321) * 9 + (ridged(x * 0.021, z * 0.021, 2, 323) - 0.5) * 12;
    const face = smooth(FACE.foot, FACE.foot + FACE.wide, m + rib), tall = FACE.tall + fbm(x * 0.009, z * 0.009, 2, 325) * 22;
    h += face * tall + face * (1 - face) * 4 * fbm(x * 0.07, z * 0.07, 3, 327) * 7;
    }
    if (m > 45) h += smooth(45, 420, m) * (40 + ridged(x * 0.0031 + 3, z * 0.0031, 5, 329) * 300) + smooth(300, 900, m) * ridged(x * 0.0019, z * 0.0019 + 5, 4, 330) * 150 + smooth(900, 2600, m) * 240;
    if (x > -620 && x < 20 && z < -470) { h = defile(h, x, z, NORTH, 9); if (z > -900) h = defile(h, x, z, MINE, 6, 26); }
  }
  // the Tidewater's bowl
  const ld = lakeD(x, z);
  if (ld < SHORE.reach) h = lerp(h, shoreY(ld), 1 - smooth(SHORE.full, SHORE.reach, ld));
  if (ld < 0) h = hillY(x, z, h);
  // the causeway's two abutments: the land brought up to its deck's height at each shore
  if (Math.abs(x) < 16 && z > 290 && z < 400) h = lerp(h, Math.max(h, PLAN.causeway.y), smooth(15, 7, Math.abs(x)) * smooth(392, 340, z) * smooth(296, 312, z));
  // the city's ground, out to ten metres beyond the wall's line and the country's own by eighty; at the lake it ends in a bank, the quay's edge
  const wd = wallD(x, z);
  if (wd < 80) { const k = (1 - smooth(10, 80, wd)) * smooth(-4, 2, ld); if (k > 0) h = lerp(h, cityY(x, z), k); }
  return h;
}
function raw(x, z) {
  const j = joinAt(x, z);
  if (j >= 1) return DEEPWOOD.raw(x + DX, z + DZ, true);
  const h = own(x, z);
  return j > 0 ? lerp(h, DEEPWOOD.raw(x + DX, z + DZ, true), j) : h;
}

/* ---------------- the roads, painted ----------------
   The road from La Porte Grise is the Deepwood's own road carried on: its last points, in the strip, are the
   Deepwood's, and from its end at (-300, 984) it goes north over the Brow and down to the south shore at the
   causeway's foot. The causeway's line is not a road on the land: it is over water */
const fromWood = DEEPWOOD.roads.main.filter((p) => p.z < -972).map((p) => [p.x - DX, p.z - DZ]).filter((p, i, a) => i % 4 === 0 || i === a.length - 1);
const ROAD = [...fromWood.slice(0, -1), [-300, 984], [-280, 900], [-266, 800], [-262, 700], [-248, 620], [BROW.x, BROW.z], [-222, 490], [-196, 440], [-120, 368], [-40, 338], [0, 330]];
const ROADS = {
  main: spline(ROAD, 3),
  royale: spline([[248, -300], [380, -290], [520, -240], [700, -210], [860, -170], [1024, -150]], 3),            // La Route Royale, east; shut at the edge
  old: spline([[BROW.x, BROW.z], [-330, 470], [-520, 370], [-680, 180], [-600, -60], [-400, -240], [-240, -300]], 3),   // the old road round the lake's west end to the West Gate
  north: spline(NORTH.slice(0, 4).map((p) => [p[0], p[1]]), 3),                                                    // the north royal road, shut at the edge
  mine: spline(MINE.map((p) => [p[0], p[1]]), 3),
  way: spline([[0, -80], [0, -300]], 4),                                                                           // the King's Way's line
  cross: spline([[-240, -300], [248, -300]], 4),                                                                   // the street between the West Gate and the Royal Gate
};
const roadFrom = pathNear(spline(ROAD, 14)), NEAR = [0, 0];

/* ---------------- what the pieces after this one build to ----------------
   Region coordinates, metres; y is the ground's height there. Measured on the land as made, not on the paper.
   `cityY(x, z)` is the ground anywhere inside the wall and `streetY(z)` the same without the crag */
export const PLAN = {
  origin: ORIGIN,
  tide: TIDE,                                                    // the lake's level: `tideAt(hour)`, 213.8 to 216.2
  heath: H.heath, brow: { x: BROW.x, z: BROW.z, y: 258.1 },      // where the road tops the ridge: the first sight
  /* the causeway: 12 m wide, x = 0, from the south shore to the north; its top is `y` (2.4 m over the highest water).
     The land is brought up to that height at each end; between them is open water over a bed 8 to 9.5 m down */
  causeway: { x: 0, south: 322, north: -64, wide: 12, y: 218.6, foot: [0, 330] },
  lakeGate: { x: 0, z: -80, y: 219 }, westGate: { x: -240, z: -300, y: 243 }, royalGate: { x: 248, z: -300, y: 243 }, mineGate: { x: -150, z: -494, y: 248.9 },
  /* the King's Way: 16 m wide, straight, an even climb of 24 m in 220 */
  kingsWay: { x: 0, wide: 16, south: [0, -80, 219], north: [0, -300, 243] },
  /* the King's Square: 90 m by 80 m, level */
  square: { x0: -45, x1: 45, z0: -380, z1: -300, centre: [0, -340], y: 243 },
  statue: { x: 0, z: -362, y: 243 },                             // faces south, +z
  /* the crag: an oval rock, level on top inside `flat` of its half sizes (62 m by 41 m; the paper drew 56 by 37), 53 m over the square, its face all but sheer */
  crag: { x: CRAG.x, z: CRAG.z, rx: CRAG.rx, rz: CRAG.rz, flat: CRAG.flat, top: H.crag, keep: [0, -458], beacon: [16, -474], beaconTop: H.beacon },
  /* the wall's corners, in order, each with the ground's height there; 14 m tall, towers 22 m */
  wall: WALL.map(([x, z]) => [x, z, +streetY(z).toFixed(2)]), wallTall: H.wall, towerTall: H.tower,
  /* the districts: each a box [x0, x1, z0, z1] and the ground's height at its south and its north side */
  districts: {
    lowTown: { box: [-185, 185, -190, -92], y: [219, 231] },
    hammers: { box: [-235, -45, -410, -200], y: [232.1, 244.5] },
    garrison: { box: [45, 240, -500, -200], y: [232.1, 249] },
    close: { box: [-205, -60, -520, -410], y: [244.5, 249] },
  },
  quay: { y: 218.7, z: [-78, -62] },                             // the strip between the south wall and the water, at x = 0
  /* the tall things of the paper, for whoever builds them: [x, z, height, radius] */
  tall: { bell: [-66, -362, 34, 4.5], stack: [-165, -262, 44, 3.4], mage: [-104, -482, 46, 4], beacon: [16, -474, 44, 5.5], spire: [-146, -452, 30, 2.6] },
  northRoad: NORTH, mine: { x: -470, z: -722, y: 292, r: 26 },
};

/* ---------------- the city ----------------
   The paper's grey blocks stood here for the wall, the Keep and the tall things until each was built, and a plain bank for
   the causeway: all are built, and the blocks and the bank are gone (Session 3555) */
/* The city's pieces (docs/regions/ironhaven.md, "in what order"). Each is a module of its own, `world/ironhaven-<piece>.js`,
   that hands over one row: `{ id, order, build(g, zone), jumps(kit), paint(bare, stroke, crops) }`. `world/ironhaven-parts.js` lists the
   modules and registers their rows here, so this file imports none of them and a piece may read `PLAN` as it loads.
   `paint(bare, stroke)` is the ground it paves, painted with the land's own (`bare([{ pts, wide } or { box: [x0, x1, z0, z1] }, ...])`):
   sharp-edged fills, which cost nothing where the kit's `bareStreets` is a pass over the whole mask a stroke; `crops([[x, z], ...])` is a field.
   And since round seven (Session 3580) a row may also hand over what lives there: `foes` (rows, as any region's `foes`),
   `packs` (as `PACKS`, world/layout.js) and `life` (a function that answers the region's table for render/life.js; one row has it) */
export const PARTS = [];
export const part = (p) => { if (!PARTS.includes(p)) PARTS.push(p); return p; };
/* a piece in steps; and whatever its doors have asked of the lamps meanwhile (`ironhaven-lamps.js`), done before its next step, as the city stood when it was asked */
function* lampsDue(made) { const L = made.lamps; while (L && L.due.length) yield* L.due.shift()(); }
function* follow(w, made) { for (;;) { const r = w.next(); yield* lampsDue(made); if (r.done) return r.value; yield r.value; } }
function* build(g, zone) {
  const made = {};
  for (const p of PARTS.slice().sort((a, b) => a.order - b.order)) if (p.build) { yield p.id; const w = p.build(g, zone); made[p.id] = (w && typeof w.next === 'function' ? yield* follow(w, made) : w) || null; }   /* the city's pieces, in the paper's order; one that is long is in steps (Session 3886) */
  yield; yield* footingSteps(g, zone);   /* and their paving is what one stands on (Session 3668) */
  /* what the game takes from a region's build (game/play.js, `take`): the pieces' chests, spots and herbs, all in one */
  made.after = function* () { yield* lampsDue(made); yield* made.folk.raise(); };   /* what is made once the city stands (world/regions.js, `ahead`): its lamps' light, and its people */
  for (const key of ['chests', 'spots', 'herbs']) made[key] = Object.values(made).flatMap((m) => (m && Array.isArray(m[key]) ? m[key] : []));
  return made;
}

/* ---------------- what grows ----------------
   Heath: few trees. The last of the Deepwood's in the south-west, thick against the strip the two regions share
   (the Deepwood's close wood is on the other side of it) and cleared about La Porte Grise and the road; a few small
   copses on the heath; none on the mountains, at the water, on the fields or within 60 m of the city's wall */
function forest(x, z) {
  const h = heightAt(x, z); if (h - H.lake > 235) return 0; if (lakeD(x, z) < 0) return 0.85 * hillGreen(x, z);
  let f = smooth(-30, 70, z - along(WOODS, x) + fbm(x * 0.006, z * 0.006, 2, 341) * 50);
  f = Math.max(f, smooth(0.68, 0.86, fbm(x * 0.0045, z * 0.0045, 3, 343) * 0.5 + 0.5) * 0.5 * smooth(-200, -80, z - along(WOODS, x)));
  if (f <= 0) return 0;
  f *= 1 - smooth(-50, 10, mount(x, z));
  f *= smooth(18, 70, lakeD(x, z)) * smooth(60, 150, wallD(x, z));
  f *= 1 - smooth(100, 64, Math.hypot(x + 360, z - 1038));                                   // La Porte Grise's clearing
  if (f > 0) f *= smooth(7, 16, roadFrom(x, z, NEAR)[0]);
  if (f > 0) for (const P of FIELDS) if (signed(x, z, P) < 10) return 0;
  return Math.min(1, Math.max(0, f));
}

export const IRONHAVEN = {
  /* the way to the Deepwood is there and shut (his word, 24 Dec 2026: the road to Ironhaven is earned later): the two
     regions name each other, so each draws the other's land beyond its edge, and nobody is taken through
     (world/regions.js, `shut`): the wind at the edge blows there as anywhere. The north road is no way at all: nothing
     lies beyond it yet */
  origin: ORIGIN, ways: [{ id: 'grise', to: 'deepwood', edge: 's', at: -320, half: 100, get shut() { return !(G.act && G.act.road()); } }, { id: 'royale', to: 'coast', edge: 'e', at: -150, half: 100, shut: true } /* La Route Royale, to the Gilded Coast (world/coast.js; Session 3697): shut on both sides */],
  id: 'ironhaven', paved: true /* no grass where its paving lies (world/laid.js) */, name: 'The Ferrous Reach' /* the canon's name for the country; Ironhaven is its city */, build, get foes() { return PARTS.flatMap((p) => p.foes || []); },
  /* what a piece can have made before the city is built: generators, a millisecond to a step (world/regions.js, `landAhead`; Session 3587) */
  begin: lakeRows,   /* what its `raw` works out the first time it is asked (world/land.js, `fields`) */
  get early() { return PARTS.flatMap((p) => p.early || []); }, get packs() { return PARTS.flatMap((p) => p.packs || []); }, life: () => { const p = PARTS.find((q) => q.life); return p ? p.life() : null; }, raw, unlaid: true, river: null, roads: ROADS, fields: [], places: { arrive: { x: -280, z: 900 } /* where one with no place of their own stands (game/play.js) */, brow: { x: BROW.x, z: BROW.z }, square: { x: 0, z: -340 }, lake: { x: 80, z: 140 } },
  forest, holes: [], high: H.lake,   /* the lake is this country's floor: grass to about 355 m, bare flank above, snow on the far peaks */
  lawn: { x: 0, z: -304, hx: 262, hz: 232 },   /* where its grass is a town's and has no heather in it: inside the wall */
  rust: 1, heath: 1,   /* its rock is red-brown, iron in it, and its grass is broken by heather (render/shared.js, `landTextures`) */
  /* the haze that stands behind the city, at the foot of the red cliffs (render/shared.js, `standingAir`; Session 3555):
     from the line `z`, just outside the north wall, `thick` a metre, a third of it every `tall` metres over `y`; and
     by night the light of the city on it, about `glow.x`. It is what lets the roofs and the Keep be seen from the Brow */
  air: { z: -548, y: 246, tall: 100, thick: 0.0085, glow: { x: 0, wide: 330, night: 0.4 } },
  tier: () => 3,
  /* [x, z, within, the name]: the canon's Ironhaven; the Tidewater and the Brow are drafts */
  names: [[0, -300, 290, 'Ironhaven'], [80, 140, 210, 'The Tidewater'], [BROW.x, BROW.z, 80, 'The Brow']],
  *paint(g, { X, Z, stroke, disc, cut }) {
    /* a blurred shape, in a window cut to fit it: a blur over the whole mask is 65 ms whatever is drawn, and there were eleven (Session 3555) */
    const fill = (P, col, blur) => { const xs = P.map((p) => X(p[0])), zs = P.map((p) => Z(p[1])); cut(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), blur * 4 + 4, () => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill(); }); };
    const box = (x0, x1, z0, z1, col, blur) => fill([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], col, blur);
    const pts = (a) => a.map(([x, z]) => ({ x, z }));
    // the fields south of the lake and east of the city (blue: crops)
    for (const P of FIELDS) fill(P, '#0000ff', 1.2);
    yield; // the shore: mud and shingle the width of the tide's walk, no grass in it (red: bare earth)
    { const ring = pts([...SHORELINE, SHORELINE[0]]); stroke(ring, 40, '#400000', 4); yield; stroke(ring, 30, '#700000', 2.5);
      yield; // and the bed: nothing grows in the lake
      g.filter = 'none'; g.fillStyle = '#600000'; g.beginPath(); SHORELINE.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill(); }
    yield; // the roads (red): the two royal roads and the road from La Porte Grise wide, the rest tracks
    for (const k of ['main', 'royale']) { stroke(ROADS[k], 6.5, '#700000', 2.2); stroke(ROADS[k], 3.4, '#900000', 0.8); }
    for (const k of ['old', 'north', 'mine']) { stroke(ROADS[k], 5, '#600000', 2.2); stroke(ROADS[k], 2.4, '#800000', 0.8); }
    for (const s of STREETS) { stroke(pts(s), 5, '#500000', 2); stroke(pts(s), 2.2, '#700000', 0.8); }
    yield; // the King's Way, the cross street and the King's Square, bare and stony until they are paved (green)
    stroke(ROADS.way, 16, '#00d000', 1.5); stroke(ROADS.cross, 9, '#00b000', 1.5);
    const S = PLAN.square; box(S.x0, S.x1, S.z0, S.z1, '#00e000', 1.5);
    // the streets the King's Way's piece paves (its `LINES`; Session 3545): inside the Lake Gate, the lane behind each row and the square's two sides
    stroke(pts([[-30, -101], [30, -101]]), 7, '#00b000', 1);
    for (const e of [-1, 1]) { stroke(pts([[26 * e, -104], [26 * e, -191.5], [32.5 * e, -191.5], [32.5 * e, -296]]), 6, '#00b000', 1); { const x = Math.min(44.5 * e, 80.5 * e); box(x, x + 36, -380, -304, '#00b000', 1); } }
    yield; // the quay under the south wall, trodden, and the two ends of the causeway
    stroke(pts([[-150, -74], [0, -68], [150, -74]]), 14, '#007000', 3); disc(0, 334, 9, '#009000', 3);
    // and the whole of the quays' ground, from the wall's foot to the shore: paved by the causeway's piece, and heather grew up through the paving wherever the land lay within a hand of it (asked for by Session 3541)
    fill([[-207, -98], [-207, -12], [-176, -24], [-6, -50], [6, -50], [176, -58], [207, -55], [207, -98]], '#007000', 1.5);
    // the Crypt's ground, east of the lake (asked for by Session 3544, whose piece draws what stands on it): its court,
    // its three grey fields as bare earth (the piece draws its own grey wheat; the land's gold crop would be wrong) and the cart track to it
    disc(520, 640, 14, '#600000', 2);
    for (const [cx, cz, hx, hz, yaw] of [[476, 603, 25, 15, 0.07], [481, 684, 27, 16, -0.05], [572, 646, 16, 25, 0.1]]) {
      const c = Math.cos(yaw), n = Math.sin(yaw);
      fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * hx * c + v * hz * n, cz - u * hx * n + v * hz * c]), '#600000', 1.2);
    }
    { const t = pts([[-262, 700], [-60, 690], [180, 660], [380, 650], [506, 641]]); stroke(t, 5, '#600000', 2.2); stroke(t, 2.4, '#800000', 0.8); }
    yield; // the mine's bowl, bare
    disc(PLAN.mine.x, PLAN.mine.z, PLAN.mine.r, '#005000', 5);
    // and what each piece of the city lays its paving on, from the piece itself (`paint` in its row): stony ground, no grass
    const k = X(1) - X(0), bare = (list) => { g.fillStyle = g.strokeStyle = '#00c800'; for (const s of list) { if (s.box) { const [x0, x1, z0, z1] = s.box; g.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); continue; } g.lineWidth = s.wide * k; g.beginPath(); s.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); } };
    const crops = (P) => { g.save(); fill(P, '#0000ff', 1.2); g.restore(); };   /* a field, as the ones above are painted */
    g.save(); g.filter = 'none'; g.lineCap = 'butt'; g.lineJoin = 'round'; for (const p of PARTS) if (p.paint) { p.paint(bare, stroke, crops); yield; } g.restore();
    // the gate's crag stands up out of the lake: none of the bed's mud on it
    g.globalCompositeOperation = 'source-over'; fill(hillEdge(), '#000000', 2); g.globalCompositeOperation = 'lighter';
  },
  /* the Tidewater: one ribbon along it at middle water (render/water.js draws it only where the land lies under
     it), cut to the lake's own shape and 50 m beyond its shore, where the beach stands over the highest water. The
     ribbon is moved up and down with the tide as it is drawn (`follow`, below). It is nearly still, and cold */
  rivers() {
    const line = [], step = 20, cuts = [];
    for (let x = -660; x <= 820; x += step) {
      let z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < SHORELINE.length; i++) { const a = SHORELINE[i], b = SHORELINE[(i + 1) % SHORELINE.length]; if ((a[0] > x) !== (b[0] > x)) { const z = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
      cuts.push(z1 > z0 ? [x, z0, z1] : [x, null, null]);
    }
    const first = cuts.findIndex((c) => c[1] !== null), last = cuts.length - 1 - [...cuts].reverse().findIndex((c) => c[1] !== null);
    for (let i = first - 1; i <= last + 1; i++) {
      const c = cuts[i], n = cuts[Math.max(first, Math.min(last, i))];   // one slice beyond each end, as narrow as the end
      let half = 0; for (let k = -1; k <= 1; k++) { const q = cuts[Math.max(first, Math.min(last, i + k))]; half = Math.max(half, (q[2] - q[1]) / 2); }
      line.push({ x: c[0], z: (n[1] + n[2]) / 2, y: TIDE.mean, half: (i < first || i > last ? 0 : half) + 50 });
    }
    return [{ line, half: 60, speed: 0.12, shallow: 0x5c7a78, deep: 0x10222e }];
  },
  /* where water lies: the lake's level at this hour, within 50 m of its middle-water shore, and none elsewhere */
  water(x, z) { return lakeD(x, z) < 50 ? tideNow() : -1e9; },
  flora: {
    town: (x, z) => (lakeD(x, z) < 0 && hillGreen(x, z) > 0.5 ? 400 : lakeD(x, z) < 8 ? 0 : Math.max(0, wallD(x, z))),          // metres from the city's wall: no tree close in, none inside; and nothing in the lake
    swept: (x, z) => wallD(x, z) < 12 || lakeD(x, z) < 4 || slopeAt(x, z) > 0.95,   // no strewn rock in the city or in the water; nor on a face, where it is set by the ground at its middle and the rest of it hung in the air
    scree: (x, z) => { const m = mount(x, z); return m > -60 && m < 50 ? 0.22 : 0; },   // rock strewn at the wall's foot
    autumn: () => 0.1,
  },
};
/* the lake's ribbon follows the tide: set where it is drawn, from the hour, each time the region is loaded */
G.on('region', (id) => {
  const r = id === 'ironhaven' && G.water && G.water.rivers; if (!r) return;
  r.onBeforeRender = () => { const y = tideNow() - TIDE.mean; if (r.position.y !== y) { r.position.y = y; r.updateMatrixWorld(true); } };
});

/* Its map (world/mapmarks.js): only what is there to stand at. The city's own marks are in world/ironhaven-skyline.js */
Object.assign(mapOf('ironhaven'), { sub: 'Ironhaven on the Tidewater, under the Ferrous Mountains, and the High Heath south of it', abroad: 'in the Ferrous Reach' });
mapMark('ironhaven', 'Ironhaven', 0, -250, 'town', { side: 'e', at: 'in Ironhaven', near: 260 });
mapMark('ironhaven', 'The Ferrous Mountains', 330, -840, 'land', { turn: 4 });
mapMark('ironhaven', 'The High Heath', 300, 800, 'land');
mapMark('ironhaven', 'The Tidewater', 250, 150, 'water', { at: 'by the Tidewater', near: 200 });
mapMark('ironhaven', 'The Brow', BROW.x - 70, BROW.z + 26, 'land', { small: true, at: 'on the Brow', near: 80 });
mapMark('ironhaven', 'The causeway', 0, PLAN.causeway.south, 'bridge', { to: [0, PLAN.causeway.north], side: 'w', small: true, at: 'on the causeway', near: 30 });
mapMark('ironhaven', 'La Route Royale', 700, -236, 'road', { small: true, turn: 10 });
mapMark('ironhaven', 'From La Porte Grise', -338, 1004, 'way', { yaw: Math.PI, side: 'e', small: true, at: 'on the road from La Porte Grise', near: 120 });
