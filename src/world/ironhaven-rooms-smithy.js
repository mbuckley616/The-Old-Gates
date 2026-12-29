/* Ironhaven: Wulfric’s Armory in the Hammers, inside (Session 3569). The row is `ironhaven-rooms.js`'s; the house is
   `ironhaven-hammers-works.js`'s (`armory`), and this keeps to it: the frame is that house's own (the middle of its front at
   the origin, x east, z south), with the floor of its forge at 0. Its open front is still in the street, three small
   forges a passer-by walks into; this is the hall shut behind them, x -14.9 to 14.9 and z -21 to -6.9, the house's
   whole height, lit by the windows its sides and its back have.
     the master forge    in the middle of the back wall: a bed of coals 4.4 m wide under an iron hood, two bellows, the
                         quench before it to the east, the great anvil before it
     the walls           what is made here: blades, axes, spears, shields, three harnesses on their stands
     the floor           benches, a grindstone, iron in bars, a coal bunker, a crane over the anvil
   The street had no door to it: one is drawn in the east end of the open forge (`outside`).
   Nobody is in it and nothing is sold. Every number is a first guess but the house's own */
import { Mesher, SURF } from './kit.js';
import { Kit, W } from './ironhaven-rooms-kit.js';

const H = { x: 14.9, z0: -21, z1: -6.9, top: 13.4, arch: [-9, -3, 3, 9], spring: 6.4 }, ZM = (H.z0 + H.z1) / 2, R = (H.z1 - H.z0) / 2;
const span = (c, hw, y0, y1) => [c - hw, c + hw, y0, y1];
const SIDE = [-11, -14.7].flatMap((z) => [span(z, 0.5, 1.75, 4.35), span(z, 0.7, 8.25, 12.35)]).concat([span(-18.5, 0.7, 8.25, 12.35)]);
const BACK = [-12, -8, -4, 4, 8, 12].map((x) => span(x, 0.7, 8.25, 12.35));
const STONE = 0x5a5c61, STONE2 = 0x4c4e54, TRIM = 0x74757a, IRON = W.iron, STEEL = W.steel;

function* build(g, zone) {
  const K = new Kit(zone, 3570), { M } = K;
  K.lit([{ x: 0, y: 1.6, z: -18.8, r: 7 }, { x: 0, y: 5, z: -17, r: 4 }, { x: -11.5, y: 2.8, z: -13.5, r: 2.6 }, { x: 11.5, y: 2.8, z: -13.5, r: 2.6 }, { x: -6, y: 5, z: -13.6, r: 4.4 }, { x: 6, y: 5, z: -13.6, r: 4.4 }, { x: -6, y: 3, z: -8.2, r: 2.6 }, { x: 5, y: 3, z: -8.2, r: 2.6 }, { x: 12.9, y: 2.6, z: -8, r: 2.2 }], 0.5);
  shell(K); yield; forge(K); yield; arms(K); yield; floor(K); yield; solids(K);
  return K.done(g, 'iron-smithy');
}

function shell(K0) {
  K0.shellOf((K) => {
    const { M } = K; M.ink(STONE, SURF.stone, 0);
    K.wall(-H.x, H.x, 0, H.top, H.z0, 1, BACK, 0.8, 1.3); K.wall(-H.x, H.x, 0, H.top, H.z1, -1, [], 0.5, 1.3);
    K.at(H.x, 0, 0, -Math.PI / 2); K.wall(H.z0, H.z1, 0, H.top, 0, 1, SIDE, 0.8, 1.3);
    K.at(-H.x, 0, 0, Math.PI / 2); K.wall(-H.z1, -H.z0, 0, H.top, 0, 1, SIDE.map((h) => [-h[1], -h[0], h[2], h[3]]), 0.8, 1.3); K.at(0, 0, 0);
    K.ink(W.board2, SURF.wood, 0); K.sheet([-H.x, H.top, H.z0], [2 * H.x, 0, 0], [0, 0, H.z1 - H.z0], [0, -1, 0], 1.5);
  });
  const K = K0, { M } = K; for (const w of BACK) K.window(w, H.z0, 1, { th: 0.8 }); K.at(H.x, 0, 0, -Math.PI / 2); for (const w of SIDE) K.window(w, 0, 1, { th: 0.8 }); K.at(-H.x, 0, 0, Math.PI / 2); for (const w of SIDE) K.window([-w[1], -w[0], w[2], w[3]], 0, 1, { th: 0.8 }); K.at(0, 0, 0);
  /* the floor: great flags, black toward the fire, and a gutter of iron grating across it */
  { const n = 20, m = 10; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x0 = -H.x + 2 * H.x * i / n, x1 = -H.x + 2 * H.x * (i + 1) / n, z0 = H.z0 + (H.z1 - H.z0) * j / m, z1 = H.z0 + (H.z1 - H.z0) * (j + 1) / m, d = Math.hypot((x0 + x1) / 2, (z0 + z1) / 2 + 19.5), k = 0.5 + 0.5 * Math.min(1, d / 8); M.ink(0x5b5a58, SURF.slab, 0.1); M.col.multiplyScalar(k); K.Q([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 1, 0]); } }
  /* four round arches of stone from wall to wall, and the timbers they carry */
  for (const x of H.arch) {
    const n = 18, hw = 0.42, r0 = R - 0.75, P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    for (const e of [-1, 1]) { const z = e > 0 ? H.z1 : H.z0; M.ink(STONE2, SURF.stone, 0); for (const [zz, d] of [[z - e * 0.75, -e]]) K.sheet([x - hw, 0, zz], [2 * hw, 0, 0], [0, H.spring, 0], [0, 0, d], 0.9); for (const s of [-1, 1]) K.sheet([x + s * hw, 0, z], [0, 0, -e * 0.75], [0, H.spring, 0], [s, 0, 0], 0.9);
      M.ink(TRIM, SURF.slab, 0.04); K.b(x - hw - 0.1, x + hw + 0.1, 0, 0.5, z - e * 0.86, z); K.b(x - hw - 0.12, x + hw + 0.12, H.spring - 0.28, H.spring, z - e * 0.9, z); K.solid(x - hw - 0.1, x + hw + 0.1, 0, H.spring, Math.min(z, z - e * 0.86), Math.max(z, z - e * 0.86)); }
    for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, p = P(a, r0), q = P(b, r0), y = (v) => Math.min(H.top, H.spring + v), mid = (a + b) / 2;
      M.ink(i % 2 ? TRIM : 0x65666b, SURF.plain, 0.05); K.Q([x - hw, y(p[1]), ZM + p[0]], [x + hw, y(p[1]), ZM + p[0]], [x + hw, y(q[1]), ZM + q[0]], [x - hw, y(q[1]), ZM + q[0]], [0, -Math.sin(mid), -Math.cos(mid)]);
      const p1 = P(a, r0 + 0.55), q1 = P(b, r0 + 0.55); for (const s of [-1, 1]) { K.Q([x + s * (hw + 0.03), y(p[1]), ZM + p[0]], [x + s * (hw + 0.03), y(q[1]), ZM + q[0]], [x + s * (hw + 0.03), y(q1[1]), ZM + q1[0]], [x + s * (hw + 0.03), y(p1[1]), ZM + p1[0]], [s, 0, 0]); }
      M.ink(STONE2, SURF.stone, 0); for (const s of [-1, 1]) K.Q([x + s * hw, y(p[1]), ZM + p[0]], [x + s * hw, y(q[1]), ZM + q[0]], [x + s * hw, H.top, ZM + q[0]], [x + s * hw, H.top, ZM + p[0]], [s, 0, 0]); }
    for (const e of [-1, 1]) for (const s of [-1, 1]) K.sheet([x + s * hw, H.spring, ZM + e * r0], [0, 0, e * 0.75], [0, H.top - H.spring, 0], [s, 0, 0], 1.3);
  }
  K.ink(W.oak2, SURF.wood, 0.05); for (let z = H.z0 + 1.2; z < H.z1; z += 1.68) K.beam([-H.x, H.top - 0.2, z], [H.x, H.top - 0.2, z], 0.3, 0.38);
  /* the way in, at the south side's east end */
  K.at(12.6, 0, H.z1, Math.PI); for (let i = 0; i < 5; i++) { K.ink(i % 2 ? W.oak2 : W.oak, SURF.wood, 0.1); K.b(-0.7 + i * 0.28 + 0.003, -0.42 + i * 0.28 - 0.003, 0, 2.65, 0, 0.06); } M.ink(IRON, SURF.plain, 0.02); for (const y of [0.45, 1.35, 2.25]) K.b(-0.66, 0.6, y - 0.05, y + 0.05, 0.06, 0.08); M.box(0.5, 1.12, 0.1, 0.035, 0.13, 0.03); M.ink(TRIM, SURF.slab, 0.04); for (const e of [-1, 1]) K.b(e * 0.88 - 0.18, e * 0.88 + 0.18, 0, 2.7, 0, 0.2); K.b(-1.25, 1.25, 2.68, 3.05, 0, 0.26); K.solid(-1.06, 1.06, 0, 3, -0.1, 0.08); K.at(0, 0, 0);
}

