/* global THREE */
// The isle in the river and its seven stones (Session 3706; the Gilded Coast's place 8, "seven standing stones round a shut
// door: the region's lesser gate"). The stones were cut to one pattern and to seven heights, the least at the landing and
// each taller than the last round to the greatest beside it, so that from any side the ring goes up like a stair. They lean
// a little now. In the middle rings of stone go up out of the grass and down again to a round door that lies in the ground,
// in two leaves, shut. Which power is behind it is not decided, so nothing on it glows, and no sign on it is any power's.
// A landing of flat stones comes up out of the water on the west, the side of the bridge.
import { SURF } from './kit.js';
import { heightAt } from './land.js';
import { ISLE as AT } from './coast-plan.js';
import { rng, lerp, smooth } from '../core/util.js';
import { Old, solidBlock } from './coast-isle-stone.js';

const TAU = Math.PI * 2;
export const RING = { x: AT.x, z: AT.z, rx: 15.5, rz: 13.5, tall: [6.6, 13.6], door: 4.1 };
const C = RING, LAND = -Math.PI;                             // the landing's bearing: west
/* the stones, by bearing round from the landing. `ya`: its broad face to the middle */
const STONES = (() => { const R = rng('coast:isle:stones'); return Array.from({ length: 7 }, (_, i) => { const a = LAND + 0.36 + i * (TAU - 0.72) / 6, u = i / 6; return { x: C.x + Math.cos(a) * C.rx, z: C.z + Math.sin(a) * C.rz, ya: -a - Math.PI / 2 + R.range(-0.08, 0.08), h: lerp(C.tall[0], C.tall[1], u), w: lerp(1.35, 1.9, u) , d: lerp(0.7, 0.95, u), lean: [R.range(-0.05, 0.03), R.range(-0.045, 0.045)], ph: R() * 6 }; }); })();
STONES[2].lean = [-0.11, 0.05]; STONES[5].lean = [0.03, -0.08];

/* a stone's outline at a share `t` of its height: a slab with its corners cut, drawing in as it goes up to a blunt slant
   head, and hewn, not sawn: each corner of each ring is out of true by a few centimetres, always the same few */
