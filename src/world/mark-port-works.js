/* global THREE */
/* Port Blackhand, what is built there of whole ships and of ships' timber (Session 4028): only `mark-port.js` calls this. The kit's hulls (mark-kit.js) are the houses; here is what is larger
   than a house, or is not one: the captains' hall, the half ship stood on end that is the harbour's light, the long roof on the wharf, the prize being broken on the slip, the gate, the
   great black hand, the jetties and the planks underfoot.
   `Works` is a mesher that makes solid what it draws. `b` is drawn at any distance and `t`, its trim, near by. A place is set with `at`; `slab` is a box that stops and holds one.
   A hull (`Hull`) has x along her length, y up and z to the side, with her gunwale at y = 0 amidships and her keel under it. She is drawn plank by plank, each lapped over the next, in whatever
   frame `m.m` is, so that the same lines draw one upright, one keel up and one stood on her end */
import { SURF } from './kit.js';
import { Pen } from './shiphull.js';
import * as Land from './land.js';
import { rng } from '../core/util.js';

export const W = SURF.wood, C = SURF.cloth, ST = SURF.stone, PI = Math.PI;
export const TAR = [0x211c19, 0x2a2420, 0x1b1816, 0x322a24], OAK = [0x5b4835, 0x6a543d, 0x4c3c2d, 0x75604a], PALE = [0x8a7355, 0x9a8263, 0x7a664c], SNOW = 0xe3ebf4, IRON = 0x26282c, RED = 0x5c1f19, BONE = 0xcfc3a6, GLOW = 0xffa850;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a, r) => a[Math.floor(r() * a.length) % a.length], land = (x, z) => Land.heightAt(x, z);

export class Works {
  constructor(zone, seed) { this.zone = zone; this.b = new Pen(seed, true); this.t = new Pen(seed + 1, true); this.r = rng('mark:port:' + seed); this.fires = []; this.smokes = []; this.lamps = []; this.lit = []; this.at(0, 0, 0); }
  at(x, y, z, yaw = 0) { this.o = { x, y, z, yaw, c: Math.cos(yaw), s: Math.sin(yaw) }; this.b.at(x, y, z, yaw); this.t.at(x, y, z, yaw); return this; }
  world(x, y, z) { const o = this.o; return { x: o.x + x * o.c + z * o.s, y: o.y + y, z: o.z - x * o.s + z * o.c }; }
  hard(x, z, hx, hz, y0, y1, yaw = 0) { const p = this.world(x, 0, z); this.zone.box(p.x, p.z, hx, hz, this.o.yaw + yaw, this.o.y + y0, this.o.y + y1); return this; }
  post(x, z, r, y0, y1) { const p = this.world(x, 0, z); this.zone.circle(p.x, p.z, r, this.o.y + y0, this.o.y + y1); return this; }
  /* a floor: level, or by a function of this frame's own x and z */
  hold(x, z, hx, hz, y, yaw = 0, high = false) { const p = this.world(x, 0, z), Y = this.o.y; return this.zone.floor(p.x, p.z, hx, hz, this.o.yaw + yaw, typeof y === 'function' ? (lx, lz) => Y + y(x + lx, z + lz) : Y + y, high); }
  /* a box by its spans, drawn, solid, and stood on */
  slab(m, x0, x1, y0, y1, z0, z1, top = true) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; m.box(x, (y0 + y1) / 2, z, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2); this.hard(x, z, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1 - (top ? 0.06 : 0)); if (top) this.hold(x, z, (x1 - x0) / 2, (z1 - z0) / 2, y1); return this; }
  fire(x, y, z, r = 0.55, k = 0) { const p = this.world(x, y, z); this.fires.push({ ...p, r }); if (k) this.smokes.push({ ...p, y: p.y + 0.6, k }); return this; }
  smoke(x, y, z, k = 0.5, dark = 0) { this.smokes.push({ ...this.world(x, y, z), k, ...(dark ? { dark } : {}) }); return this; }
  lamp(x, y, z, reach = 9, c = [1, 0.62, 0.28]) { const p = this.world(x, y, z); this.lamps.push(p); this.lit.push([p.x, p.y, p.z, ...c, reach]); return this; }
}

