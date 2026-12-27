/* global THREE */
/* What stands along the Avenue (Session 3719): the clipped limes, the banners' masts, the kiosks, and the signs over the doors
   that piece 20 will open. The leaves are cards on the region's own leaf and stand near by only; the clipped green inside
   them is there from any distance */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { C, lathe, greenMaterial } from './coast-gardens-kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* limes on tall clean stems, their heads clipped to a box with its corners taken off */
export function limes(m, near, at, y) {
  const B = new Mesher(37191), F = new Mesher(37192); B.at(0, 0, 0); F.at(0, 0, 0);
  B.ink(C.light, SURF.plain, 0.04); for (const s of [-1, 1]) { B.box(0, 0.09, s * 0.95, 1.05, 0.09, 0.1); B.box(s * 0.95, 0.09, 0, 0.1, 0.09, 0.85); } B.ink(C.iron, SURF.plain, 0.03); for (let i = -4; i <= 4; i++) B.box(i * 0.19, 0.1, 0, 0.045, 0.02, 0.85); B.box(0, 0.11, 0, 0.85, 0.015, 0.05);
  lathe(B.ink(0x6b5c47, SURF.wood, 0.06), 0, 0, 0, [[0.24, 0], [0.17, 0.4], [0.14, 2.0], [0.12, 3.6]], 7);
  const head = [[0, 0], [1.25, 0.12], [1.5, 0.5], [1.52, 2.5], [1.25, 2.95], [0, 3.05]]; lathe(F.ink(0x4d6c2e, 0, 0.12), 0, 3.05, 0, head, 8, 0.5);
  const puffs = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [q, k] of [[3.75, 1], [5.35, 0.95]]) puffs.push({ c: V(a * 0.78 * k, q, b * 0.78 * k), r: V(0.92, 0.9, 0.92), dense: 34 });
  const crown = crownGeo(puffs, rng('coast:avenue:lime'), [[0.075, 0.15, 0.032], [0.095, 0.18, 0.04], [0.06, 0.125, 0.03], [0.12, 0.2, 0.05]], 0.44), X = new THREE.Matrix4();
  const put = (geo, mat, name, to) => { const I = new THREE.InstancedMesh(geo, mat, at.length); at.forEach(([x, z], i) => { const k = 0.95 + 0.1 * ((i * 0.618) % 1); X.makeRotationY(Math.floor(i * 2.7) * Math.PI / 2); X.scale(V(1, k, 1)).setPosition(x, y, z); I.setMatrixAt(i, X); }); I.castShadow = I.receiveShadow = true; I.name = name; I.computeBoundingSphere(); to.add(I); };
  put(B.mesh('b').geometry, kitMaterial(), 'coast:avenue:limes', near); put(crown, G.flora.made.leafMats.small, 'coast:avenue:leaves', near);
  for (const [x, z] of at) { lathe(m.v.ink(0x4d6c2e, 0, 0.14), x, y + 3.05, z, head, 8, 0.5); lathe(m.f.ink(0x6b5c47, 0, 0.05), x, y, z, [[0.2, 0], [0.14, 3.2]], 4); m.zone.circle(x, z, 0.2, y - 0.5, y + 3.2); m.zone.box(x, z, 1.35, 1.35, 0, y + 3.1, y + 5.9); m.zone.floor(x, z, 1.35, 1.35, 0, y + 5.9); }
  return at.length;
}
/* a gilt-headed mast and its long cloth: the Crown's red, edged with gold */
export function banner(m, x, y, z, h) {
  m.s.ink(C.light, SURF.plain, 0.03).box(x, y + 0.35, z, 0.5, 0.35, 0.5, 0, 0.8, 2); m.zone.box(x, z, 0.5, 0.5, 0, y - 0.3, y + 0.7); m.zone.floor(x, z, 0.5, 0.5, 0, y + 0.7); const D = m.s; lathe(D.ink(0x6e2a26, SURF.wood, 0.03), x, y + 0.7, z, [[0.14, 0], [0.08, h]], 7); m.zone.circle(x, z, 0.13, y, y + h); lathe(D.ink(C.gilt, SURF.plain, 0.03), x, y + 0.7 + h, z, [[0.1, 0], [0.24, 0.25], [0, 0.75]], 7);
  D.ink(C.gilt, SURF.plain, 0.03).box(x, y + h - 0.1, z, 0.95, 0.045, 0.045); const cloth = (hex, a, b, t, d) => D.ink(hex, SURF.cloth, 0.03).box(x, (t + b) / 2, z, a, (t - b) / 2, d); cloth(0x9e2b26, 0.82, y + h - 4.6, y + h - 0.15, 0.025); cloth(C.gilt, 0.82, y + h - 4.75, y + h - 4.6, 0.03); cloth(C.gilt, 0.36, y + h - 2.6, y + h - 1.9, 0.032); cloth(C.gilt, 0.16, y + h - 3.0, y + h - 1.5, 0.033);
}
/* a round fruit, turned by `t`: sixty small faces lit as a ball, open where it lies (Session 3797: they were pointed) */
const BALL = (() => { const t = Math.atan(0.5), P = [[0, 1, 0]]; for (const up of [1, -1]) for (let i = 0; i < 5; i++) { const b = (i + (up < 0 ? 0.5 : 0)) / 5 * Math.PI * 2; P.push([Math.cos(b) * Math.cos(t), up * Math.sin(t), Math.sin(b) * Math.cos(t)]); } const F = []; for (let i = 0; i < 5; i++) { const n = (i + 1) % 5; F.push([0, n + 1, i + 1], [i + 1, n + 1, i + 6], [n + 1, n + 6, i + 6]); } const mid = (a, b) => { const m = [0, 1, 2].map((k) => a[k] + b[k]), l = Math.hypot(...m); return m.map((v) => v / l); }; return F.flatMap((f) => { const [a, b, c] = f.map((i) => P[i]), d = mid(a, b), e = mid(b, c), g = mid(c, a); return [a, d, g, d, b, e, g, e, c, d, e, g]; }); })();
function round(M, x, y, z, r, k, t) {
  const c = M.col, C0 = Math.cos(t), S0 = Math.sin(t); for (const [a, b, d] of BALL) { const nx = a * C0 - d * S0, nz = a * S0 + d * C0, q = k * (0.8 + 0.2 * b); M.corner(x + nx * r, y + b * r, z + nz * r, nx, b, nz, c.r * q, c.g * q, c.b * q); }
}
/* a kiosk: six sides, a striped roof, a counter all round it and room inside for whoever keeps it (Session 3797: the counter was one slab
   from side to side, and its keeper stood up through the middle of it). What it sells is laid out on the counter */
