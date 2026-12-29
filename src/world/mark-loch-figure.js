/* The two who bear the gate of stone (Session 4012): each carved out of one piece, as he asked of whoever is inside ("more unique and distinct", 28 Dec 2026), and never of blocks.
   A figure is a formula, how far a place is from its skin, and `net` draws a skin round the formula: the way of the giants on paper (docs/regions/the-mark-giants.mjs, Session 3981),
   whose `head` this is. Metres; y up from the plinth; it looks along +z.
   WHO THEY ARE. They were set under the load when the gate was cut, and they have gone down under it. Bent at the neck, both hands on the haft of a great maul stood on its head, and a
   cloak that is the cliff: its beds run level through it and it goes into the rock behind them. The one on the left (south) is old, his eyes shut. The other's face has come away
   whole, along the bed it was cut across, and lies in the shallows at the foot of the stair (mark-loch-stair.js) */
const { min, max, abs, sin, cos, PI, atan2, exp, sqrt } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const U = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, Cut = (a, b, k) => -U(-a, b, k);
/* `Math.hypot` of three numbers, and of two, written out: the same sum to the bit (it scales by the largest and carries what each addition loses), in a quarter of the time. The two are a million and a half
   askings of `d`, each a score of these: they were half of all the Mark took to load (Session 4042) */
