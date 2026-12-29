/* global THREE */
/* The drowned spire (Session 3818; docs/story/the-sitters.md, row 2, and docs/regions/the-sea.md, the third of the seven places): the bell tower of the church of the drowned
   town (world/seatown.js), leaning, broken open, with half of a high bridge that goes out over deep water and stops. Its climb, its bridge and its look were made for
   Ironhaven's lake (Session 3809) and brought out here, where it is worth a voyage. Drawn after "The Drowned Spires" (OG-104).
   THE TOWER HAS A FRAME OF ITS OWN: `u` the way it leans (and the way the bridge goes, across the town's slide), `w` to the right of that as you look along it (out
   to sea, where ships lie), `v` up from the sea. `W(u, v, w)` is the place in the town's numbers, whose middle is the tower's foot; its floors slope by `LEAN`.
   THE WAY UP (`WAY`, for a check), no power needed (a jump, a pull): in at the porch's door or over the fallen wall under the bridge; round the inside; out at a window and up along the
   face; in; the ringers' floor, half way, where a rope is let down; out again and round the corner over the open sea; in; and up through the belfry's hatch.
   At the top is one level round of stone, `STONE`, open to the sky, for the old stone that gives skating. A fall is onto the floor below, or into the sea.
   What is under the water goes to a mesher of its own (`two`), as all the town does. */
import { SURF } from './kit.js';
import { rng, smooth } from '../core/util.js';

const LEAN = 0.105, IN = 4.3, OUT = 5.5, TOP = 26, CORNICE = 1.15, BED = -11.25;
const C = -0.8, D = -0.6, CL = Math.cos(LEAN), SL = Math.sin(LEAN);
export const YAW = Math.atan2(D, C);
export const W = (u, v, w) => { const a = u * CL + v * SL, y = v * CL - u * SL; return [a * C + w * D, y, -a * D + w * C]; };
/* the bridge: from the belfry's edge, how far out, how far down, and its middle and half width */
const BRIDGE = { u0: 5.2, u1: 30, v0: TOP, v1: 13.6, w: 1.5, half: 1.75 };
/* the level round at the top: its middle, its height, how far across it goes, and the step up to it */
const [RX, , RZ] = W(2.3, TOP, -1.2); export const STONE = { x: RX, z: RZ, y: 25.93, r: 2.5, step: 3.05 };
export const SPIRE = { r: 9, yaw: YAW, top: W(0, TOP, 0), end: W(BRIDGE.u1, BRIDGE.v1, BRIDGE.w), first: 3.4, bell: W(-1.5, 30.3, -1.4), ringers: W(0.1, 13, 3.6), out: [C, -D] /* the way the bridge points, and the way home */ };
const INK = { dry: 0x9a917f, dry2: 0x867e70, pale: 0xb0a693, wet: 0x56584f, weed: 0x36402b, deep: 0x4d5448, wood: 0x5a4833, iron: 0x2c2b2a, inside: 0x7a7466 };
/* two meshers as one: what lies in the water, or stands in it, is the other's */
const two = (up, low) => ({ k: null, ink(...a) { this.k = a; return this; }, at(y) { const m = y < 0.3 ? low : up; m.ink(...this.k); return m; } });
function hex(M, v, lo = 0.86, skip = 0) {
  const m = M.at(Math.min(v[0][1], v[1][1], v[4][1], v[5][1])); m.quad(v[1], v[0], v[3], v[2], lo, lo, 1, 1); m.quad(v[4], v[5], v[6], v[7], lo, lo, 1, 1); m.quad(v[0], v[4], v[7], v[3], lo, lo, 1, 1); m.quad(v[5], v[1], v[2], v[6], lo, lo, 1, 1);
  if (!(skip & 1)) m.quad(v[3], v[7], v[6], v[2]); if (!(skip & 2)) m.quad(v[0], v[1], v[5], v[4], lo, lo, lo, lo); return M;
}

/* a block in the tower's frame: from, to, on each of its own three axes */
function blk(M, u0, u1, v0, v1, w0, w1, o = {}) {
  const p = o.at || W; return hex(M, [p(u0, v0, w0), p(u1, v0, w0), p(u1, v1, w0), p(u0, v1, w0), p(u0, v0, w1), p(u1, v0, w1), p(u1, v1, w1), p(u0, v1, w1)], o.lo || 0.88, o.skip || 0);
}
/* something to stand on: `u0..u1` by `w0..w1`, its top at `v0` and, where it climbs, `v1` (along `u`, or along `w` with `by: 'w'`) */
function tread(zone, u0, u1, w0, w1, v0, v1 = v0, o = {}) {
  const uc = (u0 + u1) / 2, wc = (w0 + w1) / 2, vc = (v0 + v1) / 2, P = W(uc, vc, wc), su = o.by === 'w' ? 0 : (v1 - v0) / (u1 - u0), sw = o.by === 'w' ? (v1 - v0) / (w1 - w0) : 0;
  /* the plane through that line in the leaning frame, asked by how far one is along it on the level */
  const du = CL + su * SL, k = (su * CL - SL) / du; const y = (lx, lz) => P[1] + k * lx + sw * CL * lz;
  zone.floor(P[0], P[2], Math.abs(u1 - u0) / 2 * du, Math.abs(w1 - w0) / 2, YAW, y);
  if (!o.thin) { const th = o.th || 0.5, n = Math.max(1, Math.ceil(Math.abs(v1 - v0) / 0.5)); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, a0 = o.by === 'w' ? u0 : u0 + (u1 - u0) * t0, a1 = o.by === 'w' ? u1 : u0 + (u1 - u0) * t1, b0 = o.by === 'w' ? w0 + (w1 - w0) * t0 : w0, b1 = o.by === 'w' ? w0 + (w1 - w0) * t1 : w1, vl = Math.min(v0 + (v1 - v0) * t0, v0 + (v1 - v0) * t1); solid(zone, Math.min(a0, a1), Math.max(a0, a1), vl - th, vl - 0.3, Math.min(b0, b1), Math.max(b0, b1)); } }
}
function solid(zone, u0, u1, v0, v1, w0, w1) {
  /* a tall thing leans out of an upright box: it is stood up in lifts of two metres */
  const n = Math.max(1, Math.ceil((v1 - v0) / 2)); for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, b = v0 + (v1 - v0) * (i + 1) / n, P = W((u0 + u1) / 2, (a + b) / 2, (w0 + w1) / 2), h = (b - a) / 2; zone.box(P[0], P[2], (u1 - u0) / 2, (w1 - w0) / 2, YAW, P[1] - h, P[1] + h); }
}

