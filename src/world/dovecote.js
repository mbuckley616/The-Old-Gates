/* global THREE */
// The old dovecote (Session 4109; backlog 1.14, "a land worth leaving the road for"): on the level meadow at the foot of the
// rock face in the vale's west, at (−445, −392), where nothing to find or fight stood within about 120 m. A manor stood here
// once and is gone to its footings; what outlived it is its dovecote, a round tower of rubble stone, limewashed long ago, nine
// metres to its wall top, its inside walls holed from the floor to the top with a thousand nests, and in its middle the potence,
// the oak post that turned on a pivot with its arms and a ladder, for the keeper to reach every nest. Its conical roof is gone.
// The east side fell in, from the top to under three metres, into a heap of its own stones against the wall.
// The way up is the ruin: the heap, walked from the grass to the breach; the wall top north of the breach, which steps up as
// its courses broke, a step at a time, round toward the north; the full height of the ring from there round to the south;
// and from anywhere on the ring a running jump in over the void to the keeper's boarded floor at the top of the potence, with
// the chest. A walking jump falls nine metres to the earth inside; the low door in the south wall lets you out to try again.
// Stone and limewash, round, a building that was for birds: where the places before it were square, and for people. Doves
// sit on the wall top and go up as you come. Everything stands ON the land as it is: no height of the vale changes. Every
// size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* The dovecote's own frame: `x` east, `z` south (the yaw turns it a little); an angle `a` round it is the point
   (cos a, sin a), so the east is 0 and the north −π/2. `r` the tower's outer radius, `t` its wall's thickness, `h` its wall
   top over the base. `breach` the fallen east side: from `a0` to `a1`, its foot at `y`; `steps` how many steps its north
   edge climbs from there to the top, each `tread` of angle; `ragged` where its south edge stands again at the full height.
   `door` the low door in the south wall (its angle, half width, height). `deck` the keeper's floor on the potence (radius,
   height); `heap` the fallen stones outside the breach, from the wall out to `out`, `hw` across. `manor` the footings' place
   and half sizes; `well` its well. `from` where the jump-in stands; `chest` on the deck */
export const DOVECOTE = {
  id: 'dovecote', x: -445, z: -392, yaw: 0.1, reach: 2,
  r: 4.5, t: 0.9, h: 9.0,
  breach: { a0: -0.4, a1: 0.4, y: 2.8 },
  steps: { n: 14, tread: 0.128 },
  ragged: 0.78,
  door: { a: Math.PI / 2, hw: 0.6, h: 2.0 },
  deck: { r: 1.2, y: 8.9 },
  heap: { out: 11, hw: 1.35 },
  manor: { x: 17, z: 15, hx: 9, hz: 4.5, yaw: -0.25 },
  well: [6, 13],
  from: [17, 10],
  chest: [0, -0.72],
};
const P0 = DOVECOTE;
export function doveAt(lx, lz, P = P0) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* the tower's base: the highest land under it and its heap, so that no course is laid in the air */
export function doveBase(P = P0) {
  let hi = -1e9; const e = P.r + 0.4;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { const [x, z] = doveAt(-e + 2 * e * i / 10, -e + 2 * e * j / 10, P); hi = Math.max(hi, Land.heightAt(x, z)); }
  return hi + 0.05;
}
/* The wall's top, as pieces of the ring: [from angle, to angle, top over the base, walked]. The breach's foot; the steps
   up its north edge; the full height round by the west and the south; the south edge falling back into the breach in three
   ragged drops, each too tall to climb from the one under it. Angles run from −π to π, and the ring is closed */