/* ---------------- a hull ---------------- half her length, half her breadth, how deep she is, and how much her ends rise */
export class Hull {
  constructor({ L, B, D, sheer = 1.6, fine = 2.4, full = 0.72, rake = 0.05, strakes = 9 }) { Object.assign(this, { L, B, D, sheer, fine, full, rake, strakes }); }
  half(u) { return this.B * Math.max(0, 1 - Math.abs(u) ** this.fine) + 0.1; }
  rim(u) { return this.sheer * Math.abs(u) ** 3; }
  keel(u) { return -this.D * (1 - 0.34 * Math.abs(u) ** 2.6); }
  /* v from the gunwale, 0, to the keel, 1; `out` metres off her skin */
  pt(u, v, e, out = 0) { const a = v * PI / 2, s = Math.sin(a), c = Math.max(0, Math.cos(a)) ** this.full, y0 = this.rim(u), y1 = this.keel(u); return [u * this.L * (1 + this.rake * (1 - s) * u * u) + 0, lerp(y0, y1 - out, s), e * (this.half(u) + out) * c]; }
}
/* her planks, from `u0` to `u1`: `gone(u, j, e)` is true where one has been taken off; `inks` what they are tarred with, `band` a painted strake */
export function skin(m, H, r, { u0 = -1, u1 = 1, n = 24, inks = TAR, band = null, gone = null, flip = false } = {}) {
  const K = H.strakes, tone = Array.from({ length: K * 2 }, () => pick(inks, r)); void flip;
  for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n); for (const e of [-1, 1]) for (let j = 0; j < K; j++) {
    if (gone && gone((a + b) / 2, j, e)) continue; if (r() < 0.16) tone[j * 2 + (e > 0 ? 1 : 0)] = pick(inks, r);
    const v0 = j / K, v1 = (j + 1) / K, A = H.pt(a, v0, e, 0.09), Q = H.pt(b, v0, e, 0.09), D = H.pt(b, v1, e, 0.02), E = H.pt(a, v1, e, 0.02), hex = band && j === 1 ? band : tone[j * 2 + (e > 0 ? 1 : 0)];
    m.ink(hex, W, 0.13); e > 0 ? m.quad(E, D, Q, A, 0.86, 0.86, 1, 1) : m.quad(D, E, A, Q, 0.86, 0.86, 1, 1);
    /* the edge that stands out over the next plank */
    const F = H.pt(a, v0, e, 0), G = H.pt(b, v0, e, 0); m.ink(hex, W, 0.05); e > 0 ? m.quad(A, Q, G, F, 0.6, 0.6, 0.5, 0.5) : m.quad(Q, A, F, G, 0.6, 0.6, 0.5, 0.5); } }
  return m;
}
export function ribs(m, H, r, list, { thick = 0.16, inks = OAK, v0 = 0, inn = 0.14 } = {}) { for (const u of list) for (const e of [-1, 1]) { m.ink(pick(inks, r), W, 0.08); let p = null; for (let k = 0; k <= 8; k++) { const q = H.pt(u, lerp(v0, 1, k / 8), e, -inn); if (p) m.spar(p, q, thick, thick * 0.95, 5); p = q; } } return m; }
export function keelOf(m, H, { u0 = -1, u1 = 1, n = 24, thick = 0.2, hex = 0x2e2620, stems = [-1, 1], up = 0.8 } = {}) {
  m.ink(hex, W, 0.05); for (let i = 0; i < n; i++) { const a = H.pt(lerp(u0, u1, i / n), 1, 1, 0.12), b = H.pt(lerp(u0, u1, (i + 1) / n), 1, 1, 0.12); a[2] = b[2] = 0; m.spar(a, b, thick, thick, 5); }
  for (const s of stems) { const a = H.pt(s, 1, 1, 0.12), b = H.pt(s, 0.5, 1, 0.1), c = H.pt(s, 0, 1, 0.1); for (const q of [a, b, c]) q[2] = 0; c[1] += up; m.spar(a, b, thick, thick * 1.05, 6).spar(b, c, thick * 1.05, thick * 0.85, 6); } return m;
}
/* her gunwale */
export function rail(m, H, { u0 = -1, u1 = 1, n = 24, thick = 0.13, hex = 0x3a3028 } = {}) { m.ink(hex, W, 0.05); for (const e of [-1, 1]) for (let i = 0; i < n; i++) m.spar(H.pt(lerp(u0, u1, i / n), 0, e, 0.06), H.pt(lerp(u0, u1, (i + 1) / n), 0, e, 0.06), thick, thick, 5); return m; }

