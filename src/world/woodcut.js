// The woodcutters' clearing (Session 3505; backlog 1.14, "a land worth leaving the road for", its list's "a camp"): at the
// edge of the wood on the slope south of the farm, between the main road and the hamlet, where the vale's widest empty
// stretch away from its edges lay, over 200 m from anything to find or fight. After OG-015's woodcutting and the
// Gatelands oak, and OG-114's woodcutter: a working clearing left for the winter. In it a great oak lies where a storm
// threw it, its root plate standing up out of the ground taller than a man, half its crown already sawn into rounds;
// the woodcutters' lean-to of poles and bark with a cold hearth before it, a chopping block with the axe left in it, a
// grindstone, a sawing trestle with a beam on it and the long saw, a charcoal clamp gone cold, and stumps everywhere.
// Out on the open grass east of it, where the track comes out of the trees, the logs wait at the landing in two stacks; the tall one is
// stepped at its east end where rows were taken off, and up there on a deck of planks is the woodcutters' chest.
// Nothing guards it yet: that is the systems builder's (backlog 1.14). Everything is built ON the land as it is: no
// height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* Everything in world coordinates. `clear`: the clearing's middle and reach. The oak: where its root end lies (`x`, `z`),
   the way it fell (`yaw`, a body's: it lies along its own + x), its length and its radius at each end. A stack: its middle,
   its yaw (logs along its own x), each log's half length `hl` and radius `r`, and the logs in each row from the ground
   up; `stair`, how far each row stops short of the one under it at the east end; `deck`, planks laid over the top. The
   lean-to faces as a body faces (`yaw`); its front and back posts' heights. The slope rises to the south (+ z), about
   a metre in four; the wood is south and west of the clearing, the open grass north and east */
export const WOODCUT = {
  id: 'woodcut', reach: 1,
  clear: { x: 50, z: 360, r: 23 },
  oak: { x: 33, z: 374, yaw: -0.06, len: 23, r0: 1.05, r1: 0.55, plate: 3.3 },
  stack: { x: 124, z: 351, yaw: 0.25, hl: 3.6, r: 0.42, rows: [6, 5, 4, 3], stair: 1.15, deck: true },
  low: { x: 96, z: 358, yaw: 0.15, hl: 2.4, r: 0.36, rows: [4, 3, 2], stair: 0 },
  shelter: { x: 37, z: 351, yaw: -2.2, w: 2.1, d: 1.4, front: 2.3, back: 0.85 },
  trestle: { x: 61, z: 355, yaw: 0.25 },
  clamp: { x: 70, z: 369, r: 2.8, h: 1.9 },
  grind: { x: 44, z: 345 },
  block: { x: 46, z: 352 },
  /* where its jump-in stands: on the track below the landing, the stacks ahead and the clearing up the slope behind them */
  from: { x: 140, z: 341 },
  /* the track: off the main road, up through the trees to the clearing, then out to the landing */
  track: [[-44, 337], [-20, 343], [6, 349], [30, 355], [48, 358], [72, 355], [98, 352], [114, 347], [130, 345], [142, 340]],
};

/* What the clearing does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn
   rock in the clearing, round the landing or along the track, the track trodden, the ground bare where they worked, and
   black where the clamp was burnt. It changes no height */
export function woodcutPaint(g, { stroke, disc }, P = WOODCUT) {
  const C = P.clear, T = P.track.map(([x, z]) => ({ x, z }));
  disc(C.x, C.z, C.r, '#300000', 5);
  disc(P.stack.x, P.stack.z, 11, '#300000', 4);
  stroke(T, 4.2, '#300000', 2); stroke(T, 2.6, '#500000', 1.4); stroke(T.slice(3, 7), 1.4, '#700000', 0.8);
  disc(P.low.x, P.low.z, 6, '#300000', 3);
  /* worn earth where they worked: under the trestle, before the lean-to, round the clamp and the stacks, and the hole the
     root plate came out of (red, the track's own, lighter: green would be laid stone) */
  for (const [x, z, r] of [[P.trestle.x, P.trestle.z, 3.4], [P.shelter.x, P.shelter.z, 4.8], [P.clamp.x, P.clamp.z, P.clamp.r + 2.4], [P.stack.x, P.stack.z, 5], [P.low.x, P.low.z, 3.6], [P.oak.x - 1.4, P.oak.z, 3.4]]) disc(x, z, r, '#480000', 2);
}

const BARK = [0x5a4a3a, 0x63523f, 0x4f4132, 0x6a5844], CUT = [0xc9a776, 0xbf9b69, 0xd2b283], GREYED = [0x8a7d68, 0x80745f];
const EARTH = 0x5a4632, ROOT = 0x3a2e22, POLE = 0x5b4a37, PLANK = 0x6d5a43, IRON = 0x3a3a3c, STONE = [0x77736a, 0x6b675f, 0x837e73];

export function buildWoodcut(scene, P = WOODCUT) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('woodcut'), M = new Mesher(3505);
  /* a frame at (x, y, z), turned `yaw`, then tipped about its own z by `pitch` (+ x going up for a positive one) and about
     its own x by `roll`: as the mill's sails are drawn */
  const frame = (x, y, z, yaw, pitch = 0, roll = 0) => {
    M.m.makeRotationY(yaw);
    if (pitch) M.m.multiply(new THREE.Matrix4().makeRotationZ(pitch)); if (roll) M.m.multiply(new THREE.Matrix4().makeRotationX(roll));
    M.m.setPosition(x, y, z); return M;
  };
  const along = (x, z, yaw, d, side = 0) => [x + Math.cos(yaw) * d + Math.sin(yaw) * side, z - Math.sin(yaw) * d + Math.cos(yaw) * side];
  const A = (x, z, yaw, d, y) => { const [px, pz] = along(x, z, yaw, d); return [px, y, pz]; };
  /* a log lying level along `yaw`, its bark and its two cut ends: pale where it was sawn, greyed where it has lain a season */
  const log = (x, y, z, r, hl, yaw, end = R.pick(CUT)) => {
    M.ink(R.pick(BARK), SURF.wood, 0.1).at(x, y, z, yaw).log(0, 0, 0, r, hl, 10);
    M.ink(end, SURF.wood, 0.06); for (const s of [-1, 1]) M.at(x, y, z, yaw).log(s * (hl + 0.012), 0, 0, r * 0.93, 0.014, 10);
  };
  /* a stump: a drum of bark with its sawn top, a little sunk where the ground falls away */
  /* one that would fall in a field's wall, or inside it, is set straight out past the nearest side (Session 4207: two stood in the
     wheat and a third in the stones). It is moved here and not rolled again, so that every other stump stands where it did */
  const outOfField = (x, z, r) => {
    for (const f of Land.FIELDS) {
      const c = Math.cos(f.rot), s = Math.sin(f.rot), lx = (x - f.x) * c - (z - f.z) * s, lz = (x - f.x) * s + (z - f.z) * c, mx = f.hx + r + 0.5, mz = f.hz + r + 0.5;
      if (Math.abs(lx) >= mx || Math.abs(lz) >= mz) continue;
      const [nx, nz] = mx - Math.abs(lx) < mz - Math.abs(lz) ? [Math.sign(lx) * mx, lz] : [lx, Math.sign(lz) * mz];
      return [f.x + nx * c + nz * s, f.z - nx * s + nz * c];
    }
    return [x, z];
  };
  const stump = (x, z, r, h) => {
    [x, z] = outOfField(x, z, r);
    const y = Math.min(H(x - r, z), H(x + r, z), H(x, z - r), H(x, z + r)) - 0.15, top = H(x, z) + h;
    M.ink(R.pick(BARK), SURF.wood, 0.1).at(x, y, z, R.range(0, 6)).drum(0, 0, 0, r * 1.12, r, top - y, 9, false, 0.85);
    M.ink(R.pick(GREYED), SURF.wood, 0.08).at(x, top, z, 0).drum(0, -0.02, 0, r * 0.97, r * 0.9, 0.03, 9, true, 1);
    Z.circle(x, z, r * 0.95, y - 1, top); Z.floor(x, z, r * 0.7, r * 0.7, 0, top + 0.02);
  };

  /* ---- the oak the storm threw: its root plate up on end at the west, the trunk east along the slope, tapering, its
     two great limbs still on it, and its crown end already sawn off clean, the rounds lying about */
  { const O = P.oak, [tx, tz] = along(O.x, O.z, O.yaw, O.len);
    const y0 = H(O.x, O.z) + O.r0 * 0.82, y1 = H(tx, tz) + O.r1 * 0.85, pitch = Math.atan2(y1 - y0, O.len);
    const rad = (d) => O.r0 + (O.r1 - O.r0) * Math.min(1, d / O.len), topAt = (d) => y0 + (y1 - y0) * d / O.len + rad(d) * 0.88;
    M.ink(BARK[2], SURF.wood, 0.12); frame(O.x, y0, O.z, O.yaw, pitch - Math.PI / 2).drum(0, 0, 0, O.r0, O.r1, O.len, 12, false, 0.9);
    M.ink(CUT[0], SURF.wood, 0.06); frame(tx, y1, tz, O.yaw, pitch - Math.PI / 2).drum(0, -0.02, 0, O.r1 * 0.95, O.r1 * 0.92, 0.04, 12, true, 1);
    /* the root plate: earth and stone torn up with the roots and stood on edge across the trunk's foot, ragged at its rim:
       lumps of earth over one another, short thick roots out of its rim and its back, torn ends hanging, stones in it */
    { const [px, pz] = along(O.x, O.z, O.yaw, -0.45), py = H(px, pz) + O.plate * 0.62;
      const face = (lx, a, d) => { const [wx, wz] = along(px, pz, O.yaw, lx, Math.cos(a) * d); return [wx, py + Math.sin(a) * d, wz]; };
      M.ink(EARTH, SURF.plain, 0.14); frame(px, py, pz, O.yaw, -Math.PI / 2).drum(0, -0.5, 0, O.plate * 0.82, O.plate * 0.7, 1.0, 11, true, 0.8, true);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + R.range(-0.3, 0.3); if (Math.sin(a) < -0.7) continue;
        const [x, y, z] = face(R.range(-0.5, 0.05), a, O.plate * R.range(0.45, 0.68)), r = O.plate * R.range(0.3, 0.45);
        M.ink(R.pick([EARTH, 0x4a3b2c, 0x54432f]), SURF.plain, 0.16); frame(x, y, z, O.yaw, -Math.PI / 2 + R.range(-0.15, 0.15)).drum(0, -R.range(0.4, 0.7), 0, r, r * R.range(0.6, 0.85), R.range(0.8, 1.2), 7, true, 0.8, true);
      }
      M.ink(0x4f5a2e, SURF.thatch, 0.12); frame(px, py, pz, O.yaw, Math.PI / 2).drum(0, -0.62, 0, O.plate * 0.5, O.plate * 0.4, 0.1, 9, true, 0.9);   /* turf still on what was the top, now its back */
      for (let i = 0; i < 26; i++) {
        const a = R.range(0, Math.PI * 2); if (Math.sin(a) < -0.6) continue;   /* none down into the ground it stands in */
        const len = R.range(0.5, 1.7), rr = R.range(0.08, 0.24), d = O.plate * R.range(0.55, 0.85) + len * 0.35;
        const [x, y, z] = face(R.range(-0.75, 0.2), a, d);
        M.ink(R.pick([ROOT, 0x45372a, 0x30261c]), SURF.wood, 0.14); frame(x, y, z, O.yaw + R.range(-0.7, 0.4), 0, Math.PI / 2 - a + R.range(-0.4, 0.4)).drum(0, -len / 2, 0, rr, rr * 0.25, len, 5, false, 0.85);
      }
      for (let i = 0; i < 7; i++) { const [x, y, z] = face(-0.7, R.range(0, Math.PI), O.plate * R.range(0.1, 0.6)); M.ink(R.pick(STONE), SURF.block, 0.12).at(x, y, z, R.range(0, 6)).box(0, 0, 0, R.range(0.15, 0.3), R.range(0.12, 0.22), R.range(0.15, 0.25), 0, 0.9); }
      Z.box(px, pz, 0.65, O.plate * 0.85, O.yaw, py - O.plate - 1, py + O.plate * 0.85);
    }
    /* two limbs still on it, up and out from the upper side */
    for (const [d, side, up, L] of [[12.5, 1, 0.75, 4.6], [16.5, -1, 0.55, 3.8]]) {
      const [lx, lz] = along(O.x, O.z, O.yaw, d), ly = topAt(d) - 0.2;
      M.ink(BARK[0], SURF.wood, 0.12); frame(lx, ly, lz, O.yaw + side * 0.9, up - Math.PI / 2).drum(0, 0, 0, 0.3, 0.12, L, 8, true, 0.9);
    }
    /* stood on along its top, held by it from the sides */
    const n = 6;
    for (let k = 0; k < n; k++) {
      const d0 = (k / n) * O.len, d1 = ((k + 1) / n) * O.len, [cx, cz] = along(O.x, O.z, O.yaw, (d0 + d1) / 2), r = rad((d0 + d1) / 2);
      Z.box(cx, cz, (d1 - d0) / 2, r * 0.9, O.yaw, -1e9, topAt(d1) - 0.05);
      Z.floor(cx, cz, (d1 - d0) / 2, r * 0.55, O.yaw, (lx) => topAt(d0 + (lx + (d1 - d0) / 2)));
    }
    /* the crown sawn into rounds, some on end and some on their sides, and the brash heaped beyond */
    for (let i = 0; i < 7; i++) {
      const [rx, rz] = along(tx, tz, O.yaw, R.range(1.6, 6.5), R.range(-3.2, 3.2)), rr = R.range(0.38, 0.52), g = H(rx, rz);
      if (i % 3) { M.ink(R.pick(BARK), SURF.wood, 0.1).at(rx, g - 0.05, rz, 0).drum(0, 0, 0, rr, rr, 0.62, 9, false, 0.85); M.ink(R.pick(CUT), SURF.wood, 0.06).at(rx, g + 0.57, rz, 0).drum(0, 0, 0, rr * 0.95, rr * 0.93, 0.02, 9, true, 1); Z.circle(rx, rz, rr, g - 1, g + 0.57); Z.floor(rx, rz, rr * 0.7, rr * 0.7, 0, g + 0.6); }
      else log(rx, g + rr * 0.9, rz, rr, 0.3, R.range(0, 6));
    }
    for (let i = 0; i < 9; i++) {
      const [bx, bz] = along(tx, tz, O.yaw, R.range(7, 11), R.range(-3, 3)), g = H(bx, bz), L = R.range(1.6, 3.2);
      M.ink(R.pick(BARK), SURF.wood, 0.12); frame(bx, g + 0.15, bz, R.range(0, 6), R.range(0.1, 0.7) - Math.PI / 2).drum(0, 0, 0, R.range(0.05, 0.11), 0.03, L, 5, false, 0.9);
    }
  }

  /* ---- the stacks at the landing: logs in rows, each row in the hollows of the one under it, on two bearers. The tall
     one's rows stop short at its east end in steps, and a deck of planks over its top holds the chest */
  const stack = (S) => {
    const { x, z, yaw, hl, r, rows } = S, dy = r * Math.sqrt(3), wide = rows[0] * r;
    const lo = Math.min(...[-1, 1].flatMap((a) => [-1, 1].map((b) => { const [px, pz] = along(x, z, yaw, a * hl, b * wide); return H(px, pz); })));
    const hi = Math.max(...[-1, 1].flatMap((a) => [-1, 1].map((b) => { const [px, pz] = along(x, z, yaw, a * hl, b * wide); return H(px, pz); })));
    const base = (lo + hi) / 2 + 0.18;
    for (const b of [-0.7, 0.7]) { const [bx, bz] = along(x, z, yaw, b * hl); M.ink(GREYED[1], SURF.wood, 0.1).at(bx, base - 0.05, bz, yaw + Math.PI / 2).log(0, 0, 0, 0.2, wide + 0.3, 7); }
    let top = base;
    rows.forEach((n, k) => {
      const y = base + 0.2 + r + k * dy, cut = k * S.stair, h = hl - cut / 2, cx = -cut / 2;
      for (let i = 0; i < n; i++) { const [lx, lz] = along(x, z, yaw, cx + R.range(-0.08, 0.08), (i - (n - 1) / 2) * 2 * r); log(lx, y, lz, r * R.range(0.92, 1.04), h + R.range(-0.05, 0.05), yaw, k ? R.pick(CUT) : R.pick(GREYED)); }
      const [sx, sz] = along(x, z, yaw, cx), t = y + r * 0.82;
      Z.box(sx, sz, h, n * r, yaw, base - 1, t - 0.05); Z.floor(sx, sz, h, n * r * 0.95, yaw, t); top = t;
    });
    if (!S.deck) return null;
    /* the deck: planks across the top row, a little short of its west end */
    const n = rows[rows.length - 1], cut = (rows.length - 1) * S.stair, h = hl - cut / 2, cx = -cut / 2, dk = top + 0.1;
    for (let i = 0, m = Math.floor((2 * h - 0.4) / 0.32); i < m; i++) {
      const [px, pz] = along(x, z, yaw, cx - h + 0.36 + i * 0.32);
      M.ink(R.pick([PLANK, 0x63513c, 0x75614a]), SURF.wood, 0.1).at(px, dk - 0.03 + R.range(-0.01, 0.01), pz, yaw + R.range(-0.03, 0.03)).box(0, 0, 0, 0.14, 0.035, n * r + 0.12, 0, 0.92);
    }
    const [fx, fz] = along(x, z, yaw, cx); Z.floor(fx, fz, h, n * r + 0.12, yaw, dk + 0.01);
    /* the chest at the deck's west end, its front to the steps */
    const [kx, kz] = along(x, z, yaw, cx - h + 0.75);
    return { id: P.id, x: kx, z: kz, yaw: yaw - Math.PI / 2, reach: P.reach };
  };
  const chest = stack(P.stack); stack(P.low);

  /* ---- the lean-to: two tall posts at the front and two short at the back, a ridge pole, and bark slabs laid down the
     slope of it; a bed of boughs under it and a bench log, and before it a ring of hearth stones, cold */
  { const L = P.shelter, g = Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const [px, pz] = along(L.x, L.z, L.yaw, a * L.w, b * L.d); return H(px, pz); }));
    const post = (a, b, h) => { const [px, pz] = along(L.x, L.z, L.yaw, a, b), y = H(px, pz); M.ink(POLE, SURF.wood, 0.1).at(px, y - 0.3, pz, 0).drum(0, 0, 0, 0.09, 0.075, g + h - y + 0.3, 6, true, 0.9); Z.circle(px, pz, 0.12, y - 1, g + h); };
    /* the front is its local − z, where a body faces */
    for (const a of [-L.w, L.w]) { post(a, -L.d, L.front); post(a, L.d, L.back); }
    { const [px, pz] = along(L.x, L.z, L.yaw, 0, -L.d); M.ink(POLE, SURF.wood, 0.1).at(px, g + L.front, pz, L.yaw).log(0, 0, 0, 0.08, L.w + 0.35, 6); }
    const fall = Math.atan2(L.front - L.back, 2 * L.d), run = Math.hypot(L.front - L.back, 2 * L.d) / 2 + 0.3;
    for (let i = 0, m = 13; i < m; i++) {
      const a = -L.w - 0.1 + (i + 0.5) * (2 * L.w + 0.2) / m, [px, pz] = along(L.x, L.z, L.yaw, a, 0);
      M.ink(R.pick([0x4f4234, 0x5d4d3b, 0x463a2d]), SURF.wood, 0.14); frame(px, g + (L.front + L.back) / 2 + 0.1, pz, L.yaw, 0, fall).box(0, 0, 0, 0.19, 0.025, run, R.range(-0.04, 0.04), 0.9);
    }
    { const [px, pz] = along(L.x, L.z, L.yaw, 0, 0.35), y = H(px, pz); M.ink(0x3f4a2c, SURF.thatch, 0.12).at(px, y, pz, L.yaw).box(0, 0.12, 0, L.w - 0.4, 0.14, 0.7, 0, 0.8); }
    { const [px, pz] = along(L.x, L.z, L.yaw, 0, -L.d - 0.9); log(px, H(px, pz) + 0.22, pz, 0.22, 1.2, L.yaw, GREYED[0]); Z.box(px, pz, 1.2, 0.22, L.yaw, H(px, pz) - 1, H(px, pz) + 0.42); Z.floor(px, pz, 1.2, 0.16, L.yaw, H(px, pz) + 0.44); }
    { const [hx, hz] = along(L.x, L.z, L.yaw, 0.2, -L.d - 2.8), y = H(hx, hz);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; M.ink(R.pick(STONE), SURF.block, 0.12).at(hx + Math.cos(a) * 0.62, y, hz + Math.sin(a) * 0.62, a).box(0, 0.08, 0, 0.13, 0.12, 0.1, 0, 0.85); }
      M.ink(0x1d1a17, SURF.plain, 0.05).at(hx, y + 0.02, hz, 0).drum(0, 0, 0, 0.5, 0.45, 0.04, 9, true, 1);
      M.ink(0x241d17, SURF.wood, 0.1); for (const a of [0.3, 1.5, 2.6]) M.at(hx, y + 0.1, hz, a).log(0, 0, 0, 0.06, 0.35, 6); }
  }

  /* ---- the chopping block with the axe left in it, a split log beside it, and the grindstone on its frame */
  { const B = P.block, y = H(B.x, B.z);
    M.ink(R.pick(BARK), SURF.wood, 0.1).at(B.x, y - 0.1, B.z, 0).drum(0, 0, 0, 0.4, 0.38, 0.68, 9, false, 0.85);
    M.ink(GREYED[0], SURF.wood, 0.08).at(B.x, y + 0.58, B.z, 0).drum(0, 0, 0, 0.37, 0.36, 0.02, 9, true, 1);
    Z.circle(B.x, B.z, 0.4, y - 1, y + 0.6);
    M.ink(0x6b5539, SURF.wood, 0.08); frame(B.x + 0.05, y + 0.6, B.z, 0.6, 0, 0.5).box(0, 0.36, 0, 0.022, 0.38, 0.03, 0, 0.95);
    M.ink(IRON, SURF.plain, 0.05); frame(B.x + 0.05, y + 0.6, B.z, 0.6, 0, 0.5).box(0, 0.03, 0.06, 0.012, 0.07, 0.11, 0, 0.95);
    for (const s of [0.9, 1.1]) { M.ink(R.pick(CUT), SURF.wood, 0.08).at(B.x + s, y + 0.18, B.z + 0.5, s * 2).box(0, 0, 0, 0.17, 0.17, 0.08, 0, 0.9); }
  }
  { const S = P.grind, y = H(S.x, S.z);
    M.ink(POLE, SURF.wood, 0.1); for (const s of [-0.32, 0.32]) M.at(S.x, y, S.z + s, 0.4).box(0, 0.42, 0, 0.06, 0.45, 0.06, 0, 0.9);
    M.ink(0x9a958a, SURF.block, 0.08).at(S.x, y + 0.75, S.z, 0.4 + Math.PI / 2).log(0, 0, 0, 0.42, 0.07, 14);
    M.ink(IRON, SURF.plain, 0.05).at(S.x, y + 0.75, S.z, 0.4 + Math.PI / 2).log(0, 0, 0, 0.04, 0.38, 6);
    M.ink(POLE, SURF.wood, 0.1).at(S.x + 0.1, y + 0.25, S.z, 0.4).box(0, 0, 0, 0.32, 0.18, 0.2, 0, 0.9);
    Z.box(S.x, S.z, 0.5, 0.45, 0.4, y - 1, y + 1.15);
  }

  /* ---- the sawing trestle: two A-frames, a squared beam over them half sawn through, and the long saw lying on it */
  { const T = P.trestle, y = H(T.x, T.z);
    for (const a of [-1.5, 1.5]) {
      const [fx, fz] = along(T.x, T.z, T.yaw, a);
      for (const s of [-1, 1]) { M.ink(POLE, SURF.wood, 0.1); frame(fx, y - 0.1, fz, T.yaw, 0, s * 0.33).box(0, 0.75, 0, 0.06, 0.82, 0.06, 0, 0.9); }
      M.at(fx, y + 0.55, fz, T.yaw).box(0, 0, 0, 0.05, 0.04, 0.42, 0, 0.9);
    }
    M.ink(CUT[1], SURF.wood, 0.08).at(T.x, y + 1.62, T.z, T.yaw).box(0, 0, 0, 2.4, 0.15, 0.17, 0, 0.92);
    M.ink(0x1d1812, SURF.plain, 0.02).at(...A(T.x, T.z, T.yaw, 0.55, y + 1.62), T.yaw).box(0, 0.02, 0, 0.008, 0.14, 0.175);
    M.ink(IRON, SURF.plain, 0.05).at(T.x, y + 1.79, T.z, T.yaw + 0.06).box(0, 0, 0.05, 1.1, 0.006, 0.06, 0, 1);
    M.ink(0x6b5539, SURF.wood, 0.08); for (const s of [-1, 1]) M.at(...A(T.x, T.z, T.yaw + 0.06, s * 1.12, y + 1.79), T.yaw + 0.06).box(0, 0, 0.05, 0.025, 0.025, 0.12, 0, 1);
    Z.box(T.x, T.z, 2.4, 0.45, T.yaw, y - 1, y + 1.78);
  }

  /* ---- the charcoal clamp: a dome of turf and earth over the stacked wood, burnt out and gone cold, one side broken open */
  { const C = P.clamp, y = H(C.x, C.z) - 0.2, rs = [1, 0.96, 0.86, 0.68, 0.42, 0], hs = [0, 0.25, 0.5, 0.75, 0.93, 1];
    for (let b = 0; b < 5; b++) M.ink(b === 4 ? 0x2a241f : b % 2 ? 0x4b4033 : 0x413729, SURF.plain, 0.14).at(C.x, y, C.z, b).drum(0, hs[b] * (C.h + 0.2), 0, C.r * rs[b], C.r * rs[b + 1], (hs[b + 1] - hs[b]) * (C.h + 0.2), 12, b === 4, 0.85);
    M.ink(0x15120f, SURF.wood, 0.08); for (let i = 0; i < 6; i++) M.at(C.x - C.r * 0.9 + R.range(-0.4, 0.4), H(C.x - C.r, C.z) + 0.15, C.z + R.range(-1.2, 1.2), R.range(-0.5, 0.5)).log(0, 0, 0, R.range(0.06, 0.1), R.range(0.3, 0.6), 6);
    Z.circle(C.x, C.z, C.r * 0.92, y - 1, y + C.h + 0.2);
  }

  /* ---- stumps: thick in the clearing and thinning out into the wood, none on the track, the oak or what stands */
  { const C = P.clear, keep = [[P.shelter.x, P.shelter.z, 4.2], [P.trestle.x, P.trestle.z, 3.2], [P.clamp.x, P.clamp.z, P.clamp.r + 1.6], [P.grind.x, P.grind.z, 1.6], [P.block.x, P.block.z, 1.8]];
    const O = P.oak; for (let d = -2; d <= O.len + 11; d += 2) { const [x, z] = along(O.x, O.z, O.yaw, d); keep.push([x, z, d < 0 ? O.plate + 1 : 2.6]); }
    const near = (x, z) => keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || P.track.some(([a, b], i) => { const q = P.track[i + 1]; if (!q) return false; const dx = q[0] - a, dz = q[1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - dx * t, z - b - dz * t) < 2.6; });
    for (let i = 0, n = 0; i < 200 && n < 22; i++) {
      const a = R.range(0, Math.PI * 2), d = C.r * Math.sqrt(R.range(0.03, 1.25)), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d;
      if (near(x, z)) continue;
      keep.push([x, z, 2.2]); stump(x, z, R.range(0.28, 0.55), R.range(0.3, 0.75)); n++;
    }
  }

  const mesh = M.mesh('woodcut'); scene.add(mesh);
  return { mesh, chest };
}
