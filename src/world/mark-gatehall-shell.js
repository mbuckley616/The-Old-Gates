/* global THREE */
/* The hall of the gate of stone (Session 4033): what does not move. Its walls, tier over tier of arches closed by leaning blocks as the gate's own face is; the roof with the shaft that the mountain's
   foot goes up into; the walks, the bridge that passes before him, the way in and the stair in the wall. Its numbers: mark-gatehall-plan.js. What it is cut from: mark-loch-stone.js */
import { Hew, Runes, KINDS, flames, hewn } from './mark-loch-stone.js';
import { HALL, LOAD, UP, MID, WALKS, LOW, NORTH, STAIR, STAIR2, FLIGHTS, stairY, WAY, FIRES } from './mark-gatehall-plan.js';

void MID; void UP; export const HERE = (x, y, z) => [x, y, z], INK = { pier: 0x6f747f, band: 0x858a95, back: 0x474c57, floor: 0x5d626c, dark: 0x2a2d35, walk: 0x7b808b };
const { x: X, z0: Z0, z1: Z1, top: TOP } = HALL, min = Math.min, max = Math.max, abs = Math.abs;
/* the four walls: `n` bays of `w`, and the place of a point `u` along, `y` up and `d` into the wall */
const SIDES = [
  { id: 'e', n: 10, w: 23, at: (u, y, d) => [X + d, y, Z0 + u] }, { id: 'w', n: 10, w: 23, at: (u, y, d) => [-X - d, y, Z0 + u] },
  { id: 's', n: 9, w: 20, at: (u, y, d) => [-X + u, y, Z1 + d] }, { id: 'n', n: 9, w: 20, at: (u, y, d) => [-X + u, y, Z0 - d] },
];
const TIERS = [0, MID, UP, 104, 138, TOP], stones = () => { const S = new Hew(4033); S.in(HERE); return S; };
/* where a wall is open: the way in, and the two ends of the stair */
const doorway = (s, i, t) => (s.id === 's' && i === 4 && t === 2 ? { half: WAY.half, high: WAY.high } : (s.id === 'e' && ((i === 6 && t === 1) || (i === 9 && t === 2))) || (s.id === 'w' && i === 8 && t === 1) ? { half: 1.9, high: 4.4 } : s.id === 'w' && i === 6 && t === 0 ? { half: 1.9, high: 4.4, up: LOW } : null);

