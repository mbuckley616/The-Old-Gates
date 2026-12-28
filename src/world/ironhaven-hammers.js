/* global THREE */
/* Ironhaven, piece 7: the Hammers (docs/regions/ironhaven.md, "in what order"; Session 3552). The west of the city, where
   the iron is made: dark stone, black boards and rust, against the King's Way's pale front.
   - THE WORKS (`ironhaven-hammers-works.js`): the furnace house and the Great Stack, 44 m, on a stone platform; broad
     steps down to THE YARD, with its cranes, its heaps of ore and coal, its great hammer and its carts.
   - THE ARMORY (the same file), where Smiths' Street meets the King's Way's cross street.
   - THE SHEDS and the plank bridges between their roofs, a run for a player up high; and THE ORE TRESTLE from 20 m
     outside the wall, where Session 3544's ends, over the wall and down to a stage astride Smiths' Street, with a
     gallery on into the furnace house's roof and a stair to the ground (`ironhaven-hammers-sheds.js`).
   - Workers' houses, the kit's grey ones of two and three storeys, along the lanes (`world/ironhaven-kit.js`).
   - Smoke by day and the fires' glow by night (`ironhaven-hammers-fire.js`).
   Two finishes: near, in three meshes (the great buildings with the trestle; the sheds; the paving and the yard's
   things) and one far; from the Brow everything is far. Solid is made once, from the numbers the near one is drawn by.
   Every name here is a plain draft. Nobody lives here: no person, shop, chest, enemy or line of talk.
   `PLAN`, `H`, `cityY`, `streetY`, `lakeD` and `tideAt` are imports from `./ironhaven.js`, which imports nothing of this */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { U } from '../render/shared.js';
import { Mesher, SURF } from './kit.js';
import { PLAN, cityY, streetY } from './ironhaven.js';
import { districtSteps, watch } from './ironhaven-kit.js';
import { WORKS, STRAIGHTS } from './ironhaven-outside-works.js';
import { Tops, hotBed, frame, INK, coals, beam, rod } from './ironhaven-hammers-kit.js';
import { works, armory, WK } from './ironhaven-hammers-works.js';
import { shed, roofAt, shedY, bridge, straight, platform, tub } from './ironhaven-hammers-sheds.js';
import { smoke, glow, coalbed } from './ironhaven-hammers-fire.js';

/* ---------------- where everything is ---------------- */
const STACK = PLAN.tall.stack;                        // [-165, -262, 44, 3.4]
const PLAT = { y: 239, x0: -188.5, x1: -141.5, z0: -290, z1: -246, steps: 6 };   /* the Works' platform and the steps down from it */
export const FURNACE = { x: STACK[0], y: PLAT.y, z: STACK[1], loft: 260.9 };
export const ARMORY = { x: -98, y: 243.08, z: -309 };
/* what moves here, and where it stands (drawn by `ironhaven-alive-works.js`; Session 3568): the hammer [x, z, yaw]; a crane [x, z, yaw, its height, its reach, how far it turns with its load, how high the load is hoisted] */
export const MOVES = { hammer: [-180, -224.5, 0.35], cranes: [[-146, -236, 2.5, 9.5, 6.5, 0.9, 5], [-187.5, -237, 0.5, 8.5, 5.5, -0.9, 5], [-184, -345, -0.6, 8, 5, 0.9, 4.6]] };
export const YARD = { x0: -195, x1: -137, z0: -243, z1: -208 };
/* the streets: [x, z] and their width. `LINES` is what the land's own paint wants */
export const LINES = [
  { name: 'Smiths’ Street', pts: [[-80, -300], [-231, -300]], wide: 9 },
  { name: 'Hammer Lane', pts: [[-118, -198], [-118, -410]], wide: 8 },
  { name: 'the south lane', pts: [[-226, -194], [-185, -194]], wide: 8 },   /* on from the end of Low Town's north street (Session 3554), on its line and width */
  { name: 'Chain Lane', pts: [[-137, -232], [-53, -232]], wide: 6 },
  { name: 'Cinder Row', pts: [[-84, -198], [-84, -296]], wide: 6 },
  { name: 'the back lane', pts: [[-56, -198], [-56, -296]], wide: 5 },
];
const HALF = Math.PI / 2;
export const SHEDS = [
  /* west of the yard: three with their gables on it */
  { id: 'west1', x: -211, z: -280, L: 28, W: 21, e: 7.6, r: 6.2, ends: ['boards', 'doors'], stacks: [[-9, -5, 3.5]], rust: 0.35 },
  { id: 'west2', x: -211, z: -253, L: 28, W: 21, e: 7.0, r: 6.2, ends: ['boards', 'forge'], stacks: [[7.5, 6, 3.6], [-8, 6, 3]] },
  { id: 'west3', x: -211, z: -226, L: 28, W: 21, e: 6.6, r: 6.0, ends: ['boards', 'forge'], stacks: [[7.5, -6, 3.8]], rust: 0.5 },
  /* north of Smiths' Street: a long shed of three bays, their gables on it */
  { id: 'bay1', x: -210.2, z: -323, yaw: HALF, L: 26, W: 13.4, e: 8.2, r: 5.0, ends: ['doors', 'boards'], stone: true, rust: 0.1, stacks: [[6, 0, 6]] , lan: true },
  { id: 'bay2', x: -196.8, z: -323, yaw: HALF, L: 26, W: 13.4, e: 8.2, r: 5.0, ends: ['forge', 'boards'], stone: true, rust: 0.1 },
  { id: 'bay3', x: -183.4, z: -323, yaw: HALF, L: 26, W: 13.4, e: 8.2, r: 5.0, ends: ['forge', 'boards'], stone: true, rust: 0.1, stacks: [[6, 0, 6]] },
  { id: 'north', x: -201, z: -350.5, L: 27, W: 18, e: 7, r: 5.6, ends: ['boards', 'doors'], stacks: [[-7, 5, 3]], rust: 0.6 },
  /* under the trestle's east side, up Hammer Lane */
  { id: 'lane1', x: -138.5, z: -327, L: 27, W: 19, e: 7.4, r: 5.8, ends: ['doors', 'forge'], stacks: [[6, -5.5, 3.4]] },
  { id: 'lane2', x: -138.5, z: -351, L: 27, W: 19, e: 6.6, r: 5.6, ends: ['doors', 'doors'], rust: 0.5, stacks: [[-6, 5.5, 3]] },
  { id: 'lane3', x: -143, z: -376.5, L: 36, W: 21, e: 8, r: 6.4, ends: ['forge', 'doors'], stone: true, stacks: [[-10, 6, 4], [10, 6, 4]] },
  { id: 'foot', x: -165, z: -399, L: 34, W: 16, e: 6.4, r: 5, ends: ['doors', 'boards'], rust: 0.45 },
  /* behind the Armory */
  { id: 'rolls', x: -98, z: -354, yaw: HALF, L: 32, W: 28, e: 9, r: 7.5, ends: ['doors', 'boards'], stone: true, stacks: [[-9, 8, 4], [9, 8, 4], [-9, -8, 4]] },
];
const shedBy = (id) => SHEDS.find((s) => s.id === id);

