/* global THREE */
// The Old Gate beyond its nave (Session 3446; Michael, 23 Dec 2026, after the lesser gate: "this feels about the right
// size. I think the Great Gate that we have in the starting area needs to be proportionately larger, as right now it is
// just a single hallway"). The nave (world/hall.js) is the spine and stands as it stood: the North Door, the Warden's
// ground and the ring are where they were. This file is everything off it, in the same zone, 'gate': x across, north
// is -z, the door at z 0 and the end wall at z -262.
//
// The rock is the ground, as in the crypt and the lesser gate (world/crypt.js, world/gate2.js): every space is a `cell`,
// a flat-sided shape on the plan with a floor and a ceiling, the ground is the floor of the cell a point is in and ROCK
// anywhere else, and the zone keeps the land's rules, so a rise too steep to walk is a wall. The nave itself is two
// cells that world/hall.js draws; all the others are drawn here from the same cells, so what is solid is what is seen.
//
// The way to the Warden leaves the nave twice (every length here is a first guess):
//
//   the nave, south             the door, two of the dead, and two rooms off its aisles: the chapel of lamps (west,
//                               the bright one) and the hall of marks (east, lit by its own script)
//   the broken floor            the nave's floor has fallen across its whole width: down a stair of what fell
//   the ossuary                 east under the wall: low, unlit, the dead in their niches. One niche is not a niche
//   the cistern                 tall and cold: a walk round a dry basin whose seams glow, and a plinth out in it
//   the crypt of the laid       rows of tombs; and from it a stair down again to the vault's door, which is locked
//   the stair                   up through a slot in the east aisle's floor, north of the fall. From there the bridge
//                               over the fall can be let down: the short way, earned
//   the nave, middle            its own dead and wraiths; and west off it the garth, a court open to the sky
//   the screen                  a wall of stone and bars across the whole nave, its gate barred on the far side
//   the west stair, the gallery up to the arcade over the aisle, along it, and over the nave on the screen's own top
//   the east gallery and stair  down again beyond the screen, at the edge of the Warden's ground. The screen's gate
//                               unbars from here: the second short way
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { HALL } from './layout.js';
import { flag, setFlag, count, take } from '../game/state.js';

const ROCK = 80, TAU = Math.PI * 2;
const W = HALL.w / 2, PX = 8.6, PH = 21, WH = 30, RIDGE = 40;
const U = -8, D = -14, GY = 12;           // the undercroft's floor, the vault's, and the galleries'
const ramp = (v, v0, y0, v1, y1) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
/* the nave's ceiling as world/hall.js draws it: the vault down the middle (less a hand for its ribs), the wall that
   stands on the piers, and the flat over the aisles (Session 3358) */
export const naveRoof = (x) => { const a = Math.abs(x); return a < PX - 0.9 ? WH + (RIDGE - WH) * (1 - a / PX) - 0.7 : a <= PX + 0.9 ? PH : PH + 2; };

/* where things are, for whoever stands someone in here (the jump-ins, a check, the plan's picture) */
export const OLDGATE = {
  fall: { z0: -82, z1: -72, y: U },                     // the broken floor: the nave's whole width
  slot: { x0: 10.2, x1: 13, z0: -103, z1: -88 },        // the stair up out of the undercroft, a slot in the east aisle's floor
  screen: { z: -161, half: 1.25, top: GY, gate: 1.6 },  // the screen across the nave, and half the width of its gate
  bridge: { x: 0, half: 1.3 },
  vaultDoor: { x: 23, z: -134.4 },
  flags: { bridge: 'gate_bridge', screen: 'gate_screen', vault: 'picked:door:gate-vault' },
  /* where the jump-ins stand: [x, z, yaw] */
  at: { under: [0, -62, 0], gallery: [-16, -150, -2.2], vault: [23, -129, 0] },
  /* the main way, for the plan's picture and for a walker: [x, z] */
  way: [[0, -4], [0, -66], [11.5, -70], [11.5, -73.5], [-11.5, -73.5], [-11.5, -76.4], [9.5, -76.4], [12, -79], [20, -79], [43.5, -79], [43.5, -89.5], [33.5, -89.5], [33.5, -101.5], [23, -101.5], [14, -101.5], [11.6, -101.5], [11.6, -85.4], [3, -85.4], [0, -84.3], [0, -150], [-10, -150], [-11.5, -137], [-22.5, -137], [-22.5, -161], [-16, -162], [-12, -161], [12, -161], [16, -161], [16, -166], [22.5, -166], [22.5, -194], [11, -194], [0, -200], [0, -214], [0, -252]],
};

