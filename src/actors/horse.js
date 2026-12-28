/* global THREE */
// A horse (Session 3485; backlog 4.5, and the Deepwood's story: "One horse in nine coats", docs/story/the-deepwood-road.md).
// Tonight it is a body that lives, and nothing more: nobody's enemy and nobody's prey. It is not a foe (it is in no
// list a blade, an arrow, a lock or a pack reads), it cannot be ridden or talked to, and nothing about it is saved.
//   the body   1.6 m at the withers and 2.4 m from nose to tail, on bones of its own: a long head on an arched neck,
//              high withers, a deep chest and barrel, a round croup, slim legs whose knees fold back and whose hocks
//              point back, pasterns and hooves, a mane that lies down one side of the neck, a forelock, a tail that
//              hangs to the hocks. `buildHorse({ coat, seed, tack })`.
//   the coats  nine (`COATS`), painted corner by corner: bay, chestnut, black, dapple grey, dun, piebald, roan, a
//              white-faced bay and a dark brown. The seed gives each its own socks and its star, stripe, blaze or snip,
//              its size and the side its mane falls, so nine in a row are nine horses.
//   the tack   a saddle on its cloth, a girth, stirrups, a bridle and reins: a second skin on the same bones
//              (`rig.tack`), shown or not.
//   alive      `HorseAnim`: it stands and shifts its weight, rests a hind leg on its toe, swishes its tail, flicks an
//              ear, breathes, turns its head to whoever it watches, lowers its head and crops the grass, and goes at a
//              walk (four beats: near hind, near fore, off hind, off fore), a trot (two: the diagonals) and a canter
//              (three: a hind, a diagonal, the leading fore, and a moment in the air), each footfall heard.
//   the mind   `Horse`: it keeps to a shape it is given (a paddock, a stall: `{ box }`, `{ circle }` or `{ pts }`) and
//              is held inside it. Left alone it grazes, walks its fence or comes to look at you, by its `habit`; in a
//              shape too small to walk in it is a horse in a stall. It shies a step from a drawn weapon.
// How another module puts one in a stall is at `Horses.add`, below. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { tuft, lay, shade, norm } from './bear.js';
import { Zones } from '../world/collide.js';
import { clamp, damp, dampAngle, angDelta, sat, smooth, rng, fbm, vnoise, lerp, TAU, drain } from '../core/util.js';

// ---- the bones: [name, parent, x, y, z] as it stands, facing -z. A leg is `f` or `h`, `l` or `r`, then U (the
// shoulder or the thigh), M (the hind leg's gaskin, stifle to hock), L (the cannon) and P (the pastern and the hoof)
const LX = 0.2, HX = 0.205, THICK = 1.2;   /* how far from the middle the fore and the hind legs stand, and how stout they are */
const leg = (s, x) => [
  ['f' + s + 'U', 'chest', x * LX, 1.3, -0.52], ['f' + s + 'L', 'f' + s + 'U', x * LX, 0.55, -0.56], ['f' + s + 'P', 'f' + s + 'L', x * LX, 0.17, -0.555],
  ['h' + s + 'U', 'hips', x * HX, 1.27, 0.55], ['h' + s + 'M', 'h' + s + 'U', x * HX, 0.98, 0.45], ['h' + s + 'L', 'h' + s + 'M', x * HX, 0.63, 0.73], ['h' + s + 'P', 'h' + s + 'L', x * HX, 0.19, 0.7],
];
export const HORSE_BONES = [
  ['hips', null, 0, 1.25, 0.5], ['spine', 'hips', 0, 1.22, 0.05], ['chest', 'spine', 0, 1.22, -0.45],
  ['neck1', 'chest', 0, 1.3, -0.68], ['neck2', 'neck1', 0, 1.62, -0.98], ['head', 'neck2', 0, 1.9, -1.2], ['jaw', 'head', 0, 1.78, -1.26],
  ['earL', 'head', 0.07, 2.0, -1.2], ['earR', 'head', -0.07, 2.0, -1.2],
  ['tail1', 'hips', 0, 1.5, 0.82], ['tail2', 'tail1', 0, 1.26, 0.99], ['tail3', 'tail2', 0, 0.92, 1.01],
  ...leg('l', 1), ...leg('r', -1),
];
/* how tall it stands and how long it is, for whoever builds a stall round one */
export const HORSE = { withers: 1.6, long: 2.4, wide: 0.6, radius: 0.5, walk: 1.6, trot: 3.6, canter: 6.6, heed: 11, shy: 4.6 };

// ---- the coats. `body` the coat, `under` the belly and the inside of the legs, `pts` the points (the lower legs),
// `mane` and `tail`, `nose` the muzzle; and what makes a coat its own: `dapple`, `patch`, `roan`, `stripe` (a dun's
// line down the back and bars on the legs), `bald` (a white face and four stockings whatever the seed says)
const WHITE = 0xe9e4d8, PINK = 0xb99a8e, HOOF = 0x2a2420, HOOF_PALE = 0xb3a58c;
export const COATS = {
  bay: { name: 'bay', body: 0x5c2f1b, under: 0x6a3a22, pts: 0x17120f, mane: 0x120e0c, tail: 0x120e0c, nose: 0x2a1c17 },
  chestnut: { name: 'chestnut', body: 0x77411f, under: 0x844d28, pts: 0x6c3a1c, mane: 0xa9793f, tail: 0xa5713a, nose: 0x563322 },
  black: { name: 'black', body: 0x1d1a19, under: 0x26211f, pts: 0x121010, mane: 0x0c0b0b, tail: 0x0c0b0b, nose: 0x161313 },
  grey: { name: 'dapple grey', body: 0x565b61, under: 0x8e9294, pts: 0x34373b, mane: 0xb9bab6, tail: 0xb2b3b0, nose: 0x2a2827, dapple: 0xa9adae },
  dun: { name: 'dun', body: 0x937649, under: 0xa2875a, pts: 0x1e1813, mane: 0x1a1512, tail: 0x1a1512, nose: 0x2c241d, stripe: 0x4a3a26 },
  piebald: { name: 'piebald', body: 0x1c1918, under: 0x1c1918, pts: 0x1c1918, mane: 0x121010, tail: 0xe2ddd0, nose: 0x1c1817, patch: WHITE },
  roan: { name: 'roan', body: 0x7a4732, under: 0x8a5a44, pts: 0x3a1f17, mane: 0x2a1712, tail: 0x2a1712, nose: 0x3a2019, roan: 0xd6cdc6, head: 0x5a2c1e },
  whiteface: { name: 'white-faced bay', body: 0x66361e, under: 0x744226, pts: 0x17120f, mane: 0x120e0c, tail: 0x120e0c, nose: 0x2a1c17, bald: true },
  brown: { name: 'dark brown', body: 0x2e1e17, under: 0x4e3524, pts: 0x14100e, mane: 0x100d0c, tail: 0x100d0c, nose: 0x6e5036 },
};
export const COAT_IDS = Object.keys(COATS);
/* a coat by a seed, for a stable that wants one of the nine by its horse's id */
export const coatOf = (seed) => COAT_IDS[Math.floor(rng('horse-coat:' + seed)() * COAT_IDS.length) % COAT_IDS.length];

// ---- the hull: rings swept into a skin, as rig.js's `tube`, with a curve through the rings (so a few make a round
// body) and each corner's colour asked of the coat. A ring: { p, ru, rv, rvF (the radius on v's far side), w }
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function blendW(wa, wb, t) {
  const m = new Map(); for (let i = 0; i < wa.length; i += 2) m.set(wa[i], (m.get(wa[i]) || 0) + wa[i + 1] * (1 - t)); for (let i = 0; i < wb.length; i += 2) m.set(wb[i], (m.get(wb[i]) || 0) + wb[i + 1] * t);
  const out = []; for (const [k, v] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 4)) if (v > 0.01) out.push(k, v); return out;
}
export function finer(rings, sub) {
  if (sub < 2) return rings.map((r) => ({ ...r, rvF: r.rvF === undefined ? r.rv : r.rvF }));
  const out = [], n = rings.length, R = (i) => rings[clamp(i, 0, n - 1)], F = (r) => (r.rvF === undefined ? r.rv : r.rvF);
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) {
    const t = k / sub, a = R(i - 1), b = R(i), c = R(i + 1), d = R(i + 2), lo = Math.min(b.ru, c.ru) * 0.9, lv = Math.min(b.rv, c.rv) * 0.9, lf = Math.min(F(b), F(c)) * 0.9;
    out.push({ p: [0, 1, 2].map((j) => cr(a.p[j], b.p[j], c.p[j], d.p[j], t)), ru: Math.max(lo, cr(a.ru, b.ru, c.ru, d.ru, t)), rv: Math.max(lv, cr(a.rv, b.rv, c.rv, d.rv, t)), rvF: Math.max(lf, cr(F(a), F(b), F(c), F(d), t)), w: blendW(b.w, c.w, t), k: (b.k || 0) + ((c.k || 0) - (b.k || 0)) * t, part: b.part });
  }
  const e = rings[n - 1]; out.push({ ...e, rvF: F(e), k: e.k || 0 }); return out;
}
/* o: u, v (the ring's two axes), seg, sub, col(x, y, z, ring, cos, sin) → hex, w(ring, cos, sin) if the weights turn about it */
export function hull(B, rings0, o) {
  const u = o.u || [1, 0, 0], v = o.v || [0, 1, 0], seg = o.seg || 10, rings = finer(rings0, o.sub || 1), first = [];
  const a = rings[0].p, b = rings[rings.length - 1].p, cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
  const flip = cx * (b[0] - a[0]) + cy * (b[1] - a[1]) + cz * (b[2] - a[2]) < 0;
  rings.forEach((r, ri) => {
    first.push(B.pos.length / 3);
    for (let k = 0; k < seg; k++) {
      const th = (k / seg) * TAU, c = Math.cos(th), s = Math.sin(th), rv = s < 0 ? r.rvF : r.rv;
      const x = r.p[0] + u[0] * c * r.ru + v[0] * s * rv, y = r.p[1] + u[1] * c * r.ru + v[1] * s * rv, z = r.p[2] + u[2] * c * r.ru + v[2] * s * rv;
      B.vert(x, y, z, o.col(x, y, z, r, c, s), o.w ? o.w(r, c, s) : r.w);
    }
    if (ri > 0) { const p0 = first[ri - 1], p1 = first[ri]; for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, A = p0 + k, Bq = p0 + k1, C = p1 + k, D = p1 + k1; if (flip) B.ind.push(A, C, Bq, Bq, C, D); else B.ind.push(A, Bq, C, Bq, D, C); } }
  });
  const cap = (ri, rev) => { const r = rings[ri], c = B.vert(r.p[0], r.p[1], r.p[2], o.col(r.p[0], r.p[1], r.p[2], r, 0, 0), o.w ? o.w(r, 0, 0) : r.w), p = first[ri]; for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; if (rev) B.ind.push(c, p + k1, p + k); else B.ind.push(c, p + k, p + k1); } };
  if (o.cap !== false) { cap(0, !flip); cap(rings.length - 1, flip); }
  return rings;
}

