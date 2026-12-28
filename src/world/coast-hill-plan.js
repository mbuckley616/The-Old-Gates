/* The mages’ hill on paper (Session 3720): where its lanes, walls and terraces run, and the ground they stand on. Nothing here
   draws. The ride goes from the street on the Great Court’s north side to the mages’ court in three long legs, 36 m to 66, at
   four metres in a hundred; the stair goes the same way straight. The ground is the lanes, the plots beside them, the terraces
   and the walls, each held at its height (`pin`), and between them whatever lies smoothest: relaxed once, on the land’s own
   2 m grid, the first time it is asked */
import * as P from './coast-plan.js';
const lerp = (a, b, t) => a + (b - a) * t, sat = (t) => Math.max(0, Math.min(1, t)), smooth = (a, b, t) => { t = sat((t - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TOP = 66, M = { x: P.MAGES.x, z: P.MAGES.z, r: 44 };

/* ---------------- the lanes ----------------
   `half` its half width. A lane is a line of points 3 m apart: x, z, y, its way (tx, tz), and how far along it is (s) */
function run(K, half) {
  const Q = [], n = K.length, at = (i) => K[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3)); for (let j = 0; j < m; j++) { const t = j / m, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); Q.push({ x: f(0), z: f(1), y: lerp(b[2], c[2], t) }); } }
  const e = K[n - 1]; Q.push({ x: e[0], z: e[1], y: e[2] }); let s = 0; Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; if (i) s += Math.hypot(q.x - Q[i - 1].x, q.z - Q[i - 1].z); q.s = s; });
  Q.half = half; Q.long = s; Q.box = [Math.min(...Q.map((q) => q.x)), Math.max(...Q.map((q) => q.x)), Math.min(...Q.map((q) => q.z)), Math.max(...Q.map((q) => q.z))]; return Q;
}
export const RIDE = run([[366, -470, 36], [330, -484, 37.4], [285, -484, 39.2], [232, -500, 41.5], [184, -505, 43.5], [163, -522, 45], [172, -538, 46.4], [206, -550, 47.8], [256, -539, 49.8], [312, -551, 52.1], [368, -540, 54.4], [430, -539, 56.6], [474, -545, 58.3], [489, -560, 59.4], [477, -576, 60.6], [440, -587, 62.4], [405, -597, 64.2], [384, -606, 65.6], [372, -612, 66]], 4);
export const CROWN = run([[371, -626, 66], [405, -632, 66], [445, -637, 66], [480, -636, 66]], 4);
export const SHORE = run([[486, -471, 36], [508, -482, 35.4], [529, -508, 34.5], [540, -546, 33.6], [542, -585, 32.7], [536, -626, 32]], 3.5);
export const DOWN = run([[541, -600, 32.4], [549, -595.5, 32], [568, -580, 25], [590, -602, 17.5], [612, -566, 9.5], [632, -520, 3.4]], 1.6);
export const UPPATH = run([[536, -626, 32], [519, -612, 39], [513, -582, 48], [503, -566, 54.6], [492, -559, 59.3]], 1.6);
export const LANES = [RIDE, CROWN, SHORE, DOWN, UPPATH];
/* the nearest point of a lane between two of its places: { d, y, q, side }: side over 0 on the right hand of its way */
export function near(L, x, z, i0 = 0, i1 = L.length - 1) {
  /* (one far off says how many of those after it are too far to be nearer than the best: no two that follow are more than `gap` apart. They are passed over; Session 3759) */
  const gap = L.gap || (L.gap = L.reduce((g, q, i) => (i ? Math.max(g, Math.hypot(q.x - L[i - 1].x, q.z - L[i - 1].z)) : g), 1) * 1.0001);
  let b = 1e9, r = 1e9, k = i0; for (let i = i0; i <= i1; i++) { const d = (x - L[i].x) ** 2 + (z - L[i].z) ** 2; if (d < b) { b = d; r = Math.sqrt(d); k = i; } else { const far = Math.sqrt(d) - r; if (far > gap) i += Math.floor(far / gap - 1e-6) - 1; } }
  const q = L[k], dx = x - q.x, dz = z - q.z, u = dx * q.tx + dz * q.tz, n = u > 0 ? L[Math.min(i1, k + 1)] : L[Math.max(i0, k - 1)], g = Math.hypot(n.x - q.x, n.z - q.z) || 1; return { d: Math.abs(dz * q.tx - dx * q.tz) + Math.max(0, Math.abs(u) - 3), side: dz * q.tx - dx * q.tz, y: lerp(q.y, n.y, sat(Math.abs(u) / g)), q, k };
}
/* the ride’s legs, by index: where it turns west and where it turns east */
const far = (f) => RIDE.reduce((b, q, i) => (f(q) > f(RIDE[b]) ? i : b), 0);
export const WEST = far((q) => -q.x), EAST = far((q) => q.x - (q.z < -580 ? 99 : 0));
export const LEG = { a: [0, WEST], b: [WEST, EAST], c: [EAST, RIDE.length - 1] };
const spanX = (leg, x0, x1) => { const o = []; for (let i = LEG[leg][0]; i <= LEG[leg][1]; i++) if (RIDE[i].x >= x0 && RIDE[i].x <= x1) o.push(i); return [o[0], o[o.length - 1]]; };

