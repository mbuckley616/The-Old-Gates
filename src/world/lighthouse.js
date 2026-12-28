/* global THREE */
// The dark lighthouse (Session 3814; docs/regions/the-sea.md, the first of its seven places): a crag alone in the middle of the sea and a tower
// on the very edge of it, that has stood unlit. It is climbed from outside and in, by anybody at all, and lit.
//   Everything here is in its own numbers: its middle the tower's, y = 0 the sea, a bearing `a` in degrees with x = cos and z = sin (so 90 is
// south, where most ships come from). While a ship is near, the sea's numbers begin at the tower's middle (`PINNED`, game/crossing.js), so what
// is kept by its place (a chest, a bed, the birds) stands still.
//   The way up, which is never one long stair (`WAY`, for a check): the quay in the lee, steps cut in the rock, the door. Inside, the stair is
// gone: only its fallen treads. So round the outside, up the treads that still stand out of the wall over the sea, two gaps to jump; in at a doorway to
// half a floor, whose fallen beam leans over the drop to a window; out on to a ledge, where one way is a hoist's stage with a chest and the other a
// climb from stone to stone; in through the breach to the keeper's room and the bed; up what is left of the stair, out of the last window, and
// by the brackets to the gallery and the lamp. The way down is the plank: the sea is deep under it.
//   The rock is ground (`rockAt`, asked by the sea's own zone), and everything built is floors and walls of this place's deck, which stands still.
// Every size is a first guess.
import { SURF } from './kit.js';
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';

const D = Math.PI / 180, TAU = Math.PI * 2;
/* the heights: the foot, the broken floor, the ledge, the keeper's room, the last window, the lamp */
export const LIGHT = { base: 9, half: 16, ledge: 19.7, room: 26, out: 31, top: 36.5, lamp: 38.7, lee: 45, cliff: 160, quay: { r: 35.4, along: 9, deep: 2.6, top: 2 }, moor: [45, 46.5] /* bearing and distance where a ship lies off the quay */ };
const L = LIGHT, wrap = (d) => ((d + 540) % 360) - 180;
export const at = (a, r) => [Math.cos(a * D) * r, Math.sin(a * D) * r];
export const outer = (y) => lerp(7.6, 5.7, clamp((y - L.base) / (L.top - L.base), 0, 1)), inner = (y) => outer(y) - lerp(1.3, 1, clamp((y - L.base) / (L.top - L.base), 0, 1));

/* ---------------- the rock ---------------- */
const CELL = 0.8, N = 122, HALF = CELL * N / 2; let H = null;
/* how far out the sea begins on a bearing, and how far the level top goes */
const shore = (a) => { const c = Math.exp(-((wrap(a - L.cliff) / 42) ** 2)), e = Math.exp(-((wrap(a - 30) / 45) ** 2)), k = a * D; return 28 + 4.5 * fbm(Math.cos(k) * 1.7 + 4, Math.sin(k) * 1.7, 3, 14) * 2 + 4 * e - 18.2 * c; };
const PATH = [[45, 34, 2], [40, 28.5, 3.3], [28, 23, 5], [36, 17.5, 7], [52, 12.5, 8.8], [60, 8.6, 9]].map(([a, r, y]) => [...at(a, r), y]);
const SPIRES = [[-13, -15, 9, 9], [-20, -7, 6, 5], [9, -21, 7, 6], [-3, -23, 6, 8], [21, -10, 6, 3]];   /* x, z, how wide, how much higher */
/* the rocks off the weather side, that the sea breaks over: x, z, how wide, how high */
const SKERRIES = [[-33, -22, 7, 4.5], [-23, -36, 6, 2.6], [-39, -8, 5, 1.6], [4, -40, 6, 3], [-30, 24, 5, 1.8]];
function height(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x) / D, S = shore(a), flat = Math.min(10.5 + 5 * Math.exp(-((wrap(a - 5) / 32) ** 2)), S - 1.6), n = fbm(x * 0.11, z * 0.11, 4, 9);
  let h; if (r <= flat) h = L.base; else if (r < S) { const t = (r - flat) / (S - flat); h = L.base * (1 - t ** 1.7) + n * 5 * smooth(0, 0.25, t) * smooth(0, 7, S - flat); } else h = -(r - S) * 2.3 + n * 2;
  if (r > flat - 1) for (const [px, pz, w, up] of SPIRES) { const d = Math.hypot(x - px, z - pz) / w; if (d < 1) h += up * (1 - d) ** 0.7 * smooth(flat - 1, flat + 3, r) * (1 + n); }
  if (r > flat && h > -2) { const q = 1.6, s = h / q, f = Math.floor(s); h = lerp(h, (f + smooth(0.45, 0.95, s - f)) * q, 0.75); }   /* it breaks in ledges */
  for (let i = 1; i < PATH.length; i++) { const p = PATH[i - 1], q = PATH[i], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (d < 3) h = lerp(lerp(p[2], q[2], t), h, smooth(1.3, 3, d)); }
  for (const [sx, sz, w, up] of SKERRIES) { const d = Math.hypot(x - sx, z - sz) / w * (1 + n * 0.9); if (d < 3) { let k = up * (1 - d ** 2.4 * 1.15) + fbm(x * 0.32, z * 0.32, 3, 31) * 3.2; const q = Math.floor(k / 1.1); k = lerp(k, (q + smooth(0.5, 0.95, k / 1.1 - q)) * 1.1, 0.8); h = Math.max(h, k); } }
  return Math.max(-26, h);
}
function rock() { if (H) return H; H = new Float32Array((N + 1) * (N + 1)); for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) H[k] = height(i * CELL - HALF, j * CELL - HALF); return H; }
/* the rock's height, as it is drawn */
export function rockAt(x, z) {
  const u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N || j >= N) return -26; const q = rock(), k = j * (N + 1) + i, a = u - i, b = v - j, p00 = q[k], p10 = q[k + 1], p01 = q[k + N + 1], p11 = q[k + N + 2];
  return a + b <= 1 ? p00 + (p10 - p00) * a + (p01 - p00) * b : p11 + (p01 - p11) * (1 - a) + (p10 - p11) * (1 - b);
}
/* its shore, for the surf: a ring of [x, z, and the way out] for the rock and one for each skerry */
export function shoreline() {
  const ring = (mx, mz, n, from) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); let r = from; while (r < 44 && rockAt(mx + c * r, mz + s * r) > 0) r += 0.3; o.push([mx + c * r, mz + s * r, c, s]); } return o; };
  return [ring(0, 0, 120, 8), ...SKERRIES.filter((q) => rockAt(q[0], q[1]) > 0.3).map((q) => ring(q[0], q[1], 32, 0))];
}

