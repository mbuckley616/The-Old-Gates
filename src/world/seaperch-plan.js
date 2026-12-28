/* global THREE */
/* The ship on the rock in numbers (Session 3838; world/seaperch.js): her decks, her shape, her colours, and a deck laid and stood on. She lies along z, her bow to the north; heights are
   over her own waterline, which is `Y0` over the sea */
import { SURF } from './kit.js';
import { clamp, lerp } from '../core/util.js';

export const Y0 = 39.4, TOP = 38.2 /* the rock's own top */;
/* her decks and what stands on them, from her own waterline. `hatch` [x, z0, z1] and `trap` [x0, x1, z0, z1]: the two ways down, the second of them from the cabin */
export const P = { L: 14, W: 3.9, waist: 2.2, quarter: 4.75, fore: 3.2, zq: 4.9, zf: -8.6, hold: -0.6, holdZ: [-8, 9.6], keel: -2.1, masts: [[-6.8, 21.5], [1, 25]], tops: [11.4, 12.9], nest: 21.6, helm: 10.6, hatch: [1, -4.4, -0.8], trap: [1.4, 2.5, 5.6, 8.8], gallery: [2.35, 15.5], stairs: 2.7,
  scuppers: [-7.2, -3.4, 0.3, 3.9] };
export const L = P.L, W = P.W;
export const INK = { hull: 0x4a3826, hull2: 0x3f3021, wet: 0x26261e, wale: 0x1f1b17, band: 0x8a6a36, trim: 0x2c4b4d, deck: 0x7d6748, inside: 0x5d4830, dark: 0x2f251b, mast: 0x7b5c39, rope: 0x4a3f2c, sail: 0xd6caa9, sail2: 0xc4b48e, weed: [0x4a4a1c, 0x5c5220, 0x38421f, 0x6a5a26] };

export const half = (z) => { const t = z / L; return (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, 2.5)), 0.72) : 1 - 0.24 * t * t) * W; };
export const deckY = (z) => (z > P.zq ? P.quarter : z < P.zf ? P.fore : P.waist);
export const railY = (z) => deckY(z) + 0.98 + (z < 0 ? 0.7 * Math.pow(-z / L, 4) : 0.12 * Math.pow(z / L, 2));
export const keel = (z) => P.keel + (z < -9 ? 2.3 * Math.pow((-z - 9) / 5, 2) : 0) + (z > 10.5 ? 1.5 * Math.pow((z - 10.5) / 3.5, 1.3) : 0);
/* how far out her side is at a height, and where that is: her bow leans out as it goes up */
export const out = (z, y) => { const k = keel(z), v = clamp((y - k) / (P.waist + 0.9 - k), 0, 1); return half(z) * (v < 0.55 ? 0.12 + 0.88 * Math.pow(v / 0.55, 0.55) : 1) * (1 - 0.028 * Math.max(0, y - 3.1)); };
export const rake = (z, y) => (z < -9.5 ? -1.9 * ((-z - 9.5) / 4.5) * clamp((y + 1.5) / 5, 0, 1.3) : 0);
export const side = (z, y, e, inn = 0) => [e * Math.max(0, out(z, y) - inn), y, z + rake(z, y)];

/* what the parts tell one another: her lamps' places, her table's things, what is only drawn near */
export const SPOTS = {};

