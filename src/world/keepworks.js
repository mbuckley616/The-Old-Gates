/* global THREE */
// The unfinished keep (Session 3889; backlog 1.14, "a land worth leaving the road for"): on the high ground in the vale's far
// west at (−900, 205), the widest stretch left that one can walk to, about 170 m from anything to find or fight. Somebody
// began a castle here to hold the way west, and stopped. The keep's four walls stand at four heights: the north at 13 m, the
// east at 11.5, the west at 9.5 and the south at a ragged three or four, with its door; the builders' scaffold still rings it,
// poles lashed with ledgers and putlogs and a walkway of boards that climbs round three of its faces, as a mason's ramp did
// before ladders were trusted with stone; and on a working floor of joists laid across the keep's north half at the top, the
// treadwheel crane that lifted every block, its jib out over the north face and its rope broken. Round it the bailey that was
// marked out and never raised: footings a man's height at most, two drums for a gatehouse, the masons' lodge fallen in,
// stacks of cut stone that will never be laid, a mortar pit gone hard.
// The way up is the scaffold: from the grass south of the west face up its walkway; along the west face, where the boards
// are gone over a stretch before the corner, a running jump; up the north face and the east, to the east wall's top; along
// it, a drop into the keep's well on one side and the scaffold's top on the other, and up the stepped courses where it meets
// the north wall, onto the working floor, the crane and the chest. Everything stands ON the land as it is: no height of the
// vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* The keep's own frame: `x` east, `z` south (the yaw turns it a little). `keep` its walls: half the outer size, their
   thickness, and each wall's top over the base. `walk` the scaffold's walkway (its inner edge off the wall's face, its
   width), the heights of its two landings, and where along the west face its boards are gone (`gap`, of z). `start` where
   its first run leaves the grass (z), `crop` the courses stepped up the east wall's north end to the north wall. `deck` the
   working floor across the north half; `wheel` the crane's treadwheel on it (x span, z span, radius); `chest` on the deck.
   `bailey` the footings' half sizes and the gate's half width. `from` where the jump-in stands */
export const KEEPWORKS = {
  id: 'keepworks', x: -900, z: 205, yaw: 0.05, reach: 2,
  keep: { h: 6, t: 2.2, top: { n: 13, e: 11.5, w: 9.5, s: 3.6 }, door: { x: -1.1, hw: 1.1, h: 3.1 } },
  walk: { off: 0.3, w: 1.6, l1: 3.5, l2: 8.0, gap: [-5.7, -3.1] },
  start: 10.5,
  crop: [[-3.0, 12.5], [-1.6, 12.0]],   /* the east wall's top stepped down from the north wall's: from each z on south, this height, for 1.4 m */
  deck: { z0: -3.8, z1: -0.6 },
  wheel: { x: [-3.0, -1.8], z: [-3.3, -1.1], r: 1.6 },
  chest: [1.0, -1.7],
  bailey: { x0: -22, x1: 22, z0: -18, z1: 28, gate: 3.2 },
  from: [-10.5, 16],
};
const P0 = KEEPWORKS;
export function keepAt(lx, lz, P = P0) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* the keep's base: the highest land under it and its scaffold, so that no course is laid in the air */
export function keepBase(P = P0) {
  let hi = -1e9; const e = P.keep.h + P.walk.off + P.walk.w + 0.3;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { const [x, z] = keepAt(-e + 2 * e * i / 10, -e + 2 * e * j / 10, P); hi = Math.max(hi, Land.heightAt(x, z)); }
  return hi + 0.05;
}
/* the walkway's band off each face (inner, outer: of x on the west and east, of z on the north) */
const band = (P = P0) => { const a = P.keep.h + P.walk.off; return [a, a + P.walk.w]; };

/* What the keep does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in the bailey or round it,
   bare earth trodden about the keep's foot, the lodge and the stacks, and a cart track out toward the west road */
export function keepPaint(g, { stroke, disc }, P = P0) {
  for (const [lx, lz, r] of [[0, 0, 26], [0, 18, 24], [-16, 20, 12], [16, 20, 12], [0, -14, 14]]) { const [x, z] = keepAt(lx, lz, P); disc(x, z, r, '#0e0000', 5); }
  for (const [lx, lz, r] of [[0, 0, 9.5], [-18, 14, 4], [10, 14, 3.5], [4, 21, 2.5], [-7, 19, 3], [-1, 9, 3]]) { const [x, z] = keepAt(lx, lz, P); disc(x, z, r, '#400000', 2.5); }
  const way = [[0, 8.5], [0, 20], [0, 29], [6, 44], [22, 62], [46, 84], [74, 106]].map(([a, b]) => { const [x, z] = keepAt(a, b, P); return { x, z }; });
  stroke(way, 3.2, '#500000', 2);
}

