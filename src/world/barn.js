/* global THREE */
// The old tithe barn (Session 3772; backlog 1.14, "a land worth leaving the road for"): on the level ground of the west
// meadow, between the west road and the south-west wood, where nothing to find or fight stood within 115 m. The vale's
// fields were once worked from here, and the great barn their tenth was carried to still stands: its stone walls whole but
// for a stretch of the east one fallen, both gables standing, the roof gone from four of its five bays so that the oak
// trusses stand bare against the sky, and only the north bay still under its stone slates, with a hay loft laid over its
// tie-beams. A hay wain was left by the east porch and never fetched.
// The way up is the wain (a cask, its bed, the bales, the load), the porch's slated roof walked up to its ridge, the
// east wall's top, and then the roof's own timbers: a tie-beam walked from wall to wall across the open barn six metres
// up, the west wall's top north with a stretch of it fallen to jump, and the last tie-beam out to the loft, where the
// chest is. Stone and oak, a great working building and its skeleton, where the places before it were ruins of war and
// worship, rock, and a fort in the sea. Everything is built ON the land as it is: no height of the vale changes. Every
// size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { rng } from '../core/util.js';

/* The barn's own frame: `x` along its length (+x is north in the world, its yaw being a quarter turn), `z` across it (+z
   east, the porch's side). `hx`, `hz` its outer half sizes, `t` its walls' thickness, `h` the wallhead over `base` (the
   floor inside, the highest land there). `trusses` where the four trusses stand along x; each has its tie-beam `tie`
   thick laid on the wallheads. `breach`: the stretch of the east wall that has fallen (along x) and how high its stub
   stands; `gap` the stretch of the west wall's top that has fallen, and its height. `roof`: where the north bay's slates
   begin along x. `loft` its boards over the last bay's tie-beams, from x `x0` to the north gable, half its width `hw`.
   `porch` the east porch: from x `-half` to `half`, out to `out`, its eaves and ridge. `wain` its bed (x, z, half sizes,
   its height over its own ground) and what is on it, each [x, z, hx, hz, top over the wain's ground]; `cask` the step up. `rick` the stackyard's staddles east of the porch.
   `from` where the jump-in stands; `chest` on the loft */
export const BARN = {
  id: 'barn', x: -605, z: 255, yaw: Math.PI / 2, reach: 2,
  hx: 18.7, hz: 6.2, t: 0.7, h: 6.0,
  trusses: [-10.8, -3.6, 3.6, 10.8], tie: 0.34,
  breach: { x0: 4.4, x1: 10.0, top: 2.4 }, gap: { x0: 6.4, x1: 9.0, top: 3.2 },
  roof: 11.0,
  loft: { x0: 10.8, hw: 4.6 },
  porch: { half: 2.6, out: 11.0, wall: 0.55, eave: 3.2, ridge: 5.6, door: { hw: 1.9, h: 4.6 } },
  wain: { at: [-4.35, 8.8], hx: 0.95, hz: 1.9, bed: 1.3 },
  load: [[-4.35, 9.55, 0.8, 0.4, 2.0], [-4.35, 8.7, 0.8, 0.45, 2.7], [-4.35, 7.5, 0.8, 0.75, 3.45]],   /* over the wain's own ground: bales at its tail in two steps, then the load of hay; the bed bare behind them to step up onto */
  cask: [-4.35, 11.75, 0.8],
  ricks: [[-2, 26, 2.6], [10, 30, 2.3]],
  from: [-9, 22],
  chest: [15.4, 0],
};
const P0 = BARN;
export function barnAt(lx, lz, P = P0) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* the floor inside: the highest land under the barn's inner plan, so that no corner of the floor is buried */
export function barnBase(P = P0) {
  let hi = -1e9;
  for (let i = 0; i <= 18; i++) for (let j = 0; j <= 5; j++) { const [x, z] = barnAt(-P.hx + P.t + (2 * (P.hx - P.t)) * i / 18, -P.hz + P.t + (2 * (P.hz - P.t)) * j / 5, P); hi = Math.max(hi, Land.heightAt(x, z)); }
  return hi + 0.05;
}
/* the lowest land under the barn and its porch: every wall goes down to it */
function barnLow(P = P0) {
  let lo = 1e9;
  for (let i = 0; i <= 18; i++) for (let j = 0; j <= 8; j++) { const [x, z] = barnAt(-P.hx + 2 * P.hx * i / 18, -P.hz + (P.hz + P.porch.out) * j / 8, P); lo = Math.min(lo, Land.heightAt(x, z)); }
  return lo;
}
/* the top of the roof's covering over `base` at a distance `az` from the ridge (the slates, and the line the gables'
   coping follows); and the underside of the slates, which is what stands over the loft */
export const roofTop = (az, P = P0) => P.h + 0.86 + (P.hz - 0.35 - az);
export const roofUnder = (az, P = P0) => roofTop(az, P) - 0.12;
/* the tie-beams' top over `base`, the loft's floor and the height the jump-in on it stands at */
export const tieTop = (P = P0) => P.h + P.tie;
export const loftY = (P = P0) => P.h + P.tie + 0.06;

/* What the barn does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in or round it or in its
   stackyard, the ground bare at its doors and under the wain, and a cart track out east to the west road, grown over */