const T = [-0.12, 0, 0.09, 0.19, 0.3, 0.42, 0.53, 0.65, 0.76, 0.86, 0.94, 1], CUT = 0.3, NS = 10;
function outline(s, t) {
  const u = Math.max(0, t), head = u > 0.86 ? (u - 0.86) / 0.14 : 0, k = (1 - 0.16 * u) * lerp(1, 0.6, head * head) * (1 + 0.035 * Math.sin(u * 9 + s.ph)), w = s.w * k, d = s.d * (1 - 0.2 * u) * lerp(1, 0.72, head * head), y = t * s.h, c = Math.min(CUT, d * 0.4), row = Math.round(t * 100);
  return [[-w + c, -d], [0, -d * 1.05], [w - c, -d], [w, -d + c], [w, d - c], [w - c, d], [0, d * 1.05], [-w + c, d], [-w, d - c], [-w, -d + c]].map(([x, z], j) => { const q = Math.sin(row * 12.9 + j * 78.2 + s.ph * 41) * 43758.5, n = (q - Math.floor(q)) - 0.5, m = (q * 7.3 - Math.floor(q * 7.3)) - 0.5; return [x * (1 + n * 0.09) + s.lean[1] * y, y + (t === 1 ? x / s.w * 0.6 + m * 0.2 : t > 0 ? m * 0.16 : 0), z * (1 + m * 0.13) + s.lean[0] * y]; });
}
const world = (s, p) => { const c = Math.cos(s.ya), n = Math.sin(s.ya); return [s.x + p[0] * c + p[2] * n, s.z - p[0] * n + p[2] * c]; };
function stone(M, zone, s, i) {
  const y0 = heightAt(s.x, s.z) - 0.05, L = T.map((t) => outline(s, t)); M.at(s.x, y0, s.z, s.ya); const hue = [0xa9a496, 0x9b978a, 0xa39d8d][i % 3];
  for (let k = 0; k < T.length - 1; k++) for (let j = 0; j < NS; j++) { const n = (j + 1) % NS, a = L[k][j], b = L[k][n], c = L[k + 1][n], d = L[k + 1][j], f = lerp(0.62, 1, Math.min(1, k / 4)), e = lerp(0.62, 1, Math.min(1, (k + 1) / 4)), q = Math.sin(k * 5.1 + j * 3.7 + s.ph) * 0.5 + 0.5; M.ink(new THREE.Color(hue).lerp(new THREE.Color(q > 0.86 ? 0xb7ae8e : 0x7c8160), q > 0.86 ? 0.5 : q * Math.max(0.12, 0.8 - k * 0.2)), SURF.plaster, 0.1); M.quad(b, a, d, c, f, f, e, e); }
  { const q = L[T.length - 1], m = q.reduce((r, p) => [r[0] + p[0] / NS, r[1] + p[1] / NS, r[2] + p[2] / NS], [0, 0, 0]); for (let j = 0; j < NS; j++) M.tri(q[(j + 1) % NS], q[j], m); }
  /* three cuts across the face it turns to the middle, and nothing else on it */
  M.ink(0x57544b, SURF.plaster, 0); for (const u of [0.3, 0.36, 0.42]) { const p = outline(s, u), z = Math.min(...p.map((q) => q[2])) - 0.03, a = p[0], b = p[2]; M.quad([b[0] - 0.15, a[1] - 0.07, z], [a[0] + 0.15, a[1] - 0.07, z], [a[0] + 0.15, a[1] + 0.07, z], [b[0] - 0.15, a[1] + 0.07, z]); }
  for (let k = 0; k < T.length - 1; k++) { const P = L[k].map((p, j) => world(s, [(p[0] + L[k + 1][j][0]) / 2, 0, (p[2] + L[k + 1][j][2]) / 2])); zone.prism(P, y0 + T[k] * s.h, y0 + T[k + 1] * s.h - (k === T.length - 2 ? 0.6 : 0)); }
  zone.prism(L[T.length - 1].map((p) => world(s, p)), undefined, undefined, y0 + s.h);
  M.at(0, 0, 0, 0);
}
/* the rings about the door: [inner radius, outer, height over the grass], out to in; then the door, swelling to its middle */
const STEPS = [[7.5, 8.9, 0.42], [6.1, 7.5, 0.86], [5.1, 6.1, 0.5], [C.door, 5.1, 0.14]], SWELL = 0.55;
const doorY = (r) => 0.1 + SWELL * (1 - (r / C.door) ** 2);
function gate(M, zone) {
  const y = AT.y, P = (r, a, h) => [C.x + Math.cos(a) * r, y + h, C.z + Math.sin(a) * r];
  STEPS.forEach(([r0, r1, h], k) => {
    const n = [22, 18, 16, 14][k], out = k ? STEPS[k - 1][2] : -0.7, inn = k < 3 ? STEPS[k + 1][2] : 0;
    for (let i = 0; i < n; i++) { const a0 = (i + k * 0.5) / n * TAU, a1 = a0 + TAU / n, m = (a0 + a1) / 2; M.tone(i * 3 + k);
      M.plate(P(r0, a0, h), P(r1, a0, h), P(r1, a1, h), P(r0, a1, h), [0, 1, 0], 0.07, 0.04);
      if (h > out) M.plate(P(r1, a0, out), P(r1, a1, out), P(r1, a1, h), P(r1, a0, h), [Math.cos(m), 0, Math.sin(m)], 0.06, 0.05);
      if (h > inn) M.plate(P(r0, a0, inn), P(r0, a1, inn), P(r0, a1, h), P(r0, a0, h), [-Math.cos(m), 0, -Math.sin(m)], 0.06, 0.03, 0, 0.8); }
  });
  /* the door: two leaves of a darker stone, a black seam between them along the way in from the landing, three ribs round */
  const D = C.door, N = 32, rr = [0, 0.95, 1.15, 2.1, 2.3, 3.3, 3.5, D], up = [0, 0, 0, 0.09, 0, 0, 0.09, 0];
  M.ink(0x625f58, SURF.block, 0.04);
  for (const s of [-1, 1]) for (let k = 0; k < rr.length - 1; k++) for (let i = 0; i < N / 2; i++) {
    const rib = k % 2 === 1 ? 0.1 : 0, a0 = i / N * TAU * s, a1 = (i + 1) / N * TAU * s, q = (r, a) => { const p = P(r, a, doorY(r) + rib); p[2] = s > 0 ? Math.max(p[2], C.z + 0.07) : Math.min(p[2], C.z - 0.07); return p; };
    M.ink(rib ? 0x7b776d : 0x605d56, SURF.block, 0.05); const a = q(rr[k], a0), b = q(rr[k + 1], a0), c = q(rr[k + 1], a1), d = q(rr[k], a1); if (!k) { if (s > 0) M.tri(c, b, a); else M.tri(a, b, c); } else if (s > 0) M.quad(d, c, b, a); else M.quad(a, b, c, d);
    if (rib) for (const [r, o] of [[rr[k], -1], [rr[k + 1], 1]]) { const e = q(r, a0), f = q(r, a1), m = (a0 + a1) / 2, v = (p) => [p[0], p[1] - rib, p[2]]; M.plate(e, f, v(f), v(e), [o * Math.cos(m), 0, o * Math.sin(m)], 0, 0, 0, 0.5); }
  }
  M.ink(0x0c0b0a, SURF.plain, 0); for (let i = 0; i < 24; i++) { const x0 = -D + 2 * D * i / 24, x1 = -D + 2 * D * (i + 1) / 24, h = (x) => y + doorY(Math.abs(x)) - 0.07; M.quad([C.x + x0, h(x0), C.z + 0.1], [C.x + x1, h(x1), C.z + 0.1], [C.x + x1, h(x1), C.z - 0.1], [C.x + x0, h(x0), C.z - 0.1]); }
  const F = zone.floor(C.x, C.z, 8.9, 8.9, 0, (lx, lz) => { const r = Math.hypot(lx, lz); for (const [r0, r1, h] of STEPS) if (r >= r0 && r <= r1) return y + h + 0.03; return y + doorY(r) + 0.05; }); F.in = (lx, lz) => Math.hypot(lx, lz) <= 8.92;
}
/* the landing: flat stones from under the water to the ring, each laid as the shore lies there */
const FLAGS = (() => { const R = rng('coast:isle:landing'), B = []; for (let i = 0; i < 9; i++) B.push([C.x - 32.4 + i * 1.92, C.z + Math.sin(i * 0.9) * 0.5, 1.0, R.range(1.5, 2.1), R.range(-0.1, 0.1)]); return B; })();

