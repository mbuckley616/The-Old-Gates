/* global THREE */
/* Inside the Lake Gate (Session 3585): one goes in at a door in the passage and comes out on a tower's top. The gate as the
   street has it is `ironhaven-wall.js` (`GATES.lake`), and this is laid out in its own metres: x east, z south toward the
   lake, y 0 the paving under the arch, the middle of the passage at x 0. The two towers stand at x -13.5 and 13.5.
     y 0      the guardroom, in the pier west of the passage; its south end opens on the foot of the stair
     y 14     a door off the stair, onto the wall-walk
     y 20     the winding room, over the arch: the drums, the wheel, the portcullis standing up through the floor
              (`-winding.js`); beyond it, in the east tower, where the watch sleeps (`-watch.js`)
     y 26.5   an iron gallery round the winding room, and the lookouts' room in the east tower, with a chest
     y 30.5   the head of the stair, and the door onto the west tower's top
   One stair does it all, round an open well in the west tower; the portcullis's counterweight hangs in the well.
   TWO THINGS ARE NOT AS THE OUTSIDE HAS THEM, and neither can be seen from one side: the wall-walk crosses both towers and the
   arch at y 14 to 18.7, where in here is the thickness of the wall between two rooms; and the stair's shaft is a metre
   and a half wider at its head than the turret over it.
   Every space is a mesh of its own with its own lamps, so that no light is baked through a wall. */
import { frame, roll } from './ironhaven-garrison-kit.js';
import { faces } from './ironhaven-lowtown-draw.js';
import { Joiner, W } from './ironhaven-rooms-joinery.js';
import { Mesher } from './kit.js';
import { GLOWS } from './cavedark.js';
import { PLAN } from './ironhaven.js';
import { G } from '../game/ctx.js';
import { RoomMesher, under, wall, finish, surface, hour, glass, Motes, SURF } from './ironhaven-rooms-light.js';
import { winding } from './ironhaven-rooms-lakegate-winding.js';
import { guardroom, watchroom, lookout } from './ironhaven-rooms-lakegate-watch.js';

const PI = Math.PI, TAU = PI * 2, D2R = PI / 180, ID = 'iron-lakegate';
/* the numbers of the place */
export const LG = {
  F: 20, L: 26.5, TOP: 30.5, WALK: 14, eave: 29.3, ridge: 33.3, w: 7.6, z0: -8, z1: 3.4,
  west: { x: -13.5, z: 0, r: 5.2, ri: 2.2, top: 35, cone: 6 }, east: { x: 13.5, z: 0, r: 5.2, top: 30.7, cone: 5 },
  guard: { x0: -12.4, x1: -6, z0: -16.6, z1: -6.4, spring: 3.3, h: 5.2, door: -10 },
};
const { F, L, TOP, WALK, west: WT, east: ET, guard: GR } = LG;
/* the stair by its bearings (degrees from south, round by east): [from, to, the height at each]. It climbs as they grow */
export const STAIR = [[175, 563, 0, WALK], [563, 603, WALK, WALK], [603, 785, WALK, F], [785, 835, F, F], [835, 1205, F, L], [1205, 1235, L, L], [1235, 1415, L, TOP], [1415, 1475, TOP, TOP]];
export const stairY = (b) => { for (const [a, e, y0, y1] of STAIR) if (b <= e) return y0 + (y1 - y0) * Math.max(0, (b - a) / (e - a)); return TOP; };
export const pt = (T, r, b) => [T.x + r * Math.sin(b * D2R), T.z + r * Math.cos(b * D2R)];
export const roofAt = (z) => Math.min(LG.ridge, LG.ridge - Math.abs(z + 2.3) / 5.7 * 4);
const STONE = [0x7f7668, 0x786f62, 0x867d6e], ROCK = SURF.ruin, TRIM = [0x9c9484, SURF.plain, 0.05], FLAG = [0x6f695f, 0x676157, 0x777066];
const within = (b, a, e) => { let d = (b - a) % 360; if (d < 0) d += 360; return d < e - a; };

