/* The Gilded Coast: every measured number, in one file (Session 3697; backlog 6.1). The land's shape, the lines the city
   is laid to, the roads and the water. The paper it was drawn from is docs/regions/gilded-coast.md; what each piece may
   do with it is at the head of world/coast-parts.js. Metres; [x, z], x east, north -z, the sea at y = 0, 2048 square
   about the origin. NO PIECE EDITS THIS FILE: a piece that needs the ground otherwise hands over `land` in its row.
   What a piece reads from here: `H` (the heights), `PLAN` at the foot (where each thing stands), `cityY(x, z)` (the
   city's ground, asked without the land being baked), `riverD` and `inland` (metres from the river's edge and from the
   sea's, under 0 in the water), `STREETS` (each street's line and its width), `NORTH`, `SOUTH` and `PORT` (the lines
   the two halves of the city and the harbour town are inside).
   Names are drafts but those of the canon. Every number is a first guess */
import { lerp, smooth, gauss, fbm, ridged, spline, sat } from '../core/util.js';
import { sheet, fill } from './sheet.js';

/* where it lies: Ironhaven's Route Royale leaves that region's east edge at its own (1024, -150). Here that is
   (-984, -300), 40 m inside this square: the strip two neighbours share */
export const ORIGIN = [980, -2188], IRON = [2008, 150];   /* a place here, [x, z], is [x + 2008, z + 150] in Ironhaven's measure */
export const H = { down: 190, quay: 3, high: 36, mages: 66, church: 52, deck: 36, spire: 132, needle: 48, headland: 62 };

/* ---- the coast: x of the shore at z, north to south ---- */
const COAST = [[-1400, 640], [-1024, 700], [-960, 742], [-890, 770], [-820, 706], [-740, 672], [-660, 660], [-500, 662], [-400, 650], [-320, 630], [-165, 612], [-10, 640], [90, 662], [270, 664], [310, 700], [370, 806], [470, 826], [560, 790], [604, 716], [628, 612], [648, 500], [690, 446], [760, 446], [800, 500], [824, 610], [880, 668], [960, 650], [1024, 604], [1400, 560]];
export const coastX = (z) => { const P = COAST; if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return lerp(P[i - 1][1], P[i][1], t * t * (3 - 2 * t) * 0.5 + t * 0.5); } return P[P.length - 1][1]; };
const wander = (z) => (fbm(z * 0.012, 3.1, 3, 911) * 26 + fbm(z * 0.05, 9.7, 2, 913) * 6) * (smooth(-650, -720, z) + smooth(300, 340, z) * smooth(600, 570, z) + smooth(840, 880, z));
/* metres inland of the shore, under 0 in the sea */
export const SHORE = Array.from({ length: 321 }, (_, i) => { const z = -1280 + i * 8; return [coastX(z) + wander(z), z]; });
function inlandAt(x, z) {
  const e = 14, k = (coastX(z + e) - coastX(z - e)) / (2 * e), w = coastX(z) + wander(z) - x, d = w / Math.sqrt(1 + k * k); if (Math.abs(d) > 320 || Math.abs(k) < 0.25 && Math.abs(d) < 24) return d;
  /* where the shore turns, the way straight east is not the short one: the nearest point of the shore itself */
  let b = 1e9; const i0 = Math.max(1, Math.floor((z + 1280 - 330) / 8)), i1 = Math.min(320, Math.ceil((z + 1280 + 330) / 8)), mid = Math.max(i0, Math.min(i1, Math.ceil((z + 1280) / 8)));
  const one = (i) => { const p = SHORE[i - 1], q = SHORE[i], dx = q[0] - p[0], dz = q[1] - p[1], t = sat(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)), h = (x - p[0] - t * dx) ** 2 + (z - p[1] - t * dz) ** 2; if (h < b) b = h; };
  /* (outward from abreast of it, until the shore is farther off in z alone than the best so far; Session 3771) */
  for (let i = mid; i <= i1; i++) { const g = SHORE[i - 1][1] - z; if (g > 0 && g * g > b * 1.000001) break; one(i); } for (let i = mid - 1; i >= i0; i--) { const g = z - SHORE[i][1]; if (g > 0 && g * g > b * 1.000001) break; one(i); }
  return Math.sign(w) * Math.sqrt(b);
}

/* ---- the river: [x, z, half its width]; at the sea's level from the pool under the falls to the mouth ---- */
export const RIVER = [[-428, -66, 34], [-330, -34, 42], [-210, -52, 52], [-140, -78, 58], [-30, -138, 78], [90, -172, 84], [230, -172, 104], [330, -165, 138], [430, -165, 150], [540, -165, 158], [680, -165, 190]];
const RP = spline(RIVER.map((p) => [p[0], p[1]]), 12).map((p) => ({ x: p.x, z: p.z, half: (() => { for (let i = 1; i < RIVER.length; i++) if (p.x <= RIVER[i][0]) return lerp(RIVER[i - 1][2], RIVER[i][2], (p.x - RIVER[i - 1][0]) / (RIVER[i][0] - RIVER[i - 1][0])); return 190; })() }));
/* metres from the water's edge, under 0 in the river. (Each piece's box, let out by the river's half there, says how near it can come:
   one that cannot come nearer than the best so far is passed over, and the piece that was nearest last time is asked first; Session 3745) */
