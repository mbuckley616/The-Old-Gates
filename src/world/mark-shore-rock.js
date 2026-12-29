/* global THREE */
/* The rock in the whirl, and the ways to it (Session 4014; piece 12). The rock is a stack of the sea (world/stack.js), and the way up it is cut in that table and is no thing laid on it: the line where
   it may step (`line`) goes once round it from the landing to its head, so what is drawn is what is stood on. The treads lie on that slope.
   What it is for, a draft: a captain of the Mark is one who has gone down the whirl in a boat and come up again; each hung an arm ring on the post at the top the day they did it */
import { Mesher, SURF } from './kit.js';
import { bulging, Zones } from './collide.js';
import { drawStack, stack, stackField } from './stack.js';
import * as Land from './land.js';
import { shelter } from './shelter.js';
import { bearing, HEAD, PATH, ROCK, SHELF, STEPS, share, wayY } from './mark-shore-plan.js';
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';

const TAU = Math.PI * 2, SNOW = [0.78, 0.84, 0.92], STONE = 0x3c3d40, STONE2 = 0x47484b, OAK = 0x4a3a2a, IRON = 0x2b2a2a;
let ROW = null;
const wide = (u) => lerp(ROCK.wide[1], ROCK.wide[0], smooth(ROCK.flat * 0.7, ROCK.flat * 1.4, u));
/* the rock's own side, and out of it the way: under the line it stands out, over it it does not */
const even = (u, y) => lerp(10.6, 8.3, smooth(-12, 32, y)) + 0.28 * Math.sin(u * TAU * 5) + 0.16 * Math.sin(u * TAU * 11 + 1);   /* beside the way the rock is worn even: its own juts, two metres in and out, stopped a foot (4014) */
const shape = (a, y, r, s) => { const u = share(a), l = wayY(u), out = s < 0 || (s === 0 && y < l); if (u > 0.985) return r; const e = even(u, l); return out ? lerp(r, e, smooth(5, 1, l - y)) + wide(u) : lerp(e, r, smooth(3, 5.5, y - l)); };
export const rock = () => ROW || (ROW = stack({ id: 'mark:shore:rock', x: ROCK.x, z: ROCK.z, top: ROCK.top, low: -30, foot: 11.6, waist: 9.6, crown: 8.4, mid: 0.6, sides: 6, columns: 120, dip: 0.04, clefts: [[ROCK.a0 * 180 / Math.PI - 4, 5, 1.2, 0]], bare: true, line: (a) => wayY(share(a)), shape }));
/* how far out it stands at a bearing and a height */
export function radius(a, y) { const q = rock(); let k = (a / TAU) % 1; if (k < 0) k += 1; k *= q.n; const i = Math.floor(k) % q.n, at = (L) => { let r = 0; for (let j = 0; j < q.m - 1; j++) { const A = L[j], B = L[j + 1]; if ((A[1] <= y) !== (B[1] <= y)) r = Math.max(r, A[0] + (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1])); } return r; }; return lerp(at(q.C[i]), at(q.C[(i + 1) % q.n]), k - Math.floor(k)); }
const P = (a, r, y) => [ROCK.x + Math.cos(a) * r, y, ROCK.z + Math.sin(a) * r];
/* the middle of the way at a share of the round: [x, y, z] */
export const onWay = (u) => { const a = bearing(u), y = wayY(u), r0 = radius(a, y + 0.6); return P(a, r0 + wide(u) * 0.5, y); };

