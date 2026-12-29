/* global THREE */
/* Varek's head, neck and hands (Session 3995), from the two sheets of him (OG-013 and OG-086, docs/art/). A bald skull with
   its bones in it: the temples and the cheeks sunk, the cheekbones and the brow standing out of them, pale eyes far back
   under heavy lids, a long narrow nose, a thin level mouth, tendons in the neck. A man of sixty who does not sleep.
   What is finer than a few millimetres (lines, veins, the pale marks) is painted, into one picture for the colour and one
   for the height, so it is lit as skin is. He is nobody's likeness, and nothing of the villains named on the sheets is here.

   The face hangs on the bones every new face has (actors/figure.js), so `gaze.js` and `mood.js` move it as they move
   everybody's; its hands have a bone to every joint of every finger (HAND_BONES), which are his own. */
import { Sheets, clamp01, sm, lerp, gs, pw, C, mul, mixc, wmix, roll, curve } from './varek-mesh.js';

const PI = Math.PI, D = PI / 180;
/* the head is made about HP and set down HS times that size about HQ: smaller on his body than other people's are on
   theirs, so he is nine heads tall and not seven and a half */
export const HS = 0.92, HP = [0, 1.56, -0.005], HQ = [0, 1.576, -0.003];
export const set = (p) => [HQ[0] + (p[0] - HP[0]) * HS, HQ[1] + (p[1] - HP[1]) * HS, HQ[2] + (p[2] - HP[2]) * HS];
const EYE = { x: 0.0334, y: 1.6835, z: -0.0725, r: 0.0132 }, MOUTH = 1.6135, MW = 0.0262, CHIN = 1.553, TOP = 1.807;
const SKIN = C(0x7f7875), PALE = '#d2c9bd';

/* the bones of the face, put where his features are */
export function faceBones(defs) {
  const at = { jaw: [0, 1.652, 0.012], lids: [0, EYE.y, EYE.z], eyeR: [EYE.x, EYE.y, EYE.z], eyeL: [-EYE.x, EYE.y, EYE.z], brow: [0, 1.703, EYE.z], under: [0, EYE.y, EYE.z], cornR: [MW, MOUTH, -0.088], cornL: [-MW, MOUTH, -0.088], cornRj: [MW, MOUTH, -0.088], cornLj: [-MW, MOUTH, -0.088], lipU: [0, 1.62, -0.096], lipL: [0, 1.606, -0.096], browR: [0.045, 1.703, EYE.z], browL: [-0.045, 1.703, EYE.z] };
  for (const d of defs) if (at[d[0]]) { const q = set(at[d[0]]); d[2] = q[0]; d[3] = q[1]; d[4] = q[2]; }
  return defs;
}

