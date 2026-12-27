/* global THREE */
/* What the basins are drawn and made solid with (Session 3722). Only `coast-basins*.js` reads this. `Build` is the mesh
   builder with a frame it remembers, so that a thing drawn at a place and a turn is solid there by the same numbers. Its
   `zone` is the region's, or a moving deck's own (world/deck.js), or none */
import { Mesher, SURF } from './kit.js';

export const C = { stone: 0xd2c09a, cope: 0xe2d5b4, dark: 0xa8956f, wet: 0x7d7354, weed: 0x4a5238, pave: 0xcfc09c, wood: 0x7a5a3c, wood2: 0x68492f, grey: 0x8f7f66, dkwood: 0x46331f, tar: 0x2c241c, rope: 0xa08a5e, iron: 0x34322f, sail: 0xe6d9ba, tile: 0xb4623c, leaf: 0x5f7440, leaf2: 0x4c6236, red: 0xa8503a, blue: 0x6f8f98, ochre: 0xc89a4a, green: 0x71876a, white: 0xe9e0ca };
export { SURF };
const P = Math.PI;

export class Build extends Mesher {
  constructor(seed, zone) { super(seed); this.zone = zone || null; this.ox = this.oy = this.oz = this.yaw = 0; this.cs = 1; this.sn = 0; }
  at(x, y, z, yaw = 0) { this.ox = x; this.oy = y; this.oz = z; this.yaw = yaw; this.cs = Math.cos(yaw); this.sn = Math.sin(yaw); return super.at(x, y, z, yaw); }
  /* a place of this frame in the world */
  W(x, z) { return [this.ox + x * this.cs + z * this.sn, this.oz - x * this.sn + z * this.cs]; }
  /* solid, and nothing drawn: a box, and with `top` a floor on it */
  sol(x, y, z, hx, hy, hz, yaw = 0, top = true, soft = false) {
    if (!this.zone) return this; const [a, b] = this.W(x, z), Y = this.oy + y;
    const it = this.zone.box(a, b, hx, hz, this.yaw + yaw, Y - hy, Y + hy - (top ? 0.03 : 0)); if (soft) it.soft = true;
    if (top) this.zone.floor(a, b, hx, hz, this.yaw + yaw, Y + hy, top === 'high'); return this;
  }
  /* a box drawn and solid */
  blk(x, y, z, hx, hy, hz, yaw = 0, top = true, foot = 0.86) { this.box(x, y, z, hx, hy, hz, yaw, foot); return this.sol(x, y, z, hx, hy, hz, yaw, top); }
  floor(x, y, z, hx, hz, yaw = 0, high = false) { if (this.zone) { const [a, b] = this.W(x, z), f = typeof y === 'function' ? (p, q) => this.oy + y(p, q) : this.oy + y; this.zone.floor(a, b, hx, hz, this.yaw + yaw, f, high); } return this; }
  cyl(x, y, z, r0, r1, h, seg = 9, cap = true, top = true, soft = false) { this.drum(x, y, z, r0, r1, h, seg, cap); return this.post(x, y, z, Math.max(r0, r1), h, top, soft); }
  post(x, y, z, r, h, top = false, soft = false) { if (!this.zone) return this; const [a, b] = this.W(x, z), it = this.zone.circle(a, b, r, this.oy + y, this.oy + y + h - 0.03); if (soft) it.soft = true; if (top) this.zone.floor(a, b, r * 0.72, r * 0.72, this.yaw, this.oy + y + h, top === 'high'); return this; }
  /* a rope or a spar from a to b: a thin square bar; `sag` metres of droop */
  rope(a, b, r = 0.025, sag = 0, n = sag ? 7 : 1) {
    let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; this.bar(p, q, r); p = q; } return this;
  }
  bar(a, b, r, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map((v) => v / l); let s = [-u[2], 0, u[0]]; const sl = Math.hypot(s[0], s[2]); s = sl < 0.05 ? [1, 0, 0] : [s[0] / sl, 0, s[2] / sl];
    const v = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], c = (p, i, j, k) => [p[0] + (s[0] * i + v[0] * j) * k, p[1] + (s[1] * i + v[1] * j) * k, p[2] + (s[2] * i + v[2] * j) * k], R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const m = R[i], n = R[(i + 1) % 4], A = c(a, m[0], m[1], r), B = c(a, n[0], n[1], r), D = c(b, n[0], n[1], r2), E = c(b, m[0], m[1], r2); this.quad(B, A, E, D); }
    if (r > 0.06) { this.quad(c(a, -1, -1, r), c(a, 1, -1, r), c(a, 1, 1, r), c(a, -1, 1, r)); this.quad(c(b, 1, -1, r2), c(b, -1, -1, r2), c(b, -1, 1, r2), c(b, 1, 1, r2)); } return this;
  }
  /* a rounded lump: a bush's crown, a sack, a sleeping cat */
  lump(x, y, z, rx, ry, rz, seg = 8, rows = 5, rough = 0, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), G = [];
    for (let j = 0; j <= rows; j++) { const b = -P / 2 + (P * j) / rows, row = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * P * 2, k = 1 + (rough && j && j < rows ? (this.rnd() - 0.5) * 2 * rough : 0), lx = Math.cos(a) * Math.cos(b) * rx * k, lz = Math.sin(a) * Math.cos(b) * rz * k; row.push([x + lx * c + lz * s, y + Math.sin(b) * ry * k, z - lx * s + lz * c]); } G.push(row); }
    for (let j = 0; j < rows; j++) { const a = 0.62 + (0.38 * j) / rows, b = 0.62 + (0.38 * (j + 1)) / rows; for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; if (!j) this.tri(G[0][0], G[1][i], G[1][n], a, b, b); else if (j === rows - 1) this.tri(G[j][n], G[j][i], G[rows][0], a, a, b); else this.quad(G[j][n], G[j][i], G[j + 1][i], G[j + 1][n], a, a, b, b); } } return this;
  }
}
/* a stream of its own for whatever is strewn */
export const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];
