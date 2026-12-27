// A child's head and build (Session 3707; Michael, 27 Dec 2026: "children's faces look too adult. They need to be more
// round and soft"). Until then a child was a grown person made smaller.
//
// A look says `child: <age>`, six to eleven, and `kid`, 0 to 2, which of three faces it has. actors/figure.js makes the
// head as it makes everyone's, with a child's own small features (`kidFace`, `kidRelief`, `kidTone`), and as it is set on
// the shoulders draws it to a child's proportions here (`bend`): the face low on a high round skull, the eyes under the
// middle of the head and larger for it, the jaw short and with no corner. All that is worn on a head asks the same
// function (`skullAt`, the hats of world/ironhaven-folk-body.js), so a coif or a hood fits it. It is one map of the head's
// own space, applied after the grown head is made: with no `child` nothing here runs, and a grown head is what it was.
//
// This file imports nothing: figure.js, which others import early, imports it.
const clamp01 = (t) => Math.min(1, Math.max(0, t)), lerp = (a, b, t) => a + (b - a) * t, gs = (x, s) => Math.exp(-0.5 * (x / s) * (x / s));
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* the grown head at a height, and a child's of six there: where that height goes, how much wider, how much deeper before
   the ears and behind them. An older child is part of the way back to the first column's own (`grown`) */
const ROWS = [
  [1.540, 1.5400, 0.90, 0.90, 0.96], [1.563, 1.5610, 0.90, 0.92, 0.96], [1.577, 1.5710, 0.965, 0.94, 0.98], [1.590, 1.5795, 1.045, 0.95, 1.0], [1.604, 1.5885, 1.115, 0.96, 1.01], [1.618, 1.5975, 1.165, 0.965, 1.03],
  [1.640, 1.6140, 1.185, 0.98, 1.05], [1.662, 1.6335, 1.155, 0.985, 1.06], [1.684, 1.6540, 1.115, 1.0, 1.07], [1.702, 1.6735, 1.11, 1.02, 1.08], [1.725, 1.7020, 1.13, 1.065, 1.09],
  [1.750, 1.7340, 1.13, 1.11, 1.10], [1.775, 1.7670, 1.12, 1.14, 1.11], [1.800, 1.8010, 1.08, 1.12, 1.10], [1.880, 1.8850, 1.08, 1.12, 1.10],
];
/* and all of it nearer the shoulders by this: a child's neck is short (it is the last thing `wide` does, so the face's bones and every hat come down with the skin) */
const DOWN = 0.017;
const EYE = [0.0318, 1.684, -0.0755], MOUTHY = 1.618;
/* three children. eye, how far apart and how much larger; the rest are figure.js's numbers for a face, but `cheeks`, how
   full; `long`, the face a little longer and narrower; `point`, the chin drawn in; `ears`, how far they stand off; `tip`, the nose turned up */
const FACES = [
  { eye: 1, apart: 1, cheeks: 1.15, long: 0, point: 0.25, tip: 0.7, nose: 0.4, noseW: 0.94, lip: 1.02, ears: 0.15, brow: 1 },
  { eye: 1, apart: 1, cheeks: 1.05, long: 0.5, point: 0, tip: 0.45, nose: 0.42, noseW: 1, lip: 0.9, ears: 0.6, brow: 1.05 },
  { eye: 1.05, apart: 1.04, cheeks: 0.95, long: 0.25, point: 0.7, tip: 1, nose: 0.36, noseW: 0.86, lip: 1.12, ears: 0, brow: 0.85 },
];
/* how much larger a child's head is on its body than a grown one's on theirs: under six heads tall at seven, six and a half at eleven */
export const kidSize = (age) => lerp(1.47, 1.25, clamp01((age - 6) / 5));
/* and how tall one stands, as the scale of a grown body with a child's head on it: 1.2 m at six, 1.45 at eleven */
export const kidTall = (age) => lerp(0.612, 0.768, clamp01((age - 6) / 5));
const old = (age) => 0.24 * clamp01((age - 6) / 5);
const faceNo = (k) => FACES[Math.abs((k || 0) | 0) % 3];

