/* Five small finds on the heath, each come on by walking (Session 3571). Nothing marks them on the map; each is seen from
   sixty metres or so off, and no two are the same kind of thing:
     the drift    a miners' level driven into a heap of iron rock at the cliff's foot, north-west: a timbered way into
                  a room under the rock, dark, two of its dead still in it, and their pay in a chest
     the boat     a fishing boat turned over on the lake's west shore, propped on its oars and slept under
     the shieling a herder's summer hut and its fold, roofless, where wolves have taken to lying
     the hide     a hunter's bank of turf and brush, looking out over ground where deer feed
     the cairn    a drovers' cairn on the high ground east of the lake: a heap taller than a man, a pole in it and
                  rags on the pole, with the whole country round it
   Every number a first guess, every name a draft */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { under } from './under.js';
import { gloomVolume } from '../render/gloom.js';
import { shelter } from './shelter.js';
import { ring, mass, floorIn, grow, beam, hex, face } from './ironhaven-outside-kit.js';
import { frame, lump, stones, skinSteps, RGB, hearth, dryWall, RED, GREY } from './ironhaven-heath-kit.js';

export const DRIFT = { x: -586, z: -566, yaw: Math.PI, way: 1.2, high: 2.15, pass: 7.2, room: { w0: 7.2, w1: 14.4, half: 3.7, high: 2.6 } };
export const BOAT = { x: -636, z: 152, yaw: 1.3 };
export const SHIELING = { x: -700, z: 372, yaw: 0.5 };
export const HIDE = { x: -700, z: -40, yaw: -1.2 };
export const CAIRN = { x: 640, z: 470 };
export const driftAt = frame(DRIFT.x, DRIFT.z, DRIFT.yaw);

