/* global THREE */
/* Ironhaven, piece 5: the King's Way and the King's Square (docs/regions/ironhaven.md, "The King's Way" and "The King's
   Square, and Aldred's statue"; Session 3545). The one part of the city built to be looked at.
   - THE KING'S WAY (`KW`). From the back of the Lake Gate straight north to the square: 16 m between the house fronts,
     climbing with the land (24 m in 220, an even walk). A carriageway 10 m wide of grey setts with the Crown's pale
     band down its middle, which is the causeway's band carried on through the gate; a dark border either side of the
     band; every 16 m a pale bar across the setts and a dark lozenge in the band; a gutter with an iron grate, a kerb,
     and a raised walk of pale flags under the houses. Along the kerbs, every 16 m, an iron lamp standard with two
     lanterns, and between each pair a tall mast with the Crown's crimson banner hung out over the street.
   - ITS HOUSES are the kit's (`world/ironhaven-kit.js`): two unbroken rows in the pale look, three and four storeys,
     from z -104 to -287, so their roofs are two runs the street's length. Behind them, where this piece's ground is
     wider (north of z -190), a back lane either side with a row of the old town's grey houses each side of it; south
     of that a service lane behind the fronts. One short pale row each side closes the street's head on the cross street.
   - THE CROSS STREET, 9 m, between x -80 and 80 along z -300: setts, the pale band crossing it to the square.
   - THE KING'S SQUARE (`SQUARE`). The level ground from the cross street to the Long Stair's foot, flagged dark; on
     it a low platform three steps high, 71 m by 58.5, paved pale in squares between dark lines, with a great rayed
     round of dark and red stone let into its middle; at its back, on two more steps, Aldred's statue
     (`world/aldredstatue.js`, called, never copied), facing south down the whole street. Six iron candelabra stand
     on the platform.
   - THE ROYAL HERALD'S OFFICE under its bell tower on the west side, and WAR SUPPLIES on the east
     (`world/ironhaven-kingsway-halls.js`): shells.
   Two finishes: near (the paving, the furniture, the two buildings and the statue itself), and far (one plain mesh
   of all of it, with a pale post for the statue), drawn from beyond `KW.near` of this piece's ground: from the Brow
   everything is far. The houses switch by themselves.
   Solid: the walk and the carriageway are one floor; the platform's steps are floors; posts, masts and candelabra
   stand in the way and their heads hold whoever lands on them; the buildings are in their own file.
   Nobody lives here: no person, shop, chest, enemy or line. Every number is a first guess but `PLAN`'s. */
import { G } from '../game/ctx.js';
import { Mesher, SURF } from './kit.js';
import { PLAN, streetY } from './ironhaven.js';
import { districtSteps, watch } from './ironhaven-kit.js';
import { statueSteps, statueAhead } from './aldredstatue.js';
import { palace, tower, tools, INK } from './ironhaven-kingsway-halls.js';

const SQ = PLAN.square, gy = streetY;
/* the street: half its width, half the carriageway, where its paving begins (the gate's back) and ends (the cross
   street), where the paving under the gate begins, the rows of houses, the lanes behind, how far off it is drawn in full */
export const KW = { hw: 8.4, road: 5, kerb: 5.35, walk: 5.75, up: 0.2, south: -98, north: -295.5, gate: -84, houses: [-104, -287], lane: 26, mews: 32.5, turn: -191.5, module: 16, near: 330 };
/* the square: its flags' height, the platform (its top's half width and its two ends), the round let into it, the
   statue's two steps (half widths), where the two buildings' fronts stand */
