/* global THREE */
/* Edna's house after the fire (Session 3790; Michael, 27 Dec 2026: "Edna is just sitting in her house, door unlocked. Something should
   change there, because her house was totally untouched"). It stands, and it was reached: the thatch is gone at the end toward the
   square and the gable's point with it, a tie beam has come down across the room and through her table, and the door hangs in its frame
   with the marks of claws down it, until it is pushed and falls in. Somebody fought the fire with a bucket and wet blankets. Her chair is
   still at the end window, and there is blood from under it to the hearth, where she lies propped on a pallet. The floorboard beside her
   is where the rubbing was. Who brought the pallet and who fought the fire is not said: a draft.

   The house is cut out of the village's own mesh as every other is (`carve`, burned.js) by the rule here, `ednaRule`; what is new in it is
   drawn by `ednaRoom` in the house's own frame: the door's wall at -z, the square to -x, the hearth at +x. `Edna` is its door. */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { stage } from '../game/quests.js';
import { acting, has, SPINE } from '../game/act-one.js';
import { SURF, Mesher } from './kit.js';
import { U, HEAD } from '../render/shared.js';
import { clamp, smooth } from '../core/util.js';

/* what the burned village and its two houses are all built with: its colours, a noise that is the same for ever, and a stick of timber (burned.js had
   them; here so that a start fetches no file more for them) */
export const INK = { char: 0x17130f, coal: 0x0c0a09, ash: 0x6d6a66, ashD: 0x3c3936, stone: 0x5b574f, iron: 0x241f1c, wood: 0x4a3626, raw: 0x40311f, plaster: 0x8d8472 };
const hash = (i, j) => { let v = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; }
/* a stick of timber from a to b in the frame the mesher is in */
export function beam(M, a, b, r, ink) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map((v) => v / l), s = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], ul = Math.hypot(...u), U1 = u.map((v) => v / ul * r), V1 = [t[1] * U1[2] - t[2] * U1[1], t[2] * U1[0] - t[0] * U1[2], t[0] * U1[1] - t[1] * U1[0]];
  const P = (o, i, j) => [o[0] + U1[0] * i + V1[0] * j, o[1] + U1[1] * i + V1[1] * j, o[2] + U1[2] * i + V1[2] * j], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  M.ink(ink, SURF.wood, 0.25); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; M.quad(P(b, ...p), P(b, ...q), P(a, ...q), P(a, ...p)); M.quad(P(a, ...p), P(a, ...q), P(b, ...q), P(b, ...p)); }
  M.quad(P(a, ...c[0]), P(a, ...c[1]), P(a, ...c[2]), P(a, ...c[3])).quad(P(b, ...c[3]), P(b, ...c[2]), P(b, ...c[1]), P(b, ...c[0])); return M;
}

const F = 0.42, W = 4, D = 3.2, IX = 3.78, IZ = 2.98, TOP = 2.5, DX = 0.772, PI = Math.PI;   /* its floor over the ground, its half sides without and within, its wall's height over the floor, and the door's middle */
export const BED = { x: 2.3, z: 2.62 };   /* where she lies: her hips, her back to the back wall */
const TABLE = { x: -0.95, z: -0.35 }, BOARD = { x: 2.92, z: 1.9 };   /* the table as it was (world/build.js), and the loose board by the hearth */
const FOOT = [-0.3, 0.12, -1.55], HEADB = [-1.62, TOP - 0.12, 2.9];   /* the fallen tie beam, from the floor to the plate it still hangs by */

