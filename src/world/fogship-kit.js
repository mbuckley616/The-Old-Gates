// The hulls of the fog that stays (Session 3817; world/fogships.js says which eleven): a ship from a description, drawn into a `Mesher` and made solid in a
// `Deck`'s own space (world/deck.js). She lies along z with her bow to -z and the water at y = 0. `t` runs from her stem (-1) to her stern (1).
//   A description (`s`): `L` and `B`, how long and how wide; `fore` [a, b], how full her bow is; `aft`, how wide her stern is cut off (0 to 1) or [a, b] for one
// that comes to a point; `decks` [[from t, to t, height]…]; `rail` over them; `curl` [bow, stern, power], how her ends rise; `keel`; `tumble`, how far her
// side leans in; `n` planks to a side, `lap` for ones that overlap; `gaps` [[side, from t, to t]…] in her rail; `hollow` [from t, to t, floor] where her
// deck is gone and her hold is walked in, and `breach` [side, from t, to t, head], the hole in its side; `ink` { hull, dark, wet, band, deck, cap }; `ox`, off the middle.
import { SURF } from './kit.js';
import { line } from './hamlet.js';
import { clamp, lerp, rng } from '../core/util.js';

export const OLD = 0x4b4234, NEW = 0xd0ba86, WEED = 0x2c3420;
/* a round spar from a to b, tapering; and a squared timber */
export function spar(M, a, b, r0, r1 = r0, seg = 7, caps = true) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n = d.map((v) => v / l), q = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [n[1] * q[2] - n[2] * q[1], n[2] * q[0] - n[0] * q[2], n[0] * q[1] - n[1] * q[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul); const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const at = (c, r, i) => { const k = i / seg * Math.PI * 2, x = Math.cos(k) * r, y = Math.sin(k) * r; return [c[0] + u[0] * x + w[0] * y, c[1] + u[1] * x + w[1] * y, c[2] + u[2] * x + w[2] * y]; };
  for (let i = 0; i < seg; i++) { M.quad(at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i)); if (caps) { M.tri(at(b, r1, i), at(b, r1, i + 1), b); M.tri(at(a, r0, i + 1), at(a, r0, i), a); } }
}
export function beam(M, a, b, w, h) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1e-6, u = l < 1e-4 ? [1, 0] : [-dz / l, dx / l], P = (p, s, k) => [p[0] + u[0] * w * s, p[1] + h * k, p[2] + u[1] * w * s], A = [P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1)], B = [P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1)];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.quad(A[i], B[i], B[j], A[j]); } M.quad(A[0], A[1], A[2], A[3]); M.quad(B[3], B[2], B[1], B[0]);
}
/* a splintered end */
export function splinter(M, p, r, h, R) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = h * (0.35 + R() * 0.9), x = p[0] + Math.cos(a) * r * 0.62, z = p[2] + Math.sin(a) * r * 0.62; M.drum(x, p[1] - 0.05, z, r * 0.4, 0, k, 4, false); } }

