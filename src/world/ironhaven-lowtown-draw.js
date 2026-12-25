/* Ironhaven, piece 6: what Low Town's own modules draw with (Session 3546): its colours, a face turned the way it is
   asked to look, an arch cut in a wall, a lantern and a lamp standard. Nothing here is the kit's (`ironhaven-kit.js`,
   frozen), and nothing here is placed: `ironhaven-lowtown-*.js` call it */
import { SURF } from './kit.js';

/* the old town's stone, dark; dressed stone a shade lighter; slate; iron; oak; a lit pane; setts and flags */
export const C = { stone: 0x6b665d, stone2: 0x5e5a53, stone3: 0x767066, dress: 0xa09a8e, dress2: 0x8f897e, dark: 0x302f2e, under: 0x48453f, slate: 0x3a3f47, slate2: 0x343941, lead: 0x5b6068,
  iron: 0x1d1e21, oak: 0x4f3c29, oak2: 0x3d2e20, board: 0x6c573d, lamp: 0xffc070, pane: 0xffd9a0, plaster: 0x8d8a80, lime: 0xa99b7e, crimson: 0x8a1f1c, gold: 0xb08c38, blue: 0x243a5c, green: 0x2f4a36, cream: 0xcfc4a4, ochre: 0xa8772e,
  sett: [0x57534d, 0x504d47, 0x5e5a53], gutter: 0x3b3936, yard: [0x4a453d, 0x444039, 0x514b42], flag: [0x777269, 0x6d6960, 0x807a70], kerb: 0x86878a, straw: 0xb7a05a, sack: 0x9a8a68, apple: 0x9a3a2a, leaf: 0x34461f, tub: 0x5a4632 };

/* a face by its corners, turned to look the way `want` says; and a triangle the same */
export function faces(M) {
  const Q = (a, c, d, e, want, ka = 1, kb = 1, kc = 1, kd = 1) => {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.quad(a, c, d, e, ka, kb, kc, kd); else M.quad(e, d, c, a, kd, kc, kb, ka);
  };
  const T = (a, c, d, want, ka = 1, kb = 1, kc = 1) => { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.tri(a, c, d, ka, kb, kc); else M.tri(c, a, d, kb, ka, kc); };
  return { Q, T };
}

/* A wall with a round-headed arch in it, in the mesher's own frame: the wall runs along x from x0 to x1 in the plane
   z = zc, `th` thick, from `y0` up to `y1`; the opening is `half` either side of `xc`, springs at `ys` and is a half
   round over that (or a flatter arc: `rise`). Drawn: both faces round the opening, the soffit, the jambs' inner
   sides, and a ring of dressed stones proud of the `out` face (+1 or -1 along z). The piers either side, down to
   `y0`, are the wall itself. `n` is how many stones the arch is cut into */
export function archWall(M, o) {
  const { Q } = faces(M), { x0, x1, zc, th, y0, y1, xc, half, ys, out = 1, n = 10, ink = C.stone, ring = C.dress, soffit = C.under, surf = SURF.stone } = o, rise = o.rise || half;
  const R = (half * half + rise * rise) / (2 * rise), cy = ys + rise - R, A = Math.asin(Math.min(1, half / R)), zf = [zc - th / 2, zc + th / 2];
  const P = (a, r = R) => [xc + r * Math.sin(a), cy + r * Math.cos(a)];
  for (const s of [-1, 1]) {
    const z = zc + s * th / 2;
    M.ink(ink, surf, 0.06);
    /* the piers either side of the opening, and the wall over the arch in strips up from the curve */
    if (xc - half > x0 + 1e-3) Q([x0, y0, z], [xc - half, y0, z], [xc - half, y1, z], [x0, y1, z], [0, 0, s], 0.85, 0.85, 1, 1);
    if (x1 > xc + half + 1e-3) Q([xc + half, y0, z], [x1, y0, z], [x1, y1, z], [xc + half, y1, z], [0, 0, s], 0.85, 0.85, 1, 1);
    for (let i = 0; i < n; i++) { const a = P(-A + 2 * A * i / n), b = P(-A + 2 * A * (i + 1) / n); Q([a[0], a[1], z], [b[0], b[1], z], [b[0], y1, z], [a[0], y1, z], [0, 0, s]); }
  }
  /* the soffit and the jambs */
  M.ink(soffit, surf, 0.05);
  for (let i = 0; i < n; i++) { const a = P(-A + 2 * A * i / n), b = P(-A + 2 * A * (i + 1) / n); Q([a[0], a[1], zf[0]], [b[0], b[1], zf[0]], [b[0], b[1], zf[1]], [a[0], a[1], zf[1]], [0, -1, 0], 0.8, 0.8, 0.8, 0.8); }
  for (const e of [-1, 1]) Q([xc + e * half, y0, zf[0]], [xc + e * half, y0, zf[1]], [xc + e * half, ys, zf[1]], [xc + e * half, ys, zf[0]], [-e, 0, 0], 0.75, 0.75, 0.9, 0.9);
  /* the ring of dressed stones, proud of the face that is looked at, and a keystone */
  if (ring !== null) { const z = zc + out * (th / 2 + 0.07), w = o.ringW || 0.42;
    for (let i = 0; i < n; i++) { const a0 = -A + 2 * A * i / n, a1 = -A + 2 * A * (i + 1) / n, a = P(a0), b = P(a1), c = P(a1, R + w), d = P(a0, R + w);
      M.ink(i % 2 ? ring : C.dress2, SURF.plain, 0.04); Q([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z], [0, 0, out]);
      Q([d[0], d[1], z], [c[0], c[1], z], [c[0], c[1], z - out * 0.07], [d[0], d[1], z - out * 0.07], [Math.sin((a0 + a1) / 2), Math.cos((a0 + a1) / 2), 0], 0.85, 0.85, 0.85, 0.85); }
    M.ink(C.dress, SURF.plain, 0.03).box(xc, ys + rise + w * 0.55, z, 0.22, w * 0.75, 0.06); }
}

