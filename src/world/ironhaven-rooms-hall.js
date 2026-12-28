/* global THREE */
/* Ironhaven, behind the Keep's doors: Lord Caldric's great hall and the rooms off it (Session 3572; the outside is
   world/ironhaven-keep.js, Session 3542). Laid out as that is, in metres from the middle of its block: x east, z south, the floor
   level with the top step. Every window is one of the outside's, where the outside has it: the great window over the door, two storeys of
   windows in the side bays, the slits of the north face and the corner towers, the pair in the west wing.
     THE HALL     27 m from the door to the wall behind the high seat and 29 across: a nave 14 wide between two rows of piers, under a
                  vault of dark timber banded in iron at 21 m; an aisle either side, each with a fire one can stand in
     THE GALLERY  over the east aisle at 10 m, and from it a way round to a balcony before the great window
     THE STAIR    in the north-east tower, one turn, up to the gallery
     THE STUDY    off the gallery, over the south-east corner: its window looks over the yard's wall to the lake
     THE GUARDROOM in the south-west tower; THE MUNIMENT ROOM (the lord's papers) in the north-west; and through that THE COUNCIL ROOM, the
                  whole west wing, with a map of the region on its table
   How it is lit: ironhaven-rooms-hall-light.js. What it is built with: -stage.js; what stands in it: -things.js. Nobody is in it. Its
   name on screen is a plain draft. Every number is a first guess */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { GLOWS } from './cavedark.js';
import { Stage, INK, SURF, topOf } from './ironhaven-rooms-hall-stage.js';
import * as T from './ironhaven-rooms-hall-things.js';
import { laid, flames, glass, shafts, contacts, light } from './ironhaven-rooms-hall-light.js';

const ID = 'iron-keep', FLOOR = 296.75, MID = -452;   /* the crag's level and three steps; the middle of the keep's block (`BLOCK`, ironhaven-keep.js) */
/* the hall: the nave's half width, the back of the arcade, the aisles' wall, the north wall, where the porch begins, the door's wall */
const HALL3 = { nave: 7, back: 8.2, wall: 14.6, n: -11.2, s: 11.2, door: 15.7, spring: 16.2, rise: 4.7, aisle: 17.6, bay: 4.48, deck: 10.05, balcony: 12.9 };
const H = HALL3, DECK = H.deck, BAYS = [-2, -1, 0, 1, 2].map((i) => i * H.bay), PIERS = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => i * H.bay);
const vault = (x) => H.spring + H.rise * (1 - Math.pow(Math.min(1, Math.abs(x) / H.nave), 1.7));
/* the small rooms: x0, z0, x1, z1, floor, ceiling */
const R = { guard: [-23.2, 4.6, -15.4, 12.2, 0, 8.4], papers: [-23.2, -12.2, -15.4, -4.6, 0, 8.4], stair: [15.4, -12.2, 23.2, -4.6, 0, 15.6], council: [-36.2, -9.2, -23.9, 7.2, 0, 10.6], study: [10.6, 4.9, 23.2, 11.2, DECK, 17.6] };
const inR = (r, x, z, g = 0) => x > r[0] - g && x < r[2] + g && z > r[1] - g && z < r[3] + g;
const roof = (x, z) => {
  if (inR(R.guard, x, z, 0.4) || inR(R.papers, x, z, 0.4)) return 8.1; if (inR(R.council, x, z, 0.4)) return 10.2; if (inR(R.stair, x, z, 0.4)) return 15.3; if (inR(R.study, x, z, 0.4) && x > 14.6) return 17.2;
  const a = Math.abs(x); if (a < H.nave) return vault(x) - 0.4; if (a < H.back) return 14.5; return 17.2;
};
/* the holes: doors between rooms, windows, slits */
const door = (c, y0 = 0, o) => ({ c, hw: 0.95, y0, hs: 2.35, rise: 0.75, n: 8, sill: false, ...o });
const slit = (c, y, tall = 1.3) => ({ c, hw: 0.72, y0: y - tall - 0.35, hs: 2 * tall + 0.35, rise: 0.4, n: 6, pane: 0.25 });
const HEARTH = { c: 0, sill: false, hw: 1.75, y0: 0, hs: 2.35, rise: 0.75, n: 8 };
const GREAT = { c: 0, hw: 2.5, y0: 10.85, hs: 7.2, rise: 2.6, n: 12, pane: 0.55 }, FRONT = { c: 0, sill: false, hw: 2.3, y0: 0, hs: 6, rise: 2.4, n: 12, pane: 0.45 };
const LOW = (c) => ({ c, hw: 1, y0: 1.85, hs: 5, rise: 1.1, n: 8, pane: 0.6 }), HIGH = (c) => ({ c, hw: 1, y0: 10.85, hs: 5, rise: 1.1, n: 8, pane: 0.6 }), WING = (c) => ({ c, hw: 0.8, y0: 3.75, hs: 3.9, rise: 0.9, n: 8, pane: 0.6 });

