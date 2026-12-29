// The hamlet where the river meets the bay (Session 3362, moved there in 3366; backlog 1.14): its jetty, its net shed and its boats, tied, drawn up
// and out on the water. Where each thing stands is `HAMLET` and `BOATS` (world/layout.js); its houses are `HOUSES`, raised
// by `buildVale`'s own `house` and handed in here. North is -z; a boat in its own frame lies along z, its bow to -z.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { HAMLET, BOATS, HOUSES, jettyAt } from './layout.js';
import { rng } from '../core/util.js';

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);
const WOOD = 0x6a4c32, WOOD2 = 0x5e4430, WOODD = 0x3e2c1e, TAR = 0x2a231c, SAIL = 0xc4b898, ROPE = 0x8a7a58, IRON = 0x2c2c30;

/* A boat's shape: `len` long and a little over a quarter of that across, pointed at both ends as the Gatelands' fishing
   boats are drawn (OG-004, board J1), its sides in three strakes (the top one painted `band`, the bottom one tarred), a
   mast stepped a third back from the bow. Its sheer is `rim` over the water amidships, rising to the stem and the stern */
export const HULL = { beam: 0.29, rim: 0.72, keel: -0.42, rise: 0.5, floor: 0.12, mast: 0.78 };
const hb = (o, t) => o.len * HULL.beam / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.62);
const sheer = (t) => HULL.rim + HULL.rise * Math.pow(Math.abs(t), 3.5) * (t < 0 ? 1.15 : 1);
const keel = (t) => HULL.keel + (sheer(t) - HULL.keel) * Math.pow(Math.abs(t), 7);

/* a thin line from a to b (a rope, a spar): two strips crossed along it */
export function line(M, a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
  let u = [-d[2], 0, d[0]]; const ul = Math.hypot(u[0], u[2]); u = ul < 0.2 ? [1, 0, 0] : [u[0] / ul, 0, u[2] / ul];
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];   /* square to the line and to u */
  for (const w0 of [u, v]) {
    const w = w0.map((q) => q * r), A = [a[0] - w[0], a[1] - w[1], a[2] - w[2]], B = [b[0] - w[0], b[1] - w[1], b[2] - w[2]], C = [b[0] + w[0], b[1] + w[1], b[2] + w[2]], D = [a[0] + w[0], a[1] + w[1], a[2] + w[2]];
    M.quad(A, B, C, D).quad(D, C, B, A);
  }
}
/* the yard and the sail are braced round the mast (at `mz`) a little off square, as they are drawn sailing (OG-004) */
const BRACE = 0.5;
const brace = (mz) => (p) => { const c = Math.cos(BRACE), s = Math.sin(BRACE), dz = p[2] - mz; return [p[0] * c - dz * s, p[1], mz + p[0] * s + dz * c]; };
/* a face whose front is the side away from `ref` (or toward it, with `inward`), whatever order its corners come in */
function face(M, a, b, c, d, ref, inward, k = 1) {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];   /* across its diagonals: sound when two corners are one */
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
  const out = nx * mx + ny * my + nz * mz > 0, same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-4;
  /* at the stem and the stern a strake closes to a point: a face with two corners in one is a triangle (as a quad its
     normal was none, and drew black with a white rim in the bloom) */
  if (same(a, d) && same(b, c)) return;
  const f = out !== !!inward;
  if (same(a, d)) { if (f) M.tri(a, b, c, k, k, k); else M.tri(c, b, a, k, k, k); }
  else if (same(b, c)) { if (f) M.tri(a, b, d, k, k, k); else M.tri(d, b, a, k, k, k); }
  else if (same(a, b)) { if (f) M.tri(a, c, d, k, k, k); else M.tri(d, c, a, k, k, k); }
  else if (same(c, d)) { if (f) M.tri(a, b, c, k, k, k); else M.tri(c, b, a, k, k, k); }
  else if (f) M.quad(a, b, c, d, k, k, k, k); else M.quad(d, c, b, a, k, k, k, k);
}

/* A boat into `M`, whose frame is already set where it lies (`M.at`). `o.over` lays it keel up on trestles, as one is
   drawn up for the winter; `o.bare` leaves the sail off the yard (one set is a mesh of its own: `sail`) */
