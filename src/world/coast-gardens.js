/* global THREE */
/* The Gilded Coast, piece 4: the garden terraces and their water (Session 3705). What a piece is and what its row may hold:
   the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. Its ground: x 480 to 670; z -462 to -262.
   Seven steps from the Great Court (36 m) to the sea's edge (3 m), 5.5 m each, down one line of water that rises in a
   fountain level with the Court's own and ends over the sea wall:
     1 box hedges and gravel, about the fountain       5 roses, over a walk of stone columns
     2 orange trees in tubs, on grass                   6 long grass and five old cedars; two grottoes in the wall behind
     3 the long pool                                    7 the landing: a basin, the water steps, a jetty and two boats
     4 a maze low enough to see over
   Four ways down. By the stairs, one each side of the water at every wall, which go outward and then inward by turns. By
   the ride (the north side, one long slope, for a horse). Over the walls: a drop is under the six metres that hurt. And by
   the powers. To find: the third fall can be walked behind, and from the grotto there a gallery goes through the hill to a
   balcony in the river front; and a chest stands on the roof of the little temple in the south maze, level with the walk
   above it and ten metres out: a great leap or a glide, and nothing else.
   Its numbers and its ground are coast-gardens-plan.js; what it is built with, coast-gardens-kit.js; its water,
   -water.js; what grows, -green.js. */
import { G } from '../game/ctx.js';
import { S as SAVE } from '../game/state.js';
import * as Land from './land.js';
import { SURF, Mesher } from './kit.js';
import { mapMark } from './mapmarks.js';
import { under } from './under.js';
import { gloomVolume } from '../render/gloom.js';
import { shelter } from './shelter.js';
import { clamp, smooth } from '../core/util.js';
import { X, L, AX, Z, REST, FLAT, rideY, stepOf, QUAY, POOL, GROT, GALL, NICHE, LAND, TURF, paint } from './coast-gardens-plan.js';
import { Mason, C, lathe, dome, look } from './coast-gardens-kit.js';
import { WaterWork } from './coast-gardens-water.js';
import { parterre, blooms, orchard, maze, heart, MAZE, roses, cedars } from './coast-gardens-green.js';

const UP = 0.07, SIDES = [-1, 1];                                       /* how far the paving on a wall's top lies over the land */
/* the stairs down each wall: how far from the water's line they begin, and which way along the wall they go */
const STAIRS = [[6, 1], [20, -1], [11, 1], [25, -1], [6, 1]], W6 = [10, 16];
const TEMPLE = { x: heart(AX, 1)[0], z: heart(AX, 1)[1], r: 2.6, top: L[3] + 0.36 + 3.9 + 0.98 };
const FALLS = [];                                                       /* where water falls, for the ear: [x, y, z, how great] */
let W = null;

