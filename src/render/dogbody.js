/* global THREE */
// A dog, near enough to be patted (Session 3980; the Coast's old town had one of balls before it, Session 3736): an old, rough-coated, long-legged village dog, 0.64 m at
// the shoulder. One skin runs from the rump over haunch, waist, ribs and neck to the nose; the legs are let into it, with an elbow that points back, a knee that points
// forward and a hock that stands behind; ears that fold over at their middle; a tail with feather on it. The coat is broken in colour corner by corner, and by the pixel in
// streaks that lie the way the hair does; locks of it stand off the ruff, the belly, the breeches, the tail, the brows and the chin.
// Its bones lie side by side, none hung from another: each is put where the pose says, and the legs are worked out from where the paws are, so a paw on the ground stays there.
// Whoever keeps a dog says where it is (`x`, `y`, `z`, `yaw`), how it is (`k`: sit, lie, wag and go, each 0 to 1; `look`, how far its head is turned), and calls `draw`; its stride
// is worked out from the ground it covers. Where it goes and what it wants is its keeper's: `Dog` in world/coast-court-life.js, and in world/wickstreet-crowd.js.
import { G } from '../game/ctx.js';
import { Builder, keptShape, mix, norm, shade } from '../actors/builder.js';
import { lambert, RIM } from './shared.js';
import { clamp, damp, lerp, sat, smooth, TAU } from '../core/util.js';

