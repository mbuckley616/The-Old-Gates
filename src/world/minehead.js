/* global THREE */
// The old mine head (Session 3713; backlog 1.14, "a land worth leaving the road for"): on the level ground in the south
// wood, between the round tower and the chapel, where nothing to find or fight stood within 145 m. Somebody sank a shaft
// for iron here, long before the vale's people now living, and gave it up: the shaft boarded over, its timber headframe
// still standing over it with the great wheel at its head, the horse gin that wound the rope gone grey in its ring, a
// trestle that carried the tubs out to the ore bin half fallen, and the spoil heaped against the bin. The way up is the
// spoil heap walked, a hop onto the bin's roof, the trestle's deck up to the tipping floor with a gap where its planks
// fell, and a stair of treads nailed up the headframe's north side to the deck under the wheel, where the chest is.
// Timber and spoil, a working place, where the places before it were stone and rock. Everything is built ON the land as
// it is: no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* In world coordinates, square to the world: `x`, `z` the shaft's middle, and every height over the land there. `frame`:
   the headframe's legs stand at ±`half`, its tipping floor at `tip` (from x `tipX0` east), its deck at `deck` (from x
   `deckX0` west of the legs to the east legs). `wheel` the great wheel's middle over the deck and its radius. `bin` the
   ore bin's middle, half its size and its roof; `heap` the spoil heap's ridge, from its foot `a` to its crest `b` at
   `top`, `core` half its flat top and `wide` half its foot; `trestle` the deck from the bin's roof to the tipping floor,
   half its width and the gap where its planks are gone (along x). `treads`: the stair up the north face, each [x, z, top].
   `gin` the horse gin's middle, its drum's radius and its sweep. `from` where the jump-in stands; `chest` on the deck */
export const MINEHEAD = {
  id: 'minehead', reach: 2,
  x: 433, z: 860,
  frame: { half: 1.9, tip: 6.6, tipX0: 0.25, deck: 11.0, deckX0: -3.7 },
  wheel: { y: 12.75, r: 1.45 },
  bin: { at: [13, 0], hx: 2.0, hz: 2.0, top: 4.2 },
  heap: { a: [24, 17], b: [13.6, 2.7], top: 3.4, core: 1.5, wide: 4.6 },
  trestle: { hw: 0.85, gap: [6.3, 8.2] },
  treads: [[0.9, -2.55, 7.33], [0.05, -2.55, 8.07], [-0.8, -2.55, 8.8], [-1.65, -2.55, 9.53], [-2.55, -2.6, 10.27]],
  gin: { at: [0, -17], r: 2.1, arm: 5.5 },
  from: [24, 26],
  chest: [-2.9, 0.7],
};
const P0 = MINEHEAD;
export const mineAt = (dx, dz, P = P0) => [P.x + dx, P.z + dz];
/* the height every part is measured from: the land at the shaft */
export const mineY = (P = P0) => Land.heightAt(P.x, P.z);

/* What the mine head does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in its clearing, the
   ground bare round the shaft, the bin and the gin's ring, and a cart track in from the north-east, grown to a trail */
export function minePaint(g, { stroke, disc }, P = P0) {
  disc(P.x + 4, P.z, 34, '#300000', 6);
  for (const [dx, dz, r] of [[0, 0, 5], [13, 0, 4], [18, 9, 6], [-9, 7, 4]]) { const [x, z] = mineAt(dx, dz, P); disc(x, z, r, '#600000', 2); }
  { const [x, z] = mineAt(...P.gin.at, P); disc(x, z, P.gin.arm + 1.2, '#500000', 1.5); disc(x, z, P.gin.arm - 1.0, '#300000', 1); }
  const pts = [[16, -4], [30, -14], [52, -30], [80, -42], [110, -60]].map(([dx, dz]) => { const [x, z] = mineAt(dx, dz, P); return { x, z }; });
  stroke(pts, 3, '#500000', 2); stroke(pts.slice(0, 3), 1.4, '#700000', 1);
}

const TIMBER = [0x5d5042, 0x564a3d, 0x625545, 0x4f4438], DARKWOOD = 0x3e352c, IRON = 0x4a4642, RUST = [0x5e4334, 0x664836, 0x58402f];
const SPOIL = [0x6b6257, 0x635a50, 0x72695d, 0x5c544b], ROPE = 0x6d6048, MOSS = [0x56603f, 0x5d6844];

/* a face of four corners whose front is the side away from `ref` (as world/boulders.js's) */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
  if (nx * mx + ny * my + nz * mz > 0) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(b, a, d, c, lo, lo, hi, hi);
}

