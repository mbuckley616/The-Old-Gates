/* global THREE */
/* Orla's rock (Session 3919). Michael, 28 Dec 2026, of the flat rock she had: it did not look like a place anybody had lived for thirty years. It stood 1.9 m over the
   sea, and the highest crest at its foot in the worst wind there is (world/swell.js) is 2.4 m: her one tent was under water every winter. So it is a stack now, and
   her home is on its top, `CAMP.y`, with four metres of rock between the worst sea and her door.
     the landing   `CAMP.quay`: the ledge the ship lies along, with its rings, as it was; the slip goes off its end, under the water, toward the tower
     the stair     cut in the rock's west face, up toward the tower, so that what one sees at its head is what she sees. Beside it, a stroke of paint for how high
                   the sea came each winter, thirty of them. One is a good deal higher than the rest
     the house     stone picked out of the sea, and for a roof the bottom of a ship: she is keel up, and her stern is left open over the firewood. A place to sit a storm out
     the wall      dry stone, to windward, which is the ship's side
   What is here is rock and stone, and stays when she has gone; what is hers and goes with her is world/orla.js. In her own frame the tower is toward -z and the ship lies
   on the -x side (`L`). Everything is given to the town's two meshes: `up`, over the water, and `low`, under it. First guesses all */
import { SURF } from './kit.js';
import { bulging } from './collide.js';
import { fbm, lerp, rng } from '../core/util.js';

/* where it stands, down the slide and across it (world/seatown.js, `at`): the ledge's face is `ledge` off its middle, `half` its half length, `rings` where the irons are */
export const CAMP = (() => { const u = -2, v = 220, x = u * 0.6 - v * 0.8, z = u * 0.8 + v * 0.6; return { x, z, u, v, y: 6.3, quay: 2.1, ledge: 8.6, half: 4.2, rings: 2.9 }; })();
export const YAW = Math.atan2(CAMP.x, CAMP.z), C = Math.cos(YAW), D = Math.sin(YAW);
/* a place on the rock: `x` to the right of one who looks at the tower, `z` behind them */
export const L = (x, z) => [CAMP.x + x * C + z * D, CAMP.z - x * D + z * C];

/* the stair: from z `foot` up to z `head`, between the landing and the face it is cut in */
export const STAIR = { x: -4.9, half: 0.7, foot: 3.3, head: -3.3, n: 14 };
/* the house: its walls' middles, how high they stand, its door; and the ship on it, from her bow to the end of what is left of her stern */
export const HOUSE = { x0: -3.0, x1: 4.6, z0: 5.0, z1: 9.0, high: 2.15, th: 0.2, door: [2.45, 3.45], window: [-2.45, -1.45, 1.0, 1.75], west: [6.5, 7.3, 1.1, 1.65] };
export const HULL = { mid: 2.0, half: 6.7, z: 7.0, wide: 2.95, eave: 2.1, high: 2.3, stern: 6.35 };
const EDGE = -4.2;   /* the face the stair is cut in */

/* the ship's side at `x`: how far out it is and how high, for `t` from the gunwale (0) to the keel (1) */
export function hullAt(x, t) {
  const e = Math.min(0.995, Math.abs((x - HULL.mid) / HULL.half)), w = HULL.wide * Math.pow(1 - Math.pow(e, 4), 0.5), low = HULL.eave - 0.4 * e * e * e, top = HULL.eave + HULL.high - 0.5 * Math.pow(e, 7);
  return [w * Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.7), lerp(low, top, t)];
}
/* and how high she stands over a place, `d` off her keel */
export function hullOver(x, d) { const [w] = hullAt(x, 0); if (d >= w) return hullAt(x, 0)[1]; return hullAt(x, Math.pow(1 - Math.pow(d / w, 1 / 0.7), 1 / 2.4))[1]; }

