/* global THREE */
/* Ironhaven, piece 8: the Scholar's Guild and the mages' tower (Session 3553).
   THE HOUSE: a tall hall of dark stone with its great pointed window to the south, long library windows down its side
   between buttresses, a stepped gable with the Guild's sign (an open book under a star), and on its corner a round
   turret under a dome of green copper, where they watch the sky. East of it a lower wing whose flat top is a terrace,
   reached by a stair on the outside, and out of that terrace goes
   THE MAGES' TOWER: a round shaft, 46 m, no door in it that opens; an iron stair winds twice round the outside of it to
   the open terrace at its head. What stands up there is a globe of iron rings eight metres across about a small
   light, with four thinner rings turning inside it, dark iron and old brass. By day it is metal and hardly glows; from
   dusk a thin pale light comes up along the rings. It is seen from the Brow, and by night from everywhere. The High Bridge leaves from this terrace.
   A SHELL: every door shut, the windows lit after dark, the tower's own a colder light than anyone else's. */
import { C, SURF, roll } from './ironhaven-garrison-kit.js';
import { PLAN } from './ironhaven.js';
import { lambert } from '../render/shared.js';

const TAU = Math.PI * 2, D2R = Math.PI / 180, T0 = PLAN.tall.mage;
export const GUILD = { base: 249.3, house: { x: -122, z: -466, hw: 9, d: 24, eave: 13.5, rise: 8.6 }, wing: { x0: -113, x1: -95.5, z0: -493, z1: -470, top: 8 },
  tower: { x: T0[0], z: T0[1], r: 5, deck: 296.05, R: 8.6, rail: 1.1, in: 5.05, out: 7.4, from: 200, turn: 770, n: 34 }, globe: { y: 302.7, R: 4.2 } };
/* a compass bearing about the tower (0 north, growing east), at a radius */
export const about = (r, deg) => { const a = deg * D2R; return [GUILD.tower.x + r * Math.sin(a), GUILD.tower.z - r * Math.cos(a)]; };

/* up to the great door, which stands 1.7 m over the ground: a landing before it and a flight down each side of that, along the
   wall and clear of the way that passes in front (Session 3573; before it there were three steps on a block nobody could climb).
   A flight is a slope to walk with a block drawn for each tread, and a parapet of pale stone keeps the open side */
const STAIR = { half: 2.45, end: 5.2, deep: 2.1, out: 2.36, top: 0.18, n: 10, wall: 0.9 };
function steps(K, stone, trim, groundAt) {
  const { B, Q, M } = K, S = STAIR, lo = groundAt(GUILD.house.x, GUILD.house.z + 1.2) - GUILD.base, run = (S.end - S.half) / S.n, up = (S.top - lo) / (S.n + 1), Y = (u) => S.top - (S.top - lo) * Math.min(1, Math.max(0, (Math.abs(u) - S.half) / (S.end - S.half)));
  const pale = (k) => M.ink(k % 2 ? C.trim : C.trim2, SURF.slab, 0.05);
  pale(0); B(-S.half, S.half, lo - 0.6, S.top, 0, S.deep, 1, 2); K.solid(-S.half, S.half, lo - 0.6, S.top - 0.04, 0, S.deep); K.floor(-S.half, S.half, 0, S.deep, S.top);
  for (const s of [-1, 1]) {
    for (let i = 0; i < S.n; i++) { const a = S.half + i * run, b = a + run, t = S.top - up * (i + 1); pale(i + 1); B(Math.min(s * a, s * b), Math.max(s * a, s * b), lo - 0.6, t, 0, S.deep, 1, 2); K.solid(Math.min(s * a, s * b), Math.max(s * a, s * b), lo - 0.6, Y(b) - 0.05, 0, S.deep); }
    K.floor(Math.min(s * S.half, s * S.end), Math.max(s * S.half, s * S.end), 0, S.deep, (u) => Y(u));
    /* the parapet down the flight: its two faces, and a coping on it */
    const z0 = S.deep, z1 = S.out, w = S.wall, A = s * S.half, E = s * S.end, foot = lo - 0.6; stone();
    for (const [z, n] of [[z1, 1], [z0, -1]]) Q([A, foot, z], [E, foot, z], [E, lo + w, z], [A, S.top + w, z], [0, 0, n]);
    trim(); for (const [y, n] of [[w + 0.12, 1], [w, -1]]) Q([A, S.top + y, z0 - 0.05], [E, lo + y, z0 - 0.05], [E, lo + y, z1 + 0.05], [A, S.top + y, z1 + 0.05], [0, n, 0]); for (const [z, n] of [[z1 + 0.05, 1], [z0 - 0.05, -1]]) Q([A, S.top + w, z], [E, lo + w, z], [E, lo + w + 0.12, z], [A, S.top + w + 0.12, z], [0, 0, n]);
    for (let i = 0; i < 5; i++) { const a = S.half + (S.end - S.half) * i / 5, b = S.half + (S.end - S.half) * (i + 1) / 5; K.solid(Math.min(s * a, s * b), Math.max(s * a, s * b), foot, Y(b) + w + 0.06, z0, z1); }
    K.floor(Math.min(A, E), Math.max(A, E), z0 - 0.02, z1 + 0.02, (u) => Y(u) + w + 0.12, true);
    /* a pier at the head and at the foot of it, each with a ball of stone */
    for (const u of [S.half + 0.1, S.end + 0.02]) { const y = Y(u) + w + 0.3, x = s * u, zc = (z0 + z1) / 2; stone(1); B(x - 0.24, x + 0.24, foot, y, zc - 0.24, zc + 0.24, 0.9, 2); K.solid(x - 0.24, x + 0.24, foot, y + 0.06, zc - 0.24, zc + 0.24); trim(); B(x - 0.3, x + 0.3, y, y + 0.1, zc - 0.3, zc + 0.3, 1, 0); M.drum(x, y + 0.1, zc, 0.13, 0.22, 0.17, 8, false, 0.8).drum(x, y + 0.27, zc, 0.22, 0.1, 0.18, 8, true, 1); K.floor(x - 0.3, x + 0.3, zc - 0.3, zc + 0.3, (a, b) => (Math.hypot(a - x, b - zc) < 0.2 ? y + 0.45 : y + 0.1), true); }
  }
  /* the landing's own front: open work between two rails */
  trim(); B(-S.half, S.half, S.top + S.wall, S.top + S.wall + 0.12, S.deep - 0.05, S.out + 0.05, 1); stone(); B(-S.half, S.half, lo - 0.6, S.top + 0.14, S.deep, S.out, 1, 2);
  if (K.fine) { trim(); for (let i = 0; i < 11; i++) { const u = -S.half + 0.55 + i * (2 * S.half - 1.1) / 10; M.drum(u, S.top + 0.14, (S.deep + S.out) / 2, 0.05, 0.09, 0.3, 6, false, 0.8).drum(u, S.top + 0.44, (S.deep + S.out) / 2, 0.09, 0.05, S.wall - 0.44, 6, false, 0.9); } } else { stone(); B(-S.half, S.half, S.top + 0.14, S.top + S.wall, S.deep, S.out, 1); }
  K.solid(-S.half, S.half, lo - 0.6, S.top + S.wall + 0.06, S.deep, S.out); K.floor(-S.half, S.half, S.deep - 0.05, S.out + 0.05, S.top + S.wall + 0.12, true);
}

