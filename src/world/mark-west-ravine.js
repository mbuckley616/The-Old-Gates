/* global THREE */
/* The Mark, piece 4 west: the ravine that cuts the terraces, and what stands in it and over it (Session 4026). `world/mark-west.js` is the piece; only it imports this file.
   The land falls to the ravine's floor between 16 and 11 metres from its middle, and cannot fall sheer; so each terrace ends at a wall of stone `LIP` metres from the middle, with a floor over what
   the land leaves out behind it. In here x is along the strait from the ravine's middle, inward, z is north (up the cliff), and y is the height over the sea.
     `bed(z)` is the floor's height; `sides` the walls and their parapets; `bridges` the three of stone; `prop(K, sheet)` the timber that holds a house out over the drop; `beck` the
   water, most of it ice; `head` the fall it comes from. One mesh a kind, all in the kit's own material */
import * as Land from './land.js';
import { CITY, BRIDGES, YAW, level, front, on } from './mark-plan.js';
import { M, Pen, kitMaterial } from './mark-kit-mat.js';
import { Kit, SNOW } from './mark-kit-house.js';
import { rng, lerp } from '../core/util.js';

export const LIP = 13, S = CITY.ravine;
const ALL = 63, STONE = 0x5b5f67, STONE2 = 0x666a71, COPE = 0x70747b, TIMBER = 0x4a3828, TIMBER2 = 0x35281d, deckOf = (k) => level(k) + 0.12, zOf = (k) => -front(k);
const HOME = () => { const [x, z] = on(S, 0); return { x, z, F: 0, a: YAW, seed: 1 }; };
export const bed = (z, x = 0) => { const p = on(S + x, -z); return Land.heightAt(p[0], p[1]); };

export function begin() {
  const b = new Pen(false, 1 << 14), t = new Pen(false, 1 << 13), lie = new Pen(false, 1 << 12), K = new Kit(b, t), h = HOME(); K.home(h); lie.home({ ...h }); K.at(0, 0, 0); lie.frame(0, 0, 0);
  return { K, b, t, lie, r: rng('mark:west:ravine') };
}

/* the terraces' ends: a wall down to the ravine's floor either side, in lengths that step up with it, a floor over the slope of land behind, and a parapet but where a bridge comes in or a house stands (`open`: { k, side, z0, z1 }) */
export function sides({ K, b, r }, open) {
  for (let k = 0; k < CITY.n; k++) for (const e of [-1, 1]) {
    const y = deckOf(k), z0 = zOf(k), n = 4; K.at(0, 0, 0); const at = (a, c) => (e < 0 ? [-c, -a] : [a, c]);
    { const [x0, x1] = at(LIP - 0.4, LIP + 11); K.hold(x0, x1, z0, z0 + CITY.deep, y); }
    for (let i = 0; i < n; i++) { const a = z0 + CITY.deep * i / n, c = z0 + CITY.deep * (i + 1) / n, lo = Math.min(bed(a), bed(c)) - 1.2; if (y - lo < 1.4) continue; const [x0, x1] = at(LIP - 0.4, LIP + 0.6); b.ink(r() < 0.5 ? STONE : STONE2, M.block, 0.03); 
      /* its foot stands out a little, the more the deeper */
      const deep = y - lo, foot = deep > 9 ? lo + deep * 0.4 : lo; if (foot > lo) { const [f0, f1] = at(LIP - 1.1, LIP + 0.6); b.box(f0, f1, lo, foot, a, c, ALL, 0.62); K.hard(f0, f1, lo, foot, a, c); b.ink(SNOW, M.snow, 0); const [g0, g1] = at(LIP - 1.08, LIP - 0.4); b.box(g0, g1, foot, foot + 0.12, a, c, ALL, 0.95).ink(STONE, M.block, 0.03); }
      b.box(x0, x1, foot, y - 0.5, a, c, ALL, 0.8); K.hard(x0, x1, foot, y - 0.06, a, c); const [q0, q1] = at(LIP - 0.55, LIP + 0.6); b.ink(COPE, M.plain, 0.03).box(q0, q1, y - 0.5, y, a, c, ALL, 0.85); }
    /* the parapet */
    let run = [[z0 + 0.1, z0 + CITY.deep]]; for (const o of open) if (o.k === k && o.side === e) run = run.flatMap(([p, q]) => (o.z1 <= p || o.z0 >= q ? [[p, q]] : [[p, o.z0], [o.z1, q]])).filter(([p, q]) => q - p > 0.3);
    for (const [p, q] of run) { if (deckOf(k) - bed(q) < 1.6) continue; const [x0, x1] = at(LIP - 0.3, LIP + 0.4), m = Math.max(1, Math.round((q - p) / 1.8)); b.ink(0x6c7078, M.block, 0.03).box(x0, x1, y - 0.1, y + 0.98, p, q, ALL, 0.86); K.hard(x0, x1, y - 0.1, y + 1.05, p, q); K.hold(x0, x1, p, q, y + 1.12); b.ink(SNOW, M.snow, 0.015); for (let i = 0; i < m; i++) b.box(x0 - 0.03, x1 + 0.03, y + 0.98, y + 0.98 + lerp(0.1, 0.24, r()), lerp(p, q, i / m), lerp(p, q, (i + 1) / m), ALL, 0.94); }
  }
}

