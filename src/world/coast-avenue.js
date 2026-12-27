/* global THREE */
/* The Gilded Coast, piece 3: the Avenue, its arch and the Great Court (Session 3719).
   What a piece is and what its row may hold: the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md.
   Its ground (x; z): 100 to 480; -470 to -320.
   THE LINE. Everything stands on one straight line, z -410: the arch's great way, the middle of the Avenue, the fountain; and
   on another square to it, x 430: the fountain, the pattern in the Court's stone, the palace's gate. So from the arch the
   fountain is seen through it 320 m off, and from the fountain, the gate.
   THE AVENUE, wall to wall 27 m: the middle 12 for whoever is in a hurry; on each side a row of clipped limes with lamps and
   seats between; then a walk before the houses, and the houses' own arcade, dry in any weather.
   THE DOORS are shut until piece 20 opens them: `DOORS` holds where each is, and its sign hangs over it */
import { lerp, smooth, rng } from '../core/util.js';
import * as Land from './land.js';
import { SURF, kitMaterial } from './kit.js';
import { mapMark } from './mapmarks.js';
import { shelter } from './shelter.js';
import { H, NORTH, STREETS, MAGES, COURT, cityN, inPoly, riverD } from './coast-plan.js';
import { lay } from './coast-kit.js';
import { RIVER } from './coast-river.js';
import { pave } from './coast-paving.js';
import { C, lathe } from './coast-gardens-kit.js';
import { WaterWork } from './coast-gardens-water.js';
import { Builder } from './coast-avenue-kit.js';
import { arch, A } from './coast-avenue-arch.js';
import { limes, banner, sign, kiosk } from './coast-avenue-street.js';

const Y = H.high, Z = -410, UP = 0.07, SIDES = [-1, 1], TREE = 8.6;
export const FOUNT = { x: 430, z: Z, r: 8.5 };
/* the bluff's edge, west to east: the walk above the river has a rail along it */
const RIM = [[254, -331.4], [278, -338.9], [290, -342.3], [302, -344.7], [320, -346.6], [332, -346.9], [344, -348.7], [356, -350.7], [378, -353.4]];

/* the river's quays (piece 8) lay a walk of their own along the bluff's top, 13 m wide, with its rail and its lamps. Until they stand
   the edge is this piece's to rail; once they do it stops at the back of theirs. `brow` is that line: so far in from the water */
const quays = () => !!RIVER.build;
function brow() { const d = quays() ? 46.7 : 44.4, L = []; for (let x = 112; x <= 378; x += 7) { let a = -300, b = -366; for (let i = 0; i < 14; i++) { const z = (a + b) / 2; if (riverD(x, z) < d) a = z; else b = z; } L.push([x, b]); } return L; }

/* ---------------- the ground ----------------
   The land leaned away under the Court's south edge, and at its corner by the gardens it lay five metres down: a player fell
   through the paving. It is level now up to a wall that carries on the gardens' own (its face at z -352), each side of the
   palace's gate. Its points are 2 m apart, on even numbers */
const cut = (x, z, h) => (z <= -353 ? Y : Math.min(h, 3));
const LAND = [{ box: [378, 480, -406, -346], y: (x, z, h) => (x < 379 || (z > -353 && x > 405 && x < 455) ? h : cut(x, z, h)) },
  { box: [100, 116, -426, -394], y: (x, z, h) => (z < -425 || z > -395 ? h : lerp(h, Y, smooth(100, 104, x))) }];   /* and the road comes up to the arch's own level before it, with no step in it */
