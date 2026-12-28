/* global THREE */
// The Warden (Session 3832; Michael's A of 28 Dec 2026, of three bodies): a dead king's armour with nobody in it. What is
// left of the gate's light has it on, and when that goes out the armour is empty and falls (warden-fall.js).
// Shapes only. The fight (reach, timing, hit volumes, health) is his row in foes.js and wardenchain.js; how he stands and moves is warden-pose.js.
import { LAID, Work, K, AX, lerp, sat, sm, gs, hsh, add, table, wT, wHem, bodyOf, shapeAhead } from './warden-kit.js';

const D = Math.PI / 180, IRON = 0x62656f, DARK = 0x3a3b42, BRONZE = 0x6b5637, STONE = 0x7f8184, PALE = 0x9c9c99, CLOTH = 0x4e2122;
const ordArm = (p) => (p[1] < 0.97 ? 0.62 : 0.45 + (1.45 - p[1]) * 0.34), ordLeg = (p) => sat(p[1]) * 0.3;
const RL = [['R', 1], ['L', -1]];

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

/* the pieces he comes apart into (warden-fall.js), by name. The light is of none of them */
export const PIECES = ['helm', 'breast', 'gorget', 'belt', 'before', 'behind', 'cloak', ...['R', 'L'].flatMap((s) => ['shoulder', 'arm', 'fore', 'thigh', 'shin', 'foot', 'tasset'].map((n) => n + s)), ...Array.from({ length: 9 }, (_, i) => 'ring' + i)];
export const buildWarden = () => bodyOf(harness), wardenAhead = () => shapeAhead(harness);
function* harness(rough) {
  const W = new Work(true, rough), is = (n) => { W.piece = PIECES.indexOf(n); }; const CH = ['chest', 1], HD = ['head', 1], HP = ['hips', 1];
  /* what is between the plates: darkness, and a little light a long way into it at the waist, the neck, the elbows and the knees (a layer of its own,
     drawn soft: warden-kit.js, `darkMaterial`). There is no surface in there */
  W.ord = (p) => sat(p[1] / 2) * 0.72;
  const L = new Work(true, rough), dark = (x, y0, y1, T, at, sig, w, nv) => L.sheet(16, nv, (u, v) => { const y = lerp(y0, y1, v), [a, f] = table(T, y), q = u * Math.PI * 2; return [x + Math.sin(q) * a, y, -Math.cos(q) * f]; }, { wrap: true, c: 0xffffff, w, out: (p) => [x, p[1], 0], k: sig, uv: () => [at, 0], o: x ? 0.3 : 0.5 });
  dark(0, 0.93, 1.6, [[0.93, 0.13, 0.1], [1.02, 0.138, 0.104], [1.12, 0.15, 0.108], [1.2, 0.17, 0.115], [1.42, 0.19, 0.12], [1.49, 0.11, 0.085], [1.6, 0.07, 0.07]], 1.085, 0.03, (p) => (p[1] > 1.5 ? HD : wT(p[1])), 20);
  /* the breast and the back: a keel before, deep in the chest, narrow at the waist */
  const TR = [[1.125, 0.168, 0.128, 0.12], [1.2, 0.2, 0.158, 0.14], [1.29, 0.252, 0.196, 0.166], [1.37, 0.276, 0.2, 0.178], [1.44, 0.25, 0.166, 0.165], [1.49, 0.178, 0.12, 0.135]];
  const trunk = (y, a, off = 0) => { const [x, f, b] = table(TR, y), cs = Math.cos(a), sn = Math.sin(a); off -= 0.02 * gs(a - 0.86, 0.2) * gs(y - 1.4, 0.035) + 0.017 * gs(a + 0.95, 0.16) * gs(y - 1.27, 0.03) + 0.02 * gs(a - 2.6, 0.24) * gs(y - 1.36, 0.045) /* blows he took when there was somebody in it */; return [sn * (x + off), y, -cs * ((cs > 0 ? f : b) + off) - 0.024 * gs(a, 0.16) * sm(1.1, 1.3, y)]; };
  yield; is('breast'); W.sheet(48, 18, (u, v) => trunk(lerp(1.125, 1.49, v), (u - 0.5) * Math.PI * 2), { wrap: true, c: (p, u, v) => dim(IRON, 0.75 + 0.35 * v), w: CH, k: K.breast, t: 0.01, lip: { r: 0.009, c: BRONZE }, out: (p) => [0, p[1], 0] });
  yield; is('gorget'); /* the gorget, high and open: he has no neck to guard */
  yield; W.sheet(28, 5, (u, v) => { const a = u * Math.PI * 2, r = lerp(0.17, 0.115, sm(0, 0.55, v)) + 0.045 * sm(0.55, 1, v), y = 1.462 + v * 0.115 + 0.022 * v * Math.cos(a + Math.PI); return [Math.sin(a) * r * 1.12, y, -Math.cos(a) * r]; }, { wrap: true, c: IRON, w: CH, t: 0.008, lip: { r: 0.0075, c: BRONZE }, out: (p) => [0, p[1], 0] });
  /* shoulders: four lames each; on his left the highest is a broken ring of the gate, worn as a guard */
  yield; for (const [s, sx] of RL) {
    yield; is('shoulder' + s); const big = sx < 0 ? 1.16 : 1; for (let q = 0; q < 4; q++) { const r = [0.178, 0.186, 0.176, 0.158][q] * big, a0 = [-48, 6, 46, 82][q], a1 = [22, 56, 94, 132][q], cx = 0.268; W.off = [sx * 0.03, 0.036 - 0.014 * q, 0]; const w = ['arm' + s, [0.35, 0.55, 0.8, 1][q], 'chest', [0.65, 0.45, 0.2, 0.001][q]];
      yield; W.sheet(14, 5, (u, v) => { const ps = lerp(-84, 84, u) * D, th = lerp(a0, a1, v) * D, fl = r + 0.012 * v * v; return [sx * (cx + Math.sin(th) * Math.cos(ps) * fl), 1.418 + Math.cos(th) * Math.cos(ps * 0.86) * fl * 0.88, Math.sin(ps) * fl * 0.98]; }, { c: dim(IRON, 1.1 - q * 0.08), w, t: 0.009, lip: { r: 0.0065, c: q ? DARK : BRONZE, on: 'blr' }, out: [sx * cx, 1.4, 0], uv: (u, v) => [u * 0.5, v * 0.13] });
      if (q === 1) rivets(W, [-50, -25, 0, 25, 50].map((ps) => [sx * (cx + Math.sin(0.35) * Math.cos(ps * D) * r * 1.03), 1.418 + Math.cos(0.35) * Math.cos(ps * D * 0.86) * r * 0.91, Math.sin(ps * D) * r]), 0.0085, BRONZE, w); } W.off = [0, 0, 0];
    yield; is('arm' + s); const x = sx * AX, w = ['arm' + s, 1], f = ['fore' + s, 1]; W.ord = ordArm;
    yield; dark(x, 1.4, 0.93, [[0.93, 0.045, 0.045], [1.1, 0.056, 0.058], [1.22, 0.055, 0.056], [1.4, 0.058, 0.058]], 1.16, 0.04, (p) => (p[1] > 1.21 ? w : p[1] < 1.1 ? f : ['arm' + s, sm(1.1, 1.21, p[1]) + 0.001, 'fore' + s, 1.001 - sm(1.1, 1.21, p[1])]), 12);
    yield; plate(W, x, 1.35, 1.205, [[0, 0.064, 0.066, 0.066], [1, 0.07, 0.072, 0.07]], 0, 360, { wrap: true, c: DARK, w, lip: { r: 0.005, c: DARK } });
    /* the elbow: a cop with a wing */
    yield; W.sheet(12, 6, (u, v) => { const a = u * Math.PI * 2, q = v * 1.5, wing = 1 + 0.75 * gs(Math.cos(a) * sx - 1, 0.5); return [x + sx * 0.012 + Math.cos(a) * Math.sin(q) * 0.066 * (Math.cos(a) * sx > 0 ? wing : 1), 1.155 + Math.sin(a) * Math.sin(q) * 0.068, 0.012 + Math.cos(q) * 0.078]; }, { wrap: true, c: IRON, w: ['fore' + s, 0.5, 'arm' + s, 0.5], t: 0.007, lip: { r: 0.0055, c: BRONZE, on: 'b' }, out: [x, 1.155, 0] });
    /* the vambrace flares to the wrist, a band of script cut down its outer side */
    yield; is('fore' + s); plate(W, x, 1.115, 0.915, [[0, 0.07, 0.076, 0.07], [0.35, 0.066, 0.07, 0.066], [0.75, 0.056, 0.058, 0.056], [1, 0.076, 0.078, 0.076]], sx * 90 - 180, sx * 90 + 180, { wrap: true, nu: 20, c: IRON, w: f, lip: { r: 0.006, c: BRONZE }, k: K.band });
    fist(W, s, sx, { c: DARK, plates: IRON, back: IRON, trim: BRONZE });
    W.ord = ordLeg;
    /* the legs: cuisse, knee, greave, a pointed foot in lames */
    const lx = sx * 0.095, X = sx * 0.118, th = ['thigh' + s, 1], sh = ['shin' + s, 1], ft = ['foot' + s, 1], tt = ['toe' + s, 1];
    yield; dark(X, 0.93, 0.1, [[0.1, 0.05, 0.055], [0.3, 0.07, 0.075], [0.46, 0.076, 0.082], [0.56, 0.078, 0.084], [0.93, 0.09, 0.09]], 0.52, 0.045, (p) => (p[1] > 0.56 ? th : p[1] < 0.46 ? sh : ['thigh' + s, sm(0.46, 0.56, p[1]) + 0.001, 'shin' + s, 1.001 - sm(0.46, 0.56, p[1])]), 16);
    yield; is('thigh' + s); plate(W, X, 0.9, 0.585, [[0, 0.112, 0.122, 0.112], [0.5, 0.108, 0.122, 0.106], [1, 0.09, 0.1, 0.088]], 0, 360, { wrap: true, nu: 16, c: IRON, w: th, lip: { r: 0.006, c: BRONZE }, keel: 0.012 });
    yield; plate(W, X, 0.915, 0.79, [[0, 0.121, 0.132, 0.121], [1, 0.121, 0.134, 0.12]], 0, 360, { wrap: true, nu: 16, nv: 3, c: dim(IRON, 0.8), w: th, lip: { r: 0.0055, c: BRONZE, on: 'b' }, keel: 0.014 }); rivets(W, [-70, -35, 35, 70].map((q) => [X + Math.sin(q * D) * 0.125, 0.805, -Math.cos(q * D) * 0.137]), 0.0075, BRONZE, th);
    yield; for (const q of [0, 1, 2]) W.sheet(12, 4, (u, v) => { const a = lerp(-100, 100, u) * D, y = [0.595, 0.545, 0.492][q] - v * 0.062, r = [0.095, 0.104, 0.095][q] + 0.006 * v; return [X + Math.sin(a) * r, y + 0.012 * Math.cos(a), -Math.cos(a) * r * 1.08 - (q === 1 ? 0.024 * gs(a, 0.35) : 0.008 * gs(a, 0.3))]; }, { c: dim(IRON, q === 1 ? 1.1 : 0.85), w: ['thigh' + s, [0.8, 0.5, 0.2][q], 'shin' + s, [0.2, 0.5, 0.8][q]], t: 0.007, lip: { r: 0.005, c: q === 1 ? BRONZE : DARK, on: 'b' }, out: [X, 0.52, 0] });
    yield; is('shin' + s); plate(W, X, 0.455, 0.12, [[0, 0.09, 0.098, 0.09], [0.3, 0.092, 0.098, 0.102], [0.75, 0.066, 0.074, 0.07], [1, 0.08, 0.09, 0.08]], -180, 180, { wrap: true, nu: 20, nv: 8, c: IRON, k: K.band, w: sh, lip: { r: 0.006, c: BRONZE }, keel: 0.018 });
    yield; is('foot' + s); for (let q = 0; q < 5; q++) { const z0 = 0.07 - q * 0.062, z1 = z0 - 0.08; W.sheet(10, 3, (u, v) => { const a = lerp(-100, 100, u) * D, z = lerp(z0, z1, v), g = sat((0.09 - z) / 0.34), hw = lerp(0.062, 0.074, sm(0, 0.5, g)) * (1 - 0.72 * sm(0.62, 1, g)), h = lerp(0.105, 0.03, sm(0, 0.95, g)); return [X + Math.sin(a) * hw, Math.max(0.006, 0.012 + Math.cos(a) * h + 0.004 * v), z]; }, { c: dim(IRON, 0.85 + 0.05 * q), w: q > 2 ? tt : ft, t: 0.006, lip: { r: 0.004, c: DARK, on: 't' }, out: [X, 0, -0.03] }); }
    W.brick([X, 0.014, -0.05], [0.062, 0.013, 0.13], { c: DARK, k: K.iron, w: ft, ch: 0.006 });
    W.ord = (p) => sat(p[1] / 2) * 0.72;
    yield; is('tasset' + s); W.off = [sx * 0.03, 0.006, -0.03];   /* the tasset over each thigh */
    yield; W.sheet(8, 6, (u, v) => { const a = lerp(8, 92, u) * D, r = lerp(0.172, 0.232, v), y = lerp(0.965, 0.66 + 0.07 * Math.abs(u - 0.5) * 2, v); return [sx * Math.sin(a) * r * 1.06, y, -Math.cos(a) * r * 0.86]; }, { c: IRON, w: ['thigh' + s, 0.6, 'hips', 0.4], t: 0.008, lip: { r: 0.007, c: BRONZE }, out: [0, 0.85, 0.05] }); W.off = [0, 0, 0];
  }
  yield; is('belt'); /* the waist is open, and the light shows between the breast and the belt; mail hangs into it in rags */
  yield; W.sheet(26, 5, (u, v) => { const a = u * Math.PI * 2, r = lerp(0.158, 0.146, v); return [Math.sin(a) * r, lerp(1.15, 1.03, v), -Math.cos(a) * r * 0.76]; }, { wrap: true, k: K.mail, c: 0x5a5c62, w: (p) => wT(p[1]), out: (p) => [0, p[1], 0], keep: (u, v) => v < 0.25 + 0.75 * hsh(Math.floor(u * 9), 5, 3) * (Math.cos(u * 6.28) > 0.2 ? 0.55 : 1), uv: (u, v) => [u * 0.85, v * 0.13] });
  yield; for (let q = 0; q < 3; q++) W.sheet(26, 2, (u, v) => { const a = u * Math.PI * 2, r = 0.158 + q * 0.012 + 0.012 * v; return [Math.sin(a) * r * 1.06, 1.045 - q * 0.042 - v * 0.05, -Math.cos(a) * r * 0.84]; }, { wrap: true, c: dim(IRON, 0.95 - 0.07 * q), w: HP, t: 0.007, lip: { r: 0.006, c: q ? DARK : BRONZE, on: 'b' }, out: (p) => [0, p[1], 0] });
  /* what is left of his surcoat, before and behind, and of his cloak */
  const rag = (a0, a1, y0, y1, r0, r1, sd, o = {}) => W.sheet(18, 14, (u, v) => { const a = lerp(a0, a1, u) * D, y = lerp(y0, y1, v), r = lerp(r0, r1, v) + 0.014 * Math.sin(u * 23 + sd) * (0.3 + v) + 0.008 * Math.sin(u * 41 + v * 5); return [Math.sin(a) * r * 1.1, y, -Math.cos(a) * r]; }, { c: (p, u, v) => dim(CLOTH, 1.15 - 0.6 * v + 0.2 * hsh(Math.floor(u * 18), 1, sd)), k: K.cloth, w: wHem, out: [0, 0.7, 0], keep: (u, v) => v < 0.62 + 0.38 * hsh(Math.floor(u * 9), 2, sd) + 0.1 * hsh(Math.floor(u * 18), 3, sd) && !(hsh(Math.floor(u * 18), Math.floor(v * 14), sd) < 0.012 && v > 0.3), ...o });
  yield; is('before'); rag(-26, 26, 0.95, 0.3, 0.15, 0.2, 3); is('behind'); rag(120, 240, 0.97, 0.22, 0.17, 0.25, 7);
  yield; is('cloak'); W.sheet(26, 26, (u, v) => { const X = (u - 0.5) * 2, y = lerp(1.5, 0.16, v), hw = lerp(0.24, 0.36, sm(0, 1, v)), z = lerp(0.15, 0.26, sm(0, 0.35, v)) + 0.05 * v - 0.09 * X * X * (1 - 0.4 * v) + 0.02 * Math.sin(u * 27) * (0.25 + v) + 0.012 * Math.sin(u * 53 + v * 6) * v; return [X * hw, y, z]; }, { c: (p, u, v) => dim(CLOTH, 1.1 - 0.62 * v + 0.22 * hsh(Math.floor(u * 26), 1, 5)), k: K.cloth, w: (p) => { const k = sm(1.25, 0.7, p[1]); return ['chest', 1.001 - k, 'hips', k + 0.001]; }, out: [0, 1, -1], keep: (u, v) => v < 0.55 + 0.45 * hsh(Math.floor(u * 9), 6, 11) + 0.08 * hsh(Math.floor(u * 26), 2, 4) && !(hsh(Math.floor(u * 26), Math.floor(v * 26), 2) < 0.006 && v > 0.25) });
  /* the helm: no face, a door. One tall slit, arch inside arch about it; and over it the broken rings of the gate for a crown */
  yield; is('helm'); W.ord = (p) => 0.6 + 0.12 * sat((p[1] - 1.5) / 0.6);
  const HT = [[1.545, 0.092, 0.125, 0.088], [1.6, 0.104, 0.137, 0.108], [1.69, 0.112, 0.138, 0.124], [1.78, 0.111, 0.126, 0.126], [1.85, 0.095, 0.102, 0.11], [1.9, 0.064, 0.066, 0.076], [1.915, 0.036, 0.037, 0.042], [1.925, 0, 0, 0]];
  const hp = (a, y, off = 0) => { const [x, f, b] = table(HT, y), cs = Math.cos(a), sn = Math.sin(a); return [sn * (x + off), y, -cs * ((cs > 0 ? f : b) + off) - 0.03 * gs(a, 0.3) * sm(1.915, 1.8, y)]; };
  const sl = 5.2, U = [-180, -150, -120, -95, -75, -58, -44, -32, -22, -13, -sl, sl, 13, 22, 32, 44, 58, 75, 95, 120, 150, 180].map((a) => (a + 180) / 360), Vv = [1.545, 1.572, 1.6, 1.645, 1.69, 1.735, 1.775, 1.8, 1.84, 1.87, 1.9, 1.915, 1.925].map((y) => (y - 1.545) / 0.38);
  yield; W.sheet(0, 0, (u, v) => hp((u * 360 - 180) * D, 1.545 + v * 0.38), { us: U, vs: Vv, wrap: true, c: IRON, w: HD, t: 0.012, kb: K.within, lip: { r: 0.008, c: BRONZE, on: 't' }, out: [0, 1.7, 0], keep: (u, v) => !(Math.abs(u * 360 - 180) < sl && v > 0.08 && v < 0.67) });
  yield; L.sheet(12, 8, (u, v) => { const a = u * Math.PI * 2, q = v * Math.PI, z = Math.sin(q); return [0.075 * z * Math.cos(a), 1.7 + 0.1 * Math.cos(q), 0.02 + 0.08 * z * Math.sin(a)]; }, { wrap: true, c: 0xffffff, w: HD, out: [0, 1.7, 0.02], k: 0.08, uv: () => [1.7, 0], o: 0.7 });   /* no face behind it: a light, a long way in */
  yield; for (const [r, th, kk] of [[0.02, 0.006, 0], [0.043, 0.0065, 0], [0.068, 0.0075, 0], [0.094, 0.008, 0]]) { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * 1.8 - 0.4, X = t < 0 ? r : t > 1 ? -r : Math.cos(t * Math.PI) * r, Y = 1.775 + (t < 0 ? t * 0.5 : t > 1 ? (1 - t) * 0.5 : Math.sin(t * Math.PI) * r * 1.02), a = Math.asin(Math.max(-0.95, Math.min(0.95, X / table(HT, Y)[0]))); if (Y > 1.553) pts.push(hp(a, Y, 0.003)); } W.rod(pts, th, { c: BRONZE, w: HD, seg: 6 }); }
  let ring = 0; for (const [r0, r1, a0, a1, z] of [[0.2, 0.236, -6, 87, 0.03], [0.2, 0.236, 93, 172, 0.03], [0.262, 0.304, 34, 87, 0.05], [0.262, 0.304, 93, 186, 0.05], [0.262, 0.304, 18, 28, 0.05], [0.332, 0.38, 62, 87, 0.07], [0.332, 0.38, 93, 146, 0.07], [0.332, 0.38, 152, 158, 0.07], [0.332, 0.38, 47, 55, 0.07]]) { is('ring' + ring++); const cm = (a0 + a1) / 2 * D; W.off = [Math.cos(cm) * 0.16 * (r0 - 0.06), Math.sin(cm) * 0.16 * (r0 - 0.06), 0.02]; W.arc([0, 1.735, z], r0, r1, a0, a1, 0.013, { c: 0x5c4a30, k: K.iron + LAID, kc: K.etched + LAID, cut: 'fb', w: HD, ch: 0.005, jag: 0.022, seed: r0 * 1000 + a0, m: 0.72, sunk: 0.004 }); } W.off = [0, 0, 0];
  /* the maul: a drum of the gate's own pillar in an iron cage */
  const H = new Work(false); H.piece = PIECES.length; /* the hammer goes in the wind as a piece of him (warden-gust.js; Session 3921) */ H.ord = (p) => 0.78 + 0.2 * sat((-p[2] - 0.2) / 1.2);
  H.rod([[0, 0, 0.36], [0, 0, 0.33], [0, 0, 0.1], [0, 0, -0.5], [0, 0, -0.9]], [0.024, 0.03, 0.028, 0.03, 0.034], { c: 0x3a3026, k: K.plain, seg: 9 }); for (const z of [0.34, 0.14, -0.16, -0.3, -0.62, -0.84]) H.rod([[0, 0, z + 0.018], [0, 0, z - 0.018]], 0.04, { c: BRONZE, seg: 10 }); H.ball([0, 0, 0.375], [0.045, 0.045, 0.05], { c: IRON, k: K.iron, nu: 8, nv: 6 });
  headDrum(H); return [W, H, L];
}
/* a length of an eight-sided pillar across nothing: it lies along the shaft, banded, its end broken where it was torn from the wall */
function headDrum(H) {
  const n = 8, z0 = -0.9, z1 = -1.52; for (let q = 0; q < n; q++) { const a0 = (q / n) * 360, f = a0 * D, r = 0.105; H.block((a, b, t) => { const w = Math.tan(22.2 * D), R = r * (1 - 0.42 * (b + 1)) * (1 + 0.12 * sm(0.35, 1, t)), x = R, y = a * w * R; return [Math.cos(f) * x - Math.sin(f) * y, Math.sin(f) * x + Math.cos(f) * y, lerp(z0, z1, t)]; }, [r * 0.42, 0.04, 0.62], { c: q % 2 ? STONE : PALE, n: 3, ch: 0.006, cut: q % 2 ? '' : 'f', m: 0.74, jag: 0.05, seed: q + 2, sunk: 0.006 }); }
  for (const z of [-0.93, -1.2, -1.44]) H.sheet(8, 1, (u, v) => { const a = (u * 360 + 22.5) * D, r = (0.123 + 0.012 * sm(-1.1, -1.5, z)); return [Math.cos(a) * r, Math.sin(a) * r, z - (v - 0.5) * 0.05]; }, { wrap: true, c: IRON, t: 0.01, lip: { r: 0.006, c: BRONZE }, out: [0, 0, z] });
  for (const q of [0, 1, 2, 3]) { const a = (q * 90 + 45) * D, c = [Math.cos(a), Math.sin(a)]; H.rod([[c[0] * 0.05, c[1] * 0.05, -0.84], [c[0] * 0.123, c[1] * 0.123, -0.93], [c[0] * 0.127, c[1] * 0.127, -1.2], [c[0] * 0.134, c[1] * 0.134, -1.46]], 0.012, { c: IRON, seg: 6 }); }
}
