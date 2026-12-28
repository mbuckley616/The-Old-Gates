/* global THREE */
// The glass-carrier's snail (Session 3900; world/roadside.js). On the Coast's country road a snail as big as a cart, with two panniers of glass and its driver asleep
// on it under a hat, has come to a line of spilled salt and will not cross. Nobody has told the driver. Walk through the salt and it scatters; when the way is clear
// the snail goes on, at a third of a metre a second, and it goes on from then: where it is is read off the day and the hour, so it is further along whenever you come
// by, and on its way back another time. What was stuck to it is left where it stood. It can be climbed on, and carries you (world/deck.js). Touch an eye and it goes in
import { G } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { Deck } from './deck.js';
import { angDelta, damp, sat, smooth, TAU } from '../core/util.js';
import { SURF } from './kit.js';
import { near, road, stretch } from './roadside.js';
import { REST } from './ironhaven-roomfolk-poses.js';
import { Wayfarer } from './roadside-person.js';

export const SNAIL = { from: [-318, 135], to: [-394, 227], salt: 0.42, pace: 0.34, lane: 1.05, piles: 8, wide: 2.05, foot: 0.62, starts: 4 };
const FLESH = 0x9c8a6a, ROPE = 0xb7a67c;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), _v = v3();
/* a round thing drawn smooth: `P(i, j)` its points, i from 0 to `ni` along it and j about it, `col(i, j)` what colour each is. The normals are the shape's own */
const _c = new THREE.Color(), _a = v3(), _b = v3(), _n = v3();
export function smoothSkin(B, P, ni, nj, col, out, surf = SURF.plain) {
  const pt = [], no = [], co = []; for (let i = 0; i <= ni; i++) for (let j = 0; j < nj; j++) { pt.push(P(i, j)); _c.set(col(i, j)); co.push([_c.r, _c.g, _c.b]); } const at = (i, j) => Math.max(0, Math.min(ni, i)) * nj + ((j % nj) + nj) % nj;
  for (let i = 0; i <= ni; i++) for (let j = 0; j < nj; j++) { const a = pt[at(i + 1, j)], b = pt[at(i - 1, j)], c = pt[at(i, j + 1)], d = pt[at(i, j - 1)]; _a.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); _b.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]); _n.crossVectors(_a, _b); const o = out(i), q = pt[at(i, j)]; if (_n.lengthSq() < 1e-14) _n.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]); /* (a pole: every point of its ring is the one) */ _n.normalize(); if (_n.x * (q[0] - o[0]) + _n.y * (q[1] - o[1]) + _n.z * (q[2] - o[2]) < 0) _n.negate(); no.push([_n.x || 0, _n.y || 0, _n.z || 0]); }
  const put = (k) => B.corner(...pt[k], ...no[k], ...co[k], surf); for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); const A = pt[a], Bb = pt[b], C = pt[c]; _a.set(Bb[0] - A[0], Bb[1] - A[1], Bb[2] - A[2]); _b.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); _n.crossVectors(_a, _b); const N = no[a]; if (_n.x * N[0] + _n.y * N[1] + _n.z * N[2] >= 0) { put(a); put(b); put(c); put(a); put(c); put(d); } else { put(a); put(c); put(b); put(a); put(d); put(c); } }
}
/* rows of [z, y middle, half wide, half high], the foot flat under them, run smoothly into each other */
const along = (rows, n) => (i) => { const f = i / n * (rows.length - 1), k = Math.min(rows.length - 2, Math.floor(f)), t = f - k, g = (q) => rows[Math.max(0, Math.min(rows.length - 1, q))]; return rows[0].map((_, m) => { const a = g(k - 1)[m], b = g(k)[m], c = g(k + 1)[m], d = g(k + 2)[m]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); }); };
const mix = (a, b, k) => { _c.set(a); _n.set(_c.r, _c.g, _c.b); _c.set(b); return new THREE.Color(_n.x + (_c.r - _n.x) * k, _n.y + (_c.g - _n.y) * k, _n.z + (_c.b - _n.z) * k); };
/* a snail's hide: darker along the back, pale toward the foot, pebbled all over */
const hide = (i, j, seg) => { const u = 0.5 + 0.5 * Math.sin(j / seg * TAU), r = ((Math.sin(i * 91.7 + j * 37.1) * 43758.5453) % 1 + 1) % 1; return mix(mix(0xb09a72, 0x5c4b36, u), 0x3e3226, r * r * 0.5); };
const now = () => S.w.day * 24 + G.sky.hour;

