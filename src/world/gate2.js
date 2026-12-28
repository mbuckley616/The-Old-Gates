/* global THREE */
// Inside the lesser gate under the Greenmeadow (backlog 4.6; Session 3437; Michael, 23 Dec 2026, on where the night's
// fights should live: "Agree with proposed locations": the guardian, the gargoyle and the fire elemental in a small
// second dungeon in the Deepwood, the guardian midway and the fire elemental its boss). Since Session 3934 its boss is the
// Warden (his A of 28 Dec 2026, #3471), and the fire elemental is out in the wood (world/kiln.js). A zone of its own, `gate2`,
// entered from the Deepwood (world/gate2ruin.js is its outside): x across, north is -z as everywhere, the door at the
// origin and the way in running north from it. Its names are plain drafts.
//
// The rock is the ground, as in the crypt (world/crypt.js): each room is a `cell`, a flat-sided shape on the plan with
// a floor's height and a ceiling's, the ground is the floor of whichever cell a point is in and ROCK everywhere else,
// and the zone keeps the land's rules (collide.js, `land`): a rise too steep to walk is a wall, to a body and to the
// camera alike. The walls, the floors and the ceilings are drawn from the same cells (`draw`), so what is solid is
// what is seen: where two cells meet along a side there is no wall, only the riser where one floor stands over the
// other and the lintel where one ceiling hangs under the other.
//
// The way through, about twenty minutes (every length a first guess):
//
//   the slit and its stair      down three metres from the door
//   the landing                 a barred door in its west wall, which opens from the far side only
//   the court of the gods       round, open to the sky far overhead; the gargoyle sleeps on its stonework
//   the broken gallery          a hall whose floor has fallen: a gap to jump (or the pit, and the climb out of it),
//                               a ledge to pull up onto, the dead that walk and one that throws
//   the lamp room               round and domed: the guardian (the Clearing Light), and a slab across the way on
//                               that stands while it does
//   the drop                    two ledges down, four metres each: no way back up
//   the hot passage             the forge's flue, to the room before the last
//   the last door's room        the barred door's stair goes up from here to the landing: lift the bar, and one who
//                               dies beyond it comes back by the short way
//   the cold forge              eight-sided, bare, and open up its flue for thirty metres: the Warden (Session 3934). Its fire
//                               has gone out, and out into the wood; what was made in it stands there still, and the wind has the flue
//   the vault                   what the gate kept: the best chest, and a stair up into the meadow
import { G, say } from '../game/ctx.js';
import { Zones, roomZone } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { TIERS } from './layout.js';
import { under } from './under.js';
import { S, flag, setFlag, count, take } from '../game/state.js';
import { glowMesher, glowMaterial } from './glow.js';
import { COURTS, GG, godsMesh } from '../actors/gargoyle.js';
import { targetOf } from '../actors/foes.js';
import { rng, damp, dampAngle } from '../core/util.js';

const ROCK = 80, TAU = Math.PI * 2;
const ramp = (v, v0, y0, v1, y1) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));

/* where things are, for whoever stands someone in here (the jump-ins, the foes' table, a check) */
export const GATE2 = {
  name: 'The Lesser Gate', inside: 'Under the Greenmeadow',   /* drafts, both */
  wake: [0, -1.5, 0],                                  // just inside the door, facing in: where you stand when you come in, and where one who dies in here begins again
  court: { x: 0, z: -44, ap: 19, y: -3, top: 26 },
  lamp: { x: -84, z: -44, ap: 17, y: -1 },
  forge: { x: -30, z: 14, ap: 18, y: -9, top: 22 },            // `top`: the flue's. He goes 24 m up in his leap and wants four more over his head (actors/wardenwind.js), and this is 31
  bar: { x: -5.3, z: -17.5 },                          // the barred door between the landing and the stair up from the last door's room
  seal: { gargoyle: { x: -21, z: -44 }, guardian: { x: -84, z: -25 }, boss: { x: -30, z: 34 } },
  store: { x: -30, z: -20.5, tier: 1, flag: 'picked:door:gate2-store' },   // the locked door of the store off the last door's room
  /* where the jump-ins stand: [x, z, yaw] */
  at: { in: [0, -1.5, 0], guardian: [-60, -44, Math.PI / 2], boss: [-30, -9.5, Math.PI], court: [0, -23.2, 0] },
  ids: { gargoyle: 'gate2:gargoyle', guardian: 'gate2:guardian', boss: 'gate2:warden' },
  flags: { bar: 'gate2_bar', been: 'gate2_been' },
};

// ---- the cells. `pts` go round the cell; `y` is its floor and `top` its ceiling, each a height or a function of x and z
const rect = (id, x0, x1, z0, z1, y, top, o = {}) => ({ id, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, top, ...o });
/* a round room as a shape of `n` flat sides, `ap` from its middle to the middle of a side, a side square to each of the
   four ways (n a multiple of four) so that a passage meets it flat */
const round = (id, cx, cz, ap, n, y, top, o = {}) => { const r = ap / Math.cos(Math.PI / n), pts = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return { id, pts, y, top, round: { x: cx, z: cz, ap }, ...o }; };
const C = GATE2.court, L = GATE2.lamp, F = GATE2.forge;
const stairY = (x, z) => ramp(z, -2, 0, -12, -3), backY = (x) => ramp(x, -24, -9, -5, -3);
/* the quench's floor: down a metre to wade, down to the seam to swim, and up again */
export const QUENCH = { top: -9.3, x: [-70, -45], deep: [-62, -53] };
const quenchY = (x) => x < -57.5 ? (x <= -63.5 ? ramp(x, -70, -9, -66, -10.1) : ramp(x, -63.5, -10.1, -62, -11.6)) : (x >= -51.5 ? ramp(x, -45, -9, -49, -10.1) : ramp(x, -51.5, -10.1, -53, -11.6));
const CELLS = [
  rect('lobby', -2, 2, -2, 0, 0, 5.5, { tone: 1.15, mood: 'day', hex: 0x6a6f62, base: 0.5 }),
  rect('flight', -2, 2, -12, -2, stairY, (x, z) => stairY(x, z) + 5.5, { mood: 'day', hex: 0x6a6f62, base: 0.3, steps: { along: 'z', from: -2, to: -12, n: 15 } }),
  rect('foot', -2, 2, -14, -12, -3, 2.5, { mood: 'warm', base: 0.3 }),
  rect('landing', -5, 5, -22, -14, -3, 2.5, { mood: 'warm', hex: 0x6e6252, base: 0.34 }),
  rect('toCourt', -1.5, 1.5, -25, -22, -3, 0.6, { mood: 'warm', base: 0.4 }),
  round('court', C.x, C.z, C.ap, 24, C.y, C.top, { sky: true, hex: 0x6f7377, sh: [0.72, 1.2], mood: 'sky', base: 1 }),   /* lit from overhead: its walls are brightest at the top */
  rect('toGallery', -23, -19, -45.5, -42.5, -3, 0.6, { mood: 'dark', base: 0.3 }),
  /* a balcony in the court's north wall, eight metres up and open to the sky as the court is: a great jump's height,
     and no other way up. Under a roof a great jump is a broken head (actors/player.js, `onBump`), so it is here */
  rect('balcony', -2.5, 2.5, -67.5, -63, C.y + 8, C.top, { sky: true, hex: 0x6f7377, sh: [0.8, 1.2], mood: 'sky', base: 1 }),
  /* the fallen hall: dark but for a brazier at each end */
  rect('g1', -36, -23, -48, -40, -3, 5, { hex: 0x55545c, mood: 'dark', base: 0.3 }),
  rect('pit', -39.4, -36, -48, -42, -7, 5, { hex: 0x55545c, tone: 0.7, mood: 'dark', base: 0.14 }),
  rect('step', -39.4, -36, -42, -40, -5, 5, { hex: 0x55545c, tone: 0.8, mood: 'dark', base: 0.16 }),
  /* a hollow off the pit's south side, running west behind the hall's wall: what one who goes down there with a light finds */
  rect('hollow', -42.4, -36, -52.4, -48, -7, -4.6, { hex: 0x4a4850, mood: 'dark', base: 0.1 }),
  rect('g2', -50, -39.4, -48, -40, -3, 5, { hex: 0x55545c, mood: 'dark', base: 0.28 }),
  rect('g3', -63, -50, -48, -40, -1, 5, { hex: 0x55545c, mood: 'dark', base: 0.34 }),
  rect('toLamp', -67, -63, -45.5, -42.5, -1, 2.6, { mood: 'pale' }),
  round('lamp', L.x, L.z, L.ap, 24, L.y, 8, { dome: 8, hex: 0x8a8272, sh: [1.0, 0.7], mood: 'pale', base: 0.6 }),
  rect('toDrop', -85.5, -82.5, -27, -23, -1, 2.6, { mood: 'shaft' }),
  /* the shaft: a balcony at its head, a ledge half way down its west side, its floor eight metres under the balcony,
     and across it, nine and a half metres off at the balcony's own height, a ledge that only the wind's run reaches */
  rect('d1', -89, -79, -23, -19.5, -1, 6, { hex: 0x6a5a50, mood: 'shaft', base: 0.62 }),
  rect('d2', -89, -84.5, -19.5, -15.5, -5, 6, { hex: 0x6a5a50, mood: 'shaft', base: 0.62 }),
  rect('d3a', -84.5, -79, -19.5, -15.5, -9, 6, { hex: 0x6a5a50, mood: 'shaft', base: 0.62 }),
  rect('d3', -89, -79, -15.5, -10, -9, 6, { hex: 0x6a5a50, mood: 'shaft', base: 0.62 }),
  rect('far', -86, -79, -10, -6.5, -1, 6, { hex: 0x6a5a50, mood: 'shaft', base: 0.62 }),
  rect('farstep', -89, -86, -10, -6.5, -5, 6, { hex: 0x6a5a50, mood: 'shaft', base: 0.62 }),
  /* the quench: the passage the forge's water ran in, and it has not drained. Dry at each end, waded between, and
     swum for nine metres in the middle, where the floor has gone down into the seam */
  rect('q1', -79, -70, -14, -10, -9, -4.6, { hex: 0x4c5a58, mood: 'wet', base: 0.2 }),
  rect('q2', -70, -45, -14, -10, quenchY, -4.6, { hex: 0x44585a, mood: 'wet', base: 0.14, wet: true }),
  rect('q3', -45, -36, -14, -10, -9, -4.6, { hex: 0x4c5a58, mood: 'wet', base: 0.2 }),
  rect('ante', -36, -24, -20, -8, -9, -3.4, { hot: true, mood: 'hot', base: 0.4 }),
  /* a store off the last door's room, behind a locked door */
  rect('toStore', -31.2, -28.8, -21, -20, -9, -6.2, { mood: 'hot', base: 0.2 }),
  rect('store', -33, -27, -26, -21, -9, -5.6, { hex: 0x5a5048, mood: 'hot', base: 0.5 }),
  rect('back', -24, -5, -19, -16, backY, (x) => backY(x) + 3.6, { steps: { along: 'x', from: -24, to: -5, n: 30 }, mood: 'warm', base: 0.3 }),
  rect('toForge', -32, -28, -8, -4, -9, -4.4, { hex: 0x5c5650, mood: 'still', base: 0.45 }),
  round('forge', F.x, F.z, F.ap, 8, F.y, F.top, { hex: 0x5e6165, sh: [0.95, 0.5], mood: 'still', base: 0.62 }),
  rect('toVault', -31.5, -28.5, 32, 36, -9, -5, { mood: 'vault', base: 0.4 }),
  rect('vault', -37, -23, 36, 46, -9, -3.6, { hex: 0x77705c, mood: 'vault', base: 0.5 }),
  rect('wayOut', -23, -20, 40, 42.4, (x) => ramp(x, -23, -9, -20, -7.6), (x) => ramp(x, -23, -5.4, -20, -4), { tone: 1.6, mood: 'day', base: 0.7, steps: { along: 'x', from: -23, to: -20, n: 7 } }),
];
for (const c of CELLS) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mx = 0, mz = 0;
  for (const [x, z] of c.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); mx += x; mz += z; }
  c.box = [x0, x1, z0, z1]; c.mid = [mx / c.pts.length, mz / c.pts.length];
  /* the turn of its corners, so that inside is known whichever way they were written */
  let a = 0; for (let i = 0; i < c.pts.length; i++) { const p = c.pts[i], q = c.pts[(i + 1) % c.pts.length]; a += p[0] * q[1] - q[0] * p[1]; } c.turn = Math.sign(a);
}
/* the forge's four slant walls, and the place of a keeper in each: the way it faces is into the room. The last, on the left of the way
   out, is the one that is empty */
