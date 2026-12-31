/* global THREE */
// The cliff stair (Session 3883; backlog 1.14, "a land worth leaving the road for"): in the far wood of the vale's north-east,
// where the north wall's cliff stands over the trees, about two hundred metres from anything to find or fight. Halfway up
// the wall a long ledge of grass runs along it, fifty metres over the wood, and nothing reached it. Somebody kept a watch
// there once, over the wood and the bay: a drystone hut against the upper rock, a beacon's iron basket at the lip, a hoist
// to haul up what they ate. The way up was a stair of timber pinned to the rock, six flights back and forth up the face.
// It is old: the lowest flight has lost its treads over a stretch and only the stringer by the rock is left to walk; the
// gallery along the face at the fourth turn has lost its planks over a gap that wants a running jump; here and there a
// tread is gone and a length of rail. From the top the glide goes out over the whole wood.
// Everything is laid by the rock as it is: each tread is set out from the face where it stands at the tread's height, so the
// stair follows the cliff's bends. No height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* World numbers, no frame of its own: the cliff runs east and west here, its face to the south. `x0`, `x1`: where flights
   one to four turn; `g0`, `g1`: flights five and six, west of them, past the gallery; `gap` the gallery's gap; `foot` the
   ground the stair rises from; `lip` where the top landing meets the ledge. `hut` on the ledge against the upper rock (its
   inside half sizes and the wall's thickness), `beacon` at the lip, `hoist` at the top of the stair. `from` where the jump-in
   stands, in the wood looking up */
export const CLIFFSTAIR = {
  id: 'cliffstair', reach: 3,
  x0: 834, x1: 850, g0: 820.4, g1: 836.4, turn: 2.4, gap: [825.2, 827.6],
  foot: [833.0, -406.6], lip: [819.2, -433.4],
  deep: 2.65,   /* how far out the gallery's planks reach from the rock edge: the fifth flight's rail stands a metre out from the rock at its foot, and this leaves about a metre and a half to walk beside it (Session 4130; his note) */
  wide: 1.1, run: 16, rise: 0.2,
  hut: { x: 830, z: -447.6, hx: 1.9, hz: 1.6, wall: 0.55, h: 2.3 },
  beacon: [843, -434.5], hoist: [815.6, -432.2],
  from: [841, -394],
};
const P = CLIFFSTAIR;

/* where the rock stands at height y along x: from the wood, walked north until the land is as high */
function faceZ(x, y) { let z = -406; while (z > -470 && Land.heightAt(x, z) < y) z -= 0.2; return z; }
/* the inner edge of a tread at (x, y): south of any rock within a stride of it that comes to within 0.6 m of its top */
/* the same from a point of the stair: where the rock is at height y north of z, or the ground straight under it */
function faceFrom(x, y, z) { if (Land.heightAt(x, z) >= y) return z; while (z > -470 && Land.heightAt(x, z) < y) z -= 0.2; return z; }
function edgeZ(x, y) { let z = -1e9; for (const dx of [-1, -0.5, 0, 0.5, 1]) z = Math.max(z, faceZ(x + dx, y - 0.6)); return z + 0.3; }

/* the plan: flights, landings and the gallery, each laid by the rock; worked out once, the first time it is asked (the
   vale's land must be the one loaded). `y0` the foot, `top` the ledge at the lip, `h` a flight's rise */
let PLAN = null;
export function stairPlan() {
  if (PLAN) return PLAN;
  const y0 = Land.heightAt(...P.foot) + 0.05;   /* the ground you step on from, at the first flight's west end */
  const top = Land.heightAt(...P.lip) + 0.08, h = (top - y0) / 6, n = Math.round(h / P.rise), rise = h / n, run = P.run / n, W = P.wide;
  const flights = [], landings = [];
  /* a flight from xa to xb (`s` the way it goes), ya to ya + h, straight in plan: each tread wants its inner edge out from
     the rock where it is, on the inner track at the foot and the outer at the head, so that two flights meet a landing side
     by side; the flight is the straight line that gives every tread at least that. `dir` its way in plan, `v` across it,
     away from the rock; `yaw` what turns a tread to it; each tread's `x`, `z` the inner edge at its middle */
  const flight = (k, xa, s, ya, from, to) => {
    const need = []; for (let i = 0; i < n; i++) { const x = xa + s * (i + 0.5) * run, y = ya + (i + 1) * rise; need.push(edgeZ(x, y) + 0.05 + 1.2 * (i + 0.5) / n); }
    /* and it leaves its landing from the inner track and comes to the next on the outer, wherever the rock pushes those out */
    /* (its slant is its own treads', so that pushing it out at a landing does not turn it, and so push the next one further) */
    const d = (i) => (i + 0.5) * run, b = (need[n - 1] - need[0]) / (d(n - 1) - d(0));
    if (from) need[0] = Math.max(need[0], from.z + 0.05); if (to && to.k !== 7) need[n - 1] = Math.max(need[n - 1], to.z + 1.25);
    let a = -1e9; for (let i = 0; i < n; i++) a = Math.max(a, need[i] - b * d(i));
    const T = []; for (let i = 0; i < n; i++) T.push({ x: xa + s * d(i), y: ya + (i + 1) * rise, z: a + b * d(i) });
    const l = Math.hypot(1, b), dir = [s / l, b / l], v = s > 0 ? [-b / l, 1 / l] : [b / l, 1 / l];
    const f = { k, xa, xb: xa + s * P.run, s, ya, yb: ya + h, T, W, dir, v, yaw: Math.atan2(-dir[1], dir[0]), step: run * l }; flights.push(f); return f;
  };
  /* a landing at the head of a flight: as wide as both tracks, `turn` long beyond the flight's end; `z` its inner edge, out
     from the rock along all its length; met to the flights that arrive at it and leave it, below */
  const landing = (k, x, s, y, long = P.turn) => { const xa = s > 0 ? x : x - long, xb = s > 0 ? x + long : x; let z = -1e9; for (let q = 0; q <= 4; q++) z = Math.max(z, edgeZ(xa + (xb - xa) * q / 4, y)); const L = { k, s, xa, xb, y, z, d: 2.3 }; landings.push(L); return L; };
  const L1 = landing(1, P.x1, 1, y0 + h), L2 = landing(2, P.x0, -1, y0 + 2 * h), L3 = landing(3, P.x1, 1, y0 + 3 * h), L4 = landing(4, P.x0, -1, y0 + 4 * h);
  const L5 = landing(5, P.g0, -1, y0 + 4 * h), L6 = landing(6, P.g1, 1, y0 + 5 * h), L7 = landing(7, P.g0, -1, top);
  /* the gallery: on along the face, level, from the fourth landing to the foot of the fifth flight; its planks gone over `gap` */
  const g = { y: L4.y, xa: P.g0, xb: P.x0 - P.turn, z: -1e9 }; for (let x = g.xa; x <= g.xb; x += 0.8) g.z = Math.max(g.z, edgeZ(x, g.y)); g.z += 0.05;
  /* laid again until it settles: a flight that leaves a landing may be pushed out by the rock further than the landing is, and the one
     that arrives must then come to it further out again, beside it */
  const lay = () => { flights.length = 0; flight(1, P.x0, 1, y0, null, L1); flight(2, P.x1, -1, L1.y, L1, L2); flight(3, P.x0, 1, L2.y, L2, L3); flight(4, P.x1, -1, L3.y, L3, L4); flight(5, P.g0, 1, L5.y, L5, L6); flight(6, P.g1, -1, L6.y, L6, L7); };
  for (let pass = 0, was = ''; pass < 24; pass++) {
    lay(); const F = flights, now = landings.map((L) => L.z.toFixed(3)).join() + g.z.toFixed(3); if (now === was) break; was = now;   /* until nothing moves: each landing waits on the flight above it */
    for (const [L, D] of [[L1, F[1]], [L2, F[2]], [L3, F[3]], [L5, F[4]], [L6, F[5]]]) L.z = Math.max(L.z, D.T[0].z - 0.05);
    L4.z = Math.max(L4.z, g.z - 0.05); L5.z = Math.max(L5.z, g.z - 0.05); g.z = Math.max(g.z, L4.z + 0.05, L5.z + 0.05);
  }
  lay();
  /* each landing reaches out to the inner edges of what arrives and leaves, and as far south as the one that arrives needs */
  const F = flights, ends = [[F[0], F[1]], [F[1], F[2]], [F[2], F[3]], [F[3], g], [g, F[4]], [F[4], F[5]], [F[5], null]];
  landings.forEach((L, i) => {
    const [A, D] = ends[i], za = A.T ? A.T[n - 1].z : A.z, zd = D ? (D.T ? D.T[0].z : D.z) : za;
    L.z = Math.max(L.z, Math.min(za, zd)); L.d = Math.max(2.3, Math.max(za, zd) + W - L.z + 0.05);
  });
  /* the landings at the gallery's two ends reach a little further out than its planks (Session 4130): the way past the fifth flight's rail is open from one to the other, and the
     end of a landing's rail stands clear of one walking the gallery's edge, whom it turned off the planks */
  for (const L of [L4, L5]) L.d = Math.max(L.d, g.z + P.deep + 0.45 - L.z);
  /* the top landing runs on north over the lip's rounded rock to where the ledge's grass is as high as it */
  { const L = landings[6], zb = L.z + L.d; let m = 1e9; for (let x = L.xa; x <= L.xb + 0.01; x += 0.6) m = Math.min(m, faceZ(x, top - 0.15)); L.z = Math.min(L.z, m - 0.3); L.d = zb - L.z; }
  PLAN = { y0, top, h, n, rise, run, flights, landings, gallery: g };
  return PLAN;
}

const WOOD = [0x6a5d4c, 0x625646, 0x73665a, 0x5b5043], GREYW = [0x857e72, 0x7b7469, 0x8e877a], DARKW = [0x4a4136, 0x433b31, 0x50463a];
const STONE = [0x8a8579, 0x7f7a6f, 0x938d80, 0x77726a], DARKS = [0x67625a, 0x5e5a53], IRON = [0x403d39, 0x37352f], TURF = [0x56603a, 0x4d5633];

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
/* a square beam from a to b (world points), `w` across: a post, a strut, a stringer, a rope. Drawn only */
function beam(M, a, b, w, seg = 4) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1, u = [ux / L, uy / L, uz / L];
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ring = (p) => Array.from({ length: seg }, (_, i) => { const t = (i + 0.5) / seg * 6.283, cs = Math.cos(t) * w * 0.7, sn = Math.sin(t) * w * 0.7; return [p[0] + v[0] * cs + nn[0] * sn, p[1] + v[1] * cs + nn[1] * sn, p[2] + v[2] * cs + nn[2] * sn]; });
  const A = ring(a), B = ring(b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; face(M, A[i], A[j], B[j], B[i], mid, 0.85, 1); }
  for (let i = 1; i < seg - 1; i++) { face(M, A[0], A[i], A[i + 1], null, b, 0.9, 0.9); face(M, B[0], B[i], B[i + 1], null, a, 0.9, 0.9); }
}

