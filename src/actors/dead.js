/* global THREE */
// The dead (Session 3636; Michael's note of 26 Dec 2026: "incredibly bland ... far more detail, and probably a bit more
// variety"). Bodies of their own, on rig.js's nineteen bones and one more, the jaw: a skull with sockets that go in and a
// point of ember far back in each, a jaw that hangs, a spine, ribs, a pelvis, bones for limbs and hands; and over them
// what is left of what each wore. Three families by PLACE, four of each, which differ in outline and not only in colour:
//   gate   the soldiers of the gates: old mail and plate, helms of an older make, what is left of a shield on an arm
//   grave  those of the graves and barrows: winding sheets, roots and earth, what was buried with them
//   burnt  the Crypt of Embers': charred, with cracks that glow faintly
// Which one a row is comes of its id (a seeded stream; never Math.random), so it is the same after a reload. Nothing of the
// fight is here: hp, damage, reach, timing, the hit volume, sight and loot are the kind's, in actors/foes.js.
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { flag } from '../game/state.js';
import { lambert, RIM } from '../render/shared.js';
import { HUMAN_BONES, Builder, makeSkeleton, heldItem } from './rig.js';

const JAW = [0, 1.652, 0.012];
export const DEAD_BONES = [...HUMAN_BONES, ['jaw', 'head', ...JAW]];
export const FAMILIES = ['gate', 'grave', 'burnt'], EACH = 4;
/* beyond this the plain body is drawn (the people's far body is at 30 m; these are thinner and can go sooner) */
export const FAR = 16;

const lerp = (a, b, t) => a + (b - a) * t, sat = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, gs = (x, s) => Math.exp(-(x * x) / (s * s));
const D2R = Math.PI / 180, _col = new THREE.Color();
const hsh = (i, j, s) => { let v = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041); v = Math.imul(v ^ (v >>> 13), 1274126177); v ^= v >>> 16; return (v >>> 0) / 4294967296; };
/* a colour, darker or lighter: what every surface here is shaded with, since nothing has a texture */
const tone = (hex, k = 1) => { _col.set(hex); return new THREE.Color(_col.r * k, _col.g * k, _col.b * k); };
const mix = (a, b, t) => new THREE.Color().set(a).lerp(_col.set(b), sat(t));

/* ---- how a shape is laid down ------------------------------------------------------------------------------------
   grid: nu by nv points from fn(i, j) -> { p, c, w, e }; `e` marks a point as ember (the material's own light, below).
   o.wrap closes it round; o.keep(i, j) says whether a cell is there (a hole, a tear); o.two draws its back as well;
   o.inside is a point the faces turn away from. */
function grid(B, nu, nv, fn, o = {}) {
  const base = B.pos.length / 3, P = [];
  const put = (q, dark) => { const n = B.vert(q.p[0], q.p[1], q.p[2], dark ? tone(q.c, dark) : q.c, q.w); if (q.e) { B.col[n * 3] = 0.03; B.col[n * 3 + 1] = 0.012; B.col[n * 3 + 2] = -q.e; } return n; };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = fn(i, j); P.push(q); put(q); }
  let back = 0; if (o.two) { back = B.pos.length / 3; for (const q of P) put(q, o.two === true ? 0.62 : o.two); }
  const nx = o.wrap ? nu : nu - 1, c = o.inside;
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nx; i++) {
    const kp = o.keep ? o.keep(i, j) : 3; if (!kp) continue; const part = kp === true ? 3 : kp;
    const i1 = (i + 1) % nu, a = j * nu + i, b = j * nu + i1, d = (j + 1) * nu + i, e = (j + 1) * nu + i1;
    let flip = !!o.flip;
    if (c) { const A = P[a].p, Bp = P[b].p, Dp = P[d].p, ux = Bp[0] - A[0], uy = Bp[1] - A[1], uz = Bp[2] - A[2], vx = Dp[0] - A[0], vy = Dp[1] - A[1], vz = Dp[2] - A[2];
      const nxx = uy * vz - uz * vy, nyy = uz * vx - ux * vz, nzz = ux * vy - uy * vx, m = P[e].p; flip = nxx * ((A[0] + m[0]) / 2 - c[0]) + nyy * ((A[1] + m[1]) / 2 - c[1]) + nzz * ((A[2] + m[2]) / 2 - c[2]) < 0; }
    if (part & 1) { if (flip) B.ind.push(base + a, base + d, base + b); else B.ind.push(base + a, base + b, base + d); if (o.two) { if (flip) B.ind.push(back + a, back + b, back + d); else B.ind.push(back + a, back + d, back + b); } }
    if (part & 2) { if (flip) B.ind.push(base + b, base + d, base + e); else B.ind.push(base + b, base + e, base + d); if (o.two) { if (flip) B.ind.push(back + b, back + e, back + d); else B.ind.push(back + b, back + d, back + e); } }
  }
}
/* stick: a rod through `pts`, as thick at each as `rad`; col and w may be asked of each point (k, p) */
function stick(B, pts, rad, col, w, o = {}) {
  const n = pts.length, seg = o.seg || 5, F = [], sq = o.flat || 1;
  for (let k = 0; k < n; k++) {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    const r = o.ref || (Math.abs(ty) < 0.85 ? [0, 1, 0] : [0, 0, 1]); let ux = ty * r[2] - tz * r[1], uy = tz * r[0] - tx * r[2], uz = tx * r[1] - ty * r[0]; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    F.push([ux, uy, uz, ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux]);
  }
  const R = (k) => (typeof rad === 'number' ? rad : rad[k]), rows = o.open ? n : n + 2, kOf = (j) => (o.open ? j : Math.max(0, Math.min(n - 1, j - 1)));
  grid(B, seg, rows, (i, j) => {
    const k = kOf(j), f = F[k], p = pts[k], th = (i / seg) * Math.PI * 2 + (o.spin || 0), r = R(k) * (!o.open && (j === 0 || j === rows - 1) ? 0.05 : 1), cs = Math.cos(th) * r, sn = Math.sin(th) * r * sq, q = typeof col === 'function' ? col(k, p, f[1] * Math.cos(th) + f[4] * Math.sin(th)) : col;
    return { p: [p[0] + f[0] * cs + f[3] * sn, p[1] + f[1] * cs + f[4] * sn, p[2] + f[2] * cs + f[5] * sn], c: q && q.c !== undefined ? q.c : q, e: q && q.e, w: typeof w === 'function' ? w(k, p) : w };
  }, { wrap: true, inside: o.inside, flip: o.flip, two: o.two });
}
/* a long bone: a shaft with a knob at each end */
function long(B, a, b, r, c, w, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], k0 = o.k0 ?? 1.7, k1 = o.k1 ?? 1.6;
  const cz = o.crack && !o.far, T = o.far ? [0, 0.5, 1] : cz ? [0, 0.045, 0.13, 0.4, 0.46, 0.5, 0.87, 0.955, 1] : [0, 0.045, 0.13, 0.5, 0.87, 0.955, 1], K = o.far ? [1.25, 1, 1.25] : cz ? [k0 * 0.9, k0, 1.05, 1, 1.12, 1, 1.05, k1, k1 * 0.9] : [k0 * 0.9, k0, 1.05, 1, 1.05, k1, k1 * 0.9];
  const crack = o.crack;
  stick(B, T.map(at), K.map((k) => k * r), (k) => (cz && k === 4 ? { c, e: crack } : k === 0 || k === T.length - 1 ? tone(c, o.ash ? 0.8 : 0.8) : o.ash && (k === 1 || k === T.length - 2) ? mix(c, ASH, 0.75) : c), w, { seg: o.far ? 4 : o.seg || 6, flip: true });
}
/* the torso's bones by height, blended; and a hem's, shared with the legs */
const wT = (y) => (y > 1.56 ? ['head', 1] : y > 1.5 ? ['neck', sm(1.5, 1.56, y) + 0.001, 'chest', 1 - sm(1.5, 1.56, y) + 0.001] : y > 1.27 ? ['chest', 1] : y > 1.1 ? ['chest', sm(1.1, 1.27, y) + 0.001, 'spine', 1 - sm(1.1, 1.27, y) + 0.001] : y > 0.98 ? ['spine', sm(0.98, 1.1, y) + 0.001, 'hips', 1 - sm(0.98, 1.1, y) + 0.001] : ['hips', 1]);
const wHem = (x, y) => { if (y > 0.98) return wT(y); const side = x >= 0 ? 'R' : 'L', leg = sm(0.98, 0.72, y) * (0.35 + 0.5 * sm(0.0, 0.07, Math.abs(x))); return y > 0.5 ? ['hips', 1 - leg + 0.001, 'thigh' + side, leg + 0.001] : ['thigh' + side, 0.5, 'shin' + side, 0.5, 'hips', 0.12]; };

/* ---- the skull ---------------------------------------------------------------------------------------------------- */
const SK = [[1.8, 0.012, 0.012, 0.012], [1.792, 0.036, 0.042, 0.047], [1.775, 0.057, 0.067, 0.076], [1.75, 0.07, 0.083, 0.092], [1.727, 0.075, 0.09, 0.098], [1.708, 0.075, 0.094, 0.097], [1.698, 0.074, 0.092, 0.095],
  [1.688, 0.073, 0.09, 0.091], [1.678, 0.071, 0.088, 0.086], [1.668, 0.069, 0.087, 0.079], [1.659, 0.067, 0.086, 0.071], [1.648, 0.056, 0.084, 0.055], [1.637, 0.041, 0.082, 0.036], [1.627, 0.035, 0.08, 0.022], [1.617, 0.032, 0.077, 0.013]];