export const KEEPERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => { const r = (F.ap - 1.3) * Math.SQRT1_2, x = F.x + sx * r, z = F.z + sz * r; return { i, x, z, yaw: Math.atan2(sx, sz), fell: i !== 3 }; });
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
export function gate2Ground(x, z) { const c = cellAt(x, z); return c ? yOf(c, x, z) : ROCK; }
/* the ceiling over a place, as it is drawn: the camera's arm and a body going up stop under it */
export function gate2Roof(x, z) {
  const c = cellAt(x, z); if (!c) return 1e9;
  if (c.sky) return 1e9;   /* open to the sky: nothing over a body's head, or over a great jump */
  const t = topOf(c, x, z); if (!c.dome) return t;
  return t + c.dome * Math.max(0, 1 - Math.hypot(x - c.round.x, z - c.round.z) / c.round.ap);
}
/* its zone is there from the first, so that a save made in it is known for one of the game's places before the Deepwood
   is built (game/play.js, `apply`); the rooms themselves are made with the region */
{ const Z = roomZone('gate2'); Z.ground = gate2Ground; Z.roof = gate2Roof; Z.land = true; Z.solid = ROCK; Z.water = (x, z) => { const c = cellAt(x, z); return c && c.wet ? QUENCH.top : -1e6; }; }
TIERS.gate2 = 3;   /* a step over the farmland it lies under (tier 2), as the nave is a step over the vale */
export const gate2Room = (x, z) => { const c = cellAt(x, z); return c ? c.id : null; };

// ---- who is in here, and what is to be found
/* The three that are beaten once and stay beaten (each kind is `unique`: the world's row remembers it, actors/foes.js),
   and between them the kinds a gate has: the dead that walk, and one that throws. The dead here are not `unique`: they
   are back when you are, as the nave's are. The gargoyle's row is made by `gargoyleHere` (below), once its court is */
export const FOES = [
  { id: 'gate2:g1:0', kind: 'dead', zone: 'gate2', x: -29.5, z: -46, yaw: -Math.PI / 2 + 0.4 },
  { id: 'gate2:g1:1', kind: 'dead', zone: 'gate2', x: -33, z: -42, yaw: -Math.PI / 2 - 0.3 },
  { id: 'gate2:g3:0', kind: 'wraith', zone: 'gate2', x: -56, z: -44.6, yaw: -Math.PI / 2 },
  { id: 'gate2:g3:1', kind: 'dead', zone: 'gate2', x: -60, z: -42, yaw: -Math.PI / 2 + 0.3 },
  { id: GATE2.ids.guardian, kind: 'sentinel', zone: 'gate2', x: L.x, z: L.z, y: L.y, yaw: -Math.PI / 2 },   /* in the room's middle: its ground is measured from where it hangs */
  { id: 'gate2:flue:0', kind: 'dead', zone: 'gate2', x: -73.5, z: -12.6, yaw: Math.PI / 2 + 0.3 },
  { id: 'gate2:flue:1', kind: 'dead', zone: 'gate2', x: -40.5, z: -11.4, yaw: Math.PI / 2 - 0.3 },
  /* the Warden (Session 3934). `sight`: he is roused at thirteen metres and not at his kind's twenty-seven, so that one who comes in
     has ten metres of the room, and an empty suit of armour leaning on a hammer at the end of it. `sees`: where his light begins to
     come up, and is up (actors/warden-pose.js). `ground`: what he may be carried over (actors/wardenwind.js) */
  { id: GATE2.ids.boss, kind: 'warden', zone: 'gate2', x: F.x, z: F.z + 5, y: F.y, yaw: 0, name: 'The Warden', sight: 13, sees: [15, 12.5], ground: { x: F.x, z: F.z, ap: F.ap } },
];
/* the gargoyle's row. Its `home` is the middle of the court of the gods, where the seventh place stands empty; it
   sleeps on the shoulder of the small gate north of that (its own module seats it), looking at the way in. Its
   court is `courtOfGods` (below), handed to its own module by its id (actors/gargoyle.js, `COURTS`) */
export function gargoyleHere() { return [{ id: GATE2.ids.gargoyle, kind: 'gargoyle', zone: 'gate2', x: C.x, z: C.z, yaw: Math.PI }]; }
/* five chests by the loot rule (game/loot.js). Three are Session 3437's, their ids, tiers and reach as they were, so
   that what each holds is what it held: one down in the fallen hall's pit, now in the hollow off it (reach 1); a box
   behind the guardian, now in the locked store (reach 2, and a box holds less); and the vault's, behind the last
   fight (reach 2). Two lesser boxes are new (Session 3444), each for one who has a power: on the balcony in the court's wall, a great
   jump up; and on the far ledge of the shaft, the wind's run across; only a power reaches them, so they are reach 3 by the
   rule, where they were 1 (Session 3884): the ledge's holds a war bow, and nothing else in this gate is for a hand that shoots. A chest's front is its -z: each looks at where
   a player stands, and what it holds is thrown onto level floor */
export const CHESTS = [
  { id: 'gate2-pit', zone: 'gate2', small: true, x: -41.3, z: -50.4, yaw: -Math.PI / 2, reach: 1 },
  { id: 'gate2-high', zone: 'gate2', small: true, x: -0.6, z: -66.4, yaw: Math.PI, reach: 3 },
  { id: 'gate2-ledge', zone: 'gate2', small: true, x: -80.2, z: -8.2, yaw: Math.PI / 2, reach: 3 },
  { id: 'gate2-niche', zone: 'gate2', small: true, x: -30, z: -25.2, yaw: Math.PI, reach: 2 },
  { id: 'gate2-vault', zone: 'gate2', x: -30, z: 44.6, yaw: 0, reach: 2 },
];

// ---- drawing it
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
const BASALT = 0x5e5b57, WARM = 0x76604c;
/* The light of each room, laid into its stone as it is drawn: a pool round each lamp, fire or opening, falling off
   with distance, over what the room has with none (`base`). A light reaches only the cells it names, so that none
   comes through a wall. What the air itself does from room to room is `MOODS`, below */