function walls(m) {
  for (const [x0, x1] of [[378, 407], [453, 480.1]]) {
    const n = Math.round((x1 - x0) / 5.4), p = (x1 - x0) / n, L = Array.from({ length: n }, (_, i) => x0 + (i + 0.5) * p);
    m.face('z', -352, 1, x0, x1, 1, Y - 0.35, [], 0.6); m.zone.box((x0 + x1) / 2, -353, (x1 - x0) / 2, 1, 0, 0, Y); m.s.ink(C.light, SURF.plain, 0.04).box((x0 + x1) / 2, Y - 0.14, -352.7, (x1 - x0) / 2, 0.16, 1.1); m.zone.floor((x0 + x1) / 2, -353, (x1 - x0) / 2, 1.35, 0, Y + 0.02);
    for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.5, Math.max(x0 + 0.5, x0 + i * p)); m.s.ink(C.light, SURF.plain, 0.05).box(x, Y / 2 + 1, -351.9, 0.5, Y / 2 - 1.2, 0.3, 0, 0.85, 2); }
    /* three rows of blind arches, as the gardens' */
    for (const y of [5, 14, 23]) for (const c of L) { const M = m.s; M.ink(C.dark, SURF.slab, 0.05).box(c, y + 2.4, -351.98, 1.35, 2.4, 0.03); for (let k = 0; k < 10; k++) { const t0 = Math.PI * k / 10, t1 = Math.PI * (k + 1) / 10; M.tri([c, y + 4.8, -351.95], [c + Math.cos(t0) * 1.35, y + 4.8 + Math.sin(t0) * 1.35, -351.95], [c + Math.cos(t1) * 1.35, y + 4.8 + Math.sin(t1) * 1.35, -351.95]); const a = (t0 + t1) / 2; m.s.ink(C.light, SURF.plain, 0.04).box(c + Math.cos(a) * 1.55, y + 4.8 + Math.sin(a) * 1.55, -351.95, 0.26, 0.2, 0.12, -0, 0.9); m.s.ink(C.dark, SURF.slab, 0.05); } M.ink(C.light, SURF.plain, 0.04); for (const s of SIDES) M.box(c + s * 1.53, y + 2.4, -351.95, 0.17, 2.4, 0.12); M.box(c, y - 0.12, -351.8, 1.8, 0.12, 0.24); }
    m.band(x0, x1, -353.4, -352.2, 21.2, 0.35, 0.25);
  }
  m.parapet(quays() ? 400 : 378.4, -353, 405, -353, Y + 0.02); m.parapet(455, -353, 479.9, -353, Y + 0.02);
  if (quays()) return; for (let i = 1; i < RIM.length; i++) m.parapet(...RIM[i - 1], ...RIM[i], Y); m.urn(RIM[0][0], Y + 1.1, RIM[0][1], 1.2);
}

/* ---------------- what is underfoot ----------------
   the coast's own paving (world/coast-paving.js), one mesh; and over it, a finger thick, what is let into it: the lines along the
   Avenue's trees, the Court's border and its two ways, and the ring of coloured stones round the fountain */