const PHI = [0, 9, 17, 25, 33, 42, 55, 72, 92, 115, 140, 165], PHIF = [0, 25, 55, 92, 135];
const skRow = (y) => { let k = 0; while (k < SK.length - 2 && SK[k + 1][0] > y) k++; const a = SK[k], b = SK[k + 1], t = sat((a[0] - y) / (a[0] - b[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
/* how far the bone stands in (+) or out (-) of the plain egg at a place on the face, and how dark it is there */
function skDent(x, y) {
  const ax = Math.abs(x);
  const eye = gs(ax - 0.031, 0.0135) * gs(y - 1.679, 0.0125), nose = gs(x, 0.0065 + 0.004 * sm(1.662, 1.644, y)) * gs(y - 1.653, 0.011);
  const brow = gs(y - 1.704, 0.006) * sm(0.058, 0.03, ax), cheek = gs(ax - 0.052, 0.012) * gs(y - 1.661, 0.007), temple = gs(ax - 0.07, 0.012) * gs(y - 1.69, 0.018);
  return { d: 0.025 * eye + 0.017 * nose - 0.0045 * brow - 0.005 * cheek + 0.004 * temple, dark: Math.max(eye, nose * 0.95), eye };
}
/* a point of the skull: phi is round from the face (0) to the back (180), off is how far off the bone */
function skullP(phi, y, off = 0) {
  const [a, f, b] = skRow(y), cs = Math.cos(phi), sn = Math.sin(phi); let x = (a + off) * sn, z = -((cs > 0 ? f : b) + off) * cs - 0.005;
  if (cs > 0.15) { const q = skDent(x, y); z += q.d * sm(0.15, 0.45, cs); }
  return [x, y, z];
}
function skull(B, v, far) {
  const ph = far ? PHIF : PHI, cols = []; for (const p of ph) cols.push(p * D2R); cols.push(Math.PI); for (let i = ph.length - 1; i > 0; i--) cols.push(-ph[i] * D2R);
  const rows = far ? SK.filter((r, i) => i % 2 === 0).map((r) => r[0]) : SK.map((r) => r[0]), nu = cols.length, W = ['head', 1];
  grid(B, nu, rows.length, (i, j) => {
    const y = rows[j], phi = cols[i], p = skullP(phi, y), q = Math.cos(phi) > 0.15 ? skDent(p[0], y) : { dark: 0, eye: 0 };
    const stain = 0.82 + (v.glowing ? 0.9 : 0.3) * hsh(i * 3 + 1, j * 5, v.seed) - 0.18 * sm(1.66, 1.62, y);
    /* the teeth: the last rows, one tooth a column, a dark gap between */
    const tooth = !far && j >= rows.length - 2 && Math.cos(phi) > 0.3 ? (i % 2 ? 0.45 : 1.08) : 1, gone = tooth > 1 && hsh(i, 91, v.seed) < v.gaps ? 0.3 : 1;
    const skinned = v.hide && tooth === 1 && !(hsh(i >> 1, j >> 1, v.seed + 21) < 0.16 && y < 1.76), base = v.glowing ? mix(tone(v.bone, tooth * gone), ASH, 0.2 * hsh(i >> 1, j >> 1, v.seed + 3) + 0.8 * sm(1.72, 1.8, y)) : tone(v.bone, stain * tooth * gone);
    const c = mix(skinned ? tone(v.hide, 0.75 + 0.5 * hsh(i, j, v.seed + 22)) : base, v.pit, q.dark * (skinned ? 0.95 : 1.15));
    return { p, c, w: W, e: !far && q.eye > 0.93 ? v.eyes : 0 };
  }, { wrap: true, inside: [0, 1.7, 0] });
  if (far) return;
  /* the floor of the skull, so that it is not seen through from under the jaw */
  grid(B, nu, 2, (i, j) => { const p = skullP(cols[i], 1.619); return { p: j ? [0, 1.64, -0.02] : p, c: tone(v.pit, 1), w: W }; }, { wrap: true, inside: [0, 1.9, 0] });
  /* cracks: thin lines over the vault. On the burnt they glow */
  for (const cr of v.cracks || []) { const pts = []; let phi = cr[0] * D2R, y = cr[1]; for (let k = 0; k < cr[2]; k++) { pts.push(skullP(phi, y, 0.0012)); phi += (hsh(k, 7, v.seed + cr[2]) - 0.35) * 0.2; y -= 0.011 + 0.008 * hsh(k, 9, v.seed); }
    stick(B, pts, 0.0019, () => (v.glowing ? { c: 0x1a0c06, e: v.glowing } : { c: tone(v.pit, 1.4) }), W, { seg: 3, inside: [0, 1.7, 0] }); }
}
/* the jaw: a horseshoe on a bone of its own, hinged before the ear, with its row of teeth */
function jaw(B, v, far) {
  const half = [[0.05, 1.652, 0.014, 1], [0.0495, 1.63, 0.01, 1], [0.048, 1.61, 0.004, 1], [0.042, 1.6, -0.028, 0], [0.03, 1.594, -0.056, 0], [0.014, 1.59, -0.072, 0]], path = [];
  for (const q of half) path.push(q); path.push([0, 1.589, -0.077, 0]); for (let i = half.length - 1; i >= 0; i--) path.push([-half[i][0], half[i][1], half[i][2], half[i][3]]);
  const W = ['jaw', 1], n = path.length, fr = path.map((q, k) => {
    const out = k === (n - 1) / 2 ? [0, 0, -1] : (() => { const l = Math.hypot(q[0], q[2] - 0.01) || 1; return [q[0] / l, 0, (q[2] - 0.01) / l]; })();
    return q[3] ? { a: [0, 0, 0.011], b: [Math.sign(q[0]) * 0.0035, 0, 0] } : { a: [0, 0.0105, 0], b: [out[0] * 0.0038, 0, out[2] * 0.0038] }; });
  const corner = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  grid(B, 4, n, (i, k) => { const q = path[k], f = fr[k], c = corner[i]; return { p: [q[0] + f.a[0] * c[0] + f.b[0] * c[1], q[1] + f.a[1] * c[0] + f.b[1] * c[1], q[2] + f.a[2] * c[0] + f.b[2] * c[1]], c: tone(v.hide || v.bone, 0.74 + 0.2 * hsh(k, i, v.seed)), w: W }; }, { wrap: true, two: 0.6 });
  if (far) return;
  /* the lower teeth stand on the front of it */
  const T = []; for (let k = 3; k < n - 3; k++) T.push(k);
  grid(B, T.length * 2 - 1, 2, (i, j) => { const k = T[i >> 1], k2 = T[Math.min(T.length - 1, (i + 1) >> 1)], a = path[k], b = path[k2], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2, gap = i % 2;
    return { p: [x, y + 0.009 + (j ? 0.0075 * (gap ? 0.3 : 1) * (hsh(i, 5, v.seed) < v.gaps ? 0.2 : 1) : 0), z - 0.001], c: tone(v.bone, gap ? 0.4 : 1.05), w: W }; }, { two: 0.7 });
}

/* ---- the trunk ---------------------------------------------------------------------------------------------------- */
const spineZ = (y) => 0.012 + 0.04 * gs(y - 1.34, 0.13) + 0.012 * gs(y - 1.05, 0.08);
function spine(B, v, far) {
  const pts = [], rad = [], step = far ? 0.09 : 0.0165;
  for (let y = 1.615, k = 0; y > 0.985; y -= step, k++) { pts.push([0, y, spineZ(y)]); rad.push((y > 1.47 ? 0.015 : 0.02 + 0.005 * sm(1.4, 1.0, y)) * (far || k % 2 ? 1 : 0.62)); }
  stick(B, pts, rad, (k, p) => tone(v.bone, (k % 2 ? 0.95 : 0.6) * (0.9 + 0.2 * hsh(k, 3, v.seed))), (k, p) => wT(p[1]), { seg: far ? 4 : 6, ref: [0, 0, 1], flip: true });
}
const RIBW = [0.074, 0.098, 0.115, 0.126, 0.132, 0.134, 0.131, 0.124, 0.112, 0.096];
const ribP = (k, sx, a, off = 0) => { const y0 = 1.452 - k * 0.0335, W = RIBW[k] + off, Dz = W * 0.66 + 0.012; return [sx * W * Math.sin(a), y0 - 0.05 * sm(0.3, 2.6, a) * (0.6 + 0.05 * k) + 0.012 * gs(a - 0.5, 0.5), 0.012 + Dz * Math.cos(a) * (Math.cos(a) > 0 ? 0.72 : 1)]; };
function ribs(B, v, far) {
  const W = (k, p) => wT(p[1] + 0.03);
  if (far) {
    /* far off, the cage is one striped shell */
    grid(B, 8, 6, (i, j) => { const k = j * 1.8, kk = Math.min(9, Math.round(k)), a = (i / 8) * Math.PI * 2, p = ribP(kk, 1, a < Math.PI ? a : a - Math.PI * 2 + 0); p[0] = RIBW[kk] * Math.sin(a); return { p, c: tone(j % 2 ? v.bone : v.pit, j % 2 ? 0.8 : 1.6), w: wT(p[1]) }; }, { wrap: true, inside: [0, 1.3, 0] });
    return;
  }
  for (let k = 0; k < 10; k++) for (const sx of [1, -1]) {
    const id = k * 2 + (sx > 0 ? 0 : 1); if (v.lost && v.lost.includes(id)) continue;
    /* the lowest hang free; a broken one stops short */
    const end = (k < 7 ? 2.92 : k === 7 ? 2.55 : k === 8 ? 2.1 : 1.75) * (v.broken && v.broken.includes(id) ? 0.55 : 1), n = 8, pts = [], rad = [];
    for (let i = 0; i < n; i++) { const a = lerp(0.16, end, i / (n - 1)); pts.push(ribP(k, sx, a)); rad.push(0.0082 * (i === n - 1 ? 0.75 : 1)); }
    stick(B, pts, rad, (i, p, ny) => (v.ribGlow && (k + i) % 4 === 1 ? { c: 0x160a05, e: v.ribGlow } : v.glowing ? mix(v.bone, ASH, 0.25 * hsh(k, i + (sx > 0 ? 0 : 20), v.seed) + 0.75 * sat(ny * 1.4)) : tone(v.bone, 0.72 + 0.3 * hsh(k, i + (sx > 0 ? 0 : 20), v.seed))), W, { seg: 4, flat: 0.62, ref: [0, 1, 0] });
  }
  /* the breastbone, and behind the cage nothing: it is seen through */
  stick(B, [[0, 1.455, -0.062], [0, 1.4, -0.078], [0, 1.3, -0.094], [0, 1.24, -0.09]], [0.016, 0.014, 0.011, 0.006], tone(v.bone, 0.86), ['chest', 1], { seg: 4, flat: 0.4, ref: [1, 0, 0] });
}
function girdle(B, v, far) {
  const H = ['hips', 1], C = ['chest', 1];
  for (const sx of [1, -1]) {
    B.ellipsoid([sx * 0.078, 1.015, 0.022], [0.052, 0.062, 0.02], (x, y, z) => tone(v.bone, 0.7 + 0.25 * sm(0.96, 1.07, y)), H, { ws: far ? 5 : 8, hs: far ? 3 : 5 });
    if (far) continue;
    stick(B, [[sx * 0.012, 1.462, -0.066], [sx * 0.07, 1.474, -0.06], [sx * 0.125, 1.468, -0.03], [sx * 0.17, 1.462, 0.0]], [0.008, 0.0075, 0.0075, 0.009], tone(v.bone, 0.9), C, { seg: 4 });
    B.ellipsoid([sx * 0.108, 1.375, 0.082], [0.044, 0.062, 0.009], tone(v.bone, 0.78), C, { ws: 6, hs: 4 });
    stick(B, [[sx * 0.03, 0.965, -0.045], [sx * 0.06, 0.93, -0.03], [sx * 0.085, 0.95, 0.0]], 0.011, tone(v.bone, 0.7), H, { seg: 4 });
  }
  stick(B, [[0, 1.03, 0.03], [0, 0.97, 0.042], [0, 0.93, 0.03]], [0.03, 0.024, 0.01], tone(v.bone, 0.75), H, { seg: 5, flat: 0.5, ref: [1, 0, 0] });
}
/* ---- arms and legs ------------------------------------------------------------------------------------------------ */
function limbs(B, v, far) {
  const c = v.bone, cr = v.limbGlow || 0;
  for (const sx of [1, -1]) {
    const S = sx > 0 ? 'R' : 'L', X = sx * 0.2;
    long(B, [X, 1.445, 0], [X, 1.168, 0], 0.0175, tone(c, 0.95), ['arm' + S, 1], { far, ash: !!v.glowing, k0: 1.9, crack: sx > 0 ? 0 : cr });
    if (!(v.stump === S)) {
      long(B, [X - sx * 0.012, 1.15, -0.004], [X - sx * 0.014, 0.905, -0.002], 0.0115, tone(c, 0.9), ['fore' + S, 1], { far, ash: !!v.glowing, crack: sx > 0 ? cr : 0 });
      if (!far) long(B, [X + sx * 0.012, 1.158, 0.006], [X + sx * 0.013, 0.91, 0.004], 0.0095, tone(c, 0.82), ['fore' + S, 1], { seg: 4 });
      hand(B, v, sx, far);
    } else stick(B, [[X, 1.15, 0], [X + 0.004, 1.09, 0.004], [X - 0.006, 1.06, -0.003]], [0.01, 0.008, 0.002], tone(c, 0.7), ['fore' + S, 1], { seg: 4 });
    const L = sx * 0.095;
    long(B, [L + sx * 0.012, 0.955, 0.004], [L, 0.525, 0], 0.024, tone(c, 0.92), ['thigh' + S, 1], { far, ash: !!v.glowing, k0: 1.5, k1: 1.75, crack: sx > 0 ? cr : 0 });
    if (!far) B.ellipsoid([L + sx * 0.046, 0.968, 0.0], [0.024, 0.024, 0.024], tone(c, 0.85), ['thigh' + S, 1], { ws: 6, hs: 4 });
    if (!far) B.ellipsoid([L, 0.515, -0.026], [0.02, 0.024, 0.012], tone(c, 0.95), ['shin' + S, 1], { ws: 6, hs: 4 });
    long(B, [L - sx * 0.004, 0.5, -0.004], [L - sx * 0.002, 0.1, 0], 0.02, tone(c, 0.9), ['shin' + S, 1], { far, ash: !!v.glowing, k0: 1.75, k1: 1.35, crack: sx > 0 ? 0 : cr });
    if (!far) long(B, [L + sx * 0.026, 0.49, 0.012], [L + sx * 0.022, 0.095, 0.01], 0.0085, tone(c, 0.78), ['shin' + S, 1], { seg: 4 });
    /* the foot: the heel and its arch, and five long toes */
    B.ellipsoid([L, 0.05, 0.012], [0.03, 0.036, 0.05], tone(c, 0.78), ['foot' + S, 1], { ws: far ? 5 : 7, hs: far ? 3 : 4 });
    if (far) { B.ellipsoid([L, 0.03, -0.1], [0.04, 0.018, 0.085], tone(c, 0.8), ['foot' + S, 0.5, 'toe' + S, 0.5], { ws: 5, hs: 3 }); continue; }
    for (let t = 0; t < 5; t++) { const x = L + sx * (t - 2) * 0.0145, len = 0.2 - Math.abs(t - 1.5) * 0.012;
      stick(B, [[x * 0.6 + L * 0.4, 0.06, -0.03], [x, 0.036, -0.1], [x + sx * (t - 2) * 0.003, 0.018, -0.155], [x + sx * (t - 2) * 0.004, 0.012, -len]], [0.0085, 0.007, 0.006, 0.0045], (k) => tone(c, k % 2 ? 0.95 : 0.7), (k) => (k < 2 ? ['foot' + S, 1] : ['toe' + S, 1]), { seg: 4 }); }
  }
}
/* a hand of bone. The right is closed round a grip that lies along z under the wrist; the left hangs open, clawed */
function hand(B, v, sx, far) {
  const S = sx > 0 ? 'R' : 'L', W = ['hand' + S, 1], X = sx * 0.2, c = v.bone;
  if (far) { B.ellipsoid([X, 0.84, -0.005], [0.03, 0.05, 0.036], tone(c, 0.8), W, { ws: 5, hs: 3 }); return; }
  B.ellipsoid([X, 0.882, 0], [0.022, 0.016, 0.026], tone(c, 0.8), W, { ws: 6, hs: 3 });
  for (let f = 0; f < 4; f++) {
    const z = -0.03 + f * 0.02, l = 1 - Math.abs(f - 1.2) * 0.1;
    if (sx > 0) stick(B, [[X + 0.012, 0.874, z * 0.6], [X + 0.03, 0.836, z], [X + 0.024, 0.796, z], [X - 0.006, 0.79, z], [X - 0.016, 0.812, z]], [0.0062, 0.0058, 0.0052, 0.0048, 0.0036], (k) => tone(c, k % 2 ? 0.7 : 1), W, { seg: 4 });
    else stick(B, [[X, 0.874, z * 0.6], [X - 0.012, 0.826, z * 1.15], [X - 0.006, 0.786 - 0.006 * l, z * 1.3 - 0.008], [X + 0.012, 0.756 - 0.01 * l, z * 1.35 - 0.02], [X + 0.03, 0.742, z * 1.35 - 0.03]], [0.0062, 0.0058, 0.0052, 0.0046, 0.0026], (k) => tone(c, k % 2 ? 0.7 : 1), W, { seg: 4 });
  }
  if (sx > 0) stick(B, [[X - 0.012, 0.874, -0.02], [X - 0.03, 0.846, -0.036], [X - 0.02, 0.812, -0.046], [X - 0.002, 0.798, -0.05]], [0.0068, 0.006, 0.0052, 0.0036], tone(c, 0.9), W, { seg: 4 });
  else stick(B, [[X + 0.01, 0.872, -0.02], [X + 0.03, 0.84, -0.04], [X + 0.036, 0.806, -0.05]], [0.0068, 0.0058, 0.0032], tone(c, 0.9), W, { seg: 4 });
}
/* skin dried onto the bone: patches of it on the neck, a forearm, a thigh */
function skin(B, v) {
  const c = v.skin; if (!c) return;
  stick(B, [[0, 1.6, 0.004], [0, 1.55, 0.0], [0, 1.5, 0.004], [0, 1.47, 0.008]], [0.023, 0.019, 0.021, 0.03], (k) => tone(c, 1.5 + 0.4 * hsh(k, 1, v.seed)), (k, p) => wT(p[1]), { seg: 7, flat: 0.8, ref: [0, 0, 1], flip: true });
  B.ellipsoid([-0.2, 1.03, 0], [0.026, 0.1, 0.024], (x, y, z) => tone(c, 0.7 + 0.4 * hsh(Math.round(y * 60), Math.round(z * 90), v.seed)), ['foreL', 1], { ws: 7, hs: 7, keep: (x, y, z) => hsh(Math.round(y * 40), Math.round(Math.atan2(z, x + 0.2) * 2), v.seed) > 0.3 });
  B.ellipsoid([0.097, 0.76, 0], [0.036, 0.17, 0.034], (x, y, z) => tone(c, 0.7 + 0.4 * hsh(Math.round(y * 50), Math.round(z * 80), v.seed)), ['thighR', 1], { ws: 7, hs: 8, keep: (x, y, z) => hsh(Math.round(y * 30), Math.round(Math.atan2(z, x - 0.097) * 2), v.seed + 3) > 0.38 });
}

/* Not all clean bone (the parent's note on the first sheets): on some the skin is still drawn over the skull, the cheeks
   and the arms, so that the clean ones read as older. The cheek is a sheet from the cheekbone to the jaw, and stretches
   when the jaw falls. */
function flesh(B, v, far) {
  const c = v.hide; if (!c || far) return;
  for (const sx of v.cheeks || [1, -1]) grid(B, 5, 4, (i, j) => { const phi = sx * (34 + i * 13) * D2R, t = j / 3, top = skullP(phi, 1.652, 0.002), low = [0.051 * Math.sin(phi), 1.6, -0.079 * Math.cos(phi) + 0.002];
    return { p: [lerp(top[0], low[0], t) * (1 - 0.1 * Math.sin(t * Math.PI)), lerp(top[1], low[1], t), lerp(top[2], low[2], t)], c: tone(c, 0.6 + 0.5 * hsh(i, j, v.seed + 30)), w: ['head', 1 - t + 0.001, 'jaw', t + 0.001] }; },
  { two: 0.5, inside: [0, 1.63, 0], keep: (i, j) => (hsh(i, j, v.seed + 31 + sx) < 0.16 ? (hsh(i, j, 3) < 0.5 ? 1 : 2) : 3) });
  for (const [S, x, full] of [['R', 0.2, true], ['L', -0.2, v.stump !== 'L']]) {
    stick(B, [[x, 1.47, 0], [x, 1.4, 0], [x, 1.28, 0], [x, 1.17, 0]], [0.034, 0.03, 0.025, 0.023], (k) => tone(c, 0.65 + 0.45 * hsh(k, S === 'R' ? 1 : 2, v.seed + 32)), (k) => (k === 0 ? ['chest', 0.4, 'arm' + S, 0.6] : ['arm' + S, 1]), { seg: 7, open: true, two: 0.5, flip: true });
    if (full && S === 'R') stick(B, [[x, 1.16, 0], [x, 1.08, 0], [x, 0.98, 0.002], [x, 0.92, 0.002]], [0.024, 0.024, 0.02, 0.017], (k) => tone(c, 0.65 + 0.45 * hsh(k, 5, v.seed + 33)), ['fore' + S, 1], { seg: 7, open: true, two: 0.5, flip: true });
  }
}
/* sinew that still holds the joints: a dark cord or two across each elbow and knee */
function sinew(B, v, far) {
  if (far) return; const c = v.glowing ? 0x1a1412 : 0x3a2c20;
  for (const sx of [1, -1]) { const S = sx > 0 ? 'R' : 'L', X = sx * 0.2, L = sx * 0.095;
    if (v.stump !== S) for (const dz of [0.012, -0.012]) stick(B, [[X + dz * 0.5, 1.2, dz], [X, 1.16, dz * 1.3], [X - dz * 0.5, 1.12, dz]], 0.0045, c, (k) => (k < 1 ? ['arm' + S, 1] : k > 1 ? ['fore' + S, 1] : ['arm' + S, 0.5, 'fore' + S, 0.5]), { seg: 3 });
    for (const dx of [0.02, -0.02]) stick(B, [[L + dx, 0.57, 0.006], [L + dx * 1.2, 0.515, 0.01], [L + dx, 0.46, 0.006]], 0.0055, c, (k) => (k < 1 ? ['thigh' + S, 1] : k > 1 ? ['shin' + S, 1] : ['thigh' + S, 0.5, 'shin' + S, 0.5]), { seg: 3 }); }
}

/* ---- what they wear ----------------------------------------------------------------------------------------------- */
/* how wide a body is at a height, for whatever hangs on it: the trunk alone, and with the shoulders under it (what hangs
   from the shoulders goes out over the joint and falls from there, and is not a barrel cut off under the collar bones) */
const GIRTH = [[1.5, 0.06, 0.055], [1.47, 0.158, 0.082], [1.36, 0.142, 0.102], [1.24, 0.128, 0.098], [1.12, 0.098, 0.074], [1.0, 0.128, 0.09], [0.8, 0.134, 0.098], [0.55, 0.13, 0.1], [0.3, 0.128, 0.1], [0.1, 0.13, 0.1]];
const HUNG = [[1.545, 0.045, 0.05], [1.528, 0.092, 0.06], [1.508, 0.142, 0.07], [1.484, 0.188, 0.08], [1.452, 0.222, 0.09], [1.4, 0.234, 0.1], [1.34, 0.2, 0.106], [1.27, 0.152, 0.104], [1.2, 0.136, 0.098], [1.12, 0.112, 0.082], [1.0, 0.134, 0.094], [0.8, 0.14, 0.102], [0.55, 0.134, 0.102], [0.3, 0.13, 0.1], [0.1, 0.13, 0.1]];
const girthOf = (T, y) => { let k = 0; while (k < T.length - 2 && T[k + 1][0] > y) k++; const a = T[k], b = T[k + 1], t = sat((a[0] - y) / (a[0] - b[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const bodyP = (a, y, off = 0, T = GIRTH) => { const [rx, rz] = girthOf(T, y), sn = Math.sin(a), cs = Math.cos(a), k = T === HUNG ? Math.sign(sn) * Math.pow(Math.abs(sn), 0.75) : sn; return [(rx + off) * k, y, 0.008 - (rz + off) * cs]; };
/* A garment, from `top` to `hem`. o.hung: it hangs from the shoulders (else it is round the trunk only); o.off how far
   it stands off; o.col(a, y, i, j); o.rents how many rents run up from the hem and o.rent how high; o.tear a great hole
   ({ a, y, r }); o.arc [from, to] in degrees for one that does not go all the way round (a cloak); o.rag how far the hem
   hangs in strips of uneven length; o.glowHem for a charred edge that still burns */
function coat(B, v, far, o) {
  const nu = far ? 8 : o.nu || 28, rows = [], arc = o.arc, s = v.seed + (o.salt || 0), fold = o.fold ?? 0.012, T = o.hung ? HUNG : GIRTH;
  if (o.hung) for (const y of far ? [1.545, 1.508, 1.452, 1.34, 1.27] : [1.545, 1.528, 1.508, 1.484, 1.452, 1.4, 1.34, 1.27]) if (y <= o.top + 0.011 && y > o.hem) rows.push(y);
  for (let y = o.hung ? Math.min(o.top, 1.2) : o.top; y > o.hem + 0.001; y -= far ? 0.2 : o.step || 0.06) rows.push(y); rows.push(o.hem);
  const rag = o.rag || 0, nr = rows.length, TAT = far ? 1 : 3, nv = nr + (rag ? TAT : 0);
  /* the hem's strips: each a few columns wide, of a length of its own, a gap between some */
  const strip = [], len = []; { let i = 0, id = 0; while (i < nu) { const w = 1 + Math.floor(hsh(id, 13, s) * 3), gap = hsh(id, 17, s) < 0.3, L = rag * (0.3 + 0.7 * hsh(id, 23, s)) * (hsh(id, 29, s) < 0.2 ? 0.25 : 1); for (let k = 0; k < w && i < nu; k++, i++) { strip.push(id); len.push(L); } if (gap && i < nu) { strip.push(-1); len.push(0); i++; } id++; } }
  /* the rents: where, how wide, how far up */
  const rents = []; for (let k = 0; k < (far ? 0 : o.rents || 0); k++) rents.push({ i: Math.floor(hsh(k, 51, s) * nu), w: 1 + Math.floor(hsh(k, 53, s) * 2), h: (o.rent || 0.3) * (0.45 + 0.55 * hsh(k, 57, s)) });
  const aOf = (i) => (arc ? lerp(arc[0], arc[1], i / (nu - 1)) * D2R : (i / nu) * Math.PI * 2);
  grid(B, nu, nv, (i, j) => {
    const a = aOf(i), tat = Math.max(0, j - nr + 1), y = j < nr ? rows[j] : o.hem - len[i] * (tat / TAT), yy = Math.max(y, o.hem);
    const off = o.off + (o.swell ? o.swell * sm(o.top, o.hem, yy) : 0) + (o.dent ? o.dent * (hsh(i, j, s) - 0.5) : 0) + (far ? 0 : fold * sm(Math.min(o.top, 1.3) - 0.1, o.hem, yy) * Math.sin(a * 7 + 2 * hsh(0, 3, s) + yy * 3));
    const p = bodyP(a, yy, off * (j === 0 && o.close ? 0.2 : 1), T); p[1] = y; if (tat) { const k = 1 - 0.04 * tat; p[0] *= k; p[2] += 0.006 * tat * (hsh(strip[i], 31, s) - 0.5); }
    /* what lies over the shoulder goes with the arm a little */
    const w = o.w ? o.w(p[0], y) : o.hung && y > 1.33 && Math.abs(p[0]) > 0.165 ? ['chest', 0.62, 'arm' + (p[0] > 0 ? 'R' : 'L'), 0.38] : wHem(p[0], y);
    return { p, c: o.col(a, yy, i, j), w, e: o.glowHem && !far && tat === TAT ? o.glowHem : 0 };
  }, { wrap: !arc, two: o.two === undefined ? 0.5 : o.two, inside: [0, 1.2, 0.008], keep: (i, j) => {
    const i1 = (i + 1) % nu;
    if (j >= nr - 1) return strip[i] >= 0 && strip[i] === strip[i1] ? (j === nv - 2 && TAT > 1 ? (hsh(i, 41, s) < 0.5 ? 1 : 2) : 3) : 0;   /* a strip ends in a point */
    const a = aOf(i + 0.5), y = (rows[j] + rows[j + 1]) / 2;
    if (o.tear && !far) for (const t of [].concat(o.tear)) { const da = Math.atan2(Math.sin(a - t.a * D2R), Math.cos(a - t.a * D2R)) * 0.14, dy = y - t.y, q = (da * da + dy * dy) / (t.r * t.r * (0.6 + 0.8 * hsh(i >> 1, j >> 1, s + 5))); if (q < 0.75) return 0; if (q < 1.1) return hsh(i, j, s + 6) < 0.5 ? 1 : 2; }
    for (const r of rents) { const di = (i - r.i + nu) % nu, up = y - o.hem; if (di < r.w && up < r.h) return up > r.h - 0.07 || (r.w > 1 && hsh(i, j, s + 8) < 0.3) ? (di ? 1 : 2) : 0; }
    return 3;
  } });
}
const rusty = (steel, rust, s) => (a, y, i, j) => mix(tone(steel, 0.8 + 0.4 * hsh(i, j, s)), rust, sm(0.35, 0.8, hsh(i >> 1, j >> 1, s + 2)) * 0.85);
const cloth = (c, s, dirt = 0x1a1612) => (a, y, i, j) => mix(tone(c, 0.72 + 0.4 * hsh(i, j, s)), dirt, 0.5 * sm(0.9, 0.3, y) * hsh(i, 3, s) + 0.25 * hsh(i >> 1, j, s + 1));
const mail = (c, s) => (a, y, i, j) => tone(c, ((i + j) % 2 ? 0.62 : 1.12) * (0.85 + 0.3 * hsh(i, j, s)));
/* a helm, turned on the skull: PROFILE rows [y, r]; o.bands in a second colour; o.tilt, slipped askew */
function helm(B, v, far, o) {
  const nu = far ? 8 : 16, W = ['head', 1], P = o.profile, ct = Math.cos(o.tilt || 0), st = Math.sin(o.tilt || 0), py = 1.73;
  const turn = (p) => [p[0] * ct - (p[1] - py) * st, py + p[0] * st + (p[1] - py) * ct, p[2]];
  grid(B, nu, P.length, (i, j) => {
    const a = (i / nu) * Math.PI * 2, [y, r, flare] = P[j], back = sm(0.2, -0.6, Math.cos(a)), rr = r + (flare || 0) * back - (o.dent || 0) * hsh(i, j, v.seed + 11) * (j > 0 && j < P.length - 1 ? 1 : 0);
    const band = o.bands && (j === P.length - 1 || j === P.length - 2 || i % (nu / 4) === 0);
    return { p: turn([rr * 0.93 * Math.sin(a), y - (o.drop || 0) * back, -rr * 1.1 * Math.cos(a) - 0.004]), c: band ? tone(o.trim, 0.8 + 0.3 * hsh(i, j, v.seed)) : o.col(a, y, i, j), w: W };
  }, { wrap: true, two: 0.45, inside: [0, 1.7, 0] });
  if (far) return;
  if (o.nasal) stick(B, [[0, 1.726, -0.097], [0, 1.69, -0.103], [0, 1.652, -0.104]].map(turn), [0.011, 0.01, 0.008], tone(o.trim, 0.9), W, { seg: 4, flat: 0.35, ref: [1, 0, 0] });
  /* cheek plates, hung from the rim; one is gone */
  if (o.cheeks) for (const sx of o.cheeks) grid(B, 3, 4, (i, j) => { const a = sx * (62 + i * 22) * D2R, y = 1.712 - j * 0.03, p = skullP(a, Math.max(1.62, y), 0.012 + 0.004 * j); p[1] = y; if (j === 3) p[1] += 0.012 * Math.abs(i - 1); return { p: turn(p), c: o.col(a, y, i, j), w: W }; }, { two: 0.45, inside: [0, 1.68, 0] });
  /* a crest's ridge fore and aft; the fore half broken off */
  if (o.crest) grid(B, 6, 2, (i, j) => { const t = i / 5, a = lerp(0.2, 1.5, t), y = 1.78 + 0.05 * Math.cos(a) + (j ? 0.03 + 0.012 * hsh(i, 2, v.seed) : 0), z = 0.01 + 0.085 * Math.sin(a) * (1 + 0.1 * j); return { p: turn([0, y, z]), c: tone(o.trim, j ? 1 : 0.7), w: W }; }, { two: 0.8 });
}
/* a hood: mail, a winding sheet or a charred cowl. It lies on the skull, opens on the face, and falls onto the shoulders */
function hood(B, v, far, o) {
  const nu = far ? 8 : 18, ys = far ? [1.812, 1.74, 1.62, 1.47] : [1.812, 1.8, 1.776, 1.745, 1.71, 1.675, 1.64, 1.605, 1.565, 1.52, 1.47, o.fall || 1.44], s = v.seed + 60;
  grid(B, nu, ys.length, (i, j) => {
    const a = (i / nu) * Math.PI * 2, y = ys[j], onSkull = y > 1.63, p = onSkull ? skullP(a, Math.min(1.795, y), o.off + 0.004 * sm(1.74, 1.64, y)) : null, t = sm(1.63, 1.47, y);
    let q; if (onSkull) { q = p; q[1] = y; if (j === 0) { q[0] *= 0.3; q[2] = q[2] * 0.3 - 0.004; } } else { const n = skullP(a, 1.632, o.off + 0.008), b = bodyP(a, y, 0.02 + (o.wide || 0)); q = [lerp(n[0], b[0], t), y, lerp(n[2], b[2], t)]; }
    return { p: q, c: o.col(a, y, i, j), w: y > 1.6 ? ['head', 1] : wT(y - 0.02), e: o.glowHem && !far && j === ys.length - 1 ? o.glowHem : 0 };
  }, { wrap: true, two: 0.4, inside: [0, 1.66, 0.01], keep: (i, j) => {
    const a = ((i + 0.5) / nu) * Math.PI * 2, y = (ys[j] + ys[j + 1]) / 2, c = Math.cos(a);
    if (c > (o.face ?? 0.55) && y < (o.brow ?? 1.735) && y > (o.chin ?? 1.5)) return false;
    if (o.tear && !far) for (const t of [].concat(o.tear)) { const da = Math.atan2(Math.sin(a - t.a * D2R), Math.cos(a - t.a * D2R)) * 0.09, dy = y - t.y; if (da * da + dy * dy < t.r * t.r * (0.6 + 0.8 * hsh(i, j, s))) return false; }
    return o.holes && !far && j > 2 && hsh(i, j, s + 4) < o.holes ? (hsh(i, j, s + 6) < 0.5 ? 1 : 2) : 3;
  } });
}
/* a shoulder plate, one side only: the other was lost */
function pauldron(B, v, far, sx, c, o = {}) {
  const S = sx > 0 ? 'R' : 'L', y = 1.452 - (o.slip || 0);
  B.ellipsoid([sx * (0.2 + (o.slip || 0) * 0.3), y + 0.012 * ((o.k || 1) - 1), 0], [0.074 * (o.k || 1), 0.058 * (o.k || 1), 0.082 * (o.k || 1)], typeof c === 'function' ? (x, yy, z) => c(z * 20, yy, Math.round(x * 90), Math.round(yy * 70)) : c, ['arm' + S, 0.62, 'chest', 0.38], { ws: far ? 6 : 10, hs: far ? 4 : 6, keep: (x, yy, z) => yy > y - 0.02 });
}
/* plate strapped round a forearm or a shin, open behind */
function guard(B, v, far, bone, x, y0, y1, r, c) {
  if (far) return; const n = 7;
  grid(B, n, 3, (i, j) => { const a = lerp(-115, 115, i / (n - 1)) * D2R, y = lerp(y0, y1, j / 2), rr = r * (1 + 0.1 * (1 - j / 2)); return { p: [x + rr * Math.sin(a), y, -rr * Math.cos(a)], c: c(a, y, i, j), w: [bone, 1] }; }, { two: 0.45, inside: [x, (y0 + y1) / 2, 0] });
}
/* what is left of a round shield, on the left forearm: boards, a boss, a third of it broken away */
function shield(B, v, far, o) {
  const cx = -0.25, cy = o.y || 1.1, R = o.r || 0.34, ct = Math.cos(o.turn ?? 1.2), st = Math.sin(o.turn ?? 1.2), tr = (x, y, z) => [cx + (x - cx) * ct + z * st, y, -(x - cx) * st + z * ct - (o.fwd ?? 0.085)], na = far ? 8 : 18, nr = far ? 2 : 4, W = ['foreL', 1], s = v.seed + 80, gone = (a) => { const d = Math.atan2(Math.sin(a - o.gone * D2R), Math.cos(a - o.gone * D2R)); return Math.abs(d) < (o.bite || 0.9); };
  grid(B, na, nr, (i, j) => { const a = (i / na) * Math.PI * 2, rr = R * (j / (nr - 1)) * (j === nr - 1 ? 0.9 + 0.1 * hsh(i, 1, s) : 1), y = cy + rr * Math.cos(a), z = rr * Math.sin(a);
    return { p: tr(cx - 0.016 * (1 - (rr / R) * (rr / R)), y, z), c: j === nr - 1 && !far ? tone(o.rim, 0.7 + 0.4 * hsh(i, 2, s)) : (o.paint && Math.abs(y - cy - 0.3 * z) < 0.05 && hsh(i, j, s + 1) < 0.8 ? tone(o.paint, 0.9 + 0.3 * hsh(i, j, s + 4)) : tone(o.board, 0.75 + 0.4 * hsh(Math.round(z * 22), 3, s))), w: W }; },
  { wrap: true, two: 0.55, inside: [0.4, cy, 0], keep: (i, j) => !(j >= 1 && gone(((i + 0.5) / na) * Math.PI * 2) && hsh(i, j, s + 2) < 0.85) && !(j === nr - 2 && hsh(i, 5, s) < 0.12) });
  B.ellipsoid(tr(cx - 0.024, cy, 0), [0.05, 0.062, 0.05], tone(o.rim, 1.5), W, { ws: far ? 5 : 8, hs: far ? 3 : 5 });
}
/* a strap that has slipped: off the shoulder and down across the trunk to the far hip, and round behind */
function strap(B, v, far, c, o = {}) {
  if (far) return; const pts = [], n = 12, sx = o.sx || 1;
  for (let i = 0; i <= n; i++) { const t = i / n, a = sx * lerp(70, -250, t) * D2R, y = 1.2 + 0.22 * Math.cos(t * Math.PI * 2) - (o.slip || 0) * gs(t, 0.2), p = bodyP(a, y, (o.off || 0.012) + 0.05 * gs(t, 0.1) * (o.slip ? 1 : 0)); pts.push(p); }
  stick(B, pts, 0.014, (k) => tone(c, 0.7 + 0.4 * hsh(k, 1, v.seed)), (k, p) => wT(p[1]), { seg: 4, flat: 0.3, open: true, two: 0.6 });
  if (o.buckle) B.box(bodyP(sx * 20 * D2R, 1.31, (o.off || 0.012) + 0.008), [0.014, 0.016, 0.006], o.buckle, ['chest', 1], 0.3);
}
/* an arrow left in: the shaft, and what is left of its feathers */
function arrow(B, v, far, at, dir, w) {
  if (far) return; const l = Math.hypot(...dir), d = dir.map((x) => x / l), L = 0.46, tip = [at[0] + d[0] * L, at[1] + d[1] * L, at[2] + d[2] * L];
  stick(B, [at, tip], 0.0045, 0x4a3a26, w, { seg: 4 });
  for (const r of [0, 1]) grid(B, 2, 2, (i, j) => { const t = 0.8 + 0.18 * i, up = r ? [0.02, 0.006, 0] : [0, 0.02, 0.006], k = (j ? 1 : -1) * (i ? 0.5 : 1); return { p: [at[0] + d[0] * L * t + up[0] * k, at[1] + d[1] * L * t + up[1] * k, at[2] + d[2] * L * t + up[2] * k], c: tone(0x6a6458, 0.8), w }; }, { two: 0.8 });
}
/* a ring: a torc at the neck, a band on an arm, a circlet on the brow */
function ring(B, c, w, at, o = {}) {
  const n = o.n || 12, pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 * (o.part || 1) + (o.from || 0); pts.push(at(a)); }
  stick(B, pts, o.r || 0.006, typeof c === 'function' ? c : (k) => tone(c, 0.8 + 0.35 * ((k * 7) % 3) / 2), w, { seg: 4, open: true });
}
/* roots that have grown through, and the earth that came up with them */
function roots(B, v, far) {
  const c = 0x2c2016, s = v.seed + 120;
  const wind = (n, f) => { const pts = [], rad = []; for (let i = 0; i <= n; i++) { const t = i / n, q = f(t); pts.push(q.p); rad.push(q.r); } return [pts, rad]; };
  const trunk = wind(far ? 6 : 18, (t) => { const y = lerp(0.9, 1.5, t), a = (-40 + 520 * t) * D2R; return { p: bodyP(a, y, 0.006 + 0.014 * Math.sin(t * 9)), r: lerp(0.016, 0.006, t) }; });
  stick(B, trunk[0], trunk[1], (k) => tone(c, 0.8 + 0.5 * hsh(k, 1, s)), (k, p) => wT(p[1]), { seg: far ? 3 : 5 });
  if (far) return;
  const second = wind(12, (t) => { const y = lerp(1.0, 1.62, t), a = (190 - 300 * t) * D2R, b = bodyP(a, Math.min(1.47, y), 0.012), n = skullP(a, 1.66, 0.01); const u = sm(1.45, 1.62, y); return { p: [lerp(b[0], n[0], u), y, lerp(b[2], n[2], u)], r: lerp(0.012, 0.004, t) }; });
  stick(B, second[0], second[1], (k) => tone(c, 0.8 + 0.5 * hsh(k, 2, s)), (k, p) => wT(p[1]), { seg: 4 });
  const leg = wind(10, (t) => { const y = lerp(0.9, 0.2, t), a = t * 9; return { p: [-0.095 + 0.034 * Math.cos(a), y, 0.034 * Math.sin(a)], r: lerp(0.011, 0.004, t) }; });
  stick(B, leg[0], leg[1], (k) => tone(c, 0.8 + 0.5 * hsh(k, 3, s)), (k, p) => (p[1] > 0.52 ? ['thighL', 1] : ['shinL', 1]), { seg: 4 });
  for (const [a0, h, lean] of [[150, 0.3, 0.1], [215, 0.42, -0.14], [185, 0.2, 0.02]]) { const b = bodyP(a0 * D2R, 1.46, 0.01), pts = [], rad = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([b[0] + lean * t * t + 0.02 * Math.sin(t * 7 + a0), b[1] + h * t, b[2] + 0.05 * t - 0.03 * Math.sin(t * 5)]); rad.push(lerp(0.013, 0.003, t)); } stick(B, pts, rad, (k) => tone(c, 0.8 + 0.5 * hsh(k, a0, s)), ['chest', 1], { seg: 4 });
    const m = pts[3]; stick(B, [m, [m[0] - lean * 0.8 - 0.03, m[1] + 0.07, m[2] + 0.02], [m[0] - lean * 1.2 - 0.05, m[1] + 0.13, m[2]]], [0.006, 0.004, 0.0015], tone(c, 1.1), ['chest', 1], { seg: 3 }); }
  /* rootlets hang from them */
  for (let i = 2; i < trunk[0].length; i += 2) { const p = trunk[0][i], l = 0.05 + 0.1 * hsh(i, 4, s); stick(B, [p, [p[0] * 1.05, p[1] - l * 0.5, p[2] * 1.05], [p[0] * 1.02 + 0.01, p[1] - l, p[2] * 1.02]], [0.004, 0.003, 0.001], tone(c, 1.2), wT(p[1]), { seg: 3 }); }
}
function clod(B, at, r, w, c = 0x2a221a, s = 1) { B.ellipsoid(at, r, (x, y, z) => tone(c, 0.7 + 0.6 * hsh(Math.round(x * 80), Math.round(z * 80) + Math.round(y * 50), s)), w, { ws: 6, hs: 4 }); }
/* lank hair that is left: strands from the crown onto the shoulders */
function hair(B, v, far, c, n = 9) {
  if (far) { n = 4; }
  for (let i = 0; i < n; i++) { const a = (118 + (i / (n - 1)) * 124 + 5 * Math.sin(i * 4.1)) * D2R, l = 0.2 + 0.16 * hsh(i, 1, v.seed + 140), top = skullP(a, 1.775, 0.004), mid = skullP(a, 1.69, 0.008), low = skullP(a, 1.635, 0.012);
    const b = [low[0] * 0.9, 1.56, low[2] * 0.72 + 0.016], e = [low[0] * 1.0 + 0.012 * Math.sin(i * 2.3), 1.62 - l, low[2] * 0.8 + 0.04];
    stick(B, [top, mid, low, b, e], [0.007, 0.012, 0.013, 0.01, 0.003], (k) => tone(c, 0.6 + 0.4 * hsh(i, k, v.seed)), (k, p) => (k < 3 ? ['head', 1] : wT(p[1] + 0.04)), { seg: 4, flat: 0.3 }); }
}

/* ---- the twelve --------------------------------------------------------------------------------------------------- */
const STEEL = 0x4a4a50, RUST = 0x5c3a22, BRONZE = 0x5a5230, VERD = 0x3e5a4a, LINEN = 0x8c8266, WOOL = 0x4a3a2e, CHAR = 0x161210, ASH = 0xb4aca4, GOLD = 0x9a7a30;
const KIT = {
  gate: [
    /* the man-at-arms (docs/art, OG-011): a banded nasal helm, mail from the shoulders to the thigh, a red surcoat over
       it gone to long strips, both shoulders plated, a big round shield held before him, greaves */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.74, off: 0.016, rag: 0.1, rents: 2, rent: 0.2, col: mail(0x54545a, v.seed), fold: 0.005 });
      coat(B, v, far, { hung: true, top: 1.505, hem: 0.8, off: 0.03, salt: 7, rag: 0.42, rents: 4, rent: 0.5, tear: { a: -35, y: 1.3, r: 0.1 }, col: cloth(0x6a1c16, v.seed + 7) });
      helm(B, v, far, { profile: [[1.845, 0.006], [1.83, 0.034], [1.806, 0.058], [1.776, 0.076], [1.745, 0.085], [1.722, 0.087], [1.714, 0.089]], col: rusty(STEEL, RUST, v.seed), trim: 0x6a5226, bands: true, nasal: true, dent: 0.005 });
      pauldron(B, v, far, -1, rusty(0x55555c, RUST, v.seed + 3), { k: 1.3 }); pauldron(B, v, far, 1, rusty(0x55555c, RUST, v.seed + 4), { k: 1.2, slip: 0.02 });
      if (v.shield) shield(B, v, far, { gone: 30, bite: 0.7, board: 0x8a7a64, paint: 0x8a2a20, rim: 0x6a6a70 });
      strap(B, v, far, 0x2a1c12, { off: 0.04, buckle: 0x6a5226 });
      guard(B, v, far, 'shinR', 0.093, 0.44, 0.14, 0.042, rusty(STEEL, RUST, v.seed + 5)); guard(B, v, far, 'shinL', -0.093, 0.44, 0.14, 0.042, rusty(STEEL, RUST, v.seed + 6));
    },
    /* the watchman: a kettle hat slipped askew, a mail mantle on the shoulders, a dented breastplate with an arrow through
       its gap, a skirt of wool in strips, one shoulder plate (the other is lost) */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.66, off: 0.012, salt: 3, rag: 0.34, rents: 3, rent: 0.4, col: cloth(WOOL, v.seed + 2) });
      coat(B, v, far, { top: 1.475, hem: 1.12, off: 0.034, close: true, dent: 0.012, nu: 16, step: 0.06, fold: 0, tear: { a: -24, y: 1.31, r: 0.075 }, two: 0.35, col: rusty(0x58585e, RUST, v.seed + 4), w: (x, y) => wT(Math.max(y, 1.2)) });
      coat(B, v, far, { hung: true, top: 1.535, hem: 1.3, off: 0.04, salt: 5, rag: 0.08, nu: 22, col: mail(0x4c4c52, v.seed + 5), fold: 0.004 });
      helm(B, v, far, { profile: [[1.826, 0.006], [1.818, 0.04], [1.798, 0.066], [1.766, 0.081], [1.744, 0.086], [1.734, 0.132], [1.722, 0.148]], col: rusty(0x505056, RUST, v.seed + 1), trim: 0x3a3a3e, tilt: 0.2, dent: 0.006 });
      pauldron(B, v, far, 1, rusty(0x58585e, RUST, v.seed + 6), { k: 1.2, slip: 0.05 });
      arrow(B, v, far, [-0.05, 1.31, -0.11], [-0.25, 0.3, -0.9], ['chest', 1]);
      strap(B, v, far, 0x2e2014, { slip: 0.1, sx: -1, off: 0.04 });
      guard(B, v, far, 'foreR', 0.2, 1.13, 0.94, 0.036, rusty(STEEL, RUST, v.seed + 8)); guard(B, v, far, 'foreL', -0.2, 1.13, 0.94, 0.036, rusty(STEEL, RUST, v.seed + 9));
    },
    /* the old guard: a bronze helm with a cheek plate and half a crest, green with age, mail to the hip, a heavy half
       cloak from one shoulder, a shield with half its boards gone */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.92, off: 0.016, rag: 0.1, rents: 2, rent: 0.25, tear: { a: 30, y: 1.2, r: 0.1 }, col: mail(0x4e5450, v.seed), fold: 0.005 });
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.5, off: 0.046, salt: 9, arc: [70, 300], nu: 18, rag: 0.36, rents: 2, rent: 0.5, swell: 0.07, col: cloth(0x2c3440, v.seed + 9) });
      helm(B, v, far, { profile: [[1.832, 0.008], [1.82, 0.04], [1.796, 0.067], [1.764, 0.082], [1.735, 0.087], [1.712, 0.088, 0.012], [1.69, 0.09, 0.03]], col: rusty(BRONZE, VERD, v.seed + 2), trim: 0x6a5a2a, cheeks: [1], crest: true, drop: 0.035, dent: 0.004 });
      pauldron(B, v, far, 1, rusty(BRONZE, VERD, v.seed + 3), { k: 1.25, slip: 0.03 }); if (v.shield) shield(B, v, far, { gone: 190, bite: 1.5, r: 0.31, board: 0x7e7260, paint: 0x3a5a4a, rim: 0x74744e });
      ring(B, BRONZE, ['armL', 1], (a) => [-0.2 + 0.026 * Math.cos(a), 1.3 + 0.004 * Math.sin(a), 0.026 * Math.sin(a)]);
      coat(B, v, far, { top: 1.04, hem: 0.72, off: 0.026, salt: 11, rag: 0.3, rents: 3, rent: 0.3, col: cloth(0x3a2a22, v.seed + 11) });
    },
    /* the levy: no helm, the skin still on his face and arms, a torn mail hood, a padded coat with a rent up the front */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.62, off: 0.03, rag: 0.3, rents: 3, rent: 0.45, tear: [{ a: 12, y: 1.3, r: 0.13 }], col: cloth(0x56503c, v.seed + 1) });
      hood(B, v, far, { off: 0.007, col: mail(0x505056, v.seed + 4), tear: { a: -80, y: 1.7, r: 0.07 }, face: 0.5, wide: 0.05, fall: 1.4 });
      strap(B, v, far, 0x30241a, { off: 0.04, buckle: 0x4a4a4e });
      guard(B, v, far, 'shinR', 0.093, 0.46, 0.16, 0.036, cloth(0x4a4434, v.seed + 12)); guard(B, v, far, 'shinL', -0.093, 0.4, 0.2, 0.036, cloth(0x4a4434, v.seed + 13));
    },
  ],
  grave: [
    /* the shrouded: a winding sheet from the head to the shins, bound with cord at the breast and the waist */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.36, off: 0.026, rag: 0.3, rents: 3, rent: 0.5, swell: 0.012, tear: [{ a: 20, y: 1.3, r: 0.09 }], col: cloth(LINEN, v.seed) });
      hood(B, v, far, { off: 0.008, col: cloth(LINEN, v.seed + 3), face: 0.62, brow: 1.722, chin: 1.56, tear: { a: 110, y: 1.72, r: 0.05 }, wide: 0.06, fall: 1.4 });
      if (!far) for (const y of [1.3, 1.1]) ring(B, 0x4a3a22, wT(y), (a) => bodyP(a, y + 0.012 * Math.sin(a * 2), 0.034, HUNG), { r: 0.0065, n: 18 });
    },
    /* the buried chief's man: bareheaded, skin and lank hair still on him, a torc and arm rings, a belted tunic in rags */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.74, off: 0.018, rag: 0.3, rents: 4, rent: 0.4, tear: { a: -20, y: 1.33, r: 0.12 }, col: cloth(0x8a7448, v.seed) });
      hair(B, v, far, 0x8c8470);
      if (far) return;
      ring(B, GOLD, ['neck', 0.5, 'chest', 0.5], (a) => [0.056 * Math.sin(a), 1.51 + 0.012 * Math.cos(a), 0.004 - 0.056 * Math.cos(a)], { r: 0.0075, part: 0.86, from: 0.45, n: 14 });
      for (const [x, y, b] of [[0.2, 1.3, 'armR'], [-0.2, 1.33, 'armL'], [-0.2, 1.02, 'foreL']]) ring(B, GOLD, [b, 1], (a) => [x + 0.034 * Math.cos(a), y + 0.005 * Math.sin(a), 0.034 * Math.sin(a)], { r: 0.0055 });
      ring(B, 0x2e2216, wT(1.08), (a) => bodyP(a, 1.08, 0.026), { r: 0.012, n: 16 }); B.box(bodyP(0, 1.08, 0.036), [0.02, 0.02, 0.006], GOLD, wT(1.08));
    },
    /* the root-bound: earth and moss on him, roots through the ribs, up over the shoulders and down a leg, the left forearm gone */
    (B, v, far) => {
      roots(B, v, far);
      coat(B, v, far, { top: 1.1, hem: 0.7, off: 0.016, rag: 0.3, rents: 3, rent: 0.3, col: cloth(0x3a3428, v.seed + 2, 0x1c1812) });
      clod(B, [-0.13, 1.475, 0.02], [0.085, 0.045, 0.075], ['chest', 1], 0x2a221a, v.seed); clod(B, [0.03, 1.79, 0.03], [0.055, 0.026, 0.06], ['head', 1], 0x34422a, v.seed + 1);
      if (!far) { clod(B, [0.1, 1.03, 0.05], [0.06, 0.05, 0.05], ['hips', 1], 0x2a221a, v.seed + 2); clod(B, [0.15, 1.46, 0.04], [0.05, 0.03, 0.055], ['chest', 1], 0x34422a, v.seed + 3); }
    },
    /* the barrow lord's kin: a bronze circlet, a heavy cloak pinned at one shoulder and hanging to the calf, a long tunic, beads */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.5, off: 0.018, rag: 0.3, rents: 3, rent: 0.45, tear: { a: 25, y: 1.25, r: 0.09 }, col: cloth(0x5c5a68, v.seed) });
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.36, off: 0.046, salt: 5, arc: [-60, 215], nu: 20, rag: 0.36, rents: 2, rent: 0.5, swell: 0.08, col: cloth(0x7a322a, v.seed + 5) });
      hair(B, v, far, 0x8a8474, 6);
      if (far) return;
      ring(B, BRONZE, ['head', 1], (a) => skullP(a, 1.738 + 0.012 * gs(a, 0.3) + 0.012 * gs(a - Math.PI * 2, 0.3), 0.004), { r: 0.007, n: 18 });
      B.ellipsoid(bodyP(-62 * D2R, 1.46, 0.056, HUNG), [0.026, 0.026, 0.014], tone(BRONZE, 1.3), ['chest', 1], { ws: 6, hs: 4 });
      for (let i = 0; i < 9; i++) { const a = (-36 + i * 9) * D2R, p = bodyP(a, 1.4 - 0.05 * Math.sin((i / 8) * Math.PI), 0.03, HUNG); B.ellipsoid(p, [0.009, 0.009, 0.009], i % 3 === 1 ? 0x6a2a20 : i % 3 ? 0x8a7a40 : 0x2a4a56, ['chest', 1], { ws: 5, hs: 3 }); }
    },
  ],
  burnt: [
    /* the bare one: nothing left but char, an ember where the heart was, cracks in the skull and the long bones */
    (B, v, far) => {
      B.ellipsoid([0.012, 1.335, 0.0], [0.04, 0.05, 0.034], 0x120a06, ['chest', 1], { ws: far ? 5 : 7, hs: far ? 3 : 5 });
      if (!far) { const n = B.pos.length / 3; B.ellipsoid([0.012, 1.335, -0.004], [0.026, 0.034, 0.022], 0x120a06, ['chest', 1], { ws: 6, hs: 4 }); for (let i = n; i < B.pos.length / 3; i++) { B.col[i * 3] = 0.03; B.col[i * 3 + 1] = 0.012; B.col[i * 3 + 2] = -0.55; } }
      coat(B, v, far, { top: 1.06, hem: 0.84, off: 0.014, rag: 0.3, rents: 3, rent: 0.2, glowHem: 0.5, col: cloth(0x3c322c, v.seed, 0x0a0806) });
    },
    /* the one the armour cooked: a helm fused to the skull, half a breastplate run and buckled, one great shoulder plate */
    (B, v, far) => {
      coat(B, v, far, { top: 1.475, hem: 1.16, off: 0.034, close: true, dent: 0.02, nu: 16, step: 0.06, fold: 0, arc: [-150, 60], two: 0.4, col: rusty(0x36323a, 0x4a2a1c, v.seed), w: (x, y) => wT(Math.max(y, 1.2)) });
      helm(B, v, far, { profile: [[1.838, 0.006], [1.824, 0.034], [1.8, 0.058], [1.772, 0.075], [1.742, 0.084], [1.72, 0.085], [1.706, 0.083]], col: rusty(0x34303a, 0x4c2818, v.seed + 1), trim: 0x1c1a1a, bands: true, nasal: true, dent: 0.011, tilt: -0.08 });
      pauldron(B, v, far, 1, rusty(0x36323a, 0x4a2a1c, v.seed + 2), { k: 1.35, slip: 0.045 });
      coat(B, v, far, { hung: true, top: 1.535, hem: 1.28, off: 0.022, salt: 8, arc: [150, 330], nu: 14, rag: 0.12, col: mail(0x2c2a2e, v.seed + 8), fold: 0.004 });
      coat(B, v, far, { top: 1.1, hem: 0.74, off: 0.016, salt: 4, rag: 0.34, rents: 3, rent: 0.3, glowHem: 0.45, col: cloth(0x3c322c, v.seed + 4, 0x0a0806) });
    },
    /* the cowled: charred skin still on the skull, a hood and a long robe whose strips still burn at their ends */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.4, off: 0.024, rag: 0.4, rents: 4, rent: 0.6, swell: 0.02, tear: [{ a: 0, y: 1.3, r: 0.13 }], glowHem: 0.6, col: cloth(0x40352e, v.seed, 0x080605) });
      hood(B, v, far, { off: 0.009, col: cloth(0x3c322c, v.seed + 2, 0x080605), face: 0.45, brow: 1.74, chin: 1.5, tear: { a: 150, y: 1.74, r: 0.06 }, wide: 0.07, fall: 1.38 });
    },
    /* the one the fire took an arm from: the left forearm gone at the elbow, a rag of mail fused to one side, a strap */
    (B, v, far) => {
      coat(B, v, far, { hung: true, top: 1.535, hem: 0.98, off: 0.016, arc: [10, 200], nu: 16, rag: 0.16, rents: 2, rent: 0.3, col: mail(0x2e2c30, v.seed), fold: 0.004 });
      strap(B, v, far, 0x100c0a, { off: 0.026 });
      coat(B, v, far, { top: 1.06, hem: 0.6, off: 0.016, salt: 6, rag: 0.4, rents: 3, rent: 0.35, glowHem: 0.55, col: cloth(0x3c322c, v.seed + 6, 0x0a0806) });
    },
  ],
};
/* what each is made of beneath what it wears; and how it stands (`st`), which is in its shape and not in its bones, so
   that no stance moves a blade: stoop (how far the head is carried forward, in metres), drop (a shoulder let fall: + the
   right, - the left), tilt and nod (the head thrown to a side, hung forward; radians), knee (one turned in) */