/* back, side, under, the darkest, and the grey of an old face */
export const COATS = {
  tan: { back: 0x5a3a20, side: 0x94683c, under: 0xc4a273, dark: 0x2c1c10, old: 0xb9a68a, sock: 0xb08a5a, eye: 0x4a2810 },
  grey: { back: 0x46403a, side: 0x857a6c, under: 0xb0a596, dark: 0x1e1a17, old: 0xaaa194, sock: 0xb4a998, eye: 0x4c2c10 },
};
/* ---- the shape. The trunk's outline from the side, rump to nose: the top's height and place, the underside's, half the width; and whose bone it goes with */
const P = { hips: [0.56, 0.2], chest: [0.53, -0.16], neck: [0.6, -0.25], head: [0.795, -0.395] };
const SIDE = [
  [0.578, 0.345, 0.5, 0.36, 0.026], [0.606, 0.315, 0.42, 0.352, 0.07], [0.628, 0.23, 0.392, 0.27, 0.096], [0.634, 0.12, 0.41, 0.15, 0.09], [0.628, 0.02, 0.386, 0.03, 0.098], [0.632, -0.08, 0.352, -0.075, 0.108],
  [0.648, -0.155, 0.333, -0.18, 0.106], [0.664, -0.205, 0.372, -0.285, 0.092], [0.706, -0.245, 0.462, -0.338, 0.084], [0.775, -0.284, 0.562, -0.366, 0.071], [0.832, -0.32, 0.65, -0.396, 0.062],
  [0.866, -0.36, 0.704, -0.425, 0.061], [0.877, -0.416, 0.722, -0.448, 0.067], [0.868, -0.468, 0.734, -0.48, 0.062], [0.835, -0.504, 0.74, -0.508, 0.048], [0.82, -0.542, 0.743, -0.545, 0.041], [0.812, -0.588, 0.747, -0.588, 0.036], [0.8, -0.618, 0.757, -0.612, 0.024],
];
const BONE = [[0, 'hips'], [3.1, 'hips'], [5.2, 'chest'], [6, 'chest'], [9.4, 'neck'], [9.7, 'neck'], [11.4, 'head'], [17, 'head']];
const across = (u) => { const n = SIDE.length, i = Math.min(n - 2, Math.floor(u)), t = u - i, g = (q) => SIDE[clamp(q, 0, n - 1)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b.map((v, m) => v + 0.5 * t * (c[m] - a[m] + t * (2 * a[m] - 5 * v + 4 * c[m] - d[m] + t * (3 * (v - c[m]) + d[m] - a[m])))); };
const bonesAt = (u) => { let i = 0; while (i < BONE.length - 2 && BONE[i + 1][0] < u) i++; const [a, p] = BONE[i], [b, q] = BONE[i + 1]; if (p === q) return [p, 1]; const t = smooth(0, 1, (u - a) / (b - a)); return [p, 1 - t, q, t]; };
/* a point of the skin: `u` along it, `a` round it (0 its left side, a quarter turn its back) */
const skin = (u, a, k = 1) => { const [ty, tz, by, bz, w] = across(u), s = Math.sin(a), c = Math.cos(a), h = 0.5 + 0.5 * s * k, low = u > 3 && u < 8 && s < 0 ? 1 - 0.22 * s * s : 1; return [Math.sign(c) * Math.pow(Math.abs(c), 0.86) * w * low * k, by + (ty - by) * h, bz + (tz - bz) * h]; };
const out = (u, a) => { const e = 0.02, p = skin(u, a - e), q = skin(u, a + e), r = skin(Math.max(0, u - e * 3), a), s = skin(Math.min(17, u + e * 3), a), x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = [s[0] - r[0], s[1] - r[1], s[2] - r[2]], n = norm([x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]), m = across(u); return n[0] * Math.cos(a) + n[1] * Math.sin(a) * Math.sign(m[0] - m[2]) < 0 ? n.map((v) => -v) : n; };
/* where each leg's joints are at rest, on its left side (x over nought): the top, the joint, the wrist or the hock, the knuckles, the toe */
const FORE = [[0.07, 0.47, -0.235], [0.078, 0.348, -0.15], [0.076, 0.158, -0.168], [0.077, 0.032, -0.19], [0.077, 0.012, -0.245]], HIND = [[0.066, 0.52, 0.215], [0.084, 0.345, 0.125], [0.078, 0.17, 0.298], [0.079, 0.032, 0.268], [0.079, 0.012, 0.212]];
const LEGS = [['fl', 1, FORE], ['fr', -1, FORE], ['hl', 1, HIND], ['hr', -1, HIND]], SEG = ['U', 'L', 'M', 'P'], NAMES = ['hips', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR', 't0', 't1', 't2', ...LEGS.flatMap(([n]) => SEG.map((s) => n + s))];
const TAIL = [[0.566, 0.335], [0.49, 0.41], [0.405, 0.455], [0.32, 0.5]], EAR = [0.045, 0.856, -0.404];
const rough = (x, y, z) => 0.5 + 0.25 * (Math.sin(x * 37 + y * 23 + 1.3) * Math.cos(z * 19 - y * 11) + Math.sin(z * 47 + x * 29) * Math.cos(y * 41 + 2.1));

function shape(name, far) {
  const C = COATS[name], B = new Builder(NAMES.map((n) => [n])), seg = far ? 8 : 12;
  /* the colour of the coat at a point: a dark saddle that breaks up down the flank, pale under and inside, an old grey face, a pale breast */
  const coat = (x, y, z, up) => { const r = rough(x, y, z), body = z > -0.34, low = body ? smooth(0.5, 0.36, y + (r - 0.5) * 0.1) : 0; let c = mix(C.side, C.back, smooth(0.35, 0.75, up + (r - 0.5) * 0.7)); c = mix(c, C.under, low * 0.85 + 0.12 * r); if (z < -0.29 && z > -0.42) c = mix(c, C.under, 0.75 * smooth(0.06, 0.02, Math.abs(x)) * smooth(0.64, 0.5, y)); return shade(c, 0.86 + 0.28 * r); };
  const face = (x, y, z, up) => { const r = rough(x * 2, y * 2, z * 2), old = smooth(-0.5, -0.56, z) * smooth(0.75, 0.2, up) + 0.6 * smooth(0.8, 0.745, y) * smooth(-0.44, -0.5, z); return shade(mix(mix(C.side, C.back, smooth(0.3, 0.8, up)), C.old, sat(old)), 0.88 + 0.24 * r); };
  { const N = far ? 17 : 27, base = B.pos.length / 3; for (let i = 0; i <= N; i++) { const u = i / N * 17; for (let j = 0; j < seg; j++) { const a = j / seg * TAU, p = skin(u, a), up = Math.sin(a) * 0.5 + 0.5, k = smooth(10.4, 11.8, u), c0 = coat(...p, up), c1 = face(...p, up); B.vert(...p, u > 16.6 ? C.dark : mix(c0, c1, k), bonesAt(u)); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const a = base + i * seg + j, b = base + i * seg + (j + 1) % seg, c = a + seg, d = b + seg; B.ind.push(a, b, c, b, d, c); }
    for (const [i, u] of [[0, 0], [N, 17]]) { const q = across(u), c = B.vert(0, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2 + (i ? -0.006 : 0.012), i ? C.dark : C.side, bonesAt(u)); for (let j = 0; j < seg; j++) { const a = base + i * seg + j, b = base + i * seg + (j + 1) % seg; if (i) B.ind.push(c, a, b); else B.ind.push(c, b, a); } } }
  /* the legs: rings [along: 0 to 4 by the joints, half the thickness across, half fore and aft, how far fore of the bone] */
  const fore = [[-0.42, 0.01, 0.024, 0], [-0.25, 0.026, 0.054, -0.002], [0.05, 0.036, 0.071, -0.004], [0.4, 0.039, 0.067, -0.002], [0.75, 0.036, 0.055, 0.002], [1.05, 0.029, 0.04, 0.004], [1.4, 0.0235, 0.029, 0], [1.75, 0.0195, 0.0215, 0], [2, 0.022, 0.024, -0.003], [2.3, 0.0185, 0.02, 0], [2.98, 0.0195, 0.022, 0]];
  const hind = [[-0.36, 0.02, 0.05, 0], [-0.22, 0.034, 0.084, 0.002], [0.05, 0.042, 0.101, 0.006], [0.35, 0.047, 0.103, 0.012], [0.7, 0.043, 0.082, 0.014], [1.0, 0.035, 0.056, 0.004], [1.35, 0.028, 0.041, 0.012], [1.7, 0.0195, 0.026, 0.006], [1.97, 0.0185, 0.026, 0.008], [2.25, 0.0165, 0.02, 0], [2.98, 0.019, 0.022, 0]];
  for (const [n, s, J] of LEGS) {
    const front = J === FORE, at = (t) => { const i = clamp(Math.floor(t), 0, 3), k = t - i; return [0, 1, 2].map((m) => J[i][m] + (J[i + 1][m] - J[i][m]) * k); }, sg = far ? 5 : 6, R = (front ? fore : hind).filter((q, i) => !far || i % 2 === 0), rings = [];
    for (const [t, ru, rv, f] of R) {
      const p = at(t), w = [];
      if (t < 0) w.push(front ? 'chest' : 'hips', 0.4, n + 'U', 0.6); else { const j = Math.round(t), k = smooth(-0.3, 0.3, t - j); if (j >= 1 && j <= 2 && k > 0.02 && k < 0.98) w.push(n + SEG[j - 1], 1 - k, n + SEG[j], k); else w.push(n + SEG[clamp(Math.floor(t), 0, 2)], 1); }
      const r = rough(p[0] * s, p[1], p[2]), sock = smooth(front ? 0.2 : 0.17, front ? 0.12 : 0.1, p[1] + (r - 0.5) * 0.05) * (n === 'fr' ? 0.35 : 1), c = shade(mix(mix(C.side, C.back, (front ? 0.35 : 0.75) * smooth(0.35, 0.55, p[1]) + r * 0.35), C.sock, sock * 0.85), 0.86 + 0.26 * r);
      rings.push({ p: [p[0] * s, p[1], p[2] - f], ru, rv, w, c });
    }
    B.tube(rings, { seg: sg, u: [1, 0, 0], v: [0, 0, 1] });
    /* the paw: a pad with four toes to it, and dark nails */
    const [x, , z] = J[3], w = [n + 'P', 1], toe = shade(C.sock, n === 'fr' ? 0.62 : 0.95); B.ellipsoid([x * s, 0.026, z - 0.012], [0.026, 0.026, 0.036], toe, w, { ws: far ? 5 : 7, hs: 3 });
    if (!far) for (const [dx, dz] of [[-0.019, -0.034], [-0.0065, -0.046], [0.0065, -0.046], [0.019, -0.034]]) { B.ellipsoid([x * s + dx, 0.0155, z + dz], [0.0085, 0.0155, 0.019], (a, b, q) => (q < z + dz - 0.012 ? C.dark : toe), w, { ws: 5, hs: 2 }); }
  }
  /* the tail */
  { const r = [0.026, 0.024, 0.018, 0.006]; B.tube(TAIL.map(([y, z], i) => ({ p: [0, y, z], ru: r[i], rv: r[i], w: i === 0 ? ['hips', 0.5, 't0', 0.5] : i < 3 ? ['t' + (i - 1), 0.5, 't' + i, 0.5] : ['t2', 1], c: shade(mix(C.back, C.side, i * 0.25), 0.9) })), { seg: far ? 5 : 8, u: [1, 0, 0], v: [0, 0.6, 0.8] }); }
  /* the face: a jaw of its own, the nose, the eyes, and ears that stand a little and then fold */
  const jaw = [[0.745, -0.49, 0.038, 0.02], [0.738, -0.545, 0.034, 0.017], [0.74, -0.585, 0.028, 0.013], [0.746, -0.606, 0.014, 0.008]]; B.tube(jaw.map(([y, z, a, b], i) => ({ p: [0, y, z], ru: a, rv: b, w: i ? ['jaw', 1] : ['head', 0.6, 'jaw', 0.4], c: i === 3 ? mix(C.old, C.dark, 0.6) : shade(C.old, 0.78) })), { seg: far ? 5 : 8, u: [1, 0, 0], v: [0, 1, 0] });
  B.ellipsoid([0, 0.795, -0.618], [0.0165, 0.014, 0.0145], 0x0c0a0a, ['head', 1], { ws: far ? 4 : 7, hs: far ? 2 : 4 });
  if (!far) { B.tube([[0.757, -0.51, 0.022], [0.7535, -0.572, 0.019], [0.753, -0.598, 0.008]].map(([y, z, a]) => ({ p: [0, y, z], ru: a, rv: 0.004, w: ['jaw', 1], c: 0x8e3a3c })), { seg: 5, u: [1, 0, 0], v: [0, 1, 0] });
    for (const s of [1, -1]) { const x = 0.0425 * s, y = 0.828, z = -0.4915; B.ellipsoid([x, y, z], [0.0108, 0.0102, 0.0108], shade(C.dark, 0.8), ['head', 1], { ws: 6, hs: 4 }); B.ellipsoid([x + 0.0028 * s, y + 0.0004, z - 0.0032], [0.0088, 0.0082, 0.0088], C.eye, ['head', 1], { ws: 6, hs: 4 }); B.ellipsoid([x + 0.0062 * s, y + 0.0008, z - 0.0066], [0.0052, 0.0054, 0.0052], 0x050303, ['head', 1], { ws: 5, hs: 3 }); B.ellipsoid([x + 0.0085 * s, y + 0.004, z - 0.0092], [0.0017, 0.0017, 0.0017], 0xffffff, ['head', 1], { ws: 3, hs: 2 }); B.ellipsoid([x - 0.0005 * s, y + 0.0082, z + 0.0005], [0.0135, 0.0058, 0.0135], shade(C.back, 0.8), ['head', 1], { ws: 6, hs: 3 }); } }
  for (const s of [1, -1]) {
    const E = [['a', -0.006, -0.012, 0.0, 0.03], ['b', 0.012, 0.012, -0.002, 0.034], ['c', 0.025, 0.013, -0.012, 0.034], ['d', 0.034, -0.012, -0.024, 0.03], ['e', 0.037, -0.042, -0.034, 0.019], ['f', 0.036, -0.066, -0.04, 0.004]].filter((q, i) => !far || i % 2 === 0 || i === 5), w = [s > 0 ? 'earL' : 'earR', 1], rows = E.map(([, x, y, z, h], i) => [-1, -0.5, 0, 0.5, 1].map((e) => B.vert((EAR[0] + x + 0.008 * (1 - e * e)) * s, EAR[1] + y, EAR[2] + z * 0.8 + e * h, i === 0 ? shade(C.back, 0.9) : shade(mix(C.back, C.dark, 0.25 + i * 0.12), 1 - 0.2 * Math.abs(e)), i ? w : ['head', 1])));
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 4; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1]; if (s > 0) B.ind.push(a, b, c, b, d, c); else B.ind.push(a, c, b, b, c, d); }
  }
  /* the locks that stand off it: each a leaf of three faces, its root in the skin */
  const L = []; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lock = (p, n, d, len, wid, c0, c1, w) => { const dd = norm(d), s = norm([dd[1] * n[2] - dd[2] * n[1], dd[2] * n[0] - dd[0] * n[2], dd[0] * n[1] - dd[1] * n[0]]), at = (a, b, c) => [0, 1, 2].map((m) => p[m] + n[m] * a + s[m] * b + dd[m] * c), o = B.pos.length / 3; for (const [q, c] of [[at(-0.004, wid, 0), c0], [at(-0.004, -wid, 0), c0], [at(0.005, wid * 0.7, len * 0.5), c0], [at(0.005, -wid * 0.7, len * 0.5), c0], [at(0.001, (R() - 0.5) * wid, len), c1]]) B.vert(...q, c, w); { const V = B.pos, v = (i, m) => V[(o + i) * 3 + m], e = [0, 1, 2].map((m) => v(1, m) - v(0, m)), f = [0, 1, 2].map((m) => v(2, m) - v(0, m)), out = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] > 0; for (const [a, b, c] of [[0, 1, 2], [1, 3, 2], [2, 3, 4]]) if (out) B.ind.push(o + a, o + b, o + c); else B.ind.push(o + a, o + c, o + b); } L.push([o, n]); };
  if (!far) {
    const on = (u, a, d, len, wid, pale = 0) => { const p = skin(u, a, 0.985), n = out(u, a), up = Math.sin(a) * 0.5 + 0.5, k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], q = [0, 1, 2].map((m) => d[m] - n[m] * (k - 0.12)), c = u > 10.6 ? face(...p, up) : coat(...p, up), v = R(), c1 = shade(mix(c, C.under, 0.08 + pale), 0.8 + 0.5 * v); lock(p, n, q, len * (0.75 + 0.5 * R()), wid, c, c1, bonesAt(u)); };
    for (let i = 0; i < 84; i++) { const u = 1 + 8.6 * ((i * 0.618) % 1), a = -0.5 + (i * 0.754877) % 1 * (Math.PI + 1); on(u, a, [0, -0.5 - 0.3 * R(), 1], 0.07, 0.012); }                                                 /* all over: back and down */
    for (let i = 0; i < 26; i++) on(7 + 3.2 * R(), -0.5 * Math.PI + (R() - 0.5) * 2.5, [0, -1, 0.35], 0.075, 0.014, 0.15);                                                                                                               /* the ruff and the breast */
    for (let i = 0; i < 16; i++) on(3.6 + 3.2 * (i / 16), -0.5 * Math.PI + (R() - 0.5) * 0.9, [0, -1, 0.7], 0.05, 0.012, 0.2);                                                                                                           /* the belly's fringe */
    /* the breeches, and the feather behind the forearm: rooted in the back of the leg */
    for (const [n, s, J] of LEGS) { const front = J === FORE, R0 = front ? fore : hind, m = front ? 6 : 9; for (let i = 0; i < m; i++) { const t = (front ? 1.05 : 0.6) + i / m * (front ? 0.72 : 1.05), a = clamp(Math.floor(t), 0, 3), b = t - a, q = R0.findIndex((v) => v[0] > t), u = (t - R0[q - 1][0]) / (R0[q][0] - R0[q - 1][0]), g = (c) => lerp(R0[q - 1][c], R0[q][c], u), y = lerp(J[a][1], J[a + 1][1], b), z = lerp(J[a][2], J[a + 1][2], b) - g(3) + g(2) * 0.9; lock([(lerp(J[a][0], J[a + 1][0], b) + (R() - 0.5) * 0.02) * s, y, z], norm([0.3 * s, 0.1, 1]), [0.1 * s, -1, 0.35], front ? 0.042 : 0.06, 0.011, shade(C.side, 0.92), mix(C.side, C.under, 0.45), [n + SEG[a], 1]); } }
    for (let i = 0; i < 30; i++) { const t = 0.35 + i / 30 * 2.6, j = Math.min(2, Math.floor(t)), k = t - j, y = lerp(TAIL[j][0], TAIL[j + 1][0], k), z = lerp(TAIL[j][1], TAIL[j + 1][1], k), a = i * 2.4; lock([Math.cos(a) * 0.012, y, z], norm([Math.cos(a), Math.sin(a) * 0.6, Math.sin(a) * 0.8]), [Math.cos(a) * 0.35, -1, 0.35 + 0.3 * Math.sin(a)], 0.1 * (0.7 + 0.5 * R()), 0.013, shade(C.back, 1.05), mix(C.back, C.side, 0.6), k < 0.5 || j === 2 ? ['t' + j, 1] : ['t' + j, 0.5, 't' + (j + 1), 0.5]); }
    for (const s of [1, -1]) { for (let i = 0; i < 5; i++) lock([(0.026 + i * 0.0065) * s, 0.8445 - i * 0.0012, -0.492 + i * 0.004], norm([0.3 * s, 0.75, -0.5]), [0.45 * s, -0.3, -0.75], 0.027, 0.006, shade(C.back, 0.95), mix(C.back, C.old, 0.22), ['head', 1]);   /* the brows, the moustache, the beard */
      for (let i = 0; i < 10; i++) { const t = (i % 5) / 5; lock([(0.04 - t * 0.008) * s, 0.786 - (i > 4 ? 0.011 : 0) + 0.004 * R(), -0.525 - t * 0.07], norm([s, 0.15, -0.2]), [0.1 * s, -0.55, 0.85], 0.03, 0.0095, shade(C.old, 0.72 + 0.1 * R()), shade(C.old, 0.78 + 0.14 * R()), ['head', 1]); } }
    for (let i = 0; i < 15; i++) { const a = (i % 5 - 2) * 0.55; lock([Math.sin(a) * 0.031, 0.728 + 0.012 * Math.abs(Math.sin(a)), -0.53 - Math.floor(i / 5) * 0.026], norm([Math.sin(a), -0.7, -0.4]), [Math.sin(a) * 0.15, -0.75, 0.8], 0.036, 0.011, shade(C.old, 0.7), shade(C.old, 0.72 + 0.16 * R()), ['jaw', 1]); }
  }
  const g = B.geometry(), N = g.attributes.normal; for (const [o, n] of L) for (let i = 0; i < 5; i++) N.setXYZ(o + i, n[0], n[1], n[2]);   /* (a lock is lit as the coat under it is) */
  return g;
}
const material = () => lambert({ vertexColors: true }, { key: 'dog', vpars: 'varying vec3 vRest;', vnormal: 'vRest = position;', fpars: '#define RIM_K 0.16\nvarying vec3 vRest; uniform sampler2D noiseTex;',
  fcolor: `{ float s_ = step(0.0, -vRest.z - 0.4), lg = smoothstep(0.42, 0.34, vRest.y); vec2 a_ = mix(vec2(vRest.y * 5.0 + vRest.x * 3.0, vRest.z * 0.9 - vRest.y * 0.5), vec2(vRest.z * 5.0 + vRest.x * 6.0, vRest.y * 0.9), lg);
    float h_ = texture2D(noiseTex, a_ * 1.6).b, k_ = texture2D(noiseTex, a_ * 0.55 + 0.37).g; diffuseColor.rgb *= 0.62 + 0.52 * h_ + 0.28 * k_; }`, flight: RIM });
