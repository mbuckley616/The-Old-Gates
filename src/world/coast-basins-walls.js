/* The basins' stone (Session 3722): the quays, the sea walk, the terraces under the old town with their stair, the bridges, the
   ways up out of the water, and the vault under one quay. Numbers: coast-basins-plan.js */
import { rng, lerp, smooth, clamp } from '../core/util.js';
import { Build, C, SURF, pick } from './coast-basins-kit.js';
import * as N from './coast-basins-plan.js';

const { TOP, WATER: W, TERRACE: T, RAMP, VAULT: V, SHORE } = N, P = Math.PI, S = SURF;
/* rungs to climb out of the water by: { x, z, nx, nz: out over the water, y: what one comes up onto } */
export const RUNGS = [];

/* a frame along a wall: x from p to q, z out from its face */
const along = (M, p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1]; M.at(p[0], 0, p[1], Math.atan2(-dz, dx)); return Math.hypot(dx, dz); };
/* a length of quay, its face from p to q with the water on the right of the way: wet at the foot, coping on top. `gaps`: [x0, x1, y] where an
   opening is, to the height y */
function quay(M, R, p, q, o = {}) {
  const l = along(M, p, q), deep = o.deep || 2.4, y0 = o.bed || -5.4, gaps = o.gaps || [], cuts = [0]; const n = Math.max(1, Math.round(l / 3.4)); for (let i = 1; i < n; i++) cuts.push((l * i) / n + (R() - 0.5) * 0.7); for (const g of gaps) cuts.push(g[0], g[1]); cuts.push(l); cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], m = (a + b) / 2, g = gaps.find((k) => m > k[0] && m < k[1]), wet = 0.2 + R() * 0.35, F = (ya, yb, ka = 1, kb = 1) => { if (yb > ya + 0.01) M.quad([a, ya, 0], [b, ya, 0], [b, yb, 0], [a, yb, 0], ka, ka, kb, kb); }, lo = g ? g[2] : y0;
    M.ink(C.weed, S.stone, 0.12); F(Math.max(lo, y0), Math.max(-0.12, lo), 0.55, 0.8); M.ink(C.wet, S.stone, 0.1); F(Math.max(-0.12, lo), Math.max(wet, lo), 0.8, 0.9); M.ink(pick(R, [C.stone, 0xcab68e, 0xd8c8a4]), S.stone, 0.05); F(Math.max(wet, lo), TOP - 0.34, 0.92, 1);
  }
  M.ink(C.cope, S.slab, 0.05); const k = Math.max(1, Math.round(l / 2.2)); for (let i = 0; i < k; i++) M.box((l * (i + 0.5)) / k, TOP - 0.19, 0.05 - deep / 2, l / k / 2 - 0.012, 0.19, deep / 2 + 0.05, 0, 0.92, 2);
  if (deep < N.FLAG) M.ink(C.cope, S.slab, 0).quad([0, TOP, -deep], [l, TOP, -deep], [l, TOP, -N.FLAG], [0, TOP, -N.FLAG]);
  let a = 0; for (const g of [...gaps, [l, l, 0]]) { if (g[0] - a > 0.05) M.sol((a + g[0]) / 2, (TOP - 0.14 + y0) / 2, -deep / 2, (g[0] - a) / 2, (TOP - 0.14 - y0) / 2, deep / 2, 0, false); if (g[1] > g[0]) M.sol((g[0] + g[1]) / 2, (TOP + g[2]) / 2, -deep / 2, (g[1] - g[0]) / 2, (TOP - g[2]) / 2, deep / 2, 0, false); a = g[1]; }
  const D = Math.max(deep, N.FLAG); M.floor(l / 2, TOP, 0.05 - D / 2, l / 2 + (o.over || 0), D / 2 + 0.05);
  return l;
}
/* stone bollards and iron rings along a quay, `every` metres */
function moorings(M, R, p, q, every = 9) {
  const l = along(M, p, q); for (let x = every * (0.4 + R() * 0.3); x < l - 2; x += every * (0.85 + R() * 0.3)) { M.ink(0xb9a884, S.plain, 0.1).cyl(x, TOP, -0.55, 0.2, 0.17, 0.52, 7, true, false).drum(x, TOP + 0.52, -0.55, 0.23, 0.14, 0.13, 7); M.ink(0xa88a62, S.plain, 0.12).quad([x + 1.63, 0.55 + R() * 0.3, 0.012], [x + 1.75, 0.5 + R() * 0.3, 0.012], [x + 1.88, 1.52, 0.012], [x + 1.54, 1.52, 0.012], 0.9, 0.9, 1, 1); M.ink(C.iron).box(x + 1.7, 1.7, 0.05, 0.05, 0.05, 0.05).box(x + 1.7, 1.5, 0.08, 0.17, 0.025, 0.02).box(x + 1.55, 1.6, 0.08, 0.02, 0.12, 0.02).box(x + 1.85, 1.6, 0.08, 0.02, 0.12, 0.02); }
}
/* rungs up a wall, `x` along it */
function rungs(M, p, q, x, y = TOP) {
  along(M, p, q); M.ink(C.iron, S.plain, 0.05); for (const s of [-1, 1]) M.box(x + s * 0.3, (y - 1.9) / 2 + 0.05, 0.16, 0.03, (y + 1.9) / 2 + 0.3, 0.03); for (let h = -1.7; h < y; h += 0.36) M.box(x, h, 0.16, 0.3, 0.022, 0.022);
  const [a, b] = M.W(x, 0); RUNGS.push({ x: a, z: b, nx: M.sn, nz: M.cs, y });
}
/* steps down into the water along a wall: `x` where they leave the quay, going down along +x (or -x: `s` -1), `w` wide */
const TREAD = 0.4, RISE = 0.24;
function waterStair(D, M, p, q, x, s = 1, w = 1.75) {
  const y1 = -1.75, n = Math.round((TOP - y1) / RISE), run = n * TREAD; along(D, p, q); along(M, p, q);
  for (let i = 0; i < n; i++) { const y = TOP - RISE * (i + 1), u = x + s * TREAD * (i + 0.5); D.ink(y < 0.1 ? C.wet : y < 0.5 ? 0xa09270 : C.cope, S.stone, 0.06).box(u, (y - 3.6) / 2, w / 2, TREAD / 2, (y + 3.6) / 2, w / 2, 0, 0.7, 2); }
  for (let i = 0; i < 4; i++) { const a = (i * run) / 4, b = ((i + 1) * run) / 4, y = TOP - (b / run) * (TOP - y1); M.sol(x + (s * (a + b)) / 2, (y - 6) / 2, w / 2, (b - a) / 2, (y + 5.4) / 2, w / 2, 0, false); }
  D.floor(x + (s * run) / 2, (lx) => lerp(TOP, y1, clamp((s * lx + run / 2) / run, 0, 1)), w / 2, run / 2, w / 2);
  /* a stone post at the head */
  M.ink(C.stone, S.plain).blk(x - s * 0.2, TOP + 0.45, w - 0.02, 0.17, 0.45, 0.17, 0, false).ink(C.cope).box(x - s * 0.2, TOP + 0.95, w - 0.02, 0.21, 0.07, 0.21);
}