/* ---------------- the walls ---------------- */
/* a wall's face with holes in it: along z at x1 (or along x at z1), cut into what stands between, under and over them */
function pierced(m, axis, face, thick, a, b, y0, y1, holes) {
  const put = (p, q, lo, hi) => { if (q - p > 0.01 && hi - lo > 0.01) axis === 'x' ? m.block(face - thick, face, lo, hi, p, q, { stand: false }) : m.block(p, q, lo, hi, face - thick, face, { stand: false }); };
  let at = a; for (const h of holes.sort((p, q) => p.a - q.a)) { put(at, h.a, y0, y1); put(h.a, h.b, y0, h.y0); put(h.a, h.b, h.y1, y1); at = h.b; } put(at, b, y0, y1);
  /* a round head in each opening, of stones a little proud of the face */
  for (const h of holes) if (h.arch) { const c = (h.a + h.b) / 2, r = (h.b - h.a) / 2; for (let i = 0; i < 9; i++) { const D = m.s.ink(C.light, SURF.plain, 0.12), t0 = Math.PI * i / 9, t1 = Math.PI * (i + 1) / 9, P = (t, k, o) => { const u = c - Math.cos(t) * r * k, y = h.y1 - r + Math.sin(t) * r * k; return axis === 'x' ? [face + o, y, u] : [u, y, face + o]; }, n = axis === 'x' ? [1, 0, 0] : [0, 0, 1];
      look(D, P(t0, 1, 0.07), P(t1, 1, 0.07), P(t1, 1.28, 0.07), P(t0, 1.28, 0.07), ...n); look(D, P(t0, 1, 0.07), P(t1, 1, 0.07), P(t1, 1, -thick), P(t0, 1, -thick), 0, -1, 0, 0.7, 0.7);
      const u0 = P(t0, 1, 0), u1 = P(t1, 1, 0), top = (p) => { const q = [...p]; q[1] = h.y1 + 0.01; return q; }; look(m.s.ink(C.stone, SURF.slab, 0.04), u0, u1, top(u1), top(u0), ...n); }
    for (const s of SIDES) for (const back of [0, 1]) { const w = r * 0.29, u = c + s * (r - w / 2), y = h.y1 - r * 0.29 / 2 - 0.02; if (!back) axis === 'x' ? m.zone.box(face - thick / 2, u, thick / 2, w / 2, 0, y - 0.3, h.y1) : m.zone.box(u, face - thick / 2, w / 2, thick / 2, 0, y - 0.3, h.y1); } }
}
function* walls(m) {
  const { s, zone } = m;
  for (let k = 0; k < 6; k++) {
    yield; const x = X[k + 1], y1 = L[k], y0 = L[k + 1], holes = [];
    if (k === 2) { for (const o of [-4, 0, 4]) holes.push({ a: AX + o - 1.25, b: AX + o + 1.25, y0: y0 - 1, y1: y0 + 3.2, arch: true }); for (const z of [-373.5, -368.5, -363.5, -358.5]) holes.push({ a: z - 0.3, b: z + 0.3, y0: y0 + 1.2, y1: y0 + 2.6 }); }
    if (k === 4) for (const n of NICHE) holes.push({ a: AX + n.o - n.half, b: AX + n.o + n.half, y0: y0 - 1, y1: y0 + 3.4, arch: true });
    s.ink(C.stone, SURF.slab, 0.04); pierced(m, 'x', x, 1, Z.in0, Z.face, y0 - 1, y1 - 0.2, holes);
    /* its foot, its coping and the flat piers up it */
    const clear = (z, w) => !holes.some((h) => z + w > h.a - 0.4 && z - w < h.b + 0.4), wide = k === 2 ? 8 : 3;
    s.ink(C.light, SURF.plain, 0.05).box(x - 0.45, y1 - 0.07, (Z.in0 + Z.face) / 2, 0.72, 0.14, (Z.face - Z.in0) / 2 + 0.2);
    for (let z = Z.in0 + 4; z < Z.face - 2; z += 7.66) if (clear(z, 0.5) && Math.abs(z - AX) > wide) { s.ink(C.light, SURF.plain, 0.05).box(x + 0.06, (y0 + y1) / 2 - 0.2, z, 0.12, (y1 - y0) / 2, 0.45); s.box(x + 0.1, y0 + 0.2, z, 0.16, 0.22, 0.55); }
    /* the flags along its top, which are also what lies over the ground that leans behind it, and over the grotto. A body on
       them asks the land how steep it is as soon as it is near under its feet, so the land is told to lie level there
       (`pit`): without that nobody could walk back from a wall's edge */
    const back = (a, b, x0, high) => { m.pave(x0, x - 1.15, a, b, y1 + UP, C.flag, SURF.slab); zone.floor((x0 + x + 0.27) / 2, (a + b) / 2, (x + 0.27 - x0) / 2, (b - a) / 2, 0, y1 + UP, high); zone.pit((Math.max(x0, high ? x0 : x - 2.2) + x - 0.35) / 2, (a + b) / 2, (x - 0.35 - (high ? x0 : x - 2.2)) / 2, (b - a) / 2, 0, y1 + UP).top = y1 + 3; };
    if (k === 2) { back(Z.in0, GROT.z0 - 2.6, x - 3.2); back(GROT.z0 - 2.6, Z.face, 538, true); } else if (k === 4) { let a = Z.in0; for (const n of NICHE) { const p = AX + n.o - 2.4, q = AX + n.o + 2.4; back(a, p, x - 3.2); back(p, q, x - 4.4, true); a = q; } back(a, Z.face, x - 3.2); } else back(Z.in0, Z.face, x - 3.2);
    /* the balustrade, open at the stairs and at the water */
    const gaps = [[AX - (k === 2 ? 7.4 : 2.1), AX + (k === 2 ? 7.4 : 2.1)]]; for (const o of SIDES) { const [f, d] = k < 5 ? STAIRS[k] : W6, a = k < 5 ? [f, f + 3 * d] : W6, p = [AX + o * a[0], AX + o * a[1]].sort((q, r) => q - r); gaps.push([p[0] - 0.1, p[1] + 0.1]); }
    gaps.sort((p, q) => p[0] - q[0]); let at = Z.in0 + 0.3; const on = (i, n) => (i === 0 || i === n ? 'urn' : i % 2 === 0 ? 'ball' : null);
    for (const g of [...gaps, [Z.face - 0.9, 0]]) { if (g[0] - at > 0.7) m.rail(x - 0.3, at + 0.3, x - 0.3, g[0] - 0.3, y1 + UP, { on }); at = g[1]; }
    /* the stairs: a landing thrown out from the wall's top, and a flight down along its face */
    if (k < 5) for (const o of SIDES) { const [f, d] = STAIRS[k], z0 = AX + o * f, z1 = AX + o * (f + 3 * d), dz = o * d, a = Math.min(z0, z1), b = Math.max(z0, z1);
      m.s.ink(C.stone, SURF.slab, 0.04); m.block(x, x + 2.94, y0 - 1, y1 + UP, a, b, { stand: false }); zone.floor(x + 1.47, (z0 + z1) / 2, 1.5, 1.5, 0, y1 + UP); m.pave(x + 0.27, x + 2.94, a, b, y1 + UP + 0.01, C.flag, SURF.slab);
      m.rail(x + 2.77, a + 0.2, x + 2.77, b - 0.2, y1 + UP); m.rail(x + 0.3, z0 + dz * 0.17, x + 2.5, z0 + dz * 0.17, y1 + UP); m.flight(x + 1.3, z1, 0, dz, 2.6, y1 + UP, y0 + 0.05, [1]); }
    else for (const o of SIDES) m.flight(x, AX + o * (W6[0] + W6[1]) / 2, 1, 0, 5.3, y1 + UP, y0 + 0.05);
    /* a bench or two with the view, back from the rail, and lanterns */
    if (k !== 3) for (const o of SIDES) for (const q of k === 5 ? [24, 38] : [30, 41]) m.bench(x - 2.2, y1 + UP, AX + o * q, 1, 0);
    for (const o of SIDES) { const f = k < 5 ? STAIRS[k][0] + 3.6 * STAIRS[k][1] * (STAIRS[k][1] < 0 ? -0.15 : 1) : W6[1] + 1.2; m.lantern(x - 1.2, y1 + UP, AX + o * (f + 0.6)); if (k !== 2 && k) m.lantern(x - 1.2, y1 + UP, AX + o * 3.6); m.lantern(x - 1.2, y1 + UP, AX + o * 46); }
  }
  /* the river front: the terraces' south side, thirty-three metres high at the Court and none at the quay */
  for (let k = 0; k < 6; k++) {
    yield; const x0 = k ? X[k] : 480, x1 = X[k + 1], y = L[k], holes = k === 3 ? [] : k === 2 ? [{ a: 544.3, b: 546.7, y0: L[3], y1: L[3] + 2.7, arch: true }] : [];
    s.ink(C.stone, SURF.slab, 0.04); pierced(m, 'z', Z.face, 1, x0, x1, 1.5, y - 0.2, holes);
    s.ink(C.light, SURF.plain, 0.05).box((x0 + x1) / 2, y - 0.07, Z.face - 0.45, (x1 - x0) / 2 + (k ? 0 : 0), 0.14, 0.72); m.pave(x0, x1 - 0.2, Z.face - 5, Z.face - 1.15, y + UP + 0.004, C.flag, SURF.slab); zone.floor((x0 + x1) / 2, Z.face - 2.36, (x1 - x0) / 2, 2.63, 0, y + UP + 0.004, k === 2); zone.pit((x0 + x1) / 2 - 0.2, Z.face - 1.3, (x1 - x0) / 2 - 0.2, 0.95, 0, y + UP).top = y + 3;
    m.rail(x0 + 0.45, Z.face - 0.3, x1 - 0.4, Z.face - 0.3, y + UP, { on: (i, n) => (i === n ? 'urn' : i % 2 ? null : 'ball') });
    for (let q = k + 1; q < 6; q++) s.ink(C.light, SURF.plain, 0.05).box((x0 + x1) / 2, L[q], Z.face + 0.08, (x1 - x0) / 2, 0.2, 0.12);
    const n = Math.round((x1 - x0) / 7.4); for (let i = 0; i <= n; i++) { const x = x0 + 0.5 + (x1 - x0 - 1) * i / n; if (holes.some((h) => x > h.a - 1 && x < h.b + 1)) continue; m.block(x - 0.5, x + 0.5, 1.5, y - 0.3, Z.face, Z.face + 0.34, { stand: false }); }
    /* blind arches between them, a row to each terrace's height */
    for (let i = 0; i < n; i++) for (let q = k + 1; q <= 6; q++) { const c = x0 + 0.5 + (x1 - x0 - 1) * (i + 0.5) / n, b = L[q] + 0.6, r = 1.5; if (holes.some((h) => Math.abs(c - (h.a + h.b) / 2) < 4 && q === 3)) continue; const D = s.ink(q > 4 ? C.wet : C.dark, SURF.slab, 0.05); look(D, [c - r, b, Z.face + 0.03], [c + r, b, Z.face + 0.03], [c + r, b + 2.2, Z.face + 0.03], [c - r, b + 2.2, Z.face + 0.03], 0, 0, 1, 0.62, 0.75); for (let j = 0; j < 8; j++) { const t0 = Math.PI * j / 8, t1 = Math.PI * (j + 1) / 8; D.tri([c, b + 2.2, Z.face + 0.03], [c + Math.cos(t0) * r, b + 2.2 + Math.sin(t0) * r, Z.face + 0.03], [c + Math.cos(t1) * r, b + 2.2 + Math.sin(t1) * r, Z.face + 0.03], 0.75, 0.85, 0.85); } }
  }
  m.block(480, 482.6, 1.5, 37.1, Z.face - 5.2, Z.face + 0.9); s.ink(C.light, SURF.plain, 0.04).box(481.3, 37.2, Z.face - 2.15, 1.5, 0.12, 3.2); m.urn(481.3, 37.3, Z.face - 2.15, 1.7);
  /* between the ride and the terraces: a wall two metres through, whose top goes down with whichever is the higher, and
     which is open where the two are level */
  const xs = new Set([482, 648]); for (const x of X.slice(1, 7)) xs.add(x); REST.forEach((c, k) => { for (const q of [c - 2.6, c + 2.6, c - FLAT, c + FLAT]) xs.add(q); });
  const E = [...xs].filter((x) => x >= 482 && x <= 640).sort((a, b) => a - b), at = [];
  for (let i = 1; i < E.length; i++) { const n = Math.ceil((E[i] - E[i - 1]) / 2.2); for (let j = 0; j < n; j++) at.push([E[i - 1] + (E[i] - E[i - 1]) * j / n, E[i - 1] + (E[i] - E[i - 1]) * (j + 1) / n]); }
  for (const [a, b] of at) { const c = (a + b) / 2, k = stepOf(c); if (Math.abs(c - REST[k]) < 2.6) { m.pave(a, b, Z.ride1 - 0.2, Z.in0 + 0.2, L[k] + 0.06, C.flag, SURF.slab); continue; }
    if (c > REST[6]) continue; const t = (x) => Math.max(rideY(x), L[k]) + 0.75, lo = Math.min(rideY(b), L[k]) - 1, z0 = Z.ride1, z1 = Z.in0; s.ink(C.stone, SURF.slab, 0.03); look(s, [a, lo, z1], [b, lo, z1], [b, t(b), z1], [a, t(a), z1], 0, 0, 1, 0.85, 1); look(s, [a, lo, z0], [b, lo, z0], [b, t(b), z0], [a, t(a), z0], 0, 0, -1, 0.85, 1); s.ink(C.light, SURF.plain, 0.03); look(s, [a, t(a) + 0.05, z0 - 0.08], [a, t(a) + 0.05, z1 + 0.08], [b, t(b) + 0.05, z1 + 0.08], [b, t(b) + 0.05, z0 - 0.08], 0, 1, 0);
    for (const [z, n] of [[z0 - 0.08, -1], [z1 + 0.08, 1]]) look(s, [a, t(a) - 0.13, z], [b, t(b) - 0.13, z], [b, t(b) + 0.05, z], [a, t(a) + 0.05, z], 0, 0, n); for (const [x, n] of [[a, -1], [b, 1]]) look(s, [x, lo, z0], [x, lo, z1], [x, t(x) + 0.05, z1], [x, t(x) + 0.05, z0], n, 0, 0, 0.85, 1);
    zone.box(c, (z0 + z1) / 2, (b - a) / 2, 1, 0, lo, t(c)); zone.floor(c, (z0 + z1) / 2, (b - a) / 2, 1.05, 0, (lx) => t(c + lx) + 0.05); }
  REST.forEach((c, k) => { if (k < 6) for (const q of [-3.1, 3.1]) if (c + q > 483) m.urn(c + q, Math.max(L[k], rideY(c + q)) + 0.8, (Z.ride1 + Z.in0) / 2, 1.2); });
  /* the garden's wall to the hill, and a hedge along the top of it */
  for (let x = 482; x < 646; x += 2) { const h = Math.max(Land.heightAt(x, -463.5), Land.heightAt(x + 2, -463.5), rideY(x)) + 0.7; m.s.ink(C.stone, SURF.slab, 0.03); m.block(x, x + 2, rideY(x + 2) - 1.5, h, Z.edge, Z.ride0, { skip: 2 }); m.hedge(x, x + 2, h, h + 1.5, Z.edge + 0.3, Z.ride0 - 0.3, C.yew); }
  for (let i = 0; i < 14; i++) { const x = 499 + i * 10; if (REST.some((c) => Math.abs(c - x) < 3)) continue; m.cone(x, rideY(x) - 0.3, Z.ride0 + 1, 0.7, 4.4); }
}

