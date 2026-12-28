/* global THREE */
/* Water's great gate, drawn for a choice (Session 3712): the gate itself, after the key frame (OG-037). Rings of pale stone one
   inside the next, each set further back than the one within it, going down out of sight at both ends; before them a spine of two
   tall slabs, uneven, with a dark slit between; the round sign over the slit; the writing up every edge and round every ring.
   One maker for both drafts, by its numbers: out in the lake (A), or at the bottom of the hall (B) */
import { drain } from '../core/util.js';
import { Stone, Script, gateStone } from './ironhaven-greatgate-stone.js';

const PI = Math.PI;
const PALE = [0xc2bead, 0xbab6a6, 0xb2af9f, 0xaba899, 0xa5a294], DARK = 0x23282a;
/* `F`: the frame, its zero the middle of the slit's foot. `o`: rings [r0, r1, d, deep, from, to, gone], in metres and radians */
export const greatGate = (F, o) => drain(greatGateSteps(F, o));
export function* greatGateSteps(F, o) {
  const leaves = o.part === undefined ? null : [0, 1].map((e) => ({ S: new Stone((o.seed || 3712) + 1 + e, o.lit || 1), W: new Script() }));   /* `part`: the spine is two leaves of their own from its foot to its heads, [toward −u, toward +u], and the round sign on it is in two halves with them (Session 3833) */
  const S = new Stone(o.seed || 3712, o.lit || 1), W = new Script(), X = W, solid = [], cy = o.cy, z = o.z || 1, G = o.glyph || 0.5, P = o.power || 1;
  /* the rings */
  for (const [i, [r0, r1, d0, deep, a0, a1, gone]] of o.rings.entries()) { yield;
    const mid = (r0 + r1) / 2, th = r1 - r0, c = th * 0.15, k0 = P * (o.fade ? o.fade[i] : 1), e = Math.min(0.5, th * 0.09), at = (s, r, d) => { const a = PI - s / mid; return F(Math.cos(a) * r, cy + Math.sin(a) * r, d); };
    const prof = [[r0, d0 + deep, 0.5], [r0, d0 + e, 0.62], [r0 + e, d0], [mid - c, d0], [mid - c + 0.12, d0 + 0.45, 0.7], [mid + c - 0.12, d0 + 0.45, 0.72], [mid + c, d0, 0.7], [r1 - e, d0], [r1, d0 + e, 1.04], [r1, d0 + deep, 0.9], [r0, d0 + deep, 0.5]];   /* round to its own back: it is stone from every side */
    S.ink(PALE[i % 5]);
    const out = (s) => gone && gone.some(([g0, g1]) => s / mid > g0 && s / mid < g1);
    S.sweep(at, a0 * mid, a1 * mid, 3.6 * z, prof, { jit: 0.34 * z, fine: 2, skip: out, each(k, s0, s1, jr, jd) {
      const on = (r, d) => (s, w) => at(s, (typeof r === 'function' ? r(w) : r) + jr, d + jd), op = { step: 1.7 * z, from: i * 311 };
      W.lane = i * 9; W.strip(on((w) => mid + w * (c - 0.3 * z), d0 + 0.42), s0, s1, c - 0.3 * z, G, k0, op);
      { const r = r0 + e + 0.45 * z; W.strip(on((w) => r + w * 0.07 * z, d0 - 0.03), s0, s1, 0.07 * z, 0, k0 * 0.85, op); }
      const a = PI - (s0 + s1) / 2 / mid, hl = (s1 - s0) / 2; if (Math.sin(a) > -0.6) solid.push([Math.cos(a) * mid, cy + Math.sin(a) * mid, d0 + deep / 2, Math.abs(Math.cos(a)) * th / 2 + Math.abs(Math.sin(a)) * hl, Math.abs(Math.sin(a)) * th / 2 + Math.abs(Math.cos(a)) * hl, deep / 2]);
    } });
    /* what lies between this ring and the next, set back in the dark */
    const nx = o.rings[i + 1]; if (nx) { S.ink(0x3a403f, 2); const g0 = r1 - 0.6, g1 = nx[0] + 0.6, dd = Math.min(d0 + deep, nx[2] + nx[3]) - 0.6; S.sweep(at, a0 * mid, a1 * mid, 6 * z, [[g0, dd + 1], [g0, dd], [g1, dd], [g1, dd + 1]], { jit: 0 }); }
  }
  /* the spine: a pair of tall slabs and a lower pair outside them, their heads broken off aslant */
  for (const [i, [u0, u1, d0, deep, y0, y1, side]] of o.slabs.entries()) { yield;
    const w = u1 - u0, H = y1 - y0, lean = 0.1, at = (s, r, d) => { const k = 1 - lean * s / H, top = s > H - 0.01 ? (r - 0.5) * w * 0.55 * (i % 2 ? -1 : 1) : 0; return F(side * (u0 + r * w * k), y0 + s + top, d + (d > d0 + 1 ? 0 : s * 0.018)); };
    const e = 0.09, c = o.wide ? 0.18 : 0.16, runs = leaves ? [[leaves[side > 0 ? 1 : 0].S, leaves[side > 0 ? 1 : 0].W, 0, H]] : [[S, W, 0, H]];
    for (const [S, W, h0, h1] of runs) { S.ink(PALE[i > 1 ? 1 : 0]);
    S.sweep(at, h0, h1, 4.6 * z, [[0, d0 + deep, 0.45], [0, d0 + 0.5, 0.6], [e, d0], [0.5 - c, d0], [0.5 - c + 0.02, d0 + 0.4, 0.7], [0.5 + c - 0.02, d0 + 0.4, 0.72], [0.5 + c, d0, 0.7], [1 - e, d0], [1, d0 + 0.5, 0.95], [1, d0 + deep, 0.85], [0, d0 + deep, 0.6]], { jit: 0.02, fine: 1, each(k, s0, s1, jr, jd) {
      const on = (r, h, d) => (s, q) => at(Math.min(s, H - 0.02), r + q * h / w + jr, d + jd), op = { step: 2.4 * z, from: 900 + i * 77 }; W.lane = 50 + i * 9;
      W.strip(on(0.5, (c - 0.03) * w, d0 + 0.37), s0, s1, (c - 0.03) * w, G, P, op);
      for (const r of [e + 0.4 * z / w]) W.strip(on(r, 0.08 * z, d0 - 0.03), s0, s1, 0.08 * z, 0, P, op);
    } });
    /* and on its outer side, which is what one sees who comes from there */
    W.lane3((s, q) => at(Math.min(s, H - 1.5), 1 + 0.05 / w + 0.012, d0 + deep * 0.36 + q * 0.7 * z), Math.max(2, h0), Math.min(H - 1.6, h1), 0.7 * z, G, P * (o.side || 0.7), { step: 5 }); }
    const m = (u0 + u1) / 2 * side; solid.push([m, y0 + H / 2, d0 + deep / 2, w / 2, H / 2, deep / 2]);
  }
  /* within the slit: its two sides carry the writing in, and it goes into the dark */
  yield; const L = o.slit; S.ink(DARK, 2).block(F, -(L.back || L.hw + 0.4), L.back || L.hw + 0.4, L.y0 - 1, o.slabs[1][5] - 6, L.deep, L.deep + 1);
  if (!L.shut) for (const s of [-1, 1]) for (const [W, a0, a1] of [[leaves ? leaves[s > 0 ? 1 : 0].W : X, L.y0 + 0.4, leaves ? o.slabs[1][5] - 3 : L.y1]]) { W.lane3((y, w) => F(s * (L.hw - 0.05), y, L.deep * 0.33 + w * 0.8 * z), a0, a1, 0.8 * z, G * 0.8, P * 1.2, { step: 3 }); W.strip((y, w) => F(s * (L.hw - 0.05), y, L.deep * 0.72 + w * 0.12), a0, a1, 0.12, 0, P * 0.9, { step: 3 }); }
  /* the stone over the slit, and the round sign on it */
  { const g = o.sign, hw = L.hw + 0.9 * z, f = 0.35 * z, halves = leaves ? [[leaves[1].S, leaves[1].W, 1], [leaves[0].S, leaves[0].W, -1]] : [[S, W, 0]];
    for (const [S, W, e] of halves) { const from = e ? -e * PI / 2 : 0, turn = e ? PI : PI * 2, a0 = e < 0 ? PI / 2 : from;   /* `e`: which half, or 0 for the whole of it */
      S.ink(PALE[0]).block(F, e > 0 ? 0 : -hw, e < 0 ? 0 : hw, e ? g.y : L.y1, g.y + g.r * 1.9, 0.9 * z, 4 * z);
      const ring = (r, h, size, str) => W.strip((s, w) => { const a = a0 + s / r; return F(Math.cos(a) * (r + w * h), g.y + Math.sin(a) * (r + w * h), -f); }, 0, turn * r, h, size, str, { step: 0.7 * z });
      /* a round boss of stone that stands before both slabs, for it to be cut in */
      S.ink(PALE[2]); const N = 28, B = (a, r, d) => F(Math.cos(a) * r, g.y + Math.sin(a) * r, d); for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, R = g.r * 1.12; if (e && Math.cos((a + b) / 2) * e < 0) continue; S.tri(B(a, R, -0.28 * z), B(b, R, -0.28 * z), F(0, g.y, -0.28 * z), [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R, Math.sin(b) * R], [0, 0], 0.95); S.quad(B(a, R, -0.28 * z), B(b, R, -0.28 * z), B(b, R, 1), B(a, R, 1), [a * R, 0], [b * R, 0], [b * R, 1.3], [a * R, 1.3], 0.7); S.tri(B(a, R, 1), B(b, R, 1), F(0, g.y, 1), [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R, Math.sin(b) * R], [0, 0], 0.6); }
      if (e) { const R = g.r * 1.12; S.quad(F(0, g.y - R, -0.28 * z), F(0, g.y + R, -0.28 * z), F(0, g.y + R, 1), F(0, g.y - R, 1), [-R, 0], [R, 0], [R, 1.2], [-R, 1.2], 0.8); }
      ring(g.r * 0.98, 0.13 * z, 0, P * 1.5); ring(g.r * 0.74, g.r * 0.13, G * 0.7, P * 1.3); ring(g.r * 0.5, 0.1 * z, 0, P * 1.5); ring(g.r * 0.2, 0.09 * z, 0, P * 1.6);
      const bar = (u0, y0, u1, y1, h, str = 1.5) => { const l = Math.hypot(u1 - u0, y1 - y0), nx = -(y1 - y0) / l, ny = (u1 - u0) / l; W.strip((s, w) => F(u0 + (u1 - u0) * s / l + nx * w * h, y0 + (y1 - y0) * s / l + ny * w * h, -f), 0, l, h, 0, P * str); };
      for (const [c, s] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!e || c * e >= 0) { const o = c ? 0 : e * 0.05 * z; bar(c * g.r * 0.2 + o, g.y + s * g.r * 0.2, c * g.r * 1.12 + o, g.y + s * g.r * 1.12, e && !c ? 0.05 * z : 0.1 * z); }
      /* water's own mark over it: three waves, one over the other, where the wind's gate has its arrow */
      for (let k = 0; k < 3; k++) { const y = g.y + g.r * (1.36 + k * 0.24), w = hw * 0.8; W.strip((s, q) => F(-w + s, y + Math.sin(s / w * PI) * g.r * 0.09 + q * 0.1 * z, 0.9 * z - 0.05), e > 0 ? w : 0, e < 0 ? w : w * 2, 0.1 * z, 0, P * 1.4, { step: 0.3 * z }); }
    }
    if (L.shaft) W.lane3((y, w) => F(w * L.hw * 0.45, y, L.deep - 0.1), g.y + g.r * 2, o.slabs[1][5] - 7, L.hw * 0.45, G * 0.8, P * 1.1);
  }
  return { S, W, solid, leaves };
}
/* an upright band of a ring, made solid: in columns, each in as many lengths as the stone has there (a break in it is a break),
   and a floor along whatever of it faces up. `out(a)`: is it broken away at an angle from the right. `low`: where its foot is */
