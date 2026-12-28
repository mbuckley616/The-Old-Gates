/* The Mark on paper: three giants to choose between, for the gate of stone (Session 3981). NOT THE GAME: nothing in src/ reads this.
   Each is one carved figure, as the Vault of the Tide's is, and none is of cut blocks. A figure is a formula: how far a place is from
   its skin (`d`), and what is there (`of`: [second stone, metal, lime, writing], each 0 to 1). `carve` draws a skin round the formula.
   Metres; y up, the floor 0; the face looks along +z. `hold` is the height at which the mountain rests on them. */
/* global THREE */
import { lambert } from '../../src/render/shared.js';
const { min, max, abs, sqrt, sin, cos, PI, atan2, hypot, exp } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const U = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, Cut = (a, b, k) => -U(-a, b, k);   // joined softly; b taken out of a
const pow2 = (v) => v * v, ball = (x, y, z, a, b, c, r) => hypot(x - a, y - b, z - c) - r;
const egg = (x, y, z, a, b, c, rx, ry, rz) => { const p = (x - a) / rx, q = (y - b) / ry, s = (z - c) / rz, k0 = hypot(p, q, s), k1 = hypot(p / rx, q / ry, s / rz); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
/* a limb from A to B, thick r0 at one end and r1 at the other, with `belly` more in the middle; `lb` keeps how far along it is */
let lb = 0; const limb = (x, y, z, A, B, r0, r1, belly = 0) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], t = cl(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz)); lb = t; return hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) - mix(r0, r1, t) - belly * sin(PI * t); };
const path = (x, y, z, P, R) => { let d = 1e9, at = 0; for (let i = 1; i < P.length; i++) { const q = limb(x, y, z, P[i - 1], P[i], R[i - 1], R[i]); if (q < d) { d = q; at = i - 1 + lb; } } lb = at / (P.length - 1); return d; };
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

/* ---- 1. THE OLD MAN. Bare to the waist, on one knee, the load across his neck; grey granite; the mountain has dripped on him so long that
   lime has run white down his back and arms, and his beard has reached the floor and taken root in it. The writing is cut into his skin. */
