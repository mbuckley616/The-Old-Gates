/* The Gilded Coast, piece 20 (Session 3734): the great inn on the Avenue, inside. A hall two storeys high with a stone floor and
   orange trees in it, a stair, a gallery round, a room to eat in behind the long balcony, and chambers over that. Over the desk
   hangs a loft where music was played for the hall; its stair was taken out, and the only way to it now is by the chandelier.
   Its house is `HOUSES.hotel` (coast-rooms-houses.js); everything below is in that house's own metres */
import { Mesher, SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { A, partX, partZ, dado, cornice, chequer, parquet, goodBed, glass, orange, chandelier, round, seat } from './coast-rooms-suite.js';
import { shelter } from './shelter.js';
import { lodge } from './lodgings.js';
import { lying } from './beds.js';
import { doors } from './roomkit.js';
import { paid } from '../game/lodging.js';

const H = HOUSES.hotel, [, F1, F2, F3] = H.sy, hx = 5.1, hz = 5.25, G0 = 2.55, SX = 3.5;   /* G0 the hall's front under the arcade, SX the stair's side */
const WELL = { x0: -hx, x1: 0.4, z0: -hz, z1: -0.9 }, LOFT = { x1: -3.4, z1: -2.72 }, LUSTRE = { x: -1.5, z: -3.95, r: 0.82, y: F1 - 0.2 }, PX = 2.0, MID = 0.6, DOOR = { let: [2.6, 3.5], night: [-1.7, -0.8] };
const NIGHT = { x: -2.6, z: -4.02, top: 0.62, y: F2 }, LETBED = { x: -2.6, z: 1.86, top: 0.66, y: F2 }, OUT = { x: 1.344 };
export const PLACES = [
  { id: 'keeper', x: -4.4, z: -4.3, y: 0, yaw: Math.PI }, { id: 'porter', x: -2.3, z: 1.9, y: 0, yaw: Math.PI }, { id: 'wait', x: 1.55, z: 1.55, y: 0, yaw: Math.PI, sit: 0.48 }, { id: 'fire', x: 0.3, z: -3.5, y: 0, yaw: 0.6, sit: 0.5 },
  { id: 'table', x: -3.9, z: 3.0, y: F1, yaw: Math.PI / 2, sit: 0.5 }, { id: 'table2', x: -0.55, z: 3.3, y: F1, yaw: -Math.PI / 2, sit: 0.5 }, { id: 'waiter', x: 2.6, z: 0.4, y: F1, yaw: 2.4 }, { id: 'rail', x: 0.9, z: -3.2, y: F1, yaw: Math.PI / 2 }, { id: 'maid', x: 2.7, z: -3.4, y: F2, yaw: 0 },
];

function hall(K) {
  const { M } = K; chequer(K, -hx, hx, -hz, G0);
  const holes = (side, k = 0) => K.openings.filter((o) => o.side === side && o.k === k).map((o) => [o.u - o.w / 2 - 0.1, o.u + o.w / 2 + 0.1]);
  K.face('B', hx, hz, () => { dado(K, -hx, SX, 1.0, A.dove, A.gilt, []); }); K.face('L', hx, hz, () => dado(K, -G0, hz, 1.0)); K.face('F_', hx, G0, () => { dado(K, -hx, hx, 0.7, A.dove, A.gilt, holes('F_').filter((q) => q[1] > 2.9)); K.leafDoor(K.openings.find((o) => o.door), { ink: 0x3e5a58 }); });
  /* the stair: pale stone, a carpet up it, brass at each tread's foot */
  K.tread(SX, hx, 2.25, -2.6, 0, F1, 24, { tiled: false, ink: A.marble, riser: C.tile, string: C.stone }); carpet(K, (SX + hx) / 2 - 0.42, (SX + hx) / 2 + 0.42, 2.25, -2.6, 0, F1, 24, A.wine); K.rail([SX, 0, 2.2], [SX, F1, -2.55], { ink: W.iron2, cap: A.walnut, ends: 1 });
  /* the desk under the loft: walnut, a stone top, the board of keys behind */
  { const z0 = -3.35, z1 = -2.8; K.ink(A.walnut, SURF.wood, 0.05); K.b(-hx, -3.1, 0, 1.0, z0, z1); K.sub(0, 0, z1, 0, () => dado(K, -hx, -3.1, 0.98, A.walnut, A.gilt)); M.ink(A.marble, SURF.slab, 0.02); K.b(-hx, -3.04, 1.0, 1.06, z0 - 0.04, z1 + 0.06); K.top(-hx, -3.1, 1.06, z0, z1); K.dark(-hx, -3.1, 0, 1, z0, z1); K.open(-4.2, 1.065, -3.05, 0.1); K.candle(-4.75, 1.06, -3.1, 0.18); K.lamp(-4.75, 1.4, -2.95, 0.9, 5); M.ink(W.brass, SURF.plain, 0.03).drum(-3.5, 1.06, -3.0, 0.07, 0.02, 0.06, 10); K.book(-3.75, 1.06, -3.2, 0.3, A.green); K.book(-3.74, 1.1, -3.2, 0.1, A.wine); }
  K.sub(-hx, 0, -4.35, Math.PI / 2, () => { K.ink(A.walnut, SURF.wood, 0.04); K.b(-0.62, 0.62, 1.2, 2.25, 0, 0.05); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { M.ink(0x3a281a, SURF.plain, 0); const x = -0.5 + i * 0.2, y = 1.36 + j * 0.32; K.b(x - 0.08, x + 0.08, y - 0.12, y + 0.12, 0.05, 0.053); if ((i * 7 + j * 5) % 4) { M.ink(W.brass, SURF.plain, 0.05); K.b(x - 0.006, x + 0.006, y - 0.07, y + 0.05, 0.055, 0.065); K.b(x - 0.025, x + 0.025, y + 0.03, y + 0.08, 0.055, 0.063); } } });
  /* the hearth on the back wall, its glass over it, two deep chairs to it */
  K.sub(1.7, 0, -hz, 0, () => { M.ink(A.marble, SURF.slab, 0.03); for (const s of [-1, 1]) { K.b(s * 0.82 - 0.17, s * 0.82 + 0.17, 0, 1.12, 0, 0.34); K.b(s * 0.82 - 0.21, s * 0.82 + 0.21, 1.0, 1.12, 0, 0.38); } K.b(-1.08, 1.08, 1.12, 1.22, 0, 0.44); K.b(-0.66, 0.66, 0.9, 1.12, 0, 0.3); M.ink(0x1b1613, SURF.plain, 0); K.b(-0.66, 0.66, 0, 0.92, 0, 0.03, 1); M.ink(A.slate, SURF.slab, 0.03); K.b(-1.05, 1.05, 0, 0.03, 0, 0.8); K.logs(0, 0.05, 0.2, 0.55, 0.45); K.solid(-1.05, 1.05, 0, 1.22, 0, 0.42); K.lamp(0, 0.7, 0.65, 1.2, 6); glass(K, 0, 2.15, 0.62, 0.72); for (const s of [-1, 1]) K.sconce(s * 0.95, 2.0, 0.02); K.jug(-0.8, 1.22, 0.22, A.celadon); K.jug(0.8, 1.22, 0.22, A.celadon); });
  K.rug(1.2, -3.25, 1.35, 0.85, A.wine, A.gilt); K.chair(0.35, -3.35, 0.95 + Math.PI / 2 + Math.PI, { arms: true, ink: A.green }); K.chair(2.75, -3.45, -0.9, { arms: true, ink: A.green });
  /* what somebody was at: an orange, its peel in one long curl, on the small table by the chairs; and gloves */
  round(K, 1.55, -2.75, 0.3, 0.62, null); K.ball(1.5, 0.665, -2.75, 0.042, 0xe08a34); M.ink(0xd07a1e, SURF.plain, 0.03); K.bend(Array.from({ length: 22 }, (_, i) => { const a = i * 0.55, r = 0.045 + 0.02 * Math.sin(i * 0.4); return [1.66 + Math.cos(a) * r, 0.63 + (i < 16 ? 0.004 : 0.004 - (i - 16) * 0.03) + 0.012 * (i % 2), -2.68 + Math.sin(a) * r + (i < 16 ? 0 : (i - 15) * 0.02 + 0.1)]; }), 0.016, 0.005);
  /* trees in tubs, a bench under the window, somebody's trunks by the door */
  orange(K, -2.75, 1.0, 2.0); orange(K, 2.7, -4.4, 1.7); orange(K, -4.65, -0.9, 2.1); K.settle(1.4, 2.12, Math.PI, 0.9, 1.05); K.rug(-2.2, -0.55, 1.5, 1.05, A.indigo, A.gilt);
  round(K, -0.35, 0.0, 0.55, 0.78, null); K.jug(-0.35, 0.78, 0, A.dove); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.13 + 0.05 * (i % 3); M.ink(0x55693f, SURF.plain, 0.05); K.beam([-0.35, 1.0, 0], [-0.35 + Math.cos(a) * r, 1.24 + 0.06 * (i % 3), Math.sin(a) * r], 0.01, 0.01); K.ball(-0.35 + Math.cos(a) * r, 1.27 + 0.06 * (i % 3), Math.sin(a) * r, 0.045, [0xc98a86, C.tile, 0xb04a44][i % 3], SURF.plain, 6); }
  K.kist(-1.4, 2.05, 0.46, 0.26, 0.5, 0x5a3a28); K.kist(-1.42, 2.05, 0.34, 0.2, 0.32, A.green, 0.5); K.sub(-0.62, 0, 2.1, 0.3, () => { K.ink(0x6b4a2e, SURF.cloth, 0.04); K.b(-0.2, 0.2, 0, 0.3, -0.13, 0.13, 0.9); K.bend([[-0.1, 0.3, 0], [-0.07, 0.4, 0], [0.07, 0.4, 0], [0.1, 0.3, 0]], 0.02, 0.02); K.solid(-0.2, 0.2, 0, 0.3, -0.13, 0.13); });
  for (const x of [-1.2, 1.2]) { K.lantern(x, F1 - 1.0, 0.9, 0.7, 1.1); K.lamp(x, F1 - 1.0, 0.9, 1.1, 7); }
  /* pillars that carry the great floor's edge */
  for (const [x, z] of [[WELL.x1, WELL.z1], [-2.3, WELL.z1]]) column(K, x, 0, z, 0.15, F1 - 0.3);
  chandelier(K, LUSTRE.x, LUSTRE.y, LUSTRE.z, LUSTRE.r, F2 - 0.16); K.lamp(LUSTRE.x, LUSTRE.y + 0.3, LUSTRE.z, 2.2, 9); K.round(LUSTRE.x, LUSTRE.z, LUSTRE.r + 0.06, LUSTRE.y - 0.1, LUSTRE.y + 0.05, true);
}
function column(K, x, y, z, r, h, ink = A.marble) { const { M } = K; M.ink(ink, SURF.slab, 0.02).drum(x, y + 0.2, z, r, r * 0.86, h - 0.42, 16, false); M.ink(C.tile, SURF.plain, 0.02); K.b(x - r * 1.4, x + r * 1.4, y, y + 0.1, z - r * 1.4, z + r * 1.4, 1); M.drum(x, y + 0.1, z, r * 1.3, r * 1.05, 0.1, 16); K.ink(A.gilt, SURF.plain, 0.03); M.drum(x, y + h - 0.24, z, r * 0.9, r * 1.3, 0.14, 16); M.ink(C.tile, SURF.plain, 0.02); K.b(x - r * 1.4, x + r * 1.4, y + h - 0.1, y + h, z - r * 1.4, z + r * 1.4, 1); K.round(x, z, r * 1.2, y, y + h); }
/* a runner up a flight, a rod at the back of every tread */
function carpet(K, x0, x1, z0, z1, y0, y1, n, ink) { const go = (z1 - z0) / n, ri = (y1 - y0) / n, d = Math.sign(go); for (let i = 0; i < n; i++) { const y = y0 + ri * (i + 1) + 0.006, a = z0 + go * i - d * 0.012, b = z0 + go * (i + 1); K.M.ink(ink, SURF.cloth, 0.02); K.Q([x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b], [0, 1, 0]); K.Q([x0, y - ri, a], [x1, y - ri, a], [x1, y, a], [x0, y, a], [0, 0, -d]); K.M.ink(W.brass, SURF.plain, 0.02); K.b(x0 - 0.05, x1 + 0.05, y, y + 0.014, b - 0.014, b - d * 0.004, 1); } }

