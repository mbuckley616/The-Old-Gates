/* Ironhaven, piece 8: what its great buildings are drawn with (Session 3553; only the `ironhaven-garrison*` files call this).
   A FRAME draws into one Mesher and lays what is solid in the zone from the same numbers, so that the two cannot
   disagree: `K.at(x, y, z, yaw)` sets it down in the region (its own x along a front, +z out of it, y up from its floor),
   and `K.in(x, y, z, yaw, fn)` draws a part in a frame of its own inside it. With no zone nothing is solid (the far
   finish), and `K.fine` says which finish is being drawn. */
import { SURF } from './kit.js';
import { tools } from './ironhaven-kingsway-halls.js';
import { PLAN } from './ironhaven.js';

export const C = {
  dark: 0x6f6e6d, dark2: 0x656463, deep: 0x3c3e44, trim: 0xb9b2a0, trim2: 0xa8a191, slate: 0x434a56, slate2: 0x3c424d, iron: 0x202226, oak: 0x46331f, oak2: 0x3a2a1a,
  glass: 0x1c232b, lit: 0x2a2620, lamp: 0xffc070, crimson: 0x8c1d19, gold: 0xc9a040, white: 0xe6e2d6, straw: 0xa88f55, wood: 0x6d5236, wood2: 0x5a432c,
  lime: 0xd2c8b0, lime2: 0xc6bca4, copper: 0x5d9180, copper2: 0x528373, gravel: [0x8f8571, 0x8c826e], sett: [0x5e5f5e, 0x565756], flag: [0x7a7a76, 0x706f6b], hedge: 0x2f4422,
};
export const roll = (a, b = 0, c = 0) => { let h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ Math.imul(c + 13, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2654435761) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/* metres inside the city wall's line, under 0 outside it */
export function insideWall(x, z) {
  const P = PLAN.wall; let b = 1e9, c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [qx, qz] = P[i], dx = qx - ax, dz = qz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    b = Math.min(b, Math.hypot(x - ax - t * dx, z - az - t * dz)); if ((qz > z) !== (az > z) && x < (ax - qx) * (z - qz) / (az - qz) + qx) c = !c;
  }
  return c ? b : -b;
}

