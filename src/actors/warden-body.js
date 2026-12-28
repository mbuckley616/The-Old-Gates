/* global THREE */
// Three Wardens, for Michael to choose from (Session 3832): what stands at the wind gate's door. One fight, one skeleton, three bodies.
//   harness   a dead king's armour with nobody in it: the gate's light has it on
//   masonry   the gate's own stones, standing in the shape of a man about a hole; they part as he swings
//   taken     a knight who stood here too long: his left side has gone to stone, and the script has run up into him from the floor
// Shapes only. The fight (reach, timing, hit volumes, health) is his row in foes.js and wardenchain.js.
import { Work, K, AX, lerp, sat, sm, gs, hsh, add, table, wT, wHem, bodyOf } from './warden-kit.js';

const D = Math.PI / 180, IRON = 0x62656f, DARK = 0x3a3b42, BRONZE = 0x9c7a46, STONE = 0x7f8184, PALE = 0x9c9c99, CLOTH = 0x6a2a2c;
const ordArm = (p) => (p[1] < 0.97 ? 0.62 : 0.45 + (1.45 - p[1]) * 0.34), ordLeg = (p) => sat(p[1]) * 0.3;
const RL = [['R', 1], ['L', -1]];

/* a face, as how far it stands out: X −1 to 1 across it, Y 0 the chin and 1 the brow's top. Nobody's: long, level, its eyes shut */
function visage(X, Y) {
  const ax = Math.abs(X), nose = gs(X, 0.12 + 0.07 * sm(0.62, 0.42, Y)) * sm(0.36, 0.42, Y) * (1 - 0.55 * sm(0.5, 0.76, Y)) * sm(0.86, 0.72, Y);
  const brow = gs(Y - 0.735 + 0.05 * ax * ax, 0.05) * sm(0.95, 0.6, ax), socket = gs(ax - 0.42, 0.2) * gs(Y - 0.64, 0.075), lid = gs(ax - 0.42, 0.15) * gs(Y - 0.635, 0.04), slit = gs(Y - 0.615, 0.01) * sm(0.62, 0.52, Math.abs(ax - 0.42) + 0.35);
  const lip = gs(X, 0.26) * (gs(Y - 0.285, 0.025) + gs(Y - 0.225, 0.028)) - gs(X, 0.32) * gs(Y - 0.256, 0.01) * 1.2, chin = gs(X, 0.22) * gs(Y - 0.08, 0.07), cheek = gs(ax - 0.62, 0.2) * gs(Y - 0.5, 0.09), hollow = gs(ax - 0.6, 0.18) * gs(Y - 0.3, 0.12);
  return 1.0 * nose + 0.42 * brow - 0.5 * socket + 0.34 * lid - 0.2 * slit + 0.2 * lip + 0.32 * chin + 0.2 * cheek - 0.26 * hollow;
}
const dim = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

/* a hand shut round the shaft, which runs along z through (x, 0.82, −0.005): four fingers, a thumb, the back of it, the wrist */
function fist(W, side, sx, o = {}) {
  const x = sx * AX, w = ['hand' + side, 1], R = o.R || 0.03, r = o.r || 0.0165, c = o.c || DARK, k = o.k ?? K.iron, y = 0.82, z0 = -0.005;
  for (let i = 0; i < 4; i++) { const z = z0 + (i - 1.5) * r * 1.95, pts = [], n = 9; for (let j = 0; j <= n; j++) { const a = lerp(28, -205, j / n) * D, q = R + r * 0.8; pts.push([x + sx * Math.cos(a) * q, y + Math.sin(a) * q, z]); } W.rod(pts, (t) => r * (1 - 0.22 * t) * (1 + 0.16 * gs(t - 0.33, 0.06) + 0.16 * gs(t - 0.66, 0.06)), { c: hsh(i, 3) > 0.5 ? c : dim(c, 0.9), w, k, seg: 7 });
    if (o.plates) for (const [a0, a1] of [[30, -30], [-42, -92]]) W.sheet(4, 3, (u, v) => { const a = lerp(a0, a1, u) * D, b = (v - 0.5) * 2, q = R + r * 1.95 - 0.004 * b * b; return [x + sx * Math.cos(a) * q, y + Math.sin(a) * q, z + b * r * 0.92]; }, { c: o.plates, w, k: K.iron, t: 0.004, out: [x, y, z] }); }
  W.rod([[x - sx * 0.03, 0.885, z0 + 0.02], [x - sx * 0.052, 0.868, z0 - 0.02], [x - sx * 0.05, 0.852, z0 - 0.052], [x - sx * 0.03, 0.846, z0 - 0.078]], [r * 1.05, r * 1.15, r * 1.05, r * 0.8], { c, w, k, seg: 7 });
  W.brick([x + sx * 0.004, 0.878, z0 + 0.002], [0.04, 0.036, 0.054], { c, w, k, ch: 0.014, tap: 0.8 });
  if (o.back) W.sheet(6, 5, (u, v) => { const b = (u - 0.5) * 2, a = lerp(75, -8, v) * D, q = lerp(0.05, R + r * 2.2, sm(0, 0.7, v)) - 0.012 * b * b; return [x + sx * (Math.cos(a) * q + 0.012), lerp(0.93, y + Math.sin(a) * q * 0.9 + 0.012, v), z0 + b * lerp(0.05, 0.064, v)]; }, { c: o.back, w, k: K.iron, t: 0.005, lip: { r: 0.0045, c: o.trim || o.back }, out: [x, 0.87, z0] });
}
/* a plate round a limb: centre line x, from y0 to y1, its half widths by a table of rows [t, side, front, back]; from one angle to another (0 is the front) */
function plate(W, x, y0, y1, T, a0, a1, o) {
  const wrap = Math.abs(a1 - a0) >= 360; return W.sheet(o.nu || 12, o.nv || 6, (u, v) => { const [a, f, b, cx = 0, cz = 0] = table(T, v), p = lerp(a0, a1, wrap ? u : u) * D, cs = Math.cos(p), sn = Math.sin(p), keel = (o.keel || 0) * gs(Math.atan2(sn, cs), 0.22); return [x + cx + sn * a, lerp(y0, y1, v) + (o.sag || 0) * cs, cz - cs * (cs > 0 ? f : b) - keel]; }, { t: 0.007, out: (p) => [x, p[1], 0], uv: (u, v, p) => [p[1], (u - 0.5) * Math.abs(a1 - a0) * D * T[0][1]], ...o });
}
const rivets = (W, pts, r, c, w) => { for (const p of pts) W.ball(p, [r, r, r], { nu: 5, nv: 3, c, w, k: K.iron }); };