/* a squared timber from a to b (world points), `w` wide and `h` deep, any way it lies: drawn only */
function beam(M, a, b, w, h = w) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1;
  const u = [ux / L, uy / L, uz / L];
  /* a side across it: level, unless it stands upright */
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const C = (p, sv, sn) => [p[0] + v[0] * sv * w / 2 + n[0] * sn * h / 2, p[1] + v[1] * sv * w / 2 + n[1] * sn * h / 2, p[2] + v[2] * sv * w / 2 + n[2] * sn * h / 2];
  const ref = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], S = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) { const [s0, t0] = S[i], [s1, t1] = S[(i + 1) % 4]; face(M, C(a, s0, t0), C(b, s0, t0), C(b, s1, t1), C(a, s1, t1), ref, 0.85, 1); }
  face(M, C(a, 1, 1), C(a, -1, 1), C(a, -1, -1), C(a, 1, -1), ref, 0.8, 0.8); face(M, C(b, 1, 1), C(b, -1, 1), C(b, -1, -1), C(b, 1, -1), ref, 0.9, 0.9);
}

/* a heap of loose spoil, a low mound round x, z: drawn only (the heap that is climbed has its own floor) */
function mound(M, R, x, z, r, h, cols = SPOIL) {
  const n = 9, H = Land.heightAt, ring = (k, y) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + R.range(-0.15, 0.15), q = r * k * R.range(0.85, 1.12); return [x + Math.cos(a) * q, y(x + Math.cos(a) * q, z + Math.sin(a) * q), z + Math.sin(a) * q]; });
  const A = ring(1, (px, pz) => H(px, pz) - 0.3), B = ring(0.55, () => H(x, z) + h * 0.7), top = [x, H(x, z) + h, z], ref = [x, H(x, z) - 1, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; M.ink(R.pick(cols), SURF.plaster, 0.2); face(M, A[i], A[j], B[j], B[i], ref, 0.75, 0.95); M.tri(top, B[j], B[i], 1, 0.95, 0.95); }
}

