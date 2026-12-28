// The eleven ships moored in the fog that stays (Session 3817; docs/regions/the-sea.md, the fifth of its seven places), as they are built and where each lies.
// world/fogship-kit.js draws a hull from a description; world/fogbank.js is the fog, the way they ride, what joins them and what is lit and heard.
//   The plan, in metres from the middle, x east and z south (north is -z). They lie side by side in a ring that is not closed, and the eleventh lies inside it, in a pool of still water:
//
//        7 junk   8 hulk   9 lighter   10 great ship         the way in goes 1 to 11 by their numbers, round by the west:
//                                      (across the east)     planks, a net, a fallen mast, a rope bridge, a yard, a hold, a slung net, and a drop.
//        6 twin        11 cutter                            Three of its steps go one way only: the plank to the 6th gives way, the walls of the
//        5 lugger 4 galley 3 carrack 2 longship 1 tub        8th's hold are too high to climb, and so is the side of the 10th from the 11th's deck.
//
//   So the way back is another way: out along the 11th's boom, which is swung right over the water and ends in the white, above the bow of the 3rd. From the 3rd that
// boom's end is seen overhead, out of reach, on the way in; and across the water, the one lamp that burns.
import { SURF } from './kit.js';
import { line } from './hamlet.js';
import { lerp } from '../core/util.js';
import { NEW, OLD, beam, hulk, lantern, spar, splinter } from './fogship-kit.js';

