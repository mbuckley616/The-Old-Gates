/* The Gilded Coast, piece 8: the two quays and the bluff behind them (Session 3725). Everything is laid to two lines sought on the
   river's own edge: the quay's, 1 m in from the water, and the bluff's wall, 33.6 m in, straight between `KNOTS` so that a stair
   stands square to it. The land behind the wall is drawn up steep (`ground`), so that it never leans out through it, and
   the walk along the bluff's top is a floor over it */
import { SURF as S } from './kit.js';
import * as L from './coast-plan.js';
import { C, G4, Pal, OX, OZ } from './coast-palace-draw.js';
import { awning, hull, table, crate, basket, barrel, pot, fish, fruit, WARES, HUES } from './coast-river-market.js';
import { pave } from './coast-paving.js';
import { near } from './coast-river-raft.js';
import { STAIRS, WELL, Q, T, flight, net, ivy } from './coast-river-stairs.js';

const { hypot, atan2, cos, sin, min, max, abs, PI, round } = Math, UP = [0, 1, 0], sat = (v) => min(1, max(0, v)), smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const WALL = 33.6, KNOTS = { '-1': [120, 174, 180, 204, 228, 272, 288, 304, 320, 370, 384, 400], 1: [236, 306, 316, 326, 350, 366, 380, 394.4] };
/* the z where the bank at x is `d` metres from the river's edge; `dir` -1 the north bank, 1 the south */
const kept = new Map();
export function zAt(x, dir, d) { const k = x + ',' + dir + ',' + d; if (kept.has(k)) return kept.get(k); let a = -165, b = a; while (L.riverD(x, b) < d && abs(b) < 600) { a = b; b += dir * 2; } for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (L.riverD(x, m) < d) a = m; else b = m; } kept.set(k, b); return b; }
/* the frame of a stretch of wall: its middle, its turn (its own +z looks at the river) and half its length */
export function chord(x0, x1, dir, d = WALL) { const z0 = zAt(x0, dir, d), z1 = zAt(x1, dir, d), t = Math.atan((z1 - z0) / (x1 - x0)); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: dir < 0 ? -t : PI - t, half: hypot(x1 - x0, z1 - z0) / 2, dir }; }
const into = (F, x, z) => { const c = cos(F.yaw), s = sin(F.yaw), dx = x - F.x, dz = z - F.z; return [dx * c - dz * s, dx * s + dz * c]; };

/* the bluff drawn up: level behind the quay to 35 m from the water, up in 4 m to a little under the walk, and level with the city by 46 */
const SIDE = 394, RISE = [[-14, 3.4], [-9, 5], [-6, 8], [-2, 15], [2, 24], [6, 32], [10, 36], [15, 36]];   /* where the palace's own rock comes down to the south quay, walled off beside it */
let well = null;
export function ground(x, z, h) {
  const dir = z < -165 ? -1 : 1, d = L.riverD(x, z); if (d > -8 && d < 9) return min(h, 2.95 - 0.8 * smooth(9, 5, d) - 6 * smooth(4.6, 2.2, d));   /* the quay's own wall stands here, over the water. It sinks away gently first: a body is held by land that climbs steep within 0.6 m under its floor */
  const w = dir < 0 ? smooth(112, 119, x) : smooth(228, 235, x); if (w <= 0) return h; if (d > 52 || d < 20 && dir < 0) return h;
  if (dir < 0 && x > 176 && x < 208) { if (!well) well = chord(...STAIRS.rock.x, -1); const q = into(well, x, z); if (abs(q[0]) < 8.6 && q[1] > WELL.z0 - 6) return 2.9; }
  if (dir > 0 && x > SIDE + 0.5) return h; if (d < 33) return min(h, 3); if (d > 46) return h; const y = L.H.quay + 32.4 * smooth(35, 39, d) + 0.6 * smooth(41, 46, d); return h + (y - h) * w;
}

/* a `Pal` that is moved from one frame to the next, all into one mesh */
export class Bank extends Pal {
  constructor(fine, zone) { super(fine, zone, 3725); this.real = this.zone; this.F = { x: OX, z: OZ, yaw: 0 }; this.place(OX, OZ, 0); }
  place(x, z, yaw) { this.F = { x, z, yaw }; this.M.at(x, 0, z, yaw); if (this.real) this.zone = near(this.real, x, z, yaw); return this; }
  /* a place of this frame in the region's x and z */
  out2(u, v) { const { x, z, yaw } = this.F, c = cos(yaw), s = sin(yaw); return [x + u * c + v * s, z - u * s + v * c]; }
  lamp(...a) { const n = this.lit.length; super.lamp(...a); for (const l of this.lit.slice(n)) { const { x, z, yaw } = this.F, c = cos(yaw), s = sin(yaw), u = l[0] - OX, v = l[2] - OZ; l[0] = x + u * c + v * s; l[2] = z - u * s + v * c; } return this; }
}