// ---- the shape. The trunk runs along z, rump to breast; `rv` is over the middle and `rvF` under it
const TRUNK = [
  { p: [0, 1.26, 0.85], ru: 0.07, rv: 0.11, rvF: 0.13, w: ['hips', 1] },
  { p: [0, 1.25, 0.79], ru: 0.225, rv: 0.275, rvF: 0.27, w: ['hips', 1] },
  { p: [0, 1.23, 0.66], ru: 0.29, rv: 0.36, rvF: 0.3, w: ['hips', 1] },
  { p: [0, 1.22, 0.47], ru: 0.315, rv: 0.385, rvF: 0.3, w: ['hips', 1] },
  { p: [0, 1.2, 0.25], ru: 0.315, rv: 0.352, rvF: 0.34, w: ['hips', 0.55, 'spine', 0.45] },
  { p: [0, 1.19, 0], ru: 0.33, rv: 0.335, rvF: 0.39, w: ['spine', 1] },
  { p: [0, 1.19, -0.24], ru: 0.33, rv: 0.35, rvF: 0.415, w: ['spine', 0.5, 'chest', 0.5] },
  { p: [0, 1.2, -0.44], ru: 0.31, rv: 0.4, rvF: 0.42, w: ['chest', 1] },
  { p: [0, 1.21, -0.6], ru: 0.285, rv: 0.36, rvF: 0.38, w: ['chest', 1] },
  { p: [0, 1.22, -0.73], ru: 0.24, rv: 0.26, rvF: 0.3, w: ['chest', 1] },
  { p: [0, 1.22, -0.805], ru: 0.12, rv: 0.14, rvF: 0.17, w: ['chest', 1] },
];
/* the neck: up and forward out of the shoulders, arched along its crest. v is toward the crest, so `rv` is the crest
   and `rvF` the throat; `k` is how far up the neck a ring is, 0 at the withers and 1 at the poll */
const NECK_V = norm([0, 0.68, 0.735]);
const NECK = [
  { p: [0, 1.2, -0.56], ru: 0.215, rv: 0.42, rvF: 0.34, w: ['chest', 1], k: 0 },
  { p: [0, 1.33, -0.73], ru: 0.19, rv: 0.34, rvF: 0.31, w: ['chest', 0.5, 'neck1', 0.5], k: 0.2 },
  { p: [0, 1.47, -0.87], ru: 0.155, rv: 0.275, rvF: 0.26, w: ['neck1', 1], k: 0.42 },
  { p: [0, 1.62, -1.0], ru: 0.13, rv: 0.225, rvF: 0.21, w: ['neck1', 0.45, 'neck2', 0.55], k: 0.64 },
  { p: [0, 1.76, -1.11], ru: 0.115, rv: 0.185, rvF: 0.175, w: ['neck2', 1], k: 0.84 },
  { p: [0, 1.87, -1.195], ru: 0.105, rv: 0.15, rvF: 0.155, w: ['neck2', 0.4, 'head', 0.6], k: 1 },
];
/* the head: from the poll down and forward to the muzzle. v is toward the face's front (the forehead and the nose),
   so `rv` is the face and `rvF` the jaw's side; `k` runs 0 at the poll to 1 at the lips */
const HEAD_D = norm([0, -0.848, -0.53]), HEAD_V = norm([0, 0.53, -0.848]), POLL = [0, 1.925, -1.215], HEAD_L = 0.66;
const hp = (t, f = 0, x = 0) => [x, POLL[1] + HEAD_D[1] * t + HEAD_V[1] * f, POLL[2] + HEAD_D[2] * t + HEAD_V[2] * f];
const HEAD = [
  { t: -0.04, f: -0.03, ru: 0.065, rv: 0.05, rvF: 0.08 },
  { t: 0.05, f: -0.015, ru: 0.108, rv: 0.09, rvF: 0.14 },
  { t: 0.17, f: -0.01, ru: 0.12, rv: 0.092, rvF: 0.175 },
  { t: 0.3, f: -0.005, ru: 0.1, rv: 0.082, rvF: 0.14 },
  { t: 0.43, f: 0, ru: 0.076, rv: 0.072, rvF: 0.1 },
  { t: 0.54, f: 0, ru: 0.07, rv: 0.068, rvF: 0.086 },
  { t: 0.62, f: 0, ru: 0.072, rv: 0.064, rvF: 0.082 },
  { t: 0.66, f: -0.004, ru: 0.054, rv: 0.042, rvF: 0.058 },
].map((r) => ({ p: hp(r.t, r.f), ru: r.ru, rv: r.rv, rvF: r.rvF, w: ['head', 1], k: r.t / HEAD_L }));
/* a leg, top to bottom: [y, z, half its width, half its depth, bones]. The fore stands straight under the shoulder;
   the hind goes forward to the stifle, back to the hock, and down. Its top end is inside the croup, and must stay there: a corner
   of it stood out through the coat as a thin bright line (Session 3948) */
const FORE = (s) => { const U = 'f' + s + 'U', L = 'f' + s + 'L', P = 'f' + s + 'P'; return [
  [1.32, -0.52, 0.03, 0.17, ['chest', 0.65, U, 0.35]], [1.08, -0.54, 0.06, 0.16, ['chest', 0.25, U, 0.75]], [0.92, -0.55, 0.088, 0.135, [U, 1]], [0.74, -0.555, 0.068, 0.096, [U, 1]],
  [0.61, -0.557, 0.052, 0.06, [U, 1]], [0.55, -0.562, 0.057, 0.064, [U, 0.5, L, 0.5]], [0.49, -0.556, 0.043, 0.05, [L, 1]], [0.34, -0.552, 0.037, 0.044, [L, 1]],
  [0.22, -0.552, 0.036, 0.043, [L, 1]], [0.17, -0.556, 0.045, 0.052, [L, 0.5, P, 0.5]], [0.115, -0.58, 0.037, 0.042, [P, 1]], [0.075, -0.598, 0.047, 0.054, [P, 1]], [0, -0.614, 0.056, 0.066, [P, 1]]]; };
const HIND = (s) => { const U = 'h' + s + 'U', M = 'h' + s + 'M', L = 'h' + s + 'L', P = 'h' + s + 'P'; return [
  [1.3, 0.53, 0.03, 0.15, ['hips', 0.65, U, 0.35]], [1.12, 0.49, 0.07, 0.2, ['hips', 0.25, U, 0.75]], [0.98, 0.46, 0.098, 0.19, [U, 0.6, M, 0.4]], [0.85, 0.53, 0.086, 0.15, [M, 1]],
  [0.72, 0.645, 0.064, 0.1, [M, 1]], [0.63, 0.732, 0.053, 0.076, [M, 0.5, L, 0.5]], [0.56, 0.738, 0.044, 0.058, [L, 1]], [0.39, 0.722, 0.038, 0.046, [L, 1]],
  [0.24, 0.706, 0.037, 0.044, [L, 1]], [0.19, 0.702, 0.046, 0.052, [L, 0.5, P, 0.5]], [0.125, 0.678, 0.038, 0.042, [P, 1]], [0.075, 0.657, 0.047, 0.054, [P, 1]], [0, 0.641, 0.056, 0.066, [P, 1]]]; };

