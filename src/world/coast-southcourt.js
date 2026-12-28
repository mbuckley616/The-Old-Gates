/* The court outside the palace's south gate (Session 3763), where the old town meets the palace and the carts come in. Nobody
   had been given it: a sheet of bare flags 78 m by 40. Now it is where the old town sits down. A grove of planes on raked
   gravel, stone seats round their feet, a strip for bowls; four poor stalls along its edge; a long trough under a spout, where the
   carters water their horses. Where each thing stands is `coast-southcourt-plan.js`. The two ways people walk through it stay clear: from the gate to the grand stair's foot, with the
   church in view all the way, and from the gate to the east lane (`WAYS`, coast-folk-plan.js).
   Who is there and when: the end of coast-folk-plan.js. Metres are the region's own; the flags lie at `Y` */
import { nearFar } from './ironhaven-outside-kit.js';
import { Mesher, SURF as S } from './kit.js';
import { Horses } from '../actors/horse.js';
import { grow, limb } from './coast-trees.js';
import { Y, PLANES, STALLS, TROUGH, BENCHES, STAND, LINE, BRAZIER, CORDS } from './coast-southcourt-plan.js';

/* global THREE */
const C = { stone: 0xd9c8a2, dark: 0xb39f7a, earth: 0x8a7350, wood: 0x6b4a2e, old: 0x8a7a62, pale: 0xa08a68, water: 0x4c7480, iron: 0x33312f, wicker: 0xb08c52, straw: 0xc4a864, clay: 0xb0643a, clay2: 0x96512f };
const hash = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

