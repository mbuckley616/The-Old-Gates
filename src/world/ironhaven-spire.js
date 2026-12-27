/* Ironhaven: the drowned spire in the lake (Session 3809; docs/story/the-sitters.md, his A, row 2: "Swim out, climb it. The drowned
   dead gather in the water below. Touch the stone and leave over their heads. The only dry way off is the way you make").
   The bell tower of a town that stood here before the lake was let in, or before it came: leaning, open to the sky, weed to the tide's
   mark, the town's roofs round its foot under the water. It leans toward the west shore, and from its belfry the half of a high
   bridge still goes that way, down, and stops over the water. Drawn after "The Drowned Spires" (OG-104).
   It stands in the lake's west half, 220 m off the shore it leans to: clear of the causeway, the quays and their boats (x over -130), the broken
   pier and water's great gate (x over 390).
   THE TOWER HAS A FRAME OF ITS OWN: `u` the way it leans (and the way the bridge goes), `w` to the right of that as you look along it,
   `v` up from the lake's middle water. `W(u, v, w)` is the place in the region. It is turned by `lean`, so its floors slope by that much.
   THE WAY UP, no power needed (a jump, a pull): the fallen wall's rubble out of the water and in at the breach; round the inside, S then W;
   out of a window and up along the west face; in, over the north side; the ringers' floor, half way, where a rope is let down
   (a fall after that costs the rope's climb and no more); out again and round the corner over the open lake; in; and up through the belfry's hatch.
   A fall is onto the floor below, and costs a third of a new character at the most, or it is into the lake.
   What gathers in the water is `ironhaven-spire-dead.js`. THE SHORE OPPOSITE, `SPIRE.camp`, is left empty for the sitters */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { addSpot } from '../game/play.js';
import { earnStone, hasMove } from '../game/earned.js';
import { rng, clamp, smooth } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { H, tideAt } from './ironhaven.js';
import { U } from '../render/shared.js';
import { hex, nearFar } from './ironhaven-outside-kit.js';
import { Spire } from './ironhaven-spire-dead.js';

const X = -240, Z = 106, CAMP = [-424, 322], LEAN = 0.105, IN = 4.3, OUT = 5.5, TOP = 26, CORNICE = 1.15;
/* it leans, and the bridge goes, 45 degrees to the west of the way to the camp: seen from there it is seen aslant, and not end on */
const YAW = Math.atan2(-(CAMP[1] - Z), CAMP[0] - X) - Math.PI / 4, C = Math.cos(YAW), D = Math.sin(YAW), CL = Math.cos(LEAN), SL = Math.sin(LEAN);
export const W = (u, v, w) => { const a = u * CL + v * SL, y = v * CL - u * SL; return [X + a * C + w * D, H.lake + y, Z - a * D + w * C]; };
/* the bridge: from the belfry's edge, how far out, how far down, and its middle and half width */
const BRIDGE = { u0: 5.2, u1: 30, v0: TOP, v1: 13.6, w: 1.5, half: 1.75 };
const STONE = [2.7, TOP, -2.4];
export const SPIRE = { x: X, z: Z, r: 9, yaw: YAW, camp: { x: CAMP[0], z: CAMP[1], r: 9 }, top: W(0, TOP, 0), stone: W(...STONE), end: W(BRIDGE.u1, BRIDGE.v1, BRIDGE.w), rope: W(3.6, 13, 3.4), first: H.lake + 3.4 };
const INK = { dry: 0x807b72, dry2: 0x716d67, pale: 0x948d80, wet: 0x4b4d49, weed: 0x2f3827, deep: 0x26302b, wood: 0x4e4031, iron: 0x2c2b2a, inside: 0x5f5b55 };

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

/* ---- the four walls. Each is a sheet of cells `CELLH` high, there or not: a window is where they are not, and so is what has fallen.
   A wall is asked by `s`, along it, and v. Its place is `side`: E is u = +, S is w = +, W is u = -, N is w = - */
