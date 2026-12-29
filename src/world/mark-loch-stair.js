/* global THREE */
/* What lies before the gate of stone (Session 4012): the quay at the loch's head, the stair in five flights, the court before the doors, and what has been left there.
   WHO COMES. The people of Caer Slíge keep the fires. By their custom each who comes up brings a stone and lays it before the doors, for the load; so there are a great many small
   heaps, and one lean-to with a bench and dry wood in it. (A draft of this piece's own: nothing says so in words.)
   WHAT HAS FALLEN. The north bearer's face is in the shallows, looking up; one of the two stones that stood either side of the quay is down; and one course of the pier is in the court */
import { on, YAW, GATE, PLAN } from './mark-plan.js';
import { Mesher, SURF } from './kit.js';
import { shelter } from './shelter.js';
import { Hew, Runes, P, KINDS, tilt, ice, flames, FIRE_U } from './mark-loch-stone.js';
import { fallenFace, net } from './mark-loch-figure.js';
import { Y0, INK, solid, floor, icicles } from './mark-loch-gate.js';
import { heightAt as groundAt } from './land.js';

const { min, max, abs, PI, sin, cos, hypot } = Math, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const St = PLAN.stair, G0 = GATE.s;
export const FLIGHTS = 5, LEN = (St.s1 - St.s0) / FLIGHTS, RUN = LEN * 0.72, UP = (St.y1 - St.y0) / FLIGHTS, STEPS = 22, halfAt = (f) => St.half - f * 2.4;
export const QUAY = { s0: 1351, y: St.y0, half: 36 }, COURT = { s0: St.s1 + 0.8, half: 46 }, CHEEK = 3.6;

