/* Ironhaven, piece 5: the two great buildings on the King's Square (Session 3545; `world/ironhaven-kingsway.js` is the
   piece and the only file that calls this one).
   - THE ROYAL HERALD'S OFFICE, on the west side: nine bays of the Crown's pale stone over an open arcade that is
     walked through, a tall first floor of arched windows with balconies, an attic, a cornice and a balustrade, a
     hipped roof of red tile, and in the middle a front that stands forward under a pediment with the office's sign in
     it: two herald's horns crossed, in gold on a crimson round. A sign is a picture, never words.
   - ITS BELL TOWER, at the office's north end, at `PLAN.tall.bell`: 9 m square, its top floor 34 m over the square,
     the bell hung in an open stage under it and a lead cap over that. An iron stair is hung on its north face, six
     flights from the ground to the top: the climb.
   - WAR SUPPLIES, on the east side: eleven bays, the same order, but its ground floor is shut: eleven arched cart
     doors of oak and iron under barred fanlights. Its sign is two swords crossed over a shield.
   Each is a SHELL: doors shut, windows lit after dark, nothing inside. Each is drawn twice from one description, fine
   (`fine`: near to) and plain (far off), and what is solid is made once, with the fine one, from the same numbers.
   A building's own frame: x along its front, +z out of its front, y up from the square's paving. */
import { SURF } from './kit.js';

export const INK = { wall: 0xe0cfa8, wall2: 0xd9c69c, ground: 0xc6b48c, ground2: 0xbfad86, trim: 0xf0e8d6, base: 0x9f9078, tile: 0x8a4631, tile2: 0x7e3f2d,
  iron: 0x1c1d20, oak: 0x3c2a20, oak2: 0x4a3626, glass: 0x1f262d, dark: 0x14161a, shade: 0x6f6654, crimson: 0x8c1d19, gold: 0xc9a040, lamp: 0xffc070, bronze: 0x5a4a2c, lead: 0x55606a, floor: 0xb9b19c };