// ---- the cells. `pts` go round the cell; `y` is its floor and `top` its ceiling, each a height or a function of x and z.
// `nave`: world/hall.js draws it, and its ceiling is the nave's. `open`: a hole in the nave's floor: its walls stop at
// the floor it was cut from and the nave's vault is its ceiling. `plinth`: something standing in a larger cell, drawn
// by hand. `name`: what the plan's picture calls it (a draft; nothing in the game shows it)
const rect = (id, x0, x1, z0, z1, y, top, o = {}) => ({ id, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, top, ...o });
const round = (id, cx, cz, ap, n, y, top, o = {}) => { const r = ap / Math.cos(Math.PI / n), pts = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return { id, pts, y, top, round: { x: cx, z: cz, ap }, ...o }; };
const F = OLDGATE.fall, SL = OLDGATE.slot;
const fallY = (x) => ramp(x, 10, 0, -10, U), slotY = (x, z) => ramp(z, -88, 0, -100, U), deepY = (x, z) => ramp(z, -114, U, -126, D);
const wY = (x, z) => ramp(z, -139.5, 0, -160, GY), eY = (x, z) => ramp(z, -168, GY, -192, 0), basinY = (x) => ramp(x, 53, U, 47, U - 3.5);
export const CIS = { x0: 32, x1: 56, z0: -114, z1: -88, walk: 3, deep: 3.5, isle: [42, 49, -103, -99], stub: 36.4 };
export const CELLS = [
  // the broken floor, and the stair of what fell along its south face
  rect('fallHead', 10, 13, -75, F.z1, 0, 0, { open: true, hex: 0x3d3b44 }),
  rect('fallStair', -10, 10, -75, F.z1, fallY, 0, { lit: 'fall', open: true, hex: 0x45434c, steps: { along: 'x', from: 10, to: -10, n: 22 } }),
  rect('fallFoot', -13, -10, -75, F.z1, U, 0, { lit: 'fall', open: true, tone: 0.8 }),
  rect('fall', -13, 13, F.z0, -75, U, 0, { lit: 'fall', open: true, tone: 0.8, name: 'The broken floor' }),
  // the stair up out of the undercroft: a slot in the east aisle
  rect('slotFoot', SL.x0, SL.x1, SL.z0, -100, U, 0, { lit: 'fall', open: true, tone: 0.8 }),
  rect('slot', SL.x0, SL.x1, -100, SL.z1, slotY, 0, { open: true, tone: 0.9, steps: { along: 'z', from: -100, to: -88, n: 16 }, name: 'The undercroft stair' }),
  // the nave: world/hall.js draws these two
  rect('naveS', -W, W, F.z1, 0, 0, naveRoof, { nave: true, name: 'The nave' }),
  rect('naveN', -W, W, -HALL.len, F.z0, 0, naveRoof, { nave: true }),
  /* the cellar that actors/mimic.js puts up for its jump-in, 64 m east of the nave: its floor is its own */
  rect('cellar', 57, 71, -89, -71, 0, naveRoof, { nave: true, aside: true }),

  // ---- west of the nave, at its floor
  rect('toLamps', -17, -W, -37, -33, 0, 4.6, { lit: 'lamps' }),
  round('lamps', -30, -35, 13, 16, 0, 7, { lit: 'lamps', dome: 7, hex: 0x8a8274, sh: [1.05, 0.7], name: 'The chapel of lamps' }),
  rect('toGarth', -17, -W, -114, -110, 0, 4.6),
  rect('garth', -45, -17, -126, -98, 0, 24, { lit: 'garth', sky: true, hex: 0x6f7377, sh: [0.72, 1.2], name: 'The garth' }),
  rect('perch', -51, -45, -116, -108, 11, 16, { lit: 'garth', tone: 0.9, name: 'The high ledge' }),
  rect('wDoor', -20.5, -W, -138.5, -135.5, 0, 4.6),
  rect('wFoot', -24.5, -20.5, -139.5, -134.5, 0, 5.4),
  rect('wFlight', -24.5, -20.5, -160, -139.5, wY, (x, z) => wY(x, z) + 5.4, { steps: { along: 'z', from: -139.5, to: -160, n: 28 }, name: 'The west stair' }),
  rect('wTop', -24.5, -19, -164, -160, GY, GY + 5.4, { lit: 'high' }),   /* the stair's head, as wide as the way onto the gallery: one of the dead stands in it, out of sight of the nave */
  rect('wGal', -19, -W, -164, -146, GY, 20, { lit: 'high', tone: 1.05, name: 'The west gallery' }),
  rect('wFrag', -19, -W, -186, -172, 10, 20, { lit: 'high', tone: 0.9, name: 'The fallen gallery' }),

  // ---- east of the nave, at its floor
  rect('toMarks', W, 17, -27, -24, 0, 4.6),
  rect('marks', 17, 35, -40, -12, 0, 7.5, { lit: 'marks', hex: 0x3a3840, sh: [0.8, 0.5], name: 'The hall of marks' }),
  rect('eGal', W, 19, -188, -158, GY, 20, { lit: 'high', tone: 1.05, name: 'The east gallery' }),
  rect('eTop', 19, 24.5, -168, -164, GY, GY + 5.4, { lit: 'high' }),
  rect('eFlight', 20.5, 24.5, -192, -168, eY, (x, z) => eY(x, z) + 5.4, { steps: { along: 'z', from: -192, to: -168, n: 32 }, name: 'The east stair' }),
  rect('eFoot', 20.5, 24.5, -196, -192, 0, 5.4),
  rect('eDoor', W, 20.5, -195.5, -192.5, 0, 4.6),

  // ---- the undercroft, east of the fall, eight metres down
  rect('toOss', W, 17, -80.5, -77.5, U, U + 3.4, { lit: 'oss', tone: 0.7 }),
  rect('oss', 17, 47, -82, -76, U, U + 3.4, { lit: 'oss', tone: 0.5, sh: [0.7, 0.3], name: 'The ossuary' }),
  rect('crack', 32, 33.3, -76, -73.5, U, U + 2.3, { lit: 'oss', tone: 0.35 }),
  rect('hidden', 29, 36.5, -73.5, -67, U, U + 3, { lit: 'oss', tone: 0.6, name: 'The walled-up cell' }),
  rect('toCis', 42, 45, -88, -82, U, U + 3.4, { lit: 'oss', tone: 0.7 }),
  rect('cisS', CIS.x0, CIS.x1, -91, -88, U, 0, { lit: 'cis', hex: 0x4c545c, sh: [0.9, 0.45] }),
  rect('cisN', CIS.x0, CIS.x1, -114, -111, U, 0, { lit: 'cis', hex: 0x4c545c, sh: [0.9, 0.45] }),
  rect('cisW', CIS.x0, 35, -111, -91, U, 0, { lit: 'cis', hex: 0x4c545c, sh: [0.9, 0.45] }),
  rect('cisE', 53, CIS.x1, -111, -91, U, 0, { lit: 'cis', hex: 0x4c545c, sh: [0.9, 0.45] }),
  rect('stub', 35, CIS.stub, -102.5, -99.5, U, 0, { lit: 'cis', plinth: true }),
  rect('isle', CIS.isle[0], CIS.isle[1], CIS.isle[2], CIS.isle[3], U, 0, { lit: 'cis', plinth: true }),
  rect('basinRamp', 47, 53, -93, -91, basinY, 0, { lit: 'cis', plinth: true }),
  rect('basin', 35, 53, -111, -91, U - CIS.deep, 0, { lit: 'cis', hex: 0x3e464e, sh: [0.85, 0.6], name: 'The cistern' }),
  rect('toLaid', 29, 32, -103, -100, U, U + 3.4, { lit: 'laid' }),
  rect('laid', 17, 29, -114, -92, U, U + 5, { lit: 'laid', hex: 0x6a5a4a, sh: [1.0, 0.5], name: 'The crypt of the laid' }),
  rect('upFoot', W, 17, -103, -100, U, U + 3.4, { lit: 'laid' }),
  rect('deepStair', 21.5, 24.5, -126, -114, deepY, (x, z) => deepY(x, z) + 3.6, { lit: 'deep', hex: 0x5a4438, steps: { along: 'z', from: -114, to: -126, n: 16 } }),
  rect('deepHall', 17, 29, -134, -126, D, D + 4.5, { lit: 'deep', hex: 0x6a4a3a, sh: [1.0, 0.4], name: 'The vault’s door' }),
  rect('vaultDoor', 21.5, 24.5, -136.5, -134, D, D + 3.3, { lit: 'deep', hex: 0x5a4438 }),
  rect('vault', 16, 30, -148, -136.5, D, D + 6, { lit: 'vault', hex: 0x8a7a58, sh: [1.1, 0.6], name: 'The vault' }),
];
for (const c of CELLS) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mx = 0, mz = 0;
  for (const [x, z] of c.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); mx += x; mz += z; }
  c.box = [x0, x1, z0, z1]; c.mid = [mx / c.pts.length, mz / c.pts.length];
  let a = 0; for (let i = 0; i < c.pts.length; i++) { const p = c.pts[i], q = c.pts[(i + 1) % c.pts.length]; a += p[0] * q[1] - q[0] * p[1]; } c.turn = Math.sign(a);
}
const yOf = (c, x, z) => (typeof c.y === 'function' ? c.y(x, z) : c.y), topOf = (c, x, z) => (typeof c.top === 'function' ? c.top(x, z) : c.top);
function cellAt(x, z) {
  for (const c of CELLS) {
    const b = c.box; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
    const P = c.pts; let inside = true;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])) * c.turn < -1e-9) { inside = false; break; } }
    if (inside) return c;
  }
  return null;
}
export function gateGround(x, z) { const c = cellAt(x, z); return c ? yOf(c, x, z) : ROCK; }
/* the ceiling over a place, as it is drawn: the camera's arm and a body going up stop under it */
export function gateRoof(x, z) {
  const c = cellAt(x, z); if (!c) return 1e9;
  if (c.nave || c.open || c.plinth) return c.aside || Math.abs(x) <= W ? naveRoof(x) : 0;
  const t = topOf(c, x, z); if (!c.dome) return t;
  return t + c.dome * Math.max(0, 1 - Math.hypot(x - c.round.x, z - c.round.z) / c.round.ap);
}
export const gateRoom = (x, z) => { const c = cellAt(x, z); return c ? c.id : null; };
/* the zone has had a flat floor and four walls since the first day; from here its rock is its ground */
{ const Z = Zones.gate; Z.ground = gateGround; Z.roof = gateRoof; Z.land = true; Z.solid = ROCK; }

/* what world/hall.js must leave out of the nave as it draws it: the holes in its floor, [x0, x1, z0, z1], and the
   openings in each side wall, [z0, z1, y0, y1], which are wherever a cell here meets that wall */
export const FLOOR_HOLES = [[-W, W, F.z0, F.z1], [SL.x0, SL.x1, SL.z0, SL.z1]];
export function wallHoles(sx) {
  const out = [];
  for (const c of CELLS) {
    if (c.nave) continue;
    for (let i = 0; i < c.pts.length; i++) {
      const p = c.pts[i], q = c.pts[(i + 1) % c.pts.length]; if (Math.abs(p[0] - sx * W) > 0.01 || Math.abs(q[0] - sx * W) > 0.01) continue;
      const y0 = Math.min(yOf(c, ...p), yOf(c, ...q)), y1 = Math.max(topOf(c, ...p), topOf(c, ...q)); if (y1 > 0.01) out.push([Math.min(p[1], q[1]), Math.max(p[1], q[1]), Math.max(0, y0), y1]);
    }
  }
  return out;
}
/* a rectangle less some others: what is left of [a0, a1] x [b0, b1], as rectangles */
export function minus(a0, a1, b0, b1, holes) {
  const as = [a0, a1], bs = [b0, b1];
  for (const h of holes) { if (h[1] <= a0 || h[0] >= a1 || h[3] <= b0 || h[2] >= b1) continue; for (const v of [h[0], h[1]]) if (v > a0 && v < a1) as.push(v); for (const v of [h[2], h[3]]) if (v > b0 && v < b1) bs.push(v); }
  as.sort((u, v) => u - v); bs.sort((u, v) => u - v); const out = [];
  for (let i = 0; i + 1 < as.length; i++) for (let j = 0; j + 1 < bs.length; j++) {
    const am = (as[i] + as[i + 1]) / 2, bm = (bs[j] + bs[j + 1]) / 2; if (as[i + 1] - as[i] < 1e-6 || bs[j + 1] - bs[j] < 1e-6) continue;
    if (!holes.some((h) => am > h[0] && am < h[1] && bm > h[2] && bm < h[3])) out.push([as[i], as[i + 1], bs[j], bs[j + 1]]);
  }
  return out;
}
/* the tombs of the aisles that world/hall.js leaves out, by bay and side, because a way in or the fall is where they stood */
export const noTomb = (i, sx) => i === 5 || i === 11 || (i === 7 && sx > 0) || (i === 9 && sx < 0);

// ---- who is in here, and what is to be found
/* Only the gate's own kinds: the dead that walk (the Uncleared) and the Wraiths. On the way to the Warden: one in the
   ossuary, two among the tombs and one at the head of the west stair. Off it: a Wraith over the cistern's basin (it
   cannot leave the basin; one who walks the rim can pass it), the garth's two, and one before the vault. None is
   `unique`: they are back when you are, as the nave's are */
