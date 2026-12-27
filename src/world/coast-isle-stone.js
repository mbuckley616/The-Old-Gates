/* global THREE */
// Old stone in great blocks, for the Gilded Coast's broken bridge and its isle (Session 3706). One block is one face-by-face
// thing: each face a plate standing a little proud with its edges cut back, so that a wall of them has deep joints and an
// edge catches the light. What is drawn fine near to is drawn plain far off by the same calls (`fine` false).
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';

/* older and greyer than the city's pale stone, no two blocks quite alike */
export const TONES = [0xa29c8c, 0x979283, 0xaaa392, 0x8d897c, 0x9f9782, 0xa6a294];
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* the drawing half */
export class Old extends Mesher {
  constructor(seed, fine) {
    super(seed); this.fine = fine; this.R = rng('coast:isle:stone:' + seed);
    /* wet at the river's edge and for a man's height over it, dry above (world/kit.js, what a corner carries over its surface) */
    this.surfAt = (v, s) => (s === SURF.block ? s + 0.44 * Math.min(1, Math.max(0, (3.2 - v.y) / 4)) : s);
  }
  tone(i) { return this.ink(TONES[(i === undefined ? Math.floor(this.R() * 97) : i) % TONES.length], SURF.block, 0.13); }
  /* a face by its four corners in order round it; `out` any direction on its outer side. `b` how far its edges are cut back,
     `d` how deep; `own` the share of `b` a lone block's edge gives to each of its two faces */
  plate(a, q, c, e, out, b = 0.1, d = 0.1, own = 0, k = 1) {
    const ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { [q, e] = [e, q]; nx = -nx; ny = -ny; nz = -nz; }
    if (!this.fine) { this.quad(a, q, c, e, k, k, k, k); return; }
    const lu = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) || 1, lv = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]) || 1;
    const at = (s, t, h) => { const p = mix(mix(a, q, s), mix(e, c, s), t); return [p[0] + nx * h, p[1] + ny * h, p[2] + nz * h]; };
    const s = Math.min(0.3, b / lu), t = Math.min(0.3, b / lv), so = s * own, to = t * own, lo = own ? -d : 0, hi = own ? 0 : d;
    const O = [at(so, to, lo), at(1 - so, to, lo), at(1 - so, 1 - to, lo), at(so, 1 - to, lo)], I = [at(s, t, hi), at(1 - s, t, hi), at(1 - s, 1 - t, hi), at(s, 1 - t, hi)], dk = own ? 0.85 * k : 0.5 * k;
    this.quad(I[0], I[1], I[2], I[3], k, k, k, k); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(O[i], O[j], I[j], I[i], dk, dk, k, k); }
  }
  /* a block that lies loose: its middle, its half sizes, its turn, and how it is tipped (`tx` about its own x, `tz` about z) */
  block(x, y, z, hx, hy, hz, yaw = 0, tx = 0, tz = 0, k = 1) {
    this.m.compose(P.set(x, y, z), Q.setFromEuler(E.set(tx, yaw, tz)), ONE);
    const c = (i, j, l) => [i * hx, j * hy, l * hz], b = Math.min(0.16, hx * 0.3, hy * 0.3, hz * 0.3), f = (p, q, r, s, o, kk = 1) => this.plate(p, q, r, s, o, b, b / 2, 0.5, k * kk);
    for (const s of [-1, 1]) { f(c(s, -1, -1), c(s, -1, 1), c(s, 1, 1), c(s, 1, -1), [s, 0, 0]); f(c(-1, -1, s), c(1, -1, s), c(1, 1, s), c(-1, 1, s), [0, 0, s]); }
    f(c(-1, 1, -1), c(1, 1, -1), c(1, 1, 1), c(-1, 1, 1), [0, 1, 0]); f(c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1), [0, -1, 0], 0.6);
    this.at(0, 0, 0, 0);
  }
}
/* and the solid half of a loose block: a floor that leans as its top does, and a side cut in slices where it leans much, each
   as high as the top is there */
export function solidBlock(zone, x, y, z, hx, hy, hz, yaw = 0, tx = 0, tz = 0) {
  const ax = -Math.tan(tz), az = Math.tan(tx), c = Math.cos(yaw), s = Math.sin(yaw), top = y + hy / Math.max(0.5, Math.cos(tx) * Math.cos(tz));
  /* a tipped top has moved a little toward the side it leans to */
  const ox = -Math.sin(tz) * hy, oz = Math.sin(tx) * hy, cx = x + ox * c + oz * s, cz = z - ox * s + oz * c, tilt = Math.abs(tx) + Math.abs(tz);
  const H = tilt < 0.02 ? y + hy : (lx, lz) => top + (-ax) * (lx + ox) - az * (lz + oz);
  zone.floor(cx, cz, hx, hz, yaw, H);
  const alongX = Math.abs(tz) * hx >= Math.abs(tx) * hz, n = tilt < 0.04 ? 1 : 6;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1, lx = alongX ? u * hx : 0, lz = alongX ? 0 : u * hz, e = 1 / n, t = typeof H === 'number' ? H : Math.min(H(lx - (alongX ? e * hx : 0), lz - (alongX ? 0 : e * hz)), H(lx + (alongX ? e * hx : 0), lz + (alongX ? 0 : e * hz))); /* its lower edge, so that one who walks up it is never stopped by the next */
    zone.box(cx + lx * c + lz * s, cz - lx * s + lz * c, alongX ? hx / n : hx, alongX ? hz : hz / n, yaw, t - hy * 2, t - 0.04);
  }
}