/* a floor of its own over the front of each terrace, from the ravine's lip out to `from(k)` and `to`, and over the third terrace's back at its west end: the land under the paving lies lower
   there than the paving can be found over (`land`, world/mark-west.js, which says why) */
export function fronts({ K }, from, to) {
  K.at(0, 0, 0); for (let k = 0; k < CITY.n; k++) { const z = zOf(k), y = deckOf(k); K.hold(from(k) - S, -LIP, z, z + 11, y); K.hold(LIP, to - S, z, z + 11, y); if (k === 2 || k === 5) K.hold(515 - S, to - S, z + 22, z + CITY.deep, y); }
}

/* the three bridges. One round arch from wall to wall, its springing lower the deeper the ravine is there; the highest has a second arch under it, thinner, as if the first
   builders had not trusted it. They stand a little proud of the plan's measures, and their crown is half a metre up */
export function bridges({ K, b, t, r }) {
  for (const q of BRIDGES) { if (q.over !== 'ravine') continue; const k = q.k, y = deckOf(k), z = -q.w, w = q.half + 0.55, L = q.long, top = (x) => y + 0.55 * Math.max(0, 1 - (x / L) ** 2); K.at(0, 0, 0);
    arch(K, b, z, w, y - 1.0, { 1: 9, 3: 11.5, 5: 12.5 }[k], top); if (k === 5) { arch(K, b, z, w * 0.62, y - 14.5, 9, () => y - 13.2); b.ink(SNOW, M.snow, 0.01).box(-LIP, LIP, y - 13.2, y - 13.06, z - w * 0.62, z + w * 0.62, ALL, 0.95); }
    /* its deck, trodden down the middle; and a parapet either side, with a stone stood up at each pier */
    const n = 14; for (let i = 0; i < n; i++) { const x0 = lerp(-L, L, i / n), x1 = lerp(-L, L, (i + 1) / n), y0 = top(x0), y1 = top(x1); b.ink(SNOW, M.trod, 0); for (const [a, c, f] of [[-q.half, -q.half * 0.5, 40], [-q.half * 0.5, q.half * 0.5, 245], [q.half * 0.5, q.half, 40]]) { b.flag = f; b.quad(x0, y0 + 0.02, z + c, x1, y1 + 0.02, z + c, x1, y1 + 0.02, z + a, x0, y0 + 0.02, z + a); b.flag = 0; }
      for (const e of [-1, 1]) { const a = e < 0 ? z - w : z + q.half, c = e < 0 ? z - q.half : z + w, m = Math.max(y0, y1); b.ink(0x6c7078, M.block, 0.03).box(x0, x1, Math.min(y0, y1) - 1.5, m + 1.0, a, c, ALL, 0.86).ink(SNOW, M.snow, 0.015).box(x0, x1, m + 1.0, m + 1.0 + lerp(0.1, 0.22, r()), a - 0.03, c + 0.03, ALL, 0.94); K.hard(x0, x1, y0 - 1.5, m + 1.05, a, c); K.hold(x0, x1, a, c, m + 1.12); } }
    K.hold(-L, L, z - q.half, z + q.half, (lx) => top(lx) + 0.02); K.hard(-L, L, y - 1.4, y - 0.12, z - w, z + w);
    for (const x of [-LIP - 0.8, LIP + 0.8]) for (const e of [-1, 1]) { const zz = z + e * (w + 0.1); b.ink(STONE2, M.block, 0.03).box(x - 0.55, x + 0.55, y - 1.4, y + 2.1, zz - 0.45, zz + 0.45, ALL, 0.85).ink(COPE, M.plain).box(x - 0.68, x + 0.68, y + 2.1, y + 2.3, zz - 0.58, zz + 0.58, ALL).ink(SNOW, M.snow, 0).box(x - 0.6, x + 0.6, y + 2.3, y + 2.5, zz - 0.5, zz + 0.5, ALL, 0.95); K.hard(x - 0.6, x + 0.6, y - 1.4, y + 2.4, zz - 0.5, zz + 0.5); }
    /* what the cold has hung under it */
    for (let i = 0; i < 26; i++) { const x = lerp(-9, 9, r()), e = r() < 0.5 ? -1 : 1, l = lerp(0.5, 2.6, r() * r()); t.ink(i & 1 ? 0xd4e6f2 : 0xa9cbe0, M.ice, 0.05).drum(x, y - 1.5 - l, z + e * (w - 0.1), 0.01, lerp(0.05, 0.14, r()), l, 5, false); } }
}
/* an arch across the ravine: `crown` the height of its underside's top, `rise` from its springing to that, `w` half its thickness; filled up to `top(x)`. Solid in eight upright strips */
function arch(K, b, z, w, crown, rise, top) {
  const R = LIP - 0.4, n = 18, under = (i) => { const a = Math.PI * i / n; return [-Math.cos(a) * R, crown - rise + Math.sin(a) * rise]; }, ring = (i, d) => { const a = Math.PI * i / n; return [-Math.cos(a) * (R + d), crown - rise + Math.sin(a) * (rise + d)]; };
  for (let i = 0; i < n; i++) { const [x0, y0] = under(i), [x1, y1] = under(i + 1), t0 = top(x0), t1 = top(x1); b.ink(STONE, M.block, 0.02); b.quad(x0, y0, z + w, x1, y1, z + w, x1, t1, z + w, x0, t0, z + w, 0.7, 1).quad(x1, y1, z - w, x0, y0, z - w, x0, t0, z - w, x1, t1, z - w, 0.7, 1); b.ink(0x4c5057, M.block, 0.02).quad(x1, y1, z + w, x0, y0, z + w, x0, y0, z - w, x1, y1, z - w, 0.5, 0.5);
    /* the ring of long stones, stood out from the wall */
    const A = ring(i, 0.95), B = ring(i + 1, 0.95), q = w + 0.12, c = i & 1 ? 0x7c8087 : 0x6b6f76; if (A[1] < top(A[0]) && B[1] < top(B[0])) { b.ink(c, M.plain, 0.05); b.quad(x0, y0, z + q, x1, y1, z + q, B[0], B[1], z + q, A[0], A[1], z + q, 0.85, 1).quad(x1, y1, z - q, x0, y0, z - q, A[0], A[1], z - q, B[0], B[1], z - q, 0.85, 1).quad(A[0], A[1], z + q, B[0], B[1], z + q, B[0], B[1], z + w, A[0], A[1], z + w).quad(B[0], B[1], z - q, A[0], A[1], z - q, A[0], A[1], z - w, B[0], B[1], z - w).quad(x1, y1, z + q, x0, y0, z + q, x0, y0, z + w, x1, y1, z + w, 0.5, 0.5).quad(x0, y0, z - q, x1, y1, z - q, x1, y1, z - w, x0, y0, z - w, 0.5, 0.5); } }
  for (let i = 0; i < n; i++) { const [x0, y0] = under(i), [x1, y1] = under(i + 1); K.hard(x0, x1, Math.max(y0, y1) - 0.2, Math.min(top(x0), top(x1)) - 0.1, z - w, z + w); }
  /* and the piers it springs from, down the walls to the ravine's floor */
  for (const e of [-1, 1]) { const y1 = crown - rise + 0.4, lo = bed(z, e * 11) - 1.5; if (y1 - lo < 1) continue; const x0 = e < 0 ? -LIP - 0.3 : R - 1.0, x1 = e < 0 ? -R + 1.0 : LIP + 0.3; b.ink(STONE2, M.block, 0.02).box(x0, x1, lo, y1, z - w - 0.25, z + w + 0.25, ALL, 0.6).ink(COPE, M.plain).box(x0 - 0.1, x1 + 0.1, y1, y1 + 0.35, z - w - 0.35, z + w + 0.35, ALL); K.hard(x0, x1, lo, y1 + 0.35, z - w - 0.25, z + w + 0.25); }
}