export const GATE_FOES = [
  { id: 'gate:oss:0', kind: 'dead', zone: 'gate', x: 37, z: -79, y: U, yaw: Math.PI / 2 },
  { id: 'gate:cis:0', kind: 'wraith', zone: 'gate', x: 45, z: -107, y: U - CIS.deep, yaw: Math.PI * 0.75 },
  { id: 'gate:laid:0', kind: 'dead', zone: 'gate', x: 23, z: -96, y: U, yaw: -Math.PI / 2 },
  { id: 'gate:laid:1', kind: 'dead', zone: 'gate', x: 22.5, z: -109.5, y: U, yaw: -Math.PI / 2 + 0.5 },
  { id: 'gate:deep:0', kind: 'dead', zone: 'gate', x: 20, z: -130.5, y: D, yaw: Math.PI },
  { id: 'gate:garth:0', kind: 'wraith', zone: 'gate', x: -37, z: -119, y: 0, yaw: -Math.PI / 2 },
  { id: 'gate:garth:1', kind: 'dead', zone: 'gate', x: -27, z: -103.5, y: 0, yaw: -Math.PI / 2 + 0.6 },
  { id: 'gate:gal:0', kind: 'dead', zone: 'gate', x: -23.4, z: -163.2, y: GY, yaw: Math.PI },
];
/* eight chests by the loot rule (game/loot.js), each from its own id, the gate's tier and its reach. A chest's front is
   its -z turned by its yaw: each looks at where a player stands */
export const GATE_CHESTS = [
  { id: 'gate-lamps', zone: 'gate', small: true, x: -41.6, z: -35, yaw: -Math.PI / 2, reach: 0 },          // the chapel of lamps: a box behind its altar
  { id: 'gate-marks', zone: 'gate', small: true, x: 26, z: -39.2, yaw: Math.PI, reach: 0 },                 // the hall of marks: at its far wall
  { id: 'gate-cell', zone: 'gate', small: true, x: 32.7, z: -67.8, yaw: 0, reach: 2 },                      // for looking: behind a niche of the ossuary that is not a niche
  { id: 'gate-isle', zone: 'gate', x: 48.2, z: -101, yaw: Math.PI / 2, reach: 2 },                          // for the wind's sprint: the plinth out in the cistern
  { id: 'gate-vault', zone: 'gate', x: 23, z: -146.9, yaw: Math.PI, reach: 3 },                             // behind the lock
  { id: 'gate-perch', zone: 'gate', x: -49.9, z: -112, yaw: -Math.PI / 2, reach: 2 },                       // for the great jump: the ledge over the garth
  { id: 'gate-west', zone: 'gate', small: true, x: -16, z: -146.8, yaw: 0, reach: 1 },                      // the blind end of the west gallery
  { id: 'gate-high', zone: 'gate', x: -17.9, z: -179, yaw: -Math.PI / 2, reach: 2 },                        // for the glide: the fallen gallery beyond the screen
];

// ---- the light of each place. The zone has one light (render/sky.js reads it each frame); here it is a different one
// in each kind of room, and what the sky reads is eased from the one toward the other as the player goes between them
const BASE = { amb: [0.34, 0.36, 0.5], ambI: 0.86, gnd: [0.1, 0.07, 0.05], fog: [0.016, 0.014, 0.022], fogD: 0.0088, key: [1.0, 0.62, 0.3], keyI: 1.05, rim: [0.2, 0.17, 0.24] };
const LIT = {
  lamps: { amb: [0.62, 0.56, 0.46], ambI: 1.7, gnd: [0.3, 0.24, 0.16], fog: [0.03, 0.026, 0.02], fogD: 0.004, key: [1.0, 0.86, 0.6], keyI: 1.3 },
  marks: { amb: [0.44, 0.31, 0.2], ambI: 1.0, gnd: [0.2, 0.11, 0.04], fog: [0.02, 0.012, 0.006] },
  fall: { amb: [0.3, 0.33, 0.48], ambI: 0.95, fog: [0.012, 0.013, 0.02], fogD: 0.007 },
  oss: { amb: [0.26, 0.27, 0.34], ambI: 0.5, gnd: [0.05, 0.04, 0.04], fog: [0.006, 0.006, 0.009], fogD: 0.03, keyI: 0.5 },
  cis: { amb: [0.26, 0.42, 0.66], ambI: 1.25, gnd: [0.08, 0.16, 0.3], fog: [0.008, 0.016, 0.03], fogD: 0.006, key: [0.5, 0.7, 1.0], keyI: 0.8 },
  laid: { amb: [0.5, 0.4, 0.32], ambI: 1.1, gnd: [0.2, 0.12, 0.06], fog: [0.02, 0.013, 0.008], fogD: 0.007 },
  deep: { amb: [0.6, 0.26, 0.14], ambI: 1.0, gnd: [0.3, 0.08, 0.02], fog: [0.03, 0.008, 0.003], fogD: 0.012, key: [1.0, 0.4, 0.16] },
  vault: { amb: [0.66, 0.56, 0.34], ambI: 1.6, gnd: [0.3, 0.22, 0.1], fog: [0.03, 0.022, 0.01], fogD: 0.004, key: [1.0, 0.8, 0.46], keyI: 1.3 },
  garth: { amb: [0.56, 0.64, 0.8], ambI: 2.0, gnd: [0.2, 0.26, 0.18], fog: [0.05, 0.06, 0.08], fogD: 0.003, key: [0.84, 0.9, 1.0], keyI: 1.7, rim: [0.4, 0.46, 0.6] },
  high: { ambI: 1.05 },
};
function roomLight() {
  const now = {}, L = { dir: new THREE.Vector3(0.22, 0.9, 0.38).normalize(), fogY: 0 }; let last = null, lastT = -1;
  for (const k in BASE) now[k] = Array.isArray(BASE[k]) ? [...BASE[k]] : BASE[k];
  const tick = () => {
    if (G.t === lastT) return; const dt = lastT < 0 || G.t < lastT ? 9 : Math.min(9, G.t - lastT); lastT = G.t;
    const p = G.player, c = p && G.zone === 'gate' ? cellAt(p.pos.x, p.pos.z) : null, id = (c && c.lit) || 'nave', T = LIT[id] || {}, k = last === null || dt >= 9 ? 1 : 1 - Math.exp(-dt * 2.2); last = id;
    for (const n in BASE) { const to = T[n] !== undefined ? T[n] : BASE[n]; if (Array.isArray(to)) for (let i = 0; i < 3; i++) now[n][i] += (to[i] - now[n][i]) * k; else now[n] += (to - now[n]) * k; }
  };
  for (const n in BASE) Object.defineProperty(L, n, { enumerable: true, get() { tick(); return now[n]; } });
  return L;
}

