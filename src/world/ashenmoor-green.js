/* global THREE */
/* Ashenmoor's green, its trees and what stands in its gardens (Session 4194; Michael's A of 2 January 2027, "Walls, orchards,
   sheep and an old oak"). The walls are `ashenmoor-walls.js`; the plan, `docs/regions/ashenmoor-finished.md`.
   - THE GREEN lies over the square's cobbles inside a ring of set stones (`ASHEN.green`, world/land.js, which paints the ground).
     A stone is under a step high and holds a foot, so it stops nobody; where a way of the village's crosses the ring none is set (`OPEN`).
   - THE OAK stands west of the green's middle, so that the Old Gate stays in sight at the end of the road from the crypt. Its seat
     goes all the way round: "Sit down" sits the player on the side they came to, looking out (`sit`, below).
   - TREES are the vale's own shapes (render/flora.js), planted one by one, and drawn as it draws them: the wind and the burning know them.
     None stands on a way that anybody walks, nor hangs over one low enough to be in the camera's way.
   - THE GARDENS say whose they are: Mira grows lavender and keeps bees, Edna physic herbs in rows, Finn's household feeds itself
     (and he has put up a scarecrow), the washerwoman has her lines and the field hand beside her the ricks; Sera has a post to
     strike at, and Bram logs to the eaves of the forge.
   What is not a tree is one mesh, `ashenmoor:green`. In the burned village it stands black (`sootGreen`; world/burned.js) */
import { Mesher, SURF } from './kit.js';
import { plot, rick, cart, THINGS, finishSteps, roll } from './ironhaven-farms-kit.js';
import { beam } from './ironhaven-outside-kit.js';
import { REST } from './ironhaven-roomfolk-poses.js';
import { HOUSES } from './layout.js';
import * as Land from './land.js';
import { Input } from '../core/input.js';
import { G } from '../game/ctx.js';
import { smooth } from '../core/util.js';

const H = (x, z) => Land.heightAt(x, z), E = Math.PI / 2, PLANK = [0x6f5a42, 0x665340, 0x7a6449], LEG = 0x4a3a2a, SOIL = [0x4a3a28, 0x433424];

/* ---------------- the trees: [x, z, size, shape, colour] ---------------- */
const TINT = { oak: [0.1, 0.19, 0.045], oak2: [0.13, 0.215, 0.045], turn: [0.42, 0.3, 0.05], apple: [0.15, 0.23, 0.06], birch: [0.26, 0.32, 0.06] };
/* (oak 0 carries its lowest leaves at two and a half times a man's reach, oak 1 a little under: so 0 is for the great ones) */
const GREAT = [
  [-74, 217.5, 1.35, 'oak0', 'oak'], [-15.5, 222, 1.4, 'oak0', 'oak2'], [-52, 104, 1.3, 'oak0', 'oak'], [-88.5, 140.5, 1.3, 'oak0', 'oak2'], [-114, 147, 1.15, 'oak0', 'oak'], [-20.5, 180.3, 0.95, 'oak0', 'oak2'],
  [-70.5, 176.5, 1.25, 'oak0', 'oak2'], [-8, 120, 1.25, 'oak0', 'oak'], [18.5, 104, 1.2, 'oak0', 'oak2'], [-75, 250, 1.2, 'oak0', 'turn'], [-9, 236, 1.3, 'oak0', 'oak'], [9, 172, 1.2, 'oak0', 'oak'],
  [-21, 91, 1.1, 'oak0', 'oak2'], [-58, 127.5, 1.25, 'oak0', 'turn'], [-64.8, 157.6, 0.9, 'birch0', 'birch'], [-57, 204.6, 0.85, 'birch0', 'birch'],
];
const APPLES = [
  [-62, 228.8], [-62.5, 235], [-62, 241], [-68.5, 241.5], [-68, 228.5], [-40, 236], [-40.6, 242], [-34, 237], [-33.6, 242.5], [-27.5, 236], [-27, 242], [-20.5, 237], [-20, 242.5],
  [-41, 97.5], [-48, 96], [-38.5, 119.5], [-43, 115], [-42.5, 121.5], [-98, 130], [-105, 129], [-98, 137], [-72, 129], [-85, 128], [-79, 129.5], [-20, 197.5], [-15, 190.5],
];
const OAK = 1.55;   /* the old oak's size */

