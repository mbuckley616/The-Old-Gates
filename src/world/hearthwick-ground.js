// Hearthwick's footing (Session 3509; Michael, 24 Dec 2026: "the buildings and the roads don't flow with the shape of
// the land that well / aren't terraced or cantelevered where they probably should be"). The town's own ground, shaped
// so that it carries the town, and the stone that holds it:
//   a pad    a level rectangle under a building or a quay. The land is brought to its level and eased back to the hill
//            over `ease` metres beyond its edge.
//   a way    a graded line (the road down to the ford and up again): the land within `flat` of it is brought to the
//            way's own height at that point along it.
// Where a pad or a way then stands higher or lower than the hill beside it, stone is drawn and made solid over the
// band the land eases across: a retaining wall with a flagged top below a terrace, a wall holding the bank back above
// a cutting. The land's grid is two metres, so the band is never left bare: the stone covers it.
// world/hearthwick.js says which pads and ways there are; this module knows nothing of houses.
import { smooth } from '../core/util.js';
import { SURF } from './kit.js';

export const PADS = [], WAYS = [];
const BOX = { x0: 180, x1: 480, z0: 270, z1: 480 };   /* nothing here reaches beyond it */
let raw0 = null, ready = false, making = false;

/* a pad: { id, x, z, hx, hz, yaw, y | core: [hx, hz] (its level is the highest the hill stood under that core), ease, wall }
   (`co`: where that core's middle is, from the pad's own, when the pad reaches further one way than the other)
   a way: { id, pts: [[x, z, y]] (y null: as the hill is there), flat, ease, wall (the lateral its stone begins at) } */
export function pad(p) { if (p.ease === undefined) p.ease = 2.4; p.yaw = p.yaw || 0; p.c = Math.cos(p.yaw); p.s = Math.sin(p.yaw); PADS.push(p); return p; }
export function way(w) { if (w.flat === undefined) w.flat = 3; if (w.ease === undefined) w.ease = 2; WAYS.push(w); return w; }

const local = (p, x, z) => { const dx = x - p.x, dz = z - p.z; return [dx * p.c - dz * p.s, dx * p.s + dz * p.c]; };
const world = (p, lx, lz) => [p.x + lx * p.c + lz * p.s, p.z - lx * p.s + lz * p.c];
export const padOut = (p, x, z) => { const [lx, lz] = local(p, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - p.hx), Math.max(0, Math.abs(lz) - p.hz)); };
/* the nearest point of a way: how far off it, its height there, and how far along */
export function wayAt(w, x, z) {
  let best = 1e9, y = 0, at = 0, run = 0; const P = w.pts;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez, len = Math.sqrt(L2);
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)), d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
    if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t; at = run + len * t; }
    run += len;
  }
  return { d: best, y, at };
}
/* the land `d` metres beyond a level's edge: within `ease` it comes up (or down) from the level to the hill, but no
   higher over the level than `cap`, which is as high as a wall is built; what is left of the hill's rise it gains over
   `bank` metres more, as a bank of grass above the wall */