/* a space: its stone, its furniture, and its light */
function space(zone, seed, id) {
  const M = new RoomMesher(seed, 1.0), N = new RoomMesher(seed + 50, 0.9), S = frame(M, zone, true), K = frame(N, zone, true), J = new Joiner(zone, seed), panes = [], lamps = [], occ = [];
  { J.M = N; const f = faces(N); J.Q = f.Q; J.T = f.T; J.whole(); }
  const P = { id, M, N, S, K, J, panes, lamps, occ, zone, glass: [], base: [0.05, 0.05],
    ink: (h, s = SURF.plain, j = 0.06) => N.ink(h, s, j), iron: (k = 0) => N.ink([W.iron, W.iron2, 0x4a4d52][k], SURF.plain, 0.04), oak: (k = 0) => N.ink([W.oak, W.oak2, W.oak3][k], SURF.wood, 0.1),
    lamp: (x, y, z, p = 1, o) => { lamps.push({ x, y, z, p, ...o }); },
    /* a lantern on a chain, and its light */
    hang: (x, y, z, drop, p = 1.5, o = {}) => { J.at(0, 0, 0); J.lantern(x, y, z, drop, o.s || 1.3); lamps.push({ x, y: y + 0.2, z, p, ...o }); if (o.glow !== false) GLOWS.push({ zone: ID, x, y: y + 0.2, z, glow: true, r: 0.06, reach: 11, color: [1.0, 0.62, 0.32] }); },
  };
  return P;
}

/* a round wall seen from inside, in faces of ten degrees, each about a multiple of ten. `gaps`: [from, to, y, height], cut to the
   faces' own edges; `wins`: { b, y, w, h, open } */