// ---- drawing it
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
const STONE = 0x45434c, DARK = 0x2c2a30, AMBER = 0xffa040;
// a face whose lit side looks toward the point p, whatever order its corners came in (as the hall's)
const quadTo = (M) => function Q(a, b, c, d, p, ka = 1, kb = 1, kc = 1, kd = 1) {
  /* a face that comes to a point at its first corner (the wall beside a stair, which has no height at the stair's head)
     is begun from its next: the mesh takes a face's normal from its first corner, and a normal of nothing draws black */
  if (Math.abs(a[0] - d[0]) + Math.abs(a[1] - d[1]) + Math.abs(a[2] - d[2]) < 1e-6 && Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) + Math.abs(b[2] - c[2]) > 1e-6) return Q(b, c, d, a, p, kb, kc, kd, ka);
  _n.subVectors(_a.fromArray(b), _b.fromArray(a)).cross(_a.fromArray(d).sub(_b));
  if (_n.dot(_a.fromArray(p).sub(_b)) < 0) M.quad(a, d, c, b, ka, kd, kc, kb); else M.quad(a, b, c, d, ka, kb, kc, kd);
};
const stoneOf = (c, k = 1) => new THREE.Color(c.hex || STONE).multiplyScalar(k * (c.tone || 1)).getHex();
function draw(M, out) {
  const Q = quadTo(M);
  /* a wall's face from (ax, az) to (bx, bz), between two heights at each end, seen from the cell's middle. A tall one is
     laid in courses so that its shade runs from the floor's light up into the dark */
  const face = (c, ax, az, bx, bz, a0, b0, a1, b1, k0 = 0.92, k1 = 0.34) => {
    if (a1 - a0 < 0.01 && b1 - b0 < 0.01) return;
    const p = [c.mid[0], (a0 + a1) / 2, c.mid[1]], n = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0) / 9));
    for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, L = (lo, hi, t) => lo + (hi - lo) * t, ku = L(k0, k1, Math.sqrt(u)), kv = L(k0, k1, Math.sqrt(v));
      Q([ax, L(a0, a1, u), az], [bx, L(b0, b1, u), bz], [bx, L(b0, b1, v), bz], [ax, L(a0, a1, v), az], p, ku, ku, kv, kv); }
  };
  for (const c of CELLS) {
    if (c.nave || c.plinth) continue;
    const P = c.pts, n = P.length, [mx, mz] = c.mid, my = yOf(c, mx, mz), mt = topOf(c, mx, mz);
    // the floor, and the ceiling (a dome's rises to its crown; a court's is the sky; a hole in the nave's floor has the nave's)
    M.ink(stoneOf(c, 0.95), SURF.slab, 0.08);
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, my, mz], [p[0], yOf(c, p[0], p[1]), p[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [mx, my + 5, mz], 0.95, 0.85, 0.85, 0.85); }
    if (!c.open) {
      if (c.sky) M.ink(0xffffff, SURF.pane, 0); else M.ink(stoneOf(c, 0.6), SURF.slab, 0.1);
      const apex = mt + (c.dome || 0), kc = c.sky ? 1 : c.dome ? 0.62 : 0.4;
      for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, apex, mz], [p[0], topOf(c, p[0], p[1]), p[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [mx, my, mz], kc * (c.dome ? 0.5 : 1), kc, kc, kc); }
    }
    // its sides: wall where nothing adjoins, and where a cell does, the riser up to its floor and the lintel down to its ceiling
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez), ux = ex / el, uz = ez / el, cuts = [];
      for (const o of CELLS) {
        if (o === c || o.plinth) continue; const b = o.box; if (Math.max(p[0], q[0]) < b[0] - 0.01 || Math.min(p[0], q[0]) > b[1] + 0.01 || Math.max(p[1], q[1]) < b[2] - 0.01 || Math.min(p[1], q[1]) > b[3] + 0.01) continue;
        for (let j = 0; j < o.pts.length; j++) {
          const r = o.pts[j], s = o.pts[(j + 1) % o.pts.length];
          const off = (v) => Math.abs((v[0] - p[0]) * uz - (v[1] - p[1]) * ux); if (off(r) > 0.01 || off(s) > 0.01) continue;
          const t0 = (r[0] - p[0]) * ux + (r[1] - p[1]) * uz, t1 = (s[0] - p[0]) * ux + (s[1] - p[1]) * uz, lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(el, Math.max(t0, t1));
          if (hi - lo > 0.01) cuts.push([lo, hi, o]);
        }
      }
      cuts.sort((u, v) => u[0] - v[0]);
      const at = (t) => [p[0] + ux * t, p[1] + uz * t];
      const sh = c.sh || [0.92, 0.4];
      const wall = (t0, t1) => { if (t1 - t0 < 0.01) return; const a = at(t0), b = at(t1); M.ink(stoneOf(c), SURF.stone, 0.12); face(c, a[0], a[1], b[0], b[1], yOf(c, ...a), yOf(c, ...b), topOf(c, ...a), topOf(c, ...b), sh[0], sh[1]); };
      let t = 0;
      for (const [lo, hi, o] of cuts) {
        wall(t, lo); t = hi; const a = at(lo), b = at(hi);
        const ya = yOf(c, ...a), yb = yOf(c, ...b), oa = yOf(o, ...a), ob = yOf(o, ...b), ta = topOf(c, ...a), tb = topOf(c, ...b), pa = o.open ? 0 : topOf(o, ...a), pb = o.open ? 0 : topOf(o, ...b);
        M.ink(stoneOf(c, 0.9), SURF.stone, 0.12);
        if (oa > ya + 0.01 || ob > yb + 0.01) face(c, a[0], a[1], b[0], b[1], ya, yb, Math.max(ya, oa), Math.max(yb, ob), 0.8, 0.8);
        if (pa < ta - 0.01 || pb < tb - 0.01) face(c, a[0], a[1], b[0], b[1], Math.max(ya, Math.min(ta, pa)), Math.max(yb, Math.min(tb, pb)), ta, tb, 0.5, 0.3);
      }
      wall(t, el);
    }
    // a flight of steps drawn over a slope of the ground
    if (c.steps) {
      const s = c.steps, b = c.box, zdir = s.along === 'z';
      for (let i = 0; i < s.n; i++) {
        const u0 = s.from + (s.to - s.from) * i / s.n, u1 = s.from + (s.to - s.from) * (i + 1) / s.n, um = (u0 + u1) / 2, hu = Math.abs(u1 - u0) / 2;
        const ya = zdir ? yOf(c, 0, u0) : yOf(c, u0, 0), yb = zdir ? yOf(c, 0, u1) : yOf(c, u1, 0), y = Math.max(ya, yb);
        M.ink(stoneOf(c, i % 2 ? 0.9 : 1), SURF.slab, 0.08);
        if (zdir) M.box((b[0] + b[1]) / 2, y - 0.5, um, (b[1] - b[0]) / 2, 0.5, hu, 0, 0.7); else M.box(um, y - 0.5, (b[2] + b[3]) / 2, hu, 0.5, (b[3] - b[2]) / 2, 0, 0.7);
      }
    }
  }
  dress(M, out, Q);
}

