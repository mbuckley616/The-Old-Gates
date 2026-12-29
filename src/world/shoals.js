/* global THREE */
// The shallows of the open sea (Session 3973): seven banks, laid by hand, one by each leg of the chart and none of them in a ship's way (the nearest to a leg is two hundred metres beside it). They are there
// because a ship that is lost is carried on to the nearest (world/sinking.js), so that a wreck lies always where one can dive to it; and each is a place of its own to come on without a wreck.
//   No ship is carried to them since Session 4059 (she lies off Portclare, `HOME`). On one link alone, `sea-bank`, by the world's flag `banks`: without it they are neither drawn, nor solid, nor any ground.
//   Each is a mound out of the deep to four or five metres under the water, a part of it dry; a berth in the sand, where she would settle, bow down (`berth`: x, z, and which way her bow lies); and what stands on it.
//   Over a bank the sea is flat and clear (`Swell.stills`, world/swell.js), as over the drowned town, and what lies under it is drawn by the town's own stuff (`sunk`, world/seatown-live.js).
import { flag } from '../game/state.js';
import { Mesher, SURF, makeKitMaterial } from './kit.js';
import { BED, SMALL } from './seachart.js';
import * as Land from './land.js';
import { REGIONS } from './regions.js';
import { Swell } from './swell.js';
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';

const TAU = Math.PI * 2, CELL = 3, HALF = 90, N = HALF * 2 / CELL;
/* how she lies on one: her middle this far under where she floats, her bow down, and over to her right. And how the sand lies under her for it */
export const LIES = { low: 2.0, pitch: -0.07, roll: -0.1, port: { low: 2.7, pitch: -0.1, roll: -0.26 } /* and off Portclare, where the town is to see what she is */ };
const KEEL = -3.95;
/* `dry`: the parts that stand out of the water, [x, z, half long, half wide, turn, how high] */
export const SHOALS = [
  { id: 'spar', name: 'the bank with the spar', x: 1480, z: -20, berth: [-16, 4, 0.5], dry: [[20, 10, 26, 9, 0.5, 1.5]], put: spar },
  { id: 'ribs', name: 'the bank with the ribs', x: 2660, z: -3000, berth: [-18, -6, -0.3], dry: [[24, 14, 15, 9, -0.4, 0.9]], put: ribs },
  { id: 'bones', name: 'the bank with the bones', x: 1690, z: -4000, berth: [17, 2, 0.2], dry: [[-20, 4, 22, 10, 1.2, 1.2]], put: bones },
  { id: 'teeth', name: 'the bank under the rocks', x: SMALL.stacks.x - 70, z: SMALL.stacks.z + 480, berth: [14, 8, 1.1], dry: [], put: teeth },
  { id: 'jars', name: 'the bank with the jars', x: 700, z: -7300, berth: [-15, -8, 0.9], dry: [[22, -4, 13, 8, 0.2, 0.7]], put: jars },
  { id: 'trees', name: 'the bank with the dead trees', x: -1400, z: -10600, berth: [16, -8, 0], dry: [[-18, 14, 12, 7, 0.9, 0.5]], put: trees },
  { id: 'beacon', name: 'the bank with the fallen beacon', x: 2300, z: -11300, berth: [-17, 6, -0.6], dry: [[20, -8, 14, 11, 0.3, 1.1]], put: beacon },
];
/* and where every lost ship is brought: the shallows off Portclare's south arm, in plain sight of its quay and of the way to the harbour office (Session 4059). Its ground is the Coast's own, so nothing is drawn for it */
export const HOME = { id: 'port', name: 'the shallows off Portclare', region: 'coast', x: 1642, z: -1485, berth: [0, 0, 0.75], dry: [] };
export const shoal = (id) => (id === 'port' ? HOME : SHOALS.find((q) => q.id === id));
/* the nearest to a place in the world */
export const nearest = (X, Z) => SHOALS.reduce((a, q) => (!a || Math.hypot(q.x - X, q.z - Z) < Math.hypot(a.x - X, a.z - Z) ? q : a), null);

