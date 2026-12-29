/* global THREE */
/* The black sands (Session 4014; piece 12): what lies on them, west to east. Columns of black stone, six-sided, that can be climbed by whoever takes them in order; her bones, that the hall was not
   made of, going down to the water; the ships that did not come home, each captain's crew a ring of standing stones in the shape of a hull, its bow to the sea; a long ship the sand has
   half of, with her strongbox still aboard; and at the edge of the tide what the sea has left there, ice and drift. And the few who are about: nobody has a line yet */
import { Mesher, SURF } from './kit.js';
import * as Land from './land.js';
import { LOOKS } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { SCALE } from '../actors/folk.js';
import { bred } from './markmen.js';
import { G } from '../game/ctx.js';
import { inland } from './mark-plan.js';
import { HALL, inHall, SHELF } from './mark-shore-plan.js';
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';

const TAU = Math.PI * 2, OAK = 0x3a2f26, OAK2 = 0x4a3c2e, BONE = [0xcfc6ac, 0xc2b898, 0xd8d0b8], STONE = [0x3b3c40, 0x46474a, 0x323337], SNOW = 0xcdd8e6, IRON = 0x2b2a2a;
const H = (x, z) => Land.heightAt(x, z);
/* the ring of a hull in stones: its middle, its bow's bearing (yaw, as a body faces), half its length and width */
export const RINGS = [{ x: 118, z: 850, yaw: Math.PI, l: 17, w: 5.2, tall: 2.9 }, { x: 152, z: 848, yaw: Math.PI, l: 12, w: 4, tall: 2.1 }, { x: 92, z: 852, yaw: Math.PI, l: 9, w: 3.2, tall: 1.7 }];
export const WRECK = { x: 246, z: 851, yaw: 2.5, l: 13, w: 3.1, heel: 0.3 };
export const PILLARS = { x: -122, z: 842 };
/* the way up the columns: [from the middle x, z, over the sand] */
export const UP = [[7.4, -2.6, 0.75], [5.7, -3.3, 1.6], [4.2, -2.4, 2.45], [4.1, -0.6, 3.3], [2.7, 0.9, 4.15], [1.0, 0.6, 5.0], [-0.6, 1.4, 5.8], [-2.1, 0.5, 6.6]];

