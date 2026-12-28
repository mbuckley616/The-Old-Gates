/* Ironhaven, piece 9 (Session 3544): the Old Workings and the ore trestle (docs/regions/ironhaven.md, place 7; both names are drafts).
   The mine's bowl (`PLAN.mine`) lies behind a rim of rock 30 m higher than its floor on every side but the track's, so
   the ore cannot leave it level: a winding tower stands in the bowl, 38 m of stair inside it, and the trestle leaves
   its top over the rim's lowest place (due south, 321.6 m), turns on a tower at the mountain's foot and runs straight
   down to the city's west wall, where the Hammers are. It is a way to walk: one floor a straight, a level turning
   place between them. It STOPS at `WORKS.end`, 20 m short of the wall's line, at `WORKS.y.end`: the stretch over the
   wall and inside it is the Hammers' (piece 7) and carries the way on. `WORKS.stop` puts a timber bar across the end.
   Tiers of every leg stand on the same levels (every `tier` metres over the sea), so the long timbers between legs run
   level and what is solid is a box where a timber is drawn. Iron ties are too thin to stop anyone, by intent */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { PLAN } from './ironhaven.js';
import { beam, rod, nearFar } from './ironhaven-outside-kit.js';

const HEAD = [-467, -704], BEND = [-455, -653], END = [-230.1, -415.1];
export const WORKS = { mine: PLAN.mine, head: HEAD, bend: BEND, end: END, y: { foot: PLAN.mine.y, head: 330, bend: 323, end: 278 }, wide: 4.4, tier: 10, span: 14.7, stop: false, near: 240 };
const unit = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [dx / l, dz / l, l]; };
const D1 = unit(HEAD, BEND), D2 = unit(BEND, END), yawOf = (d) => Math.atan2(-d[1], d[0]);
const TIMBER = 0x57483a, PLANK = 0x74675a, BOARD = 0x4a3f35, IRON = 0x27292d, RUST = 0x5c3828, FOOT = 0x5b5754, ORE = 0x61372a;
/* the two straights: from the tower's lip to the turning place, and from it to the end */
const S1 = { a: [HEAD[0] + D1[0] * 5, HEAD[1] + D1[1] * 5], b: [BEND[0] - D1[0] * 3.5, BEND[1] - D1[1] * 3.5], ya: WORKS.y.head, yb: WORKS.y.bend, d: D1 };
const S2 = { a: [BEND[0] + D2[0] * 3.5, BEND[1] + D2[1] * 3.5], b: END, ya: WORKS.y.bend, yb: WORKS.y.end, d: D2 };
for (const s of [S1, S2]) s.len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
export const trestleAt = (s, t) => [s.a[0] + (s.b[0] - s.a[0]) * t, s.ya + (s.yb - s.ya) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
export const STRAIGHTS = [S1, S2];

/* one leg of the trestle: tiers of two posts, each tier wider than the one over it, a cap timber on each level, iron
   ties crossed in each; drawn finely into N and plainly into F. Returns what the long timbers need: its levels */
function bent(N, F, zone, x, z, d, deckY, a0 = 2.0) {
  const nx = -d[1], nz = d[0], yaw = yawOf(d), top = deckY - 0.75, T = WORKS.tier, caps = [];
  let y = top, k = 0, next = Math.floor((top - 2.5) / T) * T, aLast = a0, gLast = [0, 0];
  for (;;) {
    const a = a0 + 1.1 * k, P = [-1, 1].map((s) => [x + nx * a * s, z + nz * a * s]), g = P.map((p) => heightAt(p[0], p[1])), last = next <= Math.max(g[0], g[1]) + 2.5, w = k < 2 ? 0.5 : 0.62;
    const y1 = y - 0.5, lo = P.map((p, i) => (last ? g[i] - 0.8 : next));
    N.ink(TIMBER, SURF.wood, 0.12); beam(N, [x - nx * (a + 0.5), y - 0.25, z - nz * (a + 0.5)], [x + nx * (a + 0.5), y - 0.25, z + nz * (a + 0.5)], 0.5, 0.5);
    if (zone) zone.wall(x - nx * (a + 0.5), z - nz * (a + 0.5), x + nx * (a + 0.5), z + nz * (a + 0.5), 0.5, y - 0.5, y);
    caps.push({ y, a });
    P.forEach((p, i) => {
      if (lo[i] >= y1 - 0.3) return;
      N.ink(TIMBER, SURF.wood, 0.12).box(p[0], (lo[i] + y1) / 2, p[1], w / 2, (y1 - lo[i]) / 2, w / 2, yaw, 0.8, 3);
      if (zone) zone.circle(p[0], p[1], w * 0.6, lo[i], y1);
      if (last) { N.ink(FOOT, SURF.stone, 0.1).box(p[0], g[i] + 0.1, p[1], 0.6, 0.55, 0.6, yaw, 0.8, 2); if (zone) zone.circle(p[0], p[1], 0.7, g[i] - 2, g[i] + 0.65); }
    });
    const bot = Math.max(lo[0], lo[1]) + 0.4;
    if (y1 - bot > 3) { N.ink(IRON, SURF.plain, 0.05); rod(N, [P[0][0], y1 - 0.2, P[0][1]], [P[1][0], bot, P[1][1]], 0.07); rod(N, [P[1][0], y1 - 0.2, P[1][1]], [P[0][0], bot, P[0][1]], 0.07); }
    aLast = a; gLast = lo;
    if (last) break; y = next; next -= T; k++;
  }
  /* far off: two raking legs and a tie at every other level */
  F.ink(TIMBER, SURF.wood, 0.1);
  for (const s of [-1, 1]) beam(F, [x + nx * a0 * s, top, z + nz * a0 * s], [x + nx * aLast * s, gLast[s < 0 ? 0 : 1], z + nz * aLast * s], 0.8, 0.8, { skip: 3 });
  caps.forEach((c, i) => { if (i % 2 === 0) beam(F, [x - nx * (c.a + 0.5), c.y - 0.3, z - nz * (c.a + 0.5)], [x + nx * (c.a + 0.5), c.y - 0.3, z + nz * (c.a + 0.5)], 0.6, 0.6, { skip: 3 }); });
  return { x, z, nx, nz, caps };
}
/* the long timbers between two legs: one each side on every level both stand on */
function girts(N, zone, A, B) {
  for (const ca of A.caps.slice(1)) {
    const cb = B.caps.find((c) => c.y === ca.y && c !== B.caps[0]); if (!cb) continue;
    for (const s of [-1, 1]) {
      const p = [A.x + A.nx * ca.a * s, A.z + A.nz * ca.a * s], q = [B.x + B.nx * cb.a * s, B.z + B.nz * cb.a * s];
      N.ink(TIMBER, SURF.wood, 0.12); beam(N, [p[0], ca.y - 0.25, p[1]], [q[0], ca.y - 0.25, q[1]], 0.4, 0.5, { skip: 0 });
      if (zone) zone.wall(p[0], p[1], q[0], q[1], 0.4, ca.y - 0.5, ca.y);
    }
  }
}
/* the deck from one place on a straight to another: planks on two stringers, a kerb each side, the tubs' rails */
function deck(N, F, a, b, d) {
  const nx = -d[1], nz = d[0], hw = WORKS.wide / 2, off = (p, s, dy = 0) => [p[0] + nx * s, p[1] + dy, p[2] + nz * s], yaw = yawOf(d);
  N.ink(TIMBER, SURF.wood, 0.1); for (const s of [-1.5, 1.5]) beam(N, off(a, s, -0.12), off(b, s, -0.12), 0.45, 0.62, { top: true });
  N.ink(PLANK, SURF.wood, 0.14); beam(N, a, b, WORKS.wide, 0.12, { top: true, lo: 1 });
  N.ink(TIMBER, SURF.wood, 0.1); for (const s of [-hw + 0.13, hw - 0.13]) beam(N, off(a, s, 0.2), off(b, s, 0.2), 0.24, 0.2, { top: true, skip: 2 });
  N.ink(RUST, SURF.plain, 0.1); for (const s of [-0.6, 0.6]) beam(N, off(a, s, 0.13), off(b, s, 0.13), 0.09, 0.09, { top: true, skip: 2 });
  N.ink(BOARD, SURF.wood, 0.15); const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / 2.1));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; N.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.02, a[2] + (b[2] - a[2]) * t, 0.11, 0.035, 0.95, yaw, 1, 2); }
  F.ink(PLANK, SURF.wood, 0.1); beam(F, a, b, WORKS.wide, 0.75, { top: true, lo: 0.8 });
}
/* an ore tub on the rails: iron-bound boards, a heap of ore in it */
function tub(N, zone, x, y, z, yaw) {
  N.ink(BOARD, SURF.wood, 0.12).box(x, y + 0.62, z, 0.85, 0.42, 0.6, yaw, 0.8); N.ink(IRON, SURF.plain, 0.05).box(x, y + 0.14, z, 0.7, 0.14, 0.45, yaw, 1); N.box(x, y + 1.0, z, 0.88, 0.05, 0.63, yaw, 1, 2);
  N.ink(ORE, SURF.plaster, 0.2).drum(x, y + 1.0, z, 0.5, 0.15, 0.28, 6, true, 0.9);
  if (zone) zone.box(x, z, 0.85, 0.6, yaw, y - 0.1, y + 1.05);
}