const oldMan = () => {
  const HK = 11.5, HC = [0, 75.5, 33], hf = frame(HC, [0, -0.13, 1], [0, 1, 0.13], HK), RH = frame([19, 51, 31], [-0.35, -0.75, 0.65], [0.1, -0.75, -0.7], 6.2), LH = frame([-37, 86.3, 13], [0.5, 0.12, 0.8], [0, 1, 0], 6.6);
  const beardP = [[0, 65, 38], [-0.5, 52, 40], [-2, 34, 40], [-4, 16, 42], [-5, -3, 46]], beardR = [6, 7, 6.5, 6.5, 8];
  const S = {};
  const parts = (x, y, z) => {
    const s = abs(x);
    /* trunk: hips, belly, ribs, the yoke of the shoulders bent under */
    let b = egg(x, y, z, 0, 38, -8, 18, 15, 14); b = U(b, egg(x, y, z, 0, 54, -1, 17, 17, 13), 9); b = U(b, egg(x, y, z, 0, 67, 5, 23, 17, 15.5), 10); b = U(b, limb(s, y, z, [6, 77, 3], [23, 77, 6], 10, 10), 8);
    b = U(b, egg(s, y, z, 9.5, 67, 17, 11, 7.6, 5.5), 4); if (z > 4) { b += 0.9 * exp(-((x / 1.3) ** 2)) * sm(38, 46, y) * sm(76, 70, y); if (y < 62) b += 0.8 * sin(y * 0.62 + 1) * sm(14, 6, s) * sm(36, 42, y) * sm(62, 58, y); } else { b += 1.6 * exp(-((x / 2.2) ** 2)) * sm(30, 44, y); }
    if (s > 9) b += 0.7 * sin((y + s * 0.5 - z * 0.3) * 0.85) * sm(9, 14, s) * sm(48, 54, y) * sm(72, 66, y);
    b = U(b, limb(x, y, z, [0, 74, 10], [0, 73, 27], 9.5, 8.5), 6);
    /* the arm that is up, and the arm that thrusts on his own knee */
    b = U(b, limb(x, y, z, [-23, 77, 6], [-44, 65, 9], 9.4, 7, 1.4), 5); b = U(b, limb(x, y, z, [-44, 65, 9], [-38.5, 82, 13], 7.4, 4.8, 1.2), 3); b = U(b, ball(x, y, z, -45.5, 63, 8, 5.4), 3);
    { const q = LH(x, y, z); b = U(b, hand(q[0], q[1], q[2], 1) * 6.6, 2); }
    b = U(b, limb(x, y, z, [23, 77, 6], [37.5, 59, 11], 9.6, 7, 1.6), 5); b = U(b, limb(x, y, z, [37.5, 59, 11], [22, 53.5, 27], 7.4, 4.8, 1.1), 3); { const q = RH(x, y, z); b = U(b, hand(q[0], q[1], q[2], -1) * 6.2, 2); }
    /* legs: the raised knee on the right, the one he kneels on on the left */
    b = U(b, limb(x, y, z, [10, 36, -6], [17, 41, 27], 13.5, 9, 1), 6); b = U(b, limb(x, y, z, [17, 41, 27], [17.5, 7, 22], 9, 5.4, 1.8), 4); b = U(b, ball(x, y, z, 17, 42, 30, 7), 4); b = U(b, limb(x, y, z, [17.5, 4.5, 18], [18.5, 2.5, 42], 6, 4.8), 4); for (let i = 0; i < 5; i++) b = U(b, limb(x, y, z, [13.6 + i * 2.5, 2.6, 41], [13.2 + i * 2.7, 2, 47.5 - i * 0.9], 2, i ? 1.4 : 1.9), 0.9);
    b = U(b, limb(x, y, z, [-10, 36, -6], [-17, 9.5, 18], 13.5, 9.5, 1), 6); b = U(b, limb(x, y, z, [-17, 8.5, 16], [-17, 5, -26], 8.6, 5, 1.6), 4); b = U(b, limb(x, y, z, [-17, 4, -28], [-18, 7, -38], 5, 4), 4);
    S.body = b;
    /* the cloth round his hips, in heavy folds that hang to the floor behind the knee */
    { const v = cl((47 - y) / 47), a = atan2(z + 5, x + 2), left = sm(4, -8, x), hem = mix(24 + 0.7 * (z + 6) * (z > 0 ? 1 : 0), -3, left), R = 19 + v * (5 + 9 * left); let c = hypot((x + 3 * v * left) * 0.96, (z + 5 - 10 * v * left) / (1 + 0.42 * v * left)) - R; c = U(c, limb(x, y, z, [9, 38, -4], [15.5, 44, 21], 15, 11.6), 4); c = U(c, limb(x, y, z, [-9, 36, -4], [-17, 16, 20], 15.5, 13.5), 7);
      c += (2.0 * pow2(0.5 + 0.5 * sin(a * 9 + 1.6 * sin(a * 3 + 1) + y * 0.04)) + 0.6 * (0.5 + 0.5 * sin(a * 23 + y * 0.09 + 2 * sin(a * 5)))) * sm(49, 36, y); S.cloth = max(c * 0.72, y - 47 + 1.5 * sin(a * 2 + 1), (hem - y) * 0.7); S.rope = limb(x, y, z, [-60, 46, 0], [60, 46, 0], 1, 1) > 40 ? 9 : hypot(max(0, hypot(x, (z + 4) * 1.1) - 19.6, 0) + max(0, 19.6 - hypot(x, (z + 4) * 1.1)), y - 46.4) - 1.9 + 0.3 * sin(a * 40 + y * 2); }
    /* the head, and his hair drawn back */
    { const m = far(x, y, z, ...HC, 15); if (m > 9) { S.head = m; S.hair = m; } else { const q = hf(x, y, z); S.head = head(q[0], q[1], q[2], { age: 1, jaw: 1.02, brow: 1.45, frown: 0.7, sad: 0.8, open: 0.5 }) * HK;
      const u = atan2(q[0], q[1] + 0.3), h = max(egg(q[0], q[1], q[2], 0, 0.14, -0.24, 0.86, 0.96, 0.92), q[2] - 0.34 + max(0, q[1] - 0.5) * 0.2 - 0.3 * sm(0.5, 0.75, abs(q[0]))) + 0.03 * sin(u * 26 + 3 * sin(q[2] * 3)); S.hair = h * HK * 0.8; } }
    /* the beard: locks that run down, and spread into the floor as roots do */
    { const t = cl((70 - y) / 70); const wide = 1 + 1.15 * sm(62, 40, y) + 1.5 * sm(26, 0, y), xx = (x + 3 * t) / wide - 3 * t; let q = path(xx, y, z, beardP, beardR), a = xx * 0.95 + 1.5 * sin(y * 0.085) + 0.7 * sin(y * 0.19 + xx * 0.5), ro = 2.1 * abs(sin(a * 0.8)) + 0.7 * abs(sin(a * 2.3 + 1)) + 0.25 * abs(sin(a * 6 + y * 0.1)); if (y > 14 && y < 50) q = max(q, 1.6 - abs(x + 3 - 5 * sin(y * 0.07)) - (y < 32 ? (32 - y) * 0.14 : (y - 32) * 0.1)); q = max(q, -(z - 20 - (y > 56 ? (y - 56) * 0.6 : 0))) + ro * (0.45 + 0.55 * t);
      if (y < 14) for (const [A, B] of [[[7, 4, 46], [16, -1, 62]], [[-16, 4, 46], [-34, -1, 58]], [[0, 4, 50], [3, -1, 70]], [[-10, 4, 50], [-20, -1, 68]]]) q = U(q, limb(x, y, z, A, B, 3.4, 0.7), 4);
      const m = hf(x, y, z), mo = (limb(abs(m[0]), m[1], m[2], [0.05, -0.36, 0.93], [0.42, -0.66, 0.68], 0.075, 0.1) + 0.02 * sin(m[0] * 40 + m[1] * 22)) * HK, side = (limb(abs(m[0]), m[1], m[2], [0.66, -0.1, 0.12], [0.4, -0.86, 0.6], 0.09, 0.26) + 0.03 * sin(m[1] * 9 + abs(m[0]) * 34)) * HK; S.beard = U(U(q, side, 3), mo, 1.2) * 0.62; if (abs(m[0]) < 0.3 && m[1] > -0.6 && m[1] < -0.4 && m[2] > 0.6) S.beard = max(S.beard, -(egg(m[0], m[1], m[2], 0, -0.52, 0.95, 0.27, 0.085, 0.3)) * HK); }
    return S;
  };
  /* the lime: hung from the load and run down him, in tongues */
  const runs = [[-28, 91, 3, 44, 3.4], [-19, 91, 8, 52, 3], [17, 91, 9, 50, 3.2], [27, 91, 4, 42, 3.8], [33, 90, -2, 30, 2.8], [-45, 64, 10, 36, 2.4], [-41, 66, 12, 47, 1.8], [38, 60, 12, 26, 2.6], [12, 90, -14, -3, 4.6], [-12, 90, -16, -3, 5], [-26, 90, -10, 6, 3]], drip = (x, y, z) => { let d = 1e9; for (const [a, t, c, f, r] of runs) if (abs(x - a) < 14 && abs(z - c) < 14) d = U(d, limb(x + sin(y * 0.2 + a) * 0.8, y, z, [a, t, c], [a * 1.03, f, c + 1], r, r * 0.34) - 2.4 * exp(min(0, y - t + 2.5) * 0.6) + 0.25 * sin(y * 0.8 + a) + 0.12 * sin(y * 2.3 + a * 2), 3); return d; };
  return { name: 'old', hold: 88, low: [-62, -2, -44], high: [62, 92, 76], fine: [[-15, 50, 18], [15, 91, 52]], cell: 0.62,
    d: (x, y, z) => { const p = parts(x, y, z); let q = U(p.body, min(p.cloth, p.rope), 0.8); q = U(q, p.head, 1.2); q = U(q, p.hair, 0.4); q = U(q, p.beard, 0.5); return U(q + 0.12 * n3(x * 0.5, y * 0.5, z * 0.5), drip(x, y, z), 2.4); },
    of: (x, y, z) => { const p = parts(x, y, z), skin = min(p.body, p.head), other = min(p.hair, p.beard, p.cloth, p.rope), k = other < skin ? 1 : 0, L = drip(x, y, z), foot = sm(10, 0, y) * 0.7; return [k, 0, max(sm(1.0, -0.6, L), (p.beard < skin && p.beard < p.cloth ? sm(46, 4, y) * 0.75 : 0), foot * 0.5), !k && p.head > 2 && (y > 46 || x > 8) ? 1 : 0]; } };
};

