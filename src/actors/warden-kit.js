/* global THREE */
// What the Warden is built with (Session 3832): plates with a thickness and a rolled lip, cut stone with its corners taken off and
// its faces sunk for the script, cloth, mail, and the light that is inside him. One mesh and one material a body, on rig.js's
// nineteen bones where they always stood, so his fight is not touched by any of it.
// Each corner carries how far it is from the edge of its plate (`aE`), which piece of him it is (for when he comes apart: warden-fall.js), what it is made of and where the script is on it (`aS`: what, metres along, metres across, and when in the
// lighting of the script it is reached, 0 the floor and 1 the maul's face), and which way its piece goes when he opens (`aOff`).
import { lambert, RIM } from '../render/shared.js';
import { makeSkeleton, HUMAN_BONES } from './rig.js';
import { GLOW } from '../world/glow.js';

export const K = { iron: 0, stone: 1, cut: 2, cloth: 3, plain: 5, mail: 6, etched: 7, band: 8 /* iron with a band of script sunk down the middle of it */, breast: 9 /* iron with the gate's three arches sunk in it */, within: 10 /* the inside of a plate: near black */ };
export const LAID = 0.2, HINGE = [1.735, 0.05];   /* what is of a kind a fifth over its own (the rings over his head) lies back about HINGE (y, z) by `lay`, in radians */
export const AX = 0.244;   /* where his shoulder joints stood on the first body, and so where they stand: the hands are solved from them */
export const lerp = (a, b, t) => a + (b - a) * t, sat = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, gs = (x, s) => Math.exp(-(x * x) / (s * s));
export const hsh = (i, j = 0, s = 0) => { let v = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041); v = Math.imul(v ^ (v >>> 13), 1274126177); v ^= v >>> 16; return (v >>> 0) / 4294967296; };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const _c = new THREE.Color();
/* a table of rows [y, …numbers], read between its rows */
export const table = (T, y) => { let k = 0; const up = T[T.length - 1][0] > T[0][0]; while (k < T.length - 2 && (up ? T[k + 1][0] < y : T[k + 1][0] > y)) k++; const a = T[k], b = T[k + 1], t = sat((y - a[0]) / (b[0] - a[0])), e = t; return a.slice(1).map((v, i) => lerp(v, b[i + 1], e)); };
/* the trunk's bones by height, and a hem's */
export const wT = (y) => (y > 1.27 ? ['chest', 1] : y > 1.1 ? ['chest', sm(1.1, 1.27, y) + 0.001, 'spine', 1.001 - sm(1.1, 1.27, y)] : y > 0.98 ? ['spine', sm(0.98, 1.1, y) + 0.001, 'hips', 1.001 - sm(0.98, 1.1, y)] : ['hips', 1]);
export const wHem = (p) => { const [x, y] = p; if (y > 0.96) return wT(y); const s = x >= 0 ? 'R' : 'L', q = x >= 0 ? 'L' : 'R', leg = sm(0.96, 0.6, y) * 0.8, side = 0.5 + 0.5 * sm(0, 0.12, Math.abs(x)); return ['hips', 1.001 - leg, 'thigh' + s, leg * side + 0.001, 'thigh' + q, leg * (1 - side) + 0.001]; };