/* ---- 1. the harness ------------------------------------------------------------------------------------------------ */
export function harness() {
  const W = new Work(); const CH = ['chest', 1], HD = ['head', 1], HP = ['hips', 1];
  /* the light he is: a column up the middle, and through each joint */
  W.ord = (p) => sat(p[1] / 2) * 0.72;
  const col = [[0.92, 0.07, 0.05], [1.0, 0.1, 0.07], [1.1, 0.085, 0.06], [1.2, 0.12, 0.085], [1.42, 0.13, 0.09], [1.52, 0.06, 0.055], [1.62, 0.055, 0.05], [1.8, 0.06, 0.06]];
  W.sheet(14, 24, (u, v) => { const y = lerp(0.92, 1.8, v), [a, b] = table(col, y), q = u * Math.PI * 2; return [Math.sin(q) * a, y, -Math.cos(q) * b]; }, { wrap: true, k: K.light, c: 0xffffff, w: (p) => (p[1] > 1.5 ? HD : wT(p[1])), out: (p) => [0, p[1], 0], uv: (u, v) => [u * 2, v * 3] });
  /* the breast and the back: a keel before, deep in the chest, narrow at the waist */
  const TR = [[1.125, 0.168, 0.128, 0.12], [1.2, 0.2, 0.158, 0.14], [1.29, 0.252, 0.196, 0.166], [1.37, 0.276, 0.2, 0.178], [1.44, 0.25, 0.166, 0.165], [1.49, 0.178, 0.12, 0.135]];
  const trunk = (y, a, off = 0) => { const [x, f, b] = table(TR, y), cs = Math.cos(a), sn = Math.sin(a); return [sn * (x + off), y, -cs * ((cs > 0 ? f : b) + off) - 0.024 * gs(a, 0.16) * sm(1.1, 1.3, y)]; };
  const arcK = (u, v, p) => (p ? p : 0);
  W.sheet(36, 12, (u, v) => trunk(lerp(1.125, 1.49, v), (u - 0.5) * Math.PI * 2), { wrap: true, c: (p, u, v) => dim(IRON, 0.75 + 0.35 * v), w: CH, k: K.iron, t: 0.01, lip: { r: 0.009, c: BRONZE }, out: (p) => [0, p[1], 0] });
  /* the gate cut into the breast: arches one in another about a door, bronze laid on iron and script between them */
  for (const [r0, r1] of [[0.045, 0.078], [0.1, 0.133], [0.155, 0.188]]) W.sheet(26, 2, (u, v) => { const t = lerp(-0.25, 1.25, u), r = lerp(r0, r1, v), a = t * Math.PI, X = t < 0 ? r : t > 1 ? -r : Math.cos(a) * r, Y = 1.3 + (t < 0 ? t * 0.36 : t > 1 ? (1 - t) * 0.36 : Math.sin(a) * r * 0.9); return trunk(Y, Math.asin(Math.max(-0.98, Math.min(0.98, X / table(TR, Y)[0]))), 0.006); }, { c: 0x6d6a66, w: CH, k: K.etched, t: 0.006, lip: { r: 0.0035, c: BRONZE, on: 'tb' }, out: [0, 1.3, 0], uv: (u, v) => [u * 1.5 * Math.PI * r1, v * (r1 - r0)] });
  /* the gorget, high and open: he has no neck to guard */
  W.sheet(28, 5, (u, v) => { const a = u * Math.PI * 2, r = lerp(0.17, 0.115, sm(0, 0.55, v)) + 0.045 * sm(0.55, 1, v), y = 1.462 + v * 0.115 + 0.022 * v * Math.cos(a + Math.PI); return [Math.sin(a) * r * 1.12, y, -Math.cos(a) * r]; }, { wrap: true, c: IRON, w: CH, t: 0.008, lip: { r: 0.0075, c: BRONZE }, out: (p) => [0, p[1], 0] });
  /* shoulders: four lames each; on his left the highest is a broken ring of the gate, worn as a guard */
  for (const [s, sx] of RL) {
    const big = sx < 0 ? 1.16 : 1; for (let q = 0; q < 4; q++) { const r = [0.178, 0.186, 0.176, 0.158][q] * big, a0 = [-48, 6, 46, 82][q], a1 = [22, 56, 94, 132][q], cx = 0.268; W.off = [sx * 0.03, 0.036 - 0.014 * q, 0]; const w = ['arm' + s, [0.35, 0.55, 0.8, 1][q], 'chest', [0.65, 0.45, 0.2, 0.001][q]];
      W.sheet(14, 5, (u, v) => { const ps = lerp(-84, 84, u) * D, th = lerp(a0, a1, v) * D, fl = r + 0.012 * v * v; return [sx * (cx + Math.sin(th) * Math.cos(ps) * fl), 1.418 + Math.cos(th) * Math.cos(ps * 0.86) * fl * 0.88, Math.sin(ps) * fl * 0.98]; }, { c: dim(IRON, 1.1 - q * 0.08), w, t: 0.009, lip: { r: 0.0065, c: BRONZE, on: 'blr' }, out: [sx * cx, 1.4, 0], uv: (u, v) => [u * 0.5, v * 0.13] });
      if (q === 1) rivets(W, [-50, -25, 0, 25, 50].map((ps) => [sx * (cx + Math.sin(0.35) * Math.cos(ps * D) * r * 1.03), 1.418 + Math.cos(0.35) * Math.cos(ps * D * 0.86) * r * 0.91, Math.sin(ps * D) * r]), 0.0085, BRONZE, w); } W.off = [0, 0, 0];
    const x = sx * AX, w = ['arm' + s, 1], f = ['fore' + s, 1]; W.ord = ordArm;
    for (const [y0, y1, r] of [[1.4, 1.05, 0.046], [1.2, 0.89, 0.042]]) W.sheet(8, 5, (u, v) => { const a = u * Math.PI * 2; return [x + Math.sin(a) * r, lerp(y0, y1, v), -Math.cos(a) * r]; }, { wrap: true, k: K.light, c: 0xffffff, w: (p) => (p[1] > 1.21 ? w : p[1] < 1.1 ? f : ['arm' + s, sm(1.1, 1.21, p[1]) + 0.001, 'fore' + s, 1.001 - sm(1.1, 1.21, p[1])]), out: (p) => [x, p[1], 0], uv: (u, v) => [u, v] });
    plate(W, x, 1.35, 1.205, [[0, 0.064, 0.066, 0.066], [1, 0.07, 0.072, 0.07]], 0, 360, { wrap: true, c: DARK, w, lip: { r: 0.005, c: BRONZE } });
    /* the elbow: a cop with a wing */
    W.sheet(12, 6, (u, v) => { const a = u * Math.PI * 2, q = v * 1.5, wing = 1 + 0.75 * gs(Math.cos(a) * sx - 1, 0.5); return [x + sx * 0.012 + Math.cos(a) * Math.sin(q) * 0.066 * (Math.cos(a) * sx > 0 ? wing : 1), 1.155 + Math.sin(a) * Math.sin(q) * 0.068, 0.012 + Math.cos(q) * 0.078]; }, { wrap: true, c: IRON, w: ['fore' + s, 0.5, 'arm' + s, 0.5], t: 0.007, lip: { r: 0.0055, c: BRONZE, on: 'b' }, out: [x, 1.155, 0] });
    /* the vambrace flares to the wrist, a band of script down its outer side */
    plate(W, x, 1.115, 0.915, [[0, 0.07, 0.076, 0.07], [0.35, 0.066, 0.07, 0.066], [0.75, 0.056, 0.058, 0.056], [1, 0.076, 0.078, 0.076]], 0, 360, { wrap: true, nu: 16, c: IRON, w: f, lip: { r: 0.006, c: BRONZE }, k: (p) => K.iron });
    W.sheet(3, 7, (u, v) => { const [a, fr] = table([[0, 0.07, 0.076], [0.35, 0.066, 0.07], [0.75, 0.056, 0.058], [1, 0.076, 0.078]], lerp(0.08, 0.86, v)), q = (u - 0.5) * 0.9; return [x + sx * Math.cos(q) * (a + 0.004), lerp(1.099, 0.943, v), Math.sin(q) * (fr + 0.004)]; }, { c: 0x6d6a66, w: f, k: K.etched, t: 0.004, out: [x, 1.0, 0], uv: (u, v) => [v * 0.17, u * 0.055] });
    fist(W, s, sx, { c: DARK, plates: IRON, back: IRON, trim: BRONZE });
    W.ord = ordLeg;
    /* the legs: cuisse, knee, greave, a pointed foot in lames */
    const lx = sx * 0.095, X = sx * 0.118, th = ['thigh' + s, 1], sh = ['shin' + s, 1], ft = ['foot' + s, 1], tt = ['toe' + s, 1];
    W.sheet(8, 8, (u, v) => { const a = u * Math.PI * 2, y = lerp(0.96, 0.08, v), r = lerp(0.062, 0.036, v); return [lx + Math.sin(a) * r, y, -Math.cos(a) * r]; }, { wrap: true, k: K.light, c: 0xffffff, w: (p) => (p[1] > 0.56 ? th : p[1] < 0.46 ? sh : ['thigh' + s, sm(0.46, 0.56, p[1]) + 0.001, 'shin' + s, 1.001 - sm(0.46, 0.56, p[1])]), out: (p) => [lx, p[1], 0], uv: (u, v) => [u, v * 2] });
    plate(W, X, 0.9, 0.585, [[0, 0.112, 0.122, 0.112], [0.5, 0.108, 0.122, 0.106], [1, 0.09, 0.1, 0.088]], 0, 360, { wrap: true, nu: 16, c: IRON, w: th, lip: { r: 0.006, c: BRONZE }, keel: 0.012 });
    for (const q of [0, 1, 2]) W.sheet(12, 4, (u, v) => { const a = lerp(-100, 100, u) * D, y = [0.595, 0.545, 0.492][q] - v * 0.062, r = [0.095, 0.104, 0.095][q] + 0.006 * v; return [X + Math.sin(a) * r, y + 0.012 * Math.cos(a), -Math.cos(a) * r * 1.08 - (q === 1 ? 0.024 * gs(a, 0.35) : 0.008 * gs(a, 0.3))]; }, { c: dim(IRON, q === 1 ? 1.1 : 0.85), w: ['thigh' + s, [0.8, 0.5, 0.2][q], 'shin' + s, [0.2, 0.5, 0.8][q]], t: 0.007, lip: { r: 0.005, c: BRONZE, on: 'b' }, out: [X, 0.52, 0] });
    plate(W, X, 0.455, 0.12, [[0, 0.09, 0.098, 0.09], [0.3, 0.092, 0.098, 0.102], [0.75, 0.066, 0.074, 0.07], [1, 0.08, 0.09, 0.08]], 0, 360, { wrap: true, nu: 16, nv: 8, c: IRON, w: sh, lip: { r: 0.006, c: BRONZE }, keel: 0.018 });
    for (let q = 0; q < 5; q++) { const z0 = 0.07 - q * 0.062, z1 = z0 - 0.08; W.sheet(10, 3, (u, v) => { const a = lerp(-100, 100, u) * D, z = lerp(z0, z1, v), g = sat((0.09 - z) / 0.34), hw = lerp(0.062, 0.074, sm(0, 0.5, g)) * (1 - 0.72 * sm(0.62, 1, g)), h = lerp(0.105, 0.03, sm(0, 0.95, g)); return [X + Math.sin(a) * hw, Math.max(0.006, 0.012 + Math.cos(a) * h + 0.004 * v), z]; }, { c: dim(IRON, 0.85 + 0.05 * q), w: q > 2 ? tt : ft, t: 0.006, lip: { r: 0.004, c: BRONZE, on: 't' }, out: [X, 0, -0.03] }); }
    W.brick([X, 0.014, -0.05], [0.062, 0.013, 0.13], { c: DARK, k: K.iron, w: ft, ch: 0.006 });
    W.ord = (p) => sat(p[1] / 2) * 0.72;
    W.off = [sx * 0.03, 0.006, -0.03];   /* the tasset over each thigh */
    W.sheet(8, 6, (u, v) => { const a = lerp(8, 92, u) * D, r = lerp(0.172, 0.232, v), y = lerp(0.965, 0.66 + 0.07 * Math.abs(u - 0.5) * 2, v); return [sx * Math.sin(a) * r * 1.06, y, -Math.cos(a) * r * 0.86]; }, { c: IRON, w: ['thigh' + s, 0.6, 'hips', 0.4], t: 0.008, lip: { r: 0.007, c: BRONZE }, out: [0, 0.85, 0.05] }); W.off = [0, 0, 0];
  }
  /* the waist is open, and the light shows between the breast and the belt; mail hangs into it in rags */
  W.sheet(26, 5, (u, v) => { const a = u * Math.PI * 2, r = lerp(0.158, 0.146, v); return [Math.sin(a) * r, lerp(1.15, 1.03, v), -Math.cos(a) * r * 0.76]; }, { wrap: true, k: K.mail, c: 0x5a5c62, w: (p) => wT(p[1]), out: (p) => [0, p[1], 0], keep: (u, v) => v < 0.25 + 0.75 * hsh(Math.floor(u * 9), 5, 3) * (Math.cos(u * 6.28) > 0.2 ? 0.55 : 1), uv: (u, v) => [u * 0.85, v * 0.13] });
  for (let q = 0; q < 3; q++) W.sheet(26, 2, (u, v) => { const a = u * Math.PI * 2, r = 0.158 + q * 0.012 + 0.012 * v; return [Math.sin(a) * r * 1.06, 1.045 - q * 0.042 - v * 0.05, -Math.cos(a) * r * 0.84]; }, { wrap: true, c: dim(IRON, 0.95 - 0.07 * q), w: HP, t: 0.007, lip: { r: 0.006, c: BRONZE, on: 'b' }, out: (p) => [0, p[1], 0] });
  /* what is left of his surcoat, before and behind, and of his cloak */
  const rag = (a0, a1, y0, y1, r0, r1, sd, o = {}) => W.sheet(18, 14, (u, v) => { const a = lerp(a0, a1, u) * D, y = lerp(y0, y1, v), r = lerp(r0, r1, v) + 0.014 * Math.sin(u * 23 + sd) * (0.3 + v) + 0.008 * Math.sin(u * 41 + v * 5); return [Math.sin(a) * r * 1.1, y, -Math.cos(a) * r]; }, { c: (p, u, v) => dim(CLOTH, 1.15 - 0.6 * v + 0.2 * hsh(Math.floor(u * 18), 1, sd)), k: K.cloth, w: wHem, out: [0, 0.7, 0], keep: (u, v) => v < 0.62 + 0.38 * hsh(Math.floor(u * 9), 2, sd) + 0.1 * hsh(Math.floor(u * 18), 3, sd) && !(hsh(Math.floor(u * 18), Math.floor(v * 14), sd) < 0.05 && v > 0.3), ...o });
  rag(-26, 26, 0.95, 0.3, 0.15, 0.2, 3); rag(120, 240, 0.97, 0.22, 0.17, 0.25, 7);
  W.sheet(26, 26, (u, v) => { const X = (u - 0.5) * 2, y = lerp(1.5, 0.16, v), hw = lerp(0.24, 0.36, sm(0, 1, v)), z = lerp(0.15, 0.26, sm(0, 0.35, v)) + 0.05 * v - 0.09 * X * X * (1 - 0.4 * v) + 0.02 * Math.sin(u * 27) * (0.25 + v) + 0.012 * Math.sin(u * 53 + v * 6) * v; return [X * hw, y, z]; }, { c: (p, u, v) => dim(CLOTH, 1.1 - 0.62 * v + 0.22 * hsh(Math.floor(u * 26), 1, 5)), k: K.cloth, w: (p) => { const k = sm(1.25, 0.7, p[1]); return ['chest', 1.001 - k, 'hips', k + 0.001]; }, out: [0, 1, -1], keep: (u, v) => v < 0.55 + 0.45 * hsh(Math.floor(u * 9), 6, 11) + 0.08 * hsh(Math.floor(u * 26), 2, 4) && !(hsh(Math.floor(u * 26), Math.floor(v * 26), 2) < 0.03 && v > 0.25) });
  /* the helm: no face, a door. One tall slit, arch inside arch about it; and over it the broken rings of the gate for a crown */
  W.ord = (p) => 0.6 + 0.12 * sat((p[1] - 1.5) / 0.6);
  const HT = [[1.545, 0.092, 0.125, 0.088], [1.6, 0.104, 0.137, 0.108], [1.69, 0.112, 0.138, 0.124], [1.78, 0.111, 0.126, 0.126], [1.85, 0.095, 0.102, 0.11], [1.9, 0.064, 0.066, 0.076], [1.925, 0.012, 0.012, 0.014]];
  const hp = (a, y, off = 0) => { const [x, f, b] = table(HT, y), cs = Math.cos(a), sn = Math.sin(a); return [sn * (x + off), y, -cs * ((cs > 0 ? f : b) + off) - 0.03 * gs(a, 0.3) * sm(1.93, 1.8, y)]; };
  const sl = 5.2, U = [-180, -150, -120, -95, -75, -58, -44, -32, -22, -13, -sl, sl, 13, 22, 32, 44, 58, 75, 95, 120, 150, 180].map((a) => (a + 180) / 360), Vv = [1.545, 1.572, 1.6, 1.645, 1.69, 1.735, 1.775, 1.8, 1.84, 1.87, 1.9, 1.915, 1.925].map((y) => (y - 1.545) / 0.38);
  W.sheet(0, 0, (u, v) => hp((u * 360 - 180) * D, 1.545 + v * 0.38), { us: U, vs: Vv, wrap: true, c: IRON, w: HD, t: 0.012, lip: { r: 0.008, c: BRONZE, on: 't' }, out: [0, 1.7, 0], keep: (u, v) => !(Math.abs(u * 360 - 180) < sl && v > 0.08 && v < 0.67) });
  W.sheet(2, 6, (u, v) => { const p = hp((u - 0.5) * 24 * D, lerp(1.56, 1.81, v), -0.03); return p; }, { k: K.light, c: 0xffffff, w: HD, out: [0, 1.7, 0], uv: (u, v) => [0.3 + u * 0.2, v], o: 0.7 });
  for (const [r, th, kk] of [[0.02, 0.006, 0], [0.043, 0.0065, 0], [0.068, 0.0075, 0], [0.094, 0.008, 0]]) { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * 1.8 - 0.4, X = t < 0 ? r : t > 1 ? -r : Math.cos(t * Math.PI) * r, Y = 1.775 + (t < 0 ? t * 0.5 : t > 1 ? (1 - t) * 0.5 : Math.sin(t * Math.PI) * r * 1.02), a = Math.asin(Math.max(-0.95, Math.min(0.95, X / table(HT, Y)[0]))); if (Y > 1.553) pts.push(hp(a, Y, 0.003)); } W.rod(pts, th, { c: BRONZE, w: HD, seg: 6 }); }
  for (const [r0, r1, a0, a1, z] of [[0.2, 0.236, -6, 87, 0.03], [0.2, 0.236, 93, 172, 0.03], [0.262, 0.304, 34, 87, 0.05], [0.262, 0.304, 93, 186, 0.05], [0.262, 0.304, 18, 28, 0.05], [0.332, 0.38, 62, 87, 0.07], [0.332, 0.38, 93, 146, 0.07], [0.332, 0.38, 152, 158, 0.07], [0.332, 0.38, 47, 55, 0.07]]) { const cm = (a0 + a1) / 2 * D; W.off = [Math.cos(cm) * 0.16 * (r0 - 0.06), Math.sin(cm) * 0.16 * (r0 - 0.06), 0.02]; W.arc([0, 1.735, z], r0, r1, a0, a1, 0.013, { c: 0x5c4a30, k: K.iron, kc: K.etched, cut: 'fb', w: HD, ch: 0.005, jag: 0.022, seed: r0 * 1000 + a0, m: 0.72, sunk: 0.004 }); } W.off = [0, 0, 0];
  /* the maul: a drum of the gate's own pillar in an iron cage */
  const H = new Work(false); H.ord = (p) => 0.78 + 0.2 * sat((-p[2] - 0.2) / 1.2);
  H.rod([[0, 0, 0.36], [0, 0, 0.33], [0, 0, 0.1], [0, 0, -0.5], [0, 0, -0.9]], [0.024, 0.03, 0.028, 0.03, 0.034], { c: 0x3a3026, k: K.plain, seg: 9 }); for (const z of [0.34, 0.14, -0.16, -0.3, -0.62, -0.84]) H.rod([[0, 0, z + 0.018], [0, 0, z - 0.018]], 0.04, { c: BRONZE, seg: 10 }); H.ball([0, 0, 0.375], [0.045, 0.045, 0.05], { c: IRON, k: K.iron, nu: 8, nv: 6 });
  headDrum(H); return bodyOf(W, H, { name: 'harness', opens: true });
}
/* a length of an eight-sided pillar across nothing: it lies along the shaft, banded, its end broken where it was torn from the wall */
function headDrum(H) {
  const n = 8, z0 = -0.9, z1 = -1.52; for (let q = 0; q < n; q++) { const a0 = (q / n) * 360, f = a0 * D, r = 0.105; H.block((a, b, t) => { const w = Math.tan(22.2 * D), R = r * (1 - 0.42 * (b + 1)) * (1 + 0.12 * sm(0.35, 1, t)), x = R, y = a * w * R; return [Math.cos(f) * x - Math.sin(f) * y, Math.sin(f) * x + Math.cos(f) * y, lerp(z0, z1, t)]; }, [r * 0.42, 0.04, 0.62], { c: q % 2 ? STONE : PALE, n: 3, ch: 0.006, cut: q % 2 ? '' : 'f', m: 0.74, jag: 0.05, seed: q + 2, sunk: 0.006 }); }
  for (const z of [-0.93, -1.2, -1.44]) H.sheet(8, 1, (u, v) => { const a = (u * 360 + 22.5) * D, r = (0.123 + 0.012 * sm(-1.1, -1.5, z)); return [Math.cos(a) * r, Math.sin(a) * r, z - (v - 0.5) * 0.05]; }, { wrap: true, c: IRON, t: 0.01, lip: { r: 0.006, c: BRONZE }, out: [0, 0, z] });
  for (const q of [0, 1, 2, 3]) { const a = (q * 90 + 45) * D, c = [Math.cos(a), Math.sin(a)]; H.rod([[c[0] * 0.05, c[1] * 0.05, -0.84], [c[0] * 0.123, c[1] * 0.123, -0.93], [c[0] * 0.127, c[1] * 0.127, -1.2], [c[0] * 0.134, c[1] * 0.134, -1.46]], 0.012, { c: IRON, seg: 6 }); }
}