// ---- the skull, in slices: [height, half its width, its front, its back, how square]
const SK = curve([
  [1.553, 0.013, -0.078, -0.066, 2], [1.5575, 0.0245, -0.0852, -0.06, 2.2], [1.564, 0.0325, -0.0888, -0.05, 2.3], [1.574, 0.0398, -0.0892, -0.034, 2.2], [1.586, 0.0472, -0.0875, -0.015, 2], [1.598, 0.0528, -0.0882, 0.004, 1.88],
  [1.61, 0.0556, -0.0912, 0.022, 1.85], [1.624, 0.0576, -0.0925, 0.043, 1.88], [1.638, 0.0597, -0.0918, 0.061, 1.92], [1.652, 0.0628, -0.09, 0.0755, 2], [1.668, 0.0658, -0.0885, 0.087, 2.12], [1.685, 0.0682, -0.0888, 0.0952, 2.25],
  [1.7, 0.0702, -0.092, 0.0995, 2.28], [1.715, 0.0725, -0.0938, 0.1015, 2.2], [1.733, 0.0742, -0.0922, 0.1005, 2.1], [1.751, 0.073, -0.0862, 0.0955, 2.03], [1.767, 0.0685, -0.0762, 0.0865, 2], [1.782, 0.0597, -0.0605, 0.073, 2], [1.794, 0.0472, -0.0425, 0.0565, 2], [1.802, 0.0318, -0.023, 0.0375, 2], [1.806, 0.0165, -0.0065, 0.0215, 2], [1.807, 0.002, 0.0065, 0.0095, 2],
]);
/* how far the skin stands out of that, by where it is across the face and up it */
function relief(x, y) {
  x /= 1.07; const ax = Math.abs(x), sd = x < 0 ? -1 : 1; let d = 0;
  /* the brow: a hard ridge that hangs over the eyes, low by the nose and running out over the temple; the frown's two folds over the nose */
  const by = 1.7 + 0.0058 * sm(0.01, 0.045, ax) - 0.004 * sm(0.05, 0.068, ax);
  d += 0.0074 * gs(y - by, y > by ? 0.0085 : 0.0056) * sm(0.002, 0.016, ax) * sm(0.07, 0.05, ax); d += 0.0028 * gs(x, 0.011) * gs(y - 1.704, 0.009);
  d -= 0.0022 * gs(ax - 0.0062, 0.0021) * gs(y - 1.7035, 0.0085);
  /* the sockets, deep, and deepest at their inner corners */
  d -= 0.0082 * gs(ax - 0.0308, 0.0148) * gs(y - 1.6865, y > 1.6865 ? 0.0092 : 0.0085); d -= 0.0046 * gs(ax - 0.0165, 0.0055) * gs(y - 1.689, 0.008);
  /* the bag under the eye and the trough beneath it, run out toward the cheekbone */
  { const q = y - (1.6705 - 0.0035 * gs(ax - 0.03, 0.014)); d += 0.0019 * gs(ax - 0.031, 0.013) * gs(q, 0.0033) - 0.0024 * gs(ax - 0.027, 0.015) * gs(q + 0.0068, 0.0031); }
  /* temples sunk; cheekbones; under them the cheek drawn in on the teeth; the jaw's muscle behind that */
  d -= 0.0048 * gs(ax - 0.0665, 0.0125) * gs(y - 1.722, 0.0175); d += 0.0018 * gs(ax - 0.052, 0.006) * gs(y - 1.728, 0.02);
  { const c = 1.6605 + 0.16 * (ax - 0.05); d += 0.0046 * gs(ax - 0.053, 0.0135) * gs(y - c, y > c ? 0.0098 : 0.0098); d += 0.0022 * gs(ax - 0.041, 0.009) * gs(y - 1.6595, 0.007); }
  { const c = 1.63 + 0.85 * (ax - 0.045); d -= 0.0056 * gs(ax - 0.0465, 0.0125) * gs(y - c, 0.0125); }
  d += 0.0036 * gs(ax - 0.0535, 0.0085) * gs(y - 1.5985, 0.013);
  /* the nose: narrow and long, a high bridge with a slight bend in it, a tip that turns down a little */
  if (y > 1.628 && y < 1.708) {
    const t = clamp01((1.699 - y) / 0.053), h = (y >= 1.6465 ? lerp(0.009, 0.0228, Math.pow(t, 0.95)) : 0.0228 * Math.pow(sm(1.6265, 1.6462, y), 0.8)) * sm(1.7075, 1.692, y), s = lerp(0.0051, 0.0086, Math.pow(t, 1.3));
    d += h * Math.exp(-0.5 * Math.pow(ax / s, 2.2)); d += 0.0026 * gs(x, 0.006) * gs(y - 1.679, 0.0085);
    d += 0.0078 * gs(ax - 0.0122, 0.0042) * gs(y - 1.6405, 0.0056); d += 0.0014 * gs(ax, 0.0062) * gs(y - 1.6455, 0.006); d -= 0.002 * gs(ax - 0.0095, 0.0022) * gs(y - 1.6495, 0.004);
  }
  /* the fold from the nose to beside the mouth, and the one from the mouth's corner down */
  { const t = clamp01((1.647 - y) / 0.041), c = lerp(0.0178, 0.0345, Math.pow(t, 0.8)), k = sm(1.65, 1.642, y) * sm(1.6, 1.61, y); d -= 0.0026 * gs(ax - c, 0.0022) * k; d += 0.0018 * gs(ax - c - 0.0055, 0.0045) * k; }
  { const t = clamp01((1.611 - y) / 0.034), c = lerp(0.0285, 0.0295, t); d -= 0.0019 * gs(ax - c, 0.002) * sm(1.613, 1.606, y) * sm(1.576, 1.586, y); }
  /* the mouth: thin, wide, level, its corners set a little down; the groove over it */
  const l = y - MOUTH, in1 = sm(MW + 0.002, MW - 0.008, ax);
  d += 0.0024 * gs(x, 0.024) * gs(y - 1.619, 0.013); d += 0.0011 * gs(l - 0.0026, 0.0024) * in1; d += 0.0017 * gs(l + 0.0042, 0.0034) * sm(MW - 0.003, 0.006, ax); d -= 0.0026 * gs(l, 0.0013) * sm(MW, MW - 0.007, ax);
  d -= 0.0014 * gs(x, 0.0031) * sm(1.6175, 1.622, y) * sm(1.636, 1.63, y); d -= 0.0025 * gs(y - 1.5965, 0.0052) * sm(0.028, 0.006, ax);
  /* a square chin, cleft by a hair */
  d += 0.0042 * gs(ax - 0.0085, 0.0105) * gs(y - 1.575, 0.0105); d -= 0.0004 * gs(x, 0.003) * gs(y - 1.572, 0.007);
  /* never the same twice: one side is a little lower and leaner */
  d += 0.0008 * sd * gs(ax - 0.05, 0.016) * gs(y - 1.655, 0.02) - 0.0006 * sd * gs(ax - 0.04, 0.02) * gs(y - 1.702, 0.008);
  /* the skull's own seams */
  d -= 0.0006 * gs(x - 0.004, 0.004) * sm(1.735, 1.76, y);
  return d * sm(0.085, 0.062, ax);
}
/* the eye's opening, in degrees on the ball: the upper lid heavy and low over the iris, straighter than an almond, falling to its outer corner */
const HALF = 60 * D, bow = (a, e) => Math.pow(Math.max(0, 1 - (a / HALF) * (a / HALF)), e), lidUp = (a, sx) => 13 * D * bow(a, 0.5) * (1 - 0.12 * sx * (a / HALF)) - 0.05 * sx * a, lidLo = (a, sx) => -20 * D * bow(a, 0.8) - 0.05 * sx * a;
/* the face's skin goes over the ball as skin does: round the opening it lies on it, and everywhere else it is whichever of the two stands further out */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function overBall(x, y, z) {
  const sx = x < 0 ? -1 : 1, dx = x - EYE.x * sx, dy = y - EYE.y, R = EYE.r + 0.0013, q = R * R - dx * dx - dy * dy; const shell = q > 0 ? EYE.z - Math.sqrt(q) : EYE.z + 0.012, on = smin(z, shell, 0.006);
  const a = Math.asin(Math.max(-1, Math.min(1, dx / EYE.r))), b = Math.asin(Math.max(-1, Math.min(1, dy / (EYE.r * Math.max(0.2, Math.cos(a)))))), over = b > 0 ? b - lidUp(a, sx) : lidLo(a, sx) - b, side = Math.abs(a) - HALF, f = Math.max(sm(0.02, 0.2, over), sm(-0.02, 0.12, side));
  return lerp(EYE.z - 0.004, on, f);
}
function headAt(y, phi, plain) {
  y = Math.min(TOP, Math.max(CHIN, y)); const k = SK(y), cs = Math.cos(phi), sn = Math.sin(phi), e = 2 / k[4], zc = Math.min(0, k[3]);
  let x = k[1] * 1.135 * pw(sn, e) * (1 - 0.07 * Math.pow(Math.max(0, cs), 1.3)), z = cs > 0 ? zc - (zc - k[2]) * pw(cs, e) : zc + (k[3] - zc) * Math.pow(-cs, e);
  if (cs < 0 && y < 1.668 && y > 1.59) x *= 1 - (0.12 * sm(0, -0.4, cs) + 0.08 * sm(-0.3, -0.8, cs)) * sm(1.65, 1.618, y);
  /* the back of the skull is full, and drawn in over the nape */
  if (cs > 0 && !plain) { const d = relief(x, y), nx = x * (d < 0 ? 0.16 : 0.5), nz = z - 0.03, nl = Math.hypot(nx, nz) || 1; x += (d * nx) / nl; z += (d * nz) / nl; if (Math.abs(y - EYE.y) < 0.024 && Math.abs(Math.abs(x) - EYE.x) < 0.024) z = overBall(x, y, z); }
  return [x, y, z];
}
/* the angle round the head at which the bare skull is x across, at height y */
function phiAt(x, y) { const s = x < 0 ? -1 : 1; x = Math.abs(x); let a = 0, b = PI / 2; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (headAt(y, m, true)[0] < x) a = m; else b = m; } return s * (a + b) / 2; }
/* the head's place in the picture: the face has more than its share of the width */
const WARP = 0.46, uOf = (phi) => { const t = phi / PI; let u = t; for (let i = 0; i < 6; i++) u -= (WARP * u + (1 - WARP) * u * u * u - t) / (WARP + 3 * (1 - WARP) * u * u); return 0.5 + 0.5 * u; }, phiOf = (u) => { const k = u * 2 - 1; return PI * (WARP * k + (1 - WARP) * k * k * k); };
const HV = 0.56, vOf = (y) => ((y - CHIN) / (TOP - CHIN)) * HV;   /* (the rest of the picture is the neck's and the hands') */
const HEADC = [0, 1.69, 0.006];

function faceW(x, y, z, row) {
  const ax = Math.abs(x), front = sm(-0.015, -0.055, z), yy = row ? MOUTH : y, dy = yy - MOUTH;
  /* how far the jaw carries it: all of the chin, none of the upper lip, and by degrees over the cheek */
  const b = 0.0006 + 0.034 * sm(MW - 0.004, 0.062, ax); let j = row ? (row < 0 ? 1 : 0) : 1 - sm(-b, b, dy); if (row) j = lerp(0.5, j, sm(MW + 0.001, MW - 0.004, ax)); j *= sm(0.04, 0, z);
  const c = 0.85 * front * gs(ax - MW, ax < MW ? 0.011 : 0.015) * gs(dy, 0.013), up = 0.85 * front * gs(ax, 0.013) * gs(dy - 0.003, 0.0055) * (row ? (row > 0 ? 1 : 0) : dy > 0 ? 1 : 0) * (1 - c), lo = 0.85 * front * gs(ax, 0.013) * gs(dy + 0.004, 0.006) * (row ? (row < 0 ? 1 : 0) : dy < 0 ? 1 : 0) * (1 - c);
  const br = 0.9 * front * gs(y - 1.704, 0.0085) * sm(0.002, 0.014, ax) * sm(0.068, 0.045, ax), S = x >= 0 ? 'R' : 'L', left = Math.max(0, 1 - c - up - lo - br);
  return { head: left * (1 - j), jaw: left * j, ['corn' + S]: c * (1 - j), ['corn' + S + 'j']: c * j, lipU: up, lipL: lo, ['brow' + S]: br };
}