/* ---- keel up ---- on what holds her gunwale at `E` over this place's floor. Her keel is then on top, at E + D */
const OVER = new THREE.Matrix4().makeRotationX(PI), _m = new THREE.Matrix4();
export function turned(q, H, E, { inks, band, snow = 0.62, gone = null, n = 28, seed = 1, solid = true, frames = false } = {}) {
  const { b, t, r } = q, was = [b.m.clone(), t.m.clone()]; for (const m of [b, t]) m.m.multiply(_m.makeTranslation(0, E, 0)).multiply(OVER);
  skin(b, H, r, { inks, band, gone, n }); rail(b, H, { n }); keelOf(b, H, { n, up: 0.3 }); if (frames) ribs(t, H, r, Array.from({ length: 13 }, (_, i) => -0.84 + i * 0.14), { inks: OAK });
  /* snow along her keel, thick, its edge where it slid */
  if (snow > 0) { const w = r() * 9, cut = Array.from({ length: n + 1 }, (_, i) => clamp(1 - snow * (0.95 + 0.07 * Math.sin(i * 0.7 + w) + 0.05 * Math.sin(i * 1.9 + w * 3) + 0.05 * (r() - 0.5)), 0.2, 0.95)), Q = 5; b.ink(SNOW, 0, 0.015); for (let i = 0; i < n; i++) { const a = lerp(-0.98, 0.98, i / n), d = lerp(-0.98, 0.98, (i + 1) / n); for (const e of [-1, 1]) { for (let k = 0; k < Q; k++) { const o = (k0) => (k0 ? 0.3 : 0.2), va = (k0) => lerp(cut[i], 1, k0 / Q), vb = (k0) => lerp(cut[i + 1], 1, k0 / Q), A = H.pt(a, va(k), e, o(k)), B = H.pt(d, vb(k), e, o(k)), D = H.pt(d, vb(k + 1), e, o(k + 1)), F = H.pt(a, va(k + 1), e, o(k + 1)); e > 0 ? b.quad(F, D, B, A, 1, 1, 0.95, 0.95) : b.quad(D, F, A, B, 1, 1, 0.95, 0.95); } const A = H.pt(a, cut[i], e, 0.2), B = H.pt(d, cut[i + 1], e, 0.2), D = H.pt(d, cut[i + 1] - 0.012, e, 0.05), F = H.pt(a, cut[i] - 0.012, e, 0.05); e > 0 ? b.quad(A, B, D, F, 0.86, 0.86, 0.8, 0.8) : b.quad(B, A, F, D, 0.86, 0.86, 0.8, 0.8); } } }
  b.m.copy(was[0]); t.m.copy(was[1]); if (!solid) return; const lift = snow > 0 ? 0.26 : 0.1;
  /* the height of her over a place, and what is solid of her: slices along her length, each in steps to her own curve */
  const top = (x, z) => { const u = clamp(x / H.L, -0.99, 0.99), c = clamp(Math.abs(z) / H.half(u), 0, 1), a = Math.acos(Math.min(1, c ** (1 / H.full))), s = Math.sin(a); return E - lerp(H.rim(u), H.keel(u), s) + lift * s; };
  H.top = top; q.hold(0, 0, H.L, H.B + 0.1, (x, z) => (Math.abs(z) > H.half(clamp(x / H.L, -1, 1)) ? -1e9 : top(x, z)));
  const N = 14, Z = 6; for (let i = 0; i < N; i++) { const a = -0.98 + 1.96 * i / N, d = a + 1.96 / N, u = Math.max(Math.abs(a), Math.abs(d)), y0 = E - H.rim(u), h = -H.keel(u) + H.rim(u); for (let k = 0; k < Z; k++) { const s = (k + 1) / Z, w = H.half(u) * Math.max(0, Math.cos(Math.asin(Math.min(0.995, s)))) ** H.full; if (w > 0.2) q.hard((a + d) / 2 * H.L, 0, (d - a) / 2 * H.L, w, y0 + h * k / Z, y0 + h * s - 0.1); } }
}

