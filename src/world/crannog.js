/* global THREE */
// The crannog (Session 3752; backlog 1.14, "a land worth leaving the road for"): off the south-east shore, in the wood
// between the barrow and the whale's strand, where nothing to find or fight stood within 140 m. Long ago a family built
// their own island here, a ring of piles driven into the sea's floor and filled with stone and brushwood, and on it a
// round house of wattle under a cone of thatch, inside a palisade of stakes; a causeway of planks on piles ran out to it
// from the shore. They are long gone. The palisade leans and is breached on its sea side, one leaf of its gate is down,
// and most of the causeway's planks have gone: what is left of it is the deck at either end and, between, a few of its
// bents with a plank or two still lying on their caps, to be jumped from one to the next at a run over two metres of sea. The
// chest is in the round house by the cold hearth. Timber, wattle and thatch, standing in the water, where the places
// before it stood on land. Nothing of the vale's land changes; the shore under the causeway's foot is kept clear of
// trees by the paint. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* In world coordinates, square to the world: `x`, `z` the island's middle, and every height over the sea (the sea is at
   0 in the vale). `isle` the island: its radius at its top and at its foot, and its top. `wall` the palisade: its radius,
   the top of its stakes, the gate's half-width (it faces west, to the shore) and the breach on its sea side (an angle
   about +x and its half-width in radians). `house` the round house: its middle, radius, the wall's top, the eaves and the
   apex, how far its eaves stand out, and how many chords its wall is (two of them, facing west, are its door). `way` the causeway, along x from the shore: its half-width, its
   deck's top, how long the slope down to the shore is at its foot, where the deck on the shore side ends (`x0` to `x1`) and where it begins again by the gate (`x2`), and
   `pads`, the bents left between: each [x, half its length along the way, its top]. `from` where the jump-in stands, on
   the shore; `chest` in the round house */
export const CRANNOG = {
  id: 'crannog', reach: 2,
  x: 770, z: 697,
  isle: { r: 10.5, foot: 12.0, top: 1.0 },
  wall: { r: 9.5, top: 3.5, gate: 1.4, breach: [0.55, 0.16] },
  house: { at: [1.6, 0.4], r: 4.6, top: 2.3, eaves: 1.7, over: 0.6, apex: 6.6, n: 36 },
  way: { hw: 1.1, top: 1.12, x0: -36, ramp: 3.2, x1: -33.6, x2: -10.0,
    pads: [[-30.7, 0.5, 1.08], [-27.3, 0.6, 0.94], [-23.7, 0.5, 1.0, 1], [-20.35, 0.65, 0.98], [-16.3, 0.6, 1.2], [-12.9, 0.5, 1.02]] },   /* gaps of 2.4, 2.3, 2.5, 2.2, 2.8 (a jump from the very edge), 2.3 and 2.4 m: a running jump carries 3.1 m and a run off an edge 1.7, and the hands take a ledge 1.4 m off (MANTLE, actors/player.js). The bents are a metre to 1.3 m long, so a sprinting jump (4.7 m) carries over the next and into the sea: the way is crossed at a run, a jump at each edge. Seven jumps where there were five (his note, 28 Dec 2026: "It was pretty easy to close the gap"; Session 4030): the deck on the shore side is cut back 6.6 m, so the first two are over the shallows and out of the gate's bow, and the third bent has lost its planks but one along its south side (its fourth value, the side: 1 south (+z), -1 north) */
  from: [-40, 2.5],
  chest: [5.0, 0.9],
};
const P0 = CRANNOG;
export const crannogAt = (dx, dz, P = P0) => [P.x + dx, P.z + dz];

/* What the crannog does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock on the shore where the
   causeway comes ashore, bare earth at its foot, and a trail in through the wood from the west, grown over */
export function crannogPaint(g, { stroke, disc }, P = P0) {
  { const [x, z] = crannogAt(-37, 1, P); disc(x, z, 16, '#300000', 5); disc(x + 2, z, 4, '#500000', 2); }
  const pts = [[-34, 1], [-48, 4], [-66, 0], [-86, -8], [-110, -6], [-140, 4]].map(([dx, dz]) => { const [x, z] = crannogAt(dx, dz, P); return { x, z }; });
  stroke(pts, 2.6, '#500000', 2); stroke(pts.slice(0, 3), 1.2, '#700000', 1);
}