/* the master forge, in the frame of the back wall */
function forge(K) {
  const { M } = K; K.at(0, 0, H.z0);
  const hw = 2.7, d = 2.3, y = 0.95; M.ink(W.brick, SURF.stone, 0); K.sheet([-hw, 0, d], [2 * hw, 0, 0], [0, y, 0], [0, 0, 1], 0.7); for (const e of [-1, 1]) K.sheet([e * hw, 0, 0], [0, 0, d], [0, y, 0], [e, 0, 0], 0.7); M.ink(TRIM, SURF.slab, 0.05); K.b(-hw - 0.08, hw + 0.08, y, y + 0.12, d - 0.32, d + 0.08); for (const e of [-1, 1]) K.b(e * (hw - 0.3), e * (hw + 0.08), y, y + 0.12, 0, d);
  M.ink(0x201612, SURF.stone, 0); K.sheet([-hw, y, 0.05], [2 * hw, 0, 0], [0, 2.4, 0], [0, 0, 1], 0.8); K.sheet([-hw + 0.2, y + 0.01, 0], [2 * hw - 0.4, 0, 0], [0, 0, d - 0.2], [0, 1, 0], 0.8);
  K.embers(-2.2, 2.2, d - 0.42, 0.25, y + 0.05, y + 0.38, 1.35); for (const x of [-1.15, 0.1, 1.2]) K.lick(x, y + 0.2, 0.95, 1.05, 0.85);
  K.fires.push({ x: 0, y: y + 0.55, z: H.z0 + 1.0, r: 1.5, forge: true }); K.glows.push({ x: 0, y: 2.2, z: H.z0 + 4.4, r: 3.2, reach: 34, color: [1.0, 0.46, 0.16] });
  /* arched mouths in its front where the ash is raked out, red within */
  for (const x of [-1.6, 0, 1.6]) { M.ink(0x120b08, SURF.plain, 0); K.b(x - 0.34, x + 0.34, 0.08, 0.6, d + 0.003, d + 0.012, 1); M.ink(TRIM, SURF.slab, 0.05); K.b(x - 0.46, x + 0.46, 0.6, 0.74, d, d + 0.05); K.embers(x - 0.31, x + 0.31, d + 0.03, d + 0.014, 0.05, 0.4, 1.0); M.ink(IRON, SURF.plain, 0); for (let i = 0; i < 5; i++) K.b(x - 0.27 + i * 0.13, x - 0.245 + i * 0.13, 0.08, 0.6, d + 0.02, d + 0.035); }
  /* the hood: iron plate, riveted at its bands, drawn up to a flue that goes out through the roof */
  const y0 = 3.1, y1 = 6.4, a = [3.0, 2.5], b = [0.95, 1.25]; M.ink(W.iron2, SURF.plain, 0.05); const S = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y0 + (y1 - y0) * t];
  for (let i = 0; i < 4; i++) { const p = S(i / 4), q = S((i + 1) / 4); for (let k = 0; k < 6; k++) { const u = (w, j) => -w + 2 * w * j / 6; K.Q([u(p[0], k), p[2], p[1]], [u(p[0], k + 1), p[2], p[1]], [u(q[0], k + 1), q[2], q[1]], [u(q[0], k), q[2], q[1]], [0, 0.3, 1]); } for (const e of [-1, 1]) K.Q([e * p[0], p[2], 0], [e * p[0], p[2], p[1]], [e * q[0], q[2], q[1]], [e * q[0], q[2], 0], [e, 0.3, 0]); }
  M.ink(0x241a14, SURF.plain, 0); K.Q([-a[0], y0, a[1]], [a[0], y0, a[1]], [b[0], y1, b[1]], [-b[0], y1, b[1]], [0, -0.3, -1], 0.8, 0.8, 0.35, 0.35); for (const e of [-1, 1]) K.Q([e * a[0], y0, 0], [e * a[0], y0, a[1]], [e * b[0], y1, b[1]], [e * b[0], y1, 0], [-e, -0.3, 0], 0.8, 0.8, 0.35, 0.35);   /* the plate from beneath: one looked up through it at the roof (Session 3670) */
  K.Q([-a[0], y0 + 0.01, 0], [a[0], y0 + 0.01, 0], [b[0], y0 + 1.6, 0.7], [-b[0], y0 + 1.6, 0.7], [0, -1, 0.3]);
  M.ink(IRON, SURF.plain, 0.03); K.b(-a[0] - 0.06, a[0] + 0.06, y0 - 0.22, y0 + 0.02, a[1] - 0.06, a[1] + 0.07); for (const e of [-1, 1]) K.b(e * a[0] - 0.06, e * a[0] + 0.06, y0 - 0.22, y0 + 0.02, 0, a[1] + 0.07); { const q = S(0.5); K.b(-q[0] - 0.03, q[0] + 0.03, q[2] - 0.08, q[2] + 0.08, q[1] - 0.05, q[1] + 0.05); } M.ink(W.gold, SURF.plain, 0.03); for (let i = 0; i <= 14; i++) M.box(-a[0] + 0.1 + (2 * a[0] - 0.2) * i / 14, y0 - 0.1, a[1] + 0.08, 0.035, 0.035, 0.02, 0.785);
  M.ink(W.iron2, SURF.plain, 0.04); K.b(-b[0], b[0], y1, H.top, 0, b[1]); M.ink(IRON, SURF.plain, 0.02); for (const q of [6.5, 8.6, 10.7, 12.8]) K.b(-b[0] - 0.05, b[0] + 0.05, q - 0.09, q + 0.09, 0, b[1] + 0.05);
  for (const e of [-1, 1]) { K.beam([e * 2.6, y0, 2.35], [e * 3.4, H.top - 0.4, 2.6], 0.05, 0.05); }
  /* the smith's sign over it, in iron: an anvil and a hammer raised */
  K.solid(-hw, hw, 0, y + 0.1, 0, d); K.top(-hw, hw, y + 0.12, 0, d); K.solid(-a[0], a[0], y0 - 0.2, y1, 0, a[1] - 0.2); K.solid(-b[0], b[0], y1, H.top, 0, b[1]);
  /* a bellows either side, as long as a man, its nozzle into the coals, its beam overhead */
  for (const e of [-1, 1]) {
    K.at(e * 4.35, 0, H.z0 + 1.3, e > 0 ? 0 : Math.PI); const x0 = -1.35, x1 = 0.95;
    K.ink(W.oak, SURF.wood, 0.06); for (const z of [-0.55, 0.55]) for (const x of [-0.5, 0.75]) K.b(x - 0.07, x + 0.07, 0, 0.72, z - 0.07, z + 0.07); K.b(-0.65, 0.95, 0.66, 0.76, -0.62, 0.62);
    const L = (y2, s, t) => { const w = [0.12, 0.36, 0.58, 0.62, 0.5]; for (let i = 0; i < 4; i++) { const p = x0 + 0.35 + (x1 - x0 - 0.35) * i / 4, q = x0 + 0.35 + (x1 - x0 - 0.35) * (i + 1) / 4, ya = y2 + t * i / 4, yb = y2 + t * (i + 1) / 4; K.Q([p, ya, -w[i]], [q, yb, -w[i + 1]], [q, yb, w[i + 1]], [p, ya, w[i]], [0, s, 0]); if (s > 0) for (const f of [-1, 1]) { const n = 5; for (let k = 0; k < n; k++) { const m = (v) => 1 - 0.13 * (v % 2), lo = (g, v) => 0.76 + (g - 0.76) * v / n; M.ink(k % 2 ? W.leather : 0x3a2216, SURF.cloth, 0.04); K.Q([p, lo(ya, k), f * w[i] * m(k)], [q, lo(yb, k), f * w[i + 1] * m(k)], [q, lo(yb, k + 1), f * w[i + 1] * m(k + 1)], [p, lo(ya, k + 1), f * w[i] * m(k + 1)], [0, 0, f]); } K.ink(W.oak3, SURF.wood, 0.05); } } };
    K.ink(W.oak3, SURF.wood, 0.05); L(0.96, 1, 0.55); M.ink(W.leather, SURF.cloth, 0.04); K.Q([x1, 0.76, -0.5], [x1, 0.76, 0.5], [x1, 1.51, 0.5], [x1, 1.51, -0.5], [1, 0, 0]); M.ink(IRON, SURF.plain, 0.02); K.beam([x0 + 0.4, 0.88, 0], [x0 - 0.45, 1.02, 0], 0.13, 0.13); K.ink(W.oak, SURF.wood, 0.05); K.beam([0.8, 1.45, 0], [1.25, 2.6, 0], 0.07, 0.07); K.beam([1.45, 2.7, 0], [-0.6, 2.35, 0], 0.1, 0.12); K.b(-0.12, 0.04, 0, 2.45, -0.8, -0.66); K.beam([-0.04, 2.4, -0.75], [-0.04, 2.4, 0.1], 0.1, 0.1);
    K.top(-1.0, x1 + 0.05, 1.0, -0.64, 0.64); K.solid(-0.14, 0.06, 0, 2.5, -0.82, -0.64);
  }
  K.at(0, 0, 0);
  /* the quench: a stone trough bound in iron, black water, tongs over its lip; and one of oil beside it */
  K.at(4.3, 0, -16.4, Math.PI / 2); M.ink(STONE2, SURF.stone, 0.05); for (const e of [-1, 1]) { K.b(-1.4, 1.4, 0, 0.78, e * 0.5 - 0.1, e * 0.5 + 0.1); K.b(e * 1.3 - 0.1, e * 1.3 + 0.1, 0, 0.78, -0.4, 0.4); } M.ink(IRON, SURF.plain, 0.02); for (const x of [-0.8, 0.8]) for (const e of [-1, 1]) K.b(x - 0.04, x + 0.04, 0, 0.79, e * 0.61 - 0.012, e * 0.61 + 0.012); M.ink(0x141c22, SURF.plain, 0); K.Q([-1.2, 0.64, -0.4], [1.2, 0.64, -0.4], [1.2, 0.64, 0.4], [-1.2, 0.64, 0.4], [0, 1, 0]); M.ink(0x4a2412, SURF.plain, 0); K.Q([-0.5, 0.643, -0.05], [0.7, 0.643, 0.02], [0.75, 0.643, 0.16], [-0.4, 0.643, 0.12], [0, 1, 0]);
  tongs(K, 0.3, 0.8, -0.2, 0.4); K.top(-1.4, 1.4, 0.78, -0.6, 0.6); K.at(0, 0, 0); K.barrel(4.4, -14.3, 0.36, 0.86); M.ink(0x1a1208, SURF.plain, 0).drum(4.4, 0.862, -14.3, 0.28, 0.28, 0.005, 12);
  /* the great anvil on its block, the hammers leant to it, the crane that swings the work from the fire */
  K.at(-0.2, 0, -16.2, 0); M.ink(W.board3, SURF.wood, 0.1).drum(0, 0, 0, 0.62, 0.56, 0.52, 12); M.ink(IRON, SURF.plain, 0.02).drum(0, 0.1, 0, 0.625, 0.62, 0.07, 12, false).drum(0, 0.38, 0, 0.595, 0.59, 0.07, 12, false); anvil(K, 0, 0.52, 0, 1.35); K.solid(-0.5, 0.5, 0, 0.52, -0.5, 0.5); K.top(-0.62, 0.62, 1.02, -0.24, 0.24); for (const [x, a] of [[0.72, 0.2], [0.86, 0.32]]) hammer(K, [x + 0.12, 0.05, 0.3], [x - 0.12, 0.95, 0.12], 0.1);
  K.at(-2.9, 0, -17.4); K.ink(W.oak, SURF.wood, 0.05); K.b(-0.14, 0.14, 0, 5.2, -0.14, 0.14); K.beam([0, 5.0, 0], [2.9, 5.0, 1.1], 0.2, 0.24); K.beam([0, 3.4, 0], [1.6, 4.9, 0.6], 0.14, 0.16); M.ink(IRON, SURF.plain, 0.02); K.b(-0.17, 0.17, 0.5, 0.62, -0.17, 0.17); K.b(-0.17, 0.17, 3.2, 3.32, -0.17, 0.17); K.solid(-0.16, 0.16, 0, 5.2, -0.16, 0.16); chain(K, 2.7, 1.03, 5.0, 2.45); K.beam([2.7, 2.45, 1.03], [2.7, 2.2, 1.03], 0.03, 0.03); K.bend([[2.7, 2.2, 1.03], [2.8, 2.08, 1.03], [2.72, 1.98, 1.03], [2.62, 2.05, 1.03]], 0.035, 0.035); K.at(0, 0, 0);
}
const chain = (K, x, z, y1, y0) => { const n = Math.round((y1 - y0) / 0.11); K.M.ink(IRON, SURF.plain, 0.04); for (let i = 0; i < n; i++) { const y = y1 - (i + 0.5) * (y1 - y0) / n; if (i % 2) K.M.box(x, y, z, 0.032, 0.065, 0.01); else K.M.box(x, y, z, 0.01, 0.065, 0.032); } };
/* an anvil by the middle of its foot, its horn to -x; `s` its size, its face at 0.37 s over its foot */
function anvil(K, x, y, z, s) { const { M } = K; M.ink(0x3a3d43, SURF.plain, 0.05); const b = (a, c, d, e, f) => K.b(x + a * s, x + c * s, y + d * s, y + e * s, z - f * s, z + f * s); b(-0.28, 0.28, 0, 0.08, 0.17); b(-0.17, 0.17, 0.08, 0.2, 0.1); b(-0.3, 0.44, 0.2, 0.36, 0.13); M.ink(0x7d828a, SURF.plain, 0.03); b(-0.3, 0.44, 0.355, 0.37, 0.125); M.ink(0x3a3d43, SURF.plain, 0.05); const P = (u, v, w) => [x + u * s, y + v * s, z + w * s], t = P(-0.72, 0.33, 0); K.T(P(-0.3, 0.36, -0.12), P(-0.3, 0.36, 0.12), t, [0, 1, 0]); for (const e of [-1, 1]) K.T(P(-0.3, 0.36, e * 0.12), P(-0.3, 0.2, e * 0.05), t, [0, 0, e]); K.T(P(-0.3, 0.2, 0.05), P(-0.3, 0.2, -0.05), t, [0, -1, 0]); }
function hammer(K, a, b, r) { K.ink(W.board3, SURF.wood, 0.05).beam(a, b, 0.035, 0.035); const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, u = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d, 0]; K.M.ink(W.iron2, SURF.plain, 0.05); K.beam([b[0] - u[0] * r * 1.5, b[1] - u[1] * r * 1.5, b[2]], [b[0] + u[0] * r * 1.5, b[1] + u[1] * r * 1.5, b[2]], r, r); }
function tongs(K, x, y, z, l) { K.M.ink(IRON, SURF.plain, 0.03); for (const e of [-1, 1]) { K.beam([x + e * 0.05, y, z - l], [x - e * 0.02, y + 0.015, z + 0.1], 0.018, 0.018); K.beam([x - e * 0.02, y + 0.015, z + 0.1], [x + e * 0.02, y, z + 0.32], 0.018, 0.018); } }