export const band = (...a) => drain(bandSteps(...a));
export function* bandSteps(zone, F, cy, low, r0, r1, d0, deep, out, floor = true) {
  const n = Math.ceil(r1 * 2 / 1.1), w = r1 * 2 / n, q = 0.4;
  const spans = (u) => { const L = []; let a = null; if (Math.abs(u) >= r1) return L; for (let y = low; ; y += q) { const r = Math.hypot(u, y - cy), on = r > r0 && r < r1 && !(out && out(Math.atan2(y - cy, u))); if (on && a === null) a = y; if (!on && a !== null) { L.push([a - q / 2, y - q / 2]); a = null; } if (y > cy + r1) break; } return L; };
  for (let k = 0; k < n; k++) { if (!(k & 15)) yield; const u = -r1 + (k + 0.5) * w, p = F(u, 0, d0 + deep / 2); for (const [a, b] of spans(u)) if (b - a > 0.6) zone.box(p[0], p[2], w / 2, deep / 2, F.yaw, a <= low ? -1e9 : a, b - 0.5); }
  if (!floor) return;
  const N = Math.ceil(r1 * 2 / 0.3), T = [new Float32Array(N + 1).fill(-1e9), new Float32Array(N + 1).fill(-1e9)]; for (let i = 0; i <= N; i++) { if (!(i & 31)) yield; const u = -r1 + i * 2 * r1 / N, L = spans(u).reverse(); L.slice(0, 2).forEach(([, b], k) => { const y = cy + Math.sqrt(Math.max(0, r1 * r1 - u * u)); T[k][i] = k === 0 && b > y - 0.6 ? y : b; }); }
  const p = F(0, 0, d0 + deep / 2); for (const t of T) if (t.some((y) => y > low + 2)) { const f = zone.floor(p[0], p[2], r1, deep / 2, F.yaw, (u) => { const g = (u + r1) / (2 * r1) * N, i = Math.max(0, Math.min(N - 1, Math.floor(g))), a = t[i], b = t[i + 1]; return Math.abs(a - b) > 3 ? (g - i < 0.5 ? a : b) : a + (b - a) * (g - i); }); f.in = (u) => t[Math.max(0, Math.min(N, Math.round((u + r1) / (2 * r1) * N)))] > low; }
}
export { gateStone, Stone, Script };
