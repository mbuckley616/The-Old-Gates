/* The Mark, piece 5: the seven towers of the captains' keep (Session 4027; world/mark-keep.js, whose frame they are in). The Mark has no king: seven captains hold it between them, and each raised a tower here. No two of them
   agreed how a tower is built, and that is what one knows the keep by from the strait. The tallest carries the light. A tower's row: `x`, `z` its middle, `n` its sides, `a` metres from its middle to a side, `h` its walls' height
   over the court, `hat` what is on it, `flag` whose colours it flies (`SEVEN`), on which sides (`on`) */
import { M } from './mark-kit-mat.js';
import { SNOW, IRON } from './mark-kit-house.js';
import { lerp, PI, OUT, ROUND, ALL, TONE, PALE, DARK, TAR, OAK, FRAME, drum, course, cap, stand, side, slit, banner, gable, beast, snowOn } from './mark-keep-kit.js';

export const TOWERS = [
  { id: 'west', x: -15, z: 12, n: 4, a: 5.4, h: 44, hat: 'boards', flag: 0, on: [[0, 40], [3, 37]], tone: 0 },
  { id: 'east', x: 23, z: 12, n: 4, a: 4.9, h: 57, hat: 'crown', flag: 1, on: [[0, 52], [1, 50]], tone: 1 },
  { id: 'light', x: 30, z: -31, n: 8, a: 6.6, h: 76, hat: 'light', flag: 4, on: [[0, 66], [1, 66]], tone: 2 },
  { id: 'gabled', x: -20, z: -30, n: 4, a: 5.8, h: 52, hat: 'gable', flag: 3, on: [[3, 45], [0, 45]], tone: 3 },
  { id: 'spur', x: -45.5, z: 31, n: 8, a: 4.4, h: 21, hat: 'boards', flag: 2, on: [[0, 17]], tone: 1 },
  { id: 'horn', x: 45.5, z: 31, n: 8, a: 4.6, h: 27, hat: 'cone', flag: 6, on: [[0, 22], [1, 22]], tone: 0 },
  { id: 'corner', x: -45.5, z: -39, n: 8, a: 4.2, h: 30, hat: 'crown', flag: 5, on: [[3, 25]], tone: 2 },
];

