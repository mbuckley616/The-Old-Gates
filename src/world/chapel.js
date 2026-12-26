/* global THREE */
// The chapel in the wood (Session 3581; backlog 1.14, "a land worth leaving the road for"): on a level shoulder of the
// wood south of the bay, where nothing to find or fight stood within 250 m, the last of the vale's walkable ground that
// far from anything. An old church long given back to the trees: a nave without its roof, its east gable standing whole
// with its lancet, the north wall fallen in at its east end into a heap of rubble that leans against what still stands,
// and at its west end a square bell tower whose top stage has broken open on two sides. Round it, the churchyard's
// ring of dry-stone wall, its gravestones leaning, a ringed cross by the path, and two yews.
// The way up is the ruin itself: walk up the rubble heap onto the north wall, along its top (a fallen stretch of it to
// jump), up the coping of the west gable to its peak, and step into the tower's upper door. The chest is on the open
// floor of the belfry, 8 m up, beside the bell that fell; glide off from the broken west side over the wood.
// Everything is built ON the land as it is: no height of the vale changes, and its paint keeps the trees out and wears
// a path to the door (`chapelPaint`). Every size, colour and place is a first guess. Its name is a placeholder.
// Outlaws rob its graves by day, and the dead kneel in its nave by night (world/chapelkeep.js; Session 3590).
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { G } from '../game/ctx.js';

/* The church in its own frame: + x east (the altar's end) and + z south before it is turned by `yaw`. Every height is
   over `base`, the lowest land under the nave and the tower. The nave's outer walls are `hx` by `hz` about the middle,
   `t` thick, `h` to their tops; both gables rise to `peak`. The north wall stands west of `brk` and is a heap east of
   it; a stretch of its top between `gap` has fallen to `gapH`. The tower is west of the nave (`tx`, its half size `th`,
   walls `tt`), solid to its belfry floor at `floor`; its east and south walls stand to `top`. `door`: the south door
   (its middle, width, height); `bdoor`: the tower's upper door over the west gable's peak. The yard's wall is a ring
   `yard.r` about `yard.x, yard.z`, its gate at the angle `yard.at` (north, toward the bay, and the heap). `from`: where
   the jump-in outside the churchyard's gate stands */
export const CHAPEL = {
  id: 'chapel', x: 592, z: 940, yaw: 0.1, reach: 2,
  hx: 7.9, hz: 4.3, t: 0.9, h: 4.4, peak: 7.75,
  brk: 1.4, gap: [-3.5, -2.1], gapH: 2.3,
  tx: -10.45, th: 2.55, tt: 0.75, floor: 8.0, top: 12.6,
  door: { x: -3.2, w: 1.4, h: 2.5 }, bdoor: { w: 1.3, h: 2.3 },
  chest: { x: -11.15, z: 1.2 },
  yard: { x: -2.5, z: 0.5, r: 18.5, gate: 2.8, at: -1.07 },
  cross: { x: -6.8, z: 9.2 },
  yews: [[-14.5, 9.5, 1.0], [11.0, 11.5, 0.85]],
  from: { x: 10.2, z: -23.5 },
  /* two graves dug out by those who rob them, how each lies, and their cart (world/chapelkeep.js; Session 3590) */
  graves: [[3.5, 11.1, 0.06], [7.6, 12.7, -0.1]], cart: [6.0, 8.0],
};
const P0 = CHAPEL;
export function chapelAt(lx, lz, P = P0) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* the lowest land under the nave and the tower: every height of the church is over it, so no wall's foot is in the air */
export function chapelBase(P = P0) {
  let lo = 1e9;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 4; j++) { const [x, z] = chapelAt(-13 + 21 * i / 12, -P.hz + 2 * P.hz * j / 4, P); lo = Math.min(lo, Land.heightAt(x, z)); }
  return lo;
}
/* the rubble heap's top over `base` at a point of the frame: highest where the wall broke, falling to the east and out
   to the north; nothing inside the nave's line */
export function heapAt(lx, lz, P = P0) {
  if (lz > -P.hz + P.t) return 0;
  const along = lx < P.brk ? Math.max(0, 1 - (P.brk - lx) / 3.4) : lx < P.brk + 0.9 ? 1 : Math.max(0, 1 - (lx - P.brk - 0.9) / 6.4);
  const out = Math.max(0, Math.min(1, 1 - (-P.hz + P.t - lz - 0.9) / 4.2));
  return P.h * along * (out * out * (3 - 2 * out));
}

/* What it does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock in
   the churchyard or just round it, and a path worn from the yard's gate round the east end to the south door */
export function chapelPaint(g, { stroke, disc }, P = P0) {
  const Y = P.yard, [cx, cz] = chapelAt(Y.x, Y.z, P);
  disc(cx, cz, Y.r + 3.5, '#300000', 4);
  const ga = (r) => [Y.x + Math.cos(Y.at) * r, Y.z + Math.sin(Y.at) * r];
  const way = [ga(Y.r + 8), ga(Y.r), [10.6, -7.5], [10.4, 5.2], [3, 6.2], [P.door.x, P.hz + 0.5], [P.door.x - 0.3, 1.2], [3.5, 0.2], [5.4, 0]].map(([a, b]) => { const [x, z] = chapelAt(a, b, P); return { x, z }; });
  stroke(way, 1.5, '#500000', 1.1);
  for (const [a, b] of [...P.graves.map(([u, v]) => [u, v + 0.5]), P.cart]) { const [x, z] = chapelAt(a, b, P); disc(x, z, 1.7, '#ff0000', 0.7); }   /* the turf broken round the graves and under the cart: no grass stands up through them */
}

const STONE = [0x837d72, 0x7b766b, 0x8a8477, 0x746f66, 0x8e887b, 0x7f796d];   /* a grey limestone, weathered, a touch warmer than the mill's */
const DARK = [0x6a665d, 0x625e57, 0x716c62];                                    /* the top courses and the rubble, darker for their lichen and damp */
const DRESS = [0x9a9384, 0x918b7d];                                             /* the dressed stone of the openings and the coping */
const MOSS = [0x4f5e2c, 0x56662f, 0x485627], IVY = [0x2e4a22, 0x34522a, 0x29421f, 0x3a5a2c];
const SLAB = [0x8c877c, 0x7e796f, 0x969083, 0x747068], LICH = 0xa39f86, BRONZE = 0x4b5a46, OLD = 0x3a3128, TIMBER = 0x4a3a2a;
const FERN = [0x4d6b2e, 0x587532, 0x46622a, 0x5f7a36];

