/* global THREE */
// Hodge's house by the ring fort, and Dorcas's stall against it (Session 3964). Michael, 28 Dec 2026, of the tent he had: "His camp should have a more permanent
// structure." He has kept the old stone company for nine years, a few weeks at a time, and this is what one man builds in nine years of that:
//   the back     is not his. A stretch of the fort's oldest wall stands out here in the grass (as world/harefort.js draws it, but whole), and he has built on to it
//   the house    three walls of field stone laid dry, thicker at the foot, a turf roof on poles, a door of ship's boards from the herring boat, one small window with a
//                shutter, and a chimney at the north end. One room: a hearth, a box bed, a table to sort letters on, nine notches on a beam. You can go in
//   the stall    leans on its south end, as tall as she is and open to the fire: straw, a rack of hay, water, and her tack on its pegs
//   the post     its mark over the door (game's own: a horn, on the guild's blue), and a letter box by the path, that anybody could reach
// Everything is measured from `TENT`, the level ground world/harefort.js keeps for him: `u` east of it, `w` south. Solid as it is drawn. It is put by with him,
// so its floors are asked each time whether they are there. Every size is a first guess.
import { TENT } from './harefort.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { shelter } from './shelter.js';
import { SURF } from './kit.js';
import { G, say } from '../game/ctx.js';
import { addSpot } from '../game/play.js';
import { postHorn } from './postmark.js';
import { damp, rng } from '../core/util.js';

/* the house's outside, its walls, how high they stand and the roof on them; the door and the window, along its east wall; the stall south of it */
export const HOUSE = { u0: -5.7, u1: -1.1, w0: -2.9, w1: 3.5, th: 0.5, high: 2.1, rise: 1.45, floor: 0.12, door: [-0.05, 1.0], window: [1.95, 2.6, 0.95, 1.5] };
export const STALL = { u0: -5.7, u1: -1.5, w1: 7.7, back: 2.75, front: 3.45 };
const at = (u, w) => [TENT.x + u, TENT.z + w], GREY = [0x7d786c, 0x86806f, 0x716d63, 0x8a8474, 0x6b685f], OLD = [0x7d7a70, 0x6f6e66, 0x86827a, 0x66655f], WOOD = 0x6b5338, DARK = 0x4a3a2a, STRAW = 0x9c8748;

