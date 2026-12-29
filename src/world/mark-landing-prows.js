/* The heads of old ships, and what is left of the ships (Session 4017; world/mark-landing.js). Ships past sailing are hauled out on the far shore and broken for the watch fire; the carved heads are never burned: each is
   stood on the edge of the cliff to look out over the strait. Six carvers' beasts, each a line of thick places (`loft`): own x is the way it looks, y up. Nothing here knows where it stands */
import { lerp } from '../core/util.js';
import { C, S } from './mark-landing-kit.js';

const PAINT = [0x6b2c22, 0x755a30, 0x35474c, 0x5c2a24];
/* a neck of `n` bands along the points P [x, y, half thick, half deep] */
function neck(M, R, P, hex, paint, z = 0) {
  const out = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 3; k++) out.push(P[i].map((v, j) => lerp(v, P[i + 1][j], k / 3))); out.push(P[P.length - 1]);
  M.loft(out, (i) => M.ink(i % 4 === 2 ? paint : hex, S.wood, 0.12), z);
}
const spikes = (M, L, hex) => { M.ink(hex, S.wood, 0.1); for (const [x, y, dx, dy, w] of L) { const a = [x, y - w, 0], b = [x, y + w, 0], t = [x + dx, y + dy, 0]; for (const s of [-1, 1]) M.face([a, [x, y, s * 0.07], t], [0, -0.3, s]).face([[x, y, s * 0.07], b, t], [0, 0.3, s]); } };
const eyes = (M, x, y, z, r = 0.09) => { for (const s of [-1, 1]) { M.ink(C.ochre, 0).box(x, y, s * z, r, r, 0.05); M.ink(0x0e0c0a, 0).box(x + 0.02, y, s * (z + 0.04), r * 0.45, r * 0.6, 0.03); } };
const cap = (M, x, y, hx, hz, tilt = 0) => { if (M.lit) return; M.ink(C.snow, 0, 0.03); M.face([[x - hx, y - tilt, -hz], [x + hx, y + tilt, -hz], [x + hx, y + tilt, hz], [x - hx, y - tilt, hz]], [0, 1, 0]); M.face([[x - hx, y - tilt - 0.08, -hz], [x + hx, y + tilt - 0.08, -hz], [x + hx, y + tilt, -hz], [x - hx, y - tilt, -hz]], [0, 0, -1]); M.face([[x - hx, y - tilt - 0.08, hz], [x + hx, y + tilt - 0.08, hz], [x + hx, y + tilt, hz], [x - hx, y - tilt, hz]], [0, 0, 1]); };

