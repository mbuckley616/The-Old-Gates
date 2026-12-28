/* global THREE */
// The broken bridge (Session 3706; the Gilded Coast's piece 13, place 7 of docs/regions/gilded-coast.md). Far older and
// heavier than the city: great blocks laid without mortar, seven metres of pier to each side of the water's line and four
// arches of five gone. No way over it for walking. From the north bank's green ramp the way goes
//
//   the ramp's end      an arch begun in the air, and eleven metres to the next           the first leap, in plain sight
//   P1, P2              the one arch that stands, whole, between them
//   P2                  a rough way up it out of the water, on the side toward the isle: a fallen slab, the pier's own
//                       foot, and four long stones that stick out of its face
//   the great pier      a gate tower's stump on it, the road going in under. Low stones on its north side to come down on.
//                       In the stump, up its own fallen corner, the chest. Two archers hold it
//   the long arm        nine metres of arch with nothing under them
//   P4                  broken off at eleven metres, lower than all of it
//   the south end       fallen both ways: a stair of blocks up out of the river, and down to the road
//
// It is built as it was laid: courses, and in each course blocks, each there or gone (`cells`). A block that is there is drawn
// on whatever side of it is bare, is stood on where its top is bare, and stops a body. So wherever it is broken it is broken
// block by block, and what looks like a place to land is one. The rest (the arch stones, the long stones, what lies in the
// river) are blocks of their own. Every number is a first guess.
import { G } from '../game/ctx.js';
import { SURF } from './kit.js';
import { heightAt } from './land.js';
import { rng, lerp, smooth, sat } from '../core/util.js';
import { Old, solidBlock } from './coast-isle-stone.js';
import { nearFar } from './ironhaven-outside-kit.js';

/* it runs along z at `x`, the deck `D` over the water, `W` from its middle to either face */
export const SPAN = { x: -140, D: 17, W: 6, far: 135 };
const X0 = SPAN.x, D = SPAN.D, W = SPAN.W, FOOT = -7.5;
const LX = [-6, -4.1, -2, 0, 2, 4.1, 6], LANES = 6;
/* the courses' edges, bottom to top: to the deck, to the floor of the tower's room, to the top of its walls */
const Y = (() => { const R = rng('coast:isle:courses'), run = (a, b, n) => { const h = Array.from({ length: n }, () => R.range(0.82, 1.18)), s = h.reduce((p, q) => p + q, 0); let y = a; return h.map((v) => (y += v / s * (b - a))); }; return [FOOT, ...run(FOOT, D, 16), ...run(D, 24, 5), ...run(24, 37.5, 9)]; })();
const cD = 16, cT = 21;                                      // the course that lies on the deck; the one on the room's floor
export const ROOM = { x: X0 - 1.6, z: -56.4, y: Y[cT] };      // the chest, its back to the south wall

/* the masses, north to south, and between each two an arch: how far of it is left on either side, metres out from the
   face it springs from; `top`, the course a remnant's top lies on, where it is broken off lower than the deck */
const MASS = [[-160, -146], [-126.5, -117.5], [-98.5, -89.5], [-70, -52], [-32.5, -23.5], [-13, 15.5]];
const ARCH = [{ a: 4.7, b: 3.9 }, { whole: true, a: 99, b: 99 }, { a: 3.4, b: 3.7, topB: cD - 3 }, { a: 8.7, b: 1.6, topB: cD - 5 }, { a: 1.8, b: 0, topA: cD - 5 }]
  .map((o, i) => { const za = MASS[i][1], zb = MASS[i + 1][0], r = (zb - za) / 2; return { ...o, za, zb, r, z: (za + zb) / 2, y: D - 1.75 - r }; });
const RING = 1.25;                                           // the arch stones' depth
const PIERS = [1, 2, 3, 4], mid = (i) => (MASS[i][0] + MASS[i][1]) / 2;