const APRON = SQ.y + 0.07, POD = APRON + 0.54, DAIS = POD + 0.4;
export const SQUARE = { apron: APRON, top: POD, pod: { hx: 35.5, z0: -369.5, z1: -311, step: 0.5 }, rose: { x: 0, z: -340, r: 14 }, dais: [7.2, 6.6], statue: { x: PLAN.statue.x, z: PLAN.statue.z, y: DAIS, size: 20 }, front: 47, north: -378, cross: [-304.5, -295.5] };
export const HERALD = { x: -SQUARE.front, z: -333.5, yaw: Math.PI / 2, y: APRON, bays: 9, D: 24, open: true, sign: 'horn', seed: 31 };
export const SUPPLY = { x: SQUARE.front, z: -340, yaw: -Math.PI / 2, y: APRON, bays: 11, D: 26, open: false, sign: 'swords', seed: 57, pav: true };
export const BELFRY = { x: PLAN.tall.bell[0], z: PLAN.tall.bell[1], y: APRON, hw: PLAN.tall.bell[3], top: SQ.y + PLAN.tall.bell[2] - APRON, link: 0.5 };
/* this piece's streets, [x, z] and their width: what the land's own paint wants (the first and the fifth are painted there already) */
export const LINES = [
  { name: 'the King’s Way', pts: [[0, KW.gate], [0, -300]], wide: 17 },
  { name: 'inside the Lake Gate', pts: [[-30, -101], [30, -101]], wide: 7 },
  { name: 'the west lane', pts: [[-KW.lane, -104], [-KW.lane, KW.turn], [-KW.mews, KW.turn], [-KW.mews, -296]], wide: 6 },
  { name: 'the east lane', pts: [[KW.lane, -104], [KW.lane, KW.turn], [KW.mews, KW.turn], [KW.mews, -296]], wide: 6 },
  { name: 'the cross street', pts: [[-80, -300], [80, -300]], wide: 9.5 },
  { name: 'the square’s west side', pts: [[-62.5, -304], [-62.5, -380]], wide: 36 },
  { name: 'the square’s east side', pts: [[62.5, -304], [62.5, -380]], wide: 36 },
];

const C = { pale: [0xc9c1ab, 0xbdb5a0], hi: 0xd6cdb6, flag: [0x5c5d60, 0x545558], sett: [0x6c6c69, 0x636360], dark: 0x38393d, red: 0x6e2f28, kerb: 0xb9b19c, walk: [0xaaa494, 0xa09a8b], lane: [0x5b5b58, 0x535350],
  iron: 0x1c1d20, lamp: 0xffc070, crimson: 0x8c1d19, gold: 0xc9a040, marble: 0xdedad0, stone: 0xb0a892 };

/* ---------------- the houses ---------------- */
function houses() {
  const [zs, zn] = KW.houses, m = KW.mews;
  const mine = (x, z) => z <= zs + 0.01 && z >= KW.north - 0.01 && Math.abs(x) <= (z > -190 ? 30 : 45);
  const streets = [
    { pts: [[0, zs], [0, zn]], wide: 16, sides: 'both', look: 'pale', storeys: [3, 4], set: [0, 0], gap: 0, depth: [10, 11.8], width: [6.5, 9.5], shops: 0.4 },
    { pts: [[-45, -300], [-8, -300]], wide: 9, sides: 'right', look: 'pale', storeys: [3, 4], set: [0, 0], gap: 0, depth: [8, 8.4], shops: 0.3 },
    { pts: [[8, -300], [45, -300]], wide: 9, sides: 'right', look: 'pale', storeys: [3, 4], set: [0, 0], gap: 0, depth: [8, 8.4], shops: 0.3 },
  ];
  for (const e of [-1, 1]) streets.push({ pts: [[e * m, -194.5], [e * m, zn]], wide: 5, sides: 'both', look: 'grey', storeys: [2, 3], depth: [8, 9.4], gap: 0.05, shops: 0.1 });
  return districtSteps({ id: 'kingsway', look: 'pale', ok: mine, streets });
}

