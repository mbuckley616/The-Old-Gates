/* The Gilded Coast on paper: its land, in numbers (Session 3683; backlog 6.1). NOT THE GAME: nothing in src/ reads this.
   The map, the city's plan and the side view (gilded-coast.html) and the pictures drawn in the game's own renderer
   (gilded-coast-draw.mjs) are all made from this one file, so they agree. Metres; 2048 square about the origin; x is
   east, north is -z, the sea is y = 0. Every number is a first guess, for whoever builds the land to measure again. */
import { lerp, smooth, gauss, fbm, ridged, spline, sat } from '../../src/core/util.js';

/* where it lies: Ironhaven's Route Royale leaves that region's east edge at its own (1024, -150). Here that is
   (-984, -300), 40 m inside this square: the strip two neighbours share */
export const ORIGIN = [980, -2188], IRON = [2008, 150];   /* a place here, [x, z], is [x + 2008, z + 150] in Ironhaven's measure */
export const H = { down: 190, quay: 3, high: 36, mages: 66, church: 52, deck: 36, spire: 132, needle: 48, headland: 62 };

/* ---- the coast: x of the shore at z, north to south ---- */
const COAST = [[-1400, 640], [-1024, 700], [-960, 742], [-890, 770], [-820, 706], [-740, 672], [-660, 660], [-500, 662], [-400, 650], [-320, 630], [-165, 612], [-10, 640], [90, 662], [270, 664], [310, 700], [370, 806], [470, 826], [560, 790], [604, 716], [628, 612], [648, 500], [690, 446], [760, 446], [800, 500], [824, 610], [880, 668], [960, 650], [1024, 604], [1400, 560]];
export const coastX = (z) => { const P = COAST; if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return lerp(P[i - 1][1], P[i][1], t * t * (3 - 2 * t) * 0.5 + t * 0.5); } return P[P.length - 1][1]; };
const wander = (z) => (fbm(z * 0.012, 3.1, 3, 911) * 26 + fbm(z * 0.05, 9.7, 2, 913) * 6) * (smooth(-650, -720, z) + smooth(300, 340, z) * smooth(600, 570, z) + smooth(840, 880, z));
/* metres inland of the shore, under 0 in the sea */
const SHORE = Array.from({ length: 321 }, (_, i) => { const z = -1280 + i * 8; return [coastX(z) + wander(z), z]; });
export function inland(x, z) {
  const e = 14, k = (coastX(z + e) - coastX(z - e)) / (2 * e), w = coastX(z) + wander(z) - x, d = w / Math.sqrt(1 + k * k); if (Math.abs(d) > 320 || Math.abs(k) < 0.25 && Math.abs(d) < 24) return d;
  /* where the shore turns, the way straight east is not the short one: the nearest point of the shore itself */
  let b = 1e9; const i0 = Math.max(1, Math.floor((z + 1280 - 330) / 8)), i1 = Math.min(320, Math.ceil((z + 1280 + 330) / 8)); for (let i = i0; i <= i1; i++) { const p = SHORE[i - 1], q = SHORE[i], dx = q[0] - p[0], dz = q[1] - p[1], t = sat(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)), h = (x - p[0] - t * dx) ** 2 + (z - p[1] - t * dz) ** 2; if (h < b) b = h; }
  return Math.sign(w) * Math.sqrt(b);
}

/* ---- the river: [x, z, half its width]; at the sea's level from the pool under the falls to the mouth ---- */
export const RIVER = [[-428, -66, 34], [-330, -34, 42], [-210, -52, 52], [-140, -78, 58], [-30, -138, 78], [90, -172, 84], [230, -172, 104], [330, -165, 138], [430, -165, 150], [540, -165, 158], [680, -165, 190]];
const RP = spline(RIVER.map((p) => [p[0], p[1]]), 12).map((p) => ({ x: p.x, z: p.z, half: (() => { for (let i = 1; i < RIVER.length; i++) if (p.x <= RIVER[i][0]) return lerp(RIVER[i - 1][2], RIVER[i][2], (p.x - RIVER[i - 1][0]) / (RIVER[i][0] - RIVER[i - 1][0])); return 190; })() }));
/* metres from the water's edge, under 0 in the river */
export function riverD(x, z) {
  let b = 1e9; for (let i = 1; i < RP.length; i++) { const a = RP[i - 1], q = RP[i], dx = q.x - a.x, dz = q.z - a.z, t = sat(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - lerp(a.half, q.half, t); if (d < b) b = d; }
  return b;
}
export const ISLE = { x: -22, z: -140, r: 25, y: 5 };       // the lesser gate's
export const FALLS = { x: -596, z: -78, top: 166, ledge: 84 };
/* the upper river, on the down: from Ironhaven's side to the lip */
const UPPER = [[-1200, 20], [-1024, -10], [-900, -40], [-760, -60], [-590, -78]];
const seg = (x, z, P) => { let b = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], dx = q[0] - a[0], dz = q[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); b = Math.min(b, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)); } return b; };