export function barnPaint(g, { stroke, disc }, P = P0) {
  { const [x, z] = barnAt(0, 6, P); disc(x, z, 30, '#300000', 6); }
  for (const [lx, lz, r] of [[0, 9, 3.2], [0, -7.5, 2.6], [-4.3, 9, 2.2], [-2, 26, 2.6], [10, 30, 2.2]]) { const [x, z] = barnAt(lx, lz, P); disc(x, z, r, '#500000', 1.5); }
  for (let lx = -15; lx <= 15; lx += 5) { const [x, z] = barnAt(lx, 0, P); disc(x, z, 5.4, '#ff0000', 0.3); }   /* no grass up through the floor inside */
  const way = [[0, 12], [-4, 30], [-25, 62], [-60, 100], [-105, 135], [-140, 160]].map(([a, b]) => { const [x, z] = barnAt(a, b, P); return { x, z }; });
  stroke(way, 3, '#500000', 2); stroke(way.slice(0, 3), 1.4, '#700000', 1);
}

const STONE = [0x8a7f6c, 0x83786a, 0x928672, 0x7a7062, 0x8d826e];   /* a warm sandstone, weathered: the chapel's is greyer */
const DARK = [0x6c6457, 0x655d52, 0x72695b];                       /* the top courses and the rubble, darker for lichen and damp */
const DRESS = [0x9c917c, 0x958a76];                                 /* the dressed stone of the doorways, the coping, the corners */
const TIMBER = [0x5f5446, 0x584d40, 0x655848, 0x52483b], DARKWOOD = 0x3f362c, GREYWOOD = [0x77705f, 0x6f6858];
const SLATE = [0x5b5852, 0x55524c, 0x615d55, 0x4f4c47, 0x67625a], MOSS = [0x56603f, 0x5d6844, 0x4f5a37];
const HAY = [0x8f7d4c, 0x857246, 0x7a6a42, 0x968352], OLDHAY = [0x5f5641, 0x574f3c, 0x655b43], EARTH = [0x5e5040, 0x564a3c];

/* a face of four corners (or three), in world points, whose front is the side away from `ref` */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  M.at(0, 0, 0, 0);   /* (world points: whatever box was drawn last left its own place on the kit) */
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const m = d || c, mx = (a[0] + m[0]) / 2 - ref[0], my = (a[1] + m[1]) / 2 - ref[1], mz = (a[2] + m[2]) / 2 - ref[2];
  const front = nx * mx + ny * my + nz * mz > 0;
  if (d) { if (front) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(d, c, b, a, hi, hi, lo, lo); }
  else if (front) M.tri(a, b, c, lo, lo, hi); else M.tri(c, b, a, hi, lo, lo);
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