const PALE = 0xd8caa6, DARK = 0x9b8a6c, WAY = 72, half = (x) => (x > 98 ? 13.5 : lerp(6, 11, (x - WAY) / 26));   /* WAY: where the plain's road meets the paved way up to the arch */
function ground(g, zone) {
  const S = STREETS.avenue, strip = (s) => ({ box: [112, 380, Math.min(Z + s * 6.6, Z + s * 10.6), Math.max(Z + s * 6.6, Z + s * 10.6)], kind: 'sett' });
  return pave(g, zone, { id: 'avenue', kind: 'slab', within: [WAY, 480, -470, -305], cut: [{ x: FOUNT.x, z: FOUNT.z, r: FOUNT.r + 0.2 }], ways: [
    strip(-1), strip(1), { box: [100, 113, Z - 13.5, Z + 13.5] }, S[0], { poly: [[WAY, Z - 6], [100, Z - 11.4], [100, Z + 11.4], [WAY, Z + 6]] }, { box: [380, 480, -464, -353.4] },
    { ...S[1], wide: 15, kind: 'sett' }, { box: [100, 380, -470, -449], kind: 'sett' }, { ...S[2] }, { poly: [...brow(), [380, -372], [112, -372]], kind: 'sett' }, { ...S[4], kind: 'sett' }, { box: [368, 380.1, -397, -353], kind: 'sett' }] });
}
function inlay(m) {
  const P = (x0, x1, z0, z1, hex, surf = SURF.plain, y = Y + UP + 0.02) => m.pave(x0, x1, z0, z1, y, hex, surf);
  for (const s of SIDES) for (const [a, c] of [[6.1, 6.6], [10.6, 11.1]]) P(112, 380, Math.min(Z + s * a, Z + s * c), Math.max(Z + s * a, Z + s * c), DARK);
  const { x, z, hx, hz } = COURT, x0 = x - hx, x1 = x + hx, z0 = z - hz - 10, z1 = z + hz - 1.4, B = 1.2, y = Y + UP, lane = 6;
  P(x0, x1, z0, z0 + B, DARK); P(x0, x1, z1 - B, z1, DARK); for (const [a, b] of [[z0 + B, Z - lane], [Z + lane, z1 - B]]) { P(x0, x0 + B, a, b, DARK); P(x1 - B, x1, a, b, DARK); }
  const F = 17, q0 = Math.sqrt(F * F - lane * lane); for (const s of SIDES) { for (const [a, b] of [[z0 + B, Z - q0], [Z + q0, z1 - B]]) P(x + s * lane - 0.3, x + s * lane + 0.3, a, b, DARK); for (const [a, b] of [[x0, x - q0], [x + q0, x1 - B]]) P(a, b, Z + s * lane - 0.3, Z + s * lane + 0.3, DARK); }
  const ring = (r0, r1, hex, dy) => { const N = 48, M = m.p.ink(hex, SURF.plain, 0.03); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, q = (r, t) => [x + Math.cos(t) * r, y + dy, Z + Math.sin(t) * r]; M.quad(q(r0, a), q(r0, b), q(r1, b), q(r1, a)); } };
  ring(F, F + 0.7, DARK, 0.024); ring(11.5, 12, DARK, 0.026);
  /* a ring of diamonds in coloured stone, red and yellow by turns: each cut from sixteen pieces, no two of a colour, and worn
     nearly as pale as the rest where the two ways cross it */
  const R = rng('coast:avenue:stones'), col = new THREE.Color(), pale = new THREE.Color(PALE), RED = [0x8a5a48, 0x7c5244, 0x966755, 0x84604f], GOLD = [0xa8926a, 0xb09a70, 0x9c875f, 0xb5a27c], n = 4;
  for (let i = 0; i < 32; i++) {
    const a = (i + 0.5) / 32 * Math.PI * 2, d = 0.075, q = (t, k) => [x + Math.cos(t) * k, y + 0.03, Z + Math.sin(t) * k], A4 = [q(a, 12.6), q(a + d, 14.5), q(a, 16.5), q(a - d, 14.5)], at = (u, v) => [0, 1, 2].map((c) => (1 - u) * (1 - v) * A4[0][c] + u * (1 - v) * A4[1][c] + u * v * A4[2][c] + (1 - u) * v * A4[3][c]), way = Math.min(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) < 0.42 ? 0.5 : 0.14;
    for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) { col.set((i % 2 ? RED : GOLD)[Math.floor(R() * 4)]).lerp(pale, way * (0.4 + R())); m.p.ink(col.getHex(), SURF.stone, 0.08).quad(at(u / n, v / n), at((u + 1) / n, v / n), at((u + 1) / n, (v + 1) / n), at(u / n, (v + 1) / n)); }
  }
}