/* what the seed gives a horse of its own: the white on its face and legs, its size, the side its mane falls */
function marks(c, seed) {
  const R = rng('horse:' + seed), face = c.bald ? 'bald' : c.patch ? (R() < 0.5 ? 'blaze' : 'none') : ['none', 'none', 'star', 'star', 'stripe', 'blaze', 'blaze', 'snip'][Math.floor(R() * 8)];
  /* socks, by leg (near fore, off fore, near hind, off hind): how high the white comes, 0 for none */
  const socks = [0, 1, 2, 3].map((i) => (c.bald ? 0.5 + R() * 0.12 : c.patch ? (R() < 0.75 ? 0.62 : 0) : R() < (i > 1 ? 0.38 : 0.24) ? (R() < 0.55 ? 0.2 + R() * 0.06 : 0.42 + R() * 0.1) : 0));
  return { face, socks, size: 0.96 + R() * 0.08, side: R() < 0.5 ? 1 : -1, n: R() * 100, star: [0.02 * (R() - 0.5), 0.14 + R() * 0.05, 0.028 + R() * 0.02], snip: R() < 0.3, cloth: Math.floor(R() * 97) };
}
/* the coat at a corner. `part`: 'trunk', 'neck', 'head', 'leg'. Colours are mixed as numbers, r g b in 0..1 */
function painter(c, m) {
  const C = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], body = C(c.body), under = C(c.under), pts = C(c.pts), nose = C(c.nose), white = C(WHITE), pink = C(PINK);
  const lerp3 = (a, b, t) => { t = sat(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const hex = (a) => (Math.round(sat(a[0]) * 255) << 16) | (Math.round(sat(a[1]) * 255) << 8) | Math.round(sat(a[2]) * 255);
  /* a piebald's map: big soft patches over the body, read from round the barrel and along it so the back has no seam */
  const patchAt = (x, y, z) => { const a = Math.atan2(x, y - 1.2); return fbm(a * 0.62 + m.n, z * 1.15 + m.n * 0.37, 2, 71) + 0.1 * Math.sin(z * 2.2 + m.n) > 0.5; };
  return (part, x, y, z, r, cs, sn) => {
    let col = body;
    if (part === 'leg' && y < 1.02) {
      const i = r.leg, white0 = m.socks[i];
      /* the points come up to the knee and the hock, and fade into the coat above */
      col = lerp3(pts, body, smooth(0.5, 0.95, y));
      if (c.stripe && y > 0.5 && y < 0.9) col = lerp3(col, C(c.stripe), 0.55 * sat(Math.sin(y * 52) * 2 - 0.6) * smooth(0.9, 0.75, y));
      if (c.patch && y > 0.62 && patchAt(x, y, z)) col = white;
      if (c.roan) col = lerp3(col, C(c.roan), smooth(0.9, 1.15, y) * 0.5);
      if (white0 && y < white0 + 0.03 * Math.sin(Math.atan2(x - (x > 0 ? LX : -LX), z) * 3 + i)) col = white;
      if (y < 0.078) col = C(white0 ? HOOF_PALE : HOOF);
      return hex(col);
    }
    if (part === 'head') {
      const k = r.k, front = sn > 0.25, wide = Math.abs(cs);
      col = c.head ? C(c.head) : body;
      if (c.dapple) col = lerp3(col, C(c.dapple), 0.5);
      col = lerp3(col, nose, smooth(0.72, 0.95, k));
      if (c.patch && k < 0.5 && patchAt(x, y * 0.6 + 0.4, z)) col = white;
      /* the white on the face: a star between the eyes, a stripe down the nose, a blaze, a snip on the lip, or all of it */
      const f = m.face, nw = m.star[2] / Math.max(0.05, r.ru);
      if (f === 'bald' && sn > -0.35 && k > 0.06) col = k > 0.9 ? pink : white;
      else if (front) {
        if ((f === 'star' || f === 'stripe') && Math.hypot((k - (0.22 + m.star[1] * 0.3)) * 1.6, wide * 0.5) < 0.1 + m.star[2]) col = white;
        if (f === 'stripe' && k > 0.25 && k < 0.84 && wide < 0.34) col = white;
        if (f === 'blaze' && k > 0.12 && wide < 0.62 + 0.2 * Math.sin(k * 9 + m.n)) col = k > 0.9 ? pink : white;
        if ((f === 'snip' || m.snip) && f !== 'none' && k > 0.8 && wide < 0.5) col = pink;
      }
      return hex(col);
    }
    /* the trunk and the neck: the belly a shade paler, the top line a shade darker */
    const low = part !== 'neck' ? smooth(1.05, 0.86, y) : 0;
    col = lerp3(body, under, low * 0.8);
    if (part === 'trunk') col = lerp3(col, [col[0] * 0.86, col[1] * 0.86, col[2] * 0.86], smooth(1.45, 1.6, y) * 0.6);
    if (c.dapple) {
      /* dapples: pale rings on the grey, thickest over the barrel and the quarters; the neck and shoulders paler */
      const a = Math.atan2(x, y - 1.2), d = vnoise(a * 5.2 + m.n, z * 9.5, 31), d2 = vnoise(a * 2.3 + 7, z * 4.1 + m.n, 33);
      col = lerp3(col, C(c.dapple), sat((d - 0.45) * 3.4) * 0.8 + d2 * 0.12 + (part === 'neck' ? 0.22 * (r.k || 0) : 0));
    }
    if (c.roan) { const a = Math.atan2(x, y - 1.2); col = lerp3(col, C(c.roan), (part === 'neck' ? 0.5 * (1 - (r.k || 0)) : 0.62) * (0.55 + 0.45 * vnoise(a * 9 + m.n, z * 17, 5)) + 0.18 * (vnoise(a * 23, z * 41, 9) - 0.5)); }
    if (c.stripe && Math.abs(x) < 0.035 && y > 1.4) col = C(c.stripe);
    if (c.patch && patchAt(x, part === 'neck' ? y * 0.7 + 0.3 : y, z)) col = white;
    return hex(col);
  };
}

/* a triangle wound to face away from `ref`, a point inside what it is the skin of: one face a triangle, so the corners'
   light is the skin's own (wound both ways on the same corners, their light cancels to nothing) */
export function out3(B, a, b, c, ref) {
  const P = B.pos, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
  if ((uy * vz - uz * vy) * (ax - ref[0]) + (uz * vx - ux * vz) * (ay - ref[1]) + (ux * vy - uy * vx) * (az - ref[2]) >= 0) B.ind.push(a, b, c); else B.ind.push(a, c, b);
}
/* a band laid round a tube's rings between two places along it and two angles about it, a little proud of the skin:
   the saddle's cloth and flaps, the girth, the bridle's straps. `at(q)` gives the ring at q (0..1 of the span) */
export function band(B, at, th0, th1, lift, col, u, v, o = {}) {
  const na = o.na || 8, nq = o.nq || 4, base = B.pos.length / 3;
  for (let j = 0; j <= nq; j++) { const r = at(j / nq); for (let i = 0; i <= na; i++) {
    const th = th0 + (th1 - th0) * i / na, c = Math.cos(th), s = Math.sin(th), rv = (s < 0 ? r.rvF : r.rv) + lift, ru = r.ru + lift;
    B.vert(r.p[0] + u[0] * c * ru + v[0] * s * rv, r.p[1] + u[1] * c * ru + v[1] * s * rv, r.p[2] + u[2] * c * ru + v[2] * s * rv, typeof col === 'function' ? col(i / na, j / nq) : col, r.w);
  } }
  const ref = at(0.5).p; for (let j = 0; j < nq; j++) for (let i = 0; i < na; i++) { const A = base + j * (na + 1) + i, C = A + na + 1; out3(B, A, A + 1, C, ref); out3(B, A + 1, C + 1, C, ref); }
}
/* the ring of a tube at a place along one of its axes (the trunk by z, the head by t), between the rings it has */
export function ringAt(rings, key, x) {
  let i = 0; while (i < rings.length - 2 && (rings[i + 1][key] - x) * (rings[i + 1][key] - rings[0][key]) < 0) i++;
  const a = rings[i], b = rings[i + 1], t = sat((x - a[key]) / (b[key] - a[key] || 1));
  return { p: [0, 1, 2].map((j) => a.p[j] + (b.p[j] - a.p[j]) * t), ru: a.ru + (b.ru - a.ru) * t, rv: a.rv + (b.rv - a.rv) * t, rvF: a.rvF + (b.rvF - a.rvF) * t, w: t < 0.5 ? a.w : b.w };
}
/* a strap from a to b: a thin box of four sides */
export function strap(B, a, b, wid, col, wa, wb, n = 1) {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let s = [d[1] * 0 - d[2] * 1, d[2] * 0 - d[0] * 0, d[0] * 1 - d[1] * 0]; if (Math.hypot(...s) < 0.1) s = [1, 0, 0]; s = norm(s);
  const t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], base = B.pos.length / 3;
  for (let j = 0; j <= n; j++) { const q = j / n, p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * q), w = typeof wa === 'function' ? wa(q) : q < 0.5 ? wa : wb; for (const [e, f] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) B.vert(p[0] + (s[0] * e + t[0] * f * 0.5) * wid, p[1] + (s[1] * e + t[1] * f * 0.5) * wid, p[2] + (s[2] * e + t[2] * f * 0.5) * wid, col, w); }
  for (let j = 0; j < n; j++) { const ref = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * (j + 0.5) / n); for (let k = 0; k < 4; k++) { const A = base + j * 4 + k, Bq = base + j * 4 + (k + 1) % 4; out3(B, A, Bq, A + 4, ref); out3(B, Bq, Bq + 4, A + 4, ref); } }
}

const CLOTHS = [0x7a2f2a, 0x2f4a6a, 0x3f5a3a, 0x8a6a2a, 0x5a3a5a, 0x6a6258, 0x2f5a5a, 0x7a4a2a, 0x4a4a6a];
/* o: coat (a name of COATS, or one of its rows), seed (anything: the horse's id), tack (shown from the start).
   Returns the rig: root, mesh, bones, list, tris, tack (the second skin: `rig.tack.visible`), coat, marks, size */