road({ id: 'snail', region: 'coast', at: [-354, 180], far: 150, build(K) {
  const way = stretch('coast', 'bank', ...SNAIL.from, ...SNAIL.to), A = SNAIL, L = way.len, r = A.lane, turnL = Math.PI * r, loop = 2 * L + 2 * turnL, s0 = L * A.salt;
  /* its round: out on the right of the road, about, and back on the other side. u metres along it: [x, z, yaw] */
  const on = (u) => { u = ((u % loop) + loop) % loop; const P = (s, k, w) => { const q = way.at(s); return [q.x + q.rx * k, q.z + q.rz * k, Math.atan2(-q.ux * w, -q.uz * w)]; }; if (u < L) return P(u, r, 1); u -= L; if (u < turnL) { const q = way.at(L), a = u / r, c = Math.cos(a), s = Math.sin(a); return [q.x + q.rx * r * c + q.ux * r * s, q.z + q.rz * r * c + q.uz * r * s, Math.atan2(-(q.ux * c - q.rx * s), -(q.uz * c - q.rz * s))]; } u -= turnL; if (u < L) return P(L - u, -r, -1); u -= L; const q = way.at(0), a = u / r, c = Math.cos(a), s = Math.sin(a); return [q.x - q.rx * r * c - q.ux * r * s, q.z - q.rz * r * c - q.uz * r * s, Math.atan2(q.ux * c - q.rx * s, q.uz * c - q.rz * s)]; };
  const M = K.M(71), sq = way.at(s0), stuck = s0 - 2.45, side = (k, f = 0) => [sq.x + sq.rx * k + sq.ux * f, sq.z + sq.rz * k + sq.uz * f];
  /* the sack it came out of, split, and the wheel's mark where a cart went on without it */
  { const [x, z] = side(-2.9, 0.5), y = K.y(x, z); M.at(x, y, z, 0.8).ink(0xa89468, SURF.cloth).box(0, 0.16, 0, 0.42, 0.17, 0.24).box(0.34, 0.12, 0.02, 0.2, 0.13, 0.2, 0.3).ink(0x6e5a3a, SURF.cloth).box(-0.44, 0.15, 0, 0.05, 0.07, 0.08).ink(0xf2f0ea, SURF.plain, 0.03).box(0.52, 0.05, 0.06, 0.2, 0.06, 0.17, 0.5).box(0.68, 0.02, 0.16, 0.14, 0.04, 0.12, 1.1); K.Z.box(x, z, 0.45, 0.25, 0.8, y - 1, y + 0.32); } K.still(M);
  /* the salt, a heap at a time across the road and a little over each side of it */
  const heaps = []; for (let i = 0; i < A.piles; i++) { const k = -A.wide + i / (A.piles - 1) * 2 * A.wide, [x, z] = side(k, Math.sin(i * 2.1) * 0.12), y = K.y(x, z), B = K.M(72 + i), n = 14; B.at(0, 0, 0).ink(0xffffff, SURF.plain, 0.02); const P = (q, j) => { const a = j / n * TAU, w = [0.015, 0.12, 0.26, 0.44][q] * (0.82 + 0.22 * Math.sin(j * 1.35 + i * 1.9)), h = [0.17, 0.14, 0.06, -0.015][q] * (0.85 + 0.1 * (i % 3)); return [Math.cos(a) * w, h + 0.015 + K.y(x + Math.cos(a) * w, z + Math.sin(a) * w) - y, Math.sin(a) * w]; };
    smoothSkin(B, P, 3, n, (q, j) => ((q * 5 + j * 3) % 4 ? 0xffffff : 0xe6e6e2), () => [0, -0.6, 0]); for (let j = 0; j < 14; j++) { const a = j * 2.4 + i, w = 0.38 + 0.3 * (((j * 7 + i * 3) % 10) / 10), gx = Math.cos(a) * w, gz = Math.sin(a) * w; B.box(gx, K.y(x + gx, z + gz) - y + 0.012, gz, 0.012 + (j % 3) * 0.006, 0.01, 0.014, a); } heaps.push({ m: K.live(B, x, y, z), x, y, z, k: 1, gone: false }); }

  /* ---- the snail, about the ground under its middle, its head to -z */
  const F = K.M(90); F.at(0, 0, 0); const R = (i, j) => ((Math.sin(i * 91.7 + j * 37.1) * 43758.5453) % 1 + 1) % 1;
  { const G = along([[2.2, 0.03, 0.02, 0.02], [1.8, 0.07, 0.24, 0.09], [1.3, 0.15, 0.42, 0.2], [0.6, 0.26, 0.55, 0.36], [-0.2, 0.32, 0.58, 0.44], [-0.9, 0.34, 0.5, 0.42], [-1.35, 0.4, 0.38, 0.38], [-1.62, 0.48, 0.28, 0.32], [-1.75, 0.5, 0.05, 0.05]], 34);
    smoothSkin(F, (i, j) => { const [z, y, w, h] = G(i), a = j / 22 * TAU, q = Math.sin(a), n = 1 + 0.02 * Math.sin(i * 2.3 + j * 1.9); return [Math.cos(a) * w * n, Math.max(0.012, y + q * h * n), z]; }, 34, 22, (i, j) => hide(i, j, 22), (i) => { const [z, y] = G(i); return [0, y, z]; }); }
  /* the skirt of its foot, frilled */
  for (const k of [-1, 1]) for (let i = 0; i < 16; i++) { const z = -1.3 + i * 0.205, w = (t) => 0.62 - Math.pow(Math.abs(t - 0.05) / 2.2, 2.2) * 0.5 + 0.03 * Math.sin(t * 14), Q = [[k * (w(z) - 0.24), 0.13, z], [k * (w(z + 0.205) - 0.24), 0.13, z + 0.205], [k * w(z + 0.205), 0.012, z + 0.205], [k * w(z), 0.012, z]]; if (k < 0) Q.reverse(); F.ink(0xb09c76, SURF.plain, 0.05).quad(...Q); }
  /* the shell: a horn wound up on itself three times, banded, its mouth forward over the back */
  let inShell; { const turns = 2.9, n = 84, C = [0, 1.28, 0.28], at = (i) => { const u = i / n, t = u * turns * TAU, g = Math.exp((u - 1) * 2.45), a = -t + turns * TAU - 1.05, w = 0.8 * g, q = 0.56 * g + 0.02; return { c: [0.13 * (1 - g) - 0.02, C[1] + Math.sin(a) * w, C[2] - Math.cos(a) * w], a, q, u }; }, P = (o, j) => { const b = j / 20 * TAU, x = Math.sin(b) * o.q * 0.86, d = Math.cos(b) * o.q; return [o.c[0] + x, o.c[1] + Math.sin(o.a) * d, o.c[2] - Math.cos(o.a) * d]; };
    /* how deep a point of the snail's own frame is in the shell (metres; less than nothing outside it): what the check asks of the one who sits before it */
    inShell = (x, y, z) => { let m = -9; for (let i = 0; i <= n; i++) { const o = at(i); m = Math.max(m, o.q - Math.hypot((x - o.c[0]) / 0.86, y - o.c[1], z - o.c[2])); } return m; };
    /* cream, with two dark bands that run the length of it, and the ribs of its growing */
    smoothSkin(F, (i, j) => P(at(i), j), n, 20, (i, j) => { const d = Math.min(j, 20 - j), rib = 0.5 + 0.5 * Math.sin(i * 1.55); return mix(d >= 2 && d <= 3 ? 0x6e4424 : d >= 7 && d <= 8 ? 0x8a5c34 : 0xd2bf98, 0x7a5a38, 0.1 + 0.2 * rib); }, (i) => at(i).c); { const b = at(n); for (let j = 0; j < 20; j++) { F.ink(0x4a3426, SURF.plain, 0.04); F.tri(P(b, j), b.c, P(b, j + 1)); } } }
  /* what it carries: a rope each way over the shell, a pannier to each side, straw, and the necks of bottles */
  const rope = (pts, w = 0.022) => { F.ink(ROPE, SURF.cloth, 0.06); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; for (const [dx, dy, dz] of [[0, 0, w], [0, 0, -w]]) { F.quad([a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0] + dx, b[1] + dy, b[2] + dz], [a[0] + dx, a[1] + dy, a[2] + dz]); F.quad([a[0], a[1], a[2] + dz], [b[0], b[1], b[2] + dz], [b[0], b[1], b[2] - w], [a[0], a[1], a[2] - w]); } } };
  for (const z of [0.1, 0.48]) { const half = [[0.8, 1.22], [0.62, 1.5], [0.47, 1.76], [0.42, 1.94], [0.32, 2.12], [0.18, 2.23], [0, 2.265]]; rope([...half.map(([x, h]) => [x, h, z]), ...half.slice(0, -1).reverse().map(([x, h]) => [-x, h, z])]); }
  const GL = [0x3f8a7c, 0x4d86a8, 0x6fae74, 0xb7843c, 0x7fc0c4];
  for (const k of [-1, 1]) { const x = k * 0.8, z = 0.32; for (let c = 0; c < 5; c++) for (let j = 0; j < 12; j++) { const P = (t, h) => { const a = t / 12 * TAU, w = 0.27 + h * 0.13; return [x + Math.cos(a) * w * 0.82, 0.62 + h * 0.62, z + Math.sin(a) * w * 1.35]; }; F.ink((c + j) % 2 ? 0x9a7a48 : 0x80633a, SURF.thatch, 0.1); F.quad(P(j + 1, c / 5), P(j, c / 5), P(j, (c + 1) / 5), P(j + 1, (c + 1) / 5)); if (c === 4) { F.ink(0xcbb36a, SURF.thatch, 0.14); F.tri(P(j + 1, 0.94), P(j, 0.94), [x, 1.26, z]); } if (!c) { F.ink(0x5c4628, SURF.thatch); F.tri(P(j, 0), P(j + 1, 0), [x, 0.6, z]); } }
    for (let i = 0; i < 7; i++) { const bx = x + (R(i, k + 3) - 0.5) * 0.36, bz = z + (i / 6 - 0.5) * 0.74, h = 0.12 + R(i, 7) * 0.12; F.ink(GL[(i * 2 + (k > 0 ? 1 : 0)) % 5], SURF.plain, 0.12).drum(bx, 1.2, bz, 0.052, 0.05, h * 0.6, 7).drum(bx, 1.2 + h * 0.6, bz, 0.05, 0.02, 0.05, 7, false).drum(bx, 1.24 + h * 0.6, bz, 0.019, 0.019, 0.07, 6); F.ink(0x7a5a38, SURF.wood).drum(bx, 1.31 + h * 0.6, bz, 0.016, 0.018, 0.025, 6); } }
  /* a pad where its driver sits, behind the neck and against the shell's mouth */
  F.ink(0x9a4634, SURF.cloth).box(0, 0.79, -1.06, 0.34, 0.05, 0.25).ink(0xd2b468, SURF.cloth).box(0, 0.8, -1.31, 0.35, 0.05, 0.02);
  const body = K.live(F, 0, 0, 0);
  /* the head by itself, from the neck, and two long eyes and two short feelers that are each their own */
  const H = K.M(91); H.at(0, 0, 0); { const G = along([[0.5, -0.06, 0.05, 0.05], [0.36, -0.04, 0.27, 0.3], [0.1, 0, 0.31, 0.34], [-0.18, 0.05, 0.27, 0.29], [-0.42, 0.06, 0.25, 0.25], [-0.62, 0.02, 0.2, 0.2], [-0.74, -0.03, 0.12, 0.13], [-0.79, -0.05, 0.01, 0.01]], 24);
    smoothSkin(H, (i, j) => { const [z, y, w, h] = G(i), a = j / 18 * TAU; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; }, 24, 18, (i, j) => hide(i, j, 18), (i) => { const [z, y] = G(i); return [0, y, z]; }); } H.ink(0x5a4a36, SURF.plain).box(0, -0.1, -0.745, 0.07, 0.012, 0.03);
  const head = K.live(H, 0, 0, 0), stalk = (long, k) => { const T = K.M(92 + (long ? 0 : 2) + (k > 0 ? 1 : 0)); T.at(0, 0, 0).ink(FLESH, SURF.plain, 0.08).drum(0, -0.03, 0, long ? 0.05 : 0.036, long ? 0.028 : 0.022, long ? 0.62 : 0.24, 7); if (long) T.ink(0x14100c, SURF.plain, 0.02).drum(0, 0.57, 0, 0.034, 0.05, 0.04, 8, false, 1).drum(0, 0.61, 0, 0.05, 0.03, 0.045, 8); const m = K.live(T, 0, 0, 0); head.add(m); m.position.set(k * (long ? 0.13 : 0.12), long ? 0.24 : 0.02, long ? -0.42 : -0.66); m.rotation.order = 'YXZ'; m.userData = { k, long, in: 0 }; return m; };
  const eyes = [stalk(true, 1), stalk(true, -1)], feels = [stalk(false, 1), stalk(false, -1)]; body.add(head); head.position.set(0, 0.56, -1.6);
  /* what is solid of it goes with it */
  const deck = new Deck('coast:snail', 'coast', { out: () => 1e9, reach: 4.2, low: -1e6 }), D = deck.body, ring = (cx, cz, w, l, n = 8) => [...Array(n)].map((_, i) => [cx + Math.cos((i + 0.5) / n * TAU) * w, cz + Math.sin((i + 0.5) / n * TAU) * l]);
  D.prism(ring(0, 0.1, 0.56, 1.75), -1, 0.62, 0.62); D.prism(ring(0, 0.3, 0.42, 1.0), -1, 2.25, 2.2); D.prism(ring(0, -1.95, 0.27, 0.5), -1, 0.86, 0.8); D.prism(ring(0, -1.12, 0.3, 0.38), -1, 1.6, 1.55); for (const k of [-1, 1]) D.prism([[k * 0.38, -0.2], [k * 1.1, -0.2], [k * 1.1, 0.84], [k * 0.38, 0.84]], 0.55, 1.34, 1.3); /* (a pannier has a top, or one who comes down on it goes through into the shell) */
  /* the driver, and the hat */
  const man = new Wayfarer(K, 'glassman', { skin: 0xb98058, hair: 0x4a3a2c, hairStyle: 'short', beard: 0x4a3a2c, tunic: 0xd8cba8, sleeve: 0xd8cba8, trousers: 0x5f7f8c, boots: 0x7a5636, leather: 0x7a5636, trim: 0xb4553e, skirt: 'tunic', bulk: 1.12 }, { scale: 0.98, wide: 0 }); man.does = 'sleep';
  const HT = K.M(97); HT.at(0, 0, 0).ink(0xd9bd6c, SURF.thatch, 0.1).drum(0, 0, 0, 0.23, 0.225, 0.015, 14, true, 0.8, true).drum(0, 0.012, 0, 0.134, 0.106, 0.112, 14).ink(0xa8432e, SURF.cloth).drum(0, 0.014, 0, 0.138, 0.134, 0.03, 14, false); const hat = K.live(HT, 0, 0, 0); man.anim.b.head.add(hat); hat.position.set(0, 0.155, 0.005); hat.rotation.set(-0.14, 0, 0);
  let wake = 0; man.pose = (P, t) => { const b = Math.sin(t * 1.25); P.rw = P.lw = 1; P.rh.set(0.07, 0.98 + 0.008 * b - 0.62, -0.23); P.lh.set(-0.09, 1.0 + 0.008 * b - 0.62, -0.21); P.rd.set(-1, 0.1, -0.2); P.lean = -0.1; P.head = -0.34 + 0.03 * b + wake * 0.4; };
  man.rest = { kind: 'sit', k: 1, h: 0.0, pose: (P, A, e, h, hy) => { const y = REST.deep(P, A, e, h, hy); A.f0.set(0.13, 0.07, -0.46); A.f1.set(-0.12, 0.07, -0.42); P.lean = -0.05; return y; } };   /* he sits clear of the shell, before it, and leans back until he touches it (his note: "Man on the snail is inside of the snail shell"; Session 3957) */
  /* its shining road, twenty steps of it, laid where it has been */
  const T = 22, tg = new THREE.BufferGeometry(), tp = new Float32Array(T * 6), ti = []; tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); { const ta = new Float32Array(T * 2); for (let i = 0; i < T; i++) ta[i * 2] = ta[i * 2 + 1] = 1 - i / (T - 1); tg.setAttribute('k', new THREE.BufferAttribute(ta, 1)); } for (let i = 0; i + 1 < T; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ti);
  const shine = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uL: { value: 1 } }, vertexShader: 'attribute float k; varying float vK; varying vec3 vP; void main(){ vK = k; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uL; varying float vK; varying vec3 vP; void main(){ float s = 0.5 + 0.5 * sin(vP.x * 9.0 + sin(vP.z * 7.0) * 2.0); gl_FragColor = vec4(vec3(0.62, 0.70, 0.74) * uL, vK * (0.08 + 0.2 * s)); }' })); shine.frustumCulled = false; shine.renderOrder = 2; K.group.add(shine);
  let laid = -1e9; const layShine = (u) => { if (Math.abs(u - laid) < 0.12) return; laid = u; for (let i = 0; i < T; i++) { const [x, z, a] = on(u - 0.3 - i * 0.42), c = Math.cos(a), s = Math.sin(a), y = Math.max(K.y(x + c * 0.4, z - s * 0.4), K.y(x - c * 0.4, z + s * 0.4), K.y(x, z)) + 0.035; tp[i * 6] = x + c * 0.4; tp[i * 6 + 1] = y; tp[i * 6 + 2] = z - s * 0.4; tp[i * 6 + 3] = x - c * 0.4; tp[i * 6 + 4] = y; tp[i * 6 + 5] = z + s * 0.4; } tg.attributes.position.needsUpdate = true; };

  let u = stuck, at = null, feel = 0, clink = 0, wet = 0, seen = false, t = 0; const st = { get u() { return u; }, heaps, deck, head, eyes, on, man, body, inShell, L, loop, s0, stuck };
  /* where it has got to: it starts slowly, and then does not stop */
  const place = () => { if (at === null) return stuck; const s = Math.max(0, now() - at) * 100; return stuck + A.pace * (s < A.starts ? s * s / (2 * A.starts) : s - A.starts / 2); };
  const setAt = (jump) => { const [x, z, a] = on(u), c = Math.cos(a), s = Math.sin(a), f = K.y(x - s * 1.5, z - c * 1.5), b = K.y(x + s * 1.5, z + c * 1.5), l = K.y(x - c * 0.5, z + s * 0.5), rr = K.y(x + c * 0.5, z - s * 0.5), y = (f + b) / 2 + 0.01; deck.set(x, y, z, a, Math.atan2(f - b, 3), Math.atan2(rr - l, 1), jump); body.position.set(x, y, z); body.rotation.set(Math.atan2(f - b, 3), a, Math.atan2(rr - l, 1)); body.updateMatrixWorld(true); };
  const clear = () => { K.set(); K.set('at', now()); at = flag('rs:snail:at'); wake = 1; };
  return {
    st,
    sync() { const done = K.is(); at = done ? +flag('rs:snail:at') || 0 : null; for (const h of heaps) { h.gone = !!done; h.k = done ? 0 : 1; h.m.visible = !done; } u = place(); laid = -1e9; setAt(true); layShine(u); seen = false; wake = 0; },
    tick(dt, d) {
      t += dt; const p = G.player, was = u; u = place(); const moved = u - was, jump = !seen || Math.abs(moved) > 1.5; seen = true; const here = near(body.position.x, body.position.z); if (here < 30) deck.lay(); else if (deck.on) deck.lift();
      setAt(jump); if (deck.on) deck.step(dt); layShine(u); shine.material.uniforms.uL.value = 0.25 + 0.9 * sat(G.sky.sunDir ? G.sky.sunDir.y * 2.5 + 0.1 : 1);
      /* the salt: it goes from under your feet, further the faster you go */
      if (at === null) { let left = 0; const v = Math.hypot(p.vel.x, p.vel.z); for (const h of heaps) { if (h.gone) { if (h.k > 0) { h.k = Math.max(0, h.k - dt * 4); h.m.scale.set(1 + (1 - h.k) * 0.8, Math.max(h.k, 0.02), 1 + (1 - h.k) * 0.8); h.m.visible = h.k > 0; } continue; } left++; if (p.grounded && v > 0.5 && Math.hypot(p.pos.x - h.x, p.pos.z - h.z) < A.foot + (p.mode === 'roll' ? 0.35 : 0)) { h.gone = true; K.burst(h.x, h.y + 0.12, h.z, 0xf4f2ec, 16, 1.6 + v * 0.25, 0.05); K.say('road_salt', h.x, h.y, h.z, 0.8); } } if (!left) clear(); }
      else for (const h of heaps) if (h.k > 0) { h.k = Math.max(0, h.k - dt * 4); h.m.scale.y = Math.max(h.k, 0.02); h.m.visible = h.k > 0; }
      const going = at !== null, s = (now() - (at || 0)) * 100;
      if (going && s > 3.2 && s - dt * 1.05 <= 3.2 && here < 25) G.emit('note', '“Mm? Are we there?”');
      if (going && !K.is('left') && u > stuck + 4.4) { K.set('left'); const [x, z] = on(stuck + 0.6); K.pay(x, K.y(x, z) + 0.15, z, 1, { up: 0.12 }); }
      wake = damp(wake, 0, 0.5, dt);
      /* the head: at the salt it reaches, tastes and thinks better of it; going, it swings a little from side to side */
      feel += dt; const c = (feel % 6.5) / 6.5, reach = going ? 0 : smooth(0.1, 0.4, c) * (1 - smooth(0.52, 0.58, c)), back = going ? 0 : smooth(0.52, 0.58, c) * (1 - smooth(0.7, 0.95, c)); if (!going && c > 0.52 && c - dt / 6.5 <= 0.52 && here < 25) K.say('road_snail', body.position.x, body.position.y + 0.5, body.position.z, 0.6);
      head.position.set(0, 0.56 - 0.17 * reach + 0.05 * back, -1.6 - 0.2 * reach + 0.24 * back); head.rotation.set(-0.3 * reach + 0.12 * back + 0.02 * Math.sin(t * 0.9), (going ? 0.16 : 0.1) * Math.sin(t * 0.43), 0); const br = 1 + 0.012 * Math.sin(t * 1.1); body.scale.set(1, 1, going ? 1 + 0.014 * Math.sin(u * 5) : br);
      /* the eyes: each on its own way, both on you when you are close; and in, if you are at them */
      const yaw = body.rotation.y; for (const e of [...eyes, ...feels]) { const q = e.userData; e.getWorldPosition(_v); const dx = p.pos.x - _v.x, dy = p.pos.y + 1.5 - _v.y, dz = p.pos.z - _v.z, l = Math.hypot(dx, dz), touch = l < (q.long ? 0.85 : 0.7) && Math.abs(dy) < 1.8, wantIn = touch ? 0.86 : back > 0.2 ? 0.45 : 0; if (touch && q.in < 0.3 && q.long && !q.was) { K.say('road_snail', _v.x, _v.y, _v.z, 0.7); } q.was = touch; q.in = damp(q.in, wantIn, wantIn > q.in ? 14 : 0.9, dt); e.scale.set(1 + q.in * 0.2, 1 - q.in, 1 + q.in * 0.2);
        const mine = Math.sin(t * (q.k > 0 ? 0.7 : 0.53) + q.k) * 0.3, rel = l < 9 && !p.dead ? Math.max(-1.6, Math.min(1.6, angDelta(yaw, Math.atan2(-dx, -dz)))) : mine; q.yaw = damp(q.yaw || 0, rel, 2.5, dt); e.rotation.set(q.long ? -0.32 - 0.1 * Math.sin(t * 0.8 + q.k) : -1.35, q.yaw, -q.k * 0.24); }
      /* the driver goes where it goes */
      _v.set(0, 0.83, -1.195).applyMatrix4(body.matrixWorld); man.pos.set(_v.x, _v.y, _v.z); man.fixed = true; man.yaw = yaw; man.rig.root.rotation.set(0, yaw, 0); man.update(dt, here); man.rig.root.quaternion.copy(body.quaternion);   /* on a slope with it, or the shell leans into him */
      if (here < 30 && going) { if ((clink -= dt) <= 0) { clink = 1.1 + Math.random() * 2.4; K.say('road_glass', body.position.x, body.position.y + 1.2, body.position.z, 0.35); } if ((wet -= dt) <= 0) { wet = 3 + Math.random() * 3; K.say('road_snail', body.position.x, body.position.y, body.position.z, 0.3); } }
    },
  };
} });