const SPHERE = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 1.0);

/* ---- how it stands, sits and lies: where the hips and the breast are and how they tilt, the neck's and the head's angles, and the paws */
const POSE = {
  stand: { h: [0.56, 0.2, 0], c: [0.53, -0.16, 0], neck: 0, len: 1, head: 0, fp: [0.077, 0.032, -0.19, 0], hp: [0.079, 0.032, 0.268, 0], ex: 0, tail: [0, 0, 0] },
  sit: { h: [0.185, 0.17, 0.86], c: [0.462, -0.055, 0.66], neck: 0.12, len: 1, head: 0.02, fp: [0.066, 0.032, -0.165, 0], hp: [0.125, 0.032, -0.045, -1.25], ex: 0.5, tail: [-0.1, -0.7, -1.05] },
  lie: { h: [0.19, 0.19, 0.02], c: [0.19, -0.17, -0.27], neck: -1.15, len: 0.78, head: -0.04, fp: [0.046, 0.03, -0.5, -1.42], hp: [0.13, 0.03, 0.1, -1.3], ex: 1, tail: [-0.2, -0.75, -1.05] },
};
const V = THREE.Vector3, Q = THREE.Quaternion, _m = new THREE.Matrix4(), _x = new V(), _y = new V(), _z = new V(), _d = new V(), _p = new V(), _t = new V(), X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), _q = new Q(), _r = new Q();
/* the turn that lays a thing along a to b with `pole` on its near side */
const along = (a, b, pole, q) => { _y.subVectors(b, a).normalize(); _x.crossVectors(_y, pole); if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
const REST = LEGS.map(([, s, J]) => { const p = J.map((q) => new V(q[0] * s, q[1], q[2])), pole = J === FORE ? Z : _t.set(0, 0, -1).clone(); return { p, pole, q: [0, 1, 2, 3].map((i) => along(p[i], p[i + 1], i === 3 ? Y : pole, new Q()).invert()), l: [0, 1, 2].map((i) => p[i].distanceTo(p[i + 1])) }; });
const GAIT = [[0.25, 0.5], [0.75, 0], [0, 0], [0.5, 0.5]];

export class DogBody {
  constructor(root, name, coat = 'tan', size = 1) {
    this.m = new THREE.Group(); this.m.name = name; this.m.scale.setScalar(size); this.size = size; root.add(this.m); this.b = {}; const list = NAMES.map((n) => { const b = new THREE.Bone(); b.name = n; this.m.add(b); return (this.b[n] = b); });
    /* where each is at rest */
    const at = this.at = {}; for (const k in P) at[k] = new V(0, P[k][0], P[k][1]); at.jaw = new V(0, 0.752, -0.5); at.earL = new V(...EAR); at.earR = new V(-EAR[0], EAR[1], EAR[2]); for (let i = 0; i < 3; i++) at['t' + i] = new V(0, ...TAIL[i]); LEGS.forEach(([n], i) => SEG.forEach((s, j) => { at[n + s] = REST[i].p[j]; }));
    const skel = new THREE.Skeleton(list, NAMES.map((n) => new THREE.Matrix4().makeTranslation(-at[n].x, -at[n].y, -at[n].z))), mat = material();
    [this.near, this.far] = [false, true].map((far) => { const q = new THREE.SkinnedMesh(keptShape('dog:' + coat + (far ? ':far' : ''), () => shape(coat, far)), mat); q.name = name; q.castShadow = q.receiveShadow = true; q.bindMode = 'attached'; q.boundingSphere = SPHERE; this.m.add(q); q.bind(skel, new THREE.Matrix4()); return q; });
    this.x = this.y = this.z = 0; this.yaw = 0; this.k = { sit: 0, lie: 0, wag: 0, go: 0 }; this.ph = 0; this.look = 0; this.pace = 0; this.t = -1; this.J = [0, 1, 2, 3].map(() => [0, 1, 2, 3, 4].map(() => new V()));
  }
  /* `eye`: where it is seen from, if its keeper knows */
  draw(eye) {
    const { wag } = this.k, k = this.k, lie = sat(k.lie), sit = sat(k.sit) * (1 - lie), st = 1 - lie - sit, go = k.go * st, t = G.t, dt = this.t < 0 ? 0 : clamp(t - this.t, 0, 0.1), S = this.size; this.t = t;
    /* the stride, by the ground it has covered */
    if (dt > 0) { const d = Math.hypot(this.x - this.px, this.z - this.pz), v = d < 1 ? d / dt / S : 0; this.pace = damp(this.pace, v, 9, dt); this.ph = (this.ph + (d < 1 ? d / S : 0) / this.stride(this.pace)) % 1; } this.px = this.x; this.pz = this.z;
    const v = this.pace, trot = smooth(1.5, 2.3, v), duty = lerp(0.62, 0.46, trot), reach = this.stride(v) * duty / 2 * go, ph = this.ph * TAU, bob = go * lerp(0.006, 0.018, trot) * Math.sin(ph * 2 + 0.6), breath = Math.sin(t * (1.6 + 5 * wag * (1 - lie) + 3 * trot * go)) * 0.5 + 0.5;
    const mixed = (f) => POSE.stand[f].map ? POSE.stand[f].map((a, i) => a * st + POSE.sit[f][i] * sit + POSE.lie[f][i] * lie) : POSE.stand[f] * st + POSE.sit[f] * sit + POSE.lie[f] * lie, B = this.b, A = this.at, sway = go * 0.035 * Math.sin(ph);
    this.m.position.set(this.x, this.y, this.z); this.m.rotation.y = this.yaw;
    const H = mixed('h'), C = mixed('c'), nk = mixed('neck'), L = this.look, put = (b, q) => { b.quaternion.copy(q); };
    B.hips.position.set(0, H[0] + bob, H[1]); B.hips.rotation.set(H[2], -sway, sway * 0.7 + lie * 0.1); B.chest.position.set(0, C[0] - bob * 0.6 + 0.002 * breath, C[1]); B.chest.rotation.set(C[2], sway, -sway * 0.5); B.chest.scale.setScalar(1 + 0.014 * breath);
    const off = (bone, base, at, to) => to.copy(at).sub(A[base]).applyQuaternion(bone.quaternion).add(bone.position);
    /* the neck, from the breast; and the head level at the end of it, turned to what it looks at */
    off(B.chest, 'chest', A.neck, B.neck.position); const na = nk - 0.24 * go + 0.03 * Math.sin(t * 0.8) * (1 - lie) + go * 0.03 * Math.sin(ph * 2); _q.setFromAxisAngle(X, na); _r.setFromAxisAngle(Y, L * 0.45); put(B.neck, _q.premultiply(_r)); B.neck.scale.set(1, 1, 1);
    _d.copy(A.head).sub(A.neck).multiplyScalar(mixed('len')).applyQuaternion(B.neck.quaternion); B.head.position.copy(B.neck.position).add(_d); B.head.position.y = lerp(B.head.position.y, 0.102, lie * lie); B.head.rotation.set(mixed('head') + 0.03 * Math.sin(t * 0.63 + 1) * (1 - lie) - 0.05 * go, L, 0.14 * Math.sin(t * 0.37) * sit * smooth(0.2, 0.5, Math.abs(L)), 'YXZ');
    off(B.head, 'head', A.jaw, B.jaw.position); const pant = sat(wag + 0.6 * trot * go) * (1 - lie); B.jaw.quaternion.copy(B.head.quaternion).multiply(_q.setFromAxisAngle(X, -(0.2 + 0.07 * breath) * pant));
    for (const [n, s] of [['earL', 1], ['earR', -1]]) { off(B.head, 'head', A[n], B[n].position); const f = Math.max(0, Math.sin(t * 0.9 + s * 1.7) - 0.96) * 6; B[n].quaternion.copy(B.head.quaternion).multiply(_q.setFromEuler(_e.set(-0.12 * lie + go * 0.1 * Math.sin(ph * 2 + 1), 0, s * (-0.12 * lie + 0.25 * f + go * 0.09 * Math.sin(ph * 2))))); }
    /* the tail, by its own weight: each length after the one before */
    const T = mixed('tail'), up = 0.45 * wag * (1 - lie) + 0.3 * go; off(B.hips, 'hips', A.t0, _p); for (let i = 0; i < 3; i++) { const b = B['t' + i], w = (wag * (0.42 + 0.2 * i) * Math.sin(t * 11 - i * 0.7) + go * 0.14 * Math.sin(ph - i * 0.8) + (1 - wag) * 0.05 * Math.sin(t * 0.7 - i)) * (1 - 0.7 * lie); b.position.copy(_p); b.rotation.set(T[i] - up * (1.1 + 0.25 * i), w * 1.3 + 0.35 * (lie + 0.6 * sit) * (i + 0.5), 0, 'YXZ'); _d.set(0, TAIL[i + 1][0] - TAIL[i][0], TAIL[i + 1][1] - TAIL[i][1]).applyQuaternion(b.quaternion); _p.add(_d); if (_p.y < 0.03) _p.y = 0.03; }
    /* the legs: the paw first, the wrist or the hock over it, and the joint between by the two bones' lengths */
    for (let i = 0; i < 4; i++) {
      const [n, s, R0] = LEGS[i], front = R0 === FORE, R = REST[i], J = this.J[i], F = mixed(front ? 'fp' : 'hp'), f = (this.ph + lerp(GAIT[i][0], GAIT[i][1], trot)) % 1; let dz = 0, dy = 0, bend = F[3], toe = 0;
      if (go > 0.01) { if (f < duty) { const q = f / duty; dz = lerp(-reach, reach, q); bend += go * (front ? 0.5 : 0.42) * smooth(0.55, 1, q); dy = go * 0.018 * smooth(0.75, 1, q); toe = -0.5 * go * smooth(0.7, 1, q); } else { const q = (f - duty) / (1 - duty), a = Math.sin(Math.PI * q); dz = -reach * -Math.cos(Math.PI * q); dy = go * (0.075 + 0.03 * trot) * a + go * 0.018 * (1 - q) * (1 - a); bend += go * ((front ? 1.15 : 0.5) * a + 0.42 * (1 - smooth(0, 0.6, q))); toe = -go * (0.9 * a + 0.5 * (1 - smooth(0, 0.4, q))); } }
      off(front ? B.chest : B.hips, front ? 'chest' : 'hips', R.p[0], J[0]); J[3].set(F[0] * s, F[1] + dy, F[2] + dz);
      /* over the paw: leant fore by `bend` for a wrist that folds, back for a hock laid down */
      _d.subVectors(R.p[2], R.p[3]); _d.x = 0; _d.applyAxisAngle(X, -bend); _w.copy(R.pole).applyAxisAngle(X, -bend); J[2].copy(J[3]).add(_d); J[2].x = lerp(J[2].x, R.p[2].x + (J[3].x - R.p[3].x), 0.6); if (J[2].y < 0.03) J[2].y = 0.03;
      const a = R.l[0], b = R.l[1]; _d.subVectors(J[2], J[0]); let D = _d.length(); const M = (a + b) * 0.998; if (D > M) { J[2].addScaledVector(_d, M / D - 1); _d.multiplyScalar(M / D); D = M; } _d.divideScalar(D); const x = clamp((a * a - b * b + D * D) / (2 * D), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x)), ex = mixed('ex');
      _p.set(s * (front ? 0.5 * ex : 0.8 * ex), front ? 0.25 * ex : 0.35 * ex, front ? 1 : -1); _p.addScaledVector(_d, -_p.dot(_d)).normalize(); J[1].copy(J[0]).addScaledVector(_d, x).addScaledVector(_p, h); if (J[1].y < 0.045) J[1].y = 0.045;
      _t.copy(_p); for (let j = 0; j < 3; j++) { const bn = B[n + SEG[j]]; bn.position.copy(J[j]); along(J[j], J[j + 1], j === 2 ? _w : _t, bn.quaternion); bn.quaternion.multiply(R.q[j]); }
      B[n + 'U'].scale.set(1, 1, 1 - (front ? 0.15 : 0.3) * lie); const pw = B[n + 'P']; pw.position.copy(J[3]); pw.quaternion.setFromAxisAngle(X, toe);
    }
    if (eye) { const far = Math.hypot(eye.x - this.x, eye.z - this.z) > 16; this.near.visible = !far; this.far.visible = far; } else { const c = G.camera.position, far = Math.hypot(c.x - this.x, c.z - this.z) > 16; this.near.visible = !far; this.far.visible = far; }
  }
  stride(v) { return v < 0.2 ? 0.55 : lerp(lerp(0.55, 0.8, sat(v / 1.4)), lerp(1.0, 1.5, sat((v - 1.8) / 2)), smooth(1.5, 2.3, v)); }
}
const _e = new THREE.Euler(), _w = new V();