export class Work {
  constructor(bones = true, rough = false) { this.rough = rough; this.idx = {}; if (bones) HUMAN_BONES.forEach((d, i) => (this.idx[d[0]] = i)); this.bones = bones; this.P = []; this.N = []; this.C = []; this.S = []; this.O = []; this.I = []; this.W = []; this.ind = []; this.E = []; this.Q = []; this.e = 0.2; this.piece = 0; this.off = [0, 0, 0]; this.xf = null; this.ord = null; }
  v(p, n, c, w, k, u, q, o) {
    const i = this.P.length / 3; if (this.xf) { const a = this.xf(p), b = this.xf(add(p, n, 0.001)); n = norm(sub(b, a)); p = a; }
    this.P.push(...p); this.N.push(...n); _c.set(c); this.C.push(_c.r, _c.g, _c.b); this.E.push(this.e); this.Q.push(this.piece); this.O.push(...this.off); this.S.push(k, u, q, o !== undefined ? o : this.ord ? this.ord(p) : sat(p[1] / 2) * 0.72);
    if (this.bones) { const a = [0, 0, 0, 0], b = [0, 0, 0, 0]; let s = 0; for (let j = 0; j < w.length && j < 8; j += 2) { a[j / 2] = this.idx[w[j]]; b[j / 2] = w[j + 1]; s += w[j + 1]; } this.I.push(...a); this.W.push(b[0] / s, b[1] / s, b[2] / s, b[3] / s); }
    return i;
  }
  /* sheet: a surface from fn(u, v), u and v 0 to 1. o: c, w, k (a value or a function of (p, u, v)); t, its thickness; lip, a rolled
     edge that thick; wrap, closed in u; keep(u, v), what is there; out, a point its face turns from; us, vs: where its columns stand; uv(u, v, p) for the script */
  sheet(nu, nv, fn, o = {}) {
    o = { k: K.iron, ...o }; if (this.rough) { nu = Math.max(3, Math.round(nu * 0.6)); nv = Math.max(2, Math.round(nv * 0.55)); o.t = 0; if (o.lip && o.lip.r) o.lip = { ...o.lip, seg: 3 }; }
    const us = o.us || Array.from({ length: nu + 1 }, (_, i) => i / nu), vs = o.vs || Array.from({ length: nv + 1 }, (_, i) => i / nv); nu = us.length - 1; nv = vs.length - 1;
    const G = vs.map((v) => us.map((u) => fn(u, v))), at = (i, j) => G[Math.max(0, Math.min(nv, j))][o.wrap ? (i + nu) % nu : Math.max(0, Math.min(nu, i))];
    const Nn = vs.map((v, j) => us.map((u, i) => { let n = cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))); if (Math.hypot(...n) < 1e-10) n = cross(sub(at(i + 1, j + (j ? -1 : 1)), at(i - 1, j + (j ? -1 : 1))), sub(at(i, j + 1), at(i, j - 1))); return norm(n); }));
    let s = 0; if (o.out) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) s += dot(Nn[j][i], sub(G[j][i], typeof o.out === 'function' ? o.out(G[j][i]) : o.out)); else s = o.flip ? -1 : 1;
    const sg = s < 0 ? -1 : 1, f = (q, ...a) => (typeof q === 'function' ? q(...a) : q), keep = o.keep ? (i, j) => o.keep((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) : () => true;
    /* how far each corner is from where the sheet ends, by its own lengths: what is worn, and what is torn (`aE`) */
    const E = G.map((r) => r.map(() => 0.2)), has = (i, j) => { if (o.wrap) i = (i + nu) % nu; return i >= 0 && i < nu && j >= 0 && j < nv && keep(i, j); }, far = (i, j, i2, j2) => { if (o.wrap) i2 = (i2 + nu) % nu; if (i2 >= 0 && i2 <= nu && j2 >= 0 && j2 <= nv) E[j][i] = Math.min(E[j][i], E[j2][i2] + Math.hypot(...sub(G[j][i], G[j2][i2]))); };
    const shut = (j) => G[j].every((p) => Math.hypot(...sub(p, G[j][0])) < 1e-6);   /* a row drawn to a point is no edge */
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) if (!((j === 0 || j === nv) && shut(j)) && !(has(i, j) && has(i - 1, j) && has(i, j - 1) && has(i - 1, j - 1))) E[j][i] = 0;
    for (let q = 0; q < 2; q++) { for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { far(i, j, i - 1, j); far(i, j, i, j - 1); far(i, j, i - 1, j - 1); } for (let j = nv; j >= 0; j--) for (let i = nu; i >= 0; i--) { far(i, j, i + 1, j); far(i, j, i, j + 1); far(i, j, i + 1, j + 1); } }
    const lay = (d, turn, dark) => { const base = this.P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = G[j][i], n = Nn[j][i].map((x) => x * sg), uv = o.uv ? o.uv(us[i], vs[j], p) : [us[i], vs[j]], q = add(p, n, -d); _c.set(f(o.c, p, us[i], vs[j])); const c = _c.clone().multiplyScalar(dark); this.e = E[j][i]; this.v(q, turn ? n.map((x) => -x) : n, c, f(o.w, p, us[i], vs[j]), turn ? (o.kb ?? (f(o.k, p) === K.cut ? K.stone : f(o.k, p) >= K.etched || (f(o.k, p) === K.iron && this.bones) ? K.within : f(o.k, p))) : f(o.k, p), uv[0], uv[1], o.o); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (keep(i, j)) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1; if ((sg > 0) !== turn) this.ind.push(a, b, c, b, e, c); else this.ind.push(a, c, b, b, c, e); } };
    lay(0, false, 1); this.e = 0.2;
    if (o.t) {
      lay(o.t, true, 0.5); this.e = 0;
      const edge = (i, j, i2, j2) => { const A = G[j][i], B = G[j2][i2], a = add(A, Nn[j][i], -o.t * sg), b = add(B, Nn[j2][i2], -o.t * sg), m = norm(cross(sub(B, A), sub(a, A))), w = f(o.w, A, us[i], vs[j]), w2 = f(o.w, B, us[i2], vs[j2]), c = o.ce || f(o.c, A, us[i], vs[j]), k = f(o.k, A) === K.cut ? K.stone : f(o.k, A) >= K.etched ? K.iron : f(o.k, A), q = [this.v(A, m, c, w, k, 0, 0, o.o), this.v(B, m, c, w2, k, 0, 0, o.o), this.v(b, m, c, w2, k, 0, 0, o.o), this.v(a, m, c, w, k, 0, 0, o.o)]; this.ind.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
      const kp = (i, j) => (o.wrap ? ((i = (i + nu) % nu), j >= 0 && j < nv && keep(i, j)) : i >= 0 && i < nu && j >= 0 && j < nv && keep(i, j));
      for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) if (kp(i, j) !== kp(i, j - 1)) kp(i, j) ? edge(i, j, i + 1, j) : edge(i + 1, j, i, j);
      for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i++) if (kp(i, j) !== kp(i - 1, j)) { if (o.wrap && i === nu) continue; kp(i, j) ? edge(i, j + 1, i, j) : edge(i, j, i, j + 1); }
    }
    this.e = 0.2; if (o.lip) { const r = typeof o.lip === 'number' ? { r: o.lip } : o.lip, L = r.on || (o.wrap ? 'tb' : 'tblr'), go = (pts) => this.rod(pts.map((q) => add(q[0], q[1], -(o.t || 0) * 0.5 * sg)), r.r, { c: r.c ?? o.c, w: o.w, k: K.iron, seg: this.rough ? 3 : 5, o: o.o, closed: r.closed }); const row = (j) => us.map((_, i) => [G[j][i], Nn[j][i]]), cl = (i) => vs.map((_, j) => [G[j][i], Nn[j][i]]);
      if (L.includes('t')) go(row(0)); if (L.includes('b')) go(row(nv)); if (L.includes('l')) go(cl(0)); if (L.includes('r')) go(cl(nu)); }
    return this;
  }
  /* rod: a round thing through points; r a number or one a point */
  rod(pts, r, o = {}) {
    const n = pts.length, seg = this.rough ? Math.min(4, o.seg || 6) : o.seg || 6, base = this.P.length / 3, f = (q, ...a) => (typeof q === 'function' ? q(...a) : q); let ref = o.ref || null, len = 0;
    for (let i = 0; i < n; i++) {
      const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); if (!ref) ref = Math.abs(t[1]) < 0.85 ? [0, 1, 0] : [0, 0, 1]; const u = norm(cross(t, ref)), w = norm(cross(u, t)); if (!o.ref) ref = w; if (i) len += Math.hypot(...sub(pts[i], pts[i - 1]));
      const R = typeof r === 'number' ? r : typeof r === 'function' ? r(i / (n - 1)) : r[i];
      for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a) * (o.flat || 1), d = add([u[0] * cs, u[1] * cs, u[2] * cs], w, sn); this.v(add(pts[i], d, R), norm(d), f(o.c, pts[i], i / (n - 1), 0), f(o.w, pts[i], i / (n - 1), 0), o.k ?? K.iron, len, (k / seg) * R * 6.28, o.o); }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + 1, c = a + seg + 1, e = c + 1; this.ind.push(a, b, c, b, e, c); }
    for (const [i, s] of [[0, -1], [n - 1, 1]]) { const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])).map((x) => x * s), m = this.v(pts[i], t, f(o.c, pts[i], 0, 0), f(o.w, pts[i], 0, 0), o.k ?? K.iron, 0, 0, o.o), q = base + i * (seg + 1); const R = []; for (let k = 0; k <= seg; k++) { const z = (q + k) * 3; R.push(this.v0(q + k, t)); } for (let k = 0; k < seg; k++) s > 0 ? this.ind.push(m, R[k + 1], R[k]) : this.ind.push(m, R[k], R[k + 1]); }
    return this;
  }
  /* a corner again, with another normal */
  v0(i, n) { const j = this.P.length / 3, cp = (A, k) => { for (let q = 0; q < k; q++) A.push(A[i * k + q]); }; cp(this.P, 3); this.N.push(...n); cp(this.C, 3); cp(this.S, 4); cp(this.O, 3); cp(this.E, 1); cp(this.Q, 1); if (this.bones) { cp(this.I, 4); cp(this.W, 4); } return j; }
  flat(a, b, c, d, n, col, w, k, uv, o) { const f = (q, p) => (typeof q === 'function' ? q(p) : q); let m = cross(sub(b, a), sub(c, a)); if (Math.hypot(...m) < 1e-10) m = cross(sub(c, a), sub(d, a)); m = norm(m); const t = dot(m, n) < 0; if (t) m = m.map((x) => -x); const q = [a, b, c, d].map((p, i) => this.v(p, m, col, f(w, p), k, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, o)); t ? this.ind.push(q[0], q[2], q[1], q[0], q[3], q[2]) : this.ind.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  /* block: cut stone. fn(a, b, t): a point of it, a and b across (−1 to 1: b = −1 is its face) and t along (0 to 1). h: [half wide, half deep, long] in
     metres, for the bevels and the script; n: how many lengths; ch: the bevel; jag: how broken its ends are; cut: 'f', 'b' or both, faces sunk for the script */
  block(fn, h, o = {}) {
    const ch = o.ch ?? 0.012, a = 1 - ch / h[0], b = 1 - ch / h[1], n = o.n || 1, e = Math.min(0.4, ch / h[2]), sk = Math.min(0.3, (o.sunk ?? 0.007) / h[1]), m = o.m ?? 0.78, cutF = (o.cut || '').includes('f'), cutB = (o.cut || '').includes('b'), sd = o.seed || 0, KS = o.k ?? K.stone;
    /* the section round from the face: [a, b, what the stretch up to it is] */
    const S = [[-a, -1, KS]]; if (cutF) S.push([-a * m, -1, KS], [-a * m, -1 + sk, KS], [a * m, -1 + sk, o.kc ?? K.cut], [a * m, -1, KS]); S.push([a, -1, KS], [1, -b, KS], [1, b, KS], [a, 1, KS]); if (cutB) S.push([a * m, 1, KS], [a * m, 1 - sk, KS], [-a * m, 1 - sk, o.kc ?? K.cut], [-a * m, 1, KS]); S.push([-a, 1, KS], [-1, b, KS], [-1, -b, KS], [-a, -1, KS]);
    const T = [0, e]; for (let i = 1; i < n; i++) T.push(e + (1 - 2 * e) * i / n); T.push(1 - e, 1); const last = T.length - 1;
    const pt = (s, j) => { const end = j === 0 || j === last, k = end ? 1 : 0; let x = s[0], y = s[1], t = T[j]; if (k) { x *= a; y *= b; } const id = (Math.round(s[0] * 50) + 60) * 131 + Math.round(s[1] * 50) + 60; if (o.jag && (j < 2 || j > last - 1 - 0)) { const r = (hsh(Math.round(s[0] * 2.2) + 9, Math.round(s[1] * 2.2) + 9, sd + (j < 2 ? 0 : 77)) - 0.35) * o.jag / h[2]; t += j < 2 ? r : -r; } if (o.chip) { x *= 1 - o.chip * hsh(id, j, sd); y *= 1 - o.chip * hsh(id, j, sd + 5); } return fn(x, y, t); };
    const c = o.c, col = (i, j) => (o.vary === 0 ? c : _c.set(c).multiplyScalar(0.92 + 0.16 * hsh(i > 4 ? 1 : 0, 0, sd)).getHex()), mid = fn(0, 0, 0.5), R = []; for (let j = 0; j <= last; j++) R.push(S.map((s) => pt(s, j)));
    for (let j = 0; j < last; j++) for (let i = 1; i < S.length; i++) { const A = R[j][i - 1], B = R[j][i], C = R[j + 1][i], D = R[j + 1][i - 1], cc = add(add(add(A, B), C), D).map((x) => x / 4), ax = fn(0, 0, (T[j] + T[j + 1]) / 2), k = S[i][2], y0 = S[i - 1][0] * h[0], y1 = S[i][0] * h[0]; if (Math.hypot(...sub(A, C)) < 1e-6) continue;
      const isStep = (cutF || cutB) && S[i][0] === S[i - 1][0] && Math.abs(S[i][0]) < a; let nn = sub(cc, ax); if (isStep) { const s2 = Math.sign(S[i][0]); nn = sub(fn(0, S[i][1], (T[j] + T[j + 1]) / 2), fn(s2, S[i][1], (T[j] + T[j + 1]) / 2)); } else if (k === (o.kc ?? K.cut) && cutF | cutB) nn = sub(fn(0, Math.sign(S[i][1]), 0.5 * (T[j] + T[j + 1])), ax);
      this.flat(A, B, C, D, nn, col(i, j), o.w, k, [[T[j] * h[2], y0], [T[j] * h[2], y1], [T[j + 1] * h[2], y1], [T[j + 1] * h[2], y0]], o.o); }
    for (const j of [0, last]) { const cc = R[j].reduce((p, q) => add(p, q), [0, 0, 0]).map((x) => x / R[j].length), nn = sub(fn(0, 0, j ? 1 : 0), fn(0, 0, j ? 0.8 : 0.2)); for (let i = 1; i < S.length; i++) this.flat(cc, R[j][i - 1], R[j][i], R[j][i], nn, col(0, 0), o.w, o.ke ?? KS, null, o.o); }
    return this;
  }
  /* a plain block: its middle, its half sizes, turned by Euler angles; `tap`: how much narrower at its top */
  brick(c, h, o = {}) { const E = new THREE.Euler(...(o.rot || [0, 0, 0])), M = new THREE.Matrix4().makeRotationFromEuler(E), v = new THREE.Vector3(), tx = o.tap ?? 1, tz = o.tapz ?? tx; return this.block((a, b, t) => { const y = (t * 2 - 1) * h[1]; v.set(a * h[0] * lerp(1, tx, t) + (o.lean ? o.lean[0] * t : 0), y, b * h[2] * lerp(1, tz, t) + (o.lean ? o.lean[1] * t : 0)).applyMatrix4(M); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; }, [h[0], h[2], h[1] * 2], o); }
  /* a length of a ring standing across him: centre, from r0 to r1, between two angles (degrees, 90 is up), half as deep as `d` */
  arc(c, r0, r1, a0, a1, d, o = {}) { const D = Math.PI / 180, rm = (r0 + r1) / 2, L = Math.abs(a1 - a0) * D * rm; return this.block((a, b, t) => { const th = lerp(a0, a1, t) * D, r = rm + a * (r1 - r0) / 2; return [c[0] + Math.cos(th) * r, c[1] + Math.sin(th) * r, c[2] + b * d + (o.dish || 0) * (r - r0)]; }, [(r1 - r0) / 2, d, L], { n: Math.max(2, Math.round(L / 0.05)), ...o }); }
  ball(c, r, o = {}) { return this.sheet(o.nu || 8, o.nv || 5, (u, v) => { const a = u * Math.PI * 2, q = v * Math.PI * (o.half ? 0.5 : 1), s = Math.sin(q); return [c[0] + r[0] * s * Math.cos(a), c[1] + r[1] * Math.cos(q), c[2] + r[2] * s * Math.sin(a)]; }, { wrap: true, out: c, ...o }); }
  geometry() { const g = new THREE.BufferGeometry(), put = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); put('position', this.P, 3); put('normal', this.N, 3); put('color', this.C, 3); put('aS', this.S, 4); put('aOff', this.O, 3); put('aE', this.E, 1); put('aPc', this.Q, 1); g.userData.piece = Uint8Array.from(this.Q); if (this.bones) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.I, 4)); put('skinWeight', this.W, 4); } g.setIndex(this.ind); return g; }
}

