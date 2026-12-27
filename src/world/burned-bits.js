/* What the burned village and the two houses let into there are both built with (world/burned.js, burned-edna.js, burned-doors.js): its
   colours, a noise that is the same for ever, and a stick of timber. Taken out of burned.js as they were (Session 3790) */
import { SURF } from './kit.js';

export const INK = { char: 0x17130f, coal: 0x0c0a09, ash: 0x6d6a66, ashD: 0x3c3936, stone: 0x5b574f, iron: 0x241f1c, wood: 0x4a3626, raw: 0x40311f, plaster: 0x8d8472 };
const hash = (i, j) => { let v = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; }
/* a stick of timber from a to b in the frame the mesher is in */
export function beam(M, a, b, r, ink) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map((v) => v / l), s = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], ul = Math.hypot(...u), U1 = u.map((v) => v / ul * r), V1 = [t[1] * U1[2] - t[2] * U1[1], t[2] * U1[0] - t[0] * U1[2], t[0] * U1[1] - t[1] * U1[0]];
  const P = (o, i, j) => [o[0] + U1[0] * i + V1[0] * j, o[1] + U1[1] * i + V1[1] * j, o[2] + U1[2] * i + V1[2] * j], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  M.ink(ink, SURF.wood, 0.25); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; M.quad(P(b, ...p), P(b, ...q), P(a, ...q), P(a, ...p)); M.quad(P(a, ...p), P(a, ...q), P(b, ...q), P(b, ...p)); }
  M.quad(P(a, ...c[0]), P(a, ...c[1]), P(a, ...c[2]), P(a, ...c[3])).quad(P(b, ...c[3]), P(b, ...c[2]), P(b, ...c[1]), P(b, ...c[0])); return M;
}
