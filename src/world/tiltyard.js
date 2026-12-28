/* global THREE */
// The old tiltyard (Session 3865; backlog 1.14, "a land worth leaving the road for"): on the flat meadow south of the west
// road at (−400, 220), where nothing to find or fight stood within a hundred metres. Somebody's lord held a tournament
// here once a year: the lists, a long fenced field with the tilt down its middle, the barrier the riders charged along,
// one each side; a quintain at the west end to practise on; a pavilion; and on the north side the timber stand the
// gentry watched from, five tiers of boards and the lord's box raised behind them under a striped canopy. Nobody has
// come for years. The fence is down in places, the barrier's paint is weathered off, the pavilion lies where its pole
// snapped, and the stand is rotten: its two low tiers have fallen away along its whole front, its east bay has slumped
// into a slope of broken boards, and a bay near the middle has gone through.
// The way up is the ruin: the slumped east bay, walked up from the grass at its end onto the third tier; a running jump
// along that tier over the bay that went through; the tiers above it, a step at a time, to the lord's box and the chest.
// Jump short and you are under the stand, out of its open front and round again. Timber, paint and cloth in the open, a
// place of the gentry's pastimes where the places before it were work, worship, war and rock. Everything stands ON the
// land as it is: no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* The yard's own frame: `x` along the lists (+x east, the yaw turns it a little), `z` across them (+z south, away from the
   stand). `lists` its fence's half sizes and the gaps in it; `tilt` the barrier down the middle (half its length, height).
   The stand, on the north side behind the fence: its front at `front`, `span` along x, five tiers of `rise` and `deep`
   whose tops are `y0 + rise * k` over `base` (the highest land under it); tiers 1 and 2 are gone, `gap` is the bay that
   went through, `slump` where the east bay begins to lie down to `foot`, on the ground east of the stand. `box` the lord's
   box behind the fifth tier (x half width, its depth, its floor over the base), `step` the one step left up to it.
   `from` where the jump-in stands; `chest` in the box */
export const TILTYARD = {
  id: 'tiltyard', x: -400, z: 220, yaw: 0.04, reach: 2,
  lists: { hx: 36, hz: 11, post: 3 },
  tilt: { hx: 27, h: 1.4 },
  stand: { front: -12.6, span: [-15, 10.2], y0: 0.45, rise: 0.85, deep: 1.4, gone: 2, gap: [5.2, 7.8], slump: 10.2, foot: 20.4 },
  box: { hw: 4.2, deep: 3.8, floor: 6.0, rail: 1.0 },
  step: { hw: 1.0, d: 0.65, y: 5.35 },
  from: [6, 9],
  chest: [0, -22.3],
};
const P0 = TILTYARD;
export function tiltAt(lx, lz, P = P0) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* the tier's top over the base, and where its band lies across (front, back: both of z, back the more negative) */
export const tierY = (k, P = P0) => P.stand.y0 + P.stand.rise * k;
export const tierZ = (k, P = P0) => { const f = P.stand.front - P.stand.deep * (k - 1); return [f, f - P.stand.deep]; };
const standBack = (P = P0) => tierZ(5, P)[1];
/* the stand's base: the highest land under it and its box, so that no post is buried */
export function tiltBase(P = P0) {
  let hi = -1e9; const [x0, x1] = [P.stand.span[0] - 0.5, P.stand.foot], z0 = standBack(P) - P.box.deep - 0.5, z1 = P.stand.front + 0.5;
  for (let i = 0; i <= 18; i++) for (let j = 0; j <= 6; j++) { const [x, z] = tiltAt(x0 + (x1 - x0) * i / 18, z0 + (z1 - z0) * j / 6, P); hi = Math.max(hi, Land.heightAt(x, z)); }
  return hi + 0.05;
}

/* What the yard does to the vale's paint (world/land.js, `valePaint`): no strewn rock in the lists or round the stand,
   the two lanes the riders wore either side of the tilt, bare earth under the stand and at the quintain, and the old way
   in from the west road, grown over */
export function tiltPaint(g, { stroke, disc }, P = P0) {
  for (const [lx, lz, r] of [[-22, 0, 22], [0, -4, 24], [22, 0, 22], [42, 6, 10], [-4, -24, 20], [14, -24, 16]]) { const [x, z] = tiltAt(lx, lz, P); disc(x, z, r, '#0e0000', 5); }
  for (const s of [-1, 1]) { const way = [-31, -15, 0, 15, 31].map((lx) => { const [x, z] = tiltAt(lx, s * 2.3, P); return { x, z }; }); stroke(way, 2.2, '#500000', 1.5); }
  for (const [lx, lz, r] of [[-31, 4, 3], [-3, -17, 6], [6, -17, 6], [14, -17, 4]]) { const [x, z] = tiltAt(lx, lz, P); disc(x, z, r, '#380000', 1.5); }
  const way = [[37, 0], [44, -10], [42, -36], [32, -66], [22, -100]].map(([a, b]) => { const [x, z] = tiltAt(a, b, P); return { x, z }; });
  stroke(way, 2.6, '#400000', 2);
}

