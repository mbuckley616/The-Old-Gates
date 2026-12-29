/* global THREE */
/* The Mark's harbour, its timber: the three jetties, the four long ships that lie at them, and the place that is kept for yours. A long ship is one shape, drawn once, and rides a hand's breadth on the water; what is
   solid of it stands still. Her sail is down and her oars are in: she is home. */
import { SNOW, IRON, TIMBER, cutout, HEAD } from './mark-street-draw.js';
import { M, lerp, QY, QUAY, JETTIES, JH, BERTH, LONG, face, loose, looseMesh, world, WATER } from './mark-harbour-plan.js';

const HL = 13, HW = 2.7, PI = Math.PI, wide = (W) => (t) => W * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.7), 0.8) + 0.06, side = wide(HW), gun = (t) => 1.55 + 3.0 * Math.abs(t) ** 3.4, keel = (t) => -0.95 + 1.6 * Math.abs(t) ** 5;
/* the section: how much of the half width and of the height, from her keel up */
const ROW = [[0, 0], [0.42, 0.16], [0.74, 0.36], [0.93, 0.62], [1, 1]];

export { gun, wide };
/* her own space: her bow to +z. `L`, `W`: half as long, half as wide. `under`: one that goes out (world/mark-ships.js), whose oars, yard and sail are drawn by themselves; `plain`: a fishing boat, with neither
   shields, head nor cloth */