function plant(group, zone) {
  const made = G.flora.made, by = new Map(), o = new THREE.Object3D(), c = new THREE.Color(), q = Land.ASHEN.oak;
  const L = [[q.x, q.z, OAK, 'oak0', 'oak2'], ...GREAT, ...APPLES.map(([x, z], i) => [x, z, 0.5 + 0.12 * roll(4194, 1, i), 'oak1', 'apple'])];
  L.forEach((t, i) => { if (!by.has(t[3])) by.set(t[3], []); by.get(t[3]).push([...t, i]); });
  for (const [k, list] of by) {
    const S = made.shapes[k.slice(0, -1)], sh = S[+k.slice(-1) % S.length];
    for (const [part, geo, mat] of [['trunk', sh.trunk, made.trunkMat], ['leaf', sh.leaf, made.leafMats[sh.tex]]]) {
      if (!geo) continue; const m = new THREE.InstancedMesh(geo, mat, list.length); m.name = 'ashenmoor:trees-' + part;
      list.forEach((t, j) => { o.position.set(t[0], H(t[0], t[1]) - 0.1, t[1]); o.rotation.y = roll(5, 1, t[5]) * 6.28319; o.scale.setScalar(t[2]); o.updateMatrix(); m.setMatrixAt(j, o.matrix); if (part === 'leaf') m.setColorAt(j, c.setRGB(...TINT[t[4]])); });
      m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
    }
    if (zone) for (const t of list) { const y = H(t[0], t[1]); zone.circle(t[0], t[1], sh.rad * t[2] + 0.06, y - 1, y + 5.5 * t[2]); }
  }
}

/* ---------------- what grows in a bed ----------------
   A leaf is one blade seen from both sides. Each is called with the bed's frame, whose `land` is the top of its soil */
