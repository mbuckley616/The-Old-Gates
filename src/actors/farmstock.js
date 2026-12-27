/* global THREE */
// The bodies of a farm's animals (Session 3586): the hill sheep (a ewe, a ram, a lamb), the hen and the cock, the cow and
// her calf. Each is built in code as one shape on a few bones, in two finenesses, near and far. Nothing here moves or
// lives: how they stand and step is farmposes.js, how they live is render/livestock.js, and where is world/livestock.js.
// A corner carries, beside its colour, `mark`: how far the animal's own colour tints it (a hen's feathers and a cow's hair,
// never a comb, a hoof or a horn), and how fibrous it is (render/livestock.js draws the grain of wool and hair from it).
import { Builder } from './builder.js';
import { tuft, lay, shade, mix, norm } from './tufts.js';
import { hash2, rng, sat, smooth, TAU } from '../core/util.js';

class Stock extends Builder {
  constructor(defs) { super(defs); this.mark = []; this.tint = 0; this.hair = 0; }
  vert(x, y, z, c, w) { this.mark.push(this.tint, this.hair); return super.vert(x, y, z, c, w); }
  as(tint, hair) { this.tint = tint; this.hair = hair; return this; }
  done() {
    const g = this.geometry(), n = g.attributes.normal;
    for (const [base, l] of this.lit || []) for (let k = 0; k < 3; k++) n.setXYZ(base + k, l[0], l[1], l[2]);
    g.setAttribute('sIx', g.attributes.skinIndex); g.setAttribute('sWt', g.attributes.skinWeight); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
    g.setAttribute('mark', new THREE.Float32BufferAttribute(this.mark, 2));
    return g;
  }
}

/* A point on a cloud of cells, each stretched to `w` by `l`: how near its cell's middle, how deep in the gap between two,
   and how far down the cell it lies. Wool parts into locks this way, and a hen's breast into feathers */
function cell(x, y, seed) {
  const cx = Math.floor(x), cy = Math.floor(y); let f1 = 9, f2 = 9, down = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = cx + i, b = cy + j, px = a + 0.2 + 0.6 * hash2(a, b, seed), py = b + 0.2 + 0.6 * hash2(a, b, seed + 7), d = Math.hypot(x - px, y - py);
    if (d < f1) { f2 = f1; f1 = d; down = y - py; } else if (d < f2) f2 = d;
  }
  return [f1, f2 - f1, down];
}

/* A hull swept along a line in the animal's own upright plane, tail to poll: rings of [y, z, half width, above, below,
   weights], run through smoothly. `o.lump(a, along, up, s)` says how far a place stands out (metres) and its colour: `a` is
   how far round it lies from the ridge of the back, in metres, `along` how far along, `up` 1 on the back and −1 beneath */
function hull(B, rings, o) {
  const N = o.rows, S = o.seg, K = rings.length - 1, pts = [];
  const at = (t, k) => { const f = Math.min(K - 1e-6, t * K), i = Math.floor(f), u = f - i, g = (j) => rings[Math.max(0, Math.min(K, j))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
  /* rows set by length, not by ring: the ends are not drawn finer than the flank */
  const T = [0]; { const M = 240, L = [0]; for (let i = 1; i <= M; i++) L.push(L[i - 1] + Math.hypot(at(i / M, 0) - at((i - 1) / M, 0), at(i / M, 1) - at((i - 1) / M, 1), (at(i / M, 3) - at((i - 1) / M, 3)) * 0.8));
    for (let r = 1, i = 0; r <= N; r++) { const want = L[M] * r / N; while (i < M && L[i] < want - 1e-9) i++; T.push(i / M); } }
  let along = 0, py = at(0, 0), pz = at(0, 1);
  for (let r = 0; r <= N; r++) {
    const t = T[r], y = at(t, 0), z = at(t, 1), rx = Math.max(0.004, at(t, 2)), rt = Math.max(0.004, at(t, 3)), rb = Math.max(0.004, at(t, 4));
    along += Math.hypot(y - py, z - pz); py = y; pz = z;
    const e = 0.02, t0 = Math.max(0, t - e), t1 = Math.min(1, t + e); let ty = at(t1, 0) - at(t0, 0), tz = at(t1, 1) - at(t0, 1); const tl = Math.hypot(ty, tz) || 1; ty /= tl; tz /= tl;
    const slope = (at(t1, 2) - at(t0, 2) + at(t1, 3) - at(t0, 3)) / 2 / tl, vy = -tz, vz = ty;
    const w = rings[Math.min(K, Math.round(t * K))][5], f = Math.min(K - 1e-6, t * K), i = Math.floor(f), W = blend(rings[i][5], rings[i + 1][5], f - i) || w;
    for (let k = 0; k < S; k++) {
      const th = (k / S) * TAU, c = Math.sin(th), s = -Math.cos(th), rv = s > 0 ? rt : rb, ang = Math.atan2(c, s);
      let n = norm([c / rx, vy * s / rv - ty * slope / rx, vz * s / rv - tz * slope / rx]);
      const [h, col] = o.lump(ang * (rx + rv) / 2, along, s, c, z, y);
      const p = [c * rx + n[0] * h, y + vy * s * rv + n[1] * h, z + vz * s * rv + n[2] * h];
      pts.push(B.vert(p[0], p[1], p[2], col, W));
    }
  }
  for (let r = 0; r < N; r++) for (let k = 0; k < S; k++) { const k1 = (k + 1) % S, a = pts[r * S + k], b = pts[r * S + k1], c = pts[(r + 1) * S + k], d = pts[(r + 1) * S + k1]; B.ind.push(a, c, b, b, c, d); }
  for (const [r, rev] of [[0, false], [N, true]]) { const t = T[r], v = B.vert(0, at(t, 0), at(t, 1), o.lump(0, along, 0, 0, at(t, 1), at(t, 0))[1], rings[r ? K : 0][5]); for (let k = 0; k < S; k++) { const a = pts[r * S + k], b = pts[r * S + (k + 1) % S]; if (rev) B.ind.push(v, b, a); else B.ind.push(v, a, b); } }
}
function blend(a, b, t) {
  const m = {}; for (let i = 0; i < a.length; i += 2) m[a[i]] = (m[a[i]] || 0) + a[i + 1] * (1 - t); for (let i = 0; i < b.length; i += 2) m[b[i]] = (m[b[i]] || 0) + b[i + 1] * t;
  return Object.entries(m).sort((p, q) => q[1] - p[1]).slice(0, 4).flat();
}
/* a tube along a line of points, each [x, y, z, half width, half depth, colour, weights]; colour may go round the ring */
function limb(B, L, seg, v = [0, 0, 1], u = [1, 0, 0]) {
  const cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0], a = L[0], b = L[L.length - 1], flip = cx * (b[0] - a[0]) + cy * (b[1] - a[1]) + cz * (b[2] - a[2]) < 0, F = [];
  for (const r of L) { const row = []; for (let k = 0; k < seg; k++) { const th = (k / seg) * TAU, c = Math.cos(th), s = Math.sin(th); row.push(B.vert(r[0] + u[0] * c * r[3] + v[0] * s * r[4], r[1] + u[1] * c * r[3] + v[1] * s * r[4], r[2] + u[2] * c * r[3] + v[2] * s * r[4], typeof r[5] === 'function' ? r[5](c, s) : r[5], r[6])); } F.push(row); }
  for (let i = 1; i < F.length; i++) for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, A = F[i - 1][k], Q = F[i - 1][k1], C = F[i][k], D = F[i][k1]; if (flip) B.ind.push(A, C, Q, Q, C, D); else B.ind.push(A, Q, C, Q, D, C); }
  for (const [i, rev] of [[0, !flip], [F.length - 1, flip]]) { const r = L[i], c = B.vert(r[0], r[1], r[2], typeof r[5] === 'function' ? r[5](0, 0) : r[5], r[6]); for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; if (rev) B.ind.push(c, F[i][k1], F[i][k]); else B.ind.push(c, F[i][k], F[i][k1]); } }
}
/* a horn: round, along a line that turns in space, each point [x, y, z, thickness, colour] */
function horn(B, L, seg, w) {
  const F = []; let n = [0, 0, 1];
  L.forEach((r, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), k = n[0] * t[0] + n[1] * t[1] + n[2] * t[2];
    n = norm([n[0] - t[0] * k, n[1] - t[1] * k, n[2] - t[2] * k]); const m = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], row = [];
    for (let j = 0; j < seg; j++) { const th = (j / seg) * TAU, c = Math.cos(th) * r[3], s = Math.sin(th) * r[3]; row.push(B.vert(r[0] + n[0] * c + m[0] * s, r[1] + n[1] * c + m[1] * s, r[2] + n[2] * c + m[2] * s, r[4], w)); }
    F.push(row);
  });
  for (let i = 1; i < F.length; i++) for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; B.ind.push(F[i - 1][k], F[i - 1][k1], F[i][k], F[i - 1][k1], F[i][k1], F[i][k]); }
  const e = L[L.length - 1], c = B.vert(e[0], e[1], e[2], e[4], w); for (let k = 0; k < seg; k++) B.ind.push(c, F[F.length - 1][k], F[F.length - 1][(k + 1) % seg]);
}

