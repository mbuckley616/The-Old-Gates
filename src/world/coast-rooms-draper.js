/* The Gilded Coast, piece 20 (Session 3734): the draper's on the Avenue, inside. A shop round a well of light, with lengths of
   dyed cloth let down through it from the floor above; bolts to the ceiling on every wall; a gallery where they sew; and at the
   top the drying floor, hung so close with wet cloth that one walks it as one walks a wood, and may not see what is in it.
   Its house is `HOUSES.draper` (coast-rooms-houses.js); everything below is in that house's own metres */
import { SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { A, dado, cornice, parquet, glass, round, seat, bolt, fall } from './coast-rooms-suite.js';
import { shelter } from './shelter.js';

const H = HOUSES.draper, [, F1, F2, F3] = H.sy, hx = 5.9, hz = 6.45, G0 = 3.75, SA = 4.4, SB = -4.4;   /* SA, SB: the two stairs' sides */
const WELL = { x0: -2.9, x1: 2.6, z0: -3.6, z1: 1.9 }, DYES = [A.saffron, A.madder, A.indigo, 0x5d7a4e, 0xc98a72, 0x7a5a86, 0xd6c08a, 0x3f7f86, 0x8a2f3c, 0xcfc4a8];
export const PLACES = [{ id: 'keeper', x: -0.4, z: -1.9, y: 0, yaw: Math.PI }, { id: 'buyer', x: 0.6, z: 1.1, y: 0, yaw: 0 }, { id: 'wait', x: -4.4, z: 2.9, y: 0, yaw: Math.PI / 2, sit: 0.5 }, { id: 'sew', x: -2.2, z: 5.0, y: F1, yaw: 0, sit: 0.5 }, { id: 'sew2', x: 0.6, z: 5.0, y: F1, yaw: 0, sit: 0.5 }, { id: 'fit', x: 3.5, z: -4.9, y: F1, yaw: 0.6 }, { id: 'dyer', x: 2.4, z: 4.6, y: F2, yaw: 0.4 }];

/* a wall of bolts, in its frame: pigeonholes from `y0`, each with cloth of a colour or near it */
function bolts(K, u0, u1, y0, rows, seed, deep = 0.42) {
  const { M } = K, n = Math.max(1, Math.round((u1 - u0) / 0.95)), w = (u1 - u0) / n, h = 0.46; M.ink(0x4a3524, SURF.plain, 0); K.b(u0, u1, y0, y0 + rows * h, 0, 0.012, 1); K.ink(A.walnut, SURF.wood, 0.05); for (let i = 0; i <= n; i++) K.b(u0 + i * w - 0.02, u0 + i * w + 0.02, 0, y0 + rows * h + 0.04, 0, deep); for (let j = 0; j <= rows; j++) K.b(u0, u1, y0 + j * h - 0.018, y0 + j * h + 0.018, 0, deep); if (y0 > 0.1) K.b(u0, u1, 0, y0, 0, deep + 0.06); K.b(u0 - 0.05, u1 + 0.05, y0 + rows * h, y0 + rows * h + 0.1, 0, deep + 0.05);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const ink = DYES[(i * 3 + j * 7 + seed) % DYES.length], x = u0 + (i + 0.5) * w, y = y0 + j * h + 0.018, c = 3 + ((i + j + seed) % 3); for (let k = 0; k < c; k++) { const r = 0.07, q = k < 3 ? [(k - 1) * 0.15, 0] : [(k - 3.5) * 0.15, 0.125]; M.ink(ink, SURF.cloth, 0.05); if (k % 2) M.col.multiplyScalar(0.86); K.sub(x + q[0] * 1.9, y + q[1], 0, 0, () => { const s = 10; for (let a = 0; a < s; a++) { const p = a / s * 6.2832, o = (a + 1) / s * 6.2832; K.Q([Math.cos(p) * r * 1.6, r + Math.sin(p) * r, 0.02], [Math.cos(o) * r * 1.6, r + Math.sin(o) * r, 0.02], [Math.cos(o) * r * 1.6, r + Math.sin(o) * r, deep - 0.05], [Math.cos(p) * r * 1.6, r + Math.sin(p) * r, deep - 0.05], [Math.cos(p), Math.sin(p), 0]); K.T([0, r, deep - 0.05], [Math.cos(p) * r * 1.6, r + Math.sin(p) * r, deep - 0.05], [Math.cos(o) * r * 1.6, r + Math.sin(o) * r, deep - 0.05], [0, 0, 1]); } }); } }
  K.solid(u0, u1, 0, y0 + rows * h, 0, deep + 0.05); K.dark(u0, u1, 0, y0 + rows * h, 0, deep * 0.8); return K;
}
/* a figure of wicker and linen that a gown is made on */
function form(K, x, z, ink, yaw = 0) { K.sub(x, 0, z, yaw, () => { const { M } = K; K.ink(A.walnut, SURF.wood, 0.04); K.beam([0, 0, 0], [0, 1.0, 0], 0.04, 0.04); for (const a of [0, 2.09, 4.19]) K.beam([0, 0.2, 0], [Math.cos(a) * 0.26, 0.01, Math.sin(a) * 0.26], 0.03, 0.03); M.ink(C.sail, SURF.cloth, 0.02).drum(0, 1.42, 0, 0.17, 0.05, 0.1, 12, false).drum(0, 1.52, 0, 0.045, 0.04, 0.07, 9); M.ink(ink, SURF.cloth, 0.03).drum(0, 1.04, 0, 0.125, 0.18, 0.24, 14, false).drum(0, 1.28, 0, 0.18, 0.17, 0.14, 14, false); const n = 26; for (let i = 0; i < n; i++) { const p = i / n * 6.2832, o = (i + 1) / n * 6.2832, q = (a, i) => 0.4 + 0.035 * (i % 2 ? 1 : -1), y = 0.18; M.ink(ink, SURF.cloth, 0); M.col.multiplyScalar(i % 2 ? 0.82 : 1.02); K.Q([Math.cos(p) * 0.125, 1.05, Math.sin(p) * 0.125], [Math.cos(o) * 0.125, 1.05, Math.sin(o) * 0.125], [Math.cos(o) * q(o, i + 1), y, Math.sin(o) * q(o, i + 1)], [Math.cos(p) * q(p, i), y, Math.sin(p) * q(p, i)], [Math.cos(p), 0.25, Math.sin(p)]); } K.round(0, 0, 0.26, 0, 1.55); }); }
const sheers = (K, x, y, z, a, wide = 0.5) => K.sub(x, y, z, a, () => { K.M.ink(W.steel, SURF.plain, 0.03); for (const s of [-1, 1]) { K.beam([0, 0.01, 0], [s * 0.13 * wide, 0.012, 0.19], 0.018, 0.006); K.M.ink(W.iron2, SURF.plain, 0.02); K.bend(Array.from({ length: 8 }, (_, i) => { const p = i / 7 * 6.2832; return [-s * 0.13 * wide + Math.cos(p) * 0.032, 0.012, -0.13 + Math.sin(p) * 0.045]; }), 0.01, 0.01); K.beam([0, 0.01, 0], [-s * 0.11 * wide, 0.012, -0.09], 0.012, 0.008); K.M.ink(W.steel, SURF.plain, 0.03); } });