export function buildBarn(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('barn'), M = new Mesher(3767), yaw = P.yaw, W = (lx, lz) => barnAt(lx, lz, P);
  const B = barnBase(P), LOW = barnLow(P) - 0.5, out = {};
  const pt = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, B + y, z]; };   /* a point of the frame, `y` over the floor */
  const g = (lx, lz) => H(...W(lx, lz)) - B;                                       /* the land there, over the floor */
  /* a box of the frame: its middle (lx, y over the floor, lz), half sizes, a twist of its own */
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, B, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); };
  const span = (x0, x1, z0, z1, y0, y1, tw = 0, foot = 0.82) => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, tw, foot);
  const solid = (x0, x1, z0, z1, y0, y1) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y0, B + y1); };
  const floor = (x0, x1, z0, z1, y) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, typeof y === 'function' ? (lx, lz) => B + y(lx, lz) : B + y); };
  const wood = (grey = false) => M.ink(grey ? R.pick(GREYWOOD) : R.pick(TIMBER), SURF.wood, 0.08);
  const { hx, hz, t, h } = P, xi = hx - t, zi = hz - t, low = LOW - B;

  /* ---- a run of walling: its body, a course or two of stones picked out a little proud, and a ragged last course over
     `top` unless `flat` (a wallhead that is walked) */
  const walling = (x0, x1, z0, z1, y0, top, { flat = false, rag = 0.35, walk = false } = {}) => {
    const long = x1 - x0 > z1 - z0, L = long ? x1 - x0 : z1 - z0, body = top - (flat ? 0.1 : 0.16);
    M.ink(R.pick(STONE), SURF.ruin, 0.12); span(x0, x1, z0, z1, y0, body);
    const courses = Math.floor((body - 0.4) / 0.85);
    for (let k = 0; k < courses; k++) {
      const y = 0.4 + k * 0.85 + R.range(0, 0.3);
      if (R.chance(0.5) || y < y0 + 0.1 || y + 0.4 > body) continue;
      const n = Math.max(1, Math.round(L / R.range(0.8, 1.2)));
      for (let s = 0; s < n; s++) {
        if (R.chance(0.4)) continue;
        const a = (s + R.range(0.05, 0.2)) / n, b = (s + R.range(0.8, 0.95)) / n, d = R.range(0.02, 0.05);
        M.ink(R.pick(STONE), SURF.ruin, 0.14);
        if (long) span(x0 + L * a, x0 + L * b, z0 - d, z1 + d, y, y + R.range(0.26, 0.38)); else span(x0 - d, x1 + d, z0 + L * a, z0 + L * b, y, y + R.range(0.26, 0.38));
      }
    }
    const n = Math.max(1, Math.round(L / 0.8));
    for (let s = 0; s < n; s++) {
      if (!flat && R.chance(0.1)) continue;
      const a = s / n, b = (s + 1) / n, hh = flat ? R.range(0.08, 0.12) : R.range(0.08, rag), e = R.range(0.92, 1.02);
      M.ink(R.pick(DARK), SURF.ruin, 0.14);
      if (long) span(x0 + L * a, x0 + L * b, z0 + (z1 - z0) * (1 - e) / 2, z1 - (z1 - z0) * (1 - e) / 2, body - 0.02, body + hh);
      else span(x0 + (x1 - x0) * (1 - e) / 2, x1 - (x1 - x0) * (1 - e) / 2, z0 + L * a, z0 + L * b, body - 0.02, body + hh);
    }
    solid(x0, x1, z0, z1, y0 - 0.5, top + (flat ? 0.02 : 0.15));
    if (walk) floor(x0, x1, z0, z1, top + 0.02);
  };
  /* a slit for the air through a long wall, dark on both faces, its dressed jambs */
  const slit = (lx, s, y) => {
    const zo = s * hz, zn = s * zi;
    M.ink(0x15120f, SURF.plain, 0); span(lx - 0.09, lx + 0.09, Math.min(zo, zn) - 0.012, Math.max(zo, zn) + 0.012, y, y + 1.3);
    M.ink(R.pick(DRESS), SURF.stone, 0.08); for (const d of [-0.2, 0.2]) span(lx + d - 0.08, lx + d + 0.08, Math.min(zo, zn) - 0.03, Math.max(zo, zn) + 0.03, y - 0.1, y + 1.4);
  };
  /* moss on a ledge */
  const mossOn = (x0, x1, z0, z1, y, n) => { for (let i = 0; i < n; i++) { M.ink(R.pick(MOSS), SURF.plain, 0.15); box(R.range(x0, x1), y + 0.02, R.range(z0, z1), R.range(0.15, 0.4), 0.04, R.range(0.1, 0.25), R.range(0, 3)); } };

  /* ---- the floor: earth, beaten hard, and the threshing floor of flags between the two doors; a step down at each */
  {
    M.ink(R.pick(EARTH), SURF.plaster, 0.12); span(-xi, xi, -zi, zi, low, 0, 0, 0.9);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) {
      const lx = -2.3 + i * 0.66 + R.range(-0.04, 0.04), lz = -zi + 0.4 + j * 1.2 + R.range(-0.05, 0.05);
      M.ink(R.pick(DRESS), SURF.slab, 0.1); span(lx - 0.31, lx + 0.31, lz - 0.57, lz + 0.57, -0.06, 0.03 + R.range(-0.015, 0.015));
    }
    floor(-xi, xi, -zi, zi, 0.02);
  }

  /* ---- the long walls. West (−z): whole but for the stretch of its top fallen at `gap`, its top a walk from the south
     gable to the north bay, where the eaves come down over it. East (+z): the great doorway into the porch, then the
     breach where a length of it has gone down into a heap, then whole under the north bay */
  {
    const G = P.gap, z0 = -hz, z1 = -zi;
    walling(-xi, G.x0, z0, z1, low, h, { flat: true, walk: true });
    walling(G.x0, G.x1, z0, z1, low, G.top, { rag: 0.45 });
    walling(G.x1, xi, z0, z1, low, h, { flat: true, walk: true });
    for (const lx of [-15, -7.2, 0, 5.0, 14.4]) slit(lx, -1, 2.0);
    mossOn(-xi, xi, z0 + 0.1, z1 - 0.1, h, 14);
    /* the fallen stretch's stones, on the ground either side */
    for (let i = 0; i < 18; i++) { const lx = R.range(G.x0 - 0.6, G.x1 + 0.6), lz = R.chance(0.65) ? R.range(-hz - 3.0, -hz - 0.3) : R.range(-zi + 0.3, -zi + 1.8), s = R.range(0.15, 0.32); M.ink(R.pick(DARK), SURF.ruin, 0.14); box(lx, g(lx, lz) + s * 0.5, lz, s * R.range(1.2, 1.8), s * 0.7, s, R.range(0, 3)); }
  }
  {
    const D = P.porch.door, K = P.breach, z0 = zi, z1 = hz;
    walling(-xi, -D.hw, z0, z1, low, h, { flat: true, walk: true });
    walling(D.hw, K.x0, z0, z1, low, h, { flat: true, walk: true });
    /* over the doorway: a timber lintel and the walling on it, its top walked as the rest */
    wood(); span(-D.hw - 0.3, D.hw + 0.3, z0 - 0.04, z1 + 0.04, D.h, D.h + 0.35);
    walling(-D.hw, D.hw, z0, z1, D.h + 0.35, h, { flat: true, walk: true });
    M.ink(R.pick(DRESS), SURF.stone, 0.08); for (const s of [-1, 1]) span(s * D.hw - 0.18, s * D.hw + 0.18, z0 - 0.04, z1 + 0.04, low, D.h);
    /* the breach: a stub going down to the heap and up again, ragged */
    const n = 7;
    for (let k = 0; k < n; k++) { const a = K.x0 + (K.x1 - K.x0) * k / n, b = K.x0 + (K.x1 - K.x0) * (k + 1) / n, m = Math.abs(k - (n - 1) / 2) / ((n - 1) / 2), y1 = K.top - 1.2 + m * 1.6 + R.range(-0.2, 0.2); walling(a, b, z0, z1, low, y1, { rag: 0.4 }); }
    walling(K.x1, xi, z0, z1, low, h, { flat: true, walk: true });
    for (const lx of [-15, -7.2, 14.4]) slit(lx, 1, 2.0);
    mossOn(-xi, K.x0, z0 + 0.1, z1 - 0.1, h, 10);
    /* the heap of what fell, out on the meadow and in on the floor, and a few stones further */
    for (let i = 0; i < 60; i++) {
      const lx = R.range(K.x0 - 0.5, K.x1 + 0.5), side = R.chance(0.6), lz = side ? R.range(hz, hz + 3.6) : R.range(zi - 2.4, zi), m = 1 - Math.abs(lx - (K.x0 + K.x1) / 2) / ((K.x1 - K.x0) / 2 + 0.5), q = side ? 1 - (lz - hz) / 3.6 : 1 - (zi - lz) / 2.4;
      const s = R.range(0.18, 0.38), base = side ? g(lx, lz) : 0;
      M.ink(R.chance(0.3) ? R.pick(DARK) : R.pick(STONE), SURF.ruin, 0.14); box(lx, base + Math.max(0, m * q) * 1.1 + s * 0.4, lz, s * R.range(1.2, 1.8), s * 0.65, s, R.range(0, 3));
    }
  }
  /* buttresses on the long walls' outer faces at each truss, and at the corners */
  for (const lx of [...P.trusses, -hx + 0.55, hx - 0.55]) for (const s of [-1, 1]) {
    if (s > 0 && lx > P.breach.x0 - 0.6 && lx < P.breach.x1 + 0.6) continue;
    const z0 = s > 0 ? hz : -hz - 0.9, z1 = s > 0 ? hz + 0.9 : -hz;
    M.ink(R.pick(STONE), SURF.ruin, 0.12); span(lx - 0.5, lx + 0.5, z0, z1, low, 2.6);
    M.ink(R.pick(STONE), SURF.ruin, 0.12); span(lx - 0.42, lx + 0.42, s > 0 ? hz : -hz - 0.55, s > 0 ? hz + 0.55 : -hz, 2.6, 4.4);
    M.ink(R.pick(DRESS), SURF.stone, 0.08); span(lx - 0.46, lx + 0.46, s > 0 ? hz : -hz - 0.6, s > 0 ? hz + 0.6 : -hz, 4.4, 4.55);
    solid(lx - 0.5, lx + 0.5, z0, z1, low - 0.5, 2.6); solid(lx - 0.42, lx + 0.42, s > 0 ? hz : -hz - 0.55, s > 0 ? hz + 0.55 : -hz, 2.6, 4.55);
  }

  /* ---- the gables, to the roof's line and a coping over it; a door in the south one, an owl's hole high in the north */
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? xi : -hx, x1 = s > 0 ? hx : -xi, peak = roofTop(0) + 0.3;
    walling(x0, x1, -hz, hz, low, h, { flat: true });
    /* the triangle, in steps of walling, each a little narrower, and a coping along both slopes */
    const steps = 9;
    for (let k = 0; k < steps; k++) {
      const y0 = h + (peak - h) * k / steps, y1 = h + (peak - h) * (k + 1) / steps, az = (hz - 0.35) - (y1 - P.h - 0.86 - 0.3) + 0.25;
      M.ink(R.pick(STONE), SURF.ruin, 0.12); span(x0, x1, -Math.max(0.3, az), Math.max(0.3, az), y0 - 0.02, y1);
      solid(x0, x1, -Math.max(0.3, az), Math.max(0.3, az), y0, y1);
    }
    for (const side of [-1, 1]) {
      const a = pt((x0 + x1) / 2, roofTop(hz + 0.1) + 0.3, side * (hz + 0.1)), b = pt((x0 + x1) / 2, peak + 0.05, 0);
      M.ink(R.pick(DRESS), SURF.stone, 0.08); beam(M, a, b, x1 - x0 + 0.16, 0.22);
    }
    M.ink(R.pick(DRESS), SURF.stone, 0.08); box((x0 + x1) / 2, peak + 0.35, 0, (x1 - x0) / 2 + 0.06, 0.3, 0.3);   /* the apex stone */
    if (s > 0) {   /* the owl's hole, high in the north gable */
      M.ink(0x15120f, SURF.plain, 0); box((x0 + x1) / 2, h + 3.2, 0, (x1 - x0) / 2 + 0.012, 0.3, 0.26);
      M.ink(R.pick(DRESS), SURF.stone, 0.08); box((x0 + x1) / 2, h + 3.58, 0, (x1 - x0) / 2 + 0.03, 0.08, 0.42);
    } else {       /* a small door at the south end, long since boarded */
      M.ink(DARKWOOD, SURF.wood, 0.08); span(x0 - 0.02, x1 + 0.02, -0.7, 0.7, 0, 2.2);
      M.ink(R.pick(DRESS), SURF.stone, 0.08); span(x0 - 0.04, x1 + 0.04, -0.95, 0.95, 2.2, 2.45);
    }
    for (const lz of [-hz + 0.35, hz - 0.35]) { M.ink(R.pick(DRESS), SURF.stone, 0.08); for (let k = 0; k < 6; k++) span(s > 0 ? hx - 0.04 : -hx - 0.04, s > 0 ? hx + 0.04 : -hx + 0.04, lz - 0.38, lz + 0.38, k * 1.0 + 0.1, k * 1.0 + 0.55); }   /* quoins */
  }

  /* ---- the trusses: a tie-beam on the wallheads (walked: wider underfoot than it looks by a hand, so that a body that
     is on it stays on it), two principal rafters to the ridge, a collar, two braces down to stone corbels in the wall */
  const rafterY = (az) => h + P.tie + 0.15 + (hz - 0.35 - az);   /* a principal rafter's middle line */
  for (const lx of P.trusses) {
    wood(); beam(M, pt(lx, h + P.tie / 2, -hz + 0.12), pt(lx, h + P.tie / 2, hz - 0.12), 0.34, P.tie);
    floor(lx - 0.3, lx + 0.3, -hz + 0.1, hz - 0.1, tieTop() + 0.01);
    for (const s of [-1, 1]) {
      wood(); beam(M, pt(lx, rafterY(hz - 0.35), s * (hz - 0.35)), pt(lx, rafterY(0) - 0.05, 0), 0.3, 0.3);
      wood(); beam(M, pt(lx, h - 1.7, s * (zi - 0.15)), pt(lx, h - 0.02, s * (zi - 1.9)), 0.2, 0.2);
      M.ink(R.pick(DRESS), SURF.stone, 0.08); box(lx, h - 1.85, s * (zi - 0.2), 0.22, 0.14, 0.26);
    }
    wood(); beam(M, pt(lx, rafterY(2.5), -2.6), pt(lx, rafterY(2.5), 2.6), 0.24, 0.26);
    wood(); beam(M, pt(lx, rafterY(0) + 0.05, 0), pt(lx, rafterY(2.5) + 0.13, 0), 0.18, 0.18);   /* a short king strut over the collar */
  }

  /* ---- what is left of the roof's timbers over the bays that lost their slates: the ridge in the south bay, purlins
     here and there, a few common rafters, battens in the south bay; one purlin come down across the floor */
  {
    const purl = (x0, x1, s, tilt = 0) => { wood(true); beam(M, pt(x0, rafterY(3.0) + 0.26, s * 3.0), pt(x1, rafterY(3.0) + 0.26 - tilt, s * 3.0), 0.26, 0.3); };
    purl(-xi, -10.8, -1); purl(-xi, -10.8, 1); purl(-10.8, -3.6, -1); purl(-3.6, 3.6, -1); purl(3.6, 10.8, 1, 0); purl(-10.8, -7.0, 1, 0.9);
    wood(true); beam(M, pt(-xi, rafterY(0) + 0.2, 0), pt(-10.8, rafterY(0) + 0.2, 0), 0.24, 0.3);
    /* the south bay's common rafters, some gone, some broken off */
    for (let lx = -xi + 0.4; lx < -11.1; lx += 0.62) for (const s of [-1, 1]) {
      if (R.chance(0.3)) continue;
      const end = R.chance(0.25) ? R.range(1.4, 3.5) : 0.05, a = pt(lx, rafterY(hz - 0.2) + 0.3, s * (hz - 0.2)), b = pt(lx + R.range(-0.05, 0.05), rafterY(end) + 0.3, s * end);
      wood(true); beam(M, a, b, 0.12, 0.14);
    }
    for (const az of [5.0, 4.2]) { wood(true); beam(M, pt(-xi, rafterY(az) + 0.42, az), pt(-13.4, rafterY(az) + 0.42, az), 0.08, 0.04); }
    /* the purlin that came down: from the floor by the west wall, across the bay */
    { wood(true); beam(M, pt(0.8, 0.16, -zi + 0.8), pt(6.4, 0.5, -0.8), 0.26, 0.3); }
  }

  /* ---- the north bay, still roofed: the ridge, purlins, common rafters close under the slates, the slates in courses on
     both slopes (drawn from below too), a ridge of dressed stone; the loft of boards over its tie-beams */
  const rx0 = P.roof, rx1 = xi;
  {
    wood(); beam(M, pt(P.trusses[3] - 0.15, rafterY(0) + 0.2, 0), pt(rx1, rafterY(0) + 0.2, 0), 0.24, 0.3);
    for (const s of [-1, 1]) {
      wood(); beam(M, pt(P.trusses[3], rafterY(3.0) + 0.26, s * 3.0), pt(rx1, rafterY(3.0) + 0.26, s * 3.0), 0.26, 0.3);
      for (let lx = rx0 + 0.15; lx < rx1; lx += 0.6) { wood(); beam(M, pt(lx, rafterY(hz - 0.1) + 0.3, s * (hz - 0.1)), pt(lx, rafterY(0.1) + 0.3, s * 0.1), 0.12, 0.14); }
      /* the slates: an underside of boards, then the courses, each a strip a little proud of the one above it */
      const e = hz + 0.3, under = (az) => pt(0, roofUnder(az), 0)[1] - B;
      M.ink(0x3a332b, SURF.wood, 0.08); face(M, pt(rx0, under(e), s * e), pt(rx1, under(e), s * e), pt(rx1, under(0), 0), pt(rx0, under(0), 0), pt((rx0 + rx1) / 2, roofTop(0) + 3, 0));
      const n = 17;
      for (let k = 0; k < n; k++) {
        const a0 = e - (e) * k / n, a1 = e - (e) * (k + 1) / n - 0.06, lift = 0.03;
        for (let j = 0; j < 3; j++) {
          const x0 = rx0 + (rx1 - rx0) * j / 3, x1 = rx0 + (rx1 - rx0) * (j + 1) / 3;
          M.ink(R.pick(SLATE), SURF.slab, 0.12);
          face(M, pt(x0, roofTop(a0) + lift, s * a0), pt(x1, roofTop(a0) + lift, s * a0), pt(x1, roofTop(a1) + lift, s * a1), pt(x0, roofTop(a1) + lift, s * a1), pt((rx0 + rx1) / 2, roofUnder(0) - 2, 0));
        }
      }
      /* the eaves' edge, and the slates' thickness at it */
      M.ink(R.pick(SLATE), SURF.slab, 0.1); face(M, pt(rx0, roofTop(e) + 0.03, s * e), pt(rx1, roofTop(e) + 0.03, s * e), pt(rx1, roofUnder(e), s * e), pt(rx0, roofUnder(e), s * e), pt((rx0 + rx1) / 2, h, 0));
      /* its south edge, open to the bare bay: the slates' thickness, from below and from the end */
      M.ink(R.pick(SLATE), SURF.slab, 0.1); face(M, pt(rx0, roofTop(e) + 0.03, s * e), pt(rx0, roofTop(0) + 0.03, 0), pt(rx0, roofUnder(0), 0), pt(rx0, roofUnder(e), s * e), pt(rx0 + 3, roofUnder(2), 0));
      /* stood on from the air, and over the loft as a ceiling */
      floor(rx0, rx1, s > 0 ? 0 : -e, s > 0 ? e : 0, (lx, lz) => roofTop(Math.abs((s > 0 ? e / 2 : -e / 2) + lz)) + 0.03);
      /* the eaves over each wallhead: nobody walks along a wall's top in under them */
      solid(rx0 + 0.25, rx1, s > 0 ? zi : -hz, s > 0 ? hz : -zi, h + 0.05, h + 2.2);   /* (from a hand past where the slates begin, so that one on the wall's top can still step out onto the last tie-beam) */
    }
    M.ink(R.pick(DRESS), SURF.stone, 0.08); for (let lx = rx0; lx < rx1 - 0.05; lx += 0.55) box(lx + 0.27, roofTop(0) + 0.08, 0, 0.27, 0.11, 0.26);   /* ridge stones */
  }
  /* the loft: boards across the north bay's tie-beam and the gable's ledge; old hay on it; under the low eaves at its
     sides, solid, so that nobody stands with their head in the slates */
  {
    const L = P.loft, y = loftY();
    for (let lz = -L.hw + 0.14; lz < L.hw; lz += 0.28) { if (Math.abs(lz) > 1.6 && R.chance(0.06)) continue; wood(); span(L.x0 - 0.15 - R.range(0, 0.5), xi, lz - 0.13, lz + 0.13, y - 0.07, y - 0.005 + R.range(-0.01, 0.01)); }
    for (const lx of [L.x0 + 2.4, L.x0 + 4.8]) { wood(); span(lx - 0.16, lx + 0.16, -zi, zi, y - 0.4, y - 0.07); }   /* joists under them */
    floor(L.x0 - 0.3, xi, -L.hw, L.hw, y);
    for (const s of [-1, 1]) solid(L.x0 + 0.2, xi, s > 0 ? 4.25 : -zi, s > 0 ? zi : -4.25, y - 0.02, roofUnder(4.25) + 0.05);
    for (let i = 0; i < 10; i++) { const lx = R.range(L.x0 + 2.6, xi - 0.4), lz = R.range(-3.8, 3.8); if (Math.hypot(lx - P.chest[0], lz - P.chest[1]) < 1.6) continue; const [x, z] = W(lx, lz), r = R.range(0.4, 0.8); M.ink(R.pick(OLDHAY), SURF.thatch, 0.12).at(x, B + y - 0.03, z, R.range(0, 3)).drum(0, 0, 0, r, r * 0.5, R.range(0.12, 0.25), 8, false).drum(0, 0.1, 0, r * 0.55, 0.04, R.range(0.1, 0.2), 8, true); M.at(0, 0, 0, 0); }
    /* a hay fork left leaning on the gable */
    wood(true); beam(M, pt(xi - 0.15, y + 1.7, 2.2), pt(xi - 0.55, y, 2.5), 0.05, 0.05);
  }
  shelter({ id: 'barn', zone: 'vale', kind: 'slate', x: W((rx0 + rx1) / 2, 0)[0], z: W((rx0 + rx1) / 2, 0)[1], yaw, hx: (rx1 - rx0) / 2, hz: zi, top: B + h, rise: roofUnder(0) - h, ridge: 'x', floor: B - 1 });

  /* ---- the east porch: two side walls, a gable over its open end, a roof of slates walked up from its eaves to its ridge
     and along the ridge to the barn's wallhead; one of the great doors hung open against its wall, the other fallen */
  {
    const Q = P.porch, z0 = hz, z1 = Q.out, w = Q.wall, ph = Q.half, rise = Q.ridge - Q.eave, ov = 0.35, half = ph + ov;
    for (const s of [-1, 1]) walling(s > 0 ? ph - w : -ph, s > 0 ? ph : -ph + w, z0, z1, low, Q.eave, { flat: true });
    /* its gable over the open end, and a beam across the opening */
    wood(); span(-ph, ph, z1 - w, z1, Q.eave - 0.4, Q.eave);
    for (let k = 0; k < 5; k++) { const y0 = Q.eave + rise * k / 5, y1 = Q.eave + rise * (k + 1) / 5, aw = ph * (1 - (k + 0.5) / 5); M.ink(R.pick(STONE), SURF.ruin, 0.12); span(-aw, aw, z1 - w, z1, y0 - 0.02, y1); solid(-aw, aw, z1 - w, z1, y0, y1); }
    /* the roof: an underside of boards, slates in courses, ridge stones; walked */
    const yr = (ax) => Q.ridge + 0.12 - ax * rise / ph;
    for (const s of [-1, 1]) {
      M.ink(0x3a332b, SURF.wood, 0.08); face(M, pt(s * half, yr(half) - 0.12, z0), pt(s * half, yr(half) - 0.12, z1 + 0.3), pt(0, yr(0) - 0.12, z1 + 0.3), pt(0, yr(0) - 0.12, z0), pt(0, Q.ridge + 3, (z0 + z1) / 2));
      const n = 8;
      for (let k = 0; k < n; k++) {
        const a0 = half - half * k / n, a1 = half - half * (k + 1) / n - 0.05;
        M.ink(R.pick(SLATE), SURF.slab, 0.12); face(M, pt(s * a0, yr(a0) + 0.03, z0), pt(s * a0, yr(a0) + 0.03, z1 + 0.3), pt(s * a1, yr(a1) + 0.03, z1 + 0.3), pt(s * a1, yr(a1) + 0.03, z0), pt(0, 0, (z0 + z1) / 2));
      }
      M.ink(R.pick(SLATE), SURF.slab, 0.1); face(M, pt(s * half, yr(half) + 0.03, z1 + 0.3), pt(s * half, yr(half) - 0.12, z1 + 0.3), pt(0, yr(0) - 0.12, z1 + 0.3), pt(0, yr(0) + 0.03, z1 + 0.3), pt(0, Q.ridge, z0));
    }
    M.ink(R.pick(DRESS), SURF.stone, 0.08); for (let lz = z0 + 0.1; lz < z1 + 0.25; lz += 0.55) box(0, yr(0) + 0.08, lz + 0.27, 0.24, 0.1, 0.27);
    floor(-half, half, z0 - 0.05, z1 + 0.3, (lx) => yr(Math.abs(lx)) + 0.05);
    /* the doors: oak leaves in iron bands, one standing open against the porch's south wall, the other flat on the floor */
    { wood(); span(-ph + w + 0.02, -ph + w + 0.12, z0 + 0.1, z0 + 0.1 + Q.door.hw * 2 * 0.5, 0.05, Q.door.h - 0.15); M.ink(0x3b3834, SURF.plain, 0.05); for (const y of [0.8, 2.3, 3.8]) span(-ph + w + 0.0, -ph + w + 0.14, z0 + 0.1, z0 + 0.1 + Q.door.hw, y, y + 0.08); }
    { M.at(0, 0, 0, 0); wood(true); box(0.6, 0.07, z0 + 2.4, Q.door.hw * 0.5, 0.05, Q.door.h * 0.48, 0.35); }
  }

  /* ---- the wain: its bed on two axles, four wheels, the shafts down on the ground; bales at its tail and the load of
     old hay piled on it; a cask by its tail to step up from. Each stood on, and solid under itself */
  {
    const Wn = P.wain, [wx, wz] = Wn.at, gw = g(wx, wz), bed = gw + Wn.bed, top = bed + 0.02;   /* (stood on the meadow by the porch, a metre under the floor inside: every height of it over its own ground) */
    wood(); span(wx - Wn.hx, wx + Wn.hx, wz - Wn.hz, wz + Wn.hz, bed - 0.14, bed);
    for (const s of [-1, 1]) { wood(); span(s > 0 ? wx + Wn.hx - 0.08 : wx - Wn.hx, s > 0 ? wx + Wn.hx : wx - Wn.hx + 0.08, wz - Wn.hz, wz + Wn.hz, bed, bed + 0.45); }
    for (const dz of [-1.25, 1.25]) {
      M.ink(DARKWOOD, SURF.wood, 0.06); span(wx - Wn.hx - 0.2, wx + Wn.hx + 0.2, wz + dz - 0.07, wz + dz + 0.07, gw + 0.55, gw + 0.69);
      for (const s of [-1, 1]) { const r = dz < 0 ? 0.62 : 0.7, [x, z] = W(wx + s * (Wn.hx + 0.18), wz + dz); M.ink(DARKWOOD, SURF.wood, 0.06).at(x, B + gw + r - 0.05, z, yaw).log(0, 0, 0, r, 0.06, 12, 0); M.ink(0x3b3834, SURF.plain, 0.05).log(0, 0, 0, 0.13, 0.12, 8, 0);   /* (the axle along the barn's x, as the bed's cross-pieces) */ M.at(0, 0, 0, 0); }
    }
    for (const s of [-1, 1]) { wood(true); beam(M, pt(wx + s * 0.45, bed - 0.2, wz - Wn.hz + 0.2), pt(wx + s * 0.4, g(wx + s * 0.4, wz - Wn.hz - 2.6) + 0.06, wz - Wn.hz - 2.6), 0.1, 0.1); }
    solid(wx - Wn.hx, wx + Wn.hx, wz - Wn.hz, wz + Wn.hz, gw - 0.5, bed); floor(wx - Wn.hx, wx + Wn.hx, wz - Wn.hz, wz + Wn.hz, top);
    for (const [lx, lz, bx, bz, over] of P.load) {
      const by = gw + over;
      if (over < 3) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { M.ink(R.pick(HAY), SURF.thatch, 0.1); box(lx - bx / 2 + i * bx + R.range(-0.02, 0.02), bed + (by - bed) / 2, lz - bz / 2 + j * bz, bx / 2 - 0.02, (by - bed) / 2, bz / 2 - 0.02, R.range(-0.04, 0.04)); } }
      else {
        M.ink(R.pick(OLDHAY), SURF.thatch, 0.12); span(lx - bx, lx + bx, lz - bz, lz + bz, bed, by - 0.25);
        for (let i = 0; i < 9; i++) { M.ink(R.pick(OLDHAY), SURF.thatch, 0.12); box(lx + R.range(-bx * 0.7, bx * 0.7), by - 0.2, lz + R.range(-bz * 0.75, bz * 0.75), R.range(0.25, 0.45), 0.2, R.range(0.3, 0.55), R.range(0, 3)); }
      }
      solid(lx - bx, lx + bx, lz - bz, lz + bz, bed - 0.1, by); floor(lx - bx, lx + bx, lz - bz, lz + bz, by + 0.02);
    }
    { const [cx, cz, ch] = P.cask, [x, z] = W(cx, cz), y0 = H(x, z); M.ink(0x5c4a36, SURF.wood, 0.1).at(x, y0, z, 0).drum(0, 0, 0, 0.36, 0.4, ch / 2, 12, false).drum(0, ch / 2, 0, 0.4, 0.36, ch / 2, 12, true); M.ink(0x3b3834, SURF.plain, 0.05).drum(0, 0.12, 0, 0.375, 0.375, 0.05, 12, false).drum(0, ch - 0.17, 0, 0.375, 0.375, 0.05, 12, false); M.at(0, 0, 0, 0); Z.circle(x, z, 0.4, y0 - 0.5, y0 + ch); Z.floor(x, z, 0.32, 0.32, 0, y0 + ch + 0.02); out.cask = y0 + ch; }
  }

  /* ---- inside: old straw in heaps, a broken cart, slates fallen from the bays that lost them, a ladder lying */
  {
    for (let i = 0; i < 9; i++) { const lx = R.chance(0.5) ? R.range(-17, -8) : R.range(-1, 9), lz = R.range(-4.4, 4.4), [x, z] = W(lx, lz), r = R.range(0.7, 1.4); M.ink(R.pick(OLDHAY), SURF.thatch, 0.12).at(x, B - 0.05, z, R.range(0, 3)).drum(0, 0, 0, r, r * 0.6, R.range(0.15, 0.3), 9, false).drum(0, R.range(0.15, 0.3) - 0.02, 0, r * 0.6, 0.05, R.range(0.12, 0.3), 9, true); M.at(0, 0, 0, 0); }
    for (let i = 0; i < 40; i++) { const lx = R.range(-17.5, 10), lz = R.range(-5.2, 5.2); M.ink(R.pick(SLATE), SURF.slab, 0.12); box(lx, 0.05, lz, R.range(0.15, 0.28), 0.02, R.range(0.1, 0.2), R.range(0, 3)); }
    { const cx = -14.6, cz = 2.6; wood(true); span(cx - 1.0, cx + 1.0, cz - 0.7, cz + 0.7, 0.55, 0.65, 0.25); const [x, z] = W(cx + 0.3, cz + 0.9); M.ink(DARKWOOD, SURF.wood, 0.06).at(x, B + 0.62, z, yaw + 0.25 + Math.PI / 2).log(0, 0, 0, 0.6, 0.05, 12, 0); M.at(0, 0, 0, 0); wood(true); beam(M, pt(cx - 1.0, 0.6, cz - 0.2), pt(cx - 2.6, 0.06, cz - 0.4), 0.08, 0.08); solid(cx - 1.1, cx + 1.1, cz - 0.8, cz + 0.8, -0.5, 0.65); }
    { wood(true); const a = pt(-6.5, 0.06, -4.2), b = pt(-2.4, 0.06, -4.6); beam(M, a, b, 0.07, 0.06); const c = pt(-6.5, 0.06, -3.75), d = pt(-2.4, 0.06, -4.15); beam(M, c, d, 0.07, 0.06); for (let k = 1; k < 9; k++) { const f = k / 9; wood(true); beam(M, pt(-6.5 + 4.1 * f, 0.07, -4.2 - 0.4 * f), pt(-6.5 + 4.1 * f, 0.07, -3.75 - 0.4 * f), 0.04, 0.04); } }
  }

  /* ---- the stackyard east of the porch: staddles, the stone mushrooms ricks were built on, one rick still on its frame,
     gone grey and sunk; a field wall's stub running off south */
  {
    for (const [ex, ez, r] of P.ricks) {
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = i === 8 ? 0 : r * 0.78, lx = ex + Math.cos(a) * q, lz = ez + Math.sin(a) * q, [x, z] = W(lx, lz), y = H(x, z); M.ink(R.pick(STONE), SURF.stone, 0.1).at(x, y, z, a).drum(0, 0, 0, 0.16, 0.11, 0.55, 8, true).drum(0, 0.55, 0, 0.34, 0.3, 0.14, 10, true); M.at(0, 0, 0, 0); }
      if (r > 2.5) { const [x, z] = W(ex, ez), y = H(x, z) + 0.72; for (let k = -2; k <= 2; k++) { if (k === 1) continue; wood(true); beam(M, [x - r * 0.85, y, z + k * r * 0.36 + R.range(-0.1, 0.1)], [x + r * 0.85, y + R.range(-0.04, 0.04), z + k * r * 0.36], 0.12, 0.1); } wood(true); beam(M, [x + 0.3, y + 0.1, z - r * 0.8], [x - 0.6, y + 0.12, z + r * 0.85], 0.1, 0.1); M.ink(R.pick(OLDHAY), SURF.thatch, 0.12).at(x - 0.4, y + 0.08, z + 0.5, 0.4).drum(0, 0, 0, 1.1, 0.6, 0.35, 9, true); M.at(0, 0, 0, 0); }   /* the rick's frame of poles, rotten, a little of its bottom still on it */
    }
    for (let k = 0; k < 9; k++) { const lx = -12 - k * 2.2, lz = 18 + k * 0.4 + R.range(-0.2, 0.2), hh = R.range(0.4, 1.1); M.ink(R.pick(DARK), SURF.ruin, 0.14); box(lx, g(lx, lz) + hh / 2 - 0.1, lz, 1.05, hh / 2 + 0.1, 0.3, R.range(-0.08, 0.08)); }
  }

  /* ---- the chest, on the loft at the gable's end, facing the bay the way up comes in by */
  {
    const [cx, cz] = W(...P.chest), [tx, tz] = W(P.loft.x0, 0);
    out.chest = { id: P.id, x: cx, z: cz, y: B + loftY(), yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };   /* `y`: the loft, under the slates stood on from the air */
  }
  out.base = B;

  const mesh = M.mesh('barn'); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, ...out };
}