export function buildChapel(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('chapel'), M = new Mesher(3581), yaw = P.yaw, W = (lx, lz) => chapelAt(lx, lz, P);
  const B = chapelBase(P), g = (lx, lz) => H(...W(lx, lz));
  const lowOf = (x0, z0, x1, z1) => { let lo = 1e9; for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) lo = Math.min(lo, g(x0 + (x1 - x0) * i / 3, z0 + (z1 - z0) * j / 3)); return lo; };
  /* a box of the frame: its middle (lx, y over the sea, lz), half sizes, a twist of its own */
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, 0, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); };
  /* a box from y0 to y1 over the sea */
  const span = (x0, x1, z0, z1, y0, y1, tw = 0, foot = 0.82) => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, tw, foot);
  const solid = (x0, x1, z0, z1, y0, y1) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, y0, y1); };
  const floor = (x0, x1, z0, z1, y) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, y); };
  /* a face of corners in the frame turned to face `out` (in the frame), drawn from `M`'s place */
  const face = (pts, out) => {
    const [a, b, c] = pts, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    const q = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0 ? pts : pts.slice().reverse();
    if (q.length === 3) M.tri(q[0], q[1], q[2], 0.9, 0.9, 1); else M.quad(q[0], q[1], q[2], q[3], 1, 1, 1, 1);
  };
  const at0 = () => { const [x, z] = W(0, 0); M.at(x, B, z, yaw); };   /* the frame itself, `base` its zero: for faces */

  /* ---- a run of the church's walling: its body in courses of stones a little proud of one another (so it reads as
     masonry and not as one slab), and a ragged last course over `top` unless `flat` (the north wall's walk) */
  const walling = (x0, x1, z0, z1, y0, top, { flat = false, rag = 0.35, solidTop = 0.2, under = 1 } = {}) => {
    const long = x1 - x0 > z1 - z0, L = long ? x1 - x0 : z1 - z0, body = top - (flat ? 0.12 : 0.18);
    M.ink(R.pick(STONE), SURF.ruin, 0.12); span(x0, x1, z0, z1, y0, body);
    /* a course or two picked out, the stones of it each a little proud or sunk */
    const courses = Math.floor((body - (B + 0.4)) / 0.9);
    for (let k = 0; k < courses; k++) {
      const y = B + 0.4 + k * 0.9 + R.range(0, 0.3);
      if (R.chance(0.45) || y < y0 + 0.1 || y + 0.42 > body) continue;
      const n = Math.max(1, Math.round(L / R.range(0.7, 1.1)));
      for (let s = 0; s < n; s++) {
        if (R.chance(0.35)) continue;
        const a = (s + R.range(0.05, 0.2)) / n, b = (s + R.range(0.8, 0.95)) / n, d = R.range(0.02, 0.05);
        M.ink(R.pick(STONE), SURF.ruin, 0.14);
        if (long) span(x0 + L * a, x0 + L * b, z0 - d, z1 + d, y, y + R.range(0.28, 0.4)); else span(x0 - d, x1 + d, z0 + L * a, z0 + L * b, y, y + R.range(0.28, 0.4));
      }
    }
    const n = Math.max(1, Math.round(L / 0.75));
    for (let s = 0; s < n; s++) {
      if (!flat && R.chance(0.1)) continue;
      const a = s / n, b = (s + 1) / n, h = flat ? R.range(0.1, 0.14) : R.range(0.08, rag), e = R.range(0.92, 1.03);
      M.ink(R.pick(DARK), SURF.ruin, 0.14);
      if (long) span(x0 + L * a, x0 + L * b, z0 + (z1 - z0) * (1 - e) / 2, z1 - (z1 - z0) * (1 - e) / 2, body - 0.02, body + h);
      else span(x0 + (x1 - x0) * (1 - e) / 2, x1 - (x1 - x0) * (1 - e) / 2, z0 + L * a, z0 + L * b, body - 0.02, body + h);
    }
    solid(x0, x1, z0, z1, y0 - under, top + solidTop);
  };
  /* a little moss on the ledges of a wall's top and its weathered foot */
  const mossOn = (x0, x1, z0, z1, y, n) => { for (let i = 0; i < n; i++) { const lx = R.range(x0, x1), lz = R.range(z0, z1); M.ink(R.pick(MOSS), SURF.plain, 0.15); box(lx, y + 0.02, lz, R.range(0.15, 0.4), 0.04, R.range(0.12, 0.3), R.range(0, 3)); } };

  const { hx, hz, t } = P, top = B + P.h, ni = -hz + t, si = hz - t, foot = (x0, x1, z0, z1) => Math.min(B, lowOf(x0, z0, x1, z1)) - 0.45;

  /* ---- the nave. North: standing west of the break, its top a walk, a stretch of it fallen between `gap` */
  { const z0 = -hz, z1 = ni;
    walling(-hx + t, P.gap[0], z0, z1, foot(-hx, P.gap[0], z0, z1), top, { flat: true, solidTop: 0.02 });
    walling(P.gap[1], P.brk, z0, z1, foot(P.gap[1], P.brk, z0, z1), top, { flat: true, solidTop: 0.02 });
    walling(P.gap[0], P.gap[1], z0, z1, foot(P.gap[0], P.gap[1], z0, z1), B + P.gapH, { rag: 0.4 });
    floor(-hx + t, P.gap[0], z0, z1, top + 0.02); floor(P.gap[1], P.brk + 0.05, z0, z1, top + 0.02);
    mossOn(-hx + t, P.brk, z0 + 0.1, z1 - 0.1, top, 10);
    /* east of the break the wall is a stub under the heap, going down to nothing at the corner */
    const n = 6;
    for (let k = 0; k < n; k++) { const a = P.brk + (hx - t - P.brk) * k / n, b = P.brk + (hx - t - P.brk) * (k + 1) / n, y1 = B + Math.max(0.35, Math.min(heapAt(b, ni - 0.1) - 0.3, 1.8 - k * 0.3)); walling(a, b, z0, z1, foot(a, b, z0, z1), y1, { rag: 0.3, solidTop: 0 }); }
    /* the fallen stretch's stones, on the ground either side */
    for (let i = 0; i < 16; i++) { const lx = R.range(P.gap[0] - 0.6, P.gap[1] + 0.6), lz = R.chance(0.6) ? R.range(-hz - 2.6, -hz - 0.3) : R.range(ni + 0.3, ni + 1.6), s = R.range(0.15, 0.32); M.ink(R.pick(DARK), SURF.ruin, 0.14); box(lx, g(lx, lz) + s * 0.5, lz, s * R.range(1.2, 1.8), s * 0.7, s, R.range(0, 3)); }
  }
  /* South: the door, under a lintel and a round relieving arch of dressed stone; a small window east of it */
  { const z0 = si, z1 = hz, D = P.door, d0 = D.x - D.w / 2, d1 = D.x + D.w / 2, w0 = 2.75, w1 = 3.25, sill = B + 1.7, head = B + 3.3;
    const wl = (a, b, y1, y0) => walling(a, b, z0, z1, y0 === undefined ? foot(a, b, z0, z1) : y0, y1, { under: y0 === undefined ? 1 : 0 });
    wl(-hx, d0, top); wl(d1, w0, top); wl(w1, hx, top);
    wl(w0, w1, sill); wl(w0, w1, top, head);
    wl(d0, d1, top, B + D.h + 0.34);
    M.ink(R.pick(DRESS), SURF.block, 0.08); span(d0 - 0.25, d1 + 0.25, z0 - 0.04, z1 + 0.04, B + D.h, B + D.h + 0.34);
    /* the arch over the lintel, its voussoirs round a dark filled tympanum */
    { at0(); const cx = D.x, cy = B + D.h + 0.34 - B, r0 = D.w / 2 + 0.05, r1 = r0 + 0.28;
      for (let k = 0; k < 7; k++) {
        const a0 = Math.PI * k / 7, a1 = Math.PI * (k + 1) / 7, p = (r, a, zz) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, zz];
        M.ink(R.pick(DRESS), SURF.block, 0.1);
        face([p(r0, a0, z1 + 0.05), p(r1, a0, z1 + 0.05), p(r1, a1, z1 + 0.05), p(r0, a1, z1 + 0.05)], [0, 0, 1]);
        M.ink(0x4a4740, SURF.ruin, 0.1); face([[cx, cy, z1 + 0.02], p(r0, a0, z1 + 0.02), p(r0, a1, z1 + 0.02)], [0, 0, 1]);
      }
      M.m.identity(); }
    /* the jambs, dressed, and a worn step */
    M.ink(R.pick(DRESS), SURF.block, 0.08);
    for (const x of [d0 - 0.12, d1 + 0.12]) span(x - 0.13, x + 0.13, z0 - 0.03, z1 + 0.03, foot(x - 0.2, x + 0.2, z0, z1), B + D.h);
    span(d0, d1, z1 - 0.1, z1 + 0.45, g(D.x, z1 + 0.3) - 0.3, g(D.x, z1 + 0.3) + 0.08);
    floor(-hx, hx, z0, z1, top + 0.12);
  }
  /* East: whole, a lancet in it, and its gable standing to the peak */
  { const x0 = hx - t, x1 = hx, sill = B + 2.0, head = B + 3.7, w = 0.28;
    walling(x0, x1, ni, -w, foot(x0, x1, ni, -w), top); walling(x0, x1, w, si, foot(x0, x1, w, si), top);
    walling(x0, x1, -w, w, foot(x0, x1, -w, w), sill); walling(x0, x1, -w, w, head + 0.35, top);
    /* the lancet's pointed head, two dressed stones leaning together, and its dark splay inside */
    M.ink(R.pick(DRESS), SURF.block, 0.08); span(x0 - 0.04, x1 + 0.04, -w - 0.1, -w + 0.02, sill, head); span(x0 - 0.04, x1 + 0.04, w - 0.02, w + 0.1, sill, head);
    box(hx - t / 2, head + 0.15, -w / 2, t / 2 + 0.04, 0.18, w / 2 + 0.08, 0, 0.9); box(hx - t / 2, head + 0.15, w / 2, t / 2 + 0.04, 0.18, w / 2 + 0.08, 0, 0.9);
    floor(x0, x1, ni, si, top + 0.12);
  }
  /* the two gables: a triangle of the wall's thickness over the eaves, with a coping slab along each slope. The west one
     is walked: its coping is a floor up to the peak, under the tower's door */
  const gableAt = (lx, walk) => {
    at0(); const t2 = t / 2, rise = P.peak - P.h, y0 = P.h - 0.12;
    M.ink(R.pick(STONE), SURF.ruin, 0.12);
    for (const sx of [-1, 1]) face([[lx + sx * t2, y0, -hz], [lx + sx * t2, y0, hz], [lx + sx * t2, P.peak - 0.1, 0]], [sx, 0, 0]);
    for (const sz of [-1, 1]) {
      const lo = [y0, sz * hz], hi = [P.peak - 0.1, 0], up = 0.16, e = t2 + 0.07;
      M.ink(R.pick(DRESS), SURF.block, 0.08);
      face([[lx - e, lo[0] + up, lo[1] + sz * 0.08], [lx + e, lo[0] + up, lo[1] + sz * 0.08], [lx + e, hi[0] + up, hi[1]], [lx - e, hi[0] + up, hi[1]]], [0, 1, sz]);
      face([[lx - e, lo[0], lo[1] + sz * 0.08], [lx - e, hi[0], hi[1]], [lx - e, hi[0] + up, hi[1]], [lx - e, lo[0] + up, lo[1] + sz * 0.08]], [-1, 0, 0]);
      face([[lx + e, lo[0], lo[1] + sz * 0.08], [lx + e, hi[0], hi[1]], [lx + e, hi[0] + up, hi[1]], [lx + e, lo[0] + up, lo[1] + sz * 0.08]], [1, 0, 0]);
      face([[lx - e, lo[0], lo[1] + sz * 0.08], [lx + e, lo[0], lo[1] + sz * 0.08], [lx + e, lo[0] + up, lo[1] + sz * 0.08], [lx - e, lo[0] + up, lo[1] + sz * 0.08]], [0, 0, sz]);
    }
    M.m.identity();
    /* solid in steps under the slope, so the gable is a wall to whoever stands beside it */
    for (let k = 0; k < 6; k++) { const z0 = -hz + hz * k / 6, z1 = -hz + hz * (k + 1) / 6, y1 = B + P.h + (P.peak - P.h) * (k / 6) - 0.05; solid(lx - t2, lx + t2, z0, z1, top - 0.2, y1); solid(lx - t2, lx + t2, -z1, -z0, top - 0.2, y1); }
    if (walk) {
      /* the coping as a floor, rising to the peak along z; the body stands on the slab's top, `up` over the slope */
      const [x, z] = W(lx, 0);
      Z.floor(x, z, t2 + 0.07, hz, yaw, (fx, fz) => B + P.h + 0.04 + (P.peak - P.h) * (1 - Math.min(1, Math.abs(fz) / hz)));
    }
  };
  gableAt(hx - t / 2, false); gableAt(-hx + t / 2, true);
  /* the west wall under its gable, whole (the tower stands against it) */
  walling(-hx, -hx + t, ni, si, foot(-hx, -hx + t, ni, si), top, { flat: true, solidTop: 0 });

  /* ---- the rubble heap: a mound of broken masonry against the north wall where it fell, up to the wall's top at the
     break, turf and moss over its foot; and dressed stones of it lying loose on its face */
  { const x0 = P.brk - 3.6, x1 = hx + 1.6, z0 = -hz - 4.6, z1 = ni, nx = 22, nz = 10, C = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    const ys = (lx, lz) => Math.max(g(lx, lz) - 0.1, B + heapAt(lx, lz, P)), cTurf = C(0x465428), cStone = [C(0x77726a), C(0x6c675f), C(0x817b70)];
    at0(); M.ink(0xffffff, SURF.plain, 0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const ax = x0 + (x1 - x0) * i / nx, bx = x0 + (x1 - x0) * (i + 1) / nx, az = z0 + (z1 - z0) * j / nz, bz = z0 + (z1 - z0) * (j + 1) / nz;
      const hs = [[ax, az], [bx, az], [bx, bz], [ax, bz]].map(([a, b]) => heapAt(a, b, P));
      if (Math.max(...hs) < 0.15) continue;
      const pts = [[ax, az], [ax, bz], [bx, bz], [bx, az]].map(([a, b]) => [a, ys(a, b) - B, b]);
      const col = pts.map(([a, y, b]) => { const h = heapAt(a, b, P), k = Math.max(0, Math.min(1, 1.3 - h * 0.9)), s = cStone[(Math.abs(Math.round(a * 3 + b * 7))) % 3]; return [s[0] * (1 - k) + cTurf[0] * k, s[1] * (1 - k) + cTurf[1] * k, s[2] * (1 - k) + cTurf[2] * k]; });
      M.quadRGB(pts[0], pts[1], pts[2], pts[3], col[0], col[1], col[2], col[3]);
    }
    M.m.identity();
    for (let i = 0; i < 70; i++) {
      const lx = R.range(x0 + 0.5, x1 - 0.5), lz = R.range(z0 + 0.5, z1 - 0.1), h = heapAt(lx, lz, P);
      if (h < 0.2) { i -= 0.5; continue; }
      const s = R.range(0.16, 0.38); M.ink(R.pick(i % 3 ? DARK : DRESS), SURF.ruin, 0.14); const w = s * R.range(1.1, 1.9), tw = R.range(0, 3.1), c = Math.cos(tw), n = Math.sin(tw);
      /* down to the heap under its lowest corner: set by its middle alone, the lower side hung in the air over a steep heap (Session 3604) */
      const lo = Math.min(h - s * 0.4, ...[[w, s], [w, -s], [-w, s], [-w, -s]].map(([a, b]) => heapAt(lx + a * c + b * n, lz - a * n + b * c, P) - 0.08)), top = h + s * 0.8;
      box(lx, B + (top + lo) / 2, lz, w, (top - lo) / 2, s, tw);
    }
    /* stood on as it is drawn; and where it meets the nave inside, a face of fallen stones you cannot walk into */
    const [fx, fz] = W((x0 + x1) / 2, (z0 + z1) / 2), cx0 = (x0 + x1) / 2, cz0 = (z0 + z1) / 2;
    Z.floor(fx, fz, (x1 - x0) / 2, (z1 - z0) / 2, yaw, (a, b) => B + heapAt(a + cx0, b + cz0, P) + 0.05);
    for (let k = 0; k < 8; k++) { const a = P.brk + (hx - t - P.brk) * k / 8, b = P.brk + (hx - t - P.brk) * (k + 1) / 8, y1 = B + heapAt(b, ni - 0.05, P) - 0.1; if (y1 > B + 0.3) solid(a, b, ni - 0.3, ni, B - 1, y1); }
    /* a few of its stones spilled into the nave */
    for (let i = 0; i < 14; i++) { const lx = R.range(P.brk, hx - t - 0.3), lz = R.range(ni + 0.2, ni + 1.8), s = R.range(0.14, 0.3); M.ink(R.pick(DARK), SURF.ruin, 0.14); box(lx, g(lx, lz) + s * 0.5, lz, s * R.range(1.1, 1.7), s * 0.65, s, R.range(0, 3)); }
  }

  /* ---- inside the nave: the altar on its step at the east end, grave slabs in the floor, the roof's tie-beam fallen
     across it, and a stone bench along the south wall */
  { const ax = hx - t - 1.2, sy = g(ax, 0);
    M.ink(R.pick(SLAB), SURF.block, 0.08); span(hx - t - 2.4, hx - t, ni + 0.1, si - 0.1, sy - 0.4, sy + 0.18);
    M.ink(R.pick(DRESS), SURF.block, 0.08); span(ax - 0.45, ax + 0.45, -1.0, 1.0, sy + 0.1, sy + 1.05);
    M.ink(R.pick(SLAB), SURF.block, 0.06); span(ax - 0.55, ax + 0.55, -1.12, 1.12, sy + 1.02, sy + 1.14);
    M.ink(LICH, SURF.plain, 0.1); box(ax + 0.1, sy + 1.15, 0.4, 0.25, 0.01, 0.3, 0.3);
    floor(hx - t - 2.4, hx - t, ni + 0.1, si - 0.1, sy + 0.18); solid(ax - 0.55, ax + 0.55, -1.12, 1.12, B - 1, sy + 1.14);
    for (const [lx, lz, tw] of [[-1.2, 1.6, 0.05], [0.6, -1.4, -0.04], [2.4, 1.8, 0.1], [-4.6, -0.6, 0]]) {
      const y = g(lx, lz); M.ink(R.pick(SLAB), SURF.block, 0.1); box(lx, y + 0.02, lz, 0.95, 0.07, 0.42, tw, 0.95);
      M.ink(LICH, SURF.plain, 0.1); box(lx + R.range(-0.4, 0.4), y + 0.1, lz + R.range(-0.15, 0.15), R.range(0.15, 0.3), 0.01, R.range(0.1, 0.2), R.range(0, 3));
    }
    const [bx, bz] = W(-0.6, 0.6), by = g(-0.6, 0.6);
    M.ink(OLD, SURF.wood, 0.1).at(bx, by + 0.2, bz, yaw + 0.62).log(0, 0, 0, 0.19, 3.3, 8); M.m.identity();
    { const [x, z] = W(-0.6, 0.6); Z.box(x, z, 3.3, 0.19, yaw + 0.62, by - 1, by + 0.4); Z.floor(x, z, 3.3, 0.15, yaw + 0.62, by + 0.4); }
    M.ink(R.pick(STONE), SURF.block, 0.1); span(-6.2, -4.2, si - 0.42, si, g(-5.2, si - 0.2) - 0.3, g(-5.2, si - 0.2) + 0.42);
    floor(-6.2, -4.2, si - 0.42, si, g(-5.2, si - 0.2) + 0.42); solid(-6.2, -4.2, si - 0.42, si, B - 1, g(-5.2, si - 0.2) + 0.42);
  }

  /* ---- the tower: square, solid to the belfry's floor (its stair long fallen inside), a string course there, and above
     it the east and south walls whole to the top with battlements, the north and west broken down to the floor's edge */
  const T = { x0: P.tx - P.th, x1: P.tx + P.th, z0: -P.th, z1: P.th }, tt = P.tt, fl = B + P.floor, tp = B + P.top;
  { const lo = foot(T.x0, T.x1, T.z0, T.z1);
    /* the lower stage, its four faces (the east one is the nave's west wall over the roof) */
    walling(T.x0, T.x1, T.z0, T.z0 + tt, lo, fl, { flat: true, solidTop: 0 }); walling(T.x0, T.x1, T.z1 - tt, T.z1, lo, fl, { flat: true, solidTop: 0 });
    walling(T.x0, T.x0 + tt, T.z0 + tt, T.z1 - tt, lo, fl, { flat: true, solidTop: 0 }); walling(T.x1 - tt, T.x1, T.z0 + tt, T.z1 - tt, top, fl, { flat: true, solidTop: 0 });
    solid(T.x0, T.x1, T.z0, T.z1, lo - 1, fl);
    /* the stone vault's top that is the belfry's floor, flagged, with grass in its joints */
    M.ink(R.pick(SLAB), SURF.block, 0.1); span(T.x0 + 0.05, T.x1 - 0.05, T.z0 + 0.05, T.z1 - 0.05, fl - 0.3, fl);
    for (let i = 0; i < 9; i++) { M.ink(R.pick(MOSS), SURF.plain, 0.15); box(R.range(T.x0 + tt, T.x1 - tt), fl + 0.02, R.range(T.z0 + tt, T.z1 - tt), R.range(0.1, 0.3), 0.03, R.range(0.1, 0.25), R.range(0, 3)); }
    floor(T.x0, T.x1 + 0.2, T.z0, T.z1, fl);
    /* the string course round it at the floor, a band of dressed stone a hand proud */
    M.ink(R.pick(DRESS), SURF.block, 0.08);
    span(T.x0 - 0.1, T.x1 + 0.1, T.z0 - 0.1, T.z0 + 0.1, fl - 0.26, fl - 0.04); span(T.x0 - 0.1, T.x1 + 0.1, T.z1 - 0.1, T.z1 + 0.1, fl - 0.26, fl - 0.04);
    span(T.x0 - 0.1, T.x0 + 0.1, T.z0, T.z1, fl - 0.26, fl - 0.04);
    /* slits in its west and south faces, a blocked doorway at its foot on the south, rubble against it */
    for (const [lx, lz, y, sx, sz] of [[T.x0 - 0.02, 0.2, B + 3.2, 0.03, 0.09], [T.x0 - 0.02, -0.3, B + 6.0, 0.03, 0.09], [P.tx + 0.4, T.z1 + 0.02, B + 4.6, 0.09, 0.03]]) {
      M.ink(0x151412, SURF.plain, 0); box(lx, y, lz, sx, 0.42, sz, 0, 1); M.ink(R.pick(DRESS), SURF.block, 0.06); box(lx, y + 0.5, lz, sx + 0.12, 0.08, sz + 0.12, 0, 1);
    }
    { const dx = P.tx - 0.3, y0 = g(dx, T.z1); M.ink(R.pick(DRESS), SURF.block, 0.08); span(dx - 0.75, dx + 0.75, T.z1 - 0.02, T.z1 + 0.08, y0 + 1.9, y0 + 2.2);
      M.ink(R.pick(DARK), SURF.ruin, 0.16); for (let i = 0; i < 9; i++) box(dx + R.range(-0.55, 0.55), y0 + 0.15 + (i % 3) * 0.6, T.z1 + 0.06, R.range(0.15, 0.25), 0.22, 0.05, R.range(-0.1, 0.1), 0.9);
      for (let i = 0; i < 7; i++) { const lx = dx + R.range(-1, 1), lz = T.z1 + R.range(0.3, 1.2), s = R.range(0.15, 0.3); box(lx, g(lx, lz) + s * 0.5, lz, s * 1.5, s * 0.7, s, R.range(0, 3)); } }
    /* the belfry. East: whole to the top with its door over the west gable's peak */
    const D = P.bdoor, e0 = T.x1 - tt, e1 = T.x1, dh = fl + D.h;
    walling(e0, e1, T.z0, -D.w / 2, fl - 0.1, tp); walling(e0, e1, D.w / 2, T.z1, fl - 0.1, tp); walling(e0, e1, -D.w / 2, D.w / 2, dh + 0.3, tp, { under: 0 });
    M.ink(R.pick(DRESS), SURF.block, 0.08); span(e0 - 0.05, e1 + 0.05, -D.w / 2 - 0.2, D.w / 2 + 0.2, dh, dh + 0.3);
    span(e1 - 0.02, e1 + 0.3, -D.w / 2, D.w / 2, fl - 0.12, fl);
    floor(e1, e1 + 0.3, -D.w / 2, D.w / 2, fl); solid(e0, e1, -D.w / 2, D.w / 2, dh, tp);
    /* South: whole to the top, a round-headed opening for the bell that was */
    const s0 = T.z1 - tt, o0 = P.tx - 0.65, o1 = P.tx + 0.65, os = fl + 1.6, oh = fl + 3.3;
    walling(T.x0, o0, s0, T.z1, fl - 0.1, tp); walling(o1, e0, s0, T.z1, fl - 0.1, tp);
    walling(o0, o1, s0, T.z1, fl - 0.1, os); walling(o0, o1, s0, T.z1, oh + 0.3, tp, { under: 0 });
    M.ink(R.pick(DRESS), SURF.block, 0.08); span(o0 - 0.15, o1 + 0.15, s0 - 0.04, T.z1 + 0.04, oh, oh + 0.3); span(o0 - 0.15, o1 + 0.15, s0 - 0.04, T.z1 + 0.04, os - 0.12, os);
    /* battlements on the two that stand, a merlon at each corner and between */
    M.ink(R.pick(DARK), SURF.ruin, 0.12);
    for (const f of [0.08, 0.5, 0.92]) { const lx = T.x0 + (T.x1 - T.x0) * f; span(lx - 0.42, lx + 0.42, s0, T.z1, tp - 0.05, tp + 0.7); solid(lx - 0.42, lx + 0.42, s0, T.z1, tp, tp + 0.7); }
    for (const f of [0.08, 0.5]) { const lz = T.z0 + (T.z1 - T.z0) * f; span(e0, e1, lz - 0.42, lz + 0.42, tp - 0.05, tp + 0.7); solid(e0, e1, lz - 0.42, lz + 0.42, tp, tp + 0.7); }
    span(T.x0 - 0.08, e1 + 0.08, s0 - 0.08, T.z1 + 0.08, tp - 0.2, tp - 0.02); span(e0 - 0.08, e1 + 0.08, T.z0 - 0.08, T.z1 + 0.08, tp - 0.2, tp - 0.02);
    /* North and west: broken off a little over the floor, falling away toward the north-west corner; a gap in the west
       one at its middle, to step off and glide */
    const nb = 7;
    for (let k = 0; k < nb; k++) { const a = T.x0 + tt + (e0 - T.x0 - tt) * k / nb, b = T.x0 + tt + (e0 - T.x0 - tt) * (k + 1) / nb, h = 0.5 + 1.6 * Math.pow((k + 1) / nb, 1.6) + R.range(0, 0.25); walling(a, b, T.z0, T.z0 + tt, fl - 0.1, fl + h, { rag: 0.3, solidTop: 0 }); floor(a, b, T.z0, T.z0 + tt, fl + h); }
    { const g0 = -0.6, g1 = 0.6;
      walling(T.x0, T.x0 + tt, T.z0, g0, fl - 0.1, fl + 0.6, { rag: 0.25, solidTop: 0 }); walling(T.x0, T.x0 + tt, g1, s0, fl - 0.1, fl + 0.75, { rag: 0.25, solidTop: 0 });
      floor(T.x0, T.x0 + tt, T.z0, g0, fl + 0.6); floor(T.x0, T.x0 + tt, g1, s0, fl + 0.75); }
    /* what fell from the top stage, at the tower's foot to the north and west */
    for (let i = 0; i < 26; i++) { const w = R.chance(0.5), lx = w ? T.x0 - R.range(0.4, 3.2) : R.range(T.x0 - 1, T.x1 - 0.5), lz = w ? R.range(T.z0 - 1, T.z1) : T.z0 - R.range(0.4, 2.8), s = R.range(0.16, 0.4); M.ink(R.pick(i % 4 ? DARK : DRESS), SURF.ruin, 0.14); box(lx, g(lx, lz) + s * 0.45, lz, s * R.range(1.1, 1.9), s * 0.7, s, R.range(0, 3)); }
    /* the roof's line on the tower over the nave: a drip-course of dressed stone where the old roof met it, above the gable */
    { at0(); const lx = T.x1 + 0.06, rise = P.peak - P.h + 1.1;
      M.ink(R.pick(DRESS), SURF.block, 0.08);
      for (const sz of [-1, 1]) { const lo = [P.h + 0.4, sz * (P.th - 0.1)], hi = [P.h + rise * 0.72, sz * 0.75]; face([[lx, lo[0], lo[1]], [lx, lo[0] + 0.14, lo[1]], [lx, hi[0] + 0.14, hi[1]], [lx, hi[0], hi[1]]], [1, 0, 0]); }
      M.m.identity(); }
  }
  /* on the belfry's floor: the bell that fell, on its side and cracked, and the broken headstock it hung from */
  const bell = { x: P.tx + 0.55, z: -0.9 };
  { const [x, z] = W(bell.x, bell.z);
    M.m.makeRotationFromEuler(new THREE.Euler(0, yaw + 0.5, Math.PI / 2 - 0.12, 'YXZ')).setPosition(x, fl + 0.48, z);
    M.ink(BRONZE, SURF.plain, 0.12).drum(0, -0.45, 0, 0.5, 0.36, 0.55, 14, false, 0.8).drum(0, 0.1, 0, 0.36, 0.22, 0.3, 14, true, 0.9);
    M.ink(0x5c6e55, SURF.plain, 0.1).drum(0, -0.47, 0, 0.52, 0.5, 0.06, 14, false, 0.9);
    M.m.identity(); Z.circle(x, z, 0.55, fl - 0.5, fl + 0.95);
    const [hx2, hz2] = W(P.tx - 0.3, -1.4); M.ink(OLD, SURF.wood, 0.1).at(hx2, fl + 0.16, hz2, yaw + 1.2).box(0, 0, 0, 0.75, 0.15, 0.16); M.m.identity(); }
  /* the chest, against the south wall's foot inside, its front to the belfry's middle and the door */
  const [chx, chz] = W(P.chest.x, P.chest.z), [tgx, tgz] = W(P.tx + 0.3, -0.5);
  const chest = { id: P.id, x: chx, z: chz, yaw: Math.atan2(-(tgx - chx), -(tgz - chz)), reach: P.reach };

  /* ---- the churchyard: a ring of dry-stone wall, its gate to the south between two posts, a stretch of it tumbled in the
     east; the gravestones mostly south and east of the church, leaning; the ringed cross by the path */
  const Y = P.yard, gateA = Y.at;
  { const n = Math.round(Y.r * Math.PI * 2 / 1.1), half = Y.gate / 2 / Y.r;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
      const off = Math.atan2(Math.sin(am - gateA), Math.cos(am - gateA)); if (Math.abs(off) < half) continue;
      const fell = Math.abs(Math.atan2(Math.sin(am + 0.15), Math.cos(am + 0.15))) < 0.12;   /* the east's tumbled stretch */
      const lx = Y.x + Math.cos(am) * Y.r, lz = Y.z + Math.sin(am) * Y.r, [x, z] = W(lx, lz), y = g(lx, lz), hh = fell ? R.range(0.15, 0.35) : R.range(0.95, 1.15), len = Y.r * (a1 - a0) / 2 + 0.03;
      M.ink(R.pick(k % 5 ? STONE : DARK), SURF.ruin, 0.16).at(x, 0, z, yaw - am - Math.PI / 2).box(0, y - 0.4 + (hh + 0.4) / 2, 0, len, (hh + 0.4) / 2, 0.33 * R.range(0.9, 1.1), 0, 0.8);
      if (!fell && R.chance(0.8)) M.ink(R.pick(DARK), SURF.ruin, 0.12).box(R.range(-0.1, 0.1), y + hh + 0.06, 0, len * 0.9, 0.08, 0.36, R.range(-0.05, 0.05), 0.9);
      M.m.identity();
      if (!fell) Z.box(x, z, len, 0.36, yaw - am - Math.PI / 2, y - 1, y + hh + 0.15);
      if (fell) for (let i = 0; i < 3; i++) { const r2 = Y.r + R.range(-1.4, 1.6), aa = am + R.range(-0.04, 0.04), sx = Y.x + Math.cos(aa) * r2, sz = Y.z + Math.sin(aa) * r2, s = R.range(0.14, 0.28); M.ink(R.pick(STONE), SURF.ruin, 0.15); box(sx, g(sx, sz) + s * 0.4, sz, s * 1.5, s * 0.6, s, R.range(0, 3)); }
    }
    /* the gate's posts, taller */
    for (const s of [-1, 1]) { const a = gateA + s * (half + 0.03), lx = Y.x + Math.cos(a) * Y.r, lz = Y.z + Math.sin(a) * Y.r, y = g(lx, lz); M.ink(R.pick(DRESS), SURF.block, 0.08); box(lx, y + 0.7, lz, 0.28, 1.1, 0.28, R.range(-0.05, 0.05)); M.ink(R.pick(DARK), SURF.ruin, 0.08); box(lx, y + 1.86, lz, 0.33, 0.07, 0.33); const [x, z] = W(lx, lz); Z.circle(x, z, 0.36, y - 1, y + 1.9); }
  }
  /* a gravestone: a slab leaning as the ground took it, a round head on some, a kerb of stones before a few; facing east */
  const stones = [];
  for (let i = 0; i < 60 && stones.length < 20; i++) {
    const lx = R.range(-15, 13), lz = R.chance(0.75) ? R.range(6.2, 15) : R.range(-14, -8);
    if (Math.hypot(lx - Y.x, lz - Y.z) > Y.r - 2.2) continue;
    if (lz < 8 && lx > P.door.x - 1.4) continue;   /* the path along the south side to the door */
    if (Math.hypot(lx - P.cross.x, lz - P.cross.z) < 2) continue;
    if (lz < -7 && lx > -2.5) continue;   /* the heap and the way in from the gate */
    if (lx > hx + 0.6 && lz < 7.5) continue;   /* the path round the east end */
    if (stones.some(([a, b]) => Math.hypot(a - lx, b - lz) < 1.6)) continue;
    stones.push([lx, lz]);
  }
  for (const [lx, lz] of stones) {
    const [x, z] = W(lx, lz), y = g(lx, lz), w = R.range(0.22, 0.36), h = R.range(0.5, 1.05), th = R.range(0.05, 0.08), round = R.chance(0.5);
    M.m.makeRotationFromEuler(new THREE.Euler(R.range(-0.08, 0.08), yaw + R.range(-0.15, 0.15), R.range(-0.2, 0.2), 'YXZ')).setPosition(x, y, z);
    M.ink(R.pick(SLAB), SURF.block, 0.12).box(0, (h - 0.25) / 2, 0, th, (h + 0.25) / 2, w, 0, 0.75);
    if (round) M.log(0, h, 0, w * 0.98, th, 10, 0);
    M.ink(LICH, SURF.plain, 0.1).box(th + 0.005, h * R.range(0.3, 0.7), R.range(-w, w) * 0.4, 0.004, R.range(0.05, 0.12), R.range(0.06, 0.14));
    if (R.chance(0.3)) { M.m.makeRotationY(yaw).setPosition(x, y, z); M.ink(R.pick(DARK), SURF.ruin, 0.12); for (const sz of [-1, 1]) M.box(0.95, 0.06, sz * (w + 0.05), 0.85, 0.1, 0.06); M.box(1.82, 0.06, 0, 0.06, 0.1, w + 0.1); }
    M.m.identity(); Z.circle(x, z, Math.max(w, 0.3), y - 1, y + h + 0.1);
  }
  /* the ringed cross: a stepped base, a shaft, its arms and head, and the ring that binds them, carved in panels */
  { const C = P.cross, [x, z] = W(C.x, C.z), y = g(C.x, C.z), d = 0.13;
    M.at(x, y, z, yaw);
    M.ink(R.pick(DARK), SURF.block, 0.1).box(0, 0.05, 0, 0.75, 0.35, 0.75, 0, 0.8);
    M.ink(R.pick(SLAB), SURF.block, 0.1).box(0, 0.58, 0, 0.5, 0.2, 0.5, 0, 0.85);
    M.ink(R.pick(DRESS), SURF.carved, 0.1).box(0, 0.78 + 1.2, 0, d, 1.2, 0.21, 0, 0.9);
    const cy = 2.85; M.box(0, cy, 0, d, 0.17, 0.82, 0, 1); M.box(0, cy + 0.55, 0, d, 0.38, 0.17, 0, 1);
    for (let k = 0; k < 16; k++) {
      const a0 = k / 16 * Math.PI * 2, a1 = (k + 1) / 16 * Math.PI * 2, r0 = 0.44, r1 = 0.58, p = (r, a, xx) => [xx, cy + Math.sin(a) * r, Math.cos(a) * r];
      face([p(r0, a0, d), p(r1, a0, d), p(r1, a1, d), p(r0, a1, d)], [1, 0, 0]); face([p(r0, a0, -d), p(r1, a0, -d), p(r1, a1, -d), p(r0, a1, -d)], [-1, 0, 0]);
      const m0 = (a0 + a1) / 2; face([p(r1, a0, -d), p(r1, a0, d), p(r1, a1, d), p(r1, a1, -d)], [0, Math.sin(m0), Math.cos(m0)]); face([p(r0, a0, -d), p(r0, a0, d), p(r0, a1, d), p(r0, a1, -d)], [0, -Math.sin(m0), -Math.cos(m0)]);
    }
    M.ink(R.pick(MOSS), SURF.plain, 0.15).box(0.05, 0.42, 0.3, 0.7, 0.03, 0.4, 0, 1);
    M.ink(LICH, SURF.plain, 0.1).box(d + 0.005, 1.6, 0.05, 0.004, 0.2, 0.12);
    M.m.identity(); Z.circle(x, z, 0.8, y - 1, y + 3.5);
  }
  /* ivy up the east gable's face and the tower's north side; ferns along the walls' feet and in the yard */
  for (let i = 0; i < 30; i++) {
    const onT = i % 2, lx = onT ? R.range(T.x0 + 0.2, T.x1 - 0.2) : hx + 0.05, lz = onT ? T.z0 - 0.05 : R.range(-3.6, 3.6), y = B + R.range(0.2, onT ? 9 : 5.2), s = R.range(0.3, 0.75);
    M.ink(R.pick(IVY), SURF.plain, 0.2); box(lx, y, lz, onT ? s : 0.06, s * R.range(0.7, 1.3), onT ? 0.06 : s, 0, 0.8);
  }
  for (let i = 0; i < 90; i++) {
    const nearWall = i < 50, lx = nearWall ? R.range(-hx, hx) : R.range(Y.x - Y.r + 1, Y.x + Y.r - 1), lz = nearWall ? (R.chance(0.5) ? R.range(ni + 0.15, ni + 0.8) : R.range(hz + 0.1, hz + 0.9)) : R.range(Y.z - Y.r + 1, Y.z + Y.r - 1);
    if (Math.hypot(lx - Y.x, lz - Y.z) > Y.r - 0.8 || Math.abs(lx - P.door.x) < 1.2 || heapAt(lx, lz, P) > 0.1 || (lx < -hx && lx > T.x0 - 0.5 && Math.abs(lz) < P.th + 0.4)) continue;
    const [x, z] = W(lx, lz), y = H(x, z), s = R.range(0.3, 0.6), a0 = R.range(0, 6.28);
    M.ink(R.pick(FERN), SURF.plain, 0.15);
    for (let f = 0; f < 5; f++) { const tt2 = a0 + f / 5 * 6.283, cx = Math.cos(tt2), cz = Math.sin(tt2), tip = [x + cx * s * 1.2, y + s * 0.55, z + cz * s * 1.2], sx2 = -cz * s * 0.22, sz2 = cx * s * 0.22;
      M.quad([x - sx2 * 0.3, y, z - sz2 * 0.3], [x + sx2 * 0.3, y, z + sz2 * 0.3], [tip[0] + sx2, tip[1] - 0.08, tip[2] + sz2], [tip[0] - sx2, tip[1] - 0.08, tip[2] - sz2], 0.7, 0.7, 1, 1, 0, 0, 0.3, 0.3);
      M.quad([x + sx2 * 0.3, y, z + sz2 * 0.3], [x - sx2 * 0.3, y, z - sz2 * 0.3], [tip[0] - sx2, tip[1] - 0.08, tip[2] - sz2], [tip[0] + sx2, tip[1] - 0.08, tip[2] + sz2], 0.6, 0.6, 0.85, 0.85, 0, 0, 0.3, 0.3); }
  }
  /* the yews' trunks, thick and fluted */
  for (const [lx, lz, k] of P.yews) { const [x, z] = W(lx, lz), y = g(lx, lz); M.at(x, y - 0.3, z, 0).ink(0x5a3a2a, SURF.wood, 0.12).drum(0, 0, 0, 0.75 * k, 0.5 * k, 3.2 * k, 9, false, 0.8); M.ink(0x4e3324, SURF.wood, 0.1).drum(0.2, 0, -0.15, 0.55 * k, 0.3 * k, 2.4 * k, 7, false, 0.8); M.m.identity(); Z.circle(x, z, 0.75 * k, y - 1, y + 4); }

  const mesh = M.mesh('chapel'); scene.add(mesh);
  /* the yews' crowns: the small leaf on puffs, dark and dense, low and broad as an old yew's are */
  const mat = G.flora && (G.flora.made.leafMats.small || G.flora.made.leafMats.broad);
  if (mat) for (const [lx, lz, k] of P.yews) {
    const [x, z] = W(lx, lz), y = g(lx, lz), V = (a, b, c) => new THREE.Vector3(a, b, c), puffs = [{ c: V(0, 4.6 * k, 0), r: V(3.6 * k, 2.6 * k, 3.6 * k) }, { c: V(0.4, 6.8 * k, -0.3), r: V(2.5 * k, 2.0 * k, 2.5 * k) }];
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.4; puffs.push({ c: V(Math.cos(a) * 2.6 * k, 4.0 * k, Math.sin(a) * 2.6 * k), r: V(2.0 * k, 1.4 * k, 2.0 * k) }); }
    const m = new THREE.Mesh(crownGeo(puffs, rng('chapel:yew:' + lx), [[0.03, 0.06, 0.028], [0.026, 0.052, 0.025], [0.034, 0.066, 0.03]], 0.5), mat);
    m.name = 'chapel:yew'; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
  }
  return { mesh, chest, base: B, floor: fl, bell };
}
