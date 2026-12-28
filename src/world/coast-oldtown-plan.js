/* The old town laid out (Session 3721): its lanes, its squares, and the ground under them. Only `coast-oldtown*.js` reads this.
   The plan's hill is a smooth dome round the church. A lane here climbs it as a mason would have had it: level across, and
   up in landings and flights, `RISE` metres at a time; `land` is what the row hands the region. Numbers only, so that the
   region may ask it as it is baked */
import { clamp, lerp, smooth } from '../core/util.js';
import * as P from './coast-plan.js';

export const BOX = [226, 480, -30, 290], RISE = 2.4;
/* the squares: `y` their level. The parvis before the church's doors, the well where the two lanes from the west part, the
   fig tree one comes on by surprise, and the low square by the way down to the basins */
export const SQUARES = {
  parvis: { poly: [[299, 114], [322, 111], [322, 157], [303, 158]], y: 51.6, turn: 0.08 },
  well: { x: 306, z: 62, r: 9, y: 41.4 }, fig: { x: 446, z: 200, r: 9.5, y: 38.4 }, low: { x: 372, z: 247, r: 8.5, y: 37.4 },
};
/* the lanes, the first over the later. `ramp`: no steps in it, for carts */
export const LANES = [
  { id: 'stair', pts: [[405, 62], [398, 82], [382, 104]], wide: 6.5, even: true },
  { id: 'cart', pts: [[290, 206], [326, 236], [372, 247], [430, 247], [480, 246.5]], wide: 6, ramp: true },
  { id: 'west', pts: [[231, 13], [236, 31], [268, 46], [306, 62], [316, 88], [312, 116]], wide: 5 },
  { id: 'terrace', pts: [[312, 112], [342, 105], [382, 104], [426, 110]], wide: 5 },
  { id: 'round', pts: [[426, 110], [432, 138], [424, 166], [392, 175], [350, 172], [312, 156]], wide: 4.6 },
  { id: 'steps', pts: [[312, 154], [308, 180], [290, 206]], wide: 4.4 },
  { id: 'south', pts: [[376, 174], [386, 198], [366, 222], [372, 247]], wide: 4.4 },
  { id: 'brow', pts: [[306, 62], [344, 66], [372, 60], [398, 64]], wide: 4.4 },
  { id: 'east', pts: [[410, 65], [438, 77], [466, 74], [468, 134], [462, 196], [468, 246]], wide: 4.8 },
  { id: 'crook', pts: [[430, 134], [450, 122], [468, 134]], wide: 4.2 },
  { id: 'fig', pts: [[424, 166], [444, 176], [446, 200], [424, 226], [430, 247]], wide: 4.2 },
  { id: 'foot', pts: [[258, 42], [256, 84], [272, 118], [266, 152], [284, 182], [290, 206]], wide: 4.2 },
  { id: 'cats', pts: [[256, 84], [284, 94], [316, 88]], wide: 3.8 },
  { id: 'pilgrims', pts: [[266, 152], [284, 142], [302, 138]], wide: 5 },
  { id: 'choir', pts: [[350, 172], [345, 190], [340, 208]], wide: 3.8 },
  { id: 'blind', pts: [[386, 198], [408, 205], [437, 201]], wide: 3.8 },
  { id: 'goat', pts: [[344, 66], [352, 86], [344, 105]], wide: 3.8 },
  { id: 'quay', pts: [[344, 66], [339, 48], [342, 30]], wide: 4 },
  { id: 'back', pts: [[366, 222], [340, 208], [326, 236]], wide: 4 },
];

const near = (pts, x, z) => { let b = 1e9, at = 0, s = 0; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, l2 = dx * dx + dz * dz, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(x - ax - t * dx, z - az - t * dz), l = Math.sqrt(l2); if (d < b) { b = d; at = s + t * l; } s += l; } return [b, at]; };
const inPoly = (Q, x, z) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/* how far outside a square a place is: under 0 within */
export const outside = (q, x, z) => (q.r ? Math.hypot(x - q.x, z - q.z) - q.r : (inPoly(q.poly, x, z) ? -1 : 1) * near([...q.poly, q.poly[0]], x, z)[0]);

/* whether a place is off every lane, square and the church by `k` metres */
export const spare = (x, z, k) => (x < 318 - k || x > 420 + k || z < 107 - k || z > 161 + k) && Object.values(SQUARES).every((q) => outside(q, x, z) > k) && LANES.every((L) => near(L.pts, x, z)[0] > L.wide / 2 + k);

