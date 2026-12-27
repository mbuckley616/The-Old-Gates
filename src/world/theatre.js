/* global THREE */
// The old theatre (Session 3639; backlog 1.14, "a land worth leaving the road for"): at the edge of the wood south of the
// pasture, where the ground begins to rise to the east and nothing to find or fight stood within 140 m. An open-air theatre
// of an older age than the village, set into the slope as such places were: a half ring of stone tiers climbing the hill
// to the east, a round floor at their foot, a stage before it and, across the stage, the tall wall the players stood
// against, three arched doors in it. The wall faces the meadow to the west, and its foot stands over the lower ground
// there, so the way in from the meadow is a heap of fallen stone up to its middle door. The tiers' south wing has fallen
// in; the north wing still stands, and a passage that once roofed the north entrance still joins its upper tiers to the
// end of the stage wall. The way up is that: up the tiers, over the passage, onto the wall's broken top and along it,
// a fallen stretch to jump, to the tallest pier left standing, where someone left a chest nine metres over the stage.
// Everything is built ON the land as it is: no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* In world coordinates; the theatre is laid out square to the world, its tiers to the east (+x) and its stage wall to
   the west. `x`, `z`: the middle of the round floor. `rows`: tiers, each `row` deep and `rise` over the last, the first
   at `r0` from the middle; `sectors` across the half ring. `stage`: the stage's front and back (u, east of the middle)
   and half its length, and its height over the floor. `wall`: the stage wall's faces (u) and its ends (v, south of the
   middle). `doors`: each door's middle (v), half width, and how high its arch springs over the stage. `pier`: where the
   tallest piece stands (v), how far its buttresses stand out of the wall. `tops`: the wall's top along its length, as
   heights over the floor between each mark of v; the south end, fallen, is worked out. `pass`: the slab over the north
   entrance, its ends (v) and its underside and top. `from`: where the jump-in stands, as u and v */
export const THEATRE = {
  id: 'theatre', reach: 2,
  x: -232, z: 398,
  rows: 10, row: 1.5, rise: 0.45, r0: 8, sectors: 24,
  stage: { u0: -6, u1: -1, hv: 15, h: 1.0 },
  wall: { uw: -7.4, ue: -6, v0: -21.5, v1: 21.5 },
  doors: [{ v: 0, w: 1.6, spring: 3.2 }, { v: -8, w: 1.2, spring: 2.4 }, { v: 8, w: 1.2, spring: 2.4 }],
  pier: { v0: 3.5, v1: 7.5, out: 0.5 },
  tops: [[-21.5, 4.9], [-19.5, 5.75], [-18, 6.6], [-6, 3.0], [-4, 6.6], [-2.5, 7.2], [2.5, 8.1], [3.5, 9.0], [7.5, null]],
  pass: { v0: -21.5, v1: -18.5, y0: 2.85 },
  from: { u: -30, v: -6 },
  chest: { v: 6.7 },
};
const P0 = THEATRE;
/* a point at u, v from the middle */
export const theatreAt = (u, v, P = P0) => [P.x + u, P.z + v];
/* the floor's height: just over the highest ground under the round floor and the stage, so that no grass or land shows
   through either */
export function theatreBase(P = P0) {
  let m = -1e9;
  for (let r = 0; r <= P.r0; r += 2) for (let a = -Math.PI / 2; a <= Math.PI / 2 + 1e-6; a += Math.PI / 8) m = Math.max(m, Land.heightAt(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r));
  for (let u = P.stage.u0; u <= P.stage.u1; u += 1) for (let v = -P.stage.hv; v <= P.stage.hv; v += 3) m = Math.max(m, Land.heightAt(P.x + u, P.z + v) - P.stage.h + 0.2);
  return m + 0.05;
}
/* the tiers' top, over the floor, of row k (from 0) */
export const rowTop = (k, P = P0) => P.rise * (k + 1);
/* how many rows stand in sector s: all of them in the north wing and the middle, fewer and fewer towards the south end,
   whose upper tiers have fallen in */