const STONE = [0x9b958a, 0x928c80, 0xa39d90, 0x8a8478], STONEW = [0xaaa497, 0xb1ab9d, 0xa49e91];
const WOOD = [0x6d6152, 0x655a4c, 0x766a5a, 0x5e5447], GREYW = [0x857e72, 0x7b7469, 0x8e877a], DARKW = [0x4b4237, 0x453d33, 0x52483c];
const ROPE = 0x8c826c, IRON = [0x4a4844, 0x3f3e3b], LIME = [0xc9c4b6, 0xbdb8aa];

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
/* a round-ish beam from a to b (world points), `w` across: a pole, a ledger, a brace, a rope. Drawn only */
function beam(M, a, b, w, seg = 5) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1, u = [ux / L, uy / L, uz / L];
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ring = (p) => Array.from({ length: seg }, (_, i) => { const t = (i + 0.5) / seg * 6.283, cs = Math.cos(t) * w * 0.6, sn = Math.sin(t) * w * 0.6; return [p[0] + v[0] * cs + n[0] * sn, p[1] + v[1] * cs + n[1] * sn, p[2] + v[2] * cs + n[2] * sn]; });
  const A = ring(a), Bq = ring(b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; face(M, A[i], A[j], Bq[j], Bq[i], mid, 0.85, 1); }
  for (let i = 1; i < seg - 1; i++) { face(M, A[0], A[i], A[i + 1], null, b, 0.9, 0.9); face(M, Bq[0], Bq[i], Bq[i + 1], null, a, 0.9, 0.9); }
}

/* The walkway as a path of runs, each a stretch along one face: its own axis (`ax` 'z' along the west and east faces, 'x'
   along the north), where it runs from and to along that axis, its band across, and its height at either end (over the
   base). Used by the builder and by the jump-ins and checks that stand on it */
export function walkPlan(P = P0, B = keepBase(P)) {
  const [i0, i1] = band(P), W = P.walk;
  const g0 = Land.heightAt(...keepAt(-(i0 + i1) / 2, P.start, P)) - B + 0.05;
  return {
    base: B,
    runs: [
      /* along the west face, north from the grass to the gap's edge, then level to it; past the gap, level to the corner */
      { ax: 'z', side: -1, from: P.start, to: W.gap[1] + 0.5, y0: g0, y1: W.l1 },
      { ax: 'z', side: -1, from: W.gap[1] + 0.5, to: W.gap[1], y0: W.l1, y1: W.l1 },
      { ax: 'z', side: -1, from: W.gap[0], to: -i0, y0: W.l1, y1: W.l1 },
      /* along the north face, east, between the two corners' squares */
      { ax: 'x', side: -1, from: -i0, to: i0, y0: W.l1, y1: W.l2 },
      /* along the east face, south, to the stretch at its end level with the east wall's top, railed across its end */
      { ax: 'z', side: 1, from: -i0, to: 3.5, y0: W.l2, y1: P.keep.top.e },
      { ax: 'z', side: 1, from: 3.5, to: i0, y0: P.keep.top.e, y1: P.keep.top.e, end: true },
    ],

    band: [i0, i1],
  };
}