/* the trestle: its line inside is the outside's own, carried on; a level turning place, a straight south, the stage */
const D2 = STRAIGHTS[1].d, FALL = (WORKS.y.bend - WORKS.y.end) / STRAIGHTS[1].len, along = (t, y0 = WORKS.y.end) => [WORKS.end[0] + D2[0] * t, y0 - FALL * t, WORKS.end[1] + D2[1] * t];
const TURN = 94.7, HUB = along(TURN), HR = 4.3, SOUTH = { z0: HUB[2] + 3.4, z1: -311 };
export const TRESTLE = { fall: FALL, a: along(0), b: along(TURN - 3.4), hub: [HUB[0], along(TURN - 3.4)[1], HUB[2]], stage: { x: HUB[0], z: -301, hx: 7, hz: 10 } };
TRESTLE.stage.y = TRESTLE.hub[1] - FALL * (SOUTH.z1 - SOUTH.z0); FURNACE.loft = TRESTLE.stage.y;

/* the little square the Armory looks on, over Smiths' Street from it */
const SQUARE = [-113.5, -87.6, -296, -277];
/* ---------------- the houses ---------------- */
function houses() {
  const yard = [YARD.x0 - 0.5, YARD.x1 + 1, -291, YARD.z1 + 0.5], keep = [yard, [-228, -196.5, -293, -213], [-114.6, -81.4, -372, -304.5], SQUARE];
  for (const s of SHEDS) { const t = s.yaw ? [s.W / 2, s.L / 2] : [s.L / 2, s.W / 2]; keep.push([s.x - t[0] - 1.4, s.x + t[0] + 1.4, s.z - t[1] - 1.4, s.z + t[1] + 1.4]); }
  keep.push([-161.5, -154.5, -210, -198]);   /* the yard's gateway */
  const row = { look: 'grey', storeys: [2, 3], shops: 0.12, jetty: 0.55, depth: [7.8, 9.6], width: [5.5, 8.2], gap: 0.08 };
  return districtSteps({ id: 'hammers', look: 'grey', keep, ok: (x, z) => x > -227 && x < -45 && z < -198 && z > -409.5 && (z > -300 || x < -81), streets: [
    { ...row, pts: [[-118, -198.6], [-118, -295]], wide: 8, sides: 'both' }, { ...row, pts: [[-118, -373], [-118, -409]], wide: 8, sides: 'both' },
    { ...row, pts: [[-84, -198.6], [-84, -295]], wide: 6, sides: 'both' }, { ...row, pts: [[-56, -198.6], [-56, -295]], wide: 5, sides: 'both', depth: [7.8, 8.6] },
    { ...row, pts: [[-226, -195], [-122, -195]], wide: 7, sides: 'left', depth: [7.8, 8.8], shops: 0.2 }, { ...row, pts: [[-122, -195], [-226, -195]], wide: 7, sides: 'right', depth: [7.8, 8.8], shops: 0.2 },
    { ...row, pts: [[-112, -300], [-46, -300]], wide: 9, sides: 'right', storeys: [3, 3], shops: 0.4 }, { ...row, pts: [[-114, -232], [-53, -232]], wide: 6 },
  ] });
}

/* ---------------- the ground ---------------- */
function pave(M, fine) {
  M.at(0, 0, 0, 0); const R = rng('ironhaven:hammers:setts'), up = 0.07;
  /* a paved strip laid on the land in pieces no longer than `st` */
  const lay = (x0, x1, z0, z1, inks, surf, dy = up, sx = 6, sz = 6) => { const nx = fine ? Math.max(1, Math.round((x1 - x0) / sx)) : 1, nz = fine ? Math.max(1, Math.round((z1 - z0) / sz)) : Math.max(1, Math.round((z1 - z0) / 60)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz; M.ink(inks[fine ? Math.floor(R() * inks.length) : 0], surf, 0.1); M.quad([a, streetY(c) + dy, c], [a, streetY(d) + dy, d], [b, streetY(d) + dy, d], [b, streetY(c) + dy, c]); } };
  const sett = [INK.sett, INK.sett2, 0x505256], kerb = [0x74757a, 0x6b6c71], cinder = [INK.cinder, 0x3d3937, 0x393635];
  const lane = (x0, x1, z0, z1, dy = up) => { lay(x0, x1, z0, z1, sett, SURF.stone, dy); };
  const EW = (z, w, x0, x1) => { lane(x0, x1, z - w / 2, z + w / 2); if (fine) for (const e of [-1, 1]) lay(x0, x1, z + e * (w / 2 - 0.25) - 0.25, z + e * (w / 2 - 0.25) + 0.25, kerb, SURF.slab, up + 0.05, 4); };
  const NS = (x, w, z0, z1) => { lane(x - w / 2, x + w / 2, z0, z1, up + 0.012); if (fine) for (const e of [-1, 1]) lay(x + e * (w / 2 - 0.25) - 0.25, x + e * (w / 2 - 0.25) + 0.25, z0, z1, kerb, SURF.slab, up + 0.05, 1, 5); };
  /* under everything, trodden cinders: between the sheds and behind the houses */
  lay(-227, -45, -295.5, -198, cinder, SURF.plaster, 0.03, 13, 12); lay(-205, -80, -380, -304.5, cinder, SURF.plaster, 0.03, 13, 12); lay(-200, -80, -410, -380, cinder, SURF.plaster, 0.05, 13, 5); lay(-224, -205, -366, -304.5, cinder, SURF.plaster, 0.03, 10, 12);
  EW(-300, 9, -231.5, -80); EW(-194, 8, -226, -185); NS(-118, 8, -410, -304.5); NS(-118, 8, -295.5, -198); EW(-232, 6, -137, -122); EW(-232, 6, -114, -53); NS(-84, 6, -295.5, -198); NS(-56, 5, -295.5, -198);
  lane(YARD.x0, YARD.x1, YARD.z0, YARD.z1); lane(-161, -155, YARD.z1, -198); lane(-114, -82, -309, -304.5); lay(-113.9, -87.1, -295.5, -277.4, sett, SURF.slab, up + 0.004, 4.5, 4.5);
  /* iron plateways for the wagons: along Smiths' Street and round from the Works to the gateway */
  if (fine) { M.ink(0x4a3a33, SURF.plain, 0.12); const rail = (x0, x1, z0, z1) => lay(x0, x1, z0, z1, [0x46403c, 0x4d3a30], SURF.plain, up + 0.035, 8, 8); for (const e of [-0.75, 0.75]) { rail(-231, -80, -300 + e - 0.14, -300 + e + 0.14); rail(-158 + e - 0.14, -158 + e + 0.14, YARD.z0, -198); } }
}
function platformAndSteps(M, zone, tops, fine, out) {
  const P = PLAT, K = frame(M, zone, tops, 0, P.y, 0), low = -4.5, n = P.steps, rise = 1.95 / n;
  M.ink(INK.stone2, SURF.slab, 0.06); K.B(P.x0, P.x1, low, 0, P.z0 + 0.1, P.z1, 0.8, 3); K.solid(P.x0, P.x1, low, 0, P.z0, P.z1); K.top('low', P.x0, P.x1, P.z0 + 12, P.z1, 0);
  const nx = fine ? 12 : 1, nz = fine ? 4 : 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { M.ink((i + j) % 2 ? INK.sett : 0x5e6065, SURF.slab, 0.07); const a = P.x0 + (P.x1 - P.x0) * i / nx, b = P.x0 + (P.x1 - P.x0) * (i + 1) / nx, c = -262 + (P.z1 + 262) * j / nz, d = -262 + (P.z1 + 262) * (j + 1) / nz; K.Q([a, 0, c], [b, 0, c], [b, 0, d], [a, 0, d], [0, 1, 0]); }
  for (let k = 0; k < n; k++) { const y = -rise * (k + 1), z = P.z1 + 0.6 * (k + 1); M.ink(k % 2 ? INK.trim : 0x6b6c71, SURF.slab, 0.06); K.B(P.x0 + 3, P.x1 - 3, low, y, z - 0.6, z, 0.85, 2); K.top('low', P.x0 + 3, P.x1 - 3, z - 0.6, z, y); }
  /* two piers at the steps' ends, an iron fire basket on each */
  for (const x of [P.x0 + 1.5, P.x1 - 1.5]) { M.ink(INK.stone, SURF.slab, 0.05); K.block(x - 1.5, x + 1.5, low, 1.4, P.z1 - 3, P.z1 + 0.6, 'low'); M.ink(INK.trim, SURF.slab, 0.05); K.B(x - 1.7, x + 1.7, 1.2, 1.5, P.z1 - 3.2, P.z1 + 0.8); K.top('low', x - 1.7, x + 1.7, P.z1 - 3.2, P.z1 + 0.8, 1.5); }
  if (!fine) return;
  /* the casting floor: the runner from the furnace's mouth, and the beds the iron lies in, a sow and its pigs each side */
  const s = STACK[0], hot = (x0, x1, z0, z1, cool) => { M.ink(0x2a2624, SURF.plaster, 0.05); K.B(x0 - 0.22, x1 + 0.22, 0, 0.1, z0 - 0.22, z1 + 0.22, 1, 2); K.top('low', x0 - 0.22, x1 + 0.22, z0 - 0.22, z1 + 0.22, 0.11); if (!cool) { coals(K, out, x0, x1, z1, z0, 0.125, 0.125, 1.25); return; } if (out) hotBed(K, x0, x1, z0, z1, 0.115); M.ink(0x57200f, SURF.window, 0.1); K.Q([x0, 0.115, z0], [x1, 0.115, z0], [x1, 0.115, z1], [x0, 0.115, z1], [0, 1, 0]); };
  hot(s - 0.3, s + 0.3, -255.4, -251); hot(s - 4.2, s + 4.2, -251, -250.5); hot(s - 11, s - 4.4, -251, -250.5, true); hot(s + 4.4, s + 11, -251, -250.5, true);
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s + e * (2 + i * 1.05); if (i % 3 === 2) { M.ink(INK.iron2, SURF.plain, 0.1); K.B(x - 0.18, x + 0.18, 0, 0.14, -250.3, -248); K.top('low', x - 0.18, x + 0.18, -250.3, -248, 0.14); } else hot(x - 0.16, x + 0.16, -250.3, -248, i > 2); }
}

