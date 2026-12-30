/* global THREE */
/* The hollow under the iron mine, built (Session 4015): its rock, its ledges and stairs, the blade in the middle of it, and the old room they broke through into. Its numbers and
   its ground: mark-mine-plan.js. What moves in it: mark-mine-works.js. Its light is lamplight laid on its corners once (ironhaven-rooms-light.js), because no day has been down here */
import { RoomMesher, finish, surface, SURF } from './ironhaven-rooms-light.js';
import { crystal, adamant, bedrock, worn, swell } from './mark-mine-crystal.js';
import * as P from './mark-mine-plan.js';
import { shutters } from './mark-mine-hole.js';

const { FOOT, GALLERY, SHELF, LEDGE, CAGE, ROOM, PASS, OLD, STAIRS, DECK, SPUR } = P, TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k, frac = (v) => v - Math.floor(v), hash = (a, b = 0, c = 0) => frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453);
const ROCK = [0x3f4146, 0x4a4b51, 0x55565d, 0x38393e], RUST = [0x52443f, 0x5a4841, 0x4b3f3c], TIMBER = [0x52463a, 0x453a30, 0x5c4f42], IRON = 0x3a3a3e, OLDST = [0x8b8c90, 0x7e8086, 0x97989b];
export const GREEN = [0x2f6650, 0x43806a, 0x1f4a3b, 0x568f78];
export const rock = surface('markmine'); export { adamant, bedrock };

/* where the lamps hang: [x, y, z, strength, reach]. Each is drawn, and lights what it can reach. EVERY ONE IS HELD (his note, 29 Dec 2026: "random floating lanterns"; Session 4092): by what `HELD` says, by its place in
   this list; `node tools/hang.mjs mark-mine` counts them */
export const LAMPS = [
  [5.2, 1.6, 18.4, 34, 26], [-10, 3.4, 12.4, 22, 22], [12.6, 3.2, 12.2, 22, 22], [-26, 3.4, 17, 24, 20], [23.6, 2.6, 12.6, 18, 20], [8.4, 3, 21.8, 10, 12],
  [27.2, -3.6, 2, 14, 18], [14.4, -9, -11.6, 26, 24], [24, -8.6, -15, 16, 18], [8, -8.6, -7.4, 24, 20], [4, -13.4, -19.6, 16, 20],
  [-9, -19.6, -19.6, 16, 20], [-14.2, -20.8, -8, 24, 24], [-31.6, -20.6, -9.9, 18, 16], [-28, -20.8, 6.2, 16, 18], [-14, -30.4, 6.6, 20, 20],
  [9, -30.6, 8.6, 26, 22], [17, -30.6, -4, 24, 20], [-6, -30.6, -13, 24, 20], [2.4, -31, -22.6, 16, 14], [-2.6, -32.2, -35.5, 5, 13], [-7.3, -31.4, -42, 4, 13], [-20, -23.2, -43.6, 9, 13], [-36.6, -14.6, -44.6, 9, 11],
  [1.7, 28, 18, 6, 9], [1.7, 20.5, 18, 6, 9],
];
/* a face given by its corners and the side it is seen from */
export const seen = (M, a, b, c, d, n, ...k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; if (x * n[0] + y * n[1] + z * n[2] >= 0) M.quad(a, b, c, d, ...k); else M.quad(b, a, d, c, k[1] ?? 1, k[0] ?? 1, k[3] ?? 1, k[2] ?? 1); };
const inkRock = (M, s, rust = 0) => M.ink(hash(s, 3) < rust ? RUST[Math.floor(hash(s, 5) * 3)] : ROCK[Math.floor(hash(s) * 4)], SURF.plain, 0.12);
/* bare rock: its shape only. What colour it is, is worked out where it is drawn (`bedrock`, mark-mine-crystal.js), and its corners are worn round at the end (`worn`) */
export function crag(M, a, b, c, d, n) {
  M.ink(0x5b5c62, SURF.plain, 0); const one = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] >= 0 ? M.tri(p, q, r) : M.tri(p, r, q); };
  if (Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) < Math.hypot(b[0] - d[0], b[1] - d[1], b[2] - d[2])) { one(a, b, c); one(a, c, d); } else { one(a, b, d); one(b, c, d); }
}
/* a post, a rail or a beam from one place to another */
export function bar(M, a, b, r, hex = TIMBER[0], surf = SURF.wood) {
  M.ink(hex, surf, 0.1); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n = d.map((v) => v / l), k = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [n[1] * k[2] - n[2] * k[1], n[2] * k[0] - n[0] * k[2], n[0] * k[1] - n[1] * k[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const E = (e, s, t) => [0, 1, 2].map((i) => e[i] + (u[i] * s + v[i] * t) * r), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], m = (o) => u.map((q, i) => q * o[0] + v[i] * o[1]);
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; seen(M, E(a, ...p), E(a, ...q), E(b, ...q), E(b, ...p), m([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])); } for (const [e, s] of [[a, -1], [b, 1]]) seen(M, E(e, -1, -1), E(e, 1, -1), E(e, 1, 1), E(e, -1, 1), n.map((q) => q * s));
}

