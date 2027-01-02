/* Portclare's rope walk (Session 3730): fifty-six metres of floor to walk backwards down, spinning. Four ropes could be made here at
   once; one is. Its rafters are the thing worth going in for: planks lie across the ties where rope was once stored, with
   gaps between, and at the far end of them is what somebody put up out of the damp.
   Front (+z) is the street door, at the west end. The floor at 0, the ties' tops at 2.5, the ridge at 5.3 */
import { SURF, W, P, Port, room, inside } from './coast-rooms-port-kit.js';

const X = 3, Z = 27.9, EAVE = 3.35, RIDGE = 5.35, TIE = 2.5, GAP = 3.5, Z0 = 24.5, tie = (i) => Z0 - GAP * i;
/* the bays of the ties that are planked, by the ties each runs between, and how far each lies off the middle */
export const PLANKED = [[0.62, 3, 0], [4, 5, 0.25], [6, 8, -0.2], [9, 10, 0.2], [11, 14.9, 0]];
const wins = (e) => Array.from({ length: 14 }, (_, k) => { const z = Z - (k + 0.5) * Z / 7; return [z - 0.75, z + 0.75, 1.15, 2.35, (k * 3 + e) % 7 === 1 ? 'board' : (k * 5 + e * 2) % 4 === 0 ? 'shut' : 'open']; });