export function boat(M, o, R) {
  const n = 12, L = o.len / 2, flip = o.over ? (p) => [-p[0], 1.55 - p[1], p[2]] : (p) => p;
  const sec = (t, s, inset = 0) => {
    const b = Math.max(0, hb(o, t) - inset), sh = sheer(t) - inset * 0.3, k = keel(t) + inset, z = t * L;
    return [[s * b, sh, z], [s * b * 0.97, sh - 0.36 * (sh - k), z], [s * b * 0.7, k + 0.2 * (sh - k), z], [0, k, z]].map(flip);
  };
  const axis = (t) => flip([0, (sheer(t) + keel(t)) / 2, t * L]);
  const cols = [o.band, R.pick([WOOD, WOOD2]), TAR];
  for (let i = 0; i < n; i++) {
    const t0 = -1 + 2 * i / n, t1 = -1 + 2 * (i + 1) / n, ref = axis((t0 + t1) / 2);
    for (const s of [-1, 1]) {
      const A = sec(t0, s), B = sec(t1, s), Ai = sec(t0, s, 0.07), Bi = sec(t1, s, 0.07);
      for (let j = 0; j < 3; j++) {
        M.ink(cols[j], SURF.wood, 0.1); face(M, A[j], B[j], B[j + 1], A[j + 1], ref, false);
        M.ink(j ? WOODD : 0x4c3826, SURF.wood, 0.08); face(M, Ai[j], Bi[j], Bi[j + 1], Ai[j + 1], ref, true, 0.8);
      }
      M.ink(WOODD, SURF.wood, 0.06); face(M, A[0], B[0], Bi[0], Ai[0], [ref[0], ref[1] - (o.over ? -3 : 3), ref[2]], false); /* the gunwale's top */
    }
  }
  if (o.over) {
    /* on two trestles, its keel up */
    for (const z of [-L * 0.45, L * 0.45]) { M.ink(WOODD, SURF.wood, 0.08).box(0, 0.4, z, hb(o, 0) * 1.05, 0.06, 0.08); for (const s of [-1, 1]) M.box(s * hb(o, 0) * 0.9, 0.2, z, 0.06, 0.2, 0.07); }
    return;
  }
  /* inside: the floorboards, three thwarts, the stem and stern posts, the rudder; the mast with its yard */
  const fy = HULL.floor, fw = hb(o, 0) * 0.62;
  M.ink(WOOD2, SURF.wood, 0.12); for (let i = -3; i <= 3; i++) M.box(i * fw / 3.5, fy, 0, fw / 7.4, 0.025, L * 0.55);
  for (const t of [-0.42, 0.05, 0.5]) M.ink(WOOD, SURF.wood, 0.1).box(0, sheer(t) - 0.22, t * L, hb(o, t) - 0.07, 0.035, 0.16);
  M.ink(WOODD, SURF.wood).box(0, sheer(-1) + 0.12, -L - 0.02, 0.06, 0.2, 0.08).box(0, sheer(1) + 0.08, L + 0.02, 0.06, 0.15, 0.08);
  M.ink(WOODD, SURF.wood).box(0, (sheer(1) - 0.55) / 2, L + 0.06, 0.04, (sheer(1) + 0.55) / 2, 0.2).box(0, sheer(1) - 0.05, L - 0.35, 0.03, 0.03, 0.45);   /* the rudder on the sternpost, and its tiller */
  if (o.row) { for (const s of [-1, 1]) M.ink(0x8a6a46, SURF.wood, 0.06).log(s * hb(o, 0) * 1.25, sheer(0) + 0.02, -0.25, 0.03, 1.5, 5, s * 0.16).box(s * hb(o, 0) * 2.5, sheer(0) + 0.02, -0.25 - 0.26, 0.42, 0.012, 0.08, s * 0.16); return null; }   /* a ship's boat, for oars alone (world/sinking.js; Session 3973) */
  const mz = -L * (1 - HULL.mast * 0.95) , mh = o.len * 0.82;
  M.ink(0x5a4632, SURF.wood, 0.06).drum(0, fy, mz, 0.09, 0.06, mh, 6, true);
  /* the yard, slung a little aslant, and on it the sail furled; or, set, the sail hangs from it */
  /* the yard across the boat, slung aslant as a lug's is, the sail furled along it; a stay to the stem and two to the sides */
  const yl = o.len * 0.28, yy = mh * 0.9, sx = Math.sin(0.12), br = brace(mz);
  if (o.norig) return { yard: yy, mast: mz, yl };   /* a bare mast: no yard, no stays (the big boat on Redmouth's shore: world/redmouth.js) */
  M.ink(WOODD, SURF.wood); line(M, br([-yl, yy - yl * sx, mz - 0.1]), br([yl, yy + yl * sx, mz - 0.1]), 0.045);
  if (!o.bare) { M.ink(SAIL, SURF.cloth, 0.06); line(M, br([-yl * 0.85, yy - yl * 0.85 * sx - 0.1, mz - 0.1]), br([yl * 0.85, yy + yl * 0.85 * sx - 0.1, mz - 0.1]), 0.075); }
  M.ink(ROPE, 0, 0.05); line(M, [0, mh, mz], [0, sheer(-1) + 0.2, -L], 0.012);
  for (const s of [-1, 1]) line(M, [0, mh * 0.85, mz], [s * hb(o, (mz + 0.5) / L), sheer(0), mz + 0.5], 0.01);
  if (o.oars) M.ink(0x7a5a3a, SURF.wood).log(0.15, sheer(0) - 0.1, 0, 0.035, o.len * 0.32, 5, Math.PI / 2 - 0.08).log(-0.2, sheer(0) - 0.12, 0.3, 0.035, o.len * 0.32, 5, Math.PI / 2 + 0.06);
  if (o.gear) { /* a creel and a coil of rope in the bottom */
    M.ink(0x6a5a3a, SURF.thatch, 0.1).drum(0.25, fy, L * 0.3, 0.3, 0.25, 0.4, 8, true); M.ink(ROPE, 0, 0.1).drum(-0.3, fy, L * 0.55, 0.22, 0.2, 0.1, 8, true);
  }
  return { yard: yy, mast: mz, yl };
}
/* the sail set, as its own mesh, so a boat at anchor can lie with it furled (`Boats`) */
export function sail(M, o, at) {
  const { yard: yy, mast: mz, yl } = at, sx = Math.sin(0.12), lo = sheer(0) + 0.45, belly = -0.6, z0 = mz - 0.16;   /* bellied forward: the wind is behind it */
  const top = [[-yl * 0.95, yy - yl * 0.95 * sx, z0], [yl * 0.95, yy + yl * 0.95 * sx, z0]], bot = [[-yl * 0.85, lo, z0 + 0.5], [yl * 0.9, lo + 0.1, z0 + 0.5]];
  const mid = (p, q, b) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + b];
  const tm = mid(top[0], top[1], belly * 0.3), bm = mid(bot[0], bot[1], belly), lm = mid(top[0], bot[0], belly * 0.6), rm = mid(top[1], bot[1], belly * 0.6), c = mid(lm, rm, belly * 0.6);
  M.ink(SAIL, SURF.cloth, 0.05);
  const b = brace(mz), [T0, T1, B0, B1, TM, BM, LM, RM, CC] = [top[0], top[1], bot[0], bot[1], tm, bm, lm, rm, c].map(b);
  M.cloth(T0, TM, CC, LM, 0.2).cloth(TM, T1, RM, CC, 0.2).cloth(LM, CC, BM, B0, 0.5).cloth(CC, RM, B1, BM, 0.5);
  M.ink(WOODD, SURF.wood); line(M, b([-yl * 0.85, lo, z0 + 0.5]), b([yl * 0.9, lo + 0.1, z0 + 0.5]), 0.035);
}

