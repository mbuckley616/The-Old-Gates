/* What the quarrymen left (Session 3727): the giant half out of its block, with the scaffold up its side; cranes, sledges, cut
   blocks in stacks; the pool in the lowest corner with a barge in it, and the arch the barges went in at. Nobody is there */
import { Mesher, SURF } from './kit.js';
import { stoneMesh } from './coast-quarry-stone.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { rng, lerp, clamp, TAU } from '../core/util.js';
import { lambert, mergeGeos } from '../render/shared.js';
import { buildGargs } from './coast-quarry-garg.js';
import * as Land from './land.js';
import { WHITE } from './coast-quarry-pit.js';
import { pair } from './coast-quarry-door.js';
import { F, POOL, SLIPWAY, DOOR, MOUTH, top, inPool } from './coast-quarry-plan.js';

export const GIANT = { x: -527, z: 394, y: F.y }, DECK = { x: -527, z: 379.4, y: F.y + 21 };
const WOOD = 0x6d5a42, DARK = 0x4c3e2e, IRON = 0x3a3733, ROPE = 0x8c7a58;
const G0 = GIANT;
export const Mouth = { is: null, set: null };
/* a beam between two points, square, `r` half thick */
export function beam(M, a, b, r, hex = WOOD, surf = SURF.wood) {
  M.ink(hex, surf, 0.1); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n = d.map((v) => v / l), k = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [n[1] * k[2] - n[2] * k[1], n[2] * k[0] - n[0] * k[2], n[0] * k[1] - n[1] * k[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul * r); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const P = (e, s, t) => [0, 1, 2].map((i) => e[i] + u[i] * s + v[i] * t), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; M.quad(P(a, ...p), P(a, ...q), P(b, ...q), P(b, ...p)); } M.quad(P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1)); M.quad(P(a, -1, 1), P(a, 1, 1), P(a, 1, -1), P(a, -1, -1));
}
/* a shape by its rings, each [y, half x, half z, middle x, middle z, how square (2 round, 8 square)] */
function loft(M, rings, n = 20, cut = () => true) {
  const at = (r, i) => { const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t), e = 2 / r[5]; return [r[3] + Math.sign(c) * Math.pow(Math.abs(c), e) * r[1], r[0], r[4] + Math.sign(s) * Math.pow(Math.abs(s), e) * r[2]]; };
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) if (cut(i / n, j)) M.quad(at(rings[j - 1], i + 1), at(rings[j - 1], i), at(rings[j], i), at(rings[j], i + 1));
  const e = rings[rings.length - 1], c = [e[3], e[0], e[4]]; for (let i = 0; i < n; i++) M.tri(at(e, i + 1), at(e, i), c);
}
/* a block as it was cut, solid, one may stand on it */
export function stone(M, zone, x, y, z, hx, hy, hz, yaw = 0, hex = WHITE[0]) { M.ink(hex, SURF.stone, 0.06).at(x, y, z, yaw).box(0, hy, 0, hx, hy, hz, 0, 0.9); M.at(0, 0, 0); if (zone) { zone.box(x, z, hx, hz, yaw, y - 1.2, y + hy * 2 - 0.04); zone.floor(x, z, hx, hz, yaw, y + hy * 2); } }

/* a round limb along points, each [x, y, z, how thick] */
function limb(M, pts, n = 10) { const R0 = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), k = Math.abs(t[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * k[2] - t[2] * k[1], t[2] * k[0] - t[0] * k[2], t[0] * k[1] - t[1] * k[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul); const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; return (j) => { const q = (j / n) * TAU; return [0, 1, 2].map((e) => p[e] + (u[e] * Math.cos(q) + v[e] * Math.sin(q)) * p[3]); }; });
  for (let i = 1; i < pts.length; i++) for (let j = 0; j < n; j++) M.quad(R0[i - 1](j), R0[i - 1](j + 1), R0[i](j + 1), R0[i](j));
  for (const [i, s] of [[0, 1], [pts.length - 1, -1]]) for (let j = 0; j < n; j++) s > 0 ? M.tri(R0[i](j + 1), R0[i](j), pts[i].slice(0, 3)) : M.tri(R0[i](j), R0[i](j + 1), pts[i].slice(0, 3)); }
