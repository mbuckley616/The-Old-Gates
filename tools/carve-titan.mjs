// Carves the giant who holds up the mountain, and writes him down small (Session 3981; his C on #3575: one body, three faces, six arms).
//   node tools/carve-titan.mjs [--tris=84000] [--cell=0.4]     writes src/actors/titan.bin, which src/actors/titan.js reads
//   node tools/carve-titan.mjs --hands     then carves his hands and fingers again, finer, into the same file, and leaves every other stone of him as it is (Session 4074: thinned with the rest
//   of him, a hand that carries you was left fifty faces and its fingers twenty each, square at the ends). Run it after the first, and then tools/titan-way.mjs
// He is a formula, the third of docs/regions/the-mark-giants.mjs, taken apart where he bends: rock does not bend, so he is twenty-seven stones (and the broken floor round him) that sit in one another as a
// ball sits in its socket: his hips and three knees; his chest; his head of three faces and the columns driven into it; and for each arm the upper, the fore, the hand and
// its fingers. Each is a closed shape. A skin is drawn round each 0.4 m fine (the heads 0.2), and then thinned to `tris` faces in all, taken away where they are least missed
// (the faces count for more). One mesh is both what is seen and what is climbed. Metres; y up; the first face looks along +z; each stone where it is when he holds the load.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? +a.slice(k.length + 3) : d; }, TRIS = arg('tris', 84000), CELL = arg('cell', 0.4), OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/actors/titan.bin');
const { min, max, abs, sqrt, sin, cos, PI, atan2, hypot, exp } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------------- the shapes, as the page of the giants has them ---------------- */
const U = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, Cut = (a, b, k) => -U(-a, b, k);   // joined softly; b taken out of a
const pow2 = (v) => v * v, ball = (x, y, z, a, b, c, r) => hypot(x - a, y - b, z - c) - r;
const egg = (x, y, z, a, b, c, rx, ry, rz) => { const p = (x - a) / rx, q = (y - b) / ry, s = (z - c) / rz, k0 = hypot(p, q, s), k1 = hypot(p / rx, q / ry, s / rz); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
/* a limb from A to B, thick r0 at one end and r1 at the other, with `belly` more in the middle; `lb` keeps how far along it is */
let lb = 0; const limb = (x, y, z, A, B, r0, r1, belly = 0) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], t = cl(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz)); lb = t; return hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) - mix(r0, r1, t) - belly * sin(PI * t); };
const n3 = (x, y, z) => sin(x * 1.7 + sin(y * 1.3 + z * 0.7)) * sin(y * 1.9 + sin(z * 1.1 + x * 0.9)) * sin(z * 1.6 + sin(x * 1.2 + y * 0.8));