/* the same, and its top holds whoever comes down on it: a sill, a buttress, a parapet */
function mass(zone, u0, u1, v0, v1, w0, w1) { solid(zone, u0, u1, v0, v1, w0, w1); tread(zone, u0, u1, w0, w1, v1, v1, { thin: true }); }

/* ---- the four walls. Each is a sheet of cells `CELLH` high, there or not: a window is where they are not, and so is what has fallen.
   A wall is asked by `s`, along it, and v. Its place is `side`: E is u = +, S is w = +, W is u = -, N is w = - */
const CH = 0.75, CW = 1.1;
const arch = (s, v, c, half, v0, spring, top) => v > v0 && v < top && Math.abs(s - c) < (v < spring ? half : half * Math.sqrt(Math.max(0, 1 - (v - spring) / (top - spring))));
/* the windows, the breaches: [side, middle, half width, sill, spring, head]; those of the way first */
const GAPS = [
  ['E', -2.7, 1.55, 1.8, 4.2, 6.2], ['W', 2.75, 0.95, 4.9, 6.9, 8.2], ['W', -2.75, 0.95, 8.6, 10.6, 11.9],
  ['S', -3.0, 0.95, 13.3, 15.4, 16.8], ['W', -2.75, 0.95, 17.5, 19.6, 20.9],
  ['S', 2.95, 0.8, 1.8, 3.9, 5.3], ['N', 0, 1.7, BED - 1, -6, -4.4],   /* the porch's door; and the way through to the church, drowned */
  ['S', 0.6, 0.8, 5.6, 8.0, 9.6], ['N', 0, 0.8, 4.8, 7, 8.6], ['E', 2.6, 0.8, 14.4, 16.6, 18.2], ['N', 1.2, 0.8, 13.6, 16, 17.6], ['S', 2.4, 0.8, 21.0, 23, 24.4], ['E', -1.6, 0.8, 21.6, 23.2, 24.6], ['W', 1.4, 0.8, 21.4, 23.3, 24.6],
];
const WALLTOP = TOP - 0.4;
const isThere = (side, s, v) => { if (v > WALLTOP) return false; for (const [d, c, h, v0, sp, top] of GAPS) if (d === side && arch(s, v + 0.3, c, h, v0, sp, top)) return false;   /* (the course a sill lies in is cut down to it) */
 
  if (side === 'N' && v > 19.4 + Math.abs(s + 2.2) * 0.9 && s < 1.9 && s > -4.2) return false;   /* the north wall's head has fallen in */
  return true; };
const put = (side, s0, s1, d0, d1) => (side === 'E' ? [d0, d1, s0, s1] : side === 'W' ? [-d1, -d0, s0, s1] : side === 'S' ? [s0, s1, d0, d1] : [s0, s1, -d1, -d0]);
function stoneAt(M, R, y, inner) {
  const high = 0.55, k = R();
  if (y < high - 3) M.ink(INK.deep, SURF.block, 0.12); else if (y < high - 0.2) M.ink(k < 0.35 ? 0x3a4433 : INK.weed, SURF.block, 0.16); else if (y < high + 0.9) M.ink(INK.wet, SURF.ruin, 0.12); else M.ink(inner ? INK.inside : k < 0.3 ? INK.dry2 : k < 0.42 ? INK.pale : INK.dry, SURF.ruin, 0.1);
}
function walls(M, zone, R, fine) {
  const step = fine ? CH : CH * 3, foot = BED;
  for (const side of 'ESWN') {
    const long = side === 'E' || side === 'W', half = long ? IN : OUT;   /* N and S run past the corners */
    let kept = [], from = foot;
    const close = (to) => { if (zone) for (const [a, b] of kept) mass(zone, ...((q) => [q[0], q[1], from, to, q[2], q[3]])(put(side, a, b, IN, OUT))); };
    for (let v = foot; v < WALLTOP; v += step) {
      const vm = v + step / 2, runs = []; let a = null; const n = Math.round(half * 2 / (CW / 2)), ds = half * 2 / n;
      for (let i = 0; i <= n; i++) { const s = -half + i * ds, on = i < n && isThere(side, s + ds / 2, vm); if (on && a === null) a = s; if (!on && a !== null) { runs.push([a, s]); a = null; } }
      for (const [a0, b0] of runs) { const j = fine ? R.range(-0.05, 0.06) : 0, q = put(side, a0, b0, IN, OUT + j); stoneAt(M, R, W(0, vm, 0)[1]); blk(M, q[0], q[1], v, Math.min(WALLTOP, v + step), q[2], q[3], { skip: runs.length === 1 && vm < WALLTOP - step && isThere(side, a0 + 0.1, vm + step) ? 3 : 0, lo: 0.9 }); }
      if (JSON.stringify(runs) !== JSON.stringify(kept)) { close(v); kept = runs; from = v; }
    }
    close(WALLTOP);
  }
}