export function cliffPaint(g, { stroke, disc }) {
  disc(836, -414, 24, '#300000', 4);   /* no tree or strewn rock under the stair or against its foot */
  disc(841, -401, 7, '#500000', 2);    /* its foot worn */
  disc(P.hut.x, P.hut.z, 9, '#300000', 3); disc(P.hut.x, P.hut.z + 3.4, 3, '#500000', 1.5);   /* the ledge by the hut, and before its door */
  const way = [[841, -401], [846, -390], [860, -372], [890, -350]].map(([x, z]) => ({ x, z })); stroke(way, 2.2, '#400000', 2);   /* an old track out into the wood, grown over */
}

export function buildCliffStair(scene) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('cliffstair'), M = new Mesher(3883), S = stairPlan(), out = { plan: S };
  const wood = (k = WOOD) => M.ink(R.pick(k), SURF.wood, 0.1);
  const bx = (x, y, z, hx, hy, hz, yaw = 0, foot = 0.86) => { M.at(x, 0, z, yaw).box(0, y, 0, hx, hy, hz, 0, foot); M.at(0, 0, 0, 0); };
  /* a pin or a strut from a point down into the rock: to where the face is at that point's height less `drop` */
  const strut = (x, y, z, drop, w = 0.13) => { let yy = y - drop, zz = faceFrom(x, yy, z); if (zz === z) yy = Land.heightAt(x, z) - 0.15; else zz -= 0.25; wood(DARKW); beam(M, [x, y, z], [x, yy, zz], w); };
  const W = P.wide;

  /* ---- the flights: two stringers, a tread every `run`, a rail post every three, the rail along the outer side; a strut
     from the outer stringer down into the rock every six treads. Walked as a ramp through the treads' tops */
  for (const f of S.flights) {
    const T = f.T, n = T.length, hs = f.step / 2, [dx, dz] = f.dir, [vx, vz] = f.v;
    /* a point of tread t: `w` across it from the inner edge, `a` along the flight from its middle */
    const Q = (t, w, a = 0) => [t.x + dx * a + vx * w, t.z + dz * a + vz * w];
    const pt = (t, y, w, a = 0) => { const [x, z] = Q(t, w, a); return [x, y, z]; };
    /* what is gone: in the first flight, treads 9 to 19 and the outer stringer with them (the inner one is walked); here
       and there a single tread; the rail over some stretches */
    const bare = (i) => f.k === 1 && i >= 9 && i <= 19;
    const gone = (i) => !bare(i) && i > 1 && i < n - 2 && R() < 0.06;
    const railGone = new Set(); for (let i = 0; i < n; i++) if (bare(i) || (f.k === 5 && i > n * 0.3 && i < n * 0.55) || (f.k === 3 && i > n * 0.6 && i < n * 0.8)) railGone.add(i);
    for (let i = 0; i < n; i++) {
      const t = T[i];
      if (!bare(i) && !gone(i)) { const [x, z] = Q(t, W / 2); wood(R() < 0.25 ? GREYW : WOOD); bx(x, t.y - 0.04, z, hs - 0.02, 0.04, W / 2 - 0.02, f.yaw + R.range(-0.02, 0.02)); }
      else if (!bare(i) && R() < 0.5) { const [x, z] = Q(t, W * 0.3, -0.05); wood(GREYW); bx(x, t.y - 0.06, z, (hs - 0.02) * 0.9, 0.03, W * 0.28, f.yaw + R.range(-0.3, 0.3)); }   /* a tread split, half of it hanging */
      /* (where the fifth flight hangs low over the gallery its struts go from the inner stringer, by the rock, so none stands in the way there; Session 4130) */
      if (i % 6 === 2) { const [x, z] = Q(t, f.k === 5 && t.y - S.gallery.y < 2.5 ? 0.1 : W - 0.08); strut(x, t.y - 0.18, z, R.range(1.8, 2.6)); }
      if (i % 4 === 0) { const [x, z] = Q(t, 0.1); M.ink(R.pick(IRON), SURF.plain, 0.05); beam(M, [x, t.y - 0.16, z], [x, t.y - 0.2, faceFrom(x, t.y - 0.2, z) - 0.3], 0.06, 4); }   /* an iron pin under the inner stringer */
    }
    /* the stringers, from the first tread's back to the last one's front; the outer one broken off over the bare stretch */
    const sy = (t) => t.y - 0.14, a0 = T[0], a1 = T[n - 1];
    wood(DARKW); beam(M, pt(a0, sy(a0) - P.rise / 2, 0.1, -hs), pt(a1, sy(a1), 0.1, hs), 0.2);
    if (f.k === 1) { const b0 = T[8], b1 = T[20]; wood(DARKW); beam(M, pt(a0, sy(a0) - P.rise / 2, W - 0.1, -hs), pt(b0, sy(b0), W - 0.1, hs), 0.2); beam(M, pt(b1, sy(b1) - P.rise / 2, W - 0.1, -hs), pt(a1, sy(a1), W - 0.1, hs), 0.2);
      const [x, z] = Q(b1, W + 2.2, -4.5); beam(M, pt(b0, sy(b0), W - 0.1, hs), [x, H(x, z) + 0.15, z], 0.2); }   /* the fallen length, one end still at its bolt */
    else { wood(DARKW); beam(M, pt(a0, sy(a0) - P.rise / 2, W - 0.1, -hs), pt(a1, sy(a1), W - 0.1, hs), 0.2); }
    /* the rail: posts, and a rail between them where both stand */
    const posts = []; for (let i = 0; i < n; i += 3) posts.push(i); if (posts[posts.length - 1] !== n - 1) posts.push(n - 1);
    for (let q = 0; q < posts.length; q++) {
      const i = posts[q], t = T[i];
      if (railGone.has(i)) { if (R() < 0.4) { const [x, z] = Q(t, W - 0.05), [x2, z2] = Q(t, W + 0.25, R.range(-0.2, 0.2)); wood(DARKW); beam(M, [x, t.y - 0.2, z], [x2, t.y + 0.35, z2], 0.1); } continue; }
      wood(DARKW); beam(M, pt(t, t.y - 0.25, W - 0.05), pt(t, t.y + 1.0, W - 0.05), 0.11);
      const j = posts[q + 1]; if (j === undefined || railGone.has(j)) continue; const u = T[j];
      wood(GREYW); beam(M, pt(t, t.y + 0.98, W - 0.05), pt(u, u.y + 0.98, W - 0.05), 0.08);
      wood(GREYW); beam(M, pt(t, t.y + 0.5, W - 0.05), pt(u, u.y + 0.5, W - 0.05), 0.06);
      const [x1, z1] = Q(t, W), [x2, z2] = Q(u, W); Z.wall(x1, z1, x2, z2, 0.16, Math.min(t.y, u.y) - 0.3, Math.max(t.y, u.y) + 1.0);
    }
    /* what is walked: a ramp through the treads' tops, one for each run of treads alike; over the bare stretch, the inner
       stringer alone */
    const parts = []; for (let i = 0; i < n; i++) { const b = bare(i); if (parts.length && parts[parts.length - 1].b === b) parts[parts.length - 1].i1 = i; else parts.push({ b, i0: i, i1: i }); }
    for (const q of parts) {
      const a = T[q.i0], b = T[q.i1], c = q.b ? 0.12 : W / 2, [x0, z0] = Q(a, c, -hs), [x1, z1] = Q(b, c, hs), L = Math.hypot(x1 - x0, z1 - z0), ya = a.y - P.rise / 2, yb = b.y;
      Z.floor((x0 + x1) / 2, (z0 + z1) / 2, L / 2 + 0.03, q.b ? 0.13 : W / 2, f.yaw, (lx) => ya + (yb - ya) * (lx / L + 0.5));
    }
  }

  /* ---- the landings: planks on joists, struts under, a rail on the outer side and the far end */
  for (const L of S.landings) {
    const zf = L.z, zb = zf + L.d, len = L.xb - L.xa;
    for (let q = 0; q < Math.round(len / 0.3); q++) { const x = L.xa + (q + 0.5) * len / Math.round(len / 0.3); wood(R() < 0.3 ? GREYW : WOOD); bx(x, L.y - 0.04, (zf + zb) / 2, len / Math.round(len / 0.3) / 2 - 0.015, 0.04, L.d / 2, R.range(-0.015, 0.015)); }
    for (const z of [zf + 0.15, zb - 0.15]) { wood(DARKW); beam(M, [L.xa, L.y - 0.16, z], [L.xb, L.y - 0.16, z], 0.18); }
    for (const x of [L.xa + 0.2, L.xb - 0.2]) strut(x, L.y - 0.2, zb - 0.15, 2.4, 0.15);
    Z.floor((L.xa + L.xb) / 2, (zf + zb) / 2, len / 2 + 0.02, L.d / 2, 0, L.y);
    if (L.k === 7) continue;   /* the top: open onto the ledge */
    const end = L.k === 5 ? L.xa : L.s > 0 ? L.xb : L.xa, far = L.k === 4;   /* the gallery runs on from the fourth landing's far end: no rail there */
    for (const [x, z] of [[L.xa, zb], [L.xb, zb], ...(far ? [] : [[end, zf + 0.1]])]) { wood(DARKW); beam(M, [x, L.y - 0.2, z - 0.05], [x, L.y + 1.0, z - 0.05], 0.12); }
    wood(GREYW); beam(M, [L.xa, L.y + 0.98, zb - 0.05], [L.xb, L.y + 0.98, zb - 0.05], 0.08); Z.wall(L.xa, zb, L.xb, zb, 0.16, L.y - 0.3, L.y + 1.0);
    if (!far) { wood(GREYW); beam(M, [end, L.y + 0.98, zf + 0.1], [end, L.y + 0.98, zb - 0.05], 0.08); Z.wall(end, zf, end, zb, 0.16, L.y - 0.3, L.y + 1.0); }
  }

  /* ---- the gallery: planks laid across two joists on iron pins, level along the face from the fourth landing to the foot
     of the fifth flight; over `gap` the planks are gone and the joists broken off short, one end of each hanging */
  {
    const G = S.gallery, zf = G.z, d = P.deep, zb = zf + d, [ga, gb] = P.gap;
    for (let x = G.xa + 0.15; x < G.xb - 0.1; x += 0.3) { if (x > ga && x < gb) continue; wood(R() < 0.3 ? GREYW : WOOD); bx(x, G.y - 0.04, zf + d / 2, 0.135, 0.04, d / 2 - (R() < 0.1 ? 0.25 : 0), R.range(-0.03, 0.03)); }
    for (const z of [zf + 0.12, zb - 0.12]) { wood(DARKW); beam(M, [G.xa, G.y - 0.15, z], [ga + 0.3, G.y - 0.15, z], 0.17); beam(M, [gb - 0.25, G.y - 0.15, z], [G.xb, G.y - 0.15, z], 0.17); }
    { wood(DARKW); beam(M, [ga + 0.3, G.y - 0.15, zb - 0.12], [ga + 0.9, G.y - 1.3, zb - 0.02], 0.17); M.ink(R.pick(IRON), SURF.plain, 0.05); beam(M, [gb - 0.4, G.y - 0.18, zf - 0.2], [gb - 0.4, G.y - 0.2, zf + 0.25], 0.06); }
    for (let x = G.xa + 0.6; x < G.xb; x += 1.6) { if (x > ga - 0.3 && x < gb + 0.3) continue; M.ink(R.pick(IRON), SURF.plain, 0.05); beam(M, [x, G.y - 0.18, faceFrom(x, G.y - 0.2, zf) - 0.3], [x, G.y - 0.18, zb], 0.07, 4); strut(x, G.y - 0.25, zb - 0.1, 2.4, 0.11); }
    /* a rope rail, pinned to the rock at shoulder height, sagging; broken over the gap */
    M.ink(0x7d7058, SURF.plain, 0.05);
    for (const [a, b] of [[G.xa, ga], [gb, G.xb]]) { const k = 6; for (let q = 0; q < k; q++) { const x0 = a + (b - a) * q / k, x1 = a + (b - a) * (q + 1) / k, s0 = Math.sin(Math.PI * q / k) * 0.25, s1 = Math.sin(Math.PI * (q + 1) / k) * 0.25; beam(M, [x0, G.y + 1.25 - s0, zf - 0.05], [x1, G.y + 1.25 - s1, zf - 0.05], 0.035, 3); } }
    beam(M, [ga, G.y + 1.25, zf - 0.05], [ga + 0.3, G.y - 0.6, zf + 0.1], 0.035, 3); beam(M, [gb, G.y + 1.25, zf - 0.05], [gb - 0.2, G.y + 0.1, zf + 0.05], 0.035, 3);
    for (const [a, b] of [[G.xa, ga], [gb, G.xb]]) Z.floor((a + b) / 2, zf + d / 2, (b - a) / 2, d / 2, 0, G.y);
    out.gap = [ga, gb]; out.gallery = G;
  }

  /* ---- at the foot: the first flight's lowest treads fallen into a heap against the rock, boards strewn in the wood */
  {
    const f = S.flights[0];
    for (let i = 0; i < 26; i++) { const x = R.range(f.xa - 2, f.xa + 9), z = R.range(f.T[0].z + 0.6, f.T[0].z + 6), y = H(x, z); wood(R() < 0.5 ? GREYW : WOOD); bx(x, y + R.range(0.03, 0.25), z, R.range(0.5, 1.2), 0.025, 0.14, R.range(-1.6, 1.6)); }
    for (let i = 0; i < 4; i++) { const x = R.range(f.xa + 2, f.xa + 12), z = f.T[0].z + R.range(2.5, 5), y = H(x, z); wood(DARKW); beam(M, [x, y + 0.1, z], [x + R.range(-2.5, 2.5), y + R.range(0.2, 0.8), z + R.range(-1, 1)], 0.17); }
  }

  /* ---- on the ledge: the watchers' hut, drystone against the upper rock, its door to the south; its roof of slabs on
     timbers fallen in over the front half; inside, a cot's frame and the chest at the back */
  {
    const U = P.hut, ix0 = U.x - U.hx, ix1 = U.x + U.hx, iz0 = U.z - U.hz, iz1 = U.z + U.hz, t = U.wall;
    let B = -1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) B = Math.max(B, H(ix0 - t + (ix1 - ix0 + 2 * t) * i / 6, iz0 + (iz1 - iz0 + t) * j / 6)); B += 0.02;
    const stoneW = (xa, xb, za, zb, y0, y1) => {
      /* a wall in courses of rough stones */
      const along = Math.abs(xb - xa) > Math.abs(zb - za), L = along ? xb - xa : zb - za, th = along ? zb - za : xb - xa;
      /* (each stone its own size, set in or out a little and tipped; the top course broken) */
      for (let y = y0; y < y1 - 0.05; y += 0.27) { let s = R.range(0, 0.3); while (s < L - 0.05) { const l = Math.min(L - s, R.range(0.25, 0.65)), hy = Math.min(0.27, y1 - y) / 2 * R.range(0.75, 1.05), lift = R.range(-0.02, 0.03), out = R.range(-0.05, 0.06), tip = R.range(-0.08, 0.08);
        if (y > y1 - 0.35 && R() < 0.3) { s += l; continue; }
        M.ink(R.pick(y > y1 - 0.6 || R() < 0.25 ? DARKS : STONE), SURF.stone, 0.16); if (along) bx(xa + s + l / 2, B + y + hy + lift, (za + zb) / 2 + out * Math.sign(zb - za || 1), l / 2 - 0.025, hy, th / 2 + R.range(-0.04, 0.04), tip); else bx((xa + xb) / 2 + out, B + y + hy + lift, za + s + l / 2, th / 2 + R.range(-0.04, 0.04), hy, l / 2 - 0.025, tip); s += l; } }
      Z.box((xa + xb) / 2, (za + zb) / 2, Math.abs(xb - xa) / 2, Math.abs(zb - za) / 2, 0, B - 0.5, B + y1);
    };
    const top = U.h, door = 0.55;
    stoneW(ix0 - t, ix1 + t, iz0 - t, iz0, -0.4, top);                      /* the back, against the rock */
    stoneW(ix0 - t, ix0, iz0, iz1 + t, -0.4, top - 0.2);                    /* the west side */
    stoneW(ix1, ix1 + t, iz0, iz1 + t, -0.4, top - 0.5);                    /* the east side, its top fallen */
    stoneW(ix0, U.x - door, iz1, iz1 + t, -0.4, top - 0.3);                /* the front, either side of the door */
    stoneW(U.x + door, ix1, iz1, iz1 + t, -0.4, top - 0.7);
    /* the lintel over the door, and a step */
    M.ink(R.pick(DARKS), SURF.stone, 0.08); bx(U.x, B + 1.95, iz1 + t / 2, door + 0.35, 0.12, t / 2 + 0.02); Z.box(U.x, iz1 + t / 2, door + 0.35, t / 2, 0, B + 1.83, B + 2.1);
    /* the roof over the back half: three timbers from the back wall to the west side, slabs and turf on them; the front half
       fallen in, its timbers and slabs on the floor */
    const rz = U.z - 0.2;
    for (const x of [ix0 + 0.4, U.x, ix1 - 0.4]) { wood(DARKW); beam(M, [x, B + top - 0.1, iz0 - t * 0.5], [x, B + top - 0.25, rz + 0.3], 0.16); }
    for (let x = ix0 - t * 0.6; x < ix1 + t * 0.6; x += 0.5) { M.ink(R.pick(DARKS), SURF.stone, 0.1); bx(x + 0.25, B + top + 0.02, (iz0 - t + rz + 0.3) / 2, 0.26, 0.06, (rz + 0.3 - iz0 + t) / 2, R.range(-0.04, 0.04)); M.ink(R.pick(TURF), SURF.plain, 0.1); bx(x + 0.25, B + top + 0.14, (iz0 - t + rz) / 2, 0.25, 0.07, (rz - iz0 + t) / 2 - 0.05); }
    Z.box(U.x, (iz0 - t + rz + 0.3) / 2, U.hx + t, (rz + 0.3 - iz0 + t) / 2, 0, B + top - 0.12, B + top + 0.25);
    for (const [x, z, yaw] of [[U.x - 0.8, iz1 - 0.6, 0.4], [U.x + 0.9, iz1 - 0.3, -0.2]]) { wood(DARKW); beam(M, [x - 0.9 * Math.cos(yaw), B + 0.1, z + 0.9 * Math.sin(yaw)], [x + 0.9 * Math.cos(yaw), B + 0.55, z - 0.9 * Math.sin(yaw)], 0.15); }
    for (let i = 0; i < 6; i++) { M.ink(R.pick(DARKS), SURF.stone, 0.1); bx(R.range(ix0 + 0.3, ix1 - 0.3), B + 0.07, R.range(U.z + 0.4, iz1 - 0.2), R.range(0.2, 0.3), 0.06, R.range(0.2, 0.4), R.range(0, 3)); }
    /* a cot's frame along the west wall, and a broken stool */
    wood(DARKW); bx(ix0 + 0.45, B + 0.3, U.z - 0.3, 0.38, 0.05, 0.95); for (const dz of [-0.85, 0.55]) bx(ix0 + 0.45, B + 0.14, U.z - 0.3 + dz, 0.36, 0.14, 0.04);
    Z.box(ix0 + 0.45, U.z - 0.3, 0.4, 0.95, 0, B - 0.1, B + 0.36);
    wood(); bx(ix1 - 0.5, B + 0.12, iz1 - 0.5, 0.2, 0.03, 0.2, 0.5);
    const cx = ix1 - 0.75, cz = iz0 + 0.55, tx = U.x, tz = iz1 + 1;
    out.chest = { id: P.id, x: cx, z: cz, y: B, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };
    out.hutBase = B;
  }

  /* ---- the beacon at the lip: a pillar of stones with an iron basket on it, cold, a few charred ends in it */
  {
    const [x, z] = P.beacon, y = H(x, z);
    for (let k = 0; k < 6; k++) { M.ink(R.pick(STONE), SURF.stone, 0.12); bx(x + R.range(-0.04, 0.04), y + 0.14 + k * 0.26, z, 0.42 - k * 0.02, 0.13, 0.42 - k * 0.02, R.range(-0.2, 0.2)); }
    Z.circle(x, z, 0.45, y - 0.3, y + 1.7);
    M.ink(R.pick(IRON), SURF.plain, 0.05);
    const bt = y + 1.62; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; beam(M, [x + Math.cos(a) * 0.18, bt, z + Math.sin(a) * 0.18], [x + Math.cos(a) * 0.48, bt + 0.6, z + Math.sin(a) * 0.48], 0.035, 3); }
    for (const r of [0.28, 0.48]) for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.283, a1 = (i + 1) / 8 * 6.283, yy = bt + (r - 0.18) * 2; beam(M, [x + Math.cos(a0) * r, yy, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, yy, z + Math.sin(a1) * r], 0.03, 3); }
    M.ink(0x2a2622, SURF.wood, 0.1); for (let i = 0; i < 4; i++) bx(x + R.range(-0.12, 0.12), bt + 0.1, z + R.range(-0.12, 0.12), 0.22, 0.04, 0.04, R.range(0, 3));
  }

  /* ---- the hoist at the head of the stair: a post and a jib out over the lip, the windlass by it; its rope hangs from the
     jib's end down the face and is broken off twenty metres down */
  {
    const [x, z] = P.hoist, y = H(x, z);
    wood(DARKW); beam(M, [x, y - 0.4, z - 0.8], [x, y + 3.2, z - 0.8], 0.24);
    const jib = [x + 0.2, y + 3.0, z + 2.4]; beam(M, [x, y + 3.1, z - 1.1], jib, 0.17); beam(M, [x, y + 1.3, z - 0.8], [x + 0.1, y + 2.9, z + 1.3], 0.13);
    Z.circle(x, z - 0.8, 0.2, y - 0.4, y + 3.2);
    M.ink(R.pick(IRON), SURF.plain, 0.05).at(jib[0], jib[1] - 0.15, jib[2], 0).drum(0, -0.1, 0, 0.14, 0.14, 0.08, 8, true); M.at(0, 0, 0, 0);
    /* the windlass: two posts, a drum with the rope's end wound on it, a crank */
    for (const dx of [-0.7, 0.7]) { wood(DARKW); beam(M, [x - 1.6 + dx, y - 0.2, z - 2], [x - 1.6 + dx, y + 0.9, z - 2], 0.14); }
    wood(); M.at(x - 1.6, y + 0.8, z - 2, Math.PI / 2).drum(0, -0.65, 0, 0.17, 0.17, 1.3, 9, true); M.at(0, 0, 0, 0);
    M.ink(R.pick(IRON), SURF.plain, 0.05); beam(M, [x - 2.4, y + 0.8, z - 2], [x - 2.4, y + 0.45, z - 2.2], 0.04, 3);
    Z.box(x - 1.6, z - 2, 0.85, 0.25, 0, y - 0.3, y + 1.0);
    M.ink(0x7a6c55, SURF.plain, 0.05);
    const yEnd = y + 3.0 - 22; let p = [jib[0], jib[1] - 0.25, jib[2]];
    for (let k = 1; k <= 10; k++) { const yy = jib[1] - 0.25 - (jib[1] - 0.25 - yEnd) * k / 10, q = [jib[0] + Math.sin(k * 0.9) * 0.04, yy, Math.max(jib[2], faceZ(jib[0], yy) + 0.25)]; beam(M, p, q, 0.035, 3); p = q; }
    beam(M, p, [p[0] + 0.05, p[1] - 0.35, p[2] + 0.04], 0.05, 3);   /* the frayed end */
  }

  const mesh = M.mesh('cliffstair'); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, ...out };
}