/* a lane's height along itself, a metre at a time */
function profile(L, done) {
  const S = [0]; for (let i = 1; i < L.pts.length; i++) S.push(S[i - 1] + Math.hypot(L.pts[i][0] - L.pts[i - 1][0], L.pts[i][1] - L.pts[i - 1][1]));
  const n = Math.ceil(S[S.length - 1]), at = (s) => { let i = 0; while (i < S.length - 2 && s > S[i + 1]) i++; const t = (s - S[i]) / (S[i + 1] - S[i]); return [lerp(L.pts[i][0], L.pts[i + 1][0], t), lerp(L.pts[i][1], L.pts[i + 1][1], t)]; };
  const Q = Array.from({ length: n + 1 }, (_, i) => at((S[S.length - 1] * i) / n)), raw = Q.map(([x, z]) => P.cityY(x, z)), mean = (A, k) => A.map((_, i) => { let t = 0, m = 0; for (let j = Math.max(0, i - k); j <= Math.min(n, i + k); j++) { t += A[j]; m++; } return t / m; });
  if (L.even) { const a = done(...Q[0]) ?? raw[0], b = done(...Q[n]) ?? raw[n]; for (let i = 0; i <= n; i++) raw[i] = lerp(a, b, clamp((i - 2) / (n - 5), 0, 1)); }   /* (one long climb at one pitch, for the grand stair) */
  let Y = L.ramp ? mean(raw, 2) : mean(raw, 5);
  if (!L.ramp) { const G = Y.map((_, i) => Math.abs(Y[Math.min(n, i + 6)] - Y[Math.max(0, i - 6)]) / (Math.min(n, i + 6) - Math.max(0, i - 6))), M = mean(G, 4); Y = Y.map((y, i) => { const p = clamp(M[i] / 0.58, 0.28, 1), u = (y - 36) / RISE, f = Math.floor(u); return 36 + RISE * (f + clamp((u - f - (1 - p) / 2) / p, 0, 1)); }); }
  /* where it meets what is laid already it is at that height, and comes to it over twelve metres */
  const fix = Q.map(([x, z]) => done(x, z)), K = []; fix.forEach((v, i) => { if (v !== null) K.push([i, v - Y[i]]); }); if (K.length) Y = Y.map((y, i) => { let w = 0, t = 0, top = 0; for (const [k, d] of K) { const c = Math.max(0, 1 - Math.abs(i - k) / 12); if (c > top) top = c; const q = c ** 4; w += q; t += q * d; } return w ? y + (t / w) * smooth(0, 1, top) : y; });
  return { ...L, Y, n, len: S[S.length - 1] };
}
let GRID = null;
function* grids() {
  if (GRID) return; const laid = [], sq = Object.values(SQUARES), C = 2 /* the land's own grid, corner for corner */, nx = (BOX[1] - BOX[0]) / C + 1, nz = (BOX[3] - BOX[2]) / C + 1, T = new Float32Array(nx * nz), W = new Float32Array(nx * nz);
  const height = (L, s) => { const u = clamp((s / L.len) * L.n, 0, L.n - 1e-6), i = Math.floor(u); return lerp(L.Y[i], L.Y[i + 1], u - i); };
  /* (a square further off than it can matter is told by its box; Session 3759) */
  const round = sq.map((q) => { const X = q.r ? [q.x - q.r, q.x + q.r] : q.poly.map((p) => p[0]), Z = q.r ? [q.z - q.r, q.z + q.r] : q.poly.map((p) => p[1]); return [Math.min(...X) - 6.01, Math.max(...X) + 6.01, Math.min(...Z) - 6.01, Math.max(...Z) + 6.01]; }), by = (i, x, z) => { const b = round[i]; return x > b[0] && x < b[1] && z > b[2] && z < b[3]; };
  const done = (x, z) => { for (const q of sq) if (outside(q, x, z) < 0.5) return q.y; for (const L of laid) { const [d, s] = near(L.pts, x, z); if (d < L.wide / 2 + 0.3) return height(L, s); } return null; };
  for (const L of LANES) { laid.push(profile(L, done)); yield; }   /* (in steps, by whoever is to ask it soon: `tables`, world/coast.js; Session 3886) */
  const boxes = laid.map((L) => { const X = L.pts.map((p) => p[0]), Z = L.pts.map((p) => p[1]); return [Math.min(...X) - 10, Math.max(...X) + 10, Math.min(...Z) - 10, Math.max(...Z) + 10]; });
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!i && j % 12 === 11) yield;
    const x = BOX[0] + i * C, z = BOX[2] + j * C; let t = 0, w = 0; const add = (y, a) => { const k = (1 - w) * a; t += k * y; w += k; };
    for (let n = 0; n < sq.length; n++) { const q = sq[n]; if (!by(n, x, z)) continue; const d = outside(q, x, z); if (d < 6) add(q.y, 1 - smooth(0.4, 6, d)); }
    laid.forEach((L, k) => { const b = boxes[k]; if (w > 0.999 || x < b[0] || x > b[1] || z < b[2] || z > b[3]) return; const [d, s] = near(L.pts, x, z), h = L.wide / 2; if (d < h + 5) add(height(L, s), 1 - smooth(h + 0.7, h + 5, d)); });
    const edge = Math.min(x - BOX[0], BOX[1] - x, z - BOX[2], BOX[3] - z); T[j * nx + i] = w ? t / w : 0; W[j * nx + i] = w * smooth(0, 5, edge);
  }
  if (!GRID) GRID = { T, W, nx, nz, C };
}
const grid = () => { if (!GRID) for (const _ of grids()); return GRID; };
export const land = [{ box: BOX, makes: grids, y: (x, z, h) => {
  const G = grid(), u = clamp((x - BOX[0]) / G.C, 0, G.nx - 1.001), v = clamp((z - BOX[2]) / G.C, 0, G.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G.nx + i, q = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], o = [0, 1, G.nx, G.nx + 1];
  let w = 0, t = 0; for (let n = 0; n < 4; n++) { const c = q[n] * G.W[k + o[n]]; w += c; t += c * G.T[k + o[n]]; } return w > 1e-6 ? h + (t / w - h) * w : h;
} }];