/* ---------------- the yard's things ---------------- */
function furnish(M, zone, tops, out) {
  const y0 = (x, z) => cityY(x, z) + 0.07, R = rng('ironhaven:hammers:yard'), K = (x, z, yaw = 0) => frame(M, zone, tops, x, y0(x, z), z, yaw);
  const heap = (x, z, r, h, ink) => { const k = K(x, z, R.range(0, 3)); M.ink(ink, SURF.plaster, 0.3); const cones = [[1, 0, 0, 0], [0.62, r * 0.55, 0.4, 0], [0.55, -r * 0.5, -0.5, 0]]; for (const [f, u, a, b] of cones) M.drum(u, -0.4, a * r * 0.6, r * f, r * f * 0.12, (h + 0.4) * (0.6 + 0.4 * f) + b, 11, true, 0.7); for (let i = 0; i < 9; i++) { const a = R() * 6.28, q = r * R.range(0.75, 1.1); M.box(Math.cos(a) * q, 0.1, Math.sin(a) * q, R.range(0.12, 0.3), 0.2, R.range(0.12, 0.3), a); } const w = k.W(0, 0);
    /* as it is drawn: three cones run together, each cut off a little at its top (Session 3675) */
    const drawn = (a, b) => { let y = 0; for (const [f, u, v] of cones) { const c = k.W(u, v * r * 0.6), d = Math.hypot(w[0] + a - c[0], w[1] + b - c[1]) * 1.02, R0 = r * f, H = (h + 0.4) * (0.6 + 0.4 * f); if (d < R0) y = Math.max(y, -0.4 + H * Math.min(1, (R0 - d) / (R0 * 0.88))); } return y; };
    for (const [f, u, v] of cones) { const c = k.W(u, v * r * 0.6), R0 = r * f, H = (h + 0.4) * (0.6 + 0.4 * f); for (let i = 1; i < 5; i++) { const up = H * i / 5 - 0.4; if (up > 0.2) zone.circle(c[0], c[1], R0 * (1 - 0.88 * i / 5), y0(x, z) - 1, y0(x, z) + up); } }
    tops.put('low', w[0], w[1], r * 1.2, r * 1.2, 0, (a, b) => { const y = drawn(a, b); return y > 0 ? y0(x, z) + y : -Infinity; }); };
  /* a bay of rough stone, open in front, filled */
  const bay = (x, z, yaw, w, ink) => { const k = K(x, z, yaw); M.ink(INK.stone, SURF.stone, 0.1); k.block(-w, -w + 0.5, -1.2, 2.1, -4, 2); k.block(w - 0.5, w, -1.2, 2.1, -4, 2); k.block(-w, w, -1.2, 2.7, -4.5, -4); M.ink(ink, SURF.plaster, 0.3); k.Q([-w + 0.5, 2.3, -4], [w - 0.5, 2.3, -4], [w - 0.5, 0, 1.3], [-w + 0.5, 0, 1.3], [0, 1, 0.4], 1, 1, 0.7, 0.7); k.top('low', -w + 0.5, w - 0.5, -4, 1.3, (a, b) => 2.3 * (1.3 - b) / 5.3); k.solid(-w + 0.5, w - 0.5, -1, 1.5, -4, -2.2); for (let i = 0; i < 8; i++) { const u = R.range(-w + 0.8, w - 0.8), v = R.range(-3, 1.6); M.box(u, 2.3 * Math.max(0, 1.3 - v) / 5.3 + 0.08, v, 0.22, 0.2, 0.26, R() * 3); } };
  const cart = (x, z, yaw, load) => { const k = K(x, z, yaw); M.ink(INK.board3, SURF.wood, 0.15); k.B(-1.5, 1.5, 0.75, 0.88, -0.85, 0.85); for (const e of [-1, 1]) { k.B(-1.5, 1.5, 0.88, 1.35, e * 0.85 - 0.05, e * 0.85 + 0.05); beam(M, [1.4, 0.8, e * 0.45], [3.6, 0.45, e * 0.45], 0.1, 0.1); } k.B(-1.55, -1.45, 0.88, 1.35, -0.85, 0.85); for (const e of [-1, 1]) { M.ink(INK.iron, SURF.plain, 0.04).log(-0.1, 0.68, e * 1.0, 0.68, 0.05, 12, HALF); M.ink(INK.timber, SURF.wood, 0.1).log(-0.1, 0.68, e * 1.01, 0.56, 0.055, 12, HALF); } if (load) { M.ink(load, SURF.plaster, 0.3); k.Q([-1.4, 1.2, -0.8], [1.4, 1.1, -0.8], [0.9, 1.75, 0], [-0.9, 1.8, 0], [0, 1, -1]); k.Q([-1.4, 1.2, 0.8], [1.4, 1.1, 0.8], [0.9, 1.75, 0], [-0.9, 1.8, 0], [0, 1, 1]); k.T([1.4, 1.1, -0.8], [1.4, 1.1, 0.8], [0.9, 1.75, 0], [1, 1, 0]); k.T([-1.4, 1.2, -0.8], [-1.4, 1.2, 0.8], [-0.9, 1.8, 0], [-1, 1, 0]); } k.solid(-1.55, 1.5, 0, 1.2, -0.95, 0.95); k.top('low', -1.55, 1.5, -0.95, 0.95, load ? (a, b) => 1.15 + 0.62 * Math.max(0, Math.min(1, (1.4 - Math.abs(a)) / 0.5, (0.8 - Math.abs(b)) / 0.8)) : 0.88); };
  /* iron as it is sold: bars in a stack, crossed row on row */
  const bars = (x, z, yaw, n = 4) => { const k = K(x, z, yaw); for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) { M.ink(j % 2 ? 0x3c3b3e : 0x4c3a33, SURF.plain, 0.15); const u = -0.9 + i * 0.45; if (j % 2) k.B(u - 0.15, u + 0.15, j * 0.24, j * 0.24 + 0.22, -1.1, 1.1); else k.B(-1.1, 1.1, j * 0.24, j * 0.24 + 0.22, u - 0.15, u + 0.15); } k.solid(-1.1, 1.1, 0, n * 0.24, -1.1, 1.1); k.top('low', -1.1, 1.1, -1.1, 1.1, n * 0.24); };
  /* pigs of iron as they come from the beds, in a pile that steps in; charcoal wood, a stack of trunks; a grindstone in its frame */
  const ingots = (x, z, yaw, n) => { const k = K(x, z, yaw); for (let j = 0; j < n; j++) for (let i = 0; i < n + 1 - j; i++) { M.ink(R() < 0.4 ? 0x4c3a33 : 0x3a393c, SURF.plain, 0.2); const u = (i - (n - j) / 2) * 0.62; k.B(u - 0.27, u + 0.27, j * 0.34, j * 0.34 + 0.32, -1.5, 1.5, 0.85); } k.solid(-n * 0.31 - 0.3, n * 0.31 + 0.3, 0, 0.68, -1.5, 1.5); k.solid(-n * 0.31 + 0.32, n * 0.31 - 0.32, 0, n * 0.34, -1.5, 1.5); k.top('low', -n * 0.31 - 0.3, n * 0.31 + 0.3, -1.5, 1.5, (a) => { let j = 0; while (j + 1 < n && Math.abs(a) <= (n - j - 1) * 0.31 + 0.27) j++; return j * 0.34 + 0.32; }); };
  const logs = (x, z, yaw, n) => { const k = K(x, z, yaw), r = 0.3; for (let j = 0; j < n; j++) for (let i = 0; i < n + 1 - j; i++) { M.ink(R.pick([INK.board, INK.board2, INK.timber]), SURF.wood, 0.2); M.log((i - (n - j) / 2) * r * 2, r + j * r * 1.74, 0, r, 2.1 + R() * 0.2, 7, HALF); } /* side by side along x, each lying along z as its solid does: laid along x they were all in one another (Session 3885) */ const H = r * 2 + (n - 1) * r * 1.74, w = n * r + r; k.solid(-w, w, 0, r * 2, -2.1, 2.1); k.solid(-w * 0.5, w * 0.5, 0, H, -2.1, 2.1); k.top('low', -w, w, -2.1, 2.1, (a) => Math.min(H, r * 2 + (w - Math.abs(a)) * 1.74)); };
  const stone = (x, z, yaw) => { const k = K(x, z, yaw); M.ink(INK.timber, SURF.wood, 0.1); for (const e of [-1, 1]) { beam(M, [-0.8, 0, e * 0.34], [0, 1.15, e * 0.34], 0.16, 0.16); beam(M, [0.8, 0, e * 0.34], [0, 1.15, e * 0.34], 0.16, 0.16); } k.B(-0.75, 0.75, 0.1, 0.45, -0.4, 0.4); M.ink(0x7a746a, SURF.plaster, 0.05).log(0, 1.05, 0, 0.72, 0.15, 14, 0); M.ink(INK.iron, SURF.plain, 0.03).log(0, 1.05, 0, 0.07, 0.62, 6, 0); k.solid(-0.75, 0.75, 0, 1.7, -0.4, 0.4); k.top('low', -0.75, 0.75, -0.4, 0.4, 1.7); };
  const trough = (x, z, yaw) => { const k = K(x, z, yaw); M.ink(INK.trim, SURF.slab, 0.08); k.B(-1.5, 1.5, -0.2, 0.75, -0.55, 0.55, 0.8); M.ink(0x1a2a30, SURF.plain, 0.02); k.Q([-1.35, 0.765, -0.4], [1.35, 0.765, -0.4], [1.35, 0.765, 0.4], [-1.35, 0.765, 0.4], [0, 1, 0]); k.solid(-1.5, 1.5, -0.3, 0.75, -0.55, 0.55); k.top('low', -1.5, 1.5, -0.55, 0.55, 0.75); };
  const cask = (x, z) => { const k = K(x, z); M.ink(INK.board3, SURF.wood, 0.15).drum(0, 0, 0, 0.34, 0.42, 0.5, 9, false).drum(0, 0.5, 0, 0.42, 0.34, 0.5, 9, true); M.ink(INK.iron, SURF.plain, 0.03).drum(0, 0.2, 0, 0.41, 0.42, 0.08, 9, false).drum(0, 0.74, 0, 0.42, 0.41, 0.08, 9, false); k.round(0, 0, 0.42, 0, 1); k.top('low', -0.38, 0.38, -0.38, 0.38, 1); };
  const lamp = (x, z, yaw = 0) => { const k = K(x, z, yaw), h = 4.4; M.ink(INK.iron, SURF.plain, 0.03).drum(0, -0.2, 0, 0.24, 0.14, 0.7, 8, false).drum(0, 0.5, 0, 0.09, 0.07, h - 0.5, 6, true); k.B(-0.04, 0.95, h - 0.14, h - 0.05, -0.04, 0.04); beam(M, [0.06, h - 0.9, 0], [0.75, h - 0.14, 0], 0.06, 0.06); k.B(0.62, 0.98, h - 0.3, h - 0.24, -0.18, 0.18); M.drum(0.8, h - 0.24, 0, 0.24, 0.04, 0.16, 4, true); M.ink(INK.lamp, SURF.window, 0); k.B(0.67, 0.93, h - 0.75, h - 0.3, -0.13, 0.13); M.ink(INK.iron, SURF.plain, 0.02); k.B(0.63, 0.97, h - 0.8, h - 0.75, -0.17, 0.17); const w = k.W(0.8, 0); out.lamps.push({ x: w[0], y: y0(x, z) + h - 0.5, z: w[1] }); k.round(0, 0, 0.18, -0.3, h); k.top('low', -0.2, 0.95, -0.2, 0.2, h); };
  /* a crane's stone foot. What stands on it turns, and is drawn and made solid by `ironhaven-alive-works.js` (`MOVES`; Session 3568) */
  const crane = (x, z) => { const k = K(x, z); M.ink(INK.stone, SURF.slab, 0.06).drum(0, -0.6, 0, 1.5, 1.4, 1.5, 10, true, 0.8); k.round(0, 0, 1.45, -0.6, 0.9); k.top('low', -1.2, 1.2, -1.2, 1.2, 0.9); };
  /* the great hammer's frame of stone and iron and its anvil a man's height across. The helve, 8 m of oak and iron, and its head move: `ironhaven-alive-works.js` */
  const hammer = (x, z, yaw) => { const k = K(x, z, yaw); M.ink(INK.stone, SURF.slab, 0.06); k.block(-5.2, 5.2, -1.2, 0.5, -2.4, 2.4, 'low'); M.ink(INK.trim, SURF.slab, 0.05); k.B(-5.3, 5.3, 0.42, 0.56, -2.5, 2.5); k.top('low', -5.3, 5.3, -2.5, 2.5, 0.56); for (const e of [-1, 1]) { M.ink(INK.stone2, SURF.slab, 0.05); k.block(-1, 1, 0.5, 5.4, e * 1.75 - 0.5, e * 1.75 + 0.5, 'low'); M.ink(INK.iron2, SURF.plain, 0.04); for (const y of [1.6, 3.9]) k.B(-1.08, 1.08, y, y + 0.3, e * 1.75 - 0.58, e * 1.75 + 0.58); k.B(-0.5, 0.5, 2.5, 3.5, e * 1.75 - 0.66, e * 1.75 + 0.66); } k.B(-1.15, 1.15, 5.4, 5.9, -2.4, 2.4); k.solid(-1.15, 1.15, 5.4, 5.9, -2.4, 2.4); k.top('low', -1.15, 1.15, -2.4, 2.4, 5.9);
    M.ink(INK.iron, SURF.plain, 0.04); k.block(-4.7, -3, 0.5, 1.7, -0.9, 0.9, 'low'); M.ink(0x7a2a12, SURF.plain, 0.05); k.B(-4.3, -3.4, 1.7, 2.0, -0.4, 0.4); hotBed(k, -4.3, -3.4, -0.4, 0.4, 1.8); };
  /* a gateway of stone and iron over a street running north and south, the crossed hammers on it */
  const gateway = (x, z, hw) => { const k = K(x, z); for (const e of [-1, 1]) { M.ink(INK.stone, SURF.slab, 0.05); k.block(e * (hw + 0.9) - 0.9, e * (hw + 0.9) + 0.9, -1, 6.2, -0.9, 0.9, 'low'); M.ink(INK.trim, SURF.slab, 0.05); for (const y of [1, 5.4]) k.B(e * (hw + 0.9) - 1.05, e * (hw + 0.9) + 1.05, y, y + 0.35, -1.05, 1.05); M.ink(INK.stone2, SURF.slab, 0.05).drum(e * (hw + 0.9), 6.2, 0, 1.15, 0, 1.5, 4, false); }
    M.ink(INK.iron, SURF.plain, 0.03); const n = 14, P = (i, r) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * r, 5 + Math.sin(a) * r * 0.62, 0]; }; for (let i = 0; i < n; i++) { beam(M, P(i, hw), P(i + 1, hw), 0.2, 0.2); beam(M, P(i, hw + 1.1), P(i + 1, hw + 1.1), 0.24, 0.24); if (i) beam(M, P(i, hw), P(i, hw + 1.1), 0.1, 0.1); }
    for (const a of [HALF - 0.7, HALF + 0.7]) { const c = Math.cos(a), s = Math.sin(a), q = (u) => [c * u, 7.9 + s * u, 0]; M.ink(INK.gold, SURF.plain, 0.03); beam(M, q(-0.8), q(0.6), 0.1, 0.1); beam(M, q(0.5), q(0.85), 0.22, 0.42); } k.top('high', -hw - 1, hw + 1, -0.15, 0.15, 5 + (hw + 1.1) * 0.55); k.solid(-hw * 0.6, hw * 0.6, 5 + hw * 0.5, 5 + (hw + 1.1) * 0.55, -0.12, 0.12); };

  /* ---- the yard ---- */
  hammer(...MOVES.hammer); for (const c of MOVES.cranes.slice(0, 2)) crane(c[0], c[1]);
  bay(-139.5, -217, -HALF, 3.4, INK.ore); bay(-139.5, -224.2, -HALF, 3.4, INK.coal); heap(-172, -213.5, 3.8, 2.4, INK.ore); heap(-147.5, -213, 3.0, 1.9, INK.coal);
  ingots(-151.5, -229.5, 0.25, 4); ingots(-164.6, -239.6, 0.05, 3); ingots(-191, -226, HALF, 4); logs(-189.5, -216.5, 0.2, 4); logs(-153.5, -210.8, HALF * 0.96, 3); stone(-168.8, -230.5, 0.5); stone(-144.2, -229.8, 2.2);
  cart(-151, -220, 0.7, INK.ore); cart(-167.5, -218.5, 2.8, INK.coal); cart(-190, -211, 1.4, 0); bars(-171, -238.5, 0.1); bars(-174, -239, 0.3, 3); bars(-150.5, -240, -0.2, 5); trough(-193.2, -238, HALF); trough(-193, -213, HALF);
  for (const [x, z] of [[-193.6, -229.5], [-193.2, -230.6], [-192.6, -229.9], [-140, -240], [-141, -240.6]]) cask(x, z);
  gateway(-158, -203.6, 3.4);
  for (const [x, z, a] of [[-164.5, -209.4, HALF], [-151.6, -209.4, HALF], [-194, -221, 0], [-138.5, -228.3, Math.PI], [-176, -242, -HALF], [-153, -242, -HALF]]) lamp(x, z, a);
  /* ---- the Armory's square: an anvil of iron as tall as a man on its stone, a rack of staves, two troughs ---- */
  { const k = K(-100.5, -286.5); M.ink(INK.stone, SURF.slab, 0.05); k.block(-3, 3, -0.6, 0.35, -2.4, 2.4); k.block(-2.3, 2.3, 0.35, 0.75, -1.7, 1.7); M.ink(INK.stone2, SURF.slab, 0.05); k.block(-1.5, 1.5, 0.75, 2.2, -1, 1); M.ink(INK.trim, SURF.slab, 0.05); k.B(-1.7, 1.7, 2.1, 2.4, -1.2, 1.2);
    M.ink(INK.iron2, SURF.plain, 0.05); k.B(-1.15, 1.15, 2.4, 2.75, -0.7, 0.7); k.B(-0.55, 0.55, 2.75, 3.25, -0.42, 0.42); k.B(-1.1, 1.35, 3.25, 3.95, -0.5, 0.5); beam(M, [-1.05, 3.68, 0], [-2.2, 3.82, 0], 0.62, 0.42); beam(M, [-2.15, 3.82, 0], [-2.75, 3.9, 0], 0.3, 0.2); k.solid(-2.3, 1.35, 2.4, 3.95, -0.6, 0.6); k.top('low', -2.6, 1.35, -0.5, 0.5, 3.95); }
  trough(-108.5, -279.4, 0); trough(-93.5, -279.4, 0); cart(-110, -287, HALF, 0); bars(-91, -283, 0.2, 4); for (const [x, z] of [[-90, -288.5], [-90.8, -289.2], [-89.6, -289.6]]) cask(x, z);
  lamp(-106.5, -291.5, -HALF); lamp(-94.5, -291.5, -HALF);
  /* ---- Smiths' Street ---- */
  for (let x = -90; x > -230; x -= 23) { lamp(x, -296.1, -HALF); if (x > -200 && Math.abs(x + 165) > 9) lamp(x - 11, -303.9, HALF); }
  cart(-206, -303, 0.05, INK.ore); bars(-190, -307.6, 0, 4); bars(-203.5, -307.4, 0.1, 3); trough(-176, -307.8, 0); bars(-177, -293.4, 0, 3); cart(-151, -293.2, 3.1, 0); bars(-133, -308.5, 0.1, 5); cart(-139, -311.5, 0.2, INK.coal);
  for (const [x, z] of [[-189.5, -293.2], [-190.4, -293.6], [-110.5, -305.4], [-85.4, -305.4], [-84.6, -306.1], [-141, -313.6]]) cask(x, z);
  /* ---- between the sheds, under the trestle ---- */
  heap(-213, -378, 4.2, 2.6, INK.ore); heap(-207, -372, 2.8, 1.7, INK.ore); heap(-166.5, -372, 3.2, 2.1, INK.coal); bay(-197, -364.5, 0, 3, INK.coal); cart(-165, -334, HALF, INK.ore); bars(-168.5, -317, 0.2, 5); bars(-161.5, -322, 0, 4); cart(-172, -388, 0.6, 0); trough(-160.6, -340, HALF); crane(...MOVES.cranes[2].slice(0, 2));
  for (const z of [-312, -338, -365, -386, -404]) lamp(z === -365 || z === -404 ? -121.4 : -114.6, z, z === -365 || z === -404 ? 0 : Math.PI);
  for (const z of [-212, -252, -284]) { lamp(-121.5, z, 0); lamp(-86.6, z - 8, 0); }
}