export function* approach(g, zone) {
  const S = new Hew(4013), T = new Hew(4014), R = new Runes(), I = new Hew(78), W = new Mesher(4012), fires = []; I.ink(0xffffff);
  const D = (s) => s - G0, B = (u0, u1, y0, y1, s0, s1, e, o) => S.block(u0, u1, y0, y1, D(s0), D(s1), e, o), hard = (u0, u1, y0, y1, s0, s1) => solid(zone, u0, u1, y0, y1, D(s0), D(s1)), lay = (u0, u1, s0, s1, y) => floor(zone, u0, u1, D(s0), D(s1), y);
  const ring = (u, d, r) => [...Array(10)].map((_, i) => { const a = i / 10 * 2 * PI, q = on(G0 + d + cos(a) * r, u + sin(a) * r); return q; });
  /* a bowl of stone, with a fire in it. `r` its breadth. It stands on what it is given */
  const bowl = (u, y, s, r) => { const d = D(s), N = 12, prof = [[0.5, 0], [0.42, 0.28], [0.62, 0.42], [1, 0.78], [1, 0.98], [0.84, 0.98], [0.7, 0.72], [0, 0.68]]; S.ink(INK.dark, KINDS.door); for (let i = 0; i < N; i++) for (let j = 0; j < prof.length - 1; j++) { const q = (k, [a, h]) => [u + cos(k / N * 2 * PI) * a * r, y + h * r, d + sin(k / N * 2 * PI) * a * r], a = q(i, prof[j]), b = q(i + 1, prof[j]), c = q(i + 1, prof[j + 1]), e = q(i, prof[j + 1]), inn = j > 4; S.quad(a, b, c, e, inn ? [u, y - 9, d] : [u, y + 0.6 * r, d], inn ? 0.7 : 1, [i, 0], [i + 1, 0], [i + 1, 1], [i, 1]); }
    zone.prism(ring(u, d, r), y - 0.2, y + 0.98 * r); const p = P(u, y + 0.86 * r, d); fires.push({ x: p[0], y: p[1], z: p[2], r: min(1, r * 0.62) }); W.at(p[0], p[1] - 0.1 * r, p[2]).ink(0x1a1410, SURF.wood || 0, 0.2); for (let i = 0; i < 5; i++) W.log(cos(i * 1.3) * 0.22 * r, 0, sin(i * 1.3) * 0.22 * r, 0.09 * r, 0.55 * r, 6, i * 1.26); };

  /* ---- the stair. A tread is laid in lengths, each its own stone; feet have kept the snow off the middle, and it has lain at the sides since the gate was cut */
  for (let f = 0; f < FLIGHTS; f++) {
    const s0 = St.s0 + f * LEN, y0 = St.y0 + f * UP, y1 = y0 + UP, hw = halfAt(f), n = STEPS, rise = UP / n, run = RUN / n; T.f = P;
    for (let i = 0; i < n; i++) {
      const y = y0 + (i + 1) * rise, a = D(s0 + i * run), b = D(s0 + (i + 1) * run) + (i === n - 1 ? 0.05 : 0.02); let u = -hw; const k = 5; const tone = (i % 2 ? 0.95 : 1.04);
      while (u < hw - 0.01) { const w = hw - u < 7 ? hw - u : 3.4 + S.rnd() * 3, m = u + w / 2, bare = 1 - sm(5, hw - 3, abs(m) + (S.rnd() - 0.5) * 5) * 0.92, t = tone * (0.9 + 0.2 * S.rnd()), M = [m, y - 3, a + 3], e = 0.05; T.ink([INK.a, INK.b, INK.c][Math.floor(S.rnd() * 3)], KINDS.pave, bare); const q = u + 0.015, r = u + w - 0.015, sh = S.rnd() * 30;
        T.quad([q, y, a + e], [r, y, a + e], [r, y, b], [q, y, b], M, t, [q + sh, 0], [r + sh, 0], [r + sh, run], [q + sh, run]); T.quad([q, y - rise - 0.02, a], [r, y - rise - 0.02, a], [r, y - e, a], [q, y - e, a], M, t * 0.8, [q + sh, 0], [r + sh, 0], [r + sh, rise], [q + sh, rise]); T.quad([q, y - e, a], [r, y - e, a], [r, y, a + e], [q, y, a + e], M, t * 1.2, [q + sh, 0], [r + sh, 0], [r + sh, 0.1], [q + sh, 0.1]); u += w; }
      void k;
    }
    zone.floor(...on(s0 + RUN / 2, 0), RUN / 2, hw, YAW, (x) => lerp(y0, y1, max(0, min(1, (x + RUN / 2) / RUN))));
    /* the level at its head, in great slabs */
    const l0 = s0 + RUN, l1 = s0 + LEN + (f === FLIGHTS - 1 ? 0.9 : 0.05); { let u = -hw; while (u < hw - 0.01) { const w = hw - u < 11 ? hw - u : 6 + S.rnd() * 3; T.ink(INK.b, KINDS.pave, 1 - sm(4, hw - 4, abs(u + w / 2)) * 0.85); T.block(u + 0.02, u + w - 0.02, y1 - 1.2, y1, D(l0) + 0.02, D(l1), 0.04, { foot: 1 }); u += w; } } lay(-hw, hw, l0 - 0.02, l1, y1);
    /* under it, so that nothing goes in from beneath: the solid stops a metre short of each head */
    hard(-hw, hw, -20, y0 - 1.1, s0 + 0.6, l1); hard(-hw, hw, -20, y1 - 1.1, l0 + 0.4, l1);
    /* its cheeks: three stones a side, going up with it, and at the head of each a block with a fire on it */
    for (const s of [-1, 1]) { const a = (u) => s * u, U = (p, q) => [min(a(p), a(q)), max(a(p), a(q))], [u0, u1] = U(hw, hw + CHEEK); for (let j = 0; j < 3; j++) { const c0 = s0 + RUN * j / 3 - (j ? 0 : 0.3), c1 = s0 + RUN * (j + 1) / 3, top = y0 + UP * (j + 1) / 3 + 0.9; S.ink([INK.b, INK.a, INK.c][(j + f) % 3], KINDS.cut); B(u0, u1, y0 - 19, top, c0, c1 - 0.04, 0.22, { foot: 1 }); hard(u0, u1, -20, top, c0, c1); lay(u0, u1, c0, c1, top); }
      const [v0, v1] = U(hw - 1, hw + CHEEK + 0.8), top = y1 + 2.7; S.ink(INK.b, KINDS.cut); B(v0, v1, y1 - 21, top - 0.7, l0, l1 - 0.1, 0.25, { foot: 1 }); S.ink(INK.c, KINDS.cut); B(v0 - 0.3, v1 + 0.3, top - 0.7, top, l0 - 0.3, l1 + 0.1, 0.18); hard(v0 - 0.3, v1 + 0.3, -20, top, l0 - 0.3, l1); lay(v0 - 0.3, v1 + 0.3, l0 - 0.3, l1, top);
      R.up((v0 + v1) / 2, y1 - 3.4, top - 1.1, D(l0) - 0.06, 0.9, 0.9, 1); bowl((v0 + v1) / 2, top, (l0 + l1) / 2, 1.5); }
    yield;
  }

  /* ---- the quay the stair comes down to, a hand over the water, and the two stones that stood at its ends */
  { const Q = QUAY, s1 = St.s0 + 0.3; for (let u = -Q.half; u < Q.half - 0.1; u += 9) for (let k = 0; k < 2; k++) { const w = (s1 - Q.s0) / 2; S.ink([INK.b, INK.a, INK.d][Math.floor(S.rnd() * 3)], KINDS.pave, 0.35 + 0.5 * (abs(u + 4.5) < 14 ? 1 : 0)); B(u + 0.02, u + 8.98, -7, Q.y, Q.s0 + k * w, Q.s0 + (k + 1) * w - 0.04, 0.14, { foot: 1 }); } hard(-Q.half, Q.half, -26, Q.y, Q.s0, s1); lay(-Q.half, Q.half, Q.s0, s1, Q.y); hard(-Q.half, Q.half, -26, Q.y - 0.2, s1, s1 + 0.3);
    for (const u of [-20, -7, 7, 20]) { S.ink(INK.dark, KINDS.cut); B(u - 0.5, u + 0.5, Q.y - 0.2, Q.y + 1.3, Q.s0 + 0.8, Q.s0 + 1.8, 0.14); hard(u - 0.5, u + 0.5, 0, Q.y + 1.3, Q.s0 + 0.8, Q.s0 + 1.8); }
    /* the south one, still up: 24 m of it, leaning on nothing, written all down its face */
    S.ink(INK.b, KINDS.cut); B(31, 41, -8, 4, 1353, 1363, 0.5); hard(31, 41, -26, 4, 1353, 1363); lay(31, 41, 1353, 1363, 4); S.ink(INK.a, KINDS.cut); for (const [y, h, w] of [[4, 9, 3.5], [13, 8, 3.2], [21, 7.5, 2.9]]) B(36 - w, 36 + w, y, y + h - 0.05, 1358 - w, 1358 + w, 0.35); hard(32.5, 39.5, 4, 13, 1354.5, 1361.5); hard(32.8, 39.2, 13, 21, 1354.8, 1361.2); hard(33.1, 38.9, 21, 28.5, 1355.1, 1360.9); S.ink(INK.c, KINDS.cut); B(31.8, 40.2, 28.4, 31, 1353.8, 1362.2, 0.4); hard(31.8, 40.2, 28.4, 31, 1353.8, 1362.2); R.up(36, 5, 27.6, D(1354.4) - 0.02, 1.9, 1.9, 1.15); R.strip((y, w) => P(32.4, y, D(1358) - w * 1.6), 5, 20.6, 1.6, 1.6, 0.9); icicles(I)(31.8, 40.2, 28.4 - Y0, D(1353.9), 22, 2.6);
    /* the north one, down: its foot where it was, and the rest across the shallows in two */
    S.ink(INK.b, KINDS.cut); B(-41, -31, -8, 4, 1353, 1363, 0.5); hard(-41, -31, -26, 4, 1353, 1363); lay(-41, -31, 1353, 1363, 4); S.ink(INK.a, KINDS.cut); B(-39.4, -32.6, 4, 7.6, 1354.6, 1361.4, 0.5); hard(-39.4, -32.6, 4, 7.6, 1354.6, 1361.4);
    for (const [u, s, y, yaw, l] of [[-68, 1353, 0.9, 0.3, 8], [-85, 1345.6, 0.1, 0.6, 7]]) { const w = 3.1, f = tilt(u, y, D(s), yaw, 0.07, 0.05); const from = S.p.length; S.in(f); S.ink(INK.b, KINDS.cut).block(-l, l, -w, w, -w, w, 0.5); S.in(P).hug(zone, from, 0.5, 20); R.strip((k, w2) => f(k, w + 0.05, w2 * 1.7), -l + 1, l - 1, 1.7, 1.7, 0.8); }
  } yield;
  /* the face, on its back in the shallows between them and the shore */
  { const F = fallenFace(), at = [-49.5, 0.6, D(1349)], f0 = tilt(at[0], at[1], at[2], 2.35, 0.2, -0.1), f = (x, y, z) => f0(-x * 1.02, y * 1.02, z * 1.02); S.ink(0x9296a0, KINDS.cut); const from = S.p.length; S.net(yield* net(F, F.lo, F.hi, 0.34), f); S.hug(zone, from, 0.6, 14); }

  /* ---- the court. Its slabs run in squares round a middle, and between the squares there is writing */
  { const C = COURT, y = Y0, mid = 1478.5; S.ink(INK.d, KINDS.cut); B(-C.half, C.half, y - 26, y - 0.7, C.s0 + 0.3, G0 + 2, 0.4); hard(-C.half, C.half, y - 30, y, C.s0, G0 + 3.2); lay(-C.half, C.half, C.s0 - 0.1, G0 + 3.2, y);
    for (let a = C.s0, i = 0; a < G0 + 3; a += 4.45, i++) { let u = -C.half; while (u < C.half - 0.01) { const w = C.half - u < 9 ? C.half - u : 4.2 + S.rnd() * 3.4, b = min(a + 4.45, G0 + 3.3), m = u + w / 2, wind = sm(26, 44, abs(m)), door = sm(1492, 1500, a); T.ink([INK.b, INK.a, INK.d, INK.b][Math.floor(S.rnd() * 4)], KINDS.pave, 0.97 - 0.75 * max(wind, door * 0.7) - S.rnd() * 0.12); T.block(u + 0.02, u + w - 0.02, y - 0.72, y, D(a) + 0.02, D(b) - 0.02, 0.05, { foot: 1 }); u += w; } }
    for (const [h, k, size] of [[17, 0.8, 1.6], [11.2, 0.55, 1.1], [5.6, 0.55, 1.1]]) for (let q = 0; q < 4; q++) { const [cx, sx] = [cos(q * PI / 2), sin(q * PI / 2)], pt = (l, w, o) => P(cx * l - sx * (h + o + w * k), y + 0.025, D(mid) + sx * l + cx * (h + o + w * k)); if (q === 0 && h > 16) { /* it goes under the doors' own step */ } R.strip((l, w) => pt(l, w, 0), -h + 1, h - 1, k, size, 0.75, { level: true }); for (const e of [-1, 1]) R.strip((l, w) => P(cx * l - sx * (h + e * (k + 0.35) + w * 0.07), y + 0.025, D(mid) + sx * l + cx * (h + e * (k + 0.35) + w * 0.07)), -h - e * (k + 0.35), h + e * (k + 0.35), 0.07, 0, 0.7); }
    /* the ramp the road from the city comes up by, on the north side */
    { const s0 = C.s0 - 10, n = 24; for (let i = 0; i < n; i++) { const a = s0 + i * 10 / n, b = a + 10 / n, t = lerp(43.45, y, (i + 1) / n); T.ink(i % 2 ? INK.a : INK.b, KINDS.pave, 0.8); T.block(-42.2, -31.8, t - 6, t, D(a), D(b) + 0.03, 0.03, { foot: 1 }); } zone.floor(...on(s0 + 5, -37), 5, 5.2, YAW, (x) => lerp(43.45, y, max(0, min(1, (x + 5) / 10)))); hard(-42.2, -31.8, 20, 43, s0 + 6, C.s0); }
    /* four fires before the doors, on feet of their own */
    for (const [u, s] of [[-24, 1461], [24, 1461], [-13.5, 1488], [13.5, 1488]]) { S.ink(INK.b, KINDS.cut); B(u - 2.3, u + 2.3, y - 0.1, y + 0.32, s - 2.3, s + 2.3, 0.1); lay(u - 2.3, u + 2.3, s - 2.3, s + 2.3, y + 0.32); S.ink(INK.a, KINDS.cut); B(u - 1.5, u + 1.5, y + 0.3, y + 2, s - 1.5, s + 1.5, 0.16); hard(u - 1.5, u + 1.5, y, y + 2, s - 1.5, s + 1.5); R.up(u, y + 0.5, y + 1.85, D(s) - 1.53, 0.42, 0.42, 1); bowl(u, y + 2, s, 1.9); }
    /* what came down off the south pier: two lengths of a course, where they stopped */
    for (const [u, s, yaw, rx, rz, a, b, c, dy] of [[33, 1467.5, 0.5, 0.1, 0.22, 4.2, 2.6, 2.4, 2.05], [40.4, 1460, -0.35, 0, -0.1, 2.2, 1.5, 1.9, 1.3]]) { const f = tilt(u, y + dy, D(s), yaw, rx, rz), from = S.p.length; S.in(f).ink(INK.c, KINDS.cut).block(-a, a, -b, b, -c, c, 0.35); S.in(P).hug(zone, from, 0.4, 1); }
  } yield;
  /* snow that the wind has put in the corners. It is walked on as it lies */
  { const drift = (u, s, ru, rs, h) => { const n = 12, F = (a, b) => { const q = hypot(a, b); return q >= 1 ? 0 : h * (1 - q * q) ** 1.6 * (0.82 + 0.18 * sin(a * 5 + u) * cos(b * 4 + s)); }, y = Y0 + 0.01; S.ink(0xd9e2ee, KINDS.pave, 0); const V = (i, j) => { const a = i / n * 2 - 1, b = j / n * 2 - 1; return [u + a * ru, y + F(a, b), D(s) + b * rs]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = [i + 0.5, j + 0.5].map((q) => q / n * 2 - 1); if (hypot(...c) > 1.02) continue; const q = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]; S.quad(...q, [u, y - 40, D(s)], 1, ...q.map((v) => [v[0], v[2]])); } const fl = zone.floor(...on(s, u), rs, ru, YAW, (lx, lz) => Y0 + F(-lz / ru, lx / rs)); fl.in = (lx, lz) => hypot(lz / ru, lx / rs) < 0.97; };
    for (const q of [[-31, 1476, 8, 9, 1.1], [30, 1479, 8, 8, 1.3], [-22, 1491, 6, 5, 0.8], [21.5, 1492, 6, 5, 0.9], [43, 1467, 5, 8, 1.2], [-44, 1470, 5, 7, 1.0]]) drift(...q); }
  /* the heaps: a stone each, for the load. Thickest by the doors */
  { const put = (u, s, n, r) => { let y = Y0; for (let i = 0; i < n; i++) { const q = r * (1 - i / (n + 1.6)), h = q * (0.42 + S.rnd() * 0.3); S.ink([INK.a, INK.c, INK.rock, INK.d][Math.floor(S.rnd() * 4)], KINDS.cut); S.lump(u + (S.rnd() - 0.5) * r * 0.3, y + h * 0.75, D(s) + (S.rnd() - 0.5) * r * 0.3, q, h, q * (0.8 + S.rnd() * 0.3), 0.14, 7); y += h * 1.35; } zone.circle(...on(s, u), r * 0.95, Y0 - 1, Y0 + (y - Y0) * 0.92); };
    const taken = []; for (let i = 0; i < 74 && taken.length < 34; i++) { const s = lerp(1498.4, 1481, S.rnd() ** 1.6), side = S.rnd() < 0.5 ? -1 : 1, u = side * lerp(4.6, 20, S.rnd()), r = 0.32 + S.rnd() * 0.5; if (abs(u) > 12.4 - (s - 1486) * 0 && abs(s - 1488) < 3.4 && abs(abs(u) - 13.5) < 3.4) continue; if (taken.some(([a, b, c]) => hypot(a - u, b - s) < c + r + 0.75)) continue; taken.push([u, s, r]); put(u, s, 3 + Math.floor(S.rnd() * 4), r); } }
  /* the lean-to by the head of the road: dry wood, a bench, and a fire at its mouth. Its back is the north bearer's plinth */
  { const u0 = -45.9, u1 = -41.4, s0 = 1466.6, s1 = 1473.2, y = Y0, at = (u, h, s) => { const q = on(s, u); return W.at(q[0], y + h, q[1], YAW); }, wood = 0x5a4632, grey = 0x6d6458; void at;
    const post = (u, s, h) => { const q = on(s, u); W.at(q[0], y, q[1], YAW).ink(wood, SURF.wood, 0.1).box(0, h / 2, 0, 0.13, h / 2, 0.13); zone.circle(q[0], q[1], 0.17, y, y + h); }; post(u1, s0, 2.5); post(u1, (s0 + s1) / 2, 2.5); post(u1, s1, 2.5); post(u0 + 0.2, s0, 3.5); post(u0 + 0.2, s1, 3.5);
    { const c = on((s0 + s1) / 2, 0), q = on((s0 + s1) / 2, (u0 + u1) / 2); void c; W.at(q[0], y, q[1], YAW); const L = (s1 - s0) / 2 + 0.4, hu = (u1 - u0) / 2 + 0.35; W.ink(grey, SURF.wood, 0.16); for (let i = 0; i < 9; i++) { const a = -L + i * 2 * L / 9, b = a + 2 * L / 9 - 0.03; W.quad([b, 2.45, -hu], [a, 2.45, -hu], [a, 3.6, hu], [b, 3.6, hu]); W.quad([a, 2.33, -hu], [b, 2.33, -hu], [b, 3.48, hu], [a, 3.48, hu], 0.5, 0.5, 0.5, 0.5); } void 0; }
    /* (the roof falls toward the court: own z is north, so its high side is at the plinth) */
    { S.ink(0xd9e2ee, KINDS.pave, 0); const L0 = D(s0 - 0.35), L1 = D(s1 + 0.35), h = (u) => y + lerp(3.6, 2.45, (u - (u0 - 0.35)) / (u1 - u0 + 0.7)); const a = u0 - 0.3, b = u1 + 0.3, t = 0.24; S.hexa([[a, h(a) + 0.02, L0], [b, h(b) + 0.02, L0], [b, h(b) + 0.02, L1], [a, h(a) + 0.02, L1], [a, h(a) + t, L0 + 0.15], [b - 0.15, h(b) + t, L0 + 0.15], [b - 0.15, h(b) + t, L1 - 0.15], [a, h(a) + t, L1 - 0.15]]); }
    hard(u0 - 0.35, u1 + 0.35, y + 2.42, y + 2.6, s0 - 0.35, s1 + 0.35); { const q = on((s0 + s1) / 2, (u0 + u1) / 2), hu = (u1 - u0) / 2 + 0.35; zone.floor(q[0], q[1], (s1 - s0) / 2 + 0.35, hu, YAW, (x, z) => y + lerp(2.69, 3.84, (z + hu) / (2 * hu))); shelter({ id: 'mark:loch:lean-to', zone: 'mark', kind: 'wood', x: q[0], z: q[1], yaw: YAW, hx: (s1 - s0) / 2 + 0.35, hz: hu, top: y + 2.4, open: true }); }
    /* the wood, stacked end on along the back; and the bench */
    { const q = on((s0 + s1) / 2 + 1.4, u0 + 0.75); W.at(q[0], y, q[1], YAW); for (let j = 0; j < 5; j++) for (let i = 0; i < 9 - (j % 2); i++) { W.ink([0x6b5237, 0x5d472f, 0x76603f][(i + j) % 3], SURF.wood, 0.12); W.log(-1.7 + i * 0.4 + (j % 2) * 0.2, 0.2 + j * 0.34, 0, 0.19, 0.6, 7, PI / 2); } solid(zone, u0 + 0.1, u0 + 1.4, y, y + 1.75, D((s0 + s1) / 2 - 0.5), D((s0 + s1) / 2 + 3.3)); }
    { const q = on(s0 + 1.5, u0 + 0.7); W.at(q[0], y, q[1], YAW).ink(wood, SURF.wood, 0.1).box(0, 0.44, 0, 1.0, 0.05, 0.26).box(-0.8, 0.2, 0, 0.07, 0.2, 0.22).box(0.8, 0.2, 0, 0.07, 0.2, 0.22); solid(zone, u0 + 0.42, u0 + 0.98, y, y + 0.49, D(s0 + 0.5), D(s0 + 2.5)); }
    bowl(-39.2, y, 1470, 0.85);
  } yield;

  /* ---- the shore. Rock that has come off the cliffs either side; and ice, fast to it, that the boats keep open before the quay */
  for (const [u, over, r, h] of [[-60, 0.6, 3.4, 2.6], [-92, 0, 6, 5], [-44, 1, 3, 2.6], [-55, 1.6, 2.2, 1.8], [45, 0.6, 3.4, 2.8], [53, -0.4, 5, 3.8], [66, 0, 6.2, 5.2], [49, 2, 2, 1.7], [86, 0, 7, 6], [-104, 0.4, 6, 6], [101, 0, 8, 7], [60, 1.4, 2.4, 2]]) { S.ink(INK.rock, KINDS.rock); let s = 1410; while (s > 1290 && groundAt(...on(s, u)) > over) s -= 0.5; /* down the shore to where it is so high over the water */ const [x, z] = on(s, u), y = max(-1.6, min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => groundAt(x + a * r * 0.8, z + b * r * 0.8)))); const from = S.p.length; S.lump(u, y + h * 0.25, D(s), r, h, r * 0.85, 0.36, 11); S.hug(zone, from, 0.6, 12); }
  { const plate = (u, s, r, k, n = 9) => { const sd = u * 3.1 + s, pt = [...Array(n)].map((_, i) => { const a = i / n * 2 * PI, q = r * (0.86 + 0.14 * sin(i * 2.4 + sd)); return [u + cos(a) * q * k, s + sin(a) * q]; }), top = 0.2; S.ink(0xb9c9da, KINDS.pave, 0.2); const M = [u, -5, D(s)]; for (let i = 0; i < n; i++) { const a = pt[i], b = pt[(i + 1) % n]; S.tri([a[0], top, D(a[1])], [b[0], top, D(b[1])], [u, top, D(s)], M, 1, [a[0], a[1]], [b[0], b[1]], [u, s]); I.quad([a[0], top, D(a[1])], [b[0], top, D(b[1])], [b[0], -0.7, D(b[1])], [a[0], -0.7, D(a[1])], [u, 0, D(s)], 0.9, [i, 0], [i + 1, 0], [i + 1, 1], [i, 1]); } const pr = pt.map(([a, b]) => on(b, a)); zone.prism(pr, -0.7, top - 0.02); zone.prism(pr, 0, 0, top); };
    for (const q of [[-58, 1345, 9, 1.5], [-84, 1336, 10, 1.3], [-76, 1322, 6, 1.4], [-97, 1316, 8, 1], [58, 1344, 8, 1.6], [80, 1331, 10, 1.3], [95, 1314, 7, 1.1], [66, 1326, 5, 1.2], [-47, 1331, 4, 1.4], [44, 1339, 4.6, 1.2], [-63, 1310, 3.6, 1.3], [57, 1311, 3.4, 1.2], [-39.5, 1343, 2.6, 1.2], [106, 1300, 6, 1]]) plate(...q); }
  yield; g.add(T.mesh('mark:loch:stair')); yield; g.add(S.mesh('mark:loch:court')); g.add(I.mesh('mark:loch:shore-ice', ice())); g.add(R.mesh('mark:loch:court-runes')); yield; W.at(0, 0, 0); g.add(W.mesh('mark:loch:wood')); g.add(flames(fires)); fires.slice(0, 16).forEach((f, i) => FIRE_U.uFires.value[i].set(f.x, f.y, f.z, 5 + f.r * 7)); return fires;
}