/* ---- 2. THE WOMAN. She kneels upright on both knees and carries it on her head and two palms, as water is carried. Nearest to the Vault's
   giant: a figure in a robe, in two stones, black and pale, with iron let into it. The load has split her from the crown to the hip, and
   somebody has pinned the split with iron. Her plaits come to the floor. The writing is woven into the robe. */
const woman = () => {
  const HK = 10.6, HC = [0, 88, 3], cr = (y) => 5.2 + 1.5 * sin(y * 0.31) + 1.1 * sin(y * 0.83 + 1) + (y < 70 ? (70 - y) * 0.13 : 0), S = {}, palms = [-1, 1].map((q) => frame([q * 31, 106.2, 5], [-q * 0.45, 0.02, 1], [0, 1, 0], 6));
  const plait = (q) => [[q * 8.5, 86, -3], [q * 12.5, 78, 4], [q * 12, 68, 13], [q * 11, 52, 16.5], [q * 13, 36, 29], [q * 16, 24, 41], [q * 18, 8, 47.5], [q * 21, 0, 52]], PR = [3.4, 3.8, 3.9, 3.9, 3.9, 3.8, 3.4, 2.2];
  const skirt = (x, y, z) => { const v = cl((50 - y) / 50), a = atan2(z - 6 * v, x), fw = max(0, sin(a)), hem = sm(0.8, 1, v) * 5, Rx = 13.5 + 23 * sm(0, 0.75, v) + hem, Rz = 11 + (fw > 0 ? 31 : 25) * sm(0.02, 0.62, v) + hem, r = hypot(x / Rx, (z - 6 * v) / Rz); let d = (r - 1) * min(Rx, Rz) * 0.86; d = U(d, limb(x < 0 ? -x : x, y, z, [9, 30, 4], [13.5, 17, 34], 13, 12), 7); const f = 0.5 + 0.5 * sin(a * 19 + 2.2 * sin(a * 4 + 0.6) + y * 0.03), g = 0.5 + 0.5 * sin(a * 44 + y * 0.05 + 3 * sin(a * 6)); d += (1.9 * f * f + 0.35 * g) * sm(0.03, 0.5, v) * (0.5 + 0.5 * sm(0.3, 0.9, v)); return max(d, y - 51) * 0.82; };
  const parts = (x, y, z) => {
    const s = abs(x);
    let r = egg(x, y, z, 0, 50, 0, 13.5, 14, 11); r = U(r, egg(x, y, z, 0, 63, 0.5, 17, 14, 12), 8); r = U(r, limb(s, y, z, [5, 72, 0], [18, 72.5, 0], 7.5, 7.6), 6); r = U(r, ball(s, y, z, 7.6, 62, 9.2, 5.6), 5);
    r = U(r, limb(s, y, z, [18, 72.5, 0], [35, 82, 4], 8, 6.4, 0.5), 5);                                                                  // the sleeve, that falls open at the elbow
    { const t = cl((90 - y) / 32), cx = 33.5 + 2 * t, w = 6.2 + 4.2 * t, e = hypot((s - cx) / w, (z - 4) / (6.4 - 0.6 * t)), f = 0.9 * sin((s - cx) * 0.95 + y * 0.05 + (z > 4 ? 0 : 1.5)) * t; let sl = max((e - 1) * 5.6 + f, y - 89, 57 + abs(s - cx) * 0.5 - y); sl = max(sl, -max((e - 0.62) * 5.6 + f * 0.4, y - 74)); r = U(r, sl * 0.8, 3); }
    r += (0.5 + 0.5 * sin((x * 0.75 + (72 - y) * (x < 0 ? -0.55 : 0.55)) * 0.95 + z * 0.15)) * 0.7 * sm(48, 54, y) * sm(80, 72, y); { const q = (x + (y - 60) * 0.75); r -= 1.3 * sm(5.5, 4, abs(q)) * sm(48, 52, y) * sm(80, 76, y); S.sash = abs(q); }
    S.robe = U(r, skirt(x, y, z), 3); { const w = max(hypot(x / 14.8, z / 12.2) * 12.2 - 12.2 - 1.1, abs(y - 49) - 2.6); S.belt = w; }
    let f = limb(x, y, z, [0, 72, 1], [0, 82, 1.5], 6.4, 5.4); f = U(f, limb(s, y, z, [34.5, 82, 4], [31.5, 101, 5], 4.9, 3.6, 0.8), 2); { const q = palms[x < 0 ? 0 : 1](x, y, z); f = U(f, hand(q[0], q[1], q[2], x < 0 ? -1 : 1) * 6, 1.6); }
    S.neck = f; const cuff = max(hypot(s - 33.5, z - 4) - 6.7, abs(y - 88.4) - 1.5); S.cuff = cuff;
    { const m = far(x, y, z, ...HC, 14); if (m > 8) { S.head = m; S.hair = m; } else { const q = [x / HK, (y - HC[1]) / HK, (z - HC[2]) / HK]; S.head = head(q[0], q[1], q[2], { age: 0.22, jaw: 0.96, brow: 0.95, sad: 0.12, open: 0, wide: 1.02 }) * HK; const a = q[0] * 13 + (q[1] > 0 ? q[1] * 2 * (q[0] < 0 ? 1 : -1) : 0); S.hair = (max(egg(q[0], q[1], q[2], 0, 0.14, -0.14, 0.87, 0.97, 0.93), q[2] - 0.5 + 0.55 * sm(0.62, 0.0, q[1]) + 0.12 * abs(q[0])) + 0.028 * sin(a * 2.3 + q[2] * 4)) * HK * 0.8; } }
    { let p = 1e9; const q = x < 0 ? -1 : 1, P = plait(q); p = path(x, y, z, P, PR); const t = lb * 46; p += 0.85 * abs(sin(t + (x - q * 13) * 0.5 * q)) + 0.25 * sin(t * 4 + x * 2.2) - 0.4; S.plait = p * 0.72; S.tie = max(path(x, y, z, [P[5], P[6]], [4.7, 4.5]), abs(y - 13) - 1.9); }
    /* the pad between her head and the load: a coil of cloth three times round */
    { const h = hypot(x, z - 1.5); S.pad = min(hypot(h - 7.5, y - 99.2) - 2.4, hypot(h - 8.2, y - 102.8) - 2.5, hypot(h - 8.6, y - 106.2) - 2.3, max(h - 8, abs(y - 102) - 6)) + 0.35 * sin(atan2(z, x) * 12 + y * 1.1); }
    return S;
  };
  /* the split, from under the load, down by one eye, through the neck and breast and out at the hip; and the iron over it */
  const split = (x, y, z) => { const side = z > -6 ? abs(x - cr(y)) - 0.16 - 0.55 * sm(96, 60, y) * (0.6 + 0.4 * sin(y * 0.9)) : 9; return max(side, 34 - y, y - 98); }, PINS = [95.4, 75.5, 67, 58, 43, 36], skin = (x, y, z) => { const p = parts(x, y, z); return min(p.robe, p.neck, p.head, p.belt, p.hair); };
  const pinZ = PINS.map((y) => { let z = 60; while (z > 0 && skin(cr(y), y, z) > 0.1) z -= 0.15; return z; }), pins = (x, y, z) => { let d = 1e9; PINS.forEach((h, i) => { const r = i ? 1 : 0.62, u = x - cr(h), w = max(abs(u) - 5 * r, abs(y - h) - 0.75 * r, abs(z - pinZ[i] + abs(u) * 0.16) - 0.95), e = max(abs(abs(u) - 4.6 * r) - 1 * r, abs(y - h) - 1.5 * r, abs(z - pinZ[i] + abs(u) * 0.16) - 1.1); d = min(d, w, e); }); return d; };
  const bands = [[4.5, 9.5], [19.5, 23]], inBand = (y) => bands.some(([a, b]) => y > a && y < b);
  return { name: 'woman', hold: 108.4, low: [-46, -2, -44], high: [46, 111, 62], fine: [[-13, 74, -14], [13, 101, 17]], cell: 0.6,
    d: (x, y, z) => { const p = parts(x, y, z); let r = p.robe; for (const [a, b] of bands) r -= 0.35 * sm(a - 0.2, a + 0.3, y) * sm(b + 0.2, b - 0.3, y); let q = min(r, p.belt, p.cuff, p.pad); q = U(q, p.neck, 0.6); q = U(q, p.head, 1); q = U(q, p.hair, 0.4); q = Cut(q, split(x, y, z), 0.5); q = min(q, p.plait, p.tie, pins(x, y, z)); return q + 0.05 * n3(x * 0.6, y * 0.6, z * 0.6); },
    of: (x, y, z) => { const p = parts(x, y, z), flesh = min(p.neck, p.head), cloth = min(p.robe, p.plait, p.hair, p.pad), pin = pins(x, y, z), iron = min(p.belt, p.cuff, p.tie, pin), b = bands.some(([a, c]) => abs(y - a) < 0.55 || abs(y - c) < 0.55) && p.robe < 1 && p.plait > 0.5 ? 1 : 0, m = iron < 0.3 || b ? 1 : 0; return [cloth < flesh ? 1 : 0, m, 0, !m && p.plait > 0.5 && ((inBand(y) && p.robe < 1) || (S.sash < 3.4 && y > 52 && y < 79 && p.robe < flesh && abs(x) < 20)) ? 1 : 0]; } };
};