/* a face by its corners, turned to look the way `want` says; and a three-cornered one */
export function tools(M) {
  const Q = (a, b, c, d, want, ka = 1, kb = 1, kc = 1, kd = 1) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.quad(a, b, c, d, ka, kb, kc, kd); else M.quad(d, c, b, a, kd, kc, kb, ka);
  };
  const T = (a, b, c, want) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.tri(a, b, c); else M.tri(b, a, c); };
  /* a box by its two corners */
  const B = (x0, x1, y0, y1, z0, z1, foot = 1, skip = 0) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, foot, skip);
  /* a wall in the plane z, looking along dir (+1 or -1), from x0 to x1 and ys to yt, with a round-headed opening of
     half width r about xc sprung at ys cut out of it; `soffit` is how far back the opening's own stone goes */
  const arch = (xc, r, ys, yt, z, dir, n, soffit = 0, k = 1) => {
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * (1 - i / n), a1 = Math.PI * (1 - (i + 1) / n), pa = [xc + r * Math.cos(a0), ys + r * Math.sin(a0)], pb = [xc + r * Math.cos(a1), ys + r * Math.sin(a1)];
      Q([pa[0], pa[1], z], [pb[0], pb[1], z], [pb[0], yt, z], [pa[0], yt, z], [0, 0, dir], k, k, 1, 1);
      if (soffit) { const am = (a0 + a1) / 2; Q([pa[0], pa[1], z], [pb[0], pb[1], z], [pb[0], pb[1], z - dir * soffit], [pa[0], pa[1], z - dir * soffit], [-Math.cos(am), -Math.sin(am), 0], 0.72, 0.72, 0.55, 0.55); }
    }
  };
  /* the ring of dressed stone round an arch, and a round pane or plate */
  const ring = (xc, yc, r0, r1, z, dir, n, half = true) => { const full = half ? Math.PI : Math.PI * 2; for (let i = 0; i < n; i++) { const a0 = Math.PI - full * i / n, a1 = Math.PI - full * (i + 1) / n, p = (a, r) => [xc + r * Math.cos(a), yc + r * Math.sin(a), z]; Q(p(a0, r0), p(a1, r0), p(a1, r1), p(a0, r1), [0, 0, dir]); } };
  const fan = (xc, yc, r, z, dir, n, half = true) => { const full = half ? Math.PI : Math.PI * 2; for (let i = 0; i < n; i++) { const a0 = Math.PI - full * i / n, a1 = Math.PI - full * (i + 1) / n; T([xc, yc, z], [xc + r * Math.cos(a0), yc + r * Math.sin(a0), z], [xc + r * Math.cos(a1), yc + r * Math.sin(a1), z], [0, 0, dir]); } };
  return { Q, T, B, arch, ring, fan };
}
const roll = (a, b, c) => { let h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ Math.imul(c + 13, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2654435761) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/* the storeys, over the paving: the arcade's floor, where an arch springs, the first floor, the attic, the cornice's
   foot, the terrace behind the balustrade, the balustrade's rail */
export const LV = { F: 0.54, Sp: 4.6, r: 1.8, T1: 7.4, T2: 13.2, T3: 16.4, CT: 17.1, PT: 18.1, bay: 5, pier: 0.7, proud: 1.2, rise: 4.4, in: 1.6, ped: 3.4 };

/* ---------------- a sign: gold on a crimson round, in the plane z ---------------- */
function sign(M, K, kind, x, y, z, R) {
  const { Q, T, fan, ring } = K;
  M.ink(INK.crimson, SURF.plain, 0.03); fan(x, y, R, z, 1, 20, false); M.ink(INK.gold, SURF.plain, 0.03); ring(x, y, R, R * 1.1, z + 0.02, 1, 20, false);
  const zz = z + 0.04, P = (u, v, a) => [x + (u * Math.cos(a) - v * Math.sin(a)) * R, y + (u * Math.sin(a) + v * Math.cos(a)) * R, zz];
  const bar = (u0, u1, w0, w1, a) => Q(P(u0, -w0, a), P(u1, -w1, a), P(u1, w1, a), P(u0, w0, a), [0, 0, 1]);
  M.ink(INK.gold, SURF.plain, 0.03);
  if (kind === 'horn') for (const a of [0.62, Math.PI - 0.62]) {   /* two long horns crossed, each with a flared mouth and a pennon hung from it */
    bar(-0.78, 0.5, 0.035, 0.05, a); bar(0.5, 0.8, 0.05, 0.2, a); bar(-0.86, -0.78, 0.07, 0.07, a);
    M.ink(0xf0e8d6, SURF.plain, 0.03); const p = P(0.1, -0.05, a), q = P(0.42, -0.05, a); Q(p, q, [q[0], q[1] - R * 0.36, zz], [p[0], p[1] - R * 0.3, zz], [0, 0, 1]); M.ink(INK.gold, SURF.plain, 0.03);
  } else {   /* two swords crossed, points up, over a shield */
    M.ink(0xe6e2d6, SURF.plain, 0.02); T([x - R * 0.4, y + R * 0.28, zz], [x + R * 0.4, y + R * 0.28, zz], [x, y - R * 0.62, zz], [0, 0, 1]); Q([x - R * 0.4, y + R * 0.28, zz], [x + R * 0.4, y + R * 0.28, zz], [x + R * 0.4, y + R * 0.5, zz], [x - R * 0.4, y + R * 0.5, zz], [0, 0, 1]);
    M.ink(INK.gold, SURF.plain, 0.03);
    for (const a of [Math.PI / 2 - 0.6, Math.PI / 2 + 0.6]) { const o = zz; bar(-0.5, 0.74, 0.05, 0.05, a); T(P(0.74, -0.05, a), P(0.74, 0.05, a), P(0.9, 0, a), [0, 0, 1]); bar(-0.52, -0.44, 0.2, 0.2, a); bar(-0.8, -0.52, 0.04, 0.04, a); bar(-0.88, -0.78, 0.07, 0.07, a); void o; }
  }
}

/* ---------------- one great building ----------------
   S: { x, z: the middle of its front, on the ground; yaw; y: the paving it stands on; bays; D: its depth; open: an
   arcade to walk through, or shut cart doors; sign: 'horn' or 'swords'; seed } */
export function palace(M, zone, S, fine) {
  const K = tools(M), { Q, T, B, arch, ring, fan } = K, L = LV, n = S.bays, hl = n * L.bay / 2 + 1, D = S.D, A = S.y, cs = Math.cos(S.yaw), sn = Math.sin(S.yaw);
  const mid = (n - 1) / 2, xb = (i) => (i - mid) * L.bay, zf = (i) => (Math.abs(i - mid) <= 1 ? L.proud : 0), xp = (j) => (j - n / 2) * L.bay, zp = (j) => Math.max(j > 0 ? zf(j - 1) : 0, j < n ? zf(j) : 0), px = 1.5 * L.bay + L.pier;
  const W = (lx, lz) => [S.x + lx * cs + lz * sn, S.z - lx * sn + lz * cs];
  const solid = (x0, x1, z0, z1, y0, y1) => { if (!zone) return; const w = W((x0 + x1) / 2, (z0 + z1) / 2); zone.box(w[0], w[1], (x1 - x0) / 2, (z1 - z0) / 2, S.yaw, A + y0, A + y1); };
  const floor = (x0, x1, z0, z1, y, high = false) => { if (!zone) return null; const w = W((x0 + x1) / 2, (z0 + z1) / 2); return zone.floor(w[0], w[1], (x1 - x0) / 2, (z1 - z0) / 2, S.yaw, typeof y === 'function' ? y : A + y, high); };
  const lit = (kind, i) => roll(S.seed, kind, i) < 0.58;
  const pane = (on) => M.ink(on ? 0x2a2620 : INK.glass, on ? SURF.window : SURF.plain, 0.02);
  const zb = S.open ? -4.6 : 0;   /* the ground floor's own wall */
  M.at(S.x, A, S.z, S.yaw);

  /* ---- the steps along the front, three, and the arcade's floor ---- */
  for (let k = 0; k < 3; k++) { const y = 0.18 * (k + 1), o = 1.5 - 0.5 * k;
    M.ink(k === 2 ? INK.floor : INK.ground2, SURF.slab, 0.05); const e = 0.2 + 0.015 * (2 - k); /* a lower step's end a finger past the one over it, or the two flicker (Session 3885) */ B(-hl - e, hl + e, -0.3, y, k === 2 ? zb - 0.1 : -1, o, 0.9, 2); B(-px - e, px + e, -0.3, y, o - 0.1, L.proud + o, 0.9, 2);
    floor(-hl - 0.2, hl + 0.2, zb, o, y); floor(-px - 0.2, px + 0.2, o, L.proud + o, y); }

  /* ---- the ground storey ---- */
  const G1 = INK.ground, na = fine ? 10 : 4;
  for (let j = 0; j <= n; j++) {   /* the piers, each from the floor to the first floor, with a foot and an impost */
    const x = xp(j), z = zp(j), z0 = S.open ? -1 : 0, end = j === 0 || j === n, x0 = j === 0 ? -hl : x - L.pier, x1 = j === n ? hl : x + L.pier, zz = S.open ? z : z + 0.25;
    M.ink(j % 2 ? G1 : INK.ground2, SURF.slab, 0.05); B(x0, x1, L.F, L.T1, end && S.open ? zb : z0, zz, 0.82, 3);
    if (fine) { M.ink(INK.base, SURF.plain, 0.04); B(x0 - 0.1, x1 + 0.1, L.F, L.F + 0.42, z0, zz + 0.1, 1, 2); M.ink(INK.trim, SURF.plain, 0.03); B(x0 - 0.1, x1 + 0.1, L.Sp - 0.32, L.Sp, z0 - (S.open ? 0.1 : 0), zz + 0.1); }
    if (S.open) solid(x0, x1, end ? zb : -1, z, 0, L.T1); else solid(x0, x1, 0, z + 0.25, 0, L.T1);
  }
  for (let i = 0; i < n; i++) {
    const x = xb(i), z = zf(i), r = L.r;
    M.ink(G1, SURF.slab, 0.05); arch(x, r, L.Sp, L.T1, z, 1, na, S.open ? z + 1 : 0.7, 0.9);
    if (fine) { M.ink(INK.trim, SURF.plain, 0.03); ring(x, L.Sp, r, r + 0.34, z + 0.07, 1, na); B(x - 0.24, x + 0.24, L.Sp + r - 0.05, L.Sp + r + 0.62, z, z + 0.2); }
    if (S.open) {
      if (fine) { M.ink(INK.ground2, SURF.slab, 0.05); arch(x, r, L.Sp, L.T1, -1, -1, na, 0, 0.8); }
      /* the arcade's back wall: a shut door in one bay, a lit window in the next */
      M.ink(INK.ground2, SURF.slab, 0.05); Q([x - 2.5, L.F, zb], [x + 2.5, L.F, zb], [x + 2.5, L.T1, zb], [x - 2.5, L.T1, zb], [0, 0, 1], 0.6, 0.6, 0.5, 0.5);
      if (i % 2 === 0) { M.ink(INK.oak, SURF.wood, 0.08); B(x - 1.0, x + 1.0, L.F, L.F + 3.3, zb, zb + 0.08, 0.8); if (fine) { M.ink(INK.trim, SURF.plain, 0.03); B(x - 1.25, x + 1.25, L.F + 3.3, L.F + 3.62, zb, zb + 0.22); B(x - 1.22, x - 1.0, L.F, L.F + 3.3, zb, zb + 0.16); B(x + 1.0, x + 1.22, L.F, L.F + 3.3, zb, zb + 0.16); M.ink(INK.iron, SURF.plain, 0.02); for (const yy of [0.7, 2.5]) B(x - 0.96, x + 0.96, L.F + yy, L.F + yy + 0.1, zb + 0.08, zb + 0.11); B(x - 0.03, x + 0.03, L.F, L.F + 3.3, zb + 0.08, zb + 0.1); } }
      else { pane(lit(0, i)); B(x - 0.8, x + 0.8, L.F + 1.2, L.F + 3.6, zb, zb + 0.05); if (fine) { M.ink(INK.trim, SURF.plain, 0.03); B(x - 1.0, x + 1.0, L.F + 1.0, L.F + 1.2, zb, zb + 0.2); B(x - 1.0, x + 1.0, L.F + 3.6, L.F + 3.8, zb, zb + 0.16); M.ink(INK.iron, SURF.plain, 0.02); B(x - 0.03, x + 0.03, L.F + 1.2, L.F + 3.6, zb + 0.05, zb + 0.08); B(x - 0.8, x + 0.8, L.F + 2.5, L.F + 2.56, zb + 0.05, zb + 0.08); } }
      /* a lantern hung in the bay */
      if (fine) { M.ink(INK.iron, SURF.plain, 0.02); B(x - 0.015, x + 0.015, L.T1 - 1.5, L.T1 - 0.3, -2.42, -2.38); B(x - 0.2, x + 0.2, L.T1 - 1.56, L.T1 - 1.5, -2.6, -2.2); M.ink(INK.lamp, SURF.window, 0); B(x - 0.15, x + 0.15, L.T1 - 2.0, L.T1 - 1.56, -2.55, -2.25); }
    } else {
      /* a cart door of oak and iron under a barred fanlight */
      const zd = z - 0.7;
      M.ink(i % 2 ? INK.oak : INK.oak2, SURF.wood, 0.1); Q([x - r, L.F, zd], [x + r, L.F, zd], [x + r, L.Sp, zd], [x - r, L.Sp, zd], [0, 0, 1], 0.75, 0.75, 1, 1);
      pane(lit(0, i)); fan(x, L.Sp, r, zd, 1, fine ? 8 : 4);
      M.ink(INK.shade, SURF.slab, 0.05); for (const e of [-1, 1]) { const xr = x + e * (r - 0.012); Q([xr, L.F, zd], [xr, L.F, z], [xr, L.Sp, z], [xr, L.Sp, zd], [-e, 0, 0], 0.7, 0.9, 0.9, 0.7); }   /* a hair off the pier's own side, which it flickered with (Session 3668) */
      if (fine) { M.ink(INK.iron, SURF.plain, 0.02); for (const yy of [0.9, 2.3, 3.5]) B(x - r, x + r, L.F + yy, L.F + yy + 0.14, zd, zd + 0.04); B(x - 0.04, x + 0.04, L.F, L.Sp, zd, zd + 0.05); B(x - r, x + r, L.Sp - 0.07, L.Sp + 0.07, zd, zd + 0.06);
        for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6; Q([x - 0.03, L.Sp, zd + 0.03], [x + 0.03, L.Sp, zd + 0.03], [x + r * Math.cos(a) + 0.03, L.Sp + r * Math.sin(a), zd + 0.03], [x + r * Math.cos(a) - 0.03, L.Sp + r * Math.sin(a), zd + 0.03], [0, 0, 1]); }
        for (const e of [-1, 1]) { B(x + e * 0.5 - 0.06, x + e * 0.5 + 0.06, L.F + 1.5, L.F + 1.62, zd + 0.04, zd + 0.12); } }
      solid(x - r, x + r, z - 0.75, z - 0.6, 0, L.T1);
    }
    /* the stone over an arch is solid where it is drawn, in steps */
    for (const f of [0.5, 0.8, 0.96]) { const yy = L.Sp + r * Math.sqrt(1 - f * f) - 0.05; for (const e of [-1, 1]) solid(Math.min(x + e * r * f, x + e * r), Math.max(x + e * r * f, x + e * r), S.open ? -1 : z - 0.7, z, yy, L.T1); }
    solid(x - r, x + r, S.open ? -1 : z - 0.7, z, L.Sp + r, L.T1);
  }
  if (S.open) {
    M.ink(INK.shade, SURF.plain, 0.05); Q([-hl + 1, L.T1 - 0.3, zb], [hl - 1, L.T1 - 0.3, zb], [hl - 1, L.T1 - 0.3, -1], [-hl + 1, L.T1 - 0.3, -1], [0, -1, 0], 0.6, 0.6, 0.8, 0.8);   /* the arcade's ceiling */
    solid(-hl, hl, zb, 0, L.T1 - 0.3, L.CT); solid(-px, px, 0, L.proud, L.T1 - 0.3, L.CT);
  } else { solid(-px, px, 0, L.proud - 0.7, 0, L.CT); solid(-px, px, 0, L.proud, L.T1, L.CT); }
  solid(-hl, hl, -D, zb, 0, L.CT);

  /* ---- the two storeys over it, the front ---- */
  for (let i = 0; i < n; i++) {
    const x = xb(i), z = zf(i), x0 = i === 0 ? -hl : x - 2.5, x1 = i === n - 1 ? hl : x + 2.5;
    M.ink(i % 2 ? INK.wall : INK.wall2, SURF.plaster, 0.04); Q([x0, L.T1, z], [x1, L.T1, z], [x1, L.T3, z], [x0, L.T3, z], [0, 0, 1], 0.92, 0.92, 1, 1);
    /* the first floor's window: tall, round-headed, on a balcony */
    const sy = L.T1 + 1.15, hw = 0.85, top = sy + 2.6;
    pane(lit(1, i)); Q([x - hw, sy, z + 0.05], [x + hw, sy, z + 0.05], [x + hw, top, z + 0.05], [x - hw, top, z + 0.05], [0, 0, 1]); fan(x, top, hw, z + 0.05, 1, fine ? 6 : 3);
    if (fine) {
      M.ink(INK.trim, SURF.plain, 0.03); for (const e of [-1, 1]) B(x + e * (hw + 0.1) - 0.1, x + e * (hw + 0.1) + 0.1, sy, top, z, z + 0.2); ring(x, top, hw, hw + 0.24, z + 0.2, 1, 6); B(x - 1.35, x + 1.35, top + hw + 0.42, top + hw + 0.58, z, z + 0.42); for (const e of [-1, 1]) B(x + e * 1.15 - 0.1, x + e * 1.15 + 0.1, top + hw + 0.05, top + hw + 0.42, z, z + 0.3);
      M.ink(INK.iron, SURF.plain, 0.02); B(x - 0.03, x + 0.03, sy, top + hw, z + 0.05, z + 0.08); B(x - hw, x + hw, top - 0.03, top + 0.03, z + 0.05, z + 0.08); B(x - hw, x + hw, sy + 1.3, sy + 1.35, z + 0.05, z + 0.08);
      /* the balcony: a slab on two brackets, a rail on balusters */
      M.ink(INK.trim, SURF.plain, 0.03); B(x - 1.45, x + 1.45, sy - 0.3, sy - 0.14, z, z + 0.75); for (const e of [-1, 1]) B(x + e * 1.1 - 0.1, x + e * 1.1 + 0.1, sy - 0.7, sy - 0.3, z, z + 0.5);
      B(x - 1.45, x + 1.45, sy + 0.62, sy + 0.72, z + 0.6, z + 0.75); for (let k = 0; k < 7; k++) { const bx = x - 1.32 + k * 0.44; B(bx - 0.06, bx + 0.06, sy - 0.14, sy + 0.62, z + 0.62, z + 0.73); }
    }
    /* the attic's window */
    const ay = L.T2 + 0.85;
    if (fine) { M.ink(INK.trim, SURF.plain, 0.03); B(x - 0.9, x + 0.9, ay - 0.16, ay + 1.66, z, z + 0.12); B(x - 1.0, x + 1.0, ay - 0.3, ay - 0.16, z, z + 0.22); }
    pane(lit(2, i)); Q([x - 0.7, ay, z + 0.14], [x + 0.7, ay, z + 0.14], [x + 0.7, ay + 1.5, z + 0.14], [x - 0.7, ay + 1.5, z + 0.14], [0, 0, 1]);
    if (fine) { M.ink(INK.iron, SURF.plain, 0.02); B(x - 0.03, x + 0.03, ay, ay + 1.5, z + 0.14, z + 0.17); }
  }
  /* the tall pilasters between the bays, the courses, and the sides of the front that stands forward */
  if (fine) for (let j = 0; j <= n; j++) { const x = j === 0 ? -hl + 0.55 : j === n ? hl - 0.55 : xp(j), z = zp(j);
    M.ink(INK.trim, SURF.plain, 0.03); B(x - 0.42, x + 0.42, L.T1 + 0.35, L.T3 - 0.5, z, z + 0.2, 0.95, 3); B(x - 0.52, x + 0.52, L.T1 + 0.35, L.T1 + 0.75, z, z + 0.28); B(x - 0.56, x + 0.56, L.T3 - 0.5, L.T3, z, z + 0.32); B(x - 0.48, x + 0.48, L.T3 - 0.72, L.T3 - 0.5, z, z + 0.26); }
  for (const e of [-1, 1]) { M.ink(INK.wall, SURF.plaster, 0.04); Q([e * px, S.open ? L.T1 : L.F, 0], [e * px, S.open ? L.T1 : L.F, L.proud], [e * px, L.T3, L.proud], [e * px, L.T3, 0], [e, 0, 0], 0.85, 0.9, 1, 0.95); }
  const course = (y0, y1, o) => { B(-hl - o, hl + o, y0, y1, -D - o, o); B(-px - o, px + o, y0, y1, 0, L.proud + o); };
  M.ink(INK.trim, SURF.plain, 0.03); course(L.T1, L.T1 + 0.35, 0.16); if (fine) course(L.T2 - 0.1, L.T2 + 0.14, 0.1);

  /* ---- the sides and the back: plainer, the same storeys ---- */
  const face = (ax, az, bx, bz, want, id) => {   /* a wall from a to b ([x, z]), windows every bay */
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, m = Math.max(1, Math.round(len / L.bay)), o = 0.05, P = (u, y, out = 0) => [ax + ux * u + want[0] * out, y, az + uz * u + want[2] * out];
    M.ink(INK.ground2, SURF.slab, 0.05); Q(P(0, 0), P(len, 0), P(len, L.T1), P(0, L.T1), want, 0.8, 0.8, 1, 1);
    M.ink(INK.wall2, SURF.plaster, 0.04); Q(P(0, L.T1), P(len, L.T1), P(len, L.T3), P(0, L.T3), want, 0.92, 0.92, 1, 1);
    for (let k = 0; k < m; k++) { const u = (k + 0.5) * len / m;
      for (const [s, y0, y1, hw] of [[3, 2.2, 4.6, 0.7], [4, L.T1 + 1.2, L.T1 + 4.3, 0.75], [5, L.T2 + 0.85, L.T2 + 2.35, 0.65]]) {
        pane(lit(s + id * 3, k)); Q(P(u - hw, y0, o), P(u + hw, y0, o), P(u + hw, y1, o), P(u - hw, y1, o), want);
        if (fine) { M.ink(INK.trim, SURF.plain, 0.03); Q(P(u - hw - 0.15, y0 - 0.2, o + 0.06), P(u + hw + 0.15, y0 - 0.2, o + 0.06), P(u + hw + 0.15, y0, o + 0.06), P(u - hw - 0.15, y0, o + 0.06), want); Q(P(u - hw - 0.15, y1, o + 0.06), P(u + hw + 0.15, y1, o + 0.06), P(u + hw + 0.15, y1 + 0.24, o + 0.06), P(u - hw - 0.15, y1 + 0.24, o + 0.06), want); }
      } }
  };
  face(hl, 0, hl, -D, [1, 0, 0], 1); face(-hl, -D, -hl, 0, [-1, 0, 0], 2); face(hl, -D, -hl, -D, [0, 0, -1], 3);

  /* ---- the cornice, the terrace and the balustrade ---- */
  M.ink(INK.trim, SURF.plain, 0.03); course(L.T3, L.T3 + 0.35, 0.35);
  M.ink(INK.trim, SURF.plain, 0.03); B(-hl - 0.7, hl + 0.7, L.T3 + 0.35, L.CT, -D - 0.7, 0.7); B(-px - 0.7, px + 0.7, L.T3 + 0.35, L.CT, 0, L.proud + 0.7);
  if (fine) { M.ink(INK.wall2, SURF.plain, 0.03); for (let x = -hl + 0.3; x < hl; x += 1.25) { const z = Math.abs(x) < px ? L.proud : 0; B(x - 0.16, x + 0.16, L.T3 + 0.05, L.T3 + 0.35, z + 0.35, z + 0.66); } }
  floor(-hl - 0.7, hl + 0.7, -D - 0.7, 0.7, L.CT); floor(-px - 0.7, px + 0.7, 0, L.proud + 0.7, L.CT);
  /* the balustrade: along the front on pedestals over the piers; a plain wall on the other three sides */
  const rail = (x0, x1, z) => {
    M.ink(INK.trim, SURF.plain, 0.03); B(x0, x1, L.PT - 0.14, L.PT, z - 0.2, z + 0.2); B(x0, x1, L.CT, L.CT + 0.14, z - 0.2, z + 0.2);
    if (fine) for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.5) B(x - 0.07, x + 0.07, L.CT + 0.14, L.PT - 0.14, z - 0.07, z + 0.07); else { M.ink(INK.wall2, SURF.plain, 0.03); B(x0, x1, L.CT + 0.14, L.PT - 0.14, z - 0.05, z + 0.05); }
    solid(x0, x1, z - 0.2, z + 0.2, L.CT, L.PT); floor(x0, x1, z - 0.2, z + 0.2, L.PT);
  };
  rail(-hl - 0.4, -px - 0.4, 0.4); rail(px + 0.4, hl + 0.4, 0.4); rail(-px - 0.4, px + 0.4, L.proud + 0.4);
  M.ink(INK.trim, SURF.plain, 0.03);
  for (const [x0, x1, z0, z1] of [[-hl - 0.6, -hl - 0.2, -D - 0.6, 0.6], [hl + 0.2, hl + 0.6, -D - 0.6, 0.6], [-hl - 0.6, hl + 0.6, -D - 0.6, -D - 0.2]]) { B(x0, x1, L.CT, L.PT, z0, z1, 0.9, 2); solid(x0, x1, z0, z1, L.CT, L.PT); floor(x0, x1, z0, z1, L.PT); }
  for (const e of [-1, 1]) { const x = e * (px + 0.4); B(x - 0.2, x + 0.2, L.CT, L.PT, 0.2, L.proud + 0.6, 0.9, 2); solid(x - 0.2, x + 0.2, 0.2, L.proud + 0.6, L.CT, L.PT); }
  if (fine) for (let j = 0; j <= n; j++) {   /* a pedestal over each pier, and an urn on the corner ones and the front's */
    const x = j === 0 ? -hl : j === n ? hl : xp(j), z = zp(j) + 0.4; M.ink(INK.trim, SURF.plain, 0.03); B(x - 0.34, x + 0.34, L.CT, L.PT + 0.08, z - 0.34, z + 0.34, 0.95, 2);
    if (j === 0 || j === n || Math.abs(Math.abs(x) - px) < 1) { M.ink(INK.wall2, SURF.plain, 0.03); M.drum(x, L.PT + 0.08, z, 0.14, 0.3, 0.42, 8, false, 1).drum(x, L.PT + 0.5, z, 0.3, 0.2, 0.3, 8, true, 1).drum(x, L.PT + 0.8, z, 0.08, 0, 0.3, 6, false, 1); }
  }

  /* ---- the roof: hipped, red tile; and the pediment over the front, with the sign ---- */
  const ix = hl - L.in, iz0 = -D + L.in, iz1 = -L.in, hz = (iz1 - iz0) / 2, zc = (iz0 + iz1) / 2, ry = L.CT + 0.1, top = ry + L.rise, rx = ix - hz;
  M.ink(INK.tile, SURF.stone, 0.1);
  Q([-ix, ry, iz1], [ix, ry, iz1], [rx, top, zc], [-rx, top, zc], [0, 1, 1], 0.85, 0.85, 1, 1); Q([ix, ry, iz0], [-ix, ry, iz0], [-rx, top, zc], [rx, top, zc], [0, 1, -1], 0.85, 0.85, 1, 1);
  M.ink(INK.tile2, SURF.stone, 0.1); T([ix, ry, iz1], [ix, ry, iz0], [rx, top, zc], [1, 1, 0]); T([-ix, ry, iz0], [-ix, ry, iz1], [-rx, top, zc], [-1, 1, 0]);
  M.ink(INK.lead, SURF.plain, 0.05); B(-ix, ix, L.CT, ry, iz0, iz1, 1, 2);
  floor(-ix, ix, iz0, iz1, (lx, lz) => A + ry + L.rise * Math.max(0, Math.min(1 - Math.abs(lz) / hz, (ix - Math.abs(lx)) / hz)));
  for (let k = 1; k <= 4; k++) { const f = k / 5, o = hz * f; solid(-ix + o, ix - o, iz0 + o, iz1 - o, L.CT, ry + L.rise * f - 0.15); }
  if (fine) { M.ink(INK.iron, SURF.plain, 0.02); B(-rx, rx, top, top + 0.1, zc - 0.05, zc + 0.05); for (let x = -rx; x <= rx + 0.01; x += rx / 4) { B(x - 0.04, x + 0.04, top, top + 0.8, zc - 0.04, zc + 0.04); M.drum(x, top + 0.8, zc, 0.12, 0, 0.3, 4, false); } }
  /* chimneys: four, pale, on the roof's slopes */
  for (const [fx, fz] of [[-0.62, 0.45], [0.62, 0.45], [-0.3, -0.5], [0.3, -0.5]]) { const x = ix * fx, z = zc + hz * fz, yb = ry + L.rise * (1 - Math.abs(fz)) - 0.4, yt = top + 1.5;
    M.ink(INK.wall2, SURF.slab, 0.05); B(x - 0.6, x + 0.6, yb, yt, z - 0.45, z + 0.45, 0.85, 2); M.ink(INK.trim, SURF.plain, 0.03); B(x - 0.72, x + 0.72, yt, yt + 0.16, z - 0.57, z + 0.57);
    if (fine) { M.ink(0x8a4a30, SURF.plain, 0.06); for (const e of [-1, 1]) M.drum(x + e * 0.28, yt + 0.16, z, 0.13, 0.1, 0.4, 6, false); }
    solid(x - 0.6, x + 0.6, z - 0.45, z + 0.45, yb, yt + 0.16); floor(x - 0.72, x + 0.72, z - 0.57, z + 0.57, yt + 0.16); }
  /* the pediment */
  { const z = L.proud + 0.25, pw = px + 0.55, py = L.CT, ap = py + L.ped, back = zc;
    M.ink(INK.wall, SURF.plaster, 0.04); T([-pw, py, z], [pw, py, z], [0, ap, z], [0, 0, 1]);
    M.ink(INK.trim, SURF.plain, 0.03); for (const e of [-1, 1]) { const a = [e * (pw + 0.3), py - 0.05, z + 0.4], b = [0, ap + 0.2, z + 0.4], a2 = [e * (pw + 0.3), py + 0.42, z + 0.4], b2 = [0, ap + 0.7, z + 0.4];
      Q(a, b, b2, a2, [0, 0, 1]); Q([a[0], a[1], z], a, b, [0, b[1], z], [e * 0.3, -1, 0], 0.7, 0.7, 0.7, 0.7); }
    B(-pw - 0.3, pw + 0.3, py - 0.02, py + 0.3, z - 0.1, z + 0.4);
    M.ink(INK.tile, SURF.stone, 0.1); for (const e of [-1, 1]) Q([e * (pw + 0.3), py + 0.42, z + 0.4], [0, ap + 0.7, z + 0.4], [0, ap + 0.7, back], [e * (pw + 0.3), py + 0.42, back], [e, 1, 0], 0.85, 1, 1, 0.85);
    sign(M, K, S.sign, 0, py + L.ped * 0.41, z + 0.03, L.ped * 0.36);
    if (fine) { M.ink(INK.trim, SURF.plain, 0.03); M.drum(0, ap + 0.7, z + 0.2, 0.3, 0.2, 0.5, 8, true, 1).drum(0, ap + 1.2, z + 0.2, 0.34, 0.1, 0.5, 8, false, 1); M.ink(INK.iron, SURF.plain, 0.02); B(-0.03, 0.03, ap + 1.6, ap + 5.2, z + 0.17, z + 0.23);
      M.ink(INK.crimson, SURF.cloth, 0.05); M.cloth([0, ap + 5.1, z + 0.2], [0, ap + 3.9, z + 0.2], [2.0, ap + 4.1, z + 0.2], [2.0, ap + 4.9, z + 0.2], 1); }
    const fl = floor(-pw - 0.3, pw + 0.3, back, z + 0.4, (lx) => A + py + 0.42 + (L.ped + 0.28) * (1 - Math.abs(lx) / (pw + 0.3))); void fl;
    for (let k = 0; k < 4; k++) { const f = (k + 0.5) / 4.5, o = (pw + 0.3) * (1 - f); solid(-o, o, back, z + 0.4, L.CT, py + 0.3 + (L.ped + 0.28) * f - 0.25); }
    /* two long banners down the front, either side of the middle bay: the Crown's crimson, a gold foot */
    if (fine) for (const e of [-1, 1]) { const x = e * 2.5, y1 = L.T3 - 0.9, y0 = L.T1 + 1.4, zz = L.proud + 0.34; M.ink(INK.iron, SURF.plain, 0.02); B(x - 0.75, x + 0.75, y1, y1 + 0.07, zz - 0.3, zz + 0.04);
      M.ink(INK.crimson, SURF.cloth, 0.05); M.quad([x - 0.6, y1, zz], [x + 0.6, y1, zz], [x + 0.6, y0 + 0.8, zz], [x - 0.6, y0 + 0.8, zz], 1, 1, 0.92, 0.92, 0, 0, 0.5, 0.5);
      M.ink(INK.gold, SURF.cloth, 0.04); M.quad([x - 0.6, y0 + 0.8, zz], [x + 0.6, y0 + 0.8, zz], [x + 0.6, y0 + 0.4, zz], [x - 0.6, y0 + 0.4, zz], 1, 1, 1, 1, 0.5, 0.5, 0.6, 0.6); M.ink(INK.crimson, SURF.cloth, 0.05); M.tri([x - 0.6, y0 + 0.4, zz], [x + 0.6, y0 + 0.4, zz], [x, y0 - 0.3, zz]); }
  }
  /* ---- a pavilion over each end: one more storey under a steep four-sided roof (War Supplies') ---- */
  if (S.pav) for (const e of [-1, 1]) {
    const x0 = e > 0 ? hl - 11 : -hl, x1 = e > 0 ? hl : -hl + 11, xm = (x0 + x1) / 2, z0 = -11, z1 = 0, zm = -5.5, y0 = L.CT, y1 = L.CT + 4.3, rise = 5.2, o = 0.5;
    M.ink(INK.wall, SURF.plaster, 0.04); B(x0, x1, y0, y1, z0, z1, 0.95, 3);
    M.ink(INK.trim, SURF.plain, 0.03); B(x0 - o, x1 + o, y1, y1 + 0.4, z0 - o, z1 + o); if (fine) for (const xx of [x0 + 0.5, x1 - 0.5]) B(xx - 0.4, xx + 0.4, y0 + 1.0, y1, z1, z1 + 0.16, 0.95, 3);
    for (let k = 0; k < 2; k++) { const x = xm + (k - 0.5) * 5; pane(lit(20 + (e > 0 ? 1 : 0), k)); Q([x - 0.75, y0 + 1.5, z1 + 0.05], [x + 0.75, y0 + 1.5, z1 + 0.05], [x + 0.75, y0 + 3.3, z1 + 0.05], [x - 0.75, y0 + 3.3, z1 + 0.05], [0, 0, 1]); fan(x, y0 + 3.3, 0.75, z1 + 0.05, 1, fine ? 6 : 3);
      if (fine) { M.ink(INK.trim, SURF.plain, 0.03); ring(x, y0 + 3.3, 0.75, 0.97, z1 + 0.12, 1, 6); for (const q of [-1, 1]) B(x + q * 0.86 - 0.1, x + q * 0.86 + 0.1, y0 + 1.5, y0 + 3.3, z1, z1 + 0.14); B(x - 1.0, x + 1.0, y0 + 1.3, y0 + 1.5, z1, z1 + 0.2); } }
    { const sx = e > 0 ? x1 : x0; pane(lit(22, e)); Q([sx + e * 0.05, y0 + 1.5, zm - 0.75], [sx + e * 0.05, y0 + 1.5, zm + 0.75], [sx + e * 0.05, y0 + 3.6, zm + 0.75], [sx + e * 0.05, y0 + 3.6, zm - 0.75], [e, 0, 0]); }
    const ya = y1 + 0.4, ap = [xm, ya + rise, zm], c = [[x0 - o, ya, z1 + o], [x1 + o, ya, z1 + o], [x1 + o, ya, z0 - o], [x0 - o, ya, z0 - o]];
    M.ink(INK.tile, SURF.stone, 0.1); T(c[0], c[1], ap, [0, 1, 1]); T(c[2], c[3], ap, [0, 1, -1]); M.ink(INK.tile2, SURF.stone, 0.1); T(c[1], c[2], ap, [1, 1, 0]); T(c[3], c[0], ap, [-1, 1, 0]);
    M.ink(INK.gold, SURF.plain, 0.03); M.drum(xm, ya + rise - 0.1, zm, 0.22, 0.05, 0.5, 6, false, 1); M.ink(INK.iron, SURF.plain, 0.02); B(xm - 0.03, xm + 0.03, ya + rise + 0.3, ya + rise + 2.2, zm - 0.03, zm + 0.03);
    solid(x0, x1, z0, z1, y0, y1 + 0.4); const hx = (x1 - x0) / 2 + o, hzz = 5.5 + o;
    floor(x0 - o, x1 + o, z0 - o, z1 + o, (lx, lz) => A + ya + rise * Math.max(0, 1 - Math.max(Math.abs(lx) / hx, Math.abs(lz) / hzz)));
    for (let k = 1; k <= 3; k++) { const f = k / 4; solid(xm - hx * (1 - f), xm + hx * (1 - f), zm - hzz * (1 - f), zm + hzz * (1 - f), ya, ya + rise * f - 0.15); }
  }
  return { hl, D, top: A + top, W };
}

