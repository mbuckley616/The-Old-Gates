// The hermit's garden (Session 3416; backlog 1.14, "a land worth leaving the road for", and its list's "a herb patch that
// something guards"): in the glen behind the crypt hill, between the two crags of the southern hills, where nothing
// stood and the nearest thing to find was over 150 m off. A walled garden someone kept alone, long gone wild: a dry-stone
// wall about it, a gate gap on the north where the way comes down from the crypt hill and a breach on the west where the
// wall has tumbled; four raised beds of moonwort, picked as the river meadows' is; a well; three straw bee skeps on a
// bench; and in the south-east corner the keeper's cell, roofless, its east gable standing, with a chest against the
// gable wall. Nothing guards it yet: that is the systems builder's (backlog 1.14). Everything is built ON the land as it
// is: no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* The garden in its own frame: + x east and + z south before it is turned by `yaw` (as a tor's is). The wall's middle
   line is `hx` by `hz` about the middle, `t` thick, `h` high; the gate is a gap `gate` wide in the north side centred on
   x `gateX`; the breach is on the west side, `breach` long about z `breachZ`. The cell is `cell` (its middle and outer half
   sizes), walls `cw` thick, `ch` high, its door on its west side. Beds: middles, half sizes. Open, near-level ground (52 to
   54 m) on the glen's floor, under the saddle that leads down from the crypt hill, 300 m from the hill's tor */
export const HERMITAGE = {
  id: 'hermit', x: 22, z: 856, yaw: 0.12, reach: 1,
  hx: 13, hz: 10, t: 0.7, h: 1.25, gate: 2.4, gateX: -4, breach: 3.6, breachZ: 2.5,
  cell: { x: 8.6, z: 5.6, hx: 2.8, hz: 2.3, cw: 0.55, ch: 2.5, gable: 4.3, door: 1.1 },
  beds: [[-6.5, -4.6], [0.5, -4.6], [-6.5, -0.4], [0.5, -0.4]], bed: [2.3, 0.75, 0.26],
  well: { x: -7.5, z: 5.6, r: 0.95 },
  skeps: { x: 6.5, z: -8.7 },
  /* where its jump-in stands: on the grass north of the gate, the garden ahead */
  from: { x: -2, z: -26 },
};
export function hermitAt(lx, lz, P = HERMITAGE) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }

/* What the garden does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   through the wall or within it, the way from the gate to the cell's door trodden, and no grass through the cell's floor
   or the beds. It changes no height */
export function hermitPaint(g, { X, Z, stroke, disc }, P = HERMITAGE) {
  /* a shape filled with no blur: cheap whatever its size, so it needs no window */
  const fill = (pts, col) => { g.save(); g.filter = 'none'; g.fillStyle = col; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(X(q.x), Z(q.z)) : g.moveTo(X(q.x), Z(q.z)))); g.closePath(); g.fill(); g.restore(); };
  const Q = (lx, lz) => { const [x, z] = hermitAt(lx, lz, P); return { x, z }; }, c = P.cell;
  disc(P.x, P.z, Math.hypot(P.hx, P.hz) + 5, '#300000', 4);
  stroke([Q(P.gateX, -P.hz - 6), Q(P.gateX, -P.hz + 1), Q(P.gateX + 2, 2.6), Q(c.x - c.hx - 1.2, c.z)], 1.8, '#600000', 1.2);
  fill([Q(c.x - c.hx + c.cw, c.z - c.hz + c.cw), Q(c.x + c.hx - c.cw, c.z - c.hz + c.cw), Q(c.x + c.hx - c.cw, c.z + c.hz - c.cw), Q(c.x - c.hx + c.cw, c.z + c.hz - c.cw)], '#00ff00');
  for (const [bx, bz] of P.beds) { const [hx, hz] = P.bed; fill([Q(bx - hx, bz - hz), Q(bx + hx, bz - hz), Q(bx + hx, bz + hz), Q(bx - hx, bz + hz)], '#00ff00'); }
}

const STONES = [0x7d786d, 0x86806f, 0x726d63, 0x8c8676, 0x6f6a60, 0x807a6c];   /* field stone, a browner grey than the shrine's masonry */
const CAP = [0x6a675d, 0x737064, 0x5f5c54];                                    /* the top course, darker for its lichen */
const SOIL = 0x3a2c20, STRAW = 0xa88a52, TIMBER = 0x4a3a2a, OLD = 0x3a3128;

