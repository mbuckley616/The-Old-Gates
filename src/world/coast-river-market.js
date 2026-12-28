/* The Gilded Coast, piece 8: the floating market under the palace's two north arches (Session 3725). Thirty-one rafts and boats, lashed
   where they lie (coast-river-raft.js makes each one float), a hop apart. Two sloping gangways come down to it from the quay, at
   x 392 and x 467. A row of seven lies in the first arch, two rows of seven in the second, and one raft at each end goes round
   the pier between. Stalls stand open with nobody at them; the people are piece 22's */
import { SURF as S } from './kit.js';
import { C, G4, Pal } from './coast-palace-draw.js';
import { Float, near } from './coast-river-raft.js';

const { sin, cos, max, PI } = Math;
export const HUES = [0x9a2c24, 0x2f5f78, 0xc98b2b, 0x3d6a5a, 0x7a3a5c, 0xb8562e], LINEN = 0xeadfc4, WOOD = [0x8a6540, 0x7a5636, 0x94704a, 0x6d4c30];
const roll = (n) => { const r = sin(n * 91.7 + 4.1) * 43758.5; return r - Math.floor(r); };

/* ---------------- what a stall is made of; each in its raft's own frame, y from its planks ---------------- */
function planks(B, hx, hz, top, seed) {
  const n = Math.round((hx * 2) / 0.62), w = (hx * 2) / n; for (const i of G4(n)) { B.ink(WOOD[Math.floor(roll(seed + i) * 4)], S.wood, 0.1); const u = -hx + i * w, e = roll(seed + i * 3) * 0.16; B.bx(u + 0.02, u + w - 0.02, top - 0.09, top, -hz + e, hz - roll(seed + i * 5) * 0.16, 'b'); }
  B.ink(0x4d3825, S.wood, 0.05); for (const s of [-0.72, 0, 0.72]) B.bx(-hx + 0.1, hx - 0.1, top - 0.32, top - 0.09, s * hz - 0.12, s * hz + 0.12, 't');
  for (const s of [-1, 1]) for (const i of G4(Math.max(2, Math.round(hx / 1.5)))) { const m = Math.max(2, Math.round(hx / 1.5)), x = -hx + (i + 0.5) * (hx * 2) / m; B.ink(0x5a4229, S.wood, 0.12); B.M.drum(x, -0.62, s * (hz - 0.55), 0.42, 0.42, top + 0.3, 8, false, 0.7); }
  /* fenders of rope along its edges */
  B.ink(0xb59b6b, S.cloth, 0.08); for (const s of [-1, 1]) { B.bx(-hx * 0.9, hx * 0.9, top - 0.3, top - 0.14, s * hz - 0.07, s * hz + 0.07); B.bx(s * hx - 0.07, s * hx + 0.07, top - 0.3, top - 0.14, -hz * 0.9, hz * 0.9); }
}
export function awning(B, x0, x1, z0, z1, y, h, hue, way) {   /* a striped cloth on four poles, lower at the front (`way`: 1 front to +z, -1 to -z) */
  const hF = h - 0.55, zf = way > 0 ? z1 : z0, zb = way > 0 ? z0 : z1; B.ink(0x6b4a2c, S.wood, 0.08); for (const e of [0, 1]) for (const [z, t, i] of [[zf - way * 0.72, hF + 0.16, 0.42], [zb + way * 0.1, h, 0.1]]) { const x = e ? x1 - i : x0 + i; /* the front pair stand in the counter's own corners: apart from it, one was wedged between */ B.M.drum(x, y, z, 0.06, 0.05, t, 5, false); B.post(x, z, 0.09, y, y + t); }
  const n = Math.max(4, Math.round((x1 - x0) / 0.62)), up = [0, 1, 0], P = (i, z, t) => [x0 - 0.15 + ((x1 - x0 + 0.3) * i) / n, y + t, z];
  for (const i of G4(n)) { B.ink(i % 2 ? LINEN : hue, S.cloth, 0.04); const m = (hF + h) / 2 - 0.12, zm = (zf + zb) / 2, f = zf + way * 0.25; B.qn(P(i, f, hF), P(i + 1, f, hF), P(i + 1, zm, m), P(i, zm, m), up); B.qn(P(i, zm, m), P(i + 1, zm, m), P(i + 1, zb, h), P(i, zb, h), up); B.qn(P(i, f, hF), P(i + 1, f, hF), P(i + 1, zm, m), P(i, zm, m), [0, -1, 0], 0.62); B.qn(P(i, zm, m), P(i + 1, zm, m), P(i + 1, zb, h), P(i, zb, h), [0, -1, 0], 0.62);
    const c = P(i + 0.5, f, hF - 0.42); for (const s of [1, -1]) B.qn(P(i, f, hF), P(i + 1, f, hF), P(i + 1, f, hF - 0.26), P(i, f, hF - 0.26), [0, 0, s]), B.qn(P(i, f, hF - 0.26), P(i + 1, f, hF - 0.26), c, null, [0, 0, s]); }
  B.floor(x0, x1, Math.min(z0, z1), Math.max(z0, z1), y + (hF + h) / 2);
}
const box = (B, x, y, z, a, h, b, hex, surf = S.wood) => { B.ink(hex, surf, 0.08).bx(x - a, x + a, y, y + h, z - b, z + b, 'b'); };
export function table(B, x0, x1, z0, z1, y, cloth) {
  B.ink(WOOD[1], S.wood, 0.08).bx(x0, x1, y + 0.8, y + 0.88, z0, z1); for (const x of [x0 + 0.12, x1 - 0.12]) for (const z of [z0 + 0.1, z1 - 0.1]) B.bx(x - 0.05, x + 0.05, y, y + 0.8, z - 0.05, z + 0.05, 'tb');
  if (cloth) { B.ink(cloth, S.cloth, 0.04).bx(x0 - 0.03, x1 + 0.03, y + 0.3, y + 0.9, z0 - 0.03, z1 + 0.03, 'b'); } B.hard(x0, x1, y, y + 0.88, z0, z1); B.floor(x0, x1, z0, z1, y + 0.88);
}
export function crate(B, x, y, z, a, b, fill, n, solid = true) {   /* an open crate, and what is heaped in it */
  B.ink(WOOD[2], S.wood, 0.1); for (const s of [-1, 1]) { B.bx(x - a, x + a, y, y + 0.3, z + s * b - 0.03, z + s * b + 0.03, 'b'); B.bx(x + s * a - 0.03, x + s * a + 0.03, y, y + 0.3, z - b, z + b, 'b'); }
  B.fy = y + 0.2; if (B.fine) for (const i of G4(n)) fill(x + (roll(x * 7 + i * 3.1) - 0.5) * a * 1.5, y + 0.12 + roll(i * 1.7 + z) * 0.14, z + (roll(z * 5 + i * 2.3) - 0.5) * b * 1.5, i, x, z); if (solid) { B.hard(x - a, x + a, y, y + 0.3, z - b, z + b); }
}
/* fish laid side by side in their crate, heads one way */
export const fish = (B) => (x, y, z, i, cx, cz) => { const m = i % 5, r = Math.floor(i / 5), X = cx - 0.32 + m * 0.16, Z = cz - 0.2 + (r % 2) * 0.4, Y = cz * 0 + y * 0 + B.fy + (r > 1 ? 0.06 : 0) + (m % 2) * 0.02, w = 0.075, l = 0.19, up = [0, 1, 0]; B.ink([0x8499a6, 0x9fb0b8, 0xb99a86][(m + r) % 3], S.plain, 0.1); const P = (u, v, h) => [X + u, Y + h, Z + v]; for (const s of [-1, 1]) B.qn(P(0, -l, 0.03), P(s * w, -l * 0.3, 0), P(s * w * 0.7, l * 0.5, 0), P(0, l * 0.8, 0.05), [s * 0.5, 1, 0]), B.qn(P(0, -l, 0.03), P(s * w, -l * 0.3, 0), P(0, l * 0.8, 0.05), P(0, 0, 0.09), [s * 0.4, 1, 0], 1.15); B.qn(P(0, l * 0.7, 0.04), P(0.07, l * 1.25, 0.04), P(-0.07, l * 1.25, 0.04), null, up); };
export const fruit = (B, hexes) => (x, y, z, i) => { B.ink(hexes[i % hexes.length], S.plain, 0.1); B.M.drum(x, y, z, 0.05, 0.1, 0.08, 6, false).drum(x, y + 0.08, z, 0.1, 0.04, 0.08, 6, true); };
export function pot(B, x, y, z, k, hex) { let v = y; B.ink(hex, S.plain, 0.08); for (const [a, b, h] of [[0.16, 0.3, 0.26], [0.3, 0.3, 0.16], [0.3, 0.14, 0.24], [0.14, 0.2, 0.1]]) { B.M.drum(x, v, z, a * k, b * k, h * k, 8, false, 1); v += h * k; } }
export const barrel = (B, x, y, z, solid = true) => { B.ink(WOOD[0], S.wood, 0.1); B.M.drum(x, y, z, 0.3, 0.37, 0.42, 9, false).drum(x, y + 0.42, z, 0.37, 0.3, 0.42, 9, true); B.ink(C.iron); B.M.drum(x, y + 0.12, z, 0.34, 0.35, 0.06, 9, false).drum(x, y + 0.66, z, 0.35, 0.34, 0.06, 9, false); if (solid) { B.post(x, z, 0.36, y, y + 0.84); B.floor(x - 0.26, x + 0.26, z - 0.26, z + 0.26, y + 0.84); } };
export const basket = (B, x, y, z, fill) => { B.ink(0xb08d55, S.thatch, 0.08); B.M.drum(x, y, z, 0.24, 0.33, 0.34, 9, false, 0.9, true); if (B.fine && fill) for (const i of G4(6)) (B.fy = y + 0.26, fill(x + (roll(i + x) - 0.5) * 0.36, y + 0.24, z + (roll(i * 2 + z) - 0.5) * 0.36, i, x + 0.12, z)); };