/* ---------------- plots: ground held level with the lane beside it ----------------
   [the lane, from, to, how far to its left hand (−), to its right (+)] */
export const PLOTS = [
  [RIDE, ...spanX('a', 186, 340), 0, 21], [RIDE, ...spanX('b', 182, 284), -21, 0], [RIDE, ...spanX('b', 388, 466), -21, 0], [RIDE, ...spanX('c', 392, 458), 0, 9],
  [CROWN, 4, CROWN.length - 1, -23, 21], [SHORE, 14, SHORE.length - 1, 0, 21],
];
for (const p of PLOTS) { const Q = p[0].slice(p[1], p[2] + 1), X = Q.map((q) => q.x), Z = Q.map((q) => q.z); p[5] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; }

/* ---------------- the great stair and the hanging terraces ----------------
   on the fountain’s own line. Four flights, three terraces, and the promenade beside the ride at the top */
export const STAIR = { x: 430, half: 5, foot: 36 };
const yB = (x) => near(RIDE, x, -530, ...LEG.b).y;
STAIR.top = yB(430); STAIR.rise = (STAIR.top - 36) / 4;
export const FRONT = { x0: 388, x1: 490, z: [-488.5, -502.4, -516.3, -530.2], y: [0, 1, 2].map((i) => 36 + STAIR.rise * (i + 1)) };

/* ---------------- the walls ----------------
   each a line of points { x, z, y: its top, f: its foot }, and which way is up behind it (nx, nz). `walk`: its top is a way */
function beside(L, i0, i1, off, topOf, footOf, up, step = 3) {
  const W = []; for (let i = i0; i <= i1; i += step) W.push(i); if (W[W.length - 1] !== i1) W.push(i1);
  return W.map((i) => { const q = L[i], x = q.x - q.tz * off, z = q.z + q.tx * off; return { x, z, y: topOf(q, x, z), f: footOf(q, x, z), nx: -q.tz * up, nz: q.tx * up }; });
}
const between = (q, leg) => near(RIDE, q.x, q.z, ...LEG[leg]).y - q.y;
const RAW = [
  { id: 'a-back', pts: beside(RIDE, ...spanX('a', 186, 344), 21.4, (q) => q.y + 0.32 * between(q, 'b'), (q) => q.y, 1) },
  { id: 'b-front', walk: true, pts: beside(RIDE, ...spanX('b', 192, 380), 9, (q) => q.y, (q) => q.y + 0.32 * between(q, 'a'), -1) },
  { id: 'b-back', pts: beside(RIDE, ...spanX('b', 388, 462), -21.4, (q) => q.y + 0.36 * between(q, 'c'), (q) => q.y, -1) },
  { id: 'c-front', walk: true, pts: beside(RIDE, ...spanX('c', 392, 456), -8.8, (q) => q.y, (q) => q.y + 0.3 * between(q, 'b'), 1) },
];
for (let k = 0; k < 4; k++) { const pts = []; for (let x = FRONT.x0; x <= FRONT.x1 + 0.1; x += 6) pts.push({ x, z: FRONT.z[k], y: k < 3 ? FRONT.y[k] : yB(x), f: k ? FRONT.y[k - 1] : 36, nx: 0, nz: -1 }); RAW.push({ id: 'front-' + k, walk: true, front: k, pts }); }
for (const w of RAW) w.box = [Math.min(...w.pts.map((p) => p.x)), Math.max(...w.pts.map((p) => p.x)), Math.min(...w.pts.map((p) => p.z)), Math.max(...w.pts.map((p) => p.z))];
export const WALLS = RAW;

/* the bastion the court stands on: how high the ground is at its foot, by the way round (0 is east, a quarter is south) */
export function footOf(a) { const c = Math.cos(a), s = Math.sin(a), open = smooth(0.42, 0.72, c), low = s > 0 ? lerp(53, 54.5, sat(s)) : lerp(53, 60, sat(-s)); return lerp(low, TOP, open); }

/* the wall fountain in the elbow of the west turn (coast-hill-finds.js): its wall’s face, and the level ground before it */
export const FOUNT = { x: 174, z: -522, y: 45 };

