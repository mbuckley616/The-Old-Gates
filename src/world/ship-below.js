// What is under the decks of your own ship (Session 3861; docs/regions/the-sea.md, section 5, piece 4): the captain's cabin in her stern, the lower deck with a
// small room for whoever sails with you, and an empty hold in her bow. It is no room behind a fade: it is the inside of the hull that is drawn outside, in the
// hull's own numbers (world/ship.js: `wide` is her side at a height; `HOLES` what is cut in it), stood on and carried as her deck is (world/deck.js). What moves in
// it (the door, the lamps, what hangs, the bed, the chests, the chart) is world/ship-below-live.js's.
//
//   the cabin      its floor `CF`, two steps under the waist's, from the cabin's front to her stern: a lobby with the stair down, a bulkhead with an open doorway,
//                  and the captain's own room behind it, with three windows on her wake and one in each side
//   the lower deck its floor `LF`, under the water: from the stair's foot forward, a passage, the mate's room to port, and past a bulkhead the hold, under the
//                  hatch, which is a grating
// Every number is a first guess but the hull's own.
import { SURF, Mesher } from './kit.js';
import { line } from './hamlet.js';
import { beam, spar } from './fogship-kit.js';
import { HOLES, INK as C, SHIP, wide, half, pierced } from './ship.js';
import { HARBOURS, ISLES, WAYS } from './seachart.js';
import { clamp, lerp } from '../core/util.js';

const L = SHIP.len / 2, W = SHIP.waist, Q = SHIP.quarter, ZQ = SHIP.tq * L;
export const CF = 1.5, LF = -0.8, SKIN = 0.12;
const STERN = 13.9, BULK = 8.5, AFT = 4.5, FORE = -9.4, MID = -0.9, WALL = -0.45, TOP = Q - 0.09, LOW = W - 0.08;
/* the stair down: its sides, its foot and its head */
export const WELL = { x0: 1.5, x1: 2.55, z0: 4.85, z1: 7.6 };
const DOWN = { x: 0.62, z1: 6.12 };   /* the two steps inside the cabin's door */
/* what stands in the rooms, for whoever moves it or asks about it */
export const AT = {
  door: [-0.5, ZQ + 0.09], bed: { x: 2.33, z: 10.05, y: 2.1, head: [0, -1], side: [1.42, 10.3] }, table: { x: 0, z: 11.3, hx: 0.82, hz: 0.52, y: 2.27 }, stove: [-2.5, 9.3],
  chests: [{ x: -2.17, z: 12.35, yaw: -Math.PI / 2, kind: 'bound' }, { x: 2.13, z: 11.95, yaw: Math.PI / 2, kind: 'plain' }], pipe: [-2.5, 9.3, Q + 1.15],
};
/* a chart of the sea on the table: how a place in the world lies on it. Its north is away from whoever stands at it, who looks aft */
export const CHART = { x: 0.02, z: 11.3, k: 0.8 / 12600, cx: 300, cz: -4500, y: AT.table.y + 0.012 };
export const onChart = (x, z) => [CHART.x - (x - CHART.cx) * CHART.k, CHART.z - (z - CHART.cz) * CHART.k];

/* her outline between two places along her and two across, as a ring */
const cut = (z0, z1, x0, x1, w = (z) => half(z / L)) => { const n = Math.max(2, Math.round((z1 - z0) / 1.1)), a = [], b = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), h = w(z); a.push([Math.min(h, x1), z]); b.push([Math.max(-h, x0), z]); } return [...a, ...b.reverse()]; };
const zone_ = (x, z) => z > FORE && z < STERN && Math.abs(x) < 4;
export const BELOW = {
  floor: LF,
  /* whether a point is in her, where the sea does not come */
  inside(x, y, z) { return zone_(x, z) && y > LF - 0.5 && y < (z > ZQ ? Q : W) - 0.05 && Math.abs(x) < wide(z, Math.max(y, LF)) - 0.02; },
  solids(b, ring) {
    const all = [-9, 9], sl = (y) => [y - 0.16, y - 0.03];
    /* under everything; her bow; what is under the cabin's floor, but for the stair; the decks overhead */
    b.prism(ring(-0.995, 1), -3, LF - 0.03); b.prism(ring(-0.995, FORE / L), -3, W);
    b.prism(cut(AFT, 13.98, -9, WELL.x0), -3, CF - 0.03); b.prism(cut(WELL.z1, 13.98, WELL.x0, 9), -3, CF - 0.03);
    b.prism(cut(FORE, HOLES.hatch[2], ...all), ...sl(W)); b.prism(cut(HOLES.hatch[2], HOLES.hatch[3], -9, HOLES.hatch[0]), ...sl(W)); b.prism(cut(HOLES.hatch[2], HOLES.hatch[3], HOLES.hatch[1], 9), ...sl(W)); b.prism(cut(HOLES.hatch[3], ZQ, ...all), ...sl(W)); b.prism(cut(ZQ, 13.98, ...all), ...sl(Q));
    /* her sides, from what is seen inside to what is seen outside */
    const side = (z0, z1, y0, y1, yy, ends = [-1, 1]) => { const n = Math.ceil((z1 - z0) / 0.9); for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n); for (const s of ends) { const A = wide(a, yy) - SKIN, B = wide(c, yy) - SKIN, o = Math.max(half(a / L), half(c / L)) + 0.02, dx = B - A, dz = c - a, l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, t = Math.max(0.1, (o - (A + B) / 2) / 2); b.box(s * ((A + B) / 2 + nx * t), (a + c) / 2 + nz * t, l / 2 + 0.03, t, Math.atan2(-dz, s * dx), y0, y1); } } };
    side(FORE, AFT, -3, W - 0.03, LF + 0.25); side(AFT, WELL.z1, -3, W - 0.03, LF + 0.25, [1]); side(ZQ, STERN, CF - 0.05, Q - 0.03, CF + 0.3);
    b.box(0, (STERN + L) / 2, half(1), (L - STERN) / 2 + 0.01, 0, -3, Q - 0.03);
    /* the front of the cabin, its doorway and what is over it */
    const hw = half(SHIP.tq), f = (x0, x1, y0, y1) => b.box((x0 + x1) / 2, ZQ + 0.06, (x1 - x0) / 2, 0.07, 0, y0, y1); f(-hw, -0.5, CF - 0.05, Q - 0.03); f(0.5, WELL.x0, CF - 0.05, Q - 0.03); f(WELL.x0, hw, W - 0.16, Q - 0.03); f(-0.5, 0.5, W + 1.95, Q - 0.03);
    /* the floors */
    const strip = (z0, z1, x0, x1, y) => { const n = Math.ceil((z1 - z0) / 1.1); for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n), h = Math.max(half(a / L), half(c / L)), l = Math.max(-h, x0), r = Math.min(h, x1); if (r > l) b.floor((l + r) / 2, (a + c) / 2, (r - l) / 2, (c - a) / 2 + 0.005, 0, y); } };
    strip(FORE, AFT, -9, 9, LF); strip(AFT - 0.01, WELL.z0 + 0.2, WELL.x0 - 0.02, 9, LF); strip(WELL.z1, STERN, -9, 9, CF); strip(ZQ, WELL.z1, -9, WELL.x0, CF);
    const run = WELL.z1 - WELL.z0; b.floor((WELL.x0 + WELL.x1) / 2 + 0.2, (WELL.z0 + WELL.z1) / 2, (WELL.x1 - WELL.x0) / 2 + 0.2, run / 2, 0, (x, z) => LF + (CF - LF) * clamp((z + run / 2) / (run - 0.2), 0, 1));
    b.floor(0, (ZQ + DOWN.z1) / 2, DOWN.x, (DOWN.z1 - ZQ) / 2, 0, (x, z) => W + (CF - W) * clamp((z + 0.4) / 0.72, 0, 1));
    /* the stair's lining, its rail above and its wall below */
    b.box(WELL.x1 + 0.35, (ZQ + WELL.z1) / 2, 0.35, (WELL.z1 - ZQ) / 2, 0, -3, CF + 0.42); b.floor(WELL.x1 + 0.4, (ZQ + WELL.z1) / 2, 0.42, (WELL.z1 - ZQ) / 2, 0, CF + 0.42) /* (the shelf's top: one who got on it by a jump sank into it, and was put out through her side) */; b.box(WELL.x0 - 0.04, (ZQ + WELL.z1) / 2, 0.04, (WELL.z1 - ZQ) / 2, 0, CF - 0.1, CF + 0.95).soft = true;
    b.box(WELL.x0 / 2 - 1.7, AFT + 0.05, WELL.x0 / 2 + 1.7, 0.05, 0, LF, W);
    /* the bulkheads: the captain's, the hold's and the mate's */
    const wall = (z, y0, y1, gaps, t = 0.05) => { let x = -4; for (const [a, c, h] of [...gaps, [4, 4, 0]]) { if (a > x) b.box((x + a) / 2, z, (a - x) / 2, t, 0, y0, y1); if (h) b.box((a + c) / 2, z, (c - a) / 2, t, 0, h, y1); x = c; } };
    wall(BULK, CF, Q - 0.03, [[-0.8, 0.8, CF + 2.2]]); wall(MID, LF, W - 0.03, [[0.3, 1.5, LF + 2.2]]);
    b.box(WALL, (MID + MATE.z0) / 2, 0.05, (MATE.z0 - MID) / 2, 0, LF, W - 0.03); b.box(WALL, (MATE.z1 + AFT) / 2, 0.05, (AFT - MATE.z1) / 2, 0, LF, W - 0.03); b.box(WALL, (MATE.z0 + MATE.z1) / 2, 0.05, (MATE.z1 - MATE.z0) / 2, 0, LF + 2.1, W - 0.03);
    for (const [z] of SHIP.masts) b.circle(0, z, 0.32, LF, W - 0.5);
    /* what is in them: a thing one may stand on has a floor to its top */
    const put = (x, z, hx, hz, y0, y1, yaw = 0) => { b.box(x, z, hx, hz, yaw, y0, y1); b.floor(x, z, hx, hz, yaw, y1); };
    for (const q of STAND) put(...q); for (const [x, z, r, y0, y1] of ROUND) { b.circle(x, z, r, y0, y1); b.floor(x, z, r * 0.7, r * 0.7, 0, y1); }
    { const [x, z, y] = AT.pipe; b.circle(x, z, 0.13, CF, y).soft = true; }
  },
};
/* the mate's room: its door's two sides along her */
const MATE = { z0: 2.5, z1: 3.4 };
const T = AT.table, B = AT.bed;
/* what stands in her, solid: [x, z, half wide, half deep, foot, top, turn] */
const STAND = [
  [0, 13.55, 2.6, 0.36, CF, CF + 0.48], [T.x, T.z, T.hx, T.hz, CF, T.y], [B.x + 0.02, B.z, 0.46, 1.08, CF, CF + 0.55], [AT.stove[0], AT.stove[1], 0.3, 0.27, CF, CF + 0.72], [-2.66, 10.75, 0.24, 0.72, CF, CF + 0.86],
  ...AT.chests.map((q) => [q.x, q.z, 0.3, 0.5, CF, CF + 0.52]), [-2.95, 7.3, 0.27, 0.62, CF, CF + 0.48],
  [-2.3, 0.35, 0.36, 1.0, LF, LF + 0.5], [-2.32, 3.78, 0.34, 0.5, LF, LF + 0.72], [-0.8, 0.1, 0.26, 0.4, LF, LF + 0.42],
  [2.42, 2.1, 0.24, 1.0, LF, LF + 0.92], [2.22, -7.5, 0.3, 0.3, LF, LF + 0.42, 0.2],
];
/* casks and what is round: [x, z, radius, foot, top] */
const ROUND = [[2.28, 0.35, 0.33, LF, LF + 0.88], [2.24, -0.42, 0.33, LF, LF + 0.88], [-2.15, -1.45, 0.34, LF, LF + 0.9], [-2.2, -2.2, 0.34, LF, LF + 0.9], [-1.3, -8.6, 0.42, LF, LF + 0.32], [0, 10.36, 0.2, CF, CF + 0.46]];