// a barrel and a crate standing at a height (the jetty's boards)
const barrel = (M, x, y, z, s = 1) => { M.at(x, y, z).ink(0x6a4a2e, SURF.wood).drum(0, 0, 0, 0.34 * s, 0.38 * s, 0.45 * s, 9, false).drum(0, 0.45 * s, 0, 0.38 * s, 0.33 * s, 0.45 * s, 9, true); M.ink(IRON).drum(0, 0.2 * s, 0, 0.385 * s, 0.39 * s, 0.05, 9, false).drum(0, 0.66 * s, 0, 0.385 * s, 0.375 * s, 0.05, 9, false); Z.circle(x, z, 0.4 * s, y - 0.2, y + 0.95 * s); };
const crate = (M, x, y, z, s, yaw) => { M.at(x, y, z, yaw).ink(0x6a4a2e, SURF.wood).box(0, s, 0, s, s, s); M.ink(WOODD, SURF.wood).box(0, s * 2, 0, s * 1.03, 0.03, s * 1.03); Z.box(x, z, s, s, yaw, y - 0.2, y + s * 2); };
const creel = (M, x, y, z, yaw) => { M.at(x, y, z, yaw).ink(0x6a5a3a, SURF.thatch, 0.1).box(0, 0.22, 0, 0.42, 0.22, 0.3).ink(WOODD, SURF.wood).log(0, 0.44, 0, 0.3, 0.42, 6, 0); };