/* What stands in the rooms. Everything here that a body can touch is made solid as it is drawn */
function dress(M, out, Q) {
  const Z = Zones.gate, cell = (id) => CELLS.find((c) => c.id === id);
  const fire = (x, y, z, r = 0.8, o = {}) => out.fires.push({ x, y, z, r, amber: true, zone: 'gate', ...o });
  const glow = (x, y, z, color, r = 1) => fire(x, y, z, r, { ring: true, color });   /* a light with no flame */
  /* a brazier on a foot: stone, a bowl, embers; `s` its size */
  const brazier = (x, y, z, s = 1) => {
    M.ink(DARK, SURF.slab, 0.1).drum(x, y, z, 0.26 * s, 0.18 * s, 0.95 * s, 6, false).drum(x, y + 0.95 * s, z, 0.3 * s, 0.46 * s, 0.3 * s, 8, false);
    M.ink(0xff8a30, SURF.ember, 0).drum(x, y + 1.24 * s, z, 0.4 * s, 0.4 * s, 0.02, 8, true);
    fire(x, y + 1.4 * s, z, 0.8 * s); Z.circle(x, z, 0.46 * s, y - 1, y + 1.3 * s);
  };
  /* a strip on a wall, a hand proud of it: from (ax, az) to (bx, bz) at height y, `h` tall, on the side `p` looks from */
  const band = (ax, az, bx, bz, y, h, p, surf = SURF.etched, hex) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, s = Math.sign((p[0] - ax) * nx + (p[1] - az) * nz) || 1, o = 0.03 * s;
    M.ink(hex !== undefined ? hex : surf === SURF.etched ? 0x3c352e : surf === SURF.gilt ? 0xfff0c8 : AMBER, surf, 0); Q([ax + nx * o, y, az + nz * o], [bx + nx * o, y, bz + nz * o], [bx + nx * o, y + h, bz + nz * o], [ax + nx * o, y + h, az + nz * o], [p[0], y, p[1]]);
  };
  /* loose stone: a fallen block, solid */
  const block = (x, y, z, hx, hy, hz, yaw, k = 1) => { M.ink(new THREE.Color(STONE).multiplyScalar(k).getHex(), SURF.stone, 0.14).box(x, y + hy, z, hx, hy, hz, yaw, 0.7); Z.box(x, z, hx, hz, yaw, y - 1, y + hy * 2); };
  /* a tomb: a chest of stone under a lid, a line of script down the side `sx` looks from; solid */
  const tomb = (x, y, z, along, k = 1) => {
    const hx = along === 'x' ? 1.9 : 0.9, hz = along === 'x' ? 0.9 : 1.9;
    M.ink(new THREE.Color(0x3c3a42).multiplyScalar(k).getHex(), SURF.slab, 0.1).box(x, y + 0.45, z, hx, 0.45, hz, 0, 0.7).box(x, y + 0.98, z, hx + 0.1, 0.08, hz + 0.1, 0, 0.9);
    Z.box(x, z, hx + 0.1, hz + 0.1, 0, y - 1, y + 1.1);
  };
  /* a low wall to keep feet off an edge: drawn, and solid to a body's knees and middle */
  const parapet = (ax, az, bx, bz, y, h = 0.95, k = 1) => {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az) / 2, yaw = Math.atan2(-(bz - az), bx - ax);
    M.ink(new THREE.Color(STONE).multiplyScalar(k).getHex(), SURF.slab, 0.08).box(mx, y + h / 2, mz, l, h / 2, 0.16, yaw, 0.9); M.ink(new THREE.Color(0x4a4852).multiplyScalar(k).getHex(), SURF.slab, 0.06).box(mx, y + h + 0.05, mz, l, 0.05, 0.22, yaw, 1);
    Z.box(mx, mz, l, 0.18, yaw, y - 0.5, y + h + 0.1);
  };
  /* the frame of a way through a wall, proud of it on the side `p` looks from: two jambs and a lintel with a line of script */
  const frame = (ax, az, bx, bz, y, h, p) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux, s = Math.sign((p[0] - ax) * nx + (p[1] - az) * nz) || 1, yaw = Math.atan2(-dz, dx);
    for (const t of [-0.35, l + 0.35]) M.ink(DARK, SURF.slab, 0.1).box(ax + ux * t + nx * s * 0.12, y + h / 2, az + uz * t + nz * s * 0.12, 0.35, h / 2, 0.14, yaw, 0.8);
    M.ink(DARK, SURF.slab, 0.1).box((ax + bx) / 2 + nx * s * 0.12, y + h + 0.3, (az + bz) / 2 + nz * s * 0.12, l / 2 + 0.7, 0.3, 0.14, yaw, 0.9);
    band(ax + nx * s * 0.25, az + nz * s * 0.25, bx + nx * s * 0.25, bz + nz * s * 0.25, y + h + 0.12, 0.3, p, SURF.script);
  };

  // ---- the ways off the nave, seen from the nave: each has a frame
  for (const [x, z0, z1, h] of [[-W, -37, -33, 4.6], [-W, -114, -110, 4.6], [-W, -138.5, -135.5, 4.6], [W, -27, -24, 4.6], [W, -195.5, -192.5, 4.6]]) { frame(x, z0, x, z1, 0, h, [0, (z0 + z1) / 2]); M.at(0, 0, 0); }

  // ---- the chapel of lamps: the bright room. A lamp in a niche on every wall, in two rows, an altar of pale stone, a ring in the floor
  {
    const c = cell('lamps'), P = c.pts, R = c.round;
    M.ink(0x9a927f, SURF.slab, 0.06).drum(R.x, 0, R.z, 8.2, 8.2, 0.03, 48, true); M.ink(stoneOf(c, 0.95), SURF.slab, 0.06).drum(R.x, 0.005, R.z, 7.7, 7.7, 0.03, 48, true);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, ux = (q[0] - p[0]), uz = (q[1] - p[1]), l = Math.hypot(ux, uz), ex = ux / l, ez = uz / l;
      if (Math.abs(mx + 17) < 0.5) continue;   /* the way in */
      for (const [h, w] of [[1.5, 0.5], [4.1, 0.38]]) {
        band(mx - ex * (w + 0.18), mz - ez * (w + 0.18), mx + ex * (w + 0.18), mz + ez * (w + 0.18), h - 0.25, 1.25, [R.x, R.z], 0, 0x1a1816);
        band(mx - ex * 0.13, mz - ez * 0.13, mx + ex * 0.13, mz + ez * 0.13, h, 0.42, [R.x + (mx - R.x) * 0.02, R.z + (mz - R.z) * 0.02], SURF.gilt, 0xfff2d0);
      }
      band(p[0], p[1], q[0], q[1], 6.2, 0.6, [R.x, R.z], SURF.gilt, 0xc9b98a);
      if (i % 4 === 1) glow(R.x + (mx - R.x) * 0.9, 2.6, R.z + (mz - R.z) * 0.9, [1.0, 0.92, 0.7], 0.9);
    }
    M.ink(0xa39a86, SURF.slab, 0.06).drum(R.x - 6, 0, R.z, 2.6, 2.6, 0.3, 16, true).ink(0xb5ac98, SURF.carved, 0.06).box(R.x - 6.4, 0.3 + 0.55, R.z, 0.7, 0.55, 1.5, 0, 0.9);
    M.ink(0xfff2d0, SURF.gilt, 0).box(R.x - 6.4, 1.42, R.z, 0.72, 0.02, 1.52, 0, 1);
    Z.floor(R.x - 6, R.z, 1.8, 1.8, 0, 0.3); Z.box(R.x - 6.4, R.z, 0.7, 1.5, 0, -1, 1.44);
    fire(R.x - 6.4, 1.7, R.z, 0.7); glow(R.x, 9, R.z, [1.0, 0.94, 0.78], 1.6);
    M.at(0, 0, 0);
  }
  // ---- the hall of marks: no fire in it. The gate's hand, floor to ceiling, on three walls, and a seam of it down the floor
  {
    for (let i = 0; i < 9; i++) { const z = -14.6 - i * 2.85; band(34.97, z - 0.36, 34.97, z + 0.36, 0.5, 5.6 - Math.abs(i - 4) * 0.5, [26, z], SURF.script); }
    for (const z of [-12, -40]) for (let i = 0; i < 5; i++) { const x = 20 + i * 3; band(x - 0.36, z, x + 0.36, z, 0.5, 5.2 - Math.abs(i - 2) * 0.8, [x, -26], SURF.script); }
    for (let i = 0; i < 3; i++) { const z = -15.5 - i * 3.2; band(17.03, z - 0.3, 17.03, z + 0.3, 0.5, 4.6, [26, z], SURF.script); band(17.03, -36.5 + i * 3.2 - 0.3, 17.03, -36.5 + i * 3.2 + 0.3, 0.5, 4.6, [26, -36], SURF.script); }
    M.ink(AMBER, SURF.script, 0); Q([19, 0.02, -25.8], [33, 0.02, -25.8], [33, 0.02, -25.2], [19, 0.02, -25.2], [26, 5, -25.5]);
    /* a reading desk of stone at the seam's end, and a bench either side */
    M.ink(DARK, SURF.slab, 0.1).box(32.2, 0.55, -25.5, 0.5, 0.55, 0.8, 0, 0.8).box(32.05, 1.18, -25.5, 0.6, 0.06, 0.9, 0, 1); Z.box(32.2, -25.5, 0.6, 0.9, 0, -1, 1.25);
    for (const z of [-20, -31]) { M.ink(0x3c3a42, SURF.slab, 0.1).box(26, 0.25, z, 3.2, 0.25, 0.4, 0, 0.8); Z.box(26, z, 3.2, 0.4, 0, -1, 0.5); }
    for (const z of [-17, -26, -35]) glow(31, 2.6, z, [1.0, 0.62, 0.26], 0.9);
  }
  // ---- the broken floor: what fell lies where it fell
  {
    const R = () => M.rnd();
    for (let i = 0; i < 16; i++) { const x = -11.5 + R() * 23, z = -81.2 + R() * 5.4; if (z > -77.9 || (x > 9 && z > -80.8)) continue;   /* a lane is left along the stair's foot, and before the way east */ const s = 0.35 + R() * 0.75; block(x, U, z, s, s * (0.3 + R() * 0.4), s * (0.6 + R() * 0.5), R() * 3, 0.75 + R() * 0.35); }
    /* two drums of a pier, and the broken edges of the floor overhead */
    M.ink(STONE, SURF.slab, 0.08).drum(-6.5, U, -79, 1.05, 1.05, 1.3, 10, true); Z.circle(-6.5, -79, 1.05, U - 1, U + 1.3);
    M.ink(STONE, SURF.slab, 0.08).log(5.6, U + 1.0, -80.2, 1.0, 1.5, 10, 0.5); Z.box(5.6, -80.2, 1.6, 1.0, 0.5, U - 1, U + 2);
    for (const [z, s] of [[F.z1, -1], [F.z0, 1]]) for (let i = 0; i < 22; i++) { const x = -12.4 + i * 1.16 + R() * 0.3; if (s < 0 && x > -10.4) continue; M.ink(new THREE.Color(0x3a3840).multiplyScalar(0.8 + R() * 0.3).getHex(), SURF.stone, 0.14).box(x, -0.3 - R() * 0.2, z + s * (0.1 + R() * 0.3), 0.45 + R() * 0.25, 0.3, 0.4, R() * 0.5 - 0.25, 0.7); }
    glow(0, U + 3.5, -78.5, [0.5, 0.52, 0.66], 1.2); glow(-8, U + 2, -78.5, [0.4, 0.46, 0.7], 1.0); glow(8, U + 2, -78.5, [0.4, 0.46, 0.7], 1.0);
    /* a seam of the gate's hand laid bare in the pit's floor where the paving broke: it is what shows the depth from above */
    M.ink(0x7fb0ff, SURF.script, 0); Q([-9, U + 0.02, -79.6], [9, U + 0.02, -79.6], [9, U + 0.02, -79.2], [-9, U + 0.02, -79.2], [0, 0, -79.4]);
    /* and a course of script laid bare in the pit's north face, under the far lip: seen from the south side as you come to the edge */
    band(-12.5, F.z0, 12.5, F.z0, -3.4, 0.9, [0, -77], SURF.script); band(-W, -81.5, -W, -75.5, -3.4, 0.9, [0, -77], SURF.script);
    brazier(-4.2, 0, F.z1 + 1.3); brazier(4.2, 0, F.z1 + 1.3); brazier(-4.2, 0, F.z0 - 1.6); brazier(4.2, 0, F.z0 - 1.6);
    /* a rail of stone at the head of the stair, so that the way down is seen for what it is */
    frame(10, F.z1 + 0.05, 13, F.z1 + 0.05, 0, 3.6, [11.5, -66]); M.at(0, 0, 0);
  }
  // ---- the ossuary: low and unlit. Niches of bones down both walls; one on the south side is a way through
  {
    const y = U;
    for (let i = 0; i < 9; i++) {
      const x = 19.5 + i * 3.1;
      for (const [z, s] of [[-82, 1], [-76, -1]]) {
        if (s < 0 && Math.abs(x - 32.65) < 1.4) continue;   /* the one that is not a niche */
        band(x - 0.9, z, x + 0.9, z, y + 0.5, 2.1, [x, -79], 0, 0x0c0b0d);
        for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) M.ink(0xa49c88, SURF.plain, 0.1).box(x - 0.6 + j * 0.4, y + 0.72 + k * 0.6, z + s * 0.07, 0.15, 0.13, 0.05, 0, 0.9);
        M.ink(0x2a2826, SURF.slab, 0.08); for (let k = 0; k < 3; k++) M.box(x, y + 0.52 + k * 0.6, z + s * 0.08, 0.92, 0.03, 0.08, 0, 1);
      }
    }
    /* the one light: a seam of script by the cistern's door, at the far end */
    band(46.97, -81.4, 46.97, -80.6, y + 0.4, 2.2, [40, -79], SURF.script); glow(46.2, y + 1.5, -81, [1.0, 0.6, 0.25], 0.5);
    frame(42, -82, 45, -82, y, 3.4, [43.5, -79]); M.at(0, 0, 0);
  }
  // ---- the walled-up cell: a thread of script, and what was put away
  {
    band(29.03, -71.5, 29.03, -69, U + 0.4, 1.9, [33, -70], SURF.script); glow(30, U + 1.4, -70.2, [1.0, 0.62, 0.26], 0.45);
    block(35.4, U, -72.4, 0.5, 0.3, 0.7, 0.3, 0.8);
  }
  // ---- the cistern: a walk round a dry basin. Six pillars stand in it to the roof; its seams glow; the light is cold
  {
    const by = U - CIS.deep;
    for (const x of [38.5, 49.5]) for (const z of [-107.5, -101, -94.5]) {
      if (z === -101) continue;   /* the broken walk and the plinth lie between these */
      M.ink(0x56606a, SURF.slab, 0.08).drum(x, by, z, 1.0, 0.85, 0.6, 12, true).drum(x, by + 0.6, z, 0.72, 0.72, -by - 1.2, 12, false).drum(x, -0.6, z, 0.75, 1.05, 0.6, 12, false);
      Z.circle(x, z, 0.8, by - 1, 0);
    }
    /* the seams: lines of the gate's hand across the basin's floor, and one round the foot of its walls */
    M.ink(0x7fb0ff, SURF.script, 0);
    for (const x of [41, 47]) Q([x - 0.09, by + 0.02, -110.6], [x + 0.09, by + 0.02, -110.6], [x + 0.09, by + 0.02, -91.4], [x - 0.09, by + 0.02, -91.4], [x, 0, -101]);
    for (const z of [-104.5, -97.5]) Q([35.4, by + 0.02, z - 0.09], [52.6, by + 0.02, z - 0.09], [52.6, by + 0.02, z + 0.09], [35.4, by + 0.02, z + 0.09], [44, 0, z]);
    for (const [ax, az, bx, bz] of [[35, -111, 53, -111], [35, -91, 47, -91], [35, -111, 35, -91], [53, -111, 53, -93]]) band(ax, az, bx, bz, by + 0.25, 0.14, [44, -101], SURF.script, 0x7fb0ff);
    glow(44, by + 1.2, -106, [0.45, 0.62, 1.0], 1.3); glow(44, by + 1.2, -96, [0.45, 0.62, 1.0], 1.3); glow(44, U + 5.5, -101, [0.5, 0.6, 0.85], 1.5);
    /* the plinth out in it, the broken walk that once reached it, and the steps out of the basin */
    const I = CIS.isle;
    M.ink(0x56606a, SURF.slab, 0.08).box((I[0] + I[1]) / 2, (by + U) / 2, (I[2] + I[3]) / 2, (I[1] - I[0]) / 2, (U - by) / 2, (I[3] - I[2]) / 2, 0, 0.8);
    M.ink(0x56606a, SURF.slab, 0.08).box((35 + CIS.stub) / 2, (by + U) / 2, -101, (CIS.stub - 35) / 2, (U - by) / 2, 1.5, 0, 0.8);
    for (let i = 0; i < 4; i++) M.ink(0x4c545c, SURF.stone, 0.14).box(CIS.stub + 0.5 + i * 0.8 + M.rnd() * 0.3, by + 0.25, -101.6 + M.rnd() * 1.4, 0.3 + M.rnd() * 0.3, 0.25, 0.35, M.rnd() * 3, 0.7);
    for (let i = 0; i < 7; i++) { const x0 = 53 - i * 6 / 7, x1 = 53 - (i + 1) * 6 / 7, y = basinY(x0); M.ink(i % 2 ? 0x4c545c : 0x56606a, SURF.slab, 0.08).box((x0 + x1) / 2, (by + y) / 2, -92, (x0 - x1) / 2, (y - by) / 2, 1, 0, 0.8); }
    for (const [ax, az, bx, bz] of [[32, -88, 42, -88], [45, -88, 56, -88], [56, -88, 56, -114], [56, -114, 32, -114], [32, -114, 32, -103], [32, -100, 32, -88]]) band(ax, az, bx, bz, U + 3.6, 0.5, [44, -101], SURF.etched, 0x2c3238);
    frame(32, -103, 32, -100, U, 3.4, [34, -101.5]); M.at(0, 0, 0);
  }
  // ---- the crypt of the laid: four tombs under gilt lids, two braziers, the way down between them
  {
    const y = U;
    for (const x of [19.4, 26.6]) for (const z of [-95.8, -108.4]) { tomb(x, y, z, 'z', 1.25); M.ink(0xd8c890, SURF.gilt, 0).box(x, y + 1.07, z, 0.5, 0.01, 1.5, 0, 1); }
    brazier(18, y, -112.8); brazier(28, y, -112.8);
    band(17, -92, 29, -92, y + 2.6, 0.6, [23, -100]); band(29, -92, 29, -100, y + 2.6, 0.6, [23, -100]); band(17, -92, 17, -100, y + 2.6, 0.6, [23, -100]);
    frame(21.5, -114, 24.5, -114, y, 3.6, [23, -110]); M.at(0, 0, 0); frame(17, -103, 17, -100, y, 3.4, [20, -101.5]); M.at(0, 0, 0);
  }
  // ---- the vault's door: red light from channels in the floor, and the door's own script
  {
    const y = D;
    for (const x of [18.2, 27.8]) { M.ink(0xff5a20, SURF.ember, 0); Q([x - 0.08, y + 0.015, -133.6], [x + 0.08, y + 0.015, -133.6], [x + 0.08, y + 0.015, -126.4], [x - 0.08, y + 0.015, -126.4], [x, 0, -130]); }
    fire(18.2, y + 0.3, -130, 0.6); glow(27.8, y + 0.4, -130, [1.0, 0.4, 0.16], 0.9);
    band(20.6, -134, 21.3, -134, y + 0.3, 3.4, [23, -130], SURF.script); band(24.7, -134, 25.4, -134, y + 0.3, 3.4, [23, -130], SURF.script);
    M.ink(DARK, SURF.slab, 0.1).box(23, y + 3.6, -133.88, 2.6, 0.3, 0.14, 0, 0.9);
  }
  // ---- the vault: what the gate kept. Gilt on every wall, a dais, two braziers
  {
    const y = D;
    M.ink(0x6a5e48, SURF.slab, 0.08).box(23, y + 0.12, -146.3, 3, 0.12, 1.5, 0, 0.8); Z.floor(23, -146.3, 3, 1.5, 0, y + 0.24);
    for (const [ax, az, bx, bz] of [[16, -148, 30, -148], [16, -148, 16, -136.5], [30, -148, 30, -136.5]]) { band(ax, az, bx, bz, y + 1.1, 0.5, [23, -142], SURF.gilt); band(ax, az, bx, bz, y + 3.6, 0.9, [23, -142], SURF.gilt, 0xc9b070); }
    for (let i = 0; i < 5; i++) band(18.4 + i * 2.3 - 0.3, -148, 18.4 + i * 2.3 + 0.3, -148, y + 1.6, 2.0, [23, -142], SURF.script);
    brazier(17.4, y, -138); brazier(28.6, y, -138);
    for (const x of [19, 27]) { M.ink(0x4a4034, SURF.slab, 0.1).box(x, y + 0.4, -144.2, 0.6, 0.4, 0.6, 0, 0.8); M.ink(0xfff0c8, SURF.gilt, 0).drum(x, y + 0.8, -144.2, 0.32, 0.2, 0.34, 8, true); Z.box(x, -144.2, 0.6, 0.6, 0, y - 1, y + 1.2); }
  }
  // ---- the garth: a court open to the sky. A cloister's columns round it, a well gone dry, moss where the rain comes in
  {
    const c = cell('garth');
    M.ink(0x4f5f44, SURF.plain, 0.12); Q([-40, 0.015, -121], [-22, 0.015, -121], [-22, 0.015, -103], [-40, 0.015, -103], [-31, 5, -112], 0.9, 0.9, 0.9, 0.9);
    M.ink(0x5a6a4c, SURF.plain, 0.14).drum(-31, 0.02, -112, 4.5, 4.5, 0.02, 20, true);
    for (const [x, z] of [[-41.5, -122.5], [-31, -122.5], [-20.5, -122.5], [-41.5, -101.5], [-31, -101.5], [-20.5, -101.5], [-41.5, -116.5], [-41.5, -107.5], [-20.5, -118], [-20.5, -106]]) {
      M.ink(stoneOf(c, 1.1), SURF.stone, 0.1).drum(x, 0, z, 0.8, 0.7, 0.5, 10, true).drum(x, 0.5, z, 0.52, 0.5, 6.5, 10, true).drum(x, 7, z, 0.6, 0.85, 0.5, 10, true);
      Z.circle(x, z, 0.62, -1, 7.5);
    }
    /* the cloister's beam on its columns, round three sides */
    M.ink(stoneOf(c, 0.95), SURF.slab, 0.08).box(-31, 7.8, -122.5, 11.4, 0.3, 0.7, 0, 1).box(-31, 7.8, -101.5, 11.4, 0.3, 0.7, 0, 1).box(-41.5, 7.8, -112, 0.7, 0.3, 10.5, 0, 1);
    M.ink(stoneOf(c, 1.0), SURF.slab, 0.08).drum(-31, 0, -112, 1.5, 1.5, 0.9, 14, false); M.ink(0x08080a, 0, 0).drum(-31, 0.86, -112, 1.25, 1.25, 0.02, 14, true); Z.circle(-31, -112, 1.5, -1, 0.95);
    for (const [h, t] of [[9.5, 0.8], [17, 1.0]]) for (const [ax, az, bx, bz] of [[-45, -126, -17, -126], [-17, -126, -17, -98], [-17, -98, -45, -98], [-45, -98, -45, -126]]) band(ax, az, bx, bz, h, t, [-31, -112]);
    glow(-31, 10, -112, [0.72, 0.8, 0.95], 1.7); glow(-31, 3, -112, [0.6, 0.68, 0.8], 1.2);
    /* the ledge on its west wall, eleven metres up: a lamp burns on it, so that it is seen from the court's floor */
    fire(-46.2, 11 + 1.1, -109.2, 0.6); M.ink(DARK, SURF.slab, 0.1).drum(-46.2, 11, -109.2, 0.2, 0.3, 0.9, 6, true); Z.circle(-46.2, -109.2, 0.3, 10, 12);
    M.ink(stoneOf(c, 1.1), SURF.slab, 0.08).box(-45.4, 10.85, -112, 0.5, 0.15, 4.3, 0, 1);
  }
  // ---- the west stair: a brazier at its foot, a line of script that climbs with it
  {
    brazier(-23.8, 0, -135.2, 0.9);
    M.ink(AMBER, SURF.script, 0); Q([-24.47, 1.4, -139.5], [-24.47, 1.4 + GY, -160], [-24.47, 1.75 + GY, -160], [-24.47, 1.75, -139.5], [-22, 6, -150]);
    glow(-22.5, GY + 2.6, -162, [1.0, 0.62, 0.3], 0.8);
  }
  // ---- the galleries: an arcade of small columns over the nave, a low wall at the feet, and the nave below
  {
    const arcade = (sx, z0, z1, y, rail) => {
      const x = sx * (W + 0.45);
      for (let z = z0 + 1; z < z1 - 0.5; z += 4) { M.ink(0x4a4852, SURF.slab, 0.08).drum(x, y, z, 0.34, 0.26, 0.4, 8, true).drum(x, y + 0.4, z, 0.22, 0.22, 20 - y - 0.9, 8, false).drum(x, 19.5, z, 0.24, 0.4, 0.5, 8, false); Z.circle(x, z, 0.3, y - 1, 20); }
      if (rail) for (const [a, b] of rail) parapet(sx * (W + 0.2), a, sx * (W + 0.2), b, y);
      /* and a bowl of fire on the rail at every other column, so that the gallery is seen from the nave's floor */
      if (rail) for (let z = z0 + 3, n = 0; z < z1 - 0.5; z += 8, n++) { M.ink(DARK, SURF.slab, 0.1).drum(x, y + 1.05, z, 0.16, 0.3, 0.22, 8, false); M.ink(0xff8a30, SURF.ember, 0).drum(x, y + 1.26, z, 0.27, 0.27, 0.02, 8, true); fire(x, y + 1.4, z, 0.5); }
    };
    const S0 = OLDGATE.screen.z - OLDGATE.screen.half, S1 = OLDGATE.screen.z + OLDGATE.screen.half;
    arcade(-1, -164, -146, GY, [[-164, S0], [S1, -146]]); arcade(1, -188, -158, GY, [[-188, S0], [S1, -158]]); arcade(-1, -186, -172, 10, null);
    for (const [sx, z0, z1] of [[-1, -164, -146], [1, -188, -158]]) band(sx * 19, z0, sx * 19, z1, GY + 2.2, 0.6, [sx * 15, (z0 + z1) / 2]);
    brazier(-18.2, GY, -147, 0.8); brazier(18.2, GY, -186.8, 0.8); brazier(18.2, GY, -159, 0.8);
    /* the fallen gallery: its south end broken off, blocks on its floor, a low wall left along half of it */
    for (let i = 0; i < 6; i++) M.ink(new THREE.Color(STONE).multiplyScalar(0.8 + M.rnd() * 0.3).getHex(), SURF.stone, 0.14).box(-18.4 + i * 1.0 + M.rnd() * 0.3, 10 - 0.25, -171.8 + M.rnd() * 0.3, 0.5, 0.3, 0.4, M.rnd() - 0.5, 0.7);
    block(-14.6, 10, -183.6, 0.6, 0.35, 0.8, 0.4, 0.9); parapet(-W - 0.2, -186, -W - 0.2, -179.5, 10, 0.95, 0.9);
    glow(-16, 10 + 2.4, -177, [1.0, 0.7, 0.36], 0.7); M.ink(AMBER, SURF.script, 0); band(-19, -181, -19, -176, 10 + 1.2, 1.6, [-16, -178], SURF.script);
    /* the east stair: script down it, a brazier at its foot */
    M.ink(AMBER, SURF.script, 0); Q([24.47, 1.4 + GY, -168], [24.47, 1.4, -192], [24.47, 1.75, -192], [24.47, 1.75 + GY, -168], [22, 6, -180]);
    brazier(23.8, 0, -195.3, 0.9);
  }
  // ---- the stair up out of the undercroft: a low wall round the slot in the aisle's floor
  {
    parapet(SL.x0 - 0.2, SL.z0, SL.x0 - 0.2, SL.z1 + 1.6, 0); parapet(SL.x0 - 0.2, SL.z0 - 0.2, SL.x1, SL.z0 - 0.2, 0);
    glow(11.6, U + 2.6, -101.5, [1.0, 0.62, 0.3], 0.7);
  }
}

