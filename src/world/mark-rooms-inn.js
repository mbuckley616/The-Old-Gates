/* The Mark, piece 16: the inn on the third terrace, within (Session 4043). `mark:east:inn`, for whoever has come up from the harbour and means to sleep. Two floors about a well that is open to the rafters. Below, a
   hearth, the long table, and the host's counter with a board of keys behind it. Above, a gallery, and off it the rooms, each of them the cabin of some ship they took, brought up the cliff whole and set down here with its own
   door: a white and gold one, a green one, a plain one with a number on it in the letters of Ironhaven. One pays for the last of them (`BED`, a row of `beds`): a captain's of Aurenne, with the windows of her stern, looking
   down over the harbour she never left. Nobody is in it (piece 17): `keep`.
   In the house's metres: x along its front, z out of its door, the floor at 0 */
import { Berth, N, W, SURF, spot, back, keepOf, roll, DIM } from './mark-rooms-kit.js';
import { walls, gabled, underRoof } from './mark-rooms-house.js';
import { lying } from './beds.js';

const PI = Math.PI, YAW = -0.30215, H = { hx: 8.38, hz: 4.5, E: 5.75, rise: 6.5 }, UP = 3.0;
/* (Session 4089, on his word that the stair and the rooms upstairs are cramped: there were three cabins shut and there are two. The one that is let stands clear of the stair, whose side is open to the gallery;
   the well is smaller, and nowhere is there less than a metre and a half to walk in) */
/* the well, and the stair's own opening in the gallery's floor */
const WELL = { x0: -4.3, x1: -0.6, z0: -1.75, z1: 1.45 }, ST = { x0: 7.0, x1: 8.36, z0: 3.0, z1: -1.7 };
/* the cabin that is let */
const CAB = { x0: 1.5, x1: 5.4, z0: 0.35 };
const LIGHTS = { F_: [...[-7.6, -5.43, -3.26, 3.26, 5.43].map((u) => [-u, 1.05, 0.62, 0.8]), ...[-5.43, -3.26, 1.09].map((u) => [-u, 4.05, 0.72, 0.88])], B: [[-1.09, 1.05, 0.62, 0.8], [5.43, 1.05, 0.62, 0.8], ...[-1.09, 5.43].map((u) => [u, 4.05, 0.72, 0.88])], L: [[-1.2, 1.05, 0.62, 0.8], [1.2, 1.05, 0.62, 0.8], [1.2, 4.05, 0.72, 0.88]], R: [[-3.61, 1.05, 0.62, 0.8], [-1.2, 4.05, 0.72, 0.88]] };
const PINE = [0x5b4632, 0x4e3c2b, 0x665038, 0x443425, 0x6e573d];