export const buildHorse = (o) => drain(horseSteps(o));
/* the same in steps, for one made before anybody is there (Session 3886) */
export function* horseSteps(o = {}) {
  const c = typeof o.coat === 'object' ? o.coat : COATS[o.coat] || COATS[coatOf(o.seed || 0)], seed = o.seed === undefined ? c.name : o.seed, m = marks(c, seed), paint = painter(c, m), R = rng('horse-hair:' + seed);
  const B = new Builder(HORSE_BONES), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  // ---- the trunk, the neck and the head
  const trunk = hull(B, TRUNK, { u: X, v: Y, seg: 18, sub: 3, col: (x, y, z, r, cs, sn) => paint('trunk', x, y, z, r, cs, sn) });
  yield; const neck = hull(B, NECK, { u: X, v: NECK_V, seg: 14, sub: 3, cap: false, col: (x, y, z, r, cs, sn) => paint('neck', x, y, z, r, cs, sn) });
  /* the head's under side, from the cheek forward, is the jaw's: it works when the horse chews */
  yield; const head = hull(B, HEAD, { u: X, v: HEAD_V, seg: 12, sub: 2, col: (x, y, z, r, cs, sn) => paint('head', x, y, z, r, cs, sn), w: (r, cs, sn) => (sn < -0.45 && r.k > 0.3 ? ['jaw', 0.8, 'head', 0.2] : ['head', 1]) });
  const H = ['head', 1], dark = 0x0b0908;
  for (const sx of [1, -1]) {
    /* the eye, on the side of the head and well up it; a lid over it; the nostril, on the muzzle's end */
    const e = hp(0.2, 0.035, sx * 0.104);
    B.ellipsoid(e, [0.012, 0.021, 0.026], dark, H, { ws: 6, hs: 4 }); B.box([e[0] + sx * 0.011, e[1] + 0.006, e[2] - 0.006], [0.002, 0.004, 0.004], 0x8a8478, H);
    B.box([e[0] - sx * 0.002, e[1] + 0.022, e[2] + 0.004], [0.012, 0.006, 0.026], paint('head', e[0], e[1], e[2], { k: 0.3, ru: 0.1 }, 1, 0), H);
    const n = hp(0.605, 0.03, sx * 0.04); B.ellipsoid(n, [0.012, 0.016, 0.02], 0x120d0c, H, { ws: 5, hs: 3 });
    /* the ear: a leaf, pointed, cupped forward, on its own bone */
    const E = [sx > 0 ? 'earL' : 'earR', 1], ec = paint('head', 0.2, 2, -1, { k: 0.02, ru: 0.1 }, 1, -1), ei = shade(ec, 0.55);
    hull(B, [{ p: [0.066 * sx, 1.975, -1.2], ru: 0.034, rv: 0.024, w: E }, { p: [0.076 * sx, 2.02, -1.205], ru: 0.042, rv: 0.022, w: E }, { p: [0.084 * sx, 2.075, -1.212], ru: 0.03, rv: 0.015, w: E }, { p: [0.088 * sx, 2.115, -1.218], ru: 0.007, rv: 0.005, w: E }], { u: X, v: Z, seg: 6, sub: 1, col: (x, y, z, r, cs, sn) => (sn < -0.3 ? ei : ec) });
  }
  /* the line of the mouth */
  B.box(hp(0.585, -0.062), [0.05, 0.003, 0.03], 0x140f0e, ['jaw', 1]);
  yield; // ---- the legs
  ['l', 'r'].forEach((s, si) => { const sx = si ? -1 : 1;
    hull(B, FORE(s).map(([y, z, ru, rv, w]) => ({ p: [LX * sx, y, z], ru: ru * THICK, rv: rv * (y > 0.08 ? THICK : 1.1), w, leg: si })), { u: X, v: Z, seg: 8, sub: 2, col: (x, y, z, r, cs, sn) => paint('leg', x, y, z, { leg: si }, cs, sn) });
    hull(B, HIND(s).map(([y, z, ru, rv, w]) => ({ p: [HX * sx, y, z], ru: ru * THICK, rv: rv * (y > 0.08 ? THICK : 1.1), w, leg: 2 + si })), { u: X, v: Z, seg: 8, sub: 2, col: (x, y, z, r, cs, sn) => paint('leg', x, y, z, { leg: 2 + si }, cs, sn) });
  });
  // ---- the tail: a short dock, and the hair hung from it to the hocks, in three lengths that swing after one another
  const tc = c.tail, td = shade(tc, 0.7), T1 = ['tail1', 1], T2 = ['tail2', 1], T3 = ['tail3', 1];
  hull(B, [{ p: [0, 1.5, 0.8], ru: 0.05, rv: 0.05, w: ['hips', 0.6, 'tail1', 0.4] }, { p: [0, 1.47, 0.9], ru: 0.065, rv: 0.058, w: T1 }, { p: [0, 1.36, 0.975], ru: 0.085, rv: 0.07, w: T1 }, { p: [0, 1.2, 1.0], ru: 0.105, rv: 0.08, w: ['tail1', 0.4, 'tail2', 0.6] },
    { p: [0, 1.0, 1.01], ru: 0.115, rv: 0.085, w: T2 }, { p: [0, 0.8, 1.01], ru: 0.105, rv: 0.075, w: ['tail2', 0.4, 'tail3', 0.6] }, { p: [0, 0.62, 1.005], ru: 0.08, rv: 0.055, w: T3 }, { p: [0, 0.48, 1.0], ru: 0.025, rv: 0.018, w: T3 }],
  { u: X, v: norm([0, 0.2, 1]), seg: 8, sub: 2, col: (x, y, z) => (vnoise(x * 60, y * 9, 3) > 0.5 ? tc : td) });
  for (let k = 0; k < 16; k++) { const y = 0.62 + R() * 0.75, a = R() * TAU, r = 0.06; tuft(B, [Math.cos(a) * r, y, 1.0 + Math.sin(a) * r * 0.7], [Math.cos(a), 0, Math.sin(a)], norm([Math.cos(a) * 0.18, -1, 0.02]), 0.2 + R() * 0.16, 0.026, td, tc, y > 1.1 ? T1 : y > 0.82 ? T2 : T3); }
  yield;
  // ---- the mane: locks from the crest, down the side it falls on, poll to withers; and a forelock between the ears
  const mc = c.mane, md = shade(mc, 0.7), manes = finer(NECK, 6);
  /* the mass of it first, close on the skin from the crest a hand and a half down the side it falls; then the locks over it */
  { const maneCol = (r) => (c.patch && paint('neck', 0.01, r.p[1] + NECK_V[1] * r.rv, r.p[2] + NECK_V[2] * r.rv, r, 0, 1) === WHITE ? 0xd6d0c2 : md);
    const a0 = Math.PI / 2 + m.side * 0.12, a1 = Math.PI / 2 - m.side * 0.95, base = B.pos.length / 3, na = 5, rs = manes.slice(2, manes.length - 1);
    rs.forEach((r, j) => { const col = maneCol(r); for (let i = 0; i <= na; i++) { const th = a0 + (a1 - a0) * i / na, cs = Math.cos(th), sn = Math.sin(th), l = 0.012 * (1 - i / na) + 0.004; B.vert(cs * (r.ru + l), r.p[1] + NECK_V[1] * sn * (r.rv + l), r.p[2] + NECK_V[2] * sn * (r.rv + l), i === na ? shade(col, 1.25) : col, r.w); } });
    for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < na; i++) { const A = base + j * (na + 1) + i, C = A + na + 1; out3(B, A, A + 1, C, rs[j].p); out3(B, A + 1, C + 1, C, rs[j].p); } }
  for (let i = 1; i < manes.length - 1; i++) for (let j = 0; j < 3; j++) { if (!j && i % 8 === 1) yield;
    /* each lock is rooted on the neck's own skin, at the crest or a hand or two down the side, and lies down it */
    const r = manes[i], th = Math.PI / 2 - m.side * (0.1 + j * 0.36 + R() * 0.14), cs = Math.cos(th), sn = Math.sin(th), q = (R() - 0.5) * 0.04;
    const p = [cs * (r.ru + 0.004), r.p[1] + NECK_V[1] * sn * (r.rv + 0.004) - q * 0.7, r.p[2] + NECK_V[2] * sn * (r.rv + 0.004) + q], n = norm([cs / r.ru, NECK_V[1] * sn / r.rv, NECK_V[2] * sn / r.rv]);
    const white = c.patch && paint('neck', 0.01, p[1], p[2], r, 0, 1) === WHITE, len = (0.17 + 0.09 * Math.sin(r.k * Math.PI)) * (0.85 + R() * 0.3);
    tuft(B, p, n, lay(n, [m.side * 0.25, -1, 0.22 + R() * 0.1], 0.07), len, 0.046, white ? 0xcfc9bc : md, white ? WHITE : mc, r.w);
  }
  for (let k = 0; k < 5; k++) tuft(B, hp(0.0, 0.085, (k - 2) * 0.02), norm([(k - 2) * 0.2, 0.53, -0.848]), norm([(k - 2) * 0.1 + m.side * 0.15, -0.8, -0.55]), 0.16 + R() * 0.06, 0.026, md, mc, H);
  yield; const geo = B.geometry(), nor = geo.attributes.normal;
  for (const [at, v] of B.lit || []) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]);
  const skel = makeSkeleton(HORSE_BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial()), skeleton = new THREE.Skeleton(skel.list);
  mesh.add(skel.root); mesh.bind(skeleton); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;

  yield;
  // ---- the tack, a skin of its own on the same bones: shown or not
  const K = new Builder(HORSE_BONES), LEA = 0x4a2d1a, LEA2 = 0x34200f, IRON = 0x8a8a84, cloth = CLOTHS[m.cloth % CLOTHS.length];
  const tz = (z) => { const r = ringAt(trunk.map((q) => ({ ...q, z: q.p[2] })), 'z', z); return r; };
  const span = (z0, z1) => (q) => tz(z0 + (z1 - z0) * q);
  band(K, span(0.14, -0.4), 0.42, Math.PI - 0.42, 0.014, (a, q) => (a < 0.06 || a > 0.94 || q < 0.07 || q > 0.93 ? shade(cloth, 0.6) : cloth), X, Y, { na: 10, nq: 5 });   // the cloth
  band(K, span(-0.26, -0.33), 0, TAU, 0.016, LEA2, X, Y, { na: 18, nq: 1 });                                                                                     // the girth
  for (const sx of [1, -1]) band(K, span(0.0, -0.36), sx > 0 ? -0.5 : Math.PI - 0.75, sx > 0 ? 0.75 : Math.PI + 0.5, 0.04, LEA, X, Y, { na: 8, nq: 4 });         // the flaps
  /* the seat: low in the middle, the pommel up over the withers and the cantle up behind */
  hull(K, [[0.12, 0.05, 0.1, 0.045], [0.07, 0.085, 0.17, 0.05], [-0.04, 0.03, 0.18, 0.04], [-0.17, 0.02, 0.16, 0.04], [-0.3, 0.05, 0.11, 0.055], [-0.37, 0.07, 0.06, 0.05]].map(([z, up, ru, rv]) => { const r = tz(z); return { p: [0, r.p[1] + r.rv + up, z], ru, rv, rvF: rv * 0.9, w: ['spine', 0.5, 'chest', 0.5] }; }), { u: X, v: Y, seg: 8, sub: 2, col: (x, y) => (y > 1.62 ? LEA : LEA2) });
  for (const sx of [1, -1]) {
    /* a stirrup: its leather down the flap, and the iron at its end */
    const sw = ['spine', 0.4, 'chest', 0.6], x = sx * 0.35;
    strap(K, [x, 1.36, -0.2], [x + sx * 0.012, 0.9, -0.19], 0.012, LEA2, sw, sw);
    for (const [a, b] of [[[x - 0.0, 0.9, -0.24], [x, 0.9, -0.14]], [[x, 0.9, -0.24], [x + sx * 0.01, 0.78, -0.25]], [[x, 0.9, -0.14], [x + sx * 0.01, 0.78, -0.13]], [[x + sx * 0.01, 0.78, -0.26], [x + sx * 0.01, 0.78, -0.12]]]) strap(K, a, b, 0.008, IRON, sw, sw);
  }
  yield;
  /* the bridle: a noseband, a browband, the crown behind the ears, a cheek strap each side with the bit's ring at its
     end, and the reins from the bit back along the neck to the pommel */
  const ht = (t) => ringAt(head.map((q) => ({ ...q, t: q.k * HEAD_L })), 't', t), hs = (t0, t1) => (q) => ht(t0 + (t1 - t0) * q);
  band(K, hs(0.4, 0.425), 0, TAU, 0.006, LEA2, X, HEAD_V, { na: 12, nq: 1 });
  band(K, hs(0.085, 0.105), 0.25, Math.PI - 0.25, 0.007, LEA2, X, HEAD_V, { na: 6, nq: 1 });
  band(K, hs(0.0, 0.022), Math.PI * 0.05, Math.PI * 0.95, 0.008, LEA2, X, HEAD_V, { na: 6, nq: 1 });
  band(K, hs(0.13, 0.15), Math.PI, TAU, 0.006, LEA2, X, HEAD_V, { na: 6, nq: 1 });                                                                                 // the throat lash
  for (const sx of [1, -1]) {
    const side = (t, f) => { const r = ht(t); return [sx * (r.ru + 0.008) * Math.sqrt(Math.max(0, 1 - (f / (f < 0 ? r.rvF : r.rv)) ** 2)), r.p[1] + HEAD_V[1] * f, r.p[2] + HEAD_V[2] * f]; };
    const brow = side(0.05, 0.04), bit = side(0.52, -0.035);
    strap(K, brow, side(0.3, -0.01), 0.008, LEA2, H, H); strap(K, side(0.3, -0.01), bit, 0.008, LEA2, H, H);
    K.ellipsoid(bit, [0.006, 0.022, 0.022], IRON, H, { ws: 6, hs: 3 });
    const rest = [sx * 0.09, 1.7, -0.45], path = [bit, [sx * 0.135, 1.7, -1.16], [sx * 0.175, 1.5, -0.95], [sx * 0.2, 1.5, -0.7], rest], ws = [H, ['neck2', 1], ['neck1', 1], ['neck1', 0.4, 'chest', 0.6], ['chest', 1]];
    for (let i = 0; i < path.length - 1; i++) strap(K, path[i], path[i + 1], 0.006, LEA, ws[i], ws[i + 1]);
  }
  yield; const tgeo = K.geometry(), tack = new THREE.SkinnedMesh(tgeo, bodyMaterial());
  tack.bind(skeleton, mesh.bindMatrix); tack.castShadow = true; tack.frustumCulled = false; tack.visible = !!o.tack;
  const root = new THREE.Group(); root.add(mesh); root.add(tack); root.rotation.order = 'YXZ'; root.scale.setScalar(m.size);
  return { root, mesh, tack, bones: skel.bones, list: skel.list, tris: geo.index.count / 3, tackTris: tgeo.index.count / 3, coat: c, marks: m, size: m.size };
}