/* a lantern: an iron cage with lit panes, its top at y */
export function lantern(M, x, y, z, s = 1, fine = true) {
  if (!fine) { M.ink(C.lamp, SURF.window, 0).box(x, y - 0.3 * s, z, 0.2 * s, 0.26 * s, 0.2 * s); return; }
  M.ink(C.iron, SURF.plain, 0.02).box(x, y - 0.03 * s, z, 0.2 * s, 0.03 * s, 0.2 * s).box(x, y - 0.52 * s, z, 0.17 * s, 0.03 * s, 0.17 * s); M.drum(x, y, z, 0.2 * s, 0, 0.2 * s, 4, false);
  M.ink(C.lamp, SURF.window, 0).box(x, y - 0.27 * s, z, 0.14 * s, 0.22 * s, 0.14 * s);
}
/* a lamp standard on the ground at (x, y, z): a stone foot, an iron post with a collar, a cross-arm and a lantern on
   top. `lamps`, where given, is told where its light is; `zone`, where given, makes it solid */
export function standard(M, x, y, z, h, lamps, zone, fine = true) {
  M.ink(C.dress2, SURF.stone, 0.04).box(x, y + 0.2, z, 0.26, 0.3, 0.26);
  M.ink(C.iron, SURF.plain, 0.02).box(x, y + 0.5 + (h - 0.5) / 2, z, 0.055, (h - 0.5) / 2, 0.055);
  if (fine) { M.box(x, y + 0.62, z, 0.1, 0.1, 0.1).box(x, y + h - 0.5, z, 0.34, 0.025, 0.025).box(x, y + h - 0.02, z, 0.12, 0.03, 0.12); }
  lantern(M, x, y + h + 0.62, z, 1.25, fine);
  if (lamps) lamps.push({ x, y: y + h + 0.3, z });
  if (zone) zone.circle(x, z, 0.26, y - 0.5, y + h);
}
/* a lantern hung from a scrolled iron bracket on a wall at (x, y, z), reaching `r` out along (nx, nz) */
export function bracket(M, x, y, z, nx, nz, r, lamps, fine = true, s = 1.2) {
  const { Q } = faces(M), tx = -nz, tz = nx, w = 0.03;
  M.ink(C.iron, SURF.plain, 0.02).box(x + nx * r / 2, y, z + nz * r / 2, Math.abs(nx) * r / 2 + 0.03, 0.03, Math.abs(nz) * r / 2 + 0.03);
  if (fine) { const a = [x, y - 0.6, z], b = [x + nx * r * 0.8, y - 0.04, z + nz * r * 0.8];
    Q([a[0] - tx * w, a[1], a[2] - tz * w], [a[0] + tx * w, a[1], a[2] + tz * w], [b[0] + tx * w, b[1], b[2] + tz * w], [b[0] - tx * w, b[1], b[2] - tz * w], [nx, -1, nz]);
    Q([a[0] - tx * w, a[1], a[2] - tz * w], [a[0] + tx * w, a[1], a[2] + tz * w], [b[0] + tx * w, b[1], b[2] + tz * w], [b[0] - tx * w, b[1], b[2] - tz * w], [-nx, 1, -nz]);
    M.box(x + nx * r, y - 0.12, z + nz * r, 0.015, 0.1, 0.015); }
  lantern(M, x + nx * r, y - 0.2, z + nz * r, s, fine);
  if (lamps) lamps.push({ x: x + nx * r, y: y - 0.5, z: z + nz * r });
}