/* what is made. Each in the frame, its foot at (x, y, z); the way it leans is from its foot to its head */
function sword(K, x, y, z, l = 0.95, lean = -0.1, up = true) {   /* hung or stood point down against a wall at -z: the hilt over */
  const { M } = K, s = up ? 1 : -1, zt = z + lean; M.ink(STEEL, SURF.plain, 0.05); const w = 0.028, y1 = y + s * l; const P = (u, v) => [x + u, y + s * v, z + lean * v / l + 0.012]; for (const e of [-1, 1]) K.Q(P(0, 0.09), P(e * w, 0.13), P(e * w * 1.1, l), P(0, l), [e * 0.6, 0, 1]); K.T(P(0, 0), P(-w, 0.13), P(w, 0.13), [0, 0, 1]);
  M.ink(W.brass, SURF.plain, 0.05).box(x, y1 + s * 0.02, zt, 0.1, 0.018, 0.022); M.ink(W.leather, SURF.plain, 0.05).box(x, y1 + s * 0.12, zt, 0.016, 0.085, 0.016); M.ink(W.brass, SURF.plain, 0.03).box(x, y1 + s * 0.225, zt, 0.028, 0.028, 0.024, 0.785);
}
function axe(K, x, y, z, l = 0.8) { K.ink(W.board3, SURF.wood, 0.05); K.b(x - 0.016, x + 0.016, y, y + l, z - 0.016, z + 0.016); K.M.ink(STEEL, SURF.plain, 0.05); for (const f of [0.012]) { K.Q([x + 0.02, y + l - 0.2, z + f], [x + 0.2, y + l - 0.27, z + f], [x + 0.2, y + l + 0.02, z + f], [x + 0.02, y + l - 0.05, z + f], [0, 0, 1]); } K.M.ink(W.iron2, SURF.plain, 0.04); K.b(x - 0.05, x + 0.03, y + l - 0.2, y + l - 0.05, z - 0.03, z + 0.03); }
function shield(K, x, y, z, r, inks) { const { M } = K, n = 18, P = (i, q, w) => [x + Math.cos(i / n * 6.2832) * r * q, y + Math.sin(i / n * 6.2832) * r * q, z + w]; for (let i = 0; i < n; i++) { M.ink(inks[(i / n * 4 | 0) % 2], SURF.wood, 0.03); K.Q(P(i, 0.24, 0.1), P(i, 0.9, 0.05), P(i + 1, 0.9, 0.05), P(i + 1, 0.24, 0.1), [0, 0, 1]); M.ink(W.iron2, SURF.plain, 0.03); K.Q(P(i, 0.9, 0.062), P(i, 1, 0.055), P(i + 1, 1, 0.055), P(i + 1, 0.9, 0.062), [0, 0, 1]); K.Q(P(i, 1, 0.055), P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, 1, 0.055), [Math.cos((i + 0.5) / n * 6.2832), Math.sin((i + 0.5) / n * 6.2832), 0]); M.ink(STEEL, SURF.plain, 0.03); K.T(P(i, 0.25, 0.1), P(i + 1, 0.25, 0.1), [x, y, z + 0.18], [0, 0, 1]); } }
/* a harness on its stand: a post, a breast of plate over mail, shoulders, a helm. Nobody in it */
function harness(K, x, z, yaw, cloth) {
  const q = K.o.slice(), at = K.w(x, z); K.at(at[0], 0, at[1], q[3] + yaw); const { M } = K; K.ink(W.oak, SURF.wood, 0.05); K.b(-0.3, 0.3, 0, 0.07, -0.3, 0.3); K.b(-0.04, 0.04, 0, 1.6, -0.04, 0.04); K.b(-0.24, 0.24, 1.36, 1.42, -0.03, 0.03);
  M.ink(0x55595f, SURF.plain, 0.12).drum(0, 0.62, 0, 0.27, 0.21, 0.36, 10, false); M.ink(cloth, SURF.cloth, 0.04); K.b(-0.13, 0.13, 0.5, 1.02, 0.2, 0.245); M.ink(STEEL, SURF.plain, 0.06).drum(0, 0.98, 0, 0.2, 0.27, 0.24, 10, false).drum(0, 1.22, 0, 0.27, 0.14, 0.2, 10, true); M.ink(W.leather, SURF.plain, 0.05).drum(0, 0.95, 0, 0.222, 0.222, 0.055, 10, false);
  for (const e of [-1, 1]) { M.ink(STEEL, SURF.plain, 0.05).drum(e * 0.3, 1.2, 0, 0.13, 0.115, 0.08, 8, false).drum(e * 0.3, 1.28, 0, 0.115, 0.02, 0.09, 8, false).drum(e * 0.32, 1.1, 0, 0.1, 0.12, 0.1, 8, false); M.ink(0x55595f, SURF.plain, 0.1).drum(e * 0.33, 0.86, 0, 0.065, 0.085, 0.26, 7, false); }
  M.ink(STEEL, SURF.plain, 0.05).drum(0, 1.52, 0, 0.12, 0.135, 0.17, 10, false).drum(0, 1.69, 0, 0.135, 0.015, 0.14, 10, false); M.ink(0x101112, SURF.plain, 0); K.b(-0.09, 0.09, 1.61, 1.635, 0.115, 0.14); K.b(-0.008, 0.008, 1.53, 1.62, 0.118, 0.138); M.ink(W.brass, SURF.plain, 0.03); K.b(-0.012, 0.012, 1.63, 1.82, 0.02, 0.13); K.solid(-0.34, 0.34, 0, 1.8, -0.28, 0.28); return K.at(...q);
}
function arms(K) {
  const { M } = K;
  /* a rack on a wall: two rails, `n` things on it */
  const rail = (x0, x1, ys) => { for (const y of ys) { K.ink(W.oak, SURF.wood, 0.05); K.b(x0, x1, y - 0.05, y + 0.05, 0, 0.08); M.ink(IRON, SURF.plain, 0.02); for (let x = x0 + 0.1; x < x1; x += 0.8) K.b(x - 0.03, x + 0.03, y - 0.07, y + 0.07, 0, 0.09); } };
  /* the west wall: blades in two rows, shields over them; the east: axes and spears; the south: shields, tools */
  K.at(-H.x, 0, 0, Math.PI / 2);
  for (const [a, b] of [[7.3, 10.3], [15.4, 18.4]]) { K.ink(W.oak2, SURF.wood, 0.06); K.b(a, b, 0.6, 3.0, 0, 0.03); rail(a, b, [0.72, 1.62, 2.72]); const n = 11; for (let i = 0; i < n; i++) { const x = a + 0.2 + (b - a - 0.4) * i / (n - 1); sword(K, x, 0.78, 0.17, 0.84 + 0.05 * (i % 3), -0.05); if (i % 2 === 0) sword(K, x + 0.08, 1.98 + 0.03 * (i % 3), 0.14, 0.58, -0.02); } K.solid(a, b, 0.5, 3.0, 0, 0.26); }
  [[8.8, W.crimson], [13, W.blue], [16.9, W.crimson]].forEach(([x, c]) => { for (const e of [-1, 0, 1]) shield(K, x + e * 1.05, 4.0 + (e ? 0 : 0.35) + 1.0, 0.02, 0.46, e ? [c, W.cream] : [W.gold, c]); });
  harness(K, 12.1, 0.75, 0, W.crimson); harness(K, 13.0, 0.95, 0, W.blue); harness(K, 13.9, 0.75, 0, W.crimson); M.ink(TRIM, SURF.slab, 0.04); K.b(11.6, 14.4, 0, 0.012, 0.2, 1.35);
  K.at(H.x, 0, 0, -Math.PI / 2);
  { const a = -18.4, b = -15.5; rail(a, b, [0.9, 1.75]); for (let i = 0; i < 9; i++) axe(K, a + 0.2 + i * 0.32, 0.95, 0.13, 0.82 + 0.06 * (i % 2)); rail(a, b, [2.5]); for (let i = 0; i < 6; i++) hammer(K, [a + 0.3 + i * 0.48, 1.98, 0.12], [a + 0.3 + i * 0.48, 2.62, 0.12], 0.09); K.solid(a, b, 0.6, 2.8, 0, 0.26); }
  { const a = -10.3, b = -7.7; K.ink(W.oak, SURF.wood, 0.05); K.b(a, b, 0, 0.14, 0.02, 0.5); K.b(a, b, 1.5, 1.6, 0.02, 0.24); for (let i = 0; i < 9; i++) { const x = a + 0.18 + i * 0.28, l = 2.7 + 0.25 * (i % 3); K.ink(W.board3, SURF.wood, 0.06).beam([x, 0.14, 0.4], [x, l, 0.14], 0.034, 0.034); M.ink(STEEL, SURF.plain, 0.05); const t = (u, v) => [x + u, l + v, 0.14 - v * 0.09]; K.Q(t(0, -0.02), t(0.05, 0.1), t(0, 0.36), t(-0.05, 0.1), [0, 0, 1]); if (i % 3 === 1) K.Q(t(0.02, -0.05), t(0.2, -0.02), t(0.22, 0.2), t(0.02, 0.1), [0, 0, 1]); } K.solid(a, b, 0, 2.8, 0, 0.5); }
  for (const x of [-9, -12.85, -16.9]) for (const e of [-1, 1]) shield(K, x + e * 0.55, 5.2, 0.02, 0.5, [W.green, W.cream]);
  /* south, seen from the room: x runs west in this frame */
  K.at(0, 0, H.z1, Math.PI); for (const [a, b] of [[-8.3, -3.7], [3.7, 8.3]]) { rail(a, b, [1.85, 2.45]); for (let i = 0; i < 12; i++) { const x = a + 0.25 + (b - a - 0.5) * i / 11, k = i % 4; if (k === 0) hammer(K, [x, 1.5, 0.12], [x, 1.95, 0.12], 0.07); else if (k === 1) { M.ink(IRON, SURF.plain, 0.03); for (const e of [-1, 1]) { K.beam([x + e * 0.05, 1.3, 0.11], [x - e * 0.015, 1.72, 0.12], 0.016, 0.016); K.beam([x - e * 0.015, 1.72, 0.12], [x + e * 0.03, 1.88, 0.12], 0.018, 0.018); } } else if (k === 2) sword(K, x, 1.42, 0.12, 0.5, 0); else { K.ink(W.board3, SURF.wood).beam([x, 1.6, 0.12], [x, 1.9, 0.12], 0.03, 0.03); M.ink(STEEL, SURF.plain, 0.04); K.b(x - 0.035, x + 0.035, 1.28, 1.6, 0.1, 0.112); } }
    for (let i = 0; i < 9; i++) { const x = a + 0.4 + i * 0.48; M.ink(i % 2 ? STEEL : W.iron2, SURF.plain, 0.05); if (i % 3) { const n = 12; for (let k = 0; k < n; k++) { const p = k / n * 5.4 - 1.1, q = (k + 1) / n * 5.4 - 1.1; K.beam([x + Math.cos(p) * 0.12, 2.3 + Math.sin(p) * 0.12, 0.11], [x + Math.cos(q) * 0.12, 2.3 + Math.sin(q) * 0.12, 0.11], 0.024, 0.016); } } else chain(K, x, 0.12, 2.45, 1.98); } }
  /* the trade's sign on its cloth, a hammer upright over an anvil, each one whole shape standing a hand off the wall */
  K.banner(0, 6.2, 0.05, 0.95, 3.0, W.crimson, null); { const z = 0.1; M.ink(W.gold, SURF.cloth, 0.02); K.b(-0.42, 0.52, 4.4, 4.66, 0.05, z); K.T([-0.42, 4.66, z], [-0.42, 4.46, z], [-0.78, 4.64, z], [0, 0, 1]); K.Q([-0.2, 4.1, z], [0.26, 4.1, z], [0.26, 4.42, z], [-0.2, 4.42, z], [0, 0, 1]); K.Q([-0.42, 3.86, z], [0.48, 3.86, z], [0.34, 4.12, z], [-0.28, 4.12, z], [0, 0, 1]); K.b(-0.045, 0.075, 4.85, 5.55, 0.05, z); K.b(-0.32, 0.35, 5.5, 5.78, 0.05, z); }
  K.at(0, 0, 0);
}