// ---- how it goes. A gait is where in the stride each foot comes down (near hind, near fore, off hind, off fore), how
// much of the stride a foot is on the ground, and how the back carries
export const GAITS = {
  walk: { off: [0, 0.25, 0.5, 0.75], duty: 0.62, lift: 0.75, hz: (v) => 0.55 + 0.25 * v },       // four beats
  trot: { off: [0, 0.5, 0.5, 0], duty: 0.42, lift: 1.1, hz: (v) => 1.0 + 0.12 * v },             // two: the diagonals
  canter: { off: [0, 0.3, 0.3, 0.6], duty: 0.32, lift: 1.25, swing: 0.5, hz: (v) => 1.2 + 0.08 * v },         // three, the off fore leading, then the air
  /* four again, and fast: the hinds one after the other, then the fores, then all four off the ground (Session 3517: a ridden horse's; nothing kept in a paddock goes this fast) */
  gallop: { off: [0, 0.4, 0.12, 0.52], duty: 0.24, lift: 1.4, swing: 0.62, hz: (v) => 1.5 + 0.05 * v },
};
export const gaitOf = (v) => (v < 2.5 ? 'walk' : v < 5 ? 'trot' : v < 10 ? 'canter' : 'gallop');
const LEGS = [['hlU', 'hlM', 'hlL', 'hlP'], ['flU', null, 'flL', 'flP'], ['hrU', 'hrM', 'hrL', 'hrP'], ['frU', null, 'frL', 'frP']], REACH = 1.08, SWING = 0.44;

/* What the animator is told each frame, `s`: x, y, z, yaw, zone; v (its pace over the ground, m/s) and turn (rad/s);
   graze, alert, shy (each true or not); look ({ x, z } to turn its head to, or null); rest (0, or 1 or -1: the hind
   leg it rests); gait (to hold one whatever the pace: the sheet's use). What is only seen is by the frame's own dice */
