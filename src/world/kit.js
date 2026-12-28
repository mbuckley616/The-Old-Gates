/* global THREE */
// The kit that places are built from: flat-faced boxes, roofs, drums and cloth pushed into one mesh, each face
// tagged with what it is made of so one material can give lime, stone, thatch and timber their own grain.
import { lambert, U } from '../render/shared.js';

export const SURF = { plain: 0, plaster: 1, stone: 2, thatch: 3, wood: 4, window: 5, cloth: 6, script: 7, slab: 8, ember: 9, pane: 10, carved: 11, etched: 12, gilt: 13, ruin: 14, block: 15 };
/* what a corner sways by, where it is of a thing closed on every side: under nought, it does not sway, and its face is never drawn from the back (Session 3784) */
export const SHUT = -1;
/* and where a face is there for the shade alone: it stops the sun and is never seen (what is within a wall; Session 3856) */
export const SHADE = -2;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _col = new THREE.Color();
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _C = new THREE.Vector3(), _D = new THREE.Vector3(), POOL = 512;

/* What is pushed lies in one run of numbers, `ROW` a corner (place, normal, colour, what it is made of and how much it sways),
   until `mesh` parts it into the mesh's own arrays. The run is used again by the next mesher: four arrays grown by a push at a
   time were eight tenths of all the building of a region, most of it the machine finding them room (Session 3759). The runs are
   let go when whatever was being built is done */
const ROW = 11, SPARE = []; let letting = false;
const room = () => { let b = -1; for (let i = 0; i < SPARE.length; i++) if (b < 0 || SPARE[i].length > SPARE[b].length) b = i; return b < 0 ? new Float64Array(ROW * 256) : SPARE.splice(b, 1)[0]; };
const giveBack = (R) => { SPARE.push(R); if (!letting) { letting = true; setTimeout(() => { letting = false; SPARE.length = 0; }, 0); } };
const none = new Float64Array(0);
const ONE = []; for (const k of ['plain', 'plaster', 'stone', 'slab', 'carved', 'etched', 'gilt', 'ruin', 'block']) ONE[SURF[k]] = true;   /* what a wall of one shade is made of (`_wall`) */