/* ---------------- the grotto, the gallery and the balcony ---------------- */
function grotto(m, out) {
  const { s, zone } = m, y = L[3], top = L[2] - 0.4, G0 = GROT, g = GALL;
  const wet = () => s.ink(C.wet, SURF.stone, 0.12); wet();
  m.block(G0.x0 - 0.3, G0.x0, y - 1, L[2] - 0.1, G0.z0 - 0.3, G0.z1 + 0.3, { stand: false }); m.block(G0.x0, G0.x1, y - 1, top, G0.z0 - 0.3, G0.z0, { stand: false }); m.block(G0.x0, g.x0, y - 1, top, G0.z1, G0.z1 + 0.3, { stand: false });
  s.ink(C.dark, SURF.slab, 0.06); m.block(g.x0 - 0.3, g.x0, y - 1, top, G0.z1 + 0.3, g.z1 - 0.98, { stand: false });
  m.p.ink(C.dark, SURF.slab, 0.06); m.pave(G0.x0, G0.x1 + 1, G0.z0, G0.z1, y + 0.04, C.dark, SURF.slab); m.pave(g.x0, g.x1 + 0.1, G0.z1, g.z1, y + 0.04, C.dark, SURF.slab);
  zone.floor((G0.x0 + 548) / 2, (G0.z0 + G0.z1) / 2, (548 - G0.x0) / 2, (G0.z1 - G0.z0) / 2, 0, y + 0.04, true); zone.floor((g.x0 + g.x1) / 2, (G0.z1 + g.z1) / 2, (g.x1 - g.x0) / 2, (g.z1 - G0.z1) / 2, 0, y + 0.04, true);
  /* a pocket under the land: at the gallery's mouth it leans away, and one coming in is not to be held by it */
  zone.pit(544.1, (G0.z0 + G0.z1) / 2, 4.1, (G0.z1 - G0.z0) / 2, 0, y + 0.03).top = y + 3.6; zone.pit((g.x0 + g.x1) / 2, (G0.z1 + g.z1) / 2 + 0.2, (g.x1 - g.x0) / 2, (g.z1 - G0.z1) / 2 + 0.3, 0, y + 0.03).top = y + 3.6;
  /* a round vault over each, on the inside of a square of stone */
  const vault = (x0, x1, z0, z1, along, spring, crown) => { const N = 8; for (let i = 0; i < N; i++) { const a = Math.PI * i / N, b = Math.PI * (i + 1) / N, P = (t, w) => { const c = along ? (x0 + x1) / 2 - Math.cos(t) * (x1 - x0) / 2 : (z0 + z1) / 2 - Math.cos(t) * (z1 - z0) / 2, h = spring + Math.sin(t) * (crown - spring); return along ? [c, h, w] : [w, h, c]; }, e = along ? [z0, z1] : [x0, x1], n = [along ? Math.cos((a + b) / 2) : 0, -Math.sin((a + b) / 2) - 0.2, along ? 0 : Math.cos((a + b) / 2)]; look(s.ink(along ? C.dark : C.wet, SURF.stone, 0.12), P(a, e[0]), P(a, e[1]), P(b, e[1]), P(b, e[0]), ...n, 0.7, 0.7); } };
  vault(G0.x0, G0.x1, G0.z0, G0.z1, false, y + 2.4, top - 0.1); vault(g.x0, g.x1, G0.z1, g.z1 - 1, true, y + 2.2, y + 3.5);
  zone.box((G0.x0 + G0.x1) / 2, (G0.z0 + G0.z1) / 2, 3.6, 6.2, 0, top, L[2] - 0.1); zone.box((g.x0 + g.x1) / 2, (G0.z1 + g.z1) / 2, 1.6, 22, 0, y + 3.5, L[2] - 0.1);
  /* shells and pebbles pressed into the back wall in bands, a trough under a spout, and a bowl of fire */
  for (let i = 0; i < 90; i++) { const z = G0.z0 + 0.5 + (i * 0.618 % 1) * 11, h = y + 0.9 + Math.floor(i % 5) * 0.52; s.ink([0xe8dcc0, 0x9fb5a6, 0xc98f7a, 0xd8c68c][i % 4], SURF.plain, 0.15); lathe(s, G0.x0 + 0.02, h, z, [[0.0, -0.09], [0.11, 0], [0, 0.09]], 5); }
  s.ink(C.light, SURF.plain, 0.06); m.block(G0.x0, G0.x0 + 1, y, y + 0.55, AX - 1.1, AX + 1.1); m.water.flat(G0.x0 + 0.12, G0.x0 + 0.88, AX - 0.98, AX + 0.98, y + 0.57, 0.1, 0, 0.5); m.water.fall(G0.x0 + 0.1, AX, 0.16, y + 2.1, y + 0.57, 0.3, 0.5); s.ink(C.bronze, SURF.plain, 0.05).box(G0.x0 + 0.08, y + 2.15, AX, 0.12, 0.07, 0.2);
  const fire = [G0.x0 + 1.4, G0.z0 + 1.6]; lathe(s.ink(C.iron, SURF.plain, 0.05), fire[0], y, fire[1], [[0.3, 0], [0.08, 0.12], [0.07, 0.8], [0.42, 1.05], [0.38, 1.06]], 8); zone.circle(fire[0], fire[1], 0.38, y - 1, y + 1.1); out.fires.push({ x: fire[0], y: y + 1.1, z: fire[1], r: 0.35 });
  m.bench(G0.x0 + 0.5, y + 0.04, G0.z1 - 2, 1, 0);
  /* the balcony: where the gallery comes out, half way up the river front */
  s.ink(C.light, SURF.plain, 0.05).box(545.5, y - 0.12, Z.face + 1.7, 3.4, 0.18, 1.75); zone.box(545.5, Z.face + 1.7, 3.4, 1.75, 0, y - 0.3, y + 0.05); zone.floor(545.5, Z.face + 1.2, 3.4, 2.3, 0, y + 0.06);
  for (const x of [542.6, 544.5, 546.5, 548.4]) for (let i = 0; i < 3; i++) s.box(x, y - 0.55 - i * 0.42, Z.face + 1.3 - i * 0.45, 0.22, 0.22, 1.25 - i * 0.42);
  m.rail(542.4, Z.face + 3.15, 548.6, Z.face + 3.15, y + 0.06, { on: (i, n) => (i === 0 || i === n ? 'ball' : null) }); m.rail(542.4, Z.face + 0.4, 542.4, Z.face + 2.9, y + 0.06); m.rail(548.6, Z.face + 0.4, 548.6, Z.face + 2.9, y + 0.06);
  /* what it is to be in it, for the ear, the eye and the rain */
  under({ id: 'coast:gardens:grotto', zone: 'coast', kind: 'cave', size: 14, box: [G0.x0, X[3], G0.z0, g.z1], at: (x, yy, z) => (yy < y - 1 || yy > top || (z > G0.z1 && x < g.x0) ? null : { k: z > G0.z1 ? smooth(0, 4, g.z1 - z) : smooth(0, 3, X[3] - x), keep: 'falls', kept: 0.55 * smooth(34, 2, Math.abs(z - AX)) }) });
  gloomVolume({ zone: 'coast', x: 543.6, z: (G0.z0 + G0.z1) / 2, hx: 3.6, hz: 6.2, top: L[2] - 0.2, dark: 0.7, mouth: [X[3] + 0.6, AX], ramp: [1, 7] });
  gloomVolume({ zone: 'coast', x: (g.x0 + g.x1) / 2, z: (G0.z1 + g.z1) / 2 - 0.4, hx: 1.6, hz: (g.z1 - G0.z1) / 2 - 0.4, top: L[2] - 0.2, dark: 0.72, mouth: [545.5, g.z1], ramp: [1, 9] });
  /* the two under the fifth wall: a seat out of the sun, and water down the back */
  for (const n of NICHE) { const z = AX + n.o, y5 = L[5], a = z - n.half, b = z + n.half; s.ink(C.wet, SURF.stone, 0.1); m.block(n.x0 - 0.3, n.x0, y5 - 1, L[4] - 0.1, a - 0.3, b + 0.3, { stand: false }); for (const [p, q] of [[a - 0.3, a], [b, b + 0.3]]) m.block(n.x0, X[5] - 1, y5 - 1, L[4] - 0.1, p, q, { stand: false });
    look(s, [n.x0, y5 + 3.4, a], [X[5], y5 + 3.4, a], [X[5], y5 + 3.4, b], [n.x0, y5 + 3.4, b], 0, -1, 0, 0.6, 0.6); zone.box(n.x0 + 0.4, z, 1.1, n.half, 0, y5 + 3.4, L[4] - 0.1); zone.pit(n.x0 + 0.75, z, 1.35, n.half + 0.1, 0, y5 + 0.04).top = y5 + 3.6; m.pave(n.x0, X[5] + 0.05, a, b, y5 + 0.04, C.dark, SURF.slab);
    s.ink(C.light, SURF.plain, 0.05); m.block(n.x0, n.x0 + 0.7, y5, y5 + 0.46, a, b); m.water.fall(n.x0 + 0.02, z, 0.5, y5 + 2.7, y5 + 0.47, 0.25, 0.6); }
}