export class HorseAnim {
  constructor(rig, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = rig.size || 1;
    this.phase = r(); this.t = r() * 20; this.off = [...GAITS.walk.off]; this.duty = GAITS.walk.duty; this.liftK = GAITS.walk.lift; this.go = 0; this.run = 0; this.cant = 0; this.gal = 0; this.swing = SWING; this.air = 0; this.o = { bob: 0, rock: 0, w: 0, tr: 0, ca: 0, ga: 0, p2: 0 };
    this.gz = 0; this.hy = 0; this.np = 0; this.pitch = 0; this.roll = 0; this.rest = 0; this.restSide = 1; this.alert = 0; this.pin = 0; this.chew = 0;
    this.ear = [0, 0]; this.earT = [1 + r() * 4, 2 + r() * 4]; this.sw = 0; this.swT = 2 + r() * 6; this.swDir = 1; this.stampT = 20 + r() * 40; this.stamp = 0; this.was = [0, 0, 0, 0];
    this.hipY = this.b.hips.position.y; this.onStep = null;
  }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  update(dt, s) {
    const b = this.b, sc = this.sc, zone = Zones[s.zone || 'vale'], v = Math.abs(s.v || 0) / sc, turn = Math.abs(s.turn || 0); this.t += dt; const t = this.t;
    const name = s.gait || gaitOf(v), g = GAITS[name], moving = v > 0.12 || turn > 0.5;
    /* the gait it is in is come into over a few strides: the feet's places in the stride slide to the new gait's */
    const k = 1 - Math.exp(-6 * dt); for (let i = 0; i < 4; i++) { let d = g.off[i] - this.off[i]; d -= Math.round(d); this.off[i] = (this.off[i] + d * k + 1) % 1; }
    this.duty = damp(this.duty, g.duty, 6, dt); this.liftK = damp(this.liftK, g.lift, 6, dt);
    this.go = damp(this.go, moving ? 1 : 0, moving ? 9 : 5, dt); this.run = damp(this.run, name === 'trot' ? 1 : 0, 5, dt); this.cant = damp(this.cant, name === 'canter' || name === 'gallop' ? 1 : 0, 5, dt); this.gal = damp(this.gal, name === 'gallop' ? 1 : 0, 4, dt); this.swing = damp(this.swing, g.swing || SWING, 5, dt);
    const hz = v > 0.12 ? Math.max(g.hz(v), v * this.duty / (2 * this.swing * REACH), v < 3 ? 0.7 + turn * 0.35 : 0) : 0.9 + turn * 0.35; if (moving) this.phase = (this.phase + dt * hz) % 1;
    /* how far a leg swings: what its foot must cover while it is down, so the ground goes by under a planted hoof */
    const A = clamp(v > 0.12 ? v * this.duty / (2 * hz * REACH) : 0.07 + turn * 0.03, 0, this.swing) * this.go;
    // ---- the ground under it, fore and aft
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    const yf = zone.groundAt(s.x + fx * 0.55 * sc, s.z + fz * 0.55 * sc, s.y + 1), yb = zone.groundAt(s.x - fx * 0.65 * sc, s.z - fz * 0.65 * sc, s.y + 1);
    this.pitch = damp(this.pitch, clamp(Math.atan2(yf - yb, 1.2 * sc), -0.35, 0.35), 7, dt);
    this.roll = damp(this.roll, clamp(-(s.turn || 0) * v * 0.035, -0.16, 0.16), 5, dt);
    // ---- the head: grazing, watching, wary
    const still = !moving, wantG = s.graze && still ? 1 : 0; this.gz = damp(this.gz, wantG, wantG ? 1.8 : 3.4, dt);
    this.alert = damp(this.alert, s.alert || s.shy ? 1 : 0, 5, dt); this.pin = damp(this.pin, s.shy ? 1 : 0, 8, dt);
    let ly = 0; if (s.look && this.gz < 0.4) ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -1.7, 1.7); else if (moving && !s.look) ly = clamp((s.turn || 0) * 0.17, -0.5, 0.5); /* it looks the way it is turning (Session 3661) */ else if (still && !wantG) ly = Math.sin(t * 0.23 + this.earT[0]) * 0.35 * (1 - this.rest * 0.6);
    this.hy = damp(this.hy, ly, 3.2, dt);
    const G0 = this.gz, hk = 1 - G0, P2 = this.phase * TAU;
    /* cropping: the muzzle works at the grass and tears, and the head comes a hand up between bites */
    const nib = G0 > 0.85 ? Math.sin(t * 7.3) * 0.02 + Math.max(0, Math.sin(t * 1.1 + this.earT[1]) - 0.86) * 1.3 : 0;
    this.chew = damp(this.chew, still && G0 < 0.3 && Math.sin(t * 0.21 + this.swT) > 0.2 ? 1 : 0, 3, dt);
    b.jaw.rotation.set(-(0.5 + 0.5 * Math.sin(t * 5.6)) * 0.07 * this.chew - (G0 > 0.85 ? (0.5 + 0.5 * Math.sin(t * 7.3)) * 0.1 : 0), 0, Math.sin(t * 2.8) * 0.05 * this.chew);
    // ---- the back: a walk sways, a trot springs twice a stride, a canter rocks once
    const w = this.go * (1 - this.run) * (1 - this.cant), tr = this.go * this.run, ca = this.go * this.cant;
    const ga = this.gal, bob = -Math.cos(P2 * 2) * (0.012 * w + 0.03 * tr) + Math.sin(P2 - 2.2) * 0.055 * ca * (1 - 0.3 * ga), rock = Math.sin(P2 - 0.9) * 0.075 * ca * (1 - 0.45 * ga);
    /* off the ground over a jump (`s.air`, 0 to 1, and `s.vy`: a ridden horse's, Session 3517): nose up as it rises and down as it comes in */
    this.air = damp(this.air, s.air ? 1 : 0, s.air ? 14 : 9, dt); const air = this.air, tip = air * clamp((s.vy || 0) * 0.04, -0.26, 0.3);
    { const o = this.o; o.bob = bob; o.rock = rock + tip; o.w = w; o.tr = tr; o.ca = ca; o.ga = ga; o.p2 = P2; }
    /* at rest: the weight goes over to one side and a hind leg is rested on its toe; and breath */
    const wantR = still && s.rest && !s.alert ? 1 : 0; if (s.rest) this.restSide = s.rest > 0 ? 1 : -1; this.rest = damp(this.rest, wantR, 1.6, dt);
    const rs = this.restSide * this.rest, breath = Math.sin(t * 1.5) * 0.004, shift = Math.sin(t * 0.17 + this.swT) * 0.012 * (1 - this.go);
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(this.pitch + rock + tip, s.yaw, this.roll);
    b.hips.position.y = this.hipY + bob - this.rest * 0.012; b.hips.position.x = shift - rs * 0.02;
    b.hips.rotation.set(0, Math.sin(P2) * 0.035 * w, rs * 0.045 + Math.sin(P2) * 0.02 * w);
    b.spine.rotation.set(breath - rock * 0.25, -Math.sin(P2) * 0.05 * w, -rs * 0.045 - Math.sin(P2) * 0.02 * w);
    b.chest.rotation.set(-G0 * 0.16 + rock * 0.2, Math.sin(P2) * 0.03 * w, 0);
    /* the neck: down to the grass; up and stiff when wary; it nods with a walk and reaches with a canter */
    const nod = Math.sin(P2 * 2 + 0.6) * 0.045 * w - Math.sin(P2 - 0.9) * 0.1 * ca, up = this.alert * 0.2 + tr * 0.06 - this.rest * 0.12 * hk - ga * 0.3 + air * 0.12;
    this.np = damp(this.np, up, 5, dt);
    b.neck1.rotation.set((this.np + nod) * hk - G0 * 1.2 + nib * 0.4, this.hy * 0.34 * hk, 0);
    b.neck2.rotation.set((this.np * 0.5 + nod * 0.5) * hk - G0 * 0.72 + nib * 0.4, this.hy * 0.33 * hk, 0);
    b.head.rotation.set(-this.np * 0.6 * hk - nod * 0.7 + G0 * 0.62 + nib * 0.3, this.hy * 0.33 * hk, this.hy * 0.1 * hk);
    // ---- the ears: forward at what it watches, back flat when it shies, and one or the other flicks
    for (let i = 0; i < 2; i++) {
      this.earT[i] -= dt; if (this.earT[i] <= 0) { this.ear[i] = 1; this.earT[i] = 1.2 + Math.random() * (this.alert > 0.5 ? 3 : 6); }
      this.ear[i] = Math.max(0, this.ear[i] - dt * 4.5);
      const sx = i ? -1 : 1, f = Math.sin(this.ear[i] * TAU) * 0.5, bn = i ? b.earR : b.earL, fwd = s.look && !s.shy ? 0.3 : 0;
      bn.rotation.set(-fwd + this.pin * 1.0 + f * 0.3 - this.rest * 0.15, sx * f * 0.7, sx * (-0.2 - f * 0.25 - this.pin * 0.25 + this.rest * 0.12));
    }
    // ---- the tail: it hangs and swings a little; swished at flies; carried and streaming at a canter
    this.swT -= dt; if (this.swT <= 0) { this.sw = 1; this.swDir = Math.random() < 0.5 ? 1 : -1; this.swT = 1.5 + Math.random() * 7; } this.sw = Math.max(0, this.sw - dt * 1.25);
    const q = this.sw > 0 ? Math.sin((1 - this.sw) * Math.PI * 2.5) * Math.sin(this.sw * Math.PI) * this.swDir : 0, sway = Math.sin(P2) * 0.12 * this.go + Math.sin(t * 0.7) * 0.02;
    const carry = 0.08 * tr + 0.3 * ca + this.pin * 0.15;
    b.tail1.rotation.set(-carry + Math.sin(P2 * 2) * 0.04 * this.go, 0, q * 0.55 + sway);
    b.tail2.rotation.set(carry * 0.35, 0, Math.sin((1 - this.sw) * Math.PI * 2.5 - 0.9) * Math.sin(this.sw * Math.PI) * this.swDir * 0.6 + sway * 0.8);
    b.tail3.rotation.set(carry * 0.8, 0, Math.sin((1 - this.sw) * Math.PI * 2.5 - 1.8) * Math.sin(this.sw * Math.PI) * this.swDir * 0.6 + sway * 0.6);
    // ---- the legs
    /* now and then, standing, it stamps a forefoot */
    this.stampT -= dt; if (this.stampT <= 0) { this.stampT = 18 + Math.random() * 50; if (still && G0 < 0.3) this.stamp = 0.6; } if (this.stamp > 0) this.stamp -= dt;
    const st = this.stamp > 0 ? Math.sin((1 - this.stamp / 0.6) * Math.PI) ** 2 : 0;
    for (let i = 0; i < 4; i++) {
      const [U, M, L, P] = LEGS[i], hind = !!M, ph = (this.phase - this.off[i] + 1) % 1, d = this.duty;
      let th, lift = 0;
      if (ph < d) th = A * (1 - 2 * ph / d); else { const u = (ph - d) / (1 - d), e = u * u * (3 - 2 * u); th = -A + 2 * A * e; lift = Math.sin(u * Math.PI) * this.go * this.liftK * sat(A * 5 + 0.25); }
      if (this.onStep && moving && this.was[i] > ph + 0.5) this.onStep(i, name);
      this.was[i] = ph;
      /* the body's own turning is taken out of the legs, so a hoof hangs plumb whatever the back does */
      const lean = hind ? 0 : -b.chest.rotation.x - b.spine.rotation.x;
      if (hind) {
        const r = (i === 0 ? 1 : -1) * this.restSide > 0 ? this.rest : 0;
        b[U].rotation.x = th * 0.9 + lift * 0.3 + r * 0.2; b[M].rotation.x = -lift * 0.62 - r * 0.42; b[L].rotation.x = lift * 0.8 + r * 0.5; b[P].rotation.x = -lift * 0.85 - Math.max(0, -th) * 0.5 - r * 1.05;
      } else {
        const side = i === 1 ? 1 : -1, gr = G0 * (side * this.restSide > 0 ? 0.2 : -0.12), sp = i === 1 ? st : 0;
        b[U].rotation.x = th + lift * 0.3 + lean + gr + sp * 0.35; b[L].rotation.x = -lift * 1.25 - sp * 0.9; b[P].rotation.x = -lift * 0.7 - Math.max(0, -th) * 0.5 - sp * 0.5 - gr * 0.6;
      }
      /* over a jump the fore legs are folded up under the chest and the hind legs trail */
      if (air > 0.01) { if (hind) { b[U].rotation.x = lerp(b[U].rotation.x, -0.5, air); b[M].rotation.x = lerp(b[M].rotation.x, -0.25, air); b[L].rotation.x = lerp(b[L].rotation.x, 0.5, air); b[P].rotation.x = lerp(b[P].rotation.x, -0.5, air); } else { b[U].rotation.x = lerp(b[U].rotation.x, 0.85 + lean, air); b[L].rotation.x = lerp(b[L].rotation.x, -1.7, air); b[P].rotation.x = lerp(b[P].rotation.x, -0.6, air); } }
    }
    this.root.updateMatrixWorld(true);
  }
}