const RAG = 0x8f8674;
/* `x`, `z`, `yaw`: where she lies (yaw 0 is her bow to the north). `heavy`: how slowly she answers the sea, 1 the lightest. `nets`: [side, t], the ways up out of the water. `lamp`: her lantern, in her own space (set by `fit`) */
export const SHIPS = [
  { id: 'tub', n: 1, x: 23, z: 17, yaw: 0, heavy: 1.6, nets: [[1, -0.3], [-1, -0.42]],   /* the oldest sort of trader: round, high, lapped planks gone silver, a square castle aft */
    s: { L: 20, B: 7, fore: [2.6, 0.62], aft: [3.4, 0.6], decks: [[-1, 0.34, 1.9], [0.34, 1, 3.75]], rail: 0.75, curl: [1.5, 0.5, 4], keel: 1.8, lap: true, n: 8, weed: 0.75, gaps: [[-1, -0.1, 0.06], [1, -0.02, 0.14]], ink: { hull: 0x7d776a, dark: 0x5d574c, wet: 0x343a2c, band: 0x6c665a, deck: 0x8a8272, cap: 0x55503f } },
    fit(M, D, h, row) {
      h.stairs(-2.2, 0.55, 0.6, 3.35, 1.9, 3.75); h.mast(0, -0.9, 1.9, 13.6, 0.33, true); h.shrouds(0, -0.9, 12.4, 1.9, 1);
      M.ink(0x57503f, SURF.wood); spar(M, [-4.4, 8.3, -1.3], [3.9, 11.2, -1.3], 0.15, 0.1); h.rags([-4.2, 8.35, -1.35], [3.6, 11.1, -1.35], 3.4, RAG, 0.72);
      h.block(1.1, -5.0, 0.9, 0.8, 1.9, 0.5).cask(-2.0, -5.6, 1.9).cask(-1.2, -6.3, 1.9, 0.9); for (let i = 0; i < 9; i++) M.ink(0x6c665a, SURF.wood).box(lerp(-2.9, 2.9, i / 8), 4.65, 3.5, 0.16, 0.32, 0.06);
      /* what is new on her: on the outer side, where nobody lies, rope of this year with the loops ready in it, and fenders hung out for a hull that has not come */
      for (const z of [-2.6, 3.0]) { const w = h.half(z / 10); h.coil(w - 0.75, z, 1.92, 0.36, 5, NEW); M.ink(0x4a3b28, SURF.wood).drum(w - 0.28, 1.9, z, 0.13, 0.15, 1.05, 8); M.ink(NEW, SURF.cloth, 0.1); for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283, y = 2.62 + k * 0.08; spar(M, [w - 0.28 + Math.cos(a) * 0.19, y, z + Math.sin(a) * 0.19], [w - 0.28 + Math.cos(b) * 0.19, y, z + Math.sin(b) * 0.19], 0.04, 0.04, 4, false); } }
      for (const z of [-4.6, -1.4, 2.0, 4.8]) { const w = h.half(z / 10) + 0.27; M.ink(NEW, SURF.cloth, 0.12).drum(w, 0.55, z, 0.12, 0.25, 0.3, 9).drum(w, 0.85, z, 0.25, 0.25, 0.4, 9).drum(w, 1.25, z, 0.25, 0.08, 0.28, 9); line(M, [w, 1.5, z], [w - 0.3, 2.75, z], 0.025); }
      row.lamp = h.lamp(-2.35, -3.7, 1.9);
    } },
  { id: 'long', n: 2, x: 15.5, z: 20, yaw: 0, heavy: 1, nets: [[-1, 0.5]],   /* a long low ship for rowing, hundreds of years older than any: black oak, both her ends curled up */
    s: { L: 26, B: 4.9, fore: [2.2, 0.8], aft: [2.2, 0.8], decks: [[-1, 1, 0.78]], rail: 0.46, curl: [2.7, 2.3, 7], keel: 1.0, lap: true, n: 6, frame: 1.6, weed: 0.5, ink: { hull: 0x3c3428, dark: 0x2c261d, wet: 0x262a20, band: 0x3c3428, deck: 0x51483a, cap: 0x2b251c } },
    fit(M, D, h, row) {
      for (const e of [-1, 1]) { const y0 = h.railY(e * 0.99, 1); M.ink(0x332c22, SURF.wood, 0.05); let p = [0, y0 - 0.5, e * 12.7]; for (let i = 0; i < 13; i++) { const a = i / 12 * 5.6, r = 1.25 * (1 - i / 17), q = i < 3 ? [0, y0 - 0.5 + (i + 1) * 0.5, e * (12.75 + i * 0.1)] : [0, y0 + 1.75 - Math.cos(a - 0.6) * r * 0.62 + 0.1, e * (12.6 - 0.35 - Math.sin(a - 0.6) * r * 0.62)]; spar(M, p, q, 0.2 - i * 0.009, 0.19 - i * 0.009, 6); p = q; } }
      for (let i = -4; i <= 4; i++) if (i !== 1) { const z = i * 2.05 + 0.6, w = h.half(z / 13) - 0.2; if (i === -2 || i === 3) { M.ink(0x453c2f, SURF.wood, 0.1); beam(M, [-w, 1.05, z], [w * 0.2, 0.84, z + 0.4], 0.13, 0.035); } else { M.ink(0x453c2f, SURF.wood, 0.1).box(0, 1.1, z, w, 0.035, 0.14); D.body.floor(0, z, w, 0.15, 0, 1.13); } }
      const SH = [0x6a3a2a, 0x54543c, 0x7a6238, 0x46505a]; for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { if (h.R() < 0.35) continue; const z = i * 2 - 8, w = h.half(z / 13) + 0.07; M.ink(SH[(i + (e > 0 ? 2 : 0)) % 4], SURF.wood, 0.15); const n = 10, at = (a, r) => [e * (w + 0.05 + (r < 0.1 ? 0.08 : 0)), 1.12 + Math.sin(a) * r, z + Math.cos(a) * r]; for (let k = 0; k < n; k++) { const a = k / n * 6.283, b = (k + 1) / n * 6.283; if (h.R() < 0.08) continue; M.tri(at(a, 0.42), at(b, 0.42), at(0, 0), 0.8, 0.8, 1.1); } M.ink(0x3a3732, SURF.plain).box(e * (w + 0.12), 1.12, z, 0.05, 0.09, 0.09); }
      h.mast(0, 0.9, 0.78, 3.6, 0.21, true); M.ink(0x453c2f, SURF.wood); for (let i = 0; i < 4; i++) spar(M, [-0.5 + i * 0.22, 0.86 + (i % 2) * 0.09, -5.8 + i * 0.3], [-0.2 + i * 0.16, 0.9 + (i % 2) * 0.09, 0.4 + i * 0.2], 0.045, 0.06, 5);
      row.lamp = h.lamp(0.75, -7.4, 0.78, 1.5);
    } },
  { id: 'carrack', n: 3, x: 7.4, z: 23.5, yaw: 0, heavy: 2.3, nets: [[1, -0.3], [-1, 0.12], [-1, -0.72]],   /* tall and carved, a king's once: high before and higher behind, her great mast fallen to the west */
    s: { L: 30, B: 8.3, fore: [2.8, 0.6], aft: 0.72, decks: [[-1, -0.55, 4.6], [-0.55, 0.3, 3.2], [0.3, 0.66, 4.9], [0.66, 1, 6.7]], rail: 0.8, curl: [0.3, 0.6, 4], keel: 2.2, tumble: 0.14, n: 8, band: [5, 7], rake: 1.2, weed: 0.7, ink: { hull: 0x5d4a35, dark: 0x3d3124, wet: 0x2c3224, band: 0x6e3a28, deck: 0x7e6d52, cap: 0x3a2e20, castle: 0x6b5030, inside: 0x4c3d2b } },
    fit(M, D, h, row) {
      h.stairs(2.4, 0.55, -6.3, -8.2, 3.2, 4.6); h.stairs(-2.5, 0.55, 1.9, 4.45, 3.2, 4.9); h.stairs(2.2, 0.55, 7.2, 9.85, 4.9, 6.7);
      h.mast(0, -10.4, 4.6, 13.4, 0.3, true); h.shrouds(0, -10.4, 12.6, 4.6, 0.8, false); h.mast(0, 7.2, 4.9, 15.5, 0.24); h.shrouds(0, 7.2, 14.4, 4.9, 0.8);
      M.ink(0x57452f, SURF.wood); spar(M, [-3.6, 10.4, 6.9], [3.4, 10.9, 6.9], 0.13, 0.1); h.rags([-3.4, 10.4, 6.8], [3.2, 10.85, 6.8], 4, 0x7d4f3c, 0.66);
      /* her great mast: its stump, and the length of it that lies out over her side, across the 4th and on to the 5th. It broke again where it met her rail */
      M.ink(0x6b563a, SURF.wood).drum(0.9, 3.2, -4.4, 0.46, 0.44, 1.5, 10); M.ink(0x9a8662, SURF.wood); splinter(M, [0.9, 4.7, -4.4], 0.4, 1.0, h.R); D.body.circle(0.9, -4.4, 0.48, 2.7, 4.75);
      M.ink(0x6b563a, SURF.wood); spar(M, TRUNK[0], TRUNK[1], 0.4, 0.38, 10); spar(M, TRUNK[1], TRUNK[2], 0.38, 0.22, 10); M.ink(0x9a8662, SURF.wood); for (let i = 0; i < 6; i++) { const a = i * 1.05, p = TRUNK[1]; spar(M, [p[0] + 0.5, p[1] + Math.cos(a) * 0.22, p[2] + Math.sin(a) * 0.22], [p[0] - 0.5 - h.R() * 0.4, p[1] + 0.1 + Math.cos(a) * 0.42, p[2] + Math.sin(a) * 0.42], 0.09, 0.01, 4); }
      M.ink(0x3a342a, SURF.plain); for (const k of [0.2, 0.45, 0.7, 0.9]) { const p = TRUNK[1].map((v, i) => lerp(v, TRUNK[2][i], k)), q = TRUNK[1].map((v, i) => lerp(v, TRUNK[2][i], k + 0.012)), r = lerp(0.38, 0.22, k) + 0.02; spar(M, p, q, r, r, 10); }
      M.ink(OLD, SURF.cloth); for (let i = 0; i < 6; i++) { const p = TRUNK[1].map((v, j) => lerp(v, TRUNK[2][j], 0.3 + i * 0.11)); line(M, [p[0], p[1] - 0.2, p[2]], [p[0] + 0.3, p[1] - 1.1 - h.R() * 0.9, p[2] + (h.R() - 0.5)], 0.02); }
      for (const [a, c, r0, r1] of [[TRUNK[0], TRUNK[1], 0.4, 0.4], [TRUNK[1], TRUNK[2], 0.4, 0.24]]) { const dx = c[0] - a[0], l = Math.abs(dx) / 2; D.body.floor((a[0] + c[0]) / 2, a[2], l + 0.05, 0.55, 0, (x) => lerp(a[1] + r0, c[1] + r1, Math.min(1, Math.max(0, (x * Math.sign(dx) + l) / (2 * l)))) - 0.04, r1 < 0.3); /* (the near length is stepped onto from her deck) */ }
      /* rails at the breaks of her decks, a shut door, the windows of her stern */
      for (const [z, y, a, c] of [[-8.25, 4.6, -3.5, 1.8], [4.5, 4.9, -1.9, 3.7], [9.9, 6.7, -3.3, 1.6]]) { M.ink(h.C.cap, SURF.wood); beam(M, [a, y + 0.8, z], [c, y + 0.8, z], 0.07, 0.05); for (let x = a; x <= c + 0.01; x += 0.45) M.drum(x, y, z, 0.05, 0.04, 0.8, 5, false); D.body.box((a + c) / 2, z, (c - a) / 2, 0.08, 0, y, y + 0.85).soft = true; }
      M.ink(0x2b2118, SURF.wood).box(0.6, 4.05, 4.42, 0.5, 0.82, 0.05); M.ink(h.C.band, SURF.wood).box(0, 5.4, 15.06, 2.7, 0.08, 0.06).box(0, 3.5, 15.06, 2.8, 0.08, 0.06); for (let i = -2; i <= 2; i++) { M.ink(0x9b8a62, SURF.wood).box(i * 1.05, 4.45, 15.08, 0.36, 0.6, 0.05); M.ink(0x1f2326, SURF.plain, 0).box(i * 1.05, 4.45, 15.12, 0.28, 0.5, 0.03); }
      { M.ink(0x5b4630, SURF.wood); const p = [0, 5.2, -15.4]; spar(M, p, [0, 6.6, -18.6], 0.24, 0.2, 8, false); M.ink(0x9a8662, SURF.wood); spar(M, [0, 6.6, -18.6], [0.1, 7.1, -19.4], 0.17, 0.01, 6); }
      h.block(1.0, 0.6, 1.1, 1.3, 3.2, 0.45); h.cask(2.9, -1.4, 3.2).cask(3.0, -0.5, 3.2, 0.9); h.coil(-2.6, -12, 4.62);
      row.lamp = h.lamp(1.75, -9.3, 4.6, 1.8);
    } },
  { id: 'galley', n: 4, x: -1.7, z: 24, yaw: Math.PI, heavy: 1.2, nets: [[1, 0.35], [-1, -0.2]],   /* long, narrow, for sixty oars, with a walk down her middle */
    s: { L: 32, B: 5.6, fore: [2.0, 0.85], aft: [3, 0.7], decks: [[-1, 1, 1.35]], rail: 0.45, curl: [0.5, 1.8, 5], keel: 1.2, n: 6, frame: 1.4, band: [4], weed: 0.6, ink: { hull: 0x7a6a4a, dark: 0x584a33, wet: 0x30382a, band: 0x40565a, deck: 0x877a5e, cap: 0x4b3f2c } },
    fit(M, D, h, row) {
      M.ink(0x6d5f45, SURF.wood, 0.1); for (let z = -9; z < 9; z += 0.62) M.box(0, 1.72, z, 0.55, 0.04, 0.28); for (const e of [-1, 1]) beam(M, [e * 0.52, 1.6, -9.2], [e * 0.52, 1.6, 9], 0.05, 0.09); D.body.box(0, 0, 0.5, 9.1, 0, 1.3, 1.66); D.body.floor(0, 0, 0.58, 9.3, 0, 1.76);
      for (let i = -8; i <= 8; i++) for (const e of [-1, 1]) { const z = i * 1.12 + 0.3, w = h.half(z / 16); if (h.R() < 0.2) continue; M.ink(0x6d5f45, SURF.wood, 0.12); beam(M, [e * 0.66, 1.72, z], [e * (w - 0.25), 1.72, z + 0.25], 0.12, 0.03); if (h.R() < 0.4) { M.ink(0x5d5039, SURF.wood); const l = 0.5 + h.R() * 2.4; spar(M, [e * (w - 0.5), 2.0, z], [e * (w + l * 0.35), 1.82 - l * 0.2, z + 0.1], 0.05, 0.05, 5); } }
      /* the hoops of her stern's awning, and a strip of it */
      for (let i = 0; i < 4; i++) { const z = 10 + i * 1.25, w = h.half(z / 16) - 0.1; M.ink(0x4b3f2c, SURF.wood); let p = null; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, q = [Math.cos(a) * w, 1.75 + Math.sin(a) * 2.2, z]; if (p) spar(M, p, q, 0.045, 0.045, 5, false); p = q; } } h.rags([-1.6, 3.35, 9.9], [-1.0, 3.6, 13.9], 0.9, 0x5c6a68, 0.7, 0.6);
      h.mast(0, -6.4, 1.35, 9.8, 0.24, true); M.ink(0x5d5039, SURF.wood); spar(M, [-1.2, 1.9, -13.5], [1.6, 9.2, -3], 0.09, 0.13);
      { M.ink(0x5d5039, SURF.wood); spar(M, [0, 1.3, -15.6], [0, 1.0, -19], 0.26, 0.07, 6); }
      row.lamp = h.lamp(0.85, -10.2, 1.35, 1.6);
    } },
  { id: 'lugger', n: 5, x: -8.8, z: 17, yaw: 0, heavy: 1, nets: [[1, 0.5], [-1, 0.45]],   /* a small tarred fishing boat, a hundred years old at most, with her nets still in her */
    s: { L: 14, B: 4.7, fore: [2.6, 0.6], aft: 0.62, decks: [[-1, 1, 1.22]], rail: 0.65, curl: [0.7, 0.35, 3], keel: 1.4, n: 6, band: [5], weed: 0.4, gaps: [[-1, -0.66, -0.42]], ink: { hull: 0x35332e, dark: 0x4f4636, wet: 0x2a3024, band: 0x3f5c68, deck: 0x7d715c, cap: 0x5a5140, inside: 0x4e5a58 } },
    fit(M, D, h, row) {
      h.mast(0, -2.2, 1.22, 8.6, 0.17); M.ink(0x5a5140, SURF.wood); spar(M, [-1.9, 4.2, -2.4], [2.2, 7.6, -2.4], 0.08, 0.06); h.rags([-1.8, 4.2, -2.45], [2.1, 7.5, -2.45], 2.6, 0x7a5236, 0.85);
      h.block(0.5, 1.9, 0.8, 0.9, 1.22, 0.42).cask(-1.2, 3.9, 1.22, 0.8); M.ink(0x5b5136, SURF.cloth, 0.25); for (let i = 0; i < 26; i++) { const a = h.R() * 6.28, r = h.R() * 0.85, x = -0.9 + Math.cos(a) * r, z = 0.6 + Math.sin(a) * r * 0.9; M.drum(x, 1.22, z, 0.3, 0.12, 0.12 + (1 - r) * 0.42, 6); }
      M.ink(OLD, SURF.cloth); for (let i = 0; i < 10; i++) { const a = i * 0.7; line(M, [-0.9 + Math.cos(a) * 1.05, 1.28, 0.6 + Math.sin(a) * 0.95], [-0.9 + Math.cos(a + 2) * 0.5, 1.72, 0.6 + Math.sin(a + 2) * 0.5], 0.02); }
      row.lamp = h.lamp(1.5, -3.1, 1.22, 1.6);
    } },
  { id: 'twin', n: 6, x: -21.6, z: 6, yaw: 0, heavy: 1.1, nets: [[1, -0.05], [-1, 0.2]], deck: 1.44, half: (t) => 4.1 * (Math.abs(t) < 0.66 ? 1 : 0.8),   /* two hulls and a floor lashed across them, from far away: tied, with not a nail in her */
    s: [-3, 3].map((ox) => ({ L: 24, B: 1.9, ox, fore: [2, 0.8], aft: [2, 0.8], decks: [[-1, 1, 1.02]], rail: 0.2, curl: [1.9, 1.9, 6], keel: 1.0, n: 5, band: [4], weed: 0.35, frame: 2.4, ink: { hull: 0x7e5a3a, dark: 0x5b4029, wet: 0x33392a, band: 0xa08a5c, deck: 0x8b6e4a, cap: 0x4e3826 } })),
    fit(M, D, h, row) {
      M.ink(0x5b4029, SURF.wood, 0.1); for (let z = -7.4; z <= 7.5; z += 1.65) { spar(M, [-4.5, 1.24, z], [4.5, 1.24, z], 0.1, 0.1, 6); M.ink(0xa08a5c, SURF.cloth); for (const x of [-3.7, -2.3, 2.3, 3.7]) M.box(x, 1.24, z, 0.09, 0.13, 0.14); M.ink(0x5b4029, SURF.wood, 0.1); }
      for (let k = 0; k < 24; k++) { const x = -4 + k * 0.342, a = -8.2 - h.R() * 0.25, c = 8.2 + h.R() * 0.25, cut = h.R() < 0.16 ? h.R() * 9 - 4 : null; M.ink(0x8d7650, SURF.wood, 0.2); for (const [p, q] of cut === null ? [[a, c]] : [[a, cut - 0.35], [cut + 0.35, c]]) M.box(x, 1.4, (p + q) / 2, 0.155, 0.035, (q - p) / 2); }
      const b = D.body; b.floor(0, 0, 4.15, 8.4, 0, 1.44); b.box(0, 0, 1.9, 8.2, 0, 1.0, 1.36);
      /* a hut of matting, its roof half gone; a mast like a crab's claw */
      { const z0 = 0.6, H = 1.75; M.ink(0x9a8558, SURF.thatch, 0.14); for (const e of [-1, 1]) M.box(e * 1.35, 1.44 + H / 2, z0 + 1.2, 0.05, H / 2, 1.5); M.box(0, 1.44 + H / 2, z0 + 2.7, 1.35, H / 2, 0.05); for (const e of [-1, 1]) { b.box(e * 1.35, z0 + 1.2, 0.1, 1.5, 0, 1.4, 1.44 + H); } b.box(0, z0 + 2.7, 1.35, 0.1, 0, 1.4, 1.44 + H); M.ink(0x7d6a42, SURF.thatch, 0.2); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { if (e > 0 && i > 1 && i < 5) continue; const z = z0 - 0.5 + i * 0.6; M.quad([e * 1.65, 3.0, z], [e * 1.65, 3.0, z + 0.62], [0, 4.0, z + 0.62], [0, 4.0, z]); } M.ink(0x5b4029, SURF.wood); spar(M, [0, 4.0, z0 - 0.6], [0, 4.0, z0 + 3.2], 0.06, 0.06, 5); for (const z of [z0 - 0.35, z0 + 2.7]) for (const e of [-1, 1]) spar(M, [e * 1.6, 3.0, z], [0, 4.0, z], 0.045, 0.045, 5); }
      h.mast(0, -3.2, 1.42, 9.4, 0.17); M.ink(0x5b4029, SURF.wood); { const A = [0.2, 1.9, -3.0], arc = (e) => { let p = A; for (let i = 1; i <= 8; i++) { const f = i / 8, q = [0.2 + e * Math.sin(f * 2.1) * 1.9, 1.9 + f * 7.2, -3.0 + f * 0.4]; spar(M, p, q, 0.07, 0.06, 5, false); p = q; } return p; }; arc(-1); arc(1); M.ink(0xa58a5a, SURF.cloth, 0.2); for (let i = 1; i < 8; i++) { const f = i / 8, g = (i + 1) / 8, w = Math.sin(f * 2.1) * 1.9, u = Math.sin(g * 2.1) * 1.9; if (i === 4) continue; M.quad([0.2 - w, 1.9 + f * 7.2, -3 + f * 0.4], [0.2 + w * (i % 3 ? 0.3 : 0.9), 1.9 + f * 7.2, -3 + f * 0.4], [0.2 + u * (i % 3 ? 0.2 : 0.8), 1.9 + g * 7.2, -3 + g * 0.4], [0.2 - u, 1.9 + g * 7.2, -3 + g * 0.4]); } }
      for (const [x, z, k] of [[2.9, -5.9, 1], [3.2, -5.1, 0.8], [2.5, -5.2, 0.7]]) { M.ink(0x7a4c30, SURF.plain, 0.12).drum(x, 1.44, z, 0.2 * k, 0.36 * k, 0.4 * k, 10, false).drum(x, 1.44 + 0.4 * k, z, 0.36 * k, 0.16 * k, 0.36 * k, 10); b.circle(x, z, 0.34 * k, 1.4, 1.44 + 0.76 * k); }
      row.lamp = h.lamp(-2.9, -6.7, 1.42, 1.6);
    } },
  { id: 'junk', n: 7, x: -14.5, z: -26, yaw: Math.PI, heavy: 1.8, nets: [[1, 0], [-1, 0.05]],   /* blunt at both ends, high behind, an eye on her bow, her sails ribbed with cane: one has come down across the 8th */
    s: { L: 24, B: 7.5, fore: [4.5, 0.42], aft: 0.8, decks: [[-1, -0.58, 3.05], [-0.58, 0.22, 2.2], [0.22, 1, 4.6]], rail: 0.72, curl: [0.8, 1.0, 3], keel: 1.5, n: 7, band: [6], weed: 0.55, gaps: [[1, -1, -0.8]], ink: { hull: 0x6e4a33, dark: 0x4a3324, wet: 0x30362a, band: 0x8a4030, deck: 0x86705a, cap: 0x3a281c, castle: 0x74452f, inside: 0x5b4230 } },
    fit(M, D, h, row) {
      h.stairs(-2.0, 0.6, -4.9, -7.0, 2.2, 3.05); h.stairs(2.2, 0.6, -0.2, 2.6, 2.2, 4.6);
      for (const e of [-1, 1]) { const p = h.P(-0.86, 1.9, e), y = 1.95, z = -10.35; M.ink(0xcfc6ae, SURF.plain, 0.04); const n = 12, at = (a, r, o) => [p[0] + e * (0.09 + o), y + Math.sin(a) * r, z + Math.cos(a) * r]; for (const [r, ink, o] of [[0.42, 0xcfc6ae, 0], [0.24, 0x241c18, 0.03]]) { M.ink(ink, SURF.plain, 0.03); for (let k = 0; k < n; k++) M.tri(at(k / n * 6.283, r, o), at((k + 1) / n * 6.283, r, o), at(0, 0, o + 0.02)); } }
      h.mast(0, -6.4, 3.05, 12.6, 0.22); h.mast(0, 1.7, 2.2, 17.6, 0.3); h.mast(-0.6, 10, 4.6, 11.5, 0.16);
      const sail = (x0, x1, y0, y1, z, n, lean, gone) => { for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n, X = (q, s) => lerp(x0, x1, s) * (1 - q * 0.25) + lean * q, y = (q) => lerp(y0, y1, q); if (!gone.includes(i)) { M.ink(i % 2 ? 0x8f5638 : 0x9b6242, SURF.cloth, 0.1); const m = gone.includes(i + 20) ? 0.45 : 1; M.quad([X(f, 0), y(f), z], [X(f, m), y(f), z + 0.05], [X(g, m), y(g), z + 0.05], [X(g, 0), y(g), z]); } M.ink(0x5a4a30, SURF.wood); spar(M, [X(f, 0), y(f), z - 0.05], [X(f, 1), y(f), z - 0.05], 0.05, 0.05, 5); } };
      sail(-2.6, 2.4, 5.6, 11.4, -6.75, 7, 0.3, [2, 24, 5]); sail(-1.7, 1.6, 6.9, 10.8, 10.25, 5, 0.1, [1, 23]);
      /* the great sail let go: its ribs folded down on their yard in a heap that is walked on, reaching out over the next ship */
      { const [a, c] = YARD, R = h.R; M.ink(0x5a4a30, SURF.wood); spar(M, a, c, 0.17, 0.13, 8); for (let i = 0; i < 9; i++) { const y = 0.12 + i * 0.022, z = a[2] + (R() - 0.5) * 0.5, p = 0.02 + R() * 0.1, q = 0.86 + R() * 0.12; M.ink(i % 2 ? 0x5a4a30 : 0x6d5a3a, SURF.wood, 0.15); spar(M, [lerp(a[0], c[0], p), a[1] + y, z], [lerp(a[0], c[0], q), c[1] + y, z + (R() - 0.5) * 0.2], 0.05, 0.05, 5); } M.ink(0x8f5638, SURF.cloth, 0.2); for (let i = 0; i < 16; i++) { const f = i / 16, g = (i + 1.1) / 16, y = a[1] + 0.3 + (i % 3) * 0.02; if (i === 11) continue; M.quad([lerp(a[0], c[0], f), y, a[2] - 0.36], [lerp(a[0], c[0], g), y, a[2] - 0.36], [lerp(a[0], c[0], g), y + 0.02, a[2] + 0.36], [lerp(a[0], c[0], f), y + 0.02, a[2] + 0.36]); const d = 0.3 + R() * 1.3; if (R() < 0.75) M.quad([lerp(a[0], c[0], f), y - d, a[2] - 0.42], [lerp(a[0], c[0], g), y - d * 0.8, a[2] - 0.42], [lerp(a[0], c[0], g), y, a[2] - 0.36], [lerp(a[0], c[0], f), y, a[2] - 0.36], 0.7, 0.7, 1, 1); if (R() < 0.6) M.quad([lerp(a[0], c[0], f), y - d * 0.7, a[2] + 0.42], [lerp(a[0], c[0], g), y - d, a[2] + 0.42], [lerp(a[0], c[0], g), y, a[2] + 0.36], [lerp(a[0], c[0], f), y, a[2] + 0.36], 0.7, 0.7, 1, 1); }
        D.body.floor((a[0] + c[0]) / 2, a[2], Math.abs(c[0] - a[0]) / 2, 0.4, 0, a[1] + 0.31, true); M.ink(OLD, SURF.cloth); for (const x of [2.6, -3.2, -7.4]) line(M, [x, a[1] + 0.2, a[2]], [0, 16.6, 1.7], 0.022); }
      h.cask(-2.4, -2.6, 2.2, 0.8, 0x7a4c30).cask(-2.6, -1.7, 2.2, 0.8, 0x7a4c30).block(0.8, -2.4, 0.9, 1.0, 2.2, 0.4); M.ink(0x3a281c, SURF.wood).box(-0.8, 3.15, 2.58, 0.5, 0.9, 0.05);
      row.lamp = h.lamp(2.4, 6.6, 4.6, 1.7);
    } },
  { id: 'hulk', n: 8, x: -4.9, z: -33, yaw: 0, heavy: 1.5, nets: [[-1, -0.82], [1, 0.8]],   /* a hull and no more: her deck is gone, and her hold is walked through under her ribs */
    s: { L: 26, B: 7.6, fore: [2.8, 0.6], aft: 0.7, decks: [[-1, 1, 3.7]], rail: 0.7, curl: [0.7, 0.5, 4], keel: 1.9, n: 8, weed: 0.9, frame: 0.95, hollow: [-0.7, 0.62, 0.72], breach: [1, -0.21, -0.03, 2.9], ink: { hull: 0x64604e, dark: 0x45412f, wet: 0x2b3322, band: 0x5a5645, deck: 0x5c5644, cap: 0x4a4634, inside: 0x4d4937 } },
    fit(M, D, h, row) {
      const b = D.body; M.ink(0x4a4634, SURF.wood, 0.14); for (const z of [-7.6, -5.4, -3.2, -0.6, 1.6, 7.2]) { const w = h.half(z / 13) - 0.12, half_ = z === -3.2 || z === 1.6; M.ink(0x4a4634, SURF.wood, 0.14); if (half_) { beam(M, [-w, 3.55, z], [-w * 0.25, 3.5, z], 0.13, 0.15); spar(M, [-w * 0.25, 3.5, z], [-w * 0.05, 3.42, z + 0.05], 0.14, 0.02, 5); } else beam(M, [-w, 3.55, z], [w, 3.55, z], 0.13, 0.15); b.floor(half_ ? -w * 0.62 : 0, z, half_ ? w * 0.38 : w, 0.16, 0, 3.7, true); }
      /* some boards of her deck, that hang by one end */
      M.ink(0x6a6450, SURF.wood, 0.2); for (const [x, z, l, dy] of [[-1.9, -6.5, 1.3, 0.05], [-1.5, -6.5, 1.4, -0.02], [-2.4, -4.4, 1.4, -0.5], [1.7, -6.6, 1.2, 0.02], [2.1, -6.5, 1.3, 0], [1.2, 0.6, 1.3, -0.7]]) { beam(M, [x, 3.72, z - l], [x + 0.1, 3.72 + dy * 1.6, z + l], 0.17, 0.03); b.floor(x + 0.05, z, 0.22, l, 0, (X, Z) => 3.75 + dy * 0.8 * (1 + Z / l), true); }
      /* the gap in her side: broken planks round it, and daylight */
      M.ink(0x8a8064, SURF.wood, 0.2); for (let i = 0; i < 9; i++) { const y = 0.95 + i * 0.22, e = i % 2, z = e ? -2.72 : -0.42, w = h.P(-0.12, y, 1); spar(M, [w[0], y, z], [w[0] + (h.R() - 0.5) * 0.3, y + (h.R() - 0.5) * 0.12, z + (e ? 1 : -1) * (0.2 + h.R() * 0.35)], 0.07, 0.01, 4); }
      h.cask(-1.9, 6.4, 0.72).cask(-2.5, 5.7, 0.72, 0.9).cask(-2.2, -4.9, 0.72).cask(1.9, 5.9, 0.72, 0.95); h.block(1.6, 1.6, 0.6, 0.5, 0.72, 0.8, 0x5f5840, 0.4); M.ink(0x45412f, SURF.wood); beam(M, [-0.4, 0.8, -8.3], [0.3, 0.8, 7.4], 0.2, 0.14);
      h.mast(0, -3.4, 0.72, 7.4, 0.36, true); row.lamp = h.lamp(2.2, -3.75, 0.72, 1.7);
    } },
  { id: 'lighter', n: 9, x: 6, z: -30, yaw: 0, heavy: 1.3, nets: [[-1, 0.45], [1, -0.1]],   /* a flat working barge with a windlass and a derrick: somebody's work, left */
    s: { L: 18, B: 6.4, fore: [7, 0.4], aft: 0.88, decks: [[-1, 1, 0.96]], rail: 0.34, curl: [0.5, 0.3, 4], keel: 1.0, n: 5, weed: 0.5, gaps: [[-1, -0.62, -0.42], [1, 0.42, 0.72]], ink: { hull: 0x574c3c, dark: 0x3e3529, wet: 0x2d3326, band: 0x574c3c, deck: 0x7b6c55, cap: 0x352c20 } },
    fit(M, D, h, row) {
      h.mast(-1.4, 0.6, 0.96, 8.6, 0.24); M.ink(0x4d4232, SURF.wood); spar(M, [-1.3, 1.9, 0.6], [2.5, 8.2, 4.4], 0.15, 0.1); M.ink(OLD, SURF.cloth); line(M, [-1.4, 8.4, 0.6], [2.5, 8.2, 4.4], 0.025); line(M, [2.5, 8.2, 4.4], [2.5, 5.9, 4.4], 0.025);
      { const z = -5.8; M.ink(0x4d4232, SURF.wood); for (const e of [-1, 1]) M.box(0.4 + e * 1.25, 1.5, z, 0.12, 0.55, 0.3); spar(M, [-0.95, 1.7, z], [1.75, 1.7, z], 0.26, 0.26, 10); M.ink(OLD, SURF.cloth, 0.1); spar(M, [-0.5, 1.7, z], [1.1, 1.7, z], 0.34, 0.34, 10); D.body.box(0.4, z, 1.4, 0.36, 0, 0.9, 2.02); D.body.floor(0.4, z, 1.3, 0.2, 0, 2.02); M.ink(0x4d4232, SURF.wood); spar(M, [1.3, 1.1, z - 0.4], [1.3, 2.4, z + 0.3], 0.05, 0.05, 5); }
      h.cask(-2.1, 5.8, 0.96).cask(-1.3, 6.2, 0.96).cask(-2.2, 6.7, 0.96, 0.9).block(-0.3, 7.4, 0.8, 0.5, 0.96, 0.62, 0x6a5a40, 0.2); h.coil(1.7, -2.4, 0.98).coil(-2.2, -1.8, 0.98, 0.42, 5);
      row.lamp = h.lamp(1.5, 2.4, 0.96, 1.7);
    } },
  { id: 'great', n: 10, x: 19.8, z: -12, yaw: Math.PI, heavy: 2.6, nets: [[-1, 0.2], [1, 0.3]],   /* black and white, three masts: the last word in size, sixty years ago */
    s: { L: 30, B: 8.6, fore: [3, 0.55], aft: 0.75, decks: [[-1, -0.64, 7.1], [-0.64, 1, 6]], rail: 0.85, curl: [0.6, 0.5, 4], keel: 2.4, tumble: 0.1, n: 9, band: [6], rake: 1, weed: 0.5, gaps: [[1, -0.6, -0.42], [1, 0.8, 0.94]], ink: { hull: 0x2e2f30, dark: 0x4b3f31, wet: 0x4a5243, band: 0xa49c86, deck: 0x8f8068, cap: 0x2a2520, castle: 0x34332f, inside: 0x7a3d30 } },
    fit(M, D, h, row) {
      h.stairs(-2.2, 0.6, -7.2, -9.55, 6, 7.1);
      [[-7.9, 6, 23.5], [0.6, 6, 26.5], [8.6, 6, 19.5]].forEach(([z, y, top], i) => { h.mast(0, z, y, top, 0.34, i === 1); h.shrouds(0, z, top * 0.8, y, 1); const k = [0.35, -0.2, 0.15][i], w = 5.4 - i * 0.5; for (const [f, g] of [[0.46, 1], [0.72, 0.7]]) { const Y = lerp(y, top, f), a = [-w * g, Y - k * 1.6 * g, z - 0.4], c = [w * g, Y + k * 1.6 * g, z - 0.4]; M.ink(0x3a3128, SURF.wood); spar(M, a, c, 0.15, 0.13); h.rags([a[0] * 0.95, a[1] - 0.1, a[2]], [c[0] * 0.95, c[1] - 0.1, c[2]], 3.6 * g + 0.6, 0x9a9382, 0.7); } });
      for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const t = -0.56 + i * 0.155, p = h.P(t, 4.6, e); M.ink(0x231f1b, SURF.wood).box(p[0], 4.5, t * 15, 0.05, 0.34, 0.4); M.ink(0x7a3d30, SURF.wood).box(p[0] + e * 0.1, 5.02, t * 15, 0.13, 0.05, 0.44); }
      h.block(0.4, 4.8, 1.5, 1.9, 6, 1.75, 0x5b4c3a); M.ink(0x2a2520, SURF.wood).box(0.4, 7.82, 4.8, 1.75, 0.07, 2.15); h.block(0.2, -3.2, 1.2, 1.3, 6, 0.45); h.block(-2.1, 0.8, 0.7, 1.9, 6, 0.8, 0x6d6250); h.cask(2.9, -1.2, 6).coil(2.4, -4.4, 6.02);
      { M.ink(0x3a3128, SURF.wood); spar(M, [0, 7.4, -14.6], [0, 10.4, -20.5], 0.24, 0.1, 8); M.ink(OLD, SURF.cloth); line(M, [0, 10.2, -20.3], [0, 20, -7.9], 0.025); }
      row.lamp = h.lamp(2.2, -10.6, 7.1, 1.6);
    } },
  { id: 'cutter', n: 11, x: 5.6, z: -4.5, yaw: -Math.PI / 2, heavy: 1, nets: [],   /* the newest by far: this year's paint, this year's rope, her great boom swung out, and her lamp burning */
    s: { L: 20, B: 6.2, fore: [2.2, 0.7], aft: 0.72, decks: [[-1, 0.3, 1.75], [0.3, 1, 2.6]], rail: 0.55, curl: [0.75, 0.3, 3], keel: 1.9, n: 8, band: [6], rake: 0.8, weed: 0, frame: 1.2, plank: 0.3, ink: { hull: 0x27443c, dark: 0x5d4326, wet: 0x7d4a30, band: 0xc9a453, deck: 0xc4a673, cap: 0x7a5630, castle: 0xc9bfa2, inside: 0xc2b795 } },
    fit(M, D, h, row) {
      h.stairs(-1.9, 0.55, 1.35, 2.95, 1.75, 2.6); h.mast(0, -2.6, 1.75, 22, 0.27); M.ink(NEW, SURF.cloth, 0.05); for (const e of [-1, 1]) for (let q = -1; q <= 1; q++) { const z = -1.9 + q * 0.7; line(M, [e * (h.half(z / 10) - 0.02), 2.4, z], [0, 17.4, -2.6], 0.022); }
      line(M, [0, 21.6, -2.6], [0, 3.1, -9.9], 0.025); line(M, [0, 21.6, -2.6], [0, 3.1, 9.9], 0.025); M.ink(0x7a5630, SURF.wood); spar(M, [0.5, 2.05, -3.4], [0.12, 3.05, -10.3], 0.16, 0.09, 8); /* (run in, as a cutter's is in harbour) */
      /* the boom, and the sail made up along it, white and dry */
      { const [a, c] = BOOM, n = 11; M.ink(0x8a6538, SURF.wood); spar(M, a, c, 0.19, 0.12, 9); for (let i = 0; i < n; i++) { const f = 0.02 + i / n * 0.9, g = 0.02 + (i + 1) / n * 0.9, p = a.map((v, k) => lerp(v, c[k], f)), q = a.map((v, k) => lerp(v, c[k], g)), r = (u) => lerp(0.3, 0.17, u) * (1 + 0.1 * Math.sin(u * 40)); p[1] += 0.3; q[1] += 0.3; M.ink(0xded4ba, SURF.cloth, 0.05); spar(M, p, q, r(f), r(g), 9); M.ink(NEW, SURF.cloth, 0.05); const e = q.map((v, k) => lerp(v, p[k], 0.05)); spar(M, e, q, r(g) + 0.03, r(g) + 0.03, 9); } line(M, [c[0], c[1], c[2]], [0, 20.8, -2.6], 0.028); line(M, [c[0] - 0.2, c[1], c[2]], [c[0] - 0.2, c[1] - 1.5, c[2]], 0.03);
        const l = c[0] / 2; D.body.floor(l + 0.2, a[2], l + 0.1, 0.36, 0, (x) => lerp(a[1], c[1], Math.min(1, Math.max(0, (x + l) / (2 * l)))) + 0.46, true); }
      { M.ink(0x7a5630, SURF.wood).drum(0, 2.6, 6.3, 0.07, 0.07, 0.75, 8); const P = (a, r) => [Math.cos(a) * r, 3.45 + Math.sin(a) * r, 6.35]; for (let i = 0; i < 14; i++) spar(M, P(i / 14 * 6.283, 0.42), P((i + 1) / 14 * 6.283, 0.42), 0.035, 0.035, 5, false); for (let i = 0; i < 8; i++) spar(M, P(i / 8 * 6.283, 0), P(i / 8 * 6.283, 0.56), 0.02, 0.02, 4); D.body.box(0, 6.35, 0.5, 0.12, 0, 2.6, 3.9).soft = true; }
      h.block(0, 0.6, 0.75, 0.75, 1.75, 0.5, 0x8a6538); h.coil(-1.8, -4.4, 1.77, 0.34, 5, NEW).coil(1.9, 1.0, 1.77, 0.34, 5, NEW); M.ink(0x5d4326, SURF.wood).box(0.7, 2.18, 2.9, 0.42, 0.4, 0.05);
      { const x = -0.95, z = -2.6; beam(M, [0, 4.35, z], [x, 4.35, z], 0.035, 0.035); lantern(M, x, 3.95, z, 1.25); row.lamp = [x, 3.97, z]; row.burns = true; }
      row.chest = [0, 8.6];
    } },
];
/* in the 3rd's own space: the fallen mast, from its broken foot on her deck, over her rail, down to the rail of the 5th. In the 7th's, the yard of the sail let go. In the 11th's, the boom */
export const TRUNK = [[1.5, 3.25, -6.4], [-3.95, 4.15, -6.4], [-16.4, 1.95, -6.4]];
export const YARD = [[3.6, 5.35, 3.9], [-9.9, 5.35, 3.9]];
export const BOOM = [[0.25, 2.75, -2.6], [16.6, 10.0, -2.6]];
/* one of them drawn and made solid */
export function raise(row, M, D) {
  /* a face that comes to a point at her stem has no first side to take its way of facing from, and shows as a black speck: it is begun from another corner */
  const quad = M.quad; M.quad = function (a, b, c, d, ka = 1, kb = 1, kc = 1, kd = 1, ...w) { const n = (p, q, r) => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], u = r[0] - p[0], v = r[1] - p[1], t = r[2] - p[2]; return Math.hypot(y * t - z * v, z * u - x * t, x * v - y * u); }; if (n(a, b, d) > 1e-5) return quad.call(this, a, b, c, d, ka, kb, kc, kd, ...w); return n(c, d, b) > 1e-5 ? quad.call(this, c, d, a, b, kc, kd, ka, kb) : this; };
  const H = [].concat(row.s).map((s) => hulk(M, D, { ...s, id: row.id, seed: row.n })), h = H[H.length - 1]; row.fit(M, D, h, row);
  /* the ways up her sides: where each is, and where one who has climbed it stands */
  row.ups = row.nets.map(([e, t]) => { const q = e < 0 ? H[0] : h, z = t * q.L, p = q.P(t, q.railY(t, e), e); q.net(e, t); return { e, z, x: p[0], in: p[0] - e * 0.75, top: Math.max(q.railY(t, e), row.deck || 0) + 0.02, side: (y) => q.P(t, y, e)[0] + e * 0.1, rail: q.railY(t, e) + 0.06, foot: -0.7, rows: Math.round((q.railY(t, e) + 0.76) / 0.42) }; });
  if (row.half) { h.half = row.half; h.out = (x, z) => Math.max(Math.abs(x) - 4.1, Math.abs(z) - 12); } row.hull = h; return h;
}
/* what one crosses by, from one of them to the next, each end a place in the raft's own plan [x, y, z] and the ship it is fast to: `plank`, a `net` slung tight, a `rope` bridge that hangs */
export const LINKS = [
  { id: 'first', kind: 'plank', a: ['tub', 20.4, 1.95, 16.9], b: ['long', 17.0, 1.24, 16.9], w: 0.34 },
  { id: 'rotten', kind: 'plank', a: ['lugger', -10.4, 1.27, 13.2], b: ['twin', -18.2, 1.47, 13.2], w: 0.36, rotten: true },
  { id: 'bridge', kind: 'rope', a: ['twin', -21.6, 1.47, -1.9], b: ['junk', -16.7, 3.08, -15.6], w: 0.42, sag: 0.75 },
  { id: 'breach', kind: 'plank', a: ['hulk', -2.2, 0.76, -34.6], b: ['lighter', 3.7, 1.0, -34.6], w: 0.36 },
  { id: 'sling', kind: 'net', a: ['lighter', 7.9, 1.0, -25], b: ['great', 16.5, 6.22, -25], w: 1.0, sag: 0.35 },
];
