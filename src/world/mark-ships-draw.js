/* global THREE */
/* What the Mark's ships that go about look like (Session 4049): the harbour's own long ship (`hull`, world/mark-harbour-ships.js) with what moves on her drawn by itself: a square sail on its yard, the same rolled up,
   and her oars; and a small open boat for the fishermen, which is that hull again without its pride. */
import { IRON, TIMBER, cutout, BEASTS, HEAD } from './mark-street-draw.js';
import { M, lerp, face, loose } from './mark-harbour-plan.js';
import { gun, hull, plank, roll, wide } from './mark-harbour-ships.js';

export const FLOOR = 0.52, YARD = 10.6, TUCK = 0.36;   /* her floor and her yard, in metres of her own; and how small a fishing boat is beside her */
export const LOOKS = {
  red: { cloth: [0x7a1c16, 0x1d1f24], trim: TIMBER[4], shields: [0x7a1c16, 0x1f2126, 0x9a8a62] },
  grey: { cloth: [0x8f8a78, 0x2a2d33], trim: 0x5a5e66, shields: [0x8f8a78, 0x2a3a48, 0x1f2126] },
  great: { cloth: [0x17181c, 0x17181c], trim: 0x9a7a34, shields: [0x17181c, 0x9a7a34], sign: 0xc9a24a },
  fisher: { cloth: [0x9b7448, 0x8a6640], trim: TIMBER[4], shields: [] },
};
/* the sail, hung from its yard at nought, bellied toward her bow */
function sail(b, { cloth, sign }, w, h, belly) {
  const n = 9, m = 6, P = (i, j, o = 0) => { const u = -1 + 2 * i / n, v = j / m; return [u * w * (1 - 0.05 * Math.sin(v * Math.PI)), -0.12 - v * h, 0.2 + o + belly * (1 - u * u) * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.06))]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { b.ink(cloth[i % 2], M.cloth, 0.03); const q = (o) => [P(i, j, o), P(i + 1, j, o), P(i + 1, j + 1, o), P(i, j + 1, o)]; face(b, q(0.012), [0, 0, 1], 1 - j * 0.03, 0.97 - j * 0.03); face(b, q(-0.012), [0, 0, -1], 0.94 - j * 0.03, 0.9 - j * 0.03); }
  b.ink(TIMBER[0], M.grain).beam(-w - 0.4, 0, 0.2, w + 0.4, 0, 0.2, 0.1);
  if (sign) cutout(b, BEASTS.whale, 0, -h * 0.62, 0.2 + belly * 0.94, { k: w * 0.52, dir: 0, th: 0.16, col: sign, mat: M.cloth, edge_: sign });
  return b;
}
export function long(kind, L, W) {
  const k = LOOKS[kind], b = hull(loose(31), k, { L, W, under: true });
  if (kind === 'great') { /* a gilded head, and a lantern fore and aft */ cutout(b, HEAD, 0, 6.12, L + 0.8, { k: 1.5, dir: -Math.PI / 2, th: 0.16, col: 0x9a7a34, edge_: TIMBER[3] }); for (const z of [L * 0.8, -L * 0.84]) b.ink(TIMBER[1], M.grain).beam(0, 1.5, z, 0, 5.4, z, 0.07).ink(IRON, M.iron).box(-0.2, 0.2, 5.95, 6.05, z - 0.2, z + 0.2, 63).box(-0.18, 0.18, 5.36, 5.44, z - 0.18, z + 0.18, 63).ink(0xffb050, M.fire).box(-0.13, 0.13, 5.44, 5.95, z - 0.13, z + 0.13, 15); }
  return { hull: b, sail: sail(loose(32), k, kind === 'great' ? 4.9 : 4.2, 7.9, 1.25), roll: roll(loose(33), k.cloth) };
}
export const boat = () => ({ hull: hull(loose(41), LOOKS.fisher, { under: true, plain: true }), sail: sail(loose(42), LOOKS.fisher, 4.6, 8.2, 1.3) });
/* one oar along +x, its pivot at the gunwale: a little of it inboard, the rest over the side with the blade at its end */
export const REACH = 4.3, INBOARD = 1.25;
export const oar = () => { const b = loose(51); b.ink(TIMBER[4], M.grain, 0.03).beam(-INBOARD, 0, 0, REACH - 0.9, 0, 0, 0.045).beam(REACH - 1, 0, 0, REACH, 0, 0, 0.03, 0.13); return b; };
/* the plank down to her from the jetty, in the harbour's frame */
export const gang = (q) => { const b = loose(61), l = plank(b, b, q); return { b, ...l }; };

/* ---------------- what is solid of her ---------------- a floor, two sides in lengths, her ends and her mast, in her own space */
export function solid(body, L, W, k = 1) {
  const side = wide(W), n = Math.round(L / 3.2);
  for (let i = -n; i <= n; i++) { const z = i * (L * 0.79) / n, h = L * 0.4 / n, w = side((Math.abs(z) + h * 0.5) / L) * 0.9; body.floor(0, z * k, w * k, h * k * 1.03, 0, FLOOR * k); body.box(0, z * k, w * k, h * k, 0, -1 * k, 0.4 * k); for (const s of [-1, 1]) body.box(s * side(z / L) * k, z * k, 0.14 * k, h * k, 0, -1 * k, (gun(z / L) + 0.05) * k); }
  for (const e of [-1, 1]) body.box(0, e * L * 0.9 * k, 0.7 * k, 1.1 * k, 0, -1 * k, 4.4 * k); body.circle(0, 0.2 * k, 0.24 * k, 0, 11 * k);
  return (x, z) => { const t = Math.abs(z / k) / L; return t < 1 ? Math.abs(x) - side(t) * k : Math.max(Math.abs(x), 0) + (t - 1) * L * k; };
}
export { gun, wide, lerp };
void THREE;
