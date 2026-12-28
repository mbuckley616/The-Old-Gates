/* Portclare's chapel and its harbour office (Session 3730). The chapel is the sailors': a boat hung from the roof for each ship that
   came home, oars on the wall for those that did not, and nobody's name on any of it. Its bell can be rung. The office wrote
   down every ship that came in; the board has forty hooks and one tag. From the look-out over it one can get out on the
   roof. In both the front (+z) is the street */
import { SURF, W, P, room, inside, G, say } from './coast-rooms-port-kit.js';
import { flag, give } from '../game/state.js';
import { tagSet } from '../game/one-tag.js';
import { counter, twoWays, hearth } from './coast-rooms-port-home.js';

const X = 4.2, Z = 8.1, EAVE = 6.6, RIDGE = 9.2, GY = 3.4, GZ = 4.9;
/* a little ship on two lines, its bows along x */
function ship(K, x, y, z, yaw, ink, top) { K.sub(x, y, z, yaw, () => { const R = [[-0.75, 0.12, 0.28], [-0.5, 0.2, 0.16], [0, 0.22, 0.12], [0.45, 0.15, 0.17], [0.8, 0.01, 0.3]]; for (let i = 0; i < 4; i++) { const [a, w, h] = R[i], [b, v, k] = R[i + 1]; for (const e of [-1, 1]) { K.M.ink(ink, SURF.wood, 0.05); K.Q([a, h, e * w], [b, k, e * v], [b, -0.1, e * v * 0.3], [a, -0.14, e * w * 0.35], [0, -0.4, e]); } K.M.ink(P.grey3, SURF.wood, 0.05); K.Q([a, h - 0.02, -w], [b, k - 0.02, -v], [b, k - 0.02, v], [a, h - 0.02, w], [0, 1, 0]); } K.Q([-0.75, 0.28, -0.12], [-0.75, 0.28, 0.12], [-0.75, -0.14, 0.04], [-0.75, -0.14, -0.04], [-1, 0, 0]); K.M.ink(P.grey, SURF.wood, 0.05); for (const [m, h] of [[-0.35, 0.95], [0.2, 1.1]]) { K.M.box(m, 0.15 + h / 2, 0, 0.014, h / 2, 0.014); K.M.ink(P.sail, SURF.cloth, 0.05); for (const n of [1, -1]) K.Q([m + 0.02 * n, 0.4, -0.3], [m + 0.02 * n, 0.4, 0.3], [m + 0.02 * n, 0.15 + h * 0.9, 0.22], [m + 0.02 * n, 0.15 + h * 0.9, -0.22], [n, 0, 0]); K.M.ink(P.grey, SURF.wood, 0.05); } for (const m of [-0.6, 0.6]) K.strand([m, 0.2, 0], [m * 0.6, top - y, 0], 0.006); }); }
function build(K) {
  K.pools([[0, 1.8, -6.6, 4], [0, 3, 0, 5], [0, 2, 6, 3.4], [2.4, 1.4, -5, 2.4]], 0.45);
  const tall = (a) => [a - 0.42, a + 0.42, 2.9, 5.1, 'open'];
  K.shellOf(() => { K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y1: EAVE, damp: 1.3, win: { w: [-5, 0, 5].map(tall), e: [-5, 0, 5].map(tall), s: [[-0.6, 0.6, 5.0, 6.2, 'slit']] }, ink: 0xaca797 }); for (const f of [1, -1]) { K.on(0, 0, 0); K.M.ink(0xaca797, SURF.plaster, 0); K.T([-X, EAVE, -f * Z], [X, EAVE, -f * Z], [0, RIDGE, -f * Z], [0, 0, f]); } K.rafters(X, -Z, Z, EAVE, RIDGE, { gap: 1.35, sky: 1, seed: 4 }); });
  K.flags(-X, X, -Z, Z, 0, 0x827b6c); K.side('s', Z).way(0, 2.7, 0.8, P.blue);
  /* the end that is looked at: a step, a stone table with a lamp that is kept burning, a net for its cloth */
  K.on(0, 0, 0); K.M.ink(P.stone, SURF.slab, 0.04); K.b(-X, X, 0, 0.18, -Z, -5.7); K.tread(-X, X, -Z, -5.7, 0.18, 0.18); K.M.ink(P.stone2, SURF.stone, 0.05); K.b(-0.9, 0.9, 0.18, 1.05, -7.4, -6.8); K.M.ink(P.stone, SURF.slab, 0.04); K.b(-1.05, 1.05, 1.05, 1.17, -7.5, -6.7); K.solid(-1.05, 1.05, 0, 1.17, -7.5, -6.7); K.on(0, 0, -6.68).net([-1.0, 1.15, 0], [1.0, 1.15, 0], 0.6, P.net, 0.06); K.M.ink(W.brass, SURF.plain, 0.04).drum(0, 1.17, -0.4, 0.14, 0.05, 0.12, 10).drum(0, 1.29, -0.4, 0.05, 0.12, 0.12, 10); K.flame(0, 1.42, -0.4, 3); K.on(0, 0, 0).glow(0, 1.6, -7.1, 0.5, 9); for (const [x, h] of [[-0.75, 0.2], [-0.6, 0.12], [0.62, 0.24], [0.78, 0.1]]) K.candle(x, 1.17, -7.1, h);
  K.side('n', -Z); K.M.ink(P.blue, SURF.plaster, 0.02); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI, b = (i + 1) / 9 * Math.PI; K.T([Math.cos(a) * 1.5, 2.6 + Math.sin(a) * 1.5, 0.02], [Math.cos(b) * 1.5, 2.6 + Math.sin(b) * 1.5, 0.02], [0, 2.6, 0.02], [0, 0, 1]); } K.b(-1.5, 1.5, 1.9, 2.6, 0, 0.02); K.M.ink(P.salt, SURF.plain, 0.05); for (const [x, y, r] of [[-0.9, 3.3, 0.05], [0.3, 3.7, 0.07], [0.8, 3.1, 0.04], [-0.3, 3.0, 0.04], [0.95, 2.7, 0.05], [-1.1, 2.7, 0.04]]) { K.Q([x - r, y, 0.03], [x, y - r, 0.03], [x + r, y, 0.03], [x, y + r, 0.03], [0, 0, 1]); } for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) { const f = (t) => [-1.45 + t * 0.29, 2.05 + k * 0.17 + 0.05 * Math.sin(t * 1.9 + k), 0.03]; K.strand(f(i), f(i + 1), 0.015); }
  /* benches: ten there were; six are left, and two pairs of marks on the floor */
  for (const [x, z] of [[-1.95, -4.2], [1.95, -4.2], [-1.95, -2.4], [1.95, -0.6], [-1.95, 1.2], [1.95, 3.0]]) { K.on(x, 0, z); K.bench(0, 0, 1.35, 0.18, 0.46); K.worn(x < 0 ? 0.3 : -0.3, 0, 0.7, 0.14, 0.466); K.ink(P.grey2, SURF.wood, 0.07); for (const e of [-1, 1]) K.b(e * 1.3 - 0.04, e * 1.3 + 0.04, 0, 0.95, 0.2, 0.27); K.b(-1.35, 1.35, 0.72, 0.95, 0.21, 0.26); K.solid(-1.35, 1.35, 0, 0.95, 0.19, 0.28); }
  for (const [x, y, z, a, c] of [[0, 4.6, -3.6, 1.7, 0x47606a], [-1.3, 5.1, -0.4, 1.45, P.red], [1.2, 4.9, 1.6, 1.65, P.tar]]) { ship(K.on(0, 0, 0), x, y, z, a, c, EAVE - 0.1); K.on(0, 0, 0); K.ink(P.grey2, SURF.wood, 0.05); K.beam([-X, EAVE, z], [X, EAVE, z], 0.22, 0.24); }
  /* oars: one for each that did not come home, a band of colour on each and no word */
  for (const s of ['w', 'e']) { K.side(s, s === 'w' ? -X : X); let i = 0; for (const u of [-3.6, -3.1, -2.6, -2.1, -1.6, 1.6, 2.1, 2.6, 3.1, 3.6]) { i++; if (s === 'e' && i > 7) continue; const f = s === 'w' ? -u : u; K.ink(P.grey3, SURF.wood, 0.1); K.beam([f, 1.5, 0.06], [f, 3.3, 0.06], 0.045, 0.045); K.b(f - 0.075, f + 0.075, 3.2, 3.9, 0.04, 0.07); K.M.ink([P.blue, P.red, P.green, P.sail, W.gold][(i * 3) % 5], SURF.wood, 0.05); K.b(f - 0.08, f + 0.08, 3.45, 3.62, 0.03, 0.08); } K.ink(P.grey2, SURF.wood, 0.05); for (const [a, b] of [[-3.8, -1.4], [1.4, 3.8]]) K.b(a, b, 1.95, 2.02, 0, 0.09); }
  /* the gallery over the door, its stair, and the bell's rope coming down through the roof */
  K.deckBoards(-X, X, GZ, Z, GY, 'z'); K.over(-X, X, GZ, Z, GY - 0.05, { along: 'z' }); K.on(0, 0, 0).deck(-3.2, X, GZ, Z, GY, 0.25); K.deck(-X, -3.2, 6.9, Z, GY, 0.25); K.rail([-3.15, GY, GZ + 0.05], [X, GY, GZ + 0.05], { gap: 0.6, ink: P.grey3, cap: P.grey2 });
  K.flight(-X + 0.02, -3.25, 1.7, 5.4, 0, GY, 14, { ink: P.grey3, riser: P.grey2, string: P.grey2 }); K.tread(-X, -3.2, 5.4, 6.9, GY, 0.25);
  K.on(0, 0, 0).hang([1.6, RIDGE - 1.2, 6.2], [1.6, 1.25, 6.2], 0, 0.028, P.rope, 2); K.M.ink(P.red, SURF.cloth, 0.05).drum(1.6, 1.2, 6.2, 0.05, 0.05, 0.4, 8); 
  K.on(0, 0, 0); K.lamp(-2.2, 2.6, 6.2, 0.5, 7); K.lamp(0, 5.4, 0.6, 1.0, 9);
  return { chests: [K.chest('gallery', 3.3, 7.2, GY, Math.PI / 2, {})], spots: [K.spot('bell', 1.6, 6.0, 0, { r: 1.2, label: 'Ring the bell', act() { const p = G.player.pos; say('iron_bell', { x: p.x, y: p.y + 7, z: p.z }, 0.8); } })] };
}
export const CHAPEL = room(Math.PI / 2, {
  id: 'coast-harbour-chapel', name: 'The Harbour Chapel', within: 'Within the chapel at Portclare', seed: 37308, door: { x: 389.2, z: 713, y: 2.67, yaw: Math.PI / 2 + Math.PI }, stand: [0, 7.1, 0, 0], sun: true, air: 0.4, step: (x, z, y) => (y > 1 ? 'step_wood' : 'step_stone'), plan: [[-X, -Z, X, Z]], build,
  roof: (x) => RIDGE - 0.1 - Math.abs(x) * (RIDGE - EAVE) / X, keep: [{ id: 'lamp', x: 1.6, z: -6.3, yaw: 0.6, does: 'tend' }, { id: 'bench', x: -1.6, z: -2.4, yaw: 0, does: 'sit' }],
  jumps: () => ({ 'coast-harbour-chapel': { name: 'Portclare: the chapel', what: 'inside the sailors’ chapel in the morning. A little ship hangs from the roof for each that came home, and there is an oar on the wall for each that did not. The rope by the door rings the bell', hour: 10.2, zone: 'coast-harbour-chapel', say: 'The rope by the door rings the bell.', at: inside(CHAPEL, 0, 4.2, 0), y: 0, setup() {} } }),
});