// ---- the screen across the nave: piers of stone with bars between, a gate in its middle, and a walk along its top
function screen(M, out) {
  const Z = Zones.gate, S = OLDGATE.screen, z = S.z, h = S.half, T = S.top, g = S.gate, Q = quadTo(M);
  /* nine piers, and between them bars from a sill to a beam: through them the far nave is seen, and not reached */
  const xs = [-W, -10.1, -7.2, -4.3, -g, g, 4.3, 7.2, 10.1, W];
  for (let i = 0; i < xs.length; i++) { const x = Math.max(-W + 0.5, Math.min(W - 0.5, xs[i])); M.ink(0x3c3a44, SURF.slab, 0.08).box(x, T / 2, z, 0.5, T / 2, h, 0, 0.7); M.ink(AMBER, SURF.script, 0).box(x, 2.25, z, 0.52, 0.2, h + 0.02, 0, 1); }
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], mid = i === 4;
    M.ink(0x34323a, SURF.slab, 0.1).box((a + b) / 2, T - 1.3, z, (b - a) / 2, 1.3, h * 0.8, 0, 1);            /* the beam over each opening */
    if (!mid) { M.ink(0x34323a, SURF.slab, 0.1).box((a + b) / 2, 0.6, z, (b - a) / 2, 0.6, h * 0.8, 0, 0.9); for (let x = a + 0.75; x < b - 0.5; x += 0.5) M.ink(0x1c1b1f, SURF.plain, 0.02).box(x, (1.2 + T - 2.6) / 2, z, 0.05, (T - 3.8) / 2, 0.05, 0.78, 1); }
    else { M.ink(0x34323a, SURF.slab, 0.1).box(0, (4.6 + T - 2.6) / 2, z, g, (T - 2.6 - 4.6) / 2, h * 0.8, 0, 1); M.ink(AMBER, SURF.script, 0); for (const s of [-1, 1]) Q([-g + 0.3, 5.0, z + s * (h * 0.8 + 0.02)], [g - 0.3, 5.0, z + s * (h * 0.8 + 0.02)], [g - 0.3, 5.5, z + s * (h * 0.8 + 0.02)], [-g + 0.3, 5.5, z + s * (h * 0.8 + 0.02)], [0, 5, z + s * 4]); }
  }
  /* a course of script along the beam on both faces, so that the screen is seen for a wall from far down the nave */
  for (const sd of [-1, 1]) { M.ink(AMBER, SURF.script, 0); Q([-W + 1, T - 2.0, z + sd * (h * 0.8 + 0.03)], [W - 1, T - 2.0, z + sd * (h * 0.8 + 0.03)], [W - 1, T - 1.2, z + sd * (h * 0.8 + 0.03)], [-W + 1, T - 1.2, z + sd * (h * 0.8 + 0.03)], [0, T - 1.6, z + sd * 6]); }
  /* its top is walked: a floor twelve metres over the nave's, with a low wall either side */
  M.ink(0x45434c, SURF.slab, 0.06).box(0, T - 0.06, z, W, 0.06, h + 0.25, 0, 1);
  Z.box(-(W + g) / 2, z, (W - g) / 2, h, 0, -1, T - 0.2); Z.box((W + g) / 2, z, (W - g) / 2, h, 0, -1, T - 0.2); Z.box(0, z, g, h, 0, 4.6, T - 0.2);
  Z.floor(0, z, W + 0.4, h + 0.25, 0, T, true);
  for (const s of [-1, 1]) { const pz = z + s * (h + 0.08); M.ink(0x45434c, SURF.slab, 0.08).box(0, T + 0.45, pz, W - 0.3, 0.45, 0.16, 0, 0.9); Z.box(0, pz, W - 0.3, 0.18, 0, T - 0.5, T + 1.0); }
  /* two great braziers before it on the south side, so that it is seen from the nave's middle for what it is */
  for (const sx of [-1, 1]) { const x = sx * 5.6, bz = z + h + 1.5; M.ink(DARK, SURF.slab, 0.1).box(x, 0.9, bz, 0.7, 0.9, 0.7, 0, 0.7).drum(x, 1.8, bz, 0.55, 0.9, 0.6, 8, false); M.ink(0xff8a30, SURF.ember, 0).drum(x, 2.38, bz, 0.8, 0.8, 0.03, 8, true); out.fires.push({ x, y: 2.6, z: bz, r: 1.4, amber: true, zone: 'gate' }); Z.box(x, bz, 0.8, 0.8, 0, -1, 2.4); }
  out.fires.push({ x: -6, y: T + 1.5, z, r: 0.01, amber: true, zone: 'gate', ring: true, color: [1.0, 0.66, 0.34] }, { x: 6, y: T + 1.5, z, r: 0.01, amber: true, zone: 'gate', ring: true, color: [1.0, 0.66, 0.34] });
}

