/* global THREE */
/* Ironhaven: what Session 3575's three rooms are furnished with besides the rooms' own kit (`ironhaven-rooms-kit.js`,
   Session 3569, whose contract is at its head): the barracks, the old house in Low Town and the fine house on the King's
   Way. `Joiner` is that kit with more in it. As there, each thing is drawn in the frame it is called in, solid as drawn,
   and stood on where it is flat. Any room may use it; nothing here is placed */
import { SURF } from './kit.js';
import { Kit, W } from './ironhaven-rooms-kit.js';
export { W, SURF };

export const roll = (a, b = 0, c = 0) => { let h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ Math.imul(c + 13, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2654435761) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

export class Joiner extends Kit {
  /* a four-sided face two of whose corners meet is a three-sided one: left as four it has no normal, and is drawn as a white spark */
  constructor(...a) { super(...a); this.whole(); }
  shellOf(fn) { return super.shellOf((K) => { this.whole(); fn(K); }); }
  whole() {
    const Q = this.Q, same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-4;
    this.Q = (a, b, c, d, n, ...k) => (same(a, b) || same(b, c) ? (same(c, d) || same(d, a) || same(a, c) ? this : this.T(a, c, d, n)) : same(c, d) || same(d, a) ? this.T(a, b, c, n) : Q(a, b, c, d, n, ...k));
  }
  /* a part in a frame of its own inside this one */
  sub(x, y, z, yaw, fn) { const k = this.o.slice(), q = this.w(x, z); this.at(q[0], k[1] + y, q[1], k[3] + yaw); fn(this); return this.at(...k); }
  /* solid all round, by its radius */
  round(x, z, r, y0, y1, stand = false) { const q = this.w(x, z); this.zone.circle(q[0], q[1], r, this.o[1] + y0, this.o[1] + y1 - (stand ? 0.03 : 0)); if (stand) this.zone.floor(q[0], q[1], r * 0.82, r * 0.82, this.o[3], this.o[1] + y1, true); return this; }
  /* a floor to stand on that is part of a storey, and its slab, whose underside is a ceiling */
  deck(x0, x1, z0, z1, y, under = 0.28) { const q = this.w((x0 + x1) / 2, (z0 + z1) / 2); this.zone.floor(q[0], q[1], (x1 - x0) / 2, (z1 - z0) / 2, this.o[3], this.o[1] + y, true); return this.solid(x0, x1, y - under, y - 0.06, z0, z1); }

  /* the head of an opening in a wall that `wall` has left square: from `ys` to `yt` it is closed to a round arch (or a pointed
     one), on both faces, with its soffit. The wall's inner face at `z`, `th` thick, the room toward `s` */
  head(xc, hw, ys, yt, z, s, th, { point = false, n = 10, ring = 0 } = {}) {
    const zb = z - s * th, P = []; for (let i = 0; i <= n; i++) { if (point) { const k = i / n * 2 - 1, u = 1 - Math.abs(k); P.push([xc + Math.sign(k) * hw * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.75))), ys + (yt - ys) * u]); } else { const a = Math.PI * (1 - i / n); P.push([xc + hw * Math.cos(a), ys + (yt - ys) * Math.sin(a)]); } }
    const jit = this.M.jit; this.M.jit = 0;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], m = [xc - (a[0] + b[0]) / 2, ys - (a[1] + b[1]) / 2 - 0.01, 0]; for (const [q, d] of [[z, s], [zb, -s]]) this.Q([a[0], a[1], q], [b[0], b[1], q], [b[0], yt, q], [a[0], yt, q], [0, 0, d]); this.Q([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], zb], [a[0], a[1], zb], m, 0.8, 0.8, 0.6, 0.6); }
    if (ring) { this.M.ink(W.dress, SURF.slab, 0.08); const O = (p) => { const dx = p[0] - xc, dy = p[1] - ys, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * ring, p[1] + dy / l * ring]; };
      for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], c = O(b), d = O(a), f = z + s * 0.05; this.Q([a[0], a[1], f], [b[0], b[1], f], [c[0], c[1], f], [d[0], d[1], f], [0, 0, s]); this.Q([d[0], d[1], f], [c[0], c[1], f], [c[0], c[1], z], [d[0], d[1], z], [d[0] - xc, d[1] - ys + 0.01, 0]); this.Q([a[0], a[1], f], [b[0], b[1], f], [b[0], b[1], z], [a[0], a[1], z], [xc - a[0], ys - a[1] - 0.01, 0]); } }
    this.M.jit = jit; return this;
  }
  /* A groined vault over a rectangle, sprung from its four corners at `ys`, `rise` high: two barrels crossing. `rib` its ribs' ink */
  groin(x0, x1, z0, z1, ys, rise, ink = W.lime, rib = W.dress, n = 10) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, f = (t) => ys + rise * Math.sqrt(Math.max(0, 1 - t * t)), { M } = this;
    M.ink(ink, SURF.plaster, 0); const t = Array.from({ length: n + 1 }, (_, i) => Math.sin((i / n - 0.5) * Math.PI));
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const a = t[i], b = t[i + 1], fa = f(a), fb = f(b), cut = 2;
      for (let k = 0; k < cut; k++) { const g = (q, j) => Math.abs(q) + (1 - Math.abs(q)) * j / cut, ny = -1;
        this.Q([cx + e * hx * g(a, k), fa, cz + hz * a], [cx + e * hx * g(a, k + 1), fa, cz + hz * a], [cx + e * hx * g(b, k + 1), fb, cz + hz * b], [cx + e * hx * g(b, k), fb, cz + hz * b], [0, ny, -(a + b)]);
        this.Q([cx + hx * a, fa, cz + e * hz * g(a, k)], [cx + hx * a, fa, cz + e * hz * g(a, k + 1)], [cx + hx * b, fb, cz + e * hz * g(b, k + 1)], [cx + hx * b, fb, cz + e * hz * g(b, k)], [-(a + b), ny, 0]); } }
    if (rib) { M.ink(rib, SURF.slab, 0.05); for (const e of [-1, 1]) this.bend(t.map((q) => [cx + hx * q, f(q) - 0.05, cz + e * hz * q]), 0.17, 0.2); M.ink(W.dress, SURF.plain, 0.03).drum(cx, ys + rise - 0.24, cz, 0.12, 0.24, 0.16, 8); }
    return this;
  }
  arcRib(a, b, ys, rise, w = 0.26, h = 0.24, n = 10) { this.bend(Array.from({ length: n + 1 }, (_, i) => { const t = Math.sin((i / n - 0.5) * Math.PI), k = (t + 1) / 2; return [a[0] + (b[0] - a[0]) * k, ys + rise * Math.sqrt(Math.max(0, 1 - t * t)) - 0.06, a[1] + (b[1] - a[1]) * k]; }), w, h); return this; }
  /* an eight-sided pillar with a foot and a head */
  pillar(x, z, r, h) { const { M } = this; M.ink(W.dress, SURF.slab, 0.05).drum(x, 0.34, z, r, r * 0.94, h - 0.7, 8, false); M.drum(x, 0, z, r * 1.65, r * 1.65, 0.16, 8, true).drum(x, 0.16, z, r * 1.5, r * 1.05, 0.2, 8, true, 1); M.drum(x, h - 0.38, z, r * 0.98, r * 1.5, 0.24, 8, false, 1).drum(x, h - 0.14, z, r * 1.62, r * 1.62, 0.14, 8, true, 1); return this.round(x, z, r * 1.2, 0, h); }

  /* a shut door of planks and iron on a wall that looks along +z of the frame, `hw` half its width; `ink` its paint */
  door(x, y, z, hw, h, { leaves = 1, ink = null, frame = W.oak, stone = false } = {}) {
    const { M } = this, n = Math.max(3, Math.round(hw * 2 / 0.2)); for (let i = 0; i < n; i++) { this.ink(ink || (i % 2 ? W.oak3 : W.board2), SURF.wood, 0.1); this.b(x - hw + 2 * hw * i / n + 0.003, x - hw + 2 * hw * (i + 1) / n - 0.003, y, y + h, z, z + 0.05); }
    if (stone) M.ink(W.dress, SURF.slab, 0.04); else this.ink(frame, SURF.wood, 0.04); for (const e of [-1, 1]) this.b(x + e * (hw + 0.09) - 0.09, x + e * (hw + 0.09) + 0.09, y, y + h + 0.1, z, z + 0.12); this.b(x - hw - 0.24, x + hw + 0.24, y + h, y + h + 0.2, z, z + 0.15);
    M.ink(W.iron, SURF.plain, 0.02); for (const q of [0.18, 0.8]) for (const e of leaves === 2 ? [-1, 1] : [-1]) { const a = x + e * (hw - 0.02), b = leaves === 2 ? x + e * hw * 0.2 : x + hw * 0.6; this.b(Math.min(a, b), Math.max(a, b), y + h * q - 0.035, y + h * q + 0.035, z + 0.05, z + 0.066); }
    if (leaves === 2) { M.ink(W.dark, SURF.plain, 0); this.b(x - 0.008, x + 0.008, y, y + h, z + 0.05, z + 0.053); } M.ink(W.iron, SURF.plain, 0.02).box(x + (leaves === 2 ? 0.12 : hw * 0.74), y + h * 0.46, z + 0.075, 0.03, 0.09, 0.03);
    return this.solid(x - hw - 0.18, x + hw + 0.18, y, y + h + 0.1, z - 0.05, z + 0.12);
  }
  /* a chest that is only furniture, its front to +z; `lid` how far it stands open */
  kist(x, z, hw = 0.4, hd = 0.23, h = 0.42, ink = W.oak3, y = 0) { const { M } = this; this.ink(ink, SURF.wood, 0.1); this.b(x - hw, x + hw, y, y + h - 0.09, z - hd, z + hd); this.ink(ink, SURF.wood, 0.05); this.b(x - hw - 0.015, x + hw + 0.015, y + h - 0.08, y + h, z - hd - 0.015, z + hd + 0.015); M.ink(W.iron2, SURF.plain, 0.03); for (const e of [-0.6, 0.6]) this.b(x + e * hw - 0.02, x + e * hw + 0.02, y, y + h + 0.006, z - hd - 0.02, z + hd + 0.02); this.b(x - 0.035, x + 0.035, y + h - 0.17, y + h - 0.06, z + hd + 0.015, z + hd + 0.03); return this.top(x - hw, x + hw, y + h, z - hd, z + hd, y); }
  /* a small thing to stand by a bed or on a shelf */
  book(x, y, z, a = 0, ink = W.crimson, s = 1) { const { M } = this; M.ink(ink, SURF.plain, 0.04).box(x, y + 0.022 * s, z, 0.085 * s, 0.022 * s, 0.12 * s, a); M.ink(W.cream, SURF.plain, 0.02).box(x + 0.012 * s * Math.cos(a), y + 0.022 * s, z - 0.012 * s * Math.sin(a), 0.08 * s, 0.016 * s, 0.121 * s, a); return this; }
  open(x, y, z, a = 0) { return this.sub(x, y, z, a, () => { this.ink(W.leather, SURF.plain, 0.03).b(-0.19, 0.19, 0, 0.012, -0.13, 0.13); this.M.ink(W.cream, SURF.plain, 0.02); for (const e of [-1, 1]) this.Q([0, 0.03, -0.12], [e * 0.18, 0.022, -0.12], [e * 0.18, 0.022, 0.12], [0, 0.03, 0.12], [0, 1, 0]); this.M.ink(0x6a5c48, SURF.plain, 0); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) this.b(e * 0.095 - 0.06, e * 0.095 + 0.05 - (i * 7 % 3) * 0.015, 0.029, 0.03, -0.09 + i * 0.035, -0.084 + i * 0.035, 1); }); }
  boots(x, y, z, a = 0) { return this.sub(x, y, z, a, () => { for (const e of [-1, 1]) { this.M.ink(W.leather, SURF.plain, 0.05).drum(e * 0.075, 0.03, -0.05, 0.05, 0.06, 0.28, 7); this.b(e * 0.075 - 0.045, e * 0.075 + 0.045, 0, 0.09, -0.1, 0.13); } }); }
  basket(x, y, z, r = 0.24, h = 0.24, full = null) { const { M } = this; M.ink(0x8a6a3a, SURF.thatch, 0.08).drum(x, y, z, r * 0.8, r, h, 11, false); M.ink(0x6d5230, SURF.thatch, 0.05); for (const q of [0.45, 1]) M.drum(x, y + h * q - 0.02, z, r * (0.8 + 0.2 * q) + 0.012, r * (0.8 + 0.2 * q) + 0.012, 0.035, 11, false, 1); M.ink(full || 0x2c2114, SURF.cloth, 0.15).drum(x, y + h * 0.6, z, r * 0.9, r * 0.5, full ? h * 0.55 : 0.01, 9); return this; }
  bucket(x, y, z, r = 0.16, h = 0.28, water = false) { const { M } = this; M.ink(W.board, SURF.wood, 0.12).drum(x, y, z, r * 0.82, r, h, 10, false); M.ink(W.iron2, SURF.plain, 0.02); for (const q of [0.15, 0.75]) M.drum(x, y + h * q, z, r * (0.83 + 0.17 * q) + 0.008, r * (0.83 + 0.17 * q) + 0.008, 0.03, 10, false, 1); M.ink(water ? 0x28404a : W.dark, SURF.plain, 0).drum(x, y + h * 0.7, z, r * 0.92, r * 0.92, 0.01, 10); this.bend([[x - r, y + h, z], [x - r * 0.7, y + h + r * 0.75, z], [x, y + h + r, z], [x + r * 0.7, y + h + r * 0.75, z], [x + r, y + h, z]], 0.012, 0.012); return this.round(x, z, r, y, y + h); }
  sack(x, z, r = 0.26, h = 0.55, y = 0, ink = 0x9a8a68) { const { M } = this; M.ink(ink, SURF.cloth, 0.08).drum(x, y, z, r * 0.85, r, h * 0.45, 9, false, 0.75).drum(x, y + h * 0.45, z, r, r * 0.45, h * 0.38, 9, false, 1).drum(x, y + h * 0.83, z, r * 0.3, r * 0.5, h * 0.17, 9, true, 1); M.ink(W.oak3, SURF.plain, 0).drum(x, y + h * 0.81, z, r * 0.42, r * 0.36, 0.035, 9, false); return this.round(x, z, r * 0.9, y, y + h * 0.9); }
  /* a coil of rope laid flat, or hung on a wall that looks along +z */
  coil(x, y, z, r = 0.2, hung = false, ink = 0x9c8658) { const { M } = this; M.ink(ink, SURF.thatch, 0.1); for (let k = 0; k < 3; k++) { const q = r - k * 0.035, n = 14, P = (i) => { const a = i / n * 6.2832; return hung ? [x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 1.2, z + 0.03 + k * 0.012] : [x + Math.cos(a) * q, y + 0.025 + k * 0.025, z + Math.sin(a) * q]; }; for (let i = 0; i < n; i++) this.beam(P(i), P(i + 1), 0.035, 0.035); } return this; }
  /* cloth folded over a line from a to b, `h` long, hanging still */
  hung(a, b, h, ink, folds = 5) { const { M } = this, n = folds * 2, L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L; M.ink(ink, SURF.cloth, 0.04); const P = (i, v) => { const t = i / n, w = (i % 2 ? 0.045 : -0.03) * v; return [a[0] + (b[0] - a[0]) * t + nx * w, a[1] + (b[1] - a[1]) * t - h * v - (i % 3 === 1 ? 0.03 * v : 0), a[2] + (b[2] - a[2]) * t + nz * w]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) for (const s of [1, -1]) this.Q(P(i, k / 2), P(i + 1, k / 2), P(i + 1, (k + 1) / 2), P(i, (k + 1) / 2), [nx * s, 0, nz * s], 1, 1, 0.85, 0.85); return this; }
  /* cloth let fall in a heap on a floor or a bed: a low crumpled mound, `a` by `b` metres either way and `h` high */
  heap(x, y, z, a, b, h, ink, seed = 1) { const { M } = this, n = 14, m = 3, P = (i, k) => { const t = (i % n) / n * 6.2832, q = k / m, j = 0.8 + 0.4 * roll(seed, i % n, k), f = k === m ? 0 : (1 - q * q) * j; return [x + Math.cos(t) * a * f, y + 0.008 + h * (k ? Math.sqrt(q) : 0) * (k === m ? 1 : 0.55 + 0.75 * roll(seed + 7, i % n, k)), z + Math.sin(t) * b * f]; }; M.ink(ink, SURF.cloth, 0.12); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const t = (i + 0.5) / n * 6.2832; this.Q(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), [Math.cos(t) * 0.5, 0.9, Math.sin(t) * 0.5]); } return this; }
  /* a curtain gathered on a rail along x at y, `h` long, from x0 to x1; the light and dark of its folds are cut into it */
  drape(x0, x1, y, h, z, ink, ink2 = null, gather = 0.09) { const n = Math.max(3, Math.round(Math.abs(x1 - x0) / gather)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; this.ink(i % 2 ? ink : ink2 || ink, SURF.cloth, 0.03); if (!ink2 && !(i % 2)) this.M.col.multiplyScalar(0.72); this.b(a, b, y - h, y, z - 0.02 - (i % 2) * 0.03, z + 0.02 + (i % 2) * 0.03, 0.8); } return this; }

  /* ---- arms: a sword point down against a wall that looks along +z, a spear, a shield, a helm */
  sword(x, y, z, l = 0.95, up = false) { const { M } = this, d = up ? 1 : -1; M.ink(W.steel, SURF.plain, 0.05).box(x, y + d * l * 0.42, z, 0.024, l * 0.4, 0.006); M.ink(W.iron2, SURF.plain, 0.03).box(x, y, z, 0.1, 0.018, 0.018); M.ink(W.leather, SURF.plain, 0.03).box(x, y - d * 0.09, z, 0.017, 0.08, 0.017); M.ink(W.brass, SURF.plain, 0.03).box(x, y - d * 0.185, z, 0.028, 0.022, 0.022); return this; }
  spear(x, z0, z1, h = 2.35, kind = 0) { const { M } = this; this.ink(W.board3, SURF.wood, 0.08); const a = [x, 0.05, z0], b = [x, h - 0.32, z1]; this.beam(a, b, 0.034, 0.034); const dz = (z1 - z0) / (h - 0.37), P = (q, o = 0) => [x + o, q, z1 + dz * (q - h + 0.32)]; M.ink(W.steel, SURF.plain, 0.05); M.drum(P(h - 0.36)[0], h - 0.36, P(h - 0.36)[2], 0.026, 0.02, 0.1, 6, false); for (const s of [1, -1]) { this.T(P(h - 0.28, -0.045), P(h - 0.28, 0.045), P(h), [0, 0, s]); this.T(P(h - 0.28, -0.045), P(h - 0.28, 0.045), P(h - 0.36), [0, 0, s]); }
    if (kind) { const y = h - 0.5; for (const s of [1, -1]) { this.Q(P(y - 0.1, 0.01), P(y + 0.1, 0.01), P(y + 0.17, 0.2), P(y - 0.17, 0.2), [0, 0, s]); this.T(P(y - 0.05, -0.01), P(y + 0.05, -0.01), P(y, -0.17), [0, 0, s]); } } return this; }
  shield(x, y, z, r, ink = W.crimson, kind = 0) { const { M } = this, n = 14, P = (i, q, d) => { const a = i / n * 6.2832; return [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, z + d]; }; for (let i = 0; i < n; i++) { M.ink(kind && i % 7 < 3 ? W.gold : ink, SURF.wood, 0.04); this.Q(P(i, 0.24, 0.07), P(i + 1, 0.24, 0.07), P(i + 1, 0.92, 0.025), P(i, 0.92, 0.025), [0, 0, 1]); M.ink(W.iron2, SURF.plain, 0.04); this.Q(P(i, 0.9, 0.035), P(i + 1, 0.9, 0.035), P(i + 1, 1, 0.02), P(i, 1, 0.02), [0, 0, 1]); this.Q(P(i, 1, 0.02), P(i + 1, 1, 0.02), P(i + 1, 1, -0.01), P(i, 1, -0.01), [Math.cos((i + 0.5) / n * 6.2832), Math.sin((i + 0.5) / n * 6.2832), 0]); this.T(P(i, 0.24, 0.07), P(i + 1, 0.24, 0.07), [x, y, z + 0.14], [0, 0, 1]); } return this; }
  helm(x, y, z, a = 0, s = 1) { return this.sub(x, y, z, a, () => { const { M } = this; M.ink(0x6e747b, SURF.plain, 0.06).drum(0, 0, 0, 0.13 * s, 0.125 * s, 0.12 * s, 10, false).drum(0, 0.12 * s, 0, 0.125 * s, 0.085 * s, 0.075 * s, 10, false, 1).drum(0, 0.195 * s, 0, 0.085 * s, 0.01, 0.04 * s, 10, false, 1); M.ink(W.iron2, SURF.plain, 0.03).drum(0, 0, 0, 0.165 * s, 0.135 * s, 0.025 * s, 10, true, 1).box(0, 0.05 * s, 0.135 * s, 0.014 * s, 0.075 * s, 0.01).box(0, 0.16 * s, 0, 0.012 * s, 0.07 * s, 0.1 * s); }); }

  /* ---- a chimney's breast against a wall that looks along +z, its fire lit: `hw` half its width, `d` how far out it stands,
     the opening `ow` (half) by `oh`; `top` where it meets the ceiling, `y` its hearth's floor. `look`: 'stone', or 'fine' (pale, carved) */
  chimney(x, hw, d, top, ow, oh, r, { y = 0, look = 'stone', taper = 0.75, shelf = 0.3, fire = true } = {}) {
    const { M } = this, fine = look === 'fine', deep = d + 0.12, y1 = y + oh, face = () => (fine ? M.ink(0xa49c8c, SURF.plaster, 0) : M.ink(W.stone, SURF.stone, 0)), t = hw * taper, m = Math.min(top, y1 + 1.6);
    this.sub(x, 0, 0, 0, () => {
      face(); for (const e of [-1, 1]) { this.sheet([e * ow, y, d], [e * (hw - ow), 0, 0], [0, oh, 0], [0, 0, 1], 0.8); this.sheet([e * hw, y, 0], [0, 0, d], [0, y1 + 0.5 - y, 0], [e, 0, 0], 0.8); }
      this.sheet([-hw, y1, d], [2 * hw, 0, 0], [0, 0.5, 0], [0, 0, 1], 0.8);
      { const n = 6; for (let i = 0; i < n; i++) { const L = (w, k) => -w + 2 * w * k / n; this.Q([L(hw, i), y1 + 0.5, d], [L(hw, i + 1), y1 + 0.5, d], [L(t, i + 1), m, d * 0.8], [L(t, i), m, d * 0.8], [0, 0.3, 1]); } for (const e of [-1, 1]) this.Q([e * hw, y1 + 0.5, 0], [e * hw, y1 + 0.5, d], [e * t, m, d * 0.8], [e * t, m, 0], [e, 0.3, 0]); if (top > m) { this.sheet([-t, m, d * 0.8], [2 * t, 0, 0], [0, top - m, 0], [0, 0, 1], 0.9); for (const e of [-1, 1]) this.sheet([e * t, m, 0], [0, 0, d * 0.8], [0, top - m, 0], [e, 0, 0], 0.9); } }
      M.ink(0x40302a, SURF.stone, 0); for (const e of [-1, 1]) this.sheet([e * ow, y, d], [0, 0, -deep], [0, oh, 0], [-e, 0, 0], 0.5); M.ink(0x2a1c16, SURF.stone, 0); this.sheet([-ow, y, d - deep], [2 * ow, 0, 0], [0, oh, 0], [0, 0, 1], 0.5); this.sheet([-ow, y1, d], [2 * ow, 0, 0], [0, 0, -deep], [0, -1, 0]); M.ink(0x4a3a32, SURF.stone, 0); this.sheet([-ow, y + 0.03, d], [2 * ow, 0, 0], [0, 0, -deep], [0, 1, 0], 0.5);
      M.ink(fine ? 0x7c766c : W.dress, fine ? SURF.plain : SURF.slab, 0.03); const j = Math.min(0.3, (hw - ow) * 0.75); this.b(-hw - 0.05, hw + 0.05, y, y + 0.07, d, d + 0.6); if (fine) M.ink(0xb4ae9e, SURF.plain, 0.03); for (const e of [-1, 1]) { this.b(e * ow, e * (ow + j), y, y1, d, d + 0.1); this.b(e * (ow - 0.03), e * (ow + j + 0.05), y1 - 0.16, y1, d, d + 0.16); this.b(e * (ow - 0.02), e * (ow + j + 0.04), y, y + 0.2, d, d + 0.14); } this.b(-ow - j - 0.05, ow + j + 0.05, y1, y1 + 0.32, d, d + 0.14);
      if (fine) { M.ink(W.gold, SURF.plain, 0.03); this.spokes(0, y1 + 0.16, d + 0.145, 0.11); for (const e of [-1, 1]) this.b(e * 0.25, e * (ow + j * 0.4), y1 + 0.13, y1 + 0.17, d + 0.14, d + 0.152); M.ink(0xb4ae9e, SURF.plain, 0.03); } else this.ink(W.oak, SURF.wood, 0.05);
      this.b(-ow - j - 0.15, ow + j + 0.15, y1 + 0.32, y1 + 0.42, d - 0.02, d + shelf);
      if (fire) this.logs(0, y + 0.03, d - deep * 0.5, r, Math.min(1.1, ow * 0.62));
      for (const e of [-1, 1]) this.solid(e * ow, e * hw, y, y1, 0, d + 0.1); this.solid(-hw, hw, y1, y1 + 0.42, 0, d + 0.1); this.solid(-hw, hw, y1 + 0.4, y1 + 0.55, 0, d); this.solid(-ow - j - 0.15, ow + j + 0.15, y1 + 0.32, y1 + 0.42, 0, d + shelf); this.solid(-t, t, y1 + 0.5, top, 0, d * 0.85); this.solid(-ow, ow, y, y1, 0, Math.max(0.1, d - 0.05)); this.top(-hw - 0.05, hw + 0.05, y + 0.07, d + 0.1, d + 0.6, y - 0.1);
    }); return y1 + 0.42;   /* the shelf's top, to put things on */
  }
  /* an iron torch or a brass sconce on a wall that looks along +z, its flame one of the drawn ones */
  sconce(x, y, z, ink = W.brass) { const { M } = this; M.ink(ink, SURF.plain, 0.03).drum(x, y - 0.12, z + 0.02, 0.07, 0.07, 0.24, 8).box(x, y - 0.06, z + 0.12, 0.012, 0.012, 0.1).drum(x, y - 0.05, z + 0.2, 0.03, 0.055, 0.03, 8); return this.candle(x, y - 0.02, z + 0.2, 0.15); }

  /* ---- a stair and its rails. `flight` climbs along z from its foot (z0, y0) to its head (z1, y1), between x0 and x1: treads
     with a nosing, a string each side, boards under it; a slope to walk, solid from beneath */
  flight(x0, x1, z0, z1, y0, y1, n, { ink = W.board, riser = W.oak3, string = W.oak, under = null } = {}) {
    const go = (z1 - z0) / n, ri = (y1 - y0) / n, d = Math.sign(go), at = (z) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
    for (let i = 0; i < n; i++) { const a = z0 + go * i, b = a + go, y = y0 + ri * (i + 1); this.ink(ink, SURF.wood, 0.1); this.b(x0 + 0.03, x1 - 0.03, y - 0.04, y, a - d * 0.03, b + d * 0.01); this.ink(riser, SURF.wood, 0.06); this.b(x0 + 0.03, x1 - 0.03, y - ri, y - 0.04, a, a + d * 0.03); }
    this.ink(string, SURF.wood, 0.05); for (const x of [x0 + 0.03, x1 - 0.03]) this.beam([x, y0 + 0.04, z0 - d * 0.02], [x, y1 - 0.02, z1], 0.06, 0.34);
    if (under) this.M.ink(under, SURF.plaster, 0); else this.ink(W.board2, SURF.wood, 0); this.sheet([x0, y0 - 0.14, z0], [x1 - x0, 0, 0], [0, y1 - y0, z1 - z0], [0, -1, 0], 1);
    const q = this.w((x0 + x1) / 2, (z0 + z1) / 2), m = (z0 + z1) / 2, o = this.o[1]; this.zone.floor(q[0], q[1], (x1 - x0) / 2, Math.abs(z1 - z0) / 2, this.o[3], (lx, lz) => o + at(m + lz), true);
    /* its top is under the treads all along each piece: taken from the piece's first end alone, a flight laid from its head down stood 70 cm proud of
       its own treads, and the flooded cellar had no way out (his note, 27 Dec 2026; Session 3786) */
    const k = Math.max(8, Math.ceil(Math.abs(y1 - y0) / 0.3)); for (let i = 0; i < k; i++) { const a = z0 + (z1 - z0) * i / k, b = z0 + (z1 - z0) * (i + 1) / k, y = Math.min(at(a), at(b)); this.solid(x0, x1, y - 0.16, y - 0.05, a, b); } return at;
  }
  /* a turned baluster, a newel with its ball, and a rail of them from a to b ([x, y, z], the floor's height at each) */
  baluster(x, y, z, h, ink = W.oak3) { const { M } = this, f = ink === W.oak3 ? SURF.wood : SURF.plain; M.ink(ink, f, 0.04).box(x, y + h * 0.07, z, 0.022, h * 0.07, 0.022).box(x, y + h * 0.94, z, 0.022, h * 0.06, 0.022); M.drum(x, y + h * 0.14, z, 0.014, 0.032, h * 0.14, 6, false).drum(x, y + h * 0.28, z, 0.032, 0.014, h * 0.14, 6, false).drum(x, y + h * 0.42, z, 0.014, 0.026, h * 0.04, 6, false).drum(x, y + h * 0.46, z, 0.026, 0.014, h * 0.42, 6, false); return this; }
  newel(x, y, z, h, ink = W.oak) { const { M } = this, f = ink === W.oak ? SURF.wood : SURF.plain; M.ink(ink, f, 0.03); this.b(x - 0.07, x + 0.07, y, y + h, z - 0.07, z + 0.07); this.b(x - 0.1, x + 0.1, y + h, y + h + 0.04, z - 0.1, z + 0.1); M.drum(x, y + h + 0.04, z, 0.035, 0.08, 0.07, 9, false).drum(x, y + h + 0.11, z, 0.08, 0.02, 0.08, 9); return this; }
  rail(a, b, { h = 0.92, gap = 0.14, ink = W.oak3, cap = W.oak, solid = true, ends = 3 } = {}) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / gap)), P = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t), up = (p, k) => [p[0], p[1] + k, p[2]], f = cap === W.oak ? SURF.wood : SURF.plain;
    for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n); this.baluster(p[0], p[1] + 0.05, p[2], h - 0.09, ink); } this.M.ink(cap, f, 0.03); this.beam(up(a, h), up(b, h), 0.09, 0.07).beam(up(a, 0.05), up(b, 0.05), 0.07, 0.06); if (ends & 1) this.newel(a[0], a[1], a[2], h + 0.08, cap); if (ends & 2) this.newel(b[0], b[1], b[2], h + 0.08, cap);
    if (solid) { const m = Math.max(1, Math.ceil(Math.abs(b[1] - a[1]) / 0.3)); for (let i = 0; i < m; i++) { const p = P(i / m), q = P((i + 1) / m); this.solid(Math.min(p[0], q[0]) - 0.04, Math.max(p[0], q[0]) + 0.04, Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + h, Math.min(p[2], q[2]) - 0.04, Math.max(p[2], q[2]) + 0.04); } } return this;
  }
  /* boards on end from x0 to x1 along a wall that looks along +z, from y0 to y1 or to y1(x) */
  planks(x0, x1, y0, y1, z, ink = W.board2, wide = 0.19, th = 0.04) { const n = Math.max(1, Math.round((x1 - x0) / wide)), f = (v, x) => (typeof v === 'function' ? v(x) : v); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, e = 0.004; this.ink(ink, SURF.wood, 0.14); for (const [q, s] of [[z + th, 1], [z, -1]]) this.Q([a + e, f(y0, a), q], [b - e, f(y0, b), q], [b - e, f(y1, b), q], [a + e, f(y1, a), q], [0, 0, s]); this.Q([a + e, f(y1, a), z], [b - e, f(y1, b), z], [b - e, f(y1, b), z + th], [a + e, f(y1, a), z + th], [0, 1, 0]); this.ink(W.dark, SURF.plain, 0); for (const g of [1, -1]) this.Q([a, f(y0, a), z + th / 2 + g * 0.002], [b, f(y0, b), z + th / 2 + g * 0.002], [b, f(y1, b), z + th / 2 + g * 0.002], [a, f(y1, a), z + th / 2 + g * 0.002], [0, 0, g]); } return this; }
}