/* the quay: its paving, the wall it ends in, and the walk at the bluff's foot */
export function paving(B, g, zone) {   /* along the edge, over ground that falls away, a strip of slabs of its own; behind it the city's paving (coast-paving.js), wet by the water */
  /* it begins well under the coping: that is laid in lengths twice as long, and from 1.4 m the water showed between the two in the middle of a bend (Session 3763) */
  const ways = []; B.place(0, 0, 0); for (const [dir, x0, x1] of [[-1, 112, 480], [1, 230, 404]]) {
    const n = Math.ceil((x1 - x0) / 8), X = (i) => x0 + ((x1 - x0) * i) / n, y = Q, D = 9.4, far = (x) => (x > 400 ? 26 : dir > 0 && x > 394.4 ? D : WALL + 0.4); B.ink(C.pave, S.slab, 0.03);
    for (const i of G4(n)) { const a = X(i), b = X(i + 1); B.qn([a, y, zAt(a, dir, 1.05)], [b, y, zAt(b, dir, 1.05)], [b, y, zAt(b, dir, D)], [a, y, zAt(a, dir, D)], UP); }
    /* in lengths of 40 m or so: each a strip along the bank, and all of them one mesh */
    const E = dir > 0 ? 394 : x1, m = Math.ceil((E - x0) / 8), P = (i) => x0 + ((E - x0) * i) / m, poly = []; for (const i of G4(m + 1)) poly.push([P(i), zAt(P(i), dir, D - 0.1)]); for (const i of G4(m + 1)) { const x = P(m - i); poly.push([x, zAt(x, dir, far(x))]); } ways.push({ poly, kind: 'slab', wet: (x, z) => 0.7 * smooth(26, 8, L.riverD(x, z)) });
  }
  pave(g, zone, { id: 'river:quay', up: Q - 3, ways });
}
export function quays(B) {
  for (const [dir, x0, x1] of [[-1, 112, 480], [1, 230, 404]]) { const n = Math.ceil((x1 - x0) / 16); for (const i of G4(n)) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, F = chord(a, b, dir, 0.6), h = F.half; B.place(F.x, F.z, F.yaw); const W = B.face('s', 0); B.k = 1;
    B.wall(C.dark); B.fq(W, -h, h, -5, 0.5, 0, 0.55, 0.7); B.fq(W, -h, h, 0.5, 2.7, 0, 0.75, 1); B.dress(); B.out(W, -h - 0.1, h + 0.1, 2.7, 3.24, 0.16, -1.1, false); B.hard(-h, h, -6, 3.2, -1.1, 0); B.floor(-h - 0.8, h + 0.8, -9.5, -1, Q); B.floor(-h - 0.1, h + 0.1, -1.1, 0.16, 3.24);   /* run on past their ends: where the bank bends away the lengths part at the back, by 0.74 m at most (Session 3735) */
    if (!B.fine) continue; for (const t of [-0.5, 0.5]) { B.ink(C.iron).M.drum(t * h * 1.5, 3.2, -0.6, 0.16, 0.13, 0.5, 8, false).drum(t * h * 1.5, 3.7, -0.6, 0.13, 0.24, 0.16, 8, true); B.post(t * h * 1.5, -0.6, 0.22, 3.2, 3.9); }   /* bollards */
    for (const t of [-0.8, -0.27, 0.27, 0.8]) ringAt(B, t * h, 1.7, 0.02); B.ink(0x57402a, S.wood, 0.1); for (const t of [-0.65, 0, 0.65]) B.bx(t * h - 0.14, t * h + 0.14, -1, 2.9, 0, 0.22, 'nb'); } }
  /* steps down into the water, alongside: whoever fell in walks out */
  for (const [x, dir, s] of [[142, -1, 1], [212, -1, 1], [282, -1, -1], [368, -1, 1], [250, 1, 1], [316, 1, -1], [380, 1, 1]]) { const F = chord(x - 6, x + 6, dir, 0.6); B.place(F.x, F.z, F.yaw); flight(B, 'x', -s * 4.4, s * 5.4, Q + 0.1, -2.1, 0, 2, { base: -5, side: C.dark }); B.wall(C.dark).bx(min(-s * 4.4, -s * 6), max(-s * 4.4, -s * 6), -5, Q + 0.1, 0, 2, 'nb', true); }
}
function ringAt(B, x, y, z) { B.ink(C.iron); const r = 0.2, N = 8; for (const i of G4(N)) { const a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI, P = (t, k) => [x + sin(t) * (r + k), y - 0.2 + cos(t) * (r + k), z + 0.06]; B.qn(P(a, -0.03), P(b, -0.03), P(b, 0.03), P(a, 0.03), [0, 0, 1]); } B.bx(x - 0.05, x + 0.05, y - 0.02, y + 0.08, z, z + 0.1, 'n'); }