function salon(K) {
  const { M } = K, deck = [[-hx, SX, WELL.z1, hz], [WELL.x1, SX, -hz, WELL.z1], [SX, hx, 1.0, hz], [SX, hx, -hz, -2.6], [-hx, LOFT.x1, -hz, LOFT.z1]]; K.storey(F1, deck, { along: 'z', paint: C.tile, beams: A.cream }); for (const [a, b, c, d] of deck.slice(0, 4)) parquet(K, a, b, c, d, F1 + 0.001);
  K.rail([WELL.x1, F1, -hz + 0.05], [WELL.x1, F1, WELL.z1], { ink: W.iron2, cap: A.walnut, ends: 3 }); K.rail([WELL.x1, F1, WELL.z1], [-hx + 0.05, F1, WELL.z1], { ink: W.iron2, cap: A.walnut, ends: 0 }); K.rail([SX, F1, 1.0], [SX, F1, -2.55], { ink: W.iron2, cap: A.walnut, ends: 3 }); K.rail([hx - 0.05, F1, 1.0], [SX, F1, 1.0], { ink: W.iron2, cap: A.walnut, ends: 0 });
  K.tread(SX, hx, 2.25, -2.3, F1, F2, 22, { tiled: false, ink: 0x9a7750, riser: C.tile, string: A.walnut }); K.rail([SX, F1, 2.2], [SX, F2, -2.25], { ink: W.iron2, cap: A.walnut, ends: 1 });
  K.sub(0, F1, 0, 0, () => {
    const win = (side, k) => K.openings.filter((o) => o.side === side && o.k === k); K.face('F_', hx, hz, () => { const O = win('F_', 1); dado(K, -hx, hx, 0.9, A.dove, A.gilt, O.map((o) => [o.u - o.w / 2 - 0.08, o.u + o.w / 2 + 0.08])); cornice(K, -hx, hx, F2 - F1 - 0.13); for (const o of O) { const y = 3.15; K.ink(A.gilt, SURF.plain, 0.03); K.b(o.u - o.w / 2 - 0.3, o.u + o.w / 2 + 0.3, y, y + 0.07, 0.08, 0.16); for (const s of [-1, 1]) { const a = o.u + s * (o.w / 2 + 0.24), b = o.u + s * (o.w / 2 - 0.06); K.drape(Math.min(a, b), Math.max(a, b), y, y - 0.04, 0.13, A.green, null, 0.07); } K.drape(o.u - o.w / 2 - 0.26, o.u + o.w / 2 + 0.26, y, 0.3, 0.17, A.green, null, 0.11); } });
    K.face('L', hx, hz, () => { dado(K, -hz, -WELL.z1, 0.9); cornice(K, -hz, hz, F2 - F1 - 0.13); glass(K, -3.0, 2.0, 0.55, 0.85); for (const s of [-1, 1]) { K.sconce(-3.0 + s * 0.95, 1.95, 0.02); } K.lamp(-3.0, 1.9, 0.4, 1.1, 6); });
    /* tables under white cloths, laid; one that has just been left */
    const T = [[-3.35, 3.55], [-0.55 - 0.75, 3.55], [-3.35, 1.0], [-0.95, 1.05]]; T.forEach(([x, z], i) => { round(K, x, z, 0.5, 0.75); for (const s of [-1, 1]) seat(K, x + s * (0.78 + (i === 1 && s > 0 ? 0.25 : 0)), z + (i === 1 && s > 0 ? 0.2 : 0), -s * Math.PI / 2 + (i === 1 && s > 0 ? 0.6 : 0)); for (const s of [-1, 1]) { K.plate(x + s * 0.27, 0.755, z, i === 1 ? 1 : 0); K.M.ink(C.glass, SURF.plain, 0.05).drum(x + s * 0.22, 0.755, z + 0.2, 0.025, 0.006, 0.02, 8).drum(x + s * 0.22, 0.77, z + 0.2, 0.006, 0.006, 0.05, 6).drum(x + s * 0.22, 0.82, z + 0.2, 0.018, 0.034, 0.07, 8, false); } K.candle(x, 0.755, z, 0.16); if (i % 2) K.lamp(x, 1.05, z, 0.5, 3.5); });
    /* the sideboard, and what is on it */
    K.sub(1.95, 0, 4.7, Math.PI, () => {}); K.sub(2.9, 0, 3.4, -Math.PI / 2, () => { K.ink(A.walnut, SURF.wood, 0.04); K.b(-0.85, 0.85, 0.12, 0.95, -0.52, -0.05); K.sub(0, 0.1, -0.05, 0, () => dado(K, -0.85, 0.85, 0.85, A.walnut, A.gilt)); M.ink(A.marble, SURF.slab, 0.02); K.b(-0.9, 0.9, 0.95, 1.0, -0.56, 0.0); K.solid(-0.87, 0.87, 0, 1.0, -0.56, 0); K.lemons(-0.5, 1.0, -0.28, 0.17, 10); K.jug(0.0, 1.0, -0.3, A.celadon); K.bottle(0.25, 1.0, -0.3); K.bottle(0.37, 1.0, -0.36); K.bottle(0.42, 1.0, -0.22); K.plate(0.68, 1.0, -0.28, 1); });
    orange(K, -4.6, 4.7, 1.6); orange(K, 0.35, 4.7, 1.6); for (const x of [-2.2, 1.7]) { K.lantern(x, 2.55, 2.2, 0.9, 1.1); K.lamp(x, 2.5, 2.2, 1.2, 7); }
    /* the gallery: a long table of stone, two likenesses of ships */
    K.sub(1.9, 0, -hz, 0, () => { dado(K, -1.5, 1.6, 0.9); K.picture(-0.55, 1.85, 0.02, 0.42, 0.3, [C.sea2, 0x5f8a92, 0xc9b98e]); K.picture(0.75, 1.85, 0.02, 0.3, 0.36, [0x5a6a4a, 0x8aa0a0, 0xd8c79c]); }); K.settle(2.0, -4.7, 0, 0.8, 1.0); K.lantern(2.2, 2.6, -3.0, 0.9, 1); K.lamp(2.2, 2.5, -3.0, 1.0, 6);
    /* the loft: a carved front, music stands, what was left when the stair was taken */
    K.rail([LOFT.x1, 0, LOFT.z1], [-hx + 0.05, 0, LOFT.z1], { ink: A.gilt, cap: A.walnut, ends: 1 }); K.rail([LOFT.x1, 0, -hz + 0.05], [LOFT.x1, 0, -4.75], { ink: A.gilt, cap: A.walnut, ends: 2 }); K.ink(A.walnut, SURF.wood, 0.04); K.b(-hx, LOFT.x1 + 0.03, -0.42, 0.0, LOFT.z1, LOFT.z1 + 0.05); K.b(LOFT.x1, LOFT.x1 + 0.05, -0.42, 0.0, -hz, LOFT.z1 + 0.05); K.sub(0, -0.42, LOFT.z1 + 0.05, 0, () => { K.ink(A.gilt, SURF.plain, 0.04); for (let i = 0; i < 6; i++) K.b(-hx + 0.12 + i * 0.27, -hx + 0.3 + i * 0.27, 0.09, 0.32, 0, 0.012); });
    column(K, LOFT.x1 - 0.12, -F1, LOFT.z1 - 0.0, 0.1, F1 - 0.4); K.sub(-3.85, 0, -3.35, 2.6, () => { K.ink(W.brass, SURF.plain, 0.03); K.beam([0, 0, 0], [0, 1.0, 0], 0.025, 0.025); for (const a of [0, 2.1, 4.2]) K.beam([0, 0.15, 0], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], 0.018, 0.018); K.ink(A.walnut, SURF.wood, 0.03); K.beam([-0.2, 1.12, 0.05], [0.2, 1.12, 0.05], 0.02, 0.26); K.ink(C.tile, SURF.plain, 0.02); K.b(-0.15, 0.13, 1.0, 1.24, 0.065, 0.07); }); viol(K, -5.0, -3.3);
  });
}
/* a bass viol leant in a corner */
function viol(K, x, z) { K.sub(x, 0, z, 1.9, () => { const { M } = K, n = 20, R = (i) => { const a = i / n * 6.2832; return [Math.sin(a) * (0.2 + 0.05 * Math.cos(a) * -1 - 0.075 * Math.pow(Math.max(0, Math.abs(Math.sin(a)) - 0.8) / 0.2, 2)), 0.5 - Math.cos(a) * 0.36]; }; for (let i = 0; i < n; i++) { const [a, b] = R(i), [c, d] = R(i + 1); for (const [k, s] of [[0.09, 1], [-0.05, -1]]) { M.ink(0x8a4a20, SURF.wood, 0.03); K.T([0, 0.5, k], [a, b, k], [c, d, k], [0, 0, s]); } M.ink(0x5a2c12, SURF.wood, 0.03); K.Q([a, b, -0.05], [c, d, -0.05], [c, d, 0.09], [a, b, 0.09], [a, b - 0.5, 0]); } K.ink(W.dark, SURF.plain, 0); K.b(-0.022, 0.022, 0.55, 1.4, 0.09, 0.12, 1); K.b(-0.05, 0.05, 0.36, 0.38, 0.09, 0.15, 1); K.solid(-0.2, 0.2, 0, 1.2, -0.1, 0.12); }); }

