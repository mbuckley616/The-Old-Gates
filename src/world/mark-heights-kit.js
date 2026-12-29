/* What the three places on the heights share (Session 4013): a camp fire in the snow, ice that has run and set, poles that mark a way */
import { rng, vnoise } from '../core/util.js';
import { SURF } from './kit.js';

export const ICE = [0xa3c6d4, 0xb0d0dc, 0xbfdbe4, 0x97bccc, 0xcfe5ec], SNOW = 0xe9eff6, ROCK = [0x4a4f59, 0x434852, 0x525863, 0x3d424c], WOOD = [0x4a3727, 0x54402d, 0x3f3023], ROPE = 0x9a835c;
const PI2 = Math.PI * 2;

/* a fire by itself in a ring of stones, the snow melted back from it. `out` is what a piece's build hands back */
export function campfire(M, zone, out, x, y, z, { k = 1, dark = 0.5 } = {}) {
  M.at(x, y, z, 0).ink(0x35322f, SURF.stone, 0.12).drum(0, -0.6, 0, 1.25, 1.05, 0.64, 14);
  M.ink(0x5b5a58, SURF.stone, 0.12); for (let i = 0; i < 9; i++) { const a = i / 9 * PI2; M.box(Math.cos(a) * 0.66, 0.12, Math.sin(a) * 0.66, 0.15, 0.13, 0.12, a); }
  M.ink(0x2a1a10, SURF.wood).log(0, 0.18, 0, 0.07, 0.45, 6, 0.5).log(0, 0.22, 0, 0.07, 0.45, 6, 2.1).log(0, 0.26, 0, 0.06, 0.4, 6, 3.6); M.ink(0xff8030, SURF.ember, 0).box(0, 0.12, 0, 0.3, 0.06, 0.3, 0.4, 1);
  zone.circle(x, z, 0.62, y - 1, y + 0.42); out.fires.push({ x, y: y + 0.27, z, r: k }); out.smokes.push({ x, y: y + 1.6, z, k: 1.1 * k, dark }); out.lit.push([x, y + 0.6, z, 1, 0.55, 0.22, 9]);
}
/* a log laid by a fire to sit on, with snow along it */
export function logSeat(M, zone, x, y, z, yaw) { M.at(x, y, z, yaw).ink(WOOD[0], SURF.wood, 0.14).log(0, 0.18, 0, 0.21, 1, 9); M.ink(SNOW, SURF.plain, 0.03).box(0, 0.385, 0, 0.92, 0.03, 0.12); zone.box(x, z, 1, 0.21, yaw, y - 1, y + 0.4); }
/* a roof of poles and hide leant against the wind: open on its own +z side */
export function windbreak(M, zone, x, y, z, yaw, hx = 1.7) {
  M.at(x, y - 0.1, z, yaw).ink(WOOD[1], SURF.wood, 0.1); for (const s of [-1, 1]) M.box(s * hx, 1.02, 0.75, 0.05, 1.02, 0.05).box(s * hx, 0.5, -0.95, 0.05, 0.5, 0.05);
  M.log(0, 2.04, 0.75, 0.05, hx + 0.14, 6);
  const a = [-hx - 0.1, 0, -1.25], b = [hx + 0.1, 0, -1.25], c = [hx + 0.1, 2.12, 0.86], d = [-hx - 0.1, 2.12, 0.86], u = (p, k) => [p[0], p[1] + k, p[2]];
  M.ink(0x6d5c45, SURF.cloth, 0.1).quad(a, b, c, d, 0.7, 0.7, 0.8, 0.8); M.ink(SNOW, SURF.plain, 0.03).quad(u(a, 0.1), u(b, 0.1), u(c, 0.07), u(d, 0.07)).quad(u(d, 0.07), u(c, 0.07), c, d).quad(u(a, 0.1), u(d, 0.07), d, a).quad(u(c, 0.07), u(b, 0.1), b, c);
  const C = Math.cos(yaw), Q = Math.sin(yaw); for (let i = 0; i < 4; i++) { const lz = -1.05 + i * 0.5; zone.box(x + lz * Q, z + lz * C, hx + 0.1, 0.25, yaw, i ? y - 0.1 + (lz + 1.25) * 1.0 - 0.3 : y - 1, y + (lz + 1.25) * 1.0 + 0.3); }
}
/* a pole that marks a way: upright, with a rag, or leaning where the ground under it has crept */
export function pole(M, x, y, z, { lean = [0, 0], rag = 0x8c2f28, h = 2.3, rags = true } = {}) {
  const t = [lean[0] * h, h, lean[1] * h]; M.at(x, y, z, 0).ink(WOOD[2], SURF.wood, 0.12);
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI2, b = (i + 1) / 4 * PI2, r = 0.055; M.quad([Math.cos(b) * r, -0.7, Math.sin(b) * r], [Math.cos(a) * r, -0.7, Math.sin(a) * r], [t[0] + Math.cos(a) * r * 0.7, t[1], t[2] + Math.sin(a) * r * 0.7], [t[0] + Math.cos(b) * r * 0.7, t[1], t[2] + Math.sin(b) * r * 0.7]); }
  if (rags) M.ink(rag, SURF.cloth, 0.08).cloth([t[0] * 0.95, t[1] * 0.95, t[2] * 0.95], [t[0] * 0.95 + 0.5, t[1] * 0.93, t[2] * 0.95 + 0.12], [t[0] * 0.95 + 0.44, t[1] * 0.95 - 0.34, t[2] * 0.95 + 0.15], [t[0] * 0.95, t[1] * 0.95 - 0.36, t[2] * 0.95], 0.5);
}
/* one great icicle of a fall: an upright of ice in flutes, thicker at its foot, white with old snow where it is level at the top. Solid as it is drawn, which is why its flutes are shallow */
export function pillar(M, zone, x, z, r, y0, y1, seed, { cap = true, solid = true, seg = 20, tone = 1, flare = 0.5 } = {}) {
  const R = rng('mark:ice:' + seed), n = Math.max(3, Math.round((y1 - y0) / 3.2)), cut = Array.from({ length: seg }, (_, i) => (i % 2 ? 1.035 : 0.955) + R.range(-0.025, 0.025)), hue = Array.from({ length: seg }, (_, i) => ICE[(vnoise(i * 0.45 + seed, 3.3) * 4.99) | 0]); M.at(x, 0, z, 0);
  const P = (i, j) => { const y = y0 + (y1 - y0) * j / n, a = i / seg * PI2, low = Math.max(0, 1 - (y - y0) / 3) ** 2 * flare, q = r * cut[i % seg] * (1 + 0.035 * (vnoise(a * 2 + seed, y * 0.4) - 0.5)) + low * (y - y0 < 3.1 ? 1 : 0); return [Math.cos(a) * q, j === n ? y1 - 0.12 : y, Math.sin(a) * q]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const k = tone * (0.88 + 0.16 * vnoise(i * 0.4 + seed, j * 0.6) + (i % 2 ? 0.03 : -0.05)); M.ink(hue[i], SURF.plain, 0.05).quad(P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1), k * 0.93, k * 0.93, k * 1.05, k * 1.05); }
  if (cap) {
    M.ink(SNOW, SURF.plain, 0.02); for (let i = 0; i < seg; i++) { const a = P(i, n), b = P(i + 1, n), up = (p, k, y) => [p[0] * k, y, p[2] * k]; M.quad(up(b, 1.02, y1 - 0.16), up(a, 1.02, y1 - 0.16), up(a, 0.97, y1), up(b, 0.97, y1)); M.tri(up(b, 0.97, y1), up(a, 0.97, y1), [0, y1, 0]); }
    for (let i = 0; i < seg; i++) { const a = (i + R() * 0.8) / seg * PI2, l = R.range(0.3, 1.5), q = r * 1.03; spike(M, Math.cos(a) * q, y1 - 0.1, Math.sin(a) * q, l, R.range(0.05, 0.11), R.pick(ICE)); }
  }
  if (solid) zone.circle(x, z, r * 0.99, y0 - 1, y1 - 0.36); if (cap && solid) { const f = zone.floor(x, z, r, r, 0, y1); f.in = (lx, lz) => lx * lx + lz * lz < r * r; }
}
/* an icicle that hangs, in whatever frame the mesher has */
export function spike(M, x, y, z, l, r, hex) { M.ink(hex, SURF.plain, 0.05); for (let i = 0; i < 4; i++) { const a = i / 4 * PI2, b = (i + 1) / 4 * PI2; M.tri([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x, y - l, z], 1.05, 1.05, 0.9); } }
/* a sheet laid over the land as it lies, so high over it: `P(a, b)` gives [x, z, lift], a and b from 0 to 1 */
export function sheet(M, H, na, nb, P, tint) {
  const V = []; for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const [x, z, l] = P(i / na, j / nb); V.push([x, H(x, z) + l, z]); } M.at(0, 0, 0, 0);
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = V[i * (nb + 1) + j], b = V[(i + 1) * (nb + 1) + j], c = V[(i + 1) * (nb + 1) + j + 1], d = V[i * (nb + 1) + j + 1], u = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); tint(M, (i + 0.5) / na, (j + 0.5) / nb); if (u > 0) M.quad(a, b, c, d); else M.quad(a, d, c, b); }
}