export function buildHouse(M, g, solid, fires, smokes, on) {
  const Z = Zones.vale, R = rng('hodge:house'), H = HOUSE, S = STALL, pick = (a) => a[Math.floor(R() * a.length)], h = (u, w) => heightAt(...at(u, w));
  let F = -1e9; for (let u = H.u0; u <= H.u1; u += 0.5) for (let w = H.w0; w <= H.w1; w += 0.5) F = Math.max(F, h(u, w)); F += H.floor;
  const frame = () => M.at(TENT.x, F, TENT.z), box = (u, y, w, hu, hy, hw, yaw = 0, foot = 0.86) => M.box(u, y, w, hu, hy, hw, yaw, foot);
  /* solid from y0 to y1 over his floor; and a floor to stand on, there only while he is */
  const wall = (u0, w0, u1, w1, y0, y1) => solid.push(Z.box(...at((u0 + u1) / 2, (w0 + w1) / 2), (u1 - u0) / 2, (w1 - w0) / 2, 0, F + y0, F + y1));
  const floor = (u0, w0, u1, w1, y) => { const f = typeof y === 'function' ? y : () => y; Z.floor(...at((u0 + u1) / 2, (w0 + w1) / 2), (u1 - u0) / 2, (w1 - w0) / 2, 0, (a, b) => (on() ? F + f(a + (u0 + u1) / 2, b + (w0 + w1) / 2) : -1e9)); };
  frame();

  /* ---- a piece of dry stone wall: a core, and the stones of it course by course, each a hair in or out, on both faces and at a bare end */
  const stones = (u0, w0, u1, w1, y0, y1, hard = true) => {
    const along = u1 - u0 > w1 - w0, L = along ? u1 - u0 : w1 - w0, th = along ? w1 - w0 : u1 - u0, cu = (u0 + u1) / 2, cw = (w0 + w1) / 2;
    M.ink(0x3a372f, SURF.plain, 0.04); box(cu, (y0 + y1) / 2, cw, (u1 - u0) / 2 - 0.055, (y1 - y0) / 2 - 0.03, (w1 - w0) / 2 - 0.055, 0, 1);
    for (let y = y0; y < y1 - 0.03;) { const t = Math.min(y1 - y, R.range(0.13, 0.23)); let a = 0; while (a < L - 0.02) { let l = Math.min(L - a, R.range(0.22, 0.55)); if (L - a - l < 0.14) l = L - a; const m = (along ? u0 : w0) + a + l / 2, o = R.range(-0.012, 0.022);
      M.ink(pick(GREY), SURF.slab, 0.16); const f = R.range(0.9, 0.97), r = R.range(-0.006, 0.006); if (along) box(m, y + t / 2, cw, l / 2 - 0.007, t / 2 - 0.005, th / 2 + o, r, f); else box(cu, y + t / 2, m, th / 2 + o, t / 2 - 0.005, l / 2 - 0.007, r, f); a += l; } y += t; }
    if (hard) wall(u0, w0, u1, w1, y0, y1);
  };

  /* ---- the oldest wall: great slabs shoulder to shoulder, running out past the house at both ends, the last of them down */
  for (let w = -4.3, i = 0; w < 8.6; i++) { const l = 1.25 + 0.4 * R(), t = 0.3 + 0.06 * R(), y1 = i === 0 ? 1.25 : 2.5 + 0.55 * R(), y0 = h(-6.1, w + l / 2) - F - 0.6; for (let y = y0, k = 0; y < y1 - 0.05; k++) { const hh = Math.min(y1 - y, R.range(0.62, 0.95)), n = k % 2 ? 2 : 1; for (let q = 0; q < n; q++) { const o = R.range(-0.035, 0.035); M.ink(pick(OLD), SURF.slab, 0.16); box(-6.06 + o, y + hh / 2, w + l * (q + 0.5) / n, t - Math.abs(o), hh / 2 - 0.008, l / n / 2 - 0.012, R.range(-0.012, 0.012), R.range(0.9, 0.96)); } y += hh; } M.ink(0x4a5a2c, SURF.cloth, 0.12); for (let q = 0; q < 14; q++) box(-6.06 + R.range(-0.22, 0.22), y1 + 0.012, w + R.range(0.1, l - 0.1), R.range(0.05, 0.14), 0.02, R.range(0.06, 0.18), R.range(0, 3)); wall(-6.06 - t, w, -6.06 + t, w + l, y0 - 0.4, y1); w += l; }
  { const y = h(-5.4, 9.9) - F; M.ink(OLD[1], SURF.block, 0.14); box(-5.4, y + 0.12, 9.9, 1.3, 0.28, 0.62, 0.35, 0.95); solid.push(Z.box(...at(-5.4, 9.9), 1.3, 0.62, 0.35, F + y - 1, F + y + 0.4)); }

  /* ---- the house's three walls, and the floor of flags in them */
  const T = H.th, [d0, d1] = H.door, [n0, n1, ny0, ny1] = H.window, foot = -0.75, iu0 = H.u0, iu1 = H.u1 - T, iw0 = H.w0 + T, iw1 = H.w1 - T, e = H.high;
  stones(H.u0, H.w0, H.u1, iw0, foot, e); stones(H.u0, iw1, H.u1, H.w1, foot, e);
  stones(iu1, iw0, H.u1, d0, foot, e); stones(iu1, d1, H.u1, n0, foot, e); stones(iu1, n1, H.u1, iw1, foot, e); stones(iu1, n0, H.u1, n1, foot, ny0); stones(iu1, n0, H.u1, n1, ny1 + 0.12, e); stones(iu1, d0, H.u1, d1, foot, -0.04, false);
  /* the lintels: one long stone over the door, a plank over the window */
  M.ink(0x6d6a60, SURF.block, 0.08); box((iu1 + H.u1) / 2, 2.02, (d0 + d1) / 2, T / 2 + 0.03, 0.085, (d1 - d0) / 2 + 0.28); wall(iu1, d0, H.u1, d1, 1.94, e); M.ink(DARK, SURF.wood, 0.1); box((iu1 + H.u1) / 2, ny1 + 0.06, (n0 + n1) / 2, T / 2 + 0.02, 0.06, (n1 - n0) / 2 + 0.16);
  const NF = [6, 7], fu = (iu1 - iu0) / NF[0], fw = (iw1 - iw0) / NF[1]; for (let i = 0; i < NF[0]; i++) for (let k = 0; k < NF[1]; k++) { M.ink(pick([0x6f6a60, 0x7a7468, 0x66625a]), SURF.slab, 0.1); box(iu0 + (i + 0.5) * fu, -0.055, iw0 + (k + 0.5) * fw, fu / 2 - 0.007, 0.055 + 0.003 * R(), fw / 2 - 0.007, 0, 1); }
  M.ink(0x6f6a60, SURF.slab, 0.06); box(H.u1 - T / 2 + 0.1, -0.05, (d0 + d1) / 2, T / 2 + 0.16, 0.06, (d1 - d0) / 2 + 0.02); floor(iu0, iw0, iu1, iw1, 0); floor(iu1, d0, H.u1 + 0.26, d1, 0.01);

  /* ---- the roof: poles, and turf on them as thick as a hand's length, the grass still growing. Ridge north and south */
  const cu = (H.u0 - 0.35 + H.u1 + 0.35) / 2, hw = (H.u1 - H.u0) / 2 + 0.35, z0 = H.w0 - 0.28, z1 = H.w1 + 0.12, up = (u) => e + H.rise * (1 - Math.abs(u - cu) / hw), th = 0.2, NU = 12, NW = 18;
  for (let k = 0; k < NW; k++) for (let i = 0; i < NU; i++) { const u0 = cu - hw + i / NU * 2 * hw, u1 = u0 + 2 * hw / NU, a = z0 + k / NW * (z1 - z0), b = z0 + (k + 1) / NW * (z1 - z0), wob = (u, w) => up(u) + th + 0.05 * Math.sin(u * 2.3 + w * 1.7) * Math.sin(w * 1.1 + 1); M.ink(pick([0x4d5a30, 0x525f33, 0x4a562d, 0x586236]), SURF.plain, 0.05).quad([u0, wob(u0, b), b], [u1, wob(u1, b), b], [u1, wob(u1, a), a], [u0, wob(u0, a), a]); }
  M.ink(0x4a3c28, SURF.thatch, 0.08); for (const s of [-1, 1]) { const u = cu + s * hw, p = [[u, up(u), z0], [u, up(u), z1], [u, up(u) + th + 0.03, z1], [u, up(u) + th + 0.03, z0]]; s > 0 ? M.quad(p[1], p[0], p[3], p[2]) : M.quad(...p); }
  for (const [w, s] of [[z0, -1], [z1, 1]]) for (const k of [-1, 1]) { const a = [cu, up(cu), w], b = [cu + k * hw, e, w], q = [[a[0], a[1], w], [b[0], b[1], w], [b[0], b[1] + th + 0.03, w], [a[0], a[1] + th + 0.03, w]]; k * s > 0 ? M.quad(...q) : M.quad(q[1], q[0], q[3], q[2]); }
  M.ink(0x3c3022, SURF.thatch, 0.06); for (const s of [-1, 1]) { const a = [cu, up(cu), z0], b = [cu, up(cu), z1], c = [cu + s * hw, e, z1], d = [cu + s * hw, e, z0]; s > 0 ? M.quad(a, d, c, b) : M.quad(d, a, b, c); }
  M.ink(DARK, SURF.wood, 0.1); for (let w = z0 + 0.35; w < z1; w += 0.95) for (const s of [-1, 1]) { const a = 0.05, d = 0.11, u1 = cu + s * hw, y0 = up(cu), P = (u, y, z) => [u, y, w + z], T0 = [cu, y0], T1 = [u1, e], B0 = [cu, y0 - d], B1 = [u1, e - d]; const q = [[P(...B0, -a), P(...B1, -a), P(...B1, a), P(...B0, a)], [P(...B0, a), P(...B1, a), P(...T1, a), P(...T0, a)], [P(...B1, -a), P(...B0, -a), P(...T0, -a), P(...T1, -a)]]; for (const f of q) s > 0 ? M.quad(...f, 0.8, 0.8, 0.8, 0.8) : M.quad(f[1], f[0], f[3], f[2], 0.8, 0.8, 0.8, 0.8); } box(cu, up(cu) - 0.14, (z0 + z1) / 2, 0.07, 0.08, (z1 - z0) / 2 - 0.05);
  /* tufts along the ridge and the eaves, and ox-eye daisies that seeded themselves */
  for (let i = 0; i < 900; i++) { const u = i < 200 ? cu + R.range(-0.5, 0.5) : cu + (i % 2 ? 1 : -1) * R.range(0.3, hw - 0.03), w = R.range(z0 + 0.05, z1 - 0.05), y = up(u) + th - 0.03, l = R.range(0.14, 0.32); M.ink(pick([0x55652f, 0x626f39, 0x4d5c2b]), SURF.cloth, 0.15); for (let j = 0; j < 3; j++) { const q = j * 2.1 + i; M.tri([u - 0.03, y, w], [u + 0.03, y, w], [u + Math.cos(q) * 0.1, y + l, w + Math.sin(q) * 0.1], 0.7, 0.7, 1); } if (i % 23 === 0) M.ink(0xe8e4d2, SURF.plain, 0.04).box(u, y + l, w, 0.03, 0.012, 0.03); }
  /* the gable ends under it, of the same stones, in steps */
  for (const [w0, w1] of [[H.w0, iw0], [iw1, H.w1]]) for (let i = 0; i < 5; i++) { const y0 = e + i * H.rise / 5, half = hw * (1 - (i + 0.92) / 5) - 0.02; if (half > 0.12) stones(cu - half, w0 + 0.04, cu + half, w1 - 0.04, y0, y0 + H.rise / 5, false); }
  /* it is solid in steps under the slope, and is stood on along it */
  for (let i = 0; i < 5; i++) { const a = hw * i / 5, b = hw * (i + 1) / 5, y0 = up(cu + b), y1 = up(cu + b) + th; for (const s of [-1, 1]) wall(s > 0 ? cu + a : cu - b, z0, s > 0 ? cu + b : cu - a, z1, y0, y1); } floor(cu - hw, z0, cu + hw, z1, (u) => up(u) + th);

  /* ---- the chimney: a stack at the north end, the hearth at its foot inside, a hood of clay over it, a pot, a kettle, and what is drying */
  const hu = cu, hz = iw0; stones(hu - 0.5, H.w0 - 0.42, hu + 0.5, H.w0 + 0.02, foot, 2.2); stones(hu - 0.36, H.w0 - 0.38, hu + 0.36, H.w0 + 0.22, 2.2, e + H.rise + 0.75); M.ink(0x4a463e, SURF.slab); box(hu, e + H.rise + 0.79, H.w0 - 0.08, 0.42, 0.04, 0.36);
  for (const s of [-1, 1]) { stones(hu + s * 0.72 - 0.14, hz, hu + s * 0.72 + 0.14, hz + 0.55, 0, 1.15); } M.ink(DARK, SURF.wood, 0.08); box(hu, 1.21, hz + 0.3, 0.98, 0.06, 0.32); wall(hu - 0.98, hz, hu + 0.98, hz + 0.6, 1.12, 2.0);
  { const a = 0.86, b = 0.3, y0 = 1.27, y1 = 2.35, d0_ = hz + 0.56, d1_ = hz + 0.2; M.ink(0x8f846c, SURF.plaster, 0.05).quad([hu - a, y0, d0_], [hu + a, y0, d0_], [hu + b, y1, d1_], [hu - b, y1, d1_], 0.8, 0.8, 0.6, 0.6).quad([hu + a, y0, d0_], [hu + a, y0, hz], [hu + b, y1, hz], [hu + b, y1, d1_], 0.7, 0.7, 0.5, 0.5).quad([hu - a, y0, hz], [hu - a, y0, d0_], [hu - b, y1, d1_], [hu - b, y1, hz], 0.7, 0.7, 0.5, 0.5); }
  M.ink(0x5f5a50, SURF.slab, 0.1); box(hu, 0.04, hz + 0.42, 0.8, 0.05, 0.42); M.ink(0x221d19, SURF.plaster, 0.06); box(hu, 0.6, hz + 0.02, 0.56, 0.55, 0.02); M.ink(0x2a1a10, SURF.wood).log(hu, 0.16, hz + 0.32, 0.06, 0.3, 6, 0.2).log(hu, 0.2, hz + 0.26, 0.055, 0.28, 6, 2.6); M.ink(0xff8030, SURF.ember, 0); box(hu, 0.12, hz + 0.3, 0.2, 0.04, 0.12);
  M.ink(0x2c2a27, SURF.plain); box(hu + 0.08, 0.86, hz + 0.3, 0.008, 0.28, 0.008); M.drum(hu + 0.08, 0.42, hz + 0.3, 0.13, 0.17, 0.2, 10); const [fx, fz] = at(hu, hz + 0.32); fires.push({ x: fx, y: F + 0.3, z: fz, r: 1.0, zone: 'vale' }); { const [x, z] = at(hu, H.w0 - 0.08); smokes.push({ x, y: F + e + H.rise + 0.95, z, k: 0.9, zone: 'vale' }); }

  /* ---- what is in it. The box bed in the south corner under the old stones; the table under the window; the stool by the hearth; and what a post rider hangs up */
  M.ink(WOOD, SURF.wood, 0.1); box(-4.95, 0.22, 1.95, 0.72, 0.22, 1.02); box(-4.95, 1.0, 2.96, 0.72, 1.0, 0.025); box(-4.27, 0.52, 1.95, 0.03, 0.1, 1.02); M.ink(STRAW, SURF.thatch, 0.12); box(-4.97, 0.47, 1.93, 0.66, 0.05, 0.96); M.ink(0x6b4638, SURF.cloth, 0.05); box(-4.94, 0.55, 1.65, 0.68, 0.05, 0.7, 0.02); M.ink(0x4f5a66, SURF.cloth); box(-4.9, 0.61, 1.35, 0.66, 0.025, 0.32, 0.04); M.ink(0xa8946a, SURF.cloth); box(-4.98, 0.57, 2.66, 0.42, 0.075, 0.2, 0.05); wall(-5.67, 0.93, -4.23, 2.97, -0.2, 0.6);
  M.ink(WOOD, SURF.wood, 0.08); box(-2.0, 0.76, 2.2, 0.36, 0.03, 0.62); for (const a of [-1, 1]) for (const b of [-1, 1]) box(-2.0 + a * 0.3, 0.37, 2.2 + b * 0.54, 0.035, 0.37, 0.035); wall(-2.36, 1.58, -1.64, 2.82, -0.2, 0.79);
  for (const [u, w, n] of [[-2.1, 1.8, 5], [-1.9, 2.12, 2], [-2.15, 2.4, 7]]) for (let i = 0; i < n; i++) { M.ink(i % 2 ? 0xd8caa2 : 0xe6dab6, SURF.plain, 0.06); box(u + R.range(-0.02, 0.02), 0.797 + i * 0.013, w, 0.075, 0.006, 0.1, R.range(-0.2, 0.2)); }
  M.ink(0x8a5c3c, SURF.plaster).drum(-1.82, 0.79, 2.62, 0.05, 0.04, 0.09, 8, false); M.ink(0xd8c690, SURF.plain).drum(-1.8, 0.79, 1.72, 0.022, 0.02, 0.11, 6); M.ink(0xffc060, SURF.ember, 0); box(-1.8, 0.925, 1.72, 0.01, 0.022, 0.01);
  M.ink(0x5a452e, SURF.wood, 0.1).drum(-3.0, 0, -1.05, 0.2, 0.19, 0.42, 10).drum(-2.75, 0, 1.4, 0.18, 0.16, 0.44, 9); for (const [u, w] of [[-3.0, -1.05], [-2.75, 1.4]]) solid.push(Z.circle(...at(u, w), 0.18, F - 0.5, F + 0.42));
  /* a shelf on the old stones: crocks, a loaf, a row of small carved hares, one for each year; and a coat, a bag and an odd boot under it */
  M.ink(DARK, SURF.wood); box(-5.52, 1.5, -0.6, 0.17, 0.02, 1.15); for (let i = 0; i < 9; i++) { const w = -1.6 + i * 0.13; M.ink(i % 3 ? 0x8a6a45 : 0x6f5236, SURF.wood, 0.08); box(-5.46, 1.555, w, 0.05, 0.035, 0.022); box(-5.41, 1.6, w, 0.018, 0.025, 0.016); box(-5.425, 1.65, w, 0.008, 0.035, 0.012); }
  M.ink(0x8a5c3c, SURF.plaster).drum(-5.5, 1.52, -0.2, 0.08, 0.07, 0.17, 9).drum(-5.5, 1.52, 0.05, 0.06, 0.08, 0.13, 9); M.ink(0xa8692f, SURF.plain); box(-5.48, 1.57, 0.32, 0.09, 0.05, 0.13, 0.2);
  M.ink(0x4a4630, SURF.cloth, 0.05); box(-5.6, 0.98, -1.35, 0.06, 0.42, 0.2); M.ink(0x6d4a2c, SURF.cloth); box(-5.58, 0.95, -0.75, 0.07, 0.2, 0.17); M.ink(0x3c281a, SURF.cloth); box(-5.45, 0.16, -0.35, 0.05, 0.16, 0.05); box(-5.38, 0.045, -0.35, 0.12, 0.045, 0.05);
  /* the beam with nine notches in it */
  M.ink(DARK, SURF.wood, 0.05); box(cu, 2.2, 0.35, hw - 0.55, 0.07, 0.07); M.ink(0xa08058, SURF.plain, 0); for (let i = 0; i < 9; i++) box(-3.9 + i * 0.1, 2.2, 0.423, 0.012, 0.045, 0.004);
  /* the shutter, folded back; the mark of the post over the door */
  M.ink(0x5a6a78, SURF.wood, 0.08); box(H.u1 + 0.03, (ny0 + ny1) / 2, n1 + 0.32, 0.018, (ny1 - ny0) / 2, 0.3); postHorn(M, [H.u1 + 0.05, 1.62, (d1 + n0) / 2], Math.PI / 2, 0.26);

  /* ---- her stall */
  const s0 = H.w1, s1 = S.w1, SW = s1 - s0, sy = h((S.u0 + S.u1) / 2, (s0 + s1) / 2) - F, top = (u) => S.back + (S.front - S.back) * (u - S.u0) / (S.u1 - S.u0);
  M.ink(DARK, SURF.wood, 0.1); for (const [u, w] of [[S.u1, s0 + 0.12], [S.u1, s1 - 0.12], [S.u0 + 0.1, s1 - 0.12], [(S.u0 + S.u1) / 2, s1 - 0.12]]) { const y0 = h(u, w) - F - 0.5; box(u, (y0 + top(u)) / 2, w, 0.09, (top(u) - y0) / 2, 0.09); wall(u - 0.09, w - 0.09, u + 0.09, w + 0.09, y0, top(u)); }
  { const a = S.u0 - 0.15, b = S.u1 + 0.45, n = 9, q = 10; for (let k = 0; k < q; k++) for (let i = 0; i < n; i++) { const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n, w0 = s0 - 0.02 + k / q * (SW + 0.3), w1 = s0 - 0.02 + (k + 1) / q * (SW + 0.3), y = (u) => top(u) + 0.13 + 0.03 * Math.sin(u * 3 + k); M.ink(pick([0x4d5a30, 0x525f33, 0x586236]), SURF.plain, 0.05).quad([u0, y(u0), w1], [u1, y(u1), w1], [u1, y(u1), w0], [u0, y(u0), w0]); }
    for (let i = 0; i < 420; i++) { const u = R.range(a, b), w = R.range(s0 + 0.05, s1 + 0.25), y = top(u) + 0.11, l = R.range(0.12, 0.28); M.ink(pick([0x55652f, 0x626f39, 0x4d5c2b]), SURF.cloth, 0.15); for (let j = 0; j < 3; j++) { const c = j * 2.1 + i; M.tri([u - 0.03, y, w], [u + 0.03, y, w], [u + Math.cos(c) * 0.1, y + l, w + Math.sin(c) * 0.1], 0.7, 0.7, 1); } }
    M.ink(0x3c3022, SURF.wood, 0.05).quad([a, top(a), s0], [b, top(b), s0], [b, top(b), s1 + 0.28], [a, top(a), s1 + 0.28], 0.7, 0.7, 0.7, 0.7); M.ink(0x4a3c28, SURF.thatch, 0.06).quad([b, top(b), s1 + 0.28], [b, top(b), s0], [b, top(b) + 0.16, s0], [b, top(b) + 0.16, s1 + 0.28]).quad([a, top(a), s1 + 0.28], [b, top(b), s1 + 0.28], [b, top(b) + 0.16, s1 + 0.28], [a, top(a) + 0.16, s1 + 0.28]);
    M.ink(DARK, SURF.wood, 0.08); for (const u of [S.u1, (S.u0 + S.u1) / 2]) box(u, top(u) - 0.07, (s0 + s1) / 2, 0.07, 0.07, SW / 2); for (let i = 0; i < 4; i++) { const u0 = a + (b - a) * i / 4, u1 = a + (b - a) * (i + 1) / 4; wall(u0, s0, u1, s1 + 0.28, top(u0), top(u1) + 0.13); } floor(a, s0, b, s1 + 0.28, (u) => top(u) + 0.13); }
  /* its south side, boards to a hand over her saddle; straw; a manger of hay at the back, a cut log of water, the saddle's own trestle, a bridle and a brush on pegs */
  for (let i = 0; i < 9; i++) { const y = sy + 0.12 + i * 0.2; M.ink(i % 2 ? 0x6b5a44 : 0x5e4e3a, SURF.wood, 0.12); box((S.u0 + S.u1) / 2, y, s1 - 0.1, (S.u1 - S.u0) / 2, 0.092, 0.022); } wall(S.u0, s1 - 0.14, S.u1, s1 - 0.06, sy - 1, sy + 1.82);
  M.ink(0x6f5f36, SURF.thatch, 0.14); box((S.u0 + S.u1) / 2 - 0.1, sy + 0.02, (s0 + s1) / 2, (S.u1 - S.u0) / 2 - 0.15, 0.07, SW / 2 - 0.2, 0, 0.9); for (let i = 0; i < 520; i++) { const u = R.range(S.u0 + 0.2, S.u1 + (i % 7 ? 0.05 : 0.7)), w = R.range(s0 + 0.15, s1 - 0.2), on = u < S.u1 - 0.25; M.ink(pick([0xa08c50, 0x8a7642, 0xb09a5c, 0x7a683a]), SURF.plain, 0.12); box(u, on ? sy + 0.095 + 0.02 * R() : h(u, w) - F + 0.015, w, R.range(0.08, 0.2), 0.007, 0.009, R.range(0, 3.1)); }
  M.ink(WOOD, SURF.wood, 0.1); box(-5.38, sy + 0.95, 5.6, 0.28, 0.03, 0.95); box(-5.1, sy + 1.15, 5.6, 0.02, 0.2, 0.95); M.ink(0x8f8450, SURF.thatch, 0.16); box(-5.4, sy + 1.2, 5.6, 0.24, 0.2, 0.86, 0.02); wall(-5.68, 4.65, -5.08, 6.55, sy - 0.5, sy + 1.4);
  M.ink(0x5c4a36, SURF.wood, 0.1).log(-2.6, sy + 0.18, 7.2, 0.24, 0.7, 9); M.ink(0x4c5f66, SURF.plain, 0.02); box(-2.6, sy + 0.4, 7.2, 0.58, 0.03, 0.13); wall(-3.3, 6.95, -1.9, 7.45, sy - 0.5, sy + 0.44);
  M.ink(DARK, SURF.wood); box(-2.45, 1.45, s0 + 0.16, 0.03, 0.03, 0.17); box(-3.1, 1.5, s0 + 0.12, 0.025, 0.025, 0.12); box(-3.7, 1.5, s0 + 0.12, 0.025, 0.025, 0.12); M.ink(0x4a2f1c, SURF.plain); for (const [u, l] of [[-3.1, 0.55], [-3.04, 0.42], [-3.16, 0.38]]) box(u, 1.5 - l, s0 + 0.2, 0.012, l, 0.01); M.ink(0x9c7a4c, SURF.wood); box(-3.7, 1.36, s0 + 0.2, 0.09, 0.05, 0.03); M.ink(0x7a2420, SURF.cloth); box(-2.45, 1.2, s0 + 0.2, 0.2, 0.28, 0.02);

  /* ---- the letter box, by the path, at the height of a hand: a post, a little roof, a slot, and the mark */
  { const [u, w] = [3.7, -4.7], y = h(u, w) - F; M.ink(0x54432f, SURF.wood, 0.08); box(u, y + 0.5, w, 0.06, 0.7, 0.06); M.ink(0x465877, SURF.wood, 0.05); box(u, y + 1.32, w, 0.19, 0.22, 0.16); M.ink(0x15120e, SURF.plain, 0); box(u + 0.192, y + 1.44, w, 0.003, 0.014, 0.1); M.ink(0x7b7052, SURF.wood, 0.08).roof(u, y + 1.55, w, 0.27, 0.24, 0.14, Math.PI / 2, 0x54432f, 0.03); postHorn(M, [u + 0.2, y + 1.27, w], Math.PI / 2, 0.1, false); solid.push(Z.box(...at(u, w), 0.19, 0.16, 0, F + y - 1, F + y + 1.6)); }

  /* ---- where the rain does not come */
  { const [x, z] = at(cu, (z0 + z1) / 2), [sx, sz] = at((S.u0 + S.u1) / 2 + 0.15, (s0 + s1) / 2 + 0.15); shelter({ id: 'hodge:house', zone: 'vale', kind: 'thatch', x, z, hx: hw, hz: (z1 - z0) / 2, top: F + e, rise: H.rise, ridge: 'z', floor: F - 0.6 }); shelter({ id: 'hodge:stall', zone: 'vale', kind: 'thatch', x: sx, z: sz, hx: (S.u1 - S.u0) / 2 + 0.3, hz: SW / 2 + 0.15, top: F + S.back, floor: F - 1, open: true }); }
  return F;
}

