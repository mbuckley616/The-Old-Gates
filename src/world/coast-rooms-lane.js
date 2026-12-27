/* global THREE */
/* The Gilded Coast, piece 20 (Session 3734): what the rooms of the old town share. A roof seen from under, a plain bed, a cat; and
   what is owed out of doors to houses the town made with one door each: the second door, in a side wall. Each takes the kit
   (`Port`, coast-rooms-kit.js) first and draws in the frame it is called in */
import { Port, SURF, C, W, roll } from './coast-rooms-kit.js';
import { street } from './coast-rooms-houses.js';

/* how high the boards of a pitched roof are over a place `v` metres from its ridge */
export const pitch = (H) => { const half = (H.ridge === 'z' ? H.w : H.d) / 2; return (v) => H.E + (H.top - H.E) * (1 - Math.min(1, Math.abs(v) / half)) - 0.2; };
/* a pitched roof from under: the gables over the eaves, boards, rafters, a ridge beam. Drawn as if the ridge ran along z */
export function rafters(K, H, hx, hz, { wall = C.lime2, boards = 0x8a7452, wood = W.oak3, step = 0.8 } = {}) {
  const Z = H.ridge === 'z', a = Z ? hx : hz, l = Z ? hz : hx, up = pitch(H), { E } = H; K.sub(0, 0, 0, Z ? 0 : Math.PI / 2, () => {
    for (const s of [-1, 1]) K.sub(0, 0, s * l, s > 0 ? Math.PI : 0, () => K.shellOf(() => { K.M.ink(wall, SURF.plaster, 0); const n = 8; for (let i = 0; i < n; i++) { const p = -a + 2 * a * i / n, q = p + 2 * a / n; for (const [z, d] of [[0, 1], [-0.3, -1]]) K.Q([p, E, z], [q, E, z], [q, Math.max(E, up(q) + 0.1), z], [p, Math.max(E, up(p) + 0.1), z], [0, 0, d]); } }));
    const n = 5, m = Math.round(2 * l / 0.85), k = Math.round(2 * l / step); for (const s of [-1, 1]) {
      K.shellOf(() => { K.M.ink(boards, SURF.wood, 0); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = s * a * i / n, q = s * a * (i + 1) / n, c = -l + 2 * l * j / m, d = c + 2 * l / m; K.Q([p, up(p), c], [q, up(q), c], [q, up(q), d], [p, up(p), d], [-s * 0.5, -1, 0]); K.Q([p, up(p) + 0.14, c], [q, up(q) + 0.14, c], [q, up(q) + 0.14, d], [p, up(p) + 0.14, d], [s * 0.5, 1, 0]); } });
      K.ink(wood, SURF.wood, 0.08); for (let j = 0; j <= k; j++) { const z = -l + 0.12 + (2 * l - 0.24) * j / k; K.beam([0, up(0) - 0.08, z], [s * a, up(a) - 0.08, z], 0.09, 0.14); } K.beam([s * a * 0.52, up(a * 0.52) - 0.18, -l], [s * a * 0.52, up(a * 0.52) - 0.18, l], 0.12, 0.15); }
    K.ink(W.oak, SURF.wood, 0.05); K.beam([0, up(0) - 0.12, -l], [0, up(0) - 0.12, l], 0.14, 0.22); }); return K;
}
/* a plain bed, its head to -z: boards, a mattress, a blanket with a stripe. `n` pillows */
export function cot(K, x, z, { hw = 0.45, hl = 0.98, ink = C.sage, stripe = C.sail, top = 0.46, wood = W.oak3, head = 0.9, y = 0, n = 1, legs = true } = {}) {
  return K.sub(x, y, z, 0, () => { K.ink(wood, SURF.wood, 0.07); if (legs) for (const a of [-1, 1]) { K.b(a * hw - 0.035, a * hw + 0.035, 0, head, -hl - 0.035, -hl + 0.035); K.b(a * hw - 0.035, a * hw + 0.035, 0, top + 0.12, hl - 0.035, hl + 0.035); } for (const a of [-1, 1]) K.b(a * hw - 0.018, a * hw + 0.018, top - 0.24, top - 0.09, -hl, hl); if (legs) K.b(-hw, hw, top - 0.1, head - 0.06, -hl - 0.018, -hl + 0.018); K.b(-hw, hw, top - 0.24, top + 0.04, hl - 0.018, hl + 0.018);
    K.ink(C.sail, SURF.cloth, 0.04); K.b(-hw + 0.02, hw - 0.02, top - 0.2, top - 0.02, -hl + 0.03, hl - 0.03, 0.9); for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * (2 * hw / n), w = Math.min(0.3, hw / n - 0.05); K.b(c - w, c + w, top - 0.02, top + 0.08, -hl + 0.06, -hl + 0.36, 0.9); }
    K.ink(ink, SURF.cloth, 0.05); K.sheet([-hw - 0.012, top + 0.01, -hl + 0.52], [2 * hw + 0.024, 0, 0], [0, 0, hl * 2 - 0.56], [0, 1, 0], 0.5); for (const a of [-1, 1]) K.sheet([a * (hw + 0.022), top + 0.01, -hl + 0.52], [0, 0, hl * 2 - 0.56], [0, -0.22, 0], [a, 0, 0], 0.5); K.ink(stripe, SURF.cloth, 0.03); for (const t of [0.6, 1.3]) K.b(-hw - 0.016, hw + 0.016, top + 0.008, top + 0.018, -hl + t, -hl + t + 0.09, 1); K.top(-hw, hw, top, -hl, hl); });
}
/* a cat asleep, curled nose to tail, about its own middle; `s` its size */
export function cat(K, x, y, z, yaw = 0.7, ink = 0x35302c, s = 1, white = null) { return K.sub(x, y, z, yaw, () => { const B = (a, b, c, r, k = ink) => K.ball(a * s, b * s, c * s, r * s, k, SURF.cloth, 9); B(0, 0.085, 0, 0.115); B(0.1, 0.08, 0.05, 0.1); B(-0.09, 0.08, 0.06, 0.09); B(0.16, 0.1, 0.13, 0.062); if (white !== null) { B(0.2, 0.085, 0.165, 0.034, white); B(0.09, 0.05, 0.13, 0.05, white); } K.M.ink(ink, SURF.cloth, 0.03); for (const e of [-1, 1]) K.T([(0.13 + e * 0.035) * s, 0.145 * s, 0.13 * s], [(0.17 + e * 0.035) * s, 0.145 * s, 0.13 * s], [(0.15 + e * 0.04) * s, 0.195 * s, 0.125 * s], [0, 0, 1]); K.bend(Array.from({ length: 9 }, (_, i) => { const a = 2.4 + i * 0.3; return [Math.cos(a) * 0.19 * s, 0.03 * s, (Math.sin(a) * 0.17 + 0.05) * s]; }), 0.035 * s, 0.035 * s); }); }
/* a scallop's shell on a thread, or on a wall with `flat`: a fan of ribs, seen from both sides */
export function scallop(K, x, y, z, s = 0.06, yaw = 0, ink = 0xe2cdb4, thread = 0) { return K.sub(x, y, z, yaw, () => { const { M } = K, n = 6, P = (i, r = 1) => { const a = (i / n - 0.5) * 2.5; return [Math.sin(a) * s * r, -Math.cos(a) * s * 1.05 * r - 0.0, 0.004 * (i % 2)]; }; for (let i = 0; i < n; i++) { M.ink(ink, SURF.plain, 0); M.col.multiplyScalar(i % 2 ? 1.06 : 0.82); K.T([0, 0, 0], P(i), P(i + 1), [0, 0, 1]); } M.ink(ink, SURF.plain, 0.02).box(0, 0.004, 0, s * 0.24, s * 0.1, 0.004); if (thread) { M.ink(C.rope, SURF.plain, 0); K.b(-0.0015, 0.0015, 0, thread, -0.0015, 0.0015, 1); } }); }
/* a round face on a wall, in its frame */
export function disc(K, x, y, z, r, ink, surf = SURF.plain, n = 20) { K.M.ink(ink, surf, 0); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; K.T([x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], [0, 0, 1]); } return K; }
/* the kit out of doors, in the metres of a house as it stands in its street; `mesh` puts what it drew there */
export function outdoors(H, zone, seed, fn, g, name) { const S = street(H), K = new Port(zone, S, seed, 'sun'); K.o = [S.x, S.F, S.z, S.yaw]; K.at(...K.o); fn(K); g.add(K.M.mesh(name)); return K; }
/* a door in a side wall (`side` 'L' or 'R', at `z` along it), as seen from the street: a stone surround proud of the wall, a hood of
   tiles, planks. `over`: the surround is a slab that takes in the window the street drew there. `base` how far down its step goes */