/* a wooden stair: a slope to walk, its treads, its strings, a rail on the side that is open and legs to the rock */
function stair(M, zone, { a, b, w }, open) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), ux = dx / L, uz = dz / L, px = -uz, pz = ux, n = Math.round((a[2] - b[2]) / 0.24), y = (k) => lerp(a[2], b[2], k), at = (k, s, h = 0) => [a[0] + dx * k + px * s, y(k) + h, a[1] + dz * k + pz * s];
  zone.floor(a[0] + dx / 2, a[1] + dz / 2, L / 2, w, yaw, (lx) => y(Math.min(1, Math.max(0, lx / L + 0.5))));
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, p = at(k, 0); M.ink(TIMBER[i % 3], SURF.wood, 0.12).box(p[0], y((i + 0.5) / n) - 0.05, p[2], L / n / 2 + 0.03, 0.05, w, yaw); }
  for (const s of [-1, 1]) bar(M, at(0, s * w, -0.28), at(1, s * w, -0.28), 0.13, TIMBER[1]);
  for (const s of open) {
    for (const h of [0.55, 1.05]) bar(M, at(0, s * (w - 0.05), h), at(1, s * (w - 0.05), h), 0.045, TIMBER[2]); const m = Math.round(L / 2); for (let i = 0; i <= m; i++) bar(M, at(i / m, s * (w - 0.05), -0.2), at(i / m, s * (w - 0.05), 1.1), 0.055, TIMBER[0]);
    for (let i = 0; i < m; i++) { const q = at((i + 0.5) / m, s * w), h0 = y((i + 0.5) / m); zone.box(q[0], q[2], L / m / 2, 0.06, yaw, h0 - 0.5, h0 + 1.05); }
  }
  const k = Math.round(L / 5); for (let i = 1; i < k; i++) for (const s of [-1, 1]) { const q = at(i / k, s * (w - 0.1), -0.3), g = P.level(q[0], q[2]); if (q[1] - g < 0.5) continue; bar(M, q, [q[0], g - 0.2, q[2]], 0.12, TIMBER[1]); zone.box(q[0], q[2], 0.14, 0.14, yaw, g - 1, q[1]); if (s < 0) { const r = at(i / k, w - 0.1, -0.3); bar(M, [q[0], lerp(g, q[1], 0.3), q[2]], [r[0], q[1] - 0.2, r[2]], 0.07, TIMBER[2]); } }
}
const rail = (M, zone, a, b, y) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.2)); for (const h of [0.55, 1.05]) bar(M, [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.045, TIMBER[2]); for (let i = 0; i <= n; i++) { const k = i / n; bar(M, [lerp(a[0], b[0], k), y - 0.3, lerp(a[1], b[1], k)], [lerp(a[0], b[0], k), y + 1.1, lerp(a[1], b[1], k)], 0.055, TIMBER[0]); } zone.wall(a[0], a[1], b[0], b[1], 0.12, y - 0.5, y + 1.05); };
export const lump = (M, x, y, z, r, s, rust = 0.2) => { const N = 6, p = (i, j) => { const a = i / N * TAU + s, e = [0, 0.75, 1, 0.6, 0][j] * r * (0.8 + 0.4 * hash(i % N, j, s)); return [x + Math.cos(a) * e, y + [-0.5, -0.3, 0.1, 0.55, 0.7][j] * r * 1.3, z + Math.sin(a) * e]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { inkRock(M, s + i * 3 + j * 17, rust); const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); seen(M, a, b, c, d, [(a[0] + b[0]) / 2 - x, (a[1] + d[1]) / 2 - y, (a[2] + b[2]) / 2 - z]); } };
const lamp = (M, x, y, z) => { M.ink(0xffc070, SURF.window, 0.02).box(x, y, z, 0.1, 0.14, 0.1); M.ink(IRON, SURF.plain, 0.05).box(x, y + 0.19, z, 0.15, 0.04, 0.15); M.box(x, y - 0.18, z, 0.13, 0.03, 0.13); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) M.box(x + a * 0.12, y, z + b * 0.12, 0.012, 0.17, 0.012); M.box(x, y + 0.32, z, 0.014, 0.11, 0.014); };
/* what holds it: a post with an arm, a bracket out of a wall, or a chain from over it */
const post = (M, zone, x, y, z, foot, px = x + 0.3, pz = z) => { bar(M, [px, foot - 0.2, pz], [px, y + 0.45, pz], 0.06, TIMBER[1]); const d = Math.hypot(x - px, z - pz), u = (x - px) / d, v = (z - pz) / d; bar(M, [px - u * 0.06, y + 0.4, pz - v * 0.06], [x + u * 0.05, y + 0.4, z + v * 0.05], 0.04, TIMBER[1]); zone.box(px, pz, 0.07, 0.07, 0, foot - 0.5, y + 0.45); };
const bracket = (M, x, y, z, wx, wz) => { bar(M, [wx, y + 0.4, wz], [x, y + 0.4, z], 0.022, IRON, SURF.plain); bar(M, [wx, y - 0.05, wz], [wx + (x - wx) * 0.6, y + 0.39, wz + (z - wz) * 0.6], 0.016, IRON, SURF.plain); };
const chain = (M, x, y, z, top) => bar(M, [x, y + 0.4, z], [x, top, z], 0.014, IRON, SURF.plain);

