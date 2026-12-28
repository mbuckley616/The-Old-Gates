/* global THREE */
// The open sea's own ships (Session 3862), drawn and made solid with the kit the Gilded Coast's are (world/shiphull.js). A ship is of a KIND, which is what she is out for, and of a
// PEOPLE, whose hands built her (Session 3910; his note, 28 Dec 2026: "Traders, Raiders, and Warships should vary depending on their culture"). Ask for one by both:
//     berth('raider', 'mark', n)     and she answers with `kind`, `people` and `id` ('raider:mark'), her deck, her rigs, her lamps, her helm
// `SHIPS` says which there are, and how many of each can be drawn at once. Each is told from afar by her outline, long before her colours:
//     the Mark        long and low, no castles at all; a stem and a stern that rise out of the water and curl over; one mast and one sail as wide as she is long. Carved boards at
//                     both ends, iron and silver on black wood (`raider:mark`)
//     Aurenne         round and tall, high as a house at the stern, three masts of long slanting yards with white and blue canvas in points; painted, gilded, a gallery and lit
//                     windows (`trader:aurenne`)
//     the Gatelands   between the two: a plain oak hull that carries, a short castle at each end, square canvas the colour of a barn, and mended (`trader:gate`). Their raider is a
//                     carrier's hull cut down, two masts and dark patched canvas, nothing carved on her (`raider:gate`)
//     the Crown       long, low and lean, two tall masts of red canvas edged with gold, shields along her rail, two lanterns on her stern (`patrol:crown`)
// Her own space: bow to -z, the water at y = 0. Yards and canvas turn about their masts to the wind, so they are meshes apart (`rigs`), and are let out and taken up.
// One of a sort is built, once; two at sea are the same meshes hung twice (`berth`).
import { SURF } from './kit.js';
import { Deck } from './deck.js';
import { lerp, sat } from '../core/util.js';
import { Shape, make, steps, shrouds, rungs, lantern, pennant, WD, CL } from './shiphull.js';

const step = (t, a, w = 0.03) => sat((t - a) / w), PI = Math.PI;
const stand = (b, x, z, hx, hz, yaw, y0, y1) => { if (b) { b.box(x, z, hx, hz, yaw, y0, y1); b.floor(x, z, hx, hz, yaw, y1); } };
const crate = (m, b, x, y, z, h, yaw = 0, hex) => { m.crate(x, y, z, h, yaw, hex); stand(b, x, z, h, h, yaw, y, y + 2 * h); };
const bale = (m, b, x, y, z, hx, hy, hz, yaw = 0, hex) => { m.bale(x, y, z, hx, hy, hz, yaw, hex); stand(b, x, z, hx, hz, yaw, y, y + 2 * hy); };
const cask = (m, b, x, y, z, k = 1, hex) => { m.cask(x, y, z, k, hex); if (b) { b.circle(x, z, 0.36 * k, y, y + 0.95 * k); b.floor(x, z, 0.27 * k, 0.27 * k, 0, y + 0.95 * k); } };
const bar = (m, b, x0, x1, z, y, hex) => { m.ink(0x33261b, WD).box((x0 + x1) / 2, y + 0.95, z, (x1 - x0) / 2, 0.05, 0.08); if (m.fine) { m.ink(hex, WD); const k = Math.max(1, Math.round((x1 - x0) / 0.42)); for (let i = 0; i <= k; i++) m.drum(lerp(x0 + 0.05, x1 - 0.05, i / k), y, z, 0.05, 0.035, 0.92, 5, false); } if (b) b.box((x0 + x1) / 2, z, (x1 - x0) / 2, 0.09, 0, y - 0.1, y + 0.95).soft = true; };
const windows = (m, z, y, n, gap, hx, hy, trim) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; m.ink(0xd8ccb0, WD).box(x, y, z + 0.03, hx + 0.11, hy + 0.11, 0.04); m.ink(0xffc766, SURF.window, 0).box(x, y, z + 0.07, hx, hy, 0.03); if (m.fine) m.ink(trim, WD).box(x, y, z + 0.1, 0.03, hy, 0.02).box(x, y, z + 0.1, hx, 0.03, 0.02); } };
const wheel = (m, b, y, z) => { m.ink(0x33261b, WD).box(0, y + 0.45, z, 0.1, 0.45, 0.14); if (m.fine) { const P = (a, r) => [Math.cos(a) * r, y + 0.98 + Math.sin(a) * r, z - 0.22]; m.ink(0x5c3f28, WD); for (let i = 0; i < 14; i++) m.spar(P(i / 14 * 2 * PI, 0.52), P((i + 1) / 14 * 2 * PI, 0.52), 0.045, 0.045, 5); for (let i = 0; i < 8; i++) m.spar(P(i / 8 * 2 * PI, 0.06), P(i / 8 * 2 * PI, 0.74), 0.026, 0.026, 4); } if (b) b.box(0, z - 0.1, 0.55, 0.25, 0, y, y + 1.6).soft = true; };
/* a shield hung on a rail: `round`, or long and pointed; faces outward on side `e` */
const shield = (m, x, y, z, e, r, face, rim, long = 1) => { const n = m.fine ? 10 : 6, P = (i, k, o) => { const a = i / n * 2 * PI, s = Math.sin(a), h = s * r * k * (s < 0 ? long : 1); return [x + e * o, y + h, z + Math.cos(a) * r * k * (s < 0 && long > 1 ? 1 - 0.55 * s * s : 1)]; }; for (let i = 0; i < n; i++) { m.ink(rim, WD, 0.05).q(P(i, 1, 0.05), P(i + 1, 1, 0.05), P(i + 1, 0.82, 0.08), P(i, 0.82, 0.08), [e, 0, 0]); m.ink(face, WD, 0.1).q(P(i, 0.82, 0.08), P(i + 1, 0.82, 0.08), P(i + 1, 0.14, 0.12), P(i, 0.14, 0.12), [e, 0, 0]); if (m.fine) m.ink(rim, WD, 0.05).q(P(i, 0.16, 0.1), P(i + 1, 0.16, 0.1), P(i + 1, 0.01, 0.2), P(i, 0.01, 0.2), [e, 0, 0]); } };

/* a piece of a ring, as a mark sewn on a sail is told: `g` puts metres on the canvas */
const arc = (L, g, x, y, r0, r1, a0, a1, hex, n = 26) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), p = (r, t) => g(x + Math.cos(t) * r, y + Math.sin(t) * r); L([p(r0, a), p(r1, a), p(r1, b), p(r0, b)], hex); } };

/* a square of other cloth, in small pieces so that it lies as the canvas does */
const patch = (L, a, b, c, d, hex, n = 5) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = lerp(a, c, i / n), w = lerp(a, c, (i + 1) / n), v = lerp(b, d, j / n), z = lerp(b, d, (j + 1) / n); L([[u, v], [w, v], [w, z], [u, z]], hex); } };

/* where along a trader her plank lands, by her people (world/seaships-trade.js): a stretch of her rail with no shroud and no rung in it, the plank's whole width (Session 3937) */
export const GATE = { aurenne: -3.1, gate: 2.14 };

