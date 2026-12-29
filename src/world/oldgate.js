/* global THREE */
// The Old Gate, inside (Session 3446). Michael, 23 Dec 2026, of the hall this was (one nave, 26 m by 262): "right now
// it is just a single hallway"; then: "consult the concept art, and look at the high elevated bridges and passes in
// those. I want a very massive, cavernous space that is hundreds of feet tall, and require you to climb large
// staircases to access these big overpasses"; and: "treat the main gate ... as the wind gate from here on". So this is
// a gate of wind (canon 9a: "open shafts, sky through the rock"; the Gaoth panel of OG-119 for its scale and its
// grammar, nothing of its detail): one hall, 140 m long, 104 m wide and 112 m from its floor to its roof.
//
// The first 56 m of the nave (world/hall.js) is the passage in, and comes out on a ledge 46 m up the hall's south wall.
// The keeper's ground and the ring are where they were, the last 66 m of the nave: now a chamber high in the north
// wall. Between them the straight line is a viaduct that has fallen, and the way is round (every length a first guess):
//
//   the descent             down the south wall and the west wall to the floor, 46 m in three flights (Michael, of
//                           the first section, which only crossed: "keep the bigger climb, down to the floor then up")
//   the floor               across it between the feet of the piers, past a locked door in the west wall
//   the climb               up the north wall and the east wall to the east tower, 58 m in three flights
//   the great viaduct       west across the whole hall, 58 m, on tall piers
//   the spire               a stair wound round it, 16 m more: 74 m over the floor
//   the hung bridge         north from the spire's head to the tower in the north-west: the highest crossing
//   the west and north stairs  down the two far walls, 26 m, to the apron before the keeper
//
// From the apron a long hung bridge can be let down along the old line to the stub that stands out from the ledge: the
// short way, for next time. Off the way: the east of the floor, which is dark; the vault behind that door; a round shaft open to the sky off the east tower; a plinth on the ledge that only the
// great jump reaches; a broken spur off the east tower whose gap only the wind's sprint clears; a pier out in the hall
// that only a glide reaches. Its names are plain drafts.
//
// The rock is the ground, as in the crypt and the lesser gate: a `cell` is a flat-sided shape on the plan with a
// floor's height and a ceiling's. The hall is one cell. What stands in it and is solid to its foot is a cell too
// (`mass`: the ledge, the towers, the stairs up the walls, which are ramps of the ground and so hold a fight and
// anyone set down on them); what is hung or carried on piers is a floor over the land (collide.js).
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { HALL } from './layout.js';
import { carve } from './gatecarving.js';
import { glowMesher, glowMesh } from './glow.js';   /* what glows with the gate's own magic, in wind's white (Session 3514) */
import { flag, setFlag, count, take } from '../game/state.js';
import { buildGateWind, sway } from './gatewind.js';   /* the wind: its columns' rings, its dust, and how far a cloth leans in a gust (Session 3490) */
import { SECRET_CELLS, SECRET_CHESTS, buildGateSecret } from './gatesecret.js';   /* something hidden (Session 3521): its two cells, its chest, and what stands at it */

const ROCK = 80, TAU = Math.PI * 2;
const W = HALL.w / 2, PX = 8.6, PH = 21, WH = 30, RIDGE = 40;
const FL = -46, TOP = 66;                   // the hall's floor and its roof (the door, the ledge and the ring are at 0)
const CX = 52, ZS = -56, ZN = -196;         // its half width, and its south and north walls
const V1 = 12, V2 = 28, V3 = 26;            // the viaducts; the spire's head; the north-west tower
const ramp = (v, v0, y0, v1, y1) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
export const naveRoof = (x) => { const a = Math.abs(x); return a < PX - 0.9 ? WH + (RIDGE - WH) * (1 - a / PX) - 0.7 : a <= PX + 0.9 ? PH : PH + 2; };

export const OLDGATE = {
  fall: { z0: ZN, z1: ZS },                 // where the nave's floor is gone (world/hall.js reads it): the hall
  floor: FL, top: TOP,
  short: { x: 0, half: 1.6, z0: -172, z1: -92, sag: 5, secs: 3.1 /* how long it takes to run out, by the clock (Session 3534) */ },      // the bridge let down along the old line
  vaultDoor: { x: -53.2, z: -135 },
  flags: { bridge: 'gate_bridge', vault: 'picked:door:gate-vault' },
  /* where the jump-ins stand: [x, z, yaw] */
  shafts: [[0, -92, 7], [-16, -130, 6], [12, -168, 7]],                    // the openings in the roof: [x, z, r]
  at: { ledge: [0, -63, 0], bridge: [-25, -124, 0], floor: [-14, -142, -0.9] },
  /* the main way, for the pictures and for a walker: [x, z] */
  way: [[0, -4], [0, -58], [-14, -60], [-48, -60], [-48, -126], [-38, -136], [-20, -166], [19, -178], [22.5, -192], [46, -192], [48, -150], [48, -112], [45, -103], [36, -103], [-21, -103], [-25, -109], [-33, -109], [-37, -109], [-37, -97], [-25, -97], [-25, -109], [-25, -150], [-48, -156], [-48, -190], [-38, -192], [-14, -192], [0, -190], [0, -205]],
};
const rect = (id, x0, x1, z0, z1, y, top, o = {}) => ({ id, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, top, ...o });
const round = (id, cx, cz, ap, n, y, top, o = {}) => { const r = ap / Math.cos(Math.PI / n), pts = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return { id, pts, y, top, round: { x: cx, z: cz, ap }, ...o }; };
const mass = (id, x0, x1, z0, z1, y, o = {}) => rect(id, x0, x1, z0, z1, y, TOP, { mass: true, lit: 'hall', ...o });
const SP = { x0: -35, x1: -27, z0: -107, z1: -99, w: 4 };    // the spire's core, and the width of the stair round it
/* The passage in (Session 3831): a low bore through the rock that narrows as it goes, and then steps out, ring beyond ring, to the hall's wall. `w` is half its
   width at its foot and `h` its height, at a place; `PASS.top` its roof over a point. Its two niches hold the fires that always stood there, and the room beside it
   is what is left of the nave's east aisle, gone into from the outermost step (one of the mimic's places stands in it: game/mimics.js) */
export const PASS = { mouth: -50.3, w: (z) => ramp(z, -30, 4.6, 0, 5.6), h: (z) => ramp(z, -50.3, 5.6, 0, 8.4), arch: (x, w, h) => 2.4 + (h - 2.4) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / w), 2.5)), 0.55),
  steps: [[8.2, 15.4, -55.6], [7.3, 12.8, -54.2], [6.4, 10.4, -52.9], [5.5, 8, -51.6]], niche: { x: 7.6, z0: -29.4, z1: -26.6, h: 3.6 }, side: { x0: 9.2, x1: 14.6, z0: -54.6, z1: -30, h: 6.2, door: [9.8, 12.4, 2.4] } };
PASS.top = (x, z) => PASS.arch(x, PASS.w(z), PASS.h(z));
const passCells = () => { const N = PASS.niche, D = PASS.side, o = { nave: true, lit: 'pass', name: 'The passage in' };
  return [{ id: 'naveS', pts: [[-4.6, -30], [4.6, -30], [5.6, 0], [-5.6, 0]], y: 0, top: PASS.top, ...o }, rect('passIn', -4.6, 4.6, PASS.mouth, -30, 0, PASS.top, o),
    ...[-1, 1].map((s) => rect('passNiche' + s, Math.min(s * 4, s * N.x), Math.max(s * 4, s * N.x), N.z0, N.z1, 0, N.h, o)),
    ...PASS.steps.map(([w, h, z0], i) => rect('passStep' + i, -w, w, z0, i < 3 ? PASS.steps[i + 1][2] : PASS.mouth, 0, (x) => PASS.arch(x, w, h), o)),
    rect('passMouth', -W, W, ZS, PASS.steps[0][2], 0, PH + 2, o), rect('passDoor', D.door[0], D.door[1], PASS.steps[0][2], D.z0, 0, D.door[2], o), rect('passSide', D.x0, D.x1, D.z0, D.z1, 0, D.h, o)]; };
