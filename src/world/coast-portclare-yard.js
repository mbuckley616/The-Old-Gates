/* global THREE */
/* The Gilded Coast, piece 9: Portclare's boatyard, on the strand under the south arm, and the old ship that stands broken in it (Session 3902;
   docs/story/the-ship.md). She is the hull of world/ship.js with things left out of her: her main mast, her rudder, her sails, and planks out of her side in
   three places. Each part put in is seen on her, closes one of the holes with new wood, and brings back a third of her colour. She stands here in every
   game from the start (Session 3931), until she is launched (coast-launch.js); a part lies on the sand once it has been cut loose where it was (game/one-tag.js).
   What is in her: the flags `yard:rudder`, `yard:mast` and `yard:sails`, in any order. The world's flag `yard`, which only the jump-in `ship-broken` sets
   (game/shipjumps.js), is her own test link: there all three lie here, and one may be put in without a word to anybody */
import { G, say } from '../game/ctx.js';
import { S as St, flag, setFlag } from '../game/state.js';
import { afloat, fit, loose, mayFit, named } from '../game/one-tag.js';
import { Name } from './ship-name.js';
import { addSpot, after, fadeTo } from '../game/play.js';
import { Mesher, SURF as S } from './kit.js';
import { Deck } from './deck.js';
import * as Land from './land.js';
import { SHIP, buildShip, wide, keel, railY, YARDS } from './ship.js';
import { lerp, sat } from '../core/util.js';

/* her middle, in the region's numbers; her bow to the town and her stern to the sea. `H`: her own waterline over the sea, as she stands on her blocks */
export const YARD = { x: 572, z: 833, yaw: Math.PI / 2, H: 3.6 };
export const PARTS = ['rudder', 'mast', 'sails'];
const L = SHIP.len / 2, H = YARD.H, C = { oak: 0x6e4c2f, oak2: 0x5c3f28, dark: 0x33261b, black: 0x0a0806, grey: 0x7d7466, grey2: 0x968c7b, fresh: 0xc99d62, fresh2: 0xb5884f, iron: 0x35332f, rope: 0x6b5a3e, sail: 0xe2d6ba, sail2: 0xcabd9f, tar: 0x17120d };
/* the holes, all on her south side: the lengths of her side that are open ([from, to] of thirty), and the part whose fitting closes each */
const HOLES = [{ by: 'sails', a: 7, b: 10 }, { by: 'mast', a: 14, b: 18 }, { by: 'rudder', a: 23, b: 27 }];
const LESS = { bilge: -1.2, mast: 1, gap: (i, s) => s < 0 && HOLES.some((h) => i >= h.a && i < h.b) };
const zOf = (i) => (-1 + 2 * i / 30) * L, yOf = (z, f) => lerp(keel(z / L), railY(z / L), f);
const at = (z, y, out = 0) => [-(wide(z, y) + out), y, z];
/* a dry stream of its own: she is broken in the same places every time */
const rolls = (seed) => { let s = seed; return (a = 0, b = 1) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return a + (b - a) * s / 4294967296; }; };