/* where the roof is gone: the half toward the square, further in front than behind */
export const ednaRoof = (x, z) => x < -0.55 - noise(z * 0.9, 5) * 1.3 && z < 1.35 + noise(x * 2, 2) * 1.0;
const under = (x, z) => smooth(0.3, -2.2, x) * smooth(2.6, 0.6, z);   /* how much of the sky a place in the room has over it */
/* what the fire did to each face: null for gone, [how black, its surface, how thick a back, still indoors, how much lighter], or nothing said */
export function ednaRule(x, y, z, s, inner, n, grain) {
  const N = grain(), end = smooth(1.2, -3.6, x);
  if (!inner) {
    if (Math.abs(x) > W + 0.7 || z > D + 0.75) return s === SURF.ember ? null : [clamp(0.7 + 0.3 * N, 0, 1), s];   /* the garden, scorched, and its rail */
    if (s === SURF.plaster) {
      if (y > TOP - 0.15 && x < -W + 0.2 && y > TOP + 0.35 + 0.9 * noise(z * 1.7, 4) - 0.35 * Math.abs(z)) return null;   /* the point of the gable */
      const win = z < 0 ? Math.min(Math.abs(x - 2.48), Math.abs(x + 2.48)) : 9, side = x < -W + 0.2 ? Math.abs(z) : 9, tongue = smooth(0.75, 0.2, Math.min(win, side) - 0.12 * (y - 1.8)) * smooth(1.55, 1.9, y), door = smooth(1.0, 0.45, Math.abs(x - DX)) * smooth(1.8, 2.15, y) * (z < 0 ? 1 : 0);
      const k = 0.42 + 0.3 * (N - 0.5) + end * smooth(-0.6, 1.9, y + 1.3 * N) * 0.8 + 0.5 * smooth(1.2, 2.5, y) * (0.4 + N) + 0.85 * tongue + 0.75 * door;
      return [clamp(k, 0, 0.96), s, x < -W + 0.2 && y > TOP - 0.3 ? 0.2 : 0];
    }
    if (s === SURF.wood) return [clamp(0.45 + 0.5 * end + 0.2 * N, 0, 0.97), s];
    if (s === SURF.thatch && y > TOP - 0.35 && !ednaRoof(x, z)) { let e = 0; for (const [a, b] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7], [1.4, 0], [-1.4, 0]]) if (ednaRoof(x + a, z + b)) e += 0.26; return [clamp(0.5 + 0.45 * (N - 0.5) + 0.35 * smooth(3, -1, x) + e, 0, 0.98), s, e || y < TOP + 0.5 ? 0.16 : 0]; }
    return undefined;
  }
  const sky = under(x, z);
  if (y > 0.05 && y < 1.1 && Math.abs(x - TABLE.x) < 0.92 && z > TABLE.z - 1.05 && z < TABLE.z + 1.05) return null;   /* the table and what was on it: drawn again, broken */
  if (y > TOP - 0.62 && y < TOP + 0.05 && Math.abs(x + 1.55) < 0.17 && Math.abs(z) < IZ - 0.1) return null;   /* the beam that came down, and its herbs */
  if (y > 1.72 && y < 2.12 && z > IZ - 0.36 && x > -1 && x < 1.25 && s !== SURF.plaster) return null;   /* the top shelf */
  if (x < -2.6 && z > 0.8 && y < 1.02 && y > 0.05) { if (s === SURF.cloth) return y > 0.5 ? null : [0.9, s, 0, true]; return [0.86, s, 0, true]; }   /* the bed, burned down to its boards */
  if (y > TOP + 0.02) {   /* the roof from under it, and the gable's inner face */
    if (s === SURF.plaster) return x < 0 && y > TOP + 0.3 + 0.9 * noise(z * 1.7, 4) - 0.35 * Math.abs(z) ? null : [clamp(0.45 + 0.5 * end, 0, 0.95), s, 0, true];
    if (ednaRoof(x, z)) return null; let e = 0; for (const [a, b] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (ednaRoof(x + a, z + b)) e += 0.3;
    return [clamp(0.45 + 0.25 * N + e, 0, 0.97), s, 0, true];
  }
  if (s === SURF.ember || s === SURF.pane) return s === SURF.ember && x < 2 ? null : [0, s, 0, true];
  if (s === SURF.plaster) return [clamp(0.26 + 0.24 * (N - 0.5) + end * smooth(0.0, 2.2, y + 1.0 * N) * 0.8 + 0.55 * smooth(1.4, 2.5, y) * (0.5 + N), 0, 0.93), s, 0, true, 1 + 0.6 * sky];
  if (s === SURF.stone && y < 0.05) return [clamp(0.22 + 0.55 * end * (0.3 + N) + 0.2 * N, 0, 0.8), s, 0, true, 1 + 1.3 * sky];
  if (s === SURF.cloth) return [0.72 + 0.2 * N, s, 0, true];
  if (s === SURF.thatch) return [0.7, s, 0, true];
  return [clamp(0.3 + 0.55 * end + 0.25 * N, 0, 0.94), s, 0, true, 1 + 0.5 * sky];
}

