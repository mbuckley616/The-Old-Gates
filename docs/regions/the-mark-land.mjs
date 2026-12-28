/* The Mark on paper: its first region's land, in numbers (Session 3970). NOT THE GAME: nothing in src/ reads this. The map
   (the-mark.html) and the pictures (the-mark-draw.mjs) are made from this one file, so they agree. Metres; 2048 square about
   the origin; x is east, north is -z, the sea is y = 0. Every number is a first guess, for whoever builds the land. */
import { lerp, smooth, fbm, ridged, sat } from '../../src/core/util.js';

/* where it lies in the world. Caer Slige's mark on the sea's chart, (-1500, -6480), is then (960, 420) here: at the mouth */
export const ORIGIN = [-2460, -6900];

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
export const inland = (x, z) => Math.min(run(EAST, z) + fbm(z * 0.02, 2.2, 3, 43) * 26 - x, run(SOUTH, x) + fbm(x * 0.017, 5.1, 3, 45) * 24 - z);

/* ---- what stands off the road ---- */
export const PORT = { x: 520, z: 700, r: 96 };                                              // Port Blackhand, on its black cove
export const MINE = { x: -60, z: 520 }, WHALE = { x: -30, z: 846 }, STACK = { x: 930, z: -330, r: 15, y: 34 };
export const STEAD = { at: on(850, 214), y: 92 }, FALL = { at: on(900, -196) }, SLIDE = { x: -560, z: 330 }, BOULDERS = { x: 260, z: -420 };
export const PASS = { x: -330, z: -1024 };

export const ROADS = {
  south: [on(430, 118), [450, 400], [410, 500], [430, 610], [500, 650]],
  loch: [on(520, -206), on(620, -262), on(760, -330), on(930, -345), on(1110, -300), on(1290, -190), on(1440, -40)],
  mine: [[450, 400], [330, 430], [160, 420], [40, 440], [-20, 480], [-50, 510]],
  sands: [[430, 610], [300, 700], [150, 780], [20, 820]],
  north: [on(420, -322), on(420, -420), [420, -260], [380, -330], [260, -400], [90, -560], [-120, -760], [-280, -900], [-330, -1024]],
};
const seg = (x, z, P) => { let b = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], dx = q[0] - a[0], dz = q[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); b = Math.min(b, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)); } return b; };
export const roadD = (x, z) => { let b = 1e9; for (const k in ROADS) b = Math.min(b, seg(x, z, ROADS[k])); return b; };

/* ---------------- the height ---------------- */
export function raw(x, z) {
  const [s, w] = off(x, z), e = inland(x, z), d = waterD(x, z);
  /* the high ground round the cleft, the moor falling south to the sands, the ranges north and west */
  let h = 96 + fbm(x * 0.0036, z * 0.0036, 4, 51) * 42 + fbm(x * 0.02, z * 0.02, 2, 53) * 3;
  h = lerp(h, 26 + fbm(x * 0.006, z * 0.006, 3, 55) * 12, smooth(360, 760, z) * smooth(760, 520, x));
  const north = smooth(-230, -780, z + x * 0.12) * smooth(1000, 560, x), west = smooth(-330, -860, x), r = ridged(x * 0.0026, z * 0.0026, 5, 57), r2 = ridged(x * 0.009, z * 0.009, 3, 59);
  h += Math.max(north * 0.9, west) * (150 + r * 330 + r2 * 46) * (1 - 0.62 * smooth(120, 20, Math.abs(x - PASS.x - (z + 1024) * -0.5)) * smooth(-380, -640, z));
  /* the mountain with the door in it: ribs down from one head */
  { const p = on(PEAK.s, PEAK.w), q = Math.hypot(x - p[0], z - p[1]), a = Math.atan2(z - p[1], x - p[0]), rib = Math.abs(Math.sin(a * 3.5 + fbm(x * 0.005, z * 0.005, 3, 61) * 4)) * 95 * smooth(30, 200, q) * smooth(560, 260, q);
    h = Math.max(h, PEAK.top - 40 - q * 1.12 - rib + r2 * 74 + 46 * smooth(70, 0, q)); }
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
  /* the city's terraces, the crag over them, the harbour's cave and the ravine */
  if (w < -CITY.half + 6 && w > -470 && s > CITY.s0 - 60 && s < CITY.s1 + 70) {
    const into = -w - CITY.shore, k = Math.min(CITY.n - 1, Math.floor(into / CITY.deep)), over = into - CITY.n * CITY.deep; let y = into < 0 ? 1 : level(k); if (over > 0) y = lerp(level(CITY.n - 1), CITY.keep.y - 1, smooth(0, 22, over));
    y = lerp(y, h, smooth(80, 150, over)); if (s > CITY.harbour[0] && s < CITY.harbour[1] && w > -CITY.back) y = -14;
    const g = Math.abs(s - CITY.ravine); if (g < 16 && over < 40) y = Math.min(y, lerp(-6 + Math.max(0, into) * 0.36 + Math.max(0, over) * 0.6, y, smooth(11, 16, g)));
    h = lerp(h, y, smooth(CITY.s0 - 46, CITY.s0 - 6, s) * smooth(CITY.s1 + 56, CITY.s1 + 6, s));
  }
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
/* metres outside the city's own ground (below nought, in it): nothing grows there */
export const cityD = (x, z) => { const [s, w] = off(x, z); return Math.max(CITY.s0 - 24 - s, s - CITY.s1 - 14, w + CITY.shore - 6, -w - 436); };
export const forest = (x, z) => { const y = raw(x, z); if (cityD(x, z) < 14) return 0; if (y < 8 || y > 210 || waterD(x, z) < 30 || roadD(x, z) < 11) return 0; return sat(smooth(0.02, 0.3, fbm(x * 0.0052, z * 0.0052, 3, 71)) * (z > 640 ? 0.15 : 0.85)) * smooth(PORT.r + 60, PORT.r + 130, Math.hypot(x - PORT.x, z - PORT.z)); };