export const BEASTS = {
  dragon(M, R, h, p) {
    neck(M, R, [[0, 0, 0.26, 0.4], [-0.16, 1.1, 0.24, 0.36], [0.02, 2.1, 0.21, 0.31], [0.4, 2.9, 0.2, 0.28], [0.72, 3.4, 0.22, 0.3]], h, p); M.loft([[0.5, 3.4, 0.2, 0.26], [0.95, 3.72, 0.27, 0.3], [1.5, 3.74, 0.22, 0.2], [2.1, 3.62, 0.15, 0.13], [2.42, 3.7, 0.1, 0.12]], () => M.ink(h, S.wood)); M.loft([[0.85, 3.38, 0.18, 0.12], [1.5, 3.2, 0.14, 0.09], [2.1, 3.14, 0.09, 0.07]], () => M.ink(p, S.wood));
    M.ink(C.bone, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { M.box(1.3 + i * 0.2, 3.5 - i * 0.01, s * 0.12, 0.035, 0.09, 0.025); } M.loft([[1.2, 3.42, 0.05, 0.03], [2, 3.4, 0.05, 0.025], [2.5, 3.24, 0.03, 0.02]], () => M.ink(0x7e2a20, 0));
    spikes(M, [[-0.42, 1.0, -0.4, 0.3, 0.2], [-0.3, 1.7, -0.42, 0.36, 0.2], [-0.02, 2.4, -0.42, 0.42, 0.2], [0.3, 3.0, -0.4, 0.46, 0.2]], p); for (const s of [-1, 1]) M.loft([[0.8, 3.9, 0.07, 0.09], [0.35, 4.25, 0.06, 0.07], [0.0, 4.75, 0.02, 0.03]], () => M.ink(C.bone, 0), s * 0.18); eyes(M, 1.15, 3.88, 0.26); cap(M, 1.35, 3.96, 0.4, 0.16, -0.04); },
  coil(M, R, h, p) { const P = [[0.1, 0, 0.24, 0.4], [-0.2, 1.2, 0.22, 0.34], [-0.1, 2.3, 0.19, 0.28]]; for (let i = 0; i <= 15; i++) { const a = Math.PI - i * 0.62, r = 0.86 * Math.exp(-i * 0.105); P.push([0.78 + Math.cos(a) * r, 2.95 + Math.sin(a) * r, 0.18 - i * 0.004, 0.24 - i * 0.009]); } neck(M, R, P, h, p); M.ink(p, S.wood).drum(0.78, 2.9, 0, 0.09, 0.09, 0.1, 6); cap(M, 0.72, 4.06, 0.3, 0.13); },
  bird(M, R, h, p) {
    neck(M, R, [[0, 0, 0.25, 0.4], [-0.1, 1.2, 0.23, 0.35], [0.06, 2.3, 0.2, 0.3], [0.3, 3.1, 0.22, 0.32]], h, p); M.loft([[0.15, 3.0, 0.2, 0.26], [0.4, 3.45, 0.29, 0.36], [0.85, 3.6, 0.25, 0.28], [1.2, 3.52, 0.14, 0.17]], () => M.ink(h, S.wood)); M.loft([[1.1, 3.55, 0.13, 0.17], [1.55, 3.45, 0.1, 0.14], [1.8, 3.15, 0.06, 0.09], [1.78, 2.9, 0.02, 0.03]], () => M.ink(C.ochre, S.wood));
    spikes(M, [[0.1, 3.6, -0.55, 0.5, 0.18], [-0.1, 3.2, -0.6, 0.3, 0.18], [-0.14, 2.7, -0.55, 0.14, 0.18]], p); eyes(M, 0.75, 3.7, 0.25, 0.1); cap(M, 0.55, 3.9, 0.3, 0.17, -0.02); },
  horse(M, R, h, p) {
    neck(M, R, [[0, 0, 0.25, 0.44], [-0.05, 1.1, 0.23, 0.42], [0.18, 2.2, 0.2, 0.36], [0.62, 3.1, 0.18, 0.3]], h, p); M.loft([[0.5, 3.15, 0.18, 0.26], [0.85, 3.5, 0.22, 0.3], [1.35, 3.18, 0.19, 0.24], [1.8, 2.66, 0.14, 0.17], [2.0, 2.4, 0.14, 0.13]], () => M.ink(h, S.wood));
    for (const s of [-1, 1]) spikes2(M, 0.72, 3.72, s * 0.14, h); spikes(M, [[-0.42, 1.2, -0.22, 0.4, 0.3], [-0.3, 1.8, -0.24, 0.42, 0.3], [-0.06, 2.4, -0.26, 0.44, 0.3], [0.22, 2.95, -0.24, 0.46, 0.3], [0.5, 3.4, -0.2, 0.4, 0.25]], p); eyes(M, 1.05, 3.5, 0.21); cap(M, 0.95, 3.76, 0.24, 0.14, -0.1); },
  ram(M, R, h, p) {
    neck(M, R, [[0, 0, 0.27, 0.44], [-0.08, 1.2, 0.26, 0.42], [0.1, 2.2, 0.25, 0.38], [0.4, 2.9, 0.25, 0.36]], h, p); M.loft([[0.3, 2.95, 0.22, 0.28], [0.75, 3.25, 0.27, 0.3], [1.25, 3.0, 0.21, 0.24], [1.6, 2.72, 0.16, 0.17]], () => M.ink(h, S.wood));
    for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 12; i++) { const a = 1.2 + i * 0.52, r = 0.62 - i * 0.026; L.push([0.55 + Math.cos(a) * r, 3.05 + Math.sin(a) * r, 0.12 - i * 0.007, 0.15 - i * 0.009]); } M.loft(L, (i) => M.ink(i % 2 ? C.bone : 0xb3a88c, 0), s * 0.38); } eyes(M, 1.02, 3.2, 0.24); cap(M, 0.75, 3.54, 0.3, 0.2, -0.02); },
  bear(M, R, h, p) {
    neck(M, R, [[0, 0, 0.3, 0.46], [-0.06, 1.2, 0.31, 0.46], [0.1, 2.2, 0.31, 0.44], [0.4, 2.9, 0.3, 0.42]], h, p); M.loft([[0.2, 2.9, 0.28, 0.32], [0.65, 3.25, 0.36, 0.4], [1.1, 3.15, 0.27, 0.3], [1.5, 3.0, 0.18, 0.2], [1.72, 2.98, 0.14, 0.15]], () => M.ink(h, S.wood)); M.loft([[0.8, 2.86, 0.22, 0.12], [1.5, 2.66, 0.13, 0.08]], () => M.ink(p, S.wood)); M.ink(0x0e0c0a, 0).box(1.76, 3.06, 0, 0.06, 0.07, 0.09);
    for (const s of [-1, 1]) M.ink(h, S.wood).box(0.55, 3.72, s * 0.28, 0.08, 0.15, 0.12); M.ink(C.bone, 0); for (const s of [-1, 1]) M.box(1.5, 2.8, s * 0.1, 0.03, 0.12, 0.03); eyes(M, 1.05, 3.36, 0.27, 0.07); cap(M, 0.62, 3.64, 0.26, 0.2, 0.03); },
};
function spikes2(M, x, y, z, hex) { M.ink(hex, S.wood); const t = [x - 0.06, y + 0.42, z]; for (const [a, b] of [[[-0.12, -0.05], [0.12, -0.05]], [[0.12, -0.05], [0, 0.08]], [[0, 0.08], [-0.12, -0.05]]]) M.face([[x + a[0], y - 0.06, z + a[1]], [x + b[0], y - 0.06, z + b[1]], t], [a[0] + b[0], 0.1, a[1] + b[1]]); }
export const KINDS = Object.keys(BEASTS);
/* one on its cairn, `k` times its size, at the frame it is given: looks along x */
export function head(M, R, kind, k = 1.15) {
  const h = R.pick([0x4a3a2c, 0x3d3128, 0x574636, 0x5d5346]), p = R.pick(PAINT); M.m.multiply(new THREE.Matrix4().makeScale(k, k, k)); BEASTS[kind](M, R, h, p);
  M.ink(C.log2, S.wood); for (const s of [-1, 1]) M.beam([-0.95, -0.2, s * 0.5], [-0.12, 1.25, s * 0.2], 0.14); M.beam([-0.14, 1.15, -0.36], [-0.14, 1.15, 0.36], 0.12);
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + R() * 0.3, r = 0.45 + R() * 0.5, q = (Math.round((0.2 + R() * 0.17) * 25) + i / 15) / 25 /* (no two of one height, or their tops flicker) */; M.ink(R.pick([C.stone, C.dark, 0x62646a]), S.loose, 0.1).box(Math.cos(a) * r, q * 0.55, Math.sin(a) * r, q * 1.15, q, q, R() * 3); if (R() < 0.6) M.ink(C.snow, 0, 0.03).box(Math.cos(a) * r, q * 1.6, Math.sin(a) * r, q, 0.03, q * 0.8, R() * 3); }
}

