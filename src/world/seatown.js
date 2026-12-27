/* global THREE */
// The drowned town (Session 3818; docs/regions/the-sea.md, the third of the seven places): a harbour town that slid down into the sea, and the one
// church tower that did not. In its own numbers, as the lighthouse is: the tower's middle is the middle, y = 0 the sea (world/seatown-live.js pins them).
//   It went one way, and everything shows it: `u` runs down that way, `v` across it. The church's tower stands on rock. A step beyond it
// the ground broke, and again behind the harbour (`BREAKS`), and each piece went down lower than the last with its houses leaning after it. The church
// itself was cut in two: half its roof is still on the tower and the rest lies a storey lower.
//   Over it the sea is clear and lies still (`CLEAR`, `STILL`, world/swell.js; render/water.js), so that all of it is seen from a deck: every ridge is kept under
// `TOP`, which a ship passes over with more than a metre to spare.
//   The way up the tower (`WAY`, for a check) needs no power: the porch's roof, the stair inside, out at a window and round by the ledge
// and the stones, in to the ringers' floor, up a fallen beam and the last of the stair, and out beside the bell.
//   What is under the water is drawn apart from what stands over it (`buildTown` gives both), because from the air water looks shallower than it is. Every size is a first guess.
import { Mesher, SURF } from './kit.js';
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';

const UX = 0.6, UZ = 0.8;
export const YAW = Math.atan2(-UZ, UX);
/* a place down the slide and across it, in the town's numbers */
export const at = (u, v) => [u * UX - v * UZ, u * UZ + v * UX];
const back = (x, z) => [x * UX + z * UZ, -x * UZ + z * UX];
/* metres. `TOP`: no ridge or chimney stands higher; the tower's foot and its floors; the middle of the town and how far its ground is drawn */
export const TOP = -3.5, FOOT = -9.5, LAND = 0.9, RING = 9, TOPS = 15.6, MID = 28, HALF = 120;
const C = at(MID, 0), CELL = 1.6, N = Math.round(HALF * 2 / CELL), OUT = 4.2, IN = 3.2;
export const MIDDLE = { x: C[0], z: C[1] };

/* ---------------- the ground ---------------- */
const PADS = [[60, -10.5, 4.6], [72.5, 12, 5.2], [43, 20, 6]];
const BREAKS = [[12.2, 2.5], [54.4, 3], [81.5, 5]];   /* where it broke, and how far down the next piece went */
const STREETS = [[[27, 0], [79, 0], 2.6], [[40, -44], [40, 40], 2.2], [[66, -34], [66, 36], 2], [[-6, 0], [-6, 1], 5], [[-6, -4], [-22, -10], 1.7], [[-6, 4], [-10, 22], 1.7], [[77, -36], [77, 36], 3.2]];
const SQUARE = [30, 51, -12.5, 12.5];
const segD = (u, v, [a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(u - a[0] - dx * t, v - a[1] - dz * t); };
function height(x, z) {
  const [u, v] = back(x, z), r = Math.hypot(u - MID, v), w = fbm(v * 0.07 + 2, u * 0.02, 3, 41) * 4.4; let h = FOOT;
  BREAKS.forEach(([at0, down], i) => { h -= down * smooth(-0.9, 1.3, u + (i < 2 ? w : 0) - at0); });
  const inner = u > SQUARE[0] - 2 && u < SQUARE[1] + 1 && Math.abs(v) < 14 ? 0.15 : 1; h += fbm(x * 0.09, z * 0.09, 3, 43) * 1.1 * inner;
  for (const [a, b, q] of PADS) h = lerp(a < 54 ? FOOT - 2.55 : FOOT - 5.55, h, smooth(q, q + 2.5, Math.max(Math.abs(u - a), Math.abs(v - b))));   /* level under a floor one goes in to */
  h -= 0.45 * Math.exp(-(((u - 13) / 3) ** 2));   /* the crack along the first break's foot */
  return lerp(h, -24, smooth(70, 112, r + fbm(x * 0.03, z * 0.03, 3, 47) * 16));
}
let H = null; const grid = () => { if (H) return H; H = new Float32Array((N + 1) * (N + 1)); for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) H[k] = height(C[0] - HALF + i * CELL, C[1] - HALF + j * CELL); return H; };
/* how high the sea's floor stands, as it is drawn; null: not the town's */
export function bedAt(x, z) {
  const u = (x - C[0] + HALF) / CELL, v = (z - C[1] + HALF) / CELL, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N || j >= N) return null; const q = grid(), k = j * (N + 1) + i, a = u - i, b = v - j, p00 = q[k], p10 = q[k + 1], p01 = q[k + N + 1], p11 = q[k + N + 2];
  return a + b <= 1 ? p00 + (p10 - p00) * a + (p01 - p00) * b : p11 + (p01 - p11) * (1 - a) + (p10 - p11) * (1 - b);
}
const SAND = [0.34, 0.305, 0.22], ROCK = [0.21, 0.2, 0.175], GROWTH = [0.13, 0.15, 0.06], PAVE = [0.34, 0.325, 0.29];
function ground(M) {
  const q = grid(), V = (i, j) => [C[0] - HALF + i * CELL, q[j * (N + 1) + i], C[1] - HALF + j * CELL];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); if (Math.hypot(a[0] - C[0], a[2] - C[1]) > HALF - 2) continue;
    const [u, v] = back(a[0] + CELL / 2, a[2] + CELL / 2), sq = Math.max(SQUARE[0] - u, u - SQUARE[1], SQUARE[2] - v, v - SQUARE[3]), off = Math.min(sq, ...STREETS.map((s) => segD(u, v, s) - s[2])), way = (u > SQUARE[0] && u < SQUARE[1] && v > SQUARE[2] && v < SQUARE[3]) || STREETS.some((s) => segD(u, v, s) < s[2]);
    for (const t of [[a, c, b], [b, c, d]]) {
      const [p, r, s] = t, ux = r[0] - p[0], uy = r[1] - p[1], uz = r[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const paved = way && ny > 0.9, r_ = smooth(0.72, 0.9, ny), by = smooth(6, 0, off);
      for (const e of t) { const g = smooth(0, 0.3, fbm(e[0] * 0.06, e[2] * 0.06, 3, 51)), silt = smooth(0.05, 0.32, fbm(e[0] * 0.05 + 7, e[2] * 0.05, 3, 53)), col = [0, 1, 2].map((k) => { let o = lerp(lerp(SAND[k], PAVE[k] * 0.86, by), lerp(GROWTH[k], PAVE[k] * 0.7, by), g); if (paved) o = lerp(PAVE[k], o, silt * 0.8); return lerp(ROCK[k], o, r_); }); M.corner(e[0], e[1], e[2], nx, ny, nz, col[0], col[1], col[2], paved ? SURF.stone : SURF.plain, 0); }
    }
  }
  /* and the sea's own floor a long way out round it, or the eye goes under the edge of what is drawn: water seen aslant is seen through a long way */
  { const n = 40, p = (k, r) => [C[0] + Math.cos(k / n * 6.28319) * r, -24.05, C[1] + Math.sin(k / n * 6.28319) * r]; M.ink(0x6d6750); for (const [a, b] of [[HALF - 6, 260], [260, 800]]) for (let k = 0; k < n; k++) M.quad(p(k, b), p(k, a), p(k + 1, a), p(k + 1, b)); }
}