/* ---------------- the walls, the vault, the floors ---------------- */
function masonry(S) {
  const B = 9, dark = () => S.ink('dark', SURF.slab, 0.09), pale = () => S.ink('pale', SURF.plain, 0.07), tone = (y) => S.ink(y < 1.3 ? INK.dark2 : INK.dark, SURF.slab, 0.1);
  S.put(0, 0, 0, 0);
  const arches = BAYS.map((c) => ({ c, hw: 1.49, y0: 0, hs: 12.4, rise: 2.4, n: 8, pointed: true })), doorsW = [door(-2 * H.bay), HEARTH, door(2 * H.bay)], doorsE = [door(-2 * H.bay), HEARTH, { ...door(2 * H.bay), pane: 0.2 }, door(-5.55, DECK)];
  const slits = [-12, -6, 6, 12].map((x) => slit(x, 4.25, 1.4)).concat([-12, -6, 0, 6, 12].map((x) => slit(x, 13.75, 1.4)));
  /* the north wall, behind the high seat */
  dark(); S.wall('z', H.n, 1, -H.wall, H.wall, 0, (x) => { const a = Math.abs(x); return a <= H.nave ? vault(x) : H.aisle; }, slits, { tone }); S.mass('z', H.n, 1, 1.6, -H.wall - 1, H.wall + 1, 0, 22, slits);
  /* the south walls of the aisles; the west's two windows, the east's one and (over the deck) the study's */
  dark(); S.wall('z', H.s, -1, -H.wall, -H.back, 0, H.aisle, [LOW(-12), HIGH(-12)], { tone }); S.mass('z', H.s, -1, 1.6, -H.wall - 1, -H.nave, 0, 22, [LOW(-12), HIGH(-12)]);
  dark(); S.wall('z', H.s, -1, H.back, H.wall, 0, DECK, [LOW(12)], { tone }); dark(); S.wall('z', H.s, -1, H.back, 10.3, DECK, H.aisle, [], { tone }); S.mass('z', H.s, -1, 1.6, H.nave, 23.6, 0, 22, [LOW(12), HIGH(12), { ...slit(19.5, 13.25), pane: 0.25 }]);
  /* the side walls */
  for (const s of [-1, 1]) {
    const holes = s < 0 ? doorsW : doorsE; dark(); const cut = s < 0 ? H.s : 4.75; S.wall('x', s * H.wall, -s, H.n, cut, 0, H.aisle, holes, { tone }); S.mass('x', s * H.wall, -s, 0.4, H.n - 1, s < 0 ? H.s + 1 : cut, 0, 22, holes); if (s > 0) { dark(); S.wall('x', H.wall, -1, cut, H.s, 0, DECK, holes, { tone }); S.mass('x', H.wall, -1, 0.4, cut, H.s + 1, 0, DECK - 0.1, holes); }
    /* the fire's own chamber, 1.5 m deep and stood in */
    S.ink(0x2c2826, SURF.stone, 0.12); S.reveal('x', s * H.wall, -s, HEARTH, 1.5, { cuts: 2 }); S.wall('x', s * (H.wall + 1.5), -s, -HEARTH.hw, HEARTH.hw, 0, (z) => topOf(HEARTH, z), [], { step: 0.6, rise: 0.6 });
    const X = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)], bx = (a, b, z0, z1, y0, y1) => { const [x0, x1] = X(a, b); S.Z.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1); };
    bx(H.wall + 1.5, 17.5, -4.6, 4.6, 0, 22); for (const e of [-1, 1]) bx(H.wall + 0.4, H.wall + 1.6, Math.min(e * 1.75, e * 4.6), Math.max(e * 1.75, e * 4.6), 0, 22); bx(H.wall + 0.4, H.wall + 1.6, -1.75, 1.75, 2.75, 22);
    /* the arcade: the wall over the arches, its two faces, and what is under each arch */
    dark(); S.wall('x', s * H.nave, -s, H.n, H.door, 0, H.spring, arches, { tone }); dark(); S.wall('x', s * H.back, s, H.n, H.s, 0, H.aisle, arches, { tone }); S.mass('x', s * H.nave, -s, 1.2, H.n - 1, H.s, 0, 22, arches); S.mass('x', s * H.nave, -s, 2.5, H.s, 17, 0, 22);
    S.ink('pale2', SURF.slab, 0.08); for (const h of arches) S.reveal('x', s * H.nave, -s, h, 1.2, { open: true });
    pale(); for (const h of arches) { S.surround('x', s * H.nave, -s, h, 0.3, 0.1, { foot: 11.2, key: true }); S.ink('pale2', SURF.plain, 0.07); S.surround('x', s * H.back, s, h, 0.24, 0.08, { foot: 11.6 }); pale(); }
  }
  /* the porch's wall: the door between two dressed jambs, and the great window over it */
  dark(); S.wall('z', H.door, -1, -H.nave, H.nave, 0, vault, [FRONT, GREAT], { tone: (y) => S.ink(y < 9.6 ? INK.pale2 : INK.pale, SURF.slab, 0.07) }); S.mass('z', H.door, -1, B, -H.nave - 1, H.nave + 1, 0, 24, [FRONT, GREAT]);
  S.ink('pale2', SURF.slab, 0.07); S.reveal('z', H.door, -1, GREAT, 0.55); S.reveal('z', H.door, -1, FRONT, 0.45); pale(); S.surround('z', H.door, -1, FRONT, 0.55, 0.16, { key: true }); S.surround('z', H.door, -1, GREAT, 0.4, 0.14, { key: true });
  { const inks = [[1, 0.26, 0.2], [1, 0.74, 0.28], [0.35, 0.5, 1]], edge = (i, j, n, m) => (i === 0 || i === n - 1 ? inks[(j + 1) % 2 ? 0 : 1] : j === m - 1 ? inks[i % 3] : j === 0 ? inks[1] : null);
    S.window('z', H.door, -1, GREAT, 0.55, { rows: [0, 0.07, 0.22, 0.37, 0.52, 0.67, 0.8, 0.92, 1], tint: (i, j, n, m) => (j === 0 && i > 0 && i < n - 1 ? null : edge(i, j, n, m)), clear: true, bars: { u: [-0.85, 0.85], y: [15.6, 18.2] }, day: 1.5, reach: 30 });
    for (const [c, day] of [[-12, 1.15], [12, 1.15]]) { S.ink('pale2', SURF.slab, 0.07); S.reveal('z', H.s, -1, LOW(c), 0.6); pale(); S.surround('z', H.s, -1, LOW(c), 0.26, 0.1); S.window('z', H.s, -1, LOW(c), 0.6, { rows: [0, 0.1, 0.4, 0.7, 0.9, 1], tint: (i, j, n, m) => (j === m - 1 ? inks[i % 2] : j === 0 ? inks[1] : null), bars: { u: [0], y: [4.4, 6.85] }, day }); }
    S.ink('pale2', SURF.slab, 0.07); S.reveal('z', H.s, -1, HIGH(-12), 0.6); pale(); S.surround('z', H.s, -1, HIGH(-12), 0.26, 0.1); S.window('z', H.s, -1, HIGH(-12), 0.6, { rows: [0, 0.1, 0.4, 0.7, 0.9, 1], tint: (i, j, n, m) => (j === m - 1 ? inks[i % 2] : null), bars: { u: [0], y: [13.4, 15.85] }, day: 1.15 });
    S.ink('dark2', SURF.slab, 0.08); for (const h of slits) { S.reveal('z', H.n, 1, h, 0.9, { k: 0.36, ky: 0.9 }); S.window('z', H.n, 1, h, 0.9, { k: 0.36, ky: 0.9, day: 1.2, area: 2.2, reach: 13 }); } S.ink('pale2', SURF.plain, 0.07); for (const h of slits) S.surround('z', H.n, 1, h, 0.18, 0.07); }
  /* the doors' dressing, the ways through the wall, and the leaves: two stand open, one is shut */
  for (const [s, holes] of [[-1, doorsW], [1, doorsE]]) for (const h of holes) if (h.hw < 1.5) { S.ink('pale2', SURF.slab, 0.07); if (!h.pane) S.reveal('x', s * H.wall, -s, h, 0.8); else { S.reveal('x', s * H.wall, -s, h, 0.2); } pale(); S.surround('x', s * H.wall, -s, h, 0.3, 0.12, { key: true }); }
  leaf(S, H.wall + 0.16, 0, 2 * H.bay, -Math.PI / 2, 0.95, 2.35, 0.75);
  /* the great doors, shut: two leaves of oak in iron */
  for (const s of [-1, 1]) { S.put(s * 1.15, 0, H.door + 0.4, Math.PI); half(S, 1.13, 6, 2.4, s); } S.put(0, 0, 0, 0); S.ink('oak2', SURF.wood, 0).b(0, 4.2, H.door + 0.5, 2.3, 4.25, 0.03).b(0, 1.55, H.door + 0.22, 2.25, 0.1, 0.09).ink('iron'); for (const x of [-1.7, -0.5, 0.5, 1.7]) S.b(x, 1.5, H.door + 0.24, 0.06, 0.2, 0.14);
  /* string courses: at the deck's height and where the vault springs; a plinth along every wall */
  const band = (axis, at, f, u0, u1, y, h, p, ink) => { S.ink(ink, SURF.plain, 0.08); const n = Math.max(1, Math.round((u1 - u0) / 1.5)); for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n; if (axis === 'z') S.b((a + b) / 2, y, at + f * p / 2, (b - a) / 2, h, p / 2, 0, 1); else S.b(at + f * p / 2, y, (a + b) / 2, p / 2, h, (b - a) / 2, 0, 1); } };
  for (const s of [-1, 1]) { band('x', s * H.nave, -s, H.n, H.door, 15.95, 0.2, 0.2, 'pale2'); band('x', s * H.wall, -s, H.n, H.s, DECK - 0.2, 0.16, 0.13, 'pale2'); band('x', s * H.wall, -s, H.n, s < 0 ? H.s : 4.6, 17.2, 0.16, 0.16, 'oak2'); let a = H.n; for (const c of [-2 * H.bay, 0, 2 * H.bay]) { const w = c ? 1.25 : 2.3; band('x', s * H.wall, -s, a, c - w, 0.28, 0.28, 0.1, 'dark2'); a = c + w; } band('x', s * H.wall, -s, a, H.s, 0.28, 0.28, 0.1, 'dark2'); }
  band('z', H.n, 1, -H.wall, -H.back, DECK - 0.2, 0.16, 0.13, 'pale2'); band('z', H.n, 1, -H.nave, H.nave, 12.35 - 0.4, 0.16, 0.13, 'pale2'); band('z', H.s, -1, -H.wall, -H.back, DECK - 0.2, 0.16, 0.13, 'pale2'); band('z', H.door, -1, -H.nave, -3, 9.05, 0.14, 0.12, 'pale'); band('z', H.door, -1, 3, H.nave, 9.05, 0.14, 0.12, 'pale');
}
/* a leaf of a door: boards, ledges, straps; `hang` which side it hangs on. Drawn flat on z 0, seen from both sides */
function half(S, hw, hs, rise, hang) {
  const n = 6, whole = hw * 2; for (let i = 0; i < n; i++) { const a = -hw + whole * i / n, m = a + hw / n, off = hang > 0 ? (hw - m) : (hw + m), y = hs + rise * Math.sqrt(Math.max(0, 1 - (off / whole) ** 2)); const c = Math.ceil(y / 1.05); for (let k = 0; k < c; k++) { S.ink(i % 2 ? 'oak' : 0x43301f, SURF.wood, 0.07).b(m, y * (k + 0.5) / c, 0, hw / n - 0.006, y / c / 2, 0.05, 0, 1); } }
  S.ink('iron', SURF.plain, 0.06); for (const y of [hs * 0.12, hs * 0.45, hs * 0.8]) { S.b(0, y, 0, hw * 0.96, 0.05 + hs * 0.008, 0.066); for (let i = 0; i < 6; i++) S.b(-hw * 0.8 + i * hw * 0.32, y, 0, 0.022, 0.022, 0.085); }
}
function leaf(S, x, y, z, yaw, hw, hs, rise) { S.put(x, y, z, yaw); const n = 8; for (let i = 0; i < n; i++) { const m = -hw + (i + 0.5) * 2 * hw / n, t = hs + rise * Math.sqrt(1 - (m / hw) ** 2); S.ink(i % 2 ? 'oak' : 0x43301f, SURF.wood, 0.1).b(m, t / 2, 0, hw / n - 0.004, t / 2, 0.04, 0, 0.75); } S.ink('iron'); for (const q of [0.35, 1.3, 2.2]) S.b(0, q, 0, hw * 0.94, 0.045, 0.052); S.d(hw * 0.7, 1.05, 0.05, 0.04, 0.04, 0.05, 7); S.put(0, 0, 0, 0); }
/* the timber: the nave's vault on its ribs, the aisles' flat ceilings on beams. Of the roof, so it throws no shade by lamplight */
function timber(S) {
  const nx = 22, nz = 24, z0 = H.n, z1 = H.door + 0.05; S.put(0, 0, 0, 0);
  for (let i = 0; i < nx; i++) { const a = -H.nave + 2 * H.nave * i / nx, b = -H.nave + 2 * H.nave * (i + 1) / nx; S.ink([0x4a3322, 0x3e2a1b, 0x523927][(i * 5) % 3], SURF.wood, 0.12); for (let j = 0; j < nz; j++) { const c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz; S.q([a, vault(a), c], [b, vault(b), c], [b, vault(b), d], [a, vault(a), d], [0, 5, (c + d) / 2]); } }
  const rib = (z, w, dep) => { const n = 16; for (let i = 0; i < n; i++) { const a = -H.nave + 2 * H.nave * i / n, b = -H.nave + 2 * H.nave * (i + 1) / n, dn = (x) => { const e = 0.02, s = (vault(x + e) - vault(x - e)) / (2 * e) || 0, l = Math.hypot(1, s) || 1, k = Math.min(2.5, l); return [x + dep * s / k * (Math.abs(s) < 9 ? 1 : 0), vault(x) - dep / k]; }, A = dn(a), D = dn(b), iron = i === 3 || i === 12; S.ink(iron ? 'iron2' : 'oak2', iron ? SURF.plain : SURF.wood, 0.1); const e = iron ? 0.05 : 0, q = (p, y, t) => [p, y, t];
      S.q(q(A[0], A[1] - e, z - w - e), q(D[0], D[1] - e, z - w - e), q(D[0], D[1] - e, z + w + e), q(A[0], A[1] - e, z + w + e), [0, 5, z]); for (const s of [-1, 1]) S.q(q(a, vault(a), z + s * (w + e)), q(b, vault(b), z + s * (w + e)), q(D[0], D[1] - e, z + s * (w + e)), q(A[0], A[1] - e, z + s * (w + e)), [0, 12, z + s * 90]); } };
  for (const z of PIERS.concat([H.door - 0.25])) { rib(z, 0.2, 0.5); for (const s of [-1, 1]) { const x = s * (H.nave - 0.2); S.ink('oak2', SURF.wood, 0.1).b(x, 14.9, z, 0.2, 1.75, 0.2, 0, 1); S.ink('iron2').b(x, 14.2, z, 0.23, 0.09, 0.23).b(x, 15.7, z, 0.23, 0.09, 0.23); S.ink('pale', SURF.plain).b(x, 13.0, z, 0.3, 0.16, 0.32).b(x + s * 0.05, 12.7, z, 0.2, 0.16, 0.22); } }
  for (const z of BAYS) rib(z, 0.09, 0.22);
  S.ink('oak2', SURF.wood, 0.08); for (let j = 0; j < 12; j++) { const c = z0 + (z1 - z0) * (j + 0.5) / 12, h = (z1 - z0) / 24; S.b(0, vault(0) - 0.24, c, 0.17, 0.26, h, 0, 1); for (const s of [-1, 1]) S.b(s * 3.7, vault(3.7) - 0.16, c, 0.12, 0.18, h, 0, 1); }
  for (const z of PIERS) S.ink('gilt').d(0, vault(0) - 0.72, z, 0.12, 0.3, 0.2, 8, false).d(0, vault(0) - 0.8, z, 0.02, 0.12, 0.08, 8);
  /* the aisles */
  const flat = (x0, x1, zz0, zz1, y, along = 'z', gap = 1.12) => { const n = Math.round((x1 - x0) / 0.8), m = Math.round((zz1 - zz0) / 1.4); for (let i = 0; i < n; i++) { S.ink([0x4a3322, 0x3e2a1b, 0x523927][(i * 5) % 3], SURF.wood, 0.12); for (let j = 0; j < m; j++) S.q([x0 + (x1 - x0) * i / n, y, zz0 + (zz1 - zz0) * j / m], [x0 + (x1 - x0) * (i + 1) / n, y, zz0 + (zz1 - zz0) * j / m], [x0 + (x1 - x0) * (i + 1) / n, y, zz0 + (zz1 - zz0) * (j + 1) / m], [x0 + (x1 - x0) * i / n, y, zz0 + (zz1 - zz0) * (j + 1) / m], [(x0 + x1) / 2, y - 5, (zz0 + zz1) / 2]); } S.ink('oak2', SURF.wood, 0.1); const k = Math.round((along === 'z' ? zz1 - zz0 : x1 - x0) / gap); for (let i = 0; i <= k; i++) { const u = i / k; if (along === 'z') { const c = zz0 + 0.12 + (zz1 - zz0 - 0.24) * u; for (let p = 0; p < 4; p++) S.b(x0 + (x1 - x0) * (p + 0.5) / 4, y - 0.15, c, (x1 - x0) / 8, 0.16, 0.11, 0, 1); } else { const c = x0 + 0.12 + (x1 - x0 - 0.24) * u; for (let p = 0; p < 4; p++) S.b(c, y - 0.15, zz0 + (zz1 - zz0) * (p + 0.5) / 4, 0.11, 0.16, (zz1 - zz0) / 8, 0, 1); } } };
  S.flat = flat; flat(-H.wall, -H.back, H.n, H.s, H.aisle); flat(H.back, H.wall, H.n, 4.6, H.aisle); flat(H.back, 10.3, 4.6, H.s, H.aisle);
}
const BOARDS = [0x6b5034, 0x5e452c, 0x75593b, 0x664b30];
/* the pavings. The nave's: pale eight-sided flags with a small dark one set where four meet, in a border of dark stone; the aisles' in great dark flags */
function pavings(S) {
  S.put(0, 0, 0, 0); const M = S.M, t = 0.875, nx = 14, x0 = -6.125, z0 = H.n, nz = Math.floor((H.door + 0.45 - z0) / t);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + i * t, c = z0 + j * t, b = a + t, d = c + t, e = 0.17, pale = (i + j) % 2; S.ink(pale ? 0xb9ae98 : 0xa2988a, SURF.plain, 0.16); M.quad([a + e, 0, d], [b - e, 0, d], [b - e, 0, c], [a + e, 0, c]); M.quad([a, 0, d - e], [a + e, 0, d], [a + e, 0, c], [a, 0, c + e]); M.quad([b - e, 0, d], [b, 0, d - e], [b, 0, c + e], [b - e, 0, c]);
    S.ink((i * 7 + j * 3) % 9 ? 0x3a3c43 : 0x6a2a22, SURF.plain, 0.1); for (const [p, q, u, v] of [[a, c, 1, 1], [b, c, -1, 1], [b, d, -1, -1], [a, d, 1, -1]]) { const A = [p, 0, q], Bb = [p + u * e, 0, q], Cc = [p, 0, q + v * e]; if (u * v > 0) M.tri(A, Cc, Bb); else M.tri(A, Bb, Cc); } }
  const flags = (ax, bx, az, bz, y, w, ink, surf = SURF.plain) => { const M = S.M, wood = ink === BOARDS, n = Math.max(1, Math.round((bx - ax) / (wood ? 0.24 : w))), m = Math.max(1, Math.round((bz - az) / (wood ? 1.9 : w))); if (wood) surf = SURF.wood; for (let i = 0; i < n; i++) for (let j = 0; j < (wood ? m + 1 : m); j++) { const o = wood ? [0, 0.45, 0.2, 0.7][i % 4] : 0, cl = (v) => Math.min(1, Math.max(0, v)), p = ax + (bx - ax) * i / n, q = ax + (bx - ax) * (i + 1) / n, r = az + (bz - az) * cl((j - o) / m), s = az + (bz - az) * cl((j + 1 - o) / m), g = wood ? 0.005 : 0.012; if (s - r < 0.05) continue; S.ink(ink[(i * 5 + j * 3) % ink.length], surf, 0.14); M.quad([p + g, y, s - g], [q - g, y, s - g], [q - g, y, r + g], [p + g, y, r + g]); } S.ink(0x1d1d20, SURF.plain, 0); M.quad([ax, y - 0.006, bz], [bx, y - 0.006, bz], [bx, y - 0.006, az], [ax, y - 0.006, az]); };
  S.flags = flags; const D = [0x55575e, 0x4b4d55, 0x5f6168, 0x50525a], PL = [0x9d9484, 0xa89e8c, 0x938a7b];
  for (const s of [-1, 1]) { const lo = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; const [a, b] = lo(6.125, 8.2), [c, d] = lo(8.2, H.wall); flags(a, b, H.n, H.s, 0, 0.75, [0x3f4148, 0x45474e]); flags(c, d, H.n, H.s, 0, 0.95, D); const [e, f] = lo(6.125, 7); flags(e, f, H.s, H.door + 0.05, 0, 0.75, [0x3f4148, 0x45474e]); }
  flags(-6.125, 6.125, z0 + nz * t, H.door + 0.45, 0, 0.8, [0x3f4148, 0x45474e]);
  for (const s of [-1, 1]) flags(Math.min(s * H.wall, s * 16.1), Math.max(s * H.wall, s * 16.1), -1.75, 1.75, 0.002, 0.5, [0x2e2a28, 0x383330]);
  /* the ways through the walls */
  for (const [x, z, y] of [[-15, -2 * H.bay, 0], [-15, 2 * H.bay, 0], [15, -2 * H.bay, 0], [15, -5.55, DECK]]) flags(x - 0.4, x + 0.4, z - 0.95, z + 0.95, y, 0.8, D); flags(-23.9, -23.2, -7.95, -6.05, 0, 0.8, D); flags(11.45, 13.35, 4.6, 4.9, DECK, 0.95, PL);
  /* the dais: three steps, pale */
  for (const [zz, xx, y] of [[-5.0, 6.7, 0.2], [-5.6, 6.35, 0.4], [-6.2, 6.0, 0.6]]) { S.ink('pale2', SURF.plain, 0.08); const n = 8, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < (y > 0.5 ? m : 1); j++) { const w = 2 * xx / n, a = y > 0.5 ? H.n + (zz - H.n) * j / m : zz - 0.7, b = y > 0.5 ? H.n + (zz - H.n) * (j + 1) / m : zz; S.ink((i + j) % 2 ? 0xc2b8a2 : 0xb0a690, SURF.plain, 0.1).b(-xx + (i + 0.5) * w, y - 0.1, (a + b) / 2, w / 2 - 0.004, 0.1, (b - a) / 2 - 0.002, 0, 0.8, 2); } for (const s of [-1, 1]) S.ink('pale2').b(s * (xx - 0.005), y - 0.1, (H.n + zz) / 2, 0.01, 0.1, (zz - H.n) / 2); S.Z.floor(0, (H.n + zz) / 2, xx, (zz - H.n) / 2, 0, y); }
}
/* the piers' dressing: a shaft up each to the vault, with its base and cap; a shield on it, and candles */
function piers(S) {
  const marks = [['crimson', 'gilt', 'device'], ['blue', 'silver', 'bar'], ['green', 'gilt', 'cross'], ['iron2', 'crimson', 'half']];
  PIERS.forEach((z, i) => { for (const s of [-1, 1]) {
    const x = s * H.nave, end = i === 0 || i === 5; S.put(x, 0, z, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    S.ink('pale', SURF.plain, 0.05); for (let k = 0; k < 9; k++) S.d(0, 0.75 + k * 1.28, 0.02, 0.34, 0.34, 1.28, 10, false, 1); for (const e of end ? [] : [-1, 1]) for (let k = 0; k < 6; k++) S.ink('pale2', SURF.plain, 0.05).d(e * 0.47, 0.7 + k * 1.92, 0.0, 0.13, 0.13, 1.92, 7, false, 1);
    S.ink('pale2', SURF.plain, 0.06).b(0, 0.17, 0.12, 0.7, 0.17, 0.42).b(0, 0.42, 0.1, 0.62, 0.08, 0.36).d(0, 0.5, 0.02, 0.46, 0.35, 0.25, 10, false); S.ink('pale', SURF.plain, 0.05).d(0, 12.1, 0.02, 0.34, 0.5, 0.4, 10, false).b(0, 12.55, 0.06, 0.66, 0.07, 0.44).ink('gilt').d(0, 11.98, 0.02, 0.37, 0.37, 0.1, 10, false).d(0, 6.7, 0.02, 0.365, 0.365, 0.08, 10, false);
    S.Z.circle(x - s * 0.02, z, 0.36, 0, 12.6); S.solid(0, 0.12, 0.7, 0.42, 0, 0.34).shade(0.7, 0.5, 0.45, 0.25, 0, 0.1);
    if (i > 0 && i < 5) { const m = marks[(i - 1 + (s > 0 ? 2 : 0)) % 4]; T.shield(S, 0, 4.7, 0.36, 1.25, m[0], m[1], m[2]); for (const e of [-1, 1]) T.spear(S, [e * 0.75, 3.75, 0.38], [-e * 0.62, 6.0, 0.38]); T.sconce(S, 0, 2.75, 0.34); }
    /* the other face, to the aisle: a flat pilaster */
    if (!end) { S.put(s * H.back, 0, z, s < 0 ? -Math.PI / 2 : Math.PI / 2); S.ink('pale2', SURF.slab, 0.08); const up = s > 0 ? 6 : 8; for (let k = 0; k < up; k++) S.b(0, 0.8 + k * 1.4, 0.06, 0.42, 0.7, 0.07, 0, 1, 3); S.ink('pale2').b(0, 0.25, 0.09, 0.55, 0.25, 0.12).b(0, s > 0 ? 8.9 : 11.45, 0.08, 0.5, 0.1, 0.12); S.solid(0, 0.09, 0.55, 0.12, 0, 0.5); }
  } });
}

/* ---------------- the deck: the gallery, and the way round to the great window ---------------- */
function deck(S) {
  S.put(0, 0, 0, 0); const top = DECK, slab = (x0, x1, z0, z1, under = true, paved = true) => { S.Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, top); S.Z.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, top - 0.42, top - 0.1); S.occ.push([x0, top - 0.42, z0, x1, top - 0.05, z1]); if (paved) S.flags(x0, x1, z0, z1, top, 0.8, [0x7d7668, 0x8a8273, 0x736c60]); if (under) S.flat(x0, x1, z0, z1, top - 0.4, x1 - x0 > z1 - z0 ? 'x' : 'z', 1.12); };
  slab(H.back, H.wall, H.n, 4.6); slab(H.back, 10.3, 4.6, H.s); slab(10.3, H.wall, 4.6, H.s, true, false); for (const c of BAYS) { slab(H.nave, H.back, c - 1.49, c + 1.49, false); S.ink('oak2', SURF.wood); S.q([H.nave, top - 0.4, c - 1.49], [H.back, top - 0.4, c - 1.49], [H.back, top - 0.4, c + 1.49], [H.nave, top - 0.4, c + 1.49], [H.nave, 0, c]); }
  slab(5.3, H.nave, 8.2, H.balcony); slab(-H.nave, H.nave, H.balcony, H.door);
  /* its edges, in pale stone, and what carries them */
  const edge = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, hx = Math.max(0.09, Math.abs(x1 - x0) / 2 / n), hz = Math.max(0.09, Math.abs(z1 - z0) / 2 / n); S.ink(i % 2 ? 'pale' : 'pale2', SURF.plain, 0.06).b(x0 + (x1 - x0) * a, top - 0.21, z0 + (z1 - z0) * a, hx, 0.23, hz, 0, 0.9).b(x0 + (x1 - x0) * a, top - 0.02, z0 + (z1 - z0) * a, hx + (hx < 0.1 ? 0.05 : 0), 0.05, hz + (hz < 0.1 ? 0.05 : 0), 0, 1); } };
  for (const c of BAYS) if (c < 8) edge(H.nave, c - 1.49, H.nave, c + 1.49); edge(5.3, 8.2, H.nave, 8.2); edge(5.3, 8.2, 5.3, H.balcony); edge(-H.nave, H.balcony, 5.3, H.balcony);
  const corbel = (x, z, yaw) => { S.put(x, top - 0.42, z, yaw); S.ink('pale2', SURF.plain, 0.06).b(0, -0.2, 0.7, 0.2, 0.2, 0.72).b(0, -0.6, 0.48, 0.18, 0.22, 0.5).b(0, -0.98, 0.26, 0.16, 0.18, 0.28).b(0, -1.28, 0.12, 0.13, 0.14, 0.14); }; for (const x of [-6, -3.4, 3.4, 6]) corbel(x, H.door, Math.PI); for (const z of [11.2, 12.4]) corbel(H.nave, z, -Math.PI / 2); corbel(H.nave, 10.7, -Math.PI / 2); corbel(H.nave, 8.45, -Math.PI / 2);
  S.put(0, 0, 0, 0);
  /* the balustrade: a rail on turned stone, solid, and its rail is stood on */
  const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.3)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hx = ax ? L / 2 : 0.13, hz = ax ? 0.13 : L / 2; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * a; S.ink('pale', SURF.plain, 0.07).d(x, top + 0.12, z, 0.045, 0.085, 0.24, 6, false).d(x, top + 0.36, z, 0.085, 0.04, 0.26, 6, false).d(x, top + 0.62, z, 0.04, 0.065, 0.3, 6, false); } S.ink('pale2', SURF.plain, 0.06); const m = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i < m; i++) { const a = (i + 0.5) / m, x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * a; S.b(x, top + 0.06, z, ax ? L / 2 / m : 0.12, 0.06, ax ? 0.12 : L / 2 / m).b(x, top + 0.99, z, ax ? L / 2 / m : 0.15, 0.07, ax ? 0.15 : L / 2 / m, 0, 1); } S.Z.box(mx, mz, hx, hz, 0, top, top + 1.06); S.Z.floor(mx, mz, hx, hz, 0, top + 1.06); };
  for (const c of BAYS) if (c < 8) rail(H.nave + 0.2, c - 1.49, H.nave + 0.2, c + 1.49); rail(5.5, 8.35, H.nave, 8.35); rail(5.5, 8.35, 5.5, H.balcony + 0.2); rail(-H.nave, H.balcony + 0.2, 5.5, H.balcony + 0.2);
  for (const [x, z] of [[5.5, 8.35], [5.5, H.balcony + 0.2], [-6.8, H.balcony + 0.2], [-0.6, H.balcony + 0.2]]) { S.ink('pale', SURF.plain).b(x, top + 0.55, z, 0.19, 0.55, 0.19).ink('pale2').b(x, top + 1.13, z, 0.23, 0.05, 0.23).d(x, top + 1.18, z, 0.09, 0.16, 0.14, 8, false).d(x, top + 1.32, z, 0.16, 0.04, 0.16, 8); S.Z.box(x, z, 0.2, 0.2, 0, top, top + 1.4); S.Z.floor(x, z, 0.2, 0.2, 0, top + 1.4); }
}