/* ---- 3. THE THREE. One body with three faces and six arms, each pair over its own face; there is no behind it. It is of the mountain and
   nothing else: no cloth, no hair, no crown. The rock overhead has come down on its heads in raw columns and gone into them. The layers of the
   Mark's cliffs run through it, folded with the arms and broken where they bend. The faces are three ages of one stone: sharp, worn, and
   almost gone, with lime run down over it as it runs in a cave. It sits in the floor it has broken. The writing follows one layer round it. */
const three = () => {
  const HK = 13, HY = 70, A3 = PI * 2 / 3, S = {}, O = [{ age: 0, jaw: 0.96, brow: 1.15, open: 1, frown: 0.5, sad: 0.5, wide: 1 }, { age: 0.5, jaw: 1.12, brow: 1.2, open: 0.5, frown: 0.3, sad: 0.75, wide: 1.05 }, { age: 0.8, jaw: 1, brow: 1.2, open: 0, sad: 0.9, wide: 1.02 }], palm = [-1, 1].map((q) => frame([q * 15.5, 98.2, 25], [-q * 0.25, 0.05, 1], [0, 1, 0], 6.4));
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
  const parts = (X, y, Z) => {
    const a = atan2(X, Z), i = ((Math.round(a / A3) % 3) + 3) % 3, [x, z] = turn(X, Z, i), s = abs(x), C = calm(X, y, Z); S.i = i;
    /* the trunk, three breasts to it */
    let b = max(hypot(X, Z) - mix(18, 21, sm(4, 48, y)), y - 52, -6 - y); b = U(b, egg(s, y, z, 7.6, 45, 17.5, 10.5, 8.4, 6.4), 4); b = U(b, egg(x, y, z, 0, 29, 12, 11, 15, 8), 5); if (z > 10) b += 0.9 * exp(-((x / 1.2) ** 2)) * sm(12, 18, y) * sm(52, 46, y);
    /* shoulders stand between the faces, two arms from each: up and forward to the load */
    b = U(b, limb(s, y, z, [15, 53, 5], [23.5, 56, 9.5], 9.5, 8.5), 5); b = U(b, limb(s, y, z, [22.5, 57, 10], [31.5, 75, 20.5], 7.8, 5.8, 1), 3.4); b = U(b, limb(s, y, z, [31.5, 75, 20.5], [18.5, 95, 23.5], 6, 4.2, 0.9), 1.8); { const q = palm[x < 0 ? 0 : 1](x, y, z); b = U(b, hand(q[0], q[1], q[2], x < 0 ? -1 : 1) * 6.4, 1.4); }
    b = U(b, max(hypot(X, Z) - 11.5, abs(y - 57) - 6), 5); b = U(b, limb(x, y, z, [0, 6, 10], [0, 7, 36], 14, 11.5), 5); b = U(b, ball(x, y, z, 0, 10, 39, 8.5), 5);
    /* hard layers stand out and soft ones are worn back; along a break the stone has parted */
    { const h = layer(X, y, Z), f = h / 3.4, n = Math.floor(f), t = f - n, g = (k) => (hash(k) - 0.5) * 1.9; if (b < 6) { b += mix(g(n), g(n + 1), sm(0.74, 0.98, t)) * (1 - C) * sm(99, 94, y) - 0.12 * sin(h * 5.1) * (1 - C); const q = breaks(X, y, Z), wide = 0.35 + 0.3 * sin(y * 0.4 + X * 0.3), o = hypot(X, Z) > 22; for (let k = 0; k < 3; k++) if (k || o) b = max(b, (wide - abs(q[k])) * (1 - C) - C * 9); } S.h = h; } S.body = b;
    { const m = hypot(X, y - HY, Z) - 22; if (m > 8) S.head = m; else { const q = [x / HK, (y - HY) / HK, (z - 5.2) / HK], base = egg(q[0], q[1], q[2], 0, -0.02, 0.16, 0.72, 0.95, 0.68), o = O[i]; let h = head(q[0], q[1], q[2], o);
        if (i === 0) h = mix(h, base, -0.07); if (i === 1) { h = mix(h, base, 0.24) + 0.02 * n3(q[0] * 5, q[1] * 5, q[2] * 5); h = max(h, q[2] + 0.55 * q[1] + 0.3 * q[0] - 0.84 + 0.03 * n3(q[0] * 9, q[1] * 9, 2)); } if (i === 2) h = mix(h, U(base, limb(q[0], q[1], q[2], [0, 0.2, 0.74], [0, -0.2, 0.86], 0.08, 0.13), 0.14), 0.5) + 0.02 * n3(q[0] * 4, q[1] * 4, q[2] * 4) + 0.012 * n3(q[0] * 11, q[1] * 11, q[2] * 11);
        /* where the columns went in, the skull is cracked */
        for (const [u, v, l] of [[-0.16, 0.3, 0.4], [0.34, -0.22, 0.24]]) { const c = abs(q[0] - u - v * (0.9 - q[1]) - 0.05 * sin(q[1] * 13) - 0.02 * sin(q[1] * 31)) - 0.004 - 0.03 * sm(l, 0.95, q[1]); if (q[2] > 0) h = Cut(h, max(c, l - q[1]), 0.012); }
        S.head = U(max(h * HK, -99), max(hypot(X, Z) - 12.6, abs(y - 65) - 9), 1.2); } }
    S.col = column(X, y, Z); S.lime = 9; if (i === 2 && z > 3 && y > 44 && y < 92) { let k = 0; for (const [u, w, f] of lime) { const run = x - u - 0.7 * sin(y * 0.24 + u) - 0.25 * sin(y * 0.7), q = w * (0.12 + 0.6 * sm(f, f + 13, y) + 0.28 * sm(f + 8, 90, y)); k = max(k, sm(q, q * 0.45, abs(run)) * sm(f - 0.5, f + 3, y)); } S.lime = k > 0 ? min(b, S.head, S.col) - 1.0 * k + 0.55 + 0.1 * sin(y * 1.9 + x) : 9; } return S;
  };
  /* the floor it has been driven through: broken rings, each tilted up and out */
  const rub = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z); if (r < 30 || r > 82 || y > 22) return max(30 - r, r - 82, y - 22, 2); let d = 1e9; [[50, 15, 13, 7.5], [62, 21, 11, 4], [73, 27, 9, 1.6]].forEach(([R, n, w, h], j) => { const t = (a / (PI * 2) + 0.5) * n + j * 0.4, c = Math.floor(t), f = t - c - 0.5, k = abs(sin(c * 12.99 + j * 7)) , half = R * PI / n - 0.7, u = f * 2 * PI * R / n, tilt = 0.22 + 0.4 * k * (1 - j * 0.28), yy = y - (R + w / 2 - r) * tilt * (j ? 0.8 : 1) - h * (0.3 + 0.7 * k) + 2, zz = r - R; d = min(d, max(abs(u + zz * 0.2 * (k - 0.5)) - half, abs(zz) - w / 2, abs(yy) - 2.6)); }); return d * 0.8; };
  const FIG = (p) => U(U(U(p.body, p.head, 1), p.col, 0.35), p.lime, 1.1);
  return { name: 'three', hold: 100.2, low: [-84, -2, -84], high: [84, 102, 84], fine: [[-22, 50, -22], [22, 85, 22]], cell: 0.6,
    d: (x, y, z) => min(FIG(parts(x, y, z)) + 0.07 * n3(x * 0.6, y * 0.6, z * 0.6), rub(x, y, z)),
    of: (x, y, z) => { const p = parts(x, y, z), fig = min(p.body, p.head, p.col), R = rub(x, y, z), fl = R < min(fig, p.lime); return [p.col < min(p.body, p.head) - 0.05 ? 1 : 0, p.h, fl ? 1 : p.lime < fig + 0.4 ? -1 : 0, !fl && p.body < min(p.head, p.col, p.lime) && y > 14 && y < 94 && abs(p.h - 48) < 2.1 ? 1 : 0]; } };
};
export const GIANTS = { old: oldMan, woman, three };

