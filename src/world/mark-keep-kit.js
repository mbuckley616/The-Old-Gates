/* The Mark, piece 5: what the captains’ keep is drawn with (Session 4027; world/mark-keep.js). The keep is of the houses' own hand: their pens, their stone, their snow (world/mark-kit-mat.js, `Kit` of
   mark-kit-house.js, called and never changed), and here the larger shapes no house has: a tower of any number of sides, a roof of four slopes or eight, a roof as long as a hall, a banner the height
   of a house. Everything is written in the keep's own frame: x to the right as one looks up at it from the water (toward the open sea), z out over the water, y up from the court */
import { M } from './mark-kit-mat.js';
import { SNOW, IRON } from './mark-kit-house.js';

export const lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI, OUT = 61, ROUND = 13, ALL = 63;
export const TONE = [0x565a62, 0x62666d, 0x4e525a, 0x5d5a57], PALE = 0x777b82, DARK = 0x43464d, TAR = 0x3a2b20, OAK = 0x54392a, FRAME = 0x2e221a, SLATE = 0x3b4048;
/* the seven captaincies' colours, a tower to each, and round the ring a shield */
export const SEVEN = [{ c: 0x8f2a1f, q: 0xd2c6a8, sign: 'wave' }, { c: 0x27506e, q: 0xd2c6a8, sign: 'bars' }, { c: 0xb27c2a, q: 0x26282d, sign: 'ring' }, { c: 0x3f5d3a, q: 0xd2c6a8, sign: 'peak' }, { c: 0x2a2d34, q: 0xc08a35, sign: 'star' }, { c: 0xc4b795, q: 0x7e2a20, sign: 'bars' }, { c: 0x5a2638, q: 0xc08a35, sign: 'peak' }];

/* ---- shapes of `n` sides about the frame's middle, `a` metres from it to the middle of a side; side 0 looks along +z ---- */
const corner = (n, i, a) => { const q = (i - 0.5) / n * PI * 2, r = a / Math.cos(PI / n); return [Math.sin(q) * r, Math.cos(q) * r]; };
/* walls from y0 to y1, leaning from a0 to a1 */
export function drum(P, n, a0, a1, y0, y1, k0 = 0.86, k1 = 1, lid = false) {
  for (let i = 0; i < n; i++) { const [ax, az] = corner(n, i, a0), [bx, bz] = corner(n, i + 1, a0), [cx, cz] = corner(n, i + 1, a1), [dx, dz] = corner(n, i, a1);
    if (a1 > 0.01) P.quad(ax, y0, az, bx, y0, bz, cx, y1, cz, dx, y1, dz, k0, k1); else P.tri(ax, y0, az, bx, y0, bz, 0, y1, 0, k0, k1); if (lid) P.tri(dx, y1, dz, cx, y1, cz, 0, y1, 0); }
  return P;
}
/* a band standing out from a wall: its face, and snow lying on its top */
export function course(P, n, a, y, h, out, hex = PALE, snow = true) { P.ink(hex, M.plain, 0.05); drum(P, n, a, a + out, y - h * 0.6, y, 0.55, 0.75); drum(P, n, a + out, a + out, y, y + h, 0.9, 1); P.ink(snow ? SNOW : hex, snow ? M.snow : M.plain, 0.01); drum(P, n, a + out, a, y + h, y + h + (snow ? 0.22 : 0.02), 0.96, 1); }