const RB = RP.slice(1).map((q, i) => { const a = RP[i], m = Math.max(a.half, q.half) + 1e-6; return [Math.min(a.x, q.x) - m, Math.max(a.x, q.x) + m, Math.min(a.z, q.z) - m, Math.max(a.z, q.z) + m]; }); let last = 1;
function riverAt(x, z) {
  let b = 1e9; const n = RP.length - 1, from = last; for (let k = 0; k < n; k++) { const i = (from - 1 + k) % n + 1, B = RB[i - 1]; if (B[0] - x >= b || x - B[1] >= b || B[2] - z >= b || z - B[3] >= b) continue; const a = RP[i - 1], q = RP[i], dx = q.x - a.x, dz = q.z - a.z, t = sat(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)), half = lerp(a.half, q.half, t), ex = x - a.x - t * dx, ez = z - a.z - t * dz, most = b + half; if (most <= 0 || ex * ex + ez * ez > most * most * 1.000000001) continue; const d = Math.hypot(ex, ez) - half; if (d < b) { b = d; last = i; } }
  return b;
}
/* Both are sums over a long line, asked a million times as the land is made: each is kept on a grid of 4 m where it matters
   (`begin`, a row at a time; world/land.js, `fields`) and asked for itself anywhere else. West of the shore's grid
   nothing asks for more than "a long way" */
const grid = (fn, x0, x1, z0, z1, cell = 4) => ({ x0, z0, x1, z1, cell, nx: Math.round((x1 - x0) / cell) + 1, nz: Math.round((z1 - z0) / cell) + 1, d: null, fn, whole: false });
const SG = grid(inlandAt, 128, 1064, -1120, 1120), RG = grid(riverAt, -672, 1064, -580, 280);
/* (a corner nobody has asked for yet is NaN, and is worked out as it is asked: Ironhaven's backdrop asks for a few hundred of them,
   and made the whole of both, a quarter of a second; Session 3759) */
const empty = (G) => (G.d = new Float32Array(G.nx * G.nz).fill(NaN));
function* rows(G) { if (G.whole) return; const D = G.d || empty(G); for (let j = 0; j < G.nz; j++) { for (let i = 0, o = j * G.nx; i < G.nx; i++, o++) D[o] = G.fn(G.x0 + i * G.cell, G.z0 + j * G.cell); yield; } G.whole = true; }
export function* begin() { yield* rows(SG); yield* rows(RG); }
/* the two grids whole, handed over by the thread that made them (`hands`, below; Session 3771), if a hundred of each are what this copy of the plan makes them */
export const grids = () => { for (const _ of begin()); return [SG.d, RG.d]; };
export const take = (D) => { if (SG.whole && RG.whole) return true; for (const [G, d] of [[SG, D[0]], [RG, D[1]]]) for (let k = 0; k < d.length; k += 997) { const j = Math.floor(k / G.nx); if (d[k] !== Math.fround(G.fn(G.x0 + (k - j * G.nx) * G.cell, G.z0 + j * G.cell))) return false; } [SG, RG].forEach((G, i) => { G.d = D[i]; G.whole = true; }); return true; };
const corner = (G, D, k) => { if (D[k] !== D[k]) { const j = Math.floor(k / G.nx); D[k] = G.fn(G.x0 + (k - j * G.nx) * G.cell, G.z0 + j * G.cell); } };
const read = (G, x, z) => {
  const D = G.d || empty(G), fx = (x - G.x0) / G.cell, fz = (z - G.z0) / G.cell, i = Math.min(G.nx - 2, Math.floor(fx)), j = Math.min(G.nz - 2, Math.floor(fz)), u = fx - i, v = fz - j, k = j * G.nx + i, l = k + G.nx;
  const h = (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[l] * (1 - u) + D[l + 1] * u) * v; if (h === h) return h;
  corner(G, D, k); corner(G, D, k + 1); corner(G, D, l); corner(G, D, l + 1);
  return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[l] * (1 - u) + D[l + 1] * u) * v;
};
const within = (G, x, z) => x >= G.x0 && x <= G.x1 && z >= G.z0 && z <= G.z1;
/* metres inland of the shore, under 0 in the sea */
export const inland = (x, z) => (within(SG, x, z) ? read(SG, x, z) : x < SG.x0 ? 320 + SG.x0 - x : inlandAt(x, z));
/* metres from the river's edge, under 0 in it: the river below the falls, at the sea's level */
export const riverD = (x, z) => (within(RG, x, z) ? read(RG, x, z) : 999);
export const ISLE = { x: -22, z: -140, r: 25, y: 5 };       // the lesser gate's
/* the falls (cut anew by Session 3702: the first drew its lower fall in the air): a lip in the scarp's edge, 81 m sheer to a
   ledge with a pool in it and a dry shelf behind the water, then the ledge's own lip and 84 m more to a gorge at the
   sea's level, the river's head. `lip` and `edge` are the two lips' x; the ledge is a bowl of radius `r` about `bowl` */
