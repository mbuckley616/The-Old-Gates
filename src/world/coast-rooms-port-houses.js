/* Two shops and three houses of Portclare (Session 3730), each two floors under a pitched roof (`house`, coast-rooms-port-home.js),
   the street at +z. The chandler's: lamps for ships, most of them never lit. The fish shop: a stone slab below, and the catch hung
   to smoke above. The house of stars: a full house, and a sky painted over the beds by somebody who knew it. The gulls' house: high
   on the hill, half given up to them, with a skylight one can climb out of. The shut house: locked, everything in it under sheets */
import { SURF, W, P, room, inside, G, say } from './coast-rooms-port-kit.js';
import { house, hearth, cot, counter, sheeted, locked, pick, twoWays } from './coast-rooms-port-home.js';
import { give } from '../game/state.js';

const slope = (S) => (x) => S.eave + (S.ridge - S.eave) * (1 - Math.min(1, Math.abs(x) / S.X)) - 0.1;
const row = (S, turn, r) => room(turn, { sun: true, air: 0.5, step: 'step_wood', street: 'Portclare', stand: [S.door || 0, S.Z - 0.9, 0, 0], plan: [[-S.X, -S.Z, S.X, S.Z]], roof: slope(S), ...r });
const out = (yaw) => yaw + Math.PI, lit = (K, S, list) => K.pools([[0, 1.8, S.Z * 0.4, 3.2], [0, 1.8, -S.Z * 0.5, 3], [0, S.h + 1.6, 0, 3.6], ...(list || [])], 0.48);
/* a fish on a line, `l` long, its nose down */
const fish = (K, x, y, z, l, ink, yaw = 0) => K.sub(x, y, z, yaw, () => { K.M.ink(ink, SURF.cloth, 0.12); const w = l * 0.17, t = l * 0.055; for (const e of [-1, 1]) { K.Q([0, 0, 0], [w, -l * 0.4, 0], [0, -l * 0.42, e * t], [0, -l * 0.42, e * t], [0.2, 0, e]); K.T([0, 0, 0], [w, -l * 0.4, 0], [0, -l * 0.42, e * t], [0.3, 0, e]); K.T([0, 0, 0], [-w, -l * 0.4, 0], [0, -l * 0.42, e * t], [-0.3, 0, e]); K.T([w, -l * 0.4, 0], [0, -l, 0], [0, -l * 0.42, e * t], [0.3, 0, e]); K.T([-w, -l * 0.4, 0], [0, -l, 0], [0, -l * 0.42, e * t], [-0.3, 0, e]); K.T([0, -l * 0.06, 0], [w * 0.9, l * 0.12, 0], [-w * 0.9, l * 0.12, 0], [0, 0, e]); } });
/* a ship's lantern, hung or stood, not lit */
const lantern = (K, x, y, z, s, ink) => { K.M.ink(ink, SURF.plain, 0.05).drum(x, y, z, 0.09 * s, 0.09 * s, 0.03 * s, 8).drum(x, y + 0.23 * s, z, 0.1 * s, 0.03 * s, 0.08 * s, 8); K.M.ink(0x8ea09a, SURF.plain, 0.04).drum(x, y + 0.03 * s, z, 0.065 * s, 0.065 * s, 0.2 * s, 8); K.M.ink(ink, SURF.plain, 0.04); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; K.M.box(x + Math.cos(a) * 0.075 * s, y + 0.13 * s, z + Math.sin(a) * 0.075 * s, 0.006 * s, 0.1 * s, 0.006 * s); } };