export function tower(K, T, r) {
  const { b, t } = K, { x, z, n, a, h } = T, tone = TONE[T.tone], lo = Math.abs(x) > 40 ? -30 : -1, foot = h * 0.3, A = a + 0.9; K.at(x, z, 0); r();
  /* a foot that leans in, the shaft in two stages with a band of dressed stone between, and at a corner the long stones */
  b.ink(tone, M.block, 0.02); drum(b, n, A + (lo < -5 ? 1.6 : 0.4), A, lo, lo < -5 ? 0 : 1.2, 0.6, 0.8); drum(b, n, A, a + 0.45, lo < -5 ? 0 : 1.2, foot, 0.8, 0.95); drum(b, n, a + 0.45, a + 0.2, foot, h * 0.68, 0.92, 1); drum(b, n, a + 0.2, a, h * 0.68, h, 0.95, 1); stand(K, n, A, lo, foot * 0.55); stand(K, n, a + 0.6, foot * 0.55, foot); stand(K, n, a + 0.25, foot, h);
  course(b, n, a + 0.42, foot, 0.4, 0.24); course(b, n, a + 0.18, h * 0.68, 0.36, 0.22); course(b, n, A - 0.1, 5.2, 0.34, 0.16);
  if (n === 4) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = a - 0.35; K.at(x + sx * q, z + sz * q, 0); b.ink(PALE, M.block, 0.04); b.box(-0.95, 0.95, foot + 0.6, h * 0.68 - 0.3, -0.95, 0.95, 15, 0.92).box(-0.75, 0.75, h * 0.68 + 0.6, h, -0.75, 0.75, 15, 0.95); }
  /* its lights, up all four of its square sides, by the stairs that go up inside it */
  for (let f = 0; f < 4; f++) for (let i = 0, y = 8; y < h - 7; i++, y += h > 40 ? 8.5 : 6.5) { const o = y < foot ? lerp(A, a + 0.45, y / foot) : y < h * 0.68 ? a + 0.4 : a + 0.16; if (Math.abs(y - foot) < 3.4 || Math.abs(y - h * 0.68) < 3.4 || r() < 0.12) continue; const flagged = T.on.find((q) => q[0] === f && y < q[1] && y > q[1] - 13); side(K, x, z, f, o); slit(K, flagged ? (i & 1 ? 1 : -1) * a * 0.66 : ((i + f) % 3 - 1) * a * 0.3, y, 0.8, 3.0, r() < 0.7, 20 + Math.floor(r() * 210)); }
  K.at(x, z, 0); HATS[T.hat](K, T, r);
  for (const [f, y] of T.on) { side(K, x, z, f, a + (y > h * 0.68 ? 0.25 : 0.5)); banner(K, 0, y, n === 4 ? a * 0.72 : a * 0.6, Math.min(14, y - (h > 40 ? foot + 5 : 6)), T.flag, 0.75); }
}
const brackets = (K, n, a, o, y, m = 4) => { const { b } = K; for (let i = 0; i < n; i++) { const q = i / n * PI * 2, w = a * Math.tan(PI / n); for (let k = 0; k <= m; k++) { const u = lerp(-w * 0.9, w * 0.9, k / m), P = (d, Y) => [Math.sin(q) * d + Math.cos(q) * u, Y, Math.cos(q) * d - Math.sin(q) * u]; b.beam(...P(a - 0.1, y - 1.9), ...P(a + o, y - 0.05), 0.14, 0.18); } } };
/* a room of planks hung out round its head, with lights all along it */
function hung(K, T, y, hh, o, r) {
  const { b, t } = K, { n, a, x, z } = T, q = a + o; b.ink(FRAME, M.grain, 0.03); brackets(K, n, a, o, y, n === 4 ? 6 : 3); drum(b, n, a, q, y - 0.12, y - 0.1, 0.4, 0.45); b.ink(OAK, M.board, 0.05); drum(b, n, q, q, y - 0.1, y + hh, 0.88, 1); b.ink(FRAME, M.grain, 0.03); drum(b, n, q, q + 0.12, y - 0.1, y - 0.1, 0.5, 0.5); drum(b, n, q + 0.12, q + 0.12, y - 0.1, y + 0.25); drum(b, n, q + 0.1, q + 0.1, y + hh * 0.36, y + hh * 0.36 + 0.2); stand(K, n, q, y - 0.1, y + hh);
  const W = q * Math.tan(PI / n), m = n === 4 ? 6 : 3; for (let i = 0; i < n; i++) { const e = i / n * PI * 2, s = Math.sin(e), c = Math.cos(e), P = (u, Y, d) => [s * (q + d) + c * u, Y, c * (q + d) - s * u]; for (let k = 0; k < m; k++) { const u = lerp(-W, W, (k + 0.5) / m), w = 0.42, y0 = y + hh * 0.42, y1 = y + hh * 0.86, lit = r() < 0.75; b.flag = lit ? 30 + Math.floor(r() * 200) : 0; b.ink(lit ? 0xffa040 : 0x0a0c10, lit ? M.window : M.pane, 0).quad(...P(u - w, y0, 0.03), ...P(u + w, y0, 0.03), ...P(u + w, y1, 0.03), ...P(u - w, y1, 0.03)); b.flag = 0; }
    for (let k = 0; k <= m; k++) { const u = lerp(-W, W, k / m); b.ink(FRAME, M.grain, 0.03).beam(...P(u, y, 0.04), ...P(u, y + hh, 0.04), 0.13); } }
  return q;
}
const HATS = {
  boards(K, T, r) { const hh = T.n === 4 ? 4.6 : 3.4, o = T.n === 4 ? 1.3 : 0.9, q = hung(K, T, T.h, hh, o, r); cap(K, T.n, q + 1.2, T.h + hh, T.n === 4 ? 17 : 11, r, { cover: 0.78 }); },
  cone(K, T, r) { const { b } = K, { a, h, n } = T; course(b, n, a, h - 0.8, 0.5, 0.6); cap(K, n, a + 1.4, h, 15, r, { cover: 0.72 }); },
  /* a walk behind teeth of stone, and out of the middle of it a slender turret of timber */
  crown(K, T, r) {
    const { b } = K, { a, h, n } = T, o = 0.9, q = a + o, W = q * Math.tan(PI / n); b.ink(PALE, M.plain, 0.03); brackets(K, n, a, o, h, n === 4 ? 6 : 2); b.ink(TONE[T.tone], M.block, 0.03); drum(b, n, a, q, h - 0.1, h - 0.08, 0.4, 0.5); drum(b, n, q, q, h - 0.1, h + 1.1, 0.9, 1); drum(b, n, q - 0.7, q - 0.7, h + 0.2, h + 0.21); b.ink(SNOW, M.snow, 0.01); drum(b, n, q - 0.6, 0.01, h + 0.35, h + 0.36, 0.95, 1);
    for (let i = 0; i < n; i++) { const e = i / n * PI * 2, s = Math.sin(e), c = Math.cos(e), P = (u, Y, d) => [s * (q + d) + c * u, Y, c * (q + d) - s * u]; b.ink(TONE[T.tone], M.block, 0.03).quad(...P(W, h + 0.2, -0.7), ...P(-W, h + 0.2, -0.7), ...P(-W, h + 1.1, -0.7), ...P(W, h + 1.1, -0.7), 0.6, 0.8); b.ink(SNOW, M.snow, 0.01).quad(...P(-W, h + 1.14, 0), ...P(W, h + 1.14, 0), ...P(W - 0.6, h + 1.2, -0.7), ...P(-W + 0.6, h + 1.2, -0.7)); const m = n === 4 ? 4 : 2; for (let k = 0; k < m; k++) { const u = lerp(-W, W, (k + 0.5) / m), w = W / m * 0.52, B = (u0, u1, y0, y1, d0, d1) => { b.quad(...P(u0, y0, d1), ...P(u1, y0, d1), ...P(u1, y1, d1), ...P(u0, y1, d1), 0.9, 1).quad(...P(u1, y0, d0), ...P(u0, y0, d0), ...P(u0, y1, d0), ...P(u1, y1, d0), 0.8, 0.9).quad(...P(u1, y0, d1), ...P(u1, y0, d0), ...P(u1, y1, d0), ...P(u1, y1, d1)).quad(...P(u0, y0, d0), ...P(u0, y0, d1), ...P(u0, y1, d1), ...P(u0, y1, d0)).quad(...P(u0, y1, d1), ...P(u1, y1, d1), ...P(u1, y1, d0), ...P(u0, y1, d0)); }; b.ink(TONE[T.tone], M.block, 0.05); B(u - w, u + w, h + 1.1, h + 2.5, -0.7, 0); b.ink(SNOW, M.snow, 0.01); B(u - w - 0.04, u + w + 0.04, h + 2.5, h + 2.72, -0.74, 0.04); } }
    const R = Math.ceil(q); K.hold(-q, q, -q, q, h + 0.36); stand(K, n, q - 0.05, h - 0.1, h + 0.25); if (n === 4) for (let f = 0; f < 4; f++) { side(K, T.x, T.z, f, q); K.hard(-W, W, h, h + 2.0, -0.7, 0); } K.at(T.x, T.z, 0);
    const i = a * 0.52, up = n === 4 ? 9 : 5; b.ink(OAK, M.board, 0.05); drum(b, n, i, i, h + 0.3, h + up); b.ink(FRAME, M.grain, 0.03); drum(b, n, i + 0.12, i + 0.12, h + up - 2.6, h + up - 2.3); stand(K, n, i, h, h + up); for (let f = 0; f < 4; f++) { side(K, T.x, T.z, f, i); b.flag = 60 + f * 30; b.ink(0xffa040, M.window, 0).F(-0.5, 0.5, h + up - 2.1, h + up - 0.5, 0.04); b.flag = 0; } K.at(T.x, T.z, 0); cap(K, n, i + 1.0, h + up, n === 4 ? 13 : 8, r, { cover: 0.8 }); },
  /* a hall's own roof set on a tower, its gable to the water, a beast at each end */
  gable(K, T, r) { const { b } = K, { a, h, x, z } = T, q = hung(K, T, h, 3.8, 0.8, r), y = h + 3.8, rise = q * 1.75; gable(K, { xc: x, hw: q, y, rise, z0: z - q, z1: z + q, over: 0.9, end: 0.9, cover: 0.84, r }); for (const f of [0, 2]) { side(K, x, z, f, q); b.ink(TAR, M.board, 0.03).tri(-q, y, 0, q, y, 0, 0, y + rise - 0.1, 0); b.ink(FRAME, M.grain).box(-q, q, y - 0.2, y + 0.2, 0, 0.2, OUT).box(-0.16, 0.16, y, y + rise - 0.5, 0, 0.16, ROUND); for (const u of [-1.6, 1.6]) { b.flag = 90 + u * 20; b.ink(0xffa040, M.window, 0).F(u - 0.5, u + 0.5, y + 1.4, y + 3.6, 0.04); b.flag = 0; } } K.at(x, z, 0); beast(b, y + rise - 0.3, q + 0.4, 0.9); K.at(x, z, 2); beast(b, y + rise - 0.3, q + 0.4, 0.9); },
  /* the light: a fire in an open crown of eight stone posts, under a roof of its own. Ships come in by it */
  light(K, T, r) {
    const { b } = K, { a, h, n } = T, q = hung(K, T, h, 3.4, 1.0, r), y = h + 3.4, W = 3.9; b.ink(PALE, M.plain, 0.03); drum(b, n, q, q + 0.7, y - 0.1, y + 0.15, 0.5, 0.6); drum(b, n, q + 0.7, q + 0.7, y + 0.15, y + 0.5); b.ink(SNOW, M.snow, 0.01); drum(b, n, q + 0.7, 0.01, y + 0.5, y + 0.52, 0.95, 1); K.hold(-q, q, -q, q, y + 0.52); stand(K, n, q + 0.4, y - 0.1, y + 0.4);
    b.ink(TONE[1], M.block, 0.03); drum(b, n, W, W, y + 0.5, y + 1.7, 0.9, 1, true); stand(K, n, W, y, y + 1.6); for (let i = 0; i < n; i++) { const e = (i + 0.5) / n * PI * 2, X = Math.sin(e) * (W + 0.15), Z = Math.cos(e) * (W + 0.15); b.ink(PALE, M.plain, 0.03).drum(X, y + 1.5, Z, 0.42, 0.36, 5.4, 6); K.round(X, Z, 0.42, y + 1, y + 7); }
    b.ink(IRON, M.iron).drum(0, y + 1.7, 0, 1.1, 2.1, 1.3, 12, false); b.ink(0xff6a1c, M.fire, 0.05).drum(0, y + 2.4, 0, 1.6, 1.9, 0.5, 10); for (let i = 0; i < 9; i++) { const e = i * 2.4, d = i ? 0.95 : 0; b.ink(i & 1 ? 0xff8a2a : 0xffc060, M.fire, 0.05).drum(Math.cos(e) * d, y + 2.8, Math.sin(e) * d, 0.75, 0, 2.6 + (i % 3) * 0.6, 6); }
    K.fires.push({ ...K.world(0, y + 3.4, 0), r: 1 }); cap(K, n, W + 1.6, y + 6.9, 11.5, r, { cover: 0.7, spike: 3 }); },
};