function eased(h, y, d, ease, cap = 1e9, bank = 0) {
  if (d >= ease + bank) return h;
  const top = Math.min(h, y + cap);
  if (d < ease) return d <= 0 ? y : y + (top - y) * smooth(0, ease, d);
  return top + (h - top) * smooth(ease, ease + bank, d);
}
function prepare() {
  making = true;
  for (const p of PADS) if (p.y === undefined) { const [cx, cz] = p.core || [p.hx, p.hz]; let hi = -1e9; for (let a = -1; a <= 1; a += 0.5) for (let b = -1; b <= 1; b += 0.5) { const q = world(p, (p.co ? p.co[0] : 0) + a * cx, (p.co ? p.co[1] : 0) + b * cz); hi = Math.max(hi, raw0(q[0], q[1])); } p.y = hi; }
  for (const w of WAYS) { if (w.make) w.pts = w.make(raw0); for (const q of w.pts) if (q[2] == null) q[2] = raw0(q[0], q[1]); }
  making = false; ready = true;
}
/* the land with the town's footing in it */
export function shape(def) {
  raw0 = def.raw;
  def.raw = (x, z, far) => {
    let h = raw0(x, z, far); if (making || x < BOX.x0 || x > BOX.x1 || z < BOX.z0 || z > BOX.z1) return h;
    if (!ready) prepare();
    for (const w of WAYS) { if (x < w.x0 || x > w.x1 || z < w.z0 || z > w.z1) continue; const n = wayAt(w, x, z); h = eased(h, n.y, n.d - w.flat, w.ease, w.cap, w.bank); }
    for (const p of PADS) { if (Math.abs(x - p.x) > p.r || Math.abs(z - p.z) > p.r) continue; h = eased(h, p.y, padOut(p, x, z), p.ease, p.cap, p.bank); }
    return h;
  };
}
/* bounds, once every pad and way is listed (world/hearthwick.js calls it before the land is first asked) */
export function bound() {
  for (const p of PADS) p.r = Math.hypot(p.hx, p.hz) + p.ease + (p.bank || 0) + 1;
  for (const w of WAYS) if (w.pts) boundWay(w);
}
function boundWay(w) { const m = w.flat + w.ease + (w.bank || 0) + 1; w.x0 = Math.min(...w.pts.map((q) => q[0])) - m; w.x1 = Math.max(...w.pts.map((q) => q[0])) + m; w.z0 = Math.min(...w.pts.map((q) => q[1])) - m; w.z1 = Math.max(...w.pts.map((q) => q[1])) + m; }
export function boundMade(w, x0, x1, z0, z1) { const m = w.flat + w.ease + (w.bank || 0) + 1; w.x0 = x0 - m; w.x1 = x1 + m; w.z0 = z0 - m; w.z1 = z1 + m; }

/* ---- the stone ---- */
const STONE = 0xb3a78a, STONE_D = 0x8f8672, FLAG = 0x9d9480;
/* a face, whichever way its corners were given: turned so that it is seen from the side `want` points to */
export function face(M, a, b, c, d, want, k0 = 1, k1 = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const n = (uy * vz - uz * vy) * want[0] + (uz * vx - ux * vz) * want[1] + (ux * vy - uy * vx) * want[2];
  if (n >= 0) M.quad(a, b, c, d, k0, k0, k1, k1); else M.quad(a, d, c, b, k0, k1, k1, k0);
}
/* a block of masonry on four corners of plan: `A0`, `B0` the two ends of its face, `A1`, `B1` the same ends at its
   back; its foot and its top each given at the two ends. Drawn on all its faces under a coping course that stands a
   little proud of them, and solid, with a top to stand on */
