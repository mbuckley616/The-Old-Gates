/* The fountain that never ran: its water (Session 3810). What stands in the cistern is always there; the rest is drawn a stage at
   a time, as far as the first gate that is shut, and comes along its channel at a run (`Reach`). Where it runs it drips: from below,
   in the square, a channel shows only its side, and a dripping one is a wet one. Drawn with the garden terraces' own water */
import { WaterWork } from './coast-gardens-water.js';
import { Mesher, SURF as S } from './kit.js';
import { rng, TAU, clamp } from '../core/util.js';
import { Y, F, TANK, HW, WEST, SOUTH, HOPPER, TOP } from './coast-fountain-plan.js';
import { HEADS } from './coast-fountain-build.js';

/* a sheet over a lip, thrown (tx, tz) as it drops; `half` to each side */
function drop(W, x, z, tx, tz, half, y1, y0) { const l = Math.hypot(tx, tz) || 1, px = -tz / l, pz = tx / l, H = y1 - y0, n = 5, at = (i, s) => { const t = i / n, w = half * (1 - 0.1 * t) * s; return [x + tx * t + px * w, y1 - H * t * t, z + tz * t + pz * w, [1, 0.25 + 0.7 * t * t, 0.2], [H * t * t, 0], [s * half, (s + 1) / 2]]; }; for (let i = 0; i < n; i++) W.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)); }
/* a drip from a height: a thread at the lip that breaks into drops, longer and further apart the lower they are. Seen from every side */
function strand(W, x, z, y1, y0, w) { const H = y1 - y0, n = Math.max(3, Math.round(H / 0.75)); for (let i = 0; i < n; i++) { const a = i / n, l = (i ? 0.16 + 0.2 * a : 0.5) / H, b = Math.min(1, a + l + 0.03 * ((i * 7) % 3)), r = w * (i ? 0.75 : 1); for (const [u, v] of [[1, 0], [0, 1]]) { const at = (t, s) => [x + u * r * s, y1 - H * t, z + v * r * s, [1, 0.12 + 0.2 * t, 0.12], [H * t, 0], [s * r * 3 + x, (s + 1) / 2]]; W.quad(at(a, -1), at(a, 1), at(b, 1), at(b, -1)); } } }
/* a jet from a mouth, out and down: a tube flattened to two sheets */
function jet(W, x, y, z, a, out, up, down, w) { const c = Math.cos(a), s = Math.sin(a), n = 9; for (const [u, v] of [[0, 1], [1, 0]]) { const at = (i, k) => { const t = i / n, q = out * t, h = up * 4 * t * (1 - t) - down * t * t, r = w * (1 + 0.8 * t); return [x + c * q - s * r * k * u, y + h + r * k * v, z + s * q + c * r * k * u, [1, 0.35 + 0.6 * t, 0.3], [t * 1.6, 0], [k * w * 3, (k + 1) / 2]]; }; for (let i = 0; i < n; i++) W.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)); } }