// ---- the shape it keeps to
/* is (x, z) inside a shape by at least m; and the nearest place that is */
export function inShape(k, x, z, m = 0) {
  if (k.circle) return Math.hypot(x - k.circle[0], z - k.circle[1]) <= k.circle[2] - m;
  if (k.box) { const [cx, cz, hx, hz, yaw = 0] = k.box, c = Math.cos(yaw), s = Math.sin(yaw), dx = x - cx, dz = z - cz, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= hx - m && Math.abs(lz) <= hz - m; }
  const P = k.pts; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / l * k.turn < m) return false; } return true;
}
export function holdIn(k, x, z, m = 0) {
  if (k.circle) { const [cx, cz, r] = k.circle, d = Math.hypot(x - cx, z - cz), R = Math.max(0, r - m); return d <= R ? [x, z] : [cx + (x - cx) / d * R, cz + (z - cz) / d * R]; }
  if (k.box) { const [cx, cz, hx, hz, yaw = 0] = k.box, c = Math.cos(yaw), s = Math.sin(yaw), dx = x - cx, dz = z - cz, lx = clamp(dx * c - dz * s, -Math.max(0, hx - m), Math.max(0, hx - m)), lz = clamp(dx * s + dz * c, -Math.max(0, hz - m), Math.max(0, hz - m)); return [cx + lx * c + lz * s, cz - lx * s + lz * c]; }
  const P = k.pts; for (let n = 0; n < 3; n++) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * k.turn, nz = (b[0] - a[0]) / l * k.turn, d = (x - a[0]) * nx + (z - a[1]) * nz; if (d < m) { x += nx * (m - d); z += nz * (m - d); } } return [x, z];
}
/* a shape made ready: its middle, how far it reaches, the least half-width a horse has to turn in */
function shapeOf(k) {
  if (k.circle) return { ...k, mid: [k.circle[0], k.circle[1]], reach: k.circle[2], room: k.circle[2] };
  if (k.box) return { ...k, mid: [k.box[0], k.box[1]], reach: Math.hypot(k.box[2], k.box[3]), room: Math.min(k.box[2], k.box[3]) };
  const P = k.pts, n = P.length; let mx = 0, mz = 0, ar = 0; for (let i = 0; i < n; i++) { mx += P[i][0] / n; mz += P[i][1] / n; const b = P[(i + 1) % n]; ar += P[i][0] * b[1] - b[0] * P[i][1]; }
  const out = { ...k, mid: [mx, mz], turn: ar > 0 ? 1 : -1, reach: Math.max(...P.map((q) => Math.hypot(q[0] - mx, q[1] - mz))) }; out.room = 1e9;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.room = Math.min(out.room, Math.abs((b[0] - a[0]) * (mz - a[1]) - (b[1] - a[1]) * (mx - a[0])) / l); }
  return out;
}

// ---- the mind
/* One horse. o: id (of place and index: 'paddock:0'), zone (the region's outdoors it stands in), keep (the shape),
   x, z, yaw (where it begins: in a stall, where it stands and the way it faces), coat, tack, habit ('graze', 'fence',
   'curious'; a keep too small to walk in makes it 'stall' whatever is asked) */
