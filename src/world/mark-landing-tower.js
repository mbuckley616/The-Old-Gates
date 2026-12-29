/* The old watch tower of the far shore (Session 4017; world/mark-landing.js). A round tower of dark stone on the edge of the cliff over the strait's mouth, and a fire on its head that is never let out:
   the first light a ship sees. What burns there is old ships.
     The way up (`WAY`, for a check) is in, out and in again: the keeper's room and a stair round its wall; a floor whose seaward wall has fallen, where the stair stops; out by a doorway on to a stair of
   timber hung round the outside, over the drop, with the city coming into view as it turns; in again to the store, where the chest is, and up the last stair to the fire.
     Its frame is the strait's: y = 0 its doorstep, a bearing `a` in degrees, 0 inward (the door), 90 north over the water, 180 the sea, 270 the moor. Every size is a first guess */
import { rng, lerp, clamp } from '../core/util.js';
import { C, S, Build, pol } from './mark-landing-kit.js';

export const TOWER = { s: 125, w: 102, y: 38, one: 8.5, two: 17, top: 25, fire: 28.1 };
const T = TOWER, outer = (y) => lerp(7.3, 6.3, clamp(y / T.top, 0, 1)), inner = (y) => outer(y) - 1.25;
/* cut out of the wall: from, to, foot, head */
const HOLES = [[-11, 11, 0, 3], [128, 144, T.one, T.one + 2.9], [162, 178, T.one + 0.7, 12.2], [178, 192, T.one + 0.45, 13.4], [192, 206, T.one + 0.9, 11.6], [-30, -14, T.two, T.two + 2.9], [86, 93, 3.4, 5.2], [240, 247, 12.6, 14.4], [58, 65, 19.2, 21], [104, 111, 19.2, 21], [182, 189, 19.4, 21.2], [290, 297, 3.2, 4.8]];
/* the stairs within, and the one without: bearings and heights at foot and head, and how near and far from the middle */
const IN1 = { a0: 32, a1: 268, y0: 0, y1: T.one, r0: 3.85, r1: 6 }, OUT = { a0: 126, a1: -8, y0: T.one, y1: T.two }, IN2 = { a0: 40, a1: 276, y0: T.two, y1: T.top, r0: 3.5, r1: 5.4 };
const WELL1 = [186, 268], WELL2 = [196, 276], G0 = 7.0, G1 = 8.75;
/* a chest's place, and where the keeper stands by night and by day: bearing, distance, height, the way they look */
export const CHEST = [150, 4.1, T.two], NIGHT = [340, 3.0, T.top], DAY = [318, 2.6, 0], HEARTH = [318, 4.5];
const mid = (q, r) => pol(q[0], r, q[1]), seq = (s, r, n) => Array.from({ length: n + 1 }, (_, i) => mid([lerp(s.a0, s.a1, i / n), lerp(s.y0, s.y1, i / n)], r));
export const WAY = [[11, 0, 0], [8.4, 0, 0], [5, 0, 0], pol(20, 4.6, 0), ...seq(IN1, 4.8, 14), pol(276, 4.6, T.one), pol(300, 2.6, T.one), pol(90, 1.6, T.one), pol(136, 4.6, T.one), pol(136, 7.8, T.one), ...seq(OUT, 7.95, 10), pol(-22, 7.8, T.two), pol(-22, 4.4, T.two), pol(10, 3.6, T.two), pol(34, 4.3, T.two), ...seq(IN2, 4.4, 14), pol(284, 4.2, T.top), pol(320, 3.6, T.top), pol(60, 3.9, T.top)];