/* the giant faces east, out of the pit. Its left half is cut, its right is still the block it came in; and nobody ever cut its face */
function giant(M, Q, R, fine) {
  const { x, y, z } = G0, n = fine ? 24 : 12; M.at(x, y, z);
  /* the block's foot, in the saw's courses */
  for (let c = 0; c < 4; c++) M.ink(WHITE[c % 6], SURF.stone, 0.05).box(0, 1.5 + c * 3, 0, 8.6 - (c > 2 ? 0.35 : 0), 1.5, 9.6 - (c > 2 ? 0.35 : 0), 0, 0.93);
  /* the half not begun: great steps of it standing up behind the right shoulder */
  const B = [[-1.6, 17.2, 5.3, 6.4, 5.2, 4.1], [-2.2, 25.4, 5.6, 5.8, 3.4, 3.6], [-3.4, 31.4, 5.2, 4.4, 2.8, 3.2]]; B.forEach((b, i) => M.ink(WHITE[(i + 2) % 6], SURF.stone, 0.05).box(b[0], b[1], b[2], b[3], b[4], b[5], 0, 0.95));
  /* the robe, the breast, the shoulders, the hood */
  M.ink(0xe9e3d3, SURF.stone, 0.03);
  loft(M, [[12, 6.6, 7.4, 0.6, -0.6, 3.4], [15, 5.8, 6.8, 0.4, -0.6, 3], [19, 4.9, 6.1, 0.2, -0.4, 2.7], [22.4, 4.5, 6.3, 0, -0.2, 2.6], [25.2, 4.1, 6.6, -0.1, 0, 2.5], [27, 3.3, 5.6, -0.2, 0.1, 2.4], [28.2, 2.4, 3.2, 0, 0.1, 2.2]], n);
  loft(M, [[27.2, 2.2, 2.3, 0.1, 0, 2.2], [28.6, 2.7, 2.6, 0.5, 0, 2.3], [30.6, 3.05, 2.8, 0.7, 0, 2.4], [32.8, 2.9, 2.6, 0.6, 0, 2.4], [34.6, 2.2, 2, 0.2, 0, 2.2], [35.6, 1, 0.9, -0.3, 0, 2]], n);
  /* where a face would be: one flat plane, set in the hood */
  M.ink(0xcfc7b4, SURF.stone, 0.03).box(2.7, 30.4, 0, 0.95, 2.1, 1.25, 0, 0.8);
  /* its left arm, bent across, and the hand closed on a tall staff that is only a square post so far */
  M.ink(0xe9e3d3, SURF.stone, 0.03); limb(M, [[0, 26.2, -5.2, 1.5], [0.1, 25.2, -6.6, 1.9], [0.9, 22.4, -7.5, 1.9], [2, 19.9, -7.3, 1.75], [3.6, 19.3, -5.6, 1.7], [5, 19.8, -3.4, 1.75], [5.9, 20.3, -1.9, 2]], n / 2); limb(M, [[5.9, 20.4, -1.9, 0.85], [6.6, 20.8, -0.9, 0.95]], 8);
  /* the hood's rim, standing out round the blank */ limb(M, Array.from({ length: 11 }, (_, i) => { const t = (i / 10 - 0.5) * Math.PI * 1.35; return [2.9 + Math.cos(t) * 0.5, 30.6 + Math.cos(t) * 3, Math.sin(t) * 2.35, 0.55]; }), 7);
  M.ink(0xe9e3d3, SURF.stone, 0.03).box(6.8, 20.7, -0.5, 1.0, 1.05, 1.0, 0.3, 0.8); M.ink(0xdcd4c0, SURF.stone, 0.03).box(6.8, 19.5, -0.5, 0.55, 7.6, 0.55, 0, 0.9);
  /* folds, down the cut half */
  M.ink(0xc4bca8, SURF.stone, 0.04); for (const [zz, w] of [[-6.4, 0.25], [-4.8, 0.32], [-3.1, 0.24], [-0.9, 0.3], [0.9, 0.2]]) { const f = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(zz + 0.6) / 7.4, 3))); beam(M, [0.6 + 6.6 * f + 0.05, 12, zz], [0.2 + 4.9 * f - 0.1, 19, zz * 0.86], w, 0xd6ceba, SURF.stone); }
  if (Q) { Q.at(x, y, z).ink(0x8f8672, SURF.plain, 0.04); for (let j = 0; j < 15; j++) Q.box(8.62, 10.4, -8.4 + j * 1.2, 0.02, 1, 0.05, 0, 1); for (let j = 0; j < 9; j++) Q.box(4.83, 16 + (j % 3) * 1.4, 2 + j * 0.8, 0.02, 0.5, 0.05, 0, 1); Q.at(0, 0, 0); }
  M.at(0, 0, 0);
}
/* the scaffold on its north side: three flights and a deck at its shoulder */
const S = { x0: -537, x1: -517, z0: 377.4, z1: 383.6 };
function scaffold(M, zone) {
  const y = F.y, za = 378.6, zb = 381.8, P = [S.x0, (S.x0 + S.x1) / 2, S.x1];
  for (const x of P) for (const z of [S.z0, S.z1 - 0.3]) { beam(M, [x, y - 0.2, z], [x, y + 24, z], 0.16); zone.circle(x, z, 0.2, y - 1, y + 24); }
  for (let l = 0; l < 4; l++) for (const z of [S.z0, S.z1 - 0.3]) beam(M, [S.x0 - 0.5, y + 7 * l - 0.3 + (l ? 0 : 0.6), z], [S.x1 + 0.5, y + 7 * l - 0.3 + (l ? 0 : 0.6), z], 0.11, DARK);
  for (const z of [S.z0, S.z1 - 0.3]) for (let l = 0; l < 3; l++) beam(M, [P[l % 2], y + 7 * l, z], [P[1 + l % 2], y + 7 * l + 7, z], 0.08, DARK);
  const deck = (x0, x1, z0, z1, yy) => { const n = Math.max(1, Math.round((z1 - z0) / 0.42)); for (let i = 0; i < n; i++) { const w = (z1 - z0) / n; M.ink(i % 3 ? WOOD : 0x7a6649, SURF.wood, 0.12).box((x0 + x1) / 2, yy - 0.07, z0 + (i + 0.5) * w, (x1 - x0) / 2, 0.07, w / 2 - 0.02, 0, 0.9); } zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, yy); };
  /* flights: along x, one over z 377.6 to 380.4, the next over 380.6 to 383.3 */
  const fly = (a, b, z0, z1, y0) => { const n = 24, h = 7; for (let i = 0; i < n; i++) { const xa = lerp(a, b, i / n), xb = lerp(a, b, (i + 1) / n), ya = y0 + h * i / n, yb = y0 + h * (i + 1) / n, lo = xa < xb; M.ink(i % 4 ? WOOD : 0x7a6649, SURF.wood, 0.14);
      const A = [Math.min(xa, xb), lo ? ya : yb, z0], B = [Math.max(xa, xb), lo ? yb : ya, z0], C = [B[0], B[1], z1], D = [A[0], A[1], z1]; M.quad(D, C, B, A); const dn = (p) => [p[0], p[1] - 0.14, p[2]]; M.quad(dn(A), dn(B), dn(C), dn(D), 0.6, 0.6, 0.6, 0.6); M.quad(A, B, dn(B), dn(A), 0.8, 0.8, 0.8, 0.8); M.quad(C, D, dn(D), dn(C), 0.8, 0.8, 0.8, 0.8); if (i % 4 === 0) M.box(xa, ya + 0.03, (z0 + z1) / 2, 0.05, 0.035, (z1 - z0) / 2, 0, 1); }
    const hl = Math.abs(b - a) / 2; zone.floor((a + b) / 2, (z0 + z1) / 2, hl, (z1 - z0) / 2, 0, (lx) => y0 + h * ((a + b) / 2 + lx - a) / (b - a)); };
  fly(-534, -520.4, 377.6, 380.4, y); deck(-520.4, -516.8, 377.6, 383.3, y + 7); fly(-520.4, -534, 380.6, 383.3, y + 7); deck(-537.2, -534, 377.6, 383.3, y + 14); fly(-534, -520.4, 377.6, 380.4, y + 14); deck(-520.4, -516.8, 377.6, 383.3, y + 21); deck(-534, -520.4, 380.7, 384.4, y + 21);
  /* the loading plank, out over the pool */
  for (let i = 0; i < 3; i++) M.ink(i % 2 ? WOOD : 0x7a6649, SURF.wood, 0.12).box(-519.2 + i * 0.56, y + 20.93, 375, 0.26, 0.07, 2.9, 0, 0.9); beam(M, [-518.6, y + 18.6, 377.4], [-518.6, y + 20.8, 373.4], 0.09, DARK); zone.floor(-518.6, 375, 0.84, 2.9, 0, y + 21);
  /* rails where a fall is far */
  for (const [a, b] of [[[-516.7, y + 21, 377.5], [-516.7, y + 21, 383.3]], [[-537.3, y + 14, 377.5], [-537.3, y + 14, 383.3]], [[-516.7, y + 7, 377.5], [-516.7, y + 7, 383.3]]]) { for (const h of [0.55, 1.05]) beam(M, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.05); zone.wall(a[0], a[2], b[0], b[2], 0.1, a[1] - 0.1, a[1] + 1.1); }
}
/* a crane: a mast stepped in a stone, a long arm, a wheel men walked in, and a block still on the rope */
export const CRANES = [{ x: -546, z: 366, y: F.y, yaw: 0.5, h: 15, len: 11, hang: 7 }, { x: -561, z: 426, y: top(0), yaw: -0.9, h: 11, len: 9, hang: 5 }, { x: -548, z: 331.4, y: top(1), yaw: 2.6, h: 10, len: 9, hang: 9.5 }];
function crane(M, zone, c) {
  M.at(c.x, c.y, c.z, c.yaw); const h = c.h, l = c.len; M.ink(WHITE[1], SURF.stone, 0.05).box(0, 0.35, 0, 1.1, 0.35, 1.1); beam(M, [0, 0.5, 0], [0, h, 0], 0.27); beam(M, [0, 1.5, 0], [l, h + 1.6, 0], 0.2); beam(M, [0, h - 0.4, 0], [l * 0.55, h * 0.62 + 1, 0], 0.12, DARK); beam(M, [0, h, 0], [l, h + 1.6, 0], 0.035, ROPE, SURF.plain); for (const z of [-2.6, 2.6]) beam(M, [0, h * 0.72, 0], [-3.2, 0, z], 0.12, DARK);
  /* the wheel */
  const r = 1.9, wx = -2.3; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, p = (t, z) => [wx + Math.cos(t) * r, 2.2 + Math.sin(t) * r, z]; for (const z of [-0.6, 0.6]) beam(M, p(a, z), p(b, z), 0.08); beam(M, p(a, -0.6), p(a, 0.6), 0.05, DARK); if (i % 3 === 0) for (const z of [-0.6, 0.6]) beam(M, [wx, 2.2, z], p(a, z), 0.05, DARK); } beam(M, [wx, 2.2, -1], [wx, 2.2, 1], 0.12, IRON, SURF.plain); beam(M, [wx, 4.1, 0], [0, h - 0.2, 0], 0.035, ROPE, SURF.plain);
  const y = h + 1.6 - c.hang; beam(M, [l, h + 1.6, 0], [l, y + 1, 0], 0.035, ROPE, SURF.plain); for (const s of [-1, 1]) beam(M, [l, y + 1.9, 0], [l + s * 0.95, y + 1, 0], 0.03, ROPE, SURF.plain); M.ink(WHITE[0], SURF.stone, 0.05).box(l, y, 0, 0.95, 1, 0.8); M.at(0, 0, 0);
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw), W = (x, z) => [c.x + x * k + z * s, c.z - x * s + z * k]; zone.box(c.x, c.z, 1.1, 1.1, c.yaw, c.y - 1, c.y + 0.66); zone.floor(c.x, c.z, 1.1, 1.1, c.yaw, c.y + 0.7); zone.circle(c.x, c.z, 0.34, c.y, c.y + h);
  const w = W(wx, 0); zone.box(w[0], w[1], r, 0.7, c.yaw, c.y, c.y + 4.1); const b = W(l, 0); zone.box(b[0], b[1], 0.95, 0.8, c.yaw, c.y + y - 1, c.y + y + 1);
}
/* a sledge on its runners, its stone on it, and the rollers before it */
export const SLEDGES = [[-498, 381, 1.5, F.y, 1], [-489, 378, 1.75, F.y, 0], [-561.4, 408, 0.1, top(0), 1], [-590, 342, 0.2, top(3), 1], [-530, 446, 1.5, top(1), 0]];
function sledge(M, zone, [x, z, yaw, y, load]) {
  M.at(x, y, z, yaw); for (const s of [-0.75, 0.75]) { beam(M, [s, 0.16, -2], [s, 0.16, 1.8], 0.13, DARK); beam(M, [s, 0.16, 1.8], [s, 0.6, 2.4], 0.12, DARK); } for (let i = 0; i < 5; i++) beam(M, [-0.95, 0.36, -1.7 + i * 0.8], [0.95, 0.36, -1.7 + i * 0.8], 0.09); for (let i = 0; i < 4; i++) { M.at(x, y, z, yaw); beam(M, [-1.1, 0.12, 3 + i * 0.9], [1.1, 0.12, 3 + i * 0.9 + 0.12], 0.11, WOOD); }
  if (load) { M.at(x, y, z, yaw); M.ink(WHITE[2], SURF.stone, 0.05).box(0, 1.25, -0.3, 0.85, 0.8, 1.3); for (const v of [-1, 0.4]) beam(M, [-0.88, 0.45, v], [-0.88, 2.08, v], 0.03, ROPE, SURF.plain); } M.at(0, 0, 0);
  const s = Math.sin(yaw), c = Math.cos(yaw); zone.box(x - 0.1 * s, z - 0.1 * c, 0.95, 2.05, yaw, y - 0.5, y + (load ? 2.03 : 0.41)); zone.floor(x - 0.1 * s, z - 0.1 * c, load ? 0.85 : 0.95, load ? 1.4 : 2.05, yaw, y + (load ? 2.07 : 0.45));
}
/* stacks of cut stone: x, z, y, turned, how many along, and high */
const STACKS = [[-492, 421, F.y, 0.05, 3, 2], [-509, 423.4, F.y, -0.04, 4, 1], [-538, 422.5, F.y, 0.03, 3, 2], [-551, 384, F.y, 1.55, 2, 2], [-494, 410, F.y, 0.4, 2, 1], [-540, 432.6, top(0), 0, 3, 1], [-515, 432, top(0), 0.02, 2, 2], [-540, 350.5, top(0), 0.02, 3, 1], [-572, 424, top(1), 1.55, 3, 1], [-582, 420, top(2), 1.6, 2, 2], [-592, 410, top(3), 1.5, 2, 1], [-558, 462.5, top(3), 0.04, 3, 1]];
function stack(M, zone, R, [x, z, y, yaw, n, h]) { const s = Math.sin(yaw), c = Math.cos(yaw); for (let l = 0; l < h; l++) for (let i = 0; i < n - l; i++) { const u = (i - (n - l - 1) / 2) * 2.5 + (R() - 0.5) * 0.2; stone(M, zone, x + u * c, y + l * 1.5, z - u * s, 1.15, 0.75, 0.85, yaw + (R() - 0.5) * 0.06, WHITE[Math.floor(R() * 6)]); } }

