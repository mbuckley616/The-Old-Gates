/* The ship on the rock (Session 3838; docs/regions/the-sea.md, the second of its seven places): a sheer pillar of stone out of deep water, and on the top of it, forty metres up,
   a whole ship with her sails set and full. Nothing says how she got there. What is wrong with her is that she has not noticed: water still runs from her scuppers and down
   the rock, weed hangs over her rail, the fish on her deck are fresh, her lamps are lit and swing, and what stands in her hold goes from side to side to a sea that is not there.
   Here is what is drawn of her once and what is solid; world/seaperch-live.js is what moves, and world/seaperch-below.js what is under her decks.
     Numbers (world/seaperch-plan.js): x east, z south, y over the sea; she lies along z with her bow to the north. `Y0` is her own waterline: what is laid through `B` and `K` below is measured from that. */
import { Mesher, SURF } from './kit.js';
import { line } from './hamlet.js';
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';
import { beam, lantern, spar } from './fogship-kit.js';
import { below } from './seaperch-below.js';
import { INK, L, P, SPOTS, TOP, W, Y0, deckY, half, keel, out, planks, railY, rake, sheet, side, stood } from './seaperch-plan.js';

/* ---- the pillar */
const SPLIT = 2.2;
export const radius = (a, y) => {
  const s = [[-26, 15.5], [-4, 12.4], [0, 11.6], [2, 10.4], [9, 9.1], [20, 8.0], [30, 7.7], [36, 8.1], [TOP, 7.7]]; let r = s[s.length - 1][1]; for (let i = 1; i < s.length; i++) if (y <= s[i][0]) { const k = clamp((y - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), 0, 1); r = lerp(s[i - 1][1], s[i][1], k); break; }
  const u = Math.cos(a) * 3, v = Math.sin(a) * 3, rib = fbm(u * 1.5 + 9, v * 1.5 + y * 0.018, 3, 7) - 0.5, small = fbm(u * 3.1 + y * 0.11, v * 3.1 - y * 0.16, 3, 3) - 0.5, bed = 0.16 * Math.abs(((y * 0.31 + rib * 2) % 1 + 1) % 1 - 0.5);
  /* cut through under her stem and her stern, as if by the keel that lies in it: wide at the top, a crack further down, and gone by half way */
  const c = Math.abs(Math.abs(Math.sin(a)) > 0.9 ? Math.cos(a) * r : 99), w = 0.16 + 1.15 * smooth(20, TOP, y), cut = c < w * 1.5 ? SPLIT * smooth(17, 24, y) * (1 - smooth(w * 0.35, w * 1.5, c)) : 0;
  return r + rib * 3.6 + small * 1.1 + bed - cut * 1.35;
};
/* where one can stand at the foot, on the east of it: corners, and its top; and the rocks about that are awash */
export const LEDGE = { x: 14.2, z: 0.6, top: 0.72, pts: [[9, -6.4], [12.4, -6.6], [15.2, -4.6], [16.6, -1.4], [16.9, 2.4], [15.6, 5.6], [12.8, 7.6], [9, 7]] };
const ROCKS = [[-13.6, 7.5, 2.6, 1.1], [-15.8, 3.2, 1.5, 0.4], [6.5, -15.2, 2.2, 0.7], [-4, 15.6, 1.8, 0.5]];
const STONE = [0x8d8577, 0x837b6d, 0x99917f, 0x7a7467], SOAKED = [0x4d4a41, 0x45433a, 0x55523f], TIDE = [0x33372a, 0x2f3328, 0x3c3d2e];

/* the ring round a run of corners that bulges everywhere, with none said twice: what `Zone.prism` needs (a side of no length has no way out, and lets a body through) */
const bulging = (P) => { const Q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 1e-6) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(Q), ...half(Q.reverse())]; };