/* a block of a ring about (cx, cz): bearings a0 to a1 in degrees, its bottom and top at each end */
function sector(K, cx, cz, r0, r1, a0, a1, lo0, lo1, hi0, hi1) {
  const { Q } = K, P = (r, a, y) => [cx + r * Math.sin(a * D2R), y, cz - r * Math.cos(a * D2R)], m = (a0 + a1) / 2 * D2R, out = [Math.sin(m), 0, -Math.cos(m)], along = [Math.cos(m), 0, Math.sin(m)], neg = (v) => v.map((q) => -q);
  Q(P(r0, a0, hi0), P(r1, a0, hi0), P(r1, a1, hi1), P(r0, a1, hi1), [0, 1, 0]); Q(P(r0, a0, lo0), P(r1, a0, lo0), P(r1, a1, lo1), P(r0, a1, lo1), [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
  Q(P(r1, a0, lo0), P(r1, a1, lo1), P(r1, a1, hi1), P(r1, a0, hi0), out); Q(P(r0, a0, lo0), P(r0, a1, lo1), P(r0, a1, hi1), P(r0, a0, hi0), neg(out));
  Q(P(r0, a0, lo0), P(r1, a0, lo0), P(r1, a0, hi0), P(r0, a0, hi0), neg(along)); Q(P(r0, a1, lo1), P(r1, a1, lo1), P(r1, a1, hi1), P(r0, a1, hi1), along);
}

/* the Guild's sign: an open book, a star over it, gold and white on deep blue-green */
function sign(K, x, y, z, R) {
  const { M, Q, T, fan, ring } = K, p = (u, v, d = 0) => [x + u * R, y + v * R, z + d], N = [0, 0, 1]; M.ink(0x1d3f44, SURF.plain, 0.03); fan(x, y, R, z, 1, 20, false); M.ink(C.gold, SURF.plain, 0.03); ring(x, y, R, R * 1.12, z + 0.03, 1, 20, false);
  for (const e of [-1, 1]) { M.ink(C.oak, SURF.plain, 0.03); Q(p(0, -0.5, 0.05), p(e * 0.7, -0.38, 0.05), p(e * 0.7, 0.14, 0.05), p(0, 0.02, 0.05), N); M.ink(C.white, SURF.plain, 0.03); Q(p(0, -0.42, 0.09), p(e * 0.62, -0.28, 0.09), p(e * 0.62, 0.17, 0.09), p(0, 0.05, 0.09), N); M.ink(C.dark, SURF.plain, 0.02); for (let i = 0; i < 3; i++) Q(p(e * 0.1, -0.3 + i * 0.11, 0.11), p(e * 0.52, -0.2 + i * 0.11, 0.11), p(e * 0.52, -0.17 + i * 0.11, 0.11), p(e * 0.1, -0.27 + i * 0.11, 0.11), N); }
  M.ink(C.gold, SURF.plain, 0.03); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.PI / 2, r = i % 2 ? 0.2 : 0.36, q = (b, s) => p(Math.cos(b) * s, 0.46 + Math.sin(b) * s, 0.1); T(q(a, r), q(a + 0.42, 0.09), q(a - 0.42, 0.09), N); }
}

export function guild(M, zone, fine, make, groundAt, lamps) {
  const K = make(M, zone, fine), { B, Q, T } = K, H = GUILD.house, W = GUILD.wing, base = GUILD.base, stone = (k = 0) => M.ink(k ? C.dark2 : C.dark, SURF.ruin, 0.06), trim = () => M.ink(C.trim, SURF.plain, 0.05);
  /* ---- the house ---- */
  K.at(H.x, base, H.z, 0); const h = H.hw, L = H.d, E = H.eave;
  stone(); B(-h, h, -4, E, -L, 0, 0.8, 3); K.solid(-h, h, -4, E, -L, 0); K.gable(-h, h, -L, 0, E, H.rise, 'z', C.slate, C.dark, 0.4); K.crow(0, h, E, H.rise, -0.25, 0.6, 7); K.crow(0, h, E, H.rise, -L + 0.25, 0.6, 7);
  trim(); for (const y of [4.7, E - 0.3]) B(-h - 0.1, h + 0.1, y, y + 0.25, -L - 0.1, 0.16, 1, 0); M.ink(C.trim2, SURF.plain, 0.05); B(-h - 0.14, h + 0.14, -4, 0.7, -L - 0.14, 0.14, 0.8, 0);
  /* the south front: the door under its own small gable, the great window of three lights over it */
  { steps(K, stone, trim, groundAt);
    K.door(0, 0.18, 2.6, 3.9, { head: 'point' }); for (const e of [-1, 1]) { stone(1); B(e * 2 - 0.35, e * 2 + 0.35, 0.18, 4.4, 0, 0.9, 0.9, 2); K.solid(e * 2 - 0.35, e * 2 + 0.35, 0, 4.4, 0, 0.9); trim(); K.pyr(e * 2, 4.4, 0.45, 0.45, 1.8); K.win(e * 6, 1.3, 1.3, 2.6, { head: 'point', lit: roll(e + 5) < 0.6 }); }
    if (fine) { M.ink(C.iron, SURF.plain, 0.03); for (const e of [-1, 1]) { B(e * 3.4 - 0.04, e * 3.4 + 0.04, 3.4, 3.5, 0, 0.7); K.lantern(e * 3.4, 2.75, 0.62, 1.2); const [lx, lz] = K.w(e * 3.4, 0.7); if (lamps) lamps.push({ x: lx, y: base + 3, z: lz }); } }
    trim(); K.lancet(0, 5.5, 8.4, 9.6, 0.05, 8); K.pane(true); K.lancet(0, 5.9, 7.6, 8.8, 0.09, 8); if (fine) { trim(); for (const u of [-1.27, 1.27]) B(u - 0.13, u + 0.13, 5.9, 11.6, 0.09, 0.3, 1, 0); B(-3.6, 3.6, 8.3, 8.5, 0.09, 0.26, 1, 0); for (const u of [-2.45, 0, 2.45]) K.ring(u, 10.6, 0.95, 1.13, 0.2, 1, 8); K.ring(0, 12.75, 0.85, 1.05, 0.2, 1, 14, false); M.ink(C.iron, SURF.plain, 0.02); for (let i = 0; i < 6; i++) { const u = -3.05 + i * 1.22; B(u - 0.03, u + 0.03, 5.9, 10.5, 0.1, 0.14); } for (const v of [7.1, 9.5]) B(-3.6, 3.6, v - 0.03, v + 0.03, 0.1, 0.14); }
    sign(K, 0, E + 3.6, 0.1, 1.45); }
  /* down each side: tall library windows between buttresses; the back plainer */
  for (const [x, a, m] of [[-h, -Math.PI / 2, 5], [h, Math.PI / 2, 5]]) K.in(x, 0, -L / 2, a, () => { const p = L / m; for (let i = 0; i < m; i++) { const u = (i + 0.5) * p - L / 2, wing = a > 0 && u > -8; if (!wing) K.win(u, 1.2, 1.1, 2.2, { lit: roll(i, 3) < 0.4 }); if (a > 0) K.win(u, 8.9, 1.9, 3.9, { head: 'point', bars: 2, lit: roll(i, 4) < 0.6 }); else K.win(u, 5.8, 2.1, 6.6, { head: 'point', bars: 2, lit: roll(i, 5) < 0.7 }); }
    for (let i = 0; i <= m; i++) { const u = i * p - L / 2; if (a < 0 && i === m) continue; if (a > 0 && i > 0) continue; stone(1); B(u - 0.5, u + 0.5, -4, 8, 0, 1.1, 0.8, 2); B(u - 0.4, u + 0.4, 8, 11.2, 0, 0.6, 0.95, 2); K.solid(u - 0.5, u + 0.5, -4, 8, 0, 1.1); K.solid(u - 0.4, u + 0.4, 8, 11.2, 0, 0.6); K.floor(u - 0.5, u + 0.5, 0.6, 1.1, 8); K.floor(u - 0.4, u + 0.4, 0, 0.6, 11.2); } });
  K.in(0, 0, -L, Math.PI, () => { for (const u of [-5.5, 0, 5.5]) { K.win(u, 1.4, 1.1, 2.1, {}); K.win(u, 6.4, 1.5, 4.4, { head: 'point', bars: 2 }); } });
  K.stack(-3.4, -16, E + 3, E + H.rise + 1.6, 0.9, 0.55); K.stack(3.4, -9, E + 3, E + H.rise + 1.6, 0.9, 0.55);
  /* the turret on the south-west corner, under its copper dome: a slit in the dome, a brass glass looking out */
  { const x = -h, z = -0.6, r = 2.7, top = E + 5.6, sg = fine ? 16 : 8; stone(); M.drum(x, -4, z, r, r, top + 4, sg, false, 0.8); K.circle(x, z, r, -4, top + 0.3); trim(); for (const y of [4.7, E - 0.3, top - 0.3]) M.drum(x, y, z, r + 0.16, r + 0.16, 0.3, sg, true, 1);
    if (fine) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.35, s = Math.sin(a), c = Math.cos(a); if (x + s * r > -h + 0.4 && z + c * r < 0.4) continue; K.in(x + s * r * 0.985, 0, z + c * r * 0.985, a, () => { K.win(0, 1.6, 0.6, 1.7, { sill: false, bars: 0 }); K.win(0, 8.2, 0.7, 2.4, { head: 'point', sill: false, bars: 0 }); K.win(0, top - 4.2, 0.9, 3.2, { head: 'point', sill: false, lit: true }); }); }
    let y = top, r0 = r + 0.1; const st = fine ? 5 : 3; for (let i = 0; i < st; i++) { const a = (i + 1) / st * Math.PI / 2, r1 = (r + 0.1) * Math.cos(a), y1 = top + 0.4 + 3.1 * Math.sin(a); M.ink(i % 2 ? C.copper2 : C.copper, SURF.plain, 0.08); M.drum(x, y, z, r0, Math.max(0, r1), y1 - y, sg, false, 1); y = y1; r0 = r1; }
    M.ink(C.gold, SURF.plain, 0.03); M.drum(x, y - 0.1, z, 0.1, 0.03, 1.7, 5, false); if (fine) { const g = -0.7, s = Math.sin(g), c = Math.cos(g); M.ink(C.deep, SURF.plain, 0.02); for (let i = 0; i < 4; i++) { const a0 = 0.25 + i * 0.22, a1 = a0 + 0.22, p = (a, w) => { const q = (r + 0.2) * Math.cos(a); return [x + s * q + c * w, top + 0.42 + 3.14 * Math.sin(a), z + c * q - s * w]; }; Q(p(a0, -0.34), p(a0, 0.34), p(a1, 0.34), p(a1, -0.34), [s, 0.6, c]); } M.ink(0x8a6a34, SURF.plain, 0.04); const at = (u) => [x + s * u, top + 0.7 + u * 0.72, z + c * u]; K.tube(at(0.9), at(3.1), 0.24, 0.27, 10); M.ink(C.gold, SURF.plain, 0.04); K.tube(at(3.05), at(3.3), 0.33, 0.33, 10); K.tube(at(1.95), at(2.1), 0.3, 0.3, 10); M.ink(C.glass, SURF.plain, 0); K.tube(at(3.28), at(3.32), 0.26, 0.26, 10); }
    K.floor(x - r, x + r, z - r, z + r, (p, q) => top + 0.4 + 3.1 * Math.sqrt(Math.max(0, 1 - ((p - x) ** 2 + (q - z) ** 2) / ((r + 0.1) ** 2))), false, (p, q) => (p - x) ** 2 + (q - z) ** 2 < r * r); K.circle(x, z, r * 0.55, top, top + 2.7); }

  /* ---- the wing, its terrace and the stair up to it ---- */
  K.at(0, base, 0, 0); const t = W.top; stone(1); B(W.x0, W.x1, -5, t - 0.3, W.z0, W.z1, 0.78, 3); K.solid(W.x0, W.x1, -5, t - 0.1, W.z0, W.z1); K.floor(W.x0, W.x1, W.z0, W.z1, t);
  trim(); B(W.x0, W.x1 + 0.3, t - 0.3, t, W.z0 - 0.3, W.z1, 1, 1); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const dx = (W.x1 - W.x0) / 5, dz = (W.z1 - W.z0) / 6; M.ink(C.flag[(i + j) % 2], SURF.slab, 0.06); Q([W.x0 + i * dx, t, W.z0 + (j + 1) * dz], [W.x0 + (i + 1) * dx, t, W.z0 + (j + 1) * dz], [W.x0 + (i + 1) * dx, t, W.z0 + j * dz], [W.x0 + i * dx, t, W.z0 + j * dz], [0, 1, 0]); }
  K.in(W.x1, 0, (W.z0 + W.z1) / 2, Math.PI / 2, () => { const w = W.z1 - W.z0; for (let i = 0; i < 4; i++) { const u = (i + 0.5) * w / 4 - w / 2; K.win(u, 1.8, 2.0, 4.6, { head: 'point', bars: 2, lit: roll(i, 9) < 0.7 }); } for (let i = 0; i <= 4; i++) { const u = Math.max(-w / 2 + 0.5, Math.min(w / 2 - 0.5, i * w / 4 - w / 2)); stone(); B(u - 0.45, u + 0.45, -5, 6.6, 0, 0.8, 0.8, 2); K.solid(u - 0.45, u + 0.45, -5, 6.6, 0, 0.8); } });
  K.in((W.x0 + W.x1) / 2, 0, W.z0, Math.PI, () => { for (const u of [-6, -2, 2, 6]) K.win(u, 2, 1.2, 3.2, { head: 'point' }); });
  const S = { x0: -109.8, x1: -96.2, z0: W.z1, z1: W.z1 + 2.8 }, bal = (x0, x1, z0, z1, y0) => { trim(); B(x0, x1, y0 + 0.92, y0 + 1.1, z0, z1, 1, 0); B(x0, x1, y0, y0 + 0.16, z0, z1, 1, 2); const lx = x1 - x0 > z1 - z0, len = lx ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / (fine ? 0.55 : 2.2))); for (let i = 0; i <= n; i++) { const p = i % 6 === 0 || i === n ? 0.17 : 0.09, u = Math.max(p, Math.min(len - p, i * len / n)), cx = lx ? x0 + u : (x0 + x1) / 2, cz = lx ? (z0 + z1) / 2 : z0 + u; B(cx - p, cx + p, y0 + 0.16, y0 + 0.92, cz - p, cz + p, 1, 3); } K.solid(x0, x1, y0 - 0.2, y0 + 1.1, z0, z1); K.floor(x0, x1, z0, z1, y0 + 1.1); };
  bal(W.x1 - 0.3, W.x1, W.z0, W.z1, t); bal(W.x0, W.x1 - 0.3, W.z0, W.z0 + 0.3, t); bal(-109.6, W.x1 - 0.3, W.z1 - 0.3, W.z1, t);
  { const lo = Math.min(groundAt(S.x1, S.z1), groundAt(S.x0, S.z1)) - base, y0 = groundAt(S.x1, (S.z0 + S.z1) / 2) - base, up = (x) => y0 + (t - y0) * (S.x1 - x) / (S.x1 - S.x0), n = 34;
    stone(); for (let i = 0; i < n; i++) { const xa = S.x1 - (S.x1 - S.x0) * i / n, xb = S.x1 - (S.x1 - S.x0) * (i + 1) / n, y = up(xb); M.ink(i % 2 ? C.flag[0] : C.trim2, SURF.slab, 0.06); if (fine) B(xb, xa, y - 0.3, y, S.z0, S.z1 - 0.3, 1, 2); stone(i % 2); Q([xb, lo - 1, S.z1], [xa, lo - 1, S.z1], [xa, up(xa) - 0.2, S.z1], [xb, up(xb) - 0.2, S.z1], [0, 0, 1], 0.75, 0.75, 1, 1); if (!fine) { Q([xb, up(xb), S.z1], [xa, up(xa), S.z1], [xa, up(xa), S.z0], [xb, up(xb), S.z0], [0, 1, 0]); } }
    K.floor(S.x0, S.x1, S.z0, S.z1, up); for (let i = 0; i < 9; i++) K.solid(S.x1 - (S.x1 - S.x0) * (i + 1) / 9, S.x1 - (S.x1 - S.x0) * i / 9, lo - 1, up(S.x1 - (S.x1 - S.x0) * i / 9) - 0.15, S.z0, S.z1);
    /* its parapet, and the landing at its head */
    for (let i = 0; i < 7; i++) { const xa = S.x1 - (S.x1 - S.x0) * i / 7, xb = S.x1 - (S.x1 - S.x0) * (i + 1) / 7, z0 = S.z1 - 0.3, z1 = S.z1; trim(); Q([xb, up(xb) + 1.1, z1 + 0.05], [xa, up(xa) + 1.1, z1 + 0.05], [xa, up(xa) + 1.1, z0 - 0.05], [xb, up(xb) + 1.1, z0 - 0.05], [0, 1, 0]); stone(1); for (const [z, s] of [[z0, -1], [z1, 1]]) Q([xb, up(xb) - 0.3, z], [xa, up(xa) - 0.3, z], [xa, up(xa) + 1.1, z], [xb, up(xb) + 1.1, z], [0, 0, s]); K.solid(xb, xa, up(xa) - 0.3, up(xb) + 1.1, z0, z1); } trim(); Q([S.x1, up(S.x1) - 0.3, S.z1 - 0.35], [S.x1, up(S.x1) - 0.3, S.z1 + 0.05], [S.x1, up(S.x1) + 1.1, S.z1 + 0.05], [S.x1, up(S.x1) + 1.1, S.z1 - 0.35], [1, 0, 0]); K.floor(S.x0, S.x1, S.z1 - 0.3, S.z1, (x) => up(x) + 1.1);
    stone(); B(W.x0, S.x0, lo - 1, t - 0.2, S.z0, S.z1, 0.8, 3); K.solid(W.x0, S.x0, lo - 1, t - 0.1, S.z0, S.z1); K.floor(W.x0, S.x0, S.z0, S.z1, t); M.ink(C.flag[0], SURF.slab, 0.05); Q([W.x0, t, S.z1], [S.x0, t, S.z1], [S.x0, t, S.z0], [W.x0, t, S.z0], [0, 1, 0]); bal(W.x0, S.x0, S.z1 - 0.3, S.z1, t);
    trim(); K.in((W.x0 + S.x0) / 2, 0, S.z1, 0, () => K.door(0, y0 - 0.3, 1.5, 2.9, { head: 'point' })); }
  /* the house's own door onto its terrace; tubs of clipped bay along the balustrade */
  K.in(W.x0, 0, -485.5, Math.PI / 2, () => K.door(0, t, 1.7, 3.0, { head: 'point' }));
  for (const [x, z] of [[-96.8, -472], [-96.8, -491.6], [-111.7, -491.6]]) { M.ink(C.wood2, SURF.wood, 0.1); B(x - 0.5, x + 0.5, t, t + 0.75, z - 0.5, z + 0.5, 0.9, 2); K.solid(x - 0.5, x + 0.5, t, t + 1.6, z - 0.5, z + 0.5); if (fine) { M.ink(C.hedge, SURF.thatch, 0.18); M.drum(x, t + 0.75, z, 0.5, 0.75, 0.5, 8, false, 0.7).drum(x, t + 1.25, z, 0.75, 0.62, 0.5, 8, false, 0.9).drum(x, t + 1.75, z, 0.62, 0, 0.4, 8, false, 1); } }
  void T;
}

