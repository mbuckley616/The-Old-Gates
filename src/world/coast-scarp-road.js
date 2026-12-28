/* global THREE */
/* The scarp road and its gatehouse (Session 3702): La Route Royale's last mile, from the High Down to the plain, in five
   legs cut into a cliff a hundred and fifty metres high. Paved from the gatehouse down, a wall on the side one can fall
   from, the cut face held by another where it stands over the road, drains across it. It may be ridden */
import { drape } from './drape.js';
import { rng, lerp } from '../core/util.js';
import * as Land from './land.js';
import * as P from './coast-plan.js';
import { Mesher, SURF } from './kit.js';
import { nearFar } from './ironhaven-outside-kit.js';

const C = { light: 0xdccaa4, stone: 0xc9b58e, dark: 0xa08d6c, tile: 0xb0593a, tile2: 0x9c4e33, wood: 0x5c4230, iron: 0x2e2c2a, sett: [0xb0a183, 0xa4957a, 0xbaab8c], cope: 0xd8c8a4 };
export const HALF = 2.9, GATE = P.PLAN.gate;
/* the road's middle every 2.5 m from the gatehouse down, its turns rounded; `t`: along it, one long */
export const LINE = (() => {
  const Z = P.ZIG.map((p) => [p[0], p[1]]), out = [];
  for (let i = 1; i < Z.length; i++) { const a = Z[i - 1], b = Z[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.5)); for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  for (let r = 0; r < 9; r++) { const Q = out.map((p) => p.slice()); for (let i = 1; i < out.length - 1; i++) for (const c of [0, 1]) out[i][c] = (Q[i - 1][c] + 2 * Q[i][c] + Q[i + 1][c]) / 4; }
  return out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], z: p[1], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; });
})();
const FIRST = LINE.reduce((b, q, i) => (Math.hypot(q.x - GATE.x, q.z - GATE.z) < Math.hypot(LINE[b].x - GATE.x, LINE[b].z - GATE.z) ? i : b), 0) - 3;
/* a face that looks up, whichever way round it was handed (the inside of a hairpin folds over) */
const up = (M, a, b, c, d) => ((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0 ? M.quad(a, b, c, d) : M.quad(a, d, c, b));
/* how far a place is from the road, leaving out the stretch about `i` */
const clear = (x, z, i) => { let m = 1e9; for (let k = FIRST; k < LINE.length; k++) if (Math.abs(k - i) > 3) m = Math.min(m, Math.hypot(x - LINE[k].x, z - LINE[k].z)); return m; };

export function* buildRoad(g, zone) {
  const H = Land.heightAt, R = rng('coast-scarp-road'), pave = new Mesher(37021);
  pave.at(0, 0, 0, 0);
  const across = (q, d) => { const x = q.x - q.tz * d, z = q.z + q.tx * d; return [x, H(x, z) + 0.07, z]; };
  const END = [LINE.length - 14, LINE.length - 12, LINE.length - 13, LINE.length - 16];   /* the paving gives out where the road takes to the earth, a strip at a time; what is left of it lies loose beyond (Session 3763) */
  for (let i = FIRST; i < LINE.length - 12; i++) {
    const a = LINE[i], b = LINE[i + 1], drain = i % 18 === 4, D = [-HALF, -2.3, 0, 2.3, HALF];
    for (let k = 0; k < 4; k++) {
      const edge = k === 0 || k === 3; if (i >= END[k]) continue; pave.ink(drain ? C.dark : edge ? C.cope : R.pick(C.sett), edge || drain ? SURF.slab : SURF.stone, 0.1);
      const p = across(a, D[k]), q = across(a, D[k + 1]), r = across(b, D[k + 1]), s = across(b, D[k]); (q[2] - p[2]) * (s[0] - p[0]) - (q[0] - p[0]) * (s[2] - p[2]) > 0 ? drape(pave, p, q, r, s, H, 0.07) : drape(pave, p, s, r, q, H, 0.07);   /* and where the ground bends under a slab, laid to it (Session 3885) */
    }
  }
  { const W = rng('coast-scarp-road:end'); for (let n = 0; n < 34; n++) { const t = W() ** 1.6 * 13, i = Math.min(LINE.length - 2, LINE.length - 16 + Math.floor(t / 1.0)), q = LINE[i], d = (W() * 2 - 1) * (HALF - 0.4), [x, y, z] = across(q, d), w = 0.28 + W() * 0.34, l = 0.24 + W() * 0.3, e = W() * 3; pave.ink([C.cope, C.light, C.dark][n % 3], SURF.slab, 0.1); const P = (u, v) => { const X = x + u * Math.cos(e) + v * Math.sin(e), Z = z - u * Math.sin(e) + v * Math.cos(e); return [X, H(X, Z) + 0.06, Z]; }; up(pave, P(-w, -l * 0.8), P(w * 0.8, -l), P(w, l * 0.7), P(-w * 0.7, l)); } }
  const road = pave.mesh('coast:scarp:paving'); g.add(road);
  /* where the walls of a hairpin's two legs run into each other on the inside: a stout round post, that a horse shies off and
     does not catch on */
  const posts = [], all2 = (x, z) => { let m = 1e9; for (let k = FIRST; k < LINE.length; k++) m = Math.min(m, Math.hypot(x - LINE[k].x, z - LINE[k].z)); return m; };
  const turn = (i) => { const a = LINE[Math.max(FIRST, i - 4)], b = LINE[Math.min(LINE.length - 1, i + 4)]; return Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz); };
  yield; for (let i = FIRST + 8; i < LINE.length - 16; i++) {
    const w = turn(i), W = Math.abs(w); if (W < 0.75) continue; let top = true; for (let k = i - 5; k <= i + 5; k++) if (Math.abs(turn(k)) > W || (k < i && Math.abs(turn(k)) === W)) top = false; if (!top) continue;
    const q = LINE[i], s = Math.sign(w); for (let d = HALF; d < 12; d += 0.1) { const x = q.x - q.tz * s * d, z = q.z + q.tx * s * d; if (all2(x, z) >= HALF + 0.6) { posts.push([x, z]); break; } }
  }
  { const M = new Mesher(37022); for (const [x, z] of posts) { const y = H(x, z); M.at(x, y, z); M.ink(C.stone, SURF.stone, 0.06).drum(0, -2.4, 0, 1.0, 0.92, 3.6, 14); M.ink(C.cope, SURF.slab, 0.05).drum(0, 1.2, 0, 1.08, 1.08, 0.16, 14).drum(0, 1.36, 0, 0.98, 0.2, 0.3, 14); zone.circle(x, z, 1.0, y - 2.4, y + 1.4); } if (posts.length) g.add(M.mesh('coast:scarp:posts')); }
  /* the walls, a mesh to a stretch, so that what is out of sight is not drawn, and plain from afar */
  const SPAN = 74;
  for (let from = FIRST; from < LINE.length - 14; from += SPAN) {
    yield;
    const M = new Mesher(3703 + from), W = new Mesher(3704 + from), to = Math.min(LINE.length - 14, from + SPAN); let sx = 0, sy = 0, sz = 0, n = 0;
    for (let i = from; i < to; i++) {
      const a = LINE[i], b = LINE[i + 1], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, y = H(mx, mz), yb = H(b.x, b.z), ya = H(a.x, a.z);
      sx += mx; sy += y; sz += mz; n++;
      for (const s of [-1, 1]) {
        /* measured along the wall's own line, longer than the road's on the outside of a turn */
        const run = (o) => { const p = [a.x - a.tz * o, a.z + a.tx * o], r = [b.x - b.tz * o, b.z + b.tx * o], dx = r[0] - p[0], dz = r[1] - p[1]; return dx * a.tx + dz * a.tz < 0.05 ? null : { x: (p[0] + r[0]) / 2, z: (p[1] + r[1]) / 2, yaw: Math.atan2(dx, dz), len: Math.hypot(dx, dz) / 2 + 0.05 }; };
        const at = run(s * (HALF + 0.35)); if (!at) continue; const { x, z, yaw, len } = at; if (clear(x, z, i) < HALF + 0.2 || posts.some((p) => Math.hypot(x - p[0], z - p[1]) < 1.5)) continue;
        if (Math.hypot(x - GATE.x, z - GATE.z) < 9) continue;
        /* the fall beside it, asked over a few strides, so that a wall once begun goes on past a dip */
        let out = 1e9; for (let k = Math.max(FIRST, i - 4); k <= Math.min(LINE.length - 1, i + 4); k += 2) { const q = LINE[k]; for (const d of [6, 10]) out = Math.min(out, H(q.x - q.tz * s * d, q.z + q.tx * s * d) - H(q.x, q.z)); }
        if (out < -1.6) {   /* the drop's side: a wall to the hip, coped, a pier every eighth, a gap where a drain runs out */
          if (i % 18 === 4) { W.at(x, y - 0.1, z, yaw); W.ink(C.dark, SURF.slab, 0.06).box(s * 0.35, 0.05, 0, 0.8, 0.1, 0.45); continue; }
          const tilt = (yb - ya) / 2, post = i % 9 === 0;
          for (const m of [M, W]) { m.at(x, y, z, yaw); m.ink(C.stone, SURF.stone, 0.08); slope(m, 0.24, -1.4, 0.72, len, tilt); m.ink(C.cope, SURF.slab, 0.06); slope(m, 0.32, 0.72, 0.86, len, tilt); }
          if (post) for (const m of [M, W]) { m.ink(C.light, SURF.block, 0.05).box(0, 0.1, 0, 0.42, 1.1, 0.42).box(0, 1.27, 0, 0.5, 0.09, 0.5); }
          zone.box(x, z, post ? 0.42 : 0.3, len, yaw, y - 1.4, y + (post ? 1.36 : 0.86));
        } else {   /* the hill's side, where it stands over the road */
          const up = H(mx - a.tz * s * 6.4, mz + a.tx * s * 6.4) - y; if (up < 1.1) continue;
          const h = Math.min(2.7, 0.5 + up * 0.6), X = x - a.tz * s * 0.5, Z = z + a.tx * s * 0.5, tilt = (yb - ya) / 2;
          for (const m of [M, W]) { m.at(X, y, Z, yaw); m.ink(C.stone, SURF.stone, 0.1); slope(m, 0.55, -0.6, h, len, tilt); m.ink(C.cope, SURF.slab, 0.06); slope(m, 0.62, h, h + 0.14, len, tilt); }
          if (i % 9 === 0) for (const m of [M, W]) m.ink(C.light, SURF.block, 0.06).box(-s * 0.42, h * 0.42, 0, 0.3, h * 0.46 + 0.4, 0.5);
          zone.box(X, Z, 0.6, len, yaw, y - 0.6, y + h + 0.14);
        }
      }
    }
    /* turf and stones fallen at the walls' feet: near only */
    for (let i = from; i < to; i += 2) { const q = LINE[i], s = R() < 0.5 ? -1 : 1, d = s * R.range(2.3, 2.75), x = q.x - q.tz * d, z = q.z + q.tx * d, r = R.range(0.06, 0.2); M.at(x, H(x, z) + 0.05, z, R.range(0, 6)); M.ink(R.pick([0x8d8268, 0x7f765f, 0xa0926f]), SURF.block, 0.15).drum(0, 0, 0, r, r * 0.6, r * 0.8, 5); }
    if (n) nearFar(g, 'coast:scarp:walls:' + from, [sx / n, sy / n, sz / n], M.mesh('near'), W.mesh('far'), 130);
  }
}
/* a length of wall whose top and foot go with the road's fall: half as thick as `hx`, from y0 to y1, `t` up over half its length */
function slope(m, hx, y0, y1, l, t) {
  const p = (x, y, z) => [x, y + t * (z / l), z];
  m.quad(p(-hx, y0, -l), p(-hx, y0, l), p(-hx, y1, l), p(-hx, y1, -l), 0.8, 0.8, 1, 1); m.quad(p(hx, y0, l), p(hx, y0, -l), p(hx, y1, -l), p(hx, y1, l), 0.8, 0.8, 1, 1);
  m.quad(p(-hx, y1, l), p(hx, y1, l), p(hx, y1, -l), p(-hx, y1, -l)); m.quad(p(hx, y0, -l), p(-hx, y0, -l), p(-hx, y1, -l), p(hx, y1, -l), 0.8, 0.8, 1, 1); m.quad(p(-hx, y0, l), p(hx, y0, l), p(hx, y1, l), p(-hx, y1, l), 0.8, 0.8, 1, 1);
}