const bar = (M, a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1e-6, nx = -dz / l * w, nz = dx / l * w; const q = (p, s, u) => [p[0] + nx * s, p[1] + u * w, p[2] + nz * s]; for (const [s0, u0, s1, u1] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) M.quad(q(a, s0, u0), q(b, s0, u0), q(b, s1, u1), q(a, s1, u1)); };
export function* buildRock(g, zone) {
  const M = new Mesher(4015), q = rock(); M.m.identity();
  drawStack({ corner(x, y, z, nx, ny, nz, r, gg, b, s, w) { const n = fbm(x * 0.35 + 9, z * 0.35 + y * 0.2, 3, 5), grey = (r + gg + b) / 3, dark = y < 0 ? lerp(0.4, 0.62, smooth(-13, 0, y)) : 0.78; let c = [grey * 0.9 * dark, grey * 0.95 * dark, grey * 1.04 * dark];
    if (y < 1.5) { const k = smooth(1.5, -1, y) * smooth(0.4, 0.62, n); c = [lerp(c[0], 0.045, k), lerp(c[1], 0.055, k), lerp(c[2], 0.03, k)]; }   /* weed where the sea would be */
    const k = smooth(0.45, 0.8, ny) * smooth(3, 6, y) * smooth(0.3, 0.45, n + 0.12 * ny); M.corner(x, y, z, nx, ny, nz, lerp(c[0], SNOW[0], k), lerp(c[1], SNOW[1], k), lerp(c[2], SNOW[2], k), k > 0.5 ? SURF.plain : s, w); } }, q); yield;
  zone.rock = stackField([q]);
  /* the treads: a block to each, its top at the height of the slope at its middle */
  const N = Math.round((HEAD - ROCK.low) / 0.2);
  for (let i = 0; i < N; i++) { const u = lerp(ROCK.flat, ROCK.end, (i + 0.5) / N), a = bearing(u), y = wayY(u), r0 = radius(a, y + 0.5) - 0.3, r1 = radius(a, y - 0.35) - 0.06, h = TAU * (ROCK.end - ROCK.flat) / N / 2 + 0.002, A = P(a - h, r0, y), B = P(a + h, r0, y), C = P(a + h, r1, y), D = P(a - h, r1, y), f = (p) => [p[0], p[1] - 0.3, p[2]];
    M.ink(i % 3 ? STONE : STONE2, SURF.slab, 0.1).quad(A, D, C, B, 1.15, 1.15, 1.15, 1.15).quad(D, f(D), f(C), C, 1, 0.7, 0.7, 1).quad(D, A, f(A), f(D), 0.8, 0.8, 0.6, 0.6); if (!(i % 24)) yield; }
  /* and at its head, a few great blocks from the way on to the top */
  const top = ROCK.top; for (let i = 0; i < STEPS; i++) { const u = ROCK.end + 0.006 + (i + 0.5) * 0.0108, a = bearing(u), y = lerp(HEAD, top, (i + 1) / STEPS), r0 = 7.4, r1 = radius(bearing(ROCK.end), HEAD - 0.4) - 0.1, r = (r0 + r1) / 2, hr = (r1 - r0) / 2, ht = r1 * TAU * 0.0108 / 2 + 0.03, [x, , z] = P(a, r, 0), yaw = -a; M.ink(i % 2 ? STONE : STONE2, SURF.block, 0.08).box(x, (y + HEAD - 1.4) / 2, z, hr, (y - HEAD + 1.4) / 2, ht, yaw); zone.box(x, z, hr, ht, yaw, HEAD - 1.4, y - 0.02); zone.floor(x, z, hr, ht, yaw, y); }
  /* iron driven into the wall at the hand's height, and a rope from one to the next */
  let was = null; for (let i = 0; i <= 26; i++) { const u = lerp(ROCK.flat, ROCK.end - 0.01, i / 26), a = bearing(u), y = wayY(u) + 1.05, r = radius(a, y) + 0.12, p = P(a, r, y), t = P(a, r - 0.4, y); M.ink(IRON, SURF.plain, 0.05); bar(M, t, p, 0.03); if (was) { const am = bearing(lerp(was.u, u, 0.5)), ym = (was.p[1] + y) / 2 - 0.12, m = P(am, radius(am, ym) + 0.14, ym); M.ink(0x6e6048, SURF.cloth, 0.08); bar(M, was.p, m, 0.022); bar(M, m, p, 0.022); } was = { u, p }; }
  /* the snow on its head, trodden round the post */
  { const K = [0, 0.3, 0.55, 0.8, 0.98], p = (i, k) => { const a = i / 40 * TAU, r = radius(a, top - 0.02) * K[k], x = ROCK.x + Math.cos(a) * r, z = ROCK.z + Math.sin(a) * r; return [x, top + (k === 4 ? 0.005 : 0.05 + 0.1 * (fbm(x * 0.5, z * 0.5, 2, 9) - 0.4)), z]; }, c = (q) => { const n = fbm(q[0] * 0.7, q[2] * 0.7, 3, 4), k = smooth(0.42, 0.56, n + 0.05 * Math.hypot(q[0] - ROCK.x, q[2] - ROCK.z) - 0.05); return [lerp(0.09, SNOW[0], k), lerp(0.095, SNOW[1], k), lerp(0.105, SNOW[2], k)]; }; M.m.identity(); M.ink(0xffffff, SURF.plain, 0); for (let k = 1; k < 5; k++) for (let i = 0; i < 40; i++) { const q = [p(i + 1, k), p(i, k), p(i, k - 1), p(i + 1, k - 1)]; M.quadRGB(...q, ...q.map(c)); } }
  /* the captains' post on the top */
  const X = ROCK.x + 1.2, Z = ROCK.z - 0.6, R = rng('mark:shore:rings'); M.at(X, top, Z, 0.4); M.ink(OAK, SURF.wood, 0.05).drum(0, -0.1, 0, 0.26, 0.2, 3.5, 8).ink(0x33281d, SURF.wood, 0.05).drum(0, 3.4, 0, 0.3, 0.04, 0.5, 8); for (let i = 0; i < 5; i++) M.ink(STONE, SURF.ruin, 0.12).box(Math.cos(i * 1.26) * 0.42, 0.12, Math.sin(i * 1.26) * 0.42, 0.24, 0.2, 0.2, i);
  for (let i = 0; i < 44; i++) { const h = 0.75 + (i % 11) * 0.235, a = i * 2.4, r = 0.33, x = Math.cos(a) * r, z = Math.sin(a) * r; M.ink(0x33281d, SURF.wood, 0).box(Math.cos(a) * 0.24, h, Math.sin(a) * 0.24, 0.13, 0.02, 0.02, -a); if (i === 43) continue; const hue = R() < 0.3 ? 0xb8923c : R() < 0.5 ? 0x9aa0a4 : 0x5b4a3a, n = 9, k = R.range(0.05, 0.075); M.ink(hue, SURF.plain, 0.05); for (let j = 0; j < n; j++) { const b = (e) => { const w = e / n * TAU; return [x - Math.sin(a) * Math.cos(w) * k, h - k + 0.01 + Math.sin(w) * k, z + Math.cos(a) * Math.cos(w) * k]; }; bar(M, b(j), b(j + 1), 0.011); } }
  zone.circle(X, Z, 0.32, top - 1, top + 3.4); g.add(M.mesh('mark:shore:rock')); yield;
  const c = onWay(0.055), a = bearing(0.055); return { chests: [{ id: 'mark:shore:whirl', x: c[0] - Math.cos(a) * 1.2, z: c[2] - Math.sin(a) * 1.2, y: ROCK.low, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), reach: 3 }] };
}