export class Mesher {
  constructor(seed = 1) { this.lit = null; this._run = none; this._at = 0; this._own = null; this.m = new THREE.Matrix4(); this.col = new THREE.Color(1, 1, 1); this.surf = 0; this.jit = 0.07; this.seed = seed >>> 0; this.sway = 0; }
  /* the four lists themselves (`p` places, `n` normals, `c` colours, `s` what it is made of and its sway), for a piece that reads
     them or writes its own corners into them: from the first time any is asked for they are plain arrays, and are pushed to */
  _lists() {
    if (this._own) return this._own;
    const o = this._own = { p: [], n: [], c: [], s: [] }, R = this._run, end = this._at;
    for (let i = 0; i < end; i += ROW) { o.p.push(R[i], R[i + 1], R[i + 2]); o.n.push(R[i + 3], R[i + 4], R[i + 5]); o.c.push(R[i + 6], R[i + 7], R[i + 8]); o.s.push(R[i + 9], R[i + 10]); }
    if (R !== none) giveBack(R); this._run = none; this._at = 0; return o;
  }
  /* how many corners there are, and their places and normals to read only: `p` and `n`, without the four lists being made for it */
  get size() { return this._own ? (this._own.p ? this._own.p.length / 3 : 0) : this._at / ROW; }
  read() {
    const o = this._own; if (o) return { P: o.p, N: o.n }; const n = this._at / ROW, P = new Float64Array(n * 3), N = new Float64Array(n * 3), R = this._run;
    for (let i = 0, k = 0, q = 0; i < n; i++, k += 3, q += ROW) { P[k] = R[q]; P[k + 1] = R[q + 1]; P[k + 2] = R[q + 2]; N[k] = R[q + 3]; N[k + 1] = R[q + 4]; N[k + 2] = R[q + 5]; }
    return { P, N };
  }
  get p() { return this._lists().p; } set p(v) { this._lists().p = v; }
  get n() { return this._lists().n; } set n(v) { this._lists().n = v; }
  get c() { return this._lists().c; } set c(v) { this._lists().c = v; }
  get s() { return this._lists().s; } set s(v) { this._lists().s = v; }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  at(x, y, z, yaw = 0) { this.m.makeRotationY(yaw).setPosition(x, y, z); return this; }
  ink(hex, surf = 0, jit = 0.07) { this.col.set(hex); this.surf = surf; this.jit = jit; return this; }
  /* `lit`, while set, marks what is drawn as indoors: a room's own light (its hearth, its lamps) is laid on it in the
     shader at any hour, falling off from `lit` (a point, with its reach `r` and what is left at the far wall, `base`) */
  _push(v, k, sway) {
    let s = this.surfAt ? this.surfAt(v, this.surf) : this.surf; const L = this.lit; /* `surfAt(v, surf)`, while set, may add a fraction to what a corner is made of: the ruin's damp (the tall ruin, Session 3371) */
    if (L) { k *= this._pool(L, v.x, v.y, v.z); s += 16; }
    const o = this._own; if (o) { o.p.push(v.x, v.y, v.z); o.n.push(_n.x, _n.y, _n.z); o.c.push(_col.r * k, _col.g * k, _col.b * k); o.s.push(s, sway); return; }
    let R = this._run; const i = this._at; if (i + ROW > R.length) R = this._more();
    R[i] = v.x; R[i + 1] = v.y; R[i + 2] = v.z; R[i + 3] = _n.x; R[i + 4] = _n.y; R[i + 5] = _n.z; R[i + 6] = _col.r * k; R[i + 7] = _col.g * k; R[i + 8] = _col.b * k; R[i + 9] = s; R[i + 10] = sway; this._at = i + ROW;
  }
  /* one corner as it is given, neither placed by the mesher nor lit: for what works out its own (a turned thing, a limb). Three make a face */
  corner(x, y, z, nx, ny, nz, r, g, b, surf = this.surf, sway = 0) {
    const o = this._own; if (o) { o.p.push(x, y, z); o.n.push(nx, ny, nz); o.c.push(r, g, b); o.s.push(surf, sway); return; }
    let R = this._run; const i = this._at; if (i + ROW > R.length) R = this._more();
    R[i] = x; R[i + 1] = y; R[i + 2] = z; R[i + 3] = nx; R[i + 4] = ny; R[i + 5] = nz; R[i + 6] = r; R[i + 7] = g; R[i + 8] = b; R[i + 9] = surf; R[i + 10] = sway; this._at = i + ROW;
  }
  _more() {
    const was = this._run; if (was === none) return (this._run = room());
    const R = new Float64Array(was.length * 2); R.set(was); giveBack(was); return (this._run = R);
  }
  /* how light a corner is in a room lit in pools: the brightest of its lights, each falling off from where it stands. Asked
     for every corner of all that stands in a room, some thirty lights each, it was half the making of one (Session 3587): a
     corner three faces share is worked out once (`at`: the last few hundred, by place), and a light is passed over when
     another just like it is nearer. A room's `lit` is changed as the room is built (a candle set down, its lights hung), so
     it is asked each time whether it is still the same */
  _pool(L, x, y, z) {
    let P = this._lights;
    if (!P || P.of !== L || P.also !== L.also || P.n !== (L.also ? L.also.length : 0) || P.x !== L.x || P.y !== L.y || P.z !== L.z || P.r !== L.r || P.base !== L.base) {
      const all = [L, ...(L.also || [])], kinds = new Map();
      for (const q of all) { const key = q.r + ',' + q.base; let K = kinds.get(key); if (!K) kinds.set(key, (K = { r: q.r, base: q.base, at: [] })); K.at.push(q.x, q.y, q.z); }
      P = this._lights = { of: L, also: L.also, n: L.also ? L.also.length : 0, x: L.x, y: L.y, z: L.z, r: L.r, base: L.base, kinds: [...kinds.values()], at: new Float64Array(POOL * 4).fill(NaN) };
    }
    const h = ((Math.imul((x * 64) | 0, 73856093) ^ Math.imul((y * 64) | 0, 19349663) ^ Math.imul((z * 64) | 0, 83492791)) & (POOL - 1)) * 4, A = P.at;
    if (A[h] === x && A[h + 1] === y && A[h + 2] === z) return A[h + 3];
    let m = -Infinity;
    for (const K of P.kinds) {
      const a = K.at; let near = Infinity;
      for (let i = 0; i < a.length; i += 3) {
        const dx = x - a[i], dy = y - a[i + 1], dz = z - a[i + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > near) continue;
        near = d2 * 1.000000001; m = Math.max(m, K.base + (1 - K.base) * Math.exp(-Math.hypot(dx, dy, dz) / K.r));
      }
    }
    A[h] = x; A[h + 1] = y; A[h + 2] = z; return (A[h + 3] = m);
  }
  // corners in order round the face, seen from outside; ka..kd shade each corner; wa..wd how much each sways
  quad(a, b, c, d, ka = 1, kb = 1, kc = 1, kd = 1, wa = 0, wb = 0, wc = 0, wd = 0) {
    if (this._push === PUSH && !this._own && !this.lit && !this.surfAt) return this._face(a, b, c, d, ka, kb, kc, kd, wa, wb, wc, wd);
    const m = this.m, A = _A.fromArray(a).applyMatrix4(m), B = _B.fromArray(b).applyMatrix4(m), C = _C.fromArray(c).applyMatrix4(m), D = _D.fromArray(d).applyMatrix4(m);   /* (the kit's own four, used again for every face) */
    _n.subVectors(B, A).cross(_b.subVectors(D, A)).normalize();
    const j = 1 - this.jit * this.rnd(); _col.copy(this.col).multiplyScalar(j);
    if (ONE[this.surf] && _n.y < 0.2 && _n.y > -0.2) { A.toArray(FACE, 0); B.toArray(FACE, 3); C.toArray(FACE, 6); D.toArray(FACE, 9); const q = this._wall(FACE, _n.x, _n.y, _n.z, j); if (q) _col.setRGB(q.r, q.g, q.b, THREE.LinearSRGBColorSpace); }
    this._push(A, ka, wa); this._push(B, kb, wb); this._push(C, kc, wc); this._push(A, ka, wa); this._push(C, kc, wc); this._push(D, kd, wd);
    return this;
  }
  /* `quad`, and `tri` where there is no `d`, as nearly every face is laid: into the run, with no room's light on it and nothing asking what
     it is made of. The same sums as the vectors do above, in the same order, on the bare numbers (Session 3771) */
  _face(a, b, c, d, ka, kb, kc, kd, wa, wb, wc, wd) {
    const e = this.m.elements, T = FACE; for (let i = 0; i < (d ? 4 : 3); i++) { const q = i === 0 ? a : i === 1 ? b : i === 2 ? c : d, x = q[0], y = q[1], z = q[2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); T[i * 3] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; T[i * 3 + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; T[i * 3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; }
    const l = d ? 9 : 6, ax = T[3] - T[0], ay = T[4] - T[1], az = T[5] - T[2], bx = T[l] - T[0], by = T[l + 1] - T[1], bz = T[l + 2] - T[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const k = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= k; ny *= k; nz *= k;
    const j = 1 - this.jit * this.rnd(), one = d && ONE[this.surf] && ny < 0.2 && ny > -0.2 ? this._wall(T, nx, ny, nz, j) : null;
    const r = one ? one.r : this.col.r * j, g = one ? one.g : this.col.g * j, h = one ? one.b : this.col.b * j, s = this.surf, n = d ? 6 : 3; let R = this._run, o = this._at; while (o + n * ROW > R.length) R = this._more();
    for (let i = 0; i < n; i++, o += ROW) { const p = i < 3 ? i : i === 3 ? 0 : i - 2, f = p === 0 ? ka : p === 1 ? kb : p === 2 ? kc : kd; R[o] = T[p * 3]; R[o + 1] = T[p * 3 + 1]; R[o + 2] = T[p * 3 + 2]; R[o + 3] = nx; R[o + 4] = ny; R[o + 5] = nz; R[o + 6] = r * f; R[o + 7] = g * f; R[o + 8] = h * f; R[o + 9] = s; R[o + 10] = p === 0 ? wa : p === 1 ? wb : p === 2 ? wc : wd; }
    this._at = o; return this;
  }
  /* One wall, one shade (Session 3888). A wall whose top or foot steps or slopes is laid in upright strips, the side of a stair a strip to a step, and each had a roll or a stone of its own: the
     wall stood in stripes. A strip that goes on from another, in the same plane, of the same kind and near it in colour, with an upright edge in common, takes that one's colour whole. The roll is taken all
     the same, so nothing laid after it changes. Only what is built of stone or plastered: a wall of boards is meant to show each board. Hands back the colour to lay it in, or nothing if it is no strip */
  _wall(T, nx, ny, nz, j) {
    const w = Math.max(Math.abs(T[0] - T[3]), Math.abs(T[0] - T[6]), Math.abs(T[0] - T[9])) + Math.max(Math.abs(T[2] - T[5]), Math.abs(T[2] - T[8]), Math.abs(T[2] - T[11])); if (w > 1.3) return null;
    let lo = T[1], hi = lo; for (let i = 4; i < 12; i += 3) { if (T[i] < lo) lo = T[i]; if (T[i] > hi) hi = T[i]; } if (hi - lo < w) return null;
    const L = this._strips || (this._strips = []), at = nx * T[0] + ny * T[1] + nz * T[2], r = this.col.r * j, g = this.col.g * j, b = this.col.b * j, near = (p, q) => p < q * 1.35 + 0.002 && q < p * 1.35 + 0.002;
    for (let n = L.length - 1; n >= 0; n--) { const q = L[n];   /* (the last laid first, and the one met is the last laid from then on) */
      if (q.surf !== this.surf || Math.abs(q.at - at) > 0.004 || q.nx * nx + q.ny * ny + q.nz * nz < 0.9999 || !near(r, q.r) || !near(g, q.g) || !near(b, q.b) || lo > q.hi + 0.012 || hi < q.lo - 0.012) continue; let met = false;
      for (let i = 0; i < 12 && !met; i += 3) for (let k = 0; k < 12; k += 3) if (Math.abs(T[i] - q.T[k]) + Math.abs(T[i + 2] - q.T[k + 2]) < 0.012) { met = true; break; }
      if (met) { for (let i = 0; i < 12; i++) q.T[i] = T[i]; q.lo = lo; q.hi = hi; if (n < L.length - 1) { L.splice(n, 1); L.push(q); } return q; }
    }
    const q = L.length < 12 ? { T: new Float64Array(12) } : L.shift(); q.surf = this.surf; q.at = at; q.nx = nx; q.ny = ny; q.nz = nz; q.r = r; q.g = g; q.b = b; q.lo = lo; q.hi = hi; for (let i = 0; i < 12; i++) q.T[i] = T[i]; L.push(q); return q;
  }
  /* a face whose corners each have their own colour ([r, g, b] in 0..1), so a colour can run across faces smoothly (the
     turf on the wolves' den: Session 3321) */
  quadRGB(a, b, c, d, ca, cb, cc, cdd) {
    const V = [a, b, c, d].map((q) => _a.fromArray(q).applyMatrix4(this.m).clone());
    _n.subVectors(V[1], V[0]).cross(_b.subVectors(V[3], V[0])).normalize();
    const C = [ca, cb, cc, cdd];
    for (const i of [0, 1, 2, 0, 2, 3]) { _col.setRGB(C[i][0], C[i][1], C[i][2]); this._push(V[i], 1, 0); }
    return this;
  }
  tri(a, b, c, ka = 1, kb = 1, kc = 1) {
    if (this._push === PUSH && !this._own && !this.lit && !this.surfAt) return this._face(a, b, c, null, ka, kb, kc, 0, 0, 0, 0, 0);
    const m = this.m, A = _A.fromArray(a).applyMatrix4(m), B = _B.fromArray(b).applyMatrix4(m), C = _C.fromArray(c).applyMatrix4(m);
    _n.subVectors(B, A).cross(_b.subVectors(C, A)).normalize();
    const j = 1 - this.jit * this.rnd(); _col.copy(this.col).multiplyScalar(j);
    this._push(A, ka, 0); this._push(B, kb, 0); this._push(C, kc, 0); return this;
  }
  // a box by its centre and half-sizes, optionally turned about its own upright; foot darkens its lower corners
  box(cx, cy, cz, hx, hy, hz, yaw = 0, foot = 0.86, skip = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const v = [P(-hx, -hy, -hz), P(hx, -hy, -hz), P(hx, hy, -hz), P(-hx, hy, -hz), P(-hx, -hy, hz), P(hx, -hy, hz), P(hx, hy, hz), P(-hx, hy, hz)];
    const f = foot, w = skip ? 0 : SHUT;
    this.quad(v[1], v[0], v[3], v[2], f, f, 1, 1, w, w, w, w); this.quad(v[4], v[5], v[6], v[7], f, f, 1, 1, w, w, w, w);
    this.quad(v[0], v[4], v[7], v[3], f, f, 1, 1, w, w, w, w); this.quad(v[5], v[1], v[2], v[6], f, f, 1, 1, w, w, w, w);
    if (!(skip & 1)) this.quad(v[3], v[7], v[6], v[2], 1, 1, 1, 1, w, w, w, w);
    if (!(skip & 2)) this.quad(v[0], v[1], v[5], v[4], f, f, f, f, w, w, w, w);
    return this;
  }
  // a ridged roof over a rectangle: ridge along x, eaves at y0, ridge at y0+rise; ends coloured endHex if given
  // `hole` [hx, hz], when given, leaves the underside open inside that rectangle, for a roof over a room
  roof(cx, y0, cz, hx, hz, rise, yaw = 0, endHex, drop = 0.18, hole = null) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (x, y, z) => [cx + x * c + z * s, y0 + y, cz - x * s + z * c];
    const a = P(-hx, 0, -hz), b = P(hx, 0, -hz), d = P(-hx, 0, hz), e = P(hx, 0, hz), r0 = P(-hx, rise, 0), r1 = P(hx, rise, 0);
    this.quad(b, a, r0, r1, 0.9, 0.9, 1, 1); this.quad(d, e, r1, r0, 0.9, 0.9, 1, 1);
    const a2 = P(-hx, -drop, -hz), b2 = P(hx, -drop, -hz), d2 = P(-hx, -drop, hz), e2 = P(hx, -drop, hz);
    const keep = this.col.clone(); if (endHex !== undefined) this.col.set(endHex);
    this.tri(a, d, r0, 0.8, 0.8, 1); this.tri(e, b, r1, 0.8, 0.8, 1);
    /* the eaves' edges and the underside. All of them, and a log's every face, looked inward until Session 3670: a roof was
       seen through from under its edge, and a log showed the inside of its far half */
    this.quad(b2, a2, a, b, 0.7, 0.7, 0.7, 0.7); this.quad(d2, e2, e, d, 0.7, 0.7, 0.7, 0.7); if (!hole) this.quad(a2, b2, e2, d2, 0.6, 0.6, 0.6, 0.6);
    else { const [ix, iz] = hole, U = (x0, x1, z0, z1) => this.quad(P(x0, -drop, z0), P(x1, -drop, z0), P(x1, -drop, z1), P(x0, -drop, z1), 0.6, 0.6, 0.6, 0.6);
      U(-hx, hx, -hz, -iz); U(-hx, hx, iz, hz); U(-hx, -ix, -iz, iz); U(ix, hx, -iz, iz); }
    { const was = this.seed; for (const [p, p2, q, q2] of [[a, a2, d, d2], [e, e2, b, b2]]) this.quad(p2, q2, q, p, 0.7, 0.7, 0.8, 0.8); this.seed = was; }   /* the thickness at its two ends, which nobody drew: sky showed between the slope and the underside. It takes no roll of its own, so nothing drawn after a roof changes */
    this.col.copy(keep); return this;
  }
  // a wall's pointed top, to sit under a roof's end
  gable(cx, y0, cz, hz, rise, yaw = 0, flip = 1) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (x, y, z) => [cx + x * c + z * s, y0 + y, cz - x * s + z * c];
    if (flip > 0) this.tri(P(0, 0, hz), P(0, 0, -hz), P(0, rise, 0)); else this.tri(P(0, 0, -hz), P(0, 0, hz), P(0, rise, 0));
    return this;
  }
  // an upright drum or cone from y0 up h, radius r0 at the foot and r1 at the top. It has no underside, for most stand on
  // something: `sole` draws one, for a drum that hangs, or lies on its side (and takes no roll: what follows is unchanged)
  drum(cx, y0, cz, r0, r1, h, seg = 10, cap = true, foot = 0.85, sole = false) {
    if (sole) { const was = this.seed; for (let i = 0; i < seg; i++) { const p = (k) => [cx + Math.cos((k / seg) * Math.PI * 2) * r0, y0, cz + Math.sin((k / seg) * Math.PI * 2) * r0]; this.tri(p(i), p(i + 1), [cx, y0, cz], foot, foot, foot); } this.seed = was; }
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const A = [cx + c0 * r0, y0, cz + s0 * r0], B = [cx + c1 * r0, y0, cz + s1 * r0], C = [cx + c1 * r1, y0 + h, cz + s1 * r1], D = [cx + c0 * r1, y0 + h, cz + s0 * r1];
      if (r1 > 0.001) this.quad(B, A, D, C, foot, foot, 1, 1); else this.tri(B, A, [cx, y0 + h, cz], foot, foot, 1);
      if (cap && r1 > 0.001) this.tri(D, [cx, y0 + h, cz], C);
    }
    return this;
  }
  // a drum lying along x (a wheel, a log)
  log(cx, cy, cz, r, hl, seg = 8, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, y0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r, y1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
      this.quad(P(-hl, y1, z1), P(hl, y1, z1), P(hl, y0, z0), P(-hl, y0, z0));
      this.tri(P(hl, y1, z1), P(hl, 0, 0), P(hl, y0, z0)); this.tri(P(-hl, y0, z0), P(-hl, 0, 0), P(-hl, y1, z1));
    }
    return this;
  }
  // a sheet of cloth hung from its top edge; it sways more toward the foot
  cloth(a, b, c, d, w = 1) { const k = this.surf; this.surf = SURF.cloth; this.quad(a, b, c, d, 1, 1, 0.9, 0.9, 0, 0, w, w); this.quad(b, a, d, c, 0.8, 0.8, 0.7, 0.7, 0, 0, w, w); this.surf = k; return this; }
  mesh(name) { const w = this.meshSteps(name); for (;;) { const r = w.next(); if (r.done) return r.value; } }
  /* the same, a millisecond or so to a step (Session 3886): for a mesh of a great many corners, in a piece that is made while somebody walks toward it */
  *meshSteps(name) {
    const g = new THREE.BufferGeometry(), o = this._own, R = this._run, n = this._at / ROW;
    const big = n > 32768 || (o && o.p.length > 98304), P = new Float32Array(o ? o.p : n * 3); if (big) yield; const N = new Float32Array(o ? o.n : n * 3); if (big) yield; const C = new Float32Array(o ? o.c : n * 3), S = new Float32Array(o ? o.s : n * 2); if (big) yield;
    if (!o) for (let i = 0, k = 0, q = 0; i < n; i++, k += 3, q += ROW) {
      if (i && !(i & 32767)) yield;
      P[k] = R[q]; P[k + 1] = R[q + 1]; P[k + 2] = R[q + 2]; N[k] = R[q + 3]; N[k + 1] = R[q + 4]; N[k + 2] = R[q + 5];
      C[k] = R[q + 6]; C[k + 1] = R[q + 7]; C[k + 2] = R[q + 8]; S[i * 2] = R[q + 9]; S[i * 2 + 1] = R[q + 10];
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(S, 2));
    if (big) yield; g.computeBoundingSphere(); if (big) yield; g.computeBoundingBox();
    const m = new THREE.Mesh(g, kitMaterial()); m.name = name || 'kit'; m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
    if (!o && R !== none) giveBack(R); this._run = none; this._at = 0; this._own = { p: null, n: null, c: null, s: null };   /* (a mesher makes one mesh) */
    return m;
  }
}
const PUSH = Mesher.prototype._push, FACE = new Float64Array(12);

