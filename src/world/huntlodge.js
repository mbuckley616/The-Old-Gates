/* global THREE */
// The old hunting lodge (Session 3820; backlog 1.14, "a land worth leaving the road for"): in the west wood south of the
// siege engine, on the level stretch at (−410, −190) where nothing to find or fight stood within 125 m. Somebody kept a
// lodge here for the hunt: a stone undercroft for the carcasses and the hounds, and over it a hall of oak frame and daub
// under a roof of shingles, with a stone chimney at its west end. Years ago a great oak came down across it from the east.
// Its root plate stands up out of its own pit; its trunk lies over the yard, across the east gable, and into the hall,
// where its dead crown broke the roof and the floor of the east half down into the undercroft. Only the west chamber is
// still under its roof, and the chest is there.
// The way up is the tree itself: a stub of root to step on, the trunk walked up from its foot over the gable into the
// broken hall six metres over the floor, and from the trunk's end a leap down and across the hole in the floor onto
// what is left of the hall's boards. Walk off short and you are in the undercroft, out of its door and round again.
// Oak frame and daub over stone, a lived-in house of the gentry's where the places before it were farm, worship, war and
// rock; and the first whose way up is a fallen tree. Everything stands ON the land as it is: no height of the vale
// changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { rng } from '../core/util.js';

/* The lodge's own frame: `x` along its length (+x the east gable, where the oak came from; the yaw turns it a little
   north of east), `z` across it (+z its north side). `hx`, `hz` its outer half sizes; `t` the undercroft's stone, `tw`
   the hall's frame. Heights over `base` (the undercroft's floor, the highest land under it): `floor` the hall's boards,
   `plate` the hall's wallheads, `rise` the roof's ridge over them. `hole` where the hall's floor has gone, along x, and
   `roof` where its roof still stands (from the west gable to `roof`). `door` the undercroft's door, in its south wall at
   `x`. `oak` the fallen tree: its root plate's middle (x, z) and radius, the trunk's foot and its end (each [x, z, top of
   the trunk over the base], the foot's over its own ground) and its radius at each, and `gable` where the gable's stub
   holds it. `stub` the root to step up by. `from` where the jump-in stands; `chest` in the west chamber */
export const HUNTLODGE = {
  id: 'huntlodge', x: -410, z: -190, yaw: 0.25, reach: 2,
  hx: 8.0, hz: 4.5, t: 0.6, tw: 0.24,
  floor: 3.2, plate: 6.2, rise: 3.2,
  hole: [-1.0, 7.4], roof: -1.0,
  door: { x: 3.4, hw: 0.65, h: 2.2 },
  oak: { plate: [21.8, 2.4, 2.9], foot: [20.0, 2.0, 1.75], end: [2.6, 0.4, 6.05], r0: 0.8, r1: 0.5, gable: 4.65 },
  stub: [19.4, 3.15, 0.8],
  from: [27, -5],
  chest: [-6.4, 0.6],
};
const P0 = HUNTLODGE;
export function lodgeAt(lx, lz, P = P0) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* the undercroft's floor: the highest land under the lodge's plan, so that no corner of it is buried */
export function lodgeBase(P = P0) {
  let hi = -1e9;
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 6; j++) { const [x, z] = lodgeAt(-P.hx + 2 * P.hx * i / 16, -P.hz + 2 * P.hz * j / 6, P); hi = Math.max(hi, Land.heightAt(x, z)); }
  return hi + 0.05;
}
function lodgeLow(P = P0) {
  let lo = 1e9;
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 6; j++) { const [x, z] = lodgeAt(-P.hx + 2 * P.hx * i / 16, -P.hz + 2 * P.hz * j / 6, P); lo = Math.min(lo, Land.heightAt(x, z)); }
  return lo;
}
/* the trunk's top over the base at a point `f` (0 at its foot, 1 at its end) of its length */
export function trunkTop(f, P = P0, B = lodgeBase(P)) {
  const O = P.oak, [fx, fz] = lodgeAt(O.foot[0], O.foot[1], P), y0 = Land.heightAt(fx, fz) - B + O.foot[2];
  return y0 + (O.end[2] - y0) * f;
}

/* What the lodge does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in its clearing or along
   the fallen oak, bare earth in the root's pit, at the undercroft's door and in the yard, no grass up through the
   undercroft's floor, and a ride out north-west through the wood towards the west road, grown over */
export function lodgePaint(g, { stroke, disc }, P = P0) {
  for (const [lx, lz, r] of [[2, 0, 22], [16, 2, 16], [26, 2, 10]]) { const [x, z] = lodgeAt(lx, lz, P); disc(x, z, r, '#300000', 5); }
  for (const [lx, lz, r] of [[22.6, 2.4, 3.4], [3.4, -6.4, 2.4], [8, -9, 4]]) { const [x, z] = lodgeAt(lx, lz, P); disc(x, z, r, '#500000', 1.5); }
  for (const lx of [-5, 0, 5]) { const [x, z] = lodgeAt(lx, 0, P); disc(x, z, 4.6, '#ff0000', 0.3); }
  const way = [[3.4, -7], [-4, -16], [-20, -30], [-45, -52], [-80, -78]].map(([a, b]) => { const [x, z] = lodgeAt(a, b, P); return { x, z }; });
  stroke(way, 2.6, '#500000', 2); stroke(way.slice(0, 3), 1.2, '#700000', 1);
}