/* snow on a slope: `LL, LR, UR, UL` its corners seen from outside. It lies from the top down to a ragged edge `cover` of the way, `d` deep, with its lip and its two ends closed */
export function snowOn(P, LL, LR, UR, UL, d, cover, m, r, seed = 0) {
  const at = (u, v) => [0, 1, 2].map((i) => lerp(lerp(LL[i], LR[i], u), lerp(UL[i], UR[i], u), v)), a = LR.map((v, i) => v - LL[i]), b = UL.map((v, i) => v - LL[i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1, up = (p, k) => p.map((v, i) => v + n[i] / l * k);
  const E = []; let v = r(); for (let i = 0; i <= m; i++) { v = lerp(v, r(), 0.75); E.push(Math.max(0, 1 - cover - (v - 0.5) * 0.3)); } P.ink(SNOW, M.snow, 0.015);
  for (let i = 0; i < m; i++) { const u0 = i / m, u1 = (i + 1) / m, e0 = E[i], e1 = E[i + 1], g0 = Math.min(1, e0 + 0.07), g1 = Math.min(1, e1 + 0.07), A = up(at(u0, e0), 0.02), B = up(at(u1, e1), 0.02), C = up(at(u1, g1), d), D = up(at(u0, g0), d); P.quad(...A, ...B, ...C, ...D, 0.86, 0.98).quad(...D, ...C, ...up(at(u1, 1), d), ...up(at(u0, 1), d), 0.98, 1); }
  for (const u of [0, 1]) { const e = Math.min(1, E[u ? m : 0] + 0.07), a = at(u, e), t = at(u, 1); if (u) P.quad(...a, ...t, ...up(t, d), ...up(a, d), 0.88, 0.95); else P.quad(...t, ...a, ...up(a, d), ...up(t, d), 0.88, 0.95); }
}
/* a roof of n slopes: eaves at y, `e` out from the middle, up to a point `h` over them, its lower part laid flatter, with snow and an iron spike */
export function cap(K, n, e, y, h, r, { hex = SLATE, cover = 0.8, spike = 2.4, bell = 0.16, solid = true } = {}) {
  const { b, t } = K, f = 0.72, y1 = y + h * bell * 1.6; b.ink(FRAME, M.grain, 0.03); drum(b, n, e - 0.9, e, y - 0.1, y - 0.12, 0.4, 0.5); drum(b, n, e, e, y - 0.12, y + 0.12, 0.8, 0.9); b.ink(hex, M.shingle, 0.03); drum(b, n, e, e * f, y + 0.12, y1, 0.9, 1); drum(b, n, e * f, 0, y1, y + h, 0.95, 1);
  if (cover > 0) for (let i = 0; i < n; i++) { const P = (a, q, Y) => { const [x, z] = corner(n, q, a); return [x, Y, z]; }, m = Math.max(2, Math.round(e * f * 2 * Math.tan(PI / n) / 1.3)); snowOn(b, P(e * f, i, y1), P(e * f, i + 1, y1), P(0.1, i + 1, y + h - 0.1), P(0.1, i, y + h - 0.1), 0.2, Math.min(1, cover + 0.12), m, r); snowOn(b, P(e, i, y + 0.12), P(e, i + 1, y + 0.12), P(e * f, i + 1, y1 + 0.02), P(e * f, i, y1 + 0.02), 0.2, cover * 0.85, m, r); }
  if (spike) { b.ink(IRON, M.iron).beam(0, y + h - 0.6, 0, 0, y + h + spike, 0, 0.1).box(-0.26, 0.26, y + h + 0.2, y + h + 0.5, -0.26, 0.26, ALL); }
  if (solid) { const R = e / Math.cos(PI / n), hY = (x, z) => { let a = 0; for (let i = 0; i < n; i++) { const q = i / n * PI * 2; a = Math.max(a, x * Math.sin(q) + z * Math.cos(q)); } return a > e ? -1e9 : a > e * f ? lerp(y1, y + 0.12, (a - e * f) / (e * (1 - f))) + 0.2 : lerp(y + h, y1, a / (e * f)) + 0.2; }, x0 = K.fx, z0 = K.fz;
    K.hold(-R, R, -R, R, (x, z) => hY(x - x0, z - z0)); for (let i = 0; i < 7; i++) { const q = (i + 1) / 7, a = e * f * (1 - q) + 0.1; stand(K, n, a, lerp(y1, y + h, i / 7), lerp(y1, y + h, q) - 0.1); } stand(K, n, e * f, y, y1 - 0.1); }
}
/* what is solid of a thing of n sides: a box, or a round post */
export function stand(K, n, a, y0, y1) { if (n === 4) K.hard(-a, a, y0, y1, -a, a); else K.round(0, 0, a * 1.02, y0, y1); }

/* the frame of one side of a thing of four or eight sides that stands at (x, z): z then comes out of the wall */
export function side(K, x, z, turn, out) { const c = [0, 1, 0, -1][turn & 3], s = [1, 0, -1, 0][turn & 3]; return K.at(x + c * out, z + s * out, turn & 3); }

/* a tall narrow light with a pointed head, set `d` back into a wall whose face is the frame's z = 0: only what stands proud of the wall is drawn (a frame of dressed stone round it), so it may be put on any wall */
export function slit(K, x, y, w, h, lit, sl, hex = PALE) {
  const { b, t } = K, q = w / 2, f = 0.2, z = 0.16, yh = y + h - w * 0.9; b.flag = lit ? sl : 0; b.ink(lit ? 0xffa040 : 0x0a0c10, lit ? M.window : M.pane, 0).F(x - q, x + q, y, yh, 0.05).tri(x - q, yh, 0.05, x + q, yh, 0.05, x, y + h, 0.05); b.flag = 0;
  b.ink(hex, M.plain, 0.05).box(x - q - f, x - q, y - 0.1, yh, 0, z, ROUND).box(x + q, x + q + f, y - 0.1, yh, 0, z, ROUND).box(x - q - f - 0.1, x + q + f + 0.1, y - 0.34, y, 0, z + 0.12, OUT); b.beam(x - q - f / 2, yh, z / 2, x, y + h + f * 0.8, z / 2, 0.1, z / 2 + 0.02).beam(x + q + f / 2, yh, z / 2, x, y + h + f * 0.8, z / 2, 0.1, z / 2 + 0.02);
  b.ink(SNOW, M.snow, 0).box(x - q - f - 0.08, x + q + f + 0.08, y, y + 0.09, 0.05, z + 0.11, 29, 0.95); if (w > 0.8) t.ink(IRON, M.iron).F(x - 0.035, x + 0.035, y, y + h - 0.3, 0.09).F(x - q, x + q, y + h * 0.36, y + h * 0.36 + 0.06, 0.09);
}

/* a banner hung down a wall from a pole, `l` long: cloth that moves with the air, a border of its second colour, and its captaincy's sign */
export function banner(K, x, y, w, l, i, z = 0.5) {
  const { b, t } = K, { c, q, sign } = SEVEN[i % 7], h = w / 2, m = Math.max(5, Math.round(l / 1.1)), Y = (v) => y - l * v; t.ink(FRAME, M.grain).beam(x - h - 0.35, y + 0.1, z, x + h + 0.35, y + 0.1, z, 0.09).beam(x - h, y + 0.3, 0, x - h, y + 0.1, z, 0.06).beam(x + h, y + 0.3, 0, x + h, y + 0.1, z, 0.06);
  const strip = (x0, x1, v0, v1, dz, hex) => { b.ink(hex, M.cloth, 0.03); b.flag = v0 > 0.02 ? 1 : 0; b.F(x + x0, x + x1, Y(v1), Y(v0), z + dz, 0.9, 1); b.flag = 0; };
  for (let k = 0; k < m; k++) { const v0 = k / m, v1 = (k + 1) / m; strip(-h, h, v0, v1, 0, c); strip(-h + 0.1, -h + 0.3, v0, v1, 0.05, q); strip(h - 0.3, h - 0.1, v0, v1, 0.05, q); }
  b.ink(c, M.cloth, 0.03); b.flag = 1; for (const s of [-1, 1]) { const A = [x + (s < 0 ? -h : 0), Y(1), z], B = [x + (s < 0 ? 0 : h), Y(1), z], C = [x + s * h, Y(1) - w * 0.45, z]; b.tri(...C, ...B, ...A); }
  const Z = z + 0.06, yc = Y(0.4), u = w * 0.3; b.ink(q, M.cloth, 0); const bar = (ax, ay, bx, by, k = 0.12) => { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * k * w / 2.4, ny = dx / L * k * w / 2.4; b.quad(x + ax - nx, yc + ay - ny, Z, x + bx - nx, yc + by - ny, Z, x + bx + nx, yc + by + ny, Z, x + ax + nx, yc + ay + ny, Z); };
  if (sign === 'wave') for (const d of [-0.8, 0, 0.8]) for (let k = 0; k < 6; k++) { const f = (p) => [lerp(-u, u, p / 6), d * u + Math.sin(p / 6 * PI * 2) * u * 0.28]; bar(...f(k), ...f(k + 1)); }
  else if (sign === 'bars') for (const d of [-1, -0.33, 0.33, 1]) bar(-u, d * u - 0.25 * u, u, d * u + 0.25 * u, 0.14);
  else if (sign === 'ring') for (const R of [1, 0.5]) for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2, e = (k + 1) / 12 * PI * 2; bar(Math.cos(a) * u * R, Math.sin(a) * u * R, Math.cos(e) * u * R, Math.sin(e) * u * R); }
  else if (sign === 'peak') for (const d of [-0.9, 0, 0.9]) { bar(-u, d * u - u * 0.5, 0, d * u + u * 0.5, 0.14); bar(0, d * u + u * 0.5, u, d * u - u * 0.5, 0.14); }
  else for (let k = 0; k < 4; k++) { const a = k / 4 * PI + 0.39; bar(-Math.cos(a) * u, -Math.sin(a) * u, Math.cos(a) * u, Math.sin(a) * u, 0.13); }
  b.flag = 0;
}

/* a roof as long as a hall, its ridge along z at x = xc: eaves `hw` out at y, `rise` up to the ridge, from z0 to z1. Shingle, its underside, carved boards at both ends, snow; and it is stood on */
export function gable(K, { xc, hw, y, rise, z0, z1, over = 1.2, end = 1.1, cover = 0.8, r, boards = true, thick = 0.28, solid = true }) {
  const { b, t } = K, p = rise / hw, E = hw + over, yE = y - over * p, Z0 = z0 - end, Z1 = z1 + end, Y = y + rise, m = Math.round((Z1 - Z0) / 1.6); K.at(xc, 0, 0);
  for (const s of [-1, 1]) { const LL = s > 0 ? [E, yE, Z1] : [-E, yE, Z0], LR = s > 0 ? [E, yE, Z0] : [-E, yE, Z1], UR = [0, Y, LR[2]], UL = [0, Y, LL[2]], dn = (q) => [q[0], q[1] - thick * 1.5, q[2]]; b.ink(SLATE, M.shingle, 0.03).quad(...LL, ...LR, ...UR, ...UL, 0.9, 1); b.ink(FRAME, M.grain, 0.03).quad(...dn(LR), ...dn(LL), ...dn(UL), ...dn(UR), 0.42, 0.5).quad(...dn(LL), ...dn(LR), ...LR, ...LL, 0.8, 0.9);
    const i = 0.15, sh = (q) => [q[0], q[1], q[2] + (q[2] === Z1 ? -i : i)]; if (cover) snowOn(b, sh(LL), sh(LR), sh(UR), sh(UL), 0.3, cover, m, r); }
  if (boards) for (const s of [-1, 1]) for (const [Z, f] of [[Z1, 1], [Z0, -1]]) b.ink(FRAME, M.carved, 0.03).beam(s * (E + 0.1), yE - 0.2, Z + f * 0.06, 0, Y - 0.12, Z + f * 0.06, 0.12, 0.42);
  if (solid) { K.hold(-E, E, Z0, Z1, (x) => Y - Math.abs(x - xc) * p + 0.32); const n = 8; for (let i = 0; i < n; i++) { const q = (hw + over) * (1 - (i + 1) / n) + 0.1; K.hard(-q, q, i ? lerp(yE, Y, i / n) : yE - 0.3, lerp(yE, Y, (i + 1) / n) - 0.05, z0, z1); } }
  return { Y, yE, E };
}
/* the head of a beast, larger than a horse, looking out along z from a ridge's end at (0, y, z): `k` its size */
export function beast(P, y, z, k) {
  P.ink(OAK, M.carved, 0.03); const Q = [[-0.5, -0.8, 0.26], [0.7, 0.2, 0.25], [1.7, 0.75, 0.22], [2.35, 1.5, 0.24], [2.3, 2.3, 0.17], [2.12, 2.95, 0.08]]; for (let i = 0; i < Q.length - 1; i++) P.beam(0, y + Q[i][0] * k, z + Q[i][1] * k, 0, y + Q[i + 1][0] * k, z + Q[i + 1][1] * k, Q[i][2] * k, Q[i][2] * 1.3 * k);
  P.ink(OAK, M.grain, 0.03).beam(0, y + 2.05 * k, z + 1.5 * k, 0, y + 1.75 * k, z + 2.6 * k, 0.13 * k, 0.08 * k); for (const s of [-1, 1]) { P.beam(s * 0.16 * k, y + 2.5 * k, z + 1.4 * k, s * 0.3 * k, y + 3.2 * k, z + 0.6 * k, 0.07 * k).beam(s * 0.3 * k, y + 3.2 * k, z + 0.6 * k, s * 0.34 * k, y + 3.6 * k, z + 0.7 * k, 0.04 * k); P.ink(0xc08a35, M.plain, 0).box(s * 0.25 * k - 0.05 * k, s * 0.25 * k + 0.05 * k, y + 2.4 * k, y + 2.56 * k, z + 1.75 * k, z + 1.95 * k, ALL).ink(OAK, M.grain, 0.03); }
  for (let i = 0; i < 4; i++) P.beam(0, y + (0.4 + i * 0.6) * k, z + (-0.1 + i * 0.32) * k, 0, y + (0.95 + i * 0.6) * k, z + (-0.75 + i * 0.32) * k, 0.05 * k, 0.12 * k);
}
/* a fire drawn: tongues of it, the low ones outside and dark, the tall ones within and bright, each leaning its own way, `R` across and `h` tall from y */
export function flames(P, y, R, h, n = 15) { for (let i = 0; i < n; i++) { const e = i * 2.4, v = i / n, d = R * Math.sqrt(v) * 0.95, c = Math.cos(e), s = Math.sin(e), w = R * lerp(0.42, 0.3, v), l = h * lerp(1, 0.42, v) * (0.82 + 0.3 * ((i * 7) % 5) / 4), x = c * d, z = s * d, tx = x + Math.cos(e * 1.7) * w * 0.8, tz = z + Math.sin(e * 1.7) * w * 0.8; P.ink(v < 0.25 ? 0xffa238 : v < 0.6 ? 0xf0661a : 0xb83408, M.fire, 0.05); for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2, q = (k + 1) / 4 * PI * 2, m = 0.4, A = [x + Math.cos(a) * w * 0.7, y, z + Math.sin(a) * w * 0.7], B = [x + Math.cos(q) * w * 0.7, y, z + Math.sin(q) * w * 0.7], C = [x + Math.cos(q) * w, y + l * m, z + Math.sin(q) * w], D = [x + Math.cos(a) * w, y + l * m, z + Math.sin(a) * w]; P.quad(...B, ...A, ...D, ...C).tri(...C, ...D, tx, y + l, tz); } } return P; }
/* a great iron basket of fire on a stone foot: it warms */
export function basket(K, x, y, z, k = 1) { const { b, t } = K; K.at(x, z, 0); b.ink(TONE[1], M.block, 0.03); drum(b, 8, 1.0 * k, 0.8 * k, y - 0.1, y + 0.9 * k, 0.8, 1, true); b.ink(IRON, M.iron).drum(0, y + 0.9 * k, 0, 0.45 * k, 0.85 * k, 0.8 * k, 10, false); b.ink(0xff6a1c, M.fire, 0.05).drum(0, y + 1.2 * k, 0, 0.6 * k, 0.76 * k, 0.45 * k, 9); flames(b, y + 1.5 * k, 0.55 * k, 1.5 * k);
  K.round(0, 0, 0.95 * k, y - 0.2, y + 1.6 * k); K.lamps.push({ ...K.world(0, y + 2.1 * k, 0), size: 2.6 * k }); K.fires.push({ ...K.world(0, y + 1.7 * k, 0), r: Math.min(1, 0.45 + 0.3 * k) }); }