/* ---------------- the Gatelands' trader ---------------- */
const T = new Shape({ len: 27, beam: 10, fine: 3.2, full: 0.5, aft: 0.34, tuck: 2.4, keel: 2.7, rake: 1.2, over: 0.5,
  side: (t) => 3.7 + 0.35 * t * t + 1.35 * step(-t, 0.62, 0.05) + 2.5 * step(t, 0.42, 0.04) + (t < 0 ? 0.7 * Math.pow(-t, 4) : 0.35 * t * t), base: (t) => 3.7 + 1.2 * t * t,
  decks: [[-1, -0.62, 4.3], [-0.62, 0.42, 2.8], [0.42, 1, 5.2]], masts: [{ z: -1.2, h: 23.5, top: 15.2, r: 0.4, yards: [] }, { z: 9.2, h: 15, r: 0.21 }],
  section: [[1, 1], [1.01, 0.78], [1.04, 0.56], [1.02, 0.42], [0.76, 0.14], [0.05, 0]],
  ink: [0xa9854f, 0x6b4a2c, 0x8a6238, 0x2b221a, 0x2b221a], cap: 0x4a3320, trim: 0xc09a52, deck: 0xa88a5e, inside: 0x7a5c3a, face: 0x8a6238, lines: [[2, 0.17, 0x4a3320], [3, 0.12, 0x4a3320]] });
const TAWNY = 0xb5743a, TAWNY2 = 0xa4642e, PATCH = 0xc99a5e, tawny = (u) => (Math.floor(u * 6) % 2 ? TAWNY : TAWNY2);
const gateTrader = () => ({ S: make('sea-trader-gate', T, { near: 190, draw(m, H, b) {
  const W = 2.8, Q = 5.2, F = 4.3, lines = [], zq = 0.42 * H.L, zf = -0.62 * H.L;
  for (const e of [-1, 1]) steps(m, b, e * 2.9, 0.55, zq - 3.1, W, zq, Q); steps(m, b, 2.2, 0.55, zf + 1.7, W, zf, F, { rail: false });
  bar(m, b, -2.3, 2.3, zq + 0.08, Q, 0x8a6238); for (const e of [-1, 1]) bar(m, b, e > 0 ? 3.5 : -4.5, e > 0 ? 4.5 : -3.5, zq + 0.08, Q, 0x8a6238);
  /* the forecastle's own little battlement, the after castle's door and its two lit windows */
  for (let i = -3; i <= 3; i++) m.ink(0x6b4a2c, WD).box(i * 0.95, F + 1.3, zf - 0.02, 0.3, 0.28, 0.09); m.ink(0x4a3320, WD).box(0, F + 1.02, zf - 0.02, 3.4, 0.06, 0.1); if (b) b.box(-1, zf - 0.02, 2.4, 0.1, 0, F, F + 1.5).soft = true; for (const x of [-3.2, -1.6, 0, 1.35]) m.ink(0x4a3320, WD).box(x, F + 0.5, zf - 0.02, 0.06, 0.5, 0.06);
  m.ink(0x3a2818, WD).box(0, W + 0.98, zq - 0.04, 0.56, 0.98, 0.06); if (m.fine) m.ink(0x6d4c2c, WD).box(0, W + 0.95, zq - 0.11, 0.47, 0.9, 0.02); for (const e of [-1, 1]) m.ink(0xffc766, SURF.window, 0).box(e * 1.35, W + 1.4, zq - 0.05, 0.24, 0.28, 0.04);
  /* a step inside her rail on either side, where her plank lands (world/seaships-trade.js; Session 3910) */
  for (const e of [-1, 1]) { const g = GATE.gate, x = e * (H.half(g / H.L) - 0.8); m.ink(0x9a7c52, WD, 0.1).box(x, W + 0.47, g, 0.34, 0.03, 0.55).box(x, W + 0.22, g, 0.3, 0.22, 0.48); if (b) b.floor(x, g, 0.34, 0.55, 0, W + 0.5); /* (a floor and no box: one steps up on to it) */ }
  /* what she carries: heaps of it, and all of it to be climbed on; and her hatch amidships kept clear, a plain cloth over it, for what she sells */
  m.ink(0x4a3320, WD).box(0, W + 0.2, 1.4, 1.25, 0.2, 1.4); stand(b, 0, 1.4, 1.25, 1.4, 0, W, W + 0.42); m.ink(0x8f8766, CL, 0.08).box(0, W + 0.41, 1.4, 1.3, 0.02, 1.3);
  bale(m, b, -0.9, W, -6.0, 0.72, 0.42, 0.62, 0.05, 0xb9a47a); bale(m, b, 0.7, W, -6.0, 0.7, 0.42, 0.62, -0.06, 0x9c6f56); bale(m, b, -0.1, W + 0.84, -6.0, 0.85, 0.4, 0.6, 0.1, 0xa8926a);
  crate(m, b, -3.3, W, -6.2, 0.66, 0.06); crate(m, b, -3.45, W, -4.7, 0.6, -0.08); crate(m, b, -3.35, W + 1.32, -6.1, 0.48, 0.3, 0x86683f); crate(m, b, 3.45, W, -4.4, 0.6, 0.1); for (const [x, z] of [[3.3, -3.0], [4.05, -2.6], [3.4, -2.2], [4.1, -1.75], [3.45, -1.35]]) cask(m, b, x, W, z, 1.05); bale(m, b, -3.7, W, -2.8, 0.8, 0.45, 0.6, 0.05, 0x9c6f56); bale(m, b, -3.7, W, -1.4, 0.8, 0.45, 0.6, -0.04, 0xb9a47a);
  /* her stern: four windows, a gallery under them, one great lantern */
  const zs = H.L + 0.44; windows(m, zs - 0.08, 4.3, 4, 1.4, 0.42, 0.48, 0x4a3320); m.ink(0xc09a52, WD).box(0, 5.25, zs, 3.2, 0.08, 0.1).box(0, 3.4, zs - 0.04, 3.1, 0.1, 0.14); lantern(m, 0, H.side(1), H.L + 0.3, 1.6, 0.6); for (const e of [-1, 1]) lantern(m, e * 4.0, H.side(0.45), 6.1, 0.8, 0.35);
  wheel(m, b, Q, 10.4); stand(b, 0, 12.0, 1.6, 0.3, 0, Q, Q + 0.4); m.ink(0x5a4128, WD).box(0, Q + 0.35, 12.0, 1.6, 0.05, 0.3); for (const e of [-1, 1]) m.box(e * 1.2, Q + 0.15, 12.0, 0.08, 0.15, 0.25);
  m.ink(0x5c3f28, WD).spar([0, F + 0.4, -10.8], [0, 8.0, -18.6], 0.26, 0.11); m.ink(0x5c3f28, WD).spar([0, 14.3, 13.5], [0, 8.6, 6.1], 0.08, 0.13);
  m.ink(0x33261b, WD); m.drum(0, W, -4.6, 0.24, 0.2, 0.9, m.fine ? 8 : 5); if (b) b.circle(0, -4.6, 0.3, W, W + 0.95).soft = true;
  lines.push(...shrouds(m, H, H.s.masts[0]), ...rungs(m, H, 3.4)); m.ink(0x4a3c28, 0); m.rope([0, 23, -1.2], [0, 7.9, -18.4]); m.rope([0, 23, -1.2], [0, 14.6, 9.2]); m.rope([0, 14.7, 9.2], [0, H.side(1) + 0.4, H.L]);
  return lines;
}, canvas(c) {
  const n = c.fine ? 6 : 3, A = [0, 14.2, 13.4], B = [0, 8.7, 6.2], D = [0, 8.2, 13.6]; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const G = (u, v) => A.map((q, k) => lerp(lerp(q, B[k], u), D[k], v) + (k === 0 ? 0.8 * Math.sin(PI * u) * Math.sin(PI * Math.min(1, v * 1.1)) : 0)); c.ink((i + j) % 2 ? TAWNY : TAWNY2, CL, 0.05).q(G(i / n, j / n), G((i + 1) / n, j / n), G((i + 1) / n, (j + 1) / n), G(i / n, (j + 1) / n), [1, 0, 0]); }
  pennant(c, 23.7, -1.2, 4.5, 0x4f7466, 0.42);
} }), rigs: [{ z: -1.2, y: 17.2, w: 8.4, foot: 6.2, fw: 7.7, belly: 2.0, r: 0.24, ink: tawny, reef: 0xb0702f, mark: (L) => { patch(L, 0.6, 0.5, 0.77, 0.71, PATCH); patch(L, 0.2, 0.19, 0.31, 0.32, 0x94602f); } }], lamps: [[0, 8.0, 13.8, 1], [0, 15.4, -1.2, 0.8]], helm: [0, 5.2, 11.3], warm: true });