/* ---- the chandler's */
const L = { X: 3.2, Z: 4.0, h: 3.0, eave: 5.0, ridge: 7.0, e: 1, foot: -0.2, head: -3.05, wide: 0.9, door: -0.9 };
export const LAMPS = row(L, Math.PI / 2, {
  id: 'coast-chandler', name: 'The Lamp Shop', within: 'Within the lamp shop at Portclare', seed: 37310, door: { x: 390.19, z: 656.67, y: 2.73, yaw: out(2.34) }, keep: [{ id: 'counter', x: 0, z: -2.0, yaw: Math.PI, does: 'stand' }],
  build(K) {
    lit(K, L); house(K, { ...L, damp: 1.25, win: { s: [[0.5, 2.5, 0.9, 2.3, 'open']], w: [[-0.5, 0.5, 1.2, 2.2, 'shut']] }, winUp: { s: [[-0.5, 0.5, 4.0, 5.0, 'open']], n: [[-0.4, 0.4, 4.0, 4.9, 'open']] }, ink: P.green });
    counter(K, -2.2, 1.3, -1.1, 0.6, 1.0); K.candle(-1.7, 1.0, -1.2, 0.12); lantern(K, -0.3, 1.0, -1.1, 1.5, W.brass); K.M.ink(P.tan, SURF.cloth, 0.05).box(0.7, 1.03, -1.1, 0.2, 0.03, 0.14, 0.2);
    /* and arrows, stood in a jar at the counter's end (Session 3798) */
    K.M.ink(W.clay, SURF.plain, 0.05).drum(-1.2, 1.0, -1.05, 0.1, 0.13, 0.26, 8, false); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.025 + 0.025 * (i % 3), x = -1.2 + Math.sin(a) * r, z = -1.05 + Math.cos(a) * r; K.M.ink(0xa98452, SURF.wood, 0.08).box(x, 1.36, z, 0.007, 0.32, 0.007); K.M.ink(i % 3 ? 0xe9e4d8 : 0xb23a2a, SURF.plain, 0.05).box(x, 1.6, z, 0.028, 0.07, 0.004).box(x, 1.6, z, 0.004, 0.07, 0.028); }
    /* lamps over the counter and the window, one in six lit */
    let n = 0; for (const z of [-2.4, -1.1, 0.4, 1.7]) for (const x of [-2.5, -1.7, -0.9, 0.2, 1.0, 1.8]) { if (z < 0 && x > 1.4) continue; n++; const y = 2.2 - 0.22 * ((n * 5) % 3); K.strand([x, 2.96, z], [x, y + 0.3, z], 0.008); if (n % 6 === 2) K.lamp(x, y, z, 2.96 - y - 0.462, 5); else lantern(K, x, y, z, 1 + 0.3 * ((n * 7) % 3), [W.iron2, W.brass, P.green, 0x6a4a34][n % 4]); }
    K.side('n', -L.Z).shelves(-2.0, 2.4, 0, 0.3, [0.4, 0.9, 1.4, 1.9], 0.36, (x, y, z, i) => { if (i % 4 === 0) lantern(K, x, y, z, 0.9, W.iron2); else if (i % 7 === 1) K.jug(x, y, z, W.clay); else if (i % 7 === 3) K.bottle(x, y, z); });
    K.side('w', -L.X); K.pegs(-3.2, -1.0, 1.75, 0.42, (i, x, y) => { if (i % 2 === 0) K.coil ? K.coil(x, y - 0.22, 0.08, 0.17) : 0; }); K.on(-2.5, 0, 2.9).barrel(0, 0, 0.3, 0.85); K.on(0, 0, 0).crate(2.7, 3.4, 0, 0.35, 0.4, 0.05);
    /* over it, the one that was never sent for: a lighthouse's own lamp, as tall as a person */
    K.on(-0.8, L.h, 0.3); K.ink(P.grey2, SURF.wood, 0.05); K.b(-0.7, 0.7, 0, 0.16, -0.7, 0.7); K.solid(-0.6, 0.6, 0, 1.95, -0.6, 0.6); K.M.ink(W.brass, SURF.plain, 0.03).drum(0, 0.16, 0, 0.5, 0.42, 0.16, 16).drum(0, 1.55, 0, 0.45, 0.12, 0.3, 16); K.M.ink(0xa9c4bc, SURF.plain, 0.03); for (let i = 0; i < 7; i++) { const r = (k) => 0.3 + 0.13 * Math.sin(Math.min(1, k / 7) * Math.PI); K.M.drum(0, 0.32 + i * 0.176, 0, r(i), r(i + 1) - 0.02, 0.165, 16, false); } K.M.ink(W.brass, SURF.plain, 0.03); for (let i = 0; i < 8; i++) { const a = i * 0.785; K.strand([Math.cos(a) * 0.46, 0.3, Math.sin(a) * 0.46], [Math.cos(a) * 0.46, 1.58, Math.sin(a) * 0.46], 0.014); }
    cot(K, -2.55, -2.8, L.h, 0, P.green, 0.42); K.on(0, L.h, 0).crate(2.5, 2.9, 0, 0.4, 0.45, 0.1); K.crate(-2.6, 3.4, 0, 0.35, 0.4, 0.3); K.lamp(-0.8, L.h + 2.45, -1.6, 0.3, 6);
    return { chests: [K.chest('chandler', -2.55, 1.3, L.h, -Math.PI / 2, {})] };
  },
  jumps: () => ({ 'coast-chandler': { name: 'Portclare: the lamp shop', what: 'inside the ship chandler’s at dusk, under twenty lamps of which four are lit. Upstairs stands a lighthouse’s lamp that nobody ever sent for', hour: 18.4, zone: 'coast-chandler', say: 'The stair is behind the counter, on the right.', at: inside(LAMPS, -0.9, 1.4, 0), y: 0, setup() {} } }),
});

