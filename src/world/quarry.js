// The old quarry (Session 3506; backlog 1.14, "a land worth leaving the road for"): cut into the east flank of the south
// ridge, where the vale's widest stretch away from its edges lay over 200 m from anything to find or fight (the slope
// between the hermit's garden and the barrow, under the ridge's highest crag). After OG-015's quarrying and OG-046's
// roads and works: a stone quarry worked in benches and left. Its floor is level and open to the east, where the carts
// went out; three benches step up round its back and sides, each face sheer and rough as the stone came away, to the
// ridge's own rock at the top; a haul road climbs the north side from the floor to the first bench. On the floor the
// shear-legs crane still stands over a block it never lifted, a half-split block shows its wedge holes, the dressed
// stone waits in a stack by the mouth, and a sledge lies at the foot of the haul road. Near the back stands the stone
// they left: a pillar of the bedrock they worked round, sheer on every side and a little lower than the first bench,
// and up there is the quarrymen's chest. The plank they crossed by lies broken at its foot: the way over now is a
// running jump from the first bench. Out of the mouth a cart track runs north down the lake's west shore to the hamlet,
// where the stone went by water. Unlike the places before it, this one is cut into the land: the vale's heights change
// here (`cut`, called from `valeRaw` in world/land.js), and only here. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, smooth, lerp } from '../core/util.js';

/* The pit in its own frame: `u` metres in from the mouth, westward into the hill, and `v` across it, north positive; so
   a point is at x = x0 − u, z = z0 − v (`at`). The floor is level at `F`, `L` deep and `W` either side of the middle.
   Round its back and sides `nb` benches, each `bd` deep and `rise` higher than the last; beyond the last the hill is its
   own. Every line a face stands on is on the land's 2 m grid, so a face is sheer where the land's is (`x0`, `z0`, `L`,
   `W` and `bd` even). The haul road is the first bench on the north side, rising from the floor at `ramp[0]` to the
   bench at `ramp[1]`. `apron`: how far out of the mouth the floor is eased into the land. The pillar: its middle (u, v),
   half its side, and how far its top is under the first bench. Each thing on the floor by its (u, v) */
export const QUARRY = {
  id: 'quarry', reach: 2,
  x0: 306, z0: 884, F: 58, L: 32, W: 12, nb: 3, bd: 6, rise: 4, ramp: [2, 20], apron: 8,
  pillar: { u: 27.4, v: -6, h: 1.6, under: 0.4 },
  crane: { u: 16, v: 4.5 }, split: { u: 21, v: 3.5 }, stack: { u: 6, v: -7 }, sledge: { u: 4, v: 8.5 }, spoil: { u: -4, v: -17, r: 5.5, h: 2.4 },
  hut: { u: -5, v: 17 },
  /* where its jump-in stands: on the cart track out of the mouth, looking in */
  from: { u: -6, v: 2 },
  /* the cart track: out of the mouth and north down the lake's west shore to the hamlet, where the farm road ends */
  track: [[316, 884], [320, 862], [312, 830], [298, 800], [286, 760], [280, 720], [278, 670], [280, 620], [282, 570], [286, 520], [288, 470], [284, 430], [276, 400], [284, 370], [297, 350]],
};
export const at = (u, v, P = QUARRY) => [P.x0 - u, P.z0 - v];
const frame = (x, z, P = QUARRY) => [P.x0 - x, P.z0 - z];

/* the level the pit holds the land to at (u, v): `fill` where it is also raised to it (the floor and the apron), and
   none outside the pit */
