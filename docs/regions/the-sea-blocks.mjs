/* The sea on paper: a ship, and two of the things to sail to, as models for a picture (Session 3689; backlog stage 7). NOT
   THE GAME: nothing in src/ reads this. `the-sea-draw.mjs` puts them in the game's renderer. A ship lies along z in her own
   frame, her bow to -z as the hamlet's boats' are, the water at y = 0. */
import { lerp, sat, fbm } from '../../src/core/util.js';
const P = Math.PI, C = { oak: 0x6e4c2f, oak2: 0x5c3f28, dark: 0x33261b, tar: 0x231c16, deck: 0xa88a5e, sail: 0xe6dabd, rope: 0x4a3c28, gilt: 0xe0a83a, red: 0x8c2a1c, glass: 0xffc766, rock: 0x8d8674, white: 0xece4d0 };
export const SHIP = { len: 28, beam: 7.6, deck: 2.1, quarter: 4.3, fore: 3.1, masts: [[-7.2, 18], [1.2, 22]], helm: [0, 4.3, 8.6] };

/* a thin line between two points: two strips crossed */
function line(m, a, b, w) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; let u = [d[2] / l, 0, -d[0] / l]; const ul = Math.hypot(...u); u = ul < 0.05 ? [1, 0, 0] : u.map((v) => v / ul); const v = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l]; for (const k of [u, v]) m.quad([a[0] - k[0] * w, a[1] - k[1] * w, a[2] - k[2] * w], [a[0] + k[0] * w, a[1] + k[1] * w, a[2] + k[2] * w], [b[0] + k[0] * w, b[1] + k[1] * w, b[2] + k[2] * w], [b[0] - k[0] * w, b[1] - k[1] * w, b[2] - k[2] * w]); }
/* t runs from the stem (-1) to the stern (1): half her width at the deck, and where her planks meet the rail */
export const half = (t) => (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, 2.6)), 0.72) : 1 - 0.3 * t * t) * SHIP.beam / 2;
export const rail = (t) => 3.1 + (t < 0 ? 1.7 * Math.pow(-t, 3) : 0) + (t > 0.36 ? 2.1 * sat((t - 0.36) / 0.03) : 0) + 0.7 * t * t + (t < -0.62 ? 0.7 * sat((-0.62 - t) / 0.03) : 0);
export const keel = (t) => -1.9 + (t < -0.6 ? 1.5 * Math.pow((-t - 0.6) / 0.4, 2) : 0) + (t > 0.7 ? 1.2 * ((t - 0.7) / 0.3) : 0);

