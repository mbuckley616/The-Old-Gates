/* global THREE */
/* How a ship of any kind is drawn and made solid (the Gilded Coast's, Session 3726; a file of nobody's own since Session 3862, when the open sea's ships
   were drawn with it too: world/seaships-kinds.js), after the brigantine of world/ship.js.
   A ship lies along z in her own space, her bow to -z, the water at y = 0. What sets one from another is a `spec`
   (coast-ships-kinds.js):
     len, beam          metres
     fine, full         her bow: how far back it begins to draw in (a power, small is long and sharp), how blunt it ends
     aft                how much narrower her stern is than her middle, 0 to 1
     keel               how deep she lies
     side(t)            the top of her side, t from -1 at the stem to 1 at the stern
     base(t)            the same without its castles: what the planks below follow
     decks              [[t0, t1, y], …] bow to stern; `rake` how far her stem leans out over the water
     hold               { z0, z1, y, hatch: [z0, z1, half its width] }: open under the deck between z0 and z1
     masts              [{ z, h, top, r, yards: [{ y, w }] }]: `top` the height of the step round it one climbs to
     ink                [top strake, wale, side, tar, tar], `cap`, `trim`
   Everything solid is in her `Deck` (world/deck.js), so nothing here knows whether she moves */
import { Mesher, SURF } from './kit.js';
import { stuff as shipStuff } from './ship.js';
import { Deck } from './deck.js';
import { clamp, lerp, sat, smooth } from '../core/util.js';