function level(u, v, P = QUARRY) {
  const d = Math.max(u - P.L, Math.abs(v) - P.W);
  if (d <= 0) return { y: P.F, fill: u < 0 ? smooth(-P.apron, 0, u) : 1 };
  const k = Math.ceil(d / P.bd - 1e-9); if (k > P.nb) return null;
  let y = P.F + k * P.rise;
  /* the haul road: the north side's first bench, from the floor up to the bench */
  if (k === 1 && v > P.W && u <= P.L) y = P.F + P.rise * Math.max(0, Math.min(1, (u - P.ramp[0]) / (P.ramp[1] - P.ramp[0])));
  return { y, fill: 0 };
}
/* the vale's land, cut: called last in `valeRaw` (world/land.js) */
export function cut(h, x, z, P = QUARRY) {
  if (x > P.x0 + P.apron + 1 || x < P.x0 - P.L - P.nb * P.bd - 1) return h;
  const [u, v] = frame(x, z, P), side = P.W + P.nb * P.bd;
  if (Math.abs(v) > side + 1) return h;
  if (u < 0) {   /* the apron, eased into the land out of the mouth and to the sides */
    if (u < -P.apron) return h;
    const k = smooth(-P.apron, 0, u) * smooth(P.W + 4, P.W, Math.abs(v));
    return lerp(h, P.F, k);
  }
  const L = level(u, v, P); if (!L) return h;
  return L.fill ? lerp(Math.min(h, L.y), L.y, L.fill) : Math.min(h, L.y);
}
/* no tree in the pit or on its benches, nor on the rim over its faces (world/land.js, `valeForest`) */
export function bare(x, z, P = QUARRY) {
  const [u, v] = frame(x, z, P), side = P.W + P.nb * P.bd + 3;
  if (u < -P.apron - 6 || u > P.L + P.nb * P.bd + 3 || Math.abs(v) > side) return 0;
  return smooth(-P.apron - 6, -P.apron, u) * smooth(P.L + P.nb * P.bd + 3, P.L + P.nb * P.bd, u) * smooth(side, side - 3, Math.abs(v));
}

/* What the quarry does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn
   rock in it, its floor and benches bare, its haul road and the cart track trodden */
export function quarryPaint(g, { X, Z, stroke, disc }, P = QUARRY) {
  const fill = (pts, col) => { g.save(); g.filter = 'none'; g.fillStyle = col; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill(); g.restore(); };
  const s = P.W + P.nb * P.bd, b = P.L + P.nb * P.bd;
  fill([at(-P.apron, -s, P), at(b + 1, -s, P), at(b + 1, s, P), at(-P.apron, s, P)], '#300000');
  fill([at(-P.apron + 2, -P.W, P), at(P.L, -P.W, P), at(P.L, P.W, P), at(-P.apron + 2, P.W, P)], '#5a0000');
  const T = P.track.map(([x, z]) => ({ x, z }));
  stroke(T, 4.2, '#300000', 2); stroke(T, 2.6, '#600000', 1.2);
  const road = [at(P.ramp[0] - 2, P.W + 3, P), at(P.ramp[1] + 4, P.W + 3, P)].map(([x, z]) => ({ x, z }));
  stroke(road, 3, '#600000', 1);
  disc(...at(P.spoil.u, P.spoil.v, P), P.spoil.r + 2, '#300000', 3);
}

const ROCK = [0x8a8478, 0x958e80, 0x7f796e, 0x9b9485, 0x857f73];   /* the ridge's grey stone, paler where it is fresh cut */
const DRESSED = [0xa69e8c, 0xafa794, 0x9d9584];
const TIMBER = 0x5b4a37, ROPE = 0x8a7a5a, IRON = 0x3a3a3c, CHIP = [0xb3ab98, 0xa39b88, 0xbcb4a2];

