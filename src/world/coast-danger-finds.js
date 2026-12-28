/* What is worth leaving the Gilded Coast's road for (Session 3755), none of it on any map:
     the cove     a cleft in the south cliffs, and at the foot of it a lantern
     the corn     a wagon that went into the wheat and was not fetched out: rooks turn over it
     the den      a heap of rocks with bones before it
     the beacon   a round tower whose stair is gone, with its fire basket on it: the great jump's
     the stack    a rock in the sea off the headland, where somebody else's glide ended: the glide's
     the drowned  a graveyard of sailors, their mast for a cross
   Every number is a first guess */
import { perch } from '../render/perched.js';
import { Site, WOOD, DARK, IRON, CHALK, beam, hex, SURF, PALE, LICHEN } from './coast-danger-kit.js';
import { DEN, GRAVES, BEACON, CORN, STACK, cleft, stackR } from './coast-danger-plan.js';
import { heightAt } from './land.js';
import { lump, stones } from './ironhaven-heath-kit.js';
import { ring, mass, floorIn } from './ironhaven-outside-kit.js';
import { TAU } from '../core/util.js';

const at = (o, id, list) => list.map(([kind, u, w, t, more], i) => { const y = o.yaw || 0, c = Math.cos(y), s = Math.sin(y); return { id: `coast:danger:${id}:${i}`, kind, x: o.x + u * c + w * s, z: o.z - u * s + w * c, yaw: y + t, ...more }; });
export const DEN_FOES = at(DEN, 'den', [['alpha', 0.3, -3.6, 0.3], ['wolf', 4.6, -7.4, 0.9], ['wolf', -4.4, -8.0, -0.6]]);
export const GRAVE_FOES = at(GRAVES, 'drowned', [['dead', -3.6, -1.0, 0.4], ['dead', 3.4, 2.6, -0.7], ['dead', 0.8, 6.4, 0.2], ['dead', 7.0, -3.4, 1.1]]).map((r) => ({ ...r, family: 'grave' }));
/* two sit with the kegs by day; after dark the other two are on the beach, waiting for a boat */
export const COVE_DAY = [{ id: 'coast:danger:cove:0', kind: 'bandit', x: 634, z: 903, yaw: 1.1, band: 'cd-cove' }, { id: 'coast:danger:cove:1', kind: 'archer', x: 641, z: 921, yaw: 1.4, band: 'cd-cove' }];
export const COVE_DARK = [{ id: 'coast:danger:cove:night:0', kind: 'bandit', x: 646, z: 908, yaw: -1.5, shield: true, weapon: 'axe', band: 'cd-cove' }, { id: 'coast:danger:cove:night:1', kind: 'bandit', x: 643.5, z: 915, yaw: 2.2, band: 'cd-cove' }];

