/* The Mark's first region: every measured number, in one file (Session 4008; backlog stage 8). The land's shape, the one line
   everything stands along, the city's terraces and its ways, the roads. The paper it was drawn from is docs/regions/the-mark.md;
   what a piece may do with it is at the head of world/mark-parts.js. Metres; [x, z], x east, north -z, the sea at y = 0, 2048
   square about the origin. NO PIECE EDITS THIS FILE: one that needs the ground otherwise hands over `land` in its row.
     Most of it is said by the line: `on(s, w)` is the place s metres in from the strait's mouth and w metres to the left of the way
   in (south; so the city, on the north side, is at w under nought), and `off(x, z)` is that asked back. `YAW` turns a thing's own x along
   the line and its own z to the north.
     What a piece reads from here: `CITY`, `level(k)` and `front(k)` (a terrace's height, and the w of its wall's face), `cityY(x, z)` (the
   city's ground, stairs and all, asked without the land being baked), `STAIRS`, `BRIDGES`, `HEARTHS`, `ROADS`, `PLAN` at the foot (where each
   thing stands), `waterD` and `inland` (metres from the strait's edge and from the sea's, under 0 in the water).
   Names are drafts but the Mark, Caer Slíge and Port Blackhand. Every number is a first guess. Nothing here touches the page: it may be worked
   out on a thread */
import { lerp, smooth, fbm, ridged, sat, spline } from '../core/util.js';
import { HARBOURS } from './seachart.js';

/* where it lies in the world: so that Caer Slige's mark on the sea's chart (world/seachart.js) is (960, 420) here, at the mouth */
export const ORIGIN = [HARBOURS.slige.x - 960, HARBOURS.slige.z - 420];

/* ---- the one line everything stands on: from the open sea, through the cleft, up the loch, to the door ---- */
export const AXIS = { a: [900, 330], b: [-640, -150] };
const L0 = Math.hypot(AXIS.b[0] - AXIS.a[0], AXIS.b[1] - AXIS.a[1]);
export const DIR = [(AXIS.b[0] - AXIS.a[0]) / L0, (AXIS.b[1] - AXIS.a[1]) / L0];          // west and a little north
/* a place by the line: s metres in from the mouth, w metres to its left (south) */
export const on = (s, w = 0) => [AXIS.a[0] + DIR[0] * s + DIR[1] * w, AXIS.a[1] + DIR[1] * s - DIR[0] * w];
export const off = (x, z) => { const dx = x - AXIS.a[0], dz = z - AXIS.a[1]; return [dx * DIR[0] + dz * DIR[1], dx * DIR[1] - dz * DIR[0]]; };
export const YAW = Math.atan2(-DIR[1], DIR[0]);

/* the city: seven terraces up the open north cliff of the strait, each `rise` over the last and `deep` from front to back. `w` is metres south of
   the line, so the city's are below nought. Its street goes straight up it at `street`, beside a river that falls; the harbour is a cave of
   arches under the third terrace; a ravine cuts it at `ravine`; the captains' keep stands on the crag over it (his B, 28 Dec 2026) */
export const CITY = { s0: 100, s1: 550, shore: 84, n: 7, y0: 6, rise: 16, deep: 34, street: 306, river: 326, ravine: 452, harbour: [262, 358], back: 152, keep: { s: 310, w: -376, y: 134 }, half: 82 };
export const level = (k) => CITY.y0 + CITY.rise * k, front = (k) => -(CITY.shore + CITY.deep * k);
export const LOCH = { s0: 550, s1: 1380, half: 185 };
export const GATE = { s: 1500, foot: 44, wide: 92, high: 150 };                            // the door's arch: 150 m tall
export const PEAK = { s: 1830, w: 40, top: 640 };
/* half the water's width along the line */
export function half(s) {
  const n = fbm(s * 0.013, 7.7, 3, 41);
  if (s < CITY.s0) return lerp(CITY.half, 190, smooth(CITY.s0, -160, s)) + n * 26 * smooth(60, -60, s);
  if (s < CITY.s1) return CITY.half + n * 4;
  return lerp(CITY.half, LOCH.half + n * 60, smooth(CITY.s1, CITY.s1 + 230, s)) * smooth(LOCH.s1 + 6, LOCH.s1 - 190, s) ** 0.5;
}
export const waterD = (x, z) => { const [s, w] = off(x, z); return s > LOCH.s1 ? Math.hypot(w, s - LOCH.s1) : Math.abs(w) - half(s); };