export function frame(M, zone, fine) {
  const T = tools(M); let fx = 0, fy = 0, fz = 0, yaw = 0, c = 1, s = 0, seed = 1;
  const K = {
    ...T, M, zone, fine,
    at(x, y, z, a = 0) { fx = x; fy = y; fz = z; yaw = a; c = Math.cos(a); s = Math.sin(a); M.at(x, y, z, a); return K; },
    in(x, y, z, a, fn) { const was = [fx, fy, fz, yaw], [wx, wz] = K.w(x, z); K.at(wx, fy + y, wz, yaw + a); fn(K); K.at(...was); return K; },
    w: (lx, lz) => [fx + lx * c + lz * s, fz - lx * s + lz * c],
    ink(hex, surf = SURF.plain, jit = 0.05) { M.ink(hex, surf, jit); return K; },
    solid(x0, x1, y0, y1, z0, z1) { if (!zone) return; const [x, z] = K.w((x0 + x1) / 2, (z0 + z1) / 2); zone.box(x, z, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, yaw, fy + y0, fy + y1); },
    circle(x, z, r, y0, y1) { if (!zone) return; const [wx, wz] = K.w(x, z); zone.circle(wx, wz, r, fy + y0, fy + y1); },
    /* a floor from x0 to x1 and z0 to z1; `y` a height, or a function of a place in this frame; `keep` says where it holds */
    floor(x0, x1, z0, z1, y, high = false, keep = null) {
      if (!zone) return; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, [x, z] = K.w(mx, mz), oy = fy;
      const f = zone.floor(x, z, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, yaw, typeof y === 'function' ? (a, b) => oy + y(mx + a, mz + b) : oy + y, high); if (keep) f.in = (a, b) => keep(mx + a, mz + b); return f;
    },
    /* a block drawn and solid; with `stand` its top is stood on */
    block(x0, x1, y0, y1, z0, z1, { foot = 0.85, skip = 2, stand = false } = {}) { T.B(x0, x1, y0, y1, z0, z1, foot, skip); K.solid(x0, x1, y0, y1, z0, z1); if (stand) K.floor(x0, x1, z0, z1, y1); return K; },
    /* boxes in steps under a slope that rises evenly from the edge of a rectangle inward, for `rise` over `H` */
    under(x0, x1, z0, z1, y, rise, H, ax, az) { const drop = Math.max(0, rise / H * 0.4 - 0.3); for (const f of [0.1, 0.35, 0.6, 0.85]) { const i = H * f, a = ax ? i : 0, b = az ? i : 0; if (x1 - x0 - 2 * a > 0.1 && z1 - z0 - 2 * b > 0.1) K.solid(x0 + a, x1 - a, y - 0.2, y + rise * f - drop, z0 + b, z1 - b); } },
    /* a ridged roof over a rectangle, ridge along `axis`, its eaves `ov` out; stood on */
    gable(x0, x1, z0, z1, y, rise, axis = 'x', hex = C.slate, end = C.dark, ov = 0.45) {
      const X0 = x0 - (axis === 'z' ? ov : 0), X1 = x1 + (axis === 'z' ? ov : 0), Z0 = z0 - (axis === 'x' ? ov : 0), Z1 = z1 + (axis === 'x' ? ov : 0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = axis === 'x' ? (Z1 - Z0) / 2 : (X1 - X0) / 2;
      M.ink(hex, SURF.slab, 0.12); if (axis === 'x') M.roof(cx, y, cz, (x1 - x0) / 2, H, rise, 0, end); else M.roof(cx, y, cz, (z1 - z0) / 2, H, rise, Math.PI / 2, end);
      K.floor(X0, X1, Z0, Z1, (lx, lz) => y + rise * (1 - Math.abs(axis === 'x' ? lz - cz : lx - cx) / H)); K.under(X0, X1, Z0, Z1, y, rise, H, axis === 'z', axis === 'x');
      if (fine) { M.ink(C.deep, SURF.plain, 0.05); if (axis === 'x') T.B(x0, x1, y + rise - 0.06, y + rise + 0.12, cz - 0.14, cz + 0.14, 1, 2); else T.B(cx - 0.14, cx + 0.14, y + rise - 0.06, y + rise + 0.12, z0, z1, 1, 2); }
    },
    /* a roof that slopes on all four sides (a pyramid over a square, a hip over a long one); stood on */
    hip(x0, x1, z0, z1, y, rise, hex = C.slate, ov = 0.45) {
      const X0 = x0 - ov, X1 = x1 + ov, Z0 = z0 - ov, Z1 = z1 + ov, H = Math.min(X1 - X0, Z1 - Z0) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (X1 - X0) / 2 - H, rz = (Z1 - Z0) / 2 - H, t = y + rise;
      const a = [cx - rx, t, cz - rz], b = [cx + rx, t, cz + rz]; M.ink(hex, SURF.slab, 0.12);
      const f = (p, q, r, u, n) => (Math.hypot(r[0] - u[0], r[2] - u[2]) < 0.01 ? T.T(p, q, r, n) : T.Q(p, q, r, u, n));
      f([X0, y, Z1], [X1, y, Z1], [b[0], t, b[2]], [a[0], t, b[2]], [0, 1, 1]); f([X1, y, Z0], [X0, y, Z0], [a[0], t, a[2]], [b[0], t, a[2]], [0, 1, -1]);
      f([X1, y, Z1], [X1, y, Z0], [b[0], t, a[2]], [b[0], t, b[2]], [1, 1, 0]); f([X0, y, Z0], [X0, y, Z1], [a[0], t, b[2]], [a[0], t, a[2]], [-1, 1, 0]);
      M.ink(C.deep, SURF.plain, 0.05); T.B(X0, X1, y - 0.16, y, Z0, Z1, 0.7, 1);
      K.floor(X0, X1, Z0, Z1, (lx, lz) => y + rise * Math.min(1, Math.min(X1 - lx, lx - X0, Z1 - lz, lz - Z0) / H)); K.under(X0, X1, Z0, Z1, y, rise, H, true, true);
    },
    /* a stepped gable standing on a wall's top, across x in the plane z (its middle), `t` thick */
    crow(xc, hw, y, rise, z, t = 0.55, n = 6, ink = [C.dark, SURF.ruin], cap = C.trim2) {
      const w = hw / n, top = (k) => y + rise * (k + 1) / n + 0.55;
      for (let k = 0; k < n; k++) for (const e of k === n - 1 ? [0] : [-1, 1]) {
        const a = e === 0 ? xc - w : e < 0 ? xc - hw + k * w : xc + hw - (k + 1) * w, b = e === 0 ? xc + w : a + w;
        M.ink(ink[0], ink[1], 0.07); T.B(a, b, y - 0.1, top(k), z - t / 2 - 0.015, z + t / 2 + 0.015, 0.95, 3);   /* a finger proud of the gable's end, whose plane it shared (Session 3885) */
        M.ink(cap, SURF.plain, 0.05); T.B(a - 0.06, b + 0.06, top(k), top(k) + 0.16, z - t / 2 - 0.08, z + t / 2 + 0.08, 1, 0);
        K.solid(a, b, y - 0.1, top(k) + 0.16, z - t / 2, z + t / 2);
      }
      K.floor(xc - hw, xc + hw, z - t / 2, z + t / 2, (lx) => top(Math.min(n - 1, Math.floor((hw - Math.abs(lx - xc)) / w))) + 0.16);
    },
    /* a parapet with merlons round a flat top at y, which is stood on; `gap(x, z)` true leaves it open there */
    crenel(x0, x1, z0, z1, y, { h = 1.0, up = 0.85, w = 1.1, ink = C.dark, t = 0.45, surf = SURF.ruin } = {}) {
      const cap = (a, b, c0, c1, n, along) => {
        M.ink(ink, surf, 0.07); T.B(a, b, y - 0.05, y + h, c0, c1, 1, 2); K.solid(a, b, y - 0.05, y + h, c0, c1); const L = along === 'x' ? b - a : c1 - c0, p = L / n;
        for (let i = 0; i < n; i++) { const m = (i + 0.5) * p; if (along === 'x') T.B(a + m - w / 2, a + m + w / 2, y + h, y + h + up, c0, c1, 1, 2); else T.B(a, b, y + h, y + h + up, c0 + m - w / 2, c0 + m + w / 2, 1, 2); if (along === 'x') K.solid(a + m - w / 2, a + m + w / 2, y + h, y + h + up, c0, c1); else K.solid(a, b, y + h, y + h + up, c0 + m - w / 2, c0 + m + w / 2); }
      };
      const nx = Math.max(2, Math.round((x1 - x0) / (w * 1.9))), nz = Math.max(2, Math.round((z1 - z0) / (w * 1.9)));
      cap(x0, x1, z1 - t, z1, nx, 'x'); cap(x0, x1, z0, z0 + t, nx, 'x'); cap(x0, x0 + t, z0 + t, z1 - t, nz, 'z'); cap(x1 - t, x1, z0 + t, z1 - t, nz, 'z');
      M.ink(C.dark2, SURF.slab, 0.06); T.Q([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0]);
      const on = (u, a, L, n) => { const p = L / n, m = ((u - a) / p) % 1; return Math.abs(m - 0.5) * p < w / 2 ? h + up : h; };
      K.floor(x0, x1, z0, z1, (lx, lz) => (lz > z1 - t || lz < z0 + t ? y + on(lx, x0, x1 - x0, nx) : lx > x1 - t || lx < x0 + t ? y + on(lz, z0 + t, z1 - z0 - 2 * t, nz) : y));
    },
    /* a window on the frame's own plane z = 0, looking +z. `head`: flat, or a pointed arch whose crown is at y + h */
    pane(on) { M.ink(on ? C.lit : C.glass, on ? SURF.window : SURF.plain, 0.02); return K; },
    lancet(x, y, w, h, z, n = 4) {
      const hw = w / 2, hs = Math.max(0.1, h - w * 1.05), at = (u) => hw * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.75)));
      T.Q([x - hw, y, z], [x + hw, y, z], [x + hw, y + hs, z], [x - hw, y + hs, z], [0, 0, 1], 0.9, 0.9, 1, 1);
      for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), ya = y + hs + (h - hs) * i / n, yb = y + hs + (h - hs) * (i + 1) / n; if (b < 0.01) T.T([x - a, ya, z], [x + a, ya, z], [x, yb, z], [0, 0, 1]); else T.Q([x - a, ya, z], [x + a, ya, z], [x + b, yb, z], [x - b, yb, z], [0, 0, 1]); }
    },
    win(x, y, w, h, { head = 'flat', trim = C.trim, lit = roll(seed++, 3) < 0.5, bars = 1, sill = true } = {}) {
      if (!fine) { K.pane(lit); if (head === 'flat') T.Q([x - w / 2, y, 0.05], [x + w / 2, y, 0.05], [x + w / 2, y + h, 0.05], [x - w / 2, y + h, 0.05], [0, 0, 1]); else K.lancet(x, y, w, h, 0.05, 2); return; }
      M.ink(trim, SURF.plain, 0.05);
      if (head === 'flat') { T.B(x - w / 2 - 0.2, x + w / 2 + 0.2, y - 0.05, y + h + 0.26, 0, 0.1, 1, 0); K.pane(lit); T.Q([x - w / 2, y, 0.11], [x + w / 2, y, 0.11], [x + w / 2, y + h, 0.11], [x - w / 2, y + h, 0.11], [0, 0, 1]); }
      else { K.lancet(x, y - 0.1, w + 0.5, h + 0.42, 0.06, 5); K.pane(lit); K.lancet(x, y, w, h, 0.1, 5); }
      M.ink(trim, SURF.plain, 0.05); if (sill) T.B(x - w / 2 - 0.3, x + w / 2 + 0.3, y - 0.24, y - 0.05, 0, 0.26, 1, 0);
      M.ink(C.iron, SURF.plain, 0.02); const q = (a, b, c0, d) => T.Q([a, c0, 0.13], [b, c0, 0.13], [b, d, 0.13], [a, d, 0.13], [0, 0, 1]), hh = head === 'flat' ? h : h - w * 0.25;
      for (let i = 1; i <= bars; i++) { const u = x - w / 2 + w * i / (bars + 1); q(u - 0.03, u + 0.03, y, y + (bars === 1 && head !== 'flat' ? h - 0.05 : hh - (head === 'flat' ? 0 : w * 0.25))); }
      const n = Math.max(1, Math.round(h / 1.1)) - 1; for (let i = 1; i <= n; i++) q(x - w / 2, x + w / 2, y + (head === 'flat' ? h : h - w) * i / (n + 1) - 0.025, y + (head === 'flat' ? h : h - w) * i / (n + 1) + 0.025);
    },
    /* a shut door of oak and iron in a stone frame, on the plane z = 0 */
    door(x, y, w, h, { head = 'flat', trim = C.trim, hex = C.oak } = {}) {
      M.ink(trim, SURF.plain, 0.05); if (head === 'flat') T.B(x - w / 2 - 0.3, x + w / 2 + 0.3, y, y + h + 0.35, 0, 0.12, 0.9, 2); else K.lancet(x, y, w + 0.8, h + 0.55, 0.08, 6);
      M.ink(hex, SURF.wood, 0.1); if (head === 'flat') T.Q([x - w / 2, y, 0.13], [x + w / 2, y, 0.13], [x + w / 2, y + h, 0.13], [x - w / 2, y + h, 0.13], [0, 0, 1], 0.8, 0.8, 1, 1); else K.lancet(x, y, w, h, 0.13, 6);
      if (!fine) return; M.ink(C.iron, SURF.plain, 0.02); const hs = head === 'flat' ? h : h - w * 0.9, q = (a, b, c0, d) => T.Q([a, c0, 0.15], [b, c0, 0.15], [b, d, 0.15], [a, d, 0.15], [0, 0, 1]);
      for (const f of [0.18, 0.55, 0.92]) q(x - w / 2 + 0.05, x + w / 2 - 0.05, y + hs * f - 0.06, y + hs * f + 0.06); if (w > 1.5) { q(x - 0.03, x + 0.03, y, y + h - 0.15); for (const e of [-1, 1]) T.B(x + e * 0.3 - 0.07, x + e * 0.3 + 0.07, y + hs * 0.4, y + hs * 0.4 + 0.16, 0.13, 0.22, 1); }
    },
    /* a chimney stack with its pots, stood on */
    stack(x, z, y0, y1, hx = 0.7, hz = 0.5, ink = C.dark2) {
      M.ink(ink, SURF.ruin, 0.07); T.B(x - hx, x + hx, y0, y1, z - hz, z + hz, 0.9, 3); M.ink(C.trim2, SURF.plain, 0.05); T.B(x - hx - 0.12, x + hx + 0.12, y1, y1 + 0.2, z - hz - 0.12, z + hz + 0.12, 1, 0);
      if (fine) for (const e of [-0.5, 0.5]) { M.ink(0x7d4433, SURF.plain, 0.1); M.drum(x + e * hx, y1 + 0.2, z, 0.17, 0.13, 0.5, 5, false); }
      K.solid(x - hx, x + hx, y0, y1 + 0.2, z - hz, z + hz); K.floor(x - hx - 0.12, x + hx + 0.12, z - hz - 0.12, z + hz + 0.12, y1 + 0.2);
    },
    /* a four-sided point over a square, set square to it; and a round bar between two points of the frame */
    pyr(x, y, z, r, h, r2 = 0) { const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = (i, q, v) => [x + a[i % 4][0] * q, v, z + a[i % 4][1] * q]; for (let i = 0; i < 4; i++) { const n = [[0, 0.2, -1], [1, 0.2, 0], [0, 0.2, 1], [-1, 0.2, 0]][i]; if (r2) T.Q(p(i, r, y), p(i + 1, r, y), p(i + 1, r2, y + h), p(i, r2, y + h), n); else T.T(p(i, r, y), p(i + 1, r, y), [x, y + h, z], n); } T.Q(p(0, r, y), p(1, r, y), p(2, r, y), p(3, r, y), [0, -1, 0], 0.6, 0.6, 0.6, 0.6); },
    tube(a, b, r0, r1, n = 8) { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...v), f = v.map((q) => q / L), u = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [f[2], 0, -f[0]], lu = Math.hypot(...u), e = u.map((q) => q / lu), g = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]], at = (o, r, t) => [0, 1, 2].map((i) => o[i] + (e[i] * Math.cos(t) + g[i] * Math.sin(t)) * r); for (let i = 0; i < n; i++) { const t0 = i / n * 6.28318, t1 = (i + 1) / n * 6.28318, m = at([0, 0, 0], 1, (t0 + t1) / 2); T.Q(at(a, r0, t0), at(a, r0, t1), at(b, r1, t1), at(b, r1, t0), m); T.T(b, at(b, r1, t0), at(b, r1, t1), f); T.T(a, at(a, r0, t0), at(a, r0, t1), f.map((q) => -q)); } },
    /* a lantern: an iron cage about a light */
    lantern(x, y, z, k = 1) { M.ink(C.iron, SURF.plain, 0.02); T.B(x - 0.2 * k, x + 0.2 * k, y - 0.05 * k, y, z - 0.2 * k, z + 0.2 * k, 1); K.pyr(x, y + 0.5 * k, z, 0.23 * k, 0.24 * k); M.ink(C.lamp, SURF.window, 0); T.B(x - 0.15 * k, x + 0.15 * k, y, y + 0.5 * k, z - 0.15 * k, z + 0.15 * k, 1, 3); if (fine) { M.ink(C.iron, SURF.plain, 0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) T.B(x + a * 0.16 * k - 0.025 * k, x + a * 0.16 * k + 0.025 * k, y, y + 0.5 * k, z + b * 0.16 * k - 0.025 * k, z + b * 0.16 * k + 0.025 * k, 1, 3); } },
    /* a flag on a staff, flying along the frame's +x */
    flag(x, y, z, h, w, d) {
      M.ink(C.iron, SURF.plain, 0.03); M.drum(x, y, z, 0.12, 0.06, h, 6, false); M.ink(C.gold, SURF.plain, 0.03); M.drum(x, y + h, z, 0.16, 0, 0.4, 6, false, 1);
      const t = y + h - 0.3, n = fine ? 10 : 2; for (let i = 0; i < n; i++) for (const [a, b, hex] of [[0, 0.14, C.gold], [0.14, 0.86, C.crimson], [0.86, 1, C.gold]]) { const u0 = w * i / n, u1 = w * (i + 1) / n, k0 = i / n, k1 = (i + 1) / n, p = (u, v) => [x + u, t - d * v - u * 0.09 + Math.sin(u / w * 5.2) * 0.05 * d, z + Math.sin(u / w * 7.5 + v * 0.7) * 0.055 * w * Math.min(1, u / w * 2.5)]; M.ink(hex, SURF.cloth, 0.05); M.quad(p(u0, b), p(u1, b), p(u1, a), p(u0, a), 1, 1, 1, 1, k0, k1, k1, k0); M.quad(p(u1, b), p(u0, b), p(u0, a), p(u1, a), 0.85, 0.85, 0.85, 0.85, k1, k0, k0, k1); }
      K.circle(x, z, 0.14, y, y + h);
    },
  };
  return K;
}
export { SURF };