/* ---------------- the water's line ---------------- */
function channel(m, x0, x1, half, y, v = 1, warm = 0) { for (const s of SIDES) m.low(x0, x1, y - 0.3, y + 0.3, Math.min(AX + s * half, AX + s * (half + 0.4)), Math.max(AX + s * half, AX + s * (half + 0.4))); m.pave(x0, x1, AX - half, AX + half, y + 0.09, C.wet, SURF.stone); m.water.flat(x0, x1, AX - half, AX + half, y + 0.22, v, 0, 0.12, 0.05, warm); }
function catchPool(m, x0, x1, half, y, white = 0.9) { m.low(x1 - 0.45, x1, y - 0.3, y + 0.3, AX - half, AX + half); for (const s of SIDES) m.low(x0, x1, y - 0.3, y + 0.3, Math.min(AX + s * half, AX + s * (half + 0.45)), Math.max(AX + s * half, AX + s * (half + 0.45))); m.pave(x0, x1 - 0.45, AX - half, AX + half, y + 0.09, C.wet, SURF.stone); m.water.flat(x0, x1 - 0.45, AX - half, AX + half, y + 0.24, 0.4, 0, white, 0.1, 0.5); }
function rim(m, x, z, R, y, half, h = 0.3) { const n = half ? 14 : 28, s = m.s.ink(C.light, SURF.plain, 0.05), t0 = half ? -Math.PI / 2 : 0, dt = (half ? Math.PI : 2 * Math.PI) / n; for (let i = 0; i < n; i++) { const a = t0 + i * dt, b = a + dt, q = (t, r, yy) => [x + Math.cos(t) * r, yy, z + Math.sin(t) * r], c = (a + b) / 2, nx = Math.cos(c), nz = Math.sin(c); look(s, q(a, R, y + h), q(b, R, y + h), q(b, R + 0.5, y + h), q(a, R + 0.5, y + h), 0, 1, 0); look(s, q(a, R + 0.5, y - 0.3), q(b, R + 0.5, y - 0.3), q(b, R + 0.5, y + h), q(a, R + 0.5, y + h), nx, 0, nz, 0.8, 1); look(s, q(a, R, y - 0.1), q(b, R, y - 0.1), q(b, R, y + h), q(a, R, y + h), -nx, 0, -nz, 0.6, 0.9); look(m.p.ink(C.wet, SURF.stone, 0.05), q(a, 0, y + 0.09), q(a, R, y + 0.09), q(b, R, y + 0.09), q(b, 0.01, y + 0.09), 0, 1, 0); }
  const f = m.zone.floor(x, z, R + 0.5, R + 0.5, 0, y + h); f.in = (lx, lz) => { const r = Math.hypot(lx, lz); return r >= R && r <= R + 0.5 && (!half || lx >= 0); }; }