export const WD = SURF.wood, CL = SURF.cloth;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/* a mesher that is told which way a face looks, and never has it inside out */
export class Pen extends Mesher {
  constructor(seed, fine) { super(seed); this.fine = fine; this.at(0, 0, 0, 0); }
  q(a, b, c, d, N, k = [1, 1, 1, 1], w = null) {
    const u = sub(b, a), v = sub(d, a), s = (u[1] * v[2] - u[2] * v[1]) * N[0] + (u[2] * v[0] - u[0] * v[2]) * N[1] + (u[0] * v[1] - u[1] * v[0]) * N[2], W = w || [0, 0, 0, 0];
    return s >= 0 ? this.quad(a, b, c, d, ...k, ...W) : this.quad(a, d, c, b, k[0], k[3], k[2], k[1], W[0], W[3], W[2], W[1]);
  }
  /* a round spar from a to b, r0 thick at a and r1 at b */
  spar(a, b, r0, r1 = r0, n = this.fine ? 7 : 4) {
    const d = sub(b, a), l = Math.hypot(...d) || 1, e = d.map((v) => v / l), h = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u0 = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]], ul = Math.hypot(...u0), u = u0.map((v) => v / ul), v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const P = (o, r, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [o[0] + u[0] * c + v[0] * s, o[1] + u[1] * c + v[1] * s, o[2] + u[2] * c + v[2] * s]; };
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * Math.PI * 2, N = [0, 1, 2].map((k) => u[k] * Math.cos(t) + v[k] * Math.sin(t)); this.q(P(a, r0, i), P(b, r1, i), P(b, r1, i + 1), P(a, r0, i + 1), N); }
    if (this.fine) for (const [o, r, s] of [[a, r0, -1], [b, r1, 1]]) if (r > 0.05) for (let i = 0; i < n; i++) { const A = P(o, r, i), B = P(o, r, i + 1); if (s > 0) this.tri(o, A, B); else this.tri(o, B, A); }
    return this;
  }
  /* a rope: two thin strips crossed, and nothing from afar */
  rope(a, b, r = 0.025) { return this.fine ? this.spar(a, b, r, r, 3) : this; }
  sag(a, b, d, r = 0.025, n = 6) { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = a.map((v, k) => lerp(v, b[k], t)); q[1] -= Math.sin(t * Math.PI) * d; this.rope(p, q, r); p = q; } return this; }
  /* canvas between four corners, [top left, top right, foot right, foot left], bellied `b` metres along `N`; `ink(u, v)` its colour;
     `loose` how much its foot stirs */
  sail(TL, TR, FR, FL, b, N, ink, loose = 0.12, nu = this.fine ? 8 : 4, nv = this.fine ? 6 : 3) {
    const P = (u, v) => { const T = TL.map((q, k) => lerp(q, TR[k], u)), F = FL.map((q, k) => lerp(q, FR[k], u)), r = Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.66) * (1 - 0.6 * (2 * u - 1) ** 2) * b, up = v > 0.98 ? 0.35 * (1 - (2 * u - 1) ** 2) * Math.min(1, b) : 0; return T.map((q, k) => lerp(q, F[k], v) + N[k] * r + (k === 1 ? up : 0)); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv, k = (u, v) => 0.86 + 0.14 * Math.cos((u - 0.5) * 2.4) - 0.1 * (v > 0.9 ? 1 : 0); this.ink(ink((u0 + u1) / 2, (v0 + v1) / 2), CL, 0.05); this.q(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), N, [k(u0, v0), k(u1, v0), k(u1, v1), k(u0, v1)], [v0 * loose, v0 * loose, v1 * loose, v1 * loose]); }
    return this;
  }
  /* canvas rolled up along a yard, tied every metre */
  furl(a, b, r, hex) { const n = this.fine ? 9 : 3; for (let i = 0; i < n; i++) { const p = a.map((v, k) => lerp(v, b[k], i / n)), q = a.map((v, k) => lerp(v, b[k], (i + 1) / n)), w = r * (0.75 + 0.5 * Math.sin((i + 0.5) / n * Math.PI)); this.ink(hex, CL, 0.1).spar(p, q, w, w * 0.94, this.fine ? 6 : 4); if (this.fine) this.ink(0x4a3c28, 0, 0.1).spar(p.map((v, k) => lerp(v, q[k], 0.02)), p.map((v, k) => lerp(v, q[k], 0.1)), w + 0.02, w + 0.02, 6); } return this; }
  cask(x, y, z, k = 1, hex = 0x7a5a38) { this.ink(hex, WD, 0.12).drum(x, y, z, 0.3 * k, 0.36 * k, 0.48 * k, this.fine ? 10 : 5, false).drum(x, y + 0.48 * k, z, 0.36 * k, 0.3 * k, 0.47 * k, this.fine ? 10 : 5); if (this.fine) this.ink(0x2a2724).drum(x, y + 0.2 * k, z, 0.36 * k, 0.365 * k, 0.05, 10, false).drum(x, y + 0.7 * k, z, 0.365 * k, 0.35 * k, 0.05, 10, false); return this; }
  crate(x, y, z, h, yaw = 0, hex = 0x9a7c52) { this.ink(hex, WD, 0.14).box(x, y + h, z, h, h, h, yaw); if (this.fine) { this.ink(0x6a5236, WD, 0.1); for (const e of [0.07, 2 * h - 0.07]) this.box(x, y + e, z, h + 0.03, 0.07, h + 0.03, yaw); } return this; }
  bale(x, y, z, hx, hy, hz, yaw = 0, hex = 0xb8a57e) { this.ink(hex, CL, 0.12).box(x, y + hy, z, hx, hy, hz, yaw); if (this.fine) { this.ink(0x5a4a30, 0, 0.1); for (const e of [-0.5, 0.5]) { const c = Math.cos(yaw), s = Math.sin(yaw); this.box(x + e * hx * c, y + hy, z - e * hx * s, 0.03, hy + 0.02, hz + 0.02, yaw); } } return this; }
}

/* ---- her shape ---- */
export class Shape {
  constructor(spec) { this.s = spec; this.L = spec.len / 2; }
  half(t) { const s = this.s; return (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, s.fine)), s.full) : 1 - s.aft * Math.pow(t, s.tuck || 2)) * s.beam / 2; }
  keel(t) { const s = this.s; return -s.keel + (t < -0.6 ? s.keel * (s.foot === undefined ? 0.8 : s.foot) * Math.pow((-t - 0.6) / 0.4, 2) : 0) + (t > 0.7 ? s.keel * 0.6 * ((t - 0.7) / 0.3) : 0); }
  side(t) { return this.s.side(t); }
  deckAt(t) { for (const [a, b, y] of this.s.decks) if (t >= a && t <= b) return y; return this.s.decks[t < 0 ? 0 : this.s.decks.length - 1][2]; }
  out(x, z) { const t = clamp(z / this.L, -1, 1), a = Math.abs(x) - this.half(t), b = Math.abs(z) - this.L; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
  ring(t0, t1, n = 14) { const a = []; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n); a.push([this.half(t), t * this.L]); } for (let i = n; i >= 0; i--) { const t = lerp(t0, t1, i / n); a.push([-this.half(t), t * this.L]); } return a.filter((q, i) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.02); }
}