const WOOD = [0x6d6152, 0x655a4c, 0x766a5a, 0x5e5447], GREYW = [0x857e72, 0x7b7469, 0x8e877a], DARKW = [0x4b4237, 0x453d33, 0x52483c];
const RED = [0x6e4438, 0x654035, 0x76493b], OCHRE = [0x9c8452, 0x8f784b, 0xa38a59], WHITE = [0x9d968a, 0x938d81], IRON = [0x4a4844, 0x3f3e3b];

/* a face of four corners (or three), in world points, whose front is the side away from `ref` */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  M.at(0, 0, 0, 0);
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const m = d || c, mx = (a[0] + m[0]) / 2 - ref[0], my = (a[1] + m[1]) / 2 - ref[1], mz = (a[2] + m[2]) / 2 - ref[2];
  const front = nx * mx + ny * my + nz * mz > 0;
  if (d) { if (front) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(d, c, b, a, hi, hi, lo, lo); }
  else if (front) M.tri(a, b, c, lo, lo, hi); else M.tri(c, b, a, hi, lo, lo);
}
/* a square beam from a to b (world points), `w` across: a post that leans, a raker, a lance. Drawn only */
function beam(M, a, b, w, seg = 4) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1, u = [ux / L, uy / L, uz / L];
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ring = (p) => Array.from({ length: seg }, (_, i) => { const t = (i + 0.5) / seg * 6.283, cs = Math.cos(t) * w * 0.7, sn = Math.sin(t) * w * 0.7; return [p[0] + v[0] * cs + n[0] * sn, p[1] + v[1] * cs + n[1] * sn, p[2] + v[2] * cs + n[2] * sn]; });
  const A = ring(a), Bq = ring(b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; face(M, A[i], A[j], Bq[j], Bq[i], mid, 0.85, 1); }
  for (let i = 1; i < seg - 1; i++) { face(M, A[0], A[i], A[i + 1], null, b, 0.9, 0.9); face(M, Bq[0], Bq[i], Bq[i + 1], null, a, 0.9, 0.9); }
}

