/* The Gilded Coast, piece 8: the six stairs up the bluff (Session 3725), quay to top, 33 m. Each is built in a frame of its own: x along
   the bluff's wall, z out from its face toward the river, y up; the quay at Q, the walk at the top at T. No two are alike:
     north  the broken stair (x 146)    old and broad, a flight of it gone: a leap of four metres, eight metres up
            the stair in the rock (192) a door in the wall's foot, and round a square well cut in the bluff, open to the sky
            the fishermen's (250)       narrow, steep and uneven, with a net loft half way
            the Court's (345)           the grand one: two arms, parting and meeting twice, round a fountain
     south  the long stair (271)        one straight line up the face over arches, a tree on each landing
            the stair tower (338)       a square tower of open arches, red-roofed, with a bridge from its head */
import { SURF as S } from './kit.js';
import { C, G4 } from './coast-palace-draw.js';

export const Q = 3.1, T = 36;
const { min, max, abs, round, ceil, PI, sin } = Math, UP = [0, 1, 0];
const ROCK = 0x9d8c70, OLD = 0xcdbb94;

/* a flight along x or z: from `a` at height ya to `b` at height yb, `w0` to `w1` across. `base`: it is a mass of stone down to there;
   none, a slab with an arched underside. `rail`: which sides have one (-1 the lower side across, 1 the higher) */