let mat = null;
export function kitMaterial() { return mat || (mat = makeKitMaterial()); }   /* one for everything */
export function makeKitMaterial() {
  const mat = lambert({ vertexColors: true }, {
    key: 'kit',
    vpars: 'attribute vec2 aSurf; varying vec2 vSurf; varying vec3 vWN; uniform sampler2D noiseTex;',
    vnormal: 'vSurf = aSurf; vWN = normal;',
    vmain: `if (aSurf.y > 0.0) { float ph = uTime * 2.6 + position.x * 0.9 + position.z * 0.7 + position.y * 1.3; float g = texture2D(noiseTex, position.xz * 0.02 - uTime * 0.04 * uWind.xy).r;
      transformed.xz += uWind.xy * (sin(ph) * 0.12 + (g - 0.3) * 0.5) * aSurf.y * uWind.z; transformed.y += cos(ph * 1.3) * 0.03 * aSurf.y; }`,
    vlast: 'if (aSurf.y < 0.0 && (aSurf.y < -1.5 || dot(transformedNormal, mvPosition.xyz) > 0.02)) gl_Position.z = gl_Position.w * 2.0;',
    fpars: `varying vec2 vSurf; varying vec3 vWN; uniform float uNight; uniform sampler2D noiseTex; float kGlow; vec3 kEm;`,
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0); float id = vSurf.x; vec3 wp = vWPos; float inner = step(15.5, id); id -= inner * 16.0;
      vec2 uv = abs(nn.y) > 0.6 ? wp.xz : (abs(nn.x) > abs(nn.z) ? wp.zy : wp.xy);
      float n1 = texture2D(noiseTex, uv * 0.045).r, n2 = texture2D(noiseTex, uv * 0.23).g, n3 = texture2D(noiseTex, uv * 1.1).b;
      kGlow = 0.0; kEm = vec3(0.0);
      if (id < 0.5) diffuseColor.rgb *= 0.9 + 0.2 * n2;
      else if (id < 1.5) { diffuseColor.rgb *= 0.84 + 0.2 * n1 + 0.1 * n3; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.68, 0.6), smoothstep(0.55, 0.9, n2) * 0.5); }
      else if (id < 2.5 || (id > 7.5 && id < 8.5)) {
        float big = id > 7.5 ? 1.0 : 0.0; vec2 sz = mix(vec2(0.66, 0.31), vec2(2.6, 1.3), big);
        if (abs(nn.y) > 0.6) sz = mix(vec2(0.9, 0.7), vec2(2.2, 2.2), big);
        vec2 q = uv / sz; q.x += floor(q.y) * 0.5; vec2 f = fract(q), cell = floor(q);
        float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, w = mix(0.07, 0.035, big);
        float mortar = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 1.6, f.y) * smoothstep(1.0, 1.0 - w * 1.6, f.y);
        diffuseColor.rgb *= (0.7 + 0.5 * tone) * mix(0.5, 1.0, mortar) * (0.88 + 0.24 * n3);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.8, 0.55), smoothstep(0.6, 0.85, n1) * 0.35 * (1.0 - big));
      }
      else if (id < 3.5) { float st = texture2D(noiseTex, vec2(uv.x * 0.7 + wp.z * 0.5, wp.y * 0.09)).r; float lay = fract(wp.y * 1.35 + n1 * 0.6);
        diffuseColor.rgb *= (0.7 + 0.42 * st) * (0.86 + 0.16 * smoothstep(0.0, 0.3, lay)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.6, 0.45), smoothstep(0.62, 0.9, n1) * 0.4); }
      else if (id < 4.5) { float gr = abs(nn.y) > 0.6 ? texture2D(noiseTex, vec2(uv.x * 0.2, uv.y * 2.2)).g : texture2D(noiseTex, vec2(uv.x * 2.2, uv.y * 0.16)).g; diffuseColor.rgb *= 0.72 + 0.45 * gr; }
      else if (id < 5.5) { kGlow = 1.0; kEm = vec3(1.0, 0.56, 0.2) * (0.75 + 0.35 * n1) * paneLit(wp, uNight) * 2.2; if (uLampOn.z > 0.0) { float s_ = fract((id - 5.0) * 50.0); if (s_ > 0.02 && s_ < 0.97) kEm *= awake(wp, s_); } /* a room that goes dark in its hour, where the city does (Session 3735) */ if (id > 5.01) kEm *= mix(vec3(1.0), vec3(0.42, 0.24, 0.12), (id - 5.0) * 2.5); /* 5 to 5.4: how low and red the room's own light is (Session 3704); at 5 as it always was */ diffuseColor.rgb *= 0.5; }
      else if (id < 6.5) diffuseColor.rgb *= 0.88 + 0.2 * n2;
      else if (id < 7.5) {
        vec2 g = uv * vec2(2.6, 2.6); vec2 gc = floor(g), gf = fract(g); float r = texture2D(noiseTex, gc * 0.137).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g;
        float glyph = step(0.2, gf.x) * step(gf.x, 0.8) * step(0.12, gf.y) * step(gf.y, 0.88) * step(0.25, r);
        glyph *= step(0.5, fract(r * 7.0 + gf.y * (1.0 + floor(r2 * 3.0)))) + step(abs(gf.x - 0.5), 0.07) * step(0.4, r2);
        float pulse = 0.75 + 0.25 * sin(uTime * 1.3 + wp.y * 0.25 + wp.z * 0.1);
        vec3 amber = mix(vec3(1.0, 0.5, 0.1), vec3(0.62, 0.3, 1.0), uCorrupt);
        kEm = amber * (0.25 + min(glyph, 1.0) * 2.6) * pulse; diffuseColor.rgb *= 0.25;
      }
      else if (id > 10.5 && id < 11.5) {
        /* the North Door's carved stone (Session 3228): great courses, rain streaks down the face, moss on what faces up
           and in clumps under the joints */
        vec2 sz = abs(nn.y) > 0.6 ? vec2(2.2, 2.2) : vec2(2.4, 1.15);
        vec2 q = uv / sz; q.x += floor(q.y) * 0.37; vec2 f = fract(q), cell = floor(q);
        float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, w = 0.03;
        float mortar = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 2.0, f.y) * smoothstep(1.0, 1.0 - w * 2.0, f.y);
        float streak = texture2D(noiseTex, vec2(uv.x * 0.35, uv.y * 0.02)).r;
        diffuseColor.rgb *= (0.8 + 0.34 * tone) * mix(0.42, 1.0, mortar) * (0.9 + 0.2 * n3) * (0.8 + 0.32 * streak);
        float moss = max(smoothstep(0.3, 0.8, nn.y) * smoothstep(0.3, 0.55, n2), smoothstep(0.6, 0.84, n1 + 0.16 * f.y) * smoothstep(0.32, 0.6, n2));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.16, 0.045) * (0.75 + 0.5 * n3), moss * 0.8);
      }
      else if (id > 11.5 && id < 12.5) {
        /* script cut into the stone: the channel is darker than the stone round it, and only the strokes glow */
        vec2 g = uv * vec2(2.8, 2.8); vec2 gc = floor(g), gf = fract(g); float r = texture2D(noiseTex, gc * 0.137).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g;
        float glyph = step(0.22, gf.x) * step(gf.x, 0.78) * step(0.14, gf.y) * step(gf.y, 0.86) * step(0.22, r);
        glyph = min(glyph * (step(0.55, fract(r * 7.0 + gf.y * (1.0 + floor(r2 * 3.0)))) + step(abs(gf.x - 0.5), 0.07) * step(0.4, r2)), 1.0);
        float pulse = 0.8 + 0.2 * sin(uTime * 1.1 + wp.y * 0.2 + wp.x * 0.07);
        kEm = mix(vec3(1.0, 0.52, 0.12), vec3(0.62, 0.3, 1.0), uCorrupt) * glyph * 1.5 * pulse; diffuseColor.rgb *= mix(0.6, 0.2, glyph);
      }
      else if (id > 13.5 && id < 15.5) {
        /* the tall ruin's old stone (Session 3371): courses of dressed blocks of uneven length, laid along the face it is on
           (so a face at any bearing has square blocks), each block its own shade and a few another stone, rough-faced,
           its top edge catching the light over a deep joint; grey and gold lichen; rain streaks; moss on whatever faces
           up. What a corner carries over 14 (or 15) is how damp it is, set by height (surfAt): the foot dark, green in
           the joints and mossed. 15 and over is a loose block: the same stone with no joints drawn across it */
        float loose = step(14.95, id), damp = clamp((id - 14.0 - loose) / mix(0.9, 0.45, loose), 0.0, 1.0);
        vec2 tg = length(nn.xz) > 0.01 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0);
        vec2 ru = abs(nn.y) > 0.6 ? wp.xz : vec2(dot(wp.xz, tg), wp.y);
        float rh = abs(nn.y) > 0.6 ? 0.9 : 0.58, row = floor(ru.y / rh), fy = fract(ru.y / rh);
        float rr = texture2D(noiseTex, vec2(row * 0.0137 + 0.11, 0.21)).a, bl = 0.75 + 1.4 * rr;
        float qx = ru.x / bl + rr * 9.0, cell = floor(qx), fx = fract(qx);
        float tone = texture2D(noiseTex, vec2(cell * 0.0731, row * 0.0619) + 0.37).a, alt = texture2D(noiseTex, vec2(cell * 0.113, row * 0.087) + 0.5).r;
        float jx = min(fx, 1.0 - fx) * bl, jy = min(fy, 1.0 - fy) * rh, jw = 0.024 + 0.04 * smoothstep(0.5, 0.9, n2);
        float mortar = mix(smoothstep(0.0, jw, jx) * smoothstep(0.0, jw, jy), 1.0, loose);
        float lip = mix(smoothstep(0.8, 0.96, fy) * 0.2 - (1.0 - smoothstep(0.0, 0.25, fy)) * 0.2 - (1.0 - smoothstep(0.0, 0.06 / bl, min(fx, 1.0 - fx))) * 0.12, 0.0, loose);
        vec3 st = diffuseColor.rgb * (0.68 + 0.5 * tone) * (1.0 + lip) * (0.86 + 0.22 * n3) * (0.9 + 0.18 * n1);
        st *= mix(vec3(1.0), vec3(1.1, 0.98, 0.82), step(0.78, alt)) * mix(vec3(1.0), vec3(0.78, 0.8, 0.84), step(alt, 0.1));
        st *= 1.0 - 0.16 * smoothstep(0.84, 0.94, texture2D(noiseTex, ru * 2.1).r);
        float streak = texture2D(noiseTex, vec2(ru.x * 0.45, ru.y * 0.012)).r;
        st *= 0.8 + 0.32 * streak;
        st = mix(st, vec3(0.15, 0.14, 0.12), (1.0 - mortar) * (0.85 - 0.2 * damp));
        float lich = smoothstep(0.74, 0.84, n2 + 0.22 * n3 - 0.08) * (1.0 - damp) * (1.0 - abs(nn.y) * 0.5);
        st = mix(st, st * vec3(1.25, 1.27, 1.2) + vec3(0.04), lich * 0.4);
        float gold = smoothstep(0.8, 0.86, texture2D(noiseTex, ru * 0.31 + 0.7).g) * smoothstep(0.45, 0.7, n3);
        st = mix(st, vec3(0.62, 0.45, 0.16), gold * 0.35 * (1.0 - 0.6 * damp));
        st = mix(st, st * vec3(0.66, 0.7, 0.6), damp * 0.6);
        float moss = max(smoothstep(0.35, 0.75, nn.y) * smoothstep(0.5, 0.7, n2 + 0.15 * damp) * 0.8, damp * max((1.0 - mortar) * 0.8, smoothstep(0.62, 0.82, n1 + 0.2 * n3 + 0.12 * damp) * 0.8));
        moss = max(moss, (1.0 - mortar) * smoothstep(0.66, 0.82, n1) * 0.6);
        st = mix(st, vec3(0.1, 0.14, 0.045) * (0.7 + 0.6 * n3), clamp(moss, 0.0, 1.0) * 0.8);
        diffuseColor.rgb = st;
      }
      else if (id > 12.5) { kEm = mix(vec3(1.0, 0.55, 0.14), vec3(0.62, 0.3, 1.0), uCorrupt) * 1.1 * (0.85 + 0.15 * sin(uTime * 1.1 + wp.y * 0.2)); diffuseColor.rgb *= 0.3; }
      else if (id > 9.5) { /* a pane takes the hue of its ink, never its shade: white is the plain glass, a colour stained (Session 3241) */
        vec3 tint = diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, 0.001));
        kEm = mix(vec3(0.78, 0.86, 1.0) * 1.1, vec3(0.05, 0.07, 0.14), uNight) * tint; diffuseColor.rgb *= 0.2; }
      else if (id > 8.5) { kEm = mix(vec3(1.0, 0.42, 0.08), vec3(0.6, 0.35, 1.0), uCorrupt) * (1.6 + 0.8 * sin(uTime * 9.0 + wp.x * 3.0) * n3); diffuseColor.rgb *= 0.3; }
      kEm += diffuseColor.rgb * vec3(1.0, 0.6, 0.32) * 0.5 * inner;
    }`,
    flight: 'outgoingLight += kEm;',
  });
  return mat;
}