export function* buildDrift(zone, out) {
  const D = DRIFT, W = driftAt, M = new Mesher(35721), R = rng('ironhaven:drift'), Q = D.room, H = (u, w) => { const p = W(u, w); return heightAt(p[0], p[1]); };
  const P = (u, v, w) => { const p = W(u, w); return [p[0], H(u, w) + v, p[1]]; };
  /* the level climbs with the ground, and its roof climbs over it a step at each set of timber */
  const S = [[0, 2.4, D.way], [2.4, 4.8, D.way], [4.8, D.pass, D.way], [Q.w0, 10.8, Q.half], [10.8, Q.w1, Q.half]].map(([w0, w1, half], i) => { let t = -1e9; for (let w = w0; w <= w1 + 0.01; w += 0.4) for (let u = -half; u <= half; u += 0.4) t = Math.max(t, H(u, w)); return { w0, w1, half, y: t + (i < 3 ? D.high : Q.high) }; });
  const ceil = (w) => (S.find((q) => w < q.w1 - 0.01) || S[4]).y, yp = S[2].y, yr = S[4].y;
  const at = (u, y, w) => { const p = W(u, w); return [p[0], y, p[1]]; };
  /* inside: rock walls in uneven faces, the roof over them, drawn from within */
  const DARK = [0x5a4338, 0x4e3a31, 0x624a3e], wall = (a, b, y1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.2)), nu = (b[1] - a[1]) / L, nw = -(b[0] - a[0]) / L, J = []; for (let i = 0; i <= n; i++) J.push([0, 1, 2].map((j) => (i === 0 || i === n ? 0 : R.range(-0.02, 0.2)) + (j === 1 ? 0.06 : 0)));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const q = (ii, jj) => { const t = ii / n, u = a[0] + (b[0] - a[0]) * t, w = a[1] + (b[1] - a[1]) * t, g = H(u, w) - 0.3, d = J[ii][jj]; return at(u + nu * d, g + (y1 - g) * jj / 2, w + nw * d); }; M.ink(R.pick(DARK), SURF.plaster, 0.18); M.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), j ? 0.85 : 0.6, j ? 0.85 : 0.6, 0.85, 0.85); M.quad(q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), 0.6, 0.6, 0.85, 0.85); } };
  const k = D.way + 0.12, h = Q.half + 0.12;
  S.forEach((q, i) => { const e = i < 3 ? k : h, w0 = i ? q.w0 : -0.2; wall([-e, w0], [-e, q.w1], q.y); wall([e, q.w1], [e, w0], q.y); });
  wall([-k, Q.w0], [-h, Q.w0], S[3].y); wall([h, Q.w0], [k, Q.w0], S[3].y); wall([-h, Q.w1], [h, Q.w1], yr);
  yield; M.ink(0x4a382f, SURF.plaster, 0.16);
  S.forEach((q, i) => { const e = (i < 3 ? k : h) + 0.3, w0 = i ? q.w0 - 0.1 : -0.3, c = W(0, (w0 + q.w1) / 2); M.box(c[0], q.y + 0.14, c[1], e, 0.14, (q.w1 - w0) / 2 + 0.05, D.yaw, 0.7); if (i) { const d = W(0, q.w0 + 0.03), y = S[i - 1].y; M.box(d[0], (y + q.y) / 2 + 0.05, d[1], i < 4 ? k + 0.1 : h + 0.1, (q.y - y) / 2 + 0.05, 0.08, D.yaw, 0.7); } });
  /* the timber: a set of two props and a cap every two metres, the first a stout one that is seen from the heath; lagging over them; one cap cracked */
  M.ink(0x5a4634, SURF.wood, 0.12);
  const set = (w, half, y, s) => { for (const e of [-1, 1]) { beam(M, P(e * (half - 0.05), -0.3, w), at(e * (half - 0.16), y - 0.12, w), s, s, { yaw: D.yaw }); } beam(M, at(-half - 0.25, y - 0.14, w), at(half + 0.25, y - 0.14, w), s * 1.1, s * 1.15); };
  set(-0.35, D.way + 0.14, S[0].y + 0.05, 0.3); for (const w of [2.25, 4.65, 7.0]) set(w, D.way, ceil(w), 0.2); for (const w of [9.2, 12.2]) { const yr = ceil(w); beam(M, at(-h, yr - 0.16, w), at(h, yr - 0.16, w), 0.26, 0.28); beam(M, P(w < 10 ? 2.1 : -1.9, -0.3, w), at(w < 10 ? 2.1 : -1.9, yr - 0.28, w), 0.24, 0.24, { yaw: D.yaw }); const q = W(w < 10 ? 2.1 : -1.9, w); zone.circle(q[0], q[1], 0.16, 0, yr); }
  for (const q of S.slice(0, 3)) for (let i = 0; i < 5; i++) beam(M, at(-0.9 + i * 0.45, q.y - 0.02, q.w0 - 0.35), at(-0.9 + i * 0.45, q.y - 0.02, q.w1), 0.16, 0.05);
  yield; /* a barrow-way of planks down the middle, a tub off it, picks, a cold lamp, and a face of ore that was being cut: a red seam with a glint in it */
  M.ink(0x4f3e2f, SURF.wood, 0.14); for (let w = -5; w < 11.5; w += 1.9) for (const u of [-0.2, 0.2]) beam(M, P(u + R.range(-0.04, 0.04), 0.03, w), P(u + R.range(-0.04, 0.04), 0.03, w + 1.85), 0.3, 0.05);
  { const c = [-2.5, 9.0], y = H(...c); M.ink(0x57432f, SURF.wood, 0.1); const V = (u, v, w) => at(c[0] + u, y + v, c[1] + w); hex(M, [V(-0.42, 0.2, -0.65), V(0.42, 0.2, -0.65), V(0.6, 0.85, -0.8), V(-0.6, 0.85, -0.8), V(-0.42, 0.2, 0.65), V(0.42, 0.2, 0.65), V(0.6, 0.85, 0.8), V(-0.6, 0.85, 0.8)]); M.ink(0x7a3a26, SURF.plaster, 0.25); for (let i = 0; i < 9; i++) { const q = V(R.range(-0.4, 0.4), 0.9, R.range(-0.6, 0.6)); M.box(q[0], q[1], q[2], 0.17, 0.12, 0.15, R.range(0, 3)); } const q = W(...c); zone.box(q[0], q[1], 0.62, 0.82, D.yaw, y - 1, y + 1.0); }
  M.ink(0x7d3c28, SURF.plaster, 0.25); for (let i = 0; i < 9; i++) { const u = -3 + i * 0.75, v = 0.8 + 0.5 * Math.sin(i * 0.8) + 0.12 * i; const p = P(u, v, Q.w1 + 0.02); M.box(p[0], p[1], p[2], 0.42, 0.17, 0.12, D.yaw + R.range(-0.1, 0.1)); if (i % 3 === 1) { M.ink(0xc7a24a, SURF.gilt, 0.05).box(...P(u + 0.1, v + 0.05, Q.w1 - 0.1), 0.05, 0.03, 0.02, D.yaw); M.ink(0x7d3c28, SURF.plaster, 0.25); } }
  M.ink(0x4e3d2e, SURF.wood, 0.1); for (const [u, w, a] of [[3.35, 12.6, 0.35], [3.4, 13.0, 0.2]]) { beam(M, P(u, 0, w), P(u + 0.28, 1.05, w + a), 0.05, 0.05); const t = P(u + 0.28, 1.02, w + a); M.ink(0x3a393b, SURF.plain, 0.05).box(t[0], t[1], t[2], 0.3, 0.03, 0.04, D.yaw + 1.2).ink(0x4e3d2e, SURF.wood, 0.1); }
  /* a fall of roof in the room's corner: why nobody came back for the pay */
  for (const [u, w, r, hh] of [[2.9, 8.4, 0.8, 1.1], [2.2, 8.0, 0.5, 0.5], [3.2, 9.6, 0.55, 0.55]]) { const p = W(u, w); lump(M, zone, R, p[0], p[1], r, heightAt(p[0], p[1]), hh, { ink: DARK }); }
  /* outside: a hill with a hole in it. Turf from the heath runs up over what is hollow and down behind it, and the iron
     rock breaks out through it: a bluff either side of the timbers, and outcrops on its back, sunk in it and leaning.
     `roof` is how high the turf stands over the axis: over every ceiling with half a metre to spare, eased between them;
     `flat` how far to either side it holds that height before it comes down to the heath */
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, wob = (u, w) => 0.13 * Math.sin(u * 0.9 + w * 0.5 + 1) + 0.1 * Math.sin(w * 1.3 - u * 0.7) + 0.07 * Math.sin(u * 2.1 + w * 1.7);
  const over = (w) => { let y = -1e9; for (const q of S) if (w > q.w0 - 0.7 && w < q.w1 + 0.7) y = Math.max(y, q.y); return y; };
  const roof = (w) => { const c = Math.max(-0.3, Math.min(Q.w1 + 0.6, w)); let m = -1e9, t = 0; for (let k = -3; k <= 3; k++) t += over(Math.max(-0.3, Math.min(Q.w1 + 0.6, c + k * 0.4))) / 7; m = Math.max(t, over(c)); return m + 0.62; };
  const flat = (w) => 1.7 + 2.7 * ease(4.6, 7.4, w), hill = (u, w) => {
    const g = H(u, w), top = roof(w) + wob(u, w), out = Math.hypot(Math.max(0, Math.abs(u) - flat(w)), Math.max(0, w - Q.w1 - 0.7) + Math.max(0, 7 * ease(3.2, 10, Math.abs(u)) - w)), run = 3.2 + 1.1 * Math.max(0.5, top - g) + 0.9 * Math.sin(w * 0.6 + (u > 0 ? 2 : 0));
    const k = 1 - ease(0, run, out); return top < g || k <= 0 ? g - 0.25 : g - 0.25 * (1 - ease(0, 0.12, k)) + (top - g) * k; };
  const TURF = [0.05, 0.088, 0.026], DRY = [0.085, 0.1, 0.034], HEATHER = [0.09, 0.052, 0.062], EARTH = RGB(0x6a4634), blend = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const HILL = [-21, 15, 0.12, 25];
  yield; yield* skinSteps(M, W, HILL, 0.75, hill, (u, w) => { const n = Math.sin(u * 0.55 + 2) * Math.sin(w * 0.47 + u * 0.2) * 0.5 + 0.5, m = Math.sin(u * 0.31 - w * 0.23) * 0.5 + 0.5; return blend(blend(blend(TURF, DRY, n), HEATHER, ease(0.66, 0.95, m) * 0.7), EARTH, ease(1.4, 0.2, w + 0.4 * Math.sin(u * 3)) * 0.8); }, (u, w) => [-0.6, 0, 0.6].some((e) => hill(u + e, w) > H(u + e, w) - 0.2));
  /* the cut the level was opened in: broken rock from the timbers out to where the hill comes down, so that nothing is seen past them but rock */
  for (const d of [-1, 1]) { const N = 7, col = []; for (let i = 0; i <= N; i++) { const u = d * (k - 0.02 + i * 0.85), g = H(u, 0.3), t = Math.max(g, hill(u, 0.3)) + 0.12; col.push([0, 1, 2, 3].map((j) => { const p = W(u, 0.3 + (j < 3 && i ? R.range(-0.42, 0.05) : 0)); return [p[0], g - 0.4 + (t - g + 0.4) * j / 3 + (j % 3 && i ? R.range(-0.2, 0.2) : 0), p[1]]; })); }
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const A = col[i][j], B = col[i + 1][j], C = col[i + 1][j + 1], E = col[i][j + 1]; M.ink(RED[(i >> 1) + (d > 0 ? 1 : 0) & 1 ? 0 : 1], SURF.plaster, 0.18); if (d > 0) M.tri(B, A, E, 0.8, 0.8, 0.95).tri(B, E, C, 0.8, 0.95, 0.95); else M.tri(A, B, C, 0.8, 0.8, 0.95).tri(A, C, E, 0.8, 0.95, 0.95); } }
  yield; /* the bluff: rock left and right of the timbers, over them and down to the grass, the big ones first */
  const rockAt = (u, w, r, h, o = {}) => { const p = W(u, w), g = H(u, w); lump(M, zone, R, p[0], p[1], r, g, h, o); };
  for (const [u, w, r, h, lean, n] of [[-2.5, 0.65, 1.15, 3.1, 0.05, 8], [2.6, 0.75, 1.2, 3.3, 0.05, 7], [-4.7, 1.0, 1.35, 2.1, 0.26, 7], [5.0, 1.5, 1.2, 1.7, 0.3, 6], [-6.1, 0.9, 0.95, 1.0, 0.3, 6], [6.4, 0.9, 0.8, 0.7, 0.2, 6], [-3.0, -0.75, 0.7, 0.85, 0.3, 6], [2.95, -0.6, 0.55, 0.55, 0.2, 6], [-4.1, -0.35, 0.6, 0.6, 0.3, 6], [4.3, 0.15, 0.85, 1.05, 0.25, 7]]) rockAt(u, w, r, h, { lean, n });
  /* over the mouth: three long blocks lying across, each tipped its own way, their backs in the turf */
  const HEAD = (u0, u1, w0, d, y0, y1, a, b) => { const q = (u, w, y) => { const p = W(u, w); return [p[0], y, p[1]]; }, j = () => R.range(-0.14, 0.14), lo = [q(u0 + j(), w0 + j(), y0 + a), q(u1 + j(), w0 + j(), y0 - a), q(u1, w0 + d, y0 - a), q(u0, w0 + d, y0 + a)], hi = [q(u0 + 0.25 + j(), w0 + 0.16 + j(), y1 + b + j()), q(u1 - 0.25 + j(), w0 + 0.2 + j(), y1 - b + j()), q(u1 - 0.2, w0 + d, y1 - b * 0.6), q(u0 + 0.2, w0 + d, y1 + b * 0.6)];
    const c = lo.map((v, i) => [0, 1, 2].map((k) => (v[k] + hi[i][k]) / 2 + (k === 1 ? j() : j() * 0.6))); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; for (const [A, B, x, y] of [[lo, c, 0.7, 0.9], [c, hi, 0.92, 1]]) { M.ink(R.pick(RED), SURF.plaster, 0.13); M.tri(A[k], A[i], B[i], x, x, y).tri(A[k], B[i], B[k], x, y, y); } } M.ink(R.pick(RED), SURF.plaster, 0.1).tri(hi[0], hi[3], hi[2]).tri(hi[0], hi[2], hi[1]).tri(lo[0], lo[1], lo[2], 0.6, 0.6, 0.6).tri(lo[0], lo[2], lo[3], 0.6, 0.6, 0.6);
    const m = [W(u0, w0), W(u1, w0), W(u1, w0 + d), W(u0, w0 + d)]; zone.prism(m, y0 - 0.02, y1 - 0.2); floorIn(zone, m, y1).high = true; };
  HEAD(-2.2, 0.75, -0.42, 1.5, S[0].y + 0.17, S[0].y + 0.92, 0.03, 0.12); HEAD(0.45, 2.35, -0.3, 1.4, S[0].y + 0.2, S[0].y + 1.12, -0.03, -0.14); HEAD(-1.5, 1.0, 0.1, 1.2, S[0].y + 0.8, S[0].y + 1.45, 0.05, 0.16);
  /* its back: outcrops of every size, sunk to the shoulders */
  const onHill = (u, w, r, h, o = {}) => { const p = W(u, w), y = hill(u, w); if (Math.abs(u) < h_ + r && w < Q.w1 + 1 + r) lump(M, zone, R, p[0], p[1], r, y - 0.42, h * 0.65 + 0.42, { ...o, foot: 0, high: true }); /* over what is hollow it goes no deeper than the turf does */ else lump(M, zone, R, p[0], p[1], r, y - h * 0.35, h, o); }, h_ = Q.half + 1;
  for (const [u, w, r, h, lean] of [[2.6, 4.2, 1.1, 1.5, 0.3], [-3.2, 5.6, 1.5, 2.0, 0.24], [-4.0, 6.7, 0.8, 0.9, 0.3], [5.6, 7.7, 1.7, 2.3, 0.2], [6.9, 8.9, 0.9, 1.1, 0.3], [-6.4, 10.2, 1.8, 2.2, 0.22], [-7.9, 9.1, 0.8, 0.8, 0.3], [1.4, 12.4, 1.9, 2.0, 0.26], [3.0, 13.3, 0.9, 1.0, 0.3], [-1.6, 9.4, 0.7, 0.75, 0.3], [6.6, 14.6, 1.4, 1.5, 0.3], [-3.4, 16.2, 1.6, 1.8, 0.2], [-5.1, 15.3, 0.7, 0.8, 0.3], [0.6, 18.0, 1.0, 1.1, 0.3]]) onHill(u, w, r, h, { lean });
  yield; stones(M, R, 130, () => { const u = R.range(-9, 9), w = R.range(0.6, 20), y = hill(u, w); return y < H(u, w) ? null : [W(u, w)[0], y, W(u, w)[1]]; }, 0.08, 0.5, RED);
  stones(M, R, 46, () => { const e = R.chance(0.5) ? 1 : -1; return P(e * R.range(1.7, 6.5), 0, R.range(-2.4, 0.4)); }, 0.07, 0.34, RED);
  yield; /* solid within: the way's two sides and the room's, each as high as the ceiling it holds, so that nobody on the turf
     meets them; and the hill to the camera, which must not look into it */
  const solidTo = (u0, u1, w0, w1, y1, y0 = H(0, 0) - 4) => { const c = W((u0 + u1) / 2, (w0 + w1) / 2); return zone.box(c[0], c[1], Math.abs(u1 - u0) / 2, (w1 - w0) / 2, D.yaw, y0, y1); };
  S.forEach((q, i) => { const e = i < 3 ? k : h; for (const d of [-1, 1]) solidTo(d * e, d * (e + 0.8), q.w0 - (i ? 0 : 0.2), q.w1, q.y + 0.3); solidTo(-e + 0.05, e - 0.05, q.w0, q.w1, q.y + 0.4, q.y); });
  for (const d of [-1, 1]) solidTo(d * k, d * (h + 0.8), Q.w0 - 0.7, Q.w0, S[2].y + 0.3); solidTo(-h - 0.8, h + 0.8, Q.w1, Q.w1 + 0.8, yr + 0.3);
  /* a dark shell close behind the inner walls, under the turf: the day showed as threads where two faces of rock meet */
  const shell = (u0, u1, w0, w1, y1) => { const c = W((u0 + u1) / 2, (w0 + w1) / 2), y0 = Math.min(H(u0, w0), H(u1, w0), H(u0, w1), H(u1, w1)) - 0.8; M.ink(0x2c211c, SURF.plaster, 0.04).box(c[0], (y0 + y1) / 2, c[1], Math.abs(u1 - u0) / 2, (y1 - y0) / 2, Math.abs(w1 - w0) / 2, D.yaw); };
  for (const d of [-1, 1]) { shell(d * (k + 0.28), d * (k + 0.5), 0.55, Q.w0 - 0.1, S[2].y + 0.12 > roof(0.6) - 0.1 ? S[0].y + 0.2 : S[2].y + 0.12); shell(d * (k + 0.28), d * (k + 0.5), 3.2, Q.w0 - 0.1, S[2].y + 0.12); shell(d * (h + 0.28), d * (h + 0.5), Q.w0 - 0.5, Q.w1 + 0.5, yr + 0.12); shell(d * (k + 0.05), d * (h + 0.5), Q.w0 - 0.52, Q.w0 - 0.3, S[3].y + 0.12); } shell(-h - 0.5, h + 0.5, Q.w1 + 0.28, Q.w1 + 0.5, yr + 0.12);
  for (let u = -9; u < 9; u += 1.5) for (let w = 1; w < 20; w += 1.5) { const cu = u + 0.75, cw = w + 0.75; if (Math.abs(cu) < (cw < Q.w0 + 0.3 ? k : h) + 0.8 && cw < Q.w1 + 0.8) continue; const y = Math.min(...[[0, 0], [1.5, 0], [0, 1.5], [1.5, 1.5]].map(([a, b]) => hill(u + a, w + b))) - 0.2; if (y > H(cu, cw) + 0.5) solidTo(u, u + 1.5, w, w + 1.5, y).cam = true; }
  /* the turf stood on: everywhere it is not hollow beneath, and as an upper storey where it is, laid five deep (the vale's barrow, Session 3389: a run up a slope rises more in a step than one storey holds) */
  { const m = W(0, (HILL[2] + HILL[3]) / 2), hw = (HILL[3] - HILL[2]) / 2, hollow = (u, w, e) => w < Q.w1 + 0.4 + e && Math.abs(u) < (w < Q.w0 - 0.3 - e ? k : h) + 0.4 + e, at_ = (inside, d) => function (lx, lz) { const u = lx, w = lz + m0; if (hollow(u, w, inside ? 0.4 : 0) !== inside) return -1e9; const y = hill(u, w); return y <= H(u, w) ? -1e9 : y - d; }, m0 = (HILL[2] + HILL[3]) / 2;
    zone.floor(m[0], m[1], 21, hw, D.yaw, at_(false, 0)); for (let i = 0; i < 5; i++) zone.floor(m[0], m[1], h + 1, hw, D.yaw, at_(true, 0.09 * i), true); }
  /* the spoil: what came out of the level, tipped to one side of the way and slumped: red earth and small stone, a cone
     whose foot has run downhill, walked over like any bank */
  const tip = (u, w) => { const a = Math.max(0, 1 - Math.hypot((u + 4.3) / 2.7, (w + 4.2) / (w < -4.2 ? 4.4 : 2.6))), b = Math.max(0, 1 - Math.hypot((u + 6.6) / 2.0, (w + 6.4) / 2.6)); return H(u, w) - 0.12 + 1.35 * Math.pow(a, 1.25) + 0.75 * Math.pow(b, 1.2) + (a + b > 0.02 ? 0.06 * Math.sin(u * 4.1 + w * 2.3) + 0.05 * Math.sin(w * 5.2 - u * 2) : 0); };
  { const RUST = RGB(0x6e4431), PALE = RGB(0x85583f), SOIL = RGB(0x4f3527); yield; yield* skinSteps(M, W, [-9.2, -1.2, -10.2, -1.2], 0.34, tip, (u, w) => blend(blend(RUST, PALE, 0.5 + 0.5 * Math.sin(u * 2.7 + w * 1.1) * Math.sin(w * 1.9)), SOIL, 0.6 * ease(0.4, 0.0, tip(u, w) - H(u, w))), (u, w) => tip(u, w) > H(u, w) - 0.09);
    yield; const SP = [0x8a5a42, 0x7a4e3a, 0x99694d, 0x6b4a3b]; stones(M, R, 150, () => { const u = R.range(-9, -1.6), w = R.range(-10, -1.4), y = tip(u, w); return y < H(u, w) - 0.04 && R.chance(0.85) ? null : [W(u, w)[0], Math.max(y, H(u, w)), W(u, w)[1]]; }, 0.05, 0.36, SP);
    const m = W(-5.2, -5.7); zone.floor(m[0], m[1], 4, 4.5, D.yaw, (lx, lz) => tip(lx - 5.2, lz - 5.7)); }
  yield; M.ink(0x57432f, SURF.wood, 0.1); beam(M, P(2.2, -0.3, -2.6), P(2.12, 1.7, -2.55), 0.13, 0.13, { yaw: D.yaw }); beam(M, P(1.75, 1.4, -2.68), P(2.55, 1.32, -2.68), 0.04, 0.42); { const q = W(2.2, -2.6); zone.circle(q[0], q[1], 0.1, 0, H(2.2, -2.6) + 1.7); }
  /* where it is under rock: heard so, and dark so */
  const deep = (u, w) => (Math.abs(u) < D.way + 0.2 && w > 0 && w < D.pass + 0.2 ? Math.min(1, w / 4) : Math.abs(u) < Q.half + 0.2 && w >= Q.w0 && w < Q.w1 + 0.2 ? 1 : 0);
  const far = [[-Q.half - 1, -1], [Q.half + 1, -1], [Q.half + 1, Q.w1 + 1], [-Q.half - 1, Q.w1 + 1]].map((q) => W(...q)), xs = far.map((q) => q[0]), zs = far.map((q) => q[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  under({ id: 'heath-drift', zone: 'ironhaven', kind: 'cave', size: 15, box, at(x, y, z) { if (y > yr) return null; const q = W.back(x, z), d = deep(q[0], q[1]); return d > 0 ? { k: d } : null; } });
  { /* the volumes lie along the world's axes, which is why the level is driven due north */
    const m = W(0, 0.2), c1 = W(0, (D.pass + 0.2) / 2), c2 = W(0, (Q.w0 + Q.w1) / 2), all = { zone: 'ironhaven', dark: 0.94, mouth: m, ramp: [0.3, 8.5] };
    gloomVolume({ ...all, x: c1[0], z: c1[1], hx: k + 0.25, hz: D.pass / 2, top: (S[0].y + yp) / 2 + 0.55, tilt: [0, -(yp - S[0].y) / 4.8] }); gloomVolume({ ...all, x: c2[0], z: c2[1], hx: h + 0.25, hz: (Q.w1 - Q.w0) / 2 + 0.2, top: yr + 0.2 }); }
  { const c = W(0, D.pass / 2), d = W(0, (Q.w0 + Q.w1) / 2); for (const [i, q, hx, hz, top] of [[0, c, D.way + 0.3, D.pass / 2, yp], [1, d, Q.half + 0.3, (Q.w1 - Q.w0) / 2 + 0.3, yr]]) shelter({ id: 'ih-drift:' + i, zone: 'ironhaven', x: q[0], z: q[1], hx, hz, top: top + 0.1, kind: 'stone' }); }
  const ch = W(0.9, Q.w1 - 1.0); out.chests.push({ id: 'ih-drift-pay', x: ch[0], z: ch[1], yaw: D.yaw, reach: 2 });
  /* and blades on the turf, as on the vale's barrow: the land's own grass is planted on the land, and this is not the land */
  const B = new Mesher(357211), mesh = (yield, yield* M.meshSteps('ih-drift')); B.surf = SURF.plain; B.jit = 0.12;
  for (let i = 0; i < 10500; i++) { if (!(i % 1500)) yield;
    const u = R.range(-16, 12), w = R.range(0.9, 22), y = hill(u, w); if (y < H(u, w) + 0.04) continue;
    const [x, z] = W(u, w), f = R.range(0, 3.1416), wd = R.range(0.05, 0.085), hh = R.range(0.28, 0.6), ln = R.range(-0.16, 0.16) * 4, cx = Math.cos(f) * wd, cz = Math.sin(f) * wd, g = 0.85 + 0.35 * R(), he = ease(0.66, 0.95, Math.sin(u * 0.31 - w * 0.23) * 0.5 + 0.5) * 0.8;
    const c = blend([0.082, 0.132, 0.036], [0.125, 0.066, 0.085], R() < he ? 1 : 0); B.col.setRGB(c[0] * g, c[1] * g, c[2] * g);
    const p0 = [x - cx, y - 0.03, z - cz], p1 = [x + cx, y - 0.03, z + cz], t = [x - cz * ln, y + hh, z + cx * ln]; B.tri(p0, p1, t, 0.45, 0.45, 1.25).tri(p1, p0, t, 0.45, 0.45, 1.25);
  }
  yield; const grass = yield* B.meshSteps('ih-drift-grass'), gn = grass.geometry.attributes.normal, gs = grass.geometry.attributes.aSurf; for (let i = 0; i < gn.count; i++) { gn.setXYZ(i, 0, 1, 0); if (i % 3 === 2) gs.setY(i, 0.45); }
  grass.castShadow = false; mesh.add(grass);
  return { mesh, at: P(0, 0, 8), far: 420 };
}

export function buildBoat(zone, out) {
  const B = BOAT, W = frame(B.x, B.z, B.yaw), M = new Mesher(35722), y0 = Math.min(heightAt(B.x, B.z), heightAt(...W(0, 1))) , P = (u, v, w) => { const q = W(u, w); return [q[0], y0 + v, q[1]]; };
  /* the hull, turned over and its lee side (the front) lifted on two oars: ribs across, strakes along, tarred black under and grey over */
  const L = 3.1, half = (u) => 1.12 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u / L), 2.6))) + 0.03, tilt = 0.42, N = 12, S = 8, at = (i, j, d) => { const u = -L + 2 * L * i / N, a = Math.PI * j / S, r = half(u) + d, x = Math.cos(a) * r, y = Math.sin(a) * (r * 0.62 + 0.24 * r) + (Math.abs(u) / L) ** 3 * -0.12, back = 1.15, c = Math.cos(tilt), s = Math.sin(tilt), rel = x + back; return P(u, y * c + rel * s + 0.04, -(rel * c - y * s - back)); };
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { M.ink([0x6c665c, 0x625c52, 0x767064][(j + (i >> 2)) % 3], SURF.wood, 0.12); face(M, at(i, j, 0.03), at(i, j + 1, 0.03), at(i + 1, j + 1, 0.03), at(i + 1, j, 0.03)); M.ink(0x2b2622, SURF.wood, 0.1); face(M, at(i, j, -0.03), at(i + 1, j, -0.03), at(i + 1, j + 1, -0.03), at(i, j + 1, -0.03)); }
  M.ink(0x4a3b2c, SURF.wood, 0.1); for (let i = 0; i < N; i++) { beam(M, at(i, S / 2, 0.08), at(i + 1, S / 2, 0.08), 0.12, 0.14); for (const j of [0, S]) beam(M, at(i, j, 0.02), at(i + 1, j, 0.02), 0.09, 0.09); }
  for (let i = 2; i < N - 1; i += 2) for (let j = 0; j < S; j++) beam(M, at(i, j, -0.07), at(i, j + 1, -0.07), 0.07, 0.05);
  /* its two props, and a hole stove in the strakes that was never mended */
  M.ink(0x7a6346, SURF.wood, 0.1); for (const i of [3, 9]) { const t = at(i, 0, 0), f = [t[0], heightAt(t[0], t[2]) - 0.1, t[2]]; beam(M, f, t, 0.07, 0.07, { yaw: B.yaw }); }
  M.ink(0x1a1714, SURF.plain, 0.02); { const a = at(7.2, 5.1, 0.045), b = at(7.9, 5.2, 0.045), c = at(8.0, 5.9, 0.045), d = at(7.3, 6.0, 0.045); M.quad(a, d, c, b); }
  /* solid where it comes to the ground and where it is too low to go under; what is under its lifted side is open */
  for (let i = 0; i < 6; i++) { const u = -L + 2 * L * (i + 0.5) / 6, hw = half(u); const c = W(u, 0.42); zone.box(c[0], c[1], L / 6, Math.max(0.25, hw * 0.72), B.yaw, y0 - 1, y0 + 1.1); }
  zone.floor(...W(0, 0.3), L * 0.8, 0.75, B.yaw, y0 + 1.32, true);
  /* who slept here: a bed of rushes, a pot, net on two poles, a box pushed up under the thwart */
  M.ink(0x7a6b48, SURF.thatch, 0.1).box(...P(-0.9, 0.09 + heightAt(...W(-0.9, -1.35)) - y0, -1.35), 0.95, 0.08, 0.4, B.yaw + 0.1);
  hearth(M, zone, ...W(-0.3, -3.6), false);
  M.ink(0x4c4134, SURF.wood, 0.1); const n0 = [W(-4.6, -1.6), W(-4.9, -4.4)]; for (const q of n0) { const g = heightAt(q[0], q[1]); beam(M, [q[0], g - 0.3, q[1]], [q[0], g + 1.9, q[1]], 0.1, 0.1); zone.circle(q[0], q[1], 0.1, g - 1, g + 1.9); }
  { const [a, b] = n0, ga = heightAt(a[0], a[1]) + 1.8, gb = heightAt(b[0], b[1]) + 1.75; M.ink(0x5b5745, SURF.thatch, 0.1); for (let i = 0; i < 7; i++) { const t0 = i / 6, sag = (t) => 0.35 * 4 * t * (1 - t); const q = (t, d) => [a[0] + (b[0] - a[0]) * t, ga + (gb - ga) * t - sag(t) - d, a[1] + (b[1] - a[1]) * t]; if (i < 6) for (let r = 0; r < 4; r++) beam(M, q(t0, r * 0.3), q((i + 1) / 6, r * 0.3), 0.022, 0.022); beam(M, q(t0, 0), q(t0, 0.95), 0.022, 0.022); } }
  { const c = W(1.3, -1.15); out.chests.push({ id: 'ih-boat', x: c[0], z: c[1], yaw: B.yaw, reach: 1, small: true }); }
  return { mesh: M.mesh('ih-boat'), at: [B.x, y0, B.z], far: 330 };
}

