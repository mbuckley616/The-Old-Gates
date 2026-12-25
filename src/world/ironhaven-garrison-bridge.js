/* Ironhaven, piece 8: the High Bridge (Session 3553).
   Iron, from the terrace of the mages' tower to the Keep's west postern: one arch of 34 m, 47 m over the lane. Three
   ribs spring low from a corbel on the shaft and from a block of masonry let into the crag's face, and meet the deck
   at its crown; between rib and deck stand slender posts with a ring in each spandrel; the deck is iron plate between
   railings with a lantern on every fourth post. What is drawn is held: the deck, its railings, the backs of the ribs.
   A frame of its own: x along it from the tower's middle, z across. */
import { C, SURF } from './ironhaven-garrison-kit.js';
import { GUILD } from './ironhaven-garrison-guild.js';

const T = GUILD.tower, TO = [-50.6, -474.3];
export const BRIDGE = { from: 8.3, to: 47.4, end: Math.hypot(TO[0] - T.x, TO[1] - T.z), half: 1.75, y0: T.deck, y1: 296.03, camber: 0.55, a: 5.0, b: 44.5, spring: 284.6, crown: 295.15, yaw: Math.atan2(-(TO[1] - T.z), TO[0] - T.x), ribs: [-1.55, 0, 1.55] };
const B0 = BRIDGE; B0.deg = 90 - B0.yaw * 180 / Math.PI;
/* the deck's height at s metres from the tower's middle, and the ribs' own line */
export const deckY = (s) => { const u = Math.max(0, Math.min(1, (s - B0.from) / (B0.to - B0.from))); return B0.y0 + (B0.y1 - B0.y0) * u + B0.camber * Math.sin(Math.PI * u) ** 2; };
const ribY = (s) => { const u = 2 * (s - B0.a) / (B0.b - B0.a) - 1; return B0.spring + (B0.crown - B0.spring) * Math.pow(Math.max(0, 1 - u * u), 0.62); };
export const bridgeAt = (s, z = 0) => [T.x + s * Math.cos(B0.yaw) + z * Math.sin(B0.yaw), T.z - s * Math.sin(B0.yaw) + z * Math.cos(B0.yaw)];