/* what holds a house out over the drop. `h` is the kit's sheet, its back over the ravine on side `e` (-1 the seaward side); its body is h.gd deep and `half` wide. Two great sills run back under the
   floor into the terrace; from the wall below, on a course of corbels, struts lean out to carry them; and joists lie across, closed with boards, for the kit gives a house no underside */
export function prop({ K, b, t }, h, e, half, r, short = 6.4) {
  const [X, Z] = [h.s - S, -h.w_], y = h.F - h.up, out = Math.abs(X) - h.gd, edge = LIP - 0.4, reach = edge - out; if (reach < 0.4) return; K.at(0, 0, 0);
  const x = (a, c) => (e < 0 ? [-c, -a] : [a, c]), [x0, x1] = x(out - 0.32, edge + 0.4), yb = y - 0.95; b.ink(TIMBER2, M.board, 0.03).box(x0, x1, yb + 0.34, h.F - 0.02, Z - half - 0.2, Z + half + 0.2, ALL, 0.8); K.hard(x0, x1, yb + 0.1, h.F - 0.02, Z - half - 0.2, Z + half + 0.2);
  b.ink(TIMBER, M.grain, 0.05); const n = half > 3.6 ? 4 : 3, drop = Math.min(short, reach * 1.45 + 1.2), foot = Math.max(yb - drop, bed(Z, e * 10) + 0.6); for (let i = 0; i < n; i++) { const z = Z + lerp(-half + 0.15, half - 0.15, i / (n - 1)); const [s0, s1] = x(out - 0.6, edge + 0.3); b.box(s0, s1, yb, yb + 0.38, z - 0.2, z + 0.2, ALL, 0.8);
    b.beam(e * (edge + 0.1), foot, z, e * (out + 0.3), yb + 0.08, z, 0.19).beam(e * (edge + 0.1), lerp(foot, yb, 0.52), z, e * lerp(edge, out, 0.52), yb + 0.05, z, 0.14); const [c0, c1] = x(edge - 0.35, edge + 0.3); b.ink(COPE, M.plain, 0.04).box(c0, c1, foot - 0.5, foot + 0.1, z - 0.32, z + 0.32, ALL, 0.7).ink(TIMBER, M.grain, 0.05); }
  const [p0, p1] = x(out - 0.35, out - 0.05); b.box(p0, p1, yb + 0.3, yb + 0.62, Z - half - 0.45, Z + half + 0.45, ALL, 0.85); const [q0, q1] = x(out + 0.25, out + 0.45); b.box(q0, q1, yb - 0.2, yb + 0.02, Z - half - 0.1, Z + half + 0.1, ALL, 0.7);
  /* ice along the sill */
  for (let i = 0; i < 9; i++) { const l = lerp(0.25, 1.3, r() * r()); t.ink(0xbcd8e8, M.ice, 0.05).drum(e * (out - 0.2), yb + 0.3 - l, Z + lerp(-half, half, r()), 0.01, lerp(0.03, 0.08, r()), l, 4, false); }
}

