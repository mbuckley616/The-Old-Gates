/* global THREE */
/* The Wind gate's ends (Session 3831): the passage in, the keeper's ground and the hidden room, cut by the hand that cut the hall between them
   (world/gatecut.js) and raised with it, the first time anybody goes in (world/gateornate.js). What is solid is world/oldgate.js's and world/hall.js's.

     the passage   promises the hall and holds it back. A low bore, combed by the air that made it, its flutes turning slowly as they go; nearly bare;
                   and one line of writing, which begins at a hand's height on your left, goes over your head and comes down on your right, and whose
                   light runs on ahead of whoever is walking there. Then five steps outward, ring beyond ring, and the hall
     the ground    dark, and one pale floor in it under one opening, so that whoever stands there is seen against it from forty metres. The wall
                   behind them is bare for as high as they are, and what is written on it begins above their head
     the room      its worn writing is lit again by whoever comes to read it */
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { HALL } from './layout.js';
import { PASS } from './oldgate.js';
import { SECRET } from './gatesecret.js';
import { windStone, sweep, bead, Code, CUT, FLOW, SKY } from './gatecut.js';

const TAU = Math.PI * 2, PALE = 0x92938f, BONE = 0xa9a69c, MID = 0x7c7d80, DEEP = 0x474a52;
const lerp = (a, b, t) => a + (b - a) * t, path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/* the outline of a bore w wide and h high, from its right foot over to its left: the same number of points whatever its size */
const N = 44, outline = (w, h) => { const P = []; for (const y of [0, 0.8, 1.6]) P.push([w, y]); for (let i = 0; i <= N - 5; i++) { const x = w * Math.cos(Math.PI * i / (N - 5)); P.push([x, PASS.arch(x, w, h)]); } for (const y of [1.6, 0.8, 0]) P.push([-w, y]); return P; };
const square = (w, h) => { const P = sides(w, h); for (const x of [-w, w]) { let k = 0, d = 1e9; P.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - h); if (q < d) { d = q; k = i; } }); P[k] = [x, h]; } return P; };   /* (the point nearest each corner is the corner) */
const sides = (w, h) => outline(1, 3.4).map(([, y], i, A) => { const n = A.length; if (i < 3) return [w, y]; if (i > n - 4) return [-w, y]; const a = Math.PI * (i - 3) / (n - 7), c = Math.cos(a), s = Math.sin(a), t = Math.min(w / Math.max(1e-6, Math.abs(c)), (h - 2.4) / Math.max(1e-6, s)); return [c * t, 2.4 + s * t]; });
const runs = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; };