const LIGHTS = [
  { x: 0, y: 2.4, z: -0.6, r: 5, cells: ['lobby', 'flight', 'foot'] },
  { x: 3.9, y: -1.6, z: -15.2, r: 3.6, cells: ['landing', 'foot', 'back'] }, { x: 3.9, y: -1.6, z: -20.8, r: 3.6, cells: ['landing', 'toCourt', 'back'] },
  { x: 0, y: -1.5, z: -25.5, r: 3, cells: ['toCourt', 'landing'] }, { x: -19, y: -1.5, z: -44, r: 3.5, cells: ['toGallery', 'g1'] },
  { x: -24.2, y: -1.6, z: -41.2, r: 3.2, cells: ['g1', 'toGallery'] },
  { x: -37.7, y: 1, z: -45, r: 2.6, cells: ['g1', 'g2', 'pit', 'step'] }, { x: -37.7, y: -6, z: -45, r: 1.6, cells: ['pit'] },
  { x: -61.8, y: 0.4, z: -47, r: 4.2, cells: ['g3', 'g2'] }, { x: -61.8, y: 0.4, z: -41, r: 4.2, cells: ['g3', 'g2', 'toLamp'] },
  { x: -67, y: 0.5, z: -44, r: 4, cells: ['toLamp', 'g3'] },
  { x: -84, y: 0.4, z: -27, r: 4, cells: ['toDrop', 'd1'] },
  { x: -84, y: -8.6, z: -13, r: 5.5, cells: ['d1', 'd2', 'd3', 'd3a', 'far', 'farstep', 'q1'] }, { x: -84.9, y: 0.4, z: -7.3, r: 3, cells: ['far', 'farstep'] },
  { x: -57.5, y: -11.5, z: -12, r: 4.5, cells: ['q2'] }, { x: -36, y: -7.5, z: -12, r: 4, cells: ['q3'] },
  { x: -34.6, y: -7.6, z: -18.6, r: 4.5, cells: ['ante', 'toStore'] }, { x: -34.6, y: -7.6, z: -9.4, r: 4.5, cells: ['ante', 'q3'] }, { x: -25.4, y: -7.6, z: -9.4, r: 4.5, cells: ['ante', 'back'] },
  { x: -30, y: -7, z: -4, r: 4, cells: ['ante', 'toForge'] },
  { x: -30, y: -7.5, z: 34, r: 4, cells: ['toVault'] }, { x: -35.6, y: -7.6, z: 37.4, r: 5, cells: ['vault'] }, { x: -24.4, y: -7.6, z: 37.4, r: 5, cells: ['vault', 'wayOut'] },
];
const poolAt = (c, x, y, z) => {
  const b = c.base === undefined ? 0.42 : c.base; if (b >= 1) return 1; let m = 0;
  for (const l of LIGHTS) if (l.cells.includes(c.id)) m = Math.max(m, Math.exp(-Math.hypot(x - l.x, y - l.y, z - l.z) / l.r));
  return b + (1.25 - b) * m;
};
function draw(M, out) {
  /* every corner drawn from here on is shaded by the light of the room it is drawn for */
  let cur = null; const push = M._push; M._push = function (v, k, sway) { return push.call(this, v, cur ? k * poolAt(cur, v.x, v.y, v.z) : k, sway); };
  const room = (id) => { cur = id ? CELLS.find((c) => c.id === id) : null; };
  // a face whose lit side looks toward the point p, whatever order its corners came in (as the hall's)
  const Q = (a, b, c, d, p, ka = 1, kb = 1, kc = 1, kd = 1) => {
    _n.subVectors(_a.fromArray(b), _b.fromArray(a)).cross(_a.fromArray(d).sub(_b));
    if (_n.dot(_a.fromArray(p).sub(_b)) < 0) M.quad(a, d, c, b, ka, kd, kc, kb); else M.quad(a, b, c, d, ka, kb, kc, kd);
  };
  const stone = (c, k = 1) => new THREE.Color(c.hex || (c.hot ? WARM : BASALT)).multiplyScalar(k * (c.tone || 1)).getHex();
  /* a wall's face from (ax, az) to (bx, bz), between two heights at each end, seen from the cell's middle. A tall one is
     laid in courses so that its shade runs from the floor's light up into the dark */
  const face = (c, ax, az, bx, bz, a0, b0, a1, b1, k0 = 0.92, k1 = 0.34) => {
    if (a1 - a0 < 0.01 && b1 - b0 < 0.01) return;
    const p = [c.mid[0], (a0 + a1) / 2, c.mid[1]], n = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0) / 9));
    for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, L = (lo, hi, t) => lo + (hi - lo) * t, ku = L(k0, k1, Math.sqrt(u)), kv = L(k0, k1, Math.sqrt(v));
      Q([ax, L(a0, a1, u), az], [bx, L(b0, b1, u), bz], [bx, L(b0, b1, v), bz], [ax, L(a0, a1, v), az], p, ku, ku, kv, kv); }
  };
  for (const c of CELLS) {
    cur = c; const P = c.pts, n = P.length, [mx, mz] = c.mid, my = yOf(c, mx, mz), mt = topOf(c, mx, mz);
    // the floor, and the ceiling (a dome's rises to its crown; a court's is the sky)
    M.ink(stone(c, 0.95), SURF.slab, 0.08);
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, my, mz], [p[0], yOf(c, p[0], p[1]), p[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [mx, my + 5, mz], 0.95, 0.85, 0.85, 0.85); }
    if (c.sky) M.ink(0xffffff, SURF.pane, 0); else M.ink(stone(c, 0.6), SURF.slab, 0.1);
    const apex = mt + (c.dome || 0), kc = c.sky ? 1 : c.dome ? 0.62 : 0.4;
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, apex, mz], [p[0], topOf(c, p[0], p[1]), p[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [mx, my, mz], kc * (c.dome ? 0.5 : 1), kc, kc, kc); }
    // its sides: wall where nothing adjoins, and where a cell does, the riser up to its floor and the lintel down to its ceiling
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez), ux = ex / el, uz = ez / el, cuts = [];
      for (const o of CELLS) {
        if (o === c) continue; const b = o.box; if (Math.max(p[0], q[0]) < b[0] - 0.01 || Math.min(p[0], q[0]) > b[1] + 0.01 || Math.max(p[1], q[1]) < b[2] - 0.01 || Math.min(p[1], q[1]) > b[3] + 0.01) continue;
        for (let j = 0; j < o.pts.length; j++) {
          const r = o.pts[j], s = o.pts[(j + 1) % o.pts.length];
          const off = (v) => Math.abs((v[0] - p[0]) * uz - (v[1] - p[1]) * ux); if (off(r) > 0.01 || off(s) > 0.01) continue;
          const t0 = (r[0] - p[0]) * ux + (r[1] - p[1]) * uz, t1 = (s[0] - p[0]) * ux + (s[1] - p[1]) * uz, lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(el, Math.max(t0, t1));
          if (hi - lo > 0.01) cuts.push([lo, hi, o]);
        }
      }
      cuts.sort((u, v) => u[0] - v[0]);
      const at = (t) => [p[0] + ux * t, p[1] + uz * t];
      const sh = c.sh || [0.92, 0.4];   /* how lit its walls are at the foot and at the head */
      const wall = (t0, t1) => { if (t1 - t0 < 0.01) return; const a = at(t0), b = at(t1); M.ink(stone(c), SURF.stone, 0.12); face(c, a[0], a[1], b[0], b[1], yOf(c, ...a), yOf(c, ...b), topOf(c, ...a), topOf(c, ...b), sh[0], sh[1]); };
      let t = 0;
      for (const [lo, hi, o] of cuts) {
        wall(t, lo); t = hi; const a = at(lo), b = at(hi);
        const ya = yOf(c, ...a), yb = yOf(c, ...b), oa = yOf(o, ...a), ob = yOf(o, ...b), ta = topOf(c, ...a), tb = topOf(c, ...b), pa = topOf(o, ...a), pb = topOf(o, ...b);
        M.ink(stone(c, 0.9), SURF.stone, 0.12);
        if (oa > ya + 0.01 || ob > yb + 0.01) face(c, a[0], a[1], b[0], b[1], ya, yb, Math.max(ya, oa), Math.max(yb, ob), 0.8, 0.8);
        if (pa < ta - 0.01 || pb < tb - 0.01) face(c, a[0], a[1], b[0], b[1], Math.min(ta, pa), Math.min(tb, pb), ta, tb, 0.5, 0.3);
      }
      wall(t, el);
    }
    // a flight of steps drawn over a slope of the ground
    if (c.steps) {
      const s = c.steps, b = c.box, zdir = s.along === 'z';
      for (let i = 0; i < s.n; i++) {
        const u0 = s.from + (s.to - s.from) * i / s.n, u1 = s.from + (s.to - s.from) * (i + 1) / s.n, um = (u0 + u1) / 2, hu = Math.abs(u1 - u0) / 2;
        const ya = zdir ? yOf(c, 0, u0) : yOf(c, u0, 0), yb = zdir ? yOf(c, 0, u1) : yOf(c, u1, 0), y = Math.max(ya, yb);
        M.ink(stone(c, i % 2 ? 0.9 : 1), SURF.slab, 0.08);
        if (zdir) M.box((b[0] + b[1]) / 2, y - 0.5, um, (b[1] - b[0]) / 2, 0.5, hu, 0, 0.7); else M.box(um, y - 0.5, (b[2] + b[3]) / 2, hu, 0.5, (b[3] - b[2]) / 2, 0, 0.7);
      }
    }
  }
  dress(M, out, Q, stone, room); cur = null; M._push = push;
}