export function hull(b, { cloth, trim, shields }, { L: HL = 13, W: HW = 2.7, under = false, plain = false } = {}) {
  const side = wide(HW), g = HL / 13;
  const n = 22, P = (t, j, s, o = 0) => { const [u, v] = ROW[j]; return [s * Math.max(0.05, u * side(t) - o), lerp(keel(t), gun(t), v), t * HL]; };
  for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, c = a + 2 / n; for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { b.ink(TIMBER[j % 2 ? 3 : 0], M.grain, 0.06); face(b, [P(a, j, s), P(c, j, s), P(c, j + 1, s), P(a, j + 1, s)], [s, -0.3, 0], 0.8 + j * 0.05, 0.85 + j * 0.05); if (j > 0) { b.ink(TIMBER[1], M.grain, 0.06); face(b, [P(a, j, s, 0.09), P(c, j, s, 0.09), P(c, j + 1, s, 0.09), P(a, j + 1, s, 0.09)], [-s, 0.4, 0], 0.7, 0.85); } }
    for (const s of [-1, 1]) { const A = P(a, 4, s), B = P(c, 4, s); b.ink(trim, M.carved, 0.02).beam(A[0], A[1] + 0.02, A[2], B[0], B[1] + 0.02, B[2], 0.09, 0.11); } }
  /* the floor, the benches, the mast's step */
  for (let i = 0; i < 18; i++) { const z = lerp(-9.6, 9.6, (i + 0.5) / 18) * g, h = 0.52, w = side(z / HL) * 0.88; b.ink(TIMBER[i % 2 ? 4 : 1], M.grain, 0.06).box(-w, w, 0.44, h, z - 0.52 * g, z + 0.52 * g, 63 & ~32); }
  for (let i = -4; i <= 4; i++) if (i) { const z = i * 1.75 * g, w = side(z / HL) - 0.12; b.ink(TIMBER[4], M.grain, 0.05).box(-w, w, 0.92, 1.0, z - 0.16, z + 0.16, 63); }
  /* stem and stern: they rise out of the water and curl over, and the one before ends in a head */
  for (const e of [-1, 1]) { let p = [0, keel(0.86) - 0.05, e * HL * 0.86]; const T = [[0, 1.6, 0.975], [0, 3.0, 1.03], [0, 4.4, 1.05], [0, 5.5, 1.03], e > 0 ? [0, 6.1, 1.0] : [0, 6.2, 0.96]]; if (e < 0) T.push([0, 6.3, 0.9], [0, 5.9, 0.865], [0, 5.55, 0.89]); for (const [x, y, z] of T) { const q = [x, y, z * e * HL]; b.ink(TIMBER[3], M.carved, 0.03).beam(...p, ...q, 0.13, 0.3); p = q; } if (e > 0 && !plain) cutout(b, HEAD, 0, 6.05, HL + 0.75, { k: 1.25, dir: -PI / 2, th: 0.13, col: TIMBER[2], edge_: TIMBER[3] }); }
  /* shields along her sides; oars laid in her; the yard down along her middle with the sail rolled round it; a cloth over her after part; snow on what looks up */
  if (!plain) for (const s of [-1, 1]) for (let i = -6; i <= 6; i++) { const z = i * 1.22 * g, t = z / HL, x = s * (side(t) + 0.08), y = gun(t) - 0.12, m = 9, R = 0.46; b.ink(shields[(i + 12) % shields.length], M.grain, 0.03); for (let k = 0; k < m; k++) { const a = k / m * PI * 2, c = (k + 1) / m * PI * 2; face(b, [[x + s * 0.12, y, z], [x, y + Math.sin(a) * R, z + Math.cos(a) * R], [x, y + Math.sin(c) * R, z + Math.cos(c) * R]], [s, 0, 0]); } b.ink(IRON, M.iron).box(x + s * 0.1 - 0.06, x + s * 0.1 + 0.06, y - 0.09, y + 0.09, z - 0.09, z + 0.09, 63); }
  if (!under) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.ink(TIMBER[4], M.grain, 0.08).beam(s * (1.1 + 0.13 * i), 1.06 + 0.05 * (i % 2), -5.5 + i * 0.2, s * (1.0 + 0.12 * i), 1.08 + 0.05 * (i % 2), 4.6 + i * 0.25, 0.045);
  b.ink(TIMBER[0], M.grain).drum(0, 0.4, 0.2, 0.2, 0.13, 11.2, 8); b.ink(trim, M.carved).box(-0.3, 0.3, 10.9, 11.1, -0.1, 0.5, 63); for (const [x, z] of [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.8], [2.4, 1.8]]) b.ink(0x8a7a5e, M.grain).beam(0, 11, 0.2, x, 1.62, z, 0.025); b.ink(0x8a7a5e, M.grain).beam(0, 11, 0.2, 0, 4.6, HL * 1.0, 0.025).beam(0, 11, 0.2, 0, 4.6, -HL * 1.0, 0.025);
  if (!under) roll(b, cloth); if (plain) return b;
  for (let i = 0; i < 3; i++) { const z0 = (-11.2 + i * 1.6) * g, z1 = z0 + 1.6 * g, y = (z) => 2.6 + 0.12 * Math.sin(z * 2), w = (z) => side(z / HL) * 0.98 + 0.1; for (const s of [-1, 1]) { b.ink(cloth[i % 2], M.hide, 0.05); face(b, [[0, y(z0), z0], [0, y(z1), z1], [s * w(z1), gun(z1 / HL) + 0.05, z1], [s * w(z0), gun(z0 / HL) + 0.05, z0]], [s * 0.5, 1, 0]); } }
  return b;
}
/* the yard down along her middle, with the sail rolled round it */
export function roll(b, cloth) {
  for (let i = 0; i < 9; i++) { const a = -6.4 + i * 1.4, k = (z) => 0.22 + 0.13 * Math.cos(z / 6.6 * PI / 2); b.ink(i % 2 ? cloth[0] : cloth[1], M.cloth, 0.04).beam(0.55, 2.35, a, 0.55, 2.35, a + 1.4, k(a + 0.7)); b.ink(0x8a7a5e, M.grain).box(0.55 - 0.4, 0.55 + 0.4, 1.95, 2.75, a - 0.03, a + 0.05, 15); } b.ink(TIMBER[0], M.grain).beam(0.55, 2.35, -7, 0.55, 2.35, 6.9, 0.1); for (const z of [-6, 5.6]) b.beam(0.55, 0.5, z, 0.55, 2.2, z, 0.08);
  return b;
}
export const LOOKS = [{ cloth: [0x7a1c16, 0x1d1f24], trim: TIMBER[4], shields: [0x7a1c16, 0x1f2126, 0x9a8a62] }, { cloth: [0x2a2d33, 0x8f8a78], trim: 0x5a5e66, shields: [0x8f8a78, 0x2a3a48, 0x1f2126] }];