/* an arch of cut stone round a dark way in: at (x, z), its sill at y, looking down `s` along z */
export function arch(M, zone, { x, z, y, w, h, s = 1, wings = 0, tall = 0 }) {
  const T = 1.1, sp = h - w; M.at(x, y, z); const D = (v) => v * s;
  for (const e of [-1, 1]) for (let i = 0, yy = 0; yy < sp - 0.01; i++) { const q = Math.min(sp - yy, 0.9); M.ink(WHITE[(i + (e > 0 ? 2 : 0)) % 6], SURF.stone, 0.05).box(e * (w + T / 2 - (i % 2) * 0.12), yy + q / 2, D(0.25), T / 2 + (i % 2) * 0.12, q / 2, 0.75); yy += q; }
  const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, r1 = w + T, p = (t, r, d) => [Math.cos(t) * r, sp + Math.sin(t) * r, D(d)], f = 1, bk = -1.7, face = (q) => (s > 0 ? M.quad(...q) : M.quad(q[3], q[2], q[1], q[0])); M.ink(WHITE[i % 6], SURF.stone, 0.06); face([p(b, w, f), p(a, w, f), p(a, r1, f), p(b, r1, f)]); face([p(a, w, f), p(b, w, f), p(b, w, bk), p(a, w, bk)]); face([p(b, r1, f), p(a, r1, f), p(a, r1, bk), p(b, r1, bk)]); }
  M.ink(0x0b0c0c, SURF.plain, 0).box(0, h / 2, D(-1.6), w + 0.02, h / 2 + 0.02, 0.05, 0, 1);
  for (const e of [-1, 1]) { M.ink(0x3a3630, SURF.stone, 0.05).box(e * (w + 0.1), h / 2, D(-0.9), 0.1, h / 2, 0.7, 0, 0.8); }
  /* the two leaves of the door, both of them, and the dark behind it. `gate(M, zone)` hangs them, for a door that is to stand both ways */
  zone.box(x, z - 1.3 * s, w, 0.1, 0, y - 1, y + h); const hang = (N, open) => pair(N, zone, { x, y: y + 0.02, z: z + 0.72 * s, s, w: w - 0.13, sp }, open);
  M.at(0, 0, 0); if (wings) { for (const e of [-1, 1]) { stone(M, null, x + e * (w + T + wings / 2), y - 0.6, z - 0.45 * s, wings / 2, (tall + 0.6) / 2, 0.55); zone.box(x + e * (w + T + wings / 2), z - 0.45 * s, wings / 2, 0.55, 0, y - 1, y + tall); } M.ink(WHITE[3], SURF.stone, 0.05).box(x, y + tall + 0.25, z - 0.4 * s, w + T + wings + 0.2, 0.28, 0.8); M.ink(WHITE[4], SURF.stone, 0.05).box(x, y + (h + tall) / 2 + 0.2, z - 0.55 * s, w + T, (tall - h) / 2 + 0.2, 0.45); }
  for (const e of [-1, 1]) zone.box(x + e * (w + T / 2), z + 0.25 * s, T / 2, 0.75, 0, y - 1, y + h); if (wings) { zone.box(x, z - 1.2 * s, w, 0.4, 0, y - 1, y + tall);
    /* the wall over the arch, filled down to its ring: one saw the sky past its shoulders */
    M.at(x, y, z); M.ink(WHITE[3], SURF.stone, 0.05); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const p = (k) => [e * Math.cos(k * Math.PI / 10) * (w + T - 0.02), sp + Math.sin(k * Math.PI / 10) * (w + T - 0.02), D(0.1)], up = (q) => [q[0], tall, q[2]], A = p(i), B = p(i + 1), c = [B, A, up(A), up(B)]; if (e * s < 0) c.reverse(); M.quad(...c); } M.at(0, 0, 0); }
  return hang;
}