/* ---------------- the canals, the pool, the sea walk ---------------- */
const e = (z) => { for (let i = SHORE.length - 1; i > 0; i--) { const a = SHORE[i - 1], b = SHORE[i]; if (a[0] > 640 && z >= a[1] && z <= b[1]) return lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])); } return 664; };   /* the sea wall's x at z */
export const FACES = (() => { const { c1, c2, c3, cross: k, pool: b } = W; return {
  c1n: [[504, 54], [e(54), 54]], c1s: [[e(70), 70], [520, 70]], c2n: [[520, 128], [e(128), 128]], c2sa: [[b[0], 144], [520, 144]], c2sb: [[e(144), 144], [b[1], 144]], c3n: [[520, 202], [e(202), 202]], c3s: [[525.4, 218], [504, 218]],
  /* the third canal's south side is houses, standing in it; between them its lanes come down to the edge */
  s3a: [[543.6, 218], [536.4, 218]], s3b: [[583.4, 218], [576.6, 218]], s3c: [[627.4, 218], [620.6, 218]], s3d: [[e(218), 218], [652, 218]],
  xw: [[504, 218], [504, 54]], xe1: [[520, 70], [520, 128]], xe2: [[520, 144], [520, 202]], pw: [[b[0], 166], [b[0], 144]], pe: [[b[1], 144], [b[1], 166]], ps: [[b[1], 166], [b[0], 166]] }; })();
/* where a stair goes down: the wall, how far along it, which way; and the rungs */
const STAIRS = [['c1n', 64, 1], ['c1s', 62, 1], ['c2n', 48, 1], ['c2sa', 22, 1], ['c3n', 28, 1], ['c3s', 4, 1], ['xw', 62, 1], ['xe2', 12, 1], ['c1s', 12, 1], ['c2n', 112, 1], ['c3n', 128, 1]];
const LADDERS = [['c1n', 20], ['c1n', 92], ['c1n', 128], ['c1s', 40], ['c1s', 100], ['c2n', 66], ['c2n', 90], ['c2sa', 40], ['c2sb', 5], ['c2sb', 36], ['c3n', 92], ['c3n', 50], ['c3s', 17], ['s3a', 0.7], ['s3b', 6.1], ['s3c', 0.7], ['s3d', 6], ['xw', 20], ['xw', 100], ['xw', 142], ['xe1', 34], ['pw', 11], ['pe', 11]];
export function quays(M, D) {
  const R = rng('coast:basins:quays'), F = FACES;
  for (const k in F) { const [p, q] = F[k]; quay(M, R, p, q, { bed: -3.7, gaps: k === 'c3n' ? [[V.mx - V.half - 520, V.mx + V.half - 520, V.high]] : [] }); if (k[0] !== 's') moorings(M, R, p, q); }
  /* the corners, where two walls meet and their coping leaves a square */
  for (const [x, z] of [[504, 54, -1, -1], [504, 218, -1, 1], [586, 166, -1, 1], [618, 166, 1, 1]].map(([x, z, i, j]) => [x + i * N.FLAG / 2, z + j * N.FLAG / 2])) M.at(x, 0, z).ink(C.cope, S.slab, 0.02).box(0, TOP - 0.19, 0, N.FLAG / 2, 0.19, N.FLAG / 2, 0, 0.92, 2).floor(0, TOP, 0, N.FLAG / 2, N.FLAG / 2);
  /* the sea wall, broken by the canals' mouths; the pier heads each side of a mouth carry a lamp */
  const mouth = (z0, z1) => [[54, 70], [128, 144], [202, 218]].some(([a, b]) => z0 >= a - 0.1 && z1 <= b + 0.1);
  for (let i = SHORE.length - 1; i > 0; i--) { const p = SHORE[i], q = SHORE[i - 1]; if (q[0] > 640 && mouth(q[1], p[1])) continue; quay(M, R, p, q, { deep: N.WALK, over: 0.25 }); moorings(M, R, p, q, 12); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 25) rungs(M, p, q, Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.6); }
  /* the joints of its bends, on the land's side of the coping */
  for (const [k, x, s] of STAIRS) waterStair(D, M, F[k][0], F[k][1], x, s);
  waterStair(D, M, SHORE[13], SHORE[12], 26, 1, 2.2); waterStair(D, M, SHORE[15], SHORE[14], 8, 1, 2.2); waterStair(D, M, SHORE[3], SHORE[2], 6, 1, 2.2);
  for (const [k, x] of LADDERS) rungs(M, F[k][0], F[k][1], x);
  /* the pool's broad steps: ten metres of them, down off the street into the water */
  const n = 18, y1 = -1.75, rise = (TOP - y1) / n, run = n * TREAD; D.at(602, 0, 166, P);
  for (let i = 0; i < n; i++) { const y = TOP - rise * (i + 1); D.ink(y < 0.1 ? C.wet : y < 0.5 ? 0xa09270 : C.cope, S.stone, 0.05).box(0, (y - 3.6) / 2, TREAD * (i + 0.5), 5, (y + 3.6) / 2, TREAD / 2, 0, 0.7, 2); }
  M.at(602, 0, 166, P); for (let i = 0; i < 4; i++) { const b = ((i + 1) * run) / 4, y = TOP - (b / run) * (TOP - y1); M.sol(0, (y - 6) / 2, b - run / 8, 5, (y + 5.4) / 2, run / 8, 0, false); }
  D.floor(0, (lx, lz) => lerp(TOP, y1, clamp((lz + run / 2) / run, 0, 1)), run / 2, 5, run / 2);
}