/* ---- the great scarp: the lip's x at z; its face is FACE wide, lip to foot ---- */
export const lipX = (z) => -636 + 34 * Math.sin(z * 0.0051 + 0.6) + fbm(z * 0.011, 4.4, 3, 921) * 26;
export const FACE = 196;

/* ---- the roads; the zigzag has its heights, [x, z, y] ---- */
export const ZIG = [[-690, -318, 189], [-634, -340, 186], [-600, -610, 143], [-574, -622, 139], [-548, -350, 97], [-520, -340, 93], [-462, -596, 54], [-420, -610, 48], [-330, -545, 36]];
export const ROADS = {
  royale: [[-1024, -300], [-900, -296], [-780, -316], [-690, -318]],
  plain: [[-330, -545], [-220, -470], [-80, -424], [60, -410], [112, -410]],
  south: [[398, 262], [390, 330], [350, 430], [336, 520], [350, 598]],
  bank: [[262, 110], [150, 40], [20, -10], [-140, 20], [-250, 60], [-330, 150], [-420, 260], [-470, 330]],
  farms: [[336, 520], [200, 500], [40, 440], [-120, 330], [-140, 20]],
  park: [[40, 440], [-60, 560], [-190, 640], [-330, 690]],
  north: [[-80, -424], [60, -560], [230, -720], [430, -800], [600, -850], [668, -872]],
  bridge: [[-128, -424], [-150, -300], [-140, -146]],
};
/* ---- the city's line on the land: two halves, open to the river and the sea ---- */
export const NORTH = [[112, -270], [112, -470], [160, -560], [250, -632], [400, -672], [560, -676], [664, -640], [668, -300], [330, -300]];
export const SOUTH = [[228, -40], [226, 90], [270, 200], [340, 262], [470, 276], [560, 290], [672, 290], [668, -30], [330, -30]];
export const PORT = [[276, 640], [318, 604], [420, 600], [520, 616], [548, 640], [470, 660], [440, 700], [440, 770], [490, 806], [470, 836], [340, 842], [280, 800]];
export const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const polyD = (x, z, P) => (inPoly(x, z, P) ? -1 : 1) * seg(x, z, [...P, P[0]]);
export const COURT = { x: 430, z: -402, hx: 50, hz: 50 }, PALACE = { x: 430, z: -165, half: 150 };
export const CHURCH = { x: 366, z: 134 }, MAGES = { x: 330, z: -616 }, ARCH = { x: 112, z: -410 };
export const CANALS = [[[700, 62], [512, 62]], [[700, 136], [512, 136]], [[700, 210], [512, 210]], [[512, 56], [512, 216]]];
const STEP = 7;                                              // the garden terraces, sea side of the north half
const steps = (t, n, soft) => { const k = sat(t) * n, i = Math.min(n - 1, Math.floor(k)); return (i + smooth(1 - soft, 1, k - i)) / n; };
export function cityN(x, z) {
  const d = riverD(x, z), e = inland(x, z);
  let y = H.quay + (H.high - H.quay) * smooth(30, 42, d);
  y += (H.mages - H.high) * steps(smooth(-478, -600, z), 4, 0.4) * smooth(30, 60, d);
  const t = (186 - e) / 160; if (t > 0) y = Math.min(y, lerp(y, H.quay, steps(t, STEP, 0.2)));
  return y;
}
export function cityS(x, z) {
  const d = riverD(x, z), hill = smooth(496, 474, x);
  let y = H.quay + (H.high - H.quay) * smooth(30, 46, d) * hill;
  y += (H.church - H.high) * smooth(112, 44, Math.hypot(x - CHURCH.x, (z - CHURCH.z) * 0.9)) * hill;
  if (x > 490) for (const C of CANALS) { const c = seg(x, z, C); if (c < 12) y = lerp(-3.4, y, smooth(8, 9.5, c)); }
  return y;
}
export const portY = (x, z) => { const e = inland(x, z); return 2.6 + 9 * smooth(60, 170, e); };