/* ---------------- the Crown's patrol ---------------- */
const P = new Shape({ len: 36, beam: 6.3, fine: 1.9, full: 0.92, aft: 0.4, keel: 1.9, rake: 1.9, over: 1.1,
  side: (t) => 2.7 + 0.25 * t * t + 0.7 * step(-t, 0.7, 0.05) + 1.55 * step(t, 0.58, 0.04) + (t < 0 ? 0.8 * Math.pow(-t, 4) : 0.55 * t * t), base: (t) => 2.7 + 0.95 * t * t,
  decks: [[-1, -0.7, 2.5], [-0.7, 0.58, 1.8], [0.58, 1, 3.25]], masts: [{ z: -7.8, h: 23, top: 13.6, r: 0.29, yards: [] }, { z: 3.2, h: 27, top: 16, r: 0.33, yards: [] }],
  ink: [0x8c1d19, 0x241d1a, 0x3a2a1e, 0x1c1815, 0x1c1815], cap: 0xb8892f, trim: 0xb8892f, deck: 0x9d8058, inside: 0x6b241c, face: 0x6b241c, lines: [[1, 0.1, 0xb8892f], [2, 0.1, 0x1f1a17]] });
const RED = 0xa3201a, RED2 = 0x8c1916, GOLD = 0xc8963a, red = (u, v) => (u < 0.075 || u > 0.925 || v > 0.9 || v < 0.08 ? GOLD : Math.floor(u * 8) % 2 ? RED : RED2);
const patrol = () => ({ S: make('sea-patrol-crown', P, { near: 250, draw(m, H, b) {
  const W = 1.8, Q = 3.25, F = 2.5, lines = [], zq = 0.58 * H.L, zf = -0.7 * H.L;
  for (const e of [-1, 1]) { steps(m, b, e * 1.75, 0.5, zq - 2.1, W, zq, Q); steps(m, b, e * 1.2, 0.5, zf + 0.9, W, zf, F, { rail: false }); }
  bar(m, b, -1.2, 1.2, zq + 0.08, Q, 0x8c1d19); m.ink(0x2a1a14, WD).box(0, W + 0.68, zq - 0.03, 0.45, 0.68, 0.05);
  m.ink(0x33261b, WD).box(0, W + 0.2, -2.4, 0.95, 0.2, 1.4); if (m.fine) { m.ink(0x5c3f28, WD); for (let i = -2; i <= 2; i++) m.box(i * 0.36, W + 0.42, -2.4, 0.16, 0.03, 1.34); } stand(b, 0, -2.4, 0.95, 1.4, 0, W, W + 0.45); for (const [x, z] of [[2.2, -9.4], [-2.25, -9.6], [-2.35, 6.4]]) cask(m, b, x, W, z, 0.95, 0x5e4430);
  /* long shields along her rail, red and gold in turn, and the oars lashed under them */
  for (const e of [-1, 1]) for (let i = 0; i < 13; i++) { const z = -8.6 + i * 1.35, t = z / H.L; shield(m, e * (H.half(t) + 0.02), H.side(t) - 0.12, z, e, 0.52, i % 2 ? 0x8c1d19 : 0xb8892f, i % 2 ? 0xb8892f : 0x5a1512, 1.45); }
  if (m.fine) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) m.ink(0xa08257, WD, 0.1).spar([e * (2.7 - 0.05 * i), W + 0.12 + i * 0.09, -8.5 + i * 0.3], [e * (2.75 - 0.05 * i), W + 0.12 + i * 0.09, -0.6 + i * 0.25], 0.045);
  /* a beak shod in bronze, low over the water, and the spar above it */
  m.ink(0x35291f, WD).spar([0, 1.5, -H.L + 0.6], [0, 1.15, -H.L - 3.4], 0.5, 0.2); m.ink(0xb8892f, SURF.gilt).spar([0, 1.17, -H.L - 3.2], [0, 1.05, -H.L - 4.7], 0.26, 0.03); m.ink(0x5c3f28, WD).spar([0, F + 0.5, -H.L + 3.2], [0, 7.8, -H.L - 7.2], 0.21, 0.08); m.ink(0xb8892f, SURF.gilt).spar([0, H.side(-1) - 0.1, -H.L - 1.4], [0, H.side(-1) + 1.3, -H.L - 2.5], 0.26, 0.1);
  const zs = H.L + 0.8; windows(m, zs, 2.75, 3, 1.05, 0.33, 0.4, 0x1f1a17); m.ink(0xb8892f, SURF.gilt).box(0, 3.45, zs + 0.14, 1.75, 0.07, 0.08).box(0, 2.05, zs + 0.02, 1.7, 0.06, 0.08); for (const e of [-1, 1]) lantern(m, e * 1.3, H.side(1), H.L + 0.85, 1.5, 0.6);
  wheel(m, b, Q, 13.0); lines.push(...shrouds(m, H, H.s.masts[0]), ...shrouds(m, H, H.s.masts[1]), ...rungs(m, H, 8.2));
  m.ink(0x4a3c28, 0); m.rope([0, 22.5, -7.8], [0, 7.7, -H.L - 7]); m.rope([0, 26.5, 3.2], [0, 13.7, -7.6]); m.rope([0, 26.5, 3.2], [0, H.side(1) + 0.4, H.L]);
  return lines;
}, canvas(c, H) {
  const n = c.fine ? 6 : 3, A = [0, 20.4, -8.2], B = [0, 7.8, -H.L - 6.8], D = [0.9, 4.9, -13.2]; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const G = (u, v) => A.map((q, k) => lerp(lerp(q, B[k], u), D[k], v) + (k === 0 ? 0.7 * Math.sin(PI * u) * Math.sin(PI * Math.min(1, v * 1.1)) : 0)); c.ink(j === n - 1 ? GOLD : RED, CL, 0.05).q(G(i / n, j / n), G((i + 1) / n, j / n), G((i + 1) / n, (j + 1) / n), G(i / n, (j + 1) / n), [1, 0, 0]); }
  pennant(c, 27.2, 3.2, 8.5, RED, 0.5); pennant(c, 23.1, -7.8, 4.5, GOLD, 0.35);
} }), rigs: [{ z: -7.8, y: 11.6, w: 5.7, foot: 4.4, fw: 5.5, belly: 1.4, r: 0.15, ink: red, reef: RED }, { z: -7.8, y: 18.6, w: 4.3, foot: 12.3, fw: 5.5, belly: 1.1, r: 0.12, ink: red, reef: RED }, { z: 3.2, y: 13.6, w: 6.7, foot: 4.6, fw: 6.4, belly: 1.7, r: 0.17, ink: red, reef: RED, mark: (L, w, h) => { /* the Crown's: a gate, two posts and a round head */ const g = (x, y) => [0.5 + x / w, 0.5 - y / h]; for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const y = 0.7 - 3.4 * i / 9, z = 0.7 - 3.4 * (i + 1) / 9; L([g(e * 1.55, y), g(e * 2.3, y), g(e * 2.3, z), g(e * 1.55, z)], GOLD); } arc(L, g, 0, 0.7, 1.55, 2.3, 0, PI, GOLD); } }, { z: 3.2, y: 21.8, w: 5, foot: 14.4, fw: 6.4, belly: 1.3, r: 0.13, ink: red, reef: RED }], lamps: [[1.3, 6.3, 18.9, 1], [-1.3, 6.3, 18.9, 1], [0, 16.4, 3.2, 0.7]], helm: [0, 3.25, 13.75] });