const blade = (M, x, y, z, a, out, h, w) => { const c = Math.cos(a), s = Math.sin(a), A = [x - s * w * 0.35, y, z + c * w * 0.35], D = [x + s * w * 0.35, y, z - c * w * 0.35], B = [x + c * out * 0.6 - s * w, y + h * 0.7, z + s * out * 0.6 + c * w], C = [x + c * out * 0.6 + s * w, y + h * 0.7, z + s * out * 0.6 - c * w], T = [x + c * out, y + h, z + s * out]; for (const [p, q, r] of [[A, D, C], [A, C, B], [B, C, T]]) { M.tri(p, q, r); M.tri(r, q, p); } };
const rows = (K, w, d, n, m, seed, one) => { for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { if (roll(seed, i, k) < 0.07) continue; const x = -w + 2 * w * (k + 0.5) / m + 0.1 * (roll(seed, 5, i * 31 + k) - 0.5), z = -d + 2 * d * (i + 0.5) / n + 0.08 * (roll(seed, 6, i * 31 + k) - 0.5); one(x, K.land(x, z) - 0.02, z, i, k, roll(seed, 7, i * 31 + k)); } };
/* low cushions, a kind to a row: [leaf, sprigs, height, half its width] */
const HERBS = {
  herbs: [[0x4c5a3e, 0x5f6e4c, 0.2, 0.17], [0x3c4c22, 0x4f6030, 0.14, 0.2], [0x55604c, 0x6c7660, 0.24, 0.16], [0x39491f, 0x7d6a2c, 0.2, 0.17]],
  lavender: [[0x4a5546, 0x4f4676, 0.22, 0.17], [0x4a5546, 0x594d80, 0.2, 0.18]],
  physic: [[0x394b22, 0x4c5e2c, 0.24, 0.17], [0x4c5a3e, 0x8a8062, 0.28, 0.15], [0x34441f, 0x63301f, 0.22, 0.17], [0x55604c, 0x6c7660, 0.18, 0.19]],
};
const cushions = (K, w, d, seed, kinds) => rows(K, w, d, 5, Math.round(w * 4.4), seed, (x, y, z, i, k, r) => { const [leaf, top, h0, q0] = kinds[i % kinds.length], M = K.M, s = 0.85 + 0.35 * r, h = h0 * s, q = q0 * s; M.ink(leaf, SURF.plain, 0.16); M.drum(x, y - 0.02, z, q * 0.72, q, h * 0.45, 6, false, 0.6).drum(x, y + h * 0.45 - 0.02, z, q, q * 0.42, h * 0.4, 6, true, 0.85); for (let j = 0; j < 7; j++) { const a = j * 0.8976 + r * 6, u = j ? q * 0.45 : 0; M.ink(top, SURF.plain, 0.16); blade(M, x + Math.cos(a) * u, y + h * 0.5, z + Math.sin(a) * u, a, 0.05, h * 0.62 + 0.05, 0.022); } });
const GROW = {
  kale: (K, w, d, seed) => THINGS.kale(K, seed, w, d),
  turnips: (K, w, d, seed) => rows(K, w, d, 5, Math.round(w * 3.2), seed, (x, y, z, i, k, r) => { const M = K.M; M.ink(0x8a6a78, SURF.plain, 0.1); M.drum(x, y - 0.02, z, 0.075, 0.05, 0.09, 5, true); M.ink(k % 2 ? 0x56703a : 0x4b6434, SURF.plain, 0.16); for (let q = 0; q < 5; q++) blade(M, x, y + 0.05, z, q * 1.2566 + r * 6, 0.19, 0.17 + 0.07 * r, 0.06); }),
  leeks: (K, w, d, seed) => rows(K, w, d, 5, Math.round(w * 4.2), seed, (x, y, z, i, k, r) => { const M = K.M; M.ink(0xa5a88a, SURF.plain, 0.06); M.drum(x, y, z, 0.025, 0.03, 0.14, 4, false); M.ink(0x54705a, SURF.plain, 0.14); for (let q = 0; q < 4; q++) blade(M, x, y + 0.11, z, (q % 2) * 3.14159 + (q > 1 ? 0.5 : 0) + r * 0.6, 0.17, 0.3 + 0.1 * r, 0.03); }),
  /* three poles tied at the head, and beans up them: two rows of these */
  beans: (K, w, d, seed) => { const M = K.M, n = Math.round(w * 0.95); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const x = -w + 2 * w * (k + 0.5) / n, z = s * d * 0.5, y = K.land(x, z), top = y + 1.75 + 0.12 * roll(seed, s + 2, k), t0 = roll(seed, s + 5, k) * 2;
    for (let q = 0; q < 3; q++) { const a = t0 + q * 2.0944, fx = x + Math.cos(a) * 0.34, fz = z + Math.sin(a) * 0.34; M.ink(0x6d5a3e, SURF.wood, 0.1); beam(M, [fx, y - 0.2, fz], [x - Math.cos(a) * 0.05, top + 0.12, z - Math.sin(a) * 0.05], 0.03, 0.03);
      for (let j = 0; j < 15; j++) { const u = 0.03 + 0.062 * j, r = roll(seed, k * 31 + q * 7 + s, j), b = a + (j % 2 ? 1.1 : -1.1) + r; M.ink(j % 3 ? 0x42592b : 0x566c36, SURF.plain, 0.16); blade(M, fx + (x - fx) * u, y + (top - y) * u, fz + (z - fz) * u, b, 0.24 + 0.1 * r, 0.05, 0.13); } }
    K.circle(x, z, 0.26, y - K.y - 0.2, y - K.y + 1.7); } },
};
for (const k in HERBS) GROW[k] = (K, w, d, seed) => cushions(K, w, d, seed, HERBS[k]);

/* turned earth in ridges, boarded round, a hand over the land it lies on and bent with it */
function bed(K, [x, z, yaw, w, d, what], seed) {
  K.on(x, z, yaw); const M = K.M, land = K.land, nx = Math.max(2, Math.round(w * 1.4)), nz = 10, P = (i, j) => { const px = -w + 2 * w * i / nx, pz = -d + 2 * d * j / nz; return [px, land(px, pz) + (j % 2 ? 0.17 : 0.08), pz]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { M.ink(SOIL[j % 2], SURF.plain, 0.14); K.Q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 1, 0], j % 2 ? 1 : 0.7, j % 2 ? 1 : 0.7, j % 2 ? 0.7 : 1, j % 2 ? 0.7 : 1); }
  M.ink(LEG, SURF.wood, 0.14); const edge = (ax, az, bx, bz, n) => { for (let i = 0; i < n; i++) { const a = [ax + (bx - ax) * i / n, 0, az + (bz - az) * i / n], b = [ax + (bx - ax) * (i + 1) / n, 0, az + (bz - az) * (i + 1) / n]; a[1] = land(a[0], a[2]) + 0.06; b[1] = land(b[0], b[2]) + 0.06 + 0.02 * roll(seed, 3, i); beam(M, a, b, 0.045, 0.3); } };
  for (const s of [-1, 1]) { edge(-w, s * d, w, s * d, Math.round(w)); edge(s * w, -d, s * w, d, 2); }
  K.floor(-w, w, -d, d, (px, pz) => land(px, pz) + 0.14);
  K.land = (px, pz) => land(px, pz) + 0.13; GROW[what](K, w - 0.22, d - 0.2, seed); K.land = land;
}