const BASE = {
  gate: [
    { bone: 0xc2bea8, pit: 0x0c0a0a, skin: 0x4a4034, eyes: 0.75, gaps: 0.25, lost: [9, 15], broken: [6], cracks: [[-40, 1.77, 5]], st: { stoop: 0.07, drop: -0.02, tilt: 0.0, nod: 0.12 } },
    { bone: 0xc8c2aa, pit: 0x0c0a0a, skin: 0x50442f, eyes: 0.75, gaps: 0.4, lost: [3, 17, 19], broken: [], cracks: [], st: { stoop: 0.02, drop: 0.045, tilt: -0.2, nod: 0.0, knee: 1 } },
    { bone: 0xb8b6a0, pit: 0x0c0a0a, skin: 0, eyes: 0.75, gaps: 0.3, lost: [12, 18], broken: [5, 14], cracks: [], st: { stoop: 0.12, drop: 0.02, tilt: 0.08, nod: 0.25 } },
    { bone: 0xccc4a8, pit: 0x0c0a0a, skin: 0x544632, hide: 0x7e6a50, eyes: 0.75, gaps: 0.5, lost: [16], broken: [1, 11], cracks: [], st: { stoop: 0.04, drop: -0.05, tilt: 0.24, nod: 0.05, knee: -1 } },
  ],
  grave: [
    { bone: 0xc4b894, pit: 0x0e0b08, skin: 0x4c3e2a, eyes: 0.7, gaps: 0.3, lost: [], broken: [], cracks: [], st: { stoop: 0.1, drop: 0, tilt: 0.0, nod: 0.3 } },
    { bone: 0xccbe98, pit: 0x0e0b08, skin: 0x54432c, hide: 0x86705a, cheeks: [1], eyes: 0.7, gaps: 0.45, lost: [14, 19], broken: [7], cracks: [], st: { stoop: 0.03, drop: 0.04, tilt: -0.26, nod: 0.0 } },
    { bone: 0xa89a76, pit: 0x0c0a07, skin: 0, eyes: 0.7, gaps: 0.6, lost: [2, 11, 13, 16], broken: [4, 9], cracks: [[-70, 1.76, 4]], stump: 'L', st: { stoop: 0.14, drop: -0.06, tilt: 0.15, nod: 0.2, knee: 1 } },
    { bone: 0xcec4a4, pit: 0x0e0b08, skin: 0x4a3c2a, eyes: 0.7, gaps: 0.2, lost: [18], broken: [], cracks: [], st: { stoop: 0.0, drop: 0.015, tilt: 0.06, nod: -0.06 } },
  ],
  burnt: [
    { bone: 0x6c625a, pit: 0x050403, skin: 0, eyes: 1, gaps: 0.4, lost: [5, 16], broken: [8, 13], cracks: [[-30, 1.775, 6], [70, 1.76, 5], [170, 1.77, 5]], glowing: 0.75, ribGlow: 0.4, limbGlow: 0.5, st: { stoop: 0.05, drop: 0.03, tilt: 0.18, nod: 0.1 } },
    { bone: 0x665c54, pit: 0x050403, skin: 0, eyes: 1, gaps: 0.3, lost: [19], broken: [], cracks: [], glowing: 0.7, ribGlow: 0.3, limbGlow: 0.45, st: { stoop: 0.09, drop: 0.05, tilt: -0.1, nod: 0.2 } },
    { bone: 0x70645a, pit: 0x050403, skin: 0x100c0a, hide: 0x4a3c34, eyes: 1, gaps: 0.5, lost: [], broken: [], cracks: [[20, 1.77, 4]], glowing: 0.7, ribGlow: 0, limbGlow: 0.4, st: { stoop: 0.15, drop: 0, tilt: 0.0, nod: 0.34 } },
    { bone: 0x645a52, pit: 0x050403, skin: 0, eyes: 1, gaps: 0.5, lost: [2, 7, 12], broken: [10, 15], cracks: [[-60, 1.77, 6], [110, 1.765, 5]], glowing: 0.8, ribGlow: 0.45, limbGlow: 0.55, stump: 'L', st: { stoop: 0.03, drop: -0.06, tilt: -0.24, nod: 0.0, knee: -1 } },
  ],
};
/* the stance, laid into the standing shape. Everything is nothing at the hands and the feet, which are where the bones
   put them: the grip stays on its hilt and the feet on the ground */
