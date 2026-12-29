/* global THREE */
/* The gate of stone, as it is seen from the loch (Session 4012; docs/regions/the-mark.md: "Stone's is about weight"). Wind's gate is pointed and goes up; water's is rings that come out of a
   lake; this one is STEPPED, every opening closed by stones that each lean out over the one below, and it goes down. What it is, from the bottom:
     the doors       two leaves, each one stone, 100 m tall, shut; what is cut across the two of them is one drawing: the mountain in its beds, and six arms under it. The round sign that is on
                     every gate is where a head would be. Between the leaves there is light
     the arches      six, each set 6 m before the one within it, in courses of 7 m
     the piers       a wall either side, and in each a slot with a weight as big as a house hung in it on chains. They hang level no longer
     the load        one stone, 224 m long. It is broken, and has come down a little at the break
     the two         who have it on their backs (mark-loch-figure.js), by a pillar each
   All of it is made here in steps, and everything is solid as it is drawn */
import { on, YAW, GATE } from './mark-plan.js';
import { Hew, Runes, P, KINDS, tilt, ice } from './mark-loch-stone.js';
import { bearer, net, outline, HOLD } from './mark-loch-figure.js';

export const Y0 = GATE.foot + 1;                                                  /* the forecourt; every height below is over it */
const { min, max, abs, sqrt, PI, sin, cos, hypot } = Math, lerp = (a, b, t) => a + (b - a) * t;
export const INK = { a: 0x81858f, b: 0x767a84, c: 0x8d919a, d: 0x6b6f79, dark: 0x3b3f48, black: 0x23262d, rock: 0x5c626d };
const TONES = [INK.a, INK.b, INK.c, INK.b, INK.a, INK.d];
/* the arches: how wide the i-th is, how high, how far out it stands; and how wide it still is at a height */
const RINGS = [0, 1, 2, 3, 4, 5].map((i) => ({ a: 23 + i * 5.4, top: 100 + i * 8.4, d: -5 - i * 6.3 }));
const wide = (R, y) => { const s = R.top * 0.5; return y <= s ? R.a : y >= R.top ? 0 : R.a * (1 - ((y - s) / (R.top - s)) ** 2.3) ** 0.62; };
export const LOAD = { y0: 146, y1: 172, d0: -45, d1: 36, half: 112, crack: 17 };
export const TWO = { u: 68, d: -61, foot: 6 };                                     /* the bearers' own places, either side */

/* a solid that follows the frame: in the plan's own turn */
export const solid = (zone, u0, u1, y0, y1, d0, d1) => { const [x, z] = on(GATE.s + (d0 + d1) / 2, (u0 + u1) / 2); zone.box(x, z, (d1 - d0) / 2, (u1 - u0) / 2, YAW, y0, y1); };
export const floor = (zone, u0, u1, d0, d1, y) => { const [x, z] = on(GATE.s + (d0 + d1) / 2, (u0 + u1) / 2); return zone.floor(x, z, (d1 - d0) / 2, (u1 - u0) / 2, YAW, y); };

/* icicles along an edge from u0 to u1, `n` of them, up to `l` long. They hang, so nothing stands on them and nobody reaches them */
export const icicles = (I) => (u0, u1, y, d, n, l) => { for (let i = 0; i < n; i++) { const u = lerp(u0, u1, I.rnd()), q = I.rnd(), h = l * (0.18 + 0.82 * q * q * (0.4 + 0.6 * abs(sin(u * 0.21)))), r = 0.16 + h * 0.045, e = d - 0.1 + I.rnd() * 0.9, c = [...Array(6)].map((_, k) => [u + cos(k / 6 * 2 * PI) * r, Y0 + y + 0.3, e + sin(k / 6 * 2 * PI) * r]), m = [u, Y0 + y - h * 0.4, e], tip = [u + (I.rnd() - 0.5) * 0.3, Y0 + y - h, e]; for (let k = 0; k < 6; k++) I.tri(c[k], c[(k + 1) % 6], tip, m, 1, [u + k * 0.4, 0], [u + k * 0.4 + 0.4, 0], [u + k * 0.4 + 0.2, h * 4]); } };

