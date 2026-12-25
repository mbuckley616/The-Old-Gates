/* global THREE */
// The old oak (Session 3560; made half as big again in Session 3564, Michael's word of 25 Dec 2026: "I like it but I think
// it should be a bit bigger"): in the deep wood of the vale's south-west corner, under the mountains' foot, where nothing
// to find or fight stood within 240 m. The oldest tree in the vale, a pollard cut back by someone for its poles so long
// ago that the bole has gone on thickening for centuries under a crown of great limbs: seven metres through, thirteen to
// the bowl where the limbs spring, and thirty-odd to the top of its crown, twice the wood round it. Its bark is ridged and
// furrowed, mossed on the north and hung with ivy on the south. It has made its own clearing: nothing else grows under it
// but fern. Long ago one of its limbs came down and lies leaning against the bole, its broken end on the stub it tore
// from; above the stub, bracket fungi as broad as tables stand out of the bark in a stair round the north side. Half way
// up, the stair comes to a second limb, broken short, and stout enough to walk out along over the clearing; then three more
// brackets, and a jump into the bowl, where someone left a chest among the limbs. Glide off from there, over the wood.
// On the ground, its fallen deadwood and a ring of toadstools. Everything is built ON the land as it is: no height of the
// vale changes, and its paint only keeps other trees out (`oakPaint`). Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, smooth, lerp, fbm } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { G } from '../game/ctx.js';

const TAU = Math.PI * 2;
/* `x`, `z`: the bole's middle; its ground `g` is the land's lowest there, so the flare is never in the air. The bole's
   radius over its foot is `rad(h)`: `top` at the bowl, `flare` more at the ground. A point round it is at angle `a`
   (radians, from + x toward + z, as the swallow hole's) and radius `r`. The way up: the fallen limb, from its foot on the
   ground `ramp.r` out at `ramp.a` to the stub at `stub.h`; then `steps`, each at its angle and height, 1.3 m over the
   last: a bracket, or (`limb`, its length) the broken limb; then the bowl at `bowl` over the ground. The great limbs
   spring from the bowl's rim at their angles, leaving the way in from the last bracket open: `L` how far out each goes,
   `up` how high over the bowl at its end, `bend` which way and how far it is crooked. `from`: where the jump-in at its
   foot stands; `stand`: the one in the bowl */
export const OAK = {
  id: 'oldoak', reach: 2,
  x: -676, z: 864, top: 3.3, flare: 1.7, butt: 7,
  ramp: { a: 0.45, r: 16.5 }, stub: { a: 0.2, h: 4.2 },
  steps: [{ a: -0.46, h: 5.5 }, { a: -1.09, h: 6.8 }, { a: -1.78, h: 8.1, limb: 7.2 }, { a: -2.45, h: 9.4 }, { a: -3.07, h: 10.7 }, { a: -3.69, h: 12.0 }],
  bowl: 13.3,
  limbs: [{ a: -2.42, L: 16, up: 7, bend: 1.5 }, { a: -1.4, L: 13, up: 17, bend: -1.6 }, { a: -0.38, L: 17, up: 6.2, bend: 1.7 }, { a: 0.6, L: 15, up: 13.5, bend: -1.4 }, { a: 1.5, L: 17.5, up: 5.6, bend: -1.8 }],
  chest: { a: -0.9, r: 1.3 }, stand: { r: 1.5 },
  cleft: 0.98, ivy: 1.8,
  ring: { a: 2.75, r: 18 },
  from: { a: 0.8, r: 24 },
};
const P0 = OAK;
export const oakAt = (a, r, P = P0) => [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r];
/* the bole's radius `h` over the ground, and its skin at angle `a`: drawn out into buttresses at the foot */
export const oakRad = (h, P = P0) => P.top + P.flare * Math.exp(-Math.max(h, 0) / 1.9) - 0.25 * Math.sin(Math.PI * Math.min(1, Math.max(h, 0) / P.bowl)) + 0.42 * smooth(P.bowl - 4, P.bowl, h);   /* waisted between the flare and the swollen head a pollard grows where it was cut */
const buttK = (a, P) => Math.cos(a * P.butt / 2 + 0.4) ** 2;
const skin = (h, a, P = P0) => oakRad(h, P) * (1 + 0.34 * Math.exp(-Math.max(h, 0) / 1.4) * buttK(a, P) + 0.035 * Math.sin(3 * a + h * 0.35 + 1) + 0.025 * Math.sin(5 * a - h * 0.5) + 0.07 * smooth(P.bowl - 3.2, P.bowl, h) * Math.cos(a * 4.5 + 0.7) ** 2);   /* lobed and wandering up its length, knobbed at the head */
/* the ground under it: the lowest of the land round the foot, so no side of the flare stands in the air */
export const oakGround = (P = P0) => { let g = Land.heightAt(P.x, P.z); for (let i = 0; i < 12; i++) { const [x, z] = oakAt(i / 12 * TAU, P.top + P.flare + 0.6, P); g = Math.min(g, Land.heightAt(x, z)); } return g; };

/* What it does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no other tree or strewn rock
   under its crown, and a deer's trail worn past it, clear of the fallen limb's foot */