function round(P, T, r, y0, y1, { gaps = [], wins = [], foot = 0.85, thick = 0.7 } = {}) {
  const { S } = P, ap = r * Math.cos(5 * D2R), hw = r * Math.sin(5 * D2R) + 0.012;
  for (let k = 0; k < 36; k++) {
    const b = k * 10, [x, z] = pt(T, ap, b), cut = gaps.filter((g) => within(b, g[0], g[1])).map((g) => [g[2], g[2] + g[3]]).sort((p, q) => p[0] - q[0]), mine = wins.filter((w) => w.b === b), spans = []; let y = y0; for (const [p, q] of cut) { if (p > y + 0.01) spans.push([y, p]); y = Math.max(y, q); } if (y1 > y + 0.01) spans.push([y, y1]);
    S.in(x, 0, z, b * D2R + PI, () => {
      for (const [lo, hi] of spans) {
        const ws = mine.filter((w) => w.y > lo && w.y < hi).map((w) => ({ x: 0, flat: true, deep: 0.5, ...w }));
        wall(S, { u0: -hw, u1: hw, lo, top: hi, wins: ws, ink: [STONE[(k + (lo | 0)) % 3], ROCK, 0.04], trim: TRIM, out: P.panes, solid: false, foot });
        /* solid by the same spans; a window's opening is shut by its own sill and glass */
        if (!ws.length) S.solid(-hw - 0.06, hw + 0.06, lo, hi, -thick, 0);
        else { const w = ws[0], l = w.w / 2; S.solid(-hw - 0.06, -l, lo, hi, -thick, 0); S.solid(l, hw + 0.06, lo, hi, -thick, 0); let q = lo; for (const v of ws.sort((p, o) => p.y - o.y)) { S.solid(-l, l, q, v.y, -thick, 0); if (v.open) { S.solid(-l, l, v.y, v.y + v.h, -thick, -0.3); P.panes.push({ ...v, d: 0.5, o: [x, z], ax: [Math.cos(b * D2R + PI), -Math.sin(b * D2R + PI)], nm: [Math.sin(b * D2R + PI), Math.cos(b * D2R + PI)] }); } q = v.y + v.h; } S.solid(-l, l, q, hi, -thick, 0); }
      }
    });
  }
  /* a strip of stone behind each seam of two faces, so that no spark of the sky is seen between them */
  S.at(0, 0, 0); for (let k = 0; k < 36; k++) { const b = k * 10 + 5, holes = gaps.filter((g) => within(b + 0.1, g[0], g[1]) || within(b - 0.1, g[0], g[1])).sort((p, q) => p[2] - q[2]), q = (d, y) => { const [x, z] = pt(T, r + 0.12, b + d); return [x, y, z]; }; let y = y0; const put = (lo, hi) => { if (hi > lo + 0.01) { S.M.ink(0x39352e, SURF.plain, 0); S.Q(q(-1.5, lo), q(1.5, lo), q(1.5, hi), q(-1.5, hi), [-Math.sin(b * D2R), 0, -Math.cos(b * D2R)]); } }; for (const g of holes) { put(y, g[2]); y = Math.max(y, g[2] + g[3]); } put(y, y1); }
}
/* a round floor or ceiling, or part of one, in wedges */
function disc(P, T, r, y, up, { a = 0, e = 360, r0 = 0, ink = null, step = 10 } = {}) { const { S, M } = P; S.at(0, 0, 0); for (let b = a; b < e - 0.01; b += step) { const c = Math.min(e, b + step), q = (R, B) => { const [x, z] = pt(T, R, B); return [x, y, z]; }; M.ink(...(ink ? ink(b) : [FLAG[Math.round(b / step) % 3], SURF.plain, 0.12])); for (let k = 0; k < 3; k++) { const p0 = r0 + (r - r0) * k / 3, p1 = r0 + (r - r0) * (k + 1) / 3; if (p0 < 0.01) S.T(q(0, b), q(p1, b), q(p1, c), [0, up, 0]); else S.Q(q(p0, b), q(p1, b), q(p1, c), q(p0, c), [0, up, 0]); } } }
/* flags laid in courses along x, each its own shade, with a dark joint; and boards, from wall to wall of a round room */
function flags(P, x0, x1, z0, z1, y, sx = 1.05, sz = 0.8, cut = null) { const { S, M } = P; S.at(0, 0, 0); const c = M.cell, e = 0.012; M.ink(0x2e2b27, SURF.plain, 0); S.Q([x0, y - 0.012, z0], [x1, y - 0.012, z0], [x1, y - 0.012, z1], [x0, y - 0.012, z1], [0, 1, 0]); M.cell = 1.2; const nz = Math.max(1, Math.round((z1 - z0) / sz)); for (let j = 0; j < nz; j++) { const a = z0 + (z1 - z0) * j / nz, b = z0 + (z1 - z0) * (j + 1) / nz; let x = x0, i = 0; while (x < x1 - 0.02) { let w = sx * (0.7 + 0.6 * roll(j, i, Math.round(x0 * 3 + z0) + 40)); if (x + w > x1 - 0.35) w = x1 - x; if (!cut || !cut(x + w / 2, (a + b) / 2)) { M.ink(FLAG[(i * 5 + j * 3) % 3], SURF.plain, 0.16); S.Q([x + e, y, a + e], [x + w - e, y, a + e], [x + w - e, y, b - e], [x + e, y, b - e], [0, 1, 0]); } x += w; i++; } } M.cell = c; }
function planks(P, T, r, y, inks, wide = 0.27) { const { S, M } = P; S.at(0, 0, 0); disc(P, T, r, y - 0.014, 1, { ink: () => [W.dark, SURF.plain, 0] }); const c = M.cell; M.cell = 0; const n = Math.round(2 * r / wide); for (let i = 0; i < n; i++) { const a = -r + 2 * r * i / n + 0.006, b = -r + 2 * r * (i + 1) / n - 0.006, half = (q) => Math.sqrt(Math.max(0, r * r - q * q)), la = half(a), lb = half(b); let z = -1, k = 0; while (z < 0.999) { let l = 0.28 + 0.3 * roll(i, k, 9); if (z + l > 0.85) l = 1 - z; M.ink(inks[(roll(i, k, 3) * inks.length) | 0], SURF.wood, 0.14); const g = 0.004, m = Math.max(1, Math.ceil(l * r / 1)); for (let q = 0; q < m; q++) { const u = z + l * q / m, v = z + l * (q + 1) / m; S.Q([T.x + a, y, T.z + u * la + (q ? 0 : g)], [T.x + b, y, T.z + u * lb + (q ? 0 : g)], [T.x + b, y, T.z + v * lb], [T.x + a, y, T.z + v * la], [0, 1, 0]); } z += l; k++; } } M.cell = c; }
/* a second skin behind a round wall's foot and head: the sun's shadow begins a hand's breadth behind what throws it, and drew a bright line there. `gaps`: [from, to, y, height] of the ways through, as `round` has them, where it is left out: it stood a knee high across the foot of the stair (his note on Captain Brynn's card, 31 Dec; Session 4164) */
function skin(P, T, r, ys, gaps = []) { const { S, M } = P; S.at(0, 0, 0); M.ink(STONE[0], ROCK, 0); for (const g of gaps) ys = ys.flatMap(([a, b]) => (g[2] > a && g[2] < b ? [[a, g[2]], [g[2], b]] : [[a, b]])) /* (what is under a sill stays) */; for (const [y0, y1] of ys) for (let k = 0; k < 18; k++) { const q = (b, y) => { const [x, z] = pt(T, r, b); return [x, y, z]; }, m = (k + 0.5) * 20 * D2R;
  let on = [[k * 20, k * 20 + 20]]; for (const [f, t, y, h] of gaps) if (y < y1 && y + h > y0) on = on.flatMap(([a, b]) => [[a, Math.min(b, f - 2)], [Math.max(a, t + 2), b]].filter(([p, o]) => o > p));
  for (const [a, b] of on) S.Q(q(a, y0), q(b, y0), q(b, y1), q(a, y1), [-Math.sin(m), 0, -Math.cos(m)]); } }