/* how many courses of a mass are left at a place: the course its top lies on */
const NB = rng('coast:isle:broken'), nick = Array.from({ length: 400 }, () => NB());
const N = (l, z, k = 0) => nick[Math.abs((l * 37 + Math.floor(z * 1.7) * 11 + k * 101)) % 400];
function topOf(m, l, z) {
  if (m === 0) return z > -147.6 && l === 5 ? cD - 1 : cD;
  if (m === 1) return z < -125 && l === 0 ? cD - 1 : cD;
  if (m === 2) return z > -91 && l >= 4 ? cD : z > -90.8 && l === 0 ? cD - 2 : cD;
  if (m === 3) {
    if (z < -64) {                                           // before the tower: down to the low stones on the west, the fallen corner on the east
      if (l <= 2 && z < -68.4) return cD - 2; if (l <= 2 && z < -66.8) return cD - 1;
      if (l === 5) return z < -68.2 ? cD + 1 : z < -66.3 ? cD + 2 : cD + 3; if (l === 4 && z > -66.3) return cD + 4;
      return cD;
    }
    if (z > -54) return cD;
    const u = (z + 64) / 10, north = z < -62.1, south = z > -55.9;
    if (north) return l >= 4 ? cT : l === 0 ? cT + 4 : cT + 1;
    if (south) return [cT + 8, cT + 8, cT + 7, cT + 6, cT + 4, cT + 4][l];
    if (l === 0) return cT + 3 + Math.round(u * 5 - 0.2); if (l === 5) return cT + (u < 0.35 ? 1 : u < 0.65 ? 2 : 4);
    return cT;
  }
  if (m === 4) return cD - 4 - (z < -30.4 && l < 2 ? 1 : 0) - (l === 0 ? 1 : 0) + (l === 4 && z > -27.6 ? 1 : 0);
  /* the south end: a piece of the crown still up, a rough stair of blocks out of the river to it, the west side fallen
     furthest, and on the south the road's own courses going down to the bank, each lane broken off where it broke */
  const [n, up, s, down, wear] = [[-7.4, 0.62, -4.6, 1.5, 2], [-8.6, 0.5, -3.2, 1.6, 0], [-5.4, 1.2, -1.2, 1.56, 0], [-7.8, 0.7, 0.2, 1.45, 0], [-9.2, 0.42, 1.4, 1.3, 0], [-9.8, 0.36, -5.4, 1.25, 1]][l];
  return Math.max(1, cD - wear - Math.max(0, Math.ceil((n - z) / up), Math.ceil((z - s) / down)));
}
/* what is cut out of a mass: the road's way under the tower, and a window in its south wall */
const hollow = (m, c, l, z) => m === 3 && z > -64 && z < -54 && ((c >= cD && c < cD + 4 && (l === 2 || l === 3)) || (z > -55.9 && l === 2 && (c === cT + 3 || c === cT + 4)));