/* ---- the fish shop */
const F = { X: 3.4, Z: 3.7, h: 3.0, eave: 5.1, ridge: 7.4, e: -1, foot: 1.6, head: -2.2, wide: 0.95, door: 0.6 };
export const FISH = row(F, -Math.PI / 2, {
  id: 'coast-fishshop', name: 'The Fish Shop', within: 'Within the fish shop at Portclare', seed: 37311, door: { x: 434, z: 707.95, y: 2.67, yaw: out(1.57) }, step: (x, z, y) => (y > 1 ? 'step_wood' : 'step_stone'), keep: [{ id: 'slab', x: 1.2, z: -1.9, yaw: Math.PI, does: 'work' }],
  build(K) {
    lit(K, F, [[1.2, F.h + 0.6, -1.2, 2.2]]); house(K, { ...F, floor: 'flags', damp: 1.5, lime: 0x9ea39a, win: { s: [[-2.2, -0.6, 0.95, 2.2, 'open']], e: [[-1.2, 0.0, 1.1, 2.1, 'open']] }, winUp: { s: [[-0.5, 0.5, 4.0, 5.0, 'slit']], n: [[-0.4, 0.4, 4.0, 4.9, 'slit']] }, ink: P.blue });
    K.on(0, 0, 0); K.M.ink(P.stone2, SURF.stone, 0.06); for (const x of [0.1, 2.4]) K.b(x - 0.16, x + 0.16, 0, 0.82, -1.3, -0.5); K.M.ink(P.salt, SURF.slab, 0.04); K.b(-0.4, 2.9, 0.82, 0.95, -1.4, -0.4); K.solid(-0.4, 2.9, 0, 0.95, -1.4, -0.4); K.M.ink(0xaebcc0, SURF.plain, 0.1); for (let i = 0; i < 26; i++) K.M.box(0.15 + (i % 9) * 0.13 + 0.03 * (i % 4), 0.965, -1.2 + Math.floor(i / 9) * 0.24, 0.055, 0.02, 0.045, i); for (let i = 0; i < 5; i++) K.sub(0.35 + i * 0.24, 1.0, -0.62 - 0.05 * (i % 2), 0, () => { const l = 0.42; for (const e of [-1, 1]) { K.M.ink(i % 2 ? 0x76868c : 0x8b8f86, SURF.plain, 0.06); K.T([0, 0.05, 0], [e * 0.07, 0, -0.2], [0, 0.0, -l], [e, 1, 0]); K.T([0, 0.05, 0], [0, 0.0, 0.05], [e * 0.07, 0, -0.2], [e, 1, 0]); } K.T([0, 0.01, -l], [0.07, 0.01, -l - 0.1], [-0.07, 0.01, -l - 0.1], [0, 1, 0]); });
    K.on(2.5, 0.95, -1.15); K.M.ink(P.grey3, SURF.wood, 0.05).box(0, 0.03, 0, 0.2, 0.03, 0.14); K.M.ink(W.iron2, SURF.plain, 0.03).box(0, 0.07, 0, 0.14, 0.008, 0.025, 0.2);
    K.on(0, 0, 0); for (const [x, z, h] of [[2.9, 2.9, 0.85], [2.25, 3.2, 0.85], [2.9, 2.2, 0.6]]) K.barrel(x, z, 0.3, h); K.bucket(-1.0, -0.9, 0, 0.18, 0.3, true); K.bucket(-0.7, 2.9, 0, 0.18, 0.3, false); K.side('n', -F.Z); K.pegs(-0.8, 2.9, 1.95, 0.4, (i, x, y) => { if (i % 3 !== 1) fish(K, x, y - 0.06, 0.12, 0.5 + 0.08 * (i % 3), i % 2 ? 0x8d7f60 : 0x77807a); }); K.on(0, 0, 0).net([3.3, 2.5, 0.4], [3.3, 2.5, 2.4], 0.4); K.lamp(0.8, 2.15, 0.6, 0.35, 7); K.lamp(1.6, 2.15, -2.4, 0.35, 6);
    /* the loft: rods from wall to wall, the catch hung on them, a tray of oak chips smouldering under */
    for (let j = 0; j < 5; j++) { const z = -2.6 + j * 0.8; for (const y of [5.05]) { K.ink(P.grey2, SURF.wood, 0.05).strand([-1.9, y, z], [3.35, y, z], 0.03, P.grey2); for (let i = 0; i < 13; i++) if ((i * 3 + j * 5) % 7 !== 0 && (j < 4 || i > 5)) fish(K, -1.0 + i * 0.33, y - 0.08, z, 0.5 + 0.12 * ((i * j + i) % 3), [0x8a5f34, 0x9c7440, 0x6e4c2c][(i + j) % 3], 1.3 + 0.3 * ((i * 7 + j) % 5) / 5); } }
    K.on(1.3, F.h, -1.1); K.M.ink(P.stone2, SURF.stone, 0.08); K.b(-0.8, 0.8, 0, 0.18, -0.5, 0.5); K.M.ink(0x2c2420, SURF.stone, 0.1); K.b(-0.7, 0.7, 0.18, 0.24, -0.4, 0.4); K.solid(-0.8, 0.8, 0, 0.24, -0.5, 0.5); K.on(0, 0, 0).glow(1.3, F.h + 0.5, -1.1, 0.7, 5); K.M.ink(0xff7a30, SURF.glow ?? SURF.plain, 0.1); for (let i = 0; i < 9; i++) K.M.box(0.8 + (i % 5) * 0.24, F.h + 0.25, -1.35 + (i % 3) * 0.24, 0.05, 0.02, 0.04, i); K.crate(2.8, 3.1, F.h, 0.4, 0.45, 0.1); K.lamp(0.2, F.h + 2.9, 2.3, 0.9, 6);
    return { chests: [K.chest('smokeloft', 1.4, 3.1, F.h, 0, {})] };
  },
  jumps: () => ({ 'coast-fishshop': { name: 'Portclare: the fish shop', what: 'inside the fish shop at noon: a slab and the morning’s catch below, and the loft over it hung with fish smoking', hour: 12.2, zone: 'coast-fishshop', say: 'The stair on the left goes up to the smoke loft.', at: inside(FISH, 0.5, 1.2, 0.1), y: 0, setup() {} } }),
});