/* a cone of boards on rafters, seen from under */
function cone(P, T, r, y, h) { const { S, M, J, zone } = P; S.at(0, 0, 0); for (let k = 0; k < 18; k++) for (let j = 0; j < 5; j++) { const q = (B, t) => { const [x, z] = pt(T, r * (1 - t) + 0.02, B); return [x, y + h * t, z]; }, a = k * 20 - 10, n = pt({ x: 0, z: 0 }, -1, k * 20); M.ink([0x6a4c33, 0x5e432c, 0x73543a][(k + j) % 3], SURF.wood, 0.1); if (j === 4) S.T(q(a, 0.8), q(a + 20, 0.8), [T.x, y + h, T.z], [n[0], -0.7, n[1]]); else S.Q(q(a, j / 5), q(a + 20, j / 5), q(a + 20, (j + 1) / 5), q(a, (j + 1) / 5), [n[0], -0.7, n[1]]); }
  J.at(0, 0, 0); for (let k = 0; k < 9; k++) { const [x, z] = pt(T, r - 0.08, k * 40 + 10); J.ink(W.oak2, SURF.wood, 0.06).beam([x, y - 0.1, z], [T.x, y + h - 0.15, T.z], 0.14, 0.18); }
  for (let t = 0; t < 1; t += 0.1) for (let k = 0; k < 12; k++) { const q = r * (1 - t) + 0.25, [ax, az] = pt(T, q, k * 30), [bx, bz] = pt(T, q, k * 30 + 30); zone.wall(ax, az, bx, bz, 0.4, y + h * t, y + h * (t + 0.12)); } }