/* the bluff's wall, and the walk along its top */
export function bluff(B) {
  for (const dir of [-1, 1]) { const K = KNOTS[dir]; for (let i = 0; i + 1 < K.length; i++) {
    const F = chord(K[i], K[i + 1], dir), h = F.half + 0.12, st = Object.values(STAIRS).find((s) => s.dir === dir && s.x[0] === K[i]), isRock = st === STAIRS.rock; B.place(F.x, F.z, F.yaw); const W = B.face('s', 0), base = 2.6; B.k = 0.96;
    const door = isRock ? [{ c: 0, w: 2.6, y0: base, y1: Q + 3.4, kind: 'open', dep: 0 }, { c: 0, w: 2.4, y0: 21, y1: 25.6, kind: 'win', dep: 0.6 }].slice(0, 1) : [];
    B.front(W, -h, h, base, 12.4, door, { hex: C.dark }); B.front(W, -h, h, 12.4, 25, [], { hex: C.stone, surf: S.slab }); B.front(W, -h, h, 25, T, [], { hex: C.stone, surf: S.slab }); B.band(W, -h, h, 12.2, 0.6, 0.3); B.band(W, -h, h, 24.8, 0.5, 0.25);
    if (!isRock) B.hard(-h, h, 0, T - 0.05, -1.4, 0);
    if (!st) dressed(B, W, h, i + (dir > 0 ? 20 : 0)); else if (isRock) for (const s of [-1, 1]) { B.wall(C.stone); buttress(B, s * 9.6); } else for (const s of [-1, 1]) { if (st === STAIRS.crooked || st === STAIRS.tower) buttress(B, s * (h - 1.6)); }
    /* the parapet, open where a stair comes up; and the walk */
    let a = -h; for (const [g0, g1] of [...(st ? st.gap : []), [h, h]]) { if (g0 - a > 0.6) B.rail([a, T, 0], [g0, T, 0], 1.05, { bay: 3.4 }); a = g1; }
    B.dress(); B.k = 1; B.out(W, -h, h, T - 0.7, T, 0.45, 0, false);
    const strip = (x0, x1, z0, z1) => { B.wall(C.pave); B.qn([x0, T + 0.03, z0], [x1, T + 0.03, z0], [x1, T + 0.03, z1], [x0, T + 0.03, z1], UP); B.floor(x0, x1, z0, z1, T + 0.03); };
    if (isRock) { const { x0, x1, z0, z1 } = WELL; strip(-h, x0, -21, 0); strip(x1, h, -21, 0); strip(x0, x1, -21, z0); strip(x0, x1, z1, 0); } else strip(-h, h, -13.4, 0);
    if (B.fine && !st) { const n = max(1, round(h / 6)); for (const j of G4(n)) { const x = -h + ((j + 0.5) * 2 * h) / n; B.lamp(x, T + 2.9, -1.2, 0, 1.0); B.ink(C.iron).bx(x - 0.06, x + 0.06, T, T + 2.5, -1.26, -1.14); B.post(x, -1.2, 0.12, T, T + 2.8); } }
  } }
}
/* the wall across the end of the south quay, up beside the palace: its top climbs with the rock behind it */
export function side(B) {
  B.place(SIDE, 0, 0); B.k = 0.9; for (let i = 0; i + 1 < RISE.length; i++) { const [z0, y0] = RISE[i], [z1, y1] = RISE[i + 1], n = 4; B.wall(C.stone); B.qn([0, 2.6, z0], [0, 2.6, z1], [0, y1, z1], [0, y0, z0], [-1, 0, 0]); B.dress(); B.qn([-0.3, y0 + 0.3, z0], [-0.3, y1 + 0.3, z1], [1.2, y1 + 0.3, z1], [1.2, y0 + 0.3, z0], [0, 1, 0]); B.qn([-0.3, y0 - 0.3, z0], [-0.3, y1 - 0.3, z1], [-0.3, y1 + 0.3, z1], [-0.3, y0 + 0.3, z0], [-1, 0, 0]); for (const j of G4(n)) { const a = z0 + ((z1 - z0) * j) / n, b = z0 + ((z1 - z0) * (j + 1)) / n, y = y0 + ((y1 - y0) * (j + 0.5)) / n; B.hard(0, 1.2, 0, y + 0.3, a, b); B.floor(-0.3, 1.2, a, b, y + 0.3); } } B.wall(C.stone); B.qn([0, 2.6, -14], [1.2, 2.6, -14], [1.2, 3.7, -14], [0, 3.7, -14], [0, 0, -1]);
  B.k = 1;
}
function buttress(B, x) { for (const [y0, y1, d, w] of [[2.6, 13, 2.0, 1.5], [13, 25.4, 1.4, 1.3], [25.4, 33.4, 0.8, 1.1]]) { B.wall(C.stone).bx(x - w, x + w, y0, y1, 0, d, 'ntb', false); B.dress(); B.qn([x - w, y1, d], [x + w, y1, d], [x + w, y1 + 1.2, 0.1], [x - w, y1 + 1.2, 0.1], [0, 1, 0.6]); B.hard(x - w, x + w, y0, y1 + 0.4, 0, d); B.floor(x - w, x + w, 0, d, y1 + 0.4); } }
/* a stretch with no stair: buttresses, and between them the doors of old storehouses under great blind arches; a few windows of
   rooms in the rock above, and what grows out of the joints */