export function* southCourt(g, zone) {
  const m = new Mesher(3763), f = new Mesher(37631), lit = [], b = Y, P = Math.PI;
  const box = (x, y, z, hx, hy, hz, yaw = 0, floor = false) => { m.at(x, y, z, yaw).box(0, 0, 0, hx, hy, hz); zone.box(x, z, hx, hz, yaw, y - hy, y + hy); if (floor) zone.floor(x, z, hx, hz, yaw, y + hy); };
  const lamp = (x, z) => { m.ink(C.iron, S.plain, 0.02).at(x, b, z).drum(0, 0, 0, 0.16, 0.07, 3.1, 6).drum(0, 3.1, 0, 0.12, 0.24, 0.12, 6).drum(0, 3.72, 0, 0.32, 0.04, 0.28, 6); zone.circle(x, z, 0.16, b, b + 3.1); m.ink(0x98938a, S.window, 0).drum(0, 3.2, 0, 0.16, 0.22, 0.45, 6, false); lit.push([x, b + 3.45, z, 1, 0.72, 0.4, 10]); };
  for (const [x, z] of [[421.4, 34.6], [411.6, 47.2], [451.4, 40], [459.4, 57.4], [400.4, 39.4], [444, 28.4]]) lamp(x, z);

  /* ---- the planes, each in a square of earth with a kerb, and the seats round four of them ---- */
  for (const [x, z, s, seat] of PLANES) {
    grow('plane', x, b, z, s); zone.circle(x, z, 0.38 * s, b - 0.5, b + 4.6);
    if (seat) for (let i = 0; i < 12; i++) { const a = (i / 12) * P * 2; m.ink(i % 3 ? C.stone : 0xcdbb94, S.slab, 0.04); box(x + Math.cos(a) * 1.75, b + 0.2, z + Math.sin(a) * 1.75, 0.27, 0.26, 0.47, -a, true); }
    m.ink(C.earth, S.plain, 0.1).at(x, b, z).drum(0, -0.02, 0, seat ? 1.6 : 1.15, seat ? 1.6 : 1.05, 0.05, 12);
    if (!seat) { m.ink(C.stone, S.plain, 0.05); for (let i = 0; i < 10; i++) { const a = (i / 10) * P * 2; m.at(x + Math.cos(a) * 1.18, b + 0.04, z + Math.sin(a) * 1.18, -a).box(0, 0, 0, 0.1, 0.06, 0.37); } }
    /* what has come down off it */
    f.ink(0xa58a48, S.plain, 0.25); for (let i = 0; i < 26; i++) { const a = hash(x + i) * 6.283, r = 1.9 + hash(z + i * 3) * 3.6, w = 0.05 + 0.05 * hash(i); f.at(x + Math.cos(a) * r, b + 0.012, z + Math.sin(a) * r, a * 3).quad([-w, 0, w * 0.6], [w, 0, w], [w * 0.7, 0.012, -w], [-w * 0.8, 0, -w * 0.7]); }
  }
  yield; /* stone benches: a slab on two blocks */
  for (const [x, z, yaw] of BENCHES) { const c = Math.cos(yaw), s = Math.sin(yaw); m.ink(C.dark, S.slab, 0.04); for (const u of [-0.72, 0.72]) m.at(x + u * c, b + 0.18, z - u * s, yaw).box(0, 0, 0, 0.13, 0.2, 0.19); m.ink(C.stone, S.slab, 0.04).at(x, b + 0.43, z, yaw).box(0, 0, 0, 1.05, 0.06, 0.24); zone.box(x, z, 1.05, 0.24, yaw, b, b + 0.49); zone.floor(x, z, 1.05, 0.24, yaw, b + 0.49); }
  /* the strip for bowls: old boards on edge, six bowls and the jack */
  { const x = 443.6, z = 52.9, yaw = -0.63, c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x + u * c + v * s, z - u * s + v * c]; m.ink(C.old, S.wood, 0.12); for (const v of [-1.35, 1.35]) for (const u of [-3, 0, 3]) { const q = at(u, v); m.at(q[0], b + 0.05, q[1], yaw + 0.004 * u).box(0, 0, 0, 1.47, 0.09, 0.025); } for (const u of [-4.5, 4.5]) { const q = at(u, 0); m.at(q[0], b + 0.05, q[1], yaw).box(0, 0, 0, 0.025, 0.09, 1.35); }
    for (const [i, [u, v]] of [[2.6, 0.2], [3.1, -0.3], [2.2, -0.5], [3.4, 0.6], [1.6, 0.7], [2.9, 0.35]].entries()) { const q = at(u, v); f.ink([0x5a3a22, 0x8a6a42][i % 2], S.plain, 0.05).at(q[0], b + 0.055, q[1]).drum(0, -0.05, 0, 0.03, 0.055, 0.05, 8, false).drum(0, 0, 0, 0.055, 0.03, 0.05, 8); } const q = at(2.75, 0.02); f.ink(0xe8dcc0, S.plain, 0).at(q[0], b + 0.025, q[1]).drum(0, -0.02, 0, 0.012, 0.024, 0.02, 6, false).drum(0, 0, 0, 0.024, 0.012, 0.02, 6); }

  /* ---- the trough: a wall with a spout at one end, a long basin of four worn stones, the flags wet round it ---- */
  { const { x, z } = TROUGH; m.ink(C.stone, S.slab, 0.05); box(x - 3.1, b + 0.85, z, 0.42, 0.95, 0.75, 0, true); m.ink(0xe2d3ae, S.slab, 0.03).at(x - 3.1, b + 1.88, z).box(0, 0, 0, 0.5, 0.09, 0.84); m.ink(C.dark, S.plain).at(x - 2.62, b + 1.2, z).box(0, 0, 0, 0.07, 0.24, 0.24); m.ink(C.iron).at(x - 2.4, b + 1.16, z).box(0, 0, 0, 0.2, 0.03, 0.03);
    zone.box(x, z, 2.65, 0.62, 0, b - 0.3, b + 0.66); zone.floor(x, z, 2.65, 0.62, 0, b + 0.6); for (let i = 0; i < 4; i++) { const u = -2 + i * 1.33; m.ink([C.stone, 0xcdbb94, 0xd4c39c, 0xc6b48c][i], S.slab, 0.05); for (const v of [-1, 1]) m.at(x + u, b + 0.31, z + v * 0.5).box(0, 0, 0, 0.655, 0.35 - 0.012 * (i % 2), 0.12); } for (const u of [-2.6, 2.6]) m.at(x + u, b + 0.31, z).box(0, 0, 0, 0.12, 0.35, 0.62);
    m.ink(C.water, S.plain, 0.02).at(x, b + 0.52, z).box(0, 0, 0, 2.5, 0.02, 0.4); m.ink(0xbfd8da, S.plain, 0.02).at(x - 2.2, b + 0.84, z).box(0, 0, 0, 0.025, 0.32, 0.02); m.ink(0x7d7a62, S.plain, 0.05).at(x, b + 0.01, z + 0.9).box(0, 0, 0, 2.3, 0.004, 0.24); 
    /* a pail left by it, and moss where it drips */
    m.ink(C.old, S.wood, 0.08).at(x + 3.3, b, z + 0.5).drum(0, 0, 0, 0.15, 0.19, 0.32, 9, false); m.ink(C.iron).drum(0, 0.22, 0, 0.187, 0.19, 0.03, 9, false); m.ink(0x54707a, S.plain).drum(0, 0.24, 0, 0.17, 0.17, 0.01, 9); }
  yield; /* a carter's cart, its horse taken out of it and its shafts down */
  { const x = 410.4, z = 43.2, yaw = 0.5, c = Math.cos(yaw), s = Math.sin(yaw), w = (u, y, v) => m.at(x + u * c + v * s, b + y, z - u * s + v * c, yaw); m.ink(C.pale, S.wood, 0.1); w(0, 0.86, 0).box(0, 0, 0, 0.7, 0.05, 1.2); for (const u of [-0.7, 0.7]) for (const y of [1.02, 1.24]) w(u, y, 0).box(0, 0, 0, 0.03, 0.08, 1.2); for (const u of [-0.7, 0.7]) for (const v of [-1.15, 0, 1.15]) w(u, 1.1, v).box(0, 0, 0, 0.045, 0.27, 0.045); w(0, 1.1, -1.2).box(0, 0, 0, 0.7, 0.2, 0.03);
    m.ink(C.wood, S.wood, 0.06); w(0, 0.66, 0).box(0, 0, 0, 0.95, 0.06, 0.07); for (const u of [-0.52, 0.52]) { const q = (v, y) => [x + u * c + v * s, b + y, z - u * s + v * c]; m.at(0, 0, 0); limb(m, q(-1.1, 0.79), q(1.2, 0.79), 0.05, 0.05); limb(m, q(1.2, 0.79), q(3.05, 0.05), 0.05, 0.035); }
    /* a wheel is a rim of twelve, eight spokes and a hub */
    for (const u of [-0.98, 0.98]) for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * P * 2, r = 0.62, W = (rr, aa, o) => { const v = Math.cos(aa) * rr, yy = 0.66 + Math.sin(aa) * rr, uu = u + o; return [x + uu * c + v * s, b + yy, z - uu * s + v * c]; }, a0 = i / 12 * P * 2, a1 = (i + 1) / 12 * P * 2; m.ink(C.wood, S.wood, 0.06).at(0, 0, 0); for (const o of [-0.045, 0.045]) { const q = [W(0.66, a0, o), W(0.66, a1, o), W(0.55, a1, o), W(0.55, a0, o)]; if (o > 0) m.quad(...q); else m.quad(q[3], q[2], q[1], q[0]); } m.quad(W(0.66, a0, -0.045), W(0.66, a1, -0.045), W(0.66, a1, 0.045), W(0.66, a0, 0.045)); m.quad(W(0.66, a1, -0.045), W(0.66, a0, -0.045), W(0.66, a0, 0.045), W(0.66, a1, 0.045)); m.quad(W(0.55, a0, 0.045), W(0.55, a1, 0.045), W(0.55, a1, -0.045), W(0.55, a0, -0.045)); if (i % 3 !== 1) for (const o of [-0.02, 0.02]) { const q = [W(0.05, a - 0.6, o), W(0.05, a + 0.6, o), W(0.56, a + 0.05, o), W(0.56, a - 0.05, o)]; if (o < 0) m.quad(...q); else m.quad(q[3], q[2], q[1], q[0]); } void r; }
    for (const u of [-0.98, 0.98]) w(u, 0.66, 0).box(0, 0, 0, 0.09, 0.09, 0.09); zone.box(x, z, 1.02, 1.22, yaw, b, b + 1.36);
    /* its load: sacks, and a cask */
    for (const [i, [u, v]] of [[-0.35, -0.75], [0.3, -0.7], [-0.28, -0.05], [0.36, 0]].entries()) { m.ink([0xb9a67c, 0xa8946a, 0xc4b288, 0xae9c72][i], S.cloth, 0.06); w(u, 0.9, v).drum(0, 0, 0, 0.24, 0.29, 0.28, 8, false, 0.8).drum(0, 0.28, 0, 0.29, 0.12, 0.24, 8).drum(0, 0.52, 0, 0.1, 0.14, 0.09, 6); } m.ink(C.wood, S.wood, 0.05); w(0.1, 0.9, 0.8).drum(0, 0, 0, 0.24, 0.3, 0.3, 10, false).drum(0, 0.3, 0, 0.3, 0.24, 0.3, 10); m.ink(C.iron); w(0.1, 0.9, 0.8).drum(0, 0.13, 0, 0.275, 0.285, 0.05, 10, false).drum(0, 0.43, 0, 0.285, 0.275, 0.05, 10, false); }

  /* ---- the stalls: a patched cloth on four poles, and what a poor household can spare or make ---- */
  const CLOTH = [[0xa89a78, 0x7f8a80], [0x9c6a50, 0xb5a582], [0x8c8a70, 0xa08050], [0x7d8c94, 0xb8a888]];
  STALLS.forEach(([x, z, yaw], n) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), M = (u, y, v, t = 0, K = m) => K.at(x + u * c + v * s, b + y, z - u * s + v * c, yaw + t), hy = [2.28, 2.02], [A, B] = CLOTH[n];
    m.ink(C.old, S.wood, 0.1); for (const u of [-1.45, 1.45]) for (const [i, v] of [-0.95, 0.9].entries()) { M(u + 0.02 * (n % 3 - 1), hy[i] / 2, v, 0.1 * n).box(0, 0, 0, 0.045, hy[i] / 2, 0.045); zone.circle(x + u * c + v * s, z - u * s + v * c, 0.07, b, b + hy[i]); }
    /* the cloth hangs between its poles, and has been mended with others */
    { const N = 6, top = (i, j) => { const u = -1.62 + (i / N) * 3.24, t = j / 2, v = -1.1 + t * 2.2; return [u, hy[0] + 0.03 + (hy[1] - hy[0]) * t - 0.13 * Math.sin(Math.PI * i / N) * (0.5 + 0.5 * Math.sin(Math.PI * (j + 0.4) / 2.8)), v]; }; M(0, 0, 0); for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { m.ink((i * 3 + j * 5 + n) % 7 === 0 ? B : A, S.cloth, 0.05); const q = [top(i, j + 1), top(i + 1, j + 1), top(i + 1, j), top(i, j)]; m.quad(...q); m.quad(q[3], q[2], q[1], q[0], 0.6, 0.6, 0.6, 0.6); }
      m.ink(A, S.cloth, 0.05); for (let i = 0; i < N; i++) { const p = top(i, 2), q = top(i + 1, 2), d = 0.16 + 0.07 * hash(n * 9 + i); m.quad([p[0], p[1] - d, p[2]], [q[0], q[1] - d, q[2]], q, p, 0.9, 0.9, 1, 1); m.quad([q[0], q[1] - d, q[2]], [p[0], p[1] - d, p[2]], p, q, 0.6, 0.6, 0.7, 0.7); } zone.box(x, z, 1.55, 1.05, yaw, b + 2.0, b + 2.16); zone.floor(x, z, 1.55, 1.05, yaw, b + 2.16); }
    const table = (hz = 0.42, v = 0.1) => { m.ink(C.pale, S.wood, 0.12); for (const k of [-1, 0, 1]) M(0, 0.79, v + k * hz * 0.66).box(0, 0, 0, 1.3, 0.025, hz * 0.32); m.ink(C.old, S.wood, 0.1); for (const u of [-1.05, 1.05]) for (const w of [-1, 1]) M(u, 0.38, v + w * hz * 0.6).box(0, 0, 0, 0.04, 0.39, 0.04); zone.box(x + v * s, z + v * c, 1.3, hz, yaw, b, b + 0.82); zone.floor(x + v * s, z + v * c, 1.3, hz, yaw, b + 0.82); };
    if (n === 0) {   /* a potter's seconds, set out on straw: jars at the back, bowls in stacks before them */
      m.ink(C.straw, S.cloth, 0.12); M(0, 0.02, 0.3).box(0, 0, 0, 1.35, 0.02, 0.75); for (let i = 0; i < 6; i++) { const u = -1.1 + i * 0.44, r = 0.13 + 0.05 * hash(i), h = 0.34 + 0.2 * hash(i + 4); m.ink([C.clay, C.clay2, 0xa8784a][i % 3], S.plain, 0.05); M(u, 0.04, -0.12).drum(0, 0, 0, r * 0.6, r, h * 0.55, 9, false, 0.8).drum(0, h * 0.55, 0, r, r * 0.45, h * 0.35, 9).drum(0, h * 0.9, 0, r * 0.45, r * 0.6, h * 0.12, 9); }
      for (let i = 0; i < 5; i++) for (let k = 0; k <= (i * 3) % 4; k++) { m.ink([C.clay, 0xbf8a58, C.clay2][(i + k) % 3], S.plain, 0.06); M(-1.0 + i * 0.5, 0.04 + k * 0.05, 0.42 + 0.06 * (i % 2)).drum(0, 0, 0, 0.08, 0.16, 0.08, 10, k === (i * 3) % 4); } zone.box(x - 0.12 * s, z - 0.12 * c, 1.25, 0.2, yaw, b, b + 0.5);
    } else if (n === 1) {   /* from a garden: roots, cabbages, onions on their strings */
      table(); for (let i = 0; i < 4; i++) { const u = -0.98 + i * 0.65; m.ink(C.wicker, S.wood, 0.1); M(u, 0.82, 0.1).box(0, 0.05, 0, 0.28, 0.05, 0.34); for (let k = 0; k < 9; k++) { const a = -0.17 + (k % 3) * 0.17, d = -0.2 + Math.floor(k / 3) * 0.2; f.ink([0x7f9a56, 0xb0703a, 0xc9b26a, 0x8a5a6a][i], S.plain, 0.14); M(u + a, 0.95, 0.1 + d, k, f).drum(0, 0, 0, 0.055, 0.085, 0.05, 6, false).drum(0, 0.05, 0, 0.085, 0.03, 0.06, 6); } }
      for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { f.ink(0xb98a4a, S.plain, 0.1); M(-1.2 + i * 0.8, 1.86 - k * 0.09, -0.92 + 0.03 * (k % 2), k, f).drum(0, 0, 0, 0.02, 0.05, 0.04, 6, false).drum(0, 0.04, 0, 0.05, 0.01, 0.05, 6); }
    } else if (n === 2) {   /* old clothes: a rail of them, and a heap */
      m.ink(C.old, S.wood); M(0, 1.72, -0.5).box(0, 0, 0, 1.4, 0.025, 0.025); for (let i = 0; i < 8; i++) { const u = -1.2 + i * 0.34, h = 0.36 + 0.16 * hash(i * 3); m.ink([0x8c5a46, 0x6f8088, 0xb8a888, 0x7f8a5c, 0x9a7a52, 0x5f6f7f, 0xa88a72, 0x84705c][i], S.cloth, 0.05); M(u, 1.7 - h, -0.5, 0.2 * (hash(i) - 0.5)).box(0, 0, 0, 0.15, h, 0.035); for (const e of [-1, 1]) m.box(e * 0.17, h - 0.2, 0, 0.05, 0.19, 0.03); }
      table(0.34, 0.45); for (let i = 0; i < 9; i++) { m.ink([0xa88a72, 0x7d8c94, 0xb5a582, 0x8c5a46, 0x8a9160][i % 5], S.cloth, 0.06); M(-1.0 + (i % 5) * 0.48, 0.84 + (i > 4 ? 0.08 : 0), 0.45 + 0.05 * (i % 2), 0.3 * hash(i)).box(0, 0, 0, 0.2, 0.04, 0.17); }
    } else {   /* baskets, brooms, and two hens in a cage */
      for (let i = 0; i < 7; i++) { const u = -1.15 + (i % 4) * 0.58, v = i > 3 ? 0.55 : 0.0, r = 0.2 + 0.05 * hash(i + 7); for (let k = 0; k <= (i % 3 === 0 && i < 4 ? 2 : 0); k++) { m.ink([C.wicker, 0x9c7a44, 0xc09c60][(i + k) % 3], S.cloth, 0.1); M(u, 0.0 + k * 0.17, v).drum(0, 0, 0, r * 0.78, r, 0.28, 11, false).drum(0, 0.26, 0, r * 1.03, r * 0.96, 0.03, 11, false); m.ink(0x5a4426, S.plain).drum(0, 0.2, 0, r * 0.9, r * 0.9, 0.01, 11); } } zone.box(x, z, 1.35, 0.25, yaw, b, b + 0.45);
      for (let i = 0; i < 4; i++) { m.ink(C.old, S.wood); M(1.0 + i * 0.13, 0.95, -0.7 - 0.02 * i).box(0, 0, 0, 0.015, 0.7, 0.015); m.ink(C.straw, S.cloth, 0.1); M(1.0 + i * 0.13, 0.02, -0.7 - 0.02 * i).drum(0, 0, 0, 0.11, 0.035, 0.34, 7); }
      m.ink(C.wicker, S.wood, 0.1); for (let i = 0; i < 9; i++) for (const v of [-0.22, 0.22]) M(0.15 + i * 0.08, 0.2, 0.62 + v).box(0, 0, 0, 0.008, 0.2, 0.008); for (const y of [0.02, 0.4]) M(0.47, y, 0.62).box(0, 0, 0, 0.36, 0.012, 0.23); for (const [i, u] of [0.32, 0.62].entries()) { f.ink([0xe0d6c0, 0x9a5a34][i], S.plain, 0.08); M(u, 0.06, 0.62, 1 + i, f).drum(0, 0.03, 0, 0.05, 0.11, 0.09, 7, false).drum(0, 0.12, 0, 0.11, 0.04, 0.09, 7); f.box(0, 0.22, -0.09, 0.03, 0.06, 0.03); f.ink(0xb03a2a, S.plain).box(0, 0.29, -0.09, 0.01, 0.02, 0.025); }
    }
  });
  /* ---- what the day brings out (Session 3786; who and what moves: coast-court-life.js) ---- */
  /* the stand: a counter on a barrow, a brazier let into it with a wide pan on, a pot beside, flat loaves in a stack, a patched awning */
  { const { x, z } = STAND; m.ink(C.pale, S.wood, 0.1).at(x, b + 0.86, z).box(0, 0, 0, 1.15, 0.03, 0.4); m.ink(0x8c4a34, S.wood, 0.08).at(x, b + 0.58, z - 0.34).box(0, 0, 0, 1.1, 0.25, 0.03).box(0, 0, 0.68, 1.1, 0.25, 0.03); for (const u of [-1.09, 1.09]) m.at(x + u, b + 0.58, z).box(0, 0, 0, 0.03, 0.25, 0.34);
    m.ink(C.old, S.wood, 0.08); for (const u of [-1, 1]) for (const v of [-0.3, 0.3]) m.at(x + u, b + 0.17, z + v).box(0, 0, 0, 0.035, 0.18, 0.035); zone.box(x, z, 1.15, 0.4, 0, b, b + 0.89); zone.floor(x, z, 1.15, 0.4, 0, b + 0.89);
    m.ink(C.iron, S.plain, 0.03).at(x - 0.45, b + 0.88, z).drum(0, 0, 0, 0.36, 0.4, 0.07, 14, false).drum(0, 0.05, 0, 0.43, 0.46, 0.05, 14, false); f.ink(0xc08a3a, S.plain, 0.12).at(x - 0.45, b + 0.95, z).drum(0, 0, 0, 0.41, 0.41, 0.01, 14); for (let i = 0; i < 16; i++) { const a = hash(i) * 6.28, r = 0.34 * Math.sqrt(hash(i + 40)); f.ink([0xb4553e, 0x7f9a56, 0xe0c890, 0x8a4a2a][i % 4], S.plain, 0.1).at(x - 0.45 + Math.cos(a) * r, b + 0.97, z + Math.sin(a) * r, a).box(0, 0, 0, 0.035, 0.012, 0.022); }
    m.ink(C.clay2, S.plain, 0.05).at(x + 0.35, b + 0.89, z + 0.08).drum(0, 0, 0, 0.14, 0.2, 0.16, 11, false).drum(0, 0.16, 0, 0.2, 0.15, 0.1, 11, false); for (let i = 0; i < 6; i++) f.ink([0xc99a5c, 0xb98648][i % 2], S.plain, 0.1).at(x + 0.85, b + 0.89 + i * 0.03, z + 0.02 * (i % 3)).drum(0, 0, 0, 0.15, 0.13, 0.03, 9);
    m.ink(C.old, S.wood, 0.08); for (const u of [-1.2, 1.2]) for (const [v, h] of [[-0.75, 2.2], [0.85, 2.42]]) { m.at(x + u, b + h / 2, z + v).box(0, 0, 0, 0.035, h / 2, 0.035); zone.circle(x + u, z + v, 0.06, b, b + h); }
    for (let i = 0; i < 6; i++) { const u = -1.32 + i * 0.44; m.ink(i % 2 ? 0xd8c8a0 : 0xa8503a, S.cloth, 0.05).at(x, b, z); const p = [[u, 2.2, -0.95], [u + 0.44, 2.2, -0.95], [u + 0.44, 2.48, 0.95], [u, 2.48, 0.95]]; m.quad(p[3], p[2], p[1], p[0], 0.95, 0.95, 1, 1); m.quad(p[0], p[1], p[2], p[3], 0.55, 0.55, 0.6, 0.6); m.quad([u, 2.02, -0.96], [u + 0.44, 2.02, -0.96], p[1], p[0], 0.8, 0.8, 0.95, 0.95); m.quad([u + 0.44, 2.02, -0.955], [u, 2.02, -0.955], p[0], p[1], 0.6, 0.6, 0.6, 0.6); }
    m.ink(C.clay, S.plain, 0.06).at(x + 1.65, b, z + 0.3).drum(0, 0, 0, 0.16, 0.24, 0.3, 9, false).drum(0, 0.3, 0, 0.24, 0.12, 0.2, 9); }
  /* the washing's line, and the basket it came in */
  { const [ax, az] = LINE.a, [bx, bz] = LINE.b, N = 8, q = (t) => [ax + (bx - ax) * t, b + LINE.y - 0.1 * Math.sin(Math.PI * t), az + (bz - az) * t]; f.ink(0xb8a888, S.plain, 0); f.at(0, 0, 0); m.ink(0xa89a78, S.plain, 0).at(0, 0, 0); for (let i = 0; i < N; i++) limb(m, q(i / N), q((i + 1) / N), 0.012, 0.012);
    m.ink(C.wicker, S.cloth, 0.1).at(ax + 1.1, b, az - 1.5).drum(0, 0, 0, 0.24, 0.32, 0.3, 11, false); }
  /* a brazier on three legs, for the hours when there is nothing else */
  { const { x, z } = BRAZIER; m.ink(C.iron, S.plain, 0.04).at(x, b, z).drum(0, 0.5, 0, 0.2, 0.34, 0.24, 11, false); for (let i = 0; i < 3; i++) { const a = i * 2.094; m.at(x + Math.cos(a) * 0.22, b + 0.27, z + Math.sin(a) * 0.22, -a).box(0, 0, 0, 0.02, 0.27, 0.02); } m.ink(0x2a2624, S.plain, 0.1).at(x, b, z).drum(0, 0.66, 0, 0.29, 0.29, 0.02, 11); for (let i = 0; i < 9; i++) { const a = hash(i + 7) * 6.28, r = 0.2 * Math.sqrt(hash(i + 60)); m.ink([0x9a3c1c, 0x7a2a14][i % 2], S.window, 0).at(x + Math.cos(a) * r, b + 0.7, z + Math.sin(a) * r, a).box(0, 0, 0, 0.045, 0.03, 0.035); } zone.circle(x, z, 0.34, b, b + 0.76); }
  /* paper lanterns on their cords */
  { const HUE = [0xc9785a, 0xd8b864, 0x8fb0b0, 0xd8cdb0]; let k = 0; for (const [A, B] of CORDS) {
    const N = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 1.45), at = (t) => [A[0] + (B[0] - A[0]) * t, b + A[2] + (B[2] - A[2]) * t - 0.5 * Math.sin(Math.PI * t), A[1] + (B[1] - A[1]) * t]; m.ink(0x6a5c44, S.plain, 0).at(0, 0, 0); for (let i = 0; i < N; i++) limb(m, at(i / N), at((i + 1) / N), 0.01, 0.01);
    for (let i = 1; i < N; i++) { const [x, y, z] = at(i / N); m.ink(HUE[k++ % 4], S.window, 0).at(x, y - 0.4, z).drum(0, 0, 0, 0.08, 0.14, 0.12, 8, false).drum(0, 0.12, 0, 0.14, 0.14, 0.08, 8, false).drum(0, 0.2, 0, 0.14, 0.08, 0.12, 8, false); m.ink(C.iron, S.plain).at(x, y - 0.07, z).box(0, 0, 0, 0.05, 0.012, 0.05); }
    const c = at(0.5); lit.push([c[0], c[1] - 0.3, c[2], 1, 0.66, 0.34, 9]); } }
  lit.push([BRAZIER.x, b + 0.95, BRAZIER.z, 1, 0.5, 0.2, 7]);
  g.add(m.mesh('coast:oldtown:court')); nearFar(g, 'coast:oldtown:court:fine', [434, 37, 47], f.mesh('coast:oldtown:court:fine'), new THREE.Object3D(), 75);
  const h = Horses.add({ id: 'coast:court:horse', zone: 'coast', keep: { box: [TROUGH.x + 0.6, TROUGH.z - 2.1, 0.9, 1.3, P] }, x: TROUGH.x + 0.6, z: TROUGH.z - 2.1, yaw: P, coat: 'bay', tack: false }); g.add(h.root);
  return { lit, smokes: [{ x: STAND.x - 0.45, y: b + 1.25, z: STAND.z, k: 0.3, tall: 6, court: true }] };
}