/* the winding tower in the bowl: six posts, boarded on its long sides, eight flights of stair up the inside, the
   tipping floor on top with the two wheels over it */
function tower(N, F, zone) {
  const d = D1, n = [-d[1], d[0]], yaw = yawOf(d), y0 = WORKS.y.foot, yT = WORKS.y.head, RISE = (yT - y0) / 8;
  const W = (x, z) => [HEAD[0] + x * d[0] + z * n[0], HEAD[1] + x * d[1] + z * n[1]], W3 = (x, y, z) => { const p = W(x, z); return [p[0], y, p[1]]; };
  const wall = (x0, z0, x1, z1, th, ya, yb) => { const a = W(x0, z0), b = W(x1, z1); zone.wall(a[0], a[1], b[0], b[1], th, ya, yb); };
  const floor = (x, z, hx, hz, y) => { const p = W(x, z); return zone.floor(p[0], p[1], hx, hz, yaw, y); };
  /* posts: the corners to the rail's height, the two middle ones on up to carry the wheels */
  for (const [x, z, t] of [[-5, -4, yT + 1.2], [5, -4, yT + 1.2], [-5, 4, yT + 1.2], [5, 4, yT + 1.2], [0, -4, yT + 8.6], [0, 4, yT + 8.6]]) {
    const p = W(x, z); N.ink(TIMBER, SURF.wood, 0.1).box(p[0], (y0 - 1 + t) / 2, p[1], 0.35, (t - y0 + 1) / 2, 0.35, yaw, 0.8, 2); zone.circle(p[0], p[1], 0.42, y0 - 1, t);
  }
  /* the long sides, boarded: weathered planks with a finger between them */
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 19; i++) { const x = -4.5 + i * 0.5; N.ink(BOARD, SURF.wood, 0.3); beam(N, W3(x, y0 - 0.5, sz * 4), W3(x, yT + 1.05, sz * 4), 0.45, 0.08, { yaw, skip: 2, lo: 0.75 }); }
    wall(-5, sz * 4, 5, sz * 4, 0.3, y0 - 1, yT + 1.05);
    N.ink(IRON, SURF.plain, 0.05); for (let i = 1; i <= 8; i++) beam(N, W3(-5, y0 + RISE * i - 0.2, sz * 4.07), W3(5, y0 + RISE * i - 0.2, sz * 4.07), 0.05, 0.3, { skip: 3 });
    N.ink(TIMBER, SURF.wood, 0.1); beam(N, W3(-5, yT + 1.15, sz * 4), W3(5, yT + 1.15, sz * 4), 0.3, 0.2);
  }
  /* the open ends: a timber on each floor's level, iron ties crossed between */
  for (const sx of [-1, 1]) for (let i = 1; i <= 8; i++) {
    const y = y0 + RISE * i; N.ink(TIMBER, SURF.wood, 0.1); beam(N, W3(sx * 5, y - 0.2, -4), W3(sx * 5, y - 0.2, 4), 0.35, 0.4); wall(sx * 5, -4, sx * 5, 4, 0.35, y - 0.4, y);
    if (i > 1 || sx > 0) { N.ink(IRON, SURF.plain, 0.05); rod(N, W3(sx * 5, y - 0.5, -3.7), W3(sx * 5, y - RISE + 1.3, 3.7), 0.06); rod(N, W3(sx * 5, y - 0.5, 3.7), W3(sx * 5, y - RISE + 1.3, -3.7), 0.06); }
  }
  /* the stair: eight flights, up one side and back down the other, a landing at each end */
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? -1 : 1, ya = y0 + RISE * i, yb = ya + RISE, zl = 2.3 * s, p = W(0, zl);
    zone.floor(p[0], p[1], 3.6, 1.3, yaw, (lx) => ya + RISE * (s * lx + 3.6) / 7.2);
    N.ink(PLANK, SURF.wood, 0.14); beam(N, W3(-3.6 * s, ya, zl), W3(3.6 * s, yb, zl), 2.6, 0.14, { top: true, lo: 1 });
    N.ink(BOARD, SURF.wood, 0.15); for (let c = 0; c < 15; c++) { const t = (c + 0.5) / 15, q = W((-3.6 + 7.2 * t) * s, zl); N.box(q[0], ya + RISE * t + 0.04, q[1], 0.05, 0.05, 1.25, yaw, 1, 2); }
    /* the rail on the well's side: drawn along the stair, solid in three steps */
    N.ink(TIMBER, SURF.wood, 0.1); beam(N, W3(-3.6 * s, ya + 1.05, 1.0 * s), W3(3.6 * s, yb + 1.05, 1.0 * s), 0.1, 0.1); beam(N, W3(-3.6 * s, ya + 0.55, 1.0 * s), W3(3.6 * s, yb + 0.55, 1.0 * s), 0.06, 0.06);
    for (let j = 0; j < 3; j++) { wall((-3.6 + 2.4 * j) * s, 1.0 * s, (-3.6 + 2.4 * (j + 1)) * s, 1.0 * s, 0.12, ya + RISE * j / 3, ya + RISE * (j + 1) / 3 + 1.1); const q = W3((-3.6 + 2.4 * j) * s, 0, 1.0 * s); q[1] = ya + RISE * j / 3; beam(N, q, [q[0], q[1] + 1.05, q[2]], 0.1, 0.1, { yaw }); }
    if (i < 7) {
      floor(4.3 * s, 0, 0.7, 3.7, yb); const q = W(4.3 * s, 0);
      N.ink(PLANK, SURF.wood, 0.14).box(q[0], yb - 0.08, q[1], 0.7, 0.08, 3.7, yaw, 1);
      wall(5 * s, -3.7, 5 * s, 3.7, 0.15, yb, yb + 1.1); N.ink(TIMBER, SURF.wood, 0.1); beam(N, W3(4.95 * s, yb + 1.05, -3.7), W3(4.95 * s, yb + 1.05, 3.7), 0.1, 0.1); beam(N, W3(4.95 * s, yb + 0.55, -3.7), W3(4.95 * s, yb + 0.55, 3.7), 0.06, 0.06);
    }
  }
  /* the tipping floor: all of the top but the stair's hatch */
  for (const [x, z, hx, hz] of [[0, 1.5, 5, 2.5], [4.3, -2.5, 0.7, 1.5], [-4.3, -2.5, 0.7, 1.5]]) { floor(x, z, hx, hz, yT); const q = W(x, z); N.ink(PLANK, SURF.wood, 0.14).box(q[0], yT - 0.08, q[1], hx, 0.08, hz, yaw, 1); }
  const rail = (x0, z0, x1, z1) => { wall(x0, z0, x1, z1, 0.15, yT, yT + 1.1); N.ink(TIMBER, SURF.wood, 0.1); beam(N, W3(x0, yT + 1.05, z0), W3(x1, yT + 1.05, z1), 0.1, 0.1); beam(N, W3(x0, yT + 0.55, z0), W3(x1, yT + 0.55, z1), 0.06, 0.06); };
  rail(-5, -4, -5, 4); rail(5, -4, 5, -2.3); rail(5, 2.3, 5, 4); rail(-3.6, -1, 3.6, -1);
  /* the head gear: a raking timber from each corner to the middle posts' heads, an axle between them, two wheels and their ropes down the well */
  N.ink(TIMBER, SURF.wood, 0.1);
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) beam(N, W3(sx * 5, yT + 1.2, sz * 4), W3(0, yT + 8.3, sz * 4), 0.4, 0.4);
  beam(N, W3(0, yT + 8, -4.3), W3(0, yT + 8, 4.3), 0.4, 0.4);
  const wy = Math.atan2(-n[1], n[0]);
  for (const z of [-0.55, 0.55]) {
    const q = W(0, z); N.ink(IRON, SURF.plain, 0.06).log(q[0], yT + 8, q[1], 1.9, 0.09, 14, wy); N.ink(RUST, SURF.plain, 0.08).log(q[0], yT + 8, q[1], 0.35, 0.3, 6, wy);
    N.ink(0x1c1a18, SURF.plain, 0.03); rod(N, W3(1.9, yT + 8, z), W3(1.9, y0, z), 0.035); rod(N, W3(-1.9, yT + 8, z), W3(-1.9, y0, z), 0.035);
  }
  /* far off: its bulk, its head gear and one wheel */
  const c = W(0, 0); F.ink(BOARD, SURF.wood, 0.12).box(c[0], (y0 - 1 + yT + 1) / 2, c[1], 5, (yT + 2 - y0) / 2, 4.05, yaw, 0.75);
  F.ink(TIMBER, SURF.wood, 0.1); for (const sz of [-1, 1]) { for (const sx of [-1, 1]) beam(F, W3(sx * 5, yT + 1.2, sz * 4), W3(0, yT + 8.3, sz * 4), 0.5, 0.5, { skip: 3 }); beam(F, W3(0, yT + 1, sz * 4), W3(0, yT + 8.6, sz * 4), 0.6, 0.6, { yaw, skip: 2 }); }
  F.ink(IRON, SURF.plain, 0.06).log(c[0], yT + 8, c[1], 1.9, 0.5, 8, wy);
  return W;
}
/* what else is in the bowl: the old level's mouth in the west wall, boarded shut; a shed; heaps of ore; tubs; the rails */
function bowl(N, F, zone) {
  const M = PLAN.mine, y = M.y, at = (deg, r) => [M.x + Math.cos(deg * Math.PI / 180) * r, M.z + Math.sin(deg * Math.PI / 180) * r];
  { /* the mouth: a wall of rough stone against the bowl's side, a timber frame in it, boards across */
    const p = at(200, 27.5), f = unit(p, [M.x, M.z]), yaw = Math.atan2(-f[0], -f[1]);
    for (const X of [N, F]) { X.at(p[0], 0, p[1], yaw); X.ink(0x57514d, SURF.stone, 0.1).box(0, y + 2.6, 0.6, 4.6, 3.2, 1.6, 0, 0.8); }
    N.ink(TIMBER, SURF.wood, 0.1).box(-1.9, y + 1.7, -1.05, 0.26, 1.9, 0.26, 0, 0.8).box(1.9, y + 1.7, -1.05, 0.26, 1.9, 0.26, 0, 0.8).box(0, y + 3.75, -1.05, 2.5, 0.28, 0.3, 0, 1);
    N.ink(0x2b2622, SURF.wood, 0.25); for (let i = 0; i < 7; i++) N.box(-1.5 + i * 0.5, y + 1.75, -1.02, 0.23, 1.75, 0.04, 0, 0.8, 3);
    N.ink(BOARD, SURF.wood, 0.1); beam(N, [-1.7, y + 0.7, -1.1], [1.7, y + 2.9, -1.1], 0.3, 0.06); beam(N, [-1.7, y + 2.9, -1.1], [1.7, y + 0.7, -1.1], 0.3, 0.06);
    F.ink(0x241f1c, SURF.plain, 0.05).box(0, y + 1.8, -1.02, 1.9, 1.8, 0.05, 0, 1);
    N.at(0, 0, 0, 0); F.at(0, 0, 0, 0);
    zone.box(p[0] - f[0] * 0.5, p[1] - f[1] * 0.5, 4.6, 1.7, yaw, y - 2, y + 5.8);
    /* the rails from it to the tower's foot */
    const a = [p[0] + f[0] * 1.6, p[1] + f[1] * 1.6], b = [HEAD[0] - D1[0] * 6.5, HEAD[1] - D1[1] * 6.5], d = unit(a, b), nx = -d[1], nz = d[0];
    N.ink(RUST, SURF.plain, 0.1); for (const s of [-0.6, 0.6]) beam(N, [a[0] + nx * s, y + 0.1, a[1] + nz * s], [b[0] + nx * s, y + 0.1, b[1] + nz * s], 0.09, 0.1, { skip: 2 });
    N.ink(BOARD, SURF.wood, 0.15); const n = Math.round(d[2] / 1.4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; N.box(a[0] + (b[0] - a[0]) * t, y + 0.03, a[1] + (b[1] - a[1]) * t, 0.11, 0.04, 0.95, yawOf(d), 1, 2); }
    tub(N, zone, a[0] + (b[0] - a[0]) * 0.35, y + 0.05, a[1] + (b[1] - a[1]) * 0.35, yawOf(d)); tub(N, zone, a[0] + (b[0] - a[0]) * 0.47, y + 0.05, a[1] + (b[1] - a[1]) * 0.47, yawOf(d));
  }
  { /* the shed: boards under a pitched roof you can stand on */
    const p = at(262, 17), f = unit(p, [M.x, M.z]), yaw = Math.atan2(-f[0], -f[1]) + Math.PI / 2, eave = y + 2.9, rise = 1.5, hx = 3.2, hz = 2.3;
    for (const X of [N, F]) { X.ink(BOARD, SURF.wood, 0.18).box(p[0], y + 1.2, p[1], hx, 1.7, hz, yaw, 0.75, 1); X.gable(p[0] + Math.cos(yaw) * hx, eave, p[1] - Math.sin(yaw) * hx, hz, rise, yaw, 1); X.gable(p[0] - Math.cos(yaw) * hx, eave, p[1] + Math.sin(yaw) * hx, hz, rise, yaw, -1); X.ink(0x3b3a3c, SURF.plain, 0.12).roof(p[0], eave, p[1], hx + 0.3, hz + 0.3, rise * (hz + 0.3) / hz, yaw, undefined, 0.12); }
    N.ink(0x241f1c, SURF.wood, 0.1).box(p[0] + f[0] * (hz + 0.02), y + 1.0, p[1] + f[1] * (hz + 0.02), 0.6, 1.0, 0.04, yaw, 1);
    zone.box(p[0], p[1], hx, hz, yaw, y - 2, eave);
    zone.floor(p[0], p[1], hx + 0.3, hz + 0.3, yaw, (lx, lz) => eave + rise * (1 - Math.abs(lz) / hz));
  }
  /* ore, heaped where the tubs were tipped */
  const R = rng('ironhaven:workings:heaps');
  for (const [deg, r, w, h] of [[125, 15, 4.2, 2.4], [148, 19, 3.2, 1.8], [20, 14, 3.6, 2.0], [42, 19, 2.6, 1.5]]) {
    const p = at(deg + R.range(-3, 3), r); for (const X of [N, F]) X.ink(ORE, SURF.plaster, 0.22).drum(p[0], y - 0.2, p[1], w, w * 0.12, h + 0.2, X === N ? 9 : 6, true, 0.75);
    zone.circle(p[0], p[1], w * 0.72, y - 1, y + h * 0.9);
  }
}