export function rowsIn(s, P = P0) {
  const th = -Math.PI / 2 + (s + 0.5) * Math.PI / P.sectors, from = 0.85;
  if (th <= from) return P.rows;
  return Math.max(3, P.rows - Math.floor((th - from) / (Math.PI / 2 - from) * 7.5));
}
/* the stage wall's top over the floor at v: the marks of `tops`, and past the last a fallen stretch that sinks to the
   south end, ragged */
export function wallTop(v, P = P0, R = null) {
  const T = P.tops; let top = T[0][1];
  for (const [mv, h] of T) if (v >= mv - 1e-6) top = h;
  if (top === null) { const s = (v - T[T.length - 1][0]) / (P.wall.v1 - T[T.length - 1][0]); top = 4.3 - s * 2.6 + (R ? (R() - 0.5) * 0.9 : 0); }
  return top;
}

/* What the theatre does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in it or round it, no
   grass through its stone, and a path worn up the meadow to the heap under its middle door. It changes no height */
export function theatrePaint(g, { X, Z, stroke, disc, cut }, P = P0) {
  disc(P.x + 2, P.z, 34, '#300000', 4);
  const r = Math.abs(X(P.x + P.r0 + 0.5) - X(P.x)), x0 = X(P.x + P.stage.u0), x1 = X(P.x + P.stage.u1), z0 = Z(P.z - P.stage.hv), z1 = Z(P.z + P.stage.hv);
  cut(X(P.x) - r, Z(P.z) - r, X(P.x) + r, Z(P.z) + r, 8, () => { g.filter = 'blur(1px)'; g.fillStyle = '#00ff00'; g.beginPath(); g.arc(X(P.x), Z(P.z), r, 0, Math.PI * 2); g.fill(); });
  cut(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), 8, () => { g.filter = 'blur(1px)'; g.fillStyle = '#00ff00'; g.fillRect(x0, z0, x1 - x0, z1 - z0); });
  const pts = []; for (const [u, v] of [[-80, -34], [-55, -22], [-34, -9], [-20, -2], [-11, 0]]) { const [x, z] = theatreAt(u, v, P); pts.push({ x, z }); }
  stroke(pts, 1.5, '#340000', 1.1);
}

const STONE = [0xa69d8b, 0xada38f, 0x9d9483, 0xb2a894, 0x989080], DARK = 0x2a2723, MOSS = [0x3b4724, 0x414d27, 0x36401f];
const TIER = [0x857d70, 0x8b8275, 0x7d766a, 0x908779], FLAG = [0x8a8273, 0x938a7a, 0x81796d, 0x9a907e];

/* the parts of [lo, hi] that `cuts` (a list of [a, b]) leave */
function spans(lo, hi, cuts) {
  let out = [[lo, hi]];
  for (const [a, b] of cuts) { const nx = []; for (const [s, e] of out) { if (b <= s || a >= e) { nx.push([s, e]); continue; } if (a > s) nx.push([s, a]); if (b < e) nx.push([b, e]); } out = nx; }
  return out.filter(([s, e]) => e - s > 0.02);
}