/* ---------------- a thing put down in the town, leaning as its ground went ---------------- */
const Q = new THREE.Quaternion(), AX = new THREE.Vector3(UZ, 0, -UX), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _r = new THREE.Matrix4();
class Put {
  /* its middle, its foot's height, its turn from the slide's own way, and how far it leans down it (radians) */
  constructor(M, Z, x, y, z, turn = 0, lean = 0) { Object.assign(this, { M, Z, x, y, z, yaw: YAW + turn, lean }); this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw); this.mat = new THREE.Matrix4().compose(_p.set(x, y, z), Q.setFromAxisAngle(AX, lean), _s).multiply(_r.makeRotationY(this.yaw)); }
  /* where a place of its own is, `h` over its foot */
  w(a, b, h = 0) { const k = Math.tan(this.lean) * h; return [this.x + a * this.c + b * this.s + UX * k, this.z - a * this.s + b * this.c + UZ * k]; }
  /* `solid`: false, nothing touches it; `stand`: its top is a floor */
  box(a, h, b, ha, hh, hb, ink, surf = SURF.plain, o = {}) {
    const M = this.M; if (o.draw !== false) { M.m.copy(this.mat); M.ink(ink, surf, o.jit === undefined ? 0.1 : o.jit).box(a, h, b, ha, hh, hb, o.yaw || 0, 0.8, o.skip || 0); M.m.identity(); }
    if (o.hollow) { const [x, z] = this.w(a, b, h + hh); this.Z.floor(x, z, ha, hb, this.yaw, this.y + h + hh); return; }   /* a step too narrow to have a side */
    if (o.solid === false) return; const n = this.lean ? Math.max(1, Math.ceil(hh / 1.3)) : 1; for (let i = 0; i < n; i++) { const lo = h - hh + 2 * hh * i / n, hi = lo + 2 * hh / n, [x, z] = this.w(a, b, (lo + hi) / 2); this.Z.box(x, z, ha, hb, this.yaw + (o.yaw || 0), this.y + lo, this.y + hi); }
    if (o.stand) { const [x, z] = this.w(a, b, h + hh); this.Z.floor(x, z, ha, hb, this.yaw + (o.yaw || 0), this.y + h + hh); }
  }
  draw(fn) { this.M.m.copy(this.mat); fn(this.M); this.M.m.identity(); }
  /* a wall along its a or its b (`along`), at `off`, from `s0` to `s1` and `lo` to `hi`, with holes in it: [from, to, low, high] */
  wall(along, off, s0, s1, lo, hi, th, ink, surf, holes = [], o = {}) {
    const cuts = [...new Set([s0, s1, ...holes.flatMap((q) => [q[0], q[1]])])].filter((k) => k >= s0 && k <= s1).sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) { const p = cuts[i - 1], q = cuts[i], m = (p + q) / 2; let runs = [[lo, hi]]; for (const g of holes) if (m > g[0] && m < g[1]) runs = runs.flatMap(([a, b]) => (g[3] <= a || g[2] >= b ? [[a, b]] : [[a, g[2]], [g[3], b]].filter((r) => r[1] - r[0] > 0.02)));
      for (const [a, b] of runs) { if (along === 'a') this.box(m, (a + b) / 2, off, (q - p) / 2, (b - a) / 2, th, ink, surf, { jit: 0.05, ...o }); else this.box(off, (a + b) / 2, m, th, (b - a) / 2, (q - p) / 2, ink, surf, { jit: 0.05, ...o }); } }
  }
}

/* ---------------- the houses ---------------- */
const LIME = [0xc3b79c, 0xb4ab95, 0xc9bb9a, 0xa99f8a, 0xbba68a], TILE = [0xb0613f, 0xa45a3d, 0xb97048], SLATE = [0x74828a, 0x68767f, 0x808b8d], OAK = 0x5a4833, OAK2 = 0x6d573c, DARK = 0x2e3a3a, STONE = [0xa79d89, 0x9b927f, 0xb2a893], IRON = 0x3c3a36;
/* down, across, half its length, half its depth, its walls, its roof's rise, its turn, how much of its roof is gone */
const HOUSES = [
  [-17, -13, 4.2, 3, 2.9, 2.2, 0.35, 0.1], [-14, 24, 4.4, 3.1, 2.9, 2.3, -0.2, 0.3], [-3, -22, 4, 3, 2.8, 2.3, 1.35, 0], [2, 19, 3.8, 2.9, 2.8, 2.2, 1.7, 0.5], [-31, -1, 4.6, 3.2, 2.8, 2.3, 1.2, 0.15], [-27, -27, 3.6, 2.8, 2.7, 2.1, 0.7, 0.8], [-28, 19, 3.8, 2.8, 2.7, 2.1, -0.5, 0],
  [21, -19, 4.6, 3.4, 4.5, 2.8, 0.05, 0.15], [33, -19.5, 4.6, 3.8, 5, 2.9, 0, 0], [46.5, -19, 4.4, 3.8, 4.8, 2.9, 0.04, 0.35], [21, 18, 4.4, 3.4, 4.6, 2.7, -0.06, 0], [31, 20.5, 3.9, 4, 5.1, 2.7, 1.57, 0.2], [27, -37, 4.4, 3.2, 4.2, 2.6, 0.3, 0.6], [33, 37, 4.6, 3.3, 4.4, 2.6, -0.2, 0.1], [47.5, 35, 4, 3.2, 4.6, 2.7, 0.1, 0], [47.5, -34, 4.2, 3.2, 4.4, 2.7, -0.1, 0.1], [14, 33, 3.8, 3, 3.6, 2.4, 0.5, 0.9],
  [59.5, 9, 4.2, 3.8, 7, 3, 0, 0.1], [60, 22, 4, 4, 7.2, 3, 1.57, 0], [72, -10, 3.6, 4.2, 7.1, 3, 0, 0.25], [60, -27, 3.9, 3.8, 6.8, 2.9, 1.57, 0.1], [72, -24, 3.6, 4, 6.6, 2.9, 0.05, 0.5], [72.5, 30, 3.6, 4, 6.9, 3, 0, 0], [60, 37, 4, 3.2, 6.2, 2.7, 0.2, 0.7],
];
const lowest = (u, v, r) => { let y = 1e9; for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) y = Math.min(y, bedAt(...at(u + a, v + b))); return y; };
const leanOf = (u, R) => (u < 12 ? 0.012 : u < 54 ? 0.045 : 0.075) * R.range(0.5, 1.5);
/* a roof from its eaves' height, ridge along a: strips of it, some gone and the rafters bare */
function roof(P, R, ha, hb, h, rise, ink, gone, over = 0.35, solid = true) {
  const n = Math.max(3, Math.round(ha * 2 / 1.15)), hole = R.range(-0.7, 0.7) * ha; P.draw((M) => {
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = lerp(-ha - over, ha + over, i / n), b = lerp(-ha - over, ha + over, (i + 1) / n), e = [a, h - over * rise / hb, s * (hb + over)], f = [b, h - over * rise / hb, s * (hb + over)], r0 = [a, h + rise, 0], r1 = [b, h + rise, 0], open = Math.abs((a + b) / 2 - hole) < gone * ha * 1.1 && R() < 0.4 + gone * 0.55;
      M.ink(OAK, SURF.wood, 0.1); if (open || i === 0) { const g = (q, d) => [q[0] + d, q[1] - 0.06, q[2]]; M.quad(g(e, -0.07), g(e, 0.07), g(r0, 0.07), g(r0, -0.07)); }
      if (open) { if (R() < 0.45) { const k = R.range(0.35, 0.6), m = [a, lerp(e[1], r0[1], k), e[2] * (1 - k)], o = [b, lerp(f[1], r1[1], k), f[2] * (1 - k)]; M.ink(ink, SURF.stone, 0.2); M.quad(e, f, o, m, 0.8, 0.8, 1, 1); } continue; }
      M.ink(ink, SURF.stone, 0.14); M.quad(e, f, r1, r0, 0.8, 0.8, 1.05, 1.05); }
    if (gone < 0.6) M.ink(ink, SURF.block, 0.1).box(0, h + rise, 0, ha + over, 0.09, 0.14); });
  if (solid) for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4; P.box(0, h + rise * k, 0, ha, rise / 8, hb * (1 - k) + 0.12, 0, 0, { draw: false }); }
}
const ends = (P, ha, hb, h, rise, ink) => P.draw((M) => { M.ink(ink, SURF.plaster, 0.06); for (const s of [-1, 1]) M.tri([s * ha, h, hb], [s * ha, h, -hb], [s * ha, h + rise, 0]); });
const pane = (P, R, a, h, b, hw, hh, side) => { const o = 0.05, S = side < 2, q = side % 2 ? 1 : -1, put = (da, dh, d, wa, wh, ink, surf) => (S ? P.box(a + da, h + dh, b + q * d, wa, wh, 0.05, ink, surf, { solid: false }) : P.box(a + q * d, h + dh, b + da, 0.05, wh, wa, ink, surf, { solid: false }));
  put(0, 0, o, hw + 0.12, hh + 0.12, 0x9a8f79, SURF.block); put(0, 0, o + 0.05, hw, hh, DARK, SURF.plain); if (R() < 0.6) put(-hw * 1.5, 0, o + 0.07, hw * 0.5, hh, OAK2, SURF.wood); if (R() < 0.45) put(hw * 1.5, -R.range(0, 0.2), o + 0.07, hw * 0.5, hh, OAK2, SURF.wood); };
