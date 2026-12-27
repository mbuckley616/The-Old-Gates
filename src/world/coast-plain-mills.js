/* global THREE */
/* The Gilded Coast, piece 12, the plain: its five windmills (Session 3724). Each stands on a low knoll of its own, limewashed, its
   sails to the west wind that comes over the cliff, so from the cliff all five are seen whole and turning. A stair of stone winds
   up the outside to a gallery nine metres over the knoll; there is a gap in its rail behind, and a loading plank: a place to
   glide from. Every size and colour is a first guess */
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { G } from '../game/ctx.js';
import { smooth, rng } from '../core/util.js';
import { MILLS as AT } from './coast-plan.js';

const LOOK = [[-1.72, 0xb4502f, 0xefe5cb], [-1.45, 0x7a5a42, 0xe8d9b4], [-1.6, 0xb4502f, 0xc9775a], [-1.3, 0x9c4a30, 0xf0e8d4], [-1.75, 0x6f5442, 0xd9c48e]];
export const MILLS = AT.map(([x, z], i) => ({ x, z, yaw: LOOK[i][0], cap: LOOK[i][1], cloth: LOOK[i][2], rate: 0.42 + (i * 0.37 % 1) * 0.16, turn: i * 1.3 }));
export const TOP = 9, IN = 3.3, OUT = 5.35, HUB = 12.5, SPAN = 7.1, PLANE = 6.15;
const RISE = 50, A0 = 0.92, A1 = 5.3, WELL = 1.05;   /* the stair: how many treads, where round the tower it begins and ends (0 is under the sails), and how much of the gallery is left open over it */
/* the knoll: four metres and a half, level at the top */
const R0 = 9, R1 = 30, UP = 4.5;
export const KNOLLS = MILLS.map((m) => ({ box: [m.x - R1, m.x + R1, m.z - R1, m.z + R1], y: (x, z, h) => h + UP * smooth(R1, R0, Math.hypot(x - m.x, z - m.z)) }));
/* a point `r` out at `a` round a mill */
export const round = (m, a, r) => [m.x + r * Math.sin(m.yaw + a), m.z + r * Math.cos(m.yaw + a)];

const WHITE = 0xe9e0cc, STONE = [0xbfb296, 0xaea286, 0xc9bda3, 0xb5a98c], OAK = 0x6b4e33, OLD = 0x54402c, IRON = 0x3a3834;
const wide = (y) => 4.25 - y / HUB * 1.1;   /* the tower's half width, `y` up */

function tower(M, m, y0, fine) {
  M.at(m.x, y0, m.z, m.yaw); M.ink(WHITE, SURF.plaster, 0.04); const n = fine ? 20 : 9;
  if (fine) { M.ink(STONE[0], SURF.stone, 0.06).drum(0, -1.6, 0, 4.5, 4.42, 2.5, n, true, 0.7); M.ink(WHITE, SURF.plaster, 0.04); for (let k = 0; k < 4; k++) { const a = 0.9 + k * 2.9, b = a + 2.9; M.drum(0, a, 0, wide(a), wide(b), 2.9, n, false, 0.95); } M.ink(STONE[2], SURF.stone, 0.06).drum(0, 12.3, 0, 3.32, 3.42, 0.35, n, true, 0.8); }
  else M.drum(0, -1.5, 0, 4.4, 3.2, HUB + 1.5, n, false, 0.9);
  /* the cap: a cone of tiles, or of shingle, its eaves out over the wall, a finial, and the axle out of its front */
  M.ink(m.cap, SURF.plain, 0.05); if (fine) for (let k = 0; k < 5; k++) M.drum(0, 12.5 + k * 0.68, 0, 3.75 - k * 0.72, 3.02 - k * 0.72, 0.8, n, false, 0.72); else M.drum(0, 12.4, 0, 3.7, 0, 3.5, n, false, 0.85);
  M.ink(OAK, SURF.wood, 0.06).box(0, HUB, 4.6, 0.24, 0.24, 1.7);
  if (!fine) { M.ink(OAK, SURF.wood, 0.05).drum(0, TOP - 0.3, 0, OUT, OUT, 0.34, n, true, 0.6); return M; }
  M.ink(OAK, SURF.wood, 0.06).box(0, HUB, 3.35, 0.7, 0.62, 0.4).drum(0, 15.6, 0, 0.1, 0.03, 0.9, 6);
  return M;
}
function sails(m) {
  const M = new Mesher(37240 + Math.round(m.x)); M.ink(OAK, SURF.wood, 0.06).drum(0, -0.01, 0, 0, 0, 0.001, 3, false);
  for (let i = 0; i < 4; i++) {
    M.m.makeRotationZ(i * Math.PI / 2); M.ink(OAK, SURF.wood, 0.06).box(0, SPAN / 2, 0.05, 0.1, SPAN / 2, 0.09, 0, 1);
    for (const x of [0.62, 1.5]) M.box(x, 4.1, 0, 0.035, 2.9, 0.035, 0, 1, 3); for (let k = 0; k < 8; k++) M.box(0.7, 1.3 + k * 0.8, 0, 0.82, 0.035, 0.035, 0, 1);
    M.ink(m.cloth, SURF.cloth, 0.05).quad([0.12, 1.35, 0.06], [1.46, 1.35, 0.16], [1.46, 6.1, 0.16], [0.12, 6.1, 0.06], 0.86, 0.94, 1, 0.95).quad([1.46, 1.35, 0.1], [0.12, 1.35, 0.0], [0.12, 6.1, 0.0], [1.46, 6.1, 0.1], 0.8, 0.86, 0.9, 0.86);
  }
  M.m.identity(); M.ink(IRON, SURF.plain, 0.04).box(0, 0, 0.12, 0.3, 0.3, 0.2, 0, 1);
  const s = M.mesh('coast:plain:sails'); s.matrixAutoUpdate = true; s.rotation.order = 'YXZ'; return s;
}
/* a cone of tiles as a body meets it: tiers, each with a top to stand on */
export function cone(zone, x, z, y, r0, r1, h, n = Math.round(h / 0.55)) { for (let k = 0; k < n; k++) { const r = r0 + (r1 - r0) * (k + 0.5) / n, top = y + h * (k + 0.5) / n + 0.06, P = Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * 0.62832) * r, z + Math.cos(i * 0.62832) * r]); zone.prism(P, y - 0.1, top); zone.prism(P, y - 0.1, top, top); } }
const SAILS = [];