/* ---------------- the stair ---------------- */
function stair(P) {
  const { S, M, N, J, zone, iron } = P, { r, ri } = WT, q = (R, b, y) => { const [x, z] = pt(WT, R, b); return [x, y, z]; };
  S.at(0, 0, 0); J.at(0, 0, 0); P.K.at(0, 0, 0);
  for (const [a, e, y0, y1] of STAIR) {
    const flat = y0 === y1, n = flat ? Math.round((e - a) / 10) : Math.round((y1 - y0) / 0.2), st = (e - a) / n, Y = (b) => y0 + (y1 - y0) * (b - a) / (e - a);
    for (let i = 0; i < n; i++) {
      const b = a + i * st, c = b + st, y = flat ? y0 : Y(c), m = (b + c) / 2 * D2R, h = (y1 - y0) / n; M.ink(FLAG[(i * 7 + (a | 0)) % 3], SURF.plain, 0.14);
      const cell = M.cell; M.cell = 1.6; S.Q(q(ri, b, y), q(r, b, y), q(r, c, y), q(ri, c, y), [0, 1, 0]); if (!flat) { M.ink(0x5f594f, SURF.plain, 0.08); S.Q(q(ri, b, y - h), q(r, b, y - h), q(r, b, y), q(ri, b, y), [-Math.cos(m), 0, Math.sin(m)], 0.7, 0.7, 0.95, 0.95); } M.cell = cell;
    }
    /* under it, a smooth slope of stone; its inner edge; the iron rail along that; a rope along the wall */
    const k = Math.max(2, Math.round((e - a) / 10)), s2 = (e - a) / k;
    for (let i = 0; i < k; i++) {
      const b = a + i * s2, c = b + s2, d = 0.42, yb = Y(b), yc = Y(c), m = (b + c) / 2 * D2R, low = Math.max(0, yb - d) < 0.01;
      M.ink(STONE[i % 3], ROCK, 0.04); if (!low) S.Q(q(ri, b, yb - d), q(r, b, yb - d), q(r, c, yc - d), q(ri, c, yc - d), [0, -1, 0], 0.8, 0.8, 0.8, 0.8);
      const inn = [-Math.sin(m), 0, -Math.cos(m)], out = [Math.sin(m), 0, Math.cos(m)]; M.ink(...TRIM); S.Q(q(ri, b, Math.max(0, yb - d)), q(ri, c, Math.max(0, yc - d)), q(ri, c, yc + 0.12), q(ri, b, yb + 0.12), inn); S.Q(q(ri + 0.12, b, yb), q(ri + 0.12, c, yc), q(ri + 0.12, c, yc + 0.12), q(ri + 0.12, b, yb + 0.12), out); S.Q(q(ri, b, yb + 0.12), q(ri, c, yc + 0.12), q(ri + 0.12, c, yc + 0.12), q(ri + 0.12, b, yb + 0.12), [0, 1, 0]);
      const g = N.cell; N.cell = 0; iron(); for (const [u, w] of [[1.02, 0.028], [0.56, 0.016]]) P.K.tube(q(ri + 0.06, b, yb + u), q(ri + 0.06, c, yc + u), w, w, 5); { const f = q(ri + 0.06, b, yb + 0.1); N.drum(f[0], f[1], f[2], 0.02, 0.016, 0.95, 5, false, 1); if (i % 3 === 0) { N.drum(f[0], f[1] + 0.92, f[2], 0.03, 0.045, 0.05, 6, false, 1).drum(f[0], f[1] + 0.97, f[2], 0.045, 0.008, 0.08, 6, false, 1); } }
      if (!flat) { N.ink(0x8d7650, SURF.thatch, 0.08); const dip = (t) => 0.07 * Math.sin(t * PI); P.K.tube(q(r - 0.09, b, yb + 1.05), q(r - 0.09, (b + c) / 2, (yb + yc) / 2 + 1.05 - dip(0.5)), 0.022, 0.022, 5); P.K.tube(q(r - 0.09, (b + c) / 2, (yb + yc) / 2 + 1.05 - dip(0.5)), q(r - 0.09, c, yc + 1.05), 0.022, 0.022, 5); iron(); const f = q(r - 0.05, b, yb + 1.05); N.box(f[0], f[1], f[2], 0.03, 0.05, 0.03, b * D2R); } N.cell = g;
      { const A = q(ri + 0.05, b, 0), B = q(ri + 0.05, c, 0); zone.wall(A[0], A[2], B[0], B[2], 0.1, yb - d, yc + 1.04); }
      /* its stone, a piece for each ten degrees: a ceiling to whoever is under it, and no wall to whoever is on it */
      { const A = q((ri + r) / 2, b, 0), B = q((ri + r) / 2, c, 0), solidTo = yb - 0.35, f = yb < 2.75 && a === 175; if (solidTo > 0.36) zone.wall(A[0], A[2], B[0], B[2], r - ri, f ? 0 : yb - d, solidTo); }
    }
    /* what is stood on, in pieces under sixty degrees */
    const n3 = Math.ceil((e - a) / 60), s3 = (e - a) / n3; for (let i = 0; i < n3; i++) { const b = a + i * s3, m = b + s3 / 2, hh = s3 / 2, off = (lx, lz) => { const d = Math.atan2(lx, lz) / D2R - m; return d - Math.round(d / 360) * 360; }, f = zone.floor(WT.x, WT.z, r + 0.1, r + 0.1, 0, (lx, lz) => Math.min(y1, Y(m + Math.max(-hh, Math.min(hh, off(lx, lz)))) + (flat ? 0 : 0.1)));   /* (half a step over the slope: the middle of each tread; Session 3668) */ f.in = (lx, lz) => { const p = Math.hypot(lx, lz); return Math.abs(off(lx, lz)) <= hh + 0.2 && p >= ri - 0.02 && p <= r + 0.1; }; }
  }
  /* the foot: the stair's stone comes down to the floor where nobody could stand under it, shut off with a face of its own */
  { const b = 250, y = stairY(b) - 0.42, A = q(ri, b, 0), B = q(r, b, 0), m = b * D2R; M.ink(STONE[1], ROCK, 0.04); S.Q(A, B, q(r, b, y), q(ri, b, y), [Math.cos(m), 0, -Math.sin(m)]); for (let c = 175; c < 250; c += 10) S.Q(q(ri, c, 0), q(ri, Math.min(250, c + 10), 0), q(ri, Math.min(250, c + 10), Math.max(0.01, stairY(Math.min(250, c + 10)) - 0.41)), q(ri, c, Math.max(0.005, stairY(c) - 0.41)), [-Math.sin((c + 5) * D2R), 0, -Math.cos((c + 5) * D2R)]); }
  /* the head: a rail across its end */
  { const b = 1475, A = q(ri, b, TOP), B = q(r, b, TOP), g = N.cell, m = b * D2R; N.cell = 0; iron(); for (const [u, w] of [[1.02, 0.028], [0.56, 0.016]]) P.K.tube([A[0], TOP + u, A[2]], [B[0], TOP + u, B[2]], w, w, 5); for (let i = 1; i < 6; i++) { const f = q(ri + (r - ri) * i / 6, b, TOP); N.drum(f[0], f[1], f[2], 0.02, 0.016, 1.02, 5, false, 1); } N.cell = g; zone.wall(A[0], A[2], B[0], B[2], 0.1, TOP - 0.4, TOP + 1.04); M.ink(...TRIM); S.Q(q(ri, b, TOP - 0.42), q(r, b, TOP - 0.42), q(r, b, TOP), q(ri, b, TOP), [Math.cos(m), 0, -Math.sin(m)]); }
}