/* What stands in the rooms. Everything here that a body can touch is made solid as it is drawn */
function dress(M, out, Q, stone, room) {
  const Z = Zones.gate2, cell = (id) => CELLS.find((c) => c.id === id);
  const fire = (x, y, z, r = 0.8, o = {}) => out.fires.push({ x, y, z, r, amber: true, zone: 'gate2', ...o });
  /* a brazier on a foot: stone, a bowl, embers; `s` its size */
  const brazier = (x, y, z, s = 1) => {
    M.ink(0x2c2a30, SURF.slab, 0.1).drum(x, y, z, 0.26 * s, 0.18 * s, 0.95 * s, 6, false).drum(x, y + 0.95 * s, z, 0.3 * s, 0.46 * s, 0.3 * s, 8, false);
    M.ink(0xff8a30, SURF.ember, 0).drum(x, y + 1.24 * s, z, 0.4 * s, 0.4 * s, 0.02, 8, true);
    fire(x, y + 1.4 * s, z, 0.8 * s); Z.circle(x, z, 0.46 * s, y - 1, y + 1.3 * s);
  };
  /* a band along a wall, a hand proud of it: from (ax, az) to (bx, bz) at height y, `h` tall, on the side `p` looks from */
  const band = (ax, az, bx, bz, y, h, p, surf = SURF.etched, hex = 0) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, s = Math.sign((p[0] - ax) * nx + (p[1] - az) * nz) || 1, o = 0.03 * s;
    M.ink(hex || (surf === SURF.etched ? 0x3c352e : 0xffa040), surf, 0); Q([ax + nx * o, y, az + nz * o], [bx + nx * o, y, bz + nz * o], [bx + nx * o, y + h, bz + nz * o], [ax + nx * o, y + h, az + nz * o], [p[0], y, p[1]]);
  };
  /* loose stone: a fallen block, solid */
  const block = (x, y, z, hx, hy, hz, yaw, k = 1, hex = BASALT) => { M.ink(new THREE.Color(hex).multiplyScalar(k).getHex(), SURF.stone, 0.14).box(x, y + hy, z, hx, hy, hz, yaw, 0.7); Z.box(x, z, hx, hz, yaw, y - 1, y + hy * 2); };
  /* a column of drums from `y` up `h`, solid */
  const column = (x, y, z, r, h, hex, k = 1) => { const c = new THREE.Color(hex).multiplyScalar(k).getHex(); M.ink(c, SURF.slab, 0.1).box(x, y + 0.12, z, r + 0.22, 0.12, r + 0.22); let t = y + 0.24; while (t < y + h - 0.01) { const d = Math.min(0.9, y + h - t); M.ink(c, SURF.stone, 0.12).drum(x, t, z, r, r * 0.97, d, 10, true); t += d; } Z.circle(x, z, r + 0.06, y - 1, y + h); };
  /* a chain hanging from `top` down to `y` */
  const chain = (x, z, top, y) => { M.ink(0x1c1a1c, SURF.plain, 0.05).box(x, (top + y) / 2, z, 0.035, (top - y) / 2, 0.035, 0.6, 0.9); };

  // ---- the slit, the door and the stair: daylight at its head, the meadow's roots through its roof, moss as far down as the day reaches
  {
    room('lobby');
    M.ink(0xffffff, SURF.pane, 0); Q([-0.6, 0, -0.03], [0.6, 0, -0.03], [0.6, 4.6, -0.03], [-0.6, 4.6, -0.03], [0, 2, -3]);
    fire(0, 2.4, -0.6, 0.7, { ring: true, color: [0.9, 0.9, 0.84] });
    room('flight');
    for (let i = 0; i < 22; i++) { const z = -0.4 - M.rnd() * 8.4, x = -1.85 + M.rnd() * 3.7, l = 0.4 + M.rnd() * M.rnd() * 2.6, t = (z > -2 ? 0 : (z + 2) * 0.3) + 5.5; M.ink(i % 3 ? 0x3a2a1c : 0x2c2216, SURF.wood, 0.2).box(x, t - l / 2, z, 0.025 + M.rnd() * 0.03, l / 2, 0.025 + M.rnd() * 0.03, M.rnd() * 3, 0.8); }
    for (let i = 0; i < 16; i++) { const z = -0.3 - M.rnd() * 6.5, sx = M.rnd() < 0.5 ? -1 : 1, x = sx * (1.1 + M.rnd() * 0.75), y = (z > -2 ? 0 : (z + 2) * 0.3); M.ink(i % 2 ? 0x34502a : 0x2a4424, SURF.plain, 0.2).box(x, y + 0.012, z, 0.18 + M.rnd() * 0.3, 0.012, 0.14 + M.rnd() * 0.22, M.rnd() * 3, 1); }
    /* a lintel stone that came down, at the stair's foot against the wall */
    room('foot'); block(1.45, -3, -13.1, 0.42, 0.3, 0.8, 0.25, 0.95);
    out.spots.push({ id: 'gate2-exit', zone: 'gate2', x: 0, z: -0.9, r: 2.0, label: 'Leave by the door', door: true, act: (s, play) => play.enterZone('deepwood', OUTSIDE.door) });
  }
  // ---- the landing: where what was brought to the gods was left. Two braziers, a table of offerings between them, a carved panel either side of the way on, and the barred door in the west wall
  {
    room('landing');
    brazier(3.9, -3, -15.2); brazier(3.9, -3, -20.8);
    M.ink(0x5a5248, SURF.slab, 0.08).box(4.35, -2.55, -18, 0.5, 0.45, 1.3, 0, 0.85); Z.box(4.35, -18, 0.5, 1.3, 0, -4, -2.1);
    for (const [z, r, g] of [[-18.8, 0.2, 0], [-18, 0.26, 1], [-17.2, 0.17, 0]]) M.ink(g ? 0xffe6a8 : 0x3a3430, g ? SURF.gilt : SURF.slab, 0.05).drum(4.3, -2.1, z, r * 0.6, r, 0.14, 8, false);
    for (const sx of [-1, 1]) band(sx * 1.8, -22, sx * 4.7, -22, -2.4, 3.6, [0, -18], SURF.carved, 0x6a6052);
    for (const z of [-15.6, -19.6]) { M.ink(0x4c463e, SURF.slab, 0.1).box(-3.4, -2.86, z, 0.7, 0.14, 0.4, 0, 0.85); Z.floor(-3.4, z, 0.7, 0.4, 0, -2.72); }   /* two kneeling stones before the table */
  }
  // ---- the court of the gods: seven places round it, six of them filled, columns against the wall to stand behind, the sky overhead
  {
    room('court'); const y = C.y, R = C.ap;
    /* a ring in the floor, and the script round the wall at twice a man's height, and again high up */
    M.ink(0x57534e, SURF.slab, 0.06).drum(C.x, y, C.z, 11.2, 11.2, 0.03, 48, true); M.ink(stone(cell('court'), 0.95), SURF.slab, 0.06).drum(C.x, y + 0.005, C.z, 10.6, 10.6, 0.03, 48, true);
    const c = cell('court'), P = c.pts;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; for (const [h, t] of [[y + 4.2, 0.7], [y + 13, 0.9]]) band(p[0], p[1], q[0], q[1], h, t, [C.x, C.z]); }
    /* eight half-columns against the wall, between the ways in: cover from what comes down out of the air */
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * TAU, x = C.x + Math.cos(a) * (R - 1.3), z = C.z + Math.sin(a) * (R - 1.3);
      M.ink(stone(c, 1.1), SURF.stone, 0.1).drum(x, y, z, 1.15, 1.0, 0.7, 10, true).drum(x, y + 0.7, z, 0.9, 0.85, 9.5, 10, true).drum(x, y + 10.2, z, 1.0, 1.25, 0.6, 10, true);
      Z.circle(x, z, 1.05, y - 1, y + 10.8);
    }
    /* the balcony: a lip of pale stone under it, two posts of its rail left standing, and a lamp burning by a box, which is what gives it away from below */
    room('balcony');
    M.ink(stone(c, 1.2), SURF.slab, 0.08).box(C.x, y + 7.86, C.z - R + 0.2, 2.7, 0.14, 0.35);
    for (const sx of [-1, 1]) M.ink(stone(c, 1.15), SURF.stone, 0.1).box(C.x + sx * 2.2, y + 8.45, C.z - R - 0.15, 0.12, 0.45, 0.12);
    M.ink(0x2c2a30, SURF.slab, 0.1).drum(C.x + 1.7, y + 8, C.z - R - 0.8, 0.16, 0.12, 0.3, 6, false); M.ink(0xff8a30, SURF.ember, 0).drum(C.x + 1.7, y + 8.3, C.z - R - 0.8, 0.13, 0.13, 0.02, 6, true); fire(C.x + 1.7, y + 8.5, C.z - R - 0.8, 0.4);
    room('court');
    /* daylight down the shaft, as one of the game's lamps */
    fire(C.x, y + 9, C.z, 1.6, { ring: true, color: [0.72, 0.8, 0.95] });
  }
  // ---- the fallen hall: dark. One brazier still burns at the way in and two on the far upper floor, seen across the gap;
  // a colonnade to fight round, the roof's fall heaped across the far side of the gap, and a crack of day over the pit
  {
    const g1 = cell('g1'), y = -3, HEX = 0x55545c;
    room('g1');
    brazier(-24.2, y, -41.2);
    /* its pair, thrown down and cold */
    M.ink(0x2c2a30, SURF.slab, 0.1).log(-24.9, y + 0.3, -46.9, 0.3, 1.1, 8, 0.7); Z.circle(-24.9, -46.9, 0.45, y - 1, y + 0.6);
    /* the colonnade: four columns, the third broken off at a man's height and lying where it fell */
    column(-26.8, y, -46.2, 0.55, 8, HEX, 1.1); column(-26.8, y, -41.8, 0.55, 8, HEX, 1.1); column(-32.2, y, -41.8, 0.55, 8, HEX, 1.1); column(-32.2, y, -46.2, 0.55, 1.7, HEX, 1.0);
    for (const [x, z, a] of [[-33.9, -47.0, 0.5], [-30.2, -47.1, 1.4]]) { M.ink(new THREE.Color(HEX).multiplyScalar(1.05).getHex(), SURF.stone, 0.12).log(x, y + 0.55, z, 0.55, 1.2, 10, a); Z.circle(x, z, 0.7, y - 1, y + 1.1); }
    /* the broken edges of the floor either side of the gap, and what fell: rubble on the pit's floor */
    for (const [x, sgn] of [[-36, 1], [-39.4, -1]]) for (let i = 0; i < 7; i++) { const z = -47.6 + i * 0.86 + M.rnd() * 0.2; M.ink(stone(g1, 0.8 + M.rnd() * 0.3), SURF.stone, 0.14).box(x + sgn * (0.1 + M.rnd() * 0.25), y - 0.22, z, 0.3 + M.rnd() * 0.2, 0.22, 0.36, M.rnd() * 0.5 - 0.25, 0.7); }
    room('pit');
    for (let i = 0; i < 9; i++) M.ink(stone(g1, 0.6 + M.rnd() * 0.3), SURF.stone, 0.14).box(-39 + M.rnd() * 2.6, -7 + 0.14, -46.2 + M.rnd() * 3.8, 0.2 + M.rnd() * 0.3, 0.14, 0.2 + M.rnd() * 0.25, M.rnd() * 3, 0.7);
    /* the crack of day in the roof over the pit: the one cold light in here */
    M.ink(0xffffff, SURF.pane, 0); Q([-38.3, 4.97, -45.6], [-37.2, 4.97, -45.9], [-37.0, 4.97, -44.4], [-38.1, 4.97, -44.7], [-37.7, 0, -45]);
    fire(-37.7, 3.6, -45, 0.6, { ring: true, color: [0.6, 0.72, 1.0] });
    /* the hollow off the pit: a few bones of the floor, and what was put out of sight */
    room('hollow'); for (let i = 0; i < 5; i++) M.ink(stone(g1, 0.5 + M.rnd() * 0.3), SURF.stone, 0.14).box(-37 - M.rnd() * 3.6, -7 + 0.12, -48.6 - M.rnd() * 3.2, 0.2 + M.rnd() * 0.25, 0.12, 0.2 + M.rnd() * 0.2, M.rnd() * 3, 0.7);
    room('g2');
    /* the roof’s fall, heaped from the south wall most of the way across: the way on goes round it by the north */
    for (const [x, z, hx, hy, hz, a] of [[-45.6, -41.2, 1.1, 0.9, 0.9, 0.2], [-43.6, -42.4, 0.9, 0.65, 1.0, -0.4], [-46.3, -43.3, 0.8, 1.2, 0.7, 0.7], [-44.2, -43.2, 0.7, 0.5, 0.6, 0.1], [-47.6, -41.4, 0.7, 0.55, 0.8, -0.2]]) block(x, y, z, hx, hy, hz, a, 0.9 + M.rnd() * 0.2, HEX);
    for (let i = 0; i < 10; i++) M.ink(stone(g1, 0.7 + M.rnd() * 0.3), SURF.stone, 0.14).box(-48.4 + M.rnd() * 6, y + 0.1, -45.6 + M.rnd() * 5, 0.14 + M.rnd() * 0.2, 0.1, 0.14 + M.rnd() * 0.2, M.rnd() * 3, 0.7);
    /* the ledge's face: the stumps of a stair that is gone */
    for (let i = 0; i < 3; i++) block(-49.3 - i * 0.05, y, -47.2 + i * 0.1, 0.5, 0.22 + i * 0.05, 0.7, 0.1 * i, 1.1, HEX);
    room('g3');
    brazier(-61.8, -1, -47); brazier(-61.8, -1, -41);
    M.ink(stone(g1, 1.15), SURF.stone, 0.1).drum(-53.2, -1, -46.4, 0.8, 0.8, 1.1, 10, true); Z.circle(-53.2, -46.4, 0.8, -2, 0.1);   /* a fallen drum, to stand behind when it throws */
    band(-50.5, -48, -62.5, -48, 0.4, 0.6, [-56, -44]);
  }
  // ---- the lamp room: the guardian's, and the one bright room. Rays of gilt in its floor from the lamp's place, the lamp's cage hung dark under the dome, six niches of pale light
  {
    const c = cell('lamp'), y = L.y, P = c.pts; room('lamp');
    M.ink(0x6a665e, SURF.slab, 0.06).drum(L.x, y, L.z, 15.4, 15.4, 0.03, 56, true); M.ink(stone(c, 0.95), SURF.slab, 0.06).drum(L.x, y + 0.005, L.z, 14.9, 14.9, 0.03, 56, true);
    M.ink(0x6a665e, SURF.slab, 0.06).drum(L.x, y + 0.01, L.z, 2.2, 2.2, 0.03, 24, true); M.ink(0xfff0c8, SURF.gilt, 0).drum(L.x, y + 0.015, L.z, 1.5, 1.5, 0.03, 24, true);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r0 = 2.6, r1 = i % 2 ? 9.5 : 14.4, mx = L.x + Math.cos(a) * (r0 + r1) / 2, mz = L.z + Math.sin(a) * (r0 + r1) / 2; M.ink(0xe8d49a, SURF.gilt, 0).box(mx, y + 0.05, mz, (r1 - r0) / 2, 0.012, i % 2 ? 0.035 : 0.06, -a, 1); }
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; band(p[0], p[1], q[0], q[1], 7.1, 0.8, [L.x, L.z]); }
    for (let i = 0; i < 5; i++) {   /* (five: the sixth fell in the way in, and hung there as a black slab in the open door. Session 3872) */
      const a = (i + 0.5) / 6 * TAU + Math.PI / 6, x = L.x + Math.cos(a) * (L.ap - 0.25), z = L.z + Math.sin(a) * (L.ap - 0.25), yaw = -a + Math.PI / 2;
      M.ink(0x0e0d0f, 0, 0).box(x, y + 2.4, z, 0.7, 1.5, 0.12, yaw, 1); M.ink(0xfff2d0, SURF.gilt, 0).box(x - Math.cos(a) * 0.1, y + 1.3, z - Math.sin(a) * 0.1, 0.22, 0.34, 0.08, yaw, 1);
      if (i % 2 === 0) fire(x - Math.cos(a) * 0.5, y + 1.6, z - Math.sin(a) * 0.5, 0.7, { ring: true, color: [1.0, 0.93, 0.7] });
    }
    /* the lamp that the room is named for: its cage, empty, on a chain from the crown of the dome */
    chain(L.x, L.z, 15.8, 11.2);
    M.ink(0x1c1a1c, SURF.plain, 0.05).drum(L.x, 11.1, L.z, 1.3, 1.3, 0.1, 12, false).drum(L.x, 9.2, L.z, 1.3, 1.3, 0.1, 12, false).drum(L.x, 8.9, L.z, 0.2, 1.3, 0.3, 12, false);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.ink(0x1c1a1c, SURF.plain, 0.05).box(L.x + Math.cos(a) * 1.28, 10.15, L.z + Math.sin(a) * 1.28, 0.04, 0.95, 0.04); }
  }
  // ---- the shaft: a balcony with what is left of its wall, the forge's light coming up, chains down into it, and across it a ledge with a brazier lit
  {
    room('d1');
    for (const x of [-79.6, -80.8, -82]) block(x, -1, -19.85, 0.55, x === -82 ? 0.22 : 0.5, 0.3, 0, 1.05, 0x6a5a50);   /* what is left of its wall, on the east: the west is open to the ledge below, and the middle to the far side */
    band(-79, -23, -79, -19.6, 0.4, 0.6, [-84, -21]); band(-89, -23, -89, -19.6, 0.4, 0.6, [-84, -21]);
    room('d3');
    M.ink(0xff8a30, SURF.ember, 0); Q([-88.97, -8.9, -15.3], [-88.97, -8.9, -10.2], [-88.97, -8.55, -10.2], [-88.97, -8.55, -15.3], [-84, -8, -12]);
    /* a grate in the floor, and the fire under it */
    M.ink(0xff7a20, SURF.ember, 0).box(-84, -8.99, -13, 1.3, 0.01, 1.3); for (let i = -2; i <= 2; i++) M.ink(0x18161a, SURF.plain, 0.05).box(-84 + i * 0.52, -8.96, -13, 0.07, 0.03, 1.36).box(-84, -8.96, -13 + i * 0.52, 1.36, 0.03, 0.07);
    fire(-84, -8.4, -13, 1.2);
    for (const [x, z, y] of [[-81.2, -16.4, -5.5], [-86.2, -12.2, -3.2], [-82.4, -12.8, -6.4]]) chain(x, z, 6, y);
    room('far');
    brazier(-84.9, -1, -7.3); band(-86, -6.5, -79, -6.5, 0.6, 0.6, [-83, -8]);
  }
  // ---- the quench: black water, the seam's glow under it where it is deepest, a sluice at the head of it that fell half shut
  {
    room('q1');
    for (const z of [-13.75, -10.25]) M.ink(0x3a3836, SURF.slab, 0.1).box(-70.6, -6.8, z, 0.3, 2.2, 0.25);
    M.ink(0x2a2624, SURF.slab, 0.1).box(-70.6, -5.5, -12, 0.2, 0.9, 1.5, 0, 0.8);
    room('q2');
    for (let i = 0; i < 9; i++) { const x = -61.4 + i * 0.95, z = -12 + Math.sin(i * 1.9) * 0.9; M.ink(0xff8a30, SURF.ember, 0).box(x, -11.59, z, 0.5, 0.012, 0.07 + (i % 3) * 0.04, Math.sin(i * 2.3) * 0.5, 1); }
    for (const x of [-66.5, -48.5]) fire(x, -9.1, -12, 0.5, { ring: true, color: [0.3, 0.9, 0.8] });
    room('q3');
    band(-44.5, -14, -36.5, -14, -7.6, 0.55, [-40, -12]); band(-44.5, -10, -36.5, -10, -7.6, 0.55, [-40, -12]);
  }
  // ---- the last door's room: three braziers, the last door lit, and in its north wall the store's door
  {
    room('ante');
    brazier(-34.6, -9, -18.6); brazier(-34.6, -9, -9.4); brazier(-25.4, -9, -9.4);
    M.ink(0x2c2a30, SURF.slab, 0.1).box(-32.5, -6.6, -8.12, 0.45, 2.4, 0.14, 0, 0.8).box(-27.5, -6.6, -8.12, 0.45, 2.4, 0.14, 0, 0.8).box(-30, -3.95, -8.12, 2.95, 0.3, 0.14, 0, 0.9);
    band(-32.9, -8.3, -32.1, -8.3, -8.6, 4.0, [-30, -14], SURF.script); band(-27.9, -8.3, -27.1, -8.3, -8.6, 4.0, [-30, -14], SURF.script);
    /* the store: racks down each side, bare but for a few staves, and a box at the end */
    room('store');
    for (const sx of [-1, 1]) { const x = -30 + sx * 2.6; M.ink(0x2a2018, SURF.wood, 0.12).box(x, -8.0, -23.5, 0.3, 0.04, 2.2).box(x, -7.1, -23.5, 0.3, 0.04, 2.2); for (const z of [-25.6, -23.5, -21.4]) M.ink(0x2a2018, SURF.wood, 0.12).box(x, -7.8, z, 0.3, 1.2, 0.06); Z.box(x, -23.5, 0.34, 2.25, 0, -10, -6.6);
      for (let i = 0; i < 3; i++) M.ink(0x3a3026, SURF.wood, 0.15).box(x - sx * 0.1, -7.2, -24.9 + i * 0.5 + (sx > 0 ? 1.4 : 0), 0.025, 0.85, 0.025, 0, 0.9); }
  }
  // ---- the cold forge: a ring in its floor, eight ribs going up the flue with a ledge of stone at every ten metres, and in the four
  // slant walls the places of its keepers. What glows here is `flueLight`'s
  {
    const c = cell('forge'), y = F.y, P = c.pts, W = out.day = glowMesher(3934); room('forge');
    M.ink(0x2c2d30, SURF.slab, 0.06).drum(F.x, y, F.z, 16.9, 16.9, 0.03, 56, true); M.ink(stone(c, 0.95), SURF.slab, 0.06).drum(F.x, y + 0.005, F.z, 16.3, 16.3, 0.03, 56, true);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]), yaw = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
      const r = Math.hypot(p[0] - F.x, p[1] - F.z), ux = (p[0] - F.x) / r, uz = (p[1] - F.z) / r, rx = p[0] - ux * 0.35, rz = p[1] - uz * 0.35;
      /* a rib in each corner, from the floor to the head of the flue */
      M.ink(stone(c, 0.8), SURF.slab, 0.08).drum(rx, y, rz, 1.0, 0.86, 1.1, 8, true); M.ink(stone(c, 0.95), SURF.stone, 0.08).drum(rx, y + 1.1, rz, 0.66, 0.6, F.top - y - 1.1, 8, false); Z.circle(rx, rz, 0.92, y - 1, y + 1.1); Z.circle(rx, rz, 0.66, y - 1, F.top);
      /* the ledges between them, drawn in as the flue goes up */
      for (const [h, d] of [[9.6, 0.42], [18.4, 0.6], [26.6, 0.9]]) { const k = 1 - d / F.ap; M.ink(stone(c, 0.85), SURF.slab, 0.08).box(F.x + (mx - F.x) * k, y + h, F.z + (mz - F.z) * k, l / 2, 0.34, d, yaw, 0.85); }
    }
    /* the head of the flue: day, a long way up, between bars */
    W.glow(0.7).box(F.x, F.top - 0.1, F.z, 4.7, 0.05, 4.7);
    for (let i = -4; i <= 4; i++) M.ink(0x121214, SURF.plain, 0).box(F.x + i * 1.15, F.top - 0.28, F.z, 0.1, 0.12, 4.9).box(F.x, F.top - 0.42, F.z + i * 1.15, 4.9, 0.1, 0.08);
    for (const s of [-1, 1]) M.ink(stone(c, 0.8), SURF.slab, 0.06).box(F.x + s * 5.1, F.top - 0.4, F.z, 0.45, 0.4, 5.5).box(F.x, F.top - 0.4, F.z + s * 5.1, 5.5, 0.4, 0.45);
    /* where the hood hung: four chains, and nothing on them */
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; chain(F.x + Math.cos(a) * 14.6, F.z + Math.sin(a) * 14.6, F.top, y + [11.5, 14, 10.4, 16.8][i]); }
    /* two quench troughs against the west wall, dry, and an anvil stone against the east, each hard by the wall */
    for (const z of [F.z - 4.6, F.z + 4.6]) { M.ink(0x2c2c2e, SURF.slab, 0.1).box(F.x - F.ap + 0.75, y + 0.4, z, 0.6, 0.4, 1.5, 0, 0.85); M.ink(0x0a0b0c, SURF.plain, 0).box(F.x - F.ap + 0.75, y + 0.79, z, 0.45, 0.03, 1.35); Z.box(F.x - F.ap + 0.75, z, 0.62, 1.52, 0, y - 1, y + 0.82); }
    M.ink(0x242426, SURF.slab, 0.1).box(F.x + F.ap - 0.9, y + 0.45, F.z, 0.7, 0.45, 1.0, 0, 0.85).box(F.x + F.ap - 0.9, y + 1.0, F.z, 0.5, 0.12, 1.25, 0, 0.9); Z.box(F.x + F.ap - 0.9, F.z, 0.72, 1.27, 0, y - 1, y + 1.14);
    /* the four keepers' places: a step and a block in each slant wall, its writing over it. On three of them lies what is left of one, a
       suit of plate that came apart where it stood, and its hammer; the fourth is empty, and he is out on the floor */
    for (const K of KEEPERS) {
      const { x, z, yaw } = K; M.at(x, y, z, yaw);
      M.ink(stone(c, 0.8), SURF.slab, 0.08).box(0, 0.14, 0, 1.5, 0.14, 1.15, 0, 0.9).ink(stone(c, 1.0), SURF.stone, 0.08).box(0, 0.5, 0.2, 1.05, 0.24, 0.8, 0, 0.92);
      M.ink(0x1d1e21, SURF.plain, 0).box(0, 2.9, 1.12, 1.25, 2.1, 0.05); M.ink(stone(c, 1.05), SURF.slab, 0.08).box(-1.42, 2.9, 1.0, 0.17, 2.2, 0.2).box(1.42, 2.9, 1.0, 0.17, 2.2, 0.2).box(0, 5.2, 1.0, 1.62, 0.2, 0.24);
      Z.box(x, z, 1.5, 1.15, yaw, y - 1, y + 0.28); Z.floor(x, z, 1.5, 1.15, yaw, y + 0.28); { const s = Math.sin(yaw), k = Math.cos(yaw); Z.box(x + s * 0.2, z + k * 0.2, 1.05, 0.8, yaw, y - 1, y + 0.74); Z.floor(x + s * 0.2, z + k * 0.2, 1.05, 0.8, yaw, y + 0.74); }
      if (K.fell) {
        const steel = [0x34373c, 0x2c2f33, 0x3a3d42][K.i % 3], bronze = 0x5a4a30, t = K.i * 1.7;
        M.ink(steel, SURF.plain, 0.1).drum(-0.25, 0.74, 0.1, 0.42, 0.3, 0.42, 9, true).drum(0.42, 0.74, 0.42, 0.21, 0.17, 0.3, 8, true).log(0.5, 0.86, -0.25, 0.12, 0.3, 7, t).log(-0.62, 0.84, 0.45, 0.1, 0.28, 7, t + 1.1).log(0.05, 0.84, -0.38, 0.11, 0.26, 7, t + 2.4);
        M.ink(bronze, SURF.plain, 0.1).drum(-0.25, 1.14, 0.1, 0.31, 0.33, 0.05, 9, true).drum(0.42, 0.72, 0.42, 0.23, 0.23, 0.05, 8, false);
        M.ink(steel, SURF.plain, 0.1).log(-0.75, 0.42, -0.75, 0.13, 0.26, 7, t + 0.6).log(0.9, 0.36, -0.8, 0.1, 0.3, 7, 2.2);
        M.ink(0x2a2018, SURF.wood, 0.1).log(0.1, 0.34, -0.98, 0.045, 0.95, 6, 0.12 + K.i * 0.05); M.ink(steel, SURF.plain, 0.08).drum(1.05, 0.28, -0.98, 0.24, 0.24, 0.34, 8, true);
      }
      M.at(0, 0, 0);
    }
  }
  // ---- the vault: a low dais for what was kept, coffers of stone down each side with their lids off or broken, and the stair out with the day at its head
  {
    const y = -9; room('vault');
    M.ink(0x57534e, SURF.slab, 0.08).box(-30, y + 0.1, 44.6, 2.2, 0.1, 1.1, 0, 0.8); Z.floor(-30, 44.6, 2.2, 1.1, 0, y + 0.2);
    band(-36.5, 46, -23.5, 46, y + 3.6, 0.1, [-30, 41], SURF.gilt, 0xe8d49a); band(-33, 46, -27, 46, y + 0.5, 2.6, [-30, 41]);
    brazier(-35.6, y, 37.4); brazier(-24.4, y, 37.4);
    for (const [x, z, open] of [[-36.1, 40, 1], [-36.1, 42.4, 0], [-36.1, 44.8, 1], [-23.9, 44.8, 0]]) {
      M.ink(0x6a624e, SURF.slab, 0.1).box(x, y + 0.36, z, 0.6, 0.36, 0.85, 0, 0.85); Z.box(x, z, 0.62, 0.87, 0, y - 1, y + 0.9);
      if (open) { M.ink(0x1a1612, SURF.plain, 0).box(x, y + 0.725, z, 0.46, 0.01, 0.7); M.ink(0x6a624e, SURF.slab, 0.1).box(x + (x < -30 ? 0.95 : -0.95), y + 0.3, z + 0.3, 0.09, 0.3, 0.8, 0.25, 0.85); }
      else { M.ink(0x7a7058, SURF.slab, 0.1).box(x, y + 0.8, z, 0.66, 0.08, 0.9, 0, 0.9); M.ink(0xe8d49a, SURF.gilt, 0).box(x, y + 0.885, z, 0.3, 0.008, 0.3); }
    }
    M.ink(0xffffff, SURF.pane, 0); Q([-20.03, -7.6, 40.1], [-20.03, -7.6, 42.3], [-20.03, -4.1, 42.3], [-20.03, -4.1, 40.1], [-22, -7, 41.2]);
    fire(-20.8, -6.2, 41.2, 0.7, { ring: true, color: [0.9, 0.9, 0.84] });
    out.spots.push({ id: 'gate2-up', zone: 'gate2', x: -21.2, z: 41.2, r: 1.7, label: 'Climb out to the meadow', door: true, act: (s, play) => play.enterZone('deepwood', OUTSIDE.back) });
  }
}