/* a squared timber from a to b, `w` half across */
function beam(m, a, b, w, h = w) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-d.z, 0, d.x).normalize(), v = new THREE.Vector3().crossVectors(u, d);
  const P = (p, i, j) => [p[0] + u.x * w * i + v.x * h * j, p[1] + u.y * w * i + v.y * h * j, p[2] + u.z * w * i + v.z * h * j], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const [p, q] = [K[i], K[(i + 1) % 4]]; m.quad(P(a, ...q), P(a, ...p), P(b, ...p), P(b, ...q)); } m.quad(P(a, ...K[0]), P(a, ...K[1]), P(a, ...K[2]), P(a, ...K[3])); m.quad(P(b, ...K[3]), P(b, ...K[2]), P(b, ...K[1]), P(b, ...K[0]));
}
/* the planks of a length of her side: seven strakes, whole and new, or old and broken off with her ribs seen behind them and the dark of her hold */
const STRAKES = [[0.545, 0.62], [0.47, 0.545], [0.402, 0.47], [0.334, 0.402], [0.266, 0.334], [0.198, 0.266], [0.13, 0.198]];
function side(m, h, whole) {
  const R = rolls(h.a * 977 + 3), z0 = zOf(h.a), z1 = zOf(h.b), n = (h.b - h.a) * 2, mid = R(0.42, 0.58);
  const plank = (a, b, f0, f1, out, slant = 0) => { const k = Math.max(1, Math.round((b - a) / 0.5)); for (let i = 0; i < k; i++) { const p = lerp(a, b, i / k), q = lerp(a, b, (i + 1) / k), t = i === k - 1 ? slant : 0, u = i === 0 && slant < 0 ? -slant : 0; m.quad(at(q + Math.max(0, t), yOf(q, f0), out), at(p + u, yOf(p, f0), out), at(p, yOf(p, f1), out), at(q, yOf(q, f1), out)); } };
  STRAKES.forEach(([f0, f1], j) => {
    if (whole) { const cut = lerp(z0, z1, j % 2 ? 0.36 : 0.7); for (const [a, b] of [[z0, cut], [cut, z1]]) { m.ink(j % 3 ? C.fresh : C.fresh2, S.wood, 0.16); plank(a, b, f0 + 0.004, f1 - 0.004, 0.035); m.ink(C.dark, 0, 0); for (const z of [a + 0.12, b - 0.12]) for (const f of [0.3, 0.7]) { const y = yOf(z, lerp(f0, f1, f)), p = at(z, y, 0.045); m.box(p[0], p[1], p[2], 0.012, 0.02, 0.02); } } return; }
    const r = (j + 0.5) / STRAKES.length * 2 - 1, w = Math.sqrt(Math.max(0, 1 - r * r * 0.86)) * 0.5, a = lerp(z0, z1, sat(mid - w * R(0.72, 1.1))), b = lerp(z0, z1, sat(mid + w * R(0.72, 1.1)));
    m.ink(j < 2 ? C.oak2 : C.tar, S.wood, 0.2); if (a - z0 > 0.05) plank(z0, a, f0, f1, 0, R(0.05, 0.3)); if (z1 - b > 0.05) plank(b, z1, f0, f1, 0, -R(0.05, 0.3));
  });
  if (whole) return;
  m.ink(C.black, 0, 0); const top = 0.66, low = 0.1, inn = -1.15;
  for (let i = 0; i < n; i++) { const p = lerp(z0 - 0.3, z1 + 0.3, i / n), q = lerp(z0 - 0.3, z1 + 0.3, (i + 1) / n), I = (z, f) => at(z, yOf(z, f), inn), O = (z, f) => at(z, yOf(z, f), -0.03); m.quad(I(q, low), I(p, low), I(p, top), I(q, top)); m.quad(I(q, top), I(p, top), O(p, top), O(q, top)); m.quad(I(p, low), I(q, low), O(q, low), O(p, low)); }
  for (const z of [z0 - 0.3, z1 + 0.3]) m.quad(at(z, yOf(z, low), -0.03), at(z, yOf(z, low), inn), at(z, yOf(z, top), inn), at(z, yOf(z, top), -0.03));
  m.ink(C.grey, S.wood, 0.18); for (let z = z0 + 0.2; z < z1; z += 0.58) for (let i = 0; i < 5; i++) { const a = yOf(z, lerp(0.11, 0.65, i / 5)), b = yOf(z, lerp(0.11, 0.65, (i + 1) / 5)); beam(m, at(z, a, -0.13), at(z, b, -0.13), 0.075, 0.075); }
}
/* the rudder, about the foot of her sternpost: the blade behind it, its stock up to her stern's windows, and the irons it hangs by */
function rudder(m) {
  m.ink(C.fresh2, S.wood, 0.14).box(0, 0.15, 0.66, 0.095, 1.65, 0.3).box(0, -0.25, 1.24, 0.09, 1.3, 0.28).box(0, 1.2, 1.08, 0.085, 0.4, 0.12); m.ink(C.oak, S.wood).box(0, 0.6, 0.27, 0.13, 1.95, 0.13);
  m.ink(C.iron, 0, 0.05); for (const y of [-0.75, 0.35, 1.45]) m.box(0, y, 0.62, 0.105, 0.055, 0.5).box(0, y + 0.12, 0.13, 0.06, 0.1, 0.06);
}
/* the stump of her main mast, and the splinters of it */
function stump(m) { const z = SHIP.masts[1][0], y = SHIP.waist, R = rolls(9); m.ink(C.oak, S.wood).drum(0, y - 0.1, z, 0.31, 0.29, 1.35, 10, true); m.ink(C.fresh2, S.wood, 0.2); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = Math.cos(a) * 0.2, q = z + Math.sin(a) * 0.2, h = R(0.15, i < 4 ? 1 : 0.4), w = 0.085; m.tri([x - w, y + 1.2, q], [x + w, y + 1.2, q], [x * 0.8, y + 1.25 + h, q]).tri([x, y + 1.2, q - w], [x, y + 1.2, q + w], [x * 0.8, y + 1.25 + h, q]); } }

