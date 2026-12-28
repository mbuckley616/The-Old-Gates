/* global THREE */
// Inside the Deepwood's wolf den (Session 3522). The den of Session 3402 was a bank of rock with a black stone's breadth
// for a mouth, "which is not gone into". This is what lies behind it: the bank's two great stones stand either side of a
// low way in, under their capstone and a fringe of roots; behind them the ground heaps into a mound of earth and rock
// with a dead stump on it. The way in is a squeeze a body's width wide that runs north and opens into the chamber where
// the pack lies up by day; from the back of that a second squeeze turns hard to the west into a lower chamber, further
// from the day, where the wolves have dragged what they took: bones, a traveller's pack, a boot. A chest stands behind
// it all.
//
// It is not the vale's den (a straight passage into one round chamber under pale limestone) nor the boars' hollow (a
// wide mouth under a brow, one bend, one hall): two small rooms on a dog-leg, each reached through a squeeze, under a
// mound of the wood's own earth.
//
// Who is home is read off the hour (`denAt`), as a pack's round is: the pack is the three wolves the den always had
// (world/woodcamps.js, `PACKS`, the row `den`; nobody is made twice). By day the big one and one other sleep in the first
// chamber and the third is out; at dusk they change over, and through the night one sleeps at home while two hunt. One
// asleep knows of nobody beyond a few strides unless they run: a crouched thief can pass along the far wall.
//
// How it is made: as the boars' hollow is (world/hollow.js). The inside is a skin swept along the middle line; the mound
// is a sheet over the cave's plan, cut square at the mouth's plane; the floor is the land's own; and what stops a body
// is laid from the same plan. Every number is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { rng, fbm } from '../core/util.js';
import { under } from './under.js';

/* Where it is (the den's own middle, world/woodcamps.js, `CAMPS.den`: the trodden earth before the bank), and the middle
   line from the mouth inward: [east, south, half width at the floor, height over the floor]. `thick` is the mound outside
   the walls, `rock` the mound over the roof */
export const WOODDEN = {
  x: -703, z: -735, thick: 1.9, rock: 1.25,
  rings: [[0, -6.6, 0.95, 1.95], [0, -8.0, 0.9, 1.95], [0.15, -9.6, 0.95, 2.0], [0.5, -11.0, 1.6, 2.3], [1.0, -12.8, 3.0, 2.7], [1.3, -14.8, 3.5, 2.9],
    [0.8, -16.8, 3.1, 2.7], [-0.8, -18.2, 2.0, 2.3], [-2.8, -18.9, 1.05, 2.0], [-4.6, -19.2, 0.95, 1.95], [-6.2, -19.5, 1.5, 2.0], [-8.0, -19.8, 2.4, 2.15],
    [-9.8, -19.9, 2.3, 2.1], [-11.2, -19.8, 1.3, 1.9]],
  /* where each of the three lies when it is home, off the den's middle, and which way its nose points: along the east
     wall of the first chamber, backs to the way through, so the west wall is the thief's */
  lie: [[2.7, -15.7, -1.9], [2.4, -13.3, -1.2], [2.8, -14.6, -1.6]],
  /* where each is when it is out: the big one and the second hunt to the north-east by night, the third ranges to the
     south-east by day. In the world. `PACKS` lists them as the pack's round, so the great trees keep off the ways there */
  out: [[-628, -771], [-625, -767], [-705, -634]],
  /* the hours: [leaves, is out by, starts back, is home by]. The third's day is the others' night */
  hours: [[18.6, 19.4, 5.6, 6.4], [18.6, 19.4, 5.6, 6.4], [6.6, 7.4, 17.8, 18.6]],
  /* how near one who walks comes before a sleeper has them, and one who runs or rolls; and how much further than a waking
     wolf a sleeper hears one who is crouched (about two and a half metres moving, two standing still) */
  near: 6.5, loud: 15, ear: 2.4,
  chest: { id: 'dw-den', reach: 2 },   /* behind what they dragged in: filled by the rule (game/loot.js) */
};
const C = WOODDEN;

