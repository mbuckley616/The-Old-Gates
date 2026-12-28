/* What lies round the foot of the drowned church's tower on the side to seaward (Session 3836): its own west end, fallen outward in slabs that lean on one another, with their
   courses and a window's head still in them, the drums of its pillars, and ledges of the rock it stood on. Their broken edges stand out of the water, so that no ship can lie there.
   And two flat stones awash on the swim from the rock where a ship does lie: a place to stand up, and look down. */
import { SURF } from './kit.js';
import { rng } from '../core/util.js';

const INK = [0x8a8272, 0x7d7566, 0x958c7a], WET = [0x4e5247, 0x474d40, 0x565749];
/* u and v of its foot on the ground, the way it leans (radians from down the slide), how far over (from upright), its width, how high its top stands, whether it has a window */
const SLABS = [[-11, -6, 3, 0.42, 5, 1.3, 1], [-18.5, 3, 0.2, 0.36, 5.4, 1.9, 1], [-12, 12.5, 2.2, 0.45, 4.4, 0.9, 0], [-19, 9.5, -0.4, 0.5, 4, 0.5, 0], [-6.5, -12, -2.2, 0.4, 4.4, 1.5, 1], [1.5, -13.5, -1.6, 0.42, 3.6, 0.8, 0], [-9, -9.5, -2.7, 0.5, 3.4, 0.5, 0]];
/* a ledge of the rock: its middle, how long and wide, its turn, its top */
const LEDGES = [[-13.2, 1.8, 2.6, 1.2, 0.5, 0.45], [-16.8, 6.8, 1.8, 0.9, -0.5, 0.2], [-13.6, -5, 1.6, 1, 1.1, 0.25], [-3, -15, 1.7, 0.9, 0.2, 0.3], [-12, 14.6, 2, 1, -0.3, 0.35]];
export const HALTS = [[-33, 66, 0.4], [-31, 134, 0.75]];   /* the two on the swim: where, and how high */

