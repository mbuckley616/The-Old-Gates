/* global THREE */
// Where the crew sleep and eat (Session 3953; docs/story/the-crew.md: “Your ship has four bunks”): the hold under her foredeck, four bunks along her sides, a peg and a
// thing of its own by each that is taken, and between them the table at which everybody aboard has a chair. The bunks and the table are hers from the first day, empty; a chair is
// set out for whoever is aboard and for you, and at supper the table is laid. In her own space, like the rooms it stands in (world/ship-below.js).
import { wide } from './ship.js';
import { LF, SKIN, bunk } from './ship-below.js';
import { Mesher, SURF } from './kit.js';

const Y = LF, side = (z) => wide(z, LF) - SKIN - 0.38, WOOD = 0x6b4c2e, DARK = 0x3d2a1a, IRON = 0x2c2c30;
/* each bunk: the middle of it, which side she is of, and which end the head is */
export const BUNKS = [
  { id: 'gervase', x: -side(-3.65), z: -3.65, s: 1, head: 1, ink: 0x6d6a55 }, { id: 'sera', x: side(-2.3), z: -2.3, s: -1, head: -1, ink: 0x3a4a5a },
  { id: 'idir', x: side(-4.5), z: -4.5, s: -1, head: -1, ink: 0x8a4a2c }, { id: 'fourth', x: -side(-5.8), z: -5.8, s: 1, head: 1, ink: 0x5a5236 },
].map((b) => ({ ...b, hx: 0.34, hz: 0.95, y: Y, h: 0.42, lie: 0.45, yaw: b.head > 0 ? 0 : Math.PI }));
export const TABLE = { x: 0, z: -4.75, hx: 0.38, hz: 1.02, y: Y + 0.76, tall: 0.76 };
/* the chairs: whose, and which way it is sat in. `you` is at the end by the stair; the last is for whoever else is carried or walks with you */
const PI = Math.PI;
export const CHAIRS = { gervase: { x: -0.76, z: -4.25, yaw: -PI / 2 }, sera: { x: 0.76, z: -4.25, yaw: PI / 2 }, idir: { x: 0.76, z: -5.25, yaw: PI / 2 }, fourth: { x: -0.76, z: -5.25, yaw: -PI / 2 }, you: { x: 0, z: -3.36, yaw: 0 }, guest: { x: 0, z: -6.12, yaw: PI } };
export const SEAT = 0.46;