export function buildShieling(zone, out) {
  const S = SHIELING, W = frame(S.x, S.z, S.yaw), M = new Mesher(35723), R = rng('ironhaven:shieling');
  /* the hut: two rooms' length of dry wall, its gables higher, its door on the front, the back wall down in one place */
  dryWall(M, zone, R, [W(-0.6, -2.2), W(-4.2, -2.2)], (t) => (t < 0.9 ? 1.9 : 1.75)); dryWall(M, zone, R, [W(0.7, -2.2), W(4.2, -2.2)], (t) => (t > 2.6 ? 1.0 : 1.8));
  dryWall(M, zone, R, [W(-4.2, -2.2), W(-4.2, 2.2)], (t) => 1.7 + 1.5 * (1 - Math.abs(t - 2.2) / 2.2), { thick: 0.65 }); dryWall(M, zone, R, [W(4.2, -2.2), W(4.2, 2.2)], (t) => (t < 1.2 ? 0.8 : 1.4 + 1.2 * (1 - Math.abs(t - 2.4) / 2.2)), { thick: 0.65 });
  dryWall(M, zone, R, [W(-4.2, 2.2), W(4.2, 2.2)], (t) => (t > 4.6 && t < 6.6 ? 0.35 : 1.7));
  /* a rafter still up, the rest of the roof on the floor under a skin of old thatch */
  const y = (q) => heightAt(q[0], q[1]), P = (u, v, w) => { const q = W(u, w); return [q[0], y(q) + v, q[1]]; };
  M.ink(0x544433, SURF.wood, 0.12); beam(M, P(-4.1, 3.1, 0), P(-0.4, 0.15, 0.6), 0.16, 0.16); beam(M, P(-1.5, 1.8, -2.1), P(-1.2, 0.1, -0.3), 0.12, 0.12); beam(M, P(0.9, 0.12, -1.2), P(3.6, 0.2, 1.0), 0.13, 0.13); beam(M, P(1.6, 0.1, 1.7), P(3.4, 0.12, -0.8), 0.11, 0.11);
  M.ink(0x6d6246, SURF.thatch, 0.14).box(...P(2.0, 0.02, 0.6), 1.5, 0.12, 0.9, S.yaw + 0.3).box(...P(-3.2, 0.02, -1.3), 0.7, 0.1, 0.45, S.yaw - 0.2);
  hearth(M, zone, ...W(-0.2, 0.9), false);
  /* the fold behind it: a ring wall with a gap, its hurdle fallen in */
  const ringW = []; for (let i = 0; i <= 15; i++) { const a = -1.25 + i / 15 * 5.6; ringW.push(W(9.6 + Math.sin(a) * 5.4 * -1, 4.2 + Math.cos(a) * 5.0)); }
  dryWall(M, zone, R, ringW, (t) => 1.05 - (Math.sin(t * 0.9) > 0.86 ? 0.65 : 0)); M.ink(0x6a5a44, SURF.wood, 0.12); for (let i = 0; i < 4; i++) beam(M, P(4.9 + i * 0.28, 0.06, 5.2), P(5.3 + i * 0.28, 0.1, 7.0), 0.06, 0.05);
  { const c = W(-3.2, 1.15); out.chests.push({ id: 'ih-shieling-room', x: c[0], z: c[1], yaw: S.yaw, reach: 1 }); }
  return { mesh: M.mesh('ih-shieling'), at: [S.x, y([S.x, S.z]), S.z], far: 380 };
}