/* ---- the four-footed. The bones of one of them, by its measures: `y`, `z` of hip and shoulder, knee and hock */
function quadBones(m) {
  const L = [['hips', null, 0, m.back, m.hz], ['chest', 'hips', 0, m.back, m.mid], ['neck', 'chest', 0, m.neck[0], m.neck[1]], ['head', 'neck', 0, m.head[0], m.head[1]], ['jaw', 'head', 0, m.jaw[0], m.jaw[1]],
    ['tail', 'hips', 0, m.tail[0], m.tail[1]], ['tail2', 'tail', 0, m.tail2[0], m.tail2[1]]];
  for (const [n, sx] of [['L', 1], ['R', -1]]) L.push(['ear' + n, 'head', m.ear[0] * sx, m.ear[1], m.ear[2]], ['f' + n, 'chest', m.fx * sx, m.sh, m.fz], ['g' + n, 'f' + n, m.fx * sx, m.knee, m.fz], ['h' + n, 'hips', m.hx * sx, m.hip, m.hz], ['k' + n, 'h' + n, m.hx * sx, m.hock, m.hockz]);
  return L;
}
/* one pair of legs down to cloven feet: `t` how thick, `c` the colour at a height, `hoof` */
function legs(B, m, o) {
  const s = o.seg, t = o.t;
  for (const sx of [1, -1]) {
    const f = sx > 0 ? 'fL' : 'fR', g = sx > 0 ? 'gL' : 'gR', h = sx > 0 ? 'hL' : 'hR', k = sx > 0 ? 'kL' : 'kR', x = m.fx * sx, X = m.hx * sx, c = o.c;
    limb(B, [
      [x, m.sh + 0.02, m.fz, 1.75 * t, 2.6 * t, c(1), ['chest', 0.6, f, 0.4]], [x, (m.sh + m.knee) / 2, m.fz, 1.4 * t, 1.75 * t, c(0.8), [f, 1]], [x, m.knee + 1.6 * t, m.fz - 0.1 * t, 1.02 * t, 1.14 * t, c(0.6), [f, 0.85, g, 0.15]],
      [x, m.knee, m.fz - 0.15 * t, 1.12 * t, 1.25 * t, c(0.5), [f, 0.5, g, 0.5]], [x, m.knee - 1.8 * t, m.fz, 0.8 * t, 0.88 * t, c(0.4), [g, 1]], [x, m.foot + 2.4 * t, m.fz, 0.74 * t, 0.84 * t, c(0.2), [g, 1]], [x, m.foot + 0.9 * t, m.fz + 0.12 * t, 1.0 * t, 1.12 * t, c(0.1), [g, 1]], [x, m.foot, m.fz - 0.2 * t, 0.86 * t, 0.98 * t, c(0), [g, 1]]], s);
    limb(B, [
      [X, m.hip + 0.03, m.hz + 0.2 * t, 1.9 * t, 4.0 * t, c(1), ['hips', 0.6, h, 0.4]], [X, (m.hip + m.hock) / 2 + 1.2 * t, m.hz + 0.4 * t, 1.6 * t, 3.0 * t, c(0.8), [h, 1]], [X, m.hock + 2.4 * t, m.hockz - 1.0 * t, 1.1 * t, 1.5 * t, c(0.6), [h, 0.9, k, 0.1]],
      [X, m.hock, m.hockz, 0.98 * t, 1.35 * t, c(0.5), [h, 0.45, k, 0.55]], [X, m.hock - 2 * t, m.hockz - 0.15 * t, 0.8 * t, 0.95 * t, c(0.4), [k, 1]], [X, m.foot + 2.4 * t, m.hockz - 0.7 * t, 0.76 * t, 0.86 * t, c(0.2), [k, 1]], [X, m.foot + 0.9 * t, m.hockz - 0.75 * t, 1.0 * t, 1.12 * t, c(0.1), [k, 1]], [X, m.foot, m.hockz - 1.1 * t, 0.86 * t, 0.98 * t, c(0), [k, 1]]], s);
    /* the hoof: two toes with a cleft between, a little splayed */
    for (const [y0, z0, b, X0] of [[m.foot, m.fz - 0.2 * t, g, x], [m.foot, m.hockz - 1.1 * t, k, X]]) for (const q of s > 5 ? [1, -1] : [0]) limb(B, [
      [X0 + q * 0.46 * t, y0 + 0.25 * t, z0, (q ? 0.5 : 1) * t, 1.0 * t, o.hoof, [b, 1]], [X0 + q * 0.54 * t, 0.012, z0 - 0.35 * t, (q ? 0.56 : 1.1) * t, 1.35 * t, o.hoof, [b, 1]], [X0 + q * 0.54 * t, 0, z0 - 0.35 * t, (q ? 0.5 : 1) * t, 1.25 * t, o.hoof, [b, 1]]], q ? 6 : 5);
  }
}
/* the ear: a leaf that stands out from the side of the head and droops a little, its hollow turned forward */
function ears(B, m, L, wide, out, inn, seg, droop = 0.18) {
  for (const sx of [1, -1]) {
    const b = [m.ear[0] * sx, m.ear[1], m.ear[2]], E = [sx > 0 ? 'earL' : 'earR', 1], ax = norm([sx, -droop, 0.22]), v = norm([0.22 * sx, 0, -1]), u = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0] - ax[0] * v[2], ax[0] * v[1] - ax[1] * v[0]];
    const c = (x, s) => (s > 0.2 ? inn : out), p = (t, w, d) => [b[0] + ax[0] * L * t, b[1] + ax[1] * L * t, b[2] + ax[2] * L * t, w * wide, d * wide, c, t < 0.1 ? ['head', 0.6, E[0], 0.4] : E];
    limb(B, [p(-0.1, 0.45, 0.4), p(0.2, 0.75, 0.34), p(0.55, 1, 0.26), p(0.85, 0.62, 0.2), p(1, 0.16, 0.12)], seg, v, u);
  }
}