/* the shaft, the stair round it, the terrace at its head and the globe's iron */
export function mageTower(M, zone, fine, make, lamps, bridgeAt) {
  const K = make(M, zone, fine), { B, Q } = K, P = GUILD.tower, cx = P.x, cz = P.z, top = P.deck, foot = GUILD.base + GUILD.wing.top, sg = fine ? 24 : 12, ring = (r0, r1, a0, a1, l0, l1, h0, h1) => sector(K, cx, cz, r0, r1, a0, a1, l0, l1, h0, h1); K.at(0, 0, 0, 0);
  const span = top - 0.45 - foot; M.ink(C.dark, SURF.ruin, 0.05); M.drum(cx, foot, cz, P.r, P.r, span, sg, false, 0.85); K.circle(cx, cz, P.r, foot - 1, top - 0.4);
  M.ink(C.trim2, SURF.plain, 0.05); M.drum(cx, foot, cz, P.r + 0.14, P.r + 0.14, 0.6, sg, true, 0.9); for (const f of [0.34, 0.67]) M.drum(cx, foot + span * f, cz, P.r + 0.06, P.r + 0.06, 0.4, sg, true, 1);
  /* windows that climb with the stair, a tall one to every other piece: each lit, and cold */
  const pc = P.turn / P.n, rise = (top - foot) / P.n, Y = (k) => foot + rise * k;
  const cold = (x, y, w, h, z) => { M.ink(0x1d2c31, SURF.plain, 0.03); K.lancet(x, y, w, h, z, 4); };
  if (fine) for (let k = 3; k < P.n - 5 /* (the last would come up through the terrace) */; k += 3) { const a = P.from + pc * (k + 0.5), [x, z] = about(P.r * 0.992, a); K.in(x, 0, z, Math.PI - a * D2R, () => { M.ink(C.trim, SURF.plain, 0.05); K.lancet(0, Y(k) + 1.8, 1.35, 3.3, 0.07, 5); cold(0, Y(k) + 1.95, 0.9, 2.7, 0.11); M.ink(C.iron, SURF.plain, 0.02); B(-0.03, 0.03, Y(k) + 1.95, Y(k) + 4.3, 0.11, 0.15); B(-0.45, 0.45, Y(k) + 3, Y(k) + 3.06, 0.11, 0.15); }); }
  else for (let k = 3; k < P.n - 5; k += 4) { const a = P.from + pc * (k + 0.5), [x, z] = about(P.r * 1.0, a); K.in(x, 0, z, Math.PI - a * D2R, () => cold(0, Y(k) + 1.6, 1.3, 3.2, 0.1)); }
  /* the iron stair: treads on a stringer each side, a rail, brackets back to the stone; walked, and railed */
  for (let k = 0; k < P.n; k++) {
    const a0 = P.from + pc * k, a1 = a0 + pc, y0 = Y(k), y1 = Y(k + 1), m = fine ? 5 : 1;
    if (fine) for (let i = 0; i < m; i++) { const b0 = a0 + pc * i / m, b1 = a0 + pc * (i + 1) / m, y = y0 + (y1 - y0) * (i + 1) / m; M.ink(i % 2 ? 0x34373d : 0x2d3035, SURF.plain, 0.06); ring(P.in - 0.1, P.out - 0.1, b0, b1 + 0.6, y - 0.09, y - 0.09, y, y); } else { M.ink(0x34373d, SURF.plain, 0.05); ring(P.in - 0.1, P.out, a0, a1, y0 - 0.35, y1 - 0.35, y0, y1); }
    if (fine) { M.ink(C.iron, SURF.plain, 0.03); ring(P.out - 0.1, P.out, a0, a1, y0 - 0.32, y1 - 0.32, y0 + 0.14, y1 + 0.14); ring(P.out - 0.09, P.out - 0.01, a0, a1, y0 + 1.02, y1 + 1.02, y0 + 1.1, y1 + 1.1); ring(P.out - 0.07, P.out - 0.03, a0, a1, y0 + 0.58, y1 + 0.58, y0 + 0.62, y1 + 0.62); for (let i = 0; i < 3; i++) { const a = a0 + pc * i / 3, [x, z] = about(P.out - 0.05, a), y = y0 + (y1 - y0) * i / 3; M.drum(x, y, z, 0.035, 0.035, 1.1, 4, false); }
      if (k > 0) { const w = 0.7, p = (r, a, y) => { const [x, z] = about(r, a); return [x, y, z]; }; for (const s of [-1, 1]) { const N = [s * Math.cos(a0 * D2R), 0, s * Math.sin(a0 * D2R)]; Q(p(P.r, a0 + s * w * 0.7, y0 - 0.1), p(P.out, a0 + s * w * 0.5, y0 - 0.1), p(P.out, a0 + s * w * 0.5, y0 - 0.32), p(P.r, a0 + s * w * 0.7, y0 - 2.1), N); } Q(p(P.r, a0 - 0.5, y0 - 2.1), p(P.r, a0 + 0.5, y0 - 2.1), p(P.out, a0 + 0.35, y0 - 0.32), p(P.out, a0 - 0.35, y0 - 0.32), [0, -1, 0]); } }
    if (zone) { const am = (a0 + a1) / 2, [mx, mz] = about((P.in + P.out) / 2, am), half = P.out * pc / 2 * D2R + 0.1, rm = (P.in + P.out) / 2, off = (u, v) => am - Math.atan2(u, rm + v) / D2R /* (a floor answers in metres from its own middle, along itself and out) */, f = zone.floor(mx, mz, half, (P.out - P.in) / 2 + 0.15, Math.PI - am * D2R, (u, v) => { const a = off(u, v); return y0 + (y1 - y0) * Math.max(-0.05, Math.min(1.05, (a - a0) / pc)); });
      f.in = (u, v) => { const a = off(u, v), r = Math.hypot(u, rm + v); return a > a0 - 0.5 && a < a1 + 0.5 && r < P.out + 0.02 && r > P.in - 0.2; };
      const [ax, az] = about(P.out - 0.03, a0), [bx, bz] = about(P.out - 0.03, a1); zone.wall(ax, az, bx, bz, 0.14, y0 - 0.3, y1 + 1.05); }
  }
  /* the terrace: a ring of stone about the shaft's head, open over the stair's last piece */
  const s0 = P.from + P.turn - 74 - 360 * 2, s1 = P.from + P.turn - 360 * 2, n = fine ? 30 : 15, T1 = top - 0.45;   /* the opening, 176 to 250 */
  for (let i = 0; i < n; i++) { const a0 = s1 + 360 * i / n, a1 = s1 + 360 * (i + 1) / n; M.ink(C.trim2, SURF.slab, 0.04); ring(P.R - 0.35, P.R + 0.2, a0, a1, T1 - 0.15, T1 - 0.15, top, top); }
  const cut = 286, nc = fine ? 24 : 12; for (let i = 0; i < nc; i++) { const a0 = s1 + cut * i / nc, a1 = s1 + cut * (i + 1) / nc; M.ink(C.flag[i % 2], SURF.slab, 0.05); ring(P.r - 0.6, P.R - 0.35, a0, a1, T1, T1, top, top); } for (let i = 0; i < 6; i++) { const a0 = s0 + 74 * i / 6, a1 = s0 + 74 * (i + 1) / 6; M.ink(C.flag[i % 2], SURF.slab, 0.05); ring(P.r - 0.6, P.in - 0.05, a0, a1, T1, T1, top, top); ring(P.out + 0.02, P.R - 0.35, a0, a1, T1, T1, top, top); }
  M.ink(C.flag[0], SURF.slab, 0.04); M.drum(cx, top - 0.4, cz, P.r - 0.5, P.r - 0.5, 0.4, sg, true, 1);
  M.ink(C.trim, SURF.plain, 0.05); { /* a star of eight let into it */ for (let i = 0; i < 8; i++) { const a = i * 45, p = (r, d) => { const [x, z] = about(r, d); return [x, top + 0.012, z]; }; Q(p(1.4, a - 22), p(i % 2 ? 3.4 : 4.3, a), p(1.4, a + 22), p(0.2, a), [0, 1, 0]); } }
  const bear = (x, z) => { let a = Math.atan2(x - cx, cz - z) / D2R; if (a < 0) a += 360; return a; };
  if (zone) { const f = zone.floor(cx, cz, P.R + 0.2, P.R + 0.2, 0, top); f.in = (x, z) => { const r = Math.hypot(x, z); if (r > P.R + 0.2) return false; const a = bear(cx + x, cz + z); return !(r > P.in - 0.05 && r < P.out + 0.02 && a > s0 && a < s1 - 0.5); }; }
  /* what holds it out from the shaft: great brackets of stone, kept off the stair's last turn */
  for (let i = 0; i < 12; i++) { const a = 260 + i * 15; if (a > 420) break; const p = (r, d, y) => { const [x, z] = about(r, d); return [x, y, z]; }, w = 3.2; M.ink(i % 2 ? C.dark : C.dark2, SURF.ruin, 0.06); for (const s of [-1, 1]) { const N = [s * Math.cos(a * D2R), 0, s * Math.sin(a * D2R)]; Q(p(P.r - 0.1, a + s * w, T1 - 0.1), p(P.R - 0.2, a + s * w * 0.62, T1 - 0.1), p(P.R - 0.2, a + s * w * 0.62, T1 - 0.7), p(P.r - 0.1, a + s * w, T1 - 6), N); } Q(p(P.r - 0.1, a - w, T1 - 6), p(P.r - 0.1, a + w, T1 - 6), p(P.R - 0.2, a + w * 0.62, T1 - 0.7), p(P.R - 0.2, a - w * 0.62, T1 - 0.7), [0, -1, 0], 0.5, 0.5, 0.8, 0.8); }
  M.ink(C.dark2, SURF.ruin, 0.05); for (let i = 0; i < 24; i++) ring(P.r - 0.1, P.r + 0.45, i * 15, i * 15 + 7, T1 - 0.9, T1 - 0.9, T1, T1);
  /* its parapet of iron: a gap where the bridge leaves; a rail about the opening on its two long sides and its head */
  const rail = (r, a0, a1, y) => { const m = Math.max(1, Math.round((a1 - a0) / (fine ? 11 : 24))); for (let i = 0; i < m; i++) { const b0 = a0 + (a1 - a0) * i / m, b1 = a0 + (a1 - a0) * (i + 1) / m, [ax, az] = about(r, b0), [bx, bz] = about(r, b1); M.ink(C.iron, SURF.plain, 0.03); ring(r - 0.06, r + 0.06, b0, b1, y + 1.0, y + 1.0, y + 1.1, y + 1.1); if (fine) { ring(r - 0.03, r + 0.03, b0, b1, y + 0.12, y + 0.12, y + 0.17, y + 0.17); M.drum(ax, y, az, 0.07, 0.07, 1.1, 5, false); for (let j = 1; j < 5; j++) { const [x, z] = about(r, b0 + (b1 - b0) * j / 5); M.drum(x, y + 0.15, z, 0.028, 0.028, 0.87, 4, false); } } if (zone) zone.wall(ax, az, bx, bz, 0.16, y - 0.3, y + 1.1); } const [ex, ez] = about(r, a1); if (fine) { M.ink(C.iron, SURF.plain, 0.03); M.drum(ex, y, ez, 0.07, 0.07, 1.1, 5, false); } };
  const gap = bridgeAt.half / P.R / D2R + 0.4; rail(P.R - 0.1, bridgeAt.deg + gap, bridgeAt.deg + 360 - gap, top); rail(P.out + 0.1, s0, s1 - 3, top); rail(P.in - 0.12, s0, s1 - 3, top); { const [ax, az] = about(P.in - 0.12, s0), [bx, bz] = about(P.out + 0.1, s0); M.ink(C.iron, SURF.plain, 0.03); ring(P.in - 0.12, P.out + 0.1, s0 - 0.5, s0 + 0.5, top + 1.0, top + 1.0, top + 1.1, top + 1.1); if (fine) for (let i = 1; i < 6; i++) { const [x, z] = about(P.in + (P.out - P.in) * i / 6, s0); M.drum(x, top, z, 0.03, 0.03, 1.0, 4, false); } if (zone) zone.wall(ax, az, bx, bz, 0.16, top - 0.3, top + 1.1); }
  if (fine) for (const d of [bridgeAt.deg - gap - 2, bridgeAt.deg + gap + 2, 20, 300]) { const [x, z] = about(P.R - 0.35, d); M.ink(C.iron, SURF.plain, 0.03); M.drum(x, top, z, 0.14, 0.07, 2.5, 6, false); K.in(0, top, 0, 0, () => K.lantern(x, 2.55, z, 1.2)); K.circle(x, z, 0.14, top, top + 3); if (lamps) lamps.push({ x, y: top + 2.9, z }); }
  /* the globe: a pedestal of three steps, a stem, the meridian and the horizon, four great feet */
  { const G0 = GUILD.globe, R = G0.R, gy = G0.y, hoop = (r, w, f, m) => { for (let i = 0; i < m; i++) { const a = i * TAU / m, b = (i + 1) * TAU / m, am = (a + b) / 2, o = f(Math.cos(am), Math.sin(am)), e = f(0, 0, 1), P4 = (q, rr, d) => { const v = f(Math.cos(q) * rr, Math.sin(q) * rr, d); return [cx + v[0], gy + v[1], cz + v[2]]; }; Q(P4(a, r, -w), P4(b, r, -w), P4(b, r, w), P4(a, r, w), o); Q(P4(a, r - 0.2, -w), P4(b, r - 0.2, -w), P4(b, r - 0.2, w), P4(a, r - 0.2, w), o.map((v) => -v)); for (const s of [-1, 1]) Q(P4(a, r - 0.2, s * w), P4(b, r - 0.2, s * w), P4(b, r, s * w), P4(a, r, s * w), e.map((v) => v * s)); } };
    const m = fine ? 32 : 14; for (let k = 0; k < 3; k++) { const r = 2.0 - k * 0.45, y = top + 0.3 * (k + 1); M.ink(k % 2 ? C.dark : C.trim2, SURF.slab, 0.05); M.drum(cx, top, cz, r, r, 0.3 * (k + 1), fine ? 16 : 8, true, 0.9); if (zone) { const f = zone.floor(cx, cz, r, r, 0, y); f.in = (x, z) => x * x + z * z < r * r; } }
    M.ink(C.iron, SURF.plain, 0.03); M.drum(cx, top + 0.9, cz, 0.55, 0.26, 1.5, 8, false); K.circle(cx, cz, 0.4, top, gy - R + 0.2); hoop(R, 0.16, (u, v, d = 0) => [u, v, d], m); M.ink(0x5a4a2c, SURF.plain, 0.06); hoop(R + 0.22, 0.2, (u, v, d = 0) => [u, d, v], m); M.ink(C.iron, SURF.plain, 0.03); hoop(R - 0.02, 0.1, (u, v, d = 0) => [d, v, u], m);
    for (let i = 0; i < 4; i++) { const a = 45 + i * 90, w = 1.6, p = (r, y, s) => { const [x, z] = about(r, a + s * w * 3 / Math.max(r, 1)); return [x, y, z]; }; const c4 = [[1.3, top + 0.6], [3.2, top + 1.2], [4.3, top + 3.4], [R + 0.3, gy]]; for (let j = 0; j < 3; j++) for (const s of [-1, 1]) Q(p(c4[j][0], c4[j][1], s), p(c4[j + 1][0], c4[j + 1][1], s), p(c4[j + 1][0] + 0.25, c4[j + 1][1] - 0.05, s), p(c4[j][0] + 0.12, c4[j][1] - 0.28, s), [s * Math.cos(a * D2R), 0, s * Math.sin(a * D2R)]); for (let j = 0; j < 3; j++) for (const e of [0, 1]) Q(p(c4[j][0] + e * 0.18, c4[j][1] - e * 0.2, -1), p(c4[j][0] + e * 0.18, c4[j][1] - e * 0.2, 1), p(c4[j + 1][0] + e * 0.25, c4[j + 1][1], 1), p(c4[j + 1][0] + e * 0.25, c4[j + 1][1], -1), [(e ? 1 : -1) * Math.sin(a * D2R), 0, -(e ? 1 : -1) * Math.cos(a * D2R)]); }
    /* the horizon holds whoever lands on it, and its feet are in the way of whoever walks into them */
    if (zone) { const f = zone.floor(cx, cz, R + 0.3, R + 0.3, 0, gy + 0.2); f.in = (x, z) => { const r = Math.hypot(x, z); return r > R - 0.15 && r < R + 0.35; }; for (let i = 0; i < 4; i++) { const [x, z] = about(3.6, 45 + i * 90); zone.circle(x, z, 0.35, top, top + 2.2); } } }
}

