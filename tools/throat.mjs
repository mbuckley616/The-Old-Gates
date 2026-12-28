// A throat worked out in code (Session 3906): folds that open and shut, never twice the same, driving air through a tube that moves. Nothing here is a
// recording. Run ahead by tools/voices.mjs, which writes what it makes to small files; the game loads none of this.
//
// Today's voices (core/audio.js) are a clean saw or two through one or two filters that stand still, shaken by an even wobble. What a real throat has besides:
//   folds    each opening is its own pulse (the Liljencrants-Fant shape), and no two are alike in length (`jit`) or strength (`shim`); strained, every second one
//            is weaker and late (`sub`), which is what a rasp is; and the false folds over them flutter on their own (`fold` times a second, `rough` deep)
//   breath   rushes through as they open, and goes on when they stop (`breath`)
//   a tube   of `n` rings, 44 for a man's 17 cm, fewer for a woman, more for a bear; the tongue (`ti` how far forward, `td` how low), the lips and the nose
//            (`nose`) move all the time, so what it favours glides
// A sound is its curves over time, each a list of [seconds, value]; between them it moves smoothly.
const FS = 96000, TAU = Math.PI * 2;
export const OUT = 48000;
const stream = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const at = (c, t) => { if (typeof c === 'number') return c; if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i], k = (t - a) / (b - a); return x + (y - x) * k * k * (3 - 2 * k); } return c[c.length - 1][1]; };

/* one opening and shutting of the folds: how tense it is sets how sharply they shut */
function pulse(tense) {
  const Rd = Math.min(2.7, Math.max(0.5, 3 * (1 - tense))), Ra = -0.01 + 0.048 * Rd, Rk = 0.224 + 0.118 * Rd, Rg = (Rk / 4) * (0.5 + 1.2 * Rk) / (0.11 * Rd - Ra * (0.5 + 1.2 * Rk)), Tp = 1 / (2 * Rg), Te = Tp + Tp * Rk, eps = 1 / Ra, shift = Math.exp(-eps * (1 - Te)), D = 1 - shift;
  const rhs = ((1 / eps) * (shift - 1) + (1 - Te) * shift) / D, low = -(Te - Tp) / 2 + rhs, om = Math.PI / Tp, s = Math.sin(om * Te), z = Math.log(-Math.PI * s * -low / (Tp * 2)), al = z / (Tp / 2 - Te), E0 = -1 / (s * Math.exp(al * Te));
  return { Te, f: (p) => (p > Te ? (-Math.exp(-eps * (p - Te)) + shift) / D : E0 * Math.exp(al * p) * Math.sin(om * p)) };
}