/* ---- the blocks: for each course and lane, a run of cells along z, [z0, z1, y0, y1], in order ---- */
let CELLS = null;
function cells() {
  if (CELLS) return CELLS;
  const R = rng('coast:isle:blocks'), out = [];
  for (let c = 0; c < Y.length - 1; c++) for (let l = 0; l < LANES; l++) {
    const row = []; row.c = c; row.l = l; out.push(row); const y0 = Y[c], y1 = Y[c + 1];
    const lay = (za, zb, len, is) => {
      /* a joint wherever the wall is broken off, so that no block is half there */
      const forced = []; for (let z = za + 0.1, was = is(za + 0.05); z < zb - 0.04; z += 0.1) { const now = is(z); if (now !== was) forced.push(z - 0.05); was = now; }
      const F = [za, ...forced, zb];
      for (let i = 1; i < F.length; i++) { const a = F[i - 1], b = F[i], n = Math.max(1, Math.round((b - a) / len)), w = (b - a) / n; let p = a;
        for (let j = 1; j <= n; j++) { const q = j === n ? b : a + j * w + (((c + l) % 2 ? 0.27 : -0.27) + R.range(-0.12, 0.12)) * w, t = is((p + q) / 2, p, q); if (t) row.push([p, q, y0, y1]); p = q; } }
    };
    MASS.forEach(([za, zb], m) => {
      lay(za, zb, 2.5, (z) => c < topOf(m, l, z) && !hollow(m, c, l, z));
      const A = ARCH[m]; if (!A || c >= cD) return;
      /* over the arch: a block stands if its four corners are clear of the opening and it is within what is left of that side */
      lay(A.za, A.zb, 1.4, (z, p = z - 0.6, q = z + 0.6) => {
        if (y0 < A.y) return false; if (A.whole && c === cD - 1) return true; /* the road's own course goes over the crown unbroken */ const near = Math.min(...[p, q].map((v) => Math.hypot(v - A.z, y0 - A.y))), lo = p < A.z && q > A.z ? y0 - A.y : near; if (lo < A.r + 0.25) return false;
        if (A.whole) return true; const sa = z - A.za, sb = A.zb - z, side = sa < sb; if (c >= (side ? A.topA : A.topB) ) return false;
        const reach = side ? A.a : A.b; return Math.min(sa, sb) + (q - p) / 2 < reach - N(l, c * 2.1, side ? 1 : 2) * 1.7 + 0.35;
      });
    });
    row.sort((p, q) => p[0] - q[0]);
  }
  return (CELLS = out);
}
const rowAt = (c, l) => (c < 0 || l < 0 || l >= LANES || c >= Y.length - 1 ? null : cells()[c * LANES + l]);
const there = (c, l, z) => { const r = rowAt(c, l); if (!r) return false; for (const q of r) if (z >= q[0] && z <= q[1]) return true; return false; };
/* is any of a stretch bare on a side of it */
const bare = (c, l, p, q) => { for (let i = 0; i < 5; i++) if (!there(c, l, p + (q - p) * (i + 0.5) / 5)) return true; return false; };

function* wall(M) {
  M.at(X0, 0, 0, 0); let k = 0, n = 0;
  for (const row of cells()) {
    if (!(++n % 24)) yield; const { c, l } = row, x0 = LX[l], x1 = LX[l + 1];
    row.forEach(([p, q, y0, y1], i) => {
      M.tone(k = (k * 7 + 3 + i) % 991); const a = row[i - 1], b = row[i + 1], d = 0.05 + 0.1 * N(l + i, c * 1.3, 3), deep = 0.09, top = y1 >= D - 0.01 && Math.abs(y1 - D) < 0.01 ? 0.05 : 0.09;
      if (y1 < FOOT + 1.6) return;                           // under the river's bed
      if (!a || p - a[1] > 0.05) M.plate([x0, y0, p], [x1, y0, p], [x1, y1, p], [x0, y1, p], [0, 0, -1], deep, d);
      if (!b || b[0] - q > 0.05) M.plate([x0, y0, q], [x1, y0, q], [x1, y1, q], [x0, y1, q], [0, 0, 1], deep, d);
      if (bare(c, l - 1, p, q)) M.plate([x0, y0, p], [x0, y0, q], [x0, y1, q], [x0, y1, p], [-1, 0, 0], deep, d);
      if (bare(c, l + 1, p, q)) M.plate([x1, y0, p], [x1, y0, q], [x1, y1, q], [x1, y1, p], [1, 0, 0], deep, d);
      if (bare(c + 1, l, p, q)) M.plate([x0, y1, p], [x1, y1, p], [x1, y1, q], [x0, y1, q], [0, 1, 0], deep, top);
      if (c > 0 && bare(c - 1, l, p, q) && y0 > 0) M.plate([x0, y0, p], [x1, y0, p], [x1, y0, q], [x0, y0, q], [0, -1, 0], deep, 0.03, 0, 0.6);
    });
  }
}
function wallSolid(zone) {
  /* what a mass is whole to, one box each; the rest a run at a time */
  const whole = MASS.map(([za, zb], m) => { let low = 99; for (let l = 0; l < LANES; l++) for (let z = za + 0.2; z < zb; z += 0.4) low = Math.min(low, topOf(m, l, z)); return low; });
  MASS.forEach(([za, zb], m) => zone.box(X0, (za + zb) / 2, W, (zb - za) / 2, 0, FOOT, Y[whole[m]] - 0.02));
  const inMass = (z) => MASS.findIndex(([a, b]) => z > a && z < b), runs = (list) => { const out = []; for (const [p, q] of list) { const e = out[out.length - 1]; if (e && p - e[1] < 0.02 && inMass((p + q) / 2) === e[2]) e[1] = q; else out.push([p, q, inMass((p + q) / 2)]); } return out; };
  for (const row of cells()) {
    const { c, l } = row, x = X0 + (LX[l] + LX[l + 1]) / 2, hx = (LX[l + 1] - LX[l]) / 2;
    for (const [p, q, m] of runs(row)) if (m < 0 || c >= whole[m]) zone.box(x, (p + q) / 2, hx, (q - p) / 2, 0, Y[c], Y[c + 1] - 0.02);
    const tops = row.filter(([p, q]) => bare(c + 1, l, p, q)); for (const [p, q] of runs(tops)) zone.floor(x, (p + q) / 2, hx + 0.04, (q - p) / 2 + 0.04, 0, Y[c + 1] + 0.05);
  }
}