/* a head, two high (the crown at 1, the chin at -1), looking along +z. o: age 0 to 1, open eyes 0 to 1, jaw, brow, wide, sad */
function head(x, y, z, o) {
  const s = abs(x), age = o.age || 0, jaw = o.jaw || 1, br = o.brow || 1, w = o.wide || 1;
  let d = egg(x, y, z, 0, 0.12, -0.08, 0.74 * w, 0.88, 0.86); d = U(d, egg(x, y, z, 0, -0.14, 0.26, 0.56 * w, 0.8, 0.52), 0.14);
  d = U(d, limb(s, y, z, [0.5 * w * jaw, -0.46, 0.08], [0.14 * jaw, -0.82, 0.62], 0.16, 0.15), 0.2); d = U(d, ball(x, y, z, 0, -0.84, 0.64, 0.17 * jaw), 0.12);
  d = U(d, ball(s, y, z, 0.42 * w, -0.12 - age * 0.02, 0.56, 0.15), 0.18);                                                           // cheekbones
  if (age) d = Cut(d, egg(s, y, z, 0.47, -0.42, 0.68, 0.13, 0.2, 0.14) + 0.15 * (1 - age), 0.16);                                                         // the hollows under them
  d = Cut(d, egg(s, y, z, 0.28, 0.06, 0.88, 0.2, 0.125, 0.2), 0.12);                                                                  // sockets
  d = U(d, limb(s, y, z, [0.1, 0.2 - (o.frown || 0) * 0.06, 0.8], [0.5 * w, 0.2 - (o.sad || 0) * 0.08, 0.55], 0.075 * br, 0.06 * br), 0.1);
  { const op = o.open || 0; let e = ball(s, y, z, 0.28, 0.045, 0.635, 0.158); if (op > 0.3) e = Cut(e, ball(s, y, z, 0.275, 0.02 - 0.03 * (1 - op), 0.815, 0.042), 0.012); const q = (s - 0.28) / 0.17, lid = 0.045 - 0.055 * (1 - op) - 0.05 * (1 - q * q) * (1 - op) + op * 0.05 * (1 - q * q), low = -0.02 - 0.045 * (1 - q * q);
    e = U(e, max(ball(s, y, z, 0.28, 0.045, 0.635, 0.188), lid - y), 0.015); e = U(e, max(ball(s, y, z, 0.28, 0.045, 0.635, 0.182), y - (op > 0.05 ? low : lid - 0.024)), 0.015); d = U(d, e, 0.03);
    if (age) d = U(d, limb(s, y, z, [0.17, -0.12, 0.77], [0.4, -0.11, 0.7], 0.03, 0.02), 0.05); }
  d = U(d, limb(x, y, z, [0, 0.2, 0.76], [0, -0.2, 0.99], 0.06, 0.088 + age * 0.02), 0.09); d = U(d, ball(s, y, z, 0.085, -0.222, 0.855, 0.06), 0.1); d = Cut(d, ball(s, y, z, 0.05, -0.31, 0.95, 0.035), 0.03);   // the nose
  { const dn = (o.sad || 0) * 0.06, g = (v, m, w) => exp(-(((v - m) / w) ** 2)), my = -0.492 - dn * sm(0.05, 0.26, s) * 1.6 + 0.012 * g(s, 0, 0.06); d = U(d, egg(x, y, z, 0, -0.5, 0.62, 0.3, 0.2, 0.24), 0.12);
    if (z > 0.3) d += -0.045 * g(y, my + 0.05 - 0.012 * g(s, 0, 0.035), 0.036) * g(s, 0.03, 0.16) - 0.055 * g(y, my - 0.06, 0.044) * g(s, 0, 0.135) + 0.05 * g(y, my, 0.015) * sm(0.3, 0.2, s) + 0.03 * g(s, 0.285, 0.04) * g(y, my, 0.05) + 0.03 * g(y, my - 0.15, 0.04) * g(s, 0, 0.13) + 0.016 * g(s, 0, 0.03) * sm(-0.44, -0.4, y) * sm(-0.3, -0.34, y); }
  if (age) { d = Cut(d, limb(s, y, z, [0.15, -0.2, 0.93], [0.32, -0.56, 0.78], 0.02, 0.015), 0.07 * age); if (z > 0.3 && y > 0.24 && y < 0.72) d += 0.017 * age * sin(y * 46 + s * 3) * sm(0.26, 0.34, y) * sm(0.7, 0.58, y); if (s > 0.36) d += 0.012 * age * sin(atan2(y - 0.03, s - 0.3) * 13) * sm(0.44, 0.5, s) * sm(0.7, 0.55, s) * sm(0.3, 0.1, abs(y)); }
  d = U(d, egg(s, y, z, 0.75 * w, 0, -0.02, 0.07, 0.2, 0.12), 0.05); return d;
}
/* a hand laid flat, its fingers along +z, its palm up: about two long */
const hand = (x, y, z, s = 1) => { let d = egg(x, y, z, 0, 0, 0, 0.62, 0.26, 0.66); for (let i = 0; i < 4; i++) d = U(d, limb(x, y, z, [-0.44 + i * 0.29, 0.02, 0.45], [-0.5 + i * 0.33, 0.1, [1.2, 1.42, 1.36, 1.05][i]], 0.17, 0.13), 0.06); return U(d, limb(x, y, z, [s * 0.5, 0, -0.1], [s * 1.0, 0.14, 0.62], 0.2, 0.15), 0.12); };
/* a frame at P with z along `to` and y as near `up` as it goes; gives the place seen from it */
const frame = (P, to, up, k) => { const n = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], Z = n(to), X = n(c(up, Z)), Y = c(Z, X); return (x, y, z) => { const a = (x - P[0]) / k, b = (y - P[1]) / k, d = (z - P[2]) / k; return [a * X[0] + b * X[1] + d * X[2], a * Y[0] + b * Y[1] + d * Y[2], a * Z[0] + b * Z[1] + d * Z[2]]; }; };
const far = (x, y, z, a, b, c, r) => hypot(x - a, y - b, z - c) - r;
/* ---------------- his stones ---------------- */
const HK = 13, HY = 70, A3 = PI * 2 / 3, O = [{ age: 0, jaw: 0.96, brow: 1.15, open: 1, frown: 0.5, sad: 0.5, wide: 1 }, { age: 0.5, jaw: 1.12, brow: 1.2, open: 0.5, frown: 0.3, sad: 0.75, wide: 1.05 }, { age: 0.8, jaw: 1, brow: 1.2, open: 0, sad: 0.9, wide: 1.02 }], palm = [-1, 1].map((q) => frame([q * 15.5, 98.2, 25], [-q * 0.25, 0.05, 1], [0, 1, 0], 6.4));
const turn = (x, z, i) => { const a = i * A3, c = cos(a), s = sin(a); return [x * c - z * s, x * s + z * c]; }, hash = (v) => { const q = sin(v * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };
/* the layers: how high in the cliff this stone once lay. Folded, and slipped along three breaks */
const breaks = (x, y, z) => [y - 76 + 0.34 * x - 0.22 * z, x * 0.72 + y * 0.52 - z * 0.46 - 27, z * 0.66 - x * 0.3 + y * 0.69 - 39];
const layer = (x, y, z) => { const b = breaks(x, y, z), out = sm(17, 27, hypot(x, z)); return y + 0.3 * x - 0.16 * z + 5.5 * sin(x * 0.075 + z * 0.05 + 0.6) + 3.4 * sin(z * 0.12 - y * 0.055 + 1) + (b[0] > 0 ? 6.4 : 0) * (out > 0.5 ? 1 : 0) + (b[1] > 0 ? 4.6 : 0) + (b[2] > 0 ? -5.3 : 0); };
const calm = (x, y, z) => sm(23, 19.5, hypot(x, z)) * sm(56, 60, y) * sm(90, 84, y);                                                      // the heads: one thick bed, with no line across a face
/* the columns: six sided, broken off at their feet, each its own thickness. [angle, out from the middle, half its width, its foot] */
const COL = []; for (let i = 0; i < 3; i++) { const m = i * A3; for (const [da, R, w, y] of [[0, 7.6, 3.5, 78.6], [0.42, 9.6, 3, 77.2], [-0.45, 9.2, 3.3, 79], [0.86, 12.4, 3.6, 58], [1.18, 12.9, 3.9, 55], [0.16, 13.4, 2.6, 87.5], [-0.3, 14.2, 2.9, 85], [0.55, 15.4, 2.8, 83.4], [1.0, 17.2, 3, 74], [-0.75, 15, 2.6, 80.5]]) { const k = COL.length; COL.push([m + da, R, w * (0.9 + 0.24 * hash(k)), y + 2.4 * (hash(k + 40) - 0.5), hash(k + 80) * 1.05]); } }
for (const c of COL) { c.push(sin(c[0]) * c[1], cos(c[0]) * c[1]); }
const column = (x, y, z) => { let d = max(hypot(x, z) - 9, 81 - y, y - 100); for (let k = 0; k < COL.length; k++) { const c = COL[k], a = x - c[5], b = z - c[6]; if (a * a + b * b > 90 && d < 4) continue; const ca = cos(c[4]), sa = sin(c[4]), u = abs(a * ca - b * sa), v = abs(a * sa + b * ca), h = max(u, u * 0.5 + v * 0.866) - c[2] + 0.12 * sin(y * 0.9 + k); d = min(d, max(h, c[3] - y + 0.42 * a - 0.3 * b, y - 100)); } return d; };
const lime = [[-8.6, 4.6, 55], [-4.2, 2.4, 63], [-1.2, 1.2, 73], [5.2, 1.1, 77]];   // [across the face, half its width, how far down]
const relief = (b, X, y, Z) => { if (b > 6) return b; const C = calm(X, y, Z), h = layer(X, y, Z), f = h / 3.4, n = Math.floor(f), t = f - n, g = (k) => (hash(k) - 0.5) * 1.9; b += mix(g(n), g(n + 1), sm(0.74, 0.98, t)) * (1 - C) * sm(99, 94, y) - 0.12 * sin(h * 5.1) * (1 - C);
  const q = breaks(X, y, Z), wide = 0.35 + 0.3 * sin(y * 0.4 + X * 0.3), o = hypot(X, Z) > 22; for (let k = 0; k < 3; k++) if (k || o) b = max(b, min((wide - abs(q[k])) * (1 - C) - C * 9, b + 2.6)); return b; };   /* (a crack goes in two metres and a half, and not through) */
const face = (X, Z) => ((Math.round(atan2(X, Z) / A3) % 3) + 3) % 3, rough = (x, y, z) => 0.07 * n3(x * 0.6, y * 0.6, z * 0.6);
const trunk = (X, y, Z) => hypot(X, Z) - mix(18, 21, sm(4, 48, y));
/* hips and knees: up to a slanting break at the waist, whose edge is a ledge to stand on */
const hips = (X, y, Z) => { const [x, z] = turn(X, Z, face(X, Z)); let b = max(trunk(X, y, Z) - 0.6, y - (25 + 0.08 * X - 0.05 * Z), -6 - y); b = U(b, limb(x, y, z, [0, 6, 10], [0, 7, 36], 14, 11.5), 5); b = U(b, ball(x, y, z, 0, 10, 39, 8.5), 5); return max(relief(b, X, y, Z), hypot(X, y - 20, Z) < 20 ? 17.5 - hypot(X, (y - 34) * 1.0, Z) * 1.0 : -99); };
const chest = (X, y, Z) => { const [x, z] = turn(X, Z, face(X, Z)), s = abs(x); let b = max(trunk(X, y, Z) + 1.5 * sm(28, 24, y), y - 52, 15 - y); b = U(b, egg(s, y, z, 7.6, 45, 17.5, 10.5, 8.4, 6.4), 4); b = U(b, max(egg(x, y, z, 0, 31, 11, 11, 12, 8), 24.5 - y), 4); if (z > 10) b += 0.9 * exp(-((x / 1.2) ** 2)) * sm(24, 28, y) * sm(52, 46, y);
  b = U(b, limb(s, y, z, [15, 53, 5], [23.5, 56, 9.5], 9.5, 8.5), 5); b = U(b, max(hypot(X, Z) - 11.5, abs(y - 57) - 6), 5); return relief(b, X, y, Z); };
const S = {};
const headOf = (X, y, Z) => { const i = face(X, Z), [x, z] = turn(X, Z, i); let hd; const m = hypot(X, y - HY, Z) - 22;
  if (m > 8) hd = m; else { const q = [x / HK, (y - HY) / HK, (z - 5.2) / HK], base = egg(q[0], q[1], q[2], 0, -0.02, 0.16, 0.72, 0.95, 0.68); let h = head(q[0], q[1], q[2], O[i]);
  if (i === 0) h = mix(h, base, -0.07); if (i === 1) { h = mix(h, base, 0.24) + 0.02 * n3(q[0] * 5, q[1] * 5, q[2] * 5); h = max(h, q[2] + 0.55 * q[1] + 0.3 * q[0] - 0.84 + 0.03 * n3(q[0] * 9, q[1] * 9, 2)); } if (i === 2) h = mix(h, U(base, limb(q[0], q[1], q[2], [0, 0.2, 0.74], [0, -0.2, 0.86], 0.08, 0.13), 0.14), 0.5) + 0.02 * n3(q[0] * 4, q[1] * 4, q[2] * 4) + 0.012 * n3(q[0] * 11, q[1] * 11, q[2] * 11);
  /* where the columns went in, the skull is cracked */
  for (const [u, v, l] of [[-0.16, 0.3, 0.4], [0.34, -0.22, 0.24]]) { const c = abs(q[0] - u - v * (0.9 - q[1]) - 0.05 * sin(q[1] * 13) - 0.02 * sin(q[1] * 31)) - 0.004 - 0.03 * sm(l, 0.95, q[1]); if (q[2] > 0) h = Cut(h, max(c, l - q[1]), 0.012); }
    hd = U(max(h * HK, -99), max(hypot(X, Z) - 12.6, abs(y - 65) - 9), 1.2); }
  const col = column(X, y, Z); let lm = 9; if (i === 2 && z > 3 && y > 60 && y < 92) { let k = 0; for (const [u, w, f0] of lime) { const f = max(f0, 61), run = x - u - 0.7 * sin(y * 0.24 + u) - 0.25 * sin(y * 0.7), q = w * (0.12 + 0.6 * sm(f, f + 13, y) + 0.28 * sm(f + 8, 90, y)); k = max(k, sm(q, q * 0.45, abs(run)) * sm(f - 0.5, f + 3, y)); } lm = k > 0 ? min(hd, col) - 1.0 * k + 0.55 + 0.1 * sin(y * 1.9 + x) : 9; }
  S.col = col < hd - 0.05 ? 1 : 0; S.lime = lm < min(hd, col) + 0.4 ? 1 : 0; return U(U(hd, col, 0.35), lm, 1.1); };
/* an arm's four, in the place of its own face, on its right side (`s` = 1) or its left */
export const ARM = { sh: [22.5, 57, 10], el: [31.5, 75, 20.5], wr: [18.5, 95, 23.5], palm: [15.5, 98.2, 25], k: 6.4 };
const HAND = palm[1];
/* a finger's joints: it narrows between two of them, stands out at each, and is creased across at it (in hands of about two long) */
const joints = (t, A, B) => { let d = 0; for (const k of [A, B]) { const u = (t - k) / 0.1, v = (t - k) / 0.028; d += 0.026 * exp(-u * u) - 0.034 * exp(-v * v); } return d - 0.012 * sin(PI * cl(t)); };
const finger = (x, y, z) => { let d = 1e9; for (let i = 0; i < 4; i++) d = min(d, limb(x, y, z, [-0.44 + i * 0.29, 0.02, 0.52], [-0.5 + i * 0.33, 0.1, [1.2, 1.42, 1.36, 1.05][i]], 0.17, 0.13) - joints(lb, 0.36, 0.7)); return d; };
const flat = (x, y, z) => { let d = egg(x, y, z, 0, 0, 0, 0.62, 0.26, 0.66); for (let i = 0; i < 4; i++) d = U(d, ball(x, y, z, -0.44 + i * 0.29, 0.02, 0.45, 0.17), 0.08); return U(d, limb(x, y, z, [0.5, 0, -0.1], [1.0, 0.14, 0.62], 0.2, 0.15) - joints(lb, 0.5, 0.78), 0.12); };
const armPart = (i, s, fn) => (X, y, Z) => { const [x, z] = turn(X, Z, i); return fn(x * s, y, z, X, Z); };
const upper = (x, y, z, X, Z) => relief(limb(x, y, z, ARM.sh, ARM.el, 7.8, 5.8, 1), X, y, Z), fore = (x, y, z, X, Z) => relief(limb(x, y, z, ARM.el, ARM.wr, 6, 4.2, 0.9), X, y, Z);
const handP = (x, y, z) => { const q = HAND(x, y, z); return flat(q[0], q[1], q[2]) * ARM.k; }, fingersP = (x, y, z) => { const q = HAND(x, y, z); return finger(q[0], q[1], q[2]) * ARM.k; };
/* the floor he has been driven through: broken rings, each tilted up and out. It is of the hall's own stone, and never moves */
const rub = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z); if (r < 30 || r > 82 || y > 22) return max(30 - r, r - 82, y - 22, 2); let d = 1e9; [[50, 15, 13, 7.5], [62, 21, 11, 4], [73, 27, 9, 1.6]].forEach(([R, n, w, h], j) => { const t = (a / (PI * 2) + 0.5) * n + j * 0.4, c = Math.floor(t), f = t - c - 0.5, k = abs(sin(c * 12.99 + j * 7)) , half = R * PI / n - 0.7, u = f * 2 * PI * R / n, tilt = 0.22 + 0.4 * k * (1 - j * 0.28), yy = y - (R + w / 2 - r) * tilt * (j ? 0.8 : 1) - h * (0.3 + 0.7 * k) + 2, zz = r - R; d = min(d, max(abs(u + zz * 0.2 * (k - 0.5)) - half, abs(zz) - w / 2, abs(yy) - 2.6)); }); return d * 0.8; };
const PARTS = [['floor', (x, y, z) => rub(x, y, z), [-84, -3, -84], [84, 16, 84]], ['hips', hips, [-52, -3, -52], [52, 30, 52]], ['chest', chest, [-37, 12, -37], [37, 68, 37]], ['head', headOf, [-25, 50, -25], [25, 101, 25]]];
const box = (i, s, a, b, r) => { const c = [a, b].map(([x, y, z]) => { const q = i * A3, X = x * s; return [X * cos(q) + z * sin(q), y, -X * sin(q) + z * cos(q)]; }); return [[0, 1, 2].map((k) => min(c[0][k], c[1][k]) - r), [0, 1, 2].map((k) => max(c[0][k], c[1][k]) + r)]; };
for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const n = i + (s > 0 ? 'R' : 'L'); PARTS.push(['up' + n, armPart(i, s, upper), ...box(i, s, ARM.sh, ARM.el, 10.5)], ['fo' + n, armPart(i, s, fore), ...box(i, s, ARM.el, ARM.wr, 8.5)], ['ha' + n, armPart(i, s, handP), ...box(i, s, ARM.palm, ARM.palm, 9)], ['fi' + n, armPart(i, s, fingersP), ...box(i, s, ARM.palm, ARM.palm, 12)]); }
{ const [X, Z] = [sin(A3), cos(A3)], q = turn(X, Z, 1); if (abs(q[0]) > 1e-6 || q[1] < 0.99) throw new Error('a face looks the wrong way'); }