/* one stage of it: its water, and the stone it darkens, uncovered from its beginning on */
class Reach {
  constructor(g, name, water, wet) { this.k = 0; this.w = water.mesh('coast:fountain:' + name); this.d = wet.mesh('coast:fountain:' + name + ':wet'); this.d.castShadow = false; for (const m of [this.w, this.d]) { m.visible = false; g.add(m); m.userData.n = m.geometry.attributes.position.count; } }
  set(on, dt, secs) { this.k = dt < 0 ? (on ? 1 : 0) : clamp(this.k + (on ? dt / secs : -dt / 2.5), 0, 1); for (const m of [this.w, this.d]) { m.visible = this.k > 0.001; m.geometry.setDrawRange(0, Math.floor(m.userData.n / 6 * this.k) * 6); } }
}
const WET = 0x5d5a42;
export function buildWater(g) {
  const R = rng('coast:fountain:water'), T = TANK, Q = SOUTH, W0 = new WaterWork(), wy = WEST.top - 0.13, sy = Q.top - 0.12, out = {};
  W0.flat(T.x0 + 1, T.x1 - 1, T.z0 + 1, T.z1 - 1, T.level, 0, 0, 0.02); g.add(W0.mesh('coast:fountain:tank'));
  /* the lion's dribble, into a stain */
  { const W = new WaterWork(); strand(W, 201, T.z1 + 0.36, 42.0, TOP + 0.02, 0.05); g.add(W.mesh('coast:fountain:lion')); }
  const drips = (W, D, x, z, dx, dz, y) => { if (R() < 0.62) strand(W, x + dx * 0.05, z + dz * 0.05, y, Y + 0.05, R.range(0.014, 0.03)); const h = R.range(0.35, 1.1), a = dz ? [0.12 + R() * 0.14, 0.012] : [0.012, 0.12 + R() * 0.14]; D.ink(R.pick([WET, 0x4f5a38, 0x6a6448]), S.plain, 0.1).box(x + dx * 0.012, y - h / 2 + 0.25, z + dz * 0.012, a[0], h / 2, a[1]); };
  /* one: out of the cistern, along the flume, down the eaves as far as the second gate */
  { const W = new WaterWork(), D = new Mesher(38110).at(0, 0, 0); drop(W, T.x0 + 0.1, T.mouth, -0.75, 0, 0.4, T.level, wy); const n = 5, xa = T.x0 - 0.1, xb = WEST.x; for (let i = 0; i < n; i++) W.flat(xa - (xa - xb) * (i + 1) / n, xa - (xa - xb) * i / n, T.mouth - 0.5, T.mouth + 0.5, wy, -1.6, 0, i ? 0.15 : 0.55); for (const x of [194, 191.4]) drips(W, D, x, T.mouth + HW, 0, 1, WEST.bed - 0.25);
    const za = T.mouth + 0.5, zb = -462.2, N = 14; W.flat(WEST.x - 0.5, WEST.x + 0.5, T.mouth - 0.5, za, wy, -0.6, 0.6, 0.15); for (let i = 0; i < N; i++) { const p = za + (zb - za) * i / N, q = za + (zb - za) * (i + 1) / N; W.flat(WEST.x - 0.5, WEST.x + 0.5, p, q, wy, 0, 1.6, 0.12); if (p > -481.5) drips(W, D, WEST.x + HW, (p + q) / 2, 1, 0, WEST.bed - 0.28); } out.a = new Reach(g, 'one', W, D); }
  /* two: over the second gate and the four arches to the third */
  { const W = new WaterWork(), D = new Mesher(38111).at(0, 0, 0); W.flat(WEST.x - 0.5, WEST.x + 0.5, -462.2, -461.35, wy, 0, 1.6, 0.3); drop(W, WEST.x, -461.4, 0, 0.3, 0.45, wy, sy); W.flat(WEST.x - 0.5, WEST.x + 0.5, -461.1, -459.5, sy, 0.8, 0.8, 0.45); const N = 15, xa = WEST.x + 0.5, xb = 212.6; for (let i = 0; i < N; i++) { const p = xa + (xb - xa) * i / N, q = xa + (xb - xa) * (i + 1) / N; W.flat(p, q, Q.z - 0.5, Q.z + 0.5, sy, 1.6, 0, 0.12); drips(W, D, (p + q) / 2, Q.z - HW, 0, -1, Q.bed - 0.28); } out.b = new Reach(g, 'two', W, D); }
  /* three: past the third gate, over the let-down rim and into the hopper, where it can be seen to go down */
  { const W = new WaterWork(), D = new Mesher(38112).at(0, 0, 0), H = HOPPER; W.flat(212.6, 213.9, Q.z - 0.5, Q.z + 0.5, sy - 0.12, 0.6, -0.8, 0.4); drop(W, H.x, Q.z - HW, 0, -0.42, 0.33, sy - 0.13, H.y - 0.02); W.round(H.x, H.z, 0.38, H.y - 0.06, 0.9, false, 0, 10); for (const y of [40.7, 38.9, 37.4]) strand(W, H.x + 0.1, H.z - 0.16, y, y - 1.1, 0.04); W.round(H.x - 0.3, H.z - 0.3, 0.9, Y + 0.012, 0.1, false, 0, 12);
    D.ink(WET, S.plain, 0.08).box(H.x, 39.6, H.z + 0.02, 0.17, 2.4, 0.155); { const dx = F.x - H.x, dz = F.z - H.z, l = Math.hypot(dx, dz), e = (l - F.r + 0.3) / l; D.ink(0x4c5358, S.plain, 0.03).box(H.x + dx * e / 2, Y + 0.125, H.z + dz * e / 2, l * e / 2, 0.142, 0.142, Math.atan2(-dz, dx)); } out.c = new Reach(g, 'three', W, D); }
  /* the fountain at last: the basin full, a jet out of every mouth, the bed running over all round, and the middle of it standing up */
  { const W = new WaterWork(), D = new Mesher(38113).at(0, 0, 0); W.round(F.x, F.z, F.r - 0.45, Y + 0.31, 0.28); for (const a of HEADS) { const u = 3.35 + 0.62; jet(W, F.x + Math.cos(a) * u, Y + 0.56, F.z + Math.sin(a) * u, a, 0.02 + F.r - 0.5 - u, 0.05, 0.27, 0.07); jet(W, F.x + Math.cos(a) * 3.05, Y + 1.85, F.z + Math.sin(a) * 3.05, a + Math.PI, 1.0, 0.35, 0.85, 0.05); }
    W.skirt(F.x, F.z, 2.02, 2.28, Y + 0.99, Y + 0.64); W.skirt(F.x, F.z, 2.46, 2.74, Y + 0.67, Y + 0.31); W.round(F.x, F.z, 1.99, Y + 1.03, 0.4); W.skirt(F.x, F.z, 0.3, 1.0, Y + 2.35, Y + 1.38, 14); W.skirt(F.x, F.z, 0.12, 0.62, Y + 3.0, Y + 1.38, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; jet(W, F.x + Math.cos(a) * 1.35, Y + 1.36, F.z + Math.sin(a) * 1.35, a, 1.25, 0.75, 1.0, 0.045); } D.ink(WET, S.plain, 0).box(F.x, Y - 0.2, F.z, 0.01, 0.01, 0.01); out.run = new Reach(g, 'run', W, D); }
  return out;
}