// ---------------------------------------------------------------- drawing
const BOARD = [0x6d5640, 0x644e39, 0x765e47, 0x69523d], PALE = [0xa08c70, 0x968267, 0xaa967a], DARK = 0x3d2a1a, IRON = 0x2c2c30, BRASS = 0x7d6334, RED = 0x5c2a24, CREAM = 0xcdbf9e;

/* the inside of her side between two places along her and two heights, in boards; `gap` [z0, z1, y0, y1] is left open */
function skin(m, z0, z1, y0, y1, inks, h, gap = null, ends = [-1, 1]) {
  const zs = [], ys = []; for (let i = 0, n = Math.ceil((z1 - z0) / 0.62); i <= n; i++) zs.push(lerp(z0, z1, i / n)); for (let i = 0, n = Math.round((y1 - y0) / h); i <= n; i++) ys.push(lerp(y0, y1, i / n));
  const all = (a, q) => [...new Set([...a, ...q])].sort((p, r) => p - r), Z = gap ? all(zs, gap.slice(0, 2)) : zs, Y = gap ? all(ys, gap.slice(2)) : ys;
  for (const s of ends) for (let j = 1; j < Y.length; j++) { const a = Y[j - 1], b = Y[j], row = ys.findIndex((y) => y >= b - 1e-6); m.ink(inks[row % inks.length], SURF.wood, 0.05);
    for (let i = 1; i < Z.length; i++) { const p = Z[i - 1], q = Z[i]; if (gap && (p + q) / 2 > gap[0] && (p + q) / 2 < gap[1] && (a + b) / 2 > gap[2] && (a + b) / 2 < gap[3]) continue; const P = (z, y, n) => [s * (wide(z, y) - SKIN - n), y, z], lip = 0.012, lap = j > 1 ? 0.02 : 0; if (s > 0) m.quad(P(p, a - lap, lip), P(q, a - lap, lip), P(q, b, 0), P(p, b, 0), 0.72, 0.72, 1, 1); else m.quad(P(q, a - lap, lip), P(p, a - lap, lip), P(p, b, 0), P(q, b, 0), 0.72, 0.72, 1, 1); } }
}
/* planks laid along her at a height, cut to her side; `up` 1 is a floor and -1 a ceiling; `gaps`: [x0, x1, z0, z1] left out */
function planks(m, z0, z1, y, inks, w, up, gaps = [], wide_ = 0.24) {
  const cutZ = [...new Set([z0, z1, ...gaps.flatMap((g) => [g[2], g[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b), Z = [cutZ[0]]; for (let i = 1; i < cutZ.length; i++) { const n = Math.ceil((cutZ[i] - cutZ[i - 1]) / 1.25); for (let k = 1; k <= n; k++) Z.push(lerp(cutZ[i - 1], cutZ[i], k / n)); }
  const X = []; for (let x = -14; x <= 14; x++) X.push(x * wide_); for (const g of gaps) X.push(g[0], g[1]); X.sort((a, b) => a - b); let n = 0;
  for (let i = 1; i < X.length; i++) { const x0 = X[i - 1], x1 = X[i]; if (x1 - x0 < 0.004) continue; n++; const e = 0.006; for (let k = 1; k < Z.length; k++) { const a = Z[k - 1], b = Z[k], mz = (a + b) / 2, mx = (x0 + x1) / 2; if (gaps.some((g) => mx > g[0] && mx < g[1] && mz > g[2] && mz < g[3])) continue; const A = w(a), D = w(b), c = (x, h) => clamp(x, -h, h), p = [c(x0 + e, A), c(x1 - e, A), c(x1 - e, D), c(x0 + e, D)]; if (p[1] - p[0] < 0.01 && p[2] - p[3] < 0.01) continue; m.ink(inks[(n * 7 + (((k + n) / 3) | 0) * 3) % inks.length], SURF.wood, 0.07); if (up > 0) m.quad([p[3], y, b], [p[2], y, b], [p[1], y, a], [p[0], y, a]); else m.quad([p[0], y, a], [p[1], y, a], [p[2], y, b], [p[3], y, b]); } }
}
/* a wall of upright boards across her at z with a doorway in it, as wide as she is there, on both its faces */
function across(m, z, y0, y1, gaps, inks, t = 0.045, ends = null) {
  const N = 26; for (let i = 0; i < N; i++) { const x0 = -3.5 + i * 7 / N, x1 = x0 + 7 / N; m.ink(inks[(i * 5) % inks.length], SURF.wood, 0.06);
    const S = 5; for (let k = 0; k < S; k++) { let a = lerp(y0, y1, k / S), b = lerp(y0, y1, (k + 1) / S); for (const [g0, g1, h] of gaps) if (x1 > g0 + 0.01 && x0 < g1 - 0.01) a = Math.max(a, h); if (b - a < 0.01) continue; const wa = wide(z, a) - SKIN + 0.05, wb = wide(z, b) - SKIN + 0.05; let l = x0, r = x1; for (const [g0, g1, h] of gaps) if (a < h - 0.01) { if (l < g0 && r > g0) r = g0; if (l < g1 && r > g1) l = g1; }
      if (ends) { l = Math.max(l, ends[0]); r = Math.min(r, ends[1]); } const L0 = clamp(l, -wa, wa), R0 = clamp(r, -wa, wa), L1 = clamp(l, -wb, wb), R1 = clamp(r, -wb, wb); if (R0 - L0 < 0.005 && R1 - L1 < 0.005) continue; m.quad([L0, a, z + t], [R0, a, z + t], [R1, b, z + t], [L1, b, z + t]); m.quad([R0, a, z - t], [L0, a, z - t], [L1, b, z - t], [R1, b, z - t]); } }
  for (const [g0, g1, h] of gaps) { m.ink(DARK, SURF.wood, 0.05).box(g0, (y0 + h) / 2, z, 0.05, (h - y0) / 2, t + 0.03).box(g1, (y0 + h) / 2, z, 0.05, (h - y0) / 2, t + 0.03).box((g0 + g1) / 2, h + 0.04, z, (g1 - g0) / 2 + 0.05, 0.05, t + 0.03); }
}
/* a wall along her at x */
function along(m, x, z0, z1, y0, y1, gap, inks, t = 0.045) { const n = Math.round((z1 - z0) / 0.25); for (let i = 0; i < n; i++) { let a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), y = y0; const c = (a + b) / 2; if (c > gap[0] && c < gap[1]) y = gap[2]; m.ink(inks[(i * 5) % inks.length], SURF.wood, 0.06).box(x, (y + y1) / 2, c, t, (y1 - y) / 2, (b - a) / 2 - 0.003); } m.ink(DARK, SURF.wood, 0.05); for (const z of gap.slice(0, 2)) m.box(x, (y0 + gap[2]) / 2, z, t + 0.03, (gap[2] - y0) / 2, 0.05); m.box(x, gap[2] + 0.04, (gap[0] + gap[1]) / 2, t + 0.03, 0.05, (gap[1] - gap[0]) / 2 + 0.05); }
/* a sheet of cloth over a grid of points */
function drape(m, f, nu, nv, ink) { m.ink(ink, SURF.cloth, 0.05); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.quad(f(i / nu, j / nv), f((i + 1) / nu, j / nv), f((i + 1) / nu, (j + 1) / nv), f(i / nu, (j + 1) / nv)); }
function cask(m, x, y, z, r, h) { m.ink(0x6d4b2c, SURF.wood, 0.08).drum(x, y, z, r * 0.84, r, h / 2, 12, false).drum(x, y + h / 2, z, r, r * 0.84, h / 2, 12); m.ink(IRON); for (const k of [0.1, 0.3, 0.66, 0.86]) { const q = r * (1 - 0.16 * Math.abs(k * 2 - 1)) + 0.006; m.drum(x, y + h * k, z, q, q, 0.045, 12, false); } }
function books(m, x, y, z, n, yaw, seed, deep = 0.09) { const inks = [0x6a2a22, 0x2f4a3a, 0x3a3f63, 0x7a5a2a, 0x4a2f3c, 0x8a7a58]; let a = 0; const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < n; i++) { const t = 0.016 + ((i * 37 + seed * 11) % 5) * 0.005, h = 0.09 + ((i * 53 + seed * 7) % 6) * 0.012; a += t; m.ink(inks[(i * 5 + seed) % 6], SURF.cloth, 0.08).box(x + c * a, y + h, z - s * a, t - 0.002, h, deep, yaw); m.ink(BRASS, SURF.plain, 0).box(x + c * a, y + h * 1.45, z - s * a, t, 0.006, deep + 0.002, yaw); a += t; } return a; }
/* a coil of rope */
function coil(m, x, y, z, r, n, th = 0.03) { m.ink(C.rope, 0, 0.12); for (let k = 0; k < n; k++) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, q = r * (1 - 0.05 * (k % 2)), h = y + th + k * th * 1.8; m.quad([x + Math.cos(a) * q, h - th, z + Math.sin(a) * q], [x + Math.cos(b) * q, h - th, z + Math.sin(b) * q], [x + Math.cos(b) * q, h + th, z + Math.sin(b) * q], [x + Math.cos(a) * q, h + th, z + Math.sin(a) * q]); m.quad([x + Math.cos(a) * q, h + th, z + Math.sin(a) * q], [x + Math.cos(b) * q, h + th, z + Math.sin(b) * q], [x + Math.cos(b) * (q - th * 2), h + th, z + Math.sin(b) * (q - th * 2)], [x + Math.cos(a) * (q - th * 2), h + th, z + Math.sin(a) * (q - th * 2)]); m.quad([x + Math.cos(b) * (q - th * 2), h - th, z + Math.sin(b) * (q - th * 2)], [x + Math.cos(a) * (q - th * 2), h - th, z + Math.sin(a) * (q - th * 2)], [x + Math.cos(a) * (q - th * 2), h + th, z + Math.sin(a) * (q - th * 2)], [x + Math.cos(b) * (q - th * 2), h + th, z + Math.sin(b) * (q - th * 2)]); } }
/* a bunk: its box, drawers, bedding; along z, its open side towards `s` across her */
function bunk(m, x, z, hx, hz, y, h, s, blanket, headZ) {
  m.ink(0x5a3d25, SURF.wood, 0.06).box(x, y + h / 2, z, hx, h / 2, hz); m.ink(DARK, SURF.wood, 0.05); const f = x + s * (hx + 0.012); m.box(f, y + h - 0.03, z, 0.025, 0.05, hz + 0.02).box(f, y + 0.04, z, 0.02, 0.04, hz + 0.02);
  const k = hz > 1.02 ? 3 : 2; for (let i = 0; i < k; i++) { const c = z - hz + (i + 0.5) * 2 * hz / k; m.ink(0x6d4b2e, SURF.wood, 0.06).box(f + s * 0.006, y + h * 0.48, c, 0.012, h * 0.3, hz / k - 0.05); m.ink(BRASS, SURF.plain, 0).box(f + s * 0.026, y + h * 0.5, c, 0.01, 0.014, 0.05); }
  for (const e of [-1, 1]) { m.ink(DARK, SURF.wood, 0.05).box(x, y + h + (e === headZ ? 0.3 : 0.14), z + e * hz, hx, e === headZ ? 0.32 : 0.16, 0.03); }
  const t = y + h, H = headZ, sag = (u, v) => 0.158 + 0.02 * Math.sin(u * 9 + v * 4) + 0.012 * Math.sin(v * 21), X = (u) => x + s * lerp(-hx + 0.03, hx + 0.03, u);
  m.ink(CREAM, SURF.cloth, 0.03).box(x, t + 0.05, z, hx - 0.02, 0.055, hz - 0.03);
  /* the blanket: over the side it is got out of, and turned down at the head */
  drape(m, (u, v) => { const zz = z - H * lerp(hz - 0.03, -hz * 0.42, v), over = u > 0.86 ? (u - 0.86) / 0.14 : 0; return [X(Math.min(u, 0.9) / 0.9) + s * over * 0.03, t + sag(u, v) - over * (0.22 + 0.03 * Math.sin(v * 17)), zz]; }, 9, 12, blanket);
  drape(m, (u, v) => { const zz = z + H * lerp(hz * 0.42, hz * 0.42 - 0.2, v); return [X(u * 0.99), t + 0.2 + 0.03 * Math.sin(v * Math.PI) + 0.01 * Math.sin(u * 14), zz]; }, 8, 3, 0xd8cdb2);
  { const pz = z + H * (hz - 0.24); drape(m, (u, v) => { const a = Math.sin(u * Math.PI), b = Math.sin(v * Math.PI); return [x + (u - 0.5) * 1.5 * hx, t + 0.09 + 0.12 * Math.pow(a * b, 0.4), pz + (v - 0.5) * 0.36]; }, 7, 5, 0xe2d8c0); }
}
/* two pegs' worth of coat on a wall whose face looks along (nx, nz) */
function coat(m, x, y, z, nx, nz, ink, long = 0.95) { const ux = -nz, uz = nx; m.ink(BRASS, SURF.plain, 0).box(x + nx * 0.05, y + 0.02, z + nz * 0.05, 0.02 + Math.abs(nx) * 0.05, 0.015, 0.02 + Math.abs(nz) * 0.05); drape(m, (u, v) => { const a = (u - 0.5) * 2, w = 0.1 + 0.17 * Math.min(1, v * 4) + 0.05 * v, d = 0.05 + 0.09 * Math.sqrt(Math.max(0, 1 - a * a)) + 0.025 * Math.sin(u * 19 + v * 2) * v; return [x + ux * a * w + nx * d, y - long * v + 0.03 * (1 - a * a) * (1 - v), z + uz * a * w + nz * d]; }, 9, 7, ink); }

export function drawBelow() {
  const m = new Mesher(3861); m.at(0, 0, 0); const inC = (z) => wide(z, CF) - SKIN + 0.05, inL = (z) => wide(z, LF) - SKIN + 0.05;
  /* ---- her sides, floors and what is overhead */
  const S = HOLES.side, za = (-1 + 2 * S.seg / 30) * L, zb = (-1 + 2 * (S.seg + 1) / 30) * L, win = [lerp(za, zb, S.u[0]), lerp(za, zb, S.u[1]), 3.03, 3.75];
  skin(m, ZQ + 0.12, STERN + 0.06, CF, CF + 0.9, BOARD, 0.9 / 4, null); skin(m, ZQ + 0.12, STERN + 0.06, CF + 0.9, TOP, PALE, 0.24, win);
  /* the side windows' frames, in the thickness of her */
  for (const s of [-1, 1]) { const X = (z, y) => s * wide(z, y); m.ink(C.white, SURF.wood, 0.03); const [z0, z1, y0, y1] = win; for (const [a, b] of [[[z0, y0], [z1, y0]], [[z1, y0], [z1, y1]], [[z1, y1], [z0, y1]], [[z0, y1], [z0, y0]]]) { const I = (p, d) => [X(p[0], p[1]) + s * d, p[1], p[0]]; m.quad(I(a, -SKIN - 0.05), I(b, -SKIN - 0.05), I(b, 0.03), I(a, 0.03)); beam(m, I(a, -SKIN - 0.03), I(b, -SKIN - 0.03), 0.045, a[1] === b[1] ? 0.045 : 0.0); } const c = (z0 + z1) / 2; for (const z of [z0, z1]) m.box(X(z, 3.4) - s * (SKIN + 0.02), (y0 + y1) / 2, z, 0.04, (y1 - y0) / 2 + 0.05, 0.045); m.ink(DARK, SURF.wood, 0.03).box(X(c, 3.4) - s * 0.02, 3.39, c, 0.014, 0.36, 0.014).box(X(c, 3.4) - s * 0.02, 3.39, c, 0.014, 0.014, 0.28); }
  planks(m, ZQ + 0.12, STERN, CF, [0x7e6a50, 0x756148, 0x877258, 0x7b664c], inC, 1, [[WELL.x0, 4, ZQ, WELL.z1]]);
  planks(m, ZQ + 0.12, STERN, TOP, [0xa79a80, 0x9e9177, 0xafa288], (z) => wide(z, TOP) - SKIN, -1, [], 0.3);
  skin(m, FORE, AFT, LF, W - 0.08, [0x725132, 0x6a4a2d, 0x7b5a38], 0.24); skin(m, AFT, WELL.z1, LF, W - 0.08, [0x725132, 0x6a4a2d], 0.24, null, [1]);
  planks(m, AFT, WELL.z0 + 0.2, LF, [0x86643e, 0x7b5a36, 0x916d45, 0x815f3b], inL, 1, [[-9, WELL.x0 - 0.03, AFT, WELL.z0 + 0.2]]);
  planks(m, FORE, AFT, LF, [0x86643e, 0x7b5a36, 0x916d45, 0x815f3b], inL, 1); const [h0, h1, h2, h3] = HOLES.hatch;
  planks(m, FORE, ZQ, LOW, [0x83613b, 0x775735, 0x8d6a46], (z) => wide(z, LOW) - SKIN, -1, [[h0, h1, h2, h3]], 0.3);
  m.ink(0x1c140d, SURF.wood, 0.02).box(0, LF - 0.06, (FORE + AFT) / 2, 2.4, 0.01, (AFT - FORE) / 2).box((WELL.x0 + WELL.x1) / 2, LF - 0.06, (AFT + WELL.z1) / 2, 0.7, 0.01, (WELL.z1 - AFT) / 2).box(0, CF - 0.06, (WELL.z1 + STERN) / 2, 2.2, 0.01, (STERN - WELL.z1) / 2);   /* (dark under the boards, where they do not quite meet) */
  /* the hatch's sides, up to its grating */
  m.ink(0x5a4027, SURF.wood, 0.05); for (const s of [-1, 1]) { m.box(s * (h1 + 0.03), W + 0.05, (h2 + h3) / 2, 0.035, 0.18, (h3 - h2) / 2 + 0.05); m.box(0, W + 0.05, (h2 + h3) / 2 + s * ((h3 - h2) / 2 + 0.03), h1, 0.18, 0.035); }
  /* beams overhead, and the knees that hold them to her sides */
  const rib = (z, y, lowY, x0, x1, ink, knee) => { const w = wide(z, y - 0.09) - SKIN; m.ink(ink, SURF.wood, 0.05).box((Math.max(-w, x0) + Math.min(w, x1)) / 2, y - 0.07, z, (Math.min(w, x1) - Math.max(-w, x0)) / 2, 0.08, 0.075); if (knee) for (const s of [-1, 1]) { const e = s > 0 ? x1 : -x0; if (e < w) continue; const P = [[w + 0.02, y - 0.13], [w - 0.34, y - 0.13], [wide(z, y - 0.6) - SKIN + 0.02, y - 0.62]]; for (const d of [-0.05, 0.05]) { const [a, b, c] = P.map(([x, yy]) => [s * x, yy, z + d]); if ((d > 0) === (s > 0)) m.tri(b, a, c); else m.tri(a, b, c); } m.quad([s * P[1][0], P[1][1], z - 0.05], [s * P[1][0], P[1][1], z + 0.05], [s * P[2][0], P[2][1], z + 0.05], [s * P[2][0], P[2][1], z - 0.05]); } };
  for (const z of [6.3, 7.4, 9.4, 10.25, 11.2, 12.1, 13.0]) rib(z, TOP, CF, -9, 9, 0x6b4c2e, true);
  for (let z = -9; z < 4.4; z += 0.95) if (z < h2 - 0.1 || z > h3 + 0.1) rib(z, LOW, LF, -9, 9, 0x4a3420, true); else { rib(z, LOW, LF, -9, h0 - 0.02, 0x4a3420, true); rib(z, LOW, LF, h1 + 0.02, 9, 0x4a3420, true); }
  /* her ribs, up her sides below */
  for (let z = -9; z < 4.4; z += 0.95) for (const s of [-1, 1]) { if (s < 0 && z > 0.6 && z < 1.2) continue; m.ink(0x4a3420, SURF.wood, 0.06); for (let k = 0; k < 6; k++) { const a = lerp(LF, LOW - 0.1, k / 6), b = lerp(LF, LOW - 0.1, (k + 1) / 6), A = wide(z, a) - SKIN, D = wide(z, b) - SKIN, t = 0.07; m.quad([s * (A - t), a, z - 0.07], [s * (A - t), a, z + 0.07], [s * (D - t), b, z + 0.07], [s * (D - t), b, z - 0.07]); for (const e of [-0.07, 0.07]) m.quad([s * A, a, z + e], [s * (A - t), a, z + e], [s * (D - t), b, z + e], [s * D, b, z + e]); } }
  /* ---- the walls: her stern, the cabin's front, the bulkheads */
  m.ink(0x9c886c, SURF.wood, 0.03); pierced(m, STERN, CF, TOP, (y) => wide(STERN, y) - SKIN + 0.04, HOLES.stern);
  for (const [x, y, a, b] of HOLES.stern) { m.ink(C.white, SURF.wood, 0.03); for (const s of [-1, 1]) { m.box(x + s * (a + 0.05), y, STERN - 0.02, 0.055, b + 0.1, 0.04).box(x, y + s * (b + 0.05), STERN - 0.02, a, 0.055, 0.04); m.box(x + s * (a + 0.012), y, (STERN + L) / 2, 0.014, b, 0.07).box(x, y + s * (b + 0.012), (STERN + L) / 2, a, 0.014, 0.07); } }
  { const z = ZQ + 0.13; m.ink(0x8a765c, SURF.wood, 0.03); pierced(m, z, CF, TOP, (y) => wide(z, y) - SKIN + 0.03, [[0, (CF + W + 1.95) / 2, 0.5, (W + 1.95 - CF) / 2], ...HOLES.front]); m.ink(DARK, SURF.wood, 0.03); for (const s of [-1, 1]) m.box(s * 0.55, W + 0.98, z + 0.01, 0.05, 0.99, 0.04); m.box(0, W + 2.0, z + 0.01, 0.6, 0.05, 0.04); for (const [x, y, a, b] of HOLES.front) for (const s of [-1, 1]) m.box(x + s * (a + 0.02), y, ZQ + 0.09, 0.022, b + 0.04, 0.06).box(x, y + s * (b + 0.02), ZQ + 0.09, a, 0.022, 0.06); }
  /* the two steps in, and the lining of the stair */
  m.ink(0x7a5a38, SURF.wood, 0.05).box(0, (CF + W) / 2, ZQ + 0.16, DOWN.x, (W - CF) / 2, 0.16).box(0, CF + 0.15, ZQ + 0.5, DOWN.x, 0.15, 0.2); m.ink(DARK, SURF.wood).box(0, W + 0.004, ZQ + 0.31, DOWN.x, 0.012, 0.025).box(0, CF + 0.304, ZQ + 0.69, DOWN.x, 0.012, 0.025);
  across(m, BULK, CF, TOP, [[-0.8, 0.8, CF + 2.2]], [0x7a654c, 0x705c44, 0x836e54]); across(m, FORE, LF, LOW, [], [0x5a4028, 0x523a23, 0x634730]); across(m, MID, LF, LOW, [[0.3, 1.5, LF + 2.2]], [0x5a4028, 0x523a23, 0x634730]); across(m, AFT + 0.05, LF, LOW, [], [0x5a4028, 0x523a23], 0.045, [-9, WELL.x0]);
  along(m, WALL, MID, AFT, LF, LOW, [MATE.z0, MATE.z1, LF + 2.1], [0x5f452b, 0x574027, 0x674c31]);
  /* a rail of gilt along the captain's own walls, over the darker boards */
  for (const s of [-1, 1]) { m.ink(DARK, SURF.wood, 0.03); for (let z = ZQ + 0.15; z < STERN - 0.1; z += 0.62) { const b = Math.min(z + 0.62, STERN); const P = (q) => [s * (wide(q, CF + 0.9) - SKIN - 0.03), CF + 0.92, q]; beam(m, P(z), P(b), 0.025, 0.035); } }
  /* ---- the stair */
  { const n = 10, run = WELL.z1 - WELL.z0 - 0.2, cx = (WELL.x0 + WELL.x1) / 2, hx = (WELL.x1 - WELL.x0) / 2; for (let i = 0; i < n; i++) { const y = LF + (CF - LF) * (i + 1) / n, z = WELL.z0 + (i + 0.5) * run / n; m.ink(0x8a6a45, SURF.wood, 0.07).box(cx, y - 0.03, z + 0.02, hx, 0.03, run / n / 2 + 0.04); m.ink(0x4d3621, SURF.wood, 0.05).box(cx, y - 0.14, z + run / n / 2 - 0.02, hx - 0.03, 0.11, 0.015); }
    m.ink(0x5a4027, SURF.wood, 0.05); for (const x of [WELL.x0 + 0.02, WELL.x1 - 0.02]) { const a = [x, LF + 0.1, WELL.z0], b = [x, CF - 0.05, WELL.z1 - 0.15]; beam(m, a, b, 0.03, 0.13); }
    /* its wall on the inboard side, under the cabin's floor; on the outboard, a lining up to a shelf */
    m.ink(0x5a4028, SURF.wood, 0.05).box(WELL.x0 - 0.03, (LF + CF) / 2 - 0.03, (AFT + WELL.z1) / 2 + 0.03, 0.03, (CF - LF) / 2, (WELL.z1 - AFT) / 2); m.box(cx, (LF + CF) / 2 - 0.05, WELL.z1 + 0.03, hx, (CF - LF) / 2, 0.03);
    m.ink(0x6b4d2f, SURF.wood, 0.05).box(WELL.x1 + 0.34, CF + 0.4, (ZQ + WELL.z1) / 2 + 0.06, 0.34, 0.03, (WELL.z1 - ZQ) / 2 - 0.06).box(WELL.x1 + 0.02, (LF + CF + 0.4) / 2, (AFT + WELL.z1) / 2, 0.02, (CF + 0.4 - LF) / 2, (WELL.z1 - AFT) / 2);
    m.ink(DARK, SURF.wood, 0.04); const rz = WELL.z1 - 0.05, x = WELL.x0 - 0.04; beam(m, [x, CF + 0.92, ZQ + 0.15], [x, CF + 0.92, rz], 0.04, 0.035); m.ink(0x7a5a38, SURF.wood, 0.05); for (let z = ZQ + 0.3; z < rz; z += 0.24) m.drum(x, CF, z, 0.028, 0.02, 0.9, 6, false); m.ink(DARK, SURF.wood).drum(x, CF, rz, 0.05, 0.05, 1.02, 8).drum(x, CF + 1.02, rz, 0.065, 0.04, 0.07, 8);
    /* a rope to hold, down the outboard side */
    m.ink(C.rope, 0, 0.05); spar(m, [WELL.x1 - 0.09, LF + 0.95, WELL.z0 + 0.1], [WELL.x1 - 0.09, CF + 0.85, WELL.z1 - 0.3], 0.02, 0.02, 6, false); }
  /* the masts, through her to her keel */
  for (const [z] of SHIP.masts) { m.ink(C.oak, SURF.wood, 0.04).drum(0, LF, z, 0.31, 0.31, LOW - LF, 12, false); m.ink(IRON); for (const y of [LF + 0.5, LF + 1.7]) m.drum(0, y, z, 0.318, 0.318, 0.06, 12, false); m.ink(DARK, SURF.wood).drum(0, LF, z, 0.42, 0.38, 0.09, 12); }

  lobby(m); cabin(m); lower(m); return m;
}

function lobby(m) {
  /* the port wall: coats on pegs, a sea chest under them with boots beside it */
  const X = (z, y) => -(wide(z, y) - SKIN); m.ink(DARK, SURF.wood, 0.04); beam(m, [X(6.6, CF + 1.75) + 0.03, CF + 1.75, 6.55], [X(8.2, CF + 1.75) + 0.03, CF + 1.75, 8.25], 0.025, 0.06);
  coat(m, X(6.85, CF + 1.72) + 0.03, CF + 1.72, 6.85, 1, 0, 0x2f3b4a, 1.05); coat(m, X(7.4, CF + 1.72) + 0.03, CF + 1.72, 7.4, 1, 0, 0x5a4a2c, 0.9); coat(m, X(7.95, CF + 1.72) + 0.03, CF + 1.72, 7.95, 1, 0, 0x6b2a22, 0.6);
  m.ink(0x4f3622, SURF.wood, 0.06).box(-2.95, CF + 0.22, 7.3, 0.25, 0.22, 0.6); m.ink(0x5c4029, SURF.wood, 0.05).box(-2.95, CF + 0.46, 7.3, 0.27, 0.025, 0.62); m.ink(IRON); for (const z of [6.95, 7.65]) m.box(-2.95, CF + 0.24, z, 0.262, 0.23, 0.03); m.ink(BRASS, SURF.plain).box(-2.69, CF + 0.32, 7.3, 0.015, 0.05, 0.05);
  for (const [x, z, a] of [[-2.72, 6.42, 0.2], [-2.52, 6.36, -0.1]]) { m.ink(0x33241a, SURF.cloth, 0.05).box(x, CF + 0.045, z + 0.05, 0.055, 0.045, 0.14, a).drum(x, CF + 0.06, z - 0.02, 0.06, 0.075, 0.3, 8, false); }
  /* on the shelf over the stair: a lantern to carry, a box, a coil */
  m.ink(0x6d4b2c, SURF.wood, 0.06).box(2.95, CF + 0.55, 6.9, 0.2, 0.12, 0.24, 0.1); coil(m, 2.93, CF + 0.43, 6.1, 0.2, 4, 0.02); m.ink(0x7a6a4a, SURF.cloth, 0.06).drum(2.94, CF + 0.43, 5.7, 0.12, 0.1, 0.3, 9);
  /* a mat before the steps, and the curtain drawn back at the captain's doorway, on both sides of it */
  m.ink(0x7a6238, SURF.cloth, 0.12).box(0, CF + 0.012, 6.6, 0.55, 0.012, 0.36); for (let i = -4; i <= 4; i++) m.ink(i & 1 ? 0x5f4b2a : 0x8a7044, SURF.cloth, 0.05).box(i * 0.12, CF + 0.026, 6.6, 0.05, 0.003, 0.35);
  m.ink(BRASS, SURF.plain); spar(m, [-0.95, CF + 2.13, BULK - 0.12], [0.95, CF + 2.13, BULK - 0.12], 0.016, 0.016, 6);
  for (const s of [-1, 1]) { drape(m, (u, v) => { const w = 0.24 * (1 - 0.6 * Math.exp(-Math.pow((v - 0.55) / 0.16, 2))); return [s * (0.96 - u * w), CF + 2.12 - v * 2.0, BULK - 0.12 - 0.05 * Math.sin(u * 15) * (0.5 + 0.5 * v)]; }, 12, 12, RED); m.ink(BRASS, SURF.plain).box(s * 0.92, CF + 1.02, BULK - 0.13, 0.07, 0.03, 0.07); }
}

function cabin(m) {
  const z1 = STERN, y = CF;
  /* the seat under the stern windows: lockers with their doors, a long cushion in three, and a heap to lean on at each end */
  const w = (z, yy = y + 0.3) => wide(z, yy) - SKIN; m.ink(0x6b4c2e, SURF.wood, 0.05); { const f = 13.2, a = w(f), b = w(z1); m.quad([-a, y, f], [a, y, f], [a, y + 0.4, f], [-a, y + 0.4, f]); m.quad([-a, y + 0.4, f - 0.03], [a, y + 0.4, f - 0.03], [b, y + 0.4, z1], [-b, y + 0.4, z1]); m.ink(DARK, SURF.wood, 0.04).box(0, y + 0.38, f - 0.02, a, 0.03, 0.025).box(0, y + 0.03, f - 0.01, a, 0.03, 0.015); for (let i = -2; i <= 2; i++) { const x = i * 0.92; m.ink(0x7c5a37, SURF.wood, 0.05).box(x, y + 0.205, f - 0.012, 0.4, 0.13, 0.014); m.ink(BRASS, SURF.plain).box(x + 0.3, y + 0.21, f - 0.034, 0.02, 0.02, 0.012); }
    for (let i = -1; i <= 1; i++) drape(m, (u, v) => { const x = i * 1.52 + (u - 0.5) * 1.49, e = Math.pow(Math.sin(u * Math.PI), 0.18) * Math.pow(Math.sin(Math.max(0.0001, v) * Math.PI), 0.18), k = clamp(x, -w(f + v * 0.64), w(f + v * 0.64)); return [k, y + 0.39 + 0.1 * e, f - 0.02 + v * 0.68]; }, 10, 6, 0x63302a); }
  const cushion = (x, yy, z, r, ink, lean) => drape(m, (u, v) => { const a = u - 0.5, b = v - 0.5, p = Math.pow(Math.max(0, (1 - 4 * a * a) * (1 - 4 * b * b)), 0.45); return [x + a * r * 2 * Math.cos(lean) + p * 0.09 * Math.sin(lean), yy + b * r * 2 * 0.95, z - p * 0.1 - b * 0.12]; }, 7, 7, ink);
  cushion(-1.98, y + 0.68, 13.74, 0.19, 0xb08a4a, 0.5); cushion(-1.62, y + 0.66, 13.78, 0.17, 0x35506a, 0.2); cushion(1.95, y + 0.68, 13.74, 0.19, 0x35506a, -0.5);
  /* a sill under the windows, with what a person leaves there */
  m.ink(0x7a5a38, SURF.wood, 0.04).box(0, 2.53, z1 - 0.07, 2.05, 0.025, 0.08); m.ink(0x4a6a58, SURF.plain, 0.03).drum(-0.7, 2.555, z1 - 0.08, 0.035, 0.028, 0.16, 8).drum(-0.7, 2.715, z1 - 0.08, 0.014, 0.014, 0.06, 6); m.ink(0xd8c8a0, SURF.plain, 0.03).drum(0.68, 2.555, z1 - 0.08, 0.05, 0.02, 0.05, 9); m.ink(0xb06a58, SURF.plain, 0.04).drum(0.82, 2.555, z1 - 0.08, 0.02, 0.05, 0.06, 7);
  /* curtains at the stern windows, tied back */
  m.ink(BRASS, SURF.plain); spar(m, [-2.12, 3.95, z1 - 0.1], [2.12, 3.95, z1 - 0.1], 0.014, 0.014, 6); for (const [x, s] of [[-2.06, 1], [-0.725, 0], [0.725, 0], [2.06, -1]]) drape(m, (u, v) => { const n = 0.05 + 0.1 * Math.abs(v - 0.62) * 1.4; return [x + (u - 0.5) * 2 * n + s * 0.02, 3.94 - v * 1.36, z1 - 0.1 - 0.03 * Math.sin(u * 13)]; }, 9, 8, 0x6b3a30);
  /* the table, its feet and its rim; stools: one drawn up to it, one kicked aside */
  m.ink(0x6f4d2e, SURF.wood, 0.04).box(T.x, T.y - 0.03, T.z, T.hx, 0.03, T.hz); m.ink(DARK, SURF.wood, 0.03); for (const s of [-1, 1]) m.box(T.x + s * (T.hx - 0.015), T.y + 0.012, T.z, 0.015, 0.022, T.hz).box(T.x, T.y + 0.012, T.z + s * (T.hz - 0.015), T.hx, 0.022, 0.015).box(T.x + s * 0.55, y + 0.36, T.z, 0.05, 0.36, 0.3).box(T.x + s * 0.55, y + 0.04, T.z, 0.07, 0.04, 0.42); m.box(T.x, y + 0.2, T.z, 0.52, 0.035, 0.04);
  m.ink(0x7c5a37, SURF.wood, 0.05).drum(0, y + 0.42, 10.36, 0.2, 0.2, 0.045, 12); m.ink(DARK, SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; spar(m, [Math.cos(a) * 0.11, y + 0.42, 10.36 + Math.sin(a) * 0.11], [Math.cos(a) * 0.19, y, 10.36 + Math.sin(a) * 0.19], 0.02, 0.016, 6); }
  chart(m); onTable(m); 
  /* the rug, an oval in three rings */
  { const R = [[1.75, 1.45, 0x5c2e28], [1.52, 1.22, 0x9a8458], [1.44, 1.14, 0x35444e], [0.95, 0.72, 0x5c2e28]]; R.forEach(([a, b, ink], k) => { m.ink(ink, SURF.cloth, 0.05); for (let i = 0; i < 28; i++) { const p = i / 28 * 6.2832, q = (i + 1) / 28 * 6.2832, h = y + 0.008 + k * 0.004; m.tri([0, h, 11.1], [Math.cos(q) * a, h, 11.1 + Math.sin(q) * b], [Math.cos(p) * a, h, 11.1 + Math.sin(p) * b]); } }); }
  /* the captain's bunk along the starboard side, its window at the foot of it, and a shelf of books over the head */
  bunk(m, B.x, B.z, 0.44, 1.06, y, 0.48, -1, 0x2f4356, -1);
  { const x = w(9.35, y + 1.6) - 0.12; m.ink(0x6b4c2e, SURF.wood, 0.04).box(x, y + 1.5, 9.35, 0.13, 0.018, 0.5).box(x - 0.12, y + 1.56, 9.35, 0.012, 0.03, 0.5); let z = 9.76; z -= books(m, x, y + 1.52, z, 9, Math.PI / 2, 2, 0.085); m.ink(0x7a5a2a, SURF.wood).drum(x, y + 1.52, 9.02, 0.05, 0.05, 0.13, 8); m.ink(0xe0d2a4, SURF.plain).drum(x, y + 1.6, 9.02, 0.02, 0.018, 0.12, 6); }
  /* the stove on its tray of sand, to port, with a kettle on it, wood beside it and the pipe up through the deck */
  { const [x, z] = AT.stove; m.ink(0x8a8478, SURF.stone, 0.05).box(x, y + 0.03, z, 0.42, 0.03, 0.38); m.ink(IRON, SURF.plain, 0.04).box(x, y + 0.4, z, 0.27, 0.25, 0.24).box(x, y + 0.67, z, 0.31, 0.025, 0.28); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(x + a * 0.22, y + 0.1, z + b * 0.19, 0.025, 0.06, 0.025);
    m.ink(0xff8a30, SURF.ember, 0).box(x + 0.272, y + 0.38, z, 0.006, 0.1, 0.13); m.ink(0x1c1c20); for (let i = -2; i <= 2; i++) m.box(x + 0.282, y + 0.38, z + i * 0.058, 0.007, 0.115, 0.009); m.box(x + 0.282, y + 0.5, z, 0.01, 0.014, 0.16).box(x + 0.282, y + 0.26, z, 0.01, 0.014, 0.16);
    m.ink(IRON).drum(x, y + 0.69, z, 0.085, 0.085, TOP - y - 0.69, 10, false); for (const h of [1.2, 1.9]) m.drum(x, y + h, z, 0.1, 0.1, 0.05, 10, false); m.ink(0x55555a).drum(x, TOP - 0.04, z, 0.19, 0.17, 0.05, 12);
    m.ink(0x3c332c, SURF.plain, 0.03).drum(x + 0.14, y + 0.695, z - 0.13, 0.1, 0.075, 0.13, 10).drum(x + 0.14, y + 0.825, z - 0.13, 0.03, 0.02, 0.03, 6); spar(m, [x + 0.2, y + 0.75, z - 0.09], [x + 0.29, y + 0.83, z - 0.03], 0.016, 0.01, 5);
    for (let i = 0; i < 7; i++) { m.ink(i & 1 ? 0x7a5a3a : 0x684a2e, SURF.wood, 0.1); const k = i < 4 ? i : i - 3.5, h = i < 4 ? 0.06 : 0.17; spar(m, [x - 0.24 + k * 0.13, y + h, z - 0.66], [x - 0.2 + k * 0.13, y + h, z - 0.38], 0.055, 0.05, 7); } }
  /* a low press along the port side under its window: books, a globe, a glass, a basin */
  { const X = -2.66, Z = 10.75, h = y + 0.84; m.ink(0x64462a, SURF.wood, 0.05).box(X, y + 0.42, Z, 0.23, 0.42, 0.7); m.ink(DARK, SURF.wood, 0.04).box(X + 0.01, h, Z, 0.26, 0.022, 0.73); for (const s of [-1, 1]) { m.ink(0x7c5a37, SURF.wood, 0.05).box(X + 0.236, y + 0.4, Z + s * 0.35, 0.012, 0.33, 0.3); m.ink(0x6b4c2e, SURF.wood, 0.05).box(X + 0.25, y + 0.4, Z + s * 0.35, 0.006, 0.24, 0.21); m.ink(BRASS, SURF.plain).box(X + 0.262, y + 0.45, Z + s * 0.09, 0.012, 0.03, 0.012); }
    let z = Z + 0.68; z -= books(m, X, h + 0.02, z, 8, Math.PI / 2, 5, 0.1); m.ink(DARK, SURF.wood).box(X, h + 0.09, z - 0.02, 0.1, 0.07, 0.012);
    m.ink(BRASS, SURF.plain).drum(X, h + 0.02, Z, 0.09, 0.07, 0.025, 10).drum(X, h + 0.04, Z, 0.014, 0.014, 0.05, 6); { const c = [X, h + 0.235, Z], r = 0.145, P = (a, b) => [c[0] + r * Math.cos(b) * Math.cos(a), c[1] + r * Math.sin(b), c[2] + r * Math.cos(b) * Math.sin(a)]; for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) { const a = i / 14 * 6.2832, a2 = (i + 1) / 14 * 6.2832, b = (j / 8 - 0.5) * Math.PI, b2 = ((j + 1) / 8 - 0.5) * Math.PI; m.ink(Math.sin(i * 1.7) + Math.cos(j * 2.3 + i) > 0.75 ? 0x9a8250 : 0x3d6672, SURF.plain, 0.03).quad(P(a, b), P(a, b2), P(a2, b2), P(a2, b)); } m.ink(BRASS, SURF.plain); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; line(m, [c[0], c[1] + Math.cos(a) * 0.165, c[2] + Math.sin(a) * 0.165], [c[0], c[1] + Math.cos(b) * 0.165, c[2] + Math.sin(b) * 0.165], 0.007); } }
    m.ink(0xd4c8ae, SURF.plain, 0.02).drum(X, h + 0.022, Z - 0.45, 0.1, 0.17, 0.09, 14, false).drum(X, h + 0.024, Z - 0.45, 0.1, 0.1, 0.012, 14); m.ink(0x5a7a80, SURF.plain, 0).drum(X, h + 0.075, Z - 0.45, 0.15, 0.15, 0.004, 14); }
  /* two crossed blades and a small round shield on the bulkhead to port, a painted board to starboard */
  { const z = BULK + 0.06; m.ink(0x9a9a9c, SURF.plain, 0.02); for (const s of [-1, 1]) { const c = [-1.75, y + 1.62]; spar(m, [c[0] - s * 0.42, c[1] - 0.36, z + 0.02], [c[0] + s * 0.42, c[1] + 0.36, z + 0.02], 0.02, 0.012, 4); m.ink(BRASS, SURF.plain).box(c[0] - s * 0.3, c[1] - 0.257, z + 0.03, 0.05, 0.05, 0.014); m.ink(0x9a9a9c, SURF.plain, 0.02); }
    m.ink(0x35506a, SURF.wood, 0.03); const q = (r, k, d) => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = (i + 1) / 18 * 6.2832; m.tri([-1.75, y + 1.62, z + d + 0.03], [-1.75 + Math.cos(a) * r, y + 1.62 + Math.sin(a) * r, z + d], [-1.75 + Math.cos(b) * r, y + 1.62 + Math.sin(b) * r, z + d]); } }; q(0.23, 0, 0.05); m.ink(IRON); q(0.07, 0, 0.09);
    /* a picture of a ship on a green sea */
    const cx = 1.85, cy = y + 1.75; m.ink(BRASS, SURF.plain, 0.02).box(cx, cy, z, 0.42, 0.31, 0.02); m.ink(0xc8b98e, SURF.plain, 0).box(cx, cy, z + 0.012, 0.37, 0.26, 0.012); m.ink(0x5a7a6c, SURF.plain, 0).box(cx, cy - 0.15, z + 0.016, 0.37, 0.11, 0.012); m.ink(0x4a2f1c).quad([cx - 0.16, cy - 0.1, z + 0.031], [cx + 0.13, cy - 0.1, z + 0.031], [cx + 0.2, cy - 0.02, z + 0.031], [cx - 0.2, cy - 0.03, z + 0.031]); m.ink(0xe8dcc0); for (const [x, h] of [[-0.09, 0.2], [0.07, 0.23]]) m.quad([cx + x - 0.07, cy, z + 0.032], [cx + x + 0.07, cy, z + 0.032], [cx + x + 0.04, cy + h, z + 0.032], [cx + x - 0.05, cy + h, z + 0.032]); }
  /* rolled charts in a cask, in the corner by the bulkhead, and a spyglass laid on the seat */
  m.ink(0x6d4b2c, SURF.wood, 0.06).drum(1.15, y, 8.85, 0.13, 0.16, 0.42, 10, false); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.ink(i & 1 ? 0xd8c79c : 0xc8b488, SURF.plain, 0.04); spar(m, [1.15 + Math.cos(a) * 0.07, y + 0.05, 8.85 + Math.sin(a) * 0.07], [1.15 + Math.cos(a) * 0.14, y + 0.74 + (i % 3) * 0.07, 8.85 + Math.sin(a) * 0.12], 0.024, 0.024, 7); }
  m.ink(0x4a2f1c, SURF.cloth); spar(m, [0.35, y + 0.53, 13.42], [0.62, y + 0.53, 13.5], 0.035, 0.035, 9); m.ink(BRASS, SURF.plain); spar(m, [0.62, y + 0.53, 13.5], [0.82, y + 0.53, 13.56], 0.026, 0.026, 9);
}
/* the sea, as it is (world/seachart.js), on a sheet on the table: the islands, the ways between them, the harbours */
function chart(m) {
  const { y, x, z } = CHART, hw = 0.43, hh = 0.44; m.ink(0xdccb9c, SURF.plain, 0.02); drape(m, (u, v) => { const a = u - 0.5, e = Math.max(0, Math.abs(a) - 0.42) * 0.5; return [x + a * hw * 2, y + e * e * 6, z + (v - 0.5) * hh * 2]; }, 10, 4, 0xdccb9c);
  const P = (q, h) => { const [a, b] = onChart(q[0], q[1]); return [a, y + h, b]; }, dash = (a, b, w, h) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w; m.quad([a[0] - nx, y + h, a[2] - nz], [b[0] - nx, y + h, b[2] - nz], [b[0] + nx, y + h, b[2] + nz], [a[0] + nx, y + h, a[2] + nz]); };
  for (const s of ISLES) { const V = s.pts.map((p) => new THREE.Vector2(p[0], p[1])); m.ink(0xb59a62, SURF.plain, 0.03); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V, [])) m.tri(P(s.pts[a], 0.004), P(s.pts[b], 0.004), P(s.pts[c], 0.004)); m.ink(0x4a3018, SURF.plain, 0); s.pts.forEach((p, i) => dash(P(p, 0), P(s.pts[(i + 1) % s.pts.length], 0), 0.0022, 0.006)); }
  m.ink(0x7a4a30, SURF.plain, 0); for (const w of WAYS) for (let i = 1; i < w.pts.length; i++) { const a = P(w.pts[i - 1], 0), b = P(w.pts[i], 0), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.02)); for (let k = 0; k < n; k++) dash(a.map((v, j) => lerp(v, b[j], k / n)), a.map((v, j) => lerp(v, b[j], (k + 0.55) / n)), 0.0014, 0.005); }
  for (const id in HARBOURS) { const p = P([HARBOURS[id].x, HARBOURS[id].z], 0); m.ink(0x8a1f14, SURF.plain, 0).drum(p[0], y + 0.005, p[2], 0.009, 0.009, 0.003, 8); }
  /* a star for north, a border */
  m.ink(0x4a3018, SURF.plain, 0); { const c = [x + 0.3, z - 0.3]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, r = i & 1 ? 0.028 : 0.055, q = a + 0.3, p = a - 0.3; m.tri([c[0] + Math.sin(p) * 0.012, y + 0.005, c[1] + Math.cos(p) * 0.012], [c[0] + Math.sin(q) * 0.012, y + 0.005, c[1] + Math.cos(q) * 0.012], [c[0] + Math.sin(a) * r, y + 0.005, c[1] + Math.cos(a) * r]); } }
  for (const s of [-1, 1]) m.box(x + s * 0.385, y + 0.003, z, 0.002, 0.001, 0.41).box(x, y + 0.003, z + s * 0.41, 0.385, 0.001, 0.002);
}
function onTable(m) {
  const y = T.y; /* weights on its corners: a stone, an inkwell, a knife, a shell */
  m.ink(0x77746c, SURF.stone, 0.05).drum(-0.4, y + 0.012, 10.9, 0.04, 0.03, 0.035, 7); m.ink(0x25304a, SURF.plain, 0.03).drum(0.4, y + 0.012, 11.68, 0.035, 0.03, 0.05, 8); m.ink(0xe8e0cc, SURF.plain); spar(m, [0.41, y + 0.05, 11.68], [0.47, y + 0.24, 11.62], 0.004, 0.012, 4); m.ink(BRASS, SURF.plain).box(0.36, y + 0.03, 10.94, 0.05, 0.02, 0.05);
  /* dividers, standing open on it */
  m.ink(BRASS, SURF.plain); line(m, [-0.1, y + 0.018, 11.42], [-0.05, y + 0.024, 11.56], 0.004); line(m, [-0.01, y + 0.018, 11.43], [-0.05, y + 0.024, 11.56], 0.004); m.drum(-0.05, y + 0.02, 11.56, 0.008, 0.008, 0.01, 6);
  /* a plate with bread and cheese, a cup, a candle in a dish */
  m.ink(0x8a8a86, SURF.plain, 0.03).drum(-0.62, y, 11.55, 0.08, 0.11, 0.015, 14); m.ink(0xa8743a, SURF.plain, 0.06).drum(-0.64, y + 0.015, 11.53, 0.06, 0.035, 0.05, 9); m.ink(0xd8b45a, SURF.plain, 0.03).tri([-0.6, y + 0.055, 11.62], [-0.54, y + 0.055, 11.55], [-0.63, y + 0.055, 11.6]).box(-0.575, y + 0.033, 11.6, 0.035, 0.02, 0.018, 0.6); m.ink(0x7a7a78, SURF.plain, 0.03).drum(-0.64, y, 11.22, 0.034, 0.04, 0.09, 10, false).drum(-0.64, y + 0.01, 11.22, 0.034, 0.034, 0.05, 10);
  m.ink(BRASS, SURF.plain).drum(0.63, y, 11.05, 0.07, 0.085, 0.015, 12); m.ink(0xe0d2a4, SURF.plain).drum(0.63, y + 0.015, 11.05, 0.02, 0.018, 0.12, 7); m.ink(0xffc060, SURF.ember, 0).drum(0.63, y + 0.137, 11.05, 0.009, 0.001, 0.035, 6);
  books(m, 0.56, y, 11.42, 3, 0.4, 3); m.ink(0x4a2f1c, SURF.cloth).box(0.62, y + 0.018, 11.24, 0.09, 0.018, 0.065, 0.3); m.ink(0xe0d4b4, SURF.plain, 0).box(0.62, y + 0.04, 11.24, 0.08, 0.004, 0.058, 0.3);
}

