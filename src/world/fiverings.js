/* global THREE */
// The five rings (Session 3837; docs/regions/the-sea.md, the fourth of the seven places): pieces of the wind's gate, standing in the air over five sheer
// rocks in a line. Glide through all five in one flight; the rising air between them is weaker each time. Here is what is built, and every number of it;
// what goes on is world/fiverings-live.js. In its own numbers, as the lighthouse is: the third rock is the middle, y = 0 the sea.
//   `u` runs along the flight and `v` to its right. The first rock is the broad one: a quay in the lee, a stair cut round it that goes on, where the cut
// treads have fallen, by treads that hang in the air, and a crown with a tongue of stone laid out toward the first ring. One runs off the tongue, through it.
//   A ring is no circle. It is two halves of one, drawn apart and slipped, three and four bands deep, each band broken off where it broke; taller than it is
// wide; with one split slab upright beside it, as the gate itself has (OG-037). It is cut and lettered by the old stones' own kit (world/oldstone.js), and
// touches nothing. Past the last of them, a hundred metres up, hangs a round court of the same stone with something on it, and no way to it that one can see.
import { Mesher, SURF } from './kit.js';
import { Cut, kinOf, stoneOf } from './oldstone.js';
import { glowMesher, glowMesh } from './glow.js';
import { drawStack, stack, stackField, stackSurf } from './stack.js';

const DX = -0.8, DZ = -0.6, D = Math.PI / 180;
export const DIR = [DX, DZ], YAW = Math.atan2(-DX, -DZ);
export const at = (u, v) => [u * DX - v * DZ, u * DZ + v * DX], back = (x, z) => [x * DX + z * DZ, -x * DZ + z * DX];
/* where each ring's middle is; the opening's half width and half height */
export const GAP = 84, OPEN = [8.6, 10.5];
export const RINGS = [{ u: -168, v: 0, y: 39.4 }, { u: -84, v: 3, y: 42.6 }, { u: 0, v: -3, y: 48.6 }, { u: 84, v: 2, y: 51.8 }, { u: 168, v: 0, y: 53 }];
/* the rising air: between one ring and the next, each slower than the last; and the great one that stands past them all once they have all been flown */
export const AIR = [8.6, 6.8, 5.2, 3.8].map((rise, i) => ({ id: 'rings:' + i, u: RINGS[i].u + GAP * 0.5, v: (RINGS[i].v + RINGS[i + 1].v) / 2, r: 15, rise, tall: 88 - i * 6 }));
export const GREAT = { id: 'rings:great', u: 216, v: 0, r: 19, rise: 15, tall: 146 };
export const COURT = { u: 216, v: 33, y: 112, r: 9.6 };
/* the first rock: its middle, its crown, the quay at its foot and the stair (degrees round it, and metres from its middle) */
export const FIRST = { u: -182, v: 0, top: 30, tongue: 14 };
const [CX, CZ] = at(FIRST.u, FIRST.v);
export const QUAY = { x: CX, z: CZ + 24.5, hx: 8, hz: 4.5, top: 1.3 };
const STAIR = { from: 96, turn: 3.2, n: 73, rise: 0.395, cut: 44 };
export const treads = () => { const o = []; for (let i = 0; i < STAIR.n; i++) { const hung = i >= STAIR.cut, gap = hung && (i - STAIR.cut) % 6 > 3; if (gap) continue; const a = (STAIR.from + i * STAIR.turn) * D, y = QUAY.top + (i + 1) * STAIR.rise, r1 = i < 16 ? 23.5 - i * 0.2 : 20.3, r0 = 11.5; o.push({ i, hung, a, y, r0: hung && i < STAIR.n - 2 ? 16.4 : r0 /* (the last runs in to the crown) */, r1: hung ? 20 : r1 }); } return o; };
export const CROWN = [CX, FIRST.top, CZ];
const PALE = [0xa9a493, 0xb1ab99, 0xa39d8c, 0xb6b09e, 0x9d9888], WALK = 0xb9b3a0;