/* ---------------- the paving ---------------- */
function pave(M, fine) {
  const { Q, T, B, ring } = tools(M); M.at(0, 0, 0, 0);
  /* a paved face from x0 to x1 and between two z, laid on the street's own slope `dy` over the land, or level at `y` */
  const up = (x0, x1, za, zb, dy = 0.07, y) => { const a = Math.min(za, zb), b = Math.max(za, zb), l = Math.min(x0, x1), r = Math.max(x0, x1), ya = y === undefined ? gy(a) + dy : y, yb = y === undefined ? gy(b) + dy : y; M.quad([l, ya, a], [l, yb, b], [r, yb, b], [r, ya, a]); };
  const cuts = []; for (let z = KW.south; z > KW.north + 1; z -= 4) cuts.push(z); cuts.push(KW.north);

  /* ---- under the gate, and the court inside it ---- */
  M.ink(C.pale[0], SURF.slab, 0.04); up(-2.6, 2.6, KW.gate, KW.south);
  for (const e of [-1, 1]) { M.ink(C.flag[e > 0 ? 0 : 1], SURF.slab, 0.05); up(e * 2.6, e * 4.4, KW.gate, KW.south);
    for (let k = 0; k < (fine ? 4 : 1); k++) { const n = fine ? 4 : 1, x0 = KW.hw + (30 - KW.hw) * k / n, x1 = KW.hw + (30 - KW.hw) * (k + 1) / n; M.ink(C.flag[k % 2], SURF.slab, 0.05); up(e * x0, e * x1, KW.south, KW.houses[0]); } }

  /* ---- the King's Way ---- */
  if (!fine) {
    M.ink(C.pale[0], SURF.slab, 0.04); up(-2.6, 2.6, KW.south, KW.north);
    for (const e of [-1, 1]) { M.ink(C.sett[0], SURF.stone, 0.05); up(e * 2.6, e * KW.kerb, KW.south, KW.north); M.ink(C.walk[0], SURF.slab, 0.05); up(e * KW.kerb, e * KW.hw, KW.south, KW.north, KW.up); }
  } else for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1];
    M.ink(C.pale[i % 2], SURF.slab, 0.04); up(-2.6, 2.6, a, b);
    for (const e of [-1, 1]) {
      M.ink(C.dark, SURF.plain, 0.05); up(e * 2.6, e * 3.0, a, b, 0.072);
      M.ink(C.sett[(i + (e > 0 ? 1 : 0)) % 2], SURF.stone, 0.05); up(e * 3.0, e * KW.road, a, b);
      M.ink(C.dark, SURF.slab, 0.05); up(e * KW.road, e * KW.kerb, a, b, 0.03);
      M.ink(C.kerb, SURF.plain, 0.05); up(e * KW.kerb, e * KW.walk, a, b, KW.up); Q([e * KW.kerb, gy(a) + 0.03, a], [e * KW.kerb, gy(b) + 0.03, b], [e * KW.kerb, gy(b) + KW.up, b], [e * KW.kerb, gy(a) + KW.up, a], [-e, 0, 0], 0.7, 0.7, 1, 1);
      M.ink(C.walk[(i + (e > 0 ? 0 : 1)) % 2], SURF.slab, 0.05); up(e * KW.walk, e * KW.hw, a, b, KW.up);
      if (i % 4 === 0 && a - 1.6 > b) {   /* the bar across the setts, and the grate in the gutter */
        M.ink(C.pale[1], SURF.plain, 0.04); up(e * 3.0, e * KW.road, a - 0.4, a - 1.6, 0.09);
        M.ink(C.iron, SURF.plain, 0.02); up(e * (KW.road + 0.03), e * (KW.kerb - 0.03), a - 2.4, a - 3.3, 0.05); }
    }
    if (i % 4 === 0 && a - 2.3 > b) { const z = a - 1, r = 1.25, p = (dx, dz) => [dx, gy(z + dz) + 0.095, z + dz]; M.ink(C.dark, SURF.plain, 0.04); Q(p(-r, 0), p(0, r), p(r, 0), p(0, -r), [0, 1, 0]); M.ink(C.red, SURF.plain, 0.04); const q = (dx, dz) => [dx, gy(z + dz) + 0.11, z + dz]; Q(q(-0.55, 0), q(0, 0.55), q(0.55, 0), q(0, -0.55), [0, 1, 0]); }
  }

  /* ---- the lanes behind the fronts ---- */
  for (const e of [-1, 1]) {
    const run = (x, z0, z1, hw = 2.5) => { const n = fine ? Math.ceil((z0 - z1) / 8) : 1; for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n; M.ink(C.lane[k % 2], SURF.stone, 0.06); up(e * (x - hw), e * (x + hw), a, b, 0.06); if (fine) { M.ink(C.dark, SURF.plain, 0.04); up(e * (x - 0.16), e * (x + 0.16), a, b, 0.075); } } };
    /* the yards behind the pale houses, and the hand's breadth between the lane and Low Town's paving: no grass and no bare ground (Session 3555) */
    for (const [x0, x1] of [[15, KW.lane - 2.4], [KW.lane + 2.4, 30.4]]) { const n = fine ? 12 : 2; for (let k = 0; k < n; k++) { const a = -98 + (KW.turn + 98) * k / n, b = -98 + (KW.turn + 98) * (k + 1) / n; M.ink(C.sett[k % 2], SURF.stone, 0.06); up(e * x0, e * x1, a, b, 0.05); } }
    M.ink(C.sett[1], SURF.stone, 0.06); for (const [z0, z1] of [[-82.5, -90], [-90, -98]]) up(e * 7, e * 30.4, z0, z1, 0.05);   /* and the corner under the wall, by the gate's stair */
    run(KW.lane, KW.houses[0], KW.turn + 2.5); run(KW.mews, KW.turn + 2.5, KW.north, 2.98);   /* to the houses' feet: the ones set back left a strip of grass before their doors (Session 3657) */
    M.ink(C.lane[0], SURF.stone, 0.06); up(e * (KW.lane - 2.5), e * (KW.mews - 2.5), KW.turn + 2.5, KW.turn - 2.5, 0.06);
  }

  /* ---- the cross street, and the flags of the square ---- */
  { const xs = []; for (let x = -80; x <= 80; x += 5) xs.push(x); const n = xs.length - 1, step = fine ? 1 : 8;
    for (let i = 0; i < n; i += step) { const x0 = xs[i], x1 = xs[Math.min(n, i + step)]; M.ink(C.sett[(i / step) % 2 | 0], SURF.stone, 0.05); up(x0, x1, KW.north, -300); up(x0, x1, -300, SQUARE.cross[0], 0, APRON); }
    M.ink(C.pale[0], SURF.slab, 0.04); up(-2.6, 2.6, KW.north, -300, 0.09); up(-2.6, 2.6, -300, SQUARE.pod.z1 + 1.5, 0, APRON + 0.02);
    if (fine) for (const e of [-1, 1]) { M.ink(C.dark, SURF.plain, 0.05); up(e * 2.6, e * 3.0, KW.north, -300, 0.092); up(e * 2.6, e * 3.0, -300, SQUARE.pod.z1 + 1.5, 0, APRON + 0.022); }
    const zc = fine ? 10 : 2, xc = fine ? 20 : 4, P = SQUARE.pod;
    for (let j = 0; j < zc; j++) for (let i = 0; i < xc; i++) { const x0 = -80 + 160 * i / xc, x1 = -80 + 160 * (i + 1) / xc, z0 = SQUARE.cross[0] + (SQUARE.north - SQUARE.cross[0]) * j / zc, z1 = SQUARE.cross[0] + (SQUARE.north - SQUARE.cross[0]) * (j + 1) / zc;
      if (fine && x0 >= -32 && x1 <= 32 && z0 <= P.z1 - 1 && z1 >= P.z0 + 1) continue;
      M.ink(C.flag[(i + j) % 2], SURF.slab, 0.05); up(x0, x1, z0, z1, 0, APRON); }
  }

  /* ---- the platform: three steps round it, pale squares between dark lines, the round in its middle ---- */
  { const P = SQUARE.pod, zm = (P.z0 + P.z1) / 2, hz = (P.z1 - P.z0) / 2;
    for (let k = 0; k < 3; k++) { const o = P.step * (2 - k), y = APRON + 0.18 * (k + 1); M.ink(k === 2 ? C.kerb : C.stone, SURF.slab, 0.05); M.box(0, (APRON - 0.1 + y) / 2, zm, P.hx + o, (y - APRON + 0.1) / 2, hz + o, 0, 0.85, k === 2 ? 3 : 2); }
    const nx = fine ? 12 : 2, nz = fine ? 10 : 2;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const edge = fine && (i === 0 || j === 0 || i === nx - 1 || j === nz - 1); M.ink(edge ? C.kerb : C.pale[(i + j) % 2], SURF.slab, 0.04); up(-P.hx + 2 * P.hx * i / nx, -P.hx + 2 * P.hx * (i + 1) / nx, P.z0 + 2 * hz * j / nz, P.z0 + 2 * hz * (j + 1) / nz, 0, POD); }
    if (fine) { M.ink(C.dark, SURF.plain, 0.04); for (let i = 2; i < nx; i += 2) { const x = -P.hx + 2 * P.hx * i / nx; up(x - 0.14, x + 0.14, P.z0 + 2 * hz / nz, P.z1 - 2 * hz / nz, 0, POD + 0.012); } for (let j = 2; j < nz; j += 2) { const z = P.z0 + 2 * hz * j / nz; up(-P.hx + 2 * P.hx / nx, P.hx - 2 * P.hx / nx, z - 0.14, z + 0.14, 0, POD + 0.012); } }
    /* the round: a dark ring, sixteen rays (eight long and dark, eight short and red), and a pale middle with a boss */
    const R = SQUARE.rose, y = POD + 0.025, at = (a, r, dy = 0) => [R.x + Math.cos(a) * r, y + dy, R.z + Math.sin(a) * r], seg = fine ? 48 : 16;
    const flat = (r0, r1, dy) => { for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2; if (r0 > 0) Q(at(a0, r0, dy), at(a1, r0, dy), at(a1, r1, dy), at(a0, r1, dy), [0, 1, 0]); else T(at(0, 0, dy), at(a0, r1, dy), at(a1, r1, dy), [0, 1, 0]); } };
    M.ink(C.hi, SURF.plain, 0.03); flat(0, R.r, 0); M.ink(C.dark, SURF.plain, 0.04); flat(R.r - 0.9, R.r, 0.012);
    if (fine) { M.ink(C.red, SURF.plain, 0.04); flat(R.r - 1.25, R.r - 1.02, 0.012);
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + Math.PI / 2, long = i % 2 === 0, w = Math.PI / 16 * (long ? 0.95 : 0.7); M.ink(long ? C.dark : C.red, SURF.plain, 0.04); Q(at(a, 2.9, 0.02), at(a - w, long ? 5 : 4.4, 0.02), at(a, long ? R.r - 1.6 : R.r - 5, 0.02), at(a + w, long ? 5 : 4.4, 0.02), [0, 1, 0]); }
      M.ink(C.dark, SURF.plain, 0.04); flat(2.5, 2.9, 0.02); M.ink(INK.bronze, SURF.plain, 0.05); flat(0, 1.1, 0.03); M.ink(C.dark, SURF.plain, 0.04); flat(1.1, 1.25, 0.03); }
    /* the statue's two steps */
    const S = SQUARE.statue; SQUARE.dais.forEach((h, k) => { M.ink(k ? C.hi : C.pale[0], SURF.slab, 0.04); M.box(S.x, POD + 0.1 + 0.2 * k, S.z, h, 0.1, h, 0, 0.9, 2); });
    if (!fine) {   /* far off, a pale post for the statue: its plinth, the man, the sword */
      const k = S.size / 15; M.ink(C.marble, SURF.plain, 0.03); M.box(S.x, S.y + 3.2 * k, S.z, 2.3 * k, 3.2 * k, 2.3 * k, 0, 0.9); M.drum(S.x, S.y + 6.4 * k, S.z, 1.3 * k, 0.7 * k, 5.6 * k, 6, true, 0.9); M.box(S.x + 0.6 * k, S.y + 13 * k, S.z, 0.12 * k, 2 * k, 0.12 * k, 0, 1); }
  }
  void B; void ring;
}