export function buildTiltyard(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('tiltyard'), M = new Mesher(3865), yaw = P.yaw, W = (lx, lz) => tiltAt(lx, lz, P);
  const B = tiltBase(P), out = {};
  const pt = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, B + y, z]; };
  const g = (lx, lz) => H(...W(lx, lz)) - B;
  const gp = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, H(x, z) + y, z]; };   /* a point over the land itself */
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, B, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); M.at(0, 0, 0, 0); };
  const span = (x0, x1, z0, z1, y0, y1, tw = 0, foot = 0.84) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; if (y0 > y1) [y0, y1] = [y1, y0]; box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, tw, foot); };
  const solid = (x0, x1, z0, z1, y0, y1) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y0, B + y1); };
  const floor = (x0, x1, z0, z1, y) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y); };
  const wood = (k = WOOD) => M.ink(R.pick(k), SURF.wood, 0.1);
  const S = P.stand, [gx0, gx1] = S.gap, sx0 = S.span[0], sx1 = S.slump, back = standBack(P), bk = P.box, bz0 = back, bz1 = back - bk.deep;

  /* ---- the lists: a fence of posts and two rails round the field, gaps at the middle of each end and of the south side
     where the riders and the crowd came in; a third of its lengths fallen, their rails in the grass */
  {
    const L = P.lists, n = Math.round(L.hx * 2 / L.post), m = Math.round(L.hz * 2 / L.post), corners = [];
    for (let i = 0; i < n; i++) corners.push([[-L.hx + i * 2 * L.hx / n, -L.hz], [-L.hx + (i + 1) * 2 * L.hx / n, -L.hz]], [[-L.hx + i * 2 * L.hx / n, L.hz], [-L.hx + (i + 1) * 2 * L.hx / n, L.hz]]);
    for (let j = 0; j < m; j++) for (const s of [-1, 1]) corners.push([[s * L.hx, -L.hz + j * 2 * L.hz / m], [s * L.hx, -L.hz + (j + 1) * 2 * L.hz / m]]);
    const gates = [[-L.hx, -L.hz], [L.hx, -L.hz], [-L.hx, L.hz], [L.hx, L.hz]], open = ([a, b]) => { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; return (Math.abs(mz) > L.hz - 0.1 && mz > 0 && Math.abs(mx) < 2.5) || (Math.abs(mx) > L.hx - 0.1 && Math.abs(mz) < 2.5); };
    for (const seg of corners) {
      const [a, b] = seg; if (open(seg)) { for (const e of [a, b]) gates.push(e); continue; }
      const fallen = R() < 0.32, pa = gp(a[0], 0, a[1]), pb = gp(b[0], 0, b[1]);
      wood(GREYW); beam(M, [pa[0], pa[1] - 0.3, pa[2]], [pa[0] + R.range(-0.06, 0.06), pa[1] + (fallen && R() < 0.5 ? R.range(0.3, 0.7) : 1.2), pa[2] + R.range(-0.06, 0.06)], 0.16);
      if (fallen) {
        /* the rails down in the grass, one end still at its post */
        for (const h of [0.5, 1.0]) { wood(GREYW); const t = R.range(0.1, 0.3); beam(M, [pa[0], pa[1] + h * R.range(0.2, 1), pa[2]], [pb[0] + (pb[0] - pa[0]) * -t + R.range(-0.5, 0.5), pb[1] + 0.06, pb[2] + (pb[2] - pa[2]) * -t + R.range(-0.5, 0.5)], 0.09); }
        continue;
      }
      for (const h of [0.5, 1.0]) { wood(GREYW); beam(M, [pa[0], pa[1] + h, pa[2]], [pb[0], pb[1] + h + R.range(-0.04, 0.04), pb[2]], 0.1); }
      Z.wall(pa[0], pa[2], pb[0], pb[2], 0.22, Math.min(pa[1], pb[1]) - 0.5, Math.max(pa[1], pb[1]) + 1.1);
    }
    /* the last posts, at the corners and at each gap */
    for (const [lx, lz] of gates) { const p = gp(lx, 0, lz); wood(GREYW); beam(M, [p[0], p[1] - 0.3, p[2]], [p[0], p[1] + 1.35, p[2]], 0.2); M.ink(R.pick(GREYW), SURF.wood, 0.06).at(p[0], p[1] + 1.35, p[2], 0).drum(0, 0, 0, 0.13, 0.02, 0.18, 6, true); M.at(0, 0, 0, 0); Z.circle(p[0], p[2], 0.14, p[1] - 0.5, p[1] + 1.4); }
  }

  /* ---- the tilt: the barrier down the middle that kept the two riders apart. Posts, a top rail, and boards painted once
     in red and white, weathered nearly to the wood; two of its lengths knocked flat */
  {
    const T = P.tilt, n = 20, len = T.hx * 2 / n;
    for (let i = 0; i <= n; i++) { const lx = -T.hx + i * len, p = gp(lx, 0, 0); wood(DARKW); beam(M, [p[0], p[1] - 0.3, p[2]], [p[0], p[1] + T.h + 0.1, p[2]], 0.18); Z.circle(p[0], p[2], 0.13, p[1] - 0.5, p[1] + T.h + 0.1); }
    for (let i = 0; i < n; i++) {
      const xa = -T.hx + i * len, xb = xa + len, ya = g(xa, 0), yb = g(xb, 0), ym = Math.min(ya, yb);
      if (i === 8 || i === 14) {
        /* knocked flat: the boards and the rail lie in the lane to the south */
        for (let k = 0; k < 3; k++) { M.ink(R.pick(k % 2 ? WHITE : RED), SURF.wood, 0.12); const a = gp(xa + 0.2, 0.05 + k * 0.03, 0.3 + k * 0.32), b = gp(xb - 0.3, 0.05 + k * 0.03, 0.6 + k * 0.4); beam(M, a, b, 0.18); }
        continue;
      }
      M.ink(R.pick(DARKW), SURF.wood, 0.08); span(xa, xb, -0.08, 0.08, Math.max(ya, yb) + T.h - 0.04, Math.max(ya, yb) + T.h + 0.06);
      /* the panel: upright boards, the paint (red, then white, by turns) flaked off most of them, one or two gone */
      { const k = Math.max(4, Math.round((len - 0.2) / 0.3)), w = (len - 0.2) / k; for (let q = 0; q < k; q++) { const r = R(); if (r < 0.06) continue; M.ink(r < 0.45 ? R.pick(i % 2 ? WHITE : RED) : R.pick(r < 0.75 ? GREYW : WOOD), SURF.wood, 0.14); span(xa + 0.1 + q * w + 0.012, xa + 0.1 + (q + 1) * w - 0.012, -0.045 + R.range(-0.01, 0.01), 0.045, ym + 0.25 + R.range(0, 0.06), ym + T.h - 0.15 - (R() < 0.15 ? R.range(0.1, 0.5) : 0)); } }
      M.ink(R.pick(DARKW), SURF.wood, 0.08); span(xa, xb, -0.07, 0.07, ym + 0.18, ym + 0.27);
      solid(xa, xb, -0.12, 0.12, ym - 0.5, Math.max(ya, yb) + T.h);
    }
  }

  /* ---- the stand: five tiers of boards on posts and rakers, the lord's box behind the fifth. Tiers 1 and 2 are gone the
     whole length; the bay from `gap` went through; east of `slump` the frame lay down into a slope of boards */
  {
    const xs = []; for (let x = sx0; x <= sx1 + 0.01; x += 3) xs.push(x); if (xs[xs.length - 1] < sx1 - 0.3) xs.push(sx1);
    const inGap = (x) => x > gx0 - 0.05 && x < gx1 + 0.05;
    /* the frame: a post at each tier's front and at the back on every line, from the ground to its tier; a raker under
       them from the front's foot to the back's top; each line braced across. The lines in the gap stand, snapped */
    for (const lx of xs) {
      const broken = inGap(lx);
      for (let k = 3; k <= 5; k++) { const [zf] = tierZ(k, P), top = broken ? tierY(k - 1, P) - R.range(0.2, 0.8) : tierY(k, P); const a = gp(lx, -0.3, zf - 0.1); wood(DARKW); beam(M, a, [a[0], B + top - 0.08, a[2]], 0.2); Z.circle(a[0], a[2], 0.12, a[1] - 0.2, B + top - 0.1); }
      { const a = gp(lx, -0.3, back + 0.12), top = tierY(5, P) + 1.1; wood(DARKW); beam(M, a, [a[0], B + top, a[2]], 0.22); Z.circle(a[0], a[2], 0.13, a[1] - 0.2, B + top); }
      if (!broken) { wood(DARKW); beam(M, gp(lx, 0.2, S.front - 0.1), pt(lx, tierY(5, P) - 0.12, back + 0.15), 0.16); }
      else { wood(DARKW); const a = gp(lx, 0.2, S.front - 0.1); beam(M, a, pt(lx, tierY(3, P) - 0.6, S.front - 3.2), 0.16); beam(M, gp(lx + 0.4, 0.1, back + 1.5), pt(lx + 0.2, tierY(4, P) - 1.2, back + 2.6), 0.16); }
    }
    /* ties along each tier's front under its boards, and a brace crossed between each pair of lines at the back */
    for (let i = 0; i + 1 < xs.length; i++) {
      const xa = xs[i], xb = xs[i + 1]; if (inGap(xa) && inGap(xb)) continue;
      for (let k = 3; k <= 5; k++) { const [zf] = tierZ(k, P); wood(DARKW); span(xa, xb, zf - 0.18, zf - 0.02, tierY(k, P) - 0.32, tierY(k, P) - 0.12); }
      if (!inGap(xa) && !inGap(xb)) { wood(DARKW); beam(M, gp(xa, 0.4, back + 0.12), pt(xb, tierY(5, P) - 0.3, back + 0.12), 0.1); beam(M, gp(xb, 0.4, back + 0.12), pt(xa, tierY(5, P) - 0.3, back + 0.12), 0.1); }
    }
    /* the tiers: each a deck of four boards with a riser at its front, laid in two runs either side of the gap. Walked on;
       each riser solid from the tier below, so that one steps up and never in under a board. Here and there a board
       missing (too narrow to fall through) or sprung */
    for (let k = 3; k <= 5; k++) {
      const [zf, zb] = tierZ(k, P), y = tierY(k, P), d = (zf - zb) / 4;
      for (const [xa, xb] of [[sx0, gx0], [gx1, sx1]]) {
        for (let q = 0; q < 4; q++) {
          const z0 = zf - q * d, z1 = z0 - d + 0.025;
          let a = xa; while (a < xb - 0.05) { const b = Math.min(xb, a + R.range(2.4, 4.2)); if (R() < 0.07 && q && b - a > 1) { a = b; continue; } wood(); span(a + 0.01, b - 0.01, z1, z0, y - 0.06, y + (R() < 0.08 ? 0.05 : 0)); a = b; }
        }
        /* the boards' ends at the gap, splintered: one each tier sticks out over it */
        { const ex = xa === sx0 ? gx0 : gx1, s = xa === sx0 ? 1 : -1, zz = zf - R.range(0.2, 1.1); wood(GREYW); span(ex, ex + s * R.range(0.4, 0.9), zz - 0.14, zz + 0.14, y - 0.06, y); }
        floor(xa, xb, zb, zf, y);
        if (k > 3) { M.ink(R.pick(WOOD), SURF.wood, 0.1); span(xa, xb, zf - 0.04, zf, tierY(k - 1, P), y - 0.06); solid(xa, xb, zf - 0.12, zf + 0.02, tierY(k - 1, P) - 0.05, y - 0.04); }
        else { M.ink(R.pick(WOOD), SURF.wood, 0.1); span(xa, xb, zf - 0.04, zf, y - 0.36, y - 0.06); }
      }
    }
    /* the back rail along the fifth tier, but where the box rises behind it; and the boarded end at the west, solid */
    for (const [xa, xb] of [[sx0, -bk.hw], [bk.hw, gx0], [gx1, sx1]]) { wood(); span(xa, xb, back + 0.02, back - 0.06, tierY(5, P) + 0.9, tierY(5, P) + 1.06); span(xa, xb, back + 0.02, back - 0.06, tierY(5, P) + 0.4, tierY(5, P) + 0.5); solid(xa, xb, back - 0.1, back + 0.06, tierY(5, P) - 0.2, tierY(5, P) + 1.1); }
    for (let q = 0; q < 14; q++) { const z0 = S.front - 0.1 - q * (S.front - back - 0.1) / 14, z1 = z0 - (S.front - back - 0.1) / 14 + 0.02, top = Math.min(tierY(5, P) + 1.1, tierY(Math.max(3, Math.ceil((S.front - z1) / S.deep)), P)); wood(GREYW); span(sx0 - 0.05, sx0 + 0.05, z1, z0, Math.min(g(sx0, z0), g(sx0, z1)) - 0.2, top); }
    solid(sx0 - 0.12, sx0 + 0.12, back, S.front, g(sx0, S.front) - 0.5, tierY(5, P) + 1.1);
    /* the two low tiers, fallen: their boards in a long heap in front of the stand, against the fence */
    for (let i = 0; i < 42; i++) { const lx = R.range(sx0 + 0.5, S.foot - 2), lz = R.range(S.front + 0.1, -P.lists.hz - 0.3), y = g(lx, lz); wood(R() < 0.5 ? GREYW : WOOD); box(lx, y + R.range(0.04, 0.3), lz, R.range(0.9, 1.8), 0.025, 0.16, R.range(-0.5, 0.5)); }
    for (let i = 0; i < 6; i++) { const lx = R.range(sx0 + 1, sx1 - 1), a = gp(lx, 0.05, S.front + R.range(0.3, 1.2)); wood(DARKW); beam(M, a, [a[0] + R.range(-1.2, 1.2), a[1] + R.range(0.4, 1.4), a[2] - R.range(0.2, 0.9)], 0.15); }
    /* stubs of the low tiers' posts along the front, snapped at a metre or so: drawn only */
    for (const lx of xs) for (const k of [1, 2]) { const [zf] = tierZ(k, P), a = gp(lx + R.range(-0.1, 0.1), -0.3, zf - 0.1); wood(DARKW); beam(M, a, [a[0], a[1] + R.range(0.6, 1.4), a[2]], 0.18); }
    /* under the gap: the boards it dropped, a snapped raker */
    for (let i = 0; i < 16; i++) { const lx = R.range(gx0 + 0.1, gx1 - 0.1), lz = R.range(back + 0.4, S.front - 0.4), y = g(lx, lz); wood(R() < 0.5 ? GREYW : WOOD); box(lx, y + R.range(0.04, 0.4), lz, R.range(0.6, 1.4), 0.025, 0.16, R.range(-1.6, 1.6)); }
    out.gap = [gx0, gx1];
  }

  /* ---- the slumped east bay: the tiers lie down from the third tier's end into a slope of boards to the grass, walked up;
     its frame leans and its last posts are down. Solid under itself where it lies low */
  {
    const [zf, zb] = tierZ(3, P), zm = (zf + zb) / 2, hw = 0.95, y1 = tierY(3, P), x0 = S.slump, x1 = S.foot, y0 = g(x1, zm) + 0.06;
    const yAt = (lx) => y1 + (y0 - y1) * (lx - x0) / (x1 - x0);
    for (let q = 0; q < 6; q++) { const zz = zm - hw + (q + 0.5) * 2 * hw / 6, dy = R.range(-0.03, 0.03); wood(q % 2 ? GREYW : WOOD); beam(M, pt(x0 - 0.2, y1 - 0.05 + dy, zz), pt(x1 + R.range(0, 0.6), y0 - 0.06 + dy, zz + R.range(-0.1, 0.1)), 0.22, 4); }
    /* the tiers above it fallen across it at angles, and the boards scattered round its foot */
    for (let i = 0; i < 14; i++) { const lx = R.range(x0 + 0.4, x1 - 0.5), lz = R.range(tierZ(5, P)[1], S.front), y = Math.max(g(lx, lz), Math.abs(lz - zm) < hw + 0.2 ? -1e9 : g(lx, lz)) + R.range(0.05, 0.6); if (Math.abs(lz - zm) < hw + 0.3) continue; wood(R() < 0.5 ? GREYW : WOOD); box(lx, Math.max(y, g(lx, lz) + 0.04), lz, R.range(0.8, 1.7), 0.025, 0.16, R.range(-0.9, 0.9)); }
    for (const [lx, lean] of [[x0 + 3, 0.5], [x0 + 6, 0.9]]) for (const k of [4, 5]) { const [z] = tierZ(k, P), a = gp(lx, -0.2, z - 0.1); wood(DARKW); beam(M, a, [a[0] + lean * 1.5, a[1] + tierY(k, P) * (1 - lean * 0.45), a[2] - lean * 0.6], 0.2); }
    { const a = gp(x0 + 1, -0.2, back + 0.12); wood(DARKW); beam(M, a, [a[0] + 1.2, B + tierY(5, P) + 0.4, a[2] + 0.3], 0.22); }
    const [mx, mz] = W((x0 + x1) / 2, zm), L = x1 - x0;
    Z.floor(mx, mz, L / 2 + 0.15, hw, yaw, (lx) => B + yAt((x0 + x1) / 2 + lx) + 0.1);
    for (let k = 0; k < 8; k++) { const f = (k + 0.5) / 8, lx = x0 + L * f, top = yAt(lx); if (top - g(lx, zm) > 1.9) continue; solid(lx - L / 16 - 0.05, lx + L / 16 + 0.05, zm - hw * 0.9, zm + hw * 0.9, g(lx, zm) - 0.5, top - 0.05); }
    out.slope = [x0, x1];
  }

  /* ---- the lord's box behind the fifth tier: a floor of boards over its own posts, a rail round three sides with the
     way in from the fifth tier by one step, boards at its back; four tall posts carrying what is left of a striped
     canopy, torn and hanging, and a pennon's pole at each end of the stand */
  {
    const hw = bk.hw, F = bk.floor, y5 = tierY(5, P);
    for (const lx of [-hw, -hw / 2, 0, hw / 2, hw]) for (const lz of [bz0 - 0.15, (bz0 + bz1) / 2, bz1 + 0.15]) { const a = gp(lx, -0.3, lz); wood(DARKW); beam(M, a, [a[0], B + F - 0.1, a[2]], 0.2); Z.circle(a[0], a[2], 0.12, a[1] - 0.2, B + F - 0.15); }
    for (let q = 0; q < 11; q++) { const z0 = bz0 - q * bk.deep / 11, z1 = z0 - bk.deep / 11 + 0.02; wood(); span(-hw, hw, z1, z0, F - 0.07, F); }
    floor(-hw, hw, bz1, bz0, F);
    /* its front over the fifth tier: boards from the tier up to its floor, the one step at the middle */
    { wood(); span(-hw, hw, bz0 + 0.04, bz0, y5, F - 0.07); solid(-hw, hw, bz0 - 0.12, bz0 + 0.02, y5 - 0.1, F - 0.04); }
    { const T = P.step; wood(GREYW); span(-T.hw, T.hw, bz0, bz0 + T.d, y5, T.y); solid(-T.hw, T.hw, bz0, bz0 + T.d, y5 - 0.1, T.y); floor(-T.hw, T.hw, bz0, bz0 + T.d, T.y); }
    /* the rail: posts, a top rail, and its lower panel painted, on the front either side of the way in, and on its sides */
    const rail = (xa, za, xb, zb) => {
      const top = F + bk.rail; wood(DARKW); span(Math.min(xa, xb) - 0.06, Math.max(xa, xb) + 0.06, Math.min(za, zb) - 0.06, Math.max(za, zb) + 0.06, top - 0.08, top);
      M.ink(R.pick(RED), SURF.wood, 0.12); span(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb) - 0.03, Math.max(za, zb) + 0.03, F + 0.05, F + 0.55);
      M.ink(R.pick(OCHRE), SURF.wood, 0.12); span(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb) - 0.035, Math.max(za, zb) + 0.035, F + 0.47, F + 0.55);
      solid(Math.min(xa, xb) - 0.1, Math.max(xa, xb) + 0.1, Math.min(za, zb) - 0.1, Math.max(za, zb) + 0.1, F - 0.1, top);
    };
    rail(-hw, bz0, -P.step.hw, bz0); rail(P.step.hw, bz0, hw, bz0); rail(-hw, bz0, -hw, bz1); rail(hw, bz0, hw, bz1);
    { wood(); span(-hw, hw, bz1, bz1 + 0.06, F, F + 1.7); solid(-hw, hw, bz1 - 0.08, bz1 + 0.1, F - 0.1, F + 1.7); }
    /* a bench along its back, a chair that was the lord's knocked on its side */
    wood(); span(-hw + 0.4, hw - 0.4, bz1 + 0.1, bz1 + 0.5, F + 0.42, F + 0.48); for (const lx of [-hw + 0.7, 0, hw - 0.7]) span(lx - 0.05, lx + 0.05, bz1 + 0.15, bz1 + 0.45, F, F + 0.42);
    solid(-hw + 0.4, hw - 0.4, bz1 + 0.06, bz1 + 0.52, F - 0.1, F + 0.48);
    { wood(DARKW); box(2.6, F + 0.25, bz1 + 1.4, 0.3, 0.25, 0.04, 0.4); box(2.75, F + 0.04, bz1 + 1.0, 0.3, 0.04, 0.3, 0.4); }
    /* the canopy: four posts to a frame, the cloth in red and ochre stripes left over the back half, a flap hanging down
       the front where it tore away, the rest of it gone */
    const ct = F + 3.6;
    for (const [lx, lz] of [[-hw, bz0], [hw, bz0], [-hw, bz1], [hw, bz1]]) { const a = pt(lx, F - 0.05, lz); wood(DARKW); beam(M, a, [a[0], B + ct + (lz === bz1 ? 0.5 : 0), a[2]], 0.18); }
    wood(DARKW); for (const lz of [bz0, bz1]) span(-hw - 0.1, hw + 0.1, lz - 0.08, lz + 0.08, ct - 0.1 + (lz === bz1 ? 0.5 : 0), ct + (lz === bz1 ? 0.5 : 0));
    for (const lx of [-hw, 0, hw]) { const a = pt(lx, ct, bz0), b = pt(lx, ct + 0.5, bz1); beam(M, a, b, 0.1); }
    const stripes = 8, zt = (f) => bz0 + (bz1 - bz0) * f, yt = (f) => ct + 0.04 + 0.5 * f;
    for (let i = 0; i < stripes; i++) {
      const xa = -hw + i * 2 * hw / stripes, xb = xa + 2 * hw / stripes, from = 0.38 + R.range(0, 0.2) * (i % 3 === 1 ? 1 : 0.3);
      M.ink(R.pick(i % 2 ? OCHRE : RED), SURF.cloth, 0.08);
      M.cloth(pt(xa, yt(from), zt(from)), pt(xb, yt(from), zt(from)), pt(xb, yt(1), zt(1)), pt(xa, yt(1), zt(1)), 0.3);
      /* the valance along the back, scalloped */
      M.cloth(pt(xa, yt(1), zt(1) + 0.02), pt(xb, yt(1), zt(1) + 0.02), pt(xb, yt(1) - 0.45, zt(1) + 0.02), pt(xa, yt(1) - 0.3, zt(1) + 0.02), 0.6);
    }
    for (const [xa, xb, drop] of [[-1.3, -0.25, 2.1], [-0.25, 0.8, 1.5]]) { M.ink(R.pick(xa < -1 ? RED : OCHRE), SURF.cloth, 0.08); M.cloth(pt(xa, yt(0.4), zt(0.4)), pt(xb, yt(0.42), zt(0.42)), pt(xb + 0.2, yt(0.4) - drop, zt(0.4) + 0.3), pt(xa + 0.1, yt(0.4) - drop - 0.3, zt(0.4) + 0.25), 1.4); }
    for (const lx of [sx0, sx1 - 0.6]) { const a = gp(lx, -0.3, back + 0.12); wood(DARKW); beam(M, a, [a[0], B + tierY(5, P) + 5.4, a[2]], 0.13); M.ink(R.pick(RED), SURF.cloth, 0.08); const t = [a[0], B + tierY(5, P) + 5.2, a[2]]; M.cloth(t, [t[0] + 1.6, t[1] - 0.2, t[2] + 0.2], [t[0] + 1.3, t[1] - 0.55, t[2] + 0.2], [t[0], t[1] - 0.5, t[2]], 1.6); }
    const [cx, cz] = W(...P.chest), [tx, tz] = W(P.chest[0], 0);
    out.chest = { id: P.id, x: cx, z: cz, y: B + F, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };   /* `y`: the box's floor, over the ground */
  }

  /* ---- the quintain at the west end: a post with an arm that swung, a painted shield on one end and a bag on a chain on
     the other; it stands. The pavilion at the east end, down where its pole snapped: a heap of striped cloth over its
     ropes and pegs. Lances in the grass, a rack of them fallen at the stand's foot */
  {
    const [qx, qz] = [-31, 4], p = gp(qx, 0, qz); wood(DARKW); beam(M, [p[0], p[1] - 0.3, p[2]], [p[0], p[1] + 2.6, p[2]], 0.26); Z.circle(p[0], p[2], 0.2, p[1] - 0.5, p[1] + 2.6);
    const arm = 0.7, ca = Math.cos(arm), sa = Math.sin(arm), q = (r, y) => [p[0] + ca * r, p[1] + y, p[2] + sa * r];
    wood(DARKW); beam(M, q(-1.5, 2.45), q(1.5, 2.45), 0.12); M.ink(R.pick(IRON), SURF.plain, 0.05).at(p[0], p[1] + 2.45, p[2], 0).drum(0, -0.08, 0, 0.12, 0.12, 0.16, 8, true); M.at(0, 0, 0, 0);
    { const c = q(1.5, 2.1); M.ink(R.pick(RED), SURF.wood, 0.12).at(c[0], c[1], c[2], -arm + Math.PI / 2).box(0, 0, 0, 0.32, 0.4, 0.04); M.ink(R.pick(WHITE), SURF.wood, 0.12).box(0, 0.05, 0.045, 0.07, 0.3, 0.01); M.at(0, 0, 0, 0); }
    { const c = q(-1.5, 2.45); M.ink(R.pick(IRON), SURF.plain, 0.05); beam(M, c, [c[0], c[1] - 0.6, c[2]], 0.03); M.ink(0x6e6248, SURF.cloth, 0.08).at(c[0], c[1] - 0.95, c[2], 0).drum(0, 0, 0, 0.2, 0.16, 0.42, 7, true); M.at(0, 0, 0, 0); }
    /* the pavilion */
    const [px, pz] = [44, 7], c = gp(px, 0, pz), r = 3.4, n = 12;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283, h0 = R.range(0.25, 0.7), h1 = R.range(0.25, 0.7), rr = (a) => r * (0.85 + 0.25 * Math.sin(a * 3 + 1));
      const e0 = gp(px + Math.cos(a0) * rr(a0), 0.06, pz + Math.sin(a0) * rr(a0)), e1 = gp(px + Math.cos(a1) * rr(a1), 0.06, pz + Math.sin(a1) * rr(a1));
      const m0 = gp(px + Math.cos(a0) * rr(a0) * 0.5, h0, pz + Math.sin(a0) * rr(a0) * 0.5), m1 = gp(px + Math.cos(a1) * rr(a1) * 0.5, h1, pz + Math.sin(a1) * rr(a1) * 0.5);
      M.ink(R.pick(i % 2 ? OCHRE : RED), SURF.cloth, 0.08); M.cloth(e0, e1, m1, m0, 0); M.cloth(m0, m1, [c[0] + 0.4, c[1] + 0.9, c[2] - 0.2], [c[0] + 0.4, c[1] + 0.9, c[2] - 0.2], 0);
      if (i % 2 === 0) { const peg = gp(px + Math.cos(a0) * (r + 1.6), 0, pz + Math.sin(a0) * (r + 1.6)); wood(GREYW); beam(M, [peg[0], peg[1] - 0.1, peg[2]], [peg[0], peg[1] + 0.25, peg[2]], 0.06); M.ink(0x8c826c, SURF.plain, 0.04); beam(M, [peg[0], peg[1] + 0.2, peg[2]], e0, 0.02, 3); }
    }
    { wood(DARKW); beam(M, gp(px + 0.4, 0, pz - 0.2), gp(px + 0.4, 1.0, pz - 0.2), 0.2); beam(M, gp(px + 0.6, 0.1, pz + 0.1), gp(px + 4.2, 0.4, pz + 2.5), 0.17); M.ink(R.pick(RED), SURF.cloth, 0.08); const t = gp(px + 4.2, 0.4, pz + 2.5); M.cloth(t, [t[0] + 0.7, t[1] - 0.3, t[2] + 0.6], [t[0] + 0.6, t[1] - 0.35, t[2] + 0.2], [t[0] + 0.1, t[1] - 0.3, t[2] - 0.1], 0.6); }
    Z.circle(c[0], c[2], r * 0.55, c[1] - 0.5, c[1] + 0.8);
    /* lances: long, with their coronels; one snapped in two by the tilt */
    for (const [ax, az, bx, bz] of [[-12, 2.6, -8.5, 3.0], [-6, 1.2, -4.5, 4.4], [18, -2.4, 21.8, -2.9], [9, 3.6, 12.4, 2.2], [-2, -12.2, 2.2, -11.8], [-1.5, -11.9, 2.8, -11.6]]) { const a = gp(ax, 0.06, az), b = gp(bx, 0.06, bz); M.ink(R.pick(GREYW), SURF.wood, 0.08); beam(M, a, b, 0.07, 5); M.ink(R.pick(IRON), SURF.plain, 0.05); beam(M, b, [b[0] + (b[0] - a[0]) * 0.04, b[1], b[2] + (b[2] - a[2]) * 0.04], 0.09, 4); }
    /* the rack, on its face: two rails and the uprights */
    { wood(DARKW); const a = gp(-6, 0.1, -12.0), b = gp(-2.8, 0.1, -12.0); beam(M, a, b, 0.1); beam(M, [a[0], a[1] + 0.25, a[2] + 0.5], [b[0], b[1] + 0.25, b[2] + 0.5], 0.08); }
    /* a shield the riders aimed at, split, by the tilt */
    { const c2 = gp(1.2, 0.04, 1.4); M.ink(R.pick(OCHRE), SURF.wood, 0.1).at(c2[0], c2[1], c2[2], 0.6).drum(0, 0, 0, 0.34, 0.34, 0.04, 8, true); M.ink(R.pick(RED), SURF.wood, 0.1).drum(0.12, 0.04, 0, 0.14, 0.14, 0.01, 6, true); M.at(0, 0, 0, 0); }
  }
  out.base = B;

  const mesh = M.mesh('tiltyard'); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, ...out };
}
