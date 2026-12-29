/* The heights of the Mark: every measured number of the three places, and the ground each needs (Session 4013; piece 11, docs/regions/the-mark-pieces.md). The page: docs/regions/the-mark.md,
   section 5. Numbers and sums alone: nothing here touches the page or asks the baked land.
     FARM    a level place on the loch's south cliff, 92 m up, with rock all round it. Air rises off the water before it, and nothing else goes there
     FALL    a river that came over the north cliff and froze. Eight shelves of ice, a great leap apart; a cave behind it at the fourth; a steep chute of ice beside it to come down by; and
             a path cut in the cliff from its foot back to the top, for whoever has come down and cannot leap
     SLIDE   a slope of loose snow west of the moor, which lets go
   The first two have a frame of their own, for they stand along the loch and not along the map: X metres inward (west) and D metres toward the cliff's inside, from a middle.
   Every number is a first guess */
import { clamp, fbm, lerp, sat, smooth } from '../core/util.js';
import { DIR, STEAD, YAW, off, on, raw } from './mark-plan.js';

/* a frame: `at(X, D)` is the place in x and z, `of(x, z)` the same asked back, `yaw` turns a thing's own x along X and its z along D. `side` 1 where the cliff goes in to the north, -1 to the south */
const frame = (s0, w0, side) => ({ s0, w0, side, yaw: side > 0 ? YAW : YAW + Math.PI, at: (X, D) => on(s0 + X * side, w0 - D * side), of: (x, z) => { const [s, w] = off(x, z); return [(s - s0) * side, (w0 - w) * side]; },
  /* the way a body faces that looks from one place of it to another */
  face(X, D, X2, D2) { const a = this.at(X, D), b = this.at(X2, D2); return Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); } });
const boxOf = (F, X0, X1, D0, D1) => { const P = [F.at(X0, D0), F.at(X1, D0), F.at(X0, D1), F.at(X1, D1)], x = P.map((p) => p[0]), z = P.map((p) => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]; };
const between = (F, X0, X1, D0, D1, y) => ({ box: boxOf(F, X0, X1, D0, D1), y: (x, z, h) => { const [X, D] = F.of(x, z); return X <= X0 || X >= X1 || D <= D0 || D >= D1 ? h : y(X, D, h); } });

