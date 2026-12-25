/* The three places round Ironhaven that ask for a power (Session 3571; docs/regions/ironhaven.md, the bar's three):
     the eyrie    a pillar of the red cliff north-east of the city, broken off level at 346 m, with a great nest on it.
                  A glide off the beacon's top comes in over it, or one who has less to spend rides the warm air that
                  stands against the cliff's foot south of it (`EYRIE.air`; the big birds go round in it). Too high by
                  6 m for the great jump from the foot (80 m; 259 + 80)
     the lamp     the old signal tower on the Brow, 26 m, its stair fallen and its door choked: the great jump alone.
                  Nothing high enough to glide from stands within a kilometre. Under it, in the lee of the ridge, the
                  outlaws who prey on the road from La Porte Grise
     the pier     the broken pier, 50 m west of the Vault's way. Its deck lies 214.35 m, the lake between 213.8 and
                  216.2: at low water (four to eight, morning and evening) it is 55 m of dry run-up to a fallen slab
                  that throws a runner with the wind behind them over twelve metres of water to the pier's head. At
                  high water six metres of the slab stand clear, too few for the wind to gather. The head's sides are
                  sheer and 2.2 m over the highest water, so a swimmer gets nothing from it. (The great jump does it too)
   What was measured is in docs/devlog/3571.md. Names are drafts. Every number a first guess */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { TIDE } from './ironhaven.js';
import { ring, mass, floorIn, grow, hex, beam } from './ironhaven-outside-kit.js';
import { frame, lump, stones, hearth, dryWall, RED, GREY } from './ironhaven-heath-kit.js';

const CAP = 0xa98469, HIGH = TIDE.mean + TIDE.half;
export const EYRIE = { x: 322, z: -658, top: 346, air: { id: 'heath:eyrie', zone: 'ironhaven', x: 288, z: -600, r: 18, tall: 126 } };
export const LAMP = { x: -90, z: 566, half: 4.4, tall: 26, camp: { x: -92, z: 594 } };
export const PIER = { x: 400, z0: -28, z1: 28, deck: 214.35, half: 2.5, lip: 37, rise: 218.9, head: { x: 400, z: 56.5, rx: 8, rz: 7.2, top: 218.4 } };

