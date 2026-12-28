/* global THREE */
/* The mages’ court (Session 3720): a round terrace on a bastion at the top of the hill, a ring of columns one can walk under
   and on, two domed houses in the ring, and the tower with the golden ring in the middle. A stair winds up the tower’s
   outside to the gallery; the head, where the ring stands, is reached by a leap and nothing else. The rings turn, very slowly,
   and by dusk they have a light of their own.
   THE DOORS TO ROOMS (piece 19, coast-rooms-church.js): `DOORS` below, each with its place and the way it faces, and the one off
   the gallery, `TOWER.door` */
import { G } from '../game/ctx.js';
import * as H from './coast-hill-plan.js';
import { SURF } from './kit.js';
import { C, look, lathe, dome } from './coast-gardens-kit.js';
import { bar } from './coast-hill-walls.js';
import { shelter } from './shelter.js';
import { lambert } from '../render/shared.js';
const { M, TOP, lerp, smooth } = H, TAU = Math.PI * 2, UP = 0.06, X = M.x, Z = M.z;
const at = (a, r, y) => [X + Math.cos(a) * r, y, Z + Math.sin(a) * r];
const TILE = 0xa9552f, GILT = 0xd9a441;
/* a plain sector of a ring: its middle angle, half its angle, two radii: solid or floor, turned so its x runs round */
const yawOf = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));
const plate = (zone, a, da, r0, r1, y, high) => { const r = (r0 + r1) / 2, p = at(a, r, 0); return zone.floor(p[0], p[2], r1 * Math.tan(da) + 0.03, (r1 - r0) / 2, yawOf(a), y, high); };
const block = (zone, a, da, r0, r1, y0, y1) => { const r = (r0 + r1) / 2, p = at(a, r, 0); return zone.box(p[0], p[2], r1 * Math.tan(da) + 0.03, (r1 - r0) / 2, yawOf(a), y0, y1); };
const ring = (K, r0, r1, y, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n); look(K, at(a, r0, y), at(b, r0, y), at(b, r1, y), at(a, r1, y), 0, 1, 0); } };
const skirt = (K, r, y0, y1, a0, a1, n, out = 1, r1 = r, ka = 0.85) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), c = (a + b) / 2; look(K, at(a, r, y0), at(b, r, y0), at(b, r1, y1), at(a, r1, y1), Math.cos(c) * out, 0, Math.sin(c) * out, ka, 1); } };

/* the two houses in the ring: which way round each stands */
const HOUSES = [{ a: -Math.PI / 2, r: 7.6, name: 'hall' }, { a: Math.PI, r: 7.6, name: 'library' }], RC = 33;
export const DOORS = [...HOUSES.map((h) => ({ id: h.name, x: X + Math.cos(h.a) * (RC - h.r), z: Z + Math.sin(h.a) * (RC - h.r), y: TOP, to: [-Math.cos(h.a), -Math.sin(h.a)] })), { id: 'tower', x: X + 8.2, z: Z, y: TOP, to: [1, 0] }];
const R = { shaft: 8.2, in: 8.3, out: 10.5, gal: 12.2, head: 7 };
/* the winding stair, which ends at the south: looking over the city */
const ST = { y0: TOP + UP, y1: TOP + 38, end: Math.PI / 2, slope: 0.53 }; ST.turn = (ST.y1 - ST.y0) / (ST.slope * 9.4); ST.start = ST.end - ST.turn;
/* the tower's windows: [the angle, the middle's height over the court], where the stair does not cross them; and the door off the
   gallery into the room at the top (piece 19, coast-mages-tower.js) */
const crossed = (a, h) => { let q = a - ST.start; while (q > 0) q -= TAU; q += TAU; for (; q <= ST.turn; q += TAU) if (Math.abs(q * 9.4 * ST.slope - h) < 3.4 || Math.abs(q * 9.4 * ST.slope - h + 0.5) < 3.2) return true; return false; };
export const TOWER = { x: X, z: Z, y: TOP + UP, gallery: ST.y1 + 0.02, wins: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [7, 19, 29.4].map((h) => [(i + 0.5) / 8 * TAU, h])).filter(([a, h]) => !crossed(a, h)), door: 5 / 16 * TAU };
export const GALLERY = { y: ST.y1, at: at(ST.end + 0.35, 10.4, ST.y1) }, HEAD = { y: TOP + 42.6 }, RING = { y: TOP + 53.4, r: 9.2 };