/* ---------------- what stands on it: lamp standards, banner masts, candelabra ---------------- */
function furnish(M, zone, lamps) {
  const { B } = tools(M); M.at(0, 0, 0, 0);
  const lantern = (x, y, z, s = 1) => { M.ink(C.iron, SURF.plain, 0.02).box(x, y - 0.03 * s, z, 0.2 * s, 0.03 * s, 0.2 * s).box(x, y - 0.52 * s, z, 0.17 * s, 0.03 * s, 0.17 * s); M.drum(x, y, z, 0.2 * s, 0, 0.2 * s, 4, false); M.ink(C.lamp, SURF.window, 0).box(x, y - 0.27 * s, z, 0.14 * s, 0.22 * s, 0.14 * s); };
  /* a lamp standard on the kerb: a fluted foot, a shaft, a cross arm with a lantern hung at each end */
  const lampPost = (x, z) => { const y = gy(z) + KW.up, h = 4.9;
    M.ink(C.iron, SURF.plain, 0.03); M.drum(x, y, z, 0.26, 0.16, 0.55, 8, false).drum(x, y + 0.55, z, 0.1, 0.065, h - 0.55, 6, false).drum(x, y + h, z, 0.12, 0, 0.45, 4, false); B(x - 0.05, x + 0.05, y + h - 0.12, y + h - 0.04, z - 0.85, z + 0.85); B(x - 0.03, x + 0.03, y + 2.6, y + 2.7, z - 0.16, z + 0.16);
    for (const e of [-1, 1]) { B(x - 0.015, x + 0.015, y + h - 0.32, y + h - 0.12, z + e * 0.75 - 0.015, z + e * 0.75 + 0.015); lantern(x, y + h - 0.32, z + e * 0.75, 1.25); }
    lamps.push({ x, y: y + h - 0.7, z }); zone.circle(x, z, 0.2, y - 0.3, y + h); zone.floor(x, z, 0.3, 0.9, 0, y + h, true); };
  /* a mast with the Crown's banner hung out over the street from a yard: crimson, a gold head and foot, swallow-tailed */
  const mast = (x, z, e) => { const y = gy(z) + KW.up, h = 10.4, x0 = x - e * 0.3, x1 = x - e * 1.6, top = y + h - 0.75, len = 4.6;
    M.ink(C.stone, SURF.slab, 0.05); B(x - 0.38, x + 0.38, y, y + 0.7, z - 0.38, z + 0.38, 0.9, 2); M.ink(C.iron, SURF.plain, 0.03); M.drum(x, y + 0.7, z, 0.1, 0.055, h - 0.7, 6, false); B(Math.min(x, x1) - 0.1, Math.max(x, x1) + 0.1, top + 0.02, top + 0.09, z - 0.035, z + 0.035);
    M.ink(C.gold, SURF.plain, 0.03); M.drum(x, y + h, z, 0.05, 0.16, 0.14, 6, false, 1).drum(x, y + h + 0.14, z, 0.16, 0, 0.3, 6, false, 1);
    const l = Math.min(x0, x1), r = Math.max(x0, x1), seg = (t0, t1, ink) => { const ya = top - len * t0, yb = top - len * t1; M.ink(ink, SURF.cloth, 0.05); M.quad([l, ya, z], [r, ya, z], [r, yb, z], [l, yb, z], 1, 1, 0.94, 0.94, t0, t0, t1, t1); M.quad([r, ya, z], [l, ya, z], [l, yb, z], [r, yb, z], 0.85, 0.85, 0.8, 0.8, t0, t0, t1, t1); };
    seg(0, 0.09, C.gold); seg(0.09, 0.42, C.crimson); seg(0.42, 0.47, C.gold); seg(0.47, 0.8, C.crimson); seg(0.8, 0.86, C.gold);
    { const ya = top - len * 0.86, yb = top - len, m = (l + r) / 2; M.ink(C.crimson, SURF.cloth, 0.05); for (const [a, b] of [[l, m], [m, r]]) { const tip = a === l ? l : r; M.quad([a, ya, z], [b, ya, z], [tip, yb, z], [tip, yb, z], 1, 1, 0.9, 0.9, 0.86, 0.86, 1, 1); M.quad([b, ya, z], [a, ya, z], [tip, yb, z], [tip, yb, z], 0.85, 0.85, 0.8, 0.8, 0.86, 0.86, 1, 1); } }
    zone.box(x, z, 0.38, 0.38, 0, y - 0.3, y + 0.7); zone.circle(x, z, 0.12, y + 0.6, y + h); zone.floor(x, z, 0.3, 0.3, 0, y + h + 0.1, true); };
  const [zs] = KW.houses, x = KW.kerb + 0.2;
  for (let z = zs - 8, k = 0; z > KW.north + 4; z -= KW.module / 2, k++) for (const e of [-1, 1]) { if (k % 2 === 0) lampPost(e * x, z); else mast(e * x, z, e); }
  /* a candelabrum on the platform: a stone foot, an iron stem with collars, four arms and a head, five lanterns */
  const candelabrum = (x, z) => { const y = POD, h = 7.6;
    M.ink(C.stone, SURF.slab, 0.05); M.drum(x, y, z, 1.05, 0.9, 0.35, 8, true, 0.9).drum(x, y + 0.35, z, 0.72, 0.62, 0.75, 8, true, 0.9); M.ink(C.hi, SURF.plain, 0.03); M.drum(x, y + 1.1, z, 0.72, 0.5, 0.14, 8, true, 1);
    M.ink(C.iron, SURF.plain, 0.03); M.drum(x, y + 1.24, z, 0.3, 0.15, 0.7, 8, false).drum(x, y + 1.94, z, 0.15, 0.09, h - 1.94, 6, false);
    for (const yy of [3.0, 5.6]) M.drum(x, y + yy, z, 0.2, 0.2, 0.12, 6, true, 1);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ax = x + dx * 1.35, az = z + dz * 1.35; M.ink(C.iron, SURF.plain, 0.03); M.box(x + dx * 0.7, y + 5.95, z + dz * 0.7, dx ? 0.7 : 0.04, 0.04, dz ? 0.7 : 0.04, 0, 1); M.box(x + dx * 0.55, y + 5.55, z + dz * 0.55, dx ? 0.45 : 0.03, 0.03, dz ? 0.45 : 0.03, 0, 1); M.box(ax, y + 5.8, az, 0.02, 0.15, 0.02, 0, 1); lantern(ax, y + 5.65, az, 1.4); }
    lantern(x, y + h + 0.75, z, 2.0); M.ink(C.iron, SURF.plain, 0.03); M.drum(x, y + h, z, 0.18, 0.3, 0.12, 6, true, 1);
    lamps.push({ x, y: y + 5.6, z, big: true }); zone.circle(x, z, 0.95, y - 0.6, y + 1.24); zone.circle(x, z, 0.3, y + 1.2, y + h + 0.7); zone.floor(x, z, 1.5, 1.5, 0, y + 6.0, true); zone.floor(x, z, 0.4, 0.4, 0, y + h + 0.75, true); };
  const P = SQUARE.pod;
  for (const [cx, cz] of [[-P.hx + 4, P.z1 - 4], [P.hx - 4, P.z1 - 4], [-P.hx + 4, P.z0 + 4], [P.hx - 4, P.z0 + 4], [-P.hx + 4, (P.z0 + P.z1) / 2], [P.hx - 4, (P.z0 + P.z1) / 2]]) candelabrum(cx, cz);
}