function stand(B, st) {
  const P = B.pos, n = P.length / 3, ct = Math.cos(st.tilt || 0), sn = Math.sin(st.tilt || 0), cn = Math.cos(st.nod || 0), snn = Math.sin(st.nod || 0), ny = 1.545;
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (y > ny) { const dx = x, dy = y - ny; x = dx * ct - dy * sn; y = ny + dx * sn + dy * ct; const dy2 = y - ny, dz = z; y = ny + dy2 * cn + dz * snn; z = -dy2 * snn + dz * cn; }
    const t = sm(1.02, 1.62, y), a = Math.abs(x);
    z -= (st.stoop || 0) * t * t; y -= 0.38 * (st.stoop || 0) * t * t;
    if (st.drop) { const sd = Math.sign(st.drop), k = sm(0.03, 0.17, x * sd) - 0.5 * sm(0.03, 0.17, -x * sd); y -= Math.abs(st.drop) * k * sm(1.16, 1.42, y) * sm(1.6, 1.5, y); }
    if (st.knee && x * st.knee > 0 && y < 0.95) x -= st.knee * 0.036 * gs(y - 0.52, 0.2) * sm(0.02, 0.06, a);
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
  }
}

function shapeDead(fam, n, far, shield) {
  const B = new Builder(DEAD_BONES), v = { ...BASE[fam][n], fam, n, shield, seed: 1000 + FAMILIES.indexOf(fam) * 100 + n * 17 };
  skull(B, v, far); jaw(B, v, far); spine(B, v, far); ribs(B, v, far); girdle(B, v, far); limbs(B, v, far); if (!far) skin(B, v); flesh(B, v, far); sinew(B, v, far);
  KIT[fam][n](B, v, far);
  if (v.st) stand(B, v.st);
  return B.geometry();
}
const GEO = new Map();
/* a row's, before its body is made (core/idle.js, `COMING`; Session 3880) */
export function* deadAhead(o) { const w = deadOf(o); for (const far of [false, true]) { deadGeometry(w.fam, w.n, far, !!w.shield && w.fam === 'gate' && (w.n === 0 || w.n === 2)); yield; } }
export function deadGeometry(fam, n, far, shield = false) { const k = fam + n + (far ? 'f' : 'n') + (shield ? 's' : ''); let g = GEO.get(k); if (!g) { g = shapeDead(fam, n, far, shield); GEO.set(k, g); } return g; }