/* the shape of a long ship along its own x: at t (-1 to 1) how high her side is and how wide she is there */
const hy = (t, k) => (1.5 + 3.4 * Math.abs(t) ** 3) * k, hb = (t, w) => w * (1 - Math.abs(t) ** 2.6) + 0.1;
/* a place on her side: `v` 0 at the keel, 1 at the gunwale */
const side = (t, v, s, l, w, k) => { const y = hy(t, k), b = hb(t, w); return [t * l, y * v ** 1.7 + 0.12, s * b * Math.sin(Math.min(1, v * 1.15) * Math.PI / 2)]; };
/* a ship half broken: her keel and her ribs, and planks still on her low down */
export function hulk(M, R, l, w, k) {
  M.ink(C.log, S.wood); for (let i = 0; i < 10; i++) { const a = -1 + i / 5, b = a + 0.2; M.beam([a * l, 0.05 + (Math.abs(a) > 0.9 ? 0.5 : 0), 0], [b * l, 0.05 + (Math.abs(b) > 0.9 ? 0.5 : 0), 0], 0.3, 0.4); }
  M.beam([l, 0.4, 0], [l + 0.9, hy(1, k) * 0.86, 0], 0.26, 0.4); M.beam([-l, 0.4, 0], [-l - 0.8, hy(1, k) * 1.1, 0], 0.26, 0.4); M.ink(0x9c7f58, S.wood).box(l + 0.91, hy(1, k) * 0.86, 0, 0.2, 0.07, 0.14);   /* her head sawn off, and the cut still pale */
  const N = 13; for (let i = 1; i < N; i++) { const t = -1 + 2 * i / N; for (const s of [-1, 1]) { const top = R() < 0.2 ? 0.55 : 1; let was = side(t, 0, s, l, w, k); M.ink(R.pick([C.log2, C.log, 0x54463a]), S.wood); for (let j = 1; j <= 5; j++) { const q = side(t, j / 5 * top, s, l, w, k); M.beam(was, q, 0.15, 0.2); was = q; } } }
  for (const s of [-1, 1]) for (let r = 0; r < 6; r++) { const from = r < 3 ? 0 : 4 + Math.floor(R() * 4) - (s > 0 ? 3 : 0), to = r < 3 ? N : from + 3 + Math.floor(R() * 4) - r + 3; if (r > 4 && s > 0) continue; for (let i = Math.max(0, from); i < Math.min(N, to); i++) { const a = -1 + 2 * i / N, b = a + 2 / N, v0 = r / 6, v1 = (r + 1) / 6 + 0.02, q = [side(a, v0, s, l, w, k), side(b, v0, s, l, w, k), side(b, v1, s, l, w, k), side(a, v1, s, l, w, k)].map((p) => [p[0], p[1], p[2] + s * 0.1]); M.ink(R.pick([C.plank2, C.log2, 0x4f4336]), S.wood, 0.1).face(q, [0, 0, s], 0.85, 0.85, 1, 1); M.face(q.map((p) => [p[0], p[1], p[2] - s * 0.05]), [0, 0, -s], 0.6, 0.6, 0.7, 0.7); } }
  for (const s of [-1, 1]) for (const t of [-0.55, 0, 0.55]) { const p = side(t, 0.6, s, l, w, k); M.ink(C.log2, S.wood).beam([p[0], -0.3, s * (w + 1.5)], [p[0], p[1], p[2] + s * 0.15], 0.16); }
  M.ink(C.snow, 0, 0.03); for (let i = 1; i < N - 1; i++) { const a = -1 + 2 * i / N, b = a + 2 / N, z = (t) => hb(t, w) * 0.42; M.face([[a * l, 0.34, -z(a)], [b * l, 0.34, -z(b)], [b * l, 0.34, z(b)], [a * l, 0.34, z(a)]], [0, 1, 0]); }
  for (let i = -3; i <= 3; i++) { const t = i / 3.6, b = hb(t, w); M.hard(t * l, 0.7, 0, l / 7.2, 1.3, b * 0.86); }
}
/* a boat of six oars, whole, drawn up: solid */
export function boat(M, R, l = 3.4, w = 0.85) {
  const k = 0.46, N = 10, hex = R.pick([C.log2, 0x4c4238, 0x3c3129]), p = R.pick(PAINT); for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, b = a + 2 / N; for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { const q = [side(a, r / 4, s, l, w, k), side(b, r / 4, s, l, w, k), side(b, (r + 1) / 4 + 0.03, s, l, w, k), side(a, (r + 1) / 4 + 0.03, s, l, w, k)]; M.ink(r === 3 ? p : hex, S.wood, 0.08).face(q, [0, -0.4, s], 0.85, 0.85, 1, 1); M.face(q.map((c) => [c[0], c[1] + 0.02, c[2] - s * 0.05]), [0, 0.5, -s], 0.7, 0.7, 0.75, 0.75); } }
  M.ink(C.plank, S.wood); for (const t of [-0.45, 0, 0.45]) M.box(t * l, 0.42, 0, 0.13, 0.03, hb(t, w) * 0.86); for (const s of [-1, 1]) M.beam([-l * 0.75, 0.5, s * 0.25], [l * 0.7, 0.55, s * 0.3], 0.06); for (const e of [-1, 1]) M.ink(hex, S.wood).beam([e * l, 0.2, 0], [e * (l + 0.3), hy(1, k) + 0.4, 0], 0.09, 0.16);
  for (const t of [-0.55, 0, 0.55]) M.hard(t * l, 0.4, 0, l * 0.28, 0.45, hb(t, w) * 0.9);
}
/* planks off a ship, laid up in a heap: along x, `n` rows (no snow on what is in a lit room, here or on a head) */
export function planks(M, R, hl, hw, n) { for (let r = 0; r < n; r++) { const m = Math.max(2, Math.round(hw / 0.16) - (r >> 1)); for (let i = 0; i < m; i++) { const z = (i - (m - 1) / 2) * 0.31, x = R.range(-0.25, 0.25), y = 0.08 + r * 0.15, c = R.range(0, 0.12); M.ink(R.pick([C.plank2, C.log2, 0x4f4336, C.grey]), S.wood, 0.1).beam([x - hl, y, z], [x + hl, y + c, z], 0.26, 0.1); if (r === n - 1 && !M.lit && R() < 0.8) M.ink(C.snow, 0, 0.03).beam([x - hl * 0.9, y + 0.07, z], [x + hl * 0.8, y + c + 0.06, z], 0.22, 0.05); } } M.hard(0, n * 0.075, 0, hl, n * 0.075 + 0.05, hw); }