/* ---------------- the fountain ---------------- */
function fountain(m) {
  const { x, z, r } = FOUNT, w = m.water, s = m.s, y = Y; s.ink(C.light, SURF.plain, 0.03);
  lathe(s, x, y, z, [[r + 0.9, 0], [r + 0.9, 0.2], [r + 0.45, 0.2], [r + 0.4, 0.55], [r + 0.55, 0.68], [r + 0.5, 0.78], [r, 0.78], [r - 0.05, 0.1]], 40, 0.85); s.ink(C.wet, SURF.stone, 0.05).drum(x, y, z, r, r, 0.1, 32); w.round(x, z, r, y + 0.52, 0.55, false, 0.35, 40);
  { const f = m.zone.floor(x, z, r + 0.9, r + 0.9, 0, (a, b) => { const q = Math.hypot(a, b); return q < r ? y + 0.1 : q < r + 0.5 ? y + 0.78 : y + 0.2; }); f.in = (a, b) => Math.hypot(a, b) < r + 0.9; const n = 40; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; m.zone.box(x + Math.cos(a) * (r + 0.25), z + Math.sin(a) * (r + 0.25), 0.24, Math.PI * r / n + 0.05, -a, y - 0.5, y + 0.76); } }
  /* a drum of rough stone, two bowls, and a gilt sun */
  s.ink(C.light, SURF.plain, 0.03); lathe(s, x, y, z, [[3.3, 0], [3.3, 0.7], [2.6, 0.9], [1.5, 1.2], [1.05, 1.6], [0.95, 2.6], [1.5, 3.1], [4.1, 3.75], [4.25, 4.0], [3.8, 3.95], [0.9, 3.7], [0.7, 4.2], [0.6, 5.6], [1.0, 6.0], [2.0, 6.4], [2.1, 6.6], [1.8, 6.55], [0.5, 6.4], [0.42, 7.0], [0.55, 7.2], [0.2, 7.4]], 24, 0.8);
  const g = m.s.ink(C.gilt, SURF.plain, 0.04); lathe(g, x, y + 7.4, z, [[0.2, 0], [0.55, 0.35], [0.7, 0.8], [0.55, 1.25], [0.15, 1.6], [0, 2.3]], 12); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = Math.cos(a), e = Math.sin(a); g.box(x + c * 1.0, y + 8.2, z + e * 1.0, i % 2 ? 0.25 : 0.42, 0.05, 0.05, -a); }
  m.zone.circle(x, z, 3.2, y - 1, y + 0.85); m.zone.circle(x, z, 1.4, y, y + 3.3); m.zone.circle(x, z, 4.1, y + 3.4, y + 3.98); m.zone.circle(x, z, 0.75, y + 3.9, y + 6.1); m.zone.circle(x, z, 2.0, y + 6.2, y + 6.6); m.zone.circle(x, z, 0.6, y + 6.6, y + 9); for (const [q, h] of [[2.9, 3.98], [1.4, 6.6]]) m.zone.floor(x, z, q, q, 0, y + h, true); m.zone.floor(x, z, 2.2, 2.2, 0, y + 0.85, true);
  w.round(x, z, 4.05, y + 3.98, 0.7); w.round(x, z, 1.95, y + 6.58, 0.8); for (const [n, r0, r1, a, b, h] of [[8, 2.05, 2.75, y + 6.58, y + 3.98, 0.3], [16, 4.2, 5.6, y + 3.98, y + 0.52, 0.34]]) for (let i = 0; i < n; i++) spout(m, x, z, (i + 0.5) / n * Math.PI * 2, r0, r1, a, b, h);
}

/* water let out at one place of a bowl's lip: a ribbon `h` wide to each side, thrown out as it drops, and its lead lip */
function spout(m, x, z, a, r0, r1, y1, y0, h) {
  const c = Math.cos(a), s = Math.sin(a), n = 6, q = (i, e) => { const t = i / n, r = r0 + (r1 - r0) * t, w = h * (1 - 0.25 * t) * e; return [x + c * r - s * w, y1 - (y1 - y0) * t * t, z + s * r + c * w, [1, 0.2 + 0.7 * t * t, 0.5], [(y1 - y0) * t * t, 0], [w, 0.5 + e * 0.5]]; }; for (let i = 0; i < n; i++) m.water.quad(q(i, -1), q(i, 1), q(i + 1, 1), q(i + 1, -1));
  m.s.ink(C.light, SURF.plain, 0.03).box(x + c * r0, y1 - 0.04, z + s * r0, 0.22, 0.05, h, -a).box(x + c * (r0 - 0.05), y1 - 0.2, z + s * (r0 - 0.05), 0.16, 0.14, 0.16, -a);
  const f = [x + c * r1, y0 + 0.02, z + s * r1]; for (let k = 0; k < 7; k++) { const g = (t, R) => [f[0] + Math.cos(t) * R, f[1], f[2] + Math.sin(t) * R, [0, R ? 0.1 : 1, 0.3], [Math.cos(t) * 0.5, Math.sin(t) * 0.5], [0, 0]], p = k / 7 * 6.2832, o = (k + 1) / 7 * 6.2832; m.water.quad(g(p, 0), g(p, 0.7), g(o, 0.7), g(o, 0)); }
}

