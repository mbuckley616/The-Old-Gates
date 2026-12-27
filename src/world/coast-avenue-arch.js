/* global THREE */
/* The arch at the head of the Avenue (Session 3719): the way in from the road, and the city's face to one who comes on foot.
   Three ways through, paired columns on both faces, a tall attic with carved panels, and a gilt ship on top under full sail,
   because this is a city that would. Its great way frames the fountain and the Court beyond */
import { SURF } from './kit.js';
import { H } from './coast-plan.js';
import { C, lathe, look } from './coast-gardens-kit.js';

export const A = { x0: 103, x1: 111, z0: -423, z1: -397, z: -410, y: H.high, top: 25.2 };
const WAYS = [{ c: -418.6, w: 3.6, y0: A.y - 1, spring: A.y + 4.6 }, { c: -410, w: 10, y0: A.y - 1, spring: A.y + 9.2, ring: 0.8 }, { c: -401.4, w: 3.6, y0: A.y - 1, spring: A.y + 4.6 }];
export function arch(m) {
  const { x0, x1, z0, z1, y } = A, E = y + 16.6, T = y + A.top, cx = (x0 + x1) / 2, S = m.s, Z = m.zone;
  for (const [at, n] of [[x0, -1], [x1, 1]]) m.face('x', at, n, z0, z1, y - 2, E, WAYS, (x1 - x0) / 2, { seg: 14 });
  S.ink(C.stone, SURF.slab, 0.04); for (const [z, n] of [[z0, -1], [z1, 1]]) look(S, [x0, y - 2, z], [x1, y - 2, z], [x1, E, z], [x0, E, z], 0, 0, n, 0.9, 1);
  /* the piers, and the stone over each way: solid in slices that follow its curve */
  const cuts = [z0, ...WAYS.flatMap((h) => [h.c - h.w / 2, h.c + h.w / 2]), z1]; for (let i = 0; i < cuts.length; i += 2) Z.box(cx, (cuts[i] + cuts[i + 1]) / 2, (x1 - x0) / 2, (cuts[i + 1] - cuts[i]) / 2, 0, y - 2, T);
  for (const h of WAYS) { const r = h.w / 2, n = Math.ceil(h.w / 0.6); for (let i = 0; i < n; i++) { const u = -r + (i + 0.5) * h.w / n; Z.box(cx, h.c + u, (x1 - x0) / 2, h.w / n / 2, 0, h.spring + Math.sqrt(Math.max(0, r * r - u * u)), T); } }
  /* the keystones, the moulding the arches spring from */
  for (const h of WAYS) for (const [at, n] of [[x0, -1], [x1, 1]]) { const k = h.w > 5 ? 0.6 : 0.3; S.ink(C.light, SURF.plain, 0.03).box(at + n * 0.2, h.spring + h.w / 2 + k * 1.35, h.c, 0.32, k * 1.3, k * 0.8); }
  for (let i = 0; i < cuts.length; i += 2) { const h = 1.1; m.band(x0, x1, cuts[i], cuts[i + 1], y - 0.5, 0.5 + h, 0.12); m.band(x0, x1, cuts[i], cuts[i + 1], y + 4.35, 0.25, 0.1); }
  /* round carved panels over the small ways */
  for (const z of [-418.6, -401.4]) for (const [at, n] of [[x0, -1], [x1, 1]]) { S.ink(C.light, SURF.plain, 0.03).box(at + n * 0.06, y + 10.9, z, 0.08, 2.0, 1.95); S.ink(C.dark, SURF.plain, 0.03).box(at + n * 0.1, y + 10.9, z, 0.08, 1.75, 1.7); wreath(m, at + n * 0.18, y + 10.9, z, n, 1.25); }
  /* columns, two and two, each pair with its own break of the cornice */
  for (const [at, n] of [[x0, -1], [x1, 1]]) for (const z of [-422.1, -416.1, -403.9, -397.9]) { const X = at + n * 1.15; S.ink(C.stone, SURF.slab, 0.04); m.block(X - 0.95, X + 0.95, y - 1, y + 2.1, z - 0.9, z + 0.9, { foot: 0.8 }); m.band(X - 0.95, X + 0.95, z - 0.9, z + 0.9, y + 1.95, 0.22, 0.1); m.column(X, y + 2.15, z, 0.62, 12.4); S.ink(C.light, SURF.plain, 0.03).box(at + n * 0.95, y + 15.6, z, 1.0, 1.05, 0.95, 0, 0.8, 2); S.box(at + n * 1.05, y + 16.95, z, 1.35, 0.3, 1.3, 0, 0.8); m.d.ink(C.light, SURF.plain, 0.03); lathe(m.d, at + n * 1.05, y + 17.25, z, [[0.42, 0], [0.4, 0.2], [0.18, 0.4], [0.5, 0.95], [0.62, 1.5], [0.42, 1.85], [0.22, 2.0], [0.3, 2.3], [0, 2.7]], 10); Z.circle(at + n * 1.05, z, 0.5, y + 17.2, y + 19.6); Z.box(at + n * 1.0, z, 1.1, 1.0, 0, y + 14.5, y + 17.25); Z.floor(at + n * 1.0, z, 1.1, 1.0, 0, y + 17.25); }
  m.band(x0, x1, z0, z1, y + 14.6, 0.45, 0.25); m.band(x0, x1, z0, z1, E - 0.1, 0.35, 0.55); m.band(x0, x1, z0, z1, E + 0.25, 0.4, 0.95); Z.floor(cx, A.z, (x1 - x0) / 2 + 0.95, (z1 - z0) / 2 + 0.95, 0, E + 0.65);
  /* the attic */
  const I = 0.7; S.ink(C.stone, SURF.slab, 0.04).box(cx, (E + T) / 2, A.z, (x1 - x0) / 2 - I, (T - E) / 2, (z1 - z0) / 2 - I, 0, 0.85); m.band(x0 + I, x1 - I, z0 + I, z1 - I, E + 0.6, 0.6, 0.18); m.band(x0 + I, x1 - I, z0 + I, z1 - I, T - 0.55, 0.5, 0.45);
  for (const [at, n] of [[x0 + I, -1], [x1 - I, 1]]) { S.ink(C.light, SURF.plain, 0.03).box(at + n * 0.1, y + 21, A.z, 0.12, 2.35, 5.6); S.ink(C.dark, SURF.plain, 0.03).box(at + n * 0.16, y + 21, A.z, 0.12, 2.05, 5.3); fleet(m, at + n * 0.28, y + 19, A.z, n); for (const z of [-419.2, -400.8]) { S.ink(C.light, SURF.plain, 0.03).box(at + n * 0.1, y + 21, z, 0.12, 2.35, 2.2); S.ink(C.dark, SURF.plain, 0.03).box(at + n * 0.16, y + 21, z, 0.12, 2.05, 1.9); wreath(m, at + n * 0.28, y + 21, z, n, 1.45); } }
  Z.floor(cx, A.z, (x1 - x0) / 2 - I + 0.45, (z1 - z0) / 2 - I + 0.45, 0, T);
  for (const [a, b] of [[x0 + I, z0 + I], [x1 - I, z0 + I], [x0 + I, z1 - I], [x1 - I, z1 - I]]) { S.ink(C.light, SURF.plain, 0.03).box(a, T + 0.35, b, 0.5, 0.35, 0.5, 0, 0.8, 2); m.ball(a, T + 0.7, b); }
  ship(m, cx, T, A.z);
}
/* the carving, in low relief: a wreath of leaves about a sun; and over the great way a fleet coming home on a sea of curls */
function wreath(m, x, y, z, n, R) {
  const S = m.s.ink(C.light, SURF.plain, 0.05), leaf = (a, r, l, w) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v, d) => [x + n * d, y + s * r + s * u + c * v, z + c * r + c * u - s * v], T = P(l, 0, 0.02), B = P(-l, 0, 0.02), M = P(0, 0, 0.14); for (const e of [-1, 1]) { const q = P(0, e * w, 0); for (const p of [T, B]) { const u = [M[0] - q[0], M[1] - q[1], M[2] - q[2]], v = [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; if ((u[1] * v[2] - u[2] * v[1]) * n > 0) S.tri(q, M, p); else S.tri(q, p, M); } } };
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const c = Math.cos(a) * R, s = Math.sin(a) * R; S.box(x + n * 0.06, y + s, z + c, 0.07, 0.13 + 0.05 * (i % 2), 0.13 + 0.05 * ((i + 1) % 2)); } for (let i = 0; i < 12; i++) leaf(i / 12 * Math.PI * 2, R * 0.42, R * 0.3, R * 0.09); S.box(x + n * 0.07, y, z, 0.09, R * 0.17, R * 0.17);
}
function fleet(m, x, y, z, n) {
  const S = m.s.ink(C.light, SURF.plain, 0.05), F = (pts, d = 0.1) => { for (let i = 1; i < pts.length - 1; i++) { const p = [pts[0], pts[i], pts[i + 1]].map(([u, v]) => [x + n * d, y + v, z + u]), t = (p[1][1] - p[0][1]) * (p[2][2] - p[0][2]) - (p[1][2] - p[0][2]) * (p[2][1] - p[0][1]); if (t * n > 0) S.tri(p[0], p[1], p[2]); else S.tri(p[0], p[2], p[1]); } };
  for (const [u, k] of [[-3.3, 0.72], [0, 1], [3.3, 0.72]]) { const q = (a, b) => [u + a * k, 0.55 + b * k]; F([q(-1.05, 0.95), q(-0.75, 0.15), q(0.75, 0.15), q(1.15, 1.0), q(0.7, 0.72), q(-0.7, 0.72)], 0.16); S.box(x + n * 0.06, y + 0.55 + 1.75 * k, z + u, 0.06, 1.2 * k, 0.045); F([q(-0.72, 1.0), q(0.85, 0.95), q(0.7, 1.85), q(-0.55, 1.85)], 0.14); F([q(-0.5, 1.98), q(0.62, 1.98), q(0.46, 2.6), q(-0.36, 2.6)], 0.14); F([q(0, 2.95), q(0.5, 2.82), q(0, 2.7)], 0.1); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { const u = -4.8 + i * 0.8 + r * 0.35; if (Math.abs(u) > 5.0) continue; const R = 0.36, v = 0.5 - r * 0.3, a = []; for (let k = 0; k <= 6; k++) { const t = Math.PI * k / 6; a.push([u + Math.cos(t) * R, v + Math.sin(t) * 0.24]); } F(a, 0.2 + r * 0.07); }
}
/* she sails south along the arch's top, so that from the road and from the Avenue alike she is seen whole, from the side.
   Drawn along x about a point of her own, a third larger than she was first thought of, and turned */
function ship(m, X, y, Z) {
  const S = m.s, x = 0, z = 0, K = 1.3, y0_ = y; S.m.makeRotationY(-Math.PI / 2).scale(new THREE.Vector3(K, K, K)).setPosition(X, y, Z); y = 0; S.ink(C.light, SURF.plain, 0.03).box(x, y + 0.5, z, 3.1, 0.5, 1.7, 0, 0.8, 2).box(x, y + 1.15, z, 2.7, 0.18, 1.35); m.zone.box(X, Z, 1.7 * K, 3.1 * K, 0, y0_ - 1, y0_ + 1.3 * K); m.zone.floor(X, Z, 1.7 * K, 3.1 * K, 0, y0_ + 1.3 * K);
  const b = y + 1.3, G4 = S.ink(C.gilt, SURF.plain, 0.05), N = 8, R = (i) => { const t = i / N, u = -3.3 + 6.6 * t, w = 1.0 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.78)), 0.6), top = 1.5 + 1.0 * (2 * t - 0.95) ** 2; return { u, w, top }; };
  for (let i = 0; i < N; i++) { const p = R(i), q = R(i + 1); for (const s of [-1, 1]) { look(G4, [x + p.u * 0.8, b, z], [x + q.u * 0.8, b, z], [x + q.u * 0.95, b + 0.8, z + s * q.w], [x + p.u * 0.95, b + 0.8, z + s * p.w], 0, -0.3, s, 0.6, 0.85); look(G4, [x + p.u * 0.95, b + 0.8, z + s * p.w], [x + q.u * 0.95, b + 0.8, z + s * q.w], [x + q.u, b + q.top, z + s * q.w * 0.92], [x + p.u, b + p.top, z + s * p.w * 0.92], 0, 0, s, 0.85, 1); } look(G4, [x + p.u, b + p.top - 0.2, z - p.w * 0.92], [x + q.u, b + q.top - 0.2, z - q.w * 0.92], [x + q.u, b + q.top - 0.2, z + q.w * 0.92], [x + p.u, b + p.top - 0.2, z + p.w * 0.92], 0, 1, 0, 0.6, 0.6); }
  { const q = R(N); look(G4, [x + q.u * 0.8, b, z], [x + q.u * 0.95, b + 0.8, z - q.w], [x + q.u, b + q.top, z - q.w * 0.92], [x + q.u, b + q.top, z], 1, 0, 0); look(G4, [x + q.u * 0.8, b, z], [x + q.u * 0.95, b + 0.8, z + q.w], [x + q.u, b + q.top, z + q.w * 0.92], [x + q.u, b + q.top, z], 1, 0, 0); }
  G4.box(x - 3.9, b + 2.75, z, 0.95, 0.06, 0.06); m.zone.box(X, Z, 0.9 * K, 3.2 * K, 0, y0_ + b * K, y0_ + (b + 1.7) * K);
  /* two masts and their sails, full of a wind that never drops */
  const BR = 0.95, CB = Math.cos(BR), SB = Math.sin(BR);   /* her yards are braced hard round, so her sails are seen from the side */
  for (const [u, h, w] of [[-1.5, 5.6, 1.7], [0.7, 6.8, 2.0]]) { G4.drum(x + u, b + 1, z, 0.09, 0.05, h, 6); for (const [y0, y1, k] of [[2.0, 4.2, 1], [4.4, 5.9, 0.72]]) { const a = b + y0, c = b + y1 * (h / 6.4), W = w * k, n = 5, f = (i, j) => { const p = i / n * 2 - 1, t = j / 4; const e = -0.15 - 0.62 * (1 - p * p) * Math.sin(Math.PI * (0.15 + 0.75 * t)), v = p * W * (1 - 0.14 * t); return [x + u + e * CB + v * SB, a + (c - a) * t, z - e * SB + v * CB]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { look(G4, f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), -CB, 0, SB); look(G4, f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), CB, 0, -SB, 0.7, 0.8); } G4.box(x + u - 0.15 * CB, c + 0.05, z + 0.15 * SB, 0.05, 0.05, W * 0.92, BR); } G4.box(x + u + 0.35, b + 1 + h - 0.15, z, 0.35, 0.14, 0.02); m.zone.circle(X, Z + u * K, 0.14, y0_ + b * K, y0_ + (b + h) * K); }
  S.at(0, 0, 0);
}