/* the bands: from the middle, in units of 4.3 m; and each ring's pieces: [side, band, from, to (degrees, 90 is up), how thick, how far slipped asleep] */
export const UNIT = 4.3, TALL = 1.22;
const BANDS = [[2.0, 2.42], [2.52, 3.04], [3.16, 3.76], [3.9, 4.42]];
const SHAPE = [
  { seed: 11, parts: [['l', 0, 98, 232, 0.5, -4], ['l', 1, 112, 226, 0.46, 5], ['l', 2, 128, 214, 0.42, -4], ['l', 3, 150, 196, 0.36, 6], ['r', 0, -50, 74, 0.5, 4], ['r', 1, -40, 58, 0.46, -5], ['r', 2, -18, 40, 0.42, 5], ['o', 1, 66, 78, 0.4, 0], ['o', 3, 206, 215, 0.3, 0], ['o', 2, 50, 58, 0.36, 0]], slab: -1 },
  { seed: 23, parts: [['l', 0, 104, 262, 0.5, 5], ['l', 1, 132, 250, 0.46, -5], ['l', 2, 160, 232, 0.42, 6], ['r', 0, -66, 62, 0.5, -4], ['r', 1, -58, 76, 0.46, 5], ['r', 2, -30, 66, 0.42, -5], ['r', 3, 2, 50, 0.36, 5], ['o', 0, 72, 84, 0.42, 0], ['o', 2, 74, 82, 0.34, 0], ['o', 1, 116, 124, 0.38, 0]], slab: 1 },
  { seed: 37, parts: [['l', 0, 96, 256, 0.5, -6], ['l', 1, 104, 240, 0.46, 5], ['l', 2, 116, 196, 0.42, -5], ['l', 3, 126, 164, 0.36, 7], ['r', 0, -72, 40, 0.5, 5], ['r', 1, -64, 28, 0.46, -6], ['o', 0, 52, 66, 0.44, 0], ['o', 1, 40, 50, 0.4, 0], ['o', 3, 174, 182, 0.3, 0]], slab: -1 },
  { seed: 53, parts: [['l', 0, 120, 250, 0.5, 6], ['l', 1, 142, 244, 0.46, -6], ['r', 0, -70, 82, 0.5, -5], ['r', 1, -56, 70, 0.46, 6], ['r', 2, -36, 58, 0.42, -6], ['r', 3, -12, 30, 0.36, 7], ['o', 0, 98, 110, 0.44, 0], ['o', 1, 122, 132, 0.4, 0], ['o', 3, 40, 48, 0.3, 0]], slab: 1 },
  { seed: 71, parts: [['l', 0, 112, 214, 0.5, -7], ['l', 1, 124, 202, 0.46, 7], ['l', 2, 140, 184, 0.42, -7], ['r', 0, -62, 48, 0.5, 6], ['r', 1, -46, 34, 0.46, -7], ['o', 0, 60, 76, 0.44, 0], ['o', 0, 226, 240, 0.44, 0], ['o', 1, 212, 222, 0.4, 0], ['o', 2, 40, 50, 0.36, 0], ['o', 2, 196, 206, 0.36, 0]], slab: -1 },
];
/* the half it is of stands this far out from the middle, in units, awake: so that the opening is as wide as it is said to be */
const APART = { l: [-0.22, 0.12], r: [0.22, -0.1] };