/* ---- the arches' own stones: wedges round the opening, three across the width, their faces standing out of the wall ---- */
const VL = [-6.16, -2, 2, 6.16];
function voussoirs(fn) {
  ARCH.forEach((A, i) => {
    const n = 13, L = [0, 1, 2].map((l) => Array.from({ length: n }, (_, j) => { const t = Math.PI * (j + 0.5) / n, sa = A.r - Math.cos(t) * A.r, side = sa < A.r, reach = side ? A.a : A.b; return A.whole || (side ? sa : 2 * A.r - sa) < reach - (l === 1 ? 0 : N(l, i * 9 + j, 4) * 0.8); }));
    L.forEach((on, l) => on.forEach((is, j) => { if (is) fn(A, i, l, Math.PI * j / n, Math.PI * (j + 1) / n, !on[j - 1] && j > 0, !on[j + 1] && j < n - 1, [l === 0 || !L[l - 1][j], l === 2 || !L[l + 1][j]], j); }));
  });
}
const arc = (A, t, r, x) => [x, A.y + Math.sin(t) * r, A.z - Math.cos(t) * r];
function arches(M) {
  M.at(X0, 0, 0, 0);
  voussoirs((A, i, l, t0, t1, e0, e1, side, j) => {
    const x0 = VL[l], x1 = VL[l + 1], r0 = A.r, r1 = A.r + RING + (j % 2) * 0.18, tm = (t0 + t1) / 2, up = [0, Math.sin(tm), -Math.cos(tm)]; M.tone(i * 5 + j * 3 + l);
    M.plate(arc(A, t0, r0, x0), arc(A, t1, r0, x0), arc(A, t1, r0, x1), arc(A, t0, r0, x1), [0, -up[1], -up[2]], 0.1, 0.06, 0, 0.72);
    if (side[0]) M.plate(arc(A, t0, r0, x0), arc(A, t1, r0, x0), arc(A, t1, r1, x0), arc(A, t0, r1, x0), [-1, 0, 0], 0.11, 0.12);
    if (side[1]) M.plate(arc(A, t0, r0, x1), arc(A, t1, r0, x1), arc(A, t1, r1, x1), arc(A, t0, r1, x1), [1, 0, 0], 0.11, 0.12);
    for (const [e, t, s] of [[e0, t0, -1], [e1, t1, 1]]) if (e) M.plate(arc(A, t, r0, x0), arc(A, t, r0, x1), arc(A, t, r1, x1), arc(A, t, r1, x0), [0, s * Math.cos(tm), s * Math.sin(tm)], 0.1, 0.08);
    M.plate(arc(A, t0, r1, x0), arc(A, t1, r1, x0), arc(A, t1, r1, x1), arc(A, t0, r1, x1), up, 0.1, 0.05);
  });
  /* what fills the wall between the ring and the lowest whole blocks over it: rubble, a hand back from the face */
  M.ink(0x7d7868, SURF.block, 0.05);
  ARCH.forEach((A) => { const n = Math.round(A.r * 3); for (let k = 0; k < n; k++) { const p = A.za + 2 * A.r * k / n, q = A.za + 2 * A.r * (k + 1) / n, o = (v) => A.y + Math.sqrt(Math.max(0, (A.r + 0.5) ** 2 - (v - A.z) ** 2)), T = fillTop(A, (p + q) / 2); if (T < 0) continue;
    for (const s of [-1, 1]) { const x = s * (W - 0.14), a = [x, o(p), p], b = [x, o(q), q], c = [x, Math.max(T, o(q)), q], d = [x, Math.max(T, o(p)), p]; if (s > 0) M.quad(b, a, d, c); else M.quad(a, b, c, d); } } });
}
/* how high the rubble goes at a place over an arch, or under 0 where nothing is left there */
function fillTop(A, z) { if (A.whole) return D - 0.1; const sa = z - A.za, sb = A.zb - z, side = sa < sb, reach = (side ? A.a : A.b) - 1.6; return Math.min(sa, sb) < reach ? Y[Math.min(cD, (side ? A.topA : A.topB) || cD)] - 0.1 : -1; }
function archSolid(zone) {
  ARCH.forEach((A) => { const n = Math.ceil(A.r * 2 / 0.7), dz = A.r * 2 / n; for (let k = 0; k < n; k++) { const z = A.za + (k + 0.5) * dz, T = fillTop(A, z); if (T < 0) continue; const y0 = A.y + Math.sqrt(Math.max(0, A.r * A.r - (Math.abs(z - A.z) + dz * 0.3) ** 2)); if (T > y0 + 0.2) zone.box(X0, z, W, dz / 2, 0, y0, T); } });
  voussoirs((A, i, l, t0, t1) => { const x = X0 + (VL[l] + VL[l + 1]) / 2, hx = (VL[l + 1] - VL[l]) / 2, n = 4;
    for (let k = 0; k < n; k++) { const t = lerp(t0, t1, (k + 0.5) / n), z = A.z - Math.cos(t) * (A.r + RING / 2), y = A.y + Math.sin(t) * A.r, hz = Math.max(0.2, Math.abs(Math.sin(t)) * (t1 - t0) * (A.r + 0.6) / n / 2 + Math.abs(Math.cos(t)) * RING / 2), y1 = A.y + Math.sin(t) * (A.r + RING) ;
      zone.box(x, z, hx, hz, 0, y, y1 - 0.1); if (A.whole) continue;
      const O = A.r + RING + 0.06, za = A.z - Math.cos(lerp(t0, t1, k / n)) * O, zb = A.z - Math.cos(lerp(t0, t1, (k + 1) / n)) * O, ya = A.y + Math.sin(lerp(t0, t1, k / n)) * O, yb = A.y + Math.sin(lerp(t0, t1, (k + 1) / n)) * O; zone.floor(x, (za + zb) / 2, hx, (zb - za) / 2 + 0.02, 0, (lx, lz) => (ya + yb) / 2 + lz * (yb - ya) / (zb - za)); } });
}