/* ---------------- a skin round each ---------------- a point in each cell the skin passes through, joined to its neighbours */
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function net(d, lo, hi, c, P, tri) {
  const B = 8, n = lo.map((v, i) => Math.ceil((hi[i] - v) / c / B) * B), sx = n[0] + 2, sy = n[1] + 2, idx = new Map(), val = new Map(), key = (i, j, k) => i + sx * (j + sy * k), at = (i, j, k) => { const q = key(i, j, k); let v = val.get(q); if (v === undefined) val.set(q, v = d(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c)); return v; }, cells = [];
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) { if (abs(d(lo[0] + (I + B / 2) * c, lo[1] + (J + B / 2) * c, lo[2] + (K + B / 2) * c)) > B * c * 1.3 + 1.2) continue;
    for (let k = K; k < K + B; k++) for (let j = J; j < J + B; j++) for (let i = I; i < I + B; i++) {
      const v = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)]; let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m++; if (!m || m === 8) continue;
      let x = 0, y = 0, z = 0, t = 0; for (const [a, b] of EDGE) if (v[a] < 0 !== v[b] < 0) { const f = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * f; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * f; z += (a >> 2) + ((b >> 2) - (a >> 2)) * f; t++; }
      idx.set(key(i, j, k), P.length / 3); P.push(lo[0] + (i + x / t) * c, lo[1] + (j + y / t) * c, lo[2] + (k + z / t) * c); cells.push([i, j, k]); } }
  const quad = (a, b, d, e, flip) => { if (a === undefined || b === undefined || d === undefined || e === undefined) return; if (flip) tri.push(a, d, b, a, e, d); else tri.push(a, b, d, a, d, e); };
  for (const [i, j, k] of cells) { const o = at(i, j, k) < 0, g = (a, b, d) => idx.get(key(a, b, d)); if (o !== at(i + 1, j, k) < 0) quad(g(i, j - 1, k - 1), g(i, j, k - 1), g(i, j, k), g(i, j - 1, k), !o); if (o !== at(i, j + 1, k) < 0) quad(g(i - 1, j, k - 1), g(i - 1, j, k), g(i, j, k), g(i, j, k - 1), !o); if (o !== at(i, j, k + 1) < 0) quad(g(i - 1, j - 1, k), g(i, j - 1, k), g(i, j, k), g(i - 1, j, k), !o); }
}

