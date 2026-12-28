/* global THREE */
// The body of a giant hare (Session 3808; Michael, 27 Dec 2026: "the Hares were meant to be mounts like Horses", and his
// art, OG-077): a brown hare the size of a horse, and nothing of the rabbit in it. What makes it a hare: long in the leg,
// a haunch deeper than its chest and higher than its shoulder, a lean belly tucked up, a hind foot as long as a man's arm
// that lies flat when it stands, a long blunt head with a split lip, a great amber eye on each side of it with a pale
// ring, and ears as long as the head and a half with black tips. How it stands and goes is actors/hare.js.
//   buildHare({ coat, seed, tack })   returns what buildHorse does: root, mesh, bones, list, tack (shown or not), size
//   HARE_COATS                        brown, slate (a mountain hare's blue-grey) and white (its winter coat)
// The tack is made for the beast: a saddle behind the shoulders on a red cloth, a girth and a breast strap (she goes
// uphill), two saddlebags and a bedroll behind, and a bridle with no bit: a noseband with a ring at each cheek, since a
// hare's mouth would never hold one. Every measure and colour is a first guess.
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { tuft, lay, shade, norm } from './bear.js';
import { hull, band, strap, ringAt, out3 } from './horse.js';
import { lerp, sat, smooth, rng, vnoise, TAU } from '../core/util.js';

/* the bones, as she stands, facing -z: [name, parent, x, y, z]. The one everything hangs from is `back`, under the
   saddle, so that the seat is where the animator says and the rest of her bends about it. A hind leg is U (the thigh), M
   (the shin), L (the long foot) and P (its toes); a fore leg U, L and P (the paw) */
export const AT = {
  back: [0, 1.24, -0.12], loin: [0, 1.26, 0.24], hips: [0, 1.14, 0.62], chest: [0, 1.2, -0.46], neck1: [0, 1.34, -0.68], neck2: [0, 1.52, -0.8], head: [0, 1.72, -0.88],
  hip: [0.17, 1.12, 0.58], knee: [0.25, 0.72, 0.14], hock: [0.23, 0.11, 0.8], ball: [0.23, 0.05, 0.2],
  shoulder: [0.15, 1.1, -0.56], elbow: [0.17, 0.7, -0.42], wrist: [0.155, 0.17, -0.53], paw: [0.155, 0.06, -0.6],
};
const leg = (s, x) => { const q = (n, k) => [n, null, x * AT[k][0], AT[k][1], AT[k][2]], on = (r, p) => { r[1] = p; return r; };
  return [on(q('f' + s + 'U', 'shoulder'), 'chest'), on(q('f' + s + 'L', 'elbow'), 'f' + s + 'U'), on(q('f' + s + 'P', 'wrist'), 'f' + s + 'L'),
    on(q('h' + s + 'U', 'hip'), 'hips'), on(q('h' + s + 'M', 'knee'), 'h' + s + 'U'), on(q('h' + s + 'L', 'hock'), 'h' + s + 'M'), on(q('h' + s + 'P', 'ball'), 'h' + s + 'L')]; };
const EAR = { x: 0.085, y: 2.0, z: -0.88, l: 1.06, w: 0.145 };
export const HARE_BONES = [
  ['back', null, ...AT.back], ['loin', 'back', ...AT.loin], ['hips', 'loin', ...AT.hips], ['chest', 'back', ...AT.chest],
  ['neck1', 'chest', ...AT.neck1], ['neck2', 'neck1', ...AT.neck2], ['head', 'neck2', ...AT.head], ['jaw', 'head', 0, 1.64, -1.02],
  ['earL', 'head', EAR.x, EAR.y, EAR.z], ['earL2', 'earL', EAR.x * 1.5, EAR.y + EAR.l * 0.45, EAR.z], ['earR', 'head', -EAR.x, EAR.y, EAR.z], ['earR2', 'earR', -EAR.x * 1.5, EAR.y + EAR.l * 0.45, EAR.z],
  ['tail', 'hips', 0, 1.2, 0.92],
  ...leg('l', 1), ...leg('r', -1),
];
export const HARE = { withers: 1.55, long: 2.7, wide: 0.72, radius: 0.55 };