/* ---- the piers' feet: a wedge against the stream and one down it, flat on top, each broken off where it is ---- */
const NOSE = 5, BEAK = PIERS.flatMap((i) => [-1, 1].map((s) => ({ i, s, z: mid(i), hz: Math.min(4.5, (MASS[i][1] - MASS[i][0]) / 2 - (i === 3 ? 3 : 0)) + (i === 3 ? 0.5 : 0), len: i === 3 ? 6.5 : NOSE, c: { 1: [9, 8], 2: [8, 9], 3: [10, 10], 4: [8, 6] }[i][s > 0 ? 1 : 0] })));
const beakPts = (B, g = 0) => { const a = B.hz + g, t = B.len + g * 1.4; return [[X0 + B.s * W, B.z - a], [X0 + B.s * (W + t * 0.86), B.z - a * 0.16], [X0 + B.s * (W + t * 0.86), B.z + a * 0.16], [X0 + B.s * W, B.z + a]]; };
export const CAP = Y[BEAK[3].c];                             // the top of the second pier's, on the isle's side: the climb's
function beaks(M) {
  M.at(0, 0, 0, 0);
  for (const B of BEAK) {
    for (let c = 1; c < B.c; c++) { const P = beakPts(B, c === B.c - 1 ? 0.12 : (c % 3) * 0.03), y0 = Y[c], y1 = Y[c + 1];
      for (let i = 0; i < 3; i++) { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 2.6 + (c % 2 ? 0.4 : -0.2))), out = [(p[0] + q[0]) / 2 - X0 - B.s * W, 0, (p[1] + q[1]) / 2 - B.z];
        for (let j = 0; j < n; j++) { const u = j / n, v = (j + 1) / n, a = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], b = [lerp(p[0], q[0], v), lerp(p[1], q[1], v)]; M.tone(c * 5 + i * 3 + j + B.i); M.plate([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], out, 0.09, 0.07 + 0.06 * N(i, c + j, 5)); } } }
    const P = beakPts(B, 0.12), y = Y[B.c], n = 3; for (let j = 0; j < n; j++) { const e = (u, k) => { const p = k ? P[2] : P[1], q = k ? P[3] : P[0]; return [lerp(q[0], p[0], u), y, lerp(q[1], p[1], u)]; }; M.tone(B.i * 3 + j).plate(e(j / n, 0), e((j + 1) / n, 0), e((j + 1) / n, 1), e(j / n, 1), [0, 1, 0], 0.09, 0.05); }
  }
}
function beakSolid(zone) { for (const B of BEAK) { zone.prism(beakPts(B, 0.05), FOOT, Y[B.c] - 0.02); zone.prism(beakPts(B, 0.12), undefined, undefined, Y[B.c] + 0.05); } }