/* arrows by the dozen, stood feathers up in a jar (Session 3798) */
const arrows = (B, x, y, z) => { B.ink(0x8a5a36, S.plain, 0.06); B.M.drum(x, y, z, 0.12, 0.15, 0.3, 8, false, 1, true); if (B.fine) for (const i of G4(12)) { const a = i * 2.4, r = 0.03 + 0.026 * (i % 4), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; B.ink(0xa98452, S.wood, 0.08).bx(X - 0.008, X + 0.008, y + 0.05, y + 0.72, Z - 0.008, Z + 0.008); B.ink(i % 3 ? 0xe9e4d8 : 0xb23a2a, S.plain, 0.05).bx(X - 0.03, X + 0.03, y + 0.55, y + 0.7, Z - 0.004, Z + 0.004).bx(X - 0.004, X + 0.004, y + 0.55, y + 0.7, Z - 0.03, Z + 0.03); } };

/* the wares: what lies on the counter between x0 and x1 at z, and on the planks beside it */
export const WARES = {
  fish(B, x0, x1, z, y, q) { const n = Math.round((x1 - x0) / 1.05); for (const i of G4(n)) crate(B, x0 + (i + 0.5) * ((x1 - x0) / n), y + 0.9, z, 0.44, 0.42, fish(B), 20, false); barrel(B, x0 - 0.1, y, z + q * 1.35); B.ink(0x6b4a2c, S.wood).bx(x0, x1, y + 2.05, y + 2.1, z - q * 0.7 - 0.03, z - q * 0.7 + 0.03); if (B.fine) for (const i of G4(7)) { const x = x0 + 0.3 + i * ((x1 - x0 - 0.6) / 6); B.ink(0xb0a48e, S.plain, 0.15); B.M.drum(x, y + 1.5, z - q * 0.7, 0.02, 0.09, 0.3, 5, false).drum(x, y + 1.8, z - q * 0.7, 0.09, 0.02, 0.24, 5, false); } },
  cloth(B, x0, x1, z, y, q, seed) { for (const i of G4(9)) { const x = x0 + 0.3 + (i % 5) * ((x1 - x0 - 0.6) / 4.4); B.ink(HUES[(i + seed) % 6], S.cloth, 0.06).bx(x - 0.26, x + 0.26, y + 0.9 + (i > 4 ? 0.2 : 0), y + 1.09 + (i > 4 ? 0.2 : 0), z - 0.42, z + 0.42, 'b'); } for (const i of G4(4)) { const x = x0 + 0.5 + i * ((x1 - x0 - 1) / 3), a = 0.38; B.ink(HUES[(i * 2 + seed + 1) % 6], S.cloth, 0.05); for (const s of [1, -1]) B.qn([x - a, y + 2.2, z - q * 0.8], [x + a, y + 2.2, z - q * 0.8], [x + a, y + 1.0 + roll(i) * 0.3, z - q * 0.8 + 0.1], [x - a, y + 1.0 + roll(i) * 0.3, z - q * 0.8 + 0.1], [0, 0, s]); } B.ink(0x6b4a2c, S.wood).bx(x0, x1, y + 2.18, y + 2.23, z - q * 0.8 - 0.03, z - q * 0.8 + 0.03); },
  pots(B, x0, x1, z, y, q, seed) { for (const i of G4(6)) pot(B, x0 + 0.35 + i * ((x1 - x0 - 0.7) / 5), y + 0.9, z + (i % 2 ? 0.16 : -0.14), 0.55 + roll(i + seed) * 0.35, [0xb0643a, 0xc7a06a, 0x4f7f8a, 0x8c4a2c][i % 4]); for (const i of G4(5)) { const x = x0 + i * 0.72, k = 1 + roll(i * 3 + seed) * 0.4; pot(B, x, y, z + q * 1.25, k, [0xb0643a, 0x9d5a34, 0xc08a58][i % 3]); B.post(x, z + q * 1.25, 0.27 * k, y, y + 0.7 * k); } },
  fruit(B, x0, x1, z, y, q) { const F = [[0xd9862b], [0x9a2c24, 0xb3432c], [0x7d8f35], [0x5a2f4c]], n = Math.round((x1 - x0) / 1.05); for (const i of G4(n)) crate(B, x0 + (i + 0.5) * ((x1 - x0) / n), y + 0.9, z, 0.44, 0.42, fruit(B, F[i % 4]), 16, false); for (const i of G4(3)) basket(B, x0 + 0.3 + i * 0.8, y, z + q * 1.25, fruit(B, F[(i + 1) % 4])); },
  spice(B, x0, x1, z, y, q) { for (const i of G4(10)) { const x = x0 + 0.35 + (i % 5) * ((x1 - x0 - 0.7) / 4), v = z + (i > 4 ? 0.22 : -0.22); B.ink(0xb08d55, S.thatch, 0.06); B.M.drum(x, y + 0.88, v, 0.17, 0.2, 0.14, 8, false); B.ink([0xc9641e, 0xd8a52a, 0x8f2a1c, 0x6e7a34, 0x5b3a22][i % 5], S.plain, 0.05); B.M.drum(x, y + 1.0, v, 0.19, 0.02, 0.2, 8, false); } for (const s of [0, 1]) { const x = x0 + 0.4 + s * 0.8; B.ink(0xcdbb94, S.cloth, 0.05); B.M.drum(x, y, z + q * 1.25, 0.28, 0.34, 0.4, 8, false).drum(x, y + 0.4, z + q * 1.25, 0.34, 0.2, 0.16, 8, true); B.post(x, z + q * 1.25, 0.32, y, y + 0.5); } },
  cook(B, x0, x1, z, y, q) { const x = (x0 + x1) / 2; B.ink(0x55504a, S.stone, 0.06); B.M.drum(x, y + 0.88, z, 0.5, 0.56, 0.24, 10, true); B.ink(0xffffff, S.ember); B.M.drum(x, y + 1.1, z, 0.42, 0.36, 0.05, 9, true); B.ink(C.iron); for (const s of [-1, 1]) B.bx(x + s * 0.5 - 0.03, x + s * 0.5 + 0.03, y + 1.1, y + 1.65, z - 0.03, z + 0.03); B.bx(x - 0.5, x + 0.5, y + 1.6, y + 1.65, z - 0.03, z + 0.03); B.M.drum(x, y + 1.18, z, 0.2, 0.26, 0.24, 8, true); for (const s of [-1, 1]) for (const i of [0, 1, 2]) { B.ink(0xc7a06a, S.plain, 0.08); B.M.drum(x + s * (0.95 + i * 0.26), y + 0.9, z + (i % 2 ? 0.15 : -0.1), 0.12, 0.17, 0.08, 7, false, 1, true); } B.lit.push([430 + x, y + 1.3, -165 + z, 1.0, 0.42, 0.16, 7]); },
  rope(B, x0, x1, z, y, q) { for (const s of [-1, 1]) arrows(B, (x0 + x1) / 2 + s * (x1 - x0 - 1) / 3, y + 0.88, z - q * 0.12); for (const i of G4(4)) { const x = x0 + 0.5 + i * ((x1 - x0 - 1) / 3); B.ink([0xb59b6b, 0x8f7850][i % 2], S.thatch, 0.06); for (const k of G4(3)) B.M.drum(x, y + 0.9 + k * 0.11, z, 0.32 - k * 0.03, 0.32 - k * 0.03, 0.1, 10, true); } B.ink(0x7d7a55, S.thatch, 0.1); for (const i of G4(3)) { const x = x0 + 0.6 + i * 1.3; B.M.drum(x, y, z + q * 1.3, 0.3, 0.16, 0.7, 7, true); B.post(x, z + q * 1.3, 0.28, y, y + 0.7); } },
};
const KINDS = Object.keys(WARES);
/* what the raft of a number sells: the one roll that is drawn and sold by (world/coast-sellers.js; Session 3798) */
export const raftKind = (n) => (n === 21 ? 'pots' : n === 22 ? 'fruit' : KINDS[(n * 3 + Math.floor(n / 7)) % KINDS.length]);

