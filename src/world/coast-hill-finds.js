/* global THREE */
/* Three things to come upon on the mages’ hill (Session 3720): a garden whose gate stands open on a pool with a bronze heron, on
   the ride’s lower leg; a wall fountain with a cup on a chain, in the elbow of its west turn; and at the end of the top street
   a round look-out over the sea with a sundial. The dial tells the game’s own hour: its stones lie where the shadow of the
   post’s ball falls at each, worked out from the way the sun goes (`Sky.update`, render/sky.js) */
import * as H from './coast-hill-plan.js';
import { SURF } from './kit.js';
import { C, look, lathe } from './coast-gardens-kit.js';
import { WaterWork } from './coast-gardens-water.js';
import { parapet, post } from './coast-hill-walls.js';
const TAU = Math.PI * 2, BRONZE = 0x5f6a4a;
/* the garden’s middle, its yaw (its +z looks at the lane) and its floor */
const GI = 36, GO = 11.6, GW = 6.4, GD = 6.6, q0 = H.RIDE[GI];
export const GARDEN = { i: [GI - 3, GI + 3], x: q0.x - q0.tz * GO, z: q0.z + q0.tx * GO, yaw: Math.atan2(q0.tz, -q0.tx), y: Math.max(H.RIDE[GI - 3].y, H.RIDE[GI + 3].y) + 0.12 };
export const FOUNT = H.FOUNT, DIAL = { x: 489, z: -636, r: 5.2, y: H.TOP + 0.06, h: 1.9, post: -634.9 };
/* true where these stand, so that nothing is planted there */
export const kept = (x, z) => Math.hypot(x - GARDEN.x, z - GARDEN.z) < 9.6 || Math.hypot(x - FOUNT.x, z - FOUNT.z) < 5.5 || Math.hypot(x - DIAL.x, z - DIAL.z) < 9;

/* a round limb along [x, y, z, r] points, smooth to the light: `p` turns each into the world */
function tube(M, pts, p, n = 8) {
  const c = M.col, V = (a) => new THREE.Vector3(...a), P = pts.map((q) => V(q)), rings = P.map((o, i) => { const d = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), u = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), w = d.clone().cross(u); return Array.from({ length: n + 1 }, (_, k) => { const a = k / n * TAU, e = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); return [o.clone().addScaledVector(e, pts[i][3]), e]; }); });
  const put = ([o, e]) => { const a = p(o.x, o.y, o.z, 1), b = p(e.x, e.y, e.z, 0); M.corner(a[0], a[1], a[2], b[0], b[1], b[2], c.r, c.g, c.b, M.surf, 0); };
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) for (const v of [rings[i - 1][k], rings[i][k + 1], rings[i][k], rings[i - 1][k], rings[i - 1][k + 1], rings[i][k + 1]]) put(v);
}