/* ---- blocks of their own: [x off the middle line, y, z, hx, hy, hz, turn, tip, tip] ---- */
const LOOSE = (() => {
  const B = [], top = (x, t, z, hx, hy, hz, yaw = 0, tx = 0, tz = 0) => B.push([x, t - hy, z, hx, hy, hz, yaw, tx, tz]);
  /* the way up the second pier out of the water. A deck slab that came down whole and lies on the bed with its head out; two
     blocks; the pier's foot, with a block on it; and four long stones that run through the wall and stick out of it, each two metres
     up from the last and never one over another, so that there is always room to jump */
  B.push([13.4, -0.62, -86.4, 1.7, 0.55, 3.8, 0.2, 0.34, 0]);
  top(11.2, 2.35, -89.6, 1.5, 3.4, 1.35, 0.35); top(8.6, 4.35, -88.6, 1.45, 5, 1.3, -0.12);
  top(7.1, CAP + 1.3, -93.2, 1.05, 0.7, 0.8, 0.06); const step = (D - CAP - 1.3) / 5; for (let i = 0; i < 4; i++) top(6.6, CAP + 1.3 + step * (i + 1), -95.15 - i * 1.95, 1.7, 0.42, 0.86);
  /* the lintels over the road's way under the tower, and a sill to the window */
  for (const z of [-64.1, -53.9]) top(0, Y[cD + 5] + 0.05, z, 3.3, (Y[cD + 5] - Y[cD + 4]) / 2 + 0.05, 0.42);
  /* what is left of the parapet */
  for (const [x, z, hz, h] of [[-5.45, -156, 2.1, 1.1], [-5.45, -150.6, 1.7, 1.05], [5.45, -154.4, 2.4, 1.1], [5.45, -149.4, 1.1, 0.6], [-5.45, -121.6, 1.9, 1.05], [5.45, -123.2, 1.5, 1.1], [5.45, -115.8, 2.3, 1.1], [-5.45, -111.4, 2.6, 1.1], [5.45, -104.6, 1.4, 0.65], [-5.45, -101.2, 1.6, 1.1], [5.45, -98.9, 2.1, 1.1], [-5.45, -94.8, 1.7, 1.1], [-5.45, -50.2, 1.5, 1.05], [5.45, -48.4, 1.9, 1.1], [3.4, -4.2, 1.6, 0.9]]) top(x, D + h, z, 0.5, h / 2 + 0.05, hz);
  /* what lies in the river, thickest under the gaps, and on the south bank. By place, so that it is always the same */
  const R = rng('coast:isle:fallen'), put = (x, z, t, s, tip = 0.16) => top(x, t, z, s * R.range(0.85, 1.25), s * R.range(0.75, 1.1), s * R.range(0.9, 1.4), R.range(0, 3), R.range(-tip, tip), R.range(-tip, tip));
  for (const [x, z, t, s] of [[-3.5, -140.6, 0.9, 1.5], [2.6, -138.2, 1.6, 1.7], [7.6, -139.4, 0.5, 1.3], [-8.4, -137, 0.7, 1.6], [0.4, -134.2, 0.4, 1.4], [10.8, -134.6, 0.8, 1.2], [-4.8, -131.6, 0.5, 1.5], [5.4, -131, 1.2, 1.3], [-13.4, -140.4, 0.7, 1.1],
    [-3, -84.6, 0.4, 1.7], [-8.8, -80, 0.9, 1.8], [4.4, -78.6, 0.3, 1.6], [-1.4, -75, 0.8, 1.5], [-14, -84, 0.3, 1.3],
    [1.8, -41, 0.7, 1.8], [-5.2, -38.2, 1.1, 1.6], [7.4, -37.2, 0.5, 1.5], [12, -31, 0.8, 1.4], [-11.6, -35.4, 0.4, 1.3],
    [-2.6, -20.4, 1.2, 1.6], [3.6, -18.6, 1.9, 1.7], [-7.4, -17.6, 1.4, 1.5], [8.8, -20.8, 0.8, 1.5], [11, -14.4, 1.7, 1.4], [-10.8, -13, 1.6, 1.3], [8.2, -9, 2.7, 1.5], [-8.6, -6, 2.9, 1.5], [14.6, -8.8, 1.8, 1], [-13.2, -2.4, 2.4, 1.0], [9, 4.6, 3.3, 1.2], [-9.2, 9, 3.8, 1.1], [8, 12, 4, 0.9]]) put(x, z, t, s, 0.2);
  return B.map((b) => [b[0] + X0, ...b.slice(1)]);
})();

