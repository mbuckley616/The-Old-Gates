/* global THREE */
/* The Keep's great hall: what it is built with (Session 3572). One `Stage` holds the drawing, the zone, and the lists the
   light is worked out from. `put(x, y, z, yaw)` says where the next thing stands; everything after it is in that thing's own metres, drawn
   and solid alike. A wall is a plane with holes in it (`wall`), made solid by the same holes (`mass`), so that what is drawn open is open */
import { Mesher, SURF } from './kit.js';

export const INK = { dark: 0x64635f, dark2: 0x54534f, deep: 0x3d3c3a, pale: 0xcfc6b0, pale2: 0xb9af98, oak: 0x4a3120, oak2: 0x3a2617, oak3: 0x5d4029, iron: 0x2b2927, iron2: 0x42403d, crimson: 0x8c1d19, wine: 0x5c1518, gilt: 0xb38d30, brass: 0x9a7630, blue: 0x27365c, green: 0x2c4a34, linen: 0xc9bfa6, paper: 0xd8caa2, wax: 0xe4d8b8, silver: 0x9a9ea6, leather: 0x5a3622, bone: 0xc8bfa8, ash: 0x2a2724 };
const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const mixCol = (a, b, k) => { const p = col(a), q = col(b); return p.map((v, i) => v + (q[i] - v) * k); };
/* the top of a hole over a place across it: { c, hw, y0, hs, rise, pointed } (its middle, half its width, its sill, how high its sides stand, its arch) */
export const topOf = (h, u) => { const k = Math.min(1, Math.abs(u - h.c) / h.hw); return h.y0 + h.hs + (h.rise || 0) * (h.pointed ? 1 - Math.pow(k, 1.7) : Math.sqrt(Math.max(0, 1 - k * k))); };

