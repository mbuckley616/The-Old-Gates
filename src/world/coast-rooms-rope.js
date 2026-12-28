/* The Gilded Coast, piece 20 (Session 3734): the rope store, inside. Rope twisted along the ground floor and coiled as high
   as one stands; over it all a ship is fitted with, block and lamp and flag; and at the top a sail loft the whole width of
   the house, white cloth over the boards and hung from the rafters, the sun in stripes across it.
   Its house is `HOUSES.rope` (coast-rooms-houses.js); everything below is in that house's own metres */
import { SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { shelter } from './shelter.js';

const H = HOUSES.rope, [, F1, F2] = H.sy, E = H.E, hx = 3.22, hz = 4.13, SX = 2.22, RISE = H.top - E;
/* its roof falls to the front and the back, and to its left end */
const under = (x, z) => E + RISE * Math.max(0, Math.min(1 - Math.abs(z) / (H.d / 2), (x + H.w / 2) / 3.4)) - 0.22;
export const PLACES = [{ id: 'keeper', x: 1.0, z: 1.5, y: 0, yaw: -Math.PI / 2 }, { id: 'twist', x: -1.35, z: -2.6, y: 0, yaw: 0 }, { id: 'store', x: 0.5, z: 0.2, y: F1, yaw: 0 }, { id: 'loft', x: 0.4, z: 2.1, y: F2, yaw: Math.PI, sit: 0.3 }, { id: 'loft2', x: -1.5, z: 0.6, y: F2, yaw: 1.2, sit: 0.1 }];
const FLAGS = [0x96402f, C.tile, C.sea2, 0xb8963c, 0x4d6a50, C.tile, 0x96402f, C.sea2];

function ropes(K) {
  const { M } = K; K.pavers(-hx, hx, -hz, hz, 0.004, 0.55, [0xa08a6a, 0x94805f, 0xab9674, 0x8c7858], SURF.plaster); K.face('F_', hx, hz, () => K.leafDoor(K.openings.find((o) => o.door), { ink: 0xb0563a }));
  /* the walk: three strands from the hooks of a wheel by the front to one sledge at the back, laid together on the way */
  const x = -1.95, za = 3.2, zb = -3.25; K.ink(W.oak, SURF.wood, 0.06); for (const s of [-0.38, 0.38]) K.b(x + s - 0.05, x + s + 0.05, 0, 1.75, za - 0.06, za + 0.06); K.b(x - 0.45, x + 0.45, 0.8, 1.3, za - 0.05, za + 0.05); K.b(x - 0.5, x + 0.5, 0, 0.1, za - 0.35, za + 0.35); K.solid(x - 0.46, x + 0.46, 0, 1.75, za - 0.1, za + 0.1);
  M.ink(W.oak3, SURF.wood, 0.05); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = (i + 1) / 18 * 6.283; K.beam([x + Math.cos(a) * 0.52, 1.35 + Math.sin(a) * 0.52, za + 0.14], [x + Math.cos(b) * 0.52, 1.35 + Math.sin(b) * 0.52, za + 0.14], 0.05, 0.05); } for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; K.beam([x - Math.cos(a) * 0.5, 1.35 - Math.sin(a) * 0.5, za + 0.14], [x + Math.cos(a) * 0.5, 1.35 + Math.sin(a) * 0.5, za + 0.14], 0.035, 0.035); }
  const top = -0.6; for (let i = 0; i < 3; i++) { const h = [x - 0.24 + i * 0.24, 1.05 + (i === 1 ? 0.12 : 0), za - 0.1]; M.ink(W.iron, SURF.plain, 0).box(h[0], h[1], h[2] + 0.04, 0.012, 0.012, 0.06); M.ink(C.rope, SURF.thatch, 0.08); K.bend(Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [h[0] + (x - h[0]) * t, h[1] + (1.0 - h[1]) * t - 0.07 * Math.sin(t * Math.PI), h[2] + (top - h[2]) * t]; }), 0.028, 0.028); }
  M.ink(C.rope, SURF.thatch, 0.1); { const n = 46; for (let s = 0; s < 3; s++) K.bend(Array.from({ length: n + 1 }, (_, k) => { const t = k / n, a = k * 0.95 + s * 2.094; return [x + Math.cos(a) * 0.028, 1.0 - 0.09 * Math.sin(t * Math.PI) + Math.sin(a) * 0.028, top + (zb - top) * t]; }), 0.045, 0.045); } K.ink(W.board3, SURF.wood, 0.05); M.drum(x, 0.92, top, 0.06, 0.1, 0.18, 9); for (const z of [1.3, -1.9]) { K.ink(W.oak3, SURF.wood, 0.06); K.beam([x - 0.28, 0, z], [x, 0.9, z], 0.05, 0.05); K.beam([x + 0.28, 0, z], [x, 0.9, z], 0.05, 0.05); }
  K.ink(W.oak, SURF.wood, 0.06); K.b(x - 0.4, x + 0.4, 0, 0.16, zb - 0.55, zb + 0.35); K.b(x - 0.06, x + 0.06, 0.1, 1.2, zb - 0.1, zb + 0.02); K.solid(x - 0.4, x + 0.4, 0, 0.5, zb - 0.55, zb + 0.35); M.ink(C.stone, SURF.stone, 0.06); K.b(x - 0.3, x + 0.3, 0.16, 0.42, zb - 0.5, zb - 0.15); K.solid(x - 0.1, x + 0.1, 0.4, 1.15, za - 6.0, za - 0.1);
  /* cable, coil on coil: some new and pale, some tarred; stood on */
  const pile = (px, pz, r, n, ink, th) => { K.fake(px, 0, pz, r, n, ink, th); K.fake(px, 0, pz, r - th * 1.1, n, ink, th); K.M.ink(W.dark, SURF.plain, 0).drum(px, 0, pz, r - th * 1.5, r - th * 1.5, th * n * 0.45, 12); K.round(px, pz, r, 0, th * n * 0.86, true); K.dark(px - r * 0.7, px + r * 0.7, 0, th * n * 0.8, pz - r * 0.7, pz + r * 0.7); };
  pile(0.55, -3.2, 0.72, 9, C.rope, 0.11); pile(-0.55, -1.9, 0.55, 5, 0x55452f, 0.1); pile(1.25, -1.75, 0.56, 7, 0xb89f70, 0.09); pile(0.35, 0.05, 0.5, 4, C.rope, 0.09); pile(-0.78, -3.4, 0.36, 6, 0x4a3b28, 0.07); K.fake(0.4, 0.36, 0.05, 0.34, 3, 0xb89f70, 0.06);
  /* the measuring board by the stair, a balance on it, hanks on the wall over it */
  K.sub(1.78, 0, 1.45, -Math.PI / 2, () => { K.table(0, 0, 0.72, 0.34, 0.86, { trestle: false }); K.M.ink(W.brass, SURF.plain, 0.04).box(-0.2, 1.12, 0, 0.012, 0.26, 0.012).box(-0.2, 1.36, 0, 0.24, 0.01, 0.01); for (const s of [-1, 1]) { K.M.box(-0.2 + s * 0.23, 1.23, 0, 0.003, 0.12, 0.003).drum(-0.2 + s * 0.23, 1.08, 0, 0.05, 0.1, 0.03, 10); } K.coil(0.35, 0.86, -0.05, 0.14); K.open(-0.53, 0.865, -0.04, 3.1); K.candle(0.6, 0.86, 0.15, 0.12); K.lamp(0.55, 1.2, 0.1, 0.7, 4.5); });
  K.sub(0, 0, -hz, 0, () => { for (let i = 0; i < 5; i++) K.coil(-0.5 + i * 0.55, 2.35 + (i % 2) * 0.2, 0.03, 0.2, true, [C.rope, 0x55452f, 0xb89f70][i % 3]); K.ink(W.oak, SURF.wood, 0.05); K.b(-0.9, 2.1, 2.72, 2.8, 0, 0.05); });
  for (let i = 0; i < 6; i++) K.block(-0.3 + i * 0.42, F1 - 0.75 - (i % 3) * 0.16, 1.9 - (i % 2) * 0.35, 1.2 + (i % 3) * 0.5); K.lantern(0.3, F1 - 1.35, 1.2, 0.85, 1.1); K.lamp(0.3, F1 - 1.3, 1.2, 1.3, 7); K.lantern(-0.6, F1 - 1.35, -2.4, 0.85, 1.1); K.lamp(-0.6, F1 - 1.3, -2.4, 1.1, 7);
  K.oar([-3.12, 0, -3.95], [-3.1, 3.1, -4.05]); K.oar([-2.9, 0, -3.95], [-2.85, 3.2, -4.05]); K.oar([-2.65, 0, -3.98], [-2.62, 2.9, -4.06], false);
}
function stores(K) {
  const { M } = K; K.storey(F1, [[-hx, SX, -hz, hz], [SX, hx, 1.4, hz], [SX, hx, -hz, -1.4]], { along: 'z', joist: 'x', paint: C.lime }); K.tread(SX, hx, 2.9, -1.4, 0, F1, 20, { tiled: false, riser: W.oak3 }); K.rail([SX - 0.02, 0, 2.85], [SX - 0.02, F1 - 0.6, -0.75], { ends: 1 }); K.rail([SX, F1, 1.4], [SX, F1, -1.35], { ends: 3 }); K.rail([hx - 0.05, F1, 1.4], [SX, F1, 1.4], { ends: 0 });
  K.sub(0, F1, 0, 0, () => {
    /* shelves of everything: blocks, lamps, floats, paint, twine */
    const goods = (x, y, z, i) => { const k = (i * 5 + Math.round(y * 7)) % 7; if (k < 2) K.block(x, y + 0.12, z, 1.1); else if (k === 2) K.float(x, y + 0.1, z, 0.085, [C.glass, 0x6f8f4a, 0x3f7086][i % 3]); else if (k === 3) M.ink([0x96402f, C.sea, C.sage, C.lemon][i % 4], SURF.plain, 0.05).drum(x, y, z, 0.07, 0.075, 0.13, 9).drum(x, y + 0.1, z, 0.08, 0.08, 0.03, 9); else if (k === 4) K.coil(x, y, z, 0.1); else if (k === 5) { M.ink(C.rope, SURF.thatch, 0.1).drum(x, y, z, 0.06, 0.07, 0.12, 8); } else K.bottle(x, y, z); };
    K.sub(0, 0, -hz, 0, () => K.shelves(-3.0, -1.5, 0.02, 0.36, [0.35, 0.8, 1.25, 1.7], 0.24, goods)); K.solid(-3.05, -1.45, 0, 2.1, -hz, -hz + 0.38); K.sub(-0.25, 0, -0.9, 0, () => { K.shelves(-1.3, 1.3, -0.22, 0.02, [0.4, 0.85, 1.3], 0.23, goods); K.shelves(-1.3, 1.3, 0.02, 0.24, [0.4, 0.85, 1.3], 0.23, goods); K.solid(-1.33, 1.33, 0, 1.72, -0.24, 0.26); K.dark(-1.3, 1.3, 0, 1.5, -0.1, 0.1); });
    K.table(-0.9, 1.75, 1.0, 0.42, 0.84); K.lantern(-1.5, 0.86, 1.75, 0, 0.9); K.lamp(-1.5, 1.1, 1.75, 0.8, 5); K.block(-1.0, 0.94, 1.7, 1.3); K.sub(-0.4, 0.845, 1.75, 0.2, () => { K.ink(W.board3, SURF.wood, 0.03); K.b(-0.3, 0.3, 0, 0.012, -0.24, 0.24); }); K.sub(-0.4, 0.86, 1.75, 0.2 , () => K.sub(0, 0, 0, 0, () => { K.M.ink(0xd8c79c, SURF.plain, 0.02); K.b(-0.28, 0.28, 0, 0.004, -0.22, 0.22); }));
    K.sub(-hx, 0, 0.3, Math.PI / 2, () => K.chart(0, 1.65, 0.02, 0.75, 0.5)); K.wash([-hx + 0.1, 2.45, 2.7], [SX, 2.5, 2.7], FLAGS, 0.38); K.wash([-hx + 0.1, 2.42, -2.4], [SX, 2.5, -2.3], [...FLAGS].reverse(), 0.38);
    for (const [x, z, y] of [[-2.7, 3.4, 0], [-2.0, 3.5, 0], [-2.35, 3.45, 0.3], [-1.3, 3.6, 0]]) K.pot(x, y, z, 0.3 * x); K.anchorAt(1.35, 0, 3.55); K.basket(0.4, 0, 3.6, 0.28, 0.4, C.net); K.net([-0.9, 2.55, -hz + 0.12], [2.0, 2.55, -hz + 0.12], 1.5, { sag: 0.18, n: 18, m: 10 }); K.lantern(0.2, 1.75, -2.6, 0.7, 1); K.lamp(0.2, 1.8, -2.6, 1.0, 6);
  });
}
function sailcloth(K, x0, x1, z, y1, y0, belly, seams = 5) {   /* a sail hung from a spar: strips sewn, its foot in the air */
  const { M } = K, n = seams * 2, m = 6, P = (i, j) => { const t = i / n, v = j / m; return [x0 + (x1 - x0) * t + 0.03 * Math.sin(v * 5 + t * 7), y1 + (y0 - y1) * v + 0.12 * Math.sin(t * Math.PI) * v, z + belly * Math.sin(v * Math.PI * 0.8) * (0.4 + 0.6 * Math.sin(t * Math.PI)) + 0.035 * Math.sin(t * 19 + v * 3)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { M.ink(C.sail, SURF.cloth, 0); M.col.multiplyScalar(i % 2 ? 0.94 : 1); for (const d of [1, -1]) { const O = (i, j) => { const q = P(i, j); return [q[0], q[1], q[2] + d * 0.012]; }; K.Q(O(i, j), O(i + 1, j), O(i + 1, j + 1), O(i, j + 1), [0, 0, d]); } } K.ink(W.oak3, SURF.wood, 0.05); K.beam([x0 - 0.15, y1 + 0.04, z], [x1 + 0.15, y1 + 0.04, z], 0.08, 0.08); M.ink(C.rope, SURF.thatch, 0.05); for (let i = 0; i < seams; i++) { const a = P(i * 2 + 1, 0); K.b(a[0] - 0.02, a[0] + 0.02, y1 - 0.01, y1 + 0.1, z - 0.05, z + 0.05, 1); }
}
function loft(K) {
  const { M } = K; K.storey(F2, [[-hx, SX, -hz, hz], [SX, hx, 2.65, hz], [SX, hx, -hz, -0.5]], { along: 'z', joist: 'x', paint: C.lime2, inks: [0xb79c72, 0xa88d64, 0xc2a87e] }); K.tread(SX, hx, 3.2, -0.5, F1, F2, 16, { tiled: false, riser: W.oak3 }); K.rail([SX, F2, 2.65], [SX, F2, -0.45], { ends: 3 }); K.rail([hx - 0.05, F2, 2.65], [SX, F2, 2.65], { ends: 0 });
  /* the roof: its two falls and its hipped end, boarded pale, rafters under; the gable at the right end */
  K.shellOf(() => { K.M.ink(0xc9b690, SURF.wood, 0); const n = 9, m = 12, X = (i) => -hx + 2 * hx * i / n, Z = (j) => -hz + 2 * hz * j / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = X(i), b = X(i + 1), c = Z(j), d = Z(j + 1), p = [a, under(a, c), c], q = [b, under(b, c), c], r = [b, under(b, d), d], s = [a, under(a, d), d]; if ((j < m / 2)) { K.T(p, q, r, [0, -1, 0]); K.T(p, r, s, [0, -1, 0]); } else { K.T(p, q, s, [0, -1, 0]); K.T(q, r, s, [0, -1, 0]); } } });
  K.face('R', hx, hz, () => K.shellOf(() => { K.M.ink(C.lime, SURF.plaster, 0); for (let i = 0; i < 10; i++) { const a = -hz + 2 * hz * i / 10, b = -hz + 2 * hz * (i + 1) / 10; for (const [z, d] of [[0, 1], [-0.3, -1]]) K.Q([a, E, z], [b, E, z], [b, under(hx, b) + 0.1, z], [a, under(hx, a) + 0.1, z], [0, 0, d]); } }));
  K.ink(W.oak3, SURF.wood, 0.07); for (let i = 0; i < 8; i++) { const x = -0.05 + i * 0.44; for (const s of [-1, 1]) K.beam([x, under(x, 0) - 0.07, 0], [x, under(x, hz) - 0.07, s * hz], 0.08, 0.13); } K.beam([-0.1, under(1, 0) - 0.1, 0], [hx, under(1, 0) - 0.1, 0], 0.14, 0.2); for (const s of [-1, 1]) K.beam([-0.12, under(0, 0) - 0.08, 0], [-hx, under(-hx, s * hz) - 0.04, s * hz * 0.98], 0.1, 0.14); for (const z of [-2.0, 0.9]) K.beam([-hx, E - 0.05, z], [hx, E - 0.05, z], 0.18, 0.22);
  K.sub(0, F2, 0, 0, () => {
    /* one great sail over the boards, half sewn: laid in soft folds, its bolt rope round it, a bench beside */
    const sail = (cx, cz, a, b, turn, seed) => K.sub(cx, 0, cz, turn, () => { const n = 14, m = 16, P = (i, j) => { const u = i / n, v = j / m, e = Math.min(1, 6 * Math.min(u, 1 - u, v, 1 - v)); return [(u - 0.5) * 2 * a * (1 - 0.3 * v) , 0.012 + e * (0.045 + 0.05 * Math.pow(Math.abs(Math.sin(u * 9 + v * 4 + seed)), 6) + 0.045 * Math.pow(Math.abs(Math.sin(v * 7 - u * 5 + seed * 2)), 8)), (v - 0.5) * 2 * b]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { K.M.ink(C.sail, SURF.cloth, 0); if (i % 3 === 0) K.M.col.multiplyScalar(0.94); K.Q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 1, 0]); } K.M.ink(C.rope, SURF.thatch, 0.06); for (const j of [0, m]) for (let i = 0; i < n; i++) K.beam(P(i, j), P(i + 1, j), 0.03, 0.03); for (const i of [0, n]) for (let j = 0; j < m; j++) K.beam(P(i, j), P(i, j + 1), 0.03, 0.03); });
    sail(-0.55, 0.9, 1.75, 2.05, 0.08, 1); K.bench(0.95, 3.2, 0.7, 0.18, 0.36); K.fake(1.55, 0.36, 3.2, 0.1, 2, C.rope, 0.03); K.M.ink(W.iron2, SURF.plain, 0.02).box(0.6, 0.38, 3.15, 0.09, 0.006, 0.01); K.ball(0.35, 0.42, 3.22, 0.05, C.tile);
    /* whoever was sewing has got up in the middle of a seam: the needle stands in the cloth on its thread, and a heel of bread waits, bitten */
    { M.ink(W.steel, SURF.plain, 0); K.beam([0.42, 0.06, 2.35], [0.46, 0.2, 2.38], 0.006, 0.006); M.ink(C.tile, SURF.plain, 0); K.bend(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [0.46 - 0.11 * t, 0.2 + (0.44 - 0.2) * t - 0.16 * Math.sin(t * Math.PI), 2.38 + 0.84 * t]; }), 0.005, 0.005); K.sub(1.15, 0.36, 3.2, 0.5, () => { M.ink(0xb07c46, SURF.plaster, 0.05).drum(0, 0, 0, 0.055, 0.095, 0.05, 9).drum(0, 0.05, 0, 0.095, 0.05, 0.03, 9); M.ink(0xe6d3a8, SURF.plaster, 0.03); K.b(0.045, 0.099, 0.008, 0.07, -0.045, 0.05); }); }
    for (const [x, z, ink] of [[-2.85, 2.6, C.sail], [-2.85, 3.05, 0xc9a07a], [-2.85, 3.5, C.sail]]) { K.M.ink(ink, SURF.cloth, 0.05).log(x + 0.35, 0.17, z, 0.17, 0.62, 10, 0); K.M.ink(C.rope, SURF.thatch, 0.05); for (const e of [0, 0.7]) K.M.log(x + e, 0.17, z, 0.178, 0.02, 10, 0); } K.solid(-3.15, -1.85, 0, 0.36, 2.42, 3.7);
    /* the sails that hang: one across the light, and one low before the back corner, that hides what is in it */
    K.basket(1.7, 0, -3.5, 0.3, 0.34, C.sail); K.coil(0.9, 0, -3.3, 0.22); K.kist(-2.7, -3.75, 0.36, 0.2, 0.4, C.sea); K.lantern(0.2, 1.75, 1.0, 1.0, 1); K.lamp(0.2, 1.8, 1.0, 1.2, 7);
  });
  sailcloth(K, -1.5, 1.7, -0.35, E - 0.1, F2 + 1.05, 0.28); sailcloth(K, -3.05, -0.75, -2.0, E - 0.12, F2 + 0.1, 0.12, 4); K.lamp(-1.5, F2 + 1.6, -3.0, 0.5, 4, false); K.sub(-0.75, F2, -2.85, 0, () => { K.crate(0, 0.0, 0.32, 0.5, 0.7, { ink: C.sage }); });
}
Port.prototype.anchorAt = function (x, y, z) { return this.sub(x, y, z, 0.3, () => { this.M.ink(W.iron2, SURF.plain, 0.08); this.beam([0, 0.12, 0], [0, 1.35, -0.32], 0.08, 0.08); this.bend([[-0.46, 0.46, 0.02], [-0.34, 0.2, 0], [0, 0.07, 0], [0.34, 0.2, 0], [0.46, 0.46, 0.02]], 0.08, 0.09); for (const s of [-1, 1]) for (const d of [-1, 1]) this.T([s * 0.46, 0.6, 0], [s * 0.34, 0.4, 0], [s * 0.58, 0.4, 0], [0, 0, d]); this.ink(W.oak2, SURF.wood, 0.06); this.beam([-0.42, 1.18, -0.28], [0.42, 1.18, -0.28], 0.1, 0.1); this.solid(-0.45, 0.45, 0, 1.35, -0.35, 0.12); }); };