/* ---------------- the ground ---------------- */
function height(q, x, z) {
  const r = Math.hypot(x, z), n = fbm((x + q.x) * 0.035, (z + q.z) * 0.035, 3, 73), f = fbm((x + q.x) * 0.14, (z + q.z) * 0.14, 2, 74); let h = lerp(-4.9 + n * 1.6 + f * 0.35, BED, smooth(38, 80, r + n * 22));
  for (const [a, b, long, wide, turn, high] of q.dry) { const c = Math.cos(turn), s = Math.sin(turn), dx = x - a, dz = z - b, u = (dx * c - dz * s) / long, v = (dx * s + dz * c) / wide, k = Math.exp(-(u * u + v * v) * 0.9); h += (high + 5.2) * k * (1 - 0.12 * n); }
  /* her berth: level across her, and falling to her bow */
  const [bx, bz, yaw] = q.berth, c = Math.cos(yaw), s = Math.sin(yaw), dx = x - bx, dz = z - bz, lx = dx * c - dz * s, lz = dx * s + dz * c, d = Math.max(Math.abs(lx) - 4.5, Math.abs(lz) - 15.5); h = lerp(KEEL - LIES.pitch * clamp(lz, -14, 14), h, smooth(0, 10, d));
  return lerp(h, BED, smooth(76, 87, r));
}
const grid = (q) => { if (q.H) return q.H; const H = q.H = new Float32Array((N + 1) * (N + 1)); for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) H[k] = height(q, i * CELL - HALF, j * CELL - HALF); return H; };
/* how high the ground of one stands, about its middle, as it is drawn */
export function groundOf(q, x, z) {
  if (q === HOME) { const o = REGIONS.coast.origin; return Land.heightAt(q.x + x - o[0], q.z + z - o[1]); }
  const u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N || j >= N) return null; const H = grid(q), k = j * (N + 1) + i, a = u - i, b = v - j, p00 = H[k], p10 = H[k + 1], p01 = H[k + N + 1], p11 = H[k + N + 2];
  return a + b <= 1 ? p00 + (p10 - p00) * a + (p01 - p00) * b : p11 + (p01 - p11) * (1 - a) + (p10 - p11) * (1 - b);
}
/* the ground at a place in the world, or null: no bank's (world/sea.js asks) */
export function shoalAt(X, Z) { if (!flag('banks')) return null; for (const q of SHOALS) { const x = X - q.x, z = Z - q.z; if (x > -HALF && z > -HALF && x < HALF && z < HALF) return groundOf(q, x, z); } return null; }
const DRY = [0.46, 0.4, 0.27], WET = [0.33, 0.29, 0.2], STONE = [0.21, 0.2, 0.175], GROWTH = [0.12, 0.14, 0.055];
function sand(q, M) {
  const H = grid(q), V = (i, j) => [i * CELL - HALF, H[j * (N + 1) + i], j * CELL - HALF], nn = (i, j) => { const g = (a, b) => H[clamp(b, 0, N) * (N + 1) + clamp(a, 0, N)], x = g(i - 1, j) - g(i + 1, j), z = g(i, j - 1) - g(i, j + 1), l = Math.hypot(x, 2 * CELL, z); return [x / l, 2 * CELL / l, z / l]; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (Math.hypot((i + 0.5) * CELL - HALF, (j + 0.5) * CELL - HALF) > HALF - 1) continue; const A = [i, j], B = [i + 1, j], C = [i, j + 1], D = [i + 1, j + 1];
    for (const t of [[A, C, B], [B, C, D]]) for (const [a, b] of t) { const e = V(a, b), n = nn(a, b), g = smooth(0.12, 0.42, fbm((e[0] + q.x) * 0.07, (e[2] + q.z) * 0.07, 3, 75)) * smooth(-0.6, -2, e[1]), d = smooth(0.1, 0.7, e[1]), r = smooth(0.9, 0.78, n[1]), k = [0, 1, 2].map((m) => lerp(lerp(lerp(WET[m], DRY[m], d), GROWTH[m], g * 0.8), STONE[m], r)); M.corner(e[0], e[1], e[2], n[0], n[1], n[2], k[0], k[1], k[2], SURF.plain, 0); }
  }
  /* the sea's own floor some way out round it, or the eye goes under the edge of what is drawn */
  const n = 40, p = (k, r) => [Math.cos(k / n * TAU) * r, -24.05, Math.sin(k / n * TAU) * r]; M.at(0, 0, 0).ink(0x6d6750); for (const [a, b] of [[HALF - 6, 150], [150, 420]]) for (let k = 0; k < n; k++) M.quad(p(k, b), p(k, a), p(k + 1, a), p(k + 1, b));
}