/* ---- the buttresses at the corners, the string courses, the dressed heads of the windows */
function dress(M, zone, R, fine) {
  for (const su of [-1, 1]) for (const sw of [-1, 1]) for (const [v0, v1, d] of [[BED, 4, 1.1], [4, 7.4, 0.75]]) {   /* they stop under the first of the ledges a climber goes by */
    for (const [a, b] of [[OUT, OUT + d], [OUT - 1.7, OUT]]) { const u = su > 0 ? [a, b] : [-b, -a], w = a >= OUT ? [OUT - 1.7, OUT] : [OUT, OUT + d], ww = sw > 0 ? w : [-w[1], -w[0]]; if (su < 0 && a >= OUT && v1 > 4) continue;
      for (let v = v0; v < v1; v += fine ? 1.5 : 20) { stoneAt(M, R, W(0, v + 0.7, 0)[1]); blk(M, u[0], u[1], v, Math.min(v1, v + (fine ? 1.5 : 20)), ww[0], ww[1], { lo: 0.88 }); }
      if (zone) mass(zone, u[0], u[1], v0, v1, ww[0], ww[1]); }
  }
  /* two string courses round it, and cut stone at the corners */
  for (const v of [10.9, 19.9]) for (const side of 'ESWN') { const q = put(side, -OUT - 0.14, OUT + 0.14, OUT, OUT + 0.14); M.ink(INK.pale, SURF.block, 0.08); blk(M, q[0], q[1], v, v + 0.28, q[2], q[3], { lo: 0.8 }); }
  if (!fine) return;
  for (const su of [-1, 1]) for (const sw of [-1, 1]) for (let v = 7.6, i = 0; v < WALLTOP - 0.6; v += 0.62, i++) { const a = i % 2 ? 1.15 : 0.7, b = i % 2 ? 0.7 : 1.15, e = 0.07, f = (sg, k) => (sg > 0 ? [OUT - k, OUT + e] : [-OUT - e, -OUT + k]), u = f(su, a), w = f(sw, b); M.ink(R() < 0.4 ? INK.dry2 : INK.pale, SURF.block, 0.1); blk(M, u[0], u[1], v, v + 0.58, w[0], w[1], { lo: 0.9 }); }
  for (const [side, c, h, v0, sp, top] of GAPS) {   /* each arch's ring of cut stone, proud of the wall on both faces, and the sill */
    M.ink(INK.pale, SURF.block, 0.12);
    const f = (s, v, d) => { const q = side === 'E' ? [d, v, s] : side === 'W' ? [-d, v, s] : side === 'S' ? [s, v, d] : [s, v, -d]; return W(q[0], q[1], q[2]); };
    for (const sd of [-1, 1]) {
      const pts = [[h, v0], [h, sp]]; for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push([h * Math.sqrt(Math.max(0, 1 - t)), sp + (top - sp) * t]); }
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], e = 0.24, o = (q, k) => [c + sd * (q[0] + k), q[1] + (q[1] > sp ? k * 0.6 : 0)], A = o(a, -0.02), B = o(b, -0.02), A2 = o(a, e), B2 = o(b, e), V = (p, d) => f(p[0], p[1], d);
        for (const [d0, d1] of [[OUT - 0.05, OUT + 0.14], [IN - 0.1, IN + 0.05]]) { const c8 = [V(A, d0), V(A2, d0), V(B2, d0), V(B, d0), V(A, d1), V(A2, d1), V(B2, d1), V(B, d1)], flip = (sd < 0) !== (side === 'W' || side === 'N') !== (side === 'S' || side === 'N'); hex(M, flip ? [c8[4], c8[5], c8[6], c8[7], c8[0], c8[1], c8[2], c8[3]] : c8, 0.94); } }
    }
  }
}

/* ---- what is stood on ---- */
/* a ledge or a landing: stone, its edge broken a little, and solid */
function shelf(M, zone, R, u0, u1, w0, w1, v, o = {}) {
  tread(zone, u0, u1, w0, w1, v, v, { th: o.th || 0.55 });
  const lu = u1 - u0, lw = w1 - w0, along = lu > lw, L = along ? lu : lw, n = Math.max(1, Math.round(L / 1.15)); let a = 0;
  for (let i = 0; i < n; i++) { const b = i === n - 1 ? L : a + L / n * R.range(0.85, 1.15), g = 0.025, dr = R.range(0, 0.03), th = (o.th || 0.42) + R.range(-0.1, 0.16);
    M.ink(R() < 0.3 ? INK.pale : INK.dry, SURF.block, 0.14); if (along) blk(M, u0 + a + g, u0 + b - g, v - th, v - dr, w0, w1); else blk(M, u0, u1, v - th, v - dr, w0 + a + g, w0 + b - g); a = b; }
}
/* a corbel under a ledge on an outer face */
function corbels(M, R, side, s0, s1, v) { for (let s = s0 + 0.5; s < s1; s += 1.5) { const q = put(side, s - 0.2, s + 0.2, OUT, OUT + 0.7); M.ink(INK.dry2, SURF.block, 0.1); blk(M, q[0], q[1], v - 1.0, v - 0.4, q[2], q[3], { lo: 0.7 }); } }
function stair(M, zone, R, u0, u1, w0, w1, v0, v1, by) {
  tread(zone, u0, u1, w0, w1, v0, v1, { by, th: 0.7 });
  const n = Math.round(Math.abs(v1 - v0) / 0.21); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, v = v0 + (v1 - v0) * (i + 0.5) / n + 0.04, a = by === 'w' ? w0 + (w1 - w0) * t0 : u0 + (u1 - u0) * t0, b = by === 'w' ? w0 + (w1 - w0) * t1 : u0 + (u1 - u0) * t1;
    M.ink(R() < 0.3 ? INK.dry2 : INK.inside, SURF.block, 0.12); if (by === 'w') blk(M, u0, u1, v - 0.62, v, Math.min(a, b), Math.max(a, b)); else blk(M, Math.min(a, b), Math.max(a, b), v - 0.62, v, w0, w1); }
}