export function buildKeepworks(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('keepworks'), M = new Mesher(3889), yaw = P.yaw, W = (lx, lz) => keepAt(lx, lz, P);
  const B = keepBase(P), out = {}, K = P.keep, h = K.h, t = K.t, T = K.top, plan = walkPlan(P, B), [i0, i1] = plan.band;
  const pt = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, B + y, z]; };
  const g = (lx, lz) => H(...W(lx, lz)) - B;
  const gp = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, H(x, z) + y, z]; };
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, B, z, yaw + tw).box(0, y, 0, hx, hy, hz, tw ? 0 : 0, foot); M.at(0, 0, 0, 0); };
  const span = (x0, x1, z0, z1, y0, y1, foot = 0.84) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; if (y0 > y1) [y0, y1] = [y1, y0]; box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, foot); };
  const solid = (x0, x1, z0, z1, y0, y1) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y0, B + y1); };
  const floor = (x0, x1, z0, z1, y) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, B + y); };
  const lowest = (x0, x1, z0, z1) => { let lo = 1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) lo = Math.min(lo, g(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4)); return lo; };
  const stone = (k = STONE, surf = SURF.ruin) => M.ink(R.pick(k), surf, 0.12);
  const wood = (k = WOOD) => M.ink(R.pick(k), SURF.wood, 0.1);

  /* ---- the keep: four walls of dressed stone on a chamfered plinth, each stopped at its own height with its last course
     half laid, the blocks of the next waiting on it. The north and south walls run the whole width, the east and west
     between them. Putlog holes in rows where the scaffold's beams went into the wall; two slits in the north; the door in
     the south, under a lintel */
  /* each wall as pieces of its length, each with its own top: the east wall runs the keep's whole depth and is stepped up
     at its north end to the north wall's height (`crop`), the north and south walls run between the west wall's line and it */
  const D = K.door, ix = h - t, crop = [...P.crop].sort((p, q) => p[0] - q[0]);
  const walls = [
    { id: 'n', x0: -h, x1: ix, z0: -h, z1: -ix, parts: [[-h, ix, T.n]] },
    { id: 'w', x0: -h, x1: -ix, z0: -ix, z1: ix, parts: [[-ix, ix, T.w]] },
    { id: 'e', x0: ix, x1: h, z0: -h, z1: h, parts: [] },
    { id: 's', x0: -h, x1: ix, z0: ix, z1: h, parts: [[-h, D.x - D.hw, T.s], [D.x + D.hw, ix, T.s]] },
  ];
  /* the east wall's pieces, north to south: the corner at the north wall's height, then each step of `crop`, then the rest at its own */
  { let z = -h, y = T.n; for (const [zc, yc] of crop) { walls[2].parts.push([z, zc, y]); z = zc; y = yc; } walls[2].parts.push([z, crop.length ? z + 1.4 : h, y]); walls[2].parts.push([z + 1.4, h, T.e]); }
  out.walls = walls.map((w) => ({ id: w.id, parts: w.parts }));
  for (const w of walls) {
    const along = w.id === 'n' || w.id === 's';
    for (const [a0, a1, top0] of w.parts) {
      const [x0, x1, z0, z1] = along ? [a0, a1, w.z0, w.z1] : [w.x0, w.x1, a0, a1], lo = lowest(x0, x1, z0, z1) - 0.5;
      if (w.id === 's') {
        /* the south wall: ragged along its top either side of the door */
        let x = x0; while (x < x1 - 0.05) { const e = Math.min(x1, x + R.range(1.4, 2.6)), top = top0 + R.range(-0.9, 0.4); stone(); span(x, e, z0, z1, lo, top); solid(x, e, z0, z1, lo, top); x = e; }
        continue;
      }
      stone(); span(x0, x1, z0, z1, lo, top0 - 0.55); solid(x0, x1, z0, z1, lo, top0); floor(x0, x1, z0, z1, top0);
      /* the last course, laid block by block; here and there a block not yet set, or set and not yet bedded */
      let a = a0; while (a < a1 - 0.05) {
        const b = Math.min(a1, a + R.range(0.9, 1.6)), miss = R() < 0.08 && a > a0 + 1 && b < a1 - 1;
        if (!miss) { stone(R() < 0.25 ? STONEW : STONE, SURF.block); const y1 = top0 - (R() < 0.1 ? 0.04 : 0); if (along) span(a + 0.015, b - 0.015, z0, z1, top0 - 0.56, y1); else span(x0, x1, a + 0.015, b - 0.015, top0 - 0.56, y1); }
        a = b;
      }
    }
  }
  /* the door's lintel laid and the course over it begun, its jambs dressed paler */
  { const z0 = ix, z1 = h; stone(STONEW, SURF.block); span(D.x - D.hw - 0.5, D.x + D.hw + 0.5, z0 + 0.1, z1 - 0.1, D.h, D.h + 0.45); solid(D.x - D.hw - 0.5, D.x + D.hw + 0.5, z0, z1, D.h, D.h + 0.45);
    stone(); span(D.x - D.hw - 0.4, D.x + 0.4, z0, z1, D.h + 0.45, D.h + 0.95); solid(D.x - D.hw - 0.4, D.x + 0.4, z0, z1, D.h + 0.4, D.h + 0.95);
    for (const s of [-1, 1]) { stone(STONEW, SURF.block); span(D.x + s * D.hw, D.x + s * (D.hw + 0.32), z1 - 0.02, z1 + 0.04, lowest(D.x - D.hw, D.x + D.hw, z0, z1) - 0.2, D.h); } }
  /* the plinth: a chamfered skirt round the outer faces, broken at the door */
  for (const [x0, x1, z0, z1] of [[-h - 0.3, h + 0.3, -h - 0.35, -h + 0.1], [-h - 0.35, -h + 0.1, -h, h], [h - 0.1, h + 0.35, -h, h], [-h - 0.3, D.x - D.hw - 0.3, h - 0.1, h + 0.35], [D.x + D.hw + 0.3, h + 0.3, h - 0.1, h + 0.35]]) { stone(STONE, SURF.block); span(x0, x1, z0, z1, lowest(x0, x1, z0, z1) - 0.5, 0.75); }
  /* putlog holes in rows on the outer faces, where the scaffold's beams go in; the arrow slits in the north wall */
  M.ink(0x2a2723, SURF.plain, 0.04);
  for (const w of walls) {
    if (w.id === 's') continue; const top = Math.min(...w.parts.map((q) => q[2]));
    for (let y = 2.0; y < top - 0.8; y += 1.9) for (let a = -h + 1.2; a < h - 0.8; a += 2.3) {
      if (w.id === 'n') span(a - 0.12, a + 0.12, -h - 0.02, -h + 0.06, y - 0.12, y + 0.12);
      else { const xf = w.id === 'w' ? -h : h, s = Math.sign(xf); span(xf + 0.02 * s, xf - 0.06 * s, a - 0.12, a + 0.12, y - 0.12, y + 0.12); }
    }
  }
  for (const lx of [-2.6, 1.6]) { M.ink(0x1e1c19, SURF.plain, 0.03); span(lx - 0.09, lx + 0.09, -h - 0.03, -h + 0.08, 5.2, 7.0); stone(STONEW, SURF.block); span(lx - 0.35, lx + 0.35, -h - 0.04, -h + 0.02, 7.0, 7.25); }

  /* ---- inside: the joists of a first floor never boarded, a heap of rubble and sand, a ladder left against the west wall;
     and at the top the working floor across the north half, joists into the walls and boards over them, where the crane stands */
  {
    const D = P.deck;
    for (let lx = -ix + 0.7; lx < ix - 0.3; lx += 1.6) { wood(DARKW); span(lx - 0.13, lx + 0.13, -ix - 0.3, ix + 0.3, 5.6, 5.88); }
    for (let i = 0; i < 26; i++) { const lx = R.range(-ix + 0.6, ix - 0.6), lz = R.range(-ix + 0.6, ix - 0.6), y = g(lx, lz); stone(R() < 0.3 ? STONEW : STONE, SURF.block); box(lx, y + R.range(0.1, 0.25), lz, R.range(0.2, 0.5), R.range(0.12, 0.25), R.range(0.18, 0.4), R.range(-1, 1)); }
    { M.ink(0x9e9077, SURF.plain, 0.1); const c = gp(-1.5, 0, 2.3); M.at(c[0], c[1] - 0.2, c[2], 0).drum(0, 0, 0, 1.9, 0.3, 0.9, 9, true); M.at(0, 0, 0, 0); }
    { wood(GREYW); const a = gp(-ix + 1.6, 0, 1.6), b = pt(-ix + 0.12, 5.4, 1.2), a2 = gp(-ix + 1.6, 0, 2.2), b2 = pt(-ix + 0.12, 5.4, 1.8); beam(M, a, b, 0.09); beam(M, a2, b2, 0.09); for (let k = 1; k < 12; k++) { const f = k / 12; beam(M, [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], [a2[0] + (b2[0] - a2[0]) * f, a2[1] + (b2[1] - a2[1]) * f, a2[2] + (b2[2] - a2[2]) * f], 0.05, 4); } }
    /* the working floor */
    for (let lx = -ix + 0.4; lx < ix; lx += 1.2) { wood(DARKW); span(lx - 0.14, lx + 0.14, -h + 0.6, D.z1 + 0.3, T.n - 0.42, T.n - 0.12); }
    for (let lz = D.z0; lz < D.z1 - 0.05; lz += 0.32) { wood(R() < 0.3 ? GREYW : WOOD); span(-ix, ix, lz + 0.01, Math.min(D.z1, lz + 0.31), T.n - 0.12, T.n - 0.02 + (R() < 0.06 ? 0.04 : 0)); }
    floor(-ix, ix, D.z0, D.z1, T.n - 0.02);
    out.deck = { y: B + T.n - 0.02, z: [D.z0, D.z1] };
  }

  /* ---- the scaffold: standards (poles) along the walkway's outer edge and a row at its inner edge by the wall; a ledger
     along under each run, putlogs across from the wall into it, braces crossed between the poles; the walkway of boards
     laid across the putlogs, a hand rail lashed at the outer edge. Along the west face the boards are gone over `gap`:
     the putlogs are bare there, and two boards hang from their lashings */
  {
    const runs = plan.runs, Wk = P.walk;
    /* a point of the walkway, across `c` (0 the inner edge, 1 the outer) at `a` along the run */
    const at = (r, a, c, dy = 0) => { const f = (a - r.from) / (r.to - r.from || 1), y = r.y0 + (r.y1 - r.y0) * f + dy, off = i0 + (i1 - i0) * c; return r.ax === 'z' ? pt(r.side * off, y, a) : pt(a, y, r.side * off); };
    const yOn = (r, a) => r.y0 + (r.y1 - r.y0) * (a - r.from) / (r.to - r.from || 1);
    for (const r of runs) {
      const lo = Math.min(r.from, r.to), hi = Math.max(r.from, r.to), len = hi - lo, n = Math.max(1, Math.round(len / 0.34));
      const isGap = (a) => r.ax === 'z' && r.side < 0 && a > Wk.gap[0] - 0.01 && a < Wk.gap[1] + 0.01;
      /* the boards, each across the walkway, following its slope */
      for (let k = 0; k < n; k++) {
        const a0 = lo + k * len / n, a1 = lo + (k + 1) * len / n - 0.03, am = (a0 + a1) / 2; if (isGap(am)) continue;
        const ya = yOn(r, a0), yb = yOn(r, a1); wood(R() < 0.35 ? GREYW : WOOD);
        const c0 = R.range(-0.04, 0.02), c1 = 1 + R.range(-0.02, 0.06);
        const q = (a, c, y) => (r.ax === 'z' ? pt(r.side * (i0 + (i1 - i0) * c), y, a) : pt(a, y, r.side * (i0 + (i1 - i0) * c)));
        const p00 = q(a0, c0, ya), p01 = q(a0, c1, ya), p10 = q(a1, c0, yb), p11 = q(a1, c1, yb), dn = (p) => [p[0], p[1] - 0.06, p[2]], mid = q(am, 0.5, (ya + yb) / 2 - 0.5);
        face(M, p00, p01, p11, p10, mid, 1, 1); face(M, dn(p00), dn(p01), dn(p11), dn(p10), q(am, 0.5, (ya + yb) / 2 + 0.5), 0.8, 0.8);
        face(M, p00, p01, dn(p01), dn(p00), q(am, 0.5, (ya + yb) / 2), 0.85, 0.85); face(M, p10, p11, dn(p11), dn(p10), q(am, 0.5, (ya + yb) / 2), 0.85, 0.85);
      }
      /* walked: a floor for each stretch with boards, the gap left out */
      const pieces = r.ax === 'z' && r.side < 0 && lo < Wk.gap[0] && hi > Wk.gap[1] ? [[lo, Wk.gap[0]], [Wk.gap[1], hi]] : [[lo, hi]];
      for (const [p, q] of pieces) {
        const cxz = (p + q) / 2, mid = (i0 + i1) / 2 * r.side, [wx, wz] = r.ax === 'z' ? W(mid, cxz) : W(cxz, mid);
        const hx = r.ax === 'z' ? (i1 - i0) / 2 + 0.05 : (q - p) / 2, hz = r.ax === 'z' ? (q - p) / 2 : (i1 - i0) / 2 + 0.05;
        const f0 = r.from, f1 = r.to, y0 = r.y0, y1 = r.y1;
        Z.floor(wx, wz, hx, hz, yaw, r.ax === 'z' ? (lx, lz) => B + y0 + (y1 - y0) * (cxz + lz - f0) / (f1 - f0 || 1) : (lx) => B + y0 + (y1 - y0) * (cxz + lx - f0) / (f1 - f0 || 1));
      }
      /* the hand rail at the outer edge, solid to a hip's height, poles at each end of the run and every 2.4 m */
      const nP = Math.max(1, Math.round(len / 2.4));
      for (let k = 0; k <= nP; k++) {
        const a = lo + k * len / nP, top = at(r, a, 1.04, 1.15), foot = r.ax === 'z' ? gp(r.side * (i1 + 0.04), -0.3, a) : gp(a, -0.3, r.side * (i1 + 0.04));
        wood(GREYW); beam(M, foot, [top[0], top[1] + 1.2, top[2]], 0.16, 6); Z.circle(foot[0], foot[2], 0.1, foot[1], top[1] + 2.3);
        /* the inner row by the wall, shorter: each ends under the walkway, a putlog from it into the wall */
        const fi = r.ax === 'z' ? gp(r.side * (i0 + 0.12), -0.3, a) : gp(a, -0.3, r.side * (i0 + 0.12)), ti = at(r, a, 0.08, -0.12);
        wood(GREYW); beam(M, fi, ti, 0.13, 5);
        const w0 = r.ax === 'z' ? pt(r.side * (h - 0.25), yOn(r, a) - 0.12, a) : pt(a, yOn(r, a) - 0.12, r.side * (h - 0.25)), w1 = at(r, a, 1.08, -0.12);
        wood(DARKW); beam(M, w0, w1, 0.12, 4);
        /* the lifts below: a putlog and a ledger every 1.9 m down the pole, where earlier walkways were laid and taken up */
        for (let y = yOn(r, a) - 1.9; y > g(...(r.ax === 'z' ? [r.side * i1, a] : [a, r.side * i1])) + 0.6; y -= 1.9) { wood(DARKW); beam(M, r.ax === 'z' ? pt(r.side * (h - 0.2), y, a) : pt(a, y, r.side * (h - 0.2)), r.ax === 'z' ? pt(r.side * (i1 + 0.1), y, a) : pt(a, y, r.side * (i1 + 0.1)), 0.1, 4); }
        if (k < nP) {
          const b = lo + (k + 1) * len / nP;
          wood(GREYW); beam(M, at(r, a, 1.04, 1.05), at(r, b, 1.04, 1.05), 0.09, 4); beam(M, at(r, a, 1.04, 0.55), at(r, b, 1.04, 0.55), 0.07, 4);
          wood(DARKW); beam(M, at(r, a, 1.06, -0.14), at(r, b, 1.06, -0.14), 0.12, 4);
          /* a brace from each pole's foot up to the next one's ledger */
          wood(DARKW); beam(M, foot, at(r, b, 1.06, -0.3), 0.1, 4);
          const r0 = at(r, a, 1.04, 0), r1 = at(r, b, 1.04, 0);
          Z.wall(r0[0], r0[2], r1[0], r1[2], 0.12, Math.min(r0[1], r1[1]) - 0.4, Math.max(r0[1], r1[1]) + 1.15);
        }
      }
      /* the last stretch's open end is railed across */
      if (r.end) { const e = r.to, c0 = at(r, e, 0, 0), c1 = at(r, e, 1.04, 0); wood(GREYW); beam(M, [c0[0], c0[1] + 1.05, c0[2]], [c1[0], c1[1] + 1.05, c1[2]], 0.09, 4); }
    }
    /* the walkway's ends: the corner squares are boarded and railed on their two open sides */
    for (const [sx, sz, y] of [[-1, -1, Wk.l1], [1, -1, Wk.l2]]) {
      const xa = sx * i0, xb = sx * i1, za = sz * i0, zb = sz * i1;
      for (let k = 0; k < 5; k++) { const z0 = za + (zb - za) * k / 5, z1 = za + (zb - za) * (k + 1) / 5 - 0.03 * sz; wood(R() < 0.4 ? GREYW : WOOD); span(xa, xb, z0, z1, y - 0.06, y); }
      floor(xa, xb, za, zb, y);
      for (const [ax, az, bx, bz] of [[xb, za, xb, zb], [xa, zb, xb, zb]]) { const a = pt(ax, y, az), b = pt(bx, y, bz); wood(GREYW); beam(M, [a[0], a[1] + 1.05, a[2]], [b[0], b[1] + 1.05, b[2]], 0.09, 4); Z.wall(a[0], a[2], b[0], b[2], 0.12, y + B - 0.4, y + B + 1.15); }
      const foot = gp(xb, -0.3, zb); wood(GREYW); beam(M, foot, pt(xb, y + 2.3, zb), 0.17, 6); Z.circle(foot[0], foot[2], 0.1, foot[1], B + y + 2.3);
    }
    /* the gap: two boards hanging from their lashings, one lying on the grass below */
    { const a = pt(-(i0 + 0.4), Wk.l1 - 0.05, Wk.gap[1] - 0.2); wood(GREYW); beam(M, a, [a[0] - 0.1, a[1] - 1.7, a[2] - 0.5], 0.08, 4); const b = pt(-(i1 - 0.3), Wk.l1 - 0.05, Wk.gap[0] + 0.3); beam(M, b, [b[0] + 0.2, b[1] - 1.3, b[2] + 0.6], 0.08, 4); }
    for (let i = 0; i < 5; i++) { const lz = R.range(Wk.gap[0], Wk.gap[1]), lx = -R.range(i1 - 0.5, i1 + 2.5); wood(GREYW); box(lx, g(lx, lz) + 0.05, lz, R.range(0.7, 0.9), 0.025, 0.12, R.range(-0.6, 0.6)); }
    /* the foot of the first run, where it leaves the grass: a wedge of boards and a stone under it */
    { const r = runs[0], e = r.from, y = r.y0; stone(STONE, SURF.block); box(-(i0 + i1) / 2, y - 0.25, e - 0.2, 0.7, 0.22, 0.35); }
    out.gap = Wk.gap;
  }

  /* ---- the treadwheel crane on the working floor: a wheel two men walked inside, its axle on two trestles, a drum on the
     axle that the rope wound on, and a jib from its frame out over the north face with a sheave at its head. The rope runs
     out over the sheave and hangs broken down the face; the block it last lifted lies on the grass at the foot */
  {
    const Wh = P.wheel, cx = (Wh.x[0] + Wh.x[1]) / 2, cz = (Wh.z[0] + Wh.z[1]) / 2, F = T.n - 0.02, r = Wh.r, ay = F + r + 0.25, n = 18;
    /* the wheel turns about an axle along x: its two rims, the treads between them, spokes */
    const ringPt = (x, i) => { const a = i / n * 6.283 + 0.1; return pt(x, ay + Math.sin(a) * r, cz + Math.cos(a) * r); };
    for (const x of Wh.x) for (let i = 0; i < n; i++) { wood(DARKW); beam(M, ringPt(x, i), ringPt(x, i + 1), 0.16, 4); }
    for (let i = 0; i < n; i++) { wood(WOOD); beam(M, ringPt(Wh.x[0], i + 0.5), ringPt(Wh.x[1], i + 0.5), 0.12, 4); }
    for (const x of Wh.x) for (let i = 0; i < 4; i++) { const a = i / 4 * 3.1416 + 0.3; wood(DARKW); beam(M, pt(x, ay - Math.sin(a) * r, cz - Math.cos(a) * r), pt(x, ay + Math.sin(a) * r, cz + Math.cos(a) * r), 0.13, 4); }
    /* the axle, out past the wheel to the drum and the trestles either side */
    const ax0 = Wh.x[0] - 0.6, ax1 = Wh.x[1] + 1.5; wood(DARKW); beam(M, pt(ax0, ay, cz), pt(ax1, ay, cz), 0.2, 6);
    { const d = pt(Wh.x[1] + 0.85, ay, cz); M.ink(R.pick(DARKW), SURF.wood, 0.08).at(d[0], d[1] - 0.35, d[2], yaw).drum(0, 0, 0, 0.36, 0.36, 0.7, 8, true); M.at(0, 0, 0, 0); M.ink(ROPE, SURF.plain, 0.05).at(d[0], d[1] - 0.25, d[2], yaw).drum(0, 0, 0, 0.4, 0.4, 0.5, 8, true); M.at(0, 0, 0, 0); }
    for (const x of [ax0 + 0.15, ax1 - 0.15]) for (const s of [-1, 1]) { wood(DARKW); beam(M, pt(x, F, cz + s * 1.0), pt(x, ay + 0.15, cz), 0.16, 4); }
    /* the jib: a post at the frame's north end, the jib's beam out north over the wall to a sheave, a stay back to the post's foot */
    const jx = Wh.x[1] + 0.85, post0 = pt(jx, F, -h + 1.0), post1 = pt(jx, F + 3.9, -h + 1.0), head = pt(jx, F + 4.6, -h - 3.4);
    wood(DARKW); beam(M, post0, post1, 0.24, 6); beam(M, pt(jx, F + 3.4, -h + 2.6), head, 0.2, 6); beam(M, pt(jx, F, cz + 0.4), post1, 0.14, 4); beam(M, head, pt(jx, F + 0.1, -h + 0.4), 0.1, 4);
    { M.ink(R.pick(IRON), SURF.plain, 0.05).at(head[0], head[1] - 0.25, head[2], yaw + 1.5708); M.drum(0, 0, 0, 0.3, 0.3, 0.12, 9, true); M.at(0, 0, 0, 0); }
    /* the rope: from the drum up to the sheave, and down the face to where it parted; the end frayed */
    M.ink(ROPE, SURF.plain, 0.05); beam(M, pt(jx, ay + 0.3, cz), [head[0], head[1] + 0.2, head[2]], 0.05, 4);
    { const end = pt(jx + 0.3, 6.2, -h - 3.25); beam(M, [head[0], head[1] - 0.3, head[2]], end, 0.05, 4); for (const d of [[-0.15, -0.3, 0.1], [0.12, -0.25, -0.08], [0, -0.35, 0]]) beam(M, end, [end[0] + d[0], end[1] + d[1], end[2] + d[2]], 0.02, 3); }
    /* the block it dropped, on the grass under the jib, a lewis still in its top and a broken putlog beside it */
    { const lx = jx + 0.4, lz = -h - 3.6, y = g(lx, lz); stone(STONEW, SURF.block); box(lx, y + 0.3, lz, 0.75, 0.38, 0.5, 0.3); M.ink(R.pick(IRON), SURF.plain, 0.05); const c = pt(lx, y + 0.7, lz); beam(M, c, [c[0], c[1] + 0.35, c[2]], 0.06, 4); solid(lx - 0.8, lx + 0.8, lz - 0.6, lz + 0.6, y - 0.3, y + 0.68); }
    solid(Wh.x[0] - 0.65, Wh.x[1] + 1.4, cz - r - 0.15, cz + r + 0.15, F - 0.1, ay + r + 0.2);
    solid(jx - 0.2, jx + 0.2, -h + 0.8, -h + 1.2, F - 0.1, F + 3.9);
    /* a mallet and a tub of wedges by the wheel, a coil of spare rope */
    wood(DARKW); box(0.2, F + 0.18, -3.2, 0.22, 0.18, 0.22); { M.ink(ROPE, SURF.plain, 0.05); const c = pt(-0.6, F, -1.0); M.at(c[0], c[1], c[2], 0).drum(0, 0, 0, 0.42, 0.42, 0.2, 10, true); M.at(0, 0, 0, 0); }
    out.wheel = { x: cx, z: cz, y: B + ay };
    const [qx, qz] = W(...P.chest), [tx, tz] = W(P.chest[0] + 3, P.chest[1]);
    out.chest = { id: P.id, x: qx, z: qz, y: B + F, yaw: Math.atan2(-(tx - qx), -(tz - qz)), reach: P.reach };   /* `y`: the working floor, high over the ground */
  }

  /* ---- the bailey that was never raised: footings two metres thick along a long square, a man's height at most and
     stepped down to nothing on its long east side, two drums begun for the gatehouse at the south, round stumps at its
     corners */
  {
    const Bl = P.bailey, legs = [
      [[Bl.x0, Bl.z0], [Bl.x1, Bl.z0], 1.6], [[Bl.x1, Bl.z0], [Bl.x1, Bl.z1], 0.6], [[Bl.x0, Bl.z1], [-Bl.gate - 2.4, Bl.z1], 1.3],
      [[Bl.gate + 2.4, Bl.z1], [Bl.x1, Bl.z1], 0.9], [[Bl.x0, Bl.z0], [Bl.x0, Bl.z1], 1.8],
    ];
    for (const [[ax, az], [bx, bz], hgt] of legs) {
      const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 3);
      for (let k = 0; k < n; k++) {
        const f0 = k / n, f1 = (k + 1) / n, x0 = ax + (bx - ax) * f0, x1 = ax + (bx - ax) * f1, z0 = az + (bz - az) * f0, z1 = az + (bz - az) * f1;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, gy = Math.min(g(x0, z0), g(x1, z1), g(mx, mz)), top = gy + hgt * R.range(0.35, 1.1) * (R() < 0.12 ? 0 : 1);
        if (top - gy < 0.15) continue;
        const ex = Math.abs(x1 - x0) > 0.1 ? [x0, x1] : [x0 - 1, x0 + 1], ez = Math.abs(z1 - z0) > 0.1 ? [z0, z1] : [z0 - 1, z0 + 1];
        stone(STONE, SURF.ruin); span(ex[0], ex[1], ez[0], ez[1], gy - 0.5, top); solid(ex[0], ex[1], ez[0], ez[1], gy - 0.5, top);
      }
    }
    for (const [lx, lz, rr, hh] of [[-Bl.gate - 2.4, Bl.z1, 2.7, 3.2], [Bl.gate + 2.4, Bl.z1, 2.7, 2.4], [Bl.x0, Bl.z0, 2.6, 1.8], [Bl.x1, Bl.z0, 2.6, 1.2], [Bl.x0, Bl.z1, 2.6, 1.5], [Bl.x1, Bl.z1, 2.6, 0.7]]) {
      const c = gp(lx, 0, lz), gy = c[1] - B; stone(STONE, SURF.ruin); M.at(c[0], c[1] - 0.6, c[2], 0).drum(0, 0, 0, rr, rr, hh + 0.6, 12, true); M.at(0, 0, 0, 0);
      Z.circle(c[0], c[2], rr, c[1] - 0.6, c[1] + hh); out.drums = (out.drums || 0) + 1; void gy;
    }
  }

  /* ---- the works in the bailey: the masons' lodge, a lean-to of posts and boards against the west footing, half its
     roof down, a banker of stone under what is left; stacks of cut blocks; the mortar pit, its lime gone hard; a sledge with
     a block still roped on it; chips of stone everywhere */
  {
    /* the lodge */
    const lx0 = -21, lx1 = -16, lz0 = 9, lz1 = 19, wy = (x, z) => g(x, z);
    for (const lz of [lz0, (lz0 + lz1) / 2, lz1]) { const a = gp(lx1, -0.3, lz); wood(DARKW); beam(M, a, [a[0], a[1] + 2.6 + (lz === lz1 ? -1.4 : 0), a[2]], 0.2, 6); Z.circle(a[0], a[2], 0.12, a[1], a[1] + 2.6); }
    for (let k = 0; k < 9; k++) { const z0 = lz0 + k * (lz1 - lz0) / 9, z1 = z0 + (lz1 - lz0) / 9 - 0.04, fall = z0 > (lz0 + lz1) / 2 + 0.5; if (fall && R() < 0.4) continue; wood(R() < 0.4 ? GREYW : WOOD); const ya = wy(lx0, z0) + 3.4, yb = wy(lx1, z0) + 2.6 - (fall ? 1.4 * (z0 - (lz0 + lz1) / 2) / ((lz1 - lz0) / 2) : 0); face(M, pt(lx0, ya, z0), pt(lx1 + 0.4, yb, z0), pt(lx1 + 0.4, yb, z1), pt(lx0, ya, z1), pt((lx0 + lx1) / 2, ya - 3, (z0 + z1) / 2), 1, 1); face(M, pt(lx0, ya - 0.05, z0), pt(lx1 + 0.4, yb - 0.05, z0), pt(lx1 + 0.4, yb - 0.05, z1), pt(lx0, ya - 0.05, z1), pt((lx0 + lx1) / 2, ya + 3, (z0 + z1) / 2), 0.75, 0.75); }
    { const y = g(-18.5, 12); stone(STONEW, SURF.block); span(-19.3, -17.7, 11, 13.4, y - 0.3, y + 0.85); solid(-19.3, -17.7, 11, 13.4, y - 0.3, y + 0.85); stone(STONEW, SURF.block); span(-19.0, -18.0, 11.6, 12.6, y + 0.85, y + 1.25); }
    /* stacks of cut blocks, three and four courses high, some spilt */
    for (const [cx, cz, nx, nz, nl] of [[9, 15, 3, 2, 3], [13, 10, 2, 2, 4], [-7, 19, 3, 2, 2], [14, 20, 2, 3, 2]]) {
      for (let l = 0; l < nl; l++) for (let i = 0; i < nx - (l > 1 ? 1 : 0); i++) for (let j = 0; j < nz; j++) {
        const bx = cx + (i - (nx - 1) / 2) * 1.05 + (l % 2) * 0.25, bz = cz + (j - (nz - 1) / 2) * 0.75, y = Math.max(g(cx, cz), g(bx, bz)) + l * 0.5;
        stone(R() < 0.4 ? STONEW : STONE, SURF.block); box(bx, y + 0.25, bz, 0.5, 0.24, 0.35, R.range(-0.04, 0.04));
      }
      const top = Math.max(g(cx, cz), g(cx + nx * 0.5, cz), g(cx - nx * 0.5, cz)) + nl * 0.5; solid(cx - nx * 0.55, cx + nx * 0.55, cz - nz * 0.4, cz + nz * 0.4, g(cx, cz) - 0.3, top);
      for (let s = 0; s < 3; s++) { const bx = cx + R.range(-2.2, 2.2), bz = cz + R.range(1, 2) * (R() < 0.5 ? -1 : 1) * nz * 0.5; stone(STONEW, SURF.block); box(bx, g(bx, bz) + 0.2, bz, 0.5, 0.24, 0.35, R.range(-1.4, 1.4)); }
    }
    /* the mortar pit: a ring of boards round grey lime gone hard */
    { const c = gp(4, 0, 21); M.ink(R.pick(LIME), SURF.plain, 0.06).at(c[0], c[1] - 0.1, c[2], 0).drum(0, 0, 0, 1.6, 1.6, 0.22, 12, true); M.at(0, 0, 0, 0); for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.283, a1 = (i + 1) / 10 * 6.283; wood(GREYW); beam(M, gp(4 + Math.cos(a0) * 1.7, 0.2, 21 + Math.sin(a0) * 1.7), gp(4 + Math.cos(a1) * 1.7, 0.2, 21 + Math.sin(a1) * 1.7), 0.12, 4); }
      wood(DARKW); beam(M, gp(5.2, 0.15, 20.6), gp(6.6, 1.3, 19.3), 0.06, 4); M.ink(R.pick(IRON), SURF.plain, 0.05); box(6.75, g(6.75, 19.2) + 1.35, 19.2, 0.12, 0.02, 0.18, 0.7); }
    /* the sledge: two runners, a deck, a block roped on */
    { const sx = 11, sz = 3.5 + 14.5, y = g(sx, sz); wood(DARKW); for (const d of [-0.55, 0.55]) span(sx - 1.8, sx + 1.6, sz + d - 0.1, sz + d + 0.1, y, y + 0.22); wood(); span(sx - 1.5, sx + 1.3, sz - 0.7, sz + 0.7, y + 0.22, y + 0.3); stone(STONEW, SURF.block); box(sx - 0.1, y + 0.62, sz, 0.8, 0.32, 0.5); M.ink(ROPE, SURF.plain, 0.05); for (const d of [-0.4, 0.4]) span(sx + d - 0.03, sx + d + 0.03, sz - 0.53, sz + 0.53, y + 0.3, y + 0.96); solid(sx - 1.8, sx + 1.6, sz - 0.75, sz + 0.75, y - 0.2, y + 0.94); }
    /* chips and spalls round the keep's foot and the banker */
    for (let i = 0; i < 70; i++) { const a = R() * 6.283, d = R.range(h + 2.2, h + 9), lx = R() < 0.25 ? -18.5 + R.range(-3, 3) : Math.cos(a) * d, lz = R() < 0.25 ? 12 + R.range(-3, 3) : Math.sin(a) * d; stone(STONEW, SURF.block); box(lx, g(lx, lz) + 0.04, lz, R.range(0.06, 0.2), R.range(0.03, 0.08), R.range(0.05, 0.16), R.range(-3, 3)); }
  }
  out.base = B;

  const mesh = M.mesh('keepworks'); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, plan, ...out };
}