function bastion(m) {
  const { s, zone } = m, N = 72; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, c = (a + b) / 2, f = H.footOf(c); if (f > TOP - 0.4) continue; const y0 = f - 1.6;
    s.ink(C.stone, SURF.slab, 0.05); skirt(s, 45, y0, TOP - 0.5, a, b, 1, 1, M.r, 0.7); block(zone, c, TAU / N / 2, 42.6, 44.6, y0, TOP - 0.1);
    /* tall blind arches in it, and a buttress between each two */
    if (i % 3 === 0) { const p = at(a, 45, 0), h = TOP - 1.4 - f; s.ink(C.light, SURF.plain, 0.05).box(p[0], f + h / 2, p[2], 0.6, h / 2 + 0.6, 0.9, yawOf(a), 0.75); zone.box(p[0], p[2], 0.62, 0.9, yawOf(a), y0, TOP - 1.4); }
    else if (TOP - f > 7) { const o = 45.02 - (TOP - 3.6 - f) / (TOP - f) * 0.4; s.ink(C.dark, SURF.slab, 0.05); const m0 = i % 3 === 1 ? a + 0.02 : a, m1 = i % 3 === 2 ? b - 0.02 : b, hi = (t) => TOP - 2.3 - 1.5 * Math.pow(Math.abs(t), 2.2), t0 = i % 3 === 1 ? -1 : 0, t1 = i % 3 === 1 ? 0 : 1; for (let k = 0; k < 4; k++) { const u = lerp(m0, m1, k / 4), v = lerp(m0, m1, (k + 1) / 4), yu = hi(lerp(t0, t1, k / 4)), yv = hi(lerp(t0, t1, (k + 1) / 4)); look(s, at(u, 45.1, f + 0.6), at(v, 45.1, f + 0.6), at(v, o + 0.12, yv), at(u, o + 0.12, yu), Math.cos(c), 0, Math.sin(c), 0.6, 0.72); } }
    s.ink(C.light, SURF.plain, 0.04); skirt(s, 44.5, TOP - 0.55, TOP - 0.1, a, b, 1); ring(s, 43.4, 44.5, TOP + UP - 0.01, a, b, 1);
    /* the rail round its edge */
    const p = at(a, 43.9, TOP + UP), q = at(b, 43.9, TOP + UP); m.d.ink(C.light, SURF.plain, 0.04); bar(m.d, p, q, 0.36, 0, 0.14); bar(m.d, p, q, 0.38, 0.69, 0.82); for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8; lathe(m.d, lerp(p[0], q[0], t), TOP + UP + 0.13, lerp(p[2], q[2], t), [[0.075, 0], [0.05, 0.08], [0.105, 0.24], [0.05, 0.46], [0.08, 0.57]], 5); }
    m.f.ink(C.dark, SURF.plain, 0.03); bar(m.f, p, q, 0.2, 0, 0.7); m.f.ink(C.light, SURF.plain, 0.03); bar(m.f, p, q, 0.38, 0.68, 0.82);
    zone.wall(p[0], p[2], q[0], q[2], 0.4, TOP - 0.4, TOP + 0.88); plate(zone, c, TAU / N / 2, 43.7, 44.1, TOP + 0.89); if (i % 3 === 0) { s.ink(C.light, SURF.plain, 0.04).box(p[0], TOP + 0.5, p[2], 0.28, 0.48, 0.28, yawOf(a)); if (i % 6 === 0) m.urn(p[0], TOP + 0.98, p[2]); } }
  /* what covers the ground that leans behind its face, all the way round */
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU; if (H.footOf(a - 0.13) > TOP - 0.3 && H.footOf(a + 0.13) > TOP - 0.3) continue; plate(zone, a, TAU / 48, 36.5, 44.2, TOP + UP); const p = at(a, 41.8, 0); zone.pit(p[0], p[2], 44 * Math.tan(TAU / 48), 1.9, yawOf(a), TOP).top = TOP + 3; }
}
function floor(m) {
  /* rings of pale and dark stone, and eight dark rays between them */
  const rings = [[10.6, 13, C.light], [13, 13.7, C.dark], [13.7, 26.4, C.flag], [26.4, 27.2, C.dark], [27.2, 38.4, C.light], [38.4, 39, C.dark], [39, 43.4, C.flag]];
  for (const [a, b, hex] of rings) { m.p.ink(hex, SURF.slab, 0.04); ring(m.p, a, b, TOP + UP, 0, TAU, 72); } m.p.ink(C.flag, SURF.slab, 0.04); ring(m.p, 7.9, 10.7, TOP + UP - 0.015, 0, TAU, 72);
  m.p.ink(0x8f4a30, SURF.plain, 0.05); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + TAU / 32, w = i % 2 ? 0.022 : 0.045, e = i % 2 ? 20 : 26.2; look(m.p, at(a - w, 14.2, TOP + UP + 0.012), at(a + w, 14.2, TOP + UP + 0.012), at(a, e, TOP + UP + 0.012), at(a, e, TOP + UP + 0.012), 0, 1, 0); m.p.tri(at(a - w, 14.2, TOP + UP + 0.013), at(a, e, TOP + UP + 0.013), at(a + w, 14.2, TOP + UP + 0.013)); }
}
function columns(m) {
  const { s, zone } = m, N = 32, y0 = TOP + UP, E = TOP + 7.6, T = TOP + 9.1, half = Math.asin(8.6 / RC), skip = (a) => HOUSES.some((h) => Math.abs(Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a))) < half);
  for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, da = TAU / N / 2, b0 = a - da, b1 = a + da; if (!skip(a)) for (const r of [30.6, 35.4]) { const p = at(a, r, 0); lathe(s.ink(C.light, SURF.plain, 0.04), p[0], y0, p[2], [[0.74, 0], [0.74, 0.3], [0.56, 0.46], [0.54, 2.6], [0.45, 6.6], [0.5, 6.72], [0.47, 6.8], [0.66, 7.12]], 10, 0.8); s.box(p[0], y0 + 7.32, p[2], 0.74, 0.22, 0.74, yawOf(a)).box(p[0], y0 + 0.14, p[2], 0.8, 0.15, 0.8, yawOf(a), 0.8, 2); zone.circle(p[0], p[2], 0.58, y0 - 0.3, E); }
    /* what the columns carry: a deep band inside and out, a coffered under side, and a terrace on top with a low edge */
    s.ink(C.light, SURF.plain, 0.05); skirt(s, 29.7, E, T, b0, b1, 2, -1); skirt(s, 36.3, E, T, b0, b1, 2, 1); s.ink(C.light, SURF.carved, 0.03); skirt(s, 36.33, E + 0.35, E + 1.05, b0, b1, 2, 1); skirt(s, 29.67, E + 0.35, E + 1.05, b0, b1, 2, -1);
    s.ink(C.stone, SURF.plain, 0.04); for (const q of [[29.7, 36.3]]) for (let k = 0; k < 2; k++) { const u = lerp(b0, b1, k / 2), v = lerp(b0, b1, (k + 1) / 2); look(s, at(u, q[0], E), at(v, q[0], E), at(v, q[1], E), at(u, q[1], E), 0, -1, 0, 0.6, 0.6); }
    s.ink(TILE, SURF.plain, 0.1); ring(s, 31, 35, T + 0.02, b0, b1, 2); s.ink(C.light, SURF.plain, 0.04); for (const [r0, r1] of [[29.4, 31], [35, 36.6]]) { ring(s, r0, r1, T + 0.3, b0, b1, 2); for (let k = 0; k < 2; k++) { const u = lerp(b0, b1, k / 2), v = lerp(b0, b1, (k + 1) / 2); look(s, at(u, r0, T - 0.05), at(v, r0, T - 0.05), at(v, r1, T - 0.05), at(u, r1, T - 0.05), 0, -1, 0, 0.6, 0.6); } skirt(s, r0, T - 0.05, T + 0.3, b0, b1, 2, -1); skirt(s, r1, T - 0.05, T + 0.3, b0, b1, 2, 1); }
    block(zone, a, da, 29.7, 36.3, E, T - 0.05); plate(zone, a, da, 29.4, 36.6, T + 0.02); plate(zone, a, da, 29.4, 31, T + 0.3); plate(zone, a, da, 35, 36.6, T + 0.3);
    if (i % 4 === 0) { const p = at(b0, 28.6, 0); m.lantern(p[0], y0, p[2]); } if (i % 4 === 2 && !skip(a)) { const p = at(a, 33, 0), c = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)); m.bench(p[0], y0, p[2], c ? 1 : 0, c ? 0 : 1); } }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, p = at(a, 33, 0); shelter({ id: 'coast:hill:ring:' + i, zone: 'coast', kind: 'stone', x: p[0], z: p[2], yaw: yawOf(a), hx: 12.6, hz: 3.2, top: E, floor: TOP - 0.5, open: true }); }
}
/* a round house: a drum with tall windows, a dome of red tile and a lantern on it; its door looks into the court */
function rotunda(m, h) {
  const { s, zone } = m, [x, , z] = at(h.a, RC, 0), r = h.r, y0 = TOP + UP, y1 = TOP + 11, face = h.a + Math.PI;
  lathe(s.ink(C.stone, SURF.slab, 0.04), x, y0 - 0.2, z, [[r + 0.35, 0], [r + 0.35, 1], [r, 1.05], [r, 10.2]], 32, 0.8); lathe(s.ink(C.light, SURF.plain, 0.04), x, y1 - 1, z, [[r, 0], [r + 0.3, 0.1], [r + 0.3, 0.6], [r + 0.75, 0.95], [r + 0.75, 1.2], [r - 0.1, 1.25]], 32);
  lathe(s.ink(TILE, SURF.plain, 0.1), x, y1, z, dome(r - 0.05, 6, 0.2, 8).slice(0, 8), 32, 0.8); lathe(s.ink(C.light, SURF.plain, 0.04), x, y1 + 5.9, z, [[1.9, 0], [1.9, 0.4], [1.3, 0.5], [1.3, 2.3], [1.7, 2.5], [1.7, 2.7]], 12); lathe(s.ink(GILT, SURF.plain, 0.03), x, y1 + 8.6, z, [...dome(1.5, 1.3, 0, 4), [0.12, 1.3], [0.05, 2.5], [0, 2.6]], 10);
  for (let i = 0; i < 12; i++) { const a = face + (i + 0.5) / 12 * TAU, p = [x + Math.cos(a) * r, z + Math.sin(a) * r]; s.ink(C.light, SURF.plain, 0.04).box(p[0], y0 + 5, p[1], 0.32, 5.1, 0.2, yawOf(a)); if (i === 0) continue; const w = face + i / 12 * TAU, q = (o) => [x + Math.cos(w) * o, z + Math.sin(w) * o], u = q(r + 0.02), v = q(r + 0.04); s.ink(C.light, SURF.plain, 0.03).box(u[0], y0 + 5.2, u[1], 0.95, 2.7, 0.12, yawOf(w)); s.ink(0x2b3440, SURF.window, 0.02).box(v[0], y0 + 5.2, v[1], 0.68, 2.4, 0.14, yawOf(w)); }
  const d = (o) => [x + Math.cos(face) * o, z + Math.sin(face) * o], q = d(r + 0.1), y = yawOf(face), p = d(r + 0.18); s.ink(C.light, SURF.plain, 0.04).box(q[0], y0 + 2.3, q[1], 1.75, 2.45, 0.3, y).box(q[0], y0 + 4.95, q[1], 2.1, 0.2, 0.5, y); s.ink(0x4a5f6b, SURF.wood, 0.05).box(p[0], y0 + 1.9, p[1], 1.15, 1.95, 0.28, y); s.ink(GILT, SURF.plain, 0.02).box(...[d(r + 0.48)].flatMap((e) => [e[0], y0 + 1.9, e[1]]), 0.05, 0.22, 0.03, y);
  const st = d(r + 1.1); s.ink(C.light, SURF.plain, 0.04).box(st[0], y0 + 0.1, st[1], 2.3, 0.12, 0.8, y); zone.floor(st[0], st[1], 2.3, 0.8, y, y0 + 0.22); zone.box(q[0], q[1], 1.75, 0.45, y, TOP - 1, y0 + 5.1);
  zone.circle(x, z, r + 0.1, TOP - 14, y1 + 0.2); for (let i = 0; i < 8; i++) { const f = zone.floor(x, z, r * 0.924 + 0.5, (r + 0.5) * 0.383, i * Math.PI / 8, (lx, lz) => { const k = Math.min(1, Math.hypot(lx, lz) / (r - 0.05)); return y1 + 0.2 + Math.sqrt(1 - k * k) * 6; }); f.high = false; } zone.circle(x, z, 1.6, y1 + 4, y1 + 9.8);
}
function tower(m) {
  const { s, zone } = m, y0 = TOP + UP, g = ST.y1;
  lathe(s.ink(C.stone, SURF.slab, 0.04), X, y0 - 0.2, Z, [[R.shaft, 0], [R.shaft, g - y0 + 0.2]], 40, 0.82); zone.circle(X, Z, R.shaft, TOP - 2, g - 0.1);
  s.ink(C.light, SURF.plain, 0.04); for (const y of [TOP + 13.5, TOP + 26]) skirt(s, R.shaft + 0.1, y, y + 0.7, 0, TAU, 40); s.ink(C.light, SURF.carved, 0.03); skirt(s, R.shaft + 0.08, TOP + 32.4, TOP + 34.6, 0, TAU, 40);
  /* windows, where the stair does not cross them */
  for (const [a, h] of TOWER.wins) { const p = at(a, R.shaft, 0), v = at(a, R.shaft + 0.06, 0); s.ink(C.light, SURF.plain, 0.03).box(p[0], TOP + h, p[2], 0.75, 1.9, 0.16, yawOf(a)); s.ink(0x2b3440, SURF.window, 0.02).box(v[0], TOP + h, v[2], 0.48, 1.6, 0.16, yawOf(a)); }
  { const p = at(0, R.shaft, 0), v = at(0, R.shaft + 0.1, 0); s.ink(C.light, SURF.plain, 0.03).box(p[0], TOP + 2, p[2], 1.5, 2.1, 0.25, yawOf(0)); s.ink(0x4a5f6b, SURF.wood, 0.05).box(v[0], TOP + 1.7, v[2], 1.0, 1.7, 0.24, yawOf(0)); zone.box(p[0], p[2], 0.25, 1.5, 0, TOP - 1, TOP + 4.1); }
  /* the stair round it: a tread every 17 cm, a cheek outside, and brackets under */
  const n = Math.round((g - y0) / 0.17), da = ST.turn / n, dy = (g - y0) / n; for (let i = 0; i < n; i++) { const a = ST.start + i * da, b = a + da, y = y0 + (i + 1) * dy, lo = y - 0.75; const T = m.t.ink(C.flag, SURF.plain, 0.08); look(T, at(a, R.in - 0.15, y), at(b, R.in - 0.15, y), at(b, R.out, y), at(a, R.out, y), 0, 1, 0); look(T, at(a, R.in - 0.15, y - dy), at(a, R.out, y - dy), at(a, R.out, y), at(a, R.in - 0.15, y), Math.sin(a), 0, -Math.cos(a), 0.72, 0.9);
    s.ink(C.light, SURF.plain, 0.02); look(s, at(a, R.in - 0.15, lo - dy), at(b, R.in - 0.15, lo), at(b, R.out + 0.2, lo), at(a, R.out + 0.2, lo - dy), 0, -1, 0, 0.6, 0.6); }
  const K = Math.ceil(ST.turn / 0.105), db = ST.turn / K; for (let i = 0; i < K; i++) { const a = ST.start + i * db, b = a + db, c = (a + b) / 2, ya = lerp(y0, g, i / K), yb = lerp(y0, g, (i + 1) / K), ym = (ya + yb) / 2, P = (q, r, y) => at(q, r, y), end = i > K - 3;
    zone.floor(...[at(c, 9.35, 0)].flatMap((p) => [p[0], p[2]]), 10.5 * Math.tan(db / 2) + 0.03, 1.15, yawOf(c), (lx) => lerp(ya, yb, H.sat(0.5 + lx / (2 * 9.4 * Math.tan(db / 2)))) + dy / 2); block(zone, c, db / 2, R.in - 0.1, R.out + 0.2, ya - 0.75, ya - 0.3);
    if (end) continue; s.ink(C.light, SURF.plain, 0.04); for (const [r, o] of [[R.out, -1], [R.out + 0.26, 1]]) look(s, P(a, r, ya - 0.85), P(b, r, yb - 0.85), P(b, r, yb + 0.95), P(a, r, ya + 0.95), Math.cos(c) * o, 0, Math.sin(c) * o, 0.85, 1); look(s, P(a, R.out - 0.05, ya + 0.95), P(b, R.out - 0.05, yb + 0.95), P(b, R.out + 0.31, yb + 0.95), P(a, R.out + 0.31, ya + 0.95), 0, 1, 0);
    block(zone, c, db / 2, R.out, R.out + 0.26, ya - 0.8, ym + 0.95); plate(zone, c, db / 2, R.out, R.out + 0.26, ym + 0.96); if (i % 5 === 2 && ya > TOP + 3) { const p = at(c, 9.2, 0); s.ink(C.stone, SURF.plain, 0.04).box(p[0], ya - 1.25, p[2], 0.22, 0.5, 1, yawOf(c), 0.7); } }
  /* the gallery, open where the stair comes up through it */
  const hole0 = ST.end - 0.58, N = 40; for (let i = 0; i < N; i++) { const a = ST.end + i / N * TAU, b = a + TAU / N, c = (a + b) / 2, over = b > hole0 + TAU + 0.01, r0 = over ? R.out + 0.26 : R.head - 0.8; s.ink(C.flag, SURF.slab, 0.04); ring(s, r0, R.gal, g + 0.02, a, b, 1); s.ink(C.stone, SURF.plain, 0.04); look(s, at(a, r0, g - 0.4), at(b, r0, g - 0.4), at(b, R.gal, g - 0.4), at(a, R.gal, g - 0.4), 0, -1, 0, 0.6, 0.6); skirt(s, r0, g - 0.4, g + 0.02, a, b, 1, -1); s.ink(C.light, SURF.plain, 0.04); skirt(s, R.gal, g - 0.5, g + 0.1, a, b, 1);
    plate(zone, c, TAU / N / 2, r0, R.gal, g + 0.02); block(zone, c, TAU / N / 2, r0 + 0.02, R.gal, g - 0.45, g - 0.35); const p = at(a, R.gal - 0.25, g + 0.02), q = at(b, R.gal - 0.25, g + 0.02); bar(s, p, q, 0.26, 0, 0.9); zone.wall(p[0], p[2], q[0], q[2], 0.32, g - 0.3, g + 0.92); plate(zone, c, TAU / N / 2, R.gal - 0.42, R.gal - 0.08, g + 0.93);
    if (over) { const u = at(a, R.out + 0.4, g + 0.02), v = at(b, R.out + 0.4, g + 0.02); bar(s, u, v, 0.2, 0, 0.9); zone.wall(u[0], u[2], v[0], v[2], 0.24, g - 0.3, g + 0.92); } if (i % 2 === 0 && !over) { const w = at(a, 10.2, 0); s.ink(C.stone, SURF.plain, 0.04).box(w[0], g - 0.95, w[2], 0.2, 0.55, 1.9, yawOf(a), 0.6); } }
  /* the lantern over it, and the head the ring stands on */
  lathe(s.ink(C.light, SURF.plain, 0.04), X, g, Z, [[R.head - 0.6, 0], [R.head - 0.6, 3.4], [R.head + 0.2, 3.9], [R.head + 0.5, 4.4], [R.head + 0.5, 4.6], [0, 4.61]], 32, 0.85); zone.circle(X, Z, R.head - 0.5, g - 1, HEAD.y - 0.7); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const p = at(a, R.head - 0.56, 0); s.ink(0x2b3440, SURF.window, 0.02).box(p[0], g + 1.8, p[2], 0.8, 1.35, 0.1, yawOf(a)); zone.floor(X, Z, R.head + 0.4, (R.head + 0.4) * 0.4, i * Math.PI / 8, HEAD.y + 0.01); } zone.circle(X, Z, R.head + 0.4, HEAD.y - 0.7, HEAD.y - 0.05);
  { const a = TOWER.door, p = at(a, R.head - 0.58, 0), v = at(a, R.head - 0.5, 0); s.ink(C.light, SURF.plain, 0.03).box(p[0], g + 1.42, p[2], 0.86, 1.42, 0.16, yawOf(a)); s.ink(0x4a5f6b, SURF.wood, 0.05).box(v[0], g + 1.28, v[2], 0.64, 1.26, 0.14, yawOf(a)); s.ink(GILT, SURF.plain, 0.02).box(...[at(a, R.head - 0.34, 0)].flatMap((e) => [e[0], g + 1.2, e[2]]), 0.05, 0.14, 0.03, yawOf(a)); }
  s.ink(TILE, SURF.plain, 0.1); ring(s, 0, R.head - 0.5, HEAD.y + 0.02, 0, TAU, 24); lathe(s.ink(GILT, SURF.plain, 0.03), X, HEAD.y, Z, [[2.2, 0], [2.2, 0.3], [1.2, 0.7], [0.7, 1.6]], 12); zone.circle(X, Z, 1.4, HEAD.y - 0.5, HEAD.y + 1.6);
}