const COPE = 0.16, PROUD = 0.07;
function hull(M, A0, A1, B0, B1, botA, botB, topA, topB, ink, surf, top, topSurf, k0 = 0.8) {
  const v = (q, y) => [q[0], y, q[1]], mx = (A0[0] + A1[0] + B0[0] + B1[0]) / 4, mz = (A0[1] + A1[1] + B0[1] + B1[1]) / 4;
  const out = (a, b) => { const x = (a[0] + b[0]) / 2 - mx, z = (a[1] + b[1]) / 2 - mz; return [x, 0, z]; };
  M.at(0, 0, 0).ink(ink, surf, 0.1);
  face(M, v(A0, botA), v(B0, botB), v(B0, topB), v(A0, topA), out(A0, B0), k0, 1);
  face(M, v(A1, botA), v(B1, botB), v(B1, topB), v(A1, topA), out(A1, B1), k0, 1);
  face(M, v(A0, botA), v(A1, botA), v(A1, topA), v(A0, topA), out(A0, A1), k0, 1);
  face(M, v(B0, botB), v(B1, botB), v(B1, topB), v(B0, topB), out(B0, B1), k0, 1);
  M.ink(top, topSurf, 0.08);
  face(M, v(A0, topA), v(B0, topB), v(B1, topB), v(A1, topA), [0, 1, 0]);
}
const grown = (pts, by) => { const mx = pts.reduce((a, q) => a + q[0], 0) / pts.length, mz = pts.reduce((a, q) => a + q[1], 0) / pts.length; return pts.map((q) => { const d = Math.hypot(q[0] - mx, q[1] - mz) || 1; return [q[0] + (q[0] - mx) / d * by, q[1] + (q[1] - mz) / d * by]; }); };
export function block(M, zone, A0, A1, B0, B1, botA, botB, topA, topB, o = {}) {
  const cope = o.cope === false ? 0 : COPE;
  hull(M, A0, A1, B0, B1, botA, botB, topA - cope, topB - cope, o.ink || STONE, o.surf === undefined ? SURF.stone : o.surf, FLAG, SURF.slab);
  if (cope) { const [a0, a1, b1, b0] = grown([A0, A1, B1, B0], PROUD * 1.4); hull(M, a0, a1, b0, b1, topA - cope, topB - cope, topA, topB, STONE_D, SURF.stone, o.top || FLAG, o.topSurf === undefined ? SURF.slab : o.topSurf, 0.92);
    M.ink(STONE_D, SURF.stone, 0.06); const v = (q, y) => [q[0], y, q[1]]; face(M, v(a0, topA - cope), v(b0, topB - cope), v(b1, topB - cope), v(a1, topA - cope), [0, -1, 0], 0.7, 0.7); }
  if (!zone || o.ghost) return;
  const ax = (A0[0] + A1[0]) / 2, az = (A0[1] + A1[1]) / 2, bx = (B0[0] + B1[0]) / 2, bz = (B0[1] + B1[1]) / 2, len = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / len, tz = (bz - az) / len;
  const cx = (ax + bx) / 2, cz = (az + bz) / 2, yaw = Math.atan2(-tz, tx), hx = len / 2, hz = (Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) + Math.hypot(B1[0] - B0[0], B1[1] - B0[1])) / 4;
  zone.box(cx, cz, hx, hz, yaw, Math.min(botA, botB) - 0.5, Math.min(topA, topB) - 0.04);
  zone.floor(cx, cz, hx, hz, yaw, topA === topB ? topA : (lx) => topA + (topB - topA) * (lx + hx) / (2 * hx));
}
/* a parapet: a low wall with a coping, on corners of its own */
function parapet(M, zone, A0, A1, B0, B1, topA, topB, tall = 0.95) {
  block(M, null, A0, A1, B0, B1, topA - 0.2, topB - 0.2, topA + tall, topB + tall, { top: STONE_D, topSurf: SURF.stone });
  const ax = (A0[0] + A1[0]) / 2, az = (A0[1] + A1[1]) / 2, bx = (B0[0] + B1[0]) / 2, bz = (B0[1] + B1[1]) / 2, len = Math.hypot(bx - ax, bz - az) || 1;
  zone.box((ax + bx) / 2, (az + bz) / 2, len / 2, 0.21, Math.atan2(-(bz - az) / len, (bx - ax) / len), Math.min(topA, topB) - 0.1, Math.max(topA, topB) + tall);
}
/* a wall that holds a bank has a level top, in courses: it steps, and never slants */
const course = (y) => Math.ceil((y + 0.1) / 0.45) * 0.45;
const inPad = (x, z, but, grow = 0.3) => PADS.some((p) => p !== but && padOut(p, x, z) < grow);
const onWay = (x, z, but) => WAYS.some((w) => w !== but && w.pts && wayAt(w, x, z).d < (w.wall || w.flat) - 0.2);
const KEEP = [];   /* places a wall is left open at: [x, z, r] */
export function gap(x, z, r) { KEEP.push([x, z, r]); }
const open = (x, z) => KEEP.some((g) => Math.hypot(x - g[0], z - g[1]) < g[2]);
let street = () => false;   /* where no pad's wall may stand: the street (world/hearthwick.js says where it runs) */
export function keepStreet(fn) { street = fn; }

/* the stone along a way: on each side, from its `wall` lateral to past where the land has eased back to the hill.
   Lower than the hill there: a wall that holds the bank, its top the hill's own height, a parapet toward the way where
   the fall is more than a stride. Higher: a wall under the way's own edge, flagged level with it. */