function head(M) {
  const nu = 69, YS = [CHIN, 1.5545, 1.5565];
  for (let y = 1.559; y < MOUTH - 0.003; y += 0.0046) YS.push(y); YS.push(MOUTH - 0.0021, MOUTH - 0.0003); const jm = YS.length - 1; YS.push(MOUTH + 0.0003, MOUTH + 0.002); for (let y = MOUTH + 0.0045; y < 1.715; y += y > 1.662 && y < 1.707 ? 0.0026 : 0.0042) YS.push(y); for (let y = 1.72; y < 1.79; y += 0.0085) YS.push(y); YS.push(1.7935, 1.7985, 1.8025, 1.8055, 1.807);
  const P = [], b0 = M.n;
  const line = (x) => { const ax = Math.abs(x); return -0.0007 * gs(ax, 0.004) + 0.0005 * gs(ax - 0.009, 0.004) - 0.0019 * sm(0.012, MW, ax); };   /* (the mouth's line sinks to its corners) */
  M.grid(nu, YS.length, (i, j) => {
    const y = YS[j], phi = phiOf(i / (nu - 1)), row = j === jm ? -1 : j === jm + 1 ? 1 : 0; let p = headAt(y, phi);
    if (Math.cos(phi) > 0 && Math.abs(y - MOUTH) < 0.016) { let yy = y; if (row && Math.abs(p[0]) > MW - 0.001) yy = MOUTH; p = [p[0], yy + line(p[0]) * gs(y - MOUTH, 0.008), p[2]]; }
    P.push(p);
    /* the light that never reaches in: under the brow, the cheekbone, the lip and the jaw */
    const ax = Math.abs(p[0]), f = Math.cos(phi) > 0 ? 1 : 0; let k = 1; k *= 1 - f * 0.62 * gs(ax - 0.03, 0.0165) * gs(y - 1.6905, 0.0095); k *= 1 - f * 0.34 * gs(ax - 0.05, 0.014) * gs(y - 1.632, 0.016); k *= 1 - f * 0.22 * gs(ax, 0.01) * gs(y - 1.6345, 0.0036); k *= 1 - f * 0.16 * gs(y - 1.5965, 0.0045) * sm(0.026, 0.008, ax); k *= 1 - 0.5 * sm(1.57, 1.555, y) * sm(-0.082, -0.06, p[2]) - 0.3 * sm(0.2, -0.3, Math.cos(phi)) * sm(1.625, 1.6, y);
    return { p: set(p), c: mul([1, 1, 1], k), w: faceW(p[0], y, p[2], row), uv: [i / (nu - 1), vOf(y)] };
  }, { wrap: true, capA: true, capB: true, out: set(HEADC) });
  /* beyond its corners the two rows of the mouth's line are one skin */
  for (let i = 0; i < nu; i++) if (Math.abs(P[jm * nu + i][0]) > MW + 0.001 || P[jm * nu + i][2] > -0.05) M.weld.push(b0 + jm * nu + i, b0 + (jm + 1) * nu + i);
  /* the dark behind the lips, and the edge of the upper teeth */
  const cols = []; for (let i = 0; i < nu; i++) if (Math.abs(P[jm * nu + i][0]) < MW + 0.0015 && P[jm * nu + i][2] < -0.05) cols.push(i);
  M.grid(cols.length, 4, (i, j) => { const up = P[(jm + 1) * nu + cols[i]], lo = P[jm * nu + cols[i]], e = i && i < cols.length - 1 ? 1 : 0, q = j < 2 ? up : lo, r = j < 2 ? 1 : -1, back = j === 1 || j === 2; return { p: set([q[0] * (back ? 0.9 : 1), q[1], q[2] + (back ? 0.013 * e + 0.001 : 0.0004)]), c: back ? [0.006, 0.002, 0.002] : [0.1, 0.05, 0.05], w: faceW(q[0], MOUTH, q[2], r), uv: BLANK }; }, { out: [0, MOUTH, 0.05] });
  const tc = cols.filter((c) => Math.abs(P[jm * nu + c][0]) < MW * 0.7);
  M.grid(tc.length, 2, (i, j) => { const q = P[(jm + 1) * nu + tc[i]]; return { p: set([q[0] * 0.93, MOUTH + (j ? -0.0012 : 0.0045), q[2] + 0.0045]), c: mul([0.5, 0.46, 0.38], j ? 1 : 0.5), w: { head: 1 }, uv: BLANK }; }, { out: [0, MOUTH, 0.05] });
  /* the nostrils */
  for (const sx of [1, -1]) M.grid(5, 4, (i, j) => { const x = 0.0032 + i * 0.0021, y = 1.6318 + j * 0.0021 + 0.0006 * i, p = headAt(y, phiAt(x * sx, y)), e = i > 0 && i < 4 && j > 0 && j < 3; return { p: set([p[0], p[1] - 0.0003, p[2] - (e ? 0.0002 : -0.0009)]), c: e ? [0.035, 0.018, 0.016] : [0.5, 0.42, 0.4], w: { head: 1 }, uv: BLANK }; }, { out: set(HEADC) });
  eyes(M); ears(M);
}
const BLANK = [0.004, 0.996];   /* a place in the picture that is left white and level: what is there has the colour of its corners alone */