/* `back` along the top, `side`, `under`, `leg`, `ear` its outside, `in` its inside, `tip`, `tick` the dark hairs through it, `eye` */
export const HARE_COATS = {
  brown: { name: 'brown', back: 0x523b28, side: 0x7e6346, under: 0xe2d5bb, leg: 0x7d5f3f, ear: 0x6b523a, in: 0xb58069, tip: 0x0f0c0a, tick: 0x2c1f14, cheek: 0x977b5b, eye: 0xb8781e },
  slate: { name: 'slate', back: 0x474a4e, side: 0x73716c, under: 0xdcd8cf, leg: 0x7b7266, ear: 0x5b5a58, in: 0xa8867c, tip: 0x0d0c0c, tick: 0x222224, cheek: 0x8b8780, eye: 0xa87a34 },
  white: { name: 'white', back: 0xbdb3a2, side: 0xd9d2c4, under: 0xf0ebe0, leg: 0xcfc3ae, ear: 0xc9beac, in: 0xc79a8c, tip: 0x141110, tick: 0x8b7a63, cheek: 0xddd5c6, eye: 0x8a5a20 },
};
export const HARE_COAT_IDS = Object.keys(HARE_COATS);

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
/* the trunk, rump to breast: `rv` over its middle, `rvF` under it */
const TRUNK = [
  [1.0, 1.06, 0.08, 0.1, 0.12, ['hips', 1]], [0.93, 1.08, 0.2, 0.22, 0.24, ['hips', 1]], [0.77, 1.12, 0.31, 0.38, 0.36, ['hips', 1]], [0.55, 1.18, 0.35, 0.47, 0.4, ['hips', 0.8, 'loin', 0.2]],
  [0.28, 1.23, 0.325, 0.47, 0.35, ['loin', 0.8, 'hips', 0.2]], [0.04, 1.23, 0.3, 0.42, 0.33, ['loin', 0.4, 'back', 0.6]], [-0.2, 1.21, 0.3, 0.38, 0.38, ['back', 0.9, 'chest', 0.1]],
  [-0.44, 1.18, 0.305, 0.37, 0.43, ['chest', 0.7, 'back', 0.3]], [-0.66, 1.18, 0.285, 0.35, 0.42, ['chest', 1]], [-0.82, 1.2, 0.225, 0.29, 0.34, ['chest', 1]], [-0.93, 1.22, 0.12, 0.16, 0.19, ['chest', 1]],
].map(([z, y, ru, rv, rvF, w]) => ({ p: [0, y, z], ru, rv, rvF, w }));
const NECK_V = norm([0, 0.42, 0.9]);
const NECK = [
  { p: [0, 1.2, -0.56], ru: 0.27, rv: 0.4, rvF: 0.36, w: ['chest', 1], k: 0 }, { p: [0, 1.36, -0.7], ru: 0.26, rv: 0.32, rvF: 0.35, w: ['chest', 0.4, 'neck1', 0.6], k: 0.25 },
  { p: [0, 1.49, -0.78], ru: 0.24, rv: 0.265, rvF: 0.32, w: ['neck1', 0.7, 'neck2', 0.3], k: 0.5 }, { p: [0, 1.62, -0.84], ru: 0.22, rv: 0.225, rvF: 0.28, w: ['neck2', 1], k: 0.75 },
  { p: [0, 1.76, -0.9], ru: 0.195, rv: 0.19, rvF: 0.24, w: ['neck2', 0.3, 'head', 0.7], k: 1 },
];
/* the head: long, its brow rounded, its muzzle blunt. `t` along it, `f` up off it */
const HD = norm([0, -0.4, -0.917]), HV = norm([0, 0.917, -0.4]), POLL = [0, 1.86, -0.8], HL = 0.8;
export const hp = (t, f = 0, x = 0) => [x, POLL[1] + HD[1] * t + HV[1] * f, POLL[2] + HD[2] * t + HV[2] * f];
const HEAD = [
  [-0.06, -0.03, 0.09, 0.08, 0.11], [0.03, -0.01, 0.175, 0.165, 0.19], [0.15, 0, 0.212, 0.205, 0.235], [0.29, 0.004, 0.212, 0.205, 0.265], [0.42, 0, 0.186, 0.19, 0.25],
  [0.54, -0.006, 0.158, 0.168, 0.21], [0.65, -0.014, 0.142, 0.148, 0.175], [0.74, -0.024, 0.118, 0.12, 0.138], [0.79, -0.03, 0.07, 0.075, 0.08],
].map(([t, f, ru, rv, rvF]) => ({ p: hp(t, f), ru, rv, rvF, w: ['head', 1], k: t / HL }));