const hypot = (x, y, z) => { x = abs(x); y = abs(y); z = abs(z); const m = x > y ? (x > z ? x : z) : y > z ? y : z; if (m === 0) return 0; let n = x / m, u = n * n; n = y / m; let s = n * n, p = u + s, c = (p - u) - s; u = p; n = z / m; s = n * n - c; return sqrt(u + s) * m; };
const hypot2 = (x, y) => { x = abs(x); y = abs(y); const m = x > y ? x : y; if (m === 0) return 0; const a = x / m, b = y / m; return sqrt(a * a + b * b) * m; };
const ball = (x, y, z, a, b, c, r) => hypot(x - a, y - b, z - c) - r;
const egg = (x, y, z, a, b, c, rx, ry, rz) => { const p = (x - a) / rx, q = (y - b) / ry, s = (z - c) / rz, k0 = hypot(p, q, s), k1 = hypot(p / rx, q / ry, s / rz); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
/* a limb from A to B, thick r0 at one end and r1 at the other, with `belly` more in the middle: its numbers once, with the ball it lies in (`R` round the middle of it) */
const Limb = (A, B, r0, r1, belly = 0) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; return { a0: A[0], a1: A[1], a2: A[2], dx, dy, dz, ll: dx * dx + dy * dy + dz * dz, r0, dr: r1 - r0, belly, mx: A[0] + dx / 2, my: A[1] + dy / 2, mz: A[2] + dz / 2, R: hypot(dx, dy, dz) / 2 + max(r0, r1) + belly + 1e-6 }; };
const limb = (x, y, z, L) => { const { a0, a1, a2, dx, dy, dz } = L, t = cl(((x - a0) * dx + (y - a1) * dy + (z - a2) * dz) / L.ll), d = hypot(x - a0 - dx * t, y - a1 - dy * t, z - a2 - dz * t) - (L.r0 + L.dr * t); return L.belly ? d - L.belly * sin(PI * t) : d; };
/* `U(d, a limb, k)` and `U(d, a ball, k)`. Where the thing is `k` or more further off than `d`, `U` gives back `d` as it was: so a place outside the ball it lies in, by that much, need not ask it */
const J = (d, x, y, z, L, k) => { const u = x - L.mx, v = y - L.my, w = z - L.mz, q = d + k + L.R; return q <= 0 || u * u + v * v + w * w > q * q ? d : U(d, limb(x, y, z, L), k); };
const JB = (d, x, y, z, a, b, c, r, k) => { const u = x - a, v = y - b, w = z - c, q = d + k + r + 1e-6; return q <= 0 || u * u + v * v + w * w > q * q ? d : U(d, ball(x, y, z, a, b, c, r), k); };
/* a head, two high (the crown at 1, the chin at -1), looking along +z. o: age 0 to 1, open eyes 0 to 1, jaw, brow, wide, sad */
function headOf(o) {
  const age = o.age || 0, jaw = o.jaw || 1, br = o.brow || 1, w = o.wide || 1, L = [
    Limb([0.5 * w * jaw, -0.46, 0.08], [0.14 * jaw, -0.82, 0.62], 0.16, 0.15),
    Limb([0.1, 0.2 - (o.frown || 0) * 0.06, 0.8], [0.5 * w, 0.2 - (o.sad || 0) * 0.08, 0.55], 0.075 * br, 0.06 * br),
    Limb([0.17, -0.12, 0.77], [0.4, -0.11, 0.7], 0.03, 0.02),
    Limb([0, 0.2, 0.76], [0, -0.2, 0.99], 0.06, 0.088 + age * 0.02),
    Limb([0.15, -0.2, 0.93], [0.32, -0.56, 0.78], 0.02, 0.015)];
  return (x, y, z) => { const s = abs(x);
  let d = egg(x, y, z, 0, 0.12, -0.08, 0.74 * w, 0.88, 0.86); d = U(d, egg(x, y, z, 0, -0.14, 0.26, 0.56 * w, 0.8, 0.52), 0.14);
  d = J(d, s, y, z, L[0], 0.2); d = JB(d, x, y, z, 0, -0.84, 0.64, 0.17 * jaw, 0.12);
  d = JB(d, s, y, z, 0.42 * w, -0.12 - age * 0.02, 0.56, 0.15, 0.18);                                                           // cheekbones
  if (age) d = Cut(d, egg(s, y, z, 0.47, -0.42, 0.68, 0.13, 0.2, 0.14) + 0.15 * (1 - age), 0.16);                                                         // the hollows under them
  d = Cut(d, egg(s, y, z, 0.28, 0.06, 0.88, 0.2, 0.125, 0.2), 0.12);                                                                  // sockets
  d = J(d, s, y, z, L[1], 0.1);
  { const op = o.open || 0; let e = ball(s, y, z, 0.28, 0.045, 0.635, 0.158); if (op > 0.3) e = Cut(e, ball(s, y, z, 0.275, 0.02 - 0.03 * (1 - op), 0.815, 0.042), 0.012); const q = (s - 0.28) / 0.17, lid = 0.045 - 0.055 * (1 - op) - 0.05 * (1 - q * q) * (1 - op) + op * 0.05 * (1 - q * q), low = -0.02 - 0.045 * (1 - q * q);
    e = U(e, max(ball(s, y, z, 0.28, 0.045, 0.635, 0.188), lid - y), 0.015); e = U(e, max(ball(s, y, z, 0.28, 0.045, 0.635, 0.182), y - (op > 0.05 ? low : lid - 0.024)), 0.015); d = U(d, e, 0.03);
    if (age) d = J(d, s, y, z, L[2], 0.05); }
  d = J(d, x, y, z, L[3], 0.09); d = JB(d, s, y, z, 0.085, -0.222, 0.855, 0.06, 0.1); d = Cut(d, ball(s, y, z, 0.05, -0.31, 0.95, 0.035), 0.03);   // the nose
  { const dn = (o.sad || 0) * 0.06, g = (v, m, w) => exp(-(((v - m) / w) ** 2)), my = -0.492 - dn * sm(0.05, 0.26, s) * 1.6 + 0.012 * g(s, 0, 0.06); d = U(d, egg(x, y, z, 0, -0.5, 0.62, 0.3, 0.2, 0.24), 0.12);
    if (z > 0.3) d += -0.045 * g(y, my + 0.05 - 0.012 * g(s, 0, 0.035), 0.036) * g(s, 0.03, 0.16) - 0.055 * g(y, my - 0.06, 0.044) * g(s, 0, 0.135) + 0.05 * g(y, my, 0.015) * sm(0.3, 0.2, s) + 0.03 * g(s, 0.285, 0.04) * g(y, my, 0.05) + 0.03 * g(y, my - 0.15, 0.04) * g(s, 0, 0.13) + 0.016 * g(s, 0, 0.03) * sm(-0.44, -0.4, y) * sm(-0.3, -0.34, y); }
  if (age) { d = Cut(d, limb(s, y, z, L[4]), 0.07 * age); if (z > 0.3 && y > 0.24 && y < 0.72) d += 0.017 * age * sin(y * 46 + s * 3) * sm(0.26, 0.34, y) * sm(0.7, 0.58, y); if (s > 0.36) d += 0.012 * age * sin(atan2(y - 0.03, s - 0.3) * 13) * sm(0.44, 0.5, s) * sm(0.7, 0.55, s) * sm(0.3, 0.1, abs(y)); }
  d = U(d, egg(s, y, z, 0.75 * w, 0, -0.02, 0.07, 0.2, 0.12), 0.05); return d;
  };
}
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const hash = (v) => { const q = sin(v * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };

export const HOLD = 64.5;   /* how high over the plinth the load rests on their backs */
const HEAD = [0, 53.5, 17.5], HK = 7.6, BOW = 0.42;
/* where a place is in the head's own measure: bent forward by BOW */
const inHead = (x, y, z) => { const a = (y - HEAD[1]) / HK, b = (z - HEAD[2]) / HK; return [(x - HEAD[0]) / HK, a * cos(BOW) + b * sin(BOW), b * cos(BOW) - a * sin(BOW)]; };
const MASK = (q) => q[2] - 0.34 + 0.16 * q[1] + 0.1 * q[0] + 0.03 * sin(q[0] * 9 + q[1] * 4);   /* the bed the face came away along */
const FACE = { south: { age: 1, jaw: 1.08, brow: 1.3, open: 0, frown: 0.6, sad: 0.8, wide: 1.02 }, north: { age: 0.45, jaw: 1, brow: 1.2, open: 0, frown: 0.3, sad: 0.9, wide: 1 } };

/* one of them; `lost`: without its face */
export function bearer(which) {
  const o = FACE[which], lost = which === 'north', S = lost ? -1 : 1;
  const g = Array.from({ length: 60 }, (_, k) => (hash(k - 20 + (lost ? 20 : 0)) - 0.5) * 2.1), bed = (y) => { const f = y / 4.3 + 0.35, n = Math.floor(f), t = f - n; return mix(g[n + 20], g[n + 21], sm(0.8, 0.99, t)); };
  const head = headOf(o), BEARD = Limb([0, -0.75, 0.55], [0, -1.62, 0.5], 0.4, 0.16), FOOT = [-1, 1].map((q) => Limb([q * 5.4, 1.6, 9], [q * 6.4, 1.4, 16.5], 3.1, 2.5));
  const GRIP = [false, true].map((r) => { const up = r ? 1.9 : 0; return [0, 1, 2, 3].map((i) => Limb([(r ? 1 : -1) * 2.2, 33 + up - i * 0.95, 22.6 - i * 0.1], [(r ? -1 : 1) * 2.1, 32.6 + up - i * 0.95, 23.3 - i * 0.12], 0.78, 0.62)); });
  const L = [
    Limb([6, 57, 0], [15.5, 55.5, 1], 8.6, 7.8),
    Limb([0, 40, 2], [0, 5, 2], 9.2, 11),
    Limb([0, 56, 4], [0, 54, 14], 7.4, 6.2),
    Limb([15.8, 54, 3], [18.2, 38.5, 9.5], 6.6, 5.2, 1),
    Limb([18.2, 38.5, 9.5], [6.4, 32.4, 19.6], 5.3, 3.6, 0.7),
    Limb([6.6, 32.5, 19.4], [3.4, 31.6, 20.8], 2.9, 2.6)];
  const d = (X, y, z) => {
    const x = X * S, s = abs(x);
    /* the cloak: a cliff that has a back in it. Wider toward its foot, square behind, its folds upright and its beds level */
    const w = mix(20.5, 15.5, sm(0, 56, y)), dp = mix(15, 12, sm(0, 50, y)); let c = hypot2(x / w, (z + 5) / dp); c = (c - 1) * min(w, dp) * 0.92; c = max(c, y - 61, -2 - y); c = J(c, s, y, z, L[0], 6);
    if (c < 7) c += bed(y) * sm(62, 52, y) * 0.8 + 0.85 * sin(atan2(x, z + 6) * 15 + 0.8 * sin(y * 0.12)) * sm(50, 30, y) * sm(3.4, 0, z < 0 ? 0 : 0);
    const gap = max(s - mix(9.5, 7, sm(6, 48, y)), 3 - z, y - 52); c = Cut(c, gap, 1.6); let r = c;
    /* so far behind that nothing of the man himself can be nearer than his cloak (the furthest back of him is 11.6 behind z 2, and all the joins below take off less than 6 together) */
    if (-z - 15.6 < c) {
    /* it hangs open before, and he is in it: the chest, the belly, a tunic to the shins with its own few folds */
    let b = egg(x, y, z, 0, 47, 3, 13, 11, 8.6); b = J(b, x, y, z, L[1], 5); if (b < 4 && y < 40) b += 0.55 * sin(x * 1.25 + 0.3 * sin(y * 0.2)) * sm(40, 30, y); b = max(b, -y);
    b = U(b, max(hypot2(x, z - 2) - 11.6, abs(y - 31.5) - 1.5), 0.7);   /* a belt */
    b = J(b, x, y, z, L[2], 5);   /* the neck, bent level under it */
    b = J(b, x, y, z, FOOT[0], 1.4); b = J(b, x, y, z, FOOT[1], 1.4);   /* his feet */
    /* the arms, down and in to the haft; sleeves that stop short of the wrist */
    b = J(b, s, y, z, L[3], 3); b = J(b, s, y, z, L[4], 1.6); b = J(b, s, y, z, L[5], 0.8);
    { const hz = abs(z - 20.8), up = x > 0 ? 1.9 : 0; if (hz < 4 || 0.7 * hz - 2.5 < b + 0.7) /* (else the hands are too far off to be joined to) */ { let h = egg(s, y, z, 1.9, 31.9 + up, 20.8, 3.6, 2.2, 3.1); const G = x > 0 ? GRIP[1] : GRIP[0]; for (let i = 0; i < 4; i++) h = J(h, x, y, z, G[i], 0.25); b = U(b, h, 0.7); } }
    /* the maul, its head on the ground between his feet */
    let m = c; if (abs(z - 21) - 5.8 < c) { m = max(hypot2(x, z - 21) - 1.75 - 0.12 * sin(y * 1.1), y - 37.5, -y); m = min(m, max(abs(x) - 8.6 + 0.12 * (y - 5) ** 2 * 0.25, abs(y - 5.4) - 5.4, abs(z - 21) - 5.2)); m = Cut(m, max(abs(abs(x) - 5.4) - 0.32, 4.4 - abs(z - 21)), 0.12); m = min(m, max(abs(x) - 2.6, abs(y - 5.4) - 6, abs(z - 21) - 5.8)); m = min(m, ball(x, y, z, 0, 37.6, 21, 2.5)); }
    /* the head */
    const q = inHead(x, y, z), far = hypot(q[0], q[1], q[2]) - 1.25; let h; if (far > 0.35) h = far * HK; else { h = head(q[0], q[1], q[2]); if (lost) h = max(h, MASK(q)); if (!lost) { let k = limb(q[0], q[1], q[2], BEARD); if (k < 0.2) k += 0.05 * sin(q[0] * 26 + sin(q[1] * 7)) ; h = U(h, max(k, q[1] + 0.62), 0.1); } h *= HK; }
    r = min(U(b, h, 1), c, m); }
    /* what the years and the weight have done: split from the shoulder down, and worn */
    { const k = abs(x * 0.86 + (y - 40) * 0.24 + 1.1 * sin(y * 0.33) - (lost ? 10 : -11)) - 0.55 - 0.45 * sm(30, 58, y); if (r < 2) r = Cut(r, max(k, 41 - y, abs(r + 0.7) - 1.6), 0.2); }
    return r + 0.09 * sin(x * 1.1 + y * 0.4) * sin(y * 0.9 + z * 0.7) * sin(z * 1.3 + x * 0.3);
  };
  /* what is there: 1 the cliff's beds, in the cloak and nowhere else */
  const of = (X, y, z) => (y < 60 && (hypot2(X / 13, (z - 4) / 9) > 1 && z < 9 && y < 52) ? 1 : 0);
  return { d, of, lo: [-28, -1, -22], hi: [28, HOLD + 1, 32], fine: [[-10, 41, 10], [10, 64, 31]] };
}
/* the face that came away, lying on its back about its own middle; metres */
export function fallenFace() {
  const head = headOf(FACE.north); return { d: (x, y, z) => { const q = [x / HK, z / HK, y / HK + 0.45]; const r = hypot(q[0], q[1], q[2] - 0.5) - 1.3; return r > 0.3 ? r * HK : max(head(q[0], q[1], q[2]), -MASK(q) + 0.02) * HK; }, of: () => 0, lo: [-9, -4, -10], hi: [9, 7, 10] };
}

/* a skin round a formula, a slice at a time: hands back `{ P, N, I, shade, of }`. `skip(x, y, z)`, which says yes inside some box,
   leaves out what a finer net will draw; a corner that no face has is left at nought */
export function* net(F, lo, hi, c, skip) {
  const B = 6, n = lo.map((v, i) => Math.ceil((hi[i] - v) / c / B) * B), sx = n[0] + 1, sy = n[1] + 1, val = new Float32Array(sx * sy * (n[2] + 1)).fill(NaN), idx = new Int32Array(sx * sy * (n[2] + 1)).fill(-1), PT = [], tri = [], cells = [];
  const key = (i, j, k) => i + sx * (j + sy * k), at = (i, j, k) => { const q = key(i, j, k); let v = val[q]; if (v !== v) val[q] = v = F.d(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c); return v; };
  /* a block that is inside that box and a cell more: every face a corner of it could have is left out */
  const within = (I, J, K) => { for (let q = 0; q < 8; q++) if (!skip(lo[0] + (q & 1 ? I + B + 1 : I - 1) * c, lo[1] + (q & 2 ? J + B + 1 : J - 1) * c, lo[2] + (q & 4 ? K + B + 1 : K - 1) * c)) return false; return true; };
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) { yield; for (let I = 0; I < n[0]; I += B) {
    if (skip && within(I, J, K)) continue;
    if (abs(F.d(lo[0] + (I + B / 2) * c, lo[1] + (J + B / 2) * c, lo[2] + (K + B / 2) * c)) > B * c * 1.3) continue;
    for (let k = K; k < K + B; k++) for (let j = J; j < J + B; j++) for (let i = I; i < I + B; i++) {
      const v = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)]; let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m++; if (!m || m === 8) continue;
      let x = 0, y = 0, z = 0, t = 0; for (const [a, b] of EDGE) if (v[a] < 0 !== v[b] < 0) { const f = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * f; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * f; z += (a >> 2) + ((b >> 2) - (a >> 2)) * f; t++; }
      idx[key(i, j, k)] = PT.length / 3; PT.push(lo[0] + (i + x / t) * c, lo[1] + (j + y / t) * c, lo[2] + (k + z / t) * c); cells.push(i, j, k);
    } } }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (skip && skip((PT[a * 3] + PT[d * 3]) / 2, (PT[a * 3 + 1] + PT[d * 3 + 1]) / 2, (PT[a * 3 + 2] + PT[d * 3 + 2]) / 2)) return; if (flip) tri.push(a, d, b, a, e, d); else tri.push(a, b, d, a, d, e); };
  const g = (a, b, d) => idx[key(a, b, d)]; for (let q = 0; q < cells.length; q += 3) { const i = cells[q], j = cells[q + 1], k = cells[q + 2], o = at(i, j, k) < 0; if (j && k && o !== at(i + 1, j, k) < 0) quad(g(i, j - 1, k - 1), g(i, j, k - 1), g(i, j, k), g(i, j - 1, k), !o); if (i && k && o !== at(i, j + 1, k) < 0) quad(g(i - 1, j, k - 1), g(i - 1, j, k), g(i, j, k), g(i, j, k - 1), !o); if (i && j && o !== at(i, j, k + 1) < 0) quad(g(i - 1, j - 1, k), g(i, j - 1, k), g(i, j, k), g(i - 1, j, k), !o); }
  yield;
  const N = [], shade = [], of = [], e = c * 0.45, has = new Uint8Array(PT.length / 3); for (const i of tri) has[i] = 1;
  for (let i = 0; i < PT.length; i += 3) { if (i % 3000 === 0) yield; if (!has[i / 3]) { N.push(0, 0, 0); shade.push(0); of.push(0); continue; } const x = PT[i], y = PT[i + 1], z = PT[i + 2]; let nx = F.d(x + e, y, z) - F.d(x - e, y, z), ny = F.d(x, y + e, z) - F.d(x, y - e, z), nz = F.d(x, y, z + e) - F.d(x, y, z - e); const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let oc = 0; for (const [h, w] of [[0.8, 0.5], [2.6, 0.34], [7, 0.16]]) oc += w * cl(1 - F.d(x + nx * h, y + ny * h, z + nz * h) / h); N.push(nx, ny, nz); shade.push(max(0.16, 1 - 0.85 * oc)); of.push(F.of(x, y, z)); }
  return { P: PT, N, I: tri, shade, of };
}
/* the outline of a figure between two heights, for what is solid: as far out as it goes each way, bulging everywhere */
export function outline(F, y0, y1, far, cx = 0, cz = 0) {
  const Q = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, u = sin(a), v = cos(a); let r = 0; for (const y of [y0 + 0.3, (y0 + y1) / 2, y1 - 0.3]) for (let t = far; t > r; t -= 0.5) if (F.d(cx + u * t, y, cz + v * t) < 0) { r = t; break; } Q.push([cx + u * r, cz + v * r]); }
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (L) => { const H = []; for (const q of L) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (q[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (q[0] - H[H.length - 2][0]) <= 1e-6) H.pop(); H.push(q); } H.pop(); return H; };
  return [...half(Q), ...half(Q.reverse())];
}