/* ---------------- the trestle ---------------- */
function trestle(M, F, zone, tops) {
  const T = TRESTLE, h = T.hub, S = T.stage, a0 = [h[0], h[1], SOUTH.z0], b0 = [h[0], S.y, SOUTH.z1], L1 = TURN - 3.4;
  straight(M, F, zone, tops, T.a, T.b, [13.8, 33.5, 48, 62.5, 77].map((t) => t / L1), { clear: 265 });
  /* the turning place, level, on two wide legs */
  platform(M, F, zone, tops, h[0], h[1], h[2], HR, HR, 0.38);
  straight(M, F, zone, tops, a0, b0, [0.02, 0.5], { a0: 2.2 }); straight(M, F, zone, tops, [h[0] - 0.01, h[1], h[2] - 3.4], [h[0], h[1], h[2] - 3.3], [0.5], { a0: 3.2 });
  tub(M, zone, h[0] - 2.6, h[1], h[2] - 1.8, 1.2);
  /* the stage: planks on a frame that stands astride Smiths' Street on eight legs of stone and timber */
  platform(M, F, zone, tops, S.x, S.y, S.z, S.hx, S.hz);
  const K = frame(M, zone, tops, S.x, S.y, S.z), low = streetY(S.z) - S.y;
  for (const sx of [-1, 1]) for (const z of [-9.3, -5.4, 6.6, 9.3]) { const x = sx * 6.3; M.ink(INK.stone, SURF.slab, 0.06); K.block(x - 0.8, x + 0.8, low - 0.8, low + 3, z - 0.8, z + 0.8, 'low'); M.ink(INK.timber, SURF.wood, 0.1); beam(M, [x, low + 3, z], [x, -0.7, z], 0.6, 0.6); K.round(x, z, 0.36, low + 3, -0.7); }
  for (const sx of [-1, 1]) { const x = sx * 6.3; M.ink(INK.timber, SURF.wood, 0.1); beam(M, [x, -1.1, -9.6], [x, -1.1, 9.6], 0.5, 0.7); for (const [za, zb] of [[-5.4, 6.6]]) { beam(M, [x, low + 9.5, za], [x, -1.4, (za + zb) / 2 - 1.2], 0.42, 0.5); beam(M, [x, low + 9.5, zb], [x, -1.4, (za + zb) / 2 + 1.2], 0.42, 0.5); } beam(M, [x, low + 9.5, -9.3], [x, low + 9.5, -5.4], 0.4, 0.45); beam(M, [x, low + 9.5, 6.6], [x, low + 9.5, 9.3], 0.4, 0.45); }
  for (const z of [-9.3, -5.4, 6.6, 9.3]) { M.ink(INK.timber, SURF.wood, 0.1); beam(M, [-6.3, low + 9.5, z], [6.3, low + 9.5, z], 0.42, 0.5); K.solid(-6.3, 6.3, low + 9.25, low + 9.75, z - 0.2, z + 0.2); M.ink(INK.iron, SURF.plain, 0.03); for (const e of [-1, 1]) rod(M, [e * 6.1, low + 9.7, z], [-e * 6.1, -1.1, z], 0.07); }
  F.at(S.x, S.y, S.z); F.ink(INK.timber, SURF.wood, 0.1); for (const sx of [-1, 1]) for (const z of [-7.3, 8]) F.box(sx * 6.3, low / 2, z, 0.7, -low / 2, 1.2, 0, 0.8, 3); F.at(0, 0, 0, 0);
  /* its rails, but where the ways come onto it; rail for the tubs; two tubs; the hoist over the yard side */
  const rail = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2)); M.ink(INK.timber, SURF.wood, 0.1); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; beam(M, [x, 0, z], [x, 1.1, z], 0.13, 0.13); } for (const y of [0.55, 1.05]) beam(M, [x0, y, z0], [x1, y, z1], 0.1, 0.1); K.solid(Math.min(x0, x1) - 0.07, Math.max(x0, x1) + 0.07, 0, 1.1, Math.min(z0, z1) - 0.07, Math.max(z0, z1) + 0.07); };
  K.on(); rail(-6.9, -9.9, -2.4, -9.9); rail(2.4, -9.9, 6.9, -9.9); rail(-6.9, -9.9, -6.9, 9.9); rail(6.9, -6.4, 6.9, 9.9); rail(-6.9, 9.9, -2.3, 9.9); rail(2.3, 9.9, 6.9, 9.9);
  M.ink(0x5c3828, SURF.plain, 0.1); for (const x of [-0.6, 0.6]) K.B(x - 0.05, x + 0.05, 0, 0.09, -10, 10); tub(M, zone, S.x + 4, S.y, S.z + 6, 0.3); tub(M, zone, S.x - 4.4, S.y, S.z + 7.6, 1.9);
  /* the gallery, from the stage into the loft of the furnace house */
  { const zl = FURNACE.z - 22.4 + 3, z0 = S.z + S.hz, g = frame(M, zone, tops, S.x, S.y, (z0 + zl) / 2), hz = (zl - z0) / 2; M.ink(INK.plank, SURF.wood, 0.14); g.B(-1.7, 1.7, -0.12, 0, -hz, hz); M.ink(INK.timber, SURF.wood, 0.1); for (const e of [-1, 1]) { g.B(e * 1.5 - 0.2, e * 1.5 + 0.2, -0.6, -0.12, -hz, hz); beam(M, [e * 1.5, -0.5, 0.5], [e * 1.5, -5, -hz + 4.6], 0.3, 0.3); } g.top('way', -1.7, 1.7, -hz, hz, 0); g.solid(-1.7, 1.7, -0.6, -0.05, -hz, hz);
    for (const e of [-1, 1]) { M.ink(INK.timber, SURF.wood, 0.1); for (const y of [0.55, 1.05]) beam(M, [e * 1.65, y, -hz], [e * 1.65, y, hz - 3], 0.1, 0.1); for (let i = 0; i <= 4; i++) { const z = -hz + (2 * hz - 3) * i / 4; beam(M, [e * 1.65, 0, z], [e * 1.65, 1.1, z], 0.13, 0.13); } g.solid(e * 1.65 - 0.07, e * 1.65 + 0.07, 0, 1.1, -hz, hz - 3); } F.at(0, 0, 0, 0); F.ink(INK.plank, SURF.wood, 0.1).box(S.x, S.y - 0.35, (z0 + zl) / 2, 1.7, 0.35, hz); }
  stair(M, F, zone, tops);
}
/* the way down: six flights in a frame at the stage's north-east corner */
function stair(M, F, zone, tops) {
  const S = TRESTLE.stage, x0 = S.x + S.hx + 0.1, z = S.z - S.hz + 1.7, y0 = streetY(z) + 0.05, n = 6, H = S.y - y0, rise = H / n, run = 4.4, w = 1.25, K = frame(M, zone, tops, x0 + 1.3 + run / 2, y0, z), hr = run / 2;
  M.ink(INK.stone2, SURF.slab, 0.05); K.B(-hr - 1.4, hr + 1.4, -0.8, 0.02, -2.9, 2.9, 0.9, 2); 
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? -1 : 1, ya = rise * i, yb = ya + rise, zl = (i % 2 ? -1 : 1) * 1.4 * -1, dir = i % 2 ? -1 : 1;   /* the last flight ends at the stage's side, x- */
    void s; const xa = -dir * hr, xb = dir * hr; K.top('stair' + i, -hr, hr, zl - w, zl + w, (x) => ya + rise * Math.max(0, Math.min(1, (x - xa) / (xb - xa))));
    M.ink(INK.timber, SURF.wood, 0.1); for (const e of [-1, 1]) beam(M, [xa, ya - 0.1, zl + e * (w - 0.1)], [xb, yb - 0.1, zl + e * (w - 0.1)], 0.14, 0.42); M.ink(INK.plank, SURF.wood, 0.18); const st = 11; for (let k = 0; k < st; k++) { const t = (k + 0.5) / st, x = xa + (xb - xa) * t; K.B(x - run / st / 2 - 0.03, x + run / st / 2 + 0.03, ya + rise * t - 0.04, ya + rise * t + 0.05, zl - w, zl + w); }
    M.ink(INK.timber, SURF.wood, 0.1); const zr = zl + Math.sign(zl) * w; beam(M, [xa, ya + 1.05, zr], [xb, yb + 1.05, zr], 0.1, 0.1); beam(M, [xa, ya + 0.55, zr], [xb, yb + 0.55, zr], 0.07, 0.07); for (let j = 0; j < 3; j++) { const u = xa + (xb - xa) * j / 3, v = xa + (xb - xa) * (j + 1) / 3; K.solid(Math.min(u, v), Math.max(u, v), ya + rise * j / 3 + 0.4, ya + rise * (j + 1) / 3 + 1.1, zr - 0.06, zr + 0.06); beam(M, [u, ya + rise * j / 3, zr], [u, ya + rise * j / 3 + 1.05, zr], 0.1, 0.1); }
    /* the landing at its head; the last is the stage's own edge */
    const lx0 = dir > 0 ? hr : -hr - (i === n - 1 ? 1.5 : 1.3), lx1 = dir > 0 ? hr + 1.3 : -hr; K.top('stair' + i, lx0, lx1, -2.65, 2.65, yb); M.ink(INK.plank, SURF.wood, 0.15); K.B(lx0, lx1, yb - 0.14, yb, -2.65, 2.65); if (i < n - 1) { M.ink(INK.timber, SURF.wood, 0.1); const xe = dir > 0 ? lx1 : lx0; for (const y of [0.55, 1.05]) beam(M, [xe, yb + y, -2.65], [xe, yb + y, 2.65], 0.1, 0.1); K.solid(xe - 0.06, xe + 0.06, yb, yb + 1.1, -2.65, 2.65); }
  }
  M.ink(INK.timber, SURF.wood, 0.1); for (const x of [-hr - 1.3, -hr, hr, hr + 1.3]) for (const e of [-1, 1]) { beam(M, [x, -0.6, e * 2.72], [x, H + (e < 0 || x < 0 ? 1.1 : 1.1), e * 2.72], 0.26, 0.26); K.round(x, e * 2.72, 0.16, -0.6, H + 1.1); }
  for (const e of [-1, 1]) for (let i = 1; i <= n; i++) beam(M, [-hr - 1.3, rise * i - 0.25, e * 2.72], [hr + 1.3, rise * i - 0.25, e * 2.72], 0.18, 0.24);
  F.at(0, 0, 0, 0); F.ink(INK.board, SURF.wood, 0.15).box(x0 + 1.3 + hr, y0 + H / 2, z, hr + 1.3, H / 2, 2.7, 0, 0.8);
}