function* walls(g, zone) {
  for (const s of SIDES) {
    const S = stones(), L = s.n * s.w; S.in(s.at);
    const box = (u0, u1, y0, y1, d0, d1) => { const A = s.at(u0, 0, d0), B = s.at(u1, 0, d1); zone.box((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, abs(A[0] - B[0]) / 2, abs(A[2] - B[2]) / 2, 0, y0, y1); };
    for (let t = 0; t < 5; t++) {
      const a = TIERS[t], b = TIERS[t + 1], h = b - a, rows = Math.round(h / 9), step = 2.9, n = 4;
      /* the piers: a few stones each, and each a little out of line with the next */
      for (let i = 0; i <= s.n; i++) for (let r = 0; r < rows; r++) { const q = (S.rnd() - 0.5) * 0.3; S.ink(r % 2 ? INK.pier : INK.band, KINDS.cut); S.block(max(0, i * s.w - 2.7 + q), min(L, i * s.w + 2.7 + q), a + r * h / rows, a + (r + 1) * h / rows, S.rnd() * 0.28, 6.4, 0.32, { back: true }); }
      yield;
      for (let i = 0; i < s.n; i++) {
        const u0 = i * s.w + 2.7, u1 = (i + 1) * s.w - 2.7, m = (u0 + u1) / 2, D = doorway(s, i, t), y1 = b - 2;
        /* the opening, closed by blocks that lean out over the ones below: four a side, and one across */
        S.ink(INK.pier, KINDS.cut); for (let k = 0; k < n; k++) { const out = (k + 1) * (u1 - u0) / 2 / (n + 0.6), y = y1 - (n - k) * step; S.block(u0 - 0.2, u0 + out, y, y + step, 1 + S.rnd() * 0.2, 6.2, 0.26, { back: true }); S.block(u1 - out, u1 + 0.2, y, y + step, 1 + S.rnd() * 0.2, 6.2, 0.26, { back: true }); box(u0, u0 + out, y, y + step, 1.1, 6); box(u1 - out, u1, y, y + step, 1.1, 6); }
        S.ink(INK.band, KINDS.cut); S.block(i * s.w, (i + 1) * s.w, y1, b, -0.5, 6.4, 0.3, { back: true }); box(i * s.w, (i + 1) * s.w, y1, b, -0.4, 6.2);
        /* the rock behind it */
        S.ink(INK.back, KINDS.rock); if (!D) for (let r = 0; r < rows; r++) for (const [p, q] of [[u0 - 0.5, m + (r % 2 ? 1.6 : -1.6)], [m + (r % 2 ? 1.6 : -1.6), u1 + 0.5]]) S.block(p, q, a + r * h / rows, a + (r + 1) * h / rows, 5.5 + S.rnd() * 0.5, 8, 0.4, { back: true });
        else { S.block(u0 - 0.5, m - D.half, a, y1, 5.5, 8.2, 0.3); S.block(m + D.half, u1 + 0.5, a, y1, 5.5, 8.2, 0.3); const f = a + (D.up || 0); if (D.up) S.block(m - D.half, m + D.half, a, f, 5.5, 8.2, 0.3); S.block(m - D.half, m + D.half, f + D.high, y1, 5.5, 8.2, 0.3); S.ink(INK.band, KINDS.cut); for (const e of [-1, 1]) S.block(m + e * D.half - (e > 0 ? 0 : 1), m + e * D.half + (e > 0 ? 1 : 0), f, f + D.high + 0.8, 5.1, 6, 0.15); S.block(m - D.half - 1.6, m + D.half + 1.6, f + D.high, f + D.high + 1.5, 4.9, 6, 0.18); }
      } yield;
    }
    g.add(S.mesh('mark:gatehall:wall:' + s.id, hewn(true))); yield;
    /* solid: each pier, and the rock behind, with its doors left out of it */
    for (let i = 0; i <= s.n; i++) box(max(0, i * s.w - 2.7), min(L, i * s.w + 2.7), -2, TOP, 0.1, 8);
    for (let i = 0; i < s.n; i++) { let y = -2; const u0 = i * s.w, u1 = u0 + s.w, m = (u0 + u1) / 2; for (let t = 0; t < 5; t++) { const D = doorway(s, i, t); if (!D) continue; const f = TIERS[t] + (D.up || 0); box(u0, u1, y, f - 0.05, 5.6, 8.2); box(u0, m - D.half, f - 0.05, f + D.high, 5.6, 8.2); box(m + D.half, u1, f - 0.05, f + D.high, 5.6, 8.2); y = f + D.high; } box(u0, u1, y, TOP, 5.6, 8.2); }
    yield;
  }
}
/* the writing, in the bands that run round the hall, over the walks and up the piers beside the way in */
function writing(g) {
  const R = new Runes(); for (const s of SIDES) for (const [t, k] of [[1, 0.5], [2, 0.9], [3, 0.75], [4, 0.6]]) for (let i = 0; i < s.n; i++) if (((i * 7 + t * 5 + s.n) % 5) > 0) R.strip((u, w) => s.at(u, TIERS[t] - 1 + w * 0.62, -0.56), i * s.w + 0.8, (i + 1) * s.w - 0.8, 0.62, 1.2, k, { level: true });
  for (const s of SIDES) for (let i = 1; i < s.n; i++) if ((i + s.n) % 3 === 0) for (const w of [-1, 1]) R.strip((y, v) => s.at(i * s.w + w * 0.95 - v * 0.55, y, -0.06), UP + 3, 134, 0.55, 1.1, 0.7);
  g.add(R.mesh('mark:gatehall:runes'));
}
function* floorAndRoof(g, zone) {
  const S = stones(); S.ink(INK.floor, KINDS.pave); for (let i = 0; i < 16; i++) { for (let k = 0; k < 20; k++) { const w = 2 * (X + 7) / 16, l = (Z1 - Z0 + 14) / 20; S.block(-X - 7 + i * w + 0.03, -X - 7 + (i + 1) * w - 0.03, -1.2, 0, Z0 - 7 + k * l + 0.03, Z0 - 7 + (k + 1) * l - 0.03, 0.12, { foot: true }); } if (i % 4 === 3) yield; }
  /* the roof: great beams across, laid one on another inward to the shaft, and the dark over them */
  const H = LOAD.half + 3; S.ink(INK.dark, KINDS.rock); for (const [x0, x1, z0, z1] of [[-X - 6, -H, Z0 - 6, Z1 + 6], [H, X + 6, Z0 - 6, Z1 + 6], [-H, H, Z0 - 6, -H], [-H, H, H, Z1 + 6]]) S.block(x0, x1, TOP, TOP + 5, z0, z1, 0.3);
  S.ink(INK.pier, KINDS.cut); for (let k = 0; k < 2; k++) { const e = H + 5 - k * 3, y = TOP - 5 + k * 2.5; for (const q of [-1, 1]) { S.block(-X, X, y, y + 2.5, q * e - 3.5, q * e + 3.5, 0.3); S.block(q * e - 3.5, q * e + 3.5, y, y + 2.5, Z0, Z1, 0.3); } } yield;
  S.ink(INK.dark, KINDS.rock); for (let y = TOP; y < TOP + 60; y += 12) for (const q of [-1, 1]) { S.block(-H - 3, H + 3, y, y + 12, q * (H + 2) - 2, q * (H + 2) + 2, 0.3); S.block(q * (H + 2) - 2, q * (H + 2) + 2, y, y + 12, -H - 3, H + 3, 0.3); }
  const m = S.mesh('mark:gatehall:floor', hewn(true)); m.castShadow = false; g.add(m); yield;
}
/* what a walk is made of: slabs, the brackets under them in every pier's line, and a kerb along each side that drops, with stones gone out of it */
function* walks(g, zone) {
  const S = stones();
  for (const w of WALKS) {
    const nx = max(1, Math.round((w.x1 - w.x0) / 5.6)), nz = max(1, Math.round((w.z1 - w.z0) / 5.6)), dx = (w.x1 - w.x0) / nx, dz = (w.z1 - w.z0) / nz; S.ink(INK.walk, KINDS.pave);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) S.block(w.x0 + i * dx, w.x0 + (i + 1) * dx, w.y - 1.1, w.y, w.z0 + k * dz, w.z0 + (k + 1) * dz, 0.07);
    zone.floor((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, (w.x1 - w.x0) / 2, (w.z1 - w.z0) / 2, 0, w.y, true); zone.box((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, (w.x1 - w.x0) / 2 - 0.1, (w.z1 - w.z0) / 2 - 0.1, 0, w.y - 1.1, w.y - 0.06);
    const kerb = (side) => { const lies = side === 'n' || side === 's', a = lies ? w.x0 : w.z0, b = lies ? w.x1 : w.z1, at = side === 'n' ? w.z0 + 0.45 : side === 's' ? w.z1 - 0.45 : side === 'w' ? w.x0 + 0.45 : w.x1 - 0.45, G = w.gaps[side] || [], n = Math.round((b - a) / 2.3), l = (b - a) / n; S.ink(INK.band, KINDS.cut);
      for (let i = 0; i < n; i++) { const p = a + i * l, q = p + l, mid = (p + q) / 2, r = S.rnd(); if (G.some(([u, v]) => mid > u && mid < v)) continue; const fallen = w.broken === side || r < 0.13, h = fallen ? 0.18 + r : 1.02 + r * 0.12; if (fallen && r < 0.07) continue; if (lies) S.block(p + 0.04, q - 0.04, w.y, w.y + h, at - 0.38, at + 0.38, 0.09); else S.block(at - 0.38, at + 0.38, w.y, w.y + h, p + 0.04, q - 0.04, 0.09);
        zone.box(lies ? mid : at, lies ? at : mid, lies ? l / 2 : 0.38, lies ? 0.38 : l / 2, 0, w.y - 0.5, w.y + h); } };
    for (const c of w.edge) kerb(c); yield;
  }
  /* brackets, three stones each, one out over another */
  S.ink(INK.pier, KINDS.cut); const br = (f, y) => { S.in(f); for (let k = 0; k < 3; k++) { const w = 2.2 - k * 0.25, y1 = y - 1.1 - k * 1.7, A = f(-w, 0, -9.6 + k * 3), B = f(w, 0, 0.4); S.block(-w, w, y1 - 1.7, y1, -9.6 + k * 3, 0.6, 0.2); zone.box((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, abs(A[0] - B[0]) / 2, abs(A[2] - B[2]) / 2, 0, y1 - 1.7, y1 - 0.05); } S.in(HERE); };
  for (const [z, y] of [[61, UP], [84, UP], [107, UP], [61, MID], [84, MID]]) br((a, b, c) => [X + c, b, z + a], y); for (const z of [61, 84]) br((a, b, c) => [-X - c, b, z + a], MID); for (const z of [61]) br((a, b, c) => [-X - c, b, z + a], LOW); for (const x of [30, 50, 70]) br((a, b, c) => [x + a, b, Z0 - c], NORTH); br((a, b, c) => [-20 + a, b, Z0 + 4 - c], 24); for (const x of [-50, -30, 30, 50, 70]) br((a, b, c) => [x + a, b, Z1 + c], UP); for (const x of [-10, 10]) { br((a, b, c) => [x + a, b, Z1 + c], UP); S.block(x - 2, x + 2, UP - 4.5, UP - 1.1, 123.5, 131, 0.2); S.block(x - 1.7, x + 1.7, UP - 9, UP - 4.5, 126, 131, 0.2); } yield;
  /* the bridge: four legs that stand in what he has broken, and stepped arches between them */
  const LEG = [-60, -20, 20, 60]; for (const x of LEG) { for (let r = 0; r < 4; r++) { S.ink(r % 2 ? INK.pier : INK.band, KINDS.cut); S.block(x - 3, x + 3, r * 7.1 - 1, (r + 1) * 7.1 - 1, 94.6, 100.4, 0.3); } zone.box(x, 97.5, 3, 2.9, 0, -2, 27.4); } S.ink(INK.pier, KINDS.cut);
  for (const [a, b] of [[-80, -60], [-60, -20], [-20, 20], [20, 60], [60, 80]]) for (let k = 0; k < 4; k++) { const e = min((b - a) / 2, 3 + (k + 1) * (k + 1) * 1.05), y = 27.4 + k * 1.9; if (a > -80) { S.block(a - 0.1, a + e, y, y + 1.9, 94.8, 100.2, 0.2); zone.box(a + e / 2, 97.5, e / 2, 2.7, 0, y, y + 1.9); } if (b < 80) { S.block(b - e, b + 0.1, y, y + 1.9, 94.8, 100.2, 0.2); zone.box(b - e / 2, 97.5, e / 2, 2.7, 0, y, y + 1.9); } }
  for (const x of [58.5, 63.5]) { for (let r = 0; r < 4; r++) { S.ink(r % 2 ? INK.pier : INK.band, KINDS.cut); S.block(x - 1.9, x + 1.9, r * 4.6 - 0.5, (r + 1) * 4.6 - 0.1, -89.4, -85, 0.2); } zone.box(x, -87.2, 1.9, 2.2, 0, -1, LOW - 1); }
  g.add(S.mesh('mark:gatehall:walks', hewn(true))); yield;
}
/* the way in from the doors; and the stair in the east wall */
function* ways(g, zone) {
  const S = stones(), { z1, half: h, high, up, steps } = WAY, F = UP + up; S.ink(INK.back, KINDS.rock); for (const e of [-1, 1]) { for (let z = 138; z < z1; z += 3.5) S.block(e > 0 ? h : -h - 2, e > 0 ? h + 2 : -h, UP - 1, UP + high, z, z + 3.5, 0.25); zone.box(e * (h + 1), (138 + z1) / 2, 1, (z1 - 138) / 2 + 1, 0, UP - 2, UP + high + 2); }
  S.block(-h - 2, h + 2, UP + high, UP + high + 2, 137, z1 + 2, 0.2); S.ink(INK.walk, KINDS.pave); for (let z = WAY.z0; z < z1 - 0.1; z += 2.75) S.block(-h, h, UP - 0.4, F, z, z + 2.75, 0.06); zone.floor(0, (WAY.z0 + z1) / 2, h, (z1 - WAY.z0) / 2, 0, F, true); zone.box(0, (WAY.z0 + z1) / 2, h, (z1 - WAY.z0) / 2, 0, UP - 1, F - 0.06);
  { const n = steps, l = (WAY.z0 - WAY.z) / n; for (let i = 0; i < n; i++) S.block(-h, h, UP - 0.2, UP + (i + 1) * up / (n + 1), WAY.z + i * l, WAY.z + (i + 1) * l + 0.05, 0.04); for (let i = 1; i < n; i++) zone.box(0, WAY.z + (i + 0.5) * l, h, l / 2, 0, UP - 1, UP + i * up / n - 0.06); /* (solid from the side as they are drawn: one walked in under them) */ zone.floor(0, (WAY.z + WAY.z0) / 2, h, (WAY.z0 - WAY.z) / 2, 0, (x, z) => UP + up * Math.min(1, Math.max(0, (z + (WAY.z0 - WAY.z) / 2) / (WAY.z0 - WAY.z)))); }
  S.ink(INK.dark, KINDS.door); for (const e of [-1, 1]) S.block(e > 0 ? 0.12 : -h - 1.5, e > 0 ? h + 1.5 : -0.12, F - 1, UP + high + 0.5, z1 - 0.05, z1 + 1.6, 0.2) /* (behind the wall's end, not edge to edge with it: the light came in at the corner and lay across the floor in a line) */; zone.box(0, z1 + 0.8, h + 1, 0.8, 0, UP - 2, UP + high + 2); yield;
  for (const T of [STAIR, STAIR2]) {
  S.in((x, y, z) => [T.e * x, y, z]); const xm = (T.x0 + T.x1) / 2, Q = T.e * xm, hx = (T.x1 - T.x0) / 2, n = Math.round((T.y1 - T.y0) / 0.3), run = (T.z1 - T.z0) / n; S.ink(INK.walk, KINDS.pave);
  for (let i = 0; i < n; i++) { const y = T.y0 + (i + 1) * 0.3 * (T.y1 - T.y0) / (n * 0.3); S.block(T.x0, T.x1, y - 0.8, y, T.z0 + i * run, T.z0 + (i + 1) * run + 0.06, 0.03, { foot: true }); if (i % 40 === 39) yield; }
  S.block(T.x0, T.x1, T.y0 - 1, T.y0, T.lo - 1.5, T.z0, 0.06); S.block(T.x0, T.x1, T.y1 - 1, T.y1, T.z1, T.hi + 1.5, 0.06); for (const [z, y] of [[T.a, T.y0], [T.b, T.y1]]) S.block(95.5, T.x0, y - 1, y, z - 1.9, z + 1.9, 0.05);
  const slope = (z) => stairY(T, z); zone.floor(Q, (T.z0 + T.z1) / 2, hx, (T.z1 - T.z0) / 2, 0, (x, z) => slope((T.z0 + T.z1) / 2 + z) - 0.02); for (const [a, b, y] of [[T.lo - 1.5, T.z0, T.y0], [T.z1, T.hi + 1.5, T.y1]]) zone.floor(Q, (a + b) / 2, hx, (b - a) / 2, 0, y, true); for (const [z, y] of [[T.a, T.y0], [T.b, T.y1]]) zone.floor(T.e * 97, z, 1.6, 1.9, 0, y, true);
  /* its walls and its roof, a piece at a time as it climbs */
  S.ink(INK.back, KINDS.rock); for (let z = T.lo - 1.5; z < T.hi + 1.5; z += 3.75) { const y = slope(z), y2 = slope(z + 3.75), out = z > T.z1 - 1 || z < T.z0; S.block(T.x1, T.x1 + 1.4, y - 1.4, y2 + 5.4, z, z + 3.75, 0.12); if (!out) S.block(T.x0 - 0.5, T.x0, y - 1.4, y2 + 5.4, z, z + 3.75, 0.1); S.block(T.x0 - 0.6, T.x1 + 1.4, max(y, y2) + 3.9, max(y, y2) + 5.4, z, z + 3.75, 0.12); zone.box(Q, z + 1.875, hx + 1, 1.875, 0, max(y, y2) + 3.9, max(y, y2) + 6); }
  for (const [a, b, c, d] of [[T.lo - 1.5, T.a - 1.9, T.y0, 4.4], [T.a + 1.9, T.z0, T.y0, 4.4], [T.z1, T.b - 1.9, T.y1, 4.4], [T.b + 1.9, T.hi + 1.5, T.y1, 4.4]]) S.block(T.x0 - 0.5, T.x0, c, c + d, a, b, 0.1);
  zone.box(T.e * (T.x1 + 0.6), (T.lo + T.hi) / 2, 0.6, (T.hi - T.lo) / 2 + 2, 0, 0, 90); for (const z of [T.lo - 2, T.hi + 2]) { S.block(T.x0 - 0.5, T.x1 + 1.4, (z < T.z0 ? T.y0 : T.y1) - 1, (z < T.z0 ? T.y0 : T.y1) + 5, z - 0.5, z + 0.5, 0.12); zone.box(Q, z, hx + 1, 0.5, 0, (z < T.z0 ? T.y0 : T.y1) - 1, (z < T.z0 ? T.y0 : T.y1) + 5); }
  yield; } S.in(HERE);
  /* (No stair's slope is laid as an upper storey, `high`: that kind holds only feet within a tenth of a metre under it, and at thirty frames a second whoever ran up one went through it. tests: a run at 60, 30 and 20) */
  /* the open stairs, each a flight of solid stone, and the landing half way up the north one */
  for (const F of FLIGHTS) { const n = Math.round((F.y1 - F.y0) / 0.3), l = (F.b - F.a) / n, X_ = F.along === 'x', B = (a, b, y0, y1, u0, u1, ...k) => (X_ ? S.block(min(a, b), max(a, b), y0, y1, u0, u1, ...k) : S.block(u0, u1, y0, y1, min(a, b), max(a, b), ...k)), [u0, u1] = F.u, um = (u0 + u1) / 2, uh = (u1 - u0) / 2, m = (F.a + F.b) / 2, half = abs(F.b - F.a) / 2, y = (a) => F.y0 + (F.y1 - F.y0) * (a - F.a) / (F.b - F.a);
    S.ink(INK.walk, KINDS.pave); for (let i = 0; i < n; i++) { B(F.a + i * l, F.a + (i + 1) * l + Math.sign(l) * 0.05, max(0, F.y0 + (i + 1) * 0.3 * (F.y1 - F.y0) / (n * 0.3) - 1), F.y0 + (i + 1) * (F.y1 - F.y0) / n, u0, u1, 0.04); } if (X_) zone.floor(m, um, half, uh, 0, (x) => y(m + x) - 0.02); else zone.floor(um, m, uh, half, 0, (x, z) => y(m + z) - 0.02);
    /* what it stands on: courses of the wall's own stone, stepped, down to the floor or to the last arch under it */
    const c = Math.ceil(half * 2 / 4.6), w = (F.b - F.a) / c; for (let i = 0; i < c; i++) { const a = F.a + i * w, b = a + w, t = y(a) - 0.5, low = F.y0 ? max(0, t - 7) : 0; S.ink(i % 2 ? INK.pier : INK.band, KINDS.cut); const k = max(1, Math.round((t - low) / 5)); if (t - low > 0.4) { for (let r = 0; r < k; r++) B(a, b, low + r * (t - low) / k, low + (r + 1) * (t - low) / k, u0 + 0.15, u1 - 0.15, 0.14); } }
    /* solid under its treads, a metre of it at a time, to within a hand of them: with less, one walked in under the lowest steps from the side */
    const q = Math.ceil(half * 2), d = (F.b - F.a) / q; for (let i = 0; i < q; i++) { const t = y(F.a + i * d) - 0.06, low = F.y0 ? max(0, t - 7) : -0.1, c = F.a + (i + 0.5) * d; if (t < 0.1) continue; if (X_) zone.box(c, um, abs(d) / 2, uh - 0.15, 0, low, t); else zone.box(um, c, uh - 0.15, abs(d) / 2, 0, low, t); } yield; }
  S.ink(INK.walk, KINDS.pave); for (let i = 0; i < 2; i++) S.block(-25 + i * 5, -20 + i * 5, 22.9, 24, -106, -94.6, 0.07); zone.floor(-20, -100.3, 5, 5.7, 0, 24, true); zone.box(-20, -100.3, 4.9, 5.6, 0, 22.9, 23.94);
  g.add(S.mesh('mark:gatehall:ways', hewn(true))); yield;
}
/* the fires, and what they stand in */
function fires(g, zone) {
  const S = stones(), out = []; for (const [x, z, y, r] of FIRES) { S.ink(INK.dark, KINDS.cut); const w = r * 0.9; S.block(x - w * 0.7, x + w * 0.7, y, y + r * 0.8, z - w * 0.7, z + w * 0.7, 0.1); S.hexa([[x - w * 0.6, y + r * 0.8, z - w * 0.6], [x + w * 0.6, y + r * 0.8, z - w * 0.6], [x + w * 0.6, y + r * 0.8, z + w * 0.6], [x - w * 0.6, y + r * 0.8, z + w * 0.6], [x - w * 1.25, y + r * 1.4, z - w * 1.25], [x + w * 1.25, y + r * 1.4, z - w * 1.25], [x + w * 1.25, y + r * 1.4, z + w * 1.25], [x - w * 1.25, y + r * 1.4, z + w * 1.25]]); zone.box(x, z, w * 1.1, w * 1.1, 0, y - 0.1, y + r * 1.4); out.push({ x, y: y + r * 1.45, z, r }); }
  g.add(S.mesh('mark:gatehall:braziers', hewn(true))); const f = flames(out); f.name = 'mark:gatehall:flames'; g.add(f);
  /* what warms him from below, as the page has it: four great fires' worth, each just off the brazier it is of */
  for (const [x, z] of [[72, 94], [-72, 94], [74, -74], [-74, -74]]) { const l = new THREE.PointLight(0xffa24a, 2300, 130, 1.65); l.position.set(x, 9, z); g.add(l); }
  return out;
}
/* what has come down in a thousand years: at the feet of the walls, outside what his hands reach. Each heap's place, how much of it, and how big its biggest */
const FALLEN = [[74, 118, 9, 3.4], [-60, 121, 8, 2.8], [-87, 34, 5, 2.4], [36, 124, 6, 2.4], [-24, 125, 5, 1.8], [84, 60, 5, 2], [72, -88, 9, 3.6], [-86, -90, 7, 3], [-15, -92, 6, 2] /* (clear of the seal, which is at 0; Session 4036) */, [84, -48, 5, 2.2], [-85, -52, 6, 2.5]];
function* fallen(g, zone) {
  const S = stones(); for (const [x, z, n, r] of FALLEN) { for (let i = 0; i < n; i++) { const a = S.rnd() * 6.28, far = Math.sqrt(S.rnd()) * r * 2.6 * (i ? 1 : 0), q = r * (i ? 0.2 + 0.5 * S.rnd() : 1), px = min(X - 2, max(-X + 2, x + Math.cos(a) * far)), pz = min(Z1 - 2, max(Z0 + 2, z + Math.sin(a) * far * 0.7)); if (Math.hypot(px, pz) < 88 + q) continue; const from = S.p.length; S.ink([INK.pier, INK.back, INK.band][i % 3], KINDS.rock); S.lump(px, q * 0.42, pz, q * 1.15, q * 0.75, q * (0.7 + 0.4 * S.rnd()), 0.24, 9); if (q > 0.5) S.hug(zone, from, max(0.5, q * 0.4), 1); }
    /* and one stone of a pier that is still a stone, on its side */
    const c = Math.cos(z), s = Math.sin(z), lie = 0.16, px = min(X - 5, max(-X + 5, x - 3)), pz = min(Z1 - 5, max(Z0 + 5, z + 3)); if (Math.hypot(px, pz) > 92) { S.in((a, b, d) => [px + c * a + s * d, b + a * lie + 0.2, pz - s * a + c * d]); S.ink(INK.pier, KINDS.cut); S.block(-3.4, 3.4, 0, 2.6, -1.3, 1.3, 0.3); S.in(HERE); zone.box(px, pz, 3.3, 1.25, -z, -1, 2.4); } yield; }
  /* the four corners, where two walls meet: a pillar of their own */
  for (const x of [-1, 1]) for (const z of [Z0, Z1]) { const e = z === Z0 ? -1 : 1; S.in(HERE); for (let k = 0; k < 19; k++) { S.ink(k % 2 ? INK.pier : INK.band, KINDS.cut); S.block(x > 0 ? X - 1.6 : -X - 3, x > 0 ? X + 3 : -X + 1.6, k * 10 - 0.5, k * 10 + 9.5, e > 0 ? z - 1.6 : z - 3, e > 0 ? z + 3 : z + 1.6, 0.35); S.block(x > 0 ? X + 0.4 : -X - 8, x > 0 ? X + 8 : -X - 0.4, k * 10 - 5.5, k * 10 + 4.5, e > 0 ? z + 0.4 : z - 8, e > 0 ? z + 8 : z - 0.4, 0.35); } zone.box(x * (X + 0.7), z + e * 0.7, 2.25, 2.25, 0, -1, TOP); zone.box(x * (X + 4.2), z + e * 4.2, 3.8, 3.8, 0, -1, TOP + 4); /* (and the square behind it, where neither wall reached: one walked out of the hall there; Session 4091) */ } yield;
  g.add(S.mesh('mark:gatehall:fallen', hewn(true))); yield;
}
export function* shell(g, zone) { yield* walls(g, zone); writing(g); yield; yield* floorAndRoof(g, zone); yield* walks(g, zone); yield* ways(g, zone); yield* fallen(g, zone); return fires(g, zone); }