/* ---------------- the green's stones and the oak's seat ---------------- */
const STONES = 34, OPEN = new Set([4, 7, 10, 13, 14, 15, 24, 28, 29]);   /* the numbers no stone is set at, from the north round by the east */
export const stoneAt = (i) => { const q = Land.ASHEN.green, a = Math.PI + (i + 0.3 * (roll(3, 3, i) - 0.5)) / STONES * 6.28319; return [q.x - Math.sin(a) * (q.r + 0.2), q.z + Math.cos(a) * (q.r + 0.2), a]; };
function stones(K) {
  for (let i = 0; i < STONES; i++) {
    if (OPEN.has(i)) continue; const [x, z, a] = stoneAt(i), l = 0.32 + 0.2 * roll(3, 1, i), h = 0.25 + 0.07 * roll(3, 2, i), d = 0.19 + 0.04 * roll(3, 4, i), M = K.M; K.on(x, z, -a);
    /* a rough block, its head a little in from its foot and no corner quite where the next one is */
    const r = (q) => (roll(41, i, q) - 0.5) * 0.07, F = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t], q) => [s * l + r(q), -0.35, t * d + r(q + 4)]), T = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t], q) => [s * (l - 0.05) + r(q + 8), h + r(q + 12) * 0.5, t * (d - 0.035) + r(q + 16) * 0.6]);
    M.ink([0x8f8a7e, 0x9c978a, 0x85817a][Math.floor(roll(3, 5, i) * 3) % 3], SURF.carved, 0.1);
    const N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; for (let q = 0; q < 4; q++) { const e = (q + 1) % 4; K.Q(F[q], F[e], T[e], T[q], N[q], 0.6, 0.6, 0.95, 0.95); } K.Q(T[0], T[1], T[2], T[3], [0, 1, 0]);
    K.solid(-l, l, -0.35, h, -d, d); K.floor(-l, l, -d, d, h);
  }
}
const SEAT = { in: 1.02, out: 1.56, h: 0.46, n: 8 };
function seat(K) {
  const q = Land.ASHEN.oak, M = K.M; let y = H(q.x, q.z); for (let i = 0; i < 8; i++) y = Math.max(y, H(q.x + Math.sin(i * 0.7854) * 1.4, q.z + Math.cos(i * 0.7854) * 1.4)); const up = y - H(q.x, q.z);
  for (let i = 0; i < SEAT.n; i++) {
    const a = i / SEAT.n * 6.28319; K.on(q.x, q.z, a, up); const t = Math.tan(Math.PI / SEAT.n), g = 0.012, P = (r, s, h) => [s * (r * t - g), h, r], h = SEAT.h, mid = (SEAT.in + SEAT.out) / 2;
    /* two planks to a side, mitred, with a gap between them */
    for (const [r0, r1, j] of [[SEAT.in, mid - 0.012, 0], [mid + 0.012, SEAT.out, 1]]) {
      M.ink(PLANK[(i + j) % 3], SURF.wood, 0.1); K.Q(P(r0, -1, h), P(r0, 1, h), P(r1, 1, h), P(r1, -1, h), [0, 1, 0]); K.Q(P(r0, -1, h - 0.06), P(r0, 1, h - 0.06), P(r1, 1, h - 0.06), P(r1, -1, h - 0.06), [0, -1, 0], 0.5, 0.5, 0.5, 0.5);
      K.Q(P(r1, -1, h - 0.06), P(r1, 1, h - 0.06), P(r1, 1, h), P(r1, -1, h), [0, 0, 1], 0.75, 0.75, 0.9, 0.9); K.Q(P(r0, -1, h - 0.06), P(r0, 1, h - 0.06), P(r0, 1, h), P(r0, -1, h), [0, 0, -1], 0.7, 0.7, 0.8, 0.8);
    }
    K.on(q.x, q.z, a + Math.PI / SEAT.n, up); M.ink(LEG, SURF.wood, 0.1); K.B(-0.045, 0.045, -0.4, h - 0.06, 1.1, 1.19, 0.6); K.B(-0.05, 0.05, -0.4, h - 0.06, 1.52, 1.62, 0.6); K.B(-0.035, 0.035, h - 0.16, h - 0.06, 1.1, 1.6, 0.7);
  }
  K.on(q.x, q.z, 0, up); K.circle(0, 0, SEAT.out, -0.4, SEAT.h); K.floor(-SEAT.out, SEAT.out, -SEAT.out, SEAT.out, SEAT.h, false, (x, z) => Math.hypot(x, z) < SEAT.out);
  return y;
}