const NOISE = /* glsl */`
float n3_(vec3 p, float k){ vec3 w = abs(vRn); w /= w.x + w.y + w.z + 1e-4; return texture2D(noiseTex, p.zy * k).r * w.x + texture2D(noiseTex, p.xz * k + 0.31).r * w.y + texture2D(noiseTex, p.xy * k + 0.67).r * w.z; }
float cut_(vec2 p, float e){
  vec2 c = floor(p), f = fract(p); float r = texture2D(noiseTex, c * 0.137 + 0.03).r, r2 = texture2D(noiseTex, c * 0.071 + 0.5).g, r3 = texture2D(noiseTex, c.yx * 0.093 + 0.21).b;
  float box = smoothstep(0.08 - e, 0.08 + e, f.x) * smoothstep(0.92 + e, 0.92 - e, f.x) * smoothstep(0.1 - e, 0.1 + e, f.y) * smoothstep(0.9 + e, 0.9 - e, f.y);
  float stem = smoothstep(0.08 + e, 0.08 - e, abs(f.y - 0.5)) * step(0.3, r2), x1 = 0.24 + 0.2 * r, x2 = 0.6 + 0.2 * r3, h1 = 0.1 + 0.3 * r3;
  float bar = smoothstep(0.085 + e, 0.085 - e, abs(f.x - x1)) + step(0.32, r) * smoothstep(0.085 + e, 0.085 - e, abs(f.x - x2)) * step(abs(f.y - 0.5), 0.15 + h1);
  return min(max(stem, bar), 1.0) * box * step(0.16, r3); }`;