/* ---------------- the piece ---------------- */
function* build(g, zone) {
  const t0 = performance.now(), lamps = [];
  /* the houses, and their switch */
  const D = yield* houses(); yield; D.add(g, zone); const W = watch(g, [D]), t1 = performance.now(); yield;
  /* near: the paving and what stands on it; the two buildings, a mesh each */
  const mesh = function* (seed, fn, name, shadow = true) { const M = new Mesher(seed); let out; for (const f of [].concat(fn)) { out = f(M); yield; } const m = yield* M.meshSteps(name); yield; m.castShadow = shadow; return [m, out]; };
  const [paving] = yield* mesh(35451, [(M) => pave(M, true), (M) => furnish(M, zone, lamps)], 'ironhaven:kingsway');
  const [west, bell] = yield* mesh(35452, [(M) => palace(M, zone, HERALD, true), (M) => tower(M, zone, BELFRY, true)], 'ironhaven:herald');
  const [east] = yield* mesh(35453, (M) => palace(M, zone, SUPPLY, true), 'ironhaven:supplies');
  const [far] = yield* mesh(35454, [(M) => pave(M, false), (M) => palace(M, null, HERALD, false), (M) => tower(M, null, BELFRY, false), (M) => palace(M, null, SUPPLY, false)], 'ironhaven:kingsway:far', false);
  if (G.fx && G.fx.lamps) for (const l of lamps) { l.zone = 'ironhaven'; G.fx.lamps.push(l); }
  /* what is stood on: the street (the walk a kerb higher than the setts), the platform's three steps, the statue's two */
  { const zm = (KW.south + KW.north) / 2, hz = (KW.south - KW.north) / 2; zone.floor(0, zm, KW.hw, hz, 0, (lx, lz) => gy(zm + lz) + (Math.abs(lx) > KW.kerb ? KW.up : 0.07));
    const P = SQUARE.pod, pz = (P.z0 + P.z1) / 2, ph = (P.z1 - P.z0) / 2; for (let k = 0; k < 3; k++) zone.floor(0, pz, P.hx + P.step * (2 - k), ph + P.step * (2 - k), 0, APRON + 0.18 * (k + 1));
    SQUARE.dais.forEach((h, k) => zone.floor(SQUARE.statue.x, SQUARE.statue.z, h, h, 0, POD + 0.2 * (k + 1))); }
  /* one thing the renderer asks every frame (it is an LOD to it): which finish is drawn */
  const root = new THREE.Object3D(); root.name = 'ironhaven:kingsway:root'; root.isLOD = true; root.autoUpdate = true;
  root.add(paving, west, east, far); g.add(root);
  const t2 = performance.now();
  /* Aldred, on the platform's two steps, facing south down the King's Way */
  const S = SQUARE.statue, statue = yield* statueSteps({ x: S.x, z: S.z, yaw: Math.PI, y: S.y, zone: 'ironhaven', home: root, court: false, size: S.size });
  let near = true, hold = false;
  const set = (on) => { near = on; paving.visible = west.visible = east.visible = on; statue.group.visible = on; far.visible = !on; };
  root.update = (camera) => { if (hold) return; const p = camera.position, d = Math.hypot(Math.max(0, Math.abs(p.x) - 80), Math.max(0, p.z - KW.gate, SQUARE.north - p.z)); const want = near ? d < KW.near + 20 : d < KW.near; if (want !== near) set(want); };
  set(true);
  return { root, district: D, watch: W, paving, west, east, far, statue, bell, lamps, lines: LINES, show: (mode) => { hold = mode !== 'auto'; if (hold) set(mode === 'near'); }, ms: performance.now() - t0, took: { houses: t1 - t0, meshes: t2 - t1, statue: performance.now() - t2 } };
}
export const KINGSWAY = {
  id: 'kingsway', order: 5,
  paint(bare) { bare([-30.4, 14].map((x) => ({ box: [x, x + 16.4, KW.turn, -83] })));   // the yards behind the pale houses
    bare([-45.5, 20].map((x) => ({ box: [x, x + 25.5, KW.north, KW.turn] }))); },   // and all of the grey houses' ground either side of the two back lanes
  build, early: statueAhead,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-kingsway': { name: 'Ironhaven: the King’s Way, from the Lake Gate', what: 'A clear morning just inside the city’s great gate, looking up its main street: 200 m of pale paving climbing between two unbroken rows of tall pale houses to the square, with the white statue at its head, the great stair and the keep on its rock behind. Iron lamps and the Crown’s crimson banners stand along the kerbs. People go about their day. You have the great jump and the glide: the roofs either side are one run from the gate to the square.', hour: 9.5, zone: 'ironhaven',
        say: 'The King’s Way. Walk up it to the square, or jump onto the roofs and run them.',
        at: facing(0, KW.houses[0] + 2, 0, -300), setup },
      'ironhaven-statue': { name: 'Ironhaven: the King’s Square and the statue', what: 'A clear morning at the south edge of the King’s Square, facing the statue of Aldred: white marble on a tall plinth, with the great stair and the keep on its rock behind him. The square is a low paved platform with a great round of dark and red stone let into its middle. On your left is the Royal Herald’s Office under its bell tower (an iron stair on the tower’s far side climbs to the top); on your right, War Supplies. Both are shut. You have the great jump and the glide.', hour: 10, zone: 'ironhaven',
        say: 'The King’s Square. The bell tower on the left can be climbed: its stair is on the far side.',
        at: facing(0, SQUARE.pod.z1 - 4, SQUARE.statue.x, SQUARE.statue.z), setup },
    };
  },
};