function rock(M, Z) {
  const N = 84, H = []; for (let y = -26; y < 34; y += 1.35) H.push(y); for (let y = 34; y < TOP - 0.2; y += 0.7) H.push(y); H.push(TOP);
  const pt = (i, y) => { const a = i / N * Math.PI * 2, r = radius(a, y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, R = rng('sea:perch:rock');
  for (let j = 1; j < H.length; j++) for (let i = 0; i < N; i++) {
    const y = (H[j] + H[j - 1]) / 2, a = i / N * 6.2832, n = fbm(Math.cos(a) * 5 + 3, Math.sin(a) * 5 + y * 0.05, 3, 21), bed = fbm(Math.cos(a) * 2 + y * 0.32, Math.sin(a) * 2 + 7, 3, 13), run = fbm(Math.cos(a) * 9 + 40, Math.sin(a) * 9, 2, 5);
    /* dark and soaked from the top down in tongues, where the water runs, and weedy again at the sea's own mark */
    const wet = y > 37.2 - smooth(0.4, 0.75, run) * 16 - n * 3, tide = y < 1.7 + n * 1.6, c = tide ? TIDE : wet ? SOAKED : STONE, green = !tide && wet && y > 34.5 && R() < 0.35;
    M.ink(green ? INK.weed[2] : c[clamp(Math.floor((bed * 1.5 - 0.25) * c.length), 0, c.length - 1)], SURF.block + (tide || green ? 0.45 : wet ? 0.3 : 0.05), 0.1).quad(pt(i + 1, H[j - 1]), pt(i, H[j - 1]), pt(i, H[j]), pt(i + 1, H[j]));
  }
  /* its top, soaked, and the shells and weed on it that belong at the sea's edge */
  const K = [0, 0.35, 0.62, 0.84, 1], top = (i, k) => { const a = i / N * Math.PI * 2, r = radius(a, TOP) * k, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, TOP + (k === 1 ? 0 : 0.16 * (fbm(x * 0.5, z * 0.5, 2, 9) - 0.5) - 0.03), z]; };
  for (let j = 1; j < K.length; j++) for (let i = 0; i < N; i++) { { const q = top(i, K[j]), g = fbm(q[0] * 0.45 + 5, q[2] * 0.45, 3, 31); M.ink(g > 0.56 ? INK.weed[2] : g > 0.5 ? 0x474a35 : SOAKED[g > 0.42 ? 0 : 1], SURF.block + 0.35, 0.1); } if (j === 1) M.tri(top(i + 1, 0.35), top(i, 0.35), top(0, 0)); else M.quad(top(i + 1, K[j]), top(i, K[j]), top(i, K[j - 1]), top(i + 1, K[j - 1])); }
  for (let i = 0; i < 260; i++) { const a = R() * 6.2832, up = R() < 0.5, r = up ? radius(a, TOP) * Math.sqrt(R.range(0.2, 0.97)) : radius(a, TOP - 0.6), y = up ? TOP : TOP - R.range(0.2, 2.6), q = up ? r : radius(a, y) + 0.02; M.ink([0x1f2430, 0x2b3040, 0xb9b3a0][i % 3], SURF.plain, 0.2).box(Math.cos(a) * q, y + 0.03, Math.sin(a) * q, R.range(0.04, 0.09), R.range(0.03, 0.06), R.range(0.03, 0.06), R() * 3); }
  for (let i = 0; i < 90; i++) { const a = R() * 6.2832, l = R.range(0.8, 3.4), w = R.range(0.05, 0.13), y = TOP + 0.02; M.ink(INK.weed[i % 4], SURF.cloth, 0.2); const p = (f, s) => { const Y = y - l * f, q = radius(a, Y) + 0.07 + 0.05 * Math.sin(f * 7 + i), t = a + s * w / q; return [Math.cos(t) * q, Y, Math.sin(t) * q]; }; for (let k = 0; k < 4; k++) M.quad(p((k + 1) / 4, -1), p((k + 1) / 4, 1), p(k / 4, 1), p(k / 4, -1)); }
  const ring = (y, k = 1) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832; let r = 0; for (const d of [-0.06, 0, 0.06]) r += radius(a + d, y) / 3; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; });
  for (let y = -26; y < TOP - 0.1; y += y < 0 ? 6.5 : 2.4) { const q = Math.min(TOP, y + (y < 0 ? 6.5 : 2.4)); const L = ring((y + q) / 2); /* each course a ring of wedges round a core, because it bends in where it is split */ for (let i = 0; i < 28; i++) Z.prism([[0, 0], L[i], L[(i + 1) % 28]], y, q); Z.prism(bulging(L.map(([x, z]) => { const d = Math.hypot(x, z), k = (d - 0.9) / d; return [x * k, z * k]; })), y, q); } Z.prism(ring(TOP, 0.985), -1, TOP, TOP);
  /* the ledge at its foot, in three courses, and the rocks awash */
  const E = LEDGE, c = E.pts.reduce((s, q) => [s[0] + q[0] / 8, s[1] + q[1] / 8], [0, 0]), grow = (k) => E.pts.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]); let was = null;
  for (const [y, k] of [[-14, 1.5], [-3, 1.2], [-0.3, 1.07], [0.35, 1.03], [E.top, 0.97]]) { const now = grow(k).map(([x, z]) => [x, y, z]); if (was) for (let i = 0; i < 8; i++) { const q = (i + 1) % 8; M.ink(TIDE[i % 3], SURF.block + 0.35, 0.12).quad(was[q], was[i], now[i], now[q]); } was = now; }
  for (let i = 0; i < 8; i++) { const q = (i + 1) % 8, m = [c[0], E.top, c[1]], a = was[i], b = was[q], h = (p) => [lerp(p[0], m[0], 0.5), E.top + 0.015, lerp(p[2], m[2], 0.5)]; M.ink(SOAKED[i % 3], SURF.block + 0.35, 0.12).quad(b, a, h(a), h(b)); M.ink(SOAKED[(i + 1) % 3], SURF.block + 0.35, 0.1).tri(h(b), h(a), m); }
  Z.prism(grow(1.02), -14, E.top); Z.prism(grow(0.99), -14, E.top, E.top);
  for (const [x, z, r, y] of ROCKS) { const n = 9, q = (i, k, Y) => { const a = i / n * 6.2832, w = r * k * (0.8 + 0.4 * fbm(Math.cos(a) * 2 + x, Math.sin(a) * 2 + z, 2, 4)); return [x + Math.cos(a) * w, Y, z + Math.sin(a) * w * 0.8]; }; for (const [k0, y0, k1, y1] of [[2, -9, 1.25, -0.5], [1.25, -0.5, 1, y * 0.5], [1, y * 0.5, 0.55, y]]) for (let i = 0; i < n; i++) M.ink(TIDE[i % 3], SURF.block + 0.35, 0.14).quad(q(i + 1, k0, y0), q(i, k0, y0), q(i, k1, y1), q(i + 1, k1, y1)); for (let i = 0; i < n; i++) M.tri(q(i + 1, 0.55, y), q(i, 0.55, y), [x, y + 0.08, z]); Z.circle(x, z, r * 0.95, -9, y * 0.6); Z.floor(x, z, r * 0.62, r * 0.5, 0, y); }
}

