/* global THREE */
// The rockfall (Session 3695; backlog 1.14, "a land worth leaving the road for"): in the open meadow under the bare
// mountain of the vale's far west, where nothing to find or fight stood within 140 m. Long ago a piece of the mountain's
// face came down, and its blocks rolled and slid out across the sheep's grazing: a field of them, from stones you could
// sit on to one the size of a house, lying where they stopped, with the furrows they ploughed still bare behind them. The
// biggest came to rest on the end of a shepherd's stone hut and crushed it; another broke through the field wall and lies
// in the gap; a pine they carried down lies pinned under a third. The way up is a run of hops from block to block, a
// slab that fell leaning against a greater block and is walked up, a crack to jump, two more blocks, and the great block,
// where somebody left a chest. Everything is built ON the land as it is: no height of the vale changes. Every size,
// colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* In world coordinates, laid out square to the world: `x`, `z` the field's middle. Each block is { at: [dx, dz], hx, hz
   (half its size along the world's x and z before it is turned), yaw, top } with `top` the height of its top over the
   ground at the field's middle, so that the way's rises are its own and not the land's. `way` is the way up, in order;
   `slab` the slab that leans from the third block of the way up onto `mid`, walked up from `y0` to `y1` along z, `hw`
   half its width; then `crack` (the block over the crack), `step`, and `great`, the great block. `lie` are the blocks
   that are not the way: none stands within reach of a block of the way. `hut` the shepherd's hut, `hx`, `hz` half its
   outside; `wall` the field wall's line, x and z0 to z1, with the gap it was broken at; `pine` the pinned tree; `from`
   where the jump-in stands, in the meadow to the north-east; `chest` where on the great block the chest stands */
export const BOULDERS = {
  id: 'boulders', reach: 1,
  x: -776, z: 470,
  way: [
    { at: [2, -16], hx: 1.6, hz: 2.0, yaw: 0.25, top: 0.8 },
    { at: [-1.5, -11], hx: 1.5, hz: 1.8, yaw: -0.3, top: 1.9 },
    { at: [-4, -6], hx: 1.8, hz: 2.2, yaw: 0.1, top: 3.0 },
  ],
  slab: { x: -4.5, z0: -4.4, z1: 3.6, hw: 1.25, y0: 3.1, y1: 6.05, th: 0.55 },
  mid: { at: [-5, 7], hx: 3.6, hz: 4.0, yaw: 0.05, top: 6.3 },
  crack: { at: [-4.5, 15.0], hx: 2.8, hz: 2.4, yaw: -0.08, top: 7.1 },
  step: { at: [1.5, 15.5], hx: 2.4, hz: 2.2, yaw: 0.12, top: 8.0 },
  great: { at: [5, 25], hx: 4.5, hz: 6.5, yaw: 0.04, top: 8.9 },
  lie: [
    { at: [16, 2], hx: 3.0, hz: 2.4, yaw: 0.7, top: 4.6, tilt: [0.08, -0.05] },
    { at: [-15, -9], hx: 2.6, hz: 1.7, yaw: -0.5, top: 1.6, tilt: [0.18, 0.06] },
    { at: [-17, 9], hx: 2.6, hz: 2.0, yaw: 0.35, top: 3.4, tilt: [-0.1, 0.12] },   /* in the field wall's gap */
    { at: [19, 19], hx: 2.4, hz: 2.6, yaw: -0.2, top: 2.0, tilt: [0.14, 0] },
    { at: [11, -24], hx: 1.6, hz: 1.1, yaw: 1.1, top: 0.2, tilt: [0.2, 0.1] },
    { at: [-12, 30], hx: 2.4, hz: 1.9, yaw: 0.9, top: 3.9, tilt: [0.06, 0.1] },   /* on the pine */
    { at: [10, 40], hx: 1.4, hz: 1.5, yaw: 0.3, top: 1.6, tilt: [-0.16, 0.1] },
    { at: [-22, -22], hx: 1.8, hz: 1.3, yaw: 0.2, top: 0.6, tilt: [0.12, -0.2] },
    { at: [24, -9], hx: 1.2, hz: 0.8, yaw: 0.6, top: -0.6, tilt: [0.25, 0] },
    { at: [-26, 22], hx: 2.2, hz: 1.4, yaw: -0.9, top: 2.4, tilt: [0.2, -0.08] },
    { at: [8, -10], hx: 1.5, hz: 1.0, yaw: 0.4, top: -0.4, tilt: [0.15, 0.2] },
    { at: [-11, 19], hx: 1.3, hz: 1.0, yaw: -0.7, top: 0.9, tilt: [-0.2, 0.1] },
    { at: [-24, 4], hx: 1.6, hz: 1.2, yaw: 1.3, top: 1.2, tilt: [0.1, 0.22] },
    { at: [3, 34], hx: 1.1, hz: 0.9, yaw: 0.1, top: 1.6, tilt: [0.2, -0.2] },
    { at: [27, 8], hx: 1.4, hz: 1.0, yaw: 2.0, top: -0.7, tilt: [0.1, 0.1] },
    { at: [-30, -4], hx: 3.2, hz: 2.2, yaw: 0.5, top: 4.5, tilt: [0.05, 0.12] },
  ],
  hut: { at: [11.6, 22], hx: 2.8, hz: 1.9, wall: 1.7, ridge: 3.3 },
  wall: { x: -17, z0: -46, z1: 48, gap: [5.2, 12.8], h: 1.1 },
  pine: { from: [-19, 33], to: [-4, 27] },
  from: [22, -38],
  chest: [3.2, 28.5],
};
const P0 = BOULDERS;
export const bouldersAt = (dx, dz, P = P0) => [P.x + dx, P.z + dz];
/* the height every block's top is measured from: the land at the field's middle */
export const baseY = (P = P0) => Land.heightAt(P.x, P.z);
/* the world height of a block's top */
export const topOf = (b, P = P0) => baseY(P) + b.top;

/* What the field does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in it, the grass worn to
   earth round the blocks' feet and along the furrows they ploughed down from the mountain's foot. It changes no height */
export function bouldersPaint(g, { stroke, disc }, P = P0) {
  disc(P.x, P.z + 6, 44, '#300000', 6);
  const blocks = [...P.way, P.mid, P.crack, P.step, P.great, ...P.lie];
  for (const b of blocks) { const [x, z] = bouldersAt(b.at[0], b.at[1], P); disc(x, z, Math.max(b.hx, b.hz) + 1.4, '#6a0000', 2); }
  /* each big one's furrow, from the south-west where they came down, worn bare and grown half over */
  for (const b of [P.great, P.mid, P.lie[0], P.lie[2], P.lie[5], P.lie[3]]) {
    const [x, z] = bouldersAt(b.at[0], b.at[1], P), pts = [];
    for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push({ x: x - 34 * (1 - t) - 2 * Math.sin(t * 3 + b.at[0]), z: z + 40 * (1 - t) }); }
    stroke(pts, Math.min(b.hx, b.hz) * 1.3, '#500000', 2.5);
  }
  /* the sheep's path round to the hut's door */
  const pts = []; for (const [dx, dz] of [[30, -5], [22, 8], [15, 17], [12.5, 19.6]]) { const [x, z] = bouldersAt(dx, dz, P); pts.push({ x, z }); }
  stroke(pts, 1.1, '#500000', 1);
}

