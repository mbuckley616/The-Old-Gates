/* global THREE */
/* What Varek wears (Session 3995), from the sheets of him (OG-013, OG-086): a high-necked robe closed to the throat, a long
   coat open down the front over it, a torn cape on the shoulders with a cowl let fall down the back to a point, a ragged
   collar that stands up behind the head, deep sleeves torn past the wrist, a belt with a dull buckle, a ring at the breast
   on cords, narrow boots that hang. Black that was good cloth once: grey where it is worn through, brown underneath, and
   here and there a thread of metal. Everything below the waist, and the sleeves' mouths, hang on the chains of
   varek-cloth.js; the rest goes with the body. It asks nothing of the game. */
import { Sheets, clamp01, sm, lerp, gs, C, mul, mixc, wmix, roll, curve } from './varek-mesh.js';

const PI = Math.PI, T2 = PI * 2;
const COAT = C(0x2d2c31), COATW = C(0x665d53), ROBE = C(0x2e2829), ROBEW = C(0x4e4540), CAPE = C(0x38373d), CAPEW = C(0x736a5e), IN = C(0x0d0c0e), METAL = C(0x7d715c), METALD = C(0x352f28), BOOT = C(0x1b191a), CORD = C(0x544c44);

// ---- the shapes both the cloth and its chains are laid on: [height, half its width, half its depth, its middle]
const INNER = curve([[-0.3, 0.262, 0.232, 0.04], [0.06, 0.232, 0.202, 0.028], [0.4, 0.2, 0.17, 0.012], [0.7, 0.174, 0.142, 0.004], [0.9, 0.153, 0.118, 0], [1.0, 0.133, 0.102, 0], [1.07, 0.121, 0.092, 0], [1.16, 0.126, 0.093, 0], [1.28, 0.145, 0.105, 0], [1.38, 0.158, 0.108, 0.002], [1.44, 0.162, 0.094, 0.006], [1.475, 0.12, 0.082, 0.01], [1.5, 0.083, 0.075, 0.014], [1.53, 0.064, 0.065, 0.016], [1.56, 0.062, 0.062, 0.0145]]);
const OUTER = curve([[-0.3, 0.43, 0.4, 0.085], [0.06, 0.375, 0.335, 0.062], [0.4, 0.31, 0.262, 0.038], [0.7, 0.256, 0.208, 0.022], [0.9, 0.222, 0.174, 0.014], [1.07, 0.196, 0.15, 0.009], [1.2, 0.18, 0.138, 0.006], [1.32, 0.178, 0.134, 0.004], [1.4, 0.184, 0.126, 0.004], [1.44, 0.182, 0.112, 0.006], [1.475, 0.145, 0.094, 0.012], [1.5, 0.098, 0.084, 0.014]]);
/* half the gap down the coat's front, in radians */
const GAP = curve([[-0.3, 0.62], [0.4, 0.58], [0.8, 0.56], [1.07, 0.6], [1.25, 0.56], [1.4, 0.52], [1.5, 0.6]]);
const on = (P, a, y, d = 0) => { const p = P(y); return [Math.sin(a) * (p[1] + d), y, p[3] - Math.cos(a) * (p[2] + d)]; };

// ---- the chains: each a line of joints, and the frame each joint has at rest
export const TOPY = 0.98, STEP = 0.235, JN = 5, NI = 8, NO = 12, SN = 6, SJ = 4;
export const SLEEVE = { y: [1.03, 0.94, 0.845, 0.75], r: [0.066, 0.081, 0.099, 0.114] };
export function chains(ax) {
  const L = []; const down = (id, P, n, ang, wrap) => { for (let c = 0; c < n; c++) L.push({ id: id + c, set: id, c, n, wrap, a: ang(c), p: Array.from({ length: JN }, (_, j) => on(P, ang(c), TOPY - j * STEP)) }); };
  down('vi', INNER, NI, (c) => (c / NI) * T2, true); down('vo', OUTER, NO, (c) => lerp(0.56, T2 - 0.56, c / (NO - 1)), false);
  for (const sx of [1, -1]) for (let c = 0; c < SN; c++) { const a = (c / SN) * T2; L.push({ id: (sx > 0 ? 'vr' : 'vl') + c, set: sx > 0 ? 'vr' : 'vl', c, n: SN, wrap: true, a, sx, p: SLEEVE.y.map((y, j) => [sx * (ax + Math.sin(a) * SLEEVE.r[j]), y, -Math.cos(a) * SLEEVE.r[j] * 1.1 + 0.022 * j * (j > 1 ? 1 : 0.4)]) }); }
  return L;
}
export function clothBones(defs, L) { for (const c of L) c.p.forEach((p, j) => defs.push([c.id + '_' + j, null, ...p])); return defs; }