/* the numbers figure.js's face is made of, for a child: no brow, no cheekbone, no hollow, a soft jaw */
export function kidFace(s, none) {
  const f = faceNo(s.kid), g = old(s.child);
  return { ...none, deep: 0.12 * g, jaw: 1, chin: 0.9, nose: f.nose + 0.2 * g, noseW: f.noseW, brow: 0.06, cheek: 0.2, lip: f.lip, soft: 1, chinOut: 0.75, neck: 0.86, earR: f.ears, earL: f.ears * 0.85, kid: { f, g, age: s.child } };
}
/* the relief a child's face has over the grown one's: full cheeks that run down into the jaw, a round brow, a nose turned up */
export function kidRelief(K, x, y) {
  const ax = Math.abs(x), c = K.f.cheeks * (1 - 0.3 * K.g); let d = 0;
  d += 0.0062 * c * gs(ax - 0.042, 0.0165) * gs(y - 1.634, y > 1.634 ? 0.0135 : 0.019);
  d += 0.0028 * c * gs(ax - 0.036, 0.018) * gs(y - 1.6, 0.012);
  d += 0.0024 * gs(x, 0.034) * gs(y - 1.735, 0.02);
  d += 0.0026 * gs(ax - EYE[0], 0.0125) * gs(y - EYE[1] - 0.012, 0.007);   /* the socket is shallow under the brow */
  d -= 0.0036 * gs(ax - 0.0125, 0.0046) * gs(y - 1.6436, 0.005);            /* the nose's wings are small */
  d += 0.0022 * K.f.tip * gs(ax, 0.0066) * gs(y - 1.6505, 0.0055);          /* and its tip is a button */
  return d;
}
/* a child's colour: blood in the cheeks and the nose's tip, and nothing of a grown face's shade */
export function kidTone(K, c, skin, x, y, z) {
  if (z > -0.03) return c;
  const ax = Math.abs(x), k = 0.42 * gs(ax - 0.043, 0.0165) * gs(y - 1.64, 0.0135) + 0.3 * gs(ax, 0.009) * gs(y - 1.648, 0.007), up = 1 + 0.06 * sm(1.6, 1.62, y) + 0.12 * gs(ax - 0.028, 0.013) * gs(y - 1.667, 0.0065) + 0.1 * gs(ax - 0.0205, 0.006) * gs(y - 1.645, 0.009);   /* (light where a grown face is hollow: under the eyes, and beside the nose) */
  return [lerp(c[0], skin[0] * 1.12, k) * up, lerp(c[1], skin[1] * 0.72, k) * up, lerp(c[2], skin[2] * 0.68, k) * up];
}