function garden(m, W, out) {
  const { x, z, y, yaw } = GARDEN, c = Math.cos(yaw), k = Math.sin(yaw), at = (a, b) => [x + a * c + b * k, z - a * k + b * c], S = m.s, D = m.d;
  const box = (M, a, b, y0, y1, ha, hb, solid) => { const p = at(a, b); M.box(p[0], (y0 + y1) / 2, p[1], ha, (y1 - y0) / 2, hb, yaw, 0.85, 2); if (solid) { m.zone.box(p[0], p[1], ha, hb, yaw, y0, y1); m.zone.floor(p[0], p[1], ha, hb, yaw, y1); } };
  /* its floor, and a step at the gate */
  S.ink(C.stone, SURF.slab, 0.05); box(S, 0, 0, y - 1.3, y - 0.02, GW, GD); m.zone.box(x, z, GW, GD, yaw, y - 1.6, y - 0.05); m.zone.floor(x, z, GW, GD, yaw, y);
  { const P = [[-GW, -GD], [GW, -GD], [GW, GD], [-GW, GD]].map((p) => { const w = at(...p); return [w[0], y, w[1]]; }); m.p.ink(C.gravel, SURF.plain, 0.03); look(m.p, ...P, 0, 1, 0); }
  S.ink(C.light, SURF.plain, 0.05); box(S, 0, GD + 0.35, y - 0.9, y - 0.12, 1.3, 0.4); { const p = at(0, GD + 0.35); m.zone.floor(p[0], p[1], 1.3, 0.4, yaw, y - 0.12); }
  /* its walls, coped, and the piers of the gate */
  const wall = (a, b, ha, hb) => { S.ink(C.stone, SURF.slab, 0.05); box(S, a, b, y - 1.3, y + 2.1, ha, hb, true); S.ink(0xb0603a, SURF.tile ?? SURF.plain, 0.05); box(S, a, b, y + 2.1, y + 2.24, ha + 0.1, hb + 0.1); };
  wall(0, -GD, GW + 0.2, 0.2); for (const s of [-1, 1]) { wall(s * GW, 0, 0.2, GD); wall(s * (GW + 1.35) / 2, GD, (GW - 1.35) / 2, 0.2); const p = at(s * 1.35, GD); S.ink(C.light, SURF.plain, 0.05); box(S, s * 1.35, GD, y - 1.3, y + 2.6, 0.32, 0.32, true); box(S, s * 1.35, GD, y + 2.6, y + 2.74, 0.4, 0.4); m.urn(p[0], y + 2.74, p[1], 0.9);
    /* a leaf of the gate, standing open against the wall within */
    D.ink(C.iron, SURF.plain, 0.02); const g = (t) => [s * (1.12 + t * 0.28), GD - 0.35 - t * 0.98]; for (let i = 0; i <= 8; i++) { const w = at(...g(i / 8)); D.box(w[0], y + 1.02 + (i % 2) * 0.06, w[1], 0.018, 0.95 + (i % 2) * 0.06, 0.018, yaw); } for (const h of [0.25, 1.05, 1.8]) { const w = at(...g(0.5)); D.box(w[0], y + h, w[1], 0.51, 0.025, 0.02, yaw + s * (Math.PI / 2 - 0.28)); } { const w = at(...g(0.5)); m.zone.box(w[0], w[1], 0.51, 0.05, yaw + s * (Math.PI / 2 - 0.28), y - 0.1, y + 2); } }
  /* the pool: a rim one can step over, water to the ankle, and the heron on its stone */
  const pz = -0.9, o = at(0, pz), r = 2.5; lathe(S.ink(C.light, SURF.plain, 0.04), o[0], y, o[1], [[r + 0.34, 0], [r + 0.34, 0.22], [r + 0.4, 0.26], [r + 0.4, 0.34], [r, 0.34], [r, 0.02]], 28);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, w = [o[0] + Math.cos(a) * (r + 0.2), o[1] + Math.sin(a) * (r + 0.2)], t = -a + Math.PI / 2; m.zone.box(w[0], w[1], 0.78, 0.2, t, y - 0.1, y + 0.3); m.zone.floor(w[0], w[1], 0.78, 0.2, t, y + 0.34); }
  m.p.ink(0x31524e, SURF.plain, 0.03); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU; const e = (t, R) => [o[0] + Math.cos(t) * R, y + 0.03, o[1] + Math.sin(t) * R]; look(m.p, e(b, 0.3), e(b, r), e(a, r), e(a, 0.3), 0, 1, 0); }
  W.round(o[0], o[1], r, y + 0.25, 0.12);
  lathe(S.ink(C.stone, SURF.plain, 0.06), o[0], y, o[1], [[0.62, 0], [0.5, 0.35], [0.42, 0.62], [0.3, 0.7], [0, 0.72]], 9); m.zone.circle(o[0], o[1], 0.5, y - 0.1, y + 2.1);
  { const B = D.ink(BRONZE, SURF.plain, 0.05), K = 1.3, hc = Math.cos(yaw - 0.35), hk = Math.sin(yaw - 0.35), p = (lx, ly, lz, n) => { const X = lx * hc + lz * hk, Z = -lx * hk + lz * hc; return n ? [o[0] + X * K, y + 0.7 + ly * K, o[1] + Z * K] : [X, ly, Z]; };   /* side on to the gate */
    tube(B, [[-0.52, 0.5, 0, 0.012], [-0.4, 0.58, 0, 0.07], [-0.2, 0.7, 0, 0.145], [0, 0.8, 0, 0.165], [0.14, 0.88, 0, 0.12], [0.21, 0.96, 0, 0.062], [0.17, 1.07, 0, 0.045], [0.09, 1.16, 0, 0.038], [0.08, 1.26, 0, 0.036], [0.15, 1.34, 0, 0.04], [0.22, 1.36, 0, 0.052], [0.29, 1.35, 0, 0.036], [0.4, 1.31, 0, 0.018], [0.56, 1.25, 0, 0.004]], p, 9);
    tube(B, [[0, 0, 0.05, 0.022], [-0.02, 0.34, 0.05, 0.02], [-0.05, 0.7, 0.05, 0.045]], p, 6); tube(B, [[0.1, 0.42, -0.05, 0.016], [0.13, 0.38, -0.05, 0.02], [-0.03, 0.72, -0.05, 0.045]], p, 6);
    tube(B, [[0.17, 1.38, 0, 0.022], [0.05, 1.39, 0, 0.014], [-0.09, 1.33, 0, 0.004]], p, 5); for (const s of [-1, 1]) tube(B, [[0.08, 0.86, s * 0.11, 0.05], [-0.14, 0.75, s * 0.15, 0.075], [-0.4, 0.56, s * 0.08, 0.02]], p, 6); }
  /* seats that face it, and beds along the walls */
  for (const s of [-1, 1]) { D.ink(C.light, SURF.plain, 0.05); box(D, s * 4.6, pz, y + 0.38, y + 0.5, 0.28, 1); for (const e of [-0.7, 0.7]) box(D, s * 4.6, pz + e, y, y + 0.38, 0.2, 0.12); const p = at(s * 4.6, pz); m.zone.box(p[0], p[1], 0.28, 1, yaw, y - 0.2, y + 0.5); m.zone.floor(p[0], p[1], 0.28, 1, yaw, y + 0.5);
    for (let b = -5.6; b < 6; b += 0.8) out.lav.push([...at(s * 5.7, b), y]); { const p2 = at(s * 4.9, -5.2); m.cone(p2[0], y, p2[1], 0.62, 3.2); } }
  for (let a = -3.6; a < 4; a += 0.8) out.lav.push([...at(a, -5.9), y]); for (let i = 0; i < 16; i++) { const a = -6 + i * 0.8; out.ivy.push([...at(a, -GD + 0.3), y + 1.5 - (i * 7 % 5) * 0.2, 0.8]); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) out.ivy.push([...at(s * (2.4 + i * 0.7), GD + 0.24), y + 1.75 - (i * 3 % 4) * 0.22, 0.65]);
}