// ---- the weights
const BODY = (y) => (y > 1.4 ? { chest: 1 } : y > 1.2 ? wmix({ spine: 1 }, { chest: 1 }, sm(1.2, 1.34, y)) : wmix({ hips: 1 }, { spine: 1 }, sm(1.02, 1.16, y)));
const hang = (id, n, wrap, ci, y) => {
  const j = clamp01((TOPY - y) / (STEP * (JN - 1))) * (JN - 1), j0 = Math.min(JN - 2, Math.floor(j)), fj = j - j0, c0 = Math.floor(ci), fc = ci - c0, A = (c) => id + (wrap ? ((c % n) + n) % n : Math.min(n - 1, Math.max(0, c))), o = {};
  for (const [c, wc] of [[c0, 1 - fc], [c0 + 1, fc]]) for (const [q, wq] of [[j0, 1 - fj], [j0 + 1, fj]]) { const k = A(c) + '_' + q; o[k] = (o[k] || 0) + wc * wq; } return o;
};
const inW = (a, y) => { const b = sm(1.03, 0.95, y); return b <= 0 ? BODY(y) : wmix(BODY(y), hang('vi', NI, true, (((a % T2) + T2) % T2) / T2 * NI, y), b); };
const outW = (a, y) => { const b = sm(1.03, 0.95, y); return b <= 0 ? BODY(y) : wmix(BODY(y), hang('vo', NO, false, clamp01((a - 0.56) / (T2 - 1.12)) * (NO - 1), y), b); };
/* what lies on the shoulders goes a little with the arms */
const shoulderW = (p, ax, k = 1) => { const S = p[0] > 0 ? 'R' : 'L', x = Math.abs(p[0]), out = sm(0.1, ax + 0.05, x) * k; return wmix(BODY(Math.max(1.3, p[1])), { ['arm' + S]: 1 }, out * lerp(0.75, 0.42, sm(1.4, 1.47, p[1]))); };

/* a torn edge: how far it falls short of its full length at a, 0 to 1. Long points a hand apart, short ones between */
const torn = (a, k, big = 7) => { const t = a * big / T2 * 1.0, f = (x, s) => { const i = Math.floor(x), u = x - i, h0 = roll(i, k + s), h1 = roll(i + 1, k + s), m = 0.25 + 0.5 * roll(i, k + s + 1); return u < m ? lerp(h0, 1, Math.pow(u / m, 0.7)) : lerp(1, h1, Math.pow((u - m) / (1 - m), 1.5)); }; return 0.6 * f(t, 1) + 0.28 * f(t * 2.7 + 3.1, 5) + 0.12 * f(t * 7.3 + 1.7, 9); };
/* the folds: ridges that are narrow and stand, with broad hollows between, each a width of its own */
const ridge = (x) => Math.pow(0.5 + 0.5 * Math.cos(x), 2.2);
const foldsIn = (a, y) => { const k = sm(1.02, 0.55, y), w = 0.35 * Math.sin(y * 3.1 + a * 2) + 0.2 * Math.sin(y * 7 + a); return k * (0.02 * ridge(a * 9 + w) + 0.012 * ridge(a * 17 + 1.7 - w * 1.4) - 0.012) + 0.0025 * Math.sin(a * 23 + y * 9) * sm(1.4, 1.1, y); };
const foldsOut = (a, y) => { const k = sm(1.44, 0.7, y), w = 0.45 * Math.sin(y * 2.7 + a * 1.7) + 0.22 * Math.sin(y * 6.3 + a * 3); return k * (0.036 * ridge(a * 7 + 0.9 + w) + 0.02 * ridge(a * 13 + 2.2 - w * 1.5) + 0.006 * ridge(a * 29 + w * 2) - 0.02) + 0.004 * Math.sin(a * 11 + y * 4) * sm(1.42, 1.2, y); };
const TILE = 0.42;