export const ships = [];
export function* fleet(g, S) {
  const { K } = S, geos = LOOKS.slice(0, 1).map((L, i) => looseMesh(g, hull(loose(17 + i), L), 'long' + i)); yield;
  for (const [i, q] of LONG.filter((e) => !e.goes).entries()) {
    const m = i < geos.length ? geos[i] : geos[i % geos.length].clone(); if (i >= geos.length) g.add(m); m.name = 'mark:harbour:long:' + i; const w = world(q.x, 0, q.z); m.position.set(w.x, 0, w.z); m.rotation.order = 'YXZ'; m.rotation.y = WATER + (q.bow > 0 ? 0 : PI); ships.push({ m, i });
    /* solid: her floor, her two sides in five lengths, her ends, her mast */
    for (let k = -3; k <= 3; k++) { const z = k * 3, w1 = side((Math.abs(z) + 0.9) / HL) * 0.9; K.hold(q.x - w1, q.x + w1, q.z + z - 1.55, q.z + z + 1.55, 0.54); K.hard(q.x - w1, q.x + w1, -1, 0.4, q.z + z - 1.5, q.z + z + 1.5); for (const s of [-1, 1]) { const X = q.x + s * side(z / HL); K.hard(X - 0.14, X + 0.14, -1, gun(z / HL) + 0.05, q.z + z - 1.5, q.z + z + 1.5); } }
    for (const e of [-1, 1]) K.hard(q.x - 0.7, q.x + 0.7, -1, 4.4, q.z + e * HL * 0.9 - 1.1, q.z + e * HL * 0.9 + 1.1); K.round(q.x, q.z + 0.2 * q.bow, 0.24, 0, 11);
  }
}
export function ride(t) { for (const { m, i } of ships) { m.position.y = 0.05 * Math.sin(t * 0.8 + i * 1.7); m.rotation.z = 0.012 * Math.sin(t * 0.62 + i * 2.3); m.rotation.x = 0.004 * Math.sin(t * 0.5 + i); } }