/* ---- 2. the masonry ------------------------------------------------------------------------------------------------- */
export function masonry() {
  const W = new Work(), C = [0, 1.32, 0], CH = ['chest', 1], part = (x, y, z, k = 0.05) => { const l = Math.hypot(x, y, z) || 1; W.off = [x / l * k, y / l * k, z / l * k]; }, tone = (i) => dim(i % 3 ? STONE : PALE, 0.86 + 0.24 * hsh(i, 4, 1)), B = { ch: 0.012, jag: 0.02, chip: 0.02 };
  let n = 0; const next = () => ++n;
  /* the thread of air and light they hang on */
  const thread = (pts, r, w) => { W.off = [0, 0, 0]; W.rod(pts, r, { k: K.light, c: 0xffffff, w, seg: 7 }); };
  thread([[0, 0.94, 0], [0, 1.08, 0], [0, 1.2, 0]], 0.034, (p) => wT(p[1]));
  /* the trunk: rings about a hole, the gate's own shape. You see through him */
  const ring = (r0, r1, a0, a1, d, k, o = {}) => { const m = (a0 + a1) / 2 * D; part(Math.cos(m), Math.sin(m), 0, k); W.arc(C, r0, r1, a0, a1, d, { c: tone(next()), cut: 'fb', w: CH, seed: n, ...B, ...o }); };
  for (const a of [-88, 32, 152]) ring(0.062, 0.108, a + 3, a + 117, 0.1, 0.008, { m: 0.62, jag: 0 });
  for (const [a, b] of [[-62, -12], [-9, 40], [43, 87], [93, 137], [140, 189], [192, 242]]) ring(0.116, 0.198, a, b, 0.135, 0.022);
  for (const [a, b] of [[-34, -2], [1, 33], [36, 64], [116, 144], [147, 179], [182, 214]]) ring(0.207, 0.298, a, b, 0.118, 0.04);
  W.off = [0, 0, 0]; W.ball(C, [0.036, 0.036, 0.036], { k: K.light, c: 0xffffff, w: CH, nu: 12, nv: 8 });
  /* behind his head the outer rings go on, broken, standing off him in the air */
  const F = [0, 1.32, 0.19], fan = (r0, r1, a0, a1, d, k) => { const m = (a0 + a1) / 2 * D; part(Math.cos(m), Math.sin(m), 0.25, k); W.arc(F, r0, r1, a0, a1, d, { c: tone(next()), cut: 'fb', w: CH, seed: n, ch: 0.01, jag: 0.045, dish: 0.12, m: 0.74 }); };
  fan(0.35, 0.45, 18, 62, 0.05, 0.05); fan(0.35, 0.45, 65, 104, 0.05, 0.05); fan(0.35, 0.45, 111, 119, 0.045, 0.09); fan(0.35, 0.45, 128, 163, 0.05, 0.05); fan(0.48, 0.6, 31, 74, 0.045, 0.09); fan(0.48, 0.6, 79, 88, 0.04, 0.14); fan(0.48, 0.6, 143, 158, 0.04, 0.1); fan(0.64, 0.76, 47, 63, 0.04, 0.14); fan(0.64, 0.75, 68, 72, 0.034, 0.2);
  /* the waist, three courses; the hips, a keystone hung point down */
  part(0, -1, 0, 0.02); W.brick([0, 1.128, 0.004], [0.082, 0.026, 0.078], { c: tone(next()), w: ['spine', 0.7, 'chest', 0.3], seed: n, ...B, jag: 0 }); part(0, -1, 0, 0.01); W.brick([0, 1.062, 0.004], [0.1, 0.028, 0.088], { c: tone(next()), w: ['spine', 0.5, 'hips', 0.5], seed: n, ...B, jag: 0 });
  part(0, -1, 0, 0.0); W.brick([0, 0.945, 0], [0.088, 0.077, 0.095], { c: tone(next()), w: ['hips', 1], cut: 'fb', tap: 1.75, tapz: 1.15, seed: n, ...B, n: 2 });
  /* an apron of three hung stones before him, as the slabs hang over the Door */
  for (const [x, h, k] of [[0, 0.15, 0.02], [0.085, 0.1, 0.04], [-0.085, 0.115, 0.04]]) { part(x, -1, -0.8, k); W.brick([x, 0.85 - h, -0.135], [0.037, h, 0.016], { c: tone(next()), w: ['hips', 0.7, 'thighR', x > -0.01 ? 0.15 : 0.001, 'thighL', x < 0.01 ? 0.15 : 0.001], cut: 'f', seed: n, ch: 0.007, jag: 0.03, tap: 1.12, n: 2 }); }
  for (const [s, sx] of RL) {
    const x = sx * AX, a = ['arm' + s, 1], f = ['fore' + s, 1], h = ['hand' + s, 1]; W.ord = ordArm;
    thread([[x, 1.4, 0], [x, 1.155, 0]], 0.03, a); thread([[x, 1.155, 0], [x, 0.9, 0]], 0.028, f);
    /* the shoulder: one great arch stone, higher on his right, where the maul is */
    const up = sx > 0 ? 1.12 : 0.96; part(sx, 0.7, 0, 0.05); W.block((p, q, t) => { const th = lerp(118, -14, t) * D, r = 0.07 + 0.09 * up * (q * -0.5 + 0.5) + 0.03; return [sx * (0.285 + Math.cos(th) * r * 1.05), 1.44 + Math.sin(th) * r * up, p * (0.118 - 0.02 * t)]; }, [0.115, 0.045, 0.32], { c: tone(next()), w: ['arm' + s, 0.75, 'chest', 0.25], cut: 'f', n: 5, seed: n, ...B });
    part(sx, -0.2, 0, 0.022); W.brick([x + sx * 0.012, 1.318, 0], [0.062, 0.052, 0.07], { c: tone(next()), w: a, seed: n, ...B, tap: 1.05 }); part(sx, 0, 0, 0.03); W.brick([x + sx * 0.006, 1.224, 0], [0.056, 0.034, 0.063], { c: tone(next()), w: a, seed: n, ...B });
    part(0, 0, 1, 0.03); W.brick([x, 1.156, 0.014], [0.05, 0.027, 0.062], { c: tone(next()), w: ['arm' + s, 0.4, 'fore' + s, 0.6], seed: n, ...B, jag: 0 });
    part(sx, 0, 0.3, 0.035); W.brick([x + sx * 0.012, 1.058, 0.003], [0.07, 0.062, 0.08], { c: tone(next()), w: f, cut: 'fb', seed: n, ...B, tap: 0.86, n: 2 }); part(sx, 0, 0, 0.028); W.brick([x + sx * 0.008, 0.952, 0], [0.075, 0.036, 0.08], { c: tone(next()), w: f, seed: n, ...B, tap: 0.9 });
    /* the hand: a palm stone and four fingers of three stones each, shut on the shaft */
    part(sx, 0, 0, 0.004); W.brick([x + sx * 0.012, 0.88, -0.004], [0.052, 0.03, 0.068], { c: tone(next()), w: h, seed: n, ...B, jag: 0 });
    for (let i = 0; i < 4; i++) for (const [d0, d1, r] of [[32, -40, 0.021], [-46, -118, 0.02], [-124, -196, 0.018]]) { const z = -0.005 + (i - 1.5) * 0.0345; W.off = [0, 0, 0]; W.block((p, q, t) => { const th = lerp(d0, d1, t) * D, R = 0.034 + r * (1 - q); return [x + sx * Math.cos(th) * R, 0.82 + Math.sin(th) * R, z + p * 0.0158]; }, [0.0158, r, 0.06], { c: tone(next()), w: h, n: 2, ch: 0.005 }); }
    W.off = [0, 0, 0]; W.brick([x - sx * 0.052, 0.858, -0.05], [0.017, 0.018, 0.042], { c: tone(next()), w: h, ch: 0.006, rot: [0.25, 0, 0] });
    /* the legs: pillars, their drums a finger apart */
    W.ord = ordLeg; const X = sx * 0.112, t = ['thigh' + s, 1], sh = ['shin' + s, 1], ft = ['foot' + s, 1];
    thread([[X, 0.93, 0], [X, 0.51, 0]], 0.036, t); thread([[X, 0.51, 0], [X, 0.09, 0]], 0.034, sh);
    part(sx, 0.2, 0, 0.03); W.brick([X + sx * 0.012, 0.8, 0], [0.074, 0.074, 0.084], { c: tone(next()), w: t, cut: sx > 0 ? 'f' : '', seed: n, ...B, tap: 1.16, n: 2 }); part(sx, 0, 0, 0.022); W.brick([X + sx * 0.004, 0.655, 0], [0.07, 0.055, 0.079], { c: tone(next()), w: t, seed: n, ...B, tap: 1.06 });
    part(0, 0, -1, 0.026); W.brick([X, 0.528, -0.016], [0.062, 0.052, 0.078], { c: tone(next()), w: ['thigh' + s, 0.5, 'shin' + s, 0.5], seed: n, ...B, tap: 0.86, jag: 0 });
    part(sx, 0, 0.2, 0.026); W.brick([X + sx * 0.004, 0.38, 0.002], [0.074, 0.08, 0.086], { c: tone(next()), w: sh, cut: 'f', seed: n, ...B, tap: 0.94, n: 2 }); part(sx, 0, 0, 0.014); W.brick([X, 0.215, 0], [0.084, 0.066, 0.096], { c: tone(next()), w: sh, seed: n, ...B, tap: 0.84 });
    part(0, -1, 0, 0); W.brick([X, 0.066, 0.0], [0.09, 0.058, 0.105], { c: tone(next()), w: ft, seed: n, ...B, tap: 0.86, jag: 0 }); W.brick([X, 0.042, -0.142], [0.084, 0.036, 0.05], { c: tone(next()), w: ['toe' + s, 0.7, 'foot' + s, 0.3], seed: n, ...B, jag: 0, tap: 0.92, tapz: 0.7 });
    W.ord = null;
  }
  /* the head: the arch's keystone, wide at the top, and somebody has cut a face in it. It hangs free of him, and is split */
  const HD = ['head', 1]; W.ord = (p) => 0.6 + 0.12 * sat((p[1] - 1.5) / 0.4); W.off = [0, 0.022, 0];
  const y0 = 1.575, y1 = 1.9, hw = (v) => lerp(0.066, 0.122, v), dp = (v) => lerp(0.078, 0.108, v), gap = (v) => 0.16 + 0.12 * Math.sin(v * 9) * (1 - v) + 0.07 * (hsh(Math.floor(v * 7), 2) - 0.5);
  for (const sd of [0, 1]) {
    W.off = sd ? [0.016, 0.026, 0] : [-0.01, 0.018, 0];
    const X = (u, v) => (sd ? lerp(gap(v) + 0.035, 1, u) : lerp(-1, gap(v), u)), P = (x, v) => { const e = Math.max(0, Math.abs(x) - 0.84) / 0.16; return [x * hw(v), lerp(y0, y1, v), -dp(v) + 0.03 * x * x + 0.02 * e * e - 0.043 * visage(x, v)]; };
    W.sheet(sd ? 26 : 34, 44, (u, v) => P(X(u, v), v), { c: PALE, k: K.stone, w: HD, out: [0, 1.72, 0.3] });
    const side = (x0, x1, back) => W.sheet(6, 10, (u, v) => { const p = P(typeof x0 === 'function' ? x0(v) : x0, v), q = [typeof x1 === 'function' ? x1(v) : x1, p[1], dp(v) * (back ? 1 : 1)]; return [lerp(p[0], q[0], u), p[1], lerp(p[2], q[2], u)]; }, { c: STONE, k: K.stone, w: HD, out: [sd ? 0.05 : -0.03, 1.74, 0] });
    sd ? side(1, (v) => hw(v)) : side(-1, (v) => -hw(v)); W.sheet(2, 10, (u, v) => { const x = (sd ? gap(v) + 0.035 : gap(v)), p = P(x, v); return [p[0], p[1], lerp(p[2], dp(v), u)]; }, { c: 0x6d695f, k: K.seam, w: HD, out: [sd ? 0.12 : -0.12, 1.74, 0], });
    const xa = (v) => (sd ? (gap(v) + 0.035) * hw(v) : -hw(v)), xb = (v) => (sd ? hw(v) : gap(v) * hw(v)); W.sheet(3, 10, (u, v) => [lerp(xa(v), xb(v), u), lerp(y0, y1, v), dp(v)], { c: STONE, w: HD, k: K.cut, uv: (u, v) => [v * 0.32, u * 0.12], out: [0, 1.74, 0] });
    for (const v of [0, 1]) W.sheet(8, 4, (u, q) => { const p = P(X(u, v), v); return [p[0], p[1], lerp(p[2], dp(v), q)]; }, { c: v ? PALE : STONE, w: HD, out: [0, 1.74, 0] });
  }
  W.off = [0, 0.02, 0]; W.sheet(2, 8, (u, v) => [lerp(gap(v) - 0.03, gap(v) + 0.065, u) * hw(v), lerp(y0 + 0.01, y1 - 0.01, v), -0.045], { k: K.light, c: 0xffffff, w: HD, o: 0.68, out: [0, 1.7, 0.2], uv: (u, v) => [0.4, v] });
  /* the brow course over the face, cut with the script */
  W.off = [0, 0.045, 0]; W.brick([0, 1.928, 0.0], [0.138, 0.02, 0.122], { c: tone(next()), w: HD, cut: 'f', seed: n, ch: 0.007, m: 0.9 });
  /* the maul: an arch stone as big as a chest, held off the end of a broken shaft by nothing */
  const H = new Work(false); H.ord = (p) => 0.78 + 0.2 * sat((-p[2] - 0.2) / 1.2); let z = 0.4; const L = [0.17, 0.2, 0.24, 0.26, 0.2, 0.16]; L.forEach((l, i) => { const r = 0.031 + 0.0045 * hsh(i, 8); H.off = [0, 0, -0.012 * i]; H.block((a, b, t) => [a * r, b * r, z - t * l], [r, r, l], { c: tone(i + 40), ch: 0.011, jag: 0.012, seed: i, n: 1 }); z -= l + 0.012; }); H.off = [0, 0, 0]; H.rod([[0, 0, 0.36], [0, 0, -1.2]], 0.015, { k: K.light, c: 0xffffff });
  const hd = (z0, z1, hx0, hx1, hy, o) => H.block((a, b, t) => [b * hy, a * lerp(hx0, hx1, t), lerp(z0, z1, t) - 0.03 * a * a * (t - 0.3)], [hx0, hy, z0 - z1], { c: tone(next()), ch: 0.016, n: 4, cut: 'fb', jag: 0.03, seed: n, m: 0.76, sunk: 0.01, ...o });
  H.off = [0, 0, -0.03]; hd(-0.95, -1.3, 0.1, 0.15, 0.105, {}); H.off = [0, 0, -0.09]; hd(-1.318, -1.54, 0.155, 0.178, 0.112, { jag: 0.05 }); H.off = [0, 0.05, -0.05]; H.brick([0, 0.19, -1.16], [0.05, 0.022, 0.07], { c: STONE, ch: 0.008, jag: 0.02 });
  return bodyOf(W, H, { name: 'masonry', opens: true });
}

