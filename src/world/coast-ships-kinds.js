/* global THREE */
/* The Gilded Coast, piece 10: the ships themselves (Session 3726), each known from afar by her sails and her shape
   (docs/regions/the-sea.md: a red sail is the Crown's, a black one a raider's). Her own space: bow to -z, the water at y = 0.
     trader    short, round and high at both ends; cream canvas with a blue stripe, her deck piled with cargo, her hold open
     patrol    the Crown's: thirty-five metres, low and narrow, a long beak; two masts of red canvas edged with gold, a third behind
     fisher    twelve metres, open, one mast with a slanting yard; nets hung to dry
     barge     flat, square at both ends, a hut, and a mast that lies down for a bridge
     raider    black, and never near enough to see more of */
import { SURF } from './kit.js';
import { lerp, sat } from '../core/util.js';
import { Shape, make, steps, shrouds, rungs, chain, lantern, pennant, WD, CL } from './coast-ships-hull.js';

const step = (t, a, w = 0.03) => sat((t - a) / w), PI = Math.PI;
/* a box one stands on */
const stand = (b, x, z, hx, hz, yaw, y0, y1) => { if (b) { b.box(x, z, hx, hz, yaw, y0, y1); b.floor(x, z, hx, hz, yaw, y1); } };
const crate = (m, b, x, y, z, h, yaw = 0, hex) => { m.crate(x, y, z, h, yaw, hex); stand(b, x, z, h, h, yaw, y, y + 2 * h); };
const bale = (m, b, x, y, z, hx, hy, hz, yaw = 0, hex) => { m.bale(x, y, z, hx, hy, hz, yaw, hex); stand(b, x, z, hx, hz, yaw, y, y + 2 * hy); };
const cask = (m, b, x, y, z, k = 1, hex) => { m.cask(x, y, z, k, hex); if (b) { b.circle(x, z, 0.36 * k, y, y + 0.95 * k); b.floor(x, z, 0.27 * k, 0.27 * k, 0, y + 0.95 * k); } };
/* a rail on posts, across a deck's edge */
const bar = (m, b, x0, x1, z, y, hex) => { m.ink(0x33261b, WD).box((x0 + x1) / 2, y + 0.95, z, (x1 - x0) / 2, 0.05, 0.08); if (m.fine) { m.ink(hex, WD); const k = Math.max(1, Math.round((x1 - x0) / 0.42)); for (let i = 0; i <= k; i++) m.drum(lerp(x0 + 0.05, x1 - 0.05, i / k), y, z, 0.05, 0.035, 0.92, 5, false); } if (b) b.box((x0 + x1) / 2, z, (x1 - x0) / 2, 0.09, 0, y - 0.1, y + 0.95).soft = true; };
/* a stern of windows with lamps behind them, and its carving */
const windows = (m, z, y, n, gap, hx, hy, trim) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; m.ink(0xe4dbc6, WD).box(x, y, z + 0.03, hx + 0.13, hy + 0.13, 0.04); m.ink(0xffc766, SURF.window, 0).box(x, y, z + 0.07, hx, hy, 0.03); if (m.fine) m.ink(trim, WD).box(x, y, z + 0.1, 0.03, hy, 0.02).box(x, y, z + 0.1, hx, 0.03, 0.02); } };
const wheel = (m, b, y, z) => { m.ink(0x33261b, WD).box(0, y + 0.45, z, 0.1, 0.45, 0.14); if (m.fine) { const P = (a, r) => [Math.cos(a) * r, y + 0.98 + Math.sin(a) * r, z - 0.22]; m.ink(0x5c3f28, WD); for (let i = 0; i < 14; i++) m.spar(P(i / 14 * 2 * PI, 0.52), P((i + 1) / 14 * 2 * PI, 0.52), 0.045, 0.045, 5); for (let i = 0; i < 8; i++) m.spar(P(i / 8 * 2 * PI, 0.06), P(i / 8 * 2 * PI, 0.74), 0.026, 0.026, 4); m.ink(0xa57c2e, SURF.gilt).box(0, y + 0.98, z - 0.22, 0.09, 0.09, 0.08); } if (b) b.box(0, z - 0.1, 0.55, 0.25, 0, y, y + 1.6).soft = true; };

/* ---------------- the trader ---------------- */
const T = new Shape({ len: 26, beam: 9.4, fine: 3.4, full: 0.52, aft: 0.3, tuck: 2.4, keel: 2.6, rake: 0.9, over: 0.5,
  side: (t) => 4.1 + 0.35 * t * t + 1.05 * step(-t, 0.6, 0.05) + 2.1 * step(t, 0.4, 0.04) + (t < 0 ? 0.6 * Math.pow(-t, 4) : 0.3 * t * t), base: (t) => 4.1 + 1.1 * t * t,
  decks: [[-1, -0.6, 4.4], [-0.6, 0.4, 3.2], [0.4, 1, 5.2]], hold: { z0: -7.2, z1: 4.8, y: 0.5, hatch: [-4.6, -0.4, 1.2] },
  masts: [{ z: -9.0, h: 18, top: 11.6, r: 0.3, yards: [{ y: 8.6, w: 5.0 }, { y: 13.7, w: 3.6 }] }, { z: 1.7, h: 22.5, top: 14, r: 0.36, yards: [{ y: 10.2, w: 6.4 }, { y: 16.3, w: 4.5 }] }],
  section: [[0.94, 1], [0.99, 0.78], [1.03, 0.56], [1.0, 0.42], [0.74, 0.14], [0.05, 0]],
  ink: [0xcdbf97, 0x466370, 0x8d6136, 0x2a211a, 0x2a211a], cap: 0x33424a, trim: 0xa88a4c, deck: 0xac8d5e, inside: 0x7a5c3a, face: 0x9b7244, lines: [[1, 0.1, 0x9c8150], [2, 0.16, 0x4a3420], [3, 0.12, 0x4a3420]] });