/* ---------------- the Mark's raider ---------------- */
const curl = (t) => Math.pow(Math.max(0, (Math.abs(t) - 0.62) / 0.38), 2.1);
const R = new Shape({ len: 32, beam: 5.8, fine: 1.9, full: 0.86, aft: 0.95, tuck: 2.3, keel: 1.1, rake: 1.6, over: 1.4, foot: 0.7,
  side: (t) => 1.75 + 0.25 * t * t + 2.6 * curl(t), decks: [[-1, -0.7, 1.25], [-0.7, 0.7, 0.8], [0.7, 1, 1.35]], masts: [{ z: -0.6, h: 18.4, r: 0.27, yards: [] }],
  section: [[1, 1], [0.99, 0.8], [0.93, 0.62], [0.84, 0.47], [0.55, 0.16], [0.05, 0]], ink: [0x1d1a19, 0x2a2523, 0x1a1716, 0x141211, 0x141211], cap: 0x3c3733, trim: 0x4a4540, deck: 0x4c4136, inside: 0x2a2420, face: 0x2a2420, seam: 0x241e19, lines: [[1, 0.07, 0x4a4540], [2, 0.07, 0x37322e], [3, 0.07, 0x37322e]] });
const BLACK = 0x131215, BLACK2 = 0x1b1a1e, ASH = 0x8b8a88;
const black = (u) => (Math.floor(u * 9) % 2 ? BLACK : BLACK2);
const redLamp = (m, x, y, z) => { m.ink(0x2a2624, 0).drum(x, y, z, 0.2, 0.2, 0.08, 6).drum(x, y + 0.6, z, 0.24, 0.05, 0.22, 6); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; m.spar([x + Math.cos(a) * 0.17, y + 0.05, z + Math.sin(a) * 0.17], [x + Math.cos(a) * 0.17, y + 0.65, z + Math.sin(a) * 0.17], 0.02, 0.02, 3); } m.ink(0xc23a20, 0, 0).drum(x, y + 0.1, z, 0.1, 0.12, 0.42, 6); };
const markRaider = () => ({ S: make('sea-raider-mark', R, { near: 210, draw(m, H, b) {
  const W = 0.8, lines = [];
  /* stem and stern run on up out of her planks, thick as a man, and curl over: two horns against the sky */
  for (const e of [-1, 1]) { const z0 = e * (H.L + (e < 0 ? 1.5 : 1.2)), y0 = H.side(e) - 0.5, K = m.fine ? 16 : 8, tall = e < 0 ? 1 : 0.8; let q = null; for (let i = 0; i <= K; i++) { const f = i / K, a = -0.35 + f * f * 4.6, r = 1; void r; const p = q ? [0, q[1] + Math.cos(a) * 7.4 * tall / K, q[2] + e * Math.sin(a + 0.35) * -5.4 * tall / K + e * (f < 0.35 ? 1.6 / K : 0)] : [0, y0 - 0.9, z0 - e * 0.4]; if (q && m.fine && (i === 5 || i === 8 || i === 11)) m.ink(0xa9adb0, 0, 0.03).spar(q.map((v, k) => lerp(v, p[k], 0.35)), q.map((v, k) => lerp(v, p[k], 0.6)), lerp(0.5, 0.19, f), lerp(0.5, 0.19, f), 7); if (q) m.ink(i > K * 0.8 ? 0x4a4540 : 0x241f1d, WD, 0.06).spar(q, p, lerp(0.46, 0.15, (i - 1) / K), lerp(0.46, 0.15, f), m.fine ? 7 : 5); q = p; } m.ink(0x5a5550, WD).spar([0, q[1] - 0.16, q[2]], [0, q[1] + 0.16, q[2]], 0.22, 0.22, 6); }
  /* round shields of black and iron the whole of her length, and the benches her people row from */
  for (const e of [-1, 1]) for (let i = 0; i < 15; i++) { const z = -9.1 + i * 1.3, t = z / H.L; shield(m, e * (H.half(t) + 0.02), H.side(t) - 0.06, z, e, 0.56, [0x1c1a1c, 0x55524e, 0x4a1613][i % 3], 0x6a6762); }
  for (const z of [-7.4, -5.0, 2.6, 5.0, 7.4]) { const w = H.half(z / H.L) - 0.15; m.ink(0x3a3028, WD, 0.08).box(0, W + 0.42, z, w, 0.04, 0.17); for (const e of [-1, 1]) m.box(e * w * 0.6, W + 0.2, z, 0.06, 0.2, 0.12); if (b) { b.floor(0, z, w, 0.17, 0, W + 0.46); b.box(0, z, w, 0.15, 0, W, W + 0.42).soft = true; } }
  if (m.fine) for (const e of [-1, 1]) for (let i = 0; i < 5; i++) m.ink(0x5a4c3c, WD, 0.1).spar([e * (0.55 + 0.1 * i), 3.0 + (i % 2) * 0.1, -6.8 + i * 0.2], [e * (0.5 + 0.1 * i), 3.0 + (i % 2) * 0.1, 6.0 + i * 0.2], 0.05);
  for (const z of [-6.4, 5.6]) { m.ink(0x2a2420, WD).box(0, 2.0, z, 0.07, 1.2, 0.08).box(0, 2.88, z, 1.15, 0.06, 0.08); if (b) b.box(0, z, 0.1, 0.12, 0, W, 2.9).soft = true; }
  cask(m, b, -1.5, W, -2.6, 0.95, 0x3a3028); cask(m, b, -1.45, W, -1.8, 0.95, 0x3a3028); crate(m, b, 1.5, W, 1.0, 0.42, 0.1, 0x4a3e32);
  /* the steering oar over her quarter, and its bar */
  m.ink(0x3a3028, WD).spar([H.half(0.72) + 0.35, 2.75, 10.9], [H.half(0.72) + 0.5, -1.9, 12.6], 0.1, 0.09); m.box(H.half(0.72) + 0.5, -1.3, 12.5, 0.06, 0.95, 0.42); m.ink(0x4a3e32, WD).spar([H.half(0.72) + 0.34, 2.4, 11.0], [0.42, 1.88, 10.7], 0.055, 0.045);
  /* the lamp on her stem: red, in an iron cage */
  m.ink(0x2a2624, 0).spar([0, 4.6, -H.L - 1.3], [0, 4.5, -H.L - 2.9], 0.07, 0.05); redLamp(m, 0, 3.55, -H.L - 2.9);
  /* and one of the same under each beam the oars lie on, for her people to see their hands by (Session 3874) */
  for (const [x, z] of [[-0.95, -6.4], [0.95, 5.6]]) { m.ink(0x2a2624, 0).spar([x, 2.84, z], [x, 2.62, z], 0.015, 0.015, 3); redLamp(m, x, 2.0, z); }
  /* carved boards stood up on her rail toward both ends, highest at the ends: black wood, and two bands of pale inlay that go over and under one another the length of them; and
     three bands of silver round each horn (Session 3910) */
  for (const e of [-1, 1]) for (const g of [-1, 1]) { const N = m.fine ? 14 : 5, up = (f) => 0.2 + 0.75 * f * f, P = (f, h, o) => { const t = g * lerp(0.6, 0.955, f); return [e * (H.half(t) + 0.03 + o), H.side(t) + up(f) * h, t * H.L]; };
    for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; for (const o of [0.045, -0.045]) m.ink(0x211c1a, WD, 0.05).q(P(a, 0, o), P(c, 0, o), P(c, 1, o), P(a, 1, o), [e * Math.sign(o), 0, 0]); m.ink(0x4a4540, WD).spar(P(a, 1, 0), P(c, 1, 0), 0.065, 0.065, 4);
      if (m.fine) for (const k of [0, 1]) for (let j = 0; j < 3; j++) { const u = lerp(a, c, j / 3), v = lerp(a, c, (j + 1) / 3), y = (f) => 0.5 + 0.34 * Math.sin(f * N * PI * 0.75 + k * PI), over = Math.cos((u + v) / 2 * N * PI * 0.75) * (k ? -1 : 1) > 0 ? 0.075 : 0.06; m.ink(k ? 0xa99a80 : 0x8d9296, WD, 0.04).spar(P(u, y(u), over), P(v, y(v), over), 0.032, 0.032, 3); } } }
  /* the vane at her masthead: iron, cut to a beast's tail, with a silver edge */
  { const y = H.s.masts[0].h + 0.35, z = H.s.masts[0].z; m.ink(0x37332f, 0).spar([0, y - 0.5, z], [0, y + 0.9, z], 0.04, 0.03, 4); for (const o of [-0.015, 0.015]) for (const [a, c, d, f] of [[[0, y + 0.8, z], [0, y + 0.75, z + 1.3], [0, y + 0.3, z + 0.95], [0, y, z]], [[0, y + 0.75, z + 1.3], [0, y + 1.0, z + 1.75], [0, y + 0.45, z + 1.35], [0, y + 0.3, z + 0.95]]]) m.ink(0x2c2a2a, 0).q(...[a, c, d, f].map((p) => [o, p[1], p[2]]), [Math.sign(o), 0, 0]); m.ink(0xa9adb0, 0).spar([0, y + 0.8, z], [0, y + 0.75, z + 1.3], 0.035, 0.035, 3).spar([0, y + 0.75, z + 1.3], [0, y + 1.0, z + 1.75], 0.035, 0.02, 3); }
  const K = H.s.masts[0]; lines.push(...rungs(m, H, 3.8)); m.ink(0x35302b, 0); m.rope([0, 18, K.z], [0, 5.4, -H.L - 1]); m.rope([0, 18, K.z], [0, 5, H.L + 0.8]); for (const e of [-1, 1]) for (const z of [-2.4, 0.4, 1.8]) m.rope([0, 17.4, K.z], [e * H.half(z / H.L), H.side(z / H.L), z], 0.03);
  return lines;
}, canvas(c) { pennant(c, 18.7, -0.6, 3.4, 0x4a1613, 0.4); } }), rigs: [{ z: -0.6, y: 16.2, w: 8.7, foot: 4.3, fw: 8.3, belly: 2.3, r: 0.19, ink: black, reef: 0x17161a, mark: (L, w, h) => arc(L, (x, y) => [0.5 + x / w, 0.47 - y / h], 0, 0, 2.7, 3.9, 1.25, 1.25 + 5.45, ASH) }], lamps: [[0, 3.95, -18.9, 0.8, true], [-0.95, 2.32, -6.4, 0.45, true], [0.95, 2.32, 5.6, 0.45, true]], helm: [0.05, 1.35, 11.5] });