/* ---------------- the Avenue's and the Court's furniture ---------------- */
function furnish(m, out, near) {
  const at = []; for (let i = 0; i < 28; i++) for (const s of SIDES) at.push([124 + i * 9, Z + s * TREE]);
  const court = []; for (const s of SIDES) for (let i = 0; i < 4; i++) court.push([387.5, Z + s * (18 + i * 7.5)]); out.trees = limes(m, near, at.concat(court.filter(([, z]) => z > -462 && z < -372)), Y);
  /* between the trees by turns: a lamp, a seat to each side; every so often a kiosk */
  const K = new Map([[5, [-1, 0]], [12, [1, 1]], [18, [-1, 2]], [25, [1, 3]]]);
  for (let i = 0; i < 27; i++) for (const s of SIDES) { const x = 128.5 + i * 9, z = Z + s * TREE, k = K.get(i); if (k && k[0] === s) { kiosk(m, x, Y + UP, z, s, k[1]); continue; } if (i % 2 === 0) m.lantern(x, Y + UP, z, 4.1); else { m.bench(x, Y + UP, z - s * 1.3, 0, s); m.bench(x, Y + UP, z + s * 1.3, 0, -s); } }
  /* the Court: lamps in a wide ring, seats that look at the water, masts that lead the eye to the palace's gate */
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; m.lantern(FOUNT.x + Math.cos(a) * 21, Y + UP, Z + Math.sin(a) * 21, 4.1); } for (const sx of SIDES) for (const sz of SIDES) { m.bench(FOUNT.x + sx * 13, Y + UP, Z + sz * 15, 0, -sz); m.bench(FOUNT.x + sx * 19.6, Y + UP, Z + sz * 9.5, -sx, 0); }
  for (const s of SIDES) for (const z of [-386, -375, -364]) banner(m, FOUNT.x + s * 9.5, Y + UP, z, 11);
  /* two columns at the Avenue's mouth */
  for (const s of SIDES) { const x = 383.5, z = Z + s * 11.4; m.s.ink(C.stone, SURF.slab, 0.04); m.block(x - 1.3, x + 1.3, Y - 0.5, Y + 1.7, z - 1.3, z + 1.3, { foot: 0.8 }); m.band(x - 1.3, x + 1.3, z - 1.3, z + 1.3, Y + 1.6, 0.22, 0.15); m.column(x, Y + 1.8, z, 0.75, 12); lathe(m.s.ink(C.gilt, SURF.plain, 0.04), x, Y + 13.8, z, [[0.5, 0], [0.3, 0.3], [0.8, 0.9], [0.9, 1.4], [0.6, 2.0], [0.15, 2.4], [0, 3.2]], 12); m.zone.circle(x, z, 0.75, Y + 13.7, Y + 16.2); }
  for (let x = WAY + 1; x < 100; x += 3.4) for (const s of SIDES) { const z = Z + s * (half(x) + 0.3), y = Land.heightAt(x, z); lathe(m.s.ink(C.light, SURF.plain, 0.05), x, y - 0.2, z, [[0.26, 0], [0.24, 0.3], [0.19, 0.4], [0.17, 1.0], [0.23, 1.06], [0.2, 1.2], [0, 1.32]], 9); m.zone.circle(x, z, 0.22, y - 0.4, y + 1.05); }
  if (!quays()) for (const x of [266, 296, 326, 350, 370]) { const i = RIM.findIndex((p) => p[0] > x), [a, b] = [RIM[i - 1], RIM[i]], z = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); m.lantern(x, Y, z - 1.2, 3.2); }
}