/* the middle line in the world, every half metre: x, z, the way in (tx, tz), half width, height, distance from the mouth */
let LINE = null;
export function woodLine() {
  if (LINE) return LINE;
  const R = C.rings, P = (i) => R[Math.max(0, Math.min(R.length - 1, i))], o = [];
  for (let i = 0; i < R.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5));
    for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
      o.push({ x: C.x + f(0), z: C.z + f(1), w: b[2] + (c[2] - b[2]) * t, h: b[3] + (c[3] - b[3]) * t }); }
  }
  const L = R[R.length - 1]; o.push({ x: C.x + L[0], z: C.z + L[1], w: L[2], h: L[3] });
  let s = 0; o.forEach((q, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; if (i) s += Math.hypot(q.x - o[i - 1].x, q.z - o[i - 1].z); q.s = s; });
  o[0].tx = 0; o[0].tz = -1;   /* the mouth's ring lies in the mouth's plane */
  return (LINE = o);
}
function near(L, x, z) { let b = null, bd = 1e9; for (const q of L) { const d = Math.hypot(x - q.x, z - q.z); if (d < bd) { bd = d; b = q; } } return { q: b, d: bd }; }
/* is a place on the cave's floor: within `k` of a ring's half width of the line, not before the mouth's plane, and not
   more than a metre beyond the last ring */
function inCave(L, x, z, k = 0.84) {
  if (z > L[0].z) return false;
  const E = L[L.length - 1]; if ((x - E.x) * E.tx + (z - E.z) * E.tz > 1.0) return false;
  for (const q of L) if (Math.hypot(x - q.x, z - q.z) < q.w * k) return true;
  return false;
}
/* the ground kept bare and clear of the wood: the cave's floor and the mound over it, [east, south, radius] off a
   place given (world/woodcamps.js gives them to the masks as `CAMPS.denback.bare`, off that row's own middle) */
export function woodBare(x, z) { const L = woodLine(), o = []; for (let i = 4; i < L.length; i += 4) o.push([+(L[i].x - x).toFixed(2), +(L[i].z - z).toFixed(2), +(L[i].w + 2.2).toFixed(2)]); return o; }

/* ---- who is home. The way each walks between its bed and where it hunts: from the bed to the chamber's door, down the
   way in to the mouth, out over the trodden earth and off through the wood */
let WAYS = null;
function ways() {
  if (WAYS) return WAYS;
  const L = woodLine(), door = L.findIndex((q) => q.s >= 6.5);
  WAYS = C.lie.map((b, i) => {
    const P = [[C.x + b[0], C.z + b[1]]];
    for (let k = door; k >= 0; k -= 3) P.push([L[k].x, L[k].z]);
    P.push([L[0].x, L[0].z], [C.x, C.z - 4.4], [C.x + (i - 1) * 1.6, C.z - 0.5], C.out[i]);
    const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    return { P, S, len: S[S.length - 1] };
  });
  return WAYS;
}
const within = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b), span = (a, b) => (((b - a) % 24) + 24) % 24;
/* how far along its way one of the three is at an hour, 0 at home in its bed to 1 where it hunts, and which way it is going */
function along(i, hour) {
  const [a, b, c, d] = C.hours[i], h = ((hour % 24) + 24) % 24;
  if (within(h, a, b)) return [span(a, h) / span(a, b), 1, span(a, b)];
  if (within(h, b, c)) return [1, 0, 0];
  if (within(h, c, d)) return [1 - span(c, h) / span(c, d), -1, span(c, d)];
  return [0, 0, 0];
}
const sat = (v) => Math.min(1, Math.max(0, v));
/* A den wolf's place at an hour (actors/foes.js, `roam`: a row with an `at` asks it in place of its round). `f` is the
   wolf, or its number among the three; `out` is filled as `roamAt` fills it, and `home` says it is in its bed. Given the
   wolf itself, it is also told whether it sleeps: one in its bed, at ease, knows of nobody past `near` (or `loud`, of one
   who runs), which is all its sleep is (`sight`); and how far it has stirred, for its head and its eyes. Nothing is saved */
