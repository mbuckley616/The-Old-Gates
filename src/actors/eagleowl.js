/* global THREE */
// An eagle owl, near enough to be looked in the eye (Session 3957; world/roadside-odd.js has what it does). The Deepwood's owl (render/fowl.js) is a shape that crosses
// between trees; this one is stood in front of, so it is made as one is put together: a barrel of a body leaning a little back, laid over with feathers in rows from
// the tail up, each over the root of the one below. The breast is buff, with a dark streak down the shaft of each feather, broad above and thin and cross-barred
// below; the back is dark, the feathers edged and barred with buff; the throat is white. The face is flat: feathers that lie out from round each eye like the spokes
// of a wheel, a rim of short dark ones round the whole of it, a pale brow each side running up from the bill, and out of the brows two tufts that are no ears. The
// eyes are orange and do not turn in the head, so the head does; the lid that closes is the upper one. Legs feathered to the claws. The wings are twelve and ten
// long barred feathers a side with three rows of short ones over them.
// Its own frame: the feet at the origin, y up, it faces -z. About 0.68 m to the crown and 1.6 m across.
//   const o = eagleOwl(mesher, live); o.root; o.pose({ yaw, pitch, roll, lid, fly, flap, fold, sink })
//     yaw, pitch, roll   the head's, against the body   lid  0 open, 1 shut   fly  0 as it sits, 1 level in the air   flap  the wings' beat, radians
//     fold  1 the wings shut, 0 at their full spread   sink  how far it has let itself down on its legs before it goes, 0 to 1
import { SURF } from '../world/kit.js';
import { lambert } from '../render/shared.js';
import { clamp, lerp, rng, smooth, TAU } from '../core/util.js';

const V = THREE.Vector3, _c = new THREE.Color(), _d = new V(), _n = new V(), _s = new V(), _a = new V(), _b = new V(), _m = new V();
const BUFF = [0.60, 0.36, 0.15], PALE = [0.80, 0.62, 0.38], DARK = [0.050, 0.030, 0.018], BROWN = [0.19, 0.105, 0.05], WHITE = [0.88, 0.82, 0.70], GREY = [0.50, 0.38, 0.25];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], dim = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/* the outline of the body: height, half width, half depth, and how far the middle of it is behind the feet */
const BODY = [[0.035, 0.05, 0.05, 0.03], [0.09, 0.098, 0.092, 0.022], [0.16, 0.13, 0.12, 0.012], [0.25, 0.147, 0.132, 0.0], [0.34, 0.15, 0.13, -0.008], [0.42, 0.134, 0.116, -0.006], [0.48, 0.108, 0.098, 0.0], [0.53, 0.085, 0.082, 0.004]];
const across = (R, h) => { let i = 0; while (i < R.length - 2 && R[i + 1][0] < h) i++; const g = (q) => R[clamp(q, 0, R.length - 1)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), t = clamp((h - b[0]) / (c[0] - b[0]), 0, 1); return [1, 2, 3].map((m) => b[m] + 0.5 * t * (c[m] - a[m] + t * (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m] + t * (3 * (b[m] - c[m]) + d[m] - a[m])))); };
/* a point of it, and which way is out: `a` 0 is the front, and goes round by its right */
const skin = (h, a, k = 1, out = new V()) => { const [w, d, o] = across(BODY, h); return out.set(Math.sin(a) * w * k, h, o - Math.cos(a) * d * k); };
const outward = (h, a) => { skin(h, a + 0.02, 1, _a).sub(skin(h, a - 0.02, 1, _b)); const u = _a.clone(); skin(h + 0.01, a, 1, _a).sub(skin(h - 0.01, a, 1, _b)); return u.cross(_a).normalize().clone(); };

/* One feather: from `p` along `d`, lying on `n`, `L` long and `W` across; `col(t, e)` its colour, `t` from root to tip and `e` 0 at the shaft and 1 at the edge. The tip
   lifts a little off what is under it, and the two sides fall away from the shaft, so the light picks each out */