const CREAM = 0xe6dbbd, BLUE = 0x55788a;
const cream = (u) => (Math.abs(u - 0.5) < 0.13 ? BLUE : CREAM);
export const trader = () => make('trader', T, { near: 170, draw(m, H, b) {
  const W = 3.2, Q = 5.2, F = 4.4, lines = [];
  for (const e of [-1, 1]) { steps(m, b, e * 2.75, 0.55, 2.5, W, 5.2, Q); steps(m, b, e * 2.4, 0.55, -6.2, W, -7.8, F); }
  bar(m, b, -2.15, 2.15, 5.28, Q, 0x9b7244); bar(m, b, -1.8, 1.8, -7.88, F, 0x9b7244); for (const e of [-1, 1]) bar(m, b, e > 0 ? 3.35 : -4.2, e > 0 ? 4.2 : -3.35, 5.28, Q, 0x9b7244);
  /* the hatch: its coaming on three sides, its boards stacked by it, the stair down */
  for (const e of [-1, 1]) { m.ink(0x5a4128, WD).box(e * 1.29, W + 0.2, -2.5, 0.09, 0.2, 2.1); stand(b, e * 1.29, -2.5, 0.09, 2.1, 0, W, W + 0.4); } m.ink(0x5a4128, WD).box(0, W + 0.2, -0.31, 1.38, 0.2, 0.09); stand(b, 0, -0.31, 1.38, 0.09, 0, W, W + 0.4);
  if (m.fine) { m.ink(0x8a6a42, WD, 0.12); for (let i = 0; i < 4; i++) m.box(0.1 * (i % 2), W + 0.05 + i * 0.09, 0.55 + 0.04 * i, 0.95, 0.04, 0.24); } stand(b, 0, 0.6, 0.98, 0.28, 0, W, W + 0.38);
  steps(m, b, 0, 0.62, -1.0, 0.5, -4.6, W, { rail: false });
  /* on deck: what she sells. Bales to port, crates and casks to starboard, all of it to be climbed on */
  bale(m, b, -3.2, W, -4.7, 0.95, 0.5, 0.65, 0.04, 0xb9a47a); bale(m, b, -3.1, W, -3.2, 0.95, 0.5, 0.65, -0.05, 0x9c6f56); bale(m, b, -3.2, W, -1.7, 0.95, 0.5, 0.65, 0.03, 0xb9a47a); bale(m, b, -3.25, W + 1.0, -4.0, 0.85, 0.45, 0.6, 0.1, 0x7e8f74); bale(m, b, -3.15, W + 1.0, -2.4, 0.85, 0.45, 0.6, -0.06, 0xb9a47a); bale(m, b, -3.2, W + 1.9, -3.2, 0.7, 0.4, 0.55, 0.05, 0x9c6f56);
  crate(m, b, 3.2, W, -4.9, 0.62, 0.06); crate(m, b, 3.35, W, -3.55, 0.58, -0.08); crate(m, b, 3.25, W + 1.24, -4.85, 0.46, 0.3, 0x86683f);
  for (const [x, z, y] of [[2.5, -2.3, 0], [3.3, -2.35, 0], [2.6, -1.5, 0], [3.4, -1.55, 0], [4.05, -1.95, 0]]) cask(m, b, x, W + y, z, 1.05);
  if (m.fine) { m.ink(0x6b5a3c, 0, 0.1); for (let i = 0; i < 9; i++) m.sag([-4.25, W + 0.2, -5.3 + i * 0.5], [-2.15, W + 0.2, -5.3 + i * 0.5], -2.9 + 0.35 * Math.abs(i - 4), 0.018, 9); }
  /* the after castle's front, with its door shut; her stern */
  m.ink(0x4a3420, WD).box(0, W + 0.95, 5.16, 0.55, 0.95, 0.06); if (m.fine) { m.ink(0x6d4c2c, WD).box(-0.24, W + 0.95, 5.09, 0.2, 0.88, 0.02).box(0.24, W + 0.95, 5.09, 0.2, 0.88, 0.02); m.ink(0xc9a24c, SURF.gilt).box(0.08, W + 0.95, 5.05, 0.04, 0.04, 0.04); }
  for (const e of [-1, 1]) m.ink(0xffc766, SURF.window, 0).box(e * 1.1, W + 1.25, 5.16, 0.2, 0.25, 0.04);
  const zs = H.L + 0.45; windows(m, zs - 0.08, 4.4, 4, 1.35, 0.42, 0.5, 0x33424a); m.ink(0xc9a24c, WD).box(0, 5.35, zs - 0.02, 3.2, 0.08, 0.1).box(0, 3.5, zs - 0.06, 3.0, 0.08, 0.08); lantern(m, 0, H.side(1), H.L + 0.35, 1.2, 0.5); lantern(m, -3.6, H.side(0.44), 5.9, 0.8, 0.35); lantern(m, 3.6, H.side(0.44), 5.9, 0.8, 0.35);
  wheel(m, b, Q, 9.4); m.ink(0x5a4128, WD).box(0, Q + 0.28, 11.4, 1.5, 0.05, 0.3).box(-1.1, Q + 0.13, 11.4, 0.08, 0.13, 0.25).box(1.1, Q + 0.13, 11.4, 0.08, 0.13, 0.25); stand(b, 0, 11.4, 1.5, 0.3, 0, Q, Q + 0.33);
  /* the bow: its spar, the windlass */
  m.ink(0x5c3f28, WD).spar([0, F + 0.4, -10.6], [0, 8.6, -18.2], 0.24, 0.1); m.ink(0x4a3420, WD).spar([-1.2, F + 0.45, -10.9], [1.2, F + 0.45, -10.9], 0.24); for (const e of [-1, 1]) m.box(e * 1.25, F + 0.4, -10.9, 0.12, 0.4, 0.2); stand(b, 0, -10.9, 1.35, 0.26, 0, F, F + 0.7);
  /* the hold: her ribs, what is stowed, the lamp hung by the stair */
  if (m.fine) {
    const y0 = 0.5, z0 = -7.2, z1 = 4.8, ink = () => m.ink(0x5f4629, WD, 0.1); for (let i = 0; i < 12; i++) { const a = lerp(z0, z1, i / 12), c = lerp(z0, z1, (i + 1) / 12), A = H.half(a / H.L) - 0.25, C = H.half(c / H.L) - 0.25; for (const e of [-1, 1]) { m.ink(0x6d5233, WD, 0.12).q([e * A, y0, a], [e * C, y0, c], [e * C, W - 0.05, c], [e * A, W - 0.05, a], [-e, 0, 0], [0.7, 0.7, 0.9, 0.9]); ink().box(e * (A - 0.08), (y0 + W) / 2, a + 0.1, 0.09, (W - y0) / 2, 0.11); } m.ink(0x84673f, WD, 0.14).q([-A, y0, a], [A, y0, a], [C, y0, c], [-C, y0, c], [0, 1, 0]); if (a < -4.7 || a > -0.5) { m.ink(0x5a4227, WD, 0.1).q([-A, W - 0.07, a], [A, W - 0.07, a], [C, W - 0.07, c], [-C, W - 0.07, c], [0, -1, 0]); ink().box(0, W - 0.17, a + 0.1, A, 0.1, 0.1); } else for (const e of [-1, 1]) m.ink(0x5a4227, WD, 0.1).q([e * 1.2, W - 0.07, a], [e * A, W - 0.07, a], [e * C, W - 0.07, c], [e * 1.2, W - 0.07, c], [0, -1, 0]); }
    for (const [z, n] of [[z0 + 0.02, 1], [z1 - 0.02, -1]]) { const w = H.half(z / H.L); m.ink(0x5f4629, WD, 0.06).q([-w, y0, z], [w, y0, z], [w, W, z], [-w, W, z], [0, 0, n], [0.7, 0.7, 0.9, 0.9]); }
    for (const [a, c, d] of [[-1.2, 1.2, -0.4], [-1.2, 1.2, -4.6]]) m.ink(0x4a3420, WD).box((a + c) / 2, W - 0.1, d, 1.2, 0.12, 0.05); for (const e of [-1, 1]) m.box(e * 1.22, W - 0.1, -2.5, 0.04, 0.12, 2.1);
    m.ink(0x6e4c2f, WD).drum(0, y0, 1.7, 0.36, 0.36, W - y0, 10, false); lantern(m, 0.0, 2.35, 0.55, 0.9, 0); m.rope([0, 2.8, 0.55], [0, W, 0.55], 0.02);
  }
  if (m.fine) { const y = 0.5; crate(m, b, -3.1, y, 3.7, 0.55, 0.05); crate(m, b, -3.2, y, 2.5, 0.5, -0.1); crate(m, b, -3.15, y + 1.1, 3.6, 0.42, 0.2, 0x86683f); bale(m, b, 3.0, y, 3.6, 0.85, 0.45, 0.6, 0.05, 0x9c6f56); bale(m, b, 3.1, y, 2.2, 0.85, 0.45, 0.6, -0.04, 0xb9a47a); bale(m, b, 3.05, y + 0.9, 3.0, 0.8, 0.42, 0.55, 0.08, 0x7e8f74); for (const [x, z] of [[-3.4, 0.9], [-3.5, 0.0], [-3.4, -0.9], [-2.6, 0.4], [-3.5, -1.8]]) cask(m, b, x, y, z, 1.1); for (const [x, z, w] of [[2.9, -5.9, 0.7], [-2.9, -5.9, 0.7], [0.2, -6.3, 0.75]]) bale(m, b, x, y, z, w, 0.42, 0.5, 0, 0x8f7c58); for (const [x, z] of [[3.4, -3.4], [3.5, -2.5], [3.4, -1.6]]) cask(m, b, x, y, z, 1.1, 0x5e4430); crate(m, b, 3.2, y, -4.6, 0.5, 0.1); }
  for (const k of H.s.masts) lines.push(...shrouds(m, H, k)); lines.push(...rungs(m, H, 0.55, [-1]), ...rungs(m, H, -5.6, [1]), chain(m, H, -1, -11.2));
  m.ink(0x4a3c28, 0); m.rope([0, 17.6, -9], [0, 8.5, -18]); m.rope([0, 22, 1.7], [0, 11.7, -8.9]); m.rope([0, 22, 1.7], [0, H.side(1), H.L]);
  return lines;
}, canvas(c) {
  const N = [0, 0, -1]; for (const [z, y, w, foot, fw, b] of [[1.7, 10.2, 6.4, 7.1, 6.0, 0.7], [-9.0, 13.7, 3.6, 9.0, 4.6, 0.9]]) c.sail([-w * 0.95, y - 0.1, z - 0.55], [w * 0.95, y - 0.1, z - 0.55], [fw * 0.95, foot, z - 0.55], [-fw * 0.95, foot, z - 0.55], b, N, cream, 0.3);
  c.furl([-4.4, 16.42, 1.05], [4.4, 16.42, 1.05], 0.22, CREAM); c.furl([-4.9, 8.75, -9.65], [4.9, 8.75, -9.65], 0.24, CREAM);
  pennant(c, 22.6, 1.7, 5, BLUE, 0.4); pennant(c, 18.1, -9, 2.4, 0xc9a24c, 0.35);
} });