/* the yard: the blocks under her, the timbers that hold her up, the ways down to the water, the ramp up to her rail, and what lies about */
const RAMP = { x0: -11.6, x1: 1.1, x2: 3.5, z: -4.72, w: 0.78, top: 6.74 };
export const LIES = { rudder: [17.2, 9.6], mast: [-3, 12.4], sails: [-17.4, 4.6] };
/* the one post that is left when she is whole and named: a new timber wedged against her south side (x, and how far its foot is out from her) */
export const POST = { x: 4.7, out: 3.6 };
function ground(m, d) {
  const gone = afloat(), one = named();   /* what held her up goes with her, and all but one of her shores before that */
  const b = d.body, y = (x, z) => Land.heightAt(YARD.x + x, YARD.z + z);
  /* the ways: two long timbers from under her to the sea, on sleepers */
  m.ink(C.grey, S.wood, 0.15); for (const s of [-1, 1]) for (let x = 12; x < 50; x += 4) beam(m, [x, y(x, s * 1.3) + 0.2, s * 1.3], [x + 4.05, y(x + 4.05, s * 1.3) + 0.2, s * 1.3], 0.17, 0.13); m.ink(C.oak2, S.wood, 0.2); for (let x = 12.6; x < 50; x += 1.9) beam(m, [x, y(x, -2.1) + 0.03, -2.1], [x, y(x, 2.1) + 0.03, 2.1], 0.14, 0.1);
  if (!gone) for (let x = -8.6; x <= 12; x += 2.4) { const k = H + keel(x / L), g0 = y(x, 0) - 0.15; m.ink(C.grey, S.wood, 0.2); const n = Math.max(2, Math.round((k - g0) / 0.34)); for (let i = 0; i < n; i++) { const a = lerp(g0, k, i / n), c = lerp(g0, k, (i + 1) / n), w = i % 2; m.box(x, (a + c) / 2, 0, w ? 0.3 : 0.52, (c - a) / 2 - 0.008, w ? 0.8 : 0.5, 0, 0.8); } b.box(x, 0, 0.45, 0.7, 0, g0, k); }
  /* the shores: long on her south side, and short under the ramp's end on the other */
  if (gone || one) shed(m, y);
  if (!gone && !one) for (const [x, s] of [[-9.6, 1], [-3.2, 1], [4.7, 1], [12.4, 1], [5.6, -1], [11.6, -1]]) for (const e of [-0.3, 0.3]) { const w = wide(x, 1.35), z = s * (w + 3.6), q = y(x + e * 2, z); m.ink(C.grey2, S.wood, 0.16); beam(m, [x + e * 2, q - 0.1, z], [x + e, H + 1.35, s * (w + 0.02)], 0.11); if (e > 0) { m.ink(C.oak2, S.wood, 0.2); beam(m, [x - 1, q + 0.06, z + s * 0.12], [x + 1, q + 0.06, z + s * 0.12], 0.2, 0.09); } b.circle(x + e * 1.8, s * (w + 3.1), 0.2, q - 0.5, q + 1.5); b.circle(x + e * 1.7, s * (w + 2.4), 0.2, q + 0.6, q + 2.3); }
  if (!gone) ramp(m, b, y);
  bench(m, b, y);
}
/* the shores that have been taken down, laid by; and the ramp's planks with them once there is nothing to go up to */
function shed(m, y) { for (let i = 0; i < 6; i++) { const x = -15.4 + (i % 3) * 0.36, k = Math.floor(i / 3), f = y(x, 14) + 0.13 + k * 0.22; m.ink(C.grey2, S.wood, 0.18); beam(m, [x + k * 0.15, f, 11.6], [x + k * 0.15, f, 16.4 - i * 0.2], 0.11); } }
function ramp(m, b, y) {
  /* the ramp: planks with a slat to each step, on trestles; and the landing at her rail */
  const { x0, x1, x2, z, w, top } = RAMP, foot = y(x0, z), up = (x) => lerp(foot + 0.03, top, sat((x - x0) / (x1 - x0))), n = 26; m.ink(C.grey2, S.wood, 0.2);
  for (const k of [-0.52, 0, 0.52]) for (let i = 0; i < 4; i++) { const a = lerp(x0, x1, i / 4), c = lerp(x0, x1, (i + 1) / 4); beam(m, [a, up(a) - 0.05, z + k], [c, up(c) - 0.05, z + k], 0.25, 0.04); } m.ink(C.oak, S.wood, 0.2); for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n); m.box(x, up(x) + 0.005, z, 0.045, 0.022, w); }
  m.ink(C.grey2, S.wood, 0.2); for (let i = 0; i < 8; i++) m.box(lerp(x1, x2, (i + 0.5) / 8), top - 0.05, z, (x2 - x1) / 16 - 0.01, 0.05, w); 
  b.floor((x0 + x1) / 2, z, (x1 - x0) / 2, w, 0, (lx) => up((x0 + x1) / 2 + lx)); b.floor((x1 + x2) / 2, z, (x2 - x1) / 2, w + 0.12, 0, top);
  const rail = (a, c) => { m.ink(C.grey, S.wood, 0.15); beam(m, [a[0], a[1] + 0.95, a[2]], [c[0], c[1] + 0.95, c[2]], 0.05, 0.04); beam(m, [a[0], a[1] + 0.5, a[2]], [c[0], c[1] + 0.5, c[2]], 0.035, 0.03); };
  for (let i = 0; i <= 5; i++) { const x = i === 5 ? x2 - 0.1 : lerp(x0 + 1.4, x1, i / 4), h = i === 5 ? top : up(x); for (const e of [-1, 1]) { const q = z + e * (w - 0.06), f = y(x, q) - 0.1; m.ink(C.grey, S.wood, 0.18); beam(m, [x, f, q + (h > 2.5 ? e * 0.12 : 0)], [x, h + (e < 0 ? 1 : -0.08), q], 0.075); if (h - f > 1.2) b.circle(x, q, 0.1, f, h - 0.1); } if (h > 2.4) { const f = y(x, z); m.ink(C.oak2, S.wood, 0.15); beam(m, [x + 0.05, f + 0.3, z - w], [x + 0.05, h - 0.3, z + w], 0.04, 0.07); beam(m, [x - 0.05, f + 0.3, z + w], [x - 0.05, h - 0.3, z - w], 0.04, 0.07); } }
  rail([x0 + 1.4, up(x0 + 1.4), z - w + 0.06], [x1, top, z - w + 0.06]); rail([x1, top, z - w + 0.06], [x2 - 0.1, top, z - w + 0.06]); for (let i = 0; i < 6; i++) { const a = lerp(x0 + 1.4, x1, i / 6), c = lerp(x0 + 1.4, x1, (i + 1) / 6); b.box((a + c) / 2, z - w + 0.02, (c - a) / 2, 0.05, 0, up(a), up(a) + 1).soft = true; } b.box((x1 + x2) / 2, z - w - 0.02, (x2 - x1) / 2, 0.05, 0, top - 0.3, top + 1).soft = true;
  b.box(x2 + 0.02, z, 0.05, w, 0, top - 0.3, top + 1).soft = true; rail([x2 - 0.05, top, z - w + 0.06], [x2 - 0.05, top, z + w]);
  /* under its low end nobody goes: solid to where one can stand up */
  for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), h = up(a) - 0.12; if (h - y(a, z) < 2.1 && h - y(a, z) > 0.25) b.box((a + c) / 2, z, (c - a) / 2 + 0.01, w - 0.05, 0, y(a, z) - 0.5, h); }
}
function bench(m, b, y) {
  /* a roof on posts, open on every side, with the bench under it; timber stacked to season; a pot of tar; sawn ends; a grindstone; a boat nobody finished */
  const X = -22, Z = -9; m.ink(C.grey, S.wood, 0.14); const R0 = y(X, Z) + 3.1; for (const ax of [-3.1, 0, 3.1]) for (const az of [-2.1, 2.1]) { const f = y(X + ax, Z + az); beam(m, [X + ax, f - 0.2, Z + az], [X + ax, R0, Z + az], 0.11); b.circle(X + ax, Z + az, 0.15, f - 1, R0); } for (const az of [-2.1, 2.1]) beam(m, [X - 3.4, R0, Z + az], [X + 3.4, R0, Z + az], 0.1); m.ink(0x8a8072, S.wood, 0.2).roof(X, R0 + 0.1, Z, 3.9, 2.9, 1.7, 0, C.grey, 0.12); b.box(X, Z, 3.6, 2.6, 0, R0, R0 + 0.9);
  { const f = y(X, Z); m.ink(C.oak, S.wood, 0.15).box(X - 0.6, f + 0.84, Z + 0.9, 1.8, 0.06, 0.42).box(X - 2.1, f + 0.4, Z + 0.9, 0.08, 0.42, 0.34).box(X + 0.9, f + 0.4, Z + 0.9, 0.08, 0.42, 0.34); m.ink(C.fresh, S.wood, 0.1).box(X - 0.9, f + 0.95, Z + 0.95, 0.9, 0.05, 0.11, 0.12); m.ink(C.iron).box(X + 0.5, f + 0.95, Z + 0.8, 0.16, 0.04, 0.05, 0.6); b.box(X - 0.6, Z + 0.9, 1.8, 0.42, 0, f - 0.3, f + 0.9); b.floor(X - 0.6, Z + 0.9, 1.8, 0.42, 0, f + 0.9); }
  const stack = (x, q, yaw, l, k, ink) => { const f = y(x, q), c = Math.cos(yaw), s = Math.sin(yaw); for (let j = 0; j < k; j++) { m.ink(ink, S.wood, 0.2); for (let i = -2; i <= 2; i++) { const o = i * 0.3 + (j % 2) * 0.05; m.box(x + o * s, f + 0.24 + j * 0.2, q + o * c, l - ((i * 7 + j * 3) & 3) * 0.12, 0.07, 0.135, yaw); } m.ink(C.oak2, S.wood); for (const e of [-0.7, 0.7]) m.box(x + e * l * c, f + 0.13 + j * 0.2, q - e * l * s, 0.06, 0.05, 0.75, yaw); } b.box(x, q, l, 0.75, yaw, f - 0.5, f + 0.12 + k * 0.2); b.floor(x, q, l, 0.75, yaw, f + 0.12 + k * 0.2); };
  stack(-14.4, -11.4, 0.06, 2.6, 5, C.fresh); stack(-10, 9, 0.25, 2.2, 2, C.fresh2); stack(-26.5, 0.4, 1.4, 2.4, 3, C.grey2);
  { const x = 6.6, q = 9.8, f = y(x, q); m.ink(C.iron, 0, 0.1).drum(x, f + 0.32, q, 0.36, 0.42, 0.5, 10, true, 0.8, true); m.ink(C.black, 0, 0).drum(x, f + 0.79, q, 0.36, 0.36, 0.035, 10); for (let i = 0; i < 3; i++) { const a = i * 2.09; m.ink(C.iron); beam(m, [x + Math.cos(a) * 0.46, f - 0.05, q + Math.sin(a) * 0.46], [x + Math.cos(a) * 0.34, f + 0.42, q + Math.sin(a) * 0.34], 0.03); m.ink(C.oak2, S.wood); beam(m, [x + Math.cos(a + 1) * 0.5, f + 0.05, q + Math.sin(a + 1) * 0.5], [x, f + 0.18, q], 0.06); } b.circle(x, q, 0.45, f - 0.5, f + 0.85); }
  for (const [x, q, k] of [[8.1, 10.5, 1], [8.7, 9.7, 0.9], [-19.2, -5.6, 1]]) { const f = y(x, q) - 0.05; m.ink(C.oak, S.wood).drum(x, f, q, 0.3 * k, 0.37 * k, 0.48 * k, 10, false).drum(x, f + 0.48 * k, q, 0.37 * k, 0.3 * k, 0.48 * k, 10); m.ink(C.iron).drum(x, f + 0.2 * k, q, 0.36 * k, 0.375 * k, 0.05, 10, false).drum(x, f + 0.7 * k, q, 0.375 * k, 0.36 * k, 0.05, 10, false); b.circle(x, q, 0.37 * k, f - 0.5, f + 0.95 * k); b.floor(x, q, 0.25 * k, 0.25 * k, 0, f + 0.96 * k); }
}
/* the parts as they lie on the sand, each a mesh of its own beside what is solid of it while it lies there */
const TRESTLE = (m, x, y, z, h, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, k, o) => [x + a * c + o * s, y + k, z - a * s + o * c]; m.ink(C.grey, S.wood, 0.16); beam(m, P(-0.75, h - 0.07, 0), P(0.75, h - 0.07, 0), 0.08); for (const a of [-0.6, 0.6]) for (const o of [-0.35, 0.35]) beam(m, P(a, -0.08, o), P(a, h - 0.1, 0), 0.05); };
function lying(id, d) {
  const m = new Mesher(39020 + id.length), [x, z] = LIES[id], y = Land.heightAt(YARD.x + x, YARD.z + z), b = d.body, own = [];
  if (id === 'rudder') { for (const e of [-0.9, 0.9]) TRESTLE(m, x + e, y, z, 0.8, Math.PI / 2); m.m.makeRotationFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)).setPosition(x - 0.4, y + 0.9, z - 0.65); rudder(m); m.at(0, 0, 0); own.push([x, z, 1.75, 0.75, y + 0.98]); }
  if (id === 'mast') {
    const h = 11.4; for (const e of [-8, -1.5, 5]) { const f = Land.heightAt(YARD.x + x + e, YARD.z + z); m.ink(C.grey, S.wood, 0.16).box(x + e, f + 0.2, z, 0.16, 0.24, 1.1).box(x + e, f + 0.5, z - 0.5, 0.14, 0.1, 0.12).box(x + e, f + 0.5, z + 0.5, 0.14, 0.1, 0.12); }
    m.m.makeRotationFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)).setPosition(x - h, y + 0.76, z); m.ink(C.fresh, S.wood, 0.08).drum(0, 0, 0, 0.31, 0.2, 14.2, 12, true, 1, true).drum(0, 14.2, 0, 0.17, 0.09, 8.6, 8); m.ink(C.iron, 0).drum(0, 0.6, 0, 0.32, 0.32, 0.1, 12, false).drum(0, 7, 0, 0.27, 0.27, 0.1, 12, false).drum(0, 13.6, 0, 0.22, 0.22, 0.4, 12, false); m.ink(C.fresh2, S.wood).drum(0, 1.2, 0.72, 0.1, 0.13, 5.6, 8, true, 1, true).drum(0, 6.8, 0.72, 0.13, 0.08, 5.6, 8); m.at(0, 0, 0);
    own.push([x, z, h, 0.34, y + 1.06]);
  }
  if (id === 'sails') { const R = rolls(77); m.ink(C.grey, S.wood, 0.2); for (let i = -2; i <= 2; i++) m.box(x + i * 0.62, y + 0.1, z, 0.27, 0.05, 1.05); for (let j = 0; j < 6; j++) { const w = 1.45 - j * 0.07, q = 0.95 - j * 0.05, o = R(-0.08, 0.08), f = y + 0.16 + j * 0.15; m.ink(j % 2 ? C.sail2 : C.sail, S.cloth, 0.05).box(x + o, f + 0.07, z - o, w, 0.07, q, R(-0.05, 0.05)); } m.ink(C.rope, 0, 0.1); for (const e of [-0.7, 0.7]) { beam(m, [x + e, y + 0.14, z + 1], [x + e, y + 1.12, z + 0.72], 0.03); beam(m, [x + e, y + 1.12, z + 0.72], [x + e, y + 1.12, z - 0.72], 0.03); beam(m, [x + e, y + 1.12, z - 0.72], [x + e, y + 0.14, z - 1], 0.03); } own.push([x, z, 1.5, 1, y + 1.07]); }
  for (const [px, pz, hx, hz, top] of own) { b.box(px, pz, hx, hz, 0, top - 1.6, top); b.floor(px, pz, hx, hz, 0, top); }
  return m.mesh('ship:broken:' + id);
}