const STONE = [0x716b61, 0x6a645a, 0x787166, 0x655f56], DARK = [0x5a554c, 0x535048, 0x5f5a50];
const OAK = [0x4a3e31, 0x44392d, 0x4f4235], DAUB = [0x857a64, 0x7e735e, 0x8b7f68, 0x776d59];
const SHINGLE = [0x5a5148, 0x534a42, 0x605750, 0x4c463f], GREY = [0x7d776b, 0x756f64, 0x847d70], BARK = [0x5e564b, 0x564f45];
const EARTH = [0x4f4334, 0x584b3a, 0x463c2f], BOARD = [0x5d5040, 0x56493b, 0x635545];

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
/* a round limb from a to b (world points), its radius r0 at a and r1 at b: a trunk, a branch, a root. Drawn only */
function limb(M, a, b, r0, r1, seg = 7) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1, u = [ux / L, uy / L, uz / L];
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ring = (p, r) => Array.from({ length: seg }, (_, i) => { const t = i / seg * 6.283, cs = Math.cos(t) * r, sn = Math.sin(t) * r; return [p[0] + v[0] * cs + n[0] * sn, p[1] + v[1] * cs + n[1] * sn, p[2] + v[2] * cs + n[2] * sn]; });
  const A = ring(a, r0), Bq = ring(b, r1);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; face(M, A[i], A[j], Bq[j], Bq[i], mid, 0.85, 1); }
  for (let i = 1; i < seg - 1; i++) { face(M, A[0], A[i], A[i + 1], null, b, 0.9, 0.9); face(M, Bq[0], Bq[i], Bq[i + 1], null, a, 0.9, 0.9); }
}