/* ---- the house of stars */
const S = { X: 3.5, Z: 4.1, h: 2.85, eave: 4.7, ridge: 6.9, e: -1, foot: 1.9, head: -1.9, wide: 0.95, door: 1.0 };
export const STARS = row(S, Math.PI / 2, {
  id: 'coast-starhouse', name: 'The House of Stars', within: 'Within a house at Portclare', seed: 37312, door: { x: 369.8, z: 635.2, y: 4.7, yaw: out(2.34) }, keep: [{ id: 'hearth', x: 1.5, z: -2.6, yaw: 0, does: 'tend' }, { id: 'table', x: 0.2, z: 0.3, yaw: Math.PI, does: 'sit' }],
  build(K) {
    lit(K, S, [[1, 1, -3, 2.6]]); house(K, { ...S, sky: 0, damp: 0.75, win: { s: [[-1.6, -0.5, 1.0, 2.1, 'open']], e: [[0.4, 1.3, 1.1, 2.1, 'open']] }, winUp: { s: [[-0.5, 0.5, 3.8, 4.8, 'open']], n: [[-0.45, 0.45, 3.8, 4.7, 'open']] }, ink: P.blue }); hearth(K, 'n', -S.Z, 1.0, { hw: 0.95, top: S.h - 0.2, r: 0.7 });
    K.on(0.4, 0, 1.0).table(0, 0, 1.0, 0.45, 0.76); K.bench(0, 0.75, 0.95, 0.16, 0.44); K.stool(-0.5, -0.75, 0.45); K.stool(0.35, -0.75, 0.45); for (let i = 0; i < 6; i++) K.plate(-0.75 + (i % 3) * 0.7, 0.76, i < 3 ? -0.22 : 0.22, i === 1 ? 1 : 0); K.candle(0.1, 0.76, 0, 0.1); K.jug(-0.25, 0.76, 0.04, P.blue);
    K.side('e', S.X).shelves(-3.6, -1.6, 0, 0.26, [0.9, 1.35, 1.8], 0.3, (x, y, z, i) => { if (i % 3 === 0) K.jug(x, y, z, W.clay); else if (i % 3 === 1) K.mug(x, y, z); }); K.on(0, 0, 0).strand([-2.4, 2.3, -3.2], [3.4, 2.2, -1.2], 0.01, W.rope); for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.13, x = -2.4 + 5.8 * t, z = -3.2 + 2 * t; K.M.ink([P.sail, P.blue, P.salt, P.red][i % 4], SURF.cloth, 0.05); for (const n of [1, -1]) K.Q([x - 0.22, 2.28, z - 0.08 + 0.004 * n], [x + 0.22, 2.26, z + 0.08 + 0.004 * n], [x + 0.2, 1.75, z + 0.08 + 0.004 * n], [x - 0.2, 1.75 + 0.05 * (i % 2), z - 0.08 + 0.004 * n], [-0.3 * n, 0, n]); } K.on(0, 0, 0).barrel(3.05, 3.6, 0.3, 0.8);
    K.side('w', -S.X); K.pale(2.9, 1.65, 0.36, 0.26); K.on(0, 0, 0); /* four beds, and over them the sky */
    cot(K, -0.9, -2.95, S.h, 0, P.blue, 0.42); cot(K, 0.4, -2.95, S.h, 0, P.red, 0.42); cot(K, 2.8, -2.95, S.h, 0, P.green, 0.42); cot(K, 2.6, 0.2, S.h, 0, P.sail, 0.6); K.on(0, 0, 0).rug(0.5, 0.3, 0.9, 0.7, 0x44506a, 0xb09a62); K.on(0, 0, 0);
    const N = [S.ridge - S.eave, S.X], len = Math.hypot(...N), at = (e, u, v, d = 0.05) => [e * (S.X - v / len * S.X) - e * d * N[0] / len, S.eave + v / len * N[0] - d * N[1] / len, u]; for (const e of [-1, 1]) { K.M.ink(0x26365a, SURF.plaster, 0.03); K.Q(at(e, -S.Z, 0), at(e, S.Z, 0), at(e, S.Z, len), at(e, -S.Z, len), [-e, -1.6, 0]); const star = (u, v, r) => { K.M.ink(0xe9d9a0, SURF.plain, 0.05); const A = at(e, u, v, 0.07); for (let i = 0; i < 4; i++) { const p = i * 1.571, q = p + 1.571, m = p + 0.785, f = (g, k) => at(e, u + Math.cos(g) * k, v + Math.sin(g) * k, 0.07); K.Q(A, f(p, r), f(m, r * 0.32), f(q, r), [-e, -1.6, 0]); } }; const list = e < 0 ? [[-2.6, 1.0, 0.1], [-2.1, 1.7, 0.16], [-1.5, 2.2, 0.1], [-0.8, 2.3, 0.13], [-0.3, 1.8, 0.09], [0.4, 1.7, 0.12], [0.9, 2.4, 0.18]] : [[-3, 2.4, 0.12], [-2.2, 2.9, 0.09], [-1.7, 1.9, 0.2], [-0.9, 1.3, 0.1], [-0.1, 1.6, 0.14], [0.6, 1.1, 0.1], [1.4, 1.5, 0.12], [1.9, 2.4, 0.16]]; list.forEach((s, i) => { star(...s); if (i) { K.M.ink(0x8f8f86, SURF.plain, 0); K.strand(at(e, list[i - 1][0], list[i - 1][1], 0.06), at(e, s[0], s[1], 0.06), 0.006); } }); for (let i = 0; i < 46; i++) star(-S.Z + 0.2 + ((i * 2.399) % (2 * S.Z - 0.4)), 0.2 + ((i * 1.618 + (e > 0 ? 0.7 : 0)) % (len - 0.5)), 0.03 + 0.012 * (i % 3)); }
    K.lamp(0.8, S.h + 1.95, 0.9, 1.6, 7); return { chests: [K.chest('starhouse', 0.8, 3.6, S.h, 0, {})] };
  },
  jumps: () => ({ 'coast-starhouse': { name: 'Portclare: the house of stars', what: 'upstairs in a small full house in the evening: four beds, and the night sky painted on the roof over them by somebody who had steered by it', hour: 20.2, zone: 'coast-starhouse', say: 'Look up.', at: inside(STARS, 0.6, 2.2, 0), y: S.h, setup() {} } }),
});