/* a stall raft: planks, a counter with a cloth on it set back to one side, an awning over it, a lamp at its corner */
function stallRaft(kind, seed, way) {
  return (B, F) => {
    const { hx, hz, top: y } = F, hue = HUES[seed % 6], x0 = -hx * 0.62, x1 = hx * 0.62, z = -way * (hz * 0.36); planks(B, hx, hz, y, seed);
    table(B, x0, x1, z - 0.5, z + 0.5, y, kind === 'cook' || kind === 'rope' ? 0 : [0x6d2a24, 0x36505e, 0x76603a][seed % 3]); WARES[kind](B, x0, x1, z, y, -way, seed);
    awning(B, x0 - 0.35, x1 + 0.35, z - (way > 0 ? hz * 0.52 : 1.15), z + (way > 0 ? 1.15 : hz * 0.52), y, 2.95, hue, way);
    const px = (seed % 2 ? 1 : -1) * (hx - 0.18), pz = way * (hz - 0.35); B.ink(0x6b4a2c, S.wood); B.M.drum(px, y, pz, 0.07, 0.05, 2.7, 5, true); B.post(px, pz, 0.1, y, y + 2.7); B.bx(Math.min(px, px - Math.sign(px) * 0.5), Math.max(px, px - Math.sign(px) * 0.5), y + 2.55, y + 2.62, pz - 0.03, pz + 0.03); B.lamp(px - Math.sign(px) * 0.45, y + 2.15, pz, 0.35, 0.75);
    /* on the open side: a woven rug to stand on, and what is waiting to be put out, at the corners only so that a way is left through */
    if (seed % 2 === 0) { const rz = way * hz * 0.42, a = 1.7, b = 0.8, H = [HUES[(seed + 1) % 6], HUES[(seed + 3) % 6], LINEN]; for (const [k, e] of [0, 0.22, 0.44].entries()) { B.ink(H[k], S.cloth, 0.05); B.qn([-a + e, y + 0.02 + k * 0.006, rz - b + e], [a - e, y + 0.02 + k * 0.006, rz - b + e], [a - e, y + 0.02 + k * 0.006, rz + b - e], [-a + e, y + 0.02 + k * 0.006, rz + b - e], [0, 1, 0]); } }
    const cx = Math.sign(-px) * (hx - 0.75), cz = way * (hz - 0.7); if (seed % 4 === 1) { pot(B, cx, y, cz, 1.2, 0xb0643a); pot(B, cx - Math.sign(cx) * 0.8, y, cz + way * 0.1, 0.9, 0x4f7f8a); B.post(cx, cz, 0.34, y, y + 0.8); B.post(cx - Math.sign(cx) * 0.8, cz + way * 0.1, 0.27, y, y + 0.65); } if (seed % 4 === 2) { basket(B, cx, y, cz, fish(B)); basket(B, cx - Math.sign(cx) * 0.75, y, cz, fruit(B, [0xd9862b])); } if (seed % 4 === 3) { crate(B, cx, y, cz, 0.45, 0.4, fruit(B, [0x7d8f35]), 14); box(B, cx, y, cz - way * 0.95, 0.42, 0.7, 0.42, WOOD[0]); B.hard(cx - 0.42, cx + 0.42, y, y + 0.7, cz - way * 0.95 - 0.42, cz - way * 0.95 + 0.42); B.floor(cx - 0.42, cx + 0.42, cz - way * 0.95 - 0.42, cz - way * 0.95 + 0.42, y + 0.7); }
    if (seed % 3 === 0) barrel(B, -px, y, -pz * 0.4); if (seed % 3 === 1) { box(B, -px + Math.sign(px) * 0.3, y, pz * 0.55, 0.42, 0.55, 0.42, WOOD[2]); B.hard(-px + Math.sign(px) * 0.3 - 0.42, -px + Math.sign(px) * 0.3 + 0.42, y, y + 0.55, pz * 0.55 - 0.42, pz * 0.55 + 0.42); B.floor(-px + Math.sign(px) * 0.3 - 0.42, -px + Math.sign(px) * 0.3 + 0.42, pz * 0.55 - 0.42, pz * 0.55 + 0.42, y + 0.55); }
  };
}
/* the open one in the middle: a table and benches to eat at, round a mast with the market's pennants */
function tableRaft(seed) {
  return (B, F) => {
    const { hx, hz, top: y } = F; planks(B, hx, hz, y, seed); B.ink(0x6b4a2c, S.wood); B.M.drum(0, y, 0, 0.16, 0.09, 7.4, 7, true); B.post(0, 0, 0.18, y, y + 7.4); B.ink(C.gilt); B.M.drum(0, y + 7.4, 0, 0.04, 0.16, 0.16, 6, false).drum(0, y + 7.56, 0, 0.16, 0.02, 0.24, 6, false);
    for (const s of [-1, 1]) { table(B, s * 2.5 - 0.5, s * 2.5 + 0.5, -1.4, 1.4, y, 0); for (const e of [-1, 1]) { const x = s * 2.5 + e * 0.95; B.ink(WOOD[0], S.wood, 0.08).bx(x - 0.17, x + 0.17, y + 0.42, y + 0.48, -1.3, 1.3); for (const z of [-1.1, 1.1]) B.bx(x - 0.12, x + 0.12, y, y + 0.42, z - 0.05, z + 0.05, 'tb'); B.hard(x - 0.17, x + 0.17, y, y + 0.48, -1.3, 1.3); B.floor(x - 0.17, x + 0.17, -1.3, 1.3, y + 0.48); }
      if (B.fine) for (const i of G4(4)) { B.ink([0xc7a06a, 0x9d5a34][i % 2], S.plain, 0.1); B.M.drum(s * 2.5 + (i % 2 ? 0.2 : -0.2), y + 0.88, -1 + i * 0.65, 0.07, 0.09, 0.16, 6, false, 1, true); } }
    /* strings of flags from the mast's head to the four corners, and a lamp on each */
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const P = (t) => [e * (hx - 0.3) * t, y + 6.8 - 4.2 * t - 0.9 * sin(PI * t), f * (hz - 0.3) * t]; B.ink(0x6b4a2c, S.wood); B.M.drum(e * (hx - 0.3), y, f * (hz - 0.3), 0.06, 0.05, 2.65, 5, true); B.post(e * (hx - 0.3), f * (hz - 0.3), 0.09, y, y + 2.65); string(B, P, 9, e * f > 0 ? 0 : 3); const q = P(0.62); B.lamp(q[0], q[1] - 0.5, q[2], 0.35, 0.7); }
  };
}
/* a cord along `P(t)`, with little flags on it */
export function string(B, P, n, h0 = 0, flags = true) { for (const i of G4(n)) { const a = P(i / n), b = P((i + 1) / n), w = 0.018; B.ink(0x5a4a34, S.cloth); B.qn([a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]], [b[2] - a[2], 0, a[0] - b[0]]); B.qn([a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]], [a[2] - b[2], 0, b[0] - a[0]]); if (!flags) continue; const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.42, (a[2] + b[2]) / 2], L = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; B.ink(HUES[(i + h0) % 6], S.cloth, 0.05); for (const s of [1, -1]) B.qn(L(0.22), L(0.78), c, null, [s * (b[2] - a[2]), 0, s * (a[0] - b[0])]); } }