// ---- what closes and opens: the bridge over the fall, the screen's gate, the vault's door
const SHUT = [];
function shutters(group) {
  const Z = Zones.gate, S = OLDGATE.screen, B = OLDGATE.bridge, FL = OLDGATE.flags;
  const part = (name, seed, make) => { const M = new Mesher(seed); M.at(0, 0, 0); make(M); const mesh = M.mesh('gate:' + name); mesh.castShadow = false; group.add(mesh); return mesh; };
  /* the bridge: a slab stood on end at the fall's north lip until it is let down, and then the short way over */
  const up = part('bridge-up', 34461, (M) => { M.ink(0x4a4852, SURF.slab, 0.08).box(B.x, 5.1, F.z0 - 0.45, B.half, 5.1, 0.22, 0, 0.9); M.ink(AMBER, SURF.script, 0).box(B.x, 2.25, F.z0 - 0.45, B.half * 0.7, 0.2, 0.24, 0, 1); for (const s of [-1, 1]) M.ink(0x2c2a30, SURF.slab, 0.1).box(B.x + s * (B.half + 0.35), 1.1, F.z0 - 0.55, 0.3, 1.1, 0.4, 0, 0.8); });
  const down = part('bridge-down', 34462, (M) => { M.ink(0x4a4852, SURF.slab, 0.08).box(B.x, -0.2, (F.z0 + F.z1) / 2, B.half, 0.2, (F.z1 - F.z0) / 2 + 0.3, 0, 1); M.ink(AMBER, SURF.script, 0).box(B.x, 0.012, (F.z0 + F.z1) / 2, 0.3, 0.012, (F.z1 - F.z0) / 2, 0, 1); for (const s of [-1, 1]) M.ink(0x2c2a30, SURF.slab, 0.1).box(B.x + s * (B.half + 0.35), 1.1, F.z0 - 0.55, 0.3, 1.1, 0.4, 0, 0.8); });
  const deck = Z.floor(B.x, (F.z0 + F.z1) / 2, B.half, (F.z1 - F.z0) / 2 + 0.3, 0, -1e9), post = Z.box(B.x, F.z0 - 0.45, B.half, 0.24, 0, -1, 10.2);
  for (const s of [-1, 1]) Z.box(B.x + s * (B.half + 0.35), F.z0 - 0.55, 0.3, 0.4, 0, -1, 2.2);
  SHUT.push({ on: () => !flag(FL.bridge), x: B.x, y: 0, z: F.z0, set(on) { up.visible = on; down.visible = !on; post.dead = !on; deck.y = on ? -1e9 : 0; } });
  /* the screen's gate: bars, and a bar across them on the north side */
  const gate = part('screen-gate', 34463, (M) => { for (let x = -S.gate + 0.2; x < S.gate; x += 0.4) M.ink(0x1c1b1f, SURF.plain, 0.02).box(x, 2.3, S.z, 0.05, 2.3, 0.05, 0.78, 1); for (const y of [0.5, 2.3, 4.1]) M.ink(0x1c1b1f, SURF.plain, 0.02).box(0, y, S.z, S.gate, 0.06, 0.07, 0, 1); M.ink(0x2a2018, SURF.wood, 0.1).box(0, 1.3, S.z - 0.2, S.gate * 0.96, 0.11, 0.08, 0, 0.9); });
  const gbox = Z.box(0, S.z, S.gate, 0.3, 0, -1, 4.6);
  SHUT.push({ on: () => !flag(FL.screen), x: 0, y: 0, z: S.z, set(on) { gate.visible = on; gbox.dead = !on; } });
  /* the vault's door: a slab with the gate's hand on it, and a lock */
  const V = OLDGATE.vaultDoor;
  const door = part('vault-door', 34464, (M) => { M.ink(0x3a3836, SURF.slab, 0.08).box(V.x, D + 1.65, V.z, 1.5, 1.65, 0.3, 0, 0.8); M.ink(AMBER, SURF.script, 0).quad([V.x - 1.0, D + 0.5, V.z + 0.32], [V.x + 1.0, D + 0.5, V.z + 0.32], [V.x + 1.0, D + 2.8, V.z + 0.32], [V.x - 1.0, D + 2.8, V.z + 0.32]); M.ink(0xfff0c8, SURF.gilt, 0).box(V.x + 1.05, D + 1.3, V.z + 0.34, 0.12, 0.16, 0.03, 0, 1); });
  const dbox = Z.box(V.x, V.z, 1.5, 0.3, 0, D - 1, D + 3.4);
  SHUT.push({ on: () => !flag(FL.vault), x: V.x, y: D, z: V.z, set(on) { door.visible = on; dbox.dead = !on; } });
}
/* each stands or is gone as the world's row says; one that goes while you are in here is heard to go */
export function syncOldGate(heard) {
  for (const s of SHUT) { const on = s.on(); if (heard && s.was !== undefined && s.was !== on && G.zone === 'gate') { say('door', _a.set(s.x, s.y, s.z)); G.fx?.dust(_a.set(s.x, s.y + 0.2, s.z), 16); } s.was = on; s.set(on); }
}