/* ---------------- the Crown's patrol ---------------- */
const P = new Shape({ len: 35, beam: 6.4, fine: 2.0, full: 0.9, aft: 0.36, keel: 1.9, rake: 1.6, over: 1.0,
  side: (t) => 2.85 + 0.25 * t * t + 0.75 * step(-t, 0.66, 0.05) + 1.5 * step(t, 0.54, 0.04) + (t < 0 ? 0.7 * Math.pow(-t, 4) : 0.5 * t * t), base: (t) => 2.85 + 0.9 * t * t,
  decks: [[-1, -0.66, 2.6], [-0.66, 0.54, 1.9], [0.54, 1, 3.3]],
  masts: [{ z: -7.6, h: 20.5, top: 12.6, r: 0.29, yards: [{ y: 8.8, w: 5.3 }, { y: 14.8, w: 3.9 }] }, { z: 2.4, h: 24.5, top: 15, r: 0.33, yards: [{ y: 10.4, w: 6.2 }, { y: 17.2, w: 4.6 }] }, { z: 12.6, h: 14.5, r: 0.22 }],
  ink: [0x8c1d19, 0x2a2320, 0x35291f, 0x1c1815, 0x1c1815], cap: 0x1f1a17, trim: 0xb8892f, deck: 0x9d8058, inside: 0x6b241c, face: 0x4a2a1e, lines: [[1, 0.09, 0xb8892f], [2, 0.1, 0x1f1a17]] });