/* ---------------- the gatehouse ----------------
   a gate one drives a cart through, a guardroom over it under a steep tiled roof, and a round stair tower at its side.
   In its own measure the road goes along z, down to +z */
export function buildGate(g, zone) {
  const y0 = Land.heightAt(GATE.x, GATE.z), c = Math.cos(GATE.yaw), s = Math.sin(GATE.yaw), W = (x, z) => [GATE.x + x * c + z * s, GATE.z - x * s + z * c];
  const A = 3.3, SP = 3.6, HX = 7, HZ = 4.2, FL = 8.1, EV = 12.2, lit = [], lamps = [];
  const solid = (x, z, hx, hz, a, b) => { const q = W(x, z); zone.box(q[0], q[1], hx, hz, GATE.yaw, y0 + a, y0 + b); };
  const draw = (fine) => {
    const M = new Mesher(3711), S = fine ? 14 : 8, pt = (k) => { const t = Math.PI * k / S; return [-Math.cos(t) * A, SP + Math.sin(t) * A]; };
    M.at(GATE.x, y0, GATE.z, GATE.yaw);
    M.ink(C.light, SURF.stone, 0.05); for (const e of [-1, 1]) M.box(e * (A + HX) / 2, (SP - 3) / 2, 0, (HX - A) / 2, (SP + 3) / 2, HZ, 0, 0.75);
    for (const f of [-1, 1]) for (let k = 0; k < S; k++) { const p = pt(k), q = pt(k + 1), z = f * HZ, V = [[p[0], p[1], z], [q[0], q[1], z], [q[0], FL, z], [p[0], FL, z]]; if (f > 0) M.quad(...V); else M.quad(V[1], V[0], V[3], V[2]); }
    for (const e of [-1, 1]) M.box(e * (A + HX) / 2, (SP + FL) / 2, 0, (HX - A) / 2, (FL - SP) / 2, HZ, 0, 1);
    for (let k = 0; k < S; k++) { const p = pt(k), q = pt(k + 1); M.quad([p[0], p[1], HZ], [p[0], p[1], -HZ], [q[0], q[1], -HZ], [q[0], q[1], HZ], 0.6, 0.6, 0.6, 0.6); }
    /* the arch's own stones, the string course, the room over it, set out on corbels */
    M.ink(C.cope, SURF.block, 0.08);
    if (fine) for (const f of [-1, 1]) { for (let k = 0; k < S; k++) { const t = Math.PI * (k + 0.5) / S, r = A + 0.28; const x = -Math.cos(t) * r, y = SP + Math.sin(t) * r; wedge(M, x, y, f * (HZ + 0.06), t, 0.3, Math.PI * r / S * 0.47); } for (const e of [-1, 1]) for (let j = 0; j < 5; j++) M.box(e * (A + 0.28), -0.1 + j * 0.76, f * (HZ + 0.05), 0.3 + (j % 2) * 0.12, 0.35, 0.08); }
    M.ink(C.cope, SURF.slab, 0.05).box(0, FL + 0.1, 0, HX + 0.5, 0.18, HZ + 0.5);
    if (fine) for (const f of [-1, 1]) for (let i = 0; i < 10; i++) M.ink(C.stone, SURF.block, 0.08).box(-HX + 0.7 + i * (HX * 2 - 1.4) / 9, FL - 0.35, f * (HZ + 0.22), 0.2, 0.28, 0.24);
    M.ink(C.light, SURF.stone, 0.05).box(0, (FL + 0.28 + EV) / 2, 0, HX + 0.3, (EV - FL - 0.28) / 2, HZ + 0.3, 0, 0.95);
    M.ink(C.cope, SURF.slab, 0.05).box(0, EV + 0.1, 0, HX + 0.7, 0.16, HZ + 0.7);
    hip(M, 0, EV + 0.26, 0, HX + 0.95, HZ + 0.95, 5.2, 3.2);
    for (const f of [-1, 1]) for (const x of [-4.6, 0, 4.6]) { M.ink(C.cope, SURF.block, 0.05).box(x, 10.2, f * (HZ + 0.33), 0.72, 1.12, 0.09); M.ink(0xffffff, SURF.window, 0).box(x, 10.2, f * (HZ + 0.4), 0.46, 0.86, 0.05); if (fine) { M.ink(0x4f6a72, SURF.wood, 0.08); for (const e of [-1, 1]) M.box(x + e * 0.98, 10.2, f * (HZ + 0.42), 0.24, 0.88, 0.05); } }
    /* the stair tower, on the hill's side of the road */
    const tx = HX + 1.6, tz = -0.6; M.ink(C.light, SURF.stone, 0.05).drum(tx, -3, tz, 3.5, 3.15, 18.6, fine ? 20 : 10); M.ink(C.cope, SURF.slab, 0.05).drum(tx, 15.4, tz, 3.2, 3.65, 0.5, fine ? 20 : 10); M.ink(C.tile, SURF.plain, 0.12).drum(tx, 15.9, tz, 4.05, 0.02, 7.2, fine ? 20 : 10, false);
    M.ink(0xd8a53a, SURF.gilt, 0).drum(tx, 22.6, tz, 0.09, 0.05, 1.7, 6); M.box(tx, 23.9, tz - 0.45, 0.03, 0.22, 0.42);
    for (const [a, y] of [[2.6, 5], [1.2, 9], [3.6, 12.4]]) { const x = tx + Math.cos(a) * 3.3, z = tz + Math.sin(a) * 3.3; M.ink(0x1f2226, SURF.plain, 0).box(x, y, z, 0.12, 0.62, 0.12, -a); }
    if (fine) {
      /* the guard's door in the pier, under the arch, shut; an iron ring; a bench outside; a lantern in the arch */
      M.ink(C.cope, SURF.block, 0.05).box(A + 0.02, 1.2, 0.6, 0.08, 1.35, 0.78); M.ink(C.wood, SURF.wood, 0.05).box(A - 0.05, 1.1, 0.6, 0.06, 1.14, 0.56); M.ink(C.iron, SURF.plain, 0).box(A - 0.12, 1.1, 0.2, 0.03, 0.05, 0.1);
      M.ink(C.stone, SURF.block, 0.06).box(-HX + 1.6, 0.24, HZ + 0.7, 1.2, 0.28, 0.32).box(-HX + 1.6, 0.55, HZ + 0.7, 1.35, 0.05, 0.4);
      M.ink(C.iron, SURF.plain, 0).box(0, SP + A - 0.7, 0, 0.02, 0.7, 0.02).box(0, SP + A - 1.45, 0, 0.17, 0.03, 0.17).box(0, SP + A - 2.02, 0, 0.17, 0.03, 0.17); M.ink(0xffb060, SURF.ember, 0).box(0, SP + A - 1.74, 0, 0.12, 0.25, 0.12);
      /* two banners in the Crown's colours either side of the arch, on the side one comes to */
      for (const e of [-1, 1]) { M.ink(C.wood, SURF.wood, 0).box(e * 5.2, 7.5, -HZ - 0.42, 0.75, 0.05, 0.05); M.ink(0x8a2a26, SURF.cloth, 0.03).box(e * 5.2, 5.9, -HZ - 0.4, 0.6, 1.55, 0.02); M.ink(0xd8a53a, SURF.cloth, 0).box(e * 5.2, 6.3, -HZ - 0.43, 0.24, 0.24, 0.015, 0); }
    }
    return M.mesh(fine ? 'near' : 'far');
  };
  nearFar(g, 'coast:scarp:gate', [GATE.x, y0 + 8, GATE.z], draw(true), draw(false), 150);
  for (const e of [-1, 1]) solid(e * (A + HX) / 2, 0, (HX - A) / 2, HZ, -3, EV); solid(0, 0, A, HZ, SP + A * 0.95, FL); solid(0, 0, HX + 0.4, HZ + 0.4, FL - 0.05, EV + 0.24);
  /* its roofs, to stand on or slide off: the hip, and the cone in rings */
  { const ex = HX + 0.95, ez = HZ + 0.95; zone.floor(GATE.x, GATE.z, ex, ez, GATE.yaw, (lx, lz) => y0 + EV + 0.26 + 5.2 * Math.min(1, (ez - Math.abs(lz)) / ez, (ex - Math.abs(lx)) / (ex - 3.2)));
    const q = W(HX + 1.6, -0.6); for (let i = 0; i < 6; i++) zone.circle(q[0], q[1], 4.05 * (1 - (i + 0.35) / 6), y0 + 15.9 + i * 1.2, y0 + 15.9 + (i + 1) * 1.2); } { const q = W(HX + 1.6, -0.6); zone.circle(q[0], q[1], 3.4, y0 - 3, y0 + 16); } solid(-HX + 1.6, HZ + 0.7, 1.35, 0.4, -0.1, 0.6);
  { const q = W(0, 0); lamps.push({ x: q[0], y: y0 + SP + A - 1.74, z: q[1] }); lit.push([q[0], y0 + SP + A - 1.74, q[1], 1, 0.62, 0.28, 12]); } for (const f of [-1, 1]) for (const x of [-4.6, 0, 4.6]) { const q = W(x, f * (HZ + 0.6)); lit.push([q[0], y0 + 10.2, q[1], 1, 0.66, 0.34, 7]); }
  return { lamps, lit };
}
/* one stone of an arch, in the plane of the wall, turned to lie on the curve */
function wedge(M, x, y, z, t, hr, ht) { const c = Math.cos(Math.PI - t), s = Math.sin(Math.PI - t), P2 = (r, a, d) => [x + c * r - s * a, y + s * r + c * a, z + d], f = Math.sign(z); const V = [P2(-hr, -ht, 0.07 * f), P2(hr, -ht, 0.07 * f), P2(hr, ht, 0.07 * f), P2(-hr, ht, 0.07 * f)]; if (f > 0) M.quad(...V); else M.quad(V[1], V[0], V[3], V[2]); }
/* a hipped roof: the ridge `r` either side of the middle */
function hip(M, x, y, z, hx, hz, rise, r) {
  M.ink(C.tile, SURF.plain, 0.12); const a = [x - hx, y, z - hz], b = [x + hx, y, z - hz], c = [x + hx, y, z + hz], d = [x - hx, y, z + hz], p = [x - r, y + rise, z], q = [x + r, y + rise, z];
  M.quad(b, a, p, q, 0.85, 0.85, 1, 1); M.quad(d, c, q, p, 0.85, 0.85, 1, 1); M.tri(a, d, p, 0.85, 0.85, 1); M.tri(c, b, q, 0.85, 0.85, 1); M.quad(a, b, c, d, 0.5, 0.5, 0.5, 0.5);
  M.ink(C.tile2, SURF.plain, 0.05).box(x, y + rise, z, r + 0.15, 0.13, 0.16);
}