function floor(K) {
  const { M } = K;
  /* cloths down the back wall between its windows, the great tools of the trade under them, a floor swept into heaps */
  K.at(0, 0, H.z0); for (const [x, c] of [[-10, W.crimson], [-6, W.blue], [6, W.blue], [10, W.crimson]]) K.banner(x, 11.6, 0.06, 0.62, 3.6, c, W.gold);
  for (const e of [-1, 1]) { const a = e > 0 ? 5.9 : -11.6, b = a + 5.7; K.ink(W.oak, SURF.wood, 0.05); for (const y of [2.5, 3.7]) K.b(a, b, y - 0.06, y + 0.06, 0, 0.09); for (let i = 0; i < 9; i++) { const x = a + 0.35 + i * 0.62; if (i % 3 === 0) hammer(K, [x, 2.62, 0.14], [x, 3.62, 0.14], 0.13); else if (i % 3 === 1) shield(K, x, 3.1, 0.06, 0.34, [e > 0 ? W.green : W.crimson, W.iron2]); else sword(K, x, 2.6, 0.16, 1.05, -0.02); } } K.at(0, 0, 0);
  M.ink(0x15120f, SURF.plain, 0.3); for (let i = 0; i < 46; i++) { const a = M.rnd() * 6.283, d = 2.2 + 3.6 * M.rnd(), x = Math.cos(a) * d * 1.3, z = -18.2 + Math.abs(Math.sin(a)) * d; M.box(x, 0.012, z, 0.03 + 0.05 * M.rnd(), 0.012, 0.03 + 0.04 * M.rnd(), a); }
  /* a low table by the anvil with the day's hammers, and a rack of tongs stood by the fire */
  K.at(-1.9, 0, -15.2, 0.7); K.table(0, 0, 0.55, 0.32, 0.72, { trestle: false }); for (let i = 0; i < 4; i++) hammer(K, [-0.4 + i * 0.22, 0.75, 0.24], [-0.4 + i * 0.22, 0.76, -0.12], 0.045 + 0.012 * i); K.at(3.4, 0, -18.3, 0.2); M.ink(IRON, SURF.plain, 0.02); for (const x of [-0.45, 0.45]) K.b(x - 0.025, x + 0.025, 0, 1.05, -0.025, 0.025); K.b(-0.47, 0.47, 0.98, 1.03, -0.03, 0.03); for (let i = 0; i < 6; i++) { K.beam([-0.36 + i * 0.145, 0.06, 0.16], [-0.36 + i * 0.145, 1.24, -0.02], 0.022, 0.022); } K.solid(-0.5, 0.5, 0, 1.05, -0.06, 0.18); K.at(0, 0, 0);
  /* two benches along the south side, a vice on each, work left on them */
  for (const s of [-1, 1]) { K.at(s * 6, 0, -7.95); K.table(0, 0, 2.2, 0.52, 0.88); K.ink(W.oak, SURF.wood, 0.05); K.b(-2, 2, 0.24, 0.3, -0.34, 0.34); M.ink(IRON, SURF.plain, 0.04); K.b(1.55, 1.75, 0.88, 1.12, 0.2, 0.42); K.b(1.55, 1.75, 0.88, 1.12, 0.46, 0.54); K.beam([1.65, 0.98, 0.5], [1.65, 0.98, 0.78], 0.035, 0.035); K.beam([1.5, 0.98, 0.76], [1.8, 0.98, 0.76], 0.02, 0.02);
    for (let i = 0; i < 5; i++) { const x = -1.7 + i * 0.5; M.ink(STEEL, SURF.plain, 0.05); K.b(x - 0.03, x + 0.03, 0.88, 0.892, -0.36, 0.28 + 0.05 * (i % 2)); if (i % 2) { M.ink(W.brass, SURF.plain, 0.03); K.b(x - 0.1, x + 0.1, 0.88, 0.905, -0.4, -0.36); } } hammer(K, [0.75, 0.92, 0.3], [1.1, 0.92, 0.1], 0.07); K.candle(1.3, 0.88, -0.3, 0.2); K.mug(1.05, 0.88, -0.28); K.stool(-0.6, 0.85, 0.52); K.stool(0.7, 0.88, 0.52);
    M.ink(0x55595f, SURF.plain, 0.1); for (let i = 0; i < 4; i++) K.b(-1.8 + i * 0.05, -0.7 + i * 0.03, 0.3 + i * 0.06, 0.35 + i * 0.06, -0.22 + i * 0.06, -0.14 + i * 0.06); }
  K.at(0, 0, 0); for (const x of [-6, 6]) K.wheel(x, 5.4, -13.6, 1.35, H.top - 0.3);   /* (their light is baked: only two lamps are lit for real, and those are the forge's) */
  K.lantern(-6, 3.0, -8.1, 9.6, 1.2); K.lantern(6, 3.0, -8.1, 9.6, 1.2); K.lantern(-11.6, 3.0, -13.4, 9.6, 1.2); K.lantern(11.6, 3.0, -13.4, 9.6, 1.2); K.lantern(12.6, 3.0, -8.2, 9.6, 1.1);
  /* a grindstone in its frame, a treadle under it, its trough */
  K.at(7.8, 0, -12.4, 0.5); K.ink(W.oak, SURF.wood, 0.05); for (const z of [-0.28, 0.28]) { K.b(-0.6, 0.6, 0.62, 0.72, z - 0.05, z + 0.05); for (const x of [-0.52, 0.52]) K.beam([x * 1.2, 0, z], [x * 0.9, 0.65, z], 0.08, 0.08); } M.ink(0x8a8478, SURF.plain, 0.04); { const n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, r = 0.44, P = (t, q, z) => [Math.cos(t) * q, 0.8 + Math.sin(t) * q, z]; K.Q(P(a, r, -0.09), P(b, r, -0.09), P(b, r, 0.09), P(a, r, 0.09), [Math.cos(a + 0.16), Math.sin(a + 0.16), 0]); for (const e of [-1, 1]) K.T(P(a, r, e * 0.09), P(b, r, e * 0.09), [0, 0.8, e * 0.09], [0, 0, e]); } } M.ink(IRON, SURF.plain, 0.02); K.beam([0, 0.8, -0.4], [0, 0.8, 0.4], 0.04, 0.04); K.beam([0, 0.8, 0.4], [0.16, 0.66, 0.4], 0.03, 0.03); K.ink(W.oak3, SURF.wood); K.b(-0.4, 0.5, 0.08, 0.12, 0.32, 0.5); K.solid(-0.62, 0.62, 0, 1.2, -0.36, 0.42); K.at(0, 0, 0);
  /* three lesser anvils on blocks where the light is, bars of iron in a stack, bloom in a barrow's worth, the coal */
  for (const [x, z, a] of [[-4.6, -13.4, 0.5], [2.6, -12.2, -0.4]]) { K.at(x, 0, z, a); M.ink(W.board3, SURF.wood, 0.1).drum(0, 0, 0, 0.4, 0.36, 0.5, 10); anvil(K, 0, 0.5, 0, 1); K.solid(-0.32, 0.32, 0, 0.5, -0.32, 0.32); K.top(-0.42, 0.42, 0.87, -0.15, 0.15); if (x < 0) /* (the other is worked at, and has the iron on it: Session 4019) */ hammer(K, [0.0, 0.9, 0.04], [0.28, 0.9, 0.0], 0.06); } K.at(0, 0, 0);
  K.at(-8.2, 0, -19.3, 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { M.ink([0x4a4d52, 0x5a4a40, 0x3e4146][(i * 2 + r) % 3], SURF.plain, 0.1); if (r % 2) K.b(-1.2, 1.2, 0.1 + r * 0.12, 0.2 + r * 0.12, -0.6 + i * 0.17, -0.48 + i * 0.17); else K.b(-1.1 + i * 0.33, -0.95 + i * 0.33, 0.1 + r * 0.12, 0.2 + r * 0.12, -0.7, 0.7); } K.ink(W.oak); K.b(-1.2, 1.2, 0, 0.1, -0.6, -0.45); K.b(-1.2, 1.2, 0, 0.1, 0.45, 0.6); K.top(-1.2, 1.2, 0.57, -0.7, 0.7);
  K.at(8.4, 0, -19.4, 0); K.ink(W.oak2, SURF.wood, 0.08); K.b(-1.7, 1.7, 0, 0.9, 1.0, 1.08); for (const e of [-1, 1]) K.b(e * 1.7 - 0.04, e * 1.7 + 0.04, 0, 1.2, -1.5, 1.08); { const n = 9; for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const P = (a, b) => [-1.66 + 3.32 * a / n, 0.72 + 0.75 * (1 - b / 7) * Math.sin(Math.PI * (0.18 + 0.64 * a / n)) + 0.1 * Math.sin(a * 2.3 + b * 3.7), -1.55 + 2.54 * b / 7]; M.ink(W.coal, SURF.plain, 0.5); K.Q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 1, 0]); } } K.solid(-1.74, 1.74, 0, 0.9, -1.6, 1.08); K.solid(-1.4, 1.4, 0, 1.3, -1.6, 0); K.ink(W.board3, SURF.wood).beam([1.2, 0, 1.5], [0.9, 1.35, 1.12], 0.035, 0.035); M.ink(W.iron2, SURF.plain, 0.03); K.b(1.05, 1.35, 0, 0.32, 1.47, 1.5); K.at(0, 0, 0);
  /* a long table of finished work down the west side of the floor: helms, gauntlets, a blade on its cloth */
  K.at(-10.4, 0, -12.6, Math.PI / 2); K.table(0, 0, 1.9, 0.5, 0.86); K.ink(W.crimson, SURF.cloth, 0.03); K.b(-1.2, 1.2, 0.86, 0.872, -0.3, 0.3); M.ink(STEEL, SURF.plain, 0.02); K.b(-0.75, 0.45, 0.875, 0.89, -0.035, 0.035); M.ink(W.gold, SURF.plain, 0.03); K.b(0.45, 0.5, 0.872, 0.91, -0.15, 0.15); M.ink(W.leather, SURF.plain); K.b(0.5, 0.72, 0.876, 0.908, -0.02, 0.02); M.ink(W.gold, SURF.plain, 0.03).box(0.75, 0.895, 0, 0.04, 0.025, 0.04, 0.785); for (const x of [-1.6, 1.55]) { M.ink(STEEL, SURF.plain, 0.05).drum(x, 0.86, 0, 0.14, 0.15, 0.17, 10, false).drum(x, 1.03, 0, 0.15, 0.015, 0.14, 10, false); M.ink(0x101112, SURF.plain, 0); K.b(x - 0.09, x + 0.09, 0.96, 0.985, 0.13, 0.155); } K.at(0, 0, 0);
  /* a trestle in the middle of the floor: a great shield half made, its rim still to go on; crates by it for the garrison */
  K.at(-2.2, 0, -10.6, 0.15); K.table(0, 0, 1.15, 0.6, 0.8); { const n = 20, y = 0.86; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; M.ink(i % 10 < 5 ? W.crimson : W.cream, SURF.wood, 0.04); K.T([Math.cos(a) * 0.52, y, Math.sin(a) * 0.52], [Math.cos(b) * 0.52, y, Math.sin(b) * 0.52], [0, y + 0.05, 0], [0, 1, 0]); M.ink(W.board3, SURF.wood); K.Q([Math.cos(a) * 0.52, 0.8, Math.sin(a) * 0.52], [Math.cos(b) * 0.52, 0.8, Math.sin(b) * 0.52], [Math.cos(b) * 0.52, y, Math.sin(b) * 0.52], [Math.cos(a) * 0.52, y, Math.sin(a) * 0.52], [Math.cos(a), 0, Math.sin(a)]); } M.ink(STEEL, SURF.plain, 0.03).drum(0, y + 0.03, 0, 0.13, 0.03, 0.09, 10); } hammer(K, [0.62, 0.83, 0.35], [0.95, 0.83, 0.15], 0.06);
  for (const [x, z, a, h] of [[-6.6, -10.9, 0.2, 2], [-7.75, -11.2, -0.3, 1]]) { K.at(x, 0, z, a); for (let i = 0; i < h; i++) { K.ink(i ? W.board3 : W.board, SURF.wood, 0.1); K.b(-0.5, 0.5, i * 0.52, i * 0.52 + 0.5, -0.36, 0.36); K.ink(W.oak, SURF.wood); for (const e of [-1, 1]) K.b(e * 0.42 - 0.05, e * 0.42 + 0.05, i * 0.52, i * 0.52 + 0.51, -0.38, 0.38); } K.top(-0.5, 0.5, h * 0.52, -0.38, 0.38); } K.at(0, 0, 0);
  for (const [x, z, r] of [[-13.9, -19.9, 0.36], [-13.1, -20.3, 0.33], [13.9, -20.2, 0.36], [-14.2, -10.9, 0.3]]) K.barrel(x, z, r, 0.95); K.at(10.2, 0, -9.6, 0.3); for (let i = 0; i < 2; i++) { K.ink(i ? W.board3 : W.board, SURF.wood, 0.1); K.b(-0.5 + i * 0.1, 0.5 + i * 0.05, i * 0.5, i * 0.5 + 0.48, -0.35, 0.35); K.ink(W.oak, SURF.wood); for (const e of [-1, 1]) K.b(e * 0.42 - 0.05, e * 0.42 + 0.05, i * 0.5, i * 0.5 + 0.49, -0.37, 0.37); } K.top(-0.52, 0.56, 0.99, -0.37, 0.37); K.at(0, 0, 0);
}
function solids(K) {
  const s = (...a) => K.solid(...a); s(-H.x - 1, H.x + 1, -1, H.top + 1, H.z0 - 0.8, H.z0); s(-H.x - 1, H.x + 1, -1, H.top + 1, H.z1, H.z1 + 0.8); s(-H.x - 0.8, -H.x, -1, H.top + 1, H.z0 - 1, H.z1 + 1); s(H.x, H.x + 0.8, -1, H.top + 1, H.z0 - 1, H.z1 + 1);
}