function house(M, Z, R, [u, v, ha, hb, h, rise, turn, gone]) {
  let y = lowest(u, v, Math.min(ha, hb)) - 0.15; y = Math.min(y, TOP - 0.75 - h - rise); const [x, z] = at(u, v), P = new Put(M, Z, x, y, z, turn, leanOf(u, R)), wall = R.pick(LIME), tile = R() < 0.55 ? R.pick(TILE) : R.pick(SLATE);
  P.box(0, h / 2, 0, ha, h / 2, hb, wall, R() < 0.35 ? SURF.stone : SURF.plaster, { skip: 3, jit: 0.04 }); ends(P, ha, hb, h, rise, wall); P.box(0, h - 0.55, 0, ha - 0.05, 0.1, hb - 0.05, 0x7a7156, SURF.plain, { solid: false });
  if (h > 4) { P.box(0, h * 0.5, 0, ha + 0.07, 0.12, hb + 0.07, OAK, SURF.wood, { solid: false, skip: 3 }); for (const s of [-1, 1]) for (const t of [-1, 1]) P.box(s * ha, h / 2, t * hb, 0.13, h / 2, 0.13, OAK, SURF.wood, { solid: false }); }
  const rows = Math.max(1, Math.round(h / 2.5)); for (let r = 0; r < rows; r++) { const hh = h * (r + 0.55) / rows; for (const side of [0, 1]) for (const a of [-0.55, 0.05, 0.6]) if (R() < 0.75) pane(P, R, a * ha, hh, side ? hb : -hb, 0.42, 0.5, side); for (const side of [2, 3]) if (R() < 0.7) pane(P, R, side === 3 ? ha : -ha, hh, R.range(-0.4, 0.4) * hb, 0.4, 0.48, side); }
  { const s = R() < 0.5 ? 1 : -1, a = R.range(-0.4, 0.4) * ha; P.box(a, 1.05, s * (hb + 0.04), 0.6, 1.05, 0.06, OAK2, SURF.wood, { solid: false }); P.box(a, 2.2, s * (hb + 0.06), 0.78, 0.13, 0.12, 0x9a8f79, SURF.block, { solid: false }); }
  roof(P, R, ha, hb, h, rise, tile, gone); if (gone < 0.75) { const a = (R() < 0.5 ? -1 : 1) * ha * 0.72, t = Math.min(h + rise + 0.55, TOP - y - 0.1); P.box(a, (h + t) / 2, 0.3, 0.42, (t - h) / 2, 0.42, R.pick(STONE), SURF.stone); P.box(a, t, 0.3, 0.5, 0.08, 0.5, 0x8b8272, SURF.block, { solid: false }); }
}

