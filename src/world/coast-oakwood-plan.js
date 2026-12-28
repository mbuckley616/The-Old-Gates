/* Piece 15's numbers (Session 3728): where everything in the oak wood stands, asked by the files that build it. World
   coordinates; no height is asked here but the land's own rule (`own`, coast-plan.js), which needs nothing loaded. Every
   number is a first guess and every name a draft */
import { TOWER as T0, ROADS, own } from './coast-plan.js';
import { hash2, lerp, sat, smooth, fbm } from '../core/util.js';

/* the hollow tower: `a0` is the bearing of its door (x = cos, z = sin), toward the end of the wood's road; `F` the heights
   of its floors over its foot, each a leap over the last; a floor's hole is on the other side of the tower from the hole
   under it, so that no one leap goes past a floor. `ro`: the wall's outer radius at the foot and at `top`; `th` its thickness */
export const TOWER = { x: T0.x, z: T0.z, y: 58.9, a0: -0.305, ro: [8, 7], th: [1.5, 1.05], top: 42, cone: 9, seg: 32, F: [0.2, 10, 20.3, 30.3, 40], hole: 0.86, eye: 1.5 };
export const holeAt = (k) => TOWER.a0 + 1.35 + (k % 2 ? Math.PI : 0);
export const towerAt = (a, r) => [TOWER.x + Math.cos(a) * r, TOWER.z + Math.sin(a) * r];

/* the stream: out of a spring under the tower's hill, down through the wood, and lost in a pool among stones */
export const STREAM = [[-372, 730], [-352, 722], [-326, 706], [-300, 700], [-262, 708], [-222, 718], [-182, 708], [-142, 718], [-104, 734], [-66, 752], [-34, 772], [-4, 792], [18, 800]];
export const POOL = { x: 22, z: 802, r: 9 };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
export const pathD = (P, x, z) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, seg(x, z, P[i - 1], P[i])[0]); return d; };
/* its line every two metres, wandering, with the level of the water there: a little under the lowest ground beside it, and never uphill */
export const COURSE = (() => {
  const out = []; let y = 1e9, run = 0;
  for (let i = 1; i < STREAM.length; i++) { const a = STREAM[i - 1], b = STREAM[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2);
    for (let j = 0; j < n; j++) { const t = j / n, w = fbm(run * 0.05, 3.1, 2, 372) * 7 * Math.min(1, run / 20), x = lerp(a[0], b[0], t) - (b[1] - a[1]) / l * w, z = lerp(a[1], b[1], t) + (b[0] - a[0]) / l * w; run += 2; y = Math.min(y - 0.012, own(x, z) - 0.55); out.push({ x, z, y }); } }
  out.push({ x: POOL.x, z: POOL.z, y: Math.min(y - 0.05, own(POOL.x, POOL.z) - 0.8) }); return out;
})();
POOL.y = COURSE[COURSE.length - 1].y;

/* the clearings, `r` across the open ground. `at` faces: the yaw of what is built there */
export const BURN = { x: -150, z: 806, r: 17, y: own(-150, 806) }, OLDBURN = { x: -238, z: 606, r: 13, y: own(-238, 606) };
export const WALLOWS = [{ x: -86, z: 772, r: 5.5 }, { x: -302, z: 846, r: 6.5 }, { x: -60, z: 640, r: 4.5 }];
export const DEN = { x: -196, z: 944, r: 15 };
/* fallen trunks one can walk on: [x, z] of the root's end and of the tip's, and the trunk's radius at each */
export const LOGS = [
  { id: 'ford', a: [-221, 727], b: [-226, 707], r: [0.85, 0.5] },     // over the stream
  { id: 'den', a: [-204, 953], b: [-188, 934], r: [1.25, 0.6] },       // the greatest, whose roots the bear lies under
  { id: 'north', a: [-120, 660], b: [-104, 668], r: [0.8, 0.45] },
  { id: 'south', a: [-316, 940], b: [-300, 946], r: [0.9, 0.5] },
  { id: 'pool', a: [2, 812], b: [14, 797], r: [0.7, 0.4] },
];
/* the ways through it, trodden by the burners, the pigs and whoever still comes to look at the tower */
export const WAYS = [
  [[-330, 690], [-352, 700], [-376, 704], [-391, 709]],
  [[-190, 640], [-214, 622], [-238, 610]],
  [[-250, 664], [-236, 690], [-224, 726], [-190, 770], [-160, 798]],
  [[-150, 812], [-166, 860], [-186, 906], [-196, 934]],
  [[-140, 800], [-110, 784], [-88, 774]],
  [[-196, 950], [-204, 980], [-214, 1012]],
];
export const PACKS = [
  { id: 'cg-oak-boars', kind: 'boar', n: 3, route: [[-86, 760], [-52, 706], [-112, 690]] },
  { id: 'cg-oak-west', kind: 'boar', n: 2, route: [[-300, 832], [-262, 790], [-330, 800]] },
  { id: 'cg-oak-bear', kind: 'bear', n: 1, route: [[-196, 930], [-246, 900], [-270, 960]] },
];