export function buildEyrie(zone, out) {
  const E = EYRIE, M = new Mesher(35711), R = rng('ironhaven:eyrie');
  /* the pillar: one outline carried down, wider as it goes, so that nothing on the way up is a step */
  const base = ring(R, E.x, E.z, 9.4, 8.4, 17, 0.09), lev = [[346, 0], [341, 0.7], [335, 0.5], [329, 1.8], [322, 1.9], [314, 3.2], [305, 3.6], [296, 5.2], [286, 6], [272, 8]];
  for (let i = 0; i < lev.length - 1; i++) { const [y1, d1] = lev[i], [y0, d0] = lev[i + 1]; zone.prism(grow(base, (d0 + d1) / 2 + 0.1), y0 - 2, i ? y1 : y1 - 0.45); }
  /* drawn as one skin of broken faces, corner by corner: ribs that run down it and lean, each corner in or out and up or
     down by its own, a bed here and there that stands proud; nowhere a level edge (as first drawn it was drum on drum) */
  { const inkP = [0xa47a60, 0x9f755b, 0xa98066, 0x9b7259, 0xa67c61], n = base.length, out = (y) => { for (let i = 0; i < lev.length - 1; i++) if (y <= lev[i][0] && y >= lev[i + 1][0]) { const t = (lev[i][0] - y) / (lev[i][0] - lev[i + 1][0]); return lev[i][1] + (lev[i + 1][1] - lev[i][1]) * t; } return lev[lev.length - 1][1]; };
    const rib = base.map((_, j) => (j % 3 ? R.range(-0.75, -0.05) : R.range(0.2, 0.5))), rows = []; let y = E.top; while (y > 272) { rows.push(y); y -= rows.length < 2 ? 1.5 : R.range(2.4, 6.2) * (1 + (E.top - y) / 90); } rows.push(272);
    const L = rows.map((yy, i) => { const bed = i > 1 && R.chance(0.4) ? R.range(0.15, 0.4) : 0, o = grow(base, out(yy)); return o.map((q, j) => { const c = [E.x, E.z], dx = q[0] - c[0], dz = q[1] - c[1], l = Math.hypot(dx, dz), d = i ? rib[(j + Math.floor(i / 5)) % n] + bed + R.range(-0.22, 0.2) : R.range(-0.1, 0.25), k = 1 + d / l; return [c[0] + dx * k, yy + (i ? R.range(-1.15, 1.15) : -R.range(0.02, 0.6)), c[1] + dz * k]; }); });
    for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, U = L[i], V = L[i + 1], ka = 0.92, kb = 1; M.ink(inkP[(Math.floor((j + i * 0.4) / 3) * 2 + Math.floor(i / 3)) % 5], SURF.plaster, 0.1); if (R.chance(0.5)) M.tri(V[k], V[j], U[j], ka, ka, kb).tri(V[k], U[j], U[k], ka, kb, kb); else M.tri(V[k], V[j], U[k], ka, ka, kb).tri(V[j], U[j], U[k], ka, kb, kb); }
    /* its top: thin earth, worn to the rock at the rim */
    const inr = grow(base, -1.5).map((q) => [q[0], E.top + 0.015, q[1]]); for (let j = 0; j < n; j++) { const k = (j + 1) % n; M.ink(0x8a6a4c, SURF.plaster, 0.06).tri(inr[j], [E.x, E.top + 0.02, E.z], inr[k]); M.ink(R.pick(inkP), SURF.plaster, 0.1).tri(L[0][k], L[0][j], inr[j], 1, 1, 1).tri(L[0][k], inr[j], inr[k], 1, 1, 1); }
    stones(M, R, 40, () => { const a = R.range(0, 6.283), r = R.range(4, 8.4); return [E.x + Math.cos(a) * r, E.top, E.z + Math.sin(a) * r * 0.9]; }, 0.07, 0.4, RED); }
  /* the head of it, split: tall leaning flakes stood against the pillar all round, each ending at a height of its own (none so low that the great jump finds it: that tops out at 339) */
  for (const [a, y1, y0, r] of [[0.35, 346.9, 320, 2.5], [1.0, 344.7, 318, 1.9], [1.55, 347.3, 322, 2.3], [2.3, 345.4, 317, 2.7], [3.0, 346.6, 321, 2.0], [5.55, 344.4, 319, 2.2], [6.0, 345.8, 324, 1.5]]) { const q = [E.x + Math.cos(a) * 8.7, E.z + Math.sin(a) * 7.8]; lump(M, zone, R, q[0], q[1], r, y0, y1 - y0, { ink: [0xa47a60, 0x9b7259, 0x93694f, 0xa98066], lean: 0.03, n: 6 }); }
  floorIn(zone, base, E.top);
  /* broken rock along its back, where it leans on the cliff, and two teeth at its edge */
  for (const [dx, dz, r, h] of [[-5.6, -5.2, 2.2, 3.4], [-1.6, -6.8, 2.6, 4.6], [3.6, -5.9, 2.4, 3.1], [7.2, -2.6, 1.5, 1.7], [-7.8, 0.6, 1.2, 1.3]]) lump(M, zone, R, E.x + dx, E.z + dz, r, E.top, h);
  /* the nest: boughs as thick as an arm laid round and round, a stride and a half across the hollow, old feathers and bones in it */
  const nx = E.x + 1.9, nz = E.z + 0.6, y = E.top;
  for (let i = 0; i < 74; i++) { const a = R.range(0, 6.283), k = R(), r = 1.75 + 0.75 * k, h = 0.12 + 0.7 * (1 - Math.abs(k - 0.45)) * R.range(0.3, 1); M.ink(R.pick([0x6d5a45, 0x57473a, 0x7f6d57, 0x4a3d32]), SURF.wood, 0.14); const L = R.range(0.6, 1.25), t = a + Math.PI / 2 + R.range(-0.35, 0.35), px = nx + Math.cos(a) * r, pz = nz + Math.sin(a) * r, d = [Math.cos(t) * L, R.range(-0.16, 0.2), Math.sin(t) * L], w = R.range(0.06, 0.13); beam(M, [px - d[0], y + h - d[1], pz - d[2]], [px + d[0], y + h + d[1], pz + d[2]], w, w); }
  M.ink(0x4c4031, SURF.thatch, 0.15).drum(nx, y - 0.1, nz, 1.9, 1.6, 0.3, 11);
  for (let i = 0; i < 12; i++) { const a = R.range(0, 6.283), r = R.range(0.2, 1.3), px = nx + Math.cos(a) * r, pz = nz + Math.sin(a) * r; if (i < 7) M.ink(0xd6cfbd, SURF.plain, 0.06).log(px, y + 0.24, pz, 0.03, R.range(0.12, 0.3), 5, R.range(0, 3)); else M.ink(0xb9a78c, SURF.plain, 0.1).box(px, y + 0.22, pz, 0.24, 0.012, 0.05, R.range(0, 3)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; zone.box(nx + Math.cos(a) * 2.1, nz + Math.sin(a) * 2.1, 0.42, 0.75, -a, y - 1, y + 0.62); }
  zone.floor(nx, nz, 1.3, 1.3, 0, y + 0.2);
  /* a dead pine out of a crack, the mark of the place from below */
  { const px = E.x - 6.4, pz = E.z - 2.6, t = [[px, y - 0.4, pz], [px - 0.5, y + 2.6, pz + 0.4], [px - 0.2, y + 5.1, pz + 1.1], [px - 1.0, y + 7.2, pz + 1.3]]; M.ink(0x8c8274, SURF.wood, 0.1); t.slice(0, 3).forEach((a, i) => beam(M, a, t[i + 1], 0.34 - i * 0.09, 0.34 - i * 0.09));
    for (const [k, dx, dy, dz] of [[1, 1.7, 0.7, 0.5], [1, -1.5, 0.9, 1.0], [2, 1.2, 0.9, -0.9], [2, -1.6, 0.4, -0.3]]) beam(M, t[k], [t[k][0] + dx, t[k][1] + dy, t[k][2] + dz], 0.12, 0.12); zone.circle(px - 0.1, pz + 0.1, 0.3, y - 1, y + 3); }
  /* what the nest was made round: a chest a climber hauled up, roped to an iron pin, his pack rotted beside it */
  const c = [E.x - 2.7, E.z - 2.6]; M.ink(0x5b4a35, SURF.cloth, 0.1).box(c[0] - 1.5, y + 0.16, c[1] + 0.1, 0.34, 0.17, 0.26, 0.4); M.ink(0x34322f, SURF.plain, 0.05).log(c[0] + 1.1, y + 0.18, c[1] + 0.1, 0.04, 0.05, 6, 0).box(c[0] + 1.1, y + 0.16, c[1], 0.03, 0.2, 0.03);
  M.ink(0xa08a62, SURF.thatch, 0.08); beam(M, [c[0] + 0.45, y + 0.12, c[1] - 0.1], [c[0] + 1.1, y + 0.26, c[1]], 0.05, 0.05);
  out.chests.push({ id: 'ih-eyrie-head', x: c[0], z: c[1], yaw: Math.PI, reach: 3 });
  return { mesh: M.mesh('ih-eyrie'), at: [E.x, 320, E.z], far: 1e9 };
}