/* ---------------- the small rooms: four walls with their holes, a floor, a ceiling on beams ---------------- */
function room(S, r, o) {
  const [x0, z0, x1, z1, y0, y1] = r, sides = [['z', z0, 1, x0, x1, o.n], ['z', z1, -1, x0, x1, o.s], ['x', x0, 1, z0, z1, o.w], ['x', x1, -1, z0, z1, o.e]], thick = o.thick || [0.4, 1.5, 0.4, 0.4]; S.put(0, 0, 0, 0);
  const tone = o.tone || ((y) => S.ink(y - y0 < 1.1 ? INK.dark2 : INK.dark, SURF.stone, 0.1));
  sides.forEach(([axis, at, f, a, b, holes = []], i) => { S.ink('dark', SURF.slab, 0.1); S.wall(axis, at, f, a, b, y0, y1, holes, { tone, step: 1.1, rise: 1.1 }); S.mass(axis, at, f, thick[i], a - 0.4, b + 0.4, y0, y1 + 3, holes); for (const h of holes) if (h.trim !== false) { S.ink('pale2', SURF.plain, 0.07); S.surround(axis, at, f, h, h.hw > 1.2 ? 0.26 : 0.2, 0.08); } });
  if (o.floor !== false) S.flags(x0, x1, z0, z1, y0, o.tile || 0.8, o.floor || [0x55575e, 0x4b4d55, 0x5f6168]); S.flat(x0, x1, z0, z1, y1, o.beams || 'z', 1.2);
  S.occ.push([x0, y1, z0, x1, y1 + 0.3, z1]);
}
/* a slit through a tower's wall, its glass far down it */
const arrow = (S, axis, at, f, h, depth) => { S.ink('dark2', SURF.slab, 0.08); S.reveal(axis, at, f, h, depth, { k: 0.36, ky: 0.9 }); S.window(axis, at, f, h, depth, { k: 0.36, ky: 0.9, day: 2.6, area: 3, reach: 14 }); };
/* a chimney piece on a wall: jambs, a hood to the ceiling, the fire in it. The hearth stands out from the wall, 0.85 m deep; its front to +z */
function chimney(S, hw, h, hood, logsHw) {
  S.ink('pale2', SURF.slab, 0.08); for (const s of [-1, 1]) { S.b(s * (hw + 0.2), h / 2, 0.42, 0.2, h / 2, 0.44).b(s * (hw + 0.2), 0.12, 0.45, 0.25, 0.12, 0.47); S.solid(s * (hw + 0.2), 0.42, 0.22, 0.45, 0, h); } S.ink('pale', SURF.plain, 0.06).b(0, h + 0.12, 0.48, hw + 0.5, 0.14, 0.52).ink('pale2').b(0, h + 0.3, 0.5, hw + 0.56, 0.05, 0.58); S.solid(0, 0.48, hw + 0.52, 0.54, h, h + 0.35);
  S.ink(0x2c2826, SURF.stone, 0.15).b(0, h / 2, 0.03, hw, h / 2, 0.03); S.flags && S.ink(0x38332f).b(0, 0.03, 0.62, hw + 0.45, 0.03, 0.62);
  const a = hw + 0.38, b = hw * 0.62, n = 4, M = S.M; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, X = (t) => a + (b - a) * t, Z = (t) => 0.86 - 0.42 * t, Y = (t) => h + 0.35 + (hood - h - 0.35) * t; S.ink('dark', SURF.stone, 0.08); M.quad([-X(u), Y(u), Z(u)], [X(u), Y(u), Z(u)], [X(v), Y(v), Z(v)], [-X(v), Y(v), Z(v)]); M.quad([X(u), Y(u), Z(u)], [X(u), Y(u), 0], [X(v), Y(v), 0], [X(v), Y(v), Z(v)]); M.quad([-X(u), Y(u), 0], [-X(u), Y(u), Z(u)], [-X(v), Y(v), Z(v)], [-X(v), Y(v), 0]); S.solid(0, Z(v) / 2, X(v), Z(v) / 2, Y(u), Y(v)); }
  const k = [S.x, S.y, S.z, S.yaw], p = S.world(0, 0.06, 0.42); S.put(p[0], p[1], p[2], k[3]); T.logs(S, logsHw, 0.62); S.put(...k); S.lamp(0, 0.75, 0.75, 8, 11, 0);
}