function dressed(B, W, h, seed) {
  const n = max(1, round(h / 5.2)), p = (2 * h) / n; for (const j of G4(n + 1)) if (j && j < n || h > 6) buttress(B, max(-h + 1.5, min(h - 1.5, -h + j * p)));
  for (const j of G4(n)) { const c = -h + (j + 0.5) * p, w = min(5.4, p - 4), H = { c, w, y0: Q, y1: Q + 7.2 }; if (w < 2.4) continue; B.k = 0.7; B.ink(C.dark, S.slab, 0.03); B.shape(W, [[c - w / 2, Q], [c + w / 2, Q], [c + w / 2, H.y1 - w / 2], ...B.curve(H, 8).slice(1, -1).reverse(), [c - w / 2, H.y1 - w / 2]], 0.03, 0.62); B.k = 1; B.ring(W, H, 8, 0.45, 0.3); if (!B.fine) continue;
    B.ink([0x6a4a2e, 0x3f5f56, 0x6d2a24][(seed + j) % 3], S.wood, 0.08); B.fq(W, c - w * 0.32, c + w * 0.32, Q, Q + 3.3, 0.08); B.ink(C.iron); for (const y of [0.6, 1.7, 2.8]) B.out(W, c - w * 0.32, c + w * 0.32, Q + y, Q + y + 0.12, 0.13, 0.06, false); B.lamp(c, Q + 4.4, 0.5, 0, 0.8); B.ink(C.iron).bx(c - 0.04, c + 0.04, Q + 4.75, Q + 4.85, 0, 0.55);
    if ((seed + j) % 2) B.front(W, c - 1.6, c + 1.6, 15, 21.6, [{ c, w: 1.5, y0: 16.4, y1: 19.6, dep: 0.4 }], { hex: C.stone, surf: S.slab }); }
  for (const i of G4(round(h * 0.45))) { const r = sin((i + 1) * 57.3 + seed * 11.9) * 43758.5, q = r - Math.floor(r); ivy(B, -h + 1.2 + q * (2 * h - 2.4), [35, 24.6, 12, 30][i % 4], 0.02, 1.6 + (i % 3), 2.5 + ((i * 5) % 7), i + seed * 9); }
}