export function berthSolids(b) {
  for (const q of BUNKS) b.box(q.x, q.z, q.hx + 0.03, q.hz + 0.03, 0, Y, Y + q.h + 0.12); b.box(TABLE.x, TABLE.z, TABLE.hx, TABLE.hz, 0, Y, TABLE.y);
}
export const line = (m, a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); m.m.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).divideScalar(l))).setPosition(...a); m.drum(0, 0, 0, r, r, l, 6); m.at(0, 0, 0); };
/* what is always there */
export function drawBerths() {
  const m = new Mesher(39531); m.at(0, 0, 0);
  for (const q of BUNKS) {
    bunk(m, q.x, q.z, q.hx, q.hz, Y, q.h, q.s, q.ink, q.head);
    /* a shelf over its head and a peg by its foot, on her side */
    const X = (z, y) => -q.s * (wide(z, y) - SKIN), sz = q.z + q.head * 0.55, x = X(sz, Y + 1.35) + q.s * 0.1; m.ink(WOOD, SURF.wood, 0.05).box(x, Y + 1.32, sz, 0.11, 0.015, 0.3); m.ink(DARK, SURF.wood).box(x + q.s * 0.1, Y + 1.36, sz, 0.01, 0.03, 0.3);
  }
  /* the table: four legs, a stretcher, a lip that keeps a bowl on it */
  const T = TABLE; m.ink(0x7a5836, SURF.wood, 0.07); for (let i = 0; i < 4; i++) m.box(T.x - T.hx + (i + 0.5) * T.hx / 2, T.y - 0.02, T.z, T.hx / 4 - 0.004, 0.02, T.hz); m.ink(DARK, SURF.wood, 0.05); for (const s of [-1, 1]) { m.box(T.x + s * T.hx, T.y + 0.008, T.z, 0.014, 0.03, T.hz + 0.014).box(T.x, T.y + 0.008, T.z + s * T.hz, T.hx, 0.03, 0.014); for (const e of [-1, 1]) m.box(T.x + s * (T.hx - 0.08), Y + 0.37, T.z + e * (T.hz - 0.12), 0.035, 0.37, 0.035); }
  m.box(T.x, Y + 0.16, T.z, 0.03, 0.03, T.hz - 0.12); return m;
}
/* one chair, its seat's middle at the origin and its front to -z */
export function drawChair(plain = false) {
  const m = new Mesher(39532); m.at(0, 0, 0).ink(plain ? 0x5d4a35 : 0x6d4d30, SURF.wood, 0.08); m.box(0, SEAT - 0.02, 0, 0.21, 0.02, 0.2); for (const x of [-0.17, 0.17]) { m.box(x, SEAT / 2 - 0.02, -0.16, 0.022, SEAT / 2 - 0.02, 0.022).box(x, plain ? SEAT / 2 - 0.02 : 0.45, 0.17, 0.022, plain ? SEAT / 2 - 0.02 : 0.45, 0.022); }
  m.box(0, 0.16, -0.16, 0.15, 0.014, 0.012).box(0, 0.2, 0.17, 0.15, 0.014, 0.012); if (!plain) for (const y of [0.62, 0.76, 0.88]) m.box(0, y, 0.175, 0.17, 0.03, 0.012); return m;
}
/* what somebody has put by their own bunk, once it is theirs */
export function drawOwn(id) {
  const m = new Mesher(39533), q = BUNKS.find((b) => b.id === id) || BUNKS[3] /* (Mildred's or Wilf's: the last) */, X = (z, y) => -q.s * (wide(z, y) - SKIN), sz = q.z + q.head * 0.55, x = X(sz, Y + 1.35) + q.s * 0.1, y = Y + 1.335; m.at(0, 0, 0);
  if (id === 'gervase') { /* a plane, two chisels, and a small ship he is not finishing */ m.ink(0x8a6238, SURF.wood, 0.08).box(x, y + 0.03, sz - 0.18, 0.035, 0.03, 0.1); m.ink(0x9a9a98, SURF.plain).box(x, y + 0.01, sz + 0.02, 0.008, 0.008, 0.09); m.ink(0xb08a58, SURF.wood).box(x, y + 0.012, sz + 0.1, 0.012, 0.012, 0.05); m.ink(0xa88658, SURF.wood, 0.06).box(x, y + 0.025, sz + 0.2, 0.025, 0.018, 0.075); m.box(x, y + 0.085, sz + 0.2, 0.004, 0.05, 0.004); }
  else if (id === 'sera') { /* her badge, cut off its coat, and a whistle's empty string */ m.ink(0x3a4a5a, SURF.cloth, 0.04).box(x, y + 0.008, sz - 0.1, 0.05, 0.008, 0.06, 0.2); m.ink(0xb9a45a, SURF.gilt).box(x, y + 0.02, sz - 0.1, 0.02, 0.005, 0.028, 0.2); m.ink(0x8a7a58, SURF.cloth); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; m.box(x + Math.cos(a) * 0.035, y + 0.005, sz + 0.12 + Math.sin(a) * 0.05, 0.008, 0.004, 0.014, -a); } }
  else if (id === 'idir') { /* limes, and a jar of red */ m.ink(0x7a9a3a, SURF.plain, 0.06); for (const [dx, dz, h] of [[0, -0.2, 0], [0.03, -0.12, 0], [-0.03, -0.13, 0], [0, -0.155, 0.045]]) m.drum(x + dx, y + h, sz + dz, 0.02, 0.032, 0.028, 9, false).drum(x + dx, y + h + 0.028, sz + dz, 0.032, 0.014, 0.026, 9); m.ink(0x9a2a1c, SURF.plain, 0.05).drum(x, y, sz + 0.1, 0.045, 0.045, 0.1, 11); m.ink(0xcdbf9e, SURF.cloth).drum(x, y + 0.1, sz + 0.1, 0.052, 0.04, 0.02, 11); }
  else if (id === 'mildred') { /* a horn with a silver lip, and one boot */ m.ink(0xb9a98a, SURF.plain, 0.05); let a = [x - 0.03, y + 0.045, sz - 0.24]; for (let i = 1; i <= 7; i++) { const u = i / 7, b = [x - 0.03, y + 0.045 + 0.07 * u * u, sz - 0.24 + 0.24 * u]; line(m, a, b, 0.036 * (1 - u * 0.85)); a = b; } m.ink(0xc8ccd0, SURF.gilt).drum(x - 0.03, y + 0.012, sz - 0.245, 0.042, 0.042, 0.066, 10, false); m.ink(0x2e2018, SURF.cloth, 0.06).box(x - 0.01, y + 0.03, sz + 0.12, 0.042, 0.03, 0.1).box(x - 0.01, y + 0.13, sz + 0.17, 0.042, 0.08, 0.045); }
  else if (id === 'wilf') { /* three candles in a row, his best, and a book of what he owes */ m.ink(0xe8dcb8, SURF.plain, 0.03); for (const dz of [-0.2, -0.13, -0.06]) m.drum(x, y, sz + dz, 0.02, 0.018, 0.16 + dz * 0.2, 9); m.ink(0x5a2a24, SURF.cloth, 0.05).box(x - 0.01, y + 0.018, sz + 0.1, 0.07, 0.018, 0.09, 0.15); m.ink(0xe4dac0).box(x - 0.006, y + 0.019, sz + 0.1, 0.066, 0.012, 0.087, 0.15); }
  return m;
}
/* the blanket drawn up over whoever is in a bunk: from the chest to past the feet, risen where they lie under it */
export function drawCover(id) {
  const m = new Mesher(39539), q = BUNKS.find((b) => b.id === id) || BUNKS[3], h = q.head, NA = 10, NL = 9, top = Y + q.h + 0.1; m.at(0, 0, 0).ink(q.ink, SURF.cloth, 0.05);
  const P = (i, k) => { const u = i / NA * 2 - 1, v = k / NL, body = Math.pow(Math.max(0, 1 - u * u * 1.15), 0.6), rise = 0.31 - 0.12 * v + 0.05 * Math.exp(-Math.pow((v - 0.93) / 0.07, 2)); return [q.x + u * 0.33, top + rise * body * (k === NL ? 0.25 : 1) + 0.012 * Math.sin(i * 2.1 + k * 1.7), q.z + h * (0.33 - v * 1.22)]; };
  for (let i = 0; i < NA; i++) for (let k = 0; k < NL; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1); if (h > 0) m.quad(a, b, c, d); else m.quad(d, c, b, a); }
  /* its turned edge, paler */ m.ink(0xc8bb98, SURF.cloth, 0.03); for (let i = 0; i < NA; i++) { const a = P(i, 0), b = P(i + 1, 0), up = (p, dz, dy) => [p[0], p[1] + dy, p[2] + h * dz]; const A = up(a, 0.02, 0.012), B = up(b, 0.02, 0.012), C = up(b, -0.13, 0.014), E = up(a, -0.13, 0.014); if (h > 0) m.quad(A, B, C, E); else m.quad(E, C, B, A); }
  return m;
}
/* the table laid: a bowl and a spoon for each who has a chair, the pot, bread, and a lamp that is its own */
export function drawLaid(who) {
  const m = new Mesher(39534), T = TABLE, y = T.y; m.at(0, 0, 0);
  for (const k of who) { const c = CHAIRS[k] || CHAIRS.fourth /* (whoever has the last bunk) */, x = k === 'you' || k === 'guest' ? 0 : Math.sign(c.x) * 0.24, z = k === 'you' ? T.z + T.hz - 0.17 : k === 'guest' ? T.z - T.hz + 0.17 : c.z; m.ink(0x8a5a40, SURF.plain, 0.04).drum(x, y, z, 0.045, 0.085, 0.05, 14, false); m.ink(0x963c20, SURF.plain, 0).drum(x, y + 0.036, z, 0.074, 0.074, 0.004, 14); m.ink(0x9a8a6a, SURF.wood).box(x + 0.11, y + 0.006, z, 0.012, 0.004, 0.07, 0.2); m.ink(0x7a7a78, SURF.plain, 0.05).drum(x - 0.02, y, z + (k === 'you' ? -0.2 : 0.19), 0.03, 0.034, 0.075, 10); }
  m.ink(IRON, SURF.plain, 0.05).drum(0, y, T.z - 0.1, 0.12, 0.15, 0.1, 14, false).drum(0, y + 0.1, T.z - 0.1, 0.15, 0.14, 0.08, 14, false); m.ink(0x963c20, SURF.plain, 0.04).drum(0, y + 0.15, T.z - 0.1, 0.142, 0.142, 0.004, 14); line(m, [0.05, y + 0.1, T.z - 0.1], [0.12, y + 0.34, T.z - 0.02], 0.009);
  m.ink(0x7c5a37, SURF.wood).box(0, y + 0.012, T.z + 0.4, 0.12, 0.012, 0.16, 0.2); m.ink(0x9a6a38, SURF.plain, 0.08).drum(-0.02, y + 0.024, T.z + 0.38, 0.1, 0.09, 0.04, 12, false).drum(-0.02, y + 0.064, T.z + 0.38, 0.09, 0.04, 0.035, 12); return m;
}