function planWay(hf, w, o = {}) {
  const step = o.step || 2.4, l0 = w.wall, l1 = w.flat + w.ease + 0.4, P = w.pts, made = [];
  /* a normal at each point of the line, shared by the stretches either side of it: the wall turns with the way and
     leaves no wedge open at a bend */
  const seg = P.slice(0, -1).map((a, i) => { const b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]; });
  const N = P.map((_, i) => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)], x = a[0] + b[0], z = a[1] + b[1], d = Math.hypot(x, z) || 1; return [x / d, z / d]; });
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n; k++) {
      const at = (t) => { const x = N[i][0] + (N[i + 1][0] - N[i][0]) * t, z = N[i][1] + (N[i + 1][1] - N[i][1]) * t, d = Math.hypot(x, z) || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, x / d, z / d]; };
      const [ax, az, ya, anx, anz] = at(k / n), [bx, bz, yb, bnx, bnz] = at((k + 1) / n);
      for (const side of [1, -1]) {
        const off = (x, z, nx, nz, l) => [x + nx * side * l, z + nz * side * l];
        const A0 = off(ax, az, anx, anz, l0), A1 = off(ax, az, anx, anz, l1), B0 = off(bx, bz, bnx, bnz, l0), B1 = off(bx, bz, bnx, bnz, l1);
        const mx = (A0[0] + A1[0] + B0[0] + B1[0]) / 4, mz = (A0[1] + A1[1] + B0[1] + B1[1]) / 4;
        if (inPad(mx, mz, null, 3.0) || onWay(mx, mz, w) || open(mx, mz)) continue;   /* near a pad, the pad's own walls */
        const ga = hf(...off(ax, az, anx, anz, l1 + 0.3)), gb = hf(...off(bx, bz, bnx, bnz, l1 + 0.3));
        const up = (ga - ya + gb - yb) / 2;
        if (up > 0.5) {
          const top = course(Math.max(ga, gb));
          made.push(['b', A0, A1, B0, B1, ya - 0.7, yb - 0.7, top, top]);
        } else if (up < -0.45) {
          /* the way stands over the hill: a wall at its edge in level runs, each as high as the way's upper end there */
          const top = Math.max(ya, yb) + 0.05, C0 = off(ax, az, anx, anz, w.flat), D0 = off(bx, bz, bnx, bnz, w.flat);
          made.push(['b', C0, A1, D0, B1, ga - 1.0, gb - 1.0, top, top]);
        }
      }
    }
  }
  return made;
}
/* the stone round a pad: each side in stretches; where the hill beyond the eased band is lower, a retaining wall under
   a flagged margin level with the pad; where it is higher, a wall that holds the bank, as high as the hill */