/* ---------------- the houses, and the doors that will open ---------------- */
const big = { storeys: [4, 5], width: [8.5, 13], depth: [11, 14], gap: 0.02 };
const KEEP = [[COURT.x - 50, COURT.x + 50, COURT.z - 52, COURT.z + 56], { x: MAGES.x, z: MAGES.z, r: 44 }, [398, 462, -372, -300], [421, 435, -505, -462], [100, 112.6, -430, -390]];
const onCourt = (x, z) => x > 379 && x < 481 && z > -465 && z < -352;
function houses(g, zone) {
  return lay(g, zone, { id: 'avenue', look: 'avenue', ok: (x, z) => inPoly(x, z, NORTH) && riverD(x, z) > 40 && cityN(x, z) > 35.5, keep: KEEP, open: onCourt,
    streets: STREETS.avenue.map((s, i) => ({ ...s, ...[{ ...big, shops: 0.85 }, { sides: 'right', storeys: [3, 4] }, { ...big, sides: 'left' }, { storeys: [3, 5], width: [8, 12] }, { sides: 'left', storeys: [3, 4] }][i] })) });
}
/* each by the place it is wanted: the nearest house of that side takes it */
const WANT = [{ id: 'inn', what: 'an inn', x: 330, s: -1 }, { id: 'draper', what: 'a draper’s', x: 190, s: 1 }, { id: 'physic', what: 'an apothecary’s', x: 262, s: -1 }, { id: 'baker', what: 'a baker’s', x: 290, s: 1 }, { id: 'herald', what: 'the Herald’s house', x: 376, s: -1 }];
export const DOORS = [];
function doors(m, D) {
  DOORS.length = 0; for (const w of WANT) { let h = null, d = 1e9; for (const q of D.houses) if (Math.abs(q.z - (Z + w.s * 19)) < 3 && Math.abs(q.x - w.x) < d) { d = Math.abs(q.x - w.x); h = q; } if (!h) continue; const z = Z + w.s * 13.5; DOORS.push({ ...w, x: h.x, z, house: h.id, door: h.dx }); sign(m, w.id, h.x, h.F, z, w.s, h.w); }
}
/* a lamp on a chain in every third bay of the arcades */
function hang(m, D) {
  for (const s of SIDES) { let k = 0; for (const h of D.houses.filter((q) => q.A && Math.abs(q.z - (Z + s * 19)) < 3).sort((a, b) => a.x - b.x)) for (let i = 0; i < h.nb; i++) if (k++ % 3 === 1) { const x = h.x - h.w / 2 + (i + 0.5) * h.bw, z = Z + s * (13.5 + 1.45), t = h.F + h.st[0], y = t - 1.35, M = m.d; M.ink(C.iron, SURF.plain, 0.02).box(x, t - 0.35, z, 0.018, 0.35, 0.018).drum(x, y + 0.42, z, 0.2, 0.03, 0.2, 6, false).drum(x, y - 0.04, z, 0.12, 0.12, 0.04, 6); M.ink(0xffd9a0, SURF.window, 0.02).drum(x, y, z, 0.1, 0.16, 0.42, 6, false); m.lamps.push({ x, y: y + 0.2, z, low: true }); } }
}
/* the arcades keep the rain off: one roof for each unbroken row */
function dry(D) {
  for (const s of SIDES) { const row = D.houses.filter((h) => h.A && Math.abs(h.z - (Z + s * 19)) < 3).sort((a, b) => a.x - b.x); let a = null; const put = (e) => shelter({ id: 'coast:avenue:arcade:' + (s < 0 ? 'n' : 's') + Math.round(a.x0), zone: 'coast', kind: 'stone', x: (a.x0 + e) / 2, z: Z + s * (13.5 + 1.35), yaw: 0, hx: (e - a.x0) / 2, hz: 1.35, top: Y + 4, open: true }); let end = 0; for (const h of row) { const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2; if (!a) a = { x0 }; else if (x0 > end + 1) { put(end); a = { x0 }; } end = x1; } if (a) put(end); }
}