/* ---------------- the church ---------------- */
const PALE = [0xb9ae98, 0xb1a690, 0xc0b6a1, 0xa99e8a];
function church(up, low, Z, R) {
  const A = new Put(up, Z, 0, 0, 0), B = new Put(low, Z, 0, 0, 0), T = 0.5, off = OUT - T;
  /* the tower's four walls. Each course of storeys is a piece, and what is under the sea is the other mesh's */
  const face = (along, side, holes) => { for (const [lo, hi, P] of [[FOOT - 1.5, 0, B], [0, 5, A], [5, 10, A], [10, TOPS, A]]) P.wall(along, side * off, along === 'a' ? -OUT : -OUT + 2 * T, along === 'a' ? OUT : OUT - 2 * T, lo, hi, T, PALE[(side > 0 ? 1 : 0) + (along === 'a' ? 2 : 0)], SURF.stone, holes); };
  face('b', -1, [[-1, 1, LAND, 3.4], [0.6, 2, RING, 11.2], [-2.2, -1.4, 12, 13.6]]);            /* toward the quay ships lie at: the way in, and the ringers' window */
  face('b', 1, [[-1.7, 1.7, FOOT, -4.4], [-1.9, -0.5, 5.4, 7.6], [0.9, 1.7, 11.5, 13.2]]);      /* the church's side: its arch, under water, and the window out */
  face('a', -1, [[-0.5, 0.4, 1.6, 3.2], [0.9, 1.7, 10.6, 12.2]]); face('a', 1, [[-1.2, -0.3, 6.6, 8.4], [0.4, 1.3, 12.6, 14.2], [-0.6, 0.6, -5, -2.6]]);
  /* its corners, stepped; a band at each storey; the green line where the sea has been */
  for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box(a * OUT, (FOOT - 1.5) / 2, b * OUT, 0.55, (1.5 - FOOT) / 2, 0.55, 0xa1967f, SURF.block); A.box(a * OUT, 1.9, b * OUT, 0.42, 1.9, 0.42, 0xa1967f, SURF.block); A.box(a * OUT, 7.2, b * OUT, 0.24, 3.6, 0.24, 0xa1967f, SURF.block, { solid: false }); }
  for (const y of [8.3, 14.9]) for (const s of [-1, 1]) { A.box(0, y, s * (OUT + 0.08), OUT + 0.2, 0.16, 0.1, 0xc0b59e, SURF.block, { solid: false }); A.box(s * (OUT + 0.08), y, 0, 0.1, 0.16, OUT + 0.2, 0xc0b59e, SURF.block, { solid: false }); }
  for (const s of [-1, 1]) { A.box(0, 0.12, s * (OUT + 0.02), OUT + 0.04, 0.17, 0.05, 0x4a5636, SURF.plain, { solid: false }); if (s > 0) A.box(s * (OUT + 0.02), 0.12, 0, 0.05, 0.17, OUT + 0.04, 0x4a5636, SURF.plain, { solid: false }); }
  B.box(0, FOOT - 0.4, 0, IN, 0.4, IN, 0x8d8473, SURF.slab, { stand: true });

  /* what one stands on in its three doorways: the wall's own top */
  for (const [a, b, hb, y] of [[-1, 0, 1, LAND], [-1, 1.3, 0.7, RING], [1, -1.2, 0.7, 5.4]]) { const [x, z] = A.w(a * off, b); Z.floor(x, z, T + 0.05, hb, YAW, y); }

  /* ---- the porch: its roof is a landing now, with steps up to it out of the water, and rings in the wall */
  B.box(-OUT - 1.1, (FOOT - 1) / 2, 0, 1.1, (1 - FOOT) / 2, 3.6, 0xa89d87, SURF.stone); A.box(-OUT - 1.1, LAND / 2, 0, 1.1, LAND / 2, 3.6, 0xa89d87, SURF.stone, { stand: true }); A.box(-OUT - 1.1, LAND - 0.08, 0, 1.2, 0.09, 3.7, 0xbab09a, SURF.slab, { solid: false });
  [0.6, 0.3, 0, -0.3, -0.6, -0.9].forEach((y, i) => { const b = 3.6 + 0.4 + i * 0.7; if (y > 0) A.box(-OUT - 1.1, y / 2, b, 1, y / 2, 0.42, 0x9c927d, SURF.block, { stand: true }); B.box(-OUT - 1.1, (FOOT + Math.min(y, 0)) / 2, b, 1, (Math.min(y, 0) - FOOT) / 2, 0.42, 0x9c927d, SURF.block, { stand: y <= 0 }); });
  A.box(-OUT - 1.75, LAND + 0.36, -2.6, 0.38, 0.36, 0.42, STONE[2], SURF.block, { stand: true });   /* a stone to step up to a ship's side by */
  for (const b of [-2.7, 2.7]) { A.box(-OUT - 0.06, 1.75, b, 0.05, 0.12, 0.12, IRON, SURF.plain, { solid: false }); A.draw((M) => { M.ink(IRON); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; M.box(-OUT - 0.16, 1.55 + Math.cos(t) * 0.2, b + Math.sin(t) * 0.2, 0.035, 0.05, 0.05); } }); }

  /* ---- inside: a strip of floor, and past its edge the sea, in a room */
  A.box(-1.9, LAND - 0.15, 0, 1.3, 0.15, IN, OAK2, SURF.wood, { stand: true }); for (const b of [-2.4, -0.9, 0.6, 2.1]) A.box(-0.1, LAND - 0.2, b, R.range(0.6, 1.1), 0.1, 0.12, OAK, SURF.wood, { solid: false, yaw: R.range(-0.05, 0.05) });
  for (const [a, b, y, k] of [[0.1, -2.5, 0.3, 0.55], [1.2, -2.4, -0.35, 0.6]]) { B.box(a, (FOOT + Math.min(y, 0)) / 2, b, k, (Math.min(y, 0) - FOOT) / 2, 0.65, R.pick(STONE), SURF.block, { stand: y <= 0 }); if (y > 0) A.box(a, y / 2, b, k, y / 2, 0.65, R.pick(STONE), SURF.block, { stand: true }); }   /* fallen stones, to climb out by */
  const tread = (a, b, y, ha, hb, o) => A.box(a, y - 0.16, b, ha, 0.16, hb, R.pick(STONE), SURF.block, { stand: true, ...o });
  for (let i = 0; i < 9; i++) tread(-2.2 + i * 0.56, IN - 0.55, LAND + 0.3 * (i + 1), 0.3, 0.55); tread(IN - 0.55, IN - 0.55, 3.6, 0.55, 0.55);
  for (let i = 0; i < 6; i++) tread(IN - 0.55, IN - 1.4 - i * 0.56, 3.6 + 0.3 * (i + 1), 0.55, 0.3); tread(IN - 0.55, -1.7, 5.4, 0.55, 0.55);
  for (let i = 0; i < 9; i++) A.box(IN - 1.2 - i * 0.56, 5.7 + i * 0.3, -IN + 0.02, 0.2, 0.1, 0.03, 0x3f3a32, SURF.plain, { solid: false });   /* where the rest of it stood in the wall */
  /* ---- out at that window: the ledge round the corner, a gap in it, and the stones up the face */
  A.box(OUT + 0.5, 5.2, -2.4, 0.5, 0.2, 2.3, R.pick(STONE), SURF.block, { stand: true }); A.box(2.95, 5.2, -OUT - 0.5, 1.95, 0.2, 0.5, R.pick(STONE), SURF.block, { stand: true });
  for (const [a, y] of [[-0.9, 5.7], [-2.5, 6.7], [-4.1, 7.7]]) A.box(a, y - 0.2, -OUT - 0.48, 0.52, 0.2, 0.48, R.pick(STONE), SURF.block, { stand: true });
  A.box(-OUT - 0.5, 8.5, -3.2, 0.5, 0.2, 1.05, R.pick(STONE), SURF.block, { stand: true }); A.box(-OUT - 0.5, 8.8, 0.4, 0.5, 0.2, 1.7, R.pick(STONE), SURF.block, { stand: true });
  /* ---- the ringers' floor: the ropes, a bench, pegs with nothing on them but one */
  A.box(0, RING - 0.15, 0, IN, 0.15, IN, 0x73593d, SURF.wood, { stand: true }); for (const a of [-2, 0, 2]) A.box(a, RING - 0.42, 0, 0.13, 0.13, IN, OAK, SURF.wood, { solid: false });
  A.box(0.3, RING + 0.42, IN - 0.32, 1.3, 0.05, 0.26, OAK2, SURF.wood, { stand: true }); for (const a of [-0.8, 1.4]) A.box(a, RING + 0.2, IN - 0.32, 0.05, 0.2, 0.22, OAK, SURF.wood, { solid: false });
  for (const [a, b, l] of [[-0.6, -0.3, 4.6], [0.7, 0.5, 3.2], [0.1, -1.2, 5]]) { const [x, z] = A.w(a, b); up.ink(0xb39f74, SURF.cloth, 0.05).drum(x, TOPS - 0.5 - l, z, 0.035, 0.035, l, 5); up.ink(0x8d3b2c, SURF.cloth).drum(x, TOPS - 0.4 - l, z, 0.07, 0.07, 0.7, 6); }
  /* the beam that fell across it, and the ledge it leans on */
  { const y0 = RING, y1 = 12, a0 = -2.3, a1 = 2.1, b = -IN + 0.75, l = a1 - a0, [x, z] = A.w((a0 + a1) / 2, b); A.draw((M) => { M.ink(OAK2, SURF.wood, 0.1); const e = (a, y, d) => [[a, y - 0.32, b - d], [a, y - 0.32, b + d], [a, y, b + d], [a, y, b - d]], p = e(a0 - 0.2, y0 - 0.02, 0.32), q = e(a1 + 0.2, y1, 0.32); for (let i = 0; i < 4; i++) M.quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]); M.quad(p[0], p[1], p[2], p[3]); M.quad(q[3], q[2], q[1], q[0]); }); Z.floor(x, z, l / 2 + 0.15, 0.4, YAW, (k) => y0 + clamp((k + l / 2) / l, 0, 1) * (y1 - y0)); }
  tread(IN - 0.55, -IN + 0.7, 12, 0.55, 0.7); for (let i = 0; i < 9; i++) tread(IN - 0.55, -1.58 + i * 0.433, 12 + 0.32 * (i + 1), 0.55, 0.23); tread(IN - 0.55, IN - 0.55, 14.88, 0.55, 0.55); for (let i = 0; i < 2; i++) tread(IN - 1.4 - i * 0.6, IN - 0.55, 14.88 + 0.24 * (i + 1), 0.32, 0.55);

  /* ---- the top: a stone floor with the stair's hole in it, four piers, and what is left of the arches between them. The spire went with the rest */
  const top = (a0, a1, b0, b1) => A.box((a0 + a1) / 2, TOPS - 0.2, (b0 + b1) / 2, (a1 - a0) / 2, 0.2, (b1 - b0) / 2, 0xaaa08b, SURF.slab, { stand: true, jit: 0.04 }); top(-IN, IN, -IN, 0.4); top(-IN, 0.9, 0.4, IN);
  A.box(IN - 0.55, TOPS - 0.05, 0.3, 0.55, 0.05, 0.12, 0x8f8675, SURF.block, { solid: false });
  for (const [a, b, h] of [[-1, -1, 4.6], [-1, 1, 4.6], [1, -1, 3.4], [1, 1, 1.7]]) { A.box(a * (OUT - 0.55), TOPS + h / 2, b * (OUT - 0.55), 0.6, h / 2, 0.6, R.pick(PALE), SURF.stone); A.box(a * (OUT - 0.55), TOPS + h, b * (OUT - 0.55), 0.68, 0.12, 0.68, 0xc0b59e, SURF.block, { solid: false }); }
  for (const s of [-1, 1]) { A.box(s * (OUT - 0.3), TOPS + 0.09, 0, 0.26, 0.09, OUT - 1.1, 0xaaa08b, SURF.stone, { stand: true }); A.box(0, TOPS + 0.09, s * (OUT - 0.3), OUT - 1.1, 0.09, 0.26, 0xaaa08b, SURF.stone, { stand: true }); }
  /* what is left of the wall round it: whole on the side ships come to and the next, a stump or two over the town, and open on the fourth, over deep water */
  for (const [a, b, ha, hb, h] of [[-OUT + 0.3, 0, 0.26, OUT - 1.1, 0.6], [0, -OUT + 0.3, OUT - 1.1, 0.26, 0.6], [OUT - 0.3, -2.45, 0.26, 0.65, 0.5], [OUT - 0.3, -1.4, 0.26, 0.4, 0.24], [OUT - 0.3, 2.7, 0.26, 0.4, 0.36], [2.5, OUT - 0.3, 0.6, 0.26, 0.5], [-2.7, OUT - 0.3, 0.4, 0.26, 0.3]]) A.box(a, TOPS + 0.18 + h / 2, b, ha, h / 2, hb, R.pick(PALE), SURF.stone, { stand: true });
  /* one arch whole, over the side ships come to, and the springing of the next */
  A.draw((M) => { const arch = (fix, along, n0, n1) => { const n = 10; for (let i = n0; i < n1; i++) { const a = i / n * Math.PI, c = (i + 1) / n * Math.PI, p = (t, r) => [-Math.cos(t) * r, TOPS + 3.1 + Math.sin(t) * r * 0.62], f = (q, d) => (along ? [q[0], q[1], fix + d] : [fix + d, q[1], q[0]]); M.ink(R.pick(PALE), SURF.block, 0.08); const o = [p(a, 3), p(c, 3), p(c, 3.75), p(a, 3.75)]; M.quad(...o.map((q) => f(q, -0.3))); M.quad(...o.map((q) => f(q, 0.3)).reverse()); M.quad(f(o[3], -0.3), f(o[2], -0.3), f(o[2], 0.3), f(o[3], 0.3)); M.quad(f(o[0], 0.3), f(o[1], 0.3), f(o[1], -0.3), f(o[0], -0.3)); } }; arch(-OUT + 0.55, false, 0, 10); arch(-OUT + 0.55, true, 0, 4); });
  /* the frame the bell hangs in */
  for (const b of [-1.15, 1.15]) { A.box(0, TOPS + 1.35, b, 0.13, 1.35, 0.13, OAK, SURF.wood); for (const s of [-1, 1]) A.draw((M) => M.ink(OAK, SURF.wood).quad([s * 1.1, TOPS, b - 0.09], [s * 1.1, TOPS, b + 0.09], [0, TOPS + 1.9, b + 0.09], [0, TOPS + 1.9, b - 0.09])); } A.box(0, TOPS + 2.78, 0, 0.15, 0.13, 1.5, OAK2, SURF.wood, { solid: false });

  /* ---- the church's own half that stayed: its walls and a piece of its roof, against the tower */
  const wall = 0xb4a98f, h = 3.3, hb = 5.2; for (const s of [-1, 1]) B.wall('a', s * hb, OUT, 11, FOOT - 1, FOOT + h, 0.4, wall, SURF.stone, [[6, 7.2, FOOT + 1, FOOT + 2.7], [8.6, 9.8, FOOT + 1, FOOT + 2.7]]); for (const s of [-1, 1]) B.wall('b', OUT + 0.3, s > 0 ? 1.7 : -hb, s > 0 ? hb : -1.7, FOOT - 1, FOOT + h, 0.4, wall, SURF.stone);
  { const P = new Put(low, Z, ...(() => { const [x, z] = at(7.7, 0); return [x, FOOT, z]; })()); roof(P, R, 3.2, hb, h, 2.35, SLATE[0], 0, 0.3, false); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4; P.box(0, h + 2.35 * k, s * hb * (1 - k), 3.2, 0.32, hb / 8 + 0.1, 0, 0, { draw: false }); } }
  /* and the half that went: a storey lower and leaning, its roof's ribs bare */
  const y = bedAt(...at(21, 0)) - 0.35, G = (() => { const [x, z] = at(21, 0.7); return new Put(low, Z, x, y, z, 0.07, 0.07); })();
  for (const s of [-1, 1]) G.wall('a', s * hb, -7, 6.5, -0.4, s > 0 ? 3.4 : 2.7, 0.4, wall, SURF.stone, [[-5.4, -4.2, 0.8, 2.6], [-2.4, -1.2, 0.8, 2.6], [0.6, 1.8, 0.8, 2.6], [3.6, 4.8, 0.8, 2.6]]); G.wall('b', 6.8, -hb, hb, -0.4, 4.3, 0.4, wall, SURF.stone, [[-1.5, 1.5, 1.3, 4.3]]);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { if (i === 2 && s > 0) continue; const a = -6.2 + i * 2.05, k = i === 4 && s < 0 ? 0.55 : 1; G.draw((M) => { M.ink(OAK2, SURF.wood, 0.12); const p = [a, 3.1, s * hb], q = [a, 3.1 + 2.5 * k, s * hb * (1 - k)]; for (const d of [-0.12, 0.12]) M.quad([p[0] + d, p[1], p[2]], [q[0] + d, q[1], q[2]], [q[0] + d, q[1] - 0.3, q[2]], [p[0] + d, p[1] - 0.3, p[2]]); M.quad([p[0] - 0.12, p[1], p[2]], [p[0] + 0.12, p[1], p[2]], [q[0] + 0.12, q[1], q[2]], [q[0] - 0.12, q[1], q[2]]); }); }
  G.box(0, 5.62, 0, 6.6, 0.13, 0.13, OAK, SURF.wood); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) if (R() < 0.8) G.box(-5 + i * 1.7, 0.35, s * 2.4 + R.range(-0.2, 0.2), 0.2, 0.3, 1.5, OAK, SURF.wood, { yaw: R.range(-0.15, 0.15) }); G.box(5.2, 0.55, 0, 0.5, 0.55, 1.3, R.pick(STONE), SURF.block, { stand: true });
}