/* ---------------- the bluff ----------------
   Two terraces, 12 and 22 m up, held by pale walls; store vaults with shut doors in the foot of the lower one; one stair, quay
   to terrace to terrace, and from the upper one the way out onto the ramp of the street down from the old town */
function retaining(M, R, x, z0, z1, y0, y1, o = {}) {
  const l = along(M, [x, z1], [x, z0]), n = Math.max(1, Math.round(l / 10)), bay = l / n, top = y1 + 0.06; if (o.deep === undefined) o.deep = 3.2;
  for (let i = 0; i < n; i++) {
    const a = i * bay, c = a + bay / 2, tone = pick(R, [C.stone, 0xd8c7a2, 0xcdba92, 0xdccda8]), arch = o.arch && !(o.not && o.not(M.W(c, 0)[1]));
    M.ink(tone, S.stone, 0.05); const F = (xa, xb, ya, yb) => M.quad([xa, ya, 0], [xb, ya, 0], [xb, yb, 0], [xa, yb, 0], 0.86 + 0.14 * smooth(y0, y0 + 2, ya), 0.86 + 0.14 * smooth(y0, y0 + 2, ya), 1, 1);
    if (!arch) F(a, a + bay, y0 - 0.6, top - 0.5);
    else {
      /* an arch with a store's doors deep in it */
      const r = o.arch / 2, sp = y0 + o.tall, k = 8, d = 1.1; F(a, c - r, y0 - 0.6, top - 0.5); F(c + r, a + bay, y0 - 0.6, top - 0.5); F(c - r, c + r, sp + r, top - 0.5);
      for (let j = 0; j < k; j++) { const t0 = P - (j / k) * P, t1 = P - ((j + 1) / k) * P, A = [c + Math.cos(t0) * r, sp + Math.sin(t0) * r], B = [c + Math.cos(t1) * r, sp + Math.sin(t1) * r]; M.ink(tone, S.stone, 0.05).quad([A[0], A[1], 0], [B[0], B[1], 0], [B[0], sp + r, 0], [A[0], sp + r, 0]); M.ink(C.dark, S.stone, 0.05).quad([A[0], A[1], 0], [A[0], A[1], -d], [B[0], B[1], -d], [B[0], B[1], 0], 0.7, 0.45, 0.45, 0.7);
        const o0 = r + 0.42, E = (t, q) => [c + Math.cos(t) * q, sp + Math.sin(t) * q, 0.07]; M.ink(C.cope, S.plain, 0.12).quad(E(t0, r), E(t1, r), E(t1, o0), E(t0, o0)); }
      M.ink(C.dark, S.stone, 0.05).quad([c - r, y0, 0], [c - r, y0, -d], [c - r, sp, -d], [c - r, sp, 0], 0.7, 0.5, 0.5, 0.8).quad([c + r, y0, -d], [c + r, y0, 0], [c + r, sp, 0], [c + r, sp, -d], 0.5, 0.7, 0.8, 0.5);
      M.ink(pick(R, [0x6f8f98, 0x8a5a44, 0x71876a, 0x7a5f46]), S.wood, 0.05).box(c - r / 2, y0 + o.tall / 2, -d, r / 2 - 0.03, o.tall / 2, 0.06, 0, 0.7).box(c + r / 2, y0 + o.tall / 2, -d, r / 2 - 0.03, o.tall / 2, 0.06, 0, 0.7); M.ink(C.dkwood, S.wood).box(c, sp + 0.08, -d, r, 0.1, 0.12); M.ink(0x3a342c, S.plain).box(c, sp + r / 2, -d - 0.03, r, r / 2, 0.03);
      M.ink(C.iron); for (const s of [-1, 1]) for (const h of [0.8, o.tall - 0.6]) M.box(c + s * r * 0.55, y0 + h, -d + 0.08, r * 0.4, 0.05, 0.02); M.ink(0xc8a040).box(c + 0.14, y0 + 1.25, -d + 0.1, 0.05, 0.09, 0.03);
    }
    /* a flat buttress between bays, and rain stains and creepers down it */
    if (i) { M.ink(C.cope, S.stone, 0.05).box(a, (y0 + top) / 2 - 0.4, 0.14, 0.5, (top - y0) / 2 - 0.1, 0.16, 0, 0.8); }
    if (R() < 0.62) { const u = a + bay * R(), h = 1.6 + R() * 4.4; vine(M, R, u, top, h); }
  }
  M.ink(C.cope, S.plain, 0.05).box(l / 2, top - 0.42, 0.12, l / 2, 0.1, 0.14); const k = Math.round(l / 2.6); for (let i = 0; i < k; i++) M.ink(C.cope, S.slab, 0.05).box((l * (i + 0.5)) / k, top - 0.16, 0.14 - o.deep / 2, l / k / 2 - 0.01, 0.16, o.deep / 2 + 0.1, 0, 0.9);
  M.sol(l / 2, (y0 - 0.6 + top) / 2, -o.deep / 2, l / 2, (top - y0 + 0.6) / 2, o.deep / 2, 0, false).floor(l / 2, top, 0.14 - o.deep / 2, l / 2 + 0.05, o.deep / 2 + 0.1);
  if (o.bed) { for (let i = 0; i < k; i++) M.ink(C.pave, S.stone, 0.05).quad([(l * i) / k, top - 0.02, -o.deep], [(l * (i + 1)) / k, top - 0.02, -o.deep], [(l * (i + 1)) / k, top - 0.02, -o.bed], [(l * i) / k, top - 0.02, -o.bed]); M.floor(l / 2, top - 0.02, -(o.deep + o.bed) / 2, l / 2, (o.bed - o.deep) / 2); }
  /* a low parapet, broken where something is `open` */
  const cut = [0, l]; for (const [a, b] of o.open || []) { const u = [M.W(0, 0)[1] - a, M.W(0, 0)[1] - b].sort((p, q) => p - q); cut.push(Math.max(0, u[0]), Math.min(l, u[1])); } cut.sort((a, b) => a - b);
  for (let i = 0; i < cut.length; i += 2) { const a = cut[i], b = cut[i + 1]; if (b - a < 0.5) continue; M.ink(C.stone, S.plain, 0.05).blk((a + b) / 2, top + 0.34, 0, (b - a) / 2, 0.34, 0.17, 0, false); M.ink(C.cope, S.plain, 0.05).box((a + b) / 2, top + 0.74, 0, (b - a) / 2 + 0.04, 0.07, 0.24).floor((a + b) / 2, top + 0.81, 0, (b - a) / 2, 0.24, 0, true); for (let u = a + 0.3; u <= b; u += Math.max(4, (b - a - 0.6) / Math.max(1, Math.round((b - a) / 7)))) M.ink(C.cope, S.plain).box(u, top + 0.52, 0, 0.27, 0.52, 0.27); }
}
/* something green hanging down a wall: leaves in tufts on a face at z 0 of the frame */
export function vine(M, R, x, y, h, z = 0.05) { for (let i = 0, n = Math.round(h * 13); i < n; i++) { const t = i / n, w = 0.5 * (1 - t * 0.6), u = x + (R() - 0.5) * 2 * w, v = y - t * h, s = 0.07 + R() * 0.11; M.ink(pick(R, [C.leaf, C.leaf2, 0x6d7d3c]), S.cloth, 0.3).quad([u - s, v - s, z + 0.03], [u + s, v - s * 1.2, z + 0.12], [u + s * 0.8, v + s, z + 0.05], [u - s * 0.8, v + s * 0.8, z], 0.7, 0.8, 1, 1); } }
export const CLIMB = { a: { x: 494.05, z0: 104, run: 15.2 }, b: { x: 488.05, z0: 123, run: 16.8 } };   /* the two flights: x of the middle, z of the foot, going south */
export function* bluff(M, D) {
  const R = rng('coast:basins:bluff'), { low: a, high: b, top: c } = T, south = T.ramp[0], after = T.ramp[1], A = CLIMB.a, B = CLIMB.b;
  retaining(M, R, a.x, T.z0, south, N.Q, a.y, { bed: 6, arch: 4.4, tall: 2.5, not: (z) => z > A.z0 - 2 && z < A.z0 + A.run + 3 || z < 3, open: [[A.z0 + A.run - 0.6, A.z0 + A.run + 2.2]] }); retaining(M, R, a.x, after, T.z1, N.Q, a.y, { bed: 6, arch: 4.4, tall: 2.5 });
  yield; retaining(M, R, b.x, T.bastion, south, a.y, b.y, { bed: 5, open: [[B.z0 + B.run - 0.6, B.z0 + B.run + 2.2]] }); retaining(M, R, b.x, after, T.z1, a.y, b.y, { bed: 5 });
  retaining(M, R, c.x, T.bastion, south, b.y, c.y, { deep: 2 }); retaining(M, R, c.x, after, T.z1, b.y, c.y, { deep: 2 });
  /* the bastion, looking up the river's mouth at the palace: its north wall, and the wall at its back */
  quayless(M, R, [482, T.z0], [a.x, T.z0], N.Q, a.y); for (const [z0, z1, y] of [[-10, -2, 14], [-2, 14, 18.4], [14, 21, 20], [21, T.bastion, 26]]) retaining(M, R, c.x, z0, z1, z0 < -2 ? N.Q : a.y, y, { deep: 2 });
  quayless(M, R, [c.x, T.bastion], [b.x, T.bastion], a.y, b.y); quayless(M, R, [a.x, T.z1], [482, T.z1], N.Q, a.y, true);
  yield; /* the ramp's two sides, from where it stands over the ground beside it down to the quay */
  for (const s of [-1, 1]) {
    const z = s < 0 ? south : after, seg = 4; for (let x = 487; x < 523; x += seg) {
      const x1 = Math.min(523.6, x + seg), hi = Math.max(N.rampY(x), N.Q) + 0.06, lo = Math.max(N.rampY(x1), N.Q) + 0.06, y0 = N.Q - 0.6, u = (x + x1) / 2, hx = (x1 - x) / 2; M.at(u, 0, z, s < 0 ? P : 0);
      const l = s < 0 ? lo : hi, r = s < 0 ? hi : lo; M.ink(pick(R, [C.stone, 0xd8c7a2]), S.stone, 0.05).quad([-hx, y0, 0], [hx, y0, 0], [hx, r, 0], [-hx, l, 0], 0.85, 0.85, 1, 1); M.sol(0, (y0 + lo) / 2, -0.6, hx, (lo - y0) / 2, 0.6, 0, false);
      M.ink(C.cope, S.plain, 0.05); for (const [zz, h, w] of [[-0.2, 0.75, 0.2]]) { const q = (X, y, k) => [X, y, zz + k * w]; M.quad(q(-hx, l, 1), q(hx, r, 1), q(hx, r + h, 1), q(-hx, l + h, 1)).quad(q(hx, r, -1), q(-hx, l, -1), q(-hx, l + h, -1), q(hx, r + h, -1)).quad(q(-hx, l + h, 1), q(hx, r + h, 1), q(hx, r + h, -1), q(-hx, l + h, -1)); }
      M.sol(0, (lo + hi) / 2 + 0.35, -0.2, hx, 0.4 + (hi - lo) / 2, 0.2, 0, false).floor(0, (lx) => lerp(l, r, (lx + hx) / (2 * hx)) + 0.75, -0.2, hx, 0.2, 0, true); M.floor(0, (lx) => lerp(l, r, (lx + hx) / (2 * hx)), -2.1, hx, 2.1);
      const top = (k) => [[-hx, l, k], [hx, r, k]]; const [o0, o1] = top(0), [i0, i1] = top(-4.2); M.ink(C.pave, S.stone, 0.04).quad(o0, o1, i1, i0);
    }
    M.at(523.8, N.Q, z + (s < 0 ? 0.2 : -0.2)).ink(C.stone, S.plain).blk(0, 0.65, 0, 0.36, 0.75, 0.36, 0, false).ink(C.cope).box(0, 1.5, 0, 0.44, 0.1, 0.44).lump(0, 1.86, 0, 0.27, 0.28, 0.27, 8, 5);
  }
  /* the flights */
  flight(D, M, A.x, A.z0, A.run, TOP - 0.02, a.y + 0.06, 1.05); flight(D, M, B.x, B.z0, B.run, a.y + 0.06, b.y + 0.06, 1.05);
}
/* a retaining wall across the terraces' ends: from p to q, its outside on the right of the way */
function quayless(M, R, p, q, y0, y1) { const l = along(M, p, q); /* (outside is +z of the frame going east; a wall that looks north is walked west) */ if (q[0] > p[0] && p[1] < 100) { along(M, q, p); } M.ink(C.stone, S.stone, 0.05).quad([0, y0 - 0.6, 0], [l, y0 - 0.6, 0], [l, y1, 0], [0, y1, 0], 0.85, 0.85, 1, 1); M.sol(l / 2, (y0 + y1) / 2 - 0.3, -1.1, l / 2, (y1 - y0) / 2 + 0.3, 1.1, 0, false); M.ink(C.cope, S.slab, 0.05).box(l / 2, y1 - 0.1, -1, l / 2 + 0.1, 0.16, 1.15).floor(l / 2, y1 + 0.06, -1, l / 2 + 0.1, 1.15); M.ink(C.stone, S.plain).blk(l / 2, y1 + 0.4, 0, l / 2, 0.34, 0.17, 0, false).ink(C.cope).box(l / 2, y1 + 0.8, 0, l / 2 + 0.1, 0.07, 0.24).floor(l / 2, y1 + 0.87, 0, l / 2, 0.24, 0, true); }
/* a flight of steps going south along a wall on its west: solid under, a wall of its own on the open side */
function flight(D, M, x, z0, run, ya, yb, hw) {
  const n = Math.round((yb - ya) / 0.19), rise = (yb - ya) / n, tr = run / n; D.at(x, 0, z0, P); M.at(x, 0, z0, P);   /* z of the frame runs back north: a step k lies at -k */
  for (let i = 0; i < n; i++) { const y = ya + rise * (i + 1); D.ink(C.cope, S.stone, 0.05).box(0, (y + ya) / 2 - 0.3, -tr * (i + 0.5), hw, (y - ya) / 2 + 0.3, tr / 2, 0, 0.9, 2); }
  const k = 8; for (let i = 0; i < k; i++) { const y = ya + ((yb - ya) * i) / k; if (i) M.sol(0, (ya - 0.6 + y) / 2, -(run * (i + 0.5)) / k, hw, (y - ya + 0.6) / 2, run / k / 2, 0, false); }
  D.floor(0, (lx, lz) => lerp(yb, ya, clamp((lz + run / 2) / run, 0, 1)), -run / 2, hw, run / 2 + 0.05); M.ink(C.cope, S.slab, 0.04).blk(0, yb - 0.2, -run - 1.05, hw, 0.2, 1.06, 0, true);
  M.sol(0, (ya + yb) / 2 - 0.4, -run - 1.05, hw, (yb - ya) / 2 - 0.02, 1.05, 0, false).ink(C.stone, S.stone).quad([hw, ya - 0.5, -run], [hw, ya - 0.5, -run - 2.1], [hw, yb - 0.4, -run - 2.1], [hw, yb - 0.4, -run]).quad([-hw, ya - 0.5, -run - 2.1], [-hw, ya - 0.5, -run], [-hw, yb - 0.4, -run], [-hw, yb - 0.4, -run - 2.1]).quad([hw, ya - 0.5, -run - 2.1], [-hw, ya - 0.5, -run - 2.1], [-hw, yb - 0.4, -run - 2.1], [hw, yb - 0.4, -run - 2.1]);
  /* the open side is -x of this frame (it is turned half round) */
  const o = -hw - 0.08, h = 0.85; M.ink(C.stone, S.plain, 0.05); for (const f of [-1, 1]) { const X = o + f * 0.13, a = [X, ya, 0], b = [X, ya + h, 0], c = [X, yb + h, -run], d = [X, yb, -run]; if (f < 0) M.quad(d, a, b, c); else M.quad(a, d, c, b); } M.ink(C.cope).quad([o - 0.16, ya + h, 0], [o + 0.16, ya + h, 0], [o + 0.16, yb + h, -run], [o - 0.16, yb + h, -run]); M.box(o, ya + 0.6, 0, 0.24, 0.72, 0.24);
  for (let i = 0; i < k; i++) { const y0 = ya + ((yb - ya) * i) / k, y1 = ya + ((yb - ya) * (i + 1)) / k; M.sol(o, (y0 + y1 + h) / 2, -(run * (i + 0.5)) / k, 0.13, (y1 - y0 + h) / 2, run / k / 2, 0, false); }
}