function climb(M, zone, R) {
  const L = 2.65;
  /* out of the water and in at the breach: the wall that fell, lying as it fell */
  tread(zone, 5.45, 16.5, -4.3, -1.15, 1.8, -4.06, { th: 1.4 }); for (let i = 0; i < 46; i++) { const t = i < 8 ? R.range(0, 0.3) : R(), u = 5.9 + t * 11, v = 1.8 - (u - 5.45) * 0.53, w = -2.7 + R.range(-1.9, 1.9), r = R.range(0.35, 0.95); stoneAt(M, R, W(u, v - 0.1, w)[1]); const a = R.range(-0.5, 0.5), P = W(u, v - r * 0.55, w); M.at(P[1] - r * 0.55).box(P[0], P[1], P[2], r, r * 0.55, r * R.range(0.6, 1), YAW + a, 0.8); }
  M.ink(0x3c4232, SURF.block, 0.2); { const n = 14; for (let i = 0; i < n; i++) { const u = 5.45 + 11.05 * i / n, v = 1.8 - (u - 5.45) * 0.53; stoneAt(M, R, W(u, v - 0.2, 0)[1]); blk(M, u, u + 11.05 / n, v - 2.2, v - 0.18, -4.3 - i * 0.05, -1.15 + i * 0.05); blk(M, u, u + 11.05 / n, BED, v - 2.2, -4.7 - i * 0.05, -0.75 + i * 0.05); }
    for (let i = 0; i < 34; i++) { const u = R.range(5.8, 18), w = -2.7 + (R() < 0.5 ? -1 : 1) * R.range(2.1, 3.6), v = R.range(BED + 1, 0.6 - (u - 5.45) * 0.53), r = R.range(0.5, 1.2), P = W(u, v, w); stoneAt(M, R, P[1]); M.at(P[1] - r * 0.6).box(P[0], P[1], P[2], r, r * 0.6, r * 0.8, YAW + R.range(-0.6, 0.6), 0.8); } }
  shelf(M, zone, R, L, OUT, -4.3, -1.15, 1.8); shelf(M, zone, R, L, IN, -1.15, IN, 1.8); shelf(M, zone, R, 2.15, 3.75, IN, OUT + 0.06, 1.8);
  /* what fell inwards: a slope of it out of the water within, for one who has dropped into the well of the tower */
  tread(zone, -3.4, 2.7, -4.3, -2.7, -3.6, 1.8, { th: 1 }); for (let i = 0; i < 12; i++) { const u = -3.4 + 6.1 * i / 12, v = -3.6 + 5.4 * (i + 0.5) / 12; stoneAt(M, R, W(u, v, 0)[1]); blk(M, u, u + 0.51, v - 1.3, v, -4.3, -2.7 + R.range(-0.2, 0.25)); }
  stoneAt(M, R, -5); blk(M, -3.5, -2.5, BED, -4.4, -4.25, -2.9); solid(zone, -3.5, -2.5, BED, -4.4, -4.25, -2.9);   /* (what holds its low end) */
  /* south, up; a gap; the corner */
  stair(M, zone, R, 2.65, -0.7, L, IN, 1.8, 3.9); shelf(M, zone, R, -4.3, -2.65, 0.9, IN, 4.4);
  /* out at the west window, and up along the face */
  const F0 = -OUT - CORNICE, F1 = -OUT; shelf(M, zone, R, F1 - 0.05, -4.25, 1.85, 3.65, 4.9);
  shelf(M, zone, R, F0, F1, 1.5, 4.4, 4.9); shelf(M, zone, R, F0, F1, -1.5, 0.1, 6.6); shelf(M, zone, R, F0, F1, -4.0, -1.5, 8.35); corbels(M, R, 'W', 1.5, 4.4, 4.9); corbels(M, R, 'W', -1.5, 0.1, 6.6); corbels(M, R, 'W', -4, -1.5, 8.35);
  shelf(M, zone, R, F1 - 0.05, -4.25, -3.65, -1.85, 8.6); shelf(M, zone, R, -4.3, -2.65, -4.3, -1.2, 8.5);
  /* north, up, a gap; the east side; a pull up to the ringers' floor */
  stair(M, zone, R, -2.65, 0.6, -4.3, -L, 8.5, 10.6); shelf(M, zone, R, L, IN, -4.3, 0.55, 11);
  shelf(M, zone, R, -4.3, 4.3, 0.6, 4.3, 13); for (const u of [-2.6, 0, 2.6]) { M.ink(INK.wood, SURF.wood, 0.1); blk(M, u - 0.14, u + 0.14, 12.2, 12.6, 0.6, 4.3); }
  /* out at the south window, round the corner over the open sea, and up the west face again, higher */
  const G0 = OUT, G1 = OUT + CORNICE; shelf(M, zone, R, -3.9, -2.1, 4.25, G0 + 0.05, 13.3); shelf(M, zone, R, -OUT - CORNICE, -1.4, G0, G1, 13.3); corbels(M, R, 'S', -OUT, -1.4, 13.3);
  shelf(M, zone, R, F0, F1, 1.9, G0, 13.3); corbels(M, R, 'W', 1.9, 5.4, 13.3); shelf(M, zone, R, F0, F1, -1.4, 0.4, 15.1); corbels(M, R, 'W', -1.4, 0.4, 15.1); shelf(M, zone, R, F0, F1, -4.0, -1.4, 17.1); corbels(M, R, 'W', -4, -1.4, 17.1);
  shelf(M, zone, R, F1 - 0.05, -4.25, -3.65, -1.85, 17.5); shelf(M, zone, R, -4.3, -2.65, -4.3, -1.2, 17.4);
  /* north, up, whole; the east side, broken in the middle; the south side by pulls; and the last stair to the belfry */
  stair(M, zone, R, -2.65, 2.65, -4.3, -L, 17.4, 20.2); shelf(M, zone, R, L, IN, -4.3, -0.6, 20.2); shelf(M, zone, R, L, IN, 1.5, IN, 20.2);
  shelf(M, zone, R, -2.4, 1.9, 2.95, IN, 19.7);   /* under the pulls: what a slip there comes down on */
  shelf(M, zone, R, 0.3, 1.9, L, IN, 22.1); shelf(M, zone, R, -2.4, -0.7, L, IN, 23.9); shelf(M, zone, R, -4.3, -2.65, 0.7, IN, 24.2);
  stair(M, zone, R, -4.3, -2.65, 0.7, -2.7, 24.2, TOP, 'w');
  /* the belfry's floor, open over the hatch */
  shelf(M, zone, R, -OUT, OUT, -OUT, -2.7, TOP, { th: 0.5 }); shelf(M, zone, R, -2.6, OUT, -2.7, 2.55, TOP, { th: 0.5 }); shelf(M, zone, R, 2.1, OUT, 2.55, OUT, TOP, { th: 0.5 }); shelf(M, zone, R, -OUT, -4.35, -2.7, OUT, TOP, { th: 0.5 }); shelf(M, zone, R, -4.35, 2.1, 4.35, OUT, TOP, { th: 0.5 });
}