export const FALLS = { x: -579, z: -74, top: 166, ledge: 84.4, lip: -579, edge: -529, bowl: { x: -553, r: 20 } };
/* the way to the ledge: a path along the face from the scarp road's second turn, at whatever height the face has there */
export const LEDGE = { from: [-552, -444, 118.5], to: [-572, -100, 84.6] };
/* the upper river, on the down: out of a pool at the head of its own short gorge (Ironhaven's land has no river there) to
   the lip. Its water and the water on the falls' ledge stand at their own levels, `UP` */
export const UPPER = [[-760, -52], [-690, -66], [-610, -74], [-560, -74]];
export const UP = { river: 165.2, half: 17, from: -782, to: -580.5, ledge: { x: -553, z: -74, r: 15.4, y: 82.9 } };
/* half the upper river's width: it draws in to the lip */
export const upHalf = (x) => 17 - 5 * smooth(-650, -596, x) + 6 * smooth(-735, -765, x);
/* (the root is taken only of a piece that may be the nearest: the squares are compared first, a hair wide; Session 3771) */
const seg = (x, z, P) => { let b = 1e9, bb = 1e18; for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], dx = q[0] - a[0], dz = q[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), ex = x - a[0] - t * dx, ez = z - a[1] - t * dz; if (ex * ex + ez * ez > bb) continue; const d = Math.hypot(ex, ez); if (d < b) { b = d; bb = d * d * 1.000000001; } } return b; };

/* the bare shoulder, where the country opens (Sessions 3697 and 3702; `gilded-coast-road.jpg` is the view he said yes to). The
   road bends north behind it; whoever goes straight on walks up ground that rises to a level step of worn turf at the edge, with nothing
   in front of them and a face that falls straight at first and eases to its foot. It rises, and does not crest and dip,
   for two reasons: the late sun is low behind whoever stands there, and grass that fell toward the edge lay in its own
   shade; and a rising edge hides the country until the last dozen metres. Keep the edge and the drop as they are */
export const SHOULDER = { z: -345, half: 48, out: 14, face: 116, foot: 189.3, rise: 4.6, from: -46, level: -7 };
const shoulderAt = (z) => smooth(SHOULDER.half + 42, SHOULDER.half, Math.abs(z - SHOULDER.z)); let sz = NaN, sk = 0; const shoulder = (z) => { if (z !== sz) { sz = z; sk = shoulderAt(z); } return sk; };   /* (the land is asked a row at a time) */
const shoulderY = (s) => SHOULDER.foot + SHOULDER.rise * smooth(SHOULDER.from - 8, SHOULDER.level, s) + 0.55 * smooth(-9, 0, s);   /* and tips up to the sun in its last strides */

/* ---- the great scarp: the lip's x at z; its face is FACE wide, lip to foot ---- */
const lipAt = (z) => -636 + 34 * Math.sin(z * 0.0051 + 0.6) + fbm(z * 0.011, 4.4, 3, 921) * 26 + SHOULDER.out * shoulder(z);
/* (kept every 2 m: it is asked at every point of the land) */
const LIP = Float64Array.from({ length: 1201 }, (_, i) => lipAt(-1200 + i * 2));
export const lipX = (z) => { const f = Math.max(0, Math.min(1199.999, (z + 1200) / 2)), i = Math.floor(f); return z < -1200 || z > 1200 ? lipAt(z) : LIP[i] + (LIP[i + 1] - LIP[i]) * (f - i); };
export const FACE = 196;

/* ---- the roads; the zigzag has its heights, [x, z, y]. It bends north behind the shoulder's brow and goes over the lip
   beyond it, and its turns keep north of z -440, so that nothing of it lies under the shoulder ---- */