/* ---- the sheep: a hill breed of the valley's own. The fleece is long and parts into locks that hang from the ridge of
   the back; the face and the legs are clean of it, near black, with a pale muzzle. The ram is half as heavy again, with a
   horn that turns once and a quarter; a lamb is all leg, in a close curl */
const FLEECE = 0xc6bba2, DEEP = 0x7d715e, FACE = 0x241d1a, MEAL = 0xb9ab95, HOOF = 0x15110f, HORNC = 0x9c8a68;
export const SHEEP = { back: 0.6, hz: 0.27, mid: -0.02, neck: [0.66, -0.36], head: [0.915, -0.575], jaw: [0.86, -0.63], tail: [0.66, 0.44], tail2: [0.52, 0.49], ear: [0.052, 0.945, -0.565], fx: 0.105, sh: 0.52, fz: -0.27, knee: 0.27, foot: 0.05, hx: 0.11, hip: 0.54, hock: 0.29, hockz: 0.36 };
export function buildSheep(kind, far) {
  const ram = kind === 'ram', lamb = kind === 'lamb', m = SHEEP, bones = quadBones(m), B = new Stock(bones), R = rng('sheep:' + kind);
  const fat = ram ? 1.1 : lamb ? 0.66 : 1, neckK = ram ? 1.22 : lamb ? 0.84 : 1, headK = ram ? 1.12 : lamb ? 1.3 : 1, low = lamb ? 0.62 : 1;
  const deep = lamb ? 0xa79c88 : DEEP, amp = lamb ? 0.013 : ram ? 0.031 : 0.027, w0 = lamb ? 0.045 : 0.078, l0 = lamb ? 0.045 : 0.115;
  const H = ['head', 1], CH = ['chest', 1], HP = ['hips', 1], NK = ['neck', 1], half = ['hips', 0.5, 'chest', 0.5];
  // -- the fleece, rump to poll, in one piece
  const lump = (a, z, s, c, wz) => {
    /* round knots along the back, longer locks down the flank, each hanging over the one below it */
    const g = smooth(0.35, 0.95, s), L = l0 * (1 - 0.3 * g), wz0 = z + Math.sin(a * 17 + z * 9) * 0.02 + Math.sin(a * 41 + 2) * 0.008, wa = a + Math.sin(z * 23 + a * 7) * 0.022, [f, gap, down] = cell(wz0 / w0, wa >= 0 ? wa / L : wa / L + 40, 11);
    const round = Math.sqrt(Math.max(0, 1 - f * f)), k = smooth(0.02, 0.34, gap), tip = a >= 0 ? down : -down;
    const [F, Gap] = cell(z / 0.21 + 3, a / 0.24 + 9, 5), big = smooth(0, 0.5, Gap) * Math.max(0, 1 - F);
    const h = far ? 0.2 + 0.7 * big + 0.35 * round : 0.62 * k * (0.45 + 0.55 * round) + 0.3 * tip * (1 - g) + 0.75 * big;
    const under = smooth(-0.35, -1, s), dirt = mix(FLEECE, 0xa8987a, 0.5 * under + 0.18 * hash2(Math.round(z / 0.2), Math.round(a / 0.2), 3));
    return [amp * h, mix(deep, dirt, far ? 0.4 + 0.6 * h : 0.1 + 0.9 * smooth(0, 0.8, k * (0.55 + 0.45 * round) + 0.22 * tip))];
  };
  const y0 = (y, rb) => [y, rb * low];
  const rows = [[0.6, 0.485, 0.05, 0.05, 0.07, HP], [0.6, 0.45, 0.145, 0.13, 0.18, HP], [0.592, 0.35, 0.205, 0.165, 0.245, HP], [0.58, 0.13, 0.235, 0.175, 0.28, half], [0.58, -0.1, 0.23, 0.175, 0.285, CH],
    [0.592, -0.27, 0.2, 0.18, 0.265, CH], [0.64, -0.39, 0.16, 0.165, 0.205, ['chest', 0.6, 'neck', 0.4]], [0.735, -0.46, 0.125, 0.13, 0.15, ['neck', 1]], [0.825, -0.505, 0.104, 0.105, 0.115, ['neck', 0.75, 'head', 0.25]], [0.885, -0.53, 0.078, 0.078, 0.08, ['neck', 0.25, 'head', 0.75]], [0.915, -0.54, 0.03, 0.03, 0.03, H]];
  B.as(0.35, 1);
  hull(B, rows.map((r, i) => { const k = i < 6 ? fat : i === 6 ? (fat + neckK) / 2 : neckK, q = y0(r[0], r[4]); return [q[0], r[1], r[2] * k, r[3] * (i < 6 ? (lamb ? 0.8 : k) : k), q[1] * (i < 6 ? (ram ? 1.06 : 1) : lamb ? 1 : k), r[5]]; }), { rows: far ? 15 : lamb ? 46 : 72, seg: far ? 12 : lamb ? 38 : 60, lump });
  // -- the locks that hang from its hem, along the flank, the breast and the breech
  if (!lamb) {
    const n = far ? 14 : 120;
    for (let i = 0; i < n; i++) {
      /* round the whole of it, breech to breast, some high and some low, so the hem has no line */
      const q = (i + R() * 0.9) / n * TAU, z = 0.02 + 0.43 * Math.cos(q), bow = Math.abs(Math.sin(q)), sx = Math.sin(q) > 0 ? 1 : -1, high = R(), x = sx * (0.02 + (0.165 + 0.035 * high) * Math.pow(bow, 0.6)) * fat, y = 0.375 + 0.085 * high + 0.03 * (1 - bow), w = z > 0.13 ? HP : z > -0.1 ? half : CH;
      const c = mix(DEEP, FLEECE, 0.62 + R() * 0.38), nn = norm([sx * (0.2 + bow), 0.3, (1 - bow) * Math.sign(z) * 0.9]);
      tuft(B, [x, y, z], nn, norm([sx * 0.1 * (R() - 0.2), -1, (R() - 0.5) * 0.5]), (0.06 + R() * 0.06) * (far ? 1.2 : 1), far ? 0.05 : 0.013 + R() * 0.009, shade(c, 0.66), shade(c, 0.74), w);
    }
    if (!far) for (let i = 0; i < 16; i++) { const a = (R() - 0.5) * 2.2, c = mix(DEEP, FLEECE, 0.6 + R() * 0.3); tuft(B, [Math.sin(a) * 0.12 * neckK, 0.52 + R() * 0.14, -0.4 - Math.cos(a) * 0.07 * neckK], norm([Math.sin(a), 0, -Math.cos(a)]), norm([Math.sin(a) * 0.12, -1, 0.1]), 0.13 + R() * 0.07, 0.026, shade(c, 0.8), c, ['chest', 0.6, 'neck', 0.4]); }
  }
  // -- the tail: a fat lock of wool to the hock (a lamb's is thin, and shakes when it is fed)
  { const k = lamb ? 0.6 : 1, tw = (y, z, r, w) => [0, y, z, r * k, r * 0.7 * k, shade(FLEECE, 0.86), w]; limb(B, [tw(0.68, 0.42, 0.05, ['hips', 0.5, 'tail', 0.5]), tw(0.62, 0.475, 0.052, ['tail', 1]), tw(0.52, 0.5, 0.05, ['tail', 0.5, 'tail2', 0.5]), tw(0.4, 0.5, 0.045, ['tail2', 1]), tw(0.31, 0.495, 0.018, ['tail2', 1])], far ? 5 : 8); }
  // -- the head, clean of wool: a long face that falls to a pale muzzle, set about its bone so a lamb's is the bigger
  B.as(0, 0.25);
  const face = lamb ? 0x3a302b : FACE, hb = [0.93, -0.555], ax = [-0.6, -0.8], up = [0.8, -0.6];   /* ax: down the face, in y and z; up: out of the brow */
  const at = (d, h = 0) => [hb[0] + (ax[0] * d * (lamb ? 0.84 : 1) + up[0] * h) * headK, hb[1] + (ax[1] * d + up[1] * h) * headK * (lamb ? 0.76 : 1)], sg = far ? 7 : 14;
  const patch = (d) => (c, s) => { const v = hash2(Math.round(c * 3 + d * 40), Math.round(s * 3), 21); return d > 0.21 ? mix(MEAL, face, 0.25 * v) : mix(face, MEAL, smooth(0.15, 0.21, d) * 0.5 + (v > 0.86 ? 0.35 : 0)); };
  const ring = (d, h, rw, rh, c) => { const p = at(d, h); return [0, p[0], p[1], rw * headK, rh * headK, c || patch(d), H]; }, V = [0, up[0], up[1]];
  limb(B, [ring(-0.05, -0.01, 0.045, 0.045), ring(-0.015, 0, 0.062, 0.064), ring(0.045, 0.004, 0.064, 0.066), ring(0.1, 0.002, 0.054, 0.058), ring(0.155, 0, 0.044, 0.048), ring(0.205, -0.003, 0.039, 0.041), ring(0.24, -0.006, 0.036, 0.035), ring(0.262, -0.01, 0.024, 0.022, 0x2a2220)], sg, V);
  { const j = (d, h, rw, rh) => { const p = at(d, h); return [0, p[0], p[1], rw * headK, rh * headK, d > 0.2 ? MEAL : face, ['jaw', 1]]; }; limb(B, [j(0.06, -0.048, 0.03, 0.02), j(0.15, -0.038, 0.027, 0.018), j(0.235, -0.028, 0.02, 0.012)], far ? 5 : 8, V); }
  for (const sx of [1, -1]) {
    const e = at(0.052, 0.022), n = at(0.255, 0.006);
    B.ellipsoid([0.059 * sx * headK, e[0], e[1]], [0.012 * headK, 0.014 * headK, 0.016 * headK], (x, y, z) => (Math.hypot(y - e[0], z - e[1]) < 0.0085 * headK ? 0x090706 : 0x9a6c28), H, far ? { ws: 5, hs: 3 } : { ws: 10, hs: 8 });
    if (!far) B.ellipsoid([0.018 * sx * headK, n[0], n[1]], [0.007, 0.006, 0.007], 0x070505, H, { ws: 6, hs: 4 });
  }
  ears(B, m, (lamb ? 0.1 : 0.115) * (ram ? 1.05 : 1), lamb ? 0.036 : 0.034, face, 0x6d5148, far ? 5 : 8, 0.12);
  if (!lamb && !far) { B.as(0.35, 1); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2, c = mix(DEEP, FLEECE, 0.7 + R() * 0.3), p = at(-0.03, 0.05); tuft(B, [a * 0.05 * headK, p[0], p[1]], norm([a * 0.6, 0.8, -0.4]), norm([a * 0.5, -0.05, -1]), 0.055 + R() * 0.025, 0.02, shade(c, 0.85), c, H); } }
  // -- the ram's horns: ridged, once and a quarter round, out and forward past the cheek
  if (ram) {
    B.as(0, 0); const n = far ? 14 : 66;
    for (const sx of [1, -1]) {
      const L = []; for (let i = 0; i <= n; i++) { const t = i / n, a = 1.35 + t * 7.0, r = 0.092 + 0.022 * Math.sin(t * 3), ridge = far ? 0 : (0.5 + 0.5 * Math.sin(t * 82)) * 0.0045 * (1 - t), th = 0.036 * Math.pow(1 - t, 0.62) + 0.004;
        const cy = 0.9, cz = -0.52; L.push([sx * (0.045 + 0.045 * smooth(0, 0.25, t) + 0.11 * t * t + 0.02 * t), cy + Math.sin(a) * r, cz - Math.cos(a) * r, th + ridge, mix(mix(HORNC, 0x5d4d38, far ? 0.2 : 0.6 - ridge * 130), 0x3a3029, t * t * 0.7)]); }
      horn(B, L, far ? 5 : 10, H);
    }
  }
  // -- the legs, dark, flecked pale
  B.as(0, 0.1);
  legs(B, m, { seg: far ? 5 : 9, t: lamb ? 0.0235 : ram ? 0.029 : 0.026, hoof: HOOF, c: (y) => (lamb && y > 0.6 ? shade(FLEECE, 0.8) : (c, s) => mix(face, MEAL, hash2(Math.round(c * 2 + y * 17), Math.round(s * 2), 9) > 0.8 ? 0.45 : 0.05)) });
  return { bones, geo: B.done() };
}