/* ---- a sail over a grid, full of a wind from astern. `a`, `b`: the ends of its yard; `w`: half the width of its foot, `y`: how high that is */
export function sail(K, x, z, top, wt, foot, wf, belly, ink = INK.sail) {
  const n = 12, m = 8, at = (i, j) => { const u = i / n * 2 - 1, v = j / m, full = Math.pow(Math.sin(Math.PI * clamp(v * 0.86 + 0.1, 0, 1)), 0.8) * (1 - Math.pow(Math.abs(u), 2.6) * 0.75); return [x + u * lerp(wt, wf, v), lerp(top, foot, v) + (v === 1 ? 0.55 * (1 - u * u) : 0) + 0.2 * v * (1 - u * u), z - 0.15 - belly * full - 0.35 * v]; };
  sheet(K, n, m, at, (i, j) => (j > m - 3 ? INK.sail2 : i % 3 ? ink : 0xcabd99), SURF.cloth);
  K.ink(INK.rope, SURF.cloth, 0); for (let j = 0; j < m; j++) for (const i of [0, n]) line(K, at(i, j), at(i, j + 1), 0.03); for (let i = 0; i < n; i++) line(K, at(i, m), at(i + 1, m), 0.03); return [at(0, m), at(n, m)];
}
/* the way up the ratlines from the deck by the main mast to the lookout's place at its head, on one side: where the feet are at each pull (world/seaperch-live.js climbs it) */
export const climbs = [1, -1].map((e) => { const z = P.masts[1][0], T = P.tops[1], a = [e * 3.05, P.waist, z - 0.3], foot = [e * (half(z) - 0.12), railY(z), z - 0.3], pts = [a, foot], n = 5; for (let i = 1; i <= n; i++) { const k = i / (n + 1); pts.push([e * lerp(half(z), 1.1, k), lerp(railY(z), T, k), z - 0.3]); } pts.push([e * 0.95, T, z]); for (const k of [0.25, 0.5, 0.75]) pts.push([e * lerp(0.95, 0.8, k), lerp(T, P.nest, k), z]); pts.push([e * 0.72, P.nest, z]); return pts; });
/* and up her side from the rock: battens, east and west */
export const BATTENS = -1.4; export const boards = [1, -1].map((e) => [[e * 4.5, TOP - Y0, BATTENS], [e * 4.2, 0.35, BATTENS], [e * 4.15, 1.75, BATTENS], [e * (half(BATTENS) - 0.7), P.waist, BATTENS]]);

function hull(M) {
  const S = []; for (let z = -L; z <= L + 1e-6; z += 0.7) S.push(z); S.push(P.zq - 0.002, P.zq + 0.002, P.zf - 0.002, P.zf + 0.002); S.sort((a, b) => a - b);
  const rows = [0, 0.16, 0.32, 0.46, 0.56, 0.66, 0.76, 0.88, 1], sheer = (z) => 3.18 + (z < 0 ? 0.7 * Math.pow(-z / L, 4) : 0.12 * Math.pow(z / L, 2));
  for (let i = 1; i < S.length; i++) for (const e of [-1, 1]) {
    const a = S[i - 1], c = S[i], step = c - a < 0.01, pair = (f) => (e > 0 ? f(c, a) : f(a, c)); if (c - a < 1e-6) continue;
    if (!step) for (let j = 1; j < rows.length; j++) { const y = (z, k) => lerp(keel(z), sheer(z), rows[k]), m = y((a + c) / 2, j - 0.5 | 0), wale = j === 6; M.ink(m < -0.4 ? INK.wet : j === 8 ? INK.trim : wale ? INK.wale : j % 2 ? INK.hull : INK.hull2, SURF.wood, 0.1); const o = wale ? -0.05 : 0; pair((p, q) => M.quad(side(p, y(p, j - 1), e, o), side(q, y(q, j - 1), e, o), side(q, y(q, j), e, o), side(p, y(p, j), e, o), 0.9, 0.9, 1, 1)); }
    /* what stands over her sheer, fore and aft: painted, with a gilt line; the inside of her bulwarks; and the cap of the rail */
    const ra = railY(step ? a - 1e-3 : a + 1e-3), rc = railY(step ? c + 1e-3 : c - 1e-3), da = deckY(a + 1e-3), t = (z) => (z === a ? ra : rc);
    if (Math.max(ra, rc) > sheer(a) + 0.05) for (let j = 0; j < 3; j++) { const y = (z, k) => lerp(sheer(z), Math.max(sheer(z), t(z)), k / 3); M.ink(j === 1 ? INK.trim : INK.hull, SURF.wood, 0.08); pair((p, q) => M.quad(side(p, y(p, j), e), side(q, y(q, j), e), side(q, y(q, j + 1), e), side(p, y(p, j + 1), e))); }
    if (step) continue; M.ink(INK.inside, SURF.wood, 0.1); pair((q, p) => M.quad(side(p, da, e, 0.13), side(q, da, e, 0.13), side(q, t(q), e, 0.13), side(p, t(p), e, 0.13), 0.7, 0.7, 1, 1)); M.ink(INK.dark, SURF.wood, 0.06); beam(M, side(a, ra, e, 0.06), side(c, rc, e, 0.06), 0.14, 0.055); M.ink(INK.band, SURF.wood, 0.06); beam(M, side(a, sheer(a) + 0.02, e, -0.02), side(c, sheer(c) + 0.02, e, -0.02), 0.035, 0.035);
    { const p = side(a, da, e, 0.17), q = side(a, ra, e, 0.17); M.ink(INK.dark, SURF.wood, 0.1); beam(M, p, [q[0] + 1e-3, q[1], q[2]], 0.06, 0.02); M.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0.045, (q[1] - p[1]) / 2, 0.06); }
  }
  /* her stem and her keel, her rudder, the bowsprit, a carved head of plain scrolls */
  M.ink(INK.wale, SURF.wood, 0.06); for (let i = 0; i < 8; i++) { const y = (k) => lerp(-0.4, railY(-L) + 0.1, k / 8), q = (k) => [0, y(k), -L - 0.1 + rake(-L, y(k))]; const a = q(i), b = q(i + 1); M.box(0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0.13, (b[1] - a[1]) / 2 + 0.03, 0.2 + Math.abs(b[2] - a[2]) / 2); }
  for (let z = -11; z < 13; z += 1.2) beam(M, [0, keel(z) - 0.06, z], [0.001, keel(z + 1.2) - 0.06, z + 1.2], 0.15, 0.2); M.ink(INK.wale, SURF.wood).box(0, -0.05, L + 0.42, 0.1, 1.55, 0.42); M.ink(0x2a2724).box(0, 1.2, L + 0.42, 0.115, 0.06, 0.4).box(0, -0.4, L + 0.42, 0.115, 0.06, 0.4);
  const bow = [0, 7.6, -L - 7.4]; M.ink(INK.mast, SURF.wood, 0.05); spar(M, [0, P.fore + 0.35, -L + 1.2], bow, 0.24, 0.1, 8);
  M.ink(INK.band, SURF.wood, 0.06); for (const e of [-1, 1]) for (let i = 0; i < 14; i++) { const p = (k) => { const a = k * 0.5, r = 0.62 - k * 0.04; return [e * 0.17, 4.15 + Math.sin(a) * r, -L - 1.95 - 0.35 + Math.cos(a) * r * 0.8]; }; spar(M, p(i), p(i + 1), 0.06, 0.055, 5, false); }
}