/* ---------------- Aurenne's trader (Session 3910) ---------------- */
/* a long yard that slants down to the bow with a sail in a point hung from it: `slant` how steep, `w` half the yard, `drop` how deep the sail's lower corner hangs, `at` where along
   the yard that is (-1 its high end aft, 1 its low one). It lies along the ship, and its canvas fills to whichever side is away from the wind (`trim`) */
const A = new Shape({ len: 29, beam: 9.9, fine: 2.7, full: 0.56, aft: 0.4, tuck: 2.3, keel: 2.7, rake: 2.1, over: 1.5,
  side: (t) => 3.45 + 0.4 * t * t + 1.35 * step(-t, 0.64, 0.05) + 1.85 * step(t, 0.3, 0.035) + 1.9 * step(t, 0.66, 0.035) + (t < 0 ? 1.0 * Math.pow(-t, 4) : 0.3 * t * t), base: (t) => 3.45 + 1.75 * t * t,
  decks: [[-1, -0.64, 3.9], [-0.64, 0.3, 2.5], [0.3, 0.66, 4.45], [0.66, 1, 6.45]], masts: [{ z: -8.2, h: 17.5, r: 0.24 }, { z: 1.6, h: 23, r: 0.36 }, { z: 11.0, h: 17.6, r: 0.2 }],
  section: [[1, 1], [1.02, 0.78], [1.06, 0.56], [1.02, 0.42], [0.74, 0.14], [0.05, 0]],
  ink: [0x3a6590, 0xe4dac3, 0xa8743f, 0x33302e, 0x33302e], cap: 0xd2a850, trim: 0xd2a850, deck: 0xb59868, inside: 0xd9cfb8, face: 0xe4dac3, seam: 0x8a6c44, lines: [[1, 0.12, 0xd2a850], [2, 0.12, 0xd2a850], [3, 0.1, 0x2f6197]] });
