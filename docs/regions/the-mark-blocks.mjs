/* The Mark on paper: what stands on its first region, as plain blocks for a picture (Session 3970). NOT THE GAME: nothing in
   src/ reads this. `the-mark-draw.mjs` puts it in the game's renderer. Along the one line of the-mark-land.mjs a thing's own
   x is metres in from the mouth and its own z is metres north of the line. */
/* global THREE */
import * as L from './the-mark-land.mjs';
import { ship } from './the-sea-blocks.mjs';
import { buildGiant, hang, Frame } from '../../src/actors/colossus-body.js';
import { fbm, lerp, smooth, rng } from '../../src/core/util.js';
const P = Math.PI, C = { log: 0x3a2a20, log2: 0x4a372a, shingle: 0x2b2c30, shingle2: 0x35343a, stone: 0x54565a, dark: 0x3b3d42, black: 0x25272b, snow: 0xdfe7f0, plank: 0x6d5a45, rope: 0x8a7a5e, iron: 0x2a2b2e, red: 0x7e2a20, bone: 0xd8d0bc, hide: 0x7a5c40, gate: 0x7c7f88, gate2: 0x9a9ea8, fire: 0xffa040 };
const local = (m, s, y, w, yaw = 0) => { const p = L.on(s, w); return m.at(p[0], y, p[1], L.YAW + yaw); };

/* a timber hall: a stone foot, tarred logs, a steep roof that sheds snow and keeps some, gable ends with crossed finials.
   Its own x is its length; the lit end looks along +z */
function hall(m, r, hl, hw, h, { snow = true, lit = 1, foot = 1.6 } = {}) {
  const t = r() < 0.5, rise = hw * 1.5; m.ink(C.stone, 15).box(0, foot / 2 - 1, 0, hl + 0.3, foot / 2 + 1, hw + 0.3);
  m.ink(t ? C.log : C.log2, 4, 0.06).box(0, foot + h / 2, 0, hl, h / 2, hw);
  m.ink(t ? C.shingle : C.shingle2, 0, 0.08).roof(0, foot + h, 0, hl + 0.9, hw + 1.1, rise, 0, t ? C.log : C.log2);
  if (snow) { m.ink(C.snow, 0, 0.03); for (const f of [-1, 1]) { const y0 = foot + h, a = 0.42, z0 = f * (hw + 1.1) * (1 - a), z1 = f * 0.02, y = (q) => y0 + rise * q + 0.32, A = [-hl - 0.9, y(a), z0], B = [hl + 0.9, y(a), z0], D = [hl + 0.9, y(1), z1], E = [-hl - 0.9, y(1), z1]; f > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } }
  for (const e of [-1, 1]) for (const f of [-1, 1]) { m.ink(C.log2, 4); const x = e * (hl + 1), y0 = foot + h + rise; m.quad([x, y0 - 0.6, 0], [x, y0 - 0.2, 0.3 * f], [x, y0 + 2.4, 1.5 * f], [x, y0 + 2.1, 1.1 * f]); m.quad([x, y0 - 0.2, 0.3 * f], [x, y0 - 0.6, 0], [x, y0 + 2.1, 1.1 * f], [x, y0 + 2.4, 1.5 * f]); }
  if (lit) { const n = Math.max(2, Math.round(hl / 1.7)); for (const f of [-1, 1]) for (let i = 0; i < n; i++) if (r() < 0.72) { m.ink(C.fire, 5, 0.1).box(-hl + ((i + 0.5) * 2 * hl) / n, foot + h * 0.55, f * (hw + 0.07), 0.45, 0.62, 0.08); } }
  if (r() < 0.6) m.ink(C.stone, 15).box(hl * 0.4, foot + h + rise * 0.8, hw * 0.25, 0.7, rise * 0.5, 0.7);
}
/* a walk of planks along the wall, held up on struts from the rock; its own x along the wall, the rock at -side */
function gallery(m, x0, x1, y, z, side, wide = 3.2) {
  m.ink(C.plank, 4, 0.1).box((x0 + x1) / 2, y - 0.15, z, (x1 - x0) / 2, 0.15, wide / 2); for (let x = x0 + 1; x < x1; x += 3.6) { m.ink(C.log2, 4).box(x, y + 0.6, z + side * (wide / 2 - 0.1), 0.09, 0.6, 0.09); const a = [x, y - 0.2, z + side * wide * 0.45], b = [x, y - 4.4, z - side * wide * 0.7]; for (const q of [0.14, -0.14]) m.quad([a[0] + q, a[1], a[2]], [a[0] - q, a[1], a[2]], [b[0] - q, b[1], b[2]], [b[0] + q, b[1], b[2]]); }
  m.ink(C.rope, 4).box((x0 + x1) / 2, y + 1.15, z + side * (wide / 2 - 0.1), (x1 - x0) / 2, 0.05, 0.05);
}
/* a rope bridge over the water, wall to wall, sagging */
function hung(m, x, y, a, b, sag = 4, wide = 1.3) { const n = 22, pt = (i) => { const t = i / n; return [lerp(a, b, t), y - sag * Math.sin(t * P)]; }; for (let i = 0; i < n; i++) { const p = pt(i), q = pt(i + 1); m.ink(C.plank, 4, 0.14); m.quad([x - wide, p[1], p[0]], [x + wide, p[1], p[0]], [x + wide, q[1], q[0]], [x - wide, q[1], q[0]]); m.quad([x + wide, p[1] - 0.12, p[0]], [x - wide, p[1] - 0.12, p[0]], [x - wide, q[1] - 0.12, q[0]], [x + wide, q[1] - 0.12, q[0]]); m.ink(C.rope, 4); for (const s of [-1, 1]) { const u = 1.25, X = x + s * wide; m.box(X, (p[1] + q[1]) / 2 + u, (p[0] + q[0]) / 2, 0.06, 0.07, Math.abs(q[0] - p[0]) / 2 + 0.1); if (i % 2) m.box(X, p[1] + u / 2, p[0], 0.04, u / 2, 0.04); } } }
function fire(m, x, y, z, k = 1) { m.ink(C.iron, 0).drum(x, y, z, 0.5 * k, 1.1 * k, 1.1 * k, 8); m.ink(0xff8a2a, 9, 0.05).drum(x, y + 0.9 * k, z, 0.95 * k, 0, 2.2 * k, 7, false); }
/* a keep of the captains': squat, stone, no tower taller than it is wide */
function keep(m, r, x, y, z, hx, h, hz) { m.ink(C.dark, 15, 0.05).box(x, y + h / 2 - 3, z, hx, h / 2 + 3, hz); m.ink(C.stone, 15).box(x, y + h, z, hx + 0.8, 0.8, hz + 0.8); for (let i = -hx; i <= hx; i += 3) for (const f of [-1, 1]) m.box(x + i, y + h + 1.6, z + f * hz, 0.9, 1, 0.7); for (let i = -hz; i <= hz; i += 3) for (const f of [-1, 1]) m.box(x + f * hx, y + h + 1.6, z + i, 0.7, 1, 0.9); for (let i = -hx + 3; i < hx; i += 5) for (const f of [-1, 1]) if (r() < 0.8) { m.ink(C.fire, 5).box(x + i, y + h * 0.6, z + f * (hz + 0.06), 0.5, 1.2, 0.08); } }