function rooms(S) {
  const gz = 2 * H.bay;
  S.Z.box(-20.5, 0, 3.1, 4.2, 0, 0, 22);   /* what lies between the west rooms: rock-solid, or the camera's arm finds it */
  /* the guardroom */
  room(S, R.guard, { e: [door(gz)], s: [{ ...slit(-19.5, 6.25), pane: 0.25 }], w: [{ ...slit(8.5, 6.25), pane: 0.25 }], thick: [0.6, 1.5, 1.5, 0.4], floor: [0x5a564e, 0x504c46, 0x635e55] });
  arrow(S, 'z', R.guard[3], -1, slit(-19.5, 6.25), 0.8); arrow(S, 'x', R.guard[0], 1, slit(8.5, 6.25), 0.8);
  /* the muniment room */
  room(S, R.papers, { e: [door(-gz)], n: [{ ...slit(-19.5, 6.25), pane: 0.25 }], w: [door(-7)], thick: [1.5, 0.6, 0.4, 0.4], floor: BOARDS, tile: 0.6 }); arrow(S, 'z', R.papers[1], 1, slit(-19.5, 6.25), 0.8);
  S.ink('pale2', SURF.slab, 0.07); S.reveal('x', R.papers[0], 1, door(-7), 0.7);
  /* the council room, panelled to a man's height and a half */
  room(S, R.council, { e: [door(-7)], s: [WING(-26.8), WING(-33.2)], thick: [1.5, 1.5, 1.5, 0.35], floor: BOARDS, tile: 0.7, beams: 'x', tone: (y) => S.ink(y < 1.1 ? INK.dark2 : INK.dark, SURF.stone, 0.1) });
  for (const c of [-26.8, -33.2]) { S.ink('pale2', SURF.slab, 0.07); S.reveal('z', R.council[3], -1, WING(c), 0.6); S.window('z', R.council[3], -1, WING(c), 0.6, { rows: [0, 0.1, 0.5, 0.9, 1], tint: (i, j, n, m) => (j === m - 1 ? [1, 0.74, 0.28] : null), bars: { u: [0], y: [6.2] }, day: 3.6 }); }
  /* the stair's tower */
  room(S, R.stair, { w: [door(-gz), door(-5.55, DECK)], n: [{ ...slit(19.5, 6.25), pane: 0.25 }, { ...slit(19.5, 13.25), pane: 0.25 }], e: [{ ...slit(-8.5, 6.25), pane: 0.25 }, { ...slit(-8.5, 13.25), pane: 0.25 }], thick: [1.5, 0.6, 0.4, 1.5] });
  for (const y of [6.25, 13.25]) { arrow(S, 'z', R.stair[1], 1, slit(19.5, y), 0.8); arrow(S, 'x', R.stair[2], -1, slit(-8.5, y), 0.8); }
  stair(S);
  /* the study: its own two partitions within the hall, its floor and its window */
  const st = R.study; room(S, st, { n: [door(12.4, DECK)], s: [HIGH(12), { ...slit(19.5, 13.25), pane: 0.25 }], e: [{ ...slit(8.5, 13.25), pane: 0.25 }], thick: [0.3, 1.5, 0.3, 1.5], floor: BOARDS, tile: 0.6, tone: (y) => S.ink(y - DECK > 3.1 ? 0x8d8371 : 0x7c7363, SURF.plaster, 0.08) });
  S.Z.floor((st[0] + st[2]) / 2 + 2.2, (st[1] + st[3]) / 2, (st[2] - st[0]) / 2 - 2.1, (st[3] - st[1]) / 2 + 0.1, 0, DECK); S.Z.box(19, 8, 4.4, 3.4, 0, DECK - 0.4, DECK - 0.1);
  S.ink('pale2', SURF.slab, 0.07); S.reveal('z', st[3], -1, HIGH(12), 0.6); S.window('z', st[3], -1, HIGH(12), 0.6, { clear: true, rows: [0, 0.72, 0.9, 1], tint: (i, j) => (j === 2 ? [1, 0.74, 0.28] : j === 1 ? (i % 2 ? [1, 0.3, 0.24] : null) : null), bars: { u: [0], y: [15.6] }, day: 1.6 }); arrow(S, 'z', st[3], -1, slit(19.5, 13.25), 1.2); arrow(S, 'x', st[2], -1, slit(8.5, 13.25), 0.8);
  /* the partitions' other faces, seen from the gallery: timber framed */
  const part = (y) => S.ink(0x6f6757, SURF.plaster, 0.1); S.wall('z', 4.6, -1, 10.3, H.wall, DECK, H.aisle, [door(12.4, DECK)], { tone: part }); S.wall('x', 10.3, -1, 4.6, H.s, DECK, H.aisle, [], { tone: part }); S.ink('oak2', SURF.wood, 0.08); S.reveal('z', 4.6, -1, door(12.4, DECK), 0.3); S.surround('z', 4.6, -1, door(12.4, DECK), 0.16, 0.07);
  for (const x of [10.36, 14.5]) S.b(x, DECK + 3.75, 4.56, 0.1, 3.75, 0.08, 0, 1); for (const z of [4.65, 6.8, 9, 11.1]) S.b(10.26, DECK + 3.75, z, 0.08, 3.75, 0.1, 0, 1); for (const y of [DECK + 0.12, DECK + 3.55, DECK + 5.6]) { for (const [a, b] of y < DECK + 1 ? [[10.3, 11.3], [13.5, 14.6]] : [[10.3, 12.45], [12.45, 14.6]]) S.b((a + b) / 2, y, 4.55, (b - a) / 2, 0.09, 0.07, 0, 1); for (const z of [5.7, 7.9, 10.1]) S.b(10.25, y, z, 0.07, 0.09, 1.1, 0, 1); }
  S.occ.push([10.3, DECK, 4.6, 11.45, H.aisle, 4.9], [13.35, DECK, 4.6, 14.6, H.aisle, 4.9]);
}
/* once round a square newel from the hall's floor to the gallery's, four flights, each a slope to walk with its treads drawn */
function stair(S) {
  const [x0, z0, x1, z1] = R.stair, w = 1.9, a = x0 + w, b = x1 - w, c = z0 + w, d = z1 - w, h = DECK / 4, n = 13; S.put(0, 0, 0, 0);
  const faces = [['z', d, 1, a, b], ['z', c, -1, a, b], ['x', a, -1, c, d], ['x', b, 1, c, d]]; for (const [axis, at, f, u0, u1] of faces) { S.ink('dark2', SURF.slab, 0.1); S.wall(axis, at, f, u0, u1, 0, 15.6, [], { step: 1, rise: 1 }); } S.Z.box((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, 0, 0, 18); S.occ.push([a, 0, c, b, 15.6, d]);
  const land = (xa, xb, za, zb, y) => { S.ink('pale2', SURF.plain, 0.08).b((xa + xb) / 2, y - 0.2, (za + zb) / 2, (xb - xa) / 2, 0.2, (zb - za) / 2, 0, 0.8); S.Z.floor((xa + xb) / 2, (za + zb) / 2, (xb - xa) / 2, (zb - za) / 2, 0, y); S.Z.box((xa + xb) / 2, (za + zb) / 2, (xb - xa) / 2, (zb - za) / 2, 0, y - 0.4, y - 0.15); };
  land(b, x1, d, z1, h); land(b, x1, z0, c, 2 * h); land(x0, a, z0, c, 3 * h); land(x0, a, d, z1, 4 * h);
  const flight = (axis, u0, u1, v0, v1, y0) => { const L = u1 - u0, r = h / n; for (let i = 0; i < n; i++) { const m = u0 + L * (i + 0.5) / n, y = y0 + (i + 1) * r; S.ink(i % 2 ? 0x8a8273 : 0x7c7567, SURF.plain, 0.08); if (axis === 'x') S.b(m, y - 0.22, (v0 + v1) / 2, Math.abs(L) / n / 2, 0.22, (v1 - v0) / 2, 0, 0.75); else S.b((v0 + v1) / 2, y - 0.22, m, (v1 - v0) / 2, 0.22, Math.abs(L) / n / 2, 0, 0.75); }
    const hl = Math.abs(L) / 2, sg = Math.sign(L), mid = (u0 + u1) / 2, vm = (v0 + v1) / 2, vh = (v1 - v0) / 2; if (axis === 'x') S.Z.floor(mid, vm, hl, vh, 0, (lx) => y0 + h * (0.5 + sg * lx / (2 * hl))); else S.Z.floor(vm, mid, vh, hl, 0, (lx, lz) => y0 + h * (0.5 + sg * lz / (2 * hl)));
    for (let i = 1; i < 6; i++) { const e0 = u0 + L * i / 6, e1 = u0 + L * (i + 1) / 6, y = y0 + h * i / 6; if (axis === 'x') S.Z.box((e0 + e1) / 2, vm, Math.abs(e1 - e0) / 2, vh, 0, y - 0.45, y - 0.16); else S.Z.box(vm, (e0 + e1) / 2, vh, Math.abs(e1 - e0) / 2, 0, y - 0.45, y - 0.16); } };
  flight('x', a, b, d, z1, 0); flight('z', d, c, b, x1, h); flight('x', b, a, z0, c, 2 * h); flight('z', c, d, x0, a, 3 * h);
  /* a rope for the hand along the newel, and candles at each turn */
  S.put(x1, h, z1 - 0.95, -Math.PI / 2); T.sconce(S, 0, 2.1, 0, 2.4, 8); S.put(b + 0.95, 2 * h, z0, 0); T.sconce(S, 0, 2.1, 0, 2.4, 8); S.put(x0, 3 * h, z0 + 0.95, Math.PI / 2); T.sconce(S, 0, 2.1, 0, 2.4, 8); S.put(a + 1.2, 0, z1, Math.PI); T.sconce(S, 0, 2.6, 0, 2.4, 8); S.put(x0 + 0.95, 4 * h, z1, Math.PI); T.sconce(S, 0, 2.2, 0, 2.4, 8);
  /* a little room under the third flight's foot: brooms and buckets */
  S.put(x1 - 0.9, 0, z0 + 0.9, 0); T.barrel(S); S.put(x1 - 0.75, 0, z0 + 1.75, 0); T.barrel(S, 0.26); S.put(0, 0, 0, 0);
}

/* ---------------- what is in the hall ---------------- */
function furnish(S) {
  /* the runner, from the door to the high seat, worn down its middle; up the steps in three pieces */
  const wear = (u) => 0.62 * Math.exp(-((u / 0.42) ** 2)); S.put(0, 0, 5.1, 0); T.carpet(S, 1.35, 10.1, 0.022, 0x8c1d19, { open: true, wear: (u, v) => wear(u) * (0.75 + 0.25 * Math.sin(v * 17)) + 0.2 * Math.max(0, v - 0.75) * 4 }); for (const [z0, z1, y] of [[-5.6, -5, 0.2], [-6.2, -5.6, 0.4], [-8.75, -6.2, 0.6]]) { S.put(0, y, (z0 + z1) / 2, 0); T.carpet(S, 1.35, (z1 - z0) / 2, 0.018, 0x8c1d19, { open: true, wear }); S.ink('crimson', SURF.cloth).b(0, -0.09, (z1 - z0) / 2 + 0.012, 1.35, 0.1, 0.012).ink('brass').d(-1.42, -0.18, (z1 - z0) / 2 + 0.03, 0.025, 0.025, 0.04, 6).b(0, -0.17, (z1 - z0) / 2 + 0.03, 1.42, 0.012, 0.012); }
  highSeat(S);
  /* the wheels of candles */
  for (const z of [6.7, 0.1, -6.4]) { S.put(0, 8.6, z, 0.2 * z); T.wheel(S, z === 0.1 ? 1.9 : 1.6, vault(0) - 0.5 - 8.6, z === 0.1 ? 16 : 12); }
  /* the long tables, two a side, benches to them, and what was left on them */
  for (const s of [-1, 1]) for (const z of [7.4, 0.9]) { S.put(s * 4.25, 0, z, Math.PI / 2); T.table(S, 2.6, 0.5); T.runner(S, 2.6, 0.2, 0.75, s > 0 ? 'crimson' : 'wine'); laidTable(S, s, z); for (const e of [-1, 1]) { S.put(s * 4.25 + e * 0.83, 0, z + (e > 0 ? 0.12 : -0.06), Math.PI / 2 + (e * s > 0 && z < 2 ? 0.05 : 0)); T.bench(S, 2.3); } }
  /* a lord's chair drawn up to a table's end, a cloak over it */
  S.put(-4.2, 0, 4.15, Math.PI - 0.35); T.chair(S, { arms: true, pad: 'wine', tall: 1.2, w: 0.29 }); T.cloak(S, 0x27405c, 1.2);
  hearths(S); aisles(S); gallery(S);
}
function laidTable(S, s, z) {
  const y = 0.755, k = s > 0 ? (z > 4 ? 0 : 1) : z > 4 ? 2 : 3; T.stick(S, 0, y + 0.004, 0, 3, 0.24); T.stick(S, 1.75, y + 0.004, 0.02, 1); S.lamp(0, y + 0.75, 0, 1.9, 5.5);
  if (k === 0) { for (const [x, zz, f] of [[-2.1, -0.3, 1], [-1.2, 0.3, 0], [0.9, -0.31, 2]]) T.plate(S, x, y, zz, f); T.loaf(S, -0.65, y, -0.05, 0.4); T.jug(S, -1.7, y, 0.1); T.mug(S, -1.8, y, -0.36); T.mug(S, -1.35, y, 0.36); T.mug(S, 1.2, y, -0.34); T.apples(S, 0.95, y + 0.005, 0.12); }
  if (k === 1) { T.paper(S, -1.0, y, 0.3, 0.2, true); T.paper(S, -0.75, y + 0.004, 0.26, -0.3); T.paper(S, -1.5, y, 0.34, 1.2); T.quill(S, -0.5, y, 0.33); T.cup(S, -1.25, y, 0.05); T.book(S, 1.1, y, -0.25, 0.3, INK.green); T.book(S, 1.12, y + 0.06, -0.26, 0.1, INK.leather); T.jug(S, 0.6, y, 0.32); T.scroll(S, -2.0, y, -0.2, 0.5); }
  if (k === 2) { for (const x of [-1.9, -1.1, 0.8, 1.6]) for (const e of [-1, 1]) { T.plate(S, x, y, e * 0.33, x === 0.8 ? 1 : 0); T.cup(S, x + 0.24, y, e * 0.28); } T.jug(S, -0.5, y, 0.03, 0x9a9ea6); T.loaf(S, 0.55, y, 0.08, -0.2); T.loaf(S, -1.5, y, 0.02, 0.9); }
  if (k === 3) { /* a game of stones on a board, left half played */ S.ink('oak3', SURF.wood).b(-1.1, y + 0.015, 0, 0.26, 0.015, 0.26); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) S.ink('linen').b(-1.31 + i * 0.084, y + 0.0315, -0.21 + j * 0.084, 0.04, 0.001, 0.04); for (const [i, j, c] of [[0, 1, 1], [1, 1, 0], [1, 2, 1], [2, 2, 0], [3, 2, 1], [3, 3, 0], [2, 4, 1], [4, 3, 0], [5, 4, 0], [0, 4, 1]]) S.ink(c ? 'iron2' : 'bone').d(-1.31 + i * 0.084, y + 0.032, -0.21 + j * 0.084, 0.03, 0.026, 0.02, 8); T.mug(S, -1.55, y, -0.3); T.mug(S, -0.6, y, 0.32); T.apples(S, 0.8, y + 0.005, 0); T.plate(S, 1.4, y, 0.3, 2); T.jug(S, 0.5, y, -0.28); }
}
function highSeat(S) {
  S.put(0, 0.6, -9.75, 0); S.ink('pale', SURF.plain, 0.05).b(0, 0.09, 0.05, 1.25, 0.09, 0.95).ink('gilt').b(0, 0.165, 1.005, 1.25, 0.018, 0.012); S.solid(0, 0.05, 1.25, 0.95, 0, 0.18).shade(1.25, 0.95, 0.5, 0.3);
  S.put(0, 0.78, -9.95, 0); const M = S.M;
  S.ink('oak2', SURF.wood, 0.08).b(0, 0.2, 0.1, 0.56, 0.2, 0.42).ink('oak', SURF.wood).b(0, 0.42, 0.1, 0.6, 0.04, 0.46); S.ink('crimson', SURF.cloth, 0.06).b(0, 0.49, 0.14, 0.44, 0.045, 0.38).b(0, 1.35, -0.24, 0.42, 0.72, 0.035); S.ink('gilt').b(0, 0.31, 0.53, 0.5, 0.03, 0.012).b(0, 0.12, 0.53, 0.5, 0.03, 0.012);
  for (const s of [-1, 1]) { S.ink('oak2', SURF.wood, 0.08).b(s * 0.56, 1.25, -0.3, 0.07, 1.25, 0.08).b(s * 0.55, 0.6, 0.12, 0.055, 0.17, 0.4).b(s * 0.55, 0.8, 0.14, 0.08, 0.04, 0.46).ink('gilt').d(s * 0.55, 0.78, 0.6, 0.075, 0.075, 0.1, 8).d(s * 0.55, 0.88, 0.6, 0.075, 0.02, 0.07, 8).d(s * 0.56, 2.5, -0.3, 0.1, 0.1, 0.07, 8).d(s * 0.56, 2.57, -0.3, 0.09, 0.015, 0.3, 8).b(s * 0.46, 1.35, -0.21, 0.022, 0.74, 0.02); S.solid(s * 0.55, 0.12, 0.08, 0.46, 0, 0.84); }
  /* its back runs up to a point with the lord's device in it */
  for (const [x, w, y] of [[0, 0.17, 3.15], [-0.3, 0.13, 2.8], [0.3, 0.13, 2.8]]) S.ink('oak', SURF.wood, 0.06).b(x, y / 2 + 1, -0.32, w, y / 2 - 1, 0.05); S.ink('gilt'); M.tri([-0.19, 3.15, -0.26], [0.19, 3.15, -0.26], [0, 3.6, -0.26]); M.tri([0.19, 3.15, -0.38], [-0.19, 3.15, -0.38], [0, 3.6, -0.38]); S.q([-0.19, 3.15, -0.26], [0, 3.6, -0.26], [0, 3.6, -0.38], [-0.19, 3.15, -0.38], [-9, 9, -0.3]); S.q([0.19, 3.15, -0.26], [0, 3.6, -0.26], [0, 3.6, -0.38], [0.19, 3.15, -0.38], [9, 9, -0.3]); S.b(0, 2.12, -0.24, 0.5, 0.035, 0.03); T.device(S, 0, 2.55, -0.25, 0.85);
  S.solid(0, 0.12, 0.52, 0.42, 0, 0.53).solid(0, -0.31, 0.62, 0.09, 0, 3.0);
  /* a footstool, two lesser seats, and a small table at the right hand with a cup and a letter */
  S.put(0, 0.78, -9.05, 0); S.ink('oak2', SURF.wood).b(0, 0.06, 0, 0.3, 0.06, 0.16).ink('crimson', SURF.cloth).b(0, 0.15, 0, 0.28, 0.035, 0.15); S.solid(0, 0, 0.3, 0.16, 0, 0.19); for (const s of [-1, 1]) { S.put(s * 2.35, 0.6, -9.7, -s * 0.12); T.chair(S, { arms: true, pad: 'crimson', tall: 1.6, w: 0.32, ink: 'oak2' }); S.put(s * 4.75, 0.6, -8.6, 0); T.candelabrum(S, 2.05); }
  S.put(1.42, 0.6, -9.3, 0); S.ink('oak', SURF.wood).d(0, 0, 0, 0.17, 0.05, 0.1, 8, false).d(0, 0.1, 0, 0.045, 0.045, 0.5, 8, false).d(0, 0.6, 0, 0.24, 0.24, 0.035, 12); S.solid(0, 0, 0.21, 0.21, 0, 0.635).shade(0.15, 0.15, 0.4, 0.15); T.cup(S, 0.08, 0.637, 0.07, 'gilt'); T.paper(S, -0.07, 0.637, -0.02, 0.5, true);
  /* the hanging: crimson and gold, from under the high slits to the dais, in five breadths, and a tester over the seat */
  S.put(0, 0, H.n + 0.06, 0); S.picture(-2.6, 2.6, 1.15, 11.4, 0.02, 40, 48, (u, v) => { const a = Math.abs(u - 0.5) * 2; if (a > 0.955 || v < 0.03) return 0xb38d30; if (a > 0.9) return 0x4a0f12; const b = (u * 5) % 1; if (b < 0.045 || b > 0.955) return 0xa07c2a; const i = Math.floor(u * 40), j = Math.floor(v * 48); if (a > 0.42 && i % 4 === 2 && j % 6 === (Math.floor(i / 4) % 2 ? 1 : 4)) return 0xb38d30; return Math.floor(u * 5) % 2 ? 0x8c1d19 : 0x7a1716; }, 0.13);
  S.ink('gilt', SURF.cloth, 0.2); for (let i = 0; i < 52; i++) S.b(-2.6 + (i + 0.5) * 0.1, 1.05, 0.06, 0.026, 0.12, 0.012); S.ink('oak2', SURF.wood).b(0, 11.46, 0.1, 2.85, 0.07, 0.08).ink('gilt'); for (const s of [-1, 1]) S.d(s * 2.9, 11.36, 0.1, 0.1, 0.1, 0.2, 8); T.device(S, 0, 7.0, 0.17, 4.2);
  S.ink('oak2', SURF.wood).b(0, 5.02, 0.95, 1.45, 0.05, 0.95).ink('crimson', SURF.cloth).b(0, 4.95, 0.95, 1.4, 0.03, 0.92); for (let i = 0; i < 14; i++) { const x = -1.35 + i * 2.7 / 13; S.ink(i % 2 ? 'crimson' : 'gilt', SURF.cloth, 0.08).b(x, 4.8, 1.9, 0.1, 0.17 + (i % 2 ? 0.05 : 0), 0.015); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) S.ink(i % 2 ? 'crimson' : 'gilt', SURF.cloth, 0.08).b(s * 1.42, 4.8, 0.15 + i * 0.21, 0.015, 0.17 + (i % 2 ? 0.05 : 0), 0.1); S.ink('gilt').b(0, 5.06, 1.92, 1.5, 0.045, 0.03); for (const s of [-1, 1]) { S.b(s * 1.45, 5.06, 0.95, 0.03, 0.045, 0.97).ink('iron').bar([s * 1.4, 5.1, 1.85], [s * 1.4, 7.0, 0.1], 0.02).ink('gilt'); } S.solid(0, 0.95, 1.45, 0.97, 4.6, 5.1);
  for (const s of [-1, 1]) T.banner(S, s * 4.1, 11.0, 5.2, 0.08, 0.62, 'blue');
}
function hearths(S) {
  for (const s of [-1, 1]) {
    S.put(s * H.wall, 0, 0, -s * Math.PI / 2);   /* the fire's front to +z, the hall */
    /* the chimney piece: great jambs, a mantel, a hood that narrows as it goes up */
    S.ink('pale', SURF.slab, 0.07); for (const e of [-1, 1]) { S.b(e * 2.12, 1.45, 0.28, 0.34, 1.45, 0.3).ink('pale2').b(e * 2.12, 0.2, 0.32, 0.42, 0.2, 0.36).b(e * 2.12, 2.78, 0.32, 0.42, 0.14, 0.38).ink('pale', SURF.slab, 0.07); S.solid(e * 2.12, 0.3, 0.38, 0.34, 0, 3.0); }
    const M = S.M, a = 2.5, A = (e) => [e * HEARTH.hw, HEARTH.hs]; const n = 8; for (let i = 0; i < n; i++) { const u = -1.78 + 3.56 * i / n, v = -1.78 + 3.56 * (i + 1) / n, t = (x) => HEARTH.hs + HEARTH.rise * Math.sqrt(Math.max(0, 1 - (x / 1.78) ** 2)); S.ink('pale', SURF.slab, 0.08); M.quad([u, t(u), 0.5], [v, t(v), 0.5], [v, 3.35, 0.5], [u, 3.35, 0.5]); S.ink('pale2'); S.q([u, t(u), 0.5], [v, t(v), 0.5], [v, t(v), 0], [u, t(u), 0], [0, 1, 0.2]); } S.b(0, 3.12, 0.505, 0.2, 0.28, 0.06); S.solid(0, 0.25, 1.78, 0.25, 2.95, 3.35);
    S.ink('pale', SURF.plain, 0.05).b(0, 3.46, 0.36, 2.72, 0.12, 0.42).ink('pale2').b(0, 3.62, 0.38, 2.82, 0.05, 0.48); S.solid(0, 0.36, 2.75, 0.46, 3.34, 3.67); S.ink('dark', SURF.slab, 0.08);
    const m = 5, X = (t) => a - 1.35 * t, Zz = (t) => 0.62 - 0.35 * t, Y = (t) => 3.67 + 6.0 * t; for (let i = 0; i < m; i++) { const u = i / m, v = (i + 1) / m; for (const [p, q] of [[-1, 0], [0, 1]]) M.quad([p * X(u), Y(u), Zz(u)], [q * X(u), Y(u), Zz(u)], [q * X(v), Y(v), Zz(v)], [p * X(v), Y(v), Zz(v)]); M.quad([X(u), Y(u), Zz(u)], [X(u), Y(u), 0], [X(v), Y(v), 0], [X(v), Y(v), Zz(v)]); M.quad([-X(u), Y(u), 0], [-X(u), Y(u), Zz(u)], [-X(v), Y(v), Zz(v)], [-X(v), Y(v), 0]); S.solid(0, Zz(v) / 2, X(v), Zz(v) / 2, Y(u), Y(v)); }
    S.put(s * (H.wall - 0.5), 0, 0, -s * Math.PI / 2); S.ink('iron'); if (s < 0) T.device(S, 0, 5.6, 0.03, 2.6); else { T.shield(S, 0, 5.7, 0.02, 2.0, 'crimson', 'gilt', 'device'); T.sword(S, 0, 7.6, 0.2, 2.9); }
    S.put(s * H.wall, 0, 0, -s * Math.PI / 2); T.cup(S, -1.5, 3.67, 0.5, 'gilt'); T.jug(S, -1.1, 3.67, 0.45, 0x7a5a30); T.stick(S, 1.5, 3.67, 0.5, 1, 0.3); T.stick(S, 1.9, 3.67, 0.45, 1, 0.2); T.scroll(S, 0.4, 3.67, 0.55, 0.3);
    /* the fire: low at the back, so that one may stand in the chimney beside it */
    S.put(s * (H.wall + 0.85), 0, 0, -s * Math.PI / 2); T.logs(S, 1.0, 1.0); S.put(s * H.wall, 0, 0, -s * Math.PI / 2); S.lamp(0, 1.0, -0.1, 21, 15, 0); S.lamp(0, 1.6, 0.9, 13, 13, 0);
    /* beside it: wood stacked, the irons, two settles drawn up and a rug between them */
    S.put(s * (H.wall - 0.35), 0, 3.35, 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) { S.ink(0x4a3420, SURF.wood, 0.25); S.M.log(0, 0.1 + r * 0.17, -0.3 + i * 0.2 + (r % 2) * 0.1, 0.095, 0.3, 7, 0); } S.solid(0, 0, 0.3, 0.4, 0, 0.7).shade(0.3, 0.4, 0.55, 0.2);
    S.put(s * (H.wall - 0.25), 0, -2.95, 0); S.ink('iron'); for (const [z, h] of [[-0.1, 1.15], [0.05, 1.05], [0.2, 1.1]]) { S.bar([s * 0.15, h, z], [-s * 0.08, 0.02, z + 0.03], 0.012); S.ink('brass').d(s * 0.15, h, z, 0.028, 0.02, 0.05, 6).ink('iron'); }
    S.put(s * 11.0, 0, 0, Math.PI / 2); T.carpet(S, 1.7, 1.25, 0.02, s < 0 ? 0x27365c : 0x5c1518, { cell: 0.15, wear: (u, v) => 0.3 * Math.exp(-(u * u + v * v) * 2) }); S.put(s * 11.1, 0, 2.1, Math.PI); T.settle(S, 0.95); S.put(s * 11.25, 0, -2.05, 0.05); T.settle(S, 0.8);
  }
  /* the dog's bed by the west fire: a basket, a blanket, a bone and a bowl */
  S.put(-13.05, 0, 1.55, 0.4); S.ink(0x7a5a34, SURF.wood, 0.2); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (i === 6) continue; S.b(Math.sin(a) * 0.47, 0.11, Math.cos(a) * 0.38, 0.13, 0.11, 0.045, a * 0.98); } S.ink(0x6a2a24, SURF.cloth, 0.2).d(0, 0.02, 0, 0.44, 0.4, 0.09, 12).ink(0x9a8a6a, SURF.cloth, 0.2).b(0.1, 0.12, 0.03, 0.22, 0.018, 0.2, 0.5); S.ink('bone').b(-0.16, 0.13, 0.1, 0.09, 0.014, 0.016, 0.7).d(-0.24, 0.115, 0.16, 0.025, 0.025, 0.03, 6).d(-0.09, 0.115, 0.04, 0.025, 0.025, 0.03, 6); S.solid(0, 0, 0.44, 0.36, 0, 0.13).shade(0.45, 0.38, 0.5, 0.2); S.put(-12.35, 0, 1.4, 0); S.ink(0x7a6a55).d(0, 0, 0, 0.09, 0.13, 0.07, 10, false).d(0, 0.03, 0, 0.1, 0.1, 0.003, 10);
  S.put(-10.4, 0, 0.55, 0.3); T.stool(S); T.book(S, 0, 0.457, 0, 0.5, INK.wine, true); S.put(10.2, 0, -0.5, 0); T.stool(S, 0.22); T.mug(S, 0.03, 0.457, 0.02);
}
function aisles(S) {
  const W = -Math.PI / 2 * -1, E = -Math.PI / 2;
  /* the tapestries: two a side at the hall's own height, and over them in the west aisle the great banners */
  S.put(-H.wall + 0.05, 0, -5.55, W); T.tapestry(S, 0, 2.5, 8.6, 1.75, 0.05, 'lake'); S.put(-H.wall + 0.05, 0, 5.55, W); T.tapestry(S, 0, 2.5, 8.6, 1.75, 0.05, 'gate'); S.put(H.wall - 0.05, 0, -5.55, E); T.tapestry(S, 0, 2.5, 8.4, 1.75, 0.05, 'wood'); S.put(H.wall - 0.05, 0, 5.55, E); T.tapestry(S, 0, 2.5, 8.4, 1.75, 0.05, 'tower');
  for (const [z, ink] of [[-8.96, 'crimson'], [-4.48, 'green'], [4.48, 'crimson'], [8.96, 'blue']]) { S.put(-H.wall + 0.05, 0, z, W); T.banner(S, 0, 16.4, 11.2, 0.08, 0.8, ink === 'green' ? 0x2c4a34 : ink); } S.put(-H.wall + 0.05, 0, 0, W); T.shield(S, 0, 12.7, 0.05, 2.6, 'iron2', 'crimson', 'half'); for (const e of [-1, 1]) T.spear(S, [e * 1.7, 10.6, 0.1], [-e * 1.5, 15.2, 0.1]);
  /* under the west window: two chairs and a table with letters; and in the corner by the dais a stand of arms */
  S.put(-12, 0, 9.9, 0); T.table(S, 0.7, 0.42, { boards: 3 }); T.paper(S, -0.25, 0.755, 0.05, 0.2, true); T.paper(S, -0.05, 0.759, 0.12, -0.4); T.paper(S, 0.1, 0.755, -0.12, 0.9); T.quill(S, 0.35, 0.755, 0.15); T.cup(S, 0.5, 0.755, -0.1); T.stick(S, -0.52, 0.755, -0.2, 1); S.lamp(-0.5, 1.4, 0, 1.1, 5); S.put(-13.15, 0, 9.85, Math.PI / 2 + 0.2); T.chair(S, { pad: 'green' }); S.put(-10.75, 0, 9.6, -Math.PI / 2 - 0.5); T.chair(S, { pad: 'green' });
  S.put(-12.1, 0, H.n + 0.4, 0); T.rack(S, 0.95); S.put(-9.5, 0, H.n + 0.5, 0); T.armour(S); S.put(9.5, 0, H.n + 0.5, 0); T.armour(S, 'silver', 'blue'); S.put(-13.9, 0, 11.2 - 0.55, Math.PI / 2 + 0.7); T.armour(S, 'iron2', 'green');
  /* the east aisle: casks and a sideboard with the hall's silver; a bench by the window */
  for (const x of [11.3, 12.3, 13.3]) { S.put(x, 0, H.n + 0.5, 0); T.cask(S, 0.36, 0.42); } S.put(H.wall - 0.36, 0, 3.0 - 7.35, E); T.sideboard(S, 0.95); for (const [x, f] of [[-0.7, 0], [-0.35, 1], [0.75, 2]]) T.plate(S, x, 0.99, 0.02, f); T.jug(S, 0.1, 0.99, 0, 0x9a9ea6); for (const x of [0.32, 0.45, 0.58]) T.cup(S, x, 0.99, 0.12); T.stick(S, -0.05, 0.99, -0.18, 3, 0.2);
  S.put(12, 0, 10.7, Math.PI); T.bench(S, 0.95, { ink: 'oak2' }); S.ink('wine', SURF.cloth).b(-0.4, 0.5, 0, 0.24, 0.05, 0.16, 0.2); S.put(9.0, 0, 10.6, 0); T.barrel(S);
  /* candles on the aisles' walls */
  for (const z of [-7.45, -3.2, 3.2, 7.45]) for (const s of [-1, 1]) { S.put(s * H.wall, 0, z, s < 0 ? W : E); T.sconce(S, 0, 2.6, 0, 1.7, 6.5); }
  /* the porch: a bench either side, a rack for wet cloaks, lanterns under the balcony */
  for (const s of [-1, 1]) { S.put(s * (H.nave - 0.24), 0, 13.6, -s * Math.PI / 2); T.bench(S, 0.95); S.put(s * H.nave, 0, 13.6, -s * Math.PI / 2); S.ink('oak2', SURF.wood).b(0, 1.95, 0.04, 1.0, 0.07, 0.04).ink('iron'); for (let i = 0; i < 5; i++) S.b(-0.8 + i * 0.4, 1.93, 0.13, 0.014, 0.014, 0.07).b(-0.8 + i * 0.4, 1.97, 0.19, 0.014, 0.04, 0.012); for (const [i, c] of s < 0 ? [[0, 0x3a4438], [3, 0x5a3622]] : [[1, 0x2f3547]]) { const x = -0.8 + i * 0.4, M = S.M; S.ink(c, SURF.cloth, 0.12); for (let q = 0; q < 5; q++) { const a = x + (q / 5 - 0.5) * 0.12, b = x + ((q + 1) / 5 - 0.5) * 0.12, A = x + (q / 5 - 0.5) * 0.5, B = x + ((q + 1) / 5 - 0.5) * 0.5, f = (k) => 0.1 + 0.07 * (k % 2); M.quad([A, 0.75, f(q)], [B, 0.75, f(q + 1)], [b, 1.95, 0.2], [a, 1.95, 0.2]); } }
    S.put(s * 3.7, 9.6, 14.3, 0); S.ink('iron').b(0, -0.75, 0, 0.012, 0.75, 0.012).d(0, -1.58, 0, 0.2, 0.05, 0.14, 6, false).d(0, -2.15, 0, 0.15, 0.17, 0.06, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; S.b(Math.cos(a) * 0.165, -1.83, Math.sin(a) * 0.165, 0.012, 0.27, 0.012); } S.candle(0, -2.09, 0, 0.2, 0.035); S.glow(0, -1.8, 0, 2.2, 1); S.lamp(0, -1.8, 0, 5, 9); }
}
function gallery(S) {
  const y = DECK, E = -Math.PI / 2; for (const [z, w] of [[-8.7, 'tower'], [-1.6, 'lake'], [2.6, 'wood']]) { S.put(H.wall, y, z, E); T.painting(S, 0, 2.45, 1.05, 0.75, 0.02, w); } for (const z of [-3.75, 0.5]) { S.put(H.wall, y, z, E); T.sconce(S, 0, 2.2, 0, 2.6, 8); } S.put(H.wall - 0.3, y, -8.7, E); T.bench(S, 1.0); S.put(H.wall - 0.3, y, 2.6, E); T.bench(S, 1.0);
  S.put(11.3, y, -3.2, Math.PI / 2); T.carpet(S, 6.3, 1.05, 0.018, 0x5c1518, { cell: 0.19, wear: (u, v) => 0.35 * Math.exp(-((v / 0.5) ** 2)) }); S.put(11.4, y, H.n + 0.5, 0); T.table(S, 0.75, 0.35, { boards: 2 }); T.stick(S, 0, 0.755, 0, 3); T.book(S, 0.45, 0.755, 0.05, 0.4, INK.blue); T.cup(S, -0.45, 0.755, 0.1); S.lamp(0, 1.5, 0.1, 1.8, 6); S.put(9.0, y, H.n + 0.5, 0); T.armour(S, 'brass', 'crimson'); S.put(13.9, y, H.n + 0.5, 0); T.armour(S, 'silver', 'green');
  for (const z of [6.9, 10.2]) { S.put(10.24, y, z, E); T.shield(S, 0, 2.2, 0.03, 1.0, z > 8 ? 'blue' : 'crimson', 'gilt', z > 8 ? 'cross' : 'bar'); }
  /* the balcony before the great window: a seat along its sill, two chairs turned to the view, a carpet */
  S.put(0, y, H.door - 0.28, Math.PI); S.ink('oak', SURF.wood).b(0, 0.22, 0, 2.6, 0.2, 0.27).ink('crimson', SURF.cloth, 0.06).b(0, 0.46, 0, 2.55, 0.04, 0.26); S.ink('gilt', SURF.cloth).b(-1.9, 0.6, -0.1, 0.22, 0.13, 0.07, 0.2).ink('blue', SURF.cloth).b(1.7, 0.6, -0.1, 0.22, 0.13, 0.07, -0.15); S.solid(0, 0, 2.6, 0.27, 0, 0.5).shade(2.6, 0.27, 0.45, 0.25); T.book(S, 0.6, 0.5, 0.05, 0.4, INK.green, true);
  S.put(0, y, 14.15, 0); T.carpet(S, 2.5, 0.75, 0.018, 0x27365c, { cell: 0.15 }); S.put(-3.8, y, 14.5, 0.9 + Math.PI); T.chair(S, { pad: 'wine', arms: true, w: 0.28 }); S.put(-5.6, y, 15.0, 0); T.candelabrum(S, 1.7); S.put(4.2, y, 15.1, 0); T.candelabrum(S, 1.7);
}

