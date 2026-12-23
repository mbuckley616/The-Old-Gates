// The broken walk on the crypt hill's east brow (Session 3392; backlog 2.7): what is left of the crypt's precinct, a
// wall-walk in the crypt's own stone that ran along the brow to a gate tower. The first climb a new character meets:
// two broken stair blocks, a fallen column to walk up, a pull onto the walk, a span that has fallen out of it to
// jump, and two pulls onto the tower's stub, where a chest is and the hill falls away north to Ashenmoor. Off the
// tower's north side is the short way down toward the road. Where each piece is, is `CLIMB` (world/layout.js). Each
// step's top is a floor and its sides are solid, as a tor's stacks are; the land under it is left as it was.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { CLIMB, climbWorld } from './layout.js';
import { rng } from '../core/util.js';

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);
/* the crypt's stones (world/build.js, `crypt`): its walls, its jambs, its roof's dark end, the stones of its ring */
const WALL = 0x7c786e, JAMB = 0x6f6b62, DARK = 0x6a675f, PALE = 0x858074, MOSS = [0x56613c, 0x4c5a36, 0x636a44], LIME = [0xa39d8f, 0x9a9486, 0xaaa496];

export function buildCryptClimb(scene) {
  const C = CLIMB, S = C.steps, R = rng('crypt-climb'), M = new Mesher(3392), W = (lx, lz) => climbWorld(lx, lz);
  const gy = H(...W(...C.foot));
  M.at(C.x, gy, C.z, C.yaw);
  /* how far under the first step's foot the ground lies at the lowest corner of a piece, and 0.6 m more */
  const foot = (lx, lz, hx, hz) => { let m = 1e9; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const [x, z] = W(lx + a * hx, lz + b * hz); m = Math.min(m, H(x, z)); } return m - gy - 0.6; };
  const moss = (lx, lz, hx, hz, top, n) => { for (let i = 0; i < n; i++) M.ink(R.pick(MOSS), SURF.plaster, 0.2).box(lx + R.range(-hx, hx) * 0.7, top + 0.01, lz + R.range(-hz, hz) * 0.7, R.range(0.1, 0.24), 0.012, R.range(0.08, 0.2), R.range(-0.5, 0.5)); };
  /* one piece of walling: a plinth where it meets the hill, coursed stone, and a course of great slabs for its top,
     which is the floor. `solid` is the same box */
  const pier = ([lx, lz, hx, hz, top], o = {}) => {
    const f = foot(lx, lz, hx, hz), cap = 0.28;
    M.ink(o.col || WALL, SURF.stone, 0.14).box(lx, (top - cap + f) / 2, lz, hx - 0.1, (top - cap - f) / 2, hz - 0.1);
    if (top - f > 3.2) M.ink(PALE, SURF.stone, 0.12).box(lx, top - 1.25, lz, hx - 0.03, 0.11, hz - 0.03);
    M.ink(DARK, SURF.stone, 0.14).box(lx, f + 0.55, lz, hx + 0.12, 0.55, hz + 0.12);
    M.ink(o.cap || JAMB, SURF.slab, 0.12).box(lx, top - cap / 2, lz, hx, cap / 2, hz, 0, 0.92);
    if (!o.bare) moss(lx, lz, hx, hz, top, 3);
    const [x, z] = W(lx, lz); Z.floor(x, z, hx, hz, C.yaw, gy + top); Z.box(x, z, hx, hz, C.yaw, gy + f - 1, gy + top);
    return f;
  };
  /* a broken edge: courses that step down from a piece's side, each a little shorter, as a wall that has lost its
     run. Drawn against the piece and solid with it, lower than any pull begins from */
  const ragged = ([lx, lz, hx, hz, top], side, n, drop = 0.9) => {
    for (let i = 1; i <= n; i++) {
      const w = 0.55, t = top - drop * i - R.range(0, 0.25), f = foot(lx + side * (hx + w * i), lz, w, hz), cx = lx + side * (hx + w * (i - 0.5) * 1.0), d = hz * (1 - 0.14 * i);
      if (t < f + 0.9) break;
      M.ink(R.pick([WALL, JAMB, PALE]), SURF.stone, 0.16).box(cx, (t + f) / 2, lz + R.range(-0.12, 0.12), w / 2 + 0.02, (t - f) / 2, d);
      const [x, z] = W(cx, lz); Z.box(x, z, w / 2, d, C.yaw, gy + f - 1, gy + t);
    }
  };
  /* a shaft between two points of the frame, ten-sided; `caps` closes its ends */
  const shaft = (a, b, r, col, sides = 10) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l;
    const ul = Math.hypot(d[0], d[2]) || 1, u = [-d[2] / ul, 0, d[0] / ul], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const P = (q, t) => [q[0] + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, q[1] + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, q[2] + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r];
    M.ink(col, SURF.plaster, 0.16);
    for (let i = 0; i < sides; i++) {
      const t0 = i / sides * Math.PI * 2, t1 = (i + 1) / sides * Math.PI * 2, A = P(a, t0), B = P(b, t0), E = P(b, t1), D = P(a, t1);
      /* seen from outside: the face's normal is to point away from the axis */
      const nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]);
      const out = nx * (A[0] - a[0]) + ny * (A[1] - a[1]) + nz * (A[2] - a[2]) > 0, k = 0.82 + 0.18 * Math.max(0, Math.sin((t0 + t1) / 2) * v[1] + 0.4);
      if (out) M.quad(A, B, E, D, k, k, k, k); else M.quad(D, E, B, A, k, k, k, k);
      for (const [q, s] of [[a, -1], [b, 1]]) { const X = P(q, t0), Y = P(q, t1), cnx = (X[1] - q[1]) * (Y[2] - q[2]) - (X[2] - q[2]) * (Y[1] - q[1]), cny = (X[2] - q[2]) * (Y[0] - q[0]) - (X[0] - q[0]) * (Y[2] - q[2]), cnz = (X[0] - q[0]) * (Y[1] - q[1]) - (X[1] - q[1]) * (Y[0] - q[0]);
        if ((cnx * d[0] + cny * d[1] + cnz * d[2]) * s > 0) M.tri(q, X, Y, 0.7, 0.7, 0.7); else M.tri(q, Y, X, 0.7, 0.7, 0.7); }
    }
  };

  // ---- the two stair blocks, and the walk's broken run beside them
  pier(S.a); pier(S.b);
  ragged(S.a, 1, 1, 0.8); ragged(S.b, 1, 2, 1.0); ragged(S.b, -1, 1, 1.5);

  // ---- the fallen column: three drums of it, still in line, lying from the second block up onto the pier
  {
    const { from, to, r } = C.column, at = (t) => [from[0] + (to[0] - from[0]) * t, from[2] + (to[2] - from[2]) * t - r, from[1] + (to[1] - from[1]) * t];
    /* five drums of pale stone, each lying a little out of line with the last and a little turned */
    const cuts = [0, 0.2, 0.41, 0.6, 0.8, 1];
    for (let i = 0; i < 5; i++) { const ox = i ? R.range(-0.05, 0.05) : 0, dy = i ? R.range(-0.035, 0) : 0, a = at(cuts[i] + 0.004), b = at(cuts[i + 1] - 0.004); a[0] += ox; b[0] += ox + R.range(-0.02, 0.02); a[1] += dy; b[1] += dy; shaft(a, b, r - R.range(0, 0.02), R.pick(LIME), 12); }
    /* its capital, a square slab still on the end that fell furthest, tipped on the block beside it */
    { const q = at(0); M.ink(LIME[1], SURF.plaster, 0.14).box(q[0] + 0.05, q[1] - 0.02, q[2] + 0.36, r + 0.2, r + 0.16, 0.17, 0.09); M.ink(LIME[0], SURF.plaster, 0.14).box(q[0] + 0.04, q[1] - 0.02, q[2] + 0.12, r + 0.08, r + 0.07, 0.09, 0.09); }
    /* walked along its top: a floor the width a foot keeps, and solid under it */
    const mx = (from[0] + to[0]) / 2, mz = (from[1] + to[1]) / 2, len = Math.hypot(to[0] - from[0], to[1] - from[1]), turn = Math.atan2(-(to[0] - from[0]), -(to[1] - from[1]));
    const [x, z] = W(mx, mz), y0 = from[2], y1 = to[2];
    Z.floor(x, z, 0.44, len / 2, C.yaw + turn, (flx, flz) => gy + (y0 + y1) / 2 + (y0 - y1) * flz / len);
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, lx = from[0] + (to[0] - from[0]) * t, lz = from[1] + (to[1] - from[1]) * t, top = y0 + (y1 - y0) * t, [bx, bz] = W(lx, lz); Z.box(bx, bz, 0.42, len / 8, C.yaw + turn, gy + top - 2 * r, gy + top - 0.12); }
  }

  // ---- the pier the column fell against, and the walk: a pull up, a span gone, and on
  pier(S.d); pier(S.e); pier(S.f);
  ragged(S.d, -1, 1, 1.3); ragged(S.f, 1, 2, 1.2);
  /* the springers of the span that fell: what is left of its arch on each side of the gap, under the walk's top */
  for (const [s, dir] of [[S.e, -1], [S.f, 1]]) for (let i = 0; i < 2; i++) M.ink(i ? PALE : JAMB, SURF.stone, 0.14).box(s[0], s[4] - 0.7 - i * 0.62, s[1] + dir * (s[3] + 0.26 - i * 0.14), s[2] - 0.2, 0.3, 0.3 - i * 0.12);
  /* and the stones of it, lying where they fell in the gap and down the brow (lower than a body is stopped by) */
  { const z0 = (S.e[1] - S.e[3] + S.f[1] + S.f[3]) / 2;
    for (let i = 0; i < 7; i++) { const lx = R.range(-1.4, 3.6), lz = z0 + R.range(-1.0, 1.0), [x, z] = W(lx, lz), y = H(x, z) - gy, s = R.range(0.22, 0.42); M.ink(R.pick([WALL, JAMB, PALE]), SURF.stone, 0.16).box(lx, y + s * 0.3, lz, s * 1.4, s * 0.55, s, R.range(0, 3)); } }

  // ---- the stair's last flight, and the tower's stub
  pier(S.g);
  const [hx0, hz0, hw, hd, htop] = S.h, hf = pier(S.h, { col: WALL });
  ragged(S.g, -1, 1, 1.6);
  /* the tower: a band round it under its top, a buttress at each corner, and on its north face a doorway walled up,
     as the crypt's own is framed (two jambs and a lintel about a dark opening) */
  M.ink(JAMB, SURF.stone, 0.12).box(hx0, htop - 1.5, hz0, hw + 0.08, 0.14, hd + 0.08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = foot(hx0 + sx * hw, hz0 + sz * hd, 0.4, 0.4); M.ink(DARK, SURF.stone, 0.14).box(hx0 + sx * (hw - 0.1), (htop - 2.2 + f) / 2, hz0 + sz * (hd - 0.1), 0.42, (htop - 2.2 - f) / 2, 0.42).box(hx0 + sx * (hw - 0.1), htop - 2.0, hz0 + sz * (hd - 0.1), 0.34, 0.2, 0.34); }
  { const n = hz0 - hd, y = H(...W(hx0, n - 0.3)) - gy;
    M.ink(0x050505, 0, 0).box(hx0, y + 1.25, n - 0.02, 0.95, 1.3, 0.06, 0, 1);
    M.ink(0x5d5a53, SURF.stone, 0.16).box(hx0, y + 0.75, n - 0.1, 0.92, 0.85, 0.07).box(hx0 - 0.45, y + 1.75, n - 0.1, 0.42, 0.16, 0.07);     /* the stones it was walled up with, short of its head */
    M.ink(JAMB, SURF.stone, 0.12).box(hx0 - 1.3, y + 1.3, n - 0.16, 0.36, 1.45, 0.2).box(hx0 + 1.3, y + 1.3, n - 0.16, 0.36, 1.45, 0.2).box(hx0, y + 2.95, n - 0.2, 2.0, 0.32, 0.26);
    for (let i = 0; i < 2; i++) M.ink(0x76726a, SURF.stone, 0.1).box(hx0, y - 0.1 - i * 0.2, n - 0.6 - i * 0.55, 1.7, 0.14, 0.36); }
  /* a second band lower down, and a slit in each side that looks out */
  M.ink(JAMB, SURF.stone, 0.12).box(hx0, htop - 4.6, hz0, hw + 0.04, 0.1, hd + 0.04);
  for (const sx of [-1, 1]) M.ink(0x050505, 0, 0).box(hx0 + sx * (hw - 0.085), htop - 2.9, hz0 - 0.3, 0.02, 0.55, 0.13, 0, 1);
  M.ink(0x050505, 0, 0).box(hx0, htop - 2.9, hz0 - hd + 0.085, 0.13, 0.55, 0.02, 0, 1);
  /* what is left of its upper storey: the north-west corner still stands over a body's height, the west wall steps
     down from it, and a low run is left on the east. The south, where you come up, and the middle of the north, where
     you go off, are open */
  const crown = (ox, oz, wx, wz, hh, col) => { M.ink(col, SURF.stone, 0.14).box(hx0 + ox, htop + hh / 2, hz0 + oz, wx, hh / 2, wz); const [x, z] = W(hx0 + ox, hz0 + oz); Z.box(x, z, wx, wz, C.yaw, gy + htop, gy + htop + hh + 0.4); };
  crown(-(hw - 0.3), -(hd - 0.5), 0.3, 0.5, 2.3, WALL); crown(-(hw - 0.75), -(hd - 0.26), 0.45, 0.26, 1.5, PALE);
  crown(-(hw - 0.26), -(hd - 1.6), 0.26, 0.6, 1.45, PALE); crown(-(hw - 0.26), -(hd - 2.7), 0.26, 0.5, 0.8, WALL); crown(-(hw - 0.26), 0.6, 0.26, 0.45, 0.4, JAMB);
  crown(hw - 0.26, -(hd - 0.9), 0.26, 0.9, 0.95, WALL); crown(hw - 0.26, -0.2, 0.26, 0.7, 0.5, PALE);
  moss(hx0, hz0, hw, hd, htop, 4);

  // ---- along the brow beside the walk: the stumps of the colonnade the column stood in, and stones come off it all
  for (const [lx, lz, h, r] of [[-3.6, 12.2, 1.5, 0.46], [-3.7, 6.4, 2.6, 0.46], [-3.5, -5.6, 0.9, 0.46]]) {
    const [x, z] = W(lx, lz), y = H(x, z) - gy;
    M.ink(JAMB, SURF.stone, 0.12).box(lx, y + 0.12, lz, 0.72, 0.3, 0.72, R.range(-0.1, 0.1));
    M.ink(PALE, SURF.plaster, 0.16).drum(lx, y + 0.4, lz, r, r - 0.04, h, 10, true);
    Z.circle(x, z, 0.62, gy + y - 1, gy + y + 0.4 + h);
  }
  for (let i = 0; i < 9; i++) {
    const side = i % 3 ? 1 : -1, lx = side * R.range(3.4, 6.2), lz = R.range(-17, 15), [x, z] = W(lx, lz), y = H(x, z) - gy, s = R.range(0.3, 0.6);
    if (Math.hypot(lx - C.foot[0], lz - C.foot[1]) < 4) continue;
    M.ink(R.pick([WALL, JAMB, PALE, DARK]), SURF.stone, 0.16).box(lx, y + s * 0.35, lz, s * 1.3, s * 0.6, s * 0.9, R.range(0, 3));
    Z.circle(x, z, s * 0.95, gy + y - 1, gy + y + s * 0.95);
  }
  scene.add(M.mesh('crypt-climb'));
  const [cx, cz] = W(...C.chest);
  return { chests: [{ id: C.id, x: cx, z: cz, yaw: C.yaw + Math.PI, loot: C.loot, gold: C.gold }] };
}