/* a way through a wall: between a round room's faces and a flat wall at x = `px`, its two sides at z `za` (north) and `zb`, on `y`, `h` high */
function throat(P, T, px, b0, b1, y, h) {
  const { S, M } = P, za = pt(T, T.r, b0)[1], zb = pt(T, T.r, b1)[1], n = Math.min(za, zb), s = Math.max(za, zb), dir = Math.sign(px - T.x), at = (z) => T.x + dir * Math.sqrt(Math.max(0, T.r * T.r - (z - T.z) ** 2)) * Math.cos(2 * D2R);
  S.at(0, 0, 0); const m = 6; for (let i = 0; i < m; i++) { const a = n + (s - n) * i / m, b = n + (s - n) * (i + 1) / m; M.ink(FLAG[i % 3], SURF.plain, 0.1); S.Q([at(a), y, a], [px, y, a], [px, y, b], [at(b), y, b], [0, 1, 0]); M.ink(STONE[i % 3], ROCK, 0.05); S.Q([at(a), y + h, a], [px, y + h, a], [px, y + h, b], [at(b), y + h, b], [0, -1, 0]); }
  for (const [z, d] of [[n, 1], [s, -1]]) { M.ink(STONE[0], ROCK, 0.05); S.Q([at(z), y, z], [px, y, z], [px, y + h, z], [at(z), y + h, z], [0, 0, d], 0.85, 0.85, 1, 1); const x0 = Math.min(at(z), px) - 0.1, x1 = Math.max(at(z), px) + 0.02; S.solid(x0, x1, y - 0.5, y + h + 0.4, d > 0 ? z - 0.8 : z, d > 0 ? z : z + 0.8); }
  const x0 = Math.min(at(n), at(s), px), x1 = Math.max(at(n), at(s), px); S.solid(x0, x1, y + h, y + h + 0.5, n, s); S.floor(x0 - 0.3, x1 + 0.3, n - 0.05, s + 0.05, y);
}

/* under a roof the kit's old stone grows no gold lichen and no moss */
function plainer(mat) { const was = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('gold * 0.35', 'gold * 0.0').replace('clamp(moss, 0.0, 1.0) * 0.8', '0.0'); }; return mat; }