/* ---------------- the ground ---------------- */
export const BOX = [112, 668, -676, -470];
const NX = (BOX[1] - BOX[0]) / 2 + 1, NZ = (BOX[3] - BOX[2]) / 2 + 1; let G2 = null, HELD = null;
const off = (x, z, b, k) => x < b[0] - k || x > b[1] + k || z < b[2] - k || z > b[3] + k;
const seg = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, t = ((x - a.x) * dx + (z - a.z) * dz) / l, k = sat(t); return { t: k, out: Math.max(-t, t - 1, 0) * Math.sqrt(l), o: (x - a.x - k * dx) * lerp(a.nx, b.nx, k) + (z - a.z - k * dz) * lerp(a.nz, b.nz, k) }; };
function pin(x, z) {
  if (x <= BOX[0] || x >= 634 || z <= BOX[2] || z >= BOX[3]) return P.own(x, z);
  /* the Court’s north side */
  if (x < 494 && z > (x < 372 ? -471 : -476)) return 36; if (x > 384 && x < 492 && z > -487) return 36;
  /* the walls: what is under one, then what is over it. It leans for two metres behind the face, where a slab covers it */
  let lo = null, hi = null;
  for (const w of WALLS) if (!off(x, z, w.box, 8)) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; if (Math.min(a.x, b.x) > x + 8 || Math.max(a.x, b.x) < x - 8 || Math.min(a.z, b.z) > z + 8 || Math.max(a.z, b.z) < z - 8) continue; const q = seg(x, z, a, b); if (q.out > 0.6) continue; const y = lerp(a.y, b.y, q.t), f = lerp(a.f, b.f, q.t); if (y - f < 0.5) continue; if (q.o >= -3 && q.o <= 2.1) lo = lo === null ? f : Math.min(lo, f); else if (q.o > 2.1 && q.o < 5.2) hi = y; }
  if (lo !== null) return lo; if (hi !== null) return hi;
  if (x >= FRONT.x0 - 1 && x <= FRONT.x1 + 1) for (let k = 0; k < 3; k++) if (z < FRONT.z[k] - 2 && z > FRONT.z[k + 1]) return FRONT.y[k];
  if (x > 168.6 && x < 177 && Math.abs(z - FOUNT.z) < 4.2) return FOUNT.y;
  { const dx = x - M.x, dz = z - M.z, r = Math.hypot(dx, dz), f = footOf(Math.atan2(dz, dx)); if (r < 41.6) return TOP; if (r < 48.5) return f > 65.9 ? TOP : f; }
  let y = null, b = 1e9; for (const L of LANES) if (!off(x, z, L.box, L.half + 2)) { const n = near(L, x, z); if (n.d < L.half + 1.6 && n.d < b) { b = n.d; y = n.y; } } if (y !== null) return y;
  for (const [L, i0, i1, l, r, box] of PLOTS) if (!off(x, z, box, 24)) {   /* (the box of its own stretch, not of the whole lane; Session 3759) */ const n = near(L, x, z, i0, i1); if (n.d === Math.abs(n.side) && n.side >= l && n.side <= r && n.d < b) { b = n.d; y = n.y; } }
  return y;
}
/* in steps, by whoever is to ask it soon (`tables`, world/coast.js; Session 3886); at once, by whoever asks first */
function* makes() {
  if (G2) return;
  const h = new Float32Array(NX * NZ), held = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (!i && j % 4 === 3) yield; const x = BOX[0] + i * 2, z = BOX[2] + j * 2, y = pin(x, z), k = j * NX + i; held[k] = y === null ? 0 : 1; h[k] = y === null ? (h[k - 1] + h[k - NX]) / 2 : y; }
  const free = []; for (let j = 1; j < NZ - 1; j++) for (let i = 1, k = j * NX + 1; i < NX - 1; i++, k++) if (!held[k]) free.push(k);
  for (let n = 0; n < 160; n++, n % 4 || (yield)) for (const k of free) h[k] += 1.88 * ((h[k - 1] + h[k + 1] + h[k - NX] + h[k + NX]) / 4 - h[k]);
  if (!G2) { G2 = h; HELD = held; }
}
const make = () => { for (const _ of makes()); };
/* the ground’s height by this plan, anywhere in the box */
export function hillY(x, z) {
  if (!G2) make(); const u = (x - BOX[0]) / 2, v = (z - BOX[2]) / 2, i = Math.min(NX - 2, Math.max(0, Math.floor(u))), j = Math.min(NZ - 2, Math.max(0, Math.floor(v))), a = u - i, b = v - j, k = j * NX + i;
  return lerp(lerp(G2[k], G2[k + 1], a), lerp(G2[k + NX], G2[k + NX + 1], a), b);
}
/* true where nothing holds the ground: a slope of the hill’s own, for trees */
export const loose = (x, z) => { if (!G2) make(); return !HELD[Math.round((z - BOX[2]) / 2) * NX + Math.round((x - BOX[0]) / 2)]; };
export const LAND = [{ box: BOX, makes, y: (x, z) => hillY(x, z) }];

/* a lane’s line for the kit, in stretches long enough for a row */
export const line = (L, i0, i1, step = 9) => { const o = []; for (let i = i0; i < i1; i += step) o.push([L[i].x, L[i].z]); o.push([L[i1].x, L[i1].z]); return o; };
export { spanX, lerp, sat, smooth };