export function bridge(M, zone, fine, make, groundAt, lamps) {
  const K = make(M, zone, fine), { B, Q } = K, P = BRIDGE, h = P.half; K.at(T.x, 0, T.z, P.yaw);
  const iron = (j = 0) => M.ink(j ? 0x2b2e33 : 0x24272b, SURF.plain, 0.05);
  /* a bar of the frame from (s0, y0) to (s1, y1) on the plane z, w deep across it and t thick */
  const bar = (s0, y0, s1, y1, z, w, t) => { const L = Math.hypot(s1 - s0, y1 - y0) || 1, nx = -(y1 - y0) / L * t, ny = (s1 - s0) / L * t, a = [s0 + nx, y0 + ny], b = [s1 + nx, y1 + ny], c = [s1 - nx, y1 - ny], d = [s0 - nx, y0 - ny]; for (const e of [-1, 1]) Q([a[0], a[1], z + e * w], [b[0], b[1], z + e * w], [c[0], c[1], z + e * w], [d[0], d[1], z + e * w], [0, 0, e]); Q([a[0], a[1], z - w], [b[0], b[1], z - w], [b[0], b[1], z + w], [a[0], a[1], z + w], [nx, ny, 0]); Q([d[0], d[1], z - w], [c[0], c[1], z - w], [c[0], c[1], z + w], [d[0], d[1], z + w], [-nx, -ny, 0], 0.7, 0.7, 0.7, 0.7); };
  /* the ribs, their points closer where they turn hardest */
  const N = fine ? 26 : 12, S = []; for (let i = 0; i <= N; i++) S.push((P.a + P.b) / 2 - Math.cos(Math.PI * i / N) * (P.b - P.a) / 2);
  for (const z of P.ribs) for (let i = 0; i < N; i++) { iron(z === 0); bar(S[i], ribY(S[i]), S[i + 1], ribY(S[i + 1]), z, 0.13, 0.3); }
  if (fine) for (let i = 1; i < N; i += 2) { iron(1); const s = S[i], y = ribY(s); B(s - 0.07, s + 0.07, y - 0.22, y + 0.22, -1.55, 1.55); }
  if (zone) for (let i = 0; i < 16; i++) { const s0 = P.a + (P.b - P.a) * i / 16, s1 = P.a + (P.b - P.a) * (i + 1) / 16, y = Math.min(ribY(s0), ribY(s1)); for (const z of P.ribs) K.solid(s0, s1, y - 0.3, y + 0.1, z - 0.15, z + 0.15); }
  if (zone) for (const z of P.ribs) K.floor(P.a, P.b, z - 0.25, z + 0.25, (s) => ribY(s) + 0.3, true);
  /* the spandrels: posts from rib to deck, a ring between each pair while there is room for one, the great knee at each end */
  const step = 2.35, under = (s) => deckY(s) - 0.42; for (const z of [-1.55, 1.55]) for (let s = P.from + 0.9; s < P.b; s += step) { const y0 = ribY(s) + 0.2, y1 = under(s); if (y1 - y0 < 0.25) continue; iron(); B(s - 0.07, s + 0.07, y0, y1, z - 0.07, z + 0.07); if (!fine) continue; const s2 = s + step, yb = Math.max(ribY(s), ribY(Math.min(s2, P.b))) + 0.35, gap = y1 - yb, r = Math.min(gap / 2, step / 2) - 0.1; if (r > 0.25 && s2 < P.b) for (const d of [-1, 1]) K.ring(s + step / 2, y1 - r - 0.04, r - 0.09, r, z + d * 0.05, d, 14, false); }
  /* the deck: plates, ribbed across for grip, a beam under each edge */
  const cut = fine ? 28 : 8; for (let i = 0; i < cut; i++) { const a = P.from + (P.to - P.from) * i / cut, b = P.from + (P.to - P.from) * (i + 1) / cut, ya = deckY(a), yb = deckY(b); M.ink(i % 2 ? 0x3a3e44 : 0x34383e, SURF.plain, 0.05); Q([a, ya, h], [b, yb, h], [b, yb, -h], [a, ya, -h], [0, 1, 0]); iron(); Q([a, ya - 0.12, -h], [b, yb - 0.12, -h], [b, yb - 0.12, h], [a, ya - 0.12, h], [0, -1, 0], 0.6, 0.6, 0.6, 0.6); for (const e of [-1, 1]) { Q([a, ya - 0.45, e * h], [b, yb - 0.45, e * h], [b, yb + 0.1, e * h], [a, ya + 0.1, e * h], [0, 0, e]); Q([a, ya - 0.45, e * (h - 0.16)], [b, yb - 0.45, e * (h - 0.16)], [b, yb + 0.1, e * (h - 0.16)], [a, ya + 0.1, e * (h - 0.16)], [0, 0, -e]); Q([a, ya + 0.1, e * h], [b, yb + 0.1, e * h], [b, yb + 0.1, e * (h - 0.16)], [a, ya + 0.1, e * (h - 0.16)], [0, 1, 0]); Q([a, ya - 0.45, e * h], [b, yb - 0.45, e * h], [b, yb - 0.45, e * (h - 0.16)], [a, ya - 0.45, e * (h - 0.16)], [0, -1, 0]); if (fine) { bar(a, ya + 1.12, b, yb + 1.12, e * (h - 0.08), 0.05, 0.05); bar(a, ya + 0.62, b, yb + 0.62, e * (h - 0.08), 0.025, 0.025); } else bar(a, ya + 1.1, b, yb + 1.1, e * (h - 0.08), 0.06, 0.06); }
    if (fine) { M.ink(0x4a4f56, SURF.plain, 0.05); for (let k = 0; k < 3; k++) { const s = a + (b - a) * (k + 0.5) / 3; Q([s - 0.05, deckY(s) + 0.015, h - 0.2], [s + 0.05, deckY(s) + 0.015, h - 0.2], [s + 0.05, deckY(s) + 0.015, -h + 0.2], [s - 0.05, deckY(s) + 0.015, -h + 0.2], [0, 1, 0]); } } }
  /* the railing: posts and pickets, a lantern on an arched bracket at the quarter points */
  if (fine) for (let i = 0; i <= cut; i++) { const s = P.from + (P.to - P.from) * i / cut, y = deckY(s); for (const e of [-1, 1]) { iron(); M.drum(...at3(s, y, e * (h - 0.08)), 0.055, 0.045, 1.3, 5, false); M.ink(C.gold, SURF.plain, 0.03); M.drum(...at3(s, y + 1.3, e * (h - 0.08)), 0.07, 0, 0.16, 5, false); iron(1); if (i < cut) for (let k = 1; k < 5; k++) { const q = s + (P.to - P.from) / cut * k / 5; M.drum(...at3(q, deckY(q) + 0.1, e * (h - 0.08)), 0.018, 0.018, 1.0, 3, false); } } }
  function at3(s, y, z) { return [s, y, z]; }
  if (fine) for (const [s, e] of [[14, 1], [21, -1], [28, 1], [35, -1], [42, 1]]) { const y = deckY(s), z = e * (h - 0.08); iron(); M.drum(s, y, z, 0.09, 0.05, 2.7, 6, false); K.lantern(s, y + 2.75, z, 1.15); if (lamps) { const [x, w] = K.w(s, z); lamps.push({ x, y: y + 3.05, z: w }); } }
  if (zone) { K.floor(P.from - 0.3, P.to, -h, h, deckY); for (let i = 0; i < 10; i++) { const a = P.from + (P.to - P.from) * i / 10, b = P.from + (P.to - P.from) * (i + 1) / 10, lo = Math.min(deckY(a), deckY(b)), hi = Math.max(deckY(a), deckY(b)); K.solid(a, b, lo - 0.45, lo - 0.15, -h, h); for (const e of [-1, 1]) K.solid(a, b, lo - 0.45, hi + 1.12, Math.min(e * h, e * (h - 0.16)), Math.max(e * h, e * (h - 0.16))); } }
  /* the corbel on the shaft, and the block in the rock with the landing on it */
  M.ink(C.dark, SURF.ruin, 0.06); B(4.2, 6.1, P.spring - 2.2, P.spring + 0.7, -2.2, 2.2, 0.8, 0); B(4.2, 5.6, P.spring - 3.6, P.spring - 2.2, -1.6, 1.6, 0.8, 0); K.solid(4.2, 6.1, P.spring - 3.6, P.spring + 0.7, -2.2, 2.2); M.ink(C.trim2, SURF.plain, 0.05); B(4.2, 6.3, P.spring + 0.7, P.spring + 0.95, -2.35, 2.35, 1, 0); K.floor(5, 6.3, -2.35, 2.35, P.spring + 0.95);
  { const a = 43.6, w = 3.1, lo = 276; M.ink(C.dark2, SURF.ruin, 0.06); B(a, 52, lo, P.spring + 0.9, -w, w, 0.75, 2); B(a + 1.6, 52, P.spring + 0.9, 295.3, -w + 0.5, w - 0.5, 0.85, 2); K.solid(a, 52, lo, P.spring + 0.9, -w, w); K.solid(a + 1.6, 52, P.spring + 0.9, 295.3, -w + 0.5, w - 0.5); K.floor(a, a + 1.6, -w, w, P.spring + 0.9);
    M.ink(C.trim2, SURF.plain, 0.05); B(a - 0.15, 52, P.spring + 0.65, P.spring + 0.95, -w - 0.15, w + 0.15, 1, 0); B(a + 1.3, P.end + 0.6, 295.3, 295.65, -w + 0.2, w - 0.2, 1, 0);
    M.ink(C.flag[0], SURF.slab, 0.05); B(P.to - 1.4, P.end + 0.6, 295.65, P.y1, -w + 0.3, w - 0.3, 1, 2); K.solid(P.to - 0.4, P.end + 0.6, 294, P.y1 - 0.15, -w + 0.3, w - 0.3); K.floor(P.to - 0.2, P.end + 0.6, -w + 0.3, w - 0.3, P.y1);
    /* a pier with a lamp at each side where the iron meets the stone */
    for (const e of [-1, 1]) { const z = e * (h + 0.45); M.ink(C.trim2, SURF.slab, 0.05); B(P.to - 0.6, P.to + 0.5, 295.6, 298.1, z - 0.42, z + 0.42, 0.9, 2); M.ink(C.trim, SURF.plain, 0.05); B(P.to - 0.72, P.to + 0.62, 298.1, 298.35, z - 0.54, z + 0.54, 1, 0); K.solid(P.to - 0.6, P.to + 0.5, 295.6, 298.35, z - 0.42, z + 0.42); K.floor(P.to - 0.7, P.to + 0.6, z - 0.5, z + 0.5, 298.35); K.lantern(P.to - 0.05, 298.75, z, 1.5); iron(); M.drum(P.to - 0.05, 298.35, z, 0.28, 0.12, 0.35, 6, false); if (lamps && fine) { const [x, w2] = K.w(P.to, z); lamps.push({ x, y: 299.2, z: w2 }); }
      /* and a low wall along the landing's edge to the postern's jamb */
      M.ink(C.dark, SURF.ruin, 0.06); const z0 = Math.min(e * (w - 0.3), e * (w - 0.7)), z1 = Math.max(e * (w - 0.3), e * (w - 0.7)); B(P.to + 0.5, P.end - 1.4, P.y1 - 0.1, P.y1 + 1.0, z0, z1, 0.9, 2); M.ink(C.trim2, SURF.plain, 0.05); B(P.to + 0.5, P.end - 1.4, P.y1 + 1, P.y1 + 1.15, z0 - 0.06, z1 + 0.06, 1, 0); K.solid(P.to + 0.5, P.end - 1.4, P.y1 - 0.1, P.y1 + 1.15, z0, z1); K.floor(P.to + 0.5, P.end - 1.4, z0, z1, P.y1 + 1.15); } }
  void groundAt;
}