function waters(m) {
  const w = m.water, { s, zone } = m, fall = (x, half, y1, y0, thrown, warm, great) => { w.fall(x, AX, half, y1, y0, thrown, warm); w.mist(x + thrown, AX, half, y0, 1.3); FALLS.push([x + thrown, y0, AX, great]); };
  /* 1: the fountain, two bowls on a stem */
  { const x = 490, y = L[0], R = 4.2; rim(m, x, AX, R, y, false, 0.45); w.round(x, AX, R, y + 0.36, 0.7, false, 0.35); s.ink(C.light, SURF.plain, 0.04); lathe(s, x, y, AX, [[0.9, 0], [0.9, 0.3], [0.45, 0.45], [0.35, 1.2], [0.6, 1.5], [1.75, 1.95], [1.8, 2.08], [1.5, 2.02], [0.3, 1.95], [0.22, 2.9], [0.8, 3.25], [0.82, 3.35], [0.6, 3.3], [0.12, 3.25]], 18); lathe(s.ink(C.gilt, SURF.plain, 0.03), x, y + 3.25, AX, [[0.12, 0], [0.2, 0.25], [0.08, 0.5], [0, 0.95]], 8); zone.circle(x, AX, 0.9, y - 1, y + 1.4); zone.circle(x, AX, 1.7, y + 1.5, y + 2.05); zone.circle(x, AX, 0.8, y + 2.0, y + 3.4); zone.floor(x, AX, 1.2, 1.2, 0, y + 2.02, true);
    w.round(x, AX, 1.7, y + 2.05, 0.8); w.skirt(x, AX, 0.82, 1.15, y + 3.34, y + 2.05); w.skirt(x, AX, 1.8, 2.3, y + 2.07, y + 0.36, 26); FALLS.push([x, y + 1, AX, 0.35]); channel(m, 494.55, X[1], 1.3, y); fall(X[1], 1.35, y + 0.2, L[1] + 0.24, 1.3, 0.8, 0.6); }
  /* 2 */ catchPool(m, X[1], 506.5, 3.6, L[1]); channel(m, 506.5, X[2], 1.3, L[1]); fall(X[2], 1.35, L[1] + 0.2, L[2] + 0.24, 1.2, 0.8, 0.6);
  /* 3: a pool for the fall, open to the long one, whose rim is flush with the ground; and the wide lip */
  { const y = L[2], P = POOL, b = P.deep; for (const [x0, x1, z0, z1] of [[527.4, 530, P.z0 - 2.6, P.z1 + 2.6], [538, 540.6, P.z0 - 2.6, AX - 8], [538, 540.6, AX + 8, P.z1 + 2.6], [530, 538, P.z0 - 2.6, P.z0], [530, 538, P.z1, P.z1 + 2.6]]) { if (x0 === 527.4) { for (const [p, q] of [[z0, AX - 3.6], [AX + 3.6, z1]]) m.low(x0, x1, y - 0.6, y + 0.06, p, q); } else m.low(x0, x1, y - 0.6, y + 0.06, z0, z1); }
    m.pave(P.x0, P.x1, P.z0, P.z1, y - b + 0.03, 0x6f7d68, SURF.stone); w.flat(P.x0, P.x1, P.z0, P.z1, y - 0.12, 0.05, 0, 0.0, 0.0, 0.12);
    m.pave(X[2], 530, AX - 3.6, AX + 3.6, y + 0.05, C.wet, SURF.stone); for (const q of SIDES) m.low(X[2], 527.5, y - 0.3, y + 0.3, Math.min(AX + q * 3.6, AX + q * 4.05), Math.max(AX + q * 3.6, AX + q * 4.05)); w.flat(X[2], 530, AX - 3.6, AX + 3.6, y + 0.16, 0.5, 0, 0.9, 0.2, 0.5); zone.floor(527, AX, 3, 3.6, 0, y + 0.06); w.fall(530, AX, 3.6, y + 0.15, y - 0.12, 0.2, 0.3);
    /* two crossings, flat slabs on low arches */
    for (const q of SIDES) { const z = AX + q * 7; m.s.ink(C.light, SURF.slab, 0.04).box(534, y + 0.04, z, 4.6, 0.13, 1.2); zone.floor(534, z, 4.6, 1.2, 0, y + 0.17); for (const e of SIDES) m.s.box(534, y + 0.24, z + e * 1.12, 4.6, 0.09, 0.1); }
    m.pave(538, X[3], AX - 7.2, AX + 7.2, y + UP + 0.012, C.wet, SURF.stone); w.flat(538, X[3] + 0.05, AX - 7, AX + 7, y + UP + 0.05, 1.1, 0, 0.05, 0.25, 0.3); for (const q of SIDES) m.low(540.6, X[3] + 0.27, y - 0.3, y + 0.26, Math.min(AX + q * 7, AX + q * 7.4), Math.max(AX + q * 7, AX + q * 7.4));
    w.fall(X[3] + 0.2, AX, 7, y + UP + 0.05, L[3] + 0.24, 2.3, 0.9); w.mist(X[3] + 2.5, AX, 6.6, L[3] + 0.24, 2.3); FALLS.push([X[3] + 2.4, L[3], AX, 1]);
    /* candles afloat on it, each on a saucer: lit by the hour, as every lamp is */
    for (let i = 0; i < 26; i++) { const x = P.x0 + 0.9 + (i * 0.618 % 1) * 6.2, z = P.z0 + 1.5 + i * 2.6; if (Math.abs(Math.abs(z - AX) - 7) < 1.8) continue; lathe(m.d.ink(0x3f6a38, SURF.plain, 0.1), x, y - 0.11, z, [[0.2, 0], [0.42, 0.03], [0.05, 0.04]], 8); m.d.ink(0xffd9a0, SURF.window, 0.02).drum(x, y - 0.07, z, 0.1, 0.13, 0.17, 6); } }
  /* 4: the fall's own pool, with a dry ledge kept behind the water */
  { const y = L[3]; m.low(554.6, 555, y - 0.3, y + 0.3, AX - 8.2, AX + 8.2); for (const q of SIDES) m.low(549.4, 555, y - 0.3, y + 0.3, Math.min(AX + q * 8.2, AX + q * 8.6), Math.max(AX + q * 8.2, AX + q * 8.6)); m.low(X[3], 549.4, y - 0.3, y + 0.14, AX - 8.6, AX + 8.6, C.wet, SURF.stone); m.pave(549.4, 554.6, AX - 8.2, AX + 8.2, y + 0.09, C.wet, SURF.stone); w.flat(549.4, 554.6, AX - 8.2, AX + 8.2, y + 0.24, 0.5, 0, 0.95, 0.1, 0.4); channel(m, 555, X[4], 1.6, y); fall(X[4], 1.65, y + 0.2, L[4] + 0.24, 1.3, 0.8, 0.65); }
  /* 5 */ catchPool(m, X[4], 578.5, 3.4, L[4]); channel(m, 578.5, X[5], 1.4, L[4]); fall(X[5], 1.45, L[4] + 0.2, L[5] + 0.24, 1.2, 0.8, 0.65);
  /* 6 */ { const y = L[5]; rim(m, X[5], AX, 5.2, y, true); w.round(X[5], AX, 5.2, y + 0.24, 0.9, true, 0.4, 16); channel(m, 599.65, X[6], 1.2, y); fall(X[6], 1.25, y + 0.2, L[6] + 0.24, 1.3, 0.8, 0.65); }
  /* 7, and over the wall */ { const y = L[6]; rim(m, X[6], AX, 7, y, true); w.round(X[6], AX, 7, y + 0.24, 0.8, true, 0.4, 20); channel(m, 629.45, X[7], 1.6, y, 1.6); w.fall(X[7], AX, 1.6, y + 0.2, -0.1, 0.9, 0.3); FALLS.push([X[7] + 1, 0, AX, 0.4]); }
}

/* flat stones over the channels: one at the head of the first fall, to stand and look down the whole of the water from */
function crossings(m) { for (const [x0, x1, k, w] of [[497.6, 500.9, 0, 2.1], [514.6, 516.8, 1, 2], [566.4, 568.4, 3, 2.3], [609, 611.2, 5, 1.9], [634, 636.4, 6, 2.3]]) m.low(x0, x1, L[k] + 0.25, L[k] + 0.38, AX - w, AX + w, C.flag, SURF.slab); }