/* the kit's stone, drawn over the paving it is let into: the paving pulls itself a hair toward the eye, and so must this, by more */
let over = null;
function laidOver() { if (over) return over; const k = kitMaterial(); over = k.clone(); over.onBeforeCompile = k.onBeforeCompile; over.customProgramCacheKey = k.customProgramCacheKey; over.polygonOffset = true; over.polygonOffsetFactor = -2; over.polygonOffsetUnits = -5; return over; }

/* ---------------- the piece ---------------- */
function build(g, zone) {
  const t0 = performance.now(), m = new Builder(zone), out = { chests: [], lamps: [] }; m.water = new WaterWork(); const root = new THREE.Object3D(), near = new THREE.Group(); root.name = 'coast:avenue'; near.name = 'coast:avenue:near';
  const D = houses(g, zone); walls(m); arch(m); fountain(m); furnish(m, out, near); doors(m, D); hang(m, D); dry(D); ground(g, zone); inlay(m);
  for (const l of m.lamps) { out.lamps.push({ ...l, zone: 'coast', size: 1.2 }); m.water.glow(l.x, zone.groundAt(l.x, l.z, l.y - 2) + (l.low ? 0.04 : 0.13), l.z, l.low ? 2.4 : 6); }
  const q = m.meshes('coast:avenue'); for (const k of ['s', 't', 'p', 'v']) if (q[k].geometry.attributes.position.count) root.add(q[k]); q.p.castShadow = false; q.p.name = 'coast:avenue:inlay'; q.p.material = laidOver(); near.add(q.d); root.add(q.f); q.f.castShadow = false; q.f.visible = false; root.add(m.water.mesh('coast:avenue:water')); root.add(near); g.add(root);
  root.isLOD = true; root.autoUpdate = true; let is = null; root.update = (cam) => { const p = cam.position, d = Math.hypot(Math.max(100 - p.x, 0, p.x - 480), Math.max(-470 - p.z, 0, p.z + 326), Math.max(0, p.y - 70)), on = d < (is ? 105 : 95); if (on !== is) { is = on; near.visible = on; q.f.visible = !on; } };
  out.chests.push({ id: 'coast:avenue:arch', x: A.x1 - 1.6, y: Y + A.top, z: Z + 7, yaw: Math.PI / 2, reach: 3 });
  out.lit = m.lamps.map((l) => [l.x, l.y, l.z, 1, 0.62, 0.3, 10]).concat(D.lit); root.userData.ms = Math.round(performance.now() - t0); return out;
}
mapMark('coast', 'The Avenue', 246, Z, 'land', { small: true, at: 'on the Avenue', near: 110 });
mapMark('coast', 'The Great Court', 430, Z, 'land', { small: true, at: 'in the Great Court', near: 50 });

export const AVENUE = {
  id: 'avenue', order: 3, replaces: ['avenue-houses', 'arch', 'court'], land: LAND, clear: [{ box: [100, 480, -470, -326] }, { box: [WAY, 100, Z - 9, Z + 9] }], build,
  paint(T) { T.bare([{ box: [98, 114, Z - 13.5, Z + 13.5] }, { pts: [[WAY, Z], [100, Z]], wide: 14 }]); },
  names: [[112, Z, 26, 'The Avenue'], [430, Z, 46, 'The Great Court']], views: [{ jump: 'coast-avenue', name: 'Through the arch, down the Avenue' }],
  jumps: (kit) => ({ 'coast-avenue': { name: 'The Gilded Coast: the Avenue', what: 'before the great arch at the city’s west gate, late in the afternoon. Walk through it and down the Avenue between the trees, or under the houses, to the fountain in the Great Court and the palace', hour: 16.6, zone: 'coast', say: 'Through the arch, and down the Avenue to the palace.', at: kit.facing(84, -410, 112, -410), setup() { kit.leaper(200); kit.S.c.glide = true; } } }),
};
