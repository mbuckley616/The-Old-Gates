/* global THREE */
/* Ironhaven, inside the Royal Herald's Office on the King's Square (Session 3574; its outside is `palace(HERALD)` in
   `ironhaven-kingsway-halls.js`, and every window and door here is where one is out there).
   The building's own ground: x east (its front, on the square, at x 0; the arcade is walked through outside, so the
   ground floor's front wall is at x -4.6), z south, y 0 the arcade's floor. Its middle seven bays of nine are open;
   the two ends are shut off.
     the public hall     x -23.6 to -5.1, 6.4 m tall: benches, a counter 24 m long, and behind it the clerks' desks
                         and the letters, in pigeonholes between the back windows
     the reading room    over it and over the arcade, 8.5 m tall, up a stair along the south wall: seven arched windows on
                         the square with a writing desk at each, a map table, books, a hearth
     what it stands on   behind a plain door in the north wall, behind the counter: a stair, in the building's own pale
                         stone for its first half and in much older stone after, and at the foot of it, 10.6 m under the
                         hall, a round vault, its roof laid in rings, shelves cut in the rock, a braid carved in a ring
                         round its floor and worn away where people have walked. Nothing on screen says what it is.
                         Somebody keeps its lamps
   The vault lies under the hall: its ground is the zone's own ground, and the hall is a floor over it. Every size not
   read off the outside is a first guess, and the room's name is a draft */
import { SURF } from './kit.js';
import { Fit, Light, C } from './ironhaven-rooms-square-kit.js';
import { gloomVolume } from '../render/gloom.js';
import { under } from './under.js';
import { DAY } from './roomkit.js';   /* (that module imports this one: read only once the game is running) */

const ID = 'iron-herald', H1 = 6.4, U = 6.86, H2 = 15.4, X0 = -23.1, XG = -5.1, XU = -0.5, XP = 0.7, Z = 17.5, PZ = 8.2;
const BAYS = [-15, -10, -5, 0, 5, 10, 15], BACK = [-15.67, -10.44, -5.22, 0, 5.22, 10.44, 15.67];
const ST = { x0: -8.5, x1: -20.5, z0: 14.1, z1: 17.5 };                                                         /* the stair to the reading room */
const V = { x: -5.8, z: 0, y: -10.6, R: 8.4, n: 15, deep: 0.85 };                                                 /* the vault */
const D = { x: -20.5, lx0: -22.3, x0: -18.8, x1: -6.9, x2: -4.7, y1: -6, zc: -19, hw: 1.1, z0: -17.9, z1: -9.7 }; /* the way down to it */
const ring = (x, z) => Math.hypot(x - V.x, z - V.z);
const mixk = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
function ground(x, z) {
  if (z < -17.7 && z > D.zc - 1.4) return x < D.x0 ? 0 : mixk(0, D.y1, (x - D.x0) / (D.x1 - D.x0));
  if (Math.abs(x - V.x) < 1.35 && z >= -17.9 && z < D.z1) return mixk(D.y1, V.y, (z - D.z0) / (D.z1 - D.z0));
  if (Math.abs(x - V.x) < 1.35 && z >= D.z1 && z < 0) return V.y;
  return ring(x, z) < V.R + 1.2 ? V.y : 0;
}
let light = null;

/* ---------------- the shell: walls, floors, ceilings, the stair ---------------- */
function shell(T, g) {
  const pale = C.wall, dado = C.ground2;
  /* the ground floor */
  T.at(0, 0, 0).ink(C.floor, SURF.slab, 0.05).d(X0 - 0.5, XG + 0.5, -0.3, 0, -Z, Z).s(X0 - 0.5, XG + 0.5, -0.3, 0, -Z, Z);
  T.ink(0x3a4048, SURF.slab, 0.05); for (const z of [-12.5, 12.5]) T.d(X0, XG, 0, 0.006, z - 0.16, z + 0.16, 1, 2); for (const x of [-7.2, -12.6, -21.8]) T.d(x - 0.16, x + 0.16, 0, 0.007, -12.34, 12.34, 1, 2);
  T.at(XG, 0, 0, -Math.PI / 2); /* faces -x; the frame's x is the world's z */
  T.wall({ x0: -Z, x1: Z, y0: 0, y1: H1, ink: dado, surf: SURF.slab, shaft: 0, ops: [-15, -5, 5, 15].map((c) => ({ c, hw: 0.8, y0: 1.2, y1: 3.6 })) });
  for (const c of [-10, 0, 10]) { T.at(XG, 0, c, -Math.PI / 2).door(c ? 1.7 : 2, 3.3, true); }
  T.at(X0, 0, 0, Math.PI / 2); /* faces +x; the frame's x is the world's -z */
  T.wall({ x0: -Z, x1: Z, y0: 0, y1: H1, ink: dado, surf: SURF.slab, shaft: 0, ops: BACK.map((c) => ({ c, hw: 0.7, y0: 1.66, y1: 4.06 })) });
  /* the south wall, whole height, and the north one, with the plain door in it */
  T.at(0, 0, Z, Math.PI).ink(dado, SURF.slab, 0.04).b(-XG, -X0, 0, H1, -0.4, 0);
  T.at(0, 0, -Z, 0).wall({ x0: X0, x1: XG, y0: 0, y1: H1, t: 0.4, ink: dado, surf: SURF.slab, ops: [{ c: D.x, hw: 0.6, y0: 0, y1: 2.3, hole: true }] });
  /* the floor between, and its two holes: none but the stair's */
  const slab = (x0, x1, z0, z1) => { T.at(0, 0, 0).ink(C.trim, SURF.plaster, 0.03).d(x0, x1, H1, U - 0.12, z0, z1).ink(0x2a1c12, SURF.wood, 0.07).d(x0, x1, U - 0.12, U - 0.05, z0, z1); T.s(x0, x1, H1, U, z0, z1); };
  slab(X0 - 0.5, XP + 0.5, -Z, ST.z0); slab(ST.x0, XU + 0.5, ST.z0, Z); slab(X0 - 0.5, ST.x1, ST.z0, Z);
  /* its boards: herringbone is a palace's; these are wide planks, laid along the room */
  { const strip = (x0, x1, z0, z1) => { for (let x = x0; x < x1 - 0.01; x += 0.46) T.ink([0x6e4e30, 0x7a5836, 0x644628][Math.floor(T.rnd() * 3)], SURF.wood, 0.06).d(x, Math.min(x1, x + 0.45), U - 0.06, U, z0, z1, 1, 2); };
    strip(X0, XU, -Z, 2); strip(X0, XU, 2, ST.z0); strip(ST.x0, XU, ST.z0, Z); strip(X0, ST.x1, ST.z0, Z); strip(XU, XP, -PZ, PZ); }
  /* the reading room's walls. Front: the middle three bays stand forward */
  const win = (list) => list.map((c) => ({ c, hw: 0.85, y0: 8.01, y1: 10.61, arch: true })), attic = (list) => list.map((c) => ({ c, hw: 0.7, y0: 13.51, y1: 15.01 }));
  const front = (x, z0, z1, list) => { T.at(x, 0, 0, -Math.PI / 2); const o = { x0: z0, x1: z1, ink: pale, shaft: U }; T.wall({ ...o, y0: U, y1: 12.7, ops: win(list) }); T.wall({ ...o, y0: 12.7, y1: H2, ops: attic(list) }); };
  front(XU, -Z, -PZ, [-15, -10]); front(XP, -PZ, PZ, [-5, 0, 5]); front(XU, PZ, Z, [10, 15]);
  for (const e of [-1, 1]) T.at(0, 0, 0).ink(pale, SURF.plaster, 0.03).b(XU, XP + 0.5, U, H2, e > 0 ? PZ : -PZ - 0.5, e > 0 ? PZ + 0.5 : -PZ);
  T.at(X0, 0, 0, Math.PI / 2); { const o = { x0: -Z, x1: Z, ink: pale, shaft: U }; T.wall({ ...o, y0: U, y1: 12.7, ops: BACK.map((c) => ({ c, hw: 0.75, y0: 8.06, y1: 11.16 })) }); T.wall({ ...o, y0: 12.7, y1: H2, ops: BACK.map((c) => ({ c, hw: 0.65, y0: 13.51, y1: 15.01 })) }); }
  T.at(0, 0, Z, Math.PI).ink(pale, SURF.plaster, 0.03).b(-XP - 0.5, -X0 + 0.5, H1, H2, -0.4, 0); T.at(0, 0, -Z, 0).b(X0 - 0.5, XP + 0.5, H1, H2, -0.4, 0);
  T.at(0, 0, 0).ink(C.trim, SURF.plaster, 0.03).d(X0 - 0.5, XP + 0.5, H2, H2 + 0.4, -Z - 0.4, Z + 0.4).s(X0 - 0.5, XP + 0.5, H2, H2 + 0.5, -Z - 0.4, Z + 0.4, false);
  /* the stair along the south wall, solid under it, a stringer and rail on its open side */
  T.at(ST.x0, 0, (ST.z0 + ST.z1) / 2 + 0.05, Math.PI).stair(ST.x0 - ST.x1, U, ST.z1 - ST.z0 - 0.1, { ink: C.floor, solid: true });
  T.ink(C.crimson, SURF.cloth, 0.04); { const n = Math.round(U / 0.18), run = 12, dx = run / n, dy = U / n; for (let i = 0; i < n; i++) T.d(dx * i - 0.012, dx * (i + 1), dy * (i + 1), dy * (i + 1) + 0.012, -0.85, 0.85, 1, 2).d(dx * i - 0.014, dx * i, dy * i, dy * (i + 1) + 0.01, -0.85, 0.85, 1, 3); }
  return T.mesh(ID + ':shell', g);
}