export function buildQuarry(scene, P = QUARRY) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('quarry'), M = new Mesher(3506);
  const W = (u, v) => at(u, v, P);
  const solidBox = (x, z, hx, hz, yaw, y0, y1, stand = true) => { Z.box(x, z, hx, hz, yaw, y0, y1 - 0.05); if (stand) Z.floor(x, z, hx, hz, yaw, y1); };

  /* ---- the faces: on each line where the land steps up, a sheer face of the stone, in pieces 2 m along, each from the
     land in front of it to the land 2 m behind, so the land's own 2 m slope is behind it and its lip is level with the
     bench above. Where the land behind is no higher than in front, the bench has run out into the hill: no face */
  /* a face drawn as one would see it, its outside turned out: corners in order, and `out` a point outside it */
  const q4 = (a, b, c, d, out, k = [1, 1, 1, 1]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    if (nx * (out[0] - mx) + ny * (out[1] - my) + nz * (out[2] - mz) >= 0) M.quad(a, b, c, d, ...k); else M.quad(d, c, b, a, k[3], k[2], k[1], k[0]);
  };
  /* one piece of a face, 2 m along its line (`a0` to `a1`), from the line into the rock (`d0` to `d1`): its foot under the
     land in front, its top the land's 2 m behind at each end, so along a haul road it slopes as the road does */
  const piece = (on, a0, a1, d0, d1, foot, tA, tB) => {
    const c = (a, d, y) => { const [x, z] = on(a, d); return [x, y, z]; };
    const fa = c(a0, d0, foot), fb = c(a1, d0, foot), ta = c(a0, d0, tA), tb = c(a1, d0, tB), ba = c(a0, d1, foot), bb = c(a1, d1, foot), sa = c(a0, d1, tA), sb = c(a1, d1, tB);
    const mid = c((a0 + a1) / 2, (d0 + d1) / 2, (foot + (tA + tB) / 2) / 2), o = (p, q) => [p[0] + (p[0] - q[0]) * 4, p[1] + (p[1] - q[1]) * 4, p[2] + (p[2] - q[2]) * 4];
    const f8 = [0.8, 0.8, 1, 1];
    q4(fa, fb, tb, ta, o(c((a0 + a1) / 2, d0, (foot + tA) / 2), mid), f8);   /* the face */
    q4(ta, tb, sb, sa, o(c((a0 + a1) / 2, (d0 + d1) / 2, Math.max(tA, tB) + 1), mid));   /* its lip */
    q4(fa, ta, sa, ba, o(c(a0, (d0 + d1) / 2, (foot + tA) / 2), mid), [0.8, 1, 1, 0.8]); q4(fb, bb, sb, tb, o(c(a1, (d0 + d1) / 2, (foot + tB) / 2), mid), [0.8, 0.8, 1, 1]);
  };
  const face = (u0, v0, du, dv, n, inU) => {
    const sv = Math.sign(v0 + dv) || 1, D0 = inU ? u0 : Math.abs(v0);
    /* along the line and into the rock, as a point of the world */
    const on = inU ? (a, d) => W(d, a) : (a, d) => W(a, sv * d);
    for (let i = 0; i < n; i++) {
      const a0 = (inU ? v0 : u0) + 2 * i, a1 = a0 + 2;
      const foot = Math.min(H(...on(a0, D0 - 0.4)), H(...on(a1, D0 - 0.4))) - 0.5, tA = H(...on(a0 + 0.05, D0 + 2.1)), tB = H(...on(a1 - 0.05, D0 + 2.1));
      if (Math.max(tA, tB) - foot < 1.1) continue;
      const jit = R.range(-0.12, 0.12), d1 = D0 + 2.2 + R.range(0, 0.3), e = R.range(-0.04, 0.04);
      M.ink(R.pick(ROCK), SURF.block, 0.1).at(0, 0, 0, 0); piece(on, a0 - 0.02 + e, a1 + 0.02 + e, D0 + jit, d1, foot, tA, tB);
      /* solid to the lower of its two ends, and stood on along its lip */
      const [xA, zA] = on(a0, D0), [xB, zB] = on(a1, d1), cx = (xA + xB) / 2, cz = (zA + zB) / 2, hx = Math.abs(xB - xA) / 2, hz = Math.abs(zB - zA) / 2;
      const [ex, ez] = on(a0, D0), [fx, fz] = on(a1, D0), span = inU ? fz - ez : fx - ex;
      Z.box(cx, cz, hx, hz, 0, foot - 0.5, Math.min(tA, tB) - 0.05);
      Z.floor(cx, cz, hx, hz, 0, (lx, lz) => tA + (tB - tA) * Math.max(0, Math.min(1, ((inU ? cz + lz - ez : cx + lx - ex)) / span)));
      /* a few wedge holes down the newest faces: the half-round grooves the stone split along, dark */
      const top = Math.min(tA, tB);
      if (R() < 0.22 && top - foot > 3) {
        const n2 = R.int(2, 4), am = (a0 + a1) / 2;
        for (let j = 0; j < n2; j++) { const [wx, wz] = on(am + (j - (n2 - 1) / 2) * 0.42, D0 + jit - 0.02);
          M.ink(0x4f4a42, SURF.plain, 0.08).at(wx, 0, wz, 0).box(0, top - 0.9, 0, 0.035, 0.8, 0.035, 0, 1); }
      }
    }
  };
  for (let k = 1; k <= P.nb + 1; k++) {
    const d = (k - 1) * P.bd, uL = P.L + d, vL = P.W + d;
    face(uL, -vL, 0, 2, vL, true);                         /* the back */
    face(0, vL, 2, 0, uL / 2, false); face(0, -vL, 2, 0, uL / 2, false);   /* the two sides, out to the mouth */
  }
  /* the faces' corners, where a back meets a side: a block to close them */
  for (let k = 1; k <= P.nb + 1; k++) {
    const d = (k - 1) * P.bd;
    for (const s of [-1, 1]) { const [cx, cz] = W(P.L + d + 1.1, s * (P.W + d + 1.1)), foot = H(...W(P.L + d - 0.4, s * (P.W + d - 0.4))), top = H(...W(P.L + d + 2.1, s * (P.W + d + 2.1)));
      if (top - foot < 0.6) continue; M.ink(R.pick(ROCK), SURF.block, 0.1).at(cx, 0, cz, 0).box(0, (foot - 0.5 + top) / 2, 0, 1.15, (top - foot + 0.5) / 2, 1.15, 0, 0.8); solidBox(cx, cz, 1.15, 1.15, 0, foot - 1, top); }
  }

  /* ---- the stone they left: a pillar of the bedrock, sheer, its top a little under the first bench; the chest on it */
  const pl = P.pillar, [px, pz] = W(pl.u, pl.v), pTop = P.F + P.rise - pl.under, pFoot = H(px, pz) - 0.3;
  M.ink(ROCK[2], SURF.block, 0.1).at(px, 0, pz, 0.05).box(0, (pFoot + pTop) / 2, 0, pl.h, (pTop - pFoot) / 2, pl.h * 0.94, 0, 0.75);
  M.ink(ROCK[0], SURF.block, 0.12).at(px + 0.2, 0, pz - 0.3, 0.3).box(0, pTop + 0.08, 0, pl.h * 0.55, 0.1, pl.h * 0.5, 0, 0.9);   /* a cap of rougher stone, the top as it was */
  solidBox(px, pz, pl.h, pl.h * 0.94, 0.05, pFoot - 1, pTop);
  Z.floor(px + 0.2, pz - 0.3, pl.h * 0.55, pl.h * 0.5, 0.3, pTop + 0.18);
  /* the chest near its east edge, its front to the west, where you land from the bench (a chest faces as a body does) */
  const [kx, kz] = W(pl.u - 0.85, pl.v + 0.3), chest = { id: P.id, x: kx, z: kz, yaw: Math.PI / 2, reach: P.reach };
  /* the plank they crossed by, broken in two at the pillar's foot */
  { const [bx, bz] = W(pl.u + pl.h + 0.6, pl.v + 0.8), y = H(bx, bz);
    M.ink(0x6d5a43, SURF.wood, 0.1).at(bx, y + 0.06, bz, 0.25).box(0, 0, 0, 1.7, 0.05, 0.18, 0, 0.9);
    M.at(bx + 0.4, y + 0.35, bz + 1.6, 1.2).box(0, 0, 0, 1.3, 0.05, 0.18, 0.4, 0.9); }

  /* ---- the shear-legs crane: two poles lashed at the top and leaning out over the floor, a back stay to a stake, a rope
     from the top to the lewis in the block it never lifted, and the windlass at the legs' feet */
  { const C = P.crane, [cx, cz] = W(C.u, C.v), y = H(cx, cz), tall = 8.5, lean = 1.6;
    const top = W(C.u, C.v - lean), ty = y + tall;
    for (const s of [-1, 1]) { const [fx, fz] = W(C.u + s * 2.2, C.v), fy = H(fx, fz), dx = top[0] - fx, dz = top[1] - fz, dy = ty - fy, len = Math.hypot(dx, dy, dz);
      M.ink(TIMBER, SURF.wood, 0.1); M.m.lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(dx, dy, dz), new THREE.Vector3(0, 1, 0)); M.m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); M.m.setPosition(fx, fy - 0.2, fz);
      M.drum(0, 0, 0, 0.16, 0.11, len + 0.4, 7, true, 0.9); Z.circle(fx, fz, 0.2, fy - 1, fy + 2.5); }
    M.ink(ROPE, SURF.cloth, 0.06).at(top[0], ty - 0.2, top[1], 0).drum(0, -0.3, 0, 0.2, 0.2, 0.45, 7, true, 1);   /* the lashing */
    { const [sx, sz] = W(C.u, C.v + 9), sy = H(sx, sz), dx = top[0] - sx, dz = top[1] - sz, dy = ty - sy, len = Math.hypot(dx, dy, dz);   /* the back stay */
      M.ink(ROPE, SURF.cloth, 0.06); M.m.lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(dx, dy, dz), new THREE.Vector3(0, 1, 0)); M.m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); M.m.setPosition(sx, sy, sz); M.drum(0, 0, 0, 0.03, 0.03, len, 4, false, 1);
      M.ink(TIMBER, SURF.wood, 0.1).at(sx, sy - 0.3, sz, 0).drum(0, 0, 0, 0.1, 0.07, 0.9, 6, true, 0.9); }
    /* the block, under the top, and the rope down to it */
    const by = H(...top), bh = 0.55;
    M.ink(R.pick(DRESSED), SURF.block, 0.08).at(top[0], 0, top[1], 0.1).box(0, by + bh - 0.05, 0, 0.9, bh, 0.6, 0, 0.8); solidBox(top[0], top[1], 0.9, 0.6, 0.1, by - 1, by + bh * 2 - 0.05);
    M.ink(ROPE, SURF.cloth, 0.06).at(top[0], by + bh * 2 - 0.05, top[1], 0).drum(0, 0, 0, 0.03, 0.03, ty - (by + bh * 2), 4, false, 1);
    M.ink(IRON, SURF.plain, 0.05).at(top[0], by + bh * 2 - 0.05, top[1], 0).box(0, 0.06, 0, 0.08, 0.1, 0.08, 0, 1);
    /* the windlass: a drum on two cheeks, its two cranks */
    const [wx, wz] = W(C.u + 0.6, C.v + 1.2), wy = H(wx, wz);
    M.ink(TIMBER, SURF.wood, 0.1); for (const s of [-1, 1]) { const [qx, qz] = W(C.u + 0.6 + s * 0.8, C.v + 1.2); M.at(qx, H(qx, qz), qz, 0).box(0, 0.45, 0, 0.08, 0.5, 0.35, 0, 0.85); }
    M.ink(0x6b5539, SURF.wood, 0.1).at(wx, wy + 0.72, wz, 0).log(0, 0, 0, 0.18, 0.72, 8, Math.PI / 2);
    M.ink(ROPE, SURF.cloth, 0.06).at(wx, wy + 0.72, wz, 0).log(0, 0, 0, 0.21, 0.4, 8, Math.PI / 2);
    Z.box(wx, wz, 0.4, 0.95, 0, wy - 1, wy + 0.95); }

  /* ---- the half-split block: a great block on the floor with a line of wedge holes along its top, two iron wedges
     still in them, and the crack begun */
  { const S = P.split, [sx, sz] = W(S.u, S.v), y = H(sx, sz), hx = 1.4, hy = 0.75, hz = 0.75;
    M.ink(R.pick(ROCK), SURF.block, 0.1).at(sx, 0, sz, 0.15).box(0, y + hy - 0.1, 0, hx, hy, hz, 0, 0.8); solidBox(sx, sz, hx, hz, 0.15, y - 1, y + hy * 2 - 0.1);
    for (let i = 0; i < 5; i++) { const o = -1.0 + i * 0.5, c = Math.cos(0.15), s = Math.sin(0.15);
      M.ink(0x3f3a33, SURF.plain, 0.05).at(sx + o * c, 0, sz - o * s, 0.15).box(0, y + hy * 2 - 0.09, 0, 0.05, 0.02, 0.05, 0, 1);
      if (i === 1 || i === 3) M.ink(IRON, SURF.plain, 0.05).at(sx + o * c, 0, sz - o * s, 0.15).box(0, y + hy * 2 + 0.02, 0, 0.03, 0.12, 0.05, 0, 1); }
    M.ink(0x2a2723, SURF.plain, 0.03).at(sx, 0, sz, 0.15).box(0, y + hy, 0.76, 1.2, 0.5, 0.01, 0, 1); }

  /* ---- the dressed stone by the mouth: two courses of squared blocks on bearers, waiting for a cart */
  { const S = P.stack, [sx, sz] = W(S.u, S.v), y = Math.min(H(sx - 2, sz), H(sx + 2, sz)), yaw = 0.05;
    M.ink(0x5a4a38, SURF.wood, 0.1); for (const o of [-1.2, 1.2]) M.at(sx + o, y + 0.08, sz, yaw).box(0, 0, 0, 0.12, 0.1, 1.9, 0, 0.9);
    const rows = [4, 3]; let top = y + 0.18;
    rows.forEach((n, k) => { for (let i = 0; i < n; i++) for (const r of [-0.85, 0.85]) {
      const o = (i - (n - 1) / 2) * 0.86; M.ink(R.pick(DRESSED), SURF.block, 0.08).at(sx + o + R.range(-0.04, 0.04), 0, sz + r + R.range(-0.04, 0.04), yaw + R.range(-0.04, 0.04)).box(0, top + 0.35, 0, 0.4, 0.35, 0.78, 0, 0.88); }
      solidBox(sx, sz, n * 0.43, 1.65, yaw, y - 1, top + 0.7); top += 0.7; }); }

  /* ---- the sledge at the foot of the haul road: two runners and a bed of planks, a block lashed on it */
  { const S = P.sledge, [sx, sz] = W(S.u, S.v), y = H(sx, sz), yaw = 0.0;
    M.ink(0x5b4a37, SURF.wood, 0.1); for (const o of [-0.6, 0.6]) M.at(sx, y + 0.12, sz + o, yaw).box(0, 0, 0, 1.6, 0.12, 0.1, 0, 0.9);
    M.ink(0x6d5a43, SURF.wood, 0.1); for (let i = 0; i < 9; i++) M.at(sx - 1.4 + i * 0.35, y + 0.28, sz, yaw).box(0, 0, 0, 0.15, 0.04, 0.78, 0, 0.92);
    M.ink(R.pick(DRESSED), SURF.block, 0.08).at(sx, 0, sz, yaw + 0.04).box(0, y + 0.72, 0, 0.75, 0.4, 0.55, 0, 0.88);
    M.ink(ROPE, SURF.cloth, 0.06); for (const o of [-0.4, 0.4]) M.at(sx + o, y + 0.72, sz, yaw).box(0, 0, 0, 0.03, 0.43, 0.58, 0, 1);
    solidBox(sx, sz, 1.6, 0.78, yaw, y - 1, y + 0.32); solidBox(sx, sz, 0.75, 0.55, yaw + 0.04, y - 1, y + 1.12); }   /* the bed, and the block on it: the whole sledge stood as tall as its block (Session 3520) */

  /* ---- the spoil tip by the mouth: chippings tipped over the floor's edge in a slumped bank of low heaps, pale */
  { const S = P.spoil, [sx, sz] = W(S.u, S.v), y0 = H(sx, sz);
    for (let i = 0; i < 6; i++) {
      const a = R.range(0, Math.PI * 2), d = i ? S.r * R.range(0.3, 0.8) : 0, x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d * 0.7, r = S.r * R.range(0.45, 0.7), h = S.h * R.range(0.45, 0.8) * (r / S.r), y = H(x, z) - 0.25;
      M.ink(R.pick(CHIP), SURF.block, 0.14).at(x, y, z, R.range(0, 6)).drum(0, 0, 0, r, r * 0.45, h * 0.75, 9, false, 0.9).drum(0, h * 0.75, 0, r * 0.45, r * 0.08, h * 0.25, 9, true, 0.95);
      Z.circle(x, z, r * 0.55, y - 1, y + h * 0.55);
      /* the bank falls away under it, and its lower side hung in the air like a plate: its slope goes on down to the land, and is solid there (Session 3770) */
      { let low = y; for (let k = 0; k < 12; k++) low = Math.min(low, H(x + Math.cos(k * 0.5236) * r * 1.15, z + Math.sin(k * 0.5236) * r * 1.15)); const d = y - low + 0.4, was = M.seed; if (d > 0.45) { M.drum(0, -d, 0, r + d * 0.45, r, d, 9, false, 0.85); Z.circle(x, z, r * 0.98, y - d, y - 0.05); } M.seed = was; }
      /* and a heap is stood on as it is drawn, a cone: one walked into it to the waist (Session 3520) */
      Z.floor(x, z, r, r, 0, (lx, lz) => { const q = Math.hypot(lx, lz) / r; return q > 1 ? y - 9 : q > 0.45 ? y + h * 0.75 * (1 - q) / 0.55 : y + h * (0.75 + 0.25 * Math.min(1, (0.45 - q) / 0.37)); }, true);
    }
    for (let i = 0; i < 14; i++) { const a = R.range(0, Math.PI * 2), d = S.r * R.range(0.9, 1.5), x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d, s = R.range(0.12, 0.3);
      M.ink(R.pick(CHIP), SURF.block, 0.1).at(x, H(x, z), z, a).box(0, s * 0.6, 0, s, s * 0.7, s * 0.8, 0, 0.85); } }

  /* ---- rubble at the faces' feet: what came down and was never carted */
  for (let i = 0, n = 0; i < 80 && n < 26; i++) {
    const back = R() < 0.4, u = back ? P.L - R.range(0.3, 1.6) : R.range(4, P.L - 1), v = back ? R.range(-P.W + 1, P.W - 1) : (R() < 0.5 ? -1 : 1) * (P.W - R.range(0.3, 1.6));
    const [x, z] = W(u, v); if (Math.hypot(x - px, z - pz) < 4.5 || Math.hypot(u - P.crane.u, v - P.crane.v) < 4 || (v > 0 && u < P.ramp[1] + 2)) continue;
    const s = R.range(0.15, 0.5), y = H(x, z); M.ink(R.pick(ROCK), SURF.block, 0.12).at(x, 0, z, R.range(0, 6)).box(0, y + s * 0.55, 0, s * R.range(0.9, 1.4), s * 0.65, s, 0, 0.8);
    if (s > 0.35) Z.circle(x, z, s, y - 1, y + s * 1.2); n++;
  }

  /* ---- the quarrymen's hut out of the mouth: three walls of dry stone, open to the south, a roof of slabs */
  { const Hh = P.hut, [hx, hz] = W(Hh.u, Hh.v), y = Math.min(H(hx - 2, hz - 2), H(hx + 2, hz - 2), H(hx - 2, hz + 2), H(hx + 2, hz + 2)) - 0.2, wh = 2.0, t = 0.45;
    const wall = (x, z, ax, az) => { M.ink(R.pick(ROCK), SURF.ruin, 0.1).at(x, 0, z, 0).box(0, y + wh / 2, 0, ax, wh / 2, az, 0, 0.82); solidBox(x, z, ax, az, 0, y - 1, y + wh, false); };
    wall(hx, hz - 1.5, 1.8, t / 2); wall(hx - 1.8 + t / 2, hz - 0.2, t / 2, 1.3); wall(hx + 1.8 - t / 2, hz - 0.2, t / 2, 1.3);
    M.ink(0x6c675d, SURF.slab, 0.1); for (let i = 0; i < 4; i++) M.at(hx - 1.5 + i, y + wh + 0.05, hz - 0.3, 0).box(0, 0, 0, 0.52, 0.07, 1.75, 0, 0.9);
    Z.box(hx, hz - 0.3, 2.05, 1.75, 0, y + wh - 0.05, y + wh + 0.12); Z.floor(hx, hz - 0.3, 2.05, 1.75, 0, y + wh + 0.12);
    M.ink(0x3f4a2c, SURF.thatch, 0.12).at(hx, y + 0.2, hz - 0.6, 0).box(0, 0, 0, 1.1, 0.12, 0.6, 0, 0.8); }

  const mesh = M.mesh('quarry'); scene.add(mesh);
  return { mesh, chest, pillar: { x: px, z: pz, top: pTop } };
}