export function buildMills(g, zone) {
  SAILS.length = 0; const chests = [], T = new Mesher(37245), R = rng('coast:plain:mills');
  MILLS.forEach((m, i) => {
    const y0 = Land.heightAt(m.x, m.z), M = tower(new Mesher(3730 + i), m, y0, true), P = (a, r) => round(m, a, r), H = (a, r) => Land.heightAt(...P(a, r)) - y0;
    /* what stops a body */
    for (const [a, b, r] of [[-2, 3.4, 4.3], [3.4, 6.6, 4.0], [6.6, 9.6, 3.72], [9.6, 12.4, 3.4]]) zone.circle(m.x, m.z, r, y0 + a, y0 + b);
    cone(zone, m.x, m.z, y0 + 12.45, 3.72, 0.2, 3.35);
    const tang = (a, r, y, hx, hy, hz) => M.box(Math.sin(a) * r, y, Math.cos(a) * r, hx, hy, hz, a, 0.8), solid = (a, r, hx, hz, lo, hi) => zone.box(...P(a, r), hx, hz, m.yaw + a, y0 + lo, y0 + hi);
    /* the stair: stone below, corbelled out of the wall above, its treads on the slope a body walks */
    const da = (A1 - A0) / RISE, up = (a) => (a - A0) / (A1 - A0) * TOP, mid = (IN + OUT) / 2 + 0.25; T.at(m.x, y0, m.z, m.yaw);
    for (let k = 0; k < RISE; k++) {
      const a = A0 + (k + 0.5) * da, y = (k + 1) / RISE * TOP - 0.02, inn = wide(y) - 0.25, r = (inn + OUT) / 2, low = y < 2.7, foot = low ? Math.min(-0.5, H(a, OUT) - 0.4) : y - 0.62;
      T.ink(R.pick(STONE), low ? SURF.stone : SURF.block, 0.08).box(Math.sin(a) * r, (y + foot) / 2, Math.cos(a) * r, OUT * Math.tan(da / 2) + 0.01, (y - foot) / 2, (OUT - inn) / 2, a, 0.75);
    }
    for (let k = 0; k < RISE / 2; k++) { const a = A0 + (k * 2 + 1) * da, y = up(a), hx = OUT * Math.tan(da) + 0.04, s = TOP / (A1 - A0) / mid; zone.floor(...P(a, 4.5), hx, OUT - 4.5, m.yaw + a, (lx) => y0 + y + s * Math.max(-hx, Math.min(hx, lx))); solid(a, 4.5, hx - 0.06, OUT - 4.52, y < 2.9 ? -1.5 : y - 0.72, y - 0.42); }
    /* the gallery: planks on struts, a rail, the gap behind with its plank run out */
    const len = Math.PI * 2 - WELL, n = 26, dg = len / n;
    for (let k = 0; k < n; k++) {
      const a = A1 + (k + 0.5) * dg, r = (IN + OUT) / 2, back = Math.abs(((a - Math.PI) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.2; M.ink(R() < 0.3 ? OLD : OAK, SURF.wood, 0.12); tang(a, r, TOP - 0.07, OUT * Math.tan(dg / 2) - 0.006, 0.07, (OUT - IN) / 2); zone.floor(...P(a, r), OUT * Math.tan(dg / 2) + 0.03, (OUT - IN) / 2, m.yaw + a, y0 + TOP);
      if (k % 2 === 0) { M.ink(OLD, SURF.wood, 0.1); tang(a, 4.35, TOP - 0.24, 0.09, 0.1, 1.0); tang(a, 3.85, TOP - 0.75, 0.08, 0.5, 0.09); }
      if (!back) { M.ink(OAK, SURF.wood, 0.1); tang(a, OUT - 0.08, TOP + 0.98, OUT * Math.tan(dg / 2), 0.045, 0.05); tang(a, OUT - 0.08, TOP + 0.5, OUT * Math.tan(dg / 2), 0.03, 0.03); const e = a - dg / 2; tang(e, OUT - 0.08, TOP + 0.5, 0.05, 0.52, 0.05); solid(a, OUT - 0.08, OUT * Math.tan(dg / 2), 0.07, TOP - 0.1, TOP + 1.0); }
    }
    M.ink(OLD, SURF.wood, 0.1); tang(Math.PI, OUT + 0.7, TOP - 0.04, 0.42, 0.05, 0.85); zone.floor(...P(Math.PI, OUT + 0.7), 0.42, 0.85, m.yaw + Math.PI, y0 + TOP);
    /* a door at the foot, shut; the stage's own door; small windows with a shutter thrown back */
    for (const [a, y, h] of [[0.25, 0, 2.15], [2.5, TOP, 1.95]]) { const r = wide(y + 1); M.ink(STONE[1], SURF.block, 0.08); tang(a, r, y + h / 2 + 0.1, 0.78, h / 2 + 0.2, 0.2); M.ink(i % 2 ? 0x3f6a7a : 0x8a3f2c, SURF.wood, 0.06); tang(a, r + 0.07, y + h / 2, 0.52, h / 2, 0.2); }
    for (const [a, y] of [[1.9, 4.8], [4.4, 3.4], [3.6, 11], [5.6, 11.2]]) { const r = wide(y); M.ink(STONE[1], SURF.block, 0.06); tang(a, r, y, 0.5, 0.62, 0.14); M.ink(0x20242a, SURF.window, 0); tang(a, r + 0.05, y, 0.32, 0.44, 0.14); M.ink(i % 2 ? 0x3f6a7a : 0x8a3f2c, SURF.wood, 0.06); tang(a + 0.24, r + 0.12, y, 0.3, 0.46, 0.03); }
    /* the yard: millstones leaning, sacks, flour spilt at the door */
    M.at(0, 0, 0, 0); { const [x, z] = P(0.75, 6.4), y = Land.heightAt(x, z); M.ink(0xa8a08e, SURF.stone, 0.06).at(x, y, z, m.yaw + 0.75).log(0, 0.62, 0, 0.72, 0.16, 14, 0.5); zone.circle(x, z, 0.6, y - 1, y + 1.25); for (const [u, w, s] of [[-0.4, 0.35, 0.34], [-0.62, 5.6, 0.36], [-0.5, 5.5, 0.3]]) { const [a, b] = u < -0.45 ? P(u + 0.05, w) : P(-0.35, 5.2), h = Land.heightAt(a, b); M.at(a, h, b, s * 9).ink(0xcdbf9d, SURF.cloth, 0.08).drum(0, -0.05, 0, s * 0.95, s, 0.5, 8, false).drum(0, 0.45, 0, s, s * 0.35, 0.28, 8, true); zone.circle(a, b, s, h - 1, h + 0.72); } }
    const near = M.mesh('coast:plain:mill'), far = tower(new Mesher(1), m, y0, false).mesh('coast:plain:mill'); far.castShadow = false; nearFar(g, 'coast:plain:mill', [m.x, y0 + 7, m.z], near, far, 170);
    const S = sails(m), [hx, hz] = P(0, PLANE); S.position.set(hx, y0 + HUB, hz); S.rotation.y = m.yaw; S.rotation.z = m.turn; g.add(S); SAILS.push({ S, m });
  });
  const st = T.mesh('coast:plain:stair'); g.add(st);
  { const m = MILLS[2], a = 3.72, [x, z] = round(m, a, 4.35); chests.push({ id: 'coast:plain:mill', x, z, yaw: m.yaw + a - Math.PI / 2, reach: 1 }); }
  return { chests };
}
export function turning() { const t = G.t || 0; for (const { S, m } of SAILS) S.rotation.z = m.turn - t * m.rate; }