/* the air, room by room: [amb, its strength, the ground's bounce, the fog and its thickness, the key and its strength, fill] */
const mood = (amb, ambI, gnd, fog, fogD, key, keyI, fill) => ({ amb, ambI, gnd, fog, fogD, key, keyI, fill });
const MOODS = {
  day: mood([0.5, 0.56, 0.5], 1.2, [0.12, 0.14, 0.1], [0.03, 0.036, 0.03], 0.006, [0.9, 0.95, 1.0], 0.7, 1),          // the stair: the door's daylight
  warm: mood([0.46, 0.4, 0.36], 1.15, [0.17, 0.11, 0.07], [0.02, 0.013, 0.01], 0.0062, [1.0, 0.6, 0.3], 0.8, 0.9),      // the landing: its braziers
  sky: mood([0.42, 0.47, 0.58], 1.6, [0.12, 0.13, 0.15], [0.03, 0.04, 0.06], 0.005, [0.8, 0.88, 1.0], 1.1, 1),         // the court: the open sky
  dark: mood([0.24, 0.24, 0.34], 0.62, [0.04, 0.04, 0.05], [0.004, 0.004, 0.008], 0.016, [0.5, 0.55, 0.8], 0.12, 0.3),    // the fallen hall: wants a torch
  pale: mood([0.7, 0.66, 0.52], 2.1, [0.2, 0.18, 0.12], [0.05, 0.045, 0.03], 0.004, [1.0, 0.92, 0.7], 1.0, 1),         // the lamp room: bright
  shaft: mood([0.5, 0.3, 0.2], 1.15, [0.3, 0.1, 0.03], [0.05, 0.018, 0.006], 0.012, [1.0, 0.45, 0.15], 0.5, 0.6),    // the shaft: lit from below
  wet: mood([0.14, 0.3, 0.3], 0.6, [0.03, 0.08, 0.08], [0.004, 0.02, 0.02], 0.02, [0.3, 0.8, 0.7], 0.25, 0.5),          // the quench: black water
  hot: mood([0.5, 0.36, 0.26], 1.15, [0.2, 0.1, 0.05], [0.03, 0.014, 0.008], 0.007, [1.0, 0.55, 0.25], 0.85, 0.9),      // the last door's room
  still: mood([0.4, 0.44, 0.52], 1.3, [0.08, 0.085, 0.1], [0.018, 0.021, 0.027], 0.007, [0.78, 0.86, 1.0], 0.75, 0.85),   // the cold forge: the day from its flue
  wind: mood([0.54, 0.58, 0.64], 2.0, [0.14, 0.15, 0.165], [0.034, 0.038, 0.044], 0.005, [0.86, 0.92, 1.0], 1.1, 1),      // and with its writing lit, from when he takes up his hammer
  vault: mood([0.56, 0.5, 0.36], 1.4, [0.2, 0.16, 0.08], [0.03, 0.027, 0.018], 0.005, [1.0, 0.85, 0.5], 0.9, 1),        // the vault: gold
};