/* the lowest terrace comes down to the ravine's floor by a few broad steps, either side, at its back */
export function ramp({ K, b }, e, z0, z1) {
  K.at(0, 0, 0); const y = deckOf(0), x0 = LIP - 1.1, x1 = 6.4, wall = LIP - 0.4, lo = Math.min(bed(z0, e * x1), bed(z1, e * x1)) + 0.02, n = Math.max(2, Math.round((y - lo) / 0.24)), at = (x) => lerp(lo, y, Math.min(1, Math.max(0, (x - x1) / (x0 - x1))));
  for (let i = 0; i < n; i++) { const p = lerp(x1, x0, i / n), [a, c] = e < 0 ? [-wall, -p] : [p, wall], t = lerp(lo, y, (i + 1) / n); b.ink(i & 1 ? 0x767a81 : 0x6c7077, M.plain, 0.05).box(a, c, lo - 1.5, t - 0.04, z0, z1, ALL, 0.8).ink(SNOW, M.snow, 0.01).box(a, c, t - 0.04, t, z0, z0 + 0.7, ALL, 0.95); }
  const m = e * (wall + 0.2 + x1) / 2, h = (wall + 0.2 - x1) / 2; K.hold(m - h, m + h, z0, z1, (lx) => at(e * lx) + 0.02);
}