export function hulk(M, D, s) {
  const L = s.L / 2, W = s.B / 2, ox = s.ox || 0, C = s.ink, R = rng('hulk:' + s.id), b = D.body, E = 0.0015, power = (t, [a, q]) => Math.pow(Math.max(0, 1 - Math.pow(t, a)), q);
  const half = (t) => W * (t < 0 ? power(-t, s.fore) : Array.isArray(s.aft) ? power(t, s.aft) : 1 - (1 - s.aft) * t * t);
  const deckY = (t) => { for (const [, e, y] of s.decks) if (t <= e) return y; return s.decks[s.decks.length - 1][2]; }, low = Math.min(...s.decks.map((d) => d[2]));
  const curl = (t) => (s.curl ? s.curl[t < 0 ? 0 : 1] * Math.pow(Math.abs(t), s.curl[2]) : 0), sheer = (t) => low + s.rail + curl(t), open = (t, e) => (s.gaps || []).some((g) => g[0] === e && t > g[1] && t < g[2]);
  const railY = (t, e) => (open(t, e) ? deckY(t) + 0.03 : deckY(t) + s.rail + curl(t)), keel = (t) => -s.keel + s.keel * 0.95 * Math.pow(Math.abs(t), 5), hol = s.hollow, inHold = (t) => hol && t > hol[0] && t < hol[1], br = s.breach, torn = (t, e) => br && br[0] === e && t > br[1] && t < br[2];
  /* where she is cut: evenly, and at every step of her decks and rails */
  const T = []; for (let i = 0; i <= 24; i++) T.push(-1 + i / 12); for (const d of s.decks) if (d[1] < 1) T.push(d[1] - E, d[1] + E); for (const g of s.gaps || []) T.push(g[1] - E, g[1] + E, g[2] - E, g[2] + E); if (hol) T.push(hol[0] - E, hol[0] + E, hol[1] - E, hol[1] + E); if (br) T.push(br[1] - E, br[1] + E, br[2] - E, br[2] + E); T.sort((p, q) => p - q);
  const n = s.n || 7, tumble = s.tumble || 0, X = (t, y) => { const k = keel(t), v = clamp((y - k) / (sheer(t) - k), 0, 1.6); return half(t) * (v < 0.55 ? 0.12 + 0.88 * Math.pow(v / 0.55, 0.55) : 1 - tumble * Math.pow((v - 0.55) / 0.45, 1.4)); };
  const rake = (t, y) => (t < -0.8 ? -(s.rake || 0) * ((-t - 0.8) / 0.2) * clamp((y + 1) / 4, 0, 1.4) : 0), P = (t, y, e, inn = 0) => [ox + e * Math.max(0, X(t, y) - inn), y, t * L + rake(t, y)];
  const pts = (e, a, q, f) => (e > 0 ? f(a, q) : f(q, a));   /* the two ends of a piece, so that its face looks out on either side */
  for (let i = 1; i < T.length; i++) {
    const a = T[i - 1], c = T[i], m = (a + c) / 2; if (c - a < 1e-5) continue; const step = c - a < 0.006;
    for (const e of [-1, 1]) {
      const topA = railY(step ? a : lerp(a, c, 1e-3), e), topB = railY(step ? c : lerp(a, c, 0.999), e);
      for (let j = 0; j < n; j++) {
        const f = (t, k) => { const lo = keel(t), hi = sheer(t); return k < 2 ? lerp(lo, 0.25, k / 2) : lerp(0.25, hi, (k - 2) / (n - 2)); }, y0 = [f(a, j), f(c, j)], y1 = [f(a, j + 1), f(c, j + 1)], cut = (y, top) => Math.min(y, top);
        if (torn(m, e) && y1[0] > hol[2] - 0.2 && y0[0] < br[3]) continue;
        const wet = j < 2, band = s.band && s.band.includes(j); M.ink(wet ? C.wet : band ? C.band : j % 2 && s.lap ? C.dark : C.hull, SURF.wood, 0.1); const lap = s.lap && !wet ? 0.045 : 0, o = lap ? 0.74 : 0.9;
        pts(e, 0, 1, (p, q) => { const t = [a, c], tp = [topA, topB], g = (k, y, x) => { const v = P(t[k], cut(y, tp[k]), e); v[0] += e * x; return v; }; if (Math.max(cut(y1[p], tp[p]) - cut(y0[p], tp[p]), cut(y1[q], tp[q]) - cut(y0[q], tp[q])) < 0.004) return; M.quad(g(p, y0[p], lap), g(q, y0[q], lap), g(q, y1[q], 0), g(p, y1[p], 0), o, o, 1, 1); });
      }
      /* what stands over her sheer: a castle's side */
      if (topA > sheer(a) + 0.02 || topB > sheer(c) + 0.02) { const N = 3; for (let j = 0; j < N; j++) { M.ink(j === N - 1 ? C.band : C.castle || C.hull, SURF.wood, 0.09); pts(e, 0, 1, (p, q) => { const t = [a, c], tp = [topA, topB], y = (k, u) => lerp(sheer(t[k]), Math.max(tp[k], sheer(t[k])), u / N); M.quad(P(t[p], y(p, j), e), P(t[q], y(q, j), e), P(t[q], y(q, j + 1), e), P(t[p], y(p, j + 1), e), 0.85, 0.85, 1, 1); }); } }
      /* the inside of it, down to the planks or to the hold's floor, and its cap */
      if (step) continue; const under = inHold(m) ? hol[2] : deckY(m), IN = 0.13; M.ink(C.inside || C.dark, SURF.wood, 0.1);
      { const parts = torn(m, e) ? [[br[3], 1]] : inHold(m) ? [[under, 0.5], [0.5, 1]] : [[under, 1]]; for (const [f0, f1] of parts) { const y = (t, tp, f, one) => (one && f === 1 ? tp : f === 0.5 ? lerp(under, tp, 0.5) : f); pts(-e, 0, 1, (p, q) => { const t = [a, c], tp = [topA, topB]; M.quad(P(t[p], y(t[p], tp[p], f0), e, IN), P(t[q], y(t[q], tp[q], f0), e, IN), P(t[q], y(t[q], tp[q], f1, 1), e, IN), P(t[p], y(t[p], tp[p], f1, 1), e, IN), 0.72, 0.72, 1, 1); }); } }
      if (!open(m, e)) { const p = P(a, topA, e, 0.06), q = P(c, topB, e, 0.06); M.ink(C.cap, SURF.wood, 0.08); beam(M, p, q, 0.13, 0.05); }
      if (R() < (s.weed ?? 0.6)) for (let k = 0; k < 3; k++) { const t = lerp(a, c, R()), y = 0.28 + R() * 0.2, w = 0.05 + R() * 0.08, d = 0.3 + R() * 0.7, u = P(t, y, e), v = P(t, y - d, e); M.ink(WEED, SURF.cloth, 0.3); const z = w; M.quad([u[0] + e * 0.05, u[1], u[2] - z], [u[0] + e * 0.05, u[1], u[2] + z], [v[0] + e * 0.09, v[1], v[2] + z * 0.4], [v[0] + e * 0.09, v[1], v[2] - z * 0.4]); }
    }
    /* and her keel, which is seen from under her (Session 3904) */
    { const k = (t, e) => P(t, keel(t), e); M.ink(C.wet, SURF.wood, 0.1); M.quad(k(a, 1), k(c, 1), k(c, -1), k(a, -1), 0.7, 0.7, 0.7, 0.7); }
    /* the deck, plank by plank, or the hold's boards */
    if (step) { const y0 = inHold(a) ? hol[2] : deckY(a), y1 = inHold(c) ? hol[2] : deckY(c); if (Math.abs(y1 - y0) > 0.05) { const w = Math.min(X(m, Math.min(y0, y1)), X(m, Math.max(y0, y1))) - 0.05, h = Math.max(y0, y1), g = Math.min(y0, y1), z = m * L; M.ink(C.castle || C.hull, SURF.wood, 0.08); M.quad([ox - w, g, z], [ox + w, g, z], [ox + w, h, z], [ox - w, h, z], 0.6, 0.6, 0.95, 0.95); } continue; }
    const y = inHold(m) ? hol[2] : deckY(m), wa = Math.max(0, X(a, y) - 0.1), wc = Math.max(0, X(c, y) - 0.1), pw = s.plank || 0.42, K = Math.ceil(Math.max(wa, wc) / pw);
    for (let k = -K; k < K; k++) { const x0 = k * pw, x1 = x0 + pw - 0.022, A0 = clamp(x0, -wa, wa), A1 = clamp(x1, -wa, wa), B0 = clamp(x0, -wc, wc), B1 = clamp(x1, -wc, wc); if (A1 - A0 < 0.01 && B1 - B0 < 0.01) continue; const g = Math.sin(k * 12.9898 + (s.seed || 1)) * 43758.5; M.ink(C.deck, SURF.wood, 0.16); const q = 0.82 + 0.18 * (g - Math.floor(g)); M.quad([ox + B0, y, c * L + rake(c, y)], [ox + B1, y, c * L + rake(c, y)], [ox + A1, y, a * L + rake(a, y)], [ox + A0, y, a * L + rake(a, y)], q, q, q, q); }
    M.ink(0x1d1812, SURF.plain, 0); M.quad([ox - wc, y - 0.03, c * L], [ox + wc, y - 0.03, c * L], [ox + wa, y - 0.03, a * L], [ox - wa, y - 0.03, a * L]);
  }
  /* her frames, that show inside the bulwarks and stand up the walls of an open hold */
  M.ink(C.dark, SURF.wood, 0.12); const every = (s.frame || 1.15) / L; for (let t = -0.9; t < 0.95; t += every) for (const e of [-1, 1]) { if (open(t, e) || torn(t, e)) continue; const u = inHold(t) ? hol[2] : deckY(t), h = railY(t, e), N = inHold(t) ? 3 : 1; for (let k = 0; k < N; k++) { const p = P(t, lerp(u, h, k / N), e, 0.2), q = P(t, lerp(u, h, (k + 1) / N) - 0.03, e, 0.2); beam(M, [p[0], p[1], p[2]], [q[0] + 1e-3, q[1], q[2]], 0.07, 0.001); M.quad([p[0], p[1], p[2] - 0.08], [p[0], p[1], p[2] + 0.08], [q[0], q[1], q[2] + 0.08], [q[0], q[1], q[2] - 0.08]); for (const z of [-0.08, 0.08]) M.quad([p[0], p[1], p[2] + z], [p[0] + e * 0.09, p[1], p[2] + z], [q[0] + e * 0.09, q[1], q[2] + z], [q[0], q[1], q[2] + z]); } }
  /* a stern that is cut off, and a bow that is */
  for (const t of [-1, 1]) { const w = half(t); if (w < 0.3) continue; const N = 5, y = (k) => lerp(-0.6, railY(t, 1), k / N), z = t * L + rake(t, 2) * (t < 0 ? 1 : 0); for (let k = 0; k < N; k++) { M.ink(k === 0 ? C.wet : k === N - 1 ? C.band : C.castle || C.hull, SURF.wood, 0.08); const a = X(t, y(k)), c = X(t, y(k + 1)); if (t > 0) M.quad([ox - a, y(k), z], [ox + a, y(k), z], [ox + c, y(k + 1), z], [ox - c, y(k + 1), z]); else M.quad([ox + a, y(k), z], [ox - a, y(k), z], [ox - c, y(k + 1), z], [ox + c, y(k + 1), z]); } M.ink(C.cap, SURF.wood).box(ox, railY(t, 1), z, w, 0.06, 0.13); }

  /* ---- what is solid of her, as long as she is drawn: a bow that leans out takes her deck and her sides out with it (`Z`) */
  const Z = (t, y) => t * L + rake(t, y);
  const ring = (t0, t1, y) => { const o = [], N = 10; for (let i = 0; i <= N; i++) { const t = lerp(t0, t1, i / N); o.push([ox + half(t), Z(t, y)]); } for (let i = N; i >= 0; i--) { const t = lerp(t0, t1, i / N); o.push([ox - half(t), Z(t, y)]); } return o.filter((q, i) => !i || Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]) > 0.03); };
  const floor = (t0, t1, y) => { const N = Math.max(1, Math.round((Z(t1, y) - Z(t0, y)) / 0.6)); for (let i = 0; i < N; i++) { const a = lerp(t0, t1, i / N), c = lerp(t0, t1, (i + 1) / N); const p = Z(a, y), q = Z(c, y); b.floor(ox, (p + q) / 2, Math.max(X(a, y), X(c, y)) + 0.04, (q - p) / 2 + 0.02, 0, y); } };
  let from = -1; for (const [, e, y] of s.decks) { const cuts = hol ? [[from, Math.min(e, hol[0])], [Math.max(from, hol[1]), e]] : [[from, e]]; for (const [p, q] of cuts) if (q - p > 0.01) { b.prism(ring(Math.max(-0.99, p), q, y), -3, y); floor(Math.max(-0.985, p), q, y); } from = e; }
  if (hol) { b.prism(ring(hol[0], hol[1], hol[2]), -3, hol[2]); floor(hol[0], hol[1], hol[2]); }
  /* (her sides go in again over the water, `tumble`, and her rail is stood on where it is drawn; Session 3874) */
  const thick = 0.7; for (let i = 1; i < T.length; i++) {
    const a = T[i - 1], c = T[i], m = (a + c) / 2; if (c - a < 0.006) continue; for (const e of [-1, 1]) {
      if (open(m, e)) continue; const p = [ox + e * X(a, railY(a + E, e)), Z(a, railY(a + E, e))], q = [ox + e * X(c, railY(c - E, e)), Z(c, railY(c - E, e))], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 0.02) continue; const nx = e * dz / l, nz = -e * dx / l, yaw = Math.atan2(-dz, dx), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, y = Math.min(railY(a + E, e), railY(c - E, e)), u = inHold(m) ? hol[2] : deckY(m);
      const w = b.box(mx + nx * (thick / 2 - 0.1), mz + nz * (thick / 2 - 0.1), l / 2 + 0.04, thick / 2, yaw, torn(m, e) ? br[3] : u - 0.4, y); if (!inHold(m)) w.soft = true; b.floor(mx, mz, l / 2 + 0.03, 0.15, yaw, y, true);
    }
  }
  /* (a bow that is cut off leans out as it is drawn: its rail was stood on where she would have ended if it did not; Session 3874) */
  for (const t of [-1, 1]) if (half(t) > 0.3) { const z = t * L + (t < 0 ? rake(t, 2) : 0); b.box(ox, z + t * 0.25, half(t), 0.3, 0, deckY(t) - 0.4, railY(t, 1)).soft = true; b.floor(ox, z, half(t), 0.15, 0, railY(t, 1), true); }

  /* ---- and what a ship has on her */
  const h = {
    s, half, deckY, railY, L, R, P, ox, C,
    out: (x, z) => { const t = clamp(z / L, -1, 1), a = Math.abs(x - ox) - half(t), c = Math.abs(z) - L; return a > 0 && c > 0 ? Math.hypot(a, c) : Math.max(a, c); },
    /* how far in from that outline her side is, at a height (one climbing it keeps to it: world/fogclimb.js; Session 3904) */
    inset: (z, y) => { const t = clamp(z / L, -0.98, 0.98); return Math.max(0, half(t) - X(t, Math.max(y, keel(t)))); },
    block(x, z, hx, hz, y, up, ink = C.dark, yaw = 0) { M.ink(ink, SURF.wood, 0.1).box(x, y + up / 2, z, hx, up / 2, hz, yaw); b.box(x, z, hx, hz, yaw, y, y + up); b.floor(x, z, hx, hz, yaw, y + up); return h; },
    cask(x, z, y, k = 1, ink = C.hull) { M.ink(ink, SURF.wood).drum(x, y, z, 0.3 * k, 0.37 * k, 0.48 * k, 10, false).drum(x, y + 0.48 * k, z, 0.37 * k, 0.3 * k, 0.47 * k, 10); M.ink(0x2a2724).drum(x, y + 0.2 * k, z, 0.355 * k, 0.365 * k, 0.05, 10, false).drum(x, y + 0.72 * k, z, 0.36 * k, 0.35 * k, 0.05, 10, false); b.circle(x, z, 0.36 * k, y, y + 0.95 * k); b.floor(x, z, 0.24 * k, 0.24 * k, 0, y + 0.95 * k); return h; },
    coil(x, z, y, r = 0.34, n_ = 4, ink = OLD) { M.ink(ink, SURF.cloth, 0.14); for (let i = 0; i < n_; i++) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, c = (k + 1) / 10 * 6.283, q = r - (i % 2) * 0.05; spar(M, [x + Math.cos(a) * q, y + 0.05 + i * 0.075, z + Math.sin(a) * q], [x + Math.cos(c) * q, y + 0.05 + i * 0.075, z + Math.sin(c) * q], 0.042, 0.042, 4, false); } return h; },
    /* steps between two decks: drawn as steps, walked as a slope. From z0 (the low end) to z1 */
    steps: [], stairs(x, hx, z0, z1, y0, y1) { this.steps.push([x, z0, z1, y0, y1]); const N = Math.max(3, Math.round((y1 - y0) / 0.27)), d = (z1 - z0) / N; for (let i = 0; i < N; i++) { const y = lerp(y0, y1, (i + 1) / N), z = z0 + d * (i + 0.5); M.ink(C.deck, SURF.wood, 0.14).box(x, y - 0.03, z, hx, 0.035, Math.abs(d) / 2 + 0.03); } M.ink(C.dark, SURF.wood); for (const e of [-1, 1]) beam(M, [x + e * hx, y0 + 0.05, z0], [x + e * hx, y1 - 0.02, z1], 0.04, 0.09); const l = Math.abs(z1 - z0) / 2, g = Math.sign(z1 - z0); b.floor(x, (z0 + z1) / 2, hx, l + 0.1, 0, (lx, lz) => lerp(y0, y1, clamp((lz * g + l) / (2 * l - 0.12), 0, 1))); return h; },
    /* a mast: whole, or broken off at its top */
    mast(x, z, y, top, r = 0.28, broken = false) { M.ink(C.mast || C.hull, SURF.wood).drum(x, y, z, r, r * (broken ? 0.85 : 0.4), top - y, 9); M.ink(C.dark, SURF.wood).drum(x, y, z, r * 1.5, r * 1.3, 0.16, 9); if (broken) { M.ink(0x8c7a5c, SURF.wood); splinter(M, [x, top, z], r * 0.85, 1.1, R); } b.circle(x, z, r + 0.04, y - 0.5, top).soft = true; return h; },
    shrouds(x, z, top, y, spread = 0.9, rungs = true) { const t = z / L; M.ink(OLD, SURF.cloth, 0); for (const e of [-1, 1]) { const at = (q, f) => { const zz = z + 0.5 + q * spread, tt = clamp(zz / L, -0.98, 0.98); return [lerp(ox + e * (half(tt) - 0.02), x, f), lerp(railY(tt, e) + 0.05, top, f), lerp(zz, z, f)]; }; void t; void y; for (let q = -1; q <= 1; q++) { if (R() < 0.22) continue; line(M, at(q, 0), at(q, 1), 0.02); } if (rungs) for (let k = 1; k < 9; k++) if (R() < 0.75) line(M, at(-1, k / 11), at(1, k / 11), 0.012); } return h; },
    /* what is left of a sail: strips from a spar (a to b), each torn off at its own length */
    rags(a, c, drop, ink, keep = 0.8, sag = 0.25) { const N = Math.max(5, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 0.55)); let was = R(); for (let i = 0; i < N; i++) { const now = R(), k = i / N, q = (i + 1) / N; if (now > keep) { was = now; continue; } M.ink(ink, SURF.cloth, 0.18); const at = (f, d) => [lerp(a[0], c[0], f) + d * sag * 0.3, lerp(a[1], c[1], f) - d, lerp(a[2], c[2], f) + d * sag * Math.sin(f * 9)], d0 = drop * (0.25 + 0.75 * was), d1 = drop * (0.25 + 0.75 * now); M.quad(at(k, d0 * 0.55), at(q, d1 * 0.55), at(q, 0), at(k, 0)); M.tri(at(k, d0 * 0.55), at(lerp(k, q, 0.3 + 0.4 * now), Math.max(d0, d1)), at(q, d1 * 0.55), 0.8, 0.75, 0.8); was = now; } return h; },
    /* a boarding net down her side: the way up out of the water (`nets`, world/fogbank.js) */
    net(e, t, wide = 0.8, ink = OLD) { const z = t * L, top = railY(t, e) + 0.06, foot = -0.7, N = Math.round((top - foot) / 0.42), at = (u, y) => { const q = P(clamp((z + u) / L, -0.99, 0.99), y, e); return [q[0] + e * 0.09, y, z + u]; }; M.ink(ink, SURF.cloth, 0.1); for (let i = 0; i <= 4; i++) { const u = lerp(-wide, wide, i / 4); let p = at(u, top); for (let k = 1; k <= N; k++) { const q = at(u, lerp(top, foot, k / N)); line(M, p, q, 0.022); p = q; } } for (let k = 0; k <= N; k++) { const y = lerp(top, foot, k / N); line(M, at(-wide, y), at(wide, y - 0.03), 0.02); } line(M, [at(0, top)[0] - e * 0.5, top - 0.02, z - wide], at(-wide, top), 0.03); line(M, [at(0, top)[0] - e * 0.5, top - 0.02, z + wide], at(wide, top), 0.03); return h; },
    /* a lantern on a post, dark until it is lit. The flame's place is answered */
    lamp(x, z, y, up = 1.75, arm = 0.3) { M.ink(C.dark, SURF.wood).box(x, y + up / 2 + 0.2, z, 0.055, up / 2 + 0.2, 0.055); b.circle(x, z, 0.1, y, y + up).soft = true; const X_ = x + arm, Y = y + up; if (arm) beam(M, [x, y + up + 0.38, z], [X_, y + up + 0.38, z], 0.03, 0.03); lantern(M, X_, Y, z); return [X_, Y + 0.02, z]; },
  };
  return h;
}
/* the case of a lantern: four thin posts, a foot and a cap, so that the light in it is seen */
export function lantern(M, x, y, z, k = 1) { M.ink(0x2b2824, SURF.plain, 0.05).drum(x, y - 0.17 * k, z, 0.13 * k, 0.13 * k, 0.04 * k, 8, true, 0.8, true).drum(x, y + 0.15 * k, z, 0.15 * k, 0.03, 0.12 * k, 8, true, 0.8, true); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; M.box(x + Math.cos(a) * 0.11 * k, y, z + Math.sin(a) * 0.11 * k, 0.012, 0.16 * k, 0.012); } M.ink(0x59564c, SURF.plain, 0).drum(x, y - 0.13 * k, z, 0.03, 0.02, 0.12 * k, 5); }