/* the landing under the cliff: a lean-to of drift and hide with a fire before it, a skiff drawn up, and what somebody has picked out of the water and sorted; and marks along the path up */
export function* buildLanding(g, zone) {
  const M = new Mesher(4016), R = rng('mark:shore:landing'), Y = SHELF.y, X = SHELF.x, Z = SHELF.z, H = (x, z) => Math.max(Land.heightAt(x, z), -0.4);
  /* the lean-to, its back to the cliff, open to the south-east */
  const hx = X - 4.5, hz = Z + 1.5, yaw = 1.25; M.at(hx, Y, hz, yaw); const W = (x, z) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [hx + x * c + z * s, hz - x * s + z * c]; };
  for (const x of [-2.6, 0, 2.6]) { M.ink(OAK, SURF.wood, 0.1).drum(x, -0.4, 1.7, 0.12, 0.1, 3.1, 7).drum(x, -0.4, -1.6, 0.11, 0.1, 1.9, 7); const [a, b] = W(x, 1.7); zone.circle(a, b, 0.14, Y - 1, Y + 2.7); }
  M.ink(0x5e4a36, SURF.wood, 0.1).log(0, 2.68, 1.7, 0.1, 3.1, 7).log(0, 1.5, -1.6, 0.1, 3.1, 7);
  M.ink(0x6a5442, SURF.cloth, 0.1); const sk = (x, z) => [x, lerp(1.6, 2.86, (z + 2.1) / 4.4), z]; for (let i = 0; i < 6; i++) { const a = -3.2 + i * 1.067, b = a + 1.08; M.ink([0x6a5442, 0x57473a, 0x77604a][i % 3], SURF.cloth, 0.08).quad(sk(b, -2.1), sk(a, -2.1), sk(a, 2.3), sk(b, 2.3)).quad(sk(a, -2.1).map((v, k) => (k === 1 ? v - 0.05 : v)), sk(b, -2.1).map((v, k) => (k === 1 ? v - 0.05 : v)), sk(b, 2.3).map((v, k) => (k === 1 ? v - 0.05 : v)), sk(a, 2.3).map((v, k) => (k === 1 ? v - 0.05 : v)), 0.6, 0.6, 0.6, 0.6); }
  for (let i = 0; i < 9; i++) M.ink(i % 2 ? 0x54432f : 0x5f4e3a, SURF.wood, 0.14).box(-2.5 + i * 0.63, 0.7, -1.75, 0.3, 1.0, 0.05); { const [a, b] = W(0, -1.75); zone.box(a, b, 2.9, 0.14, yaw, Y - 1, Y + 1.8); }
  M.ink(0xc9d2dc, SURF.plain, 0.03).quad([3.3, 1.72, -2.2], [-3.3, 1.72, -2.2], [-3.2, 2.22, -0.4], [3.2, 2.22, -0.4]);   /* snow on the low half of it */
  const [sx, sz] = W(0, 0); shelter({ id: 'mark:shore:leanto', zone: 'mark', x: sx, z: sz, hx: 3.1, hz: 2.1, yaw, top: Y + 2.4, floor: Y - 1, open: true, kind: 'thatch' });
  /* a bed of furs, a bench */
  M.ink(0x4b3b2d, SURF.cloth, 0.12).box(-1.6, 0.18, -0.8, 1.0, 0.18, 0.5).ink(0x8a7a62, SURF.cloth, 0.1).box(-1.5, 0.38, -0.8, 0.85, 0.05, 0.46); M.ink(0x5f4e3a, SURF.wood, 0.1).box(1.2, 0.42, -0.6, 0.95, 0.05, 0.22).box(0.5, 0.2, -0.6, 0.06, 0.2, 0.18).box(1.9, 0.2, -0.6, 0.06, 0.2, 0.18); { const [a, b] = W(1.2, -0.6); zone.box(a, b, 0.95, 0.22, yaw, Y - 1, Y + 0.45); zone.floor(a, b, 0.95, 0.22, yaw, Y + 0.47); const [c, d] = W(-1.6, -0.8); zone.box(c, d, 1, 0.5, yaw, Y - 1, Y + 0.36); zone.floor(c, d, 1, 0.5, yaw, Y + 0.38); }
  yield;
  /* the fire, in a ring of stones */
  const fire = W(0.2, 3.1); M.at(fire[0], Y, fire[1], 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.ink(i % 2 ? STONE : 0x55565a, SURF.ruin, 0.14).box(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.2, 0.16, 0.15, -a); } M.ink(0x1d1714, SURF.ember, 0.1).drum(0, 0, 0, 0.5, 0.42, 0.08, 9); for (let i = 0; i < 4; i++) M.ink(0x2f241b, SURF.wood, 0.1).log(0, 0.16 + i * 0.05, 0, 0.07, 0.46, 6, i * 0.8);
  zone.circle(fire[0], fire[1], 0.7, Y - 1, Y + 0.3);
  /* what has come in, each kind by itself: casks on end, oars, a figurehead looking out of a heap of planks, shields in a row against the bank */
  const at = (dx, dz, yw = 0) => { const x = X + dx, z = Z + dz; M.at(x, H(x, z), z, yw); return [x, z, H(x, z)]; };
  for (const [dx, dz] of [[4.2, -5.5], [5.1, -4.8], [4.6, -6.5], [5.6, -5.9]]) { const [x, z, y] = at(dx, dz, dx); M.ink(0x5a4430, SURF.wood, 0.1).drum(0, 0, 0, 0.33, 0.42, 0.45, 12).drum(0, 0.45, 0, 0.42, 0.34, 0.5, 12).ink(IRON, SURF.plain, 0.04).drum(0, 0.2, 0, 0.4, 0.42, 0.06, 12, false).drum(0, 0.68, 0, 0.42, 0.4, 0.06, 12, false); zone.circle(x, z, 0.42, y - 1, y + 0.95); }
  { const [x, z, y] = at(-1.5, -7.2, 0.5); for (let i = 0; i < 9; i++) M.ink(i % 2 ? 0x4a3a2b : 0x5a4734, SURF.wood, 0.16).box(R.range(-0.4, 0.4), 0.06 + 0.09 * Math.floor(i / 3) + (i % 3) * 0.025, -0.5 + (i % 3) * 0.5, R.range(1.2, 1.9), 0.045, 0.2, R.range(-0.2, 0.2)); zone.box(x, z, 1.5, 0.8, 0.5, y - 1, y + 0.3); zone.floor(x, z, 1.5, 0.8, 0.5, y + 0.32);
    let p = [1.0, 0.2, 0.1]; for (let i = 1; i <= 9; i++) { const a = i / 9 * 2.2, n = [1.0 + 0.5 * Math.sin(a) * 0.9 + i * 0.02, 0.2 + i * 0.2, 0.1 - 0.25 * Math.sin(a * 1.4)]; M.ink(i > 7 ? 0x7c2f22 : 0x3d2c1f, SURF.wood, 0.05); bar(M, p, n, 0.17 - i * 0.006); p = n; } M.ink(0x7c2f22, SURF.wood, 0.04).box(p[0] + 0.25, p[1] + 0.02, p[2], 0.36, 0.13, 0.13).ink(0xd8cfae, SURF.plain, 0).box(p[0] + 0.3, p[1] + 0.12, p[2] + 0.13, 0.04, 0.04, 0.02).box(p[0] + 0.3, p[1] + 0.12, p[2] - 0.13, 0.04, 0.04, 0.02); }
  for (let i = 0; i < 5; i++) { at(-6.5 + i * 1.0, 5.2 + 0.25 * i, 0.3); M.m.multiply(new THREE.Matrix4().makeRotationX(-1.25)); M.ink([0x7c2f22, 0x2f3f4a, 0xb39a5a, 0x3a3a38, 0x7c2f22][i], SURF.wood, 0.1).drum(0, 0, 0.42, 0.45, 0.45, 0.05, 16, true, 0.8, true).ink(IRON, SURF.plain, 0.03).drum(0, 0.05, 0.42, 0.13, 0.05, 0.08, 9); }
  /* the skiff, drawn up on the north side of it */
  { const [x, z] = [X + 5.5, Z + 3.5], n = 10; M.at(x, H(x, z), z, 0.9); const p = (i, s, k) => { const t = i / n * 2 - 1, b = 0.85 * (1 - Math.abs(t) ** 2.2); return [t * 2.7, 0.08 + 0.62 * k + 0.35 * Math.abs(t) ** 3, s * (0.12 + (b - 0.12) * Math.sqrt(k)) * (b > 0.13 ? 1 : b / 0.13)]; }; for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const A = p(i, s, k / 3), B = p(i + 1, s, k / 3), C = p(i + 1, s, (k + 1) / 3), D = p(i, s, (k + 1) / 3); M.ink(k === 2 ? 0x3a2c20 : 0x57452f, SURF.wood, 0.08); if (s > 0) M.quad(A, B, C, D); else M.quad(B, A, D, C); M.ink(0x4b3b2a, SURF.wood, 0.08); const o = (q) => [q[0], q[1], q[2] - s * 0.04]; if (s > 0) M.quad(o(B), o(A), o(D), o(C), 0.8, 0.8, 0.9, 0.9); else M.quad(o(A), o(B), o(C), o(D), 0.8, 0.8, 0.9, 0.9); } for (const t of [-0.9, 0.5]) M.ink(0x5f4e3a, SURF.wood, 0.1).box(t, 0.48, 0, 0.14, 0.03, 0.72); zone.box(x, z, 2.3, 0.75, 0.9, H(x, z) - 1, H(x, z) + 0.7); }
  yield;
  /* the path: posts on its outer side with a rag at the head of each, a cairn at the top. Snow lies on the land by itself */
  for (let i = 1; i < PATH.length; i++) { const [x0, z0] = PATH[i - 1], [x, z, y] = PATH[i], l = Math.hypot(x - x0, z - z0), nx = -(z - z0) / l, nz = (x - x0) / l, px = x + nx * 2.7, pz = z + nz * 2.7, h = Land.heightAt(px, pz); if (Math.abs(h - y) > 1.2) continue; M.at(px, h, pz, i * 1.3); M.ink(OAK, SURF.wood, 0.1).drum(0, -0.6, 0, 0.09, 0.07, 2.1, 6); M.ink(i % 2 ? 0x8a2f22 : 0xb39a5a, SURF.cloth, 0.08).cloth([0.06, 1.42, 0], [0.62, 1.38, 0.1], [0.56, 1.02, 0.14], [0.06, 1.1, 0], 0.4); zone.circle(px, pz, 0.12, h - 1, h + 1.5); }
  { const [x, z] = [PATH[PATH.length - 1][0] - 5, PATH[PATH.length - 1][1] + 4], y = Land.heightAt(x, z); M.at(x, y, z, 0.3); for (let k = 0; k < 6; k++) for (let i = 0; i < 6 - k; i++) { const a = i / (6 - k) * TAU + k, r = (1.0 - k * 0.17) * (k < 5 ? 1 : 0); M.ink(i % 2 ? STONE : 0x5a5b5f, SURF.ruin, 0.16).box(Math.cos(a) * r * 0.6, 0.12 + k * 0.3, Math.sin(a) * r * 0.6, 0.4 - k * 0.03, 0.18, 0.32, -a); } zone.circle(x, z, 1.0, y - 1, y + 1.7); }
  g.add(M.mesh('mark:shore:landing')); return { fires: [{ x: fire[0], y: Y + 0.18, z: fire[1], r: 0.5 }], smokes: [{ x: fire[0], y: Y + 0.8, z: fire[1], k: 0.7 }], seat: W(1.2, -0.6), yaw, fire };
}
void clamp; void bulging; void Zones;