function lower(m) {
  const y = LF, w = (z, yy) => wide(z, yy) - SKIN;
  /* the mate's room: a bunk made up and never slept in, a table let down from her side, a chest, a shelf, a mirror */
  bunk(m, -2.28, 0.35, 0.34, 0.98, y, 0.42, 1, 0x5a5236, -1);
  m.ink(0x6b4c2e, SURF.wood, 0.05).box(-2.32, y + 0.7, 3.78, 0.34, 0.025, 0.5); m.ink(DARK, SURF.wood); for (const s of [-1, 1]) m.box(-2.05, y + 0.34, 3.78 + s * 0.42, 0.03, 0.34, 0.03); m.ink(0xd4c8ae, SURF.plain, 0.02).drum(-2.35, y + 0.725, 3.95, 0.06, 0.09, 0.05, 12, false).drum(-2.35, y + 0.727, 3.95, 0.06, 0.06, 0.01, 12); m.ink(0xb06a48, SURF.plain, 0.03).drum(-2.5, y + 0.725, 3.6, 0.05, 0.035, 0.16, 9); m.ink(0x7a9a58, SURF.leaf || 0, 0.1); for (let i = 0; i < 5; i++) { const a = i * 1.26; line(m, [-2.5, y + 0.87, 3.6], [-2.5 + Math.cos(a) * 0.07, y + 1.02 + (i % 2) * 0.04, 3.6 + Math.sin(a) * 0.07], 0.007); }
  m.ink(0x4f3622, SURF.wood, 0.06).box(-0.8, y + 0.2, 0.1, 0.24, 0.2, 0.38); m.ink(0x5c4029, SURF.wood).box(-0.8, y + 0.405, 0.1, 0.26, 0.02, 0.4); m.ink(IRON).box(-0.8, y + 0.21, 0.1, 0.248, 0.212, 0.03); m.ink(0x8a7a5a, SURF.cloth, 0.05).box(-0.8, y + 0.46, 0.05, 0.16, 0.035, 0.2, 0.15); m.ink(0x6a4a3a, SURF.cloth, 0.05).box(-0.8, y + 0.52, 0.05, 0.14, 0.03, 0.18, 0.05);
  { const x = -(w(2, y + 1.5)) + 0.14; m.ink(0x6b4c2e, SURF.wood, 0.04).box(x, y + 1.45, 1.95, 0.13, 0.018, 0.5).box(x + 0.12, y + 1.5, 1.95, 0.012, 0.03, 0.5); books(m, x, y + 1.47, 2.4, 5, Math.PI / 2, 4, 0.08); m.ink(0x3a4a5a, SURF.plain).drum(x, y + 1.47, 1.65, 0.05, 0.05, 0.14, 9); }
  m.ink(DARK, SURF.wood).box(WALL - 0.055, y + 1.6, 1.4, 0.015, 0.2, 0.15); m.ink(0x5a686c, SURF.plain, 0).box(WALL - 0.072, y + 1.6, 1.4, 0.004, 0.17, 0.12); m.ink(DARK, SURF.wood, 0.04).box(WALL - 0.06, y + 1.75, 0.2, 0.015, 0.05, 0.5); for (const z of [-0.1, 0.2, 0.5]) m.ink(BRASS, SURF.plain).box(WALL - 0.1, y + 1.75, z, 0.04, 0.012, 0.012); m.ink(0x7a2a22, SURF.cloth, 0.08).box(-1.35, y + 0.012, 1.7, 0.42, 0.01, 0.7); for (const z of [1.1, 1.7, 2.3]) m.ink(0xb08a4a, SURF.cloth).box(-1.35, y + 0.024, z, 0.41, 0.003, 0.04);
  /* the passage: a long locker to starboard with shelves over it, crocks and bread, two casks lashed, sacks */
  { const X = 2.42, Z = 2.1; m.ink(0x5a3d25, SURF.wood, 0.05).box(X, y + 0.44, Z, 0.23, 0.44, 0.98); m.ink(0x7c5a37, SURF.wood, 0.05).box(X - 0.01, y + 0.9, Z, 0.26, 0.025, 1.0); for (let i = 0; i < 3; i++) { const z = Z - 0.65 + i * 0.65; m.ink(0x6b4c2e, SURF.wood, 0.05).box(X - 0.236, y + 0.44, z, 0.012, 0.36, 0.28); m.ink(BRASS, SURF.plain).box(X - 0.255, y + 0.52, z + 0.2, 0.012, 0.03, 0.012); }
    const x = w(Z, y + 1.6) - 0.14; for (const h of [1.38, 1.82]) m.ink(0x6b4c2e, SURF.wood, 0.05).box(x, y + h, Z, 0.14, 0.018, 0.95).box(x - 0.13, y + h + 0.05, Z, 0.01, 0.025, 0.95); for (const s of [-1, 1]) m.box(x, y + 1.6, Z + s * 0.95, 0.14, 0.26, 0.018);
    for (let i = 0; i < 7; i++) { const z = Z - 0.78 + i * 0.26, r = 0.06 + (i % 3) * 0.015; m.ink([0x9a6a44, 0xc8b898, 0x5a6a5a][i % 3], SURF.plain, 0.05).drum(x, y + 1.4, z, r * 0.8, r, 0.1, 9, false).drum(x, y + 1.5, z, r, r * 0.6, 0.07, 9); if (i % 2) m.ink(0xb89a68, SURF.cloth, 0.05).drum(x, y + 1.57, z, r * 0.66, r * 0.5, 0.025, 9); }
    for (let i = 0; i < 5; i++) { const z = Z - 0.7 + i * 0.33; m.ink([0x4a5a3a, 0x3a3a4a, 0x6a3a2a][i % 3], SURF.plain, 0.04).drum(x, y + 1.84, z, 0.045, 0.045, 0.13, 8).drum(x, y + 1.97, z, 0.02, 0.016, 0.07, 6); }
    for (const [bx, bz, r] of [[X, Z + 0.65, 0.12], [X - 0.05, Z + 0.35, 0.095]]) m.ink(0x7a5630, SURF.plain, 0.05).drum(bx, y + 0.925, bz, r * 0.92, r, 0.03, 14, false).drum(bx, y + 0.955, bz, r, r * 0.8, 0.035, 14, false).drum(bx, y + 0.99, bz, r * 0.8, r * 0.3, 0.02, 14); m.ink(0x8a6a45, SURF.wood).box(X, y + 0.935, Z - 0.15, 0.17, 0.012, 0.24, 0.1); m.ink(0x8a5a40, SURF.plain, 0.05).drum(X, y + 0.925, Z - 0.65, 0.1, 0.15, 0.1, 14, false).drum(X, y + 0.93, Z - 0.65, 0.1, 0.1, 0.02, 11); for (let i = 0; i < 6; i++) m.ink(i % 2 ? 0x7a3224 : 0x74682c, SURF.plain, 0.05).drum(X + Math.cos(i * 1.05) * 0.07, y + 0.97, Z - 0.65 + Math.sin(i * 1.05) * 0.07, 0.03, 0.03, 0.055, 7); }
  for (const [x, z, r, a, b] of ROUND.slice(0, 4)) cask(m, x, a, z, r, b - a);
  m.ink(C.rope, 0, 0.06); for (const [x, z] of [[2.28, 0.35], [2.24, -0.42]]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; line(m, [x + Math.cos(a) * 0.35, y + 0.55, z + Math.sin(a) * 0.35], [x + Math.cos(b) * 0.35, y + 0.55, z + Math.sin(b) * 0.35], 0.014); }
  /* the hold: empty, and ready: ring bolts in her sides, a coil of cable, a spare sail rolled along a side, a stack of planks, straw */
  coil(m, -1.3, y, -8.6, 0.42, 5, 0.032); coil(m, -1.3, y, -8.6, 0.33, 5, 0.032);
  m.ink(IRON); for (let z = -8.5; z < -1; z += 1.9) for (const s of [-1, 1]) { const x = s * (w(z + 0.45, y + 0.7) - 0.02), c = z + 0.45; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, b = (i + 1) / 9 * 6.2832; line(m, [x - s * 0.04, y + 0.62 + Math.cos(a) * 0.07, c + Math.sin(a) * 0.07], [x - s * 0.04, y + 0.62 + Math.cos(b) * 0.07, c + Math.sin(b) * 0.07], 0.012); } }
  { const s = 1, P = (z) => [s * (w(z, y + 0.1) - 0.2), y + 0.15, z]; m.ink(0xc8bb98, SURF.cloth, 0.06); spar(m, P(-6.4), P(-3.6), 0.15, 0.14, 10); m.ink(C.rope); for (const z of [-6, -5, -4]) { const p = P(z); m.drum(p[0], p[1] - 0.001, p[2], 0.001, 0.001, 0.001, 3); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832; line(m, [p[0] + Math.cos(a) * 0.155, p[1] + Math.sin(a) * 0.155, p[2]], [p[0] + Math.cos(b) * 0.155, p[1] + Math.sin(b) * 0.155, p[2]], 0.012); } } }
  m.ink(0x6d4b2c, SURF.wood, 0.06).box(2.22, y + 0.2, -7.5, 0.29, 0.2, 0.29, 0.2); m.ink(DARK, SURF.wood); for (const s of [-1, 1]) m.box(2.22, y + 0.2 + s * 0.17, -7.5, 0.3, 0.025, 0.3, 0.2);
  for (let i = 0; i < 90; i++) { const a = i * 2.399, r = Math.sqrt(i / 90) * 1.7, x = Math.cos(a) * r * 0.9 - 0.1, z = -4.6 + Math.sin(a) * r * 1.6, t = a * 3.1; m.ink(i & 1 ? 0xb89a52 : 0xa08444, 0, 0.15).box(x, y + 0.006, z, 0.09, 0.004, 0.006, t); }
}

