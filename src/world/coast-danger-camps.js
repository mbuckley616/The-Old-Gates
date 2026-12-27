/* The three outlaws' camps of the Gilded Coast (Session 3755), each somebody's before it was theirs: a wagon that never came
   down the scarp road, a supper laid for people who ran, and a wood where the deer are the Crown's. A camp is a band
   (actors/band.js): touch one of it and the rest come. Every number is a first guess */
import { Site, WOOD, DARK, IRON, beam, SURF } from './coast-danger-kit.js';
import { CART, PICNIC, POACH } from './coast-danger-plan.js';
import { TAU } from '../core/util.js';

/* `who`: [kind, u, w, which way it looks, more]; the camp's frame, its open side toward -w */
const men = (at, id, list) => list.map(([kind, u, w, t, more], i) => { const c = Math.cos(at.yaw), s = Math.sin(at.yaw); return { id: `coast:danger:${id}:${i}`, kind, x: at.x + u * c + w * s, z: at.z - u * s + w * c, yaw: at.yaw + t, band: 'cd-' + id, ...more }; });
export const CAMP_FOES = [
  ...men(CART, 'cart', [['bandit', -1.9, 1.7, 2.6, { shield: true, weapon: 'axe' }], ['bandit', 2.0, 0.6, 1.4], ['bandit', 5.4, -3.6, 0.2], ['archer', -6.4, -3.0, 0.5]]),
  ...men(PICNIC, 'picnic', [['bandit', -2.7, 0.3, -1.6], ['bandit', 1.0, 2.7, 0.2, { weapon: 'axe' }], ['bandit', 3.4, -2.2, 0.9, { shield: true }], ['archer', 6.2, 3.6, 0.4]]),
  ...men(POACH, 'poach', [['bandit', 1.8, 1.2, 1.0, { weapon: 'axe' }], ['bandit', -3.6, -1.0, -0.6], ['archer', 5.2, 4.6, 0.3]]),
];