export class Horse {
  constructor(o) {
    this.id = o.id; this.zone = o.zone; this.keep = shapeOf(o.keep); this.habit = this.keep.room < 3 ? 'stall' : o.habit || 'graze';
    this.T = rng('horse-mind:' + o.id); const T = this.T;
    this.rig = o.rig || buildHorse({ coat: o.coat, seed: o.id, tack: o.tack }); this.anim = new HorseAnim(this.rig, T); this.size = this.rig.size;
    const [x, z] = holdIn(this.keep, o.x === undefined ? this.keep.mid[0] : o.x, o.z === undefined ? this.keep.mid[1] : o.z, this.habit === 'stall' ? 0 : 1);
    this.pos = new THREE.Vector3(x, 0, z); this.home = { x, z, yaw: o.yaw || 0 }; this.yaw = o.yaw === undefined ? T() * TAU : o.yaw; this.v = 0; this.turn = 0; this.radius = HORSE.radius;
    this.mode = this.habit === 'stall' ? 'stand' : 'graze'; this.t = 1 + T() * 6; this.to = null; this.pace = 0; this.look = null; this.rest = 0; this.restT = 4 + T() * 10; this.shyT = 0; this.seen = 0; this.lap = Math.floor(T() * 8); this.stuck = 0; this.friskT = 25 + T() * 50; this.snortT = 0;
    this.s = { x, y: 0, z, yaw: this.yaw, zone: o.zone, v: 0, turn: 0, graze: false, alert: false, shy: false, look: null, rest: 0 };
    this.anim.onStep = (i, gait) => { if (this.near < 30) say(this.hard ? 'step_stone' : 'step_dirt', this.pos, gait === 'walk' ? 0.28 : gait === 'trot' ? 0.45 : 0.6); };
    this.near = 1e9; this.ground(); this.anim.update(0, this.sync());
  }
  get root() { return this.rig.root; }
  /* stood somewhere else at once, in a keep of its own (`o` as in the constructor); `led`: on a rope, it keeps its head up (Session 3929) */
  put(o) {
    this.keep = shapeOf(o.keep); this.habit = this.keep.room < 3 ? 'stall' : o.habit || 'graze'; this.led = !!o.led;
    this.pos.set(o.x, o.y ?? this.pos.y, o.z); this.home = { x: o.x, z: o.z, yaw: o.yaw }; this.yaw = o.yaw; this.v = this.turn = 0; this.to = null; this.shyT = 0; this.mode = this.habit === 'stall' ? 'stand' : 'graze'; this.t = 1 + this.T() * 6; this.ground();
  }
  set tack(on) { this.rig.tack.visible = !!on; } get tack() { return this.rig.tack.visible; }
  ground() { const Z = Zones[this.zone]; this.pos.y = Z ? Z.groundAt(this.pos.x, this.pos.z, this.pos.y + 1.2) : 0; }
  sync() { const s = this.s; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.v = this.v; s.turn = this.turn; s.look = this.look ? this.look.pos : null; s.rest = this.rest; s.graze = this.mode === 'graze' && !this.to; s.alert = this.mode === 'watch' || this.mode === 'come'; s.shy = this.shyT > 0; return s; }
  dist(p) { return Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); }
  /* go to a place in the keep at a pace; nothing if it is no place to go */
  head(x, z, pace) { const [hx, hz] = holdIn(this.keep, x, z, 1.1); this.to = [hx, hz]; this.pace = pace; this.stuck = 0; }
  update(dt, p) {
    const T = this.T, K = this.keep, stall = this.habit === 'stall', d = p ? this.dist(p) : 1e9, up = p && Math.abs(p.pos.y - this.pos.y) < 4 && !p.dead; this.near = d;
    this.t -= dt; this.shyT -= dt; this.snortT -= dt; this.look = null;
    const armed = up && p.armed && (p.weapon || p.act);
    // ---- a drawn weapon: a step away, ears back, and it blows
    if (armed && d < HORSE.shy && this.shyT <= -1.2) {
      this.shyT = 1.1; if (this.snortT <= 0) { say('horse_snort', this.pos, 0.6); this.snortT = 4; }
      const ax = this.pos.x - p.pos.x, az = this.pos.z - p.pos.z, l = Math.hypot(ax, az) || 1, step = stall ? 0.8 : 3.4;
      this.head(this.pos.x + ax / l * step, this.pos.z + az / l * step, stall ? HORSE.walk : HORSE.trot); this.mode = 'shy'; this.t = 2.2; this.rest = 0;
    }
    if (this.mode === 'shy') { this.look = p; if (!this.to || this.t <= 0) { this.to = null; this.mode = 'watch'; this.t = 3 + T() * 2; } }
    else if (up && d < HORSE.heed && this.mode !== 'come' && (this.mode === 'watch' || this.seen <= 0)) {
      /* someone has come near: its head comes up and it looks; in a while it has seen enough */
      if (this.mode !== 'watch') { this.mode = 'watch'; this.t = 3.5 + T() * 3; this.to = null; this.seen = 30 + T() * 20; }
      this.look = p; if (this.t <= 0) { this.mode = stall ? 'stand' : 'graze'; this.t = 6 + T() * 8; }
    } else if (!stall) this.roam(dt, p, d, up);
    else {
      /* in a stall: it stands, rests a leg, looks at whoever is by, and puts its head down to what is on the floor */
      if (up && d < 7) this.look = p;
      if (this.t <= 0) { this.mode = this.mode === 'stand' && !this.led && T() < 0.3 ? 'graze' : 'stand'; this.t = this.mode === 'graze' ? 5 + T() * 7 : 8 + T() * 14; }
      if (!this.to && Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > 0.5 && this.shyT < -3) this.head(this.home.x, this.home.z, HORSE.walk * 0.6);
    }
    this.seen -= dt;
    /* the leg it rests, changed now and then; never while it goes anywhere */
    this.restT -= dt; if (this.restT <= 0) { this.restT = 9 + T() * 16; this.rest = this.to || this.mode === 'graze' ? 0 : T() < 0.75 ? (T() < 0.5 ? 1 : -1) : 0; } if (this.to) this.rest = 0;
    // ---- going
    let want = 0, yawTo = this.yaw;
    if (this.to) {
      const dx = this.to[0] - this.pos.x, dz = this.to[1] - this.pos.z, l = Math.hypot(dx, dz);
      if (l < 0.5 + this.v * 0.25) this.to = null; else { yawTo = Math.atan2(-dx, -dz); const off = Math.abs(angDelta(this.yaw, yawTo)); want = this.pace * sat(1.25 - off * 0.9) * sat(l / (1 + this.pace * 0.4) + 0.25); }
    } else if (stall && this.mode !== 'shy') yawTo = this.home.yaw;
    else if (this.look && this.mode !== 'graze' && Math.abs(angDelta(this.yaw, Math.atan2(-(this.look.pos.x - this.pos.x), -(this.look.pos.z - this.pos.z)))) > 1.5) yawTo = Math.atan2(-(this.look.pos.x - this.pos.x), -(this.look.pos.z - this.pos.z));
    const y0 = this.yaw; this.yaw = dampAngle(this.yaw, yawTo, this.to ? (this.v > 4 ? 1.9 : 2.6) : 1.3, dt); this.turn = dt > 0 ? angDelta(y0, this.yaw) / dt : 0; if (Math.abs(this.turn) < 0.12 && !this.to) { this.yaw = y0; this.turn = 0; }
    this.v = damp(this.v, want, want > this.v ? 2.2 : 3.6, dt); if (this.v < 0.03) this.v = 0;
    const nx = this.pos.x - Math.sin(this.yaw) * this.v * dt, nz = this.pos.z - Math.cos(this.yaw) * this.v * dt, [hx, hz] = holdIn(K, nx, nz, stall ? 0 : 0.9);
    if (this.to && Math.hypot(hx - this.pos.x, hz - this.pos.z) < this.v * dt * 0.3) { this.stuck += dt; if (this.stuck > 0.6) this.to = null; }
    this.pos.x = hx; this.pos.z = hz; this.ground();
    /* someone walks into it: they are put off it, fore and aft, and it does not give way */
    if (up && d < 2.2 && p.mode !== 'roll') for (const o of [-0.62, 0, 0.62]) { const cx = this.pos.x - Math.sin(this.yaw) * o * this.size, cz = this.pos.z - Math.cos(this.yaw) * o * this.size, ax = p.pos.x - cx, az = p.pos.z - cz, l = Math.hypot(ax, az), min = 0.42 * this.size + (p.radius || 0.35); if (l < min && l > 1e-4) { p.pos.x += ax / l * (min - l); p.pos.z += az / l * (min - l); } }
    this.hard = G.surfaceAt ? G.surfaceAt(this.pos.x, this.pos.z) === 'step_stone' : false;
    this.anim.update(dt, this.sync());
  }
  /* left alone in a keep it can walk in */
  roam(dt, p, d, up) {
    const T = this.T, K = this.keep, h = this.habit;
    if (h === 'curious' && up && d < 34 && this.mode !== 'come' && this.seen < 8 && inShape(K, ...holdIn(K, p.pos.x, p.pos.z, 1.2), 0)) { this.mode = 'come'; this.t = 40; }
    if (this.mode === 'come') {
      /* it comes to whoever it has seen: to the nearest place in its keep to them, a length short, and stands looking */
      this.look = p; if (!up || d > 45 || this.t <= 0) { this.mode = 'graze'; this.t = 5; this.to = null; this.seen = 20; return; }
      const ax = this.pos.x - p.pos.x, az = this.pos.z - p.pos.z, l = Math.hypot(ax, az) || 1, [gx, gz] = holdIn(K, p.pos.x + ax / l * 2.6, p.pos.z + az / l * 2.6, 1.2), far = Math.hypot(gx - this.pos.x, gz - this.pos.z);
      if (far > (this.to ? 0.8 : 2.2)) this.head(gx, gz, far > 9 ? HORSE.trot : HORSE.walk); else if (!this.to && this.t > 14) this.t = 14;
      return;
    }
    if (this.to) return;
    /* a horse with room breaks into a trot or a canter across it, now and then */
    this.friskT -= dt;
    if (this.friskT <= 0 && K.room > 7) { this.friskT = 45 + T() * 60; const a = T() * TAU, r = K.reach * 0.8; this.head(K.mid[0] * 2 - this.pos.x + Math.cos(a) * 2, K.mid[1] * 2 - this.pos.z + Math.sin(a) * 2, T() < 0.5 && r > 14 ? HORSE.canter : HORSE.trot); this.mode = 'walk'; this.t = 12; return; }
    if (this.t > 0) return;
    if (h === 'fence') {
      /* round the fence, a stretch at a time, a length inside it; it stops at a corner to look out */
      if (this.mode === 'walk' && T() < 0.3) { this.mode = 'stand'; this.t = 3 + T() * 5; return; }
      this.lap++; const a = this.lap * 0.7, [gx, gz] = holdIn(K, K.mid[0] + Math.cos(a) * K.reach * 1.02, K.mid[1] + Math.sin(a) * K.reach * 1.02, 1.7);
      this.head(gx, gz, HORSE.walk); this.mode = 'walk'; this.t = 2; return;
    }
    const r = T();
    if (this.mode === 'graze' && r < 0.25) { this.mode = 'stand'; this.t = 4 + T() * 6; }
    else if (r < 0.6) { const a = T() * TAU, l = 2 + T() * (h === 'graze' ? 5 : 9); this.head(this.pos.x + Math.cos(a) * l, this.pos.z + Math.sin(a) * l, HORSE.walk * (0.7 + T() * 0.3)); this.mode = 'graze'; this.t = 6 + T() * 12; }
    else { this.mode = 'graze'; this.t = 7 + T() * 14; }
  }
}

/* The horses of the world. Another module puts one somewhere like this, from its region's `build(g, zone)`:
     const h = Horses.add({ id: 'hearthwick:stall:0', zone: 'deepwood', keep: { box: [x, z, 0.9, 1.5, yaw] }, x, z, yaw, coat: 'bay', tack: false });
     g.add(h.root);
   `keep` is the stall's floor: a box [middle x, middle z, half its width, half its depth, yaw], and with half a width
   under 3 m the horse stands in it as in a stall, facing `yaw` (it faces -sin yaw, -cos yaw, as every body does), at
   (x, z); a stall for this horse is 1.8 m wide and 3 m deep, no less. A paddock is a bigger box, a `{ circle: [x, z,
   r] }` or `{ pts: [[x, z], …] }` (corners in order, bulging everywhere), and `habit` says what the horse does in it.
   `coat` is a name of `COATS`, or leave it out and `coatOf(id)` picks one of the nine by the id. Its `root` goes in
   the group the region shows, so it is drawn only there; it is moved only while its zone is the one you are in.
   `h.tack = true` saddles it. Nothing of a horse is saved: it is where its seed puts it each time the game is loaded */
export const Horses = {
  list: [],
  add(o) { const h = new Horse(o); h.when = o.when || null; this.list.push(h); return h; },
  remove(h) { const i = this.list.indexOf(h); if (i >= 0) this.list.splice(i, 1); if (h.root.parent) h.root.parent.remove(h.root); },
  update(dt, p, cam) {
    for (const h of this.list) {
      if (h.when) { h.hidden = !h.when(); if (h.hidden) h.root.visible = false; }
      if (h.zone !== G.zone || !h.root.parent || h.hidden) continue;
      /* far off it is not moved, and further it is not drawn */
      const far = cam ? Math.hypot(cam.position.x - h.pos.x, cam.position.z - h.pos.z) : 0; h.root.visible = far < 420; if (far > 170) continue;
      h.update(dt, p);
    }
    for (let i = 0; i < this.list.length; i++) { const a = this.list[i]; if (a.zone !== G.zone || a.habit === 'stall') continue; for (let j = i + 1; j < this.list.length; j++) { const b = this.list[j]; if (b.zone !== a.zone || b.habit === 'stall') continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, l = Math.hypot(dx, dz), min = 1.5; if (l < min && l > 1e-4) { const k = (min - l) / 2 / l; [a.pos.x, a.pos.z] = holdIn(a.keep, a.pos.x - dx * k, a.pos.z - dz * k, 0.9); [b.pos.x, b.pos.z] = holdIn(b.keep, b.pos.x + dx * k, b.pos.z + dz * k, 0.9); } } }
  },
};
G.horses = Horses;
