/* global THREE */
/* The dry room of the drowned town (Session 3836; the house that holds air, world/seatown.js, `airHouse`): one upper room under an open roof, tight as a boat's bottom turned over,
   with the sea standing in its stair. Somebody lives in it, or did until a moment ago. Which, is not said: a candle burnt half way down, a loaf cut into, a bed turned back,
   a coat on a peg still dripping, wet feet gone from the stair to a chair, and the chair drawn up to the one window that is not shuttered, over the drowned square.
   It is all against the walls: the middle of the floor is left free, for the view behind whoever comes up has to stand somewhere.
   `P` is the house's own frame (`Put`): a the way of the hill's slide, b across it, h from its foot. */
import { SURF } from './kit.js';
import { rng } from '../core/util.js';
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';

const OAK = 0x5a4833, OAK2 = 0x6d573c, PALE = 0x9c8258, LIN = 0xcfc4a8, WOOL = 0x5f3a35, WOOL2 = 0x744b41, COAT = 0x3a4247, WET = 0x392b1d;
export const GLOW = () => held.glow;
export const UP = 2.25 /* how far the open roof goes up over the eaves, within */, WINDOW = { b: 1, hw: 0.55, lo: 0.88, hi: 2.02 };
const held = {};

/* a sheet of cloth over a grid: `at(i, j)` a place for i and j from 0 to 1 */
function cloth(K, n, m, at, ink, ink2, back) {
  const p = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i / n, j / m)));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { K.ink(ink2 !== undefined && (Math.floor(j * 7 / m) % 3 === 1) ? ink2 : ink, SURF.cloth, 0.05); const q = [p[i][j], p[i][j + 1], p[i + 1][j + 1], p[i + 1][j]]; if (back) q.reverse(); K.quad(...q); }
}

/* the house's four walls, drawn: within and without each one skin whose corners are shared, and the reveals of what is cut through it. (Laid as lengths of box, the hidden ends where
   two met were seen exactly edge on and came through the plaster as dashed lines from floor to ceiling.) `rows`: the wall's way, where it stands, its half length, its holes ([from, to,
   low, high]); th, half its thickness */
export function walls(P, rows, h, th, ink) {
  P.draw((K) => { K.ink(ink, SURF.plaster, 0); for (const [al, off, w, holes] of rows) {
    const s = Math.sign(off), at = (d, q, y) => (al === 'a' ? [q, y, off - s * d] : [off - s * d, y, q]), nums = (l) => [...new Set(l)].sort((p, q) => p - q);
    for (const d of [0, th * 2]) { const xs = nums([-w + d, w - d, ...holes.flatMap((o) => [o[0], o[1]])]), ys = nums([0, h, ...holes.flatMap((o) => [o[2], o[3]])]); for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) { const x = (xs[i - 1] + xs[i]) / 2, y = (ys[j - 1] + ys[j]) / 2; if (holes.some((o) => x > o[0] && x < o[1] && y > o[2] && y < o[3])) continue; const q = [at(d, xs[i - 1], ys[j - 1]), at(d, xs[i], ys[j - 1]), at(d, xs[i], ys[j]), at(d, xs[i - 1], ys[j])]; if ((d > 0) === (al === 'a' ? s > 0 : s < 0)) q.reverse(); K.quad(...q); } }
    for (const [a, b, lo, hi] of holes) { const D = th * 2; for (const x of [a, b]) K.quad(at(0, x, lo), at(D, x, lo), at(D, x, hi), at(0, x, hi)); for (const y of [lo, hi]) K.quad(at(0, a, y), at(D, a, y), at(D, b, y), at(0, b, y)); }
  } });
}