/* what stands on the quays: cranes, nets drying, casks and bales */
export function gear(B, x, d, dir, draw, turn = 0) { const F = chord(x - 4, x + 4, dir, d); B.place(F.x, F.z, F.yaw + turn); draw(B); }
export function crane(B) {   /* its own +z is the water: a post, a great wheel to walk in, and an arm out over the edge */
  B.wall(C.stone).bx(-1.9, 1.9, 2.9, Q + 1, -3, 1.2, 'b', true); B.ink(C.wood, S.wood, 0.1); const y = Q + 1; B.bx(-0.28, 0.28, y, y + 7, -0.9, -0.34, 'b'); B.hard(-0.28, 0.28, y, y + 7, -0.9, -0.34);
  const beam = (a, b, w) => { const l = hypot(b[1] - a[1], b[2] - a[2]), ny = -(b[2] - a[2]) / l * w, nz = (b[1] - a[1]) / l * w; for (const s of [-1, 1]) B.qn([s * w, a[1] - ny, a[2] - nz], [s * w, b[1] - ny, b[2] - nz], [s * w, b[1] + ny, b[2] + nz], [s * w, a[1] + ny, a[2] + nz], [s, 0, 0]); for (const s of [-1, 1]) B.qn([-w, a[1] + s * ny, a[2] + s * nz], [w, a[1] + s * ny, a[2] + s * nz], [w, b[1] + s * ny, b[2] + s * nz], [-w, b[1] + s * ny, b[2] + s * nz], [0, s * ny, s * nz]); };
  beam([0, y + 6.4, -3.4], [0, y + 8.6, 6.6], 0.17); beam([0, y + 3.2, -0.5], [0, y + 7.6, 2.6], 0.13); B.ink(0xb59b6b, S.cloth); B.bx(-0.03, 0.03, Q + 2.0, y + 8.4, 6.32, 6.38, 'tb'); B.ink(0xcdbb94, S.cloth, 0.05).bx(-0.6, 0.6, Q + 0.9, Q + 2.0, 5.8, 6.9); B.hard(-0.6, 0.6, Q + 0.9, Q + 2.0, 5.8, 6.9); B.floor(-0.6, 0.6, 5.8, 6.9, Q + 2.0);
  B.ink(C.wood, S.wood, 0.1); const N = 16, r = 1.9, cy = y + 2.1, cz = -2.4; for (const i of G4(N)) { const a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI, P = (t, x, k) => [x, cy + cos(t) * k, cz + sin(t) * k]; for (const s of [-1, 1]) { B.qn(P(a, s * 0.75, r), P(b, s * 0.75, r), P(b, s * 0.75, r - 0.25), P(a, s * 0.75, r - 0.25), [s, 0, 0]); } B.qn(P(a, -0.75, r), P(b, -0.75, r), P(b, 0.75, r), P(a, 0.75, r), [0, cos(a), sin(a)]); B.qn(P(a, -0.75, r - 0.06), P(b, -0.75, r - 0.06), P(b, 0.75, r - 0.06), P(a, 0.75, r - 0.06), [0, -cos(a), -sin(a)], 0.6); } B.hard(-0.8, 0.8, y, y + 4, -4.2, -0.9);
}
export function nets(B) { B.ink(C.wood, S.wood, 0.1); for (const x of [-3.4, 0, 3.4]) { B.M.drum(x, Q, 0, 0.09, 0.07, 2.5, 6, true); B.post(x, 0, 0.12, Q, Q + 2.5); } B.bx(-3.4, 3.4, Q + 2.34, Q + 2.42, -0.04, 0.04); net(B, [-3.2, Q + 2.35, 0.08], [-0.2, Q + 2.35, 0.08], 1.9); net(B, [0.3, Q + 2.35, -0.08], [3.2, Q + 2.35, -0.08], 1.7); }
export function goods(B, seed = 0) {   /* casks, bales and crates, stacked as they came off a boat */
  for (const i of G4(5)) { const x = -2.4 + i * 0.86, z = i % 2 ? 0.5 : -0.1; B.ink([0x8a6540, 0x7a5636][i % 2], S.wood, 0.08); B.M.drum(x, Q, z, 0.32, 0.4, 0.48, 9, false).drum(x, Q + 0.48, z, 0.4, 0.32, 0.48, 9, true); B.post(x, z, 0.39, Q, Q + 0.96); B.floor(x - 0.28, x + 0.28, z - 0.28, z + 0.28, Q + 0.96); }
  for (const [x, z, a, h] of [[2.6, 0, 0.75, 1.1], [4.1, 0.2, 0.65, 0.9], [2.9, 0.1, 0.5, 1.9]]) { const y0 = h > 1.5 ? Q + 1.1 : Q; B.ink([0x94704a, 0xcdbb94][(seed + round(x)) % 2], S.wood, 0.08).bx(x - a, x + a, y0, Q + h, z - a, z + a, 'b', true); }
}
/* a gangway from the quay down to the market */
export function gangway(B, x, to) {
  const z0 = zAt(x, -1, 0.6), L0 = to - z0; B.place(x, z0, 0); const n = 14; for (const i of G4(n)) { const t0 = i / n, t1 = (i + 0.94) / n, y = (t) => 3.2 - 2.5 * t; B.ink([0x8a6540, 0x7a5636, 0x94704a][i % 3], S.wood, 0.1); B.qn([-1.1, y(t0), t0 * L0], [1.1, y(t0), t0 * L0], [1.1, y(t1), t1 * L0], [-1.1, y(t1), t1 * L0], UP); B.qn([-1.1, y(t0) - 0.08, t0 * L0], [1.1, y(t0) - 0.08, t0 * L0], [1.1, y(t1) - 0.08, t1 * L0], [-1.1, y(t1) - 0.08, t1 * L0], [0, -1, 0], 0.6); }
  B.floor(-1.15, 1.15, -0.3, L0, (_, z) => 3.24 - 2.5 * sat(z / L0)); for (const s of [-1, 1]) for (const t of [0.05, 0.5, 0.96]) { const y = 3.2 - 2.5 * t; B.ink(0x5a4229, S.wood, 0.1); B.M.drum(s * 1.2, -4, t * L0, 0.13, 0.11, y + 5.1, 6, true); B.post(s * 1.25, t * L0, 0.14, -4, y + 1.1); }
  B.ink(0xb59b6b, S.cloth); for (const s of [-1, 1]) for (const [a, b] of [[0.05, 0.5], [0.5, 0.96]]) { const P = (t, e) => [s * 1.2, 3.2 - 2.5 * t + 0.95 + e, t * L0]; for (const q of [-1, 1]) B.qn(P(a, -0.03), P(b, -0.03), P(b, 0.03), P(a, 0.03), [q, 0, 0]); }
}
/* the way on under the palace: its last pier stands out past the quay on either bank, so a gallery of planks goes round it on posts */
export function gallery(B, dir) {
  B.place(0, 0, 0); const q = (d) => -165 + dir * d, lay = (x0, x1, a, b) => { const z0 = min(a, b), z1 = max(a, b), X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, n = round(L / 0.55), y = 3.22; for (const i of G4(n)) { const u = i / n, v = (i + 0.95) / n; B.ink([0x8a6540, 0x7a5636, 0x94704a, 0x6d4c30][(i * 7) % 4], S.wood, 0.1); if (X) B.bx(x0 + u * L, x0 + v * L, y - 0.08, y, z0, z1, ''); else B.bx(x0, x1, y - 0.08, y, z0 + u * L, z0 + v * L, ''); } B.ink(0x5a4229, S.wood, 0.06); if (X) for (const z of [z0 + 0.2, z1 - 0.2]) B.bx(x0, x1, y - 0.38, y - 0.08, z - 0.1, z + 0.1); else for (const x of [x0 + 0.2, x1 - 0.2]) B.bx(x - 0.1, x + 0.1, y - 0.38, y - 0.08, z0, z1); if (B.real) { B.real.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y); } };
  const out = q(143.7), wall = q(146.4), W = 400.8, E = 459.2; lay(W - 0.05, E + 0.05, wall, out); lay(W - 3, W, zAt(W - 1.5, dir, 1.4), out); lay(E, E + 3, zAt(E + 1.5, dir, dir > 0 ? 7 : 1.4), out);
  for (let x = W; x <= E + 0.1; x += 5.84) { const z = out - dir * -0.12; B.ink(0x5a4229, S.wood, 0.1); B.M.drum(x, -4, z, 0.14, 0.12, 8.3, 6, true); if (B.real) B.real.circle(x, z, 0.15, -4, 4.3); if (B.fine && x < E - 1) { B.ink(0xb59b6b, S.cloth); for (const e of [0.45, 0.95]) for (const s of [-1, 1]) B.qn([x, 3.2 + e - 0.03, z], [x + 5.84, 3.2 + e - 0.03, z], [x + 5.84, 3.2 + e + 0.03, z], [x, 3.2 + e + 0.03, z], [0, 0, s]); } }
  for (const x of [W + 9, 430, E - 9]) { B.ink(C.iron).bx(x - 0.04, x + 0.04, 6.3, 6.4, min(wall, wall - dir * 0.9), max(wall, wall - dir * 0.9)); B.F = { x: 0, z: 0, yaw: 0 }; B.lamp(x, 5.7, wall - dir * 0.7, 0.4, 1.1); }
}