const CH = 0.75, CW = 1.1;
const arch = (s, v, c, half, v0, spring, top) => v > v0 && v < top && Math.abs(s - c) < (v < spring ? half : half * Math.sqrt(Math.max(0, 1 - (v - spring) / (top - spring))));
/* the windows, the breaches: [side, middle, half width, sill, spring, head]; those of the way first */
const GAPS = [
  ['E', -2.7, 1.55, 1.8, 4.2, 6.2], ['W', 2.75, 0.95, 4.9, 6.9, 8.2], ['W', -2.75, 0.95, 8.6, 10.6, 11.9],
  ['S', -3.0, 0.95, 13.3, 15.4, 16.8], ['W', -2.75, 0.95, 17.5, 19.6, 20.9],
  ['S', 0.6, 0.8, 5.6, 8.0, 9.6], ['N', 0, 0.8, 4.8, 7, 8.6], ['E', 2.6, 0.8, 14.4, 16.6, 18.2], ['N', 1.2, 0.8, 13.6, 16, 17.6], ['S', 2.4, 0.8, 21.0, 23, 24.4], ['E', -1.6, 0.8, 21.6, 23.2, 24.6], ['W', 1.4, 0.8, 21.4, 23.3, 24.6],
];
const WALLTOP = TOP - 0.4;
const isThere = (side, s, v) => { if (v > WALLTOP) return false; for (const [d, c, h, v0, sp, top] of GAPS) if (d === side && arch(s, v + 0.3, c, h, v0, sp, top)) return false;   /* (the course a sill lies in is cut down to it) */
 
  if (side === 'N' && v > 19.4 + Math.abs(s + 2.2) * 0.9 && s < 1.9 && s > -4.2) return false;   /* the north wall's head has fallen in */
  return true; };