export function* robeGeometry(defs, ax) {
  const M = new Sheets(defs), away = (p) => [p[0], 0, p[2]];
  const worn = (base, pale, k) => mixc(base, pale, clamp01(k));

  // the inner robe, neck to hem
  { const nu = 45, ys = [1.562, 1.545, 1.515, 1.48, 1.44, 1.36, 1.26, 1.15, 1.06, 0.98, 0.88, 0.76, 0.63, 0.5, 0.38, 0.28, 0.2, 0.13, 0.07, 0.02], nv = ys.length;
    M.grid(nu, nv, (i, j) => { const a = (i / (nu - 1)) * T2, tj = torn(a + 0.4, 3, 9), q = sm(nv - 7, nv - 1, j); let y = ys[j]; y = lerp(y, y + 0.12 + 0.22 * (1 - tj), q); const d = foldsIn(a, y) + (j < 4 ? 0.0025 * Math.sin(a * 14 + j) : 0), p = on(INNER, a, y, d);
      const sh = 1 - 0.55 * clamp01(-d / 0.014) * sm(1.0, 0.6, y), wn = 0.25 * clamp01(d / 0.018) + 0.6 * Math.pow(q, 9) * roll(i, 2) + (j === 0 ? 0.6 : 0); return { p, c: mul(worn(ROBE, ROBEW, wn), sh), w: y > 1.5 ? wmix({ chest: 1 }, { neck: 1 }, sm(1.5, 1.545, y) * 0.8) : inW(a, y), uv: [(a / T2) * 3, y / TILE] }; }, { wrap: true, out: away });
    /* the seam down its breast, and the hooks that close it */
    for (let k = 0; k < 9; k++) { const y = 1.45 - k * 0.042, p = on(INNER, 0.0, y, 0.002); M.tube([-0.013, -0.009, 0.009, 0.013].map((x, i) => ({ p: [x, p[1] + 0.002 * roll(k, 4), p[2] + (i % 3 ? -0.0035 : 0.001)], u: [0, 0.0026, 0], v: [0, 0, 0.0026], c: mul(METAL, 0.55 + 0.3 * roll(k, 5)), w: BODY(y) })), 5, { out: (q) => [0, q[1] - p[1], q[2] - p[2]] }); } }

  yield;
  // the coat: from the shoulders to a hem that trails behind, open in front, its two edges turned back
  { const nu = 85, ys = [1.49, 1.44, 1.36, 1.26, 1.16, 1.07, 0.98, 0.88, 0.78, 0.68, 0.58, 0.49, 0.41, 0.34, 0.28, 0.22, 0.16, 0.1, 0.05, 0, -0.05, -0.09], nv = ys.length;
    M.grid(nu, nv, (i, j) => { const t = i / (nu - 1), g0 = GAP(ys[j])[1], a = lerp(g0, T2 - g0, t), back = 0.5 - 0.5 * Math.cos(a), tj = torn(a, 11, 12), q = sm(nv - 11, nv - 1, j); let y = ys[j] - (0.1 * back - 0.03) * sm(0.6, -0.1, ys[j]); y += q * 0.7 * Math.pow(1 - tj, 1.2);
      const e = Math.min(i, nu - 1 - i), turn = e === 0 ? -0.012 : e === 1 ? 0.01 : e === 2 ? 0.006 : 0, d = foldsOut(a, y) + turn, p = on(OUTER, a, y, d), wn = 0.22 * clamp01(d / 0.026) + (e < 2 ? 0.5 * (0.4 + 0.6 * roll(j, 21)) : 0) + 0.75 * Math.pow(q, 9) * (0.2 + 0.8 * roll(i, 22)), sh = 1 - 0.6 * clamp01(-d / 0.02) * sm(1.0, 0.6, y);
      return { p, c: mul(worn(COAT, COATW, wn), sh), w: y > 1.36 ? shoulderW(p, ax, 0.7) : outW(a, y), uv: [(a / T2) * 4, y / TILE] }; }, { out: away, keep: (i, j) => j < nv - 9 || i < 3 || roll(i * 3 + j * 101, 77) > 0.055 });   /* (and holes, toward the hem) */
    yield;
    /* loose strips torn half away that hang outside it */
    for (let k = 0; k < 9; k++) { const a0 = lerp(0.62, T2 - 0.62, (k + 0.5 * roll(k, 31)) / 8.6), y0 = 0.8 - 0.3 * roll(k, 32), len = Math.min(y0 + 0.03 - 0.1 * roll(k, 35), 0.4 + 0.45 * roll(k, 33)), wd = 0.065 + 0.06 * roll(k, 34); M.grid(4, 12, (i, j) => { const t = j / 11, y = y0 - t * len, w = wd * (t < 0.15 ? 0.4 + 4 * t : 1) * Math.pow(1 - t, 0.55) * (1 + 0.6 * (roll(j, k + 40) - 0.5)) * 0.7 + 0.001, a = a0 + (i / 3 - 0.5) * w * 3.6 + 0.05 * Math.sin(t * 5 + k), p = on(OUTER, a, y, 0.022 + 0.014 * Math.sin(i * 1.7 + t * 4 + k) * t + 0.012 * t); return { p, c: worn(COAT, COATW, (i % 3 ? 0 : 0.3) * roll(j, k + 3) + 0.4 * t * t * t), w: outW(a, y), uv: [(a / T2) * 4, y / TILE + 0.3] }; }, { out: away }); } }

  yield;
  // the cape on his shoulders, in two torn layers, and the cowl that lies down the back
  /* over the shoulder it goes out nearly level, turns at a corner (it was stiffened once) and falls */
  const cape = (o) => { const nu = 53, nv = 10; M.grid(nu, nv, (i, j) => {
    const t = i / (nu - 1), a = lerp(o.gap, T2 - o.gap, t), sx = Math.sin(a), cz = -Math.cos(a), v = j / (nv - 1), tj = torn(a + o.k, o.k, 8), side = Math.pow(Math.abs(sx), 2), back = Math.max(0, cz), front = Math.max(0, -cz);
    const span = lerp(0.045, 0.146, side), up = v < 0.45 ? v / 0.45 : 1, f = sm(0, 1, up) * 0.35 + up * 0.65, down = Math.max(0, (v - 0.45) / 0.55), len = o.len * (0.75 + 0.35 * side + 0.35 * back) * lerp(0.7, 1, tj), corner = gs(up - 1, 0.2) * (v <= 0.45 ? 1 : gs(down, 0.12));
    const fd = down * (0.012 * ridge(a * 8 + o.k + 0.6 * Math.sin(v * 3)) + 0.006 * ridge(a * 19 + o.k * 2) - 0.006), r = 0.083 + span * f + o.off + fd - 0.02 * down * side * (o.in || 0) + down * len * 0.13;
    const y = 1.522 - lerp(0.085, 0.074, side) * Math.pow(f, 1.15) + o.off * 0.7 - down * len, p = [sx * r * (1 + 0.02 * side), y, 0.014 + cz * r * lerp(1, 0.78, sm(0.2, 1, Math.abs(sx)) * f)], q = sm(0.75, 1, v);
    return { p, c: mul(worn(CAPE, CAPEW, 0.45 * side * corner + 0.2 * clamp01(fd / 0.01) + 0.8 * Math.pow(q, 5) * (0.25 + 0.75 * roll(i, o.k)) + (i < 1 || i > nu - 2 ? 0.55 : 0)), 1 - 0.35 * down * clamp01(-fd / 0.004)), w: shoulderW(p, ax, 0.85), uv: [(a / T2) * 4, v * 0.7] }; }, { out: (p) => [p[0], p[1] - 1.38, p[2]] }); };
  cape({ gap: 0.56, len: 0.21, off: 0.004, k: 4 }); cape({ gap: 0.86, len: 0.085, off: 0.02, k: 9, in: 0 });
  { const nu = 31, nv = 15, D = 0.4; M.grid(nu, nv, (i, j) => { const u = (i / (nu - 1)) * 2 - 1, v = j / (nv - 1), au = Math.abs(u), w = 0.2 * (1 - 0.12 * v), x = u * w * lerp(1, 0.93, v), drop = (0.03 + D * v) * Math.pow(1 - Math.pow(au, 1.5), 0.9) , y = 1.505 - 0.02 * au - drop; const roll3 = Math.pow(Math.abs(Math.sin(v * PI * 3.5 + 0.25 + 0.5 * au)), 0.75), z0 = y > 1.42 ? 0.105 + 0.075 * sm(1.505, 1.43, y) : 0.18 - 0.05 * (1.42 - y); const z = lerp(z0, 0.055, Math.pow(au, 4)) + 0.024 * roll3 * (1 - 0.6 * au) * (0.35 + 0.65 * sm(0, 0.12, v)) + 0.003 * Math.sin(u * 17 + v * 9), p = [x, y, z];
      return { p, c: mul(worn(CAPE, CAPEW, 0.3 * roll3 * roll3 + (j === nv - 1 ? 0.5 : 0)), 0.45 + 0.55 * roll3), w: shoulderW(p, ax, 0.6), uv: [u * 0.7, v * 1.2] }; }, { out: () => [0, 0.1, 1] });
    /* the small dull studs along its edge, down to the point */
    for (let k = -8; k <= 8; k++) { const u = k / 8.6, au = Math.abs(u), y = 1.505 - 0.02 * au - 0.425 * Math.pow(1 - Math.pow(au, 1.5), 0.9), x = u * 0.2 * 0.88 * 0.93, z = lerp(y > 1.42 ? 0.16 : 0.18 - 0.05 * (1.42 - y), 0.055, Math.pow(au, 4)) + 0.026, p = [x, y + 0.012, z]; if (k % 5 === 3) continue; M.grid(7, 3, (i, j) => { const a = (i / 6) * T2, r = [0.0062, 0.005, 0.0015][j]; return { p: [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + [0, 0.004, 0.0055][j]], c: mul(METAL, 0.5 + 0.35 * roll(k + 9, 8)), w: { chest: 1 } }; }, { wrap: true, out: () => [0, 0, 1] }); }
    M.tube([0, 0.012, 0.03, 0.055, 0.06].map((t, i) => ({ p: [0, 1.068 - t, 0.19], u: [[0.002, 0.006, 0.008, 0.003, 0.0005][i], 0, 0], v: [0, 0, [0.002, 0.005, 0.006, 0.003, 0.0005][i]], c: mul(METAL, 0.6), w: { chest: 0.6, spine: 0.4 } })), 7, { out: (q) => [q[0], 0, q[2] - 0.19] }); }

  /* and a spine of small bars from the collar down the cowl's fold */
  for (let k = 0; k < 9; k++) { const y = 1.47 - k * 0.043, z = 0.165 + 0.04 * sm(1.48, 1.4, y) - 0.05 * Math.max(0, 1.4 - y); M.tube([-1, -0.6, 0.6, 1].map((t) => ({ p: [t * (0.011 - 0.0006 * k), y, z + (Math.abs(t) > 0.8 ? -0.004 : 0.002)], u: [0, 0.0034, 0], v: [0, 0, 0.0034], c: mul(METAL, 0.5 + 0.3 * roll(k, 45)), w: { chest: 1 } })), 5, { out: (q) => [0, q[1] - y, q[2] - z] }); }

  yield;
  // the collar: stiff, open to the breast in front, as high as the lobes of his ears behind, its top turned outward and worn
  { const nu = 41, nv = 7; for (const inside of [0, 1]) M.grid(nu, nv, (i, j) => { const t = i / (nu - 1), a = lerp(0.42, T2 - 0.42, t), back = sm(-0.95, 0.5, -Math.cos(a)), v = j / (nv - 1), tj = torn(a + 2, 17, 13), H = (0.02 + 0.118 * back) * lerp(0.86, 1, tj), lip = sm(0.62, 1, v), y = 1.482 + 0.012 * back + v * H - 0.012 * lip * lip * back, r = 0.097 + 0.02 * v * (0.5 + 0.5 * back) + 0.013 * lip * back + 0.0025 * Math.sin(a * 9 + v * 3) - inside * 0.007 * (1 - lip * 0.8), p = [Math.sin(a) * r * 1.05, y, 0.016 - Math.cos(a) * r * 0.95];
      return { p, c: mul(worn(inside ? C(0x1d1a1c) : COAT, CAPEW, 0.75 * lip * lip * (0.35 + 0.65 * roll(i, 18)) + (i < 1 || i > nu - 2 ? 0.5 : 0)), 0.7 + 0.3 * v), w: { chest: 1 }, uv: [(a / T2) * 2.4, v * 0.4] }; }, { out: inside ? (p) => [-p[0], 0, 0.016 - p[2]] : (p) => [p[0], 0, p[2] - 0.016] }); }

  yield;
  // the sleeves
  for (const sx of [1, -1]) { const S = sx > 0 ? 'R' : 'L', id = sx > 0 ? 'vr' : 'vl', nu = 29, ys = [1.448, 1.425, 1.38, 1.31, 1.24, 1.18, 1.13, 1.08, 1.04, 0.99, 0.94, 0.89, 0.84, 0.79, 0.74], nv = ys.length;
    const RD = curve([[0.6, 0.132], [0.75, 0.114], [0.845, 0.099], [0.94, 0.081], [1.03, 0.066], [1.15, 0.057], [1.3, 0.064], [1.38, 0.062], [1.41, 0.05], [1.45, 0.026]]);
    M.grid(nu, nv, (i, j) => { const a = (i / (nu - 1)) * T2, back = 0.5 - 0.5 * Math.cos(a), in1 = 0.5 - 0.5 * Math.sin(a), tj = torn(a + sx, 23 + sx, 9), q = sm(8, nv - 1, j); let y = ys[j]; const end = 0.975 - 0.27 * Math.pow(back, 3) - 0.05 * in1 * in1 - (0.05 + 0.13 * back) * Math.pow(tj, 1.6); if (j > 8) y = lerp(ys[8], end, (j - 8) / (nv - 9));
      const d = (0.007 * ridge(a * 5 + y * 8) + 0.005 * ridge(a * 9 + 1 - y * 11) - 0.004) * (0.6 + 0.9 * q) + 0.004 * Math.sin(y * 62 + Math.sin(a) * 2.4) * gs(y - 1.155, 0.07), r = RD(y)[1] + d, sh = sm(0.94, 0.75, y), p = [sx * (ax + Math.sin(a) * r), y, -Math.cos(a) * r * 1.1 + 0.066 * sh];
      let w; if (y > 1.06) w = y > 1.2 ? wmix({ ['arm' + S]: 1 }, { chest: 1 }, sm(1.4, 1.47, y) * 0.5) : wmix({ ['fore' + S]: 1 }, { ['arm' + S]: 1 }, sm(1.105, 1.205, y));
      else { const Y = SLEEVE.y; let k = 0; while (k < SJ - 2 && y < Y[k + 1]) k++; const f = clamp01((Y[k] - y) / (Y[k] - Y[k + 1])), ci = (a / T2) * SN, c0 = Math.floor(ci), fc = ci - c0, o = {}; for (const [c, wc] of [[c0, 1 - fc], [c0 + 1, fc]]) for (const [n, wn] of [[k, 1 - f], [k + 1, f]]) { const b = id + (c % SN) + '_' + n; o[b] = (o[b] || 0) + wc * wn; } w = wmix({ ['fore' + S]: 1 }, o, sm(1.06, 1.0, y)); }
      return { p, c: mul(worn(COAT, COATW, 0.25 * clamp01(d / 0.008) + 0.75 * Math.pow(q, 7) * (0.2 + 0.8 * roll(i, 25))), 1 - 0.4 * clamp01(-d / 0.004)), w, uv: [(a / T2) * 1.4, y / TILE] }; }, { wrap: true, out: (p) => [p[0] - sx * ax, 0, p[2]] });
    /* the robe's own sleeve, close about the wrist, wound with a strip */
    M.grid(17, 7, (i, j) => { const a = (i / 16) * T2, y = 1.1 - j * 0.017, r = lerp(0.037, 0.03, j / 6) + 0.0022 * Math.abs(Math.sin(j * 1.9 + a * 0.5)); return { p: [sx * (ax + Math.sin(a) * r * 0.86), y, -Math.cos(a) * r * 1.08], c: mul(worn(ROBE, ROBEW, 0.2 + 0.3 * (j & 1)), j === 6 ? 1.2 : 0.8), w: { ['fore' + S]: 1 }, uv: [(a / T2) * 0.6, y / TILE] }; }, { wrap: true, out: (p) => [p[0] - sx * ax, 0, p[2]] }); }

  yield;
  // the belt, its buckle, and what hangs from it
  { const by = 1.072, band = (y0, h, off, c) => M.grid(33, 6, (i, j) => { const a = (i / 32) * T2, y = y0 + h * [0.5, 0.5, 0.38, -0.38, -0.5, -0.5][j] + 0.004 * Math.sin(a + 0.6), p = on(INNER, a, y0, off + 0.006 + [0, 0.007, 0.009, 0.009, 0.007, 0][j]); p[1] = y; return { p, c: mul(c, 0.75 + 0.35 * roll(i, j) * (j === 1 || j === 4 ? 1.6 : 1)), w: { hips: 0.55, spine: 0.45 }, uv: [(a / T2) * 3, j * 0.02] }; }, { wrap: true, out: away });
    band(by, 0.05, 0.002, C(0x2a221d)); band(by - 0.036, 0.018, 0.005, C(0x231d1a));
    const z = on(INNER, 0, by, 0.02)[2], BW = { hips: 0.55, spine: 0.45 }, ring = (cx, cy, cz, R, r, c, w, sq = 1) => M.grid(17, 5, (i, j) => { const a = (i / 16) * T2, b = (j / 4) * T2, q = Math.pow(Math.pow(Math.abs(Math.cos(a)), 2 * sq) + Math.pow(Math.abs(Math.sin(a)), 2 * sq), -0.5 / sq), k = R * q + Math.cos(b) * r; return { p: [cx + Math.cos(a) * k, cy + Math.sin(a) * k, cz + Math.sin(b) * r], c: mul(c, 0.7 + 0.5 * roll(i % 16, 3) * (Math.cos(b) > 0 ? 1 : 0.6)), w }; }, { wrap: true, out: (p) => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1, k = 1 - (R * 1.0) / l; return [(p[0] - cx) * k, (p[1] - cy) * k, p[2] - cz]; } });
    ring(0, by, z - 0.002, 0.034, 0.0062, METAL, BW, 2.0); M.tube([-0.032, -0.027, 0.027, 0.033].map((x) => ({ p: [x, by, z - 0.006], u: [0, 0.0032, 0], v: [0, 0, 0.0026], c: mul(METAL, 0.8), w: BW })), 6, { out: (p) => [0, p[1] - by, p[2] - z + 0.006] });
    /* two strips of the belt's leather and one of cloth, down the front, tipped with metal */
    const strip = (x0, wd, len, c, tip) => { const at = (t) => { const y = by - 0.02 - t * len, a = Math.asin(Math.max(-1, Math.min(1, x0 / INNER(y)[1]))), p = on(INNER, a, y, 0.032 + 0.006 * Math.sin(t * 5 + x0 * 30)); return [a, y, p]; }; M.grid(4, 14, (i, j) => { const [a, y, p] = at(j / 13); return { p: [p[0] + (i / 3 - 0.5) * wd * (j === 13 && !tip ? 0.2 : 1), p[1], p[2] - (i % 3 ? 0.002 : 0)], c: worn(c, COATW, (i % 3 ? 0.05 : 0.35) + 0.2 * roll(j, 6)), w: inW(a, y), uv: [i * 0.03, y / TILE] }; }, { out: () => [0, 0, -1] });
      if (tip) { const [a, y, p] = at(1); M.tube([0, 0.004, 0.026, 0.034].map((t, i) => ({ p: [p[0], y - t + 0.006, p[2] - 0.001], u: [wd * [0.4, 0.58, 0.5, 0.12][i], 0, 0], v: [0, 0, 0.004], c: mul(METAL, 0.7), w: inW(a, y) })), 8, { out: (q) => [q[0] - p[0], 0, q[2] - p[2]] }); } };
    strip(0.018, 0.027, 0.56, C(0x2a221d), true); strip(-0.026, 0.02, 0.38, C(0x241e1b), true); strip(0.052, 0.034, 0.7, C(0x3a2f2b), false);
    /* the ring at the breast that holds the coat, its cords, and three small things of bone and metal hung from it */
    const cz = on(INNER, 0, 1.36, 0.012)[2], CH = { chest: 1 }; ring(0, 1.36, cz, 0.043, 0.0052, METAL, CH); ring(0, 1.36, cz - 0.001, 0.026, 0.0028, METALD, CH); for (let k = 0; k < 8; k++) { const a = (k / 8) * T2 + 0.39, R0 = k % 2 ? 0.05 : 0.043, R1 = k % 2 ? 0.026 : 0.034; M.tube([R0 + 0.006, R0, R1, R1 - 0.003].map((q, i) => ({ p: [Math.cos(a) * q, 1.36 + Math.sin(a) * q, cz - 0.003], u: [-Math.sin(a) * [0.0012, 0.0036, 0.0022, 0.0008][i], Math.cos(a) * [0.0012, 0.0036, 0.0022, 0.0008][i], 0], v: [0, 0, 0.0026], c: mul(METAL, 0.6 + 0.4 * roll(k, 46)), w: CH })), 5, { out: (p) => [0, 0, p[2] - cz + 0.003] }); } for (const sx of [1, -1]) ring(sx * 0.108, 1.425, -0.106, 0.016, 0.0042, METAL, CH);
    for (let k = 0; k < 7; k++) { const y = 1.285 - k * 0.029, p = on(INNER, 0, y, 0.006); M.grid(7, 3, (i, j) => { const a = (i / 6) * T2, R = [0.0085, 0.006, 0.0015][j] * (k % 3 ? 0.75 : 1.15); return { p: [Math.cos(a) * R, y + Math.sin(a) * R * 1.3, p[2] - [0, 0.004, 0.006][j]], c: mul(METAL, 0.45 + 0.4 * roll(k, 47)), w: BODY(y) }; }, { wrap: true, out: () => [0, 0, -1] }); }
    const line = (a, b, r, c, sag, w = CH) => { const R = []; for (let i = 0; i <= 8; i++) { const t = i / 8, p = [0, 1, 2].map((k) => lerp(a[k], b[k], t)); p[1] -= sag * 4 * t * (1 - t); p[2] -= 0.012 * Math.sin(PI * t); R.push({ p, u: [0, r, 0], v: [0, 0, r], c: mul(c, 0.7 + 0.5 * (i & 1)), w }); } M.tube(R, 5, { out: (q) => { let m = R[0].p, d = 9; for (const x of R) { const l = Math.abs(x.p[0] - q[0]) + Math.abs(x.p[1] - q[1]) * 0.2; if (l < d) { d = l; m = x.p; } } return [0, q[1] - m[1], q[2] - m[2]]; } }); };
    for (const sx of [1, -1]) { line([sx * 0.036, 1.382, cz], [sx * 0.096, 1.42, -0.112], 0.0034, METALD, 0.008); line([sx * 0.04, 1.345, cz], [sx * 0.11, 1.412, -0.112], 0.0028, CORD, 0.03); line([sx * 0.03, 1.332, cz], [sx * 0.116, 1.41, -0.112], 0.0022, CORD, 0.062); }
    for (const [x, y0, z0, len, c] of [[0.112, 1.405, -0.114, 0.1, 0xb7ab93], [0.103, 1.405, -0.116, 0.14, 0x7d715c], [-0.108, 1.405, -0.114, 0.12, 0x8f8878], [-0.117, 1.402, -0.11, 0.075, 0xb7ab93]]) M.tube([0, len * 0.6, len * 0.62, len * 0.8, len].map((t, i) => ({ p: [x, y0 - t, z0 - t * 0.12], u: [[0.0012, 0.0012, 0.0045, 0.0055, 0.001][i], 0, 0], v: [0, 0, [0.0012, 0.0012, 0.0035, 0.004, 0.001][i]], c: i < 2 ? mul(CORD, 0.8) : mul(C(c), 0.6), w: CH })), 6, { out: (q) => [q[0] - x, 0, q[2] - z0] }); }

  // the boots, narrow and long in the toe
  for (const sx of [1, -1]) { const S = sx > 0 ? 'R' : 'L', x = sx * 0.095, K = [[0.46, 0.052, 0.056, 0.004], [0.36, 0.05, 0.056, 0.008], [0.24, 0.042, 0.046, 0.006], [0.15, 0.036, 0.041, 0.002], [0.1, 0.036, 0.046, -0.002]];
    M.grid(15, K.length, (i, j) => { const a = (i / 14) * T2, k = K[j], cr = 0.0022 * Math.sin(k[0] * 90 + Math.cos(a) * 3); return { p: [x + Math.sin(a) * (k[1] + cr), k[0], k[3] - Math.cos(a) * (k[2] + cr)], c: mul(BOOT, 0.8 + 0.5 * roll(i % 14, j)), w: k[0] > 0.18 ? { ['shin' + S]: 1 } : wmix({ ['foot' + S]: 1 }, { ['shin' + S]: 1 }, 0.5) }; }, { wrap: true, out: (p) => [p[0] - x, 0, p[2]] });
    const F = [[0.05, 0.012, 0.075, 0.052], [0.03, 0.034, 0.07, 0.056], [0.0, 0.037, 0.066, 0.058], [-0.04, 0.036, 0.055, 0.047], [-0.085, 0.04, 0.041, 0.034], [-0.125, 0.038, 0.032, 0.025], [-0.165, 0.026, 0.026, 0.018], [-0.2, 0.012, 0.023, 0.01], [-0.222, 0.002, 0.025, 0.002]];
    M.grid(15, F.length, (i, j) => { const a = (i / 14) * T2, k = F[j], s = Math.sin(a); return { p: [x + Math.cos(a) * k[1], k[2] + (s > 0 ? s * k[3] : s * (k[2] - 0.004)), k[0]], c: mul(BOOT, (0.8 + 0.4 * roll(i % 14, j + 9)) * (j === 7 ? 1.7 : 1)), w: k[0] < -0.1 ? wmix({ ['foot' + S]: 1 }, { ['toe' + S]: 1 }, sm(-0.1, -0.14, k[0])) : { ['foot' + S]: 1 } }; }, { wrap: true, capA: true, capB: true, out: (p) => [p[0] - x, p[1] - 0.04, 0] }); }
  return M.geometry();
}