export function buildIsle(g, zone) {
  const M = new Old(3707, true); STONES.forEach((s, i) => stone(M, zone, s, i)); gate(M, zone);
  FLAGS.forEach(([x, z, hx, hz, yaw], i) => { const y = heightAt(x, z), tz = Math.atan2(heightAt(x + 0.9, z) - heightAt(x - 0.9, z), 1.8), b = [x, y - 0.18, z, hx, 0.3, hz, yaw, 0, tz]; M.tone(i * 5); M.block(...b); solidBlock(zone, ...b); });
  g.add(M.mesh('coast:isle:stones'));
}

/* its dead: two on a round outside the stones, one within, one that stands at the door. Rows of `foes`, by night alone */
const loop = (r, n, o = 0) => Array.from({ length: n }, (_, i) => { const a = o + i / n * TAU; return [+(C.x + Math.cos(a) * r).toFixed(1), +(C.z + Math.sin(a) * r * 0.88).toFixed(1)]; });
const walker = (i, route, phase) => ({ id: 'coast:isle:dead:' + i, kind: 'dead', family: 'gate', x: route[0][0], z: route[0][1], route, phase, slot: [0, 0], y: AT.y });
export const DEAD = [walker(0, loop(11.6, 8), 0), walker(1, loop(11.6, 8, 0.2), 1.1), walker(2, loop(19, 10), 0.4), { id: 'coast:isle:dead:3', kind: 'dead', family: 'gate', x: C.x + 6.8, z: C.z - 1, y: AT.y, yaw: Math.PI / 2, stay: true }];
void smooth;