function decks(M, K, B) {
  const hatch = [-P.hatch[0], P.hatch[0], P.hatch[1], P.hatch[2]], w = (y) => (z) => out(z, y);
  planks(M, P.zf, P.zq, P.waist, [hatch]); planks(M, P.zq, L - 0.05, P.quarter, []); planks(M, -L + 0.3, P.zf, P.fore, [], (z) => out(z, P.fore) - 0.1, false); stood(B, P.zf, P.zq, P.waist, [hatch], w(P.waist)); stood(B, P.zq, L, P.quarter, [], w(P.quarter)); stood(B, -L + 0.1, P.zf, P.fore, [], w(P.fore), false);
  /* her sides: solid from her keel to each deck, hollow where her hold and her cabin are (world/seaperch-below.js); and her rails */
  const ring = (z0, z1, y, k) => { const o = [], n = 10; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); o.push([out(z, y) * k, z + rake(z, y)]); } for (let i = n; i >= 0; i--) { const z = lerp(z0, z1, i / n); o.push([-out(z, y) * k, z + rake(z, y)]); } return o.filter((q, i) => !i || Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]) > 0.03); };
  B.prism(ring(-12.4, 13.4, -0.6, 1), P.keel, P.hold); B.prism(ring(-L + 0.05, P.holdZ[0] - 0.1, P.waist, 1), P.hold, P.waist); B.prism(ring(-L + 0.05, P.zf, P.fore, 1), P.hold, P.fore); B.prism(ring(P.holdZ[1] + 0.1, L, P.waist, 1), P.hold, P.waist - 0.02);
  for (let i = 0; i < 40; i++) for (const e of [-1, 1]) {
    const a = -L + i * 0.7, c = a + 0.7, m = (a + c) / 2, y = deckY(m), p = side(a, y + 0.6, e), q = side(c, y + 0.6, e), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz), nx = e * dz / l, nz = -e * dx / l, yaw = Math.atan2(-dz, dx), x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2, top = Math.min(railY(a + 0.01), railY(c - 0.01));
    B.box(x + nx * 0.17, z + nz * 0.17, l / 2 + 0.04, 0.27, yaw, y - 0.4, top).soft = true; B.floor(x, z, l / 2 + 0.03, 0.14, yaw, top, true);
  }
  B.box(0, L + 0.12, half(L), 0.22, 0, P.quarter - 0.3, railY(L)).soft = true; B.floor(0, L, half(L), 0.14, 0, railY(L), true);
  /* the front of the cabin, with its door, shut; the step up to the bow; and the stairs to both */
  { const y0 = P.waist, y1 = P.quarter, z = P.zq, x = out(z, 3.5) - 0.02; M.ink(INK.trim, SURF.wood, 0.05); for (let i = 0; i < 16; i++) { const a = lerp(-x, x, i / 16), b = lerp(-x, x, (i + 1) / 16); M.ink(i % 2 ? INK.trim : 0x274345, SURF.wood, 0.06).quad([b - 0.01, y0, z], [a, y0, z], [a, y1, z], [b - 0.01, y1, z], 0.7, 0.7, 1, 1); } M.ink(INK.band, SURF.wood, 0.06).box(0, y1 - 0.06, z - 0.05, x, 0.06, 0.06); B.box(0, z + 0.08, x, 0.1, 0, y0, y1).soft = true;
    M.ink(INK.dark, SURF.wood).box(0, y0 + 1, z - 0.05, 0.56, 1, 0.05); for (const s of [-1, 0, 1]) M.ink(INK.hull, SURF.wood, 0.08).box(s * 0.3, y0 + 0.97, z - 0.09, 0.14, 0.9, 0.03); M.ink(0x2a2724).box(0, y0 + 0.5, z - 0.125, 0.45, 0.03, 0.01).box(0, y0 + 1.5, z - 0.125, 0.45, 0.03, 0.01); M.ink(INK.band, SURF.wood, 0.06).drum(0.32, y0 + 0.98, z - 0.18, 0.05, 0.05, 0.05, 8); for (const s of [-1, 1]) { M.ink(INK.band, SURF.wood).box(s * 1.1, y0 + 1.35, z - 0.03, 0.28, 0.34, 0.03); M.ink(0xffc766, SURF.window, 0).box(s * 1.1, y0 + 1.35, z - 0.05, 0.22, 0.28, 0.03); M.ink(INK.dark, SURF.wood).box(s * 1.1, y0 + 1.35, z - 0.085, 0.016, 0.28, 0.01).box(s * 1.1, y0 + 1.35, z - 0.085, 0.22, 0.016, 0.01); } }
  { const z = P.zf, x = out(z, 2.8) - 0.03; for (let i = 0; i < 14; i++) { const a = lerp(-x, x, i / 14), b = lerp(-x, x, (i + 1) / 14); M.ink(i % 2 ? INK.trim : 0x274345, SURF.wood, 0.06).quad([a, P.waist, z], [b - 0.01, P.waist, z], [b - 0.01, P.fore, z], [a, P.fore, z], 0.7, 0.7, 1, 1); } M.ink(INK.band, SURF.wood, 0.06).box(0, P.fore - 0.05, z + 0.04, x, 0.05, 0.05); }
  const stairs = (x, hx, z0, z1, y0, y1) => { const n = Math.round((y1 - y0) / 0.25), d = (z1 - z0) / n; for (let i = 0; i < n; i++) M.ink(INK.deck, SURF.wood, 0.12).box(x, lerp(y0, y1, (i + 1) / n) - 0.03, z0 + d * (i + 0.5), hx, 0.03, Math.abs(d) / 2 + 0.03); M.ink(INK.dark, SURF.wood); for (const s of [-1, 1]) beam(M, [x + s * hx, y0 + 0.06, z0], [x + s * hx, y1 - 0.02, z1], 0.04, 0.1); const l = Math.abs(z1 - z0) / 2, g = Math.sign(z1 - z0); B.floor(x, (z0 + z1) / 2, hx, l + 0.08, 0, (lx, lz) => lerp(y0, y1, clamp((lz * g + l) / (2 * l - 0.1), 0, 1))); };
  for (const s of [-1, 1]) { stairs(s * P.stairs, 0.55, 2, P.zq, P.waist, P.quarter); stairs(s * 1.9, 0.5, P.zf + 1.25, P.zf, P.waist, P.fore); M.ink(INK.dark, SURF.wood); const x = s * (P.stairs - 0.6); beam(M, [x, P.waist + 0.95, 2], [x, P.quarter + 0.95, P.zq], 0.04, 0.04); for (const f of [0.02, 0.35, 0.68, 1]) { const y = lerp(P.waist, P.quarter, f); M.box(x, y + 0.47, lerp(2, P.zq, f), 0.03, 0.48, 0.03); } }
  { const x = P.stairs - 0.6, z = P.zq + 0.06, y = P.quarter; M.ink(INK.dark, SURF.wood).box(0, y + 0.95, z, x, 0.045, 0.07); for (let i = 0; i <= 14; i++) M.ink(INK.trim, SURF.wood, 0.05).drum(lerp(-x, x, i / 14), y, z, 0.045, 0.03, 0.92, 6, false); B.box(0, z, x, 0.09, 0, y, y + 1).soft = true; }
  /* the hatch, its cover off and laid by; the stair down begins at its after end */
  { const [x, a, c] = P.hatch, y = P.waist, h = 0.2; M.ink(INK.dark, SURF.wood, 0.06); for (const s of [-1, 1]) { M.box(s * (x + 0.07), y + h / 2, (a + c) / 2, 0.07, h / 2, (c - a) / 2 + 0.07); B.box(s * (x + 0.07), (a + c) / 2, 0.07, (c - a) / 2, 0, y, y + h).soft = true; } M.box(0, y + h / 2, a - 0.07, x + 0.14, h / 2, 0.07); B.box(0, a - 0.07, x, 0.07, 0, y, y + h).soft = true;
    for (let i = 0; i < 3; i++) K.ink(INK.inside, SURF.wood, 0.1).box(-2.35 + i * 0.05, y + 0.05 + i * 0.09, -2.3 + i * 0.3, 0.55, 0.04, 1.05, 0.04 * i - 0.03); B.floor(-2.3, -2.2, 0.5, 1.1, 0, y + 0.24); }
  /* the wheel's post and the box of the compass; the bitts, the capstan and the anchor's chain; casks, coils */
  { const y = P.quarter, z = P.helm; M.ink(INK.dark, SURF.wood).box(0, y + 0.45, z + 0.22, 0.12, 0.45, 0.16).box(0, y + 0.03, z + 0.1, 0.45, 0.03, 0.35); M.ink(INK.trim, SURF.wood).box(0, y + 0.42, z - 1.1, 0.28, 0.42, 0.24); M.ink(INK.band, SURF.wood, 0.06).drum(0, y + 0.84, z - 1.1, 0.19, 0.17, 0.09, 12); B.box(0, z + 0.15, 0.5, 0.25, 0, y, y + 1.5).soft = true; B.box(0, z - 1.1, 0.3, 0.26, 0, y, y + 0.93).soft = true; }
  { const y = P.fore; M.ink(INK.dark, SURF.wood).drum(0, y, -10.4, 0.42, 0.3, 0.62, 12, false).drum(0, y + 0.62, -10.4, 0.42, 0.4, 0.2, 12); for (let i = 0; i < 6; i++) { const a = i * 1.047; M.ink(INK.mast, SURF.wood).box(Math.cos(a) * 0.62, y + 0.72, -10.4 + Math.sin(a) * 0.62, 0.32, 0.035, 0.035, -a); } B.circle(0, -10.4, 0.45, y, y + 0.82); B.floor(0, -10.4, 0.3, 0.3, 0, y + 0.82); for (const s of [-1, 1]) M.ink(INK.dark, SURF.wood).box(s * 0.5, y + 0.35, -11.9, 0.1, 0.35, 0.12); M.box(0, y + 0.4, -11.9, 0.7, 0.09, 0.09); B.box(0, -11.9, 0.7, 0.15, 0, y, y + 0.7); }
  const cask = (x, z, y, k = 1) => { K.ink(INK.hull, SURF.wood).drum(x, y, z, 0.3 * k, 0.37 * k, 0.48 * k, 12, false).drum(x, y + 0.48 * k, z, 0.37 * k, 0.3 * k, 0.47 * k, 12); K.ink(0x2a2724).drum(x, y + 0.2 * k, z, 0.355 * k, 0.366 * k, 0.05, 12, false).drum(x, y + 0.72 * k, z, 0.362 * k, 0.35 * k, 0.05, 12, false); B.circle(x, z, 0.36 * k, y, y + 0.95 * k); B.floor(x, z, 0.24 * k, 0.24 * k, 0, y + 0.95 * k); };
  cask(2.95, -5.4, P.waist); cask(3.05, -4.55, P.waist, 0.9); cask(2.45, -6.1, P.waist, 0.8); cask(-2.95, -5.9, P.waist);
  const coil = (x, z, y, r = 0.34) => { K.ink(0x8a764e, SURF.cloth, 0.14); for (let i = 0; i < 4; i++) for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, c = (k + 1) / 12 * 6.2832, q = r - (i % 2) * 0.05; spar(K, [x + Math.cos(a) * q, y + 0.05 + i * 0.07, z + Math.sin(a) * q], [x + Math.cos(c) * q, y + 0.05 + i * 0.07, z + Math.sin(c) * q], 0.04, 0.04, 5, false); } }; coil(1.6, 0.6, P.waist); coil(-1.7, 1.2, P.waist, 0.3); coil(1.8, -10.6, P.fore); coil(-2, 12.6, P.quarter);
}