/* ---------------- the frozen fall ---------------- */
export const FALL = frame(899, -190, 1);
export const F = {
  foot: 2, top: 90, court: [-27, 17], shore: -15, cliff: 13, lean: 4,                  // the level place at its foot, and the D its cliff stands at
  shelves: 8, x: 7.6, r: 3.1, cave: 4,                                                  // pillars either side of the middle; behind the fourth is the cave
  chute: { x: 25, half: 3, d0: -9, d1: 46, y0: 2.6 },
  path: [[-20, -13, 2], [-46, -7, 15], [-98, 2, 42], [-103, 8, 46], [-97, 14, 49.5], [-56, 26, 72], [-30, 42, 90]],
  room: { half: 4.1, d0: 14, d1: 24.5, high: 4.7 },
};
export const shelfY = (i) => F.foot + (F.top - F.foot) * i / (F.shelves + 1);
export const shelfAt = (i) => [i % 2 ? -F.x : F.x, i === 3 ? 1.2 : 1 + 1.4 * i];   /* the third stands out, so that the leap from it to the fourth goes clear of the ice between */
const chuteY = (D) => lerp(F.chute.y0, F.top + 1, (D - F.chute.d0) / (F.chute.d1 - F.chute.d0));
const LEGS = F.path.slice(1).map((b, i) => [F.path[i], b]), _q = { d: 1e9, y: 0 };
function toPath(X, D) { _q.d = 1e9; for (let i = 0; i < 6; i++) { const [a, b] = LEGS[i], dx = b[0] - a[0], dz = b[1] - a[1], t = sat(((X - a[0]) * dx + (D - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(X - a[0] - dx * t, D - a[1] - dz * t); if (d < _q.d) { _q.d = d; _q.y = lerp(a[2], b[2], t); } } return _q; }
export const pathD = (X, D) => toPath(X, D).d;
function fallY(X, D, h) {
  const c = F.chute; let y = h;
  /* the wall set back and sheer, the level place at its foot, and the ground over it brought up to its edge */
  const n = (fbm(X * 0.09, D * 0.05, 3, 811) - 0.5) * 3, wall = D < F.shore ? Math.min(lerp(F.foot, -9, sat((F.shore - D) / 8)), Math.max(h, lerp(F.foot, -9, sat((F.shore - D) / 8)))) : D < F.cliff ? F.foot : D < F.cliff + F.lean ? lerp(F.foot, F.top, (D - F.cliff) / F.lean) : lerp(F.top, h, smooth(22, 56, D));
  const kx = smooth(F.court[0] - 7, F.court[0] + n * 0.4, X) * smooth(F.court[1] + 5, F.court[1] + 1, X); if (kx > 0) y = lerp(h, wall, kx * smooth(62, 56, D));
  /* the chute: steeper than anybody can stand on, with a lip of rock toward the place at the foot */
  const q = X - c.x; if (q > -8 && q < 12 && D > c.d0 - 14 && D < 62) { const on = D < c.d0 ? lerp(-3, c.y0, sat((D - c.d0 + 14) / 8)) : D > c.d1 ? lerp(F.top + 1, h, smooth(c.d1, 62, D)) : chuteY(D), rim = D > c.d0 && D < c.d1 ? 4.5 * smooth(-3, -5.2, q) * smooth(-8.5, -6.5, q) : 0; y = lerp(on + rim, q < 0 ? y : h, q < 0 ? smooth(-6.4, -8, q) : smooth(3.2, 12, q)); }
  const p = toPath(X, D); if (p.d < 14) { const s = clamp(Math.abs(p.y - y) * 0.45, 1.5, 9); y = lerp(p.y, y, smooth(2.1, 2.1 + s, p.d)); }
  return y;
}
/* ---------------- the farm ---------------- the frame's D goes in toward the back of the ledge */
export const FARM = frame(850, 214, -1);
export const A = { y: STEAD.y, half: 20, front: -12, back: 12, wall: 31, stack: { x: -33, d: -20, r: 4.6, y: 107 }, lift: { x: 2, d: -52, r: 19, tall: 132 } };
function farmY(X, D, h) {
  const ax = Math.abs(X), dx = Math.max(ax - A.half, 0), dz = Math.max(D - A.back, 0), d = Math.hypot(dx, dz) + (fbm(X * 0.11, D * 0.11, 3, 821) - 0.5) * 2.4;
  /* the rock round it: highest behind, low toward the loch and on the side of its mouth, so that the house is seen from the water, its head broken */
  const up = Math.max(h + 14, A.y + lerp(11, A.wall - 9 * smooth(4, 22, X), smooth(-12, 9, D)) + fbm(X * 0.07 + 4, D * 0.07, 3, 823) * 16 - 6);   /* never less than ten metres over the ground outside it: nobody walks in */
  let y = d < 1 ? A.y : d < 6 ? lerp(A.y, up, (d - 1) / 5) : d < 8 ? up : lerp(up, h, sat((d - 8) / 2.5));
  /* before it the cliff goes straight down into the loch */
  if (D < A.front) { const f = Math.max(-9, A.y - (A.front - D) * 5); y = lerp(Math.min(y, f), Math.min(y, h), smooth(A.half + 4, A.half + 19, ax)); }
  { const s = A.stack, q = Math.hypot(X - s.x, D - s.d) + (fbm(X * 0.2, D * 0.2, 2, 827) - 0.5) * 2; if (q < 24) y = Math.max(y, Math.min(s.y, s.y - (q - s.r) * 6.5)); }
  return y;
}
/* ---------------- the slope ---------------- in the map's own x and z: it falls from west to east. `u` metres down it from where it breaks, `v` across it */
export const S = { x: -604, z: 340, long: 126, run: 168, half: 47, deep: 1.15,
  /* rock that stands through it: u, v, radius. From one to the next is nowhere more than a short run */
  rocks: [[34, -26, 3.2], [40, -3, 3.4], [47, 22, 3.2], [88, -30, 3], [92, 8, 3.4], [96, 32, 3]],
  /* the hollow under a low roof of rock, whose mouth the snow keeps shut */
  hole: { u: 64, v: -14, half: 2.3, deep: 4.2, high: 2.3 } };
export const natural = raw;
const HX = S.x + S.hole.u, HZ = S.z + S.hole.v; let sill = null;
export const sillY = () => (sill ??= raw(HX + 5.5, HZ));
const slideY = (x, z, h) => { const dx = x - HX, dz = Math.abs(z - HZ); return dz > 7 || dx < -7 || dx > 9 ? h : lerp(sillY(), h, Math.max(smooth(4.4, 7, dz), smooth(-5, -7, dx), smooth(5.5, 9, dx))); };

export const LAND = [
  between(FALL, -118, 40, -24, 62, fallY),
  between(FARM, -52, 44, -46, 34, farmY),
  { box: [HX - 7, HX + 9, HZ - 7, HZ + 7], y: slideY },
];
export { DIR };