const WHITE = 0xe9e3d2, WHITE2 = 0xdcd4bf, BLUE = 0x35618f, GILT = 0xd2a850, gores = (u) => { const k = Math.floor(u * 9); return k % 3 === 1 ? BLUE : k % 2 ? WHITE2 : WHITE; };
/* a tall jar with two ears, stood in straw */
const jar = (m, b, x, y, z, hex, k = 1) => { m.ink(hex, 0, 0.08).drum(x, y, z, 0.1 * k, 0.24 * k, 0.38 * k, m.fine ? 9 : 5, false).drum(x, y + 0.38 * k, z, 0.24 * k, 0.09 * k, 0.3 * k, m.fine ? 9 : 5, false).drum(x, y + 0.68 * k, z, 0.09 * k, 0.13 * k, 0.14 * k, m.fine ? 8 : 4); if (m.fine) for (const e of [-1, 1]) m.spar([x + e * 0.1 * k, y + 0.76 * k, z], [x + e * 0.23 * k, y + 0.55 * k, z], 0.022 * k, 0.022 * k, 4); if (b) b.circle(x, z, 0.24 * k, y, y + 0.8 * k); };
/* a rail of turned posts, white, with a gilded top, from side to side */
const white = (m, b, x0, x1, z, y) => { m.ink(GILT, WD).box((x0 + x1) / 2, y + 0.95, z, (x1 - x0) / 2, 0.05, 0.09); m.ink(0xe4dac3, WD); if (m.fine) { const k = Math.max(1, Math.round((x1 - x0) / 0.34)); for (let i = 0; i <= k; i++) { const x = lerp(x0 + 0.06, x1 - 0.06, i / k); m.drum(x, y, z, 0.05, 0.085, 0.38, 6, false).drum(x, y + 0.38, z, 0.085, 0.04, 0.52, 6, false); } } if (b) b.box((x0 + x1) / 2, z, (x1 - x0) / 2, 0.09, 0, y - 0.1, y + 0.95).soft = true; };
const aurenneTrader = () => ({ S: make('sea-trader-aurenne', A, { near: 210, draw(m, H, b) {
  const W = 2.5, Q = 4.45, U = 6.45, F = 3.9, lines = [], zq = 0.3 * H.L, zu = 0.66 * H.L, zf = -0.64 * H.L;
  for (const e of [-1, 1]) { steps(m, b, e * 3.1, 0.55, zq - 3.0, W, zq, Q, { hex: 0xb59868, side: 0xe4dac3 }); steps(m, b, e * 2.7, 0.5, zu - 3.0, Q, zu, U, { hex: 0xb59868, side: 0xe4dac3 }); }
  steps(m, b, -2.1, 0.5, zf + 2.1, W, zf, F, { rail: false, hex: 0xb59868, side: 0xe4dac3 });
  white(m, b, -2.45, 2.45, zq + 0.08, Q); white(m, b, -2.1, 2.1, zu + 0.08, U); white(m, b, -1.5, 3.2, zf - 0.08, F);
  /* the cabin's doors, painted, and lit panes beside them; and a band of glazed tile over both */
  for (const [y, z, w] of [[W, zq, 2.3], [Q, zu, 2.0]]) { m.ink(0x23507f, WD).box(0, y + 0.95, z - 0.05, 0.6, 0.95, 0.05); m.ink(GILT, SURF.gilt).box(0, y + 1.78, z - 0.09, 0.66, 0.05, 0.04); if (m.fine) m.ink(GILT, SURF.gilt).drum(0.42, y + 0.9, z - 0.14, 0.04, 0.04, 0.08, 6); for (const e of [-1, 1]) { m.ink(0xffc766, SURF.window, 0).box(e * (w - 0.75), y + 1.3, z - 0.05, 0.24, 0.36, 0.04); if (m.fine) m.ink(0xe4dac3, WD).box(e * (w - 0.75), y + 1.3, z - 0.1, 0.025, 0.36, 0.02); } if (m.fine) for (let i = -11; i <= 11; i++) m.ink(i % 2 ? 0x2b6ea6 : 0xdfe6e4, SURF.gilt, 0.05).box(i * 0.19, y + 1.86 + 0.02, z - 0.03, 0.085, 0.085, 0.05); }
  for (const e of [-1, 1]) { const g = GATE.aurenne, x = e * (H.half(g / H.L) - 0.8); m.ink(0xb59868, WD, 0.1).box(x, W + 0.47, g, 0.34, 0.03, 0.55).ink(0xe4dac3, WD, 0.05).box(x, W + 0.22, g, 0.3, 0.22, 0.48); if (b) b.floor(x, g, 0.34, 0.55, 0, W + 0.5); /* (a floor and no box: one steps up on to it) */ }
  /* what she carries: jars in a rack, bales of dyed cloth, glass in straw; the hatch is where it is shown and sold */
  m.ink(0x5c4328, WD).box(0, W + 0.2, -3.1, 1.25, 0.2, 1.7); stand(b, 0, -3.1, 1.25, 1.7, 0, W, W + 0.42); m.ink(0x2b5f99, CL, 0.05).box(0, W + 0.41, -3.1, 1.3, 0.02, 1.5); m.ink(GILT, CL, 0.05); for (const e of [-1, 1]) m.box(e * 1.2, W + 0.42, -3.1, 0.06, 0.02, 1.5);
  for (let i = 0; i < 5; i++) jar(m, b, -4.0 + (i % 2) * 0.45, W, -0.5 + i * 0.52, [0xb06a3e, 0x9c5a34, 0xc07a48][i % 3], 1.1);
  bale(m, b, 3.9, W, 0.1, 0.55, 0.42, 0.6, 0.03, 0x2b5f99); bale(m, b, 3.9, W, 1.4, 0.55, 0.42, 0.6, -0.05, 0x9b3046); bale(m, b, 3.85, W + 0.84, 0.7, 0.5, 0.36, 0.55, 0.12, 0xc99a3a); crate(m, b, 3.55, W, -7.4, 0.5, 0.05); crate(m, b, -3.75, W, -6.0, 0.48, 0.08); crate(m, b, 2.5, W, -7.6, 0.42, -0.1);
  /* a gallery round her stern, two storeys of windows behind it, white posts, and a blue roof with gilt along it */
  const zs = H.L + 1.3, G2 = 3.05; windows(m, zs - 0.1, 4.0, 4, 1.35, 0.4, 0.55, 0x23507f); windows(m, zs + 0.12, 6.35, 4, 1.25, 0.36, 0.38, 0x23507f);
  m.ink(0xe4dac3, WD).box(0, 3.0, zs + 0.55, G2, 0.11, 0.7); m.ink(GILT, SURF.gilt).box(0, 2.86, zs + 1.2, G2 + 0.05, 0.06, 0.07); m.ink(0x2f6197, WD); for (const e of [-1, 0, 1]) m.spar([e * 2.4, 2.9, zs + 1.0], [e * 2.1, 1.5, zs - 0.35], 0.13, 0.09);
  if (m.fine) { m.ink(0xe4dac3, WD); for (let i = 0; i <= 16; i++) m.drum(lerp(-G2 + 0.08, G2 - 0.08, i / 16), 3.1, zs + 1.17, 0.05, 0.07, 0.7, 5, false); } m.ink(GILT, WD).box(0, 3.85, zs + 1.17, G2, 0.05, 0.08); for (const e of [-1, 1]) { m.ink(GILT, WD).box(e * G2, 3.85, zs + 0.55, 0.05, 0.05, 0.65); for (const x of [G2, 1.0]) m.ink(0xe4dac3, WD).spar([e * x, 3.1, zs + 1.17], [e * x, 5.15, zs + 1.17], 0.075, 0.065); }
  for (let i = 0; i < 6; i++) { const P = (k, d) => { const x = lerp(-G2 - 0.15, G2 + 0.15, k / 6); return [x, 5.55 - 0.42 * d + 0.12 * (1 - (x / G2) ** 2), zs + d * 1.35]; }; m.ink(i % 2 ? 0x2b5f99 : 0x24537f, WD, 0.05).q(P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1), [0, 1, 0.3]).q(P(i, 0).map((v, k) => v - (k === 1 ? 0.06 : 0)), P(i + 1, 0).map((v, k) => v - (k === 1 ? 0.06 : 0)), P(i + 1, 1).map((v, k) => v - (k === 1 ? 0.06 : 0)), P(i, 1).map((v, k) => v - (k === 1 ? 0.06 : 0)), [0, -1, -0.3]); } m.ink(GILT, SURF.gilt).box(0, 5.12, zs + 1.36, G2 + 0.2, 0.07, 0.05); if (b) b.box(0, zs + 0.45, G2, 0.85, 0, 2.7, 5.5);
  m.ink(GILT, SURF.gilt).box(0, 7.05, zs + 0.08, 3.1, 0.09, 0.09); lantern(m, 0, H.side(1), H.L + 1.0, 1.7, 0.7); for (const e of [-1, 1]) lantern(m, e * 2.75, H.side(1), H.L + 0.8, 1.0, 0.45);
  /* lit windows down the side of the after castle too */
  for (const e of [-1, 1]) for (const t of [0.4, 0.5, 0.6, 0.76, 0.87]) { const z = t * H.L, dx = (H.half(t + 0.03) - H.half(t - 0.03)) / (0.06 * H.L), yaw = Math.atan(dx), y = t > 0.66 ? 5.75 : 4.75, x = e * (H.half(t) * (t > 0.66 ? 0.965 : 0.95) + 0.05); m.ink(0xe4dac3, WD).box(x, y, z, 0.05, 0.42, 0.34, e * yaw); m.ink(0xffc766, SURF.window, 0).box(x + e * 0.035, y, z, 0.04, 0.31, 0.23, e * yaw); }
  wheel(m, b, Q, 7.6); m.ink(0x5a4128, WD).box(0, U + 0.4, 13.2, 1.5, 0.05, 0.28); stand(b, 0, 13.2, 1.5, 0.28, 0, U, U + 0.45); for (const e of [-1, 1]) m.box(e * 1.2, U + 0.18, 13.2, 0.08, 0.18, 0.22);
  /* her stem: a scroll, gilded, and a short spar */
  m.ink(0x6b4a2c, WD).spar([0, F + 0.5, -H.L + 2.4], [0, 7.2, -H.L - 5.4], 0.24, 0.1); { let q = null; for (let i = 0; i <= 12; i++) { const a = i / 12 * 4.6, r = 0.75 * (1 - i / 16), p = [0, 4.35 + Math.sin(a - 1.6) * r, -H.L - 2.75 - Math.cos(a - 1.6) * r]; if (q) m.ink(GILT, SURF.gilt).spar(q, p, 0.16 * (1 - i / 20), 0.15 * (1 - i / 20), 5); q = p; } m.ink(0x2f6197, WD).spar([0, 3.0, -H.L - 0.9], [0, 3.7, -H.L - 2.8], 0.4, 0.2); }
  lines.push(...rungs(m, H, 1.0)); m.ink(0x5a4a34, 0); m.rope([0, 17.2, -8.2], [0, 7.1, -H.L - 5.2]); m.rope([0, 22.6, 1.6], [0, 17, -8.1]); m.rope([0, 22.6, 1.6], [0, 17.2, 11]); for (const e of [-1, 1]) for (const [k, z, h] of [[0, -8.2, 15.8], [1, 1.6, 21], [2, 11, 16.4]]) for (const d of k === 1 ? [1.0, 2.0, 3.0] : [0.9, 1.8]) { const t = (z + d) / H.L; m.rope([0, h, z], [e * H.half(t), H.side(t), z + d], 0.028); }
  return lines;
}, canvas(c) { pennant(c, 23.4, 1.6, 6.5, BLUE, 0.45); pennant(c, 17.9, -8.2, 3.6, WHITE, 0.35); pennant(c, 18.0, 11, 3.6, WHITE, 0.35); } }),
rigs: [{ z: -8.2, y: 12.6, w: 7.6, drop: 8.7, at: -0.1, slant: 0.62, belly: 1.7, r: 0.15, ink: gores, reef: WHITE2 }, { z: 1.6, y: 15.8, w: 11, drop: 11.6, at: -0.1, slant: 0.66, belly: 2.5, r: 0.2, ink: gores, reef: WHITE2 }, { z: 11.0, y: 13.6, w: 5.8, drop: 5.8, at: -0.1, slant: 0.72, belly: 1.2, r: 0.12, ink: gores, reef: WHITE2 }],
lamps: [[0, 9.2, 15.5, 1], [2.75, 8.5, 15.3, 0.6], [-2.75, 8.5, 15.3, 0.6]], helm: [0, 4.45, 8.5] });