export function buildRock(up, low, Z, Put, slide) {
  const Y = CAMP.y, Q = CAMP.quay, R = rng('sea:town:camp'), mat = new THREE.Matrix4().makeRotationY(YAW).setPosition(CAMP.x, 0, CAMP.z), put = (M, fn) => { M.m.copy(mat); fn(M); M.m.identity(); };
  const floor = (x, z, hx, hz, y) => Z.floor(...L(x, z), hx, hz, YAW, y), box = (x, z, hx, hz, y0, y1, yaw = 0) => Z.box(...L(x, z), hx, hz, YAW + yaw, y0, y1);

  /* ---- the stack: rings of corners from the sea's floor to its top, each corner its own way out. West of `EDGE` there is none of it over the landing */
  const n = 48, off = Array.from({ length: n }, (_, k) => 1 + 0.05 * Math.sin(k * 0.71 + 1) + R.range(-0.035, 0.035));
  const ring = (k, s, h, cut, rough = 1) => { k = (k % n + n) % n; const a = k / n * 6.28319, c = Math.cos(a), sn = Math.sin(a), r = 1 / Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(sn), 3.2), 1 / 3.2) * s * off[k] * (1 + 0.07 * rough * fbm(k * 0.9, h * 0.6, 2, 61)); let x = 2.1 + c * 7.9 * r, z = 1.5 + sn * 8.9 * r;
    if (cut) { const free = z > 5.4 ? Math.min(1, (z - 5.4) / 2) : z < -5 ? Math.min(1, (-5 - z) / 1.5) : 0; x = Math.max(x, EDGE - free * 0.75 * (0.5 + 0.5 * Math.sin(k * 2.7 + h * 1.9))); } return [x, h, z]; };
  const ROWS = [[2.35, -27], [1.8, -16], [1.4, -8], [1.27, -4.6], [1.2, -1.7], [1.17, -0.7], [1.14, 0.35], [1.12, 1.15], [1.09, 2.0], [1.075, 2.02, 1], [1.07, 3.1, 1], [1.02, 3.35, 1], [1.045, 4.5, 1], [1.0, 4.75, 1], [1.015, Y - 0.35, 1], [0.985, Y, 1]];
  for (let i = 1; i < ROWS.length; i++) { const [s0, h0, c0] = ROWS[i - 1], [s1, h1, c1] = ROWS[i], M = h1 <= 0.36 ? low : up; put(M, () => { for (let k = 0; k < n; k++) {
    const wet = h1 < 0.4, band = !wet && h1 < 2.5; M.ink(wet ? (R() < 0.4 ? 0x3c4634 : 0x4e5148) : band ? (R() < 0.35 ? 0x5f6152 : 0x6d6a5e) : R() < 0.24 ? 0x7c776a : R() < 0.16 ? 0xa7a190 : 0x8e8778, SURF.plain, 0.13);
    const wob = (kk, h) => (h > 2.5 && h < Y - 0.3 ? h + 0.22 * Math.sin((kk % n) * 1.3 + h) : h), a = ring(k, s0, h0, c0), b = ring(k + 1, s0, h0, c0), c = ring(k + 1, s1, h1, c1), d = ring(k, s1, h1, c1); a[1] = wob(k, h0); b[1] = wob(k + 1, h0); c[1] = wob(k + 1, h1); d[1] = wob(k, h1); M.tri(a, d, c, 0.86, 1, 1); M.tri(a, c, b, 0.86, 1, 0.86); } }); }
  /* its top, worn bare in the middle and pale; and what grows at its edges: thrift, and the grass that comes in with the gulls */
  const rim = Array.from({ length: n }, (_, k) => ring(k, 0.985, Y, 1)), inside = (x, z) => { let on = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = rim[i], b = rim[j]; if ((a[2] > z) !== (b[2] > z) && x < (b[0] - a[0]) * (z - a[2]) / (b[2] - a[2]) + a[0]) on = !on; } return on; };
  put(up, (M) => {
    const mid = [2.1, Y, 1.5], q = (p, t) => [lerp(mid[0], p[0], t), Y, lerp(mid[2], p[2], t)]; for (let k = 0; k < n; k++) { const a = rim[k], b = rim[(k + 1) % n]; M.ink(0x8f8878, SURF.plaster, 0.03); M.tri(mid, q(b, 0.55), q(a, 0.55)); M.quad(q(a, 0.55), q(b, 0.55), q(b, 0.86), q(a, 0.86)); M.ink(0x7f7c69, SURF.plaster, 0.06).quad(q(a, 0.86), q(b, 0.86), b, a); }
    /* flat stones she has laid where she walks: from the stair to the chair, the chair to the door, and round to the beds */
    const way = [[-3.5, -3.7], [-2.6, -2.9], [-1.8, -1.9], [-1.0, -0.8], [-0.2, 0.3], [0.6, 1.1], [1.0, 3.0], [1.9, 3.7], [2.9, 4.2], [3.0, 3.3], [3.9, 2.9], [4.8, 2.2], [5.6, 1.2], [6.2, 0.0], [5.4, -1.0], [4.6, -2.2], [3.9, -3.3]]; for (let i = 0; i < way.length; i++) for (let k = 0; k < 6; k++) { const p = way[i], q = way[i + 1] || p, t = (k >> 1) / 3, x = lerp(p[0], q[0], t), z = lerp(p[1], q[1], t), o = (k % 2 ? 1 : -1) * 0.25, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; M.ink([0x89836f, 0x948d7a, 0x7d7866, 0x838271][(i + k) % 4], SURF.plain, 0.06).box(x - o * (q[1] - p[1]) / l + R.range(-0.04, 0.04), Y + 0.006, z + o * (q[0] - p[0]) / l + R.range(-0.04, 0.04), R.range(0.17, 0.23), 0.01, R.range(0.17, 0.22), R.range(-0.5, 0.5)); }
    for (let i = 0; i < 74; i++) { const k = R.int ? R.int(0, n - 1) : Math.floor(R() * n), t = R.range(0.87, 0.97), [x, , z] = q(rim[k], t); if ((x < -2.4 && z > -5.6 && z < 5) || (z > 3.6 && z < 9.4 && x > -4 && x < 7)) continue; const r = R.range(0.07, 0.17); M.ink(R() < 0.4 ? 0xa9788a : R() < 0.5 ? 0x6e8050 : 0x82905c, SURF.cloth, 0.12).drum(x, Y - 0.02, z, r, r * 0.45, r * 0.55, 7); }
  });
  { const f = floor(2.6, 1.5, 9.4, 10.2, Y); f.in = (a, b) => inside(2.6 + a, 1.5 + b); }
  /* solid as it is drawn, in courses: an outline may not turn in on itself, so what is cut away for the stair is cut from the whole of the upper ones */
  const outline = (s, h, cut) => bulging(Array.from({ length: n }, (_, k) => { const [x, , z] = ring(k, s, h, cut); return L(cut ? Math.max(x, EDGE) : x, z); }));
  for (const [s, h, y0, y1, cut] of [[1.38, -8, -22, -6], [1.24, -3, -6.2, -1.6], [1.16, 0, -1.7, 2.0], [1.05, 3.1, 1.9, 4.6, 1], [1.0, 4.75, 4.5, Y - 0.02, 1]]) Z.prism(outline(s, h, cut), y0, y1);

  /* ---- the ledge a ship lies along, squared by whoever fished from it before her, and its rings */
  const A = new Put(up, Z, 0, 0, 0), B = new Put(low, Z, 0, 0, 0), IRON = 0x3a3b3a, { u, v } = CAMP, lm = u - 7.1, lh = 1.52; A.box(lm, Q / 2, v, lh, Q / 2, CAMP.half, 0x837d6e, SURF.plain, { stand: true }); B.box(lm, -4, v, lh - 0.1, 4, CAMP.half - 0.1, 0x4e5148, SURF.plain);
  for (const o of [-1, 1]) { A.box(u - CAMP.ledge + 0.7, Q + 0.16, v + o * 3.6, 0.17, 0.18, 0.17, 0, 0, { draw: false }); A.draw((M) => { M.ink(0x5f5243, SURF.wood, 0.06).drum(u - CAMP.ledge + 0.7, Q - 0.02, v + o * 3.6, 0.17, 0.15, 0.36, 9).drum(u - CAMP.ledge + 0.7, Q + 0.34, v + o * 3.6, 0.21, 0.19, 0.09, 9); M.ink(IRON); M.box(u - CAMP.ledge - 0.03, Q - 0.35, v + o * CAMP.rings, 0.05, 0.12, 0.12); for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283; M.box(u - CAMP.ledge - 0.13, Q - 0.55 + Math.cos(q) * 0.2, v + o * CAMP.rings + Math.sin(q) * 0.2, 0.035, 0.05, 0.05); } }); }
  /* old rope along its edge, for a ship's side to come against, and a line of weed under it */
  put(up, (M) => { M.ink(0x6f6147, SURF.plain, 0.1); for (let i = 0; i < 5; i++) { const z = -1.8 + i * 0.9; for (let k = 0; k < 3; k++) M.box(-8.66, Q - 0.35 - k * 0.17, z, 0.09, 0.075, 0.2 - 0.02 * k); M.box(-8.6, Q - 0.1, z, 0.02, 0.16, 0.02); } });
  /* the slip: off the end of it and down under the sea, toward the tower. A swimmer comes home by it, and it is where a boat is brought in */
  { const x = -7.1, hz = 4.6, zm = -CAMP.half - hz, top = (b) => Q + (b - hz) * 0.4; Z.floor(...L(x, zm), 1.4, hz, YAW, (a, b) => top(b)); const N = 9; for (let i = 0; i < N; i++) { const e = hz / N, b = -hz + (i + 0.5) * 2 * e, h = top(b), M = h > 0.35 ? up : low; put(M, () => { M.ink(h > 0.3 ? 0x7d7667 : 0x4b5143, SURF.plain, 0.08); const z = zm + b, f = (a, o, dn = 0) => [x + a * 1.4, top(b + o * e) - dn, z + o * (e + 0.004)]; M.quad(f(-1, 1), f(1, 1), f(1, -1), f(-1, -1)); M.quad(f(-1, -1, 2.6), f(-1, 1, 2.6), f(-1, 1), f(-1, -1), 0.7, 0.7); M.quad(f(1, 1, 2.6), f(1, -1, 2.6), f(1, -1), f(1, 1), 0.7, 0.7); M.quad(f(1, -1, 2.6), f(-1, -1, 2.6), f(-1, -1), f(1, -1), 0.7, 0.7); if (h > -0.9) { M.ink(0x6a5a44, SURF.wood, 0.1).box(x, h + 0.03, z, 1.05, 0.05, 0.07); } }); } }

  /* ---- the stair */
  { const { x, half, foot, head, n: N } = STAIR, run = (foot - head) / N, rise = (Y - Q) / N, at = (b) => lerp(Q, Y, Math.min(1, Math.max(0, (foot - b) / (foot - head)))); floor(x, (foot + head) / 2, half, (foot - head) / 2, (a, b) => at((foot + head) / 2 + b)); floor(x, head - 0.75, half + 0.05, 0.78, Y); floor(x, foot + 0.46, half + 0.04, 0.48, Q); box(x, foot + 0.46, half + 0.04, 0.46, -1, Q - 0.02);
    put(up, (M) => { for (let i = 0; i < N; i++) { const z = foot - (i + 0.5) * run, h = Q + (i + 1) * rise, w = 0.02 * Math.sin(i * 5.1); M.ink([0x948d7c, 0x8a8372, 0x9d9684][i % 3], SURF.plain, 0.06).box(x - w, (h + Q - 0.1) / 2, z, half + w, (h - Q + 0.1) / 2, run / 2 + 0.012); } M.ink(0x8a8372, SURF.plain, 0.05).box(x, Q / 2, foot + 0.46, half + 0.04, Q / 2, 0.47).box(x, (Y + Q) / 2, head - 0.75, half + 0.04, (Y - Q) / 2, 0.77);
      /* a rope to hold by, on irons */
      M.ink(IRON, SURF.plain); const P = []; for (let i = 0; i <= 5; i++) { const z = foot - 0.2 - i * 1.24, y = at(z); M.box(x - half + 0.08, y + 0.42, z, 0.016, 0.46, 0.016); P.push([x - half + 0.08, y + 0.84, z]); } M.ink(0x9c8558, SURF.cloth, 0.05); for (let i = 1; i < P.length; i++) for (let k = 0; k < 4; k++) { const f = (t) => [P[i - 1][0], lerp(P[i - 1][1], P[i][1], t) - 0.13 * Math.sin(t * Math.PI), lerp(P[i - 1][2], P[i][2], t)], a = f(k / 4), b = f((k + 1) / 4), e = 0.016; M.quad([a[0] - e, a[1], a[2]], [a[0] + e, a[1], a[2]], [b[0] + e, b[1], b[2]], [b[0] - e, b[1], b[2]]); M.quad([a[0], a[1] - e, a[2]], [a[0], a[1] + e, a[2]], [b[0], b[1] + e, b[2]], [b[0], b[1] - e, b[2]]); }
      /* the winters: a stroke of white lead for each, and its fifth across; low ones, middling ones, and the one that took the tent */
      M.ink(0xe4dfd0, SURF.plain, 0.03); for (let i = 0; i < 30; i++) { const h = i === 0 ? 3.55 : i === 16 ? 4.55 : 2.5 + 0.55 * ((i * 7) % 11) / 11, z = 2.95 - i * 0.075 - Math.floor(i / 5) * 0.05; if (h < at(z) + 0.1) continue; M.box(EDGE - 0.02, h, z, 0.02, 0.016, i % 5 === 4 ? 0.05 : 0.032); }
      for (let i = 0; i < 6; i++) M.box(EDGE - 0.02, 2.36 + 0.02 * (i % 2), 2.8 - i * 0.425, 0.012, 0.03, 0.012); });
    const S = 7; for (let i = 0; i < S; i++) { const w = (foot - head) / S, z = foot - (i + 0.5) * w; box(x, z, half, w / 2, -1, at(z + w / 2) - 0.03); } box(x, head - 0.75, half + 0.04, 0.77, -1, Y - 0.02); }

  /* ---- the wall to windward, dry stone, of what the sea and the hill's edge gave: chest high by the stair, over the head by the house */
  { const x = -3.75, z0 = -1.5, z1 = 4.75, top = (z) => lerp(1.15, 1.95, Math.min(1, (z - z0) / 4)); put(up, (M) => { for (let r = 0; r < 9; r++) for (let z = z0 + (r % 2) * 0.22 + R.range(0, 0.1); z < z1;) { const w = R.range(0.17, 0.34), y = r * 0.225; if (y + 0.1 < top(z)) M.ink(R.pick([0x8f8877, 0x7e7869, 0x9b9483, 0x74736a, 0xa49b86]), SURF.plain, 0.12).box(x + R.range(-0.03, 0.03), Y + y + 0.105, Math.min(z + w, z1 + 0.05), 0.27 - r * 0.009, 0.115, w + 0.01, R.range(-0.05, 0.05)); z += w * 2; } M.ink(0x4b473f, SURF.plain, 0.05); for (let z = z0 + 0.25; z < z1; z += 0.5) M.box(x, Y + (top(z) - 0.1) / 2, z, 0.18, (top(z) - 0.1) / 2, 0.255); }); for (let i = 0; i < 5; i++) { const w = (z1 - z0) / 5, z = z0 + (i + 0.5) * w; box(x, z, 0.29, w / 2, Y - 0.3, Y + top(z)); } }

  /* ---- the house */
  { const H = HOUSE, P = new Put(up, Z, CAMP.x, Y, CAMP.z, YAW - slide), ST = 0x958e7d, top = H.high, W = (al, of, a, b, holes) => P.wall(al, of, a, b, -0.1, top, H.th, ST, SURF.stone, holes, { jit: 0.04 }), d = H.door, w = H.window, e = H.west;
    W('a', H.z0, H.x0 - 0.2, H.x1 + 0.2, [[d[0], d[1], -0.2, 1.98], w]); W('a', H.z1, H.x0 - 0.2, H.x1 + 0.2, []); W('b', H.x0, H.z0 + 0.2, H.z1 - 0.2, [e]); W('b', H.x1, H.z0 + 0.2, H.z1 - 0.2, []);
    put(up, (M) => {
      const y = (h) => Y + h, wood = [0x857c6c, 0x6a6154, 0x776e5e, 0x918873];
      /* earth trodden hard, and planks where she stands */
      M.ink(0x6f6350, SURF.plaster, 0.04).box((H.x0 + H.x1) / 2, y(0.006), HULL.z, (H.x1 - H.x0) / 2 - 0.2, 0.012, 1.8); for (let i = 0; i < 9; i++) M.ink(wood[i % 4], SURF.wood, 0.08).box(2.95, y(0.022), 5.4 + i * 0.36, 1.3, 0.014, 0.17);
      /* the door's frame, out of a cabin, and over it the board with some ship's name gone from it */
      M.ink(0x5a5146, SURF.wood, 0.06); for (const s of d) M.box(s, y(1.0), H.z0 - 0.02, 0.055, 1.02, 0.25); M.box((d[0] + d[1]) / 2, y(2.0), H.z0 - 0.02, 0.62, 0.06, 0.25); M.box((w[0] + w[1]) / 2, y(w[2] - 0.03), H.z0 - 0.03, 0.58, 0.035, 0.27); M.box((w[0] + w[1]) / 2, y(w[3] + 0.03), H.z0 - 0.02, 0.58, 0.035, 0.23); for (const s of [w[0], w[1]]) M.box(s, y((w[2] + w[3]) / 2), H.z0 - 0.02, 0.03, 0.38, 0.23);
      M.box(H.x0 - 0.02, y(e[2] - 0.03), (e[0] + e[1]) / 2, 0.24, 0.03, 0.46).box(H.x0 - 0.02, y(e[3] + 0.03), (e[0] + e[1]) / 2, 0.24, 0.03, 0.46);
      /* the two ends, boarded up to her side */
      for (const [x, o] of [[H.x0, -1], [H.x1, 1]]) for (let z = -2.4; z < 2.4; z += 0.3) { const m = z + 0.15, h = Math.min(hullOver(x, Math.abs(z)), hullOver(x, Math.abs(z + 0.3))) - 0.03; if (h > top + 0.05) M.ink(wood[Math.round(Math.abs(z) * 7 + o + 1) % 4], SURF.wood, 0.1).box(x, y((h + top) / 2), HULL.z + m, 0.035, (h - top) / 2, 0.153); }
      /* the ship. Eleven strakes a side, lapped, tar and a stripe of white and the red lead of her bottom; patched with what there was */
      const X0 = HULL.mid - HULL.half, X1 = HULL.stern, K = 24, T = 11, tone = (s, i, k) => { const q = (i * 11 + (k >> 1) * 7 + (s > 0 ? 5 : 0)) % 37; return q === 3 ? 0x5a6a72 : q === 20 ? 0x7b6449 : q === 30 ? 0x8c8574 : i === 0 ? 0x4c4840 : i === 1 ? 0xaaa38f : i < 5 ? [0x57514a, 0x4c4841, 0x625b51][(i + (k >> 2)) % 3] : [0x70463a, 0x664036, 0x7a4e41][(i * 2 + (k >> 2)) % 3]; };
      const pt = (s, x, t, o = 0) => { const [ww, h] = hullAt(x, t); return [x, y(h + o * 0.5), HULL.z + s * (ww + o * (1 - t * 0.6))]; }, xs = (k) => lerp(X0 + 0.03, X1, k / K);
      for (const s of [-1, 1]) for (let i = 0; i < T; i++) for (let k = 0; k < K; k++) { const a = xs(k), b = xs(k + 1), t0 = i / T, t1 = (i + 1) / T, q = [pt(s, a, t0, 0.05), pt(s, b, t0, 0.05), pt(s, b, t1, 0.015), pt(s, a, t1, 0.015)]; M.ink(tone(s, i, k), SURF.wood, 0.09); if (s > 0) M.quad(...q); else M.quad(q[1], q[0], q[3], q[2]);
        const l = [pt(s, a, t0, 0.012), pt(s, b, t0, 0.012)]; M.ink(0x3a352f, SURF.wood, 0.04); if (s > 0) M.quad(l[0], l[1], q[1], q[0], 0.7, 0.7, 0.8, 0.8); else M.quad(l[1], l[0], q[0], q[1], 0.7, 0.7, 0.8, 0.8);
        const r = [pt(s, a, t0, -0.05), pt(s, b, t0, -0.05), pt(s, b, t1, -0.05), pt(s, a, t1, -0.05)]; M.ink(0x776a55, SURF.wood, 0.1); if (s > 0) M.quad(r[1], r[0], r[3], r[2], 0.7, 0.7, 0.85, 0.85); else M.quad(...r, 0.7, 0.7, 0.85, 0.85); }
      /* ribs inside, her keel along the top of her, and her stem */
      for (let x = X0 + 1.1; x < X1; x += 0.72) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = pt(s, x, i / 8, -0.1), b = pt(s, x, (i + 1) / 8, -0.1), e2 = 0.045; M.ink(0x5a4e3e, SURF.wood, 0.08); const q = [[x - e2, a[1], a[2]], [x + e2, a[1], a[2]], [x + e2, b[1], b[2]], [x - e2, b[1], b[2]]]; if (s > 0) M.quad(q[1], q[0], q[3], q[2]); else M.quad(...q); }
      for (let k = 0; k < K; k++) { const a = xs(k), b = xs(k + 1), ha = hullAt(a, 1)[1], hb = hullAt(b, 1)[1], f = (x, h, z) => [x, y(h), HULL.z + z], j = 0.075, hi = 0.3; M.ink(0x6a6050, SURF.wood, 0.06); M.quad(f(a, ha + hi, j), f(b, hb + hi, j), f(b, hb + hi, -j), f(a, ha + hi, -j)); M.quad(f(a, ha - 0.1, j), f(b, hb - 0.1, j), f(b, hb + hi, j), f(a, ha + hi, j)); M.quad(f(b, hb - 0.1, -j), f(a, ha - 0.1, -j), f(a, ha + hi, -j), f(b, hb + hi, -j)); }
      { const a = X0 + 0.03; for (let i = 0; i < 6; i++) { const h0 = lerp(HULL.eave - 0.45, HULL.eave + HULL.high - 0.2, i / 6), h1 = lerp(HULL.eave - 0.45, HULL.eave + HULL.high - 0.2, (i + 1) / 6); M.ink(0x6a6050, SURF.wood, 0.06).box(a - 0.03 + 0.03 * i, y((h0 + h1) / 2), HULL.z, 0.14, (h1 - h0) / 2 + 0.02, 0.085); } }
      /* what is left of her stern: the ends of her planks, and a beam to carry them on two props */
      M.ink(0x5a4e3e, SURF.wood, 0.08).box(X1 - 0.1, y(HULL.eave - 0.02), HULL.z, 0.09, 0.09, hullAt(X1, 0)[0] + 0.05); for (const s of [-1, 1]) M.box(X1 - 0.1, y(HULL.eave / 2 - 0.05), HULL.z + s * (hullAt(X1, 0)[0] - 0.2), 0.075, HULL.eave / 2, 0.075, 0.1);
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, t = (i + 0.5) / 10, p = pt(s, X1, t), l = 0.12 + 0.3 * ((i * 7) % 5) / 5; M.ink(wood[i % 4], SURF.wood, 0.1).box(p[0] + l * 0.5, p[1] - 0.05, p[2], l, 0.03, 0.09); }
      /* the plate she sits on: closes her off from the walls' tops */
      for (let k = 0; k < K; k++) { const a = xs(k), b = xs(k + 1); if (a < H.x0 - 1.2 || b > H.x1 + 0.3) continue; for (const s of [-1, 1]) { const za = HULL.z + s * hullAt(a, 0)[0], zb = HULL.z + s * hullAt(b, 0)[0], zi = HULL.z + s * 1.8, h = top - 0.01; M.ink(0x5f5546, SURF.wood, 0.06); if (s > 0) M.quad([b, y(h), zi], [a, y(h), zi], [a, y(h - 0.03), za], [b, y(h - 0.03), zb]); else M.quad([a, y(h), zi], [b, y(h), zi], [b, y(h - 0.03), zb], [a, y(h - 0.03), za]); } }
      /* the chimney: stone to her turn, and a length of iron pipe out of some galley */
      M.ink(0x8a8372, SURF.stone, 0.05).box(4.15, y(1.9), 8.35, 0.36, 1.95, 0.4); M.ink(0x2f2d2b, SURF.plain, 0.05).drum(4.15, y(3.8), 8.35, 0.13, 0.13, 1.15, 10, false).drum(4.15, y(4.98), 8.35, 0.27, 0.05, 0.2, 10);
      M.ink(0x2a2623, SURF.plaster, 0.04).box(3.78, y(0.55), 8.3, 0.02, 0.4, 0.26);
      /* a gutter of a split spar, along her west side and round to the butts */
      M.ink(0x6a5a44, SURF.wood, 0.06); { const z = HULL.z - HULL.wide - 0.12, f = (x) => HULL.eave - 0.02 - (x + 2.8) * 0.028; for (let x = -2.6; x < 5.2; x += 0.65) { M.box(x + 0.32, y(f(x)), z, 0.34, 0.014, 0.075); for (const s of [-1, 1]) M.box(x + 0.32, y(f(x) + 0.04), z + s * 0.075, 0.34, 0.045, 0.012); } }
    });
    const s0 = H.x0 - 0.2, s1 = HULL.stern, m = (s0 + s1) / 2, h = (s1 - s0) / 2;   /* the ship's side is solid from without, and from within no lower than it is seen to be */
    for (const s of [-1, 1]) { box(m, HULL.z + s * 2.32, h, 0.36, Y + top, Y + 2.95); box(m, HULL.z + s * 1.5, h, 0.62, Y + 3.0, Y + 3.72); } box(m, HULL.z, h, 1.0, Y + 3.75, Y + 4.3); box(s0 - 0.55, HULL.z, 0.55, 1.6, Y + 1.9, Y + 3.7); box(4.15, 8.35, 0.36, 0.4, Y - 0.3, Y + 4.8); for (const s of [-1, 1]) box(HULL.stern - 0.1, HULL.z + s * (hullAt(HULL.stern, 0)[0] - 0.2), 0.08, 0.08, Y - 0.2, Y + 2);
    floor(0.85, HULL.z, 5.4, HULL.wide - 0.35, (a, b) => Y + hullOver(0.85 + a, Math.abs(b)) + 0.03);   /* and a gull, or anybody, may stand on her */ }
}