// ---- the cells, the first that holds a point being the one it is in: so the hall itself is last
export const CELLS = [
  ...passCells(),
  rect('naveN', -W, W, -HALL.len, ZN, 0, naveRoof, { nave: true, lit: 'keep', name: 'The keeper’s ground' }),
  rect('cellar', 57, 71, -89, -71, 0, naveRoof, { nave: true, aside: true }),   /* the mimic's (actors/mimic.js) */
  mass('perch', -16, -10, -70, -64, 7.5, { name: 'The plinth' }),
  mass('ledge', -16, 16, -70, ZS, 0, { name: 'The ledge' }),
  mass('towerE', 38, CX, -110, -96, V1, { name: 'The east tower' }),
  mass('spur', 43, 49, -96, -90, V1),
  mass('islet', 43, 49, -83.8, -76, V1, { name: 'The spur' }),
  /* the climb: from the floor up the north wall and then the east wall to the east tower, 58 m in three flights */
  mass('climbA', 22, 44, ZN, -188, (x) => ramp(x, 22, FL, 44, -31), { steps: { along: 'x', from: 22, to: 44, n: 44 }, name: 'The climb' }),
  mass('landNE', 44, CX, ZN, -186, -31),
  mass('climbB', 44, CX, -186, -154, (x, z) => ramp(z, -186, -31, -154, -10), { steps: { along: 'z', from: -186, to: -154, n: 60 } }),
  mass('landE', 44, CX, -154, -148, -10),
  mass('climbC', 44, CX, -148, -116, (x, z) => ramp(z, -148, -10, -116, V1), { steps: { along: 'z', from: -148, to: -116, n: 62 } }),
  mass('headE', 44, CX, -116, -110, V1),
  mass('spire', -44, -20, -116, -92, V1, { name: 'The spire' }),
  mass('towerNW', -52, -22, -160, -146, V3, { name: 'The north-west tower' }),
  mass('stairW', -52, -44, -188, -160, (x, z) => ramp(z, -160, V3, -188, 12), { steps: { along: 'z', from: -160, to: -188, n: 40 }, name: 'The west stair' }),
  mass('landNW', -52, -40, ZN, -188, 12),
  mass('stairN', -40, -16, ZN, -188, (x) => ramp(x, -40, 12, -16, 0), { steps: { along: 'x', from: -40, to: -16, n: 34 }, name: 'The north stair' }),
  mass('apron', -16, 16, ZN, -172, 0, { name: 'The apron' }),
  mass('pier', 14, 24, -150, -140, 10, { name: 'The lone pier' }),
  /* the descent: from the ledge down the south wall and then the west wall to the floor, 46 m in three flights */
  mass('downA', -44, -16, -64, ZS, (x) => ramp(x, -16, 0, -44, -16), { steps: { along: 'x', from: -16, to: -44, n: 46 }, name: 'The descent' }),
  mass('landSW', -CX, -44, -68, ZS, -16),
  mass('downB', -CX, -44, -92, -68, (x, z) => ramp(z, -68, -16, -92, -30), { steps: { along: 'z', from: -68, to: -92, n: 40 } }),
  mass('landW', -CX, -44, -98, -92, -30),
  mass('downC', -CX, -44, -124, -98, (x, z) => ramp(z, -98, -30, -124, FL), { steps: { along: 'z', from: -98, to: -124, n: 46 } }),
  rect('toWell', CX, 56 /* (56.2 until Session 3534: 0.2 m past the shaft's own edge, so neither wall was cut where they meet and the passage showed a wall across a way that was open) */, -105, -101, V1, V1 + 3.6, { lit: 'well', hex: 0x5a6068 }),
  round('well', 65, -103, 9, 12, V1, 64, { lit: 'well', sky: true, hex: 0x6f7780, sh: [0.6, 1.25], name: 'The wind shaft' }),
  rect('toVault', -54.5, -CX, -136.5, -133.5, FL, FL + 3.4, { lit: 'vault', hex: 0x5a4438 }),
  rect('vault', -68, -54.5, -142, -128, FL, FL + 6, { lit: 'vault', hex: 0x8a7a58, sh: [1.1, 0.6], name: 'The vault' }),
  ...SECRET_CELLS,   /* (world/gatesecret.js: outside the hall's plan, in its south wall) */
  rect('hall', -CX, CX, ZN, ZS, FL, TOP, { lit: 'hall', hex: 0x565c68, sh: [0.34, 1.0], name: 'The hall' }),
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
export const gateRoom = (x, z) => { const c = cellAt(x, z); return c ? c.id : null; };
/* the ceiling over a place, as it is drawn: the camera's arm and a body going up stop under it */
export function gateRoof(x, z) {
  const c = cellAt(x, z); if (!c) return 1e9;
  if (c.nave && !c.id.startsWith('pass') && c.id !== 'naveS') return c.aside || Math.abs(x) <= W ? naveRoof(x) : 0;
  return topOf(c, x, z);
}
/* the zone has had a flat floor and four walls since the first day; from here its rock is its ground */
{ const Z = Zones.gate; Z.ground = gateGround; Z.roof = gateRoof; Z.land = true; Z.solid = ROCK; }

/* what world/hall.js leaves out of the nave as it draws it: the bays where the hall is (each 14 m, from the door) */
export const inHall = (i) => i >= 4 && i < 14;
export const FLOOR_HOLES = [], wallHoles = () => [], noTomb = () => false;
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

// ---- who is in here, and what is to be found
/* The dead that walk and the Wraiths of the way through are the nave's own, each where the new way passes
   (actors/foes.js). These are off it: three of the dead and a Wraith on the east of the hall's floor, where the way across it does not go, and a Wraith in the wind
   shaft. Only the gate's own kinds; none is `unique` */
export const GATE_FOES = [
  { id: 'gate:floor:0', kind: 'dead', zone: 'gate', x: 22, z: -73.5, y: FL, yaw: 2.6 },   /* beside the third (Session 3529) */
  { id: 'gate:floor:1', kind: 'dead', zone: 'gate', x: 30, z: -124, y: FL, yaw: 0.6 },
  { id: 'gate:floor:2', kind: 'dead', zone: 'gate', x: 26, z: -70, y: FL, yaw: -1.2 },
  { id: 'gate:floor:3', kind: 'wraith', zone: 'gate', x: 24, z: -117.5, y: FL, yaw: Math.PI / 2 },   /* behind the second (Session 3529) */
  { id: 'gate:well:0', kind: 'wraith', zone: 'gate', x: 66, z: -103, y: V1, yaw: Math.PI / 2 },
  /* three of the dead who stand with one of the way's own (Session 3529; `GATE_MATES`): on the descent's first landing, on the floor before the Wraith, on the climb's first landing */
  { id: 'gate:way:0', kind: 'dead', zone: 'gate', x: -48, z: -58, y: -16, yaw: Math.PI + 0.5 },
  { id: 'gate:way:1', kind: 'dead', zone: 'gate', x: 7, z: -155.5, y: FL, yaw: Math.PI - 0.4 },
  { id: 'gate:way:2', kind: 'dead', zone: 'gate', x: 49.5, z: -188, y: -31, yaw: Math.PI + 0.5 },
];
/* who stands with whom: a jump-in that puts one of the way's dead down puts down the one beside it (game/jumps.js) */
export const GATE_MATES = { 'hall:2': 'gate:way:0', 'hall:3': 'gate:way:1', 'hall:4': 'gate:way:2' };
/* filled by game/loot.js from each one's id, the gate's tier and its `reach` */
export const GATE_CHESTS = [
  { id: 'gate-behind', zone: 'gate', small: true, x: -42.6, z: -104, yaw: -Math.PI / 2, reach: 1 },  // for looking: behind the spire, where the way never goes
  { id: 'gate-floor', zone: 'gate', x: 36, z: -59, yaw: 0, reach: 2 },                               // on the hall's floor, in its far corner
  { id: 'gate-perch', zone: 'gate', x: -13, z: -67.4, yaw: 0, reach: 2 },                            // for the great jump: the plinth on the ledge
  { id: 'gate-pier', zone: 'gate', x: 21.5, z: -145, yaw: Math.PI / 2, reach: 2 },                   // for the glide: the lone pier
  ...SECRET_CHESTS,                                                                                  // for the one who reads the wind (world/gatesecret.js)
  { id: 'gate-spur', zone: 'gate', x: 46, z: -78.2, yaw: 0, reach: 3 },                       // for the wind's sprint: beyond the spur's gap, which only a power crosses (reach 2 until Session 3884): a steel wand
  { id: 'gate-vault', zone: 'gate', x: -65.5, z: -135, yaw: -Math.PI / 2, reach: 3 },                  // behind the lock
  { id: 'gate-well', zone: 'gate', small: true, x: 71.5, z: -103, yaw: Math.PI / 2, reach: 1 },      // the wind shaft
];

// ---- the light of each place. The zone has one light (render/sky.js reads it each frame); here it is the passage's
// and the keeper's (the nave's, as it was), the hall's, the shaft's and the vault's, eased from one toward another
const BASE = { amb: [0.34, 0.36, 0.5], ambI: 0.86, gnd: [0.1, 0.07, 0.05], fog: [0.016, 0.014, 0.022], fogD: 0.0088, fogY: 0, fogB: 0.0001 /* (where a room's fog is thickest, and how fast it thins with height: none, but in the hall) */, key: [1.0, 0.62, 0.3], keyI: 1.05, rim: [0.2, 0.17, 0.24] };
const LIT = {
  /* the hall's haze is one fog (Session 3528; Michael, 24 Dec 2026: "there are sheets of haze though that look a bit odd / I
     don't like them. Maybe just a general fog that's not too limiting would be good in here"). It was pale and thick
     (0.42, 0.52, 0.65 at 0.0046) with cones of lit air down the shafts and broad veils of dust laid over it; it is
     darker and thinner, thickest at the floor and thinning with height in the fog's own sum (`fogY`, `fogB`), so no
     layer has an edge: across the hall's 140 m it takes about a third of what is seen from the floor and a quarter
     from the bridges */
  hall: { amb: [0.44, 0.52, 0.68], ambI: 1.05, gnd: [0.2, 0.17, 0.15], fog: [0.27, 0.33, 0.42], fogD: 0.0032, fogY: -46, fogB: 0.006, key: [0.9, 0.95, 1.0], keyI: 2.1, rim: [0.4, 0.46, 0.56] },
  pass: { amb: [0.36, 0.4, 0.5], ambI: 0.95, fog: [0.02, 0.024, 0.032], fogD: 0.006, key: [0.82, 0.9, 1.0], keyI: 1.3, rim: [0.24, 0.27, 0.34] },   /* the day that comes in behind you, and no warmth but its two fires' (Session 3831) */
  keep: { amb: [0.34, 0.38, 0.5], ambI: 0.95, fog: [0.02, 0.024, 0.034], fogD: 0.006, key: [0.84, 0.91, 1.0], keyI: 1.7, rim: [0.3, 0.34, 0.44] },   /* the keeper's: day from one opening over him, and his four fires (Session 3831) */
  well: { amb: [0.56, 0.66, 0.82], ambI: 1.9, gnd: [0.2, 0.24, 0.26], fog: [0.07, 0.09, 0.12], fogD: 0.004, key: [0.84, 0.92, 1.0], keyI: 1.6, rim: [0.4, 0.46, 0.6] },
  vault: { amb: [0.66, 0.56, 0.34], ambI: 1.6, gnd: [0.3, 0.22, 0.1], fog: [0.03, 0.022, 0.01], fogD: 0.004, key: [1.0, 0.8, 0.46], keyI: 1.3 },
};
let AIR = null;   /* what moves in the hall's air, turned as the light is read (once a frame) */
function roomLight() {
  const now = {}, L = { dir: new THREE.Vector3(0.22, 0.9, 0.38).normalize(), fogY: 0 }; let last = null, away = false, lastT = -1;
  for (const k in BASE) now[k] = Array.isArray(BASE[k]) ? [...BASE[k]] : BASE[k];
  const tick = () => {
    if (G.t === lastT) return; const dt = lastT < 0 || G.t < lastT ? 9 : Math.min(9, G.t - lastT); lastT = G.t; if (AIR) AIR(G.t);
    const p = G.seenFrom /* a scene that looks at the hall from elsewhere in it (game/sealmoment.js; Session 3913) */ || (G.player && G.player.pos), c = p && G.zone === 'gate' ? cellAt(p.x, p.z) : null, id = (c && c.lit) || 'nave', T = LIT[id] || {}, k = last === null || dt >= 9 || !!G.seenFrom !== away ? 1 : 1 - Math.exp(-dt * 2.2); last = id; away = !!G.seenFrom;
    for (const n in BASE) { const to = T[n] !== undefined ? T[n] : BASE[n]; if (Array.isArray(to)) for (let i = 0; i < 3; i++) now[n][i] += (to[i] - now[n][i]) * k; else now[n] += (to - now[n]) * k; }
    if (G.gateAwake && id === 'hall') { now.amb[0] = Math.min(now.amb[0], T.amb[0]) + 0.05; now.amb[2] = Math.min(now.amb[2], T.amb[2]) - 0.04; }   /* the hall awake: its air a little warmer (world/gateawake.js) */
  };
  for (const n in BASE) Object.defineProperty(L, n, { enumerable: true, get() { tick(); return now[n]; } });
  return L;
}

// ---- drawing it
/* What the hall is built of is here: its rock, its floors and flights, what is solid and where the fires are. How it is cut (its balustrades, its
   piers, its vault, its windows, the gate's writing) is world/gateornate.js's, a file of its own that comes after the start and is drawn the
   first time anyone goes in (`raise`, below; Session 3831). It draws from these, which are filled as the hall is built: */
export const CARVED = { rails: [], apron: [] /* the platform's own railing, a length at a time: what the Leviathan's wind can take (world/gateapron.js; Session 4003) */, piers: [], newels: [], lamps: [], arches: [[25, 38], [10.5, 22], [-4.1, 7.5], [-20, -7.1]],
  spires: [[-12, -132, 54], [31, -166, 60], [-34, -80, 48], [22, -84, 57], [-30, -182, 40]],                       // floor to near the roof, and carry nothing
  thin: [[-4, -150, 62], [12, -124, 64], [-22, -70, 58], [34, -136, 63], [8, -178, 52], [-40, -132, 60], [30, -90, 64]],   // and slender ones
  ribs: [],                                                                                                     // the ribs up the walls: [x, z, the way it looks: 'x' or 'z', which way]
  core: SP };
let ORNATE = null;
export const ornateWith = (fn) => { ORNATE = fn; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
const STONE = 0x45434c, DARK = 0x2c2a30;
// a face whose lit side looks toward the point p, whatever order its corners came in (as the hall's)
const quadTo = (M) => function Q(a, b, c, d, p, ka = 1, kb = 1, kc = 1, kd = 1) {
  /* a face that comes to a point at its first corner (the wall beside a stair, which has no height at the stair's head)
     is begun from its next: the mesh takes a face's normal from its first corner, and a normal of nothing draws black */
  if (Math.abs(a[0] - d[0]) + Math.abs(a[1] - d[1]) + Math.abs(a[2] - d[2]) < 1e-6 && Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) + Math.abs(b[2] - c[2]) > 1e-6) return Q(b, c, d, a, p, kb, kc, kd, ka);
  _n.subVectors(_a.fromArray(b), _b.fromArray(a)).cross(_a.fromArray(d).sub(_b));
  if (_n.dot(_a.fromArray(p).sub(_b)) < 0) M.quad(a, d, c, b, ka, kd, kc, kb); else M.quad(a, b, c, d, ka, kb, kc, kd);
};
const stoneOf = (c, k = 1) => new THREE.Color(c.hex || STONE).multiplyScalar(k * (c.tone || 1)).getHex();
function* draw(M, out) {
  const Q = quadTo(M);
  /* a wall's face from (ax, az) to (bx, bz), between two heights at each end, seen from the cell's middle. A tall one is
     laid in courses so that its shade runs from the floor's light up into the dark */
  const face = (c, ax, az, bx, bz, a0, b0, a1, b1, k0 = 0.92, k1 = 0.34) => {
    if (a1 - a0 < 0.01 && b1 - b0 < 0.01) return;
    const p = [c.mid[0], (a0 + a1) / 2, c.mid[1]], n = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0) / 9));
    for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, L = (lo, hi, t) => lo + (hi - lo) * t, ku = L(k0, k1, Math.sqrt(u)), kv = L(k0, k1, Math.sqrt(v));
      Q([ax, L(a0, a1, u), az], [bx, L(b0, b1, u), bz], [bx, L(b0, b1, v), bz], [ax, L(a0, a1, v), az], p, ku, ku, kv, kv); }
  };
  /* a flight of steps drawn over a slope of the ground */
  const steps = (c) => {
    if (c.steps) {
      const s = c.steps, b = c.box, zdir = s.along === 'z';
      for (let i = 0; i < s.n; i++) {
        const u0 = s.from + (s.to - s.from) * i / s.n, u1 = s.from + (s.to - s.from) * (i + 1) / s.n, um = (u0 + u1) / 2, hu = Math.abs(u1 - u0) / 2;
        const ya = zdir ? yOf(c, 0, u0) : yOf(c, u0, 0), yb = zdir ? yOf(c, 0, u1) : yOf(c, u1, 0), y = Math.max(ya, yb);
        M.ink(stoneOf(c, i % 2 ? 0.8 : 1), SURF.slab, 0.08);
        if (zdir) M.box((b[0] + b[1]) / 2, y - 0.5, um, (b[1] - b[0]) / 2, 0.5, hu, 0, 0.7); else M.box(um, y - 0.5, (b[2] + b[3]) / 2, hu, 0.5, (b[3] - b[2]) / 2, 0, 0.7);
      }
    }
  };
  /* a mass: what stands in the hall solid to its foot. Its sides from the hall's floor to its own, darker toward the
     floor, and its top */
  const solid = (c) => {
    const [x0, x1, z0, z1] = c.box, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4], nx = (p[0] + q[0]) / 2 - mx, nz = (p[1] + q[1]) / 2 - mz;
      if ((nx && Math.abs((p[0] + q[0]) / 2) >= CX - 0.01) || (nz && ((p[1] + q[1]) / 2 >= ZS - 0.01 || (p[1] + q[1]) / 2 <= ZN + 0.01))) continue;   /* a side against the hall's wall */
      M.ink(stoneOf(c), SURF.stone, 0.12); face({ mid: [mx + nx * 9, mz + nz * 9] }, p[0], p[1], q[0], q[1], FL, FL, yOf(c, ...p), yOf(c, ...q), 0.3, 0.95); }
    M.ink(stoneOf(c, 0.95), SURF.slab, 0.08);
    Q([x0, yOf(c, x0, z0), z0], [x1, yOf(c, x1, z0), z0], [x1, yOf(c, x1, z1), z1], [x0, yOf(c, x0, z1), z1], [mx, 200, mz]);
  };
  for (const c of CELLS) { yield;
    if (c.nave) continue;
    if (c.mass) { solid(c); steps(c); continue; }
    const P = c.pts, n = P.length, [mx, mz] = c.mid, my = yOf(c, mx, mz), mt = topOf(c, mx, mz);
    // the floor, and the ceiling (a dome's rises to its crown; a court's is the sky; a hole in the nave's floor has the nave's)
    M.ink(stoneOf(c, 0.95), SURF.slab, 0.08);
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, my, mz], [p[0], yOf(c, p[0], p[1]), p[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [mx, my + 5, mz], 0.95, 0.85, 0.85, 0.85); }
    if (!c.open && c.id !== 'hall' /* (its vault is world/gateornate.js's) */) {
      if (c.sky) M.ink(0xffffff, SURF.pane, 0); else M.ink(stoneOf(c, 0.6), SURF.slab, 0.1);
      const apex = mt + (c.dome || 0), kc = c.sky ? 1 : c.dome ? 0.62 : 0.4;
      for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, apex, mz], [p[0], topOf(c, p[0], p[1]), p[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [mx, my, mz], kc * (c.dome ? 0.5 : 1), kc, kc, kc); }
    }
    // its sides: wall where nothing adjoins, and where a cell does, the riser up to its floor and the lintel down to its ceiling
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez), ux = ex / el, uz = ez / el, cuts = [];
      for (const o of CELLS) {
        if (o === c || o.mass) continue; const b = o.box; if (Math.max(p[0], q[0]) < b[0] - 0.01 || Math.min(p[0], q[0]) > b[1] + 0.01 || Math.max(p[1], q[1]) < b[2] - 0.01 || Math.min(p[1], q[1]) > b[3] + 0.01) continue;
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
    steps(c);
  }
  yield; yield* dress(M, out, Q);
}