/* the light of a room: its hearth's, or the lamp's that hangs in the store (`Mesher.lit`, in the world's own places) */
export function lights(M) { const m = M.m.clone(); M.mid(T.s, T.w, T.y); const at = (q, r, base) => { const p = M.world(...q); return { x: p[0], y: p[1], z: p[2], r, base }; }, o = { room: at(pol(HEARTH[0], HEARTH[1] - 0.6, 1.1), 4.4, 0.5), store: at(pol(LAMP[0], LAMP[1], LAMP[2]), 4, 0.5) }; M.m.copy(m); return o; }
export const LAMP = [250, 2.2, 20.6];
export function buildTower(zone) {
  const M = new Build(4017, zone), R = rng('mark:tower'), glim = lights(M), stones = [C.stone, C.dark, 0x4a4c51, 0x5b5d61]; M.mid(T.s, T.w, T.y);
  /* a piece of a round wall or floor: two bearings, two distances, two heights */
  const wedge = (a0, a1, r0, r1, y0, y1, o = {}) => {
    const k = o.foot || 0.85, q = (a, r, y) => pol(a, r, y), m = (a0 + a1) / 2, e = pol(m, 1, 0), f = pol(m + 90, 1, 0); if (o.hex !== undefined) M.ink(o.hex, o.surf === undefined ? S.block : o.surf, o.jit || 0.08);
    const lid = (y) => (r0 > 0.1 ? [q(a0, r0, y), q(a1, r0, y), q(a1, r1, y), q(a0, r1, y)] : [[0, y, 0], q(a1, r1, y), q(a0, r1, y)]); M.face(lid(y1), [0, 1, 0]); if (!o.flat) M.face(lid(y0), [0, -1, 0], k, k, k, k);
    M.face([q(a0, r1, y0), q(a1, r1, y0), q(a1, r1, y1), q(a0, r1, y1)], e); if (r0 > 0.1) M.face([q(a0, r0, y0), q(a1, r0, y0), q(a1, r0, y1), q(a0, r0, y1)], [-e[0], 0, -e[2]]);
    if (o.ends !== false) { M.face([q(a0, r0, y0), q(a0, r1, y0), q(a0, r1, y1), q(a0, r0, y1)], [-f[0], 0, -f[2]]); M.face([q(a1, r0, y0), q(a1, r1, y0), q(a1, r1, y1), q(a1, r0, y1)], f); }
    if (o.hard) M.ring([q(a0 - 0.02, r0, 0), q(a1 + 0.02, r0, 0), q(a1 + 0.02, r1, 0), q(a0 - 0.02, r1, 0)], o.hard[0], o.hard[1]);
  };
  const snow = (a0, a1, r0, r1, y) => wedge(a0, a1, r0, r1, y, y + 0.09, { hex: C.snow, surf: 0, jit: 0.03 });

  /* ---- the wall */
  const cuts = [...new Set([...Array.from({ length: 36 }, (_, i) => i * 10), ...HOLES.flatMap((h) => [h[0], h[1]]).map((a) => (a + 360) % 360)])].sort((a, b) => a - b), cell = cuts.map((a, i) => [a, i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + 360]);
  const inside = (a, h) => { const d = ((a - h[0]) % 360 + 360) % 360; return d < h[1] - h[0]; }, spans = (c) => { let o = [[-5, T.top]]; for (const h of HOLES) if (inside((c[0] + c[1]) / 2, h)) o = o.flatMap(([s, e]) => (h[3] <= s || h[2] >= e ? [[s, e]] : [[s, h[2]], [h[3], e]].filter((q) => q[1] - q[0] > 0.02))); return o; }, all = cell.map(spans);
  cell.forEach((c, i) => {
    for (const [s, e] of all[i]) {
      for (let y = s; y < e - 1e-3; y += 2.5) { const t = Math.min(e, y + 2.5), [a, b] = c, m = pol((a + b) / 2, 1, 0), k = 0.86 + 0.14 * clamp(y / 9, 0, 1); M.ink(C.stone, S.block, 0.1); M.face([pol(a, outer(y), y), pol(b, outer(y), y), pol(b, outer(t), t), pol(a, outer(t), t)], m, k, k, k, k); if (t > 0) { M.ink(0x4c4a48, S.block, 0.1); M.lit = y < T.one - 1 ? glim.room : y > T.two - 1.5 ? glim.store : null; M.face([pol(a, inner(y), Math.max(-0.1, y)), pol(b, inner(y), Math.max(-0.1, y)), pol(b, inner(t), t), pol(a, inner(t), t)], [-m[0], 0, -m[2]], 0.8, 0.8, 0.85, 0.85); M.lit = null; }
        M.ring([pol(a - 0.02, inner(y), 0), pol(b + 0.02, inner(y), 0), pol(b + 0.02, outer(y), 0), pol(a - 0.02, outer(y), 0)], y, t); }
      M.ink(C.slab, S.loose, 0.08); if (e < T.top) { M.face([pol(c[0], inner(e), e), pol(c[1], inner(e), e), pol(c[1], outer(e), e), pol(c[0], outer(e), e)], [0, 1, 0]); if (e > 0.1) snow(c[0], c[1], inner(e) + 0.35, outer(e) - 0.02, e); }
      if (s > 0) M.face([pol(c[0], inner(s), s), pol(c[1], inner(s), s), pol(c[1], outer(s), s), pol(c[0], outer(s), s)], [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
    }
    /* the sides of what is cut out */
    const n = (i + 1) % cell.length, edge = (A, B, turn) => { for (const [s, e] of A) for (const [y0, y1] of B.reduce((o, [p, q]) => o.flatMap(([u, v]) => (q <= u || p >= v ? [[u, v]] : [[u, p], [q, v]].filter((k) => k[1] - k[0] > 0.02))), [[s, e]])) { const a = c[1], f = pol(a + 90 * turn, 1, 0); M.ink(C.slab, S.loose, 0.06); M.face([pol(a, inner(y0), y0), pol(a, outer(y0), y0), pol(a, outer(y1), y1), pol(a, inner(y1), y1)], f, 0.85, 0.85, 0.85, 0.85); } }; edge(all[i], all[n], 1); edge(all[n], all[i], -1);
  });
  M.ink(C.dark, S.block, 0.1).drum(0, -5, 0, 7.9, 7.6, 5.05, 24, false);   /* its footing */
  for (let a = 0; a < 360; a += 15) if (a > 15 && a < 345) { wedge(a, a + 15, 7.1, 7.62, -1, 0.35 + R() * 0.25, { hex: R.pick(stones), surf: S.loose }); }
  for (const y of [T.one - 0.2, T.two - 0.2]) for (let a = 0; a < 360; a += 10) wedge(a, a + 10, outer(y) - 0.05, outer(y) + 0.14, y, y + 0.36, { hex: C.slab, surf: S.loose, ends: false });   /* a course that stands proud at each floor */
  /* lintels, and a door stood open */
  for (const [a, y, n] of [[0, 3, 1], [136, T.one + 2.9, 0], [-22, T.two + 2.9, 0]]) { const r = outer(y) - 0.6, p = pol(a, r, y + 0.22); M.ink(C.log2, S.wood, 0.05).box(p[0], p[1], p[2], 0.8, 0.22, n ? 1.75 : 1.4, -a * Math.PI / 180); }
  { const p = pol(-16.5, 5.4, 0); M.ink(C.plank2, S.wood).wall(p[0], 1.35, p[2], 0.8, 1.35, 0.07, -0.3); M.ink(C.iron, 0); for (const y of [0.6, 2.1]) M.box(p[0], y, p[2], 0.82, 0.06, 0.09, -0.3); }

  /* ---- floors: boards laid side by side over what `on(a, r)` holds */
  const boards = (y, r, on, hex, th = 0.12) => {
    for (let u = -r; u < r; u += 0.42) { let from = null; const cut = (a, b) => { if (b - a > 0.15) M.ink(R.pick(hex), S.wood, 0.1).box(u + 0.21, y - th / 2 - R() * 0.012, (a + b) / 2, 0.202, th / 2, (b - a) / 2); }; for (let v = -r; v <= r + 0.11; v += 0.1) { const x = u + 0.21, k = v <= r && on(((Math.atan2(v, x) * 180 / Math.PI) + 360) % 360, Math.hypot(v, x)); if (k && from === null) from = v; else if (!k && from !== null) { cut(from, v); from = null; } } }
    for (let u = -r + 0.8; u < r; u += 1.5) { let from = null; for (let v = -r; v <= r + 0.11; v += 0.1) { const k = v <= r && on(((Math.atan2(u, v) * 180 / Math.PI) + 360) % 360, Math.hypot(v, u)); if (k && from === null) from = v; else if (!k && from !== null) { if (v - from > 0.5) M.ink(C.log, S.wood).beam([from, y - th - 0.13, u], [v - 0.1, y - th - 0.13, u], 0.2, 0.26); from = null; } } }
    const f = M.stand(0, y, 0, r + 0.2, r + 0.2, 0, true); f.in = (x, z) => on(((Math.atan2(z, x) * 180 / Math.PI) + 360) % 360, Math.hypot(x, z)); return f;
  };
  const well = (w, r0) => (a, r) => !(a > w[0] && a < w[1] && r > r0), first = well(WELL1, IN1.r0), third = well(WELL2, IN2.r0);
  M.lit = glim.room; { const f = M.stand(0, 0.03, 0, 6.2, 6.2); f.in = (x, z) => Math.hypot(x, z) < 6.15 || (x > 0 && x < 8.4 && Math.abs(z) < 1.45); for (let i = 0; i < 24; i++) for (const [r0, r1] of [[0, 2.1], [2.1, 4.1], [4.1, 6.15]]) wedge(i * 15, i * 15 + 15, r0, r1, -0.2, 0.03, { hex: R.pick(stones), surf: S.loose, flat: true, ends: false }); M.ink(C.slab, S.loose).box(7, -0.12, 0, 1.4, 0.13, 1.42); M.stand(7, 0.03, 0, 1.4, 1.42); } M.lit = null;
  boards(T.one, inner(T.one) + 0.1, (a, r) => r < inner(T.one) + 0.08 && first(a, r), [C.plank, C.plank2, 0x655442]); M.lit = glim.store; boards(T.two, inner(T.two) + 0.1, (a, r) => r < inner(T.two) + 0.08, [C.plank2, C.plank, 0x54463a]); M.lit = null;
  /* the sills of the two upper doorways */
  for (const [a, y] of [[136, T.one], [-22, T.two]]) { wedge(a - 8, a + 8, inner(y) - 0.05, G0 + 0.1, y - 0.3, y - 0.025, { hex: C.slab, surf: S.loose }); const f = M.stand(0, y, 0, 7.4, 7.4, 0, true); f.in = (x, z) => { const r = Math.hypot(x, z), b = Math.atan2(z, x) * 180 / Math.PI; return r > 4.8 && r < 7.4 && Math.abs(((b - a + 540) % 360) - 180) < 8.2; }; }

  /* ---- the stairs within: stone, out of the wall */
  for (const [q, n, l] of [[IN1, 34, glim.room], [IN2, 32, glim.store]]) {
    M.lit = l;
    const da = (q.a1 - q.a0) / n, up = (q.y1 - q.y0) / n; for (let i = 0; i < n; i++) { const a = q.a0 + i * da, y = q.y0 + (i + 1) * up, h = y - q.y0; wedge(a, a + da + 0.4, q.r0 + R() * 0.12, q.r1, h < 2 ? q.y0 : y - 0.34, y, { hex: R.pick(stones), surf: S.loose, hard: [h < 2 ? q.y0 - 0.2 : y - 0.34, y - 0.3] }); }
    const f = M.stand(0, 0, 0, q.r1, q.r1), b = f.y; f.y = (x, z) => { const a = ((Math.atan2(z, x) * 180 / Math.PI) + 360) % 360; return b + clamp(lerp(q.y0, q.y1, (a - q.a0) / (q.a1 - q.a0)) + up / 2, q.y0, q.y1); }; f.in = (x, z) => { const r = Math.hypot(x, z), a = ((Math.atan2(z, x) * 180 / Math.PI) + 360) % 360; return r > q.r0 && r < q.r1 + 0.3 && a > q.a0 && a < q.a1 + 1; };
    /* a rope on iron pins by its open side */
    M.ink(C.iron, 0); let was = null; for (let i = 2; i < n; i += 4) { const a = q.a0 + (i + 0.5) * da, y = q.y0 + (i + 1) * up, p = pol(a, q.r0 + 0.18, y); M.ink(C.iron, 0).box(p[0], y + 0.45, p[2], 0.025, 0.45, 0.025); const h = [p[0], y + 0.86, p[2]]; if (was) { const m = was.map((v, k) => (v + h[k]) / 2 - (k === 1 ? 0.12 : 0)); M.ink(C.rope, 0).beam(was, m, 0.045); M.beam(m, h, 0.045); } was = h; }
  }
  M.lit = null;

  /* ---- the stair without: timber, on beams let into the wall */
  { const y = (a) => (a >= OUT.a0 ? OUT.y0 : a <= OUT.a1 ? OUT.y1 : lerp(OUT.y0, OUT.y1, (OUT.a0 - a) / (OUT.a0 - OUT.a1))), A0 = 150, A1 = -34, n = 31, da = (OUT.a0 - OUT.a1) / n, up = (OUT.y1 - OUT.y0) / n;
    const tread = (a0, a1, h, i) => { wedge(a0, a1, G0 - 0.35, G1, h - 0.1, h, { hex: R.pick([C.plank, C.grey, C.plank2]), surf: S.wood, jit: 0.12 }); if (R() < 0.75) snow(a0 + 0.2, a1 - 0.2, G0 - 0.3, G0 + (i % 3 ? 0.5 : 0.9) + R() * 0.3, h - 0.05); };
    for (let i = 0; i < n; i++) tread(OUT.a0 - (i + 1) * da - 0.3, OUT.a0 - i * da, OUT.y0 + (i + 1) * up, i); for (let a = OUT.a0; a < A0; a += 4) tread(a, a + 4, OUT.y0, 9 + a); for (let a = OUT.a1; a > A1 + 1; a -= 4.3) tread(a - 4.3, a, OUT.y1, a);
    const deg = (x, z) => { let a = Math.atan2(z, x) * 180 / Math.PI; if (a < -90) a += 360; return a; }, f = M.stand(0, 0, 0, G1, G1), b = f.y; f.y = (x, z) => { const a = deg(x, z); return b + Math.min(OUT.y1, y(a) + (a < OUT.a0 && a > OUT.a1 ? up / 2 : 0)); }; f.in = (x, z) => { const r = Math.hypot(x, z), a = deg(x, z); return r > 6.1 && r < G1 && a < A0 && a > A1; };
    for (let a = A0 - 3; a >= A1; a -= 12) { const h = y(a) - 0.12, p = pol(a, 6.2, h - 0.12), q = pol(a, G1 + 0.25, h - 0.12); M.ink(C.log2, S.wood).beam(p, q, 0.2, 0.24); M.beam(pol(a, 6.6, h - 2.1), pol(a, G1 - 0.15, h - 0.2), 0.15); }
    let was = null; for (let a = A0; a >= A1 - 0.1; a -= 11.5) { const e = Math.max(a, A1), h = y(e), p = pol(e, G1 - 0.06, h); M.ink(C.log2, S.wood).box(p[0], h + 0.5, p[2], 0.06, 0.62, 0.06, -e * Math.PI / 180); if (was) { for (const k of [0.55, 1.02]) M.ink(k > 1 ? C.log2 : C.grey, S.wood).beam([was[0], was[1] + k, was[2]], [p[0], h + k, p[2]], 0.09); M.ring([pol(e, G1 - 0.12, 0), pol(e + 11.5, G1 - 0.12, 0), pol(e + 11.5, G1 + 0.05, 0), pol(e, G1 + 0.05, 0)], Math.min(was[1], h) - 0.1, Math.max(was[1], h) + 0.8); } was = p; }
    for (const [a, h] of [[A0, OUT.y0], [A1, OUT.y1]]) { for (const k of [0.55, 1.02]) M.ink(C.log2, S.wood).beam(pol(a, 6.9, h + k), pol(a, G1 - 0.06, h + k), 0.09); M.ring([pol(a - 0.6, 6.9, 0), pol(a + 0.6, 6.9, 0), pol(a + 0.6, G1, 0), pol(a - 0.6, G1, 0)], h - 0.1, h + 1); } }

  /* ---- its head: flags, a wall to lean on with what is left of its teeth */
  { const r = inner(T.top); for (let a = 0; a < 360; a += 12) { const open = a + 6 > WELL2[0] && a + 6 < WELL2[1] + 4; for (const [r0, r1] of [[0, 1.8], [1.8, IN2.r0], [IN2.r0, r + 0.1]]) if (!(open && r0 === IN2.r0)) wedge(a, a + 12, r0, r1, T.top - 0.35, T.top, { hex: R.pick(stones), surf: S.loose }); }
    const f = M.stand(0, T.top, 0, r + 0.2, r + 0.2, 0, true); f.in = (x, z) => { const q = Math.hypot(x, z), a = ((Math.atan2(z, x) * 180 / Math.PI) + 360) % 360; return q < r + 0.15 && !(q > IN2.r0 && a > 192 && a < 280 && third(a, q) === false); };
    for (let a = 0; a < 360; a += 10) wedge(a + 2.5, a + 7.5, outer(24) - 0.1, outer(24) + 0.3, 23.5, T.top - 0.45, { hex: R.pick(stones), surf: S.loose });
    /* its rim is stood on, and each tooth of it, to the edge that is drawn (Session 4076): it was solid from the side alone, and whoever came down on it was let through it */
    const lost = new Set([3, 8, 9]), rim = outer(T.top) + 0.42, on = (y, r0, a0, a1) => { const f = M.stand(0, y, 0, rim, rim, 0, true); f.in = (x, z) => { const q = Math.hypot(x, z); return q > r0 && q < rim && (a1 === undefined || ((Math.atan2(z, x) * 180 / Math.PI - a0) % 360 + 360) % 360 < a1 - a0); }; }; on(T.top + 1.04, r - 0.05);
    for (let i = 0; i < 36; i++) { const a = i * 10; wedge(a, a + 10, r - 0.05, outer(T.top) + 0.42, T.top - 0.5, T.top + 0.95, { hex: C.stone, ends: false, hard: [T.top - 0.5, T.top + 0.95] }); snow(a, a + 10, r + 0.12, outer(T.top) + 0.37, T.top + 0.95); if (i % 3 === 0 && !lost.has(i / 3)) { const tall = T.top + 1.75 - R() * 0.2; wedge(a + 1, a + 11, r + 0.25, outer(T.top) + 0.4, T.top + 0.95, tall, { hex: C.stone, hard: [T.top + 0.9, tall] }); on(tall + 0.08, r + 0.25, a + 0.7, a + 11.3); snow(a + 0.7, a + 11.3, r + 0.22, outer(T.top) + 0.43, tall - 0.01); } }
    for (let a = 190; a < 280; a += 22) { const p = pol(a, IN2.r0 - 0.08, T.top); M.ink(C.log2, S.wood).box(p[0], T.top + 0.5, p[2], 0.05, 0.5, 0.05); if (a < 268) for (const k of [0.5, 0.95]) M.beam([p[0], T.top + k, p[2]], [...pol(a + 22, IN2.r0 - 0.08, T.top + k)], 0.07); } M.ring([pol(190, 3.36, 0), pol(222, 3.36, 0), pol(222, 3.5, 0), pol(190, 3.5, 0)], T.top, T.top + 0.95).ring([pol(222, 3.36, 0), pol(256, 3.36, 0), pol(256, 3.5, 0), pol(222, 3.5, 0)], T.top, T.top + 0.95); }
  /* the fire's basket: a plinth, a bowl of iron bars, coals, and the ends of ships in it */
  { const y = T.top + 0.9; M.ink(C.dark, S.loose).drum(0, T.top - 0.05, 0, 1.6, 1.4, 1.7, 14); M.post(0, 0, 1.62, T.top, y + 3); for (let i = 0; i < 14; i++) { const a = i / 14 * 360; M.ink(C.iron, 0).beam(pol(a, 0.95, y + 0.75), pol(a, 1.45, y + 1.35), 0.09); M.beam(pol(a, 1.45, y + 1.35), pol(a, 1.62, y + 2.25), 0.09); for (const [r, h] of [[1.46, 1.36], [1.62, 2.2]]) M.beam(pol(a, r, y + h), pol(a + 360 / 14, r, y + h), 0.1); }
    M.ink(0xff8a2a, S.ember, 0.2).drum(0, y + 0.8, 0, 1, 1.34, 0.8, 12); for (let i = 0; i < 11; i++) { const a = i * 131, r = 1.2 + R() * 0.7, p = pol(a, r, y + 1.5 + R() * 0.3), q = pol(a + 150 + R() * 60, 0.5 + R() * 0.4, y + 2.6 + R() * 1.1); M.ink(i % 3 ? C.char : 0x33271e, S.wood).beam(p, q, 0.12 + R() * 0.1, 0.26); } }
  return { M, R };
}
/* its place, turned: from the tower's own to the world's */
export const towerAt = (M, a, r, y) => M.world(...pol(a, r, y));
