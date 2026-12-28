/* global THREE */
/* Portclare's harbour (Session 3723): the quays round the dredged pool, two piers, the two long arms, the drum towers at the
   mouth with a stair wound round each and the chain between them, what lies about, and the one ship at the inner quay */
import { heightAt } from './land.js';
import { lerp, rng } from '../core/util.js';
import { boat } from './hamlet.js';
import { buildShip, SHIP, YARDS } from './ship.js';
import { C, B, S, WD, Stone, door, pane, sign, dirOf, yawOf, along } from './coast-portclare-stone.js';
import { QUAY, EDGE, NORTH_ARM, SOUTH_ARM, ARM, DRUMS, DRUM, PIERS, SHIP_AT, off } from './coast-portclare-plan.js';

const TAU = Math.PI * 2, DEEP = -8, RAD = Math.PI / 180;
/* the height of an arm's top at `t` of the way out along it, 0 to 1: a little up from the quay */
const armY = (t) => lerp(ARM.foot, ARM.top, Math.min(1, t * 4));

/* a strip of made ground along a line: `P` its edge on the water, `Q` its edge behind, its top at `y(t)` */
function strip(M, P, Q, y, sea = true) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dirOf(P[i - 1], P[i])[2]); const all = L[L.length - 1];
  for (let i = 1; i < P.length; i++) {
    const n = Math.max(1, Math.ceil(dirOf(P[i - 1], P[i])[2] / 8));
    for (let k = 0; k < n; k++) {
      const u = k / n, v = (k + 1) / n, a = along(P[i - 1], P[i], u), b = along(P[i - 1], P[i], v), c = along(Q[i - 1], Q[i], v), d = along(Q[i - 1], Q[i], u), ya = y(lerp(L[i - 1], L[i], u) / all), yb = y(lerp(L[i - 1], L[i], v) / all), V = (p, h) => [p[0], h, p[1]], up = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0, q4 = (p, q, r, s, k0, k1) => (up ? M.quad(q, p, s, r, k0, k0, k1, k1) : M.quad(p, q, r, s, k0, k0, k1, k1));
      M.ink(C.quay, S, 0.07); if (up) M.quad(V(d, ya), V(c, yb), V(b, yb), V(a, ya)); else M.quad(V(a, ya), V(b, yb), V(c, yb), V(d, ya));
      M.ink(C.wet, B, 0.06); q4(V(a, DEEP), V(b, DEEP), V(b, 0.9), V(a, 0.9), 0.5, 0.9); M.ink(C.wall, B, 0.06); q4(V(a, 0.9), V(b, 0.9), V(b, yb), V(a, ya), 0.9, 1);
      if (sea) { M.ink(C.wet, B, 0.06); q4(V(c, DEEP), V(d, DEEP), V(d, 0.9), V(c, 0.9), 0.5, 0.9); M.ink(C.wall, B, 0.06); q4(V(c, 0.9), V(d, 0.9), V(d, ya), V(c, yb), 0.9, 1); }
      if (M.zone) { M.zone.prism([a, b, c, d], DEEP, Math.min(ya, yb) - 0.02); const f = floorOn(M.zone, [a, b, c, d]), [ux, uz] = dirOf(a, b), l = dirOf(a, b)[2]; f.y = (lx, lz) => { const t = ((f.x + lx - a[0]) * ux + (f.z + lz - a[1]) * uz) / l; return lerp(ya, yb, Math.max(0, Math.min(1, t))); }; }
    }
  }
}
const floorOn = (zone, P) => { const x0 = Math.min(...P.map((p) => p[0])), x1 = Math.max(...P.map((p) => p[0])), z0 = Math.min(...P.map((p) => p[1])), z1 = Math.max(...P.map((p) => p[1])), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, f = zone.floor(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, 0, 0), s = P.map((p, i) => { const q = P[(i + 1) % P.length]; return [p[0], p[1], q[0] - p[0], q[1] - p[1]]; }), w = Math.sign((P[1][0] - P[0][0]) * (P[2][1] - P[1][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[1][0])); f.in = (lx, lz) => s.every(([x, z, dx, dz]) => (dx * (cz + lz - z) - dz * (cx + lx - x)) * w >= -0.02 * Math.hypot(dx, dz)); return f; };

/* steps down into the water against a face: from (x, z) on its edge, going `u` along it, standing `o` out from it */
function steps(M, T, at, u, o, y) { const w = 1.0, x = at[0] + o[0] * w, z = at[1] + o[1] * w, run = y > 3 ? 8.8 : 7.2, lo = -1.7, yaw = Math.atan2(u[1], -u[0]); T.ink(C.pale, S, 0.1); M.stair(T, x + u[0] * run, z + u[1] * run, yaw, run, w, lo, y, { from: DEEP }); M.ink(C.wall, B, 0.06).block(x - u[0] * 0.8, DEEP, y - 0.01, z - u[1] * 0.8, 0.82, w, yaw); return [x + u[0] * run, z + u[1] * run]; }

/* a drum tower at the mouth, the stair round it, its top */
const drumStair = (d) => { const a0 = d.from, mouth = d.id === 'north' ? 90 : -90, sweep = 168, all = 332; return (deg) => { const t = d.turn > 0 ? ((deg - a0) % 360 + 360) % 360 : ((a0 - deg) % 360 + 360) % 360; void mouth; return t > all ? null : t < 10 ? ARM.top + 0.12 : t < sweep - 12 ? lerp(ARM.top + 0.12, DRUM.chain, (t - 10) / (sweep - 22)) : t < sweep + 12 ? DRUM.chain : t < all - 12 ? lerp(DRUM.chain, DRUM.top, (t - sweep - 12) / (all - sweep - 24)) : DRUM.top; }; };
function drum(M, T, D, d) {
  const N = 24, r = DRUM.r, R = r + DRUM.wide, { x, z } = d, zone = M.zone, yAt = drumStair(d), top = DRUM.top, m0 = d.id === 'north' ? 1 : -1;
  M.ink(C.wall, B, 0.05).round(x, DEEP, top, z, r, N, {}); M.ink(C.dark, B, 0.05).drum(x, DEEP, z, r + 1.3, r + 0.02, 9.6, N, false, 0.6); M.ink(C.pale, S, 0.05).drum(x, top + 0.01, z, r, r, 0.02, N);
  M.ink(C.coping, S, 0.05); for (const h of [top - 5.5, top - 0.5]) M.drum(x, h, z, r + 0.12, r + 0.12, 0.28, N, true, 0.8, true);
  /* the stair: solid below, and higher up a shelf on the tower's side */
  const step = 3.6, S_ = Math.round(360 / step); let prev = null;
  for (let k = 0; k < S_; k++) {
    const t = (k + 0.5) * step, deg = d.from + d.turn * t, y = yAt(deg); if (y === null) break;
    const a = (d.from + d.turn * k * step) * RAD, b = (d.from + d.turn * (k + 1) * step) * RAD, p = d.turn > 0 ? [a, b] : [b, a], lo = y < DRUM.chain - 1.6 ? DEEP : y - 1.05, q = (g, rr, h) => [x + Math.cos(g) * rr, h, z + Math.sin(g) * rr];
    T.ink(C.pale, S, 0.1).quad(q(p[1], r - 0.1, y), q(p[1], R, y), q(p[0], R, y), q(p[0], r - 0.1, y)); T.ink(C.wall, B, 0.06).quad(q(p[1], R, lo), q(p[0], R, lo), q(p[0], R, y), q(p[1], R, y), 0.75, 0.75, 1, 1);
    /* the riser toward the one before, and the shelf's underside */
    { const g = d.turn > 0 ? p[0] : p[1], h = lo; if (prev === null || y > prev + 0.01 || lo < prev - 1.1) { const A = q(g, r - 0.1, h), E = q(g, R, h), F = q(g, R, y), Q = q(g, r - 0.1, y); if (d.turn > 0) T.quad(A, E, F, Q, 0.7, 0.7, 0.9, 0.9); else T.quad(E, A, Q, F, 0.7, 0.7, 0.9, 0.9); } if (lo > DEEP) T.quad(q(p[0], r - 0.1, lo), q(p[0], R, lo), q(p[1], R, lo), q(p[1], r - 0.1, lo), 0.5, 0.5, 0.5, 0.5); }
    prev = y; if (zone) { const g = (a + b) / 2, rr = (r + R) / 2; zone.box(x + Math.cos(g) * rr, z + Math.sin(g) * rr, DRUM.wide / 2, R * Math.sin(step / 2 * RAD), -g, lo, y - 0.3); }
  }
  { const e = (d.from + d.turn * 332) * RAD, y = top, q = (rr, h) => [x + Math.cos(e) * rr, h, z + Math.sin(e) * rr], A = q(r - 0.1, y - 1.05), E = q(R, y - 1.05), F = q(R, y), Q = q(r - 0.1, y); T.quad(A, E, F, Q); T.quad(E, A, Q, F); }
  if (zone) { let y = 0; const f = zone.floor(x, z, R, R, 0, () => y); f.in = (lx, lz) => { const h = Math.hypot(lx, lz); if (h > R || h < r - 0.4) return false; const v = yAt(Math.atan2(lz, lx) / RAD); if (v === null) return false; y = v; return true; }; }
  /* the top: its teeth, left open where the stair comes up */
  const end = (d.from + d.turn * 324) * RAD, ring = (k) => [x + Math.cos(k / N * TAU) * (r - 0.3), z + Math.sin(k / N * TAU) * (r - 0.3)]; for (let k = 0; k < N; k++) { const g = (k + 0.5) / N * TAU, q = Math.abs(Math.atan2(Math.sin(g - end), Math.cos(g - end))); if (q < 0.3) continue; M.ink(C.wall, B, 0.05).parapet(ring(k), ring(k + 1), top, { pitch: 4 }); }
  /* where the chain goes in, its frame, and the ring it is made fast to */
  { const zf = z + m0 * r; M.ink(C.coping, S, 0.05); for (const s of [-1, 1]) M.box(x + s * 0.95, DRUM.chain + 1.35, zf, 0.22, 1.35, 0.25); M.box(x, DRUM.chain + 2.85, zf, 1.2, 0.2, 0.3); D.ink(C.black, 0, 0).box(x, DRUM.chain + 1.3, zf + m0 * 0.03, 0.75, 1.3, 0.02); }
  /* the shut door at the end of the arm, with its picture; windows, all but one dark */
  { const a = (d.from - d.turn * 13) * RAD, yaw = Math.PI / 2 - a, y = ARM.top; door(D, x + Math.cos(a) * r * 0.993, y + 0.15, z + Math.sin(a) * r * 0.993, yaw, 0.8, 2.4, C.door); if (d.id === 'north') { const g = (d.from - d.turn * 21) * RAD; sign(D, x + Math.cos(g) * r * 0.99, y + 3.4, z + Math.sin(g) * r * 0.99, -g, 'chain'); } }
  for (const [deg, h] of [[0, 12], [0, 17], [180, 16.5], [d.id === 'north' ? 200 : 160, 12.5]]) { const a = deg * RAD; D.ink(C.black, 0, 0).box(x + Math.cos(a) * r * 0.996, h, z + Math.sin(a) * r * 0.996, 0.05, 0.85, 0.13, -a); }
  /* a lantern house on the south one, lit by night; on the north one only its stone foot */
  M.ink(C.pale, B, 0.05).block(x, top - 0.1, top + 0.8, z, 1.7, 1.7, 0.4, { high: true });
  if (d.id === 'south') { D.ink(C.iron, 0); for (let k = 0; k < 4; k++) { const a = 0.4 + k * TAU / 4 + 0.785, p = [x + Math.cos(-a) * 1.5, z + Math.sin(-a) * 1.5]; D.bar([p[0], top + 0.8, p[1]], [p[0], top + 3, p[1]], 0.07); } D.ink(0xffc766, 5, 0).drum(x, top + 0.9, z, 0.6, 0.75, 1.5, 8); D.ink(C.tile, 0, 0.1).drum(x, top + 2.95, z, 1.9, 0.1, 1.5, 8, true, 0.7, true); if (zone) zone.circle(x, z, 0.8, top, top + 3); }
}
/* the chain between the towers: links as long as a man, sagging nearly to the water. A foot's breadth of it is walked */
export const chainY = (t) => DRUM.chain - (DRUM.chain - DRUM.low) * (1 - (2 * t - 1) ** 2);
function chain(D, zone) {
  const [a, b] = [[DRUMS[0].x, DRUMS[0].z + DRUM.r + DRUM.wide - 0.1], [DRUMS[1].x, DRUMS[1].z - DRUM.r - DRUM.wide + 0.1]], l = b[1] - a[1], n = 25, x = a[0], r = 0.13;
  for (let i = 0; i < n; i++) {
    const t0 = (i - 0.17) / n, t1 = (i + 1.17) / n, p = [x, chainY(Math.max(0, t0)), a[1] + l * t0], q = [x, chainY(Math.min(1, t1)), a[1] + l * t1], flat = i % 2 === 0, w = flat ? 0.42 : 0.3, o = flat ? [w, 0] : [0, w]; D.ink(i % 7 === 3 ? 0x5a3a26 : C.iron, 0, 0.12); const A = (v, s, dy = 0) => [v[0] + o[0] * s, v[1] - 0.14 + o[1] * s * (flat ? 0 : 1) + dy, v[2]];
    for (const s of [-1, 1]) D.bar(A(p, s), A(q, s), r); for (const v of [p, q]) D.bar(A(v, -1), A(v, 1), r);
  }
  for (const [z, s] of [[a[1], -1], [b[1], 1]]) for (const o of [0.3, 1.5]) { const z0 = z + s * o, z1 = z0 + s * 1.35, y = DRUM.chain + 0.12; for (const w of [-0.38, 0.38]) D.bar([x + w, y, z0], [x + w, y, z1], r); for (const q of [z0, z1]) D.bar([x - 0.38, y, q], [x + 0.38, y, q], r); }   /* the last of it, lying across the shelf to the tower */
  if (zone) { const f = zone.floor(x, (a[1] + b[1]) / 2, 0.52, l / 2, 0, (lx, lz) => chainY(Math.max(0, Math.min(1, lz / l + 0.5))) + 0.02); void f; }
}
/* a plain merchant hull with bare masts, for the quays that are not empty: piece 10 has the real ones. [x, z, yaw, size] */
const HULKS = [[505, 762.6, Math.PI / 2 + 0.03, 0.72], [523.6, 676, 0.24, 0.6]];
function hulk(D, [x, z, yaw, k], zone) {
  D.at(x, 0, z, yaw); const l = 12 * k, w = 3.4 * k, n = 10, hw = (t) => w * (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, 2.6)), 0.7) : 1 - 0.28 * t * t), top = (t) => k * (3.3 + 1.1 * t * t), dk = k * 2.6;
  for (let i = 0; i < n; i++) { const a = -1 + i / n * 2, b = a + 2 / n; for (const s of [-1, 1]) { const P = (t, f, h) => [s * hw(t) * f, h, t * l], f4 = (p, q, r, v) => (s > 0 ? D.quad(p, q, r, v) : D.quad(q, p, v, r)); D.ink(0x4a4138, WD, 0.12); f4(P(a, 0.6, -1.2), P(b, 0.6, -1.2), P(b, 0.97, 1.2 * k), P(a, 0.97, 1.2 * k)); D.ink(0x7b6b58, WD, 0.15); f4(P(a, 0.97, 1.2 * k), P(b, 0.97, 1.2 * k), P(b, 1, top(b)), P(a, 1, top(a))); f4(P(b, 0.95, dk), P(a, 0.95, dk), P(a, 0.95, top(a)), P(b, 0.95, top(b))); D.ink(C.wood, WD, 0.08); f4(P(a, 1.02, top(a)), P(b, 1.02, top(b)), P(b, 0.92, top(b)), P(a, 0.92, top(a))); } D.ink(0x8d7a5e, WD, 0.1).quad([-hw(b), dk, b * l], [hw(b), dk, b * l], [hw(a), dk, a * l], [-hw(a), dk, a * l]); }
  D.ink(0x6f604e, WD, 0.1).quad([-hw(1) * 0.6, -1.2, l], [hw(1) * 0.6, -1.2, l], [hw(1), top(1), l], [-hw(1), top(1), l]); D.quad([hw(1), dk, l], [-hw(1), dk, l], [-hw(1), top(1), l], [hw(1), top(1), l]);
  D.ink(C.grey, WD, 0.1); for (const [m, h] of [[-0.35, 14 * k + 3], [0.35, 12 * k + 3]]) { D.drum(0, 0, m * l, 0.24 * k + 0.05, 0.1, h, 6); D.bar([-3.6 * k, h * 0.62, m * l], [3.6 * k, h * 0.62, m * l], 0.09); D.ink(C.rope, 0); for (const s of [-1, 1]) D.bar([s * hw(m), top(m), m * l + 0.6], [0, h * 0.9, m * l], 0.02); D.ink(C.grey, WD, 0.1); } D.bar([0, top(-1), -l + 0.3], [0, top(-1) + 1.4, -l - 3.4 * k], 0.12); D.ink(C.wood, WD).box(0, dk + 0.2, 0, 0.8 * k, 0.2, 1.1 * k); D.at(0, 0, 0, 0);
  if (zone) { const c = Math.cos(yaw), s = Math.sin(yaw), R = []; for (let i = 0; i <= 8; i++) { const t = -0.98 + i * 1.98 / 8; R.push([hw(t), t * l]); } for (let i = 8; i >= 0; i--) { const t = -0.98 + i * 1.98 / 8; R.push([-hw(t), t * l]); } const W = R.map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]); zone.prism(W, -2, dk - 0.01); const f = floorOn2(zone, W, dk); void f;
    for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length], q = dirOf(a, b); if (q[2] < 0.05) continue; zone.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, q[2] / 2, 0.14, yawOf(a, b), dk - 0.4, top(0) + 0.1); zone.floor((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, q[2] / 2, 0.16, yawOf(a, b), top(0) + 0.1, true); } for (const m of [-0.35, 0.35]) zone.circle(x + m * l * s, z + m * l * c, 0.24 * k + 0.05, 0, 12 * k); }
}
const floorOn2 = (zone, P, y) => { const f = floorOn(zone, P); f.y = y; const x0 = f.x, z0 = f.z; f.in = (lx, lz) => { const x = x0 + lx, z = z0 + lz; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }; return f; };