/* Built with the nave (world/hall.js calls this with what it is making): the rooms into the hall's own group, their
   fires and what can be done in them into the hall's own lists */
export function buildOldGate(group, out) {
  const M = new Mesher(3446); M.at(0, 0, 0); draw(M, out); screen(M, out);
  const mesh = M.mesh('oldgate'); mesh.castShadow = false; group.add(mesh);
  shutters(group);
  const FL = OLDGATE.flags, S = OLDGATE.screen, V = OLDGATE.vaultDoor;
  /* the bridge is let down from the north side of the fall, where the stair up out of the undercroft comes out */
  out.spots.push({ id: 'gate-bridge', zone: 'gate', x: OLDGATE.bridge.x, z: F.z0 - 1.6, r: 1.9, label: 'Let the bridge down', when: () => !flag(FL.bridge) && G.player.pos.y > -1 /* not from the pit under it */, act: () => { setFlag(FL.bridge); syncOldGate(true); G.emit('save'); } });
  /* the screen's gate, from its two sides: unbarred from the north, and from the south only tried */
  out.spots.push({ id: 'gate-screen', zone: 'gate', x: 0, z: S.z - 1.5, r: 1.7, label: 'Lift the bar', when: () => !flag(FL.screen) && G.player.pos.y < 3 /* not from its top */, act: () => { setFlag(FL.screen); syncOldGate(true); G.emit('save'); } });
  out.spots.push({ id: 'gate-screen-barred', zone: 'gate', x: 0, z: S.z + 1.5, r: 1.7, label: 'Try the gate', when: () => !flag(FL.screen) && G.player.pos.y < 3, act: () => { G.emit('note', 'Barred, from the other side.'); say('deny'); } });
  /* the vault's door is opened on the lock's own page (ui/lock.js), as a locked chest is (game/play.js, `pickLock`) */
  out.spots.push({ id: 'gate-vault-door', zone: 'gate', x: V.x, z: V.z + 1.5, r: 1.7, label: 'Pick the lock', when: () => !flag(FL.vault), act: () => {
    if (!G.Panels) return;
    G.Panels.open('lock', { id: 'door:gate-vault', tier: 2, picks: count('lockpick'), snap() { take('lockpick'); }, done(opened) { if (opened) { setFlag(FL.vault); syncOldGate(true); } G.emit('save'); } });
  } });
  out.light = roomLight();
  G.on('foes', () => syncOldGate(false));
  syncOldGate(false);
}