const GREYS = [0x8c887f, 0x88847b, 0x908c83, 0x85817a, 0x8a867d];   /* the mountain's own pale rock, weathered */
const DARK = [0x6a665f, 0x625f58, 0x716d65];                                  /* its foot, where the grass keeps it damp */
const LICHEN = [0x7a7d66, 0x74775f, 0x83836f, 0x7d7f6c], MOSS = [0x56603f, 0x5d6844];
const DRY = [0x8f897c, 0x857f73, 0x999386, 0x7d776c];               /* the wall's and the hut's field stone */
const THATCH = [0x7d6a45, 0x735f3d, 0x6a5737], TIMBER = 0x4a3c2e, BARK = 0x4f4034, NEEDLES = [0x3f5236, 0x4a5c3c, 0x3a4a31];

/* a face of four corners whose front is the side away from `ref` (as world/updraft.js's) */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
  if (nx * mx + ny * my + nz * mz > 0) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(b, a, d, c, lo, lo, hi, hi);
}

/* One block of the mountain's rock, broken off it, into M (whose frame is the world's), with its solid and the floor of
   its top into Z. Its plan is its box with the corners knocked off and each side broken at its middle, every corner
   pushed in or out; it is wider at its foot, leans a little, bellies and narrows as it rises, and its top's rim is
   worn round, so it is no box. Its top is level at `top` (a world height), or, with `tilt` [along its x, along its z],
   a plane through `top` at its middle that falls so many metres a metre; it is stood on to its outline. `foot` is where
   it begins, under the land. Gives its outline at the top, for what lies on it */