/* `M`: the hall's cut stone; `C`: its writing */
/* how pale the floor is where the keeper stands: the one number to turn if his body is as pale as it is (Session 3832 chooses the body) */
const KEEPER = 0x8f8f8b;
export function raiseEnds(group, M, C) {
  M.at(0, 0, 0); const Q = (hex, id, a, b, c, d, n, k = [1, 1, 1, 1]) => { M.ink(hex, id, 0.02); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0) M.quad(a, d, c, b, k[0], k[3], k[2], k[1]); else M.quad(a, b, c, d, ...k); };

  /* the rock stops a body by its middle; these stop it by its shoulder, along every face that is cut here */
  { const Z = Zones.gate, D = PASS.niche, R = PASS.side, [d0, d1, dh] = R.door, S = [[HALL.w / 2, 0, -56], ...PASS.steps, [PASS.w(PASS.mouth), 0, PASS.mouth]], wall = (x0, x1, z0, z1, y0 = -1, y1 = 24) => Z.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1);
    for (const s of [-1, 1]) { const W = (a, b, z0, z1, y0, y1) => wall(Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1, y0, y1);
      for (let z = 0; z > PASS.mouth; z -= 2) { const a = Math.max(PASS.mouth, z - 2), w = PASS.w((z + a) / 2); for (const [p, q] of [[Math.min(z, D.z0), a], [z, Math.max(a, D.z1)]]) if (p - q > 0.01) W(w, w + 0.6, q, p); }
      W(4.8, D.x + 0.6, D.z1, D.z1 + 0.4, -1, 6); W(4.8, D.x + 0.6, D.z0 - 0.4, D.z0, -1, 6); W(D.x, D.x + 0.6, D.z0, D.z1, -1, 6);
      for (let k = 1; k < S.length; k++) { const [w, , z] = S[k], b = S[k - 1][0]; if (k === 1 && s > 0) { wall(w, d0, z, z + 1); wall(d1, 14, z, z + 1); wall(d0, d1, z, z + 1, dh, 24); } else W(w, b + 0.4, z, z + 0.6); W(b, b + 0.6, S[k - 1][2], z); } }
    wall(R.x0 - 0.5, R.x0, R.z0, R.z1); wall(R.x1, R.x1 + 0.6, R.z0, R.z1); wall(R.x0, R.x1, R.z1, R.z1 + 0.6); }

  // ---- the bore
  const z1 = PASS.mouth, rows = 101, col = new THREE.Color(MID), tab = [];
  for (let j = 0; j < rows; j++) { const z = z1 * j / (rows - 1), P = outline(PASS.w(z), PASS.h(z)), L = runs(P); tab.push({ z, P, L, all: L[L.length - 1] }); }
  const at = (j, q, in_ = 0) => { const T = tab[j], s = Math.max(0, Math.min(1, q)) * T.all; let i = 1; while (i < T.L.length - 1 && T.L[i] < s) i++; const t = (s - T.L[i - 1]) / Math.max(1e-6, T.L[i] - T.L[i - 1]), a = T.P[i - 1], b = T.P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [lerp(a[0], b[0], t) - (b[1] - a[1]) / l * in_, lerp(a[1], b[1], t) + (b[0] - a[0]) / l * in_ * (b[0] <= a[0] ? 1 : -1), T.z]; };
  { const cols = 132, G = [], niche = (z, y, x) => z > PASS.niche.z0 && z < PASS.niche.z1 && y < 2.6 && Math.abs(x) > 3;
    for (let j = 0; j < rows; j++) { const r = []; for (let i = 0; i <= cols; i++) { const q = i / cols, f = q * 13 - tab[j].z * 0.052, h = 0.5 - 0.5 * Math.cos(f * TAU), foot = Math.min(1, Math.min(q, 1 - q) * 14); r.push({ p: at(j, q, 0.15 * h * h * foot), s: 0.72 + 0.28 * h }); } G.push(r); }
    const nor = (j, i) => { const a = G[Math.max(0, j - 1)][i].p, b = G[Math.min(rows - 1, j + 1)][i].p, c = G[j][Math.max(0, i - 1)].p, d = G[j][Math.min(cols, i + 1)].p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1, p = G[j][i].p, s = (n[0] * -p[0] + n[1] * (2 - p[1])) < 0 ? -1 : 1; return n.map((x) => x / l * s); };
    const put = (j, i) => { const g = G[j][i], n = nor(j, i); M.corner(g.p[0], g.p[1], g.p[2], n[0], n[1], n[2], col.r * g.s, col.g * g.s, col.b * g.s, CUT, 0); };
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) { const p = G[j][i].p; if (niche((G[j][i].p[2] + G[j + 1][i].p[2]) / 2, p[1], p[0])) continue; for (const [a, b] of [[j, i], [j, i + 1], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j + 1, i]]) put(a, b); }
    for (let j = 0; j < 25; j++) { const a = z1 * j / 25, b = z1 * (j + 1) / 25; Q(PALE, FLOW, [-PASS.w(a), 0, a], [PASS.w(a), 0, a], [PASS.w(b), 0, b], [-PASS.w(b), 0, b], [0, 1, 0]); }
    /* the two niches its fires stand in, each with a plain edge */
    for (const s of [-1, 1]) { const D = PASS.niche, x0 = s * 4.5, x = s * D.x, h = 2.7; Q(MID, CUT, [x, 0, D.z0], [x, 0, D.z1], [x, h, D.z1], [x, h, D.z0], [-s, 0, 0]); for (const [z, n] of [[D.z0, 1], [D.z1, -1]]) Q(MID, CUT, [x0, 0, z], [x, 0, z], [x, h, z], [x0, h, z], [0, 0, n]); Q(MID, CUT, [x0, h, D.z0], [x, h, D.z0], [x, h, D.z1], [x0, h, D.z1], [0, -1, 0]); Q(PALE, FLOW, [s * 4.4, 0.004, D.z0], [x, 0.004, D.z0], [x, 0.004, D.z1], [s * 4.4, 0.004, D.z1], [0, 1, 0]);
      sweep(M, [[s * 4.62, 0, D.z0], [s * 4.62, h, D.z0], [s * 4.62, h, D.z1], [s * 4.62, 0, D.z1]], [-s, 0, 0], bead(0.16, 0.24, 4), BONE); } }
  /* the one line */
  { const s0 = 3, s1 = -z1 - 1.2, q = (s) => lerp(0.86, 0.13, (s - s0) / (s1 - s0)), P = (s, d) => { const f = Math.min(rows - 1.001, s / -z1 * (rows - 1)), j = Math.floor(f), a = at(j, q(s) + d, 0.18), b = at(j + 1, q(s) + d, 0.18); return a.map((v, i) => lerp(v, b[i], f - j)); };
    C.strip(3, (s, w) => P(s, -w * 0.3 / tab[40].all), s0, s1, 0.3, 0.6, 1.3, { step: 0.5, seed: 31 }); }
  /* its beginning: the slit of day in the North Door, which is this gate's sky and not a lamp */
  { const H = (x) => PASS.arch(x, PASS.w(0), PASS.h(0)); for (let i = 0; i < 28; i++) { const x0 = -5.6 + i * 0.4, x1 = x0 + 0.4, m = Math.abs((x0 + x1) / 2); if (m < 2) Q(0xffffff, SKY, [x0, 0, 0.6], [x1, 0, 0.6], [x1, H(x1) + 0.3, 0.6], [x0, H(x0) + 0.3, 0.6], [0, 0, -1]); else Q(MID, CUT, [x0, 0, 0], [x1, 0, 0], [x1, H(x1), 0], [x0, H(x0), 0], [0, 0, -1]); }
    for (const s of [-1, 1]) { Q(BONE, CUT, [s * 2, 0, 0], [s * 2, 0, 0.6], [s * 2, H(2), 0.6], [s * 2, H(2), 0], [-s, 0, 0]); } Q(PALE, FLOW, [-2, 0, 0], [2, 0, 0], [2, 0, 0.6], [-2, 0, 0.6], [0, 1, 0]); sweep(M, [[-2, 0, 0], ...path(8, (t) => [lerp(-2, 2, t), H(lerp(-2, 2, t)) - 0.2, 0]), [2, 0, 0]], [0, 0, -1], bead(0.14, 0.2, 4), BONE); }

  // ---- the steps out to the hall
  { const S = [[square(HALL.w / 2, 23), -56]], D = PASS.side; for (const [w, h, z] of PASS.steps) S.push([outline(w, h), z]); S.push([outline(PASS.w(z1), PASS.h(z1)), z1]);
    for (let k = 1; k < S.length; k++) { const [A] = S[k - 1], [B, z] = S[k], [, za] = S[k - 1], hex = k % 2 ? MID : PALE, t = 1 - k * 0.09;
      for (let i = 0; i < A.length - 1; i++) { const door = k === 1 && i < 2; if (!door) Q(hex, CUT, [...A[i], z], [...A[i + 1], z], [...B[i + 1], z], [...B[i], z], [0, 0, -1], [t, t, t, t]); const m = [-(A[i][0] + A[i + 1][0]), 3 - A[i][1] - A[i + 1][1], 0]; Q(hex, CUT, [...A[i], za], [...A[i + 1], za], [...A[i + 1], z], [...A[i], z], m, [t, t, t * 0.8, t * 0.8]); }
      if (k > 1) sweep(M, A.map(([x, y]) => [x, y, za - 0.01]), [0, 0, -1], bead(0.2, 0.16, 4), BONE);
      Q(PALE, SURF.slab, [-A[0][0], 0, za], [A[0][0], 0, za], [A[0][0], 0, z], [-A[0][0], 0, z], [0, 1, 0]);
      if (k === 3) { const L = runs(B), all = L[L.length - 1]; C.run((s, w) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const u = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = B[i - 1], b = B[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = 0.5 + w * 0.2; return [-(lerp(a[0], b[0], u) + (b[1] - a[1]) / l * o), lerp(a[1], b[1], u) - (b[0] - a[0]) / l * o, z - 0.03]; }, 0.6, all - 0.6, 0.2, 0.4, 1, { step: 0.5 }); } }
    /* the way into the room beside, low, in the first of them; and the room, which nobody has cut */
    const z = PASS.steps[0][2], [d0, d1, dh] = D.door; Q(MID, CUT, [8.2, 0, z], [d0, 0, z], [d0, dh, z], [8.2, dh, z], [0, 0, -1]); Q(MID, CUT, [d1, 0, z], [13, 0, z], [13, dh, z], [d1, dh, z], [0, 0, -1]); if (dh > 1.6) Q(MID, CUT, [d0, dh, z], [d1, dh, z], [d1, dh, z + 1], [d0, dh, z + 1], [0, -1, 0]);
    for (const [x, n] of [[d0, 1], [d1, -1]]) Q(DEEP, CUT, [x, 0, z], [x, 0, z + 1], [x, dh, z + 1], [x, dh, z], [n, 0, 0]); Q(MID, SURF.slab, [d0, 0, z], [d1, 0, z], [d1, 0, z + 1], [d0, 0, z + 1], [0, 1, 0]);
    const a = z + 1, b = D.z1, h = D.h, R = SURF.stone; Q(MID, SURF.slab, [D.x0, 0, a], [D.x1, 0, a], [D.x1, 0, b], [D.x0, 0, b], [0, 1, 0]); Q(DEEP, R, [D.x0, h, a], [D.x1, h, a], [D.x1, h, b], [D.x0, h, b], [0, -1, 0]); Q(MID, R, [D.x0, 0, a], [D.x0, 0, b], [D.x0, h, b], [D.x0, h, a], [1, 0, 0]); Q(MID, R, [D.x1, 0, a], [D.x1, 0, b], [D.x1, h, b], [D.x1, h, a], [-1, 0, 0]); Q(MID, R, [D.x0, 0, b], [D.x1, 0, b], [D.x1, h, b], [D.x0, h, b], [0, 0, -1]);
    Q(MID, R, [D.x0, 0, a], [d0, 0, a], [d0, h, a], [D.x0, h, a], [0, 0, 1]); Q(MID, R, [d1, 0, a], [D.x1, 0, a], [D.x1, h, a], [d1, h, a], [0, 0, 1]); Q(MID, R, [d0, dh, a], [d1, dh, a], [d1, h, a], [d0, h, a], [0, 0, 1]); }

  // ---- the keeper's ground
  { const w = HALL.wardenZ, e = -HALL.len, ring = (r, y, z, wd) => sweep(M, path(64, (t) => [Math.cos(t * TAU) * r, y, z + Math.sin(t * TAU) * r]).slice(0, 64), [0, 1, 0], bead(wd, 0.05, 4), BONE, { loop: true });
    M.ink(KEEPER, FLOW, 0.02).drum(0, 0.034, w, 8.55, 8.55, 0.006, 64, true); ring(9.2, 0.03, w, 0.16); ring(8.55, 0.03, w, 0.1);
    C.run((s, v) => { const a = -s / 7.7, r = 7.7 + v * 0.34; return [Math.cos(a) * r, 0.05, w + Math.sin(a) * r]; }, 0, TAU * 7.7, 0.34, 0.34, 0.7, { step: 0.7 });
    /* the opening over it */
    M.ink(0xffffff, SKY, 0); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, b = (i + 1) / 32 * TAU, P = (t) => [Math.cos(t) * 3, 35.9, w + Math.sin(t) * 3]; Q(0xffffff, SKY, P(a), [0, 35.9, w], [0, 35.9, w], P(b), [0, -1, 0]); }
    sweep(M, path(40, (t) => [Math.cos(t * TAU) * 3.3, 35.7, w + Math.sin(t * TAU) * 3.3]).slice(0, 40), [0, -1, 0], [[-0.6, -0.5, 0.6], [-0.6, 0.1], [-0.3, 0.3], [0.3, 0.3], [0.6, 0.1], [0.6, -0.5, 0.6]], BONE, { loop: true });
    /* the wall behind: a gate of rings that nobody could go through, and in it five columns of writing, all of it over his head */
    const cy = 15; for (const [k, r] of [7.4, 9.7].entries()) { const n = [11, 15][k]; for (let i = 0; i < n; i++) { const a0 = i / n * TAU + 0.02 + k, a1 = (i + 1) / n * TAU - 0.02 + k; sweep(M, path(4, (t) => { const a = lerp(a0, a1, t); return [Math.cos(a) * r, cy + Math.sin(a) * r, e + 0.02 + k * 0.1]; }), [0, 0, 1], [[-0.9, 0, 0.5], [-0.84, 0.3], [-0.6, 0.36], [-0.5, 0.18, 0.5], [0.5, 0.18, 0.5], [0.6, 0.36], [0.84, 0.3], [0.9, 0, 0.5]], i % 4 === 2 ? PALE : MID, { ends: true }); } }
    for (let k = -2; k <= 2; k++) { const y0 = cy + 5.6 - Math.abs(k) * 1.1; C.list((s, v) => [k * 2.2 + v * 0.8, y0 - s, e + 0.06], 0, y0 - 9.6, 0.8, 0.5, 1.2, { step: 20 }); }
    /* and a listing on each of its piers' inner faces, as high */
    for (const z of [-196, -238, -252]) for (const s of [-1, 1]) C.list((q, v) => [s * 7.47, 17 - q, z + s * v * 0.7], 0, 9, 0.7, 0.42, 0.6, { step: 20 }); }

  /* and what nobody has seen: this ground is written on from its floor to its vault, and none of it shows until the hall wakes */
  { const e = -HALL.len, W2 = HALL.w / 2 - 0.05, sz = HALL.sigilZ;
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const z = -200.5 - i * 6.9, y0 = 20 - 5 * ((i * 7) % 3) * 0.6; C.strip(11, (q, v) => [s * W2, y0 - q, z + s * v * 1.5], 0, y0 - 0.8, 1.5, 0.62, 1.1, { step: 30 }); }
      C.strip(12, (q, v) => [s * 7.64, 25.5 + v * 2.2, s > 0 ? e + 1 + q : -197 - q], 0, 64, 2.2, 1.1, 1.2, { step: 30 }); for (const u of [0.35, 0.72]) C.strip(12, (q, v) => { const x = 8.6 * (1 - u) + v * 0.5; return [s * x, 30 + (1 - x / 8.6) * 10 - 0.75, s > 0 ? e + 1 + q : -197 - q]; }, 0, 64, 0.55, 1.1, 1, { step: 30 }); }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.2 + 0.02, dx = Math.sin(a), dz = Math.cos(a); C.strip(12, (q, v) => { const r = 5.4 + q; return [dx * r + dz * v * 0.34, 0.075, sz + dz * r - dx * v * 0.34]; }, 0, Math.min(48, 11.5 / Math.max(0.2, Math.abs(dx)) - 5), 0.34, 0.68, 1.2, { step: 12 }); } }

  // ---- the hidden room
  { const R = SECRET.room, mx = (R.x0 + R.x1) / 2, y0 = R.y + 1, y1 = R.top - 0.9, cy = (y0 + y1) / 2, r = ((y1 - y0) / 2 - 0.25) * 0.71, z = R.z1 - 0.13; C.run((s, v) => { const a = s / r, q = r + v * 0.2; return [mx + Math.cos(a) * q, cy + Math.sin(a) * q, z]; }, 0, TAU * r, 0.2, 0.2, 0.5, { step: 0.25 });
    for (const s of [-1, 1]) C.list((q, v) => [mx + s * 4 - v * 1.2, y1 - 0.2 - q, z + 0.02], 0, y1 - y0 - 0.4, 1.2, 0.3, 0.45, { step: 9 }); const m = group.getObjectByName('gate:secret'); if (m) m.material = windStone(); }
  { const m = group.getObjectByName('hall'); if (m && m.isMesh) m.material = windStone(); else group.traverse((q) => { if (q.isMesh && q.name === 'hall') q.material = windStone(); }); }
}