export function sideDoor(K, H, side, z, { ink = C.sea, base = -0.2, hw = 0.43, over = false, reach = 0.55 } = {}) {
  const s = side === 'L' ? -1 : 1; return K.sub(s * H.w / 2, 0, z, s * Math.PI / 2, () => { const h = 2.02, q = over ? 0.17 : 0, d = q + 0.11; /* over an old window the door stands out past its sill */ K.ink(C.stone, SURF.slab, 0.05); const w = over ? 0.76 : hw + 0.17, t = over ? 2.62 : h + 0.2; K.b(-w, -hw, base, t, 0, d); K.b(hw, w, base, t, 0, d); K.b(-hw, hw, h, t, 0, d);
    for (let i = 0; i < 5; i++) { K.ink(ink, SURF.wood, 0.12); K.b(-hw + 2 * hw * i / 5 + 0.004, -hw + 2 * hw * (i + 1) / 5 - 0.004, 0.0, h, 0.0, q + 0.045); } K.ink(W.iron2, SURF.plain, 0.04); for (const y of [0.35, 1.55]) K.b(-hw, hw - 0.12, y, y + 0.06, q + 0.045, q + 0.056); K.M.ink(W.iron2, SURF.plain, 0.02).drum(hw - 0.1, 0.98, q + 0.07, 0.03, 0.03, 0.05, 8);
    K.ink(C.stone, SURF.slab, 0.05); K.b(-w - 0.05, w + 0.05, base, -0.005, 0, reach); K.top(-w - 0.05, w + 0.05, 0, 0, reach); K.solid(-w - 0.05, w + 0.05, base, -0.05, 0, reach); K.ink(0xa9603c, SURF.stone, 0.08); for (const e of [1, -1]) K.Q([-w - 0.08, t + 0.02, q + 0.42], [w + 0.08, t + 0.02, q + 0.42], [w + 0.08, t + 0.26, 0.0], [-w - 0.08, t + 0.26, 0.0], [0, e, 0.5]); K.ink(W.oak3, SURF.wood, 0.06); for (const e of [-1, 1]) K.beam([e * (w - 0.04), t - 0.3, q + 0.08], [e * (w - 0.04), t + 0.03, q + 0.38], 0.05, 0.05); });
}
/* the same door from inside, in the frame of its wall (K.face) */
export function sideLeaf(K, u, { hw = 0.43, ink = C.sea } = {}) { K.sub(u, 0, 0, 0, () => { K.door(0, 0, -0.02, hw, 2.02, { leaves: 1, ink, frame: W.oak }); K.solid(-hw - 0.1, hw + 0.1, 0, 2.1, -0.3, 0.03); }); return K; }
export { roll };