function horse(K, z) {   /* what the ropes lie on: a post each side, a bar with pegs for three of them */
  K.on(0, 0, z); K.ink(P.grey, SURF.wood, 0.1); for (const x of [-1.15, 0.25]) { K.b(x - 0.06, x + 0.06, 0, 0.92, -0.06, 0.06); K.beam([x, 0.5, 0], [x, 0.02, 0.4], 0.06, 0.06); } K.b(-1.3, 0.4, 0.84, 0.93, -0.05, 0.05); for (const x of [-1.05, -0.45, 0.15]) for (const e of [-0.09, 0.09]) K.b(x + e - 0.015, x + e + 0.015, 0.93, 1.08, -0.02, 0.02); K.solid(-1.3, 0.4, 0, 0.98, -0.09, 0.09);
}
function spinner(K, z, x, live) {   /* a wheel in its frame, and the head of hooks it turns */
  K.on(x, 0, z); K.ink(live ? W.oak3 : P.grey2, SURF.wood, 0.08); for (const e of [-1, 1]) { K.b(e * 0.42 - 0.07, e * 0.42 + 0.07, 0, 1.35, -0.09, 0.09); K.b(e * 0.42 - 0.07, e * 0.42 + 0.07, 0, 0.1, -0.5, 0.5); } K.b(-0.49, 0.49, 1.3, 1.42, -0.1, 0.1); K.b(-0.49, 0.49, 1.95, 2.05, -0.06, 0.06); for (const e of [-1, 1]) K.b(e * 0.42 - 0.05, e * 0.42 + 0.05, 1.4, 2.05, -0.06, 0.06);
  K.sub(0, 1.05, 0, 0, () => { K.spokes(0, 0, 0.12, 0.72, live ? W.oak3 : P.grey3, SURF.wood, 0.05); K.spokes(0, 0, 0.05, 0.72, P.grey2, SURF.wood, -0.1); }); K.M.ink(W.iron2, SURF.plain, 0.02).box(0, 1.05, 0, 0.05, 0.05, 0.2); for (const e of [-0.28, 0, 0.28]) K.M.box(e, 1.72, -0.12, 0.015, 0.015, 0.14).box(e, 1.68, -0.26, 0.015, 0.05, 0.015); K.solid(-0.75, 0.75, 0, 1.75, -0.16, 0.2);
}
function build(K, g, zone) {
  K.pools([[0, 2, 25, 5], [0, 1.6, 12, 4.5], [0, 1.6, 0, 4.5], [0, 1.6, -12, 4.5], [0, 2.4, -24, 4.5]], 0.55);
  K.shellOf(() => { K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y1: EAVE, win: { w: wins(0), e: wins(1) }, damp: 1.25 }); for (const [z, f] of [[-Z, 1], [Z, -1]]) { K.on(0, 0, 0); K.M.ink(P.lime, SURF.plaster, 0); K.T([-X, EAVE, z], [X, EAVE, z], [0, RIDGE, z], [0, 0, f]); } K.rafters(X, -Z, Z, EAVE, RIDGE, { gap: GAP / 2, sky: 9, seed: 3 }); });
  /* the floor: earth trodden as hard as stone, a lane of boards down the middle worn pale by three hundred years of feet going backwards */
  K.flags(-X, X, -Z, Z, 0, 0x625848); K.deckBoards(-0.75, 0.75, -Z + 2, Z - 2.2, 0.02, 'z', 0.25); K.side('s', Z).way(0, 2.35, 0.7, P.green);
  /* the ties, and the planks across some of them */
  K.on(0, 0, 0); for (let i = 0; i < 15; i++) { const z = tie(i); K.ink(P.grey2, SURF.wood, 0.1); K.beam([-X, TIE - 0.14, z], [X, TIE - 0.14, z], 0.26, 0.26); K.ink(P.grey, SURF.wood, 0.08); for (const e of [-1, 1]) K.beam([e * (X - 0.02), 1.75, z], [e * (X - 0.75), TIE - 0.2, z], 0.13, 0.13); K.b(-0.09, 0.09, TIE, RIDGE - 0.2, z - 0.09, z + 0.09); K.deck(-X, X, z - 0.14, z + 0.14, TIE, 0.26); }
  for (const [a, b, off] of PLANKED) { const z1 = tie(a) + 0.14, z0 = Math.max(-Z, tie(b) - 0.14), w = b > 14 ? 2.1 : 0.95; K.deckBoards(off - w, off + w, z0, z1, TIE + 0.05, 'z', 0.24); K.on(0, 0, 0); K.ink(P.grey2, SURF.wood, 0); K.b(off - w, off + w, TIE - 0.01, TIE + 0.03, z0, z1, 0.8); K.deck(off - w, off + w, z0, z1, TIE + 0.05, 0.2); }
  /* the way up: three bales of hemp, all there is, stacked where a cart left them */
  K.bale(-1.65, 23.35, 0, 0.62, 0.45, 0.82); K.bale(-1.65, 22.3, 0, 0.62, 0.5, 0.82); K.bale(-1.63, 22.28, 0.82, 0.6, 0.46, 0.8, 0.05);
  /* the one rope, from its wheel to the sledge that is drawn in as it twists shorter, a man's walk behind it */
  spinner(K, 25.2, -0.45, true); for (const [x, z] of [[-2.2, 25.6], [2.2, 24.9], [2.2, 23.4]]) spinner(K, z, x, false); for (let z = 17.5; z > -17; z -= 7) horse(K, z);
  { const at = [], n = 40; for (let i = 0; i <= n; i++) { const z = 24.9 - 41.6 * i / n, u = ((17.5 - z) / 7) % 1; at.push([-0.45, 1.0 - (z < 17.5 ? 0.16 * 4 * u * (1 - u) : 0) + (z >= 17.5 ? 0.68 * (z - 17.5) / 7.4 : 0), z]); } K.on(0, 0, 0).rope(at, 0.045, 0xa09070); }
  K.on(-0.45, 0, -17.6); K.ink(P.grey, SURF.wood, 0.1); for (const e of [-1, 1]) { K.b(e * 0.38 - 0.06, e * 0.38 + 0.06, 0, 0.12, -1, 1); K.b(e * 0.38 - 0.05, e * 0.38 + 0.05, 0.12, 1.15, 0.5, 0.6); } K.b(-0.5, 0.5, 0.12, 0.2, -1, 1); K.b(-0.48, 0.48, 1.0, 1.15, 0.48, 0.62); K.solid(-0.48, 0.48, 0, 1.15, 0.45, 0.65); K.top(-0.5, 0.5, 0.2, -1, 1); for (const [x, z] of [[-0.2, -0.5], [0.22, -0.55], [0, -0.15]]) { K.M.ink(P.stone, SURF.stone, 0.12).drum(x, 0.2, z, 0.2, 0.16, 0.24, 8); } 
  /* what is left along the walls: pegs for forty coils and one in use, the wall pale where the others hung, the kettle the tar was heated in, a comb for the hemp */
  for (const s of ['w', 'e']) for (let k = 0; k < 13; k++) { const z = (k - 6) * Z / 7, f = s === 'e' ? 1 : -1; K.side(s, s === 'e' ? X : -X); K.pegs(f * z - 0.55, f * z + 0.55, 1.95, 0.36, (i, x, y) => { if (s === 'w' && k === 5 && i === 1) K.coil(x, y - 0.3, 0.08, 0.24, true); else if ((k * 5 + i * 3 + (s === 'e' ? 2 : 0)) % 4 < 2) K.pale(x, y - 0.32, 0.15, 0.2); }); }
  K.on(2.1, 0, -6.6); K.M.ink(P.stone2, SURF.stone, 0.1); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; K.M.box(Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5, 0.19, 0.2, 0.12, -a + 1.571); } K.M.ink(P.tar, SURF.plain, 0.05).drum(0, 0.38, 0, 0.42, 0.52, 0.42, 14, false).drum(0, 0.74, 0, 0.46, 0.46, 0.02, 14); K.round(0, 0, 0.6, 0, 0.8); K.on(1.0, 0, -7.1).bucket(0, 0, 0, 0.17, 0.3); K.on(2.3, 0, -5.2).barrel(0, 0, 0.34, 0.95); K.barrel(-0.1, 0.8, 0.3, 0.85);
  K.on(2.3, 0, 8.6, Math.PI / 2).table(0, 0, 0.9, 0.3, 0.8); K.M.ink(W.iron2, SURF.plain, 0.03); for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) K.M.drum(-0.5 + i * 0.1, 0.8, -0.1 + j * 0.1, 0.012, 0.002, 0.16, 4, false); K.heap(0.65, 0.8, 0, 0.2, 0.18, 0.14, P.hemp, 4); K.on(2.2, 0, 10.6).heap(0, 0, 0, 0.6, 0.7, 0.35, P.hemp, 7);
  K.on(-2.3, 0, -14.2).coil(0, 0, 0, 0.5, false); K.coil(0, 0.12, 0, 0.5); K.round(0, 0, 0.5, 0, 0.3, true); K.on(-2.25, 0, 3.4, Math.PI / 2).bench(0, 0, 0.8); K.worn(-0.1, 0, 0.45, 0.13, 0.475); K.mug(0.5, 0.46, 0); K.on(2.1, 0, -20.6).crate(0, 0, 0, 0.42, 0.75, 0.2); K.on(-2.1, 0, -23.5).crate(0, 0, 0, 0.45, 0.8, -0.1); K.crate(0.1, 0.95, 0, 0.36, 0.6, 0.3); K.on(0, 0, 0).net([2.9, 2.2, -13], [2.9, 2.2, -10], 1.4);
  /* up on the last planks: hemp kept dry, and the chest */
  K.bale(1.35, tie(11) - 1.2, TIE + 0.05, 0.5, 0.4, 0.6, 0.1); K.sack(-1.3, tie(12), 0.3, 0.6, TIE + 0.05); K.on(0, 0, 0);
  K.lamp(0.9, 2.15, 22.9, 2.14, 8); K.lamp(0.9, 2.15, -16, 0.1, 8);
  return { chests: [K.chest('walk', 0, -26.6, TIE + 0.05, Math.PI, { reach: 1 })] };
}
export const WALK = room(-Math.PI / 2, {
  id: 'coast-rope-walk', name: 'The Rope Walk', within: 'Within the rope walk at Portclare', seed: 37301,
  door: { x: 444.5, z: 611.36, y: 2.63, yaw: 1.41 }, stand: [0, 26.9, 0, 0], leave: { x: 0, z: 27, r: 1.6 }, sun: true, air: 0.7,
  roof: (x) => RIDGE - 0.1 - Math.abs(x) * (RIDGE - EAVE) / X, step: (x, z, y) => (y > 1 || Math.abs(x) < 0.75 ? 'step_wood' : 'step_dirt'), plan: [[-X, -Z, X, Z]], build,
  /* where somebody could work: at the wheel, walking backwards with the hemp round them, at the tar */
  keep: [{ id: 'wheel', x: -0.45, z: 26.2, yaw: 0, does: 'crank' }, { id: 'walker', x: 0.3, z: 6, yaw: Math.PI, does: 'walk' }, { id: 'tar', x: 1.2, z: -6.2, yaw: -1.57, does: 'stir' }],
  jumps: () => ({ 'coast-rope-walk': { name: 'Portclare: the rope walk', what: 'inside the long shed where the harbour’s ropes were made, in the morning. It is nearly sixty metres long and has one rope in it. Climb the bales on the left and go the length of it over your head, from plank to plank: there is a chest at the end', hour: 9.2, zone: 'coast-rope-walk', say: 'Up the bales on the left, then along the rafters.', at: inside(WALK, 0.6, 24, 0.12), y: 0, setup() {} } }),
});