export class Stage {
  constructor(zone) { this.Z = zone; this.lamps = []; this.panes = []; this.occ = []; this.cards = []; this.glass = []; this.under = []; this.fires = []; this.put(0, 0, 0, 0); this.seed = 3572; }
  open(seed) { this.M = new Mesher(seed); this.M.at(this.x, this.y, this.z, this.yaw); return this.M; }
  rnd() { this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0; return ((this.seed >>> 8) & 0xffff) / 65536; }
  put(x, y, z, yaw = 0) { this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.c = Math.cos(yaw); this.s = Math.sin(yaw); if (this.M) this.M.at(x, y, z, yaw); return this; }
  world(lx, ly, lz) { return [this.x + lx * this.c + lz * this.s, this.y + ly, this.z - lx * this.s + lz * this.c]; }
  ink(h, surf = SURF.plain, jit = 0.06) { this.M.ink(typeof h === 'string' ? INK[h] : h, surf, jit); return this; }
  b(cx, cy, cz, hx, hy, hz, yaw = 0, foot = 0.86, skip = 0) { this.M.box(cx, cy, cz, hx, hy, hz, yaw, foot, skip); return this; }
  d(cx, y0, cz, r0, r1, h, seg = 8, cap = true, foot = 0.85) { this.M.drum(cx, y0, cz, r0, r1, h, seg, cap, foot); return this; }
  /* solid: from y0 to y1, and its top holds whoever comes down on it (unless `bare`) */
  solid(lx, lz, hx, hz, y0, y1, bare) { const [x, , z] = this.world(lx, 0, lz); this.Z.box(x, z, hx, hz, this.yaw, this.y + y0, this.y + y1); if (!bare) this.Z.floor(x, z, hx, hz, this.yaw, this.y + y1); return this; }
  shade(hx, hz, k, s, lx = 0, lz = 0) { const [x, y, z] = this.world(lx, 0, lz); this.under.push({ x, y, z, hx, hz, yaw: this.yaw, k, s }); return this; }
  /* a quad turned so that it faces a point */
  q(a, b, c, d, to, ...k) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], e = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > 1e-6 ? v : w;
    const n = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], t = [to[0] - a[0], to[1] - a[1], to[2] - a[2]];
    if (n[0] * t[0] + n[1] * t[1] + n[2] * t[2] >= 0) this.M.quad(a, b, c, d, ...k); else if (k.length === 4) this.M.quad(b, a, d, c, k[1], k[0], k[3], k[2]); else this.M.quad(b, a, d, c, ...k); return this; }

  /* ---- walls: a plane across x (`axis` 'z') or across z ('x') at `at`, seen from its `face` side (+1 or -1), from u0 to u1 and y0 to y1 (a number, or by u) */
  wall(axis, at, face, u0, u1, y0, y1, holes = [], o = {}) {
    const M = this.M, step = o.step || 1.2, rise = o.rise || 1.25, flip = axis === 'z' ? face < 0 : face > 0, top = typeof y1 === 'function' ? y1 : () => y1, bot = typeof y0 === 'function' ? y0 : () => y0, P = axis === 'z' ? (u, y) => [u, y, at] : (u, y) => [at, y, u];
    const cuts = [u0, u1]; const n = Math.ceil((u1 - u0) / step); for (let i = 1; i < n; i++) cuts.push(u0 + (u1 - u0) * i / n);
    for (const h of holes) for (let i = 0; i <= (h.n || 8); i++) { const u = h.c - h.hw + 2 * h.hw * i / (h.n || 8); if (u > u0 && u < u1) cuts.push(u); }
    cuts.sort((a, b) => a - b); const us = cuts.filter((u, i) => !i || u - cuts[i - 1] > 1e-4);
    const quad = (a, b, a0, a1, b0, b1) => { if (a1 - a0 < 1e-3 && b1 - b0 < 1e-3) return; if (o.tone) o.tone((a0 + a1) / 2, (a + b) / 2); if (flip) M.quad(P(b, b0), P(a, a0), P(a, a1), P(b, b1)); else M.quad(P(a, a0), P(b, b0), P(b, b1), P(a, a1)); };
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1], m = (a + b) / 2, hs = holes.filter((h) => m > h.c - h.hw && m < h.c + h.hw).sort((p, q) => p.y0 - q.y0); let lo = bot;
      const span = (f, g) => {
        const a0 = f(a), b0 = f(b), a1 = Math.max(a0, g(a)), b1 = Math.max(b0, g(b)); if (a1 - a0 < 1e-3 && b1 - b0 < 1e-3) return;
        if (Math.abs(a0 - b0) < 1e-4 && Math.abs(a1 - b1) < 1e-4) { let y = a0; for (let k = Math.floor(a0 / rise) + 1; k * rise < a1 - 0.02; k++) { if (k * rise - y < 0.02) continue; quad(a, b, y, k * rise, y, k * rise); y = k * rise; } quad(a, b, y, a1, y, b1); } else { const r = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0) / rise)); for (let k = 0; k < r; k++) quad(a, b, a0 + (a1 - a0) * k / r, a0 + (a1 - a0) * (k + 1) / r, b0 + (b1 - b0) * k / r, b0 + (b1 - b0) * (k + 1) / r); }
      };
      for (const h of hs) { span(lo, () => h.y0); lo = (u) => topOf(h, u); }
      span(lo, top);
    }
    return this;
  }
  /* the same wall made solid, `thick` behind its face; a hole with a `pane` (metres back) is stopped there */
  mass(axis, at, face, thick, u0, u1, y0, y1, holes = [], occ = true) {
    const Z = this.Z, back = at - face * thick, put = (a, b, c, d, w0, w1, dark) => { if (b - a < 0.01 || d - c < 0.01) return; const m = (w0 + w1) / 2, h = Math.abs(w1 - w0) / 2; if (axis === 'z') Z.box((a + b) / 2, m, (b - a) / 2, h, 0, c, d); else Z.box(m, (a + b) / 2, h, (b - a) / 2, 0, c, d); if (dark) this.occ.push(axis === 'z' ? [a, c, m - h, b, d, m + h] : [m - h, c, a, m + h, d, b]); };
    /* a window's sill is stood on, as far in as its glass */
    for (const h of holes) if (h.pane && h.y0 > y0 + 0.1 && h.c > u0 && h.c < u1) { const m = at - face * h.pane / 2; if (axis === 'z') Z.floor(h.c, m, h.hw, h.pane / 2, 0, h.y0); else Z.floor(m, h.c, h.pane / 2, h.hw, 0, h.y0); }
    const cuts = [u0, u1]; for (const h of holes) for (let i = 0; i <= 6; i++) { const u = h.c - h.hw + 2 * h.hw * i / 6; if (u > u0 && u < u1) cuts.push(u); } cuts.sort((a, b) => a - b); const us = cuts.filter((u, i) => !i || u - cuts[i - 1] > 1e-4);
    for (let i = 0; i < us.length - 1; i++) { const a = us[i], b = us[i + 1], m = (a + b) / 2; let y = y0;
      for (const h of holes.filter((q) => m > q.c - q.hw && m < q.c + q.hw).sort((p, q) => p.y0 - q.y0)) { put(a, b, y, h.y0, at, back, occ); y = Math.min(topOf(h, a), topOf(h, b)); if (h.pane) put(a, b, h.y0, y + 0.3, at - face * h.pane, back, false); }
      put(a, b, y, y1, at, back, occ); }
    return this;
  }
  /* the sides, head and sill of a hole, `depth` back from the wall; drawn in as it goes to `k` of its width (an arrow slit's splay) */
  reveal(axis, at, face, h, depth, o = {}) {
    const n = h.n || 8, k = o.k || 1, ky = o.ky || 1, far = at - face * depth, P = (u, y, w) => { const t = Math.abs(depth) > 0 ? (w - at) / (far - at) : 0, uu = h.c + (u - h.c) * (1 + (k - 1) * t), my = h.y0 + h.hs / 2, yy = my + (y - my) * (1 + (ky - 1) * t); return axis === 'z' ? [uu, yy, w] : [w, yy, uu]; };
    const mid = axis === 'z' ? [h.c, h.y0 + h.hs * 0.5, (at + far) / 2] : [(at + far) / 2, h.y0 + h.hs * 0.5, h.c], W = o.cuts || Math.max(1, Math.round(depth / 1.1));
    for (let j = 0; j < W; j++) { const w0 = at + (far - at) * j / W, w1 = at + (far - at) * (j + 1) / W;
      for (const s of [-1, 1]) { const u = h.c + s * h.hw, r = Math.max(1, Math.round(h.hs / 1.3)); for (let i = 0; i < r; i++) this.q(P(u, h.y0 + h.hs * i / r, w0), P(u, h.y0 + h.hs * i / r, w1), P(u, h.y0 + h.hs * (i + 1) / r, w1), P(u, h.y0 + h.hs * (i + 1) / r, w0), mid); }
      for (let i = 0; i < n; i++) { const a = h.c - h.hw + 2 * h.hw * i / n, b = h.c - h.hw + 2 * h.hw * (i + 1) / n; this.q(P(a, topOf(h, a), w0), P(b, topOf(h, b), w0), P(b, topOf(h, b), w1), P(a, topOf(h, a), w1), mid); if (!o.open && h.sill !== false) this.q(P(a, h.y0, w0), P(b, h.y0, w0), P(b, h.y0, w1), P(a, h.y0, w1), mid); } }
    return this;
  }
  /* a dressed surround standing `proud` of the wall about a hole */
  surround(axis, at, face, h, w = 0.35, proud = 0.12, o = {}) {
    const n = h.n || 8, f = at + face * proud, P = (u, y, t) => (axis === 'z' ? [u, y, t] : [t, y, u]), g = { ...h, hw: h.hw + w, rise: (h.rise || 0) + w * (h.pointed ? 1.35 : 1) }, out = P(h.c, h.y0 + h.hs * 0.5, at + face * 50), far = (u, y) => { const dx = u - h.c, dy = y - (h.y0 + h.hs * 0.5); return P(h.c + dx * 9, h.y0 + h.hs * 0.5 + dy * 9, at); }, y0 = o.foot === undefined ? h.y0 : o.foot;
    const strip = (a, b, c, d) => { this.q(P(...a, f), P(...b, f), P(...c, f), P(...d, f), out); this.q(P(...b, f), P(...c, f), P(...c, at), P(...b, at), far((b[0] + c[0]) / 2, (b[1] + c[1]) / 2)); this.q(P(...a, f), P(...d, f), P(...d, at), P(...a, at), P(h.c, h.y0 + h.hs * 0.5, at)); };
    for (const s of [-1, 1]) { const r = Math.max(1, Math.round((h.y0 + h.hs - y0) / 0.9)); for (let i = 0; i < r; i++) { const a = y0 + (h.y0 + h.hs - y0) * i / r, b = y0 + (h.y0 + h.hs - y0) * (i + 1) / r, ex = i % 2 ? 0 : 0.1; strip([h.c + s * h.hw, a], [h.c + s * (h.hw + w + ex), a], [h.c + s * (h.hw + w + ex), b], [h.c + s * h.hw, b]); } }
    for (let i = 0; i < n; i++) { const e0 = -1 + 2 * i / n, e1 = -1 + 2 * (i + 1) / n, I = (e) => [h.c + e * h.hw, topOf(h, h.c + e * h.hw)], O = (e) => [g.c + e * g.hw, topOf(g, g.c + e * g.hw)]; strip(I(e0), O(e0), O(e1), I(e1)); }
    if (o.key) this.b(...P(h.c, topOf(h, h.c) + w * 0.6, at + face * proud * 0.8), ...(axis === 'z' ? [0.2, w * 0.8, proud] : [proud, w * 0.8, 0.2]), 0, 1);
    return this;
  }
  /* the glass of a window at the back of its reveal, with stone bars before it; what it gives of the day (`day`: how strong) */
  window(axis, at, face, h, depth, o = {}) {
    const far = at - face * depth, n = h.n || 8, k = o.k || 1, ky = o.ky || 1, my = h.y0 + h.hs / 2, P = (u, y) => { const uu = h.c + (u - h.c) * k, yy = my + (y - my) * ky; return axis === 'z' ? [uu, yy, far + face * 0.01] : [far + face * 0.01, yy, uu]; };
    const rows = o.rows || [0, 1], ys = (u, r) => h.y0 + (topOf(h, u) - h.y0) * r;
    const push = (a, b, ra, rb, tint) => this.glass.push({ q: [P(a, ys(a, ra)), P(b, ys(b, ra)), P(b, ys(b, rb)), P(a, ys(a, rb))], uv: [[a, ys(a, ra)], [b, ys(b, ra)], [b, ys(b, rb)], [a, ys(a, rb)]], tint, clear: o.clear });
    for (let i = 0; i < n; i++) { const a = h.c - h.hw + 2 * h.hw * i / n, b = h.c - h.hw + 2 * h.hw * (i + 1) / n; for (let j = 0; j < rows.length - 1; j++) push(a, b, rows[j], rows[j + 1], o.tint ? o.tint(i, j, n, rows.length - 1) : null); }
    if (o.bars) { this.ink('pale2', SURF.plain, 0.05); const f = far + face * 0.1; for (const u of o.bars.u || []) { const t = topOf(h, h.c + u); this.b(...(axis === 'z' ? [h.c + u, (h.y0 + t) / 2, f, 0.09, (t - h.y0) / 2, 0.1] : [f, (h.y0 + t) / 2, h.c + u, 0.1, (t - h.y0) / 2, 0.09]), 0, 1); } for (const y of o.bars.y || []) { let hw = h.hw; if (y > h.y0 + h.hs) hw *= 0.7; this.b(...(axis === 'z' ? [h.c, y, f, hw, 0.08, 0.09] : [f, y, h.c, 0.09, 0.08, hw]), 0, 1); } }
    const area = 2 * h.hw * k * (h.hs + (h.rise || 0) * 0.7) * ky, tall = h.hs + (h.rise || 0) * 0.7, parts = tall > 5 ? 3 : 1;
    for (let i = 0; i < parts; i++) { const y = h.y0 + tall * (i + 0.5) / parts, w = at + face * 0.04; this.panes.push({ x: axis === 'z' ? h.c : w, y, z: axis === 'z' ? w : h.c, nx: axis === 'x' ? face : 0, nz: axis === 'z' ? face : 0, a: Math.max(area, o.area || 0) / parts, i: o.day || 1, r: o.reach }); }
    return this;
  }
  /* a sheet picked out cell by cell (a tapestry, a painting): `paint(u, v)` gives a colour, u across and v up, 0 to 1; hung on +z of where it is put */
  picture(x0, x1, y0, y1, z, nu, nv, paint, fold = 0, surf = SURF.cloth) {
    const M = this.M, X = (i) => x0 + (x1 - x0) * i / nu, Y = (j) => y0 + (y1 - y0) * j / nv, F = (i, j) => z + (fold ? fold * (0.5 + 0.5 * Math.sin(i / nu * 21 + 0.8)) * (0.35 + 0.65 * (1 - j / nv)) : 0);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { M.ink(paint((i + 0.5) / nu, (j + 0.5) / nv), surf, 0.14); M.quad([X(i), Y(j), F(i, j)], [X(i + 1), Y(j), F(i + 1, j)], [X(i + 1), Y(j + 1), F(i + 1, j + 1)], [X(i), Y(j + 1), F(i, j + 1)]); }
    return this;
  }
  /* a bar from a to b, square in section */
  bar(a, b, r, r2 = r) { const M = this.M, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, d = [dx / l, dy / l, dz / l], u0 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let s = [d[1] * u0[2] - d[2] * u0[1], d[2] * u0[0] - d[0] * u0[2], d[0] * u0[1] - d[1] * u0[0]]; const sl = Math.hypot(...s); s = s.map((v) => v / sl); const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const C = (p, e, f, w) => [0, 1, 2].map((i) => p[i] + s[i] * e * w + t[i] * f * w), m = [0, 1, 2].map((i) => (a[i] + b[i]) / 2), E = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const [e, f] = E[i], [g, h] = E[(i + 1) % 4], o = [0, 1, 2].map((q) => m[q] + (s[q] * (e + g) + t[q] * (f + h)) * 9); this.q(C(a, e, f, r), C(b, e, f, r2), C(b, g, h, r2), C(a, g, h, r), o); }
    this.q(...E.map(([e, f]) => C(a, e, f, r)), [0, 1, 2].map((i) => a[i] - d[i])); this.q(...E.map(([e, f]) => C(b, e, f, r2)), [0, 1, 2].map((i) => b[i] + d[i])); return M && this; }

  /* ---- light: a candle's flame (its wax drawn too), and a lamp for the working out */
  candle(lx, y, lz, h = 0.16, r = 0.02, plain) { if (!plain) { this.ink('wax', SURF.plain, 0.05).d(lx, y, lz, r, r * 0.9, h, 5, true, 0.8); } const [X, Y, Z] = this.world(lx, y + h, lz); this.cards.push({ x: X, y: Y, z: Z, w: 0.07, h: 0.15, kind: 1 }); return this; }
  glow(lx, y, lz, w, k, kind = 2) { const [X, Y, Z] = this.world(lx, y, lz); this.cards.push({ x: X, y: Y, z: Z, w, h: w, kind, k }); return this; }
  lamp(lx, y, lz, i, r, c = 1) { const [X, Y, Z] = this.world(lx, y, lz); this.lamps.push({ x: X, y: Y, z: Z, i, r, c }); return this; }
}
export { SURF };
