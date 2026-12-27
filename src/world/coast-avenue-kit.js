/* global THREE */
/* What the Avenue and the Great Court are built with, over the garden terraces' mason (coast-gardens-kit.js; Session 3719):
   a wall with arched openings through it or sunk in it, a rail along any line, and a turned box */
import { SURF } from './kit.js';
import { C, Mason, lathe, look } from './coast-gardens-kit.js';

export class Builder extends Mason {
  /* one face of a wall, up to `y1`, in the plane `ax` = `at` ('x': it looks along x, and runs along z), looking the way of
     `n` (1 or -1). `holes`: { c, w, y0, spring }, round-headed, their sides drawn `deep` into the wall, and with `back` a
     face at the bottom of them. The face runs from a to b */
  face(ax, at, n, a, b, y0, y1, holes, deep, o = {}) {
    const M = o.in || this.s, seg = o.seg || 12, P = (u, y, d = 0) => (ax === 'x' ? [at - n * d, y, u] : [u, y, at - n * d]), N = ax === 'x' ? [n, 0, 0] : [0, 0, n], U = ax === 'x' ? [0, 0, 1] : [1, 0, 0];
    const Q = (u0, u1, v0, v1, k0 = 1) => { if (u1 - u0 > 1e-3 && v1 - v0 > 1e-3) look(M, P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), ...N, k0, 1); }, wall = o.wall || (() => M.ink(C.stone, SURF.slab, 0.04)), trim = () => M.ink(C.light, SURF.plain, 0.04); let u = a;
    for (const h of [...holes].sort((p, q) => p.c - q.c)) {
      const r = h.w / 2, l = h.c - r, e = h.c + r, pt = (k, R = r) => { const t = Math.PI * (1 - k / seg); return [h.c + Math.cos(t) * R, h.spring + Math.sin(t) * R]; };
      wall(); Q(u, l, y0, y1, 0.9); Q(l, e, y0, h.y0); for (let k = 0; k < seg; k++) { const p = pt(k), q = pt(k + 1); look(M, P(p[0], p[1]), P(q[0], q[1]), P(q[0], y1), P(p[0], y1), ...N); }
      trim(); for (const [q, s] of [[l, 1], [e, -1]]) look(M, P(q, h.y0), P(q, h.y0, deep), P(q, h.spring, deep), P(q, h.spring), U[0] * s, 0, U[2] * s, 0.72, 0.85);
      for (let k = 0; k < seg; k++) { const p = pt(k), q = pt(k + 1), m = (k + 0.5) / seg * Math.PI, c = Math.cos(m), s = -Math.sin(m); look(M, P(p[0], p[1]), P(q[0], q[1]), P(q[0], q[1], deep), P(p[0], p[1], deep), U[0] * c, s, U[2] * c, 0.8, 0.7); }
      { const t = h.ring || 0.45, d = -0.12; for (let k = 0; k < seg; k++) { const p = pt(k), q = pt(k + 1), p2 = pt(k, r + t), q2 = pt(k + 1, r + t), m = (k + 0.5) / seg * Math.PI, c = -Math.cos(m), s = Math.sin(m); look(M, P(...p, d), P(...q, d), P(...q2, d), P(...p2, d), ...N); look(M, P(...p2, d), P(...q2, d), P(...q2, 0), P(...p2, 0), U[0] * c, s, U[2] * c, 0.9, 0.9); look(M, P(...p, d), P(...q, d), P(...q, 0), P(...p, 0), -U[0] * c, -s, -U[2] * c, 0.75, 0.75); } }
      if (h.back !== false && o.back) { M.ink(C.dark, SURF.slab, 0.05); look(M, P(l, h.y0, deep), P(e, h.y0, deep), P(e, h.spring, deep), P(l, h.spring, deep), ...N, 0.6, 0.6); for (let k = 0; k < seg; k++) { const p = pt(k), q = pt(k + 1); M.tri(...(ax === 'x') === (n > 0) ? [P(h.c, h.spring, deep), P(q[0], q[1], deep), P(p[0], p[1], deep)] : [P(h.c, h.spring, deep), P(p[0], p[1], deep), P(q[0], q[1], deep)], 0.6, 0.6, 0.6); } M.ink(C.light, SURF.plain); look(M, P(l, h.y0), P(e, h.y0), P(e, h.y0, deep), P(l, h.y0, deep), 0, 1, 0, 0.8, 0.8); }
      u = e;
    }
    wall(); Q(u, b, y0, y1, 0.9); return this;
  }
  /* mouldings laid round a box: a cornice, a string course, a plinth */
  band(x0, x1, z0, z1, y, h, out, hex = C.light) { this.s.ink(hex, SURF.plain, 0.03).box((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, (x1 - x0) / 2 + out, h / 2, (z1 - z0) / 2 + out, 0, 0.75, 2); return this; }
  /* a balustrade from a to b along any line; `y` its foot */
  parapet(ax, az, bx, bz, y) {
    const n = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), ux = (bx - ax) / n, uz = (bz - az) / n, mx = (ax + bx) / 2, mz = (az + bz) / 2, H = 0.92, k = Math.max(1, Math.round(n / 5)), p = n / k, D = this.d.ink(C.light, SURF.plain, 0.04);
    D.box(mx, y + 0.08, mz, n / 2, 0.08, 0.18, yaw, 0.8, 2).box(mx, y + H - 0.08, mz, n / 2, 0.08, 0.2, yaw, 0.85, 2); for (let i = 0; i < k; i++) { const c = Math.floor((p - 0.6) / 0.42); for (let j = 0; j < c; j++) { const t = i * p + 0.3 + (p - 0.6) * (j + 0.5) / c; lathe(D, ax + ux * t, y + 0.14, az + uz * t, [[0.075, 0], [0.05, 0.08], [0.105, 0.26], [0.05, 0.52], [0.08, 0.64]], 5); } }
    this.f.ink(C.dark, SURF.plain, 0.03).box(mx, y + H / 2 - 0.08, mz, n / 2, H / 2 - 0.08, 0.1, yaw, 0.8, 2); this.f.ink(C.light, SURF.plain, 0.03).box(mx, y + H - 0.08, mz, n / 2, 0.08, 0.2, yaw, 0.85, 2);
    for (let i = 0; i <= k; i++) { const x = ax + ux * i * p, z = az + uz * i * p; this.s.ink(C.light, SURF.plain, 0.04).box(x, y + 0.5, z, 0.27, 0.5, 0.27, yaw, 0.85, 2).box(x, y + 1.05, z, 0.32, 0.05, 0.32, yaw); this.zone.circle(x, z, 0.32, y - 0.3, y + 1.1); this.zone.floor(x, z, 0.28, 0.28, yaw, y + 1.1); }
    this.zone.box(mx, mz, n / 2, 0.19, yaw, y - 0.3, y + H); this.zone.floor(mx, mz, n / 2, 0.19, yaw, y + H); return this;
  }
  /* a column on a square foot: turned base and head */
  column(x, y, z, r, h) {
    const S = this.s.ink(C.light, SURF.plain, 0.03); S.box(x, y + r * 0.35, z, r * 1.45, r * 0.35, r * 1.45, 0, 0.8, 2); lathe(S, x, y + r * 0.7, z, [[r * 1.35, 0], [r * 1.38, r * 0.25], [r * 1.05, r * 0.45], [r, r * 0.6], [r * 0.99, h * 0.35], [r * 0.86, h - r * 2.6], [r * 0.95, h - r * 2.5], [r * 0.88, h - r * 2.35], [r * 1.05, h - r * 1.9], [r * 1.4, h - r * 1.25]], 14, 0.85); S.box(x, y + h - r * 0.28, z, r * 1.5, r * 0.28, r * 1.5, 0, 0.8); this.zone.box(x, z, r * 1.45, r * 1.45, 0, y - 0.5, y + r * 0.7); this.zone.circle(x, z, r * 1.05, y, y + h); return this;
  }
}