/* a boat, pointed at both ends: ribs, a thwart or two, and what it carries */
export function hull(B, hx, hz, top, hex, load) {
  const N = 9, W = (t) => hx * Math.pow(max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.7), Y = (t) => top + 0.42 + 0.34 * t * t, st = G4(N + 1).map((i) => { const t = -1 + (2 * i) / N; return [W(t) + 0.03, Y(t), t * hz]; });
  for (const i of G4(N)) { const [w0, y0, z0] = st[i], [w1, y1, z1] = st[i + 1]; for (const s of [-1, 1]) { B.ink(hex, S.wood, 0.05); B.qn([s * w0, y0, z0], [s * w1, y1, z1], [s * w1 * 0.72, -0.35, z1 * 0.95], [s * w0 * 0.72, -0.35, z0 * 0.95], [s, 0.1, 0], 1, 1, 0.7, 0.7); B.ink(0x6d4c30, S.wood, 0.08); B.qn([s * (w0 - 0.06), y0, z0], [s * (w1 - 0.06), y1, z1], [s * w1 * 0.8, top, z1 * 0.97], [s * w0 * 0.8, top, z0 * 0.97], [-s, 0.1, 0], 0.8); B.ink(0xd9c69a, S.wood); B.qn([s * w0, y0, z0], [s * w1, y1, z1], [s * max(0, w1 - 0.1), y1 + 0.01, z1], [s * max(0, w0 - 0.1), y0 + 0.01, z0], [0, 1, 0]); } B.ink(WOOD[1], S.wood, 0.1); B.qn([-w0 * 0.82, top, z0 * 0.97], [w0 * 0.82, top, z0 * 0.97], [w1 * 0.82, top, z1 * 0.97], [-w1 * 0.82, top, z1 * 0.97], [0, 1, 0]); }
  for (const t of [-0.45, 0.45]) { B.ink(WOOD[2], S.wood, 0.06).bx(-W(t) + 0.05, W(t) - 0.05, top + 0.28, top + 0.34, t * hz - 0.14, t * hz + 0.14); }
  if (load) load(B, top);
}
const boat = (hex, load) => (B, F) => hull(B, F.hx, F.hz, F.top, hex, load);
const LOADS = [(B, y) => { for (const i of G4(3)) basket(B, 0, y, -0.7 + i * 0.68, i === 1 ? fish(B) : fruit(B, [0x7d8f35])); }, (B, y) => { crate(B, 0, y, 0, 0.42, 0.55, fish(B), 20, false); }, (B, y) => { pot(B, 0, y, 0.4, 0.9, 0xb0643a); pot(B, 0.1, y, -0.35, 0.8, 0xc7a06a); }, null];
/* the long barge: heaped with sacks and casks under a hoop of canvas */
function barge(seed) { return (B, F) => { const { hx, hz, top: y } = F; hull(B, hx, hz, y, [0x3f5f56, 0x7a2f26][seed % 2], null); for (const i of G4(4)) barrel(B, i % 2 ? 0.8 : -0.5, y, hz * 0.42 + (i - 1.5) * 0.7); for (const i of G4(6)) { const x = (i % 2 ? 0.55 : -0.55), z = -hz * 0.55 + Math.floor(i / 2) * 0.75; B.ink(0xcdbb94, S.cloth, 0.08); B.M.drum(x, y, z, 0.42, 0.36, 0.34, 7, true); B.post(x, z, 0.4, y, y + 0.34); }
  const n = 7, P = (i, z) => { const a = PI * (i / n); return [-cos(a) * hx * 0.86, y + 0.4 + sin(a) * 1.75, z]; }; B.ink(LINEN, S.cloth, 0.04); for (const i of G4(n)) for (const s of [1, -1]) B.qn(P(i, -1.3), P(i + 1, -1.3), P(i + 1, 1.5), P(i, 1.5), [-cos(PI * ((i + 0.5) / n)) * s, sin(PI * ((i + 0.5) / n)) * s, 0], s > 0 ? 1 : 0.6); B.floor(-hx * 0.55, hx * 0.55, -1.3, 1.5, y + 1.95); }; }