/* ---------------- dressing the pale building: what stands on its walls and ceilings ---------------- */
function dress(T, g) {
  const cols = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5];
  T.at(0, 0, 0);
  /* columns of the hall in two rows, each with a foot, a round shaft and a square head; beams both ways on them */
  for (const x of [-10.2, -17.6]) for (const z of cols) { T.ink(C.base, SURF.plain, 0.04).b(x - 0.42, x + 0.42, 0, 0.3, z - 0.42, z + 0.42); T.ink(C.trim, SURF.plain, 0.03).drum(x, 0.3, z, 0.38, 0.34, 0.18, 14, true).ink(C.wall, SURF.plain, 0.03).drum(x, 0.48, z, 0.31, 0.26, 4.6, 14, false).ink(C.trim, SURF.plain, 0.03).drum(x, 5.08, z, 0.27, 0.4, 0.24, 14).d(x - 0.45, x + 0.45, 5.32, 5.6, z - 0.45, z + 0.45); T.round(x, z, 0.31, 0, 5.1); T.s(x - 0.45, x + 0.45, 5.32, 5.6, z - 0.45, z + 0.45); }
  T.ink(C.walnut, SURF.wood, 0.06); for (const x of [-10.2, -17.6]) T.b(x - 0.22, x + 0.22, 5.6, 6.02, -Z, ST.z0);   /* (none of it crosses the stair’s well) */
  for (const z of cols) T.b(X0, XG, 5.98, 6.4, z - 0.16, z + 0.16); T.ink(C.walnut2, SURF.wood, 0.07); for (let z = -16; z <= 13.6; z += 1) if (!cols.some((c) => Math.abs(c - z) < 0.45)) T.d(X0, XG, 6.24, 6.4, z - 0.06, z + 0.06, 0.8, 1);
  /* skirting and a string course round the hall */
  for (const [y0, y1, o] of [[0, 0.32, 0.05], [4.75, 4.93, 0.07]]) { T.ink(y0 ? C.trim : C.base, SURF.plain, 0.03); if (y0) T.d(XG - o, XG, y0, y1, -Z, Z).d(X0, X0 + o, y0, y1, -Z, Z); else { for (const [a, b] of [[-Z, -11], [-9, -1.2], [1.2, 9], [11, Z]]) T.d(XG - o, XG, y0, y1, a, b); T.d(X0, X0 + o, y0, y1, -Z, Z); } T.d(X0, XG, y0, y1, Z - o, Z); T.d(y0 ? X0 : D.x + 0.8, XG, y0, y1, -Z, -Z + o); }
  /* the runner from the door to the counter, on the pale floor */
  T.ink(C.crimson, SURF.cloth, 0.04).d(-12.2, -5.6, 0, 0.018, -1.1, 1.1, 1, 2).ink(C.gold, SURF.cloth, 0.04); for (const e of [-1, 1]) T.d(-12.2, -5.6, 0.018, 0.022, e * 0.98 - 0.05, e * 0.98 + 0.05, 1, 2);
  /* the office's sign over the clerks, on the back wall, and long banners on the columns that face the door */
  T.at(X0, 0, 0, Math.PI / 2).sign('horn', 0, 5.45, 0.08, 0.62); for (const z of cols) T.at(-10.2 + 0.33, 0, z, Math.PI / 2).banner(0, 4.6, 0, 0.62, 2.2, 'horn');
  /* the north wall, beside its hearth: coats of arms in plain colours, as a herald's office keeps */
  T.at(-14.6, 0, -Z); { const inks = [0x8e1f22, 0x24406a, 0xc49a3a, 0x3c5a3a, 0xd8d0bc, 0x33343a]; let m = 0; for (const e of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = e * (0.475 + i * 0.95), y = 2.5 + j * 1.2, w = 0.33, a = inks[m % 6], b = inks[(m * 2 + 3) % 6 === m % 6 ? (m + 1) % 6 : (m * 2 + 3) % 6], z = 0.075, N = [0, 0, 1], F = (P, ink) => { T.ink(ink, 0, 0.03); for (let q = 1; q < P.length - 1; q++) T.K.T([x + P[0][0], y + P[0][1], z], [x + P[q][0], y + P[q][1], z], [x + P[q + 1][0], y + P[q + 1][1], z], N); };
    const half = (g) => [[0, 0.42], [g * w, 0.42], [g * w, 0], [g * w * 0.8, -0.2], [g * w * 0.45, -0.36], [0, -0.48]]; if (m % 3) { F(half(-1), a); F(half(1), m % 3 === 1 ? b : a); if (m % 3 === 2) T.ink(b, 0, 0.03).d(x - w, x + w, y + 0.02, y + 0.2, z, z + 0.006, 1); } else { F(half(-1), a); F(half(1), a); T.ink(b, 0, 0.03).d(x - 0.07, x + 0.07, y - 0.42, y + 0.42, z, z + 0.006, 1); }
    T.ink(C.walnut, SURF.wood, 0.05); const E = [...half(1), ...half(-1).reverse()]; for (let q = 0; q < E.length; q++) { const u = E[q], v = E[(q + 1) % E.length]; if (Math.hypot(u[0] - v[0], u[1] - v[1]) > 0.01) T.bar([x + u[0], y + u[1], 0.05], [x + v[0], y + v[1], 0.05], 0.028); } m++; } }
  /* the plain door: narrow, no frame but the wall's edge, its leaf stood open against the far side */
  T.at(D.x - 0.6, 0, -Z - 0.38, Math.PI / 2 + 0.12).ink(0x5a4632, SURF.wood, 0.1); for (let i = 0; i < 5; i++) T.d(0.02 + i * 0.23, 0.24 + i * 0.23, 0.02, 2.26, -0.03, 0.03); T.ink(C.iron, SURF.plain, 0.03).d(0.02, 0.9, 0.4, 0.46, -0.045, 0.045).d(0.02, 0.9, 1.8, 1.86, -0.045, 0.045).d(1.02, 1.08, 1.0, 1.14, -0.08, 0.08); T.s(0, 1.17, 0, 2.26, -0.05, 0.05);
  T.at(0, 0, 0).ink(C.base, SURF.plain, 0.03); for (const e of [-1, 1]) T.d(D.x + e * 0.66 - 0.06, D.x + e * 0.66 + 0.06, 0, 2.36, -Z, -Z + 0.03); T.d(D.x - 0.72, D.x + 0.72, 2.3, 2.42, -Z, -Z + 0.03);

  /* ---- the reading room: pilasters between its windows, a cornice, a coffered ceiling on great beams, slim columns ---- */
  T.at(0, U, 0); T.ink(C.walnut, SURF.wood, 0.06); const h = H2 - U; for (const z of cols) { T.b(X0, XU, h - 0.62, h, z - 0.24, z + 0.24); T.d(XU, XP, h - 0.62, h, Math.max(-PZ, z - 0.24), Math.min(PZ, z + 0.24)); } T.ink(C.walnut2, SURF.wood, 0.06); for (let x = X0 + 1.2; x < 0; x += 2.4) T.d(x - 0.12, x + 0.12, h - 0.34, h, -Z, Z, 0.8, 1);
  T.ink(C.trim, SURF.plain, 0.03).d(X0, X0 + 0.24, h - 0.9, h - 0.62, -Z, Z).d(X0, XU, h - 0.9, h - 0.62, -Z, -Z + 0.24).d(X0, XU, h - 0.9, h - 0.62, Z - 0.24, Z).d(XU - 0.24, XU, h - 0.9, h - 0.62, -Z, -PZ).d(XU - 0.24, XU, h - 0.9, h - 0.62, PZ, Z).d(XP - 0.24, XP, h - 0.9, h - 0.62, -PZ, PZ);
  for (const z of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) { const x = Math.abs(z) < PZ ? XP : XU; T.ink(C.trim, SURF.plain, 0.03).b(x - 0.16, x, 0, h - 0.9, z - 0.3, z + 0.3).d(x - 0.24, x, 0, 0.5, z - 0.38, z + 0.38).d(x - 0.24, x, h - 1.15, h - 0.9, z - 0.38, z + 0.38); }
  T.ink(C.walnut, SURF.wood, 0.06); for (const [x, a, b] of [[XU, -Z, -PZ], [XP, -PZ, PZ], [XU, PZ, Z]]) T.d(x - 0.05, x, 0, 0.95, a, b); T.d(X0, X0 + 0.05, 0, 0.95, -Z, Z); T.d(X0, XU, 0, 0.95, -Z, -Z + 0.05); T.d(ST.x0 + 0.1, XU, 0, 0.95, Z - 0.05, Z);
  for (const z of cols) { const x = -15.2; T.ink(C.base, SURF.plain, 0.04).b(x - 0.32, x + 0.32, 0, 0.35, z - 0.32, z + 0.32); T.ink(C.wall, SURF.plain, 0.03).drum(x, 0.35, z, 0.23, 0.19, 6.8, 12, false); T.ink(C.trim, SURF.plain, 0.03).drum(x, 7.15, z, 0.2, 0.38, 0.4, 12).d(x - 0.4, x + 0.4, 7.55, h - 0.62, z - 0.4, z + 0.4); T.round(x, z, 0.23, 0, 7.2); T.s(x - 0.4, x + 0.4, 7.5, h - 0.62, z - 0.4, z + 0.4); }
  /* the balustrade round the stair's well, and the stair's own rail */
  const rail = (x0, x1, z0, z1) => { const al = x1 - x0 > z1 - z0, L = al ? x1 - x0 : z1 - z0, n = Math.round(L / 0.3); T.ink(C.trim, SURF.plain, 0.03).d(x0, x1, 0.92, 1.04, z0 - (al ? 0.09 : 0), z1 + (al ? 0.09 : 0)).d(x0, x1, 0, 0.1, z0, z1); for (let i = 0; i <= n; i++) { const x = al ? x0 + L * i / n : (x0 + x1) / 2, z = al ? (z0 + z1) / 2 : z0 + L * i / n; T.drum(x, 0.1, z, 0.06, 0.035, 0.4, 6, false).drum(x, 0.5, z, 0.035, 0.06, 0.42, 6, false); } T.s(x0, x1, 0, 1.04, z0, z1); };
  rail(ST.x1, ST.x0 + 0.2, ST.z0 - 0.2, ST.z0); rail(ST.x0, ST.x0 + 0.2, ST.z0, Z); T.ink(C.trim, SURF.plain, 0.03); for (const [x, z] of [[ST.x1, ST.z0 - 0.1], [ST.x0 + 0.1, ST.z0 - 0.1]]) { T.b(x - 0.16, x + 0.16, 0, 1.2, z - 0.16, z + 0.16); T.drum(x, 1.2, z, 0.1, 0.16, 0.14, 10).drum(x, 1.34, z, 0.16, 0.02, 0.2, 10); }
  { T.at(ST.x0, 0, ST.z0, Math.PI); const run = 12, n = 24, at = (u) => [run * u, U * u]; T.ink(C.trim, SURF.plain, 0.03); T.bar([0, 1.0, 0.07], [run, U + 1.0, 0.07], 0.065); T.ink(C.wall2, SURF.slab, 0.03); T.bar([0, 0.06, 0.07], [run, U + 0.06, 0.07], 0.1); T.ink(C.trim, SURF.plain, 0.03); for (let i = 1; i < n; i++) { const [x, y] = at(i / n); T.drum(x, y + 0.1, 0.07, 0.055, 0.032, 0.42, 6, false).drum(x, y + 0.52, 0.07, 0.032, 0.055, 0.42, 6, false); } for (let i = 0; i < 12; i++) T.s(i, i + 1, U * i / 12, U * (i + 1) / 12 + 0.85, 0, 0.13); T.b(-0.3, 0.02, 0, 1.25, -0.09, 0.23); T.drum(-0.14, 1.25, 0.07, 0.1, 0.17, 0.14, 10).drum(-0.14, 1.39, 0.07, 0.17, 0.02, 0.2, 10); }
  return T.mesh(ID + ':dress', g);
}