/* opts: sails 0 (bare poles) to 1; `band` her painted strake; `open` leaves the near side off, for the drawing of her inside */
export function ship(m, x, z, yaw, { sails = 1, band = 0x7a2e22, bank = 0.35, open = false, k = 1, torn = false } = {}) {
  m.at(x, 0, z, yaw); if (k !== 1) m.m.scale(new globalThis.THREE.Vector3(k, k, k));
  const L = SHIP.len / 2, n = 28, V = [[1, 1], [0.985, 0.78], [1.0, 0.6], [0.93, 0.34], [0.68, 0.12], [0.05, 0]], ink = [band, C.oak, C.oak2, C.oak, C.tar];
  const pt = (t, j, s) => { const b = half(t), r = rail(t), q = keel(t), y = lerp(q, r, V[j][1]), rake = t < -0.85 ? -1.1 * ((-t - 0.85) / 0.15) * V[j][1] : 0; return [s * b * V[j][0], y, t * L + rake]; };
  for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n; for (const s of open ? [-1] : [-1, 1]) for (let j = 0; j < 5; j++) { m.ink(ink[j], 4, 0.09); const A = pt(a, j, s), B = pt(b, j, s), D = pt(b, j + 1, s), E = pt(a, j + 1, s); if (s > 0) m.quad(B, A, E, D); else m.quad(A, B, D, E); } }
  /* the wales and the rail's cap */
  for (const s of open ? [-1] : [-1, 1]) for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n; for (const [j, w, c] of [[0, 0.13, C.dark], [1, 0.1, C.gilt], [2, 0.12, C.dark]]) { const A = pt(a, j, s), B = pt(b, j, s); m.ink(c, 4, 0.05); line(m, [A[0] * 1.012, A[1], A[2]], [B[0] * 1.012, B[1], B[2]], w); } }
  /* the stern: a flat with three windows, a carved rail, a lantern */
  { const zt = L + 0.02, w = half(1), y1 = rail(1), y0 = -1.2; m.ink(C.oak2, 4).quad([-w * 0.9, y0, zt], [w * 0.9, y0, zt], [w, y1, zt], [-w, y1, zt]); m.ink(C.gilt, 13).box(0, y1 - 0.15, zt + 0.06, w, 0.13, 0.1); m.box(0, 2.35, zt + 0.06, w * 0.93, 0.1, 0.08); for (const q of [-1, 0, 1]) { m.ink(C.white, 1).box(q * 1.45, 3.3, zt + 0.05, 0.58, 0.72, 0.06); m.ink(sails ? C.glass : 0x2b3440, sails ? 5 : 0, 0.05).box(q * 1.45, 3.3, zt + 0.12, 0.46, 0.6, 0.04); } m.ink(C.dark, 4).drum(0, y1, zt - 0.2, 0.06, 0.05, 1.2, 5); m.ink(C.gilt, 13).drum(0, y1 + 1.1, zt - 0.2, 0.2, 0.26, 0.5, 6); m.ink(C.oak2, 4).box(0, -0.4, zt + 0.35, 0.1, 1.5, 0.4); }
  /* decks: the waist, the quarterdeck over the cabin, the forecastle */
  const deck = (t0, t1, y, f = 0.96) => { m.ink(C.deck, 4, 0.05); const N = 10; for (let i = 0; i < N; i++) { const a = lerp(t0, t1, i / N), b = lerp(t0, t1, (i + 1) / N), A = half(a) * f, B = half(b) * f, o = open ? 0.02 : 1; m.quad([-B, y, b * L], [B * o, y, b * L], [A * o, y, a * L], [-A, y, a * L]); } };
  deck(-0.95, 1, SHIP.deck); deck(0.38, 1, SHIP.quarter); deck(-0.95, -0.64, SHIP.fore);
  { const w = half(0.38) * 0.95, z = 0.38 * L; m.ink(C.oak, 4).quad([-w, SHIP.deck, z], [-0.55, SHIP.deck, z], [-0.55, SHIP.quarter, z], [-w, SHIP.quarter, z]); if (!open) { m.quad([0.55, SHIP.deck, z], [w, SHIP.deck, z], [w, SHIP.quarter, z], [0.55, SHIP.quarter, z]); m.ink(C.dark, 4).box(0, 3.1, z + 0.05, 0.55, 1.0, 0.05); for (let i = 0; i < 7; i++) m.ink(C.oak2, 4).box(-w + 0.75, SHIP.deck + 0.15 + i * 0.31, z - 1.7 + i * 0.27, 0.5, 0.05, 0.16); } m.ink(C.dark, 4); if (!open) for (let i = -4; i <= 4; i++) m.box(i * w / 4.4, SHIP.quarter + 0.45, z + 0.1, 0.05, 0.45, 0.05); m.box(open ? -w / 2 : 0, SHIP.quarter + 0.92, z + 0.1, open ? w / 2 : w, 0.05, 0.07); }
  { const w = half(-0.64) * 0.95, z = -0.64 * L; m.ink(C.oak, 4).quad([open ? 0 : w, SHIP.deck, z], [-w, SHIP.deck, z], [-w, SHIP.fore, z], [open ? 0 : w, SHIP.fore, z]); }
  /* the hatch, the wheel, a small boat, casks */
  if (!open) { m.ink(C.dark, 4).box(0, SHIP.deck + 0.2, -2.6, 1.0, 0.2, 1.2); m.ink(C.oak2, 4).box(0, SHIP.deck + 0.42, -2.6, 0.9, 0.03, 1.1); for (const [bx, bz] of [[2.3, 3.6], [2.6, 2.6], [-2.4, -4.8]]) m.ink(C.oak, 4).drum(bx, SHIP.deck, bz, 0.34, 0.34, 0.9, 9); m.ink(C.oak2, 4).box(-1.9, SHIP.deck + 0.45, -1.6, 0.75, 0.3, 2.0, 0.05); }
  { const [hx, hy, hz] = SHIP.helm; m.ink(C.dark, 4).box(hx, hy + 0.45, hz, 0.1, 0.45, 0.12); m.ink(C.oak2, 4); for (let i = 0; i < 8; i++) { const a = (i / 8) * P * 2, b = ((i + 1) / 8) * P * 2, p = (q, r) => [hx + Math.cos(q) * r, hy + 1.0 + Math.sin(q) * r, hz + 0.18]; line(m, p(a, 0.58), p(b, 0.58), 0.05); line(m, p(a, 0.08), p(a, 0.78), 0.03); } }
  /* masts, yards, sails, stays */
  const bow = [0, rail(-1) + 2.0, -L - 5.2]; m.ink(C.oak2, 4); line(m, [0, rail(-0.95) - 0.4, -L + 0.8], bow, 0.16);
  SHIP.masts.forEach(([mz, h], i) => {
    m.ink(C.oak, 4).drum(0, SHIP.deck, mz, 0.3, 0.16, h, 8); m.ink(C.dark, 4).drum(0, h * 0.67 + 2, mz, 0.75, 0.85, 0.22, 10);
    const yards = [[0.36 * h + (i ? 3.4 : 2.6), 5.7, 0], [0.7 * h + 2.2, 4.4, 1], [0.93 * h + 1.6, 3.0, 2]].map(([y, w]) => [i ? y : y * 0.98, i ? w : w * 0.86]); const c = Math.cos(bank), s = Math.sin(bank);
    yards.forEach(([y, w], q) => { m.ink(C.oak2, 4); line(m, [-w * c, y, mz - 0.35 - w * s], [w * c, y, mz - 0.35 + w * s], 0.11); });
    if (sails > 0) for (let q = 0; q < 3; q++) { if (torn && (i ? q === 2 : q !== 1)) continue; const [y1, w1] = yards[q], y0 = q ? yards[q - 1][0] + 0.25 : SHIP.deck + 2.7, w0 = q ? yards[q - 1][1] * 0.95 : w1 * 1.02, N = 6, belly = (q === 2 ? 0.9 : 1.7) * sails, pp = (u, v) => { const w = lerp(w0, w1, v) * (u * 2 - 1) * 0.97, y = lerp(y0, y1 - 0.1, v), b = belly * Math.sin(u * P) * Math.sin(Math.pow(v, 0.8) * P * 0.92 + 0.12); return [w * c + b * s, y, mz - 0.45 + w * s - b * c]; };
      m.ink(C.sail, 6, 0.02); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (!torn || (a * 7 + b * 5 + i * 3 + q) % 11 > 2 - b * 0.4) m.quad(pp((a + 1) / N, b / N), pp(a / N, b / N), pp(a / N, (b + 1) / N), pp((a + 1) / N, (b + 1) / N)); }
    m.ink(C.rope, 0); for (const sd of open ? [-1] : [-1, 1]) for (let r = -1; r <= 2; r++) { const t = (mz + 1 + r * 0.8) / L; line(m, [sd * half(t) * 1.01, rail(t) - 0.2, mz + 1 + r * 0.8], [0, h * 0.67 + 2, mz], 0.028); }
    for (let r = 1; r < 9; r++) for (const sd of open ? [-1] : [-1, 1]) { const f = r / 11, X = (q) => { const t = (mz + 1 + q * 0.8) / L; return [sd * lerp(half(t), 0, f), lerp(rail(t) - 0.2, h * 0.67 + 2, f), lerp(mz + 1 + q * 0.8, mz, f)]; }; line(m, X(-1), X(2), 0.018); }
    line(m, [0, h + 1.8, mz], i ? [0, SHIP.masts[0][1] * 0.67 + 2, SHIP.masts[0][0]] : bow, 0.03);
  });
  m.ink(C.rope, 0); line(m, [0, SHIP.masts[1][1] + 1.6, SHIP.masts[1][0]], [0, rail(1), L], 0.03);
  if (sails > 0) { const A = [0, 15.5, -7.4], B = [bow[0], bow[1] + 0.2, bow[2] + 0.4], D = [0.9, 4.9, -8.6]; m.ink(C.sail, 6, 0.02).quad(A, B, D, D); m.quad(B, A, D, D); }
  /* a long red pennant */
  m.ink(band, 6, 0.03); { const y = SHIP.masts[1][1] + 2, z0 = SHIP.masts[1][0]; let a = [0, y, z0]; for (let i = 1; i <= 5; i++) { const b = [Math.sin(i * 1.1) * 0.25, y - i * 0.06, z0 - i * 0.9]; const w = 0.34 * (1 - (i - 1) / 5.4), v = 0.34 * (1 - i / 5.4); m.quad([a[0], a[1] - w, a[2]], [b[0], b[1] - v, b[2]], [b[0], b[1] + v, b[2]], [a[0], a[1] + w, a[2]]); a = b; } }
  m.at(0, 0, 0);
}
/* a pillar of rock out of the sea, `h` to its flat top */
export function pillar(m, x, z, h, r, seed = 1) {
  m.at(0, 0, 0); const n = 26, K = 22, R = (i, k) => { const a = (i % n) / n * P * 2, y = lerp(-6, h, k / K), f = k / K, w = 1.35 - 0.75 * Math.sin(Math.min(1, f * 1.15) * P * 0.62) + (f > 0.8 ? (f - 0.8) * 2.6 : 0); const rr = r * w * (1 + 1.5 * fbm(Math.cos(a) * 1.7 + seed, y * 0.055 + Math.sin(a) * 1.7, 3, 17)); return [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr]; };
  for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) { m.ink(k < 1 ? 0x4b4a3e : k === K - 1 ? 0x7d8156 : C.rock, 14, 0.1).quad(R(i + 1, k), R(i, k), R(i, k + 1), R(i + 1, k + 1)); }
  m.ink(0x75804c, 0, 0.12); for (let i = 0; i < n; i++) m.tri([x, h, z], R(i + 1, K), R(i, K));
}
/* her wake: foam along her sides and two arms of it spreading behind; flat strips a hand over the water */
export function wake(m, len = 90) {
  m.at(0, 0, 0); const L = SHIP.len / 2, y = 0.1; const strip = (f, z0, z1, n, w, hex) => { for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), g = (z) => w((z - z0) / (z1 - z0)) * (0.55 + 0.9 * sat(0.5 + fbm(z * 0.5, f(z) * 0.4, 3, 5))); if (fbm(a * 0.23, f(a) * 0.3, 3, 9) > 0.16 + 0.1 * (i / n)) continue; m.ink(hex, 0, 0.03).quad([f(b) - g(b), y, b], [f(b) + g(b), y, b], [f(a) + g(a), y, a], [f(a) - g(a), y, a]); } };
  for (const s of [-1, 1]) { strip((z) => s * (half(Math.min(1, z / L)) * 0.95 + 0.25), -L * 0.98, L, 40, (q) => 0.16 + 0.2 * Math.sin(q * P), 0xe8eef0); strip((z) => s * (2.7 + (z - L) * 0.16), L, L + len, 90, (q) => 0.32 * (1 - q) + 0.08, 0xd5e0e6); strip((z) => s * (0.9 + (z - L) * 0.03), L, L + len * 0.5, 50, (q) => 0.6 * (1 - q) + 0.08, 0xdde6ea); }
}