export function buildHide(zone) {
  const S = HIDE, W = frame(S.x, S.z, S.yaw), M = new Mesher(35724), R = rng('ironhaven:hide'), P = (u, v, w) => { const q = W(u, w); return [q[0], heightAt(q[0], q[1]) + v, q[1]]; };
  /* a bank of cut turf bowed round the front, breast high, with a slot left in it; hazel poles over it and brush on the poles */
  for (let i = -4; i <= 4; i++) { const a = i * 0.27, u = Math.sin(a) * 3.1, w = 3.1 - Math.cos(a) * 3.1 - 1.6, hh = Math.abs(i) < 2 ? 0.85 : 1.25, p = P(u, 0, w), yaw = S.yaw - a; for (let k = 0; k < 4; k++) M.ink(R.pick([0x4e4a2e, 0x5a4a30, 0x46522c, 0x5d5334]), SURF.thatch, 0.16).box(p[0], p[1] + hh * (k + 0.5) / 4, p[2], 0.46, hh / 8 + 0.02, 0.34 - k * 0.03 + R.range(-0.03, 0.03), yaw + R.range(-0.06, 0.06), k ? 0.9 : 0.65); zone.box(p[0], p[2], 0.46, 0.32, yaw, p[1] - 1, p[1] + hh); }
  M.ink(0x6b5a42, SURF.wood, 0.12); for (const [u, w] of [[-2.0, -0.7], [2.0, -0.7], [-2.1, 1.7], [2.1, 1.7]]) { beam(M, P(u, -0.3, w), P(u, w < 0 ? 1.95 : 1.55, w), 0.1, 0.1, { yaw: S.yaw }); const q = W(u, w); zone.circle(q[0], q[1], 0.09, 0, P(u, 1.5, w)[1]); }
  beam(M, P(-2.4, 1.97, -0.7), P(2.4, 1.97, -0.7), 0.1, 0.1); beam(M, P(-2.4, 1.57, 1.7), P(2.4, 1.57, 1.7), 0.1, 0.1); for (let i = 0; i < 6; i++) beam(M, P(-2.2 + i * 0.88, 2.06, -1.1), P(-2.2 + i * 0.88, 1.6, 2.0), 0.07, 0.07);
  for (let i = 0; i < 74; i++) { const u = R.range(-2.5, 2.5), w = R.range(-1.3, 2.1), t = (w + 1.1) / 3.1, v = 2.1 - 0.46 * t + R.range(0, 0.14), a = R.range(-0.7, 0.7), l = R.range(0.35, 0.75), q = P(u, v, w); M.ink(R.pick([0x6a5a3a, 0x4f5a30, 0x5c4a3c, 0x755f4c, 0x6d4c5a]), SURF.thatch, 0.18).box(q[0], q[1], q[2], 0.09, 0.05, l, S.yaw + a); }
  { const c = W(0, 0.45); shelter({ id: 'ih-hide', zone: 'ironhaven', x: c[0], z: c[1], hx: 2.4, hz: 1.6, yaw: S.yaw, top: P(0, 2.1, 0.45)[1], open: true }); }
  { const c = W(0, 0.45), yy = P(0, 2.0, 0.45)[1]; zone.box(c[0], c[1], 2.4, 1.7, S.yaw, yy, yy + 0.25); }
  /* within: a log to sit on, a skin over a pole, three arrows stuck upright in the turf, a scatter of old bones and a fire's black */
  M.ink(0x6a5a44, SURF.wood, 0.1).log(...P(0, 0.2, 0.5), 0.2, 1.1, 8, S.yaw); { const c = W(0, 0.5); zone.box(c[0], c[1], 1.1, 0.2, S.yaw, 0, P(0, 0.36, 0.5)[1]); }
  M.ink(0x7d6244, SURF.cloth, 0.1).cloth(P(-3.6, 1.6, 1.0), P(-3.2, 1.6, 2.4), P(-3.0, 0.35, 2.3), P(-3.7, 0.4, 0.9), 0.4); M.ink(0x6b5a42, SURF.wood, 0.1); beam(M, P(-3.7, 1.62, 0.8), P(-3.1, 1.62, 2.7), 0.07, 0.07); for (const w of [[-3.7, 0.8], [-3.1, 2.7]]) beam(M, P(w[0], -0.2, w[1]), P(w[0], 1.62, w[1]), 0.08, 0.08);
  for (let i = 0; i < 3; i++) { const b = P(1.25 + i * 0.14, 0.95, -0.72), t = P(1.3 + i * 0.16, 1.62, -0.6 + i * 0.05); M.ink(0x8a7450, SURF.wood, 0.05); beam(M, b, t, 0.025, 0.025); M.ink(0xd8d2c2, SURF.plain, 0.05).box(t[0], t[1] - 0.06, t[2], 0.05, 0.08, 0.008, S.yaw + 0.5); }
  for (let i = 0; i < 6; i++) { const q = P(R.range(0.8, 2.2), 0.04, R.range(1.0, 2.3)); M.ink(0xcfc8b4, SURF.plain, 0.08).log(q[0], q[1], q[2], 0.03, R.range(0.1, 0.24), 5, R.range(0, 3)); }
  return { mesh: M.mesh('ih-hide'), at: P(0, 0, 0), far: 300 };
}