/* ---------------- thinned ---------------- edges drawn together, the least missed first, by how far the planes round them are left (Garland and Heckbert) */
function thin(P, T, want, weigh) {
  const n = P.length / 3, Q = new Float64Array(n * 10), nt = T.length / 3, alive = new Uint8Array(nt).fill(1), at = Array.from({ length: n }, () => []), ver = new Uint32Array(n), dead = new Uint8Array(n);
  const N = (a, b, c, o) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; const l = hypot(o[0], o[1], o[2]); if (l > 1e-12) { o[0] /= l; o[1] /= l; o[2] /= l; } return l / 2; }, o = [0, 0, 0], o2 = [0, 0, 0];
  for (let t = 0; t < nt; t++) { const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], ar = N(a, b, c, o), d = -(o[0] * P[a * 3] + o[1] * P[a * 3 + 1] + o[2] * P[a * 3 + 2]), w = ar * weigh(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), q = [o[0] * o[0], o[0] * o[1], o[0] * o[2], o[0] * d, o[1] * o[1], o[1] * o[2], o[1] * d, o[2] * o[2], o[2] * d, d * d]; for (const v of [a, b, c]) { for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * w; at[v].push(t); } }
  const err = (a, b, x, y, z) => { let e = 0; const q = (k) => Q[a * 10 + k] + Q[b * 10 + k]; e = q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); return e; };
  /* where the two are drawn to: the best of their ends, their middle, and the place the planes themselves ask for */
  const best = (a, b) => { const q = (k) => Q[a * 10 + k] + Q[b * 10 + k], c = [[P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]]], l = hypot(c[0][0] - c[1][0], c[0][1] - c[1][1], c[0][2] - c[1][2]); c.push([0, 1, 2].map((k) => (c[0][k] + c[1][k]) / 2)); const [A, B, C, D, E, F, G, H, I] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(q), det = A * (E * H - F * F) - B * (B * H - F * C) + C * (B * F - E * C); if (abs(det) > 1e-6 * (A + E + H) ** 3) { const x = -(D * (E * H - F * F) - B * (G * H - F * I) + C * (G * F - E * I)) / det, y = -(A * (G * H - I * F) - D * (B * H - F * C) + C * (B * I - G * C)) / det, z = -(A * (E * I - F * G) - B * (B * I - G * C) + D * (B * F - E * C)) / det; if (hypot(x - c[2][0], y - c[2][1], z - c[2][2]) < l * 1.2) c.push([x, y, z]); }
    let e = 1e99, v = null; for (const k of c) { const r = err(a, b, ...k); if (r < e) { e = r; v = k; } } return [max(e, 0) + 1e-7 * l * l, v]; };
  const H = [], put = (h) => { let i = H.length; H.push(h); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= h[0]) break; H[i] = H[p]; i = p; } H[i] = h; }, pop = () => { const r = H[0], h = H.pop(), m = H.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= h[0]) break; H[i] = H[c]; i = c; } H[i] = h; } return r; };
  const edge = (a, b) => { const [e, v] = best(a, b); put([e, a, b, ver[a], ver[b], v]); }; for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3]; if (a < b) edge(a, b); }
  let left = nt; const ring = (v) => { const s = new Set(); for (const t of at[v]) if (alive[t]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== v) s.add(T[t * 3 + k]); return s; };
  while (left > want && H.length) {
    const [, a, b, va, vb, v] = pop(); if (dead[a] || dead[b] || ver[a] !== va || ver[b] !== vb) continue; const ra = ring(a), rb = ring(b); let both = 0; for (const q of ra) if (rb.has(q)) both++; if (both !== 2) continue;
    let bad = false; for (const [p, r] of [[a, b], [b, a]]) for (const t of at[p]) { if (!alive[t]) continue; const c = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (c.includes(r)) continue; N(c[0], c[1], c[2], o); const k = c.indexOf(p), s = [P[p * 3], P[p * 3 + 1], P[p * 3 + 2]]; P[p * 3] = v[0]; P[p * 3 + 1] = v[1]; P[p * 3 + 2] = v[2]; const ar = N(c[0], c[1], c[2], o2); let L = 0; for (let q = 0; q < 3; q++) { const i = c[q] * 3, j = c[(q + 1) % 3] * 3; L = max(L, hypot(P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2])); } P[p * 3] = s[0]; P[p * 3 + 1] = s[1]; P[p * 3 + 2] = s[2]; void k; if (o[0] * o2[0] + o[1] * o2[1] + o[2] * o2[2] < 0.35 || ar < L * L * 0.035 || L > 9) { bad = true; break; } }
    if (bad) continue; P[a * 3] = v[0]; P[a * 3 + 1] = v[1]; P[a * 3 + 2] = v[2]; for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k]; dead[b] = 1; ver[a]++;
    for (const t of at[b]) { if (!alive[t]) continue; const c = [0, 1, 2].map((k) => T[t * 3 + k]); if (c.includes(a)) { alive[t] = 0; left--; } else { T[t * 3 + c.indexOf(b)] = a; at[a].push(t); } } at[a] = at[a].filter((t) => alive[t]); at[b] = []; for (const q of ring(a)) { ver[q] = ver[q]; edge(a < q ? a : q, a < q ? q : a); }
  }
  const out = []; for (let t = 0; t < nt; t++) if (alive[t]) out.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); return out;
}