/* one ring: a group at its middle, facing along the flight; its moving parts; its own light (`uSt`: world/oldstone.js) */
function ring(i, Z) {
  const q = RINGS[i], S = SHAPE[i], [x, z] = at(q.u, q.v), g = new THREE.Group(), mat = stoneOf(kinOf('wind'), { form: 'great', size: 0.21, r: 4.42, y: q.y - 20, grown: 0.45 }), parts = []; mat.userData.u.uEdge.value = 0.5; g.name = 'sea:ring' + i; g.position.set(x, q.y, z); g.rotation.y = YAW; g.scale.set(UNIT, UNIT * TALL, UNIT);
  const join = {}, slices = new Map();
  S.parts.forEach(([side, b, a0, a1, th, slip], n) => {
    const [r0, r1] = BANDS[b], far = side === 'o' ? (a0 > 90 && a0 < 270 ? 'l' : 'r') : side, C = new Cut(3.9); C.ring = b + 1; C.arc(r0, r1, a0 * D, a1 * D, th, S.seed + n * 7, { worn: 0.03, sign: 0.21, jag: side === 'o' ? 0.3 : 0.42 });
    const m = C.mesh('sea:ring' + i + ':' + n, mat), mid = (a0 + a1) / 2 * D, rm = (r0 + r1) / 2; g.add(m); parts.push({ m, side, b, home: APART[far], dir: [Math.cos(mid), Math.sin(mid)], slip: slip * D, seed: S.seed + n });
    if (side === 'o') { const px = Math.cos(mid) * rm, py = Math.sin(mid) * rm; m.geometry.translate(-px, -py, 0); m.geometry.computeBoundingSphere(); parts[parts.length - 1].at = [px, py]; }
    /* what stops a body: upright slices of it, as wide as a man */
    const [ox, oy] = APART[far], w = 0.14; for (let a = a0; a <= a1; a += 1.5) for (const r of [r0, (r0 + r1) / 2, r1]) { const X = Math.cos(a * D) * r + ox, Y = Math.sin(a * D) * r + oy, k = Math.round(X / (w * 2)) + ':' + n + ':' + (Math.abs(X - ox) >= r0 ? 2 : Y > oy ? 1 : 0) /* (out past the inside of the band it is one piece from top to bottom, and was two with a way through between them; Session 3874) */, s = slices.get(k); if (s) { s[1] = Math.min(s[1], Y); s[2] = Math.max(s[2], Y); } else slices.set(k, [Math.round(X / (w * 2)) * w * 2, Y, Y, th / 2, w]); }
  });
  /* the slab that stands beside it, split from top to bottom with a line of light down the split */
  { const s = S.slab, C = new Cut(3.9), xs = s < 0 ? [[-5.35, -4.92], [-4.86, -4.5]] : [[4.5, 4.86], [4.92, 5.35]], cols = 20 * 3; xs.forEach(([x0, x1], k) => { const y0 = -2.3 + 0.5 * k, y1 = 3.5 - 1.1 * ((k + (s < 0 ? 0 : 1)) % 2); C.ring = 7 + k + cols; C.arc(x0, x1, y0, y1, 0.5, S.seed + 90 + k, { straight: true, worn: 0.03, sign: 0.21, jag: 0.5 }); slices.set('s' + k, [(x0 + x1) / 2, y0, y1, 0.25, (x1 - x0) / 2]); }); const m = C.mesh('sea:ring' + i + ':slab', mat); g.add(m); parts.push({ m, side: 'slab', b: 4, home: [0, 0], dir: [s, 0], slip: 0, seed: S.seed + 90 }); }
  const c = Math.cos(YAW), n = Math.sin(YAW); for (const [X, y0, y1, h, w] of slices.values()) Z.box(x + X * UNIT * c, z - X * UNIT * n, w * UNIT, h * UNIT, YAW, q.y + y0 * UNIT * TALL, q.y + y1 * UNIT * TALL);
  return { g, mat, parts, x, z, y: q.y, i, st: mat.userData.u.uSt.value };
}
/* the court: a floor of rings laid flat, broken at its edge; what is left of a ring standing over the far side of it; and slabs that hang down under it, one of
   them the height of a tower. (It was the floor alone, and from below that was a saucer in the sky) */