export function throat(o) {
  const q = { secs: 1, seed: 1, n: 44, f0: 120, amp: 1, tense: 0.6, breath: 0.12, jit: 0.012, shim: 0.08, drift: 0.02, sub: 0, rough: 0, fold: 30, ti: 13, td: 2.4, lip: 1.5, nose: 0.01, jaw: 1, hiss: 0, drive: 0, ...o }, R0 = stream(q.seed * 7919 + 13), G = () => (R0() + R0() + R0() + R0() - 2) * 1.73;
  const N = q.n, NN = Math.round(N * 28 / 44), NS = N - NN + 1, len = Math.floor(q.secs * FS), y = new Float32Array(len >> 1), R = new Float64Array(N), L = new Float64Array(N), jr = new Float64Array(N + 1), jl = new Float64Array(N + 1), nr = new Float64Array(NN), nl = new Float64Array(NN), nj = new Float64Array(NN + 1), nk = new Float64Array(NN + 1), K = new Float64Array(N + 1), dK = new Float64Array(N + 1), A = new Float64Array(N), NA = new Float64Array(NN), nK = new Float64Array(NN + 1);
  for (let i = 0; i < NN; i++) { const d = i / NN, w = d < 0.5 ? 0.4 + 1.6 * d * 2 : 0.5 + 1.5 * (2 - 2 * d); NA[i] = Math.min(w, 1.9) ** 2; }
  let kl = 0, krr = 0, kn = 0, dl = 0, dr = 0, dn = 0; const B = 192;
  const shape = (t) => {   /* the rings, as wide as the tongue, the jaw and the lips make them now */
    const ti = at(q.ti, t), td = at(q.td, t), lip = at(q.lip, t), jaw = at(q.jaw, t), v = at(q.nose, t), S = 44 / N;
    for (let i = 0; i < N; i++) {
      const u = i * S; let d = u < 7 ? 0.6 : u < 12 ? 1.1 : 1.5;
      if (u >= 10 && u < 39) { const g = 1.1 * Math.PI * (ti - u) / 22, fix = 2 + (td - 2) / 1.5; let c = (1.5 - fix + 1.7) * Math.cos(g); if (u < 11 || u > 37.5) c *= 0.8; d = 1.5 - c; }
      if (u >= 20) d *= jaw; if (u >= 39) d = Math.min(d, lip) * 0.6 + lip * 0.4; A[i] = Math.max(0.03, d) ** 2;
    }
    NA[0] = v * v; const T = new Float64Array(N + 1); for (let i = 1; i < N; i++) T[i] = (A[i - 1] - A[i]) / (A[i - 1] + A[i]); const s = A[NS - 1] + A[NS] + NA[0]; for (let i = 1; i < NN; i++) nK[i] = (NA[i - 1] - NA[i]) / (NA[i - 1] + NA[i] + 1e-9); return [T, (2 * A[NS - 1] - s) / s, (2 * A[NS] - s) / s, (2 * NA[0] - s) / s];
  };
  { const [T, a, b, c] = shape(0); K.set(T); kl = a; krr = b; kn = c; }
  let ph = 0, T0 = 1 / at(q.f0, 0), cyc = 0, shim = 1, P = pulse(0.6), slow = 0, slowT = 0, fph = 0, fjit = 1, fg = 1, nlp = 0, nhp = 0, t2 = 0, open = 0, lpL = 0, lpG = 0, out1 = 0, dc = 0, am = 0, ten = 0.6, br = 0, rg = 0, hs = 0;
  for (let k = 0; k < len; k++) {
    const t = k / FS;
    if (k % B === 0) { const [T, a, b, c] = shape(t + B / FS); for (let i = 0; i <= N; i++) dK[i] = (T[i] - K[i]) / B; dl = (a - kl) / B; dr = (b - krr) / B; dn = (c - kn) / B; am = at(q.amp, t); ten = at(q.tense, t); br = at(q.breath, t); rg = at(q.rough, t); hs = at(q.hiss, t); if (k % (B * 60) === 0) slowT = G(); slow += (slowT - slow) * 0.03; }
    for (let i = 1; i < N; i++) K[i] += dK[i]; kl += dl; krr += dr; kn += dn;
    /* the folds */
    ph += 1 / (T0 * FS);
    if (ph >= 1) { ph -= 1; cyc++; const j = at(q.jit, t), s = at(q.sub, t), odd = cyc & 1; T0 = 1 / Math.max(14, at(q.f0, t) * (1 + at(q.drift, t) * slow) * (1 + j * G()) * (odd ? 1 + s * 0.12 : 1 - s * 0.12)); shim = Math.max(0.05, (1 + at(q.shim, t) * G()) * (odd ? 1 - s * 0.75 : 1)); P = pulse(Math.min(0.83, ten * (0.94 + 0.06 * shim))); }
    fph += at(q.fold, t) * fjit / FS; if (fph >= 1) { fph -= 1; fjit = 1 + 0.35 * G(); fg = Math.max(0.2, 1 + 0.4 * G()); }
    const flut = 1 - rg * Math.min(1, fg * (0.5 + 0.5 * Math.cos(TAU * fph)) ** 1.6);   /* the false folds come together, and shut most of it off */
    open += ((ph < P.Te ? 1 : 0.15) - open) * 0.02;
    const w = R0() * 2 - 1; nlp += (w - nlp) * 0.45; nhp += (nlp - nhp) * 0.03; const noise = nlp - nhp;
    let g = P.f(ph) * shim * am * flut; if (q.drive) g = Math.tanh(g * (1 + q.drive)) / (1 + q.drive * 0.5);
    g += noise * br * 1.1 * (0.35 + 0.65 * open * Math.min(1, am * 4) + 0.65 * Math.max(0, 1 - am * 4)) * (0.45 + 0.55 * flut);
    /* the tube */
    lpG += (L[0] - lpG) * 0.8; jr[0] = lpG * 0.74 + g; lpL += (R[N - 1] - lpL) * 0.75; jl[N] = -0.84 * lpL;
    for (let i = 1; i < N; i++) { const x = K[i] * (R[i - 1] + L[i]); jr[i] = R[i - 1] - x; jl[i] = L[i] + x; }
    jl[NS] = kl * R[NS - 1] + (1 + kl) * (nl[0] + L[NS]); jr[NS] = krr * L[NS] + (1 + krr) * (R[NS - 1] + nl[0]); nj[0] = kn * nl[0] + (1 + kn) * (L[NS] + R[NS - 1]);
    if (hs) { const z = Math.floor(N * 0.42); jr[z] += noise * hs * flut * 0.6; jl[z] += noise * hs * flut * 0.6; }   /* air torn at a narrow place behind the tongue */
    for (let i = 0; i < N; i++) { R[i] = jr[i] * 0.9985; L[i] = jl[i + 1] * 0.9985; }
    nk[NN] = -0.84 * nr[NN - 1]; for (let i = 1; i < NN; i++) { const x = nK[i] * (nr[i - 1] + nl[i]); nj[i] = nr[i - 1] - x; nk[i] = nl[i] + x; } for (let i = 0; i < NN; i++) { nr[i] = nj[i] * 0.997; nl[i] = nk[i + 1] * 0.997; }
    const s = R[N - 1] + nr[NN - 1] * 0.8; dc += (s - dc) * 0.0012; t2 = s - dc; if (k & 1) y[k >> 1] = (t2 + out1) * 0.5; out1 = t2;
  }
  let pk = 1e-9; for (const v of y) pk = Math.max(pk, Math.abs(v)); const f = OUT * 0.012; for (let i = 0; i < y.length; i++) y[i] = y[i] / pk * Math.min(1, i / 60) * Math.min(1, (y.length - i) / f); return y;
}