const THREE_ = [-1, 0, 1], FIVE = [-1, -0.34, 0, 0.34, 1], SHAPE = [0.42, 0.86, 1, 0.98, 0.8, 0.42, 0];
function feather(B, p, d, n, L, W, col, { lift = 0.05, tent = 0.22, shape = SHAPE, bend = 0, n: N = SHAPE.length - 1, cols = THREE_ } = {}) {
  _d.copy(d).normalize(); _n.copy(n).addScaledVector(_d, -n.dot(_d)).normalize(); _s.crossVectors(_d, _n).normalize(); const K = shape.length - 1, P = [];
  for (let i = 0; i <= N; i++) { const t = i / N, f = Math.min(K - 1, Math.floor(t * K)), w = lerp(shape[f], shape[f + 1], t * K - f) * W / 2, up = L * lift * t * t; for (const e of cols) { const x = e * w, y = up - Math.abs(e) * w * tent, z = t * L; P.push([p.x + _s.x * (x + bend * t * t * L) + _n.x * y + _d.x * z, p.y + _s.y * (x + bend * t * t * L) + _n.y * y + _d.y * z, p.z + _s.z * (x + bend * t * t * L) + _n.z * y + _d.z * z, e, col(t, Math.abs(e))]); } }
  const nx = _n.x, ny = _n.y, nz = _n.z, sx = _s.x, sy = _s.y, sz = _s.z, put = (q) => { const k = q[3] * 0.4; let x = nx + sx * k, y = ny + sy * k, z = nz + sz * k; const l = Math.hypot(x, y, z); B.corner(q[0], q[1], q[2], x / l, y / l, z / l, ...q[4], SURF.plain); };
  const Q = cols.length; for (let i = 0; i < N; i++) for (let s = 0; s < Q - 1; s++) { const a = P[i * Q + s], b = P[i * Q + s + 1], c = P[i * Q + s + Q + 1], e = P[i * Q + s + Q], T = [[a, b, c], [a, c, e]]; for (const [u, v, w] of T) { _a.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]); _b.set(w[0] - u[0], w[1] - u[1], w[2] - u[2]); _m.crossVectors(_a, _b); if (_m.lengthSq() < 1e-14) continue; if (_m.x * nx + _m.y * ny + _m.z * nz > 0) { put(u); put(v); put(w); } else { put(u); put(w); put(v); } } }
}
/* a round thing of one colour or of `col(i, j)`, from rings [x, y, z, rx, ry, rz of the ring's two half axes as vectors] kept simple: a ball stretched on the axes */
function ball(B, x, y, z, rx, ry, rz, col, ni = 7, nj = 12) {
  const at = (i, j) => { const a = i / ni * Math.PI, b = j / nj * TAU, s = Math.sin(a); return [s * Math.sin(b), Math.cos(a), -s * Math.cos(b)]; }, put = (i, j) => { const q = at(i, j), l = Math.hypot(q[0] / rx, q[1] / ry, q[2] / rz); B.corner(x + q[0] * rx, y + q[1] * ry, z + q[2] * rz, q[0] / rx / l, q[1] / ry / l, q[2] / rz / l, ...(typeof col === 'function' ? col(i, j) : col), SURF.plain); };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { if (i) { put(i, j); put(i + 1, j + 1); put(i, j + 1); } if (i < ni - 1) { put(i, j); put(i + 1, j); put(i + 1, j + 1); } }
}
/* bars across a feather, `n` of them; the shaft's dark; the edge's pale */
const bars = (n, dark, light, tip = light) => (t, e) => { const u = (t * n) % 1; return t > 0.96 ? tip : mix(dark, light, (u > 0.5 ? 1 : 0) * (0.55 + 0.45 * e)); }, FINE = 16;   /* (as many pieces to a barred feather as let its bars be seen) */