/* ---------------- the bridges ----------------
   in a frame of their own: z along the way over, the canal 16 m wide between -8 and 8 */
export function bridges(M) {
  const R = rng('coast:basins:bridges');
  for (const [x, z, way, kind] of N.BRIDGES) { M.at(x, 0, z, way === 'z' ? 0 : P / 2); (kind === 'arch' ? archBridge : timber)(M, R, kind); }
}
const L = 10.6, CROWN = 1.95;
const deck = (z) => TOP + CROWN * (1 - (z / L) ** 2) ** 1.15;
function archBridge(M, R) {
  const hw = 1.95, r = 7.35, sp = 0.35, ri = 3.95, n = 18, soff = (z) => (Math.abs(z) < r ? sp + ri * Math.sqrt(1 - (z / r) ** 2) : -3.8), Zs = []; for (let i = 0; i <= n; i++) Zs.push(-r * Math.cos((i / n) * P)); const all = [-L, -9.2, ...Zs, 9.2, L], tone = pick(R, [C.stone, 0xdccca6, 0xcdba92]);
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1], b = all[i], m = (a + b) / 2, in_ = Math.abs(m) < r, ya = in_ ? soff(a) || sp : -3.8, yb = in_ ? soff(b) || sp : -3.8, da = deck(a), db = deck(b), lo = in_ ? [Math.abs(a) >= r - 1e-6 ? sp : ya, Math.abs(b) >= r - 1e-6 ? sp : yb] : [Math.abs(m) > 8 ? 2.5 : -3.8, Math.abs(m) > 8 ? 2.5 : -3.8];
    M.ink(tone, S.stone, 0.03); for (const s of [-1, 1]) { const X = s * hw, A = [X, lo[0], a], B = [X, lo[1], b], D = [X, db, b], E = [X, da, a]; if (s > 0) M.quad(B, A, E, D, 0.86, 0.86, 1, 1); else M.quad(A, B, D, E, 0.86, 0.86, 1, 1); }
    if (in_) { M.ink(C.dark, S.stone, 0.05).quad([-hw, lo[0], a], [hw, lo[0], a], [hw, lo[1], b], [-hw, lo[1], b], 0.75, 0.75, 0.75, 0.75);
      const t = (z, y) => { const nx = z / (r * r), ny = Math.max(0.02, y - sp) / (ri * ri), l = Math.hypot(nx, ny); return [y + (ny / l) * 0.5, z + (nx / l) * 0.5]; }, p = t(a, lo[0]), q = t(b, lo[1]); M.ink(C.cope, S.plain, 0.14); for (const s of [-1, 1]) { const X = s * (hw + 0.07); if (s > 0) M.quad([X, lo[1], b], [X, lo[0], a], [X, p[0], p[1]], [X, q[0], q[1]]); else M.quad([X, lo[0], a], [X, lo[1], b], [X, q[0], q[1]], [X, p[0], p[1]]); } }
    M.ink(C.pave, S.stone, 0.05).quad([-hw, da, a], [-hw, db, b], [hw, db, b], [hw, da, a]);
    /* the parapet, with a coping one can run along */
    for (const s of [-1, 1]) { const X = s * (hw - 0.16), h = 0.82, w = 0.17, Q = (x, y, z) => [x, y, z]; M.ink(tone, S.plain, 0.05); M.quad(Q(X + w, da, b * 0 + a), Q(X + w, da + h, a), Q(X + w, db + h, b), Q(X + w, db, b)); M.quad(Q(X - w, db, b), Q(X - w, db + h, b), Q(X - w, da + h, a), Q(X - w, da, a)); M.ink(C.cope, S.plain, 0.05).quad(Q(X - w - 0.05, da + h, a), Q(X - w - 0.05, db + h, b), Q(X + w + 0.05, db + h, b), Q(X + w + 0.05, da + h, a)); if (Math.abs(m) < 9.3) { M.sol(X, m > 0 ? (db + da) / 2 + h / 2 : (da + db) / 2 + h / 2, m, w, h / 2, (b - a) / 2, 0, false).floor(X, (lx, lz) => lerp(da, db, (lz + (b - a) / 2) / (b - a)) + h, m, 0.22, (b - a) / 2, 0, true); } }
    const top = Math.min(da, db) - 0.05, bot = in_ ? Math.max(...lo) : -3.8; if (top > bot + 0.1) M.sol(0, (top + bot) / 2, m, hw, (top - bot) / 2, (b - a) / 2, 0, false);
  }
  M.floor(0, (lx, lz) => deck(clamp(lz, -L, L)), 0, hw, L);
  for (const s of [-1, 1]) { M.ink(C.dark, S.stone).quad([-s * hw, -3.8, s * r], [s * hw, -3.8, s * r], [s * hw, sp, s * r], [-s * hw, sp, s * r], 0.6, 0.6, 0.8, 0.8); for (const k of [-1, 1]) M.ink(C.stone, S.plain).box(k * (hw - 0.16), TOP + 0.5, s * (L - 0.3), 0.28, 0.6, 0.28).post(k * (hw - 0.16), TOP - 0.1, s * (L - 0.3), 0.3, 1.2).ink(C.cope).box(k * (hw - 0.16), TOP + 1.14, s * (L - 0.3), 0.34, 0.07, 0.34); }
}
/* a plank bridge on posts; and one whose planks lift, hung by chains from two beams on a frame at the water's edge */
function timber(M, R, kind) {
  const hw = 1.5, y = TOP + 0.62, up = (z) => { const a = Math.abs(z); return a < 8 ? y : lerp(y, TOP, clamp((a - 8) / 2.2, 0, 1)); }, lift = kind === 'lift', g = 0xa08a68;
  for (let z = -10.2; z < 10.2; z += 0.34) { const a = up(z), b = up(z + 0.32); M.ink(pick(R, [g, 0x94805f, 0xab9672, 0x8a7656]), S.wood, 0.08).quad([-hw, a, z], [-hw, b, z + 0.32], [hw, b, z + 0.32], [hw, a, z], 1, 1, 1, 1).quad([hw, b - 0.12, z + 0.32], [-hw, b - 0.12, z + 0.32], [-hw, a - 0.12, z], [hw, a - 0.12, z], 0.6, 0.6, 0.6, 0.6).quad([hw, a - 0.12, z], [hw, a, z], [hw, b, z + 0.32], [hw, b - 0.12, z + 0.32], 0.8, 0.8, 0.8, 0.8).quad([-hw, b - 0.12, z + 0.32], [-hw, b, z + 0.32], [-hw, a, z], [-hw, a - 0.12, z], 0.8, 0.8, 0.8, 0.8); }
  M.ink(C.wood2, S.wood, 0.06); for (const s of [-1, 1]) M.box(s * (hw - 0.2), y - 0.3, 0, 0.12, 0.17, 8.1); M.floor(0, (lx, lz) => up(lz), 0, hw, 10.2).sol(0, y - 0.26, 0, hw, 0.2, 8, 0, false);
  if (!lift) for (const z of [-3.4, 3.4]) for (const s of [-1, 1]) { M.ink(C.dkwood, S.wood, 0.1).drum(s * (hw - 0.15), -3.8, z, 0.19, 0.16, y + 3.6, 7).post(s * (hw - 0.15), -3.8, z, 0.19, y + 3.5); M.ink(C.weed, S.plain, 0.1).drum(s * (hw - 0.15), -0.4, z, 0.21, 0.2, 0.6, 7, false); }
  if (!lift) for (const z of [-3.4, 3.4]) M.ink(C.wood2, S.wood).box(0, y - 0.55, z, hw, 0.13, 0.13).bar([-hw + 0.1, 0.5, z], [hw - 0.1, y - 0.6, z], 0.07);
  /* rails */
  for (const s of [-1, 1]) { M.ink(C.wood, S.wood, 0.08); for (let z = -8; z <= 8.01; z += 2) M.box(s * (hw - 0.05), y + 0.45, z, 0.055, 0.5, 0.055); M.box(s * (hw - 0.05), y + 0.95, 0, 0.07, 0.05, 8.1).box(s * (hw - 0.05), y + 0.5, 0, 0.03, 0.045, 8.05); M.sol(s * (hw - 0.05), y + 0.5, 0, 0.07, 0.5, 8.1, 0, 'high', true); }
  if (lift) {
    const z = 8.5, h = 6.6, by = TOP + h; M.ink(0x8a3f30, S.wood, 0.06); for (const s of [-1, 1]) { const x = s * (hw + 0.28); M.box(x, TOP + h / 2, z, 0.17, h / 2, 0.17).post(x, TOP, z, 0.2, h); M.bar([x, TOP, z + 2.2], [x, TOP + 3.6, z + 0.1], 0.09);
      M.box(s * 1.25, by + 0.32, 4.4, 0.13, 0.17, 8.4).floor(s * 1.25, by + 0.49, 4.4, 0.26, 8.4, 0, true); M.ink(C.iron).rope([s * 1.25, by + 0.2, -3.6], [s * (hw - 0.1), y, -3.8], 0.03).ink(0x8a3f30, S.wood, 0.06); }
    M.box(0, by + 0.05, z, hw + 0.7, 0.16, 0.2).box(0, by + 0.32, -3.8, 1.5, 0.12, 0.13).box(0, by + 0.32, 12.2, 1.6, 0.4, 0.55).sol(0, by + 0.32, 12.2, 1.6, 0.4, 0.55, 0, 'high').floor(0, by + 0.5, 4.4, 0.35, 0.3, 0, true);
  }
}