/* ---------------- what is in the hall ---------------- */
function letters(T, w, h, cw, ch) {   /* a wall of pigeonholes in the frame's plane z = 0, .42 deep, its foot at .5 on a cupboard */
  T.ink(C.walnut, SURF.wood, 0.07).d(-w / 2, w / 2, 0, 0.62, 0, 0.5).d(-w / 2 - 0.05, w / 2 + 0.05, 0.62, 0.68, 0, 0.55).d(-w / 2 - 0.08, w / 2 + 0.08, 0.68 + h, 0.68 + h + 0.16, 0, 0.5).ink(0x2a1c12, SURF.wood, 0.05).d(-w / 2, w / 2, 0.68, 0.68 + h, 0, 0.04);
  T.ink(C.walnut2, SURF.wood, 0.07); for (let k = 0; k < 4; k++) T.d(-w / 2 + w * k / 4 + 0.05, -w / 2 + w * (k + 1) / 4 - 0.05, 0.1, 0.54, 0.5, 0.52); T.ink(C.brass, 0, 0.04); for (let k = 0; k < 4; k++) T.d(-w / 2 + w * (k + 0.5) / 4 - 0.02, -w / 2 + w * (k + 0.5) / 4 + 0.02, 0.34, 0.38, 0.52, 0.55);
  const nx = Math.round(w / cw), ny = Math.round(h / ch), dx = w / nx, dy = h / ny; T.ink(C.walnut2, SURF.wood, 0.07); for (let i = 0; i <= nx; i++) T.d(-w / 2 + dx * i - 0.014, -w / 2 + dx * i + 0.014, 0.68, 0.68 + h, 0.04, 0.42, 0.95, 3); for (let j = 1; j < ny; j++) T.d(-w / 2, w / 2, 0.68 + dy * j - 0.012, 0.68 + dy * j + 0.012, 0.04, 0.42, 1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (T.rnd() < 0.16) continue; const x = -w / 2 + dx * (i + 0.5), y = 0.692 + dy * j;
    if (T.rnd() < 0.24) { const n = 1 + Math.floor(T.rnd() * 3); for (let k = 0; k < n; k++) { const xx = x + (k - (n - 1) / 2) * 0.075; T.ink(k % 2 ? C.paper2 : C.paper, 0, 0.08).bar([xx, y + 0.04, 0.06], [xx, y + 0.04, T.rng(0.38, 0.46)], 0.028); T.ink(C.seal, 0, 0.05).d(xx - 0.03, xx + 0.03, y + 0.01, y + 0.07, 0.3, 0.33, 1); } }
    else { const n = 1 + Math.floor(T.rnd() * 5), ww = dx * 0.36; for (let k = 0; k < n; k++) { const z1 = T.rng(0.32, 0.42), s = T.rng(-0.02, 0.02); T.ink(T.rnd() < 0.5 ? C.paper : C.paper2, 0, 0.1).d(x - ww + s, x + ww + s, y + k * 0.021, y + k * 0.021 + 0.017, 0.08, z1, 0.8); if (k === n - 1) T.ink(C.seal, 0, 0.05).d(x + s - 0.024, x + s + 0.024, y + k * 0.021 + 0.017, y + k * 0.021 + 0.026, z1 - 0.1, z1 - 0.05, 1); } } }
  T.s(-w / 2, w / 2, 0, 0.84 + h, 0, 0.46);
}
function hearth(T) {   /* in the frame's plane z = 0 */
  T.ink(C.trim, SURF.plain, 0.03); for (const e of [-1, 1]) T.b(e * 1.15 - 0.25, e * 1.15 + 0.25, 0, 1.55, 0, 0.6); T.b(-1.6, 1.6, 1.55, 1.85, 0, 0.72); T.ink(C.wall2, SURF.slab, 0.03).b(-1.25, 1.25, 1.85, 4.7, 0, 0.42);
  T.ink(C.soot, SURF.stone, 0.05).d(-0.9, 0.9, 0, 1.55, 0, 0.06).d(-0.92, -0.86, 0, 1.55, 0, 0.6).d(0.86, 0.92, 0, 1.55, 0, 0.6).d(-0.9, 0.9, 1.5, 1.55, 0, 0.6); T.ink(C.base, SURF.slab, 0.04).b(-1.6, 1.6, 0, 0.08, 0, 1.15);
  T.ink(C.iron, 0, 0.03); for (const e of [-1, 1]) { T.d(e * 0.5 - 0.025, e * 0.5 + 0.025, 0.08, 0.5, 0.5, 0.55).d(e * 0.5 - 0.02, e * 0.5 + 0.02, 0.2, 0.24, 0.12, 0.55); } T.ink(0x35251a, SURF.wood, 0.1); T.M.log(0, 0.32, 0.25, 0.085, 0.62, 8, 0.05).log(0.03, 0.32, 0.42, 0.075, 0.58, 8, -0.06).log(0, 0.45, 0.33, 0.07, 0.5, 8, 0.12); T.ink(0xff7a2a, SURF.ember, 0).d(-0.45, 0.45, 0.09, 0.2, 0.14, 0.5); T.s(-0.9, 0.9, 0, 0.55, 0, 0.6);
}
function hall(T, g, lamps, fires) {
  /* the counter: 24 m of it before the clerks, with a gate left open at its north end, five places at it */
  const cx0 = -14.6, cx1 = -13.8, gate = [-11.2, -9.9];
  for (const [a, b] of [[-12.4, gate[0]], [gate[1], 12.4]]) { T.at(0, 0, 0).ink(C.wall, SURF.plain, 0.03).d(cx0 + 0.08, cx1 - 0.06, 0, 1.02, a, b).ink(C.base, 0, 0.03).d(cx0 + 0.04, cx1, 0, 0.16, a, b).ink(C.walnut, SURF.wood, 0.05).d(cx0, cx1 + 0.08, 1.02, 1.1, a - 0.04, b + 0.04); T.s(cx0, cx1 + 0.04, 0, 1.1, a, b);
    const n = Math.max(1, Math.round((b - a) / 1.24)), w = (b - a) / n; for (let i = 0; i < n; i++) { T.ink(C.trim, 0, 0.03).d(cx1 - 0.06, cx1 - 0.03, 0.24, 0.94, a + w * i + 0.1, a + w * (i + 1) - 0.1).ink(i % 2 ? C.crimson : 0x7a1a16, 0, 0.03).d(cx1 - 0.03, cx1 - 0.015, 0.32, 0.86, a + w * i + 0.18, a + w * (i + 1) - 0.18); } }
  T.at(cx1 - 0.1, 0, gate[1], 0.35).ink(C.walnut2, SURF.wood, 0.08).d(-0.03, 0.03, 0.18, 1.0, 0, 1.15); T.s(-0.05, 0.05, 0, 1.0, 0, 1.15);
  for (const z of [-7.5, -3.9, 0, 3.9, 7.5, 10.8]) { T.at(-14.2, 1.1, z, -Math.PI / 2); T.open(0, 0, -0.05, 0.05).pot(0.42, 0, 0.12).sheets(-0.45, 0, 0.05, 4); if (z !== 0) T.stick(0.62, 0, -0.1); T.ink(C.seal, 0, 0.05).d(-0.62, -0.56, 0, 0.12, -0.2, -0.14).ink(C.brass, 0, 0.04).drum(-0.7, 0, 0.1, 0.06, 0.04, 0.03, 8).drum(-0.7, 0.03, 0.1, 0.055, 0, 0.05, 8);
    T.at(-15.5, 0, z, Math.PI / 2); T.stool(0.1, 0.1); }
  /* the brass scale and the seal press in the middle of the counter */
  T.at(-14.2, 1.1, 1.9, Math.PI / 2).ink(C.brass, 0, 0.05).drum(0, 0, 0, 0.12, 0.09, 0.04, 10).drum(0, 0.04, 0, 0.018, 0.014, 0.42, 6).bar([-0.24, 0.44, 0], [0.24, 0.44, 0], 0.01); for (const e of [-1, 1]) T.bar([e * 0.24, 0.44, 0], [e * 0.24, 0.16, 0], 0.004).drum(e * 0.24, 0.13, 0, 0.06, 0.1, 0.03, 10);
  T.at(-14.2, 1.1, -2, Math.PI / 2).ink(C.iron, 0, 0.04).d(-0.16, 0.16, 0, 0.05, -0.12, 0.12).d(-0.16, -0.1, 0.05, 0.42, -0.04, 0.04).d(0.1, 0.16, 0.05, 0.42, -0.04, 0.04).d(-0.16, 0.16, 0.42, 0.5, -0.05, 0.05).drum(0, 0.14, 0, 0.03, 0.03, 0.5, 8).bar([-0.22, 0.64, 0], [0.22, 0.64, 0], 0.018).ink(C.seal, 0, 0.04).drum(0, 0.05, 0, 0.07, 0.07, 0.03, 10);
  /* benches for those who wait, along the wall and in the hall; a high desk to write at; boards with notices pinned (no words) */
  for (const z of [-15, -5, 5, 15]) T.at(-5.45, 0, z).at(-5.45, 0, z, -Math.PI / 2).bench(2.6);
  for (const x of [-8.3, -11.6]) for (const z of [-5, 5]) T.at(x, 0, z, -Math.PI / 2).bench(3); for (const z of [9.9]) T.at(-8.3, 0, z, -Math.PI / 2).bench(2.4);
  for (const z of [-7.5, 7.5, 2.5, -2.5]) { T.at(XG, 0, z, -Math.PI / 2); T.ink(C.walnut, SURF.wood, 0.06).d(-0.95, 0.95, 1.15, 2.75, 0, 0.06).ink(0x8a7450, SURF.cloth, 0.04).d(-0.87, 0.87, 1.23, 2.67, 0.06, 0.07); for (let i = 0; i < 9; i++) { const x = -0.62 + (i % 3) * 0.6 + T.rng(-0.08, 0.08), y = 1.5 + Math.floor(i / 3) * 0.45 + T.rng(-0.06, 0.06), w = T.rng(0.13, 0.2), hh = T.rng(0.15, 0.2); if (T.rnd() < 0.16) continue; T.ink(i % 2 ? C.paper : C.paper2, 0, 0.06).d(x - w, x + w, y - hh, y + hh, 0.07, 0.076, 1); T.ink(C.seal, 0, 0.04).d(x - 0.02, x + 0.02, y + hh - 0.05, y + hh - 0.01, 0.076, 0.085).ink(0x776a50, 0, 0.1); for (let k = 0; k < 4; k++) T.d(x - w * 0.75, x + w * T.rng(0.3, 0.75), y + hh * 0.3 - k * 0.06, y + hh * 0.3 - k * 0.06 + 0.01, 0.076, 0.0775, 1); } }
  for (const z of [-11.6, 12.4]) { T.at(-7.6, 0, z, 0).ink(C.walnut2, SURF.wood, 0.07).d(-0.5, 0.5, 1.06, 1.12, -0.3, 0.3); for (const e of [-1, 1]) T.d(e * 0.42 - 0.04, e * 0.42 + 0.04, 0, 1.06, -0.24, 0.24); T.d(-0.42, 0.42, 0.3, 0.36, -0.04, 0.04); T.s(-0.5, 0.5, 0, 1.12, -0.3, 0.3); T.at(-7.6, 1.12, z).sheets(-0.1, 0, 0, 3).pot(0.36, 0, -0.1); }
  /* the letters: between the back windows, floor to string course, with steps on wheels before two of them */
  for (const z of [-13.05, -7.83, -2.61, 2.61, 7.83]) { T.at(X0, 0, z, Math.PI / 2); letters(T, 3.4, 3.7, 0.3, 0.2); }
  for (const z of BACK) { if (z < -15 || z > 12) continue; T.at(X0, 0, z, Math.PI / 2); T.ink(C.walnut, SURF.wood, 0.07).b(-0.85, 0.85, 0, 1.0, 0, 0.5); T.ink(C.walnut2, SURF.wood, 0.07); for (let j = 0; j < 4; j++) T.d(-0.78, 0.78, 0.08 + j * 0.23, 0.28 + j * 0.23, 0.5, 0.52); T.ink(C.brass, 0, 0.04); for (let j = 0; j < 4; j++) for (const e of [-1, 1]) T.d(e * 0.4 - 0.05, e * 0.4 + 0.05, 0.17 + j * 0.23, 0.19 + j * 0.23, 0.52, 0.55); T.at(X0, 1.0, z, Math.PI / 2).sheets(0.3, 0, 0.25, 4); if (Math.round(z) % 2) T.stick(-0.5, 0, 0.25); }
  for (const z of [-8.6, 3.3]) { T.at(X0 + 1.15, 0, z, Math.PI / 2).ink(C.pine2, SURF.wood, 0.08); for (let i = 0; i < 4; i++) { T.d(-0.32, 0.32, 0.36 * (i + 1) - 0.05, 0.36 * (i + 1), 0.45 - i * 0.3, 0.75 - i * 0.3); T.s(-0.32, 0.32, 0, 0.36 * (i + 1), 0.45 - i * 0.3, 0.75 - i * 0.3); } for (const e of [-1, 1]) { T.bar([e * 0.3, 0.05, 0.75], [e * 0.3, 1.4, -0.45], 0.03).bar([e * 0.3, 0.05, -0.42], [e * 0.3, 2.2, -0.42], 0.025); } T.bar([-0.3, 2.18, -0.42], [0.3, 2.18, -0.42], 0.025); }
  /* the clerks' desks, two and two, facing the counter, and sacks of the post by the wall */
  for (const [x, z] of [[-18.9, -5.2], [-18.9, 0], [-18.9, 5.2], [-18.9, 10.3]]) { T.at(x, 0, z, Math.PI / 2); desk(T, 1.7, z !== 0); T.chair(0, -0.75, -1); }
  for (const [x, z, s] of [[-16.2, -16.7, 1], [-15.3, -16.8, 0.85], [-15.75, -16.0, 0.75], [-22.5, 13.2, 0.9], [-21.8, 13.4, 0.8]]) sack(T, x, z, s, 0xa89468);
  /* the hearth in the north wall, a settle either side, wood stacked by it */
  T.at(-9, 0, -Z, 0); hearth(T); T.sign('horn', 0, 3.3, 0.43, 0.55); for (const e of [-1, 1]) T.at(-9 + e * 2.4, 0, -16.1, -e * Math.PI / 2).bench(1.9); T.at(-6.3, 0, -17.1).ink(0x5a422c, SURF.wood, 0.14); for (let i = 0; i < 14; i++) T.M.log(-0.1 + (i % 2) * 0.03, 0.1 + Math.floor(i / 5) * 0.17, -0.3 + (i % 5) * 0.17 + Math.floor(i / 5) * 0.05, 0.085, 0.45, 7, 1.57 * 0); T.s(-0.55, 0.4, 0, 0.55, -0.4, 0.5);
  fires.push({ x: -9, y: 0.4, z: -Z + 0.35, r: 0.8 }); T.at(0, 0, 0).pool(-9, 0.02, -15.6, 3, 1);
  /* lanterns: two rows, hung from the cross beams */
  for (const z of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) { T.at(0, 0, 0).hung(-7.6, 4.1, z, 5.98, 1.25); T.hung(-14.2, 3.9, z, 5.98, 1.25).hung(-20.4, 4.1, z, 5.98, 1.1); T.pool(-7.6, 0.03, z, 3.2, 0.75).pool(-12.7, 0.03, z, 2.6, 0.7).pool(-20.4, 0.03, z, 2.8, 0.7); }
  for (const z of [-10, 0, 10]) { T.lamp(lamps, -7.6, 3.6, z, 0.42, 15).lamp(lamps, -14.4, 3.2, z, 0.42, 14); } for (const z of [-7.5, 2.5, 9]) T.lamp(lamps, -20.6, 3.4, z, 0.4, 13);
  return T.mesh(ID + ':hall', g);
}
function sack(T, x, z, s, ink) { T.at(x, 0, z, x * 3 + z).ink(ink, SURF.cloth, 0.08).drum(0, 0, 0, 0.3 * s, 0.38 * s, 0.35 * s, 9, false, 0.7).drum(0, 0.35 * s, 0, 0.38 * s, 0.13 * s, 0.4 * s, 9, false, 1).drum(0, 0.75 * s, 0, 0.13 * s, 0.19 * s, 0.14 * s, 9, true, 1).ink(C.rope, 0, 0.05).drum(0, 0.72 * s, 0, 0.145 * s, 0.145 * s, 0.05 * s, 9, false); T.round(0, 0, 0.36 * s, 0, 0.8 * s); }
function desk(T, w, lit = true, slope = false) {   /* its front (the sitter's side) to -z; the frame's own */
  T.ink(C.walnut, SURF.wood, 0.06).d(-w / 2, w / 2, 0.7, 0.76, -0.42, 0.42); for (const e of [-1, 1]) { T.d(e * (w / 2 - 0.27) - 0.23, e * (w / 2 - 0.27) + 0.23, 0.05, 0.7, -0.36, 0.38); T.ink(C.walnut2, SURF.wood, 0.06); for (let j = 0; j < 3; j++) T.d(e * (w / 2 - 0.27) - 0.19, e * (w / 2 - 0.27) + 0.19, 0.1 + j * 0.2, 0.27 + j * 0.2, -0.38, -0.36); T.ink(C.brass, 0, 0.04); for (let j = 0; j < 3; j++) T.d(e * (w / 2 - 0.27) - 0.03, e * (w / 2 - 0.27) + 0.03, 0.17 + j * 0.2, 0.2 + j * 0.2, -0.41, -0.38); T.ink(C.walnut, SURF.wood, 0.06); }
  T.d(-w / 2 + 0.4, w / 2 - 0.4, 0.2, 0.7, 0.34, 0.37); T.s(-w / 2, w / 2, 0, 0.76, -0.42, 0.42); T.ink(C.felt, SURF.cloth, 0.04).d(-0.42, 0.42, 0.76, 0.765, -0.32, 0.2, 1);
  const o = T.o; T.at(o[0], o[1] + 0.765, o[2], o[3]); if (slope || T.rnd() < 0.6) T.open(0, 0, -0.1, T.rng(-0.12, 0.12)); else T.sheets(0, 0, -0.08, 5); T.sheets(-w / 2 + 0.3, 0, 0.1, 4).pot(0.55, 0, 0.12); if (lit) T.stick(w / 2 - 0.18, 0, 0.24, 0.18); T.ink(C.leather, 0, 0.1).d(-w / 2 + 0.12, -w / 2 + 0.42, 0, 0.05, 0.16, 0.36).ink(0x2c3a4a, 0, 0.1).d(-w / 2 + 0.14, -w / 2 + 0.4, 0.05, 0.1, 0.17, 0.35); T.at(o[0], o[1], o[2], o[3]);
}