/* ---------------- the rings ---------------- */
let glow = null; const U = { uRing: { value: 0 } }; let W = null; const AT = new THREE.Vector3(), FACE = -0.65;   /* the great ring is turned between the cliff road and the Court, to be seen from both */
const gold = () => glow || (glow = lambert({ color: 0xd8a03a }, { key: 'coast-hill-ring', uniforms: U, vpars: 'varying vec3 vRN;', vnormal: 'vRN = normalize(mat3(modelMatrix) * normal);', fpars: 'uniform float uRing; varying vec3 vRN;',
  flight: /* glsl */`{ vec3 v = normalize(cameraPosition - vWPos), n = normalize(vRN); float e = pow(max(1.0 - abs(dot(v, n)), 0.0), 2.0); outgoingLight += diffuseColor.rgb * uSkyColor * (0.25 + 0.9 * e); outgoingLight += vec3(1.0, 0.56, 0.09) * smoothstep(120.0, 620.0, distance(cameraPosition, vWPos)) * (1.0 - min(uRing, 1.0)) * smoothstep(-0.02, 0.12, uSunDir.y) * (1.0 + 0.3 * sin(uTime * 0.9)); outgoingLight += vec3(1.0, 0.62, 0.2) * uRing * (0.75 + 0.25 * sin(uTime * 0.7 + vWPos.y * 0.5)); }` }));