/* ---- the belfry: four piers, two of its arches, the stump of the spire's own cap over the north-west, and a bell that has not fallen */
function belfry(M, zone, R, fine) {
  const v0 = TOP, tops = { '1,1': 31.5, '-1,1': 33, '-1,-1': 34.4, '1,-1': 30.6 };
  for (const su of [-1, 1]) for (const sw of [-1, 1]) { const t = tops[su + ',' + sw], a = OUT - 1.5, u = su > 0 ? [a, OUT] : [-OUT, -a], w = sw > 0 ? [a, OUT] : [-OUT, -a];
    for (let v = v0; v < t; v += fine ? 0.75 : 9) { const e = v > t - 1.6 && fine ? R.range(0, 0.5) : 0, j = fine ? R.range(-0.05, 0.05) : 0; stoneAt(M, R, 999); blk(M, u[0] + (su > 0 ? e : 0) - j, u[1] - (su < 0 ? e : 0) + j, v, Math.min(t, v + (fine ? 0.75 : 9)), w[0] - j, w[1] + j); }
    if (zone) mass(zone, u[0], u[1], v0, t, w[0], w[1]); }
  /* the parapet, but where the bridge goes out, and where the south side has gone */
  const par = (u0, u1, w0, w1) => { M.ink(INK.dry2, SURF.block, 0.1); blk(M, u0, u1, v0, v0 + 0.75, w0, w1); M.ink(INK.pale, SURF.block, 0.08); blk(M, u0 - 0.06, u1 + 0.06, v0 + 0.75, v0 + 0.9, w0 - 0.06, w1 + 0.06); if (zone) mass(zone, u0, u1, v0, v0 + 0.9, w0, w1); };
  /* over the town a length of it is down to its first course: one who rings the bell sees from the rope what comes to it (Session 3944) */
  par(-4, -3.5, -OUT, -OUT + 0.45); par(2.1, 4, -OUT, -OUT + 0.45); M.ink(INK.dry2, SURF.block, 0.16); for (const [a, b, h] of [[-3.5, -2.55, 0.42], [-2.55, -1.3, 0.2], [-1.3, 0.1, 0.12], [0.1, 1.2, 0.24], [1.2, 2.1, 0.5]]) { blk(M, a, b, v0, v0 + h, -OUT, -OUT + 0.45); if (zone) mass(zone, a, b, v0, v0 + 0.74 /* higher than a step: one jumps from here, and never walks off */, -OUT, -OUT + 0.45); }
  /* and somebody has strung a rope across it, on two posts: thin enough to see by */
  M.ink(0x6a5a44, SURF.wood, 0.1); for (const u of [-2.6, 1.05]) blk(M, u - 0.045, u + 0.045, v0, v0 + 0.92, -OUT + 0.5, -OUT + 0.59); M.ink(0xb39a68, SURF.cloth, 0.06); for (const [a, b, sag] of [[-3.5, -2.6, 0.05], [-2.6, 1.05, 0.2], [1.05, 2.1, 0.06]]) for (let i = 0, n = Math.ceil((b - a) / 0.16); i < n; i++) { const k = (i + 0.5) / n, h = v0 + 0.84 - sag * 4 * k * (1 - k), d = (b - a) / n; blk(M, a + d * i - 0.01, a + d * (i + 1) + 0.01, h - 0.02, h + 0.02, -OUT + 0.525, -OUT + 0.565); }
  par(-OUT, -OUT + 0.45, -4, 4); par(OUT - 0.45, OUT, -4, -0.45); par(-4, -1.6, OUT - 0.45, OUT);
  /* the arches, a wedge at a time: the north and the west whole, the east broken at its crown */
  const n = fine ? 9 : 5; for (const side of ['N', 'W', 'E']) for (let i = 0; i < n; i++) { if (side === 'E' && i > n * 0.4) continue; const A = (t, r) => [-(Math.cos(Math.PI * t)) * r, 29.4 + Math.sin(Math.PI * t) * r * 1.15], t0 = i / n, t1 = (i + 1) / n, a = A(t0, 4), b = A(t0, 4.9), c = A(t1, 4.9), d = A(t1, 4);
    const f = (p, d_) => { const s = side === 'E' ? p[0] : p[0]; return side === 'E' ? W(d_, p[1], s) : side === 'W' ? W(-d_, p[1], s) : W(s, p[1], -d_); }, o = [f(a, OUT - 1), f(b, OUT - 1), f(c, OUT - 1), f(d, OUT - 1), f(a, OUT), f(b, OUT), f(c, OUT), f(d, OUT)], turn = side === 'W';
    M.ink(i % 2 ? INK.pale : INK.dry, SURF.block, 0.1); hex(M, turn ? o : [...o.slice(4), ...o.slice(0, 4)], 0.92);
    /* and solid, each wedge in a box of its own (Session 3874: one who came off the round at the top went through them) */
    if (zone) { const u0 = Math.min(a[0], b[0], c[0], d[0]), u1 = Math.max(a[0], b[0], c[0], d[0]), v0_ = Math.min(a[1], d[1]) + 0.05, v1_ = Math.max(b[1], c[1]) - 0.05; if (side === 'E') mass(zone, OUT - 1, OUT, v0_, v1_, u0, u1); else if (side === 'W') mass(zone, -OUT, -OUT + 1, v0_, v1_, u0, u1); else mass(zone, u0, u1, v0_, v1_, -OUT, -OUT + 1); } }
  /* the cap: courses of a steep stone roof, whole at the north-west and torn open toward the bridge */
  const cap = fine ? 22 : 9, hi = 47; for (let i = 0; i < cap; i++) { const t0 = i / cap, t1 = (i + 1) / cap, va = 34.4 + (hi - 34.4) * t0, vb = 34.4 + (hi - 34.4) * t1, ra = 5.3 * (1 - t0) + 0.12, rb = 5.3 * (1 - t1) + 0.12, torn = 0.35 + t0 * 0.8;
    const wedge = (P, Q, P2, Q2) => { const k = 0.8, m = (p) => [p[0] * k, p[1] * k]; M.ink(R() < 0.25 ? INK.dry2 : i % 5 === 4 ? INK.pale : INK.dry, SURF.block, 0.1); hex(M, [W(P[0], va, P[1]), W(Q[0], va, Q[1]), W(Q2[0], vb, Q2[1]), W(P2[0], vb, P2[1]), W(m(P)[0], va, m(P)[1]), W(m(Q)[0], va, m(Q)[1]), W(m(Q2)[0], vb, m(Q2)[1]), W(m(P2)[0], vb, m(P2)[1])], 0.95); };
    const e = Math.min(1, torn + R.range(-0.08, 0.08)) * 2 - 1;   /* how far along each side it still stands */
    wedge([ra * e, -ra], [-ra, -ra], [rb * e, -rb], [-rb, -rb]); wedge([-ra, -ra], [-ra, ra * e], [-rb, -rb], [-rb, rb * e]);
    if (zone && i % 2 === 0) { const vt = Math.min(hi, va + (hi - 34.4) * 2 / cap), r = ra * 0.97, x = Math.max(-ra + 0.5, r * Math.min(1, torn) * 2 - r); mass(zone, -ra, x, va, vt, -ra, -ra * 0.8); mass(zone, -ra, -ra * 0.8, va, vt, -ra, x); }
    if (zone && t0 > 0.62 && i % 2 === 0) solid(zone, -ra, ra, va, Math.min(hi, va + (hi - 34.4) * 2 / cap), -ra, ra);   /* where it closes to a point */
    if (t0 > 0.62) { wedge([ra, ra * (e - 1.4)], [ra, -ra], [rb, rb * (e - 1.4)], [rb, -rb]); wedge([-ra, ra], [ra * (e - 1.6), ra], [-rb, rb], [rb * (e - 1.6), rb]); } }
  if (!fine) return;
  /* the bell's beam, and the bell */
  M.ink(INK.wood, SURF.wood, 0.1); blk(M, -4.6, 4.6, 31.6, 32.1, -4.6, -4.1); blk(M, -4.5, -4.0, 31.6, 32.1, -4.6, 4.6); blk(M, -4.4, 0.4, 31.9, 32.25, -1.6, -1.2);
  for (let i = 0; i < 16; i++) { const u = R.range(-3.9, 3.9), w = R.range(-4.6, -3.2), r = R.range(0.12, 0.34), P = W(u, TOP + r * 0.4, w); M.ink(INK.dry2, SURF.block, 0.2).at(9).box(P[0], P[1], P[2], r, r * 0.6, r * 0.8, R() * 3, 0.8); }
}