/* to sit on it: on the side you came to, looking out; any step, or a blow taken, and you are up. What ticks it is hung among the things
   of the roads (world/roadside.js) for as long as one sits, and let go after */
const THING = 'ashen:seat'; let sitting = false;
function sit(top) {
  const p = G.player, q = Land.ASHEN.oak, from = [p.pos.x, p.pos.z, p.yaw], d = Math.hypot(from[0] - q.x, from[1] - q.z) || 1, ox = (from[0] - q.x) / d, oz = (from[1] - q.z) / d, on = [q.x + ox * 1.34, q.z + oz * 1.34], off = [q.x + ox * 2.02, q.z + oz * 2.02], turn = Math.atan2(-ox, -oz) - from[2], da = Math.atan2(Math.sin(turn), Math.cos(turn));
  let t = 0, up = false; const over = () => { sitting = false; delete G.roadside.things[THING]; p.restUp = false; p.restK = 0; p.rst.pose = undefined; if (p.mode === 'rest') p.mode = 'move'; };
  sitting = true; p.act = null; p.armed = false; p.block = false; p.sneak = false; p.target = null; p.vel.set(0, 0, 0); p.mode = 'rest'; p.restKind = 'sit'; p.restUp = false; p.rst.pose = REST.chair;
  const low = () => { p.restH = top - 0.03 - p.pos.y; }; low();
  G.roadside.things[THING] = { o: { id: THING, region: 'vale', at: [q.x, q.z] }, K: { group: { visible: true } }, sync: over, tick(dt) {
    t += dt; if (p.mode !== 'rest') return over();
    if (!up) { const k = smooth(0.1, 0.75, p.restK); p.pos.x = from[0] + (on[0] - from[0]) * k; p.pos.z = from[1] + (on[1] - from[1]) * k; p.yaw = from[2] + da * Math.min(1, k * 1.6); low(); if (p.restK >= 0.99 && (Input.pressed('interact') || Input.pressed('jump') || Input.pressed('dodge') || Input.pressed('attack') || (t > 1.4 && Input.move([0, 0])))) { up = true; p.restUp = true; } } 
    else { const k = 1 - p.restK; p.pos.x = on[0] + (off[0] - on[0]) * k; p.pos.z = on[1] + (off[1] - on[1]) * k; low(); if (p.restK <= 0.02) over(); }
  } };
}