/* ---- what has grown on it: long grass in the joints, and ivy down the faces ---- */
function growth(M, zone) {
  const R = rng('coast:isle:green'), S = SURF.cloth;
  const tuft = (x, y, z, s) => { M.ink([0x5d7434, 0x6e8240, 0x4c652c][Math.floor(R() * 3)], S, 0.25); for (let i = 0; i < 7; i++) { const a = R() * 6.283, l = s * R.range(0.6, 1.2), dx = Math.cos(a), dz = Math.sin(a), w = 0.045, p = [x + dx * 0.12, y, z + dz * 0.12], t = [x + dx * l * 0.55, y + l, z + dz * l * 0.55]; M.tri([p[0] - dz * w, y, p[2] + dx * w], [p[0] + dz * w, y, p[2] - dx * w], t, 0.6, 0.6, 1.1); M.tri([p[0] + dz * w, y, p[2] - dx * w], [p[0] - dz * w, y, p[2] + dx * w], t, 0.6, 0.6, 1.1); } };
  M.at(0, 0, 0, 0);
  for (const row of cells()) { const { c, l } = row; if (Y[c + 1] < 2.5) continue; for (const [p, q] of row) if (bare(c + 1, l, p, q) && R() < 0.34) { const n = R.int(1, 3); for (let i = 0; i < n; i++) { const e = R() < 0.6; tuft(X0 + (e ? LX[l] + 0.1 : lerp(LX[l], LX[l + 1], R())), Y[c + 1] + 0.02, lerp(p, q, R()), R.range(0.35, 0.8)); } } }
  for (const B of BEAK) for (let i = 0; i < 9; i++) tuft(X0 + B.s * (W + R.range(0.1, 2.6)), Y[B.c] + 0.03, B.z + R.range(-1.6, 1.6), R.range(0.4, 0.9));
  /* a hanging of ivy: leaves in a widening fall, close to the stone */
  const ivy = (x, y, z, s, along, wide, long) => { const n = Math.round(wide * long * 9); for (let i = 0; i < n; i++) { const v = R() ** 1.3, u = (R() - 0.5) * wide * (1 - v * 0.6) + Math.sin(v * 7 + z) * 0.35, w = R.range(0.13, 0.26), o = 0.2 + R() * 0.12, yy = y - v * long; M.ink([0x32481f, 0x3f5826, 0x2a3e1b, 0x4b6330][i % 4], S, 0.2);
    const P = along ? (a, b, k = 0) => [x + s * (o + k), yy + b, z + u + a] : (a, b, k = 0) => [x + u + a, yy + b, z + s * (o + k)], A = P(-w, 0.04), B = P(0, -w * 1.2, 0.07), C = P(w, 0.05), T = P(0, w, 0.02); if (along ? s < 0 : s > 0) M.quad(A, B, C, T); else M.quad(C, B, A, T); } };
  for (const [x, y, z, s, w, l] of [[W, D, -108, 1, 5, 4], [W, D, -120.4, 1, 3.4, 7], [-W, D, -92.6, -1, 4, 8], [-W, D, -113, -1, 5, 3], [W, D, -68, 1, 2.4, 6], [W, Y[cT + 3], -57, 1, 4, 9], [-W, Y[cT + 6], -57.6, -1, 5, 10], [-W, Y[cT + 3], -62, -1, 2.4, 7], [W, Y[cD - 4], -26, 1, 4, 5], [-W, Y[cD - 5], -28, -1, 5, 5], [W, 14.6, -7.6, 1, 3.4, 7], [-W, D, -151, -1, 5, 3]]) ivy(X0 + x, y, z, s, true, w, l);
  for (const [x, y, z, s, w, l] of [[-3, D, -146, 1, 4, 5], [3.4, Y[cT + 1], -64, -1, 3, 4], [2, Y[cD - 4], -32.5, -1, 5, 6], [-4, Y[cT + 6], -54, 1, 4, 8]]) ivy(X0 + x, y, z, s, false, w, l);
}