export const ZIG = [[-728, -314, 189.5], [-716, -334, 189.5], [-708, -390, 188], [-664, -456, 181], [-614, -612, 155], [-592, -624, 151], [-568, -458, 122], [-551, -447, 118], [-529, -610, 92], [-511, -616, 88], [-491, -472, 64], [-468, -460, 60], [-330, -545, 36]];
export const ROADS = {
  royale: [[-1024, -300], [-900, -296], [-780, -316], [-728, -314]],
  plain: [[-330, -545], [-220, -470], [-80, -424], [60, -410], [112, -410]],
  south: [[398, 262], [390, 330], [350, 430], [336, 520], [341, 598]],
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
/* metres from a line's inside, under 0 within it. More than 140 m off its box it says only how far the box is */
const RING = new Map();
/* (`most`: one who asks only whether it is nearer than that is told how far the box is from there on; Session 3759) */
export const polyD = (x, z, P, most = 140) => { let R = RING.get(P); if (!R) { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); RING.set(P, (R = { ring: [...P, P[0]], b: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] })); } const b = R.b, far = Math.max(b[0] - x, x - b[1], b[2] - z, z - b[3]); return far > most ? far : (far <= 0 && inPoly(x, z, P) ? -1 : 1) * seg(x, z, R.ring); };
export const COURT = { x: 430, z: -402, hx: 50, hz: 50 }, PALACE = { x: 430, z: -165, half: 150 };
export const CHURCH = { x: 366, z: 134 }, MAGES = { x: 330, z: -616 }, ARCH = { x: 112, z: -410 };
export const CANALS = [[[700, 62], [512, 62]], [[700, 136], [512, 136]], [[700, 210], [512, 210]], [[512, 56], [512, 216]]];
/* the canals' bridges, by x: a lane runs down to each between the houses */
export const BRIDGES = [540, 580, 624];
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
  const d = riverD(x, z), ramp = x > 440 && x < 530 ? smooth(15, 7, Math.abs(z - 246.5)) : 0;
  let hill = smooth(496, 474, x); if (ramp) hill = lerp(hill, sat((524 - x) / 76), ramp);   /* the way down from the old town to the basins: its street at z 246 carried down as a ramp, 76 m of it */
  let y = H.quay + (H.high - H.quay) * smooth(30, 46, d) * hill;
  y += (H.church - H.high) * smooth(112, 44, Math.hypot(x - CHURCH.x, (z - CHURCH.z) * 0.9)) * hill;
  { const q = Math.max(Math.abs(x - 430) - 38, Math.abs(z - 38) - 26); if (q < 22) y = lerp(H.high, y, smooth(0, 22, q)); }   /* the court at the bridge's south end, level with its deck */
  if (x > 490) for (const C of CANALS) { const c = seg(x, z, C); if (c < 12) y = lerp(-3.4, y, smooth(8, 9.5, c)); }
  return y;
}
export const portY = (x, z) => { const e = inland(x, z); return 2.6 + 9 * smooth(60, 170, e); };

/* ---- the quarry in the scarp, the great stone's place ---- */
export const QUARRY = { x: -520, z: 392, r: 92, floor: 46 };
export const NEEDLE = { x: 846, z: -800, r: 13 }, RUIN = { x: 690, z: -884 }, TOWER = { x: -400, z: 712 }, WRECK = { x: 670, z: 452 }, BROKEN = { x: -140, z0: -146, z1: -8 };
const STACKS = [[846, -800, 13, 48], [800, -960, 11, 30], [772, -700, 9, 22], [900, -900, 8, 17]];

/* ---- the upper river's gorge, the two drops and the ledge between them, in the ground that is there ---- */
function fallsY(x, z, h, s) {
  const F = FALLS, v = Math.abs(z - F.z);
  /* real ledges in the face either side: the slope let down in steps, none the depth of the next, and dying out along it */
  if (s > 8 && v < 130 && h > 6) {
    const q = (h + fbm(x * 0.006, z * 0.014, 2, 921) * 26) / 23, i = Math.floor(q), t = q - i, k = 0.75 * smooth(130, 85, v) * smooth(8, 24, s) * smooth(-0.18, 0.12, fbm(z * 0.021, i * 3.7, 2, 923)) * smooth(6, 20, h);
    h += k * 23 * (smooth(0.52, 0.98, t) - t);
  }
  if (x <= F.lip) {
    if (s > 130) return h;
    const g = seg(x, z, UPPER) - upHalf(x) + 4; if (g < 60) h = Math.min(h, lerp(F.top - 3 * smooth(4, -6, g), h, smooth(0, 44, g)));
    /* the scarp's edge already leans here: the river's bed and its banks are held up to the lip */
    if (x > -665 && v < 46) h = Math.max(h, lerp(g < 4 ? F.top - 3 * smooth(4, -6, g) : F.top + (g - 4) * 0.25, h, Math.max(smooth(24, 44, v), smooth(-640, -665, x))));
    return h;
  }
  if (v > 60 || x > -440) return h;
  if (x < F.edge) {   /* the ledge: a pool, its rim, and the dry shelf under the cliff, with the cliffs standing round it */
    const l = Math.hypot(x - F.bowl.x, (z - F.z) * 0.92), dry = Math.max(smooth(13, 17, l), smooth(-564, -568.5, x) * smooth(34, 28, v)), bed = lerp(79.4, F.ledge, dry);
    const rim = x > -546 ? Math.max(h, lerp(F.ledge + 0.2, h, smooth(18, 34, v))) : h, back = x < -562 ? smooth(27, 33, v) : smooth(F.bowl.r, F.bowl.r + 7, l);
    h = lerp(bed, rim, back);
    if (x > -553 && v < 10) h = Math.min(h, lerp(81.7, F.ledge, smooth(5.5, 9.5, v)));   /* where the pool runs out */
    return h;
  }
  /* the gorge the lower water stands in. Its back wall leans, over four squares of the land's grid: let down in one, it was
     drawn from far off as grass */
  const foot = lerp(-4.5, h, smooth(12, 34, v)), lean = sat((x - F.edge) / 8);
  return Math.min(h, lerp(Math.min(h, F.ledge), foot, Math.pow(lean, 0.8)));
}
/* the path to the ledge: x and height at z, found once where the face stands at the height wanted */
let WAY = null, finding = false;
const WZ = 12;
function ledgeWay() {
  finding = true; const [x0, z0, y0] = LEDGE.from, [x1, z1, y1] = LEDGE.to, n = Math.round((z1 - z0) / WZ), P = [];
  for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, y = lerp(y0, y1, i / n); let a = -652, b = -540; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (own(m, z) > y) a = m; else b = m; } P.push([a, y]); }
  P[0][0] = x0; P[n][0] = x1;
  for (let r = 0; r < 3; r++) { const Q = P.map((p) => p[0]); for (let i = 1; i < n; i++) P[i][0] = (Q[i - 1] + 2 * Q[i] + Q[i + 1]) / 4; }
  finding = false; return P;
}
export function ledgeAt(z) { const P = WAY || (WAY = ledgeWay()), [, z0] = LEDGE.from, [, z1] = LEDGE.to, n = P.length - 1, f = sat((z - z0) / (z1 - z0)) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i; return [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)]; }