const put = (side, s0, s1, d0, d1) => (side === 'E' ? [d0, d1, s0, s1] : side === 'W' ? [-d1, -d0, s0, s1] : side === 'S' ? [s0, s1, d0, d1] : [s0, s1, -d1, -d0]);
function stoneAt(M, R, y, inner) {
  const high = H.lake + 1.2, k = R();
  if (y < high - 3) M.ink(INK.deep, SURF.block, 0.12); else if (y < high - 0.2) M.ink(k < 0.35 ? 0x3a4433 : INK.weed, SURF.block, 0.16); else if (y < high + 0.9) M.ink(INK.wet, SURF.ruin, 0.12); else M.ink(inner ? INK.inside : k < 0.3 ? INK.dry2 : k < 0.42 ? INK.pale : INK.dry, SURF.ruin, 0.1);
}
function walls(M, zone, R, fine) {
  const step = fine ? CH : CH * 3, foot = -7.5;
  for (const side of 'ESWN') {
    const long = side === 'E' || side === 'W', half = long ? IN : OUT;   /* N and S run past the corners */
    let kept = [], from = foot;
    const close = (to) => { if (zone) for (const [a, b] of kept) solid(zone, ...((q) => [q[0], q[1], from, to, q[2], q[3]])(put(side, a, b, IN, OUT))); };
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
  for (const su of [-1, 1]) for (const sw of [-1, 1]) for (const [v0, v1, d] of [[-7.5, 4, 1.1], [4, 7.4, 0.75]]) {   /* they stop under the first of the ledges a climber goes by */
    for (const [a, b] of [[OUT, OUT + d], [OUT - 1.7, OUT]]) { const u = su > 0 ? [a, b] : [-b, -a], w = a >= OUT ? [OUT - 1.7, OUT] : [OUT, OUT + d], ww = sw > 0 ? w : [-w[1], -w[0]]; if (su < 0 && a >= OUT && v1 > 4) continue;
      for (let v = v0; v < v1; v += fine ? 1.5 : 20) { stoneAt(M, R, W(0, v + 0.7, 0)[1]); blk(M, u[0], u[1], v, Math.min(v1, v + (fine ? 1.5 : 20)), ww[0], ww[1], { lo: 0.88 }); }
      if (zone) solid(zone, u[0], u[1], v0, v1, ww[0], ww[1]); }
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
  tread(zone, 5.45, 16.5, -4.3, -1.15, 1.8, -4.06, { th: 1.4 }); for (let i = 0; i < 46; i++) { const t = i < 8 ? R.range(0, 0.3) : R(), u = 5.9 + t * 11, v = 1.8 - (u - 5.45) * 0.53, w = -2.7 + R.range(-1.9, 1.9), r = R.range(0.35, 0.95); stoneAt(M, R, W(u, v - 0.1, w)[1]); const a = R.range(-0.5, 0.5), P = W(u, v - r * 0.55, w); M.box(P[0], P[1], P[2], r, r * 0.55, r * R.range(0.6, 1), YAW + a, 0.8); }
  M.ink(0x3c4232, SURF.block, 0.2); { const n = 14; for (let i = 0; i < n; i++) { const u = 5.45 + 11.05 * i / n, v = 1.8 - (u - 5.45) * 0.53; stoneAt(M, R, W(u, v - 0.2, 0)[1]); blk(M, u, u + 11.05 / n, v - 2.2, v - 0.18, -4.3 - i * 0.05, -1.15 + i * 0.05); } }
  shelf(M, zone, R, L, OUT, -4.3, -1.15, 1.8); shelf(M, zone, R, L, IN, -1.15, IN, 1.8);
  /* what fell inwards: a slope of it out of the water within, for one who has dropped into the well of the tower */
  tread(zone, -3.4, 2.7, -4.3, -2.7, -3.6, 1.8, { th: 1 }); for (let i = 0; i < 12; i++) { const u = -3.4 + 6.1 * i / 12, v = -3.6 + 5.4 * (i + 0.5) / 12; stoneAt(M, R, W(u, v, 0)[1]); blk(M, u, u + 0.51, v - 1.3, v, -4.3, -2.7 + R.range(-0.2, 0.25)); }
  /* south, up; a gap; the corner */
  stair(M, zone, R, 2.65, -0.7, L, IN, 1.8, 3.9); shelf(M, zone, R, -4.3, -2.65, 0.9, IN, 4.4);
  /* out at the west window, and up along the face */
  const F0 = -OUT - CORNICE, F1 = -OUT; shelf(M, zone, R, F1 - 0.05, -4.25, 1.85, 3.65, 4.9);
  shelf(M, zone, R, F0, F1, 1.5, 4.4, 4.9); shelf(M, zone, R, F0, F1, -1.5, 0.1, 6.6); shelf(M, zone, R, F0, F1, -4.0, -1.5, 8.35); corbels(M, R, 'W', 1.5, 4.4, 4.9); corbels(M, R, 'W', -1.5, 0.1, 6.6); corbels(M, R, 'W', -4, -1.5, 8.35);
  shelf(M, zone, R, F1 - 0.05, -4.25, -3.65, -1.85, 8.6); shelf(M, zone, R, -4.3, -2.65, -4.3, -1.2, 8.5);
  /* north, up, a gap; the east side; a pull up to the ringers' floor */
  stair(M, zone, R, -2.65, 0.6, -4.3, -L, 8.5, 10.6); shelf(M, zone, R, L, IN, -4.3, 0.55, 11);
  shelf(M, zone, R, -4.3, 4.3, 0.6, 4.3, 13); for (const u of [-2.6, 0, 2.6]) { M.ink(INK.wood, SURF.wood, 0.1); blk(M, u - 0.14, u + 0.14, 12.2, 12.6, 0.6, 4.3); }
  /* out at the south window, round the corner over the open lake, and up the west face again, higher */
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
    if (zone) solid(zone, u[0], u[1], v0, t, w[0], w[1]); }
  /* the parapet, but where the bridge goes out, and where the south side has gone */
  const par = (u0, u1, w0, w1) => { M.ink(INK.dry2, SURF.block, 0.1); blk(M, u0, u1, v0, v0 + 0.75, w0, w1); M.ink(INK.pale, SURF.block, 0.08); blk(M, u0 - 0.06, u1 + 0.06, v0 + 0.75, v0 + 0.9, w0 - 0.06, w1 + 0.06); if (zone) solid(zone, u0, u1, v0, v0 + 0.9, w0, w1); };
  par(-4, 4, -OUT, -OUT + 0.45); par(-OUT, -OUT + 0.45, -4, 4); par(OUT - 0.45, OUT, -4, -0.45); par(-4, -1.6, OUT - 0.45, OUT);
  /* the arches, a wedge at a time: the north and the west whole, the east broken at its crown */
  const n = fine ? 9 : 5; for (const side of ['N', 'W', 'E']) for (let i = 0; i < n; i++) { if (side === 'E' && i > n * 0.4) continue; const A = (t, r) => [-(Math.cos(Math.PI * t)) * r, 29.4 + Math.sin(Math.PI * t) * r * 1.15], t0 = i / n, t1 = (i + 1) / n, a = A(t0, 4), b = A(t0, 4.9), c = A(t1, 4.9), d = A(t1, 4);
    const f = (p, d_) => { const s = side === 'E' ? p[0] : p[0]; return side === 'E' ? W(d_, p[1], s) : side === 'W' ? W(-d_, p[1], s) : W(s, p[1], -d_); }, o = [f(a, OUT - 1), f(b, OUT - 1), f(c, OUT - 1), f(d, OUT - 1), f(a, OUT), f(b, OUT), f(c, OUT), f(d, OUT)], turn = side === 'W';
    M.ink(i % 2 ? INK.pale : INK.dry, SURF.block, 0.1); hex(M, turn ? o : [...o.slice(4), ...o.slice(0, 4)], 0.92); }
  /* the cap: courses of a steep stone roof, whole at the north-west and torn open toward the shore */
  const cap = fine ? 22 : 9, hi = 47; for (let i = 0; i < cap; i++) { const t0 = i / cap, t1 = (i + 1) / cap, va = 34.4 + (hi - 34.4) * t0, vb = 34.4 + (hi - 34.4) * t1, ra = 5.3 * (1 - t0) + 0.12, rb = 5.3 * (1 - t1) + 0.12, torn = 0.35 + t0 * 0.8;
    const wedge = (P, Q, P2, Q2) => { const k = 0.8, m = (p) => [p[0] * k, p[1] * k]; M.ink(R() < 0.25 ? INK.dry2 : i % 5 === 4 ? INK.pale : INK.dry, SURF.block, 0.1); hex(M, [W(P[0], va, P[1]), W(Q[0], va, Q[1]), W(Q2[0], vb, Q2[1]), W(P2[0], vb, P2[1]), W(m(P)[0], va, m(P)[1]), W(m(Q)[0], va, m(Q)[1]), W(m(Q2)[0], vb, m(Q2)[1]), W(m(P2)[0], vb, m(P2)[1])], 0.95); };
    const e = Math.min(1, torn + R.range(-0.08, 0.08)) * 2 - 1;   /* how far along each side it still stands */
    wedge([ra * e, -ra], [-ra, -ra], [rb * e, -rb], [-rb, -rb]); wedge([-ra, -ra], [-ra, ra * e], [-rb, -rb], [-rb, rb * e]);
    if (zone && i % 3 === 0) { const vt = Math.min(hi, va + (hi - 34.4) * 3 / cap), r = ra * 0.93, x = Math.max(-ra + 0.5, r * Math.min(1, torn) * 2 - r); solid(zone, -ra, x, va, vt, -ra, -ra * 0.8); solid(zone, -ra, -ra * 0.8, va, vt, -ra, x); }
    if (t0 > 0.62) { wedge([ra, ra * (e - 1.4)], [ra, -ra], [rb, rb * (e - 1.4)], [rb, -rb]); wedge([-ra, ra], [ra * (e - 1.6), ra], [-rb, rb], [rb * (e - 1.6), rb]); } }
  if (!fine) return;
  /* the bell's beam, and the bell */
  M.ink(INK.wood, SURF.wood, 0.1); blk(M, -4.6, 4.6, 31.6, 32.1, -4.6, -4.1); blk(M, -4.5, -4.0, 31.6, 32.1, -4.6, 4.6); blk(M, -4.4, 0.4, 31.9, 32.25, -1.6, -1.2);
  { const P = W(-1.5, 31.7, -1.4); M.ink(0x56604f, SURF.plain, 0.1); M.drum(P[0], P[1] - 0.5, P[2], 0.42, 0.3, 0.42, 12).drum(P[0], P[1] - 1.35, P[2], 0.62, 0.42, 0.86, 12, false, 0.7, true).drum(P[0], P[1] - 1.6, P[2], 0.82, 0.62, 0.25, 12, false, 0.6, true); if (zone) zone.circle(P[0], P[2], 0.75, P[1] - 1.6, P[1]); }
  for (let i = 0; i < 16; i++) { const u = R.range(-3.9, 3.9), w = R.range(-4.6, -3.2), r = R.range(0.12, 0.34), P = W(u, TOP + r * 0.4, w); M.ink(INK.dry2, SURF.block, 0.2).box(P[0], P[1], P[2], r, r * 0.6, r * 0.8, R() * 3, 0.8); }
}

/* ---- the bridge: its deck, what is left of its parapets, the ribs under it, and the pier that still holds its far end */
function bridge(M, zone, R, fine) {
  const B = BRIDGE, at = (u) => B.v0 + (B.v1 - B.v0) * smooth(0, 1, 0) + (B.v1 - B.v0) * ((u - B.u0) / (B.u1 - B.u0)), a = B.w - B.half, b = B.w + B.half, n = fine ? 20 : 7, du = (B.u1 - B.u0) / n;
  if (zone) tread(zone, B.u0, B.u1, a, b, B.v0, B.v1, { th: 1.1 });
  for (let i = 0; i < n; i++) { const u = B.u0 + du * i, v0 = at(u), v1 = at(u + du), last = i === n - 1 && fine;
    for (const [w0, w1, k] of fine ? [[a, B.w - 0.55, 0], [B.w - 0.55, B.w + 0.55, 1], [B.w + 0.55, b, 2]] : [[a, b, 1]]) { const cut = last ? [0.35, 0.95, 0.6][k] : 1, p = W; M.ink(k === 1 ? INK.pale : INK.dry, SURF.block, 0.12);
      const e = u + du * cut, ve = v0 + (v1 - v0) * cut, d = fine ? R.range(0, 0.03) : 0; hex(M, [p(u, v0 - 0.75, w0), p(e, ve - 0.75, w0), p(e, ve - d, w0), p(u, v0 - d, w0), p(u, v0 - 0.75, w1), p(e, ve - 0.75, w1), p(e, ve - d, w1), p(u, v0 - d, w1)], 0.8); }
    /* parapets, a stretch gone here and there */
    for (const sd of [-1, 1]) { if ((fine && (i > n - 5 || R() < 0.16)) || (!fine && i > n - 2)) continue; const w0 = sd < 0 ? a : b - 0.35, w1 = w0 + 0.35, h = i > n - 8 ? 0.5 + R() * 0.35 : 0.95; M.ink(R() < 0.3 ? INK.dry2 : INK.dry, SURF.block, 0.1); hex(M, [W(u, v0 - 0.05, w0), W(u + du, v1 - 0.05, w0), W(u + du, v1 + h, w0), W(u, v0 + h, w0), W(u, v0 - 0.05, w1), W(u + du, v1 - 0.05, w1), W(u + du, v1 + h, w1), W(u, v0 + h, w1)], 0.85); if (zone) solid(zone, u, u + du, Math.min(v0, v1), Math.min(v0, v1) + h, w0, w1); }
  }
  /* two arches' ribs under it: from the tower to the pier, and the beginning of the next, broken off */
  const U0 = 5.5, U1 = 24; for (const [w0, w1] of [[a + 0.1, a + 0.8], [b - 0.8, b - 0.1]]) { const m = fine ? 14 : 6; for (let i = 0; i < m; i++) { const f = (t) => { const u = U0 + (U1 - U0) * t, d = at(u) - 0.7, low = 7.5 * Math.pow(Math.abs(t * 2 - 1), 2.2); return [u, d, d - 0.5 - low]; }, p = f(i / m), q = f((i + 1) / m); M.ink(INK.dry2, SURF.ruin, 0.08); hex(M, [W(p[0], p[2], w0), W(q[0], q[2], w0), W(q[0], q[1], w0), W(p[0], p[1], w0), W(p[0], p[2], w1), W(q[0], q[2], w1), W(q[0], q[1], w1), W(p[0], p[1], w1)], 0.75); } }
  /* the pier: broad at its foot, on the lake's bed */
  for (let v = -8; v < at(25.8) - 0.8; v += fine ? 1 : 6) { const g = smooth(6, -6, v) * 0.7, h = fine ? 1 : 6, j = fine ? R.range(-0.05, 0.05) : 0, t = Math.min(at(25.8) - 0.75, v + h); stoneAt(M, R, W(25.8, v, 0)[1]); blk(M, 24 - g - j, 27.6 + g + j, v, t, a + 0.1 - g, b - 0.1 + g); if (zone) solid(zone, 24 - g, 27.6 + g, v, t, a + 0.1 - g, b - 0.1 + g); }
}

/* ---- the town: roofs and walls round the foot, all under the lowest water, drawn only, for nobody goes down there; and three ruins that break it */
const ROOFS = [[-17, 9, 0.3, 5, 3.4, 4.6], [-13, -14, 1.3, 5.5, 3.2, 4.2], [8, 17, -0.2, 4.6, 3.1, 4.4], [2, -21, 0.1, 6, 3.6, 4.8], [22, -14, 0.9, 5, 3.2, 4.4], [19, 24, 1.8, 4.4, 3, 4], [-30, -3, 1.6, 5.2, 3.3, 4.6], [38, 9, 0.5, 5, 3, 3.8], [-8, 31, 1.1, 5.4, 3.4, 4.2], [36, -26, 0.2, 4.8, 3.2, 4]];
/* u, w, yaw, and its walls: [from x, from z, to x, to z, how high at the one end over the middle water, at the other] */
const STUMPS = [[-24, 20, 0.5, [[-3.4, -2.6, 3.4, -2.6, 3.6, 2.2], [-3.4, -2.6, -3.4, 2.8, 3.6, 1.7]]], [13, -33, 1.2, [[-2.6, -2.6, 2.6, -2.6, 6.4, 7.6], [2.6, -2.6, 2.6, 2.6, 7.6, 3.4], [-2.6, -2.6, -2.6, 0.4, 6.4, 4.4]]], [-31, -18, 0.2, [[-3, 0, 3.6, 0, 1.6, 2.6]]]];
const flat = (u, w) => [X + (u * C + w * D), Z + (-u * D + w * C)];
function drowned(g) {
  const M = new Mesher(38095), R = rng('ironhaven:spire:town');
  for (const [u, w, yaw, hx, hz, h] of ROOFS) {
    const [x, z] = flat(u, w), y0 = heightAt(x, z), y = Math.min(y0 + h, H.lake - 4.4), a = YAW + yaw, c = Math.cos(a), n = Math.sin(a), at = (p, q) => [x + p * c + q * n, z - p * n + q * c], rise = Math.min(2.6, H.lake - 1.7 - y);
    M.ink(0x8f938c, 0, 0.2).box(x, (y0 + y) / 2, z, hx, (y - y0) / 2, hz, a, 0.5, 2);
    /* the roof, by courses, with holes in it: the dark of the house shows through */
    M.ink(0x23282a, 0, 0).box(x, y + 0.02, z, hx, 0.02, hz, a, 1, 2);
    const nu = 7, nv = 4; for (const sd of [-1, 1]) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (R() < 0.2) continue; const p = (I, J) => { const q = at(-hx - 0.4 + (2 * hx + 0.8) * I / nu, sd * (hz + 0.4) * (1 - J / nv)); return [q[0], y - 0.1 + rise * J / nv, q[1]]; }; M.ink(R() < 0.5 ? 0x8a6a55 : 0x6a5f4f, 0, 0.25); const Q = [p(i + 0.03, j), p(i + 0.97, j), p(i + 0.97, j + 0.94), p(i + 0.03, j + 0.94)]; if (sd > 0) M.quad(...Q); else M.quad(Q[1], Q[0], Q[3], Q[2]); }
  }
  /* a street between them, and a square before the tower's door with a well in it */
  for (let i = 0; i < 26; i++) { const u = -34 + i * 2.9, w = 3 + Math.sin(i * 0.35) * 3.5; if (Math.abs(u) < 8) continue; const [x, z] = flat(u, w); M.ink(R() < 0.5 ? 0x9a978a : 0x83827a, 0, 0.2).box(x, heightAt(x, z) + 0.1, z, 1.35, 0.1, 2.1, YAW + R.range(-0.1, 0.1), 1, 2); }
  { const [x, z] = flat(12, 9); M.ink(0xb0ada0, 0, 0.1).drum(x, heightAt(x, z), z, 1.5, 1.5, 1.1, 10); }
  const mesh = M.mesh('ironhaven:spire:town'), geo = mesh.geometry;
  /* The lake's sheet is opaque over deep water (render/water.js reads its depth off the land, and nothing else), so what lies in it is laid
     over the sheet: dim, the water's own colour, seen by whoever looks steeply down and not at all from the shore. Its depth is laid first, so
     that a wall behind a wall is not seen through it */
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyColor: U.uSkyColor, uTop: { value: H.lake } },
    vertexShader: 'attribute vec3 color; varying vec3 vC, vN, vP; uniform float uTime; void main(){ vC = color; vN = normal; vP = position; vec3 p = position; p.x += sin(uTime * 0.9 + position.z * 0.7 + position.y) * 0.06; p.z += cos(uTime * 0.8 + position.x * 0.6) * 0.06; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying vec3 vC, vN, vP; uniform vec3 uSunDir, uSunColor, uSkyColor; uniform float uTop, uTime; void main(){ vec3 V = cameraPosition - vP; float d = length(V); V /= d; float under = clamp((uTop - vP.y) / 9.5, 0.0, 1.0); vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.5 * (0.45 + 0.55 * max(dot(normalize(vN), uSunDir), 0.0)); float ca = 0.9 + 0.1 * sin(vP.x * 1.7 + uTime) * sin(vP.z * 1.9 - uTime * 0.8); vec3 col = vC * vec3(0.3, 0.62, 0.66) * lit * ca * mix(1.0, 0.45, under); float a = 0.5 * smoothstep(0.16, 0.62, V.y) * (1.0 - 0.55 * under) * (1.0 - smoothstep(60.0, 95.0, d)); if (a < 0.004) discard; gl_FragColor = vec4(col, a); }' });
  const first = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.FrontSide }));
  for (const [m, o] of [[first, 5.4], [mesh, 5.5]]) { m.renderOrder = o; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; }
  mesh.material = mat; first.name = 'ironhaven:spire:town:depth'; mat.depthFunc = THREE.LessEqualDepth;
  const both = new THREE.Group(); both.name = 'ironhaven:spire:town'; both.add(first, mesh);
  /* drawn only near: an LOD with nothing beyond */
  const lod = new THREE.LOD(); lod.position.set(X, H.lake, Z); both.position.set(-X, -H.lake, -Z); lod.addLevel(both, 0); lod.addLevel(new THREE.Object3D(), 100); g.add(lod); lod.updateMatrixWorld(true); return both;
}
/* the walls that still break the water */
function stumps(M, zone, R, fine) {
  for (const [u, w, yaw, W4] of STUMPS) {
    const [x, z] = flat(u, w), a = YAW + yaw, c = Math.cos(a), n = Math.sin(a), at = (p, q) => [x + p * c + q * n, z - p * n + q * c], y0 = heightAt(x, z) - 1;
    for (const [px, pz, qx, qz, h0, h1] of W4) { const L = Math.hypot(qx - px, qz - pz), k = fine ? Math.round(L / 0.95) : 2, wy = a + Math.atan2(-(qz - pz), qx - px);
      for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, m = at(px + (qx - px) * t, pz + (qz - pz) * t), top = h0 + (h1 - h0) * t + (fine ? R.range(-0.7, 0.5) : 0); for (let y = y0; y < H.lake + top; y += fine ? 0.8 : 4) { const e = Math.min(H.lake + top, y + (fine ? 0.8 : 4)), j = fine ? R.range(-0.04, 0.04) : 0; stoneAt(M, R, (y + e) / 2); M.box(m[0], (y + e) / 2, m[1], L / k / 2, (e - y) / 2, 0.45 + j, wy, 0.9, 3 * (e < H.lake + top - 0.01)); } }
      if (zone) { const m = at((px + qx) / 2, (pz + qz) / 2); zone.box(m[0], m[1], L / 2, 0.47, wy, -1e9, H.lake + Math.min(h0, h1)); } } }
}