/* the light in the globe: the white heart, four rings turning each on its own axis, and a band of writing round the shaft */
const mat = () => lambert({ vertexColors: true, side: THREE.DoubleSide }, {
  key: 'ironhaven:globe', vpars: 'attribute vec4 spin; varying float vHot;',
  vmain: /* glsl */`{ vHot = spin.w; if (length(spin.xyz) > 0.5) { float a = uTime * spin.w, c = cos(a), s = sin(a); vec3 k = spin.xyz; transformed = transformed * c + cross(k, transformed) * s + k * dot(k, transformed) * (1.0 - c); } }`,
  fpars: 'varying float vHot; uniform float uNight; vec3 kEm;\n#define GLOBE vec3(0.62, 0.9, 0.86)\n', fcolor: /* glsl */`{ float b = 0.85 + 0.15 * sin(uTime * 0.7 + vWPos.y * 0.8), lit = smoothstep(0.0, 0.7, uNight); kEm = GLOBE * vColor.g * b * (vHot < -0.9 ? uNight : mix(0.05, 1.0, lit)); diffuseColor.rgb = vHot < -0.9 ? vec3(0.02, 0.03, 0.035) : mix(vec3(0.018, 0.019, 0.022), vec3(0.15, 0.108, 0.048), vColor.r); }`, flight: 'outgoingLight += kEm;',
});
/* four rings, one inside the next, dark iron and old brass by turns: a colour's red here is how much brass a thing is, its
   green how brightly it glows after dark (`mat`: one pale light, thin, all but out by day) */