export function buildTheatre(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('theatre'), M = new Mesher(3639), F = theatreBase(P);
  const W = (u, y, v) => [P.x + u, F + y, P.z + v];   /* a point in the theatre's own terms, as a corner */
  const pol = (th, r) => [Math.cos(th) * r, Math.sin(th) * r];   /* u, v at a bearing and a distance from the middle */
  const G = (u, v) => H(P.x + u, P.z + v) - F;   /* the ground, over the floor */
  /* a face by its four corners, turned so that it looks along (nx, ny, nz) */
  const face = (a, b, c, d, n, k = [1, 1, 1, 1]) => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
    M.m.identity();
    if (Math.hypot(...e1) < 1e-6) {   /* a face with two corners on one point (the floor's middle) is a triangle: as a quad its normal is nought, drawn black */
      const f1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], up = (f1[1] * e2[2] - f1[2] * e2[1]) * n[0] + (f1[2] * e2[0] - f1[0] * e2[2]) * n[1] + (f1[0] * e2[1] - f1[1] * e2[0]) * n[2];
      if (up >= 0) M.tri(a, c, d, k[0], k[2], k[3]); else M.tri(a, d, c, k[0], k[3], k[2]); return;
    }
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const lowG = (pts) => Math.min(...pts.map(([u, v]) => G(u, v))) - 0.5;

  /* ---- the round floor: flagstones in rings, and the strip before the stage; stood on */
  const dS = Math.PI / P.sectors;
  for (let s = 0; s < P.sectors; s++) {
    const a0 = -Math.PI / 2 + s * dS, a1 = a0 + dS;
    for (const [r0, r1] of [[0, 2.6], [2.6, 5.3], [5.3, P.r0]]) {
      M.ink(R.pick(FLAG), SURF.block, 0.1);
      const A = pol(a0, r0), B = pol(a1, r0), C = pol(a1, r1), D = pol(a0, r1);
      face(W(A[0], 0, A[1]), W(B[0], 0, B[1]), W(C[0], 0, C[1]), W(D[0], 0, D[1]), [0, 1, 0]);
    }
    const am = a0 + dS / 2, [mu, mv] = pol(am, P.r0 / 2);
    Z.floor(P.x + mu, P.z + mv, Math.sin(dS / 2) * P.r0 + 0.05, P.r0 / 2, -am + Math.PI / 2, F);
  }
  for (let v = -P.r0; v < P.r0 - 1e-6; v += 2) { M.ink(R.pick(FLAG), SURF.block, 0.1); face(W(P.stage.u1, 0, v), W(0, 0, v), W(0, 0, v + 2), W(P.stage.u1, 0, v + 2), [0, 1, 0]); }
  { const hu = -P.stage.u1 / 2; Z.floor(P.x - hu, P.z, hu, P.r0, 0, F); Z.box(P.x - hu, P.z, hu, P.r0, 0, F - 4, F - 0.55);
    for (const sg of [-1, 1]) { M.ink(R.pick(STONE), SURF.block, 0.1); const g = Math.min(G(P.stage.u1, sg * P.r0), G(0, sg * P.r0)) - 0.4; face(W(P.stage.u1, g, sg * P.r0), W(0, g, sg * P.r0), W(0, 0, sg * P.r0), W(P.stage.u1, 0, sg * P.r0), [0, 0, sg]); } }
  /* a ring of darker flags round the floor's middle */
  for (let s = 0; s < 12; s++) { const a0 = -Math.PI / 2 + s * Math.PI / 12, a1 = a0 + Math.PI / 12, A = pol(a0, 2.3), B = pol(a1, 2.3), C = pol(a1, 2.7), D = pol(a0, 2.7); M.ink(0x6a645a, SURF.block, 0.06); face(W(A[0], 0.006, A[1]), W(B[0], 0.006, B[1]), W(C[0], 0.006, C[1]), W(D[0], 0.006, D[1]), [0, 1, 0]); }

  /* ---- the tiers: a cell a row and a sector, each a mass of stone from the ground to its seat, stood on at its seat and
     solid to half a metre under it (so a body steps up a row at a walk, as up a stair); faces drawn where they show */
  const has = (k, s) => s >= 0 && s < P.sectors && k >= 0 && k < rowsIn(s, P);
  for (let s = 0; s < P.sectors; s++) {
    const a0 = -Math.PI / 2 + s * dS, a1 = a0 + dS, am = a0 + dS / 2, n = rowsIn(s, P);
    for (let k = 0; k < n; k++) {
      const r0 = P.r0 + k * P.row, r1 = r0 + P.row, y = rowTop(k, P), yp = k ? rowTop(k - 1, P) : 0;
      const A0 = pol(a0, r0), A1 = pol(a1, r0), B0 = pol(a0, r1), B1 = pol(a1, r1), g = lowG([A0, A1, B0, B1]);
      const tint = R.pick(TIER);
      M.ink(tint, SURF.block, 0.1); face(W(A0[0], y, A0[1]), W(A1[0], y, A1[1]), W(B1[0], y, B1[1]), W(B0[0], y, B0[1]), [0, 1, 0]);
      M.ink(tint, SURF.block, 0.1); face(W(A0[0], yp, A0[1]), W(A1[0], yp, A1[1]), W(A1[0], y, A1[1]), W(A0[0], y, A0[1]), [-Math.cos(am), 0, -Math.sin(am)], [0.8, 0.8, 0.95, 0.95]);
      if (!has(k + 1, s)) { M.ink(R.pick(STONE), SURF.block, 0.12); face(W(B0[0], g, B0[1]), W(B1[0], g, B1[1]), W(B1[0], y, B1[1]), W(B0[0], y, B0[1]), [Math.cos(am), 0, Math.sin(am)], [0.75, 0.75, 0.9, 0.9]); }
      for (const [side, aa, C0, C1] of [[-1, a0, A0, B0], [1, a1, A1, B1]]) {
        if (has(k, s + side)) continue;
        M.ink(R.pick(STONE), SURF.block, 0.12);
        const nn = [-Math.sin(aa) * side, 0, Math.cos(aa) * side];
        face(W(C0[0], g, C0[1]), W(C1[0], g, C1[1]), W(C1[0], y, C1[1]), W(C0[0], y, C0[1]), nn, [0.75, 0.75, 0.9, 0.9]);
      }
      const [mu, mv] = pol(am, (r0 + r1) / 2);
      Z.box(P.x + mu, P.z + mv, Math.sin(dS / 2) * r1 + 0.02, P.row / 2, -am + Math.PI / 2, F + g - 1, F + y - 0.55);
      Z.floor(P.x + mu, P.z + mv, Math.sin(dS / 2) * r1 + 0.04, P.row / 2 + 0.02, -am + Math.PI / 2, F + y);
      /* moss on the seat, here and there; a seat stone gone in a few */
      if (R() < 0.22) for (let q = 0, nq = 2 + Math.floor(R() * 3), a = am + (R() - 0.5) * dS * 0.6, r = r0 + 0.3 + R() * (P.row - 0.6); q < nq; q++) { const [x, z] = theatreAt(...pol(a + (R() - 0.5) * 0.04, r + (R() - 0.5) * 0.5), P); M.ink(R.pick(MOSS), SURF.block, 0.15).at(x, F + y + 0.01, z, R() * 6).box(0, 0, 0, 0.1 + R() * 0.2, 0.01, 0.08 + R() * 0.14, 0, 1); }
    }
    /* the low wall along the back of the top row, broken in places */
    if (n === P.rows && R() > 0.3) {
      const rb = P.r0 + P.rows * P.row, y = rowTop(P.rows - 1, P), ht = 0.6 + R() * 0.35, A = pol(a0, rb - 0.35), B = pol(a1, rb - 0.35), C = pol(a1, rb), D = pol(a0, rb);
      M.ink(R.pick(STONE), SURF.block, 0.1);
      face(W(A[0], y, A[1]), W(B[0], y, B[1]), W(B[0], y + ht, B[1]), W(A[0], y + ht, A[1]), [-Math.cos(am), 0, -Math.sin(am)]);
      face(W(D[0], y, D[1]), W(C[0], y, C[1]), W(C[0], y + ht, C[1]), W(D[0], y + ht, D[1]), [Math.cos(am), 0, Math.sin(am)]);   /* its back, seen from the slope behind (his note, 26 Dec 2026; Session 3666) */
      face(W(A[0], y + ht, A[1]), W(B[0], y + ht, B[1]), W(C[0], y + ht, C[1]), W(D[0], y + ht, D[1]), [0, 1, 0]);
      for (const [side, aa, C0, C1] of [[-1, a0, A, D], [1, a1, B, C]]) face(W(C0[0], y, C0[1]), W(C1[0], y, C1[1]), W(C1[0], y + ht, C1[1]), W(C0[0], y + ht, C0[1]), [-Math.sin(aa) * side, 0, Math.cos(aa) * side]);
      const [mu, mv] = pol(am, rb - 0.17); Z.box(P.x + mu, P.z + mv, Math.sin(dS / 2) * rb + 0.02, 0.2, -am + Math.PI / 2, F + y - 0.5, F + y + ht);
    }
  }
  /* the fallen south wing: its upper tiers lie as tumbled blocks down the slope where they stood */
  for (let i = 0; i < 46; i++) {
    const s = P.sectors - 1 - Math.floor(R() * 6), n = rowsIn(s, P); if (n >= P.rows) continue;
    const th = -Math.PI / 2 + (s + R()) * dS, r = P.r0 + (n + R() * (P.rows - n + 1.5)) * P.row, [u, v] = pol(th, r), g = G(u, v), sz = 0.3 + R() * 0.45, [x, z] = theatreAt(u, v, P);
    M.ink(R.pick(TIER), SURF.block, 0.14).at(x, F + g + sz * 0.45, z, R() * 6).box(0, 0, 0, sz * 1.8, sz * 0.7, sz, (R() - 0.5) * 0.5, 0.8);
    if (sz > 0.55) Z.circle(x, z, sz * 1.4, F + g - 1, F + g + sz * 1.1);
  }

  /* ---- the stage: a platform of stone before the wall, its front set with dark niches; a low step up from the floor */
  const st = P.stage, su = (st.u0 + st.u1) / 2, shu = (st.u1 - st.u0) / 2;
  { const g = lowG([[st.u0, -st.hv], [st.u0, st.hv], [st.u1, -st.hv], [st.u1, st.hv]]);
    M.ink(R.pick(STONE), SURF.block, 0.1);
    face(W(st.u1, g, -st.hv), W(st.u1, g, st.hv), W(st.u1, st.h, st.hv), W(st.u1, st.h, -st.hv), [1, 0, 0], [0.8, 0.8, 1, 1]);
    for (const sg of [-1, 1]) face(W(st.u0, g, sg * st.hv), W(st.u1, g, sg * st.hv), W(st.u1, st.h, sg * st.hv), W(st.u0, st.h, sg * st.hv), [0, 0, sg], [0.8, 0.8, 1, 1]);
    for (let v = -st.hv; v < st.hv - 1e-6; v += 2.5) { M.ink(R.pick(FLAG), SURF.block, 0.1); face(W(st.u0, st.h, v), W(st.u1, st.h, v), W(st.u1, st.h, v + 2.5), W(st.u0, st.h, v + 2.5), [0, 1, 0]); }
    M.ink(0x3d3933, SURF.plain, 0.04);
    for (let v = -st.hv + 2; v <= st.hv - 2; v += 3.25) { if (Math.abs(v) < 1.8) continue; face(W(st.u1 + 0.01, 0.25, v - 0.55), W(st.u1 + 0.01, 0.25, v + 0.55), W(st.u1 + 0.01, 0.8, v + 0.55), W(st.u1 + 0.01, 0.8, v - 0.55), [1, 0, 0]); }
    Z.box(P.x + su, P.z, shu, st.hv, 0, F + g - 1, F + st.h - 0.5); Z.floor(P.x + su, P.z, shu, st.hv, 0, F + st.h);
    /* the step up, before the middle door */
    M.ink(R.pick(STONE), SURF.block, 0.1).at(...W(st.u1 + 0.4, st.h / 4 - 0.1, 0)).box(0, 0, 0, 0.42, st.h / 4 + 0.1, 1.6, 0, 0.85);
    Z.floor(P.x + st.u1 + 0.4, P.z, 0.42, 1.6, 0, F + st.h / 2); }

  /* ---- the stage wall: built as thin slices along its length, each solid between its ground and its top but where a
     door is cut through it; faced on both sides, capped, and closed where a slice stands higher than the next. Each
     slice is stood on at its top, and at a door's sill, which is the stage */
  const wl = P.wall, wu = (wl.uw + wl.ue) / 2, whu = (wl.ue - wl.uw) / 2;
  const edges = []; { const marks = new Set(); for (let v = wl.v0; v <= wl.v1 + 1e-6; v += 0.5) marks.add(+v.toFixed(2)); for (const d of P.doors) for (let v = d.v - d.w - 0.3; v <= d.v + d.w + 0.3 + 1e-6; v += 0.2) marks.add(+v.toFixed(2)); for (const [mv] of P.tops) marks.add(mv); edges.push(...[...marks].filter((v) => v >= wl.v0 && v <= wl.v1).sort((a, b) => a - b)); }
  const slices = [];
  for (let j = 0; j < edges.length - 1; j++) {
    const v0 = edges[j], v1 = edges[j + 1], vm = (v0 + v1) / 2, top = wallTop(vm, P, R), foot = lowG([[wl.uw - 0.5, v0], [wl.ue, v0], [wl.uw - 0.5, v1], [wl.ue, v1]]) - 0.3;
    const cuts = [];
    for (const d of P.doors) if (Math.abs(vm - d.v) < d.w) cuts.push([st.h, st.h + d.spring + Math.sqrt(d.w * d.w - (vm - d.v) * (vm - d.v))]);
    slices.push({ v0, v1, vm, top, foot, sp: spans(foot, top, cuts) });
  }
  for (let j = 0; j < slices.length; j++) {
    const c = slices[j], { v0, v1 } = c;
    for (const [y0, y1] of c.sp) {
      const stone = R.pick(STONE);
      M.ink(stone, SURF.stone, 0.1); face(W(wl.ue, y0, v0), W(wl.ue, y0, v1), W(wl.ue, y1, v1), W(wl.ue, y1, v0), [1, 0, 0], [0.85, 0.85, 1, 1]);
      M.ink(stone, SURF.stone, 0.1); face(W(wl.uw, y0, v0), W(wl.uw, y0, v1), W(wl.uw, y1, v1), W(wl.uw, y1, v0), [-1, 0, 0], [0.85, 0.85, 1, 1]);
      M.ink(R.pick(STONE), SURF.block, 0.1); face(W(wl.uw, y1, v0), W(wl.ue, y1, v0), W(wl.ue, y1, v1), W(wl.uw, y1, v1), [0, 1, 0]);
      if (y0 > c.foot + 0.01) face(W(wl.uw, y0, v0), W(wl.ue, y0, v0), W(wl.ue, y0, v1), W(wl.uw, y0, v1), [0, -1, 0], [0.6, 0.6, 0.6, 0.6]);
      Z.box(P.x + wu, P.z + c.vm, whu, (v1 - v0) / 2 + 0.01, 0, F + y0 - (y0 <= c.foot + 0.01 ? 1 : 0), F + y1);
      Z.floor(P.x + wu, P.z + c.vm, whu, (v1 - v0) / 2 + 0.01, 0, F + y1);
    }
    /* where this slice is solid and the next is not, or the wall ends */
    const nx = slices[j + 1], pv = slices[j - 1];
    for (const [s, e] of c.sp) for (const [s2, e2] of spans(s, e, nx ? nx.sp : [])) { M.ink(R.pick(STONE), SURF.stone, 0.1); face(W(wl.uw, s2, v1), W(wl.ue, s2, v1), W(wl.ue, e2, v1), W(wl.uw, e2, v1), [0, 0, 1], [0.75, 0.75, 0.75, 0.75]); }
    for (const [s, e] of c.sp) for (const [s2, e2] of spans(s, e, pv ? pv.sp : [])) { M.ink(R.pick(STONE), SURF.stone, 0.1); face(W(wl.uw, s2, v0), W(wl.ue, s2, v0), W(wl.ue, e2, v0), W(wl.uw, e2, v0), [0, 0, -1], [0.75, 0.75, 0.75, 0.75]); }
  }
  /* the pier: buttresses either side of the tallest piece, as high as it, so its top is broad enough to stand on with a
     chest; and the pilasters on the stage side, standing as high as the wall does, and a band of moulding along it */
  const pr = P.pier, ptop = wallTop((pr.v0 + pr.v1) / 2, P);
  for (const [ua, ub] of [[wl.uw - pr.out, wl.uw], [wl.ue, wl.ue + pr.out]]) {
    const g = lowG([[ua, pr.v0], [ub, pr.v1]]), um = (ua + ub) / 2, hu = (ub - ua) / 2, hv = (pr.v1 - pr.v0) / 2, vm = (pr.v0 + pr.v1) / 2;
    M.ink(R.pick(STONE), SURF.stone, 0.1).at(...W(um, (g + ptop) / 2, vm)).box(0, 0, 0, hu, (ptop - g) / 2, hv, 0, 0.85);
    Z.box(P.x + um, P.z + vm, hu, hv, 0, F + g - 1, F + ptop); Z.floor(P.x + um, P.z + vm, hu, hv, 0, F + ptop);
  }
  for (const v of [-18, -11.5, -2.9, 11.5, 18]) {
    const t = Math.min(6.2, wallTop(v, P)); if (t < 2.2 || (v > pr.v0 - 0.5 && v < pr.v1 + 0.5)) continue;
    M.ink(R.pick(STONE), SURF.carved, 0.08).at(...W(wl.ue + 0.13, (st.h + t) / 2, v)).box(0, 0, 0, 0.13, (t - st.h) / 2, 0.32, 0, 0.9);
    Z.box(P.x + wl.ue + 0.13, P.z + v, 0.13, 0.32, 0, F + st.h - 0.5, F + t);
  }
  for (const c of slices) if (c.top >= 6.5 && !(c.vm > pr.v0 && c.vm < pr.v1)) { M.ink(0x8f887a, SURF.carved, 0.06).at(...W(wl.ue + 0.12, 6.05, c.vm)).box(0, 0, 0, 0.12, 0.16, (c.v1 - c.v0) / 2, 0, 0.9); }
  /* dark under each door's arch: the stone of its reveal drawn darker, a hand inside the faces */
  for (const d of P.doors) {
    const crown = st.h + d.spring + d.w; if (crown > wallTop(d.v, P) - 0.2) continue;
    M.ink(DARK, SURF.plain, 0.03); M.m.identity();
    for (let i = 0; i < 8; i++) { const a0 = Math.PI * i / 8, a1 = Math.PI * (i + 1) / 8, y0 = st.h + d.spring + Math.sin(a0) * d.w, y1 = st.h + d.spring + Math.sin(a1) * d.w, v0 = d.v - Math.cos(a0) * d.w, v1 = d.v - Math.cos(a1) * d.w;
      face(W(wl.uw + 0.02, y0, v0), W(wl.ue - 0.02, y0, v0), W(wl.ue - 0.02, y1, v1), W(wl.uw + 0.02, y1, v1), [0, -1, 0], [0.5, 0.5, 0.5, 0.5]); }
  }

  /* ---- the passage over the north entrance: a slab from the end of the wall to the north wing's ends, its top level with
     the eighth row; under it the entrance is open to walk through */
  { const ps = P.pass, top = rowTop(8, P), vm = (ps.v0 + ps.v1) / 2, hv = (ps.v1 - ps.v0) / 2, u0 = wl.ue, u1 = 0, um = (u0 + u1) / 2, hu = (u1 - u0) / 2;
    M.ink(R.pick(STONE), SURF.stone, 0.1).at(...W(um, (ps.y0 + top) / 2, vm)).box(0, 0, 0, hu, (top - ps.y0) / 2, hv, 0, 0.7);
    for (let i = 0; i < 4; i++) { M.ink(R.pick(TIER), SURF.block, 0.1); face(W(u0 + i * hu / 2, top + 0.01, ps.v0), W(u0 + (i + 1) * hu / 2, top + 0.01, ps.v0), W(u0 + (i + 1) * hu / 2, top + 0.01, ps.v1), W(u0 + i * hu / 2, top + 0.01, ps.v1), [0, 1, 0]); }
    Z.box(P.x + um, P.z + vm, hu, hv, 0, F + ps.y0, F + top); Z.floor(P.x + um, P.z + vm, hu + 0.05, hv, 0, F + top);
    /* a ledge of the wall's moulding under it on each side, and a voussoir or two fallen out of its underside below */
    for (let i = 0; i < 3; i++) { const u = u0 + 0.8 + R() * (hu * 2 - 1.6), v = vm + (R() - 0.5) * 3.5, g = G(u, v), [x, z] = theatreAt(u, v, P); M.ink(R.pick(STONE), SURF.block, 0.12).at(x, F + g + 0.18, z, R() * 6).box(0, 0, 0, 0.45, 0.2, 0.3, 0.2, 0.8); } }

  /* ---- outside, behind the wall: a heap of fallen masonry up to the middle door's sill from the meadow, a block a step;
     and the rubble of the fallen south end, in front of the wall and behind it, with two column drums on the stage */
  const heap = [];
  { const gu = wl.uw - 0.75, gd = G(gu - 1.4, 0), rise = st.h - gd, n = Math.max(2, Math.ceil(rise / 0.95));
    for (let k = n - 1; k >= 1; k--) {
      const tp = gd + rise * k / n, u = gu - (n - 1 - k) * 1.25, v = (k % 2 ? 0.25 : -0.3), g0 = G(u, v), yaw = (k % 2 ? 0.1 : -0.12), [x, z] = theatreAt(u, v, P);
      M.ink(R.pick(STONE), SURF.block, 0.12).at(x, F + (tp + g0 - 0.3) / 2, z, yaw).box(0, 0, 0, 0.72, (tp - g0 + 0.3) / 2, 1.0, 0, 0.85);
      Z.box(x, z, 0.72, 1.0, yaw, F + g0 - 1, F + tp - 0.3); Z.floor(x, z, 0.72, 1.0, yaw, F + tp); heap.push({ x, z, y: F + tp });
    } }
  for (let i = 0; i < 70; i++) {
    const front = R() < 0.55, v = 7.5 + R() * 14, u = front ? wl.ue + 0.3 + R() * 4.2 : wl.uw - 0.4 - R() * 5, onStage = front && u < st.u1 && Math.abs(v) < st.hv;
    const g = onStage ? st.h : G(u, v), sz = 0.18 + R() * 0.42, [x, z] = theatreAt(u, v, P);
    M.ink(R.pick(STONE), SURF.block, 0.14).at(x, F + g + sz * 0.42, z, R() * 6).box(0, 0, 0, sz * 1.6, sz * 0.62, sz, (R() - 0.5) * 0.5, 0.8);
    if (sz > 0.42) Z.circle(x, z, sz * 1.3, F + g - 1, F + g + sz * 1.0);
  }
  for (const [u, v, yaw] of [[-3.2, -11.5, 0.4], [-2.4, 12.2, -1.2]]) {   /* two drums of a column that stood before the wall, lying */
    const [x, z] = theatreAt(u, v, P); M.ink(R.pick(STONE), SURF.carved, 0.08).at(x, F + st.h + 0.36, z, yaw); M.m.multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)); M.drum(0, -0.7, 0, 0.36, 0.36, 1.4, 10, true, 1); M.m.multiply(new THREE.Matrix4().makeRotationZ(Math.PI)); M.drum(0, 0.69, 0, 0.36, 0.36, 0.01, 10, true, 1);   /* (as drums turned on their sides: `log` in kit.js draws its faces inside out; Session 3666) */
    Z.circle(x, z, 0.6, F + st.h - 0.5, F + st.h + 0.72);
  }
  /* moss in tufts along the wall's top */
  for (let i = 0; i < 26; i++) { const c = R.pick(slices); if (c.top < 4) continue; const [x, z] = theatreAt(wu + (R() - 0.5) * 1.0, c.vm, P); M.ink(R.pick(MOSS), SURF.block, 0.15).at(x, F + c.top + 0.01, z, R() * 6).box(0, 0, 0, 0.1 + R() * 0.18, 0.01, 0.08 + R() * 0.15, 0, 1); }

  /* the chest, on the pier's top at its south end, facing back along the wall the way one comes */
  const [cx, cz] = theatreAt(wu, P.chest.v, P);
  const chest = { id: P.id, x: cx, z: cz, yaw: 0, reach: P.reach };

  const mesh = M.mesh('theatre'); scene.add(mesh);
  return { mesh, chest, base: F, heap, slices };   /* (`heap`: the blocks behind the middle door, highest first; for a check) */
}