/* ---- what goes on along the quay: a few places thick with it, and open stone between them. Each in a frame whose +z is the river ---- */
/* a cat, asleep or sitting */
export function cat(B, x, y, z, hex, up = false) { if (!B.fine) return; B.ink(hex, S.plain, 0.06); if (up) { B.M.drum(x, y, z, 0.13, 0.08, 0.3, 7, true).drum(x, y + 0.28, z + 0.04, 0.09, 0.07, 0.13, 7, true); for (const s of [-1, 1]) B.qn([x + s * 0.02, y + 0.4, z + 0.04], [x + s * 0.09, y + 0.39, z + 0.04], [x + s * 0.07, y + 0.49, z + 0.04], null, [0, 0, 1]), B.qn([x + s * 0.02, y + 0.4, z + 0.03], [x + s * 0.09, y + 0.39, z + 0.03], [x + s * 0.07, y + 0.49, z + 0.03], null, [0, 0, -1]); B.bx(x + 0.08, x + 0.36, y, y + 0.05, z - 0.12, z - 0.06, 'b'); } else { B.M.drum(x, y, z, 0.24, 0.17, 0.15, 9, true).drum(x + 0.17, y + 0.05, z + 0.1, 0.08, 0.06, 0.12, 7, true); B.bx(x - 0.2, x + 0.14, y, y + 0.05, z + 0.18, z + 0.24, 'b'); } }
/* a boat hauled up on two baulks, keel to the sky, half of her tarred; the pot stands on its fire beside her */
export function tarring(B, y = Q) {
  const N = 9, hz = 3.1, hx = 1.05, W = (t) => hx * Math.pow(max(0, 1 - Math.pow(abs(t), 2.6)), 0.7), R = (i) => { const t = -1 + (2 * i) / N, w = W(t); return [[-w, y + 0.55 - 0.12 * t * t, t * hz], [-w * 0.8, y + 1.0, t * hz * 0.98], [-0.06, y + 1.28 - 0.1 * t * t, t * hz * 0.95], [0.06, y + 1.28 - 0.1 * t * t, t * hz * 0.95], [w * 0.8, y + 1.0, t * hz * 0.98], [w, y + 0.55 - 0.12 * t * t, t * hz]]; };
  for (const i of G4(N)) { const a = R(i), b = R(i + 1); for (const k of G4(5)) { B.ink(i < 5 ? 0x2b2622 : 0x8a6540, i < 5 ? S.plain : S.wood, 0.08); B.qn(a[k], b[k], b[k + 1], a[k + 1], [[-1, 0.3, 0], [-0.4, 1, 0], [0, 1, 0], [0.4, 1, 0], [1, 0.3, 0]][k]); } B.ink(0x3a2b1e, S.wood); B.qn(a[0], b[0], b[5], a[5], [0, -1, 0], 0.5); }
  B.ink(0x5a4229, S.wood, 0.1); for (const z of [-1.5, 1.5]) B.bx(-1.3, 1.3, y, y + 0.5, z - 0.14, z + 0.14, 'b', true); B.hard(-0.95, 0.95, y, y + 1.05, -2.6, 2.6); B.floor(-0.8, 0.8, -2.6, 2.6, y + 1.15);
  B.ink(0x55504a, S.stone, 0.1); for (const i of G4(6)) { const a = i * 1.047; B.bx(2.6 + cos(a) * 0.42 - 0.12, 2.6 + cos(a) * 0.42 + 0.12, y, y + 0.2, 0.4 + sin(a) * 0.42 - 0.12, 0.4 + sin(a) * 0.42 + 0.12, 'b'); } B.ink(C.iron); for (const i of G4(3)) { const a = i * 2.09; B.bx(2.6 + cos(a) * 0.3 - 0.03, 2.6 + cos(a) * 0.3 + 0.03, y, y + 0.5, 0.4 + sin(a) * 0.3 - 0.03, 0.4 + sin(a) * 0.3 + 0.03); } B.M.drum(2.6, y + 0.4, 0.4, 0.26, 0.4, 0.4, 9, true); B.ink(0x14110f); B.M.drum(2.6, y + 0.72, 0.4, 0.34, 0.34, 0.1, 9, true); B.post(2.6, 0.4, 0.5, y, y + 0.85);
  barrel(B, 3.5, y, -0.7); basket(B, 2.2, y, -1.6, null); B.ink(C.wood, S.wood); B.bx(1.5, 1.56, y, y + 1.5, 1.9, 1.96);
}
/* a boat up on trestles, right way up and half painted, and the pots she is being painted from */
export function painted(B, hex = 0x2f5f78) { const y = Q; B.ink(0x5a4229, S.wood, 0.1); for (const z of [-1.6, 1.6]) { B.bx(-1.2, 1.2, y + 0.42, y + 0.55, z - 0.1, z + 0.1); for (const x of [-1, 1]) B.bx(x - 0.07, x + 0.07, y, y + 0.42, z - 0.1, z + 0.1, 'tb'); } hull(B, 1.0, 3.0, y + 0.9, hex, null); B.hard(-0.9, 0.9, y, y + 1.3, -2.7, 2.7); B.floor(-0.7, 0.7, -2.6, 2.6, y + 1.3); pot(B, 1.7, y, 0.8, 0.45, hex); pot(B, 2.0, y, 0.3, 0.45, 0xd9c69a); crate(B, -2.0, y, 0.6, 0.45, 0.4, fruit(B, [0x7d5a3a]), 6); }
/* the chandler's: a stall of rope and lamps against the wall, with all that will not go on its counter about it */
export function chandler(B, seed, kind = 'rope') {
  const y = Q; table(B, -2.4, 2.4, -0.5, 0.5, y, 0); WARES[kind](B, -2.4, 2.4, 0, y, -1, seed); awning(B, -2.8, 2.8, -1.9, 1.15, y, 3.0, HUES[seed % 6], 1); B.lamp(2.1, y + 2.0, 0.6, 0.3, 0.8);
  barrel(B, 3.6, y, -0.3); barrel(B, 4.3, y, 0.4); crate(B, -3.8, y, 0.2, 0.5, 0.45, fruit(B, [0x7d8f35]), 12); basket(B, -3.7, y, 1.2, fish(B)); basket(B, -4.5, y, 0.7, null); pot(B, 3.4, y, 0.9, 0.9, 0xb0643a); cat(B, 4.3, y + 0.86, 0.4, 0xc98b4b);
  if (!B.fine) return; B.ink([0x9a2c24, 0xb59b6b][seed % 2], S.cloth, 0.06); for (const i of G4(3)) { B.M.drum(-5.6, y + i * 0.13, -0.5, 0.42 - i * 0.04, 0.42 - i * 0.04, 0.12, 11, true); }
}
/* nets on lines between tall poles, three deep, and the baskets of what came up in them */
export function drying(B) {
  const y = Q; for (const [j, z] of [-2.2, 0, 2.2].entries()) { B.ink(C.wood, S.wood, 0.1); const o = j % 2 ? 0.8 : 0; for (const x of [-3.6 + o, 3.2 + o]) { B.M.drum(x, y, z, 0.1, 0.07, 3.2, 6, true); B.post(x, z, 0.13, y, y + 3.2); } B.ink(0xb59b6b, S.cloth); for (const s of [-1, 1]) B.qn([-3.6 + o, y + 3.0, z], [3.2 + o, y + 3.0, z], [3.2 + o, y + 3.05, z], [-3.6 + o, y + 3.05, z], [0, 0, s]); net(B, [-3.4 + o, y + 3.0, z + 0.05], [-0.4 + o, y + 2.9, z + 0.05], 2.2); net(B, [0.1 + o, y + 2.9, z - 0.05], [3.0 + o, y + 3.0, z - 0.05], 1.9); }
  for (const [x, z] of [[4.9, 0.6], [5.6, -0.1], [5.1, -1.0]]) basket(B, x, y, z, fish(B)); crate(B, 5.2, y, 2.0, 0.5, 0.45, fish(B), 20); cat(B, 4.6, y, 1.4, 0x3a3633, true);
}
/* by a cellar's shut doors: a bench, casks chalked and waiting, a broom, a cat in the warm of the wall */
export function cellar(B, seed) {
  const y = Q; B.ink(C.wood, S.wood, 0.1).bx(-1.2, 1.2, y + 0.42, y + 0.5, -0.25, 0.25); for (const x of [-1, 1]) B.bx(x - 0.07, x + 0.07, y, y + 0.42, -0.2, 0.2, 'tb'); B.hard(-1.2, 1.2, y, y + 0.5, -0.25, 0.25); B.floor(-1.2, 1.2, -0.25, 0.25, y + 0.5); cat(B, seed % 2 ? -0.6 : 0.5, y + 0.5, 0, [0xc98b4b, 0xd9d2c4, 0x3a3633][seed % 3]);
  for (const [x, z] of [[2.2, 0], [3.0, 0.1], [2.6, 0.75]]) barrel(B, x, y, z); pot(B, -2.0, y, 0.1, 1.1, 0x9d5a34); pot(B, -2.7, y, 0.3, 0.8, 0xc7a06a); B.post(-2.0, 0.1, 0.32, y, y + 0.75); crate(B, -3.8, y, 0.1, 0.5, 0.45, fruit(B, [0x5a2f4c, 0x7d8f35]), 14);
}
/* a net-maker's stage on piles, out past the last raft: a leap from the bow of the barge moored there */
export const STAGE = { x: 473.0, z: -265.7, y: 1.05 };
export function stage(B) {
  const y = STAGE.y, h = 1.45; B.place(STAGE.x, STAGE.z, 0); for (const i of G4(6)) { B.ink([0x8a6540, 0x7a5636, 0x6d4c30][i % 3], S.wood, 0.1).bx(-h + i * (h / 3) + 0.015, -h + (i + 1) * (h / 3) - 0.015, y - 0.1, y, -h, h, ''); } B.hard(-h, h, y - 0.4, y - 0.05, -h, h); B.floor(-h, h, -h, h, y); B.ink(0x4d3825, S.wood); for (const z of [-1.1, 1.1]) B.bx(-h, h, y - 0.35, y - 0.1, z - 0.1, z + 0.1);
  for (const [x, z, t] of [[-h, h, 3.4], [h, h, 3.4], [h, -h, 3.4], [-h, -h, 0.5]]) { B.ink(0x5a4229, S.wood, 0.1); B.M.drum(x, -4, z, 0.16, 0.13, y + 4 + t, 7, true); B.post(x, z, 0.17, -4, y + t); } net(B, [-h, y + 3.2, h], [h, y + 3.2, h], 2.3); net(B, [h, y + 3.2, h], [h, y + 3.2, -h], 2.1); if (B.fine) { B.lamp(h - 0.1, y + 2.2, h - 0.35, 0.8, 0.7); basket(B, -0.9, y, 1.0, fish(B)); }
}
