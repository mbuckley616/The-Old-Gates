/* global THREE */
/* What the far shore is built with (Session 4017; world/mark-landing.js): the mesh builder, whose boxes can be solid, in a frame of the strait's own: x inward along it, z north to the city,
   as `mid` sets it. A face is given with the way it looks (`out`), and is laid that way round whatever order its corners came in */
import { Mesher } from './kit.js';
import { lerp } from '../core/util.js';
import * as P from './mark-plan.js';

export const C = { log: 0x3a2a20, log2: 0x4a372a, plank: 0x6d5a45, plank2: 0x5c4b3a, grey: 0x7b746a, char: 0x1c1815, stone: 0x54565a, dark: 0x3f4146, slab: 0x64666b, black: 0x25272b, snow: 0xdfe7f0, rope: 0x8a7a5e, iron: 0x2a2b2e, red: 0x7e2a20, sail: 0x34312f, ochre: 0x9a6f34, bone: 0xcfc6ae, hide: 0x7a5c40, fish: 0xb9a888 };
export const S = { plain: 0, wood: 4, cloth: 6, ember: 9, block: 14, loose: 8 /* (no moss: it is too cold for it) */ };
const _v = new THREE.Vector3(), D = Math.PI / 180;
export const pol = (a, r, y) => [Math.cos(a * D) * r, y, Math.sin(a * D) * r];

export class Build extends Mesher {
  constructor(seed, zone) { super(seed); this.zone = zone; this.turn = 0; }
  at(x, y, z, yaw = 0) { this.turn = yaw; return super.at(x, y, z, yaw); }
  mid(s, w, y = 0, a = 0) { const p = P.on(s, w); return this.at(p[0], y, p[1], P.YAW + a); }
  /* a place of this frame, in the world */
  world(x, y, z) { _v.set(x, y, z).applyMatrix4(this.m); return [_v.x, _v.y, _v.z]; }
  face(q, out, ...k) {
    const [a, b, c] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], d = q[3] || c, vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], n = (uy * vz - uz * vy) * out[0] + (uz * vx - ux * vz) * out[1] + (ux * vy - uy * vx) * out[2];
    const L = n < 0 ? q.slice().reverse() : q, K = k.length && n < 0 ? k.slice().reverse() : k; return L.length === 3 ? this.tri(...L, ...K) : this.quad(...L, ...K);
  }
  /* a box one cannot walk through, and with `top` one can stand on */
  wall(x, y, z, hx, hy, hz, yaw = 0) { this.box(x, y, z, hx, hy, hz, yaw); return this.hard(x, y, z, hx, hy, hz, yaw); }
  hard(x, y, z, hx, hy, hz, yaw = 0) { const p = this.world(x, y, z); this.zone.box(p[0], p[2], hx, hz, this.turn + yaw, p[1] - hy, p[1] + hy); return this; }
  stand(x, y, z, hx, hz, yaw = 0, high = false) { const p = this.world(x, y, z); return this.zone.floor(p[0], p[2], hx, hz, this.turn + yaw, p[1], high); }
  /* ground that climbs along its own x, from y0 to y1 */
  climb(x, z, hx, hz, y0, y1, yaw = 0) { const p = this.world(x, 0, z), b = p[1]; return this.zone.floor(p[0], p[2], hx, hz, this.turn + yaw, (lx) => b + lerp(y0, y1, (lx + hx) / 2 / hx)); }
  ring(pts, y0, y1) { this.zone.prism(pts.map((q) => { const p = this.world(q[0], 0, q[2]); return [p[0], p[2]]; }), this.world(0, y0, 0)[1], this.world(0, y1, 0)[1]); return this; }
  post(x, z, r, y0, y1) { const p = this.world(x, 0, z); this.zone.circle(p[0], p[2], r, p[1] + y0, p[1] + y1); return this; }
  /* a squared timber from a to b, w thick and h deep */
  beam(a, b, w = 0.12, h = w) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d.forEach((v, i) => { d[i] = v / l; }); let s = Math.abs(d[1]) > 0.985 ? [1, 0, 0] : [-d[2], 0, d[0]]; { const n = Math.hypot(...s); s = s.map((v) => v / n); }
    const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], c = (p, i, j) => [0, 1, 2].map((k) => p[k] + s[k] * i * w / 2 + u[k] * j * h / 2), A = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const p = A[i], q = A[(i + 1) % 4], o = [0, 1, 2].map((k) => s[k] * (p[0] + q[0]) + u[k] * (p[1] + q[1])); this.face([c(a, ...p), c(b, ...p), c(b, ...q), c(a, ...q)], o); }
    this.face(A.map((q) => c(a, ...q)), d.map((v) => -v)); this.face(A.map((q) => c(b, ...q)), d); return this;
  }
  /* a carved thing: six-sided, along a line of points [x, y, half its width (z), half its depth], `ink(i)` before each length */
  loft(L, ink, z = 0) {
    const n = L.length, sec = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; return [[1, 0.45], [1, -0.45], [0.4, -1], [-0.4, -1], [-1, -0.45], [-1, 0.45], [-0.4, 1], [0.4, 1]].map(([u, v]) => [p[0] + nx * v * p[3], p[1] + ny * v * p[3], z + u * p[2]]); });
    for (let i = 0; i < n - 1; i++) { if (ink) ink(i); const c = [(L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2, z]; for (let j = 0; j < 8; j++) { const k = (j + 1) % 8, q = [sec[i][j], sec[i][k], sec[i + 1][k], sec[i + 1][j]], m = [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e] + q[3][e]) / 4 - c[e]); this.face(q, m); } }
    for (const [i, o] of [[0, 1], [n - 1, n - 2]]) { const d = [L[i][0] - L[o][0], L[i][1] - L[o][1], 0]; this.face([sec[i][0], sec[i][1], sec[i][4], sec[i][5]], d); this.face([sec[i][1], sec[i][2], sec[i][3], sec[i][4]], d); this.face([sec[i][5], sec[i][6], sec[i][7], sec[i][0]], d); }
    return this;
  }
}