/* ---- the gulls' house */
/* where one comes out of its skylight: Portclare's own roof */
export const ROOF = { x: 329.68, z: 733.2, y: 17.95, yaw: Math.PI };
const V = { X: 2.55, Z: 3.55, h: 2.9, eave: 4.6, ridge: 6.7, e: 1, foot: 1.7, head: -1.8, wide: 0.85, door: -0.7 };
export const GULLS = row(V, 0, {
  id: 'coast-gullhouse', name: 'The Gulls’ House', within: 'Within a house at Portclare', seed: 37313, door: { x: 329.68, z: 738.5, y: 7.33, yaw: out(0) }, keep: [{ id: 'chair', x: -1.2, z: -0.7, yaw: Math.PI * 0.8, does: 'sit' }],
  build(K) {
    lit(K, V); house(K, { ...V, damp: 0.4, win: { s: [[0.2, 1.3, 1.0, 2.1, 'open']], w: [[-0.6, 0.4, 1.1, 2.0, 'board']] }, winUp: { s: [[-0.5, 0.5, 3.8, 4.7, 'open']], n: [[-0.45, 0.45, 3.8, 4.7, 'open']] }, sky: 3, ink: P.red }); hearth(K, 'w', -V.X, 1.6, { hw: 0.8, top: V.h - 0.2, r: 0.6 });
    K.on(-1.2, 0, -0.7, Math.PI * 0.8).chair(0, 0, 0, { arms: true, ink: P.red }); K.side('w', -V.X); K.pale(1.2, 1.7, 0.3, 0.36); K.on(-1.4, 0, -2.7).table(0, 0, 0.7, 0.4, 0.76); K.candle(0.3, 0.76, 0, 0.12); K.plate(-0.2, 0.76, 0.05, 1); K.mug(-0.5, 0.76, -0.1); K.side('n', -V.Z).pegs(0.1, 1.4, 1.75, 0.4, (i, x, y) => { K.M.ink([P.tar, P.blue, P.tan][i % 3], SURF.cloth, 0.05); K.b(x - 0.15, x + 0.15, y - 0.95, y - 0.03, 0.05, 0.14); });
    /* upstairs is theirs: a ladder to the skylight, nests in the eaves, buckets under where it leaks */
    K.on(0, 0, 0); const straw = (x, z, y) => { K.M.ink(P.rope, SURF.cloth, 0.15); for (let i = 0; i < 11; i++) { const a = i * 0.571; K.M.box(x + Math.cos(a) * 0.24, y + 0.05 + 0.015 * (i % 3), z + Math.sin(a) * 0.24, 0.13, 0.03, 0.035, -a + 1.57 + 0.3 * (i % 2)); } K.M.ink(0x8e927e, SURF.plain, 0.12); for (const [a, b] of [[0.05, 0], [-0.07, 0.05]]) K.M.drum(x + a, y + 0.03, z + b, 0.045, 0.02, 0.09, 7); }; straw(-2.0, -2.9, V.h); straw(-2.05, 0.6, V.h); straw(-1.4, 3.0, V.h); K.bucket(-0.9, -0.6, V.h, 0.18, 0.28, true); K.bucket(-0.1, 2.0, V.h, 0.18, 0.28, true); K.M.ink(P.salt, SURF.plain, 0.1); for (let i = 0; i < 22; i++) K.M.box(-2.2 + (i * 0.618 % 1) * 3.4, V.h + 0.004, -3.2 + (i * 0.377 % 1) * 6.2, 0.03 + 0.012 * (i % 3), 0.003, 0.025, i);
    K.ladder(-0.7, V.h, V.h + 3.0, -1.9, -2.7); K.on(0, 0, 0); K.lamp(-0.3, 2.15, 0.2, 0.3, 6); K.lamp(-0.3, V.h + 2.6, 1.0, 0.7, 6);
    return { chests: [K.chest('gulls', -0.6, 3.0, V.h, 0, {})] };
  },
  doors() { return twoWays(this, { up: { x: ROOF.x, z: ROOF.z, y: ROOF.y, yaw: ROOF.yaw }, hatch: [-0.7, -1.7, V.h, Math.PI], out: 'Climb out on the roof', back: 'Climb in by the skylight' }); },
  jumps: () => ({ 'coast-gullhouse': { name: 'Portclare: the gulls’ house', what: 'upstairs in the highest house in Portclare, in the morning. The gulls have the top floor. The ladder goes out on the roof', hour: 8.2, zone: 'coast-gullhouse', say: 'Climb the ladder and go out on the roof.', at: inside(GULLS, -0.9, 1.4, 0), y: V.h, setup() {} } }),
});