/* the pool's water: clear, blue-green over white stone, deeper in the look the flatter one looks through it, with the sky on it */
let wmat = null;
function water() { return wmat || (wmat = lambert({ color: 0x2fa7a2, transparent: true, opacity: 1, depthWrite: false }, { key: 'coast-quarry-water', fpars: 'uniform sampler2D noiseTex;', fcolor: `{ vec2 p = vWPos.xz; float a = texture2D(noiseTex, p * 0.07 + uTime * 0.007).r, b = texture2D(noiseTex, p * 0.23 - uTime * 0.011).g; vec3 v = normalize(cameraPosition - vWPos); float down = clamp(v.y + (a - b) * 0.12, 0.03, 1.0), f = 0.03 + 0.97 * pow(1.0 - down, 4.0); diffuseColor.rgb = mix(diffuseColor.rgb * (0.85 + 0.3 * a), uSkyColor * 1.05 + 0.12, f); diffuseColor.a = clamp(mix(0.34 + 0.26 * (1.0 - down), 0.95, f), 0.0, 1.0); }` })); }
function puddle(g, x, z, r, R) { const s = new THREE.Shape(), n = 14; for (let i = 0; i < n; i++) { const t = i / n * TAU, q = r * (0.65 + R() * 0.35); i ? s.lineTo(Math.cos(t) * q * 1.5, Math.sin(t) * q) : s.moveTo(q * 1.5, 0); } const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); geo.translate(x, F.y + 0.035, z); return geo; }
function pool(g, M, zone, R) {
  const { x0, x1, z0, z1, y, bed } = POOL, w0 = new THREE.PlaneGeometry(x1 - x0, z1 - z0); w0.rotateX(-Math.PI / 2); w0.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const w = new THREE.Mesh(mergeGeos([w0.toNonIndexed(), ...[[-513, 398, 2.6], [-503, 387, 1.6], [-541, 412, 2.4], [-491, 392, 2]].map((q) => puddle(g, ...q, R).toNonIndexed())]), water()); w.name = 'coast:quarry:pool'; w.receiveShadow = true; g.add(w);
  /* its sides, cut like everything here, and its bed; paler toward the top, blue-green below. Solid behind each */
  const lay = (a, b, c, d, k0, k1) => { M.ink(0xcfe0d2, SURF.stone, 0.02); M.quad(a, b, c, d, k0, k0, k1, k1); }, Y = F.y;
  for (const [a, b] of [[bed, y - 2.6], [y - 2.6, y]]) { M.at(0, 0, 0); const k0 = a === bed ? 0.62 : 0.8, k1 = a === bed ? 0.8 : 0.95; lay([x0, a, z0], [x1, a, z0], [x1, b, z0], [x0, b, z0], k0, k1); lay([x1, a, z1], [x0, a, z1], [x0, b, z1], [x1, b, z1], k0, k1); lay([x0, a, z1], [x0, a, z0], [x0, b, z0], [x0, b, z1], k0, k1); lay([x1, a, z0], [x1, a, z1], [x1, b, z1], [x1, b, z0], k0, k1); }
  M.ink(0x9c9a88, SURF.stone, 0.02); M.quad([x0, y, z0], [x1, y, z0], [x1, Y, z0], [x0, Y, z0]); M.quad([x1, y, z1], [x0, y, z1], [x0, Y, z1], [x1, Y, z1]); M.quad([x0, y, z1], [x0, y, z0], [x0, Y, z0], [x0, Y, z1]); M.quad([x1, y, z0], [x1, y, z1], [x1, Y, z1], [x1, Y, z0]);
  M.ink(0xc4ddd2, SURF.stone, 0.02); M.quad([x0, bed, z1], [x1, bed, z1], [x1, bed, z0], [x0, bed, z0], 0.7, 0.7, 0.7, 0.7);
  for (let i = 0; i < 16; i++) { const px = lerp(x0 + 2, SLIPWAY.x0 - 1, R()), pz = lerp(z0 + 1, z1 - 1, R()), q = 0.4 + R() * 0.8; M.ink(0xb5cfc4, SURF.stone, 0.05).at(px, bed + q * 0.4, pz, R() * 3).box(0, 0, 0, q, q * 0.5, q * 0.8, 0, 0.7); } M.at(0, 0, 0);
  for (const [a, b, c, d] of [[x0 - 3, x0, z0 - 3, z1 + 3], [x1, x1 + 3, z0 - 3, z1 + 3], [x0, x1, z0 - 3.4, z0], [x0, x1, z1, z1 + 3]]) zone.box((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, 0, bed - 1, Y - 0.05);
  /* the slip: broad steps up out of the water */
  { const q = SLIPWAY, n = 14; for (let i = 0; i < n; i++) { const a = lerp(q.x0, q.x1, i / n), b = lerp(q.x0, q.x1, (i + 1) / n), h = lerp(q.y0, Y, (i + 1) / n); M.ink(h < y ? 0xcfe0d2 : 0xddd6c5, SURF.stone, 0.03).box((a + b) / 2, (h + bed) / 2, (q.z0 + q.z1) / 2, (b - a) / 2, (h - bed) / 2, (q.z1 - q.z0) / 2, 0, 0.75); }
    zone.floor((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, (q.x1 - q.x0) / 2, (q.z1 - q.z0) / 2, 0, (lx) => lerp(q.y0, Y, clamp((lx + (q.x1 - q.x0) / 2) / (q.x1 - q.x0), 0, 1)) + 0.1); }
  /* the barge that never left, down by its head */
  const bx = -500.5, bz = 371.8, yaw = 1.25; M.at(bx, y - 0.25, bz, yaw); const W = 1.5, L = 4.4, H = 1.05, tip = 0.35, P = (u, v, h) => [u * W * (Math.abs(v) > 0.8 ? 0.72 : 1), h + v * tip, v * L], vs = [-1, -0.8, 0, 0.8, 1]; M.ink(DARK, SURF.wood, 0.14);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = P(s * 0.86, vs[i], 0), b = P(s * 0.86, vs[i + 1], 0), c = P(s, vs[i + 1], H), d = P(s, vs[i], H); s > 0 ? M.quad(b, a, d, c) : M.quad(a, b, c, d); s > 0 ? M.quad(a, b, c, d, 0.6, 0.6, 0.6, 0.6) : M.quad(b, a, d, c, 0.6, 0.6, 0.6, 0.6); beam(M, d, c, 0.08, WOOD); }
  for (const v of [-1, 1]) { const a = P(-1, v, 0), b = P(1, v, 0), c = P(1, v, H), d = P(-1, v, H); M.ink(DARK, SURF.wood, 0.14); v > 0 ? M.quad(a, b, c, d) : M.quad(b, a, d, c); v > 0 ? M.quad(b, a, d, c, 0.6, 0.6, 0.6, 0.6) : M.quad(a, b, c, d, 0.6, 0.6, 0.6, 0.6); beam(M, d, c, 0.09, WOOD); } for (let i = 0; i < 6; i++) { M.ink(WOOD, SURF.wood, 0.14).box(0, 0.3 + (i - 2.5) * 0.28 * tip, (i - 2.5) * 1.35, W * 0.8, 0.05, 0.6); }
  M.at(0, 0, 0); zone.box(bx, bz, W, L, yaw, y - 1.5, y + 0.8); zone.floor(bx, bz, W * 0.8, L * 0.9, yaw, y + 0.35);
}

export function* buildWorks(g, zone) {
  const R = rng('coast:quarry:works'), M = new Mesher(37270), L = new Mesher(37271), Q = new Mesher(37272);
  giant(M, Q, R, true); yield; giant(L, null, R, false); scaffold(M, zone); yield; L.at(0, 0, 0); for (const c of CRANES) { crane(M, zone, c); const s = Math.sin(c.yaw), k = Math.cos(c.yaw); beam(L, [c.x, c.y, c.z], [c.x, c.y + c.h, c.z], 0.3); beam(L, [c.x, c.y + 1.5, c.z], [c.x + c.len * k, c.y + c.h + 1.6, c.z - c.len * s], 0.24); }
  for (const x of [S.x0, S.x1]) for (const z of [S.z0, S.z1]) beam(L, [x, F.y, z], [x, F.y + 24, z], 0.2); for (let i = 1; i < 4; i++) L.ink(WOOD, SURF.wood).box(-527, F.y + 7 * i, 380.5, 10, 0.12, 3);
  for (const s of SLEDGES) sledge(M, zone, s); for (const s of STACKS) stack(M, zone, R, s);
  const quay = arch(M, zone, { x: DOOR.x, z: DOOR.z, y: F.y - 0.1, w: DOOR.w - 0.9, h: DOOR.h - 0.1, s: 1 }); quay(M, [1.68, 0.3]); L.ink(0x0b0c0c).box(DOOR.x, F.y + 3, DOOR.z + 0.1, 2.3, 3, 0.1); pool(g, M, zone, R);
  /* the floor, in the lifts it was taken out in: the land under it is kept a little lower */
  for (const [a, b, c, d] of [[F.x0, -487, POOL.z1, F.z1], [F.x0, POOL.x0, F.z0, POOL.z1], [POOL.x0, -487, F.z0, POOL.z0], [POOL.x1, -487, POOL.z0, POOL.z1]]) { for (let z = c; z < d - 0.01;) { const l = Math.min(d - z, 4 + R() * 5); for (let x = a; x < b - 0.01;) { const w = Math.min(b - x, 5 + R() * 7), t = WHITE[0]; for (const m of [M, L]) m.ink(t, SURF.stone, 0.02).quad([x, F.y, z + l], [x + w, F.y, z + l], [x + w, F.y, z], [x, F.y, z]); x += w; } if (b > -500) { const e = 1.5 + R() * 6; M.quad([b, F.y + 0.03, z + l], [b + e, F.y + 0.03, z + l], [b + e, F.y + 0.03, z], [b, F.y + 0.03, z]); } z += l; } zone.floor((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, 0, F.y); }
  /* the giant is solid: its foot, its body in three, the block behind */
  const { x, y, z } = G0; zone.box(x, z, 8.6, 9.6, 0, y - 1, y + 12); zone.floor(x, z, 8.25, 9.25, 0, y + 12); zone.box(x + 0.6, z - 0.6, 6.4, 7.1, 0, y + 12, y + 15); zone.box(x + 0.4, z - 0.6, 5.6, 6.5, 0, y + 15, y + 18.6); zone.box(x + 0.2, z - 0.4, 4.7, 6, 0, y + 18.6, y + 22); zone.box(x + 3.6, z - 4.6, 3.2, 3.6, 0, y + 17.6, y + 22); zone.circle(x + 0.6, z - 6.8, 1.8, y + 20, y + 27); zone.box(x + 6.8, z - 0.5, 0.95, 1, 0, y + 12, y + 27.1); zone.box(x, z, 3.9, 5.9, 0, y + 21, y + 27.4); zone.box(x + 0.6, z, 2.7, 2.5, 0, y + 27, y + 35);
  for (const b of [[-1.6, 22.4, 5.3, 6.4, 4.1, 12], [-2.2, 28.8, 5.6, 5.8, 3.6, 22], [-3.4, 34.2, 5.2, 4.4, 3.2, 28.6]]) { zone.box(x + b[0], z + b[2], b[3], b[4], 0, y + b[5], y + b[1] - 0.04); zone.floor(x + b[0], z + b[2], b[3], b[4], 0, y + b[1]); }
  yield; yield* buildGargs(g, zone, M); yield;
  /* the sledges' tracks, two worn grooves from the stacks to the foot of the ramp and out to the road */
  for (const line of [[[-509, 420], [-512, 413], [-509, 406], [-500, 399], [-496, 390], [-487.5, 379]], [[-538, 419], [-541, 408], [-549, 420], [-551, 421]], [[-512, 413], [-524, 411], [-538, 415], [-549, 422]]]) { const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(p[0], 0, p[1]))).getPoints(line.length * 6); for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; Q.at(0, 0, 0).ink(0x877c66, SURF.plain, 0.05); for (const o of [-0.75, 0.75]) { const P = (p, v) => [p.x + nx * (o + v), F.y + 0.025, p.z + nz * (o + v)]; Q.quad(P(a, -0.12), P(a, 0.12), P(b, 0.12), P(b, -0.12)); } } }
  /* the mason's numbers, cut in the stacked blocks: strokes, and a bar for five */
  for (const [x, z, y, yaw, n, h] of STACKS) for (let i = 0; i < n - h + 1; i++) { const s = Math.sin(yaw), c = Math.cos(yaw), u = (i - (n - 1) / 2) * 2.5 + 0.1, k = 1 + Math.floor(R() * 7), v = 0.93; for (const f of [-1, 1]) { Q.at(x + u * c + v * f * s, y + 0.75, z - u * s + v * f * c, yaw).ink(0x7d745f, SURF.plain, 0.03); const m = k >= 5 ? k - 4 : k; for (let j = 0; j < m; j++) Q.box(-0.3 + j * 0.17, 0, 0, 0.025, 0.2, 0.012, 0, 1); if (k >= 5) { Q.box(-0.52, 0, 0, 0.025, 0.2, 0.012, 0, 1); Q.box(-0.6, 0.2, 0, 0.1, 0.022, 0.012, 0, 1); } } } Q.at(0, 0, 0);
  /* loose waste about the floor, underfoot */
  for (let i = 0; i < 150; i++) { const px = lerp(F.x0 + 3, -470, R()), pz = lerp(F.z0 + 12, F.z1 - 2, R()), s = 0.1 + R() * R() * 0.4; if (inPool(px, pz)) continue; Q.ink(WHITE[i % 6], SURF.stone, 0.12).at(px, (px < -487 ? F.y : Land.heightAt(px, pz)) + s * 0.3, pz, R() * 3).box(0, 0, 0, s, s * 0.6, s * 0.8, 0, 0.8); }
  const a = new THREE.Group(); a.add(stoneMesh(M, 'coast:quarry:works')); const q = stoneMesh(Q, 'coast:quarry:chips'); q.castShadow = false; a.add(q); nearFar(g, 'coast:quarry:lod', [-527, 60, 392], a, stoneMesh(L, 'coast:quarry:works-far'), 170);
  /* the river's end, seen by itself */
  const B = new Mesher(37273); const hang = arch(B, zone, { x: MOUTH.x, z: MOUTH.z, y: MOUTH.y, w: 2.5, h: MOUTH.h, s: -1, wings: 3, tall: 7.4 }); const m = stoneMesh(B, 'coast:quarry:mouth'); g.add(m);
  /* its door, shut until somebody has lifted the bar within, and standing open from then on */
  const [shut, open] = [[0, 0], [0.3, 1.68]].map((o, i) => { const N = new Mesher(37274 + i), solids = hang(N, o), q = stoneMesh(N, 'coast:quarry:mouth-door' + i); g.add(q); return { q, solids }; });
  Mouth.set = (is) => { if (Mouth.is === is) return; Mouth.is = is; for (const [d, on] of [[shut, !is], [open, is]]) { d.q.visible = on; for (const b of d.solids) b.dead = !on; } }; Mouth.set(false);
}