export function eagleOwl(M, live) {
  const R = rng('eagleowl'), root = new THREE.Group(), trunk = new THREE.Group(), neck = new THREE.Group(), legs = new THREE.Group(); root.rotation.order = 'YXZ'; neck.rotation.order = 'YXZ'; root.add(legs, trunk); trunk.add(neck); trunk.position.set(0, 0.075, 0);
  const part = (seed, make, mat) => { const B = M(seed); B.at(0, 0, 0); make(B); const m = live(B, mat); m.receiveShadow = false; return m; }, down = new V(0, -1, 0);

  /* ---- the body: a dark skin under all, and the rows */
  const body = part(301, (B) => {
    { const N = 9, J = 16, put = (i, j) => { const h = 0.04 + (0.485) * i / N, p = skin(h, j / J * TAU, 0.95, new V()), n = outward(h, j / J * TAU); B.corner(p.x, p.y, p.z, n.x, n.y, n.z, ...dim(BROWN, 0.8), SURF.plain); }; for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) { put(i, j); put(i, j + 1); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i + 1, j); } }
    for (let row = 0; row < 22; row++) { const h = 0.1 + row * 0.0207, num = Math.round(17 + 13 * Math.sin(Math.min(1, (row + 2) / 13) * Math.PI * 0.62)); for (let j = 0; j < num; j++) {
      let a = (j + (row % 2) * 0.5) / num * TAU + (R() - 0.5) * 0.1; if (a > Math.PI) a -= TAU; const side = Math.abs(a), front = side < 1.75, hh = h + (R() - 0.5) * 0.012, p = skin(hh, a, 0.985, new V()), n = outward(hh, a), v = 0.86 + R() * 0.26, d = down.clone().addScaledVector(n, 0.02); d.x += (R() - 0.5) * 0.14;
      if (front) { const high = smooth(0.24, 0.42, h), throat = h > 0.455 && side < 0.95, base = mix(mix(PALE, BUFF, 0.25 + 0.4 * high), WHITE, throat ? 0.6 : side < 0.3 && h < 0.3 ? 0.25 : 0), dk = throat ? 0.12 : 1, wide = lerp(0.35, 0.8, high);
        feather(B, p, d, n, 0.066, 0.036, (t, e) => { const streak = e < 0.1 ? dk * (1 - smooth(0.96, 1, t)) : e < 0.5 ? dk * lerp(0.05, 0.8, high) * (t < 0.9 ? 1 : 0.3) : 0, bar = (1 - high) * e * 0.55 * (((t * 5.5) % 1) > 0.55 ? 1 : 0) * dk * 1.3; return dim(mix(mix(base, DARK, streak * 0.95), BROWN, bar), v); }, { lift: 0.07, tent: 0.12, cols: FIVE }); }
      else { const g = R() * 0.3; feather(B, p, d, n, 0.07, 0.04, (t, e) => dim(mix(mix(DARK, BROWN, 0.35 + g), BUFF, e * smooth(0.3, 0.6, t) * (((t * 4) % 1) > 0.5 ? 0.85 : 0.25)), v), { lift: 0.08 }); }
    } }
    /* the tail: twelve, barred, spread a little */
    for (let i = 0; i < 11; i++) { const k = (i - 5) / 5, p = new V(k * 0.05, 0.1, 0.098 - Math.abs(k) * 0.014 + (i % 2) * 0.004), d = new V(k * 0.22, -0.62, 0.78); feather(B, p, d, new V(0, 0.78, 0.62), 0.235 - Math.abs(k) * 0.02, 0.052, bars(5.5, dim(BROWN, 0.8), dim(BUFF, 0.85), dim(PALE, 0.8)), { n: FINE, lift: 0.01, tent: 0.12, shape: [0.7, 0.85, 0.95, 1, 1, 0.8, 0.1] }); }
  });
  /* ---- the legs: feathered down to four claws */
  const foot = part(302, (B) => { for (const k of [-1, 1]) {
    ball(B, k * 0.058, 0.075, -0.012, 0.042, 0.062, 0.045, dim(PALE, 0.72), 6, 9); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; feather(B, new V(k * 0.058 + Math.sin(a) * 0.03, 0.1 - (i % 2) * 0.03, -0.012 - Math.cos(a) * 0.034), new V(Math.sin(a) * 0.2, -1, -Math.cos(a) * 0.2), new V(Math.sin(a), 0.1, -Math.cos(a)), 0.06, 0.03, (t) => dim(mix(PALE, BUFF, t * 0.6), 0.8), { lift: 0.1 }); }
    for (const [a, l] of [[-0.42, 0.058], [0.06, 0.068], [0.55, 0.055], [2.75, 0.045]]) { const x = k * 0.058, dx = Math.sin(a * k), dz = -Math.cos(a), dir = new V(dx, 0, dz); ball(B, x + dx * l * 0.55, 0.014, -0.02 + dz * l * 0.55, 0.012 + Math.abs(dx) * l * 0.4, 0.014, 0.012 + Math.abs(dz) * l * 0.42, dim(PALE, 0.62), 5, 8);
      /* the claw: black, and hooked over the edge of what it stands on */
      const tip = new V(x + dx * (l + 0.008), 0.014, -0.02 + dz * (l + 0.008)), s = new V(dz, 0, -dx), Q = [[0, 0.009, 0], [0.014, 0.005, -0.001], [0.024, -0.007, 0]], C = dim(DARK, 0.5); for (let i = 0; i < 2; i++) { const [f0, r0, y0] = Q[i], [f1, r1, y1] = Q[i + 1], c0 = tip.clone().addScaledVector(dir, f0).add(new V(0, y0, 0)), c1 = tip.clone().addScaledVector(dir, f1).add(new V(0, y1, 0)); for (const w of [1, -1]) { const e0 = c0.clone().addScaledVector(s, w * r0 * 0.6), e1 = c1.clone().addScaledVector(s, w * Math.max(0, r1) * 0.6), t0 = c0.clone().add(new V(0, r0, 0)), t1 = c1.clone().add(new V(0, Math.max(0.001, r1), 0)); for (const q of w > 0 ? [t0, e0, e1, t0, e1, t1] : [t0, e1, e0, t0, t1, e1]) B.corner(q.x, q.y, q.z, s.x * w * 0.7, 0.7, s.z * w * 0.7, ...C, SURF.plain); } } } } });
  legs.add(foot); trunk.add(body); body.position.y = -0.075;

  /* ---- the head, about the top of the neck. Its front is a shallow bowl, and all that is on the front is laid in that bowl */
  const HX = 0.122, HY = 0.108, HZ = 0.108, EY = 0.1, EX = 0.047, face = (x, y) => { const q = clamp(1 - (x / (HX * 1.03)) ** 2 - ((y - 0.092) / (HY * 1.05)) ** 2, 0, 1); return -HZ * Math.pow(q, 0.36) * 0.9 - 0.008 + 0.012 * Math.exp(-(((Math.abs(x) - EX) / 0.03) ** 2 + ((y - EY) / 0.03) ** 2)); };
  const head = part(303, (B) => {
    ball(B, 0, 0.092, 0, HX * 0.95, HY * 0.95, HZ * 0.93, dim(BROWN, 1.1), 10, 18);
    /* the crown, the nape and the cheeks */
    for (let row = 0; row < 14; row++) { const el = -0.72 + row * 0.176, num = Math.max(4, Math.round(28 * Math.cos(el))); for (let j = 0; j < num; j++) { const a = (j + (row % 2) * 0.5) / num * TAU, fx = Math.sin(a) * Math.cos(el), fz = -Math.cos(a) * Math.cos(el); if (fz < -0.42 && el < 0.8) continue; const n = new V(fx / HX, Math.sin(el) / HY, fz / HZ).normalize(), p = new V(fx * HX, 0.092 + Math.sin(el) * HY, fz * HZ), d = new V(0, -1, 0.0).addScaledVector(new V(0, 0, 1), el > 0.5 ? 1.6 : 0.3).addScaledVector(new V(fx, 0, 0), el > 0.5 ? 0.5 : 0), g = R() * 0.35, v = 0.85 + R() * 0.3, low = el < -0.35 && fz < 0.25;
      feather(B, p, d, n, 0.045, 0.027, (t, e) => dim(mix(mix(DARK, BROWN, 0.3 + g), low ? PALE : BUFF, clamp(e * 0.75 * smooth(0.2, 0.7, t) + (low ? 0.35 : 0), 0, 1)), v), { lift: 0.1 }); } }
    /* the face, out from round each eye: grey-buff, each ring of them finely ringed with brown */
    for (const k of [-1, 1]) for (let ring = 2; ring >= 0; ring--) { const num = [15, 19, 22][ring], r0 = [0.019, 0.032, 0.046][ring], L = [0.034, 0.034, 0.03][ring]; for (let j = 0; j < num; j++) { const a = (j + ring * 0.37) / num * TAU, ca = Math.cos(a), sa = Math.sin(a), x = k * EX + sa * r0, y = EY + ca * r0; if (x * k < -0.004 || y < 0.012 || y > 0.182) continue; const x1 = x + sa * L, y1 = y + ca * L, p = new V(x, y, face(x, y) - 0.003 - ring * 0.0005), q = new V(x1, y1, face(x1, y1) - 0.002), v = 0.84 + R() * 0.24, mid = x1 * k < 0.02;
      const out = new V(x * 3, (y - 0.09) * 2, -1).normalize(); feather(B, p, q.clone().sub(p), out, L, 0.015 + ring * 0.0025, (t, e) => dim(mix(mix(GREY, PALE, mid ? 0.7 : 0.25), BROWN, (((t * 2.4 + ring * 0.5) % 1) > 0.6 ? 0.5 : 0) + (ring === 0 ? (1 - t) * 0.55 : 0) - e * 0.08), v), { lift: 0.03, tent: 0.12, shape: [0.6, 0.9, 1, 1, 0.9, 0.6, 0] }); } }
    /* the rim of it: short, close and nearly black, from the brow round the cheek to the chin; and the white under the chin */
    for (const k of [-1, 1]) for (let j = 0; j < 40; j++) { const a = lerp(0.62, 2.95, j / 39), x = k * Math.sin(a) * HX * 0.99, y = 0.09 + Math.cos(a) * HY * 1.0, p = new V(x * 0.965, y * 0.98 + 0.002, face(x * 0.9, 0.09 + (y - 0.09) * 0.9) + 0.004), d = new V(k * Math.sin(a), Math.cos(a) - 0.25, 0.75); feather(B, p, d, new V(k * Math.sin(a) * 0.8, Math.cos(a) * 0.7, -0.75), 0.026 + 0.008 * R(), 0.021, (t, e) => mix(DARK, BROWN, t * (0.3 + 0.5 * e)), { lift: 0.05 }); }
    for (let j = 0; j < 26; j++) { const low = j > 13, k = low ? (j - 19.5) / 6.5 : (j - 6.5) / 6.5, x = k * (low ? 0.052 : 0.046), g = R(); feather(B, new V(x, (low ? 0.018 : 0.03) + k * k * 0.012, face(x, 0.03) + (low ? 0.004 : -0.001)), new V(k * 0.4 + (g - 0.5) * 0.3, -1, 0.12), new V(k * 0.5, -0.1, -1), 0.03 + g * 0.014, 0.018, (t) => dim(mix(WHITE, BUFF, 0.12 + 0.5 * Math.abs(k) + 0.15 * t), 0.72 + 0.16 * g), { lift: 0.1 }); }
    /* the brows: pale beside the bill and darkening as they run up and out, standing over the eye */
    for (const k of [-1, 1]) for (let j = 0; j < 15; j++) { const u = j / 14, x = k * lerp(0.008, 0.088, u), y = lerp(0.096, 0.15, Math.pow(u, 0.85)), p = new V(x, y - 0.004, face(x, y) - 0.0165 + 0.009 * u); feather(B, p, new V(k * (0.35 + 0.75 * u), 0.85 - 0.25 * u, -0.1), new V(k * 0.25, 0.35, -1), 0.032, 0.017, (t, e) => mix(mix(WHITE, BUFF, u * 0.9), DARK, clamp(smooth(0.45, 1, u) * 0.75 + (e < 0.5 ? 0.15 : 0), 0, 1)), { lift: 0.12 }); }
    /* bristles that hide the root of the bill, and the bill: black, hooked, more down than out */
    for (const k of [-1, 1]) for (let j = 0; j < 7; j++) { const u = j / 6; feather(B, new V(k * 0.012, 0.1 - u * 0.045, face(k * 0.014, 0.09) - 0.006), new V(k * (0.75 - 0.2 * u), -0.55 - 0.4 * u, -0.28), new V(k * 0.2, 0.2, -1), 0.032, 0.012, (t) => dim(mix(GREY, WHITE, 0.45), 1 - 0.3 * t), { lift: 0.16 }); }
    { const z0 = face(0, 0.08), Q = [[0.092, z0 - 0.002, 0.009, 0.007], [0.08, z0 - 0.017, 0.0125, 0.011], [0.064, z0 - 0.026, 0.0105, 0.012], [0.048, z0 - 0.026, 0.0068, 0.009], [0.036, z0 - 0.019, 0.0025, 0.004]], J = 8, C = [0.02, 0.02, 0.024], pt = (i, j) => { const a = j / J * TAU, [y, z, w, d] = Q[i]; return new V(Math.sin(a) * w, y, z - Math.cos(a) * d); }, put = (i, j) => { const q = pt(i, j), a = j / J * TAU; B.corner(q.x, q.y, q.z, Math.sin(a), 0.15, -Math.cos(a), ...C, SURF.plain); }; for (let i = 0; i < Q.length - 1; i++) for (let j = 0; j < J; j++) { put(i, j); put(i + 1, j + 1); put(i, j + 1); put(i, j); put(i + 1, j); put(i + 1, j + 1); } }
    /* the tufts: seven a side, the longest in front, each dark with one pale edge, blown a little back and apart */
    for (const k of [-1, 1]) for (let j = 6; j >= 0; j--) { const u = j / 6, L = 0.105 - 0.05 * u, p = new V(k * (0.068 + 0.03 * u), 0.158 - 0.012 * u, -0.062 + 0.045 * u); feather(B, p, new V(k * (0.42 + 0.3 * u), 0.9, 0.22 + 0.35 * u), new V(k * 0.35, 0.1, -1), L, 0.03, (t, e) => mix(DARK, BUFF, e * 0.55 * (1 - t * 0.6)), { lift: -0.04, tent: 0.3, bend: 0.0, shape: [0.6, 0.9, 1, 0.9, 0.7, 0.4, 0] }); }
  });
  neck.add(head); neck.position.set(0, 0.42, -0.002);

  /* ---- the eyes: orange, black in the middle, black round; wet, so a light in the sky or a lamp stands in them. They keep a little of their own colour in the dark, as a white thing does */
  const wet = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'owleye', flight: 'outgoingLight += diffuseColor.rgb * 0.2;' }), er = 0.0222;
  const eyes = part(304, (B) => { for (const k of [-1, 1]) { const x = k * EX, z = face(x, EY) + 0.0025, NI = 12, J = 22, dir = new V(k * 0.2, 0.0, -1).normalize(), u = new V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), s = new V().crossVectors(dir, u), at = (i, j) => { const a = i / NI * 1.45, b = j / J * TAU; return new V().addScaledVector(dir, Math.cos(a)).addScaledVector(u, Math.sin(a) * Math.cos(b)).addScaledVector(s, Math.sin(a) * Math.sin(b)); };
      const tint = (i, j) => { const r = i / NI; return r < 0.29 ? [0.004, 0.003, 0.003] : r > 0.74 ? [0.012, 0.008, 0.006] : mix([0.95, 0.36, 0.03], [0.62, 0.16, 0.01], smooth(0.34, 0.74, r) + ((j % 2) ? 0.1 : 0)); }; const put = (q, c) => B.corner(x + q.x * er, EY + q.y * er, z + q.z * er, q.x, q.y, q.z, ...c, SURF.plain);
      for (let i = 0; i < NI; i++) for (let j = 0; j < J; j++) { const c = tint(i + 0.5, j), a = at(i, j), b = at(i, j + 1), d = at(i + 1, j + 1), e = at(i + 1, j); put(a, c); put(d, c); put(b, c); put(a, c); put(e, c); put(d, c); } } }, wet);
  /* the light in them, high and to one side in both, as one window is */
  const spark = part(305, (B) => { for (const k of [-1, 1]) for (const [ox, oy, r] of [[-0.0075, 0.0085, 0.0042], [0.0065, -0.007, 0.0018]]) { const x = k * EX + ox, y = EY + oy, z = face(k * EX, EY) + 0.0025 - Math.sqrt(er * er - ox * ox - oy * oy) - 0.0012; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; for (const [p, q] of [[0, 0], [Math.cos(b), Math.sin(b)], [Math.cos(a), Math.sin(a)]]) B.corner(x + p * r, y + q * r, z, 0, 0, -1, 0.85, 0.88, 0.95, SURF.plain); } } }, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'owlspark', flight: 'outgoingLight = outgoingLight * 0.9 + diffuseColor.rgb * 0.16;' }));
  neck.add(eyes, spark);
  /* the lids: a cap over the top half of each eye, turned back into the brow when it is open */
  const lids = [-1, 1].map((k) => { const m = part(306 + k, (B) => { const J = 14, NI = 6, r = er * 1.07, at = (i, j) => { const a = i / NI * 1.75, b = j / J * Math.PI; return new V(Math.cos(b), Math.sin(b) * Math.sin(a), -Math.sin(b) * Math.cos(a)); }; const put = (q, c) => B.corner(q.x * r, q.y * r, q.z * r, q.x, q.y, q.z, ...c, SURF.plain); for (let i = 0; i < NI; i++) for (let j = 0; j < J; j++) { const c = i === 0 ? [0.03, 0.02, 0.015] : dim(mix(GREY, BUFF, 0.4), 0.85 + (j % 2) * 0.12), a = at(i, j), b = at(i, j + 1), d = at(i + 1, j + 1), e = at(i + 1, j); put(a, c); put(d, c); put(b, c); put(a, c); put(e, c); put(d, c); } }); m.position.set(k * EX, EY, face(k * EX, EY) + 0.0025); neck.add(m); return m; });

  /* ---- the wings shut: a shell to each side from the shoulder to past the root of the tail, long feathers first and the short ones over them */
  const shut = part(311, (B) => { for (const k of [-1, 1]) {
    const W = (h, a, o = 0) => { const [w, d, c] = across(BODY, clamp(h, 0.16, 0.5)), f = 1.0 + o + (h < 0.16 ? -0.1 * (0.16 - h) / 0.16 : 0); return new V(k * Math.sin(a) * (w * f + 0.016), h, c - Math.cos(a) * (d * f + 0.012) + (h < 0.2 ? (0.2 - h) * 0.42 : 0)); }, on = (h, a) => new V(k * Math.sin(a), 0.12, -Math.cos(a)).normalize();
    const lay = (h, a, L, w, col, o, slant = 0.32) => { const p = W(h, a, o), q = W(h - L * 0.96, a + slant * L / 0.3, o * 0.6); feather(B, p, q.sub(p), on(h, a), L, w, col, { n: L > 0.15 ? FINE : 6, lift: 0.02, tent: 0.16, shape: [0.6, 0.85, 1, 1, 0.92, 0.66, 0] }); };
    for (let i = 0; i < 6; i++) lay(0.3 - i * 0.008, 1.75 + i * 0.16, 0.31 - i * 0.006, 0.055, bars(6, dim(DARK, 1.3), dim(BUFF, 0.75), dim(BROWN, 1)), 0.01 + i * 0.006, 0.42);
    for (let i = 0; i < 8; i++) lay(0.345, 1.28 + i * 0.165, 0.22 + 0.01 * (i % 2), 0.055, bars(4.5, dim(BROWN, 0.8), dim(BUFF, 0.9), dim(PALE, 0.8)), 0.05, 0.4);
    for (const [h, n, a0, a1, L, w, o] of [[0.37, 11, 1.12, 2.55, 0.1, 0.046, 0.08], [0.4, 12, 1.06, 2.58, 0.082, 0.04, 0.095], [0.425, 12, 1.02, 2.6, 0.07, 0.037, 0.105], [0.45, 12, 0.98, 2.6, 0.06, 0.034, 0.112], [0.472, 11, 0.98, 2.55, 0.052, 0.032, 0.115], [0.492, 10, 1.0, 2.5, 0.045, 0.03, 0.11]]) for (let i = 0; i < n; i++) { const g = R() * 0.3, v = 0.86 + R() * 0.26, white = R() < 0.3; lay(h + (R() - 0.5) * 0.01, lerp(a0, a1, i / (n - 1)), L, w, (t, e) => dim(mix(mix(DARK, BROWN, 0.3 + g), white && t > 0.6 ? PALE : BUFF, e * smooth(0.35, 0.65, t) * (((t * 3) % 1) > 0.45 ? 0.9 : 0.35)), v), o, 0.25); }
  } }); trunk.add(shut); shut.position.y = -0.075;

  /* ---- and open: the arm with twelve feathers behind it, the hand with ten, the last of them apart like fingers. Laid along x, the leading edge up its y, its back to +z */
  const spread = [-1, 1].map((k) => {
    const arm = new THREE.Group(), hand = new THREE.Group(), N = new V(0, 0, 1), A = 0.34, tone = (t, e, r) => mix(DARK, BROWN, 0.35 + r);
    const inner = part(320 + k, (B) => {
      for (let i = 0; i < 12; i++) { const u = i / 11, x = k * lerp(0.0, A + 0.02, u), p = new V(x, 0.0, -0.002 - 0.0006 * i); feather(B, p, new V(k * (0.02 + 0.14 * u), -1, -0.05), N, 0.275 + 0.02 * Math.sin(u * 3), 0.062, bars(5, dim(BROWN, 0.85), dim(BUFF, 0.95), dim(PALE, 0.85)), { n: FINE, lift: -0.03, tent: 0.1, shape: [0.8, 0.95, 1, 1, 1, 0.8, 0.15] }); feather(B, new V(x, 0.0, -0.012), new V(k * 0.05, -1, -0.03), N.clone().negate(), 0.15, 0.055, (t, e) => dim(mix(PALE, BUFF, 0.3 + 0.3 * e), 0.85), { lift: 0.0 }); }
      for (const [y, L, n, o] of [[0.012, 0.13, 11, 0.004], [0.034, 0.095, 11, 0.011], [0.052, 0.07, 11, 0.017]]) for (let i = 0; i < n; i++) { const g = R() * 0.3, v = 0.86 + R() * 0.26; feather(B, new V(k * lerp(-0.01, A + 0.015, i / (n - 1)), y, o), new V(k * 0.12, -1, 0), N, L, 0.05, (t, e) => dim(mix(tone(t, e, g), BUFF, e * smooth(0.35, 0.7, t) * 0.85), v), { lift: 0.03 }); }
      ball(B, k * A * 0.5, 0.036, -0.001, A * 0.56, 0.026, 0.02, dim(mix(BROWN, BUFF, 0.35), 0.9), 6, 12);
    }), outer = part(330 + k, (B) => {
      for (let i = 0; i < 10; i++) { const u = i / 9, x = k * lerp(0.0, 0.16, u), a = lerp(0.18, 1.42, Math.pow(u, 1.15)), L = 0.3 + 0.12 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.55); feather(B, new V(x, 0.0, -0.002 - 0.0006 * i), new V(k * Math.sin(a), -Math.cos(a), -0.04), N, L, 0.056, bars(6, dim(DARK, 1.6), mix(BUFF, PALE, 0.25), dim(BROWN, 0.9)), { n: FINE, lift: 0.03, tent: 0.1, shape: [0.8, 1, 1, 0.9, 0.72, 0.5, 0.08] }); }
      for (const [y, L, n, o] of [[0.01, 0.13, 7, 0.004], [0.03, 0.09, 7, 0.011]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), g = R() * 0.3; feather(B, new V(k * lerp(0, 0.17, u), y, o), new V(k * lerp(0.2, 1.3, u), -1 + 0.5 * u, 0), N, L, 0.046, (t, e) => mix(tone(t, e, g), BUFF, e * smooth(0.35, 0.7, t) * 0.7), { lift: 0.03 }); }
      ball(B, k * 0.085, 0.026, 0, 0.1, 0.02, 0.014, dim(mix(BROWN, BUFF, 0.3), 0.9), 6, 10);
    });
    arm.add(inner, hand); hand.add(outer); hand.position.set(k * A, 0, 0); arm.position.set(k * 0.1, 0.345, 0.03); arm.rotation.order = hand.rotation.order = 'YZX'; trunk.add(arm); return { k, arm, hand };
  });

  const pose = (o) => {
    const f = o.fly || 0, s = o.sink || 0, fold = o.fold ?? 1, open = fold < 0.98; trunk.rotation.x = -1.22 * f - 0.3 * s * (1 - f); trunk.position.y = 0.075 - 0.045 * s * (1 - f); foot.scale.set(1, 1 - 0.35 * s * (1 - f), 1); foot.rotation.x = 1.2 * f; foot.position.set(0, 0.06 * f, 0.18 * f);
    neck.rotation.set((o.pitch || 0) + 1.12 * f + 0.3 * s * (1 - f), o.yaw || 0, o.roll || 0); neck.position.set(0, 0.42 - 0.02 * f, -0.002 - 0.02 * f);
    for (const l of lids) l.rotation.x = lerp(1.7, 0.02, clamp(o.lid || 0, 0, 1));
    shut.visible = !open; for (const { k, arm, hand } of spread) { arm.visible = open; arm.rotation.set(0, -k * (o.flap || 0), -k * 1.25 * fold); hand.rotation.set(0, -k * (o.flap || 0) * 0.75 + k * 0.1 * (1 - fold), -k * 0.32 * fold); }
  };
  pose({}); return { root, pose, neck, eye: EY };
}