/* ---------------- where they lie: [x, z, half its width, half its length, turned] ---------------- */
const pts = (hx, hz) => { const o = []; for (const i of G4(10)) { const a = (i / 10) * 2 * PI; o.push([Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), 0.75) * hx, Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), 0.95) * hz]); } return o; };
export function* market(g, zone) {
  const lit = [], fires = [], add = (id, o, draw) => { const F = new Float(g, id, o, draw), c = cos(F.yaw), s = sin(F.yaw); for (const l of F.lit) { const u = l[0] - 430, v = l[2] + 165; lit.push([F.x + u * c + v * s, l[1], F.z - u * s + v * c, ...l.slice(3)]); if (l[3] === 1.0 && l[4] === 0.42) fires.push({ x: F.x + u * c + v * s, y: l[1], z: F.z - u * s + v * c, r: 0.32, zone: 'coast' }); } return F; };
  const J = (i, k) => (roll(i * 5 + k) - 0.5) * k; let n = 0;
  /* the first arch, one row; the second, two, with the open raft in the middle of it */
  for (const [r, z, hz] of [[0, -303, 3.5], [1, -281.2, 4.0], [2, -271.4, 4.0]]) for (const i of G4(7)) {
    yield; const seed = r * 7 + i, x = 430 + (i - 3) * 11.1 + J(seed, 0.6), mid = r === 1 && i === 3, way = r === 1 ? 1 : r === 2 ? -1 : i % 2 ? 1 : -1;
    add('raft-' + n++, { x, z: z + (r ? J(seed + 9, 0.5) : (i % 2 ? 1.2 : -1.2)), yaw: J(seed + 3, 0.09), hx: 4.75 + J(seed + 5, 0.4), hz, top: 0.55 + roll(seed) * 0.16, soft: 0.1 }, mid ? tableRaft(seed) : stallRaft(raftKind(seed), seed, way));
  }
  /* round the ends of the pier between the arches */
  add('raft-' + n++, { x: 399.4, z: -292, hx: 3.6, hz: 5.4, top: 0.6, yaw: 0.05 }, stallRaft(raftKind(21), 21, -1)); add('raft-' + n++, { x: 460.4, z: -292, hx: 3.6, hz: 5.4, top: 0.62, yaw: -0.05 }, stallRaft(raftKind(22), 22, -1));
  yield; /* barges and boats tied about it: these sink most under a foot */
  for (const [k, x, z, yaw] of [[0, 385.6, -282, 0.08], [1, 472.6, -277, Math.PI - 0.1]]) { const F = { x, z, yaw, hx: 1.9, hz: 6.2, top: 0.5, soft: 0.13 }; add('barge-' + k, F, barge(k)); }
  for (const [k, x, z, yaw] of [[0, 388.5, -298.5, 1.2], [1, 383.5, -270, 0.5], [2, 471.5, -291, 0.25], [3, 419.5, -265.7, 1.45], [4, 441.5, -265.7, 1.7], [5, 407.6, -297.1, 1.62], [6, 477, -302, 0.6]]) add('boat-' + k, { x, z, yaw, hx: 0.95, hz: 2.7, top: 0.3, soft: 0.2, deep: 0.5 }, boat([0x2f5f78, 0x9a2c24, 0xc98b2b, 0x3d6a5a, 0xe2d5b4, 0x7a3a5c, 0x2f5f78][k], LOADS[k % 4]));
  return { lit, fires };
}
/* what of the market does not move: the lamps strung from pier to pier, and a plain shape of the whole for far off */
export function strung(B) {
  for (const [z0, z1, xs] of [[-311.4, -294.6, [-15, -5, 5, 15]], [-287.4, -262.6, [-16, -8, 0, 8, 16]]]) for (const [j, x] of xs.entries()) { const e = j % 2 ? 1.6 : -1.6, P = (t) => [x + e * (t * 2 - 1), 8.4 - 2.2 * sin(PI * t), z0 + 165 + (z1 - z0) * t]; string(B, P, 14, j, j % 2 === 0); for (const t of [0.25, 0.5, 0.75]) { const q = P(t); B.lamp(q[0], q[1] - 0.5, q[2], 0.35, 1.45); } }
}
export function plain(B) { let n = 0; for (const [z, hz] of [[-303, 3.5], [-281.2, 4], [-271.4, 4]]) for (const i of G4(7)) { const x = (i - 3) * 11.1; B.ink(WOOD[0], S.wood).bx(x - 4.7, x + 4.7, -0.1, 0.6, z + 165 - hz, z + 165 + hz, 'b'); B.ink(HUES[n++ % 6], S.cloth).bx(x - 3.2, x + 3.2, 3, 3.2, z + 165 - 1.6, z + 165 + 1.6); } }