const paint = function* (M) { yield* wall(M); yield; arches(M); yield; beaks(M); yield; LOOSE.forEach((b, i) => { M.tone(i * 7 + 2); M.block(...b); }); return M; };
export function* buildBridge(g, zone) {
  const near = yield* paint(new Old(3706, true)), far = yield* paint(new Old(3706, false)); yield; growth(near, zone); yield;
  nearFar(g, 'coast:isle:bridge', [X0, D / 2, -70], near.mesh('coast:isle:bridge:near'), far.mesh('coast:isle:bridge:far'), SPAN.far);
  yield; wallSolid(zone); yield; archSolid(zone); yield; beakSolid(zone); for (const b of LOOSE) solidBlock(zone, ...b);
}

/* ---- the ground at its north end: a green ramp up to the deck, as wide as the road and a little, its sides to be walked;
   round under the first stones it falls away ---- */
/* it is kept green, steep as it is */
export const GREEN = [[-166, -199], [-114, -199], [-113, -168], [-116, -146], [-128, -139], [-152, -139], [-164, -146], [-167, -168]];
export const RAMP = [-168, -112, -199, -140];
export function ramp(x, z, h) {
  const top = lerp(h, D - 0.12, smooth(-199, -163, z) * 0.35 + 0.65 * sat((z + 199) / 37)), u = Math.max(0, Math.abs(x - X0) - 7), v = Math.max(0, z + 157), y = top - Math.hypot(u * 0.66, v * 1.25) - (u + v > 0 ? 0.1 : 0);
  return y > h ? y : h;
}
/* who holds it: one before the tower, one up in its broken corner, both with a bow and both looking north */
export const HOLD = [{ id: 'coast:isle:archer:0', kind: 'archer', x: X0 - 0.9, z: -65.2, y: D, yaw: 0, sight: 33, stay: true, post: true, band: 'coast-bridge' }, { id: 'coast:isle:archer:1', kind: 'archer', x: X0 + 3.6, z: -62.9, y: Y[cT], yaw: 0, sight: 33, stay: true, post: true, band: 'coast-bridge' }];
void G; void heightAt;