const TURF = [0.085, 0.115, 0.04], STONE = [0.2, 0.185, 0.16], WET = [0.05, 0.05, 0.047], WARM = [0.27, 0.215, 0.15];
function drawRock(M) {
  const q = rock(), V = (i, j) => [i * CELL - HALF, q[j * (N + 1) + i], j * CELL - HALF], R = rng('light:rock');
  const ink = (p, up) => {  const n = fbm(p[0] * 0.09 + 3, p[2] * 0.09 + p[1] * 0.12, 3, 21), g = smooth(0.72, 0.9, up) * smooth(3.6, 5.6, p[1] + n * 3), w = smooth(4.4, 1.9, p[1] + n * 2.6), s = 0.82 + 0.28 * (Math.sin(p[1] * 3.1 + n * 9) * 0.5 + 0.5), o = [0, 0, 0]; for (let c = 0; c < 3; c++) { let v = lerp(STONE[c], WARM[c], smooth(-0.1, 0.35, n)) * s; v = lerp(v, TURF[c] * (0.8 + n), g); o[c] = lerp(v, WET[c], w); } return o; };
  const face = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const j = 0.94 + R() * 0.12; for (const p of [a, b, c]) { const o = ink(p, ny); M.corner(p[0], p[1], p[2], nx, ny, nz, o[0] * j, o[1] * j, o[2] * j, SURF.plain, 0); } };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); if (Math.max(a[1], b[1], c[1], d[1]) < -5) continue; face(a, c, b); face(b, c, d); }
}