/* ---- the sounds. `S` is a person's size and pitch laid over a man's: a woman's tube is shorter, an old one's folds shake ---- */
const scale = (c, k) => (typeof c === 'number' ? c * k : c.map(([t, v]) => [t, v * k])), man = { n: 44 }, woman = { n: 38, up: 1.72, breath: 1.3 }, old = { n: 39, up: 1.42, shake: 1 };
const as = (who, o) => { const r = { ...o, n: who.n, f0: scale(o.f0, who.up || 1), breath: scale(o.breath ?? 0.12, who.breath || 1) }; if (who.shake) { r.drift = 0.07; r.jit = 0.03; r.shim = 0.2; r.sub = typeof r.sub === 'number' ? Math.max(0.18, r.sub) : r.sub || 0.18; } return r; };
const HMM = { secs: 0.75, seed: 5, f0: [[0, 118], [0.2, 128], [0.45, 104], [0.75, 88]], amp: [[0, 0], [0.07, 0.8], [0.3, 0.7], [0.55, 0.35], [0.72, 0]], tense: 0.55, breath: 0.05, sub: [[0, 0.05], [0.5, 0.1], [0.7, 0.5]], ti: [[0, 20], [0.7, 15]], td: 2.9, lip: 0.05, nose: 0.75 };
const GRUMBLE = { secs: 0.85, seed: 8, f0: [[0, 96], [0.14, 118], [0.32, 98], [0.5, 112], [0.85, 78]], amp: [[0, 0], [0.05, 0.7], [0.2, 0.9], [0.3, 0.45], [0.42, 0.95], [0.6, 0.6], [0.82, 0]], tense: 0.6, breath: 0.09, sub: [[0, 0.2], [0.35, 0.15], [0.8, 0.6]], rough: [[0, 0.25], [0.3, 0.1], [0.8, 0.35]], fold: 38, ti: [[0, 15], [0.25, 13], [0.45, 19], [0.8, 14]], td: [[0, 2.9], [0.4, 2.4], [0.8, 2.9]], lip: [[0, 0.1], [0.12, 0.25], [0.3, 0.12], [0.45, 0.75], [0.75, 0.15]], nose: 0.45 };
const LAUGH = { secs: 1, seed: 3, amp: [[0, 0], [0.05, 0], [0.085, 0.9], [0.13, 0.675], [0.175, 0], [0.241, 0], [0.276, 1], [0.321, 0.75], [0.366, 0], [0.444, 0], [0.479, 0.7], [0.524, 0.525], [0.569, 0], [0.659, 0], [0.694, 0.42], [0.739, 0.315], [0.784, 0]], f0: [[0.05, 121], [0.1, 135], [0.17, 111], [0.241, 139], [0.291, 145], [0.361, 113], [0.444, 118], [0.494, 121], [0.564, 96.7], [0.659, 98.3], [0.709, 99.9], [0.779, 80.6]], breath: [[0, 0.283], [0.05, 0.302], [0.1, 0.0942], [0.18, 0.32], [0.241, 0.302], [0.291, 0.0942], [0.371, 0.32], [0.444, 0.302], [0.494, 0.0942], [0.574, 0.32], [0.659, 0.302], [0.709, 0.0942], [0.789, 0.32], [0.95, 0]], tense: 0.477, sub: 0.123, jit: 0.00956, ti: [[0, 14], [1, 17]], td: 2.75, lip: [[0, 0.661], [0.3, 0.808], [0.9, 0.441]], nose: 0.3, rough: 0.102, fold: 27.7, shim: 0.145, jaw: 0.964, drive: 0.156, hiss: 0.0229, drift: 0.0165 };
const SIGH = { secs: 1.15, seed: 4, f0: [[0, 142], [0.25, 124], [0.6, 96], [1.1, 82]], amp: [[0, 0], [0.12, 0.1], [0.28, 0.5], [0.5, 0.22], [0.7, 0], [1.1, 0]], tense: 0.35, breath: [[0, 0], [0.12, 0.3], [0.4, 0.34], [0.8, 0.2], [1.12, 0]], ti: 13, td: [[0, 2.4], [1, 2.8]], lip: [[0, 1.2], [1, 0.7]], nose: 0.25 };
export const VOICES = {
  hurt: { n: 45, secs: 0.62, seed: 16, f0: [[0, 241], [0.05, 332], [0.16, 299], [0.36, 193], [0.6, 133]], amp: [[0, 0], [0.018, 1], [0.15, 0.9], [0.32, 0.4], [0.44, 0]], tense: [[0, 0.731], [0.3, 0.549]], breath: [[0, 1.22], [0.05, 0.56], [0.3, 0.91], [0.46, 1.05], [0.6, 0]], sub: [[0, 0.189], [0.15, 0.302], [0.4, 0.453]], rough: 0.489, fold: 57.5, jit: 0.0489, shim: 0.268, ti: [[0, 14], [0.4, 12]], td: [[0, 2.22], [0.4, 2.67]], lip: [[0, 0.632], [0.06, 1.26], [0.4, 0.632]], jaw: [[0, 0.98], [0.06, 1.32], [0.4, 0.98]], drive: 1.43, hiss: 0.0215, drift: 0.0378 },
  effort: { n: 46, secs: 0.46, seed: 31, f0: [[0, 122], [0.05, 160], [0.14, 130], [0.3, 91.2]], amp: [[0, 0], [0.012, 1], [0.1, 0.8], [0.2, 0.25], [0.25, 0]], tense: [[0, 0.788], [0.2, 0.48]], breath: [[0, 0.284], [0.08, 0.397], [0.2, 1.42], [0.44, 0]], sub: [[0, 0.394], [0.12, 0.197]], rough: [[0, 0.782], [0.12, 0.174]], fold: 56.2, jit: 0.0301, shim: 0.276, ti: 16, td: 2.41, lip: [[0, 0.401], [0.1, 0.882], [0.3, 0.642]], nose: 0.12, drive: 0.214, jaw: 1.11, hiss: 0.0286, drift: 0.0517 },
  shout: { n: 49, secs: 0.95, seed: 31, f0: [[0, 191], [0.1, 264], [0.32, 332], [0.55, 298], [0.9, 182]], amp: [[0, 0], [0.04, 0.7], [0.14, 1], [0.55, 0.95], [0.72, 0.4], [0.82, 0]], tense: [[0, 0.753], [0.15, 0.83], [0.8, 0.646]], breath: [[0, 1.06], [0.06, 0.283], [0.6, 0.283], [0.8, 0.708], [0.93, 0]], sub: [[0, 0.0941], [0.3, 0.141], [0.7, 0.47]], rough: 0.244, fold: 50.9, jit: 0.0351, shim: 0.0856, ti: [[0, 13], [0.22, 12.5], [0.5, 25], [0.8, 24]], td: [[0, 2.55], [0.2, 2.45], [0.5, 2.4]], lip: [[0, 0.969], [0.2, 1.18], [0.42, 2.35], [0.8, 1.66]], jaw: [[0, 0.89], [0.25, 1.11], [0.6, 0.98]], drive: 0.754, hiss: 0.0135, drift: 0.0132 },
  gasp: { n: 32, breath: [[0, 0], [0.03, 0.116], [0.18, 0.218], [0.32, 0.16], [0.44, 0.0116], [0.64, 0]], secs: 0.66, seed: 70, f0: [[0, 344], [0.12, 494], [0.3, 643]], amp: [[0, 0], [0.05, 0.3], [0.2, 0.24], [0.3, 0]], tense: 0.339, hiss: [[0, 0.17], [0.15, 0.509], [0.4, 0]], jit: 0.0134, shim: 0.196, sub: 0.167, ti: [[0, 17], [0.35, 13]], td: [[0, 3.23], [0.3, 2.63]], lip: [[0, 0.826], [0.15, 1.89], [0.45, 1.89]], jaw: [[0, 0.817], [0.2, 1.18]], nose: 0.15, rough: 0.103, fold: 33.8, drive: 0.201, drift: 0.036 },
  chuckle: { ...LAUGH, n: 39, seed: 70 }, grumble: { ...GRUMBLE, ...man, seed: 55 },
  wolf: { n: 57, secs: 1.75, seed: 55, f0: [[0, 49.7], [0.5, 62.5], [1.1, 76.9], [1.4, 103], [1.7, 67.3]], amp: [[0, 0], [0.25, 0.5], [0.8, 0.7], [1.2, 0.95], [1.42, 1], [1.62, 0.3], [1.72, 0]], tense: 0.83, breath: [[0, 0.0102], [0.8, 0.0244], [1.4, 0.0509], [1.7, 0]], hiss: [[0, 0.0131], [1, 0.0262], [1.4, 0.0818], [1.7, 0]], sub: 0.85, rough: [[0, 0.489], [1, 0.438], [1.42, 0.257]], fold: [[0, 36.9], [1, 47.7], [1.4, 70.8]], jit: 0.0214, shim: 0.256, drift: 0.0679, ti: [[0, 20], [0.9, 18], [1.4, 23]], td: [[0, 2.91], [1.4, 2.51]], lip: [[0, 0.293], [0.9, 0.503], [1.4, 1.09], [1.7, 0.419]], nose: 0.3, drive: 3.01, jaw: 1.15 },
  bear: { n: 83, secs: 2.3, seed: 64, f0: [[0, 86.7], [0.35, 150], [0.8, 197], [1.3, 171], [2.2, 72.6]], amp: [[0, 0], [0.12, 0.6], [0.5, 1], [1.3, 0.95], [1.8, 0.5], [2.2, 0]], tense: 0.766, breath: [[0, 0.118], [0.6, 0.197], [1.5, 0.197], [2.25, 0]], hiss: [[0, 0.0127], [0.7, 0.0509], [1.5, 0.0424], [2.2, 0]], sub: 0.478, rough: [[0, 0.97], [0.7, 0.866], [2, 0.97]], fold: [[0, 29.7], [0.7, 50.3], [2.2, 25.1]], jit: 0.0137, shim: 0.5, drift: 0.0459, ti: [[0, 15], [0.7, 13], [2, 17]], td: [[0, 2.63], [0.6, 2], [1.4, 2.03], [2.2, 2.73]], lip: [[0, 0.351], [0.6, 1.76], [1.3, 1.58], [2.2, 0.439]], jaw: [[0, 1.01], [0.6, 1.79], [1.4, 1.68], [2.2, 1.01]], drive: 2.65 },
  troll: { n: 99, secs: 2.5, seed: 64, f0: [[0, 56.1], [0.25, 81.3], [0.5, 63.9], [0.95, 128], [1.5, 112], [2.4, 46.5]], amp: [[0, 0], [0.08, 0.7], [0.35, 0.7], [0.55, 0.2], [0.85, 1], [1.5, 0.95], [2, 0.5], [2.4, 0]], tense: 0.83, breath: [[0, 0.0532], [0.9, 0.078], [1.6, 0.078], [2.45, 0]], hiss: [[0, 0.0839], [0.9, 0.252], [1.6, 0.21], [2.4, 0]], sub: 0.812, rough: [[0, 0.772], [0.9, 0.441], [2.2, 0.97]], fold: [[0, 22.5], [0.9, 38.1], [2.4, 17.6]], jit: 0.0524, shim: 0.228, drift: 0.18, ti: [[0, 22], [0.5, 20], [0.95, 13], [2.2, 17]], td: [[0, 2.96], [0.5, 2.96], [0.95, 2.26], [1.5, 2.36], [2.2, 3.06]], lip: [[0, 0.512], [0.5, 0.448], [0.95, 2.56], [1.6, 2.3], [2.4, 0.64]], jaw: [[0, 0.887], [0.95, 1.58], [1.6, 1.48], [2.4, 0.887]], nose: [[0, 0.4], [0.8, 0.05]], drive: 4.75 },
  dead: { n: 48, secs: 2.7, seed: 43, f0: [[0, 23], [0.8, 27.2], [1, 69], [1.5, 96.2], [2, 77.4], [2.6, 43.9]], amp: [[0, 0], [0.3, 0.12], [0.8, 0.3], [1.05, 0.8], [1.6, 1], [2.1, 0.7], [2.55, 0]], tense: [[0, 0.83], [1.2, 0.705], [2.6, 0.83]], breath: [[0, 0], [0.35, 0.305], [0.75, 0.191], [1.1, 0.061], [2, 0.0916], [2.6, 0]], hiss: [[0, 0.0203], [0.4, 0.135], [0.9, 0.0203], [2.6, 0.0203]], sub: [[0, 0], [1.1, 0.194], [2.5, 0.389]], rough: [[0, 0.239], [1.1, 0.418], [2.5, 0.955]], fold: [[0, 11.5], [1.4, 18.2], [2.6, 10.1]], jit: [[0, 0.298], [1.1, 0.0597], [2.6, 0.167]], shim: 0.488, drift: 0.0522, ti: [[0, 22], [1, 17], [1.7, 13], [2.6, 16]], td: [[0, 2.11], [1.6, 2.01], [2.6, 2.61]], lip: [[0, 0.492], [1, 0.328], [1.7, 0.983], [2.6, 0.328]], nose: 0.35, drive: 0.65, jaw: 1.15 },
  bram_hmm: as(man, { ...HMM, seed: 19 }), bram_sigh: as(man, SIGH),
  mira_hmm: as(woman, { ...HMM, seed: 34, f0: [[0, 108], [0.25, 126], [0.7, 116]] }), mira_laugh: as(woman, { ...LAUGH, seed: 70 }), mira_sigh: as(woman, { ...SIGH, seed: 19 }),
  edna_greet: as(old, { ...GRUMBLE, seed: 4 }), edna_sigh: as(old, { ...SIGH, seed: 25 }), edna_laugh: as(old, { ...LAUGH, seed: 70, f0: scale(LAUGH.f0, 0.92) }),
};