/* what is new in it. `t` is what burned.js lends: its mesher, its embers, its rolls, the zone, and the house's own frame */
export function ednaRoom({ M, E, R, Z, h, gy, out }) {
  const home = () => M.at(h.x, gy, h.z, h.yaw), box = (x, z, hx, hz, y0, y1, yaw = 0) => { const q = out(x, z); return Z.box(q[0], q[1], hx, hz, h.yaw + yaw, gy + y0, gy + y1); };
  const y = F + 0.012, heap = (x, z, r, hh, ink) => { M.ink(ink, SURF.plain, 0.25); for (let i = 0; i < 11; i++) { const p = (k, a, u) => { const w = r * k * (1 + 0.28 * Math.sin(a * 3 + x * 7) + 0.16 * Math.sin(a * 5 + z * 9)); return [x + Math.cos(a) * w, y + hh * u, z + Math.sin(a) * w * 0.8]; }, a = -i / 11 * 2 * PI, b = -(i + 1) / 11 * 2 * PI; M.quad(p(1, a, 0), p(1, b, 0), p(0.55, b, 0.7), p(0.55, a, 0.7), 0.7, 0.7, 0.95, 0.95); M.tri(p(0.55, a, 0.7), p(0.55, b, 0.7), [x, y + hh, z], 0.95, 0.95, 1.1); } };
  home();
  /* the beam, from the plate behind to the floor before, and what it brought with it */
  beam(M, HEADB, [FOOT[0], F + FOOT[1], FOOT[2]], 0.11, INK.char); E.on(M.m, HEADB, [FOOT[0], F + FOOT[1], FOOT[2]], 0.115, R, 1.1);
  for (const [a, b, r] of [[[-3.2, 0.09, -2.0], [-1.9, 0.55, -0.9], 0.06], [[-2.4, 0.08, 0.9], [-0.9, 0.2, 1.7], 0.06], [[-1.9, 0.07, -2.5], [-0.75, 0.09, -1.75], 0.05], [[-3.5, 1.5, 0.95], [-2.5, 0.1, 1.0], 0.06]]) { const p = [a[0], a[1] + F, a[2]], q = [b[0], b[1] + F, b[2]]; beam(M, p, q, r, INK.char); E.on(M.m, p, q, r + 0.004, R, 0.9); }
  /* burnt thatch and ash under the hole */
  for (const [x, z, r, hh, c] of [[-1.7, 0.2, 0.75, 0.2, INK.char], [-2.6, -1.3, 0.6, 0.15, INK.ashD], [-1.1, -1.35, 0.42, 0.1, INK.ash], [-2.0, 1.4, 0.55, 0.16, INK.ashD], [-0.35, 0.75, 0.4, 0.08, INK.ashD], [-3.2, 0.95, 0.4, 0.12, INK.coal], [0.35, -0.1, 0.3, 0.05, INK.ash]]) heap(x, z, r, hh, c);
  for (let i = 0; i < 70; i++) { const x = -0.2 - 3.3 * Math.sqrt(R.range(0, 1)) * R.range(0.3, 1), z = R.range(-2.5, 2.1), l = R.range(0.05, 0.2); M.ink(R.pick([INK.coal, INK.char, INK.char, 0x3a2c1a]), SURF.wood, 0.25).box(x, y + 0.012, z, l, 0.012, 0.016, R.range(0, 3)); }
  /* the table, broken under it: each half on its own two legs with its middle on the floor */
  for (const s of [-1, 1]) { const c = [TABLE.x + s * 0.5, F, TABLE.z + 0.25], P = (u, v, k) => [c[0] + s * (u - 0.5) * 0.86, F + 0.05 + u * 0.55 + k, c[2] + v]; M.ink(0x3a2a1c, SURF.wood, 0.15);
    const q = [P(0, -0.44, 0), P(1, -0.44, 0), P(1, 0.44, 0), P(0, 0.44, 0)], r = [P(0, -0.44, 0.06), P(1, -0.44, 0.06), P(1, 0.44, 0.06), P(0, 0.44, 0.06)], f = (a, b, c2, d) => { M.quad(a, b, c2, d); M.quad(d, c2, b, a); };
    f(r[3], r[2], r[1], r[0]); f(q[0], q[1], q[2], q[3]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f(q[i], r[i], r[j], q[j]); }
    for (const v of [-0.36, 0.36]) beam(M, P(0.86, v, 0), [c[0] + s * 0.5, F, c[2] + v * 1.1], 0.035, INK.wood); }
  /* what was on it and on the top shelf, in pieces */
  M.ink(0x5a4028, SURF.wood, 0.1); beam(M, [-0.7, F + 1.78, IZ - 0.16], [1.1, F + 0.07, IZ - 0.55], 0.04, 0x3a2a1c);
  for (let i = 0; i < 26; i++) { const k = i < 14, x = k ? R.range(-0.6, 1.3) : R.range(-1.4, 0.3), z = k ? R.range(1.75, 2.6) : R.range(-1.0, 0.8), s = R.range(0.025, 0.065); M.ink(R.pick([0x4a4f42, 0x5a4a3a, 0x3a4048, 0x5e5444, 0x4e382e]), SURF.plain, 0.2).box(x, y + s * 0.4, z, s, s * 0.35, s * 0.7, R.range(0, 3), 0.7); }
  /* her chair, pulled to the end window and turned to it */
  { const x = -3.02, z = -0.12, Q = (dx, dy, dz, hx, hy, hz) => M.box(x + dx, F + dy, z + dz, hx, hy, hz); M.ink(0x4e3826, SURF.wood, 0.1); Q(0, 0.45, 0, 0.21, 0.025, 0.21); for (const a of [-1, 1]) { for (const b of [-1, 1]) Q(a * 0.18, 0.22, b * 0.18, 0.022, 0.22, 0.022); Q(0.19, 0.72, a * 0.18, 0.02, 0.28, 0.022); } Q(0.19, 0.9, 0, 0.016, 0.07, 0.17); Q(0.19, 0.66, 0, 0.016, 0.04, 0.17); }
  /* blood: under the chair, and drawn along the floor under the beam to the hearth, the way she went */
  { const way = [[-2.72, 0.12], [-2.3, 0.75], [-1.75, 1.55], [-1.0, 2.02], [-0.1, 2.12], [0.8, 2.05], [1.55, 2.15]], at = (u) => { const i = Math.min(way.length - 2, Math.floor(u)), k = u - i; return [way[i][0] + (way[i + 1][0] - way[i][0]) * k, way[i][1] + (way[i + 1][1] - way[i][1]) * k]; };
    const S = 46; for (let i = 0; i < S; i++) { const u = i / S * 6, v = (i + 1) / S * 6, p = at(u), q = at(v), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, gap = noise(u * 2.3, 8), wa = 0.035 + 0.07 * noise(u * 1.9, 3) * smooth(6, 1, u), wb = 0.035 + 0.07 * noise(v * 1.9, 3) * smooth(6, 1, v), o = 0.09 * (noise(u * 3, 5) - 0.5), o2 = 0.09 * (noise(v * 3, 5) - 0.5); if (gap < 0.34 && i > 6) continue; M.ink(0x3d0d08, SURF.plain, 0.05); const yy = F + 0.016 + (i % 2) * 0.001;
      M.quad([p[0] + nx * (o - wa), yy, p[1] + nz * (o - wa)], [p[0] + nx * (o + wa), yy, p[1] + nz * (o + wa)], [q[0] + nx * (o2 + wb), yy, q[1] + nz * (o2 + wb)], [q[0] + nx * (o2 - wb), yy, q[1] + nz * (o2 - wb)]); }
    M.ink(0x350b07, SURF.plain, 0.1); for (let i = 0; i < 12; i++) { const p = (k) => { const a = -k / 12 * 2 * PI, r = 0.21 * (1 + 0.22 * Math.sin(a * 3) + 0.12 * Math.sin(a * 5 + 1)); return [-2.78 + Math.cos(a) * r, F + 0.018, 0.02 + Math.sin(a) * r * 0.8]; }; M.tri(p(i), p(i + 1), [-2.78, F + 0.018, 0.02]); } }
  /* where it was fought: two buckets, and blankets thrown down wet, one of them still over the sill by the door */
  const pail = (x, z, tipped, yaw) => { const q = out(x, z); M.at(q[0], gy + F, q[1], yaw).ink(0x33281e, SURF.wood, 0.1); if (tipped) { M.log(0, 0.16, 0, 0.16, 0.16, 9); M.ink(INK.iron).log(-0.09, 0.16, 0, 0.166, 0.012, 9).log(0.09, 0.16, 0, 0.166, 0.012, 9); } else { M.drum(0, 0, 0, 0.13, 0.17, 0.32, 9, false); M.ink(0x1b2226).drum(0, 0.2, 0, 0.145, 0.145, 0.01, 9); M.ink(INK.iron).drum(0, 0.06, 0, 0.142, 0.146, 0.025, 9, false).drum(0, 0.24, 0, 0.163, 0.167, 0.025, 9, false); } home(); };
  pail(1.75, -2.45, false, 0.4); pail(-0.55, -2.35, true, 2.2);
  const rumpled = (x0, z0, hx, hz, hh, ink, seed, yaw = 0) => { const n = 12, m = 10, c = Math.cos(yaw), s = Math.sin(yaw), P = (i, j) => { const u = i / n * 2 - 1, v = j / m * 2 - 1, k = smooth(1.02, 0.62, Math.max(Math.abs(u), Math.abs(v))), a = u * hx * (1 + 0.16 * (noise(v * 3, seed) - 0.5)), b = v * hz * (1 + 0.16 * (noise(u * 3, seed + 4) - 0.5)); return [x0 + a * c + b * s, F + 0.016 + k * hh * (0.25 + 1.1 * noise(u * 3.3 + seed, v * 3.3)), z0 - a * s + b * c]; }; M.ink(ink, SURF.cloth, 0.05); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) M.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)); };
  rumpled(-0.05, -2.45, 0.5, 0.33, 0.16, 0x2a2e33, 11, 0.5); rumpled(-1.5, -1.95, 0.55, 0.4, 0.2, 0x2f2a26, 17, -0.4);
  { const x = 2.48, z = -IZ + 0.02; M.ink(0x2c3238, SURF.cloth, 0.05); const f = (x0, x1, y0, y1, z0, z1) => { M.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]); M.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1]); }; for (let i = 0; i < 5; i++) { const a = x - 0.38 + i * 0.15, drop = 0.36 + 0.22 * noise(i * 0.9, 6); f(a, a + 0.151, F + 1.03 - drop, F + 1.03, z + 0.2 + 0.03 * (i % 2), z + 0.16); f(a, a + 0.151, F + 1.03, F + 1.035, z + 0.16, z); } }
  /* her pallet: a tick of straw, a bolster against the wall behind her, and a blanket over her legs */
  M.ink(0x5a5140, SURF.cloth, 0.06).box(BED.x, F + 0.055, 2.05, 0.42, 0.055, 0.88); M.ink(0x4f483a, SURF.cloth, 0.05).box(BED.x, F + 0.2, IZ - 0.1, 0.4, 0.17, 0.09).box(BED.x, F + 0.42, IZ - 0.07, 0.34, 0.13, 0.06);
  { const n = 14, m = 14, P = (i, j) => { const u = i / n * 2 - 1, v = j / m, z = BED.z - 0.1 - v * 1.12, leg = Math.max(Math.exp(-(((u * 0.44 - 0.11) / 0.1) ** 2)), Math.exp(-(((u * 0.44 + 0.13) / 0.1) ** 2))), hh = 0.12 + (0.1 + 0.17 * leg) * smooth(1.02, 0.86, v) * (1 - 0.3 * v) + 0.03 * noise(u * 4, v * 6); return [BED.x + u * (0.46 + 0.05 * noise(v * 5, 2)), F + (Math.abs(u) > 0.94 ? 0.03 : hh), z]; }; M.ink(0x47453f, SURF.cloth, 0.05); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { M.ink(j === 11 || j === 12 ? 0x5d5647 : 0x47453f, SURF.cloth, 0.05); M.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)); } }
  M.ink(0x7a5a3a, SURF.plain, 0.08).drum(1.7, F, 2.5, 0.05, 0.075, 0.07, 9, false).drum(1.7, F + 0.055, 2.5, 0.062, 0.062, 0.004, 9);   /* a bowl of water by her */
  /* the board by the hearth: three short boards let into the flags, the middle one hers */
  M.ink(0x3f2f20, SURF.wood, 0.06); for (const k of [-1, 1]) M.box(BOARD.x + k * 0.165, F + 0.013, BOARD.z, 0.078, 0.012, 0.3); M.ink(0x0c0a08, SURF.plain, 0).quad([BOARD.x - 0.09, F + 0.014, BOARD.z + 0.3], [BOARD.x + 0.09, F + 0.014, BOARD.z + 0.3], [BOARD.x + 0.09, F + 0.014, BOARD.z - 0.3], [BOARD.x - 0.09, F + 0.014, BOARD.z - 0.3]);
  /* without: a bucket on its side at the step, and what the thatch dropped along the wall */
  { const q = out(DX + 1.25, -D - 0.85), g = Z.groundAt(q[0], q[1], gy + 0.3); M.at(q[0], g, q[1], 0.9).ink(0x33281e, SURF.wood, 0.1).log(0, 0.16, 0, 0.16, 0.16, 9); M.ink(INK.iron).log(-0.09, 0.16, 0, 0.166, 0.012, 9).log(0.09, 0.16, 0, 0.166, 0.012, 9); home(); }
  /* what stops a body: the beam as far as it is under your head, with the table in it, and the chair; the pallet is stepped round */
  box(-0.78, -0.1, 0.72, 0.62, -1, F + 0.7); { const u = 0.42, x = (FOOT[0] * (1 - u / 2) + HEADB[0] * u / 2), z = FOOT[2] * (1 - u / 2) + HEADB[2] * u / 2, dx = HEADB[0] - FOOT[0], dz = HEADB[2] - FOOT[2]; box(x, z, 0.14, Math.hypot(dx, dz) * u / 2, -1, F + 1.0, Math.atan2(dx, dz)); const v = 0.6, x2 = FOOT[0] + dx * v, z2 = FOOT[2] + dz * v; box(x2, z2, 0.14, 0.75, F + 1.0, F + 1.9, Math.atan2(dx, dz)); }
  box(-3.02, -0.12, 0.23, 0.23, -1, F + 0.9); box(BED.x, 2.25, 0.4, 0.62, -1, F + 0.55);
}
/* is this one of the room's own solids that is not there any more: her table (world/build.js) */
export const ednaGone = (h, out) => { const q = out(TABLE.x, TABLE.z); return (it) => Math.hypot(it.x - q[0], it.z - q[1]) < 0.05; };