function planPad(hf, p, o = {}) {
  const step = o.step || 2.4, e = p.ease, in0 = o.inset === undefined ? 1.4 : o.inset, made = [];
  const sides = [[-p.hx - e, p.hz, p.hx + e, p.hz, 1], [p.hx + e, -p.hz, -p.hx - e, -p.hz, 1], [p.hx, p.hz, p.hx, -p.hz, 1], [-p.hx, -p.hz, -p.hx, p.hz, 1]];
  for (const [x0, z0, x1, z1] of sides) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, A = world(p, x0 + (x1 - x0) * t0, z0 + (z1 - z0) * t0), B = world(p, x0 + (x1 - x0) * t1, z0 + (z1 - z0) * t1);
      /* which side of this stretch is out: the one away from the pad's middle */
      const tx = (B[0] - A[0]) / (len / n), tz = (B[1] - A[1]) / (len / n), mx0 = (A[0] + B[0]) / 2, mz0 = (A[1] + B[1]) / 2;
      const side = ((-tz) * (mx0 - p.x) + tx * (mz0 - p.z)) > 0 ? 1 : -1, nx = -tz * side, nz = tx * side;
      const mx = mx0 + nx * e / 2, mz = mz0 + nz * e / 2;
      if (inPad(mx, mz, p, 0.4) || onWay(mx, mz, null) || open(mx, mz) || street(mx, mz)) continue;
      const ga = hf(A[0] + nx * (e + 0.7), A[1] + nz * (e + 0.7)), gb = hf(B[0] + nx * (e + 0.7), B[1] + nz * (e + 0.7)), up = (ga + gb) / 2 - p.y;
      const cor = (la, lb) => [[A[0] - tx * 0.02 + nx * la, A[1] - tz * 0.02 + nz * la], [A[0] - tx * 0.02 + nx * lb, A[1] - tz * 0.02 + nz * lb], [B[0] + tx * 0.02 + nx * la, B[1] + tz * 0.02 + nz * la], [B[0] + tx * 0.02 + nx * lb, B[1] + tz * 0.02 + nz * lb]];
      if (up < -(o.drop || 0.45)) {
        made.push(['b', ...cor(-in0, e + 0.35), ga - 1.0, gb - 1.0, p.y + 0.04, p.y + 0.04]);
        if (up < -1.2) { const g2 = Math.min(hf(A[0] + nx * (e + 1.7), A[1] + nz * (e + 1.7)), hf(B[0] + nx * (e + 1.7), B[1] + nz * (e + 1.7))), t = course(Math.max(ga, gb) + 0.25); if (t < p.y - 0.5) made.push(['b', ...cor(e + 0.3, e + 1.5), g2 - 1.0, g2 - 1.0, t, t]); }   /* a footing course at a tall wall's foot */
        if (up < -(o.rail || 1.5) && !o.noRail) made.push(['p', ...cor(e - 0.1, e + 0.32), p.y + 0.04, p.y + 0.04, 0.8]);
      } else if (up > (o.rise || 0.6)) {
        const top = course(Math.max(ga, gb));
        made.push(['b', ...cor(-0.5, e + 0.35), p.y - 0.7, p.y - 0.7, top, top]);
      }
    }
  }
  return made;
}
/* a straight flight of steps from a point at `y0` down along a heading to `y1`: treads of stone with a cheek wall each
   side, solid, the way a slope to walk and a block drawn for each tread */
export function steps(M, zone, x, z, yaw, wide, y0, y1, run) {
  const n = Math.max(2, Math.round((y0 - y1) / 0.19)), dx = -Math.sin(yaw), dz = -Math.cos(yaw), tread = run / n, rise = (y0 - y1) / n, hw = wide / 2;
  const ex = x + dx * run, ez = z + dz * run;
  const px = -dz, pz = dx, pt = (a, l) => [x + dx * a + px * l, z + dz * a + pz * l];
  for (let i = 0; i < n; i++) {
    const a = i * tread, top = y0 - (i + 1) * rise;
    block(M, null, pt(a, -hw), pt(a, hw), pt(a + tread, -hw), pt(a + tread, hw), y1 - 0.8, y1 - 0.8, top, top, { ink: STONE_D, top: FLAG, cope: false });
  }
  for (const s of [-1, 1]) block(M, zone, pt(0, s * hw), pt(0, s * (hw + 0.34)), pt(run, s * hw), pt(run, s * (hw + 0.34)), y1 - 0.9, y1 - 0.9, y0 + 0.32, y1 + 0.32, { top: STONE_D, topSurf: SURF.stone });
  zone.floor(x + dx * run / 2, z + dz * run / 2, run / 2, hw, Math.atan2(-dz, dx), (lx) => y0 + (y1 - y0) * (lx + run / 2) / run);
}

/* what stone the town's footing wants, worked out once from the land as it is defined (the same answer when the
   ground is painted and when the town is built): a list of blocks and parapets */
let PLAN = null;
export function plan(hf, opts = {}) {
  if (PLAN) return PLAN; if (!ready) prepare(); PLAN = [];
  for (const w of WAYS) if (w.wall !== undefined) PLAN.push(...planWay(hf, w, opts[w.id] || {}));
  for (const p of PADS) if (!p.bare) PLAN.push(...planPad(hf, p, opts[p.id] || {}));
  return PLAN;
}
export function raise(M, zone, list) { for (const [k, ...a] of list) if (k === 'b') block(M, zone, ...a); else parapet(M, zone, ...a); }
/* the ground under each block, as a four-cornered shape, for the paint: nothing grows up through the flags */
export function underfoot(list, by = 1.3) { return list.filter((r) => r[0] === 'b').map(([, A0, A1, B0, B1]) => grown([A0, A1, B1, B0], by)); }