const TIMBER = [0x5a4d3f, 0x534739, 0x605242, 0x4c4136], DARKWOOD = 0x3b3229, WET = 0x2f2a24, GREY = [0x6e675c, 0x676054, 0x756d61];
const DAUB = [0x8a7a62, 0x82735c, 0x917f66], THATCH = [0x6f5d3e, 0x675638, 0x76643f], EARTH = [0x5a5040, 0x544a3a, 0x5f5544];
const STONE = [0x6f6a62, 0x666159, 0x77716a], TURF = [0x56603f, 0x5b6542, 0x4f5a3a], WEED = [0x3f4a2e, 0x46512f];

/* a face of four corners whose front is the side away from `ref` (as world/boulders.js's) */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
  if (nx * mx + ny * my + nz * mz > 0) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(b, a, d, c, lo, lo, hi, hi);
}
/* the same, its front towards the direction `n` */
function toward(M, a, b, c, d, n, lo = 1, hi = 1) {
  const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
  face(M, a, b, c, d, [mid[0] - n[0], mid[1] - n[1], mid[2] - n[2]], lo, hi);
}

/* a squared timber from a to b (world points), `w` wide and `h` deep, any way it lies: drawn only */
function beam(M, a, b, w, h = w) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1;
  const u = [ux / L, uy / L, uz / L];
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const C = (p, sv, sn) => [p[0] + v[0] * sv * w / 2 + n[0] * sn * h / 2, p[1] + v[1] * sv * w / 2 + n[1] * sn * h / 2, p[2] + v[2] * sv * w / 2 + n[2] * sn * h / 2];
  const ref = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], S = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) { const [s0, t0] = S[i], [s1, t1] = S[(i + 1) % 4]; face(M, C(a, s0, t0), C(b, s0, t0), C(b, s1, t1), C(a, s1, t1), ref, 0.85, 1); }
  face(M, C(a, 1, 1), C(a, -1, 1), C(a, -1, -1), C(a, 1, -1), ref, 0.8, 0.8); face(M, C(b, 1, 1), C(b, -1, 1), C(b, -1, -1), C(b, 1, -1), ref, 0.9, 0.9);
}
/* a round stake, pointed or broken at its head: a log upright from y0 to y1 at x, z, leaning by (lx, lz) at its head */
function stake(M, x, y0, z, y1, r, lx = 0, lz = 0, point = true) {
  const n = 6, top = [x + lx, y1, z + lz], ring = (y, k, ox, oz) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return [x + ox + Math.cos(a) * r * k, y, z + oz + Math.sin(a) * r * k]; });
  const A = ring(y0, 1, 0, 0), B = ring(y1 - (point ? r * 2.2 : 0), 1, lx * 0.96, lz * 0.96), ref = [x + lx / 2, (y0 + y1) / 2, z + lz / 2];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(M, A[i], A[j], B[j], B[i], [ref[0], (A[i][1] + B[i][1]) / 2, ref[2]], 0.8, 1); if (point) M.tri(B[i], B[j], top, 1, 1, 1.05); }
  if (!point) for (let i = 1; i < n - 1; i++) M.tri(B[0], B[i + 1], B[i], 0.95, 0.95, 0.95);
}