function court(Z) {
  const [x, z] = at(COURT.u, COURT.v), g = new THREE.Group(), mat = stoneOf(kinOf('wind'), { form: 'great', size: 0.2, r: 3, y: COURT.y - 30, grown: 0.5 }), S = 3.2, c = Math.cos(YAW), n = Math.sin(YAW), w = (a, b) => [x + a * c + b * n, z - a * n + b * c]; mat.userData.u.uEdge.value = 0.1; g.name = 'sea:court'; g.position.set(x, COURT.y, z); g.rotation.y = YAW; let k = 0;
  const put = (C, X, Y, Zz, flat) => { const m = C.mesh('sea:court:' + k++, mat); m.scale.setScalar(S); m.position.set(X, Y, Zz); if (flat) m.rotation.x = -Math.PI / 2; g.add(m); return m; };
  const pie = (r0, r1, a0, a1, y) => { const q = Math.ceil((a1 - a0) / 24); for (let i = 0; i < q; i++) { const a = (a0 + (a1 - a0) * i / q) * D, b = (a0 + (a1 - a0) * (i + 1) / q) * D, P = (r0 > 0 ? [[a, r0], [a, r1], [b, r1], [b, r0]] : [[a, r1], [b, r1], [a, 0]]).map(([t, r]) => w(Math.cos(t) * r * S, -Math.sin(t) * r * S)); Z.prism(P, y - 1.6, y - 0.02); Z.prism(P, 0, 0, y); } };
  for (const [r0, r1, a0, a1, dy] of [[0.001, 0.5, 0, 360, 0], [0.56, 1.16, 0, 360, 0], [1.24, 1.96, 0, 360, 0], [2.06, 2.9, 24, 104, 0], [2.06, 2.7, 168, 214, -0.35], [2.06, 3.1, 262, 316, 0]]) { const C = new Cut(3); C.ring = 1 + k % 5; C.arc(r0, r1, a0 * D, a1 * D, 0.5, 61 + k, { jag: a1 < 360 ? 0.5 : 0, worn: 0.03, sign: 0.2 }); put(C, 0, COURT.y * 0 + dy - 0.8, 0, true); if (r0 > 2) pie(2, r1 - 0.05, a0 + 2, a1 - 2, COURT.y + dy); } pie(0, 2.02, 0, 360, COURT.y);
  /* what stands: two halves of a ring over the far side, and the tall slab by them */
  for (const [r0, r1, a0, a1, dx] of [[1.75, 2.15, 104, 188, -0.3], [2.25, 2.75, 116, 176, -0.3], [2.85, 3.4, 134, 166, -0.3], [1.75, 2.15, -12, 78, 0.3], [2.25, 2.75, 2, 58, 0.3]]) { const C = new Cut(3); C.ring = 1 + k % 5; C.arc(r0, r1, a0 * D, a1 * D, 0.4, 61 + k, { jag: 0.5, worn: 0.03, sign: 0.2 }); put(C, dx * S, -0.6, -7.4); for (let a = a0; a < a1; a += 5) { const r = (r0 + r1) / 2, [X, Q] = w((Math.cos((a + 2.5) * D) * r + dx) * S, -7.4), y = COURT.y - 0.6 + Math.sin((a + 2.5) * D) * r * S; Z.box(X, Q, 0.75, 0.64, YAW, y - 0.9, y + 0.9); } }
  for (const [X, Q, y0, y1, hw, dep] of [[8.1, -7.2, -19, 13, 0.32, 0.5], [9.9, -7.2, -9, 8.5, 0.24, 0.45], [-2.6, 1.6, -13, -1.7, 0.4, 0.5], [0.2, -1.4, -21, -1.7, 0.44, 0.55], [2.9, 2.2, -8.5, -1.7, 0.36, 0.5]]) { const C = new Cut(3); C.ring = 7 + k + 60; C.arc(-hw, hw, y0 / S, y1 / S, dep, 80 + k, { straight: true, worn: 0.04, sign: 0.2, jag: 0.7 }); put(C, X, 0, Q); const [a, b] = w(X, Q); Z.box(a, b, hw * S, dep * S / 2, YAW, COURT.y + y0, COURT.y + y1); }
  return { g, mat, st: mat.userData.u.uSt.value, x, z };
}

/* what is drawn grey and solid of it, for world/sea.js (`BUILD`): the rocks, the quay, the stair, the tongue. Gives how far it reaches */
/* `tops`: the rocks under the rings from the second on (the gulls sit on them) */
export const MADE = { rings: [], court: null, glow: null, tops: [], surf: null };
/* the rocks. The first is broad and the stair is cut in it: under the cut treads its stone comes out as far as they do (`shape`), over them the face is cut back,
   and where the cut treads end the cliff they were cut in has fallen, and only the treads that hang are left */
