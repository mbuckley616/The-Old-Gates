/* global THREE */
/* The Gilded Coast, piece 10: what the ships' people sleep on, carry, haul and hang out to dry (Session 3750). Each lies in its own
   ship's space and is hers; `net` alone is out only while there is somebody to haul it (coast-ships-crew.js). None of it is solid
   but the sacks on the pier, which are low enough to step over */
import { SURF } from './kit.js';
import { WD, CL } from './coast-ships-hull.js';
import { lerp } from '../core/util.js';

const PI2 = Math.PI * 2;
/* one round rope laid on itself: a wall of turns touching, the top one wound in to the middle, its end left lying */
const coil = (m, x, y, z, rx, rz, rows, hex) => {
  const R = 0.052, N = 22, turn = (k, h) => { for (let j = 0; j < N; j++) { const P = (q) => [x + Math.cos(q / N * PI2) * (rx - k * R * 1.9), h, z + Math.sin(q / N * PI2) * (rz - k * R * 1.9)]; m.ink(hex, 0, 0.05).spar(P(j), P(j + 1.15), R, R, 6); } };
  const top = y + R + (rows - 1) * R * 1.62; m.ink(0x6f5c39, 0, 0.04).drum(x, y, z, rx - R, rx - R, top - y - 0.02, 16); for (let i = 0; i < rows - 1; i++) turn(0, y + R + i * R * 1.62); for (let k = 0; k < 4; k++) turn(k, top - k * 0.006);
};
/* a full sack lying down: a pillow, tied at one end */
const sack = (m, x, y, z, yaw, hex) => {
  const c = Math.cos(yaw), n = Math.sin(yaw), K = [[-0.42, 0.45], [-0.36, 0.86], [-0.15, 1], [0.12, 0.98], [0.32, 0.84], [0.41, 0.4], [0.47, 0.2], [0.52, 0.42]], P = (i, j) => { const [l, r] = K[i], a = j / 9 * PI2, u = Math.cos(a), v = Math.sin(a), h = 0.13 + 0.135 * r * (v < 0 ? Math.max(v, -0.96) : v), w = 0.27 * r * Math.sign(u) * Math.pow(Math.abs(u), 0.7); return [x + l * 0.84 * c + w * n, y + h, z - l * 0.84 * n + w * c]; };
  for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < 9; j++) { const a = (j + 0.5) / 9 * PI2, k = 0.8 + 0.2 * Math.max(0, Math.sin(a)); m.ink(i === 5 ? 0x5a4a30 : hex, CL, 0.08); m.q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [Math.cos(a) * n, Math.sin(a), Math.cos(a) * c], [k, k, k, k]); }
};