/* one material a body, as every body has (it flashes when struck), all on one program. A point marked as ember gives
   the material's own light and takes none: the sockets, a crack, a hem that still burns. `uEmber` is HDR and goes
   into bloom, so it is small (CLAUDE.md: ten times too much is a flat orange figure) */
/* In the sea (`o.sea`; Session 4073): what is over the water is wet, and what is under it, seen from over it, goes into the water's own colour within half a metre and is a dark shape and then nothing.
   `uTop` is the height of the water where this one is (`userData.top`, set as it is put in its place). It is drawn before the water and lets what lies behind it through, still in one draw */
const SEA_WET = /* glsl */`{ float o_ = smoothstep(-0.02, 0.06, vWPos.y - uTop); vec3 Vw_ = normalize(vViewPosition), S_ = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz), Up_ = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float g_ = pow(max(dot(normal, normalize(S_ + Vw_)), 0.0), 38.0), e_ = pow(max(1.0 - max(dot(normal, Vw_), 0.0), 0.0), 2.5), t_ = max(dot(normal, Up_), 0.0);
  outgoingLight = outgoingLight * mix(1.0, 0.86, o_) + o_ * (uSunColor * g_ * 0.3 + uSkyColor * (e_ * 0.55 + pow(t_, 6.0) * 0.32) * (1.0 - 0.8 * smoothstep(0.4, 0.75, uSunDir.y))); }
`;
const SEA_UNDER = /* glsl */`if (cameraPosition.y > uTop) { float d_ = uTop - vWPos.y; if (d_ > 0.0) {
  vec3 lit_ = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28; float m_ = 1.0 - exp(-d_ * 7.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb * vec3(0.55, 0.8, 0.85), vec3(0.012, 0.044, 0.056) * lit_, m_); gl_FragColor.a = 0.92 * (1.0 - smoothstep(0.05, 0.95, d_)); } }
`;
export function deadMaterial(o = {}) {
  const flash = { value: 0 }, tint = { value: new THREE.Color(1, 1, 1) }, glow = { value: new THREE.Color(0, 0, 0) }, ember = { value: new THREE.Color(0.85, 0.27, 0.05) }, top = { value: 0 };
  const m = lambert({ vertexColors: true }, {
    key: o.sea ? 'deadsea' : 'dead', uniforms: { uFlash: flash, uTint: tint, uGlow: glow, uEmber: ember, ...(o.sea ? { uTop: top } : {}) },
    fpars: (o.sea ? 'uniform float uTop;\n' : '') + '#define RIM_K 0.28\nuniform float uFlash; uniform vec3 uTint; uniform vec3 uGlow; uniform vec3 uEmber; float em_ = 0.0;',
    fcolor: 'em_ = clamp(-vColor.b, 0.0, 1.0); diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0)) * uTint * (1.0 - em_);',
    flight: RIM + (o.sea ? SEA_WET : '') + 'outgoingLight = mix(outgoingLight, vec3(1.6, 1.25, 0.9), uFlash) + uGlow + uEmber * em_ * em_;', ffinal: o.sea ? SEA_UNDER : '',
  });
  m.userData = { flash, tint, glow, ember, top }; if (o.sea) m.transparent = true;
  return m;
}