/* ---------------- what is in the reading room ---------------- */
function bookcase(T, w, h) {
  T.ink(C.walnut, SURF.wood, 0.06).d(-w / 2, w / 2, 0, h, 0, 0.05, 0.6).d(-w / 2, -w / 2 + 0.07, 0, h, 0, 0.46).d(w / 2 - 0.07, w / 2, 0, h, 0, 0.46).d(-0.035, 0.035, 0, h, 0, 0.44).d(-w / 2, w / 2, 0, 0.16, 0, 0.5).d(-w / 2 - 0.1, w / 2 + 0.1, h, h + 0.1, 0, 0.56).d(-w / 2 - 0.05, w / 2 + 0.05, h + 0.1, h + 0.28, 0, 0.5);
  const n = Math.round((h - 0.2) / 0.42), dy = (h - 0.16) / n; for (let j = 0; j < n; j++) { const y = 0.16 + dy * j; T.ink(C.walnut2, SURF.wood, 0.06); if (j) T.d(-w / 2, w / 2, y - 0.03, y, 0.05, 0.44, 0.8);
    for (const [a, b] of [[-w / 2 + 0.08, -0.04], [0.045, w / 2 - 0.08]]) { const r = T.rnd(); if (r < 0.14) { for (let k = 0; k < 7; k++) { const x = a + 0.1 + k * (b - a - 0.2) / 6; T.ink(k % 2 ? C.paper : C.paper2, 0, 0.08).bar([x, y + 0.06, 0.08], [x, y + 0.06, T.rng(0.36, 0.42)], 0.04).bar([x + 0.05, y + 0.14, 0.08], [x + 0.05, y + 0.14, T.rng(0.34, 0.42)], 0.04); } } else T.books(a, b - (r < 0.4 ? T.rng(0.2, 0.6) : 0), y, 0.08, 0.38, dy - 0.05, 0.97); } }
  T.s(-w / 2, w / 2, 0, h + 0.28, 0, 0.48);
}
function chart(T, w, h, seed) {   /* a map in the frame's plane, w by h, lying flat (y up): three small islands, roads and a border, no words */
  T.ink(C.paper2, 0, 0.02).d(-w / 2, w / 2, 0, 0.008, -h / 2, h / 2, 1).ink(0x8fa6a2, 0, 0.02).d(-w / 2 + 0.08, w / 2 - 0.08, 0.008, 0.01, -h / 2 + 0.08, h / 2 - 0.08, 1);
  const k = Math.min(w, h); for (const [cx, cz, r, ink] of [[0.02, 0.2, 0.27, 0xb8b07a], [-0.3, -0.22, 0.19, 0xa8a89a], [0.3, -0.2, 0.18, 0xc8b078]]) { const P = [], n = 18; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = r * k * (0.75 + 0.2 * Math.sin(a * 2 + seed) + 0.16 * Math.sin(a * 5 + seed * 2)); P.push([cx * w + Math.cos(a) * q * 1.2, cz * h + Math.sin(a) * q]); }
    for (const [s, y, c] of [[1.08, 0.0108, 0x6f8a88], [1, 0.012, ink]]) { T.ink(c, 0, 0.02); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], X = cx * w, Zc = cz * h; T.K.T([X, y, Zc], [X + (a[0] - X) * s, y, Zc + (a[1] - Zc) * s], [X + (b[0] - X) * s, y, Zc + (b[1] - Zc) * s], [0, 1, 0]); } }
    T.ink(0x7a5a3a, 0, 0.05); for (let i = 0; i < 5; i++) { const x = cx * w + T.rng(-0.5, 0.5) * r * k, z = cz * h + T.rng(-0.4, 0.4) * r * k, q = 0.045 * k * 0.5; T.K.T([x - q, 0.0135, z + q * 0.7], [x + q, 0.0135, z + q * 0.7], [x, 0.0135, z - q], [0, 1, 0]); } T.ink(C.seal, 0, 0.03); let px = cx * w - r * k * 0.7, pz = cz * h; for (let i = 0; i < 9; i++) { const nx = px + r * k * 0.16, nz = cz * h + Math.sin(i * 1.3 + seed) * r * k * 0.24; T.bar([px, 0.0145, pz], [nx, 0.0145, nz], 0.0022 * k); px = nx; pz = nz; } }
}
function hungMap(T, y, w, h, seed) {   /* the same, on a wall: the frame tipped up by drawing it in x and y */
  const M = T.M, keep = M.m.clone(); T.ink(C.walnut, SURF.wood, 0.05).d(-w / 2 - 0.09, w / 2 + 0.09, y - h / 2 - 0.09, y + h / 2 + 0.09, 0, 0.05); M.m.multiply(new THREE.Matrix4().makeTranslation(0, y, 0.05)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); chart(T, w, h, seed); M.m.copy(keep);
}
function chandelier(T, x, y, z, top, r) {
  T.at(x, y, z).ink(C.iron, 0, 0.03); const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; T.bar([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(b) * r, 0, Math.sin(b) * r], 0.04); } for (let i = 0; i < 4; i++) { const a = i * 1.571; T.bar([Math.cos(a) * r, 0, Math.sin(a) * r], [0, 1.5, 0], 0.014).bar([Math.cos(a) * r, 0, Math.sin(a) * r], [0, 0, 0], 0.025); } T.d(-0.02, 0.02, 1.5, top - y, -0.02, 0.02, 1);
  T.ink(C.brass, 0, 0.04).drum(0, -0.14, 0, 0.03, 0.12, 0.16, 8); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283, c = Math.cos(a) * r, s = Math.sin(a) * r; T.ink(C.brass, 0, 0.04).drum(c, 0.04, s, 0.03, 0.07, 0.04, 6); T.candle(c, 0.08, s, 0.2); }
  T.round(0, 0, r, -0.06, 0.06);
}
function reading(T, g, lamps, fires) {
  /* a writing desk at each window that looks on the square, its light from the left and before it */
  for (const z of BAYS) { if (z === 15) continue; const x = Math.abs(z) < PZ ? XP : XU; T.at(x - 0.75, U, z, Math.PI / 2); desk(T, 1.9, true, true); T.chair(0, -0.78, -1); }
  /* the map table, 5.6 m by 2.4, with the great map on it, held at its corners */
  T.at(-7.6, U, 0, Math.PI / 2); T.ink(C.walnut, SURF.wood, 0.05).d(-2.8, 2.8, 0.78, 0.86, -1.2, 1.2).d(-2.62, 2.62, 0.6, 0.78, -1.05, 1.05); for (const x of [-2.4, 0, 2.4]) for (const z of [-0.85, 0.85]) T.drum(x, 0, z, 0.1, 0.07, 0.3, 8).drum(x, 0.3, z, 0.06, 0.1, 0.3, 8); T.d(-2.4, 2.4, 0.12, 0.18, -0.06, 0.06); T.s(-2.8, 2.8, 0, 0.86, -1.2, 1.2);
  T.at(-7.6, U + 0.86, 0, Math.PI / 2); chart(T, 4.2, 2.1, 1.7); for (const [x, z] of [[-2, -0.95], [2, -0.95], [-2, 0.95], [2, 0.95]]) T.ink(C.brass, 0, 0.05).drum(x, 0.01, z, 0.07, 0.05, 0.08, 8); T.stick(-2.5, 0, 0.7, 0.2).stick(2.5, 0, -0.7, 0.24).open(2.45, 0, 0.6, 0.4).sheets(-2.45, 0, -0.5, 5); T.ink(C.brass, 0, 0.05).bar([0.35, 0.02, 0.2], [0.5, 0.26, 0.05], 0.008).bar([0.65, 0.02, -0.1], [0.5, 0.26, 0.05], 0.008); for (let i = 0; i < 6; i++) { const x = T.rng(-1.5, 1.5), z = T.rng(-0.7, 0.7); T.ink(i % 2 ? C.seal : 0x24405a, 0, 0.05).drum(x, 0.01, z, 0.035, 0.02, 0.06, 8).drum(x, 0.07, z, 0.026, 0, 0.05, 8); }
  for (const [x, z] of [[-9.6, -1.9], [-9.7, 0.2], [-9.6, 2], [-5.6, -1.9], [-5.6, 2.1]]) T.at(x, U, z).stool(0, 0);
  T.at(-7.6, U, 0).ink(0x5a1a18, SURF.cloth, 0.04).d(-3.2, 3.2, 0, 0.012, -4.6, 4.6, 1, 2).ink(C.gold, SURF.cloth, 0.04).d(-2.95, 2.95, 0.012, 0.015, -4.35, 4.35, 1, 2).ink(0x2c3448, SURF.cloth, 0.04).d(-2.85, 2.85, 0.015, 0.018, -4.25, 4.25, 1, 2);
  /* long tables under the lamps, north and south, with places at them */
  for (const z of [-9.6, 8.6]) { T.at(-8.2, U, z, 0); T.ink(C.walnut2, SURF.wood, 0.06).d(-2.4, 2.4, 0.7, 0.77, -0.6, 0.6); for (const e of [-1, 1]) T.d(e * 2.1 - 0.06, e * 2.1 + 0.06, 0, 0.7, -0.5, 0.5).d(e * 2.1 - 0.09, e * 2.1 + 0.09, 0, 0.09, -0.58, 0.58); T.d(-2.1, 2.1, 0.22, 0.3, -0.04, 0.04); T.s(-2.4, 2.4, 0, 0.77, -0.6, 0.6); for (const x of [-1.5, 0, 1.5]) { T.chair(x, 0.95, 1).chair(x, -0.95, -1); }
    T.at(-8.2, U + 0.77, z); for (const x of [-1.5, 0, 1.5]) for (const e of [-1, 1]) if (T.rnd() < 0.75) T.open(x + T.rng(-0.1, 0.1), 0, e * 0.3, T.rng(-0.2, 0.2) + (e > 0 ? 0 : 3.14)); else T.sheets(x, 0, e * 0.3, 4); T.stick(-0.75, 0, 0, 0.2).stick(0.8, 0, 0, 0.14).pot(-1.05, 0, 0.1).pot(1.1, 0, -0.05); for (const [x, n] of [[-2.1, 3], [2.05, 5]]) for (let k = 0; k < n; k++) T.ink([C.leather, 0x2c3a4a, 0x5a2018][k % 3], 0, 0.1).d(x - 0.15 + T.rng(-0.02, 0.02), x + 0.15, k * 0.055, k * 0.055 + 0.05, -0.12, 0.1); }
  /* books: between the back windows, five metres of them, a ladder on a rail; and low cases under the windows */
  for (const z of [-13.05, -7.83, -2.61, 2.61, 7.83]) { T.at(X0, U, z, Math.PI / 2); bookcase(T, 3.36, 4.6); }
  T.ink(C.brass, 0, 0.04).bar([-8.5, 3.9, 0.66], [8.5, 3.9, 0.66], 0.02); for (const z of [-7.2, 3.4]) { T.at(X0, U, z, Math.PI / 2).ink(C.walnut2, SURF.wood, 0.07); for (const e of [-1, 1]) T.bar([e * 0.24, 0, 1.4], [e * 0.24, 4.0, 0.68], 0.028); for (let i = 1; i < 12; i++) { const u = i / 12; T.bar([-0.24, 4 * u, 1.4 - 0.72 * u], [0.24, 4 * u, 1.4 - 0.72 * u], 0.018); } T.s(-0.28, 0.28, 0, 1.6, 1.05, 1.42).s(-0.28, 0.28, 1.6, 3.9, 0.68, 1.1); }
  for (const z of BACK) { if (Math.abs(z) > 13) continue; T.at(X0, U, z, Math.PI / 2); T.ink(C.walnut, SURF.wood, 0.06).d(-0.9, 0.9, 0.96, 1.04, 0, 0.5).d(-0.9, 0.9, 0, 0.12, 0, 0.46).d(-0.9, 0.9, 0.12, 0.96, 0, 0.05).d(-0.9, -0.84, 0.12, 0.96, 0, 0.44).d(0.84, 0.9, 0.12, 0.96, 0, 0.44).d(-0.84, 0.84, 0.52, 0.55, 0.05, 0.42); T.books(-0.82, 0.8, 0.12, 0.08, 0.36, 0.36).books(-0.82, 0.5, 0.55, 0.08, 0.36, 0.36); T.s(-0.9, 0.9, 0, 1.04, 0, 0.48); }
  /* the library's own tables, behind the columns: chests of flat drawers for maps, one drawer pulled, rolls in bins; a globe */
  for (const z of [-10.2, -4.9, 5.1]) { T.at(-18.6, U, z, 0); T.ink(C.walnut, SURF.wood, 0.06).b(-0.75, 0.75, 0, 0.98, -1.1, 1.1); T.ink(C.walnut2, SURF.wood, 0.06); for (let j = 0; j < 7; j++) for (const e of [-1, 1]) T.d(e > 0 ? 0.75 : -0.77, e > 0 ? 0.77 : -0.75, 0.08 + j * 0.125, 0.19 + j * 0.125, -1.04, 1.04); T.ink(C.brass, 0, 0.04); for (let j = 0; j < 7; j++) for (const e of [-1, 1]) for (const q of [-0.5, 0.5]) T.d(e * 0.785 - 0.015, e * 0.785 + 0.015, 0.125 + j * 0.125, 0.145 + j * 0.125, q - 0.06, q + 0.06); T.at(-18.6, U + 0.98, z, Math.PI / 2); chart(T, 1.5, 1.0, z); T.stick(0.85, 0, 0.3); T.ink(C.paper, 0, 0.06).bar([-0.95, 0.04, -0.4], [-0.95, 0.04, 0.4], 0.04); }
  T.at(-18.6, U, 0.1); T.ink(C.walnut, SURF.wood, 0.06); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; T.bar([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [Math.cos(a) * 0.58, 0.95, Math.sin(a) * 0.58], 0.035); } for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, b = (i + 1) / 20 * 6.283; T.bar([Math.cos(a) * 0.62, 0.95, Math.sin(a) * 0.62], [Math.cos(b) * 0.62, 0.95, Math.sin(b) * 0.62], 0.04); }
  { const R = 0.52, at = (a, e, r) => [Math.cos(a) * Math.cos(e) * r, 1.05 + Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r]; for (let j = 0; j < 14; j++) for (let i = 0; i < 28; i++) { const P = (u, v) => at(u / 28 * 6.2832, (v / 14 - 0.5) * Math.PI, R), m = P(i + 0.5, j + 0.5), n = [m[0], m[1] - 1.05, m[2]]; T.ink(0x5f7f84, 0, 0.02); if (j === 0) T.K.T(P(i, 0), P(i + 1, 1), P(i, 1), n); else if (j === 13) T.K.T(P(i, 13), P(i + 1, 13), P(i, 14), n); else T.K.Q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), n); }
    /* three islands as the canon has them (docs/lore_canon.md, 1), and as the library's globe does: the home island south, the Mark north-west, Aurenne north-east; all the rest the sea */
    for (const [a, e, r, land] of [[0.05, 0.2, 0.34, 0x8a8a52], [0.45, 0.8, 0.24, 0x9a9a90], [-0.37, 0.73, 0.22, 0xb09050]]) for (const [grow, up, ink] of [[1.1, 1.008, 0x486a70], [1, 1.014, land]]) { T.ink(ink, 0, 0.02); const N = 22, P = (u, k) => { const w = u / N * 6.2832, q = r * k * grow * (1 + 0.16 * Math.sin(w * 3 + a * 9) + 0.09 * Math.sin(w * 7 + e * 9)); return at(a + Math.cos(w) * q / Math.cos(e), e + Math.sin(w) * q, R * up); }; const c = at(a, e, R * up), n = [c[0], c[1] - 1.05, c[2]]; for (let u = 0; u < N; u++) { T.K.T(c, P(u, 0.5), P(u + 1, 0.5), n); T.K.Q(P(u, 0.5), P(u + 1, 0.5), P(u + 1, 1), P(u, 1), n); } }
    T.ink(C.brass, 0, 0.04).drum(0, 1.56, 0, 0.03, 0.02, 0.12, 8); T.round(0, 0, 0.62, 0, 1.0).round(0, 0, 0.4, 1.0, 1.55); }
  for (const [x, z] of [[-20.8, -12.6], [-16.7, 11.9], [-3.2, -16.6], [-13.4, -16.7]]) { T.at(x, U, z).ink(C.leather, SURF.wood, 0.08).drum(0, 0, 0, 0.24, 0.29, 0.55, 10, false).ink(0x1c140e, 0, 0.02).drum(0, 0.3, 0, 0.26, 0.26, 0.01, 10); for (let k = 0; k < 9; k++) { const a = T.rng(0, 6.28), r = T.rng(0.02, 0.17); T.ink(k % 2 ? C.paper : C.paper2, 0, 0.08).bar([Math.cos(a) * r * 0.6, 0.1, Math.sin(a) * r * 0.6], [Math.cos(a) * r * 1.3, T.rng(0.8, 1.15), Math.sin(a) * r * 1.3], 0.035); } T.round(0, 0, 0.28, 0, 0.8); }
  /* the north wall: a hearth between two great hung maps. The south: the stair's well, a map over it, banners */
  T.at(-7.6, U, -Z, 0); hearth(T); for (const x of [-6, 6.4]) { T.at(x < 0 ? -13.2 : -2.9, U, -Z, 0); hungMap(T, 3.2, x < 0 ? 5.6 : 3.4, x < 0 ? 3.4 : 2.6, x); } T.at(-7.6, U, -Z).sign('horn', 0, 3.4, 0.43, 0.7); for (const e of [-1, 1]) { T.at(-7.6 + e * 1.9, U, -15.4, -e * (Math.PI / 2 - 0.3)); armchair(T); }
  fires.push({ x: -7.6, y: U + 0.4, z: -Z + 0.35, r: 0.8 }); T.at(0, U, 0).pool(-7.6, 0.02, -15.4, 3, 1);
  T.at(-14.5, U, Z, Math.PI); hungMap(T, 3.6, 6.6, 3.6, 4.4); for (const z of [-20.8]) T.at(z, U, Z, Math.PI).banner(0, 6.3, 0, 1.2, 4, 'horn'); T.at(-8.2, U, Z, Math.PI).banner(0, 6.3, 0, 1.2, 4, 'horn'); T.at(-4.4, U, Z, Math.PI); bookcase(T, 5.2, 3.3);
  T.at(-4.4, U + 3.58, Z, Math.PI).ink(C.wall, 0, 0.03).drum(-1.6, 0, 0.25, 0.14, 0.1, 0.18, 10).drum(-1.6, 0.18, 0.25, 0.1, 0.14, 0.12, 10).ink(0x6a7a6a, 0, 0.04).drum(1.7, 0, 0.25, 0.1, 0.18, 0.28, 10).drum(1.7, 0.28, 0.25, 0.18, 0.08, 0.2, 10);
  /* three rings of candles over it all */
  for (const z of [-9.6, 0, 8.6]) { chandelier(T, -7.9, U + 3.9, z, H2 - 0.6, 1.35); T.lamp(lamps, 0, -0.35, 0, 0.85, 19); T.at(0, U, 0).pool(-7.9, 0.03, z, 5.5, 1); }
  for (const z of [-12.6, -2.5, 7.5]) { T.at(-18.9, U, z).hung(0, 3.4, 0, H2 - U - 0.6, 1.3).lamp(lamps, 0, 2.9, 0, 0.45, 13); T.at(0, U, 0).pool(-18.9, 0.03, z, 3, 0.8); }
  return T.mesh(ID + ':reading', g);
}
function armchair(T) { T.ink(0x6a2420, SURF.cloth, 0.05).d(-0.36, 0.36, 0.18, 0.45, -0.34, 0.36).d(-0.36, 0.36, 0.45, 1.15, -0.4, -0.26).d(-0.44, -0.32, 0.18, 0.66, -0.38, 0.36).d(0.32, 0.44, 0.18, 0.66, -0.38, 0.36).ink(C.walnut, SURF.wood, 0.06); for (const i of [-1, 1]) for (const j of [-1, 1]) T.d(i * 0.38 - 0.03, i * 0.38 + 0.03, 0, 0.18, j * 0.32 - 0.03, j * 0.32 + 0.03); T.s(-0.44, 0.44, 0, 0.45, -0.4, 0.36).s(-0.36, 0.36, 0.45, 1.15, -0.4, -0.26); for (const e of [-1, 1]) T.s(e * 0.38 - 0.06, e * 0.38 + 0.06, 0.45, 0.66, -0.38, 0.36); }