function eyes(M) {
  const R = EYE.r, na = 19, iris = [0.225, 0.24, 0.24], white = [0.2, 0.182, 0.176], red = [0.24, 0.15, 0.14];
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    const E = [EYE.x * sx, EYE.y, EYE.z], on = (a, b, r) => set([E[0] + r * Math.sin(a), E[1] + r * Math.cos(a) * Math.sin(b), E[2] - r * Math.cos(a) * Math.cos(b)]);
    /* the ball: a small pupil, an iris pale as water with a dark rim, and a white that is not white */
    const RHO = [7.5, 9, 14, 21, 26.5, 29.5, 46, 68, 95], COL = [[0.004, 0.004, 0.004], mul(iris, 0.55), mul(iris, 1.25), iris, mul(iris, 0.8), mul(iris, 0.16), white, mixc(white, red, 0.35), mixc(white, red, 0.7)];
    M.grid(15, RHO.length, (i, j) => { const r = RHO[j] * D, t = (i / 14) * PI * 2; return { p: set([E[0] + R * Math.sin(r) * Math.cos(t), E[1] + R * Math.sin(r) * Math.sin(t), E[2] - R * Math.cos(r)]), c: mul(COL[j], (j === 2 || j === 3 ? 0.86 + 0.28 * roll(i % 14, j) : 1) * (Math.sin(t) > 0.2 ? 0.72 : 1)), w: { ['eye' + S]: 1 }, uv: BLANK }; }, { wrap: true, capA: true, out: set(E) });
    M.grid(3, 3, (i, j) => { const a = (-13 + i * 4) * D, b = (3 + j * 3.6) * D; return { p: on(a, b, R + 0.0003), c: i === 1 && j === 1 ? [1.5, 1.5, 1.5] : [0.4, 0.4, 0.4], w: { lids: 1 }, uv: BLANK }; }, { out: set(E) });
    const up = (a) => lidUp(a, sx), lo = (a) => lidLo(a, sx), A = (i) => lerp(-1.15, 1.15, i / (na - 1));
    const wl = (bone, a, k) => { const w = bow(a, 1) * k; return { head: 1 - w, [bone]: w }; }, uv = (a, y) => [uOf(phiAt(E[0] * 1.02 + R * Math.sin(a), y)), vOf(y)];
    M.grid(na, 7, (i, j) => { const a = A(i), e = up(a); if (j < 2) return { p: on(a, e - (j ? 0 : 0.03), R + (j ? 0.0012 : 0.0002)), c: j ? [0.2, 0.145, 0.135] : [0.1, 0.05, 0.05], w: wl('lids', a, 1), uv: BLANK };
      const t = (j - 1) / 5, b = lerp(e, e + 30 * D, t); return { p: on(a, b, R + [0, 0, 0.0018, 0.0021, 0.0019, 0.0014, 0.0004][j]), c: mul([1, 0.95, 0.94], [0, 0, 0.72, 0.62, 0.5, 0.44, 0.42][j]), w: wl('lids', a, 1 - t), uv: uv(a, EYE.y + 0.006 + 0.008 * t) }; }, { out: set(E) });
    M.grid(na, 6, (i, j) => { const a = A(i), e = lo(a); if (!j) return { p: on(a, e + 0.03, R + 0.0002), c: mul(red, 0.9), w: wl('under', a, 1), uv: BLANK };
      const t = (j - 1) / 4, b = lerp(e, e - 24 * D, t); return { p: on(a, b, R + [0, 0.0009, 0.0015, 0.0016, 0.0013, 0.0003][j]), c: j === 1 ? [0.34, 0.24, 0.225] : mul([1, 0.93, 0.91], [0, 0, 0.92, 0.86, 0.8, 0.78][j]), w: wl('under', a, 1 - t), uv: j === 1 ? BLANK : uv(a, EYE.y - 0.007 - 0.008 * t) }; }, { out: set(E) });
  }
}

function ears(M) {
  /* a rim that curls over, a second ridge inside it, the hollow, and the lobe drawn into the cheek: laid back to the head */
  const na = 20, T = [[0, -0.5], [0.5, -0.9], [0.86, -0.7], [1.02, 0.25], [1.0, 1.05], [0.87, 1.0], [0.76, 0.25], [0.62, 0.75], [0.48, 0.55], [0.36, -0.55], [0, -0.75]], turn = 0.46, cy = Math.cos(turn), sy = Math.sin(turn);
  for (const sx of [1, -1]) { const cen = [sx * 0.0765, 1.669, 0.0215];
    M.grid(na + 1, T.length, (i, j) => { const a = (i / na) * PI * 2, [r, h] = T[j], ca = Math.cos(a), sa = Math.sin(a), wide = sa > 0 ? 1 : lerp(1, 0.62, -sa), u0 = ca * 0.0156 * r * wide, v0 = sa * (sa > 0 ? 0.029 : 0.034) * r, u = u0 + 0.2 * v0, lob = sm(-0.45, -0.85, sa * r);
      const n = lerp(h, 0.15, lob) * 0.0046 * lerp(0.25, 1, sm(-0.8, 0.2, ca)), lx = n * cy + u * sy, lz = u * cy - n * sy, dark = j > 8 ? 0.42 : j === 6 ? 0.6 : j < 3 ? 0.8 : 1;
      return { p: set([cen[0] + sx * lx, cen[1] + v0, cen[2] + lz]), c: mul(mixc(SKIN, [SKIN[0] * 1.02, SKIN[1] * 0.78, SKIN[2] * 0.74], 0.55), dark), w: { head: 1 }, uv: BLANK }; }, { wrap: true, out: (p) => [sx, 0, 0] }); }
}

/* the neck, long and lean: the two cords from behind the ears to the pit of the throat, the throat's own lump, the hollows beside it */
function neck(M) {
  const NK = curve([[1.47, 0.07, 0.062, 0.028], [1.505, 0.0585, 0.0565, 0.024], [1.535, 0.0478, 0.0505, 0.0185], [1.565, 0.0435, 0.049, 0.0145], [1.595, 0.0438, 0.0495, 0.012], [1.63, 0.046, 0.052, 0.0095], [1.66, 0.045, 0.05, 0.009]]), nu = 37, ny = 11;
  M.grid(nu, ny, (i, j) => { const y = lerp(1.47, 1.66, j / (ny - 1)), a = (i / (nu - 1)) * PI * 2 - PI, t = NK(y), th = Math.abs(a), up = sm(1.5, 1.64, y);
    let d = 0.0062 * gs(th - lerp(0.2, 1.75, up), 0.17) * sm(1.49, 1.51, y); d -= 0.0042 * gs(th - lerp(0.62, 1.15, up), 0.2) * sm(1.49, 1.53, y); d += 0.0062 * gs(th, 0.24) * gs(y - 1.553, 0.0105); d -= 0.0035 * gs(th, 0.2) * sm(1.53, 1.5, y); d += 0.0015 * gs(th - 0.32, 0.07) * sm(1.545, 1.56, y);
    const dark = (1 - 0.42 * sm(1.572, 1.6, y) * sm(1.4, 0.4, th)) * (1 - 0.3 * sm(1.525, 1.495, y));
    return { p: [Math.sin(a) * (t[1] * 1.08 + d), y, t[3] - Math.cos(a) * (t[2] + d)], c: mul([1, 0.97, 0.96], dark), w: y < 1.53 ? wmix({ chest: 1 }, { neck: 1 }, sm(1.475, 1.53, y)) : wmix({ neck: 1 }, { head: 1 }, sm(1.56, 1.625, y)), uv: [i / (nu - 1), 0.585 + 0.11 * (j / (ny - 1))] }; }, { wrap: true, out: [0, 1.56, 0.01] });
}