/* ---------------- the seven, each its own idea ---------------- */
function* terraces(m, near) {
  const { s, zone } = m, bloom = [], g = (k, holes) => m.gravel(k ? X[k] + 0 : 480.05, X[k + 1] - 3.2, Z.in0 + (k ? 0 : -0.2), Z.face - 5, L[k] + 0.05, holes), turf = TURF.map((t) => [...t]);
  g(0, [[494.4, X[1], AX - 1.3, AX + 1.3]]); for (const o of SIDES) for (const [a, b] of [[8.5, 25.5], [29.5, 44.5]]) { const p = [AX + o * a, AX + o * b].sort((q, r) => q - r); parterre(m, 484, 496.6, p[0], p[1], L[0] + 0.05, bloom); }
  for (const o of SIDES) for (const [a, b] of [[8.5, 25.5], [29.5, 44.5]]) lawn(m, 484.2, 496.4, AX + o * a, AX + o * b, L[0]);
  for (const q of SIDES) { m.s.ink(C.stone, SURF.slab, 0.04); m.block(480.05, 481.65, L[0] - 1, L[0] + 2.6, AX + q * 7.2 - 0.8, AX + q * 7.2 + 0.8); s.ink(C.light, SURF.plain, 0.04).box(480.9, L[0] + 2.7, AX + q * 7.2, 0.98, 0.12, 0.98); m.urn(480.9, L[0] + 2.8, AX + q * 7.2, 1.5); }
  yield; g(1, [...turf, [X[1], 506.5, AX - 3.6, AX + 3.6], [506, X[2], AX - 1.3, AX + 1.3]]);
  { const at = []; for (const o of SIDES) for (const x of [509.5, 514.3, 519]) for (let i = 0; i < 8; i++) at.push([x, AX + o * (8.4 + i * 5.1)]); near.add(...orchard(m, at, L[1])); }
  yield; g(2, [[X[2], 530, AX - 3.6, AX + 3.6], [527.4, 540.6, POOL.z0 - 2.6, POOL.z1 + 2.6], [538, X[3], GROT.z0 - 2.6, Z.face]]); for (const o of SIDES) for (const x of [528.6, 539.4]) { m.urn(x, L[2] + 0.06, AX + o * 35.3, 1.5); m.cone(x, L[2], AX + o * 38.6, 0.85, 4.2); }
  for (const o of SIDES) { bed(m, 529.4, 538.6, AX + o * 40.4, AX + o * 46.4, L[2], bloom, 1); }
  for (const o of SIDES) for (const [a, b] of [[19.6, 32], [34.4, 46]]) bed(m, 627.4, 637, AX + o * a, AX + o * b, L[6], bloom, 2);
  yield; g(3, [[X[3], 555, AX - 8.2, AX + 8.2], [555, X[4], AX - 1.6, AX + 1.6]]); for (const o of SIDES) maze(m, AX, o, L[3], 'coast:gardens:maze:' + o); temple(m);
  { const [x, z] = heart(AX, -1), y = L[3]; m.block(x - 0.5, x + 0.5, y, y + 1.0, z - 0.5, z + 0.5); lathe(s.ink(C.light, SURF.plain, 0.04), x, y + 1, z, [[0.3, 0], [0.16, 0.2], [0.14, 0.7], [0.5, 1.05], [0.95, 1.2], [0.98, 1.3], [0.2, 1.22]], 14); zone.circle(x, z, 0.8, y + 1.9, y + 2.3); m.water.round(x, z, 0.9, y + 2.27, 0.05, false, 0, 14); for (const o of SIDES) m.bench(x, y + 0.05, z + o * 2.7, 0, -o); }
  yield; g(4, [...turf, [X[4], 578.5, AX - 3.4, AX + 3.4], [578, X[5], AX - 1.4, AX + 1.4]]); near.add(pergola(m));
  g(5, [...turf, [599, X[6], AX - 1.2, AX + 1.2]]);
  yield; near.add(cedars(m, [[606, AX - 27, 1.05], [612.5, AX - 42, 0.9], [604, AX + 26, 0.92], [613.5, AX + 21, 0.8], [608.5, AX + 42, 1.1]], L[5]));
  yield; near.add(blooms(bloom, 'coast:gardens:beds'));
}
/* a clipped lawn; and one with a low hedge about it and flowers down its middle */
const lawn = (m, x0, x1, z0, z1, y) => m.pave(x0, x1, Math.min(z0, z1), Math.max(z0, z1), y + 0.064, 0x45582a, SURF.plain);
function bed(m, x0, x1, za, zb, y, bloom, rows) {
  const z0 = Math.min(za, zb), z1 = Math.max(za, zb), h = y + 0.34, w = 0.2, V = (a, b, c) => new THREE.Vector3(a, b, c); lawn(m, x0, x1, z0, z1, y);
  for (const z of [z0, z1]) m.hedge(x0 - w, x1 + w, y, h, z - w, z + w); for (const x of [x0, x1]) m.hedge(x - w, x + w, y, h, z0 + w, z1 - w);
  /* flowers in blocks, each of one colour, thick enough to be seen from a ship: `rows` blocks across, and three along */
  const N = 3, dx = (x1 - x0 - 1.4) / rows, dz = (z1 - z0 - 1.4) / N; for (let i = 0; i < rows; i++) for (let j = 0; j < N; j++) {
    const a = x0 + 0.7 + i * dx + 0.35, b = a + dx - 0.7, c = z0 + 0.7 + j * dz + 0.35, d = c + dz - 0.7, hex = [0x84343a, 0xb8a27c, 0x564c78, 0xa0666c][(i * 2 + j + rows) % 4];
    m.v.ink(hex, 0, 0.1).box((a + b) / 2, y + 0.13, (c + d) / 2, (b - a) / 2, 0.13, (d - c) / 2, 0, 0.55, 2); m.v.ink(C.box, 0, 0.1).box((a + b) / 2, y + 0.08, (c + d) / 2, (b - a) / 2 + 0.16, 0.08, (d - c) / 2 + 0.16, 0, 0.6, 2);
    const n = Math.max(1, Math.round((b - a) / 1.3)), k = Math.max(1, Math.round((d - c) / 1.3)); for (let u = 0; u < n; u++) for (let v = 0; v < k; v++) { bloom.push({ c: V(a + (u + 0.5) * (b - a) / n, y + 0.26, c + (v + 0.5) * (d - c) / k), r: V(0.6, 0.18, 0.6), dense: 26 }); lathe(m.v.ink(hex, 0, 0.3), a + (u + 0.5) * (b - a) / n, y + 0.24, c + (v + 0.5) * (d - c) / k, [[0.6, 0], [0.4, 0.12], [0, 0.17]], 7, 0.75); } }
}
/* the little temple at the heart of the south maze: open all round, and a chest on the flat of its roof */
function temple(m) {
  const T = TEMPLE, y = L[3], ring = (r, n = 16) => Array.from({ length: n }, (_, i) => [T.x + Math.cos(i / n * 6.2832) * r, T.z + Math.sin(i / n * 6.2832) * r]), S = m.s;
  for (const [r, h] of [[3.05, 0.18], [2.75, 0.36]]) { S.ink(C.light, SURF.plain, 0.04).drum(T.x, y, T.z, r, r, h, 16); m.zone.prism(ring(r), 0, 0, y + h); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832, x = T.x + Math.cos(a) * 2.2, z = T.z + Math.sin(a) * 2.2; lathe(S.ink(C.light, SURF.plain, 0.04), x, y + 0.36, z, [[0.27, 0], [0.27, 0.12], [0.19, 0.2], [0.2, 1.4], [0.165, 3.5], [0.27, 3.75], [0.27, 3.9]], 9); m.zone.circle(x, z, 0.24, y, y + 4.3); }
  const b = y + 4.26; S.ink(C.stone, SURF.plain, 0.04).drum(T.x, b, T.z, 2.5, 2.5, 0.62, 16, true, 0.9, true); S.ink(C.light, SURF.plain, 0.04).drum(T.x, b + 0.6, T.z, 2.62, 2.85, 0.2, 16, true, 0.9, true).drum(T.x, b + 0.8, T.z, 2.85, 2.85, 0.12, 16); m.zone.prism(ring(2.62), b, b + 0.9); m.zone.prism(ring(2.85), 0, 0, b + 0.98 - 0.06);
  T.top = b + 0.92; shelter({ id: 'coast:gardens:temple', zone: 'coast', kind: 'stone', x: T.x, z: T.z, yaw: 0, hx: 2.4, hz: 2.4, top: b, rise: 0, open: true });
}
function pergola(m) {
  const x0 = 581, x1 = 586.4, y = L[4], h = 3.1, S = m.s, posts = [], zone = m.zone, zs = []; for (const o of SIDES) for (let i = 0; i < 11; i++) zs.push(AX + o * (4 + i * 4)); zs.sort((a, b) => a - b); const a = zs[0] - 0.6, b = zs[21] + 0.6;
  for (const z of zs) for (const x of [x0, x1]) { S.ink(C.light, SURF.plain, 0.05).box(x, y + 0.3, z, 0.3, 0.3, 0.3, 0, 0.8, 2); lathe(S, x, y + 0.6, z, [[0.24, 0], [0.18, 0.12], [0.17, 2.1], [0.26, 2.35], [0.26, 2.5]], 8); zone.circle(x, z, 0.27, y - 0.5, y + h); posts.push([x, z]); }
  S.ink(C.wood, SURF.wood, 0.08); for (const x of [x0, x1]) S.box(x, y + h + 0.1, (a + b) / 2, 0.13, 0.12, (b - a) / 2); for (let z = a + 0.3; z < b; z += 1.33) S.box((x0 + x1) / 2, y + h + 0.3, z, (x1 - x0) / 2 + 0.7, 0.09, 0.07);
  zone.box((x0 + x1) / 2, (a + b) / 2, (x1 - x0) / 2 + 0.6, (b - a) / 2, 0, y + h, y + h + 0.38); zone.floor((x0 + x1) / 2, (a + b) / 2, (x1 - x0) / 2 + 0.6, (b - a) / 2, 0, y + h + 0.4, true);
  for (let z = a + 1; z < b; z += 2) for (const x of [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4]) lathe(m.v.ink([0x35502a, 0x6d4540, 0x3d5a2c][Math.round(z + x) % 3], 0, 0.2), x, y + h + 0.32, z, [[0, 0.02], [0.55, 0.1], [0.36, 0.26], [0, 0.3]], 6, 0.7);
  /* the walk goes over the channel on a flat bridge, and seats stand between the columns */
  m.low(x0 - 0.6, x1 + 0.6, y + 0.24, y + 0.36, AX - 2.3, AX + 2.3, C.flag, SURF.slab); for (const o of SIDES) { for (const q of [14, 30]) m.bench(x0 + 0.1, y + 0.05, AX + o * q, 1, 0); for (const q of [10, 26, 42]) m.lamps.push({ x: (x0 + x1) / 2, y: y + 2.6, z: AX + o * q }) && m.d.ink(C.iron, SURF.plain, 0.02).drum((x0 + x1) / 2, y + 2.55, AX + o * q, 0.02, 0.02, 0.6, 4, false) && m.d.drum((x0 + x1) / 2, y + 2.52, AX + o * q, 0.2, 0.03, 0.16, 6, false) && m.d.ink(0xffd9a0, SURF.window, 0.02).drum((x0 + x1) / 2, y + 2.2, AX + o * q, 0.1, 0.16, 0.34, 6, true, 1, true); }
  return roses(posts, x0, x1, a, b, y, h + 0.3);
}