/* from the jetty down into a long ship: drawn, and what is stood on of it */
export function plank(b, t, q) {
  const j = JETTIES.reduce((a, c) => (Math.abs(c.x - q.x) < Math.abs(a.x - q.x) ? c : a)), s = Math.sign(q.x - j.x), xa = j.x + s * (JH - 0.15), xb = q.x + s * 0.7, z = q.z - 3.2, Y = (x) => lerp(QY + 0.03, 0.62, (x - xa) / (xb - xa)); b.ink(TIMBER[4], M.grain); const n = 6; for (let i = 0; i < n; i++) { const a = lerp(xa, xb, i / n), c = lerp(xa, xb, (i + 1) / n); face(b, [[a, Y(a), z - 0.5], [c, Y(c), z - 0.5], [c, Y(c), z + 0.5], [a, Y(a), z + 0.5]], [0, 1, 0]); face(b, [[a, Y(a) - 0.09, z - 0.5], [c, Y(c) - 0.09, z - 0.5], [c, Y(c) - 0.09, z + 0.5], [a, Y(a) - 0.09, z + 0.5]], [0, -1, 0]); for (const e of [-0.5, 0.5]) face(b, [[a, Y(a) - 0.09, z + e], [c, Y(c) - 0.09, z + e], [c, Y(c), z + e], [a, Y(a), z + e]], [0, 0, Math.sign(e)]); } for (let i = 1; i < 9; i++) { const x = lerp(xa, xb, i / 9); t.ink(TIMBER[0], M.grain).box(x - 0.04, x + 0.04, Y(x), Y(x) + 0.045, z - 0.46, z + 0.46, 63); } return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), z, Y: (x) => Y(x) + 0.02 };
}
export function jetties(S) {
  const { b, t, K, p, r } = S;
  for (const q of JETTIES) {
    const x0 = q.x - JH, x1 = q.x + JH, z0 = QUAY[0], z1 = q.z, n = Math.round((z1 - z0) / 0.42);
    for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), o = r() * 0.12; p.ink(TIMBER[i % 3 ? 4 : 1], M.grain, 0.1).box(x0 - o, x1 + 0.12 - o, QY - 0.12, QY, i ? a + 0.02 : a + 0.13 /* (from the quay's edge) */, a + (z1 - z0) / n - 0.02, 63); }
    for (const x of [x0 + 0.25, x1 - 0.25]) b.ink(TIMBER[0], M.grain).box(x - 0.14, x + 0.14, QY - 0.46, QY - 0.13, z0, z1, 63);
    K.hold(x0, x1, z0, z1, QY); K.hard(x0, x1, QY - 0.4, QY - 0.08, z0, z1);
    for (let z = z1 - 0.5, i = 0; z > z0 + 2; z -= 5.2, i++) for (const s of [-1, 1]) { const x = q.x + s * (JH + 0.02), h = i % 2 ? 0.05 : 1.0; b.ink(TIMBER[3], M.grain, 0.05).drum(x, -9, z, 0.24, 0.21, 9 + QY + h, 8).ink(SNOW, M.snow, 0).drum(x, QY + h, z, 0.23, 0.08, 0.14, 7); K.round(x, z, 0.24, -14, QY + h); if (!(i % 2)) t.ink(0x9a8a62, M.grain, 0.05).drum(x, QY + 0.35, z, 0.29, 0.29, 0.26, 8); }
    /* cross-timbers under it */ for (let z = z1 - 0.5; z > z0 + 2; z -= 5.2) t.ink(TIMBER[0], M.grain).beam(x0, 0.4, z, x1, QY - 0.4, z, 0.08).beam(x1, 0.4, z, x0, QY - 0.4, z, 0.08);
  }
  /* a plank down into each long ship */
  for (const q of LONG) if (!q.goes) { const l = plank(b, t, q); K.hold(l.x0, l.x1, l.z - 0.5, l.z + 0.5, l.Y); }
  /* yours: two carved posts and a lantern on each, that burn day and night, so that the empty place is seen from the water */
  const y = JETTIES.find((q) => q.yours); for (const z of [y.z - 0.6, BERTH.foot[1] + 3.4]) { const x = y.x - JH + 0.3; b.ink(TIMBER[2], M.carved).box(x - 0.16, x + 0.16, QY, QY + 3.3, z - 0.16, z + 0.16, 63).beam(x, QY + 3.1, z, x + 1.1, QY + 3.1, z, 0.08).ink(IRON, M.iron).box(x + 0.82, x + 1.18, QY + 2.86, QY + 2.94, z - 0.18, z + 0.18, 63).box(x + 0.84, x + 1.16, QY + 2.36, QY + 2.42, z - 0.16, z + 0.16, 63).ink(0xffb050, M.fire).box(x + 0.88, x + 1.12, QY + 2.42, QY + 2.86, z - 0.12, z + 0.12, 15); K.hard(x - 0.16, x + 0.16, QY, QY + 3.3, z - 0.16, z + 0.16); }
}
export const LANTERNS = [JETTIES[1].z - 0.6, BERTH.foot[1] + 3.4].map((z) => [JETTIES[1].x - JH + 1.3, QY + 2.6, z]);
void THREE;