/* ---------------- all of it ---------------- */
function* build(g, zone) {
  const A = space(zone, 3585, 'guard'), B = space(zone, 3685, 'shaft'), V = space(zone, 3785, 'winding'), E = space(zone, 3885, 'east'), tools = { LG, WT, ET, pt, wall, round, disc, cone, throat, flags, planks, skin, roofAt, STONE, ROCK, TRIM, FLAG, W, SURF, D2R, PI, TAU, roll, zone, ID };
  /* the west tower: its wall, the stair, the throat to the guardroom, the head */
  const wl = [[0, 9.7], [330, 8.6], [270, 5.4], [30, 11.2], [0, 24.9], [330, 24.2], [270, 22.6], [330, 32.2], [30, 32.2], [270, 29.6], [210, 32.0], [200, 21.2]];
  round(B, WT, WT.r, 0, WT.top, { gaps: [[125, 165, 0, 3.6], [65, 115, F, 4.6], [125, 155, L, 2.8]], wins: wl.map(([b, y]) => ({ b, y, w: 0.5, h: 1.75 })) });
  disc(B, WT, WT.r, 0, 1, { step: 20 }); skin(B, WT, WT.r + 0.45, [[-0.5, 0.9], [WT.top - 1, WT.top + 0.8]], [[125, 165, 0, 3.6]]); cone(B, WT, WT.r + 0.02, WT.top, WT.cone); yield; stair(B); yield;
  /* its two doors: onto the wall-walk, and out on top */
  for (const [b, y, w, h] of [[225, WALK, 0.75, 2.4], [0, TOP, 0.75, 2.4]]) { const [x, z] = pt(WT, WT.r * Math.cos(5 * D2R) - (b % 10 ? 0.06 : 0), b); B.J.at(x, 0, z, b * D2R + PI); B.J.door(0, y, 0, w, h, { stone: true }); }
  { const at = [140, 262, 384, 500, 583, 700, 838, 960, 1080, 1218, 1330, 1445]; for (const b of at) { const y = b < 175 ? 0 : stairY(b), [x, z] = pt(WT, WT.r - 0.42, b), [wx, wz] = pt(WT, WT.r - 0.02, b); if (b === 140) { B.hang(-10.9, 2.55, -4.6, 0.75, 1.7); continue; } B.iron(); B.K.at(0, 0, 0); B.K.tube([wx, y + 3.2, wz], [x, y + 3.25, z], 0.02, 0.02, 5); B.hang(x, y + 2.62, z, 0.16, 1.7, { s: 1.2, reach: 10, glow: b % 3 !== 1 }); } }
  throat(B, WT, -7.6, 65, 115, F, 4.6); throat(B, WT, -7.6, 125, 155, L, 2.8); yield;
  guardroom(A, tools); yield; const room = winding(V, tools); yield; const look = (watchroom(E, tools), lookout(E, tools)); yield;

  /* ---- the light: each space's own. One surface, so one pair of numbers by the hour */
  const mat = plainer(surface('lakegate')), shells = []; let every = [];
  for (const P of [A, B, V, E]) { const Lk = { lamps: P.lamps, panes: P.panes, occ: P.occ, base: P.base }, s = finish(P.M, `${ID}:${P.id}:shell`, Lk, mat), b = finish(P.N, `${ID}:${P.id}`, Lk, mat); shells.push(s); g.add(s, b); every = every.concat(P.panes.filter((w) => !w.open)); yield; }
  /* the three tall windows have the Crown's wheel in them, and a border of blue */
  const wheel = 'if (vTint.b < 0.97) { vec2 w = vec2(vUv.x, vUv.y - 2.55); float q = length(w), an = atan(w.y, w.x); if (abs(vUv.x) > 0.74 || vUv.y < 0.2) c = vec3(0.05, 0.11, 0.34) * (0.6 + 0.8 * e); if (q < 0.66) c = vec3(0.2, 0.012, 0.01) * (0.6 + 0.8 * e); if (abs(q - 0.5) < 0.05 || (q < 0.5 && abs(sin(an * 4.0)) * q < 0.06) || q < 0.1) c = vec3(0.75, 0.42, 0.06); }';
  const gl = glass(every, ID + ':glass', wheel), dust = new Motes(V.panes.filter((w) => w.h > 3), 1500, [-7.6, -8, 7.6, 3.4], { warm: [0.55, 0.42, 0.26], size: 0.7 }); g.add(gl, dust.mesh); yield;
  g.add(...room.meshes(mat)); yield; g.add(...look.meshes()); yield;
  /* the fires' coals and flames, which the kit draws for itself */
  const fires = [], glows = []; for (const P of [A, B, V, E]) { P.J.M = new Mesher(1); P.J.at(0, 0, 0); P.J.M.ink(W.dark).box(0, -3, 0, 0.01, 0.01, 0.01); const o = P.J.done(g, `${ID}:${P.id}:fire`); fires.push(...o.fires); glows.push(...o.glows); }
  /* the light by night and by day; one shadow by day, from all the stone there is */
  const shell = { set castShadow(v) { for (const s of shells) s.castShadow = v; } }; shell.castShadow = false;
  const rs = PLAN.lakeGate, out = (id, x, z, y, r, label, to) => ({ id: ID + ':' + id, x, z, y, r, label, door: true, act: (q, play) => play.enterZone('ironhaven', { x: rs.x + to[0], z: rs.z + to[1], yaw: to[3], y: rs.y + to[2], name: to[4] }) });
  const wd = pt(WT, 4.2, 225), wo = pt(WT, 3.9, 225), td = pt(WT, 4.2, 0);
  return { shell, fires, glows, chests: look.chests,
    spots: [out('walk', wd[0], wd[1], WALK, 1.5, 'Go out onto the wall', [wo[0], wo[1], WALK, 45 * D2R + PI, 'The wall-walk']), out('top', td[0], td[1], TOP, 1.5, 'Go out on top', [WT.x, 4.7, LG_TOP, PI, 'The Lake Gate, on top']), ...room.spots],
    tick(p, dt) { hour(mat, { lamp: [1.5, 2.5], sky: 2.1 }); gl.userData.tick(); dust.tick(G.renderer.domElement.height); room.tick(p, dt); look.tick(p, dt); } };
}
const LG_TOP = 30;

const inGuard = (x, z) => x > GR.x0 - 1 && x < GR.x1 + 1 && z < GR.z1 + 0.05, inWest = (x, z, r = 5.6) => Math.hypot(x - WT.x, z - WT.z) < r, inEast = (x, z, r = 5.6) => Math.hypot(x - ET.x, z - ET.z) < r;
/* the ceiling over a place, for one whose feet are at `y` */
export function ceiling(x, z, y) {
  if (y < 8 && inGuard(x, z)) { const m = (GR.x0 + GR.x1) / 2, h = (GR.x1 - GR.x0) / 2, t = Math.min(1, Math.abs(x - m) / h); return GR.spring + (GR.h - GR.spring) * Math.sqrt(1 - t * t) - 0.05; }
  if (inWest(x, z)) return WT.top + WT.cone * Math.max(0, 1 - Math.hypot(x - WT.x, z - WT.z) / WT.r) - 0.05;
  if (inEast(x, z)) return y < L - 1 ? L - 0.45 : ET.top + ET.cone * Math.max(0, 1 - Math.hypot(x - ET.x, z - ET.z) / ET.r) - 0.05;
  if (y < 8) return 3.6; if (Math.abs(x) > LG.w) return y < L - 1 ? F + 4.6 : L + 2.8;
  return roofAt(z) - 0.05;
}