export function flight(B, axis, a, b, ya, yb, w0, w1, { base = null, rail = [], hex = C.pave, side = C.stone, surf, low = false } = {}) {
  const P = axis === 'x' ? (u, y, v) => [u, y, v] : (u, y, v) => [v, y, u], along = axis === 'x' ? [1, 0, 0] : [0, 0, 1], over = axis === 'x' ? [0, 0, 1] : [1, 0, 0], n = max(2, round(abs(yb - ya) / (B.fine ? 0.19 : 1.3))), dir = Math.sign(b - a), rise = Math.sign(yb - ya), up = rise * dir;
  const lo = min(a, b), hi = max(a, b), Y = (u) => ya + ((yb - ya) * (u - a)) / (b - a), under = base === null ? (u) => Y(u) - 1.0 : () => base;
  for (const i of G4(n)) { const u0 = a + ((b - a) * i) / n, u1 = a + ((b - a) * (i + 1)) / n, y0 = ya + ((yb - ya) * i) / n, y1 = ya + ((yb - ya) * (i + 1)) / n, y = (y0 + y1) / 2 + abs(y1 - y0) / 2, foot = rise > 0 ? u0 : u1; B.ink(i % 2 ? hex : C.pale, S.plain, 0.03); B.qn(P(u0, y, w0), P(u1, y, w0), P(u1, y, w1), P(u0, y, w1), UP); B.qn(P(foot, y, w0), P(foot, y, w1), P(foot, y - abs(y1 - y0), w1), P(foot, y - abs(y1 - y0), w0), along.map((q) => -q * up), 0.86); }
  for (const s of [0, 1]) { const v = s ? w1 : w0, k = B.k; B.ink(side, surf === undefined ? S.slab : surf, 0.03); const m = base === null ? 1 : 4; for (const j of G4(m)) { const u0 = lo + ((hi - lo) * j) / m - 0.03, u1 = lo + ((hi - lo) * (j + 1)) / m + 0.03; B.qn(P(u0, under(u0), v), P(u1, under(u1), v), P(u1, Y(u1) + 0.1, v), P(u0, Y(u0) + 0.1, v), over.map((q) => q * (s ? 1 : -1)), k * 0.94); } }
  if (base === null) { B.ink(side, S.plain, 0.03); B.qn(P(lo, Y(lo) - 1, w0), P(hi, Y(hi) - 1, w0), P(hi, Y(hi) - 1, w1), P(lo, Y(lo) - 1, w1), [0, -1, 0], 0.7); }
  /* its solid: a slope through the middle of the treads, and what is under it in steps */
  const F = (u0, u1, v0, v1, y) => (axis === 'x' ? B.floor(u0, u1, v0, v1, y) : B.floor(v0, v1, u0, u1, typeof y === 'function' ? (x, z) => y(z) : y)), H = (u0, u1, y0, y1, v0, v1) => (axis === 'x' ? B.hard(u0, u1, y0, y1, v0, v1) : B.hard(v0, v1, y0, y1, u0, u1));
  F(lo, hi, w0, w1, (u) => Y(u) + 0.06); const m = ceil((hi - lo) / 1.1); for (const j of G4(m)) { const u0 = lo + ((hi - lo) * j) / m, u1 = lo + ((hi - lo) * (j + 1)) / m, y = min(Y(u0), Y(u1)); H(u0, u1, base === null ? y - 0.9 : base, y - 0.25, w0, w1); }
  for (const s of rail) { const v = s < 0 ? w0 + 0.16 : w1 - 0.16; if (low) wallet(B, P(a, ya, v), P(b, yb, v), side); else B.rail(P(a, ya, v), P(b, yb, v), 1.02, { bay: 3.6 }); }
}
const wallet = (B, p, q, hex) => { const d = B.fine, h = 0.75; B.rail(p, q, h, { solid: true, t: 0.22, bay: 40 }); };
/* a landing. `base` as a flight's; `rails`: 'w', 'e', 'n', 's' */
export function pad(B, x0, x1, z0, z1, y, { base = null, rails = '', hex = C.pave, side = C.stone, surf, low = false } = {}) {
  const b = base === null ? y - 0.8 : base; B.ink(hex, S.slab, 0.03).bx(x0, x1, y - 0.02, y + 0.04, z0, z1, 'wensb'); B.ink(side, surf === undefined ? S.slab : surf, 0.03).bx(x0, x1, b, y, z0, z1, base === null ? 't' : 'tb'); B.floor(x0, x1, z0, z1, y + 0.04); B.hard(x0, x1, b, y - 0.05, z0, z1);
  const o = low ? { solid: true, t: 0.22, bay: 40 } : { bay: 3.6 }, h = low ? 0.75 : 1.05; for (const r of rails) { const e = 0.16; if (r === 'w' || r === 'e') { const x = r === 'w' ? x0 + e : x1 - e; B.rail([x, y, z0], [x, y, z1], h, o); } else { const z = r === 'n' ? z0 + e : z1 - e; B.rail([x0, y, z], [x1, y, z], h, o); } }
}
/* a tree in a stone tub */
export function tree(B, x, y, z, k = 1) { B.dress(C.pale).bx(x - 0.8, x + 0.8, y, y + 0.6, z - 0.8, z + 0.8, 'b', true); B.ink(C.wood, S.wood); B.M.drum(x, y + 0.5, z, 0.16 * k, 0.11 * k, 2.1 * k, 6, false); B.post(x, z, 0.2, y, y + 2.4 * k); for (const i of G4(B.fine ? 7 : 3)) { const a = i * 2.4 + x, r = i ? 0.95 * k : 0, q = (i ? 0.8 + ((i * 7) % 4) * 0.13 : 1.25) * k, v = y + (2.5 + (i ? ((i * 5) % 7) * 0.22 : 0.5)) * k; B.ink([0x55702f, 0x4a662c, 0x647f38][i % 3], 0, 0.2); B.M.drum(x + Math.cos(a) * r, v, z + sin(a) * r, q * 0.5, q, q * 0.55, 7, false, 0.72, true).drum(x + Math.cos(a) * r, v + q * 0.55, z + sin(a) * r, q, q * 0.45, q * 0.6, 7, true); } }
/* what grows down a wall from a joint in it: leaves, each a small sheet a little off the stone. `z` its face, `w` wide, `h` long */
export function ivy(B, x, y, z, w, h, seed = 1) { if (!B.fine) return; const n = round(8 + w * h * 4.4); for (const i of G4(n)) { const r = (k) => { const q = sin((i + 1) * 12.9 * k + seed * 7.7) * 43758.5; return q - Math.floor(q); }, t = Math.pow(r(1), 1.4), u = x + (r(2) - 0.5) * w * (1.1 - t * 0.75), v = y - t * h, a = 0.2 + r(3) * 0.2, w0 = (r(5) - 0.5) * 2.2, c = Math.cos(w0) * a, d = sin(w0) * a, zz = z + 0.05 + r(4) * 0.12; B.ink([0x4f6a2f, 0x5f7a36, 0x405a28][i % 3], 0, 0.25); B.qn([u + d, v - c, zz + 0.07], [u + c * 0.72 - d * 0.25, v + d * 0.72 + c * 0.25, zz], [u - d * 0.7, v + c * 0.7, zz + 0.02], [u - c * 0.72 - d * 0.25, v - d * 0.72 + c * 0.25, zz], [0, 0.25, 1]); } }
const bench = (B, x, y, z, w = 1.1) => { B.wall(C.dress).bx(x - w, x + w, y + 0.34, y + 0.48, z - 0.28, z + 0.28); for (const s of [-1, 1]) B.bx(x + s * w * 0.7 - 0.14, x + s * w * 0.7 + 0.14, y, y + 0.34, z - 0.22, z + 0.22, 'tb'); B.hard(x - w, x + w, y, y + 0.46, z - 0.28, z + 0.28); B.floor(x - w, x + w, z - 0.28, z + 0.28, y + 0.48); };