function shop(K) {
  const { M } = K; parquet(K, -hx, hx, -hz, G0, 0.002, [0xa08258, 0x93754c, 0xad8f64]); K.face('F_', hx, G0, () => { K.leafDoor(K.openings.find((o) => o.door), { ink: 0x3f5c66 }); });
  K.face('L', hx, hz, () => bolts(K, -1.7, 6.0, 0.72, 6, 1)); K.face('B', hx, hz, () => { const O = K.openings.filter((o) => o.side === 'B' && !o.k).sort((a, b) => a.u - b.u), e = [-5.35, ...O.flatMap((o) => [o.u - o.w / 2 - 0.12, o.u + o.w / 2 + 0.12]), SA - 0.1]; for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > 0.7) bolts(K, e[i], e[i + 1], 0.72, 6, 3 + i, 0.36); for (const o of O) if (o.u < SA) { K.ink(A.walnut, SURF.wood, 0.04); K.b(o.u - o.w / 2 - 0.12, o.u + o.w / 2 + 0.12, 0, 0.78, 0, 0.4); K.solid(o.u - o.w / 2 - 0.12, o.u + o.w / 2 + 0.12, 0, 0.78, 0, 0.4); } });
  /* the cutting table under the light: a length of saffron half cut on it, the shears still open in the cut, a chalk line on before them */
  K.ink(A.walnut, SURF.wood, 0.05); K.b(-2.3, 1.9, 0.82, 0.9, -1.35, -0.15); for (const x of [-2.15, -0.2, 1.75]) for (const z of [-1.22, -0.28]) K.b(x - 0.05, x + 0.05, 0, 0.82, z - 0.05, z + 0.05); K.b(-2.2, 1.8, 0.2, 0.24, -1.25, -0.25); for (let i = 0; i < 11; i++) bolt(K, -1.9 + i * 0.36, 0.24, -0.75, DYES[(i * 3) % 10], 0.16, 0.1); K.top(-2.3, 1.9, 0.9, -1.35, -0.15); K.dark(-2.3, 1.9, 0.2, 0.88, -1.3, -0.2);
  M.ink(A.saffron, SURF.cloth, 0.02); for (const [a, b, c, d] of [[-1.5, 0.35, -1.36, -0.76], [-1.5, 1.2, -0.74, -0.14]]) K.b(a, b, 0.9, 0.908, c, d, 1); K.b(0.35, 1.2, 0.9, 0.908, -1.36, -0.75, 1); for (const [a, b, z, s] of [[-1.5, 1.2, -0.14, 1], [-1.5, 1.2, -1.36, -1]]) K.sheet([a, 0.905, z], [b - a, 0, 0], [0, -0.42, s * 0.05], [0, 0, s], 0.6); bolt(K, 1.32, 0.9, -0.75, A.saffron, 0.6, 0.1); M.ink(W.dark, SURF.plain, 0); K.b(-1.5, 0.3, 0.908, 0.91, -0.762, -0.738, 1); M.ink(C.salt, SURF.plain, 0); K.b(0.35, 1.18, 0.908, 0.911, -0.753, -0.747, 1); sheers(K, 0.24, 0.908, -0.75, Math.PI / 2, 0.8); M.ink(0xe3dccb, SURF.plain, 0).box(0.9, 0.918, -0.5, 0.03, 0.01, 0.018, 0.5); K.ink(0xc9b48a, SURF.wood, 0.02); K.b(-1.4, -0.4, 0.908, 0.918, -0.36, -0.32, 1); K.mug(-1.9, 0.9, -1.1);
  /* what is let down through the well */
  for (const [x, z, w, y0, i, turn] of [[-2.0, -2.5, 1.1, 2.5, 0, 0.15], [-0.55, -3.0, 1.2, 3.1, 1, -0.1], [1.0, -2.6, 1.2, 2.4, 2, 0.12], [-2.2, 0.75, 1.0, 3.4, 4, -0.2], [1.7, 0.9, 1.1, 2.9, 7, 0.2], [-0.2, 1.3, 1.1, 3.6, 8, 0.02]]) { const c = Math.cos(turn) * w / 2, s = Math.sin(turn) * w / 2; fall(K, [x - c, z - s], [x + c, z + s], F2 - 0.42, y0, DYES[i], i + 1, A.gilt); K.ink(A.walnut, SURF.wood, 0.04); K.beam([x - c * 1.12, F2 - 0.4, z - s * 1.12], [x + c * 1.12, F2 - 0.4, z + s * 1.12], 0.05, 0.05); }
  /* bolts stood in stands, a chair to wait in, the glass one is shown oneself in */
  for (const [x, z, k] of [[2.9, 2.6, 0], [-3.3, -4.5, 4]]) { K.ink(A.walnut, SURF.wood, 0.05); K.b(x - 0.45, x + 0.45, 0, 0.24, z - 0.24, z + 0.24, 0.85); for (let i = 0; i < 6; i++) bolt(K, x - 0.32 + (i % 3) * 0.32, 0.2, z - 0.1 + (i / 3 | 0) * 0.22, DYES[(i * 3 + k) % 10], 0.45 + 0.07 * roll(i, k), 0.08, true); K.solid(x - 0.45, x + 0.45, 0, 1.2, z - 0.24, z + 0.24); }
  K.rug(-3.6, 2.2, 1.1, 1.0, A.wine, A.gilt); seat(K, -4.4, 2.9, 1.9, A.saffron); K.sub(-2.1, 0, 3.2, Math.PI + 0.35, () => { K.ink(A.walnut, SURF.wood, 0.04); for (const s of [-1, 1]) { K.b(s * 0.46 - 0.03, s * 0.46 + 0.03, 0, 1.95, -0.03, 0.03); K.b(s * 0.46 - 0.04, s * 0.46 + 0.04, 0, 0.06, -0.28, 0.28); } K.sub(0, 1.08, 0, 0, () => glass(K, 0, 0, 0.36, 0.82)); K.solid(-0.5, 0.5, 0, 1.9, -0.08, 0.08); });
  form(K, 0.4, 2.55, A.indigo, 0.3); form(K, -0.75, 2.75, 0xc98a72, -0.4);
  K.tread(SA, hx, 1.1, -3.9, 0, F1, 25, { tiled: false, ink: 0x9a7b52, riser: C.tile, string: A.walnut }); K.rail([SA, 0, 1.05], [SA, F1, -3.85], { ink: C.tile, cap: A.walnut, ends: 1 }); for (const [x, z] of [[3.5, 2.2], [-3.6, 0.6], [3.5, -2.6]]) { K.lantern(x, F1 - 1.2, z, 0.9, 1.1); K.lamp(x, F1 - 1.2, z, 1.2, 7); } K.lamp(0, 3.0, -0.8, 0.9, 7, false);
}
function gallery(K) {
  const { M } = K, { x0, x1, z0, z1 } = WELL, o = { ink: C.tile, cap: A.walnut }; K.storey(F1, [[SB, SA, z1, hz], [SB, SA, -hz, z0], [SB, x0, z0, z1], [x1, SA, z0, z1], [SA, hx, 0.0, hz], [SA, hx, -hz, -3.9], [-hx, SB, -hz, hz]], { along: 'z', paint: C.tile, beams: A.cream, inks: [0xa08258, 0x93754c, 0xad8f64] });
  K.rail([x0, F1, z0], [x1, F1, z0], { ...o, ends: 3 }); K.rail([x0, F1, z1], [x1, F1, z1], { ...o, ends: 3 }); K.rail([x0, F1, z0], [x0, F1, z1], { ...o, ends: 0 }); K.rail([x1, F1, z0], [x1, F1, z1], { ...o, ends: 0 }); K.rail([SA, F1, 0], [SA, F1, -3.85], { ...o, ends: 3 }); K.rail([hx - 0.05, F1, 0], [SA, F1, 0], { ...o, ends: 0 });
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { K.ink(A.cream, SURF.plain, 0.02); K.b(x - 0.09, x + 0.09, 0, F1 - 0.3, z - 0.09, z + 0.09, 0.9); K.b(x - 0.13, x + 0.13, F1 - 0.5, F1 - 0.3, z - 0.13, z + 0.13, 1); K.b(x - 0.13, x + 0.13, 0, 0.2, z - 0.13, z + 0.13, 1); K.solid(x - 0.1, x + 0.1, 0, F1, z - 0.1, z + 0.1); }
  K.tread(-hx, SB, 2.6, -2.2, F1, F2, 23, { tiled: false, ink: 0x9a7b52, riser: C.tile, string: A.walnut }); K.rail([SB, F1, 2.55], [SB, F2, -2.15], { ...o, ends: 1 });
  K.sub(0, F1, 0, 0, () => {
    /* the sewing tables before the great windows, what is being made on them, stools drawn up */
    for (const [x, ink] of [[-2.2, 0x3f7f86], [0.7, A.madder]]) { K.table(x, 5.55, 1.05, 0.42, 0.76, { trestle: false }); K.M.ink(ink, SURF.cloth, 0.02); K.heap(x, 0.76, 5.55, 0.62, 0.3, 0.1, ink, x * 7); K.sheet([x - 0.4, 0.8, 5.13], [0.8, 0, 0], [0, -0.55, -0.12], [0, 0.2, -1], 0.6); seat(K, x, 4.75, 0, A.dove); for (let i = 0; i < 4; i++) K.M.ink(DYES[(i * 3 + 1) % 10], SURF.cloth, 0.04).drum(x + 0.74 + (i % 2) * 0.12, 0.76, 5.45 + (i >> 1) * 0.13, 0.03, 0.03, 0.09, 8); sheers(K, x - 0.75, 0.765, 5.5, 0.7, 0.4); K.candle(x + 0.95, 0.76, 5.75, 0.12); }
    form(K, 2.7, 5.0, C.tile, 0.2); form(K, 3.6, 5.3, A.saffron, -0.3); K.face('R', hx, hz, () => bolts(K, 0.9, 5.4, 0.5, 5, 6, 0.36)); K.face('B', hx, hz, () => { cornice(K, -hx, hx, F2 - F1 - 0.13, C.tile, null); }); round(K, -0.2, -5.1, 0.5, 0.75, null); K.open(-0.2, 0.755, -5.1, 0.4); seat(K, -1.05, -5.1, Math.PI / 2, A.wine); K.rug(3.4, -5.0, 0.7, 0.9, A.indigo, A.gilt); form(K, 3.4, -5.6, 0x8a2f3c, 0);
    for (const [x, z] of [[-0.6, 4.2], [3.5, 0.2], [-3.6, 0.2], [0.6, -5.0]]) { K.lantern(x, 2.55, z, 0.9, 1); K.lamp(x, 2.5, z, 1.0, 6.5); }
  });
}
function drying(K) {
  const top = F3 - 0.13; K.storey(F2, [[SB, hx, -hz, hz], [-hx, SB, 1.3, hz], [-hx, SB, -hz, -2.2]], { along: 'x', inks: [0x97845f, 0x877552, 0xa3906b] }); K.ceiling(-hx, hx, -hz, hz, top, { paint: C.lime, beams: W.oak3 }); K.solid(-hx, hx, top, top + 0.4, -hz, hz); K.rail([SB, F2, 1.3], [SB, F2, -2.15], { ends: 3 }); K.rail([-hx + 0.05, F2, 1.3], [SB, F2, 1.3], { ends: 0 });
  K.sub(0, F2, 0, 0, () => {
    const { M } = K, h = top - F2;
    /* the lines, and what hangs on them to the boards: no two rows run quite one way, and each has a gap somewhere */
    const L = [[-3.4, 5.0, 4.9, 0.05], [-3.9, 5.2, 3.3, -0.06], [-3.2, 5.6, 1.8, 0.07], [-3.7, 5.3, 0.35, -0.04], [-3.3, 5.6, -1.15, 0.06], [-3.8, 5.2, -2.6, -0.05], [-4.9, 5.6, -4.15, 0.03]]; L.forEach(([a, b, z, t], r) => {
      M.ink(C.rope, SURF.plain, 0); K.beam([a - 0.4, h - 0.36, z - 0.4 * t], [b + 0.3, h - 0.36, z + (b - a + 0.3) * t], 0.02, 0.02); let x = a, i = 0; while (x < b - 0.5) { const w = 1.0 + 0.75 * roll(r, i, 9), e = Math.min(b, x + w), gap = i === (r * 3 + 1) % 5; if (!gap) fall(K, [x, z + (x - a) * t], [e, z + (e - a) * t], h - 0.35, 0.05 + 0.5 * roll(i, r, 4) * (r % 2), DYES[(r * 3 + i * 2 + (r > 3 ? 1 : 0)) % 9], r * 5 + i); x = e + 0.1; i++; }
    });
    for (let i = 0; i < 26; i++) { const x = -3.4 + 8.6 * roll(i, 31), z = -4.6 + 9.4 * roll(i, 33), r = 0.05 + 0.09 * roll(i, 35); M.ink([0x5a4a34, DYES[i % 9]][i % 2], SURF.plain, 0); M.col.multiplyScalar(0.8); M.drum(x, 0.002, z, r, r, 0.003, 9); }
    /* the vats by the window, and the paddles */
    for (const [x, z, ink] of [[-3.3, 5.75, A.indigo], [-2.1, 5.85, A.madder], [-0.9, 5.8, A.saffron]]) { K.bucket(x, 0, z, 0.46, 0.7); M.ink(ink, SURF.plain, 0.03).drum(x, 0.58, z, 0.42, 0.42, 0.02, 14); K.round(x, z, 0.46, 0, 0.75); K.oar([x + 0.2, 0.3, z - 0.1], [x + 0.45, 1.75, z - 0.35], false); } K.kist(1.1, 5.9, 0.6, 0.28, 0.5, C.sage);
    for (const [x, z] of [[-4.6, 3.6], [2.4, 5.4], [0.8, 1.1], [-1.4, -1.9], [3.4, -3.4], [-3.9, -5.3]]) { K.lantern(x, h - 0.85, z, 0.6, 0.9); K.lamp(x, h - 0.85, z, 0.8, 5.5); }
  });
}