/* the camp's own ground: levelled for nothing, only kept clear of trees and rocks by being given to nobody (docs/devlog/3809.md says where) */
export const SPIRE_PART = {
  id: 'spire', order: 18,
  build(g, zone) {
    const make = (fine) => { const M = new Mesher(fine ? 38091 : 38092), R = rng('ironhaven:spire'), z = fine ? zone : null; M.surfAt = (p, s) => (s === SURF.ruin || s === SURF.block ? s + 0.45 * smooth(H.lake + 6, H.lake + 0.5, p.y) : s); walls(M, z, R, fine); dress(M, z, R, fine); if (fine) climb(M, zone, R); belfry(M, z, R, fine); bridge(M, z, R, fine); stumps(M, z, R, fine); return M.mesh('ironhaven:spire:' + (fine ? 'near' : 'far')); };
    const lod = nearFar(g, 'ironhaven:spire', [X, H.lake + 14, Z], make(true), make(false), 170);
    /* one who swims at the rubble is let out onto it at any water */
    zone.landings = [...(zone.landings || []), { x: W(9, 0, -2.7)[0], z: W(9, 0, -2.7)[2], r: 9 }];
    const [sx, sy, sz] = SPIRE.stone, Q = earnStone({ id: 'stone:spire', zone: 'ironhaven', x: sx, z: sz, y: sy, yaw: YAW + Math.PI / 2, move: 'uisce:sprint', parent: g, when: () => Spire.gathered(), then: () => Spire.woke() });
    rope(g, zone); drowned(g);
    Spire.lay(g, SPIRE, W, Q); return { lod, stone: Q };
  },
  jumps({ facing, leaper }) {
    const [sx, sy, sz] = W(-0.6, TOP, -2.2), c = SPIRE.camp, bare = () => { leaper(200); };
    return {
      spire: { name: 'The drowned spire, from the shore', what: 'A clear morning on the lake’s south-west shore, west of Ironhaven: out in the water, a leaning bell tower of a town that is under the lake. Swim out to it, climb out on the fallen stones at its foot, and find your way up. Something in the lake will notice. There is a stone at the top', hour: 9, zone: 'ironhaven', say: 'Swim out to the tower and climb it. The way in is over the fallen stones on this side.', at: facing(c.x + 6, c.z - 8, X, Z), setup: bare },
      'spire-stone': { name: 'The drowned spire, at the stone', what: 'The same clear morning in the belfry at the top of the drowned tower, the dead gathered in the water all round its foot. The stone is before you, and the broken bridge beyond it. Touch the stone, then hold Shift and run for the shore: down the bridge, off its end, and over the water', hour: 9, zone: 'ironhaven', say: 'Touch the stone (E). Then hold Shift and run: down the broken bridge, off its end, and over the water to the shore.', at: facing(sx, sz, SPIRE.stone[0], SPIRE.stone[2]), y: sy + 0.1, setup: () => { bare(); setFlag('spire:up'); } },
    };
  },
};