/* ---------------- what one swims down for ---------------- */
/* the house that still has air in it: its upper room is a dry one, with the sea standing in its stair. `level`: how high */
const AIR_AT = [60, -10.5], CUSTOM_AT = [72.5, 12];
export const AIR = { level: 0, x: 0, z: 0, ha: 2.9, hb: 3.1, yaw: YAW };
export const SPOTS = {};   /* filled as it is built: places the live half needs, in the town's numbers */
function airHouse(M, Z, R) {
  const [x, z] = at(...AIR_AT), y = lowest(...AIR_AT, 2.5) - 0.1, P = new Put(M, Z, x, y, z), ha = 3.4, hb = 3.6, f = 4.6, h = 7.2, wall = 0xc9bb9a; Object.assign(AIR, { x, z, level: y + f - 0.3 });
  P.box(0, 0.05, 0, ha, 0.1, hb, 0x8b816d, SURF.slab, { stand: true });
  /* its door is on the street, and stands open; its shutters are to, over the room that is dry */
  for (const [al, off, w, holes] of [['a', -hb, ha, []], ['a', hb, ha, [[-1.6, 0, 0, 2.4]]], ['b', -ha, hb, [[-1, 0.4, 1, 2.6]]], ['b', ha, hb, []]]) P.wall(al, off + (off > 0 ? -0.25 : 0.25), -w + (al === 'b' ? 0.5 : 0), w - (al === 'b' ? 0.5 : 0), 0, h, 0.25, wall, SURF.plaster, holes);
  P.box(-1.75, 1.15, hb + 0.75, 0.05, 1.15, 0.75, OAK2, SURF.wood); P.box(-0.8, 2.52, hb + 0.05, 1, 0.13, 0.12, 0x9a8f79, SURF.block, { solid: false }); for (const s of [-1, 1]) for (const t of [-1, 1]) P.box(s * ha, h / 2, t * hb, 0.14, h / 2, 0.14, OAK, SURF.wood, { solid: false });
  P.box(0, f - 0.15, 0, ha + 0.08, 0.13, hb + 0.08, OAK, SURF.wood, { solid: false, skip: 3 });
  for (const [a, b, side] of [[-1.3, hb, 1], [1.5, hb, 1], [0.2, -hb, 0], [ha, -0.6, 3], [-ha, 1, 2]]) { const S = side < 2, q = side % 2 ? 1 : -1; if (S) { P.box(a, f + 1.35, b + q * 0.06, 0.62, 0.66, 0.05, 0x9a8f79, SURF.block, { solid: false }); for (const s of [-1, 1]) P.box(a + s * 0.27, f + 1.35, b + q * 0.12, 0.24, 0.55, 0.04, 0x4c6a62, SURF.wood, { solid: false }); } else { P.box(a + q * 0.06, f + 1.35, b, 0.05, 0.66, 0.62, 0x9a8f79, SURF.block, { solid: false }); for (const s of [-1, 1]) P.box(a + q * 0.12, f + 1.35, b + s * 0.27, 0.04, 0.55, 0.24, 0x4c6a62, SURF.wood, { solid: false }); } }
  /* the floor of the dry room, but for the stair's well, and its steps going down into the water */
  const fl = (a0, a1, b0, b1) => P.box((a0 + a1) / 2, f - 0.17, (b0 + b1) / 2, (a1 - a0) / 2, 0.17, (b1 - b0) / 2, 0x7d6446, SURF.wood, { stand: true }); fl(-2.9, 0.2, -3.1, 3.1); fl(0.2, 2.9, -0.2, 3.1); fl(2.7, 2.9, -3.1, -0.2);
  [0.31, 0.62, 0.93, 1.24, 1.55].forEach((d, i) => P.box(i ? 0.57 + i * 0.34 : 0.47, f - d - 0.12, -2.2, i ? 0.18 : 0.28, 0.12, 0.88, OAK2, SURF.wood, { hollow: true })   /* the top one is as wide as a body, which the floor's edge would else hold off it */); for (let i = 0; i < 6; i++) P.box(2.3, 0.4 + i * 0.5, -2.7 + i * 0.05, 0.5, 0.07, 0.3, OAK2, SURF.wood, { solid: false });
  /* its ceiling, tight as a boat's bottom, and the roof over it: every tile there */
  P.box(0, h + 0.1, 0, ha, 0.14, hb, 0x5d4c37, SURF.wood); ends(P, ha, hb, h, 2.7, wall); roof(P, R, ha, hb, h, 2.7, SLATE[1], 0); P.box(-2.3, h + 2, 0.6, 0.42, 1.2, 0.42, STONE[0], SURF.stone);
  /* somebody's room: a table with a loaf cut into, one stool, a bed made, a pair of boots by the well, dry */
  P.box(-1.3, f + 0.72, 1.3, 0.75, 0.04, 0.45, 0x7a6040, SURF.wood); for (const s of [-1, 1]) for (const t of [-1, 1]) P.box(-1.3 + s * 0.65, f + 0.35, 1.3 + t * 0.36, 0.045, 0.35, 0.045, OAK, SURF.wood, { solid: false });
  P.draw((K) => { K.ink(0xc28a4a, SURF.plain, 0.05).log(-1.6, f + 0.85, 1.25, 0.1, 0.2, 9, 0.4); K.ink(0xe9d3a2, SURF.plain).box(-1.38, f + 0.8, 1.42, 0.05, 0.035, 0.09, 0.5); K.ink(0x9b9484).box(-1.24, f + 0.77, 1.2, 0.012, 0.008, 0.13, 0.3); K.ink(0x8d8067).drum(-0.95, f + 0.76, 1.45, 0.05, 0.06, 0.1, 8); K.ink(0xd9cba6).drum(-1.15, f + 0.76, 1.1, 0.035, 0.03, 0.16, 7); K.ink(0x74664f).drum(-1.15, f + 0.755, 1.1, 0.1, 0.1, 0.02, 10); });
  P.box(-1.3, f + 0.24, 2.15, 0.22, 0.24, 0.22, OAK2, SURF.wood); P.box(-2.2, f + 0.25, -1.9, 0.55, 0.25, 1.05, OAK2, SURF.wood); P.box(-2.2, f + 0.56, -1.9, 0.5, 0.07, 1, 0xb7a985, SURF.cloth, { solid: false }); P.box(-2.2, f + 0.63, -1.6, 0.54, 0.05, 0.7, 0x6c3b30, SURF.cloth, { solid: false }); P.box(-2.2, f + 0.68, -2.7, 0.35, 0.07, 0.2, 0xd6ccb2, SURF.cloth, { solid: false });
  for (const s of [-1, 1]) { P.box(-0.25 + s * 0.13, f + 0.17, -0.65, 0.07, 0.17, 0.08, 0x4b3826, SURF.cloth, { solid: false, yaw: s * 0.1 }); P.box(-0.25 + s * 0.13, f + 0.05, -0.53, 0.065, 0.05, 0.13, 0x4b3826, SURF.cloth, { solid: false, yaw: s * 0.1 }); }
  const p = (a, b, hh) => { const [X, Zz] = P.w(a, b, hh); return [X, y + hh, Zz]; };
  SPOTS.candle = p(-1.15, 1.1, f + 0.98); SPOTS.chinks = [p(-1.3, hb + 0.17, f + 1.35), p(1.5, hb + 0.17, f + 1.35), p(0.2, -hb - 0.17, f + 1.35), p(ha + 0.17, -0.6, f + 1.35), p(-ha - 0.17, 1, f + 1.35)]; SPOTS.well = [...p(1.45, -1.65, 0).filter((_, i) => i !== 1), 1.25, 1.45]; SPOTS.airDoor = p(-0.8, hb + 1.6, 1.4); SPOTS.leak = p(1.5, hb + 0.3, f + 2); SPOTS.airFloor = p(0, 0.6, f);
}
/* the harbour's own house, on the quay: a bell in its cote, its one door on the side away from the town, and what was kept in its upper room */
function customs(M, Z, R) {
  const [x, z] = at(...CUSTOM_AT), y = lowest(...CUSTOM_AT, 2.8) - 0.05, P = new Put(M, Z, x, y, z), ha = 3.7, hb = 4.3, f = 3.6, h = 6.9, wall = 0xb0a68f;
  P.box(0, 0.05, 0, ha, 0.1, hb, 0x857c69, SURF.slab, { stand: true });
  for (const [al, off, w, holes] of [['a', -hb, ha, [[-0.6, 0.6, f + 1.1, f + 2.2]]], ['a', hb, ha, []], ['b', -ha, hb, []], ['b', ha, hb, [[-3.1, -1.4, 0, 2.7]]]]) P.wall(al, off + (off > 0 ? -0.3 : 0.3), -w + (al === 'b' ? 0.6 : 0), w - (al === 'b' ? 0.6 : 0), 0, h, 0.3, wall, SURF.stone, holes);
  for (const a of [-0.35, 0, 0.35]) P.box(a, f + 1.65, -hb + 0.3, 0.035, 0.55, 0.035, IRON, SURF.plain); P.box(ha + 0.1, 2.85, -2.25, 0.14, 0.16, 1.1, 0xc0b59e, SURF.block, { solid: false }); P.box(ha + 0.75, 1.3, -1.35, 0.75, 1.3, 0.05, OAK2, SURF.wood);
  for (const b of [-2.6, 0, 2.6]) { P.box(-ha - 0.05, 1.7, b, 0.05, 0.75, 0.5, 0x9a8f79, SURF.block, { solid: false }); P.box(-ha - 0.1, 1.7, b, 0.03, 0.62, 0.38, DARK, SURF.plain, { solid: false }); P.box(-ha - 0.1, 5, b, 0.05, 0.6, 0.45, OAK2, SURF.wood, { solid: false }); P.box(ha + 0.08, 5, b, 0.05, 0.6, 0.45, OAK2, SURF.wood, { solid: false }); }
  /* the upper floor, whose one hole is at the far end from the door; a counter, scales, casks, and shelves of nothing */
  const fl = (a0, a1, b0, b1) => P.box((a0 + a1) / 2, f - 0.15, (b0 + b1) / 2, (a1 - a0) / 2, 0.15, (b1 - b0) / 2, 0x6d573c, SURF.wood, { stand: true }); fl(-3.1, 3.1, -3.7, 1.9); fl(-0.7, 3.1, 1.9, 3.7);
  P.box(0.2, 0.55, 0.4, 0.4, 0.5, 2, OAK2, SURF.wood, { stand: true }); for (const [a, b, r] of [[-2.4, -3, 0.42], [-1.4, -3.1, 0.38], [2.4, 3, 0.42], [2.3, 2, 0.4]]) { const [X, Zz] = P.w(a, b, 0.5); M.ink(OAK2, SURF.wood, 0.1).drum(X, y + 0.1, Zz, r * 0.9, r * 0.9, 1.05, 10); M.ink(IRON).drum(X, y + 0.4, Zz, r * 0.94, r * 0.94, 0.08, 10); Z.circle(X, Zz, r * 0.9, y, y + 1.15); }
  for (let i = 0; i < 6; i++) P.box(-2.9 + i * 0.36, 0.3 + i * 0.5, 3.3, 0.18, 0.06, 0.4, OAK2, SURF.wood, { solid: false }); for (const hh of [0.5, 1.1, 1.7]) P.box(-2.9, f + hh, -1, 0.2, 0.03, 1.6, OAK, SURF.wood, { solid: false }); for (let i = 0; i < 7; i++) P.box(-2.9, f + 0.66 + (i % 2) * 0.6, -2.3 + i * 0.42, 0.13, 0.13, 0.05 + (i % 3) * 0.02, [0x5b2f22, 0x3d4a3a, 0x64512f][i % 3], SURF.cloth, { solid: false });
  P.box(0, h + 0.08, 0, ha, 0.1, hb, OAK, SURF.wood); { const G = new Put(M, Z, x, y, z, Math.PI / 2); ends(G, hb, ha, h, 2.6, wall); roof(G, R, hb, ha, h, 2.6, TILE[0], 0); }
  /* its cote, on the ridge's end */
  const c = h + 2.1; for (const s of [-1, 1]) for (const t of [-1, 1]) P.box(s * 0.55, c + 0.55, -hb + 1 + t * 0.55, 0.09, 0.85, 0.09, 0xb9ae98, SURF.block, { solid: false }); P.box(0, c - 0.25, -hb + 1, 0.75, 0.2, 0.75, 0xa79d89, SURF.block); P.box(0, c + 1.45, -hb + 1, 0.8, 0.1, 0.8, 0x74828a, SURF.block);
  const p = (a, b, hh) => { const [X, Zz] = P.w(a, b, hh); return [X, y + hh, Zz]; };
  SPOTS.answer = p(0, -hb + 1, c + 1.3); SPOTS.chest = { at: p(2.35, -2.2, f), yaw: YAW + Math.PI / 2 + Math.PI }; SPOTS.door = p(ha + 1.8, -2.25, 1.4); SPOTS.hatch = p(-1.9, 2.8, 1.6);
}