/* which of the twelve a row is. The family is the place's; the one of four comes of the id, from a stream of its own */
const BURNT = /^embers:/, GRAVE = /^(crypt|barrow|torn|heath|rath|vault|chapel)[a-z-]*:/;
const famOf = (o, id) => o.family || (o.dead && o.dead.fam) || (BURNT.test(id) || o.zone === 'iron-embers' ? 'burnt' : GRAVE.test(id) || o.zone === 'crypt' ? 'grave' : 'gate');
/* Which way a row fights (actors/deadways.js; Session 3643): 'wall', a shield soldier, for about one in four of the
   gates' soldiers; 'rise', one that rises once, for about one in four of the graves' dead; nothing for the rest and for
   all the burnt. By the row's id, so a place is the same each visit: those of one place are numbered in a row, a
   stream keyed by the place says which of each four it is, and so a place of eight has two and never five. By hand
   where chance is poor: of the three a new character wakes among, the first two are plain and the last (`crypt:2`) is
   the first that rises, met when a blade is already in the hand. A row's own `way` (a jump-in's) is taken as given */
export const WAY_EACH = 4;
export function deadWay(o = {}) {
  if (o.way !== undefined) return o.way || null;
  const id = String(o.id || ''), fam = famOf(o, id); if (fam === 'burnt' || /^dead(show|fight):/.test(id)) return null;   /* (the showing floor's rows say their own) */
  const first = /^crypt:(\d+)$/.exec(id); if (first) return +first[1] === 2 ? 'rise' : null;
  const m = /^(.*?)(\d+)$/.exec(id), r = rng('deadway:' + (m ? m[1] : id)), at = Math.floor(r() * WAY_EACH) % WAY_EACH;
  if ((at + (m ? +m[2] : 0)) % WAY_EACH) return null;
  return fam === 'gate' ? 'wall' : 'rise';
}
export function deadOf(o = {}) {
  const way = deadWay(o), shield = way === 'wall';
  if (o.dead) return { ...o.dead, shield };
  const id = String(o.id || ''), fam = famOf(o, id);
  /* the three a new character wakes among are a first enemy: plain to read, and not alike */
  const first = /^crypt:(\d+)$/.exec(id); if (first) return { fam: 'grave', n: [1, 0, 3][+first[1] % 3] };
  /* those of one place are numbered in a row (`hall:3`, `embers:ash:1`): the place's stream says where its four begin, and
     the number steps through them, so two who stand together are never the same one */
  const m = /^(.*?)(\d+)$/.exec(id), r = rng('dead:' + (m ? m[1] : id)); let n = (Math.floor(r() * EACH) + (m ? +m[2] : 0)) % EACH;
  /* a shield soldier is one of the two that bear a shield; and nobody else is drawn with one (`buildDead`) */
  if (shield && n % 2) n -= 1;
  return { fam, n, shield };
}