/* the one material: uWake, 0 to 1, how far the script has lit from the floor to the maul's face; uLife, what is in him at all (1, and 0 dead) */
export function wardenMaterial(share) {
  const u = share || { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) }, wake: { value: 0 }, gut: { value: 0 }, life: { value: 1 }, open: { value: 0 }, lay: { value: 0 }, shift: { value: new THREE.Vector3() }, blow: { value: new THREE.Vector4(0, 0, 0, 0) }, light: { value: new THREE.Color(...GLOW.wind) },
    gone: { value: Array.from({ length: 31 }, () => new THREE.Vector4()) }, mid: { value: Array.from({ length: 31 }, () => new THREE.Vector3()) }, away: { value: 0 } };   /* each piece's way from where it belongs, and its turn (warden-gust.js; Session 3921) */
  const m = lambert({ vertexColors: true }, {
    key: 'warden', uniforms: { uFlash: u.flash, uTint: u.tint, uGlow: u.glow, uWake: u.wake, uLife: u.life, uGut: u.gut, uOpen: u.open, uLay: u.lay, uShift: u.shift, uBlow: u.blow, uLight: u.light, uGone: u.gone, uMid: u.mid },
    vnormal: 'vec4 gone_ = uGone[int(aPc + 0.5)]; vec3 ax_ = normalize(vec3(sin(aPc * 2.4), 0.4, cos(aPc * 2.4))); objectNormal = turned_(objectNormal, ax_, gone_.w);',
    vlast: 'mvPosition.xyz += (viewMatrix * vec4(gone_.xyz, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition; vWPos += gone_.xyz;',
    vpars: 'attribute float aPc; uniform vec4 uGone[31]; uniform vec3 uMid[31]; vec3 turned_(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); } attribute vec4 aS; attribute vec3 aOff; attribute float aE; varying float vE; uniform float uOpen; uniform float uLay; uniform vec3 uShift; uniform vec4 uBlow; varying vec4 vS; varying vec3 vR; varying vec3 vRn;',
    vmain: `vS = aS; vS.x = floor(aS.x + 0.5); vE = aE; vR = position; vRn = normal; transformed += aOff * uOpen;
      if (fract(aS.x) > 0.1) { vec2 h_ = transformed.yz - vec2(1.735, 0.05); float c_ = cos(uLay), s_ = sin(uLay), in_ = 1.0 - 0.4 * smoothstep(0.9, 1.9, uLay); h_.x *= in_; transformed.x *= in_; transformed.yz = vec2(1.735, 0.05) + vec2(h_.x * c_ - h_.y * s_, h_.x * s_ + h_.y * c_); transformed += uShift; }
      if (aS.x > 2.9 && aS.x < 3.1) {   /* cloth in the hall's wind: more the farther it hangs, each rag in its own time, and out from the leg it lies on, never into it */
        float t_ = uBlow.w, hang_ = smoothstep(position.z > 0.13 ? 1.3 : 0.95, 0.2, position.y), ph_ = position.x * 9.0 + position.z * 4.0 + position.y * 5.0;
        float g_ = 0.55 + 0.3 * sin(t_ * 1.7 + position.y * 2.0) + 0.3 * sin(t_ * 5.3 - ph_) + 0.14 * sin(t_ * 11.0 - ph_ * 1.9);
        vec2 o_ = normalize(vec2(position.x * 0.4, position.z) + 1e-4), b_ = uBlow.xz; float in_ = dot(b_, o_); if (in_ < 0.0) b_ -= o_ * in_ * 0.9;
        vec2 d_ = (b_ * max(g_, 0.0) + o_ * uBlow.y * (0.3 + 0.7 * sin(t_ * 6.1 - ph_ * 1.3))) * hang_; transformed.xz += d_; transformed.y += 0.6 * dot(d_, d_) / (0.4 + hang_);
      }
      if (gone_.w != 0.0) { vec3 mid_ = uMid[int(aPc + 0.5)]; transformed = mid_ + turned_(transformed - mid_, ax_, gone_.w); }`,
    fpars: '#define RIM_K 0.13\nuniform sampler2D noiseTex; uniform float uFlash; uniform vec3 uTint; uniform vec3 uGlow; uniform float uWake; uniform float uLife; uniform float uGut; varying float vE; uniform vec3 uLight; varying vec4 vS; varying vec3 vR; varying vec3 vRn; float hB_ = 0.0; float cutK = 0.0; float shine_ = 0.0;' + NOISE,
    fcolor: /* glsl */`{
      float k = floor(vS.x + 0.5), a = n3_(vR, 0.9), b = n3_(vR, 3.7), c = n3_(vR, 13.0), px = length(fwidth(vR)); vec3 d = diffuseColor.rgb;
      float near = smoothstep(0.012, 0.002, px);
      if (k < 0.5 || (k > 6.5 && k < 9.5)) {   /* iron: hammered, dented, scored, black in its low places, rust run down from the joins, bare where its edges are knocked */
        float rust = smoothstep(0.55, 0.86, a * 0.55 + b * 0.5), scr = smoothstep(0.72, 0.8, texture2D(noiseTex, vec2(vR.x * 1.3 + vR.y * 9.0, vR.y * 0.8 + vR.z * 7.0)).g);
        d *= 0.5 + 0.2 * a + 0.12 * c; d = mix(d, vec3(0.045, 0.027, 0.018) * (0.6 + 0.9 * c), rust * 0.4); d += scr * 0.045 * near;
        hB_ = b * 0.004 + c * 0.0007 - scr * 0.0003; d *= 0.72 + 0.5 * smoothstep(0.3, 0.6, c); d += vec3(0.05, 0.05, 0.05) * smoothstep(0.64, 0.8, c) * smoothstep(0.35, 0.6, b) * near; shine_ = (1.0 - 0.6 * rust) * (0.75 + 0.3 * b);
        float dent = smoothstep(0.35, 0.95, sin(vR.x * 19.0 + 2.1 * sin(vR.y * 8.0 + 1.0)) * sin(vR.y * 16.0 + 1.7 * sin(vR.z * 11.0)) * sin(vR.z * 17.0 + 1.9 * sin(vR.x * 9.0) + 0.6)), gou = smoothstep(0.79, 0.84, texture2D(noiseTex, vec2(dot(vR.xy, vec2(0.8, 0.6)) * 1.3 + vR.z, dot(vR.xy, vec2(-0.6, 0.8)) * 15.0)).r) * smoothstep(0.5, 0.62, a);
        hB_ -= dent * 0.007 + gou * 0.0012; d *= 1.0 - 0.3 * dent; d = mix(d, vec3(0.2, 0.205, 0.215), gou * 0.55 * near);
        float knock = smoothstep(0.017, 0.002, vE + (c - 0.45) * 0.03 + (b - 0.5) * 0.02), soot = smoothstep(0.075, 0.02, vE + (b - 0.5) * 0.06) * (1.0 - knock);
        d *= 1.0 - 0.5 * soot; d = mix(d, vec3(0.03, 0.017, 0.011), soot * smoothstep(0.45, 0.7, a) * 0.5); d = mix(d, vec3(0.27, 0.275, 0.285) * (0.7 + 0.6 * c), knock * 0.85); shine_ += knock * 0.5;
        /* the script is cut INTO the plate: a channel with walls, its floor dark, a thread of bronze let in on either side of it */
        vec2 sq = vec2(0.0); float in_ = -1.0, hf = 0.0165;
        if (k > 7.5 && k < 8.5) { hf = 0.019; sq = vec2(vS.y, vS.z); in_ = min(hf - abs(sq.y), vE - 0.012); }
        if (k > 8.5 && vR.z < 0.0) { vec2 p = vec2(vR.x, (vR.y - 1.3) / 0.9); float r = p.y > 0.0 ? length(p) : abs(p.x), n = clamp(floor((r - 0.034) / 0.055), 0.0, 2.0), rc = 0.0615 + n * 0.055, s = p.y > 0.0 ? atan(p.y, p.x) * rc : p.x > 0.0 ? p.y : 3.14159 * rc - p.y; sq = vec2(s + n * 0.7, r - 0.0615 - n * 0.055); in_ = min(hf - abs(sq.y), min(p.y + 0.105, vE - 0.01)); }
        if (in_ > -0.02) { float aa = max(fwidth(in_), 1e-5), ch_ = smoothstep(-0.0005 - aa * 0.5, 0.003 + aa * 0.5, in_), ln = smoothstep(0.0016 + aa, 0.0006, abs(in_ + 0.0065)) * smoothstep(0.006, 0.001, aa); hB_ -= ch_ * 0.0075; d = mix(d * mix(1.0, 0.42, ch_), vec3(0.2, 0.12, 0.05) * (0.5 + 0.8 * c), ln * (1.0 - knock)); shine_ *= 1.0 - 0.6 * ch_;
          vec2 q = vec2(sq.x / (hf * 1.75), sq.y / (hf * 1.75) + 0.5); float w = max(fwidth(q.y), 1e-5); w = max(w, min(fwidth(q.x), w * 3.0)); cutK = mix(cut_(q, clamp(w * 0.7, 0.02, 0.3)), 0.34, smoothstep(0.35, 0.9, w)) * ch_ * step(0.0, q.y) * step(q.y, 1.0); d *= mix(1.0, 0.3, cutK); hB_ -= cutK * 0.004; }
      } else if (k < 2.5) {          /* the gate's stone: pale, a block's own tone, rain-runs, lichen on what looks up */
        d *= 0.62 + 0.55 * a + 0.35 * (c - 0.3); d *= 0.8 + 0.4 * texture2D(noiseTex, vec2((vR.x + vR.z) * 2.3, vR.y * 0.33)).r;
        float crack = smoothstep(0.035, 0.0, abs(texture2D(noiseTex, vR.xy * 1.7 + vR.z * 1.1).g - 0.5)) * smoothstep(0.45, 0.6, a); d *= 1.0 - 0.55 * crack;
        d = mix(d, vec3(0.15, 0.165, 0.075) * (0.6 + 0.8 * c), smoothstep(0.35, 0.95, vRn.y) * smoothstep(0.4, 0.62, b) * 0.7);
        hB_ = b * 0.015 + c * 0.0016 - crack * 0.006;
      } else if (k < 3.5) { float weave = texture2D(noiseTex, vR.xy * 34.0).b, run = texture2D(noiseTex, vec2(vR.x * 5.0 + vR.z * 3.0, vR.y * 0.7)).g;
        /* torn: eaten in from every edge, more in some places than in others, and worn through in a few */
        float fray = 0.012 + 0.03 * smoothstep(0.42, 0.72, run) + 0.02 * c; if (vR.y < 1.36 && vE < fray * (0.35 + 0.65 * weave) || (b > 0.8 && vR.y < 0.8)) discard; d *= 0.6 + 0.5 * a + 0.3 * weave * near; d = mix(d, d * vec3(1.5, 1.35, 1.15) + 0.012, smoothstep(0.5, 0.8, b) * 0.5); hB_ = weave * 0.002 + b * 0.006 + run * 0.012;
        /* and stained: wet has crept up it from the floor and dried in a line, dust in its folds, old dark on it that was not water */
        float tide = 0.42 + 0.3 * (run - 0.5) + 0.12 * b, wet = smoothstep(tide + 0.02, tide - 0.05, vR.y), line_ = exp(-pow((vR.y - tide) * 42.0, 2.0)); d = mix(d, d * vec3(0.42, 0.4, 0.42), wet); d += vec3(0.05, 0.04, 0.03) * line_ * 0.6; d *= 1.0 - 0.72 * smoothstep(0.6, 0.72, n3_(vR + 0.3, 1.9)); d *= 0.55 + 0.45 * smoothstep(0.0, 0.05, vE);
      } else if (k > 4.5 && k < 5.5) { d *= 0.72 + 0.4 * a + 0.25 * c; hB_ = b * 0.004 + c * 0.002;
      } else if (k > 5.5 && k < 6.5) {          /* mail: rings in rows, each row laid the other way */
        vec2 q = vS.yz * 62.0; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float r = length(f * vec2(1.0, 1.15)), ring = smoothstep(0.17, 0.1, abs(r - 0.33)); ring = mix(0.55, ring, smoothstep(0.9, 0.35, max(fwidth(q.x), fwidth(q.y))));
        d *= 0.25 + 1.05 * ring * (0.6 + 0.6 * a); hB_ = ring * 0.004; shine_ = ring * 0.7; }
      if (k > 9.5) { d = vec3(0.0055, 0.0052, 0.005) * (0.6 + 0.8 * c); shine_ = 0.0; }
      if ((k > 1.5 && k < 2.5) || (k > 6.5 && k < 7.5)) { vec2 q = vS.yz / (k < 3.0 ? 0.03 : 0.024); float w = max(fwidth(q.x), fwidth(q.y)); cutK = mix(cut_(q, clamp(w * 0.7, 0.02, 0.3)), 0.34, smoothstep(0.35, 0.9, w)); d *= mix(1.0, 0.3, cutK); hB_ -= cutK * 0.006; }
      hB_ *= near; diffuseColor.rgb = d * uTint; }`,
    fnormal: '{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(hB_) * 1.66 * r1 + dFdy(hB_) * 1.66 * r2); normal = normalize(max(abs(det), 1e-9) * normal - g); }',
    flight: RIM + /* glsl */`{
      float k = floor(vS.x + 0.5); vec3 V = normalize(vViewPosition), R = reflect(-V, normal), Rw = (vec4(R, 0.0) * viewMatrix).xyz; float dim = 1.0 - 0.6 * gloomAt(vWPos, 0.0);
      /* worn iron answers what is round it: the fires at a man's height, the pale height of the hall over them */
      if (shine_ > 0.0) { float hor = exp(-pow(abs(Rw.y - 0.06) * 3.2, 2.0)), up = smoothstep(0.1, 0.9, Rw.y); outgoingLight += shine_ * (vec3(0.2, 0.14, 0.095) * hor + vec3(0.1, 0.108, 0.125) * up) * (0.25 + 3.4 * vColor); }
      /* the script: a little always, breathing; and lit from the floor up to the maul before a blow */
      float t = clamp(uWake * 1.25 - vS.w, 0.0, 0.25) * 4.0, front = exp(-pow((uWake * 1.25 - vS.w - 0.06) * 9.0, 2.0)) * step(0.02, uWake), br = 0.75 + 0.25 * sin(uTime * 1.1 - vS.w * 7.0);
      float lf_ = uLife; if (uGut > 0.0) { float e_ = 1.12 - uGut * 1.3 - vS.w; lf_ *= smoothstep(-0.06, 0.05, e_ + 0.06 * sin(uTime * 41.0 + vS.w * 30.0)) * (0.55 + 0.45 * step(0.35, fract(sin(floor(uTime * 24.0)) * 43.7))) * (1.0 + 1.2 * exp(-pow(e_ * 12.0, 2.0))); }   /* he dies: it goes out from the hammer down */
      float str = lf_ * (0.3 * br + 1.25 * t + 1.1 * front);
      outgoingLight += uLight * cutK * str * 1.15;
      if (k > 9.5) { float q_ = distance(vR, vec3(0.0, 1.69, 0.05)); outgoingLight += uLight * lf_ * (0.4 + t) * 0.0011 / (0.003 + q_ * q_); }   /* the inside of the helm: dark, and a light a long way in */
      outgoingLight = mix(outgoingLight, vec3(1.6, 1.25, 0.9), uFlash) + uGlow; }`,
  });
  m.userData = { ...u }; return m;
}
/* what is between the plates. Not a thing: a dark that is thickest at its middle and nothing at its sides, and in the middle of the dark a cold light
   that is gone long before it comes to the iron. `aS.y` is the height of the gap it is seen in and `aS.x` how far up and down from there the light goes; it brightens as he winds up, and goes out as the script does */