/* ---------------- all of it ---------------- */
const P = [], T = [], first = [], HANDS = process.argv.includes('--hands'), MANY = { ha: 640, fi: 1600 }, isHand = (n) => /^(ha|fi)\d/.test(n); let t0 = Date.now(), t1 = [];
if (HANDS) for (const [name, d, lo, hi] of PARTS) { const p = P.length / 3; first.push(p); if (!isHand(name)) continue; const Q = [], U_ = [], f = (x, y, z) => d(x, y, z) + rough(x, y, z); net(f, lo, hi, 0.25, Q, U_); const few = thin(Q, U_, MANY[name.slice(0, 2)], () => 1); for (const v of Q) P.push(v); for (const v of few) t1.push(v + p); console.log(name, U_.length / 3, '>', few.length / 3); }
else for (const [name, d, lo, hi] of PARTS) { const p = P.length, t = T.length; first.push(p / 3); const f = (x, y, z) => d(x, y, z) + rough(x, y, z); net(f, lo, hi, name === 'head' ? CELL * 0.5 : CELL, P, T); console.log(name.padEnd(6), (T.length - t) / 3, 'faces'); }
if (!HANDS) console.log('carved', T.length / 3, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
const whose = (v) => { let i = first.length - 1; while (first[i] > v) i--; return i; };
/* a face of his is looked at from a stride away, and a column's foot is not */
if (!HANDS) { t1 = thin(P, T, TRIS, (x, y, z) => { const r = hypot(x, z); if (r > 53) return 0.3; const [, b] = turn(x, z, face(x, z)); return y > 58 && y < 86 && r < 24 && b > 9 ? 1200 : y > 58 && r < 26 ? 0.5 : y < 3 ? 0.2 : 1; }); console.log('thinned', t1.length / 3, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
/* corners: the slope of the shape a little way in from each, so that an edge stays an edge; the shade where stones stand close; and what it is of */
const all = (x, y, z) => { let d = 1e9; for (const [, f, lo, hi] of PARTS) { const o = max(lo[0] - x, x - hi[0], lo[1] - y, y - hi[1], lo[2] - z, z - hi[2]); if (o < d) d = min(d, o > 3 ? o : f(x, y, z)); } return d; };
const V = [], I = [], made = new Map(), shade = new Map(), rows = PARTS.map(([n]) => ({ n, v: 0, i: 0 })), order = [...Array(t1.length / 3).keys()].map((t) => [whose(t1[t * 3]), t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
for (const [w, t] of order) { const d0 = PARTS[w][1], d = (x, y, z) => d0(x, y, z) + rough(x, y, z), c = [0, 1, 2].map((k) => t1[t * 3 + k]), m = [0, 1, 2].map((k) => (P[c[0] * 3 + k] + P[c[1] * 3 + k] + P[c[2] * 3 + k]) / 3);
  for (const v of c) { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], q = p.map((a, k) => mix(a, m[k], 0.22)), e = 0.12; let n = [d(q[0] + e, q[1], q[2]) - d(q[0] - e, q[1], q[2]), d(q[0], q[1] + e, q[2]) - d(q[0], q[1] - e, q[2]), d(q[0], q[1], q[2] + e) - d(q[0], q[1], q[2] - e)]; const l = hypot(...n) || 1; n = n.map((a) => a / l); let col = 0, lm = 0; if (PARTS[w][0] === 'floor') col = 0.5; if (PARTS[w][0] === 'head') { headOf(...q); col = S.col; lm = S.lime; }
    if (!shade.has(v)) { let oc = 0; for (const [h, k] of [[0.8, 0.5], [2.4, 0.3], [6, 0.16], [13, 0.09]]) oc += k * cl(1 - all(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h) / h); shade.set(v, max(0.12, 1 - 0.92 * oc)); }
    const like = made.get(v) || []; let r = like.find((s) => s.col === col && s.lm === lm && s.n[0] * n[0] + s.n[1] * n[1] + s.n[2] * n[2] > 0.92); if (!r) { r = { id: V.length, n, col, lm }; like.push(r); made.set(v, like); V.push([p, n, shade.get(v), col, lm]); rows[w].v++; } I.push(r.id); rows[w].i++; } }
/* only his hands made again: every other stone is taken as it lies in the file, to the bit */
if (HANDS) {
  const raw = fs.readFileSync(OUT), by = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), n0 = raw.readUInt32LE(0), H = JSON.parse(raw.subarray(4, 4 + n0)); let o = 4 + n0; const oi = new Uint16Array(by.slice(o, o += H.index * 2)), oa = new Int16Array(by.slice(o, o += H.verts * 6)), ob = new Int8Array(by.slice(o, o += H.verts * 3)), oc = new Uint8Array(by.slice(o, o += H.verts * 3));
  const V2 = [], I2 = []; let nv = 0, ni = 0, ov = 0, oI = 0; rows.forEach((r, w) => { const h = H.parts[w], b = V2.length; if (h.n !== r.n) throw new Error('not the same stones'); if (isHand(r.n)) { /* (a corner's own numbers run in the order they were made: a stone's together) */ for (let k = 0; k < r.v; k++) V2.push(V[nv + k]); for (let k = 0; k < r.i; k++) I2.push(I[ni + k] - nv + b); nv += r.v; ni += r.i; } else { for (let k = ov; k < ov + h.v; k++) V2.push({ a: oa.subarray(k * 3, k * 3 + 3), b: ob.subarray(k * 3, k * 3 + 3), c: oc.subarray(k * 3, k * 3 + 3) }); for (let k = 0; k < h.i; k++) I2.push(oi[oI + k] - ov + b); r.v = h.v; r.i = h.i; } ov += h.v; oI += h.i; });
  V.length = I.length = 0; for (const v of V2) V.push(v); for (const i of I2) I.push(i);
}
if (V.length > 65535) throw new Error(V.length + ' corners: more than two bytes count');
/* the file: a line of JSON (the stones in order, how many corners and indices each), then places, slopes, shades and indices */
const headr = Buffer.from(JSON.stringify({ parts: rows, verts: V.length, index: I.length, scale: 1 / 256 }) + ' '), pad = Buffer.alloc((4 - (headr.length + 4) % 4) % 4, 32), A = new Int16Array(V.length * 3), B = new Int8Array(V.length * 3), C = new Uint8Array(V.length * 3); V.forEach((v, i) => { if (v.a) { A.set(v.a, i * 3); B.set(v.b, i * 3); C.set(v.c, i * 3); return; } const [p, n, s, col, lm] = v; for (let k = 0; k < 3; k++) { A[i * 3 + k] = Math.round(p[k] * 256); B[i * 3 + k] = Math.round(n[k] * 127); } C[i * 3] = Math.round(s * 255); C[i * 3 + 1] = Math.round(col * 255); C[i * 3 + 2] = lm * 255; });
const len = Buffer.alloc(4); len.writeUInt32LE(headr.length + pad.length); fs.writeFileSync(OUT, Buffer.concat([len, headr, pad, Buffer.from(new Uint16Array(I).buffer), Buffer.from(A.buffer), Buffer.from(B.buffer), Buffer.from(C.buffer)]));
console.log(V.length, 'corners', I.length / 3, 'faces', (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); for (const r of rows) console.log(r.n, r.i / 3);
