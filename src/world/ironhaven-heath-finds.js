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
import { frame, lump, hearth, dryWall, RED, GREY } from './ironhaven-heath-kit.js';

export const DRIFT = { x: -586, z: -566, yaw: Math.PI, way: 1.2, high: 2.15, pass: 7.2, room: { w0: 7.2, w1: 14.4, half: 3.7, high: 2.6 } };
export const BOAT = { x: -636, z: 152, yaw: 1.3 };
export const SHIELING = { x: -700, z: 372, yaw: 0.5 };
export const HIDE = { x: -700, z: -40, yaw: -1.2 };
export const CAIRN = { x: 640, z: 470 };
export const driftAt = frame(DRIFT.x, DRIFT.z, DRIFT.yaw);

export function buildDrift(zone, out) {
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
  M.ink(0x4a382f, SURF.plaster, 0.16);
  S.forEach((q, i) => { const e = (i < 3 ? k : h) + 0.3, w0 = i ? q.w0 - 0.1 : -0.3, c = W(0, (w0 + q.w1) / 2); M.box(c[0], q.y + 0.14, c[1], e, 0.14, (q.w1 - w0) / 2 + 0.05, D.yaw, 0.7); if (i) { const d = W(0, q.w0 + 0.03), y = S[i - 1].y; M.box(d[0], (y + q.y) / 2 + 0.05, d[1], i < 4 ? k + 0.1 : h + 0.1, (q.y - y) / 2 + 0.05, 0.08, D.yaw, 0.7); } });
  /* the timber: a set of two props and a cap every two metres, the first a stout one that is seen from the heath; lagging over them; one cap cracked */
  M.ink(0x5a4634, SURF.wood, 0.12);
  const set = (w, half, y, s) => { for (const e of [-1, 1]) { beam(M, P(e * (half - 0.05), -0.3, w), at(e * (half - 0.16), y - 0.12, w), s, s, { yaw: D.yaw }); } beam(M, at(-half - 0.25, y - 0.14, w), at(half + 0.25, y - 0.14, w), s * 1.1, s * 1.15); };
  set(-0.35, D.way + 0.14, S[0].y + 0.05, 0.3); for (const w of [2.25, 4.65, 7.0]) set(w, D.way, ceil(w), 0.2); for (const w of [9.2, 12.2]) { const yr = ceil(w); beam(M, at(-h, yr - 0.16, w), at(h, yr - 0.16, w), 0.26, 0.28); beam(M, P(w < 10 ? 2.1 : -1.9, -0.3, w), at(w < 10 ? 2.1 : -1.9, yr - 0.28, w), 0.24, 0.24, { yaw: D.yaw }); const q = W(w < 10 ? 2.1 : -1.9, w); zone.circle(q[0], q[1], 0.16, 0, yr); }
  for (const q of S.slice(0, 3)) for (let i = 0; i < 5; i++) beam(M, at(-0.9 + i * 0.45, q.y - 0.02, q.w0 - 0.35), at(-0.9 + i * 0.45, q.y - 0.02, q.w1), 0.16, 0.05);
  /* a barrow-way of planks down the middle, a tub off it, picks, a cold lamp, and a face of ore that was being cut: a red seam with a glint in it */
  M.ink(0x4f3e2f, SURF.wood, 0.14); for (let w = -5; w < 11.5; w += 1.9) for (const u of [-0.2, 0.2]) beam(M, P(u + R.range(-0.04, 0.04), 0.03, w), P(u + R.range(-0.04, 0.04), 0.03, w + 1.85), 0.3, 0.05);
  { const c = [-2.5, 9.0], y = H(...c); M.ink(0x57432f, SURF.wood, 0.1); const V = (u, v, w) => at(c[0] + u, y + v, c[1] + w); hex(M, [V(-0.42, 0.2, -0.65), V(0.42, 0.2, -0.65), V(0.6, 0.85, -0.8), V(-0.6, 0.85, -0.8), V(-0.42, 0.2, 0.65), V(0.42, 0.2, 0.65), V(0.6, 0.85, 0.8), V(-0.6, 0.85, 0.8)]); M.ink(0x7a3a26, SURF.plaster, 0.25); for (let i = 0; i < 9; i++) { const q = V(R.range(-0.4, 0.4), 0.9, R.range(-0.6, 0.6)); M.box(q[0], q[1], q[2], 0.17, 0.12, 0.15, R.range(0, 3)); } const q = W(...c); zone.box(q[0], q[1], 0.62, 0.82, D.yaw, y - 1, y + 1.0); }
  M.ink(0x7d3c28, SURF.plaster, 0.25); for (let i = 0; i < 9; i++) { const u = -3 + i * 0.75, v = 0.8 + 0.5 * Math.sin(i * 0.8) + 0.12 * i; const p = P(u, v, Q.w1 + 0.02); M.box(p[0], p[1], p[2], 0.42, 0.17, 0.12, D.yaw + R.range(-0.1, 0.1)); if (i % 3 === 1) { M.ink(0xc7a24a, SURF.gilt, 0.05).box(...P(u + 0.1, v + 0.05, Q.w1 - 0.1), 0.05, 0.03, 0.02, D.yaw); M.ink(0x7d3c28, SURF.plaster, 0.25); } }
  M.ink(0x4e3d2e, SURF.wood, 0.1); for (const [u, w, a] of [[3.35, 12.6, 0.35], [3.4, 13.0, 0.2]]) { beam(M, P(u, 0, w), P(u + 0.28, 1.05, w + a), 0.05, 0.05); const t = P(u + 0.28, 1.02, w + a); M.ink(0x3a393b, SURF.plain, 0.05).box(t[0], t[1], t[2], 0.3, 0.03, 0.04, D.yaw + 1.2).ink(0x4e3d2e, SURF.wood, 0.1); }
  /* a fall of roof in the room's corner: why nobody came back for the pay */
  for (const [u, w, r, hh] of [[2.9, 8.4, 0.8, 1.1], [2.2, 8.0, 0.5, 0.5], [3.2, 9.6, 0.55, 0.55]]) { const p = W(u, w); lump(M, zone, R, p[0], p[1], r, heightAt(p[0], p[1]), hh, { ink: DARK }); }
  /* outside: the heap of red rock the level goes into, lump on lump round what is hollow, the great slab over all of it */
  /* (each beside the hollow stands as high as the roof beside it and a bit; the last column is how much) */
  const lumps = [[-3.65, 0.9, 1.65, 1.0], [3.65, 0.7, 1.65, 0.6], [-4.15, 3.2, 2.05, 1.2], [4.1, 3.0, 2.0, 0.9], [-4.3, 5.2, 2.1, 1.9], [4.3, 5.0, 2.1, 1.4], [6.0, 6.0, 1.7, 1.0], [-6.1, 6.2, 1.7, 1.1], [-4.7, 6.4, 0.95, 2.0], [4.75, 6.3, 0.95, 1.8], [-6.8, 8.2, 2.2, 0.7], [6.8, 8.3, 2.2, 1.0], [-6.95, 10.9, 2.3, 1.5], [6.95, 11.4, 2.3, 1.0], [-6.9, 14.0, 2.3, 0.6], [6.9, 14.4, 2.3, 0.9], [-3.4, 17.7, 2.45, 0.9], [0.6, 17.8, 2.5, 1.8], [4.3, 17.5, 2.3, 0.5], [-6.0, 16.4, 1.6, 0.3], [6.2, 16.6, 1.6, 0.2]];
  for (const [u, w, r, over] of lumps) { const p = W(u, w), g = heightAt(p[0], p[1]); lump(M, zone, R, p[0], p[1], r, g, ceil(w) + 0.3 + over - g, { cap: 0xa07a60, n: 9 }); }
  for (const [u, w, r, hh] of [[-5.4, 0.9, 1.3, 1.5], [5.2, 0.4, 1.1, 1.1], [-8.6, 6.2, 1.5, 1.7], [8.9, 10.6, 1.4, 1.9], [-8.7, 12.4, 1.2, 1.3]]) { const p = W(u, w); lump(M, zone, R, p[0], p[1], r, heightAt(p[0], p[1]), hh, { cap: 0xa07a60, n: 8 }); }
  const slab = (list, i, up, cap) => { const y0 = S[i].y + 0.2, y1 = S[i].y + up; const pts = list.map(([u, w]) => W(u + R.range(-0.2, 0.2), w + R.range(-0.2, 0.2))); M.ink(R.pick(RED), SURF.plaster, 0.16); mass(M, R, pts, y0, y1, { bands: 2, foot: 0.15, rough: 0.2, cap }); zone.prism(pts, y0, y1 - 0.45);
    if (i) { const v = S[i - 1].y + 0.5, w0 = S[i].w0, e = Math.abs(list[0][0]) + 0.6, f = [W(-e, w0 - 0.45), W(e, w0 - 0.45), W(e, w0 - 0.02), W(-e, w0 - 0.02)]; mass(M, R, f, v, y0 + 0.4, { bands: 1, foot: 0, rough: 0 }); zone.prism(f, v, y0 + 0.3); } /* and its front carried down behind the step before it, so that no daylight shows between two of them */ floorIn(zone, pts, y1).high = true; };
  slab([[-2.5, 0.15], [2.4, 0.05], [2.8, 2.6], [-2.8, 2.7]], 0, 1.5, 0xa07a60);
  slab([[-3.0, 2.2], [2.9, 2.1], [3.2, 5.2], [-3.2, 5.3]], 1, 1.7, 0xa07a60);
  slab([[-3.4, 4.5], [3.3, 4.6], [3.4, 6.95], [-3.6, 6.95]], 2, 1.8, 0xa07a60);
  slab([[-3.8, 6.8], [3.7, 6.7], [5.9, 8.4], [5.8, 11.2], [-5.9, 11.3], [-6.0, 8.6]], 3, 1.7, 0xa07a60);
  slab([[-5.8, 10.4], [5.6, 10.3], [5.8, 13.6], [3.4, 16.4], [-3.6, 16.5], [-5.9, 13.5]], 4, 2.0, 0xa07a60);
  for (const [u, w, r, hh] of [[0.8, 12.6, 2.4, 1.8], [-2.2, 8.6, 1.7, 1.2], [1.5, 5.4, 1.4, 0.9]]) { const p = W(u, w); lump(M, zone, R, p[0], p[1], r, ceil(w) + 1.7, hh + 0.2, { cap: 0xa07a60, high: true }); }
  /* solid within: the way's two sides, the room's three and its front */
  const side = (u0, u1, w0, w1, y1) => { const c = W((u0 + u1) / 2, (w0 + w1) / 2); zone.box(c[0], c[1], Math.abs(u1 - u0) / 2, (w1 - w0) / 2, D.yaw, H(0, 0) - 4, y1); };
  side(-k - 0.7, -k, -0.2, Q.w0, yp + 1); side(k, k + 0.7, -0.2, Q.w0, yp + 1); side(-h - 0.8, -k, Q.w0 - 0.7, Q.w0, yr + 1); side(k, h + 0.8, Q.w0 - 0.7, Q.w0, yr + 1);
  side(-h - 2.4, -h, Q.w0, Q.w1, yr + 1); side(h, h + 2.4, Q.w0, Q.w1, yr + 1); side(-h - 1.4, h + 1.4, Q.w1, Q.w1 + 2.2, yr + 1);   /* deep enough that nobody on the heap drops between it and the room */
  { for (const q of S) { const m = W(0, (q.w0 + q.w1) / 2); zone.box(m[0], m[1], q.half + 0.4, (q.w1 - q.w0) / 2, D.yaw, q.y, q.y + 0.6); } }
  /* spoil tipped before the mouth, to one side of the way, and an old notice post with nothing on it */
  for (const [u, w, r, hh] of [[-3.6, -3.4, 1.5, 0.9], [-4.9, -5.2, 1.9, 1.1], [-3.4, -6.6, 1.2, 0.6]]) { const p = W(u, w); lump(M, zone, R, p[0], p[1], r, heightAt(p[0], p[1]) - 0.1, hh, { ink: [0x7a4634, 0x6e3f30] }); }
  M.ink(0x57432f, SURF.wood, 0.1); beam(M, P(2.2, -0.3, -2.6), P(2.12, 1.7, -2.55), 0.13, 0.13, { yaw: D.yaw }); beam(M, P(1.75, 1.4, -2.68), P(2.55, 1.32, -2.68), 0.04, 0.42); { const q = W(2.2, -2.6); zone.circle(q[0], q[1], 0.1, 0, H(2.2, -2.6) + 1.7); }
  /* where it is under rock: heard so, and dark so */
  const deep = (u, w) => (Math.abs(u) < D.way + 0.2 && w > 0 && w < D.pass + 0.2 ? Math.min(1, w / 4) : Math.abs(u) < Q.half + 0.2 && w >= Q.w0 && w < Q.w1 + 0.2 ? 1 : 0);
  const far = [[-Q.half - 1, -1], [Q.half + 1, -1], [Q.half + 1, Q.w1 + 1], [-Q.half - 1, Q.w1 + 1]].map((q) => W(...q)), xs = far.map((q) => q[0]), zs = far.map((q) => q[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  under({ id: 'heath-drift', zone: 'ironhaven', kind: 'cave', size: 15, box, at(x, y, z) { if (y > yr) return null; const q = W.back(x, z), d = deep(q[0], q[1]); return d > 0 ? { k: d } : null; } });
  { /* the volumes lie along the world's axes, which is why the level is driven due north */
    const m = W(0, 0.2), c1 = W(0, (D.pass + 0.2) / 2), c2 = W(0, (Q.w0 + Q.w1) / 2), all = { zone: 'ironhaven', dark: 0.94, mouth: m, ramp: [0.3, 8.5] };
    gloomVolume({ ...all, x: c1[0], z: c1[1], hx: k + 0.25, hz: D.pass / 2, top: (S[0].y + yp) / 2 + 0.55, tilt: [0, -(yp - S[0].y) / 4.8] }); gloomVolume({ ...all, x: c2[0], z: c2[1], hx: h + 0.25, hz: (Q.w1 - Q.w0) / 2 + 0.2, top: yr + 0.2 }); }
  { const c = W(0, D.pass / 2), d = W(0, (Q.w0 + Q.w1) / 2); for (const [i, q, hx, hz, top] of [[0, c, D.way + 0.3, D.pass / 2, yp], [1, d, Q.half + 0.3, (Q.w1 - Q.w0) / 2 + 0.3, yr]]) shelter({ id: 'ih-drift:' + i, zone: 'ironhaven', x: q[0], z: q[1], hx, hz, top: top + 0.1, kind: 'stone' }); }
  const ch = W(0.9, Q.w1 - 1.0); out.chests.push({ id: 'ih-drift-pay', tier: 2, x: ch[0], z: ch[1], yaw: D.yaw, reach: 2 });
  return { mesh: M.mesh('ih-drift'), at: P(0, 0, 8), far: 420 };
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
  { const c = W(-3.2, 1.15); out.chests.push({ id: 'ih-shieling-old', tier: 2, x: c[0], z: c[1], yaw: S.yaw, reach: 2 }); }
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