/* ---------------- the land ---------------- */
/* the stream's bed, read once onto a grid (the rule that asks is asked half a million times): how far down, and how much of it */
const B = { x0: -384, z0: 688, nx: 220, nz: 72, s: 2 }, BED = new Float32Array(B.nx * B.nz).fill(0), LOW = new Float32Array(B.nx * B.nz);
for (const c of COURSE) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
  const gx = Math.round((c.x - B.x0) / B.s) + i, gz = Math.round((c.z - B.z0) / B.s) + j; if (gx < 0 || gz < 0 || gx >= B.nx || gz >= B.nz) continue;
  const d = Math.hypot(B.x0 + gx * B.s - c.x, B.z0 + gz * B.s - c.z), end = c === COURSE[COURSE.length - 1], k = end ? smooth(POOL.r - 1, POOL.r - 5, d) : smooth(5.4, 1.1, d), o = gz * B.nx + gx;
  if (k > BED[o]) { BED[o] = k; LOW[o] = c.y - (end ? 0.75 : 0.42); }
}
function bed(x, z, h) { const i = Math.round((x - B.x0) / B.s), j = Math.round((z - B.z0) / B.s); if (i < 0 || j < 0 || i >= B.nx || j >= B.nz) return h; const o = j * B.nx + i, k = BED[o]; return k > 0 ? Math.min(h, lerp(h, LOW[o], k)) : h; }
const pad = (c, r0, r1, y) => (x, z, h) => lerp(y, h, smooth(r0, r1, Math.hypot(x - c.x, z - c.z)));
const dip = (c, deep) => (x, z, h) => h - deep * smooth(c.r, c.r * 0.35, Math.hypot(x - c.x, z - c.z));
const about = (c, r) => [c.x - r, c.x + r, c.z - r, c.z + r];
export const LAND = [
  { box: [B.x0, B.x0 + B.nx * B.s, B.z0, B.z0 + B.nz * B.s], y: bed },
  { box: about(TOWER, 25), y: pad(TOWER, 11, 25, TOWER.y) },
  { box: about(BURN, 24), y: pad(BURN, 12, 24, BURN.y) }, { box: about(OLDBURN, 20), y: pad(OLDBURN, 8, 20, OLDBURN.y) },
  ...WALLOWS.map((w) => ({ box: about(w, w.r + 1), y: dip(w, 0.55) })),
];

/* ---------------- where a tree may stand ---------------- */
/* the wood's outline: its own oaks stand in it, and the region's common trees keep out of it */
export const WOOD = [[-432, 1012], [-434, 600], [-404, 560], [-352, 588], [-300, 566], [-236, 574], [-170, 560], [-116, 584], [-66, 590], [-34, 632], [10, 660], [34, 716], [46, 780], [30, 850], [44, 920], [30, 1012]];
/* from the road's last bend the wood stands back on both sides, so that the tower is seen whole over it from there on */
const AVENUE = [[-262, 664], [-330, 690], [-352, 700], [-391, 709]];
const roadD = (x, z) => pathD(ROADS.park, x, z);
/* how near (x, z) is to something that wants no trunk: under 0, none may stand */
export function free(x, z) {
  let d = 1e9; for (const q of ROUND) d = less(d, x - q[0], z - q[1], q[2], q[3]);
  for (const [w, k] of LINES) d = by(w, k, x, z, d);
  if (d < 4) return d;
  for (const c of COURSE) d = less(d, x - c.x, z - c.z, 4);
  for (const l of LOGS) d = Math.min(d, seg(x, z, l.a, l.b)[0] - 2.5);
  for (const w of BEATS) d = by(w, 3.4, x, z, d);
  return d;
}
/* (`free` is asked for every fern and every oak that might stand, and is the least of a hundred distances. The least so far, and one more, k short
   (and `more` after it, so that it rounds as it did) of (dx, dz)'s length: the root is taken only of one that may be less, by its square, a hair wide; Session 3771) */
function less(d, dx, dz, k, more = 0) { const m = d + k + more; return m <= 0 || dx * dx + dz * dz > m * m * 1.000000001 ? d : Math.min(d, Math.hypot(dx, dz) - k - more); }
function by(P, k, x, z, d) { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); d = less(d, x - a[0] - dx * t, z - a[1] - dz * t, k); } return d; }
const ROUND = [[TOWER.x, TOWER.z, 27, 0], [BURN.x, BURN.z, BURN.r, 0], [OLDBURN.x, OLDBURN.z, OLDBURN.r, 0], [DEN.x, DEN.z, DEN.r, 0], ...[POOL, ...WALLOWS].map((w) => [w.x, w.z, w.r, 3])], LINES = [[ROADS.park, 6], ...WAYS.map((w) => [w, 3]), [AVENUE, 15]], BEATS = PACKS.map((p) => [...p.route, p.route[0]]);
/* the oaks: old ones, wide apart, and young ones where the light gets in between */
export function* oaks(inWood, okay) {
  const out = [];
  const lay = function* (cell, salt, big) { for (let j = Math.floor(556 / cell); j * cell < 1012; j++) for (let i = (j & 7 || (yield), Math.floor(-434 / cell)); i * cell < 50; i++) {
    const x = (i + 0.15 + 0.7 * hash2(i, j, salt)) * cell, z = (j + 0.15 + 0.7 * hash2(i, j, salt + 1)) * cell; if (!inWood(x, z) || z > 1010) continue;
    const open = fbm(x * 0.011, z * 0.011, 2, 377); if (hash2(i, j, salt + 2) > (big ? 0.93 : 0.4) - Math.max(0, open) * (big ? 0.9 : 0.2)) continue;
    const s = big ? 0.85 + 0.45 * hash2(i, j, salt + 3) : 0.38 + 0.22 * hash2(i, j, salt + 3); if (free(x, z) < s * 1.4 || !okay(x, z)) continue;
    let near = false; for (const o of out) if (Math.hypot(o.x - x, o.z - z) < (big ? 10.5 : 4 + o.s * 5)) { near = true; break; } if (near) continue;
    out.push({ x, z, s, v: Math.floor(hash2(i, j, salt + 4) * 3), rot: hash2(i, j, salt + 5) * 6.283, tint: hash2(i, j, salt + 6), big });
  } };
  yield* lay(17.5, 3728, true); yield; yield* lay(12, 3828, false); return out;
}