// ---- what closes and opens: the two slabs that stand while a guard lives, and the barred door
const SHUT = [];
function shutters(group) {
  const Z = Zones.gate2;
  const slab = (name, x, z, hx, hz, y, h, on, glow) => {   /* `glow`: its writing in the amber of the place; 'wind', in the Warden's white (Session 3934) */
    const M = new Mesher(9100 + SHUT.length); let lit = null; M.at(0, 0, 0);
    M.ink(0x3a3836, SURF.slab, 0.08).box(x, y + h / 2, z, hx, h / 2, hz, 0, 0.8);
    if (glow === 'wind') { const W = glowMesher(3950); W.glow(0.55, true, 0, 0.12); for (const s of [-1, 1]) W.box(x, y + h / 2, z + s * hz, hx * 0.72, h / 2 - 0.5, 0.02); const w = W.mesh('gate2:' + name + '-writing'); w.material = glowMaterial('wind'); w.castShadow = false; lit = w; }
    else if (glow) { const along = hx > hz; M.ink(0xffa040, SURF.script, 0); for (const s of [-1, 1]) { if (along) M.quad([x - hx * 0.7, y + 0.5, z + s * (hz + 0.02)], [x + hx * 0.7, y + 0.5, z + s * (hz + 0.02)], [x + hx * 0.7, y + h - 0.5, z + s * (hz + 0.02)], [x - hx * 0.7, y + h - 0.5, z + s * (hz + 0.02)]); else M.quad([x + s * (hx + 0.02), y + 0.5, z - hz * 0.7], [x + s * (hx + 0.02), y + 0.5, z + hz * 0.7], [x + s * (hx + 0.02), y + h - 0.5, z + hz * 0.7], [x + s * (hx + 0.02), y + h - 0.5, z - hz * 0.7]); } }
    else { M.ink(0x2a2018, SURF.wood, 0.1).box(x - hx - 0.08, y + 1.3, z, 0.08, 0.11, hz * 0.96, 0, 0.9); }   /* the bar, on the side it is lifted from */
    const mesh = M.mesh('gate2:' + name); mesh.castShadow = false; if (lit) mesh.add(lit); group.add(mesh);
    SHUT.push({ name, mesh, box: Z.box(x, z, hx, hz, 0, y - 1, y + h), on, x, y, z });
  };
  slab('seal-gargoyle', GATE2.seal.gargoyle.x, GATE2.seal.gargoyle.z, 0.35, 1.5, -3, 3.6, () => !down(GATE2.ids.gargoyle), false);
  slab('seal-guardian', GATE2.seal.guardian.x, GATE2.seal.guardian.z, 1.5, 0.35, -1, 3.6, () => !down(GATE2.ids.guardian), true);
  slab('seal-boss', GATE2.seal.boss.x, GATE2.seal.boss.z, 1.5, 0.35, -9, 4, () => !down(GATE2.ids.boss), 'wind');
  slab('bar', GATE2.bar.x, GATE2.bar.z, 0.3, 1.5, -3, 3.4, () => !flag(GATE2.flags.bar), false);
  slab('store', GATE2.store.x, GATE2.store.z, 1.2, 0.22, -9, 2.8, () => !S.w.flags[GATE2.store.flag], false);
}
/* beaten: the world's row says so, or it has this moment fallen (the row is written after its death is told) */
const down = (id) => !!S.w.dead[id] || G.foes.some((f) => f.id === id && f.dead);
/* each stands or is gone as the world's row says; one that goes while you are in here is heard to go */
export function syncGate2(heard) {
  for (const s of SHUT) { const on = s.on(); if (heard && !on && s.mesh.visible && G.zone === 'gate2') { say('door', _a.set(s.x, s.y, s.z)); G.fx?.dust(_a.set(s.x, s.y + 0.2, s.z), 16); } s.mesh.visible = on; s.box.dead = !on; }
}