/* the head of a stair out of the ravine: a floor of stone on the wall, railed toward the drop */
export function landing({ K, b }, e, z0, z1, y) {
  K.at(0, 0, 0); const x = (a, c) => (e < 0 ? [-c, -a] : [a, c]), [x0, x1] = x(8.6, LIP + 0.2); b.ink(STONE2, M.block, 0.03).box(x0, x1, y - 1.6, y - 0.02, z0, z1, ALL, 0.75); b.flag = 200; b.ink(SNOW, M.trod, 0).T(x0, x1, z0, z1, y); b.flag = 0; K.hard(x0, x1, y - 1.6, y - 0.1, z0 + 1, z1); K.hold(x0, x1, z0, z1, y);
  for (const [p0, p1, q0, q1] of [[8.35, 8.85, z0, z1], [8.35, LIP + 0.2, z1 - 0.5, z1]]) { const [a, c] = x(p0, p1); b.ink(0x6c7078, M.block, 0.03).box(a, c, y - 0.1, y + 1.0, q0, q1, ALL, 0.86).ink(SNOW, M.snow, 0).box(a - 0.03, c + 0.03, y + 1.0, y + 1.16, q0, q1, ALL, 0.94); K.hard(a, c, y - 0.1, y + 1.05, q0, q1); }
}

/* the beck: it comes down the middle in the open and most of it is ice, with black water where it runs quickest, and stones in it with snow on their heads */
export function beck({ K, b, lie, r }, z0, z1) {
  const n = Math.round((z1 - z0) / 2.4), mid = (z) => Math.sin(z * 0.11) * 1.6 + Math.sin(z * 0.043 + 1) * 1.4, wide = (z) => 2.1 + 0.8 * Math.sin(z * 0.19 + 2); K.at(0, 0, 0);
  for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n), ya = bed(a) + 0.14, yc = bed(c) + 0.14, X = (z, u) => mid(z) + u * wide(z); const dark = (z) => 0.42 * Math.max(0, Math.sin(z * 0.27) - 0.1), two = (u0, u1, v0, v1, hex) => lie.ink(hex, M.ice, 0.03).quad(X(a, u0), ya, a, X(c, u1), yc, c, X(c, v1), yc, c, X(a, v0), ya, a).quad(X(a, v0), ya, a, X(c, v1), yc, c, X(c, u1), yc, c, X(a, u0), ya, a), p = dark(a), q = dark(c);
    two(-1, -1, -p - 0.12, -q - 0.12, 0xc3dcea); two(p + 0.12, q + 0.12, 1, 1, 0xd6e8f2); two(-p - 0.12, -q - 0.12, -p, -q, 0x9cc3d8); two(p, q, p + 0.12, q + 0.12, 0x9cc3d8); if (p + q > 0.01) two(-p, -q, p, q, 0x1d2f3a);
    if (r() < 0.6) { const e = r() < 0.5 ? -1 : 1, x = mid(a) + e * (wide(a) + lerp(0.1, 1.2, r())), R = lerp(0.35, 1.1, r() * r()), y = bed(a, x); if (Math.abs(x) > 5.4) continue; b.ink([0x4c5057, 0x5b5f67, 0x43474d][Math.floor(r() * 3)], M.rubble, 0.05).drum(x, y - 0.4, a, R * 1.05, R * 0.72, 0.4 + R * 0.7, 7, false).ink(SNOW, M.snow, 0).drum(x, y + R * 0.7, a, R * 0.8, R * 0.3, R * 0.3, 7); K.round(x, a, R * 0.9, y - 0.5, y + R * 0.95); } }
}
/* a tall stone at the side of a road that leaves the city, with a cairn at its foot; three rings are cut round it, one over another */
export function stone({ K, b }, s, w) {
  K.at(0, 0, 0); const x = s - S, z = -w, y = bed(z, x) - 0.3; b.ink(0x565a61, M.rubble, 0.04).drum(x, y, z, 0.62, 0.42, 4.0, 7).ink(SNOW, M.snow, 0).drum(x, y + 4.0, z, 0.46, 0.16, 0.24, 7); for (const h of [2.3, 2.7, 3.1]) b.ink(0x2c2f34, M.plain).drum(x, y + h, z, 0.55 - h * 0.018, 0.55 - h * 0.018 - 0.004, 0.09, 7);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, q = 0.3 + 0.07 * ((i * 3) % 4); b.ink(i & 1 ? STONE : STONE2, M.rubble, 0.05).drum(x + Math.cos(a) * 0.95, y, z + Math.sin(a) * 0.95, q * 1.2, q * 0.7, 0.35 + q, 6); } K.round(x, z, 1.1, y, y + 4);
}