/* ---------------- the landing and the quays ---------------- */
function boat(M, x, y, z) {
  const n = 10, l = 2.6, sec = (i) => { const t = i / n * 2 - 1, w = 0.78 * Math.pow(1 - Math.abs(t) ** 2.6, 0.7), k = 0.16 * t * t; return [z + t * l, w, k]; };
  for (let i = 0; i < n; i++) { const [a, wa, ka] = sec(i), [b, wb, kb] = sec(i + 1); for (const s of SIDES) { const g = [x + s * wa, y + 0.42 + ka, a], h = [x + s * wb, y + 0.42 + kb, b], c = [x + s * wa * 0.55, y - 0.3 + ka, a], d = [x + s * wb * 0.55, y - 0.3 + kb, b]; M.ink(0x2f5a58, SURF.wood, 0.08); look(M, c, d, h, g, s, -0.2, 0, 0.75, 1); M.ink(0x8a6a44, SURF.wood, 0.08); look(M, c, d, h, g, -s, 0.2, 0, 0.6, 0.9); look(M, [x, y - 0.12, a], [x, y - 0.12, b], [x + s * wb * 0.7, y - 0.12, b], [x + s * wa * 0.7, y - 0.12, a], 0, 1, 0, 0.8, 0.7); M.ink(C.gilt, SURF.plain, 0.04); look(M, g, h, [h[0] + s * 0.07, h[1] + 0.03, h[2]], [g[0] + s * 0.07, g[1] + 0.03, g[2]], 0, 1, 0); } }
  M.ink(0x7a5b38, SURF.wood, 0.08); for (const t of [-1.2, 0.1, 1.3]) M.box(x, y + 0.2, z + t, 0.66, 0.03, 0.14); for (const s of SIDES) M.box(x + s * 0.3, y + 0.27, z + 0.3, 0.025, 0.025, 1.5, s * 0.05);
}
function landing(m) {
  const { s, zone } = m, y = L[6], N = Z.edge, S0 = QUAY.z1 + 0.6;
  /* the sea wall and the quay along the river: slabs five metres deep, and the ground let down under them */
  s.ink(C.stone, SURF.slab, 0.04); m.block(640.8, X[7], -6, y + UP, N, S0, { skip: 2 }); zone.pit((640.8 + X[7]) / 2, (N + S0) / 2, (X[7] - 640.8) / 2, (S0 - N) / 2, 0, y + UP).top = y + 3;
  { const dx = QUAY.x1 - QUAY.x0, dz = QUAY.z1 - QUAY.z0, l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), ux = dx / l, uz = dz / l, mx = QUAY.x0 + dx / 2 + uz * 2.7, mz = QUAY.z0 + dz / 2 - ux * 2.7; s.box(mx, (y + UP - 0.006 - 6) / 2, mz, l / 2, (y + UP - 0.006 + 6) / 2, 2.7, yaw, 0.85, 2); zone.box(mx, mz, l / 2, 2.7, yaw, -6, y + UP); zone.floor(mx, mz, l / 2, 2.7, yaw, y + UP); zone.pit(mx, mz, l / 2, 2.7, yaw, y + UP).top = y + 3; s.ink(C.light, SURF.plain, 0.04).box(mx - uz * 2.45, y + UP + 0.06, mz + ux * 2.45, l / 2, 0.08, 0.28, yaw); }
  s.ink(C.light, SURF.plain, 0.04); for (const [a, b] of [[N, AX - 27.2], [AX - 16.8, AX - 2], [AX + 2, AX + 21.9], [AX + 26.1, S0]]) s.box(X[7] - 0.28, y + UP + 0.06, (a + b) / 2, 0.3, 0.08, (b - a) / 2);
  m.gravel(X[6], 640.8, Z.ride0 + 0.1, S0 - 6, y + 0.05, [[629, 641, AX - 1.6, AX + 1.6]]);
  for (let x = 482; x < 640.8; x += 7) { const b = quayAt(x) - 4.8, to = Math.min(x + 7, 640.8); m.pave(x, to, x < X[6] ? Z.face + 0.3 : S0 - 6, b, y + 0.05, C.flag, SURF.slab); }
  /* the water gate: two tall columns, a gilt ball on each, that a ship steers for */
  for (const o of SIDES) { const z = AX + o * 5.2, x = 642.6; s.ink(C.light, SURF.plain, 0.04); m.block(x - 0.9, x + 0.9, y, y + 1.5, z - 0.9, z + 0.9); lathe(s.ink(C.light, SURF.plain, 0.03), x, y + 1.5, z, [[0.75, 0], [0.75, 0.25], [0.55, 0.5], [0.58, 3], [0.46, 9.4], [0.72, 9.8], [0.8, 10.2]], 14); s.box(x, y + 11.8, z, 0.85, 0.14, 0.85); lathe(s.ink(C.gilt, SURF.plain, 0.02), x, y + 11.94, z, [[0.2, 0], [0.15, 0.2], [0.52, 0.55], [0.6, 0.95], [0.45, 1.35], [0, 1.6]], 12); zone.circle(x, z, 0.62, y, y + 11.7); zone.box(x, z, 0.85, 0.85, 0, y + 11.6, y + 11.94); zone.floor(x, z, 0.85, 0.85, 0, y + 11.94); zone.circle(x, z, 0.5, y + 11.9, y + 13.4); }
  /* the water steps, ten metres wide, down into the sea; and the jetty with its boats */
  m.flight(X[7], AX - 22, 1, 0, 9.4, y + UP, -1.3); s.ink(C.dark, SURF.slab, 0.05).box(X[7] + 4.4, -3.6, AX - 22, 4.4, 2.3, 4.9);
  { const z = AX + 24, x1 = 662, d = 2.1; s.ink(C.stone, SURF.slab, 0.04); m.block(X[7], x1, 1.4, d, z - 2, z + 2); for (let x = X[7] + 2.4; x < x1; x += 4.4) for (const o of SIDES) m.block(x - 0.45, x + 0.45, -6, 1.5, z + o * 1.5 - 0.45, z + o * 1.5 + 0.45, { stand: false }); m.low(X[7], X[7] + 1.3, d, d + 0.32, z - 2, z + 2); m.low(X[7], X[7] + 0.65, d + 0.32, d + 0.64, z - 2, z + 2); m.lantern(x1 - 0.6, d, z - 1.5, 2.4); m.lantern(x1 - 0.6, d, z + 1.5, 2.4); for (const x of [650, 656]) for (const o of SIDES) { s.ink(C.iron, SURF.plain, 0.03).drum(x, d, z + o * 1.7, 0.13, 0.17, 0.5, 7); zone.circle(x, z + o * 1.7, 0.16, d, d + 0.5); } }
  for (const q of [-46, -32, -11, 12, 36, 48]) m.lantern(639.6, y + 0.05, AX + q); for (const q of [-39, 31, 42]) m.bench(638.6, y + 0.05, AX + q, 1, 0); for (let x = 492; x < 632; x += 20) m.lantern(x, y + 0.05, quayAt(x) - 5.8);
  for (const o of SIDES) for (const q of [21, 27, 33, 39]) m.cone(624.4, y, AX + o * q, 0.9, 4);
}
const quayAt = (x) => QUAY.z0 + (QUAY.z1 - QUAY.z0) * (x - QUAY.x0) / (QUAY.x1 - QUAY.x0);