export function* buildSands(g, zone) {
  const M = new Mesher(4040), R = rng('mark:shore:sands'), at = (x, z, yaw = 0, y = H(x, z)) => { M.at(x, y, z, yaw); return y; };
  /* ---- the columns */
  { const { x: X, z: Z } = PILLARS, s = 0.98, put = (x, z, h) => { const y0 = H(X + x, Z + z), a0 = 0.2; at(X + x, Z + z, 0, y0); const p = (i, r, y) => [Math.cos(a0 + i * TAU / 6) * r, y, Math.sin(a0 + i * TAU / 6) * r]; const ink = STONE[Math.floor(R() * 3)]; let y = -1.4; while (y < h - 0.01) { const n = Math.min(h, y + R.range(0.7, 1.5)); M.ink(ink, SURF.plaster, 0.1); for (let i = 0; i < 6; i++) M.quad(p(i + 1, s, y), p(i, s, y), p(i, s * 0.985, n), p(i + 1, s * 0.985, n)); y = n; } M.ink(h > 2.6 && R() < 0.75 ? SNOW : ink, SURF.plain, 0.05); for (let i = 0; i < 6; i++) M.tri(p(i + 1, s * 0.985, h), p(i, s * 0.985, h), [0, h + 0.03, 0]); const ring = Array.from({ length: 6 }, (_, i) => { const q = p(i, s, 0); return [X + x + q[0], Z + z + q[2]]; }); zone.prism(ring, y0 - 1.4, y0 + h - 0.02); zone.prism(ring, 0, 0, y0 + h); };
    for (const q of UP) put(...q); const taken = [...UP]; for (let i = -5; i < 6; i++) for (let j = -4; j < 5; j++) { const x = (i + (j & 1) * 0.5) * 1.74 - 2.5, z = j * 1.5 + 2.6, d = Math.hypot(x + 2.8, (z - 3) * 1.15); if (d > 7.6 || taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.72)) continue; put(x, z, Math.max(0.4, 9.4 - d * 1.05 + R.range(-0.8, 0.8))); } }
  yield;
  /* ---- the ships in stone */
  for (const [k, S] of RINGS.entries()) { const n = Math.round(S.l * 2.1), c = Math.cos(S.yaw), s = Math.sin(S.yaw), W = (lx, lz) => [S.x + lx * c + lz * s, S.z - lx * s + lz * c];
    const one = (lx, lz, h, w) => { const [x, z] = W(lx, lz), y = at(x, z, S.yaw + R.range(-0.25, 0.25) + (lx ? 0 : Math.PI / 2)), lean = R.range(-0.07, 0.07); M.ink(STONE[Math.floor(R() * 3)], SURF.ruin, 0.12); const q = (e, f, g2) => [e * w * (1 - 0.35 * g2) + lean * h * g2, lerp(-0.7, h * (0.94 + 0.06 * e), g2), f * w * 0.55 * (1 - 0.3 * g2)]; const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const a = v[i], b = v[(i + 1) % 4]; M.quad(q(...b, 0), q(...a, 0), q(...a, 1), q(...b, 1), 0.8, 0.8, 1, 1); } M.ink(R() < 0.7 ? SNOW : 0x55565a, SURF.plain, 0.05).quad(q(-1, 1, 1), q(1, 1, 1), q(1, -1, 1), q(-1, -1, 1)); zone.circle(x, z, w * 0.9, y - 1, y + h); };
    for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; for (const e of [-1, 1]) { const w = S.w * (1 - Math.abs(t) ** 2.3); if (w < 0.6) continue; one(e * w, t * S.l, 0.7 + 0.75 * Math.abs(t) ** 2 * (S.tall - 0.7), 0.3 + 0.1 * Math.abs(t)); } } one(0, -S.l, S.tall, 0.42); one(0, S.l, S.tall * 0.8, 0.4);
    /* within, a mast's foot of piled stone, an oar stood in it with a name in cord, and what each left: a helm, a cup, a shield */
    const y = at(S.x, S.z, 0.4 + k); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.ink(STONE[i % 3], SURF.ruin, 0.14).box(Math.cos(a) * 0.5, 0.12 + (i % 3) * 0.025, Math.sin(a) * 0.5, 0.26, 0.2, 0.22, -a); } M.ink(0x5a5b5f, SURF.ruin, 0.1).box(0, 0.35, 0, 0.42, 0.2, 0.4, 0.5); zone.circle(S.x, S.z, 0.72, y - 1, y + 0.55); M.ink(OAK2, SURF.wood, 0.06).drum(0, 0.3, 0, 0.05, 0.045, 3.1, 6).box(0, 3.7, 0, 0.15, 0.55, 0.025); M.ink(0x8a2f22, SURF.cloth, 0.05); for (let i = 0; i < 6; i++) M.drum(0, 1.3 + i * 0.12, 0, 0.065, 0.065, 0.05, 6, false);
    { const [x, z] = W(1.1, 1.3); at(x, z, k); M.m.multiply(new THREE.Matrix4().makeRotationX(-0.35)); M.ink([0x7c2f22, 0x2f3f4a, 0xb39a5a][k], SURF.wood, 0.08).drum(0, 0.1, 0, 0.46, 0.46, 0.05, 16, true, 0.8, true).ink(IRON, SURF.plain, 0.03).drum(0, 0.15, 0, 0.13, 0.05, 0.08, 9); }
    yield; }
  /* ---- the long ship in the sand: her hull from her keel up as far as the sand has left her, her stern gone, her strongbox in the bow */
  const S = WRECK, y0 = H(S.x, S.z) - 0.55, wm = new THREE.Matrix4().makeRotationY(S.yaw).multiply(new THREE.Matrix4().makeRotationZ(S.heel)).setPosition(S.x, y0, S.z); M.m.copy(wm);
  const hull = (t, k, e) => { const b = S.w * (1 - Math.max(0, -t) ** 2.4) * (t > 0.6 ? 1 - 0.3 * (t - 0.6) : 1), up = 2.2 * Math.max(0, -t) ** 3 + 0.35 * Math.max(0, t) ** 2; return [e * b * Math.pow(Math.sin(k * Math.PI / 2), 0.7), up + 2.05 * (1 - Math.cos(k * Math.PI / 2)), t * S.l]; };
  { const N = 22, K = 7; for (let i = 0; i < N; i++) for (const e of [-1, 1]) for (let j = 0; j < K; j++) { const t0 = -1 + i / N * 1.72, t1 = -1 + (i + 1) / N * 1.72, gone = (t0 > 0.35 && R() < 0.4 + (t0 - 0.35)) || (e > 0 && j > 4 && R() < 0.35) || (t0 > -0.2 && t0 < 0.15 && e > 0 && j > 3); if (gone) continue; const o = (q) => [q[0] - e * 0.05, q[1] + 0.02, q[2]], A = hull(t0, j / K, e), B = hull(t1, j / K, e), C = hull(t1, (j + 1) / K, e), D = hull(t0, (j + 1) / K, e); M.ink([OAK, OAK2, 0x332a22][(j + i) % 3], SURF.wood, 0.12); if (e > 0) M.quad(B, A, D, C).quad(o(A), o(B), o(C), o(D), 0.8, 0.8, 0.9, 0.9); else M.quad(A, B, C, D).quad(o(B), o(A), o(D), o(C), 0.8, 0.8, 0.9, 0.9); }
    for (let i = 0; i < 10; i++) for (const e of [-1, 1]) { const t = -0.78 + i * 0.165; let a = null; for (let j = 0; j <= 6; j++) { const p = hull(t, j / 6 * 1.12, e).map((v, k) => (k === 0 ? v - e * 0.12 : v + (k === 1 ? 0.06 : 0))); if (a) { M.ink(0x2f261e, SURF.wood, 0.08); beam(M, a, p, 0.07); } a = p; } }
    /* her stem, and the beast's head on it */ let p = hull(-1, 0.02, 1); p = [0, p[1], p[2]]; for (let i = 1; i <= 10; i++) { const a = i / 10, n = [0, 2.2 + 4.1 * a, -S.l - 1.5 * Math.sin(a * 2.5) + (i > 8 ? -0.35 * (i - 8) : 0)]; M.ink(i > 8 ? 0x6e2a1f : OAK, SURF.wood, 0.06); beam(M, p, n, 0.2 - i * 0.006); p = n; } M.ink(0x6e2a1f, SURF.wood, 0.04).box(0, p[1] - 0.02, p[2] - 0.3, 0.13, 0.12, 0.4).ink(0xd8cfae, SURF.plain, 0).box(0.14, p[1] + 0.05, p[2] - 0.15, 0.02, 0.04, 0.05).box(-0.14, p[1] + 0.05, p[2] - 0.15, 0.02, 0.04, 0.05);
    /* the stump of her mast, and it lying off her side; what is left of her benches; a floor of boards in her bow that holds */ M.ink(OAK2, SURF.wood, 0.06).drum(0, 0.1, -0.6, 0.2, 0.18, 1.5, 9); for (const t of [-0.55, -0.38, 0.28]) M.ink(OAK2, SURF.wood, 0.1).box(0, 1.2, t * S.l, S.w * 0.86, 0.04, 0.15); }
  const v = new THREE.Vector3(), W = (x, y, z) => { v.set(x, y, z).applyMatrix4(wm); return [v.x, v.y, v.z]; }; for (let i = 0; i < 12; i++) for (const e of [-1, 1]) for (const [k0, k1, up] of [[0.45, 0.8, 0], [0.8, 1, 1]]) { const t0 = -1 + i / 12 * 1.5, t1 = t0 + 0.125; if (t0 > 0.3) continue; if (e > 0 && t0 > -0.2 && t0 < 0.15) continue; const a = W(...hull(t0, k0, e)), b = W(...hull(t1, k0, e)), c = W(...hull(t0, k1, e)), d = W(...hull(t1, k1, e)); zone.wall((a[0] + c[0]) / 2, (a[2] + c[2]) / 2, (b[0] + d[0]) / 2, (b[2] + d[2]) / 2, up ? 0.35 : 0.5, y0 - 2, Math.max(c[1], d[1])); }
  { const a = W(0, 0.1, -0.6); zone.circle(a[0], a[2], 0.24, y0 - 1, y0 + 1.7); const h = W(0, 0, -S.l - 0.9); zone.circle(h[0], h[2], 0.35, y0, y0 + 5.6); }
  /* the sand that lies in her: level, so that one can stand at the box */
  const fy = y0 + 0.95, [fx, , fz] = W(0, 0, -0.62 * S.l); M.at(fx, fy, fz, S.yaw); M.ink(OAK2, SURF.wood, 0.12); for (let i = 0; i < 9; i++) M.box(-1.6 + i * 0.4, -0.05, 0.4 + 0.1 * Math.sin(i * 3), 0.19, 0.05, 2.6); zone.floor(fx + Math.sin(S.yaw) * 0.4, fz + Math.cos(S.yaw) * 0.4, 1.78, 2.6, S.yaw, fy); zone.box(fx + Math.sin(S.yaw) * 0.4, fz + Math.cos(S.yaw) * 0.4, 1.78, 2.6, S.yaw, fy - 1.6, fy - 0.03);
  yield;
  /* ---- her other bones, going down to the sea; ice the tide has left; and drift */
  let j = 0; for (let i = 0; i < 9; i++) { const x = -58 - i * 3.1 + 2 * Math.sin(i), z = 852 + i * 4.6, y = at(x, z, 0.5 + i * 0.3); if (y < -0.6) continue; const k = 1 - i * 0.05; M.ink(BONE[i % 3], SURF.plain, 0.07).drum(0, -0.25, 0, 0.5 * k, 0.44 * k, 0.62 * k, 11).box(0, 0.25 * k, 0.75 * k, 0.12, 0.09, 0.5 * k, 0.2).box(0.7 * k, 0.2, -0.1, 0.45 * k, 0.07, 0.14); zone.circle(x, z, 0.5 * k, y - 1, y + 0.37 * k); }
  { const x = -46, z = 866, y = at(x, z, 0.9); let a = null; for (let i = 0; i <= 11; i++) { const q = i / 11, p = [-4.2 + 8.4 * q, 0.1 + 1.6 * Math.sin(q * Math.PI) * 0.6, 1.4 * Math.sin(q * 3)]; if (a) { M.ink(BONE[i % 3], SURF.plain, 0.06); beam(M, a, p, 0.26 - 0.1 * q); } a = p; } for (const q of [-3, -1, 1, 3]) { const c = Math.cos(0.9), s = Math.sin(0.9); zone.circle(x + q * c, z - q * s, 0.6, y - 1, y + 1.0); } }
  for (let tries = 0; j < 64 && tries < 900; tries++) { const x = R.range(-155, 385), z = R.range(790, 905), e = inland(x, z); if (e < -9 || e > 13 || near(x, z)) continue; const y = Math.max(H(x, z), -0.7), big = R() < 0.25 ? R.range(1.3, 2.2) : R.range(0.3, 0.9); j++; at(x, z, R() * 6, y);
    const n = 7, P = (i, q) => { const a = i / n * TAU, w = big * (q < 0.5 ? 1 : 0.68) * (0.75 + 0.5 * fbm(i % n * 1.7, j, 2, 3)); return [Math.cos(a) * w * 1.25, q < 0.5 ? -0.5 : big * (0.65 + 0.5 * fbm(i % n * 1.3 + 9, j * 1.7, 2, 5)), Math.sin(a) * w]; }; for (let i = 0; i < n; i++) { M.ink([0x9dbccb, 0xb4ced9, 0x86aabd][i % 3], SURF.plain, 0.05).quad(P(i + 1, 0), P(i, 0), P(i, 1), P(i + 1, 1), 0.72, 0.72, 1, 1); M.ink(0xdfeaf2, SURF.plain, 0.03).tri(P(i + 1, 1), P(i, 1), [0, big * 0.98, 0]); } if (big > 0.45) zone.circle(x, z, big * 0.95, y - 1, y + big * 0.8); }
  yield;
  for (let i = 0, t = 0; i < 26 && t < 500; t++) { const x = R.range(-150, 385), z = R.range(790, 900), e = inland(x, z); if (e < 3 || e > 20 || near(x, z)) continue; i++; const y = at(x, z, R() * 6), l = R.range(1, 3.4), r = R.range(0.09, 0.24); M.ink([0x6b6152, 0x7a6f5e, 0x57503f][i % 3], SURF.wood, 0.12).log(0, r * 0.7, 0, r, l, 7, 0); if (l > 2) M.log(l * 0.5, r + 0.25, 0.2, r * 0.45, 0.6, 5, 0.9); void y; }
  g.add(M.mesh('mark:shore:sands')); const bow = W(0, 0, -0.78 * S.l);
  return { chests: [{ id: 'mark:shore:longship', x: bow[0], z: bow[2], y: fy, yaw: S.yaw + Math.PI, reach: 2 }, { id: 'mark:shore:columns', x: PILLARS.x - 2.35, z: PILLARS.z + 0.75, y: H(PILLARS.x - 2.1, PILLARS.z + 0.5) + 6.6, yaw: -Math.PI / 2, reach: 1, small: true }] };
}
const near = (x, z) => RINGS.some((q) => Math.hypot(x - q.x, z - q.z) < q.l + 3) || Math.hypot(x - WRECK.x, z - WRECK.z) < 18 || Math.hypot(x - PILLARS.x, z - PILLARS.z) < 13 || (Math.abs(x - HALL.x) < 33 && Math.abs(z - HALL.z) < 13) || (x > -20 && x < 40 && Math.abs(z - 828) < 14);
function beam(M, a, b, w) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-6, f = d.map((e) => e / l), up = Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]; let n = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const k = Math.hypot(...n); n = n.map((e) => e / k * w); const u = [(n[1] * f[2] - n[2] * f[1]), (n[2] * f[0] - n[0] * f[2]), (n[0] * f[1] - n[1] * f[0])], q = (p, s, t) => [p[0] + n[0] * s + u[0] * t, p[1] + n[1] * s + u[1] * t, p[2] + n[2] * s + u[2] * t]; for (const [s0, t0, s1, t1] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) M.quad(q(a, s0, t0), q(a, s1, t1), q(b, s1, t1), q(b, s0, t0)); M.quad(q(b, 1, 1), q(b, -1, 1), q(b, -1, -1), q(b, 1, -1)).quad(q(a, 1, 1), q(a, 1, -1), q(a, -1, -1), q(a, -1, 1)); }