/* What stands in the rooms. Everything here that a body can touch is made solid as it is drawn */

let WG = null;   /* the glow's mesher while the hall is being drawn */
/* What stands in the hall. Everything here that a body can touch is made solid as it is drawn */
function* dress(M, out, Q) {
  const Z = Zones.gate;
  const lit = (k = 1.5) => { WG.m.copy(M.m); return WG.glow(k, true); };   /* the gates' writing, lit: drawn into the glow's own mesh, where the hall's is being drawn (world/glow.js) */   /* (what the carving is cut on, marked as it is drawn: world/gatecarving.js) */
  const fire = (x, y, z, r = 1.2) => {
    M.ink(DARK, SURF.slab, 0.1).drum(x, y, z, 0.3, 0.2, 1.15, 6, false).drum(x, y + 1.15, z, 0.36, 0.6, 0.36, 8, false);
    M.ink(0xff8a30, SURF.ember, 0).drum(x, y + 1.5, z, 0.54, 0.54, 0.02, 8, true);
    out.fires.push({ x, y: y + 1.7, z, r, amber: true, zone: 'gate' }); Z.circle(x, z, 0.55, y - 1, y + 1.6);
  };
  /* a lamp on a post: a small light, drawn only, that marks the way across the hall */
  const lamp = (x, y, z) => { CARVED.lamps.push([x, y, z]); };
  /* a low wall along an edge, from a to b (along x or along z), its top following the heights given: broken into
     lengths, each solid only about its own height, so that one below or above it walks free */
  const rail = (ax, az, bx, bz, y0, y1 = y0, draw = true, own = null) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (y1 === y0 ? 3 : 1.1))), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    if (own) CARVED.apron.push({ ax, az, bx, bz, parts: own }); else if (draw) CARVED.rails.push([ax, az, bx, bz, y0, y1]);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, y = Math.max(y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n), h = len / n / 2;
      const hx = alongX ? h : 0.2, hz = alongX ? 0.2 : h, dy = Math.abs(y1 - y0) / n;
      const box = Z.box(x, z, hx, hz, 0, y - dy - 1.5, y + 1.0); if (own) { own.push({ x, z, box, lamp: len >= 5 && i % 3 === 1 }); continue; }
      if (draw && y1 !== y0 && i % 6 === 3) { lamp(x, y + 2.1, z); CARVED.newels.push([x, y, z]); }   /* a newel every six or seven metres of a flight, a lamp on it */
      if (draw && y1 === y0 && len >= 5) { if (i % 3 === 1) lamp(x, y + 1.5, z); }   /* a post to each length of a level wall, a lamp on every third */
    }
  };
  /* a deck carried over the hall, and a pier under one: tall, with a column of script up two faces and a head that
     spreads to carry the deck along `ax` */
  const deck = (x0, x1, z0, z1, y, high = false) => { M.ink(STONE, SURF.slab, 0.08).box((x0 + x1) / 2, y - 0.7, (z0 + z1) / 2, (x1 - x0) / 2, 0.7, (z1 - z0) / 2, 0, 0.75); return Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y, high); };
  const pier = (x, z, hx, hz, y1, ax) => {
    CARVED.piers.push([x, z, hx, hz, y1]);
    Z.box(x, z, hx, hz, 0, FL - 1, y1);
    if (y1 - FL > 20) {
      const yb = FL + (y1 - FL) * 0.62;
      Z.box(x, z, hx + 0.55, hz + 0.55, 0, FL - 1, yb); Z.box(x, z, hx + 0.9, hz + 0.9, 0, FL - 1, FL + 2.4);   /* the buttresses and the base are stone too */
    }
  };
  /* a pointed arch along x from a to b under a deck whose underside is at `yu`, two ribs of it with the wall over them
     filled to the deck: what the panel's bridges ride on */
  const arch = (a, b, z0, z1, yu) => {
    const sp = b - a, n = 9, ys = yu - 0.55 - sp * 0.866, P = [];
    for (let k = 0; k <= n; k++) { const t = Math.PI - k / n * Math.PI / 3; P.push([b + Math.cos(t) * sp, ys + Math.sin(t) * sp]); }
    for (let k = n - 1; k >= 0; k--) { const t = k / n * Math.PI / 3; P.push([a + Math.cos(t) * sp, ys + Math.sin(t) * sp]); }
    for (let k = 0; k + 1 < P.length; k++) {
      const [x0, y0] = P[k], [x1, y1] = P[k + 1], L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0), mx = (x0 + x1) / 2, top = Math.max(y0, y1);
      for (const z of [z0 + 0.7, z1 - 0.7]) { M.m.makeRotationZ(an).setPosition(mx, (y0 + y1) / 2, z); M.ink(0x565b66, SURF.stone, 0.08).box(0, 0, 0, L / 2 * 1.06, 0.5, 0.7, 0, 0.8); }
      M.at(0, 0, 0);
      if (yu - top > 0.3) for (const z of [z0 + 0.7, z1 - 0.7]) M.ink(DARK, SURF.stone, 0.1).box(mx, (top + yu) / 2, z, Math.abs(x1 - x0) / 2 + 0.02, (yu - top) / 2, 0.45, 0, 0.6);
      if (yu - Math.min(y0, y1) > 0.3) Z.box(mx, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + 0.02, (z1 - z0) / 2, 0, Math.min(y0, y1) - 0.5, yu);   /* the wall over the arch is solid from the arch's own stone up, across the deck's whole width; the opening is left open */
    }
    M.at(0, 0, 0);
  };

  // ---- the hall's own walls and roof: ribs up the walls, a course of script round them, three shafts open to the sky
  yield; for (let z = ZS - 10; z > ZN + 4; z -= 12.5) for (const sx of [-1, 1]) {
    if ((sx > 0 && z < -98 && z > -108) || (sx < 0 && z < -130 && z > -140)) continue;
    CARVED.ribs.push([sx * CX, z, 'x', -sx]); Z.box(sx * (CX - 0.7), z, 0.9, 1.5, 0, FL - 1, TOP);   /* (each rib is solid as drawn since Session 3679: a gargoyle's plinth stood half in one, and anybody walked through them) */
  }
  yield; for (let x = -CX + 9; x < CX - 4; x += 12.5) for (const [z, s] of [[ZS, -1], [ZN, 1]]) {
    if (Math.abs(x) < 17) continue;
    CARVED.ribs.push([x, z, 'z', s]); Z.box(x, z + s * 0.7, 1.5, 0.9, 0, FL - 1, TOP);
  }
    
  /* spires that carry nothing: the hall's own teeth, floor to near the roof */
  yield; for (const [x, z, h] of CARVED.spires) {
    const y1 = FL + (h - FL) * 0.45, y2 = FL + (h - FL) * 0.8;
    Z.circle(x, z, 3.6, FL - 1, y1); Z.circle(x, z, 2.7, y1, y2); Z.circle(x, z, 1.7, y2, h);
    for (let k = 0; k < 4; k++) { const a = 0.3 + Math.PI / 4 + k * Math.PI / 2, bx = x + Math.sin(a) * 4.7, bz = z + Math.cos(a) * 4.7; Z.box(bx, bz, 0.7, 0.7, 0.3, FL - 1, y1 - 4); Z.circle(bx, bz, 0.5, y1 - 4, y1 - 1.8); }
    Z.circle(x, z, 1.25, h, h + 3); Z.circle(x, z, 0.6, h + 3, h + 6.5); Z.floor(x, z, 1.5, 1.5, 0.3, h, true);   /* and one who comes down on its very point stands on the spire's shoulder, not inside it */
  }
  /* and slender ones, and slots high in the walls with the sky behind them */
  yield; for (const [x, z, h] of CARVED.thin) Z.circle(x, z, 1.2, FL - 1, h);
  yield; { const rose = (cx, cy, R, spokes) => {
      M.ink(0xffffff, SURF.pane, 0);
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; Q([cx, cy, ZN + 0.05], [cx + Math.cos(a) * R, cy + Math.sin(a) * R, ZN + 0.05], [cx + Math.cos(b) * R, cy + Math.sin(b) * R, ZN + 0.05], [cx + Math.cos(b) * R, cy + Math.sin(b) * R, ZN + 0.05], [cx, cy, -120]); }
      for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU; M.m.makeRotationZ(a + Math.PI / 2).setPosition(cx + Math.cos(a) * R, cy + Math.sin(a) * R, ZN + 0.5); M.ink(0x4a4f5a, SURF.stone, 0.08).box(0, 0, 0, R * Math.tan(Math.PI / 24) * 1.1, 0.7, 0.5, 0, 0.8); }
      if (spokes) { for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; M.m.makeRotationZ(a).setPosition(cx + Math.cos(a) * R / 2, cy + Math.sin(a) * R / 2, ZN + 0.4); M.ink(0x4a4f5a, SURF.stone, 0.08).box(0, 0, 0, R / 2, 0.3, 0.35, 0, 0.8); }
        for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, r = R * 0.45; M.m.makeRotationZ(a + Math.PI / 2).setPosition(cx + Math.cos(a) * r, cy + Math.sin(a) * r, ZN + 0.4); M.ink(0x4a4f5a, SURF.stone, 0.08).box(0, 0, 0, r * Math.tan(Math.PI / 16) * 1.1, 0.3, 0.35, 0, 0.8); } }
      M.at(0, 0, 0);
    };
    rose(34, 34, 15.5, 0); rose(0, 38, 11, 12); rose(-34, 30, 7, 8); }
  M.at(0, 0, 0);

  // ---- the ledge, the plinth on it, and the stub of the old way
  yield; rail(-16, -70, -10.5, -70, 0); rail(-7.5, -70, -6, -70, 0); rail(6, -70, 16, -70, 0); rail(16, -70, 16, -62, 0);
  fire(-12.4, 0, -67.6); fire(12.4, 0, -67.5); rail(16, -62, 16, ZS, 0);
  
  /* (the stub is 12 m wide: one of the dead stands on the ledge, and what comes at it from the north needs the room) */
  yield; deck(-6, 6, -92, -70, 0); pier(0, -81, 4.5, 1.6, -1.4, 'z'); pier(0, -90.4, 4.5, 1.6, -1.4, 'z');
  yield; rail(-6, -70, -6, -86, 0); rail(6, -70, 6, -80, 0); rail(6, -84, 6, -92, 0); rail(-6, -92, -1.9, -92, 0); rail(1.9, -92, 6, -92, 0);
  // ---- the east tower, where the climb comes up and the great viaduct sets out
  yield; rail(38, -96, 43, -96, V1); rail(49, -96, CX, -96, V1); rail(38, -99, 38, -96, V1); rail(38, -110, 38, -107, V1); rail(38, -110, 44, -110, V1);
  fire(50.2, V1, -98); fire(39.6, V1, -108.4);
  /* the way into the wind shaft: a frame of script round it */
  
  // ---- the great viaduct
  yield; deck(-20, 38, -107, -99, V1); for (const x of [23.5, 9, -5.6]) pier(x, -103, 1.5, 3.4, V1 - 1.4, 'x');
  yield; for (const [a, b] of [[25, 38], [10.5, 22], [-4.1, 7.5], [-20, -7.1]]) arch(a, b, -107, -99, V1 - 1.4);
  yield; for (const z of [-107, -99]) { rail(-20, z, z < -100 ? 2 : -9, z, V1); rail(z < -100 ? 5 : -6, z, 38, z, V1); }
  // ---- the spire: its base, the core that goes on up, and the stair wound round it
  yield; {
    const s = SP, w = s.w, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, top = 60;
    Z.box(cx, cz, 4, 4, 0, V1 - 1, top);
    
    /* four flights, each 8 m long and 4 m up, and a landing at each corner; the first leaves the base's north-east corner */
    const flight = (x0, x1, z0, z1, ya, yb, along, dir) => {
      const hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = along === 'x' ? hx : hz;
      Z.floor(mx, mz, hx, hz, 0, (lx, lz) => ya + (yb - ya) * ((along === 'x' ? lx : lz) * dir + L) / (2 * L));   /* (not `high`: a floor that is one holds only a body within a tenth of a metre of it, and a runner on a stair rises more than that in a step) */
      for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, y = ya + (yb - ya) * (i + 1) / 12, v = (u * 2 - 1) * L * dir; M.ink(i % 2 ? STONE : 0x4d4b55, SURF.slab, 0.08).box(along === 'x' ? mx + v : mx, y - 0.45, along === 'z' ? mz + v : mz, along === 'x' ? L / 12 : hx, 0.45, along === 'z' ? L / 12 : hz, 0, 0.7); }
    };
    const land = (x0, x1, z0, z1, y) => { M.ink(STONE, SURF.slab, 0.08).box((x0 + x1) / 2, y - 0.4, (z0 + z1) / 2, (x1 - x0) / 2, 0.4, (z1 - z0) / 2, 0, 0.7); Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y); };
    const xo = s.x0 - w, xi = s.x1 + w, zn = s.z0 - w, zs = s.z1 + w;
    flight(s.x0, s.x1, zn, s.z0, V1, 16, 'x', -1); rail(s.x1, zn, s.x0, zn, V1, 16);
    land(xo, s.x0, zn, s.z0, 16); rail(s.x0, zn, xo, zn, 16); rail(xo, zn, xo, s.z0, 16);
    flight(xo, s.x0, s.z0, s.z1, 16, 20, 'z', 1); rail(xo, s.z0, xo, s.z1, 16, 20);
    land(xo, s.x0, s.z1, zs, 20); rail(xo, s.z1, xo, zs, 20); rail(xo, zs, s.x0, zs, 20);
    flight(s.x0, s.x1, s.z1, zs, 20, 24, 'x', 1); rail(s.x0, zs, s.x1, zs, 20, 24);
    land(s.x1, xi, s.z1, zs, 24); rail(s.x1, zs, xi, zs, 24); rail(xi, zs, xi, s.z1, 24);
    flight(s.x1, xi, s.z0, s.z1, 24, V2, 'z', -1); rail(xi, s.z1, xi, s.z0, 24, V2);
    land(s.x1, xi, zn, s.z0, V2); rail(xi, s.z0, xi, zn, V2);
    /* the base's own edge, open where the great viaduct comes in and broken once on the south */
    rail(-44, -116, -20, -116, V1); rail(-44, -92, -34, -92, V1); rail(-30, -92, -20, -92, V1); rail(-44, -116, -44, -92, V1); rail(-20, -116, -20, -107, V1); rail(-20, -99, -20, -92, V1);
    fire(-21.6, V1, -94); fire(-21.6, V1, -114); fire(s.x1 + 2, V2, zn + 0.9, 1.0);
  }
  // ---- the north-west tower, the two stairs down and the apron
  yield; rail(-52, -146, -27, -146, V3); rail(-23, -146, -22, -146, V3); rail(-22, -146, -22, -155, V3); rail(-44, -160, -22, -160, V3);
  fire(-50, V3, -148); fire(-24, V3, -158.2); fire(-36, V3, -153, 1.4);
  yield; rail(-44, -160, -44, -188, V3, 12); rail(-44, -188, -40, -188, 12); rail(-40, -188, -16, -188, 12, 0);
  fire(-50.2, 12, -194.2);
  yield; for (const [ax, az, bx, bz] of [[-16, -188, -16, -172], [-16, -172, -1.9, -172], [1.9, -172, 16, -172], [16, -172, 16, ZN]]) rail(ax, az, bx, bz, 0, 0, true, []);
  fire(-14, 0, -174); fire(14, 0, -174);
  // ---- the spur and what stands beyond its gap; the lone pier
  fire(44.2, V1, -77.2, 0.8); fire(15.6, 10, -148.4, 0.8);
  // ---- the climb: a low wall down its open side, a fire on each landing
  yield; rail(22, -188, 44, -188, FL, -31); rail(44, -186, 44, -154, -31, -10); rail(44, -154, 44, -148, -10); rail(44, -148, 44, -116, -10, V1); rail(44, -116, 44, -110, V1);
  fire(50.4, -31, -194.4); fire(50.4, -10, -151, 1.0); fire(18.5, FL, -186, 1.4);
  // ---- the descent, and the floor: bones of the roof that fell, and the dark
  yield; rail(-16, -64, -44, -64, 0, -16); rail(-44, -68, -44, -64, -16); rail(-44, -68, -44, -92, -16, -30); rail(-44, -92, -44, -98, -30); rail(-44, -98, -44, -116, -30, -41);
  fire(-50.4, -16, -58); fire(-50.4, -30, -95, 1.0); fire(-40, FL, -127, 1.4); fire(-50.4, FL, -131.2); fire(-50.4, FL, -138.8);
  /* (where each lies was rolled off the mesh's own stream until Session 3831, so whatever was drawn before them moved them) */
  yield; for (const [x, z, s, hz, yaw] of [[38.2643, -155.1471, 2.1326, 2.341, 1.0403], [20.6013, -169.7556, 2.3255, 2.5813, 1.1974], [-37.1557, -143.7007, 2.5319, 2.3275, 1.6224], [4.8886, -159.1581, 2.3688, 2.1973, 0.3635], [-35.4935, -184.7418, 1.3937, 1.0947, 1.4582], [31.2036, -121.3837, 1.3559, 0.7186, 0.4181], [15.4235, -129.0139, 1.2876, 0.9542, 0.4875], [44.831, -87.0797, 2.18, 2.0424, 0.1876], [-4.5893, -100.0918, 1.2498, 1.4661, 2.3548], [5.087, -86.3693, 1.274, 1.0725, 2.0392], [25.5656, -125.8604, 1.6483, 1.7126, 1.5099], [6.6585, -133.4894, 1.0478, 0.669, 1.9902], [-5.9666, -128.3995, 1.2883, 0.8213, 2.4604], [12.2111, -157.0847, 2.4376, 1.7767, 1.9927], [24.4319, -93.7661, 0.8402, 0.7505, 2.3587], [30.7046, -143.7517, 1.9224, 1.5389, 1.5812]]) {
    M.ink(0x3c4048, SURF.block, 0.14).box(x, FL + s * 0.35, z, s, s * 0.4, hz, yaw, 0.6);
    Z.box(x, z, s, hz, yaw, FL - 1, FL + s * 0.75); Z.floor(x, z, s, hz, yaw, FL + s * 0.75, true);   /* solid as the block is drawn, and its top stood on (Session 3489: it was a circle four fifths of its width, so a long block's ends were walked through and a short one stopped you beside it; and nobody stood on one) */
  }
  
  // ---- the vault's door and the vault; the wind shaft
  yield; { const V = OLDGATE.vaultDoor; 
    M.ink(0x8a7a58, SURF.slab, 0.08).box(-61.5, FL + 0.2, V.z, 4.5, 0.2, 3.5, 0, 0.9); Z.floor(-61.5, V.z, 4.5, 3.5, 0, FL + 0.4); /* (a floor: the chest stood sunk in it to its lid, and one walked in it to the shins; Session 3786) */ 
    for (const z of [V.z - 5.4, V.z + 5.4]) fire(-57, FL, z, 0.9); }
  yield; { const cx = 65, cz = -103;
    M.ink(0x6f7780, SURF.slab, 0.08).drum(cx, V1, cz, 3.2, 3.0, 0.5, 12, true, 0.8); Z.floor(cx, cz, 2.6, 2.6, 0, V1 + 0.5);
    lit().drum(cx, V1 + 0.5, cz, 2.2, 2.2, 0.02, 12, true);
    for (const y of [V1 + 9, V1 + 24, V1 + 39]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 8.94; lit().box(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, 0.9, 0.25, 0.04, Math.PI / 2 - a, 1); } }
  // ---- the carving (Session 3500): tracery, the writing in bands, capitals, corbels, reliefs, paving, wear
  carve(M, { FL, ZN, V1, Z, arches: CARVED.arches, archZ: [-107, -99],
    rims: [['z', -70, -1, -16, -6.2, 0], ['z', -70, -1, 6.2, 16, 0], ['x', 16, 1, -70, -56, 0], ['z', -172, 1, -16, 16, 0], ['x', -16, -1, -188, -172, 0], ['x', 16, 1, -196, -172, 0],
      ['z', -146, 1, -52, -27.2, V3], ['x', -22, 1, -160, -146, V3], ['z', -160, -1, -44, -22, V3], ['z', -116, -1, -44, -20, V1], ['z', -92, 1, -44, -20, V1], ['x', -44, -1, -116, -92, V1], ['x', -20, 1, -116, -107, V1], ['x', -20, 1, -99, -92, V1]],
    cracks: [[10, -110, 0.5, 8], [-6, -100, 2.0, 7], [28, -150, 1.0, 8], [-30, -150, -0.6, 6], [36, -80, 2.6, 8], [-8, -120, 4.0, 7], [2, -140, 1.2, 9], [40, -170, 3.3, 6]],
    wallCracks: [['x', -(CX - 0.03), 1, -84, 34, 9], ['x', CX - 0.03, -1, -122, 34, 10], ['x', -(CX - 0.03), 1, -160, 34, 7], ['z', ZS - 0.03, -1, -30, 60, 10]] });
}