/* what keeps the sun out of her but at her windows, her door and her hatch: her shell and her decks again, in plain sheets that are drawn into the sun's shadow and
   nowhere else. (What is drawn casts by its far sides only, and a deck is one sheet: the sun came down through it.) */
export function drawShade() {
  const m = new Mesher(38613); m.at(0, 0, 0).ink(0, 0, 0); const S = HOLES.side, za = (-1 + 2 * S.seg / 30) * L, zb = (-1 + 2 * (S.seg + 1) / 30) * L, win = [lerp(za, zb, S.u[0]), lerp(za, zb, S.u[1]), 3.03, 3.75], back = SKIN - 0.07;
  const wall = (z0, z1, y0, y1, gap) => { const cutAt = (a, b, h, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(lerp(a, b, i / n)); if (gap) o.push(...h); return [...new Set(o)].sort((p, q) => p - q); }, Z = cutAt(z0, z1, gap && gap.slice(0, 2), Math.ceil((z1 - z0) / 0.95)), Y = cutAt(y0, y1, gap && gap.slice(2), 3); for (const s of [-1, 1]) for (let i = 1; i < Z.length; i++) for (let j = 1; j < Y.length; j++) { const p = Z[i - 1], q = Z[i], a = Y[j - 1], b = Y[j]; if (gap && (p + q) / 2 > gap[0] && (p + q) / 2 < gap[1] && (a + b) / 2 > gap[2] && (a + b) / 2 < gap[3]) continue; const P = (z, y) => [s * (wide(z, y) - back), y, z]; m.quad(P(p, a), P(q, a), P(q, b), P(p, b)); } };
  wall(FORE - 0.1, ZQ + 0.1, LF, W - 0.02); wall(ZQ, L, LF, CF); wall(ZQ, L, CF, Q - 0.02, win);
  const [x0, x1, h0, h1] = HOLES.hatch, flat = (z0, z1, y, a = -9, b = 9) => { const n = Math.ceil((z1 - z0) / 0.95); for (let i = 0; i < n; i++) { const p = lerp(z0, z1, i / n), q = lerp(z0, z1, (i + 1) / n), A = wide(p, y), B = wide(q, y); m.quad([Math.max(-A, a), y, p], [Math.min(A, b), y, p], [Math.min(B, b), y, q], [Math.max(-B, a), y, q]); } };
  flat(FORE - 0.1, h0, W - 0.05); flat(h0, h1, W - 0.05, -9, x0); flat(h0, h1, W - 0.05, x1, 9); flat(h1, ZQ + 0.08, W - 0.05); flat(ZQ, L, Q - 0.05);
  pierced(m, L, LF, Q, (y) => wide(L - 0.05, y), HOLES.stern); pierced(m, ZQ + 0.06, W, Q, (y) => wide(ZQ, y), [HOLES.door, ...HOLES.front]);
  pierced(m, BULK, CF, Q, (y) => wide(BULK, y), [[0, CF + 1.1, 0.8, 1.1]]); pierced(m, MID, LF, W, (y) => wide(MID, y), [[0.9, LF + 1.1, 0.6, 1.1]]); pierced(m, FORE - 0.1, LF, W, (y) => wide(FORE, y), []); return m;
}
/* what is seen through her windows from further off than one can see into her: lit glass */
export function drawPanes() {
  const m = new Mesher(38610); m.at(0, 0, 0).ink(0xffc766, SURF.window, 0); for (const [x, y, a, b] of HOLES.stern) m.box(x, y, L - 0.02, a, b, 0.02); for (const [x, y, a, b] of HOLES.front) m.box(x, y, ZQ + 0.04, a, b, 0.02);
  const S = HOLES.side, z = (-1 + 2 * (S.seg + 0.5) / 30) * L; for (const s of [-1, 1]) m.box(s * (wide(z, 3.4) - 0.05), 3.39, z, 0.02, 0.36, 0.28); return m;
}
/* the stove's pipe where it comes out of the deck by the wheel: always drawn */
export function drawPipe() { const m = new Mesher(38611), [x, z, y] = AT.pipe; m.at(0, 0, 0).ink(IRON, 0, 0.04).drum(x, Q - 0.1, z, 0.085, 0.085, y - Q - 0.1, 10, false).drum(x, y - 0.12, z, 0.17, 0.03, 0.12, 10); m.ink(0x55555a).drum(x, Q, z, 0.2, 0.18, 0.04, 12); return m; }
/* the cabin's door, about its own hinge */
export function drawLeaf() {
  const m = new Mesher(38612); m.at(0, 0, 0); for (let i = 0; i < 5; i++) m.ink(i & 1 ? 0x5a3d25 : 0x634529, SURF.wood, 0.05).box(0.1 + i * 0.196, 0.965, 0, 0.096, 0.955, 0.03); m.ink(IRON); for (const y of [0.35, 1.55]) m.box(0.42, y, -0.035, 0.42, 0.035, 0.008).box(0.42, y, 0.035, 0.42, 0.035, 0.008); m.ink(BRASS, SURF.plain); for (const s of [-1, 1]) m.box(0.88, 0.98, s * 0.06, 0.035, 0.035, 0.03); return m;
}