export function buildMinehead(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('minehead'), M = new Mesher(3713), Y0 = mineY(P), out = {};
  const F = P.frame, hf = F.half, W = (dx, dz) => mineAt(dx, dz, P), pt = (dx, y, dz) => { const [x, z] = W(dx, dz); return [x, Y0 + y, z]; };
  const wood = () => M.ink(R.pick(TIMBER), SURF.wood, 0.08);
  M.at(0, 0, 0, 0);

  /* ---- the shaft: a collar of cribbing round it, boarded over, two boards broken in, black beneath */
  {
    const [x, z] = W(0, 0);
    for (let k = 0; k < 3; k++) for (const [ax, az, bx, bz] of [[-1.7, -1.7, 1.7, -1.7], [-1.7, 1.7, 1.7, 1.7], [-1.7, -1.7, -1.7, 1.7], [1.7, -1.7, 1.7, 1.7]]) { wood(); beam(M, pt(ax, -0.3 + k * 0.24, az), pt(bx, -0.3 + k * 0.24, bz), 0.24, 0.22); }
    M.ink(0x0b0a09, SURF.plain, 0).quad(pt(-1.5, 0.3, -1.5), pt(1.5, 0.3, -1.5), pt(1.5, 0.3, 1.5), pt(-1.5, 0.3, 1.5), 0.2, 0.2, 0.2, 0.2);   /* the dark under the boards */
    for (let i = 0; i < 9; i++) {
      const dz = -1.55 + i * 0.39; if (i === 4 || i === 5) { wood(); beam(M, pt(-1.5, 0.47, dz), pt(-0.2, 0.05, dz + 0.1), 0.34, 0.06); continue; }
      wood(); beam(M, pt(-1.75, 0.47, dz), pt(1.75, 0.47, dz + R.range(-0.04, 0.04)), 0.36, 0.06);
    }
    Z.box(x, z, 1.85, 1.85, 0, H(x, z) - 1, Y0 + 0.44); Z.floor(x, z, 1.85, 1.85, 0, Y0 + 0.5);   /* stood on, broken boards and all */
  }

  /* ---- the headframe: four legs to the deck, girts and braces on each face, struts raking back towards the gin, the
     tipping floor where the tubs came off, the deck under the wheel, and the wheel on its two posts */
  {
    const legs = [[hf, hf], [-hf, hf], [-hf, -hf], [hf, -hf]];
    for (const [dx, dz] of legs) {
      const [x, z] = W(dx, dz), g = H(x, z);
      wood(); beam(M, [x, g - 0.4, z], [x, Y0 + F.deck, z], 0.32);
      M.ink(0x6f6a60, SURF.plaster, 0.12).at(x, g, z, R.range(0, 1)).box(0, 0.05, 0, 0.36, 0.2, 0.36, 0, 0.85); M.at(0, 0, 0, 0);   /* its stone pad */
      Z.box(x, z, 0.2, 0.2, 0, g - 1, Y0 + F.deck - 0.05);
    }
    /* girts round each level and a cross of braces on each face between them */
    const lv = [1.2, 3.9, F.tip - 0.12, 8.8, F.deck - 0.15];
    for (let k = 0; k < lv.length; k++) for (let i = 0; i < 4; i++) {
      const a = legs[i], b = legs[(i + 1) % 4]; wood(); beam(M, pt(a[0], lv[k], a[1]), pt(b[0], lv[k], b[1]), 0.22);
      if (k < lv.length - 1 && !(k === 2 && (i === 3 || i === 2))) {   /* (none across the east face where the trestle comes in, nor the north face where the stair begins) */ wood(); beam(M, pt(a[0], lv[k], a[1]), pt(b[0], lv[k + 1], b[1]), 0.14); if (R.chance(0.7)) { wood(); beam(M, pt(b[0], lv[k], b[1]), pt(a[0], lv[k + 1], a[1]), 0.14); } }
    }
    /* the back struts, from the head down to the north, against the gin's pull */
    for (const sx of [-1, 1]) {
      wood(); beam(M, pt(sx * hf, 8.8, -hf), pt(sx * hf * 1.2, -0.3, -8.2), 0.3);   /* (from the girt under the stair's top, so that none passes through a tread) */
      wood(); beam(M, pt(sx * hf, 4.2, -hf - 0.1), pt(sx * hf * 1.1, 2.0, -6.4), 0.16);
      const [x, z] = W(sx * hf * 1.2, -8.2); Z.box(x, z, 0.25, 0.25, 0, H(x, z) - 1, H(x, z) + 0.9);
    }
    /* the tipping floor, east of the rope, over the shaft's east half and out over the trestle's head */
    {
      const x0 = F.tipX0, x1 = hf + 0.75, [x, z] = W((x0 + x1) / 2, 0);
      for (let dz = -hf + 0.05; dz < hf; dz += 0.42) { wood(); beam(M, pt(x0, F.tip - 0.04, dz + 0.2), pt(x1, F.tip - 0.04, dz + 0.2 + R.range(-0.03, 0.03)), 0.4, 0.08); }
      Z.floor(x, z, (x1 - x0) / 2, hf + 0.1, 0, Y0 + F.tip); Z.box(x, z, (x1 - x0) / 2, hf + 0.1, 0, Y0 + F.tip - 0.3, Y0 + F.tip - 0.06);
      /* a rail on its south side, where it is open over the yard */
      for (const dx of [x0 + 0.1, x1 - 0.1]) { wood(); beam(M, pt(dx, F.tip, hf + 0.05), pt(dx, F.tip + 1.0, hf + 0.05), 0.1); }
      wood(); beam(M, pt(x0, F.tip + 1.0, hf + 0.05), pt(x1, F.tip + 1.0, hf + 0.05), 0.09);
      { const [wx, wz] = W((x0 + x1) / 2, hf + 0.05); Z.box(wx, wz, (x1 - x0) / 2, 0.06, 0, Y0 + F.tip, Y0 + F.tip + 1.05); }
    }
    /* the deck under the wheel, out over the west face on two brackets; a rail round three sides of it */
    {
      const x0 = F.deckX0, x1 = hf + 0.15, [x, z] = W((x0 + x1) / 2, 0);
      for (let dx = x0 + 0.05; dx < x1; dx += 0.4) { wood(); beam(M, pt(dx + 0.2, F.deck - 0.03, -hf - 0.15), pt(dx + 0.2 + R.range(-0.03, 0.03), F.deck - 0.03, hf + 0.15), 0.38, 0.07); }
      for (const dz of [-hf, hf]) { wood(); beam(M, pt(-hf, F.deck - 1.6, dz), pt(x0 + 0.2, F.deck - 0.1, dz), 0.18); wood(); beam(M, pt(-hf, F.deck - 0.12, dz), pt(x0, F.deck - 0.12, dz), 0.2); }
      Z.floor(x, z, (x1 - x0) / 2, hf + 0.15, 0, Y0 + F.deck); Z.box(x, z, (x1 - x0) / 2, hf + 0.15, 0, Y0 + F.deck - 0.3, Y0 + F.deck - 0.06);
      /* the rail: along the south, the west end and the east; the north is open where the stair comes up, west of the
         wheel's post; a post stood at every corner */
      const rail = (a, b) => { wood(); beam(M, pt(a[0], F.deck + 1.0, a[1]), pt(b[0], F.deck + 1.0, b[1]), 0.09); for (const q of [a, b]) { wood(); beam(M, pt(q[0], F.deck, q[1]), pt(q[0], F.deck + 1.05, q[1]), 0.1); }
        const [ax, az] = W(...a), [bx, bz] = W(...b); Z.wall(ax, az, bx, bz, 0.12, Y0 + F.deck, Y0 + F.deck + 1.05); };
      rail([x0 + 0.05, hf + 0.1], [x1 - 0.05, hf + 0.1]); rail([x0 + 0.05, -hf - 0.1], [x0 + 0.05, hf + 0.1]); rail([x1 - 0.05, -hf - 0.1], [x1 - 0.05, hf + 0.1]);
      rail([-0.6, -hf - 0.1], [x1 - 0.05, -hf - 0.1]);
    }
    /* the wheel: its two posts, its axle along x, a rim of sixteen pieces, eight spokes and the hub; and solid as a thin
       plate, so that nobody walks through it on the deck */
    {
      const Wh = P.wheel, r = Wh.r, cy = Wh.y;
      for (const dx of [-0.32, 0.32]) { wood(); beam(M, pt(dx, F.deck, -0.9), pt(dx, cy + 0.15, 0), 0.18); wood(); beam(M, pt(dx, F.deck, 0.9), pt(dx, cy + 0.15, 0), 0.18); }
      M.ink(IRON, SURF.wood, 0.05); beam(M, pt(-0.45, cy, 0), pt(0.45, cy, 0), 0.12);
      const seg = 16, rimAt = (i, k) => { const a = i / seg * 6.283; return pt(0, cy + Math.sin(a) * r * k, Math.cos(a) * r * k); };
      for (let i = 0; i < seg; i++) { M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, rimAt(i, 1), rimAt(i + 1, 1), 0.22, 0.16); }
      for (let i = 0; i < 8; i++) { wood(); beam(M, pt(0, cy, 0), rimAt(i * 2, 0.95), 0.1, 0.08); }
      M.ink(IRON, SURF.wood, 0.05); beam(M, pt(-0.14, cy, 0), pt(0.14, cy, 0), 0.34);
      const [x, z] = W(0, 0); Z.box(x, z, 0.42, r + 0.12, 0, Y0 + F.deck, Y0 + cy + r);
      /* the rope: over the wheel's south side and down into the shaft, with the iron kibble hung on it; and from the
         wheel's north side down to the gin's drum */
      M.ink(ROPE, SURF.cloth, 0.05); beam(M, pt(0, cy, r), pt(0, 4.3, r), 0.05);
      { const [kx, kz] = W(0, r); M.at(kx, Y0 + 3.4, kz, 0.2).ink(RUST[0], SURF.wood, 0.08).drum(0, 0, 0, 0.42, 0.5, 0.85, 10, false); M.ink(IRON, SURF.wood, 0.05).drum(0, 0.85, 0, 0.52, 0.52, 0.05, 10, false); M.at(0, 0, 0, 0);
        M.ink(IRON, SURF.wood, 0.05); beam(M, pt(-0.45, 4.25, r), pt(0, 4.6, r), 0.03); beam(M, pt(0.45, 4.25, r), pt(0, 4.6, r), 0.03); }
      M.ink(ROPE, SURF.cloth, 0.05); beam(M, pt(0, cy + r * 0.2, -r), pt(P.gin.at[0], 1.6, P.gin.at[1] + P.gin.r), 0.05);
    }
  }

  /* ---- the stair of treads nailed up the north face, from the tipping floor's corner up to the deck: each a short plank
     on two brackets, stood on at its top and solid at its edge; their nails long rusted, two of them hang askew */
  {
    for (let i = 0; i < P.treads.length; i++) {
      const [dx, dz, top] = P.treads[i], [x, z] = W(dx, dz), tilt = i === 1 || i === 3 ? 0.07 : 0;
      wood(); beam(M, pt(dx - 0.45, top - 0.05 - tilt, dz), pt(dx + 0.45, top - 0.05 + tilt, dz), 0.6, 0.1);
      for (const s of [-0.3, 0.3]) { wood(); beam(M, pt(dx + s, top - 0.1, dz + 0.25), pt(dx + s, top - 0.75, -hf - 0.05), 0.08); }
      Z.floor(x, z, 0.48, 0.32, 0, Y0 + top); Z.box(x, z, 0.48, 0.32, 0, Y0 + top - 0.25, Y0 + top - 0.04);
    }
  }

  /* ---- the ore bin: a box of planks on six posts, its floor sloped to a chute on its west side, its roof flat and
     planked, where the tubs were tipped through a hatch; solid to its roof */
  {
    const B = P.bin, [x, z] = W(...B.at), top = B.top, bot = 1.6;
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1], [0, 1], [0, -1]]) { const px = B.at[0] + sx * B.hx, pz = B.at[1] + sz * B.hz, [wx, wz] = W(px, pz); wood(); beam(M, [wx, H(wx, wz) - 0.3, wz], pt(px, top, pz), 0.26); }
    for (let y = bot; y < top - 0.1; y += 0.32) for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [1, -1, 1, 1], [-1, -1, -1, 1]]) {
      if (R.chance(0.06)) continue;   /* a board fallen out here and there */
      M.ink(R.chance(0.2) ? DARKWOOD : R.pick(TIMBER), SURF.wood, 0.08); beam(M, pt(B.at[0] + ax * (B.hx - 0.1), y + 0.15, B.at[1] + az * (B.hz - 0.1)), pt(B.at[0] + bx * (B.hx - 0.1), y + 0.15, B.at[1] + bz * (B.hz - 0.1)), 0.06, 0.3);
    }
    for (let dz = -B.hz; dz < B.hz; dz += 0.42) { if (Math.abs(dz) < 0.5 && R.chance(0.6)) continue; wood(); beam(M, pt(B.at[0] - B.hx - 0.1, top, B.at[1] + dz + 0.2), pt(B.at[0] + B.hx + 0.1, top, B.at[1] + dz + 0.2), 0.4, 0.08); }
    M.ink(0x1a1714, SURF.plain, 0).quad(pt(B.at[0] - 0.6, top - 0.05, -0.5), pt(B.at[0] + 0.6, top - 0.05, -0.5), pt(B.at[0] + 0.6, top - 0.05, 0.5), pt(B.at[0] - 0.6, top - 0.05, 0.5), 0.3, 0.3, 0.3, 0.3);   /* the hatch, dark */
    /* the chute, out of its west foot, and the ore that ran out of it and lies under it */
    wood(); beam(M, pt(B.at[0] - B.hx, bot + 0.2, 0), pt(B.at[0] - B.hx - 1.6, bot - 0.7, 0), 0.8, 0.08);
    mound(M, R, ...W(B.at[0] - B.hx - 2.0, 0.3), 1.3, 0.45, RUST);
    Z.box(x, z, B.hx + 0.1, B.hz + 0.1, 0, H(x, z) - 1, Y0 + top - 0.05); Z.floor(x, z, B.hx + 0.1, B.hz + 0.1, 0, Y0 + top);
  }

  /* ---- the spoil heap against the bin: a long ridge of grey rubble from the yard up to the bin's south-east corner, its
     top flat enough to walk and its sides falling away; stood on as drawn (one floor of its own shape), and solid where
     its crest stands over a body's head */
  {
    const Hp = P.heap, [ax, az] = W(...Hp.a), [bx, bz] = W(...Hp.b), L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, yaw = Math.atan2(-uz, ux);   /* its long axis is the floor's x */
    /* its crest, a share t of the way up: from the land at its foot to `top` over the shaft's land at its head; and how far
       that stands over the land under its line there, which its sides fall away from */
    const ha = H(ax, az), crest = (t) => { const u = Math.min(1, Math.max(0, t)); return ha + (Y0 + Hp.top - ha) * Math.pow(u, 0.85); };
    const over = (t) => { const u = Math.min(1, Math.max(0, t)); return crest(u) - H(ax + (bx - ax) * u, az + (bz - az) * u); };
    const rise = (t) => crest(t) - Y0;
    const prof = (e) => { const a = Math.abs(e); return a <= Hp.core ? 1 : a >= Hp.wide ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (a - Hp.core) / (Hp.wide - Hp.core)); };
    const yAt = (lx, lz) => { const t = (lx + L / 2) / L, gx = cx + lx * ux - lz * uz, gz = cz + lx * uz + lz * ux, g = H(gx, gz); return t > 1 ? g : g + Math.max(0, over(t)) * prof(lz); };
    /* drawn: rings across it, every metre and a half, each a row of points over its cross-section */
    const n = Math.ceil(L / 1.1), m = 13, rows = [];
    for (let i = 0; i <= n; i++) {
      const lx = -L / 2 + i / n * L, row = [];
      for (let j = 0; j <= m; j++) { const lz = -Hp.wide - 0.6 + j / m * (Hp.wide + 0.6) * 2 + (j % m ? R.range(-0.3, 0.3) : 0), gx = cx + lx * ux - lz * uz, gz = cz + lx * uz + lz * ux, edge = j === 0 || j === m; row.push([gx, edge ? H(gx, gz) - 0.25 : yAt(lx, lz) + R.range(-0.06, 0.12), gz]); }
      rows.push(row);
    }
    const ref = [cx, Y0 - 6, cz];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { M.ink(R.chance(0.04) ? R.pick(RUST) : R.pick(SPOIL), SURF.plaster, 0.1); face(M, rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], ref, 0.9, 1); }
    /* its head, where it ends against the bin: a face of rubble down to the ground */
    { const r = rows[n]; for (let j = 0; j < m; j++) { const a = r[j], b = r[j + 1]; M.ink(R.pick(SPOIL), SURF.plaster, 0.2); face(M, a, b, [b[0] + ux * 0.6, H(b[0], b[2]) - 0.3, b[2] + uz * 0.6], [a[0] + ux * 0.6, H(a[0], a[2]) - 0.3, a[2] + uz * 0.6], [cx, Y0 + 1, cz], 0.8, 0.7); } }
    const f = Z.floor(cx, cz, L / 2 + 0.3, Hp.wide, yaw, (lx, lz) => yAt(lx, lz)); void f;
    /* solid where its crest is over a head's height: in pieces along its top third, each to its lower end */
    for (let t = 0.5; t < 1; t += 0.125) { const lx = -L / 2 + (t + 0.0625) * L, gx = cx + lx * ux, gz = cz + lx * uz; Z.box(gx, gz, L * 0.0625, Hp.core * 0.8, yaw, H(gx, gz) - 1, Y0 + rise(t) - 0.35); }
    /* stones and lumps of ore on it and round its foot */
    for (let i = 0; i < 26; i++) { const lx = R.range(-L / 2, L / 2), lz = R.range(-Hp.wide, Hp.wide), gx = cx + lx * ux - lz * uz, gz = cz + lx * uz + lz * ux, s = R.range(0.1, 0.28); M.at(gx, yAt(lx, lz), gz, R.range(0, 6)).ink(R.pick(SPOIL), SURF.plaster, 0.1).box(0, s * 0.3, 0, s * 1.2, s * 0.6, s, 0, 0.8); }
    M.at(0, 0, 0, 0);
  }

  /* ---- the trestle: a deck of planks on rails from the bin's roof up to the tipping floor, on two bents; a stretch of its
     planks gone, the rails over the gap bent down, and a tub that came off it lying on its side in the yard */
  {
    const T = P.trestle, xa = P.bin.at[0] - P.bin.hx - 0.1, ya = P.bin.top, xb = hf + 0.75, yb = F.tip, yAt = (dx) => ya + (xa - dx) / (xa - xb) * (yb - ya);
    const [g0, g1] = T.gap;
    for (let dx = xb + 0.05; dx < xa; dx += 0.36) {
      if (dx + 0.18 > g0 && dx + 0.18 < g1) continue;
      wood(); beam(M, pt(dx + 0.18, yAt(dx + 0.18) - 0.04, -T.hw), pt(dx + 0.18, yAt(dx + 0.18) - 0.04, T.hw + R.range(-0.04, 0.04)), 0.32, 0.07);
    }
    for (const s of [-1, 1]) {
      M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, pt(xb, yb - 0.2, s * (T.hw - 0.12)), pt(g0, yAt(g0) - 0.2, s * (T.hw - 0.12)), 0.22, 0.3); beam(M, pt(g1, yAt(g1) - 0.2, s * (T.hw - 0.12)), pt(xa, ya - 0.2, s * (T.hw - 0.12)), 0.22, 0.3);
      M.ink(IRON, SURF.wood, 0.05); beam(M, pt(xb, yb + 0.03, s * 0.45), pt(g0, yAt(g0) + 0.03, s * 0.45), 0.06, 0.06); beam(M, pt(g1, yAt(g1) + 0.03, s * 0.45), pt(xa, ya + 0.03, s * 0.45), 0.06, 0.06);
      beam(M, pt(g0, yAt(g0) + 0.03, s * 0.45), pt(g0 + 0.9, yAt(g0) - 1.0, s * 0.45 + 0.1), 0.06, 0.06);   /* the rails over the gap, bent down */
      beam(M, pt(g1, yAt(g1) + 0.03, s * 0.45), pt(g1 - 0.7, yAt(g1) - 0.9, s * 0.45 - 0.1), 0.06, 0.06);
    }
    /* the bents: two legs and a cap and a cross brace each */
    for (const bx of [4.8, 9.6]) {
      const y = yAt(bx) - 0.35;
      for (const s of [-1, 1]) { const [x, z] = W(bx, s * (T.hw + 0.35)); wood(); beam(M, [x, H(x, z) - 0.3, z], pt(bx, y, s * (T.hw - 0.05)), 0.24); Z.box(x, z, 0.16, 0.16, 0, H(x, z) - 1, H(x, z) + 1.5); }
      wood(); beam(M, pt(bx, y, -T.hw - 0.1), pt(bx, y, T.hw + 0.1), 0.24); wood(); beam(M, pt(bx, 0.6, -T.hw - 0.3), pt(bx, y - 0.2, T.hw + 0.1), 0.12);
    }
    /* stood on as a slope, in two floors either side of the gap, and solid under each so nobody walks into its edge */
    const run = (d0, d1) => { const [x, z] = W((d0 + d1) / 2, 0); Z.floor(x, z, (d1 - d0) / 2, T.hw, 0, (lx) => Y0 + yAt((d0 + d1) / 2 + lx)); Z.box(x, z, (d1 - d0) / 2, T.hw, 0, Y0 + Math.min(yAt(d0), yAt(d1)) - 0.6, Y0 + Math.min(yAt(d0), yAt(d1)) - 0.1); };
    run(xb, g0); run(g1, xa);
    /* the tub that came off, on its side under the gap, its ore spilled */
    { const [x, z] = W(7.4, 2.4), g = H(x, z); M.at(x, g + 0.5, z, 0.4).ink(IRON, SURF.wood, 0.06).box(0, 0, 0, 0.55, 0.45, 0.4, 0, 0.9); M.ink(RUST[1], SURF.wood, 0.08).box(0, 0, 0.42, 0.5, 0.4, 0.03, 0, 0.9);
      M.ink(IRON, SURF.wood, 0.05).log(-0.35, -0.2, -0.45, 0.2, 0.05, 8, 0).log(0.35, -0.2, -0.45, 0.2, 0.05, 8, 0); M.at(0, 0, 0, 0);
      Z.box(x, z, 0.6, 0.5, 0.4, g - 1, g + 0.9); mound(M, R, x + 0.3, z + 1.1, 1.0, 0.3, RUST); }
  }

  /* ---- the horse gin: a great drum on an upright post, its sweep arm out to where the horse was yoked, the ring the horse
     wore in the ground (the paint); grey and silvered with weather, its rope slack */
  {
    const Gn = P.gin, [x, z] = W(...Gn.at), g = H(x, z);
    wood(); beam(M, [x, g - 0.3, z], [x, g + 3.4, z], 0.36);
    for (let k = 0; k < 4; k++) { const a = 0.3 + k * Math.PI / 2, ex = x + Math.cos(a) * (Gn.r + 0.7), ez = z + Math.sin(a) * (Gn.r + 0.7); wood(); beam(M, [ex, H(ex, ez) - 0.2, ez], [x + Math.cos(a) * (Gn.r - 0.4), g + 1.25, z + Math.sin(a) * (Gn.r - 0.4)], 0.2); Z.circle(ex, ez, 0.18, H(ex, ez) - 1, H(ex, ez) + 1); }   /* the four legs it stands on */
    M.at(x, g + 1.2, z, 0.3).ink(R.pick(TIMBER), SURF.wood, 0.08).drum(0, 0, 0, Gn.r, Gn.r, 0.9, 16, true);
    M.ink(DARKWOOD, SURF.wood, 0.06).drum(0, -0.1, 0, Gn.r + 0.12, Gn.r + 0.12, 0.12, 16, true).drum(0, 0.9, 0, Gn.r + 0.12, Gn.r + 0.12, 0.12, 16, true); M.at(0, 0, 0, 0);
    M.ink(ROPE, SURF.cloth, 0.05); for (let k = 0; k < 3; k++) M.at(x, g + 1.45 + k * 0.22, z, 0).drum(0, 0, 0, Gn.r + 0.04, Gn.r + 0.04, 0.08, 16, false); M.at(0, 0, 0, 0);   /* the rope's turns still on it */
    for (const [a, len] of [[0.6, Gn.arm], [0.6 + Math.PI, 1.6]]) { const [ex, ez] = [x + Math.cos(a) * len, z + Math.sin(a) * len]; wood(); beam(M, [x, g + 2.6, z], [ex, g + 1.1, ez], 0.24); }
    { const a = 0.6, [ex, ez] = [x + Math.cos(a) * Gn.arm, z + Math.sin(a) * Gn.arm]; wood(); beam(M, [ex, g + 1.1, ez], [ex, H(ex, ez) - 0.2, ez], 0.16); }   /* the arm's end fallen to the ground on its prop */
    wood(); beam(M, [x - 0.5, g + 3.3, z], [x + 0.5, g + 3.3, z], 0.2);   /* the cross piece at its head, where the frame once held it */
    Z.circle(x, z, Gn.r + 0.15, g - 1, g + 2.3);
  }

  /* ---- the yard: a stack of pit props, a fallen lean-to where the smith sharpened the picks, a broken barrow, rails left
     in a pile, a pick and a shovel; a little moss on whatever has lain longest */
  {
    { const [x, z] = W(-5, 9), g = H(x, z); for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) { M.at(x, g + 0.14 + r * 0.25, z - 1.0 + i * 0.27 + r * 0.13, 0).ink(R.chance(0.15) ? R.pick(MOSS) : R.pick(TIMBER), SURF.wood, 0.08).log(0, 0, 0, 0.13, 1.6 + R.range(-0.1, 0.1), 7, 0); }
      M.at(0, 0, 0, 0); Z.box(x, z - 0.4, 1.7, 0.8, 0, g - 1, g + 1.0); }
    { const [x, z] = W(-10, 4), g = H(x, z);   /* the lean-to: its back posts standing, its front fallen, the roof slid to the ground */
      for (const dz of [-1.5, 1.5]) { wood(); beam(M, [x - 1.2, g - 0.2, z + dz], [x - 1.2, g + 2.4, z + dz], 0.16); }
      wood(); beam(M, [x - 1.2, g + 2.35, z - 1.6], [x - 1.2, g + 2.35, z + 1.6], 0.16);
      for (let dz = -1.6; dz < 1.6; dz += 0.32) { M.ink(R.chance(0.25) ? DARKWOOD : R.pick(TIMBER), SURF.wood, 0.08); beam(M, [x - 1.15, g + 2.3, z + dz + 0.16], [x + 1.3, g + 0.1, z + dz + 0.16 + R.range(-0.1, 0.1)], 0.3, 0.05); }
      M.at(x - 0.4, g, z + 0.9, 0.3).ink(0x6f6a60, SURF.plaster, 0.12).box(0, 0.3, 0, 0.35, 0.3, 0.35, 0, 0.85);   /* the forge's block */
      M.ink(0x2a2522, SURF.plaster, 0.1).box(0, 0.62, 0, 0.25, 0.03, 0.25, 0, 0.9); M.at(0, 0, 0, 0);
      Z.box(x - 1.2, z, 0.12, 1.65, 0, g - 1, g + 2.4); }
    { const [x, z] = W(9, -6), g = H(x, z); for (let i = 0; i < 4; i++) { M.ink(IRON, SURF.wood, 0.05); beam(M, [x - 1.6, g + 0.06 + i * 0.07, z + i * 0.18 - 0.3], [x + 1.6, g + 0.06 + i * 0.07, z + i * 0.18 - 0.25 + R.range(-0.15, 0.15)], 0.08, 0.07); } }
    { const [x, z] = W(-3.5, 4.2), g = H(x, z); M.ink(IRON, SURF.wood, 0.05); beam(M, [x, g + 0.04, z], [x + 0.9, g + 0.08, z + 0.2], 0.04); M.ink(RUST[2], SURF.wood, 0.06); beam(M, [x - 0.05, g + 0.03, z - 0.25], [x + 0.05, g + 0.12, z + 0.25], 0.06); }
    { const [x, z] = W(4.2, -4), g = H(x, z); M.at(x, g + 0.32, z, 1.1).ink(R.pick(TIMBER), SURF.wood, 0.08).box(0, 0, 0, 0.45, 0.22, 0.32, 0.3, 0.85); M.ink(DARKWOOD, SURF.wood, 0.06).log(0.6, -0.1, 0, 0.22, 0.05, 8, 1.57); M.at(0, 0, 0, 0); }
    mound(M, R, ...W(-8, -6), 2.4, 0.9, RUST);   /* the ore they had out and never carried */
    mound(M, R, ...W(20, -5), 3.2, 1.1);
  }

  /* ---- the chest, on the deck by the wheel, facing the head of the stair */
  {
    const [cx, cz] = W(...P.chest), [tx, tz] = W(-2.0, -1.4);
    out.chest = { id: P.id, x: cx, z: cz, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };
  }

  const mesh = M.mesh('minehead'); mesh.castShadow = true; scene.add(mesh);
  return { mesh, ...out };
}