/* ---- what is solid of any of them ---- */
const RAIL = 0.8;
export function solidHull(H, b) {
  const { s, L } = H, D = s.decks, low = Math.min(...D.map((d) => d[2])), hold = s.hold, T0 = -0.995;
  const cut = hold ? [[T0, hold.z0 / L], [hold.z1 / L, 1]] : [[T0, 1]];
  if (hold) {
    b.prism(H.ring(T0, 1), -s.keel - 1, hold.y - 0.01); for (const [a, c] of cut) b.prism(H.ring(a, c, 8), hold.y - 0.5, low);
    /* her sides about the hold, and its floor in strips */
    const n = 10, a = hold.z0 / L, c = hold.z1 / L; for (let i = 0; i < n; i++) { const t0 = lerp(a, c, i / n), t1 = lerp(a, c, (i + 1) / n), h = Math.min(H.half(t0), H.half(t1)); for (const e of [-1, 1]) b.box(e * (h - 0.05), (t0 + t1) / 2 * L, 0.2, (t1 - t0) / 2 * L + 0.02, 0, hold.y - 0.5, low); b.floor(0, (t0 + t1) / 2 * L, h, (t1 - t0) / 2 * L + 0.02, 0, hold.y); }
  } else b.prism(H.ring(T0, 1), -s.keel - 1, low);
  for (const [t0, t1, y] of D) if (y > low) b.prism(H.ring(Math.max(T0, t0), t1, 8), low - 0.05, y);
  /* planks in strips as wide as she is there, but for the hatch */
  const N = Math.round(s.len), hz = hold && hold.hatch;
  for (let i = 0; i < N; i++) {
    const t = -0.985 + (i + 0.5) * 1.985 / N, y = H.deckAt(t), z = t * L, dz = 0.9925 / N * L + 0.02, w = Math.max(H.half(clamp(t - 0.035, -1, 1)), H.half(clamp(t + 0.035, -1, 1))) + 0.08;
    if (hz && z + dz > hz[0] && z - dz < hz[1]) { for (const e of [-1, 1]) b.floor(e * (w + hz[2]) / 2, z, (w - hz[2]) / 2, dz, 0, y); for (const [a, c] of [[z - dz, Math.min(z + dz, hz[0])], [Math.max(z - dz, hz[1]), z + dz]]) if (c - a > 0.02) b.floor(0, (a + c) / 2, hz[2] + 0.02, (c - a) / 2, 0, y); } else b.floor(0, z, w, dz, 0, y);
  }
  for (let i = 1; i < D.length; i++) { const t = D[i][0], up = D[i][2] > D[i - 1][2], y = Math.max(D[i][2], D[i - 1][2]); if (D[i][2] !== D[i - 1][2]) b.floor(0, t * L + (up ? 0.3 : -0.3), H.half(t), 0.31, 0, y); }
  /* her rails, thicker outward than they are drawn, and stood on along the top */
  const M = 24; for (let i = 0; i < M; i++) for (const e of [-1, 1]) {
    const t0 = -0.985 + i * 1.98 / M, t1 = t0 + 1.98 / M, a = [e * H.half(t0), t0 * L], c = [e * H.half(t1), t1 * L], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz), nx = e * dz / l, nz = -e * dx / l, yaw = Math.atan2(-dz, dx), y = Math.min(H.side(t0), H.side(t1)), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, dk = Math.min(H.deckAt(t0), H.deckAt(t1));
    const gate = (s.gates || []).some(([sd, z0, z1]) => sd === e && mz > z0 && mz < z1);
    if (!gate && y > dk + 0.1) b.box(mx + nx * RAIL / 2, mz + nz * RAIL / 2, l / 2 + 0.05, RAIL / 2, yaw, s.low ? 0.66 : dk - 0.4, y).soft = true; b.floor(mx, mz, l / 2 + 0.03, 0.14, yaw, (H.side(t0) + H.side(t1)) / 2, true);
  }
  const ds = H.deckAt(1), df = H.deckAt(-1); b.box(0, L + RAIL / 2, H.half(1), RAIL / 2, 0, s.low ? 0.66 : ds, H.side(1)).soft = true; b.floor(0, L, H.half(1), 0.14, 0, H.side(1), true); b.box(0, -L - 0.2, Math.max(0.5, H.half(-0.985)), 0.5, 0, s.low ? 0.66 : df - 0.4, H.side(-0.98)).soft = true;
  for (const m of s.masts) { if (m.folds) continue; b.circle(0, m.z, m.r || 0.3, low - 0.5, m.h).soft = true; if (hold && m.z > hold.z0 && m.z < hold.z1) b.circle(0, m.z, 0.3, hold.y - 0.5, low).soft = true; if (m.top) b.floor(0, m.z, 0.85, 0.85, 0, m.top, true); b.floor(0, m.z, 0.3, 0.3, 0, m.h, true); for (const q of m.yards || []) b.floor(0, m.z - 0.42, q.w, 0.24, 0, q.y + 0.12, true); }
}