const RED = 0xa3201a, RED2 = 0x8c1916, GOLD = 0xc8963a, red = (u, v) => (u < 0.075 || u > 0.925 || v > 0.9 ? GOLD : Math.floor(u * 8) % 2 ? RED : RED2);
export const patrol = () => make('patrol', P, { near: 240, draw(m, H, b) {
  const W = 1.9, Q = 3.3, F = 2.6, lines = [], zq = 0.54 * H.L, zf = -0.66 * H.L;
  for (const e of [-1, 1]) { steps(m, b, e * 1.85, 0.5, zq - 2.1, W, zq, Q); steps(m, b, e * 1.3, 0.5, zf + 0.9, W, zf, F, { rail: false }); }
  bar(m, b, -1.3, 1.3, zq + 0.08, Q, 0x8c1d19); for (const e of [-1, 1]) bar(m, b, e > 0 ? 2.42 : -2.95, e > 0 ? 2.95 : -2.42, zq + 0.08, Q, 0x8c1d19);
  m.ink(0x2a1a14, WD).box(0, W + 0.66, zq - 0.03, 0.45, 0.66, 0.05); if (m.fine) m.ink(0xb8892f, SURF.gilt).box(0.3, W + 0.66, zq - 0.1, 0.04, 0.04, 0.04);
  /* the hatch, shut; the long boat on its chocks; coils and casks by the masts */
  m.ink(0x33261b, WD).box(0, W + 0.2, -3.6, 0.95, 0.2, 1.3); if (m.fine) { m.ink(0x5c3f28, WD); for (let i = -2; i <= 2; i++) m.box(i * 0.36, W + 0.42, -3.6, 0.16, 0.03, 1.25); } stand(b, 0, -3.6, 0.95, 1.3, 0, W, W + 0.45);
  { const X = 0, Z = 6.1; m.ink(0x33261b, WD).box(X, W + 0.12, Z - 0.9, 0.5, 0.12, 0.08).box(X, W + 0.12, Z + 0.9, 0.5, 0.12, 0.08); const sec = (t, e, j) => { const w = 0.72 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.6); return j === 0 ? [X + e * w, W + 0.8 + 0.12 * t * t, Z + t * 1.9] : j === 1 ? [X + e * w * 0.75, W + 0.42, Z + t * 1.85] : [X, W + 0.2, Z + t * 1.75]; }; const n = m.fine ? 8 : 4; for (let i = 0; i < n; i++) for (const e of [-1, 1]) for (let j = 0; j < 2; j++) { const a = -1 + 2 * i / n, c = -1 + 2 * (i + 1) / n; m.ink(j ? 0x5c3f28 : 0x8c1d19, WD, 0.08).q(sec(a, e, j), sec(c, e, j), sec(c, e, j + 1), sec(a, e, j + 1), [e, -0.3, 0]); m.ink(0x7a5c3a, WD, 0.08).q(sec(a, e, j), sec(c, e, j), sec(c, e, j + 1), sec(a, e, j + 1), [-e, 0.3, 0]); } m.ink(0xa08257, WD); for (const z of [-0.8, 0.1, 1]) m.box(X, W + 0.62, Z + z, 0.62, 0.03, 0.14); stand(b, X, Z, 0.72, 1.9, 0, W, W + 0.75); }
  for (const [x, z] of [[2.2, -5.6], [2.35, -4.8], [-2.3, -1.4]]) cask(m, b, x, W, z, 0.95, 0x5e4430);
  /* oars, lashed along both rails */
  if (m.fine) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) m.ink(0xa08257, WD, 0.1).spar([e * (2.75 - 0.05 * i), W + 0.12 + i * 0.09, -8.5 + i * 0.3], [e * (2.8 - 0.05 * i), W + 0.12 + i * 0.09, -1.6 + i * 0.25], 0.045);
  /* the beak and the long spar over it; a gilt finial */
  m.ink(0x35291f, WD).spar([0, 2.9, -H.L - 0.9], [0, 3.7, -H.L - 5.2], 0.32, 0.12); m.ink(0xb8892f, SURF.gilt).spar([0, 3.7, -H.L - 5.2], [0, 3.95, -H.L - 6.1], 0.17, 0.02); m.ink(0x5c3f28, WD).spar([0, F + 0.4, -H.L + 3.2], [0, 7.6, -H.L - 7.4], 0.22, 0.08);
  /* the stern: three windows, two great lanterns */
  const zs = H.L + 0.72; windows(m, zs, 2.75, 3, 1.15, 0.36, 0.42, 0x1f1a17); m.ink(0xb8892f, SURF.gilt).box(0, 3.5, zs + 0.14, 1.95, 0.07, 0.08).box(0, 2.05, zs + 0.02, 1.85, 0.06, 0.08); for (const e of [-1, 1]) lantern(m, e * 1.35, H.side(1), H.L + 0.8, 1.35, 0.5); lantern(m, 0, W + 1.5, zq - 0.15, 0.7, 0);
  wheel(m, b, Q, 12.0 - 1.1); m.ink(0x5c3f28, WD).box(0, Q + 0.42, 9.9, 0.3, 0.42, 0.22); m.ink(0xb8892f, SURF.gilt).drum(0, Q + 0.84, 9.9, 0.19, 0.15, 0.1, m.fine ? 10 : 5); if (b) b.box(0, 9.9, 0.32, 0.24, 0, Q, Q + 0.95).soft = true;
  m.ink(0x5c3f28, WD).spar([0, 14.0, 17.2], [0, 6.4, 8.2], 0.08, 0.13);   /* the third mast's slanting yard */
  for (const k of H.s.masts.slice(0, 2)) lines.push(...shrouds(m, H, k)); lines.push(...rungs(m, H, 6.6), chain(m, H, 1, -15.4, 1.6));
  m.ink(0x4a3c28, 0); m.rope([0, 20, -7.6], [0, 7.5, -H.L - 7.2]); m.rope([0, 24, 2.4], [0, 12.7, -7.4]); m.rope([0, 14.2, 12.6], [0, 15, 2.6]); m.rope([0, 24, 2.4], [0, 14.4, 12.5]);
  return lines;
}, canvas(c, H) {
  const N = [0, 0, -1]; for (const [z, y, w, foot, fw, b] of [[-7.6, 14.8, 3.9, 9.1, 5.1, 1.3], [2.4, 17.2, 4.6, 10.7, 6.0, 1.5]]) c.sail([-w * 0.96, y - 0.1, z - 0.55], [w * 0.96, y - 0.1, z - 0.55], [fw * 0.96, foot, z - 0.55], [-fw * 0.96, foot, z - 0.55], b, N, red, 0.16);
  for (const [z, y, w] of [[-7.6, 8.95, 5.1], [2.4, 10.55, 6.0]]) c.furl([-w, y, z - 0.65], [w, y, z - 0.65], 0.24, RED);
  /* the lateen, and a jib */
  const tri = (A, B, D, b, hex, n = c.fine ? 6 : 3) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const G = (u, v) => A.map((q, k) => lerp(lerp(q, B[k], u), D[k], v) + (k === 0 ? b * Math.sin(PI * u) * Math.sin(PI * Math.min(1, v * 1.1)) : 0)), u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n; c.ink(v1 > 0.8 || u0 < 0.01 ? GOLD : hex, CL, 0.05).q(G(u0, v0), G(u1, v0), G(u1, v1), G(u0, v1), [1, 0, 0]); } };
  tri([0, 13.9, 17.1], [0, 6.5, 8.3], [0, 6.0, 17.6], 0.9, RED); tri([0, 18.6, -8.0], [0, 7.6, -H.L - 7.0], [0.9, 5.2, -11.8], 0.7, RED);
  pennant(c, 24.6, 2.4, 8, RED, 0.5); pennant(c, 20.6, -7.6, 4, GOLD, 0.35);
} });