/* a skin round a formula: a point in each cell the skin passes through, joined to its neighbours (surface nets). Blocks of eight cells whose
   middle is farther from the skin than their corners are never looked into */
function net(F, lo, hi, c, skip) {
  const B = 8, n = lo.map((v, i) => Math.ceil((hi[i] - v) / c / B) * B), sx = n[0] + 1, sy = n[1] + 1, idx = new Map(), P = [], tri = [], val = new Map(), key = (i, j, k) => i + sx * (j + sy * k), at = (i, j, k) => { const q = key(i, j, k); let v = val.get(q); if (v === undefined) val.set(q, v = F.d(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c)); return v; }, blocks = [];
  for (let k = 0; k < n[2]; k += B) for (let j = 0; j < n[1]; j += B) for (let i = 0; i < n[0]; i += B) if (abs(F.d(lo[0] + (i + B / 2) * c, lo[1] + (j + B / 2) * c, lo[2] + (k + B / 2) * c)) < B * c * 1.25) blocks.push([i, j, k]);
  const cells = []; for (const [I, J, K] of blocks) for (let k = K; k < K + B; k++) for (let j = J; j < J + B; j++) for (let i = I; i < I + B; i++) {
    const v = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)]; let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m++; if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, t = 0; for (const [a, b] of EDGE) if (v[a] < 0 !== v[b] < 0) { const f = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * f; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * f; z += (a >> 2) + ((b >> 2) - (a >> 2)) * f; t++; }
    const p = [lo[0] + (i + x / t) * c, lo[1] + (j + y / t) * c, lo[2] + (k + z / t) * c]; idx.set(key(i, j, k), P.length / 3); P.push(...p); cells.push([i, j, k]);
  }
  const quad = (a, b, d, e, flip) => { if (a === undefined || b === undefined || d === undefined || e === undefined) return; if (skip) { const m = [0, 1, 2].map((q) => (P[a * 3 + q] + P[d * 3 + q]) / 2); if (skip(...m)) return; } if (flip) tri.push(a, d, b, a, e, d); else tri.push(a, b, d, a, d, e); };
  for (const [i, j, k] of cells) { const o = at(i, j, k) < 0, g = (a, b, d) => idx.get(key(a, b, d)); if (j && k && o !== at(i + 1, j, k) < 0) quad(g(i, j - 1, k - 1), g(i, j, k - 1), g(i, j, k), g(i, j - 1, k), !o); if (i && k && o !== at(i, j + 1, k) < 0) quad(g(i - 1, j, k - 1), g(i - 1, j, k), g(i, j, k), g(i, j, k - 1), !o); if (i && j && o !== at(i, j, k + 1) < 0) quad(g(i - 1, j - 1, k), g(i, j - 1, k), g(i, j, k), g(i - 1, j, k), !o); }
  return [P, tri];
}
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