export const SMITHY = {
  id: 'iron-smithy', name: 'Wulfric’s Armory', within: 'Within Wulfric’s Armory',
  door: { x: -86.0, z: -312.6, y: 243.53, yaw: Math.PI / 2 }, spot: { x: -85.7, z: -312.6, r: 1.5 }, exit: 'Go out to the forges',
  stand: [12.6, -7.9, 0], sun: true, air: 0.35, plan: [[-H.x, H.z0, H.x, H.z1]], roof: () => H.top,
  light: { day: { amb: [0.6, 0.6, 0.6], ambI: 2.3, sunI: 6 }, night: { amb: [0.56, 0.42, 0.34], ambI: 1.35, keyI: 1.1 } },
  build,
  /* its door, in the east end of the open forge: the street had none */
  outside(g) {
    const M = new Mesher(3571); M.at(-85.1, 243.53, -312.6, -Math.PI / 2);
    M.ink(TRIM, SURF.slab, 0.04).box(-0.85, 1.35, 0.12, 0.17, 1.35, 0.14).box(0.85, 1.35, 0.12, 0.17, 1.35, 0.14).box(0, 2.82, 0.14, 1.2, 0.17, 0.18); M.ink(0x3f342b, SURF.wood, 0.1); for (let i = 0; i < 5; i++) M.box(-0.544 + i * 0.272, 1.32, 0.05, 0.132, 1.32, 0.04);
    M.ink(IRON, SURF.plain, 0.02); for (const y of [0.45, 1.35, 2.25]) M.box(0, y, 0.1, 0.66, 0.05, 0.015); M.box(0.48, 1.12, 0.13, 0.035, 0.13, 0.03);
    g.add(M.mesh('ironhaven:rooms:armory-door'));
  },
  jumps: () => ({ 'ironhaven-smithy': { name: 'Ironhaven: the smithy', what: 'inside Wulfric’s Armory, in the Hammers, before its master forge', hour: 17.6, zone: 'iron-smithy', say: 'Wulfric’s Armory, in the Hammers.', at: [5.6, -10.6, 0.65], y: 0, setup() {} } }),
};