export function darkMaterial(u) {
  return lambert({ transparent: true, depthWrite: false, side: THREE.FrontSide }, {
    key: 'warden-dark', uniforms: { uAway: u.away, uFlash: u.flash, uWake: u.wake, uLife: u.life, uGut: u.gut, uLight: u.light }, vpars: 'attribute vec4 aS; attribute vec3 aOff; varying vec4 vS; varying vec3 vR;', vmain: 'vS = aS; vR = position;',
    fpars: 'uniform float uAway; uniform sampler2D noiseTex; uniform float uFlash; uniform float uWake; uniform float uLife; uniform float uGut; uniform vec3 uLight; varying vec4 vS; varying vec3 vR;',
    flight: /* glsl */`{ float nv_ = max(dot(normal, normalize(vViewPosition)), 0.0), t = clamp(uWake * 1.25 - vS.w, 0.0, 0.25) * 4.0, on_ = uLife * (1.0 - smoothstep(0.15, 0.85, uGut)) * (1.0 - 0.35 * step(0.02, uGut) * step(0.6, fract(sin(floor(uTime * 24.0)) * 43.7)));
      float n1_ = texture2D(noiseTex, vec2(vR.x * 2.6 + vR.z * 1.7, vR.y * 2.2 - uTime * 0.07)).r, n2_ = texture2D(noiseTex, vec2(vR.x * 3.4 - vR.z * 2.3 + 0.4, vR.y * 2.6 - uTime * 0.12)).g, mist = 0.25 + 0.75 * smoothstep(0.2, 0.9, 0.6 * n1_ + 0.4 * n2_), h_ = (vR.y + (n1_ - 0.5) * 0.03 - vS.y) / vS.x, core = (0.75 * pow(nv_, 18.0) + 0.2 * pow(nv_, 6.0)) * exp(-h_ * h_);
      outgoingLight = uLight * mix(vec3(0.45, 0.66, 1.0), vec3(1.0), smoothstep(0.1, 0.9, core * (0.4 + 0.6 * t))) * core * mist * on_ * (0.2 + 0.75 * t + 0.03 * sin(uTime * 1.1)); diffuseColor.a = 0.985 * smoothstep(0.0, 0.22, nv_) * smoothstep(0.0, 0.5, on_) * (1.0 - uFlash * 0.5) * (1.0 - uAway) /* his pieces are away on the wind, and there is no middle to be dark (Session 3921) */; }`,
  });
}
/* a body on his bones, and its maul in the hand. `make(rough)` lays the two meshes; both are made once and shared by every one of him there is,
   with a rough one of a third the triangles for whoever sees him from across the hall (`far`; warden-pose.js puts it on) */