/* the plank bridges: from a place on one roof to a place on another, a hand over the slates at each end */
const BRIDGES = [
  ['west3', [-206, -233.5], 'west2', [-206, -245.5]], ['west2', [-214, -260.5], 'west1', [-214, -272.5]],
  ['west1', [-206, -287.5], 'bay2', [-198.5, -311.5]], ['bay1', [-209.5, -336.3], 'north', [-209.5, -343.5]], ['bay3', [-179.8, -331], 'lane2', [-150.5, -346]],
  ['lane1', [-133, -334.5], 'lane2', [-133, -343.5]], ['lane2', [-145, -358.5], 'lane3', [-145, -368.5]], ['lane3', [-152, -384.5], 'foot', [-152, -393]],
  ['lane1', [-126.5, -324], 'rolls', [-110.5, -342]],
];
export function bridgeEnds() {
  const on = (id, p) => [p[0], roofAt(shedBy(id), p[0], p[1]) + 0.12, p[1]];
  /* and the last from the shoulder of the furnace house's gable to the nearest shed's */
  return [...BRIDGES.map(([p, a, q, b]) => [p + ' to ' + q, on(p, a), on(q, b)]), ['works to west1', [-187.3, PLAT.y + WK.wall + 2.36, -289.2], on('west1', [-198.8, -286])]];
}
function bridges(M, zone, tops) {
  for (const [, a, b] of bridgeEnds()) bridge(M, zone, tops, a, b);
}