/* ---------------- the height ----------------
   this region's own land; world/coast.js blends it into Ironhaven's at the west edge */
let oz = NaN, oLip = 0, oCliff = 0;
export function own(x, z) {
  if (z !== oz) { oz = z; oLip = lipX(z); oCliff = Math.max(smooth(-600, -680, z), smooth(850, 890, z) * 0.9); }   /* (what goes by z alone is worked out once a row; Session 3771) */
  const e = inland(x, z), lip = oLip, s = x - lip, cliff = oCliff;
  /* inside the city's line, and the port's, the ground is their own and nothing of the country's is left in it: none is worked out there (Session 3771) */
  const d = riverD(x, z), by = x > 0 && e > -30 ? (z < -100 ? 1 : z < 380 ? 2 : 3) : 0, w0 = !by ? 99 : by === 1 ? polyD(x, z, NORTH, 64.01) : by === 2 ? polyD(x, z, SOUTH, 64.01) : polyD(x, z, PORT, 40.01);
  if (by && x <= 740 && (by === 3 ? w0 <= 2 : w0 <= 4 && d > 0)) { const y = by === 1 ? cityN(x, z) : by === 2 ? cityS(x, z) : Math.min(portY(x, z), e > 0 ? 99 : -2 + e * 0.1); return e < 2 && z > -700 && z < 300 ? Math.min(y, lerp(-5, H.quay, smooth(-1, 2, e))) : y; }
  const sea = e <= 0 && cliff === 0 && s >= FACE + 60;   /* its bed is how far out it is, and no more: no noise is asked for it (Session 3759) */
  // the plain: 42 m at the scarp's foot, 16 by the sea, rolling
  let h = s < -8 || sea ? 0 /* (the down's own height is set below) */ : lerp(42, 17, smooth(-440, 420, x)) + fbm(x * 0.0042, z * 0.0042, 4, 901) * 11 + fbm(x * 0.017, z * 0.017, 2, 903) * 1.6;
  if (z < -560) h += 22 * smooth(-640, -900, z) * smooth(-120, 520, x) + 16 * smooth(-560, -900, z);                    // the north downs, up to the cliffs
  if (z > 480) h += 26 * smooth(480, 860, z) * smooth(140, -260, x);                                                    // the oak wood's hills
  if (z > 840) h += 14 * smooth(840, 960, z) * smooth(120, 520, x);                                                     // the south cliffs
  const h0 = h;
  // the great scarp
  if (s < -8) { h = H.down + fbm(x * 0.0026, z * 0.0026, 4, 905) * 8 + fbm(x * 0.012, z * 0.012, 2, 907) * 1.4 - 9 * smooth(-60, -400, s) * 0.5; }
  else if (s < FACE + 60) {
    const down = H.down + fbm(x * 0.0026, z * 0.0026, 4, 905) * 8 + fbm(x * 0.012, z * 0.012, 2, 907) * 1.4 - 9 * smooth(-60, -400, s) * 0.5;
    const rib = (ridged(x * 0.012, z * 0.02, 3, 909) - 0.5) * 34 + fbm(x * 0.05, z * 0.05, 2, 910) * 7, t = sat((FACE - s + rib * smooth(FACE + 40, FACE - 30, s) * smooth(-8, 40, s)) / FACE);
    h = lerp(h, down, lerp(smooth(0, 1, t), steps(t, 3, 0.45), 0.55));
    const w = shoulder(z); if (w > 0) { const u = sat(s / SHOULDER.face + (ridged(x * 0.03, z * 0.04, 2, 911) - 0.5) * 0.09 * smooth(4, 20, s)), foot = h0; h = lerp(h, lerp(foot, shoulderY(s), Math.pow(1 - u, 2.1)), w); }
  }
  { const w = shoulder(z) * smooth(-62, SHOULDER.from, s); if (w > 0 && s < 0) h = lerp(h, shoulderY(s), w); }
  // the quarry: steps cut into the scarp's face
  if (Math.abs(x - QUARRY.x) < QUARRY.r + 31 && Math.abs(z - QUARRY.z) < QUARRY.r + 31) { const q = Math.hypot(x - QUARRY.x, z - QUARRY.z); if (q < QUARRY.r + 30 && h > QUARRY.floor) { const k = steps((q - 34) / (QUARRY.r - 34), 5, 0.12); h = Math.min(h, lerp(QUARRY.floor + k * 90, h + 1, smooth(QUARRY.r - 6, QUARRY.r + 14, q))); } }
  { const q = x < -400 && x > -560 && z > 240 && z < 400 ? seg(x, z, [[-420, 260], [-470, 330], [-505, 376]]) : 99; if (q < 16) h = Math.min(h, lerp(QUARRY.floor + 1, h, smooth(5, 16, q))); }   /* the bank road's way in */
  // the zigzag, benched into the face
  if (x < -300 && x > -740 && z < -280 && z > -680) { let b = 1e9, y = 0; for (let i = 1; i < ZIG.length; i++) { const a = ZIG[i - 1], q = ZIG[i], dx = q[0] - a[0], dz = q[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), ex = x - a[0] - t * dx, ez = z - a[1] - t * dz; if (ex * ex + ez * ez > 485) continue; /* (22 m and more is nothing to it) */ const d = Math.hypot(ex, ez); if (d < b) { b = d; y = lerp(a[2], q[2], t); } } if (b < 22) h = lerp(y, h, smooth(5, 22, b)); }
  // the shore: cliffs in the north and far south, sand between the city and the port
  if (e < 260) {
    const beach = e > 0 ? Math.min(h, 0.35 + e * 0.012 + Math.max(0, e - 60) * 0.07) : e * 0.045;
    if (cliff > 0) { const edge = e + fbm(x * 0.03, z * 0.03, 3, 915) * 9, bluff = lerp(-7 - 6 * smooth(0, -120, e), h, smooth(-3, 9, edge)); h = lerp(beach, bluff, cliff); }
    else h = beach;
  }
  // the river's valley
  if (d < 190 && s > 90 && (d < 0 || e > 0)) { const sea = h; h = lerp(d > 0 ? 0.7 + d * 0.05 : -1.2 - 5 * smooth(0, -24, d), h, smooth(8, 190, d) * (s < FACE ? smooth(10, 60, d) : 1)); if (e < 0) h = Math.min(h, sea); }
  if (Math.abs(x - ISLE.x) < ISLE.r + 17 && Math.abs(z - ISLE.z) < ISLE.r + 17) { const i = Math.hypot(x - ISLE.x, (z - ISLE.z) * 1.25); if (i < ISLE.r + 16) h = Math.max(h, lerp(ISLE.y, -3, smooth(ISLE.r - 8, ISLE.r + 12, i))); }
  if (x < -420) h = fallsY(x, z, h, s);   /* after the river's valley, which cuts the scarp off sheer beside the ledge */
  if (!finding && x > -665 && x < -525 && z > LEDGE.from[1] && z < LEDGE.to[1]) { const [px, py] = ledgeAt(z), d = Math.abs(x - px); if (d < 11) h = lerp(py, h, smooth(2.2, 11, d)); }
  // the city and the port: their own ground inside their lines, the country's again 60 m out
  if (by) {
    const w = w0; if (by === 1) { if (w < 64 && d > 0) h = lerp(cityN(x, z), h, smooth(4, 64, w)); }
    else if (by === 2) { if (w < 64 && d > 0) h = lerp(cityS(x, z), h, smooth(4, 64, w)); }
    else { if (w < 40) h = lerp(Math.min(portY(x, z), e > 0 ? 99 : -2 + e * 0.1), h, smooth(2, 40, w)); }
    if (e < 2 && z > -700 && z < 300) h = Math.min(h, lerp(-5, H.quay, smooth(-1, 2, e)));
  }
  if (x > 740 && z < -670) for (const [sx, sz, r, y] of STACKS) { const q = Math.hypot(x - sx, z - sz); if (q < r + 14) h = Math.max(h, q < r + 3 ? y - 2.5 * smooth(r - 5, r + 2, q) + fbm(x * 0.2, z * 0.2, 2, 917) : lerp(6, -9, smooth(r + 3, r + 12, q))); }
  return h;
}
/* fields: wheat (gold in the game's paint) and vines */
export const FIELDS = [[[-300, -450], [-160, -420], [-170, -330], [-310, -350]], [[-60, -390], [60, -380], [50, -300], [-70, -310]], [[-40, -540], [40, -500], [20, -450], [-90, -470]], [[60, 90], [180, 110], [170, 210], [50, 190]], [[-80, 60], [30, 50], [30, 160], [-90, 170]], [[70, 250], [210, 260], [200, 360], [60, 340]], [[-90, 210], [30, 220], [20, 320], [-60, 300]], [[180, 540], [250, 550], [240, 660], [160, 640]], [[90, 560], [150, 570], [130, 680], [60, 660]], [[-300, 120], [-190, 90], [-180, 190], [-290, 220]]];
export const VINES = [[[-420, -470], [-340, -480], [-330, -330], [-410, -320]], [[-420, 60], [-340, 100], [-380, 190], [-440, 170]], [[-420, -250], [-320, -260], [-310, -170], [-410, -160]], [[-300, 270], [-180, 250], [-170, 360], [-300, 390]]];
export const HAMLETS = [[-190, -505, 6], [-10, -580, 5], [110, 420, 7], [-170, 290, 6], [180, 730, 5]], MILLS = [[-60, -650], [40, -690], [140, -730], [170, 470], [-230, 430]];
const SOWN = [...FIELDS, ...VINES], LINES = [...Object.values(ROADS).map((P) => [P, 7, 16]), [ZIG, 8, 18]].map(([P, a, b]) => { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), m = b + 0.01; return [P, a, b, [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Math.max(...zs) + m]]; });
const HELD = [...HAMLETS, ...MILLS];
/* where woods grow, 0 to 1 */
export function forest(x, z) {
  /* (a wood's noise is asked only where the rest of its line leaves something of it) */
  let f = x >= 60 || x <= -440 ? 0 : smooth(-0.1, 0.35, fbm(x * 0.004, z * 0.004, 3, 931) + 0.25) * smooth(470, 610, z + fbm(x * 0.01, z * 0.01, 2, 933) * 60) * smooth(60, -80, x) * smooth(-440, -400, x);
  if (x > -420 && x < 560) f = Math.max(f, smooth(0.34, 0.5, fbm(x * 0.0085, z * 0.0085, 3, 935)) * 0.7 * smooth(-420, -300, x) * smooth(560, 420, x));
  const s = x - lipX(z); if (s > 20 && s < FACE + 60) f = Math.max(f, 0.35 * smooth(0.0, 0.3, fbm(x * 0.01, z * 0.01, 3, 937)) * smooth(20, 60, s) * smooth(FACE + 60, FACE, s));
  if (s < 0) f = s >= -60 ? 0 : Math.max(f * 0, 0.4 * smooth(0.3, 0.5, fbm(x * 0.006, z * 0.006, 3, 939)) * smooth(-60, -140, s));
  if (f <= 0) return 0;
  f *= smooth(6, 30, riverD(x, z)) * smooth(20, 80, inland(x, z)) * smooth(20, 70, polyD(x, z, NORTH, 70.01)) * smooth(20, 70, polyD(x, z, SOUTH, 70.01)) * smooth(20, 60, polyD(x, z, PORT, 60.01)) * smooth(95, 130, Math.hypot(x - QUARRY.x, z - QUARRY.z)) * smooth(24, 40, Math.hypot(x - TOWER.x, z - TOWER.z));
  /* (a road is measured only from inside its box and a little over; Session 3759) */
  for (let i = 0; i < LINES.length && f > 0; i++) { const [P, a, b, B] = LINES[i]; if (x > B[0] && x < B[1] && z > B[2] && z < B[3]) f *= smooth(a, b, seg(x, z, P)); }
  if (f > 0) for (let i = 0; i < SOWN.length; i++) if (polyD(x, z, SOWN[i], 8.01) < 8) return 0;
  for (let i = 0; i < HELD.length; i++) { const dx = x - HELD[i][0], dz = z - HELD[i][1]; if (dx * dx + dz * dz < 3026) f *= smooth(30, 55, Math.hypot(dx, dz)); }
  return sat(f);
}
export const cityY = (x, z) => (z < -100 ? cityN(x, z) : z < 380 ? cityS(x, z) : portY(x, z));
export { seg };