/* the jetty, built in its own frame (`HAMLET.jetty`): its foot at 0, its head `len` out along -z (`jettyAt`) */
function jetty(M, R) {
  const J = HAMLET.jetty, top = J.top, z0 = 0, z1 = -J.len, mid = z1 / 2, hl = J.len / 2, hd = J.head;
  const at = (lx, y, lz, yaw = 0) => { const [x, z] = jettyAt(lx, lz); return M.at(x, y, z, J.yaw + yaw); };
  /* the boards, each its own shade, across stringers on pairs of piles 3 m apart; the head wider, across the end */
  for (let z = z1 + 0.15; z < z0; z += 0.31) at(0, top, z).ink(R.pick([0x7a6248, 0x6e5840, 0x846a4e, 0x655038]), SURF.wood, 0.1).box(R.range(-0.04, 0.04), -0.035, 0, J.hw + R.range(-0.06, 0.04), 0.035, 0.14, R.range(-0.02, 0.02), 0.9, 2);
  for (let x = -hd.hx + 0.15; x < hd.hx; x += 0.31) at(x, top + 0.005, z1).ink(R.pick([0x7a6248, 0x6e5840, 0x846a4e]), SURF.wood, 0.1).box(0, -0.035, 0, 0.14, 0.035, hd.hz, R.range(-0.02, 0.02), 0.9, 2);
  at(0, 0, 0).ink(WOODD, SURF.wood, 0.08);
  for (const s of [-1, 1]) M.box(s * (J.hw - 0.15), top - 0.17, mid, 0.1, 0.1, hl);
  for (const s of [-1, 1]) M.box(0, top - 0.17, z1 + s * (hd.hz - 0.2), hd.hx, 0.1, 0.1);
  const pile = (lx, lz, up) => { const [x, z] = jettyAt(lx, lz), y0 = H(x, z) - 0.4; M.at(x, 0, z).ink(R.pick([0x4a3a2a, 0x433426]), SURF.wood, 0.1).drum(0, y0, 0, 0.17, 0.15, top + up - y0, 7, true);
    M.ink(0x2e3a30, 0, 0.1).drum(0, -0.25, 0, 0.18, 0.18, 0.5, 7, false); Z.circle(x, z, 0.18, -20, top + up); }   /* weed at the water's line */
  for (let z = z0 - 1.5; z > z1 + hd.hz; z -= 3) for (const s of [-1, 1]) pile(s * J.hw, z, (Math.round((z0 - z) / 3) % 3 === 0) ? 0.75 : 0);
  for (const x of [-hd.hx, -hd.hx / 3, hd.hx / 3, hd.hx]) for (const s of [-1, 1]) pile(x, z1 + s * hd.hz, Math.abs(x) === hd.hx ? 0.75 : 0);
  { const [mx, mz] = jettyAt(0, mid), [hx, hz] = jettyAt(0, z1); Z.floor(mx, mz, J.hw, hl, J.yaw, top); Z.floor(hx, hz, hd.hx, hd.hz, J.yaw, top); }
  /* on the boards, what a morning's fishing leaves */
  const put = (f, lx, y, lz, ...a) => { const [x, z] = jettyAt(lx, lz); f(M, x, y, z, ...a); };
  put(barrel, 4.8, top, z1 - 1.2); put(barrel, 5.5, top, z1 - 0.4, 0.85); put(crate, -5, top, z1 + 1.3, 0.36, J.yaw + 0.3); put(crate, -5.1, top + 0.72, z1 + 1.3, 0.3, J.yaw + 0.9);
  put(creel, -3.6, top, z1 - 1.5, J.yaw + 0.2); put(creel, -3.4, top + 0.44, z1 - 1.4, J.yaw - 0.3); put(creel, 0.95, top, z0 - 9, J.yaw + 1.5);
  at(-0.7, top, z1 + 3.6).ink(ROPE, 0, 0.1).drum(0, 0, 0, 0.35, 0.32, 0.1, 10, true);
}