// ---- the court of the gods, as a gargoyle's court (actors/gargoyle.js builds one of its own for its jump-in, on a
// hilltop in the vale, and that one is left where it is: this is its like, made of this place's stone, with that
// one's six gods). Seven places: six gods on plinths in a ring, and in the middle the place that was made for a
// statue and has none. North of it a small gate that leads nowhere, and on its shoulder the watcher, which is not a
// statue. Two broken pillars it goes up onto to mend, each with a fallen drum beside it to stand on. Everything here
// is solid, and all of it is cover from what comes down out of the air
const GODS = { ring: 12.5, n: 6, plinth: 1.2, wake: 15, keep: 17.4, perches: [[-8.5, -6.5], [8.5, -6.5]], arch: { z: -6.2, spring: 2.76, ri: 1.5, hz: 0.55, top: 4.98 } /* the last as actors/gargoyle.js's `ARCH`, which its `SEAT` is measured from */ };
function courtOfGods(group) {
  const Z = Zones.gate2, y = C.y, M = new Mesher(34371), R = rng('gate2:gods'), col = (k = 1) => new THREE.Color(0x6f7377).multiplyScalar(k * R.range(0.9, 1.08)).getHex();
  /* the seventh place, empty: two steps and a block, a metre and a half in all. It is the gargoyle's `home`, the middle of its fight */
  M.ink(col(0.9), SURF.slab, 0.08).drum(C.x, y, C.z, 2.3, 2.3, 0.25, 12, true).drum(C.x, y + 0.25, C.z, 1.7, 1.7, 0.25, 12, true);
  M.ink(col(1.0), SURF.carved, 0.08).drum(C.x, y + 0.5, C.z, 1.15, 1.1, 1.0, 8, true);
  Z.circle(C.x, C.z, 1.15, y - 1, y + 1.5); Z.floor(C.x, C.z, 1.7, 1.7, 0, y + 0.5);
  /* the six gods, each on a plinth and looking at the middle: the carvings are actors/gargoyle.js's own (`godsMesh`;
     Session 3424's Sea, Sky, Beasts, Weaver, Stone and Hearth), so that the gods here are the gods there */
  const six = [];
  for (let i = 0; i < GODS.n; i++) {
    const a = (45 + i * 60) / 360 * TAU, x = C.x + Math.cos(a) * GODS.ring, z = C.z + Math.sin(a) * GODS.ring, yaw = Math.atan2(-(C.x - x), -(C.z - z)), h = GODS.plinth;
    M.at(x, y, z, yaw);
    M.ink(col(0.88), SURF.slab, 0.08).box(0, 0.15, 0, 0.92, 0.15, 0.92).ink(col(0.95), SURF.stone, 0.08).box(0, 0.3 + (h - 0.3) / 2, 0, 0.72, (h - 0.3) / 2, 0.72);
    six.push([x, y + h, z, yaw, i, h, 0.74]);
    Z.box(x, z, 0.82, 0.82, yaw, y - 1, y + h + (i === 4 ? 2.6 : 2.1));
  }
  /* the small gate north of the middle place, a doorway that leads nowhere: two piers and a round arch under a flat
     top. The gargoyle sleeps on its west shoulder (its own module's `SEAT`: 1.95 m west and 6.2 m north of its `home`,
     4.98 m up), looking at the way in */
  {
    M.at(0, 0, 0);
    const A = GODS.arch, az = C.z + A.z, N = 12, T = y + A.top, S = y + A.spring;
    for (const sx of [-1, 1]) {
      M.ink(col(0.9), SURF.slab, 0.08).box(C.x + sx * 1.95, y + 0.14, az, 0.6, 0.14, A.hz + 0.12);
      M.ink(col(1.0), SURF.stone, 0.08).box(C.x + sx * 1.95, y + 0.28 + (A.top - 0.28) / 2, az, 0.45, (A.top - 0.28) / 2, A.hz);
      Z.box(C.x + sx * 1.95, az, 0.5, A.hz + 0.05, 0, y - 1, T);
    }
    const P = (th, up, sz) => [C.x + A.ri * Math.cos(th), up ? T : S + A.ri * Math.sin(th), az + sz * A.hz];
    M.ink(col(1.04), SURF.stone, 0.08);
    for (let i = 0; i < N; i++) {
      const t0 = Math.PI * i / N, t1 = Math.PI * (i + 1) / N;
      M.quad(P(t0, 1, 1), P(t1, 1, 1), P(t1, 0, 1), P(t0, 0, 1)); M.quad(P(t1, 1, -1), P(t0, 1, -1), P(t0, 0, -1), P(t1, 0, -1));   /* the two faces over the opening */
      M.ink(col(0.8), SURF.stone, 0.08).quad(P(t1, 0, -1), P(t0, 0, -1), P(t0, 0, 1), P(t1, 0, 1), 0.7, 0.7, 0.7, 0.7); M.ink(col(1.04), SURF.stone, 0.08);   /* and the underside of the arch */
    }
    M.ink(col(1.1), SURF.slab, 0.08).quad([C.x - A.ri, T, az + A.hz], [C.x + A.ri, T, az + A.hz], [C.x + A.ri, T, az - A.hz], [C.x - A.ri, T, az - A.hz]);
    M.ink(0x2e2924, SURF.etched, 0).quad([C.x - 1.2, T - 0.5, az + A.hz + 0.01], [C.x + 1.2, T - 0.5, az + A.hz + 0.01], [C.x + 1.2, T - 0.14, az + A.hz + 0.01], [C.x - 1.2, T - 0.14, az + A.hz + 0.01]);
    Z.box(C.x, az, A.ri, A.hz + 0.05, 0, S + 1.1, T);   /* the stone over the opening: one walks under it */
  }
  M.at(0, 0, 0);
  const mesh = M.mesh('gate2:gods'); mesh.castShadow = false; group.add(mesh);
  const gods = godsMesh(six); gods.name = 'gate2:six'; gods.castShadow = false; group.add(gods);
  /* the two it mends on: each whole or fallen, a mesh of its own and a solid of its own, as its module's are */
  const H = GG.perch.top, pillars = GODS.perches.map(([lx, lz], i) => {
    const W = new Mesher(34372 + i), Fm = new Mesher(34375 + i), x = C.x + lx, z = C.z + lz, P = { x, z, top: y + H, dead: false, cracks: 0 };
    W.ink(col(0.9), SURF.slab, 0.1).box(x, y + 0.14, z, 0.82, 0.14, 0.82); let t = y + 0.28;
    while (t < y + H - 0.01) { const d = Math.min(0.8, y + H - t); W.ink(col(1.05), SURF.stone, 0.12).drum(x + R.range(-0.03, 0.03), t, z + R.range(-0.03, 0.03), 0.6, 0.58, d, 12, true); t += d; }
    Fm.ink(col(0.9), SURF.slab, 0.1).box(x, y + 0.14, z, 0.82, 0.14, 0.82); Fm.ink(col(1.05), SURF.stone, 0.12).drum(x, y + 0.28, z, 0.6, 0.55, 0.5, 12, true);
    for (let n = 0; n < 3; n++) { const a = R.range(0, TAU), r = 1.3 + n * 0.5; Fm.ink(col(1), SURF.stone, 0.12).log(x + Math.cos(a) * r, y + 0.42, z + Math.sin(a) * r, 0.42, 0.38, 10, R.range(0, 3)); }
    P.whole = W.mesh('gate2:perch'); P.fallen = Fm.mesh('gate2:perch-fallen'); P.whole.castShadow = P.fallen.castShadow = false; P.fallen.visible = false; group.add(P.whole); group.add(P.fallen);
    P.col = Z.circle(x, z, 0.68, y, y + H);
    /* the drum that fell from it, on end on the side the court's middle is: a step up, from which a blade reaches the top */
    const bx = x - Math.sign(lx) * 1.75, bz = z + 0.5, D = new Mesher(34378 + i); D.ink(col(1), SURF.stone, 0.12).drum(bx, y, bz, 0.66, 0.64, 1.1, 12, true); const dm = D.mesh('gate2:perch-drum'); dm.castShadow = false; group.add(dm);
    Z.floor(bx, bz, 0.62, 0.62, 0, y + 1.1); Z.box(bx, bz, 0.62, 0.62, 0, y, y + 1.08);
    return P;
  });
  COURTS[GATE2.ids.gargoyle] = { top: y, pillars, wake: GODS.wake, show(on) { if (on) this.mend(); }, mend() { for (const P of pillars) { P.dead = false; P.cracks = 0; P.whole.visible = true; P.fallen.visible = false; P.col.dead = false; } } };
}
/* a flyer keeps its own height and asks the ground only that it is not under it: over this place's rock that answer is
   the rock's top. So the one that flies here is kept over the court's floor, a body's width inside its columns */
function keepInCourt() {
  const f = G.foes.find((e) => e.id === GATE2.ids.gargoyle); if (!f || f.kept) return; f.kept = true;
  const phys = f.physics; f.physics = (dt) => { phys(dt); const dx = f.pos.x - C.x, dz = f.pos.z - C.z, l = Math.hypot(dx, dz); if (l > GODS.keep) { f.pos.x = C.x + dx / l * GODS.keep; f.pos.z = C.z + dz / l * GODS.keep; } if (f.pos.y > C.y + C.top - 3) f.pos.y = C.y + C.top - 3; };
}

// ---- the Warden's room (Session 3934)
const boss = () => G.foes.find((f) => f.id === GATE2.ids.boss);
/* DRAFTS, all four: what is cut over each keeper's place. The first three were let go; the last has not been */
const WALL = [
  'A name, in the old script, and strokes for the years. Forty, and a line drawn under them.',
  'A name, and strokes for the years. A hundred and twelve, and a line drawn under them.',
  'A name, and strokes for the years. You lose count past two hundred. There is a line drawn under them.',
  'There was a name here. It has been worn away, as a step is, by a hand laid on it. The strokes after it go down the wall to the floor, and there is no line under them.',
];
/* what glows in the flue, in the white of the wind (world/glow.js): the writing between the ribs, in four heights with a light each. Asleep,
   the lowest shows by a thread. As he takes up his hammer they come up one after the other, from the floor; they burn while he fights,
   dimmer in turn as his health goes, and go out with him from the top down */