export function wallPieces(P = P0) {
  const B = P.breach, S = P.steps, out = [[B.a0, B.a1, B.y, true]], rise = (P.h - B.y) / S.n;
  for (let i = 0; i < S.n; i++) { const a1 = B.a0 - i * S.tread, a0 = a1 - S.tread; out.push([a0, a1, B.y + rise * (i + 1), true]); }
  const top = B.a0 - S.n * S.tread;   /* where the steps reach the top, a little east of north-west */
  const k = Math.max(1, Math.round((top + 2 * Math.PI - P.ragged) / 0.09));
  for (let i = 0; i < k; i++) { const a1 = top - i * (top + 2 * Math.PI - P.ragged) / k, a0 = a1 - (top + 2 * Math.PI - P.ragged) / k; out.push([a0, a1, P.h, true]); }
  const drops = [[P.ragged, 0.66, 7.1], [0.66, 0.53, 5.0], [0.53, B.a1, 3.9]];
  for (const [a1, a0, y] of drops) out.push([a0, a1, y, true]);
  return out;
}
/* the angle a piece covers, put into −π..π */
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
/* the wall's top at an angle (over the base) */
export function wallTop(a, P = P0) { a = wrap(a); for (const [a0, a1, y] of wallPieces(P)) { const lo = wrap(a0), hi = lo + (a1 - a0); if ((a >= lo && a <= hi) || (a + 2 * Math.PI >= lo && a + 2 * Math.PI <= hi)) return y; } return P.h; }

/* What the dovecote does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock round the tower, its heap,
   the manor's footings and the well; bare earth trodden inside it, at its door and in the manor's rooms; a path from the
   door to where the house stood */
export function dovePaint(g, { stroke, disc }, P = P0) {
  for (const [lx, lz, r] of [[0, 0, 15], [7, 1, 9], [P.manor.x, P.manor.z, 15], [P.well[0], P.well[1], 5]]) { const [x, z] = doveAt(lx, lz, P); disc(x, z, r, '#0e0000', 5); }
  for (const [lx, lz, r] of [[0, 0, 4.4], [0, 5.4, 1.8], [P.manor.x, P.manor.z, 5]]) { const [x, z] = doveAt(lx, lz, P); disc(x, z, r, '#400000', 2); }
  const way = [[0, 5], [2, 9], [6, 12.5], [11, 14.5], [P.manor.x - 6, P.manor.z + 1]].map(([a, b]) => { const [x, z] = doveAt(a, b, P); return { x, z }; });
  stroke(way, 1.4, '#400000', 1.5);
}

const STONE = [0x8e877b, 0x857e72, 0x958e81, 0x7d776c], LIME = [0xc6bfaf, 0xbfb8a8, 0xccc5b6], DARK = 0x231f1b;
const WOOD = [0x6d6152, 0x655a4c, 0x766a5a, 0x5e5447], GREYW = [0x857e72, 0x7b7469, 0x8e877a], DARKW = [0x4b4237, 0x453d33, 0x52483c];
const SLATE = [0x5d5f63, 0x55575b, 0x64666a], IRON = [0x4a4844, 0x3f3e3b];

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
/* a square beam from a to b (world points), `w` across: the post, an arm, a rafter, a ladder's rail. Drawn only */
function beam(M, a, b, w, seg = 4) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = Math.hypot(ux, uy, uz) || 1, u = [ux / L, uy / L, uz / L];
  let v = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; { const k = Math.hypot(...v); v = v.map((e) => e / k); }
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ring = (p) => Array.from({ length: seg }, (_, i) => { const t = (i + 0.5) / seg * 6.283, cs = Math.cos(t) * w * 0.7, sn = Math.sin(t) * w * 0.7; return [p[0] + v[0] * cs + n[0] * sn, p[1] + v[1] * cs + n[1] * sn, p[2] + v[2] * cs + n[2] * sn]; });
  const A = ring(a), Bq = ring(b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; face(M, A[i], A[j], Bq[j], Bq[i], mid, 0.85, 1); }
  for (let i = 1; i < seg - 1; i++) { face(M, A[0], A[i], A[i + 1], null, b, 0.9, 0.9); face(M, Bq[0], Bq[i], Bq[i + 1], null, a, 0.9, 0.9); }
}