const LAST = STAIR.from + (STAIR.cut - 1) * STAIR.turn + 2.2, deg = (a) => { let d = a / D; while (d < STAIR.from - 100) d += 360; while (d >= STAIR.from + 260) d -= 360; return d; };
const stairY = (d) => QUAY.top + ((d - STAIR.from) / STAIR.turn + 1) * STAIR.rise, HEAD0 = stairY(LAST);
const CUT = {
  line: (a) => { const d = deg(a), y = d <= LAST && d >= STAIR.from ? stairY(d) : d > LAST ? HEAD0 - (HEAD0 - 1.2) * Math.min(1, (d - LAST) / 90) : 1.2; return y - 0.9; },
  shape: (a, y, r, s) => {
    const d = deg(a), on = d >= STAIR.from - 1.8 && d <= LAST, h = stairY(d) - 0.9; let far = y > 1 ? 15.9 : 22.5;
    /* the shoulder it has on the side one comes from, that the fallen cliff left standing: it goes up two thirds of the way */
    const so = Math.abs(Math.atan2(Math.sin(a - 0.3), Math.cos(a - 0.3))) / 0.78; if (so < 1 && y > -1) { const k = (1 - so * so) * Math.min(1, Math.max(0, (20.5 - 6 * so - y) / 2.6)); far += 6 * k; r += 7.5 * k * (1 - 0.018 * Math.max(0, y)); }
    if (d > 60 && d < STAIR.from && y > -1) far = Math.min(far, 18.4);
    if (on && (s < 0 || !s && y < h)) { const i = (d - STAIR.from) / STAIR.turn, r1 = i < 16 ? 23.5 - Math.max(0, i) * 0.2 : 20.3; return Math.max(r1 - 0.3 + (h - y) * 0.05 + Math.max(-0.05, Math.min(1.5, (r - 13.6) * 0.6)), Math.min(r, 23)); }
    return Math.min(r, far); },
};
const near = (x, z) => { const [u, v] = back(x, z); return Math.abs(v) < 3.6 && u > FIRST.u - 4 || Math.hypot(x - CX, z - CZ) > 9 && Math.abs(deg(Math.atan2(z - CZ, x - CX)) - 334) < 9; };
const STACKS = [
  { id: 'ring:0', u: FIRST.u, v: 0, top: FIRST.top, foot: 20.5, waist: 15, crown: 14.6, sides: 9, columns: 116, clefts: [[20, 8, 3.4, 4], [350, 5, 2, 12], [62, 5, 1.6, 9]], notch: [10, 60, 3], dip: 0.02, white: 285, keep: near, ...CUT },
  /* a leaning one, thin across the flight, with a split down it */
  { id: 'ring:1', ring: 1, foot: 11.6, waist: 6.6, crown: 7.4, long: 1.3, turn: 60, sides: 6, lean: [4.6, 2.2], clefts: [[200, 11, 3.2, 5], [75, 8, 2, 14]], notch: [250, 75, 2.6], dip: 0.1, white: 130 },
  /* two that were one */
  { id: 'ring:2', ring: 2, foot: 11.2, waist: 8.4, crown: 6.6, sides: 7, lean: [-2.4, 1.4], clefts: [[320, 9, 2.6, 8]], notch: [160, 60, 2.2], dip: 0.07, white: 215 },
  { id: 'ring:2b', u: 3, v: 10.5, top: 25.5, foot: 5.4, waist: 3.2, crown: 1.7, sides: 5, lean: [2.6, 0.6], notch: [40, 70, 1], dip: 0.12, columns: 44, white: 215 },
  /* a head on a neck: the waves have nearly had it */
  { id: 'ring:3', ring: 3, foot: 11.4, waist: 4.9, crown: 8.6, mid: 0.34, sides: 6, long: 1.1, turn: 140, lean: [1, -1.6], clefts: [[95, 8, 2, 20]], notch: [300, 110, 2], dip: 0.09, white: 20 },
  /* the last, split from its top nearly to the water, and a splinter off it */
  { id: 'ring:4', ring: 4, foot: 11.8, waist: 8, crown: 5.8, sides: 7, long: 1.24, turn: 20, lean: [-3.6, -2.2], clefts: [[130, 13, 4.4, 9], [250, 7, 2.2, 3]], notch: [60, 60, 2.4], dip: 0.13, white: 330 },
  { id: 'ring:4b', u: 160, v: -11.5, top: 17, foot: 4.6, waist: 2.5, crown: 1.5, sides: 5, lean: [-1.2, 1.4], dip: 0.14, columns: 40, bare: true },
  /* what is left of others, low in the water, off the line */
  ...[[-128, 46, 15, 6], [-40, -52, 9, 5], [-26, -60, 17, 7], [44, 50, 12, 6], [128, -44, 21, 7], [140, -52, 8, 5], [206, 52, 13, 6]].map(([u, v, top, r], i) => ({ id: 'ring:s' + u, u, v, top, foot: r * 1.45, waist: r * 0.85, crown: r * [0.42, 0.7, 0.36, 0.5, 0.55, 0.75, 0.4][i], sides: 5 + i % 3, long: 1 + 0.12 * (i % 4), turn: i * 50, lean: [Math.sin(i * 2.1) * r * 0.3, Math.cos(i * 1.7) * r * 0.3], clefts: [[i * 77, 14, r * 0.35, 2]], notch: [i * 131, 80, r * 0.22], dip: 0.12, columns: 48, bare: r * 0.6 < 3.1 || i % 2 === 0, white: i * 99 })),
];
export function buildRings(M, Z) {
  const W = glowMesher(3837), list = STACKS.map((q) => { const e = q.ring ? RINGS[q.ring] : q, [x, z] = at(e.u, e.v); return stack({ ...q, x, z, top: q.top ?? e.y - 15.5 }); });
  Z.rock = stackField(list); M.m.identity(); for (const q of list) drawStack(M, q); MADE.surf = stackSurf(list, 'sea:rings:water:surf'); MADE.tops = list.filter((q) => q.P.ring); const c = list[0];
  /* the quay and its two water stairs */
  M.at(0, 0, 0); const block = (x, y, z, hx, hy, hz, yaw = 0, ink = WALK) => { M.ink(ink, SURF.block, 0.08).box(x, y, z, hx, hy, hz, yaw); Z.box(x, z, hx, hz, yaw, y - hy, y + hy - 0.14); Z.floor(x, z, hx, hz, yaw, y + hy); }; /* (its side stops short of its top, or a foot is not let up a step) */
  block(QUAY.x, QUAY.top - 4, QUAY.z, QUAY.hx, 4, QUAY.hz); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) block(QUAY.x + e * (QUAY.hx + 0.6 + i * 0.75), QUAY.top - 4.3 - i * 0.42, QUAY.z + 1.5, 0.6, 4, 2.4); block(QUAY.x, 0.2, CZ + 18.5, 5, 1.1, 2.4);
  for (const e of [-1, 1]) { M.ink(PALE[1], SURF.stone, 0.1).drum(QUAY.x + e * 6.4, QUAY.top, QUAY.z + 3.4, 0.42, 0.34, 0.9, 8); Z.circle(QUAY.x + e * 6.4, QUAY.z + 3.4, 0.42, 0, QUAY.top + 0.9); }
  /* the stair: cut in the rock as far as it was cut, and then the treads alone, in fours with a leap between */
  for (const t of treads()) {
    const rm = (t.r0 + t.r1) / 2, hr = (t.r1 - t.r0) / 2, x = CX + Math.cos(t.a) * rm, z = CZ + Math.sin(t.a) * rm, yaw = -t.a, w = t.hung ? 0.62 : 0.66, h = t.hung ? 0.24 : 0.9, sag = t.hung ? 0 : 0; block(x, t.y - h - sag, z, hr, h, w, yaw, t.hung ? 0xc4beac : WALK);
    if (t.hung) { const e = 0.03; W.glow(0.85, true, 0.3, 0.06).box(x - Math.sin(t.a) * -(w + e) , t.y - h, z + Math.cos(t.a) * -(w + e), hr * 0.86, 0.12, 0.012, yaw); W.box(CX + Math.cos(t.a) * (t.r1 + 0.02), t.y - h, CZ + Math.sin(t.a) * (t.r1 + 0.02), 0.012, 0.11, w * 0.8, yaw); }
  }
  /* a landing at its head, and the tongue out toward the first ring, with a line of the script down either side */
  { const t = treads().pop(), a = t.a + 4.6 * D; block(CX + Math.cos(a) * 14.6, FIRST.top - 0.5, CZ + Math.sin(a) * 14.6, 5, 0.52, 0.85, -a); }
  { const along = (u0, u1, hv, y, hy, v = 0) => { const [x, z] = at(FIRST.u + (u0 + u1) / 2, v); return [x, y, z, hv, hy, (u1 - u0) / 2, YAW]; }; block(...along(-3, FIRST.tongue, 3, FIRST.top + 0.05 - 0.6, 0.62)); for (const e of [-1, 1]) { block(...along(-3, FIRST.tongue - 0.2, 0.28, FIRST.top + 0.2, 0.17, e * 3.05), 0xc4beac); W.glow(0.8, true, 0.3, 0.06).box(...along(-2.8, FIRST.tongue - 0.4, 0.012, FIRST.top + 0.2, 0.1, e * 2.76)); W.box(...along(-2.6, FIRST.tongue - 0.6, 0.12, FIRST.top + 0.38, 0.01, e * 3.05)); } }
  M.m.identity(); MADE.rings = RINGS.map((_, i) => ring(i, Z)); MADE.court = court(Z); MADE.glow = glowMesh(W, 'sea:rings:glow'); MADE.crown = c;
  return 300;
}