/* ---- the cattle: a hill cow, low and broad under a long red coat, a fringe over her eyes, and a sweep of horn. Her
   calf is a third of her height off the ground on its legs, in a close, fluffy coat, with no horns yet */
const RED = 0x7d5136, REDD = 0x38241a, MUZ = 0x8d6b5a, CHORN = 0xcdbb93;
export const CATTLE = { back: 0.98, hz: 0.58, mid: 0.05, neck: [1.0, -0.62], head: [1.16, -1.02], jaw: [1.02, -1.12], tail: [1.16, 0.86], tail2: [0.8, 0.95], ear: [0.115, 1.17, -1.02], fx: 0.17, sh: 0.8, fz: -0.5, knee: 0.42, foot: 0.09, hx: 0.18, hip: 0.86, hock: 0.47, hockz: 0.74 };
export function buildCattle(kind, far) {
  const calf = kind === 'calf', m = CATTLE, bones = quadBones(m), B = new Stock(bones), R = rng('cattle:' + kind), H = ['head', 1], CH = ['chest', 1], HP = ['hips', 1], half = ['hips', 0.5, 'chest', 0.5];
  const fat = calf ? 0.8 : 1, low = calf ? 0.72 : 1, neckK = calf ? 0.82 : 1, headK = calf ? 1.12 : 1, w0 = calf ? 0.07 : 0.062, l0 = calf ? 0.13 : 0.36, amp = calf ? 0.03 : 0.03;
  const lump = (a, z, s) => {
    const L = l0 * (1 - 0.4 * smooth(0.5, 1, s)), wob = Math.sin(a * 5 + z * 3) * 0.025 + Math.sin(a * 13 + z * 21) * 0.008, [f, gap, down] = cell((z + wob) / w0, a >= 0 ? a / L : a / L + 40, 31), k = smooth(0.02, 0.3, gap), round = Math.sqrt(Math.max(0, 1 - f * f)), tip = a >= 0 ? down : -down;
    const h = far ? 0.5 + 0.3 * round : 0.65 * k * (0.5 + 0.5 * round) + 0.45 * tip, hue = mix(RED, 0xc08a58, 0.5 * hash2(Math.floor(z * 6), Math.floor(a * 3), 4) * round), c = mix(hue, REDD, 0.4 * smooth(-0.2, -1, s));
    return [amp * h, mix(REDD, c, far ? 0.86 : 0.52 + 0.48 * smooth(0, 0.75, k * (0.6 + 0.4 * round) + 0.3 * tip))];
  };
  const rows = [[1.02, 0.91, 0.06, 0.06, 0.09, HP], [1.01, 0.86, 0.2, 0.16, 0.24, HP], [0.985, 0.68, 0.295, 0.21, 0.35, HP], [0.945, 0.28, 0.345, 0.245, 0.4, half], [0.935, -0.12, 0.345, 0.255, 0.41, CH], [0.955, -0.46, 0.29, 0.265, 0.4, CH],
    [0.99, -0.66, 0.215, 0.235, 0.36, ['chest', 0.6, 'neck', 0.4]], [1.055, -0.82, 0.165, 0.18, 0.265, ['neck', 1]], [1.11, -0.93, 0.14, 0.145, 0.19, ['neck', 0.6, 'head', 0.4]], [1.145, -1.0, 0.11, 0.11, 0.12, H], [1.155, -1.03, 0.04, 0.04, 0.04, H]];
  B.as(1, 1);
  hull(B, rows.map((r, i) => { const k = i < 6 ? fat : i === 6 ? (fat + neckK) / 2 : neckK; return [r[0], r[1], r[2] * k, r[3] * (calf ? 0.9 : 1) * (i > 6 ? neckK : 1), r[4] * (i < 7 ? low : neckK), r[5]]; }), { rows: far ? 15 : calf ? 48 : 84, seg: far ? 12 : calf ? 40 : 54, lump });
  const lock = (p, n, d, len, wid, w, k = 1) => { const c = shade(mix(RED, 0xc98d56, R() * 0.6), k); tuft(B, p, norm(n), norm(d), len, wid, mix(c, REDD, 0.55), c, w); };
  // -- the skirt of hair along her belly and breast, longest behind the elbow, and the dewlap's
  if (!calf) {
    const n = far ? 9 : 60;
    for (const sx of [1, -1]) for (let i = 0; i < n; i++) { const z = 0.74 - 1.36 * (i + R() * 0.8) / n, bow = Math.sqrt(Math.max(0, 1 - Math.pow((z - 0.06) / 0.86, 2))); lock([sx * (0.06 + 0.2 * bow), 0.64 - 0.05 * bow + R() * 0.11, z], [sx, -0.3, 0], [sx * 0.06, -1, 0.12 + R() * 0.15], 0.1 + R() * R() * 0.27, far ? 0.1 : 0.02 + R() * 0.014, z > 0.28 ? HP : z > -0.12 ? half : CH, 0.85 + R() * 0.2); }
    for (let i = 0; i < (far ? 5 : 22); i++) { const t = R(), sx = R() - 0.5; lock([sx * 0.16, 0.74 + t * 0.14, -0.62 - t * 0.22], [sx, -0.4, -0.7], [sx * 0.2, -1, 0.1], 0.15 + R() * 0.1, far ? 0.09 : 0.036, ['chest', 1 - t * 0.8, 'neck', 0.2 + t * 0.8], 0.9); }
  }
  // -- the tail, a rope with a brush at its end
  { const k = calf ? 0.7 : 1, c = shade(RED, 0.8), T = (y, z, r, w) => [0, y, z, r * k, r * k, c, w]; limb(B, [T(1.17, 0.84, 0.05, ['hips', 0.6, 'tail', 0.4]), T(1.08, 0.935, 0.036, ['tail', 1]), T(0.8, 0.955, 0.026, ['tail', 0.5, 'tail2', 0.5]), T(0.58, 0.95, 0.028, ['tail2', 1]), T(0.46, 0.95, 0.05, ['tail2', 1]), T(0.3, 0.945, 0.012, ['tail2', 1])], far ? 5 : 8);
    if (!far) for (let i = 0; i < 9; i++) { const a = R() * TAU; lock([Math.cos(a) * 0.03 * k, 0.52, 0.95 + Math.sin(a) * 0.03 * k], [Math.cos(a), 0, Math.sin(a)], [Math.cos(a) * 0.12, -1, Math.sin(a) * 0.12], (0.2 + R() * 0.1) * k, 0.026, ['tail2', 1], 0.75); } }
  // -- the head: broad at the brow, short, with a wide wet muzzle
  B.as(1, 0.5);
  const hb = [1.15, -1.0], ax = norm([-0.7, -0.72, 0]), up = [-ax[1], ax[0]], at = (d, h = 0) => [hb[0] + (ax[0] * d + up[0] * h) * headK, hb[1] + (ax[1] * d + up[1] * h) * headK * (calf ? 0.86 : 1)], V = [0, up[0], up[1]];
  const ring = (d, h, rw, rh, c) => { const p = at(d, h); return [0, p[0], p[1], rw * headK, rh * headK, c || ((q, s) => mix(RED, REDD, 0.25 + 0.35 * sat(-s))), H]; };
  limb(B, [ring(-0.09, -0.02, 0.09, 0.1), ring(-0.02, 0, 0.125, 0.125), ring(0.08, 0.004, 0.126, 0.125), ring(0.17, 0, 0.104, 0.11), ring(0.26, -0.004, 0.086, 0.092), ring(0.32, -0.006, 0.084, 0.08)], far ? 8 : 16, V);
  B.as(0, 0.1);
  limb(B, [ring(0.31, -0.006, 0.085, 0.081, MUZ), ring(0.355, -0.008, 0.09, 0.074, MUZ), ring(0.395, -0.014, 0.08, 0.06, MUZ), ring(0.415, -0.02, 0.05, 0.036, MUZ)], far ? 8 : 16, V);
  { const j = (d, h, rw, rh, c) => { const p = at(d, h); return [0, p[0], p[1], rw * headK, rh * headK, c, ['jaw', 1]]; }; limb(B, [j(0.1, -0.09, 0.06, 0.04, shade(RED, 0.7)), j(0.26, -0.072, 0.052, 0.032, shade(RED, 0.75)), j(0.385, -0.062, 0.046, 0.022, 0xa98672)], far ? 5 : 9, V); }
  for (const sx of [1, -1]) {
    const e = at(0.1, 0.035), n = at(0.395, 0.012);
    B.ellipsoid([0.112 * sx * headK, e[0], e[1]], [0.02 * headK, 0.022 * headK, 0.024 * headK], 0x0b0706, H, far ? { ws: 5, hs: 3 } : { ws: 9, hs: 7 });
    if (!far) B.ellipsoid([0.043 * sx * headK, n[0], n[1]], [0.015, 0.014, 0.014], 0x1a0f0c, H, { ws: 7, hs: 5 });
  }
  B.as(1, 0.6); ears(B, m, calf ? 0.19 : 0.2, calf ? 0.062 : 0.058, shade(RED, 0.85), 0xb98a74, far ? 5 : 8, 0.3);
  B.as(1, 1);
  if (!far) for (const sx of [1, -1]) for (let i = 0; i < 7; i++) { const t = 0.2 + 0.75 * i / 7, L = calf ? 0.19 : 0.2, q = [m.ear[0] * sx + sx * L * t * 0.93, m.ear[1] - 0.27 * L * t, m.ear[2] + 0.2 * L * t]; lock(q, [0, -0.3, -1], [sx * 0.35, -1, 0], 0.07 + R() * 0.05, 0.018, [sx > 0 ? 'earL' : 'earR', 1]); }
  // -- the fringe: from between the horns down over her eyes
  { const n = far ? 7 : calf ? 20 : 40; for (let i = 0; i < n; i++) { const a = (R() - 0.5) * 2, row = R(), p = at(-0.06 + row * 0.1, 0.118 - Math.abs(a) * 0.035), long = calf ? 0.1 + R() * 0.05 : 0.2 + R() * 0.13; lock([a * 0.095 * headK, p[0], p[1]], [a * 0.5, up[0], up[1]], [a * 0.42, ax[0] + 0.02, ax[1]], long, far ? 0.075 : calf ? 0.026 : 0.03, H, 0.95 + R() * 0.2); } }
  // -- her horns: out from the poll, forward, and up at the tips
  if (!calf) {
    B.as(0, 0); const P = [[0.07, 1.215, -0.985], [0.2, 1.235, -0.995], [0.33, 1.235, -1.05], [0.44, 1.27, -1.12], [0.515, 1.36, -1.165], [0.55, 1.485, -1.17], [0.555, 1.58, -1.14]], n = far ? 7 : 20;
    const cr = (t, k) => { const K = P.length - 1, f = Math.min(K - 1e-6, t * K), i = Math.floor(f), u = f - i, g = (j) => P[Math.max(0, Math.min(K, j))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
    for (const sx of [1, -1]) { const L = []; for (let i = 0; i <= n; i++) { const t = i / n; L.push([cr(t, 0) * sx, cr(t, 1), cr(t, 2), 0.043 * Math.pow(1 - t, 0.55) + 0.004, mix(mix(0xa38f6c, CHORN, smooth(0, 0.25, t)), 0x2c241f, smooth(0.72, 0.98, t))]); } horn(B, L, far ? 5 : 10, H); }
  }
  B.as(1, 0.8);
  const nleg = B.mark.length; legs(B, m, { seg: far ? 6 : 10, t: calf ? 0.042 : 0.05, hoof: 0x2a211c, c: (y) => mix(shade(RED, 0.95), REDD, 0.35 + 0.3 * (1 - y)) }); void nleg;
  if (!far && !calf) for (const [x, z, w] of [[m.fx, m.fz, 'g'], [m.hx, m.hockz - 0.03, 'k']]) for (const sx of [1, -1]) for (let i = 0; i < 10; i++) { const a = R() * TAU, y = 0.2 + R() * 0.2; lock([x * sx + Math.cos(a) * 0.04, y, z + Math.sin(a) * 0.045], [Math.cos(a), 0, Math.sin(a)], [Math.cos(a) * 0.1, -1, Math.sin(a) * 0.1 + 0.05], 0.09 + R() * 0.05, 0.026, [w + (sx > 0 ? 'L' : 'R'), 1], 0.75); }
  return { bones, geo: B.done() };
}

/* ---- the fowl. A hen is a boat on two yellow legs, deep in the breast; the cock stands taller, with a hackle that
   falls over his back, a comb like a saw and a tail of long curved plumes. A feather is told from the next by its edge */
export const FOWL = { sh: [0.15, 0.03] };
export function buildFowl(kind, far) {
  const cock = kind === 'cock', bones = [['hips', null, 0, 0.22, 0.02], ['neck', 'hips', 0, 0.265, -0.095], ['head', 'neck', 0, cock ? 0.425 : 0.375, -0.15], ['tail', 'hips', 0, 0.275, 0.125], ['wingL', 'hips', 0.08, 0.285, -0.055], ['wingR', 'hips', -0.08, 0.285, -0.055],
    ['fL', 'hips', 0.042, 0.165, 0.02], ['gL', 'fL', 0.042, 0.1, 0.035], ['tL', 'gL', 0.042, 0.018, 0.015], ['fR', 'hips', -0.042, 0.165, 0.02], ['gR', 'fR', -0.042, 0.1, 0.035], ['tR', 'gR', -0.042, 0.018, 0.015]];
  const B = new Stock(bones), R = rng('fowl:' + kind), HP = ['hips', 1], NK = ['neck', 1], H = ['head', 1];
  const pale = cock ? 0x1c2a22 : 0xd9b98a, dark = cock ? 0x0b0f0d : 0x6f4f2e, hackle = 0xc8802a, red = 0xb01c16, leg = 0xc79a35, hy = cock ? 0.05 : 0;
  const w0 = 0.03, l0 = 0.034;
  const lump = (a, z, s, c, wz, wy) => {
    const [f, gap, down] = cell(a / w0, z / l0, 51), edge = smooth(0.3, 0.02, gap), k = far ? 0.6 : 1 - edge, tipd = -down;   /* laid from the head back, so each one's edge is toward the tail */
    const hk = cock ? smooth(0.265, 0.32, wy) * smooth(0.05, -0.05, wz) : 0, base = mix(pale, hackle, hk), v = hash2(Math.floor(a / w0), Math.floor(z / l0), 3);
    return [far ? 0 : 0.0045 * (k * 0.7 + 0.5 * tipd), mix(mix(dark, hk ? 0x7a3c10 : dark, hk), shade(base, 0.86 + 0.28 * v), far ? 0.8 : 0.3 + 0.7 * smooth(0, 0.8, k + tipd * 0.4))];
  };
  const n1 = (y) => y + hy * smooth(0.28, 0.4, y);
  B.as(cock ? 0 : 1, 0.45);
  hull(B, [[0.295, 0.165, 0.012, 0.014, 0.016, HP], [0.278, 0.135, 0.045, 0.035, 0.05, HP], [0.255, 0.08, 0.078, 0.055, 0.085, HP], [0.24, 0.01, 0.09, 0.066, 0.1, HP], [0.243, -0.055, 0.085, 0.07, 0.1, HP], [0.265, -0.105, 0.066, 0.06, 0.078, ['hips', 0.6, 'neck', 0.4]],
    [n1(0.3), -0.128, 0.046, 0.044, 0.05, NK], [n1(0.335), -0.14, 0.034, 0.034, 0.034, ['neck', 0.8, 'head', 0.2]], [n1(0.365), -0.146, 0.027, 0.027, 0.026, ['neck', 0.3, 'head', 0.7]], [n1(0.392), -0.152, 0.022, 0.02, 0.02, H], [n1(0.402), -0.155, 0.008, 0.008, 0.008, H]].map((r, i) => (cock && i > 5 && i < 9 ? [r[0], r[1], r[2] * 1.22, r[3] * 1.3, r[4] * 1.15, r[5]] : r)), { rows: far ? 12 : 36, seg: far ? 9 : 26, lump });
  // -- the wings, folded along the flank: a leaf of feathers, bars of them, the long ones behind
  const blade = (p0, d, side, len, wid, c, w, curl = 0, lift = 0.0025) => { const L = [], n = far ? 2 : 4; for (let i = 0; i <= n; i++) { const t = i / n, q = [p0[0] + d[0] * len * t, p0[1] + d[1] * len * t - curl * t * t * len, p0[2] + d[2] * len * t], r = wid * (i === 0 ? 0.45 : i === n ? 0.35 : 1); L.push([q[0], q[1], q[2], r, lift, (cc, ss) => (Math.abs(cc) > 0.8 ? mix(c, dark, 0.5) : c), w]); } const v = norm([side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]]); limb(B, L, far ? 4 : 6, v, side); };
  for (const sx of [1, -1]) {
    const W = [sx > 0 ? 'wingL' : 'wingR', 1], wc = cock ? 0x6b2413 : shade(pale, 0.92);
    B.ellipsoid([0.083 * sx, 0.258, 0.0], [0.017, 0.045, 0.085], (x, y, z) => { const [, g] = cell(y / 0.024, z / 0.03, 77); return mix(dark, wc, far ? 0.8 : 0.3 + 0.7 * smooth(0.02, 0.3, g)); }, W, far ? { ws: 7, hs: 5 } : { ws: 18, hs: 14 });
    for (let i = 0; i < (far ? 3 : 7); i++) { const t = i / (far ? 2 : 6); blade([(0.092 - 0.012 * t) * sx, 0.275 - 0.052 * t, 0.02 - 0.01 * t], norm([-0.16 * sx, -0.02 - 0.05 * t, 1]), norm([0.18 * sx, 1, 0.03]), 0.125 - 0.02 * t, far ? 0.02 : 0.0115, cock ? mix(0x16261f, 0x8a3a18, t < 0.3 ? 0.7 : 0) : shade(pale, 0.82 + 0.1 * (i % 2)), W, 0.03); }
  }
  // -- the tail: a hen's is a short raised fan; a cock's falls in sickles, black with a green light on it
  const T = ['tail', 1];
  if (!cock) for (let i = 0; i < (far ? 4 : 9); i++) { const n = far ? 3 : 8, a = (i / n - 0.5) * 2; blade([a * 0.02, 0.285, 0.115], norm([a * 0.42, 0.72 - Math.abs(a) * 0.3, 0.75]), norm([1, -a * 0.8, 0]), 0.115 - 0.02 * Math.abs(a), far ? 0.026 : 0.015, shade(pale, i % 2 ? 0.72 : 0.84), T, 0.1); }
  else for (let i = 0; i < (far ? 6 : 15); i++) {
    const n = far ? 5 : 14, a = (i / n - 0.5) * 2, long = 0.3 - 0.11 * Math.abs(a) + (i % 3) * 0.02, L = [], K = far ? 5 : 9;
    for (let j = 0; j <= K; j++) { const t = j / K, ph = 1.15 - 2.5 * t * (0.75 + 0.25 * (i % 2)), arc = long * 0.62; L.push([a * (0.02 + 0.075 * t), 0.285 + arc * (Math.sin(1.15) * t * 1.35 - 1.15 * t * t * (0.75 + 0.2 * (i % 3))), 0.12 + arc * (t * 1.05 + 0.25 * t * t), far ? 0.016 : 0.0115 * (1 - 0.75 * t * t) + 0.0015, 0.0022, mix(0x16332a, 0x0a120f, (i % 3) / 3 + (ph > 9 ? 1 : 0)), T]); }
    limb(B, L, far ? 4 : 5, norm([0, 0.7, -0.7]), [1, 0, 0]);
  }
  // -- the head: a small round one, the beak, the eye in its red cheek, the comb and the wattles
  const y0 = n1(0.395), z0 = -0.16; B.as(cock ? 0 : 1, 0.2);
  B.ellipsoid([0, y0, z0], [0.0215, 0.023, 0.027], cock ? hackle : pale, H, far ? { ws: 6, hs: 4 } : { ws: 12, hs: 9 });
  B.as(0, 0);
  limb(B, [[0, y0 - 0.002, z0 - 0.02, 0.011, 0.011, 0xb08a3c, H], [0, y0 - 0.005, z0 - 0.036, 0.007, 0.0075, 0xc49a45, H], [0, y0 - 0.011, z0 - 0.05, 0.0012, 0.002, 0x8f6d2c, H]], far ? 4 : 7, [0, 1, 0]);
  const cb = cock ? 1 : 0.5, teeth = far ? 3 : 5;
  limb(B, [[0, y0 + 0.014, z0 + 0.022, 0.003, 0.004, red, H], [0, y0 + 0.02, z0 + 0.012, 0.0042, 0.013 * cb + 0.004, red, H], [0, y0 + 0.02, z0 - 0.012, 0.0042, 0.011 * cb + 0.004, red, H], [0, y0 + 0.012, z0 - 0.028, 0.003, 0.004, red, H]], far ? 4 : 6, [0, 1, 0]);
  for (let i = 0; i < teeth; i++) { const t = i / (teeth - 1), z = z0 + 0.024 - 0.05 * t, h = (0.022 + 0.022 * Math.sin((0.15 + t * 0.75) * Math.PI)) * cb; limb(B, [[0, y0 + 0.014, z, 0.004, 0.0085, red, H], [0, y0 + 0.014 + h * 0.7, z + 0.003, 0.003, 0.0055, red, H], [0, y0 + 0.014 + h * 1.15, z + 0.006, 0.001, 0.0015, red, H]], 4); }
  for (const sx of [1, -1]) {
    B.ellipsoid([0.0165 * sx, y0 - 0.001, z0 - 0.007], [0.007, 0.012, 0.012], red, H, { ws: 6, hs: 4 });
    if (!far) { B.ellipsoid([0.021 * sx, y0 + 0.004, z0 - 0.008], [0.004, 0.0052, 0.0052], 0xd8821c, H, { ws: 7, hs: 5 }); B.ellipsoid([0.0238 * sx, y0 + 0.004, z0 - 0.008], [0.0018, 0.0026, 0.0026], 0x050303, H, { ws: 5, hs: 3 }); }
    B.ellipsoid([0.008 * sx, y0 - 0.026 - 0.012 * cb, z0 - 0.02], [0.004, 0.017 * cb + 0.003, 0.009 * cb + 0.002], red, H, { ws: 6, hs: 5 });
    // -- the legs: a feathered thigh, a scaled shank, three toes before and one behind
    const f = sx > 0 ? 'fL' : 'fR', g = sx > 0 ? 'gL' : 'gR', t = sx > 0 ? 'tL' : 'tR', x = 0.042 * sx, s = far ? 4 : 7;
    B.as(cock ? 0 : 1, 0.45); limb(B, [[x, 0.2, 0.015, 0.032, 0.045, shade(pale, 0.85), ['hips', 0.6, f, 0.4]], [x, 0.155, 0.02, 0.026, 0.034, shade(pale, 0.8), [f, 1]], [x, 0.112, 0.032, 0.013, 0.015, shade(pale, 0.7), [f, 0.8, g, 0.2]], [x, 0.098, 0.035, 0.007, 0.008, leg, [f, 0.4, g, 0.6]]], s);
    B.as(0, 0); limb(B, [[x, 0.105, 0.034, 0.0066, 0.0072, leg, [f, 0.5, g, 0.5]], [x, 0.06, 0.025, 0.0052, 0.0056, leg, [g, 1]], [x, 0.018, 0.016, 0.0062, 0.0068, shade(leg, 0.9), [g, 0.5, t, 0.5]], [x, 0.004, 0.014, 0.006, 0.007, shade(leg, 0.8), [t, 1]]], s);
    if (cock && !far) limb(B, [[x - 0.004 * sx, 0.05, 0.03, 0.003, 0.003, leg, [g, 1]], [x - 0.006 * sx, 0.056, 0.05, 0.001, 0.001, 0x8a7a5a, [g, 1]]], 4, [0, 1, 0]);
    for (const [a, L] of [[-0.5, 0.045], [0, 0.056], [0.5, 0.045], [Math.PI, 0.024]]) limb(B, [[x, 0.008, 0.014, 0.0045, 0.0045, leg, [t, 1]], [x + Math.sin(a) * L * 0.6, 0.0065, 0.014 - Math.cos(a) * L * 0.6, 0.0042, 0.0042, leg, [t, 1]], [x + Math.sin(a) * L, 0.003, 0.014 - Math.cos(a) * L, 0.0018, 0.002, 0x7d6228, [t, 1]]], 4, [0, 1, 0], [1, 0, 0]);
  }
  void lay; void R;
  return { bones, geo: B.done() };
}

/* What each kind is: how it is built, how big against the shape it is built to, how it goes (metres a second at a step,
   a trot and flat out), and how wide a body stands. A lamb and a calf are the grown shape made small on longer legs */
export const STOCK = {
  ewe: { make: buildSheep, size: 1, walk: 0.55, trot: 2.4, run: 5.2, radius: 0.36, tall: 0.8 },
  ram: { make: buildSheep, size: 1.13, walk: 0.55, trot: 2.4, run: 5.2, radius: 0.42, tall: 0.95 },
  lamb: { make: buildSheep, size: 0.56, walk: 0.6, trot: 2.4, run: 5.4, sink: 0.1, radius: 0.2, tall: 0.5 },
  cow: { make: buildCattle, size: 1.04, walk: 0.6, trot: 2.2, run: 4.6, radius: 0.7, tall: 1.35 },
  calf: { make: buildCattle, size: 0.6, walk: 0.65, trot: 2.4, run: 5, sink: 0.1, radius: 0.4, tall: 0.85 },
  hen: { make: buildFowl, size: 1, walk: 0.32, trot: 1.3, run: 3, radius: 0.12, tall: 0.42 },
  cock: { make: buildFowl, size: 1.12, walk: 0.34, trot: 1.3, run: 3, radius: 0.14, tall: 0.55 },
};
export const KIND_IDS = Object.keys(STOCK);
export const buildStock = (kind, far = false) => STOCK[kind].make(kind, far);