/* ---- the harbour office: a hall, the records over it, the look-out over those, and out of that the ledge round it */
const O = 5, F1 = 3.5, C1 = 7.0, F2 = 7.25, T = 2.05, TT = 9.7, SX = -4.05, S1 = [1.6, -3.5], S2 = [3.9, -1.0], LX = -1.1;
const board = {};
function office(K, g) {
  K.pools([[0, 2, 2.6, 4], [-2, 1.8, -2.4, 3], [1, F1 + 1.8, 0, 4.6], [0, F2 + 1.4, 0, 3]], 0.5);
  const w = (a, y, k = 'open') => [a - 0.45, a + 0.45, y, y + 1.4, k];
  K.shellOf(() => {
    K.walls({ x0: -O, x1: O, z0: -O, z1: O, y1: F1, damp: 1.35, win: { s: [w(-3.2, 1.2), w(3.2, 1.2)], e: [w(-3.2, 1.2), w(0, 1.2), w(3.2, 1.2)], w: [w(3.4, 1.2, 'board')] } });
    K.walls({ x0: -O, x1: O, z0: -O, z1: O, y0: F1, y1: C1, damp: 0, win: { s: [w(-3.2, F1 + 1.1), w(0, F1 + 1.1), w(3.2, F1 + 1.1)], e: [w(-3.2, F1 + 1.1), w(0, F1 + 1.1), w(3.2, F1 + 1.1, 'shut')], w: [w(0, F1 + 1.1)] } });
    const L = [[-1.75, 1.75, F2 + 0.85, F2 + 2.0, 'open']]; K.walls({ x0: -T, x1: T, z0: -T, z1: T, y0: C1, floor: F2, y1: TT, damp: 0, th: 0.2, win: { s: L, n: L, e: [[-1.75, -0.65, F2 + 0.85, F2 + 2.0, 'open'], [0.65, 1.75, F2 + 0.85, F2 + 2.0, 'open']], w: [[-1.75, -0.1, F2 + 0.85, F2 + 2.0, 'board'], [0.1, 1.75, F2 + 0.85, F2 + 2.0, 'open']] } }); K.over(-T, T, -T, T, TT, { gap: 0.8 });
    for (const [a, b, c, d] of [[-O, O, -O, -T], [-O, O, T, O], [-O, -T, -T, T], [T, O, -T, T]]) { K.over(a, b, c, d, C1, { gap: 1.1 }); K.on(0, 0, 0).solid(a, b, C1, C1 + 0.4, c, d); }
  });
  K.flags(-O, O, -O, O, 0, 0x7d776a); K.side('s', O).way(0, 2.4, 0.75, P.blue); const o = { gap: 0.6, ink: P.grey3, cap: P.grey2 }, st = { ink: P.grey3, riser: P.grey2, string: P.grey2 };
  for (const [a, b, c, d] of [[SX, O, -O, O], [-O, SX, -O, S1[1]], [-O, SX, S1[0], O]]) { K.deckBoards(a, b, c, d, F1, 'x', 0.24); K.over(a, b, c, d, F1 - 0.05, { gap: 1.2, d: 0.22 }); K.on(0, 0, 0).deck(a, b, c, d, F1, 0.25); }
  K.well(-O, SX, S1[1], S1[0], F1); K.well(-T, LX, S2[1], T, F2); K.on(0, 0, 0).flight(-O + 0.02, SX - 0.02, S1[0], S1[1], 0, F1, 15, st); K.rail([SX + 0.05, F1, S1[1] + 0.1], [SX + 0.05, F1, S1[0] + 0.05], o); K.rail([SX + 0.05, F1, S1[0] + 0.05], [-O + 0.05, F1, S1[0] + 0.05], o);
  for (const [a, b, c, d] of [[LX, T, -T, T], [-T, LX, -T, S2[1]]]) { K.deckBoards(a, b, c, d, F2, 'z', 0.24); K.over(a, b, c, d, F2 - 0.05, { gap: 1 }); K.on(0, 0, 0).deck(a, b, c, d, F2, 0.25); }
  K.on(0, 0, 0).flight(-T + 0.04, LX - 0.02, S2[0], S2[1], F1, F2, 16, st); K.rail([LX + 0.05, F2, S2[1] + 0.1], [LX + 0.05, F2, T - 0.05], o);
  /* the hall: a counter to wait at, a rail to wait behind, forty hooks and one tag */
  K.on(0, 0, 0); counter(K, -0.6, 4.4, -1.6, 0.7, 1.05); K.candle(3.6, 1.05, -1.7, 0.14); K.M.ink(W.cream, SURF.plain, 0.03).box(1.2, 1.07, -1.6, 0.26, 0.012, 0.18, 0.1); K.M.ink(P.tan, SURF.cloth, 0.05).box(2.2, 1.1, -1.7, 0.16, 0.05, 0.22, -0.2); K.M.ink(W.brass, SURF.plain, 0.03).drum(0.2, 1.05, -1.5, 0.08, 0.05, 0.05, 10).drum(0.2, 1.1, -1.5, 0.03, 0.012, 0.06, 8);
  K.side('n', -O); K.ink(P.grey2, SURF.wood, 0.06); K.b(-0.6, 4.2, 1.05, 3.0, 0, 0.05); for (let j = 0; j < 4; j++) { K.M.ink(P.grey3, SURF.wood, 0.05); K.b(-0.55, 4.15, 1.2 + j * 0.44, 1.24 + j * 0.44, 0.05, 0.06); for (let i = 0; i < 10; i++) { const x = -0.35 + i * 0.45, y = 1.3 + j * 0.44; K.M.ink(W.iron2, SURF.plain, 0.04); K.strand([x, y + 0.08, 0.05], [x, y + 0.02, 0.13], 0.02); } } /* the tag is by itself: it can be taken off its hook (Session 3931) */ board.tag = K.part(g, 'coast-harbour-office:tag', 3.25, 1.62, 0.1 - O, 0, (Q) => { Q.M.ink(P.red, SURF.cloth, 0.03).box(0, 0, 0, 0.09, 0.14, 0.012, 0.05); Q.strand([0, 0.18, 0], [0, 0.1, -0.01], 0.006, W.rope); });
  K.on(-4.7, 0, 3.6, Math.PI / 2).bench(0, 0, 1.1, 0.2, 0.46); K.on(3.3, 0, 3.9).bench(0, 0, 1.1, 0.2, 0.46); K.on(1.6, 0, -3.4).chair(0, 0, 0, { arms: true, ink: P.blue }); K.on(0, 0, 0).crate(4.4, 0.6, 0, 0.35, 0.4, 0.1); K.lamp(1.6, 2.4, 1.2, 0.8, 8); K.lamp(-2.2, 2.4, -2.6, 0.8, 8);
  K.side('w', -O); for (const [x, w, h] of [[2.6, 0.5, 0.4], [1.2, 0.3, 0.4]]) K.pale(x, F1 + 1.7, w, h); K.side('e', O); K.pale(-1.6, 1.8, 0.3, 0.4);
  /* the records: shelves with more gaps than books, one open book on a long table */
  K.side('n', -O); K.shelves(-3.6, 1.4, 0, 0.34, [0.45, 0.95, 1.45, 1.95, 2.45].map((y) => y + F1), 0.3, (x, y, z, i, j) => { if ((i * 7 + (j || 0) * 5) % 5 < 2) K.M.ink([P.tan, P.red, P.blue, P.green][i % 4], SURF.cloth, 0.08).box(x, y + 0.13, z, 0.05, 0.13, 0.09); });
  K.on(1.6, F1, -1.2).table(0, 0, 1.3, 0.5, 0.78); K.M.ink(W.cream, SURF.plain, 0.02); for (const e of [-1, 1]) K.Q([0, 0.81, -0.2], [e * 0.3, 0.8, -0.2], [e * 0.3, 0.8, 0.2], [0, 0.81, 0.2], [0, 1, 0]); K.candle(0.6, 0.78, -0.1, 0.16); K.candle(-0.7, 0.78, 0.2, 0.08); K.on(1.6, F1, -0.3, Math.PI).chair(0, 0, 0, { ink: P.blue }); K.on(0, F1, 0).crate(4.4, 3.3, 0, 0.4, 0.42, 0.2); K.on(0, 0, 0); K.lamp(1.5, F1 + 2.3, 0.8, 0.9, 8);
  /* the look-out: a glass on a stand, a stool, and a way out on the ledge */
  K.on(1.2, F2, -1.2, 0.8); K.ink(P.grey, SURF.wood, 0.05); for (let i = 0; i < 3; i++) { const a = i * 2.094; K.beam([Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [0, 1.15, 0], 0.04, 0.04); } K.M.ink(W.brass, SURF.plain, 0.03); K.strand([0, 1.12, 0.35], [0, 1.24, -0.1], 0.035); K.strand([0, 1.24, -0.1], [0, 1.34, -0.5], 0.05); K.on(-0.4, F2, -1.4).stool(0, 0, 0.5); K.side('e', T).way(0, 2.0, 0.42, P.blue, F2); K.on(0, 0, 0); K.lamp(0.6, F2 + 1.9, 0.7, 0.25, 5);
  return { chests: [K.chest('office', 4.4, 0.4, F1, Math.PI / 2, {})] };
}
export const OFFICE_ROOM = room(-Math.PI / 2, {
  id: 'coast-harbour-office', name: 'The Harbour Office', within: 'Within the harbour office at Portclare', street: 'Portclare', seed: 37309, door: { x: 442.0, z: 777, y: 2.67, yaw: Math.PI / 2 + Math.PI }, stand: [0, 4.0, 0, 0], sun: true, air: 0.5, step: (x, z, y) => (y > 1 ? 'step_wood' : 'step_stone'), plan: [[-O, -O, O, O]], build: office, tick() { if (board.tag && G.oneTag) board.tag.visible = !G.oneTag.tagged() || !!flag('tag:hung'); },
  roof: (x, z, y) => (Math.abs(x) < T && Math.abs(z) < T ? TT - 0.1 : C1), keep: [{ id: 'counter', x: 1.6, z: -2.5, yaw: Math.PI, does: 'stand' }, { id: 'records', x: 1.6, z: -0.3, yaw: 0, does: 'sit' }],
  doors() { return twoWays(this, { up: { x: 436.85, z: 777, y: 16.6, yaw: -Math.PI / 2 }, hatch: [1.55, 0, F2, Math.PI / 2], out: 'Go out on the ledge', back: 'Go in to the look-out' }); },
  jumps: () => ({ 'coast-one-tag': { name: 'The One Tag: the harbour master', what: 'in the harbour office at Portclare in the morning, with your commission in your pack. The harbour master is asleep in his chair. Wake him and show it', hour: 9.4, zone: 'coast-harbour-office', say: 'Wake the harbour master.', at: inside(OFFICE_ROOM, 1.7, 1.9, -Math.PI / 2), setup() { give('mage_commission'); tagSet({ at: 10 }); } },
    'coast-office': { name: 'Portclare: the harbour office', what: 'inside the harbour office in the morning. Forty hooks for the ships in port and one tag. The records are upstairs, the look-out over them, and a door there leads out on a ledge above the whole harbour', hour: 9.4, zone: 'coast-harbour-office', say: 'Climb to the look-out, and go out on the ledge.', at: inside(OFFICE_ROOM, 0, 3.2, 0), y: 0, setup() {} } }),
});
void hearth; void W;