export function* hall(g, zone) {
  const M = new RoomMesher(4015, 0), W = new RoomMesher(4016, 2.4), A = new RoomMesher(4017, 0), out = { fires: [], glows: [], spots: [], chests: [], lamps: [] };
  /* ---------------- the rock round it, and the roof ---------------- */
  const N = 120, ROWS = 24, top = 6, wall = (i, j) => { const a = (i % N) / N * TAU, [x, z] = P.onRim(a), y = lerp(-35.4, top, j / ROWS), q = i % N, sw = (w, h, t) => { const m = Math.round(N / w), f = q / N * m; return swell(f, j / h, t) * (1 - Math.max(0, f - m + 1)) + swell(f - m, j / h, t) * Math.max(0, f - m + 1); }, k = 1.002 + 0.05 * sw(5, 3.4, 1) + 0.016 * sw(2, 1.4, 2) + (j === ROWS ? -0.01 : 0); return [x * k, y + (j && j < ROWS ? (hash(i % N, j, 2) - 0.5) * 0.5 : 0), z * k]; };
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < N; i++) {
    const a = wall(i, j), b = wall(i + 1, j), c = wall(i + 1, j + 1), d = wall(i, j + 1), mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, low = Math.min(...[[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([u, v]) => P.level(mx * 0.95 + u, mz * 0.95 + v))); if (d[1] < low - 0.6 && c[1] < low - 0.6) continue;
    if (Math.abs(mx) < 2.2 && mz < 0 && d[1] < FOOT + 5.2) continue;   /* where they broke through */
    if (mx < 0 && Math.abs(mz - P.TUN.z) < 2.4 && a[1] < GALLERY + 3.2 && d[1] > GALLERY - 0.2) continue;   /* and the first miners' tunnel */
    crag(M, a, b, c, d, [-mx, 0, -mz], mx < -20 && mz > 4 && a[1] > -4 ? 0.1 : 0.62);
  } yield;
  const RINGS = 10, over = (i, j) => { const a = (i % N) / N * TAU, [x, z] = P.onRim(a), k = 1 - j / RINGS; if (!j) return wall(i, ROWS); const e = j > 4 ? 4 : j > 2 ? 2 : 1, m = i % e; if (m) { const p = over(i - m, j), q = over(i - m + e, j); return p.map((v, o) => lerp(v, q[o], m / e)); } return [x * k, P.dome(x * k, z * k) + (swell(x * k / 5, z * k / 5, 3) - 0.35) * 1.7, z * k]; };
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < N; i += j > 4 ? 4 : j > 2 ? 2 : 1) { const s = j > 4 ? 4 : j > 2 ? 2 : 1, a = over(i, j), b = over(i + s, j), c = over(i + s, j + 1), d = over(i, j + 1); if ([a, b, c, d].some((q) => Math.abs(q[0] - CAGE.x) < 1.7 && Math.abs(q[2] - CAGE.z) < 1.7) || (Math.abs((a[0] + c[0]) / 2 - CAGE.x) < 1.6 && Math.abs((a[2] + c[2]) / 2 - CAGE.z) < 1.6)) continue; crag(M, a, b, c, d, [0, -1, 0]); }
  yield;
  /* ---------------- the floors, by squares, each at its own level, and the faces between them ---------------- */
  const S = 2, lv = (x, z) => P.level(x, z), H = (x, z) => { const l = lv(x, z); return l + (l === LEDGE || l === SHELF ? 0 : 0) + 0.0; };
  const strip = (f, x0, x1, z1, y, n = 2) => { for (let x = x0; x < x1 - 0.01; x += S) { const xb = Math.min(x1, x + S), a = f(x), b = f(xb); const m = Math.max(1, Math.round((z1((x + xb) / 2) - (a + b) / 2) / n)); for (let k = 0; k < m; k++) { const p = (X, e, t) => [X, y, lerp(e, z1(X), t)]; crag(M, p(x, a, k / m), p(xb, b, k / m), p(xb, b, (k + 1) / m), p(x, a, (k + 1) / m), [0, 1, 0], 0.9); } } };
  const south = (x) => { let z = RZ; for (let i = 0; i < 40 && P.rim(x, z) < 1.03; i++) z += 0.2; for (let i = 0; i < 160 && P.rim(x, z) > 1.03; i++) z -= 0.2; return z; }, RZ = P.RZ, north = (x) => -south2(x), south2 = (x) => { let z = RZ + 2; for (let i = 0; i < 170 && P.rim(x, -z) > 1.03; i++) z -= 0.2; return z; };
  strip(P.edgeA, -36.5, 36.5, south, LEDGE); strip((x) => north(x), 12.2, 36.5, (x) => P.edgeBz(x), SHELF); strip((x) => north(x), -36.5, -12, (x) => P.edgeCz(x), GALLERY); strip((x) => P.edgeCz(x) - 0.4, -36.5, -29.4, () => 6.5, GALLERY);
  for (let x = -36; x < 36; x += S) for (let z = -26; z < 12; z += S) { const l = lv(x + 1, z + 1); if (l !== LEDGE && l > FOOT - 1 && l < FOOT + 0.1 || lv(x, z) < GALLERY - 5 || lv(x + S, z + S) < GALLERY - 5) { const y = (a, b) => FOOT - 0.55 * Math.min(1, Math.max(0, (a - 19) / 5)) + (swell(a / 6, b / 6) - 1) * 0.05; crag(M, [x, y(x, z), z], [x + S, y(x + S, z), z], [x + S, y(x + S, z + S), z + S], [x, y(x, z + S), z + S], [0, 1, 0], 0.9); } }
  /* a face along a line of its edge, under a lip: a row of buttresses, the rock set back a hand from where a body stops */
  /* where two of them meet at a corner (`e0`, `e1`: the other's own way out) both end on the same line; and a lip under the floor's edge hides what the squares above do not reach */
  const face = (pts, y1, y0, nx, nz, e0, e1) => { const R = Math.max(2, Math.round((y1 - y0) / 1.7)), L = pts.length - 1; for (let i = 0; i < L; i++) for (let j = -1; j < R; j++) { const p = (q, i2, jj) => { const e = (i2 === 0 && e0) || (i2 === L && e1) || [0, 0], y = jj < 0 ? y1 - 0.02 : lerp(y1 - 0.02, y0, jj / R), s = jj < 0 ? 1.5 : jj ? 0.3 + 0.85 * swell(q[0] / 4 + q[1] / 4, jj / 2, y1) - 0.3 * (jj / R) : 0.02; return [q[0] - (nx + e[0]) * s, y, q[1] - (nz + e[1]) * s]; }; crag(M, p(pts[i], i, j), p(pts[i + 1], i + 1, j), p(pts[i + 1], i + 1, j + 1), p(pts[i], i, j + 1), j < 0 ? [0, 1, 0] : [nx, 0.1, nz]); } };
  const line = (a, b, f) => { const o = []; for (let v = a; v < b - 0.3; v += 2) o.push(f(v)); o.push(f(b)); return o; }, meet = (fx, fz, x, z) => { for (let i = 0; i < 9; i++) { x = fx(z); z = fz(x); } return [x, z]; };
  const B = meet(P.edgeBx, P.edgeBz, 12, -8), C = meet(P.edgeCx, P.edgeCz, -12, 3), D = [-29.4, 6.5], cz = P.edgeCz(-29.4);
  face(line(-36.5, 36.5, (x) => [x, P.edgeA(x)]), LEDGE, FOOT - 1, 0, -1);
  face([B, ...line(13.5, 36.5, (x) => [x, P.edgeBz(x)])], SHELF, FOOT - 1, 0, 1, [-1, 0]); face([...line(-26.5, -10, (z) => [P.edgeBx(z), z]), B], SHELF, FOOT - 1, -1, 0, null, [0, 1]);
  face([...line(-30.9, -13.6, (x) => [x, P.edgeCz(x)]), C], GALLERY, FOOT - 1, 0, 1, null, [1, 0]); face([...line(-26.5, 1.4, (z) => [P.edgeCx(z), z]), C], GALLERY, FOOT - 1, 1, 0, null, [0, 1]);
  face([[-36.5, 6.5], [-34, 6.5], [-31.6, 6.5], D], GALLERY, FOOT - 1, 0, 1, null, [1, 0]); face([[-29.4, cz - 1.5], [-29.4, cz + 0.8], D], GALLERY, FOOT - 1, 1, 0, null, [0, 1]);
  yield;
  /* loose rock at the feet of the walls, solid */
  for (let i = 0; i < 46; i++) { const a = hash(i, 1) * TAU, k = 0.8 + 0.16 * hash(i, 2), [x0, z0] = P.onRim(a), x = x0 * k, z = z0 * k, l = lv(x, z), r = 0.4 + hash(i, 4) * 0.9; if ((l === LEDGE && Math.abs(x) < 16) || STAIRS.some((s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.min(1.15, Math.max(-0.15, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - s.a[0] - dx * t, z - s.a[1] - dz * t) < 3.6; }) || Math.abs(x) < 5 && z < 0 || (l === LEDGE && x < -20) || (l === GALLERY && x < -28)) continue; lump(M, x, l + r * 0.3, z, r, i * 7); zone.circle(x, z, r * 0.95, l - 1, l + r * 1.2); }
  /* ---------------- the blade ---------------- */
  const F0 = FOOT - 1.5; crystal(A, zone, { at: [0, F0, 0], axis: [0.02, 1, 0.012], h: 11 - F0, r: 5.6, flat: 0.72, yaw: -0.5, seed: 4, head: [0.42, 0.74] });
  /* two that grew up its side */
  crystal(A, zone, { at: [-3.6, F0, -1.6], axis: [-0.035, 1, -0.03], h: 31, r: 3, flat: 0.8, yaw: 0.3, seed: 12, head: [0.6, 0.84] }); crystal(A, zone, { at: [0.6, F0, 3], axis: [0.01, 1, 0.045], h: 23, r: 2.5, flat: 0.8, yaw: 1.1, seed: 21, head: [0.6, 0.84] });
  /* the spur under the weight, broken off level */
  crystal(A, zone, { at: [SPUR.x, F0, SPUR.z], h: SPUR.top - F0, r: 2.5, flat: 0.9, yaw: 0.4, seed: 8, cut: true });
  for (const [x, z, h, r, lx, lz, s] of [[-5.4, 2.8, 17, 1.9, -0.16, 0.08, 5], [-3.2, -4.6, 11, 1.5, -0.12, -0.24, 6], [6.4, 3.4, 8.5, 1.3, 0.34, 0.2, 7], [1.2, 5.6, 6, 1.1, 0.08, 0.45, 9], [-7.8, -1.6, 5.5, 0.95, -0.55, -0.12, 10], [8.8, -1.2, 4.6, 0.85, 0.6, -0.08, 11], [2.2, -7, 5, 0.95, 0.15, -0.55, 12], [-6.6, -4.8, 3.6, 0.6, -0.6, -0.45, 13], [4.8, 5.4, 3.2, 0.55, 0.5, 0.75, 14], [6.8, -5.2, 3.4, 0.6, 0.6, -0.6, 15]]) crystal(A, zone, { at: [x, FOOT - 0.8, z], axis: [lx, 1, lz], h: h + 0.8, r, yaw: s, seed: s, cell: 3 });
  /* veins of it in the walls, each a row of points that stand out of the rock */
  for (const [a, y] of [[-0.45, -6], [0.35, -22], [2.5, -4], [3.5, -14], [4.4, -20], [5.35, -4], [1.15, 3.6]]) for (let i = 0; i < 6; i++) { const w = a + (i - 2.5) * 0.035, [x, z] = P.onRim(w), l = Math.hypot(x, z), h = y + (i - 2.5) * 0.9 + hash(i, a) * 1.2; for (const [q, t] of [[1, 0], [0.6, 0.35]]) crystal(A, null, { at: [x * 1.045 + t * z / l, h - t, z * 1.045 - t * x / l], axis: [-x / l + (hash(i, y, 4) - 0.5) * 0.9, 0.45 + 0.5 * hash(i, y), -z / l + (hash(i, y, 5) - 0.5) * 0.9], h: (2.6 + 1.6 * hash(i, y, 3)) * q, r: 0.34 * q + 0.1, seed: i * 3 + q * 7, cell: 9 }); }
  yield;
  /* ---------------- the timber: stairs, rails, the gantry ---------------- */
  stair(W, zone, STAIRS[0], [-1, 1]); stair(W, zone, STAIRS[1], [-1, 1]); stair(W, zone, STAIRS[2], [1]);
  rail(W, zone, [-36, P.edgeA(-36) + 0.4], [-3, 11.9], LEDGE); rail(W, zone, [3, 11.9], [23.6, 11.9], LEDGE); rail(W, zone, [-3, 11.9], [3, 11.9], LEDGE); rail(W, zone, [27.2, 11.9], [35, 11.9], LEDGE); rail(W, zone, [15.4, -8.7], [23.6, -8.7], SHELF); rail(W, zone, [27.2, -8.7], [35, -8.7], SHELF);
  { const { a, b, w, y } = DECK, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), n = Math.round(L / 0.32), at = (k, s) => [a[0] + dx * k - dz / L * s, a[1] + dz * k + dx / L * s]; zone.floor((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L / 2, w, yaw, y + 0.06); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n, 0); W.ink(TIMBER[i % 3], SURF.wood, 0.12).box(p[0], y, p[1], L / n / 2 - 0.012, 0.06, w, yaw); }
    for (const s of [-1, 1]) { const p = at(0, s * (w - 0.3)), q = at(1, s * (w - 0.3)); bar(W, [p[0], y - 0.22, p[1]], [q[0], y - 0.22, q[1]], 0.16, TIMBER[1]); const c = at(0.24, s * w), e = at(1, s * w); rail(W, zone, c, e, y); for (const k of [0.45, 0.95]) { const f = at(k, s * (w - 0.3)); bar(W, [f[0], y - 0.2, f[1]], [f[0], FOOT - 0.3, f[1]], 0.17, TIMBER[1]); zone.box(f[0], f[1], 0.18, 0.18, yaw, FOOT - 1, y - 0.1); }
      /* the gallows the weight hangs from */ const o = at(0.98, s * (w - 0.1)); bar(W, [o[0], y, o[1]], [SPUR.x - dz / L * s * 0.35, P.HEADTREE.y, SPUR.z + dx / L * s * 0.35], 0.16, TIMBER[0]); }
    const c = at(1, -w), d = at(1, w); rail(W, zone, c, d, y); for (const h of [0.25, 0.6]) { const p = at(lerp(0.98, 1.2, h), -w + 0.2), q = at(lerp(0.98, 1.2, h), w - 0.2); bar(W, [p[0], y + h * 10, p[1]], [q[0], y + h * 10, q[1]], 0.09, TIMBER[2]); } }
  /* the shaft: boards and frames, and the guides the cage runs between */
  { const { x, z } = CAGE, r = 1.72, y0 = P.dome(x, z) - 2.6; for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i < 10; i++) { const h0 = lerp(y0, 36, i / 10), h1 = lerp(y0, 36, (i + 1) / 10), c = [x + nx * r, z + nz * r], t = [nz * r, nx * r]; for (const [s, k] of [[1, 1], [-1, 1.12]]) { W.ink(TIMBER[i % 3], SURF.wood, 0.1); const e = (q) => [c[0] * 1 + nx * (k - 1) * r + t[0] * q * k, c[1] + nz * (k - 1) * r + t[1] * q * k], p = e(-1), q = e(1); seen(W, [p[0], h0, p[1]], [q[0], h0, q[1]], [q[0], h1, q[1]], [p[0], h1, p[1]], [-nx * s, 0, -nz * s]); } bar(W, [c[0] - nx * 0.06 - t[0], h0, c[1] - nz * 0.06 - t[1]], [c[0] - nx * 0.06 + t[0], h0, c[1] - nz * 0.06 + t[1]], 0.1, TIMBER[1]); }
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) zone.box(x + nx * (r + 0.4), z + nz * (r + 0.4), nx ? 0.4 : r + 0.8, nz ? 0.4 : r + 0.8, 0, y0, 60);
    for (const s of [-1, 1]) { bar(W, [x + s * 1.55, 0, z + 0.5], [x + s * 1.55, 36, z + 0.5], 0.08, TIMBER[1]); zone.box(x + s * 1.55, z + 0.5, 0.1, 0.1, 0, -1, y0); } }
  /* ---------------- the ledge: rails, tubs, the bench, the iron face ---------------- */
  for (const s of [-0.38, 0.38]) W.ink(IRON, SURF.plain, 0.05).box(-16, 0.05, P.RAIL + s, 15.5, 0.05, 0.045); for (let x = -31; x < -1; x += 0.9) W.ink(TIMBER[1], SURF.wood, 0.1).box(x, 0.0, P.RAIL, 0.11, 0.045, 0.7);
  { const { x, z } = P.BENCH; W.ink(TIMBER[0], SURF.wood, 0.1).box(x, 0.8, z, 1.25, 0.07, 0.5); for (const a of [-1, 1]) for (const b of [-1, 1]) W.box(x + a * 1.1, 0.37, z + b * 0.38, 0.07, 0.37, 0.07); W.ink(ROCK[1], SURF.stone, 0.08).box(x - 0.3, 0.93, z + 0.05, 0.34, 0.07, 0.28); zone.box(x, z, 1.25, 0.5, 0, -1, 0.9);
    crystal(A, null, { at: [x + 0.95, 0.84, z + 0.16], h: 0.44, r: 0.13, seed: 21 }); /* (off the block: that is where one is struck; mark-anvil.js, Session 4103) */ for (let i = 0; i < 9; i++) crystal(A, null, { at: [x + 0.25 + hash(i, 1) * 0.8, 0.86, z - 0.35 + hash(i, 2) * 0.7], h: (0.93 + hash(i, 3) * 0.16) - (0.86), r: 0.05, axis: [hash(i, 4) - 0.5, 1, hash(i, 5) - 0.5], seed: 30 + i }); for (let i = 0; i < 30; i++) crystal(A, null, { at: [x - 1.2 + hash(i, 7) * 2.6, 0, z - 1.5 + hash(i, 8) * 1.1], h: (0.05 + hash(i, 9) * 0.08) - (0), r: 0.05, axis: [hash(i, 4) * 2 - 1, 1, hash(i, 5) * 2 - 1], seed: 50 + i });
    /* the pieces she has made, on a rack behind her */
    bar(W, [x + 0.4, 0, z + 3], [x + 0.4, 1.9, z + 3], 0.06); bar(W, [x + 2.6, 0, z + 3], [x + 2.6, 1.9, z + 3], 0.06); bar(W, [x + 0.3, 1.5, z + 3], [x + 2.7, 1.5, z + 3], 0.05, TIMBER[2]); for (let i = 0; i < 4; i++) crystal(A, null, { at: [x + 0.75 + i * 0.5, 0.5, z + 2.86], h: (1.3 + 0.35 * hash(i, 6)) - (0.5), r: 0.06, axis: [0, 1, 0], seed: 90 + i }); zone.box(x + 1.5, z + 3, 1.2, 0.14, 0, -1, 1.9); }
  { const { x, z } = P.FIRE; W.ink(IRON, SURF.plain, 0.06).drum(x, 0, z, 0.3, 0.55, 0.75, 9); W.ink(0xff8a30, SURF.ember, 0.1).drum(x, 0.62, z, 0.48, 0.2, 0.2, 9); zone.circle(x, z, 0.55, -1, 0.9); out.fires.push({ x, y: 0.78, z, r: 0.42, baked: true }); }
  for (const [x, z, y] of [[-25, 19, 0], [-22.6, 20.4, 0], [16.2, 20.6, 0], [18, 19.4, 0], [28, -14.4, SHELF], [-20, -14, GALLERY]]) tub(W, zone, x, z, y, hash(x) * 3, true);
  for (let i = 0; i < 12; i++) { const z = 13 + i * 0.74, r = 0.4 + hash(i, 41) * 0.5, x = -36 * Math.cbrt(1 - (z / 26) ** 3) + 0.9 + hash(i, 40) * 0.8; if (z < 21) zone.circle(x, z, r * 0.9, -1, r); lump(M, x, r * 0.3, z, r, 200 + i, 0.8); }
  /* props along the rock where the roof was not trusted */
  for (const [x0, x1, z, y, h] of [[-24, -18, 22.4, 0, 6.4], [13.5, 19.5, 23, 0, 6], [18, 24, -20.6, SHELF, 5], [-25, -19, -20.4, GALLERY, 5]]) { bar(W, [x0, y - 0.3, z], [x0, y + h, z], 0.2); bar(W, [x1, y - 0.3, z], [x1, y + h, z], 0.2); bar(W, [x0 - 0.6, y + h, z], [x1 + 0.6, y + h, z], 0.24, TIMBER[1]); for (const x of [x0, x1]) zone.box(x, z, 0.22, 0.22, 0, y - 1, y + h); }
  yield;
  /* ---------------- the gallery: the first miners', and the tunnel that came down ---------------- */
  /* (mark-stones-tunnel.js: it is dug out again by whoever has stone's charge; Session 4046) */
  /* ---------------- the hole they broke, and the room behind it ---------------- */
  { const z0 = PASS.z1 - 1.6, z1 = PASS.z0 + 0.1, n = 4, p = (i, k) => { const z = lerp(z0, z1, k / n), q = [[-1.75, 0], [-2.05, 1.5], [-1.3, 2.9], [0, 3.3], [1.35, 2.85], [2.0, 1.4], [1.75, 0]][i], w = 0.22 * (hash(i, k, 77) - 0.3); return [q[0] * (1 + w), FOOT + q[1] * (1 + (q[1] ? w * 0.6 : 0)), z]; }; for (let k = 0; k < n; k++) { for (let i = 0; i < 6; i++) { crag(M, p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), [i < 2 ? 1 : i > 3 ? -1 : 0, i > 1 && i < 4 ? -1 : 0, 0]); } crag(M, [-2, FOOT, lerp(z0, z1, k / n)], [2, FOOT, lerp(z0, z1, k / n)], [2, FOOT, lerp(z0, z1, (k + 1) / n)], [-2, FOOT, lerp(z0, z1, (k + 1) / n)], [0, 1, 0]); }
    /* the wall of the hollow round the hole */
    for (let i = 0; i < 6; i++) { const R = [[-3.6, 0], [-3.8, 3], [-3, 6.2], [0, 6.4], [3, 6.2], [3.8, 3], [3.6, 0]], a = p(i, 0), b = p(i + 1, 0), c = R[i + 1], d = R[i]; crag(M, a, b, [c[0], FOOT + c[1], -26.3], [d[0], FOOT + d[1], -26.3], [0, 0, 1]); } }
  shutters(W, zone, bar, tub); old(M, zone, out);
  yield;
  /* ---------------- lamps ---------------- */
  const FEET = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 7: SHELF, 8: SHELF, 9: SHELF, 12: GALLERY, 13: GALLERY, 14: GALLERY, 15: FOOT, 16: FOOT, 17: FOOT, 18: FOOT, 19: FOOT };
  /* (the two stairs' stand on their outer strings; the old room's come out of its wall; the old stair's, a bracket and a chain; the two in the cage's shaft hang from its frame) */
  const HELD = { 6: (l) => post(W, zone, ...l, -5.6, 26.75, 2), 10: (l) => post(W, zone, ...l, -16.3, 4, -19.3), 11: (l) => post(W, zone, ...l, -22.4, -9, -19.3), 20: (l) => bracket(W, ...l, -2.6, -34.95), 21: (l) => bracket(W, ...l, -8.05, -42), 22: (l) => bracket(W, ...l, -20, -43.05), 23: (l) => chain(W, ...l, -13.45), 24: (l) => chain(W, ...l, 28.5), 25: (l) => chain(W, ...l, 21.15) };
  LAMPS.forEach(([x, y, z], i) => { if (!i) return; /* (the first is the fire's) */ lamp(W, x, y, z); if (HELD[i]) HELD[i]([x, y, z]); else post(W, zone, x, y, z, FEET[i]); });
  /* black water at the low end of the foot */
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(18, 20), new THREE.MeshBasicMaterial({ color: 0x07090b, transparent: true, opacity: 0.86, side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; w.position.set(29.5, FOOT - 0.3, 2); w.name = 'mark:mine:water'; g.add(w); }
  LAMPS.forEach(([x, y, z, p]) => out.glows.push({ x, y, z, r: 0.12, reach: 9 + p * 0.25, color: [1.15, 0.8, 0.5] }));
  const lamps = [...LAMPS.map(([x, y, z, p, reach]) => ({ x, y, z, p, reach })), { x: 0, y: 9, z: 8, p: 60, reach: 46 }, { x: -16, y: -12, z: 2, p: 60, reach: 42 }, { x: 18, y: -20, z: 3, p: 60, reach: 42 }, { x: 2, y: -26, z: -14, p: 34, reach: 34 }], occ = [[-36, FOOT - 1, 11.6, 36, -0.6, 27], [12.6, FOOT - 1, -27, 36, SHELF - 0.6, -8.6], [-36, FOOT - 1, -27, -12.6, GALLERY - 0.6, 2.6], [-3, FOOT - 1, -2, 3, 0, 2], [-40, FOOT - 1, -34.9, -2.1, 30, -27.5], [2.1, FOOT - 1, -34.9, 40, 30, -27.5], [-40, FOOT + 6.4, -50, 40, 30, -27.5]];
  worn(M); yield; const a = finish(M, 'mark:mine:rock', { lamps, panes: [], occ, base: [0.13, 0] }, bedrock); yield; const b = finish(W, 'mark:mine:timber', { lamps, panes: [], occ, base: [0.1, 0] }, rock); yield;
  const c = finish(A, 'mark:mine:blade', { lamps: [...lamps, { x: -9, y: -6, z: 9, p: 60, reach: 40 }, { x: 10, y: 4, z: 8, p: 50, reach: 40 }], panes: [], occ: [], base: [0.16, 0] }, adamant); for (const m of [a, b, c]) { m.castShadow = false; m.receiveShadow = false; g.add(m); }
  return out;
}