/* ---------------- small things ---------------- */
export function plankWay(m, r, pts, half, { up = 0.07, step = 0.46, inks = OAK, seed = 0 } = {}) {
  /* logs and planks laid across a way, each at the ground's own height and a little askew; nothing solid: a mesh of paving is stood on as it is drawn */
  void seed; let left = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, yaw = Math.atan2(-dz, dx) + PI / 2; let d = left; for (; d < l; d += step) { const w = half * lerp(0.86, 1.08, r()), o = (r() - 0.5) * 0.4, x = ax + dx * d - dz * o, z = az + dz * d + dx * o, tw = (r() - 0.5) * 0.07, Y = yaw + tw, c = Math.cos(Y), s = Math.sin(Y), hz = step / 2 - lerp(0.015, 0.05, r()), P = (u, v) => [x + u * c + v * s, z - u * s + v * c], h = up + r() * 0.025;
    const A = P(-w, hz), B = P(w, hz), D = P(w, -hz), E = P(-w, -hz), y = (p) => land(p[0], p[1]) + h, ya = Math.max(y(A), y(E)), yb = Math.max(y(B), y(D)), ym = Math.max(ya + yb, 2 * y([x, z])) / 2; m.at(0, 0, 0); m.ink(r() < 0.05 ? 0x868b91 : pick(inks, r), W, 0.1);
    for (const [p, q2, y0, y1, g, k] of [[A, [x + hz * s, z + hz * c], ya, ym, E, [x - hz * s, z - hz * c]], [[x + hz * s, z + hz * c], B, ym, yb, [x - hz * s, z - hz * c], D]]) { m.quad([p[0], y0, p[1]], [q2[0], y1, q2[1]], [k[0], y1, k[1]], [g[0], y0, g[1]]); m.quad([p[0], y0 - 0.16, p[1]], [q2[0], y1 - 0.16, q2[1]], [q2[0], y1, q2[1]], [p[0], y0, p[1]], 0.6, 0.6, 0.8, 0.8); m.quad([k[0], y1 - 0.16, k[1]], [g[0], y0 - 0.16, g[1]], [g[0], y0, g[1]], [k[0], y1, k[1]], 0.6, 0.6, 0.8, 0.8); }
    m.quad([B[0], yb - 0.16, B[1]], [D[0], yb - 0.16, D[1]], [D[0], yb, D[1]], [B[0], yb, B[1]], 0.6, 0.6, 0.8, 0.8); m.quad([E[0], ya - 0.16, E[1]], [A[0], ya - 0.16, A[1]], [A[0], ya, A[1]], [E[0], ya, E[1]], 0.6, 0.6, 0.8, 0.8); } left = d - l; }
}
/* a deck of planks in this frame, from x0 to x1 and z0 to z1, the planks lying across z; `y` a height or a function of z */
export function planks(q, m, x0, x1, z0, z1, y, { step = 0.32, inks = OAK, white = 0.1, solid = true } = {}) { const { r } = q, Y = typeof y === 'function' ? y : () => y, n = Math.round((z1 - z0) / step), w = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + i * w, y0 = Y(a), y1 = Y(a + w), e0 = x0 - r() * 0.12, e1 = x1 + r() * 0.12, h = r() * 0.012; m.ink(r() < white ? 0x8b9197 : pick(inks, r), W, 0.12); const g = 0.012, A = [e0, y0 - h, a + g], B = [e1, y0 - h, a + g], D = [e1, y1 - h, a + w - g], E = [e0, y1 - h, a + w - g], d = (p) => [p[0], p[1] - 0.12, p[2]]; m.quad(E, D, B, A).quad(d(E), d(D), D, E, 0.7, 0.7, 0.9, 0.9).quad(d(B), d(A), A, B, 0.7, 0.7, 0.9, 0.9).quad(d(D), d(B), B, D, 0.7, 0.7, 0.9, 0.9).quad(d(A), d(E), E, A, 0.7, 0.7, 0.9, 0.9).quad(d(A), d(B), d(D), d(E), 0.45, 0.45, 0.45, 0.45); } if (solid) q.hold((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.05, (z1 - z0) / 2, typeof y === 'function' ? (x, z) => Y(z) : y); }
/* a flight of open treads between two places of this frame: along x (`way` 1) or z, from (a, y0) to (b, y1), `mid` and `half` across it */
export function flight(q, m, way, a, b, y0, y1, mid, half, { side = true } = {}) { const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.24)), P = (l, y, w) => (way ? [l, y, w] : [w, y, l]), S = Math.abs(b - a) / n / 2 + 0.03; for (let i = 0; i < n; i++) { const l = lerp(a, b, (i + 0.5) / n), y = lerp(y0, y1, (i + 1) / n), p = P(l, y - 0.035, mid); m.ink(pick(OAK, q.r), W, 0.1).box(...p, way ? S : half, 0.035, way ? half : S); } if (side) for (const e of [-1, 1]) { const w = mid + e * (half + 0.06); m.ink(TAR[1], W, 0.05).spar(P(a, y0 - 0.1, w), P(b, y1 - 0.1, w), 0.1, 0.1, 4).spar(P(a, y0 + 0.9, w), P(b, y1 + 0.9, w), 0.05, 0.05, 4); for (let i = 0; i <= 3; i++) m.spar(P(lerp(a, b, i / 3), lerp(y0, y1, i / 3) - 0.1, w), P(lerp(a, b, i / 3), lerp(y0, y1, i / 3) + 0.9, w), 0.05, 0.05, 4); const k = 6; for (let i = 0; i < k; i++) { const l0 = lerp(a, b, i / k), l1 = lerp(a, b, (i + 1) / k), lo = lerp(y0, y1, i / k), hi = lerp(y0, y1, (i + 1) / k); if (way) q.hard((l0 + l1) / 2, w, Math.abs(l1 - l0) / 2, 0.07, lo - 0.2, lo + 0.95); else q.hard(w, (l0 + l1) / 2, 0.07, Math.abs(l1 - l0) / 2, lo - 0.2, lo + 0.95); void hi; } }
  const f = (l) => lerp(y0, y1, clamp((l - a) / (b - a), 0, 1)) + 0.06; if (way) q.hold((a + b) / 2, mid, Math.abs(b - a) / 2, half, (x) => f(x)); else q.hold(mid, (a + b) / 2, half, Math.abs(b - a) / 2, (x, z) => f(z)); }