/* ---------------- the tower ---------------- */
const PALE = [0xb9ae98, 0xb1a690, 0xc0b6a1, 0xa99e8a, 0xb5ab99], SLAB = [0x9b9282, 0xa49a89, 0x928979], OAK = 0x4d3b29, OAK2 = 0x5d4831, IRON = 0x2b2a29, BRASS = 0x9a7434, GREEN = 0x47635a;
const SEG = 10;   /* degrees to a piece of the wall */
/* what is cut out of the wall: from, to, foot, head */
export const HOLES = [[50, 70, L.base, 11.7], [270, 290, L.half, 18.5], [100, 120, L.ledge, 22], [200, 210, L.room, 28.5], [210, 220, L.room, 29], [220, 230, L.room, 28.8], [230, 240, 26.5, 28.1], [250, 270, L.out, 33.3], [320, 330, 17.6, 19], [10, 20, 27.4, 29], [130, 140, 27.2, 29], [80, 90, 33, 34.4], [160, 170, 12.5, 13.7], [0, 10, 13, 14.2]];
/* the treads of the outside stair that fell */
const GONE = new Set([6, 12, 13]);
/* the stones one climbs by: bearing and height */
const STONES = [[165, 20.9], [178, 22.2], [191, 23.5], [204, 24.8]], BRACKETS = [[312, 32.3], [324, 33.6], [336, 34.9]];
export const BED = { x: at(318, 3.5)[0], z: at(318, 3.5)[1], top: L.room + 0.58, floor: L.room };
export const CHEST = { id: 'sea-light', zone: 'sea', x: at(30, outer(L.ledge) + 0.5)[0], z: at(30, outer(L.ledge) + 0.5)[1], y: L.ledge, yaw: Math.atan2(-Math.cos(30 * D), -Math.sin(30 * D)), reach: 2 };
/* the way up, for a check: bearing, distance from the middle, height; `jump`: it is come to by one */
export const WAY = [[45, 35, 2], ...[[40, 28.5], [28, 23], [36, 17.5], [52, 12.5], [84, 8.5]].map(([a, r]) => [a, r, 0]), ...Array.from({ length: 20 }, (_, i) => i + 1).filter((i) => !GONE.has(i)).map((i) => [80 + 10 * i, 0, L.base + 0.35 * i, GONE.has(i - 1)]), [280, 5, 16], [330, 4.2, 16], [14, 4.3, 16], [108, 4.95, 19.7], [110, 7.4, 19.7], [128, 7.4, 19.7], [146, 7.35, 19.7], ...STONES.map(([a, y]) => [a, 7.2, y, true]), [210, 5.6, 26, true], [150, 3.6, 26], [74, 4.7, 26.36], ...Array.from({ length: 12 }, (_, i) => [88 + 14 * i, 4.6, 26 + 5 * (i + 2) / 14]), [262, 4.9, 31], [262, 6.4, 31], [280, 6.65, 31], [298, 6.65, 31], ...BRACKETS.map(([a, y]) => [a, 6.7, y, true]), [349, 6.8, 36.5, true], [30, 6.6, 36.5], [160, 6.5, 36.5]];
/* off that way, from the ledge: to the chest */
export const ASIDE = [[108, 4.95, 19.7], [110, 7.4, 19.7], [96, 7.4, 19.7], [82, 7.4, 19.7], [64, 7.4, 19.7, true], [46, 7.6, 19.7], [36, 8.9, 19.7]];