// ---- what opens, and what moves in the air
const SHUT = []; let LOWER = null;   /* (begins the short way's run out: Session 3534) */
const hang = (z0, z1, y0, y1, sag) => (z) => { const u = (z0 - z) / (z0 - z1); return y0 + (y1 - y0) * u - 4 * sag * u * (1 - u); };
function hung(M, x, half, z0, z1, yf, out = false /* `out`: drawn in the order it runs out, the near posts, the planks, the far posts (the short way's, which is shown a plank at a time as it is let down) */) {
  const posts = (z) => { for (const s of [-1, 1]) M.ink(0x2a2018, SURF.wood, 0.1).box(x + s * (half + 0.25), yf(z) + 1.6, z, 0.2, 1.7, 0.2, 0, 0.8); };
  if (out) posts(z0);
  const n = Math.round(Math.abs(z1 - z0) / 2.2), dz = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const z = z0 + dz * (i + 0.5), y = yf(z);
    M.ink(i % 3 ? 0x4a3a28 : 0x3e3020, SURF.wood, 0.12).box(x, y - 0.1, z, half, 0.1, Math.abs(dz) * 0.46, 0, 0.9);
    for (const s of [-1, 1]) { M.ink(0x2a2018, SURF.wood, 0.1).box(x + s * half, y + 0.5, z, 0.05, 0.55, 0.05, 0, 0.9); M.ink(0x6a5a40, SURF.plain, 0.05).box(x + s * half, y + 1.02, z, 0.04, 0.04, Math.abs(dz) * 0.5, 0, 1).box(x + s * half, y - 0.3, z, 0.06, 0.06, Math.abs(dz) * 0.5, 0, 1); }
  }
  if (!out) posts(z0); posts(z1);
}
function moving(group) {
  const Z = Zones.gate, B = OLDGATE.short, F = OLDGATE.flags;
  const part = (name, seed, make) => { const M = new Mesher(seed); M.at(0, 0, 0); make(M); const mesh = M.mesh('gate:' + name); mesh.castShadow = false; group.add(mesh); return mesh; };
  /* the highest crossing: planks on ropes from the spire's head to the north-west tower, a little downhill */
  const hy = hang(-111, -146, V2, V3, 2.2);
  part('hung', 34460, (M) => hung(M, -25, 2, -111, -146, hy));
  Z.floor(-25, -128.5, 2, 17.5, 0, (lx, lz) => hy(-128.5 + lz)); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const za = -111 - i * 3.5, zb = za - 3.5, ys = [hy(za), hy((za + zb) / 2), hy(zb)]; Z.box(-25 + s * 2.05, (za + zb) / 2, 0.08, 1.75, 0, Math.min(...ys) - 0.4, Math.max(...ys) + 1.1); }   /* the ropes stop a body where they hang, a length at a time (Session 3489: each side was one wall from 20 m up, five metres of nothing under the planks that stopped a glider passing below) */
  /* the short way: the same, rolled at the apron's edge until it is let down along the old line */
  const sy = hang(B.z1, B.z0, 0, 0, B.sag), zm = (B.z0 + B.z1) / 2, hl = (B.z1 - B.z0) / 2;
  const NP = Math.round(Math.abs(B.z1 - B.z0) / 2.2), RR = 0.9;
  const down = part('short-down', 34462, (M) => hung(M, B.x, B.half, B.z0, B.z1, sy, true));
  /* rolled: a drum of planks lying across the edge between its two posts, on a shelf (until Session 3534 the drum was drawn
     standing off to the west of the posts, with a disc on the ground where it should have been) */
  const drum = (M, x, y, z) => { M.m.makeRotationZ(-Math.PI / 2).setPosition(x - B.half, y, z); M.ink(0x4a3a28, SURF.wood, 0.12).drum(0, 0, 0, RR, RR, B.half * 2, 12, true); M.ink(0x6a5a40, SURF.plain, 0.05).drum(0, 0.5, 0, RR + 0.03, RR + 0.03, 0.12, 12, false).drum(0, B.half * 2 - 0.62, 0, RR + 0.03, RR + 0.03, 0.12, 12, false); M.at(0, 0, 0); };
  const up = part('short-up', 34461, (M) => { drum(M, B.x, RR + 0.05, B.z0 + 0.95); M.ink(0x3a3026, SURF.wood, 0.1).box(B.x, -0.12, B.z0 + 0.95, B.half + 0.1, 0.12, 0.95, 0, 0.9); for (const s of [-1, 1]) M.ink(0x2a2018, SURF.wood, 0.1).box(B.x + s * (B.half + 0.25), 1.6, B.z0, 0.2, 1.7, 0.2, 0, 0.8); });
  const rollM = part('short-roll', 34463, (M) => drum(M, 0, 0, 0)); rollM.visible = false;
  const fy = (lx, lz) => sy(zm + lz), deck = Z.floor(B.x, zm, B.half, hl, 0, -1e9), sides = [-1, 1].map((s) => Z.box(B.x + s * (B.half + 0.05), zm, 0.08, hl, 0, -B.sag - 1.5, 1.1)), roll = Z.box(B.x, B.z0 + 0.95, B.half, 0.9, 0, -1, 1.9);
  /* It is let down before your eyes (Session 3534; Michael, 24 Dec 2026: "when I let it down, it just appeared. If there
     is a way to animate it, even if it's pretty simple, that would be a good addition"). The roll runs out along the old
     line, shrinking as it goes, and leaves the planks behind it one at a time; `secs` later it seats on the stub. All of
     it is read off the clock. The world's row says "down" from the press, so a save made on any frame of it loads with
     the bridge down and nothing replayed; and nothing of it is solid until it is seated, so nobody is carried by it,
     struck by it or stood on a plank that is not there yet. Under it is the hall's floor, 41 m down: there is nobody
     for it to come down on */
  let run = null;
  const shown = (k) => { const g = down.geometry, all = g.index ? g.index.count : g.attributes.position.count; g.setDrawRange(0, k >= NP ? Infinity : Math.round(all / (4 + 7 * NP) * (2 + 7 * k))); };
  const place = (on) => { up.visible = on; down.visible = !on; rollM.visible = false; shown(NP); roll.dead = !on; deck.y = on ? -1e9 : fy; for (const b of sides) b.dead = on; };
  SHUT.push({ quiet: true /* it has a sound of its own */, on: () => !flag(F.bridge), x: B.x, y: 0, z: B.z0, set(on) { if (!on && run) return; run = null; place(on); } });
  LOWER = () => { if (run || G.zone !== 'gate') return; run = { t0: G.t }; up.visible = false; down.visible = true; shown(0); rollM.visible = true; roll.dead = true; say('bridge', _a.set(B.x, 0, B.z0)); };
  const lowering = () => {
    if (!run) return;
    const u = (G.t - run.t0) / B.secs;
    if (!flag(F.bridge)) { run = null; place(true); return; }
    if (!(u >= 0 && u < 1)) { run = null; place(false); G.fx?.dust(_a.set(B.x, 0.2, B.z1), 18); return; }
    const e = u * u * (3 - 2 * u), z = B.z0 + (B.z1 - B.z0) * e, k = 1 - 0.78 * e;   /* slow off the edge, fast down the sag, slow onto the stub */
    shown(Math.floor(e * NP)); rollM.position.set(B.x, sy(z) + RR * k, z); rollM.scale.set(1, k, k); rollM.rotation.x = (z - B.z0) / (RR * 0.6); rollM.updateMatrix();
  };
  /* The old way's three open edges have a rope across them, at the waist, on two posts (Session 3872: the straight line in from the door ran off its end, 46 m down, twice in a
     first quarter of an hour). It stops one who walks or runs; a jump goes over it, for a glider. The one at the end goes when the bridge is down */
  const rope = (M, ax, az, bx, bz) => { for (const [x, z] of [[ax, az], [bx, bz]]) M.ink(0x3a2c1e, SURF.wood, 0.1).box(x, 0.55, z, 0.09, 0.56, 0.09, 0, 0.8); const n = 18, lx = Math.abs(bx - ax) > Math.abs(bz - az); M.ink(0x9a8458, SURF.plain, 0.08); for (const h of [0.96, 0.55]) for (let i = 0; i < n; i++) { const y = (k) => h - 0.16 * Math.sin(Math.PI * k / n), u = (i + 0.5) / n; M.box(ax + (bx - ax) * u, (y(i) + y(i + 1)) / 2, az + (bz - az) * u, lx ? Math.abs(bx - ax) / n / 2 + 0.01 : 0.03, 0.034, lx ? 0.03 : Math.abs(bz - az) / n / 2 + 0.01); } M.ink(0x8a2f22, SURF.cloth); for (const u of [0.3, 0.52, 0.71]) { const x = ax + (bx - ax) * u, z = az + (bz - az) * u; M.box(x, 0.62, z, lx ? 0.07 : 0.015, 0.17, lx ? 0.015 : 0.07); } };
  part('ropes', 34466, (M) => { rope(M, -6, -86.2, -6, -91.8); rope(M, 6, -80.2, 6, -83.8); }); Z.box(-6, -89, 0.12, 3, 0, -1, 0.85); Z.box(6, -82, 0.12, 2, 0, -1, 0.85);
  { const end = part('rope-end', 34467, (M) => rope(M, -1.8, -91.9, 1.8, -91.9)), stop = Z.box(0, -91.9, 1.9, 0.12, 0, -1, 0.85); SHUT.push({ quiet: true, on: () => !flag(F.bridge), x: 0, y: 0, z: -92, set(on) { end.visible = on; stop.dead = !on; } }); }
  /* the vault's door: a slab with the gate's hand on it, and a lock */
  const V = OLDGATE.vaultDoor;
  const door = part('vault-door', 34464, (M) => { M.ink(0x3a3836, SURF.slab, 0.08).box(V.x, FL + 1.7, V.z, 0.3, 1.7, 1.5, 0, 0.8); M.ink(0xfff0c8, SURF.gilt, 0).box(V.x + 0.34, FL + 1.3, V.z + 1.05, 0.03, 0.16, 0.12, 0, 1); });
  { const D = glowMesher(34465); D.glow(1, true).box(V.x + 0.32, FL + 1.65, V.z, 0.01, 1.15, 1.0, 0, 1); door.add(glowMesh(D, 'gate:vault-door-glow')); }   /* (the hand on it, in the gate's light; it goes with the door) */
  const dbox = Z.box(V.x, V.z, 0.3, 1.5, 0, FL - 1, FL + 3.5);
  /* picked, the slab sinks into its sill over a second or so, by the clock, and the way is open when it is down
     (Session 3538; it went at once before). The world's row says "open" from the lock's last pin, so a save made as it
     sinks loads with it open; a door found open is open at once, with no sinking */
  let sink = null; const DOOR_SECS = 1.3;
  const stand = (on) => { door.visible = on; door.position.y = 0; door.updateMatrix(); dbox.dead = !on; };
  SHUT.push({ on: () => !flag(F.vault), x: V.x, y: FL, z: V.z, set(on, heard) { if (!on && heard && door.visible && G.zone === 'gate' && !sink) { sink = { t0: G.t }; return; } if (!on && sink) return; sink = null; stand(on); } });
  const sinking = () => { if (!sink) return; const u = (G.t - sink.t0) / DOOR_SECS; if (!flag(F.vault)) { sink = null; stand(true); return; } if (!(u >= 0 && u < 1)) { sink = null; stand(false); return; } door.position.y = -3.5 * u * u; door.updateMatrix(); };

  /* the air: a great wheel turning in the north wall, and cloth that hangs and stirs */
  const turning = [lowering, sinking];
  /* (the cones of lit air that stood down the three shafts are gone: they were the sheets. Session 3528) */
  const wheel = part('wheel', 34465, (M) => {
    const R = 15;
    for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; M.m.makeRotationZ(a).setPosition(Math.cos(a - Math.PI / 2) * -R, Math.sin(a - Math.PI / 2) * -R, 0); M.ink(0x3a3026, SURF.wood, 0.1).box(0, 0, 0, R * Math.tan(Math.PI / 20) * 1.04, 0.5, 0.6, 0, 1); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.m.makeRotationZ(a).setPosition(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); M.ink(0x3a3026, SURF.wood, 0.1).box(0, 0, 0, R / 2, 0.28, 0.3, 0, 1); M.m.makeRotationZ(a).setPosition(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, 0.5); M.ink(0x8a8474, SURF.plain, 0.08).box(0, 0, 0, R * 0.19, 1.9, 0.05, 0, 1); }
    M.at(0, 0, 0); M.ink(0x2a2420, SURF.wood, 0.1).drum(0, -1.2, 0, 1.4, 1.4, 2.4, 10, true);
  });
  /* (the wheel and the cloths were never where they are put: the kit's meshes take no position unless told to, so since
     Session 3446 all eight were drawn at the origin, inside the North Door, and none moved. Session 3538) */
  wheel.matrixAutoUpdate = true; wheel.position.set(34, 34, ZN + 2.2); turning.push((t) => { wheel.rotation.z = t * 0.11; });
  const cloth = (i, x, y, z, w, l, alongX) => { const m = part('cloth' + i, 34470 + i, (M) => { M.ink(i % 2 ? 0x59646f : 0x6d6a5c, SURF.plain, 0.1); for (let k = 0; k < 6; k++) M.box(0, -l * (k + 0.5) / 6, 0, alongX ? w : 0.03, l / 12, alongX ? 0.03 : w, 0, 1); }); { const D = glowMesher(34480 + i); D.glow(0.5 /* (0.8 until Session 3538, when they were first seen where they hang: quieter than the bands of writing on the stone) */, true).box(0, -l * 0.5, 0, alongX ? w * 0.3 : 0.04, l * 0.3, alongX ? 0.04 : w * 0.3, 0, 1); m.add(glowMesh(D, 'gate:cloth-glow' + i)); } m.matrixAutoUpdate = true; m.position.set(x, y, z); turning.push((t) => { const a = Math.sin(t * 0.7 + i * 1.7) * 0.07 + Math.sin(t * 1.9 + i) * 0.025 + (alongX ? 0.4 : 1) * sway(t, x) /* a gust leans it as it passes (world/gatewind.js) */; if (alongX) m.rotation.x = a; else m.rotation.z = a; }); };
  cloth(0, 16, V1 - 1.5, -103, 2.6, 16, false); cloth(1, 1.5, V1 - 1.5, -103, 2.6, 22, false); cloth(2, -13, V1 - 1.5, -103, 2.6, 14, false);
  cloth(3, -8, 40, ZS - 0.5, 2.8, 26, true); cloth(4, 8, 40, ZS - 0.5, 2.8, 26, true); cloth(5, -31, 43.5, -111.3, 2.2, 12, true); cloth(6, -48, V3 - 1, -145.6, 2.4, 18, true);
  AIR = (t) => { for (const f of turning) f(t); };
}
/* each stands or is gone as the world's row says; one that goes while you are in here is heard to go */
export function syncOldGate(heard) {
  for (const s of SHUT) { const on = s.on(); if (heard && !s.quiet && s.was !== undefined && s.was !== on && G.zone === 'gate') { say('door', _a.set(s.x, s.y, s.z)); G.fx?.dust(_a.set(s.x, s.y + 0.2, s.z), 16); } s.was = on; s.set(on, heard); }
}