function fountain(m, W, out) {
  const { x, z, y } = FOUNT, S = m.s, D = m.d;   /* it looks west, at the lane */
  m.low(x - 4.4, x + 0.2, y - 0.6, y + 0.1, z - 3, z + 3, C.flag, SURF.slab); const f = y + 0.1;
  S.ink(C.stone, SURF.slab, 0.05); m.block(x, x + 0.6, y - 1, f + 2.3, z - 2.5, z + 2.5); S.ink(C.light, SURF.plain, 0.05); S.box(x + 0.3, f + 2.4, z, 0.46, 0.1, 2.7, 0, 0.85, 2); m.zone.floor(x + 0.3, z, 0.46, 2.7, 0, f + 2.5);
  for (const s of [-1, 1]) { S.box(x - 0.08, f + 1.15, z + s * 1.55, 0.12, 1.15, 0.2); m.urn(x + 0.3, f + 2.5, z + s * 2.2, 0.85); }
  /* a round-headed niche between the pilasters */
  { const n = 12, R = 0.95, h = 1.25; S.ink(C.dark, SURF.plain, 0.05); look(S, [x - 0.01, f + 0.5, z - R], [x - 0.01, f + 0.5, z + R], [x - 0.01, f + h, z + R], [x - 0.01, f + h, z - R], -1, 0, 0); for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI, p = (t, r, o) => [x - o, f + h + Math.sin(t) * r, z + Math.cos(t) * r]; S.ink(C.dark, SURF.plain, 0.05); look(S, p(a, 0.03, 0.01), p(a, R, 0.01), p(b, R, 0.01), p(b, 0.03, 0.01), -1, 0, 0); S.ink(C.light, SURF.plain, 0.04); look(S, p(a, R, 0.12), p(b, R, 0.12), p(b, R + 0.17, 0.12), p(a, R + 0.17, 0.12), -1, 0, 0); look(S, p(a, R, 0), p(b, R, 0), p(b, R, 0.12), p(a, R, 0.12), 0, -1, -Math.cos(a)); } }
  /* the trough and its water, the spout, and the cup on its chain */
  S.ink(C.light, SURF.plain, 0.05); const T = (x0, x1, z0, z1) => S.box((x0 + x1) / 2, f + 0.36, (z0 + z1) / 2, (x1 - x0) / 2, 0.36, (z1 - z0) / 2, 0, 0.8); T(x - 1.3, x - 1.14, z - 1.25, z + 1.25); T(x - 1.14, x, z - 1.25, z - 1.09); T(x - 1.14, x, z + 1.09, z + 1.25); m.zone.box(x - 0.65, z, 0.65, 1.25, 0, f - 0.3, f + 0.7); m.zone.floor(x - 0.65, z, 0.65, 1.25, 0, f + 0.72); S.ink(0x3d5a52, SURF.plain, 0.03).box(x - 0.57, f + 0.2, z, 0.58, 0.1, 1.1);
  W.flat(x - 1.14, x, z - 1.09, z + 1.09, f + 0.6, -0.15, 0, 0.1); W.skirt(x - 0.4, z, 0.035, 0.06, f + 1.4, f + 0.6, 7); D.ink(BRONZE, SURF.plain, 0.04).drum(x - 0.05, f + 1.44, z, 0.17, 0.17, 0.05, 10); D.box(x - 0.22, f + 1.44, z, 0.2, 0.05, 0.05); D.box(x - 0.4, f + 1.42, z, 0.045, 0.045, 0.06);
  { const cx = x - 0.2, cz = z + 0.7; D.ink(C.iron, SURF.plain, 0.02).box(cx + 0.08, f + 1.36, cz, 0.12, 0.015, 0.015); for (let i = 0; i < 9; i++) D.box(cx, f + 1.33 - i * 0.045, cz, i % 2 ? 0.016 : 0.007, 0.026, i % 2 ? 0.007 : 0.016); lathe(D.ink(0xa8743a, SURF.plain, 0.03), cx, f + 0.8, cz, [[0, 0.02], [0.055, 0], [0.07, 0.05], [0.085, 0.15], [0.092, 0.15], [0.078, 0.14], [0.06, 0.04], [0, 0.04]], 10); }
  for (const s of [-1, 1]) { D.ink(C.light, SURF.plain, 0.05).box(x - 0.45, f + 0.44, z + s * 2.05, 0.34, 0.06, 0.62, 0, 0.85, 2); D.box(x - 0.4, f + 0.19, z + s * 2.05, 0.24, 0.19, 0.5); m.zone.box(x - 0.45, z + s * 2.05, 0.34, 0.62, 0, f - 0.2, f + 0.5); m.zone.floor(x - 0.45, z + s * 2.05, 0.34, 0.62, 0, f + 0.5); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; out.ivy.push([x + (i % 3) * 0.3, z + s * (1.9 + (i % 4) * 0.22), f + 2.35 - Math.floor(i / 4) * 0.45, 0.6]); }
}