export function buildHermitage(scene, P = HERMITAGE) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('hermit'), M = new Mesher(3416), W = (lx, lz) => hermitAt(lx, lz, P), yaw = P.yaw;
  const g = (lx, lz) => H(...W(lx, lz));
  /* the lowest and highest land under a span of the frame, so that a stone's foot is always in the ground */
  const span = (x0, z0, x1, z1) => { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) { const y = g(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 2); lo = Math.min(lo, y); hi = Math.max(hi, y); } return [lo, hi]; };
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, 0, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); };
  const solid = (lx, lz, hx, hz, y0, y1, tw = 0) => { const [x, z] = W(lx, lz); Z.box(x, z, hx, hz, yaw + tw, y0, y1); };

  /* ---- a run of dry-stone wall from (x0, z0) to (x1, z1) along one axis of the frame: stones of a pace or so, each its
     own height, with a course of flat capstones on edge along the top; `top` scales its height (the breach's stubs) */
  const wall = (x0, z0, x1, z1, top = 1, solidToo = true) => {
    const along = x0 === x1 ? 'z' : 'x', L = along === 'x' ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(Math.abs(L) / R.range(0.9, 1.3)));
    const t = P.t / 2;
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n, m = (a + b) / 2, len = Math.abs(L) / n / 2;
      const mx = along === 'x' ? x0 + L * m : x0, mz = along === 'z' ? z0 + L * m : z0;
      const [lo, hi] = along === 'x' ? span(mx - len, mz - t, mx + len, mz + t) : span(mx - t, mz - len, mx + t, mz + len);
      const h = P.h * top * R.range(0.86, 1.08), y0 = lo - 0.35, y1 = (lo + hi) / 2 + h, hy = (y1 - y0) / 2;
      const hx = along === 'x' ? len + 0.02 : t * R.range(0.95, 1.05), hz = along === 'z' ? len + 0.02 : t * R.range(0.95, 1.05);
      M.ink(R.pick(STONES), SURF.ruin, 0.16); box(mx + R.range(-0.04, 0.04), y0 + hy, mz + R.range(-0.04, 0.04), hx, hy, hz, R.range(-0.025, 0.025), 0.78);
      if (top > 0.6 && R.chance(0.88)) {
        /* the capstones: a few slabs set on edge across the wall, a little proud of it */
        const caps = R.int(2, 3);
        for (let c = 0; c < caps; c++) {
          const f = (c + 0.5) / caps - 0.5, cx = along === 'x' ? mx + f * len * 2 : mx, cz = along === 'z' ? mz + f * len * 2 : mz, ch = R.range(0.1, 0.17);
          M.ink(R.pick(CAP), SURF.ruin, 0.12); box(cx, y1 + ch - 0.02, cz, along === 'x' ? len / caps * 0.9 : t + 0.06, ch, along === 'z' ? len / caps * 0.9 : t + 0.06, R.range(-0.1, 0.1), 0.9);
        }
      }
      if (solidToo) solid(mx, mz, hx, hz, y0 - 1, y1 + (top > 0.6 ? 0.25 : 0));
    }
  };
  const { hx, hz } = P, gx0 = P.gateX - P.gate / 2, gx1 = P.gateX + P.gate / 2, bz0 = P.breachZ - P.breach / 2, bz1 = P.breachZ + P.breach / 2;
  /* north, either side of the gate; east; south; west, either side of the breach */
  wall(-hx, -hz, gx0, -hz); wall(gx1, -hz, hx, -hz);
  wall(hx, -hz, hx, hz); wall(-hx, hz, hx, hz);
  wall(-hx, -hz, -hx, bz0); wall(-hx, bz1, -hx, hz);
  /* the corners, a squared stone each, a hand higher */
  for (const [cx, cz] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]) { const [lo, hi] = span(cx - 0.5, cz - 0.5, cx + 0.5, cz + 0.5); M.ink(R.pick(STONES), SURF.block, 0.12); box(cx, (lo - 0.35 + hi + P.h + 0.32) / 2, cz, 0.5, (hi + P.h + 0.67 - lo) / 2, 0.5, 0, 0.8); solid(cx, cz, 0.5, 0.5, lo - 1, hi + P.h + 0.32); }
  /* the gate's two posts, taller, and the hinge pins of a gate long gone */
  for (const px of [gx0 - 0.3, gx1 + 0.3]) {
    const [lo, hi] = span(px - 0.3, -hz - 0.3, px + 0.3, -hz + 0.3), top = hi + 1.75;
    M.ink(R.pick(STONES), SURF.block, 0.1); box(px, (lo - 0.4 + top) / 2, -hz, 0.32, (top - lo + 0.4) / 2, 0.36, R.range(-0.04, 0.04), 0.8); solid(px, -hz, 0.32, 0.36, lo - 1, top);
    M.ink(R.pick(CAP), SURF.ruin, 0.1); box(px, top + 0.08, -hz, 0.38, 0.08, 0.42, 0, 0.9);
    M.ink(0x2c2a28, SURF.plain, 0.05); for (const y of [0.5, 1.3]) box(px + (px < P.gateX ? 0.34 : -0.34), hi + y, -hz, 0.05, 0.03, 0.05);
  }
  /* the breach: two low stubs of the wall's foot, under the knee (walked over), and its stones spilled outward */
  wall(-hx, bz0, -hx, bz0 + 1.2, 0.22, false); wall(-hx, bz1 - 0.9, -hx, bz1, 0.18, false);
  for (let i = 0; i < 22; i++) {
    const lz = R.range(bz0 - 0.5, bz1 + 0.5), lx = -hx - R.range(-0.3, 2.6) * (1 + 0.3 * R()), s = R.range(0.14, 0.34), y = g(lx, lz);
    M.ink(R.pick(i % 4 ? STONES : CAP), SURF.ruin, 0.16); box(lx, y + s * 0.4, lz, s * R.range(1.1, 1.8), s * 0.65, s, R.range(0, 3.1), 0.82);
  }
  /* and here and there round the rest a capstone has come down beside the wall */
  for (let i = 0; i < 14; i++) {
    const side = R.int(0, 3), f = R.range(-0.9, 0.9), out = R.chance(0.5) ? 1 : -1;
    const lx = side === 0 || side === 2 ? f * hx : (side === 1 ? hx : -hx) + out * R.range(0.6, 1.1), lz = side === 1 || side === 3 ? f * hz : (side === 0 ? -hz : hz) + out * R.range(0.6, 1.1);
    if (side === 0 && Math.abs(lx - P.gateX) < P.gate) continue;
    const s = R.range(0.1, 0.16); M.ink(R.pick(CAP), SURF.ruin, 0.14); box(lx, g(lx, lz) + s * 0.6, lz, R.range(0.25, 0.4), s, R.range(0.2, 0.3), R.range(0, 3.1), 0.85);
  }

  /* ---- the cell: four walls of the same stone, roofless; its door on the west, under a lintel; the east gable standing
     to its peak, the west one fallen to the eaves; what is left of the roof's timbers fallen in */
  const C = P.cell, cw = C.cw;
  const [clo, chi] = span(C.x - C.hx, C.z - C.hz, C.x + C.hx, C.z + C.hz), cy0 = clo - 0.4, eave = chi + C.ch;
  const cellWall = (lx, lz, hx2, hz2, y1) => {
    /* the wall to a little under its top, and over it its last course in stones of their own heights: a ragged top */
    const body = y1 - 0.4, long = hx2 > hz2, L = long ? hx2 : hz2, n = Math.max(2, Math.round(L * 2 / 0.8));
    M.ink(R.pick(STONES), SURF.ruin, 0.14); box(lx, (cy0 + body) / 2, lz, hx2, (body - cy0) / 2, hz2, 0, 0.8);
    for (let k = 0; k < n; k++) {
      if (R.chance(0.12)) continue;
      const f = (k + 0.5) / n - 0.5, sx = long ? lx + f * L * 2 : lx, sz = long ? lz : lz + f * L * 2, h = R.range(0.12, 0.42);
      M.ink(R.pick(STONES), SURF.ruin, 0.16); box(sx, body + h / 2, sz, long ? L / n + 0.01 : hx2 * R.range(0.92, 1.02), h / 2, long ? hz2 * R.range(0.92, 1.02) : L / n + 0.01, R.range(-0.02, 0.02), 0.95);
    }
    solid(lx, lz, hx2, hz2, cy0 - 1, body + 0.25);
  };
  /* north and south, whole; east, whole and up into the gable */
  cellWall(C.x, C.z - C.hz + cw / 2, C.hx, cw / 2, eave);
  cellWall(C.x, C.z + C.hz - cw / 2, C.hx, cw / 2, eave - 0.25);
  cellWall(C.x + C.hx - cw / 2, C.z, cw / 2, C.hz - cw, eave);
  /* the gable over the east wall: a triangle of the wall's own thickness, coped along its two slopes, and a capstone at
     its peak; built in a frame of its own whose x is the wall's thickness and z runs along it */
  { const rise = C.gable - C.ch, t = cw / 2, half = C.hz, [x, z] = W(C.x + C.hx - t, C.z), y = eave - 0.4;
    const face = (pts, out) => {
      const [a, b, c] = pts, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      const ok = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0, q = ok ? pts : pts.slice().reverse();
      if (q.length === 3) M.tri(q[0], q[1], q[2], 0.9, 0.9, 1); else M.quad(q[0], q[1], q[2], q[3], 1, 1, 1, 1);
    };
    M.at(x, y, z, yaw).ink(R.pick(STONES), SURF.ruin, 0.12);
    for (const sx of [-1, 1]) face([[sx * t, 0, -half], [sx * t, 0, half], [sx * t, rise + 0.4, 0]], [sx, 0, 0]);
    M.ink(R.pick(CAP), SURF.ruin, 0.1);
    for (const sz of [-1, 1]) {
      /* the coping: a slab along the slope, a hand proud of either face */
      const lo = [0, 0.02, sz * (half + 0.08)], hi = [0, rise + 0.42, 0], up = 0.14, e = t + 0.06;
      face([[-e, lo[1], lo[2]], [e, lo[1], lo[2]], [e, hi[1], hi[2]], [-e, hi[1], hi[2]]].map(([a, b, c]) => [a, b + up, c]), [0, 1, sz]);
      face([[-e, lo[1], lo[2]], [-e, hi[1], hi[2]], [-e, hi[1] + up, hi[2]], [-e, lo[1] + up, lo[2]]], [-1, 0, 0]);
      face([[e, lo[1], lo[2]], [e, hi[1], hi[2]], [e, hi[1] + up, hi[2]], [e, lo[1] + up, lo[2]]], [1, 0, 0]);
    }
    M.ink(R.pick(CAP), SURF.block, 0.1).box(0, rise + 0.62, 0, t + 0.08, 0.12, 0.26, 0, 0.9);
    solid(C.x + C.hx - t, C.z, t, C.hz * 0.5, eave - 0.4, eave + rise * 0.7);
  }
  /* the west wall, broken down to a little over the door's head, and the door in it */
  { const dz0 = C.z - C.door / 2, dz1 = C.z + C.door / 2, x = C.x - C.hx + cw / 2, low = chi + 2.05;
    const a0 = C.z - C.hz + cw, a1 = C.z + C.hz - cw;
    cellWall(x, (a0 + dz0) / 2, cw / 2, (dz0 - a0) / 2, low + 0.2);
    cellWall(x, (dz1 + a1) / 2, cw / 2, (a1 - dz1) / 2, low + 0.05);
    /* the lintel, one long stone, and the worn sill under the door */
    M.ink(R.pick(CAP), SURF.block, 0.1); box(x, chi + 1.95, C.z, cw / 2 + 0.04, 0.14, C.door / 2 + 0.35, 0, 0.9);
    M.ink(R.pick(STONES), SURF.block, 0.1); box(x, g(C.x - C.hx, C.z) + 0.02, C.z, cw / 2 + 0.06, 0.06, C.door / 2, 0, 0.9);
    solid(x, C.z, cw / 2, C.door / 2 + 0.35, chi + 1.81, low + 0.2);   /* over the door: a head is stopped by the lintel */
  }
  /* inside: the roof's timbers fallen in, the ridge beam across the floor and two rafters by it, the cell's door clear */
  { for (const [dx, dz, r, l, tw] of [[-0.6, 1.3, 0.13, 1.6, 0.2], [0.6, -0.9, 0.07, 1.3, -0.3], [-0.9, -0.5, 0.07, 1.1, 1.2]]) {
      const [x, z] = W(C.x + dx, C.z + dz), y = g(C.x + dx, C.z + dz);
      M.ink(r > 0.1 ? OLD : TIMBER, SURF.wood, 0.1).at(x, y + r * 0.8, z, yaw + tw).log(0, 0, 0, r, l, 7);
    }
    /* a stone bench along the north wall, his bed once */
    M.ink(R.pick(STONES), SURF.block, 0.1); box(C.x + 0.2, clo + 0.22, C.z - C.hz + cw + 0.4, 1.5, 0.24, 0.38, 0, 0.85);
    solid(C.x + 0.2, C.z - C.hz + cw + 0.4, 1.5, 0.38, clo - 0.5, clo + 0.46);
  }

  /* ---- the beds: low kerbs of small stones and dark soil in them, a little proud of the grass */
  const [bhx, bhz, bh] = P.bed, herbs = [];
  P.beds.forEach(([bx, bz], i) => {
    const [lo, hi] = span(bx - bhx, bz - bhz, bx + bhx, bz + bhz), top = hi + bh;
    M.ink(SOIL, SURF.plain, 0.08); box(bx, (lo - 0.2 + top - 0.04) / 2, bz, bhx - 0.12, (top - 0.04 - lo + 0.2) / 2, bhz - 0.12, 0, 0.9);
    for (const [ex, ez, ehx, ehz] of [[bx, bz - bhz + 0.08, bhx, 0.09], [bx, bz + bhz - 0.08, bhx, 0.09], [bx - bhx + 0.08, bz, 0.09, bhz - 0.16], [bx + bhx - 0.08, bz, 0.09, bhz - 0.16]]) {
      const n = Math.max(2, Math.round(Math.max(ehx, ehz) * 2 / 0.45));
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n - 0.5, sx = ehx > ehz ? ex + f * ehx * 2 : ex, sz = ehz > ehx ? ez + f * ehz * 2 : ez;
        if (R.chance(0.08)) continue;   /* a stone gone here and there */
        M.ink(R.pick(STONES), SURF.ruin, 0.18); box(sx, (lo - 0.15 + top) / 2, sz, ehx > ehz ? ehx / n + 0.01 : 0.1, (top - lo + 0.15) / 2 * R.range(0.92, 1.06), ehz > ehx ? ehz / n + 0.01 : 0.1, R.range(-0.08, 0.08), 0.8);
      }
    }
    const [x, z] = W(bx, bz); Z.floor(x, z, bhx, bhz, yaw, top);
    /* moonwort, two to a bed but the last (the herbs' own rows: world/build.js hands them to game/play.js, which picks them) */
    for (let k = 0; k < (i === 3 ? 1 : 2); k++) { const [hx2, hz2] = W(bx + (k ? 0.9 : -0.8) + R.range(-0.3, 0.3), bz + R.range(-0.25, 0.25)); herbs.push({ id: 'mwh' + herbs.length, x: hx2, z: hz2, y: top - 0.04 }); }
  });

  /* ---- the well: a ring of dressed stones round a black shaft, a stone kerb on top, and the frame of its windlass */
  { const Wl = P.well, [lo, hi] = span(Wl.x - Wl.r, Wl.z - Wl.r, Wl.x + Wl.r, Wl.z + Wl.r), top = hi + 0.72, [cx, cz] = W(Wl.x, Wl.z), n = 11;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, rr = Wl.r - 0.15, lx = Wl.x + Math.cos(a) * rr, lz = Wl.z + Math.sin(a) * rr, [x, z] = W(lx, lz);
      M.ink(R.pick(STONES), SURF.block, 0.12).at(x, 0, z, yaw - a).box(0, (lo - 0.3 + top) / 2, 0, 0.17, (top - lo + 0.3) / 2, Wl.r * Math.PI / n + 0.03, 0, 0.8);
    }
    M.ink(0x070605, SURF.plain, 0).at(cx, 0, cz, 0).drum(0, top - 0.5, 0, Wl.r - 0.3, Wl.r - 0.3, 0.01, 10, true, 1);
    Z.circle(cx, cz, Wl.r + 0.05, lo - 1, top);
    /* the windlass: two posts, the roller across them with its rope down the shaft, and a crank */
    for (const s of [-1, 1]) { const lz = Wl.z + s * (Wl.r + 0.05); M.ink(TIMBER, SURF.wood, 0.1); box(Wl.x, (top + top + 1.3) / 2 - 0.3, lz, 0.08, 0.95, 0.08); }
    { const [x, z] = W(Wl.x, Wl.z); M.ink(OLD, SURF.wood, 0.08).at(x, top + 0.9, z, yaw + Math.PI / 2).log(0, 0, 0, 0.09, Wl.r + 0.15, 7);
      M.ink(0x6a5a40, SURF.cloth, 0.05).at(x, 0, z, yaw).box(0.05, top + 0.35, 0, 0.012, 0.55, 0.012); }
    M.ink(0x2c2a28, SURF.plain, 0.05); box(Wl.x, top + 0.9, Wl.z + Wl.r + 0.25, 0.03, 0.2, 0.03);
  }

  /* ---- the skeps: three straw hives on a slab across two stones, inside the north wall where the sun comes in */
  { const S = P.skeps, [lo, hi] = span(S.x - 1.4, S.z - 0.4, S.x + 1.4, S.z + 0.4), top = hi + 0.5;
    for (const sx of [-1.1, 1.1]) { M.ink(R.pick(STONES), SURF.block, 0.1); box(S.x + sx, (lo - 0.2 + top - 0.1) / 2, S.z, 0.22, (top - 0.1 - lo + 0.2) / 2, 0.3, 0, 0.85); }
    M.ink(R.pick(CAP), SURF.block, 0.1); box(S.x, top - 0.05, S.z, 1.5, 0.06, 0.38, 0, 0.92);
    solid(S.x, S.z, 1.5, 0.38, lo - 0.5, top);
    [[-0.95, 0], [0.05, 0.03], [1.0, 1]].forEach(([dx, fallen], k) => {
      const [x, z] = W(S.x + dx, S.z);
      if (!fallen) {
        /* a skep: coiled straw, a dome in five bands, each a shade apart, with its doorway at the foot */
        const rs = [0.3, 0.29, 0.25, 0.18, 0.09, 0.0], hs = [0, 0.13, 0.26, 0.37, 0.45, 0.5];
        for (let b = 0; b < 5; b++) M.ink(b % 2 ? STRAW : 0x9a7c48, SURF.thatch, 0.08).at(x, top, z, k).drum(0, hs[b], 0, rs[b], rs[b + 1], hs[b + 1] - hs[b], 9, b === 4, 0.9);
        M.ink(0x1a140d, SURF.plain, 0).at(x, top, z, yaw).box(0, 0.05, 0.29, 0.06, 0.04, 0.015);
      } else {
        /* the third blown down onto the grass in front, on its side and broken open */
        const gx = S.x + dx + 0.3, gz = S.z + 0.9, [wx, wz] = W(gx, gz), y = g(gx, gz);
        M.ink(0x8c7244, SURF.thatch, 0.1).at(wx, y + 0.28, wz, yaw + 0.7).log(0, 0, 0, 0.27, 0.22, 9);
      }
    });
  }

  /* ---- what else lies about: a stone trough by the well, a rotted barrow, and a bed's broken edging */
  { const lx = P.well.x + 2.2, lz = P.well.z + 0.6, y = g(lx, lz);
    M.ink(R.pick(STONES), SURF.block, 0.12); box(lx, y + 0.22, lz, 0.85, 0.26, 0.36, 0.1, 0.82); solid(lx, lz, 0.85, 0.36, y - 0.5, y + 0.48, 0.1);
    M.ink(0x1e2420, SURF.plain, 0.04); box(lx, y + 0.44, lz, 0.68, 0.02, 0.22, 0.1, 1); }
  { const lx = -1.2, lz = 5.2, [x, z] = W(lx, lz), y = g(lx, lz);
    M.ink(OLD, SURF.wood, 0.12).at(x, y, z, yaw + 2.2).box(0, 0.32, 0, 0.42, 0.05, 0.6, 0, 0.9).box(-0.42, 0.42, 0, 0.04, 0.12, 0.6).box(0.42, 0.42, 0, 0.04, 0.12, 0.6)
      .box(0, 0.42, 0.6, 0.42, 0.12, 0.04).box(-0.3, 0.3, -1.0, 0.035, 0.035, 0.5, 0.06).box(0.3, 0.3, -1.0, 0.035, 0.035, 0.5, -0.06);
    M.at(x, y, z, yaw + 2.2).log(0, 0.22, 0.75, 0.2, 0.045, 8); }

  const mesh = M.mesh('hermitage'); scene.add(mesh);
  /* the chest: against the gable wall inside the cell, its front to the door */
  const [kx, kz] = W(C.x + C.hx - cw - 0.75, C.z + 0.3);
  return { mesh, herbs, chest: { id: P.id, x: kx, z: kz, yaw: yaw + Math.PI / 2, reach: P.reach } };
}