export function awash(up, low, Z, at, bed) {
  const R = rng('sea:town:fallen'), pick = (y) => { const M = y < 0.12 ? low : up; M.ink((y < 0.12 ? WET : INK)[Math.floor(R() * 3)], y < 0.12 ? SURF.ruin : SURF.block, 0.12); return M; };
  const block = (v) => { const M = pick(Math.min(...v.map((p) => p[1]))); M.quad(v[1], v[0], v[3], v[2], 0.85, 0.85, 1, 1); M.quad(v[4], v[5], v[6], v[7], 0.85, 0.85, 1, 1); M.quad(v[0], v[4], v[7], v[3], 0.85, 0.85, 1, 1); M.quad(v[5], v[1], v[2], v[6], 0.85, 0.85, 1, 1); M.quad(v[3], v[7], v[6], v[2]); M.quad(v[0], v[1], v[5], v[4]); };
  for (const [u, v, way, over, wide, top, hole] of SLABS) {
    const [x0, z0] = at(u, v), t = Math.atan2(at(1, 0)[1], at(1, 0)[0]) + way, dx = Math.cos(t), dz = Math.sin(t), sn = Math.sin(over), cs = Math.cos(over), y0 = bed(x0, z0) - 0.8, long = (top - y0) / cs, thick = 0.46, step = 0.62, n = Math.ceil(long / step);
    /* along its width, up its length, through its thickness */
    const P = (w, l, k) => [x0 + dx * (l * sn + k * cs) - dz * w, y0 + l * cs - k * sn, z0 + dz * (l * sn + k * cs) + dx * w];
    for (let i = 0; i < n; i++) {
      const l0 = i * step, l1 = l0 + step * 0.985, late = Math.max(0, i / n - 0.55) / 0.45, a = -wide / 2 + R.range(0, 0.35) + late * late * wide * 0.34 * (0.6 + 0.8 * R()), b = wide / 2 - R.range(0, 0.35) - late * late * wide * 0.2 * (0.4 + R()), k0 = R.range(-0.04, 0.04); if (b - a < 0.5) continue;
      const gap = hole && l0 > long * 0.46 && l0 < long * 0.74 ? 0.62 * Math.sqrt(Math.max(0.05, 1 - Math.pow((l0 - long * 0.46) / (long * 0.28), 2))) : 0, runs = gap ? [[a, -gap], [gap, b]] : [[a, b]];
      for (const [p, q] of runs) { if (q - p < 0.2) continue; const c = Math.max(1, Math.round((q - p) / 1.15)), o = i % 2 ? 0.3 : 0; for (let j = 0; j < c; j++) { const g = (m) => (m <= 0 ? p : m >= c ? q : p + (q - p) * (m + (o - 0.15)) / c), e = 0.012, s0 = g(j) + e, s1 = g(j + 1) - e, kk = k0 + R.range(-0.03, 0.03); block([P(s0, l0, kk), P(s1, l0, kk), P(s1, l1, kk), P(s0, l1, kk), P(s0, l0, kk + thick), P(s1, l0, kk + thick), P(s1, l1, kk + thick), P(s0, l1, kk + thick)]); } }
      if (i % 2) { const c = P((a + b) / 2, l0, thick / 2), y1 = P(0, l1, 0)[1], w = (b - a) / 2, deep = thick / 2 / cs + step * sn; if (!gap) Z.box(c[0], c[2], deep, w, -t, y0 + (l0 - step) * cs - 0.2, y1 - 0.05); if (y1 > -1.3) { Z.floor(c[0], c[2], deep, w, -t, y1); } }
    }
  }
  for (const [u, v, a, b, turn, top] of LEDGES) ledge(...at(u, v), a, b, turn, top, bed(...at(u, v)) - 1); for (const [u, v, top] of HALTS) ledge(...at(u, v), 2.1, 1.5, 0.4 + v, top, -21);
  /* drums of the pillars, lying and standing on the ground among them */
  for (let i = 0; i < 9; i++) { const [x, z] = at(R.range(-24, -8), R.range(-16, 18)), y = bed(x, z), r = R.range(0.5, 0.62); low.ink(WET[i % 3], SURF.block, 0.1).drum(x, y - 0.15, z, r, r, R.range(0.6, 1.5), 12); }

  /* a ledge of rock: flat on top, broken at its edges, wider in steps as it goes down */
  function ledge(x, z, a, b, turn, top, foot) {
    const n = 11, c = Math.cos(turn), s = Math.sin(turn), out = Array.from({ length: n }, () => R.range(0.82, 1.12)), T = [[2.1 - foot * 0.05, foot], [1.75 - foot * 0.03, foot * 0.62], [1.5, foot * 0.6], [1.42, foot * 0.28], [1.2, foot * 0.26], [1.14, -0.5], [1.03, 0], [0.96, top]], P = (k, i) => { k %= n; const e = k / n * 6.28319, q = T[i][0] * out[(k + (i >> 1)) % n], p = Math.cos(e) * a * q, w = Math.sin(e) * b * q; return [x + p * c + w * s, T[i][1], z - p * s + w * c]; };
    for (let i = 1; i < T.length; i++) for (let k = 0; k < n; k++) { const M = i === 7 ? up : low; M.ink(i === 7 ? 0x6f6a5d : WET[(k + i) % 3], SURF.plain, 0.14); const e = P(k, i - 1), f = P(k + 1, i - 1), g = P(k + 1, i), d = P(k, i); M.tri(e, d, g, 0.85, 1, 1); M.tri(e, g, f, 0.85, 1, 0.85); }
    up.ink(0x7b7566, SURF.plain, 0.05); for (let k = 0; k < n; k++) up.tri(P(k, 7), [x, top, z], P(k + 1, 7));
    const f = Z.floor(x, z, a * 1.1, b * 1.1, turn, top); f.in = (p, q) => { const e = Math.atan2(q / b, p / a) / 6.28319 * n, i = ((Math.floor(e) % n) + n) % n; return Math.hypot(p / a, q / b) < 0.97 * Math.max(out[(i + 3) % n], out[(i + 4) % n]); };
    Z.box(x, z, a * 0.78, b * 0.78, turn, foot, top); Z.box(x, z, a * 1.05, b * 1.05, turn, foot, -0.6); Z.box(x, z, a * 1.3, b * 1.3, turn, foot, foot * 0.3);
  }
}