export function buildCrannog(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('crannog'), M = new Mesher(3752), out = {};
  const I = P.isle, TOP = I.top, W = (dx, dz) => crannogAt(dx, dz, P), pt = (dx, y, dz) => { const [x, z] = W(dx, dz); return [x, y, z]; };
  const wood = (wet = false) => M.ink(wet ? WET : R.pick(TIMBER), SURF.wood, 0.08);
  M.at(0, 0, 0, 0);

  /* ---- the island: its flank of stone and brushwood from the sea's floor to its top, a ring of piles round its edge, and
     its top of trodden earth and turf; solid to its top and stood on there */
  {
    const n = 40, edge = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 1 + R.range(-0.025, 0.025); edge.push([Math.cos(a) * I.r * k, Math.sin(a) * I.r * k, a]); }
    const foot = edge.map(([ex, ez, a]) => { const [x, z] = W(Math.cos(a) * I.foot, Math.sin(a) * I.foot); return [x, H(x, z) - 0.4, z]; });
    const rim = edge.map(([ex, ez]) => pt(ex, TOP, ez)), mid = pt(0, -3, 0);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, wl = [0, 1].map((k) => { const q = k ? j : i; return [rim[q][0] + (foot[q][0] - rim[q][0]) * 0.3, 0.05, rim[q][2] + (foot[q][2] - rim[q][2]) * 0.3]; });
      M.ink(R.pick(WEED), SURF.stone, 0.12); face(M, foot[i], foot[j], wl[1], wl[0], mid, 0.6, 0.75);   /* under the water, weed and slime */
      M.ink(R.chance(0.45) ? DARKWOOD : R.chance(0.5) ? R.pick(EARTH) : R.pick(STONE), SURF.stone, 0.14); face(M, wl[0], wl[1], rim[j], rim[i], mid, 0.6, 0.85);   /* over it, stone and brushwood packed with earth, dark with wet */
    }
    /* the top: a fan of earth, with turf over most of it and a worn way from the gate to the door */
    const c = pt(0, TOP, 0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = edge[i][2]; M.ink(Math.abs(Math.cos(a) + 1) < 0.2 ? R.pick(EARTH) : R.pick(TURF), SURF.plaster, 0.1); M.tri(c, rim[j], rim[i], 1, 0.95, 0.95); }
    /* the piles that hold its edge, close set, their heads a little over the top, some leaning out */
    for (let i = 0; i < 150; i++) {
      const a = i / 150 * 6.283 + R.range(-0.01, 0.01), r = I.r + 0.12, [x, z] = W(Math.cos(a) * r, Math.sin(a) * r);
      if (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) < 0) continue;   /* where the causeway comes in */
      const lean = R.chance(0.15) ? R.range(0.05, 0.3) : 0;
      M.ink(R.chance(0.4) ? WET : R.pick(TIMBER), SURF.wood, 0.1); stake(M, x, H(x, z) - 0.2, z, TOP + R.range(0.15, 0.6), R.range(0.1, 0.14), Math.cos(a) * lean, Math.sin(a) * lean, false);
    }
    const pts = edge.map(([ex, ez]) => W(ex * 1.02, ez * 1.02));
    Z.prism(pts, -8, TOP - 0.05); Z.prism(pts, -8, TOP - 0.05, TOP);
  }

  /* ---- the palisade: stakes pointed at their heads, close set on a ring, lashed to a rail along their inside; the gate
     facing the shore with its two posts and a lintel, one leaf hanging open and one fallen in; and a breach on its sea
     side where a stretch has gone over into the water. Solid in chords along the ring, but at the gate and the breach */
  {
    const Wl = P.wall, r = Wl.r, gateA = Math.asin(Wl.gate / r), [bA, bW] = Wl.breach;
    const inGate = (a) => { const d = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)); return Math.abs(d) < gateA; };
    const inBreach = (a) => Math.abs(Math.atan2(Math.sin(a - bA), Math.cos(a - bA))) < bW;
    const N = 260;
    for (let i = 0; i < N; i++) {
      const a = i / N * 6.283; if (inGate(a)) continue;
      const [x, z] = W(Math.cos(a) * r, Math.sin(a) * r);
      if (inBreach(a)) {   /* gone over into the sea, lying out from the ring, a few still standing as stumps */
        if (R.chance(0.3)) { M.ink(R.pick(TIMBER), SURF.wood, 0.08); stake(M, x, TOP - 0.2, z, TOP + R.range(0.3, 0.9), 0.12, 0, 0, false); }
        else if (R.chance(0.6)) { const L = R.range(2.0, 2.6), q = R.range(-0.25, 0.25), [ex, ez] = W(Math.cos(a + q * 0.05) * (r + L), Math.sin(a + q * 0.05) * (r + L)); wood(true); beam(M, [x, TOP + 0.1, z], [ex, R.range(-0.2, 0.25), ez], 0.2); }
        continue;
      }
      const lean = 0.04 + Math.max(0, Math.cos(a - 2.2)) * 0.22, h = Wl.top + R.range(-0.25, 0.2);
      M.ink(R.chance(0.18) ? DARKWOOD : R.pick(TIMBER), SURF.wood, 0.1); stake(M, x, TOP - 0.3, z, h, R.range(0.1, 0.13), Math.cos(a) * lean, Math.sin(a) * lean, !R.chance(0.08));
    }
    /* the rails along its inside, at two heights, broken at the gate and the breach */
    for (const y of [TOP + 0.6, TOP + 1.85]) for (let i = 0; i < 36; i++) {
      const a0 = i / 36 * 6.283, a1 = (i + 1) / 36 * 6.283, am = (a0 + a1) / 2; if (inGate(am) || inGate(a0) || inGate(a1) || inBreach(am)) continue;
      M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, pt(Math.cos(a0) * (r - 0.2), y, Math.sin(a0) * (r - 0.2)), pt(Math.cos(a1) * (r - 0.2), y, Math.sin(a1) * (r - 0.2)), 0.1);
    }
    for (let i = 0; i < 48; i++) {
      const a0 = i / 48 * 6.283, a1 = (i + 1) / 48 * 6.283, am = (a0 + a1) / 2; if (inGate(am) || inBreach(am)) continue;
      const [ax, az] = W(Math.cos(a0) * r, Math.sin(a0) * r), [bx, bz] = W(Math.cos(a1) * r, Math.sin(a1) * r);
      Z.wall(ax, az, bx, bz, 0.34, TOP - 0.4, Wl.top + 0.3);
    }
    /* the gate: two tall posts, a lintel, a leaf hung open against the inside, and the other fallen flat inside it */
    {
      const gx = -Math.cos(gateA) * r;
      for (const s of [-1, 1]) { const [x, z] = W(gx, s * (Wl.gate + 0.05)); wood(); beam(M, [x, TOP - 0.3, z], [x, Wl.top + 0.75, z], 0.3); Z.box(x, z, 0.2, 0.2, 0, TOP - 0.5, Wl.top + 0.8); }
      wood(); beam(M, pt(gx, Wl.top + 0.6, -Wl.gate - 0.3), pt(gx, Wl.top + 0.6, Wl.gate + 0.3), 0.26, 0.3);
      /* the leaf hung open: swung in against the palisade north of the gate, a little off its hinge */
      for (let k = 0; k < 7; k++) { const t = k * 0.21; wood(); beam(M, pt(gx + 0.3 + t * 0.95, TOP + 0.05, -Wl.gate - 0.15 - t * 0.31), pt(gx + 0.3 + t * 0.95, TOP + 2.2 - k * 0.02, -Wl.gate - 0.15 - t * 0.31), 0.18, 0.08); }
      { const a = pt(gx + 0.3, TOP + 0.5, -Wl.gate - 0.15), b = pt(gx + 1.65, TOP + 0.5, -Wl.gate - 0.6); M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, a, b, 0.12); beam(M, [a[0], TOP + 1.8, a[2]], [b[0], TOP + 1.8, b[2]], 0.12);
        const [cx, cz] = W(gx + 1.0, -Wl.gate - 0.38); Z.box(cx, cz, 0.72, 0.12, Math.atan2(0.45, 1.35), TOP, TOP + 2.2); }
      /* the leaf fallen: flat on the ground just inside, south of the way, its boards lying a hand over the earth */
      for (let k = 0; k < 7; k++) { wood(); beam(M, pt(gx + 0.6, TOP + 0.08, 0.35 + k * 0.21), pt(gx + 2.7, TOP + 0.12, 0.45 + k * 0.21), 0.19, 0.07); }
      M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, pt(gx + 1.0, TOP + 0.17, 0.3), pt(gx + 1.0, TOP + 0.17, 1.8), 0.12, 0.06); beam(M, pt(gx + 2.3, TOP + 0.18, 0.35), pt(gx + 2.3, TOP + 0.18, 1.85), 0.12, 0.06);
    }
  }

  /* ---- the round house: a wall of wattle daubed with clay, both faces drawn, its top a little ragged; a doorway with two
     posts and a lintel facing the gate; a cone of thatch over it on rafters, open at its head for the smoke, drawn inside
     and out, with a hole fallen through on the sea side. Solid in chords, but at the door; its thatch a roof to one
     within, and stood on as a cone */
  {
    const Hs = P.house, [hx, hz] = Hs.at, r = Hs.r, n = Hs.n, doorA = 2 * Math.PI / n;
    const atA = (a, rr, y) => pt(hx + Math.cos(a) * rr, y, hz + Math.sin(a) * rr);
    const inDoor = (a) => Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < doorA * 0.9;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283; if (inDoor((a0 + a1) / 2)) continue;
      const t0 = TOP + Hs.top + R.range(-0.08, 0.04), t1 = TOP + Hs.top + R.range(-0.08, 0.04), out = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], inn = out.map((e) => -e);
      M.ink(R.pick(DAUB), SURF.plaster, 0.12);
      toward(M, atA(a0, r + 0.13, TOP - 0.05), atA(a1, r + 0.13, TOP - 0.05), atA(a1, r + 0.13, t1), atA(a0, r + 0.13, t0), out, 0.8, 1);
      M.ink(R.pick(DAUB), SURF.plaster, 0.12);
      toward(M, atA(a0, r - 0.13, TOP), atA(a1, r - 0.13, TOP), atA(a1, r - 0.13, t1), atA(a0, r - 0.13, t0), inn, 0.6, 0.75);
      M.ink(DARKWOOD, SURF.wood, 0.06); M.quad(atA(a0, r - 0.13, t0), atA(a1, r - 0.13, t1), atA(a1, r + 0.13, t1), atA(a0, r + 0.13, t0), 0.8, 0.8, 0.8, 0.8);
      const [ax, az] = W(hx + Math.cos(a0) * r, hz + Math.sin(a0) * r), [bx, bz] = W(hx + Math.cos(a1) * r, hz + Math.sin(a1) * r);
      Z.wall(ax, az, bx, bz, 0.3, TOP - 0.2, TOP + Hs.top);
    }
    /* the doorway's cheeks and lintel */
    for (const s of [-1, 1]) { const a = Math.PI + s * doorA; wood(); beam(M, atA(a, r, TOP - 0.1), atA(a, r, TOP + 2.1), 0.2, 0.32); }
    wood(); beam(M, atA(Math.PI - doorA - 0.04, r, TOP + 2.06), atA(Math.PI + doorA + 0.04, r, TOP + 2.06), 0.22, 0.32);
    M.ink(R.pick(DAUB), SURF.plaster, 0.12); toward(M, atA(Math.PI - doorA, r + 0.14, TOP + 2.1), atA(Math.PI + doorA, r + 0.14, TOP + 2.1), atA(Math.PI + doorA, r + 0.14, TOP + Hs.top), atA(Math.PI - doorA, r + 0.14, TOP + Hs.top), [-1, 0, 0], 0.8, 0.9);   /* over the lintel */
    Z.box(...W(hx - r, hz), 0.3, r * Math.sin(doorA), 0, TOP + 2.0, TOP + Hs.top);
    /* the thatch: rings from the eaves to the smoke hole, outside and in, each quad its own straw; a hole on the sea side */
    const ER = r + Hs.over, ey = TOP + Hs.eaves, ay = TOP + Hs.apex, rings = 5, seg = 32, hole = (a, k) => k >= 1 && k <= 2 && Math.abs(Math.atan2(Math.sin(a - 0.35), Math.cos(a - 0.35))) < 0.2;
    const coneAt = (a, k) => { const t = k / rings, rr = ER * (1 - t) + 0.45 * t; return atA(a, rr, ey + (ay - ey) * t + (k === 0 ? -0.08 : 0)); };
    for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 6.283, a1 = (i + 1) / seg * 6.283; if (hole((a0 + a1) / 2, k)) continue;
      const nrm = [Math.cos((a0 + a1) / 2) * (ay - ey), ER, Math.sin((a0 + a1) / 2) * (ay - ey)];
      M.ink(R.pick(THATCH), SURF.thatch, 0.1); toward(M, coneAt(a0, k), coneAt(a1, k), coneAt(a1, k + 1), coneAt(a0, k + 1), nrm, 0.85, 1);
      M.ink(0x4a3d2a, SURF.thatch, 0.08); toward(M, coneAt(a0, k), coneAt(a1, k), coneAt(a1, k + 1), coneAt(a0, k + 1), nrm.map((e) => -e), 0.5, 0.4);
    }
    /* the hole's rafters, bare, and a few under the thatch inside */
    for (const a of [0.2, 0.5, 1.6, 2.9, 3.9, 5.1]) { M.ink(DARKWOOD, SURF.wood, 0.05); beam(M, atA(a, r - 0.05, TOP + Hs.top - 0.08), atA(a, 0.5, ay - 0.25), 0.1); }
    { const [x, z] = W(hx, hz); Z.circle(x, z, r - 0.15, TOP + Hs.top + 0.02, TOP + Hs.top + 0.25); }   /* its roof, to one jumping within */
    { const [x, z] = W(hx, hz), sl = (ay - ey) / (ER - 0.45); Z.floor(x, z, ER, ER, 0, (lx, lz) => { const d = Math.hypot(lx, lz); return d > ER ? -1e9 : ey + sl * (ER - Math.max(d, 0.45)) - 0.08; }); }   /* stood on as a cone, by one who lands on it from the air */
    /* its floor, beaten earth, a hand over the turf outside */
    { const c = pt(hx, TOP + 0.015, hz); for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283; M.ink(R.pick(EARTH), SURF.plaster, 0.08); M.tri(c, atA(a1, r, TOP + 0.015), atA(a0, r, TOP + 0.015), 1, 0.9, 0.9); } }
    /* inside: the hearth, a ring of stones with ash in it; a bed of old bracken against the wall on a kerb of logs; a
       quern; a pot on its side, a stack of turves; a loom's frame leaning by the door */
    { const [x, z] = W(hx - 0.3, hz); M.ink(0x2a2622, SURF.plaster, 0.1).at(x, TOP, z, 0).drum(0, 0, 0, 0.75, 0.7, 0.05, 12, true); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; M.ink(R.pick(STONE), SURF.stone, 0.12).at(x + Math.cos(a) * 0.85, TOP, z + Math.sin(a) * 0.85, a).box(0, 0.09, 0, 0.17, 0.09, 0.12, 0, 0.85); } M.at(0, 0, 0, 0); }
    { const a = 1.3, [x, z] = W(hx + Math.cos(a) * (r - 1.0), hz + Math.sin(a) * (r - 1.0)); M.ink(0x5b4c32, SURF.cloth, 0.12).at(x, TOP, z, -a).box(0, 0.16, 0, 0.75, 0.16, 1.3, 0, 0.8); M.ink(DARKWOOD, SURF.wood, 0.06).log(-0.8, 0.14, 0, 0.13, 1.35, 7, Math.PI / 2); M.at(0, 0, 0, 0); Z.box(x, z, 0.85, 1.3, -a + Math.PI / 2, TOP - 0.5, TOP + 0.32); }
    { const [x, z] = W(hx + 1.2, hz - 2.6); M.ink(R.pick(STONE), SURF.stone, 0.1).at(x, TOP, z, 0.4).drum(0, 0, 0, 0.36, 0.36, 0.14, 10, true).drum(0, 0.15, 0, 0.32, 0.3, 0.12, 10, true); M.at(0, 0, 0, 0); }
    { const [x, z] = W(hx - 2.3, hz + 2.5); M.ink(0x6b4a33, SURF.plaster, 0.1).at(x, TOP + 0.25, z, 0.3).drum(0, -0.25, 0, 0.2, 0.28, 0.45, 10, false); M.at(0, 0, 0, 0); }
    { const [x, z] = W(hx - 3.1, hz - 2.2); for (let k = 0; k < 4; k++) M.ink(R.pick(EARTH), SURF.plaster, 0.1).at(x + R.range(-0.05, 0.05), TOP + 0.06 + k * 0.12, z, 0.6).box(0, 0, 0, 0.35, 0.06, 0.22, 0, 0.9); M.at(0, 0, 0, 0); }
  }

  /* ---- the causeway: pairs of piles all the way out; its deck whole on the shore and by the gate; between them the
     piles stand bare, broken off at the water or a little over it, but for four bents whose caps still carry a plank or
     two, to be hopped between. Each stood on, and solid under itself, so that nobody walks into its edge from the sea */
  {
    const Wy = P.way, hw = Wy.hw, y = Wy.top, gx = -Math.sqrt(P.wall.r * P.wall.r - P.wall.gate * P.wall.gate);
    const pile = (dx, s, top) => { const [x, z] = W(dx, s * (hw - 0.12)); M.ink(R.chance(0.5) ? WET : R.pick(TIMBER), SURF.wood, 0.1); stake(M, x, H(x, z) - 0.3, z, top, 0.13, R.range(-0.04, 0.04), R.range(-0.04, 0.04), false); };
    const deck = (d0, d1) => {
      for (let dx = d0; dx < d1 - 0.05; dx += 0.34) { wood(R.chance(0.25)); beam(M, pt(dx + 0.17, y - 0.04, -hw + R.range(-0.05, 0.05)), pt(dx + 0.17 + R.range(-0.04, 0.04), y - 0.04, hw + R.range(-0.05, 0.05)), 0.3, 0.07); }
      for (const s of [-1, 1]) { M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, pt(d0, y - 0.2, s * (hw - 0.12)), pt(d1, y - 0.2, s * (hw - 0.12)), 0.18, 0.24); }
      for (let dx = d0 + 0.3; dx < d1; dx += 2.2) for (const s of [-1, 1]) pile(dx, s, y - 0.3);
      const [x, z] = W((d0 + d1) / 2, 0); Z.floor(x, z, (d1 - d0) / 2, hw, 0, y); Z.box(x, z, (d1 - d0) / 2, hw, 0, -4, y - 0.06);
    };
    deck(Wy.x0, Wy.x1); deck(Wy.x2, gx + 0.4);
    /* its foot: the last stretch on the shore sloping down from the deck to the land, on a sill of stones */
    {
      const L = Wy.ramp, [sx, sz] = W(Wy.x0 - L, 0), y0 = H(sx, sz) + 0.06, yAt = (dx) => y0 + (y - y0) * (dx - (Wy.x0 - L)) / L;
      for (let dx = Wy.x0 - L; dx < Wy.x0 - 0.05; dx += 0.34) { wood(R.chance(0.25)); beam(M, pt(dx + 0.17, yAt(dx + 0.17) - 0.04, -hw + R.range(-0.05, 0.05)), pt(dx + 0.17, yAt(dx + 0.17) - 0.04, hw + R.range(-0.05, 0.05)), 0.3, 0.07); }
      for (const s of [-1, 1]) { M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, pt(Wy.x0 - L, y0 - 0.15, s * (hw - 0.12)), pt(Wy.x0, y - 0.2, s * (hw - 0.12)), 0.18, 0.24); }
      const [x, z] = W(Wy.x0 - L / 2, 0); Z.floor(x, z, L / 2, hw, 0, (lx) => yAt(Wy.x0 - L / 2 + lx));
    }
    /* the bare piles between, broken off at heights of their own, every 2.2 m as the rest */
    for (let dx = Wy.x1 + 1.0; dx < Wy.x2 - 0.4; dx += 2.2) for (const s of [-1, 1]) { if (P.way.pads.some(([px]) => Math.abs(px - dx) < 0.9)) continue; pile(dx, s, R.range(-0.3, 0.6)); }
    /* the bents left: two piles and a cap across them, and a plank or two along the cap where the deck was */
    for (const [px, ph, top, side] of Wy.pads) {
      for (const s of [-1, 1]) pile(px, s, top - 0.28);
      M.ink(DARKWOOD, SURF.wood, 0.06); beam(M, pt(px, top - 0.2, -hw - 0.15), pt(px, top - 0.2, hw + 0.15), 0.26, 0.2);
      if (side) {   /* one plank left, along the cap's end on that side: 0.36 m wide, the rest of the cap bare */
        const zc = side * (hw - 0.3); wood(); beam(M, pt(px - ph, top - 0.04, zc), pt(px + ph, top - 0.04 + R.range(-0.02, 0.02), zc + R.range(-0.04, 0.04)), 0.36, 0.07);
        const [x, z] = W(px, zc); Z.floor(x, z, ph, 0.2, 0, top); Z.box(x, z, ph, 0.2, 0, -4, top - 0.06);
        { const [cx, cz] = W(px, 0); Z.floor(cx, cz, 0.13, hw + 0.15, 0, top - 0.1); Z.box(cx, cz, 0.13, hw + 0.15, 0, -4, top - 0.16); }   /* the cap itself, 0.26 m of beam to stand on, as drawn */
        continue;
      }
      for (let dx = px - ph; dx < px + ph - 0.05; dx += 0.3) { wood(); beam(M, pt(dx + 0.15, top - 0.04, -hw + 0.05 + R.range(0, 0.1)), pt(dx + 0.15 + R.range(-0.05, 0.05), top - 0.04 + R.range(-0.02, 0.02), hw - 0.05 - R.range(0, 0.1)), 0.28, 0.07); }
      const [x, z] = W(px, 0); Z.floor(x, z, ph, hw, 0, top); Z.box(x, z, ph, hw, 0, -4, top - 0.06);
    }
    /* a plank that fell, lying out on the water against a pile, and one drifted up on the shore */
    { wood(true); beam(M, pt(-19.0, 0.04, 1.6), pt(-16.4, 0.02, 2.4), 0.3, 0.06); }
    { const [x, z] = W(-33, 3.4); wood(true); beam(M, [x, H(x, z) + 0.04, z], [x + 2.4, H(x + 2.4, z + 0.6) + 0.04, z + 0.6], 0.3, 0.06); }
    /* where it comes ashore: a sill of stones the deck's end lies on */
    for (let i = 0; i < 6; i++) { const [x, z] = W(Wy.x0 - Wy.ramp + 0.2, -1.2 + i * 0.48); M.ink(R.pick(STONE), SURF.stone, 0.12).at(x, H(x, z) - 0.05, z, R.range(0, 3)).box(0, 0.15, 0, 0.3, 0.2, 0.22, 0, 0.85); }
    M.at(0, 0, 0, 0);
  }

  /* ---- what is left on the island: a dugout drawn up on the north side, a rack for drying nets with the rags of one on it,
     a midden of shells, a stack of wattle hurdles against the palisade */
  {
    { const [x, z] = W(5.4, -5.2), yaw = 2.35; M.ink(DARKWOOD, SURF.wood, 0.06).at(x, TOP + 0.28, z, yaw).log(0, 0, 0, 0.38, 2.4, 9, 0); M.ink(0x1d1914, SURF.plain, 0).box(0, 0.36, 0, 2.1, 0.01, 0.26, 0, 1); M.at(0, 0, 0, 0); Z.box(x, z, 2.4, 0.4, -yaw, TOP - 0.5, TOP + 0.62); }
    { const [x, z] = W(-4.0, -5.4); for (const dx of [-1.2, 1.2]) { wood(); beam(M, [x + dx, TOP - 0.1, z], [x + dx, TOP + 1.75, z], 0.1); } wood(); beam(M, [x - 1.35, TOP + 1.7, z], [x + 1.35, TOP + 1.7, z], 0.08);
      M.ink(0x6a6150, SURF.cloth, 0.1); M.cloth([x - 1.15, TOP + 1.68, z], [x + 0.6, TOP + 1.68, z], [x + 0.4, TOP + 0.75, z + 0.1], [x - 1.0, TOP + 0.55, z + 0.05]); Z.box(x, z, 1.3, 0.12, 0, TOP, TOP + 1.8); }
    { const [x, z] = W(-2.0, 6.6); for (let i = 0; i < 40; i++) { const a = R.range(0, 6.283), q = R.range(0, 1.1); M.ink(R.chance(0.5) ? 0xb8b1a2 : 0x8f887a, SURF.plaster, 0.1).at(x + Math.cos(a) * q, TOP + 0.03 + (1.1 - q) * 0.25, z + Math.sin(a) * q, a).box(0, 0, 0, 0.06, 0.03, 0.05, 0, 0.9); } M.at(0, 0, 0, 0); }
    { const a = 2.2, [x, z] = W(Math.cos(a) * (P.wall.r - 0.7), Math.sin(a) * (P.wall.r - 0.7)); for (let k = 0; k < 3; k++) { const [ox, oz] = [Math.cos(a) * k * 0.12, Math.sin(a) * k * 0.12]; M.ink(R.pick(TIMBER), SURF.wood, 0.1).at(x + ox, TOP, z + oz, -a + Math.PI / 2).box(0, 0.75, 0, 0.9, 0.75, 0.04, 0.12, 0.85); } M.at(0, 0, 0, 0); Z.box(x, z, 0.95, 0.25, -a + Math.PI / 2, TOP, TOP + 1.5); }
  }

  /* ---- the chest, at the round house's back by the bed, facing the door */
  {
    const [cx, cz] = W(...P.chest), [tx, tz] = W(P.house.at[0] - P.house.r, P.house.at[1]);
    out.chest = { id: P.id, x: cx, z: cz, y: P.isle.top, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };   /* `y`: the earth floor, under the thatch that is stood on from the air */
  }

  const mesh = M.mesh('crannog'); mesh.castShadow = true; scene.add(mesh);
  return { mesh, ...out };
}