/* ---- the open shore: the east cliffs, and the black sands in the south ---- */
const EAST = [[-1400, 800], [-1024, 850], [-760, 900], [-500, 838], [-260, 880], [-60, 965], [120, 985], [260, 950], [330, 900], [560, 850], [700, 760], [760, 640], [800, 610], [880, 700], [940, 640], [1000, 480], [1400, 300]];
const SOUTH = [[-1400, 1010], [-1024, 960], [-700, 900], [-420, 930], [-160, 880], [120, 900], [300, 868], [430, 800], [520, 760], [600, 772], [660, 850], [760, 1200]];
const run = (P, v) => { if (v <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (v <= P[i][0]) { const t = (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return lerp(P[i - 1][1], P[i][1], t * t * (3 - 2 * t)); } return P[P.length - 1][1]; };
/* (`FAR_IN`: so far in that the noise on the shore's line, 26 metres and 24, cannot bring it within 190, which is as far as anything of `bare` asks) */
const FAR_IN = (x, z) => run(EAST, z) - 26 - x > 190 && run(SOUTH, x) - 24 - z > 190;
export const inland = (x, z) => Math.min(run(EAST, z) + fbm(z * 0.02, 2.2, 3, 43) * 26 - x, run(SOUTH, x) + fbm(x * 0.017, 5.1, 3, 45) * 24 - z);

/* ---- what stands off the road ---- */
export const PORT = { x: 520, z: 700, r: 96 };                                              // Port Blackhand, on its black cove
export const MINE = { x: -60, z: 520 }, WHALE = { x: -30, z: 846 }, STACK = { x: 930, z: -330, r: 15, y: 34 };
export const STEAD = { at: on(850, 214), y: 92 }, FALL = { at: on(900, -196) }, SLIDE = { x: -560, z: 330 }, BOULDERS = { x: 260, z: -420 };
export const PASS = { x: -330, z: -1024 };

/* the roads, each a line through these. `south`: from the landing over the water to Port Blackhand; `loch`: from the fourth terrace up on to the
   cliffs and round to the door; `north`: from the top terrace's west end over the moor, round the west
   shoulder of the range and up the valley behind it to the pass, and the inland region (it lies on the hill all the way; Session 4020) */
export const ROADS = {
  south: [on(424, 92), on(425, 150), [452, 392], [420, 500], [434, 610], [500, 650]],
  loch: [on(536, -196), on(590, -232), on(650, -276), on(760, -330), on(930, -345), on(1110, -300), on(1290, -190), on(1380, -112), on(1408, -56), on(1424, -39), on(1450, -37)],
  mine: [[446, 420], [330, 430], [160, 420], [40, 440], [-20, 480], [-50, 510]],
  sands: [[430, 610], [300, 700], [150, 780], [20, 820]],
  north: [on(522, -304), on(548, -304), [408, -200], [360, -304], [324, -342], [260, -354], [148, -394], [92, -396], [-44, -434], [-92, -432], [-160, -410], [-228, -464], [-276, -464], [-364, -504], [-436, -496], [-500, -472], [-540, -488], [-556, -530], [-556, -592], [-540, -632], [-500, -680], [-508, -728], [-476, -824], [-428, -920], [-332, -1024]],
};
/* and as they are walked: a point every 4 m, each with the height the way has there. The land is cut or banked to it (`raw`), so that no road is steeper
   than `STEEP` (metres up a metre), and `WIDE` metres of it are level from side to side */
const STEEP = 0.34, WIDE = 3.5, BANK = 20, T = 32; let BED = null;
export const LINES = Object.fromEntries(Object.entries(ROADS).map(([k, P]) => [k, spline(P, 4).map((p) => ({ x: p.x, z: p.z }))]));
/* where a road's end must meet what is there, and may not be moved: [road, first or last point, the height] */
const ENDS = { south: [2.2, null], loch: [CITY.y0 + CITY.rise * 3, GATE.foot], north: [CITY.y0 + CITY.rise * 6, null], mine: [null, 58] };
function* lay() {
  const B = new Map();
  for (const k in LINES) {
    const L = LINES[k], n = L.length, d = [0]; for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z);
    const h = L.map((p) => Math.max(2.2, bare(p.x, p.z))), e = ENDS[k] || []; if (k === 'mine' || k === 'sands') e[0] = near(B, L[0].x, L[0].z).y;
    /* the mean of what lies 28 m either way, then no steeper than it may be, from both ends and as little moved as will do */
    let y = h.map((_, i) => { let s = 0, w = 0; for (let j = 0; j < n; j++) { const q = 1 - Math.abs(d[j] - d[i]) / 28; if (q > 0) { s += h[j] * q; w += q; } } return s / w; }); if (e[0] != null) y[0] = e[0]; if (e[1] != null) y[n - 1] = e[1];
    const lo = y.slice(), hi = y.slice(), tie = (A, f) => { for (let i = 1; i < n; i++) A[i] = f(A[i], A[i - 1], d[i] - d[i - 1]); for (let i = n - 2; i >= 0; i--) A[i] = f(A[i], A[i + 1], d[i + 1] - d[i]); };
    tie(lo, (a, b, s) => Math.min(a, b + s * STEEP)); tie(hi, (a, b, s) => Math.max(a, b - s * STEEP)); y = y.map((_, i) => (lo[i] + hi[i]) / 2);
    for (const [i, v] of [[0, e[0]], [n - 1, e[1]]]) if (v != null) for (let j = 0; j < n; j++) { const r = Math.abs(d[j] - d[i]) * STEEP; y[j] = Math.min(v + r, Math.max(v - r, y[j])); }
    L.forEach((p, i) => { p.y = y[i]; });
    for (let i = 1; i < n; i++) { const a = L[i - 1], q = L[i], m = BANK + 1; for (let gz = Math.floor((Math.min(a.z, q.z) - m) / T); gz <= Math.floor((Math.max(a.z, q.z) + m) / T); gz++) for (let gx = Math.floor((Math.min(a.x, q.x) - m) / T); gx <= Math.floor((Math.max(a.x, q.x) + m) / T); gx++) { const c = gz * 65536 + gx, l = B.get(c); if (l) l.push([a, q]); else B.set(c, [[a, q]]); } }
    yield;
  }
  BED = B;
}
const _n = { d: 1e9, y: 0 };
/* the nearest road within BANK metres, and the height it has there */
function near(B, x, z) {
  _n.d = 1e9; const l = B.get(Math.floor(z / T) * 65536 + Math.floor(x / T)); if (!l) return _n;
  for (let i = 0; i < l.length; i++) { const a = l[i][0], q = l[i][1], dx = q.x - a.x, dz = q.z - a.z, t = sat(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a.x - t * dx, z - a.z - t * dz); if (d < _n.d) { _n.d = d; _n.y = lerp(a.y, q.y, t); } }
  return _n;
}
/* worked out once and first (world/land.js, `fields`), or when somebody asks before that */
export function* begin() { if (!BED) yield* lay(); }
const bed = () => { if (!BED) for (const _ of lay()); return BED; };
/* metres to the nearest road, to about twenty; further off, a long way */
export const roadD = (x, z) => near(bed(), x, z).d;

/* ---------------- the city's own ways ----------------
   Every stair goes up along -w (north), from `w0`, `y0` to `w1`, `y1`, `half` metres either side of its s. The first six are the Mark's one great street,
   from the harbour's quay to the keep's door; `side` ones join the terraces it does not touch (the two either side of the harbour, and those past the ravine) */
const up = (s, k, half, side) => ({ s, k, half, side, w0: front(k) - 11, w1: front(k + 1) - 0.5, y0: level(k), y1: level(k + 1) });
export const KEEP = { s: CITY.keep.s, w: CITY.keep.w, y: CITY.keep.y + 7.2, door: CITY.keep.w + 36 };        // the keep's court, and the w of its edge
export const STAIRS = [2, 3, 4, 5].map((k) => up(CITY.street, k, 8.4)).concat([{ s: CITY.street, k: 6, half: 8.4, w0: front(6) - 5, w1: KEEP.door, y0: level(6), y1: KEEP.y }],
  [0, 1].flatMap((k) => [up(236, k, 3, true), up(378, k, 3, true)]), [0, 1, 2, 3, 4, 5].map((k) => up(500, k, 3, true)));
/* the stair out of the harbour goes along its back wall instead, west and up through the deck: from s0 to s1, about w */
export const QUAY = { y: 2.6, s0: CITY.harbour[0], s1: CITY.harbour[1], w0: -138, w1: -154, stair: { s0: 332, s1: 282, w: -149.6, half: 3, y0: 2.6, y1: level(2) } };
/* bridges along the terraces (their decks at the terrace's height): over the ravine at every other one, over the street's river at each */
export const BRIDGES = [1, 3, 5].map((k) => ({ over: 'ravine', k, s: CITY.ravine, w: front(k) - 9, long: 17, half: [0, 3, 0, 4, 0, 4][k] })).concat([2, 3, 4, 5, 6].map((k) => ({ over: 'river', k, s: CITY.river, w: front(k) - 8.5, long: 8, half: 2.6 })));
/* the great fires, one on each terrace the street crosses: [s, w, y] */
export const HEARTHS = [2, 3, 4, 5, 6].map((k) => [CITY.street - 20, front(k) - 20, level(k)]);
/* the city's ground at a place, stairs and all, or null outside it */
export function cityY(x, z) {
  const [s, w] = off(x, z); if (s < CITY.s0 || s > CITY.s1 || w > front(0) || w < -412) return null;
  for (const t of STAIRS) if (Math.abs(s - t.s) < t.half && w <= t.w0 && w >= t.w1) return lerp(t.y0, t.y1, (w - t.w0) / (t.w1 - t.w0));
  if (s > QUAY.s0 && s < QUAY.s1 && w > front(2)) return w > QUAY.w0 ? -14 : QUAY.y;
  if (w < KEEP.door) return Math.abs(s - KEEP.s) < 50 && w > KEEP.w - 45 ? KEEP.y : null;
  return level(Math.min(CITY.n - 1, Math.floor((-w - CITY.shore) / CITY.deep)));
}

/* ---------------- the height ---------------- */
const LEAN = 3;
/* the land as it would lie with no road on it */
/* a noise is asked for only where it can be heard (Session 4042): what is left out below is what would have been multiplied by nought, or could not have been the highest */
function bare(x, z) {
  const [s, w] = off(x, z), e = FAR_IN(x, z) ? 1e9 : inland(x, z), d = s <= LOCH.s1 && Math.abs(w) > 600 ? 1e9 : waterD(x, z);   /* (the water is nowhere wider than 260 either side; nothing asks past 150 of it) */
  /* the high ground round the cleft, the moor falling south to the sands, the ranges north and west */
  let h = 96 + fbm(x * 0.0036, z * 0.0036, 4, 51) * 42 + fbm(x * 0.02, z * 0.02, 2, 53) * 3;
  h = lerp(h, 26 + fbm(x * 0.006, z * 0.006, 3, 55) * 12, smooth(360, 760, z) * smooth(760, 520, x));
  const north = smooth(-230, -780, z + x * 0.12) * smooth(1000, 560, x), west = smooth(-330, -860, x), hill = north > 0 || west > 0; let r2 = hill ? ridged(x * 0.009, z * 0.009, 3, 59) : -1;
  if (hill) h += Math.max(north * 0.9, west) * (150 + ridged(x * 0.0026, z * 0.0026, 5, 57) * 330 + r2 * 46) * (1 - 0.62 * smooth(120, 20, Math.abs(x - PASS.x - (z + 1024) * -0.5)) * smooth(-380, -640, z));
  /* the mountain with the door in it: ribs down from one head */
  { const p = on(PEAK.s, PEAK.w), q = Math.hypot(x - p[0], z - p[1]); if (PEAK.top - 40 - q * 1.12 + 74.1 + 46 > h) { if (r2 < 0) r2 = ridged(x * 0.009, z * 0.009, 3, 59);
    const a = Math.atan2(z - p[1], x - p[0]), rib = Math.abs(Math.sin(a * 3.5 + fbm(x * 0.005, z * 0.005, 3, 61) * 4)) * 95 * smooth(30, 200, q) * smooth(560, 260, q);
    h = Math.max(h, PEAK.top - 40 - q * 1.12 - rib + r2 * 74 + 46 * smooth(70, 0, q)); } }
  /* the door's court: a level place before a sheer face */
  if (s > 1330 && Math.abs(w) < 150) { const k = smooth(150, 84, Math.abs(w)) * smooth(1330, 1400, s) * smooth(GATE.s + 14, GATE.s + 2, s); h = lerp(h, GATE.foot, k); }
  /* the loch's walls, and the cleft's */
  if (d < 150 && s > -140) {
    const city = smooth(CITY.s0 - 30, CITY.s0 + 20, s) * smooth(CITY.s1 + 60, CITY.s1, s);
    if (city > 0 && w > 0) h = lerp(h, 34 + fbm(x * 0.02, z * 0.02, 3, 63) * 12, city * smooth(260, 60, d));
    const wide = lerp(74, 9, city), rough = (ridged(x * 0.02, z * 0.02, 3, 65) - 0.5) * 30 * (1 - city), t = sat((d + rough * smooth(0, 30, d)) / wide);
    h = d < 0 ? Math.min(h, -4 - 22 * smooth(0, -26, d)) : Math.min(h, lerp(-3, h, lerp(smooth(0, 1, t), t, 0.4)));
    if (s > LOCH.s1 - 130 && Math.abs(w) < 90 && d > 0) h = Math.min(h, 1 + d * 0.42);
  }
  /* the city's terraces (each begins `LEAN` behind its wall's face, for the land cannot fall sheer; the terrace's paving is a floor over that), the crag over them, the harbour's cave and the ravine */
  if (w < -CITY.half + 6 && w > -470 && s > CITY.s0 - 60 && s < CITY.s1 + 70) {
    const into = -w - CITY.shore - LEAN, k = Math.min(CITY.n - 1, Math.floor(into / CITY.deep)), over = into - CITY.n * CITY.deep; let y = into < 0 ? 1 : level(k); if (over > 0) y = lerp(level(CITY.n - 1), CITY.keep.y - 1, smooth(0, 22, over));
    y = lerp(y, h, smooth(80, 150, over)); if (s > CITY.harbour[0] && s < CITY.harbour[1] && w > -CITY.back) y = -14;
    if (over > 0 && over < 24 && Math.abs(s - CITY.street) < 11) y = Math.min(y, lerp(level(6), KEEP.y, (over + LEAN - 5) / 46.5) - 1.5);   /* under the last flight, to the keep */
    const g = Math.abs(s - CITY.ravine); if (g < 16 && over < 40) y = Math.min(y, lerp(-6 + Math.max(0, into) * 0.36 + Math.max(0, over) * 0.6, y, smooth(11, 16, g)));
    h = lerp(h, y, smooth(CITY.s0 - 46, CITY.s0 - 6, s) * smooth(CITY.s1 + 56, CITY.s1 + 6, s));
  }
  /* the landing across the water: the bank comes down to the water there, where all else of that side is a cliff */
  if (w > 0 && d > -6 && d < 70 && s > 380 && s < 470) h = lerp(h, Math.min(h, d < 0 ? d * 0.7 : 1.2 + d * 0.3 + Math.max(0, d - 34) * 0.5), smooth(44, 22, Math.abs(s - 424)));
  /* the steading's ledge */
  { const q = Math.hypot((x - STEAD.at[0]) * 0.55, z - STEAD.at[1]); if (q < 24) h = lerp(STEAD.y, h, smooth(13, 24, q)); }
  /* the shore: cliffs in the east, black sand in the south */
  if (e < 190) { const sand = smooth(620, 760, z) * smooth(720, 640, x), cliff = lerp(-9 - 16 * smooth(0, -90, e), h, smooth(-4, 12, e + (ridged(x * 0.03, z * 0.03, 2, 67) - 0.5) * 14)), beach = e > 0 ? Math.min(h, 0.3 + e * 0.045 + Math.max(0, e - 80) * 0.25) : e * 0.06; h = lerp(cliff, beach, sand); if (d < 0 && s < CITY.s0) h = Math.min(h, -8); }
  /* the port's shelf, the mine's yard, the boulder ground */
  { const q = Math.hypot(x - PORT.x, z - PORT.z); if (q < PORT.r + 40 && e > 0) h = lerp(Math.min(2.4 + e * 0.07, 9), h, smooth(PORT.r - 30, PORT.r + 40, q)); }
  { const q = Math.hypot(x - MINE.x, z - MINE.z); if (q < 70) h = lerp(58, h, smooth(38, 70, q)); }
  { const q = Math.hypot(x - STACK.x, z - STACK.z); if (q < STACK.r + 14) h = Math.max(h, lerp(STACK.y, -12, smooth(STACK.r - 2, STACK.r + 9, q))); }
  if (s < -40 && e < -20) h = Math.min(h, -14);
  return h;
}
export function raw(x, z) {
  const h = bare(x, z), n = near(bed(), x, z); if (n.d > BANK) return h;
  return lerp(n.y, h, smooth(WIDE, Math.min(BANK, WIDE + 3 + Math.abs(n.y - h) * 0.9), n.d));
}
/* metres outside the city's own ground (below nought, in it): nothing grows there */
export const cityD = (x, z) => { const [s, w] = off(x, z); return Math.max(CITY.s0 - 24 - s, s - CITY.s1 - 14, w + CITY.shore - 6, -w - 436); };
export const forest = (x, z) => {
  if (cityD(x, z) < 14 || waterD(x, z) < 30 || roadD(x, z) < 11) return 0; const k = smooth(0.02, 0.3, fbm(x * 0.0052, z * 0.0052, 3, 71)); if (k === 0) return 0; const y = bare(x, z); if (y < 8 || y > 210) return 0;
  return sat(k * (z > 640 ? 0.15 : 0.85)) * smooth(PORT.r + 60, PORT.r + 130, Math.hypot(x - PORT.x, z - PORT.z));
};

/* ---------------- where each thing stands ----------------
   `s`, `w` by the line, or `x`, `z` as they are; `y` a height; `r` about how far it reaches */
export const PLAN = {
  mouth: { s: 0, w: 0 }, strait: { s: 325, w: 0 }, harbour: { s: 310, w: -118 }, keep: KEEP, landing: { s: 424, w: 92, y: 2.2 },
  loch: { s: 960, w: 0 }, stair: { s0: LOCH.s1 - 12, s1: GATE.s - 46, y0: 1.5, y1: GATE.foot + 1, half: 28 }, door: { s: GATE.s, w: 0, y: GATE.foot }, peak: PEAK,
  port: PORT, mine: { ...MINE, y: 58 }, whale: WHALE, stack: STACK, steading: { x: STEAD.at[0], z: STEAD.at[1], y: STEAD.y }, fall: { x: FALL.at[0], z: FALL.at[1] }, slide: SLIDE, boulders: BOULDERS, pass: PASS,
};