export function buildHare(o = {}) {
  const c = typeof o.coat === 'object' ? o.coat : HARE_COATS[o.coat] || HARE_COATS.brown, seed = o.seed === undefined ? c.name : o.seed, R = rng('hare:' + seed), off = R() * 50, size = 0.98 + R() * 0.04;
  const C = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], P = {}; for (const k of ['back', 'side', 'under', 'leg', 'ear', 'in', 'tip', 'tick', 'cheek']) P[k] = C(c[k]);
  const mix = (a, b, t) => { t = sat(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, hex = (a) => (Math.round(sat(a[0]) * 255) << 16) | (Math.round(sat(a[1]) * 255) << 8) | Math.round(sat(a[2]) * 255);
  /* the coat at a corner: `h` 1 on the back, -1 under the belly. Dark hairs are ticked all through it and thickest on the back */
  const ticked = (a, x, y, z, k) => mix(a, P.tick, sat((vnoise(x * 11 + z * 5 + off, y * 13 + z * 9, 17) - 0.5) * 2.4) * k);
  const fur = (h, x, y, z) => { const e = h + (vnoise(z * 4 + off, x * 5, 7) - 0.5) * 0.35; let a = mix(P.side, P.back, smooth(0.25, 0.9, e)); a = mix(a, P.under, smooth(-0.3, -0.72, e)); return ticked(a, x, y, z, 0.62 * smooth(-0.55, 0.5, e)); };
  const B = new Builder(HARE_BONES);
  /* hair over a tube: each lock rooted on the skin, lying along `flow` */
  const hairs = (rings, n, u, v, th, flow, len, wid, col, w0) => { if (o.bare) return; for (let i = 0; i < n; i++) {
    const at = R() * (rings.length - 1.001), j = Math.floor(at), t = at - j, a = rings[j], b = rings[j + 1], g = (k) => a[k] + (b[k] - a[k]) * t, q = th[0] + (th[1] - th[0]) * R(), cs = Math.cos(q), sn = Math.sin(q), ru = g('ru'), rv = sn < 0 && a.rvF !== undefined ? g('rvF') : g('rv');   /* (the tail's rings are as they were written, with no under side of their own: half its hair was at no place at all until Session 3961) */
    const p = [0, 1, 2].map((k) => a.p[k] + (b.p[k] - a.p[k]) * t + u[k] * cs * ru + v[k] * sn * rv), ax = [0, 1, 2].map((k) => b.p[k] - a.p[k]), al = Math.hypot(...ax) || 1, slope = ((b.ru + b.rv) - (a.ru + a.rv)) / 2 / al, n0 = norm([0, 1, 2].map((k) => u[k] * cs / ru + v[k] * sn / rv)), nn = norm([0, 1, 2].map((k) => n0[k] - ax[k] / al * slope)), f = typeof flow === 'function' ? flow(p, nn) : flow, col0 = col(p, sn);
    const l0 = (B.lit ||= []).length; tuft(B, p, nn, lay(nn, norm(f), 0.02), len * (0.7 + R() * 0.6), wid * (0.8 + R() * 0.4), shade(col0, 0.96), shade(col0, 0.98 + R() * 0.1), w0 || (t < 0.5 ? a.w : b.w)); for (let k = l0; k < B.lit.length; k++) { const e = B.lit[k]; e[1] = norm([0, 1, 2].map((m) => e[1][m] * 0.25 + nn[m])); }   /* lit as the skin it lies on, or it is a feather */
  } };
  // ---- the trunk
  const trunk = hull(B, TRUNK, { u: X, v: Y, seg: 20, sub: 3, col: (x, y, z, r, cs, sn) => hex(fur(sn, x, y, z)) });
  hairs(trunk, 380, X, Y, [-0.5, Math.PI + 0.5], (p) => [p[0] * 0.3, -0.35, 1], 0.12, 0.018, (p, sn) => hex(fur(sn, ...p)));
  hairs(trunk, 90, X, Y, [Math.PI + 0.5, TAU - 0.5], [0, -0.5, 1], 0.12, 0.022, (p, sn) => hex(fur(sn, ...p)));
  // ---- the neck, and the ruff under the throat: pale and thick
  const throat = (p, sn) => hex(ticked(mix(P.cheek, P.under, smooth(0.1, -0.65, sn)), ...p, 0.4 * smooth(-0.5, 0.6, sn)));
  const neck = hull(B, NECK, { u: X, v: NECK_V, seg: 16, sub: 3, cap: false, col: (x, y, z, r, cs, sn) => throat([x, y, z], sn) });
  hairs(neck, 210, X, NECK_V, [-0.4, Math.PI + 0.4], [0, -1, 0.75], 0.1, 0.018, throat);
  hairs(neck, 130, X, NECK_V, [Math.PI + 0.2, TAU - 0.2], [0, -1, 0.1], 0.16, 0.024, throat);
  hairs(trunk.slice(-9, -2), 90, X, Y, [Math.PI + 0.6, TAU - 0.6], [0, -1, 0.35], 0.16, 0.024, (p, sn) => hex(mix(P.cheek, P.under, 0.55 + 0.4 * R())));
  // ---- the head: a pale ring about the eye, a pale jaw, a darker line down the nose
  const eyeAt = hp(0.27, 0.06), face = (x, y, z, r, cs, sn) => {
    const d = Math.hypot(y - eyeAt[1], z - eyeAt[2]); let a = mix(P.cheek, P.side, smooth(0.2, 0.8, sn)); a = mix(a, P.back, smooth(0.72, 1, sn) * 0.75); a = mix(a, P.under, smooth(-0.35, -0.75, sn));
    a = ticked(a, x, y, z, 0.35 * smooth(-0.4, 0.4, sn)); if (Math.abs(cs) > 0.55) a = mix(a, P.under, smooth(0.17, 0.105, d) * 0.85);
    return hex(mix(a, P.under, smooth(0.8, 0.95, r.k) * smooth(0.55, -0.1, sn) * 0.8)); };
  const head = hull(B, HEAD, { u: X, v: HV, seg: 16, sub: 3, col: face, w: (r, cs, sn) => (sn < -0.5 && r.k > 0.35 ? ['jaw', 0.75, 'head', 0.25] : ['head', 1]) }), H = ['head', 1];
  hairs(head.slice(2, 13), 90, X, HV, [-0.9, Math.PI + 0.9], [0, 0.1, 1], 0.06, 0.014, (p, sn) => face(p[0], p[1], p[2], { k: 0.4 }, 0.5, sn));
  hairs(head.slice(5, 14), 70, X, HV, [Math.PI + 0.1, TAU - 0.1], [0, -0.6, 0.8], 0.09, 0.02, (p, sn) => hex(mix(P.cheek, P.under, 0.7)));
  for (const sx of [1, -1]) {
    /* the eye: large, amber, the pupil wide, a glint high in it, a dark rim and a brow over it */
    const e = hp(0.27, 0.06, sx * 0.197); if (!o.bare) {
    B.ellipsoid([e[0] - sx * 0.012, e[1], e[2]], [0.026, 0.074, 0.08], 0x120d0a, H, { ws: 10, hs: 6 });
    B.ellipsoid(e, [0.032, 0.059, 0.064], c.eye, H, { ws: 12, hs: 8 });
    B.ellipsoid([e[0] + sx * 0.0095, e[1], e[2] - 0.004], [0.026, 0.041, 0.044], 0x070504, H, { ws: 10, hs: 6 });
    B.ellipsoid([e[0] + sx * 0.032, e[1] + 0.02, e[2] - 0.017], [0.0065, 0.01, 0.011], 0xf4efe2, H, { ws: 6, hs: 4 });
    { const n = 9, w = 0.079; for (let i = 0; i < n; i++) { const q = (k) => { const a = lerp(0.12, Math.PI - 0.25, k / n), t = 0.27 + Math.cos(a) * w * 1.08, f = 0.06 + Math.sin(a) * w; return hp(t, f, sx * (0.203 - 0.012 * Math.sin(a))); }; strap(B, q(i), q(i + 1), 0.013, c.back, H, H); } } }   /* the upper lid, an arc over it */
    /* the lip, split: a pad each side of the cleft, and the whiskers out of it */
    const m = hp(0.705, -0.07, sx * 0.058); B.ellipsoid(m, [0.068, 0.072, 0.08], (x, y, z) => hex(mix(P.under, P.cheek, 0.25)), H, { ws: 9, hs: 6 });
    if (!o.bare) for (let k = 0; k < 5; k++) { const a = hp(0.7 - k * 0.014, -0.06 - (k % 3) * 0.022, sx * 0.118), l = 0.3 + (k % 3) * 0.07; strap(B, a, [a[0] + sx * l, a[1] - 0.03 + (k - 2) * 0.05, a[2] + 0.1 + k * 0.03], 0.0022, 0xd8d2c4, H, H); }
    const n = hp(0.792, 0.012, sx * 0.034); B.ellipsoid(n, [0.016, 0.024, 0.017], 0x1d1210, H, { ws: 6, hs: 4 });
  }
  /* the nose between them, and the cleft down from it */
  B.ellipsoid(hp(0.77, 0.02), [0.058, 0.044, 0.04], 0x6b4a40, H, { ws: 8, hs: 5 });
  strap(B, hp(0.802, -0.01), hp(0.778, -0.115), 0.0075, 0x1a100e, H, H, 2);
  B.ellipsoid(hp(0.64, -0.16), [0.08, 0.04, 0.095], hex(P.under), ['jaw', 1], { ws: 8, hs: 4 });
  // ---- the ears: each a long leaf, hollow to the front and rolled at its foot, on two bones
  for (const sx of [1, -1]) {
    const n = 14, m = 6, E1 = sx > 0 ? 'earL' : 'earR', E2 = E1 + '2', wide = (t) => EAR.w * (0.5 + 0.62 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06))) * Math.sqrt(sat((1 - t) * 7)), at = (t, s, d) => {
      const w = wide(t), roll = lerp(1.9, 0.75, smooth(0, 0.35, t)), a = s * roll, k = w / Math.max(0.6, Math.sin(Math.min(roll, 1.45)));
      return [sx * (EAR.x + t * EAR.l * 0.13) + Math.sin(a) * k, EAR.y - 0.04 + t * EAR.l * 0.985, EAR.z + 0.03 + (1 - Math.cos(a)) * -k * 0.85 + k * 0.4 + 0.05 * Math.sin(t * 2.6) + d]; };
    const wt = (t) => { const q = smooth(0.3, 0.62, t); return t < 0.05 ? ['head', 0.4, E1, 0.6] : [E1, 1 - q, E2, q]; };
    const skin = (d, col, face) => { const base = B.pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const t = j / n, s = i / m * 2 - 1, p = at(t, s, d * Math.cos(s * 1.2)); B.vert(p[0], p[1], p[2], col(t, s), wt(t)); }
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const A = base + j * (m + 1) + i, D = A + m + 1, mid = at((j + 0.5) / n, (i + 0.5) / m * 2 - 1, 0), ref = [mid[0], mid[1], mid[2] + (face ? 0.3 : -0.3)]; out3(B, A, A + 1, D, ref); out3(B, A + 1, D + 1, D, ref); } };
    skin(0.014, (t, s) => hex(ticked(mix(mix(P.ear, P.under, smooth(0.65, 1, Math.abs(s)) * smooth(0.75, 0.6, t) * 0.6), P.tip, smooth(0.74, 0.8, t + 0.03 * Math.sin(s * 9))), s * 0.1, t, s, 0.4)), false);   /* the back of it */
    skin(-0.004, (t, s) => hex(mix(mix(P.in, P.under, smooth(0.72, 1, Math.abs(s)) * 0.8), P.tip, smooth(0.86, 0.93, t) + 0.55 * smooth(0.75, 0.9, t) * Math.abs(s) + 0.35 * smooth(0.16, 0, t))), true);          /* and the hollow */
  }
  // ---- the legs. Each part is swept along its own bone, so the great angle at the stifle and the hock is a true one
  const along = (a, b, rows, sx, w) => rows.map(([t, ru, rv, rvF, ww, dx = 0]) => ({ p: [sx * (lerp(a[0], b[0], t) + dx), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], ru, rv, rvF: rvF || rv, w: ww || w })), across = (a, b) => { const d = norm([0, b[1] - a[1], b[2] - a[2]]); return [0, -d[2], d[1]]; };
  const limb = (x, y, z, cs, sx) => { let a = mix(P.leg, P.under, smooth(0.25, -0.75, cs * sx) * 0.75); a = mix(a, P.side, smooth(0.55, 0.9, y) * 0.5); return ticked(a, x, y, z, 0.28); };
  for (const [s, sx] of [['l', 1], ['r', -1]]) {
    const hU = 'h' + s + 'U', hM = 'h' + s + 'M', hL = 'h' + s + 'L', hP = 'h' + s + 'P', fU = 'f' + s + 'U', fL = 'f' + s + 'L', fP = 'f' + s + 'P';
    /* the haunch: the deepest part of her */
    const V1 = across(AT.hip, AT.knee), thigh = hull(B, along(AT.hip, AT.knee, [[-0.36, 0.05, 0.12, 0.14, ['hips', 1], -0.06], [-0.22, 0.12, 0.17, 0.25, ['hips', 0.85, hU, 0.15], -0.04], [0.02, 0.18, 0.25, 0.32, ['hips', 0.42, hU, 0.58]], [0.3, 0.19, 0.29, 0.33, [hU, 1]], [0.6, 0.18, 0.3, 0.3, [hU, 1]], [0.85, 0.16, 0.245, 0.24, [hU, 0.8, hM, 0.2]], [1.06, 0.125, 0.17, 0.17, [hU, 0.5, hM, 0.5]], [1.16, 0.05, 0.07, 0.07, [hU, 0.5, hM, 0.5]]], sx),
      { u: X, v: V1, seg: 14, sub: 3, col: (x, y, z, r, cs) => hex(cs * sx < -0.4 ? P.under : fur(lerp(-0.12, 0.75, smooth(0.7, 1.5, y)), x, y, z)) });
    hairs(thigh.slice(3, 17), 220, X, V1, sx > 0 ? [-1.2, 1.2] : [Math.PI - 1.2, Math.PI + 1.2], [sx * 0.1, -0.7, 0.8], 0.12, 0.02, (p) => hex(fur(lerp(-0.12, 0.75, smooth(0.7, 1.5, p[1])), ...p)));
    hull(B, along(AT.knee, AT.hock, [[-0.1, 0.055, 0.07], [0, 0.12, 0.165], [0.18, 0.132, 0.185], [0.42, 0.108, 0.15], [0.68, 0.072, 0.095], [0.88, 0.055, 0.068, 0.068, [hM, 0.8, hL, 0.2]], [1.0, 0.052, 0.066, 0.06, [hM, 0.5, hL, 0.5]]], sx, [hM, 1]), { u: X, v: across(AT.knee, AT.hock), seg: 10, sub: 2, col: (x, y, z, r, cs) => hex(limb(x, y, z, cs, sx)) });
    /* the long foot, heel to toes, flat on the ground; and three toes */
    const fx = sx * AT.hock[0]; hull(B, [[0.875, 0.1, 0.03, 0.045, 0.05, [hL, 1]], [0.83, 0.095, 0.055, 0.07, 0.08, [hL, 0.8, hM, 0.2]], [0.7, 0.075, 0.056, 0.06, 0.07, [hL, 1]], [0.48, 0.065, 0.058, 0.05, 0.062, [hL, 1]], [0.28, 0.062, 0.076, 0.052, 0.06, [hL, 0.8, hP, 0.2]], [0.18, 0.06, 0.086, 0.052, 0.058, [hL, 0.3, hP, 0.7]], [0.08, 0.055, 0.08, 0.045, 0.052, [hP, 1]], [0.01, 0.048, 0.05, 0.032, 0.04, [hP, 1]]].map(([z, y, ru, rv, rvF, w]) => ({ p: [fx, y, z], ru, rv, rvF, w })), { u: X, v: Y, seg: 10, sub: 2, col: (x, y, z, r, cs, sn) => hex(ticked(mix(P.leg, P.under, sn < -0.3 ? 0.3 : 0.12), x, y, z, 0.25)) });
    for (const k of [-1, 0, 1]) { B.ellipsoid([fx + k * 0.05, 0.042, 0.03 - (k ? 0 : 0.02)], [0.032, 0.036, 0.065], hex(mix(P.leg, P.under, 0.2)), [hP, 1], { ws: 7, hs: 5 }); strap(B, [fx + k * 0.05, 0.03, -0.02 - (k ? 0 : 0.02)], [fx + k * 0.052, 0.012, -0.065 - (k ? 0 : 0.02)], 0.009, 0x2a211b, [hP, 1], [hP, 1]); }
    /* the fore leg: slim and straight under a flat shoulder */
    const V2 = across(AT.shoulder, AT.elbow), arm = hull(B, along(AT.shoulder, AT.elbow, [[-0.45, 0.05, 0.12, 0.13, ['chest', 1], -0.03], [-0.2, 0.105, 0.2, 0.2, ['chest', 0.6, fU, 0.4]], [0.15, 0.125, 0.2, 0.2, ['chest', 0.2, fU, 0.8]], [0.6, 0.105, 0.145, 0.15, [fU, 1]], [0.92, 0.08, 0.098, 0.1, [fU, 0.6, fL, 0.4]], [1.08, 0.05, 0.06, 0.06, [fL, 0.6, fU, 0.4]]], sx),
      { u: X, v: V2, seg: 12, sub: 2, col: (x, y, z, r, cs) => hex(cs * sx < -0.4 ? P.under : fur(lerp(-0.2, 0.35, smooth(0.7, 1.2, y)), x, y, z)) });
    hairs(arm.slice(2, 9), 46, X, V2, sx > 0 ? [-1.1, 1.1] : [Math.PI - 1.1, Math.PI + 1.1], [0, -1, 0.5], 0.1, 0.02, (p) => hex(fur(lerp(-0.2, 0.35, smooth(0.7, 1.2, p[1])), ...p)));
    hull(B, along(AT.elbow, AT.wrist, [[-0.06, 0.06, 0.07], [0.05, 0.078, 0.092], [0.3, 0.068, 0.076], [0.65, 0.054, 0.058], [0.92, 0.052, 0.056, 0.056, [fL, 0.7, fP, 0.3]], [1.05, 0.052, 0.056, 0.056, [fL, 0.3, fP, 0.7]]], sx, [fL, 1]), { u: X, v: across(AT.elbow, AT.wrist), seg: 9, sub: 2, col: (x, y, z, r, cs) => hex(limb(x, y, z, cs, sx)) });
    const px = sx * AT.wrist[0]; hull(B, [[-0.46, 0.12, 0.03, 0.05, 0.05], [-0.5, 0.1, 0.052, 0.08, 0.075], [-0.57, 0.07, 0.062, 0.07, 0.066], [-0.65, 0.055, 0.066, 0.048, 0.052], [-0.7, 0.048, 0.045, 0.032, 0.04]].map(([z, y, ru, rv, rvF]) => ({ p: [px, y, z], ru, rv, rvF, w: [fP, 1] })), { u: X, v: Y, seg: 9, sub: 2, col: (x, y, z) => hex(ticked(mix(P.leg, P.under, 0.15), x, y, z, 0.25)) });
    for (const k of [-1, 0, 1]) { B.ellipsoid([px + k * 0.036, 0.036, -0.69 - (k ? 0 : 0.015)], [0.024, 0.03, 0.045], hex(mix(P.leg, P.under, 0.2)), [fP, 1], { ws: 6, hs: 4 }); strap(B, [px + k * 0.036, 0.026, -0.725 - (k ? 0 : 0.015)], [px + k * 0.038, 0.01, -0.76 - (k ? 0 : 0.015)], 0.007, 0x2a211b, [fP, 1], [fP, 1]); }
  }
  // ---- the scut: short, black above and white under, and carried up
  { const T = ['tail', 1], ts = [{ p: [0, 1.17, 0.9], ru: 0.06, rv: 0.06, w: ['hips', 0.6, 'tail', 0.4] }, { p: [0, 1.21, 1.0], ru: 0.1, rv: 0.085, w: T }, { p: [0, 1.29, 1.09], ru: 0.11, rv: 0.085, w: T }, { p: [0, 1.38, 1.13], ru: 0.08, rv: 0.06, w: T }, { p: [0, 1.44, 1.14], ru: 0.02, rv: 0.02, w: T }], tv = norm([0, 0.75, -0.66]), white = hex(mix(P.under, [1, 1, 1], 0.4));
    hull(B, ts, { u: X, v: tv, seg: 10, sub: 2, col: (x, y, z, r, cs, sn) => (sn > 0.35 ? c.tip : white) }); hairs(ts.slice(1, 4), 70, X, tv, [0, TAU], [0, 1, 0.45], 0.12, 0.024, (p, sn) => (sn > 0.45 ? c.tip : white), T); }
  const geo = B.geometry(), nor = geo.attributes.normal; if (o.bare) return geo; /* her shape and no more, for one bound to another's bones: no hair, no eye, no whisker (fx/lightbody.js; Session 3849) */
  for (const [at, v] of B.lit || []) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]);
  const skel = makeSkeleton(HARE_BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial()), skeleton = new THREE.Skeleton(skel.list);
  mesh.add(skel.root); mesh.bind(skeleton); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;

  // ---- the tack
  const K = new Builder(HARE_BONES), LEA = 0x6b3f22, LEA2 = 0x43260f, LEA3 = 0x7d4c2a, BRASS = 0xa8843c, cloth = o.cloth || 0x7a2420, trim = 0xb08a3e;
  const tz = (z) => ringAt(trunk.map((q) => ({ ...q, z: q.p[2] })), 'z', z), span = (z0, z1) => (q) => tz(z0 + (z1 - z0) * q), SW = ['back', 1];
  band(K, span(0.34, -0.42), 0.1, Math.PI - 0.1, 0.045, (a, q) => (a < 0.05 || a > 0.95 || q < 0.06 || q > 0.94 ? trim : cloth), X, Y, { na: 16, nq: 9 });      /* the cloth */
  band(K, span(-0.24, -0.32), 0, TAU, 0.05, LEA2, X, Y, { na: 22, nq: 1 });                                                                                      /* the girth */
  for (const sx of [1, -1]) band(K, span(0.02, -0.4), sx > 0 ? -0.32 : Math.PI - 0.8, sx > 0 ? 0.8 : Math.PI + 0.32, 0.075, (a, q) => (q < 0.1 || q > 0.9 ? LEA2 : LEA), X, Y, { na: 8, nq: 5 });   /* the flaps */
  /* the seat: a high cantle, for a beast that throws one forward */
  hull(K, [[0.24, 0.13, 0.1, 0.05], [0.19, 0.15, 0.18, 0.06], [0.08, 0.065, 0.19, 0.045], [-0.06, 0.045, 0.17, 0.045], [-0.2, 0.06, 0.13, 0.05], [-0.31, 0.12, 0.09, 0.06], [-0.37, 0.16, 0.05, 0.05]].map(([z, up, ru, rv]) => { const r = tz(z); return { p: [0, r.p[1] + r.rv + up, z], ru, rv, rvF: rv + 0.05, w: SW }; }), { u: X, v: Y, seg: 10, sub: 3, col: (x, y, z) => (z > 0.13 || z < -0.26 ? LEA2 : LEA3) });
  for (const sx of [1, -1]) { const x = sx * 0.4;
    strap(K, [x, 1.36, -0.16], [x + sx * 0.012, 0.93, -0.15], 0.013, LEA2, SW, SW);
    for (const [a, b] of [[[x, 0.93, -0.2], [x, 0.93, -0.1]], [[x, 0.93, -0.2], [x + sx * 0.01, 0.8, -0.215]], [[x, 0.93, -0.1], [x + sx * 0.01, 0.8, -0.085]], [[x + sx * 0.01, 0.8, -0.22], [x + sx * 0.01, 0.8, -0.08]]]) strap(K, a, b, 0.009, BRASS, SW, SW); }
  /* the breast strap: from the girth round the front of the chest */
  { const half = [[0.345, 1.3, -0.28], [0.36, 1.27, -0.44], [0.355, 1.23, -0.6], [0.315, 1.19, -0.76], [0.2, 1.15, -0.92], [0, 1.13, -0.985]], pts = [...half, ...half.slice(0, 5).reverse().map((q) => [-q[0], q[1], q[2]])], wOf = (i) => (i < 1 || i > 9 ? ['chest', 0.4, 'back', 0.6] : ['chest', 1]);
    for (let i = 0; i < 10; i++) strap(K, pts[i], pts[i + 1], 0.024, LEA2, wOf(i), wOf(i + 1)); K.ellipsoid([0, 1.13, -1.01], [0.04, 0.04, 0.014], BRASS, ['chest', 1], { ws: 8, hs: 4 }); }
  /* the bags: one each side behind the leg, its lid down over it and two straps; and a roll of blankets across behind the seat */
  for (const sx of [1, -1]) { const W = ['back', 0.5, 'loin', 0.5], x = sx * 0.44, box = (dx, y, z, hx, hy, hz, col) => K.box([x + sx * dx, y, z], [hx, hy, hz], col, W);
    hull(K, [[0.02, 0.06, 0.13], [0.06, 0.095, 0.185], [0.2, 0.1, 0.19], [0.32, 0.09, 0.18], [0.37, 0.05, 0.14]].map(([h, ru, rv]) => ({ p: [x, 1.36 - h, 0.24], ru, rv, w: W })), { u: X, v: Z, seg: 10, sub: 2, col: () => LEA });
    hull(K, [[-0.012, 0.05, 0.14], [0.0, 0.1, 0.195], [0.16, 0.112, 0.2], [0.19, 0.1, 0.17]].map(([h, ru, rv]) => ({ p: [x + sx * 0.002, 1.365 - h, 0.24], ru, rv, w: W })), { u: X, v: Z, seg: 10, sub: 2, col: (px, y) => (y < 1.2 ? LEA2 : LEA3) });
    for (const dz of [-0.09, 0.09]) { box(0.112, 1.2, 0.24 + dz, 0.006, 0.12, 0.014, LEA2); box(0.12, 1.14, 0.24 + dz, 0.005, 0.02, 0.02, BRASS); }
    strap(K, [sx * 0.2, 1.68, 0.2], [x, 1.37, 0.2], 0.02, LEA2, W, W); strap(K, [sx * 0.2, 1.69, 0.3], [x, 1.37, 0.3], 0.02, LEA2, W, W); }
  { const W = ['back', 0.4, 'loin', 0.6], r = tz(0.4), y = r.p[1] + r.rv + 0.12; hull(K, [[-0.36, 0.08], [-0.35, 0.115], [-0.2, 0.122], [0, 0.118], [0.2, 0.122], [0.35, 0.115], [0.36, 0.08]].map(([x, q]) => ({ p: [x, y - Math.abs(x) * 0.12, 0.4], ru: q, rv: q, w: W })), { u: Y, v: Z, seg: 10, sub: 2, col: (x) => (Math.abs(x) > 0.355 ? 0x8d8268 : 0xa3916c) });
    for (const x of [-0.2, 0.2]) { const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = 0.13, yy = y - Math.abs(x) * 0.12; strap(K, [x, yy + Math.cos(a) * q, 0.4 + Math.sin(a) * q], [x, yy + Math.cos(b) * q, 0.4 + Math.sin(b) * q], 0.013, LEA2, W, W); } } }
  /* the bridle: a noseband, a cheek strap, the crown behind the ears, a brow band; no bit. The reins from a ring on the noseband */
  const ht = (t) => ringAt(head.map((q) => ({ ...q, t: q.k * HL })), 't', t), hs = (t0, t1) => (q) => ht(t0 + (t1 - t0) * q);
  band(K, hs(0.53, 0.575), 0, TAU, 0.012, LEA2, X, HV, { na: 16, nq: 1 }); band(K, hs(0.09, 0.125), -0.6, Math.PI + 0.6, 0.02, LEA2, X, HV, { na: 14, nq: 1 }); band(K, hs(0.1, 0.13), Math.PI + 0.6, TAU - 0.6, 0.02, LEA2, X, HV, { na: 8, nq: 1 });
  for (const sx of [1, -1]) {
    const side = (t, f) => { const r = ht(t); return [sx * (r.ru + 0.014) * Math.sqrt(Math.max(0, 1 - (f / (f < 0 ? r.rvF : r.rv)) ** 2)), r.p[1] + HV[1] * f, r.p[2] + HV[2] * f]; };
    const ring = side(0.55, -0.05); strap(K, side(0.11, -0.05), side(0.33, -0.1), 0.013, LEA2, H, H); strap(K, side(0.33, -0.1), ring, 0.013, LEA2, H, H); K.ellipsoid(ring, [0.01, 0.026, 0.026], BRASS, H, { ws: 8, hs: 4 });
    const path = [ring, [sx * 0.25, 1.5, -1.02], [sx * 0.3, 1.5, -0.8], [sx * 0.24, 1.64, -0.56], [sx * 0.07, 1.84, -0.36]], ws = [H, ['neck2', 0.6, 'head', 0.4], ['neck1', 1], ['chest', 1], SW];
    for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], n = 3; for (let j = 0; j < n; j++) { const q = (t) => [0, 1, 2].map((k) => lerp(a[k], b[k], t) - (k === 1 ? 0.02 * Math.sin(t * Math.PI) : 0)); strap(K, q(j / n), q((j + 1) / n), 0.009, LEA, j < n / 2 ? ws[i] : ws[i + 1], (j + 1) < n / 2 ? ws[i] : ws[i + 1]); } }
  }
  const tgeo = K.geometry(), tack = new THREE.SkinnedMesh(tgeo, bodyMaterial());
  tack.bind(skeleton, mesh.bindMatrix); tack.castShadow = true; tack.frustumCulled = false; tack.visible = !!o.tack;
  const root = new THREE.Group(); root.add(mesh); root.add(tack); root.rotation.order = 'YXZ'; root.scale.setScalar(size);
  return { root, mesh, tack, bones: skel.bones, list: skel.list, rest: skel.rest, tris: geo.index.count / 3, tackTris: tgeo.index.count / 3, coat: c, size };
}