const FLUE = [[1.2, 7.4], [10.6, 6.8], [19.4, 6.2], [27.6, 3.0]];
function flueLight(group) {
  const c = CELLS.find((q) => q.id === 'forge'), P = c.pts, mats = FLUE.map(([h, t], n) => {
    const W = glowMesher(3934 + n); W.at(0, 0, 0);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], ux = (q[0] - p[0]), uz = (q[1] - p[1]), l = Math.hypot(ux, uz), yaw = Math.atan2(-uz, ux), square = Math.abs(ux) < 0.01 * l || Math.abs(uz) < 0.01 * l;
      /* two slots a wall, either side of its door or its keeper; and by the lowest of the slant ones, a line of writing over the keeper's place */
      for (const t0 of [0.17, 0.83]) W.glow(1, true, 0, 0.16).box(p[0] + ux * t0, F.y + h + t / 2, p[1] + uz * t0, 0.24, t / 2, 0.05, yaw);
      /* and a line of it round the flue under each ledge, the head of that height */
      if (n < 3) { const k = 1 - 2 * [0.42, 0.6, 0.9][n] / F.ap; W.glow(0.7, true, 0, 0.1).box(F.x + ((p[0] + q[0]) / 2 - F.x) * k, F.y + [9.6, 18.4, 26.6][n], F.z + ((p[1] + q[1]) / 2 - F.z) * k, l / 2 * k, 0.24, 0.03, yaw); }
      if (!n && !square) W.glow(0.8, true, 0, 0.12).box(F.x + ((p[0] + q[0]) / 2 - F.x) * 0.985, F.y + 5.9, F.z + ((p[1] + q[1]) / 2 - F.z) * 0.985, 1.3, 0.26, 0.05, yaw);
    }
    const mat = glowMaterial('wind', 'gate2:flue' + n), m = W.mesh('gate2:flue' + n); m.material = mat; m.castShadow = false; group.add(m);
    const col = mat.userData.col, full = col.clone(); return { col, full, k: -1, h: 0 };
  });
  let t = 0;
  const set = (m, k) => { if (Math.abs(k - m.k) < 0.004) return; m.k = k; m.col.copy(m.full).multiplyScalar(k); };
  mats.forEach((m, i) => set(m, i ? 0 : 0.1));
  return (dt) => {
    const f = boss(), up = !!f && !f.dead && f.ai === 'fight'; t = up ? t + dt : 0;
    mats.forEach((m, i) => { const want = up ? (t > 0.25 + i * 0.42 ? 0.95 - 0.5 * Math.max(0, Math.min(1, (i + 1) - 4 * f.hp / f.hpMax)) : m.k) : i ? 0 : 0.1; set(m, m.k + (want - m.k) * Math.min(1, dt * (up ? 5 : 2.2 - (3 - i) * 0.4))); });
    return up;
  };
}
/* he does not leave the room he keeps: he is held inside its walls. The doorway is still his, since he reaches into it. One who goes back out through it into the passage is not
   followed and cannot shoot him from there: he goes and stands beside the doorway, out of their sight, and what he has lost he has still lost. Only half a minute out of his sight
   has him go back to his place and be whole (it was five seconds, and one who shoots steps back that far without meaning to: Session 3971); and so has leaving the gate */
const ASIDE = { x: 6.5, z: 2.8, gone: 30 };
export const inForge = (x, z, m = 0) => { const dx = Math.abs(x - F.x), dz = Math.abs(z - F.z), a = F.ap - m; return dx <= a && dz <= a && (dx + dz) * Math.SQRT1_2 <= a; };
function keepInForge() {
  const f = boss(); if (!f || f.kept) return; f.kept = true; let out = 0;
  const shy = f.shy.bind(f); f.shy = (tg) => shy(tg) || !!(f.off && tg && !inForge(tg.pos.x, tg.pos.z, -1.5));   /* gone home, he is not drawn out again by one still in the passage */
  const beyond = (tg) => !!tg && !inForge(tg.pos.x, tg.pos.z, -3.2), was = f.k.think;
  f.k = { ...f.k, think: (e, dt, tg, d) => {
    if (e !== f || f.ai !== 'fight' || f.act || f.mode !== 'move' || f.iframe || f.aloft || !beyond(tg)) return was ? was(e, dt, tg, d) : false;
    const x = F.x + (f.pos.x < F.x ? -ASIDE.x : ASIDE.x), z = F.z - F.ap + ASIDE.z;
    if (Math.hypot(x - f.pos.x, z - f.pos.z) > 0.6) f.steer(x, z, f.k.run, dt); else { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - F.x, f.pos.z - (F.z - F.ap)), f.turn, dt); }
    return true;
  } };
  const phys = f.physics.bind(f); f.physics = (dt) => {
    phys(dt); const r = f.radius + 0.1, a = F.ap - r; let dx = Math.max(-a, Math.min(a, f.pos.x - F.x)), dz = Math.max(-a, Math.min(a, f.pos.z - F.z)); const over = (Math.abs(dx) + Math.abs(dz)) * Math.SQRT1_2 - a;
    if (over > 0) { dx -= Math.sign(dx) * over * Math.SQRT1_2; dz -= Math.sign(dz) * over * Math.SQRT1_2; } f.pos.x = F.x + dx; f.pos.z = F.z + dz;
    const tg = f.ai === 'fight' ? targetOf(f) : null; if (!beyond(tg)) out = 0; else if (!Zones.gate2.sight(f.pos.x, f.pos.y + 2, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z) && (out += dt) > ASIDE.gone) { out = 0; f.drawOff(tg); }
  };
}

/* where its doors come out, in the Deepwood: set by the outside when it is built (world/gate2ruin.js) */
export const OUTSIDE = { door: { x: 0, z: 0, yaw: Math.PI, name: 'The Greenmeadow' }, back: { x: 0, z: 0, yaw: 0, name: 'The Greenmeadow' } };

/* Built with the Deepwood (world/gate2ruin.js calls this from the region's `build`): the rooms into a group of their
   own, hidden until you are in them (game/play.js, `showZone`, by `G.rooms`), and what the game must know of them */
export function* buildGate2(scene) {
  const Z = Zones.gate2;
  const M = new Mesher(3437), out = { fires: [], spots: [], chests: CHESTS };
  M.at(0, 0, 0); draw(M, out); yield;
  const mesh = M.mesh('gate2'); mesh.castShadow = false;
  const g = new THREE.Group(); g.name = 'gate2'; g.add(mesh); { const day = out.day.mesh('gate2:flue-day'); day.material = glowMaterial('wind'); day.castShadow = false; g.add(day); delete out.day; } g.visible = false; scene.add(g);
  yield; shutters(g); courtOfGods(g); yield;
  /* the barred door, from its two sides: lifted from the west, and from the landing only tried */
  out.spots.push({ id: 'gate2-bar', zone: 'gate2', x: GATE2.bar.x - 1.3, z: GATE2.bar.z, r: 1.6, label: 'Lift the bar', when: () => !flag(GATE2.flags.bar), act: () => { setFlag(GATE2.flags.bar); syncGate2(true); G.emit('save'); } });
  out.spots.push({ id: 'gate2-barred', zone: 'gate2', x: GATE2.bar.x + 1.3, z: GATE2.bar.z, r: 1.6, label: 'Try the door', when: () => !flag(GATE2.flags.bar), act: () => { G.emit('note', 'Barred, from the other side.'); say('deny'); } });
  /* the store's door: the lock game (ui/lock.js), as a chest's is asked, and remembered in the world's row */
  out.spots.push({ id: 'gate2-lock', zone: 'gate2', x: GATE2.store.x, z: GATE2.store.z + 1.2, r: 1.6, label: 'Pick the lock', when: () => !S.w.flags[GATE2.store.flag],
    act: () => G.Panels.open('lock', { id: 'door:gate2-store', tier: GATE2.store.tier, picks: count('lockpick'), snap() { take('lockpick'); }, done(opened) { if (opened) { setFlag(GATE2.store.flag); syncGate2(true); } G.emit('save'); } }) });
  /* the quench's water: a dark sheet over the flooded stretch, drawn after the stone */
  { const [x0, x1] = QUENCH.x, geo = new THREE.PlaneGeometry(x1 - x0, 4); geo.rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x06171a, transparent: true, opacity: 0.8, depthWrite: false })); w.position.set((x0 + x1) / 2, QUENCH.top, -12); w.name = 'gate2:water'; w.renderOrder = 2; g.add(w); }
  const flue = flueLight(g);
  for (const K of KEEPERS) out.spots.push({ id: 'gate2-keeper:' + K.i, zone: 'gate2', x: K.x - Math.sin(K.yaw) * 1.5, z: K.z - Math.cos(K.yaw) * 1.5, r: 1.7, label: 'Read the wall', when: () => { const f = boss(); return !f || f.dead || f.ai === 'idle'; }, act: () => G.emit('note', WALL[K.i]) });
  /* it is all under rock, for the ear (world/under.js): a burial chamber's sound, the size of its largest room */
  under({ id: 'gate2', zone: 'gate2', kind: 'chamber', size: 38, box: [-110, 30, -70, 50], at: () => ({ k: 1 }) });
  for (const f of out.fires) G.fx.fires.push(f);
  out.group = g;
  /* the light of a place lit by its own fires: dim, warm low down and cold overhead */
  out.light = { amb: [0.42, 0.39, 0.44], ambI: 1.35, gnd: [0.17, 0.11, 0.07], fog: [0.02, 0.013, 0.01], fogD: 0.0062, fogY: 0, key: [1.0, 0.6, 0.3], keyI: 0.85, dir: new THREE.Vector3(0.2, 0.92, 0.3).normalize(), rim: [0.2, 0.16, 0.2] };
  /* the air of each room (`MOODS`): what the place's light is where you stand, eased from room to room (game/play.js
     asks `tick` each frame you are in here); `fill` is how much of the light that goes with you there is left */
  G.floors.gate2 = [[CELLS.map((c) => c.pts)]];   /* its rooms, for the small map (ui/hud.js) */
  const room = { group: g, light: out.light, wake: GATE2.wake, name: GATE2.name, fill: 1, mood: null,
    tick(p, dt) {
      const up = flue(dt), c = cellAt(p.pos.x, p.pos.z), m = MOODS[c && c.mood === 'still' && up ? 'wind' : (c && c.mood) || 'warm'], Lt = this.light, k = this.mood ? Math.min(1, dt * 2.2) : 1; this.mood = m;
      for (const n of ['amb', 'gnd', 'fog', 'key']) for (let i = 0; i < 3; i++) Lt[n][i] += (m[n][i] - Lt[n][i]) * k;
      for (const n of ['ambI', 'keyI', 'fogD']) Lt[n] += (m[n] - Lt[n]) * k;
      this.fill += (m.fill - this.fill) * k;
    } };
  (G.rooms || (G.rooms = {})).gate2 = room;
  G.on('foes', () => { syncGate2(false); keepInCourt(); keepInForge(); }); G.on('death', () => syncGate2(true));
  syncGate2(false);
  return out;
}