export const LAKEGATE = {
  id: ID, name: 'The Lake Gate’s watch', within: 'Within the Lake Gate',
  get door() { const p = PLAN.lakeGate; return { x: p.x - 4.1, z: p.z + GR.door, y: p.y + 0.05, yaw: -PI / 2 }; }, get spot() { const p = PLAN.lakeGate; return { x: p.x - 4.4, z: p.z + GR.door, r: 1.6 }; },
  enter: 'Go in: the guardroom', street: 'The Lake Gate',
  stand: [GR.x1 - 1.0, GR.door, PI / 2, 0], leave: { x: GR.x1 - 0.7, z: GR.door, r: 1.4 }, sun: true, air: 0.45, build,
  roof: (x, z) => ceiling(x, z, G.player ? G.player.pos.y : 0),
  light: { day: { amb: [0.62, 0.62, 0.62], ambI: 0.58, gnd: [0.3, 0.24, 0.17], fog: [0.07, 0.064, 0.054], fogD: 0.004, keyI: 0.45, sunI: 13, fill: 0.4 }, night: { amb: [0.5, 0.4, 0.34], ambI: 0.42, gnd: [0.24, 0.15, 0.08], fog: [0.03, 0.02, 0.012], fogD: 0.006, keyI: 0.28, fill: 0.42 } },
  plan: [[GR.x0, GR.z0, GR.x1, GR.z1], [WT.x - 4.6, -4.6, WT.x + 4.6, 4.6], [-7.6, -8, 7.6, 3.4], [ET.x - 4.6, -4.6, ET.x + 4.6, 4.6]],
  tick(p, dt, room) { const q = G.camera.position; if (!G.cam.cut) for (const T of [WT, ET]) { if (!inWest(p.pos.x, p.pos.z, 4.9) && T === WT) continue; if (!inEast(p.pos.x, p.pos.z, 4.9) && T === ET) continue; const d = Math.hypot(q.x - T.x, q.z - T.z), m = T.r - 0.3; if (d > m) { q.x = T.x + (q.x - T.x) * m / d; q.z = T.z + (q.z - T.z) * m / d; } } under(p, this.roof); if (room.out) room.out.tick(p, dt); },
  /* the way in from above: at the same two doors, from outside (their leaves are drawn in `ironhaven-wall.js`) */
  outside() {
    const p = PLAN.lakeGate, wo = pt(WT, 4.0, 225), wd = pt(WT, 3.7, 225), into = (id, x, z, y, label, to) => ({ id: ID + ':' + id, zone: 'ironhaven', x: p.x + x, z: p.z + z, y: p.y + y, r: 1.5, label, door: true, act: (q, play) => play.enterZone(ID, { x: to[0], z: to[1], y: to[2], yaw: to[3], name: LAKEGATE.name }) });
    const top = pt(WT, 3.7, 0); G.emit('built', 'ironhaven', { spots: [into('walk:in', wo[0], wo[1], WALK, 'Go in: the gate’s stair', [wd[0], wd[1], WALK, 45 * D2R + PI]), into('top:in', WT.x, 4.3, LG_TOP, 'Go in: the gate’s stair', [top[0], top[1], TOP, 0])] });
  },
  jumps: ({ leaper, S }) => ({
    'ironhaven-lakegate-inside': { name: 'Ironhaven: inside the Lake Gate', what: 'the great room over the arch of the city’s main gate, mid-morning: two iron drums, their chains, and the wheel that lets the gate’s iron grille down and winds it up again. Holes in the floor look down on the road. Stairs go down to the guardroom and the street, and up to a gallery, a lookout and the tower’s top', hour: 10.2, zone: ID, say: 'The great wheel works the gate. The stair is through the arch behind you.', at: [-2, -4.3, -2.1], y: F, setup() {} },
    'ironhaven-lakegate-top': { name: 'Ironhaven: the top of the gate’s stair', what: 'the last turn of the stair inside the city’s main gate, late afternoon. The door ahead opens on the tower’s top, over the lake. You can glide', hour: 16.4, zone: ID, say: 'The door opens on the tower’s top. You can glide from there.', at: [pt(WT, 3.7, 340)[0], pt(WT, 3.7, 340)[1], PI + 0.6], y: TOP, setup() { leaper(200); S.c.glide = true; } },
  }),
};