export function carve(which, { cell = 1 } = {}) {
  const F = GIANTS[which](), [a, b] = F.fine, inF = (x, y, z) => x > a[0] && x < b[0] && y > a[1] && y < b[1] && z > a[2] && z < b[2], out = { p: [], n: [], c: [], k: [], i: [] };
  for (const [lo, hi, c, skip] of [[F.low, F.high, F.cell * cell, inF], [a.map((v) => v - 0.4), b.map((v) => v + 0.4), 0.17 * cell, null]]) {
    const [P, tri] = net(F, lo, hi, c, skip), o = out.p.length / 3, e = c * 0.45;
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; let nx = F.d(x + e, y, z) - F.d(x - e, y, z), ny = F.d(x, y + e, z) - F.d(x, y - e, z), nz = F.d(x, y, z + e) - F.d(x, y, z - e); const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let oc = 0; for (const [h, w] of [[0.8, 0.5], [2.4, 0.3], [6, 0.16], [13, 0.09]]) oc += w * cl(1 - F.d(x + nx * h, y + ny * h, z + nz * h) / h); const s = max(0.12, 1 - 0.92 * oc);
      out.p.push(x, y, z); out.n.push(nx, ny, nz); out.c.push(s, s, s); out.k.push(...F.of(x, y, z)); }
    for (const t of tri) out.i.push(t + o);
  }
  const g = new THREE.BufferGeometry(), f = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); f('position', out.p, 3); f('normal', out.n, 3); f('color', out.c, 3); f('aK', out.k, 4); g.setIndex(out.i);
  const m = new THREE.Mesh(g, stone(which)); m.castShadow = m.receiveShadow = true; m.name = 'giant:' + which; m.userData.hold = F.hold; return m;
}