/* ---------------- the gardens and the yards ---------------- */
/* a post to strike at: an oak post with a crosspiece, straw bound about it, and cut about */
function pell(K, seed) {
  const M = K.M; M.ink(0x5b4934, SURF.wood, 0.1); beam(M, [0, -0.4, 0], [0.02, 1.86, 0], 0.15, 0.15); beam(M, [-0.52, 1.36, 0.02], [0.52, 1.4, 0.02], 0.09, 0.09);
  M.ink(0x94804e, SURF.thatch, 0.14); M.drum(0, 0.72, 0, 0.18, 0.21, 0.34, 9, false).drum(0, 1.06, 0, 0.21, 0.16, 0.2, 9, true); M.drum(0.02, 1.62, 0, 0.13, 0.12, 0.2, 8, true); M.ink(0x8a7b58); for (const y of [0.8, 1.02, 1.18]) M.drum(0, y, 0, 0.212, 0.212, 0.03, 9, false);
  for (let i = 0; i < 9; i++) { const a = roll(seed, 1, i) * 6.28, r = 0.25 + 0.5 * roll(seed, 2, i); M.ink(0x94804e, SURF.thatch, 0.15); const x = Math.cos(a) * r, z = Math.sin(a) * r, y = K.land(x, z) + 0.02, b = roll(seed, 3, i) * 3; K.Q([x, y, z], [x + Math.cos(b) * 0.26, y, z + Math.sin(b) * 0.26], [x + Math.cos(b) * 0.26 - 0.03, y + 0.01, z + Math.sin(b) * 0.26 + 0.03], [x - 0.03, y + 0.01, z + 0.03], [0, 1, 0]); }
  K.circle(0, 0, 0.2, -0.4, 1.86);
}
const YARD = [   /* what, x, z, yaw, over the land, seed */
  ['washing', -61, 205.4, 0.03, 0, 4], ['washing', -69.5, 207.2, 0.1, 0, 7], ['wood', -57.2, 209.6, E, 0, 5], ['churns', -57.9, 212, E, 0, 2], ['skeps', -62, 226.5, 0.2, 0, 3],
  ['scarecrow', -38.5, 215, 1.7], ['wood', -25.2, 217.5, 0, 0, 6], ['skeps', -24.8, 180.5, 0.4, 0, 8], ['midden', -74, 127, 0, 0, 3],
  ['wood', -36, 110.6, E, 0, 9], ['washing', -50, 99.5, 0.3, 0, 9], ['pell', -56, 100, 0.4, 0, 2],
  ['trough', -74, 163, 0.05], ['rail', -52.2, 168.9, E + 0.1], ['trough', -49.5, 184.6, E], ['trough', -3, 113, 0.7],
  ['wood', -16.5, 120.2, 0, 0, 11], ['wood', -16.5, 120.2, 0, 1, 12], ['wood', -13.5, 120.2, 0, 0, 13], ['wood', -13.5, 120.2, 0, 1, 14],
];
const RICKS = [[-72, 236, 1.9, 3.6], [-76.5, 232, 1.6, 3.1], [6, 125, 2, 3.8], [0.5, 128, 1.7, 3.2], [-108.3, 168.3, 1.7, 3.1], [-56, 116, 1.9, 3.5]];
const CARTS = [[-49.4, 193.7, 0.25, 'hay'], [-22.5, 117.5, 0.5, '']];
/* for the check script: what stands where */
export const PLAN = { GREAT, APPLES, YARD, RICKS, CARTS, OPEN, STONES };

let mesh = null, clean = null, black = null;
export function* buildAshenGreen(group, zone) {
  const A = Land.ASHEN, M = new Mesher(4194), K = plot(M, zone, true, {});
  stones(K); const y = seat(K); yield;
  for (const [i, b] of A.beds.entries()) { bed(K, b, 4194 + i); yield; }
  for (const [k, x, z, a, up = 0, seed = 1] of YARD) { K.on(x, z, a, up); if (k === 'pell') pell(K, seed); else THINGS[k](K, seed); if (k === 'wood' || k === 'skeps') yield; }
  for (const [i, [x, z, r, h]] of RICKS.entries()) { K.on(x, z, i); rick(K, r, h, 60 + i); yield; }
  for (const [i, [x, z, a, load]] of CARTS.entries()) { K.on(x, z, a); cart(K, 70 + i, load); yield; }
  mesh = yield* finishSteps(M, 'ashenmoor:green'); clean = black = null; group.add(mesh); yield;
  plant(group, zone);
  return { spots: [{ id: 'green:seat', x: A.oak.x, z: A.oak.z, y, r: 2.6, label: 'Sit down', when: () => !!G.roadside && !sitting && !(G.rest && G.rest.on), act: () => sit(y + SEAT.h) }] };
}

/* the morning after the burning: what stood by a house that burned is charred, and the rest is under its soot (as `sootWalls`) */
export function sootGreen(on, burnt) {
  if (!mesh) return; const g = mesh.geometry;
  if (on && !black) {
    clean = g.attributes.color; const P = g.attributes.position.array, S = g.attributes.aSurf.array, C = Float32Array.from(clean.array), by = HOUSES.filter((h) => burnt(h.id)), oak = Land.ASHEN.oak;
    for (let i = 0; i < C.length / 3; i++) {
      const x = P[i * 3], z = P[i * 3 + 2]; let d = 1e9; for (const h of by) d = Math.min(d, Math.hypot(x - h.x, z - h.z)); d = Math.min(d, Math.hypot(x - oak.x, z - oak.z) + 4) /* the oak burned too, and its seat with it */; const r = roll(4194, Math.round(x * 0.7), Math.round(z * 0.7)), s = S[i * 2];
      const k = smooth(27, 7, d + (r - 0.5) * 8), stone = s === SURF.carved || s === SURF.stone, q = 1 - (stone ? 0.72 : 0.94) * Math.max(k, stone ? 0.2 : 0.45); for (let c = 0; c < 3; c++) C[i * 3 + c] *= q * (c ? 1 : 1.04);
    }
    black = new THREE.BufferAttribute(C, 3);
  }
  if (clean) g.setAttribute('color', on ? black : clean);
}