export function oakPaint(g, { stroke, disc }, P = P0) {
  disc(P.x, P.z, 27, '#300000', 5);
  const trail = [[-634, 820], [-649, 846], [-652, 880], [-680, 908], [-705, 930]].map(([x, z]) => ({ x, z }));
  stroke(trail, 1.2, '#380000', 1.2);
}

const BARK = 0x7a6a55, CREST = 0x8f8069, GROOVE = 0x2f261d, MOSS = [0x3f4d20, 0x4e5e28], LICHEN = 0x858b6c, HEART = 0xa58c62;
const CONK = [0xa87a48, 0x9c6e3e, 0xb3874f], DEAD = [0x6a5f50, 0x5f5547, 0x746856], MOULD = [0x4a3d2a, 0x3d3320, 0x4d4a26];
const CAP = [0xa8321e, 0xb43c22], STEM = 0xd9d0b8, FERN = [0x4d6b2e, 0x587532, 0x46622a, 0x5f7a36], IVY = [0x2c4a22, 0x365a28, 0x24401e, 0x44682e];
const sat01 = (t) => Math.max(0, Math.min(1, t));
const C3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cBark = C3(BARK), cCrest = C3(CREST), cGroove = C3(GROOVE), cMoss = MOSS.map(C3), cLich = C3(LICHEN), cHeart = C3(HEART), cDead = C3(DEAD[2]);

/* oak bark: how far out the skin stands at a place on it, 0 in a furrow and 1 on a ridge. `u` counts ridges round the
   body and closes on itself after a whole number of them; `c`, `s` are the cosine and sine of the angle, `v` the metres
   along. The ridges wander, run into each other, and are cracked across */
const ridge = (u, c, s, v, seed) => {
  const w = u + 1.5 * fbm(c * 1.7 + v * 0.05, s * 1.7 + v * 0.3, 2, seed), f = w - Math.floor(w), t = 1 - Math.abs(2 * f - 1);
  return smooth(0.02, 0.6, t) * (1 - 0.45 * smooth(0.12, 0.4, fbm(c * 5 + 9, s * 5 + v * 1.5, 2, seed + 5)));
};

/* A skin through a grid of points, `rows` of [x, y, z] with a colour for each in `cols`, its normals smooth, laid into the
   mesher as it is. `closed`: each row is a ring whose last point joins its first. It is turned to face away from its rows'
   middles (closed), or toward `up` (open) */
function lay(M, rows, cols, { closed = false, up = [0, 1, 0], surf = SURF.plain } = {}) {
  const R = rows.length, C = rows[0].length, W = closed ? C : C - 1, N = rows.map((r) => r.map(() => [0, 0, 0]));
  let turn = 0;
  const each = (fn) => { for (let i = 0; i + 1 < R; i++) for (let j = 0; j < W; j++) { const k = (j + 1) % C; fn(i, j, i, k, i + 1, k); fn(i, j, i + 1, k, i + 1, j); } };
  const mid = closed ? rows.map((r) => { const m = [0, 0, 0]; for (const q of r) for (let i = 0; i < 3; i++) m[i] += q[i] / C; return m; }) : null;
  each((a, b, c, d, e, f) => {
    const A = rows[a][b], B = rows[c][d], D = rows[e][f], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], o = closed ? [A[0] - mid[a][0], A[1] - mid[a][1], A[2] - mid[a][2]] : up;
    turn += n[0] * o[0] + n[1] * o[1] + n[2] * o[2];
    for (const q of [N[a][b], N[c][d], N[e][f]]) { q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; }
  });
  const sg = turn < 0 ? -1 : 1;
  for (const r of N) for (const n of r) { const l = (Math.hypot(n[0], n[1], n[2]) || 1) * sg; n[0] /= l; n[1] /= l; n[2] /= l; }
  const put = (i, j) => { M.p.push(...rows[i][j]); M.n.push(...N[i][j]); M.c.push(...cols[i][j]); M.s.push(surf, 0); };
  each((a, b, c, d, e, f) => { put(a, b); if (sg > 0) { put(c, d); put(e, f); } else { put(e, f); put(c, d); } });
}

/* a smooth line through `pts` ([x, y, z, r] each), `n` points of it */
function curve(pts, n) {
  const out = [], q = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let k = 0; k <= n; k++) {
    const t = k / n * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), f = t - i, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    out.push([0, 1, 2, 3].map((j) => (j === 3 ? lerp(b[3], c[3], f) : 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f))));
  }
  return out;
}