/* the sun’s way at an hour, as the sky has it: where a ball `h` over the floor throws its shadow */
const sun = (hour) => { const a = (hour - 6) / 12 * Math.PI; return [Math.cos(a), Math.sin(a) * 1.15, Math.sin(a) * 0.62 + 0.12]; };
export const shade = (hour, h = DIAL.h) => { const [x, y, z] = sun(hour); return [DIAL.x - x / y * h, DIAL.post - z / y * h]; };
const NUM = { 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII', 13: 'I', 14: 'II', 15: 'III', 16: 'IIII' };
function dial(m) {
  const { x, z, r, y } = DIAL, S = m.s, P = m.p;
  lathe(S.ink(C.stone, SURF.slab, 0.05), x, y - 12, z, [[r + 0.9, 0], [r, 11.6], [r + 0.14, 11.66], [r + 0.14, 11.98]], 36); m.zone.circle(x, z, r, y - 14, y - 0.12);
  P.ink(C.flag, SURF.slab, 0.03); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, b = (i + 1) / 36 * TAU, p = (t, q) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q]; P.quad(p(b, 0.04), p(b, r + 0.14), p(a, r + 0.14), p(a, 0.04)); }
  for (let i = 0; i < 4; i++) m.zone.floor(x, z, r * Math.cos(Math.PI / 8), r * Math.sin(Math.PI / 8), i * Math.PI / 4, y);
  m.block(x - 9.6, x - 4.1, y - 4, y - 0.015, z - 3.7, z + 3.7);   /* the street’s end, carried over the slope to it */
  { const L = [], a0 = Math.PI * 0.79; for (let i = 0; i <= 18; i++) { const a = -a0 + i / 18 * a0 * 2; L.push([x + Math.cos(a) * (r - 0.2), y, z + Math.sin(a) * (r - 0.2)]); } parapet(m, L); for (const e of [L[0], L[18]]) { post(m, e[0], y, e[2], 0, 'urn'); const s = Math.sign(e[2] - z); parapet(m, [[e[0], y, z + s * 3.5], [x - 9.4, y, z + s * 3.5]]); } }
  /* the post and its ball; the stones where its shadow falls, each with its number to be read from the south; a line through them */
  lathe(S.ink(C.light, SURF.plain, 0.04), x, y, DIAL.post, [[0.34, 0], [0.34, 0.12], [0.2, 0.2], [0.13, 0.32], [0.08, DIAL.h - 0.16], [0, DIAL.h - 0.14]], 10); m.zone.circle(x, DIAL.post, 0.24, y - 0.1, y + DIAL.h + 0.1); lathe(S.ink(0xc9973a, SURF.plain, 0.03), x, y + DIAL.h - 0.15, DIAL.post, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.sin(a) * 0.15, 0.15 - Math.cos(a) * 0.15]; }), 12);
  const flat = (cx, cz, hx, hz, t, up) => { const c = Math.cos(t), k = Math.sin(t), p = (a, b) => [cx + a * c + b * k, y + up, cz - a * k + b * c]; look(P, p(-hx, -hz), p(hx, -hz), p(hx, hz), p(-hx, hz), 0, 1, 0); };
  P.ink(0x8a7650, SURF.plain, 0.02); for (let h = 8; h < 15.99; h += 0.25) { const a = shade(h), b = shade(h + 0.25), l = Math.hypot(b[0] - a[0], b[1] - a[1]); flat((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + 0.01, 0.018, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0.012); }
  for (let h = 8; h <= 16; h++) { const [a, b] = shade(h), big = h === 12 ? 0.17 : 0.11; P.ink(h === 12 ? 0xc9973a : 0x4a3f2c, SURF.plain, 0.02); flat(a, b, big, big, Math.PI / 4, 0.02);
    const s = NUM[h], w = 0.3, L = s.length, wide = [...s].map((q) => (q === 'I' ? 0.09 : 0.2)), all = wide.reduce((p, q) => p + q, 0); let u = a - all / 2; const zc = b - 0.42 - (h % 2 && h > 9 && h < 15 ? 0.4 : 0); for (let i = 0; i < L; i++) { const c = u + wide[i] / 2; if (s[i] === 'I') flat(c, zc, 0.02, w / 2, 0, 0.02); else if (s[i] === 'X') for (const t of [-0.5, 0.5]) flat(c, zc, 0.02, w / 2 + 0.015, t, 0.02); else for (const t of [-1, 1]) flat(c + t * 0.038, zc, 0.02, w / 2, -t * 0.25, 0.02); u += wide[i]; } }
}

/* all three: hands back what is to be planted about them, and their water as one mesh */
export function* buildFinds(m) { const W = new WaterWork(), out = { lav: [], ivy: [] }; garden(m, W, out); yield; fountain(m, W, out); yield; dial(m); yield; out.water = W.mesh('coast:hill:water'); return out; }