function row(y) {
  const R = ROWS; let i = 0; while (i < R.length - 2 && y > R[i + 1][0]) i++;
  const a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)], h = c[0] - b[0], u = (y - b[0]) / h, out = [0, 0, 0, 0];
  for (let k = 1; k < 5; k++) {
    if (u < 0 || u > 1) { out[k - 1] = lerp(b[k], c[k], u); if (k > 1) out[k - 1] = u < 0 ? b[k] : c[k]; continue; }
    const m0 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * h, m1 = ((d[k] - b[k]) / (d[0] - b[0] || 1)) * h, u2 = u * u, u3 = u2 * u;
    out[k - 1] = (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m1;
  }
  return out;
}
/* the whole head's part of it: height by height */
function wide(K, p) {
  const r = row(p[1]), g = K.g, L = K.f.long, y = lerp(r[0], p[1] - 0.012, g), n = 1 - 0.035 * L * sm(1.74, 1.68, p[1]) - 0.07 * K.f.point * sm(1.632, 1.58, p[1]);
  return [p[0] * lerp(r[1], 1, g) * n, y - 0.003 * L * sm(1.66, 1.58, p[1]) - DOWN, p[2] * lerp(p[2] < 0 ? r[2] : r[3], 1, g)];
}
/* where an eye's middle goes, and how much larger the eye is */
export function kidEye(K, sx) { const q = wide(K, EYE); return { at: [sx * 0.0341 * K.f.apart * lerp(1, 0.97, K.g), q[1], q[2] + 0.0034], k: lerp(1.25, 1.14, K.g / 0.24) * K.f.eye }; }
/* a point of the grown head, in the space it is made in, on a child's. `eye` (1 or -1): the point is that eye's own, or its lids', and is only moved and made larger */
export function bend(K, p, eye) {
  if (eye) { const E = kidEye(K, eye); return [E.at[0] + (p[0] - eye * EYE[0]) * E.k, E.at[1] + (p[1] - EYE[1]) * E.k, E.at[2] + (p[2] - EYE[2]) * E.k]; }
  const q = wide(K, p), ax = Math.abs(p[0]), front = sm(-0.045, -0.068, p[2]); if (!front) return q;
  /* the mouth is short */
  q[0] *= 1 - 0.15 * (1 - K.g) * front * sm(0.046, 0.02, ax) * gs(p[1] - MOUTHY, 0.015);
  q[1] += 0.0016 * front * sm(0.012, 0.023, ax) * sm(0.04, 0.027, ax) * gs(p[1] - MOUTHY, 0.006);   /* and its corners do not sink */
  /* round each eye the skin goes with it, or the lids would stand in a socket of the wrong size */
  const sx = p[0] < 0 ? -1 : 1, w = front * sm(0.027, 0.0135, Math.hypot((ax - EYE[0]) / 1.2, p[1] - EYE[1]));
  if (w > 0) { const e = bend(K, p, sx); for (let a = 0; a < 3; a++) q[a] = lerp(q[a], e[a], w); }
  return q;
}
/* for what is drawn in under a hat (actors/people.js, `tuck`): the plain part there, and back */
export const kidOf = (s) => ({ f: faceNo(s.kid), g: old(s.child), age: s.child });
/* `hug`, a linen cap or a kerchief: cut closer to a child's cheeks and brow than a grown head's is */
const hugX = (y, z) => lerp(0.97, 0.85 * (1 - 0.09 * sm(1.73, 1.65, y)), sm(0.01, -0.03, z)), hugZ = 0.93, hugB = 0.8;   /* (hugB: how deep it is behind) */
export const wideOf = (K, p, hug) => wide(K, hug ? [p[0] * hugX(p[1], p[2]), p[1], p[2] * (p[2] < 0 ? hugZ : hugB)] : p);
export function wideBack(K, q, hug) {
  let a = 1.4, b = 2; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (wide(K, [0, m, 0])[1] < q[1]) a = m; else b = m; }
  const y = (a + b) / 2, f = wide(K, [1, y, q[2] < 0 ? -1 : 1]); const z = q[2] / Math.abs(f[2]) / (hug ? (q[2] < 0 ? hugZ : hugB) : 1); return [q[0] / f[0] / (hug ? hugX(y, z) : 1), y, z];
}

/* the trunk, as a factor on its breadth and what is added before it, at a height: a straight waist, a narrow chest, a little belly */
export const kidTrunk = (y) => [1 + 0.1 * gs(y - 1.1, 0.06) - 0.03 * gs(y - 1.42, 0.08), 0.011 * gs(y - 1.14, 0.075)];
/* small hands: every point of one is drawn in toward the wrist by this */
export const HAND = 0.88;
export const kidSkirt = (y) => 1 + 0.085 * gs(y - 1.08, 0.07);
/* and its shoulders slope: how far a point there comes down */
export const kidSlope = (x, y) => 0.024 * sm(0.08, 0.19, Math.abs(x)) * sm(1.34, 1.46, y) * sm(1.56, 1.5, y);