export function buildHuntLodge(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('huntlodge'), M = new Mesher(3820), yaw = P.yaw, W = (lx, lz) => lodgeAt(lx, lz, P);
  const B = lodgeBase(P), low = lodgeLow(P) - 0.5 - B, out = {};
  const pt = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, B + y, z]; };
  const g = (lx, lz) => H(...W(lx, lz)) - B;
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, B, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); M.at(0, 0, 0, 0); };
  const span = (x0, x1, z0, z1, y0, y1, tw = 0, foot = 0.84) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; if (y0 > y1) [y0, y1] = [y1, y0]; box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, tw, foot); };
  const solid = (x0, x1, z0, z1, y0, y1) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y0, B + y1); };
  const floor = (x0, x1, z0, z1, y) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y); };
  const oak = () => M.ink(R.pick(OAK), SURF.wood, 0.08), stone = () => M.ink(R.pick(STONE), SURF.ruin, 0.12);
  const { hx, hz, t, tw, floor: F, plate: WP, rise } = P, xi = hx - t, zi = hz - t, [h0, h1] = P.hole;

  /* ---- the undercroft: rubble walls from the lowest land to the hall's floor, the south door with a dressed frame and a
     step down to the yard; solid, its floor laid at the base */
  {
    const D = P.door;
    for (const s of [-1, 1]) {
      const z0 = s > 0 ? hz - t : -hz, z1 = s > 0 ? hz : -hz + t;
      if (s < 0) { stone(); span(-hx, D.x - D.hw, z0, z1, low, F); stone(); span(D.x + D.hw, hx, z0, z1, low, F); stone(); span(D.x - D.hw, D.x + D.hw, z0, z1, D.h, F); solid(-hx, D.x - D.hw, z0, z1, low, F); solid(D.x + D.hw, hx, z0, z1, low, F); solid(D.x - D.hw, D.x + D.hw, z0, z1, D.h, F); }
      else { stone(); span(-hx, hx, z0, z1, low, F); solid(-hx, hx, z0, z1, low, F); }
    }
    for (const s of [-1, 1]) { const x0 = s > 0 ? hx - t : -hx, x1 = s > 0 ? hx : -hx + t; stone(); span(x0, x1, -zi, zi, low, F); solid(x0, x1, -zi, zi, low, F); }
    /* a course of darker stones picked out here and there, and the corners in bigger blocks */
    for (let k = 0; k < 46; k++) {
      const side = R.pick([0, 1, 2, 3]), y = R.range(Math.max(low, g(0, 0) - 0.2) + 0.3, F - 0.4), w = R.range(0.35, 0.7), hh = R.range(0.18, 0.3);
      M.ink(R.pick(DARK), SURF.ruin, 0.14);
      if (side < 2) { const lz = side ? hz + 0.02 : -hz - 0.02, lx = R.range(-hx + 0.5, hx - 0.5); if (side === 0 && Math.abs(lx - D.x) < D.hw + 0.4 && y < D.h + 0.4) continue; span(lx - w / 2, lx + w / 2, lz - 0.03, lz + 0.03, y, y + hh); }
      else { const lx = side === 3 ? hx + 0.02 : -hx - 0.02, lz = R.range(-hz + 0.5, hz - 0.5); span(lx - 0.03, lx + 0.03, lz - w / 2, lz + w / 2, y, y + hh); }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = low + 0.2; y < F - 0.3; y += 0.62) { M.ink(R.pick(STONE), SURF.stone, 0.08); const a = (Math.round((y - low) / 0.62) % 2) ? 0.55 : 0.3; span(sx * hx - (sx > 0 ? a : -a) - 0.0001, sx * hx + sx * 0.04, sz * hz - sz * (0.85 - a) - 0.0001, sz * hz + sz * 0.04, y, y + 0.55); }
    /* the door's frame, a lintel, and the step down to the yard */
    M.ink(0x837b6d, SURF.stone, 0.06); span(D.x - D.hw - 0.22, D.x - D.hw, -hz - 0.06, -hz + t + 0.02, 0, D.h); span(D.x + D.hw, D.x + D.hw + 0.22, -hz - 0.06, -hz + t + 0.02, 0, D.h); span(D.x - D.hw - 0.3, D.x + D.hw + 0.3, -hz - 0.08, -hz + t + 0.02, D.h, D.h + 0.34);
    { const ys = g(D.x, -hz - 0.8); if (ys < -0.15) { M.ink(R.pick(STONE), SURF.stone, 0.08); span(D.x - D.hw - 0.2, D.x + D.hw + 0.2, -hz - 1.1, -hz, ys - 0.3, ys / 2 - 0.02); solid(D.x - D.hw - 0.2, D.x + D.hw + 0.2, -hz - 1.1, -hz, ys - 0.5, ys / 2 - 0.02); floor(D.x - D.hw - 0.2, D.x + D.hw + 0.2, -hz - 1.1, -hz, ys / 2); } }
    /* one leaf of its door, fallen in */
    oak(); box(D.x + 0.3, 0.06, -hz + 1.5, D.hw * 0.95, 0.05, 1.05, 0.4);
    /* its floor: beaten earth, and flags here and there */
    M.ink(R.pick(EARTH), SURF.plain, 0.1); span(-xi, xi, -zi, zi, -0.06, 0.0); floor(-xi, xi, -zi, zi, 0.0);
    for (let i = 0; i < 26; i++) { const lx = R.range(-xi + 0.4, xi - 0.4), lz = R.range(-zi + 0.4, zi - 0.4); M.ink(R.pick(STONE), SURF.slab, 0.1); box(lx, 0.02, lz, R.range(0.25, 0.45), 0.03, R.range(0.2, 0.4), R.range(0, 3)); }
    /* the hooks the carcasses hung from, on a beam along the middle under the west half */
    oak(); span(-xi, h0, -0.16, 0.16, F - 0.55, F - 0.25);
    M.ink(0x3b3834, SURF.plain, 0.05); for (let lx = -xi + 0.8; lx < h0; lx += 0.9) span(lx - 0.02, lx + 0.02, -0.02, 0.02, F - 0.9, F - 0.55);
  }

  /* ---- the hall's floor over the west half: boards on joists, its broken edge ragged over the hole; stood on, and a
     ceiling to the undercroft */
  {
    for (let lx = -xi + 0.2; lx < h0 + 0.1; lx += 0.65) { oak(); span(lx - 0.11, lx + 0.11, -zi, zi, F - 0.4, F - 0.12); }   /* joists across the lodge */
    for (let lz = -zi + 0.13; lz < zi; lz += 0.26) { const end = h0 + R.range(-0.25, 0.55); M.ink(R.pick(BOARD), SURF.wood, 0.08); span(-xi, end, lz - 0.12, lz + 0.12, F - 0.12, F + R.range(-0.01, 0.01)); }
    floor(-xi, h0, -zi, zi, F);
    /* boards and joists hanging down into the hole from its edge, and a few left along the walls of the east half */
    for (let i = 0; i < 9; i++) { const lz = R.range(-zi + 0.2, zi - 0.2), a = pt(h0 + 0.1, F - 0.08, lz), b = pt(h0 + R.range(0.8, 1.6), F - R.range(1.2, 2.4), lz + R.range(-0.3, 0.3)); M.ink(R.pick(BOARD), SURF.wood, 0.1); limb(M, a, b, 0.07, 0.06, 4); }
    for (const s of [-1, 1]) for (let lx = h0 + 1.5; lx < xi - 0.5; lx += R.range(1.2, 2.1)) { oak(); span(lx - 0.11, lx + 0.11, s > 0 ? zi - R.range(0.6, 1.4) : -zi, s > 0 ? zi : -zi + R.range(0.6, 1.4), F - 0.4, F - 0.12); }
  }

  /* ---- the hall's walls: an oak frame (sill on the stone, posts, a rail, wallplate, braces) with daub between; two windows
     each side of the west chamber; the east half's side walls broken down by the crown to stubs; the east gable crushed
     to a stub that the trunk lies over */
  const frame = (x0, x1, along, side, top, wins = []) => {
    /* along x (a side wall, at lz = side * (hz - tw/2)) or along z (a gable, at lx = side * (hx - tw/2)) */
    const L = x1 - x0, at = (u, y0, y1, d, thick) => along === 'x' ? span(x0 + u, x0 + u + d, side * hz - (side > 0 ? thick : 0), side * hz + (side < 0 ? thick : 0), y0, y1) : span(side * hx - (side > 0 ? thick : 0), side * hx + (side < 0 ? thick : 0), x0 + u, x0 + u + d, y0, y1);
    const tops = typeof top === 'function' ? top : () => top;
    /* the daub panels, cut round the windows */
    const n = Math.max(1, Math.round(L / 1.5));
    for (let k = 0; k < n; k++) {
      const u0 = L * k / n, u1 = L * (k + 1) / n, yt = tops((u0 + u1) / 2), win = wins.find((w) => w >= u0 && w < u1);
      M.ink(R.pick(DAUB), SURF.plaster, 0.06);
      if (win === undefined) at(u0, F, yt, u1 - u0, tw * 0.8);
      else { const y0 = F + 1.0, y1 = Math.min(F + 2.1, yt - 0.3); at(u0, F, y0, u1 - u0, tw * 0.8); M.ink(R.pick(DAUB), SURF.plaster, 0.06); at(u0, y1, yt, u1 - u0, tw * 0.8); oak(); at(u0 + 0.1, y0 - 0.08, y0, u1 - u0 - 0.2, tw + 0.04); }
    }
    /* the oak: sill, posts at the panels' joints, a rail, the plate, a brace in every other panel */
    oak(); at(0, F - 0.05, F + 0.2, L, tw + 0.06);
    for (let k = 0; k <= n; k++) { const u = L * k / n, yt = tops(Math.min(L - 0.01, Math.max(0.01, u))); oak(); at(Math.max(0, Math.min(L - 0.2, u - 0.1)), F, yt, 0.2, tw + 0.06); }
    for (let k = 0; k < n; k++) { const u0 = L * k / n, u1 = L * (k + 1) / n, yt = tops((u0 + u1) / 2), win = wins.find((w) => w >= u0 && w < u1); if (yt > F + 1.6 && win === undefined) { oak(); at(u0 + 0.05, F + 1.2, F + 1.36, u1 - u0 - 0.1, tw + 0.05); } }
    for (let k = 0; k < n; k += 2) {
      const u0 = L * k / n + 0.1, u1 = L * (k + 1) / n - 0.1, yt = tops((u0 + u1) / 2), win = wins.find((w) => w >= u0 - 0.1 && w < u1 + 0.1);
      if (win !== undefined || yt < F + 1.8) continue;
      const off = side * (along === 'x' ? hz : hx) + (side > 0 ? 0.03 : -0.03);
      const P1 = along === 'x' ? pt(x0 + u0, F + 0.2, off) : pt(off, F + 0.2, x0 + u0), P2 = along === 'x' ? pt(x0 + u1, F + 1.2, off) : pt(off, F + 1.2, x0 + u1);
      oak(); limb(M, P1, P2, 0.08, 0.08, 4);
    }
  };
  {
    /* the side walls: whole along the west chamber, broken over the hole; and solid where they stand */
    const brokenTop = (u) => F + 0.6 + 1.1 * Math.abs(Math.sin(u * 1.7 + 0.4)) * (u < 1.5 ? (u / 1.5) : 1);
    for (const s of [-1, 1]) {
      frame(-hx, P.roof, 'x', s, WP, [-4.9 - (-hx), -2.4 - (-hx)].map((w) => w));
      frame(P.roof, hx, 'x', s, (u) => brokenTop(u) + (s > 0 ? 0.3 : 0));
      solid(-hx, P.roof, s > 0 ? hz - tw : -hz, s > 0 ? hz : -hz + tw, F - 0.1, WP);
      solid(P.roof, hx, s > 0 ? hz - tw : -hz, s > 0 ? hz : -hz + tw, F - 0.1, F + 1.0);
      /* the window openings are solid too: nobody leaves by one */
      oak(); span(-hx, P.roof, s > 0 ? hz - tw - 0.02 : -hz, s > 0 ? hz : -hz + tw + 0.02, WP - 0.04, WP + 0.16);   /* the wallplate */
    }
    /* the west gable: the frame to the plate, then the triangle of daub under the roof's end; the chimney outside it */
    frame(-zi, zi, 'z', -1, WP);
    for (let k = 0; k < 6; k++) { const y0 = WP + rise * k / 6, y1 = WP + rise * (k + 1) / 6, aw = (hz + 0.2) * (1 - (k + 0.5) / 6); M.ink(R.pick(DAUB), SURF.plaster, 0.06); span(-hx, -hx + tw * 0.8, -aw, aw, y0 - 0.01, y1); }
    solid(-hx, -hx + tw, -hz, hz, F - 0.1, WP + rise);
    { M.ink(R.pick(STONE), SURF.stone, 0.1); span(-hx - 1.1, -hx, -1.0, 1.0, low, WP + rise + 1.3); M.ink(R.pick(DARK), SURF.stone, 0.1); span(-hx - 1.2, -hx + 0.1, -1.1, 1.1, WP + rise + 1.3, WP + rise + 1.55); solid(-hx - 1.1, -hx, -1.0, 1.0, low, WP + rise + 1.5);
      M.ink(0x4a4338, SURF.stone, 0.1); span(-hx + tw, -hx + 0.7, -0.9, 0.9, F, F + 1.3); M.ink(0x1f1b17, SURF.plain, 0.02); span(-hx + 0.68, -hx + 0.72, -0.6, 0.6, F + 0.1, F + 1.0); solid(-hx + tw, -hx + 0.7, -0.9, 0.9, F - 0.1, F + 1.3); }   /* the hearth in the chamber, and its dark mouth */
    /* the east gable's stub, crushed under the trunk */
    frame(-zi, zi, 'z', 1, (u) => F + 0.5 + 0.9 * Math.abs(Math.sin(u * 2.1)));
    solid(hx - tw, hx, -hz, hz, F - 0.1, F + 0.9);
    /* a partition across the hall at the roof's broken end, its door open: the chamber's own wall, half of it gone */
    for (const [z0, z1, top] of [[-zi, -1.6, WP], [0.4, zi, F + 1.9]]) { M.ink(R.pick(DAUB), SURF.plaster, 0.06); span(P.roof - 0.12, P.roof + 0.04, z0, z1, F, top); oak(); span(P.roof - 0.14, P.roof + 0.06, z0, z0 + 0.18, F, top); span(P.roof - 0.14, P.roof + 0.06, z1 - 0.18, z1, F, top); }
    oak(); span(P.roof - 0.14, P.roof + 0.06, -1.6, 0.4, F + 2.1, F + 2.3);
    solid(P.roof - 0.12, P.roof + 0.04, -zi, -1.6, F - 0.1, WP); solid(P.roof - 0.12, P.roof + 0.04, 0.4, zi, F - 0.1, F + 1.9);
  }

  /* ---- the roof over the west chamber: rafters, battens, shingles in courses; its east end torn, the shingles there
     ragged and some of the rafters snapped and hanging into the broken hall. Rain is kept out under it */
  {
    const ov = 0.45, rx0 = -hx - 0.25, rx1 = P.roof + 0.2, half = hz + ov, yr = (az) => WP + rise * (1 - az / hz);   /* the top of the rafters at `az` from the ridge */
    for (const s of [-1, 1]) {
      /* the underside, boards */
      M.ink(0x3a322a, SURF.wood, 0.08); face(M, pt(rx0, yr(half), s * half), pt(rx1, yr(half), s * half), pt(rx1, yr(0), 0), pt(rx0, yr(0), 0), pt((rx0 + rx1) / 2, WP + rise + 3, 0));
      /* courses of shingles, each course a strip of its own, a little proud and ragged at the broken end */
      const n = 9;
      for (let k = 0; k < n; k++) {
        const a0 = half - half * k / n, a1 = half - half * (k + 1) / n - 0.04, e = rx1 + R.range(-0.6, 0.3) - (k % 3 === 1 ? 0.5 : 0);
        M.ink(R.pick(SHINGLE), SURF.wood, 0.14); face(M, pt(rx0, yr(a0) + 0.06, s * a0), pt(e, yr(a0) + 0.06, s * a0), pt(e, yr(a1) + 0.06, s * a1), pt(rx0, yr(a1) + 0.06, s * a1), pt(0, 0, 0));
        M.ink(R.pick(SHINGLE), SURF.wood, 0.1); face(M, pt(rx0, yr(a0) + 0.06, s * a0), pt(e, yr(a0) + 0.06, s * a0), pt(e, yr(a0) - 0.02, s * a0), pt(rx0, yr(a0) - 0.02, s * a0), pt((rx0 + e) / 2, yr(a0) + 1, s * (a0 - 1)));
      }
      /* rafters, the last two snapped and hanging */
      for (let lx = rx0 + 0.3; lx < rx1; lx += 0.6) { oak(); limb(M, pt(lx, yr(hz) - 0.05, s * hz), pt(lx, yr(0) - 0.05, 0), 0.07, 0.07, 4); }
      for (let k = 0; k < 3; k++) { const lx = rx1 + 0.4 + k * 0.6; oak(); limb(M, pt(lx, yr(hz) - 0.05, s * hz), pt(lx + R.range(0.2, 0.7), yr(hz * 0.45) - 0.05 - k * 0.6, s * hz * 0.45), 0.07, 0.06, 4); limb(M, pt(lx + R.range(0.2, 0.7), yr(hz * 0.45) - 0.05 - k * 0.6, s * hz * 0.45), pt(lx + 0.4, F + 1.2 + R.range(0, 0.8), s * hz * R.range(0.1, 0.3)), 0.06, 0.05, 4); }
    }
    M.ink(R.pick(SHINGLE), SURF.wood, 0.1); for (let lx = rx0; lx < rx1 - 0.3; lx += 0.6) box(lx + 0.3, yr(0) + 0.1, 0, 0.3, 0.07, 0.16);   /* the ridge */
    /* the gable's barge-boards */
    oak(); for (const s of [-1, 1]) limb(M, pt(rx0, yr(half) + 0.02, s * half), pt(rx0, yr(0) + 0.08, 0), 0.09, 0.09, 4);
    /* the roof is stood on by one who lands on it from the air */
    { const [x, z] = W((rx0 + rx1) / 2, 0); Z.floor(x, z, (rx1 - rx0) / 2, half, yaw, (lx, lz) => B + yr(Math.abs(lz)) + 0.08); }
    shelter({ id: 'huntlodge', zone: 'vale', kind: 'wood', x: W((-hx + P.roof) / 2, 0)[0], z: W((-hx + P.roof) / 2, 0)[1], yaw, hx: (P.roof + hx) / 2, hz: hz - tw, top: B + WP, rise, ridge: 'x', floor: B + F - 0.5 });
  }

  /* ---- the fallen oak: its root plate stood up out of its pit, the trunk over the yard and the east gable into the hall,
     its dead crown through the broken roof and down into the undercroft. The trunk is walked: a floor along its top,
     solid under itself where it lies low enough to be walked into */
  {
    const O = P.oak, [px, pz, pr] = O.plate, fy = trunkTop(0, P, B), ey = O.end[2];
    const foot = pt(O.foot[0], fy - O.r0, O.foot[1]), end = pt(O.end[0], ey - O.r1, O.end[1]);
    M.ink(R.pick(BARK), SURF.wood, 0.1); limb(M, foot, end, O.r0, O.r1, 10);
    /* the bark gone grey in strips along its top, and moss on its north side */
    for (let i = 0; i < 7; i++) { const f0 = R.range(0.05, 0.85), f1 = f0 + R.range(0.06, 0.14), q = (f) => [foot[0] + (end[0] - foot[0]) * f, foot[1] + (end[1] - foot[1]) * f, foot[2] + (end[2] - foot[2]) * f], r = (f) => (O.r0 + (O.r1 - O.r0) * f); M.ink(R.pick(GREY), SURF.wood, 0.1); const a = q(f0), b = q(f1); limb(M, [a[0], a[1] + 0.03, a[2]], [b[0], b[1] + 0.03, b[2]], r(f0) * 0.9, r(f1) * 0.9, 6); }
    { /* the floor along its top */
      const ux = end[0] - foot[0], uz = end[2] - foot[2], L = Math.hypot(ux, uz), my = (fy + ey) / 2, mx = (foot[0] + end[0]) / 2, mz = (foot[2] + end[2]) / 2;
      Z.floor(mx, mz, L / 2 + 0.2, 0.42, Math.atan2(-uz / L, ux / L), (lx) => B + my + lx * (ey - fy) / L);
      /* solid under itself where the trunk's underside is under two metres over the ground */
      for (let k = 0; k < 10; k++) {
        const f = (k + 0.5) / 10, x = foot[0] + ux * f, z = foot[2] + uz * f, top = trunkTop(f, P, B), r = O.r0 + (O.r1 - O.r0) * f;
        if (top - 2 * r - (H(x, z) - B) > 1.9) continue;
        Z.box(x, z, L / 20 + 0.05, r * 0.85, Math.atan2(-uz / L, ux / L), H(x, z) - 0.5, B + top - 0.15);
      }
    }
    /* the root plate: a ragged disc of earth and roots stood on edge, facing along the trunk, its pit before it */
    {
      const [cx, cz] = W(px, pz), cy = H(cx, cz) + pr * 0.72, dx = foot[0] - cx, dz = foot[2] - cz, dl = Math.hypot(dx, dz), ax = dx / dl, az = dz / dl, sx = -az, sz = ax;
      const ring = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, r = pr * (i % 2 ? R.range(0.62, 0.9) : R.range(0.9, 1.15)); return [Math.cos(a) * r, Math.sin(a) * r * 0.82]; });
      for (const off of [0.45, -0.45]) {
        const C = [cx + ax * off, cy, cz + az * off], ref = [cx - ax * off * 4, cy, cz - az * off * 4];
        for (let i = 0; i < ring.length; i++) { const [a0, b0] = ring[i], [a1, b1] = ring[(i + 1) % ring.length]; M.ink(R.pick(EARTH), SURF.plain, 0.18); face(M, C, [C[0] + sx * a0, Math.max(H(cx, cz) - 0.3, cy + b0), C[2] + sz * a0], [C[0] + sx * a1, Math.max(H(cx, cz) - 0.3, cy + b1), C[2] + sz * a1], null, ref, 0.9, 1); }
      }
      for (let i = 0; i < ring.length; i++) { const [a0, b0] = ring[i], [a1, b1] = ring[(i + 1) % ring.length], p = (a, b, o) => [cx + ax * o + sx * a, Math.max(H(cx, cz) - 0.3, cy + b), cz + az * o + sz * a]; M.ink(R.pick(EARTH), SURF.plain, 0.18); face(M, p(a0, b0, 0.45), p(a1, b1, 0.45), p(a1, b1, -0.45), p(a0, b0, -0.45), [cx, cy, cz], 0.8, 0.95); }
      Z.circle(cx, cz, pr * 0.7, H(cx, cz) - 0.5, cy + pr * 0.8);
      /* the roots: thick ones out of the plate's face towards the pit, thin ones from its rim */
      for (let i = 0; i < 18; i++) { const a = R.range(0, 6.283), r = R.range(0.3, pr * 0.9), b = [cx + sx * Math.cos(a) * r + ax * 0.5, cy + Math.sin(a) * r * 0.8, cz + sz * Math.cos(a) * r + az * 0.5], e = [b[0] + ax * R.range(0.4, 1.4) + sx * R.range(-0.6, 0.6), Math.max(H(cx, cz) + 0.05, b[1] + R.range(-0.8, 0.2)), b[2] + az * R.range(0.4, 1.4) + sz * R.range(-0.6, 0.6)]; M.ink(R.pick(BARK), SURF.wood, 0.1); limb(M, b, e, R.range(0.05, 0.14), 0.03, 5); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + R.range(-0.1, 0.1), r = pr * R.range(0.9, 1.1), b = [cx + sx * Math.cos(a) * r, Math.max(H(cx, cz) - 0.2, cy + Math.sin(a) * r * 0.8), cz + sz * Math.cos(a) * r], e = [b[0] + sx * Math.cos(a) * R.range(0.4, 1.0) - ax * R.range(0, 0.6), b[1] + Math.sin(a) * R.range(0.3, 0.8), b[2] + sz * Math.cos(a) * R.range(0.4, 1.0) - az * R.range(0, 0.6)]; M.ink(R.pick(BARK), SURF.wood, 0.1); limb(M, b, e, 0.05, 0.02, 4); }
      /* the pit it tore out, a shallow bowl of earth with water standing in it */
      { const [qx, qz] = [cx - ax * 1.6, cz - az * 1.6], y = H(qx, qz); M.ink(R.pick(EARTH), SURF.plain, 0.1).at(qx, y - 0.02, qz, 0).drum(0, 0, 0, pr * 0.9, pr * 0.6, 0.04, 12, true); M.ink(0x2e3530, SURF.slab, 0.04).drum(0, 0.03, 0, pr * 0.5, pr * 0.45, 0.02, 12, true); M.at(0, 0, 0, 0); }
    }
    /* the stub of a root at the trunk's foot, the first step up */
    { const [sx0, sz0, sh] = P.stub, [x, z] = W(sx0, sz0), y = H(x, z); M.ink(R.pick(BARK), SURF.wood, 0.1).at(x, y - 0.1, z, 0.4).drum(0, 0, 0, 0.42, 0.32, sh + 0.1, 8, true); M.at(0, 0, 0, 0); Z.circle(x, z, 0.38, y - 0.5, y + sh); Z.floor(x, z, 0.3, 0.3, 0, y + sh + 0.02); out.stub = y + sh; }
    /* boughs broken off at the trunk, standing up off its sides: a hand to hold and something to look at, never across the walk */
    for (const [f, side, len, up] of [[0.18, 1, 2.6, 1.2], [0.32, -1, 3.2, 0.6], [0.47, 1, 2.0, 1.8], [0.6, -1, 2.4, 1.4]]) {
      const ux = end[0] - foot[0], uz = end[2] - foot[2], L = Math.hypot(ux, uz), nx = -uz / L * side, nz = ux / L * side, r = O.r0 + (O.r1 - O.r0) * f;
      const a = [foot[0] + ux * f + nx * r * 0.7, foot[1] + (end[1] - foot[1]) * f + r * 0.3, foot[2] + uz * f + nz * r * 0.7], b = [a[0] + nx * len, a[1] + up, a[2] + nz * len];
      M.ink(R.pick(GREY), SURF.wood, 0.1); limb(M, a, b, r * 0.28, 0.06, 6);
    }
    /* the dead crown: limbs from the trunk's end up through the torn roof and down into the undercroft, and the twigs
       off them. Drawn only: a body passes among them */
    const tip = [end[0], end[1] + O.r1, end[2]];
    for (const [dx, dy, dz, r] of [[-3.5, 3.2, 1.6, 0.32], [-4.2, -2.4, -0.8, 0.34], [-2.0, 2.5, -2.6, 0.26], [-1.5, -3.6, 2.4, 0.28], [-4.6, 0.6, 3.2, 0.24], [-3.0, 1.0, -3.4, 0.22], [-0.5, 3.8, 0.5, 0.24]]) {
      const lx = O.end[0] + dx, lz = O.end[1] + dz, yb = ey + dy, b = pt(lx, Math.max(0.3, yb), Math.max(-zi + 0.3, Math.min(zi - 0.3, lz)));
      M.ink(R.pick(GREY), SURF.wood, 0.1); limb(M, tip, b, r, r * 0.4, 6);
      for (let k = 0; k < 4; k++) { const c = [b[0] + R.range(-1.4, 1.4), b[1] + R.range(-0.6, 1.4), b[2] + R.range(-1.4, 1.4)]; M.ink(R.pick(GREY), SURF.wood, 0.1); limb(M, b, c, r * 0.35, 0.03, 4); }
    }
    /* what it brought down with it: shingles, a snapped rafter, daub in lumps on the undercroft's floor under the hole */
    for (let i = 0; i < 30; i++) { const lx = R.range(h0 + 0.4, xi - 0.3), lz = R.range(-zi + 0.3, zi - 0.3); M.ink(R.pick(i % 3 ? SHINGLE : DAUB), SURF.wood, 0.12); box(lx, 0.05, lz, R.range(0.12, 0.3), R.range(0.02, 0.06), R.range(0.1, 0.2), R.range(0, 3)); }
    for (let i = 0; i < 4; i++) { const a = pt(R.range(h0 + 0.5, xi - 1), 0.08, R.range(-zi + 0.4, zi - 0.4)), b = [a[0] + R.range(-2, 2), a[1] + R.range(0.3, 1.2), a[2] + R.range(-2, 2)]; oak(); limb(M, a, b, 0.07, 0.07, 4); }
  }

  /* ---- the yard: a mounting block, a trough, the hounds' kennel against the south wall, antlers over the door */
  {
    { const lx = 6.6, lz = -7.2, y = g(lx, lz); M.ink(R.pick(STONE), SURF.stone, 0.08); span(lx - 0.5, lx + 0.5, lz - 0.6, lz + 0.6, y - 0.3, y + 0.75); solid(lx - 0.5, lx + 0.5, lz - 0.6, lz + 0.6, y - 0.5, y + 0.75); floor(lx - 0.5, lx + 0.5, lz - 0.6, lz + 0.6, y + 0.77); }
    { const lx = 0.0, lz = -6.0, y = g(lx, lz); M.ink(R.pick(STONE), SURF.stone, 0.08); span(lx - 1.0, lx + 1.0, lz - 0.35, lz + 0.35, y - 0.2, y + 0.55); M.ink(0x2e3530, SURF.slab, 0.04); span(lx - 0.88, lx + 0.88, lz - 0.24, lz + 0.24, y + 0.4, y + 0.5); solid(lx - 1.0, lx + 1.0, lz - 0.35, lz + 0.35, y - 0.4, y + 0.55); }
    { const x0 = -6.6, x1 = -3.4, z0 = -hz - 1.6, z1 = -hz, y = Math.min(g(x0, z0), g(x1, z0)); oak(); for (let lx = x0; lx <= x1 + 0.01; lx += 0.4) { const top = y + 1.0 + (lx - x0) * 0.0; span(lx - 0.05, lx + 0.05, z0, z0 + 0.1, y - 0.2, top); } span(x0 - 0.05, x0 + 0.05, z0, z1, y - 0.2, y + 1.0); span(x1 - 0.05, x1 + 0.05, z0, z1, y - 0.2, y + 1.0); M.ink(R.pick(SHINGLE), SURF.wood, 0.1); face(M, pt(x0 - 0.2, y + 1.05, z0 - 0.2), pt(x1 + 0.2, y + 1.05, z0 - 0.2), pt(x1 + 0.2, y + 1.55, z1), pt(x0 - 0.2, y + 1.55, z1), pt((x0 + x1) / 2, y - 2, (z0 + z1) / 2)); solid(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1, y - 0.5, y + 1.55); }
    { const D = P.door, c = pt(D.x, D.h + 0.6, -hz - 0.1); M.ink(0x8a7d68, SURF.wood, 0.06); for (const s of [-1, 1]) { const b = [c[0], c[1], c[2]], tipA = pt(D.x + s * 0.55, D.h + 1.25, -hz - 0.22), tipB = pt(D.x + s * 0.8, D.h + 0.95, -hz - 0.25); limb(M, b, tipA, 0.04, 0.015, 4); limb(M, pt(D.x + s * 0.3, D.h + 0.95, -hz - 0.16), tipB, 0.025, 0.01, 4); limb(M, pt(D.x + s * 0.42, D.h + 1.08, -hz - 0.18), pt(D.x + s * 0.4, D.h + 1.45, -hz - 0.25), 0.02, 0.01, 4); } M.ink(0x5a4b3a, SURF.wood, 0.06); span(D.x - 0.14, D.x + 0.14, -hz - 0.1, -hz, D.h + 0.45, D.h + 0.75); }
  }

  /* ---- in the west chamber: a table on its side, a bench, a rack of spears' shafts by the hearth, the chest at the
     gable end facing the broken hall the way up comes in by */
  {
    oak(); span(-3.2, -1.8, -2.8, -2.7, F, F + 0.85, 0.15); span(-3.2, -1.8, -2.8, -1.9, F + 0.8, F + 0.86, 0.15);
    oak(); span(-5.0, -3.0, 2.9, 3.25, F + 0.4, F + 0.48); for (const lx of [-4.8, -3.2]) span(lx - 0.05, lx + 0.05, 2.95, 3.2, F, F + 0.42);
    for (let k = 0; k < 4; k++) { M.ink(0x6b5a44, SURF.wood, 0.06); limb(M, pt(-hx + tw + 0.12, F + 0.05, 2.0 + k * 0.35), pt(-hx + tw + 0.14, F + 2.0, 2.05 + k * 0.35), 0.025, 0.025, 4); }
    M.ink(0x3b3834, SURF.plain, 0.05); span(-hx + tw, -hx + tw + 0.06, 1.85, 3.3, F + 1.5, F + 1.56);
    solid(-5.0, -3.0, 2.9, 3.25, F - 0.1, F + 0.48);
    const [cx, cz] = W(...P.chest), [tx, tz] = W(h0 + 1, P.chest[1]);
    out.chest = { id: P.id, x: cx, z: cz, y: B + F, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };   /* `y`: the hall's floor, under the roof stood on from the air */
  }
  out.base = B;

  const mesh = M.mesh('huntlodge'); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, ...out };
}