/* a deck laid plank by plank between z0 and z1, with holes ([x0, x1, z0, z1]) in it; and, with `under`, what is seen of it from below */
export function planks(M, z0, z1, y, holes, wide = (z) => out(z, y) - 0.1, under = true, ink = INK.deck) {
  const cut = [z0, z1, ...holes.flatMap((h) => [h[2], h[3]])], n = Math.round((z1 - z0) / 0.7); for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n; if (!cut.some((c) => Math.abs(c - z) < 0.2)) cut.push(z); } cut.sort((a, b) => a - b); const pw = 0.29;
  for (let i = 1; i < cut.length; i++) {
    const a = cut[i - 1], c = cut[i]; if (c - a < 1e-4) continue; const m = (a + c) / 2, wa = Math.max(0, wide(a)), wc = Math.max(0, wide(c)), K = Math.ceil(Math.max(wa, wc) / pw), hs = holes.filter((h) => m > h[2] && m < h[3]);
    for (let k = -K; k < K; k++) {
      let parts = [[k * pw, k * pw + pw]]; for (const h of hs) parts = parts.flatMap(([p, q]) => [[p, Math.min(q, h[0])], [Math.max(p, h[1]), q]].filter(([u, v]) => v - u > 1e-3)); const g = Math.abs(Math.sin(k * 12.9898 + Math.floor((m + (k % 3) * 1.4) / 4.2) * 78.2) * 43758.5) % 1, q = 0.74 + 0.26 * g;
      for (const [p, r] of parts) { const f = (x, w) => clamp(x, -w, w), za = rake(a, y), zc = rake(c, y), g1 = 0.018, A = f(p, wa), B = f(r - g1, wa), C = f(r - g1, wc), D = f(p, wc); if (B - A < 0.006 && C - D < 0.006) continue; M.ink(ink, SURF.wood, 0.06).quad([D, y, c + zc], [C, y, c + zc], [B, y, a + za], [A, y, a + za], q, q, q, q); if (under) M.ink(INK.inside, SURF.wood, 0.1).quad([f(p, wa), y - 0.13, a + za], [f(r, wa), y - 0.13, a + za], [f(r, wc), y - 0.13, c + zc], [f(p, wc), y - 0.13, c + zc], q, q, q, q); else M.ink(INK.dark, SURF.plain, 0).quad([D, y - 0.03, c + zc], [f(r, wc), y - 0.03, c + zc], [f(r, wa), y - 0.03, a + za], [A, y - 0.03, a + za]); }
    }
  }
  for (const [x0, x1, a, c] of holes) { M.ink(INK.dark, SURF.wood, 0.05); const yy = y - 0.07; M.box(x0 - 0.03, yy, (a + c) / 2, 0.03, 0.07, (c - a) / 2 + 0.05); M.box(x1 + 0.03, yy, (a + c) / 2, 0.03, 0.07, (c - a) / 2 + 0.05); for (const z of [a - 0.03, c + 0.03]) M.box((x0 + x1) / 2, yy, z, (x1 - x0) / 2, 0.07, 0.03); }
}
/* what is stood on of the same, and what stops a head from under it */
export function stood(B, z0, z1, y, holes, wide, slab = true) {
  const cut = [z0, z1, ...holes.flatMap((h) => [h[2], h[3]])], n = Math.round((z1 - z0) / 0.7); for (let i = 1; i < n; i++) cut.push(z0 + (z1 - z0) * i / n); cut.sort((a, b) => a - b);
  for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], c = cut[i], m = (a + c) / 2; if (c - a < 1e-3) continue; const w = Math.max(wide(a), wide(c)), hs = holes.filter((h) => m > h[2] && m < h[3]), r = rake(m, y); let parts = [[-w, w]]; for (const h of hs) parts = parts.flatMap(([p, q]) => [[p, Math.min(q, h[0])], [Math.max(p, h[1]), q]].filter(([u, v]) => v - u > 0.02)); for (const [p, q] of parts) { B.floor((p + q) / 2, m + r, (q - p) / 2 + 0.02, (c - a) / 2 + 0.02, 0, y); if (slab) B.box((p + q) / 2, m + r, (q - p) / 2, (c - a) / 2 + 0.01, 0, y - 0.13, y).soft = true; } }
}
/* a sheet over a grid, shaded round and not in facets: `at(i, j)` a place, `ink(i, j)` a colour (as numbers) for each cell. Its middle is lifted with `M`'s own height */
const _c = new THREE.Color();
export function sheet(M, n, m, at, ink, surf) {
  const e = M.m.elements, p = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i, j))), N = p.map((r, i) => r.map((_, j) => { const a = p[Math.max(0, i - 1)][j], b = p[Math.min(n, i + 1)][j], c = p[i][Math.max(0, j - 1)], d = p[i][Math.min(m, j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], l = Math.hypot(...q) || 1; return q.map((k) => k / l); }));
  const put = (i, j) => { const q = p[i][j], o = N[i][j]; M.corner(q[0] + e[12], q[1] + e[13], q[2] + e[14], o[0], o[1], o[2], _c.r, _c.g, _c.b, surf); }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { _c.set(ink(i, j)); put(i, j + 1); put(i + 1, j + 1); put(i + 1, j); put(i, j + 1); put(i + 1, j); put(i, j); }
}