function rig(M, B) {
  const [f, m] = P.masts; P.masts.forEach(([z, h], i) => {
    const T = P.tops[i]; M.ink(INK.mast, SURF.wood, 0.04).drum(0, P.hold, z, 0.3, 0.22, T - P.hold, 12, false).drum(0, T - 1.2, z, 0.16, 0.08, h - T + 1.2, 10); M.ink(INK.dark, SURF.wood).drum(0, P.waist, z, 0.42, 0.36, 0.14, 12); for (const y of [4.6, 6.8, 9]) M.ink(0x2a2724).drum(0, y, z, 0.29, 0.285, 0.12, 12, false); B.circle(0, z, 0.33, P.hold, h).soft = true;
    /* the top: a round of planks on its knees */
    M.ink(INK.deck, SURF.wood, 0.1); for (let k = -5; k < 5; k++) { const x = k * 0.27, l = Math.sqrt(Math.max(0, 1.72 - (x + 0.135) ** 2)); M.box(x + 0.135, T - 0.04, z, 0.128, 0.04, l); } M.ink(INK.dark, SURF.wood).drum(0, T - 0.16, z, 1.24, 1.32, 0.1, 18, true, 0.8, true); for (const s of [-1, 1]) for (const q of [-0.5, 0.5]) spar(M, [s * 0.25, T - 1.2, z + q * 0.4], [s * 1.05, T - 0.14, z + q], 0.05, 0.05, 5); B.floor(0, z, 1.15, 0.6, 0, T, true); B.floor(0, z, 0.6, 1.15, 0, T, true); B.floor(0, z, 0.9, 0.9, 0, T, true);
    /* its yards, and what is set on them */
    const k = i ? 1 : 0.9, Y = i ? [[11.2, 5.9], [17, 4.7], [20.9, 3.3]] : [[9.8, 5.4], [15.2, 4.2], [18.7, 3]]; let foot = i ? 6.6 : 5.4, fw = Y[0][1] * 0.97; for (const [y, w] of Y) { const zz = z - 0.42; M.ink(INK.mast, SURF.wood, 0.05); for (const s of [-1, 1]) spar(M, [0, y, zz], [s * w, y, zz], 0.13, 0.06, 7); const c = sail(M, 0, zz, y - 0.12, w * 0.95, foot, fw, 1.35 * k + (y < 12 ? 0.45 : 0)); M.ink(INK.rope, 0, 0); for (const q of c) line(M, q, foot < 7 ? [q[0] * 0.62, railY(clamp(z + 3.2, -9, 9)), z + 3.2] : [q[0] * 1.02, foot - 0.25, z - 0.42], 0.02); for (const s of [-1, 1]) { line(M, [s * w, y, zz], [0, y + 1.9, z], 0.016); line(M, [s * w, y, zz], [s * (half(z + 4) - 0.1), railY(clamp(z + 4.5, -8.5, 13)), z + 4.6], 0.014); } B.floor(0, zz, w, 0.17, 0, y + 0.12, true); foot = y + 0.35; fw = w * 0.93; }
    /* the shrouds and their rungs; those of the head of it; its stays */
    M.ink(INK.rope, SURF.cloth, 0); for (const e of [-1, 1]) {
      const at = (q, u) => { const zz = z - 1 + q * 0.7; return [e * lerp(half(zz) + 0.1, 0.75, u), lerp(railY(zz), T - 0.1, u), lerp(zz, z - 0.4 + q * 0.28, u)]; }; for (let q = 0; q < 4; q++) line(M, at(q, 0), at(q, 1), 0.028); const n = Math.round((T - 3) / 0.42); for (let r = 1; r < n; r++) line(M, at(0, r / n), at(3, r / n), 0.016);
      const H = i ? P.nest : h - 2.4, up = (q, u) => [e * lerp(1.15, 0.5, u), lerp(T, H, u), z + lerp(-0.42 + q * 0.42, -0.15 + q * 0.15, u)]; for (let q = 0; q < 3; q++) line(M, up(q, 0), up(q, 1), 0.02); const c = Math.round((H - T) / 0.42); for (let r = 1; r < c; r++) line(M, up(0, r / c), up(2, r / c), 0.013); for (let q = 0; q < 2; q++) line(M, [e * (half(z + 2.6 + q) + 0.05), railY(z + 2.6 + q), z + 2.6 + q], [0, h - 0.7, z], 0.018);
    }
  });
  const bow = [0, 7.6, -L - 7.4]; M.ink(INK.rope, SURF.cloth, 0); line(M, [0, f[1] - 0.6, f[0]], bow, 0.024); line(M, [0, P.tops[0], f[0]], [0, 6.2, -L - 3.6], 0.03); line(M, [0, m[1] - 0.6, m[0]], [0, P.tops[0] + 1, f[0]], 0.022); line(M, [0, m[1] - 0.6, m[0]], [0, railY(L), L], 0.022); line(M, bow, [0, 0.6, -L - 0.9], 0.03);
  /* two jibs, and the sail behind the main mast on its boom and its gaff, all as full as the rest */
  const tri = (a, b, c, d) => { const n = 12, p = (i, j) => { const u = i / n, v = j / n, q = [0, 1, 2].map((k) => lerp(lerp(a[k], b[k], u), c[k], v)); q[0] += d * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 1.6; return q; }; sheet(M, n, n, p, (i, j) => (j < 2 ? INK.sail2 : i % 3 ? INK.sail : 0xcabd99), SURF.cloth); };
  const on = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), J = [0, f[1] - 0.6, f[0]]; tri(on(bow, J, 0.05), [0.5, 5.9, -11.2], on(bow, J, 0.78), 0.9); tri([0, 6.4, -L - 3.2], [0.4, 5.6, -9.2], [0, P.tops[0] - 0.8, f[0] - 0.9], 0.7);
  const B0 = [0, 7.5, m[0] + 0.4], B1 = [0.9, 7.9, m[0] + 10.6], G0 = [0, 11.9, m[0] + 0.35], G1 = [0.6, 14.4, m[0] + 7.2]; M.ink(INK.mast, SURF.wood, 0.05); spar(M, B0, B1, 0.13, 0.08, 7); spar(M, G0, G1, 0.1, 0.06, 7); { const n = 12, mm = 9, p = (i, j) => { const u = i / n, v = j / mm, a = on(B0, B1, 0.04 + u * 0.92), b = on(G0, G1, 0.04 + u * 0.92), q = on(a, b, v); q[1] += (j ? 0 : 0.14) - (j === mm ? 0.1 : 0); q[0] += 1.1 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.1 + v * 0.85)); return q; }; sheet(M, n, mm, p, (i, j) => (j < 1 ? INK.sail2 : i % 3 ? INK.sail : 0xcabd99), SURF.cloth); } M.ink(INK.rope, 0, 0); line(M, B1, [0, railY(L), L - 0.3], 0.02); line(M, G1, [0, m[1] - 2, m[0]], 0.018); line(M, on(B0, B1, 0.5), [0, P.quarter + 0.1, 7.6], 0.03); B.floor((B0[0] + B1[0]) / 2, (B0[2] + B1[2]) / 2, 0.12, 5, Math.atan2(0.9, 10.2), 7.8, true);
  /* the lookout's place at the main mast's head: a tub without a lid, and her highest lamp on the pole over it */
  { const z = m[0], y = P.nest, r = 1.12; M.ink(INK.deck, SURF.wood, 0.1); for (let k = -4; k < 4; k++) { const x = k * 0.28 + 0.14, l = Math.sqrt(Math.max(0, r * r - x * x)); M.box(x, y - 0.04, z, 0.133, 0.04, l); } M.ink(INK.dark, SURF.wood).drum(0, y - 0.45, z, 0.3, r * 0.98, 0.37, 16, false, 0.8, true); for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * 6.2832; if (Math.abs(Math.sin(a)) < 0.3) continue; M.ink(i % 2 ? INK.hull : INK.inside, SURF.wood, 0.1).box(Math.cos(a) * r, y + 0.3, z + Math.sin(a) * r, 0.035, 0.36, 0.19, -a); } for (let i = 0; i < 24; i++) { const p = (k) => { const a = k / 24 * 6.2832; return [Math.cos(a) * r, y + 0.68, z + Math.sin(a) * r]; }; const a = (i + 0.5) / 24 * 6.2832; if (Math.abs(Math.sin(a)) < 0.27) continue; M.ink(INK.band, SURF.wood, 0.05); spar(M, p(i), p(i + 1), 0.045, 0.045, 5, false); }
    for (let i = 0; i < 4; i++) B.floor(0, z, r * 0.98, r * 0.42, i * Math.PI / 4, y, true); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.2832; if (Math.abs(Math.sin(a)) < 0.27) continue; B.box(Math.cos(a) * (r + 0.04), z + Math.sin(a) * (r + 0.04), 0.06, 0.3, -a, y - 0.1, y + 0.66).soft = true; } }
}