/* ---------------- the bell tower ----------------
   T: { x, z, y: the ground; hw: half its width; top: its top floor over the ground (34) }. The stair is on its north
   face (-z): flights of iron, each the face's width, going up and back in two lanes, the last one shorter so that
   its head is at the top floor's edge */
export const BELL = { belfry: 28.2, lanes: [0.7, 1.9, 3.1], run: 9, last: 7.6 };
export function tower(M, zone, Tw, fine) {
  const K = tools(M), { Q, B, arch, ring, fan } = K, A = Tw.y, hw = Tw.hw, Bf = BELL.belfry, top = Tw.top, x = Tw.x, z = Tw.z;
  const solid = (x0, x1, z0, z1, y0, y1) => zone && zone.box(x + (x0 + x1) / 2, z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, A + y0, A + y1);
  const floor = (x0, x1, z0, z1, y, high = false) => zone && zone.floor(x + (x0 + x1) / 2, z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, typeof y === 'function' ? y : A + y, high);
  const STAGE = [0, LV.T1, 14.2, 21.2, Bf], sp = Bf + 2.9, ar = 1.45, cap = 33.0;
  for (let f = 0; f < 4; f++) {
    M.at(x, A, z, f * Math.PI / 2);
    /* the shaft: a banded foot as the office's, then three stages of plain wall between corner strips and courses */
    M.ink(INK.ground, SURF.slab, 0.05); Q([-hw, 0, hw], [hw, 0, hw], [hw, STAGE[1], hw], [-hw, STAGE[1], hw], [0, 0, 1], 0.8, 0.8, 1, 1);
    M.ink(f % 2 ? INK.wall : INK.wall2, SURF.plaster, 0.04); Q([-hw, STAGE[1], hw], [hw, STAGE[1], hw], [hw, Bf, hw], [-hw, Bf, hw], [0, 0, 1], 0.9, 0.9, 1, 1);
    M.ink(INK.trim, SURF.plain, 0.03); for (let s = 1; s < 5; s++) B(-hw - 0.16, hw + 0.16, STAGE[s] - 0.02, STAGE[s] + 0.32, hw, hw + 0.16);
    if (fine) for (const e of [-1, 1]) B(e * (hw - 0.4) - 0.42, e * (hw - 0.4) + 0.42, STAGE[1] + 0.32, Bf, hw, hw + 0.14, 0.95, 3);
    /* a slit in each of the two lower stages, and a great round window in the third, lit */
    for (let s = 1; s < 3; s++) { const y0 = STAGE[s] + 2.0; M.ink(roll(77, f, s) < 0.6 ? 0x2a2620 : INK.glass, roll(77, f, s) < 0.6 ? SURF.window : SURF.plain, 0.02); B(-0.3, 0.3, y0, y0 + 2.4, hw, hw + 0.04); fan(0, y0 + 2.4, 0.3, hw + 0.04, 1, 4);
      if (fine) { M.ink(INK.trim, SURF.plain, 0.03); B(-0.55, 0.55, y0 - 0.2, y0, hw, hw + 0.2); for (const e of [-1, 1]) B(e * 0.42 - 0.1, e * 0.42 + 0.1, y0, y0 + 2.4, hw, hw + 0.14); ring(0, y0 + 2.4, 0.3, 0.52, hw + 0.14, 1, 4); } }
    { const yc = (STAGE[3] + Bf) / 2 + 0.1, R = 1.9; M.ink(0x2a2620, SURF.window, 0.02); fan(0, yc, R, hw + 0.05, 1, fine ? 16 : 8, false); M.ink(INK.trim, SURF.plain, 0.03); ring(0, yc, R, R + 0.34, hw + 0.12, 1, fine ? 16 : 8, false);
      if (fine) { M.ink(INK.iron, SURF.plain, 0.02); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, c = Math.cos(a) * R, s = Math.sin(a) * R; Q([-c - 0.03, yc - s, hw + 0.08], [-c + 0.03, yc - s, hw + 0.08], [c + 0.03, yc + s, hw + 0.08], [c - 0.03, yc + s, hw + 0.08], [0, 0, 1]); } ring(0, yc, R * 0.45, R * 0.45 + 0.07, hw + 0.08, 1, 12, false); } }
    if (f === 1) { M.ink(INK.oak, SURF.wood, 0.08); B(-0.85, 0.85, 0, 2.7, hw, hw + 0.08, 0.8); fan(0, 2.7, 0.85, hw + 0.08, 1, 5); if (fine) { M.ink(INK.trim, SURF.plain, 0.03); for (const e of [-1, 1]) B(e * 1.0 - 0.14, e * 1.0 + 0.14, 0, 2.7, hw, hw + 0.2); ring(0, 2.7, 0.85, 1.15, hw + 0.2, 1, 5); } }
    /* the open stage: two round arches a face, between corner piers */
    M.ink(INK.wall, SURF.slab, 0.04);
    for (const e of [-1, 1]) { const xc = e * 1.95; arch(xc, ar, sp, cap, hw, 1, fine ? 8 : 4, 1.0, 0.9); if (fine) { M.ink(INK.wall2, SURF.slab, 0.04); arch(xc, ar, sp, cap, hw - 1, -1, 6, 0, 0.7); M.ink(INK.trim, SURF.plain, 0.03); ring(xc, sp, ar, ar + 0.26, hw + 0.07, 1, 8); B(xc - ar, xc + ar, Bf + 0.95, Bf + 1.08, hw - 0.3, hw - 0.1); for (let k = 0; k < 6; k++) B(xc - ar + 0.25 + k * 0.48 - 0.06, xc - ar + 0.25 + k * 0.48 + 0.06, Bf, Bf + 0.95, hw - 0.26, hw - 0.14); M.ink(INK.wall, SURF.slab, 0.04); } }
    for (const [x0, x1] of [[-hw, -3.4], [-0.5, 0.5], [3.4, hw]]) { B(x0, x1, Bf, cap, hw - 1, hw, 0.9, 3); if (fine) { M.ink(INK.trim, SURF.plain, 0.03); B(x0 - 0.06, x1 + 0.06, sp - 0.28, sp, hw - 1, hw + 0.08); M.ink(INK.wall, SURF.slab, 0.04); } }
    /* the cornice, on blocks, and the wall of the top floor, with a pinnacle at each corner */
    M.ink(INK.trim, SURF.plain, 0.03); B(-hw - 0.3, hw + 0.3, cap, cap + 0.3, hw - 0.2, hw + 0.3); B(-hw - 0.62, hw + 0.62, cap + 0.3, cap + 0.62, hw - 0.2, hw + 0.62);
    if (fine) { M.ink(INK.wall2, SURF.plain, 0.03); for (let k = -4; k <= 4; k++) B(k * 1.1 - 0.14, k * 1.1 + 0.14, cap + 0.02, cap + 0.3, hw + 0.3, hw + 0.56); }
    M.ink(INK.wall, SURF.slab, 0.04); B(-hw - 0.4, hw + 0.4, cap + 0.62, top, hw - 0.2, hw + 0.4, 0.95, 2);
    const open = f === 2;   /* the north side (yaw π looks along -z) is left open where the stair's head is */
    M.ink(INK.trim, SURF.plain, 0.03);
    if (!open) { B(-hw - 0.4, hw + 0.4, top + 0.9, top + 1.04, hw - 0.02, hw + 0.4); B(-hw - 0.4, hw + 0.4, top, top + 0.12, hw - 0.02, hw + 0.4); if (fine) for (let k = -8; k <= 8; k++) B(k * 0.52 - 0.07, k * 0.52 + 0.07, top + 0.12, top + 0.9, hw + 0.12, hw + 0.26); else B(-hw, hw, top + 0.12, top + 0.9, hw + 0.15, hw + 0.23); }
    else for (const [x0, x1] of [[-3.0, hw + 0.4]]) { B(x0, x1, top + 0.9, top + 1.04, hw - 0.02, hw + 0.4); B(x0, x1, top, top + 0.12, hw - 0.02, hw + 0.4); if (fine) for (let xx = x0 + 0.5; xx < x1; xx += 0.52) B(xx - 0.07, xx + 0.07, top + 0.12, top + 0.9, hw + 0.12, hw + 0.26); }
    B(hw - 0.3, hw + 0.4, top, top + 1.5, hw - 0.3, hw + 0.4, 0.95, 2); M.drum(hw + 0.05, top + 1.5, hw + 0.05, 0.42, 0, 2.2, 4, false, 1);
  }
  M.at(x, A, z, 0);
  /* the open stage's floor and its ceiling; the bell on its beam */
  M.ink(INK.floor, SURF.slab, 0.05); Q([-hw, Bf, -hw], [-hw, Bf, hw], [hw, Bf, hw], [hw, Bf, -hw], [0, 1, 0]); M.ink(INK.shade, SURF.plain, 0.05); Q([-hw, cap, -hw], [-hw, cap, hw], [hw, cap, hw], [hw, cap, -hw], [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
  M.ink(INK.oak2, SURF.wood, 0.08); B(-hw + 1, hw - 1, Bf + 4.0, Bf + 4.3, -0.18, 0.18); M.ink(INK.bronze, SURF.plain, 0.06); M.drum(0, Bf + 1.7, 0, 1.3, 1.02, 0.5, fine ? 12 : 8, false, 0.8).drum(0, Bf + 2.2, 0, 1.02, 0.62, 1.2, fine ? 12 : 8, false, 0.9).drum(0, Bf + 3.4, 0, 0.62, 0.3, 0.4, fine ? 12 : 8, true, 1); M.ink(INK.iron, SURF.plain, 0.02); B(-0.07, 0.07, Bf + 3.7, Bf + 4.0, -0.07, 0.07); B(-0.05, 0.05, Bf + 1.3, Bf + 2.2, -0.05, 0.05);
  /* the top floor, and on it a round lantern of eight lit slits under a lead cap, a gold ball and the Crown's pennant */
  M.ink(INK.floor, SURF.slab, 0.05); Q([-hw - 0.4, top, -hw - 0.4], [-hw - 0.4, top, hw + 0.4], [hw + 0.4, top, hw + 0.4], [hw + 0.4, top, -hw - 0.4], [0, 1, 0]);
  M.ink(INK.wall, SURF.slab, 0.04); M.drum(0, top, 0, 1.7, 1.6, 3.4, 8, false, 0.9); M.ink(INK.trim, SURF.plain, 0.03); M.drum(0, top + 3.4, 0, 1.75, 2.1, 0.3, 8, false, 1);
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), r = 1.56; M.ink(0x2a2620, SURF.window, 0.02); Q([c * r - s * 0.28, top + 0.9, s * r + c * 0.28], [c * r + s * 0.28, top + 0.9, s * r - c * 0.28], [c * r + s * 0.28, top + 2.8, s * r - c * 0.28], [c * r - s * 0.28, top + 2.8, s * r + c * 0.28], [c, 0, s]); }
  M.ink(INK.lead, SURF.plain, 0.08); M.drum(0, top + 3.7, 0, 2.1, 0.9, 2.2, 8, false, 0.85).drum(0, top + 5.9, 0, 0.9, 0, 3.4, 8, false, 0.95);
  M.ink(INK.gold, SURF.plain, 0.03); M.drum(0, top + 9.2, 0, 0.1, 0.3, 0.3, 6, false, 1).drum(0, top + 9.5, 0, 0.3, 0.05, 0.35, 6, true, 1); M.ink(INK.iron, SURF.plain, 0.02); B(-0.03, 0.03, top + 9.8, top + 12.4, -0.03, 0.03);
  if (fine) { M.ink(INK.crimson, SURF.cloth, 0.05); M.cloth([0, top + 12.3, 0], [0, top + 11.3, 0], [2.4, top + 11.55, 0], [2.4, top + 12.05, 0], 1); }
  /* the link to the office's north end */
  if (Tw.link) { M.ink(INK.ground2, SURF.slab, 0.05); B(-hw, hw, 0, LV.T1, hw, hw + Tw.link, 0.82, 2); M.ink(INK.trim, SURF.plain, 0.03); B(-hw - 0.1, hw + 0.1, LV.T1, LV.T1 + 0.3, hw, hw + Tw.link); solid(-hw, hw, hw, hw + Tw.link, 0, LV.T1 + 0.3); floor(-hw, hw, hw, hw + Tw.link, LV.T1 + 0.3); }

  /* what is solid */
  solid(-hw, hw, -hw, hw, 0, Bf - 0.4); floor(-hw, hw, -hw, hw, Bf);
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) solid(ex * hw - (ex > 0 ? 1.1 : 0), ex * hw + (ex > 0 ? 0 : 1.1), ez * hw - (ez > 0 ? 1.1 : 0), ez * hw + (ez > 0 ? 0 : 1.1), Bf - 0.4, cap);
  for (const e of [-1, 1]) { solid(-0.5, 0.5, e * hw - (e > 0 ? 1 : 0), e * hw + (e > 0 ? 0 : 1), Bf, cap); solid(e * hw - (e > 0 ? 1 : 0), e * hw + (e > 0 ? 0 : 1), -0.5, 0.5, Bf, cap);
    solid(-hw, hw, e * hw - (e > 0 ? 1 : 0), e * hw + (e > 0 ? 0 : 1), sp + ar - 0.1, cap); solid(e * hw - (e > 0 ? 1 : 0), e * hw + (e > 0 ? 0 : 1), -hw, hw, sp + ar - 0.1, cap);
    solid(-hw, hw, e * (hw - 0.2) - 0.1, e * (hw - 0.2) + 0.1, Bf, Bf + 1.08); solid(e * (hw - 0.2) - 0.1, e * (hw - 0.2) + 0.1, -hw, hw, Bf, Bf + 1.08); }
  zone && zone.circle(x, z, 1.3, A + Bf + 1.7, A + Bf + 4.3);
  solid(-hw - 0.4, hw + 0.4, -hw - 0.4, hw + 0.4, cap, top - 0.4); floor(-hw - 0.62, hw + 0.62, -hw - 0.62, hw + 0.62, cap + 0.62); floor(-hw - 0.4, hw + 0.4, -hw - 0.4, hw + 0.4, top);
  for (const [x0, x1, z0, z1] of [[-hw - 0.4, hw + 0.4, hw, hw + 0.4], [hw, hw + 0.4, -hw - 0.4, hw + 0.4], [-hw - 0.4, -hw, -hw - 0.4, hw + 0.4], [-hw - 0.4, 3.0, -hw - 0.4, -hw]]) { solid(x0, x1, z0, z1, top, top + 1.04); floor(x0, x1, z0, z1, top + 1.04); }
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) { solid(ex * (hw + 0.05) - 0.36, ex * (hw + 0.05) + 0.36, ez * (hw + 0.05) - 0.36, ez * (hw + 0.05) + 0.36, top, top + 2.6); }
  if (zone) { zone.circle(x, z, 1.7, A + top, A + top + 3.7); zone.circle(x, z, 1.2, A + top + 3.6, A + top + 5.9); zone.circle(x, z, 0.45, A + top + 5.8, A + top + 8.6);
    const f = zone.floor(x, z, 2.1, 2.1, 0, (lx, lz) => { const d = Math.hypot(lx, lz); return A + top + (d > 0.9 ? 3.7 + 2.2 * (2.1 - d) / 1.2 : 5.9 + 3.4 * (0.9 - d) / 0.9); }); f.in = (lx, lz) => Math.hypot(lx, lz) <= 2.1; }

  /* ---- the iron stair on the north face ---- */
  const N = 6, per = Bf / 5, zl = (lane) => -hw - (BELL.lanes[lane] + BELL.lanes[lane + 1]) / 2, w = 0.6, flights = [];
  for (let k = 0; k < N; k++) {
    const dir = k % 2 ? 1 : -1, lane = k % 2, y0 = k * per, y1 = k === N - 1 ? top : (k + 1) * per, run = k === N - 1 ? BELL.last : BELL.run, xs = -dir * hw, xe = xs + dir * run, zc = zl(lane);
    flights.push({ xs, xe, y0, y1, zc, dir });
    if (fine) {
      const nt = Math.round((y1 - y0) / 0.21), dx = (xe - xs) / nt, dy = (y1 - y0) / nt;
      M.ink(INK.iron, SURF.plain, 0.03); for (let i = 0; i < nt; i++) B(Math.min(xs + dx * i, xs + dx * (i + 1)), Math.max(xs + dx * i, xs + dx * (i + 1)), y0 + dy * (i + 1) - 0.04, y0 + dy * (i + 1), zc - w, zc + w, 1);
      for (const e of [-1, 1]) { const zz = zc + e * w; Q([xs, y0 - 0.25, zz], [xe, y1 - 0.25, zz], [xe, y1 + 0.02, zz], [xs, y0 + 0.02, zz], [0, 0, e]); Q([xs, y0 - 0.25, zz], [xe, y1 - 0.25, zz], [xe, y1 + 0.02, zz], [xs, y0 + 0.02, zz], [0, 0, -e]);
        Q([xs, y0 + 1.0, zz], [xe, y1 + 1.0, zz], [xe, y1 + 1.06, zz], [xs, y0 + 1.06, zz], [0, 0, e]); Q([xs, y0 + 1.0, zz], [xe, y1 + 1.0, zz], [xe, y1 + 1.06, zz], [xs, y0 + 1.06, zz], [0, 0, -e]);
        for (let i = 0; i <= 6; i++) { const u = i / 6, px = xs + (xe - xs) * u, py = y0 + (y1 - y0) * u; B(px - 0.025, px + 0.025, py, py + 1.0, zz - 0.025, zz + 0.025); } }
    } else { M.ink(INK.iron, SURF.plain, 0.03); Q([xs, y0, zc - w], [xs, y0, zc + w], [xe, y1, zc + w], [xe, y1, zc - w], [0, 1, 0]); Q([xs, y0, zc - w], [xs, y0, zc + w], [xe, y1, zc + w], [xe, y1, zc - w], [0, -1, 0]); }
    floor(Math.min(xs, xe), Math.max(xs, xe), zc - w, zc + w, (lx) => A + y0 + (y1 - y0) * Math.max(0, Math.min(1, (dir * lx + run / 2) / run)), k > 0);   /* the first is stepped onto from the ground */
    /* the landing at its head: at a corner, the width of both lanes; the last one at the top floor's edge */
    const lastOne = k === N - 1, lx0 = lastOne ? xe : xe, lx1 = xe + dir * 1.4, z0 = -hw - BELL.lanes[2], z1 = lastOne ? -hw - 0.3 : -hw - BELL.lanes[0];
    M.ink(INK.iron, SURF.plain, 0.03); B(Math.min(lx0, lx1), Math.max(lx0, lx1), y1 - 0.06, y1, z0, z1, 1);
    floor(Math.min(lx0, lx1), Math.max(lx0, lx1), z0, z1, y1, true);
    if (fine) { /* a rail round the landing's outer sides, and brackets back to the wall */
      const ox = lx1, a = Math.min(lx0, lx1), b = Math.max(lx0, lx1); B(a, b, y1 + 1.0, y1 + 1.06, z0 - 0.03, z0 + 0.03); for (let i = 0; i <= 3; i++) B(a + (b - a) * i / 3 - 0.025, a + (b - a) * i / 3 + 0.025, y1, y1 + 1.0, z0 - 0.025, z0 + 0.025);
      if (!lastOne) { B(ox - 0.03, ox + 0.03, y1 + 1.0, y1 + 1.06, z0, z1); for (let i = 0; i <= 3; i++) B(ox - 0.025, ox + 0.025, y1, y1 + 1.0, z0 + (z1 - z0) * i / 3 - 0.025, z0 + (z1 - z0) * i / 3 + 0.025); }
      for (const bx of [a + 0.1, b - 0.1]) Q([bx, y1 - 0.06, z0], [bx, y1 - 0.06, -hw], [bx, y1 - 1.6, -hw], [bx, y1 - 0.2, z0], [1, 0, 0]), Q([bx, y1 - 0.06, z0], [bx, y1 - 0.06, -hw], [bx, y1 - 1.6, -hw], [bx, y1 - 0.2, z0], [-1, 0, 0]); }
  }
  /* brackets under each flight, three, back to the wall */
  if (fine) { M.ink(INK.iron, SURF.plain, 0.03); for (const F of flights) for (const u of [0.2, 0.5, 0.8]) { const px = F.xs + (F.xe - F.xs) * u, py = F.y0 + (F.y1 - F.y0) * u - 0.25; B(px - 0.05, px + 0.05, py - 0.1, py, F.zc - w, -hw); } }
  return { flights, belfry: A + Bf, top: A + top, foot: [x + hw + 0.3, z - hw - (BELL.lanes[0] + BELL.lanes[1]) / 2] };
}