/* ---- what is drawn of any of them ---- */
export function drawHull(m, H) {
  const { s, L } = H, fine = m.fine, n = fine ? 30 : 10, V = s.section || [[1, 1], [0.99, 0.8], [1, 0.62], [0.95, 0.47], [0.68, 0.13], [0.05, 0]];
  const pt = (t, j, e, inn = 0) => { const b = Math.max(0, H.half(t) - inn), y = j ? lerp(H.keel(t), s.base ? s.base(t) : H.side(t), V[j][1]) : H.side(t), lean = t < -0.8 ? -(s.rake || 0) * ((-t - 0.8) / 0.2) * V[j][1] : t > 0.85 ? (s.over || 0) * ((t - 0.85) / 0.15) * V[j][1] : 0; return [e * b * V[j][0], y, t * L + lean]; };
  for (let i = 0; i < n; i++) {
    const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n, mid = (a + b) / 2;
    for (const e of [-1, 1]) {
      const O = [e, 0.05, a < -0.8 ? -0.8 : 0];
      for (let j = 0; j < 5; j++) { m.ink(s.ink[j], WD, 0.09); const under = j > 2 ? [e, -0.7, a < -0.8 ? -0.8 : 0] : O; m.q(pt(a, j, e), pt(b, j, e), pt(b, j + 1, e), pt(a, j + 1, e), under, [1, 1, 0.92, 0.92]); }
      if (!fine) continue;
      const y = H.deckAt(mid) - 0.05, A = pt(a, 0, e, 0.1), B = pt(b, 0, e, 0.1); m.ink(s.inside || 0x6a5034, WD, 0.08).q(A, B, [B[0], y, B[2]], [A[0], y, A[2]], [-e, 0, 0], [1, 1, 0.72, 0.72]);
      const p = pt(a, 0, e), q = pt(b, 0, e), u = (v, dx, h) => [v[0] + e * dx, v[1] + h, v[2]]; m.ink(s.cap, WD, 0.05); m.q(u(p, 0.08, 0.06), u(p, -0.18, 0.06), u(q, -0.18, 0.06), u(q, 0.08, 0.06), [0, 1, 0]); m.q(u(p, 0.08, -0.12), u(q, 0.08, -0.12), u(q, 0.08, 0.06), u(p, 0.08, 0.06), [e, 0, 0]); m.q(u(p, -0.18, -0.12), u(q, -0.18, -0.12), u(q, -0.18, 0.06), u(p, -0.18, 0.06), [-e, 0, 0]);
      for (const [j, r, c] of s.lines || [[1, 0.08, s.trim], [2, 0.12, s.cap]]) { const A2 = pt(a, j, e), B2 = pt(b, j, e); m.ink(c, WD, 0.05).spar([A2[0] * 1.012, A2[1], A2[2]], [B2[0] * 1.012, B2[1], B2[2]], r, r, 4); }
    }
  }
  /* her stern, flat, and a blunt bow if she has one */
  for (const [t, e] of [[1, 1], [-1, -1]]) { if (H.half(t) < 0.2) continue; for (let j = 0; j < 5; j++) { m.ink(s.ink[Math.max(j, 1)], WD, 0.08); const a = pt(t, j, -1), b = pt(t, j, 1), c = pt(t, j + 1, 1), d = pt(t, j + 1, -1); m.q(a, b, c, d, [0, 0, e]); } const y = H.deckAt(t) - 0.05, a = pt(t, 0, -1, 0.1), b = pt(t, 0, 1, 0.1); a[2] -= e * 0.12; b[2] -= e * 0.12; if (fine) { m.ink(s.inside || 0x6a5034, WD, 0.08).q(a, b, [b[0], y, b[2]], [a[0], y, a[2]], [0, 0, -e]); m.ink(s.cap, WD, 0.05).box(0, H.side(t), a[2] + e * 0.08, H.half(t) + 0.06, 0.07, 0.13); } }
  /* the decks, laid in planks; the hatch is left open */
  const hz = s.hold && s.hold.hatch, deck = s.deck || 0xa08257;
  for (const [t0, t1, y] of s.decks) {
    const N = fine ? 14 : 4; for (let i = 0; i < N; i++) { const a = lerp(Math.max(t0, -0.995), Math.min(t1, 0.997), i / N), b = lerp(Math.max(t0, -0.995), Math.min(t1, 0.997), (i + 1) / N), A = H.half(a) - 0.04, B = H.half(b) - 0.04; m.ink(deck, WD, 0.08);
      if (fine && hz && b * L > hz[0] && a * L < hz[1]) { for (const e of [-1, 1]) m.q([e * hz[2], y, a * L], [e * A, y, a * L], [e * B, y, b * L], [e * hz[2], y, b * L], [0, 1, 0]); for (const [c, d] of [[a * L, Math.min(b * L, hz[0])], [Math.max(a * L, hz[1]), b * L]]) if (d - c > 0.01) m.q([-hz[2], y, c], [hz[2], y, c], [hz[2], y, d], [-hz[2], y, d], [0, 1, 0]); } else m.q([-A, y, a * L], [A, y, a * L], [B, y, b * L], [-B, y, b * L], [0, 1, 0]); }
    if (fine) { m.ink(s.seam || 0x5e4630, WD, 0.1); const z0 = Math.max(t0, -0.985) * L, z1 = Math.min(t1, 0.99) * L, w = s.beam / 2; for (let x = -w; x <= w; x += 0.36) { let a = null; const put = (c, d) => m.q([x - 0.014, y + 0.006, c], [x + 0.014, y + 0.006, c], [x + 0.014, y + 0.006, d], [x - 0.014, y + 0.006, d], [0, 1, 0]); for (let z = z0; z <= z1 + 0.01; z += 0.6) { const inn = Math.abs(x) < H.half(clamp(z / L, -1, 1)) - 0.12 && !(hz && Math.abs(x) < hz[2] + 0.05 && z > hz[0] - 0.6 && z < hz[1] + 0.6); if (inn && a === null) a = z; if ((!inn || z + 0.6 > z1) && a !== null) { if (z > a + 0.1) put(a, Math.min(z, z1)); a = null; } } } }
  }
  /* the faces between one deck and the next */
  for (let i = 1; i < s.decks.length; i++) { const t = s.decks[i][0], y0 = s.decks[i - 1][2], y1 = s.decks[i][2], w = H.half(t) - 0.06, z = t * L; if (y0 === y1) continue; m.ink(s.face || s.ink[1], WD, 0.06).q([-w, Math.min(y0, y1), z], [w, Math.min(y0, y1), z], [w, Math.max(y0, y1), z], [-w, Math.max(y0, y1), z], [0, 0, y1 > y0 ? -1 : 1], [0.75, 0.75, 1, 1]); if (fine) m.ink(s.trim, WD, 0.05).box(0, Math.max(y0, y1) - 0.09, z + (y1 > y0 ? -0.03 : 0.03), w, 0.07, 0.05); }
}