/* ---------------- the fishing boat ---------------- */
const fisherSpec = (o) => new Shape({ len: 12.6, beam: 4.1, fine: 2.4, full: 0.66, aft: 0.34, keel: 0.95, rake: 0.7, foot: 0.5, side: (t) => 1.3 + 0.35 * t * t + (t < 0 ? 0.65 * Math.pow(-t, 3) : 0.1 * t), decks: [[-1, 1, 0.75]], masts: [{ z: -1.5, h: 9.6, r: 0.17 }], low: true,
  ink: [o.top, o.hull, o.hull, 0x2a2420, 0x2a2420], cap: o.cap, trim: o.cap, deck: 0xa88f68, inside: o.in || 0x8a765a, lines: [[1, 0.05, o.cap]] });
export const fisher = (id, o) => make(id, fisherSpec(o), { near: 120, draw(m, H, b) {
  const y = 0.75; m.ink(0x5c3f28, WD).spar(o.set ? [0, 4.5, -4.6] : [0, 3.6, -4.4], o.set ? [0, 10.2, 1.3] : [0, 6.4, 3.0], 0.09, 0.05);
  for (const z of [-3.9, 1.1, 4.4]) { m.ink(0x9a7b50, WD, 0.08).box(0, y + 0.4, z, H.half(z / H.L) - 0.1, 0.035, 0.17); if (b) { b.floor(0, z, H.half(z / H.L) - 0.1, 0.17, 0, y + 0.43); b.box(0, z, H.half(z / H.L) - 0.1, 0.15, 0, y, y + 0.4).soft = true; } }
  m.ink(0x5c3f28, WD).spar([0, y + 0.95, 4.6], [0.25, y + 0.85, 3.2], 0.04); m.box(0, 1.0, H.L + 0.12, 0.05, 0.9, 0.22);   /* the tiller and the rudder */
  for (const [x, z] of [[-0.9, 2.3], [-1.05, 3.0], [0.95, -2.6]]) { m.ink(0xb89a62, SURF.thatch, 0.12).drum(x, y, z, 0.27, 0.34, 0.34, m.fine ? 9 : 5, false); if (m.fine) { m.ink(0x6a5a3c, 0).drum(x, y + 0.2, z, 0.3, 0.3, 0.02, 8); m.ink(0xb9c2c6, 0, 0.2); for (let i = 0; i < 7; i++) { const a = i * 0.9; m.spar([x + Math.cos(a) * 0.2, y + 0.26, z + Math.sin(a) * 0.2], [x - Math.cos(a + 0.5) * 0.14, y + 0.31, z - Math.sin(a + 0.5) * 0.14], 0.045, 0.015, 4); } } if (b) b.circle(x, z, 0.3, y, y + 0.36); }
  if (m.fine) { const J = [0xd06a2e, 0xc9a24c]; for (let i = 0; i < 9; i++) { const a = i * 2.2; m.ink(J[i % 2], 0, 0.1).drum(0.75 + Math.cos(a) * 0.28, y + (i % 3) * 0.1, 2.9 + Math.sin(a) * 0.3, 0.1, 0.1, 0.13, 6); } m.ink(0x8b7750, 0, 0.1); for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) { const p = (q) => [-0.2 + Math.cos(q / 9 * 2 * PI) * (0.3 - i * 0.02), y + 0.04 + i * 0.06, -4.9 + Math.sin(q / 9 * 2 * PI) * (0.3 - i * 0.02)]; m.spar(p(k), p(k + 1), 0.03, 0.03, 4); } }
  lantern(m, 0, H.side(1), H.L - 0.25, 0.75, 0.55); m.ink(0x4a3c28, 0); m.rope([0, 9.3, -1.5], [0, H.side(-1) + 0.1, -H.L - 0.5]); for (const e of [-1, 1]) m.rope([0, 9.0, -1.5], [e * H.half(0.05), H.side(0.05), 0.4]);
  /* nets: over a line from the mast to the stern, and down over her side */
  if (o.nets) { const top = (f) => [0, 5.6 - 2.6 * f + Math.sin(f * PI) * -0.4, -1.3 + 7.2 * f], K = m.fine ? 18 : 6; m.ink(0x5d4a34, 0, 0.2);
    m.spar(top(0), top(1), 0.03, 0.03, 3); for (const e of [-1, 1]) { const Q = (f, v) => { const a = top(f), s = v * (3.2 - 1.7 * f); return [e * (0.05 + 1.25 * v * (1 + 0.12 * Math.sin(f * 15))), a[1] - s + 0.25 * Math.sin(f * 11 + v * 2) * v, a[2] + 0.15 * Math.sin(v * 5 + f * 9)]; }; const V = m.fine ? 9 : 3; for (let i = 0; i <= K; i++) for (let j = 0; j < V; j++) { m.ink(e > 0 ? 0x6b4a34 : 0x5d5a44, 0, 0.2).spar(Q(i / K, j / V), Q(Math.min(1, (i + 0.7) / K), (j + 1) / V), 0.016, 0.016, 3); m.spar(Q(i / K, j / V), Q(Math.max(0, (i - 0.7) / K), (j + 1) / V), 0.016, 0.016, 3); } if (m.fine) for (let i = 0; i <= 12; i++) { const q = Q(i / 12, 1); m.ink([0xd06a2e, 0xc9a24c][i % 2], 0, 0.1).drum(q[0], q[1] - 0.06, q[2], 0.085, 0.085, 0.12, 6); } } }
  return o.anchor ? [chain(m, H, 1, -5.2, 1.2)] : [];
}, canvas(c) {
  if (o.set) { const A = [0, 4.6, -4.5], B = [0, 10.1, 1.2], F = [0.7, 2.3, 3.4], G = [0.2, 2.1, -4.0]; c.sail(A, B, F, G, 0.7, [1, 0, 0], (u, v) => (o.band && v > 0.42 && v < 0.6 ? o.band : o.sail), 0.12); } else c.furl([0.12, 3.75, -4.2], [0.12, 6.35, 2.8], 0.17, o.sail);
  pennant(c, 9.7, -1.5, 1.6, o.cap, 0.22);
} });