/* ---------------- the rooms off it ---------------- */
function guardroom(S) {
  const [x0, z0, x1, z1] = R.guard, y = 0.755; S.put(-19.6, y - 0.755, 8.5, 0.12); T.table(S, 1.15, 0.5); T.stick(S, 0.1, y, 0.05, 3); S.lamp(0, 1.6, 0, 4, 8);
  /* dice and small coin, mugs, a loaf with the knife in it, somebody's gloves */
  for (const [x, z, a] of [[-0.35, 0.1, 0.3], [-0.27, 0.17, 0.9]]) S.ink('bone').b(x, y + 0.012, z, 0.013, 0.013, 0.013, a); for (const [x, z] of [[-0.55, 0.2], [-0.53, 0.24], [-0.58, 0.25], [-0.2, -0.2], [-0.24, -0.23]]) S.ink('gilt').d(x, y, z, 0.014, 0.014, 0.005, 7); for (const [x, z] of [[-0.8, 0.28], [-0.4, -0.33], [0.75, 0.3], [0.55, -0.3]]) T.mug(S, x, y, z); T.loaf(S, 0.7, y, -0.02, 0.4); T.jug(S, 0.4, y, 0.27); T.plate(S, 0.95, y, -0.28, 1); S.ink('leather', SURF.cloth).b(-0.95, y + 0.015, -0.2, 0.05, 0.015, 0.1, 0.4).b(-0.9, y + 0.03, -0.12, 0.05, 0.012, 0.1, -0.5);
  for (const [x, z, a] of [[-20.3, 9.4, 0], [-19.0, 9.45, 1], [-20.1, 7.55, 2], [-18.55, 7.3, 0.4]]) { S.put(x, 0, z, a); T.stool(S); }
  S.put(-19.3, 0, z0, 0); chimney(S, 0.95, 1.55, 8.4, 0.55); S.put(-19.3, 0, z0, 0); T.shield(S, 0, 3.4, 0.72, 1.1, 'crimson', 'gilt', 'device'); S.put(x0 + 0.25, 0, 6.0, Math.PI / 2); T.rack(S, 0.95); S.put(-21.9, 0, z1 - 0.25, Math.PI); T.rack(S, 0.9, false); S.put(-16.6, 0, z1 - 0.28, Math.PI); T.rack(S, 0.7);
  for (const [x, i, j, k] of [[-22.3, 'blue', 'silver', 'bar'], [-21.2, 'crimson', 'gilt', 'device']]) { S.put(x, 0, z1, Math.PI); T.shield(S, 0, 2.35, 0.03, 0.95, i, j, k); }
  /* a cot in the corner with a blanket kicked back; a shelf of helms over it; keys on their hooks by the door */
  S.put(x0 + 0.55, 0, 9.95, 0); S.ink('oak2', SURF.wood).b(0, 0.24, 0, 0.45, 0.05, 1.0); for (const a of [-1, 1]) for (const b of [-1, 1]) S.b(a * 0.4, 0.2 + (b < 0 ? 0.12 : 0), b * 0.95, 0.045, 0.2 + (b < 0 ? 0.12 : 0), 0.045); S.ink('linen', SURF.cloth, 0.12).b(0, 0.35, 0, 0.42, 0.07, 0.96).b(0, 0.46, -0.76, 0.3, 0.05, 0.17).ink(0x4c5a44, SURF.cloth, 0.15).b(0.03, 0.44, 0.3, 0.44, 0.03, 0.6, 0.04).b(-0.12, 0.49, -0.26, 0.28, 0.045, 0.12, 0.3); S.solid(0, 0, 0.45, 1.0, 0, 0.46).shade(0.45, 1, 0.5, 0.25);
  S.put(x0, 0, 10.0, Math.PI / 2); S.ink('oak', SURF.wood).b(0, 1.7, 0.16, 0.95, 0.022, 0.16).ink('iron'); for (const e of [-0.8, 0.8]) S.b(e, 1.6, 0.1, 0.02, 0.1, 0.1); for (const e of [-0.6, 0, 0.6]) S.ink('iron2', SURF.plain, 0.1).d(e, 1.722, 0.16, 0.125, 0.13, 0.11, 8, false).d(e, 1.832, 0.16, 0.13, 0.04, 0.11, 8).ink('brass').b(e, 1.77, 0.29, 0.012, 0.05, 0.008); S.solid(0, 0.16, 0.95, 0.16, 1.68, 1.95);
  S.put(x1, 0, 6.6, -Math.PI / 2); S.ink('oak2', SURF.wood).b(0, 1.65, 0.03, 0.45, 0.16, 0.025); for (let i = 0; i < 6; i++) { const x = -0.36 + i * 0.145; S.ink('iron').b(x, 1.72, 0.07, 0.008, 0.008, 0.03); if (i !== 3) S.ink(i % 2 ? 'brass' : 'iron2').b(x, 1.58, 0.085, 0.008, 0.11, 0.008).b(x + 0.02, 1.49, 0.085, 0.022, 0.018, 0.007).b(x, 1.69, 0.085, 0.025, 0.02, 0.007); }
  S.put(x1 - 0.45, 0, z0 + 0.5, 0); T.barrel(S); S.put(x1 - 1.15, 0, z0 + 0.45, 0); T.barrel(S, 0.26); S.put(x1, 0, 11.2, -Math.PI / 2); T.sconce(S, 0, 2.5, 0, 2.6, 7);
}
function papers(S) {
  const [x0, z0, x1, z1] = R.papers; for (const [x, z, a, l, k] of [[-21.75, z0 + 0.22, 0, 1.2, 'scrolls'], [-17.0, z0 + 0.22, 0, 1.3, 'books'], [-21.6, z1 - 0.22, Math.PI, 1.35, 'books'], [-18.3, z1 - 0.22, Math.PI, 1.5, 'scrolls']]) { S.put(x, 0, z, a); T.shelves(S, l, 3.4, k); }
  S.put(-19.1, 0, -8.7, 0); T.carpet(S, 2.5, 1.5, 0.018, 0x2c4a34, { cell: 0.15, wear: (u, v) => 0.4 * Math.exp(-((v / 0.45) ** 2)) }); S.put(-19.3, 0, -9.9, 0); T.table(S, 0.95, 0.42, { boards: 3 }); const y = 0.755; T.book(S, 0.05, y, 0.05, 0.05, INK.leather, true); T.paper(S, -0.5, y, 0.1, 0.3); T.paper(S, -0.42, y + 0.004, 0.02, -0.2, true); T.quill(S, 0.45, y, 0.12); T.stick(S, 0.7, y, -0.12, 3, 0.18); S.lamp(0.3, 1.5, 0.1, 3.4, 8); T.scroll(S, -0.7, y, -0.2, 0.2); T.scroll(S, -0.62, y, -0.27, 0.35);
  S.put(-19.2, 0, -10.75, 0); T.chair(S, {}); S.put(-16.3, 0, z1 - 0.95, 0); /* a ladder leaning on the shelves */ S.ink('oak3', SURF.wood); for (const e of [-0.2, 0.2]) S.bar([e, 0, -0.45], [e, 3.2, 0.42], 0.028); for (let i = 1; i < 9; i++) S.b(0, i * 0.35, -0.45 + i * 0.35 * 0.272, 0.2, 0.014, 0.02); S.solid(0, 0, 0.24, 0.35, 0, 2.2, true);
  S.put(x0, 0, -9.6, Math.PI / 2); T.sconce(S, 0, 2.5, 0, 2.6, 7.5); T.shield(S, 0, 4.6, 0.03, 1.2, 'crimson', 'gilt', 'device'); S.put(x1, 0, -5.9, -Math.PI / 2); T.sconce(S, 0, 2.5, 0, 2.6, 7.5);
}
function council(S, add) {
  const [x0, z0, x1, z1] = R.council, cx = -30.2, cz = -0.6, y = 0.79; S.put(cx, 0, cz, 0); T.carpet(S, 3.7, 4.6, 0.02, 0x5c1518, { cell: 0.2, wear: (u, v) => 0.18 }); S.put(cx, 0, cz, Math.PI / 2);
  T.table(S, 3.1, 1.5, { h: y, boards: 6 }); for (const e of [-1, 1]) S.ink('oak2', SURF.wood).b(0, y - 0.09, e * 1.46, 3.05, 0.06, 0.035).b(e * 3.06, y - 0.09, 0, 0.035, 0.06, 1.45); S.ink('gilt').b(0, y - 0.09, 1.5, 3.0, 0.012, 0.005).b(0, y - 0.09, -1.5, 3.0, 0.012, 0.005);
  /* the map lies along the table: north to the room's north. What stands on it is the region's own: the city, its gates, the mine, the farms' road */
  S.put(cx, y, cz, 0); const m = 1.36; S.ink('oak2', SURF.wood); for (const e of [-1, 1]) S.b(e * (m + 0.03), 0.012, 0, 0.03, 0.014, m + 0.06).b(0, 0.012, e * (m + 0.03), m + 0.06, 0.014, 0.03); add.map = { x: cx, y: y + 0.008, z: cz, m };
  const on = (x, z) => [x / 1024 * m, z / 1024 * m], piece = (x, z, ink, h = 0.09) => { const [a, b] = on(x, z); S.ink(ink, SURF.wood).b(a, 0.02 + h / 2, b, 0.022, h / 2, 0.022).b(a, 0.02 + h, b, 0.03, 0.01, 0.03); for (const e of [-1, 1]) for (const f of [-1, 1]) S.b(a + e * 0.021, 0.035 + h, b + f * 0.021, 0.008, 0.012, 0.008); }, flag = (x, z, ink) => { const [a, b] = on(x, z); S.ink('iron').b(a, 0.08, b, 0.003, 0.08, 0.003).ink(ink, SURF.cloth).b(a + 0.028, 0.14, b, 0.026, 0.018, 0.003); };
  piece(0, -458, 'crimson', 0.13); piece(0, -90, 'pale'); piece(240, -300, 'pale'); piece(-240, -300, 'pale'); piece(-470, -722, 'iron2', 0.07); for (const [x, z, i] of [[-430, -680, 'blue'], [330, -120, 'blue'], [60, 420, 'crimson'], [-300, 520, 'crimson'], [520, 380, 'gilt'], [90, 640, 'gilt']]) flag(x, z, i);
  S.ink('brass').bar([0.55, 0.012, 0.5], [0.7, 0.16, 0.42], 0.006).bar([0.86, 0.012, 0.36], [0.7, 0.16, 0.42], 0.006);
  for (const [x, z] of [[-1.2, -2.3], [1.15, 2.35]]) T.stick(S, x, 0, z, 3, 0.3); S.lamp(-1.0, 0.7, -2.0, 2.4, 6); S.lamp(1.0, 0.7, 2.1, 2.4, 6);
  for (const [x, z, a, c] of [[0.9, -2.2, 0.3, 1], [0.6, -2.35, -0.2, 0], [-0.9, 2.1, 0.8, 1], [-0.6, 2.4, 0.1, 0], [0.2, 2.5, -0.5, 0]]) T.paper(S, x, 0, z, a, !!c); for (const [x, z] of [[1.2, -1.75], [-1.28, 1.8], [0.55, 2.0], [-0.7, -2.6]]) T.cup(S, x, 0, z, 'gilt'); T.jug(S, 0.05, 0, -2.45, 0x9a9ea6); T.quill(S, 0.35, 0, 2.2); T.scroll(S, -0.2, 0, 2.2, 0.4, 0.22); T.book(S, -0.3, 0, -2.2, 0.3, INK.blue);
  for (const s of [-1, 1]) for (const z of [-2.3, -0.8, 0.75, 2.25]) { S.put(cx + s * (z === 0.75 && s > 0 ? 2.35 : 1.95), 0, cz + z, -s * Math.PI / 2 + (z === 0.75 && s > 0 ? 0.5 : 0)); T.chair(S, { pad: 'wine', tall: 1.2, w: 0.27 }); } S.put(cx, 0, cz - 3.75, 0); T.chair(S, { pad: 'crimson', tall: 1.55, w: 0.33, arms: true, ink: 'oak2' }); S.put(cx + 0.15, 0, cz + 3.7, Math.PI + 0.25); T.chair(S, { pad: 'wine', tall: 1.2, w: 0.27 }); T.cloak(S, 0x4a2230, 1.2);
  /* the fire on the west wall, the wheel over the table, the walls */
  S.put(x0, 0, -1.0, Math.PI / 2); chimney(S, 1.25, 1.9, 9.8, 0.75); S.put(x0, 0, -1.0, Math.PI / 2); T.shield(S, 0, 4.3, 0.74, 1.7, 'crimson', 'gilt', 'device'); S.put(cx, 5.2, cz, 0.3); T.wheel(S, 1.35, 10.6 - 0.35 - 5.2, 10);
  for (const [z, w] of [[-5.9, 'tower'], [4.1, 'lake']]) { S.put(x0 + 0.04, 0, z, Math.PI / 2); T.tapestry(S, 0, 2.3, 7.2, 1.45, 0.05, w, 36, 50); } S.put(x1 - 0.04, 0, 2.2, -Math.PI / 2); T.tapestry(S, 0, 2.3, 7.4, 2.0, 0.05, 'wood', 46, 50);
  for (const x of [-33.9, -30.1, -26.3]) { S.put(x, 0, z0, 0); if (x === -30.1) T.painting(S, 0, 4.4, 1.5, 1.05, 0.02, 'gate'); else T.banner(S, 0, 8.6, 4.2, 0.08, 0.75, x < -31 ? 'blue' : 'crimson'); } S.put(-33.6, 0, z0 + 0.22, 0); T.shelves(S, 1.3, 2.6, 'scrolls'); S.put(-26.9, 0, z0 + 0.22, 0); T.shelves(S, 1.3, 2.6, 'books'); S.put(-30.1, 0, z0 + 0.36, 0); T.sideboard(S, 1.25); T.jug(S, -0.7, 0.99, 0, 0x9a9ea6); for (const x of [-0.35, -0.2, -0.05]) T.cup(S, x, 0.99, 0.08); T.stick(S, 0.7, 0.99, 0, 3, 0.25); T.apples(S, 0.25, 0.995, 0.02); S.lamp(0.4, 1.7, 0.2, 1.8, 6);
  S.put(x1, 0, -2.6, -Math.PI / 2); T.sconce(S, 0, 2.6, 0, 2.6, 8); S.put(x1, 0, 6.2, -Math.PI / 2); T.sconce(S, 0, 2.6, 0, 2.6, 8); S.put(-30, 0, z1 - 0.3, Math.PI); T.bench(S, 1.1, { ink: 'oak2' }); S.put(-35.4, 0, 6.4, 2.5); T.armour(S, 'silver', 'crimson'); S.put(-24.7, 0, 6.5, -2.5); T.armour(S, 'iron2', 'blue');
}
function study(S) {
  const [x0, z0, x1, z1] = R.study, Y = DECK, y = 0.755; S.put(16.6, Y, 8.1, 0); T.carpet(S, 3.4, 2.1, 0.018, 0x27365c, { cell: 0.15, wear: (u, v) => 0.25 * Math.exp(-(u * u * 1.5 + v * v * 3)) });
  /* the window: a deep seat in it, and the desk where its light falls */
  S.put(12, Y, z1 - 0.3, Math.PI); S.ink('oak', SURF.wood).b(0, 0.22, 0, 1.15, 0.2, 0.3).ink('wine', SURF.cloth).b(0, 0.46, 0, 1.12, 0.04, 0.29).ink('gilt', SURF.cloth).b(0.8, 0.6, -0.1, 0.2, 0.12, 0.07, 0.3); S.solid(0, 0, 1.15, 0.3, 0, 0.5).shade(1.15, 0.3, 0.45, 0.2); T.cup(S, -0.8, 0.5, 0.1); T.book(S, -0.3, 0.5, 0.05, 0.4, INK.wine);
  S.put(15.7, Y, 9.3, 0); T.table(S, 1.15, 0.55, { boards: 3, ink: 'oak2', ink2: 0x44301f }); S.ink('green', SURF.cloth, 0.05).b(0, y + 0.004, 0, 0.62, 0.004, 0.38); for (const [x, z, a, s] of [[-0.1, 0.05, 0.1, 0], [0.12, 0.12, -0.25, 1], [0.3, -0.12, 0.5, 0], [-0.32, -0.1, 1.1, 1]]) T.paper(S, x, y + 0.009 + (s ? 0.004 : 0), z, a, !!s); T.quill(S, 0.55, y, 0.2); T.stick(S, -0.85, y, -0.2, 3, 0.2); S.lamp(-0.7, 1.5, 0, 3.4, 8); for (let i = 0; i < 3; i++) T.book(S, 0.88, y + i * 0.06, -0.2, 0.1 + i * 0.15, [INK.wine, INK.green, INK.leather][i]); T.cup(S, 0.75, y, 0.25, 'gilt'); T.scroll(S, -0.6, y, 0.3, 0.2);
  S.put(15.6, Y, 10.4, Math.PI); T.chair(S, { arms: true, pad: 'crimson', tall: 1.45, w: 0.31, ink: 'oak2' });
  /* the fire, and a chair by it with a cloak thrown over */
  S.put(18.4, Y, z0, 0); chimney(S, 0.9, 1.5, 17.6 - DECK, 0.52); S.put(18.4, Y, z0, 0); T.painting(S, 0, 3.7, 0.8, 0.6, 0.72, 'tower'); T.stick(S, -1.0, 1.85, 0.6, 1); T.cup(S, 0.9, 1.85, 0.6, 'gilt'); S.put(17.1, Y, 6.9, Math.PI - 0.7); T.chair(S, { arms: true, pad: 'green', tall: 1.25, w: 0.31 }); T.cloak(S, 0x5c1518, 1.25); S.put(19.9, Y, 7.0, Math.PI + 0.7); T.chair(S, { arms: true, pad: 'green', tall: 1.25, w: 0.31 }); S.put(20.55, Y, 6.0, 0.4); T.stool(S); T.mug(S, 0, 0.457, 0);
  /* books on every wall that will take them; the globe of rings by the window */
  S.put(x1 - 0.22, Y, 6.3, -Math.PI / 2); T.shelves(S, 1.1, 3.0); S.put(x1 - 0.22, Y, 10.3, -Math.PI / 2); T.shelves(S, 0.75, 3.0, 'scrolls'); S.put(15.2, Y, z0 + 0.22, 0); T.shelves(S, 1.15, 3.0); S.put(x0 + 0.22, Y, 7.0, Math.PI / 2); T.shelves(S, 1.4, 3.0);
  S.put(13.9, Y, 7.5, 0); S.ink('oak2', SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.094; S.bar([Math.sin(a) * 0.1, 0.62, Math.cos(a) * 0.1], [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], 0.022); } S.ink('brass', SURF.plain, 0.1); const ring = (r, f) => { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = (i + 1) / 20 * Math.PI * 2, A = f(Math.cos(a) * r, Math.sin(a) * r), B = f(Math.cos(b) * r, Math.sin(b) * r); S.bar([A[0], A[1] + 1.02, A[2]], [B[0], B[1] + 1.02, B[2]], 0.012); } }; ring(0.36, (a, b) => [a, 0, b]); ring(0.34, (a, b) => [a, b, 0]); ring(0.33, (a, b) => [a * 0.5, b, a * 0.86]); ring(0.33, (a, b) => [a, b * 0.4, b * 0.9]); S.bar([0, 0.6, 0], [0, 1.42, 0], 0.012); S.ink('gilt').d(0, 0.96, 0, 0.03, 0.07, 0.06, 8, false).d(0, 1.02, 0, 0.07, 0.03, 0.06, 8, false); S.solid(0, 0, 0.3, 0.3, 0, 1.35, true).shade(0.25, 0.25, 0.4, 0.2);
  S.put(21.4, Y, z1, Math.PI); T.sconce(S, 0, 2.3, 0, 2.6, 7); S.put(x0 + 0.02, Y, 7.0, Math.PI / 2); T.shield(S, 0, 4.1, 0.03, 1.3, 'crimson', 'gilt', 'device'); S.put(16.6, Y, z1, Math.PI); T.tapestry(S, 0, 2.2, 5.6, 1.15, 0.05, 'lake', 30, 42);
}