/* what stands: made when the flag is first seen, made again when a part goes in, and put away with the flag */
const Y = { root: null, ship: null, deck: null, key: '', spots: false };
export const Yard = Y;
const has = (id) => flag('yard:' + id), lies = (id) => !has(id) && (loose(id) || !!flag('yard')), keyOf = () => PARTS.map((id) => (has(id) ? 2 : lies(id) ? 1 : 0)).join('') + (named() ? 'n' : '') + (afloat() ? 'a' : '');
export const drop = () => { if (!Y.root) return; Y.deck.lift(); if (Y.ship) { Y.ship.deck.lift(); Name.off(Y.ship.root); } Y.root.parent.remove(Y.root); Y.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const q of Y.mats) q.dispose(); Y.root = Y.ship = Y.deck = null; Y.key = ''; };
function raise() {
  drop(); const n = PARTS.filter(has).length, root = Y.root = new THREE.Group(); root.name = 'ship:broken'; Y.key = keyOf();
  if (!afloat()) lift(n, root); else Y.mats = [];
  const deck = Y.deck = new Deck('ship_yard', 'coast', { out: () => 99, reach: 60, low: 0 }), m = new Mesher(39022); ground(m, deck); root.add(m.mesh('ship:broken:yard')); for (const id of PARTS) if (lies(id)) root.add(lying(id, deck));
  if (!afloat() && named()) root.add(Y.post = post(deck)); else Y.post = null;
  deck.set(YARD.x, 0, YARD.z, 0, 0, 0, true); deck.lay(); root.position.set(YARD.x, 0, YARD.z); G.scene.add(root); root.updateMatrixWorld(true);
  if (n === 3 && Y.done === false) G.emit('note', 'She is whole. She wants a name, and a push.'); Y.done = n === 3;
}
/* the last post, by itself, for it is knocked away */
function post(d) {
  const m = new Mesher(39023), { x, out } = POST, w = wide(x, 1.35), z = w + out, q = Land.heightAt(YARD.x + x, YARD.z + z), b = d.body; for (const e of [-0.02, 0.02]) { m.ink(C.fresh, S.wood, 0.12); beam(m, [x + e * 3, q - 0.12, z], [x + e, H + 1.35, w + 0.02], 0.15); }
  m.ink(C.fresh2, S.wood, 0.14); beam(m, [x - 0.8, q + 0.08, z + 0.2], [x + 0.8, q + 0.08, z + 0.2], 0.2, 0.12); m.ink(0xd8d0bc, S.plain, 0.03); beam(m, [x, q + 1.02, z - 0.72], [x, q + 1.24, z - 0.85], 0.158); /* (a band of white paint, where it is to be struck) */
  Y.postSolid = [b.circle(x, z - 0.35, 0.24, q - 0.5, q + 1.2), b.circle(x, z - 1.1, 0.24, q + 0.6, q + 2.3)]; return m.mesh('ship:broken:post');
}
/* the ship herself on her blocks, with `n` of her three parts in */
function lift(n, root) {
  const ship = Y.ship = buildShip('coast', null, { ...LESS, mast: has('mast') ? -1 : 1 }), own = new Mesher(3902); ship.deck.id = 'ship_broken';
  /* her own things, in her own space: the sides, the rudder's post and irons, the rudder or none, the stump or the mast */
  for (const h of HOLES) if (!has(h.by)) side(own, h, false); own.ink(C.oak2, S.wood).box(0, 0.45, L + 0.1, 0.13, 1.6, 0.09); own.ink(C.iron); for (const y of [-0.6, 0.5, 1.6]) own.box(0, y, L + 0.2, 0.075, 0.04, 0.09); if (!has('mast')) stump(own);
  const fresh = new Mesher(39021); for (const h of HOLES) if (has(h.by)) side(fresh, h, true); if (has('rudder')) { fresh.at(0, 0, L + 0.14); rudder(fresh); fresh.at(0, 0, 0); }
  const oldM = own.mesh('ship:broken:own'), newM = fresh.mesh('ship:broken:new'); oldM.material = newM.material = ship.mat; ship.root.add(oldM, newM);
  /* the colour gone out of her, a third less with each part; her windows dark until she is whole */
  const dull = (mesh, k) => { const c = mesh.geometry.attributes.color, s = mesh.geometry.attributes.aSurf; if (k <= 0) return; for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i), v = 0.04 + Math.min(0.42, (0.3 * r + 0.55 * g + 0.15 * b) * 1.15); c.setXYZ(i, lerp(r, v * 1.1, k), lerp(g, v, k), lerp(b, v * 0.86, k)); const q = Math.round(s.getX(i)); if (q === S.window) { c.setXYZ(i, 0.012, 0.014, 0.015); s.setX(i, 0); } else if (q === S.gilt && k > 0.4) s.setX(i, S.wood); } };
  const k = [0.92, 0.6, 0.32, 0][n]; dull(ship.hull, k); dull(ship.wheel, k); dull(oldM, k * 0.6);
  /* of her canvas: the yards of the masts that stand; the sails when they are aboard, hung out to air; her pennant when nothing is wanting */
  const sails = ship.sails, idx = sails.g.index.array, take = [], cell = 6 * 5 * 6, on = (q) => q.mast === 0 || has('mast'); YARDS.forEach((q, y) => { if (on(q) && has('sails')) for (let i = 0; i < cell; i++) take.push(idx[y * cell + i]); });
  YARDS.forEach((q, y) => { if (on(q)) for (let i = 0; i < 24; i++) take.push(idx[YARDS.length * cell + y * 24 + i]); }); if (has('sails')) { const o = YARDS.length * (cell + 24), end = n === 3 ? idx.length : o + 24; for (let i = o; i < end; i++) take.push(idx[i]); } sails.g.setIndex(take);
  for (let i = 0; i < 40; i++) sails.update(0.1, 0, has('sails') ? 2 : 0, 0.22, 0, 0, -1); dull(sails.mesh, has('sails') ? k * 0.25 : k);
  ship.root.position.set(0, H, 0); ship.root.rotation.y = YARD.yaw; ship.root.updateMatrix(); ship.deck.set(YARD.x, H, YARD.z, YARD.yaw, 0, 0, true); ship.deck.lay();
  root.add(ship.root); Name.on(ship.root); Y.mats = [ship.mat, sails.mesh.material];
}
const SAY = { rudder: 'Hang the rudder', mast: 'Raise the mast', sails: 'Bend on the sails' }, R = { rudder: 2.6, mast: 3, sails: 2.6 };
function spots() {
  Y.spots = true;
  for (const id of PARTS) { const [x, z] = LIES[id]; addSpot({ id: 'yard:' + id, zone: 'coast', x: YARD.x + x, z: YARD.z + z, r: R[id], label: SAY[id], when: () => Y.root && lies(id) && mayFit(id) && !busy.on, act: (s, { after, fadeTo }) => putIn(id, after, fadeTo) }); }
  /* and when Gervase has done talking of one, he puts it in (game/one-tag.js) */
  G.on('yard:fit', (id) => { if (Y.root && lies(id) && !busy.on) putIn(id, after, fadeTo); });
}
const busy = { on: false };
function putIn(id, after, fadeTo) { busy.on = true; say('wk_knock', G.player.pos); fadeTo(1, 0.45); after(0.35, () => say('wk_knock', G.player.pos)); after(0.6, () => { if (flag('yard')) setFlag('yard:' + id); else fit(id); if (Y.root) raise(); if (G.tagfolk) G.tagfolk.settle(); say('ship_canvas', G.player.pos); fadeTo(0, 0.7); busy.on = false; }); }
/* asked every frame on the Coast */
export function yard() {
  if (!St.w || !G.started) { if (Y.root) drop(); return; } if (Y.launch) return;   /* she is on her way down: coast-launch.js has her */
  if (!Y.root || !Y.root.parent || Y.key !== keyOf()) { if (!Y.spots) spots(); if (!Y.root) Y.done = PARTS.every(has); raise(); }
  Y.root.visible = true;
}