/* ---------------- the river barge ---------------- */
const B = new Shape({ len: 22, beam: 5.6, fine: 7, full: 0.42, aft: 0.1, tuck: 6, keel: 0.75, rake: 1.3, over: 0.9, foot: 0.9, side: (t) => 1.12 + 0.42 * Math.pow(Math.abs(t), 5), decks: [[-1, 1, 0.72]], low: true, masts: [{ z: -3.6, h: 13, folds: true }],
  section: [[1, 1], [1, 0.8], [1, 0.6], [0.99, 0.4], [0.92, 0.1], [0.6, 0]], ink: [0x3f6b4c, 0x4a3524, 0x4a3524, 0x231c16, 0x231c16], cap: 0x9c3324, trim: 0xd9b45a, deck: 0x9d8258, inside: 0x6a5034, lines: [[1, 0.06, 0xd9b45a], [2, 0.1, 0x33261b]] });
export const MAST = { z: -3.6, y: 1.65, h: 12.2, down: 1.435 };       // the pin it turns on, how long it is over that, how far over it lies
const OCHRE = 0xb9793a;
export const barge = () => { const S = make('barge', B, { near: 140, draw(m, H, b) {
  const y = 0.72, hut = { z0: 5.0, z1: 8.6, w: 1.75, top: 2.62 };
  m.ink(0x7c5a38, WD, 0.1).box(0, (y + hut.top) / 2, (hut.z0 + hut.z1) / 2, hut.w, (hut.top - y) / 2, (hut.z1 - hut.z0) / 2); m.ink(0x9c3324, WD, 0.06).box(0, hut.top + 0.06, (hut.z0 + hut.z1) / 2, hut.w + 0.18, 0.07, (hut.z1 - hut.z0) / 2 + 0.18); stand(b, 0, (hut.z0 + hut.z1) / 2, hut.w + 0.18, (hut.z1 - hut.z0) / 2 + 0.18, 0, hut.top - 0.05, hut.top + 0.13); if (b) b.box(0, (hut.z0 + hut.z1) / 2, hut.w, (hut.z1 - hut.z0) / 2, 0, y - 0.2, hut.top);
  for (const e of [-1, 1]) for (const z of [5.9, 7.6]) { m.ink(0xe4dbc6, WD).box(e * (hut.w + 0.01), 1.85, z, 0.04, 0.32, 0.36); m.ink(0xffc766, SURF.window, 0).box(e * (hut.w + 0.04), 1.85, z, 0.03, 0.24, 0.28); } m.ink(0x3f6b4c, WD).box(0, 1.6, hut.z1 + 0.02, 0.42, 0.86, 0.04); if (m.fine) { m.ink(0xd9b45a, WD).box(0, 2.42, hut.z0 - 0.03, hut.w, 0.06, 0.03); m.ink(0x2e2b28, 0).drum(1.15, hut.top + 0.1, 7.9, 0.09, 0.09, 0.8, 7); }
  /* the long rudder and its bar */
  m.ink(0x4a3524, WD).box(0, 0.5, H.L + 1.0, 0.06, 0.95, 0.75); m.ink(0x9c3324, WD).spar([0, 1.75, H.L + 0.7], [0, 1.65, H.L - 1.6], 0.06, 0.045);
  /* what the mast turns in, a crutch for it to lie on */
  m.ink(0x33261b, WD); for (const e of [-1, 1]) m.box(e * 0.3, 1.25, MAST.z, 0.09, 0.58, 0.24); if (b) b.box(0, MAST.z, 0.4, 0.28, 0, y, 1.8).soft = true; m.box(0, 3.0, 8.35, 0.05, 0.33, 0.06); if (m.fine) m.spar([0, 3.3, 8.35], [0.25, 3.55, 8.35], 0.04).spar([0, 3.3, 8.35], [-0.25, 3.55, 8.35], 0.04);
  /* wine down the river, sacks and cut stone for the city */
  for (let i = 0; i < 4; i++) for (const x of [-0.85, 0.85]) { const z = -0.9 + i * 1.25; m.ink(0x7a5a38, WD, 0.12); const n = m.fine ? 9 : 5; m.at(x, y + 0.42, z, PI / 2); m.log(0, 0, 0, 0.42, 0.52, n); m.at(0, 0, 0, 0); stand(b, x, z, 0.42, 0.55, 0, y, y + 0.8); if (m.fine) for (const o of [-0.3, 0.3]) m.ink(0x2a2724, 0).at(x, y + 0.42, z + o, PI / 2).log(0, 0, 0, 0.435, 0.035, 9).at(0, 0, 0, 0); }
  for (let i = 0; i < 3; i++) { const z = -0.3 + i * 1.25; m.ink(0x7a5a38, WD, 0.12).at(0, y + 1.1, z, PI / 2); m.log(0, 0, 0, 0.42, 0.52, m.fine ? 9 : 5); m.at(0, 0, 0, 0); stand(b, 0, z, 0.42, 0.55, 0, y + 0.8, y + 1.48); }
  for (const [x, z, h, w] of [[-1.3, -6.0, 0.42, 0.1], [-0.2, -6.2, 0.42, -0.05], [1.1, -6.0, 0.42, 0.04], [-0.7, -7.3, 0.42, 0.02], [0.6, -7.4, 0.42, -0.08]]) { m.ink(0xc9bea4, SURF.plain, 0.1).box(x, y + h, z, 0.52, h, 0.5, w); stand(b, x, z, 0.52, 0.5, w, y, y + 2 * h); } bale(m, b, 1.9, y, 3.6, 0.5, 0.28, 0.75, 0, 0xc4b084); bale(m, b, -1.9, y, 3.7, 0.5, 0.28, 0.7, 0, 0xb29a6c);
  lantern(m, -1.4, 2.75, 8.4, 0.85, 0.3); lantern(m, 0, H.side(-1), -H.L - 0.3, 0.7, 0.5); return [];
}, canvas(c) { pennant(c, 1.9, 11.4, 0.01, 0x9c3324, 0.01); } });
  /* the mast that lies down, and the sail gathered to it before it does. (Drawn in one build, from near and far alike) */
  const arm = new THREE.Group(); arm.position.set(0, MAST.y, MAST.z); const pole = S.extra((m) => { m.ink(0x8a6238, WD, 0.05).spar([0, -0.5, 0], [0, MAST.h, 0], 0.2, 0.09, 8); m.ink(0xd9b45a, SURF.gilt).spar([0, MAST.h, 0], [0, MAST.h + 0.4, 0], 0.1, 0.02, 6); m.ink(0x4a3c28, 0).spar([0, MAST.h - 0.6, 0], [0, 2.4, 0.2], 0.02, 0.02, 3); }), sail = S.extra((m) => { m.ink(0x5c3f28, WD).spar([0.1, 1.1, 0.2], [0.1, 11.2, 7.4], 0.07, 0.05, 6); m.sail([0, 9.6, 0.25], [0, 11.0, 7.3], [0.5, 1.6, 7.0], [0, 1.3, 0.25], 0.9, [1, 0, 0], (u, v) => (Math.floor(v * 6) % 3 === 1 ? 0xa3642c : OCHRE), 0.1); }, true), flag = S.extra((m) => pennant(m, MAST.h + 0.2, 0, 3, 0x3f6b4c, 0.3), true);
  for (const q of [pole, sail, flag]) { q.matrixAutoUpdate = true; q.castShadow = true; arm.add(q); } S.root.add(arm); const body = S.deck.body.circle(0, MAST.z, 0.2, 0.7, 13); body.soft = true;
  /* `k`: 0 the mast up and its sail out, to 1 both down */
  S.fold = (k) => { const g = sat(k / 0.4), d = sat((k - 0.35) / 0.65), e = d * d * (3 - 2 * d); sail.scale.set(1, 1, lerp(1, 0.07, g)); arm.rotation.x = e * MAST.down; body.y1 = d > 0.05 ? 1.8 : 13; S.down = e; };
  S.fold(0); return S; };