/* ---------------- the piece ---------------- */
const NEAR = { great: 330, sheds: 190 };
function* build(g, zone) {
  const t0 = performance.now(), out = { smokes: [], fires: [], lamps: [], glows: [], coals: [] }, tops = new Tops();
  const D = yield* houses(); yield; D.add(g, zone); yield; const W = watch(g, [D]), t1 = performance.now();
  const mk = (s) => { const M = new Mesher(35520 + s); M.at(0, 0, 0, 0); return M; }, great = mk(0), way = mk(1), sheds = mk(2), ground = mk(3), farGreat = mk(4), farRest = mk(5);
  platformAndSteps(great, zone, tops, true, out); platformAndSteps(farGreat, null, null, false, null); yield;
  works(great, zone, tops, FURNACE, true, out); yield; works(farGreat, null, null, FURNACE, false, null); yield; armory(great, zone, tops, ARMORY, true, out); armory(farGreat, null, null, ARMORY, false, null);
  yield; trestle(way, farGreat, zone, tops); yield;
  for (const s of SHEDS) { shed(sheds, zone, tops, s, true, out); shed(farRest, null, null, s, false, null); yield; }
  bridges(sheds, zone, tops); yield; pave(ground, true); yield; furnish(ground, zone, tops, out); yield; pave(farRest, false); yield;
  /* the paving, stood on */
  tops.put('ground', -140, -300, 92, 4.5, 0, (x, z) => streetY(-300 + z) + 0.07); tops.put('ground', (YARD.x0 + YARD.x1) / 2, -225.5, 29, 17.5, 0, (x, z) => streetY(-225.5 + z) + 0.07); tops.put('ground', -118, -304, 4, 106, 0, (x, z) => streetY(-304 + z) + 0.08);
  tops.lay(zone); yield;
  const tris = {}, mesh = function* (M, name, shadow = true) { tris[name] = M.size / 3; const m = yield* M.meshSteps('ironhaven:hammers:' + name); m.castShadow = shadow; yield; return m; };
  const m = { great: yield* mesh(great, 'works'), way: yield* mesh(way, 'trestle'), sheds: yield* mesh(sheds, 'sheds'), ground: yield* mesh(ground, 'yard'), farGreat: yield* mesh(farGreat, 'works-far', false), farRest: yield* mesh(farRest, 'sheds-far', false) };
  const sm = smoke(out.smokes), cb = coalbed(out.coals), gl = glow(out.glows, (x, z) => (Math.abs(x - FURNACE.x) < 23.5 && z > -291 && z < PLAT.z1 ? PLAT.y : Math.abs(x - ARMORY.x) < 13 && z < -307.6 && z > -316 ? ARMORY.y + 0.45 : streetY(z) + 0.07));
  if (G.fx) for (const k of ['fires', 'lamps'] /* (its smoke is ribbons of its own, `sm`: Session 3767) */) if (G.fx[k]) for (const l of out[k]) { l.zone = 'ironhaven'; G.fx[k].push(l); }
  /* one thing the renderer asks every frame (it is an LOD to it): which finish of each half is drawn */
  const root = new THREE.Object3D(); root.name = 'ironhaven:hammers:root'; root.isLOD = true; root.autoUpdate = true; root.add(...Object.values(m), sm, cb, gl); g.add(root);
  const near = { great: true, sheds: true }; let hold = false; const B = PLAN.districts.hammers.box;
  const set = (k, on) => { near[k] = on; if (k === 'great') { m.great.visible = m.way.visible = on; m.farGreat.visible = !on; cb.visible = on; } else { m.sheds.visible = m.ground.visible = on; m.farRest.visible = !on; } };
  root.update = (cam) => { gl.visible = near.great || U.uNight.value > 0.08; if (hold) return; const p = cam.position, d = Math.hypot(Math.max(0, B[0] - p.x, p.x - B[1]), Math.max(0, B[2] - p.z, p.z - B[3])); for (const k in near) { const want = d < NEAR[k] + (near[k] ? 20 : 0); if (want !== near[k]) set(k, want); } };
  set('great', true); set('sheds', true);
  return { root, district: D, watch: W, meshes: m, tris, tops, lines: LINES, trestle: TRESTLE, show: (mode) => { hold = mode !== 'auto'; if (hold) for (const k in near) set(k, mode === 'near'); D.show(mode); }, ms: performance.now() - t0, took: { houses: t1 - t0 } };
}
/* no grass in the district: its ground is cinders and setts. The south lane, two broad boxes, and one for the corner under
   the trestle; nothing south of z -198 east of x -185, which is Low Town's */