const STRIPES = [[0xa8473a, 0xe6d8b8], [0x3f6a74, 0xe6d8b8], [0x6a7d3c, 0xe6d8b8], [0xb98636, 0xe6d8b8]];
export function kiosk(m, x, y, z, s, k) {
  const D = m.d, S = m.s, col = STRIPES[k], N = 12, R = 1.95, r = 1.35, out = r + 0.18, inn = 0.86, wall = 1.02, at = (i, q, h) => [x + Math.cos(i / 6 * Math.PI * 2) * q, y + h, z + Math.sin(i / 6 * Math.PI * 2) * q];
  for (let i = 0; i < 6; i++) {
    S.ink(0x54664f, SURF.wood, 0.05); S.quad(at(i + 1, r, 0), at(i, r, 0), at(i, r, 1.05), at(i + 1, r, 1.05)); S.quad(at(i, wall, 0), at(i + 1, wall, 0), at(i + 1, wall, 1.05), at(i, wall, 1.05), 0.5, 0.5, 0.8, 0.8);
    S.ink(C.light, SURF.plain, 0.03); S.quad(at(i + 1, out, 1.13), at(i, out, 1.13), at(i, inn, 1.13), at(i + 1, inn, 1.13)); S.quad(at(i, out, 1.05), at(i + 1, out, 1.05), at(i + 1, inn, 1.05), at(i, inn, 1.05), 0.5, 0.5, 0.5, 0.5); S.quad(at(i + 1, out, 1.05), at(i, out, 1.05), at(i, out, 1.13), at(i + 1, out, 1.13)); S.quad(at(i, inn, 1.05), at(i + 1, inn, 1.05), at(i + 1, inn, 1.13), at(i, inn, 1.13), 0.7, 0.7, 0.7, 0.7);
    const a = (i + 0.5) / 6 * Math.PI * 2, mid = (wall + r) / 2 * 0.866, X = x + Math.cos(a) * mid, Z = z + Math.sin(a) * mid, hx = (r - wall) / 2 * 0.866 + 0.03, hz = r / 2; m.zone.box(X, Z, hx, hz, -a, y - 0.3, y + 1.1); m.zone.floor(X, Z, hx + 0.08, hz, -a, y + 1.13, true);
  }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; S.ink(0x54664f, SURF.wood, 0.05).box(x + Math.cos(a) * r * 0.92, y + 1.8, z + Math.sin(a) * r * 0.92, 0.06, 0.75, 0.06, -a); m.zone.circle(x + Math.cos(a) * r * 0.92, z + Math.sin(a) * r * 0.92, 0.07, y, y + 2.5); }
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, p = (t, q, h) => [x + Math.cos(t) * q, y + h, z + Math.sin(t) * q]; S.ink(col[i % 2], SURF.cloth, 0.03); S.quad(p(b, R, 2.45), p(a, R, 2.45), p(a, 0.12, 3.5), p(b, 0.12, 3.5), 0.9, 0.9, 1, 1); S.quad(p(a, R, 2.45), p(b, R, 2.45), p(b, 0.12, 3.5), p(a, 0.12, 3.5), 0.5, 0.5, 0.5, 0.5); S.quad(p(b, R, 2.2), p(a, R, 2.2), p(a, R, 2.45), p(b, R, 2.45)); S.quad(p(a, R, 2.2), p(b, R, 2.2), p(b, R, 2.45), p(a, R, 2.45), 0.6, 0.6, 0.6, 0.6); }
  lathe(S.ink(C.gilt, SURF.plain, 0.03), x, y + 3.45, z, [[0.12, 0], [0.18, 0.2], [0, 0.55]], 7); m.zone.floor(x, z, 1.3, 1.3, 0, y + 2.9, true);
  const G4 = rng('coast:avenue:kiosk' + k); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.2, X = x + Math.cos(a) * r * 0.85, Z = z + Math.sin(a) * r * 0.85, Y = y + 1.13; if (k === 0) { lathe(D.ink(C.clay, SURF.plain, 0.1), X, Y, Z, [[0.09, 0], [0.13, 0.2], [0.1, 0.2]], 6); lathe(m.v.ink([0xb2404a, 0xe6d3a8, 0xd98a94, 0x6a5aa8][i % 4], 0, 0.3), X, Y + 0.18, Z, [[0.05, 0], [0.2, 0.14], [0.12, 0.3], [0, 0.34]], 6); } else if (k === 1) { D.ink(0x8a6d48, SURF.wood, 0.05).box(X, Y + 0.07, Z, 0.17, 0.07, 0.17, -a); for (let j = 0; j < 5; j++) { const u = j < 4 ? (j % 2 ? 1 : -1) * 0.077 : 0, w = j < 4 ? (j > 1 ? 1 : -1) * 0.077 : 0, q = 0.95 + G4() * 0.1; round(D.ink([0xe8851c, 0xe0b52a, 0xa33a2a][i % 3], SURF.plain, 0), X + u * Math.cos(a) - w * Math.sin(a), Y + (j < 4 ? 0.2 : 0.305), Z + u * Math.sin(a) + w * Math.cos(a), 0.078 * q, 0.88 + G4() * 0.12, G4() * 6); } } else if (k === 2) D.ink([0x7a3a34, 0x36536a, 0x5a6a3a][i % 3], SURF.cloth, 0.06).box(X, Y + 0.1 + 0.05 * (i % 2), Z, 0.12, 0.1 + 0.05 * (i % 2), 0.16, -a); else lathe(D.ink([0xc48a42, 0xb87834][i % 2], SURF.plain, 0.1), X, Y, Z, [[0.08, 0], [0.16, 0.06], [0.1, 0.14], [0, 0.16]], 7); }
}
/* a sign: a board out from the wall on an iron arm, with a picture and no word; and what else marks the door */
export function sign(m, id, x, F, z, s, w) {
  const S = m.s, D = m.d, y = F + 4.9, o = -s, zc = z + o * 1.15, bx = x + w / 2 - 0.5; if (id !== 'herald') {
    S.ink(C.iron, SURF.plain, 0.02).box(bx, y + 0.95, z + o * 0.95, 0.03, 0.03, 0.95).box(bx, y + 1.2, z + o * 0.3, 0.025, 0.25, 0.025); S.ink(id === 'inn' ? 0x2f4a5c : 0x4c3a2a, SURF.wood, 0.03).box(bx, y + 0.35, zc, 0.05, 0.52, 0.62); S.ink(C.gilt, SURF.plain, 0.03); for (const e of [-1, 1]) { S.box(bx, y + 0.35 + e * 0.53, zc, 0.07, 0.03, 0.66); S.box(bx, y + 0.35, zc + e * 0.63, 0.07, 0.56, 0.03); }
    for (const f of [-1, 1]) { const X = bx + f * 0.07, b = (hex, dz, dy, hz, hy) => S.ink(hex, SURF.plain, 0.02).box(X, y + 0.35 + dy, zc + dz, 0.02, hy, hz);
      if (id === 'inn') { b(C.gilt, 0, -0.05, 0.42, 0.06); b(C.gilt, -0.4, 0.05, 0.04, 0.25); b(C.gilt, 0.4, -0.05, 0.04, 0.16); b(0xe6d8b8, -0.22, 0.07, 0.13, 0.06); b(C.gilt, 0.2, 0.3, 0.07, 0.07); }
      else if (id === 'draper') { b(0xa8473a, -0.25, 0, 0.09, 0.32); b(0xe6d8b8, 0, 0, 0.09, 0.32); b(0x4f7d8a, 0.25, 0, 0.09, 0.32); }
      else if (id === 'physic') { b(0x7fb08a, 0, -0.14, 0.24, 0.18); b(0x7fb08a, 0, 0.14, 0.08, 0.14); b(C.gilt, 0, 0.32, 0.12, 0.04); }
      else { b(0xc48a42, 0, -0.05, 0.36, 0.13); b(0xc48a42, 0, 0.08, 0.24, 0.08); b(0x8a5a26, -0.14, 0.05, 0.02, 0.1); b(0x8a5a26, 0.14, 0.05, 0.02, 0.1); } } }
  if (id === 'inn') for (const e of [-1, 1]) { const X = x + e * 2.4; S.ink(C.iron, SURF.plain, 0.02).box(X, y - 0.9, z + o * 0.3, 0.025, 0.025, 0.3).drum(X, y - 1.0, z + o * 0.55, 0.16, 0.02, 0.18, 6, false); S.ink(0xffd9a0, SURF.window, 0.02).drum(X, y - 1.4, z + o * 0.55, 0.1, 0.16, 0.4, 6); }
  if (id === 'herald') { const by = F + 12; for (const e of [-1, 1]) { const X = x + e * (w / 2 - 1.1); S.ink(C.gilt, SURF.plain, 0.03).box(X, by, z + o * 0.45, 0.62, 0.05, 0.05); S.ink(0x2f4a7c, SURF.cloth, 0.03).box(X, by - 2.4, z + o * 0.45, 0.55, 2.4, 0.03); S.ink(C.gilt, SURF.plain, 0.03).box(X, by - 4.85, z + o * 0.45, 0.55, 0.07, 0.035).box(X, by - 2.0, z + o * 0.45, 0.24, 0.32, 0.04); } S.ink(C.gilt, SURF.plain, 0.03).box(x, F + 5.4, z + o * 0.12, 0.62, 0.7, 0.1); S.ink(0x2f4a7c, SURF.plain, 0.03).box(x, F + 5.4, z + o * 0.2, 0.48, 0.56, 0.08); S.ink(C.gilt, SURF.plain, 0.03).box(x, F + 5.4, z + o * 0.27, 0.08, 0.4, 0.05).box(x, F + 5.55, z + o * 0.27, 0.3, 0.07, 0.05); }
}