/* ---- the shut house */
const Q = { X: 2.7, Z: 3.7, h: 2.8, eave: 4.6, ridge: 6.6, e: -1, foot: 1.5, head: -2.0, wide: 0.9, door: 0.5 }, SHUT = 'coast:rooms-port:shut-house';
export const EMPTY = row(Q, Math.PI / 2, {
  id: 'coast-shuthouse', name: 'The Shut House', within: 'Within a house at Portclare', seed: 37314, air: 0.35, door: { x: 398.6, z: 754.7, y: 2.67, yaw: out(-1.56) }, keep: [],
  build(K) {
    lit(K, Q); house(K, { ...Q, damp: 1.45, win: { s: [[-1.4, -0.4, 1.0, 2.1, 'board']], e: [[-0.6, 0.6, 1.0, 2.1, 'shut']] }, winUp: { s: [[-0.5, 0.5, 3.75, 4.6, 'shut']], n: [[-0.45, 0.45, 3.75, 4.6, 'board']] }, ink: P.tar }); hearth(K, 'n', -Q.Z, 0.7, { hw: 0.85, top: Q.h - 0.2, r: 0, fire: false });
    sheeted(K, 1.0, 0.4, 0, 0.9, 0.5, 0.8, 0); sheeted(K, 0.0, -1.5, 0, 0.34, 0.34, 1.05, 0.4, 0.48); sheeted(K, 1.6, -1.7, 0, 0.34, 0.34, 1.05, -0.5, 0.48); sheeted(K, 2.25, 2.6, 0, 0.35, 0.7, 1.9, 0); K.side('e', Q.X); for (const [x, y, w, h] of [[-2.2, 1.7, 0.3, 0.38], [1.5, 1.75, 0.22, 0.3], [2.1, 1.6, 0.2, 0.2]]) K.pale(x, y, w, h); K.on(0, 0, 0);
    /* upstairs: a bed still made, a cradle under its own small sheet, and what they left */
    cot(K, 1.9, -2.55, Q.h, 0, P.salt, 0.55); sheeted(K, 0.55, -2.7, Q.h, 0.28, 0.45, 0.55, 0); sheeted(K, 2.2, 0.6, Q.h, 0.32, 0.6, 1.2, 0); K.ink(P.red, SURF.wood, 0.05); K.on(0.55, Q.h, -1.5, 0.5); K.b(-0.02, 0.02, 0.05, 0.24, -0.12, 0.12); K.b(-0.1, 0.1, 0.02, 0.05, -0.16, 0.16); K.on(0, 0, 0); K.crate(-0.2, 3.1, Q.h, 0.35, 0.4, 0.1);
    K.lamp(0.6, 2.0, 1.8, 0.3, 5); K.lamp(0.6, Q.h + 2.2, -0.5, 0.8, 6); return { chests: [K.chest('shuthouse', 1.2, 3.0, Q.h, 0, { reach: 2 })] };
  },
  doors() {
    const s = this.stand, d = this.door;
    return [
      { id: this.id + ':in', zone: 'coast', x: d.x, z: d.z, y: d.y, r: 1.9, door: true, label: '', when() { this.label = locked(SHUT) ? 'Pick the lock' : 'Go in: The Shut House'; return true; }, act: (q, play) => { if (locked(SHUT)) pick(SHUT, 1); else play.enterZone('coast-shuthouse', { x: s[0], z: s[1], yaw: s[2], y: 0, name: 'The Shut House' }); } },
      { id: this.id + ':out', zone: this.id, x: s[0], z: s[1], y: 0, r: 1.4, door: true, label: 'Go out to the street', act: (q, play) => play.enterZone('coast', { x: d.x, z: d.z, yaw: d.yaw, y: d.y, name: 'Portclare' }) },
    ];
  },
  jumps: () => ({ 'coast-shuthouse': { name: 'Portclare: the shut house', what: 'the street before a house that has been locked up, in the afternoon, with six lockpicks. Its people went and did not come back; everything is under sheets', hour: 15.6, zone: 'coast', say: 'The door before you is locked. Pick it.', at: [398.6, 754.7, out(-1.56) + Math.PI], y: 2.67, setup() { give('lockpick', 6, true); } } }),
});
void say; void G;