/* ---- the quarry in the scarp, the great stone's place ---- */
export const QUARRY = { x: -520, z: 392, r: 92, floor: 46 };
export const NEEDLE = { x: 846, z: -800, r: 13 }, RUIN = { x: 690, z: -884 }, TOWER = { x: -400, z: 712 }, WRECK = { x: 670, z: 452 }, BROKEN = { x: -140, z0: -146, z1: -8 };
const STACKS = [[846, -800, 13, 48], [800, -960, 11, 30], [772, -700, 9, 22], [900, -900, 8, 17]];

/* ---------------- the height ---------------- */
export function raw(x, z) {
  const e = inland(x, z), lip = lipX(z), s = x - lip;
  // the plain: 42 m at the scarp's foot, 16 by the sea, rolling
  let h = lerp(42, 17, smooth(-440, 420, x)) + fbm(x * 0.0042, z * 0.0042, 4, 901) * 11 + fbm(x * 0.017, z * 0.017, 2, 903) * 1.6;
  h += 22 * smooth(-640, -900, z) * smooth(-120, 520, x) + 16 * smooth(-560, -900, z);                    // the north downs, up to the cliffs
  h += 26 * smooth(480, 860, z) * smooth(140, -260, x);                                                    // the oak wood's hills
  h += 14 * smooth(840, 960, z) * smooth(120, 520, x);                                                     // the south cliffs
  // the great scarp
  if (s < FACE + 60) {
    const down = H.down + fbm(x * 0.0026, z * 0.0026, 4, 905) * 8 + fbm(x * 0.012, z * 0.012, 2, 907) * 1.4 - 9 * smooth(-60, -400, s) * 0.5;
    const rib = (ridged(x * 0.012, z * 0.02, 3, 909) - 0.5) * 34 + fbm(x * 0.05, z * 0.05, 2, 910) * 7, t = sat((FACE - s + rib * smooth(FACE + 40, FACE - 30, s) * smooth(-8, 40, s)) / FACE);
    h = lerp(h, down, lerp(smooth(0, 1, t), steps(t, 3, 0.45), 0.55));
  }
  // the quarry: steps cut into the scarp's face
  { const q = Math.hypot(x - QUARRY.x, z - QUARRY.z); if (q < QUARRY.r + 30 && h > QUARRY.floor) { const k = steps((q - 34) / (QUARRY.r - 34), 5, 0.12); h = Math.min(h, lerp(QUARRY.floor + k * 90, h + 1, smooth(QUARRY.r - 6, QUARRY.r + 14, q))); } }
  // the upper river's gorge, and the falls' ledge
  if (x < -420) { const g = seg(x, z, UPPER) - 13; if (g < 60 && s < 40) h = Math.min(h, lerp(FALLS.top - 3 * smooth(4, -6, g), h, smooth(0, 44, g)));
    const l = Math.hypot(x + 536, (z + 74) * 0.8); if (l < 46) h = lerp(h, Math.min(h, FALLS.ledge - 4 * smooth(20, 6, l)), smooth(46, 22, l)); }
  // the zigzag, benched into the face
  if (x < -300 && x > -720 && z < -280 && z > -680) { let b = 1e9, y = 0; for (let i = 1; i < ZIG.length; i++) { const a = ZIG[i - 1], q = ZIG[i], dx = q[0] - a[0], dz = q[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (d < b) { b = d; y = lerp(a[2], q[2], t); } } if (b < 22) h = lerp(y, h, smooth(5, 22, b)); }
  // the shore: cliffs in the north and far south, sand between the city and the port
  const cliff = Math.max(smooth(-600, -680, z), smooth(850, 890, z) * 0.9);
  if (e < 260) {
    const beach = e > 0 ? Math.min(h, 0.35 + e * 0.012 + Math.max(0, e - 60) * 0.07) : e * 0.045;
    const edge = e + fbm(x * 0.03, z * 0.03, 3, 915) * 9, bluff = lerp(-7 - 6 * smooth(0, -120, e), h, smooth(-3, 9, edge));
    h = lerp(beach, bluff, cliff);
  }
  // the river's valley
  const d = riverD(x, z);
  if (d < 190 && s > 90 && (d < 0 || e > 0)) { const sea = h; h = lerp(d > 0 ? 0.7 + d * 0.05 : -1.2 - 5 * smooth(0, -24, d), h, smooth(8, 190, d) * (s < FACE ? smooth(10, 60, d) : 1)); if (e < 0) h = Math.min(h, sea); }
  { const i = Math.hypot(x - ISLE.x, (z - ISLE.z) * 1.25); if (i < ISLE.r + 16) h = Math.max(h, lerp(ISLE.y, -3, smooth(ISLE.r - 8, ISLE.r + 12, i))); }
  // the city and the port: their own ground inside their lines, the country's again 60 m out
  if (x > 0 && e > -30) {
    if (z < -100) { const w = polyD(x, z, NORTH); if (w < 64 && d > 0) h = lerp(cityN(x, z), h, smooth(4, 64, w)); }
    else if (z < 380) { const w = polyD(x, z, SOUTH); if (w < 64 && d > 0) h = lerp(cityS(x, z), h, smooth(4, 64, w)); }
    else { const w = polyD(x, z, PORT); if (w < 40) h = lerp(Math.min(portY(x, z), e > 0 ? 99 : -2 + e * 0.1), h, smooth(2, 40, w)); }
    if (e < 2 && z > -700 && z < 300) h = Math.min(h, lerp(-5, H.quay, smooth(-1, 2, e)));
  }
  for (const [sx, sz, r, y] of STACKS) { const q = Math.hypot(x - sx, z - sz); if (q < r + 14) h = Math.max(h, q < r + 3 ? y - 2.5 * smooth(r - 5, r + 2, q) + fbm(x * 0.2, z * 0.2, 2, 917) : lerp(6, -9, smooth(r + 3, r + 12, q))); }
  return h;
}
/* fields: wheat (gold in the game's paint) and vines */
export const FIELDS = [[[-300, -450], [-160, -420], [-170, -330], [-310, -350]], [[-60, -390], [60, -380], [50, -300], [-70, -310]], [[-40, -540], [40, -500], [20, -450], [-90, -470]], [[60, 90], [180, 110], [170, 210], [50, 190]], [[-80, 60], [30, 50], [30, 160], [-90, 170]], [[70, 250], [210, 260], [200, 360], [60, 340]], [[-90, 210], [30, 220], [20, 320], [-60, 300]], [[180, 540], [250, 550], [240, 660], [160, 640]], [[90, 560], [150, 570], [130, 680], [60, 660]], [[-300, 120], [-190, 90], [-180, 190], [-290, 220]]];
export const VINES = [[[-420, -470], [-340, -480], [-330, -330], [-410, -320]], [[-420, 60], [-340, 100], [-380, 190], [-440, 170]], [[-420, -250], [-320, -260], [-310, -170], [-410, -160]], [[-300, 270], [-180, 250], [-170, 360], [-300, 390]]];
export const HAMLETS = [[-190, -505, 6], [-10, -580, 5], [110, 420, 7], [-170, 290, 6], [180, 730, 5]], MILLS = [[-60, -650], [40, -690], [140, -730], [170, 470], [-230, 430]];
/* where woods grow, 0 to 1 */
export function forest(x, z) {
  let f = smooth(-0.1, 0.35, fbm(x * 0.004, z * 0.004, 3, 931) + 0.25) * smooth(470, 610, z + fbm(x * 0.01, z * 0.01, 2, 933) * 60) * smooth(60, -80, x) * smooth(-440, -400, x);
  f = Math.max(f, smooth(0.34, 0.5, fbm(x * 0.0085, z * 0.0085, 3, 935)) * 0.7 * smooth(-420, -300, x) * smooth(560, 420, x));
  const s = x - lipX(z); f = Math.max(f, 0.35 * smooth(0.0, 0.3, fbm(x * 0.01, z * 0.01, 3, 937)) * smooth(20, 60, s) * smooth(FACE + 60, FACE, s));
  if (s < 0) f = Math.max(f * 0, 0.4 * smooth(0.3, 0.5, fbm(x * 0.006, z * 0.006, 3, 939)) * smooth(-60, -140, s));
  if (f <= 0) return 0;
  f *= smooth(6, 30, riverD(x, z)) * smooth(20, 80, inland(x, z)) * smooth(20, 70, polyD(x, z, NORTH)) * smooth(20, 70, polyD(x, z, SOUTH)) * smooth(20, 60, polyD(x, z, PORT)) * smooth(95, 130, Math.hypot(x - QUARRY.x, z - QUARRY.z)) * smooth(24, 40, Math.hypot(x - TOWER.x, z - TOWER.z));
  for (const k in ROADS) if (f > 0) f *= smooth(7, 16, seg(x, z, ROADS[k])); if (f > 0) f *= smooth(8, 18, seg(x, z, ZIG));
  if (f > 0) for (const P of [...FIELDS, ...VINES]) if (polyD(x, z, P) < 8) return 0;
  for (const [a, b] of [...HAMLETS, ...MILLS]) f *= smooth(30, 55, Math.hypot(x - a, z - b));
  return sat(f);
}
export const area = (P) => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export { seg };