// ---- the hands. In a hand's own space x is away from the body, y up, z back; its origin at the wrist, (ax, 0.895, 0)
/* a finger: where its knuckle lies (y, z), its three bones' lengths, how thick it is; the index first */
const FIN = [[-0.092, -0.0315, 0.0485, 0.0315, 0.0255, 0.0086], [-0.0965, -0.0105, 0.054, 0.036, 0.027, 0.0088], [-0.094, 0.0105, 0.0505, 0.0335, 0.0265, 0.0083], [-0.086, 0.0295, 0.0395, 0.0255, 0.0235, 0.0073]];
const PX = 0.0195, TH = { a: [-0.002, -0.026, -0.0225], d: [-0.24, -0.8, -0.55], l: [0.05, 0.037, 0.03], r: 0.0102 };
const WY = 0.895;
export function handBones(defs, ax) {
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    FIN.forEach(([y, z, a, b], f) => { const at = (dy) => [sx * (ax + PX), WY + y - dy, z]; defs.push([`f${f}a${S}`, 'hand' + S, ...at(0)], [`f${f}b${S}`, `f${f}a${S}`, ...at(a)], [`f${f}c${S}`, `f${f}b${S}`, ...at(a + b)]); });
    const l = Math.hypot(...TH.d), at = (t) => { const p = TH.a.map((o, k) => o + (TH.d[k] / l) * t); return [sx * (ax + p[0]), WY + p[1], p[2]]; }; defs.push(['ta' + S, 'hand' + S, ...at(0)], ['tb' + S, 'ta' + S, ...at(TH.l[0])], ['tc' + S, 'tb' + S, ...at(TH.l[0] + TH.l[1])]);
  }
  return defs;
}
const HANDUV = (sx, a, ly) => [(sx > 0 ? 0.015 : 0.51) + 0.475 * clamp01((0.13 - ly) / 0.235), 0.71 + 0.265 * a];   /* round it (0 its palm, a half its back), and down it from the forearm to the knuckles */
function hand(M, sx, ax) {
  const S = sx > 0 ? 'R' : 'L', W = (x, y, z) => [sx * (ax + x), WY + y, z], hd = { ['hand' + S]: 1 }, fo = { ['fore' + S]: 1 };
  /* the forearm and the wrist, all bone and cord, then the back of the hand with a tendon to each knuckle */
  const PK = curve([[-0.104, PX, 0.002, 0.03, -0.0015], [-0.094, PX, 0.0066, 0.037, -0.0015], [-0.082, 0.0192, 0.0104, 0.0398, -0.0018], [-0.068, 0.0178, 0.0132, 0.0402, -0.002], [-0.045, 0.0125, 0.0152, 0.0372, -0.002], [-0.018, 0.0045, 0.0172, 0.0298, -0.0005], [0.0, 0.0005, 0.0182, 0.0258, 0], [0.018, 0, 0.0192, 0.0262, 0], [0.05, 0, 0.0208, 0.0258, 0], [0.11, 0, 0.0262, 0.0305, 0], [0.24, 0, 0.034, 0.036, 0]]);
  const ys = [0.2, 0.12, 0.06, 0.03, 0.018, 0.008, 0, -0.01, -0.02, -0.032, -0.045, -0.058, -0.07, -0.08, -0.087, -0.093, -0.099, -0.104], nu = 25;
  M.grid(nu, ys.length, (i, j) => {
    const ly = ys[j], k = PK(ly), a = (i / (nu - 1)) * PI * 2, c = -Math.cos(a), s = Math.sin(a), e = 2 / 2.5; let x = k[2] * pw(c, e), z = k[3] * pw(s, e);
    const back = Math.max(0, c), palm = Math.max(0, -c), dn = sm(0.0, -0.09, ly); let d = 0, slope = 0;
    for (const f of FIN) { const zz = lerp(f[1] * 0.42, f[1], dn), kn = gs(ly - f[0] - 0.002, 0.0072) * gs(z - f[1], 0.0062); d += back * (0.0024 * gs(z - zz, 0.0027) * sm(-0.004, -0.03, ly) * sm(-0.094, -0.076, ly) + 0.0034 * kn); d -= back * 0.0013 * gs(z - f[1] - 0.0105, 0.0042) * gs(ly + 0.078, 0.02); slope += gs(z - f[1], 0.009) * 0.7 * (f[0] + 0.094) * sm(-0.05, -0.1, ly); }
    d += back * 0.0042 * gs(ly - 0.012, 0.0085) * gs(z - 0.0165, 0.0075);                              /* the bone at the wrist's outer side */
    d -= palm * 0.0035 * gs(z - 0.002, 0.014) * gs(ly + 0.05, 0.026); d += palm * 0.0065 * gs(z + 0.019, 0.011) * gs(ly + 0.036, 0.02) + palm * 0.0035 * gs(z - 0.022, 0.009) * gs(ly + 0.045, 0.026);
    d += palm * 0.0022 * gs(Math.abs(z + 0.002) - 0.004, 0.0022) * sm(-0.004, 0.02, ly) * sm(0.2, 0.05, ly);   /* the two cords inside the wrist */
    z -= 0.0075 * gs(ly + 0.052, 0.02) * sm(0.004, 0.034, -z) * (1 - 0.3 * back); const l = Math.hypot(c, s) || 1; return { p: W(k[1] + x + (d * c) / l, ly + slope, k[4] + z), c: [0.88, 0.84, 0.83], w: wmix(fo, hd, sm(0.026, -0.012, ly)), uv: HANDUV(sx, i / (nu - 1), ly) };
  }, { wrap: true, capB: true, out: (p) => [p[0] - sx * (ax + 0.01), 0, p[2]] });
  FIN.forEach(([ky, z0, la, lb, lc, r], f) => {
    const y0 = ky, Y = [0.014, 0.002, -la * 0.3, -la * 0.62, -la + 0.007, -la + 0.001, -la - 0.006, -la - lb * 0.5, -la - lb + 0.005, -la - lb, -la - lb - 0.005, -la - lb - lc * 0.45, -la - lb - lc * 0.76, -la - lb - lc * 0.93, -la - lb - lc], RR = [1.14, 1.18, 1.0, 0.9, 1.0, 1.07, 0.97, 0.8, 0.88, 0.93, 0.86, 0.79, 0.72, 0.5, 0.16], B = (ly) => { const t = -(ly); return t < la / 2 ? wmix(hd, { [`f${f}a${S}`]: 1 }, sm(-0.01, 0.011, t)) : t < la + lb / 2 ? wmix({ [`f${f}a${S}`]: 1 }, { [`f${f}b${S}`]: 1 }, sm(la - 0.007, la + 0.007, t)) : wmix({ [`f${f}b${S}`]: 1 }, { [`f${f}c${S}`]: 1 }, sm(la + lb - 0.006, la + lb + 0.006, t)); };
    const at = (j, a, g = 0) => { const c = -Math.cos(a), s = Math.sin(a), ly = Y[j], jt = Math.max(gs(ly + la, 0.0055), 0.7 * gs(ly + la + lb, 0.0045)), rr = r * RR[j] + g; return W(PX + c * rr * (0.94 + 0.16 * jt * Math.max(0, c)) - (j > 10 ? 0.0012 * (j - 10) * 0.35 : 0), y0 + ly, z0 + s * rr * (0.95 + 0.06 * jt)); };
    M.grid(10, Y.length, (i, j) => { const a = (i / 9) * PI * 2, k = Math.max(gs(Y[j] + la, 0.005), gs(Y[j] + la + lb, 0.004)), bk = Math.max(0, -Math.cos(a)); return { p: at(j, a), c: mixc(mul(SKIN, 0.97), [SKIN[0] * 1.0, SKIN[1] * 0.78, SKIN[2] * 0.74], 0.3 + 0.4 * k * bk + 0.3 * sm(8, 13, j)).map((v) => v * (0.92 - 0.3 * k * (0.4 + 0.6 * bk) - 0.22 * (1 - bk) - (j < 2 ? 0.1 : 0))), w: B(Y[j]), uv: BLANK }; }, { wrap: true, capB: true, out: (p) => [p[0] - sx * (ax + PX), 0, p[2] - z0] });
    /* the nail, long and flat */
    M.grid(4, 4, (i, j) => { const ly = -la - lb - lc * lerp(0.42, 1.06, j / 3), a = PI + (i - 1.5) * 0.5, rr = r * lerp(0.86, 0.7, j / 3); return { p: W(PX - Math.cos(a) * rr * 0.98 - 0.0009, y0 + ly, z0 + Math.sin(a) * rr * 0.92), c: j === 3 ? [0.5, 0.46, 0.4] : j === 0 ? [0.32, 0.25, 0.23] : [0.42, 0.34, 0.32], w: { [`f${f}c${S}`]: 1 }, uv: BLANK }; }, { out: (p) => [sx, 0, 0] });
  });
  /* the thumb */
  const l = Math.hypot(...TH.d), d = TH.d.map((v) => v / l), u = [0.93, -0.36, 0.06], ul = Math.hypot(...u.map((v, k) => v - d[k] * (u[0] * d[0] + u[1] * d[1] + u[2] * d[2]))), U = u.map((v, k) => (v - d[k] * (u[0] * d[0] + u[1] * d[1] + u[2] * d[2])) / ul), V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]], [L0, L1, L2] = TH.l, T = [-0.016, 0.004, 0.024, L0 - 0.008, L0, L0 + 0.008, L0 + L1 * 0.5, L0 + L1 - 0.005, L0 + L1, L0 + L1 + 0.007, L0 + L1 + L2 * 0.6, L0 + L1 + L2 * 0.9, L0 + L1 + L2], R = [0.0125, 0.0165, 0.014, 0.0112, 0.0114, 0.0102, 0.0088, 0.0096, 0.0102, 0.0096, 0.0086, 0.0058, 0.0018];
  const tp = (t, a, r) => { const p = [0, 1, 2].map((k) => TH.a[k] + d[k] * t + U[k] * Math.cos(a) * r + V[k] * Math.sin(a) * r); return W(p[0], p[1], p[2]); };
  M.grid(11, T.length, (i, j) => { const a = (i / 10) * PI * 2, t = T[j]; return { p: tp(t, a, R[j]), c: mixc(mul(SKIN, 0.95), [SKIN[0], SKIN[1] * 0.8, SKIN[2] * 0.76], 0.3 + (j > 8 ? 0.25 : 0)), w: t < L0 / 2 ? wmix(hd, { ['ta' + S]: 1 }, sm(-0.01, 0.018, t)) : t < L0 + L1 / 2 ? wmix({ ['ta' + S]: 1 }, { ['tb' + S]: 1 }, sm(L0 - 0.008, L0 + 0.008, t)) : wmix({ ['tb' + S]: 1 }, { ['tc' + S]: 1 }, sm(L0 + L1 - 0.007, L0 + L1 + 0.007, t)), uv: BLANK }; }, { wrap: true, capB: true, out: (p) => { const q = [0, 1, 2].map((k) => (k ? (k === 1 ? p[1] - WY : p[2]) : sx * p[0] - ax) - TH.a[k]), t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], o = q.map((v, k) => v - d[k] * t); return [o[0] * sx, o[1], o[2]]; } });
  M.grid(4, 4, (i, j) => { const t = L0 + L1 + L2 * lerp(0.4, 1.04, j / 3), a = (i - 1.5) * 0.52; return { p: tp(t, a, lerp(0.0097, 0.0066, j / 3)), c: j === 3 ? [0.5, 0.46, 0.4] : j === 0 ? [0.32, 0.25, 0.23] : [0.42, 0.34, 0.32], w: { ['tc' + S]: 1 }, uv: BLANK }; }, { out: (p) => [sx * U[0], U[1], U[2]] });
}