/* ---- 3. the taken knight ------------------------------------------------------------------------------------------- */
export function taken() {
  const W = new Work(), CH = ['chest', 1], HD = ['head', 1], SKIN = 0xb39c86, HAIR = 0xb9b5aa, OLD = 0x4c4946; let n = 20; const next = () => ++n, tone = (i) => dim(i % 3 ? STONE : PALE, 0.72 + 0.3 * hsh(i, 6, 2)); W.ord = (p) => sat(p[1] / 2) * 0.72;
  const HZ = -0.07, HY = -0.035;   /* his head has come down and forward under what is on his back */
  /* the trunk: mail, and on his right the half of a breastplate still buckled */
  const TR = [[0.9, 0.17, 0.135, 0.125], [1.0, 0.162, 0.13, 0.12], [1.1, 0.152, 0.126, 0.118], [1.2, 0.182, 0.15, 0.15], [1.32, 0.238, 0.178, 0.196], [1.42, 0.236, 0.158, 0.2], [1.5, 0.15, 0.12, 0.165], [1.55, 0.075, 0.115, 0.07]];
  const tr = (y, a, off = 0) => { const [x, f, b] = table(TR, y), cs = Math.cos(a), sn = Math.sin(a); return [sn * (x + off), y, -cs * ((cs > 0 ? f : b) + off) - 0.05 * sm(1.3, 1.55, y)]; };
  W.sheet(30, 22, (u, v) => tr(lerp(0.9, 1.55, v), u * Math.PI * 2), { wrap: true, k: K.mail, c: 0x5c5c5e, w: (p) => wT(p[1]), out: (p) => [0, p[1], -0.02], uv: (u, v) => [u * 1.3, v * 0.65] });
  W.sheet(16, 12, (u, v) => { const y = lerp(1.13, 1.47, v), a = lerp(-12 + 9 * Math.sin(v * 7), 118, u) * D; return add(tr(y, a, 0.013), [0, 0, -0.02 * gs(a, 0.25)]); }, { c: IRON, w: CH, t: 0.01, lip: { r: 0.007, c: OLD }, out: [0, 1.3, 0], keep: (u, v) => !(u < 0.12 && hsh(Math.floor(v * 8), 4, 9) < 0.5) });
  for (const [y, sl] of [[1.2, 0.02], [1.38, -0.03]]) W.sheet(14, 1, (u, v) => { const a = lerp(-128, -8, u) * D; return tr(y + sl * u + (v - 0.5) * 0.028, a, 0.012); }, { c: 0x2e241c, k: K.plain, w: CH, t: 0.005, out: [0, y, 0] });
  /* the skirts of the mail and of a long coat, torn */
  W.sheet(30, 8, (u, v) => { const a = u * Math.PI * 2, r = lerp(0.165, 0.215, v); return [Math.sin(a) * r * 1.05, lerp(0.97, 0.66, v), -Math.cos(a) * r * 0.86]; }, { wrap: true, k: K.mail, c: 0x55555a, w: wHem, out: (p) => [0, p[1], 0], keep: (u, v) => v < 0.7 + 0.35 * hsh(Math.floor(u * 15), 3, 8), uv: (u, v) => [u * 1.2, v * 0.31] });
  W.sheet(30, 14, (u, v) => { const a = lerp(20, 340, u) * D, r = lerp(0.17, 0.27, v) + 0.014 * Math.sin(u * 60) * (0.3 + v); return [Math.sin(a) * r * 1.05, lerp(1.0, 0.24, v), -Math.cos(a) * r * 0.9]; }, { k: K.cloth, c: (p, u, v) => dim(0x46443a, 1.2 - 0.6 * v), w: wHem, out: (p) => [0, p[1], 0], keep: (u, v) => v < 0.55 + 0.45 * hsh(Math.floor(u * 15), 3, 5) });
  W.sheet(26, 2, (u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * 0.176, 1.035 - 0.05 * v, -Math.cos(a) * 0.144]; }, { wrap: true, k: K.plain, c: 0x33271d, w: ['hips', 0.7, 'spine', 0.3], t: 0.008, out: (p) => [0, p[1], 0] });
  /* chain about him: he was made fast here once */
  const chain = (pts, w, r = 0.017) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], c = a.map((x, q) => (x + b[q]) / 2), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map((x) => x / l), s = i % 2 ? [0, 1, 0] : [0.7, 0, 0.7], cr = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], q = []; for (let k = 0; k <= 10; k++) { const an = k / 10 * Math.PI * 2; q.push(add(add(c, t, Math.cos(an) * l * 0.72), cr, Math.sin(an) * r)); } W.rod(q, 0.0055, { c: 0x4a4038, w, seg: 5 }); } };
  { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push(tr(lerp(1.46, 1.02, t), lerp(-40, 215, t) * D, 0.026)); } chain(p, (q) => wT(q[1])); }
  { const p = []; for (let i = 0; i <= 13; i++) p.push([0.12 + 0.02 * Math.sin(i), 1.02 - i * 0.03, -0.17 - 0.004 * i]); chain(p, wHem); }
  /* ---- his right: a man's. Pauldron, a mail sleeve, an old arm bare from the elbow, a gauntlet */
  { const x = AX, a = ['armR', 1], f = ['foreR', 1]; W.ord = ordArm;
    for (let q = 0; q < 3; q++) W.sheet(12, 5, (u, v) => { const ps = lerp(-80, 80, u) * D, th = lerp([-40, 25, 62][q], [40, 70, 102][q], v) * D, r = [0.142, 0.146, 0.134][q] + 0.01 * v * v; return [0.255 + Math.sin(th) * Math.cos(ps) * r, 1.4 + Math.cos(th) * Math.cos(ps * 0.86) * r * 0.86, Math.sin(ps) * r - 0.02]; }, { c: dim(IRON, 1 - q * 0.1), w: ['armR', [0.45, 0.7, 0.95][q], 'chest', [0.55, 0.3, 0.05][q]], t: 0.008, lip: { r: 0.0055, c: OLD }, out: [0.25, 1.38, -0.02] });
    plate(W, x, 1.42, 1.17, [[0, 0.062, 0.068, 0.066], [0.6, 0.06, 0.066, 0.06], [1, 0.066, 0.068, 0.066]], 0, 360, { wrap: true, c: 0x5c5c5e, k: K.mail, w: a, uv: (u, v) => [u * 0.4, v * 0.25] });
    plate(W, x, 1.22, 0.885, [[0, 0.04, 0.043, 0.044], [0.2, 0.043, 0.042, 0.05], [0.42, 0.047, 0.047, 0.044], [0.75, 0.034, 0.036, 0.033], [1, 0.03, 0.036, 0.034]], 0, 360, { wrap: true, nu: 14, nv: 12, t: 0, c: (p, u, v) => dim(SKIN, 0.75 + 0.4 * gs(((u * 8) % 1) - 0.5, 0.3)), k: K.plain, w: (p) => (p[1] < 1.1 ? f : ['armR', sm(1.1, 1.21, p[1]) + 0.001, 'foreR', 1.001 - sm(1.1, 1.21, p[1])]) });
    for (const y of [1.06, 1.02, 0.975]) W.rod(Array.from({ length: 13 }, (_, i) => { const q = i / 12 * 6.283; return [x + Math.sin(q) * (0.049 - (1.06 - y) * 0.12), y + 0.012 * Math.sin(q + 1), -Math.cos(q) * (0.05 - (1.06 - y) * 0.12)]; }), 0.008, { c: 0x3a3026, k: K.plain, w: f, seg: 5, flat: 0.5 });
    fist(W, 'R', 1, { c: dim(SKIN, 0.8), k: K.plain, r: 0.0155 }); }
  /* ---- his left: the gate's. Slabs that have grown out over the arm, thicker to the wrist */
  { const x = -AX, crag = (c, h, w, o = {}) => W.brick(c, h, { c: tone(next()), w, seed: n, ch: 0.01, chip: 0.1, jag: 0.03, ...o }); W.ord = ordArm;
    plate(W, x, 1.43, 0.88, [[0, 0.07, 0.07, 0.07], [0.5, 0.06, 0.062, 0.06], [1, 0.05, 0.05, 0.05]], 0, 360, { wrap: true, t: 0, nv: 14, c: dim(STONE, 0.6), k: K.stone, w: (p) => (p[1] > 1.21 ? ['armL', 1] : p[1] < 1.1 ? ['foreL', 1] : ['armL', sm(1.1, 1.21, p[1]) + 0.001, 'foreL', 1.001 - sm(1.1, 1.21, p[1])]) });
    for (let i = 0; i < 26; i++) { const t = i / 25, y = lerp(1.36, 0.93, t), a = i * 2.4 + 0.6, r = lerp(0.082, 0.078, t), up = y > 1.155; crag([x + Math.sin(a) * r, y, -Math.cos(a) * r], [0.038 + 0.014 * hsh(i, 1, 4), 0.048 + 0.026 * hsh(i, 2, 4), 0.02 + 0.02 * hsh(i, 3, 4)], [up ? 'armL' : 'foreL', 1], { rot: [0.16 * (hsh(i, 5) - 0.5), Math.PI - a, 0.3 * (hsh(i, 6) - 0.5) ], cut: i % 4 === 1 ? 'b' : '', tap: 0.8, m: 0.7 }); }
    fist(W, 'L', -1, { c: dim(STONE, 0.75), k: K.stone, r: 0.0195, R: 0.03 }); for (let i = 0; i < 5; i++) crag([x - 0.05 - 0.008 * hsh(i, 3), 0.885 - 0.012 * i, -0.055 + i * 0.027], [0.016, 0.03, 0.017], ['handL', 1], { rot: [0, 0, 0.2] });
    /* what grows out of his shoulder: the gate's own pillars, small, close together, the tallest over his head */
    W.ord = (p) => 0.5 + 0.24 * sat((p[1] - 1.3) / 0.8); const wS = ['chest', 0.86, 'armL', 0.14];
    const PIL = [[-0.19, 0.075, 0.062, 1.34, 2.14, 0.0], [-0.3, 0.05, 0.058, 1.3, 1.93, 0.035], [-0.13, 0.17, 0.05, 1.26, 1.9, -0.02], [-0.25, 0.18, 0.06, 1.24, 2.02, 0.02], [-0.395, 0.07, 0.05, 1.28, 1.76, 0.06], [-0.355, 0.165, 0.048, 1.26, 1.84, 0.05], [-0.3, -0.065, 0.05, 1.32, 1.7, 0.03], [-0.4, -0.03, 0.042, 1.27, 1.59, 0.07], [-0.03, 0.18, 0.05, 1.2, 1.72, -0.03], [0.07, 0.17, 0.042, 1.18, 1.56, -0.05], [-0.14, 0.25, 0.042, 1.14, 1.68, 0.0], [-0.28, 0.255, 0.046, 1.16, 1.62, 0.02], [-0.45, 0.06, 0.038, 1.2, 1.5, 0.07], [-0.215, -0.1, 0.04, 1.3, 1.56, 0.01]];
    for (const [px, pz, r, a, b, ln] of PIL) { W.block((p, q, t) => [px + p * r * lerp(1.12, 0.86, t) - ln * t * (b - a) * 1.5, lerp(a, b, t), pz + q * r * lerp(1.12, 0.86, t) + 0.05 * t * (pz > 0.1 ? 1 : 0)], [r, r, b - a], { c: tone(next()), w: wS, cut: hsh(n, 3) < 0.75 ? 'fb' : 'f', n: 3, ch: 0.009, jag: 0.075, chip: 0.05, seed: n, m: 0.66, sunk: 0.006 }); }
    /* and over his breast it lies in scales, with the script run between them */
    W.ord = (p) => sat(p[1] / 2) * 0.72; for (let i = 0; i < 24; i++) { const v = (i % 6) / 5, u = Math.floor(i / 6) / 3, y = lerp(1.1, 1.45, v), a = lerp(-14, -104, u + 0.12 * (i % 2)) * D, p = tr(y, a, 0.014); if (u < 0.1 && v < 0.3) continue; W.brick(p, [0.036 + 0.01 * hsh(i, 1), 0.034, 0.012 + 0.012 * hsh(i, 2) + 0.01 * u], { c: tone(next()), w: wT(y), rot: [0, -a, 0.5 * (hsh(i, 4) - 0.5)], seed: n, ch: 0.008, chip: 0.12, cut: i % 3 === 0 ? 'f' : '' }); } }
  /* ---- the legs: a greave on the right; the left a pillar's foot, with the script climbing it */
  for (const [s, sx] of RL) { W.ord = ordLeg; const X = sx * 0.1, t = ['thigh' + s, 1], sh = ['shin' + s, 1], ft = ['foot' + s, 1], wl = (p) => (p[1] > 0.56 ? t : p[1] < 0.46 ? sh : ['thigh' + s, sm(0.46, 0.56, p[1]) + 0.001, 'shin' + s, 1.001 - sm(0.46, 0.56, p[1])]);
    plate(W, X, 0.94, 0.09, [[0, 0.088, 0.095, 0.095], [0.4, 0.066, 0.072, 0.066], [0.52, 0.06, 0.066, 0.06], [0.62, 0.064, 0.062, 0.076], [0.9, 0.044, 0.048, 0.048], [1, 0.046, 0.054, 0.052]], 0, 360, { wrap: true, t: 0, nv: 16, c: sx > 0 ? 0x3a342c : dim(STONE, 0.55), k: sx > 0 ? K.cloth : K.stone, w: wl });
    if (sx > 0) { plate(W, X, 0.45, 0.12, [[0, 0.074, 0.08, 0.074], [0.3, 0.076, 0.08, 0.084], [1, 0.058, 0.066, 0.06]], -130, 130, { c: IRON, w: sh, lip: { r: 0.0055, c: OLD }, keel: 0.014, nu: 14 }); W.ball([X, 0.525, -0.03], [0.07, 0.068, 0.058], { nu: 12, nv: 8, c: IRON, w: ['thighR', 0.5, 'shinR', 0.5], k: K.iron });
      W.sheet(12, 9, (u, v) => { const a = lerp(-100, 100, u) * D, z = lerp(0.075, -0.215, v), hw = lerp(0.05, 0.058, sm(0, 0.5, v)) * (1 - 0.7 * sm(0.72, 1, v)), h = lerp(0.115, 0.034, sm(0, 0.8, v)); return [X + Math.sin(a) * hw, Math.max(0.006, 0.012 + Math.cos(a) * h), z]; }, { c: 0x2c241c, k: K.plain, w: (p) => (p[2] < -0.12 ? ['toeR', 1] : ft), t: 0.004, out: [X, 0, -0.05] }); }
    else { for (let i = 0; i < 30; i++) { const v = i / 29, y = lerp(0.86, 0.1, v), a = i * 2.4, r = lerp(0.086, 0.078, v), w = y > 0.6 ? t : y < 0.43 ? sh : ['thighL', 0.5, 'shinL', 0.5]; W.brick([X + Math.sin(a) * r, y, -Math.cos(a) * r], [0.036 + 0.014 * hsh(i, 1, 9), 0.05 + 0.024 * hsh(i, 2, 9), 0.014 + 0.013 * hsh(i, 3, 9)], { c: tone(next()), w, seed: n, ch: 0.01, chip: 0.1, jag: 0.02, tap: 0.85, rot: [0, Math.PI - a, 0.24 * (hsh(i, 6) - 0.5)], cut: i % 3 === 0 ? 'b' : '', m: 0.68 }); }
      W.brick([X, 0.05, -0.02], [0.092, 0.045, 0.125], { c: tone(next()), w: ft, seed: n, ch: 0.015, chip: 0.08, tap: 0.8 }); for (const [dx, z, h] of [[-0.05, -0.15, 0.03], [0.02, -0.165, 0.034], [0.07, -0.13, 0.028], [-0.09, -0.03, 0.05], [0.0, 0.11, 0.05]]) W.brick([X + dx, h, z], [0.036, h, 0.042], { c: tone(next()), w: z < -0.1 ? ['toeL', 0.6, 'footL', 0.4] : ft, seed: n, ch: 0.01, chip: 0.1, tap: 0.7 }); } }
  /* ---- the head: a very old man, asleep on his feet; the stone has his left eye, and that one is open */
  W.ord = (p) => 0.62 + 0.1 * sat((p[1] - 1.5) / 0.4); const fy = (v) => 1.548 + HY + v * 0.265, FP = (X, v, off = 0) => { const a = X * 1.7, w = table([[0, 0.044, 0.07], [0.12, 0.06, 0.084], [0.35, 0.074, 0.093], [0.62, 0.081, 0.097], [0.8, 0.081, 0.094], [0.93, 0.066, 0.074], [1, 0.044, 0.05]], v), k = Math.cos(a) > 0 ? 0.025 * visage(X * 1.55, v * 1.12) : 0; return [Math.sin(a) * (w[0] + off), fy(v), HZ - Math.cos(a) * (w[1] + off + k)]; };
  W.sheet(52, 46, (u, v) => FP((u - 0.5) * 2, v), { c: (p, u, v) => { const X = (u - 0.5) * 3.1, e = gs(Math.abs(X) - 0.42, 0.2) * gs(v * 1.12 - 0.64, 0.08); return dim(SKIN, (1.05 - 0.72 * e - 0.3 * gs(Math.abs(X) - 0.6, 0.2) * gs(v - 0.36, 0.12)) * (0.94 + 0.12 * hsh(Math.floor(u * 26), Math.floor(v * 40)))); }, k: K.plain, w: HD, out: [0, 1.65, HZ + 0.03] });
  W.sheet(20, 12, (u, v) => { const a = u * Math.PI * 2, q = v * 1.9, s = Math.sin(q); return [Math.sin(a) * s * 0.092, 1.71 + HY + Math.cos(q) * 0.118, HZ + 0.012 - Math.cos(a) * s * 0.108]; }, { wrap: true, c: (p, u) => dim(HAIR, 0.6 + 0.5 * hsh(Math.floor(u * 20), 3)), k: K.plain, w: HD, out: [0, 1.68, HZ], keep: (u, v) => !(Math.cos(u * 6.283) > 0.3 && v > 0.48) });
  const lock = (p0, p1, bow, r, c, w0 = 'head') => { const q = []; for (let i = 0; i <= 7; i++) { const t = i / 7; q.push([lerp(p0[0], p1[0], t) + bow[0] * Math.sin(t * 3.14), lerp(p0[1], p1[1], t), lerp(p0[2], p1[2], t) + bow[1] * Math.sin(t * 3.14)]); } W.rod(q, (t) => r * (1 - 0.85 * t * t), { c, k: K.plain, seg: 5, flat: 0.55, w: (p) => { const k = sm(1.52, 1.36, p[1]); return ['head', 1.001 - k, 'chest', k + 0.001]; } }); };
  for (let i = 0; i < 58; i++) { const X = (hsh(i, 1, 7) - 0.5) * 1.5, v = 0.04 + 0.13 * hsh(i, 2, 7) + 0.14 * Math.abs(X), p = FP(X * 0.62, v, 0.003), L = 0.2 + 0.16 * hsh(i, 3, 7) - 0.12 * Math.abs(X); lock(p, [p[0] * 0.75 + 0.03 * (hsh(i, 4) - 0.5), p[1] - L, p[2] - 0.045 - 0.02 * hsh(i, 5)], [0.012 * (hsh(i, 6) - 0.5), -0.028], 0.0135, dim(HAIR, 0.55 + 0.6 * hsh(i, 8, 7))); }
  for (const sx of [1, -1]) for (let i = 0; i < 4; i++) { const p = FP(sx * (0.03 + i * 0.045), 0.355, 0.004); lock(p, [p[0] + sx * (0.02 + i * 0.01), p[1] - 0.09, p[2] - 0.012 + 0.01 * i], [0, -0.01], 0.0095, dim(HAIR, 0.9)); }
  for (let i = 0; i < 34; i++) { const a = lerp(0.95, 5.33, i / 33), p = [Math.sin(a) * 0.094, 1.69 + HY + 0.05 * hsh(i, 1, 3), HZ + 0.012 - Math.cos(a) * 0.106]; lock(p, [p[0] * 1.55, p[1] - 0.22 - 0.12 * hsh(i, 2, 3), p[2] + 0.02], [0, 0], 0.014, dim(HAIR, 0.5 + 0.5 * hsh(i, 5, 3))); }
  W.rod(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * Math.PI * 2; return [Math.sin(a) * 0.1, 1.755 + HY - 0.01 * Math.cos(a), HZ + 0.008 - Math.cos(a) * 0.113]; }), 0.011, { c: IRON, w: HD, seg: 6, flat: 1.4 });
  for (let i = 0; i < 17; i++) { const v = 0.3 + 0.8 * hsh(i, 1, 12), a = -(0.32 + 1.5 * hsh(i, 2, 12)), p = FP(a / 1.7, Math.min(1, v), 0.012); if (Math.abs(v - 0.57) < 0.1 && a > -0.62) continue; W.brick([p[0], p[1] + Math.max(0, v - 1) * 0.26, p[2]], [0.03, 0.034, 0.016], { c: tone(next()), w: HD, rot: [0.2 * (hsh(i, 5) - 0.5), -a, 0.8 * (hsh(i, 4) - 0.5)], ch: 0.008, chip: 0.12, seed: n, cut: i % 3 === 0 ? 'f' : '' }); }
  { const p = FP(-0.42 * 0.65, 0.572, 0.012), a = -0.42 * 0.65 * 1.7, t = (r, th) => [p[0] + Math.cos(a) * Math.cos(th) * r, p[1] + Math.sin(th) * r, p[2] + Math.sin(a) * Math.cos(th) * -r]; W.rod(Array.from({ length: 15 }, (_, i) => t(0.0245, i / 14 * 6.2832)), 0.0062, { c: PALE, k: K.stone, w: HD, seg: 6 }); W.ball(add(p, [0, 0, 0.004]), [0.0155, 0.0155, 0.009], { k: K.light, c: 0xffffff, w: HD, nu: 10, nv: 6, o: 0.66 }); }
  /* the maul: a pillar's whole head, chained to an oak beam, and the stone has begun on the beam as well */
  const H = new Work(false); H.ord = (p) => 0.78 + 0.2 * sat((-p[2] - 0.2) / 1.2); H.rod([[0, 0, 0.42], [0, 0, 0.1], [0, 0, -0.6], [0, 0, -1.0]], [0.029, 0.03, 0.031, 0.036], { c: 0x4a3c2c, k: K.plain, seg: 7 }); for (const z of [0.39, 0.13, -0.5]) H.rod([[0, 0, z + 0.02], [0, 0, z - 0.02]], 0.039, { c: IRON, seg: 9 });
  for (let i = 0; i < 12; i++) { const a = i * 2.4, z = -0.56 - i * 0.03; H.brick([Math.sin(a) * 0.038, Math.cos(a) * 0.038, z], [0.02, 0.016, 0.036], { c: tone(next()), rot: [0, 0, -a], ch: 0.006, chip: 0.1 }); }
  const S4 = [[0.052, 0.052], [-0.055, 0.05], [0.05, -0.056], [-0.05, -0.05]]; S4.forEach(([x, y], i) => H.block((a, b, t) => { const k = 1 + 0.22 * sm(0.3, 1, t); return [x * k * 1.05 + a * 0.05 * k, y * k * 1.05 + b * 0.05 * k, -0.9 - t * (0.56 + 0.07 * hsh(i, 5))]; }, [0.05, 0.05, 0.6], { c: tone(next()), n: 4, ch: 0.01, cut: y < 0 ? 'f' : 'b', jag: 0.06, chip: 0.05, seed: n, m: 0.68, sunk: 0.007 }));
  for (const z of [-0.98, -1.22, -1.4]) { const p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = 0.148 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.74) * (z < -1.1 ? 0.96 : 0.84); p.push([Math.cos(a) * r, Math.sin(a) * r, z + 0.02 * Math.sin(a)]); } H.rod(p, 0.013, { c: 0x4a4038, seg: 5 }); }
  return bodyOf(W, H, { name: 'taken' });
}