export function buildLamp(zone, out) {
  const T = LAMP, M = new Mesher(35712), R = rng('ironhaven:lamp'), h = T.half, g0 = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => heightAt(T.x + a * h, T.z + b * h))) - 0.6, g = heightAt(T.x, T.z), top = g + T.tall;
  /* the shaft: courses of squared stone a little narrower as they rise, a band at each storey */
  const N = 5; for (let i = 0; i < N; i++) { const y0 = i ? g + T.tall * i / N : g0, y1 = g + T.tall * (i + 1) / N, k = h - i * 0.09; M.ink(GREY[i % 4], SURF.ruin, 0.08).box(T.x, (y0 + y1) / 2, T.z, k, (y1 - y0) / 2, k, 0, i ? 0.96 : 0.7, i === N - 1 ? 0 : 1); if (i) M.ink(0x6f6a60, SURF.block, 0.08).box(T.x, y0, T.z, k + 0.16, 0.16, k + 0.16, 0, 0.9); zone.box(T.x, T.z, k, k, 0, y0 - 2, i === N - 1 ? y1 - 0.45 : y1); }
  /* its corners, buttressed to a third of its height, one buttress gone */
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1]]) { const x = T.x + a * (h + 0.3), z = T.z + b * (h + 0.3), t = g + 7.6; M.ink(0x7a7468, SURF.block, 0.1).box(x, (g0 + t) / 2, z, 0.75, (t - g0) / 2, 0.75, 0, 0.75); hex(M, [[x - 0.75, t, z - 0.75], [x + 0.75, t, z - 0.75], [x + 0.75 - (a > 0 ? 0.7 : 0), t + 1.1, z - 0.75 + (b < 0 ? 0.7 : 0)], [x - 0.75 + (a < 0 ? 0.7 : 0), t + 1.1, z - 0.75 + (b < 0 ? 0.7 : 0)], [x - 0.75, t, z + 0.75], [x + 0.75, t, z + 0.75], [x + 0.75 - (a > 0 ? 0.7 : 0), t + 1.1, z + 0.75 - (b > 0 ? 0.7 : 0)], [x - 0.75 + (a < 0 ? 0.7 : 0), t + 1.1, z + 0.75 - (b > 0 ? 0.7 : 0)]]); zone.box(x, z, 0.75, 0.75, 0, g0 - 2, t + 0.8); }
  /* slits, and the door on the south: an arch, and what fell inside it spilling out over the sill */
  M.ink(0x17161a, SURF.plain, 0.03); for (const [a, b, yy] of [[0, 1, 11], [0, 1, 18], [1, 0, 8.5], [1, 0, 16], [-1, 0, 13], [-1, 0, 20], [0, -1, 9], [0, -1, 17]]) M.box(T.x + a * (h - 0.09 * Math.floor(yy / 5.2) + 0.01), g + yy, T.z + b * (h - 0.09 * Math.floor(yy / 5.2) + 0.01), a ? 0.03 : 0.16, 0.8, a ? 0.16 : 0.03);
  M.box(T.x, g + 1.2, T.z + h + 0.01, 0.95, 1.5, 0.03); M.ink(0x6f6a60, SURF.block, 0.1); for (const e of [-1, 1]) M.box(T.x + e * 1.2, g + 1.1, T.z + h + 0.1, 0.26, 1.7, 0.16); M.box(T.x, g + 2.95, T.z + h + 0.1, 1.55, 0.27, 0.18);
  const rub = (x, z, r, hh) => lump(M, zone, R, x, z, r, heightAt(x, z) - 0.1, hh, { ink: GREY });
  rub(T.x - 0.5, T.z + h + 0.75, 0.95, 1.5); rub(T.x + 0.75, T.z + h + 1.0, 0.8, 1.05); rub(T.x + 0.1, T.z + h + 1.95, 0.7, 0.6); rub(T.x - 1.6, T.z + h + 1.6, 0.6, 0.5); rub(T.x - h - 1.4, T.z + 3.2, 1.2, 1.1); rub(T.x - h - 2.2, T.z + 5.1, 0.8, 0.6);
  /* where the outside stair hung: sockets, and three treads left of it far too high to reach */
  for (let i = 0; i < 3; i++) { M.ink(0x7a7468, SURF.block, 0.1).box(T.x - h - 0.35, g + 14.2 + i * 0.42, T.z - 1.4 + i * 0.6, 0.55, 0.12, 0.3); }
  /* the top: a floor of flags behind a broken parapet, wind-worn on the west; the fire basket on its post, cold; a store box of the watch */
  const p = h - 0.36; M.ink(0x7b766b, SURF.slab, 0.08).box(T.x, top - 0.02, T.z, p + 0.32, 0.06, p + 0.32); floorIn(zone, [[T.x - p - 0.3, T.z - p - 0.3], [T.x + p + 0.3, T.z - p - 0.3], [T.x + p + 0.3, T.z + p + 0.3], [T.x - p - 0.3, T.z + p + 0.3]], top + 0.04).high = false;
  for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) { const u = -p + (i + 0.5) * (2 * p / 7), hh = s === 3 ? (i < 2 ? 0.35 : 0) : s === 0 && (i === 2 || i === 3) ? 0 : i % 2 ? 0.55 : 1.15 - R.range(0, 0.18); if (!hh) continue; const x = T.x + (s === 0 ? u : s === 2 ? -u : s === 1 ? p : -p), z = T.z + (s === 0 ? -p : s === 2 ? p : s === 1 ? u : -u), a = s % 2 ? [0.3, p / 7 + 0.02] : [p / 7 + 0.02, 0.3]; M.ink(R.pick(GREY), SURF.block, 0.12).box(x, top + hh / 2, z, a[0], hh / 2, a[1]); zone.box(x, z, a[0], a[1], 0, top - 1, top + hh); }
  { const x = T.x + 1.2, z = T.z + 0.9, y = top + 0.04; M.ink(0x5d5950, SURF.block, 0.1).drum(x, y, z, 1.05, 0.95, 0.42, 9); M.ink(0x2f2c2b, SURF.plain, 0.08).box(x, y + 1.05, z, 0.08, 0.7, 0.08); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), s = Math.sin(a); beam(M, [x + c * 0.3, y + 1.6, z + s * 0.3], [x + c * 0.78, y + 2.5, z + s * 0.78], 0.05, 0.05); beam(M, [x + c * 0.78, y + 2.5, z + s * 0.78], [x + Math.cos(a + 0.785) * 0.78, y + 2.5, z + Math.sin(a + 0.785) * 0.78], 0.05, 0.05); beam(M, [x + c * 0.55, y + 2.06, z + s * 0.55], [x + Math.cos(a + 0.785) * 0.55, y + 2.06, z + Math.sin(a + 0.785) * 0.55], 0.04, 0.04); }
    M.ink(0x1b1817, SURF.wood, 0.1).log(x, y + 1.78, z, 0.1, 0.4, 6, 0.4).log(x, y + 1.92, z + 0.05, 0.09, 0.42, 6, 1.9); zone.circle(x, z, 1.0, y - 1, y + 0.42); zone.circle(x, z, 0.5, y - 1, y + 2.5); }
  M.ink(0x4a3a2b, SURF.wood, 0.12); for (let i = 0; i < 5; i++) M.log(T.x + 2.6, top + 0.16 + (i > 2 ? 0.2 : 0), T.z - 2.9 + (i % 3) * 0.26 + (i > 2 ? 0.13 : 0), 0.11, 0.8, 6, 0); zone.box(T.x + 2.6, T.z - 2.64, 0.8, 0.4, 0, top - 1, top + 0.45);
  out.chests.push({ id: 'ih-lamp', x: T.x - 2.3, z: T.z - 2.2, yaw: Math.PI, reach: 3 });

  /* the outlaws under it, out of the wind and out of the city's sight: a fire, three shelters of stolen sailcloth round it, a cart that never
     got to Ironhaven, and what came off it */
  const C = T.camp, F = hearth(M, zone, C.x, C.z, true); out.fires.push(F); out.smokes.push({ x: C.x, y: F.y + 0.8, z: C.z, k: 0.8, s: 0.8 });
  for (const [dx, dz, tw, col] of [[-6.2, -1.2, 0.1, 0x8a7a5c], [-2.4, -5.6, -0.1, 0x6d5a45], [5.6, -3.4, 0.12, 0x7c6f5e]]) {
    const yaw = Math.atan2(dx, dz) + tw, W = frame(C.x + dx, C.z + dz, yaw), y = heightAt(C.x + dx, C.z + dz) - 0.05, P = (u, v, w) => { const q = W(u, w); return [q[0], y + v, q[1]]; };   /* its open side is its front, turned to the fire */
    M.ink(0x4a3524, SURF.wood, 0.1); for (const u of [-1.7, 1.7]) beam(M, P(u, -0.3, -0.9), P(u, 2.05, -0.9), 0.11, 0.11, { yaw }); beam(M, P(-1.9, 2.0, -0.9), P(1.9, 2.0, -0.9), 0.09, 0.09);
    M.ink(col, SURF.cloth, 0.08).cloth(P(-1.85, 2.06, -0.95), P(1.85, 2.06, -0.95), P(2.0, -0.1, 1.7), P(-2.0, -0.1, 1.7), 0.35); M.ink(0x5d4a33, SURF.thatch, 0.1).box(...P(0, 0.1, 0.2), 0.95, 0.09, 0.5, yaw);
    for (const u of [-1.7, 1.7]) { const q = W(u, -0.9); zone.circle(q[0], q[1], 0.12, y - 1, y + 2); } const b = W(0, 1.35); zone.box(b[0], b[1], 1.95, 0.3, yaw, y - 1, y + 0.9);
  }
  { const W = frame(C.x + 6.6, C.z + 3.8, 0.5), y = heightAt(C.x + 6.6, C.z + 3.8), P = (u, v, w) => { const q = W(u, w); return [q[0], y + v, q[1]]; };   /* the cart: down on one axle, a wheel off and lying by it */
    M.ink(0x5f4a34, SURF.wood, 0.12); hex(M, [P(-0.75, 0.72, -1.5), P(0.75, 0.24, -1.5), P(0.75, 0.36, -1.5), P(-0.75, 0.84, -1.5), P(-0.75, 0.72, 1.5), P(0.75, 0.24, 1.5), P(0.75, 0.36, 1.5), P(-0.75, 0.84, 1.5)]);
    for (const e of [-1, 1]) { const yb = e < 0 ? 0.84 : 0.36; for (let i = 0; i < 2; i++) beam(M, P(e * 0.76, yb + 0.18 + i * 0.24, -1.5), P(e * 0.76, yb + 0.18 + i * 0.24, 1.5), 0.05, 0.18); } beam(M, P(-0.3, 0.6, -1.5), P(-0.4, 0.1, -3.3), 0.1, 0.1); beam(M, P(0.4, 0.35, -1.5), P(0.3, 0.05, -3.3), 0.1, 0.1);
    const wheel = (c, nrm, r) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = a + 0.6283, at = (t, k) => nrm === 'x' ? [c[0], c[1] + Math.cos(t) * k, c[2] + Math.sin(t) * k] : [c[0] + Math.cos(t) * k, c[1], c[2] + Math.sin(t) * k]; beam(M, P(...at(a, r)), P(...at(b, r)), 0.1, 0.1); if (i % 2) beam(M, P(...c), P(...at(a, r)), 0.06, 0.06); } };
    M.ink(0x4b3a2a, SURF.wood, 0.1); wheel([-0.92, 0.62, 0.3], 'x', 0.62); wheel([1.9, 0.07, 0.9], 'y', 0.62); const b = W(0, 0); zone.box(b[0], b[1], 0.95, 1.55, 0.5, y - 1, y + 1.0);
    for (const [u, w, s, tw] of [[2.6, -1.2, 0.42, 0.3], [2.2, -2.1, 0.33, 1.0], [-2.3, 0.4, 0.38, 0.7]]) { const q = W(u, w), gy = heightAt(q[0], q[1]); M.ink(0x6b4f33, SURF.wood, 0.1).box(q[0], gy + s - 0.04, q[1], s, s, s, tw); zone.box(q[0], q[1], s, s, tw, gy - 1, gy + s * 2 - 0.04); zone.floor(q[0], q[1], s, s, tw, gy + s * 2 - 0.04); }
    M.ink(0x8a7450, SURF.cloth, 0.12); for (const [u, w] of [[-1.7, -1.2], [-2.0, -0.75], [-1.75, -0.95]]) { const q = W(u, w), gy = heightAt(q[0], q[1]); M.drum(q[0], gy - 0.05, q[1], 0.3, 0.2, 0.55, 7, true, 0.7); } }
  { const q = [C.x + 1.4, C.z - 4.9]; out.chests.push({ id: 'ih-tollbox', x: q[0], z: q[1], yaw: Math.PI, reach: 1, lock: 1 }); }
  return { mesh: M.mesh('ih-lamp'), at: [T.x, g + 13, T.z], far: 1e9 };
}