export function buildLight(M, Z) {
  const R = rng('light'); drawRock(M); M.m.identity();
  const P = (a, r, y) => { const q = at(a, r); return [q[0], y, q[1]]; };
  /* a curved block between two bearings, two distances and two heights: drawn on every side but the bottom's edge, and solid. `stand`: its top is stood on */
  const block = (a0, a1, r0, r1, y0, y1, o = {}) => {
    r0 = Math.max(r0, 0.04); const n = Math.max(1, Math.ceil((a1 - a0) / SEG)), s = o.surf === undefined ? SURF.block : o.surf;
    for (let i = 0; i < n; i++) {
      const b = lerp(a0, a1, i / n), c = lerp(a0, a1, (i + 1) / n); if (o.ghost !== 'draw') { M.ink(o.ink || R.pick(SLAB), s, 0.1);
      M.quad(P(b, r0, y1), P(c, r0, y1), P(c, r1, y1), P(b, r1, y1)); M.quad(P(b, r0, y0), P(b, r1, y0), P(c, r1, y0), P(c, r0, y0), 0.7, 0.7, 0.7, 0.7); M.quad(P(b, r1, y0), P(b, r1, y1), P(c, r1, y1), P(c, r1, y0), 0.75, 1, 1, 0.75); if (r0 > 0.05) M.quad(P(b, r0, y0), P(c, r0, y0), P(c, r0, y1), P(b, r0, y1), 0.75, 0.75, 1, 1);
      if (!i) M.quad(P(b, r0, y0), P(b, r0, y1), P(b, r1, y1), P(b, r1, y0), 0.8, 1, 1, 0.8); if (i === n - 1) M.quad(P(c, r0, y0), P(c, r1, y0), P(c, r1, y1), P(c, r0, y1), 0.8, 0.8, 1, 1); }
      if (o.ghost && o.ghost !== 'draw') continue; const e = 0.02, ring = [at(b - e, Math.max(0.05, r0)), at(c + e, Math.max(0.05, r0)), at(c + e, r1), at(b - e, r1)]; Z.prism(ring, y0, y1 - (o.stand === false && !o.ghost ? 0 : 0.25)); if (o.stand !== false) Z.prism(ring, 0, 0, y1);
    }
  };
  /* boards laid side by side over whatever part of a round floor is `inside` it and what is drawn is what holds: the floor asks the same
     list of boards, to their broken ends (Session 3824). The slab under them (`ghost: 'draw'`) is solid and is not stood on */
  const boards = (inside, r, y, th, inks) => { const rows = []; Z.floor(0, 0, r + 0.5, r + 0.5, 0, y).in = (x, z) => { const q = rows[Math.floor((x + r) / 0.44)]; if (q) for (const [a, b] of q) if (z >= a && z <= b) return true; return false; };
    for (let u = -r; u < r; u += 0.44) { let from = null; const own = []; rows.push(own); const cut = (a, b) => { if (b - a > 0.15) own.push([a, b]), M.ink(R.pick(inks), SURF.wood, 0.1).box(u + 0.22, y - th / 2 - R() * 0.012, (a + b) / 2, 0.212, th / 2, (b - a) / 2); }; for (let v = -r; v <= r + 0.13; v += 0.12) { const on = v < r + 0.1 && inside(u + 0.22, v); if (on && from === null) from = v; else if (!on && from !== null) { cut(from, v + R.range(-0.08, 0.08)); from = null; } } } };
  /* ---- the wall, a piece at a time */
  const foot = L.base - 1.4, course = 0.78, spans = (a) => { let o = [[foot, L.top - 0.5]]; for (const [h0, h1, y0, y1] of HOLES) if (a >= h0 && a < h1) o = o.flatMap(([s, e]) => (y1 <= s || y0 >= e ? [[s, e]] : [[s, y0], [y1, e]].filter((q) => q[1] - q[0] > 0.02))); return o; };
  for (let a = 0; a < 360; a += SEG) {
    const b = a + SEG, here = spans(a), next = spans((a + SEG) % 360);
    for (const [s, e] of here) {
      for (let y = s; y < e - 1e-3; y += course) {
        const t = Math.min(e, y + course), r0 = outer(y), r1 = outer(t), i0 = inner(y), i1 = inner(t), damp = 0.72 + 0.28 * smooth(L.base, L.base + 7, y);
        M.ink(R.pick(PALE), SURF.stone, 0.1); M.quad(P(a, r0, y), P(a, r1, t), P(b, r1, t), P(b, r0, y), damp, damp, damp, damp); M.quad(P(a, i0, y), P(b, i0, y), P(b, i1, t), P(a, i1, t), 0.78, 0.78, 0.86, 0.86);
      }
      M.ink(R.pick(SLAB), SURF.block, 0.08); M.quad(P(a, inner(e), e), P(b, inner(e), e), P(b, outer(e), e), P(a, outer(e), e)); if (s > foot) M.quad(P(a, inner(s), s), P(a, outer(s), s), P(b, outer(s), s), P(b, inner(s), s), 0.6, 0.6, 0.6, 0.6);
      { const z = [[a - 0.02, inner(e)], [b + 0.02, inner(e)], [b + 0.02, outer(e)], [a - 0.02, outer(e)]].map(([k, r]) => at(k, r)); if (e < L.top - 1) Z.prism(z, 0, 0, e); }
      for (let y = s; y < e - 1e-3; y += 3.5) { const t = Math.min(e, y + 3.5), m = (y + t) / 2; Z.prism([[a - 0.02, inner(m)], [b + 0.02, inner(m)], [b + 0.02, outer(m)], [a - 0.02, outer(m)]].map(([k, r]) => at(k, r)), y, t); }
    }
    const side = (A, B, turn) => { for (const [s, e] of A) for (const [y0, y1] of B.reduce((o, [p, q]) => o.flatMap(([u, v]) => (q <= u || p >= v ? [[u, v]] : [[u, p], [q, v]].filter((k) => k[1] - k[0] > 0.02))), [[s, e]])) { M.ink(R.pick(SLAB), SURF.block, 0.08); const q = [P(b, inner(y0), y0), P(b, outer(y0), y0), P(b, outer(y1), y1), P(b, inner(y1), y1)]; if (turn) q.reverse(); M.quad(...q, 0.8, 0.8, 0.8, 0.8); } };
    side(here, next, false); side(next, here, true);
  }
  /* bands of dressed stone round it, a flared foot, and a head over the door */
  for (const y of [15.2, 25.2]) for (let a = 0; a < 360; a += 10) if (!HOLES.some((h) => a >= h[0] && a < h[1] && y > h[2] - 0.4 && y < h[3] + 0.1)) block(a, a + 10, outer(y) - 0.05, outer(y) + 0.14, y, y + 0.4, { ghost: true, ink: 0xa29883 });
  for (let a = 0; a < 360; a += 10) if (a !== 50 && a !== 60) block(a, a + 10, 7.5, 8.05, L.base - 1.4, L.base + 0.55, { ink: 0x8f8675 });
  block(48, 72, outer(11.7) - 0.1, outer(11.7) + 0.28, 11.7, 12.2, { ink: 0xa79d89 });

  /* ---- inside the door: flags, and what fell */
  for (let a = 0; a < 360; a += 20) block(a, a + 20, 0, inner(L.base) + 0.05, L.base - 1, L.base + 0.03, { ink: 0x7b7366 });
  for (let i = 0; i < 30; i++) { const a = R.range(110, 380), r = R.range(1.2, 5.3), s = R.range(0.16, 0.42), [x, z] = at(a, r); M.ink(R.pick(SLAB), SURF.block, 0.14).box(x, L.base + s * 0.5, z, s * 1.7, s * 0.55, s, R.range(0, 6)); }
  for (const [a, r, h] of [[215, 4.3, 1.4], [240, 3.9, 0.9], [190, 4.7, 0.8]]) { const [x, z] = at(a, r); M.ink(R.pick(SLAB), SURF.block, 0.12).box(x, L.base + h / 2, z, 1.1, h / 2, 0.8, a); Z.box(x, z, 1.1, 0.8, a, L.base - 1, L.base + h - 0.25); Z.floor(x, z, 1.1, 0.8, a, L.base + h); }
  /* the stair that went up the inside: its sockets, and a stump of it that goes nowhere */
  for (let i = 1; i < 19; i++) { const a = 90 + i * 14, y = L.base + i * 0.37, [x, z] = at(a, inner(y) - 0.02); M.ink(0x2a2723, SURF.plain, 0.03).box(x, y, z, 0.4, 0.11, 0.03, Math.PI / 2 - a * D); }
  for (const i of [1, 2, 3]) block(83 + i * 14, 97 + i * 14, inner(L.base) - 1.2, inner(L.base) + 0.1, L.base + i * 0.35 - 0.3, L.base + i * 0.35);

  /* ---- 1: up the outside */
  for (let i = 1; i < 20; i++) { const a = 80 + 10 * i, y = L.base + 0.35 * i, r = outer(y); if (GONE.has(i)) { block(a - 3, a + 2, r - 0.1, r + 0.2, y - 0.3, y - 0.04, { ghost: true }); continue; } block(a - 5, a + 5, r - 0.12, r + 1.5, y - 0.34, y); }
  block(270, 292, outer(L.half) - 0.12, outer(L.half) + 1.6, L.half - 0.4, L.half);
  /* ---- 2: half a floor, and the beam that leans across what is gone of it */
  { const from = (a) => (a < 200 ? 3.6 : a < 220 ? 2.1 : a >= 370 ? 3.2 : a >= 350 ? 1.6 : 0.4), ri = inner(L.half) + 0.1; for (let a = 190; a < 380; a += 10) block(a, a + 10, from(a), ri, L.half - 0.32, L.half, { ghost: 'draw', stand: false });
    boards((x, z) => { const r = Math.hypot(x, z); let a = (Math.atan2(z, x) / D + 360) % 360; if (a < 20) a += 360; return r < ri + 0.4 && a >= 190 && a < 380 && r > from(a); }, ri + 0.5, L.half, 0.09, [OAK2, 0x65503a, 0x574431]); for (const a of [200, 235, 270, 305, 340, 368]) { const [x, z] = at(a, (from(a) + ri) / 2); M.ink(OAK, SURF.wood).box(x, L.half - 0.21, z, (ri - from(a)) / 2 - 0.1, 0.11, 0.1, -a * D); } }
  block(100, 120, inner(L.ledge) - 1.05, inner(L.ledge) + 0.1, L.ledge - 0.35, L.ledge);
  { const [ax, az] = at(14, 4.5), [bx, bz] = at(108, 4.75), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), up = L.ledge - L.half, yaw = Math.atan2(-dz, dx), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, Math.atan2(up, l), 'YXZ')).setPosition((ax + bx) / 2, (L.half + L.ledge) / 2 - 0.2, (az + bz) / 2); M.ink(OAK2, SURF.wood, 0.1); M.m.copy(m); M.box(0, 0, 0, Math.hypot(l, up) / 2 + 0.25, 0.2, 0.32); M.m.identity(); Z.floor((ax + bx) / 2, (az + bz) / 2, l / 2 + 0.1, 0.38, yaw, (x) => L.half + clamp((x + l / 2) / l, 0, 1) * up); }
  for (const [a, r, s] of [[300, 4.6, 0.42], [308, 4.9, 0.36], [345, 4.7, 0.45]]) { const [x, z] = at(a, r); M.ink(OAK2, SURF.wood, 0.1).drum(x, L.half, z, s * 0.86, s * 0.86, s * 2.2, 9); M.ink(IRON).drum(x, L.half + s * 0.5, z, s * 0.9, s * 0.9, 0.07, 9); Z.circle(x, z, s * 0.86, L.half - 0.1, L.half + s * 2.2 - 0.2); Z.floor(x, z, s * 0.6, s * 0.6, 0, L.half + s * 2.2); }

  /* ---- 3: the ledge: one way to the hoist's stage, the other to the stones */
  const e = L.ledge, oe = outer(e); block(80, 152, oe - 0.1, oe + 0.9, e - 0.32, e); block(45, 66, oe - 0.1, oe + 0.9, e - 0.32, e); block(13, 47, oe - 0.1, oe + 3, e - 0.4, e, { ink: OAK2, surf: SURF.wood });
  for (const a of [17, 30, 43]) { const [x, z] = at(a, oe + 1.3); M.ink(OAK, SURF.wood).box(x, e - 0.55, z, 1.6, 0.13, 0.13, -a * D); }
  { const [x, z] = at(20, oe + 1.7), [px, pz] = at(20, oe + 0.3); M.ink(OAK, SURF.wood).box(px, e + 1.9, pz, 0.14, 1.9, 0.14, -20 * D); M.box(x, e + 3.7, z, 2.1, 0.13, 0.13, -20 * D); const [hx, hz] = at(20, oe + 3.5); M.ink(IRON).box(hx, e + 2.6, hz, 0.025, 1.1, 0.025); M.drum(hx, e + 1.3, hz, 0.12, 0.05, 0.22, 6); Z.box(px, pz, 0.14, 0.14, 0, e - 0.1, e + 3.8); }
  for (const [a, y] of STONES) block(a - 4.6, a + 4.6, outer(y) - 0.1, outer(y) + 1, y - 0.4, y);

  /* ---- 4: the keeper's room */
  const f = L.room; for (let a = 0; a < 360; a += 10) block(a, a + 10, 0, inner(f) + 0.1, f - 0.4, f, { ghost: 'draw', stand: false }); boards((x, z) => Math.hypot(x, z) < inner(f) + 0.5, inner(f) + 0.55, f, 0.1, [0x6d553a, 0x755c40, 0x654e35]); for (const u of [-4, -2, 0, 2, 4]) { const w = Math.sqrt(inner(f) ** 2 - u * u); M.ink(OAK, SURF.wood).box(0, f - 0.25, u, w, 0.15, 0.13); }
  room(M, Z, R, f);
  for (let i = 1; i < 14; i++) { const a = 60 + 14 * i, y = f + (L.out - f) * i / 14; block(a - 7, a + 7, inner(y) - 1.15, inner(y) + 0.1, y - 0.28, y); }
  block(247, 274, inner(L.out) - 1.5, inner(L.out) + 0.1, L.out - 0.35, L.out);
  /* ---- 5: out of the last window, and up by the brackets */
  block(250, 302, outer(L.out) - 0.1, outer(L.out) + 0.95, L.out - 0.34, L.out); for (const [a, y] of BRACKETS) block(a - 4.8, a + 4.8, outer(y) - 0.1, outer(y) + 1.05, y - 0.4, y);

  /* ---- the gallery and the lantern */
  const t = L.top; for (let a = 0; a < 360; a += 10) block(a, a + 10, 0, outer(t) + 0.05, t - 0.5, t, { ink: R.pick(SLAB) });
  block(345, 660, outer(t), 7.9, t - 0.42, t); for (let a = 350; a < 655; a += 15) block(a - 2, a + 2, outer(t) - 0.4, 7.5, t - 1.05, t - 0.42, { stand: false, ink: 0x978d7b });
  for (let a = 350; a < 655; a += 10) { if (a === 510 || a === 520) continue; const low = a === 350 || a === 500 || a === 530 || a === 640 ? 0.45 : 0.95; block(a, a + 10, 7.62, 7.9, t, t + low, { ink: R.pick(PALE) }); }
  { const a = L.cliff, [x, z] = at(a, 8.7); M.ink(OAK2, SURF.wood, 0.08).box(x, t + 0.02, z, 2.2, 0.07, 0.36, -a * D); Z.floor(x, z, 2.2, 0.38, -a * D, t + 0.09); }
  for (let i = 0; i < 8; i++) { const a = 22.5 + i * 45, [x, z] = at(a, 4.5); M.ink(R.pick(PALE), SURF.block, 0.06).box(x, t + 0.4, z, 0.36, 0.4, 0.36, -a * D); M.ink(0xb4aa96, SURF.block, 0.05).drum(x, t + 0.8, z, 0.22, 0.19, 3.5, 8, false); M.box(x, t + 4.35, z, 0.34, 0.12, 0.34, -a * D); Z.circle(x, z, 0.3, t - 0.1, t + 4.5); }
  { const ring = (y0, y1, r0, r1, ink, seg = 24) => { M.ink(ink, SURF.plain, 0.05).drum(0, y0, 0, r0, r1, y1 - y0, seg, r1 < 0.3); }; block(0, 360, 3.9, 5.1, t + 4.45, t + 5, { stand: false, ink: 0xaaa08c }); const y = t + 5; ring(y, y + 1.2, 4.9, 4.3, GREEN); ring(y + 1.2, y + 2.3, 4.3, 2.8, GREEN); ring(y + 2.3, y + 3, 2.8, 0.9, GREEN); ring(y + 3, y + 3.9, 0.55, 0.4, 0x3d554d, 10); ring(y + 3.9, y + 5.6, 0.12, 0.01, IRON, 6);
    for (let i = 0; i < 24; i++) { const a = i * 15, q = (b, r, h) => P(b, r, h); M.ink(0x2f2d29, SURF.plain); M.quad(q(a, 4, y - 0.1), q(a + 15, 4, y - 0.1), q(a + 15, 1.6, y + 1.9), q(a, 1.6, y + 1.9), 0.8, 0.8, 0.5, 0.5); } M.drum(0, y + 1.9, 0, 1.6, 1.6, 0.05, 12, true, 1, true); Z.circle(0, 0, 4.9, y, y + 1.6); Z.circle(0, 0, 3, y + 1.6, y + 3); Z.prism(Array.from({ length: 12 }, (_, i) => at(i * 30, 3)), 0, 0, y + 2.6); }
  /* the lamp: a stand, a bowl a man could lie in, and brass hoops that held its glass */
  M.ink(0x8b8272, SURF.block, 0.06).drum(0, t, 0, 1.15, 0.85, 1.05, 12); M.ink(BRASS, SURF.plain, 0.05).drum(0, t + 1.05, 0, 0.5, 1.15, 0.55, 16, false, 0.8, true); M.drum(0, t + 1.2, 0, 0.1, 1.05, 0.38, 16, true); M.ink(0x171411).drum(0, t + 1.5, 0, 1.02, 1.02, 0.02, 16);
  for (const h of [0.55, 2.55]) M.ink(BRASS).drum(0, t + 1.05 + h, 0, 1.3, 1.3, 0.09, 20, false, 1); for (let i = 0; i < 6; i++) { const [x, z] = at(i * 60 + 10, 1.3); M.ink(BRASS).box(x, t + 2.65, z, 0.045, 1.05, 0.045, -(i * 60 + 10) * D); } Z.circle(0, 0, 1.2, t - 0.1, t + 3.6);
  /* it was never short of oil: the casks stand full, in a row, and a tinderbox lies open on the stand's step */
  for (const a of [262, 274, 286]) { const [x, z] = at(a, 3.6); M.ink(OAK2, SURF.wood, 0.08).drum(x, t, z, 0.36, 0.36, 0.95, 10); for (const h of [0.15, 0.72]) M.ink(IRON).drum(x, t + h, z, 0.38, 0.38, 0.07, 10); Z.circle(x, z, 0.38, t - 0.1, t + 0.75); Z.floor(x, z, 0.26, 0.26, 0, t + 0.95); }

  /* ---- the quay in the lee, and its two water stairs */
  const q = L.quay, a = L.lee, yaw = Math.PI / 2 - a * D, [qx, qz] = at(a, q.r), tx = -Math.sin(a * D), tz = Math.cos(a * D), K = (u, v) => [qx + tx * u + Math.cos(a * D) * v, qz + tz * u + Math.sin(a * D) * v];   /* (u along it, v out to sea) */
  const slab = (u, v, hu, hv, y, ink) => { const [x, z] = K(u, v); M.ink(ink, SURF.slab, 0.1).box(x, (y - 14) / 2, z, hu, (y + 14) / 2, hv, yaw, 0.7); Z.box(x, z, hu, hv, yaw, -14, y - 0.25); Z.floor(x, z, hu, hv, yaw, y); };
  slab(0, 0, q.along, q.deep, q.top, 0x8d8575); for (const s of [-1, 1]) [1.5, 1, 0.5, 0.05].forEach((y, i) => slab(s * (q.along + 0.45 + i * 0.9), -0.6, 0.46, 2, y, 0x837b6c));
  for (const u of [-6.6, -1.8, 3, 7.4]) { const [x, z] = K(u, 1.9); M.ink(IRON).drum(x, q.top, z, 0.2, 0.16, 0.55, 8); M.drum(x, q.top + 0.5, z, 0.27, 0.27, 0.14, 8); Z.circle(x, z, 0.22, q.top - 0.1, q.top + 0.5).soft = true; }
  /* a store on the lee shoulder, its roof gone */
  { const [cx, cz] = at(4, 13), w = -0.2; for (const [u, v, hu, hv, h] of [[0, -2.1, 2.6, 0.3, 2.3], [-2.5, 0, 0.3, 2.3, 1.7], [0.9, 2.1, 1.7, 0.3, 1.2], [2.5, -1, 0.3, 1.3, 2]]) { const c = Math.cos(w), s = Math.sin(w), x = cx + u * c + v * s, z = cz - u * s + v * c; M.ink(R.pick(PALE), SURF.stone, 0.12).box(x, L.base + h / 2 - 0.5, z, hu, h / 2 + 0.5, hv, w); Z.box(x, z, hu, hv, w, L.base - 1, L.base + h - 0.25); Z.floor(x, z, hu, hv, w, L.base + h); } }
  return 46;
}