const made = new Map();
/* (`make` lays them a piece at a time; ahead of his being met, one who is coming to the vale has it done on the way; Session 3886) */
export function* shapeAhead(make) {
  if (made.has(make)) return; const [W, H, L] = yield* make(false); yield; const [F] = yield* make(true); yield;
  const dark = L.geometry(); yield; const near = W.geometry(); yield; const far = F.geometry(); yield; made.has(make) || made.set(make, { dark, near, far, maul: H.geometry(), tris: [W, F, H].map((q) => q.ind.length / 3) });
}
export function bodyOf(make) {
  if (!made.has(make)) for (const _ of shapeAhead(make));
  const g = made.get(make), defs = HUMAN_BONES.map((d) => d.slice()); for (const d of defs) if (/^(arm|fore|hand)/.test(d[0])) d[2] *= AX / 0.2;
  const skel = makeSkeleton(defs), mat = wardenMaterial(), mesh = new THREE.SkinnedMesh(g.near, mat); mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); mesh.frustumCulled = false;
  const dark = new THREE.SkinnedMesh(g.dark, darkMaterial(mat.userData)); dark.bind(mesh.skeleton, mesh.bindMatrix); dark.frustumCulled = false; mat.addEventListener('dispose', () => dark.material.dispose()); dark.castShadow = false; dark.receiveShadow = false;
  const root = new THREE.Group(); root.add(mesh, dark); const maul = new THREE.Mesh(g.maul, wardenMaterial(mat.userData)); maul.castShadow = true; maul.receiveShadow = true; maul.userData = { len: 1.5, kind: 'greatclub' };
  return { root, mesh, dark, bones: skel.bones, list: skel.list, rest: skel.rest, defs, spec: { skull: true, hairStyle: 'bald' }, maul, near: g.near, far: g.far, tris: g.tris };
}