/* f its floor, h its eaves, ha and hb half its size, th the walls' half thickness */
export function dryRoom(P, { f, h, ha, hb, rise }) {
  const R = rng('sea:town:room'), wood = SURF.wood, no = { solid: false };
  /* ---- the open roof: boards within, rafters, three collar beams. Solid as it slopes, in steps */
  P.draw((K) => {
    const e = hb - 0.2; for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const y0 = h - 0.08 + UP * i / 9, y1 = h - 0.08 + UP * (i + 1) / 9, b0 = s * e * (1 - i / 9), b1 = s * e * (1 - (i + 1) / 9); K.ink(i % 2 ? 0x66533a : 0x5c4a34, wood, 0.08); const q = [[-ha + 0.1, y0, b0], [ha - 0.1, y0, b0], [ha - 0.1, y1, b1], [-ha + 0.1, y1, b1]]; if (s > 0) q.reverse(); K.quad(...q); }
      for (let i = 0; i < 5; i++) { const a = -2.7 + i * 1.35; K.ink(OAK, wood, 0.08); const q = [[a, h - 0.12, s * e], [a, h - 0.12 + UP, 0]], d = 0.06, lo = 0.13; K.quad([a - d, q[0][1] - lo, q[0][2]], [a + d, q[0][1] - lo, q[0][2]], [a + d, q[1][1] - lo, 0], [a - d, q[1][1] - lo, 0]); for (const t of [-d, d]) K.quad([a + t, q[0][1], q[0][2]], [a + t, q[1][1], 0], [a + t, q[1][1] - lo, 0], [a + t, q[0][1] - lo, q[0][2]]); } }
    K.ink(0xb9ac8e, SURF.plaster, 0.04); for (const s of [-1, 1]) K.tri([s * (ha - 0.24), h - 0.1, e], [s * (ha - 0.24), h - 0.1, -e], [s * (ha - 0.24), h - 0.1 + UP, 0]);
  });
  for (const a of [-1.35, 1.35]) P.box(a, h + 0.72, 0, 0.08, 0.1, hb * 0.66, OAK, wood, no); P.box(0, h - 0.06 + UP, 0, ha - 0.15, 0.07, 0.07, OAK, wood, no); for (const s of [-1, 1]) P.box(0, h - 0.1, s * (hb - 0.3), ha - 0.25, 0.1, 0.09, OAK, wood, no);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const k = i / 6, y0 = h + UP * k + 0.02, y1 = h + rise * (i + 1) / 6 + 0.05; P.box(0, (y0 + y1) / 2, s * hb * (1 - (i + 0.5) / 6), ha, (y1 - y0) / 2, hb / 12 + 0.03, 0, 0, { draw: false }); } P.box(s * (ha - 0.12), h + 1.1, 0, 0.12, 1.1, hb * 0.6, 0, 0, { draw: false }); }

  /* ---- the breast of a chimney, cold, with a few ashes in it */
  { const a = ha - 0.5, b = 1, w = 0.72; P.box(a, f + 0.55, b - 0.56, 0.3, 0.55, 0.16, 0xa99c84, SURF.block); P.box(a, f + 0.55, b + 0.56, 0.3, 0.55, 0.16, 0xa99c84, SURF.block); P.box(a, (f + 1.1 + h + 0.7) / 2, b, 0.3, (h + 0.7 - f - 1.1) / 2, w, 0xb3a78e, SURF.plaster); P.box(a - 0.06, f + 1.14, b, 0.34, 0.06, w + 0.1, OAK2, wood); P.box(a + 0.24, f + 0.5, b, 0.04, 0.5, 0.42, 0x2c2723, SURF.stone); P.box(a - 0.3, f + 0.03, b, 0.34, 0.03, w, 0x8b8272, SURF.slab, no); P.box(a, f + 0.05, b, 0.22, 0.05, 0.36, 0x57524a, SURF.stone, no);
    for (const [q, t] of [[-0.1, 0.4], [0.12, -0.3]]) P.box(a, f + 0.13, b + q, 0.2, 0.04, 0.045, 0x2a231d, wood, { solid: false, yaw: t }); for (const [q, hh] of [[-0.45, 0.11], [0.4, 0.08]]) P.draw((K) => K.ink(0x7d6a4c).drum(a - 0.1, f + 1.2, b + q, 0.055, 0.05, hh * 2, 8)); P.box(a + 0.2, h + 2.2, b, 0.36, 1.25, 0.42, 0xa79d89, SURF.stone); }

  /* ---- the window over the square: a frame, one leaf of its shutter folded back outside, a deep sill */
  { const { b, hw, lo, hi } = WINDOW, a = -ha + 0.18, y = f + (lo + hi) / 2, hh = (hi - lo) / 2; for (const s of [-1, 1]) { P.box(a, y, b + s * hw, 0.17, hh + 0.06, 0.05, OAK2, wood, no); P.box(a, y + s * hh, b, 0.17, 0.05, hw + 0.05, OAK2, wood, no); } P.box(a + 0.18, f + lo - 0.03, b, 0.18, 0.035, hw + 0.2, PALE, wood, no); for (const s of [-1, 1]) P.box(-ha + 0.51, y + 0.05, b + s * (hw + 0.045), 0.025, hh + 0.06, 0.055, OAK2, wood, no); P.box(-ha + 0.512, f + hi + 0.06, b, 0.03, 0.065, hw + 0.13, OAK2, wood, no); P.box(a, y, b, 0.03, hh, 0.022, OAK, wood, no); P.box(a, y + 0.12, b, 0.03, 0.022, hw, OAK, wood, no);
    P.box(a - 0.05, y, b, 0.06, hh, hw, 0, 0, { draw: false }); P.box(-ha - 0.08, y, b + hw + 0.32, 0.04, hh, 0.3, 0x4c6a62, wood, no); const [x, z] = P.w(a - 0.03, b); held.pane = { x, y: P.y + y, z, yaw: P.yaw, hw, hh }; }

  /* ---- the bed, in the corner: a frame with a head and a foot to it, a mattress, a pillow with a hollow in it, a sheet and a blanket turned back */
  { const a = -2.38, b = -2.05, w = 0.56, l = 1.12, y = f + 0.5; for (const [bb, hh] of [[b - l, 1.12], [b + l, 0.74]]) { for (const s of [-1, 1]) P.box(a + s * w, f + hh / 2, bb, 0.045, hh / 2, 0.045, OAK, wood, no); for (let i = 0; i < 3; i++) P.box(a, f + hh - 0.1 - i * 0.17, bb, w, 0.065, 0.022, i % 2 ? OAK2 : 0x76603f, wood, no); }
    for (const s of [-1, 1]) P.box(a + s * w, f + 0.33, b, 0.03, 0.09, l, OAK2, wood, no); P.box(a, f + 0.25, b, w + 0.02, 0.25, l, 0, 0, { draw: false });
    const soft = (i, w2, d) => { const q = (i - 0.5) * 2, k = Math.max(0, Math.abs(q) - 0.72) / 0.28; return [a + q * w2, -k * k * d]; };
    P.draw((K) => {
      cloth(K, 10, 4, (i, j) => { const [x, d] = soft(i, w + 0.01, 0.2); return [x, y + d, b - l + 0.05 + j * 2 * (l - 0.05)]; }, LIN, undefined, true); K.ink(LIN, SURF.cloth, 0.03).quad([a - w, y - 0.2, b - l + 0.05], [a + w, y - 0.2, b - l + 0.05], [a + w, y, b - l + 0.05], [a - w, y, b - l + 0.05]);
      /* the pillow: a plump oblong, pressed where a head was */
      cloth(K, 12, 8, (i, j) => { const u = (i - 0.5) * 2, v = (j - 0.5) * 2, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 4)), 0.5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 4)), 0.5); return [a + u * 0.42, y + 0.02 + 0.16 * e - 0.07 * Math.exp(-((u - 0.1) ** 2 + v * v) * 5), b - l + 0.33 + v * 0.2 + u * 0.02]; }, 0xded5bd, undefined, true);
      /* the blanket: over the side at the wall, thrown back on the side one gets out by, and hanging there */
      const top = (i, j) => { const [x, d] = soft(i, w + 0.05, 0.3); const fold = 0.022 * Math.sin(j * 17 + i * 5) + 0.014 * Math.sin(i * 23 - j * 9); return [x, y + 0.055 + d + fold, b - 0.28 + 0.1 * (1 - i) + j * (l + 0.24 + 0.02 * i)]; };
      cloth(K, 16, 14, top, WOOL, WOOL2, true);
      const lip = (i, j) => { const p = top(i, 0), r = j * Math.PI; return [p[0], p[1] + 0.035 + 0.045 * Math.sin(r), p[2] + 0.01 - 0.05 * Math.sin(r) + 0.24 * j]; }; cloth(K, 16, 6, lip, LIN, undefined, true);
      const over = (i, j) => { const p = top(1, 0.05 + i * 0.7); return [p[0] + 0.02 + 0.03 * Math.sin(i * 19 + 1) * j, p[1] - j * (0.16 + 0.07 * Math.sin(i * 7)), p[2]]; }; cloth(K, 12, 3, over, WOOL, undefined, true);
    });
    for (const s of [-1, 1]) { P.draw((K) => { const x = -1.55 + s * 0.12, z = -2.35 + s * 0.05; K.ink(0x4b3826, SURF.cloth, 0.05); K.drum(x, f + 0.05, z, 0.075, 0.085, 0.3, 9, false); K.ink(0x2c2017).drum(x, f + 0.33, z, 0.07, 0.07, 0.012, 9); K.ink(0x4b3826, SURF.cloth, 0.05).box(x, f + 0.055, z + 0.09, 0.065, 0.055, 0.13, s * 0.12); K.ink(0x33271b).box(x, f + 0.012, z + 0.07, 0.072, 0.012, 0.16, s * 0.12); }); } }

  /* ---- the table under the shuttered window: a loaf cut into, the knife, a mug, a plate with a crust, and the candle */
  { const a = 0.75, b = hb - 0.88, y = f + 0.76; P.box(a, y - 0.03, b, 0.82, 0.03, 0.4, 0x86694a, wood, no); P.box(a, f + 0.36, b, 0.78, 0.36, 0.36, 0, 0, { draw: false }); for (const s of [-1, 1]) for (const t of [-1, 1]) P.box(a + s * 0.72, f + 0.365, b + t * 0.31, 0.04, 0.365, 0.04, OAK2, wood, no); for (const t of [-1, 1]) P.box(a, y - 0.12, b + t * 0.32, 0.7, 0.06, 0.02, OAK, wood, no);
    P.draw((K) => {
      K.ink(0x9a7b52, wood, 0.05).box(a + 0.12, y + 0.015, b, 0.27, 0.015, 0.15, 0.12);
      /* the loaf: a round-topped length, its cut end pale */
      const L = (i, j) => { const u = i, v = j * Math.PI, end = Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, u * 1.12 - 0.12), 5)), 0.5), r = 0.088 * end * (1 + 0.03 * Math.sin(u * 14)); return [a - 0.02 + u * 0.27, y + 0.03 + Math.sin(v) * r * 1.05, b - 0.01 + Math.cos(v) * r]; }; cloth(K, 12, 9, L, 0xa8713a, 0x9a642f); K.ink(0xe2cfa0, SURF.plain, 0.02); for (let j = 0; j < 9; j++) K.tri([a - 0.02, y + 0.03, b - 0.01], L(0, (j + 1) / 9), L(0, j / 9));
      for (const [o, t] of [[-0.075, 1.35], [-0.14, 0.95]]) { const c = Math.cos(t), s = Math.sin(t); for (let j = 0; j < 8; j++) { const q = (k) => { const v = k / 8 * Math.PI; return [a + o + Math.cos(v) * 0.03, y + 0.034 + Math.sin(v) * 0.085 * c, b + Math.cos(v) * 0.08 + Math.sin(v) * 0.02]; }; K.ink(0xdfcb9b).tri([a + o, y + 0.034, b], q(j), q(j + 1)); } }
      K.ink(0xaeb2b0).box(a + 0.05, y + 0.036, b - 0.19, 0.12, 0.004, 0.014, -0.5); K.ink(0x4a3423).box(a + 0.2, y + 0.04, b - 0.108, 0.05, 0.011, 0.014, -0.5); for (let i = 0; i < 14; i++) K.ink(0xc8a873).box(a - 0.12 + R.range(-0.1, 0.12), y + 0.034, b + R.range(-0.13, 0.13), 0.005, 0.004, 0.005, R.range(0, 3));
      K.ink(0x8d8067, SURF.plain, 0.05).drum(a - 0.42, y, b + 0.1, 0.105, 0.12, 0.018, 14); K.ink(0xb07c42).box(a - 0.44, y + 0.028, b + 0.12, 0.05, 0.012, 0.022, 0.7); K.ink(0x6f6551, SURF.plain, 0.05).drum(a + 0.52, y, b - 0.1, 0.045, 0.05, 0.11, 12, false); K.ink(0x2b2018).drum(a + 0.52, y + 0.08, b - 0.1, 0.042, 0.042, 0.004, 12); K.ink(0x6f6551).box(a + 0.585, y + 0.055, b - 0.1, 0.012, 0.032, 0.008);
      /* the candle, half burnt, in what has run down it */
      K.ink(0x74664f).drum(a - 0.12, y, b - 0.26, 0.085, 0.095, 0.014, 14); K.ink(0xd9cba6).drum(a - 0.12, y + 0.012, b - 0.26, 0.05, 0.034, 0.02, 10); K.drum(a - 0.12, y + 0.02, b - 0.26, 0.03, 0.028, 0.085, 10); for (let i = 0; i < 4; i++) K.box(a - 0.12 + Math.cos(i * 1.7) * 0.029, y + 0.055 + i * 0.008, b - 0.26 + Math.sin(i * 1.7) * 0.029, 0.007, 0.034 - i * 0.004, 0.007, i); K.ink(0x1d1813).box(a - 0.12, y + 0.113, b - 0.26, 0.002, 0.01, 0.002);
    }); held.glow = P.w(a - 0.2, b - 0.75); held.candle = [a - 0.12, b - 0.26, y + 0.145]; }

  /* ---- a chair, drawn up to the window */
  { const a = -2.05, b = 0.98; P.draw((K) => { const T = 0.1, c = Math.cos(T), s = Math.sin(T), bx = (x, y, z, i, j, k, ink = OAK2) => K.ink(ink, wood, 0.06).box(a + x * c + z * s, f + y, b - x * s + z * c, i, j, k, T); for (const x of [-1, 1]) for (const z of [-1, 1]) bx(x * 0.19, x > 0 ? 0.48 : 0.22, z * 0.19, 0.022, x > 0 ? 0.48 : 0.22, 0.022, OAK); bx(0, 0.455, 0, 0.225, 0.02, 0.225, 0x7d6446); for (const y of [0.62, 0.77, 0.91]) bx(0.19, y, 0, 0.014, 0.035, 0.19); for (const z of [-1, 1]) bx(0, 0.2, z * 0.19, 0.18, 0.013, 0.013); bx(-0.19, 0.28, 0, 0.013, 0.013, 0.18); }); P.box(a, f + 0.23, b, 0.2, 0.23, 0.2, 0, 0, { draw: false }); }

  /* ---- a coat on a peg by the stair's head, and what has run off it */
  { const a = -0.85, b = -hb + 0.53, y = f + 1.72; P.box(a, y + 0.03, b - 0.03, 0.75, 0.05, 0.02, OAK2, wood, no); for (const q of [-0.5, 0, 0.5]) P.box(a + q, y + 0.03, b + 0.04, 0.015, 0.015, 0.06, OAK, wood, no);
    P.draw((K) => {
      const S = (i, j) => { const u = (i - 0.5) * 2, w = 0.05 + 0.2 * Math.min(1, j * 5) ** 0.6 + 0.09 * j, dep = 0.06 + 0.06 * j, pleat = 0.02 * Math.sin(u * 9 + j * 2) * j; return [a + u * w, y + 0.02 - 0.03 * Math.min(1, j * 6) * Math.abs(u) * 3 - j * 1.12 - 0.02 * Math.sin(u * 6) * j, b + 0.03 + (1 - u * u) * dep + pleat]; }; cloth(K, 16, 14, S, COAT, undefined);
      for (const s of [-1, 1]) { const V = (i, j) => { const t = i * 6.28319, c = [a + s * (0.23 + 0.05 * j), y - 0.1 - j * 0.62, b + 0.09 + 0.02 * j], r = 0.062 - 0.008 * j; return [c[0] + Math.cos(t) * r, c[1] + (j === 0 ? 0.04 : 0), c[2] + Math.sin(t) * r]; }; cloth(K, 9, 5, V, 0x343c41); K.ink(0x2b3236, SURF.cloth); }
      cloth(K, 8, 4, (i, j) => { const u = (i - 0.5) * 2; return [a + u * (0.13 + 0.05 * j), y + 0.03 - j * 0.16 - 0.02 * u * u, b + 0.08 + (1 - u * u) * 0.07 + 0.03 * j]; }, 0x434c51); for (let i = 0; i < 4; i++) K.ink(0x8d7a4e).box(a + 0.02, y - 0.3 - i * 0.17, b + 0.135 + i * 0.012, 0.013, 0.013, 0.006);
      const pool = (x, z, r, q, ink) => { K.ink(ink, SURF.plain, 0.02); for (let i = 0; i < 16; i++) { const p = (k) => { const t = k / 16 * 6.28319, w = r * (1 + 0.16 * Math.sin(t * 3 + x) + 0.1 * Math.sin(t * 5)); return [x + Math.cos(t) * w * 1.25, q, z + Math.sin(t) * w]; }; K.tri([x, q, z], p(i + 1), p(i)); } }; pool(a, b + 0.2, 0.33, f + 0.004, 0x4b3a28); pool(a + 0.02, b + 0.19, 0.23, f + 0.007, WET);
      /* and feet: up out of the stair, over to the chair */
      const way = [[0.02, -1.95], [-0.42, -1.62], [-0.62, -1.12], [-1.02, -0.74], [-1.2, -0.2], [-1.52, 0.2], [-1.62, 0.72]]; way.forEach(([x, z], i) => { const n = way[Math.min(i + 1, 6)], q = way[Math.max(0, i - 1)], t = Math.atan2(n[0] - q[0], n[1] - q[1]), s = i % 2 ? 1 : -1, c = Math.cos(t), sn = Math.sin(t), k = 1 - i * 0.05, put = (l, w, rl, rw) => { const cx = x + sn * l + c * w, cz = z + c * l - sn * w; K.ink(i < 3 ? WET : 0x453524, SURF.plain, 0.02); for (let e = 0; e < 10; e++) { const p = (g) => { const o = g / 10 * 6.28319, u = Math.cos(o) * rw * k, v = Math.sin(o) * rl * k; return [cx + c * u + sn * v, f + 0.005, cz - sn * u + c * v]; }; K.tri([cx, f + 0.005, cz], p(e), p(e + 1)); } }; put(0.05, 0, 0.07, 0.046); put(-0.075, s * 0.004, 0.042, 0.034); for (let e = 0; e < 4; e++) put(0.137 - Math.abs(e - 1) * 0.008, s * (0.03 - e * 0.021), 0.014, 0.01); });
      /* a worn mat in the middle of the floor */
      const oval = (r, q, ink) => { K.ink(ink, SURF.cloth, 0.05); for (let i = 0; i < 24; i++) { const p = (g) => [0.35 + Math.cos(g / 24 * 6.28319) * r * 1.35, q, 1 + Math.sin(g / 24 * 6.28319) * r * 0.85]; K.tri([0.35, q, 1], p(i + 1), p(i)); } }; [[0.72, 0x6d4a3d], [0.6, 0x8a7a5c], [0.48, 0x6d4a3d], [0.33, 0x55604f]].forEach(([r, ink], i) => oval(r, f + 0.003 + i * 0.003, ink));
    }); const [x, z] = P.w(a + 0.05, b + 0.2); held.drip = [x, P.y + y - 1.12, z, P.y + f]; }
  return held;
}