/* somebody lived here: a bed, a table laid for two and one chair on its side, a coat still on its peg, a cold stove */
function room(M, Z, R, y) {
  const put = (a, r, turn = 0) => { const [x, z] = at(a, r), w = Math.PI / 2 - a * D + turn, c = Math.cos(w), s = Math.sin(w); return { x, z, w, b: (u, h, v, hu, hh, hv, ink, surf = SURF.wood) => M.ink(ink, surf, 0.06).box(x + u * c + v * s, y + h, z - u * s + v * c, hu, hh, hv, w) }; };   /* u along the wall, v out toward it */
  { const q = put(318, 3.5); for (const u of [-1, 1]) q.b(u, 0.4, 0, 0.06, 0.4 + (u < 0 ? 0.18 : 0), 0.5, OAK2); q.b(0, 0.3, 0, 1, 0.1, 0.48, OAK); q.b(0, 0.47, 0, 0.94, 0.09, 0.44, 0xcfc4a8, SURF.cloth); q.b(0.22, 0.55, 0, 0.72, 0.05, 0.48, 0x4a5a6c, SURF.cloth); q.b(-0.74, 0.6, 0, 0.18, 0.06, 0.32, 0xd9d0b8, SURF.cloth); Z.box(q.x, q.z, 1.05, 0.5, q.w, y - 0.1, y + 0.4); }
  { const q = put(95, 2.3); q.b(0, 0.74, 0, 0.75, 0.04, 0.5, OAK2); for (const u of [-0.65, 0.65]) for (const v of [-0.4, 0.4]) q.b(u, 0.35, v, 0.05, 0.35, 0.05, OAK); for (const u of [-0.4, 0.4]) { const c = Math.cos(q.w), s = Math.sin(q.w), x = q.x + u * c, z = q.z - u * s; M.ink(0x9d9484).drum(x, y + 0.78, z, 0.13, 0.17, 0.03, 12); M.ink(0x7c6a50).drum(x + 0.24 * s, y + 0.78, z + 0.24 * c, 0.05, 0.06, 0.12, 8); } Z.box(q.x, q.z, 0.75, 0.5, q.w, y - 0.1, y + 0.55); Z.floor(q.x, q.z, 0.75, 0.5, q.w, y + 0.78);
    q.b(-0.4, 0.42, -0.95, 0.22, 0.03, 0.22, OAK2); q.b(-0.4, 0.75, -1.16, 0.22, 0.33, 0.03, OAK2); for (const u of [-0.6, -0.2]) for (const v of [-1.14, -0.76]) q.b(u, 0.2, v, 0.03, 0.2, 0.03, OAK); q.b(0.75, 0.24, -1.3, 0.03, 0.22, 0.22, OAK2); q.b(1.1, 0.1, -1.3, 0.33, 0.03, 0.22, OAK2); for (const v of [-1.5, -1.1]) q.b(0.55, 0.24, v, 0.2, 0.03, 0.03, OAK); }
  { const q = put(178, 4.55); q.b(0, 0.55, 0, 0.42, 0.42, 0.36, IRON, SURF.plain); q.b(0, 0.55, -0.37, 0.2, 0.16, 0.02, 0x141211, SURF.plain); M.ink(IRON).drum(q.x, y + 0.95, q.z, 0.1, 0.1, 3.4, 8); Z.box(q.x, q.z, 0.42, 0.36, q.w, y - 0.1, y + 1); }
  { const q = put(288, 5.05); q.b(0, 1.75, 0, 0.6, 0.04, 0.05, OAK); q.b(-0.2, 1.2, -0.06, 0.24, 0.5, 0.09, 0x3d4a45, SURF.cloth); q.b(0.3, 1.62, -0.06, 0.12, 0.08, 0.1, 0x59482f, SURF.cloth); }
  { const q = put(28, 4.8); for (const h of [0.5, 1.05, 1.6]) q.b(0, h, 0, 0.7, 0.025, 0.2, OAK2); for (const u of [-0.7, 0.7]) q.b(u, 0.85, 0, 0.03, 0.85, 0.2, OAK); for (let i = 0; i < 9; i++) q.b(-0.55 + i * 0.12, 1.22 + (i % 3) * 0.015, 0, 0.045, 0.145, 0.13, [0x5b2f22, 0x3d4a3a, 0x64512f, 0x3b3a45][i % 4], SURF.cloth); for (let i = 0; i < 4; i++) M.ink(0x8a7f69).drum(q.x + Math.cos(q.w) * (i * 0.28 - 0.4), y + 0.53, q.z - Math.sin(q.w) * (i * 0.28 - 0.4), 0.09, 0.08, 0.24, 8); Z.box(q.x, q.z, 0.7, 0.2, q.w, y - 0.1, y + 1.7); }
}