/* a body: what rig.js's buildHuman hands back, and a far body on the same bones */
export function buildDead(which = {}, o = {}) {
  const fam = KIT[which.fam] ? which.fam : 'gate', n = (which.n | 0) % EACH;
  const skel = makeSkeleton(DEAD_BONES), mat = deadMaterial(o), shield = !!which.shield && fam === 'gate' && (n === 0 || n === 2), mesh = new THREE.SkinnedMesh(deadGeometry(fam, n, false, shield), mat);
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); mesh.frustumCulled = false;
  const far = new THREE.SkinnedMesh(deadGeometry(fam, n, true, shield), mat); far.bind(mesh.skeleton, mesh.bindMatrix); far.castShadow = true; far.receiveShadow = true; far.frustumCulled = false; far.visible = false;
  const root = new THREE.Group(); root.add(mesh, far);
  const bones = {}; for (const d of HUMAN_BONES) bones[d[0]] = skel.bones[d[0]];
  return { root, mesh, farMesh: far, bones, more: { jaw: skel.bones.jaw }, list: skel.list.filter((b) => bones[b.name]), rest: skel.rest, defs: DEAD_BONES, spec: { skull: true, hairStyle: 'bald', dead: { fam, n } }, dead: { fam, n },
    tris: mesh.geometry.index.count / 3, farTris: far.geometry.index.count / 3 };
}

/* ---- how they carry themselves ------------------------------------------------------------------------------------
   Laid over the animator's pose after it is made, on the head, the neck, the jaw, the left arm and the feet only: the
   sword arm and the trunk are the fight's, and nothing here moves a blade. None of it is read by anything. */
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
export const WALLPOSE = { arm: [0.34, 0, 0.1], fore: [0.1, 0, 0] };
/* down on both knees, the shins laid back along the floor and the trunk bowed, `k` of the way from the pose the animator made: for a row that
   says `knees` (the ring fort's five in the first act; Session 3799). The kind's own rest is a crouch on its feet, and stays so for every other */