/* a flight of steps from one deck to another: `x`, half its width, from z0 (at y0) to z1 (at y1) */
export function steps(m, b, x, hx, z0, y0, z1, y1, o = {}) {
  const n = Math.max(3, Math.round(Math.abs(y1 - y0) / 0.24)), dz = (z1 - z0) / n, d = Math.sign(z1 - z0);
  if (m) for (let i = 0; i < n; i++) { const y = lerp(y0, y1, (i + 1) / n), z = z0 + (i + 0.5) * dz; m.ink(o.hex || 0x9a7b50, WD, 0.1).box(x, y - 0.04, z, hx, 0.04, Math.abs(dz) / 2 + 0.04); }
  if (m) for (const e of [-1, 1]) { const X = x + e * (hx + 0.05); m.ink(o.side || 0x4a3826, WD, 0.08).q([X, y0 - 0.1, z0], [X, y1 - 0.12, z1], [X, y1 + 0.12, z1], [X, y0 + 0.14, z0], [e, 0, 0]).q([X, y0 - 0.1, z0], [X, y1 - 0.12, z1], [X, y1 + 0.12, z1], [X, y0 + 0.14, z0], [-e, 0, 0]); if (o.rail !== false) m.spar([X, y0 + 0.95, z0], [X, y1 + 0.95, z1], 0.04).spar([X, y0, z0], [X, y0 + 1, z0], 0.045).spar([X, y1, z1], [X, y1 + 1, z1], 0.045); }
  if (b) { const l = Math.abs(z1 - z0); b.floor(x, (z0 + z1) / 2, hx + 0.04, l / 2 + 0.02, 0, (lx, lz) => { const k = Math.floor(sat((lz * d) / l + 0.5) * n * 0.9999) + 1; return lerp(y0, y1, k / n); }); }
}
/* the shrouds that hold a mast up, with rungs of rope across them, both sides: what one climbs. Returns the lines */
export function shrouds(m, H, mast, o = {}) {
  const L = H.L, X = (e, q, f) => { const z = mast.z + 0.9 + q * 0.75, t = z / L; return [e * lerp(H.half(t) + 0.04, 0.5, f), lerp(H.side(t), mast.top - 0.1, f), lerp(z, mast.z + 0.12, f)]; };
  if (m) { m.ink(0x4a3c28, 0, 0.08); for (const e of [-1, 1]) { for (let q = -1; q <= 2; q++) m.rope(X(e, q, 0), X(e, q, 1), 0.028); const n = Math.round((mast.top - 3) / 0.5); if (m.fine) for (let r = 1; r < n; r++) m.spar(X(e, -1, r / n), X(e, 2, r / n), 0.016, 0.016, 3); m.rope([e * 0.8, mast.top, mast.z], [0, mast.h - 0.4, mast.z], 0.02); if (!m.fine) for (const q of [-1, 2]) m.spar(X(e, q, 0), X(e, q, 1), 0.04, 0.04, 3); } }
  void o; return [-1, 1].map((e) => ({ a: X(e, 0.5, 0), b: X(e, 0.5, 1), face: [-e, 0, 0], off: 0.3, to: [e * 0.5, mast.top, mast.z], from: 'deck', kind: 'rigging', step: 0.5, on: { p: [X(e, 0.5, 0), X(e, 0.5, 1)], out: [e, 0], y0: H.side((mast.z + 1.275) / L), step: (mast.top - 0.1 - H.side((mast.z + 1.275) / L)) / Math.round((mast.top - 3) / 0.5), edge: [e * 0.48, mast.top, mast.z + 0.2], rail: [e * H.half((mast.z + 1.275) / L), H.side((mast.z + 1.275) / L), mast.z + 1.275] } }));
}
/* a mast and what is on it, but for its canvas */
export function drawMast(m, H, k) {
  const low = H.deckAt(k.z / H.L) - 0.2, r = k.r || 0.3, foot = H.s.hold && k.z > H.s.hold.z0 && k.z < H.s.hold.z1 ? H.s.hold.y : low, n = m.fine ? 10 : 5; m.ink(k.hex || 0x6e4c2f, WD, 0.05);
  if (k.top) { m.drum(0, foot, k.z, r, r * 0.7, k.top - foot, n).drum(0, k.top, k.z, r * 0.55, 0.08, k.h - k.top, m.fine ? 8 : 4); m.ink(0x33261b, WD, 0.05).drum(0, k.top - 0.2, k.z, 0.55, 0.92, 0.2, m.fine ? 12 : 6, true, 0.8, true); } else m.drum(0, foot, k.z, r, r * 0.4, k.h - foot, n);
  if (m.fine) m.ink(0x33261b, WD, 0.05).drum(0, k.h - 0.1, k.z, 0.2, 0.24, 0.1, 8, true, 0.8, true);
  for (const q of k.yards || []) m.ink(0x5c3f28, WD, 0.05).spar([-q.w, q.y, k.z - 0.42], [0, q.y, k.z - 0.42], 0.09, 0.14).spar([0, q.y, k.z - 0.42], [q.w, q.y, k.z - 0.42], 0.14, 0.09);
}
/* rungs up her side at z, from the water to the rail, one side or both; the lines one climbs them by */
export function rungs(m, H, z, sides = [-1, 1]) {
  const t = z / H.L, y1 = H.side(t), dk = H.deckAt(t), V = (H.s.section || [[1, 1], [0.99, 0.8], [1, 0.62], [0.95, 0.47], [0.68, 0.13], [0.05, 0]]), at = (y) => { const f = clamp((y - H.keel(t)) / (y1 - H.keel(t)), 0, 1); for (let j = 1; j < V.length; j++) if (f >= V[j][1]) return H.half(t) * lerp(V[j][0], V[j - 1][0], (f - V[j][1]) / (V[j - 1][1] - V[j][1])); return 0; };
  const n = Math.round((y1 + 0.7) / 0.42); return sides.map((e) => {
    if (m) { for (let i = 0; i < n; i++) { const y = -0.7 + i * 0.42; m.ink(0xd6b980, WD, 0.1) /* (pale, on every hull, so that a swimmer finds them: Session 3937) */.box(e * (at(y) + 0.13), y, z, 0.05, 0.035, 0.3); } m.ink(0xd9cba4, 0, 0.1); for (const q of [-0.32, 0.32]) m.rope([e * (at(y1) + 0.14), y1, z + q], [e * (at(-0.8) + 0.15), -0.9, z + q], 0.03); }
    return { a: [e * (at(-0.6) + 0.12), -1.15, z], b: [e * (H.half(t) + 0.12), y1 - 0.2, z], face: [-e, 0, 0], off: 0.34, to: [e * (H.half(t) - 0.75), dk, z], from: 'water', kind: 'aboard', step: 0.42, on: { p: Array.from({ length: n }, (_, i) => { const y = -0.7 + i * 0.42; return [e * (at(y) + 0.16), y + 0.03, z]; }), out: [e, 0], y0: -0.67, step: 0.42, edge: [e * H.half(t), y1, z] } };
  });
}
/* the anchor's chain, from her bow down into the water on one side */
export function chain(m, H, e, z, foot = 2.4) {
  const t = z / H.L, a = [e * (H.half(t) + foot), -1.3, z - 1.5], b = [e * (H.half(t) + 0.06), H.side(t) - 0.35, z], n = Math.round(Math.hypot(...sub(b, a)) / 0.19);
  if (m) { m.ink(0x2f2c2a, 0, 0.1); const deep = a.map((v, k) => v + (a[k] - b[k]) * 0.35); if (m.fine) for (let i = -8; i < n; i++) { const P = (q) => a.map((v, k) => lerp(v, b[k], q / n)), p = P(i), q = P(i + 1.18), w = i & 1 ? [0.055, 0, 0] : [0, 0.03, 0.05]; m.spar(p.map((v, k) => v + w[k]), q.map((v, k) => v + w[k]), 0.024, 0.024, 4).spar(p.map((v, k) => v - w[k]), q.map((v, k) => v - w[k]), 0.024, 0.024, 4); } else m.spar(deep, b, 0.05, 0.05, 3); m.ink(0x33261b, WD).spar([b[0] - e * 0.2, b[1], b[2]], [b[0] + e * 0.1, b[1] - 0.04, b[2]], 0.17, 0.17); }
  return { a, b, face: [-e, 0, 0], off: 0.24, to: [e * Math.max(0, H.half(t) - 0.8), H.deckAt(t), z + 0.4], from: 'water', kind: 'chain', step: 0.38, on: { p: [a, b], out: [e, 0], step: 0.19, wide: [0.035, 0.06], edge: [e * H.half(t), H.side(t), z] } };
}
/* a lantern on a post; `y` its foot */
export function lantern(m, x, y, z, k = 1, post = 0.7) { const n = m.fine ? 8 : 4; m.ink(0x2e2b28, 0, 0.05); if (post) m.drum(x, y, z, 0.05, 0.05, post, 5); m.drum(x, y + post, z, 0.2 * k, 0.24 * k, 0.06, n).drum(x, y + post + 0.46 * k, z, 0.26 * k, 0.05, 0.22 * k, n); m.ink(0xffc766, SURF.window, 0).drum(x, y + post + 0.06, z, 0.17 * k, 0.19 * k, 0.4 * k, n); }
/* a long pennant from a masthead, streaming aft, and a square flag */
export function pennant(m, y, z, len, hex, w = 0.5) { const n = m.fine ? 8 : 3; m.ink(hex, CL, 0.05); for (let i = 0; i < n; i++) { const p = (k) => { const f = k / n; return [Math.sin(f * 7) * 0.35 * f, y - 0.5 * f * len / 6 + Math.sin(f * 5) * 0.12, z + f * len, w * (1 - f * 0.93), f]; }, a = p(i), b = p(i + 1); m.q([a[0], a[1] + a[3], a[2]], [b[0], b[1] + b[3], b[2]], [b[0], b[1] - b[3], b[2]], [a[0], a[1] - a[3], a[2]], [1, 0, 0], [1, 1, 1, 1], [a[4] * 1.5, b[4] * 1.5, b[4] * 1.5, a[4] * 1.5]); } }