/* ---------------- what it stands on ---------------- */
function below(T, g, lamps) {
  const old = 0x8e9096, old2 = 0x787a82, cut = 0x2c2a26, { K } = T, seam = -13;
  const pts = [[V.x + 5.3, V.y + 1.5, V.z + 4.2, 4.6], [V.x - 5.6, V.y + 1.6, V.z + 3.6, 3.8], [V.x + 5.2, V.y + 1.6, V.z - 4.9, 3.4], [V.x - 6.2, V.y + 1.7, V.z - 3.2, 3.4], [V.x - 0.7, D.y1 + 2.0, D.zc - 0.9, 3.4]];
  const lit = { x: pts[0][0], y: pts[0][1], z: pts[0][2], r: pts[0][3], base: 0.08, also: pts.slice(1).map(([x, y, z, r]) => ({ x, y, z, r, base: 0.05 })) };
  const pale = () => T.ink(C.ground2, SURF.slab, 0.05), stone = () => T.ink(T.rnd() < 0.5 ? old : old2, SURF.stone, 0.24);
  /* the lobby behind the door and the first flight, going down east: pale and squared to x -13, and then not */
  T.at(0, 0, 0); pale(); const zb = D.zc - D.hw, zf = D.zc + D.hw;
  T.d(D.lx0 - 0.4, D.x0, -0.3, 0, zb, -Z); T.b(D.lx0 - 0.4, D.lx0, -0.3, 2.8, zb - 0.4, zf + 0.0); T.d(D.x - 0.6, D.x + 0.6, 0, 0.004, -Z - 0.4, -Z); T.b(D.lx0 - 0.4, D.x0, 2.7, 3.2, zb - 0.4, zf);
  T.wall({ x0: D.lx0, x1: D.lx0 + 0.01, y0: 0, y1: 0.01, ink: C.ground2, surf: SURF.slab });
  T.b(D.lx0, D.x0, -0.3, 2.7, zb - 0.4, zb); T.b(D.lx0 - 0.4, D.x - 0.6, -0.3, 2.7, zf, zf + 0.02); T.b(D.x + 0.6, D.x0, -0.3, 2.7, zf, zf + 0.02);
  const slope = (x) => mixk(0, D.y1, (x - D.x0) / (D.x1 - D.x0));
  T.at(D.x0, 0, D.zc).stair(seam - D.x0, slope(seam), 2 * D.hw, { ink: C.ground2, floor: false });
  T.M.lit = lit; T.at(seam, slope(seam), D.zc); stone(); T.stair(D.x1 - seam, D.y1 - slope(seam), 2 * D.hw, { ink: old, surf: SURF.stone, floor: false }); T.M.lit = null;
  /* its walls and its roof, in lengths; the roof goes down in lintels, each solid where it is drawn */
  T.at(0, 0, 0); for (let x = D.x0; x < D.x2 - 0.01;) { let x1 = Math.min(x + 1.16, D.x2); if (x < seam && x1 > seam) x1 = seam; const y = slope(x1), o = x >= seam - 0.01; T.M.lit = o ? lit : null; const top = slope(x) + 2.75 + (o ? 0.1 : 0), sk = o ? 0.06 : 0;
    if (o) stone(); else pale(); T.b(x, x1, y - 0.6, top + 0.5, zb - 0.5, zb - (o ? T.rng(0, sk) : 0)); if (!(x1 > D.x1 + 0.01)) { if (o) stone(); T.b(x, x1, y - 0.6, top + 0.5, zf + (o ? T.rng(0, sk) : 0), zf + 0.5); } else if (o) { stone(); T.b(x, x1, D.y1 + 2.7, top + 0.5, zf, zf + 0.5); }
    if (o) stone(); else T.ink(C.trim, SURF.slab, 0.04); T.b(x, x1, top, top + 1.0, zb - 0.1, zf + 0.1); x = x1; }
  /* where the one stone stops and the other starts: a dressed arch-ring's edge, and a step of rubble in the wall */
  T.M.lit = null; T.ink(C.trim, SURF.plain, 0.04); for (const e of [-1, 1]) T.d(seam - 0.24, seam, slope(seam) - 0.2, slope(seam) + 2.8, D.zc + e * (D.hw - 0.05) - 0.05, D.zc + e * (D.hw - 0.05) + 0.05); T.d(seam - 0.24, seam, slope(seam) + 2.62, slope(seam) + 2.8, zb, zf);
  T.M.lit = lit; T.at(0, 0, 0); stone(); T.b(D.x2, D.x2 + 0.5, D.y1 - 0.6, D.y1 + 3.3, zb - 0.5, zf + 0.5); T.d(D.x1 - 0.02, D.x2, D.y1 - 0.5, D.y1, zb, zf);
  /* the second flight, south, to the vault's door */
  const S2 = V.y - D.y1, hw = 1.1, run = D.z1 - D.z0, sl = (z) => mixk(D.y1, V.y, (z - D.z0) / run); T.at(V.x, D.y1, D.z0, -Math.PI / 2).stair(run, S2, 2 * hw, { ink: old, surf: SURF.stone, floor: false });
  T.at(0, 0, 0); for (let z = zf; z < -V.R - 0.3; z += 1.1) { const z1 = Math.min(z + 1.1, -V.R - 0.2), y = sl(z1), top = sl(z) + 2.8; for (const e of [-1, 1]) { stone(); const q = T.rng(0, 0.06), a = V.x + e * (hw + q), b = V.x + e * (hw + 0.6); T.b(Math.min(a, b), Math.max(a, b), y - 0.6, top + 0.5, z, z1); } stone(); T.b(V.x - hw - 0.1, V.x + hw + 0.1, top, top + 1.0, z, z1); }
  stone(); T.d(V.x - hw, V.x + hw, V.y - 0.4, V.y, D.z1, -V.R + 0.6); T.ink(old, SURF.stone, 0.08).d(D.x1 - 0.1, D.x2, D.y1 - 0.5, D.y1 - 0.01, zf - 0.02, zf + 0.12);

  /* the vault: fifteen bays round it. The one to the north is the way in; each of the others is a press cut in the rock */
  const half = V.R * Math.tan(Math.PI / V.n), h = 3.2, top = 4.3;
  for (let i = 0; i < V.n; i++) {
    const a = i / V.n * Math.PI * 2, f = -V.R; T.at(V.x, V.y, V.z, -a);
    /* the pier between this bay and the next, rough, leaning a little into the room at its head */
    T.at(V.x, V.y, V.z, -(a + Math.PI / V.n)); stone(); T.d(-0.52, 0.52, -0.3, 0.5, f / Math.cos(Math.PI / V.n) - 0.9, f / Math.cos(Math.PI / V.n) + 0.36); stone(); T.d(-0.45, 0.45, 0.5, top, f / Math.cos(Math.PI / V.n) - 0.9, f / Math.cos(Math.PI / V.n) + 0.26); T.s(-0.5, 0.5, 0, top, f / Math.cos(Math.PI / V.n) - 0.9, f / Math.cos(Math.PI / V.n) + 0.3);
    T.ink(cut, 0, 0.05); { const zf2 = f / Math.cos(Math.PI / V.n) + 0.262; for (let k = 0; k < 5; k++) { const y = 1.5 + k * 0.32, e = k % 2 ? 1 : -1; T.bar([-0.16 * e, y, zf2], [0.16 * e, y + 0.32, zf2], 0.016).bar([0.16 * e, y, zf2 - 0.004], [-0.16 * e, y + 0.32, zf2 - 0.004], 0.016); } }
    T.at(V.x, V.y, V.z, -a); const w = half - 0.4, zk = f - V.deep;
    if (i === 0) { stone(); T.b(-w - 0.1, -hw + 0.02, 0, 2.8, f - 0.7, f + 0.05); stone(); T.b(hw - 0.02, w + 0.1, 0, 2.8, f - 0.7, f + 0.05); stone(); T.b(-w - 0.1, w + 0.1, 2.8, top, f - 0.9, f + 0.12); braid(T, -w * 0.9, w * 0.9, 3.45, f + 0.125, cut); continue; }
    T.ink(old2, SURF.stone, 0.08).d(-w - 0.2, w + 0.2, -0.1, top, zk - 0.4, zk, 0.7); for (const e of [-1, 1]) T.d(e > 0 ? w : -w - 0.2, e > 0 ? w + 0.2 : -w, 0, h, zk, f, 0.8);
    stone(); T.d(-w - 0.1, w + 0.1, h, top, zk, f + 0.08); stone(); T.d(-w, w, 0, 0.42, zk, f + 0.06); for (const y of [1.05, 1.75, 2.45]) { stone(); T.d(-w, w, y - 0.1, y, zk, f - 0.05); }
    T.s(-w - 0.2, w + 0.2, 0, top, zk - 0.4, f - 0.05); T.s(-w, w, 0, 0.42, zk, f + 0.06); braid(T, -w, w, 3.68, f + 0.085, cut);
    for (const y of [0.42, 1.05, 1.75, 2.45]) keep(T, -w + 0.06, w - 0.06, y, zk + 0.06, f - 0.1, i);
  }
  /* its roof: seven rings of stone, each stepping in over the last, to a round slab with nothing on it */
  const rr = [V.R + 0.5, 7.35, 6.2, 5.0, 3.75, 2.45, 1.2], ys = [top, 5.15, 5.95, 6.65, 7.25, 7.7, 7.95], N = 30;
  for (let k = 0; k < rr.length; k++) for (let i = 0; i < N; i++) { const r1 = rr[k], r0 = rr[k + 1] || 0, P = (r, j) => { const a = j / N * Math.PI * 2; return [Math.sin(a) * r, -Math.cos(a) * r]; }, a = P(r1, i), b = P(r1, i + 1), c = P(r0, i + 1), d = P(r0, i), y = ys[k], up = ys[k + 1]; T.at(V.x, V.y, V.z); stone();
    if (r0) { K.Q([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, -1, 0], 0.55, 0.55, 0.9, 0.9); K.Q([d[0], y, d[1]], [c[0], y, c[1]], [c[0], up, c[1]], [d[0], up, d[1]], [-c[0] - d[0], 0, -c[1] - d[1]], 0.95, 0.95, 0.6, 0.6); if (i % 2 === 0) { const m = (i + 1) / N * Math.PI * 2; T.at(V.x, V.y, V.z, -m); const wd = r1 * Math.tan(Math.PI * 2 / N) + 0.02; T.s(-wd, wd, y, top + 5, -r1 - 0.2, -r0 * Math.cos(Math.PI * 2 / N), false); } }
    else K.T([a[0], y, a[1]], [b[0], y, b[1]], [0, y, 0], [0, -1, 0]); }
  T.at(V.x, V.y, V.z).s(-1.3, 1.3, ys[6], top + 5, -1.3, 1.3, false);
  /* the floor: rings of flags; the carved ring, 3.1 to 4.4 m out: a braid of two strands between two lines, and a cut across at
     each crossing. From the door to its middle, and round the inside, feet have worn it out of the stone */
  const FR = [0, 1.1, 2.1, 3.0, 4.5, 5.7, 7.0, 8.9]; for (let k = 0; k + 1 < FR.length; k++) { const n = Math.max(6, Math.round(FR[k + 1] * 3.2)), m = Math.max(1, Math.ceil(36 / n)); for (let i = 0; i < n; i++) { T.at(V.x, V.y, V.z).ink(k === 3 ? 0xa09f9a : [old, old2, 0x83858c][Math.floor(T.rnd() * 3)], SURF.plain, 0.12); const y = k === 3 ? 0 : -T.rnd() * 0.02; for (let j = 0; j < m; j++) { const g0 = (i + j / m) / n * 6.2832 + (j ? 0 : 0.012 / Math.max(1, FR[k])), g1 = (i + (j + 1) / m) / n * 6.2832, r0 = FR[k] + 0.015, r1 = FR[k + 1] - 0.015, P = (r, a) => [Math.sin(a) * r, y, -Math.cos(a) * r]; K.Q(P(r0, g0), P(r1, g0), P(r1, g1), P(r0, g1), [0, 1, 0]); } } } T.ink(0x2a2925, 0, 0.03).d(-V.R - 0.9, V.R + 0.9, -0.3, -0.03, -V.R - 0.9, V.R + 0.9, 1);
  const worn = (a, r) => { const x = Math.sin(a) * r, z = -Math.cos(a) * r; return Math.max(0, 1 - Math.abs(x + 0.25 * Math.sin(z)) / 1.25) * (z < 0 ? 1 : 0.35) + 0.32 * Math.max(0, Math.sin(a * 3 + 1.1)) * Math.max(0, 1 - (r - 3.1)); };
  const groove = (a0, r0, a1, r1, w) => { const am = (a0 + a1) / 2, q = worn(am, (r0 + r1) / 2), k = 1 - q; if (k < 0.2 || T.rnd() < q * 0.5) return; T.ink(k > 0.75 ? 0x2c2a24 : k > 0.45 ? 0x4c483e : 0x746e60, 0, 0.06); const P = (r, a) => [Math.sin(a) * r, 0.006, -Math.cos(a) * r], p = P(r0, a0), s = P(r1, a1), dx = s[0] - p[0], dz = s[2] - p[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w * k, nz = dx / L * w * k; K.Q([p[0] - nx, 0.006, p[2] - nz], [s[0] - nx, 0.006, s[2] - nz], [s[0] + nx, 0.006, s[2] + nz], [p[0] + nx, 0.006, p[2] + nz], [0, 1, 0]); };
  { T.at(V.x, V.y, V.z); const n = 216, wv = 18; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; for (const r of [3.1, 3.2, 4.3, 4.4]) groove(a, r, b, r, 0.022); for (const e of [-1, 1]) { const at = (q) => 3.75 + e * 0.38 * Math.sin(q * wv); const ph = ((a * wv / Math.PI) % 2 + 2) % 2, gap = e > 0 ? ph < 0.14 || ph > 1.86 : Math.abs(ph - 1) < 0.14; if (!gap) { groove(a, at(a) - 0.05, b, at(b) - 0.05, 0.02); groove(a, at(a) + 0.05, b, at(b) + 0.05, 0.02); } } }
    for (let i = 0; i < wv * 2; i++) { const a = (i + 0.5) / (wv * 2) * 6.2832; groove(a, 3.68, a, 3.82, 0.03); if (i % 3 === 0) { groove(a - 0.02, 4.44, a - 0.02, 4.7, 0.022); groove(a + 0.02, 4.44, a + 0.02, 4.7, 0.022); } } }
  /* what somebody has brought down: a table and a chair, a book open on it, two lamps; candles on the ledges; a ladder; a chest at the far side */
  T.M.lit = lit; T.at(V.x + 5.6, V.y, V.z + 3.4, -Math.PI / 2 - 0.55); T.ink(C.walnut2, SURF.wood, 0.08).d(-0.9, 0.9, 0.7, 0.76, -0.42, 0.42); for (const i of [-1, 1]) for (const j of [-1, 1]) T.d(i * 0.8 - 0.04, i * 0.8 + 0.04, 0, 0.7, j * 0.34 - 0.04, j * 0.34 + 0.04); T.s(-0.9, 0.9, 0, 0.76, -0.42, 0.42); T.chair(0.1, -0.8, -1); { const o = [...T.o]; T.at(o[0], o[1] + 0.76, o[2], o[3]).open(0.05, 0, -0.1, 0.1).sheets(-0.5, 0, 0.05, 5).pot(0.42, 0, 0.1); oil(T, 0.68, 0, 0.15); T.ink(0x9a9484, SURF.stone, 0.06); T.M.box(-0.5, 0.05, 0.22, 0.16, 0.05, 0.11, 0.3, 1); T.lamp(lamps, 0.6, 0.55, 0.1, 0.5, 13); }
  for (const [i, x] of [[12, 0.3], [2, -0.2], [13, -0.3], [9, 0.4]]) { const a = i / V.n * Math.PI * 2; T.at(V.x, V.y + 0.42, V.z, -a); for (let k = 0; k < 4; k++) T.candle(x + k * 0.1 - 0.15, 0, -V.R - 0.02 - (k % 2) * 0.07, [0.22, 0.1, 0.28, 0.16][k]); T.ink(C.wax, 0, 0.03).drum(x, 0, -V.R - 0.04, 0.24, 0.16, 0.012, 9); if (i !== 13) T.lamp(lamps, x, 0.7, -V.R + 0.35, 0.34, 10); }
  T.at(V.x - 0.7, D.y1, D.zc - 0.93); T.ink(old, SURF.stone, 0.06).b(-0.2, 0.2, 1.3, 1.42, -0.2, 0.12); oil(T, 0, 1.42, 0); T.lamp(lamps, 0, 1.9, 0.25, 0.4, 10);
  { const a = 4 / V.n * Math.PI * 2; T.at(V.x, V.y, V.z, -a); T.ink(C.pine2, SURF.wood, 0.1); for (const e of [-1, 1]) T.bar([e * 0.22 + 0.4, 0, -V.R + 1.0], [e * 0.22 + 0.4, 3.0, -V.R + 0.14], 0.03); for (let k = 1; k < 9; k++) T.bar([0.18, k * 0.33, -V.R + 1.0 - k * 0.095], [0.62, k * 0.33, -V.R + 1.0 - k * 0.095], 0.02); T.s(0.15, 0.65, 0, 1.5, -V.R + 0.5, -V.R + 1.05).s(0.15, 0.65, 1.5, 3.0, -V.R + 0.1, -V.R + 0.6); }
  /* what has fallen: a shelf's stone, sherds, a leaf or two */
  for (const [a, r] of [[2.3, 7.2], [3.9, 7.0], [5.0, 6.9], [1.0, 7.3]]) { T.at(V.x + Math.sin(a) * r, V.y, V.z - Math.cos(a) * r, a * 2); stone(); T.M.box(0, 0.07, 0, 0.3, 0.07, 0.2, 0.3); T.M.box(0.4, 0.05, 0.2, 0.12, 0.05, 0.1, 1); T.s(-0.3, 0.3, 0, 0.14, -0.2, 0.2); T.sheets(-0.4, 0.002, -0.3, 2); T.ink(0x7a4a32, 0, 0.1); for (let k = 0; k < 4; k++) T.M.box(T.rng(-0.5, 0.5), 0.02, T.rng(-0.5, 0.5), 0.06, 0.02, 0.04, k, 1); }
  T.M.lit = null; T.mesh(ID + ':below', g);
}
/* a band of the same braid, cut in a wall's face at z, from x0 to x1 about y */
function braid(T, x0, x1, y, z, ink) { T.ink(ink, 0, 0.05); const n = Math.round((x1 - x0) / 0.1), f = (u, e) => y + e * 0.13 * Math.sin(u * 7); for (const o of [-0.24, 0.24]) T.d(x0, x1, y + o - 0.012, y + o + 0.012, z - 0.01, z + 0.002, 1); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; if (T.rnd() < 0.12) continue; for (const e of [-1, 1]) T.K.Q([a, f(a, e) - 0.016, z + 0.003], [b, f(b, e) - 0.016, z + 0.003], [b, f(b, e) + 0.016, z + 0.003], [a, f(a, e) + 0.016, z + 0.003], [0, 0, 1]); } }
function oil(T, x, y, z) { T.ink(C.brass, 0, 0.05).drum(x, y, z, 0.09, 0.1, 0.05, 10).drum(x, y + 0.05, z, 0.1, 0.03, 0.09, 10).ink(C.lamp, SURF.window, 0).drum(x, y + 0.14, z, 0.035, 0.05, 0.1, 8, false).drum(x, y + 0.24, z, 0.05, 0.03, 0.14, 8, true); }
/* what is on a shelf of the rock: rolls, tablets of stone stood on edge, jars, books, bundles; or nothing */
function keep(T, x0, x1, y, z0, z1, i) {
  let x = x0; while (x < x1 - 0.25) { const r = T.rnd(), w = Math.min(x1 - x, T.rng(0.4, 0.9));
    if (r < 0.24) { const n = Math.floor(w / 0.1); for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { if (T.rnd() < 0.25) continue; const xx = x + 0.06 + k * 0.1 + j * 0.04; T.ink([0xb8a67c, 0x9c8a62, 0xc6b68e][k % 3], 0, 0.12).bar([xx, y + 0.045 + j * 0.08, z0], [xx, y + 0.045 + j * 0.08, z1 - T.rng(0, 0.14)], 0.036); } }
    else if (r < 0.44) { const n = Math.floor(w / 0.13); for (let k = 0; k < n; k++) { const h = T.rng(0.3, 0.46), xx = x + k * 0.13; T.ink(0x9a9484, SURF.plain, 0.16); T.K.Q([xx, y, z1 - 0.08], [xx + 0.07, y, z1 - 0.08], [xx + 0.13, y + h, z1 - 0.12], [xx + 0.06, y + h, z1 - 0.12], [0, 0, 1]); T.K.Q([xx, y, z1 - 0.08], [xx + 0.06, y + h, z1 - 0.12], [xx + 0.06, y + h, z0 + 0.1], [xx, y, z0 + 0.1], [-1, 0, 0]); T.K.Q([xx + 0.07, y, z1 - 0.08], [xx + 0.13, y + h, z1 - 0.12], [xx + 0.13, y + h, z0 + 0.1], [xx + 0.07, y, z0 + 0.1], [1, 0, 0]); T.K.Q([xx + 0.06, y + h, z1 - 0.12], [xx + 0.13, y + h, z1 - 0.12], [xx + 0.13, y + h, z0 + 0.1], [xx + 0.06, y + h, z0 + 0.1], [0, 1, 0]); } }
    else if (r < 0.58) { const q = T.rng(0.1, 0.15); T.ink([0x7a4a32, 0x5c5548, 0x6a5a3e][i % 3], 0, 0.1).drum(x + 0.2, y, (z0 + z1) / 2 + 0.15, q * 0.6, q, q * 1.4, 9, false).drum(x + 0.2, y + q * 1.4, (z0 + z1) / 2 + 0.15, q, q * 0.45, q * 0.9, 9, false, 1).drum(x + 0.2, y + q * 2.3, (z0 + z1) / 2 + 0.15, q * 0.5, q * 0.55, 0.03, 9); }
    else if (r < 0.8) T.books(x, x + w - 0.1, y, z0, z1 - 0.06, 0.42, 0.88); x += w + T.rng(0.03, 0.12); }
}