export function buildPier(zone, out) {
  const P = PIER, M = new Mesher(35713), R = rng('ironhaven:pier'), D = P.deck, wet = HIGH + 0.12, STONE = [0x5a6063, 0x646a6c, 0x52585b, 0x6c7172];
  const k = (y) => (y < wet ? 0.6 : 0.95);
  /* the deck: stone piers with their footings on the bed, and slabs across them. It has sunk a man's height since it was built and is green with weed */
  for (let z = P.z0 + 3; z <= P.z1; z += 7.4) { const g = heightAt(P.x, z) - 1; if (g < D - 1.4) M.ink(STONE[2], SURF.plaster, 0.16).box(P.x, (g + D - 0.5) / 2, z, P.half - 0.35, (D - 0.5 - g) / 2, 1.0, 0, 0.45); }
  for (let z = P.z0; z < P.z1 - 0.2;) { const l = Math.min(R.range(1.7, 2.9), P.z1 - z), c = z + l / 2, e = R.range(0, 0.35), s = R.range(-0.25, 0.25); M.ink(R.chance(0.35) ? 0x4c5a48 : R.pick(STONE), SURF.plaster, 0.15).box(P.x + s * 0.4, D - 0.27, c, P.half - e * 0.5 + 0.1, 0.27, l / 2 - 0.035, R.range(-0.02, 0.02), 0.62); z += l; }
  zone.floor(P.x, (P.z0 + P.z1) / 2, P.half, (P.z1 - P.z0) / 2 + 0.1, 0, D); zone.box(P.x, (P.z0 + P.z1) / 2, P.half, (P.z1 - P.z0) / 2, 0, D - 1.0, D - 0.45);
  /* the bollards along its edges, that show where it lies when the lake is over it */
  for (let z = P.z0 + 6; z < P.z1; z += 12) for (const e of [-1, 1]) { const x = P.x + e * (P.half - 0.3), t = R.range(2.5, 2.9), lean = R.range(-0.12, 0.12); M.ink(0x4d4037, SURF.wood, 0.12); beam(M, [x, D - 1.5, z], [x + lean, D + t, z + R.range(-0.1, 0.1)], 0.3, 0.3); zone.circle(x, z, 0.2, D - 2, D + t); }
  /* the span that fell: one end on the last pier's stump, thrown up at the lake like a hand */
  { const a = P.z1 - 0.3, b = P.lip, y = (z) => D + (P.rise - D) * Math.max(0, Math.min(1, (z - P.z1) / (P.lip - P.z1))), w = P.half + 0.05, n = 5;
    for (let i = 0; i < n; i++) { const z0 = a + (b - a) * i / n + 0.03, z1 = a + (b - a) * (i + 1) / n - 0.03, y0 = y(z0), y1 = y(z1); M.ink(i < 2 ? 0x4c5a48 : STONE[i % 4], SURF.plaster, 0.13); hex(M, [[P.x - w, y0 - 0.7, z0], [P.x + w, y0 - 0.7, z0], [P.x + w, y0, z0], [P.x - w, y0, z0], [P.x - w, y1 - 0.7, z1], [P.x + w, y1 - 0.7, z1], [P.x + w, y1, z1], [P.x - w, y1, z1]], k(y0)); }
    const m = (P.z1 + P.lip) / 2; zone.floor(P.x, m, w, (P.lip - P.z1) / 2, 0, (lx, lz) => y(m + lz)); for (let i = 0; i < 12; i++) { const z0 = P.z1 + (P.lip - P.z1) * i / 12, z1 = P.z1 + (P.lip - P.z1) * (i + 1) / 12; zone.box(P.x, (z0 + z1) / 2, w, (z1 - z0) / 2, 0, y(z0) - 0.65, y(z0)); }
    /* what holds it up: the stump it broke over */
    const pts = ring(R, P.x, 34.2, 3.0, 1.5, 9, 0.08), g = heightAt(P.x, 34.2) - 1; M.ink(STONE[2], SURF.plaster, 0.16); mass(M, R, pts, g, 216.6, { bands: 2, wet, foot: 0.6, rough: 0.2 }); zone.prism(pts, g, 216.6);
    for (const e of [-1, 1]) beam(M, [P.x + e * 1.7, 217.9, P.lip - 0.4], [P.x + e * 1.7, 218.5, P.lip + 0.75], 0.09, 0.09); }   /* two cramps of iron, torn */
  /* the head: sheer all round, a kerb broken away on the side the pier came to it */
  const H = P.head, pts = ring(R, H.x, H.z, H.rx, H.rz, 14, 0.03), bed = heightAt(H.x, H.z) - 1.5; M.ink(STONE[0], SURF.stone, 0.1); mass(M, R, pts, bed, H.top, { bands: 4, wet, foot: 0.12, rough: 0.05, cap: 0x6a7072, capSurf: SURF.slab }); zone.prism(pts, bed - 2, H.top - 0.45); floorIn(zone, pts, H.top);
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (mz < H.z - 3.2 || R.chance(0.16)) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 - 0.04, yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), ix = mx + (H.x - mx) * 0.04, iz = mz + (H.z - mz) * 0.04; M.ink(STONE[3], SURF.stone, 0.12).box(ix, H.top + 0.24, iz, l, 0.26, 0.3, yaw); zone.box(ix, iz, l, 0.3, yaw, H.top - 1, H.top + 0.5); }
  /* the lamp-house: four corners and two walls of it, the roof long gone and its iron lantern hung from the one beam */
  { const x = H.x + 0.6, z = H.z + 2.7, y = H.top, w = 2.3, d = 1.9; const wall = (cx, cz, hx, hz, h) => { M.ink(R.pick(STONE), SURF.stone, 0.12).box(cx, y + h / 2, cz, hx, h / 2, hz); zone.box(cx, cz, hx, hz, 0, y - 1, y + h); };
    for (const [a, b, h] of [[-1, -1, 3.6], [1, -1, 1.5], [1, 1, 3.9], [-1, 1, 4.1]]) wall(x + a * w, z + b * d, 0.36, 0.36, h);
    wall(x - 1.2, z + d, 0.9, 0.26, 3.1); wall(x - 0.1, z + d, 0.3, 0.26, 2.3); wall(x + 1.0, z + d, 0.7, 0.26, 2.9); wall(x - w, z - 0.7, 0.26, 0.5, 2.2); wall(x - w, z + 0.6, 0.26, 0.9, 3.0); wall(x + w, z + 0.6, 0.26, 0.9, 1.1);
    M.ink(0x4a3a2b, SURF.wood, 0.1); beam(M, [x - w - 0.2, y + 4.15, z + d], [x + w + 0.1, y + 3.95, z + d], 0.24, 0.26); beam(M, [x - w, y + 3.7, z - d - 0.2], [x - w, y + 4.0, z + d], 0.2, 0.2); beam(M, [x - w, y + 3.72, z - d], [x + 0.4, y + 3.95, z + d], 0.16, 0.18);
    const lx = x - 0.6, lz = z + 0.7; M.ink(0x2c2b2d, SURF.plain, 0.05).box(lx, y + 3.5, lz, 0.02, 0.35, 0.02).box(lx, y + 3.12, lz, 0.24, 0.03, 0.24).box(lx, y + 2.6, lz, 0.22, 0.03, 0.22); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.box(lx + a * 0.19, y + 2.86, lz + b * 0.19, 0.02, 0.26, 0.02);
    M.ink(R.pick(STONE), SURF.stone, 0.12); for (const [a, b, s] of [[3.6, -2.6, 0.34], [3.2, -1.7, 0.26], [-3.6, -1.5, 0.3]]) { M.box(x + a, y + s * 0.8, z + b, s * 1.3, s * 0.8, s, R.range(0, 3)); zone.circle(x + a, z + b, s * 1.1, y - 1, y + s * 1.6); }
    out.chests.push({ id: 'ih-pier', x, z: z + 0.9, yaw: 0, reach: 3 }); }
  return { mesh: M.mesh('ih-pier'), at: [P.x, 217, 25], far: 1e9 };
}