export const DRAFTS = { harness, masonry, taken };
/* `?warden=harness|masonry|taken` on a link: only while he is being chosen */
export const draftOf = () => { const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('warden'); return G_.pick || (DRAFTS[q] ? q : null); };
export const G_ = { pick: null };

/* the script answers his blows: it climbs him as he winds up, is whole as the blow falls, and drains; bent over after a chain it gutters */
export function wardenLife(f) {
  const u = f.rig.mesh.material.userData, was = f.anim.update.bind(f.anim); let wake = 0, open = 0;
  f.anim.update = (dt, s) => { const a = f.act, d = a && a.def, tell = d && (d.tell || (d.hit ? d.hit[0] : 0)); let w = 0, o = 0;
    if (d && d.hit) { const end = d.hit[1]; w = a.t < tell ? sm(tell * 0.12, tell, a.t) : a.t < end ? 1 : Math.max(0, 1 - (a.t - end) * 1.6); o = a.t < tell ? 0.75 * sm(0, tell, a.t) : a.t < end ? 0.75 - 0.75 * sm(tell, d.hit[0] + 0.02, a.t) : 0.35 * gs(a.t - end - 0.2, 0.16); if (a.spent && a.t < d.rest) o = Math.max(o, 1.35 * sm(end, end + 0.5, a.t)); }
    if (f.mode === 'stagger') o = 1.2; const k = 1 - Math.exp(-dt * 14); wake = w > wake ? w : wake + (w - wake) * k; open += (o - open) * k; u.wake.value = f.dead ? 0 : wake; u.open.value = f.dead ? 0 : open; u.life.value = f.dead ? Math.max(0, u.life.value - dt * 0.7) : a && a.spent && a.t < (d.rest || 0) ? 0.55 + 0.35 * hsh(Math.floor(f.anim.t * 9), 1) : 1; was(dt, s); };
}