export const shieldOn = (m, x, y, z, r, k) => { const face = [0x24222a, 0x5a1c16, 0x6b6862][k % 3]; m.ink(IRON, 0); const n = 10, P = (i, q, o) => [x + Math.cos(i / n * 2 * PI) * r * q, y + Math.sin(i / n * 2 * PI) * r * q, z + o]; for (let i = 0; i < n; i++) { m.ink(IRON, 0, 0.05).quad(P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, 0.88, 0.05), P(i, 0.88, 0.05)); m.ink(face, W, 0.12).tri(P(i, 0.88, 0.05), P(i + 1, 0.88, 0.05), [x, y, z + 0.1]); } m.ink(0x8a8d92, 0).box(x, y, z + 0.1, 0.09, 0.09, 0.05); };

/* a bridge of planks hung on ropes between two places of the region, [x, y, z] each */
export function hung(q, a, b, half = 0.75, dip = 0.03) {
  const { r } = q, m = q.b, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), Y = (f) => lerp(a[1], b[1], f) - Math.sin(f * PI) * l * dip, n = Math.round(l / 0.36), mid = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2]; q.at(mid[0], 0, mid[1], yaw);
  for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; if (r() < 0.03) continue; m.ink(r() < 0.1 ? 0x8b9197 : pick(OAK.concat(PALE), r), W, 0.1).box((f - 0.5) * l, Y(f) - 0.05, 0, l / n / 2 - 0.025, 0.035, half + r() * 0.08, (r() - 0.5) * 0.05); }
  const S = Math.max(6, Math.round(l / 2)); for (const e of [-1, 1]) for (let i = 0; i < S; i++) { const f = i / S, g = (i + 1) / S, p = (k, h) => [(k - 0.5) * l, Y(k) + h, e * (half + 0.08)]; m.ink(0x8a7a5e, 0, 0.08).spar(p(f, -0.1), p(g, -0.1), 0.05, 0.05, 4).spar(p(f, 1.0 - 0.1 * Math.sin(f * PI * S)), p(g, 1.0), 0.04, 0.04, 4).spar(p(f, -0.1), p(f, 1.0), 0.022, 0.022, 3); q.hard((f + g - 1) / 2 * l, e * (half + 0.12), l / S / 2, 0.06, Math.min(Y(f), Y(g)) - 0.15, Math.max(Y(f), Y(g)) + 0.95); }
  q.hold(0, 0, l / 2 + 0.05, half + 0.05, (x) => Y(clamp(x / l + 0.5, 0, 1)), 0, false); return q;
}
/* a small deck on posts, or on a ship's keel, in the region's metres: `foot` how far its legs go down; `open` which of its sides (0 east, 1 north, 2 west, 3 south of its own) have no rail */
export function perch(q, x, y, z, yaw, hx, hz, legs, open = [0, 2]) {
  const m = q.b; q.at(x, y, z, yaw); planks(q, m, -hx, hx, -hz, hz, 0); m.ink(TAR[1], W, 0.05); for (const e of [-1, 1]) m.box(0, -0.24, e * (hz - 0.25), hx, 0.12, 0.12); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const X = sx * (hx - 0.08), Z = sz * (hz - 0.08); m.ink(TAR[1], W, 0.05).spar([X, -legs, Z], [X, 1.15, Z], 0.13, 0.11, 6).ink(SNOW, 0, 0).drum(X, 1.13, Z, 0.12, 0.05, 0.07, 6); if (legs > 2) q.post(X, Z, 0.14, -legs, -0.2); }
  if (legs > 2) for (const e of [-1, 1]) m.ink(TAR[3], W, 0.05).spar([-hx, -legs * 0.8, e * hz], [hx, -0.4, e * hz], 0.08, 0.08, 5).spar([hx, -legs * 0.8, e * hz], [-hx, -0.4, e * hz], 0.08, 0.08, 5);
  for (const [k, a, b2] of [[0, [hx, -hz], [hx, hz]], [1, [-hx, -hz], [hx, -hz]], [2, [-hx, -hz], [-hx, hz]], [3, [-hx, hz], [hx, hz]]]) { if (open.includes(k)) continue; m.ink(TAR[3], W, 0.05).spar([a[0], 1.0, a[1]], [b2[0], 1.0, b2[1]], 0.055, 0.055, 5).spar([a[0], 0.5, a[1]], [b2[0], 0.5, b2[1]], 0.04, 0.04, 4); q.hard((a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2, Math.max(0.07, Math.abs(b2[0] - a[0]) / 2), Math.max(0.07, Math.abs(b2[1] - a[1]) / 2), 0, 1.0); }
}
/* a crate, its battens a finger proud of it all round */
export function crate(m, x, y, z, h, yaw, hex) { m.ink(hex, W, 0.14).box(x, y + h, z, h, h, h, yaw).ink(0x5e4a33, W, 0.1); for (const e of [0.08, 2 * h - 0.06]) m.box(x, y + e, z, h + 0.025, 0.075, h + 0.025, yaw); }