/* ---------------- the black sail ---------------- */
const R = new Shape({ len: 34, beam: 7.2, fine: 2.2, full: 0.8, aft: 0.3, keel: 2, rake: 1.4, over: 0.8, side: (t) => 3.4 + 1.5 * step(-t, 0.6, 0.06) + 2.2 * step(t, 0.45, 0.05) + 0.6 * t * t, decks: [[-1, -0.6, 3.2], [-0.6, 0.45, 2.2], [0.45, 1, 4.4]], masts: [{ z: -8, h: 24, top: 14, yards: [] }, { z: 4, h: 28, top: 17, yards: [] }],
  ink: [0x1c1a1b, 0x141213, 0x1a1716, 0x0f0e0e, 0x0f0e0e], cap: 0x0f0e0e, trim: 0x2a2422, deck: 0x2a241f });
export const raider = () => make('raider', R, { solid: false, draw(m, H) { m.ink(0x1a1614, WD).spar([0, 4.6, -H.L + 2], [0, 9, -H.L - 8], 0.24, 0.08); return []; }, canvas(c) { const N = [0, 0, -1], K = (u) => (Math.floor(u * 6) % 2 ? 0x121114 : 0x17161a); for (const [z, a, d, g, e] of [[-8, 6.0, 9.8, 6.2, 16.8], [4, 6.8, 11.2, 7.0, 19.6]]) { c.sail([-a, d + 0.4, z - 0.5], [a, d + 0.4, z - 0.5], [g, 4.6, z - 0.5], [-g, 4.6, z - 0.5], 1.6, N, K, 0); c.sail([-a * 0.72, e, z - 0.5], [a * 0.72, e, z - 0.5], [a * 0.95, d + 0.8, z - 0.5], [-a * 0.95, d + 0.8, z - 0.5], 1.5, N, K, 0); c.sail([-a * 0.45, e + 5, z - 0.5], [a * 0.45, e + 5, z - 0.5], [a * 0.7, e + 0.4, z - 0.5], [-a * 0.7, e + 0.4, z - 0.5], 1, N, K, 0); } pennant(c, 28.2, 4, 7, 0x141215, 0.5); } });
