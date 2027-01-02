/* Portclare's sail loft (Session 3730): spars and canvas below, and over them one clear floor to spread a sail on. One is spread. Its
   goods door, over the street, stands open, and out of it runs the old hauling spar with planks laid along it: thirteen
   metres out over the quay, seven metres up, and the harbour a leap from the end.
   Front (+z) is the street. The floor at 0, the loft's at 4.05 */
import { SURF, W, P, Port, room, inside } from './coast-rooms-port-kit.js';
import { C, WD, Stone } from './coast-portclare-stone.js';

const ID = 'coast-sail-loft', X = 2.75, Z = 4.4, F = 4.05, EAVE = 7.3, RIDGE = 9.1, WELL = [-X, -1.72, -1.6, 3.1], GATE = [-0.1, 1.7];
/* outside: the middle of the goods door's sill in the Coast's metres, and the way it looks */
export const SILL = { x: 477.0, z: 648.62, y: 6.95, d: [0.267, 0.964], out: 13 };
const S = SILL, at = (a, b = 0) => [S.x + S.d[0] * a + S.d[1] * b, S.z + S.d[1] * a - S.d[0] * b], YAW = Math.atan2(S.d[0], S.d[1]);

function build(K) {
  K.pools([[0.6, 1.6, 2.6, 3.4], [-1, 2.4, -2, 3], [0.8, F + 1.6, 3.6, 4], [0, F + 2, -3, 3.4]], 0.5);
  K.shellOf(() => {
    K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y1: F, win: { s: [[-1.9, -0.9, 1.1, 2.4, 'open']], n: [[-0.6, 0.6, 1.3, 2.4, 'shut']] } });
    K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y0: F, y1: EAVE, damp: 0, win: { s: [[...GATE, F, F + 2.4, 'slit'], [-1.75, -0.85, F + 1, F + 2.2, 'open']], n: [[-2.1, -0.9, F + 0.9, F + 2.3, 'open'], [0.9, 2.1, F + 0.9, F + 2.3, 'open']], e: [[-2.8, -1.6, F + 1, F + 2.2, 'board']] } });
    for (const f of [1, -1]) { K.on(0, 0, 0); K.M.ink(P.lime, SURF.plaster, 0); K.T([-X, EAVE, -f * Z], [X, EAVE, -f * Z], [0, RIDGE, -f * Z], [0, 0, f]); } K.rafters(X, -Z, Z, EAVE, RIDGE, { gap: 1.25, sky: 2, seed: 2 });
  });
  K.deckBoards(-X, X, -Z, Z, 0, 'z'); K.side('s', Z).way(-0.9, 2.2, 0.55, P.blue);
  /* the loft's floor, the stair up to it, the rail round the well */
  const [wx0, wx1, wz0, wz1] = WELL; for (const [a, b, c, d] of [[wx1, X, -Z, Z], [-X, wx1, -Z, wz0], [-X, wx1, wz1, Z]]) { K.deckBoards(a, b, c, d, F, 'x', 0.22); K.over(a, b, c, d, F - 0.05); K.on(0, 0, 0).deck(a, b, c, d, F, 0.24); }
  K.well(wx0, wx1, wz0, wz1, F); K.on(0, 0, 0); K.flight(wx0 + 0.02, wx1 - 0.03, wz1, wz0, 0, F, 17, { ink: P.grey3, riser: P.grey2, string: P.grey2 }); K.ink(P.grey, SURF.wood, 0.08); for (const [a, b] of [[[wx1 + 0.05, F, wz0 + 0.1], [wx1 + 0.05, F, wz1 + 0.05]], [[wx1 + 0.05, F, wz1 + 0.05], [-X, F, wz1 + 0.05]]]) { K.rail(a, b, { gap: 0.55, ink: P.grey3, cap: P.grey2, ends: 3 }); }
  /* below: spars on their racks, the bolts of canvas there are, a table to cut on */
  K.on(X, 0, -0.6, -Math.PI / 2); K.ink(P.grey2, SURF.wood, 0.06); for (const x of [-2.6, 0, 2.6]) { K.b(x - 0.06, x + 0.06, 0, 2.6, 0, 0.12); for (const y of [0.45, 1.15, 1.85]) K.b(x - 0.05, x + 0.05, y - 0.08, y, 0, 0.62); } for (const [y, z, r, l, x] of [[0.55, 0.22, 0.1, 3.3, 0], [0.55, 0.45, 0.085, 2.9, -0.3], [1.24, 0.28, 0.085, 3.2, 0.1]]) { K.M.ink(P.grey3, SURF.wood, 0.1).log(x, y, z, r, l, 9, 0); } K.solid(-2.7, 2.7, 0, 0.6, 0, 0.62); K.solid(-2.7, 2.7, 1.05, 1.35, 0, 0.62);
  K.side('n', -Z); K.shelves(0.75, 2.6, 0, 0.42, [0.5, 1.05, 1.6], 0.42, (x, y, z, i) => { if ((i * 3 + Math.round(y * 5)) % 5 === 0) K.M.ink([P.sail, P.sail2, P.tan][i % 3], SURF.cloth, 0.08).log(x, y + 0.12, z, 0.12, 0.17, 9, Math.PI / 2); }); K.solid(0.75, 2.6, 0, 2, 0, 0.42);
  K.side('w', -X); for (const x of [-3.2, -2.2]) K.pale(x, 1.6, 0.34, 0.5); K.side('w', -X); K.pale(1.6, F + 1.4, 0.55, 0.38); K.pale(-0.9, F + 1.5, 0.28, 0.36); K.on(-0.55, 0, -2.9).table(0, 0, 0.62, 0.42, 0.82); K.M.ink(P.sail, SURF.cloth, 0.05); K.b(-0.45, 0.35, 0.82, 0.85, -0.3, 0.25); K.M.ink(W.steel, SURF.plain, 0.04).box(0.4, 0.835, 0.1, 0.12, 0.008, 0.012, 0.5); K.on(1.0, 0, 3.6).coil(0, 0, 0, 0.32); K.on(-2.35, 0, -3.4).sack(0, 0, 0.27, 0.6);
  /* above: a brown sail spread to be mended, its new cloths pale among the old, and the seat its mender has */
  K.on(0.45, F, -0.9, 0.12); { const n = 7, w = 3.9, h = 5.2; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const f = (u, v) => [-w / 2 + w * u * (1 - 0.45 * v), 0.02 + 0.03 * Math.abs(Math.sin(u * 9 + v * 5)) + (v > 0.8 ? (v - 0.8) * 0.5 : 0), h / 2 - h * v], a = i / n, b = (i + 1) / n, c = j / 6, d = (j + 1) / 6; K.M.ink((i === 2 && j < 3) || (i === 5 && j > 1 && j < 5) ? P.sail : i % 2 ? P.tan : P.tan2, SURF.cloth, 0.04); K.Q(f(a, c), f(b, c), f(b, d), f(a, d), [0, 1, 0]); } K.ink(P.rope, SURF.thatch, 0.08); K.hang([-w / 2, 0.05, h / 2], [w / 2, 0.05, h / 2], -0.01, 0.025); }
  K.on(1.95, F, 0.5, -0.4).bench(0, 0, 0.5, 0.17, 0.4); K.basket(0.75, 0, 0.1, 0.17, 0.18); K.on(1.6, F, -0.2); K.M.ink(P.sail, SURF.cloth, 0.05).drum(0, 0.02, 0, 0.16, 0.1, 0.12, 8);
  K.on(0, 0, 0); K.beam([-X, EAVE - 0.05, -3.1], [X, EAVE - 0.05, -3.1], 0.2, 0.2); K.hung([0.3, EAVE - 0.15, -3.1], [2.5, EAVE - 0.15, -3.1], 2.3, P.sail2, 6); K.ink(P.rope, SURF.thatch); K.side('e', X); K.pegs(0.9, 3.4, F + 1.9, 0.36, (i, x, y) => { if (i === 1 || i === 4) K.coil(x, y - 0.3, 0.08, 0.22, true); });
  /* the goods door's two leaves, folded back, and the tackle over it */
  for (const [x, a] of [[GATE[0] - 0.02, 1], [GATE[1] + 0.02, -1]]) { K.on(x, F, Z - 0.06, a > 0 ? Math.PI * 0.42 : -Math.PI * 0.42); K.planks(a > 0 ? 0 : -0.88, a > 0 ? 0.88 : 0, 0.02, 2.36, 0, P.blue, 0.18, 0.05); } K.on(0.8, F, Z); K.ink(P.grey2, SURF.wood, 0.05); K.b(-0.12, 0.12, 2.5, 2.7, -2.2, 0.3); K.M.ink(W.iron2, SURF.plain, 0.03).drum(0, 2.2, -0.9, 0.12, 0.12, 0.09, 10); K.on(0, 0, 0).strand([0.8, F + 2.5, Z - 0.9], [0.8, F + 0.5, Z - 0.9], 0.02); K.crate(2.2, 3.7, F, 0.34, 0.6, 0.15); K.crate(2.25, -3.8, F, 0.36, 0.62, -0.1);
  K.lamp(-0.4, 2.5, 0.6, F - 3.1, 7); K.lamp(-0.6, F + 2.6, 0.4, 1.6, 8);
  return { chests: [K.chest('sails', -2.1, -3.8, F, Math.PI, {})] };
}
/* the hauling spar: a stage at the sill, and planks along a spar held up by two stays */
function outside(g, zone) {
  const M = new Stone(37303, zone), O = S.out, [px, pz] = at(0.85), [bx, bz] = at(1.7 + (O - 1.7) / 2);
  M.ink(C.grey, WD, 0.14); for (let i = 0; i < 9; i++) { const [x, z] = at(0.85, -1.2 + 0.3 * i); M.box(x, S.y - 0.06, z, 0.14, 0.05, 0.85, YAW); } if (zone) { zone.floor(px, pz, 1.35, 0.9, YAW, S.y, true); zone.box(px, pz, 1.35, 0.85, YAW, S.y - 0.3, S.y - 0.05); } M.ink(C.wood, WD, 0.08); for (const b of [-1.05, 1.05]) { const a = at(0, b), q = at(1.6, b); M.bar([a[0], S.y - 1.5, a[1]], [q[0], S.y - 0.15, q[1]], 0.08); M.bar([a[0], S.y - 0.16, a[1]], [q[0], S.y - 0.16, q[1]], 0.08); }
  const e = at(O); M.bar([S.x, S.y - 0.24, S.z], [e[0], S.y - 0.24, e[1]], 0.14); for (let k = 0; k < 6; k++) { const a = 1.7 + (O - 1.7) * k / 6, b = 1.7 + (O - 1.7) * (k + 1) / 6, [x, z] = at((a + b) / 2, k % 2 ? 0.02 : -0.02); M.ink(k === 3 ? C.white : C.grey, WD, 0.14).box(x, S.y - 0.05, z, 0.32, 0.05, (b - a) / 2 - 0.02, YAW); } if (zone) { zone.floor(bx, bz, 0.42, (O - 1.7) / 2 + 0.05, YAW, S.y, true); zone.box(bx, bz, 0.32, (O - 1.7) / 2, YAW, S.y - 0.36, S.y - 0.05); }
  M.ink(C.rope, 0, 0.08); for (const b of [-1.4, 1.4]) { const a = at(-0.1, b), q = at(O - 1.2, b > 0 ? 0.3 : -0.3); M.bar([a[0], S.y + 4.4, a[1]], [q[0], S.y - 0.08, q[1]], 0.035); }
  /* the door itself: the dark of the loft, and its leaves folded back on the wall */
  { const [x, z] = at(0.03); M.ink(0x1c1813, 0, 0).box(x, S.y + 1.2, z, 0.9, 1.2, 0.05, YAW); M.ink(C.blue, WD, 0.12); for (const b of [-1.4, 1.4]) { const q = at(0.08, b); M.box(q[0], S.y + 1.2, q[1], 0.45, 1.2, 0.04, YAW); } M.ink(C.wood, WD, 0.06); for (const b of [-0.95, 0.95]) { const q = at(0.08, b); M.box(q[0], S.y + 1.2, q[1], 0.07, 1.3, 0.09, YAW); } const q = at(0.08); M.box(q[0], S.y + 2.45, q[1], 1.02, 0.09, 0.1, YAW); }
  g.add(M.done(ID + ':spar', true));
}
export const LOFT = room(0, {
  id: ID, name: 'The Sail Loft', within: 'Within the sail loft at Portclare', seed: 37303,
  door: { x: 477.05, z: 650.0, y: 2.67, yaw: 3.41 }, stand: [-0.9, 3.5, 0, 0], sun: true, air: 0.7, step: 'step_wood', plan: [[-X, -Z, X, Z]],
  roof: (x) => RIDGE - 0.1 - Math.abs(x) * (RIDGE - EAVE) / X, build, outside,
  doors() {
    const s = this.stand, d = this.door, out = at(0.75), g = this.pt((GATE[0] + GATE[1]) / 2, Z - 0.7);
    return [
      { id: ID + ':in', zone: 'coast', x: d.x, z: d.z, y: d.y, r: 2, label: 'Go in: The Sail Loft', door: true, act: (q, play) => play.enterZone(ID, { x: s[0], z: s[1], yaw: s[2], y: s[3], name: 'The Sail Loft' }) },
      { id: ID + ':out', zone: ID, x: s[0], z: s[1], y: 0, r: 1.3, label: 'Go out to the street', door: true, act: (q, play) => play.enterZone('coast', { x: d.x, z: d.z, yaw: d.yaw, y: d.y, name: this.street }) },
      { id: ID + ':spar', zone: ID, x: g[0], z: g[1], y: F, r: 1.3, label: 'Go out on the hauling spar', door: true, act: (q, play) => play.enterZone('coast', { x: out[0], z: out[1], yaw: YAW + Math.PI, y: S.y, name: this.street }) },
      { id: ID + ':back', zone: 'coast', x: at(0.5)[0], z: at(0.5)[1], y: S.y, r: 1.1, label: 'Go in: The Sail Loft', door: true, act: (q, play) => play.enterZone(ID, { x: g[0], z: g[1] - 0.4, yaw: 0, y: F, name: 'The Sail Loft' }) },
    ];
  },
  keep: [{ id: 'mender', x: 1.95, z: 0.5, y: F, yaw: 1.2, does: 'sew' }, { id: 'cutter', x: -0.55, z: -2.2, yaw: 0, does: 'work' }],
  jumps: (kit) => ({ 'coast-sail-loft': { name: 'Portclare: the sail loft', what: 'on the upper floor where the harbour’s sails were mended, in the afternoon. One is spread on the floor. Go out by the open door over the street, run along the plank and leap: the harbour is under the end of it', hour: 15.4, zone: ID, say: 'Go out by the open door, run along the plank and leap into the harbour.', at: inside(LOFT, 0.4, 1.4, Math.PI), y: F, setup() { kit.glider(200); } } }),
});
void Port;