/* ---- the Court's: two arms that part and meet twice ---- */
function grand(B) {
  const A = 8.3, M = 15.8, U = 23.3, V = 30.8, base = 2.8, X = 5, E = 18.5, W = 23;
  for (const [i, w] of [[0, 6.6], [1, 6.0], [2, 5.4]]) pad(B, -w, w, 23.6 - i * 0.7, 24.3 - i * 0.7, Q + 0.15 * (i + 1), { base });
  flight(B, 'z', 22.2, 12, Q + 0.45, A, -4.6, 4.6, { base, rail: [-1, 1] }); pad(B, -X, X, 6, 12, A, { base, rails: '' }); for (const s of [-1, 1]) B.rail([s * 4.84, A, 11.84], [s * 4.6, A, 11.84], 1.05, { bay: 9 });
  /* the block behind the first landing: a fountain in a great niche */
  B.k = 1; { const F = B.face('s', 5.4); B.front(F, -X, X, A, U - 0.8, [{ c: 0, w: 5.4, y0: A, y1: A + 9.4, kind: 'blind', dep: 2.2, ring: 0.5, nosill: true }], { hex: C.pale }); B.hard(-X, -2.7, base, U - 0.8, 1, 5.4); B.hard(2.7, X, base, U - 0.8, 1, 5.4); B.hard(-X, X, base, U - 0.8, 1, 3.2); B.hard(-X, X, A + 9.6, U - 0.8, 1, 5.4); B.floor(-2.7, 2.7, 3.2, 6, A + 0.04); B.wall(C.pave); B.qn([-2.7, A + 0.04, 3.2], [2.7, A + 0.04, 3.2], [2.7, A + 0.04, 6], [-2.7, A + 0.04, 6], UP);
    B.dress(); B.M.drum(0, A, 5.0, 1.9, 2.1, 0.7, 14, false).drum(0, A, 5.0, 0.4, 0.3, 1.9, 8, false).drum(0, A + 1.7, 5.0, 0.35, 1.05, 0.45, 12, true); B.ink(0x6fa9b5, S.plain, 0.02); B.M.drum(0, A + 0.5, 5.0, 1.8, 1.8, 0.08, 14, true).drum(0, A + 2.1, 5.0, 0.92, 0.92, 0.06, 12, true); B.ink(0xcfe3e8, S.plain, 0.02); if (B.fine) for (const i of G4(8)) { const a = (i / 8) * 2 * PI; B.M.drum(Math.cos(a) * 1.0, A + 0.55, 5.0 + sin(a) * 1.0, 0.05, 0.035, 1.6, 4, false); } B.post(0, 5.0, 2.0, A, A + 0.7); B.crest(F, 0, A + 11.6, 1.2); }
  for (const s of [-1, 1]) {
    const x = (a, b) => [min(s * a, s * b), max(s * a, s * b)], out = s > 0 ? 'e' : 'w';
    flight(B, 'x', s * X, s * E, A, M, 6, 11, { base, rail: [1] }); pad(B, ...x(E, W), 1, 11, M, { base, rails: out + 's' });
    flight(B, 'x', s * E, s * X, M, U, 1, 5.4, { base, rail: [1] });
    flight(B, 'x', s * X, s * E, U, V, 6.4, 11, { rail: [-1, 1] }); pad(B, ...x(E, W), 0.6, 11, V, { rails: out + 's' }); flight(B, 'x', s * E, s * 9.5, V, T, 0.6, 5.2, { rail: [1] });
    /* what holds the upper flights: arches on pillars, open, over the lower ones */
    for (const [px, pz] of [[E + 0.7, 10.3], [W - 0.7, 10.3], [W - 0.7, 1.7], [E + 0.7, 5.8]]) { B.dress(C.pale).bx(s * px - 0.7, s * px + 0.7, M, V - 0.8, pz - 0.7, pz + 0.7, 'tb'); B.hard(s * px - 0.7, s * px + 0.7, M, V - 0.8, pz - 0.7, pz + 0.7); }
    for (const z of [10.4]) { const u = 11.8, y0 = A + ((u - X) / (E - X)) * (M - A), y1 = U + ((u - X) / (E - X)) * (V - U) - 1; B.dress(C.pale).bx(s * u - 0.7, s * u + 0.7, y0, y1, z - 0.6, z + 0.6, 'tb'); B.hard(s * u - 0.7, s * u + 0.7, y0, y1, z - 0.6, z + 0.6); }
    B.dress(C.pale).bx(s * 4.2 - 0.8, s * 4.2 + 0.8, A, U - 0.8, 10.2, 11.8, 'tb'); B.hard(s * 4.2 - 0.8, s * 4.2 + 0.8, A, U - 0.8, 10.2, 11.8);
    B.lamp(s * 20.8, M + 5.2, 6, V - 0.8 - M - 5.3, 1.1); bench(B, s * 20.6, M + 0.04, 2.0); tree(B, s * 21.4, V + 0.04, 9.2, 0.8); tree(B, s * 8.4, Q, 14.5, 1.2);
  }
  /* the middle terrace, where the arms meet and part again, and the head */
  pad(B, -X, X, 1, 12, U, {}); B.rail([-X, U, 11.84], [X, U, 11.84]); bench(B, 0, U + 0.04, 9.8); pad(B, -9.5, 9.5, -1.2, 5.6, T, {}); B.rail([-9.5, T, 5.44], [9.5, T, 5.44]); { const F = B.face('s', 1.2); B.front(F, -X, X, U, T - 0.8, [{ c: 0, w: 4, y0: U + 1, y1: U + 8, kind: 'blind', dep: 0.8, ring: 0.4 }], { hex: C.pale }); B.hard(-X, X, U, T - 0.8, -0.5, 1.2); for (const s of [-1, 1]) B.banner(F, s * 3.6, U + 10.6, 1.6, 6, 0.4); }
  for (const s of [-1, 1]) { B.dress(C.pale).bx(s * 8.4 - 0.6, s * 8.4 + 0.6, U + ((8.4 - X) / 13.5) * 7.5, T - 0.8, 4.2, 5.4, 'tb'); B.lamp(s * 8.6, T + 2.9, 5.1, 0, 1.1); B.ink(C.iron).bx(s * 8.6 - 0.06, s * 8.6 + 0.06, T, T + 2.5, 5.04, 5.16); }
}
/* ---- the fishermen's: two lanes against the face, in short unequal flights ---- */
function crooked(B) {
  const base = 2.8, o = { base, hex: OLD, side: 0xcfbd98, surf: S.ruin, low: true };
  /* the front lane, going east: [x, y] where each landing begins and ends */
  const front = [[-14.4, -13, Q], [-9, -7.4, 6.6], [-2.6, 1.2, 11.4], [6, 7.4, 15.2], [11, 14, 18.2]], back = [[14, 11, 18.2], [6.6, 5, 21.8], [0.6, -3.2, 25.2], [-7.6, -9, 28.8], [-12.6, -14.4, 32], [-18.4, -20, T]];
  const lane = (L, z0, z1, rail) => L.forEach(([a, b, y], i) => { const x0 = min(a, b), x1 = max(a, b); if (i || rail) pad(B, x0, x1, z0, z1, y, { ...o, rails: i === 2 && z0 > 2 ? '' : 's' }); if (i + 1 < L.length) flight(B, 'x', b, L[i + 1][0], y, L[i + 1][2], z0, z1, { ...o, rail: [rail] }); });
  lane(front, 2.7, 4.8, 1); lane(back, 0, 2.3, 1); pad(B, 14, 16.4, 0, 4.8, 18.2, { ...o, rails: 'es' }); pad(B, 11, 14, 0, 2.8, 18.2, o); pad(B, -20, -18.4, -1.4, 0.2, T, o); B.rail([-19.84, T, 0], [-19.84, T, 2.3], 0.75, { solid: true, t: 0.22, bay: 40 });
  /* the net loft on the third landing: a lean-to hung with nets, floats and a lamp */
  pad(B, -2.6, 1.2, 4.8, 9, 11.4, { ...o, rails: 'wes' }); B.ink(C.wood, S.wood, 0.1); for (const x of [-2.3, 0.9]) for (const z of [5.2, 8.6]) { B.bx(x - 0.09, x + 0.09, 11.4, 14, z - 0.09, z + 0.09, 'b'); B.post(x, z, 0.14, 11.4, 14); } B.ink(C.tile2, S.stone, 0.08); B.qn([-2.9, 14.6, 4.7], [1.5, 14.6, 4.7], [1.5, 13.7, 9.2], [-2.9, 13.7, 9.2], UP); B.qn([-2.9, 14.5, 4.7], [1.5, 14.5, 4.7], [1.5, 13.6, 9.2], [-2.9, 13.6, 9.2], [0, -1, 0], 0.6); B.floor(-2.9, 1.5, 4.7, 9.2, (x, z) => 14.6 - ((z - 4.7) / 4.5) * 0.9); net(B, [-2.35, 13.6, 5.3], [-2.35, 13.4, 8.5], 1.7); B.lamp(-0.7, 13.0, 6.9, 0.9, 0.8); B.ink(0xb59b6b, S.thatch); B.M.drum(0.3, 11.44, 7.9, 0.42, 0.36, 0.4, 10, true);
}
/* a net hung along a pole: cords both ways, and cork floats on its foot */
export function net(B, a, b, h) { if (!B.fine) return; const n = 9, m = 5, P = (i, j) => { const t = i / n, s = sin(t * PI) * 0.35 * (j / m); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (h * j) / m - s, a[2] + (b[2] - a[2]) * t]; }, N = [b[2] - a[2], 0, a[0] - b[0]], l = Math.hypot(...N) || 1, ux = [(b[0] - a[0]) / l * 0.02, 0, (b[2] - a[2]) / l * 0.02]; B.ink(0x7d7a55, S.cloth, 0.05); const w = 0.02; for (const s of [1, -1]) { const nn = N.map((q) => q * s); for (const i of G4(n + 1)) for (const j of G4(m)) { const p = P(i, j), q = P(i, j + 1); B.qn([p[0] - ux[0], p[1], p[2] - ux[2]], [p[0] + ux[0], p[1], p[2] + ux[2]], [q[0] + ux[0], q[1], q[2] + ux[2]], [q[0] - ux[0], q[1], q[2] - ux[2]], nn); } for (const j of G4(m + 1)) for (const i of G4(n)) { const p = P(i, j), q = P(i + 1, j); B.qn([p[0], p[1] - w, p[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [p[0], p[1] + w, p[2]], nn); } } B.ink(0xc9905a, S.plain, 0.08); for (const i of G4(n)) { const p = P(i + 0.5, m); B.bx(p[0] - 0.07, p[0] + 0.07, p[1] - 0.06, p[1] + 0.06, p[2] - 0.07, p[2] + 0.07); } }

/* ---- the broken stair: a flight gone from it ---- */
function broken(B) {
  const base = 2.8, o = { base, hex: 0xb9a981, side: 0xb5a684, surf: S.ruin };
  flight(B, 'x', 17, 7.6, Q, 9.4, 1, 6, { ...o, rail: [1] }); pad(B, 3.6, 7.6, 0, 6, 9.4, { ...o, rails: 's' });
  /* four metres of nothing; what fell of it lies on the quay */
  pad(B, -4.2, -0.4, 0, 6, 9.4, { ...o, rails: 's' }); for (const [x, z, a, h, w] of [[1.6, 7.6, 1.1, 0.9, 0.8], [0.4, 3.2, 1.3, 1.2, 1.1], [2.6, 4.4, 0.8, 0.7, 1.3], [2.2, 1.6, 1.0, 1.7, 0.9], [3.2, 9.4, 0.6, 0.5, 0.7], [-0.6, 9.0, 0.7, 0.6, 0.5]]) { B.ink(0xb5a684, S.ruin, 0.06).bx(x - a, x + a, 2.9, Q + h, z - w, z + w, 'b', true); }
  flight(B, 'x', -4.2, -13.2, 9.4, 15.6, 1, 6, { ...o, rail: [1] }); pad(B, -17.6, -13.2, 0, 6, 15.6, { ...o, rails: 'ws' }); tree(B, -16.4, 15.64, 4.8, 1.0);
  /* it turns, and goes up behind on arches of its own, the old way: 5 m of it to the face */
  flight(B, 'x', -13.2, -3, 15.6, 22.4, 0, 1 + 1.9, { ...o, rail: [1] }); pad(B, -3, 1, 0, 2.9, 22.4, { ...o, rails: 's' }); flight(B, 'x', 1, 10, 22.4, 28.6, 0, 2.9, { ...o, rail: [1] }); pad(B, 10, 13, 0, 2.9, 28.6, { ...o, rails: 's' }); flight(B, 'x', 13, 23.4, 28.6, T, 0, 2.9, { ...o, rail: [1] }); pad(B, 23.4, 26.4, -1.2, 2.9, T, { ...o, rails: 'es' });
  for (const i of G4(9)) { const x = -16.5 + ((i * 7.13) % 12.6); ivy(B, x, 6 + ((i * 3.7) % 4.4) + max(0, (-4.2 - x) * 0.55), 6.02, 1.6 + (i % 3) * 0.5, 2.2 + (i % 4) * 0.9, i); } ivy(B, -7, 19, 2.94, 3, 5, 31); ivy(B, 11, 26, 2.94, 3.4, 8, 32); ivy(B, 5.5, 8.6, 6.02, 2, 4, 33); ivy(B, 18, 28, 2.94, 2.4, 6, 34);
}
/* the cell off the shaft's sixth landing, behind a curtain of ivy: x along the back wall, the door in it, its floor */
export const CELL = { x0: -5.7, x1: -2.4, z0: -15.4, d0: -5.35, d1: -4.15, y: Q + (5 * (T - Q)) / 12, top: 2.7 };
/* ---- the stair in the rock: a square well cut in the bluff behind its wall, open to the sky ---- */
export const WELL = { x0: -6, x1: 6, z0: -12.4, z1: -1.2 };
function rock(B) {
  const { x0, x1, z0, z1 } = WELL, w = 2.4, R = () => B.ink(ROCK, S.carved, 0.06); B.k = 0.86;
  /* its four walls of living rock, and a way in through the bluff's foot */
  const IN = [[-0.9 + x0 + 1.6, 1.9]]; for (const [side, at, a0, a1] of [['e', x0, z0, z1], ['w', x1, z0, z1], ['s', z0, x0, x1]]) { const F = B.face(side, at); R(); const n = 5; for (const i of G4(n)) { if (side === 's' && i === 2) { const a = Q - 0.3 + ((T - Q + 0.3) * 2) / n, b = a + (T - Q + 0.3) / n, c = CELL, k = [0, 0.78, 0.87]; B.fq(F, a0, c.d0, a, b, ...k); B.fq(F, c.d1, a1, a, b, ...k); B.fq(F, c.d0, c.d1, a, c.y, ...k); B.fq(F, c.d0, c.d1, c.y + 2.05, b, ...k); continue; } const y0 = Q - 0.3 + ((T - Q + 0.3) * i) / n, y1 = Q - 0.3 + ((T - Q + 0.3) * (i + 1)) / n; B.fq(F, a0, a1, y0, y1, 0, 0.6 + i * 0.09, 0.69 + i * 0.09); } }
  { const F = B.face('n', z1), wide = [[-2.6, 2.6, 17.6, 22.4], [-1.4, 1.4, 27.6, 30.6]]; B.front(F, x0, x1, Q - 0.3, T, [{ c: 0, w: 2.6, y0: Q - 0.3, y1: Q + 3.4, kind: 'open', dep: 0 }], { hex: ROCK, surf: S.carved }); }
  B.hard(x0 - 1.6, x0, 0, T - 0.05, z0 - 1.6, z1 + 1.2); B.hard(x1, x1 + 1.6, 0, T - 0.05, z0 - 1.6, z1 + 1.2); { const c = CELL, t = T - 0.05, m = z0 - 0.7; B.hard(x0, c.d0, 0, t, m, z0); B.hard(c.d1, x1, 0, t, m, z0); B.hard(c.d0, c.d1, 0, c.y - 0.1, m, z0); B.hard(c.d0, c.d1, c.y + 2.05, t, m, z0); B.hard(x0 - 0.6, x1, c.y + c.top, t, c.z0 - 0.8, m); B.hard(x0 - 0.6, x1, 0, c.y - 0.1, c.z0 - 0.8, m); B.hard(x0 - 0.6, c.x0, 0, t, c.z0 - 0.8, m); B.hard(c.x1, x1, 0, t, c.z0 - 0.8, m); B.hard(c.x0, c.x1, 0, t, c.z0 - 0.8, c.z0);
    B.floor(c.x0, c.x1, c.z0, z0 + 0.1, c.y); const Y = c.y, H = c.y + c.top; if (B.fine) { B.k = 0.62; R(); B.fq(B.face('s', c.z0), c.x0, c.x1, Y, H, 0, 0.5, 0.6); B.fq(B.face('e', c.x0), c.z0, m, Y, H, 0, 0.5, 0.6); B.fq(B.face('w', c.x1), c.z0, m, Y, H, 0, 0.5, 0.6); B.fq(B.face('n', m), c.x0, c.d0, Y, H, 0, 0.5, 0.6); B.fq(B.face('n', m), c.d1, c.x1, Y, H, 0, 0.5, 0.6); B.fq(B.face('n', m), c.d0, c.d1, Y + 2.05, H, 0, 0.6, 0.6);
      B.qn([c.x0, Y, c.z0], [c.x1, Y, c.z0], [c.x1, Y, z0], [c.x0, Y, z0], UP); B.qn([c.x0, H, c.z0], [c.x1, H, c.z0], [c.x1, H, m], [c.x0, H, m], [0, -1, 0], 0.6); for (const [x, n] of [[c.d0, 1], [c.d1, -1]]) B.qn([x, Y, m], [x, Y, z0], [x, Y + 2.05, z0], [x, Y + 2.05, m], [n, 0, 0], 0.7); B.qn([c.d0, Y + 2.05, m], [c.d1, Y + 2.05, m], [c.d1, Y + 2.05, z0], [c.d0, Y + 2.05, z0], [0, -1, 0], 0.6);
      B.k = 1; ivy(B, (c.d0 + c.d1) / 2, Y + 2.7, z0 + 0.05, 1.9, 2.3, 41); ivy(B, (c.d0 + c.d1) / 2 + 0.2, Y + 2.5, z0 + 0.1, 1.5, 1.9, 42); B.lamp(c.x1 - 0.4, Y + 1.7, c.z0 + 0.5, 0.6, 0.6); } B.k = 0.95; } B.hard(x0, -1.3, 0, T - 0.05, z1, 0); B.hard(1.3, x1, 0, T - 0.05, z1, 0); B.hard(-1.3, 1.3, Q + 3.4, T - 0.05, z1, 0);
  for (const s of [-1, 1]) { R(); B.qn([s * 1.3, Q, z1], [s * 1.3, Q, 0.1], [s * 1.3, Q + 2.1, 0.1], [s * 1.3, Q + 2.1, z1], [-s, 0, 0], 0.6); } B.qn([-1.3, Q + 3.0, z1], [1.3, Q + 3.0, z1], [1.3, Q + 3.0, 0.1], [-1.3, Q + 3.0, 0.1], [0, -1, 0], 0.5);
  B.wall(C.pave); B.k = 0.7; B.qn([x0, Q, z0], [x1, Q, z0], [x1, Q, 0.4], [x0, Q, 0.4], UP); B.floor(x0, x1, z0, 0.6, Q); B.k = 0.95;
  /* a pool in the well's foot, under the drip */
  B.dress(OLD); B.M.drum(0, Q, -6.8, 1.6, 1.7, 0.45, 12, false); B.ink(0x5f9aa6, S.plain, 0.02); B.M.drum(0, Q + 0.3, -6.8, 1.55, 1.55, 0.06, 12, true); B.post(0, -6.8, 1.65, Q, Q + 0.45);
  B.stairs(x0, x1, z0, z1, w, 3, 12, Q, T); if (B.fine) for (const i of G4(5)) { const c = [[x0 + 0.35, z1 - 0.4], [x1 - 0.35, z0 + 0.4], [x0 + 0.35, z0 + 0.4], [x1 - 0.35, z1 - 0.4], [x0 + 0.35, z0 + 0.4]][i]; B.lamp(c[0], Q + 4.4 + i * 6.4, c[1], 0, 0.9); }
  /* its mouth, railed but where one steps out (the south side of its last corner) */
  B.k = 1; B.rail([x0 - 0.2, T, z0 - 0.2], [x1 + 0.2, T, z0 - 0.2]); B.rail([x1 + 0.2, T, z0], [x1 + 0.2, T, z1]); B.rail([x0 + w, T, z1 + 0.2], [x1, T, z1 + 0.2]); B.rail([x0 - 0.2, T, z0], [x0 - 0.2, T, z1 - w]);
  { const F = B.face('s', 0.02); B.ring(F, { c: 0, w: 2.6, y0: Q, y1: Q + 3.4 }, 10, 0.5); B.lamp(-2.2, Q + 2.9, 0.45, 0.3, 0.9); }
}
/* ---- the long stair: one line up the face over arches ---- */
function long(B) {
  const base = 2.8, z0 = 0.2, z1 = 4, L = [[-29, -27, Q], [-15.6, -11.8, 11.2], [-0.4, 3.4, 19.4], [14.8, 18.6, 27.6], [29.8, 33, T]];
  L.forEach(([a, b, y], i) => { if (i) pad(B, a, b, z0, i < 4 ? z1 + 2.6 : z1, y, { base: i < 4 ? base : null, rails: i < 4 ? 's' : 'es' }); if (i > 0 && i < 4) { for (const x of [a + 0.16, b - 0.16]) B.rail([x, y, z1], [x, y, z1 + 2.6]); tree(B, (a + b) / 2, y + 0.04, z1 + 1.5, 0.95); } if (i < 4) flight(B, 'x', b, L[i + 1][0], y, L[i + 1][2], z0, z1, { base, rail: [1] }); });
  /* the rails of a landing stop where the stair comes in and goes on: only the bay that stands out is railed at its sides */
  B.k = 0.8; for (const [c, w, h] of [[-5.8, 5, 8.6], [9.2, 6, 15], [24.2, 6.4, 21.6], [-21.4, 3, 3.6]]) { const F = B.face('s', z1); B.dress(C.pale); const H = { c, w, y0: Q, y1: Q + h, dep: 0.02, kind: 'blind' }; B.ink(0x6b5a44, S.slab, 0.04); B.shape(F, [[c - w / 2, Q], [c + w / 2, Q], [c + w / 2, Q + h - w / 2], ...B.curve(H, 10).slice(1, -1).reverse(), [c - w / 2, Q + h - w / 2]], 0.02, 0.5); B.ring(F, H, 10, 0.45); if (B.fine) { B.ink(C.wood, S.wood, 0.08); B.fq(F, c - w / 2 + 0.1, c + w / 2 - 0.1, Q, Q + 3.2, 0.06); B.ink(C.iron); for (const y of [0.6, 2.4]) B.out(F, c - w / 2 + 0.1, c + w / 2 - 0.1, Q + y, Q + y + 0.12, 0.1, 0.05, false); } } B.k = 1;
}
/* ---- the stair tower: four sides of open arches round a well ---- */
function tower(B) {
  const x0 = -5.6, x1 = 5.6, z0 = 1.6, z1 = 12.8, t = 0.9; B.dress(C.pale);
  for (const [side, at, a0, a1] of [['n', z0, x0, x1], ['s', z1, x0, x1], ['w', x0, z0, z1], ['e', x1, z0, z1]]) {
    const X = side === 'w' || side === 'e', m = (a0 + a1) / 2, lo = at === z0 || at === x0 ? at - t : at, hi = lo + t; for (const i of G4(5)) { const y0 = i ? Q + i * 6.58 : 2.8, y1 = Q + (i + 1) * 6.58, way = side === 's' && i === 0, holes = side === 'n' && i < 4 ? [] : [-1, 1].map((s) => ({ c: m + s * 2.75, w: 3.6, y0: i ? y0 + 0.95 : way ? 2.8 : y0 + 1.3, y1: y1 - 0.9, ring: 0.25, dep: t, nosill: way })); B.screen(X ? 'x' : 'z', lo, hi, a0 - t, a1 + t, y0, y1, holes, { seg: B.fine ? 8 : 5, hex: i ? C.pale : undefined, smooth: i > 0 }); }
    const F = B.face(side, side === 'n' || side === 'w' ? at - t : at + t); for (const i of G4(5)) if (side !== 'n') B.band(F, a0 - t, a1 + t, Q + (i + 1) * 6.58 - 0.3, 0.5, 0.25);
  }
  B.wall(C.pave).qn([x0, Q, z0], [x1, Q, z0], [x1, Q, z1], [x0, Q, z1], UP); B.floor(x0 - t, x1 + t, z0 - t, z1 + t + 0.4, Q); B.stairs(x0, x1, z0, z1, 2.5, 3, 13, Q, T);
  /* its head: a room of arches under a red roof, and the bridge to the walk */
  const top = Q + 5 * 6.58 + 5.4; for (const [px, pz] of [[x0 - 0.45, z0 - 0.45], [x1 + 0.45, z0 - 0.45], [x0 - 0.45, z1 + 0.45], [x1 + 0.45, z1 + 0.45]]) { B.dress(C.pale).bx(px - 0.5, px + 0.5, T, top, pz - 0.5, pz + 0.5, 'tb'); B.hard(px - 0.5, px + 0.5, T, top, pz - 0.5, pz + 0.5); }
  B.dress().bx(x0 - 1.1, x1 + 1.1, top, top + 0.7, z0 - 1.1, z1 + 1.1); B.hard(x0 - 1.1, x1 + 1.1, top, top + 0.7, z0 - 1.1, z1 + 1.1); B.hip(x0 - 1.4, x1 + 1.4, z0 - 1.4, z1 + 1.4, top + 0.7, 6.4, 7, 7); B.point(0, (z0 + z1) / 2, top + 7, 2.6); B.lamp(0, T + 2.6, (z0 + z1) / 2, top - T - 2.7, 1.5);
  B.rail([x0 - 0.45, T, z0], [x0 - 0.45, T, z1]); B.rail([x1 + 0.45, T, z0], [x1 + 0.45, T, z1]); B.rail([x0, T, z1 + 0.45], [x1, T, z1 + 0.45]); B.rail([x0 + 2.6, T, z0 - 0.45], [x1, T, z0 - 0.45]);
  pad(B, x0 - 0.9, x0 + 2.6, -1.2, z0 + 0.05, T, { rails: 'we' }); 
}
/* [side, the chord of the bluff's wall it stands on by x, where the parapet opens for it (its own x)] */
export const STAIRS = {
  broken: { dir: -1, x: [120, 174], draw: broken, gap: [[23.4, 26.4]] }, rock: { dir: -1, x: [180, 204], draw: rock, gap: [] }, crooked: { dir: -1, x: [228, 272], draw: crooked, gap: [[-20, -18.4]] }, grand: { dir: -1, x: [320, 370], draw: grand, gap: [[-9.5, 9.5]] },
  long: { dir: 1, x: [236, 306], draw: long, gap: [[29.8, 33]] }, tower: { dir: 1, x: [326, 350], draw: tower, gap: [[-6.5, -3]] },
};