const BARE = [[-226, -186, -198, -190], [-226, -46, -298, -198], [-216, -80, -377, -303], [-203, -80, -411, -377]].map((box) => ({ box }));

export const HAMMERS = {
  id: 'hammers', order: 7,
  paint(bare) { bare(BARE); },
  build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; }, t = along(30), u = along(80);
    return {
      'ironhaven-hammers': { name: 'Ironhaven: the Hammers, under the Great Stack', what: 'A clear morning in the yard of the ironworks, in the west of the city, facing the furnace: its great chimney goes up 44 m from the middle of a dark stone house, iron runs glowing out of its mouth onto the platform, and round you are cranes, carts, heaps of ore and coal, a hammer the size of a cart and sheds with their forges burning. Glowing iron burns a foot that stays on it. The furnace house’s left-hand door opens. You have the great jump and the glide: the chimney’s rim holds you, and so does every roof.', hour: 9.5, zone: 'ironhaven',
        say: 'The Hammers. Jump to the chimney’s rim, or onto a shed roof and run the plank bridges.',
        at: facing(-161, -209.8, STACK[0], STACK[1]), setup, open() { G.cam.pitch = -0.3; } /* the eye lifted to the chimney's top */ },
      'ironhaven-trestle': { name: 'Ironhaven: the ore trestle, over the sheds', what: 'A clear morning on the timber railway that brings the ore from the mine, just inside the city wall and about 28 m up, facing down it: it runs on over the roofs of the ironworks’ sheds, turns, and ends at a stage over the street beside the great chimney. A stair goes down to the street from there. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'Walk down to the stage by the chimney. The stair to the street is at its far left corner; or jump off onto the roofs.',
        at: facing(t[0], t[2], u[0], u[2]), y: t[1], setup },
    };
  },
};