/* the ship of Session 3698, lying still: two masts, her yards bare, every colour gone out of her. She is walked on */
let ship = null;
function layShip(g, zone, M, D) {
  if (ship) { ship.deck.lift(); ship = null; }
  const A = SHIP_AT; ship = buildShip('coast'); ship.deck.set(A.x, 0, A.z, A.yaw, 0, 0, true); ship.deck.lay(); ship.root.position.set(A.x, 0, A.z); ship.root.rotation.y = A.yaw; ship.root.updateMatrix(); ship.root.name = 'coast:portclare:ship';
  ship.sails.update(1 / 60, 0, 0, 0, 0, 0, -1); const n = YARDS.length * 6 * 5 * 6; ship.sails.g.setDrawRange(n, YARDS.length * 24);   /* the yards alone, of her canvas */
  const old = (m, k) => { const c = m.geometry.attributes.color, s = m.geometry.attributes.aSurf; for (let i = 0; i < c.count; i++) { let v = 0.3 * c.getX(i) + 0.55 * c.getY(i) + 0.15 * c.getZ(i); v = 0.05 + Math.min(0.42, v * 1.15) * k; c.setXYZ(i, v * 1.12, v * 1.0, v * 0.84); const q = Math.round(s.getX(i)); if (q === 5) { c.setXYZ(i, 0.012, 0.014, 0.015); s.setX(i, 0); } else if (q === 13) s.setX(i, WD); } };
  old(ship.hull, 1); old(ship.wheel, 1); old(ship.sails.mesh, 0.9); g.add(ship.root); ship.root.updateMatrixWorld(true);
  /* a gangway: up from the quay to her rail, and three steps down inside it to her deck */
  const x0 = 444.6, x1 = A.x - SHIP.beam / 2 + 0.35, z = A.z - 1.4, top = 3.28, w = 0.62; D.ink(C.grey, WD, 0.15);
  const N = 9; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; D.box(lerp(x0, x1, t), lerp(QUAY + 0.06, top, t) - 0.04, z, (x1 - x0) / N / 2 - 0.012, 0.045, w); } D.bar([x0, QUAY - 0.02, z - w + 0.08], [x1, top - 0.12, z - w + 0.08], 0.06); D.bar([x0, QUAY - 0.02, z + w - 0.08], [x1, top - 0.12, z + w - 0.08], 0.06);
  for (let i = 0; i < 3; i++) D.box(x1 + 0.28 + i * 0.5, lerp(top, SHIP.waist, (i + 0.5) / 3.4) - 0.05, z, 0.26, 0.05, w);
  zone.floor((x0 + x1) / 2, z, (x1 - x0) / 2, w, 0, (lx) => lerp(QUAY + 0.06, top, Math.max(0, Math.min(1, lx / (x1 - x0) + 0.5)))); zone.floor(x1 + 0.85, z, 0.86, w, 0, (lx) => lerp(top, SHIP.waist + 0.08, Math.max(0, Math.min(1, lx / 1.72 + 0.5))));
  /* what holds her */
  D.ink(C.rope, 0, 0.1); for (const [dz, q] of [[-12.6, -15.6], [12.9, 16]]) { const a = [A.x - 1.6, 4.1, A.z + dz], b = [445.9, QUAY + 0.55, A.z + q], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, (a[2] + b[2]) / 2]; D.bar(a, m, 0.035); D.bar(m, b, 0.035); }
  return ship;
}
export const theShip = () => ship;