export function lay(MADE, zone) {
  const put = (S, fn, two) => { const q = S.extra(fn, two); q.name = 'coast:ships:things'; q.castShadow = true; S.builds[0].add(q); return q; };
  /* the Crown's ship: a bed of coiled rope forward, and the rope one hauls on */
  put(MADE.patrol, (m) => { for (const [z, r] of [[-10.05, 0.52], [-9.2, 0.5], [-8.5, 0.42]]) coil(m, -1.62, 1.9, z, 0.5, r, 4, 0xa88f5e); for (const e of [-1, 1]) { m.ink(0x8a744c, 0).spar([e * 1.5, 1.95, -5.92], [e * 1.5, 4.9, -5.92], 0.022, 0.022, 5).spar([e * 1.5, 4.9, -5.92], [e * 1.9, 8.75, -7.95], 0.022, 0.022, 5); m.ink(0x33261b, WD).box(e * 1.5, 4.95, -5.92, 0.06, 0.1, 0.05).box(e * 1.5, 1.95, -5.92, 0.12, 0.05, 0.05); } });
  /* the trader's sacks, waiting on the pier, and those already below. She rocks an inch: the pier's are the pier's */
  const T = MADE.trader, heap = T.extra((m) => { const H = [0xb9a47a, 0xa8926a, 0xc4b084]; [[10.1, 0, 0.95, 0.1], [10.85, 0, 1.0, -0.1], [10.15, 0, 0.45, 0], [10.9, 0, 0.5, 0.15], [10.45, 0.27, 0.95, 0.05], [10.55, 0.27, 0.48, -0.1], [10.5, 0.53, 0.7, 1.5]].forEach(([x, y, z, w], i) => sack(m, x, 2.79 + y, z, w, H[i % 3])); });
  heap.name = 'coast:ships:sacks'; heap.castShadow = true; T.root.parent.add(heap);
  T.deck.world(0, 0, 0, heap.position); heap.position.y = 0; heap.rotation.y = T.yaw; heap.updateMatrix(); zone.box(heap.position.x - 0.72, heap.position.z + 10.5, 0.45, 0.72, 0, 2.7, 3.2);
  put(T, (m) => { const H = [0xb9a47a, 0xa8926a, 0xc4b084]; [[2.0, 0, 2.6, 1.5], [2.0, 0.27, 2.62, 1.6], [2.1, 0, 1.5, 1.45], [-2.15, 0, 1.7, 1.6], [-2.1, 0, 2.45, 1.5]].forEach(([x, y, z, w], i) => sack(m, x, 0.5 + y, z, w, H[i % 3])); });
  /* the old man's net, across his knees and down on the boards */
  put(MADE.fisher, (m) => { const Q = (u, v) => [lerp(-0.25, 0.95, u) + 0.06 * Math.sin(v * 9), v < 0.35 ? 1.36 - 0.02 * Math.sin(u * 9) : lerp(1.36, 0.79, Math.min(1, (v - 0.35) / 0.4)) + 0.02 * Math.sin(u * 12), -3.75 + v * 1.05]; m.ink(0x6b4a34, 0, 0.2); for (let i = 0; i <= 14; i++) for (let j = 0; j < 9; j++) { m.spar(Q(i / 14, j / 9), Q(Math.min(1, (i + 0.7) / 14), (j + 1) / 9), 0.013, 0.013, 3); m.spar(Q(i / 14, j / 9), Q(Math.max(0, (i - 0.7) / 14), (j + 1) / 9), 0.013, 0.013, 3); } for (let i = 0; i < 6; i++) m.ink(i % 2 ? 0xc9a24c : 0xd06a2e, 0).drum(-0.2 + i * 0.22, 0.8, -2.72 + 0.05 * (i % 2), 0.075, 0.075, 0.11, 6); });
  /* the barge's washing, on a line along the edge of the hut's roof */
  put(MADE.barge, (m) => {
    const x = 1.72, y0 = 2.75, top = 4.2, z0 = 5.1, z1 = 8.5, at = (u) => [x, top - 0.14 * Math.sin(u * Math.PI), lerp(z0, z1, u)]; m.ink(0x5c3f28, WD); for (const z of [z0, z1]) m.spar([x, y0 - 0.1, z], [x, top + 0.08, z], 0.04, 0.03); m.ink(0xc9bea4, 0); for (let i = 0; i < 8; i++) m.spar(at(i / 8), at((i + 1) / 8), 0.012, 0.012, 3);
    for (const [a, c, h, hex, legs] of [[0.05, 0.26, 0.95, 0xe6dfcf], [0.31, 0.44, 0.62, 0x7f98a8], [0.49, 0.66, 0.85, 0xb4583c], [0.71, 0.8, 0.8, 0xd8cfae, 1], [0.8, 0.89, 0.8, 0xd8cfae, 1]]) { m.ink(hex, CL, 0.06); const n = 4, r = legs ? 0.05 : 0.09, G = (u, v) => { const p = at(lerp(a, c, u)); return [p[0] + Math.sin(u * 7 + a * 20) * r * v, p[1] - h * v * (1 + 0.03 * Math.sin(u * 5)), p[2] + (legs ? (0.5 - u) * 0.1 * v : 0)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) m.q(G(i / n, j / 3), G((i + 1) / n, j / 3), G((i + 1) / n, (j + 1) / 3), G(i / n, (j + 1) / 3), [1, 0, 0], [1, 1, 0.94, 0.94], [j / 9, j / 9, (j + 1) / 9, (j + 1) / 9]); }
  }, true);
  /* the net over the anchored boat's side: over the rail, down into the water, and a line of corks lying off */
  const net = MADE.off.extra((m) => {
    const Q = (u, v) => { const z = lerp(-1.7, 1.15, u) * (1 + 0.25 * Math.max(0, v - 0.4)), k = v * 3.4; return k < 0.55 ? [-1.55 - k, 1.02 + k * 0.7, z] : [-2.1 - (k - 0.55) * 0.32, 1.42 - (k - 0.55) * 0.95, z]; }; m.ink(0x5d5a44, 0, 0.2);
    for (let i = 0; i <= 20; i++) for (let j = 0; j < 14; j++) { m.spar(Q(i / 20, j / 14), Q(Math.min(1, (i + 0.7) / 20), (j + 1) / 14), 0.013, 0.013, 3); m.spar(Q(i / 20, j / 14), Q(Math.max(0, (i - 0.7) / 20), (j + 1) / 14), 0.013, 0.013, 3); }
    for (let i = 0; i <= 9; i++) { const q = Q(i / 9, 0.1); m.ink(i % 2 ? 0xc9a24c : 0xd06a2e, 0, 0.1).drum(q[0], q[1], q[2], 0.075, 0.075, 0.11, 6); } for (let i = 0; i < 26; i++) { const a = i / 25 * Math.PI; m.ink(i % 2 ? 0xc9a24c : 0xd06a2e, 0, 0.1).drum(-2.8 - Math.sin(a) * 6.5, -0.04, -0.3 - Math.cos(a) * 4.5, 0.1, 0.1, 0.13, 6); }
    m.ink(0xb9c2c6, SURF.plain, 0.2); for (const [u, v] of [[0.2, 0.3], [0.34, 0.42], [0.55, 0.28], [0.7, 0.45], [0.86, 0.35], [0.45, 0.5]]) { const q = Q(u, v); m.spar([q[0] - 0.03, q[1] + 0.13, q[2]], [q[0] - 0.05, q[1] - 0.12, q[2] + 0.05], 0.05, 0.015, 5); }
  });
  net.name = 'coast:ships:net'; net.visible = false; MADE.off.root.add(net); void THREE; return { net };
}