/* where it comes from: a fall down the crag at the ravine's head, frozen from top to bottom */
export function head({ K, b, r }, z0, z1) {
  K.at(0, 0, 0); const nx = 11, nz = 14, wide = (v) => 5.0 - 1.9 * v, P = [], INK = [0xc3dcea, 0xd9ecf6, 0xaed2e4, 0xd0e6f1];
  /* the sheet: in steps, each a hanging face and a shelf the snow lies on */
  for (let j = 0; j <= nz * 2; j++) { const step = j >> 1, v = (step + (j & 1 ? 0.12 : 0)) / nz, z = lerp(z0, z1, v), y = bed(lerp(z0, z1, Math.min(1, (step + (j & 1)) / nz))) + 0.35; P.push([...Array(nx + 1)].map((_, i) => { const u = i / nx * 2 - 1; return [u * wide(v), y + (1 - u * u) * 0.75 + 0.22 * Math.sin(i * 2.3 + step * 1.7), z - 0.45 * Math.sin(i * 1.9 + step) * (1 - u * u) - (1 - u * u) * 0.5]; })); }
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < nx; i++) { const [a, c, d, e] = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]]; if (j & 1) b.ink(SNOW, M.snow, 0.02); else b.ink(INK[(i * 3 + j) % 4], M.ice, 0.04); b.quad(...a, ...c, ...d, ...e); }
  /* what hangs from each shelf over the face under it, longest in the middle; and the buttresses it has grown at its foot */
  for (let j = 1; j < P.length - 1; j += 2) for (let i = 0; i < 15; i++) { const u = (i + r()) / 15 * 2 - 1, f = (u + 1) / 2 * nx, q = P[j][Math.min(nx, Math.round(f))], v = (j >> 1) / nz, x = u * wide(v), drop = (q[1] - P[j - 1][Math.min(nx, Math.round(f))][1]) * lerp(0.35, 1.05, r()), R = lerp(0.1, 0.34, r()); if (drop < 0.4) continue; b.ink(INK[Math.floor(r() * 4)], M.ice, 0.04).drum(x, q[1] + 0.05 - drop, q[2] - 0.12, 0.02, R, drop, 6, false); }
  for (let i = 0; i < 9; i++) { const u = (i + r()) / 9 * 2 - 1, R = lerp(0.5, 1.05, r()), z = z0 - lerp(0, 1.4, r()) * (1 - u * u); b.ink(INK[i % 4], M.ice, 0.04).drum(u * 4.6, bed(z) - 0.4, z, R, R * 0.35, lerp(1.2, 3.2, r()), 7).drum(u * 4.6 + 0.4, bed(z) - 0.4, z + 0.5, R * 0.8, 0.05, lerp(1.6, 3.8, r()), 6, false); }
}

/* what was drawn, as meshes; and what is solid */
export function* finish({ K, b, t, lie }, g, zone) {
  for (const q of K.S) zone.box(...q); for (const c of K.rounds) zone.circle(...c); yield; for (const f of K.tops) zone.floor(...f); yield;
  const add = (P, name, cast = true) => { if (!P.ni) return; const m = new THREE.Mesh(P.geometry(), kitMaterial()); m.name = `mark:west:${name}`; m.matrixAutoUpdate = false; m.castShadow = cast; m.receiveShadow = true; g.add(m); }; add(b, 'ravine'); yield; add(t, 'ice'); add(lie, 'beck:paving', false); yield;
}