const RINGS = [0, 1, 0, 1];
/* the tower's windows by night: where each stands (`mageTower` draws the same ones dark), lit here because the light is a colder one than the kit's */
const PC = GUILD.tower.turn / GUILD.tower.n;
export function globe() {
  const pos = [], nor = [], col = [], spin = [], idx = [], P = GUILD.tower, gy = GUILD.globe.y;
  const vert = (p, n, c, s) => { pos.push(...p); nor.push(...n); col.push(...c); spin.push(...s); return pos.length / 3 - 1; };
  RINGS.forEach((brass, i) => { const r = 3.7 - i * 0.62, t = 0.055, m = 48, tilt = 0.5 + i * 0.75, ax = [Math.cos(i * 1.9) * 0.9, 0.44, Math.sin(i * 1.9) * 0.9], l = Math.hypot(...ax), sp = [ax[0] / l, ax[1] / l, ax[2] / l, (i % 2 ? -1 : 1) * (0.16 + i * 0.05)], ct = Math.cos(tilt), st = Math.sin(tilt), at = pos.length / 3;
    for (let k = 0; k <= m; k++) { const a = k * TAU / m; for (let j = 0; j < 4; j++) { const b = j * TAU / 4 + 0.4, rr = r + Math.cos(b) * t, y = Math.sin(b) * t * 2.2, u = Math.cos(a) * rr, v = Math.sin(a) * rr; vert([u, v * ct - y * st, v * st + y * ct], [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], [brass, j === 2 || j === 1 ? 1.0 : 0.0, 0], sp); } }
    for (let k = 0; k < m; k++) for (let j = 0; j < 4; j++) { const a = at + k * 4 + j, b = at + k * 4 + (j + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
    /* a bead on each ring */
    const at2 = pos.length / 3, q = 0.17, c0 = [0, r * ct, r * st]; for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) vert(c0.map((v, e) => v + d[e] * q), d, [1, 0.9, 0], sp); for (const [a, b, c] of [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) idx.push(at2 + a, at2 + b, at2 + c); });
  for (let k = 3; k < P.n - 5 /* (the last would come up through the terrace) */; k += 3) { const a = P.from + PC * (k + 0.5), [x, z] = about(P.r * 0.992 + 0.125, a), y = GUILD.base + GUILD.wing.top + (P.deck - GUILD.base - GUILD.wing.top) / P.n * k + 1.95, t = [-Math.cos(a * D2R), -Math.sin(a * D2R)], at = pos.length / 3, w = 0.41, out = [[-w, 0], [w, 0], [w, 1.75], [0.62 * w, 2.3], [0, 2.62], [-0.62 * w, 2.3], [-w, 1.75]]; for (const [u, v] of out) vert([x - P.x + t[0] * u, y + v - gy, z - P.z + t[1] * u], [0, 1, 0], [0, 0.7, 0], [0, 0, 0, -1]); for (let i = 1; i < out.length - 1; i++) idx.push(at, at + i, at + i + 1); }
  const s = new THREE.IcosahedronGeometry(0.4, 2), sp = s.attributes.position, at = pos.length / 3; for (let i = 0; i < sp.count; i++) { vert([sp.getX(i), sp.getY(i), sp.getZ(i)], [sp.getX(i) / 0.4, sp.getY(i) / 0.4, sp.getZ(i) / 0.4], [0.6, 1.5, 0], [0, 0, 0, 0]); idx.push(at + i); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['spin', spin, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -20, 0), 32);
  const m = new THREE.Mesh(g, mat()); m.name = 'ironhaven:mages-globe'; m.position.set(P.x, gy, P.z); m.castShadow = m.receiveShadow = false; m.updateMatrix(); m.matrixAutoUpdate = false; return m;
}