/* ---------------- the piece ---------------- */
function* build(g, zone) {
  const t0 = performance.now(), m = new Mason(zone), out = { fires: [], chests: [], lamps: [] }; m.water = new WaterWork(); FALLS.length = 0;
  const near = new THREE.Group(), root = new THREE.Object3D(); root.name = 'coast:gardens'; near.name = 'coast:gardens:near';
  /* the ride's gravel lies on the land's own slope, so it is laid in short lengths */
  for (let x = 482; x < 636; x += 2) { const a = rideY(x) + 0.05, b = rideY(x + 2) + 0.05; m.p.ink(C.gravel, SURF.plain, 0.02).quad([x, a, Z.ride0], [x, a, Z.ride1], [x + 2, b, Z.ride1], [x + 2, b, Z.ride0]); }
  yield; yield* walls(m); yield; grotto(m, out); waters(m); crossings(m); yield; yield* terraces(m, near); yield; landing(m);
  for (const l of m.lamps) { out.lamps.push({ ...l, zone: 'coast', size: 1.1 }); }
  yield; const q = yield* m.meshes('coast:gardens'); yield; for (const k of ['s', 't', 'p', 'v']) root.add(q[k]); q.p.castShadow = false; near.add(q.d); root.add(q.f); q.f.castShadow = false; q.f.visible = false;
  const water = m.water.mesh('coast:gardens:water'); root.add(water);
  const at = [[650.6, AX + 20.6], [656.4, AX + 27.4]];
  /* the two boats ride the swell, each by itself */
  const boats = at.map(([x, z], i) => { const M = new Mesher(37063 + i); M.at(0, 0, 0); boat(M, 0, 0, 0); const b = M.mesh('coast:gardens:boat'); b.matrixAutoUpdate = true; b.position.set(x, 0, z); b.rotation.y = Math.PI / 2; near.add(b); return { b, i, box: zone.box(x, z, 2.3, 0.66, 0, -0.6, 0.35), floor: zone.floor(x, z, 2.3, 0.6, 0, 0.0) }; });
  root.add(near); g.add(root);
  /* fine within 95 m of the garden's edge, plain beyond */
  root.isLOD = true; root.autoUpdate = true; let is = null; root.update = (cam) => { const p = cam.position, d = Math.hypot(Math.max(480 - p.x, 0, p.x - 664), Math.max(-462 - p.z, 0, p.z + 330), Math.max(0, p.y - 60)), on = d < (is ? 105 : 95); if (on !== is) { is = on; near.visible = on; q.f.visible = !on; } };
  out.chests.push({ id: 'coast:gardens:temple', x: TEMPLE.x, z: TEMPLE.z, yaw: Math.PI / 2, reach: 3 });
  out.lit = m.lamps.map((l) => [l.x, l.y, l.z, 1, 0.62, 0.3, 9]); W = { boats }; root.userData.ms = Math.round(performance.now() - t0); return out;
}
function tick(dt, p) {
  if (!W || G.zone !== 'coast' || Math.abs(p.pos.x - 600) > 260 || Math.abs(p.pos.z + 380) > 260) return;
  for (const { b, i, floor } of W.boats) { const t = G.t * 0.9 + i * 2.1, y = Math.sin(t) * 0.05; b.position.y = y; b.rotation.x = Math.sin(t * 0.8 + 1) * 0.035; b.rotation.z = Math.sin(t * 0.63) * 0.02; floor.y = y - 0.1; }
}
/* the falls, each by how far it is from the ear, and the channels' run between them */
function mix(n) {
  const c = G.player.pos; if (c.x < 420 || c.x > 720 || c.z < -520 || c.z > -300) return n; let f = 0; for (const [x, y, z, k] of FALLS) f = Math.max(f, k * clamp(1 - Math.hypot(x - c.x, (y - c.y) * 0.8, (z - c.z) * 0.8) / 30, 0, 1) ** 1.7);
  n.falls = Math.max(n.falls || 0, f * 0.75); const run = c.x > 484 && c.x < 648 ? clamp(1 - Math.abs(c.z - AX) / 22, 0, 1) : 0; n.river = Math.max(n.river || 0, run * 0.6); return n;
}
mapMark('coast', 'The garden terraces', 566, -402, 'land', { small: true, at: 'in the garden terraces', near: 85 });

export const GARDENS = {
  id: 'gardens', order: 4, replaces: ['gardens'], land: LAND, clear: [{ box: [480, 670, -462, -262] }], paint, build, tick, mix,
  names: [[565, -402, 62, 'The Garden Terraces']], views: [{ jump: 'coast-gardens', name: 'The garden terraces' }],
  jumps: (kit) => ({ 'coast-gardens': { name: 'The Gilded Coast: the garden terraces', what: 'at the head of the capital’s gardens as the lamps are lit: seven terraces going down to the sea with a stair of water between them. A hedge garden, orange trees, a long pool, a maze, roses, old cedars, a landing with boats. Stairs on both sides of the water, a long slope down the left side for a horse, and you have the great leap and the glide', hour: 17.55, zone: 'coast', say: 'Follow the water down to the sea. One of the falls can be walked behind.', at: kit.facing(500.1, -402, 560, -402), pitch: 0.24, setup() { kit.leaper(200); SAVE.c.glide = true; } } }),
};