let tick = null;
export const DRAPER = rowOf(H, {
  id: 'coast-draper', name: 'The Draper’s', within: 'Within the draper’s on the Avenue', y: H.F, stand: [1.75, 2.9, 0.2], leave: [4.94, 3.2], light: LIGHT,
  roof: () => F3 - 0.13, step: 'step_wood', plan: [planOf(H, -hx, -hz, hx, G0)],
  *build(g, zone) {
    const K = new Port(zone, H, 3736, 'sun'); K.paint = 0x6c8590; K.sash = 0xb9b09a;
    K.shell({ hx, hz, front0: G0, top: F3, ink: (side, k) => [k === 0 ? A.cream : k === 1 ? 0xd9c8ae : C.lime, SURF.plaster], out: (side) => ({ out: side === 'F_' ? 27 : 16, low: 0 }), mode: (side, o, i) => (o.shop ? 'glass' : ['open', 'open', 'half', 'open', 'low'][(i + o.k) % 5]) }); yield;
    shop(K); yield; gallery(K); yield; drying(K); yield; shelter({ id: 'coast-draper', zone: 'coast-draper', kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: H.E, rise: 0, floor: F2 });
    const [bx, bz] = spot(H, 4.6, -5.85), out = K.close(g, 'coast-draper', { sky: 2.4 }); yield; tick = out.tick;
    return { ...out, chests: [{ id: 'coast-draper:drying', x: bx, z: bz, yaw: H.yaw - Math.PI / 2 + Math.PI, y: F2, reach: 1 }] };
  },
  tick: (p, dt) => tick && tick(p, dt),
});