/* what of the room is not cut out of one block with the town: the glass, with the sea on it, and the drops off the coat */
const GLASS = /* glsl */`uniform sampler2D noiseTex; uniform float uTime, uNight; varying vec3 vW; varying vec2 vQ;
void main(){ vec2 a = texture2D(noiseTex, vW.xz * 0.2 + vec2(vW.y * 0.23, 0.0) + uTime * vec2(0.012, 0.02)).rg; float up = clamp(vQ.y, 0.0, 1.0), d = 1.0 - 0.86 * uNight, w = a.x * 0.6 + a.y * 0.4; vec3 c = mix(vec3(0.012, 0.055, 0.06), vec3(0.05, 0.2, 0.19), up) * d * (0.75 + 0.6 * w);
  vec2 e = abs(vQ - 0.5) * 2.0; float edge = smoothstep(0.7, 1.0, max(e.x, e.y)); gl_FragColor = vec4(c + vec3(0.09, 0.05, 0.02) * edge, 0.6 + 0.25 * edge); }`;
export function roomBits() {
  const { pane: q, drip } = held, g = new THREE.PlaneGeometry(q.hw * 2, q.hh * 2); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { noiseTex: U.noiseTex, uTime: U.uTime, uNight: U.uNight }, vertexShader: 'varying vec3 vW; varying vec2 vQ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vQ = uv; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: GLASS })); m.position.set(q.x, q.y, q.z); m.rotation.y = q.yaw; m.renderOrder = 4; m.name = 'sea:town:pane';
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: 0x9a7d4a, side: THREE.DoubleSide })); s.name = 'sea:town:drip'; s.position.set(drip[0], drip[1], drip[2]); s.scale.y = 1.6; s.frustumCulled = false; s.onBeforeRender = () => { const t = (G.t % 1.7), y = drip[1] - 4.9 * t * t; s.position.y = y > drip[3] ? y : drip[3] - 0.3; };
  return [m, s];
}