/* a net hung or thrown over something, its corners a, b, c, d in a ring: cords slantwise both ways, `nu` meshes along a-b and
   `nv` down, and a rope at its edges; one saw it as a black board while it was one sheet of cloth (Session 3765) */
export function netting(M, a, b, c, d, nu, nv) {
  const P = (u, v) => [0, 1, 2].map((i) => { const t = a[i] + (b[i] - a[i]) * u, f = d[i] + (c[i] - d[i]) * u; return t + (f - t) * v - (i === 1 ? Math.sin(Math.PI * u) * 0.16 * (1 - v * 0.4) : 0); });
  const cord = (p, q, w) => M.cloth([p[0], p[1] + w, p[2]], [q[0], q[1] + w, q[2]], [q[0], q[1] - w, q[2]], [p[0], p[1] - w, p[2]], 0);
  for (let i = 0; i < nu; i++) { cord(P(i / nu, 0), P((i + 1) / nu, 0), 0.022); cord(P(i / nu, 1), P((i + 1) / nu, 1), 0.016); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
    if ((i + j) % 2) cord(P(u0, v0), P(u1, v1), 0.009); else cord(P(u1, v0), P(u0, v1), 0.009);
  }
}
/* the net shed: an open shed of four posts under a thatch, nets hung to dry on poles beside it, and barrels under it */
function shed(M, R) {
  const s = HAMLET.shed, y = H(s.x, s.z), w = 2.6, d = 1.9;
  M.at(s.x, y, s.z, s.yaw).ink(WOODD, SURF.wood, 0.08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * w, 1.15, sz * d, 0.09, 1.25, 0.09);
  M.box(0, 2.3, -d, w, 0.08, 0.08).box(0, 2.3, d, w, 0.08, 0.08);
  M.ink(0x8f7a4c, SURF.thatch, 0.1).roof(0, 2.35, 0, w + 0.45, d + 0.55, 1.3, 0, 0x5f5030, 0.22);
  const L = (lx, lz) => [s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw), s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw)];
  for (const [lx, lz] of [[-w, -d], [w, -d], [-w, d], [w, d]]) { const q = L(lx, lz); Z.circle(q[0], q[1], 0.12); }
  for (const [lx, lz, k] of [[-1.5, 0.9, 1], [-0.7, 1.1, 0.9], [1.6, -0.4, 1]]) { const q = L(lx, lz); barrel(M, q[0], H(q[0], q[1]), q[1], k); }
  { const q = L(0.5, 0.6); M.at(q[0], H(q[0], q[1]), q[1], s.yaw).ink(0x4a4030, 0, 0.1).box(0, 0.25, 0, 0.9, 0.25, 0.6); Z.box(q[0], q[1], 0.9, 0.6, s.yaw); }   /* a heap of net */
  /* two drying poles, nets hung between them, out toward the shore */
  for (const [ax, az, bx, bz] of [[-6, -5, -1, -6.5], [1.5, -6.5, 6.5, -5]]) {
    const a = L(ax, az), b = L(bx, bz), ya = H(a[0], a[1]), yb = H(b[0], b[1]);
    M.at(0, 0, 0).ink(WOODD, SURF.wood).box(a[0], ya + 1.0, a[1], 0.06, 1.0, 0.06).box(b[0], yb + 1.0, b[1], 0.06, 1.0, 0.06);
    M.ink(0x8a7a5a, SURF.cloth, 0.08); netting(M, [a[0], ya + 1.9, a[1]], [b[0], yb + 1.9, b[1]], [b[0], yb + 0.5, b[1]], [a[0], ya + 0.7, a[1]], 15, 5);
    Z.circle(a[0], a[1], 0.1); Z.circle(b[0], b[1], 0.1);
  }
}