function rings(root) {
  const g = new THREE.Group(); g.name = 'coast:hill:rings'; g.position.set(X, RING.y, Z); const made = [[RING.r, 0.72, 72, FACE], [RING.r - 1.9, 0.38, 60, 1.15], [RING.r - 3.3, 0.32, 52, 2.2]].map(([r, t, n, a], i) => { const q = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, n), gold()); q.name = 'coast:hill:ring'; q.castShadow = true; q.rotation.set(i ? 0.32 * (i === 1 ? 1 : -1) : 0, a, 0, 'YXZ'); g.add(q); return q; });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 12), gold()); o.name = 'coast:hill:ring'; g.add(o); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.5, RING.y - RING.r - HEAD.y - 1.1, 8), gold()); p.name = 'coast:hill:ring'; p.position.y = -RING.r - 0.2 - (RING.y - RING.r - HEAD.y - 1.1) / 2 + 0.3; g.add(p); const far = new THREE.Mesh(new THREE.TorusGeometry(RING.r, 1.35, 6, 40), gold()); far.name = 'coast:hill:ring'; far.rotation.y = FACE; far.visible = false; g.add(far); made.push(far); root.add(g); return made;   /* the last is the great ring for one far off: a stouter one, or it is a hair’s breadth on the screen */
}
export function* buildCourt(m, root) { bastion(m); yield; floor(m); columns(m); for (const h of HOUSES) { yield; rotunda(m, h); } yield; tower(m); W = rings(root);
  return { chests: [{ id: 'coast:hill:ring', x: X + 3.9, z: Z + 2.2, y: HEAD.y + 0.02, yaw: Math.PI / 2, reach: 3 }], lit: [[X, HEAD.y + 6, Z, 1, 0.66, 0.26, 46]] }; }
export function turnRings(dt, hour) { if (!W) return; const n = Math.max(smooth(16.9, 18.4, hour), 1 - smooth(6.1, 7.2, hour)); U.uRing.value = n * 1.5; W[3].visible = G.camera.position.distanceTo(W[0].getWorldPosition(AT)) > 380; W[0].visible = W[1].visible = W[2].visible = !W[3].visible; const t = G.t; W[1].rotation.y = 1.15 + t * 0.05; W[2].rotation.y = 2.2 - t * 0.034; }