const KNEES = { hips: 0.52, lean: -0.2, thigh: 0.4, spine: -0.16, chest: -0.12, neck: -0.42, head: -0.34 };
function onKnees(b, k) {
  const K = KNEES, to = (bone, x, z = 0) => bone.quaternion.slerp(_q.setFromEuler(_e.set(x, 0, z)), k);
  b.hips.position.y += (K.hips - b.hips.position.y) * k; to(b.hips, K.lean); to(b.spine, K.spine); to(b.chest, K.chest); to(b.neck, K.neck); to(b.head, K.head);
  for (const [s, d] of [['R', 1], ['L', -1]]) { to(b['thigh' + s], K.thigh, 0.09 * d); to(b['shin' + s], -(Math.PI / 2 + K.lean + K.thigh) - 0.04); to(b['foot' + s], -1.25); }
}
export function deadLife(foe, o = {}) {
  const rig = foe.rig, b = rig.bones, jawB = rig.more.jaw, r = rng('deadlife:' + foe.id), ph = r() * 20, side = r() < 0.5 ? 1 : -1, lolls = 0.5 + r() * 0.5, drag = r() < 0.6 ? (r() < 0.5 ? 'R' : 'L') : null;
  const S = { t: ph, jaw: 0.5, up: 0, woke: 0, far: false, kn: o.knees ? 1 : 0 };
  const add = (bone, x, y, z) => { _q.setFromEuler(_e.set(x, y, z)); bone.quaternion.multiply(_q); };
  const up = foe.anim.update.bind(foe.anim);
  foe.anim.update = (dt, s) => {
    /* one stood up to be looked at (the jump-in `dead-show`) does not kneel as the kind does at rest */
    if (o.stands && s && s.mode === 'stagger' && foe.ai === 'idle' && foe.mode !== 'stagger') s.mode = 'move';
    up(dt, s);
    /* near or far */
    if (G.cam && G.cam.c) { rig.root.getWorldPosition(_v); G.cam.c.getWorldPosition(_w); const d = _v.distanceTo(_w), far = d > (S.far ? FAR - 1.5 : FAR + 1.5); if (far !== S.far) { S.far = far; rig.farMesh.visible = far; rig.mesh.visible = !far; } }
    if (!s || s.mode === 'dead' || foe.anim.rag) return;
    S.t += dt; const t = S.t, down = s.mode === 'stagger' && !foe.act && foe.ai === 'idle' && !o.stands, fight = !!s.action, moving = Math.hypot(s.vx || 0, s.vz || 0);
    /* where one rises: the head hangs on the breast while it kneels, comes up late and with a jerk, and the jaw falls open as it does */
    S.up += ((down ? 0 : 1) - S.up) * Math.min(1, dt * (down ? 6 : 2.2)); if (!down && S.woke < 1) S.woke = Math.min(1, S.woke + dt * 0.8); if (down) S.woke = 0;
    const hang = 1 - S.up, jerk = Math.sin(S.woke * Math.PI) * (1 - S.woke);
    /* the head lolls to one side and rights itself with a start; in a blow it is let go and follows late */
    const loll = lolls * (0.2 + 0.1 * Math.sin(t * 0.43) + 0.07 * Math.sin(t * 1.31 + 1)) * (fight ? 0.45 : 1), twitch = Math.pow(Math.max(0, Math.sin(t * 0.83 + ph)), 40) * 0.3;
    add(b.neck, 0.5 * hang + 0.1 * loll, 0, side * (0.14 * loll + 0.1 * jerk));
    add(b.head, 0.42 * hang - 0.16 * jerk + 0.05 * Math.sin(t * 0.7), side * (0.1 * Math.sin(t * 0.37) - twitch), side * (loll * 0.75 - twitch * 0.6));
    if (o.knees && (down || S.kn > 0.002)) onKnees(b, S.kn += ((down ? 1 : 0) - S.kn) * Math.min(1, dt * (down ? 8 : 5)));
    /* the jaw hangs, swings with the step, and drops when it strikes or cries out */
    const want = down ? 0.08 : fight ? 0.95 : 0.42 + 0.16 * Math.sin(t * 1.7) + 0.2 * jerk + 0.25 * sat(moving / 2.4) * Math.abs(Math.sin(t * 5.2));
    S.jaw += (want - S.jaw) * Math.min(1, dt * (fight ? 14 : 5)); jawB.quaternion.setFromEuler(_e.set(-0.5 * S.jaw, 0, side * 0.06 * S.jaw));
    /* the arm with no sword in it hangs dead and swings behind the body's turn */
    /* a shield soldier carries the shield before it, its face over the rim: the arm that bears it is set, not left to the
       animator's guard (which is a hand's, and turns boards on a forearm edge-on); it comes down as a blow begins */
    if (foe.wall) { S.sh = (S.sh || 0) + ((foe.block && !down ? 1 : 0) - (S.sh || 0)) * Math.min(1, dt * 9); const k = S.sh;
      if (k > 0.01) { _q.setFromEuler(_e.set(WALLPOSE.arm[0], WALLPOSE.arm[1], WALLPOSE.arm[2])); b.armL.quaternion.slerp(_q, k); _q.setFromEuler(_e.set(WALLPOSE.fore[0], WALLPOSE.fore[1], WALLPOSE.fore[2])); b.foreL.quaternion.slerp(_q, k); add(b.neck, 0.2 * k, 0, 0); add(b.spine, 0.1 * k, 0, 0); } }
    else if (!fight && !down) { add(b.armL, 0.1 * Math.sin(t * 0.9), 0, -0.07 * lolls); add(b.foreL, -0.12 - 0.08 * Math.sin(t * 0.9 + 0.6), 0, 0); add(b.handL, 0.25, 0, 0.2 * side); }
    /* one foot is dragged: turned in, its toe down */
    if (drag && !down && !fight) { add(b['foot' + drag], 0.16 * sat(moving / 1.5), (drag === 'R' ? -1 : 1) * 0.34, 0); add(b['toe' + drag], 0.3 * sat(moving / 1.5), 0, 0); }
  };
}

/* ---- what is in the hand ------------------------------------------------------------------------------------------
   The rusty sword's reach and its move, drawn four ways: as it was, notched, snapped a hand short of its point with the
   point's length made up by a spur of the break, and a falchion's heavy cleaver of the same length. Each is the rusty
   sword to everything that asks (its `userData`), so the blade a blow is tested with is the one it always was. */
const BLADES = [];
function blades() {
  if (BLADES.length) return BLADES;
  const base = heldItem('rusty'), len = 0.88, mk = (prof, c, notch) => {
    const pos = [], col = [], ind = [], n = prof.length; _col.set(c);
    prof.forEach(([z, up, dn, t], k) => { for (const p of [[0, up, z], [t, (up + dn) / 2, z], [0, dn, z], [-t, (up + dn) / 2, z]]) { pos.push(...p); const bare = hsh(k, pos.length, 9) < 0.18 ? 1.9 : 1, sh = (0.55 + 0.5 * hsh(k, pos.length, 7) - (notch && notch.includes(k) ? 0.2 : 0)) * bare; col.push(_col.r * sh, _col.g * sh * (bare > 1 ? 1 : 0.8), _col.b * sh * (bare > 1 ? 1.05 : 0.62)); } });
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < 4; i++) { const a = k * 4 + i, b = k * 4 + (i + 1) % 4; ind.push(a, a + 4, b, b, a + 4, b + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
  };
  const w = 0.027, t = 0.007;
  const notched = [[-0.1, w, -w, t], [-0.2, w, -w, t], [-0.26, w * 0.4, -w, t], [-0.3, w, -w, t], [-0.46, w * 0.95, -w * 0.95, t], [-0.5, w * 0.95, -w * 0.3, t], [-0.55, w * 0.9, -w * 0.9, t], [-0.72, w * 0.8, -w * 0.8, t * 0.8], [-0.8, w * 0.7, -w * 0.2, t * 0.7], [-len, 0.002, -0.002, 0.001]];
  const snapped = [[-0.1, w, -w, t], [-0.4, w, -w, t], [-0.6, w * 0.95, -w * 0.95, t], [-0.66, w * 0.9, -w * 0.5, t], [-0.7, w * 0.9, w * 0.1, t * 0.8], [-0.8, w * 0.86, w * 0.5, t * 0.6], [-len, w * 0.8, w * 0.72, 0.001]];
  const cleaver = [[-0.1, w * 0.8, -w * 0.8, t], [-0.3, w, -w * 0.9, t], [-0.55, w * 1.5, -w, t], [-0.74, w * 2.0, -w * 1.05, t * 0.9], [-0.82, w * 1.9, -w * 0.9, t * 0.8], [-len, -w * 0.2, -w * 0.8, 0.001]];
  /* a material of its own: the shared metal's rim (RIM_K 1.6) lit a rusted edge pale blue, the brightest thing on one */
  const mat = lambert({ vertexColors: true }, { key: 'deadblade', fpars: '#define RIM_K 0.12', flight: RIM });
  const plain = [[-0.1, w, -w, t], [-0.3, w, -w, t], [-0.52, w * 0.92, -w * 0.92, t], [-len * 0.82, w * 0.8, -w * 0.8, t * 0.8], [-len, 0.002, -0.002, 0.001]];
  for (const prof of [plain, notched, snapped, cleaver]) {
    /* the hilt is the rusty sword's own: its blade is taken out and this one put in */
    const m = base.clone(); m.userData = { ...base.userData };
    const src = m.geometry.clone(), P = src.attributes.position, C = src.attributes.color, keep = [];
    for (let i = 0; i < P.count; i += 3) { let hilt = true; for (let k = 0; k < 3; k++) if (P.getZ(i + k) < -0.105) hilt = false; if (hilt) keep.push(i, i + 1, i + 2); }
    const g2 = mk(prof, 0x4a3424, prof === notched ? [2, 5, 8] : null), n = keep.length + g2.attributes.position.count, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    keep.forEach((i, k) => { pos.set([P.getX(i), P.getY(i), P.getZ(i)], k * 3); col.set(C ? [C.getX(i) * 0.5, C.getY(i) * 0.48, C.getZ(i) * 0.45] : [0.15, 0.12, 0.1], k * 3); nor.set([src.attributes.normal.getX(i), src.attributes.normal.getY(i), src.attributes.normal.getZ(i)], k * 3); });
    pos.set(g2.attributes.position.array, keep.length * 3); col.set(g2.attributes.color.array, keep.length * 3); nor.set(g2.attributes.normal.array, keep.length * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    m.geometry = g; m.material = mat; BLADES.push(m);
  }
  return BLADES;
}
export function deadBlade(o = {}) {
  let k = 0; try { const r = rng('deadblade:' + (o.id || '')); k = Math.floor(r() * 4) % 4; if (/^crypt:\d+$/.test(String(o.id || ''))) k = 0; const L = blades(); const m = L[k].clone(); m.userData = { ...L[k].userData }; return m; } catch (e) { return heldItem('rusty'); }
}

/* ---- two links to look at them on (game/jumps.js: `dead-show`, `dead-fight`) ----------------------------------------
   The west road by the vale's ford, where the new figure's fight is. On `dead-show` all twelve stand in their three
   families, a row each, and see nothing until they are struck; on `dead-fight` one of each family is twelve metres off. */
export const DEAD_SHOW = { x: -190, z: 150.9, yaw: Math.PI / 2, from: 7 };
export function deadRows() {
  const S = DEAD_SHOW, fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw), rows = [];
  if (flag('dead-show')) FAMILIES.forEach((fam, f) => { for (let n = 0; n < EACH; n++) rows.push({ id: `deadshow:${fam}:${n}`, kind: 'dead', dead: { fam, n }, way: fam === 'gate' && n % 2 === 0 ? 'wall' : null /* the two who bear shields use them */, stands: true, sight: 0, x: S.x - fx * f * 2.6 + rx * (n - 1.5) * 1.7, z: S.z - fz * f * 2.6 + rz * (n - 1.5) * 1.7, yaw: S.yaw }); });
  if (flag('dead-fight')) FAMILIES.forEach((fam, f) => rows.push({ id: `deadfight:${fam}`, kind: 'dead', dead: { fam, n: [0, 3, 2][f] }, x: S.x + rx * (f - 1) * 1.8, z: S.z + rz * (f - 1) * 1.8, yaw: S.yaw }));
  /* one of each way alone, a few steps ahead (`dead-shield`, `dead-rise`) */
  if (flag('dead-shield')) rows.push({ id: 'deadway:wall', kind: 'dead', dead: { fam: 'gate', n: 0 }, way: 'wall', x: S.x, z: S.z, yaw: S.yaw });
  if (flag('dead-rise')) rows.push({ id: 'deadway:rise', kind: 'dead', dead: { fam: 'grave', n: 1 }, way: 'rise', x: S.x, z: S.z, yaw: S.yaw });
  return rows;
}