/* weed over her rails, in long straps that fall inboard and out; on her anchor, her chains and her bowsprit; and a net of it over the wheel's rail */
function weed(K) {
  const R = rng('sea:perch:weed'); for (let i = 0; i < 170; i++) {
    const z = R.range(-12.4, 13), e = R() < 0.5 ? -1 : 1, o = R.range(0.5, 2.9) * (R() < 0.2 ? 1.5 : 1), inn = R.range(0.2, 0.95), w = R.range(0.025, 0.075), ink = INK.weed[i % 4], top = railY(z) + 0.075, s = R.range(-0.4, 0.4), D = deckY(z);
    const pts = [[-inn, 0], [-0.02, 0.04], [0.2, 0.02]]; void pts; const P_ = (d) => { /* d under nought: down within; over: down without */ if (d < 0) { const y = Math.max(D + 0.03, top + d); return [...side(z, y, e, 0.24)]; } const y = top - d; return side(z, y, e, -0.1 - 0.03 * Math.sin(d * 6 + i)); };
    const st = [-inn, -inn / 2, -0.02, 0.02, o * 0.33, o * 0.66, o], q = st.map(P_); for (let k = 1; k < q.length; k++) { const a = q[k - 1], b = q[k], wa = w * (k === 1 ? 0.7 : 1), wb = k === q.length - 1 ? w * 0.3 : w, sa = s * Math.max(0, st[k - 1]) * 0.12, sb = s * Math.max(0, st[k]) * 0.12; K.ink(ink, SURF.cloth, 0.2).quad([b[0], b[1], b[2] - wb + sb], [b[0], b[1], b[2] + wb + sb], [a[0], a[1], a[2] + wa + sa], [a[0], a[1], a[2] - wa + sa], 0.8, 0.8, 1, 1); }
  }
  for (let i = 0; i < 26; i++) { const k = R.range(0.1, 0.95), a = [0, lerp(P.fore + 0.35, 7.6, k) + 0.1, lerp(-L + 1.2, -L - 7.4, k)], l = R.range(0.5, 2.4), w = R.range(0.04, 0.09), e = R() < 0.5 ? -0.16 : 0.16; K.ink(INK.weed[i % 4], SURF.cloth, 0.2).quad([e, a[1] - l, a[2] - w * 0.4], [e, a[1] - l, a[2] + w * 0.4], [0, a[1], a[2] + w], [0, a[1], a[2] - w], 0.8, 0.8, 1, 1); }
  /* and lying on the planks in heaps, where the last of a sea left it */
  for (let i = 0; i < 150; i++) { const h = [[2.6, -7.4], [-3, -1.2], [3.1, 1.2], [-2.7, 11.4], [0.8, -8], [2.3, 13]][i % 6], x = h[0] + R.range(-0.8, 0.8), z = h[1] + R.range(-0.8, 0.8), y = deckY(z) + 0.012 + R() * 0.03, a = R() * 6.28, l = R.range(0.2, 0.6), w = R.range(0.03, 0.07), c = Math.cos(a), s = Math.sin(a); if (Math.abs(x) > half(z) - 0.25) continue; K.ink(INK.weed[i % 4], SURF.cloth, 0.25); const bend = R.range(-1.6, 1.6), at = (k, e) => { const t = k / 5 * 2 - 1, A = a + bend * t, d = w * (1 - 0.8 * t * t) * e; return [x + c * l * t + Math.cos(A + 1.57) * 0.12 * bend * t * t - Math.sin(A) * d, y + 0.012 * Math.sin(k * 2 + i), z + s * l * t + Math.sin(A + 1.57) * 0.12 * bend * t * t + Math.cos(A) * d]; }; for (let k = 0; k < 5; k++) K.quad(at(k + 1, -1), at(k, -1), at(k, 1), at(k + 1, 1)); }
}
/* a fish of `l` metres lying on its side, its head that way */
export function fish(K, x, y, z, yaw, l, ink = 0x9aa6aa, up = false) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c], n = 9, m = 8, r = (t) => 0.21 * l * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 0.7)), 0.8) * (1 - 0.25 * t) + 0.012 * l, p = (i, j) => { const t = i / n, a = j / m * 6.2832, k = r(t); const A = Math.cos(a) * k, B = Math.sin(a) * k * 0.42; return up ? at((t - 0.5) * l, A, B) : at((t - 0.5) * l, B + 0.09 * l, A); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const back = up ? Math.cos((j + 0.5) / m * 6.2832) : Math.cos((j + 0.5) / m * 6.2832); K.ink(back > 0.35 ? 0x3b4c55 : back < -0.4 ? 0xc9cdc8 : ink, SURF.plain, 0.08).quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)); }
  const f = (u, v, w) => (up ? at(u, w, v) : at(u, 0.09 * l + v, w)); K.ink(0x46565c, SURF.plain, 0.08); K.tri(f(0.46 * l, 0, 0), f(0.68 * l, 0, 0.2 * l), f(0.6 * l, 0, 0)); K.tri(f(0.46 * l, 0, 0), f(0.6 * l, 0, 0), f(0.68 * l, 0, -0.2 * l)); K.tri(f(-0.05 * l, 0, 0.17 * l), f(0.2 * l, 0, 0.13 * l), f(0.1 * l, 0, 0.3 * l)); K.ink(0xe8e4d0).box(...f(-0.38 * l, up ? 0 : 0.045 * l, 0.03 * l), 0.022 * l, 0.022 * l, 0.022 * l); K.ink(0x15181a).box(...f(-0.385 * l, up ? 0 : 0.058 * l, 0.03 * l), 0.014 * l, 0.016 * l, 0.014 * l);
}
export const FLAP = [2.9, -2.3];   /* the one that is not dead yet (world/seaperch-live.js) */
const FISH = [[3.25, -7.1, 0.4, 0.42], [3.4, -3.2, 1.4, 0.36], [3.32, -3.7, 1.9, 0.3], [-3.4, -3.5, -1.5, 0.44], [-3.35, 0.5, 1.7, 0.33], [3.45, 0.55, -1.2, 0.38], [3.42, 0.1, 1.2, 0.27], [-3.3, 4.2, 1.4, 0.4], [-3.1, -7, 0.5, 0.35], [-2.9, 11.2, 0.9, 0.38], [2.2, 12.8, 2.3, 0.3], [1.1, -8.05, 0.1, 0.33], [-1, 0.2, 2.4, 0.31]];