function cove(zone) {
  const o = { x: 637, z: 912, yaw: 0 }, S = new Site('cove', o, zone, 37554), M = S.M;
  S.skiff(10.0, -5.6, 1.25, false, [0x2f3a44, 0x36424c, 0x2a333c]); S.lean(-2.6, -10.6, 3.0, 0x4d4a3c); for (const [u, w] of [[-4.6, 8.8], [-4.0, 9.5], [-3.3, 9.0], [-4.8, 10.0]]) S.cask(u, w, 0.8); S.cask(-2.2, 7.8, 0.8, 0.6); S.crate(-0.8, 10.6, 0.4, 0.2); S.crate(0.2, 11.1, 0.36, 0.8); S.crate(-0.75, 10.65, 0.27, 0.5, 0.8); S.sack(1.2, 10.4); S.sack(-5.6, 8.3); S.fire(-3.0, -5.6, true); S.log(-1.4, -4.6, 1.2, 0.8);
  /* the lantern, on an oar stood up in the shingle, where it shows to seaward and to nobody else */
  { const P = S.put(5.2, 1.2, 0.3); M.ink(WOOD[2], SURF.wood, 0.08); beam(M, P(0, -0.5, 0), P(0.12, 2.5, 0), 0.08, 0.08, { yaw: P.yaw }); beam(M, P(0.1, 2.4, 0), P(0.55, 2.45, 0), 0.05, 0.05); M.ink(IRON, SURF.plain, 0.05); S.box(P, 0.5, 2.36, 0, 0.13, 0.02, 0.13); S.box(P, 0.5, 2.02, 0, 0.13, 0.02, 0.13); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(P, 0.5 + a * 0.11, 2.19, b * 0.11, 0.013, 0.17, 0.013); M.ink(0xe8b060, SURF.window, 0); S.box(P, 0.5, 2.19, 0, 0.085, 0.14, 0.085); zone.circle(P.x, P.z, 0.12, P.y - 1, P.y + 2.4); const q = P(0.5, 2.19, 0); S.lamps.push({ x: q[0], y: q[1], z: q[2], zone: 'coast', size: 1.3 }); S.lit.push([q[0], q[1], q[2], 1, 0.62, 0.3, 13]); }
  /* fallen chalk at the walls' feet and down the cleft */
  for (const [u, w, r, h] of [[-8, -12.4, 1.5, 1.3], [-9.6, 12.2, 1.9, 1.7], [5.6, -14.4, 2.0, 1.6], [7.4, 14.2, 1.7, 2.0], [-10.6, -8.6, 1.1, 0.9]]) { const q = S.W(u, w); lump(M, zone, S.R, q[0], q[1], r, heightAt(q[0], q[1]) - 0.2, h, { ink: CHALK }); }
  stones(M, S.R, 60, () => { const x = S.R.range(560, 652), z = cleft(x) + S.R.range(-1, 1) * (x > 628 ? 13 : 1.7); return [x, heightAt(x, z), z]; }, 0.08, 0.34, CHALK);
  S.chest(-4.4, -8.2, Math.PI + 0.5, { reach: 2 }); return S;
}
function corn(zone) {
  const S = new Site('corn', CORN, zone, 37555), M = S.M; S.wagon(0, 0, 0, 1, 0x8c8064, 0.32); S.cask(2.6, 2.6, 1, 0.8); S.crate(-2.4, 1.6, 0.4, 0.5); S.sack(2.8, 0.4); S.sack(3.3, 0.9, 0.8); S.sack(1.9, 3.6, 0.9);
  /* rooks at the spilt corn: one on the hoop, the rest on the ground about the sacks (render/perched.js; Session 3795) */
  { const P = S.put(-0.62, -0.2, 0.9, 2.28), q = P(0, -0.1, 0); perch({ region: 'coast', id: 'coast:corn:rooks', kind: 'rook', at: [[q[0], q[1], q[2], P.yaw], ...[[3.6, 1.6, 0.4], [2.4, -0.9, 2.1], [4.3, 0.2, 4.0], [0.9, 3.9, 5.2], [3.2, 3.0, 1.2]].map(([u, w, t]) => { const g = S.put(u, w, t); return [g.x, g.y, g.z, g.yaw, 0.9]; })] }); }
  S.chest(-1.9, -2.3, 0.3, { reach: 1 }); return S;
}
function den(zone) {
  const S = new Site('den', DEN, zone, 37556), M = S.M, R = S.R; const y = heightAt(DEN.x, DEN.z);
  /* angle, how far out, how wide, how high, and whether lichen has it: no two of a size */
  for (const [a, d, r, h, l] of [[0.62, 5.3, 1.7, 1.5, 0], [1.3, 5.0, 2.9, 3.6, 1], [2.05, 5.4, 2.2, 3.1, 0], [2.85, 5.4, 3.3, 4.6, 0], [3.65, 5.2, 2.1, 2.9, 1], [4.35, 5.1, 3.1, 3.4, 0], [5.15, 4.9, 1.9, 2.1, 0], [5.6, 6.6, 1.0, 0.8, 1], [1.8, 8.4, 1.5, 1.0, 0], [3.2, 9.4, 2.4, 1.5, 1], [4.7, 8.6, 1.2, 0.9, 0], [0.9, 7.8, 0.8, 0.6, 1]]) { const q = S.W(Math.sin(a) * d, -Math.cos(a) * d); lump(M, zone, R, q[0], q[1], r, heightAt(q[0], q[1]) - 0.2, h, { ink: l ? LICHEN : PALE, lean: 0.08 }); }
  /* the dark at the back of it */
  { const P = S.put(0.1, 2.9); M.ink(0x3b342b, SURF.plaster, 0.1); S.box(P, 0, 1.2, 0, 2.1, 1.7, 0.25); S.solid(P, 0, 0, 2.1, 0.25, -1, 2.9); }
  /* the capstone the rest leaned on when it fell */
  { const P = S.put(0.2, 2.2, 0.15), c = [[-3.9, -2.0], [3.6, -2.4], [4.1, 2.4], [-3.4, 2.8]], lo = (i) => 2.75 + (i > 1 ? 0.35 : 0); M.ink(PALE[1], SURF.plaster, 0.12); hex(M, [P(c[0][0], lo(0), c[0][1]), P(c[1][0], lo(1), c[1][1]), P(c[1][0] * 0.94, 3.55, c[1][1] * 0.9), P(c[0][0] * 0.94, 3.45, c[0][1] * 0.9), P(c[3][0], lo(3), c[3][1]), P(c[2][0], lo(2), c[2][1]), P(c[2][0] * 0.94, 4.0, c[2][1] * 0.9), P(c[3][0] * 0.94, 3.95, c[3][1] * 0.9)], 0.55); const q = P.F(0, 0.2); zone.box(q[0], q[1], 3.5, 2.2, P.yaw, y + 2.8, y + 3.4); const f = zone.floor(q[0], q[1], 3.5, 2.2, P.yaw, (a, b) => y + 3.75 + b * 0.1); f.high = true; }
  M.ink(0xcfc6ae, SURF.plain, 0.1); for (let i = 0; i < 26; i++) { const a = R.range(-2.6, 2.6), b = R.range(-6.5, 1.4), q = S.put(a, b, R.range(0, 6)); M.log(q.x, q.y + 0.04, q.z, 0.035, R.range(0.1, 0.28), 5, q.yaw); }
  { const P = S.put(-1.5, 0.6, 0.6); M.ink(0x5a4632, SURF.cloth, 0.1); S.box(P, 0, 0.14, 0, 0.24, 0.16, 0.14); M.ink(0x6a2f2a, SURF.cloth, 0.1); S.box(P, 0.6, 0.04, 0.3, 0.5, 0.03, 0.3, 0.4); }   /* a pack, and what is left of a cloak */
  S.chest(0.5, 1.5, 0.1, { reach: 2, under: y }); return S;
}
function beacon(zone) {
  const B = BEACON, S = new Site('beacon', { ...B, yaw: 0 }, zone, 37557), M = S.M, R = S.R, g = heightAt(B.x, B.z), top = g + B.tall, FLINT = [0x8f8a7e, 0x7d796f, 0xa39c8b], face = (h) => B.r + 0.35 * (1 - (h + 1.5) / (B.tall + 1.25));   /* how far out its wall stands at a height: it leans in as it goes up */
  const pts = ring(R, B.x, B.z, B.r, B.r, 16, 0.015); M.ink(FLINT[0], SURF.ruin, 0.14); mass(M, R, pts, g - 1.5, top - 0.25, { bands: 3, foot: 0.35, rough: 0.015, cap: 0x8a8475, capSurf: SURF.slab }); zone.prism(pts, g - 3, top - 0.7); floorIn(zone, pts, top - 0.25);
  M.ink(0xb9b19c, SURF.block, 0.1); for (const y of [3.1, 6.3]) M.drum(B.x, g + y, B.z, face(y) + 0.13, face(y) + 0.1, 0.28, 16);
  /* the parapet, down on the seaward side; the basket, cold */
  for (let i = 0; i < 16; i++) { if (i === 0 || i === 1 || i === 15 || i === 7) continue; const a = (i + 0.5) / 16 * TAU, h = i % 2 ? 0.95 : 0.55, x = B.x + Math.cos(a) * (B.r - 0.28), z = B.z + Math.sin(a) * (B.r - 0.28); M.ink(R.pick(FLINT), SURF.block, 0.12).box(x, top - 0.25 + h / 2, z, 0.26, h / 2, 0.66, -a); zone.box(x, z, 0.26, 0.66, -a, top - 1, top - 0.25 + h); }
  { const y = top - 0.25, x = B.x + 0.7, z = B.z + 0.4, p = (a, r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; M.ink(IRON, SURF.plain, 0.08); beam(M, [x, y, z], [x, y + 1.5, z], 0.14, 0.14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = a + TAU / 8; beam(M, p(a, 0.12, 1.4), p(a, 0.62, 2.3), 0.05, 0.05); beam(M, p(a, 0.62, 2.3), p(b, 0.62, 2.3), 0.05, 0.05); beam(M, p(a, 0.38, 1.86), p(b, 0.38, 1.86), 0.04, 0.04); } M.ink(0x1b1817, SURF.wood, 0.1).log(x, y + 1.7, z, 0.09, 0.32, 6, 0.4).log(x, y + 1.85, z, 0.08, 0.38, 6, 1.9); zone.circle(x, z, 0.4, y - 1, y + 2.3); }
  /* its stair went up the outside: four treads are left, then sockets */
  for (let i = 0; i < 12; i++) { const a = 1.2 + i * 0.27, r = B.r + 0.55, x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r, y = g + 0.35 + i * 0.4; if (i < 4) { M.ink(R.pick(FLINT), SURF.block, 0.1).box(x, (g - 0.6 + y) / 2, z, 0.6, (y - g + 0.6) / 2, 0.5, -a); zone.box(x, z, 0.6, 0.5, -a, g - 2, y); zone.floor(x, z, 0.6, 0.5, -a, y); } else { M.ink(0x2a2723, SURF.plain, 0.05).box(B.x + Math.cos(a) * (face(y - g) - 0.03), y, B.z + Math.sin(a) * (face(y - g) - 0.03), 0.07, 0.13, 0.2, -a); } }
  for (const [a, d, r, h] of [[2.6, 5.4, 1.1, 0.9], [3.1, 6.3, 0.8, 0.6], [2.2, 6.4, 0.7, 0.5], [0.1, 5.0, 1.0, 0.8]]) { const x = B.x + Math.cos(a) * d, z = B.z + Math.sin(a) * d; lump(M, zone, R, x, z, r, heightAt(x, z) - 0.15, h, { ink: FLINT }); }
  S.chest(-1.3, -0.9, 0.9, { reach: 3 }); return S;
}
/* he got as far as this. His wing lies where it came down, and what he carried is beside it */
function stack(zone) {
  const S = new Site('stack', { ...STACK, yaw: 0.4 }, zone, 37558), M = S.M, P = S.put(1.4, -1.0, 0.3); M.ink(0x8a7250, SURF.wood, 0.1); beam(M, P(-3.0, 0.25, 0.3), P(0, 0.75, 0), 0.07, 0.07); beam(M, P(0, 0.75, 0), P(1.7, 0.2, 0.7), 0.07, 0.07); beam(M, P(1.9, 0.08, 1.3), P(3.0, 0.1, 2.2), 0.07, 0.07); beam(M, P(0, 0.8, -0.3), P(0.1, 0.1, 2.3), 0.07, 0.07);
  M.ink(0xb0503c, SURF.cloth, 0.06).cloth(P(-3.0, 0.27, 0.3), P(0, 0.77, 0), P(0.1, 0.12, 2.2), P(-1.7, 0.1, 1.6), 0.4).cloth(P(0, 0.77, 0), P(1.7, 0.22, 0.7), P(1.1, 0.1, 1.8), P(0.1, 0.12, 2.2), 0.4);
  { const Q = S.put(-1.6, 1.8, 0.8); M.ink(0x5a4632, SURF.cloth, 0.1); S.box(Q, 0, 0.16, 0, 0.26, 0.18, 0.16); M.ink(0x2f2520, SURF.plain, 0.05); for (const e of [0, 0.32]) { S.box(Q, 0.7 + e, 0.06, 0.1, 0.055, 0.06, 0.15, e); S.box(Q, 0.7 + e, 0.2, 0.17, 0.05, 0.12, 0.055, e); } }
  for (const [u, w, r, h] of [[4.2, -3.6, 1.1, 0.9], [-4.6, -2.0, 0.9, 0.7]]) { const q = S.W(u, w); lump(M, zone, S.R, q[0], q[1], r, heightAt(q[0], q[1]) - 0.2, h, { ink: CHALK }); }
  /* what has come off it: a corner that leans away, still standing, and slabs awash at its foot. [angle, beyond its wall, width, height over the sea, lean] */
  for (const [a, d, r, h, l] of [[2.45, 2.2, 3.4, 17, 0.5], [2.95, 5.5, 2.6, 3.2, 0.3], [2.0, 6.4, 3.1, 2.0, 0.2], [0.2, 4.6, 2.4, 3.8, 0.35], [4.6, 5.0, 2.8, 2.4, 0.2], [5.3, 4.2, 1.7, 1.4, 0.1]]) { const q = stackR(a) + d; lump(M, zone, S.R, STACK.x + Math.cos(a) * q, STACK.z + Math.sin(a) * q, r, -4, h + 4, { ink: [0x7f7a6c, 0x89836f, 0x777266], lean: l, foot: 5 }); }
  S.chest(-1.5, -1.6, 0.3, { reach: 3 }); return S;
}
function drowned(zone) {
  const S = new Site('drowned', GRAVES, zone, 37559), M = S.M, R = S.R;
  { const P = S.put(0, 0); M.ink(0x6f6558, SURF.wood, 0.1); const q = P(0, 0, 0); M.drum(q[0], q[1] - 0.6, q[2], 0.24, 0.17, 6.4, 9); beam(M, P(-1.7, 4.5, 0.1), P(1.7, 4.7, -0.1), 0.17, 0.17); M.ink(0x8a7b58, SURF.thatch, 0.1); for (const y of [4.45, 4.6, 4.75]) M.drum(q[0], q[1] + y, q[2], 0.24, 0.24, 0.1, 9, false); beam(M, P(1.5, 4.65, 0), P(1.56, 2.9, 0.1), 0.05, 0.05); zone.circle(P.x, P.z, 0.26, P.y - 1, P.y + 5.6); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = P.x + Math.cos(a) * 1.0, z = P.z + Math.sin(a) * 1.0; stones(M, R, 1, () => [x, heightAt(x, z), z], 0.24, 0.34, CHALK); } }
  let n = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const u = (i - 2) * 3.2 + R.range(-0.4, 0.4), w = -5.4 + j * 3.6 + R.range(-0.3, 0.3); if (Math.abs(u) < 1.6 && Math.abs(w) < 2 || R.chance(0.12)) continue; const P = S.put(u, w, R.range(-0.16, 0.16)), l = R.range(-0.16, 0.16); M.ink(R.pick([0x8a8478, 0x77705f, 0x9a9282]), SURF.wood, 0.12);
    if (n++ % 3 === 0) { beam(M, P(-0.45, -0.3, 0), P(0.42 + l, 1.45, 0), 0.075, 0.05); beam(M, P(0.45, -0.3, 0.06), P(-0.42 + l, 1.45, 0.06), 0.075, 0.05); for (const e of [-1, 1]) beam(M, P(e * 0.36 + l, 1.3, 0.03), P(e * 0.5 + l, 1.75, 0.03), 0.17, 0.035); } else { beam(M, P(0, -0.3, 0), P(l, 1.15, 0), 0.24, 0.06); if (n % 2) beam(M, P(-0.32 + l * 0.8, 0.8, 0), P(0.32 + l * 0.8, 0.8, 0), 0.05, 0.15); }
    { const c = P(0, 0, 0); zone.circle(c[0], c[2], 0.16, P.y - 1, P.y + 1.1); } M.ink(0x5a5038, SURF.thatch, 0.2); { hex(M, [P(-0.4, -0.2, 0.25), P(0.4, -0.2, 0.25), P(0.24, 0.2, 0.45), P(-0.24, 0.2, 0.45), P(-0.4, -0.2, 2.1), P(0.4, -0.2, 2.1), P(0.24, 0.17, 1.9), P(-0.24, 0.17, 1.9)]); } }
  S.skiff(-9.4, 3.4, 0.5, true, [0x6c665c, 0x5f594f, 0x767064]); S.chest(-7.0, 6.2, 0.5, { reach: 2 }); return S;
}
export function* buildFinds(g, zone, out) { for (const f of [cove, corn, den, beacon, stack, drowned]) { f(zone).out(g, out); yield; } }