/* ---------------- the streets ----------------
   by whose ground they are on: `pts` its middle line, `wide` between the house fronts. The land is painted from them, the
   grey houses stand along them, and a piece that builds its own quarter keeps to them, since the next quarter's streets
   run into its own */
const bow = (z, x0, x1, k) => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [lerp(x0, x1, t), z + k * Math.sin(t * Math.PI) - 6 * Math.sin(t * Math.PI * 2.3)]; });
export const STREETS = {
  avenue: [{ pts: [[112, -410], [380, -410]], wide: 27 }, { pts: [[132, -378], [376, -378]], wide: 8 }, { pts: [[370, -470], [486, -470]], wide: 12 }, { pts: [[122, -338], [230, -334], [300, -346], [376, -352]], wide: 9 }, { pts: [[126, -438], [370, -438]], wide: 7 }],
  hill: [[-494, 146, 640, -14], [-548, 170, 648, -26], [-604, 380, 650, -18], [-644, 300, 640, -8]].map(([z, a, b, k]) => ({ pts: bow(z, a, b, k), wide: 11 })).concat({ pts: [[428, -464], [428, -560], [404, -600]], wide: 9 }) /* the last, the way up from the Great Court */,
  old: [{ pts: [[250, 34], [310, 62], [320, 130], [300, 190], [290, 206]], wide: 5 }, { pts: [[310, 62], [390, 74], [424, 120], [420, 190], [372, 220], [300, 190]], wide: 5 }, { pts: [[424, 120], [466, 130], [470, 250]], wide: 6 }, { pts: [[372, 220], [398, 262]], wide: 6 }, { pts: [[390, 74], [470, 72]], wide: 6 }, { pts: [[240, 70], [296, 92], [286, 160]], wide: 5 }, { pts: [[340, 244], [470, 246]], wide: 6 }],
  basins: [25, 99, 173, 247].map((z) => ({ pts: [[524, z], [650, z]], wide: 7 })),
  port: [{ pts: [[340, 610], [352, 690], [350, 830]], wide: 7 }, { pts: [[300, 690], [430, 686]], wide: 7 }, { pts: [[300, 740], [426, 740]], wide: 7 }, { pts: [[300, 794], [450, 800]], wide: 7 }, { pts: [[396, 610], [398, 830]], wide: 6 }, { pts: [[352, 640], [470, 636]], wide: 7 }],
};
/* the garden terraces: `n` steps down from the Court's level to the sea walk, between these lines */
export const GARDENS = { z0: -462, z1: -262, n: STEP, from: 186, to: 26, axis: -362 };