/* Built with the nave (world/hall.js calls this with what it is making): the hall into the nave's own group, its fires
   and what can be done in it into the nave's own lists */
export function* oldGateSteps(group, out) {
  const M = new Mesher(3446); M.at(0, 0, 0); WG = glowMesher(3514); yield* draw(M, out);
  yield; const mesh = yield* M.meshSteps('oldgate'); yield; mesh.castShadow = false; group.add(mesh);
  out.raise = () => { if (ORNATE) { const fn = ORNATE; ORNATE = null; fn(group, mesh); } };   /* the hall as it is cut, the first time anyone goes in (game/play.js, `showZone`) */
  { const gm = glowMesh(WG, 'gate:glow'); if (gm) group.add(gm); WG = null; }
  yield; moving(group); yield;
  /* for the small map (ui/hud.js): the hall's floor far down, dark, and over it what one walks on */
  { const b = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; const on = (c) => c.mass || c.nave; G.floors.gate = [[[b(-CX, CX, ZN, ZS)], '#7d6d4a'], [[...CELLS.filter(on).map((c) => c.pts), b(-W, W, -262, ZN), b(-6, 6, -92, -70), b(-20, 38, -107, -99), b(-27, -23, -146, -111)]]]; }
  yield; buildGateWind(group);   /* the wind's rings in the stone and its dust (world/gatewind.js; Session 3490) */
  yield; buildGateSecret(group); yield;   /* the broken arch, the sill and the chamber behind the crack (world/gatesecret.js; Session 3521) */
  const F = OLDGATE.flags, B = OLDGATE.short, V = OLDGATE.vaultDoor;
  /* the short way is let down from the apron, the far side */
  out.spots.push({ id: 'gate-bridge', zone: 'gate', x: B.x, z: B.z0 - 0.6, r: 3.6 /* (2.4 m back from the edge and 2.2 wide until Session 3534: one who stood at the roll, a step to either side of its middle, was outside it. "If i was too close, it wouldn't show as an option") */, label: 'Let the bridge down', when: () => !flag(F.bridge) && G.player.pos.y > -2 /* not from the floor under it */ && G.player.pos.z < B.z0 + 0.2 /* nor from out on the roll */, act: () => { setFlag(F.bridge); LOWER?.(); syncOldGate(true); G.emit('save'); } });
  /* the vault's door is opened on the lock's own page (ui/lock.js), as a locked chest is (game/play.js, `pickLock`) */
  out.spots.push({ id: 'gate-vault-door', zone: 'gate', x: V.x + 2.4, z: V.z, r: 2.2, label: 'Pick the lock', when: () => !flag(F.vault) && G.player.pos.y < FL + 3, act: () => {
    if (!G.Panels) return;
    G.Panels.open('lock', { id: 'door:gate-vault', tier: 2, picks: count('lockpick'), snap() { take('lockpick'); }, done(opened) { if (opened) { setFlag(F.vault); syncOldGate(true); } G.emit('save'); } });
  } });
  out.light = roomLight();
  G.on('foes', () => syncOldGate(false));
  syncOldGate(false);
}