/* ---- the bridge: its deck, what is left of its parapets, the ribs under it, and the pier that still holds its far end */
function bridge(M, zone, R, fine) {
  const B = BRIDGE, at = (u) => B.v0 + (B.v1 - B.v0) * smooth(0, 1, 0) + (B.v1 - B.v0) * ((u - B.u0) / (B.u1 - B.u0)), a = B.w - B.half, b = B.w + B.half, n = fine ? 20 : 7, du = (B.u1 - B.u0) / n;
  if (zone) tread(zone, B.u0, B.u1, a, b, B.v0, B.v1, { th: 1.1 });
  for (let i = 0; i < n; i++) { const u = B.u0 + du * i, v0 = at(u), v1 = at(u + du), last = i === n - 1 && fine;
    for (const [w0, w1, k] of fine ? [[a, B.w - 0.55, 0], [B.w - 0.55, B.w + 0.55, 1], [B.w + 0.55, b, 2]] : [[a, b, 1]]) { const cut = last ? [0.35, 0.95, 0.6][k] : 1, p = W; M.ink(k === 1 ? INK.pale : INK.dry, SURF.block, 0.12);
      const e = u + du * cut, ve = v0 + (v1 - v0) * cut, d = fine ? R.range(0, 0.03) : 0; hex(M, [p(u, v0 - 0.75, w0), p(e, ve - 0.75, w0), p(e, ve - d, w0), p(u, v0 - d, w0), p(u, v0 - 0.75, w1), p(e, ve - 0.75, w1), p(e, ve - d, w1), p(u, v0 - d, w1)], 0.8); }
    /* parapets, a stretch gone here and there */
    for (const sd of [-1, 1]) { if ((fine && (i > n - 5 || R() < 0.16)) || (!fine && i > n - 2)) continue; const open = sd > 0 && u < HOIST.u1 - 0.9; /* the way on to the hoist's stage (Session 4066): its rolls are taken all the same, so that nothing drawn after it changes */ const w0 = sd < 0 ? a : b - 0.35, w1 = w0 + 0.35, h = i > n - 8 ? 0.5 + R() * 0.35 : 0.95; const tone = R() < 0.3 ? INK.dry2 : INK.dry; if (open) continue; M.ink(tone, SURF.block, 0.1); hex(M, [W(u, v0 - 0.05, w0), W(u + du, v1 - 0.05, w0), W(u + du, v1 + h, w0), W(u, v0 + h, w0), W(u, v0 - 0.05, w1), W(u + du, v1 - 0.05, w1), W(u + du, v1 + h, w1), W(u, v0 + h, w1)], 0.85); if (zone) mass(zone, u, u + du, Math.min(v0, v1), Math.min(v0, v1) + h, w0, w1); }
  }
  /* two arches' ribs under it: from the tower to the pier, and the beginning of the next, broken off */
  const U0 = 5.5, U1 = 24; for (const [w0, w1] of [[a + 0.1, a + 0.8], [b - 0.8, b - 0.1]]) { const m = fine ? 14 : 6; for (let i = 0; i < m; i++) { const f = (t) => { const u = U0 + (U1 - U0) * t, d = at(u) - 0.7, low = 7.5 * Math.pow(Math.abs(t * 2 - 1), 2.2); return [u, d, d - 0.5 - low]; }, p = f(i / m), q = f((i + 1) / m); M.ink(INK.dry2, SURF.ruin, 0.08); hex(M, [W(p[0], p[2], w0), W(q[0], q[2], w0), W(q[0], q[1], w0), W(p[0], p[1], w0), W(p[0], p[2], w1), W(q[0], q[2], w1), W(q[0], q[1], w1), W(p[0], p[1], w1)], 0.75); } }
  /* the pier: broad at its foot, on the sea's bed */
  for (let v = -13; v < at(25.8) - 0.8; v += fine ? 1 : 6) { const g = smooth(6, -6, v) * 0.7, h = fine ? 1 : 6, j = fine ? R.range(-0.05, 0.05) : 0, t = Math.min(at(25.8) - 0.75, v + h); stoneAt(M, R, W(25.8, v, 0)[1]); blk(M, 24 - g - j, 27.6 + g + j, v, t, a + 0.1 - g, b - 0.1 + g); if (zone) mass(zone, 24 - g, 27.6 + g, v, t, a + 0.1 - g, b - 0.1 + g); }
}