/* the boats out on the bay (`BOATS`): each its hull and its sail, set on its round each frame by the hour */
export class Boats {
  constructor(g) {
    this.list = BOATS.map((b) => {
      const R = rng(b.id), M = new Mesher(7), at = boat(M.at(0, 0, 0), { len: b.len, band: b.band, gear: true, bare: true }, R), hull = M.mesh(b.id);
      const S = new Mesher(8); sail(S.at(0, 0, 0), { len: b.len }, at); const cloth = S.mesh(b.id + ':sail');
      for (const m of [hull, cloth]) { m.matrixAutoUpdate = true; m.frustumCulled = true; }
      hull.add(cloth); g.add(hull);
      return { b, hull, cloth, path: loop(b.route), ph: R.range(0, 6.28) };
    });
  }
  /* where a boat is at `hour`: [x, z, yaw, out] */
  static at(b, path, hour) {
    const [h0, h1] = b.out, out = hour >= h0 && hour < h1, u = out ? (((hour - h0) / (h1 - h0)) * b.laps) % 1 : 0;
    const i = u * path.n, k = Math.floor(i) % path.n, f = i - Math.floor(i), p = path.pts[k], q = path.pts[(k + 1) % path.n];
    const x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f;
    return [x, z, out ? Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])) : path.rest, out];
  }
  update(hour, t) {
    for (const o of this.list) {
      const [x, z, yaw, out] = Boats.at(o.b, o.path, hour), s = Math.sin(t * 1.1 + o.ph), c = Math.cos(t * 0.8 + o.ph);
      o.hull.position.set(x, 0.04 * s, z);
      o.hull.rotation.set(0.02 * c, yaw, (out ? 0.07 : 0) + 0.03 * s, 'YXZ');   /* heeled a little under sail, rocking */
      o.cloth.visible = out;
    }
  }
}
/* a closed round, smoothed, in steps of about 2 m; at anchor a boat lies head to the west wind (as the packs' rounds,
   its legs are straight lines between its corners, but rounded) */
function loop(route) {
  const n = route.length, pts = [];
  for (let i = 0; i < n; i++) {
    const a = route[(i - 1 + n) % n], b = route[i], c = route[(i + 1) % n], d = route[(i + 2) % n], len = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(2, Math.round(len / 2));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t, w = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
      pts.push([w(a[0], b[0], c[0], d[0]), w(a[1], b[1], c[1], d[1])]);
    }
  }
  return { pts, n: pts.length, rest: Math.PI / 2 };
}
export { loop as boatLoop };

/* the hamlet: its four houses (by `house`, as the village's are), the shed, the jetty and the boats at rest */
export function buildHamlet(g, house) {
  const M = new Mesher(3362), R = rng('hamlet');
  for (const h of HOUSES) if (h.at === 'hamlet') house(M, h, R);
  jetty(M, R); shed(M, R);
  for (const m of HAMLET.moored) {
    const J = HAMLET.jetty, [x, z] = jettyAt(m.x, m.z), o = { ...m, x, z, yaw: J.yaw + m.yaw };
    boat(M.at(o.x, 0, o.z, o.yaw), { ...o, oars: true, gear: true }, R);
    /* tied at the head: its bottom boards are a floor, its sides keep a swimmer out */
    const [tx, tz] = jettyAt(Math.sign(m.x) * J.head.hx, -J.len - J.head.hz);
    M.ink(ROPE, 0, 0.05); line(M, [o.x - Math.sin(o.yaw) * o.len * 0.47, sheer(-1), o.z - Math.cos(o.yaw) * o.len * 0.47], [tx, J.top + 0.6, tz], 0.015);
    Z.floor(o.x, o.z, hb(o, 0) * 0.7, o.len / 2 * 0.62, o.yaw, HULL.floor + 0.03);
    Z.box(o.x, o.z, hb(o, 0), o.len / 2 * 0.92, o.yaw, -3, HULL.floor - 0.05);
  }
  for (const o of HAMLET.beached) {
    let y = 0; for (const t of [-1, 0, 1]) y += H(o.x - Math.sin(o.yaw) * t * o.len * 0.45, o.z - Math.cos(o.yaw) * t * o.len * 0.45) / 3;
    boat(M.at(o.x, y - (o.over ? 0 : 0.25), o.z, o.yaw), { ...o, oars: !o.over }, R);
    Z.box(o.x, o.z, hb(o, 0) * 0.95, o.len / 2 * 0.85, o.yaw, y - 1, y + (o.over ? 1.6 : 0.9));
  }
  g.add(M.mesh('hamlet'));
  return new Boats(g);
}