/* a cabin's wall in this frame, planked and painted, from u0 to u1, its door `d` = [u, half its width] shut or open; `y` high */
function cabin(K, u0, u1, y, ink, trim, d, { shut = true, gilt = false, num = 0 } = {}) {
  const run = d ? [[u0, d[0] - d[1]], [d[0] + d[1], u1]] : [[u0, u1]], h = 2.02; for (const [a, b] of run) if (b - a > 0.05) { K.planks(a, b, 0.0, y, -0.02, ink, 0.24); K.solid(a, b, 0, y, -0.07, 0.07); K.ink(trim, SURF.wood, 0.05); for (const q of [0.06, 0.86]) K.b(a, b, q, q + 0.09, 0.022, 0.05); K.ink(ink, SURF.wood, 0.06); for (let i = 0, n = Math.max(1, Math.round((b - a) / 0.7)); i < n; i++) { const l = a + (b - a) * i / n + 0.09, r = a + (b - a) * (i + 1) / n - 0.09; K.b(l, r, 0.24, 0.78, 0.022, 0.04); } }
  K.ink(trim, SURF.wood, 0.05); K.b(u0 - 0.03, u1 + 0.03, y, y + 0.14, -0.09, 0.12); if (!d) return; for (const e of [-1, 1]) K.b(d[0] + e * (d[1] + 0.05) - 0.05, d[0] + e * (d[1] + 0.05) + 0.05, 0, h, -0.08, 0.1); K.b(d[0] - d[1] - 0.16, d[0] + d[1] + 0.16, h, h + 0.16, -0.08, 0.12); K.planks(d[0] - d[1], d[0] + d[1], h + 0.16, y, -0.02, ink, 0.24); K.solid(d[0] - d[1], d[0] + d[1], h, y, -0.07, 0.07);
  if (gilt) { K.M.ink(N.gilt, SURF.plain, 0.08); K.b(d[0] - 0.24, d[0] + 0.24, h + 0.19, h + 0.24, 0.12, 0.145); for (const e of [-1, 1]) K.M.drum(d[0] + e * 0.3, h + 0.17, 0.11, 0.05, 0.05, 0.09, 8, true); K.M.drum(d[0], h + 0.24, 0.1, 0.09, 0.02, 0.12, 9, true); }
  const leaf = () => { K.ink(ink, SURF.wood, 0.05); K.b(-d[1] + 0.01, d[1] - 0.01, 0.01, h - 0.01, -0.03, 0.015); K.ink(trim, SURF.wood, 0.05); for (const [a, b] of [[0.18, 0.9], [1.05, 1.82]]) { for (const s of [1, -1]) K.b(-d[1] + 0.12, d[1] - 0.12, a, b, s > 0 ? 0.015 : -0.045, s > 0 ? 0.03 : -0.03); } K.M.ink(W.brass, SURF.plain, 0.04).drum(d[1] - 0.1, 0.96, 0.03, 0.035, 0.035, 0.06, 8, true); for (let i = 0; i < num; i++) K.b(-0.09 + i * 0.07, -0.055 + i * 0.07, 1.4, 1.58, 0.03, 0.045); };
  if (shut) { K.sub(d[0], 0, 0, 0, leaf); K.solid(d[0] - d[1], d[0] + d[1], 0, h, -0.06, 0.06); } else K.sub(d[0] - d[1] + 0.03, 0, -0.06, PI * 0.5 + 0.1, () => K.sub(d[1], 0, 0, 0, leaf));
}
/* what stops a body and not the view: a net, a hand rope, a mast (`soft`, world/collide.js) */
function airy(K, fn) { const Z = K.zone, box = Z.box, circle = Z.circle; Z.box = (...a) => { const it = box.apply(Z, a); it.soft = true; return it; }; Z.circle = (...a) => { const it = circle.apply(Z, a); it.soft = true; return it; }; try { fn(); } finally { delete Z.box; delete Z.circle; } }
function floors(K) {
  K.decking(-H.hx, H.hx, -H.hz, H.hz, 0, 'x', 0.3); const R = [[-H.hx, H.hx, -H.hz, WELL.z0], [-H.hx, ST.x0, WELL.z1, H.hz], [-H.hx, WELL.x0, WELL.z0, WELL.z1], [WELL.x1, ST.x0, WELL.z0, WELL.z1], [ST.x0, H.hx, WELL.z0, ST.z1]]; K.storey(UP, R, { along: 'x', joist: 'z', paint: 0x40301f, beams: W.oak2, gap: 0.86, under: 0.3, inks: N.deck });
  /* the posts about the well: four masts, with what was cut in them by who climbed them */
  airy(K, () => { for (const [x, z] of [[WELL.x0, WELL.z0], [WELL.x1, WELL.z0], [WELL.x0, WELL.z1], [WELL.x1, WELL.z1]]) { K.M.ink(W.oak3, SURF.wood, 0.06).drum(x, 0, z, 0.17, 0.16, UP - 0.3, 11, false).drum(x, UP, z, 0.15, 0.14, underRoof(H, z) - UP, 11, false); K.M.ink(N.rope, SURF.thatch, 0.06); for (const y of [0.4, UP + 0.96]) K.M.drum(x, y, z, 0.185, 0.185, 0.14, 11, false); K.round(x, z, 0.18, 0, 9); }
  /* the rail: a ship's netting between, and a hand rope */
  const y = UP + 0.95; for (const [a, b, c, d] of [[ST.x0, ST.z1 + 0.12, ST.x0, H.hz - 0.05], [WELL.x0, WELL.z0, WELL.x1, WELL.z0], [WELL.x0, WELL.z1, WELL.x1, WELL.z1], [WELL.x0, WELL.z0, WELL.x0, WELL.z1], [WELL.x1, WELL.z0, WELL.x1, WELL.z1]]) { K.ink(W.oak2, SURF.wood, 0.05); K.beam([a, y, b], [c, y, d], 0.1, 0.08); K.beam([a, UP + 0.05, b], [c, UP + 0.05, d], 0.07, 0.07); K.net([a, y - 0.05, b], [c, y - 0.05, d], 0.82, { sag: 0.02, n: 18, m: 6, corks: false, swag: 0.02 }); K.solid(Math.min(a, c) - 0.05, Math.max(a, c) + 0.05, UP, y, Math.min(b, d) - 0.05, Math.max(b, d) + 0.05); } });
  /* the stair, along the east wall */
  K.flight(ST.x0, ST.x1, ST.z0, ST.z1, 0, UP, 13, { ink: W.board2 }); airy(K, () => K.rail([ST.x0 - 0.02, 0, ST.z0 - 0.05], [ST.x0 - 0.02, UP, ST.z1 + 0.1], { h: 0.88, gap: 0.26 }));
}
function below(K) {
  /* the hearth on the back wall, and who sits at it */
  K.swap.set(W.stone, 0x5b5e64); K.swap.set(W.dress, 0x74767a); K.sub(-5.3, 0, -H.hz + 0.17, 0, () => { K.chimney(0, 1.35, 0.75, UP - 0.16, 0.85, 1.15, 0.62, { shelf: 0.34 }); K.lamp(0, 0.75, 1.5, 4.2, 12, false); K.mug(-0.7, 1.57, 0.9); K.jug(0.8, 1.57, 0.88, 0x35566c); K.ship(0.1, 1.68, 0.9, 0.06, 0.62, -0.03); }); K.sub(-5.3, UP, -H.hz, 0, () => { K.M.ink(W.stone, SURF.stone, 0); K.b(-0.62, 0.62, 0, 5.4, 0.0, 0.62); K.solid(-0.62, 0.62, 0, 5.4, 0, 0.62); });
  K.settle(-7.25, -2.6, PI / 2 - 0.12, 0.85, 1.5); K.tubseat(-3.4, -2.75, -2.25, N.white); K.skin(-5.3, 0, -2.45, 0.2, 2.0, N.fur); K.vertebra(-5.95, -1.85, 0.4); K.basket(-3.55, 0, -4.05, 0.28, 0.4, W.oak3);
  for (let i = 0; i < 12; i++) { K.M.ink([W.oak3, W.board2, 0x5d4a37][i % 3], SURF.wood, 0.1); K.M.log(-7.7 + (i % 5) * 0.14 + (i > 8 ? 0.14 : i > 4 ? 0.07 : 0), 0.07 + (i > 8 ? 2 : i > 4 ? 1 : 0) * 0.12, -4.05, 0.065, 0.3, 7, 1); } K.solid(-7.8, -6.95, 0, 0.42, -4.4, -3.7);
  /* the long table, under the well: a gangplank, cleats and all, so nothing on it slides far */
  K.sub(-2.2, 0, 0.1, 0, () => { K.ink(W.oak, SURF.wood, 0.06); for (const x of [-1.75, 0, 1.75]) { K.b(x - 0.06, x + 0.06, 0, 0.7, -0.3, 0.3); K.b(x - 0.1, x + 0.1, 0, 0.07, -0.42, 0.42); } for (const [k, z] of [-0.31, 0, 0.31].entries()) { K.ink(N.deck[k + 1], SURF.wood, 0.06); K.b(-2.3, 2.3, 0.7, 0.77, z - 0.15, z + 0.15); } K.ink(W.oak2, SURF.wood, 0.05); for (let i = 0; i < 6; i++) if (i % 2) K.b(-1.95 + i * 0.78 - 0.03, -1.95 + i * 0.78 + 0.03, 0.77, 0.8, -0.46, 0.46); K.top(-2.3, 2.3, 0.77, -0.46, 0.46);
    for (const [x, z, i] of [[-1.6, -0.24, 0], [-0.5, 0.25, 1], [0.35, -0.25, 3], [1.55, 0.24, 4]]) K.place(x, 0.77, z, i); K.candle(-0.85, 0.77, 0, 0.15); K.candle(1.0, 0.77, 0.02, 0.12); K.jug(0.0, 0.77, 0.05); K.basket(-1.35, 0.77, 0.12, 0.17, 0.1, 0xa8804a); }); K.bench(-2.2, -0.78, 1.9); K.bench(-2.2, 0.98, 1.9);
  /* the host's counter: a pulpit out of a church, sawn in two; the book, and behind it the board of keys */
  K.sub(4.6, 0, -2.5, 0, () => { const h = 1.06; for (let i = 0; i < 7; i++) { const a = -1.5 + i * 3 / 7, b = a + 3 / 7; K.ink(W.oak3, SURF.wood, 0.06); K.b(a + 0.01, b - 0.01, 0.1, h - 0.1, 0.18, 0.24); K.ink(W.oak2, SURF.wood, 0.05); K.b(a + 0.07, b - 0.07, 0.24, 0.62, 0.24, 0.262); K.b(a + 0.07, b - 0.07, 0.7, 0.88, 0.24, 0.262); } K.ink(W.oak, SURF.wood, 0.05); K.b(-1.54, 1.54, 0, 0.1, -0.24, 0.28); K.b(-1.56, 1.56, h - 0.1, h, -0.28, 0.32); for (const e of [-1, 1]) { K.b(e * 1.5 - 0.05, e * 1.5 + 0.05, 0.1, h - 0.1, -0.24, 0.24); K.M.ink(N.gilt, SURF.plain, 0.06).drum(e * 1.42, 0.1, 0.27, 0.04, 0.035, h - 0.2, 8, false); } K.top(-1.56, 1.56, h, -0.28, 0.32); K.open(-0.3, h, 0.05, 0.1); K.candle(0.35, h, -0.05, 0.13); K.mug(0.75, h, 0.1); K.bottle(1.2, h, -0.08); K.lamp(0.35, h + 0.35, 0.3, 0.9, 4); });
  K.bell(3.3, 1.5, -2.45, 0.09, 1.95, undefined, 0.12); K.ink(W.iron, SURF.plain); K.beam([3.3, 1.95, -2.45], [3.06, 1.95, -2.45], 0.03, 0.03); K.beam([3.06, 1.0, -2.45], [3.06, 1.97, -2.45], 0.03, 0.03);
  K.sub(4.35, 0, -H.hz, 0, () => { K.ink(W.oak2, SURF.wood, 0.05); K.b(-0.95, 0.35, 1.3, 2.15, 0.08, 0.13); for (let i = 0; i < 8; i++) { const x = -0.78 + (i % 4) * 0.32, y = i < 4 ? 1.98 : 1.6; K.M.ink(W.brass, SURF.plain, 0.05); K.b(x - 0.01, x + 0.01, y, y + 0.02, 0.13, 0.18); if (i === 1 || i === 6) continue; K.b(x - 0.012, x + 0.012, y - 0.17, y - 0.02, 0.15, 0.165); K.b(x, x + 0.045, y - 0.17, y - 0.13, 0.15, 0.165); K.M.ink([N.red, N.white, N.green, N.blue, N.ochre, N.rose, N.silk, N.bone][i], SURF.plain, 0.05).box(x, y - 0.02, 0.157, 0.035, 0.035, 0.008); } });
  K.sub(6.0, 0, -H.hz, 0, () => { K.shelves(-0.4, 1.6, 0.03, 0.36, [0.5, 0.95, 1.4], 0.21, (x, y, z) => (roll(Math.round(x * 9), Math.round(y * 9)) < 0.5 ? K.bottle(x, y, z) : K.mug(x, y, z))); }); K.barrel(2.55, -4.05, 0.32, 0.86); K.tun(1.6, -3.95, 0.4, 0.42, {});
  /* by the door: snow comes off here. The lady, a bench, boots by the pair; a bowl of herring for whoever is late */
  K.lady(-1.75, 3.95, PI - 0.4, { coat: N.green }); K.sub(2.4, 0, 4.15, PI, () => { K.kist(0, 0, 0.62, 0.24, 0.45, 0x4a5b52); for (let i = 0; i < 3; i++) K.boots(-0.4 + i * 0.38, 0, 0.45, 0.2 * (i - 1)); }); K.skin(0.0, 0, 2.55, 0.05, 1.5, 0x4a4038);
  K.sub(4.2, 0, 2.95, 0, () => { K.table(0, 0, 0.55, 0.42, 0.74); K.place(-0.2, 0.74, 0.05, 1); K.candle(0.22, 0.74, -0.1, 0.12); K.gilded(0.95, 0.05, -PI / 2 - 0.1, N.rose); K.stool(-0.9, 0, 0.45); }); K.sub(-6.2, 0, 3.05, 0, () => { K.table(0, 0, 0.6, 0.42, 0.74); K.spread(0, 0.755, 0, 0.42, 0.28); K.candle(0.45, 0.74, 0.3, 0.1); K.tubseat(-1.05, 0, PI / 2, N.fur); K.stool(0.95, 0.05, 0.45); });
  K.wheel(-2.45, 4.15, 0.1, 0.78, underRoof(H, 0.1) - 0.2, 10); K.lamp(-2.45, 3.9, 0.1, 3.6, 13); for (const [x, z] of [[4.4, 0.4], [-6.6, 1.2]]) K.lamp1(x, 2.05, z, UP - 0.16, 1.9, 8);
}
function above(K) {
  const RISE = 2.3; K.sub(0, UP, 0, 0, () => {
    /* the cabin that is let: a captain's of Aurenne, white and gold. Its door stands open */
    const w = CAB.x1 - CAB.x0; K.sub((CAB.x0 + CAB.x1) / 2, 0, CAB.z0, PI, () => cabin(K, -w / 2, w / 2, RISE, 0xb8b09c, 0x8a7f68, [1.2, 0.48], { shut: false, gilt: true })); K.sub(CAB.x0, 0, (CAB.z0 + H.hz) / 2, -PI / 2, () => cabin(K, -(H.hz - CAB.z0) / 2, (H.hz - CAB.z0) / 2, RISE, 0xb8b09c, 0x8a7f68, null)); K.sub(CAB.x1, 0, (CAB.z0 + H.hz) / 2, PI / 2, () => cabin(K, -(H.hz - CAB.z0) / 2, (H.hz - CAB.z0) / 2, RISE, 0xb8b09c, 0x8a7f68, null));
    K.ink(0x8a7f68, SURF.wood, 0.05); for (const x of [CAB.x0, CAB.x1]) K.b(x - 0.08, x + 0.08, 0, RISE + 0.12, CAB.z0 - 0.08, CAB.z0 + 0.08);   /* and its corners */
    /* the windows of her stern, set in the wall of the house; under them the bed */
    K.sub((CAB.x0 + CAB.x1) / 2, 0, H.hz, PI, () => { for (const u of [-1.2, 0, 1.2]) K.pane(u, 0.98, 0.9, 1.18, 0.1, { gain: 2.4, deep: 0.1, bars: 2, rows: 2, frame: 0.1, ink: 0xa89c80 }); K.M.ink(N.gilt, SURF.plain, 0.07); K.b(-1.86, 1.86, 2.3, 2.38, 0.05, 0.25); for (const u of [-1.8, -0.6, 0.6, 1.8]) { K.M.drum(u, 0.82, 0.2, 0.05, 0.045, 1.48, 8, false); } K.b(-1.86, 1.86, 0.78, 0.86, 0.05, 0.3); });
    K.sub(CAB.x0 + 0.06, 0, 2.95, PI / 2, () => { K.bunk(0, 0, 0, { l: 2.2, d: 1.05, y: 0.46, top: 2.1, cloth: [N.silk], cover: [0x7c2c3a], fur: N.white }); });
    K.rug(3.75, 2.4, 1.05, 1.3, 0x55282a, W.gold, 0.014); K.sub(CAB.x1 - 0.45, 0, 1.55, 0, () => { K.table(0, 0, 0.36, 0.62, 0.76); K.open(0, 0.76, -0.1, -PI / 2); K.candle(0.12, 0.76, 0.35, 0.14); K.lamp(0.0, 1.2, 0.35, 1.1, 5); }); K.gilded(4.3, 1.55, PI / 2, 0x4f6a5a); K.sub(4.6, 0, 4.1, PI, () => K.kist(0, 0, 0.5, 0.26, 0.44, 0x6a2e25)); K.sub(CAB.x1 - 0.05, 0, 2.75, -PI / 2, () => K.portrait(0, 1.55, 0.05, 0.3, 0.42, 0)); K.lamp1(3.5, 1.75, 2.2, underRoof(H, 2.2) - UP, 2.0, 6);
    /* the others, shut: whoever has them is in, or has the key */
    for (const [x0, x1, ink, trim, u, o] of [[-8.3, -5.45, 0x46604a, W.oak2, 0.55, { num: 1 }], [-5.35, -2.55, 0x5c2a22, 0x3a1a14, -0.3, { num: 2 }]]) { const l = (x1 - x0) / 2; K.sub((x0 + x1) / 2, 0, 3.15, PI, () => cabin(K, -l, l, RISE, ink, trim, [u, 0.42], o)); for (const x of [x0, x1]) { K.ink(trim, SURF.wood, 0.05); K.b(x - 0.05, x + 0.05, 0, RISE, 3.15, H.hz); } K.solid(x0, x1, 0, RISE, 3.2, H.hz); K.shellOf(() => { K.M.ink(0x2c221a, SURF.wood, 0); K.sheet([x0, RISE + 0.13, 3.1], [x1 - x0, 0, 0], [0, 0, H.hz - 3.1], [0, 1, 0], 1); }); K.boots(x0 + 0.75, 0, 2.95, 0.2); }
    /* where the third was: a seat under the window, a chart of the coast below, and a light to read it by */
    K.settle(-0.95, 4.12, PI, 0.95); K.rug(-0.4, 2.75, 1.1, 0.75, 0x3b5a68, 0xa89a7a, 0.014); K.lamp1(-1.7, 1.75, 3.6, underRoof(H, 3.6) - UP, 1.5, 6);
    /* along the back: four berths behind curtains, for less */
    for (const [i, x] of [-7.1, -2.9, -0.7, 1.5].entries()) K.bunk(x, -H.hz + 0.04, 0, { l: 2.02, d: 0.98, y: 0.44, top: 2.0, cloth: [[N.wine, 0x3c4d74, 0x8a5a2c, N.green][i]], cover: [[N.blue, N.ochre, N.red, N.grey][i]], fur: i % 2 ? N.fur : N.grey });
    K.sub(6.4, 0, -H.hz, 0, () => { K.kist(-0.6, 0.32, 0.45, 0.25, 0.44, 0x3b5560); K.shelves(0.4, 1.5, 0.03, 0.36, [0.5, 1.0], 9, () => 0); for (let i = 0; i < 5; i++) { K.M.ink([N.white, 0xb8ab90, N.grey][i % 3], SURF.cloth, 0.05); K.b(0.5 + (i % 2) * 0.5, 0.9 + (i % 2) * 0.5, 0.53 + (i >> 1) * 0.08, 0.6 + (i >> 1) * 0.08, 0.08, 0.32); } });
    K.boat(-6.0, 3.7, -0.4, PI / 2 + 0.1, 3.2, underRoof(H, 0.4) - UP + 0.2); for (const [x, z] of [[-6.4, 0.3], [2.2, -2.9], [7.6, -2.6]]) K.lamp1(x, 1.95, z, underRoof(H, z) - UP, 1.6, 7);
  });
}