/* ---- the level round at the top, and the step up to it: the one floor in the tower that does not lean */
function round(M, zone) {
  const m = M.ink(INK.dry2, SURF.slab, 0.05).at(9), { x, z, y, r, step } = STONE; m.drum(x, y - 1.05, z, step, step, 0.75, 24); M.ink(INK.pale, SURF.slab, 0.04).at(9).drum(x, y - 0.4, z, r, r, 0.4, 24);
  for (const [q, h] of [[step, y - 0.3], [r, y]]) { const f = zone.floor(x, z, q, q, 0, h); f.in = (a, b) => a * a + b * b < q * q; }
}
/* what the bell hangs by, and its rope's end */
function hanger(M) { const b = SPIRE.bell, e = W(-2.15, 26, -1.9); M.ink(INK.iron, SURF.plain).at(9).box(b[0], b[1] + 0.8, b[2], 0.05, 0.85, 0.05, YAW); M.ink(0xb39f74, SURF.cloth, 0.05).at(9).drum(e[0], b[1] - 3, e[2], 0.025, 0.025, 4.3, 5); M.ink(0x8d3b2c, SURF.cloth).at(9).drum(e[0], b[1] - 3.1, e[2], 0.06, 0.06, 0.6, 6); }

/* ---- the hoist (Session 4066): a stage of boards out from the corner of the belfry's floor beside the bridge, level, and a gallows over its outer edge with a jib and a block. A rope from it falls
   plumb past nothing at all: the tower leans the other way from it, so that the stones are further from it with every metre down, and it ends in nine metres of water.
   `ROPES`: each rope's top and foot, the way it is climbed from, and the floor at its top. The other hangs inside from a beam across the walls over the ringers' floor, down the open middle of the tower */