/* ---------------- the Gatelands' raider (Session 3910) ---------------- */
/* a coast carrier's hull with her castles cut away: nothing carved and nothing painted, planks of three woods where she has been holed, and two masts of smoked canvas */
const J = new Shape({ len: 29, beam: 6.3, fine: 2.3, full: 0.62, aft: 0.45, tuck: 2.6, keel: 1.7, rake: 1.7, over: 0.7,
  side: (t) => 2.05 + 0.5 * t * t + 0.95 * step(t, 0.56, 0.04) + (t < 0 ? 0.9 * Math.pow(-t, 4) : 0), base: (t) => 2.05 + 0.9 * t * t, decks: [[-1, 0.56, 1.05], [0.56, 1, 2.1]], masts: [{ z: -2.4, h: 18.6, r: 0.28 }, { z: 9.6, h: 12.6, r: 0.18 }],
  ink: [0x6d5636, 0x54402a, 0x5e4a30, 0x231d18, 0x231d18], cap: 0x3f3122, trim: 0x4c3b28, deck: 0x7d6848, inside: 0x54402a, face: 0x54402a, seam: 0x443521, lines: [[1, 0.09, 0x3f3122], [2, 0.07, 0x44352a], [3, 0.07, 0x44352a]] });
const SMOKE = 0x4f3a28, SMOKE2 = 0x46331f, smoke = (u) => (Math.floor(u * 6) % 2 ? SMOKE : SMOKE2);
const gateRaider = () => ({ S: make('sea-raider-gate', J, { near: 200, draw(m, H, b) {
  const W = 1.05, Q = 2.1, lines = [], zq = 0.56 * H.L; for (const e of [-1, 1]) steps(m, b, e * 1.7, 0.5, zq - 1.5, W, zq, Q, { rail: false });
  bar(m, b, -1.1, 1.1, zq + 0.08, Q, 0x5e4a30);
  /* planks let in where she was holed, and hides nailed along her rail to stop arrows */
  if (m.fine) for (const [e, t, y, l, c] of [[1, -0.42, 1.2, 1.3, 0x9a8258], [1, 0.1, 0.75, 1.0, 0x7e7a6a], [-1, -0.15, 1.15, 1.5, 0x9a8258], [-1, 0.36, 0.8, 1.1, 0x86683f], [1, 0.42, 1.25, 0.9, 0x86683f], [-1, -0.55, 0.95, 0.9, 0x7e7a6a]]) { const z = t * H.L, yaw = Math.atan((H.half(t + 0.03) - H.half(t - 0.03)) / (0.06 * H.L)) * e; m.ink(c, WD, 0.1).box(e * (H.half(t) + 0.02), y, z, 0.06, 0.16, l, yaw); m.ink(0x2a2622, 0); for (const q of [-0.8, 0, 0.8]) m.box(e * (H.half(t) + 0.08), y, z + q * l * 0.9, 0.03, 0.03, 0.03); }
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const t = -0.62 + i * 0.13, z = t * H.L, hex = [0x6a5138, 0x4d3c2c, 0x83694a][(i + (e > 0 ? 1 : 0)) % 3], y1 = H.side(t) + 0.02, x = e * (H.half(t) + 0.09), l = 0.78, k = 0.62 + 0.14 * ((i * 7) % 3); m.ink(hex, CL, 0.12).q([x, y1, z - l], [x, y1, z + l], [x + e * 0.05, y1 - k, z + l * 0.7], [x + e * 0.05, y1 - k - 0.12, z - l * 0.8], [e, 0, 0]); }
  for (const z of [-7.8, -5.6, 1.6, 3.8]) { const w = H.half(z / H.L) - 0.15; m.ink(0x5e4a30, WD, 0.08).box(0, W + 0.42, z, w, 0.04, 0.17); for (const e of [-1, 1]) m.box(e * w * 0.6, W + 0.2, z, 0.06, 0.2, 0.12); if (b) { b.floor(0, z, w, 0.17, 0, W + 0.46); b.box(0, z, w, 0.15, 0, W, W + 0.42).soft = true; } }
  crate(m, b, 1.6, W, -0.6, 0.45, 0.1); cask(m, b, -1.7, W, -0.4, 0.95); cask(m, b, -1.75, W, 0.5, 0.95); crate(m, b, -1.5, W, -10.0, 0.38, 0.2); if (m.fine) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) m.ink(0x8a7452, WD, 0.1).spar([e * (2.55 - 0.06 * i), W + 0.14 + i * 0.1, -6.0 + i * 0.3], [e * (2.65 - 0.06 * i), W + 0.14 + i * 0.1, 3.0 + i * 0.25], 0.045);
  m.ink(0x5c4731, WD).spar([0, 2.6, -H.L + 1.6], [0, 5.6, -H.L - 5.0], 0.19, 0.08); wheel(m, b, Q, 12.0);
  m.ink(0x2a2624, 0).spar([0, 3.6, -H.L - 1.2], [0, 3.5, -H.L - 2.6], 0.06, 0.05); redLamp(m, 0, 2.6, -H.L - 2.6); m.ink(0x2a2624, 0).spar([-2.2, Q, 9.0], [-2.2, Q + 1.4, 9.0], 0.05, 0.05); redLamp(m, -2.2, Q + 1.4, 9.0);
  lines.push(...rungs(m, H, 5.2)); m.ink(0x40372c, 0); m.rope([0, 18.2, -2.4], [0, 5.5, -H.L - 4.9]); m.rope([0, 18.2, -2.4], [0, 12.4, 9.6]); m.rope([0, 12.4, 9.6], [0, H.side(1), H.L]); for (const e of [-1, 1]) for (const d of [0.7, 1.6, 2.5]) { const t = (-2.4 + d) / H.L; m.rope([0, 17.2, -2.4], [e * H.half(t), H.side(t), -2.4 + d], 0.03); }
  return lines;
}, canvas(c) { pennant(c, 18.9, -2.4, 2.6, 0x6a5a40, 0.34); } }),
rigs: [{ z: -2.4, y: 15.6, w: 6.6, foot: 4.6, fw: 6.3, belly: 1.8, r: 0.17, ink: smoke, reef: 0x3f2f1f, mark: (L) => { patch(L, 0.16, 0.12, 0.34, 0.33, 0xa38a5e); patch(L, 0.58, 0.44, 0.82, 0.68, 0x6b6a58); patch(L, 0.3, 0.7, 0.44, 0.86, 0x8a4a30); } }, { z: 9.6, y: 11.0, w: 3.6, foot: 5.0, fw: 3.6, belly: 1.0, r: 0.12, ink: smoke, reef: 0x3f2f1f, mark: (L) => { patch(L, 0.5, 0.2, 0.78, 0.5, 0xa38a5e); } }], lamps: [[0, 2.9, -17.1, 0.8, true], [-2.2, 3.7, 9.0, 0.5, true]], helm: [0, 2.1, 12.8] });