/* ---------------- what stands on them ---------------- */
/* a round thing along a line of points, `r` its radius at each */
function limb(M, P, r, seg = 7) {
  const ring = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), t = d.clone().cross(s); return Array.from({ length: seg }, (_, k) => { const w = k / seg * TAU, c = Math.cos(w) * r[i], n = Math.sin(w) * r[i]; return [p[0] + s.x * c + t.x * n, p[1] + s.y * c + t.y * n, p[2] + s.z * c + t.z * n]; }); });
  M.at(0, 0, 0); for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < seg; k++) { const m = (k + 1) % seg; M.quad(ring[i][k], ring[i][m], ring[i + 1][m], ring[i + 1][k]); }
  for (const [i, e] of [[0, 1], [ring.length - 1, 0]]) for (let k = 0; k < seg; k++) { const a = ring[i][k], b = ring[i][(k + 1) % seg]; if (e) M.tri(P[i], b, a); else M.tri(P[i], a, b); }
}
/* solid along a line, near enough: rounds, each as high as the line is there */
const along = (Z, P, r, fat = 0) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5)); for (let k = 0; k <= n; k++) { const t = k / n; Z.circle(lerp(a[0], b[0], t), lerp(a[2], b[2], t), r[i] + 0.06, Math.min(a[1], b[1]) - r[i] - fat, lerp(a[1], b[1], t) + r[i]); } } };
const G_ = (q, x, z) => groundOf(q, x, z);
/* a boulder, sunk by a third */
function rock(q, M, Z, R, x, z, r, high = 0.8) { const y = G_(q, x, z) - r * 0.35, n = 8, L = [0, 0.35, 0.72, 1].map((t, j) => Array.from({ length: n }, (_, k) => { const w = k / n * TAU + j * 0.3, s = r * [1, 1.02, 0.74, 0.2][j] * R.range(0.82, 1.14); return [x + Math.cos(w) * s, y + r * high * 1.4 * t, z + Math.sin(w) * s]; })); M.at(0, 0, 0); for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) { const m = (k + 1) % n; M.quad(L[j][m], L[j][k], L[j + 1][k], L[j + 1][m]); } const t = [x, y + r * high * 1.42, z]; for (let k = 0; k < n; k++) M.tri(t, L[3][(k + 1) % n], L[3][k]); Z.circle(x, z, r * 0.82, y - 1, y + r * high * 1.38); Z.floor(x, z, r * 0.5, r * 0.5, 0, y + r * high * 1.38); }
/* weed in tufts, and stones, on whatever is under water and out of her berth */
const berthed = (q, x, z) => { const [bx, bz, yaw] = q.berth, c = Math.cos(yaw), s = Math.sin(yaw), dx = x - bx, dz = z - bz; return Math.abs(dx * c - dz * s) < 7.5 && Math.abs(dx * s + dz * c) < 18; };
function strewn(q, M, Z, R) {
  for (let i = 0; i < 90; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 56, x = Math.cos(a) * d, z = Math.sin(a) * d, y = G_(q, x, z); if (y > -1.6 || berthed(q, x, z)) continue; M.at(0, 0, 0).ink([0x4c5320, 0x5c4a1e, 0x3e4c26][i % 3], SURF.plain, 0.12); for (let k = 0; k < 6; k++) { const w = R() * TAU, h = Math.min(-y - 0.4, R.range(0.7, 2.2)), X = x + Math.cos(w) * R() * 0.6, Q = z + Math.sin(w) * R() * 0.6, c = Math.cos(w) * 0.1, s = Math.sin(w) * 0.1, l = 0.35 * h; const o = [X - c, y - 0.1, Q - s], p = [X + c, y - 0.1, Q + s], m1 = [X - c + l * 0.3, y + h * 0.5, Q - s], m2 = [X + c + l * 0.3, y + h * 0.5, Q + s], t = [X + l, y + h, Q + l * 0.4]; M.quad(o, p, m2, m1).quad(p, o, m1, m2).tri(m1, m2, t).tri(m2, m1, t); } }
  M.ink(0x6e6a5e, SURF.stone, 0.12); for (let i = 0; i < 16; i++) { const a = R() * TAU, d = R.range(12, 60), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!berthed(q, x, z)) rock(q, M, Z, R, x, z, R.range(0.3, 1.1)); }
}
/* a ship's yard upright in the sand with a rag on it, and what the tide has left along the top of the bank */
function spar(q, M, Z, R) {
  const [a, b] = q.dry[0], y = G_(q, a, b), P = [[a, y - 1, b], [a + 0.5, y + 4, b + 0.2], [a + 1.1, y + 8.2, b + 0.5]]; M.ink(0x8a7a62, SURF.wood, 0.08); limb(M, P, [0.2, 0.17, 0.1]); Z.circle(a + 0.1, b, 0.28, y - 1, y + 4);
  M.ink(0x9a3b2a, SURF.cloth, 0.05).cloth([a + 1.05, y + 8, b + 0.5], [a + 2.7, y + 7.8, b + 0.9], [a + 2.5, y + 6.7, b + 0.8], [a + 0.95, y + 6.9, b + 0.45], 0.7);
  for (let i = 0; i < 7; i++) { const u = R.range(-20, 20), v = R.range(-4, 4), c = Math.cos(0.5), s = Math.sin(0.5), x = a + u * c + v * s, z = b - u * s + v * c, w = R() * TAU, l = R.range(0.9, 2.6), h = (k) => G_(q, x + Math.cos(w) * l * k, z + Math.sin(w) * l * k) + 0.1; M.ink([0x9a8c74, 0x857862][i & 1], SURF.wood, 0.1); const D = [-1, -0.2, 0.5, 1].map((k) => [x + Math.cos(w) * l * k, h(k) + 0.06 * Math.abs(k), z + Math.sin(w) * l * k]); limb(M, D, [0.08, 0.15, 0.13, 0.05], 6); }
}
/* what is left of a great ship: her keel in the sand, and her ribs up out of the water on both sides */
function ribs(q, M, Z, R) {
  const [a, b] = [16, -14], w = 0.55, c = Math.cos(w), s = Math.sin(w), at = (x, z) => [a + x * c + z * s, b - x * s + z * c]; M.ink(0x4a3c2c, SURF.wood, 0.12); limb(M, [-20, -7, 7, 20].map((z) => { const [X, Q] = at(0, z); return [X, G_(q, X, Q) + 0.1, Q]; }), [0.3, 0.34, 0.34, 0.28], 6);
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const z = -18 + i * 4.4, full = 1 - Math.pow(Math.abs(z) / 23, 2.4), broke = R(); if (broke < 0.12) continue; const tall = (4.4 + 5.6 * full) * (broke < 0.4 ? 0.5 : R.range(0.86, 1.05)), P = [0, 0.3, 0.6, 1].map((t) => { const x = e * (0.2 + (1.6 + 4.2 * full) * Math.sin(t * 1.5) ), [X, Q] = at(x, z + t * 0.3), [X0, Q0] = at(0, z); return [X, G_(q, X0, Q0) + tall * Math.pow(t, 1.35), Q]; }); M.ink([0x54442f, 0x463725, 0x5c4c36][i % 3], SURF.wood, 0.1); limb(M, P, [0.24, 0.22, 0.18, 0.1], 6); along(Z, P, [0.24, 0.22, 0.18, 0.1], 0.4); }
}
/* a whale's, bleached, along the top of the bank */
function bones(q, M, Z) {
  const [a, b, , , w] = q.dry[0], c = Math.cos(w), s = Math.sin(w), at = (x, z) => [a + x * c + z * s, b - x * s + z * c], on = (x, z, h = 0) => { const [X, Q] = at(x, z); return [X, G_(q, X, Q) + h, Q]; }, bone = (i) => M.ink([0xd6cdb4, 0xc6bb9e, 0xddd6c2][i % 3], SURF.plain, 0.06);
  for (let i = 0; i < 16; i++) { bone(i); const p = on(-6 + i * 1.1, 0.25 * Math.sin(i * 0.5), 0.25), k = 0.42 - i * 0.017; M.at(p[0], p[1], p[2], w).box(0, 0, 0, 0.24, k * 0.8, k * 0.8).box(0, k * 1.2, 0, 0.09, k * 0.7, 0.08); }
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { bone(i + 1); const k = Math.sin((i + 1.6) / 9.6 * Math.PI), P = [0, 0.33, 0.66, 1].map((t) => { const p = on(-5 + i * 1.15 + t * 0.5, e * (0.3 + 1.9 * k * Math.sin(t * 2.2))); p[1] = on(-5 + i * 1.15, 0, 0.35)[1] + 2.9 * k * Math.sin(t * 1.75) * (0.55 + 0.45 * t); return p; }); limb(M, P, [0.13, 0.12, 0.1, 0.05], 6); along(Z, P, [0.13, 0.12, 0.1, 0.05], 0.2); }
  bone(2); for (const e of [-1, 1]) { const P = [on(-6.6, e * 0.6, 0.4), on(-9, e * 1.3, 0.5), on(-12, e * 0.9, 0.35), on(-13.6, e * 0.15, 0.2)]; limb(M, P, [0.3, 0.24, 0.19, 0.1], 7); along(Z, P, [0.3, 0.24, 0.19, 0.1]); } { const p = on(-7.2, 0, 0.5); M.at(p[0], p[1], p[2], w).box(0, 0, 0, 0.9, 0.45, 1.05).box(0.5, 0.5, 0, 0.45, 0.25, 0.7); Z.box(p[0], p[2], 0.95, 1.1, w, p[1] - 0.6, p[1] + 0.6); Z.floor(p[0], p[2], 0.9, 1, w, p[1] + 0.6); }
}
/* rocks that stand up out of it like a jaw */
function teeth(q, M, Z, R) { M.ink(0x5a574e, SURF.stone, 0.12); for (const [x, z, r, h] of [[-22, -16, 5, 9], [-31, -6, 4.2, 6.4], [-14, -26, 4.4, 7.4], [-35, 6, 3.4, 4.2], [-3, -32, 3.4, 4.6], [-24, -30, 3, 3]]) { const y = G_(q, x, z) - 2, L = [0, 0.3, 0.62, 0.86, 1].map((t, j) => Array.from({ length: 9 }, (_, k) => { const w = k / 9 * TAU, s = r * [1.12, 0.95, 0.66, 0.42, 0.14][j] * R.range(0.86, 1.12); return [x + Math.cos(w) * s + t * r * 0.3, lerp(y, h, t) + (j && j < 4 ? R.range(-0.4, 0.4) : 0), z + Math.sin(w) * s]; })); M.at(0, 0, 0); for (let j = 0; j < 4; j++) for (let k = 0; k < 9; k++) { const m = (k + 1) % 9; M.quad(L[j][m], L[j][k], L[j + 1][k], L[j + 1][m]); } for (let k = 0; k < 9; k++) M.tri([x + r * 0.3, h + 0.15, z], L[4][(k + 1) % 9], L[4][k]); [[0.95, 0, 0.3], [0.72, 0.3, 0.62], [0.46, 0.62, 0.9]].forEach(([k, a, b]) => Z.circle(x + r * 0.3 * (a + b) / 2, z, r * k, lerp(y, h, a) - 0.4, lerp(y, h, b))); } }
/* what a trader left of old: tall jars, whole and broken, spilled down the bank from the sand to deep water */
function jars(q, M, Z, R) {
  const jar = (x, z, k, lie, w) => { const y = G_(q, x, z), d = [Math.cos(w) * Math.sin(lie), Math.cos(lie), Math.sin(w) * Math.sin(lie)], P = [-0.2, 0.15, 0.55, 0.95, 1.15, 1.3, 1.5].map((t) => [x + d[0] * t * k, y - 0.05 * k + (lie > 1 ? 0.22 * k : 0) + d[1] * t * k, z + d[2] * t * k]); M.ink(R.pick([0x9a5a38, 0x8a4e32, 0xa86a44]), SURF.plain, 0.1); limb(M, P, [0.06, 0.24, 0.32, 0.3, 0.16, 0.09, 0.13].map((r) => r * k), 9); };
  for (let i = 0; i < 46; i++) { const u = R(), x = lerp(20, -2, u) + R.range(-6, 6), z = lerp(-6, 24, u) + R.range(-5, 5); if (berthed(q, x, z)) continue; jar(x, z, R.range(0.8, 1.25), R() < 0.3 ? R.range(0.1, 0.5) : R.range(1.3, 1.56), R() * TAU); }
  M.ink(0x4c3e2e, SURF.wood, 0.1); for (let i = 0; i < 6; i++) { const x = 6 + i * 1.6, z = 8 + i * 0.7, y = G_(q, x, z); limb(M, [[x - 1.6, y - 0.1, z + 2.6], [x, y + 0.15, z], [x + 1.7, y - 0.1, z - 2.7]], [0.12, 0.15, 0.1], 6); }
}
/* a wood that stood here once, before the sea did */
function trees(q, M, Z, R) { for (let i = 0; i < 26; i++) { const a = R() * TAU, d = R.range(8, 44), x = Math.cos(a) * d - 6, z = Math.sin(a) * d + 4, y = G_(q, x, z); if (berthed(q, x, z) || y < -9) continue; const r = R.range(0.22, 0.5), tall = R.range(4, 11) * (R() < 0.3 ? 0.45 : 1), lx = R.range(-0.1, 0.1) * tall, lz = R.range(-0.1, 0.1) * tall, P = [[x, y - 0.6, z], [x + lx * 0.3, y + tall * 0.4, z + lz * 0.3], [x + lx * 0.6, y + tall * 0.75, z + lz * 0.6], [x + lx, y + tall, z + lz]]; M.ink([0x7c7364, 0x6a6052, 0x8a8272][i % 3], SURF.wood, 0.1); limb(M, P, [r * 1.35, r, r * 0.75, r * 0.3]); Z.circle(x, z, r * 1.15, y - 1, y + tall * 0.6); for (let k = 0; k < 4; k++) { const t = R.range(0.45, 0.9), w = R() * TAU, l = R.range(0.8, 2.6) * (1.2 - t), o = [x + lx * t, y + tall * t, z + lz * t]; limb(M, [o, [o[0] + Math.cos(w) * l * 0.6, o[1] + l * 0.3, o[2] + Math.sin(w) * l * 0.6], [o[0] + Math.cos(w) * l, o[1] + l * 0.85, o[2] + Math.sin(w) * l]], [r * 0.4, r * 0.27, r * 0.08], 5); } } }
/* a light that was built to keep ships off this, and fell on it */
function beacon(q, M, Z, R) {
  const [a, b] = q.dry[0], y = G_(q, a, b) - 0.8; M.ink(0x8d8879, SURF.block, 0.08); M.at(a, y, b).drum(0, 0, 0, 3.6, 3.3, 3.2, 12); Z.circle(a, b, 3.4, y - 3, y + 3.2); for (let i = 0; i < 3; i++) Z.floor(a, b, 3.1, 1.1, i * Math.PI / 3, y + 3.2);
  for (let i = 0; i < 4; i++) { const k = 6.4 + i * 4.1, w = 2.3, x = a + Math.cos(w) * k, z = b + Math.sin(w) * k, g = G_(q, x, z), r = 2.7 - i * 0.3, t = w + R.range(-0.2, 0.2), c = Math.cos(t), s = Math.sin(t); M.ink([0x8d8879, 0x7f7b6e][i & 1], SURF.stone, 0.08); limb(M, [[x - c * 1.5, g + r * 0.55, z - s * 1.5], [x + c * 1.5, g + r * 0.5, z + s * 1.5]], [r, r * 0.94], 12); Z.box(x, z, 1.5, r * 0.82, -t, g - 2, g + r * 1.35); Z.floor(x, z, 1.4, r * 0.55, -t, g + r * 1.38); }
  const x = a + Math.cos(2.3) * 24, z = b + Math.sin(2.3) * 24, g = G_(q, x, z); M.ink(0x3a4a44, SURF.plain, 0.05); limb(M, [[x, g + 0.6, z], [x + 0.6, g + 1.5, z + 0.5]], [1.3, 1.1], 10);
}

/* ---------------- all of them (world/sea.js builds them with the rest of the sea) ---------------- */
let mat = null; const things = [];
export function buildShoals(thing, sunk) { mat = sunk(makeKitMaterial()); for (const q of SHOALS) { const t = thing('shoal:' + q.id, q.x, q.z, (M, Z) => { const R = rng('shoal:' + q.id); sand(q, M); strewn(q, M, Z, R); q.put(q, M, Z, R); return HALF; }); t.m.material = mat; t.m.castShadow = false; t.shoal = q; things.push(t); } Swell.stills.push(...SHOALS); }
export const seen = () => mat;
/* out of the world where the flag is not */
export function shoalsStand() { const y = flag('banks') ? 0 : -900; for (const t of things) t.y = y; }