export function buildDovecote(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('dovecote'), M = new Mesher(4109), yaw = P.yaw, W = (lx, lz) => doveAt(lx, lz, P);
  const B = doveBase(P), out = {}, ro = P.r, ri = P.r - P.t, rm = (ro + ri) / 2;
  const pt = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, B + y, z]; };
  const g = (lx, lz) => H(...W(lx, lz)) - B;
  const gp = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, H(x, z) + y, z]; };   /* a point over the land itself */
  const polar = (r, a, y) => pt(r * Math.cos(a), y, r * Math.sin(a));
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, B, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); M.at(0, 0, 0, 0); };
  const stone = (k = STONE, surf = SURF.ruin) => M.ink(R.pick(k), surf, 0.1);
  const wood = (k = WOOD) => M.ink(R.pick(k), SURF.wood, 0.1);
  const centre = pt(0, P.h / 2, 0);
  const D = P.door, inDoor = (a) => Math.abs(wrap(a - D.a)) < D.hw / rm;
  /* where the limewash has held: a smooth field round the tower and up it, so that what has peeled is in patches that run
     together, more of them high up where the weather comes, and about the breach */
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28];
  const peel = (a, y) => 0.5 + 0.22 * Math.sin(a * 3 + y * 0.45 + ph[0]) + 0.16 * Math.sin(a * 7 - y * 0.9 + ph[1]) + 0.12 * Math.sin(a * 13 + y * 1.7 + ph[2]) + 0.08 * Math.sin(y * 2.9 - a * 5 + ph[3]);

  /* ---- the tower: the ring of wall, piece by piece, each laid in strips of at most five degrees so that it reads round.
     Outside, the limewash where it held and the rubble where it fell away, in patches a metre tall; inside, bare stone holed
     with nests; the top of each piece flat, walked. Each piece is solid in boxes along its arc, to 0.3 m under its top where
     it is walked (so one steps up it), with a floor at the top; the door is a gap under a lintel */
  const pieces = wallPieces(P), tops = [];
  for (const [a0, a1, top, walked] of pieces) {
    const n = Math.max(1, Math.ceil((a1 - a0) / 0.087));
    for (let i = 0; i < n; i++) {
      const s0 = a0 + (a1 - a0) * i / n, s1 = a0 + (a1 - a0) * (i + 1) / n, sm = (s0 + s1) / 2, door = inDoor(sm);
      const foot0 = Math.min(g(ro * Math.cos(s0), ro * Math.sin(s0)), g(ro * Math.cos(s1), ro * Math.sin(s1))) - 0.4, lo = door ? D.h : -0.25;
      /* the outer face: in bands a metre tall, each limewashed or bare by a roll of its own; under the door's lintel none */
      for (let y = door ? D.h : foot0; y < top - 0.01; ) {
        const y1 = Math.min(top, Math.floor(y * 2 + 1.001) / 2), bare = peel(sm, (y + y1) / 2) < 0.24 + 0.3 * (y / P.h) + (Math.abs(sm) < 0.9 ? 0.2 : 0);
        M.ink(R.pick(bare ? STONE : LIME), bare ? SURF.ruin : SURF.plaster, bare ? 0.1 : 0.05);
        face(M, polar(ro, s0, y), polar(ro, s1, y), polar(ro, s1, y1), polar(ro, s0, y1), centre, y < 0.5 ? 0.82 : 1, 1); y = y1;
      }
      /* the inner face, plain stone, down to the floor */
      stone(); face(M, polar(ri, s0, lo), polar(ri, s1, lo), polar(ri, s1, top), polar(ri, s0, top), polar(ro + 3, sm, top / 2), 0.8, 1);
      /* the top: flat, its cope a shade paler */
      stone(STONE, SURF.block); face(M, polar(ri, s0, top), polar(ri, s1, top), polar(ro, s1, top), polar(ro, s0, top), polar(rm, sm, top - 3), 1, 1);
      /* the solid and the floor: a box along the strip's chord */
      const [cx, cz] = W(rm * Math.cos(sm), rm * Math.sin(sm)), hz = rm * Math.sin((s1 - s0) / 2) + 0.06, hx = P.t / 2;
      Z.box(cx, cz, hx + 0.04, hz, yaw - sm, B + (door ? D.h : -1), B + (walked ? top - 0.3 : top));
      if (walked) Z.floor(cx, cz, hx, hz + 0.02, yaw - sm, B + top);
      tops.push([s0, s1, top]);
    }
  }
  /* where two pieces of different heights meet, the end of the higher one: an upright face across the wall */
  for (let i = 0; i < tops.length; i++) {
    const [, s1, t0] = tops[i], [, , t1] = tops[(i + 1) % tops.length]; if (Math.abs(t0 - t1) < 0.01) continue;
    const lo = Math.min(t0, t1), hi = Math.max(t0, t1); stone();
    face(M, polar(ri, s1, lo), polar(ro, s1, lo), polar(ro, s1, hi), polar(ri, s1, hi), polar(rm, s1 + (t0 > t1 ? -0.3 : 0.3), lo), 0.85, 1);
  }
  /* the door: its jambs through the wall, a stone lintel, a wooden door lying in the grass outside, off its hinges */
  {
    const aL = D.a - D.hw / rm, aR = D.a + D.hw / rm;
    for (const a of [aL, aR]) { stone(); face(M, polar(ri, a, -0.2), polar(ro, a, -0.2), polar(ro, a, D.h), polar(ri, a, D.h), polar(rm, D.a, 0.9), 0.85, 1); }
    stone(STONE, SURF.block); face(M, polar(ri, aL, D.h), polar(ro, aL, D.h), polar(ro, aR, D.h), polar(ri, aR, D.h), polar(rm, D.a, 0.5), 0.8, 0.8);
    const [lx, lz] = [ro * Math.cos(D.a), ro * Math.sin(D.a)]; M.ink(R.pick(STONE), SURF.block, 0.06); box(lx * 1.01, D.h + 0.18, lz * 1.01, D.hw + 0.35, 0.18, 0.12, 0);
    wood(DARKW); box(0.9, g(0.9, ro + 1.3) + 0.06, ro + 1.3, 0.55, 0.05, 0.9, 0.35);
    for (const dz of [-0.5, 0.45]) { M.ink(R.pick(IRON), SURF.plain, 0.05); box(0.9 + dz * 0.3, g(0.9, ro + 1.3 + dz) + 0.12, ro + 1.3 + dz, 0.5, 0.012, 0.04, 0.35); }
    out.door = W(0, ro);
  }
  /* the rat courses outside: two bands of dressed stone round the tower that no rat climbs past, where the wall still stands */
  for (const y of [3.1, 6.3]) for (const [s0, s1, top] of tops) {
    if (top < y + 0.25) continue; const sm = (s0 + s1) / 2, [x, z] = W((ro + 0.1) * Math.cos(sm), (ro + 0.1) * Math.sin(sm));
    M.ink(R.pick(LIME), SURF.block, 0.04).at(x, B + y, z, yaw - sm).box(0, 0, 0, 0.16, 0.09, ro * Math.sin((s1 - s0) / 2) + 0.03); M.at(0, 0, 0, 0);
  }
  /* the nests: rows of holes in the inner face from knee height to the top, every other row with its little ledge; none where
     the wall has fallen or over the door */
  {
    const rows = 19, dy = 0.42, n = 54;
    for (let k = 0; k < rows; k++) {
      const y = 0.7 + k * dy;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI + (i + (k % 2 ? 0.5 : 0)) / n * 2 * Math.PI; if (wallTop(a, P) < y + 0.35 || (inDoor(a) && y < D.h + 0.5) || R() < 0.04) continue;
        const da = 0.075 / ri, q = ri - 0.012; M.ink(DARK, SURF.plain, 0.15);
        face(M, polar(q, a + da, y), polar(q, a - da, y), polar(q, a - da, y + 0.18), polar(q, a + da, y + 0.18), polar(ro + 3, a, y), 1, 1);
        if (k % 2 === 0) { const [x, z] = W((ri - 0.06) * Math.cos(a), (ri - 0.06) * Math.sin(a)); M.ink(R.pick(STONE), SURF.block, 0.08).at(x, B + y - 0.03, z, yaw - a).box(0, 0, 0, 0.06, 0.025, 0.13); M.at(0, 0, 0, 0); }
      }
    }
  }
  /* the floor inside: trodden earth, droppings and feathers long gone to dust, as a disc of twelve sides; stood on */
  {
    const n = 16, c = pt(0, 0.02, 0); M.ink(0x5a5045, SURF.plain, 0.08); M.at(0, 0, 0, 0);
    for (let i = 0; i < n; i++) { const a0 = -Math.PI + i / n * 2 * Math.PI, a1 = a0 + 2 * Math.PI / n; face(M, polar(ri + 0.05, a1, 0.02), polar(ri + 0.05, a0, 0.02), c, null, pt(0, -3, 0), 1, 1); }
    const ring = Array.from({ length: n }, (_, i) => W((ri + 0.05) * Math.cos(-Math.PI + i / n * 2 * Math.PI), (ri + 0.05) * Math.sin(-Math.PI + i / n * 2 * Math.PI)));
    Z.prism(ring, -1e9, 1e9, B);
  }

  /* ---- the heap: the east wall's fall, a long slope of rubble from the breach's foot out over the grass, walked up. Solid
     under itself, so that one goes up it and never in under it */
  {
    const Hp = P.heap, y1 = P.breach.y, x0 = ro - 0.05, x1 = Hp.out, hw = Hp.hw, y0 = g(x1, 0) + 0.05;
    const yAt = (lx) => y1 + (y0 - y1) * (lx - x0) / (x1 - x0);
    /* its surface: a ridge of rough faces, and the stones of it lying on it, the biggest dressed blocks of the cope */
    const N = 8;
    for (let i = 0; i < N; i++) {
      const xa = x0 + (x1 - x0) * i / N, xb = x0 + (x1 - x0) * (i + 1) / N;
      for (const s of [-1, 1]) {
        stone(STONE, SURF.ruin); M.at(0, 0, 0, 0);
        const a = pt(xa, yAt(xa) + 0.05, 0), b = pt(xb, yAt(xb) + 0.05, 0), c = gp(xb, -0.1, s * (hw + 1.6)), d = gp(xa, -0.1, s * (hw + 1.6 + 0.6 * (1 - i / N)));
        face(M, a, b, c, d, pt((xa + xb) / 2, -3, 0), 1, 0.85);
      }
    }
    for (let i = 0; i < 46; i++) {
      const lx = R.range(x0 + 0.2, x1 + 1.5), lz = R.range(-hw - 1.8, hw + 1.8), on = Math.abs(lz) < hw ? yAt(Math.min(lx, x1)) : g(lx, lz) + (1 - Math.abs(lz) / (hw + 2)) * Math.max(0, yAt(Math.min(lx, x1)) - g(lx, lz)) * 0.6;
      const lime = R() < 0.14, sz = R.range(0.18, 0.42); M.ink(lime ? 0xb2ab9c : R.pick(STONE), lime ? SURF.plaster : SURF.ruin, 0.1); box(lx, on + sz * 0.4, lz, sz * R.range(1, 1.6), sz * 0.6, sz, R.range(-1, 1));
    }
    const [mx, mz] = W((x0 + x1) / 2, 0), L = x1 - x0;
    Z.floor(mx, mz, L / 2 + 0.1, hw, yaw, (lx) => B + yAt((x0 + x1) / 2 + lx) + 0.05);
    for (let k = 0; k < 8; k++) { const f = (k + 0.5) / 8, lx = x0 + L * f, top = yAt(lx); const [x, z] = W(lx, 0); Z.box(x, z, L / 16 + 0.06, hw * 0.9, yaw, B + g(lx, 0) - 0.5, B + top - 0.05); }
    out.heap = [x0, x1];
    /* and inside, what fell the other way: a low spill of stones and a slab or two against the inner face under the breach */
    for (let i = 0; i < 22; i++) { const a = R.range(-0.6, 0.6), r = R.range(1.4, ri - 0.2), sz = R.range(0.15, 0.32); M.ink(R.pick(R() < 0.25 ? LIME : STONE), SURF.ruin, 0.1); box(r * Math.cos(a), sz * 0.35, r * Math.sin(a), sz * 1.3, sz * 0.45, sz, R.range(-1, 1)); }
  }

  /* ---- the potence: the oak post up the middle on its pivot, the lower arm that carried the ladder still out from it, the
     upper arm snapped; the ladder down across the floor; and the keeper's floor of boards at the top of the post, round,
     carried on the post and two struts, with the chest. Only the floor is solid: a missed jump falls past the arms */
  {
    const Dk = P.deck, y = Dk.y, aArm = 2.35;
    wood(DARKW); beam(M, pt(0, -0.1, 0), pt(0, y - 0.12, 0), 0.32, 6); Z.circle(...W(0, 0), 0.2, B - 0.5, B + y - 0.15);
    M.ink(R.pick(IRON), SURF.plain, 0.05); box(0, 0.06, 0, 0.26, 0.06, 0.26);
    /* struts from the post to the floor's rim, and its joists */
    for (const a of [aArm + 1.6, aArm - 1.6, aArm + Math.PI]) { wood(DARKW); beam(M, pt(0, y - 1.5, 0), pt(Math.cos(a) * (Dk.r - 0.15), y - 0.14, Math.sin(a) * (Dk.r - 0.15)), 0.12); }
    for (const dz of [-0.6, 0, 0.6]) { wood(DARKW); box(0, y - 0.13, dz, Math.sqrt(Math.max(0.05, Dk.r * Dk.r - dz * dz)) - 0.05, 0.06, 0.06); }
    /* the boards, cut to the round */
    for (let x = -Dk.r + 0.11; x < Dk.r; x += 0.23) { const half = Math.sqrt(Math.max(0, Dk.r * Dk.r - x * x)) - 0.02; if (half < 0.15) continue; wood(R() < 0.4 ? GREYW : WOOD); box(x, y - 0.04, 0, 0.105, 0.04, half); }
    M.ink(R.pick(IRON), SURF.plain, 0.05); box(0, y + 0.02, 0, 0.1, 0.02, 0.1);
    const ring = Array.from({ length: 14 }, (_, i) => W(Dk.r * Math.cos(i / 14 * 2 * Math.PI), Dk.r * Math.sin(i / 14 * 2 * Math.PI)));
    Z.prism(ring, -1e9, 1e9, B + y);
    out.deck = { y: B + y, r: Dk.r };
    /* the lower arm, out from the post at 2.4 m to near the wall, its end pierced for the ladder's pin; and the upper one,
       snapped short under the floor */
    const ca = Math.cos(aArm), sa = Math.sin(aArm); wood(DARKW); beam(M, pt(0, 2.4, 0), pt(ca * (ri - 0.3), 2.4, sa * (ri - 0.3)), 0.18); beam(M, pt(0, 1.7, 0), pt(ca * 1.1, 2.36, sa * 1.1), 0.12);
    wood(DARKW); beam(M, pt(0, 8.2, 0), pt(ca * 0.8, 8.22, sa * 0.8), 0.18); wood(GREYW); beam(M, pt(ca * 0.8, 8.22, sa * 0.8), pt(ca * 1.05, 8.05, sa * 1.05 + 0.08), 0.1);
    /* the ladder: fallen from its pins, its foot on the floor and its head against the inner face, three rungs gone */
    const fa = aArm - 0.9, foot = [Math.cos(fa) * 0.9, 0.06, Math.sin(fa) * 0.9], head = [Math.cos(aArm + 0.4) * (ri - 0.15), 1.7, Math.sin(aArm + 0.4) * (ri - 0.15)];
    const dx = head[0] - foot[0], dz = head[2] - foot[2], l = Math.hypot(dx, dz), nx = -dz / l * 0.24, nz = dx / l * 0.24;
    for (const s of [-1, 1]) { wood(GREYW); beam(M, pt(foot[0] + s * nx, foot[1], foot[2] + s * nz), pt(head[0] + s * nx, head[1], head[2] + s * nz), 0.08); }
    for (let k = 1; k < 9; k++) { if (k === 3 || k === 4 || k === 7) continue; const f = k / 9, c = [foot[0] + dx * f, foot[1] + (head[1] - foot[1]) * f, foot[2] + dz * f]; wood(GREYW); beam(M, pt(c[0] - nx, c[1], c[2] - nz), pt(c[0] + nx, c[1], c[2] + nz), 0.05); }
    for (const k of [3, 7]) { const lx = foot[0] + dx * k / 9 + R.range(-0.4, 0.4), lz = foot[2] + dz * k / 9 + 0.5; wood(GREYW); box(lx, 0.06, lz, 0.25, 0.025, 0.025, R.range(-1, 1)); }
    const [cx, cz] = W(...P.chest), [tx, tz] = W(P.chest[0], 1);
    out.chest = { id: P.id, x: cx, z: cz, y: B + y, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };   /* `y`: the keeper's floor, at the top of the post */
  }

  /* ---- the roof that fell: rafters lying in across the floor and out over the grass on the north side, stone slates broken
     round them; and the lantern that stood at its point, the little open turret the birds came and went by, fallen whole into
     the grass north-west of the tower */
  {
    for (const [a, b, c, d] of [[-0.8, 0.3, 2.9, 1.1], [2.9, 0.15, -1.5, 0.7], [1.6, 0.2, -2.6, 2.4]]) {
      const p0 = polar(ri - 0.2, a, b), p1 = polar(ri * 0.6, c, d); wood(DARKW); beam(M, p0, p1, 0.16);
    }
    for (let i = 0; i < 60; i++) {
      const inside = i < 26, a = R.range(-Math.PI, Math.PI), r = inside ? R.range(0.5, ri - 0.25) : R.range(ro + 0.4, ro + 4.5), lx = r * Math.cos(a), lz = r * Math.sin(a);
      if (!inside && Math.abs(lz) < P.heap.hw + 1 && lx > 0) continue;
      M.ink(R.pick(SLATE), SURF.slab, 0.1); box(lx, (inside ? 0 : g(lx, lz)) + 0.03, lz, R.range(0.14, 0.26), 0.015, R.range(0.1, 0.2), R.range(-1.5, 1.5));
    }
    /* the lantern: an eight-sided timber turret on its side, its cap of lead, its openings dark */
    const [lx, lz] = [-5.8, -5.2], Lr = 0.62, len = 1.3, ax = 0.8;
    const at = (u, v, w) => { const ca = Math.cos(ax), sa = Math.sin(ax); return gp(lx + u * ca - w * sa, Lr + v, lz + u * sa + w * ca); };
    for (let i = 0; i < 8; i++) {
      const t0 = i / 8 * 2 * Math.PI, t1 = (i + 1) / 8 * 2 * Math.PI, p = (t, u) => at(u, Math.sin(t) * Lr, Math.cos(t) * Lr);
      M.ink(i % 2 ? DARK : R.pick(WOOD), i % 2 ? SURF.plain : SURF.wood, 0.1); face(M, p(t0, 0), p(t1, 0), p(t1, len), p(t0, len), at(len / 2, 0, 0), 0.85, 1);
      M.ink(R.pick(IRON), SURF.plain, 0.05); face(M, p(t0, len), p(t1, len), at(len + 0.7, 0, 0), null, at(len / 2, 0, 0), 1, 1);
    }
    wood(DARKW); for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * Math.PI; beam(M, at(0, Math.sin(t) * Lr, Math.cos(t) * Lr), at(len, Math.sin(t) * Lr, Math.cos(t) * Lr), 0.08); }
    { const c = at(0.6, 0, 0); Z.circle(c[0], c[2], 0.75, c[1] - Lr - 0.5, c[1] + Lr); }
    out.lantern = W(lx, lz);
  }

  /* ---- what is left of the manor: the footings of a long house of two rooms, walls from nothing to a metre, a chimney
     stack standing at its west end, its hearth; the well before it, round, with the stumps of its winding frame; a stone
     trough. Low walls solid, stepped over where they are low enough */
  {
    const Mn = P.manor, mc = Math.cos(Mn.yaw), ms = Math.sin(Mn.yaw), at = (u, v) => [Mn.x + u * mc + v * ms, Mn.z - u * ms + v * mc];
    const wall = (u0, v0, u1, v1) => {
      const len = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(len / 1.6));
      for (let i = 0; i < n; i++) {
        const f0 = i / n, f1 = (i + 1) / n, h = R() < 0.18 ? 0 : R.range(0.25, 1.1); if (!h) continue;
        const [ax, az] = at(u0 + (u1 - u0) * f0, v0 + (v1 - v0) * f0), [bx, bz] = at(u0 + (u1 - u0) * f1, v0 + (v1 - v0) * f1), mx = (ax + bx) / 2, mz = (az + bz) / 2, gy = g(mx, mz);
        const tw = Math.atan2(-(bz - az), bx - ax); stone(); box(mx, gy + h / 2 - 0.2, mz, Math.hypot(bx - ax, bz - az) / 2 + 0.02, h / 2 + 0.2, 0.32, tw);
        const [wx, wz] = W(mx, mz); Z.box(wx, wz, Math.hypot(bx - ax, bz - az) / 2, 0.34, yaw + tw, B + gy - 0.5, B + gy + h);
      }
    };
    wall(-Mn.hx, -Mn.hz, Mn.hx, -Mn.hz); wall(Mn.hx, -Mn.hz, Mn.hx, Mn.hz); wall(-Mn.hx, Mn.hz, -2.2, Mn.hz); wall(-0.8, Mn.hz, Mn.hx, Mn.hz); wall(-Mn.hx, -Mn.hz, -Mn.hx, Mn.hz); wall(1.5, -Mn.hz, 1.5, Mn.hz - 1.4);
    /* the chimney stack on the west gable, to six metres, its fireplace open to the inside */
    { const [sx, sz] = at(-Mn.hx + 0.55, 0), gy = g(sx, sz), tw = Mn.yaw; stone(); box(sx, gy + 2.6, sz, 0.75, 2.85, 1.05, tw); stone(STONE, SURF.block); box(sx, gy + 5.7, sz, 0.55, 0.3, 0.75, tw);
      const [hx, hz] = at(-Mn.hx + 1.25, 0); M.ink(DARK, SURF.plain, 0.1); box(hx, gy + 0.55, hz, 0.06, 0.55, 0.55, tw); stone(STONE, SURF.block); box(hx, gy + 1.15, hz, 0.12, 0.08, 0.75, tw);
      const [wx, wz] = W(sx, sz); Z.box(wx, wz, 0.8, 1.1, yaw + tw, B + gy - 0.5, B + gy + 5.5); }
    /* flags of the hall's floor here and there */
    for (let i = 0; i < 14; i++) { const [fx, fz] = at(R.range(-Mn.hx + 2, Mn.hx - 0.6), R.range(-Mn.hz + 0.6, Mn.hz - 0.6)); M.ink(R.pick(STONE), SURF.slab, 0.08); box(fx, g(fx, fz) + 0.02, fz, R.range(0.3, 0.55), 0.03, R.range(0.25, 0.45), R.range(-0.3, 0.3)); }
    /* the well */
    const [wx, wz] = P.well, wy = g(wx, wz), wc = pt(wx, wy - 0.3, wz); stone(); M.at(0, 0, 0, 0).drum(wc[0], wc[1], wc[2], 0.95, 0.9, 1.05, 12, false);
    M.ink(DARK, SURF.plain, 0.05).drum(wc[0], wc[1] + 0.2, wc[2], 0.7, 0.7, 0.86, 12, true); M.at(0, 0, 0, 0);
    stone(STONE, SURF.block); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; box(wx + Math.cos(a) * 0.82, wy + 0.78, wz + Math.sin(a) * 0.82, 0.13, 0.05, 0.22, -a); }
    for (const s of [-1, 1]) { wood(DARKW); beam(M, gp(wx + s * 1.05, 0, wz), gp(wx + s * 1.05, s < 0 ? 2.1 : 1.1, wz), 0.16); }
    { const [cx, cz] = W(wx, wz); Z.circle(cx, cz, 1.0, B + wy - 0.5, B + wy + 0.8); }
    /* the trough by the well */
    { const tx = wx + 2.2, tz = wz - 0.6, ty = g(tx, tz); stone(); box(tx, ty + 0.25, tz, 0.9, 0.3, 0.38, 0.3); M.ink(0x3d4542, SURF.plain, 0.05); box(tx, ty + 0.5, tz, 0.78, 0.02, 0.26, 0.3);
      const [cx, cz] = W(tx, tz); Z.box(cx, cz, 0.9, 0.38, yaw + 0.3, B + ty - 0.5, B + ty + 0.55); }
  }
  out.base = B;

  const mesh = M.mesh('dovecote'); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);

  /* the doves: on the wall top round the west and the south, on the keeper's floor and on the fallen lantern, and a few at the
     door pecking; they go up as you come (render/perched.js) */
  {
    const at = [];
    for (let i = 0; i < 9; i++) { const a = R.range(1.4, 3.6), p = polar(rm + R.range(-0.25, 0.25), wrap(a), wallTop(a, P)); at.push([p[0], p[1], p[2], R.range(0, 6.28)]); }
    for (let i = 0; i < 3; i++) { const p = pt(R.range(-0.6, 0.6), P.deck.y, R.range(0.3, 0.8)); at.push([p[0], p[1], p[2], R.range(0, 6.28)]); }
    for (let i = 0; i < 4; i++) { const p = gp(R.range(-1.4, 1.4), 0, ro + R.range(1.2, 3.2)); at.push([p[0], p[1], p[2], R.range(0, 6.28), 1.4]); }
    import('../render/perched.js').then(({ perch }) => perch({ region: 'vale', id: 'dovecote:doves', kind: 'dove', at }));   /* asked for here and not imported: world/land.js imports this file for its paint, and the vale's land is worked out on a thread with no page (world/landworker.js) */
  }
  return { mesh, ...out };
}