const at = (x, z) => spot({ yaw: YAW }, x, z), STAND = at(0, 3.75), CO = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * H.hx, b * H.hz)); let tick = null;
/* the bed: in the cabin, its head toward the door's wall */
const BEDAT = at(CAB.x0 + 0.58, 2.95), TO = at(0, -1), SIDE = at(CAB.x0 + 1.85, 2.6);
export const BED = { id: 'mark-inn', region: 'mark', zone: 'mark-east-inn', door: true, name: 'The Dry Berth', cost: 12, room: () => lying(BEDAT, TO, UP + 0.6, [SIDE[0], SIDE[1], UP]) };
export const INN = {
  id: 'mark-east-inn', name: 'The Dry Berth', within: 'Within the inn on the third terrace', door: { x: 745.385, z: 66.569, y: 54.12, yaw: 2.83945 }, stand: [STAND[0], STAND[1], YAW], leave: { x: STAND[0], z: STAND[1], r: 1.3 },
  roof: (X, Z) => underRoof(H, back(YAW, X, Z)[1]), light: DIM, air: 0.3, step: 'step_wood', plan: [[Math.min(...CO.map((p) => p[0])), Math.min(...CO.map((p) => p[1])), Math.max(...CO.map((p) => p[0])), Math.max(...CO.map((p) => p[1]))]],
  *build(g, zone) {
    const K = new Berth(zone, 40433, YAW); K.h.sy = [UP]; K.hx = H.hx; K.hz = H.hz; walls(K, { ...H, lights: LIGHTS, door: { u: 0, hw: 0.85, h: 2.15 }, kind: 'board', inks: PINE, gain: 2.0, paint: 0x96703a }); yield; gabled(K, { ...H, at: [-4.3, -0.6], tie: 2.4, ends: { L: [[0, 6.7, 0.72, 0.85]], R: [[0, 6.7, 0.72, 0.85]] }, gain: 2.2 }); yield; floors(K); yield; below(K); yield; above(K); yield;
    const c = K.chestAt('inn', 7.75, -3.55, 0, 0, { small: true, reach: 1 }), out = K.close(g, 'mark-east-inn', { lamp: [1.6, 2.5] }); tick = out.tick; return { ...out, chests: [c] };
  },
  tick: (p, dt) => tick && tick(p, dt),
  /* for piece 17: [who, x, z, the way they look, what they do, how high] */
  keep: keepOf(YAW, [['host', 4.4, -3.1, PI, 'stand'], ['settle', -7.2, -2.6, -PI / 2, 'sit'], ['hearth', -3.4, -2.75, PI - 2.25, 'sit'], ['table-1', -3.6, -0.78, PI, 'sit'], ['table-2', -1.8, -0.78, PI, 'sit'], ['table-3', -2.7, 0.98, 0, 'sit'], ['table-4', -0.75, 0.98, 0, 'sit'], ['alone', 5.15, 3.0, PI / 2, 'sit'], ['chart', -7.25, 3.05, -PI / 2, 'sit'], ['asleep', -2.9, -3.95, PI / 2, 'lie', UP + 0.6], ['gallery', -0.12, 0.4, PI / 2, 'stand', UP]]),
};