/* ---------------- Caer Slige: terraces up the cliff, and one street from the ships to the keep ---------------- */
const RIVER = 0xbfdcec, cone = (m, x, y, z, r0, h, hex) => m.ink(hex, 0, 0.05).drum(x, y, z, r0, 0, h, 9);
/* a round tower with a tall roof, and light in it */
function tower(m, r, x, y, z, R, h, foot = 10) { m.ink(C.dark, 15, 0.05).drum(x, y - foot, z, R * 1.08, R, h + foot, 10); m.ink(C.stone, 15).drum(x, y + h, z, R + 0.9, R + 0.9, 2, 10); cone(m, x, y + h + 2, z, R + 1.3, R * 3.1, C.shingle); m.ink(C.snow, 0, 0.02).drum(x, y + h + 2 + R * 1.4, z, (R + 1.3) * 0.58, 0, R * 1.75, 9); for (let i = 0; i < 10; i++) { const a = r() * P * 2; m.ink(C.fire, 5).box(x + Math.cos(a) * R, y + r.range(3, h - 2), z + Math.sin(a) * R, 0.55, 1, 0.55); } }
/* a great fire under a roof of its own on four posts: where the street stops to get warm */
export const FIRES = [2, 3, 4, 5, 6];
function hearth(m, x, y, z) { m.ink(C.stone, 15).drum(x, y, z, 4.6, 4.2, 1.1, 12); m.ink(0xff8a2a, 9, 0.05).drum(x, y + 1, z, 2.9, 0, 5.2, 8, false); m.ink(0xffc060, 9, 0.05).drum(x + 0.8, y + 1, z - 0.5, 1.5, 0, 3.4, 6, false); for (const a of [-1, 1]) for (const b of [-1, 1]) m.ink(C.log2, 4).box(x + a * 5.6, y + 4.6, z + b * 5.6, 0.45, 4.6, 0.45); m.ink(C.shingle, 0, 0.06).roof(x, y + 9.2, z, 7, 7, 4.4, 0, C.log); m.ink(C.snow, 0, 0.02).box(x, y + 13.3, z, 7, 0.2, 0.7); }
function city(m) {
  const r = rng('slige'), K = L.CITY, X = K.street, y7 = L.level(6); let halls = 0; const mid = (s, w, a = 0) => { const p = L.on(s, w); return m.at(p[0], 0, p[1], L.YAW + a); };
  const gone = (k, s, half = 0) => (k < 2 && s > K.harbour[0] - 6 - half && s < K.harbour[1] + 6 + half) || Math.abs(s - K.ravine) < 15 + half || (s > X - 30 - half && s < K.river + 9 + half);
  for (let k = 0; k < K.n; k++) {
    const y = L.level(k), w = L.front(k);
    /* the wall the terrace stands on, and its parapet */
    for (let s = K.s0; s < K.s1; s += 10) { const a = s + 5; if ((k < 2 && a > K.harbour[0] - 4 && a < K.harbour[1] + 4) || Math.abs(a - K.ravine) < 13 || (k === 2 && a > K.harbour[0] && a < K.harbour[1])) continue; const cut = k > 2 && a > X - 9 && a < K.river + 8; mid(a, w); const d = r() < 0.5 ? C.stone : 0x5d5f62; m.ink(d, 15, 0.06).box(0, y - 8.4, 0, 5.05, 8.4, 1.6); if (!cut) { m.ink(C.gate, 15, 0.06).box(0, y + 0.55, -0.7, 5.05, 0.6, 0.5); m.ink(C.snow, 0, 0.02).box(0, y + 1.22, -0.7, 5.05, 0.1, 0.56); if (r() < 0.4) m.ink(C.dark, 15).box(r.range(-3, 3), y - 9, -2, 1.3, 9, 1.6); } }
    if (k > 1) { mid(X - 24, w); m.ink(r() < 0.5 ? C.red : C.black, 6).box(0, y - 6, -1.9, 2, 5, 0.12); mid(X + 38, w); m.ink(C.red, 6).box(0, y - 6, -1.9, 2, 5, 0.12); }
    for (let s = K.s0 + 5; s < K.s1; s += 10) { if (gone(k, s, -4)) continue; mid(s, w - K.deep / 2); m.ink(r() < 0.45 ? 0xaeb6bf : C.snow, 0, 0.05).box(0, y - 0.1, 0, 5.05, 0.22, K.deep / 2 - 0.6); }
    /* its houses: a stone foot, timber over it, a steep roof, most with their gable to the water */
    for (let s = K.s0 + 8 + r() * 8; s < K.s1 - 8;) { const end = r() < 0.66, hl = r.range(5.6, 8.2), hw = r.range(4, 5.3), run = end ? hw : hl; const c = s + run; s = c + run + (r() < 0.2 ? r.range(5, 11) : r.range(0.8, 2.6)); if (gone(k, c, run)) continue; const p = L.on(c, w - K.deep + 1.6 + (end ? hl : hw)); m.at(p[0], y, p[1], L.YAW + (end ? P / 2 : 0)); hall(m, r, hl, hw, r.range(3.6, 6.4), { foot: r.range(2.4, 4.6) }); halls++; }
    if (k < 6) for (let i = 0; i < 9; i++) { const s = r.range(K.s0 + 12, K.s1 - 12); if (gone(k, s, 6)) continue; const p = L.on(s, w - 4.4); m.at(p[0], y, p[1], L.YAW); if (r() < 0.5) hall(m, r, r.range(3.4, 4.6), 2.7, 2.6, { foot: 0.6 }); else fire(m, 0, 0, 0, 0.8); }
  }
  for (const [s, k, R, h] of [[K.s0 + 4, 0, 6, 26], [K.s0 + 6, 3, 5.4, 22], [214, 2, 4.4, 20], [K.harbour[0] - 8, 2, 5.4, 27], [K.harbour[1] + 8, 2, 5.4, 27], [K.s1 - 4, 1, 6, 28], [K.s1 - 6, 4, 5, 24], [414, 4, 4.4, 22], [150, 5, 5, 26]]) { mid(s, L.front(k) - 3); tower(m, r, 0, L.level(k), 0, R, h, 18); }
  /* the harbour: three arches a ship goes in under, a deck of stone over them, quays at the back */
  { const w0 = -90; mid(310, w0, -P / 2); for (const x of [0, 27, 54]) for (const q of [-32, 0, 32]) { const t = L.on(310 - q, w0); m.at(t[0], 0, t[1], L.YAW - P / 2); arch(m, x, x ? 5 : 7, 26, 33, 16.05, 38, x ? C.dark : C.stone); m.ink(C.stone, 15).box(x + 3, -8, 16, 3.4, 9, 3.2); if (!x) { m.ink(0xffb35a, 9, 0); for (let i = 1; i < 12; i++) { const a = P * i / 12; m.box(-0.15, 33 - 13 * 1.25 + Math.sin(a) * 14.6 * 1.25, Math.cos(a) * 14.6, 0.15, 0.5, 0.35); } } } mid(310, w0); m.ink(C.gate, 15, 0.05).box(0, 37.2, 30, 48.6, 0.9, 32); m.ink(C.stone, 15).box(0, 39, -1.4, 48.6, 1.1, 0.6); m.ink(C.snow, 0, 0.02).box(0, 40.2, -1.4, 48.6, 0.1, 0.66);
    mid(310, -K.back + 6); m.ink(C.stone, 15).box(0, 1, 0, 48, 1.6, 8); m.ink(C.dark, 15).box(0, 18, 8, 48, 19, 1.4); for (const x of [-38, -14, 24, 40]) fire(m, x, 2.6, 4, 1.5); for (const x of [-32, 0, 32]) { m.ink(C.plank, 4).box(x + 15, 2, -22, 1.6, 0.25, 16); } }
  /* the street: from the quay, up through the deck, and straight on to the top; at every terrace it stops at a fire */
  const steps = (s, w0, w1, y0, y1, half, n = 34) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; mid(s, lerp(w0, w1, t)); m.ink(i % 2 ? C.gate : C.stone, 0, 0.04).box(0, lerp(y0, y1, t) - 4, 0, half, 4 + (y1 - y0) / n / 2, Math.abs(w1 - w0) / n / 2 + 0.03); } };
  steps(X, -143, -L.CITY.back + 3, 2.6, 8, 8, 8); steps(X - 15, -146, -146.1, 8, 8, 8, 1);
  for (let k = 2; k < 6; k++) { const y = L.level(k), a = L.front(k) - 11, b = L.front(k + 1) - 0.5; steps(X, a, b, y, y + K.rise, 8.4); for (const q of [-9.4, 9.4]) for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; mid(X + q, lerp(a, b, t)); m.ink(C.stone, 15).box(0, lerp(y, y + K.rise, t) - 3, 0, 1, 5.6, (a - b) / 12 + 0.05); m.ink(C.snow, 0, 0.02).box(0, lerp(y, y + K.rise, t) + 2.66, 0, 1.05, 0.1, (a - b) / 12 + 0.05); } }
  steps(X + 10, L.front(6) - 12, K.keep.w + 30, y7, K.keep.y, 9, 24);
  for (const k of FIRES) { mid(X - 20, L.front(k) - 20); hearth(m, 0, L.level(k), 0); m.ink(C.gate, 0, 0.05).box(9, L.level(k) + 0.08, -9.5, 20, 0.16, 10); for (const q of [-9.6, 9.6]) fire(m, 20 + q, L.level(k), -8.6, 1.2); }
  /* the river beside it: level across each terrace, white where it drops, and off the edge of the deck past the middle arch */
  { const R = K.river, w = 4.4; const sheet = (w0, w1, y0, y1, k = 1) => { mid(R, 0); const A = -w0, B = -w1; for (let i = -3; i < 3; i++) { m.ink([RIVER, 0xe6f3fa, 0x9cc6dc][(i + 3) % 3], 0, 0.05); const u = i * w / 3, v = (i + 1) * w / 3, b = 0.35 * (i % 2); m.quad([u, y0 + b, A], [v, y0 + b, A], [v, y1 + b, B], [u, y1 + b, B], k); m.quad([v, y0 + b, A], [u, y0 + b, A], [u, y1 + b, B], [v, y1 + b, B], k); } };
    for (let k = 2; k < 7; k++) { const y = L.level(k) + 0.6; sheet(L.front(k), L.front(k) - K.deep, y, y + 0.3); if (k > 2) sheet(L.front(k) + 2.4, L.front(k), y - K.rise, y); for (const q of [-5.4, 5.4]) { mid(R + q, L.front(k) - K.deep / 2); m.ink(C.stone, 15).box(0, L.level(k) + 0.7, 0, 0.7, 0.8, K.deep / 2); } }
    sheet(-88.4, -152, 38.8, 38.6); sheet(-83.6, -88.4, -1, 38.8); mid(R, -86); for (let i = 0; i < 12; i++) { const h = r.range(8, 25), side = i % 2 ? 1 : -1; m.ink(i % 3 ? 0xd9ecf6 : 0xa9cfe2, 0, 0.04).drum(side * r.range(3.6, 7.4), 38.6 - h, r.range(-0.6, 1.4), 0.1, r.range(0.5, 1.3), h, 6); }
    for (const k of [3, 5]) { mid(R + 7.4, L.front(k) - 1.5); const n = 14; for (let i = 0; i < n; i++) { const a = i / n * P * 2; m.ink(C.log2, 4).box(0, L.level(k) - 7 + Math.sin(a) * 5, Math.cos(a) * 5 - 3, 1.1, 0.9, 0.9); } } sheet(L.front(6) - K.deep, K.keep.w - 20, y7 + 0.9, K.keep.y + 0.4); }
  /* the ravine, and the arches of stone over it, one at every other terrace */
  { const s = K.ravine; for (const [k, w] of [[1, 3], [3, 4], [5, 4]]) for (const q of [0]) { const p = L.on(s, L.front(k) - 9); m.at(p[0], L.level(k) - 34, p[1], L.YAW - P / 2); arch(m, -w, w * 2, 22, 31, 15, 34, C.stone); for (const e of [-w, w]) m.ink(C.gate, 15).box(e, 35, 0, 0.4, 0.8, 15); } mid(s, 0); for (let k = 0; k < 7; k++) { const a = -L.front(k), y = -5 + (a - K.shore) * 0.36; m.ink(RIVER, 0, 0.03); m.quad([-4, y + 1, a], [4, y + 1, a], [4, y + 9, a + 34], [-4, y + 9, a + 34]); m.quad([-3, y + 3, a + 4], [3, y + 3, a + 4], [3, y + 14, a + 5], [-3, y + 14, a + 5]); } }
  /* the captains' keep, on the crag: a great hall end on to the strait, towers round it, banners the height of a house */
  { const q = K.keep; mid(q.s, q.w); const y = q.y; m.ink(C.dark, 15, 0.05).box(0, y - 8, 4, 50, 14, 40); m.ink(C.stone, 15).box(0, y + 6.4, 4, 51, 0.8, 41); const t = y + 7;
    m.ink(C.stone, 15, 0.05).box(-4, t + 19, 0, 15, 19, 32); m.ink(C.shingle, 0, 0.06); { const p = L.on(q.s - 4, q.w); m.at(p[0], t + 38, p[1], L.YAW + P / 2); m.roof(0, 0, 0, 33.5, 16.5, 25, 0, C.stone); m.ink(C.snow, 0, 0.02); for (const f of [-1, 1]) { const A = [-33.6, 11, f * 9.6], B = [33.6, 11, f * 9.6], D = [33.6, 25.4, 0.1 * f], E = [-33.6, 25.4, 0.1 * f]; m.quad(A, B, D, E); m.quad(B, A, E, D); } } mid(q.s, q.w);
    for (let i = -2; i <= 2; i++) m.ink(C.fire, 5).box(-4 + i * 5.4, t + 21, -32.2, 1.2, 10 - Math.abs(i) * 2.2, 0.2); for (const x of [-17.6, 9.6]) { m.ink(C.dark, 15).box(x, t + 16, -32.6, 1.8, 20, 2); m.ink(C.red, 6).box(x, t + 15, -34.8, 2.6, 15, 0.14); }
    for (const [x, z, R, h] of [[-26, -26, 8.4, 60], [18, -28, 7, 46], [-30, 24, 7, 76], [24, 20, 9, 44], [42, -26, 5.6, 25], [-46, -30, 5.6, 21], [44, 26, 5.6, 28]]) tower(m, r, x, t, z, R, h, 6);
    m.ink(C.dark, 15, 0.05).box(29, t + 8, -6, 11, 8, 14); m.ink(C.shingle, 0).roof(29, t + 16, -6, 12, 15, 10, 0, C.stone); }
  /* the far shore: a landing, a few halls, a fire */
  for (const [s, w] of [[400, 112], [424, 126], [448, 118], [470, 134], [380, 132]]) { const p = L.on(s, w); m.at(p[0], L.raw(p[0], p[1]), p[1], L.YAW + r.range(-0.3, 0.3)); hall(m, r, 7, 4.2, 4); }
  for (const [s, w] of [[K.s0 + 26, 104]]) { const p = L.on(s, w), y = L.raw(p[0], p[1]); m.at(p[0], y, p[1], L.YAW); keep(m, r, 0, 0, 0, 12, 17, 11); fire(m, 0, 19, 0, 4); }
  /* a few on the moor behind, thinning out */
  for (let i = 0; i < 18; i++) { const s = r.range(K.s0 + 20, 340), w = -r.range(350, 440), p = L.on(s, w); if (L.roadD(p[0], p[1]) < 12) continue; m.at(p[0], L.raw(p[0], p[1]), p[1], L.YAW + r.range(-0.4, 0.4)); hall(m, r, r.range(6, 9), r.range(3.6, 5), r.range(3, 5)); halls++; }
  return halls;
}
/* ships of the Mark: long, low, one square sail in black and red */
function long(m, x, z, yaw, k = 1, sail = 1) {
  m.at(x, 0, z, yaw); const l = 14 * k, w = 2.7 * k, n = 14, hy = (t) => (1.5 + 3.4 * Math.abs(t) ** 3) * k, hb = (t) => w * (1 - Math.abs(t) ** 2.6) + 0.12; for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = a + 2 / n; for (const s of [-1, 1]) { const A = [a * l, -0.4, s * hb(a) * 0.55], B = [b * l, -0.4, s * hb(b) * 0.55], D = [b * l, hy(b), s * hb(b)], E = [a * l, hy(a), s * hb(a)]; m.ink(C.log2, 4); s > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); m.quad(...(s > 0 ? [B, A, E, D] : [A, B, D, E])); if (Math.abs(a) < 0.72) m.ink(i % 2 ? C.red : C.black, 0).box((a + b) / 2 * l, hy(a) + 0.1, s * (hb(a) + 0.1), 0.62 * k, 0.62 * k, 0.09); } m.ink(C.plank, 4).quad([a * l, 0.8 * k, hb(a) * 0.8], [b * l, 0.8 * k, hb(b) * 0.8], [b * l, 0.8 * k, -hb(b) * 0.8], [a * l, 0.8 * k, -hb(a) * 0.8]); }
  m.ink(C.log2, 4).drum(0, 0.5, 0, 0.26 * k, 0.16 * k, 13 * k, 6); if (sail) for (let i = 0; i < 6; i++) { const z0 = lerp(-5.4, 5.4, i / 6) * k, z1 = lerp(-5.4, 5.4, (i + 1) / 6) * k, bx = (z, t) => -0.4 - 2 * k * Math.sin(t * P * 0.75) * (1 - (z / (7 * k)) ** 2); for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, y = (t) => lerp(12.4, 4, t) * k, A = [bx(z0, b), y(b), z0], B = [bx(z1, b), y(b), z1], D = [bx(z1, a), y(a), z1], E = [bx(z0, a), y(a), z0]; m.ink(i % 2 ? 0x8f3024 : 0x34312f, 6, 0.04); m.quad(A, B, D, E); m.quad(B, A, E, D, 0.8, 0.8, 0.8, 0.8); } }
}
/* ---------------- the gate, outside: OG-105's stone panel in the game's own grammar of stepped arches ---------------- */
/* an arch in a slab across z, its opening `span` wide and `rise` tall over y0; the slab hz wide, to y1; faces +x is inward, -x to the loch */
function arch(m, x, deep, span, rise, hz, y1, hex, seg = 18) {
  const R = span / 2, sp = rise - R * 1.25, pt = (k) => { const a = P * (k / seg); return [Math.cos(a) * R, sp + Math.sin(a) * R * 1.25]; }; m.ink(hex, 15, 0.05);
  for (const s of [-1, 1]) m.box(x + deep / 2, y1 / 2, s * (R + hz) / 2, deep / 2, y1 / 2, (hz - R) / 2, 0, 0.9);
  for (let k = 0; k < seg; k++) { const a = pt(k), b = pt(k + 1); m.quad([x, a[1], a[0]], [x, b[1], b[0]], [x, y1, b[0]], [x, y1, a[0]]); m.quad([x, a[1], a[0]], [x + deep, a[1], a[0]], [x + deep, b[1], b[0]], [x, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); m.quad([x + deep, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [x + deep, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); }
}
/* the game's own stone giant (src/actors/colossus-body.js), stood or kneeling, k times its size: 7.9 m as it is */
const V = (x, y, z) => new THREE.Vector3(x, y, z), STAND = { hy: 3.8, hip: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0], rh: [1.0, 3.9, -1.3], lh: [-0.9, 4.1, -1.3], rf: [0.95, 0.62, 0], lf: [-0.95, 0.62, 0] };
export function giant(g, k, x, y, z, yaw, P = STAND) {
  const rig = buildGiant([1.6, 0.85, 0.32]), F = new Frame(); F.trunk(0, P.hy, 0, 0, P); F.flat = new THREE.Matrix4();
  for (const [U, l, H, to, s] of [['rU', 'rL', 'rH', P.rh, 1], ['lU', 'lL', 'lH', P.lh, -1]]) F.limb('chest', U, l, H, V(...to), V(s * 1.2, -0.2, 0.5), null, 0, 0);
  for (const [U, l, H, to] of [['tR', 'sR', 'fR', P.rf], ['tL', 'sL', 'fL', P.lf]]) F.limb('hips', U, l, H, V(...to), V(0, to[2] > 1 ? -1.4 : 0.1, -1), null, 0, 1);
  hang(rig, F, { open: 0, spread: 0 }, 3); const W = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(k, k, k)); for (const b of rig.list) b.matrixWorld.premultiply(W);
  rig.mesh.material.userData.seam.value = 0.25; rig.mesh.material.userData.tint.value.setRGB(0.72, 0.84, 1.08); rig.mesh.matrixAutoUpdate = false; g.add(rig.mesh); return rig.mesh;
}
function gate(m) {
  const g = L.GATE, base = (s, y = g.foot, w = 0) => local(m, s, y, w), W = g.wide, H = g.high;
  base(g.s); const N = 6; for (let i = 0; i < N; i++) arch(m, -i * 7 - 6, 7.2, W * (0.62 + i * 0.085), H * (0.76 + i * 0.052), 48 + i * 7.5, H * (1.02 + 0.05 * (N - i)) - (i > 3 ? (i - 3) * 16 : 0), i % 2 ? C.gate2 : C.gate);
  m.ink(0x0a0b0e, 0, 0).box(8, H * 0.42, 0, 1, H * 0.44, 40);                                     // the dark in it
  /* the leaves of the door: two slabs, one stood ajar, warm light in the gap */
  m.ink(C.dark, 0, 0.04).box(4, 48, 15.5, 2.4, 48, 13); m.box(2, 48, -17, 2.4, 48, 12.4, 0.1); m.ink(0xffb35a, 9, 0).box(5.6, 46, -0.8, 0.3, 45, 2.6);
  m.ink(0xffb35a, 9, 0); for (let i = 0; i < 24; i++) { const a = P * ((i + 0.5) / 24), R = W * 0.45; m.box(-20.4, H * 0.5 + Math.sin(a) * R * 1.25, Math.cos(a) * R, 0.2, 1.2, 0.7); }
  /* buttress towers either side, square and stepped, snow on every step */
  for (const s of [-1, 1]) for (const [z, hx, h] of [[76, 13, 168], [106, 11, 124], [130, 9, 86]]) { m.ink(C.gate, 15, 0.05).box(-6, h / 2 - 8, s * z, hx, h / 2 + 8, hx); m.ink(C.gate2, 15).box(-6, h, s * z, hx + 1.4, 1.6, hx + 1.4); m.box(-6, h + 7, s * z, hx * 0.7, 6, hx * 0.7); m.ink(C.snow, 0, 0.03).box(-6, h + 1.9, s * z, hx + 1.2, 0.35, hx + 1.2); m.box(-6, h + 13.4, s * z, hx * 0.72, 0.5, hx * 0.72); }
  for (const s of [-1, 1]) { base(g.s - 62, g.foot + 9, -s * 56); m.ink(C.gate2, 15).box(0, -8, 0, 13, 9, 13); }                                                // two who stand
  /* the stair from the water, in five flights, as wide as a street */
  base(0, 0); const n = 80, D = (g.s - 46 - L.LOCH.s1 + 12) / n; for (let i = 0; i < n; i++) { const t = i / n, f = Math.floor(i / 16), q = Math.min(1, (i % 16) / 11), y = lerp(1.5, g.foot + 1, Math.min(1, (f + q) / 5)); m.ink(i % 16 > 10 ? C.gate : i % 2 ? C.gate2 : 0x4c525c, 0, 0.03).box(lerp(L.LOCH.s1 - 12, g.s - 46, t), y / 2, 0, D / 2, y / 2 + 0.4, 28 - f * 2.4); if (i % 16 === 13) for (const w of [-1, 1]) { m.ink(C.gate, 0).box(lerp(L.LOCH.s1 - 12, g.s - 46, t), y / 2 + 2, w * (30 - f * 2.4), 2.2, y / 2 + 2, 2.2); fire(m, lerp(L.LOCH.s1 - 12, g.s - 46, t), y + 4, w * (30 - f * 2.4), 1.8); } }
}
/* ---------------- Port Blackhand: hulls drawn up on the black sand and turned over ---------------- */
function port(m) {
  const r = rng('blackhand'); let n = 0; const up = (x, z, yaw, l, w, h) => { const y = Math.max(0.6, L.raw(x, z)); m.at(x, y, z, yaw); m.ink(C.stone, 0).box(0, 0, 0, l * 0.62, 1.1, w * 0.8); const N = 14, K = 6, pt = (i, k, s) => { const t = -1 + (2 * i) / N, b = w * (1 - Math.abs(t) ** 2.1), a = (k / K) * P / 2; return [t * l, 0.8 + Math.sin(a) * h * (1.12 - 0.42 * Math.abs(t) ** 2.4) + 1.5 * Math.abs(t) ** 4 * (1 - k / K), s * Math.cos(a) * b]; }; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) for (const s of [-1, 1]) { m.ink(k > 3 && r() < 0.8 ? C.snow : k % 2 ? 0x2c2622 : 0x3a302a, k > 3 ? 0 : 4, 0.06); const A = pt(i, k, s), B = pt(i + 1, k, s), D = pt(i + 1, k + 1, s), E = pt(i, k + 1, s); s > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } m.ink(C.log2, 4).box(0, 2.3 + h, 0, l * 0.96, 0.35, 0.3); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) m.ink(C.fire, 5).box(i * l * 0.28, 3.4, s * (w * (1 - Math.abs(i * 0.28) ** 2.8) + 0.02), 0.6, 0.7, 0.12); m.ink(C.stone, 15).box(l * 0.3, 2 + h, 0.6, 0.6, 1.7, 0.6); n++; };
  up(496, 676, 0.5, 27, 8.5, 11); for (let i = 0; i < 34; i++) { const a = r() * P * 2, q = 30 + 66 * Math.sqrt(r()), x = L.PORT.x - 20 + Math.cos(a) * q, z = L.PORT.z - 6 + Math.sin(a) * q * 0.72; if (L.inland(x, z) < 12 || Math.hypot(x - 496, z - 676) < 32) continue; up(x, z, r() * P, r.range(7, 12), r.range(2.9, 4), r.range(3.6, 5)); }
  m.at(0, 0, 0); for (const [x, z, l] of [[540, 772, 34], [486, 780, 30]]) { m.ink(C.plank, 4).box(x, 2, z, 2, 0.25, l); for (let i = -l; i <= l; i += 6) for (const f of [-2, 2]) m.ink(C.log2, 4).drum(x + f, -8, z + i, 0.3, 0.3, 12, 6); } return n;
}
/* ---------------- off the road ---------------- */
function rest(m) {
  const r = rng('rest'); /* the whale's hall: ribs in two rows, half of them roofed with hide */
  { const { x, z } = L.WHALE, y = L.raw(x, z); m.at(x, y, z, 0.08); for (let i = 0; i < 17; i++) { const X = (i - 8) * 3.4, k = 1 - ((i - 7) / 11) ** 2 * 0.72, N = 9; for (const s of [-1, 1]) for (let j = 0; j < N; j++) { const p = (q) => { const a = (q / N) * P * 0.56; return [X, -1 + Math.sin(a) * 13 * k, s * (1.4 + Math.cos(a) * 6.6 * k)]; }, a = p(j), b = p(j + 1), w = lerp(0.5, 0.2, j / N); m.ink(C.bone, 0, 0.05); for (const o of [-w, w]) { const A = [X + o, a[1], a[2]], B = [X + o, b[1], b[2]]; m.quad([X - w, a[1], a[2] + o], [X + w, a[1], a[2] + o], [X + w, b[1], b[2] + o], [X - w, b[1], b[2] + o]); m.quad([X + w, a[1], a[2] + o], [X - w, a[1], a[2] + o], [X - w, b[1], b[2] + o], [X + w, b[1], b[2] + o]); } if (i > 3 && i < 13 && j > 1) { const c = p(j), d = p(j + 1); m.ink(j > 6 ? C.snow : C.hide, 6, 0.08); m.quad([X - 1.7, c[1] + 0.3, c[2]], [X + 1.7, c[1] + 0.3, c[2]], [X + 1.7, d[1] + 0.3, d[2]], [X - 1.7, d[1] + 0.3, d[2]]); m.quad([X + 1.7, c[1] + 0.3, c[2]], [X - 1.7, c[1] + 0.3, c[2]], [X - 1.7, d[1] + 0.3, d[2]], [X + 1.7, d[1] + 0.3, d[2]]); } } } m.ink(C.bone, 0).box(38, 2.2, 0, 8, 2.8, 4.4); m.box(48, 1.2, 0, 5, 1.6, 2.2); }
  /* the steading on its ledge */
  { const [x, z] = L.STEAD.at; m.at(x, L.STEAD.y, z, L.YAW); hall(m, r, 9, 4.4, 3.6, { lit: 0 }); m.at(x + 17, L.STEAD.y, z + 2, L.YAW); hall(m, r, 4, 3, 2.6, { lit: 0 }); }
  /* the frozen fall, down the loch's north wall */
  { for (let i = 0; i < 26; i++) { const [x, z] = L.on(L.off(...L.FALL.at)[0] + r.range(-15, 15), -(L.half(900) + r.range(3, 9))); m.at(x, 0, z, 0); const h = r.range(60, 92); m.ink(i % 3 ? 0xa9cfe2 : 0xd4e8f2, 0, 0.05).drum(0, 92 - h, 0, 0.6, r.range(2, 4.6), h, 7); } }
  /* the mine: a head-frame, two halls, a black mouth */
  { const { x, z } = L.MINE; m.at(x, 58, z, 0.6); for (const a of [-4, 4]) for (const b of [-4, 4]) m.ink(C.log2, 4).box(a, 11, b, 0.5, 11, 0.5); m.box(0, 22, 0, 5.5, 0.6, 5.5); m.ink(C.iron, 0).drum(0, 23, 0, 3, 3, 0.8, 14); m.ink(C.black, 0).box(0, 0.1, 0, 3, 0.3, 3); m.at(x + 24, 58, z - 8, 0.4); hall(m, r, 11, 5, 5); m.at(x - 22, 58, z + 12, -0.3); hall(m, r, 8, 4.4, 4); }
  /* shieldmen's stones on the moor, and the boulder ground */
  for (let i = 0; i < 40; i++) { const a = r() * P * 2, q = 60 * Math.sqrt(r()), x = L.BOULDERS.x + Math.cos(a) * q, z = L.BOULDERS.z + Math.sin(a) * q, k = r.range(1.2, 4); m.at(x, L.raw(x, z), z, r() * 3); m.ink(C.stone, 15, 0.1).box(0, k * 0.5, 0, k, k * 0.8, k * 0.8); m.ink(C.snow, 0, 0.02).box(0, k * 1.32, 0, k * 0.96, 0.12, k * 0.76); }
}