/* ash coming in at the hole: a few flakes that turn as they fall, in the room's own corner. The village's are not drawn to one under a roof */
function flakes(h, gy) {
  const N = 90, B = [2.9, 4.4, 4.2], b = new THREE.InstancedBufferGeometry(), id = []; for (let i = 0; i < N * 4; i++) id.push(Math.random());
  b.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); b.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(id), 4)); b.instanceCount = N;
  const m = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: HEAD + `attribute vec4 aI; varying float vA; varying vec2 vQ; varying float vT; void main(){ vec3 B = vec3(${B.map((v) => v.toFixed(2)).join(',')}); vec3 o = aI.xyz * B; o.y -= uTime * (0.22 + 0.22 * aI.w); vec3 p = mod(o, B); p.x += 0.16 * sin(uTime * 0.8 + aI.w * 40.0); p.z += 0.16 * cos(uTime * 0.7 + aI.x * 30.0); vA = smoothstep(0.0, 0.12, p.y) * smoothstep(B.y, B.y * 0.8, p.y); float a = uTime * (0.9 + aI.x) + aI.y * 6.3, s = 0.007 + 0.013 * aI.w * aI.w; vec2 c = position.xy; vQ = c; c = vec2(c.x * cos(a) - c.y * sin(a), (c.x * sin(a) + c.y * cos(a)) * (0.35 + 0.65 * abs(sin(a * 1.3)))); vT = aI.z; vec4 v = viewMatrix * modelMatrix * vec4(p - vec3(B.x * 0.5, 0.0, B.z * 0.5), 1.0); v.xy += c * s; gl_Position = projectionMatrix * v; }`,
    fragmentShader: HEAD + 'varying float vA; varying vec2 vQ; varying float vT; void main(){ float r = length(vQ); if (r > 0.95) discard; vec3 c = mix(vec3(0.12), vec3(0.5, 0.48, 0.45), vT) * (0.4 + 0.16 * dot(uSunColor, vec3(0.33)) + 0.5 * dot(uSkyColor, vec3(0.33))); gl_FragColor = vec4(c, vA * 0.9); }' }));
  const c = Math.cos(h.yaw), s = Math.sin(h.yaw), x = -2.25, z = -0.8; m.position.set(h.x + x * c + z * s, gy + F, h.z - x * s + z * c); m.rotation.y = h.yaw; m.name = 'burned:edna-ash'; m.renderOrder = 6; m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 4); return m;
}