export function* buildWorks(g, zone) {
  /* the pieces drawn: the mine (the bowl, the tower, the first straight, the turning place) and the long straight in three */
  const n1 = Math.round(S1.len / WORKS.span), n2 = Math.round(S2.len / WORKS.span), per = Math.ceil(n2 / 3);
  const parts = [0, 1, 2, 3].map((i) => ({ N: new Mesher(35440 + i), F: new Mesher(35450 + i), c: null }));
  const mine = parts[0];
  bowl(mine.N, mine.F, zone); tower(mine.N, mine.F, zone);
  yield; const legs = [];
  /* the first straight */
  let prev = trestleAt(S1, 0);
  for (let i = 1; i <= n1; i++) {
    const p = trestleAt(S1, i / n1); deck(mine.N, mine.F, prev, p, S1.d); prev = p;
    if (i < n1) legs.push(bent(mine.N, mine.F, zone, p[0], p[2], S1.d, p[1]));
  }
  /* the turning place: a level floor on two wide legs, a tub left on it */
  const bis = (() => { const x = D1[0] + D2[0], z = D1[1] + D2[1], l = Math.hypot(x, z); return [x / l, z / l]; })(), yB = WORKS.y.bend, by = yawOf(bis);
  for (const s of [-1, 1]) legs.push(bent(mine.N, mine.F, zone, BEND[0] + bis[0] * 3.2 * s, BEND[1] + bis[1] * 3.2 * s, bis, yB, 3.6));
  mine.N.ink(PLANK, SURF.wood, 0.14).box(BEND[0], yB - 0.06, BEND[1], 4.3, 0.06, 4.3, by, 1); mine.N.ink(TIMBER, SURF.wood, 0.1).box(BEND[0], yB - 0.45, BEND[1], 4.1, 0.3, 4.1, by, 0.85);
  mine.F.ink(PLANK, SURF.wood, 0.1).box(BEND[0], yB - 0.4, BEND[1], 4.3, 0.4, 4.3, by, 0.8);
  zone.floor(BEND[0], BEND[1], 4.3, 4.3, by, yB);
  { const nx = -bis[1], nz = bis[0]; tub(mine.N, zone, BEND[0] + nx * 2.6, yB, BEND[1] + nz * 2.6, by); }
  /* the long straight */
  yield; prev = trestleAt(S2, 0);
  for (let i = 1; i <= n2; i++) {
    const P = parts[1 + Math.min(2, Math.floor((i - 1) / per))], p = trestleAt(S2, i / n2); deck(P.N, P.F, prev, p, S2.d); prev = p;
    const L = bent(P.N, P.F, zone, p[0], p[2], S2.d, p[1]); L.part = P; legs.push(L);
    P.pts = (P.pts || []).concat([p]);
  }
  for (let i = 1; i < legs.length; i++) girts((legs[i].part || mine).N, zone, legs[i - 1], legs[i]);
  /* two tubs left on the rails, and the bar across the end */
  for (const t of [0.31, 0.72]) { const p = trestleAt(S2, t), P = parts[1 + Math.min(2, Math.floor((Math.ceil(t * n2) - 1) / per))]; tub(P.N, zone, p[0], p[1] + 0.05, p[2], yawOf(S2.d)); }
  if (WORKS.stop) {
    const p = trestleAt(S2, 1 - 0.5 / S2.len), nx = -D2[1], nz = D2[0], N = parts[3].N, hw = WORKS.wide / 2;
    N.ink(TIMBER, SURF.wood, 0.1); for (const h of [0.5, 1.05]) beam(N, [p[0] - nx * hw, p[1] + h, p[2] - nz * hw], [p[0] + nx * hw, p[1] + h, p[2] + nz * hw], 0.16, 0.22);
    for (const s of [-1, 1]) N.box(p[0] + nx * (hw - 0.15) * s, p[1] + 0.6, p[2] + nz * (hw - 0.15) * s, 0.13, 0.62, 0.13, yawOf(D2), 0.9);
    zone.wall(p[0] - nx * hw, p[2] - nz * hw, p[0] + nx * hw, p[2] + nz * hw, 0.2, p[1] - 0.2, p[1] + 1.15);
  }
  /* the two floors of the way: each a straight, its height by how far along it */
  for (const s of [S1, S2]) zone.floor((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, s.len / 2 + 0.05, WORKS.wide / 2, yawOf(s.d), (lx) => s.ya + (s.yb - s.ya) * Math.max(0, Math.min(1, (lx + s.len / 2) / s.len)));
  /* drawn: each piece finely within `near` of its middle, plainly beyond */
  const mid = (P) => { const a = P.pts[0], b = P.pts[P.pts.length - 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 15, (a[2] + b[2]) / 2]; };
  yield; const lods = [nearFar(g, 'ironhaven:workings', [(HEAD[0] + BEND[0]) / 2, 310, (HEAD[1] + BEND[1]) / 2], mine.N.mesh('ironhaven:workings:near'), mine.F.mesh('ironhaven:workings:far'), WORKS.near + 40)];
  for (let i = 1; i < 4; i++) { yield; lods.push(nearFar(g, 'ironhaven:trestle:' + i, mid(parts[i]), parts[i].N.mesh('ironhaven:trestle:' + i + ':near'), parts[i].F.mesh('ironhaven:trestle:' + i + ':far'), WORKS.near)); }
  return { lods };
}