export function buildOak(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('oldoak'), M = new Mesher(3560);
  const g = oakGround(P), by = g + P.bowl, A = (a, r) => oakAt(a, r, P), V = (x, y, z) => new THREE.Vector3(x, y, z);
  M.m.identity();

  /* a limb, a root or a log: a tube along `line` ([x, y, z, r] each), its bark ridged where it is thick, mossed on top.
     `moss` 0 to 1; `dead`: grey and half bare of bark; `end`: its last end broken, showing the heartwood */
  let seed = 40;
  const tube = (line, { seg = 12, moss = 0.6, dead = 0, end = false, deep = 0.09, fine = 1 } = {}) => {
    const T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), rows = [], cols = [], sd = seed++; let v = 0;
    if (fine > 1) line = curve(line, (line.length - 1) * fine);
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!i) U.set(-T.z, 0, T.x); if (U.lengthSq() < 1e-6) U.set(1, 0, 0);
      U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);   /* carried along the line, so the ridges do not twist */
      if (i) v += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1], p[2] - line[i - 1][2]);
      const n = Math.max(3, Math.round(seg / 4)), row = [], col = [];
      for (let j = 0; j < seg; j++) {
        const t = j / seg * TAU, c = Math.cos(t), s = Math.sin(t), k = seg >= 16 ? ridge(j / seg * n, c, s, v, sd) : 0.55 + 0.45 * (j % 2), bare = dead * smooth(-0.1, 0.25, fbm(c * 1.2 + v * 0.2, s * 1.2 + v * 0.33, 2, sd + 3));
        const r = p[3] * (1 + 0.05 * Math.sin(2 * t + v * 0.7 + sd)) + deep * Math.min(1, p[3]) * (k * (1 - bare) - 0.7), ny = U.y * c + W.y * s;
        row.push([p[0] + (U.x * c + W.x * s) * r, p[1] + ny * r, p[2] + (U.z * c + W.z * s) * r]);
        let q = mix3(cGroove, mix3(cBark, cCrest, k), 0.25 + 0.75 * k); q = mix3(q, mul3(cDead, 0.85 + 0.25 * k), Math.max(bare, dead * 0.35));
        const m = moss * smooth(0.35, 1, ny + 0.9 * fbm(p[0] * 0.55 + c, p[2] * 0.55 + s + p[1] * 0.4, 3, 77)) * (0.55 + 0.45 * k);
        q = mix3(q, mix3(cMoss[0], cMoss[1], k), m); col.push(mul3(q, (0.86 + 0.3 * fbm(c * 2 + v * 0.9, s * 2 + v * 0.7, 2, sd + 9)) * (0.78 + 0.22 * smooth(-0.8, 0.5, ny))));
      }
      rows.push(row); cols.push(col);
    });
    lay(M, rows, cols, { closed: true });
    /* the end: rounded off, or torn, the heartwood pale and splintered */
    const L = rows[rows.length - 1], e = line[line.length - 1], o = line[line.length - 2], d = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], l = Math.hypot(...d) || 1, rr = rng('oldoak:end:' + sd);
    const ringAt = (k, out, rough) => L.map((q) => { const j = out + (rough ? rr.range(0, rough) : 0); return [lerp(e[0], q[0], k) + d[0] / l * j, lerp(e[1], q[1], k) + d[1] / l * j, lerp(e[2], q[2], k) + d[2] / l * j]; });
    const cap = end ? [L, ringAt(0.96, 0.06, e[3] * 0.7), ringAt(0.6, -0.05, e[3] * 0.8), ringAt(0.25, 0.05, e[3] * 0.4), ringAt(0, 0, 0)] : [L, ringAt(0.6, e[3] * 0.4), ringAt(0, e[3] * 0.55)];
    const cc = end ? [cGroove, cHeart, mul3(cHeart, 0.7), mul3(cHeart, 0.45), mul3(cHeart, 0.3)] : [cBark, mul3(cBark, 0.8), mul3(cBark, 0.7)];
    lay(M, cap, cap.map((r, i) => r.map((_, j) => mul3(cc[i], 0.85 + 0.3 * ((j * 7 + i * 3) % 5) / 5))), { up: d });
    { const n = cap.length, k = L.length - 1; for (let i = 0; i + 1 < n; i++) { const a = cap[i][k], b = cap[i][0], c = cap[i + 1][0], f = cap[i + 1][k], q = cc[i]; M.ink(0xffffff, SURF.plain, 0); M.quadRGB(a, b, c, f, q, q, cc[i + 1], cc[i + 1]); M.quadRGB(b, a, f, c, q, q, cc[i + 1], cc[i + 1]); } }
  };

  /* ---- the bole: rings lofted from under the ground to the bowl, close enough together to carry the bark's furrows. Dark
     low down and in the furrows, moss up the north side and between the buttresses, lichen higher; and at `cleft` the split
     where the heart rotted out, which shows the hollow and is not a way in */
  const NA = 176, NR = 36, HS = [-1.6]; for (let h = 0; h < P.bowl - 0.12; h += h < 3 ? 0.2 : 0.3) HS.push(h); HS.push(P.bowl - 0.1, P.bowl + 0.03);
  const cleft = (h, a) => { let d = a - P.cleft - 0.05 * Math.sin(h * 1.7); d = Math.atan2(Math.sin(d), Math.cos(d)); const w = 0.115 * smooth(4.6, 0.6, h) + 0.012; return h > 4.6 ? 0 : smooth(1, 0.35, Math.abs(d) / w) * smooth(4.6, 3.2, h); };
  const rows = [], cols = [];
  for (const h of HS) {
    const row = [], col = [];
    for (let j = 0; j < NA; j++) {
      const a = j / NA * TAU, c = Math.cos(a), s = Math.sin(a), k = ridge(j / NA * NR, c * 1.6, s * 1.6, h, 31), cl = cleft(h, a);
      const r = skin(h, a, P) + 0.17 * k - 0.12 - 1.5 * cl - (h > P.bowl ? 0.16 : 0), [x, z] = A(a, r); row.push([x, g + h, z]);
      const n = fbm(c * 1.6 + h * 0.24, s * 1.6 - h * 0.2, 3, 31) * 0.5 + 0.5, north = Math.max(0, -Math.sin(a + 0.35));
      const moss = sat01((north * smooth(11, 1, h) * (0.45 + 1.0 * n) + 0.7 * smooth(2.6, 0, h) * (0.35 + 0.65 * smooth(0.4, 0.05, buttK(a, P))) - 0.22) * 1.7) * (0.6 + 0.4 * k);
      const lich = sat01((n - 0.52) * 3.2) * smooth(4, 8, h) * k * 0.75;
      let q = mix3(cGroove, mix3(cBark, cCrest, k), 0.18 + 0.82 * k); q = mix3(q, cLich, lich * (1 - moss)); q = mix3(q, mix3(cMoss[0], cMoss[1], k), moss);
      q = mul3(q, (0.66 + 0.34 * smooth(-0.6, 3.4, h)) * (0.88 + 0.24 * n)); col.push(mix3(q, [0.006, 0.005, 0.004], smooth(0.25, 0.8, cl)));
    }
    rows.push(row); cols.push(col);
  }
  lay(M, rows, cols, { closed: true });
  /* the bowl: the bole's top, where the poles were cut, gone to a dished floor of leaf mould and moss between the limbs */
  const rb = oakRad(P.bowl, P) * 0.95, dish = (r) => by - 0.1 * (1 - Math.min(1, r / rb));
  { const top = rows[rows.length - 1], cM = MOULD.map(C3), rr = [], cc = [];
    for (const k of [1, 0.93, 0.8, 0.62, 0.42, 0.22, 0]) { rr.push([], []); rr.pop(); cc.push([]); const row = rr[rr.length - 1], col = cc[cc.length - 1];
      for (let j = 0; j <= NA; j += 4) { const q = top[j % NA], x = lerp(P.x, q[0], k), z = lerp(P.z, q[2], k), n = fbm(x * 0.9, z * 0.9, 2, 12); row.push([x, k === 1 ? q[1] : dish(Math.hypot(x - P.x, z - P.z)) - 0.02 + 0.03 * n, z]); col.push(mul3(k > 0.9 ? mix3(cBark, cM[2], 0.4) : mix3(cM[0], n > 0 ? cMoss[0] : cM[1], Math.min(1, Math.abs(n) * 2.4)), 0.95)); } }
    lay(M, rr, cc); }
  /* burrs: knobbed swellings on the bole, as old oaks grow */
  for (let k = 0; k < 7; k++) {
    const a = R.range(0.2, 2.5), h = R.range(2.5, 11.5), sz = R.range(0.5, 0.95), rr = [], cc = [], r0 = skin(h, a, P) - 0.1, w = sz / r0;
    if (Math.abs(a - P.cleft) < 0.3 && h < 5) continue;
    for (let i = 0; i <= 5; i++) { rr.push([]); cc.push([]); for (let j = 0; j < 10; j++) { const t = j / 10 * TAU, q = i / 5 * Math.PI / 2, o = Math.cos(q), n = 0.8 + 0.2 * ((j * 3 + i * 5) % 4) / 3, [x, z] = A(a + Math.cos(t) * o * w, r0 + Math.sin(q) * sz * 0.42); rr[i].push([x, g + h + Math.sin(t) * o * sz * 1.1, z]); cc[i].push(mul3(mix3(cBark, cCrest, i / 5), n * (0.55 + 0.45 * i / 5))); } }
    lay(M, rr, cc, { up: [Math.cos(a), 0, Math.sin(a)] });
  }
  /* the root runs out from each buttress along the ground and into it */
  for (let b = 0; b < P.butt; b++) {
    const a = (b * TAU - 0.8) / P.butt + R.range(-0.08, 0.08), r0 = skin(0.4, a, P) - 0.7, L = R.range(5, 8), tw = R.range(-0.35, 0.35), pts = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5, [x, z] = A(a + tw * t * t + 0.06 * Math.sin(t * 7 + b), r0 + L * t); pts.push([x, H(x, z) + lerp(0.5, -0.12, t ** 0.7), z, lerp(0.68, 0.1, t ** 0.7)]); }
    tube(curve(pts, 16), { seg: 24, moss: 0.6, deep: 0.14 });
    if (b % 2) { const q = pts[2], aa = a + 0.6, l = 2.6, e = [q[0] + Math.cos(aa) * l, 0, q[2] + Math.sin(aa) * l]; tube(curve([[q[0], q[1] - 0.05, q[2], 0.34], [lerp(q[0], e[0], 0.5), H(lerp(q[0], e[0], 0.5), lerp(q[2], e[2], 0.5)) + 0.08, lerp(q[2], e[2], 0.5), 0.24], [e[0], H(e[0], e[2]) - 0.12, e[2], 0.1]], 8), { seg: 10, moss: 0.8 }); }
  }
  /* the ivy up its south side: leaves lapped over the bark along a few wandering stems, thinning as it climbs */
  { const RI = rng('oldoak:ivy');
    for (let st = 0; st < 11; st++) {
      let a = P.ivy + RI.range(-0.5, 0.5), da = RI.range(-0.03, 0.03); const top = RI.range(5, 12.4);
      for (let h = 0.1; h < top; h += 0.075) {
        da = (da + RI.range(-0.02, 0.02)) * 0.92; a += da * 0.5; const thin = 1 - h / (top + 1), wide = 0.34 * thin + 0.06;
        for (let k = 0; k < 2; k++) {
          const aa = a + RI.range(-wide, wide), hh = h + RI.range(-0.1, 0.1), r = skin(hh, aa, P) + 0.05 + RI.range(0, 0.22) * (0.4 + thin), s = RI.range(0.1, 0.19), roll = RI.range(-0.6, 0.6), tip = RI.range(0.02, 0.12);
          const [x, z] = A(aa, r), tx = -Math.sin(aa), tz = Math.cos(aa), ox = Math.cos(aa), oz = Math.sin(aa), cr = Math.cos(roll), sr = Math.sin(roll), at = (u, w, o) => { const uu = (u * cr - w * sr) * s, ww = (u * sr + w * cr) * s; return [x + tx * uu + ox * o, g + hh + ww, z + tz * uu + oz * o]; };
          M.ink(RI.pick(IVY), SURF.plain, 0.25).quad(at(0, -1.2, tip), at(-1, 0.1, 0.03), at(0, 1, 0), at(1, 0.1, 0.03), 1.1, 0.9, 0.7, 0.9);
        } } } }

  /* ---- the bole is solid to its own outline, a course of it at a time: the flare, the trunk, and the head to just under
     the bowl's floor; the bowl is stood in */
  const hull = (h) => { const q = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; q.push(A(a, skin(h, a, P) + 0.02)); }   /* what turns inward is cut straight across: its outer corners only */
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), S = q.sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && cr(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
    return [...half(S), ...half(S.slice().reverse())]; };
  for (const [h0, h1, at] of [[-2, 0.7, 0.45], [0.7, 1.5, 1.1], [1.5, 2.6, 2], [2.6, 4.6, 3.4], [4.6, 8, 6], [8, 10.8, 9.4], [10.8, P.bowl - 0.15, 12.4]]) Z.prism(hull(at), g + h0 - (h0 < 0 ? 0 : 0.05), g + h1);
  Z.floor(P.x, P.z, rb, rb, 0, (lx, lz) => dish(Math.hypot(lx, lz))).in = (lx, lz) => Math.hypot(lx, lz) < rb;

  /* what is walked along the top of: a line of [x, top, z, half its width], each stretch a floor of its own; and held from
     the sides under it where `side` is given, by so much below its top */
  const way = (line, side = 0) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay, az, aw] = line[i], [bx, bY, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.02) continue;
      const yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      Z.floor(mx, mz, l / 2 + 0.08, aw, yaw, (lx) => lerp(ay, bY, sat01((lx + l / 2) / l)));
      if (side) Z.box(mx, mz, l / 2, aw * 0.92, yaw, Math.min(ay, bY) - side - 1.1 * aw, Math.min(ay, bY) - side);
    } };

  /* ---- the fallen limb: torn from the stub, its foot in the ferns, its broken end over the stub. A great log with its
     bark half gone, a branch or two snapped short; stood on along its top */
  const [sx, sz] = A(P.stub.a, oakRad(P.stub.h, P) + 0.75), stubY = g + P.stub.h;
  const [fx, fz] = A(P.ramp.a, P.ramp.r), fy = H(fx, fz);
  { const L = Math.hypot(sx - fx, sz - fz), ux = (sx - fx) / L, uz = (sz - fz) / L, N = 14, pts = [], top = [];
    for (let k = 0; k <= N; k++) { const t = k / N, bow = 0.55 * Math.sin(Math.PI * t), r = lerp(0.9, 0.7, t), y = lerp(fy + 0.35, stubY, t) + 0.12 * Math.sin(Math.PI * t), x = lerp(fx, sx, t) - uz * bow, z = lerp(fz, sz, t) + ux * bow; pts.push([x, y - r, z, r]); top.push([x, y - 0.02, z, 0.62]); }
    pts.unshift([fx - ux * 1.5, fy - 0.85, fz - uz * 1.5, 0.95]); top.unshift([fx - ux * 1.1, fy - 0.1, fz - uz * 1.1, 0.62]);
    tube(curve(pts, 34), { seg: 32, moss: 0.35, dead: 0.8, deep: 0.14, fine: 2, end: true });
    for (const [k, sd, up, l] of [[5, 1, 0.55, 2.3], [9, -1, 0.8, 1.7], [3, -1, 0.35, 1.6]]) { const [x, y, z] = pts[k], nx = -uz * sd, nz = ux * sd; tube(curve([[x, y, z, 0.3], [x + nx * l * 0.5 - ux * 0.3, y + up * l * 0.35, z + nz * l * 0.5 - uz * 0.3, 0.24], [x + nx * l - ux * 0.8, y + up * l, z + nz * l - uz * 0.8, 0.13]], 8), { seg: 10, moss: 0.3, dead: 1, end: true }); }
    way(top, 0.4);
    /* the stub it tore from: a broken shoulder of wood on the bole, splintered, its top the first step */
    const [cx, cz] = A(P.stub.a, oakRad(P.stub.h, P) - 0.7), [ox, oz] = A(P.stub.a, oakRad(P.stub.h, P) + 1.05);
    tube(curve([[cx, stubY - 1.1, cz, 1.1], [(cx + ox) / 2, stubY - 0.95, (cz + oz) / 2, 0.95], [ox, stubY - 0.82, oz, 0.8]], 6), { seg: 24, moss: 0.5, end: true });
    Z.floor(sx, sz, 0.8, 0.85, Math.atan2(-(sz - P.z), sx - P.x), stubY + 0.02);
  }

  /* ---- the stair round the bole */
  const shelves = [], snag = {};
  /* a bracket fungus: one fan of it, out `d` from the bark and `w` to each side, its top level at `y` and grown in rings,
     its lip lobed and rounded, its underside thick at the bark and pale. (Session 3560 drew each as three stacked discs
     with a white rim to each, which from the side read as striped plates) */
  const cT = [0x3f2c1d, 0x5b3b22, 0x74502e, 0x5a381f, 0x8a5a30, 0x9d6a38, 0xc79f68, 0xdcc698].map(C3), cU = [0xcdb68b, 0xb79a6c, 0x97794f, 0x6e5638].map(C3);
  const PROF = [[0, 0.1, cT[0]], [0.2, 0.07, cT[1]], [0.36, 0.045, cT[2]], [0.46, 0.02, cT[3]], [0.6, 0.035, cT[4]], [0.72, 0.015, cT[3]], [0.84, 0.02, cT[5]], [0.94, -0.02, cT[6]], [0.99, -0.08, cT[7]], [0.985, -0.15, cU[0]], [0.9, -0.2, cU[0]], [0.7, -0.3, cU[1]], [0.45, -0.5, cU[1]], [0.22, -0.8, cU[2]], [0.03, -1.05, cU[3]]];
  const conk = (a, y, d, w, thick, r) => {
    const r0 = skin(y - g, a, P) - 0.25, ox = Math.cos(a), oz = Math.sin(a), NS = 26, ph = r.range(0, 6), ph2 = r.range(0, 6), rr = [], cc = [];
    for (const [f, dy, c] of PROF) { const row = [], col = [];
      for (let s = 0; s <= NS; s++) {
        const t = (s / NS - 0.5) * Math.PI * 1.04, lobe = 1 + (0.05 * Math.sin(3 * t + ph) + 0.035 * Math.sin(7 * t + ph2)) * f, e = Math.cos(t) * d * f * lobe, q = Math.sin(t) * w * lobe * (dy < -0.18 ? Math.max(f, 0.45) : f), wave = 0.035 * f * f * Math.sin(5 * t + ph2);
        row.push([P.x + ox * (r0 + e) - oz * q, y + dy * thick + wave, P.z + oz * (r0 + e) + ox * q]); col.push(mul3(c, (0.88 + 0.12 * Math.sin(11 * t + ph)) * (0.9 + 0.2 * (0.5 + 0.5 * Math.sin(23 * t + f * 9))))); }
      rr.push(row); cc.push(col); }
    const n = 9; lay(M, rr.slice(0, n), cc.slice(0, n)); lay(M, rr.slice(n - 1), cc.slice(n - 1), { up: [ox * 0.3, -1, oz * 0.3] });
  };
  const RC = rng('oldoak:conk');
  for (const b of P.steps) {
    const y = g + b.h, rr = oakRad(b.h, P), out = [Math.cos(b.a), Math.sin(b.a)];
    if (b.limb) {
      /* the broken limb: a storm took the rest of it. It runs out level and a little crooked over the clearing, rising to
         its torn end, wide enough to walk */
      const pts = [], top = [], N = 12, r0 = rr - 1.2, tx = -out[1], tz = out[0];
      for (let k = 0; k <= N; k++) { const t = k / N, d = r0 + (b.limb + 1.2) * t, wob = 0.5 * Math.sin(t * 5) * t, r = lerp(1.05, 0.66, smooth(0, 0.8, t)) + 0.95 * Math.exp(-t / 0.11), yy = y + 0.75 * smooth(0.25, 1, t); const x = P.x + out[0] * d + tx * wob, z = P.z + out[1] * d + tz * wob; pts.push([x, yy - r, z, r]); top.push([x, yy + 0.01, z, lerp(0.85, 0.58, t)]); }
      tube(curve(pts, 32), { seg: 40, moss: 0.7, deep: 0.13, fine: 2, end: true });
      way(top, 0.3);
      snag.end = top[N].slice(0, 3); snag.a = b.a; shelves.push({ x: P.x + out[0] * (rr + 0.8), z: P.z + out[1] * (rr + 0.8), y, limb: true }); continue;
    }
    conk(b.a, y, 1.95, 1.3, 1, RC);
    /* the young ones about it, under it and to its sides: not stood on */
    for (const [da, dh, s] of [[0.2, -0.95, 0.5], [-0.17, -1.2, 0.36], [0.03, -1.5, 0.42]]) conk(b.a + da + RC.range(-0.05, 0.05), y + dh + RC.range(-0.12, 0.12), 1.7 * s, 1.35 * s, s * 0.8, RC);
    const x = P.x + out[0] * (rr + 0.75), z = P.z + out[1] * (rr + 0.75); Z.floor(x, z, 0.95, 1.26, Math.atan2(-out[1], out[0]), y + 0.04).in = (lx, lz) => ((lx + 0.95) / 1.85) ** 2 + (lz / 1.28) ** 2 < 1;
    shelves.push({ x: P.x + out[0] * (rr + 0.7), z: P.z + out[1] * (rr + 0.7), y });
  }

  /* ---- the great limbs, springing from the bowl's rim: heavy, crooked, the low ones reaching out over the clearing and
     the high ones carrying the crown's top. Each forks along its length, and its forks again. Solid along their length,
     so a glider meets them as they are drawn, and stood on where they lie level enough; the camera is kept a hand further
     off them than a body is */
  const tips = [];
  for (const L of P.limbs) {
    const RL = rng('oldoak:limb:' + L.a), dx = Math.cos(L.a), dz = Math.sin(L.a), at = (r, up, side, w) => [P.x + dx * r - dz * side, by + up, P.z + dz * r + dx * side, w], e = 3 + L.L, U = L.up, B = L.bend;
    const line = curve([at(1.7, -2.6, 0, 1.0), at(2.95, 0.1, 0, 1.36), at(3 + L.L * 0.24, U * 0.42, B * 0.5, 1.14), at(3 + L.L * 0.46, U * 0.56, B, 0.92), at(3 + L.L * 0.64, U * 0.88, B * 0.2, 0.74), at(3 + L.L * 0.84, U * 0.9, -B * 0.5, 0.52), at(e, U, -B * 0.3, 0.3)], 42);
    tube(line, { seg: 52, moss: 0.5, deep: 0.2, fine: 3 });
    for (const [t, turn, l, rise] of [[0.4, 0.9, 7, 0.7], [0.52, -0.95, 7.5, 0.6], [0.68, 0.75, 5.5, 0.45], [0.8, -0.7, 5, 0.5], [0.97, 0.55, 3.6, 0.4], [0.97, -0.5, 3.6, 0.3]]) {
      const p = line[Math.round(t * 42)], aa = L.a + turn + RL.range(-0.15, 0.15), ll = l * RL.range(0.85, 1.12), c = Math.cos(aa), s = Math.sin(aa), k = RL.range(-0.8, 0.8), r = Math.min(p[3] * 0.62, 0.5);
      const br = curve([[p[0], p[1], p[2], r], [p[0] + c * ll * 0.35 - s * k, p[1] + ll * rise * 0.25, p[2] + s * ll * 0.35 + c * k, r * 0.8], [p[0] + c * ll * 0.7 + s * k * 0.4, p[1] + ll * rise * 0.8, p[2] + s * ll * 0.7 - c * k * 0.4, r * 0.5], [p[0] + c * ll, p[1] + ll * rise, p[2] + s * ll, r * 0.24]], 12);
      tube(br, { seg: 9, moss: 0.4 }); tips.push([...br[12].slice(0, 3), RL.range(3.1, 4.1)]);
      if (l > 5) { const q = br[7], a2 = aa + (turn > 0 ? 0.8 : -0.8), l2 = ll * 0.42, e2 = [q[0] + Math.cos(a2) * l2, q[1] + l2 * 0.55, q[2] + Math.sin(a2) * l2]; tube(curve([[q[0], q[1], q[2], q[3] * 0.8], [lerp(q[0], e2[0], 0.5), q[1] + l2 * 0.2, lerp(q[2], e2[2], 0.5), q[3] * 0.55], [...e2, 0.07]], 6), { seg: 7, moss: 0.3 }); tips.push([...e2, RL.range(2.4, 3.2)]); }
    }
    tips.push([...line[42].slice(0, 3), RL.range(3.2, 4)]);
    for (let k = 4; k < 42; k++) {
      const a = line[k], b = line[k + 1], w = (a[3] + b[3]) / 2, run = Math.hypot(b[0] - a[0], b[2] - a[2]), dy = Math.abs(b[1] - a[1]), flat = run / Math.hypot(run, dy), half = dy / 2 + w * flat * 0.8, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
      const level = dy < run * 0.9;
      if (b[1] < by - 0.2) continue;
      Z.circle(x, z, w * 0.92, y - half, y + half - (level ? 0.35 : 0)); if (k < 26) Z.circle(x, z, w + 0.28, y - half - 0.2, y + half + 0.2).cam = true;
      if (level) way([[a[0], a[1] + a[3] * 0.96, a[2], a[3] * 0.7], [b[0], b[1] + b[3] * 0.96, b[2], b[3] * 0.7]]);
    }
  }

  /* ---- the chest, in the bowl between two limbs, its front to the way in from the last bracket */
  const [chx, chz] = A(P.chest.a, P.chest.r), last = P.steps[P.steps.length - 1], [lx0, lz0] = A(last.a, oakRad(last.h, P));
  const chest = { id: P.id, x: chx, z: chz, yaw: Math.atan2(-(lx0 - chx), -(lz0 - chz)), reach: P.reach };

  /* ---- deadwood the oak has dropped, mossed and going back to the ground; and fern under it all */
  for (const [a, r, turn, hl, rad] of [[2.0, 11.5, 0.9, 3.4, 0.42], [-2.2, 14, -0.4, 4.4, 0.5], [-0.5, 17, 1.6, 2.7, 0.33], [3.3, 10.5, -1.1, 2.4, 0.3]]) {
    const [x, z] = A(a, r), yaw = a + turn, c = Math.cos(yaw), s = Math.sin(yaw), top = [], pts = []; let up = 0;   /* laid straight, on the highest of the ground under it */
    const h0 = H(x - c * hl, z + s * hl), h1 = H(x + c * hl, z - s * hl); for (let k = 0; k <= 6; k++) { const t = k / 6, u = (t * 2 - 1) * hl; up = Math.max(up, H(x + c * u, z - s * u) - lerp(h0, h1, t)); }
    for (let k = 0; k <= 6; k++) { const t = k / 6, u = (t * 2 - 1) * hl, w = lerp(rad, rad * 0.8, t), y = lerp(h0, h1, t) + Math.min(up, 0.3) - 0.12, bx = x + c * u, bz = z - s * u; pts.push([bx, y + w, bz, w]); top.push([bx, y + w * 1.94, bz, w * 0.75]); }
    tube(curve(pts, 16), { seg: 16, moss: 0.95, dead: 0.8, end: true }); way(top); 
    for (let k = 0; k < 6; k++) { const p = pts[k], q = pts[k + 1]; Z.box((p[0] + q[0]) / 2, (p[2] + q[2]) / 2, hl / 6, p[3] * 0.9, yaw, Math.min(p[1], q[1]) - 2, Math.min(top[k][1], top[k + 1][1]) - 0.05); }
    const p = pts[4]; M.ink(R.pick(CONK), SURF.plain, 0.1).at(p[0], p[1], p[2], yaw).box(0.1, 0.05, rad * 0.95, 0.2, 0.04, 0.16, 0, 0.9).box(-0.3, -0.06, rad * 0.95, 0.15, 0.03, 0.13, 0, 0.9); M.m.identity();
  }
  for (let i = 0; i < 130; i++) {
    const a = R.range(0, TAU), r = R.range(oakRad(0, P) + 1.4, 25), [x, z] = A(a, r), y = H(x, z), s = R.range(0.45, 0.9), yaw = R.range(0, TAU), n = 7;
    if (Math.hypot(x - fx, z - fz) < 2.5) continue;
    M.ink(R.pick(FERN), SURF.plain, 0.15);
    /* each frond in two lengths, up and then arched over, tapering to its tip */
    for (let f = 0; f < n; f++) {
      const t = yaw + f / n * TAU + R.range(-0.2, 0.2), c = Math.cos(t), d = Math.sin(t), at = (o, u, w) => [x + c * s * o - d * s * w, y + s * u, z + d * s * o + c * s * w], b = [at(0.05, 0, 0.03), at(0.05, 0, -0.03)], m = [at(0.65, 0.62, 0.15), at(0.65, 0.62, -0.15)], e = at(1.3, 0.42, 0);
      M.quad(b[0], b[1], m[1], m[0], 0.6, 0.6, 1, 1, 0, 0, 0.12, 0.12); M.quad(b[1], b[0], m[0], m[1], 0.5, 0.5, 0.8, 0.8, 0, 0, 0.12, 0.12); M.tri(m[0], m[1], e, 1, 1, 1.1); M.tri(m[1], m[0], e, 0.8, 0.8, 0.85);
    }
  }
  /* the toadstools, a ring of them in the leaf litter west of the bole */
  { const [rx, rz] = A(P.ring.a, P.ring.r);
    for (let i = 0; i < 21; i++) { const a = i / 21 * TAU + R.range(-0.1, 0.1), [x, z] = [rx + Math.cos(a) * 2.4, rz + Math.sin(a) * 2.4], y = H(x, z), h = R.range(0.12, 0.26), c = R.range(0.09, 0.16);
      M.ink(STEM, SURF.plain, 0.08).at(x, y - 0.02, z, 0).drum(0, 0, 0, 0.026, 0.022, h, 5, false, 0.9);
      M.ink(R.pick(CAP), SURF.plain, 0.1).drum(0, h - 0.02, 0, c, 0.01, c * 0.7, 7, false, 0.8); }
    M.m.identity(); }

  const mesh = M.mesh('oldoak'); scene.add(mesh);
  /* the crown: the wood's broad leaf on puffs of its own (as the swallow hole's ash is made), a mass at each limb's and
     each fork's end with a lesser one or two against it, and the sky between them; high enough that one in the bowl is
     under it, not in it */
  const mat = G.flora && G.flora.made.leafMats.broad;
  if (mat) {
    const RP = rng('oldoak:puffs'), puffs = [], low = P.bowl + 5.6;
    for (const [x, y, z, r] of tips) {
      const cy = Math.max(y - g + r * 0.25, low + r * 0.5); puffs.push({ c: V(x - P.x, cy, z - P.z), r: V(r, r * 0.66, r), dense: 8 });
      for (let k = 0; k < 2; k++) { const a = RP.range(0, TAU), q = r * RP.range(0.5, 0.68); puffs.push({ c: V(x - P.x + Math.cos(a) * r * 0.85, Math.max(cy + RP.range(-0.3, 0.75) * r, low + q * 0.6), z - P.z + Math.sin(a) * r * 0.85), r: V(q, q * 0.72, q), dense: 9 }); }
    }
    const m = new THREE.Mesh(crownGeo(puffs, rng('oldoak:crown'), [[0.11, 0.195, 0.044], [0.095, 0.17, 0.04], [0.13, 0.215, 0.048], [0.085, 0.155, 0.04]], 0.42), mat);
    m.name = 'oldoak:crown'; m.position.set(P.x, g, P.z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
  }
  return { mesh, chest, shelves, snag, bowl: by, ground: g };
}