/* her door: four boards hanging in the frame by one hinge, clawed on the outside. Pushed, it grinds, gives, and lies where it fell, for good
   (the world's flag `edna_door`). `free` is told by whoever says one may go in to her (world/act-one-people.js) */
const LAY = 1.49;
export const Edna = {
  free: false, k: 0, t: -1, solid: null, floor: null, pivot: null, lid: null, ash: null, eye: 0,
  build({ Z, h, gy, out, group }) {
    const M = new Mesher(379), lw = 1.0, lh = 1.96, q = out(DX, -D + 0.12); this.h = h;
    M.at(0, 0, 0); for (let i = 0; i < 4; i++) { const x = -lw / 2 + lw * (i + 0.5) / 4, up = [0, 0.02, 0.01, 0.17][i]; M.ink([0x2b1f16, 0x33251a, 0x2a1e15, 0x1d1611][i], SURF.wood, 0.08).box(x, (lh - up) / 2, 0, lw / 8 - 0.006, (lh - up) / 2, 0.025, 0, 0.85); }
    M.ink(0x241a12, SURF.wood).box(0, 0.35, 0.04, lw / 2 - 0.04, 0.06, 0.018).box(0, lh - 0.35, 0.04, lw / 2 - 0.04, 0.06, 0.018).box(0, lh / 2, -0.04, lw / 2 - 0.04, 0.06, 0.018); M.ink(INK.iron).box(-0.36, 0.35, -0.035, 0.12, 0.025, 0.008).box(-0.3, lh - 0.35, -0.035, 0.12, 0.025, 0.008, 0.2);
    /* four claws, three times, from over a head's height down: the wood under them is pale, and splintered at the end */
    for (const [x, y, l, a, s] of [[-0.16, 1.72, 0.62, 0.16, 0.075], [0.2, 1.42, 0.7, -0.12, 0.08], [-0.05, 0.86, 0.46, 0.34, 0.07]]) for (let i = 0; i < 4; i++) { const n = 5, x0 = x + (i - 1.5) * s, L = l * [0.75, 1, 0.95, 0.6][i], y0 = y - Math.abs(i - 1.4) * 0.05, w = 0.011, zz = (yy) => (Math.abs(yy - lh / 2) < 0.075 ? -0.0605 : -0.0275);
      for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n, p = (t) => [x0 + a * L * t + 0.008 * Math.sin(t * 7 + i * 2 + x * 9), y0 - L * t], A = p(u), C = p(v), wa = w * (0.5 + 1.1 * Math.sin(PI * Math.min(1, u + 0.15))), wc = w * (0.5 + 1.1 * Math.sin(PI * Math.min(1, v + 0.15))) * (k === n - 1 ? 0.3 : 1), z = Math.min(zz(A[1]), zz(C[1])); if (Math.abs(A[0]) > 0.48 || Math.abs(C[0]) > 0.48) continue;
        M.ink(0x8a6a48, SURF.wood, 0.1).quad([C[0] + wc * 1.9, C[1], z], [C[0] - wc * 1.9, C[1], z], [A[0] - wa * 1.9, A[1], z], [A[0] + wa * 1.9, A[1], z]); M.ink(0x0e0a07, SURF.plain, 0).quad([C[0] + wc, C[1], z - 0.002], [C[0] - wc, C[1], z - 0.002], [A[0] - wa, A[1], z - 0.002], [A[0] + wa, A[1], z - 0.002]); } }
    const leaf = this.leaf = M.mesh('burned:edna-door'); leaf.matrixAutoUpdate = true; leaf.castShadow = leaf.receiveShadow = true; const P = this.pivot = new THREE.Group(); P.position.set(q[0], gy + F + 0.02, q[1]); P.rotation.y = h.yaw; P.add(leaf); group.add(P);
    this.solid = Z.box(q[0], q[1], 0.6, 0.12, h.yaw, gy - 1, gy + 3); const f = out(DX, -D + 1.1); this.floor = Z.floor(f[0], f[1], 0.5, 0.92, h.yaw, gy + F + 0.1);
    /* the board by the hearth, which lies where it is until what was under it has been given */
    const B = new Mesher(380); B.ink(0x4a3726, SURF.wood, 0.06).box(0, 0.013, 0, 0.08, 0.012, 0.3); const lid = this.lid = B.mesh('burned:edna-board'); lid.matrixAutoUpdate = true; group.add(lid); this.lidAt = { shut: [...out(BOARD.x, BOARD.z), gy + F], open: [...out(BOARD.x + 0.02, BOARD.z - 0.62), gy + F + 0.01] };
    this.ash = flakes(h, gy); group.add(this.ash);
  },
  get open() { return this.k >= 1; },
  /* as it is found: fallen, if it was pushed in this world, or if you have been in to her */
  stand() { const p = G.player && G.player.pos, dx = p ? p.x - this.h.x : 99, dz = p ? p.z - this.h.z : 99, within = Math.abs(dx) < W + 0.1 && Math.abs(dz) < D + 0.1 && G.zone === 'vale'; this.t = -1; this.k = flag('edna_door') || (this.free && ((has('edna')) || within)) ? 1 : 0; this.lay(); },
  lay() { const k = this.k, slip = smooth(0, 0.28, k) * 0.1, fall = k > 0.28 ? ((k - 0.28) / 0.72) ** 2 : 0; this.leaf.rotation.set(slip + fall * (LAY - 0.1), 0, 0.045 * (1 - 0.4 * fall)); this.leaf.position.y = 0.05 * fall; this.solid.dead = k > 0.7; this.floor.gone = k < 1; this.floor.in = k < 1 ? () => false : undefined; },
  push() { if (this.t >= 0 || this.k) return; this.t = 0; const p = this.pivot.position; say('door_give', { x: p.x, y: p.y + 1, z: p.z }, 1); },
  tick(dt) {
    if (this.t >= 0) { const was = this.k; this.t += dt; this.k = this.t < 0.75 ? 0.28 * smooth(0, 0.75, this.t) : Math.min(1, 0.28 + (this.t - 0.75) / 0.42 * 0.72); this.lay(); if (was < 1 && this.k >= 1) { this.t = -1; setFlag('edna_door'); const p = this.pivot.position, c = Math.cos(this.h.yaw), s = Math.sin(this.h.yaw); say('door_down', p, 1); G.cam && G.cam.shake(0.12); for (let i = 0; i < 5; i++) G.fx.dust({ x: p.x + s * (0.3 + i * 0.4), y: p.y, z: p.z + c * (0.3 + i * 0.4) }, 5); G.emit('save'); } }
    const given = acting() && stage(SPINE.home) >= 50, L = this.lidAt[given ? 'open' : 'shut']; this.lid.position.set(L[0], L[2], L[1]); this.lid.rotation.y = this.h.yaw + (given ? 0.9 : 0);
  },
};
/* where one stands to push it: before the step (world/act-one-people.js asks for the prompt) */
export const EDNA_DOOR = { x: DX, z: -D - 0.75 };