/* ---------------- the gate inside, cut in half: built out in the air, far over the land, to be drawn from the side ---------------- */
export const HALL = { long: 176, wide: 118, tall: 150 };
export function inside(m, { with: held = true, bare = false } = {}) {
  /* its own x runs in from the door; the near half is not built, so that z < 0 is all there is but for the giant */
  const { long: A, tall: H } = HALL, back = -59, rock = (x, y, z, a, b, c) => m.ink(0x2b2d33, 0, 0.05).box(x, y, z, a, b, c, 0, 1), Sl = (hex) => m.ink(hex, bare ? 15 : 2, 0.06);
  rock(A / 2, H / 2, back - 6, A / 2 + 150, H / 2 + 90, 6); rock(A / 2, -40, -27, A / 2 + 150, 40, 32); rock(A / 2, H + 60, -27, A / 2 + 150, 42, 32); rock(A + 77, H / 2, -27, 77, H / 2 + 20, 32);
  /* the wall over and under the passage in */
  rock(-77, 40, -27, 77, 40, 32); rock(-77, H / 2 + 60, -27, 77, H / 2 - 14, 32);
  /* pillars in the far wall, and arches between: the grammar of the two gates that stand */
  for (let i = 0; i <= 8; i++) { const x = i * 22; Sl(C.gate2).box(x, H / 2, back + 3, 3, H / 2, 4); } for (let i = 0; i < 8; i++) for (const [y, h] of [[12, 34], [56, 30], [96, 32]]) { const x = i * 22 + 11, R = 7.4, n = 10; m.ink(0x23252b, 15, 0.04).box(x, y + h / 2, back + 0.3, R, h / 2, 0.4); for (let k = 0; k < n; k++) { const a = P * k / n, b = P * (k + 1) / n; m.tri([x, y + h, back + 0.72], [x + Math.cos(a) * R, y + h + Math.sin(a) * R * 1.2, back + 0.72], [x + Math.cos(b) * R, y + h + Math.sin(b) * R * 1.2, back + 0.72]); } Sl(C.gate2).box(x, y - 1, back + 2.5, 11, 1, 2.8); }
  /* the way in: a ledge at the height of his face; the stair down the far wall in four flights */
  Sl(C.gate2).box(6, 80, -34, 13, 2, 22); const fl = [[18, 82, 150, 60], [150, 60, 30, 36], [30, 36, 140, 14], [140, 14, 100, 1]]; fl.forEach(([x0, y0, x1, y1], q) => { const n = 46; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; Sl(C.gate2).box(lerp(x0, x1, t), lerp(y0, y1, t) - 1.2, back + 9 + q * 1.2, Math.abs(x1 - x0) / n / 2 + 0.05, 1.4, 4); } Sl(C.gate).box(x1, y1 - 3, back + 10 + q, 5, 3, 6); });
  /* what he holds: the mountain's own block, hung low out of the roof */
  Sl(0x6c7078).box(92, 138, -26, 58, 13, 33); if (!bare) Sl(C.gate2).box(92, 123.4, -26, 50, 2.4, 29); for (let i = -4; i <= 4; i++) Sl(C.gate2).box(92 + i * 12, 138, 7.4, 2.2, 13, 0.7);
  /* three weights on three chains, over three wheels: each a house of stone with rooms in it */
  const link = (x, z, y0, y1) => { for (let y = y0, i = 0; y < y1; y += 3.3, i++) m.ink(0x33353b, 0, 0.05).box(x, y + 1.4, z, i % 2 ? 1.1 : 0.4, 1.9, i % 2 ? 0.4 : 1.1); };
  for (const [x, y, z, k] of [[38, 112, -36, 0.9], [160, 66, -14, 1.1], [16, 34, -8, 1]]) { const h = 11 * k; Sl(C.gate).box(x, y, z, h, h, h); Sl(C.gate2).box(x, y + h, z, h + 1, 1, h + 1); m.box(x, y - h, z, h + 1, 1, h + 1); link(x, z, y + h + 1, H + 14); m.ink(0x1d1f24, 0).box(x, y - 2, z + h + 0.1, 2.6, 4.4, 0.2); m.ink(0xffb35a, 9).box(x, y - 3, z + h + 0.25, 1.7, 3.2, 0.1); m.ink(C.plank, 0); }
  for (const [x, z] of [[38, -36], [160, -14], [16, -8]]) { const n = 18; for (let i = 0; i < n; i++) { const a = i / n * P * 2; m.ink(0x3a3632, 0, 0.06).box(x + Math.cos(a) * 7, H + 9 + Math.sin(a) * 7, z, 1.5, 1.5, 1.6); } }
  /* a pit under the floor where the weights go */
  m.ink(0x0c0d10, 0).box(16, 0.2, -8, 13, 0.3, 11);
  if (!held) { Sl(C.gate).box(92, 60, -26, 13, 60, 13); for (const y of [0, 40, 80, 118]) Sl(C.gate2).box(92, y + 1.5, -26, 16, 3, 16); }
  /* the seal, in the wall behind him */
  { const x = 172, n = 26; for (let i = 0; i < n; i++) { const a = i / n * P * 2; m.ink(0xffd090, 9, 0.02).box(x, 20 + Math.sin(a) * 11, -30 + Math.cos(a) * 11, 0.5, 1.1, 1.1); } }
  /* one who has just come in, for the size of it */
  m.ink(0xff4a38, 9, 0).box(1, 83.6, -11, 0.8, 1.5, 0.8);
}

