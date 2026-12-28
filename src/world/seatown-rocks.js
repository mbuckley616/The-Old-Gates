/* What lies round the foot of the drowned church's tower on the side to seaward (Session 3836): its own west end, fallen outward in slabs that lean on one another, with their
   courses and a window's head still in them, the drums of its pillars, and ledges of the rock it stood on. Their broken edges stand out of the water, so that no ship can lie there.
   And, on the swim from the rock where a ship does lie, two things of the town that happen to stand high enough to climb out on and look down from: a brewhouse's great chimney
   stack, its pots gone, and the stepped gable of a storehouse that went further down the hill than the rest. */
import { SURF } from './kit.js';
import { rng } from '../core/util.js';

const BRICK = [0x7f5949, 0x745144, 0x8a6552], GREEN = [0x4d5236, 0x59563a, 0x454b33];
const INK = [0x8a8272, 0x7d7566, 0x958c7a], WET = [0x4e5247, 0x474d40, 0x565749];
/* u and v of its foot on the ground, the way it leans (radians from down the slide), how far over (from upright), its width, how high its top stands, whether it has a window */
const SLABS = [[-11, -6, 3, 0.42, 5, 1.3, 1], [-18.5, 3, 0.2, 0.36, 5.4, 1.9, 1], [-12, 12.5, 2.2, 0.45, 4.4, 0.9, 0], [-19, 9.5, -0.4, 0.5, 4, 0.5, 0], [-6.5, -12, -2.2, 0.4, 4.4, 1.5, 1], [1.5, -13.5, -1.6, 0.42, 3.6, 0.8, 0], [-9, -9.5, -2.7, 0.5, 3.4, 0.5, 0]];
/* a ledge of the rock: its middle, how long and wide, its turn, its top */
const LEDGES = [[-13.2, 1.8, 2.6, 1.2, 0.5, 0.45], [-16.8, 6.8, 1.8, 0.9, -0.5, 0.2], [-13.6, -5, 1.6, 1, 1.1, 0.25], [-3, -15, 1.7, 0.9, 0.2, 0.3], [-12, 14.6, 2, 1, -0.3, 0.35]];
export const HALTS = [[-33, 66, 0.62], [-31, 134, 0.74]];   /* the two on the swim, the stack and the gable: where, and how high */