/* what each is cut from. The writing is lines of signs, a sign about as tall as a man, with the light in the bottom of the cut */
const SKIN = {
  old: { glow: [1.0, 0.56, 0.2], rows: 5.2, sign: 1.9, lit: 0.9, col: /* glsl */`
    vec3 skin = mix(vec3(0.20, 0.21, 0.235), vec3(0.36, 0.365, 0.375), cloud) * (0.86 + 0.3 * grain); skin = mix(skin, vec3(0.13, 0.135, 0.15), 0.35 * smoothstep(0.6, 0.8, speck));
    vec3 other = mix(vec3(0.115, 0.12, 0.13), vec3(0.22, 0.215, 0.21), cloud) * (0.8 + 0.4 * grain); vec3 lime = mix(vec3(0.62, 0.58, 0.48), vec3(0.86, 0.83, 0.74), grain);
    float top = smoothstep(0.45, 0.95, nn.y) * smoothstep(0.45, 0.7, cloud + grain * 0.3) * (1.0 - k.x * 0.6); float run = smoothstep(0.60, 0.80, texture2D(noiseTex, vec2(uv.x * 0.06, wp.y * 0.004)).r) * step(nn.y, 0.6) * 0.5;
    m = mix(skin, other, k.x); m = mix(m, lime, clamp(k.z + top * 0.35 + run * (1.0 - k.x), 0.0, 0.95));` },
  woman: { glow: [1.0, 0.62, 0.26], rows: 0.0, sign: 1.35, lit: 1.15, col: /* glsl */`
    vec3 pale = mix(vec3(0.60, 0.53, 0.44), vec3(0.80, 0.74, 0.64), cloud); pale = mix(pale, vec3(0.42, 0.28, 0.18), vein * 0.22);
    vec3 dark = mix(vec3(0.035, 0.037, 0.045), vec3(0.085, 0.085, 0.10), cloud); dark = mix(dark, vec3(0.42, 0.40, 0.38), vein * 0.55); gloss = 0.8 * (1.0 - k.y);
    vec3 iron = mix(vec3(0.17, 0.13, 0.11), vec3(0.42, 0.20, 0.09), smoothstep(0.35, 0.7, grain * 0.6 + cloud * 0.5)); float rust = smoothstep(0.62, 0.85, texture2D(noiseTex, vec2(uv.x * 0.12, wp.y * 0.005)).r) * (1.0 - k.x) * 0.45;
    m = mix(pale, dark, k.x); m = mix(m, vec3(0.45, 0.20, 0.08), rust); m = mix(m, iron, k.y);` },
  three: { polar: 1, glow: [1.0, 0.72, 0.36], rows: 0.0, sign: 1.5, lit: 0.95, col: /* glsl */`
    float r = length(lp.xz), quiet = smoothstep(23.0, 19.5, r) * smoothstep(56.0, 60.0, lp.y) * smoothstep(90.0, 84.0, lp.y), h = vK.y + 0.7 * (cloud - 0.5), f = h / 3.4, bn = floor(f), bt = fract(f), fw = fwidth(h) + 0.02;
    float a = texture2D(noiseTex, vec2(bn * 0.173, 0.31)).r, b = texture2D(noiseTex, vec2((bn + 1.0) * 0.173, 0.31)).r, bed = clamp((mix(a, b, smoothstep(0.8, 0.98, bt)) - 0.5) * 2.6 + 0.5, 0.0, 1.0);
    vec3 blue = vec3(0.255, 0.29, 0.345), slate = vec3(0.115, 0.13, 0.16), pale = vec3(0.60, 0.62, 0.64), rust = vec3(0.40, 0.235, 0.12);
    m = mix(slate, blue, bed); m *= 0.9 + 0.12 * sin(h * 5.1);
    float qz = 1.0 - smoothstep(0.32, 0.32 + fw, abs(mod(h + 5.0, 23.0) - 11.5)), rs = 1.0 - smoothstep(0.2, 0.2 + fw, abs(mod(h + 2.0, 31.0) - 15.5)); m = mix(m, pale, qz * 0.85 * smoothstep(0.25, 0.45, cloud)); m = mix(m, rust, rs * 0.8);
    m = mix(m, mix(vec3(0.215, 0.24, 0.28), vec3(0.32, 0.35, 0.395), cloud), quiet); m = mix(m, pale, vein * 0.16 * quiet);
    m = mix(m, mix(vec3(0.10, 0.108, 0.125), vec3(0.215, 0.225, 0.245), cloud * 0.6 + 0.4 * grain), k.x); m *= 0.82 + 0.36 * grain; m = mix(m, m * 0.6, smoothstep(0.6, 0.8, speck) * 0.4);
    m = mix(m, mix(vec3(0.36, 0.37, 0.37), vec3(0.56, 0.565, 0.55), grain), smoothstep(0.35, 0.75, -vK.z)); m = mix(m, mix(vec3(0.2, 0.205, 0.22), vec3(0.34, 0.34, 0.35), grain), step(0.5, k.z)); gloss = 0.3 * (1.0 - k.z); k.w *= smoothstep(0.8, 0.55, abs(nn.y));` },
};
const made = {}; export function stone(which) {
  if (made[which]) return made[which]; const S = SKIN[which], f = (v) => v.toFixed(3);
  return (made[which] = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'mark-giant:' + which, vpars: 'attribute vec4 aK; varying vec4 vK; varying vec3 vWN; varying vec3 vLP; varying vec3 vLN;', vnormal: 'vLN = normal; vK = aK; vLP = position; vWN = normalize(mat3(modelMatrix) * normal);',
    fpars: 'varying vec4 vK; varying vec3 vWN; varying vec3 vLP; varying vec3 vLN; uniform sampler2D noiseTex; vec3 kGlow; float gloss;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vWPos, lp = vLP, m; vec4 k = clamp(vK, 0.0, 1.0); k.x = smoothstep(0.35, 0.65, k.x); k.y = smoothstep(0.35, 0.65, k.y); gloss = 0.12; vec3 an = abs(vLN); vec2 uv = an.y > 0.6 ? lp.xz : vec2(an.x > an.z ? lp.z : lp.x, lp.y);
      float cloud = clamp(0.5 + (texture2D(noiseTex, lp.xy * 0.011 + lp.z * 0.007).r - 0.5) * 1.1 + (texture2D(noiseTex, lp.zy * 0.031 + lp.x * 0.013).g - 0.5) * 0.7, 0.0, 1.0), grain = texture2D(noiseTex, uv * 0.23).g * 0.5 + texture2D(noiseTex, uv * 0.61).b * 0.5, speck = texture2D(noiseTex, uv * 0.083 + 0.4).r;
      vec3 q = lp + 14.0 * (vec3(texture2D(noiseTex, lp.xy * 0.017).r, texture2D(noiseTex, lp.zy * 0.019).g, texture2D(noiseTex, lp.xz * 0.021).b) - 0.5); float vv = abs(sin(dot(q, vec3(0.21, 0.33, 0.17)) * 0.9)), vein = 1.0 - smoothstep(0.02, 0.02 + 0.06 + fwidth(vv), vv);
      ${S.col}
      /* the writing */ ${S.polar ? 'uv = vec2(atan(lp.x, lp.z) * 22.0, vK.y - 0.75); lp.y = uv.y;' : ''}
      float rows = ${f(S.rows)}, sg = ${f(S.sign)}, on = smoothstep(0.55, 0.8, k.w); if (rows > 0.0) { float ry = lp.y / rows, fy = fract(ry); on *= step(0.28, fy) * step(fy, 0.28 + sg / rows * 1.0) * smoothstep(0.38, 0.5, texture2D(noiseTex, vec2(floor(ry) * 0.173, 0.4) + uv.x * 0.004).r); }
      vec2 g2 = vec2(uv.x, lp.y) / vec2(sg * 0.72, sg), gc = floor(g2), gf = fract(g2); if (rows > 0.0) gf.y = clamp((fract(lp.y / rows) - 0.28) * rows / sg, 0.0, 1.0); float r1 = texture2D(noiseTex, gc * 0.137 + 0.03).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g, px = fwidth(g2.x) * 0.7 + 0.01;
      float stem = 1.0 - smoothstep(0.07, 0.07 + px, abs(gf.x - 0.5)), n = floor(1.0 + r2 * 4.99), t = fract(gf.y * n + 0.15), tick = (1.0 - smoothstep(0.17, 0.17 + px * n, abs(t - 0.5))) * step(abs(gf.x - (r1 > 0.52 ? 0.66 : r1 > 0.46 ? 0.5 : 0.34)), r1 > 0.52 || r1 < 0.46 ? 0.2 : 0.34); float sign_ = max(stem, tick) * step(0.06, gf.y) * step(gf.y, 0.94) * on;
      sign_ *= 1.0 - smoothstep(0.25, 0.9, fwidth(g2.y)) * 0.6; m *= 1.0 - 0.75 * sign_; float pulse = 0.55 + 0.45 * sin(lp.y * 0.09 - uTime * 0.5 + 2.0 * texture2D(noiseTex, lp.xz * 0.01).r);
      kGlow = vec3(${S.glow.map(f)}) * (sign_ * 0.62 + on * 0.02) * ${f(S.lit)} * pulse; diffuseColor.rgb *= m;
    }`,
    flight: /* glsl */`{ vec3 nn = normalize(vWN), V = normalize(cameraPosition - vWPos), H = normalize(V + normalize(vec3(-0.45, 0.75, 0.5))); outgoingLight += (vec3(0.55, 0.6, 0.7) * pow(max(dot(nn, H), 0.0), 24.0) * 0.22 + vec3(0.5, 0.56, 0.7) * pow(1.0 - max(dot(nn, V), 0.0), 3.0) * 0.06) * gloss; outgoingLight += kGlow; }`,
  }));
}