/* ---- the stuff they are drawn with: the kit's own, its grain laid in the ship's space and not in the world's ---- */
let stuff = null;
function material() {
  return stuff || (stuff = [shipStuff(false), shipStuff(true, { value: 0 })]);   /* (the player's ship's own two: they were the same shader made twice; Session 3771) */
}
/* A ship made: her deck, her root, her two builds. `draw(m, H, b, far)` lays the hard things in `m` and what is solid in `b`;
   `canvas(m, H)` what is cloth. `near` metres is where the plain build takes over */
export function make(id, H, { draw, canvas, seed = 3726, near = 190, solid = true }) {
  const root = new THREE.Group(), out = { id, H, root, lines: [], near, spec: H.s }; root.name = 'coast:ships:' + id; root.matrixAutoUpdate = false; const [hard, cloth] = material();
  if (solid) { out.deck = new Deck('coast:ships:' + id, 'coast', { out: (x, z) => H.out(x, z), reach: H.L + 8, low: Math.min(...H.s.decks.map((d) => d[2])) }); solidHull(H, out.deck.body); }
  out.builds = [true, false].map((fine) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; if (fine && !solid) return g; const a = new Pen(seed, fine), c = new Pen(seed + 1, fine); drawHull(a, H); for (const k of H.s.masts) if (!k.folds) drawMast(a, H, k); const l = draw(a, H, fine && solid ? out.deck.body : null, out) || []; if (fine) out.lines = l; canvas(c, H); for (const [M, mat, n] of [[a, hard, 'hull'], [c, cloth, 'sails']]) { if (!M.p.length) continue; const q = M.mesh(root.name + ':' + n); q.material = mat; q.castShadow = fine; g.add(q); } root.add(g); return g; });
  out.show = (d) => { const f = d < near && solid; out.builds[0].visible = f; out.builds[1].visible = !f; };
  out.extra = (fn, two = false) => { const M = new Pen(seed + 2, true); fn(M); const q = M.mesh(root.name + ':part'); q.material = two ? cloth : hard; return q; };
  return out;
}
export { smooth };