/* the cloth itself, one square of it that repeats: a coarse weave, darker where damp has been, threads pulled pale, and a
   very few that were metal. `k` is how many dots across */
export function* paintCloth(k = 512) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = k; return c; }, col = mk(), hi = mk(), a = col.getContext('2d'), b = hi.getContext('2d'), ia = a.createImageData(k, k), ib = b.createImageData(k, k); let n = 1; const r = () => roll(n++, 2);
  const G = 16, g = Array.from({ length: G * G }, () => r()), noise = (x, y, P = 16, Q = P) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), at = (i, j) => g[((((j % Q) + Q) % Q) % G) * G + ((((i % P) + P) % P) % G)]; return lerp(lerp(at(x0, y0), at(x0 + 1, y0), sx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), sx), sy); };
  for (let y = 0; y < k; y++) { if (y % 24 === 23) yield; for (let x = 0; x < k; x++) { const u = x / k, v = y / k, big = noise(u * 6, v * 3, 6, 3) * 0.4 + noise(u * 24, v * 12, 24, 12) * 0.35 + noise(u * 64, v * 32, 64, 32) * 0.25, TW = 96, wx = u * TW, wy = v * TW, over = (Math.floor(wx) + Math.floor(wy)) & 1, th = over ? Math.sin((wx % 1) * PI) : Math.sin((wy % 1) * PI), slub = 0.7 * noise(u * 128, v * 16, 128, 16) + 0.3 * noise(u * 16, v * 128, 16, 128), h = 0.32 + 0.4 * th + 0.28 * slub, c = 255 * clamp01(0.52 + 0.3 * big + 0.12 * th + 0.12 * (slub - 0.5)), q = (y * k + x) * 4; ia.data[q] = c; ia.data[q + 1] = c * 0.985; ia.data[q + 2] = c * 0.975; ia.data[q + 3] = 255; ib.data[q] = ib.data[q + 1] = ib.data[q + 2] = 255 * clamp01(h * 0.75 + 0.25 * big); ib.data[q + 3] = 255; } }
  a.putImageData(ia, 0, 0); b.putImageData(ib, 0, 0);
  const s = k / 512; for (let i = 0; i < 150; i++) { const x = r() * k, y = r() * k, l = (6 + 34 * r()) * s, dn = r() < 0.72, m = r() < 0.12; for (const [c, st] of [[a, m ? '#f2dcae' : '#efe9e2'], [b, '#ffffff']]) { c.strokeStyle = st; c.globalAlpha = m ? 0.85 : 0.18 + 0.3 * roll(i, 7); c.lineWidth = (m ? 1.2 : 1) * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (dn ? 3 * (roll(i, 8) - 0.5) : l) * s, y + (dn ? l : 2 * (roll(i, 8) - 0.5))); c.stroke(); } }
  a.globalAlpha = b.globalAlpha = 1;
  return { col, hi };
}