/* the rope from the ringers' floor: let down once, and after that it is the way up from the breach (the world remembers: 'spire:rope') */
function rope(g, zone) {
  const M = new Mesher(38093), top = W(3.75, 15.6, 2.6), R = rng('ironhaven:spire:rope'), low = W(3.1, 2.0, 2.4), hung = new THREE.Group();
  M.ink(0x7c6a48, SURF.cloth, 0.1); const a = W(3.4, 12.9, 0.42), n = 22; for (let i = 0; i < n; i++) { const p = (t) => { const v = 12.95 - t * 11, q = W(3.4, v, 0.42), k = Math.sin(t * 9) * 0.03; return [q[0] + k, q[1], q[2] + k]; }, A = p(i / n), B = p((i + 1) / n), e = 0.035; M.quad([A[0] - e, A[1], A[2]], [A[0] + e, A[1], A[2]], [B[0] + e, B[1], B[2]], [B[0] - e, B[1], B[2]]); M.quad([A[0] + e, A[1], A[2]], [A[0] - e, A[1], A[2]], [B[0] - e, B[1], B[2]], [B[0] + e, B[1], B[2]]); M.quad([A[0], A[1], A[2] - e], [A[0], A[1], A[2] + e], [B[0], B[1], B[2] + e], [B[0], B[1], B[2] - e]); M.quad([A[0], A[1], A[2] + e], [A[0], A[1], A[2] - e], [B[0], B[1], B[2] - e], [B[0], B[1], B[2] + e]); }
  const line = M.mesh('ironhaven:spire:rope'); hung.add(line); g.add(hung);
  const K = new Mesher(38094), c = W(3.4, 13, 1.1); K.ink(0x7c6a48, SURF.cloth, 0.12); for (let i = 0; i < 4; i++) K.drum(c[0], c[1] + i * 0.07, c[2], 0.34 - i * 0.03, 0.32 - i * 0.03, 0.08, 10, i === 3); const coil = K.mesh('ironhaven:spire:coil'); g.add(coil);
  coil.onBeforeRender = line.onBeforeRender = () => {}; const show = () => { const d = !!flag('spire:rope'); line.visible = d; coil.visible = !d; }; show(); G.on('flag', show); G.on('started', show); Spire.rope = show;
  const up = W(3.2, 13, 1.7), foot = W(3.4, 1.8, 0.4);
  addSpot({ id: 'spire:rope', zone: 'ironhaven', x: up[0], y: up[1], z: up[2], r: 1.7, label: 'Let the rope down', when: () => !flag('spire:rope'), act: () => { setFlag('spire:rope'); show(); say('rope_creak', G.player.pos, 0.9); } });
  addSpot({ id: 'spire:climb', zone: 'ironhaven', x: foot[0], y: foot[1], z: foot[2], r: 1.7, label: 'Climb the rope', when: () => !!flag('spire:rope'), act: (s, { fadeTo, after }) => { const p = G.player; G.control = false; say('rope_creak', p.pos, 0.9); fadeTo(1, 0.45); after(0.6, () => { p.pos.set(up[0], up[1] + 0.05, up[2]); p.vel.set(0, 0, 0); p.yaw = YAW + Math.PI / 2; say('rope_creak', p.pos, 0.6); fadeTo(0, 0.6); G.control = true; }); } });
}