/* `M` draws what is seen of it from the sea; `Z` is what is solid. What is only seen from near goes into a second lot, `SPOTS.near` */
export function buildPerch(M, Z) {
  rock(M, Z); const K = new Mesher(38380), B = { box: (x, z, hx, hz, yaw, y0, y1) => Z.box(x, z, hx, hz, yaw, y0 + Y0, y1 + Y0), floor: (x, z, hx, hz, yaw, y, high) => Z.floor(x, z, hx, hz, yaw, typeof y === 'function' ? (a, b) => y(a, b) + Y0 : y + Y0, high), circle: (x, z, r, y0, y1) => Z.circle(x, z, r, y0 + Y0, y1 + Y0), prism: (p, y0, y1, f) => Z.prism(bulging(p), y0 + Y0, y1 + Y0, f === undefined ? undefined : f + Y0) };
  M.at(0, Y0, 0); K.at(0, Y0, 0); hull(M); decks(M, K, B); rig(M, B); weed(K); below(M, K, B);
  for (const [x, z, yaw, l] of FISH) fish(K, x, deckY(z) + 0.01, z, yaw, l);
  /* her scuppers, and the green each has left on her side; the battens up her sides */
  for (const z of P.scuppers) for (const e of [-1, 1]) { const y = deckY(z) + 0.09, p = side(z, y, e); M.ink(0x14110d, SURF.plain, 0).box(p[0], y, z, 0.16, 0.07, 0.17); M.ink(0x3a4326, SURF.plain, 0.15); for (let k = 0; k < 6; k++) { const a = side(z, y - 0.1 - k * 0.5, e, -0.012), b = side(z, y - 0.6 - k * 0.5, e, -0.012), w = 0.13 + 0.03 * Math.sin(k * 2 + z); if (e > 0) M.quad([b[0], b[1], z + w], [b[0], b[1], z - w], [a[0], a[1], z - w], [a[0], a[1], z + w]); else M.quad([b[0], b[1], z - w], [b[0], b[1], z + w], [a[0], a[1], z + w], [a[0], a[1], z - w]); } }
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const y = -0.95 + i * 0.42, p = side(BATTENS, y, e); M.ink(INK.deck, SURF.wood, 0.1).box(p[0] + e * 0.07, y, BATTENS, 0.08, 0.035, 0.32); }
  /* the great lamp at her stern */
  M.ink(INK.band, SURF.wood, 0.06); spar(M, [0, railY(L), L], [0, railY(L) + 0.9, L + 0.55], 0.05, 0.05, 6); lantern(M, 0, railY(L) + 1.25, L + 0.55, 2); SPOTS.stern = [0, railY(L) + 1.25, L + 0.55]; SPOTS.head = [0, P.masts[1][1] - 0.35, P.masts[1][0]]; lantern(M, SPOTS.head[0], SPOTS.head[1], SPOTS.head[2] - 0.35, 1.5); SPOTS.head[2] -= 0.35;
  SPOTS.near = K; M.at(0, 0, 0); return 30;
}