export const HOIST = { u0: 5.52, u1: 7.95, w0: 3.27, w1: 4.95, y: W(OUT, TOP, 3.6)[1] - 0.02, over: 2.75, jib: 0.54 };
export const ROPES = (() => {
  const H = HOIST, m = (H.u0 + H.u1) / 2, e = W(m, TOP, H.w1), t = W(m, TOP, H.w1 + H.jib), i = W(1.43, 16.05, 0.08), f = W(1.75, 13, 0.6);
  return { long: { top: [t[0], H.y + H.over - 0.32, t[2]], foot: [t[0], -1.7, t[2]], out: [D, C], over: { y: H.y, into: [-D, -C], at: [e[0], e[2]] } },
    half: { top: [i[0], i[1], i[2]], foot: [i[0], W(3, 1.8, 0)[1] + 0.12, i[2]], out: [-D, -C], over: { y: f[1], into: [D, C], at: [i[0] + D * 0.52, i[2] + C * 0.52] } } };
})();
function hoist(M, zone) {
  const H = HOIST, a = Math.cos(YAW), rail = H.y + 0.95, P = (u, y, w) => { const p = W(u, TOP, w); return [p[0], y, p[2]]; }, q = M.at(9);
  const bar = (u, y, w, hu, hy, hw, ink = INK.wood) => { const p = P(u, y, w); q.ink(ink, SURF.wood, 0.12).box(p[0], p[1], p[2], hu, hy, hw, YAW, 0.85); };
  const spar = (p, r, b) => { const d = [0, 1, 2].map((i) => r[i] - p[i]), l = Math.hypot(...d), n = Math.hypot(d[0], d[2]) || 1, s = [-d[2] / n * b, 0, d[0] / n * b], k = [s[2] * d[1] / l, (s[0] * d[2] - s[2] * d[0]) / l, -s[0] * d[1] / l], c = (o, e, f) => [0, 1, 2].map((i) => o[i] + s[i] * e + k[i] * f), A = [c(p, -1, -1), c(p, 1, -1), c(p, 1, 1), c(p, -1, 1)], B = [c(r, -1, -1), c(r, 1, -1), c(r, 1, 1), c(r, -1, 1)]; q.ink(INK.wood, SURF.wood, 0.12); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q.quad(A[i], A[j], B[j], B[i], 0.8, 0.8, 1, 1); } };
  const uc = (H.u0 + H.u1) / 2, wc = (H.w0 + H.w1) / 2, hu = (H.u1 - H.u0) / 2, hw = (H.w1 - H.w0) / 2, n = 9;
  for (let i = 0; i < n; i++) bar(H.u0 + (i + 0.5) * hu * 2 / n, H.y - 0.035 - (i % 3) * 0.006, wc + ((i * 5) % 3 - 1) * 0.02, hu / n - 0.012, 0.035, hw, [0x6d573c, 0x5f4b34, 0x776146][(i * 2) % 3]);
  for (const w of [H.w0 + 0.12, H.w1 - 0.14]) bar(uc - 0.1, H.y - 0.16, w, hu + 0.1, 0.09, 0.08);
  for (const w of [H.w0 + 0.12, H.w1 - 0.14]) spar(P(H.u1 - 0.35, H.y - 0.24, w), W(OUT - 0.1, 23.2, w), 0.07);   /* two struts, down to the wall */
  { const p = P(uc, 0, wc); zone.floor(p[0], p[2], hu, hw, YAW, H.y); zone.box(p[0], p[2], hu, hw, YAW, H.y - 0.25, H.y - 0.05); }
  /* its outer end has a rail; the edge the rope hangs at has none */
  bar(H.u1 - 0.05, rail, wc, 0.04, 0.045, hw); bar(H.u1 - 0.05, H.y + 0.5, wc, 0.03, 0.035, hw); for (const w of [H.w0 + 0.05]) bar(H.u1 - 0.05, H.y + 0.46, w, 0.045, 0.5, 0.045); { const p = P(H.u1 - 0.05, 0, wc); zone.box(p[0], p[2], 0.06, hw, YAW, H.y, H.y + 1); }
  for (const u of [H.u0 + 0.06, H.u1 - 0.06]) { bar(u, H.y + H.over / 2 - 0.1, H.w1 - 0.08, 0.07, H.over / 2 + 0.1, 0.07); const p = P(u, 0, H.w1 - 0.08); zone.box(p[0], p[2], 0.08, 0.08, YAW, H.y - 0.3, H.y + H.over); spar(P(u, H.y + 1.95, H.w1 - 0.08), P(u + (u < uc ? 0.5 : -0.5), H.y + H.over - 0.02, H.w1 - 0.08), 0.04); }
  bar(uc, H.y + H.over + 0.07, H.w1 - 0.08, hu + 0.12, 0.09, 0.09); bar(uc, H.y + H.over + 0.22, H.w1 + 0.06, 0.08, 0.07, H.jib + 0.32);
  { const t = ROPES.long.top; q.ink(INK.iron, SURF.plain).box(t[0], t[1] + 0.27, t[2], 0.02, 0.13, 0.02, YAW); q.ink(INK.wood, SURF.wood).box(t[0], t[1] + 0.08, t[2], 0.09, 0.13, 0.05, YAW); }
  /* the beam within, let in to the walls either side; the rope is made fast round it */
  { const w = 0.08; q.ink(INK.wood, SURF.wood, 0.1); blk(M, -IN - 0.1, IN + 0.1, 16.05, 16.35, w - 0.13, w + 0.13); solid(zone, -IN, IN, 16.05, 16.35, w - 0.13, w + 0.13); q.ink(0x9c8558, SURF.cloth, 0.12); for (let i = 0; i < 4; i++) blk(M, 1.32 + i * 0.055, 1.37 + i * 0.055, 16.02, 16.38, w - 0.16, w + 0.16); }
}

export function buildSpire(up, low, zone) {
  const M = two(up, low), R = rng('sea:spire'), was = [up.surfAt, low.surfAt]; up.surfAt = low.surfAt = (p, s) => (s === SURF.ruin || s === SURF.block ? s + 0.45 * smooth(6, 0.5, p.y) : s);
  walls(M, zone, R, true); dress(M, zone, R, true); climb(M, zone, R); belfry(M, zone, R, true); bridge(M, zone, R, true); round(M, zone); hanger(M); hoist(M, zone); [up.surfAt, low.surfAt] = was;
}
/* the way up, for a check: down the town's slide, across it, how high, and whether by a jump */
export const WAY = [[2.95, 1.8, 4.9], [3.4, 1.8, 3.5], [2.4, 2, 3.45], [-0.5, 3.8, 3.45], [-3.3, 4.4, 3.2, 1], [-4.9, 4.9, 2.75], [-6.1, 4.9, 2.6], [-6.1, 4.9, 1.8], [-6.1, 6.6, -0.6, 1], [-6.1, 8.35, -2.4, 1], [-6.1, 8.35, -2.75], [-4.9, 8.6, -2.75], [-3.4, 8.5, -2.75], [-3.3, 8.5, -3.45], [0.4, 10.5, -3.45], [3.4, 11, -3.4, 1], [3.4, 11, 0], [3.3, 13, 1.4, 1],
  [-3, 13, 3.4], [-3, 13.3, 4.9], [-3, 13.3, 6.1], [-6.1, 13.3, 6.1], [-6.1, 13.3, 2.3], [-6.1, 15.1, -0.4, 1], [-6.1, 17.1, -2.2, 1], [-6.1, 17.1, -2.75], [-4.9, 17.5, -2.75], [-3.4, 17.4, -2.9], [-3.2, 17.4, -3.45], [2.5, 20.1, -3.45], [3.45, 20.2, -3], [3.45, 20.2, 2.2, 1], [3.4, 20.2, 3.6], [1.3, 22.1, 3.6, 1], [-1.4, 23.9, 3.6, 1], [-3.4, 24.2, 3.4, 1], [-3.45, 24.2, 0.9], [-3.45, 25.9, -2.6], [-3.3, 26, -4], [0, 26, -3.9]].map(([u, v, w, j]) => { const p = W(u, v, w); return [p[0] * 0.6 + p[2] * 0.8, -p[0] * 0.8 + p[2] * 0.6, p[1], j]; });