function block(M, Z, R, x, z, hx, hz, yaw, top, foot, tilt) {
  const c = Math.cos(yaw), s = Math.sin(yaw), pts = [], k = Math.min(hx, hz), [ta, tb] = tilt || [0, 0];
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const ch = k * R.range(0.18, 0.45);
    /* a corner of the box, cut across: two points, each along one of the corner's edges */
    const a = [sx * hx, sz * (hz - ch)], b = [sx * (hx - ch), sz * hz];
    for (const q of sx * sz > 0 ? [a, b] : [b, a]) pts.push([q[0] + R.range(-0.1, 0.1) * k, q[1] + R.range(-0.1, 0.1) * k]);
  }
  /* each side broken at its middle: a point half way between two corners, pushed out or in */
  const P8 = [];
  for (let j = 0; j < pts.length; j++) {
    const a = pts[j], b = pts[(j + 1) % pts.length]; P8.push(a);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > k * 0.9) { const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, d = R.range(-0.08, 0.12) * k; P8.push([(a[0] + b[0]) / 2 + nx * d * Math.sign(a[0] * nx + a[1] * nz || 1), (a[1] + b[1]) / 2 + nz * d * Math.sign(a[0] * nx + a[1] * nz || 1)]); }
  }
  const n = P8.length, tall = top - foot, lean = [R.range(-0.07, 0.07) * k, R.range(-0.07, 0.07) * k];
  const W = (q, sc, t) => { const qx = q[0] * sc + lean[0] * t, qz = q[1] * sc + lean[1] * t; return [x + qx * c + qz * s, z - qx * s + qz * c, qx, qz]; };
  const yTop = (qx, qz) => top - ta * qx - tb * qz;
  /* the rings, from the foot up: [how far up (0 to 1, the last ones under the top's own rim), scale, how far each corner wanders] */
  const rings = [[0, 1.12, 0.06], [0.3, 1.07, 0.06], [0.55, 1.05, 0.05], [0.78, 1.02, 0.05], [0.93, 0.99, 0.03], [1, 0.93, 0.02]];
  const R2 = rings.map(([t, sc, w]) => P8.map((q) => {
    const p = W([q[0] * (1 + R.range(-w, w)), q[1] * (1 + R.range(-w, w))], sc, t), yt = yTop(p[2], p[3]);
    const y = t >= 1 ? yt : t > 0.9 ? yt - Math.min(0.35, tall * 0.1) : foot + (yt - foot) * t * 0.92;
    return [p[0], y, p[1]];
  }));
  const ref = [x, (foot + top) / 2, z];
  for (let r = 0; r < R2.length - 1; r++) {
    const A = R2[r], B = R2[r + 1], lo = 0.62 + 0.38 * r / (R2.length - 1), hi = 0.62 + 0.38 * (r + 1) / (R2.length - 1);
    for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; M.ink(r === 0 ? R.pick(DARK) : R.chance(0.04) ? R.pick(LICHEN) : R.pick(GREYS), SURF.plaster, 0.18); face(M, A[j], A[j2], B[j2], B[j], ref, lo, hi); }
  }
  /* the top: the rim, an uneven ring inside it, and its middle; lichen and moss here and there */
  const T = R2[R2.length - 1], I = P8.map((q) => { const p = W([q[0] * R.range(0.5, 0.62), q[1] * R.range(0.5, 0.62)], 0.93, 1); return [p[0], yTop(p[2], p[3]) + R.range(-0.04, 0.07), p[1]]; });
  const mid = [x + lean[0] * c + lean[1] * s, top + 0.04, z - lean[0] * s + lean[1] * c], topInk = () => M.ink(R.chance(0.15) ? R.pick(LICHEN) : R.pick(GREYS), SURF.plaster, 0.12);
  for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; topInk(); face(M, T[j], T[j2], I[j2], I[j], [mid[0], mid[1] - 5, mid[2]], 0.97, 1.02); topInk().tri(mid, I[j2], I[j], 1.03, 1.02, 1.02); }
  /* solid as drawn: its flared foot to a third of its height, and above that to the rim of its top, from under the land
     to the lowest of its top; and stood on to that rim, its top's own plane (a floor held inside the outline alone) */
  const at = (sc, t) => P8.map((q) => W(q, sc, t)), foot3 = at(1.09, 0.15), rim = at(0.99, 0.85), lowTop = Math.min(...T.map((q) => q[1]));
  Z.prism(foot3.map((q) => [q[0], q[1]]), foot - 1, foot + (lowTop - foot) * 0.3);
  Z.prism(rim.map((q) => [q[0], q[1]]), foot - 1, lowTop - 0.02);
  const local = rim.map((q) => [q[2], q[3]]), inside = (lx, lz) => { let c2 = false; for (let i = 0, j = local.length - 1; i < local.length; j = i++) { const [xi, zi] = local[i], [xj, zj] = local[j]; if ((zi > lz) !== (zj > lz) && lx < (xj - xi) * (lz - zi) / (zj - zi) + xi) c2 = !c2; } return c2; };
  const f = Z.floor(x, z, hx * 1.25 + k * 0.2, hz * 1.25 + k * 0.2, yaw, ta || tb ? (lx, lz) => yTop(lx, lz) : top); f.in = inside;
  return rim.map((q) => [q[0], q[1]]);
}