function chambers(K) {
  const { M } = K, top = F3 - 0.13; const deck = [[-hx, SX, -hz, hz], [SX, hx, 1.0, hz], [SX, hx, -hz, -2.3]]; K.storey(F2, deck, { along: 'x', paint: C.tile, beams: A.cream }); K.ceiling(-hx, hx, -hz, hz, top, { paint: C.lime, beams: A.cream }); K.shellOf(() => {}); K.solid(-hx, hx, top, top + 0.4, -hz, hz);
  K.rail([SX, F2, 1.0], [SX, F2, -2.25], { ink: W.iron2, cap: A.walnut, ends: 3 }); K.rail([hx - 0.05, F2, 1.0], [SX, F2, 1.0], { ink: W.iron2, cap: A.walnut, ends: 0 });
  partX(K, PX, F2, top, -hz, hz, [[...DOOR.night, 2.2], [...DOOR.let, 2.2]], { ink: A.cream, back: A.rose }); partZ(K, MID, F2, top, -hx, PX, [], { ink: A.rose, back: A.celadon }); K.rug(2.75, 0.2, 0.45, 4.2, A.wine, A.gilt, F2 + 0.014);
  K.sub(0, F2, 0, 0, () => {
    /* the chamber to let: a bed with hangings, the Avenue before its windows */
    goodBed(K, LETBED.x, LETBED.z, { ink: A.wine, posts: 2.25, top: LETBED.top, hw: 0.9 }); K.rug(-2.6, 3.9, 1.7, 0.75, A.indigo, A.gilt); K.sub(-4.75, 0, 3.6, Math.PI / 2, () => { K.ink(A.walnut, SURF.wood, 0.04); K.b(-0.5, 0.5, 0.72, 0.78, -0.25, 0.28); for (const s of [-1, 1]) for (const d of [-0.2, 0.22]) K.b(s * 0.45 - 0.025, s * 0.45 + 0.025, 0, 0.72, d - 0.025, d + 0.025); K.solid(-0.5, 0.5, 0, 0.78, -0.3, 0.28); K.open(-0.1, 0.785, 0.05, 0.1); K.candle(0.38, 0.78, -0.05, 0.16); K.lamp(0.38, 1.1, 0.05, 0.9, 5.5); }); seat(K, -4.05, 3.65, -Math.PI / 2, A.wine); K.face('L', hx, hz, () => glass(K, -1.6 - 0.35, 1.75, 0.34, 0.5));
    K.sub(1.0, 0, 1.0, 0, () => { K.ink(A.walnut, SURF.wood, 0.04); K.b(-0.62, 0.62, 0.08, 2.05, -0.3, 0.22); K.sub(0, 0.12, 0.22, 0, () => { for (const s of [-1, 1]) { K.ink(A.walnut, SURF.wood, 0.08); K.b(s * 0.31 - 0.28, s * 0.31 + 0.28, 0.04, 1.85, 0, 0.02); K.ink(A.gilt, SURF.plain, 0.03); K.b(s * 0.05 - 0.012, s * 0.05 + 0.012, 0.85, 1.0, 0.02, 0.05); } }); K.b(-0.68, 0.68, 2.05, 2.15, -0.32, 0.28); K.solid(-0.64, 0.64, 0, 2.15, -0.32, 0.25); }); K.lantern(-0.5, 2.1, 3.0, 0.8, 1); K.lamp(-0.5, 2.1, 3.0, 1.1, 6);
    /* the chamber for one night */
    goodBed(K, NIGHT.x, NIGHT.z, { ink: A.indigo, top: NIGHT.top }); K.rug(-1.0, -3.5, 0.5, 1.0, A.wine, A.gilt); K.table(-0.95, -4.85, 0.4, 0.26, 0.72, { trestle: false }); K.jug(-1.1, 0.72, -4.85, C.tile); K.candle(-0.75, 0.72, -4.85, 0.14); K.lamp(-0.75, 1.05, -4.7, 0.9, 5.5); seat(K, 0.3, -4.6, 0.5, A.indigo); K.kist(1.3, -0.1, 0.45, 0.25, 0.46, A.green); K.sub(-hx, 0, -1.5, Math.PI / 2, () => K.picture(0, 1.6, 0.02, 0.4, 0.28, [C.sea, 0x8fb0ae, 0xe0cfa0])); K.lantern(-1.2, 2.1, -2.0, 0.8, 1); K.lamp(-1.2, 2.1, -2.0, 1.0, 6);
    orange(K, 2.75, 4.7, 1.5); K.lantern(2.75, 2.2, -1.6, 0.75, 1); K.lamp(2.75, 2.2, -1.6, 1.0, 6); K.lantern(2.75, 2.2, 1.9, 0.75, 1); K.lamp(2.75, 2.2, 1.9, 0.8, 5); K.sub(4.3, 0, -hz, 0, () => K.shelves(-0.7, 0.7, 0.02, 0.36, [0.5, 0.95, 1.4], 0.35, (x, y, z, i) => { M.ink([C.tile, C.sail, 0x9fb4b8][i % 3], SURF.cloth, 0.05); for (let k = 0; k < 3; k++) K.b(x - 0.13, x + 0.13, y + k * 0.055, y + k * 0.055 + 0.05, z - 0.12, z + 0.12); })); K.solid(3.6, 5.0, 0, 1.85, -hz, -hz + 0.38);
  });
}
function letRoom(K, g, zone) {
  const [z0, z1] = DOOR.let, lw = z1 - z0 - 0.06, lh = 2.16, D = new Mesher(37351); D.ink(A.walnut, SURF.wood, 0.04).box(0, lh / 2, lw / 2, 0.024, lh / 2, lw / 2 - 0.004); D.ink(A.gilt, SURF.plain, 0.02); for (const s of [-1, 1]) { for (const [a, b] of [[0.2, 0.95], [1.15, 1.98]]) for (const e of [a, b]) D.box(s * 0.026, e, lw / 2, 0.006, 0.012, lw / 2 - 0.14); D.box(s * 0.05, 1.03, lw - 0.1, 0.012, 0.07, 0.025); }
  return lodge(g, zone, { id: 'coast-hotel-room', zone: 'coast-hotel', at: [0, 0, 0, H.yaw], y: F2, kind: 'bound', chest: [LETBED.x, 3.32, Math.PI], pegs: { lay: [1.8, 1.5, 1.2].map((y) => [PX - 0.22, F2 + y, 4.5]), wall: PX - 0.07, face: -1 }, paper: [PX + 0.08, F2 + 1.5, 2.1, -Math.PI / 2], bed: [LETBED.x + 1.25, LETBED.z + 0.6], door: { x: PX, z0, z1, h: 2.2, in: -1, room: [-hx, MID, PX, hz], leaf: D.mesh('door:coast-hotel-room') } });
}