/* ---------------- all of it ---------------- */
/* the wheels' light on whoever walks under them: a cave's light that is no fire (world/cavedark.js), out of reach by day */
const wheels = [6.7, 0.1, -6.4].map((z) => ({ zone: ID, x: 1e6, y: 8.2, z, glow: true, dark: 1, reach: 15, r: 0.75, color: [1.0, 0.62, 0.3] }));
GLOWS.push(...wheels);
let twin = null;   /* the small rooms' walls: they throw the sun's shadow as the shell does, and by lamplight neither does */
function* build(g, zone) {
  const S = new Stage(zone), add = {};
  S.open(35721); masonry(S); yield; timber(S); const shellM = S.M, floorM = S.open(35722); yield; pavings(S); piers(S); const deckM = S.open(35723); deck(S);
  const roomM = S.open(35724); yield; rooms(S); yield; const thingM = S.open(35725); furnish(S); yield; guardroom(S); yield; papers(S); yield; council(S, add); yield; study(S); yield;
  const lay = (M, name, cell) => { const m = laid(M, 'iron-keep:' + name, S.lamps, S.panes, S.occ, cell); g.add(m); return m; };
  const shell = lay(shellM, 'shell'); yield; lay(floorM, 'floor'); yield; lay(deckM, 'deck'); yield; twin = lay(roomM, 'rooms'); yield; lay(thingM, 'things', 0.35); yield;
  g.add(flames(S.cards)); g.add(glass(S.glass)); yield; g.add(contacts(S.under)); yield;
  g.add(shafts([{ x: 0, z: H.door - 0.45, hw: 2.4, y0: 11, y1: 19.6, len: 21, k: 0.15, nu: 7, nv: 7 }, { x: -12, z: H.s + 0.5, hw: 0.95, y0: 2, y1: 7.6, len: 8, k: 0.2 }, { x: -12, z: H.s + 0.5, hw: 0.95, y0: 11, y1: 16.6, len: 17, k: 0.2 }, { x: 12, z: H.s + 0.5, hw: 0.95, y0: 2, y1: 7.6, len: 8, k: 0.2 },
    { x: 12, z: H.s + 0.5, hw: 0.95, y0: 11, y1: 16.6, len: 7, k: 0.18 }, { x: -26.8, z: 7.7, hw: 0.75, y0: 3.8, y1: 8.2, len: 9, k: 0.18 }, { x: -33.2, z: 7.7, hw: 0.75, y0: 3.8, y1: 8.2, len: 9, k: 0.18 }]));
  chart(g, add.map);
  return { shell, fires: S.fires, chests: [{ id: 'iron-keep:study', x: 18.3, z: 10.72, yaw: 0, tier: 3, reach: 1 }] };
}
/* the region's own map, inked as the book inks it, lying on the council's table */
function chart(g, at) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 640; cv.getContext('2d').fillText = () => {};   /* no words on it */ const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(2 * at.m, 2 * at.m); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); m.position.set(at.x, at.y, at.z); m.name = 'iron-keep:map'; m.receiveShadow = true; g.add(m);
  Promise.all([import('../ui/mapink.js'), import('./regions.js')]).then(([K, W]) => { if (Land.region().id === 'ironhaven') { K.inkRegion(cv, W.REGIONS.ironhaven, {}); tex.needsUpdate = true; } });
}
const WOODEN = [R.council, R.papers, R.study];
export const HALL = {
  id: ID, name: 'The Great Hall', within: 'Within the Keep', door: { x: 0, z: -433.95, y: FLOOR - 0.25, yaw: Math.PI }, stand: [0, 14.5, 0, 0], leave: { x: 0, z: 14.9, r: 1.8 }, exit: 'Go out to the yard', street: 'The Keep’s yard',
  build, roof, sun: true, air: 0.18,
  step: (x, z, y) => (WOODEN.some((r) => inR(r, x, z) && Math.abs(y - r[4]) < 1.5) ? 'step_wood' : 'step_stone'),
  plan: [[-7, -11.2, 7, 15.7], [-14.6, -11.2, -7, 11.2], [7, -11.2, 14.6, 11.2], R.guard.slice(0, 4), R.papers.slice(0, 4), R.council.slice(0, 4), R.stair.slice(0, 4), R.study.slice(0, 4)],
  light: {
    day: { amb: [0.58, 0.58, 0.6], ambI: 0.95, gnd: [0.36, 0.3, 0.24], fog: [0.05, 0.05, 0.052], fogD: 0.0035, key: [0.86, 0.9, 1.0], keyI: 0.25, dir: [0.25, 0.9, 0.35], sunI: 3.4, fill: 0.4 },
    night: { amb: [0.42, 0.36, 0.34], ambI: 0.4, gnd: [0.16, 0.1, 0.06], fog: [0.016, 0.011, 0.008], fogD: 0.005, key: [1.0, 0.7, 0.42], keyI: 0.28, dir: [0.12, 0.97, 0.2], fill: 0.45 },
  },
  tick(p, dt, room) {
    /* the vault slopes, and what stops a head looks only straight up (`ceilAt`): one who runs at its side in the air is brought down along it here */
    const x = p.pos.x, up = Math.abs(x) < H.nave + 0.05 && p.pos.z > H.n ? vault(x) - 0.4 - p.height : 1e9; if (p.pos.y > up) { p.pos.y = up; if (p.vel.y > 0) p.vel.y = 0; }
    const lamp = light(G.t); if (twin && room.out && room.out.shell) twin.castShadow = room.out.shell.castShadow; for (const w of wheels) w.x = lamp > 0.05 ? 0 : 1e6;
  },
  jumps: () => ({
    'ironhaven-hall': { name: 'Ironhaven: the Keep’s great hall', what: 'just inside the Keep’s doors, by day, the whole hall ahead of you', hour: 11.2, zone: ID, say: 'The great hall of the Keep. A stair in the far right corner goes up to the gallery; there are doors on both sides.', at: [0, 11.6, 0], y: 0, setup() {} },
    'ironhaven-hall-night': { name: 'Ironhaven: the Keep’s great hall by night', what: 'the same place by night, lit by its fires and candles', hour: 21.6, zone: ID, say: 'The same hall by night.', at: [0, 11.6, 0], y: 0, setup() {} },
  }),
};