export const HERALD_ROOM = {
  id: ID, name: 'The Royal Herald’s Office', within: 'Within the Royal Herald’s Office',
  door: { x: -50.5, z: -333.5, y: 243.61, yaw: -Math.PI / 2 }, spot: { x: -50.9, z: -333.5, r: 1.7 },
  stand: [-6.9, 0, Math.PI / 2, 0], leave: { x: -5.7, z: 0, r: 1.8 }, sun: true, air: 0.35,
  step: (x, z, y) => (y > 5 && !(z > ST.z0 && x < ST.x0 && x > ST.x1) ? 'step_wood' : 'step_stone'),
  plan: [[X0, -Z, XG, Z], [D.lx0, D.zc - 1.1, D.x2, D.zc + 1.1]],
  light: { day: { amb: [0.78, 0.77, 0.74], ambI: 1.65, sunI: 6, gnd: [0.46, 0.38, 0.28], fog: [0.09, 0.085, 0.075], fogD: 0.004, fill: 0.2 }, night: { amb: [0.62, 0.47, 0.34], ambI: 0.7, gnd: [0.26, 0.16, 0.09], key: [1, 0.7, 0.42], keyI: 0.5, fogD: 0.005, fill: 0.25 } },
  roof: (x, z) => (ring(x, z) < V.R + 1.5 || z < -Z ? H2 + 0.4 : H2),
  *build(g, zone) {
    zone.ground = ground; const T = new Fit(zone, 35741), L = [{ lamps: [], always: true, fill: 0.35 }, { lamps: [], fires: [], fill: 1, amb: 0.55, dim: 0.3, shaft: 2.2 }, { lamps: [], fires: [], fill: 1 }];
    const sh = shell(T, g); yield; const dr = dress(T, g); yield; L[1].own = hall(T, g, L[1].lamps, L[1].fires); yield; L[2].own = reading(T, g, L[2].lamps, L[2].fires); yield; below(T, g, L[0].lamps); yield;
    light = new Light(ID, T, g, L, [dr]); yield;
    /* the dark: under the hall nothing of the day comes, and the stair fails into it from the plain door */
    gloomVolume({ zone: ID, x: V.x, z: -3.8, hx: V.R + 1.6, hz: 13.85, top: -1.6, round: 0, dark: 0.94, mouth: [D.x, -Z], ramp: [0, 1] });
    gloomVolume({ zone: ID, x: -13.4, z: -19.6, hx: 9.4, hz: 1.9, top: 3.1, round: 0, dark: 0.94, mouth: [D.x, -Z], ramp: [1.6, 7] });
    under({ id: ID, zone: ID, kind: 'chamber', size: 17, box: [-24, 5, -21, 10], at: (x, y) => (y < -0.4 ? { k: Math.min(1, (-0.4 - y) / 3) } : null) });
    const cx = V.x, cz = V.z + V.R - 1.0, at = zone.groundAt(cx, cz, 1e9);
    return { shell: sh, fires: [...L[1].fires, ...L[2].fires], chests: [{ id: 'iron-herald-vault', x: cx, z: cz, yaw: 0, up: V.y - at, reach: 2 }] };
  },
  tick(p, dt, room) { const y = p.pos.y; light.set(DAY, y < -0.9 ? 0 : y < 5.6 ? 1 : 2, room); },
  jumps: () => ({
    'ironhaven-herald': { name: 'Ironhaven: inside the Herald’s Office', what: 'Early on a clear morning, just inside the door of the Royal Herald’s Office on the King’s Square: the public hall, its long counter, and the letters behind it. A stair on the left goes up to the reading room and its arched windows. The room’s name is a draft.', hour: 7.1, zone: ID, say: 'The Royal Herald’s Office. Upstairs is by the stair on your left.', at: [-8.4, 0, Math.PI / 2], y: 0, setup() {} },
    'ironhaven-vaultstair': { name: 'Ironhaven: a stair in the Herald’s Office', what: 'Behind the counter of the Royal Herald’s Office, through a plain door: the head of a stair going down.', hour: 8, zone: ID, say: 'A stair goes down.', at: [-17.4, D.zc, -Math.PI / 2], y: -0.7, setup() {} },
  }),
};