/* ---- who is about: the one who keeps the hall, two hunters in from the cold, a child who counts the boards; and the picker on the landing. They look at you and nod. No lines */
const FUR = { boots: 0x2a1c12, leather: 0x3a2a1a, trousers: 0x2e2a26 };
const WHO = {
  mark_keeper: { fair: 0.4, woman: true, dress: 0x4a3f3a, skin: 0xcaa287, hair: 0xb9b4aa, hairStyle: 'bun', tunic: 0x4a3f3a, sleeve: 0x7a6a58, trim: 0x7c2f22, apron: 0x6b5c4a, skirt: 'long', bulk: 1.06, shoulders: 0.98, ...FUR },
  mark_hunter: { fair: 0.5, skin: 0xc0906c, hair: 0x7a4a24, hairStyle: 'tail', beard: 0x7a4a24, tunic: 0x54463a, sleeve: 0x7a6a54, trim: 0x8a7a62, bulk: 1.16, shoulders: 1.12, skirt: 'tunic', ...FUR },
  mark_hunter2: { fair: 0.5, woman: true, skin: 0xb98a68, hair: 0x2e2018, hairStyle: 'tail', tunic: 0x3d4a4c, sleeve: 0x6a5c4a, trim: 0x8a7a62, bulk: 0.98, shoulders: 1.0, skirt: 'tunic', ...FUR },
  mark_picker: { fair: 0.3, skin: 0xb07f5e, hair: 0x8f8a80, hairStyle: 'short', beard: 0x8f8a80, tunic: 0x5a4a34, sleeve: 0x6a5c46, trim: 0x3a3026, hood: 0x4e4434, bulk: 1.0, shoulders: 0.98, skirt: 'tunic', ...FUR },
};
let made = null;
export function people(leanto) {
  if (made) return; for (const k in WHO) { const own = bred(k, WHO[k], { grey: k === 'mark_keeper' || k === 'mark_picker', plain: true }); LOOKS[k] = own.look; SCALE[k] = own.scale; } const night = () => { const h = G.sky.hour; return h >= 21.5 || h < 6; }, Y = HALL.y + 0.03, P = (x, z) => { const [a, b] = inHall(x, z); return { x: a, z: b, y: Y }; }, turn = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
  const pot = P(-1.5, -1.45), stir = { ...pot, yaw: turn(pot, P(-1.5, 0)), does: 'warm' }, seatN = P(4.0, 2.42), sitN = { ...seatN, yaw: turn(seatN, P(4.0, 0)), seat: 0.47, rest: 'stool', does: 'warm' }, seatS = P(-6.4, -2.42), sitS = { ...seatS, yaw: turn(seatS, P(-6.4, 0)), seat: 0.47, rest: 'stool', does: 'mend' }, late = P(-7.6, 2.42), nod = { ...late, yaw: turn(late, P(-7.6, 0)), seat: 0.47, rest: 'stool', does: 'doze' };
  const [bx, bz] = leanto.seat, bench = { x: bx, z: bz, y: SHELF.y, yaw: leanto.yaw + Math.PI, seat: 0.47, rest: 'stool', does: 'warm' }, look = { x: SHELF.x + 5.5, z: SHELF.z - 1.5, y: undefined, yaw: -2.1, does: 'arms' };
  const one = (id, where, first, name = '') => { const f = sitting(id, { ...first, zone: 'mark', name, where }); Object.defineProperty(f, 'mute', { get: () => true, set() {} }); return f; };
  made = [one('mark_keeper', () => (night() ? nod : stir), stir), one('mark_hunter', () => sitN, sitN), one('mark_hunter2', () => sitS, sitS), one('mark_picker', () => (G.sky.hour > 7 && G.sky.hour < 17 && Math.floor(G.sky.hour * 2) % 3 === 0 ? look : bench), bench)];
  return made;
}
void clamp; void smooth;