export function* skinGeometry(defs, ax) { const M = new Sheets(defs); head(M); yield; neck(M); yield; for (const sx of [1, -1]) { hand(M, sx, ax); yield; } return M.geometry(); }

// ---- what is painted on it
/* The marks: pale raised lines under the skin that branch as veins do, crossed by short strokes as a script is (canon Part
   III; Michael's line of 12 Oct 2026). They have climbed one side of the scalp, his left, from before the ear to the crown,
   and lie over the backs of both hands and down the inside of the wrists. Points are [across, height] on the head. */
export function* paintSkin(size = 1024) {
  const W = size, H = size, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, col = mk(), hi = mk(), a = col.getContext('2d'), b = hi.getContext('2d'), k = size / 1024;
  const base = '#827b78'; a.fillStyle = base; a.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  const X = (u) => u * W, Y = (v) => (1 - v) * H; let seed = 1; const r = () => roll(seed++, 3);
  /* blotches: the grey of him with a little blood, a little violet and a little yellow in it, soft */
  const blob = (c, u, v, ru, rv, col2, al) => { c.save(); c.translate(X(u), Y(v)); c.scale(ru * W, rv * H); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col2 + Math.round(al * 255).toString(16).padStart(2, '0')); g.addColorStop(1, col2 + '00'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
  for (let i = 0; i < 240; i++) blob(a, r(), r(), 0.012 + 0.05 * r(), 0.01 + 0.035 * r(), ['#6e5553', '#a89f96', '#625c66', '#85776a', '#b0a79f'][i % 5], 0.1 + 0.16 * r());
  const uv = (x, y) => [uOf(phiAt(x, y)), vOf(y)], face = (x, y, rx, ry, c, al) => { for (const s of [1, -1]) { const p = uv(x * s, y), q = uv((x + rx) * s, y); blob(a, p[0], p[1], Math.abs(q[0] - p[0]), ry / (TOP - CHIN) * HV, c, al); } };
  face(0.029, 1.683, 0.023, 0.017, '#3a282b', 0.72); face(0.017, 1.686, 0.012, 0.013, '#3a2529', 0.55); face(0.03, 1.672, 0.02, 0.009, '#55383c', 0.5); face(0.0475, 1.63, 0.022, 0.03, '#50464a', 0.42); face(0.055, 1.66, 0.014, 0.008, '#b3aaa2', 0.35); face(0.004, 1.65, 0.008, 0.013, '#8d6a65', 0.35); face(0.012, 1.641, 0.006, 0.006, '#70494a', 0.4); face(0.02, 1.585, 0.028, 0.02, '#857d7c', 0.4); face(0.066, 1.722, 0.018, 0.024, '#514a52', 0.5); face(0.015, 1.735, 0.035, 0.02, '#afa69e', 0.4);
  yield;
  /* the lips: hardly redder than the rest */
  { a.save(); a.lineCap = 'round'; const P = []; for (let i = 0; i <= 20; i++) { const x = lerp(-MW, MW, i / 20); P.push([x, MOUTH]); } for (const [dy, w, c, al] of [[0.0026, 5, '#7d5e5b', 0.38], [-0.0038, 7, '#866a65', 0.36], [0, 1.6, '#2c1a1b', 0.8]]) { a.globalAlpha = al; a.strokeStyle = c; a.lineWidth = w * k * 1.6; a.filter = `blur(${1.2 * k}px)`; a.beginPath(); P.forEach(([x, y], i) => { const e = 1 - Math.pow(Math.abs(x) / MW, 3), q = uv(x, y + dy * e); if (i) a.lineTo(X(q[0]), Y(q[1])); else a.moveTo(X(q[0]), Y(q[1])); }); a.stroke(); } a.restore(); }
  /* a line on the head, through points: thin at its ends. `d` how deep (under nought, raised) */
  const stroke = (pts, w, d, tint, al, map) => {
    const Q = [], n = pts.length; for (let i = 0; i < n - 1; i++) for (let s = 0; s < 6; s++) { const t = s / 6, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], f = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); Q.push([f(0), f(1)]); } Q.push(pts[n - 1]);
    const S = Q.map((p) => (map || uv)(p[0], p[1])), L = S.length - 1;
    /* (one outline, filled: segment by segment, the ends of the pieces lay over one another and it was a string of beads) */
    const go = (c, st, dw, dy, alp) => { const A = [], B = []; for (let i = 0; i <= L; i++) { const p = S[Math.max(0, i - 1)], q = S[Math.min(L, i + 1)], ex = X(q[0]) - X(p[0]), ey = Y(q[1]) - Y(p[1]), l = Math.hypot(ex, ey) || 1, e = Math.pow(Math.sin(PI * clamp01((i + 0.15) / (L + 0.3))), 0.6), h = Math.max(0.3, (w + dw) * k * e * 0.5); if (l > W * 0.3) return; A.push([X(S[i][0]) - (ey / l) * h, Y(S[i][1]) + dy * k + (ex / l) * h]); B.push([X(S[i][0]) + (ey / l) * h, Y(S[i][1]) + dy * k - (ex / l) * h]); }
      c.globalAlpha = alp; c.fillStyle = st; c.beginPath(); A.concat(B.reverse()).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.fill(); c.globalAlpha = 1; };
    if (d > 0) { go(b, '#5a5a5a', 2.2, 0, 0.5 * d); go(b, '#202020', 0, 0, d); go(b, '#a8a8a8', 0, w + 1.2, 0.35 * d); } else if (d < 0) { go(b, '#a0a0a0', 3, 0, -0.6 * d); go(b, '#d4d4d4', 0.4, 0, -0.9 * d); }
    if (tint) { if (tint === PALE) go(a, '#4e4040', 1.5, 0.6, 0.34); go(a, tint, 0, 0, al); }
  };
  /* a crack: a line that is no even width, never quite straight, and broken here and there; it is cut from the same curve a run at a time */
  const crack = (pts, w, map) => {
    const n = pts.length, P = []; for (let i = 0; i < n - 1; i++) for (let s = 0; s < 4; s++) { const t = s / 4, a0 = pts[i], a1 = pts[i + 1], b0 = pts[Math.max(0, i - 1)], b1 = pts[Math.min(n - 1, i + 2)], f = (j) => { const e = 0.5 * (2 * a0[j] + (a1[j] - b0[j]) * t + (2 * b0[j] - 5 * a0[j] + 4 * a1[j] - b1[j]) * t * t + (3 * a0[j] - b0[j] - 3 * a1[j] + b1[j]) * t * t * t); return e + (s ? 0.09 * (r() - 0.5) * (Math.abs(a1[j] - a0[j]) + 0.35 * Math.abs(a1[1 - j] - a0[1 - j]) * (map === sc ? (j ? 0.0009 : 1100) : 1)) : 0); }; P.push([f(0), f(1)]); } P.push(pts[n - 1]);
    for (let i = 0; i < P.length - 1;) { const l = 2 + Math.floor(r() * 5), e = Math.min(P.length - 1, i + l), R = P.slice(i, e + 1), k2 = 1 - 0.35 * (i / P.length); if (R.length > 1) stroke(R, w * k2 * (0.38 + 0.34 * r()), -0.75, PALE, 0.5 + 0.35 * r(), map); i = r() < 0.3 ? e + 1 : e; }
  }, sc = (g, y) => [uOf(g * D), vOf(y)];
  const both = (pts, w, d, tint, al) => { stroke(pts, w, d, tint, al); stroke(pts.map(([x, y]) => [-x * (1 + 0.04 * (r() - 0.5)), y + 0.0012 * (r() - 0.5)]), w, d, tint, al); }, INK = '#5b4a49';
  /* the brow's lines, long and shallow, none of them unbroken; the frown */
  for (const [y, x0, x1] of [[1.7185, -0.034, 0.012], [1.72, 0.006, 0.041], [1.7265, -0.044, 0.02], [1.7285, 0.014, 0.046], [1.7355, -0.04, 0.034], [1.7445, -0.024, 0.03]]) { const P = []; for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6); P.push([x, y + 0.0018 * Math.sin(Math.abs(x) * 95 - 0.6) + 0.0018 * (r() - 0.5)]); } stroke(P, 1.6, 0.36, INK, 0.16); }
  both([[0.0058, 1.697], [0.0068, 1.706], [0.0052, 1.7155]], 2, 0.9, '#4b3b3b', 0.5); both([[0.0125, 1.7], [0.0135, 1.7075]], 1.5, 0.6, INK, 0.35); stroke([[-0.004, 1.6935], [0.004, 1.694]], 1.6, 0.7, INK, 0.4);
  /* about the eyes: the crease over the lid, the bags, the fan at the corner */
  both([[0.0145, 1.6795], [0.021, 1.673], [0.03, 1.6695], [0.04, 1.6715], [0.0475, 1.6765]], 2, 0.85, '#4d3639', 0.5); both([[0.016, 1.674], [0.023, 1.6672], [0.031, 1.664], [0.039, 1.6645]], 1.7, 0.7, INK, 0.42); both([[0.02, 1.6655], [0.028, 1.6608], [0.035, 1.6595]], 1.4, 0.5, INK, 0.3);
  both([[0.047, 1.683], [0.054, 1.6855], [0.0605, 1.6905]], 1.5, 0.65, INK, 0.4); both([[0.047, 1.6815], [0.055, 1.6805], [0.062, 1.6815]], 1.5, 0.65, INK, 0.4); both([[0.047, 1.6795], [0.0535, 1.6745], [0.059, 1.6715]], 1.4, 0.6, INK, 0.36); both([[0.0465, 1.6775], [0.0505, 1.671], [0.0545, 1.666]], 1.2, 0.45, INK, 0.3);
  /* down the cheeks, the lines a face gets that has not smiled: long, falling, close together in the hollow */
  both([[0.0178, 1.647], [0.023, 1.638], [0.0295, 1.624], [0.0325, 1.612], [0.0322, 1.602]], 2.6, 1, '#4b3a3b', 0.55); both([[0.0285, 1.61], [0.0305, 1.6], [0.029, 1.588], [0.0265, 1.579]], 2, 0.8, INK, 0.45); both([[0.0385, 1.646], [0.041, 1.634], [0.0395, 1.621]], 1.8, 0.4, INK, 0.2); both([[0.0445, 1.64], [0.0475, 1.625], [0.045, 1.606], [0.0425, 1.597]], 1.7, 0.42, INK, 0.2); both([[0.0365, 1.614], [0.037, 1.602], [0.034, 1.588]], 1.6, 0.4, INK, 0.2); both([[0.0215, 1.6065], [0.0175, 1.5975], [0.009, 1.5945]], 1.8, 0.65, INK, 0.36);
  for (let i = 0; i < 9; i++) { const x = -0.02 + i * 0.005; stroke([[x, 1.6195], [x * 1.05, 1.6245 + 0.0015 * r()]], 1, 0.45, INK, 0.22); stroke([[x, 1.608], [x * 1.04, 1.603]], 1, 0.35, INK, 0.18); }   /* over and under the lips */
  yield;
  /* fine crossing lines everywhere on the face and the scalp's own creases */
  for (let i = 0; i < 260; i++) { const y = 1.575 + 0.2 * r(), x = (r() - 0.5) * 0.13, an = 0.5 + 2.4 * r(), l = 0.003 + 0.007 * r(); stroke([[x, y], [x + Math.cos(an) * l, y - Math.sin(an) * l * 0.8]], 0.8, 0.16 + 0.16 * r(), INK, 0.07 + 0.07 * r()); }
  yield;
  /* veins at the temples, raised and a little blue */
  both([[0.0625, 1.703], [0.059, 1.7135], [0.0625, 1.7235], [0.0585, 1.735], [0.06, 1.7475]], 3, -0.55, '#7a7480', 0.3); both([[0.0625, 1.7235], [0.0665, 1.7315], [0.0655, 1.742]], 2.2, -0.4, '#7a7480', 0.25);
  /* pores and age: specks */
  for (let i = 0; i < 2600; i++) { const u = r(), v = r() * 0.98; b.globalAlpha = 0.1 + 0.16 * r(); b.fillStyle = r() < 0.6 ? '#303030' : '#d0d0d0'; b.fillRect(X(u), Y(v), (1 + 1.6 * r()) * k, (1 + 1.6 * r()) * k); } b.globalAlpha = 1;
  for (let i = 0; i < 60; i++) blob(a, r(), 0.3 + 0.26 * r(), 0.002 + 0.006 * r(), 0.002 + 0.005 * r(), '#7a6458', 0.35);
  yield;
  /* eyebrows: hardly there, grey */
  for (const s of [1, -1]) for (let i = 0; i < 34; i++) { const t = i / 34, x = lerp(0.013, 0.053, t), y = 1.6995 + 0.0058 * Math.sin(t * 2.4) - 0.003 * t * t + 0.0022 * (r() - 0.5); stroke([[x * s, y], [(x + 0.0045) * s, y + 0.0008]], 0.9, -0.15, '#4c4545', 0.42 * (1 - 0.5 * t)); }
  /* THE MARKS on the scalp: a point is [angle round from the brow in degrees, his left the lower numbers; height] */
  const mark = (pts, w = 2.8) => crack(pts, w, sc);
  mark([[-62, 1.7], [-58, 1.714], [-63, 1.729], [-55, 1.744], [-60, 1.758], [-50, 1.773], [-56, 1.787]], 3.4); mark([[-63, 1.729], [-74, 1.7345], [-84, 1.745], [-97, 1.747], [-110, 1.7575], [-126, 1.758]], 3); mark([[-55, 1.744], [-43, 1.7475], [-35, 1.757], [-24, 1.7595]], 2.6); mark([[-60, 1.758], [-73, 1.766], [-87, 1.7655], [-103, 1.775]], 2.4); mark([[-84, 1.745], [-86, 1.732], [-94, 1.721], [-93, 1.709]], 2.4); mark([[-110, 1.7575], [-113, 1.744], [-124, 1.735], [-125, 1.722]], 2.2); mark([[-35, 1.757], [-37, 1.769], [-29, 1.779]], 2.2); mark([[-50, 1.773], [-36, 1.782], [-20, 1.79]], 2.2); mark([[-62, 1.7], [-68, 1.6885], [-66, 1.678]], 2); mark([[-126, 1.758], [-141, 1.768], [-158, 1.7665]], 2.2);
  for (const [g, y, w, t] of [[-61, 1.7225, 9, 0.004], [-58, 1.752, -9, 0.004], [-100, 1.7485, -5, -0.008], [-44, 1.7475, 4, -0.008], [-90, 1.7265, 7, -0.004], [-119, 1.7395, 7, 0.004], [-53, 1.767, 8, 0.004], [-80, 1.766, 4, 0.007], [-37, 1.768, -7, 0.003], [-72, 1.734, 3, -0.008]]) mark([[g, y], [g + w * 0.5, y + t * 0.7], [g + w, y + t]], 1.7);   /* and short strokes off them, each to one side */
  yield;
  /* the neck: rings of age, and its cords' shade */
  for (let i = 0; i < 9; i++) { const v = 0.6 + 0.09 * r(), u0 = 0.3 + 0.1 * r(); stroke([[u0, v], [0.5, v - 0.006 + 0.004 * r()], [0.6 + 0.1 * r(), v + 0.002]], 1.6, 0.6, INK, 0.3, (x, y) => [x, y]); }
  /* the hands: veins over the back, creases at the knuckles, and the marks (0.5 of the way round is the middle of the back) */
  for (const s of [1, -1]) { const at = (q, ly) => HANDUV(s, q, ly);
    for (const P of [[[0.44, 0.09], [0.47, 0.04], [0.44, -0.01], [0.41, -0.045], [0.43, -0.075]], [[0.47, 0.04], [0.54, 0.0], [0.57, -0.04], [0.54, -0.07]], [[0.57, -0.04], [0.63, -0.066]], [[0.41, -0.045], [0.36, -0.07]]]) stroke(P, 3.4, -0.45, '#77707c', 0.35, at);
    for (let i = 0; i < 40; i++) { const q = 0.3 + 0.4 * r(), y = -0.08 + 0.12 * r(); stroke([[q - 0.02, y], [q + 0.02, y + 0.003]], 0.9, 0.4, INK, 0.2, at); }
    const m = (P, w = 3) => crack(P, w * 0.8, at);
    m([[0.5, 0.12], [0.49, 0.08], [0.51, 0.045], [0.495, 0.01], [0.51, -0.025], [0.5, -0.055], [0.51, -0.082]], 3.4); m([[0.495, 0.01], [0.45, -0.012], [0.44, -0.04], [0.405, -0.062], [0.4, -0.082]]); m([[0.51, -0.025], [0.55, -0.042], [0.57, -0.066], [0.6, -0.08]]); m([[0.44, -0.04], [0.46, -0.06], [0.45, -0.078]], 2.4); m([[0.51, 0.045], [0.56, 0.025], [0.58, -0.002], [0.62, -0.02]], 2.6); m([[0.49, 0.08], [0.44, 0.06], [0.42, 0.032]], 2.4);
    for (const [q, y, w, t] of [[0.5, 0.028, 0.04, -0.008], [0.5, -0.008, -0.045, -0.006], [0.505, -0.045, 0.035, -0.008], [0.44, -0.025, -0.03, -0.004], [0.565, 0.012, 0.03, -0.004], [0.49, 0.062, 0.035, -0.006]]) m([[q, y], [q + w, y + t]], 1.6);
    /* and inside the wrist, a stem with three rings on it, and the strokes of a script either side (0 and 1 are the palm's middle) */
    for (const q0 of [0.0, 1.0]) { const mm = (P, w = 2.6) => crack(P.map(([q, y]) => [clampU(q0 + q), y]), w * 0.8, at); mm([[0.0, 0.2], [0.002, 0.12], [0, 0.05], [0.002, -0.005]], 3); for (const [y, R] of [[0.045, 0.012], [0.085, 0.015], [0.13, 0.012]]) { const P = []; for (let i = 0; i <= 14; i++) { const t = (i / 14) * PI * 2; P.push([Math.cos(t) * R * 5.2, y + Math.sin(t) * R]); } mm(P, 2.2); } for (let i = 0; i < 12; i++) { const y = 0.0 + i * 0.013, e = 0.09 + 0.05 * roll(i, 5); for (const g of [1, -1]) mm([[g * e, y], [g * (e + 0.03), y + 0.004 * (roll(i, 6) - 0.5)]], 1.8); } }
  }
  /* the corner that is left alone (BLANK) */
  a.globalAlpha = b.globalAlpha = 1; a.fillStyle = '#ffffff'; a.fillRect(0, 0, 14 * k, 14 * k); b.fillStyle = '#808080'; b.fillRect(0, 0, 14 * k, 14 * k);
  return { col, hi };
}
const clampU = (q) => Math.min(1, Math.max(0, q));