export function buildCairn(zone) {
  const S = CAIRN, M = new Mesher(35725), R = rng('ironhaven:cairn'), y = heightAt(S.x, S.z);
  /* a heap of field stones set course on course by everyone who came by, the least on top; a pole in it, and rags */
  const N = 9; for (let k = 0; k < N; k++) { const r = 1.75 - k * 0.165, yy = y + k * 0.32, n = Math.max(3, Math.round(r * 6)); for (let i = 0; i < n; i++) { const a = (i + R.range(-0.2, 0.2) + k * 0.5) / n * 6.283, s = R.range(0.2, 0.32), rr = r - s * 0.35; M.ink(R.pick([...GREY, 0x7b5f50]), SURF.plaster, 0.22).box(S.x + Math.cos(a) * rr, yy + R.range(-0.03, 0.05), S.z + Math.sin(a) * rr, s * 1.25, s * 0.72, s, -a + Math.PI / 2 + R.range(-0.3, 0.3), 0.85); } M.ink(0x5f5b52, SURF.plaster, 0.1).drum(S.x, yy - 0.2, S.z, r - 0.15, r - 0.25, 0.42, 9, true, 0.8); zone.circle(S.x, S.z, r + 0.05, y - 2, yy + 0.2); }
  zone.floor(S.x, S.z, 0.3, 0.3, 0, y + N * 0.32 - 0.05, true);
  const t = y + N * 0.32; M.ink(0x6b5a46, SURF.wood, 0.1); beam(M, [S.x, t - 0.6, S.z], [S.x + 0.18, t + 2.7, S.z - 0.08], 0.09, 0.09);
  [0x8a3a30, 0xb7a888, 0x4e5e70, 0xa58a4a, 0x7a7468].forEach((c, i) => { const v = t + 2.6 - i * 0.24, x = S.x + 0.17 - i * 0.012, l = R.range(0.6, 1.0); M.ink(c, SURF.cloth, 0.06).cloth([x, v, S.z - 0.07], [x + 0.03, v - 0.13, S.z - 0.07], [x + l, v - 0.35, S.z - 0.2 + i * 0.07], [x + l, v - 0.2, S.z - 0.2 + i * 0.07], 0.9); });
  for (let i = 0; i < 9; i++) { const a = R.range(0, 6.283), r = R.range(2.0, 3.6), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; M.ink(R.pick(GREY), SURF.plaster, 0.2).box(x, heightAt(x, z) + 0.06, z, R.range(0.14, 0.32), 0.14, R.range(0.12, 0.24), R.range(0, 3)); }
  return { mesh: M.mesh('ih-cairn'), at: [S.x, y, S.z], far: 520 };
}