export function* gate(g, zone) {
  const S = new Hew(4012), R = new Runes(), I = new Hew(77); I.ink(0xffffff);
  const B = (u0, u1, y0, y1, d0, d1, e, o) => S.block(u0, u1, Y0 + y0, Y0 + y1, d0, d1, e, o), hard = (u0, u1, y0, y1, d0, d1) => solid(zone, u0, u1, Y0 + y0, Y0 + y1, d0, d1);
  const hang = icicles(I);

  /* ---- the arches, from the innermost out */
  for (let i = 0; i < 6; i++) {
    const A = RINGS[i], N = RINGS[i + 1], end = N ? N.top + 3 : LOAD.y0 + 1, deep = i ? 8 : 12; let y = -9; const far = [0.42, 0.5, 0.6, 0.72, 0.86, 1][i];   /* the further in, the less of the sky is on it */ S.ink(i % 2 ? INK.c : INK.a, KINDS.cut);
    for (let c = 0; y < end; c++) {
      const h = min(9.6 + S.rnd() * 3.4, end - y < 14 ? end - y : 99), y1 = y + h, a = wide(A, y + h * 0.55), out = N ? wide(N, y) + 2.4 : 55, j = () => (S.rnd() - 0.5) * 0.5;
      if (a < 4.5) { const cut = (S.rnd() - 0.5) * out * 0.5; for (const [u0, u1] of [[-out, cut], [cut, out]]) { B(u0, u1 - 0.05, y, y1 - 0.05, A.d + j(), A.d + deep, 0.4, { back: 1, k: far }); } hard(-out, out, y, y1, A.d, A.d + deep); }
      else for (const s of [-1, 1]) {
        const lean = a + j() * 0.6, cut = out - lean > 9 ? lean + 4 + S.rnd() * 3 : 0, L = cut ? [[lean, cut], [cut, out]] : [[lean, out]], dj = j();
        for (const [p, q] of L) B(min(s * p, s * q), max(s * p, s * q) - 0.05, y, y1 - 0.05, A.d + dj + (p > lean ? j() * 0.6 : 0), A.d + deep, 0.55, { back: 1, k: far }); hard(min(s * lean, s * out), max(s * lean, s * out), c ? y : -40, y1, A.d + dj, A.d + deep);
      }
      y = y1;
    }
    /* the writing goes up each side of it and over, on the face, a stone's breadth from the edge */
    const e = A.d - 0.34, sp = A.top * 0.5, m = i % 2 ? 1.5 : 1.05, off = m + 1.5; for (const s of [-1, 1]) R.up(s * (A.a + off), Y0 + 2, Y0 + sp + 4, e, m, i % 2 ? 1.5 : 2.1, 0.95);
    { const T = [...Array(41)].map((_, k) => { const f = (v) => { const t = sin(v * PI) ** 0.87, x = A.a * max(0, 1 - t ** 2.3) ** 0.62; return [v < 0.5 ? -x : x, sp + (A.top - sp) * t]; }, v = k / 40, [x, y] = f(v), [x0, y0_] = f(max(0, v - 0.02)), [x1, y1_] = f(min(1, v + 0.02)), l = hypot(x1 - x0, y1_ - y0_) || 1, o = off + 1.2; return k === 0 || k === 40 ? [x * (1 + off / A.a), y + 4] : [x - (y1_ - y0_) / l * o, y + (x1 - x0) / l * o + 2.5]; }); const L = [0]; for (let k = 1; k < 41; k++) L.push(L[k - 1] + hypot(T[k][0] - T[k - 1][0], T[k][1] - T[k - 1][1]));
      const at = (w0, w1) => (s, w) => { let k = 1; while (k < 40 && L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1]), a = T[k - 1], b = T[k], nx = -(b[1] - a[1]) / (L[k] - L[k - 1]), ny = (b[0] - a[0]) / (L[k] - L[k - 1]), o = lerp(w0, w1, (w + 1) / 2); return P(lerp(a[0], b[0], t) + nx * o, Y0 + lerp(a[1], b[1], t) + ny * o, e); };
      R.strip(at(-m, m), 0, L[40], m, i % 2 ? 1.5 : 2.1, 0.95, { step: 3 }); for (const q of [-1, 1]) R.strip(at(q * (m + 0.5) - 0.09, q * (m + 0.5) + 0.09), 0, L[40], 0.09, 0, 0.76, { step: 3 }); }
    hang(-A.a * 0.8, A.a * 0.8, wide(A, A.top * 0.8) > 0 ? A.top * 0.86 : A.top, A.d + 1.5, 0, 1); yield;
  }
  /* ice under each step of an arch, where the wet comes round the edge of it */
  for (const A of RINGS) for (let k = 0; k < 7; k++) { const y = A.top * (0.56 + k * 0.066), a = wide(A, y); if (a < 6) continue; for (const s of [-1, 1]) hang(s * (a + 0.4), s * (a + 3), y - 1, A.d - 0.2, 3, 6.5); }

  /* ---- the doors: a leaf each side of the light, 48 m from edge to edge, and what is cut across the two */
  { const H = 101, W = 24.5; for (const s of [-1, 1]) { S.ink(INK.black, KINDS.door); const p = (a, b, y0, y1, d0) => B(min(s * a, s * b), max(s * a, s * b), y0, y1, d0, 9, 0.3, { back: 1 }); p(1.5, W, -1, H, 4.4); S.ink(INK.dark, KINDS.door);
      p(1.15, 3.6, -1, H, 3.1); p(W - 3.4, W - 0.12, -1, H, 3.3); for (const y of [0, H * 0.34, H - 4]) p(3.6, W - 3.4, y, y + 3.6, 3.5);   /* the frame of a leaf */
      hard(min(s * 0.35, s * W), max(s * 0.35, s * W), -1, H, 3, 9);
      /* the edge that meets the other's slopes back, and the light is on it */
      const f = (y, w) => P(s * lerp(0.28, 1.15, (w + 1) / 2), Y0 + y, lerp(6.4, 3.05, (w + 1) / 2)); R.strip(f, 0.2, H * 0.985, 0.5, 0, 2.4); S.ink(INK.black, KINDS.door).quad([s * 0.28, Y0 - 1, 6.5], [s * 1.2, Y0 - 1, 3.12], [s * 1.2, Y0 + H, 3.12], [s * 0.28, Y0 + H, 6.5], [s * 4, Y0 + H / 2, 7], 0.9, [0, 0], [4, 0], [4, H], [0, H]);
      R.up(s * (W - 5.4), Y0 + 5, Y0 + H * 0.33, 4.28, 1.1, 1.5, 0.7); R.up(s * 5.7, Y0 + 5, Y0 + H * 0.33, 4.28, 1.1, 1.5, 0.7); for (const u of [9.6, 13.2, 15.4]) R.up(s * u, Y0 + 5, Y0 + H * 0.33, 4.28, 0.75, 1.02, 0.5); }
    R.strip((y, w) => P(w * 0.3, Y0 + y, 6.6), 0.2, H, 0.3, 0, 7);
    /* the drawing. `bar` lays a raised rib from place to place on a leaf */
    S.ink(INK.dark, KINDS.door); const top = H - 6, low = H * 0.34 + 3.6, bar = (a, b, r, d0 = 3.35) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r; const q = (z, k) => [[a[0] + nx * k, Y0 + a[1] + ny * k, z], [b[0] + nx * k, Y0 + b[1] + ny * k, z], [b[0] - nx * k, Y0 + b[1] - ny * k, z], [a[0] - nx * k, Y0 + a[1] - ny * k, z]]; S.hexa([...q(4.6, 1), ...q(d0, 0.62)]); };
    for (const s of [-1, 1]) for (let n = 0; n < 8; n++) {   /* the mountain's beds: each line goes down from the light in steps, as a hill does, and the lowest is flat, being what is held */
      const y0 = low + 24 + n * 4.9, fall = n * 2.3; let u = 1.9, y = y0; const far = 20.6; if (y0 > top) break; let k = 0; while (u < far - 0.3) { const w = min(far - u, 3 + 2.2 * abs(sin(n * 2.1 + k * 1.7))); bar([s * u, y], [s * (u + w), y], n ? 0.5 : 0.95, n ? 3.5 : 3.0); u += w; if (u < far - 0.3) { const dy = fall / 5; if (dy > 0.2) bar([s * u, y], [s * u, y - dy], 0.45, 3.5); y -= dy; } k++; }
      if (n) R.strip((q, w) => P(s * q, Y0 + y0 + 1.55 + w * 0.09, 4.3), 2, 2 + 16 * (1 - n / 11), 0.09, 0, 0.7); }
    for (const s of [-1, 1]) for (const [u, e, b] of [[4.6, 6.6, 2.4], [11.2, 12.6, 3.0], [17.8, 18.4, 3.6]]) {   /* three arms a leaf, up out of the frame, bent once, the hand flat under it */
      const from = [s * (b + 1.6), low + 0.4], elbow = [s * (e + 1.2), low + 10.5], palm = [s * u, low + 21.4]; bar(from, elbow, 1.5, 2.95); bar(elbow, palm, 1.15, 2.95); bar([s * (u - 2.1), low + 22.2], [s * (u + 2.1), low + 22.2], 0.75, 2.8); for (let f = -2; f < 3; f++) bar([s * (u + f * 0.95), low + 22.2], [s * (u + f * 1.05), low + 23.3], 0.34, 2.9); }
    /* the round sign, in two halves with the leaves: a boss, its rings, the cross through it; and over it stone's own mark, three courses and each wider than the one it lies on */
    const cy = low + 11.5, r = 6.6, D = 2.1, N = 40; for (const s of [-1, 1]) { S.ink(INK.b, KINDS.cut); const q = (a, k, d) => [s * max(0.32, sin(a) * k), Y0 + cy + cos(a) * k, d], c = [s * 2, Y0 + cy, 4]; for (let k = 0; k < N / 2; k++) { const a = k / N * 2 * PI, b = (k + 1) / N * 2 * PI, uv = (p, w) => [p * r, w]; for (const [r0, d0, r1, d1] of [[r + 1, 4.6, r + 1, D + 0.4], [r + 1, D + 0.4, r + 0.5, D], [r + 0.5, D, r * 0.8, D], [r * 0.8, D, r * 0.78, D + 0.55], [r * 0.78, D + 0.55, r * 0.48, D + 0.55], [r * 0.48, D + 0.55, r * 0.46, D], [r * 0.46, D, 0.3, D]]) S.quad(q(a, r0, d0), q(b, r0, d0), q(b, r1, d1), q(a, r1, d1), c, 1, uv(a, r0), uv(b, r0), uv(b, r1), uv(a, r1)); } S.quad([s * 0.32, Y0 + cy - r - 1, D + 0.2], [s * 0.32, Y0 + cy + r + 1, D + 0.2], [s * 0.32, Y0 + cy + r + 1, 6], [s * 0.32, Y0 + cy - r - 1, 6], c, 0.7, [0, 0], [9, 0], [9, 4], [0, 4]);
      const ring = (k, h, size, str, d) => R.strip((l, w) => { const a = l / k; return P(s * max(0.34, sin(a) * (k + w * h)), Y0 + cy + cos(a) * (k + w * h), d); }, 0.05, PI * k - 0.05, h, size, str, { step: 0.7, level: true }); ring(r * 0.93, 0.1, 0, 1.7, D - 0.05); ring(r * 0.63, 0.75, 1.0, 1.3, D + 0.5); ring(r * 0.4, 0.1, 0, 1.7, D - 0.05); ring(r * 0.17, 0.09, 0, 1.8, D - 0.05); R.strip((l, w) => P(s * l, Y0 + cy + w * 0.1, D - 0.06), r * 0.17, r * 1.1, 0.1, 0, 1.6); }
    for (const s of [-1, 1]) for (const [a, b] of [[-r - 2.6, -r + 0.3], [r - 0.3, r + 1.2]]) { S.ink(INK.b, KINDS.cut); B(min(s * 0.32, s * 2.5), max(s * 0.32, s * 2.5), cy + a, cy + b, D + 0.7, 6.8, 0.25, { back: 1 }); }   /* a clamp over and under the boss, a half to a leaf */
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const w = 2.2 + k * 1.25, y = cy + r + 2 + k * 1.15; R.strip((l, q) => P(s * l, Y0 + y + q * 0.3, 2.7), 0.35, w, 0.3, 0, 1.6); bar([s * 0.5, y], [s * (w + 0.4), y], 0.52, 2.78); }
  } yield;

  /* ---- the piers: courses as big as houses, a slot in each, and at the outer edge a buttress that steps back as it goes up */
  for (const s of [-1, 1]) {
    const side = (a, b, y0, y1, d0, d1, e, o) => B(min(s * a, s * b), max(s * a, s * b), y0, y1, d0, d1, e, o), h2 = (a, b, y0, y1, d0, d1) => hard(min(s * a, s * b), max(s * a, s * b), y0, y1, d0, d1); let y = -30, c = 0;
    while (y < LOAD.y0) {
      const h = min(9.5 + S.rnd() * 3.5, LOAD.y0 + 0.5 - y < 14 ? LOAD.y0 + 0.5 - y : 99), y1 = y + h; S.ink(TONES[(c + (s > 0 ? 2 : 0)) % 6], KINDS.cut); const j = () => (S.rnd() - 0.5) * 0.7, st = y < 40 ? 0 : y < 84 ? 4 : 8, m = c % 2 ? 66 : 61;
      for (const [a, b, d] of [[53, m, -34], [m, 80, -34], [97, 113 - st * 0.4, -42 + st]]) side(a, b - 0.06, y, y1 - 0.06, d + j(), d + 20, 0.5, { back: 1 });
      side(80, 97, y, y1 - 0.05, -14 + j(), 0, 0.4, { back: 1 }); y = y1; c++;
    }
    h2(53, 80, -40, LOAD.y0, -34, 0); h2(97, 113, -40, 40, -42, 0); h2(97, 111.4, 40, 84, -38, 0); h2(97, 110, 84, LOAD.y0, -34, 0); h2(80, 97, -40, LOAD.y0, -14, 0);
    S.ink(INK.c, KINDS.cut); for (const [y0, d] of [[40, -43], [84, -39]]) side(96, 114, y0 - 1.6, y0 + 0.6, d - 0.6, -20, 0.4), floor(zone, min(s * 96, s * 114), max(s * 96, s * 114), d - 0.6, -20, Y0 + y0 + 0.6);
    S.ink(INK.c, KINDS.cut); side(78, 99, 128, 134, -40, -12, 0.8); h2(78, 99, 128, 134, -40, -12); floor(zone, min(s * 78, s * 99), max(s * 78, s * 99), -40, -12, Y0 + 134);   /* the stone across the slot that the chains go over */
    for (const [u, k] of [[56.6, 1.6], [101.6, 1.5]]) R.up(s * u, Y0 + 6, Y0 + (u > 90 ? 38 : 142), u > 90 ? -42.6 : -34.6, k, u > 90 ? 1.5 : 3.1, 0.9); R.up(s * 88.5, Y0 + 14, Y0 + 124, -14.6, 3.4, 3.4, 0.6);
    /* the weight, on two chains; the one on the north has gone down as the other went up */
    const wy = s > 0 ? 62 : 22, f = S.f; S.ink(INK.d, KINDS.cut); side(81.6, 95.4, wy, wy + 24, -33, -18, 1.4); S.ink(INK.c, KINDS.cut); side(80.9, 96.1, wy + 19, wy + 22, -33.8, -17.2, 0.6); side(80.9, 96.1, wy + 2, wy + 4.4, -33.8, -17.2, 0.6); side(85, 92, wy + 23.6, wy + 27, -29, -22, 0.7); h2(80.9, 96.1, wy, wy + 24, -33.8, -17.2); floor(zone, min(s * 81.6, s * 95.4), max(s * 81.6, s * 95.4), -33, -18, Y0 + wy + 24);
    R.along(Y0 + wy + 11.7, s * 88.5 - 5.4, s * 88.5 + 5.4, -33.35, 2.9, 2.9, 1.15); S.ink(0x3a3c42, KINDS.door); for (const u of [85.5, 91.5]) for (let q = wy + 25, k = 0; q < 129; q += 2.7, k++) { S.in(k % 2 ? tilt(s * u, Y0 + q + 1.5, -25.5, PI / 2) : tilt(s * u, Y0 + q + 1.5, -25.5)); for (const [a0, a1, b0, b1] of [[-1.05, -0.5, -1.9, 1.9], [0.5, 1.05, -1.9, 1.9], [-0.55, 0.55, 1.35, 1.9], [-0.55, 0.55, -1.9, -1.35]]) S.block(a0, a1, b0, b1, -0.32, 0.32, 0.12); } S.in(f);
    hang(s * 81, s * 96, wy, -32.6, 26, 7); hang(s * 81, s * 96, 128, -39, 30, 9); hang(s * 97, s * 112, 84, -39.4, 20, 5); hang(s * 97, s * 112, 40, -43.4, 18, 6); yield;
  }

  /* ---- the load. It is one stone, and it is broken: what is on the north of the break has come down two metres and leans */
  { const L = LOAD, c = L.crack, e = 1.3; S.ink(INK.c, KINDS.cut); const cut = (y) => c + 3.4 * sin(y * 0.33) + (y - 159) * 0.22, f0 = S.f; const part = (q, u0, u1, k) => { S.in(q); const n = 5, Y = [...Array(n + 1)].map((_, i) => lerp(L.y0, L.y1, i / n)), left = u0 === null; for (let i = 0; i < n; i++) { const [a, b] = [Y[i], Y[i + 1]], A = left ? cut(a) + 0.5 : u1 === null ? cut(a) - 0.5 : 0, D = left ? cut(b) + 0.5 : cut(b) - 0.5, x0 = (v) => (left ? v : u0), x1 = (v) => (left ? u1 : v), w = i === 0 ? e : 0, t = i === n - 1 ? e : 0; S.hexa([[x0(A), Y0 + a, L.d0 + w], [x1(A), Y0 + a, L.d0 + w], [x1(A), Y0 + a, L.d1], [x0(A), Y0 + a, L.d1], [x0(D), Y0 + b, L.d0 + t], [x1(D), Y0 + b, L.d0 + t], [x1(D), Y0 + b, L.d1], [x0(D), Y0 + b, L.d1]], k * (i % 2 ? 1.02 : 0.98)); } S.in(f0); };
    const lean = (u, y, d) => P(u, y - (u < 20 ? (20 - max(u, -L.half)) * 0.0 + 1.9 * (1 + (u - 14) / 126) : 0), d - 0.5);
    part(P, null, L.half, 1); part(lean, -L.half, null, 0.96); hard(c, L.half, L.y0, L.y1, L.d0, L.d1); hard(-L.half, c, L.y0 - 1.6, L.y1 - 2, L.d0, L.d1); floor(zone, c, L.half, L.d0, L.d1, Y0 + L.y1); floor(zone, -L.half, c, L.d0, L.d1, (x, z) => { const u = (c - L.half) / 2 - z; return Y0 + L.y1 - 1.9 * (1 + (u - 14) / 126); });   /* (z is north, u is south) */
    /* a lip under it and over it, and the writing between: signs as tall as a house, the first thing that can be read from the strait */
    for (const [u0, u1, q] of [[c + 6, L.half + 1, P], [-L.half - 1, c - 6, lean]]) { S.in(q); for (const [y0, y1, o] of [[L.y0 + 0.4, L.y0 + 3.2, 1.6], [L.y1 - 3.6, L.y1 - 0.4, 2]]) for (let u = u0; u < u1 - 1; ) { const w = min(u1 - u, 17 + S.rnd() * 9); B(u, u + w - 0.1, y0, y1, L.d0 - o, L.d0 + 3, 0.4); u += w; } S.in(f0);
      for (const [y, hw, size, str] of [[L.y0 + 12.8, 4.2, 8.4, 1.25], [L.y0 + 6, 0.8, 1.6, 0.7], [L.y1 - 5.6, 0.8, 1.6, 0.7]]) R.strip((k, w) => { const p = q(k, Y0 + y + w * hw, L.d0 - 0.12); return p; }, u1 - 4, u0 + 3, hw, size, str, { level: true }); }
    hang(-L.half, c - 4, L.y0 - 1.9, L.d0 - 0.6, 210, 9); hang(c + 4, L.half, L.y0 + 0.3, L.d0 - 0.6, 170, 11);
    /* what stands on it: three courses, each further back, to where the mountain takes it */
    let y = L.y1; for (const [hw, h, d, q] of [[96, 12, -38, 7], [74, 12, -31, 5], [47, 11, -24, 3]]) { S.ink(TONES[q % 6], KINDS.cut); let u = -hw; for (let i = 0; i < q; i++) { const w = hw * 2 / q; B(u, u + w - 0.12, y - 0.3, y + h - S.rnd() * 0.8, d + (S.rnd() - 0.5) * 1.6, 40, 0.8, { back: 1 }); u += w; } hard(-hw, hw, y - 0.3, y + h - 0.8, d, 40); floor(zone, -hw, hw, d, 40, Y0 + y + h - 0.4); R.along(Y0 + y + h * 0.5, -hw + 6, hw - 6, d - 0.95, 1.3, 2.6, 0.7); hang(-hw, hw, y + 0.2, d - 0.2, 20, 2); y += h; }
  } yield;

  /* ---- the two, and the pillar each has on his back. The pillar is not dressed: it is the mountain, in the lengths it was quarried in */
  for (const s of [-1, 1]) {
    const F = bearer(s > 0 ? 'south' : 'north'), y0 = Y0 + TWO.foot, at = (x, y, z) => P(s * TWO.u + x, y0 + y, TWO.d - z), inF = (x, y, z) => x > F.fine[0][0] && x < F.fine[1][0] && y > F.fine[0][1] && y < F.fine[1][1] && z > F.fine[0][2] && z < F.fine[1][2];
    S.ink(0x9296a0, KINDS.cut); S.net(yield* net(F, F.lo, F.hi, 0.95, inF), at, (k) => (k ? 0.74 : 1)); const fine = F.fine.map((v, i) => v.map((q) => q + (i ? 0.15 : -0.15))); S.net(yield* net(F, fine[0], fine[1], 0.32), at, (k) => (k ? 0.74 : 1));
    /* his plinth, with the writing round it */
    const p = TWO, lo = -30; S.ink(INK.b, KINDS.cut); const pl = (a, b, y1, y2, d0, d1, e) => { B(s * p.u - a, s * p.u + a, y1, y2, d0, d1, e, { back: 1 }); hard(s * p.u - a, s * p.u + a, y1 < -20 ? -60 : y1, y2, d0, d1); }; pl(22, 0, lo, 2.4, p.d - 29, p.d + 27, 0.9); S.ink(INK.a, KINDS.cut); pl(20.5, 0, 2.3, p.foot, p.d - 26.5, p.d + 27, 0.6); floor(zone, s * p.u - 20.5, s * p.u + 20.5, p.d - 26.5, p.d + 27, y0);
    R.along(Y0 - 2.6, s * p.u - 19, s * p.u + 19, p.d - 29.06, 2.2, 2.2, 1); R.strip((k, w) => P(s * p.u + s * -1 * 22.06, Y0 - 2.6 + w * 2.2, p.d + k), -27, 20, 2.2, 2.2, 0.9, { level: true });
    for (let y = 0; y < HOLD - 4; y += 6) { const o = outline(F, y, y + 6, 32, 0, 2); if (o.length > 2) zone.prism(o.map(([x, z]) => { const q = at(x, 0, z); return [q[0], q[2]]; }), y0 + y, y0 + y + 6); if (y % 12 === 0) yield; }
    let y = p.foot + HOLD - 0.6, c = 0; for (const [hw, h, d0] of [[21, 5.5, -76], [15.5, 14.5, -72], [14.2, 13.5, -71], [15, 14.5, -72], [14.4, 13.5, -71.5], [18.5, 0, -75]]) { const y1 = h ? y + h : LOAD.y0 - (s < 0 ? 0.2 : 0) + 1, w = (S.rnd() - 0.5) * 1.6; S.ink(c && c < 5 ? INK.rock : INK.b, c && c < 5 ? KINDS.rock : KINDS.cut); B(s * p.u - hw + w, s * p.u + hw + w, y, y1 - 0.1, d0, -32, c && c < 5 ? 1.5 : 0.8); hard(s * p.u - hw + w, s * p.u + hw + w, y, y1, d0, -32); hang(s * p.u - hw, s * p.u + hw, y + 0.1, d0 + 0.6, c ? 9 : 26, c ? 3 : 6); y = y1; c++; }
    R.along(Y0 + p.foot + HOLD + 2.2, s * p.u - 18, s * p.u + 18, -76.06, 1.5, 3, 1.1); yield;
  }
  /* ---- what comes out of the break in the load has frozen as it came: spears of it, as long as a ship's mast, and each winter's round the last one's */
  for (const [a, b, n, l] of [[9, 24, 34, 9], [12.5, 20.5, 26, 20], [14.8, 18.4, 10, 31]]) hang(a, b, LOAD.y0 + 1.4, LOAD.d0 - 0.9, n, l);
  yield; g.add(S.mesh('mark:loch:gate')); yield; g.add(I.mesh('mark:loch:ice', ice())); g.add(R.mesh('mark:loch:runes'));
}