export const LAMPS = [];                      /* the quays' own lamps: [x, y, z], lit ones */
export const STEPS = [], STEPS_TOP = [];      /* the foot of each flight into the water, and its head: [x, y, z] */
export function* buildHarbour(g, zone) {
  LAMPS.length = STEPS.length = STEPS_TOP.length = 0; const M = new Stone(3724, zone), D = new Stone(37241, zone), T = new Stone(37242, zone), F = new Stone(37243, zone), R = rng('coast:portclare:harbour');
  strip(M, EDGE, off(EDGE, 6), () => QUAY, false);
  /* the edge's own long stones, some of them sunk or gone */
  { const O = off(EDGE, 0.45); for (let i = 1; i < O.length; i++) { const [ux, uz, l] = dirOf(O[i - 1], O[i]), n = Math.floor(l / 2.1), yaw = yawOf(O[i - 1], O[i]); for (let k = 0; k < n; k++) { if (R() < 0.12) continue; const t = (k + 0.5) / n; M.ink(C.coping, S, 0.16).box(O[i - 1][0] + ux * l * t, QUAY + R.range(-0.06, 0.02), O[i - 1][1] + uz * l * t, l / n / 2 - 0.03, 0.09, 0.42, yaw + R.range(-0.012, 0.012)); } } }
  /* the piers */
  yield; for (const p of PIERS) { const [ux, uz] = dirOf(p.a, p.b), n = [-uz, ux], q = (v, s) => [v[0] + n[0] * s * p.half, v[1] + n[1] * s * p.half], a0 = [p.a[0] - ux * 0.5, p.a[1] - uz * 0.5]; strip(M, [q(a0, -1), q(p.b, -1)], [q(a0, 1), q(p.b, 1)], () => QUAY + 0.02); const V = (v, h) => [v[0], h, v[1]], e = q(p.b, -1), f = q(p.b, 1); M.ink(C.wall, B, 0.06).quad(V(f, DEEP), V(e, DEEP), V(e, QUAY), V(f, QUAY), 0.5, 0.5, 1, 1); M.quad(V(e, DEEP), V(f, DEEP), V(f, QUAY), V(e, QUAY), 0.5, 0.5, 1, 1); }
  /* the arms, their wall on the sea's side with the storms' gaps in it, and a round end under each bend */
  for (const [P, sg] of [[NORTH_ARM, 1], [SOUTH_ARM, -1]]) {
    yield;
    const [bx, bz] = dirOf(P[0], P[1]), Q = [[P[0][0] - bx * 8, P[0][1] - bz * 8], ...P], inn = off(Q, ARM.half * sg), out = off(Q, -ARM.half * sg); strip(M, inn, out, armY);   /* begun 8 m back, under the quay: or the pool's cut lies open between the two */
    const W = off(P, -(ARM.half - 0.55) * sg); for (let i = 1; i < W.length; i++) { const [ux, uz, l] = dirOf(W[i - 1], W[i]), yaw = yawOf(W[i - 1], W[i]), n = Math.round(l / 3.2); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = W[i - 1][0] + ux * l * t, z = W[i - 1][1] + uz * l * t; if (i === W.length - 1 && Math.hypot(x - 602, z - (sg > 0 ? 692 : 748)) < DRUM.r + 1.6) continue; if (i === 1 && k < 2) continue; const h = R() < 0.13 ? R.range(0.25, 0.6) : R.range(1.35, 1.5); M.ink(C.wall, B, 0.08).block(x, armY(i === 1 ? t * 0.5 : 1) - 0.4, ARM.top + h, z, l / n / 2 + 0.01, 0.5, yaw, { high: true, skip: 2 }); } }
    /* stone tipped along its foot, for the sea to spend itself on */
    const Z = off(P, -(ARM.half + 2.2) * sg); for (let i = 1; i < Z.length; i++) { const l = dirOf(Z[i - 1], Z[i])[2]; for (let k = 0; k < l / 2.3; k++) { const p = along(Z[i - 1], Z[i], (k + R()) / (l / 2.3)), s = R.range(0.8, 1.6), x = p[0] + R.range(-1.4, 1.4), z = p[1] + R.range(-1.4, 1.4); if (Math.hypot(x - 602, z - (sg > 0 ? 692 : 748)) < DRUM.r + 4.5) continue; M.ink(R() < 0.5 ? C.dark : C.wet, B, 0.15).block(x, -5, R.range(-0.4, 1.0), z, s, s * R.range(0.6, 0.9), R() * 3); } }
  }
  for (const d of DRUMS) { yield; drum(M, F, D, d); } chain(D, zone); yield;
  /* ways out of the water: four flights round the pool, one inside each arm */
  for (const [P, i, t] of [[EDGE, 0, 0.62], [EDGE, 1, 0.55], [EDGE, 2, 0.55], [EDGE, 3, 0.4], [off(NORTH_ARM, ARM.half), 0, 0.55], [off(SOUTH_ARM, -ARM.half), 0, 0.5]]) {
    const [ux, uz] = dirOf(P[i], P[i + 1]), at = along(P[i], P[i + 1], t), k = (530 - at[0]) * uz - (720 - at[1]) * ux > 0 ? 1 : -1, y = P === EDGE ? QUAY : ARM.top;   /* out over the water: to the side the pool's middle is on */
    STEPS.push(steps(M, T, at, [ux, uz], [uz * k, -ux * k], y)); STEPS_TOP.push([at[0] - ux * 0.8, y, at[1] - uz * 0.8]);
  }
  yield; layShip(g, zone, M, D); yield; for (const h of HULKS) { hulk(D, h, zone); yield; }

  /* ---- what lies about: posts to tie up to (many) and what is tied up (little) ---- */
  const ED = off(EDGE, 1.3); for (let i = 1; i < ED.length; i++) { const l = dirOf(ED[i - 1], ED[i])[2], n = Math.floor(l / 9); for (let k = 0; k < n; k++) { const [x, z] = along(ED[i - 1], ED[i], (k + 0.5) / n); if (Math.abs(x - 444.6) < 3 && Math.abs(z - 714.6) < 2) continue; D.ink(C.dark, 0, 0.15).drum(x, QUAY - 0.1, z, 0.24, 0.19, 0.62, 8).drum(x, QUAY + 0.5, z, 0.3, 0.26, 0.14, 8, true, 0.8, true); zone.circle(x, z, 0.24, QUAY - 1, QUAY + 0.62); } }
  const cask = (x, z, y = QUAY, k = 1) => { D.ink(C.wood, WD, 0.12).drum(x, y, z, 0.3 * k, 0.37 * k, 0.48 * k, 9, false).drum(x, y + 0.48 * k, z, 0.37 * k, 0.3 * k, 0.48 * k, 9); D.ink(C.iron, 0).drum(x, y + 0.2 * k, z, 0.36 * k, 0.37 * k, 0.05, 9, false).drum(x, y + 0.7 * k, z, 0.37 * k, 0.36 * k, 0.05, 9, false); zone.circle(x, z, 0.36 * k, y, y + 0.95 * k); zone.floor(x, z, 0.26 * k, 0.26 * k, 0, y + 0.96 * k); };
  const crate = (x, z, s, yaw, y = QUAY) => { D.ink(C.grey, WD, 0.18).block(x, y, y + s * 2, z, s, s, yaw); D.ink(C.wood, WD, 0.1); for (const h of [0.08, s * 2 - 0.08]) D.box(x, y + h, z, s + 0.03, 0.06, s + 0.03, yaw); };
  crate(440.6, 728.4, 0.62, 0.2); crate(440.2, 730.1, 0.5, 0.9); crate(440.5, 728.5, 0.42, 0.5, QUAY + 1.24); cask(441.8, 731.4); cask(442.6, 731.9); cask(441.9, 732.4, QUAY, 0.9); crate(470.5, 671.6, 0.6, 0.5); cask(468.6, 672.9); crate(461, 779, 0.7, 0.75); cask(459.3, 778.4); cask(462.4, 781.2);
  /* nets hung to dry on poles, and a crane that has not swung for a while */
  { const x = 510, z = 645.4, yaw = Math.atan2(-(EDGE[0][1] - EDGE[1][1]), EDGE[0][0] - EDGE[1][0]), c = Math.cos(yaw), s = Math.sin(yaw), P = (a, h) => [x + a * c, h, z - a * s]; for (let k = -2; k <= 2; k++) { const p = P(k * 2.2, 0); D.ink(C.grey, WD, 0.1).bar([p[0], QUAY - 0.1, p[2]], [p[0], QUAY + 2.2, p[2]], 0.06); zone.circle(p[0], p[2], 0.09, QUAY, QUAY + 2.2); } D.bar(P(-4.5, QUAY + 2.15), P(4.5, QUAY + 2.15), 0.04); D.ink(0x6d6a50, 6, 0.1); for (let k = -2; k < 2; k++) D.cloth(P(k * 2.2 + 0.1, QUAY + 2.1), P(k * 2.2 + 2.1, QUAY + 2.1), P(k * 2.2 + 1.9, QUAY + 0.7), P(k * 2.2 + 0.3, QUAY + 0.5), 0.2); }
  { const x = 452.6, z = 757; D.ink(C.pale, B, 0.05); M.ink(C.pale, B, 0.05).round(x, QUAY - 0.2, QUAY + 0.7, z, 1.3, 10); D.ink(C.grey, WD, 0.12).bar([x, QUAY + 0.6, z], [x, QUAY + 6.4, z], 0.17); D.bar([x, QUAY + 5.4, z], [x + 1, QUAY + 7.4, z - 5.4], 0.13); D.bar([x, QUAY + 2.2, z], [x + 0.6, QUAY + 6.4, z - 3.2], 0.09); D.bar([x, QUAY + 5.6, z], [x - 0.5, QUAY + 5, z + 2.2], 0.1); D.ink(C.rope, 0).bar([x + 1, QUAY + 7.3, z - 5.3], [x + 1, QUAY + 3.4, z - 5.3], 0.025); D.ink(C.iron, 0).box(x + 1, QUAY + 3.3, z - 5.3, 0.09, 0.16, 0.05); zone.circle(x, z, 0.2, QUAY, QUAY + 6); }
  /* the second crane, fallen across the quay it stood on; and the rings all along the water, that nothing is tied to */
  { const x = 534, z = 645, [ux, uz] = dirOf(EDGE[1], EDGE[0]), ox = uz, oz = -ux, y = QUAY, P = (a, o, h) => [x + ux * a + ox * o, y + h, z + uz * a + oz * o]; M.ink(C.pale, B, 0.05).round(x, y - 0.2, y + 0.55, z, 1.3, 10); D.ink(C.grey, WD, 0.12).bar(P(0, 0, 0.5), P(-0.25, 0.1, 1.5), 0.17).bar(P(-0.9, 0.2, 0.25), P(-6.4, 1.5, 0.2), 0.17).bar(P(-5.2, 1.4, 0.45), P(-10.6, -0.9, 0.18), 0.13).bar(P(-3.4, 1, 0.4), P(-6.9, 2.6, 0.12), 0.09); D.ink(C.rust, 0, 0.15).drum(P(-10.4, -0.8, 0)[0], y, P(-10.4, -0.8, 0)[2], 0.32, 0.3, 0.3, 9).bar(P(-10.2, -0.7, 0.06), P(-7.7, -1.9, 0.05), 0.03).bar(P(-7.7, -1.9, 0.05), P(-6.4, -0.5, 0.05), 0.03);
    for (const [a, o, l, w, dir] of [[-3.7, 0.85, 2.8, 0.2, Math.atan2(-(uz * -5.5 + oz * 1.3), ux * -5.5 + ox * 1.3)], [-7.9, 0.25, 2.9, 0.16, Math.atan2(-(uz * -5.4 - oz * 2.3), ux * -5.4 - ox * 2.3)]]) { const p = P(a, o, 0); zone.box(p[0], p[2], l, w, dir, y - 0.3, y + 0.38); zone.floor(p[0], p[2], l, w, dir, y + 0.4); } }
  for (let i = 1; i < EDGE.length; i++) { const [ux, uz, l] = dirOf(EDGE[i - 1], EDGE[i]), k = (530 - EDGE[i][0]) * uz - (720 - EDGE[i][1]) * ux > 0 ? 1 : -1, ox = uz * k * 0.07, oz = -ux * k * 0.07; for (let q = 3; q < l - 2; q += 4.5) { const [x, z] = along(EDGE[i - 1], EDGE[i], q / l), V = (a, h) => [x + ux * a + ox, h, z + uz * a + oz]; D.ink(C.rust, 0, 0.2).bar(V(-0.24, 1.2), V(0.24, 1.2), 0.035).bar(V(0.24, 1.2), V(0.17, 1.72), 0.035).bar(V(0.17, 1.72), V(-0.17, 1.72), 0.035).bar(V(-0.17, 1.72), V(-0.24, 1.2), 0.035); D.ink(0x5b3b28, 0, 0.1).quad(V(-0.09, 0.35), V(0.09, 0.35), V(0.13, 1.2), V(-0.13, 1.2)); } }
  /* lamps on posts; three in ten still lit */
  const LL = off(EDGE, 3.4), LP = [[0, 0.04, 0], [0, 0.5, 0], [0, 0.82, 1], [1, 0.35, 0], [1, 0.75, 1], [2, 0.2, 1], [2, 0.5, 1], [2, 0.85, 0], [3, 0.4, 0], [3, 0.85, 1]].map(([i, t, on]) => [...along(LL[i], LL[i + 1], t), on]); for (const [x, z, on] of LP) { D.ink(C.iron, 0, 0.1).drum(x, QUAY - 0.1, z, 0.12, 0.06, 3.2, 6).box(x, QUAY + 3.1, z, 0.2, 0.03, 0.2).box(x, QUAY + 3.62, z, 0.22, 0.05, 0.22); if (on) { D.ink(0xffc766, 5, 0); LAMPS.push([x, QUAY + 3.4, z]); } else D.ink(0x23282a, 0, 0); D.box(x, QUAY + 3.36, z, 0.14, 0.23, 0.14); zone.circle(x, z, 0.1, QUAY - 1, QUAY + 3.6); }
  yield; /* the small boats, and the one that sank where it was tied */
  const bo = (x, z, yaw, len, band, y = 0) => { D.at(x, y, z, yaw); boat(D, { len, band, bare: true }, R); D.at(0, 0, 0, 0); if (y > -0.2) { zone.box(x, z, len * 0.11, len * 0.4, yaw, -1.5, 0.55); zone.floor(x, z, len * 0.13, len * 0.42, yaw, 0.56); } }; bo(483, 664.6, 1.32, 6, C.blue); bo(456, 688.6, 2.52, 5.4, C.white); bo(478.4, 790.4, 0.92, 6.4, C.red); bo(451, 744, 0.05, 5, C.white);
  D.m.makeRotationFromEuler(new THREE.Euler(0.24, 0.7, 0.42)).setPosition(466.5, -0.6, 734); boat(D, { len: 9.5, band: 0x5b5a4c, bare: true }, R); D.at(0, 0, 0, 0); zone.box(466.5, 734, 1, 3.4, 0.7, -3, -0.35);
  /* grass in the joints of the stones, thickest where nobody ties up any more */
  { const G = new Stone(37244), P = off(EDGE, 3.6); const tuft = (x, y, z, s) => { G.ink([0x6b7b3c, 0x7f8a48, 0x55692f][Math.floor(R() * 3)], 6, 0.25); for (let i = 0; i < 5; i++) { const a = R() * 6.283, l = s * R.range(0.6, 1.2), dx = Math.cos(a), dz = Math.sin(a), w = 0.045, px = x + dx * 0.1, pz = z + dz * 0.1, t = [x + dx * l * 0.5, y + l, z + dz * l * 0.5]; const a0 = [px - dz * w, y, pz + dx * w], b0 = [px + dz * w, y, pz - dx * w]; G.tri(a0, b0, t, 0.6, 0.6, 1.1).tri(b0, a0, t, 0.6, 0.6, 1.1); } };
    for (let i = 1; i < P.length; i++) { const l = dirOf(P[i - 1], P[i])[2], busy = i === 2 ? 0.55 : i === 3 ? 0.4 : 1; for (let k = 0; k < l * 6 * busy; k++) { const [x, z] = along(P[i - 1], P[i], R()), j = R.range(-1, 1), q = Math.round(R.range(-3, 3) * 1.4) / 1.4; tuft(x + q + j * 0.05, QUAY, z + R.range(-3, 3), R.range(0.12, 0.42)); } } for (const A of [NORTH_ARM, SOUTH_ARM]) for (let i = 1; i < A.length; i++) for (let k = 0; k < 100; k++) { const [x, z] = along(A[i - 1], A[i], R()); if (Math.hypot(x - 602, Math.min(Math.abs(z - 692), Math.abs(z - 748))) < DRUM.r + 0.5) continue; tuft(x + R.range(-3, 3), ARM.top - 0.02, z + R.range(-3, 3), R.range(0.15, 0.5)); }
    const q = G.done('coast:portclare:tufts'), N = q.geometry.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); q.castShadow = false; g.add(q); }
  g.add(M.done('coast:portclare:harbour'), D.done('coast:portclare:harbour:things', true), T.done('coast:portclare:harbour:stair'), F.done('coast:portclare:drums'));
  void heightAt; void pane;
}