let tick = null;
export const HOTEL = rowOf(H, {
  id: 'coast-hotel', name: 'The Inn on the Avenue', within: 'Within the inn on the Avenue', y: H.F, stand: [-4.03, 1.75], leave: [-4.03, 2.0], light: LIGHT,
  roof: () => F3 - 0.13, step: (x, z, y) => (y < 0.3 ? 'step_stone' : 'step_wood'), plan: [planOf(H, -hx, -hz, hx, G0)],
  build(g, zone) {
    const K = new Port(zone, H, 3735, 'sun'); K.paint = 0x5b7a80; K.sash = 0xb9b09a;
    K.shell({ hx, hz, front0: G0, top: F3, ink: (side, k) => [k === 0 ? A.cream : k === 1 ? A.celadon : A.rose, SURF.plaster], out: (side) => ({ out: side === 'F_' ? 27 : 18, low: 0 }), mode: (side, o, i) => (o.shop ? 'glass' : o.k === 1 ? 'open' : ['half', 'open', 'low', 'half'][(i + o.k) % 4]) });
    hall(K); salon(K); chambers(K); const spots = letRoom(K, g, zone); K.sub(0, F2, 0, 0, () => K.solid(LETBED.x - 0.55, LETBED.x + 0.55, 0, 0.62, 2.98, 3.68));
    shelter({ id: 'coast-hotel', zone: 'coast-hotel', kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: H.E, rise: 1, floor: F2 });
    const [bx, bz] = spot(H, -4.55, -4.9), out = K.close(g, 'coast-hotel', { sky: 2.3 }); tick = out.tick;
    return { ...out, spots, chests: [{ id: 'coast-hotel:loft', x: bx, z: bz, yaw: H.yaw + Math.PI, y: F1, reach: 2 }] };
  },
  tick: (p, dt) => tick && tick(p, dt),
});
const onto = spot(H, OUT.x, 4.55), balcony = spot(H, OUT.x, H.d / 2 + 0.55);
HOTEL.doors = () => [...doors({ ...HOTEL, doors: null }),
  { id: 'coast-hotel:balcony', zone: 'coast-hotel', x: onto[0], z: onto[1], y: F1, r: 1.0, label: 'Go out onto the balcony', door: true, act: (q, play) => play.enterZone('coast', { x: H.x + balcony[0], z: H.z + balcony[1], y: H.F + F1, yaw: H.yaw + Math.PI, name: 'Over the Avenue' }) },
  { id: 'coast-hotel:in', zone: 'coast', x: H.x + balcony[0], z: H.z + balcony[1], y: H.F + F1, r: 1.3, label: 'Go in: The Inn on the Avenue', door: true, act: (q, play) => play.enterZone('coast-hotel', { x: onto[0], z: onto[1], y: F1, yaw: H.yaw, name: HOTEL.name }) }];

const lie = (b) => { const [x, z] = spot(H, b.x, b.z + 0.22), [sx, sz] = spot(H, b.x + 1.25, b.z + 0.5), [hx1, hz1] = spot(H, 0, -1); return lying([x, z], [hx1, hz1], b.y + b.top, [sx, sz, b.y]); };
export const HOTEL_BEDS = [
  { id: 'coast-hotel-bed', region: 'coast', zone: 'coast-hotel', door: true, name: 'The Inn on the Avenue', cost: 25, room: () => lie(NIGHT) },
  { id: 'coast-hotel-room', region: 'coast', zone: 'coast-hotel', door: true, name: 'Your Room on the Avenue', cost: 0, lapsed: () => { if (paid('coast-hotel-room')) return null; const [x, z] = spot(H, 0, 0); return { zone: 'coast-hotel', x, y: 0, z, yaw: H.yaw }; }, room: () => lie(LETBED) },
];