/* an iron tub for ore, on its wheels; `full` of what they dig */
export function tub(M, zone, x, z, y, yaw = 0, full) {
  M.at(x, y, z, yaw).ink(IRON, SURF.plain, 0.08); for (const s of [-1, 1]) { M.box(0, 0.62, s * 0.42, 0.72, 0.32, 0.04); M.box(s * 0.7, 0.62, 0, 0.04, 0.32, 0.42); for (const u of [-0.42, 0.42]) M.ink(0x2a2a2d, SURF.plain, 0.05).box(u, 0.16, s * 0.38, 0.15, 0.15, 0.04); M.ink(IRON, SURF.plain, 0.08); } M.box(0, 0.33, 0, 0.72, 0.04, 0.42); M.at(0, 0, 0);
  if (full) for (let i = 0; i < 6; i++) lump(M, x + (hash(i, x) - 0.5) * 0.7, y + 0.86, z + (hash(i, z) - 0.5) * 0.5, 0.2, i + x, 0.9);
  if (zone) zone.box(x, z, 0.76, 0.46, yaw, y - 1, y + 0.95);
}

/* dressed stone, a room fourteen metres by sixteen, that no miner of the Mark cut: great courses, four thick piers, and a stair out of its west side */
function old(M, zone, out) {
  const { x0, x1, z0, z1, h } = ROOM, Y = FOOT, ink = (s) => M.ink(OLDST[Math.floor(hash(s) * 3)], SURF.block, 0.07), Q = (a, b, c, d, n) => seen(M, a, b, c, d, n, 0.95, 0.95, 0.95, 0.95);
  const wallZ = (z, n, holes = []) => { for (let x = x0; x < x1; x += 2) for (let j = 0; j < 3; j++) { if (holes.some(([a, b, t]) => x + 0.1 >= a && x + 1.9 <= b && j * 2 < t)) continue; ink(x + j * 7 + z); Q([x, Y + j * 2, z], [x + 2, Y + j * 2, z], [x + 2, Y + j * 2 + 2, z], [x, Y + j * 2 + 2, z], [0, 0, n]); } };
  wallZ(z1, -1, [[-2, 2, 4]]); wallZ(z0, 1);
  /* the broken edge of the hole in it */
  for (const [x, y, r] of [[-1.9, 0.4, 0.5], [1.95, 0.5, 0.55], [-2.1, 3.7, 0.5], [2.0, 3.6, 0.6], [0.6, 4.1, 0.6], [-0.8, 4.0, 0.5]]) lump(M, x, Y + y, z1 + 0.15, r, x * 7 + y, 0);
  for (const [x, n] of [[x1, -1], [x0, 1]]) for (let z = z0; z < z1; z += 2) for (let j = 0; j < 3; j++) { ink(z * 3 + j + x); if (n > 0 && z + 2 > OLD.z0 && z < OLD.z1) { const a = Math.max(z, z0), b = z + 2, t = Y + 3.5; if (j === 2) Q([x, Y + 4, a], [x, Y + 4, b], [x, Y + 6, b], [x, Y + 6, a], [n, 0, 0]); else { for (const [p, q] of [[a, Math.min(b, OLD.z0)], [Math.max(a, OLD.z1), b]]) if (q > p) Q([x, Y + j * 2, p], [x, Y + j * 2, q], [x, Y + j * 2 + 2, q], [x, Y + j * 2 + 2, p], [n, 0, 0]); if (j === 1) Q([x, t, Math.max(a, OLD.z0)], [x, t, Math.min(b, OLD.z1)], [x, Y + 4, Math.min(b, OLD.z1)], [x, Y + 4, Math.max(a, OLD.z0)], [n, 0, 0]); } } else Q([x, Y + j * 2, z], [x, Y + j * 2, z + 2], [x, Y + j * 2 + 2, z + 2], [x, Y + j * 2 + 2, z], [n, 0, 0]); }
  for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) { M.ink(OLDST[Math.floor(hash(x, z) * 3)], SURF.slab, 0.08); seen(M, [x, Y, z], [x + 2, Y, z], [x + 2, Y, z + 2], [x, Y, z + 2], [0, 1, 0]); ink(x * 5 + z); Q([x, Y + h, z], [x + 2, Y + h, z], [x + 2, Y + h, z + 2], [x, Y + h, z + 2], [0, -1, 0]); }
  for (const x of [-4.6, 4.6]) for (const z of [-45.4, -38.8]) { ink(x + z); M.box(x, Y + 0.35, z, 0.95, 0.35, 0.95); M.box(x, Y + 3, z, 0.68, 2.4, 0.68); M.box(x, Y + 5.7, z, 1, 0.35, 1); zone.box(x, z, 0.95, 0.95, 0, Y - 1, Y + 6); }
  /* a raised step at the far end, with a chest on it */
  ink(3); M.box(1.4, Y + 0.12, -47.4, 2.6, 0.12, 1.3); zone.floor(1.4, -47.4, 2.6, 1.3, 0, Y + 0.24);
  out.chests.push({ id: 'mark:mine:old', x: 1.4, z: -47.7, y: Y + 0.24, yaw: Math.PI, reach: 3 });
  /* the stair: two metres and more wide, its treads worn in the middle */
  const n = 62, xa = OLD.x0 - 1.2, xb = OLD.x1, zc = (OLD.z0 + OLD.z1) / 2, hw = (OLD.z1 - OLD.z0) / 2;
  for (let i = 0; i < n; i++) { const a = lerp(xa, xb, i / n), b = lerp(xa, xb, (i + 1) / n), y = P.oldY((a + b) / 2) + 0.06; ink(i + 900); M.box((a + b) / 2, y - 0.3, zc, Math.abs(b - a) / 2, 0.3, hw); }
  for (const [p, q] of [[OLD.x0, xa], [xb, OLD.end]]) { M.ink(OLDST[0], SURF.slab, 0.05); const y = P.oldY(q) ; seen(M, [p, y, OLD.z0], [q, y, OLD.z0], [q, y, OLD.z1], [p, y, OLD.z1], [0, 1, 0]); }
  const m = 14; for (let i = 0; i < m; i++) { const a = lerp(OLD.x0, OLD.end, i / m), b = lerp(OLD.x0, OLD.end, (i + 1) / m), ya = P.oldY(a), yb = P.oldY(b); for (const [z, s] of [[OLD.z0, 1], [OLD.z1, -1]]) { ink(i + s * 40); Q([a, ya - 0.6, z], [b, yb - 0.6, z], [b, yb + 3.5, z], [a, ya + 3.5, z], [0, 0, s]); } ink(i + 600); Q([a, ya + 3.5, OLD.z0], [b, yb + 3.5, OLD.z0], [b, yb + 3.5, OLD.z1], [a, ya + 3.5, OLD.z1], [0, -1, 0]); }
  ink(77); const e = OLD.end; Q([e, OLD.top - 0.3, OLD.z0], [e, OLD.top - 0.3, OLD.z1], [e, OLD.top + 3.6, OLD.z1], [e, OLD.top + 3.6, OLD.z0], [1, 0, 0]);
  M.ink(0x5f6167, SURF.stone, 0.05).box(e + 0.12, OLD.top + 1.4, zc, 0.12, 1.4, 1.05); M.ink(OLDST[2], SURF.block, 0.05).box(e + 0.1, OLD.top + 2.95, zc, 0.2, 0.2, 1.4); for (const s of [-1, 1]) M.box(e + 0.1, OLD.top + 1.4, zc + s * 1.22, 0.2, 1.4, 0.17);
}