/* on the bare down there is no lee but what one brings: the wagon stands across the wind and they live behind it */
function cart(zone) {
  const S = new Site('cart', CART, zone, 37551), M = S.M; S.fire(0, 0, true); S.wagon(0.6, 4.6, 1.5, 2, 0x9a8d70);
  S.lean(-5.2, 2.6, 1.9, 0x6d5a45); S.roll(-1.9, 2.4, 0.4, 0x5a3a30); S.roll(3.0, 2.2, -0.5, 0x3f4a3c); S.log(-0.2, -1.9, 0.1); S.log(2.1, -0.9, 1.2, 0.7);
  /* what it was carrying: wine for the capital. One is broached and one is empty */
  for (const [u, w] of [[5.0, 3.4], [5.7, 3.0], [5.2, 2.6]]) S.cask(u, w); S.cask(5.4, 1.4, 1, 0.5); S.cask(-3.4, -3.4, 1, 2.0); { const P = S.put(5.3, 3.0, 0, 0.86); void P; }
  S.crate(4.4, 5.9, 0.42, 0.3); S.crate(5.4, 6.3, 0.36, 0.9); S.crate(4.5, 5.9, 0.28, 0.7, 0.84); S.sack(-6.6, 0.6); S.sack(-6.2, 0.1, 0.85); S.sack(3.9, 6.8);
  /* the King's own signpost, pulled up for firewood: half of it is burnt */
  { const P = S.put(-2.2, -0.9, 0.7); M.ink(WOOD[2], SURF.wood, 0.1); beam(M, P(-0.2, 0.09, -1.3), P(0.1, 0.09, 1.2), 0.15, 0.15); M.ink(0xcfc4a4, SURF.wood, 0.05); S.box(P, 0.5, 0.05, -0.7, 0.6, 0.03, 0.16, 0.1); M.ink(0x1e1a17, SURF.wood, 0.1); beam(M, P(0.1, 0.09, 1.2), P(0.12, 0.1, 1.6), 0.14, 0.14); }
  S.chest(-3.6, 4.4, 0.2, { reach: 1, lock: 1 }); return S;
}
/* a party from the capital had come out to eat on the grass. The cloth, the plate and the candlestick are as they left them */
function picnic(zone) {
  const S = new Site('picnic', PICNIC, zone, 37552), M = S.M, h = (u, w, up = 0) => { const q = S.W(u, w); return [q[0], S.g(u, w) + up, q[1]]; };
  M.ink(0xe6dfcd, SURF.cloth, 0.03); const n = 6, X = 1.9, Z = 1.35, at = (i, j) => { const u = -X + 2 * X * i / n, w = -Z + 2 * Z * j / n, e = !i || !j || i === n || j === n; return h(u + (e ? 0.12 * Math.sin(i * 2.1 + j) : 0), w + (e ? 0.1 * Math.cos(j * 2.3 + i) : 0), e ? 0.03 : 0.075); }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  const dish = (u, w, r, hex, up = 0.08) => { const p = h(u, w, up); M.ink(hex, SURF.plain, 0.04).drum(p[0], p[1], p[2], r * 0.6, r, 0.035, 12); }; for (const [u, w] of [[-1.3, -0.7], [-1.2, 0.6], [0.1, -0.8], [1.3, 0.7], [1.25, -0.6]]) dish(u, w, 0.16, 0xf0ece0); dish(0.1, 0.1, 0.34, 0xb9b6ae);
  { const p = h(0.1, 0.1, 0.1); M.ink(0xa8683a, SURF.plain, 0.1).drum(p[0], p[1], p[2], 0.2, 0.12, 0.16, 9); for (const [u, w, c] of [[-0.55, 0.35, 0x24402c], [-0.4, 0.5, 0x24402c], [0.7, 0.2, 0x3a1c22]]) { const q = h(u, w, 0.08); M.ink(c, SURF.plain, 0.05).drum(q[0], q[1], q[2], 0.05, 0.05, 0.2, 8, false).drum(q[0], q[1] + 0.2, q[2], 0.045, 0.018, 0.12, 8); } }
  { const p = h(-0.5, -0.35, 0.08); M.ink(0xc9a24a, SURF.gilt, 0.03).drum(p[0], p[1], p[2], 0.12, 0.1, 0.03, 10).drum(p[0], p[1], p[2], 0.02, 0.02, 0.34, 6); const W = S.put(-0.5, -0.35, 0, 0.36); beam(M, W(-0.16, 0, 0), W(0.16, 0, 0), 0.025, 0.025); for (const e of [-0.16, 0, 0.16]) { const q = W(e, 0, 0); M.ink(0xc9a24a, SURF.gilt, 0.03).drum(q[0], q[1], q[2], 0.03, 0.04, 0.04, 7).ink(0xf2ead2, SURF.plain, 0.02).drum(q[0], q[1] + 0.04, q[2], 0.016, 0.016, 0.1, 6); } }
  /* cushions, a hamper open on its side, a chair, and a parasol the wind has had */
  for (const [u, w, c, t] of [[-2.5, -0.9, 0x7a2f3a, 0.3], [2.4, 0.3, 0x2f4a6a, 1.0], [0.2, -1.95, 0x8a6a2c, 0.1], [-0.7, 1.9, 0x7a2f3a, 0.8]]) { const P = S.put(u, w, t); M.ink(c, SURF.cloth, 0.05); S.box(P, 0, 0.07, 0, 0.3, 0.08, 0.3); }
  { const P = S.put(2.9, 1.5, 0.5); M.ink(0x9a7b48, SURF.thatch, 0.12); S.box(P, 0, 0.2, 0, 0.42, 0.21, 0.28); S.box(P, 0, 0.36, 0.42, 0.42, 0.03, 0.26); S.solid(P, 0, 0, 0.42, 0.28, -1, 0.42); }
  { const P = S.put(-3.9, -2.4, 0.8), r = 0.95, c = P(0, 0.62, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU, rim = (t) => P(Math.cos(t) * r, 0.66 + Math.sin(t) * r * 0.92, -0.42 + Math.sin(t) * 0.12), top = P(0, 0.72, 0.05); M.ink(i % 2 ? 0xd8cfb8 : 0x9c3f48, SURF.cloth, 0.03).tri(rim(a), rim(b), top).tri(rim(b), rim(a), top); } M.ink(DARK, SURF.wood, 0.05); beam(M, c, P(0, 0.35, -1.3), 0.035, 0.035); }
  /* and what the four have added: their own fire, let go out, a shelter, somebody's coach door for a table */
  S.fire(4.6, 0.4, false); S.lean(6.6, 0.4, -1.2, 0x74705c); S.lean(2.2, 5.6, 3.0, 0x8a7a5c); S.roll(5.0, 3.0, 0.7, 0x4a4030); S.log(4.2, -1.2, 0.3, 0.7); S.cask(-3.4, 2.6); S.sack(-4.0, 2.1); { const P = S.put(-4.9, 0.2, 0.4); M.ink(0x5c1f28, SURF.wood, 0.05); S.box(P, 0, 0.52, 0, 0.75, 0.04, 0.5); M.ink(0xb89a4a, SURF.gilt, 0.03); S.box(P, 0, 0.565, 0, 0.18, 0.006, 0.18, 0.78); M.ink(WOOD[0], SURF.wood, 0.1); for (const e of [-0.5, 0.5]) S.box(P, e, 0.23, 0, 0.16, 0.24, 0.3); S.solid(P, 0, 0, 0.75, 0.5, -1, 0.56, true); }
  S.chest(-1.2, 4.6, 0.1, { reach: 1 }); return S;
}
/* in the high wood: a hart hung to bleed, hides stretched to dry, and a rack over the smoke */
function poach(zone) {
  const S = new Site('poach', POACH, zone, 37553), M = S.M; S.fire(0, 0, true); S.lean(-5.0, 2.2, 1.9, 0x5a5a3e); S.lean(0.6, 5.6, 3.05, 0x6d5a45); S.log(-1.6, 1.4, 0.9); S.log(1.9, -0.9, 1.9, 0.7); S.roll(-3.0, 4.2, 0.6, 0x4a3a2c);
  const pole = (P, a, c, h) => { beam(M, P(a, -0.5, c), P(a, h, c), 0.12, 0.12, { yaw: P.yaw }); const q = P.F(a, c); zone.circle(q[0], q[1], 0.12, P.y - 1, P.y + h); };
  { const P = S.put(5.6, 0.4, 1.2); M.ink(DARK, SURF.wood, 0.1); pole(P, -1.7, 0, 2.7); pole(P, 1.7, 0, 2.7); beam(M, P(-2.0, 2.62, 0), P(2.0, 2.62, 0), 0.12, 0.12);
    const hart = (a, k, c) => { const D = (y, r, r2, h2) => { const q = P(a, y, 0); M.drum(q[0], q[1], q[2], r, r2, h2, 9, true, 0.8); }; M.ink(c, SURF.cloth, 0.1); D(2.0 * k - 0.35, 0.2, 0.14, 0.42); D(1.12 * k, 0.17, 0.21, 0.55 * k); D(0.92 * k, 0.09, 0.17, 0.24); beam(M, P(a, 1.0 * k, 0), P(a + 0.1, 0.62 * k, 0.12), 0.13, 0.16); beam(M, P(a + 0.1, 0.66 * k, 0.1), P(a + 0.12, 0.42 * k, 0.32), 0.1, 0.13); for (const e of [-1, 1]) { beam(M, P(a + e * 0.09, 1.95 * k, 0), P(a + e * 0.16, 2.6, 0), 0.06, 0.08); beam(M, P(a + e * 0.1, 1.15 * k, 0.05), P(a + e * 0.16, 0.55 * k, 0.22), 0.05, 0.05); } M.ink(0xd8ccb0, SURF.cloth, 0.05); beam(M, P(a, 1.75 * k, 0.17), P(a, 1.25 * k, 0.18), 0.12, 0.05); };
    hart(-0.7, 1, 0x7a5636); hart(0.75, 0.86, 0x86603c); }
  for (const [u, w, t, c] of [[-1.2, -5.2, 0.15, 0x9a7048], [1.6, -5.6, -0.2, 0x7e5a3a]]) { const P = S.put(u, w, t); M.ink(DARK, SURF.wood, 0.1); pole(P, -0.95, 0, 2.0); pole(P, 0.95, 0, 2.0); for (const y of [0.35, 1.9]) beam(M, P(-1.1, y, 0), P(1.1, y, 0), 0.08, 0.08); M.ink(c, SURF.cloth, 0.1); const o = [[-0.7, 0.5], [-0.35, 0.72], [0, 0.45], [0.35, 0.72], [0.7, 0.5], [0.55, 1.15], [0.75, 1.75], [0.25, 1.6], [0, 1.82], [-0.25, 1.6], [-0.75, 1.75], [-0.55, 1.15]].map(([a, y]) => P(a, y, 0)), m = P(0, 1.15, 0.02); for (let i = 0; i < 12; i++) { const a = o[i], b = o[(i + 1) % 12]; M.tri(a, b, m).tri(b, a, m); } zone.box(P.x, P.z, 1.0, 0.08, P.yaw, P.y - 1, P.y + 1.95); }
  S.cask(-2.6, -2.6, 0.9); S.sack(3.6, 3.6); S.crate(3.4, 4.4, 0.36, 0.5); { const P = S.put(-2.0, -2.0); M.ink(IRON, SURF.plain, 0.05); void P; }
  S.chest(-3.2, 6.0, 0.3, { reach: 1 }); return S;
}
export const buildCamps = (g, zone, out) => [cart, picnic, poach].forEach((f) => f(zone).out(g, out));