let tick = null;
const CHEST = spot(H, -2.5, -3.0);
export const ROPE = rowOf(H, {
  id: 'coast-rope', name: 'The Rope Store', within: 'Within the rope store on the canals', stand: [0, 3.1], leave: [0, 3.4], light: LIGHT,
  roof: (x, z) => { const [a, b] = spot(H, x, z); return under(Math.max(-hx, Math.min(hx, a)), b); }, step: (x, z, y) => (y < 0.2 ? 'step_stone' : 'step_wood'), plan: [planOf(H, -hx, -hz, hx, hz)],
  *build(g, zone) {
    const K = new Port(zone, H, 37343, 'sun'); K.paint = 0x9a5a3e; K.shell({ hx, hz, ink: (side, k) => [k === 2 ? 0xe2d6bc : k ? C.lime : 0xc9b48e, SURF.plaster], out: (side) => ({ out: side === 'F_' ? 24 : 13, low: -0.24, wet: side === 'F_' }), mode: (side, o, i) => (o.k === 2 ? ['shut', 'half', 'shut', 'low'][i % 4] : ['half', 'low', 'half', 'shut'][(i + o.k) % 4]) }); yield;
    ropes(K); yield; stores(K); yield; loft(K); yield; shelter({ id: 'coast-rope', zone: 'coast-rope', kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: E, rise: RISE, floor: F1 });
    const out = K.close(g, 'coast-rope', { sea: { side: 'F_', k: 0.84, reach: 3.2 }, sky: 2.2 }); yield; tick = out.tick;
    return { ...out, chests: [{ id: 'coast-rope:loft', x: CHEST[0], z: CHEST[1], yaw: H.yaw - Math.PI / 2, y: F2, reach: 1 }] };
  },
  tick: (p, dt) => tick && tick(p, dt),
});