/* ---------------- the canvas, and one of them hung in the world ---------------- */
/* how many of each are drawn at once: no two traders are in sight together (seaships-course.js, `APART`), and there is one raider a day */
export const SHIPS = { 'trader:aurenne': 2, 'trader:gate': 1, 'patrol:crown': 1, 'raider:mark': 1, 'raider:gate': 1 };
const MAKES = { 'trader:aurenne': aurenneTrader, 'trader:gate': gateTrader, 'patrol:crown': patrol, 'raider:mark': markRaider, 'raider:gate': gateRaider }, built = {};
/* what is sewn on a sail, a hand's breadth off it on both its sides: the canvas is asked where it is (`Pen.sail`), and the mark lies on that */
function sewn(m, q, d, z) {
  const P = (u, v, o) => { const w = lerp(q.w, q.fw, v) * 0.95, f = v * 10, j = Math.floor(f), r = (k) => Math.sin(Math.min(1, k * 1.1) * PI * 0.66), i = u * 16, n = Math.floor(i), c = (k) => 1 - 0.6 * (2 * k - 1) ** 2, b = lerp(r(j / 10), r((j + 1) / 10), f - j) * lerp(c(n / 16), c((n + 1) / 16), i - n) * q.belly; return [lerp(-w, w, u), -0.1 - (d - 0.1) * v, z - b + o]; };
  q.mark((c, hex) => { for (const o of [-0.06, 0.06]) m.ink(hex, CL, 0.04).q(...c.map(([u, v]) => P(u, v, o)), [0, 0, o], [1, 1, 1, 1], c.map(([, v]) => v * 0.16)); }, 2 * q.w * 0.95, d);
}
/* canvas in a point, hung from its yard: the yard lies along x, the low end at +x, and the sail's lower corner is `drop` under it. In strips from the yard down */
function point(m, q) {
  const n = 14, k = 9, z = -0.3, P = (u, v) => { const e = lerp(-0.96, 0.96, u) * q.w, c = q.at * q.w, full = Math.sin(Math.min(1, v * 1.15) * PI * 0.8) * Math.sin(PI * lerp(0.12, 0.88, u)) * q.belly * (1 - v * 0.35); return [lerp(e, c, v), -0.08 - q.drop * v, z - full]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i / n, b = (i + 1) / n, v = j / k * 0.985, w = (j + 1) / k * 0.985, s = (y) => 0.92 - 0.1 * y; m.ink(q.ink((a + b) / 2, v), CL, 0.04).q(P(a, v), P(b, v), P(b, w), P(a, w), [0, 0, -1], [s(v), s(v), s(w), s(w)], [v, v, w, w].map((y) => y * 0.12)); }
}
/* built once; its canvas about its own yard, so that it can be let down from it (`y` scaled) and turned about the mast */
function kind(id) {
  if (built[id]) return built[id]; const K = built[id] = MAKES[id](), S = K.S; S.root.name = 'sea:ship:' + id;
  K.sails = K.rigs.map((q) => ({ q,
    yard: S.extra((m) => { m.ink(0x4a3524, WD, 0.05).spar([-q.w, 0, -0.42], [0, 0, -0.42], q.r * 0.6, q.r).spar([0, 0, -0.42], [q.w, 0, -0.42], q.r, q.r * 0.6); for (const e of [-1, 1]) m.ink(0x4a3c28, 0).spar([0, 1.6, -0.1], [e * q.w * 0.9, 0.08, -0.42], 0.022, 0.022, 3); }),
    cloth: S.extra((m) => { if (q.drop) { point(m, q); return; } const d = q.y - q.foot, z = -0.62; m.sail([-q.w * 0.95, -0.1, z], [q.w * 0.95, -0.1, z], [q.fw * 0.95, -d, z], [-q.fw * 0.95, -d, z], q.belly, [0, 0, -1], q.ink, 0.16, 16, 10); if (q.mark) sewn(m, q, d, z); }, true),
    roll: S.extra((m) => m.furl([-q.w * 0.92, -0.05, -0.62], [q.w * 0.92, -0.05, -0.62], q.r + 0.16, q.reef), true),
  })); for (const e of K.sails) for (const n of ['yard', 'cloth', 'roll']) { e[n].name = `sea:ship:${id}:${n}`; e[n].castShadow = true; } return K;
}
export function berth(what, people, n = 0) {
  const id = what + ':' + people, K = kind(id), S = K.S, root = new THREE.Group(), hang = (m) => { const q = new THREE.Mesh(m.geometry, m.material); q.name = m.name; q.castShadow = m.castShadow; q.receiveShadow = true; q.matrixAutoUpdate = false; return q; }; root.name = `sea:ship:${id}:${n}`; root.matrixAutoUpdate = false;
  const builds = S.builds.map((g) => { const h = new THREE.Group(); h.matrixAutoUpdate = false; for (const m of g.children) h.add(hang(m)); root.add(h); return h; });
  const deck = new Deck(`sea:ship:${id}:${n}`, 'sea', { out: (x, z) => S.H.out(x, z), reach: S.H.L + 8, low: Math.min(...S.H.s.decks.map((d) => d[2])) }); deck.body = S.deck.body;   /* (what is solid of one is what is solid of the other: nothing in it ever moves) */
  const rigs = K.sails.map((e) => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.position.set(0, e.q.y, e.q.z); const [yard, cloth, roll] = [e.yard, e.cloth, e.roll].map(hang); cloth.matrixAutoUpdate = true; g.add(yard, cloth, roll); root.add(g); return { g, cloth, roll, slant: e.q.slant || 0 }; });
  return { id, kind: what, people, n, H: S.H, near: S.near, root, builds, deck, rigs, lines: S.lines /* the ways up her (world/seaships-climb.js; Session 3937) */, lamps: K.lamps, helm: K.helm,
    show(d) { builds[0].visible = d < S.near; builds[1].visible = !builds[0].visible; },
    /* `turn`: the yards about their masts; `out`: how much canvas is down, 0 to 1; `full`: how hard the wind is in it. A yard that slants lies along her, and its canvas fills to the lee side */
    trim(turn, out, full) { for (const r of rigs) { const o = out > 0.04, k = lerp(0.25, 1.1, full); if (r.slant) { r.g.rotation.set(0, PI / 2 + turn * 0.45, -r.slant); } else r.g.rotation.y = turn; r.cloth.visible = o; r.roll.visible = !o; if (o) { r.cloth.scale.set(1, out, r.slant ? k * Math.max(0.15, Math.abs(Math.tanh(turn * 6))) * (turn < 0 ? -1 : 1) : k); r.cloth.position.z = r.slant ? 0 : -0.62 * (1 - r.cloth.scale.z); } } } };
}