export function denAt(f, hour, out = {}, dayLength = 2400, tg = null) {
  const i = typeof f === 'number' ? f : (f.denN ?? (f.denN = +String(f.id).split(':').pop() || 0)), W = ways()[i], [u, dir, hrs] = along(i, hour);
  const s = u * W.len; let k = 1; while (k < W.S.length - 1 && W.S[k] < s) k++;
  const a = W.P[k - 1], b = W.P[k], t = sat((s - W.S[k - 1]) / ((W.S[k] - W.S[k - 1]) || 1));
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.home = u === 0;
  out.yaw = out.home ? C.lie[i][2] : dir < 0 ? Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])) : Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
  out.pace = dir ? W.len / (hrs * dayLength / 24) : 0;
  if (typeof f !== 'number') {
    const abed = out.home && f.ai === 'idle' && !f.dead && Math.hypot(f.pos.x - out.x, f.pos.z - out.z) < 2.2;
    f.asleep = abed && f.notice < 0.25;
    if (abed) {
      const loud = tg && (tg.sprinting || tg.mode === 'roll'), d = tg ? Math.hypot(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z) : 1e9;
      f.sight = loud ? C.loud : C.near; f.ear = C.ear;
      const want = f.asleep ? Math.max(sat(f.notice * 4), tg && tg.sneak ? sat((4.5 - d) / 2) : sat((C.near + 7 - d) / 4)) : 1;
      f.stir = d > 40 ? want : (f.stir || 0) + (want - (f.stir || 0)) * (want > (f.stir || 0) ? 0.1 : 0.03);
    } else { f.sight = f.k.sight; f.ear = 1; f.stir = 1; }
  }
  return out;
}