/* the door: boards off the herring boat, still painted, hung on the north jamb and opening in. Drawn by itself, for it moves */
export function hangDoor(Mesher, g, solid, F, on) {
  const H = HOUSE, [d0, d1] = H.door, w = d1 - d0 - 0.04, u = H.u1 - H.th + 0.06, M = new Mesher(39641), L = new THREE.Group(), Z = Zones.vale, D = { open: true, k: 1 };
  for (let i = 0; i < 5; i++) M.ink([0x5a6a78, 0x4f5f6c, 0x7a4a3a, 0x5a6a78, 0x6a6a5c][i], SURF.wood, 0.1).box(0, 0.98, (i + 0.5) * w / 5, 0.025, 0.93, w / 10 - 0.004); M.ink(DARK, SURF.wood); for (const y of [0.4, 1.55]) M.box(-0.04, y, w / 2, 0.02, 0.06, w / 2 - 0.03); M.ink(0x2c2a27, SURF.plain).box(0.04, 1.0, w - 0.12, 0.02, 0.06, 0.012);
  const m = M.mesh('hodge:door'); L.add(m); const [x, z] = at(u, d0 + 0.02); L.position.set(x, F, z); g.add(L);
  const shut = Z.box(...at(u, (d0 + d1) / 2), 0.04, w / 2, 0, F - 0.3, F + 1.94), back = Z.box(...at(u - w / 2, d0 + 0.05), w / 2, 0.04, 0, F - 0.3, F + 1.94);
  D.set = (o) => { D.open = o; const there = on(); shut.dead = !there || o; back.dead = !there || !o; }; D.tick = (dt) => { D.k = damp(D.k, D.open ? 1 : 0, 7, dt); L.rotation.y = -D.k * Math.PI / 2; }; D.set(true); D.tick(9);
  addSpot({ id: 'hodge:door', zone: 'vale', x: at(u, 0)[0] + 0.1, z: at(0, (d0 + d1) / 2)[1], y: F, r: 1.7, get label() { return D.open ? 'Shut the door' : 'Open the door'; }, when: () => on(), act() { const p = G.player; if (D.open ? Math.abs(p.pos.x - at(u, 0)[0]) < 0.45 : false) { say('deny'); return; } D.set(!D.open); say('door', { x, y: F + 1, z }, 0.6); } });
  return D;
}