/* a stone of the field, small enough to step over or onto: drawn only */
function stone(M, R, x, z, r) {
  const y = Land.heightAt(x, z), yaw = R.range(0, 6.28);
  M.at(x, y, z, yaw).ink(R.pick(GREYS), SURF.plaster, 0.18).box(0, r * 0.25, 0, r * R.range(0.9, 1.4), r * 0.55, r, 0, 0.75);
  M.at(0, 0, 0, 0);
}

export function buildBoulders(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('boulders'), M = new Mesher(3695), Y0 = baseY(P), out = {};
  M.at(0, 0, 0, 0);
  /* the lowest land under a block's plan, for its foot */
  const low = (x, z, r) => { let m = H(x, z); for (let a = 0; a < 6.28; a += 0.785) m = Math.min(m, H(x + Math.cos(a) * r, z + Math.sin(a) * r)); return m; };
  const put = (b) => { const [x, z] = bouldersAt(b.at[0], b.at[1], P), r = Math.hypot(b.hx, b.hz); return block(M, Z, R, x, z, b.hx, b.hz, b.yaw, Y0 + b.top, low(x, z, r) - 0.8, b.tilt); };

  /* ---- the way up: three blocks, the slab, the block it leans on, the block over the crack, a step, the great block */
  for (const b of P.way) put(b);
  put(P.mid); put(P.crack); put(P.step);
  const great = put(P.great);
  {
    /* the slab: a plate of the face that came down whole and fell leaning, its foot on the third block, its head on the
       shoulder of the block beyond. Its top is walked up; under it is a dark hollow nobody goes into */
    const S = P.slab, L = S.z1 - S.z0, hz = L / 2, cz = (S.z0 + S.z1) / 2, [x, z] = bouldersAt(S.x, cz, P), y0 = Y0 + S.y0, y1 = Y0 + S.y1;
    const yAt = (lz) => y0 + (lz + hz) / L * (y1 - y0), th = S.th;
    const corner = (sx, lz, d) => [x + sx * S.hw, yAt(lz) - d, z + lz];
    const ends = [-hz, -hz * 0.35, hz * 0.3, hz];
    for (let i = 0; i < ends.length - 1; i++) {
      const a = ends[i], b = ends[i + 1], A = [corner(-1, a, 0), corner(1, a, 0)], B = [corner(-1, b, 0), corner(1, b, 0)];
      M.ink(R.chance(0.35) ? R.pick(LICHEN) : R.pick(GREYS), SURF.plaster, 0.12).quad(A[0], B[0], B[1], A[1], 0.98, 0.98, 1, 1);
      for (const sx of [-1, 1]) { const p = [x + sx * S.hw, yAt(a), z + a], q = [x + sx * S.hw, yAt(b), z + b]; M.ink(R.pick(GREYS), SURF.plaster, 0.12); face(M, p, q, [q[0], q[1] - th, q[2]], [p[0], p[1] - th, p[2]], [x, yAt((a + b) / 2) - th / 2, z + (a + b) / 2], 0.85, 0.7); }
      M.ink(0x6f6a60, SURF.plaster, 0.1).quad([x - S.hw, yAt(a) - th, z + a], [x + S.hw, yAt(a) - th, z + a], [x + S.hw, yAt(b) - th, z + b], [x - S.hw, yAt(b) - th, z + b], 0.5, 0.5, 0.5, 0.5);   /* its underside, in its own shade */
      /* solid as it stands, each stretch to the lower end of its top, so that nobody is stopped walking up it */
      Z.box(x, z + (a + b) / 2, S.hw, (b - a) / 2, 0, H(x, z + (a + b) / 2) - 1, yAt(a) - 0.05);
    }
    M.ink(R.pick(GREYS), SURF.plaster, 0.12).quad([x + S.hw, y0, z - hz], [x - S.hw, y0, z - hz], [x - S.hw, y0 - th, z - hz], [x + S.hw, y0 - th, z - hz], 0.9, 0.9, 0.75, 0.75);
    Z.floor(x, z, S.hw, hz, 0, (lx, lz) => yAt(lz));
  }

  /* ---- the blocks that are not the way */
  const lie = P.lie.map(put);

  /* ---- the great block's top: a few stones the fall left on it, moss in its hollows, and the chest */
  {
    const t = Y0 + P.great.top;
    for (let i = 0; i < 6; i++) {
      const q = great[R.int(0, great.length - 1)], [gx, gz] = bouldersAt(P.great.at[0], P.great.at[1], P), u = R.range(0.55, 0.8);
      const x = gx + (q[0] - gx) * u, z = gz + (q[1] - gz) * u, r = R.range(0.18, 0.4);
      M.at(x, t, z, R.range(0, 6)).ink(R.pick(GREYS), SURF.plaster, 0.18).box(0, r * 0.4, 0, r * 1.3, r * 0.5, r, 0, 0.8);
    }
    for (let i = 0; i < 4; i++) { const [x, z] = bouldersAt(P.great.at[0] + R.range(-2.5, 2.5), P.great.at[1] + R.range(-4, 2), P); M.at(x, t + 0.03, z, R.range(0, 3)).ink(R.pick(MOSS), SURF.plaster, 0.15).box(0, 0, 0, R.range(0.25, 0.5), 0.03, R.range(0.2, 0.35), 0, 1); }
    M.at(0, 0, 0, 0);
    const [cx, cz] = bouldersAt(P.chest[0], P.chest[1], P), [tx, tz] = bouldersAt(P.chest[0], P.chest[1] - 6, P);
    out.chest = { id: P.id, x: cx, z: cz, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };
  }

  /* ---- the shepherd's hut: four walls of field stone with a gable at the east end, its west end under the great block.
     The roof came down: half of it lies in the hut, its thatch black and its rafters broken, and the half that still
     stands sags. A door on the north side, its leaf off and lying in the grass; a hearth stone, a stool */
  {
    const U = P.hut, [hx0, hz0] = bouldersAt(U.at[0], U.at[1], P), g = H(hx0, hz0), cut = P.x + P.great.at[0] + P.great.hx * 0.95;   /* the great block's east face: no wall west of it */
    const course = (ax, az, bx, bz, h, th) => {
      /* a dry wall from a to b: courses of stones of the field, laid without mortar, each its own size and shade */
      const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, yaw = Math.atan2(-uz, ux);
      for (let y = 0, row = 0; y < h - 0.05; row++) {
        const sh = Math.min(R.range(0.2, 0.32), h - y);
        for (let d = (row % 2) * 0.25; d < L - 0.05;) {
          const w = Math.min(R.range(0.35, 0.6), L - d), x = ax + ux * (d + w / 2), z = az + uz * (d + w / 2), gy = H(x, z);
          M.at(x, gy + y + sh / 2, z, yaw + R.range(-0.06, 0.06)).ink(R.pick(DRY), SURF.plaster, 0.2).box(0, 0, 0, w / 2 - 0.015, sh / 2 - 0.01, th / 2 + R.range(-0.03, 0.03), 0, 0.9);
          d += w;
        }
        y += sh;
      }
      M.at(0, 0, 0, 0);
      Z.wall(ax, az, bx, bz, th, H(ax, az) - 1, H((ax + bx) / 2, (az + bz) / 2) + h);
    };
    const x0 = hx0 - U.hx, x1 = hx0 + U.hx, z0 = hz0 - U.hz, z1 = hz0 + U.hz, xs = Math.max(x0, cut);
    course(xs, z1, x1, z1, U.wall, 0.5);                                  /* the south wall */
    course(xs, z0, hx0 - 0.4, z0, U.wall, 0.5); course(hx0 + 0.6, z0, x1, z0, U.wall, 0.5);   /* the north wall, either side of the door */
    course(x1, z0, x1, z1, U.wall, 0.5);                                  /* the east wall */
    /* the east gable over it, stepped in, to the ridge */
    for (let y = U.wall, k = 0; y < U.ridge - 0.1; k++) { const w = U.hz * (1 - (y - U.wall) / (U.ridge - U.wall)), sh = 0.26; M.at(x1, g + y + sh / 2, hz0, 0).ink(R.pick(DRY), SURF.plaster, 0.2).box(0, 0, 0, 0.25, sh / 2, Math.max(0.15, w), 0, 0.9); y += sh; }
    M.at(0, 0, 0, 0);
    M.ink(TIMBER, SURF.wood, 0.06).at(hx0 + 0.1, g + 1.85, z0, 0).box(0, 0, 0, 0.7, 0.08, 0.3, 0, 0.9);   /* the lintel */
    { const [x, z] = [hx0 + 0.2, z0 - 1.6]; M.at(x, H(x, z) + 0.04, z, 0.4).ink(0x5a4a38, SURF.wood, 0.08).box(0, 0, 0, 0.45, 0.035, 0.85, 0, 0.9); }   /* the door's leaf, in the grass */
    /* the half of the roof that still stands, from the gable to half way, sagging; then thatch and rafters fallen in */
    const ry = g + U.ridge, ey = g + U.wall + 0.05, xm = hx0 + 0.2;
    for (const sz of [-1, 1]) {
      const e = hz0 + sz * (U.hz + 0.3);
      M.ink(R.pick(THATCH), SURF.thatch, 0.1);
      face(M, [x1 + 0.3, ry, hz0], [xm, ry - 0.5, hz0], [xm, ey - 0.25, e], [x1 + 0.3, ey, e], [hx0, g, hz0], 1, 0.9);
      face(M, [x1 + 0.3, ry - 0.1, hz0], [xm, ry - 0.6, hz0], [xm, ey - 0.35, e], [x1 + 0.3, ey - 0.1, e], [hx0, g + 9, hz0], 0.6, 0.6);
    }
    for (let i = 0; i < 4; i++) {
      const x = xs + 0.5 + i * 0.75, a = R.range(-0.4, 0.4);
      M.at(x, g + 0.55 + i * 0.12, hz0 + R.range(-0.4, 0.4), a).ink(TIMBER, SURF.wood, 0.06).box(0, 0, 0, 0.06, 0.06, U.hz * 0.9, 0, 0.9);
      M.at(x, g + 0.35, hz0, a * 0.5).ink(R.pick(THATCH), SURF.thatch, 0.12).box(0, 0, 0, 0.45, 0.3, U.hz * 0.85, 0, 0.8);
      Z.floor(x, hz0, 0.45, U.hz * 0.85, a * 0.5, g + 0.62);   /* stood on, not waded through */
    }
    M.at(x1 - 0.9, g + 0.1, z1 - 0.8, 0).ink(0x7a746a, SURF.plaster, 0.1).box(0, 0, 0, 0.5, 0.08, 0.45, 0, 0.9);   /* the hearth stone */
    M.at(x1 - 1.7, g, z1 - 0.7, 0.3).ink(0x5a4a38, SURF.wood, 0.08).drum(0, 0, 0, 0.18, 0.18, 0.42, 7);              /* the stool */
    /* stones of the crushed west end, spilled from under the block */
    for (let i = 0; i < 14; i++) { const x = cut + R.range(0, 1.8), z = hz0 + R.range(-U.hz - 0.8, U.hz + 0.8); stone(M, R, x, z, R.range(0.14, 0.3)); }
    out.hut = { x: hx0, z: hz0 };
  }

  /* ---- the field wall, a sheep run's west side: a dry wall down the meadow, broken where a block went through it and
     lies in the gap */
  {
    const W = P.wall, [x, za] = bouldersAt(W.x, W.z0, P), zb = P.z + W.z1, g0 = P.z + W.gap[0], g1 = P.z + W.gap[1];
    const run = (z0, z1) => {
      for (let z = z0; z < z1 - 0.05;) {
        const L = Math.min(R.range(2.5, 4), z1 - z), xm = x + Math.sin(z * 0.05) * 0.6, xn = x + Math.sin((z + L) * 0.05) * 0.6;
        const h = W.h * R.range(0.85, 1.05);
        /* a stretch: its body as one rough box of stone, and the stones of its top course stood on edge */
        const g = Math.min(H(xm, z), H(xn, z + L)), yaw = Math.atan2(xn - xm, L);
        M.at((xm + xn) / 2, g, z + L / 2, yaw).ink(R.pick(DRY), SURF.plaster, 0.22).box(0, h / 2, 0, 0.3, h / 2 + 0.25, L / 2 + 0.02, 0, 0.75);
        for (let d = -L / 2 + 0.2; d < L / 2 - 0.15;) { const w = R.range(0.22, 0.42); M.ink(R.pick(DRY), SURF.plaster, 0.25).box(R.range(-0.05, 0.05), h + 0.25 + R.range(0, 0.06), d + w / 2, R.range(0.2, 0.3), R.range(0.06, 0.1), w / 2 - 0.02, R.range(-0.25, 0.25), 0.9); d += w + R.range(0, 0.08); }
        M.at(0, 0, 0, 0);
        Z.wall(xm, z, xn, z + L, 0.6, g - 1, g + h + 0.45);
        z += L;
      }
    };
    run(za, g0); run(g1, zb);
    /* its stones thrown about on either side of the gap */
    for (let i = 0; i < 18; i++) stone(M, R, x + R.range(-3.5, 3.5), R.chance(0.5) ? g0 - R.range(-0.5, 3) : g1 + R.range(-0.5, 3), R.range(0.13, 0.28));
  }

  /* ---- the pine the fall carried down, its root plate torn up, lying pinned under a block, its crown brown */
  {
    const [ax, az] = bouldersAt(...P.pine.from, P), [bx, bz] = bouldersAt(...P.pine.to, P), L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, g = Math.min(H(ax, az), H(bx, bz));
    M.at(mx, g + 0.32, mz, yaw).ink(BARK, SURF.wood, 0.08).log(0, 0, 0, 0.34, L / 2, 10, 0);
    /* the root plate, torn up on edge: a round of earth and roots, and stones caught in it */
    M.at(ax, H(ax, az) + 1.0, az, yaw).ink(0x54473a, SURF.plaster, 0.18).log(-0.25, 0, 0, 1.25, 0.28, 9, 0);
    for (let i = 0; i < 6; i++) { const a = R.range(0, 6.28), r = R.range(0.3, 1.0); M.ink(R.pick(DRY), SURF.plaster, 0.2).box(-0.55, Math.sin(a) * r, Math.cos(a) * r, 0.1, R.range(0.08, 0.15), R.range(0.08, 0.15), R.range(0, 3), 0.9); }
    for (let i = 0; i < 5; i++) { const a = R.range(-0.6, 3.7); M.ink(BARK, SURF.wood, 0.1).box(-0.62, Math.sin(a) * 0.9 - 0.3, Math.cos(a) * 0.9, 0.05, 0.05, 0.5, a, 0.9); }
    for (let i = 0; i < 10; i++) {
      const t = 0.45 + i * 0.05, x = ax + (bx - ax) * t, z = az + (bz - az) * t, side = i % 2 ? 1 : -1;
      M.at(x, g + 0.45, z, yaw + side * 0.9).ink(R.pick(NEEDLES), SURF.plaster, 0.2).box(0.9, 0, 0, 1.0 * (1.2 - t * 0.5), 0.22, 0.38, 0, 0.8);
    }
    M.at(0, 0, 0, 0);
    Z.box(mx, mz, L / 2, 0.36, yaw, g - 1, g + 0.66);
  }

  /* ---- the field: stones of every size between and round the blocks, thicker towards the mountain */
  for (let i = 0; i < 70; i++) {
    const a = R.range(0, 6.28), r = R.range(4, 46), x = P.x + 4 + Math.cos(a) * r - (R.chance(0.4) ? R.range(0, 14) : 0), z = P.z + 8 + Math.sin(a) * r * 0.9 + (R.chance(0.4) ? R.range(0, 12) : 0);
    stone(M, R, x, z, R.range(0.12, 0.55));
  }
  void lie;

  const mesh = M.mesh('boulders'); scene.add(mesh);
  return { mesh, ...out };
}