/* ---------------- the vault ---------------- */
export function vault(M) {
  const R = rng('coast:basins:vault'), k = 9, cx = V.mx, r = (V.x1 - V.x0) / 2, rise = V.crown - V.spring, z0 = V.z0, z1 = 199.7, c = (i) => { const t = P - (i / k) * P; return [cx + Math.cos(t) * r, V.spring + Math.sin(t) * rise]; }; M.at(0, 0, 0);
  /* the lid, which is the lane over it */
  M.ink(C.pave, S.stone, 0.05); for (let x = 572; x < 588; x += 2) for (let z = 185; z < 198; z += 2) M.quad([x, TOP, z], [x, TOP, z + 2], [x + 2, TOP, z + 2], [x + 2, TOP, z]); M.floor(580, TOP, 193, 8.1, 8.1).sol(580, 2.84, 194.4, 6.1, 0.2, 6.4, 0, false);
  for (let i = 0; i < k; i++) { const a = c(i), b = c(i + 1); for (let z = z0; z < z1 - 0.01; z += (z1 - z0) / 5) { const q = z + (z1 - z0) / 5; M.ink(C.dark, S.stone, 0.12).quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], q], [a[0], a[1], q], 0.8, 0.8, 0.8, 0.8); } for (const [z, f] of [[z0, 1], [z1, -1]]) { if (f < 0) continue; M.quad([a[0], V.spring, z], [b[0], V.spring, z], [b[0], b[1], z], [a[0], a[1], z], 0.7, 0.7, 0.7, 0.7); } }
  for (const [x, s] of [[V.x0, 1], [V.x1, -1]]) { const f = (ya, yb) => (s > 0 ? M.quad([x, ya, z1], [x, ya, z0], [x, yb, z0], [x, yb, z1]) : M.quad([x, ya, z0], [x, ya, z1], [x, yb, z1], [x, yb, z0])); M.ink(C.wet, S.stone, 0.1); f(-3.6, 0.3); M.ink(C.dark, S.stone, 0.08); f(0.3, V.spring); M.sol(x - s * 1.2, 0, 194.5, 1.2, 3.4, 5.6, 0, false); }
  M.ink(C.dark, S.stone, 0.08).quad([V.x0, -3.6, z0], [V.x1, -3.6, z0], [V.x1, V.spring, z0], [V.x0, V.spring, z0], 0.7, 0.7, 0.7, 0.7).sol(580, 0, z0 - 1, 5, 3, 1, 0, false);
  /* the passage in from the canal, and the inside of the wall each side of it */
  const h = V.half, y = V.high; M.ink(C.dark, S.stone, 0.08).quad([cx - h, -3.6, 202], [cx - h, -3.6, z1], [cx - h, y, z1], [cx - h, y, 202], 0.8, 0.6, 0.6, 0.8).quad([cx + h, -3.6, z1], [cx + h, -3.6, 202], [cx + h, y, 202], [cx + h, y, z1], 0.6, 0.8, 0.8, 0.6).quad([cx - h, y, 202], [cx - h, y, z1], [cx + h, y, z1], [cx + h, y, 202], 0.6, 0.6, 0.6, 0.6);
  M.quad([cx - h, -3.6, z1], [V.x0, -3.6, z1], [V.x0, V.spring, z1], [cx - h, V.spring, z1], 0.7, 0.7, 0.7, 0.7).quad([V.x1, -3.6, z1], [cx + h, -3.6, z1], [cx + h, V.spring, z1], [V.x1, V.spring, z1], 0.7, 0.7, 0.7, 0.7);
  for (let i = 0; i < k; i++) { const a = c(i), b = c(i + 1), ya = Math.abs((a[0] + b[0]) / 2 - cx) < h ? y : V.spring; M.quad([b[0], ya, z1], [a[0], ya, z1], [a[0], Math.max(ya, a[1]), z1], [b[0], Math.max(ya, b[1]), z1], 0.7, 0.7, 0.7, 0.7); }
  /* the ledge, and the steps up to it out of the water */
  const L0 = V.ledge, lz = V.lz; M.ink(C.stone, S.slab, 0.08).blk(580, (L0 - 3.6) / 2, (z0 + lz) / 2, r, (L0 + 3.6) / 2, (lz - z0) / 2);
  for (let i = 0; i < 9; i++) M.ink(i > 3 ? C.wet : C.stone, S.stone, 0.06).box(577.6, (L0 - 0.23 * (i + 1) - 3.6) / 2, lz + 0.34 * (i + 0.5), 1.2, (L0 - 0.23 * (i + 1) + 3.6) / 2, 0.17, 0, 0.7, 2); M.floor(577.6, (lx, z) => lerp(L0, L0 - 2.07, clamp((z + 1.53) / 3.06, 0, 1)), lz + 1.53, 1.2, 1.53);
}