/* ---------------- the rest of it: the square, the quay, the mill ---------------- */
export const MILL = { u: 66, v: -47, hub: -10.2, r: 5.9 };
function rest(M, Z, R) {
  const P = (u, v, turn = 0, lean = 0, y = bedAt(...at(u, v))) => { const [x, z] = at(u, v); return new Put(M, Z, x, y, z, turn, lean); };
  /* the well: a drum of stone, its two posts, its winch, and the bucket still on it */
  { const [x, z] = at(40.5, 0), y = bedAt(x, z); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; M.ink(R.pick(STONE), SURF.block, 0.1).box(x + Math.cos(a) * 1.15, y + 0.45, z + Math.sin(a) * 1.15, 0.2, 0.5, 0.32, -a); } M.ink(DARK).drum(x, y + 0.1, z, 1, 1, 0.05, 12); Z.circle(x, z, 1.35, y - 1, y + 0.9); const w = P(40.5, 0, 0, 0.03); for (const s of [-1, 1]) w.box(0, 1.2, s * 1.2, 0.1, 1.3, 0.1, OAK, SURF.wood); w.box(0, 2.1, 0, 0.12, 0.12, 1.2, OAK2, SURF.wood); w.draw((K) => { K.ink(0xb39f74, SURF.cloth).box(0, 1.6, 0.1, 0.02, 0.45, 0.02); K.ink(OAK2, SURF.wood).drum(0, 0.95, 0.1, 0.17, 0.22, 0.34, 9); }); for (const s of [-1, 1]) w.draw((K) => K.ink(SLATE[1], SURF.stone, 0.1).quad([s * 0.95, 2.35, -1.5], [s * 0.95, 2.35, 1.5], [0, 3, 1.5], [0, 3, -1.5])); }
  /* the market: counters of stone in two rows, poles, and rags of their awnings */
  for (const [u, v] of [[34, -7], [38, -8], [44, -7.5], [48, -7], [34.5, 7.5], [47.5, 7]]) { const q = P(u, v, R.range(-0.06, 0.06), 0.04); q.box(0, 0.5, 0, 1.3, 0.08, 0.6, R.pick(STONE), SURF.slab, { stand: true }); for (const s of [-1, 1]) { q.box(s * 0.95, 0.2, 0, 0.15, 0.3, 0.5, R.pick(STONE), SURF.block); q.box(s * 1.35, 1.2, -0.75, 0.05, 1.25, 0.05, OAK, SURF.wood, { solid: false }); if (R() < 0.8) q.box(s * 1.35, 1, 0.75, 0.05, 1, 0.05, OAK, SURF.wood, { solid: false }); } const ink = R.pick([0x9b4a38, 0xb79c62, 0x5f7f78]); q.draw((K) => { for (let i = 0; i < 5; i++) if (R() < 0.75) { const a = -1.35 + i * 0.54; K.ink(ink, SURF.cloth, 0.2).quad([a, 2.42, -0.78], [a + 0.5, 2.42, -0.78], [a + 0.48, 2.05 - R() * 0.4, R.range(0.1, 0.8)], [a, 2.05 - R() * 0.3, R.range(0.1, 0.8)]); } }); if (R() < 0.7) q.draw((K) => K.ink(0xa08a66, SURF.wood, 0.1).drum(R.range(-0.8, 0.8), 0.58, 0, 0.24, 0.3, 0.2, 9)); }
  /* the market hall, open on every side: pillars and arches with a roof on them, to swim through */
  { const q = P(43, 20, 0, 0.05, lowest(43, 20, 4) - 0.1), ha = 5.4, hb = 4.2, h = 4; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -ha + 0.4 + i * (2 * ha - 0.8) / 3; q.box(a, h / 2, s * (hb - 0.4), 0.38, h / 2, 0.38, R.pick(STONE), SURF.block); q.box(a, h - 0.35, s * (hb - 0.4), 0.55, 0.15, 0.55, 0xc0b59e, SURF.block, { solid: false }); } for (const s of [-1, 1]) q.box(0, h + 0.3, s * (hb - 0.4), ha, 0.32, 0.4, 0xb4a98f, SURF.stone); for (const s of [-1, 1]) q.box(s * (ha - 0.4), h + 0.3, 0, 0.4, 0.32, hb - 0.8, 0xb4a98f, SURF.stone); q.box(0, 0.12, 0, ha + 0.3, 0.12, hb + 0.3, 0x948a76, SURF.slab, { stand: true }); ends(q, ha, hb, h + 0.6, 2.6, 0xb4a98f); roof(q, R, ha, hb, h + 0.6, 2.6, TILE[1], 0.35); q.box(1, 0.7, 0.3, 0.9, 0.45, 0.6, STONE[0], SURF.block); }
  /* a cart on its side in the street, a sign, lamps on their posts leaning all one way */
  { const q = P(56, 1.2, 0.8, 0.1); q.box(0, 0.7, 0, 1.2, 0.5, 0.08, OAK2, SURF.wood); q.box(0, 0.35, 0.5, 1.2, 0.05, 0.5, OAK2, SURF.wood); q.draw((K) => { for (const y of [0.3, 1.35]) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; K.ink(OAK, SURF.wood).box(0.1 + Math.cos(a) * 0.55, 0.75 + Math.sin(a) * 0.55, -0.25 - (y > 1 ? 0 : 1.1), 0.18, 0.05, 0.05); } }); }
  for (const [u, v] of [[31, -11.5], [50, -11.5], [31, 11.5], [50.5, 11.5], [64, 3.6], [74.5, -3.8], [-9, -4]]) { const q = P(u, v, 0, 0.1); q.box(0, 1.5, 0, 0.07, 1.6, 0.07, IRON, SURF.plain); q.box(0, 3.2, 0, 0.2, 0.25, 0.2, 0x55706a, SURF.plain, { solid: false }); q.box(0, 3.5, 0, 0.26, 0.05, 0.26, IRON, SURF.plain, { solid: false }); }
  /* the quay: its edge, its posts, two boats on the harbour's floor that never slipped their ropes, and a crane */
  for (let i = 0; i < 9; i++) { const v = -36 + i * 9, q = P(80.6, v, 0, 0.03, -15.3); q.box(0, -3, 0, 1.1, 3.4, 4.45, R.pick(STONE), SURF.stone, { stand: true }); q.box(0.7, 0.75, R.range(-3, 3), 0.2, 0.4, 0.2, IRON, SURF.plain); }
  for (const [u, v, t] of [[89, -14, 1.4], [90, 6, 1.75], [88.5, 24, 1.5]]) { const q = P(u, v, t, 0.12); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const f = (k) => 1.35 * Math.sqrt(Math.max(0, 1 - ((k / 6) * 2 - 1) ** 2 * 0.96)), a = -4 + i * 8 / 6, b = a + 8 / 6; q.draw((K) => { K.ink(R.pick([OAK2, 0x5f6d5c, 0x7a6a4c]), SURF.wood, 0.15); K.quad([a, 1.15, s * f(i)], [b, 1.15, s * f(i + 1)], [b, 0, s * f(i + 1) * 0.35], [a, 0, s * f(i) * 0.35]); }); } q.box(0, 0.5, 0, 3.4, 0.5, 0.9, 0, 0, { draw: false }); for (const a of [-1.8, 0.2, 2]) q.box(a, 0.85, 0, 0.16, 0.04, 1.15, OAK, SURF.wood, { solid: false }); q.box(1, 2.2, 0, 0.08, 2.2, 0.08, OAK, SURF.wood); q.draw((K) => K.ink(0xa8946a, SURF.cloth).quad([-3.9, 1.1, -0.04], [-3.9, 1.1, 0.04], [-8.5, 4.6, 0.04], [-8.5, 4.6, -0.04])); }
  { const q = P(79.6, 27, 0, 0.08, -15); q.box(0, 2.6, 0, 0.22, 2.6, 0.22, OAK, SURF.wood); q.box(2, 5.1, 0, 2.6, 0.15, 0.15, OAK, SURF.wood); q.box(4.3, 3.9, 0, 0.03, 1.1, 0.03, IRON, SURF.plain, { solid: false }); }
  /* the mill: its tower and its cap. Its sails are the live half's, and go round */
  { const [x, z] = at(MILL.u, MILL.v), y = lowest(MILL.u, MILL.v, 2.5) - 0.2, h = MILL.hub - y + 0.8; const n = 12; for (let k = 0; k < 6; k++) M.ink(R.pick(LIME), SURF.stone, 0.08).drum(x + UX * k * 0.09, y + h * k / 6, z + UZ * k * 0.09, 2.9 - k * 0.16, 2.9 - (k + 1) * 0.16, h / 6, n, false); M.ink(SLATE[0], SURF.stone, 0.1).drum(x + UX * 0.55, y + h, z + UZ * 0.55, 2.25, 0.3, 1.9, n); Z.circle(x, z, 2.7, y - 1, y + h * 0.5); Z.circle(x + UX * 0.4, z + UZ * 0.4, 2.3, y + h * 0.5, y + h + 0.7); const q = P(MILL.u, MILL.v, 0, 0, y); q.box(0, 1.1, 2.75, 0.6, 1.1, 0.2, OAK2, SURF.wood, { solid: false }); SPOTS.mill = [x + UX * 0.45, MILL.hub, z + UZ * 0.45]; }
  /* what fell, along the breaks' feet and against the walls; and garden walls */
  for (let i = 0; i < 190; i++) { const b = i % 3 ? BREAKS[i % 2][0] + R.range(-0.5, 4.5) : R.range(-30, 78), v = R.range(-42, 42); if (Math.abs(v) < 3 && b > 27) continue; const [x, z] = at(b, v), s = R.range(0.2, 0.85), y = bedAt(x, z); M.ink(R.pick([...STONE, ...TILE]), SURF.block, 0.2).box(x, y + s * 0.25, z, s, s * 0.5, s * R.range(0.5, 0.9), R() * 6); if (s > 0.6) Z.box(x, z, s * 0.8, s * 0.6, 0, y - 1, y + s * 0.6); }
  for (const [u, v, l, t] of [[-22, -20, 5, 0.3], [-21, 6, 6, 1.4], [-6, 30, 6, -0.2], [16, -28, 5, 0.2], [38, -44, 7, 0], [52, 42, 5, 0.1], [-12, -31, 5, 0]]) { const q = P(u, v, t, 0.05); q.box(0, 0.5, 0, l, 0.8, 0.25, R.pick(STONE), SURF.stone); }
}