export function* buildWoodDen(scene, zone) {
  const Zn = zone, H = (x, z) => Land.heightAt(x, z);
  const M = new Mesher(3522), R = rng('dw-den'), L = woodLine(), n = L.length, END = L[n - 1].s, A = 14, Z0 = L[0].z, MX = L[0].x;
  /* what is heard in it (world/under.js): a cave, from the mouth's plane in, on its own floor and under its own roof */
  { const xs = L.map((q) => q.x), zs = L.map((q) => q.z), m = 5;
    under({ id: 'woodden', zone: zone.name, kind: 'cave', size: END, box: [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Z0],
      at(x, y, z) {
        if (!inCave(L, x, z, 1.05)) return null;
        const { q } = near(L, x, z); if (y > Land.heightAt(q.x, q.z) + q.h + 0.3) return null;
        const t = Math.max(0, Math.min(1, q.s / 3)); return { k: t * t * (3 - 2 * t) };
      } }); }
  const nz = (x, y, z, f, sd) => fbm(x * f + y * 0.37 * f, z * f - y * 0.41 * f, 3, sd);
  /* how much of the day is painted on a point so far in: the dark itself is the place's (world/cavedark.js) */
  const day = (s) => 0.55 + 0.45 * Math.exp(-s / 6);
  const tone = (p) => 0.86 + 0.2 * nz(p[0], p[1], p[2], 0.25, 31) + 0.08 * nz(p[0], p[1], p[2], 1.3, 37);
  const face = (a, b, c, d, ref, toward, k = [1, 1, 1, 1]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    const dot = nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz);
    if ((dot > 0) === toward) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const EARTH = [0x5a4a38, 0x524433, 0x62513c, 0x4b3e2f], STONE = [0x6c665e, 0x77716a, 0x625e57];

  // ---- the inside, facing in: earth and stone packed between roots, a low arch on leaning walls
  const ARCH = 0.5;
  const at = (q, j) => {
    const th = (j / A) * Math.PI, c = Math.cos(th), sn = Math.sin(th), fy = H(q.x, q.z);
    let X = q.w * Math.sign(c) * Math.pow(Math.abs(c), ARCH), Y = q.h * sn;
    const r = Math.max(1.2, Math.hypot(X, Y)), off = 0.2 * nz(q.x + X * 0.2, Y, q.z, 0.8, 17) * Math.min(1, q.s / 1.5 + 0.3) * Math.min(1, q.w / 1.6);
    X *= 1 + off / r; Y *= 1 + off / r;
    const x = q.x - q.tz * X, z = q.z + q.tx * X;
    return [x, (j === 0 || j === A) ? H(x, z) - 0.4 : fy + Y, z];
  };
  const IN = L.map((q) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(q, j)); return o; });
  const mid = (q, f = 0.45) => [q.x, H(q.x, q.z) + q.h * f, q.z];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) {
    const a = IN[i][j], b = IN[i + 1][j], c = IN[i + 1][j + 1], d = IN[i][j + 1], ki = day(L[i].s), kj = day(L[i + 1].s), low = (jj) => (jj === 0 || jj === A ? 0.7 : 1);
    M.ink(nz(a[0], a[1], a[2], 0.6, 71) > 0.12 ? STONE[2] : EARTH[(i + j) % 4], SURF.plaster, 0.05); face(a, b, c, d, mid(L[i]), true, [ki * low(j) * tone(a), kj * low(j) * tone(b), kj * low(j + 1) * tone(c), ki * low(j + 1) * tone(d)]);
  }
  { const q = L[n - 1], k = day(q.s), back = [q.x + q.tx * 1.2, H(q.x, q.z) + q.h * 0.42, q.z + q.tz * 1.2];
    for (let j = 0; j < A; j++) { M.ink(EARTH[1], SURF.plaster, 0.05); const a = IN[n - 1][j], b = IN[n - 1][j + 1]; face(a, b, back, back, mid(q), true, [k * tone(a), k * tone(b), k * 0.8, k * 0.8]); }
    face(IN[n - 1][A], IN[n - 1][0], back, back, mid(q), true, [k * 0.7, k * 0.7, k * 0.8, k * 0.8]); }

  yield; // ---- the mound: how high it stands over a place of the plan (null where there is none)
  const topAt = (x, z) => {
    let best = null;
    const wob = 1.1 * nz(x, 0, z, 0.16, 7) + 0.4 * nz(x, 0, z, 0.5, 8);   /* the mound's foot wanders */
    for (let i = 0; i < n; i += 2) { const q = L[i], t = Math.hypot(x - q.x, z - q.z) / (q.w + C.thick + 0.9 + wob);
      if (t >= 1) continue; const c = Math.pow(1 - Math.pow(t, 3.2), 0.55), y = H(q.x, q.z) + (q.h + C.rock + 0.5 * Math.max(0, nz(q.x, 3, q.z, 0.1, 9))) * c; if (best === null || y > best) best = y; }
    if (best === null) return null;
    return best + 0.3 * nz(x, 0, z, 0.3, 11) * Math.min(1, (best - H(x, z)) / 1.2) + 0.1 * nz(x, 0, z, 1.1, 13);
  };
  /* the sheet's columns: the mouth's own arch, corner for corner, and a step of 0.7 m either side of it */
  const m0 = IN[0], XS = [], X0 = C.x - 17.5, X1 = C.x + 8.6;
  { const xa = Math.min(m0[0][0], m0[A][0]), xb = Math.max(m0[0][0], m0[A][0]);
    for (let x = X0; x < xa - 0.3; x += 0.7) XS.push({ x });
    const arch = m0.map((p, j) => ({ x: p[0], j })).sort((a, b) => a.x - b.x); for (const c of arch) if (!XS.length || c.x > XS[XS.length - 1].x + 0.02) XS.push(c);
    for (let x = xb + 0.45; x <= X1; x += 0.7) XS.push({ x }); }
  const NX = XS.length, STEP = 0.7, NZ = 29;
  const yOf = (x, z) => { const t = topAt(x, z), g = H(x, z); return t === null || t < g + 0.12 ? null : t; };
  const G0 = [];
  for (let k = 0; k <= NZ; k++) { const row = []; for (let i = 0; i < NX; i++) { const x = XS[i].x, z = Z0 - k * STEP; row.push({ x, z, y: yOf(x, z), g: H(x, z) }); } G0.push(row); }
  const P3 = (v) => [v.x, v.y === null ? v.g - 0.5 : v.y, v.z];
  /* the sheet's height as it is drawn over (x, z), between its four corners: what is stood on and what is solid follow this */
  const sheetAt = (x, z) => {
    const kf = (Z0 - z) / STEP; if (kf < 0 || kf > NZ) return null;
    let lo = 0, hi = NX - 1; if (x < XS[0].x || x > XS[hi].x) return null;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (XS[m].x <= x) lo = m; else hi = m; }
    const k = Math.min(NZ - 1, Math.floor(kf)), u = (x - XS[lo].x) / ((XS[hi].x - XS[lo].x) || 1), w = kf - k;
    const [a, b, c, d] = [G0[k][lo], G0[k][hi], G0[k + 1][hi], G0[k + 1][lo]].map((v) => P3(v)[1]);
    return (a * (1 - u) + b * u) * (1 - w) + (d * (1 - u) + c * u) * w;
  };
  const flat = (k, i) => { const a = P3(G0[k][Math.max(0, i - 1)]), b = P3(G0[k][Math.min(NX - 1, i + 1)]), c = P3(G0[Math.max(0, k - 1)][i]), d = P3(G0[Math.min(NZ, k + 1)][i]);
    const gx = (b[1] - a[1]) / (Math.abs(b[0] - a[0]) || 1), gz = (d[1] - c[1]) / (Math.abs(d[2] - c[2]) || 1); return 1 / Math.sqrt(1 + gx * gx + gz * gz); };
  const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, SOIL = RGB(0x4a3d2c), ROCK = RGB(STONE[2]), MOSS = RGB(0x4f5d2e), TURF = RGB(0x3f5524), LEAF = RGB(0x5d4a2a);
  /* what the mound wears: turf and leaf litter where it lies flat, moss on the slopes, bare earth and stone where it is steep */
  const skin = (p, fl) => {
    const t = sat((fl - 0.74 + 0.12 * nz(p[0], p[1], p[2], 0.2, 23)) / 0.12), m = sat((fl - 0.5 + 0.14 * nz(p[0], p[1], p[2], 0.5, 41)) / 0.2), rk = sat((nz(p[0], p[1], p[2], 0.35, 53) - 0.1) * 4) * (1 - t);
    const lf = sat(nz(p[0], 0, p[2], 0.7, 61) * 3) * t * 0.6, k = tone(p);
    return SOIL.map((v, i) => { let r = v + (ROCK[i] - v) * rk; r += (MOSS[i] - r) * m * 0.7; r += (TURF[i] - r) * t; r += (LEAF[i] - r) * lf; return r * (0.9 + 0.1 * k); });
  };
  const faceRGB = (a, b, c, d, ref, ca, cb, cc, cd) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    M.surf = SURF.plaster;
    if (nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz) < 0) M.quadRGB(a, b, c, d, ca, cb, cc, cd); else M.quadRGB(a, d, c, b, ca, cd, cc, cb);
  };
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX - 1; i++) {
    const v = [G0[k][i], G0[k][i + 1], G0[k + 1][i + 1], G0[k + 1][i]]; if (v.every((q) => q.y === null)) continue;
    const p = v.map(P3), fl = [flat(k, i), flat(k, i + 1), flat(k + 1, i + 1), flat(k + 1, i)], c = p.map((q, e) => skin(q, v[e].y === null ? 0.9 : fl[e]));
    faceRGB(p[0], p[1], p[2], p[3], [p[0][0], p[0][1] - 6, p[0][2]], c[0], c[1], c[2], c[3]);
  }
  yield; // ---- the face at the mouth's plane: from the ground, or from the mouth's own arch, up to the mound's top. The bank's
  // two great stones and their capstone stand before most of it (world/woodcamps.js)
  { const NV = 4, col = (i) => { const c = XS[i], top = G0[0][i], foot = c.j !== undefined ? m0[c.j] : [c.x, H(c.x, Z0) - 0.5, Z0], o = [];
      const ty = top.y === null ? foot[1] : Math.max(top.y, foot[1]);
      for (let v = 0; v <= NV; v++) { const u = v / NV, y = foot[1] + (ty - foot[1]) * u, lump = v > 0 && v < NV && top.y !== null && c.j === undefined ? 0.35 * Math.max(0, nz(c.x, y * 1.6, Z0, 0.4, 29)) : 0; o.push([c.x, y, Z0 + lump]); }
      o.live = top.y !== null; return o; };
    const CO = XS.map((_, i) => col(i));
    for (let i = 0; i < NX - 1; i++) { if (!CO[i].live && !CO[i + 1].live) continue;
      for (let v = 0; v < NV; v++) { const a = CO[i][v], b = CO[i + 1][v], c = CO[i + 1][v + 1], d = CO[i][v + 1];
        M.ink(v < 2 ? EARTH[3] : EARTH[1], SURF.plaster, 0.06); face(a, b, c, d, [a[0], a[1] - 4, a[2] + 40], true, [0.7 * tone(a), 0.7 * tone(b), 0.85 * tone(c), 0.85 * tone(d)]); } } }

  yield; // ---- the floor: a skin of trodden earth on the land, out under the walls' foot and on under the back
  M.at(0, 0, 0, 0);
  { const FL = [0x4a3e30, 0x524435, 0x453a2d, 0x56493a], Lf = [...L, { ...L[n - 1], x: L[n - 1].x + L[n - 1].tx * 1.5, z: L[n - 1].z + L[n - 1].tz * 1.5, s: END + 1.5 }];
    for (let i = 0; i < n; i++) {
      const p = Lf[i], q = Lf[i + 1], ki = day(p.s), kj = day(q.s), m = 6;
      for (let u = 0; u < m; u++) {
        const P = (o, t) => { const X = o.w * 1.2 * (t * 2 - 1), x = o.x - o.tz * X, z = o.z + o.tx * X; return [x, H(x, z) + 0.04, z]; };
        const a = P(p, u / m), b = P(p, (u + 1) / m), c = P(q, (u + 1) / m), d = P(q, u / m);
        M.ink(FL[(i + u) % 2 ? 0 : 2], SURF.plain, 0.1); face(a, b, c, d, [a[0], a[1] + 5, a[2]], true, [ki * 1.2, ki * 1.2, kj * 1.2, kj * 1.2]);
      }
    } }

  // ---- what stops a body, from the plan, in rows half a metre deep: the mound where the cave is not; a roof over the
  // cave, as low as its arch at each place but never at a head; and the mound's top, which is stood on
  { const D = 0.5, x0 = X0, x1 = X1, rock = (x, z) => z <= Z0 + 0.01 && !inCave(L, x, z) && yOf(x, z) !== null;
    const roofY = (x, z) => { const { q, d } = near(L, x, z); return H(q.x, q.z) + q.h * 0.8 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, d / q.w), 2 / ARCH))); };
    const tops = new Map(), key = (x, z) => Math.round((x - x0) / D) + ',' + Math.round((Z0 - D / 2 - z) / D);
    for (let z = Z0 - D / 2; z > Z0 - NZ * STEP; z -= D) {
      let a = null, ylo = 0; const put = (xe) => { Zn.box((a + xe) / 2, z, (xe - a) / 2 + D / 2, D / 2, 0, -1e9, ylo); a = null; };
      for (let x = x0; x <= x1 + D; x += D) {
        const r = x <= x1 && rock(x, z), t = r ? sheetAt(x, z) ?? yOf(x, z) : 0; if (r) tops.set(key(x, z), t);
        if (a !== null && (!r || Math.abs(t - ylo) > 0.35)) put(x - D);
        if (r) { if (a === null) { a = x; ylo = t; } else ylo = Math.min(ylo, t); }
      }
      for (let x = x0; x <= x1; x += 2) {   /* the roof, in pieces two metres long */
        let lo = 1e9, hi = -1e9, xa = null, xb = null;
        for (let u = x; u < x + 2; u += D) if (inCave(L, u, z, 1.0)) { lo = Math.min(lo, roofY(u, z)); hi = Math.max(hi, H(u, z)); if (xa === null) xa = u; xb = u; }
        if (xa !== null) { let cap = hi + 30; for (let u = xa; u <= xb; u += D) { const t = sheetAt(u, z) ?? yOf(u, z); if (t !== null) { cap = Math.min(cap, t); tops.set(key(u, z), t); } } Zn.box((xa + xb) / 2, z, (xb - xa) / 2 + D / 2, D / 2, 0, Math.max(lo, hi + 1.95), Math.max(cap, Math.max(lo, hi + 1.95) + 0.3)); }
      }
    }
    { const zc = Z0 - NZ * STEP / 2, hz = NZ * STEP / 2 + D, xc = (x0 + x1) / 2, hx = (x1 - x0) / 2 + D;
      Zn.floor(xc, zc, hx, hz, 0, (lx, lz) => { const t = tops.get(key(xc + lx, zc + lz)); return t === undefined ? -1e9 : sheetAt(xc + lx, zc + lz) ?? t; }, true); } }

  // ---- over the mouth: a dead stump on the mound's brow, and its roots down the face, which hang across the way in to
  // the height of a chest. They are drawn and stop nobody: the mouth is found by one who looks under them
  const y0 = H(MX, Z0), brow = (sheetAt(MX, Z0 - 0.4) ?? y0 + 3.2);
  { const sx = MX + 0.5, sz = Z0 - 1.5, sy = sheetAt(sx, sz) ?? brow;
    M.at(0, 0, 0, 0).ink(0x4a3b2a, SURF.wood, 0.12).drum(sx, sy - 0.4, sz, 0.62, 0.46, 1.5, 9, true, 0.8);
    M.ink(0x3a2e20, SURF.wood, 0.1).drum(sx + 0.05, sy + 1.05, sz - 0.02, 0.34, 0.1, 0.5, 7, true, 0.9);
    Zn.circle(sx, sz, 0.6, sy - 1, sy + 1.1);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, l = R.range(0.9, 1.6); M.ink(0x4a3b2a, SURF.wood, 0.12).log(sx + Math.cos(a) * (0.5 + l * 0.45), sy + 0.12 - l * 0.12, sz + Math.sin(a) * (0.5 + l * 0.45), 0.1, l * 0.5, 6, -a); }
    /* the roots down the face: each a chain of short pieces that sways out from the face and thins as it falls */
    for (let i = 0; i < 11; i++) {
      const x = MX + (i - 5) * 0.24 + R.range(-0.06, 0.06), over = Math.abs(x - MX) < 0.85, end = y0 + (over ? R.range(1.0, 1.55) : R.range(0.15, 0.9)), top = brow + 0.05, nseg = 6;
      let py = top, pz = Z0 + 0.12, px = x;
      for (let s2 = 0; s2 < nseg; s2++) { const u = (s2 + 1) / nseg, ny = top + (end - top) * u, nx2 = x + Math.sin(u * 3 + i) * 0.07, nz2 = Z0 + 0.14 + Math.sin(u * 2.2 + i * 1.7) * 0.06 + u * 0.05, hl = (py - ny) / 2, r = 0.024 * (1 - u * 0.6) + 0.01;
        M.ink(i % 3 ? 0x43352a : 0x54432f, SURF.wood, 0.1).box((px + nx2) / 2, (py + ny) / 2, (pz + nz2) / 2, r, hl + 0.02, r, i, 0.75);
        px = nx2; py = ny; pz = nz2; }
    }
  }

  // ---- what lies about. Before the mouth and down the way in: gnawed bones. In the first chamber: the hollows the pack
  // has worn to lie in, lined with shed hair and dead leaves. In the second: what they dragged in
  const BONE = 0xd8d0bc, on = (q, X, f = 0) => { const x = q.x - q.tz * X + q.tx * f, z = q.z + q.tx * X + q.tz * f; return [x, H(x, z), z]; };
  for (let i = 0; i < 26; i++) {
    const q = L[Math.floor(R.range(0, n * 0.62))], [x, y, z] = on(q, R.range(-0.7, 0.7) * q.w), k = day(q.s);
    M.at(x, y + 0.05, z, R.range(0, 3)).ink(BONE, 0, 0.1).box(0, 0.025, 0, R.range(0.07, 0.17), 0.02, 0.02, 0, k).box(R.range(0.07, 0.17), 0.025, R.range(0.05, 0.12), 0.024, 0.024, R.range(0.04, 0.1), R.range(-0.6, 0.6), k);
  }
  M.at(0, 0, 0, 0);
  for (const b of C.lie) {
    const bx = C.x + b[0], bz = C.z + b[1];
    for (let i = 0; i < 90; i++) { const r = Math.sqrt(R()) * 0.95, a = R.range(0, 6.283), x = bx + Math.cos(a) * r, z = bz + Math.sin(a) * r * 0.8, y = H(x, z) + 0.05 + R.range(0, 0.04);
      M.at(x, y, z, R.range(0, 3.14)).ink(R.pick([0x4a4034, 0x5b5145, 0x3d3327, 0x6a5a3c]), SURF.thatch, 0.25).box(0, 0, 0, R.range(0.07, 0.17), 0.01, R.range(0.012, 0.03), R.range(-0.4, 0.4), 0.75); }
  }
  M.at(0, 0, 0, 0);
  { /* the second chamber. A heap of bones against the north wall; a deer's ribs and skull; a traveller's pack, torn open,
       its strap trailing; one boot, lying on its side; a rag of cloth */
    const q = L.find((c) => c.s >= END - 4.4), k = day(q.s);
    { const [hx, hy, hz] = on(q, -1.3, 0.3);
      for (let i = 0; i < 30; i++) { const r = Math.sqrt(R()) * 0.8, a = R.range(0, 6.283), up = (0.8 - r) * 0.32;
        M.at(hx + Math.cos(a) * r, hy + 0.04 + up * R.range(0.3, 1), hz + Math.sin(a) * r * 0.7, R.range(0, 3.14)).ink(BONE, 0, 0.1).box(0, 0.025, 0, R.range(0.08, 0.2), 0.02, 0.02, R.range(-0.5, 0.5), k).box(R.range(-0.1, 0.1), 0.04, 0, 0.03, 0.028, 0.03, 0, k); }
    }
    { const [x, y, z] = on(q, 1.1, -0.9); M.at(x, y, z, 2.2).ink(BONE, 0, 0.08);
      M.box(0, 0.09, 0, 0.05, 0.05, 0.6, 0, k);
      for (let r = 0; r < 6; r++) for (const sd of [-1, 1]) { const zz = -0.48 + r * 0.19; M.box(sd * 0.1, 0.2, zz, 0.035, 0.14, 0.022, 0, k).box(sd * 0.2, 0.32, zz, 0.09, 0.022, 0.022, 0, k).box(sd * 0.29, 0.2, zz, 0.022, 0.12, 0.022, 0, k); }
      M.box(0, 0.11, -0.84, 0.1, 0.09, 0.15, 0, k).box(0, 0.07, -1.04, 0.055, 0.05, 0.1, 0, k);
      for (const sd of [-1, 1]) M.box(sd * 0.14, 0.3, -0.78, 0.02, 0.16, 0.02, 0, k).box(sd * 0.2, 0.46, -0.74, 0.07, 0.018, 0.018, 0, k); }
    { /* the pack: a leather sack on its side, its flap thrown back, a strap across the floor */
      const [x, y, z] = on(q, 0.5, 1.0); M.at(x, y, z, 0.6);
      M.ink(0x6b4a2c, SURF.plain, 0.1).box(0, 0.17, 0, 0.3, 0.17, 0.2, 0, k * 1.1).ink(0x7a5632, SURF.plain, 0.1).box(0.33, 0.07, 0.02, 0.16, 0.02, 0.19, 0.1, k * 1.1);
      M.ink(0x3d2a18, SURF.plain, 0.08).box(-0.2, 0.025, 0.42, 0.035, 0.012, 0.3, 0.5, k).box(-0.42, 0.025, 0.72, 0.035, 0.012, 0.2, 1.1, k).ink(0x8c8676, SURF.plain, 0.05).box(0.02, 0.2, 0.21, 0.04, 0.04, 0.012, 0, k * 1.3);
      M.ink(0x8a7f6a, SURF.cloth, 0.1).box(0.62, 0.02, -0.3, 0.2, 0.012, 0.14, 0.9, k); }
    { /* the boot */
      const [x, y, z] = on(q, -0.5, 1.5); M.at(x, y, z, 1.9).ink(0x33261a, SURF.plain, 0.08).box(0, 0.075, 0, 0.19, 0.07, 0.075, 0, k * 1.1).box(0.2, 0.085, 0, 0.11, 0.045, 0.07, 0, k * 1.1).ink(0x2a1f15, SURF.plain, 0.05).box(-0.21, 0.075, 0, 0.012, 0.06, 0.06, 0, k); }
    M.at(0, 0, 0, 0);
  }
  /* roots through the roof of both chambers, hanging */
  for (let i = 0; i < 14; i++) { const q = L[Math.floor(R.range(n * 0.3, n - 2))], X = R.range(-0.6, 0.6) * q.w, [x, , z] = on(q, X), top = H(q.x, q.z) + q.h * Math.sqrt(1 - Math.pow(Math.abs(X / q.w), 2 / ARCH)) * 0.98, l = R.range(0.2, 0.6);
    M.ink(R.pick([0x43352a, 0x54432f]), SURF.wood, 0.1).box(x, top - l / 2, z, 0.018, l / 2 + 0.06, 0.018, R.range(0, 3), day(q.s) * 0.8); }
  scene.add(M.mesh('deepwood:den'));
  /* the chest, against the second chamber's back wall, its front to the way in */
  const q = L[n - 3];
  return { chests: [{ ...C.chest, x: q.x + q.tx * 0.5, z: q.z + q.tz * 0.5, yaw: Math.atan2(q.tx, q.tz) }] };
}