export function awash(up, low, Z, at, bed, Put) {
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
  for (const [u, v, a, b, turn, top] of LEDGES) ledge(...at(u, v), a, b, turn, top, bed(...at(u, v)) - 1);
  stack(...HALTS[0]); gable(...HALTS[1]);
  /* drums of the pillars, lying and standing on the ground among them */
  for (let i = 0; i < 9; i++) { const [x, z] = at(R.range(-24, -8), R.range(-16, 18)), y = bed(x, z), r = R.range(0.5, 0.62); low.ink(WET[i % 3], SURF.block, 0.1).drum(x, y - 0.15, z, r, r, R.range(0.6, 1.5), 12); }

  /* a course of worked stones round an oblong of ha by hb, from y0 to y1 (its foot is at nought): drawn only. `gone(a, b)`: a stone that is not there */
  function course(P, a0, b0, ha, hb, y0, y1, th, inks, gone) {
    for (const s of [-1, 1]) for (const along of [0, 1]) { const L = along ? hb - th * 2 : ha, n = Math.max(2, Math.round(L * 2 / R.range(0.55, 0.8))); for (let i = 0; i < n; i++) { const q = -L + 2 * L * (i + 0.5) / n, w = L / n - 0.008, out = R.range(-0.025, 0.02), a = along ? s * (ha - th + out) : q, b = along ? q : s * (hb - th + out); if (gone && gone(a, b)) continue; P.box(a0 + a, (y0 + y1) / 2, b0 + b, along ? th : w, (y1 - y0) / 2 - 0.006, along ? w : th, inks[Math.floor(R() * 3)], SURF.block, { solid: false, jit: 0.14 }); } }
  }
  /* weed that hangs and floats from an edge at the water's top, all round an oblong */
  function fringe(P, a0, b0, ha, hb, y) { P.draw((K) => { for (let i = 0; i < 64; i++) { const s = R() < 0.5 ? -1 : 1, al = R() < 0.5, q = R.range(-1, 1), a = a0 + (al ? s * (ha + 0.03) : q * ha), b = b0 + (al ? q * hb : s * (hb + 0.03)), l = R.range(0.3, 1.3), o = R.range(0.05, 0.5), w = R.range(0.025, 0.06), da = al ? s * o : R.range(-0.2, 0.2), db = al ? R.range(-0.2, 0.2) : s * o, wa = al ? 0 : w, wb = al ? w : 0; K.ink([0x4c5520, 0x5d5a22, 0x3f4e26][i % 3], SURF.plain, 0.2); K.quad([a - wa, y, b - wb], [a + wa, y, b + wb], [a + wa * 0.9 + da * 0.6, y - l * 0.5, b + wb * 0.9 + db * 0.6], [a - wa * 0.9 + da * 0.6, y - l * 0.5, b - wb * 0.9 + db * 0.6]); K.tri([a - wa * 0.9 + da * 0.6, y - l * 0.5, b - wb * 0.9 + db * 0.6], [a + wa * 0.9 + da * 0.6, y - l * 0.5, b + wb * 0.9 + db * 0.6], [a + da, y - l, b + db]); } }); }

  /* a brewhouse's stack: battered brick from the ground, a corbelled head, four flues choked with what fell in, a corner gone */
  function stack(u, v, top) {
    const [x, z] = at(u, v), y = bed(x, z) - 0.6, D = new Put(low, Z, x, y, z, 0.5), T = new Put(up, Z, x, y, z, 0.5), H = top - y, neck = H - 1.25, wet = -y + 0.14;
    D.box(0, 1.7, 0, 2.5, 1.7, 2.1, 0x8f5a43, SURF.block); D.box(0, 3.55, 0, 2.25, 0.16, 1.85, 0x9b917d, SURF.slab, { solid: false }); D.box(0, neck / 2, 0, 1.55, neck / 2, 1.2, 0x8a5641, SURF.block);
    for (let k = 3.8, i = 0; k < neck - 0.1; k += 0.36, i++) course(D, 0, 0, 1.62, 1.27, k, k + 0.35, 0.1, R() < (k - neck + 3.4) / 2.6 ? GREEN : BRICK);
    for (let i = 0; i < 4; i++) { const k0 = neck + i * 0.3, o = Math.min(3, i + 1) * 0.09, dry = k0 + 0.02 > wet - 0.16; course(dry ? T : D, 0, 0, 1.6 + o, 1.25 + o, k0, k0 + 0.3, 0.3, dry && k0 > wet - 0.1 ? (i === 3 ? INK : BRICK) : GREEN, i > 2 ? (a, b) => a > 0.9 && b > 0.35 : null); }
    /* what stops the flues: rubble and silt, a hand under the rim */
    D.box(0, neck + 0.3, 0, 1.5, 0.35, 1.15, 0x4b4a3a, SURF.ruin, { solid: false }); T.box(0, H - 0.24, 0, 1.45, 0.16, 1.1, 0x6b6047, SURF.ruin, { solid: false }); T.box(0, H - 0.05, 0, 0.13, 0.05, 1.3, 0x6f5447, SURF.block, { solid: false }); T.box(-0.1, H - 0.05, 0, 1.4, 0.05, 0.13, 0x67503f, SURF.block, { solid: false });
    T.draw((K) => { for (const [a, b, r, hh] of [[-0.85, -0.62, 0.3, 0.2], [0.75, -0.6, 0.28, 0.1]]) for (let i = 0; i < 10; i++) { if ((i * 7 + (r > 0.29 ? 0 : 3)) % 10 < 4) continue; const e = (i + 0.5) * 0.628; K.ink(0x8f5f4c, SURF.plain, 0.12).box(a + Math.cos(e) * r, H - 0.02 + hh / 2, b + Math.sin(e) * r, 0.022, hh * (0.5 + 0.35 * ((i * 3) % 4) / 3), r * 0.32, -e); } });
    for (let i = 0; i < 9; i++) T.box(R.range(0.8, 1.7), H - 0.2 + R.range(0, 0.08), R.range(0.4, 1.3), R.range(0.08, 0.15), 0.06, R.range(0.05, 0.09), BRICK[i % 3], SURF.block, { solid: false, yaw: R.range(0, 3) });
    T.box(0, H - 0.62, 0, 1.8, 0.62, 1.45, 0, 0, { draw: false, stand: true }); fringe(D, 0, 0, 1.86, 1.51, -y - 0.02);
  }

  /* a storehouse's gable, stepped, the wall of it standing alone with the stubs of its sides: the steps on one side are whole, on the other gone in a ragged slope. Its top is the
     breast of its own chimney, wide enough to stand on */
  function gable(u, v, top) {
    const [x, z] = at(u, v), y = -21, D = new Put(low, Z, x, y, z, 1.1), T = new Put(up, Z, x, y, z, 1.1), H = top - y, step = 0.36, wide = 0.6, rows = 14, first = 1.05, wall = 0.5;
    const holes = [[-0.6, 0.6, H - 7.4, H - 5.6], [-4.6, -3.4, H - 10, H - 8], [3.4, 4.6, H - 10, H - 8], [-0.6, 0.6, H - 10, H - 8]], full = first + rows * wide; D.wall('a', 0, -full, full, 0, H - rows * step, wall, 0x8d8573, SURF.stone, holes); for (const s of [-1, 1]) D.wall('b', s * (full - 0.4), wall, s > 0 ? 3.6 : 2.2, 0, H - 7 - s, 0.4, 0x857d6c, SURF.stone);
    /* what is lost of each course at the broken end, in lengths of a step */
    const lost = [0, 0.5, 0.2, 1.3, 0.9, 0.5, 1.2, 0.7, 0.3, 0.2, 0, 0, 0, 0];
    for (let i = 0; i < rows; i++) {
      const k1 = H - i * step, k0 = k1 - step, l = first + i * wide, r = first + (i - lost[i]) * wide, mid = (r - l) / 2, half = (r + l) / 2, dry = k0 + y > -0.12, M = dry ? T : D, inks = dry ? INK : k1 + y > -1.4 ? GREEN : WET;
      M.box(mid, (k0 + k1) / 2, 0, half - 0.1, step / 2 - 0.015, wall - 0.05, inks[1], SURF.block, { solid: false }); course(M, mid, 0, half, wall, k0, k1, 0.13, k0 + y < 0.1 && dry ? GREEN : inks); T.box(mid, (k0 + k1) / 2, 0, half, step / 2, wall + 0.04, 0, 0, { draw: false, stand: true });
      /* the breast of its chimney, up the back of it: with the wall it makes a place to stand */
      M.box(0, (k0 + k1) / 2, wall + 0.62, 0.85, step / 2 - 0.015, 0.6, inks[2], SURF.block, { solid: false }); course(M, 0, wall + 0.62, 0.95, 0.66, k0, k1, 0.13, k0 + y < 0.1 && dry ? GREEN : inks, i ? null : (a, b) => a > 0.3 && b > 0.2); T.box(0, (k0 + k1) / 2, wall + 0.62, 0.95, step / 2, 0.66, 0, 0, { draw: false, stand: true });
      /* the coping of each step: one flag, a little askew, some of them gone */
      for (const s of [-1, 1]) if (i && !(s > 0 && lost[i] > lost[i - 1]) && i !== 4) M.box(s < 0 ? -l + wide / 2 - 0.03 : r - wide / 2 + 0.03, k1 + 0.035, 0, wide / 2 + 0.05, 0.045, wall + 0.08, dry && k1 + y > 0.2 ? 0x9c9483 : GREEN[i % 3], SURF.slab, { solid: false, yaw: R.range(-0.05, 0.05) });
    }
    /* on its peak the stump of a carved finial, and the stones that came down round it */
    T.box(-0.72, H + 0.11, -0.1, 0.17, 0.11, 0.17, 0x8f8776, SURF.block, { yaw: 0.2 }); T.box(-0.72, H + 0.25, -0.1, 0.1, 0.05, 0.12, 0x837b6b, SURF.block, { solid: false, yaw: 0.5 }); T.box(0.62, H + 0.07, 0.85, 0.22, 0.07, 0.13, 0x7d7566, SURF.block, { solid: false, yaw: 0.9 });
    for (let i = 0; i < 7; i++) T.box(R.range(-0.4, 0.8), H + 0.02, R.range(-0.3, 1.5), R.range(0.06, 0.13), 0.03, R.range(0.05, 0.09), INK[i % 3], SURF.block, { solid: false, yaw: R.range(0, 3) }); fringe(D, -0.1, 0, 2.12, wall, -y - 0.06); fringe(D, 0, wall + 0.62, 0.95, 0.66, -y - 0.06);
  }

  /* a ledge of rock: flat on top, broken at its edges, wider in steps as it goes down */
  function ledge(x, z, a, b, turn, top, foot) {
    const n = 11, c = Math.cos(turn), s = Math.sin(turn), out = Array.from({ length: n }, () => R.range(0.82, 1.12)), T = [[2.1 - foot * 0.05, foot], [1.75 - foot * 0.03, foot * 0.62], [1.5, foot * 0.6], [1.42, foot * 0.28], [1.2, foot * 0.26], [1.14, -0.5], [1.03, 0], [0.96, top]], P = (k, i) => { k %= n; const e = k / n * 6.28319, q = T[i][0] * out[(k + (i >> 1)) % n], p = Math.cos(e) * a * q, w = Math.sin(e) * b * q; return [x + p * c + w * s, T[i][1], z - p * s + w * c]; };
    for (let i = 1; i < T.length; i++) for (let k = 0; k < n; k++) { const M = i === 7 ? up : low; M.ink(i === 7 ? 0x6f6a5d : WET[(k + i) % 3], SURF.plain, 0.14); const e = P(k, i - 1), f = P(k + 1, i - 1), g = P(k + 1, i), d = P(k, i); M.tri(e, d, g, 0.85, 1, 1); M.tri(e, g, f, 0.85, 1, 0.85); }
    up.ink(0x7b7566, SURF.plain, 0.05); for (let k = 0; k < n; k++) up.tri(P(k, 7), [x, top, z], P(k + 1, 7));
    const f = Z.floor(x, z, a * 1.1, b * 1.1, turn, top); f.in = (p, q) => { const e = Math.atan2(q / b, p / a) / 6.28319 * n, i = ((Math.floor(e) % n) + n) % n; return Math.hypot(p / a, q / b) < 0.97 * Math.max(out[(i + 3) % n], out[(i + 4) % n]); };
    Z.box(x, z, a * 0.78, b * 0.78, turn, foot, top); Z.box(x, z, a * 1.05, b * 1.05, turn, foot, -0.6); Z.box(x, z, a * 1.3, b * 1.3, turn, foot, foot * 0.3);
  }
}