/* ---------------- where each thing stands ----------------
   what the pieces are built to; the heights are the ground's there */
export const PLAN = {
  avenue: { z: -410, x0: 112, x1: 380, wide: 27, y: H.high }, arch: { ...ARCH, y: H.high }, court: { ...COURT, y: H.high }, southCourt: { x: 430, z: 40, hx: 36, hz: 20, y: H.high },
  /* the palace that is the bridge: along x = 430 from z0 to z1, its deck the road, the river's arches under it */
  palace: { x: 430, z: -165, z0: -355, z1: 25, deck: H.deck, wide: 34, road: 12, spire: H.spire, arch: { span: 40, clear: 13 } },
  church: { ...CHURCH, y: H.church }, mages: { ...MAGES, y: H.mages },
  gate: { x: -688, z: -420, yaw: 2.55 }, falls: FALLS, isle: ISLE, broken: BROKEN, quarry: QUARRY, tower: TOWER, needle: NEEDLE, ruin: RUIN, wreck: WRECK, port: { x: 430, z: 720, gate: 341 /* the x of its north gate, in the wall at z 603 */, mouth: [[602, 692], [602, 748]] }, ship: { x: 456, z: 716, yaw: Math.PI / 2 },
  quay: H.quay, lip: { x: +(lipX(-345) - 2.5).toFixed(1), z: -345 } /* where the country opens */,
};

/* ---- the plan's own part of the land, for several hands (world/aside.js, world/landworker.js; Session 3774) ----
   `own`: the height at every corner of the land, 2 m apart; `wood`: the woods in the middle of every square of the mask, 4 m wide.
   Both ask the plan alone, so they are done while the pieces' files are on the way. The first two threads begin at the two ends of
   the heights, and the third makes the grids and then the woods, which ask them most */
export const LN = 1025, WN = 512;
export function hands() {
  const O = new Float64Array(LN * LN), W = new Float64Array(WN * WN);
  const sheets = { own: sheet(O, LN, 16, 1, (j, a, b) => { for (let i = a; i < b; i++) O[j * LN + i] = own(i * 2 - 1024, j * 2 - 1024); }), wood: sheet(W, WN, 8, 1, (j, a, b) => { for (let i = a; i < b; i++) W[j * WN + i] = forest((i + 0.5) * 4 - 1024, (j + 0.5) * 4 - 1024); }) };
  return { sheets, take: (d) => take(d.grids), lean: (k) => (k === 2 ? { grids: grids() } : null), work: function* (k) { if (k === 2) yield* fill(sheets.wood); yield* fill(sheets.own); yield* fill(sheets.wood); } };
}