/* all of it: `M` draws what stands over the water, `Z` holds what is solid; what is under it is handed back as a mesher of its own (`low`) */
export function buildTown(M, Z) {
  const R = rng('sea:town'), low = new Mesher(3818); ground(low); for (const h of HOUSES) house(low, Z, R, h); church(M, low, Z, R); airHouse(low, Z, R); customs(low, Z, R); rest(low, Z, R); M.m.identity(); low.m.identity();
  SPOTS.low = low; return 160;
}
/* the way up for a check, down the slide and across: [u, v, height, by a jump] */
export const WAY = [[-5.3, 0, 0.9], [-2.6, 0, 0.9], [-2.55, 2.65, 0.9], [2.65, 2.65, 3.6], [2.65, -1.2, 5.4], [4.7, -1.2, 5.4], [4.75, -4.7, 5.4], [1.5, -4.7, 5.4], [-0.9, -4.7, 5.7, 1], [-2.5, -4.7, 6.7, 1], [-4.1, -4.7, 7.7, 1], [-4.7, -3, 8.7, 1], [-4.7, 1.2, 9, 1], [-2.5, 1.2, 9], [-2.6, -2.45, 9], [2.6, -2.45, 12], [2.65, 2.65, 14.88], [1.3, 2.65, 15.6], [-1.2, 2.4, 15.6]];
/* where there might be weed: tops and corners of houses, for the live half */
export const roofsAt = () => HOUSES.map(([u, v, ha, hb, h, rise]) => { const y = Math.min(lowest(u, v, Math.min(ha, hb)) - 0.15, TOP - 0.75 - h - rise); return [...at(u, v), y + h, y + h + rise, ha, hb]; });