export const OWN = [96, 22, -0.62];   // your ship, turned in toward the arches
export function buildMark(g, { Mesher }) {
  const add = (n, fn) => { const m = new Mesher(9); const r = fn(m); const o = m.mesh('mark:' + n); g.add(o); return [o, r]; };
  const halls = add('city', city)[1]; add('gate', gate); for (const w of [-56, 56]) { const p = L.on(L.GATE.s - 62, w); giant(g, 9.4, p[0], L.GATE.foot + 10, p[1], Math.atan2(L.DIR[0], L.DIR[1])); } const hulls = add('port', port)[1]; add('rest', rest);
  const own = add('own', (m) => { const p = L.on(OWN[0], OWN[1]); ship(m, p[0], p[1], Math.atan2(-L.DIR[0], -L.DIR[1]) + OWN[2], { bank: 0.25, sails: 0 }); })[0];
  add('ships', (m) => { const at = (s, w, y, k, q) => { const p = L.on(s, w); long(m, p[0], p[1], L.YAW + y, k, q); }; at(225, 26, 0.05, 1, 1); at(278, -112, -P / 2, 0.8, 0); at(342, -116, P / 2, 0.8, 0); at(410, 34, 0, 1.1, 1); at(480, -20, P + 0.1, 0.9, 1); at(760, 60, 0.5, 1, 1); at(900, -70, 0.2, 0.8, 1); at(-170, 74, -0.2, 1, 1); long(m, 556, 788, 1.6, 1, 0); long(m, 470, 796, 1.4, 0.9, 0); });
  const cut = [true, false].map((h, i) => { const o = add('inside' + i, (m) => { m.at(0, 900, i * 1500 - 3000); inside(m, { with: h }); })[0]; o.visible = false; o.castShadow = true; return o; });
  return { halls, hulls, own, cut };
}
