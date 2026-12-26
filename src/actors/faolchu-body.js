/* global THREE */
// The Faolchú's body, and how it moves (backlog 5.7; Session 3681). Michael's words for it are docs/lore_canon.md's:
// "Wolf-shaped, hunched, with extra arms emerging from a spine seam that glows red where the binding ran out of pattern,
// and traceries of half-formed sigil-script along its sides … a creature that looks like both attempts at once."
//
// The trunk is one hull, a wolf's drawn over a frame that is not a wolf's: too much chest, a back arched like a horse's
// (2.6 m at its top), a waist like a hound's. It is open along the top, from the rump to the withers: two burnt lips, and
// between them a trough that burns. The lips are parted by one number (`tear`), and so is everything that hangs on it: the
// locks beside the seam, the roots of the arms. The arms are a person's but for their length, bare, ash-pale, and black
// where they come out of the fire. The coat is laid in locks over the hull and kept off two bands of each flank, where
// the script is.
//
// Its light is three numbers, `seam`, `script` and `white` (how far the red has gone to white); very little goes a long way
// in the bloom. Its end is a fourth, `unmake`: every lock carries a way of its own to go, and the hull goes in holes.
//
// It moves by its feet: each one is put down somewhere in the world and stays there until it steps, and the leg is worked
// out from the hip to it. So are the arms, from their roots to wherever a pose says the hand is.
import { lambert, RIM } from '../render/shared.js';
import { Builder, makeSkeleton } from './rig.js';
import { Zones } from '../world/collide.js';
import { clamp, damp, angDelta, smooth, sat, lerp, rng, TAU } from '../core/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const _c0 = new THREE.Color(), _c1 = new THREE.Color();
const mix = (a, b, t) => _c0.set(a).lerp(_c1.set(b), sat(t)).getHex();
const shade = (c, k) => _c0.set(c).multiplyScalar(k).getHex();

// ---- the trunk, by its own length (z, nose at −): where its middle is, half its width, how far it goes up and down
const TRUNK = [
  [1.42, 1.5, 0.07, 0.08, 0.1], [1.3, 1.52, 0.2, 0.22, 0.25], [1.02, 1.56, 0.31, 0.35, 0.36], [0.66, 1.76, 0.25, 0.39, 0.32], [0.34, 1.9, 0.285, 0.5, 0.46],
  [0.0, 1.88, 0.41, 0.71, 0.72], [-0.4, 1.77, 0.53, 0.8, 0.88], [-0.8, 1.66, 0.55, 0.72, 0.88], [-1.15, 1.58, 0.44, 0.54, 0.66], [-1.45, 1.54, 0.31, 0.38, 0.42], [-1.75, 1.51, 0.225, 0.27, 0.27], [-2.08, 1.5, 0.19, 0.2, 0.19],
];
function prof(z) {
  let i = 0; while (i < TRUNK.length - 2 && z < TRUNK[i + 1][0]) i++;
  const a = TRUNK[Math.max(0, i - 1)], b = TRUNK[i], c = TRUNK[i + 1], d = TRUNK[Math.min(TRUNK.length - 1, i + 2)], t = sat((z - b[0]) / (c[0] - b[0])), h = c[0] - b[0], t2 = t * t, t3 = t2 * t;
  return [1, 2, 3, 4].map((k) => { const m0 = c[0] === a[0] ? 0 : (c[k] - a[k]) / (c[0] - a[0]) * h, m1 = d[0] === b[0] ? 0 : (d[k] - b[k]) / (d[0] - b[0]) * h;
    return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m1; });
}
const SEAM0 = 0.98, SEAM1 = -1.42;
/* how much of a seam there is at `z`: none at either end, and never even */
const seamAt = (z) => (z > SEAM0 || z < SEAM1 ? 0 : Math.pow(Math.sin(Math.PI * (SEAM0 - z) / (SEAM0 - SEAM1)), 0.6) * (0.8 + 0.2 * Math.sin(z * 17) * Math.sin(z * 7.3 + 1)));
/* the ribs: how deep between two of them, 0 to 1, and where there are any */
const ribAt = (z, s) => { const on = smooth(0.36, 0.1, z) * smooth(-1.12, -0.85, z) * smooth(-0.92, -0.6, s) * smooth(0.72, 0.35, s); return on * (0.5 - 0.5 * Math.cos((z + s * 0.16) * TAU / 0.155)); };
function hull(z, th) {
  const [y, w, u, d] = prof(z), c = Math.cos(th), s = Math.sin(th), g = 1 - 0.055 * ribAt(z, s) - 0.05 * (z > -0.1 && z < 0.8 ? Math.exp(-Math.pow((s + 0.1) / 0.4, 2)) : 0);
  /* a keel to the breast and a ridge to the back: the round is drawn in at both */
  const k = s > 0 ? 1 - 0.2 * s * s : 1 - 0.28 * s * s * smooth(-0.2, -0.8, z);
  return [c * w * k * g, y + s * (s > 0 ? u : d), z];
}
function hullN(z, th) { const e = 0.012, a = sub(hull(z, th + e), hull(z, th - e)), b = sub(hull(z + e, th), hull(z - e, th)), n = norm(cross(a, b)), o = [Math.cos(th), Math.sin(th), 0]; return dot(n, o) < 0 ? [-n[0], -n[1], -n[2]] : n; }
const JOINTS = [['hips', 0.76], ['loin', 0.3], ['mid', -0.28], ['chest', -1.3], ['neck', -1.66], ['neck2', -2.0], ['head', -9]];
function trunkW(z) {
  for (let i = 0; i < JOINTS.length - 1; i++) { const j = JOINTS[i][1], e = i < 3 ? 0.24 : 0.15; if (z > j + e) return [JOINTS[i][0], 1]; if (z > j - e) { const t = smooth(j + e, j - e, z); return [JOINTS[i][0], 1 - t + 1e-3, JOINTS[i + 1][0], t + 1e-3]; } }
  return ['head', 1];
}

// ---- the bones. Arms are bound straight out to the sides: nobody ever sees them so
const ARM = { up: 1.08, fore: 1.12, x: 0.17, y: 2.36, z: -0.36 };
const LR = { 0: 'l', 1: 'r' };
const BONES = [
  ['hips', null, 0, 1.6, 1.0], ['loin', 'hips', 0, 1.85, 0.76], ['mid', 'loin', 0, 1.95, 0.3], ['chest', 'mid', 0, 1.8, -0.28], ['neck', 'chest', 0, 1.56, -1.3], ['neck2', 'neck', 0, 1.53, -1.66], ['head', 'neck2', 0, 1.52, -2.0], ['jaw', 'head', 0, 1.42, -2.06],
  ['t1', 'hips', 0, 1.6, 1.32], ['t2', 't1', 0, 1.42, 1.66], ['t3', 't2', 0, 1.16, 1.96],
];
for (const [n, s] of [['0', 1], ['1', -1]]) BONES.push(
  ['f' + LR[n] + 'U', 'chest', 0.36 * s, 1.42, -0.98], ['f' + LR[n] + 'L', 'f' + LR[n] + 'U', 0.4 * s, 0.98, -0.62], ['f' + LR[n] + 'P', 'f' + LR[n] + 'L', 0.4 * s, 0.24, -0.78],
  ['h' + LR[n] + 'U', 'hips', 0.24 * s, 1.5, 0.95], ['h' + LR[n] + 'L', 'h' + LR[n] + 'U', 0.32 * s, 1.04, 0.5], ['h' + LR[n] + 'M', 'h' + LR[n] + 'L', 0.32 * s, 0.56, 1.14], ['h' + LR[n] + 'P', 'h' + LR[n] + 'M', 0.32 * s, 0.1, 0.98]);
const ARMB = [];
for (const [n, s] of [['0', 1], ['1', -1]]) { const x = (d) => (ARM.x + d) * s; ARMB.push(['aU' + n, 'chest', x(0), ARM.y, ARM.z], ['aL' + n, 'aU' + n, x(ARM.up), ARM.y, ARM.z], ['aH' + n, 'aL' + n, x(ARM.up + ARM.fore), ARM.y, ARM.z], ['aF' + n, 'aH' + n, x(ARM.up + ARM.fore + 0.2), ARM.y, ARM.z], ['aG' + n, 'aF' + n, x(ARM.up + ARM.fore + 0.36), ARM.y, ARM.z], ['aT' + n, 'aH' + n, x(ARM.up + ARM.fore + 0.06), ARM.y, ARM.z - 0.06]); }

// ---- the builder: the rig's, with three more things to a corner: how it burns, which way the tear takes it, and which
// way it goes at the end
class Maker extends Builder {
  constructor(defs) { super(defs); this.gl = []; this.te = []; this.fl = []; this.nn = []; this.g = 0; this.tw = null; this.go = [0, 0, 0]; }
  v(p, col, w, n) { this.gl.push(this.g); const t = this.tw ? this.tw(p) : [0, 0, 0]; this.te.push(t[0], t[1], t[2]); this.fl.push(...this.go); if (n) this.nn.push([this.pos.length / 3, n]); return this.vert(p[0], p[1], p[2], col, w); }
  /* a face, turned to look the way of `out` */
  tri(a, b, c, out) { const P = (i) => [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], n = cross(sub(P(b), P(a)), sub(P(c), P(a))); if (dot(n, out) < 0) this.ind.push(a, c, b); else this.ind.push(a, b, c); }
  /* rings of points, each joined to the next */
  skin(rings, closed, mid) {
    for (let i = 0; i < rings.length - 1; i++) { const A = rings[i], B = rings[i + 1], n = A.length, m = closed ? n : n - 1;
      for (let k = 0; k < m; k++) { const k1 = (k + 1) % n, P = (j) => [this.pos[j * 3], this.pos[j * 3 + 1], this.pos[j * 3 + 2]], q = P(A[k]), r = P(B[k1]), out = mid ? sub([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2, (q[2] + r[2]) / 2], mid(i)) : [0, 1, 0]; this.tri(A[k], A[k1], B[k], out); this.tri(A[k1], B[k1], B[k], out); } }
  }
  /* a limb: rounds of `ra` across (the way of `side`) and `rb` through, along its points */
  limb(pts, side, o = {}) {
    const seg = o.seg || 9, rings = pts.map((q, i) => {
      const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p, t = norm(sub(b, a)), v = norm(cross(t, side)), u = norm(cross(v, t));
      const row = []; for (let k = 0; k < seg; k++) { const th = k / seg * TAU, c = Math.cos(th), s = Math.sin(th), g = o.shape ? o.shape(i, c, s) : 1; row.push(this.v([0, 1, 2].map((j) => q.p[j] + u[j] * c * q.ra * g + v[j] * s * (q.rb ?? q.ra) * g), typeof q.c === 'function' ? q.c(c, s) : q.c, q.w)); }
      return row;
    });
    this.skin(rings, true, (i) => pts[i].p.map((x, j) => (x + pts[i + 1].p[j]) / 2));
    for (const [i, sg] of [[0, -1], [pts.length - 1, 1]]) { const q = pts[i], o2 = pts[i + (i ? -1 : 1)].p, out = sub(q.p, o2), c = this.v(q.p, typeof q.c === 'function' ? q.c(0, 0) : q.c, q.w); for (let k = 0; k < seg; k++) this.tri(c, rings[i][k], rings[i][(k + 1) % seg], out); }
    return rings;
  }
  /* a spike: a claw, a tooth, a splinter of bone */
  spike(p, dir, len, r, col, tip, w, bend = [0, 0, 0]) {
    const s = norm(Math.abs(dir[1]) > 0.9 ? cross(dir, [1, 0, 0]) : cross(dir, [0, 1, 0])), v = cross(dir, s), m = add(add(p, dir, len * 0.5), bend, 0.35), e = add(add(p, dir, len), bend), R = [];
    for (const [c, k, col2] of [[p, 1, col], [m, 0.62, mix(col, tip, 0.5)]]) { const row = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; row.push(this.v(add(add(c, s, Math.cos(a) * r * k), v, Math.sin(a) * r * k), col2, w)); } R.push(row); }
    this.skin(R, true, () => add(p, dir, len * 0.25)); const t = this.v(e, tip, w); for (let i = 0; i < 4; i++) { const a = R[1][i], b = R[1][(i + 1) % 4], q = [(this.pos[a * 3] + this.pos[b * 3]) / 2, (this.pos[a * 3 + 1] + this.pos[b * 3 + 1]) / 2, (this.pos[a * 3 + 2] + this.pos[b * 3 + 2]) / 2]; this.tri(a, b, t, sub(q, m)); }
  }
  /* a lock of the coat: rooted under the hull, ridged, curled and drawn to a point. It is lit as the hull under it is, a
     little to one side of the ridge and a little to the other, so it reads as hair and not as a quill */
  lock(p, n, dir, len, wid, c0, c1, w, o = {}) {
    let s = cross(dir, n); if (Math.hypot(...s) < 0.05) s = cross(dir, [0.3, 0.9, 0.2]); s = norm(s);
    const at = (a, b, c) => { const q = add(add(add(p, n, a), s, b), dir, c); q[1] -= (o.droop || 0) * Math.pow(c / len, 2) * len; return q; };
    const cm = mix(c0, c1, 0.5), nl = norm(add(n, s, 0.3)), nr = norm(add(n, s, -0.3)), R = o.roll || 0;
    const q = [[at(-0.03, wid, 0), c0, nl], [at(-0.03, -wid, 0), c0, nr], [at(wid * 0.35, 0, len * 0.12), c0, n], [at(0.0, wid * 0.8 + R * 0.4, len * 0.5), cm, nl], [at(0.0, -wid * 0.8 + R * 0.4, len * 0.5), cm, nr], [at(wid * 0.36, R * 0.4, len * 0.52), cm, n], [at(0.012, R, len), c1, n]];
    const go = this.go; this.go = add([n[0] * 0.7, n[1] * 0.5 + 0.5, n[2] * 0.7 + 0.25], [this.rnd() - 0.5, this.rnd() - 0.2, this.rnd() - 0.5], 1.2).map((x) => x * (0.5 + this.rnd()));
    const i = q.map((k) => this.v(k[0], k[1], w, k[2])); this.go = go;
    for (const [a, b, c] of [[0, 3, 2], [3, 5, 2], [1, 2, 4], [2, 5, 4], [3, 6, 5], [5, 6, 4]]) this.tri(i[a], i[b], i[c], a === 0 || (a === 3) ? nl : nr);
  }
  make() {
    const g = this.geometry(), nor = g.attributes.normal;
    for (const [i, n] of this.nn) nor.setXYZ(i, n[0], n[1], n[2]);
    g.setAttribute('aBurn', new THREE.Float32BufferAttribute(this.gl, 1)); g.setAttribute('aTear', new THREE.Float32BufferAttribute(this.te, 3)); g.setAttribute('aGo', new THREE.Float32BufferAttribute(this.fl, 3));
    return g;
  }
}
const lay = (n, d, lift) => { const k = dot(d, n); return norm(add(d, n, lift - k)); };

/* the colours: soot in the roots, ash at the ends */
const C = { skin: 0x1c1816, root: 0x211c1a, fur: 0x3d3632, ash: 0x857c72, char: 0x0b0909, bone: 0xb9ad96, claw: 0x17130f, arm: 0x8d8076, armD: 0x4e433d, gum: 0x3a1614, maw: 0x240a0a, scar: 0x6b5a50 };

/* how a corner is taken when the seam tears: out from it, and up a little, less the further from it */
const tearAt = (p) => { const k = seamAt(p[2]); if (!k) return [0, 0, 0]; const [y, , u] = prof(p[2]), e = Math.exp(-Math.pow(p[0] / 0.2, 2)) * smooth(y + u * 0.45, y + u * 0.85, p[1]); return [(p[0] < 0 ? -1 : 1) * e * k, 0.32 * e * k, 0]; };

/** The shape, built once for each of the two there are: the Faolchú, and the lesser that comes off it. */
const _geo = {};
function shape(lesser) {
  const kind = lesser ? 'less' : 'whole'; if (_geo[kind]) return _geo[kind];
  const R = rng('faolchu:' + kind), B = new Maker(lesser ? BONES : BONES.concat(ARMB)); B.rnd = R;
  const tone = (p) => { const t = 0.5 + 0.5 * Math.sin(p[2] * 5.1 + p[1] * 3 + Math.sin(p[1] * 7 + p[0] * 4)); return t; };

  /* the hull. Its rings are cut open at the top where the seam is */
  const zs = []; for (let i = 0; i <= 62; i++) zs.push(1.42 - 3.5 * i / 62);
  const SEG = 34, gapAt = (z) => 0.024 * seamAt(z); B.tw = tearAt;
  B.skin(zs.map((z) => { const [, w, ] = prof(z), e = Math.asin(Math.min(0.9, gapAt(z) / (w * 0.8))), row = [];
    for (let k = 0; k <= SEG; k++) { const th = Math.PI / 2 + e + (TAU - 2 * e) * k / SEG, p = hull(z, th), s = Math.sin(th), lip = seamAt(z) * Math.exp(-Math.pow(p[0] / 0.09, 2)) * (s > 0 ? 1 : 0);
      let c = shade(mix(C.skin, C.fur, 0.25 + 0.3 * tone(p)), 1 - 0.62 * ribAt(z, s)); c = mix(c, C.char, lip * 1.2); if (s < -0.75) c = shade(c, 0.75);
      row.push(B.v(p, c, trunkW(z))); } return row; }), false, (i) => { const [y] = prof(zs[i]); return [0, y, zs[i]]; });
  /* what is between the lips: a trough, burning at the bottom */
  const sz = []; for (let i = 0; i <= 44; i++) sz.push(SEAM0 - (SEAM0 - SEAM1) * i / 44);
  const tops = sz.map((z) => { const [y, , u] = prof(z), g = gapAt(z) + 0.004, k = seamAt(z), jag = 0.5 + 0.5 * Math.sin(z * 31) * Math.sin(z * 13), row = [];
    for (const [x, dy, b, tw] of [[-1, 0.0, 0.25, 1], [-0.85, -0.07, 0.7, 0.85], [-0.3, -0.19 - 0.05 * jag, 1, 0.3], [0.3, -0.19 - 0.05 * jag, 1, 0.3], [0.85, -0.07, 0.7, 0.85], [1, 0.0, 0.25, 1]]) { B.g = b * k; B.tw = () => [Math.sign(x) * tw * k, 0.32 * tw * k * (tw > 0.5 ? 1 : 0), 0]; row.push(B.v([x * g, y + u + dy * k - 0.012, z], 0x1a0503, trunkW(z))); } return row; });
  B.g = 0; B.skin(tops, false);
  /* and across it, what still holds: a few cords, from lip to lip */
  B.tw = tearAt;
  for (let i = 0; i < (lesser ? 6 : 15); i++) { const z = lerp(SEAM0 - 0.25, SEAM1 + 0.2, (i + R() * 0.7) / 15 * (lesser ? 2.4 : 1)), [y, , u] = prof(z), x = gapAt(z) + 0.03, z2 = z + (R() - 0.5) * 0.12, w = trunkW(z), r = 0.007 + R() * 0.008; B.limb([-1, -0.4, 0.4, 1].map((k) => ({ p: [x * k, y + u - (1 - k * k) * 0.035 + 0.004, lerp(z, z2, (k + 1) / 2)], ra: r * (1 + k * k), c: mix(C.char, 0x3a1512, 0.5), w })), [0, 0, 1], { seg: 4 }); }

  /* legs: a wolf's, on longer bones. The top of each is meat laid on the trunk */
  B.tw = null; const meat = [], leg = (c, k) => shade(mix(C.skin, C.fur, 0.35 + 0.35 * k), c);
  for (const [n, s] of [['0', 1], ['1', -1]]) {
    const X = [1, 0, 0], fU = 'f' + LR[n] + 'U', fL = 'f' + LR[n] + 'L', fP = 'f' + LR[n] + 'P', hU = 'h' + LR[n] + 'U', hL = 'h' + LR[n] + 'L', hM = 'h' + LR[n] + 'M', hP = 'h' + LR[n] + 'P', x = (v) => v * s;
    meat.push([B.limb([{ p: [x(0.31), 1.98, -0.62], ra: 0.09, rb: 0.16, c: leg(1, 0.6), w: ['chest', 1] }, { p: [x(0.4), 1.75, -0.78], ra: 0.15, rb: 0.25, c: leg(1.1, 0.8), w: ['chest', 0.8, fU, 0.2] }, { p: [x(0.41), 1.45, -0.92], ra: 0.17, rb: 0.24, c: leg(1.1, 0.8), w: ['chest', 0.35, fU, 0.65] }, { p: [x(0.42), 1.2, -0.79], ra: 0.145, rb: 0.2, c: leg(1, 0.6), w: [fU, 1] }, { p: [x(0.41), 0.99, -0.64], ra: 0.122, rb: 0.16, c: leg(0.9, 0.4), w: [fU, 0.5, fL, 0.5] },
      { p: [x(0.4), 0.84, -0.645], ra: 0.12, rb: 0.142, c: leg(0.9, 0.4), w: [fL, 1] }, { p: [x(0.4), 0.56, -0.71], ra: 0.088, rb: 0.106, c: leg(0.75, 0.2), w: [fL, 1] }, { p: [x(0.4), 0.3, -0.765], ra: 0.088, rb: 0.092, c: leg(0.7, 0.1), w: [fL, 0.8, fP, 0.2] }, { p: [x(0.4), 0.21, -0.79], ra: 0.09, rb: 0.088, c: leg(0.7, 0.1), w: [fP, 1] }, { p: [x(0.4), 0.09, -0.84], ra: 0.102, rb: 0.092, c: leg(0.7, 0.1), w: [fP, 1] }], X, { seg: 10 }), 0.78]);
    meat.push([B.limb([{ p: [x(0.08), 1.84, 0.84], ra: 0.05, rb: 0.08, c: leg(1, 0.6), w: ['hips', 1] }, { p: [x(0.18), 1.74, 0.86], ra: 0.12, rb: 0.2, c: leg(1, 0.6), w: ['hips', 1] }, { p: [x(0.27), 1.6, 0.9], ra: 0.16, rb: 0.3, c: leg(1.1, 0.8), w: ['hips', 0.6, hU, 0.4] }, { p: [x(0.31), 1.33, 0.78], ra: 0.15, rb: 0.27, c: leg(1.1, 0.8), w: [hU, 1] }, { p: [x(0.32), 1.08, 0.56], ra: 0.105, rb: 0.17, c: leg(1, 0.6), w: [hU, 0.5, hL, 0.5] },
      { p: [x(0.32), 0.95, 0.64], ra: 0.09, rb: 0.14, c: leg(0.95, 0.5), w: [hL, 1] }, { p: [x(0.32), 0.75, 0.89], ra: 0.06, rb: 0.08, c: leg(0.8, 0.3), w: [hL, 1] }, { p: [x(0.32), 0.58, 1.12], ra: 0.062, rb: 0.084, c: leg(0.7, 0.1), w: [hL, 0.5, hM, 0.5] }, { p: [x(0.32), 0.34, 1.07], ra: 0.06, rb: 0.07, c: leg(0.7, 0.1), w: [hM, 1] }, { p: [x(0.32), 0.12, 0.985], ra: 0.072, rb: 0.076, c: leg(0.7, 0.1), w: [hM, 0.4, hP, 0.6] }], X, { seg: 10 }), 1]);
    /* the paws: four long toes, each a knuckle and a claw, spread as a foot spreads under a weight (the forefeet carry most of it) */
    for (const [b, cx, cz, big] of [[fP, 0.4, -0.86, 1.5], [hP, 0.32, 0.94, 1.2]]) {
      B.limb([{ p: [x(cx), 0.13, cz + 0.05], ra: 0.075 * big, rb: 0.065, c: leg(0.7, 0.1), w: [b, 1] }, { p: [x(cx), 0.075, cz - 0.05], ra: 0.105 * big, rb: 0.065, c: leg(0.75, 0.15), w: [b, 1] }, { p: [x(cx), 0.05, cz - 0.13], ra: 0.1 * big, rb: 0.045, c: leg(0.7, 0.1), w: [b, 1] }], X, { seg: 8 });
      for (let k = 0; k < 4; k++) { const f = (k - 1.5) / 1.5, tx = x(cx) + f * 0.082 * big, th = 0.62 + 0.38 * big, l = (0.19 - Math.abs(f) * 0.045) * th, dx = f * 0.085 * big; B.limb([{ p: [tx, 0.06, cz - 0.06], ra: 0.036 * th, rb: 0.04 * th, c: leg(0.75, 0.2), w: [b, 1] }, { p: [tx + dx * 0.5, 0.085, cz - 0.06 - l * 0.55], ra: 0.04 * th, rb: 0.044 * th, c: leg(0.9, 0.4), w: [b, 1] }, { p: [tx + dx, 0.035, cz - 0.06 - l], ra: 0.028 * th, rb: 0.028 * th, c: leg(0.7, 0.1), w: [b, 1] }], X, { seg: 6 }); B.spike([tx + dx, 0.045, cz - 0.05 - l], norm([f * 0.38, 0.05, -1]), 0.13 * th, 0.018 * th, C.claw, 0x5b5042, [b, 1], [0, -0.055, 0]); }
    }
  }
  /* the tail: thin, held low, more bone than brush */
  B.limb([[1.5, 1.3, 0.075, 't1'], [1.42, 1.5, 0.055, 't1'], [1.36, 1.68, 0.042, 't2'], [1.2, 1.86, 0.034, 't2'], [1.05, 2.02, 0.026, 't3'], [0.84, 2.2, 0.012, 't3']].map(([y, z, r, b]) => ({ p: [0, y, z], ra: r, c: leg(0.8, 0.3), w: [b, 1] })), [1, 0, 0], { seg: 6 });

  head(B, R, lesser);

  /* the script: a stem along the flank and strokes across it, as the old letters are cut, and none of them finished. Two
     lines a side. Each stroke is a furrow in the hide, dark until it is lit, with a dull seam at the bottom of it; the coat is
     parted along them and falls back over their ends */
  const LINES = [[0.34, 0.5, -0.98], [-0.18, 0.12, -0.92]];
  const onHide = (z, th, s, lift = 0.008) => { const a = s > 0 ? th : Math.PI - th, p = hull(z, a), n = hullN(z, a); return [add(p, n, lift), n]; };
  const stroke = (...o) => { cut(...o.slice(0, 5), o[5] * 2.5, 0, C.char, 0.005); cut(...o, 0x1f0e0b, 0.009); };
  const cut = (z0, t0, z1, t1, s, wid, burn, col, lift) => { const N = 4, rows = [], back = [];
    for (let i = 0; i <= N; i++) { const k = i / N, z = lerp(z0, z1, k), th = lerp(t0, t1, k), [p, n] = onHide(z, th, s, lift), [q] = onHide(lerp(z0, z1, k + 0.05), lerp(t0, t1, k + 0.05), s), d = norm(sub(q, p)), a = norm(cross(d, n)), w = wid * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * k))); B.g = burn; rows.push([B.v(add(p, a, w), col, trunkW(z), n), B.v(add(p, a, -w), col, trunkW(z), n)]); back.push(n); }
    for (let i = 0; i < N; i++) { B.tri(rows[i][0], rows[i][1], rows[i + 1][0], back[i]); B.tri(rows[i][1], rows[i + 1][1], rows[i + 1][0], back[i]); } B.g = 0; };
  for (const s of [1, -1]) LINES.forEach(([th, a, b], li) => {
    const at = (z) => th + 0.06 * Math.sin(z * 4 + li * 2 + s) + (z < -0.6 ? (z + 0.6) * -0.25 : 0);
    for (let z = a; z > b;) { const l = 0.1 + R() * 0.16, z1 = Math.max(b, z - l); stroke(z, at(z), z1, at(z1), s, 0.008, 2); z = z1 - (R() < 0.3 ? 0.05 + R() * 0.05 : 0); }
    for (let z = a - 0.05; z > b + 0.05;) { const n = 1 + Math.floor(R() * 5), way = Math.floor(R() * 4), slant = (R() - 0.5) * 0.12;
      for (let i = 0; i < n && z > b + 0.03; i++) { const h = (0.1 + R() * 0.05) * (R() < 0.18 ? 0.45 : 1) * (1.0 / (0.6 + prof(z)[1])), up = way !== 1 ? h : -0.02, dn = way !== 0 ? h : -0.02; stroke(z + slant, at(z) + up * (way === 3 ? 1.5 : 1), z - slant, at(z) - dn * (way === 3 ? 1.5 : 1), s, 0.0085, 2); if (R() < 0.12) stroke(z, at(z) + h, z - 0.07, at(z) + h * 0.3, s, 0.007, 2); z -= 0.036 + R() * 0.012; }
      z -= 0.06 + R() * 0.07; }
  });
  const bare = (p, th0) => { const th = Math.abs(p[0]) < 1e-3 ? 1.5 : Math.asin(clamp(Math.sin(th0), -1, 1)); return LINES.some(([l, a, b]) => p[2] < a + 0.05 && p[2] > b - 0.05 && Math.abs(th - l) < 0.12); };

  // ---- the coat
  const N = lesser ? 900 : 3300, coatC = (p, th) => { const up = sat((Math.sin(th) + 0.5) / 1.4); return [shade(mix(C.root, C.fur, 0.3 * R()), 0.9), shade(mix(C.fur, C.ash, 0.06 + 0.3 * up * tone(p) + 0.4 * up * R() * R()), 0.82 + 0.3 * R())]; };
  B.tw = tearAt;
  for (let k = 0; k < N; k++) {
    const z = 1.32 - 3.25 * Math.pow(R(), 0.92), th = Math.PI / 2 + (R() < 0.5 ? 1 : -1) * (0.05 + R() * 2.95), p = hull(z, th), s = Math.sin(th), n = hullN(z, th), mane = smooth(-0.55, -1.2, z) * smooth(-2.0, -1.7, z);
    if (bare(p, th)) { if (R() < 0.9) continue; }
    /* mange: the ribs and the waist show through; the mane, the breast and the ridge are thick */
    const thin = smooth(0.7, 0.3, z) * smooth(-0.95, -0.5, z) * smooth(0.75, 0.4, s) * smooth(-0.95, -0.5, s); if (R() < thin * 0.62) continue;
    const near = Math.abs(p[0]) < 0.1 && s > 0 ? seamAt(z) : 0, belly = smooth(-0.6, -0.95, s) * smooth(-0.2, -0.6, z);
    let len = 0.16 + R() * 0.15 + mane * 0.2 + belly * 0.14 - thin * 0.05, [c0, c1] = coatC(p, th); if (near) { c0 = C.char; c1 = mix(C.char, c1, 0.25); len *= 0.8; }
    const flow = [Math.sign(p[0]) * (0.2 + 1.6 * near), -0.45 - 0.5 * belly - 0.35 * mane * (s > 0 ? 1 : 0.4), 1]; B.lock(p, n, lay(n, flow, 0.05 + 0.06 * mane + 0.16 * near + R() * R() * 0.16), len, 0.021 + R() * 0.019 + mane * 0.008, c0, c1, trunkW(z), { droop: 0.1 + 0.25 * belly, roll: (R() - 0.5) * 0.11 });
  }
  /* the hackles: long, along both lips of the seam and on up the neck, and standing */
  for (let k = 0; k < (lesser ? 90 : 300); k++) { const z = lerp(0.9, -1.9, R()), sd = R() < 0.5 ? 1 : -1, th = Math.PI / 2 - sd * (0.13 + R() * 0.3), p = hull(z, th), n = hullN(z, th), burnt = seamAt(z); B.lock(p, n, lay(n, [sd * 1.0, 0.1, 1], 0.25 + R() * 0.3), 0.2 + R() * 0.24, 0.02 + R() * 0.016, C.char, mix(C.char, C.ash, (1 - burnt * 0.7) * R() * 0.7), trunkW(z), { roll: (R() - 0.5) * 0.08 }); }
  B.tw = null;
  /* on the legs, shorter; long behind the forearm and the thigh */
  const blend = (a, b, t) => { const o = {}; for (const [w, k] of [[a, 1 - t], [b, t]]) for (let i = 0; i < w.length; i += 2) o[w[i]] = (o[w[i]] || 0) + w[i + 1] * k + 1e-4; return Object.entries(o).flat(); };
  const legLocks = (n, s, rows, m) => { for (let k = 0; k < m; k++) { let t = R() * (rows.length - 1), i = Math.floor(t); t -= i; const a = rows[i], b = rows[i + 1], th = R() * TAU, c = Math.cos(th), sn = Math.sin(th), p = [0, 1, 2].map((j) => lerp(a[j], b[j], t)), r = lerp(a[3], b[3], t), r2 = lerp(a[4], b[4], t); p[0] = p[0] * s + c * r; p[2] += sn * r2; const nn = norm([c, 0, sn]), back = sn > 0.4 ? 1 : 0, [c0, c1] = coatC(p, 0.4); if (c * s < -0.85 && i < 2) continue; B.lock(p, nn, lay(nn, [c * 0.15, -1, 0.35 + 0.3 * back], 0.08 + 0.08 * back), (0.1 + R() * 0.08) * lerp(a[5], b[5], t) * (1 + back * 0.5), 0.017 + 0.02 * lerp(a[5], b[5], t) * R(), c0, c1, blend(a[6], b[6], t)); } };
  for (const [n, s] of [['0', 1], ['1', -1]]) {
    legLocks(n, s, [[0.33, 1.95, -0.64, 0.1, 0.17, 1.5, ['chest', 1]], [0.41, 1.72, -0.79, 0.15, 0.25, 1.5, ['chest', 0.7, 'f' + LR[n] + 'U', 0.3]], [0.415, 1.45, -0.92, 0.175, 0.245, 1.4, ['f' + LR[n] + 'U', 1]], [0.42, 1.14, -0.76, 0.14, 0.19, 1.2, ['f' + LR[n] + 'U', 0.7, 'f' + LR[n] + 'L', 0.3]], [0.4, 0.9, -0.65, 0.12, 0.145, 1.05, ['f' + LR[n] + 'L', 1]], [0.4, 0.3, -0.77, 0.084, 0.088, 0.6, ['f' + LR[n] + 'L', 1]]], lesser ? 120 : 380);
    legLocks(n, s, [[0.1, 1.84, 0.84, 0.07, 0.12, 1.5, ['hips', 1]], [0.19, 1.73, 0.86, 0.14, 0.23, 1.5, ['hips', 1]], [0.27, 1.6, 0.9, 0.17, 0.305, 1.4, ['hips', 0.6, 'h' + LR[n] + 'U', 0.4]], [0.31, 1.33, 0.78, 0.158, 0.28, 1.4, ['h' + LR[n] + 'U', 1]], [0.32, 1.25, 0.72, 0.135, 0.23, 1.2, ['h' + LR[n] + 'U', 1]], [0.32, 1.0, 0.6, 0.095, 0.15, 1, ['h' + LR[n] + 'U', 0.3, 'h' + LR[n] + 'L', 0.7]], [0.32, 0.66, 1.0, 0.05, 0.07, 0.6, ['h' + LR[n] + 'L', 1]]], lesser ? 100 : 330);
  }
  /* and on the meat of the shoulder and the thigh, from the very skin of it */
  const at3 = (i) => [B.pos[i * 3], B.pos[i * 3 + 1], B.pos[i * 3 + 2]], names = Object.keys(B.idx);
  for (const [rows, big] of meat) for (let k = 0; k < (lesser ? 60 : 210); k++) { const i = Math.floor(R() * 3.6), row = rows[i], j = Math.floor(R() * row.length), t = R(), a = row[j], b = rows[i + 1][j], c = at3(row[(j + 1) % row.length]), u = R(), mid = row.reduce((m, q) => add(m, at3(q), 1 / row.length), [0, 0, 0]), p0 = at3(a), p = [0, 1, 2].map((q) => lerp(lerp(p0[q], c[q], u), at3(b)[q], t)), n = norm(sub(lerp(0, 1, u) < 0.5 ? p0 : c, mid)), w = [];
    if (n[0] * Math.sign(p[0]) < -0.3) continue; for (let q = 0; q < 4; q++) if (B.sw[b * 4 + q] > 0) w.push(names[B.si[b * 4 + q]], B.sw[b * 4 + q]); const [c0, c1] = coatC(p, 0.4); B.lock(p, n, lay(n, [Math.sign(p[0]) * 0.1, -0.7, 0.75], 0.08 + R() * 0.08), (0.14 + R() * 0.12) * big, 0.024 + R() * 0.014, c0, c1, w, { roll: (R() - 0.5) * 0.08 }); }
  for (let k = 0; k < (lesser ? 24 : 70); k++) { const t = R(), y = 1.48 - 0.66 * t * (0.6 + 0.4 * t), z = 1.36 + 0.86 * t, th = R() * TAU, n = norm([Math.cos(th), Math.sin(th), 0.1]), r = 0.07 * (1 - t * 0.7); B.lock(add([0, y, z], n, r), n, lay(n, [0, -0.7, 1], 0.12), 0.14 + R() * 0.12, 0.028, C.root, shade(mix(C.fur, C.ash, R() * 0.5), 0.9), [t < 0.35 ? 't1' : t < 0.7 ? 't2' : 't3', 1], { droop: 0.2 }); }

  if (!lesser) arms(B, R);
  const geo = B.make(); geo.computeBoundingSphere(); return (_geo[kind] = { geo, lesser });
}

/* the head: a wolf's skull, longer, with the hide drawn tight on it, and a jaw hung further back than any wolf's */
function head(B, R, lesser) {
  /* drawn to a wolf's own measure, and then a third heavier in the skull than long in the nose */
  B.xf = (x, y, z) => [x * 1.34, 1.52 + (y - 1.5) * 1.36, -1.96 + (z + 1.96) * (z > -2.32 ? 1.22 : 1) + (z > -2.32 ? 0 : -0.079 + (z + 2.32) * -0.12)];
  const H = ['head', 1], J = ['jaw', 1], y0 = 1.5, col = (k, c, s) => shade(mix(C.skin, C.fur, 0.3 + 0.4 * k + 0.25 * sat(s)), 1);
  /* [z, y of its middle, half width, up, down] */
  const S = [[-1.96, 0.02, 0.17, 0.17, 0.12], [-2.08, 0.06, 0.2, 0.18, 0.13], [-2.2, 0.06, 0.195, 0.16, 0.12], [-2.3, 0.04, 0.165, 0.13, 0.1], [-2.39, 0.015, 0.115, 0.095, 0.075], [-2.5, 0.0, 0.092, 0.075, 0.06], [-2.64, -0.015, 0.082, 0.066, 0.05], [-2.76, -0.025, 0.072, 0.06, 0.042], [-2.82, -0.03, 0.045, 0.04, 0.03]];
  const SEG = 14; B.skin(S.map(([z, y, w, u, d], i) => { const row = []; for (let k = 0; k < SEG; k++) { const th = k / SEG * TAU, c = Math.cos(th), s = Math.sin(th); let x = c * w, yy = s * (s > 0 ? u : d); /* the brow hangs over the eye, the cheek stands out under it, and the bridge is sharp */ if (i >= 2 && i <= 3 && s > 0.3 && s < 0.8) { x *= 1.08; yy *= 1.06; } if (i === 4 && s > 0.1) x *= 0.86; if (i > 4 && s > 0.2) x *= 0.78; row.push(B.v([x, y0 + y + yy, z], s < -0.75 && i > 2 ? C.maw : col(1 - i / 9, c, s), H)); } return row; }), true, (i) => [0, y0 + S[i][1], S[i][0]]);
  { const [z, y] = S[S.length - 1], c = B.v([0, y0 + y, z - 0.012], 0x0c0a0a, H); const n = B.pos.length / 3 - 1; for (let k = 0; k < SEG; k++) B.tri(n, n - SEG + k, n - SEG + (k + 1) % SEG, [0, 0, -1]); }
  /* the nose, and what is torn off it */
  B.limb([{ p: [0, 1.5, -2.78], ra: 0.045, rb: 0.03, c: 0x0c0a0a, w: H }, { p: [0, 1.495, -2.84], ra: 0.04, rb: 0.03, c: 0x0c0a0a, w: H }, { p: [0, 1.485, -2.865], ra: 0.02, rb: 0.015, c: 0x0c0a0a, w: H }], [1, 0, 0], { seg: 7 });
  /* the lower jaw, two bars that meet, and the floor of the mouth between them */
  const Jw = [[-2.02, -0.09, 0.15, 0.06], [-2.18, -0.13, 0.145, 0.06], [-2.32, -0.13, 0.115, 0.05], [-2.48, -0.115, 0.08, 0.042], [-2.62, -0.105, 0.066, 0.036], [-2.73, -0.1, 0.05, 0.03], [-2.775, -0.095, 0.025, 0.02]];
  B.limb(Jw.map(([z, y, w, h]) => ({ p: [0, y0 + y, z], ra: w, rb: h, w: J, c: (c, s) => C.root })), [1, 0, 0], { seg: 10 });
  B.limb(Jw.slice(1, 6).map(([z, y, w, h]) => ({ p: [0, y0 + y + h * 0.72, z + 0.02], ra: w * 0.72, rb: 0.022, w: J, c: C.maw })), [1, 0, 0], { seg: 8 });
  /* teeth: too many, no two the same, and the gum drawn back from them */
  for (const s of [1, -1]) {
    for (let k = 0; k < 9; k++) { const t = k / 8, z = lerp(-2.76, -2.24, t), w = lerp(0.056, 0.125, Math.pow(t, 1.4)), fang = k === 1 ? 2.3 : k === 6 ? 1.5 : 1, l = (0.042 + R() * 0.02) * fang; B.limb([{ p: [s * w, y0 - 0.055, z - 0.022], ra: 0.014, c: C.gum, w: H }, { p: [s * w, y0 - 0.055, z + 0.03], ra: 0.014, c: C.gum, w: H }], [1, 0, 0], { seg: 4 }); B.spike([s * w, y0 - 0.05, z], norm([s * 0.12, -1, -0.08 + (R() - 0.5) * 0.25]), l, 0.012 * (fang > 2 ? 1.35 : 1), shade(C.bone, 0.75), 0xd8cdb6, H, [0, 0, 0.012 * fang]); }
    for (let k = 0; k < 8; k++) { const t = k / 7, z = lerp(-2.735, -2.24, t), w = lerp(0.04, 0.112, Math.pow(t, 1.3)), fang = k === 1 ? 2.1 : 1; B.spike([s * w, y0 - 0.085, z], norm([s * 0.1, 1, -0.1 + (R() - 0.5) * 0.25]), (0.036 + R() * 0.018) * fang, 0.011 * (fang > 2 ? 1.3 : 1), shade(C.bone, 0.7), 0xd8cdb6, J, [0, 0, 0.012 * fang]); }
    /* the corner of the mouth, torn: cords from the cheek to the jaw */
    for (let k = 0; k < 3; k++) { const z = -2.1 - k * 0.055, x = 0.15 - k * 0.008; B.limb([{ p: [s * x, y0 - 0.03, z], ra: 0.014, c: C.gum, w: H }, { p: [s * (x + 0.006), y0 - 0.075, z - 0.012], ra: 0.007, c: C.maw, w: ['head', 0.5, 'jaw', 0.5] }, { p: [s * (x - 0.01), y0 - 0.12, z - 0.02], ra: 0.013, c: C.gum, w: J }], [0, 0, 1], { seg: 4 }); }
    /* the eye: small, deep and without colour. It is lit from inside, and only just */
    B.limb([{ p: [s * 0.1, y0 + 0.07, -2.335], ra: 0.026, rb: 0.016, c: 0x050404, w: H }, { p: [s * 0.133, y0 + 0.068, -2.35], ra: 0.021, rb: 0.012, c: 0x050404, w: H }], [0, 0, 1], { seg: 7 });
    B.g = 3; B.limb([{ p: [s * 0.126, y0 + 0.067, -2.349], ra: 0.011, rb: 0.0065, c: 0x6a5434, w: H }, { p: [s * 0.1365, y0 + 0.066, -2.352], ra: 0.007, rb: 0.004, c: 0x6a5434, w: H }], [0, 0, 1], { seg: 6 }); B.g = 0;
    B.limb([{ p: [s * 0.085, y0 + 0.128, -2.27], ra: 0.03, rb: 0.022, c: C.root, w: H }, { p: [s * 0.118, y0 + 0.104, -2.335], ra: 0.026, rb: 0.017, c: C.root, w: H }, { p: [s * 0.095, y0 + 0.062, -2.415], ra: 0.014, rb: 0.012, c: C.root, w: H }], [1, 0, 0], { seg: 6 });
    /* the ears: laid back; one of them is half gone */
    const L = s > 0 ? 0.22 : 0.12; for (const [a, c] of [[1, C.root], [-1, C.maw]]) { const base = [s * 0.12, y0 + 0.17, -2.07], q = [B.v(add(base, [s * 0.075, -0.06, 0.0]), c, H), B.v(add(base, [-s * 0.045, 0.02, 0.03]), c, H), B.v(add(base, [s * 0.07, L * 0.62 + 0.02, L * 0.2 - a * 0.014]), shade(c, 0.8), H), B.v(add(base, [s * 0.08, L, L * 0.45]), shade(c, 0.6), H)]; B.tri(q[0], q[1], q[2], [0, a, -a]); B.tri(q[1], q[3], q[2], [-s * a, a, 0]); B.tri(q[0], q[2], q[3], [s * a, 0, -a]); }
  }
  /* hair on the skull, short on the brow and long in the cheeks */
  const at = (z) => { let i = 0; while (i < S.length - 2 && z < S[i + 1][0]) i++; const t = sat((z - S[i][0]) / (S[i + 1][0] - S[i][0])); return [1, 2, 3, 4].map((k) => lerp(S[i][k], S[i + 1][k], t)); };
  for (let k = 0; k < (lesser ? 200 : 620); k++) { const z = lerp(-1.9, -2.46, R()), th = (R() * 1.6 - 0.3) * Math.PI, c = Math.cos(th), s = Math.sin(th), f = sat((z + 2.46) / 0.5), [y, w, u, d] = at(z), n = norm([c / w, s / u, 0]), p = add([c * w, y0 + y + s * (s > 0 ? u : d), z], n, 0.02), cheek = s < 0.15 ? 1 : 0; if (z < -2.26 && z > -2.4 && s > 0.15 && s < 0.85) continue; if (s < -0.6 && z < -2.12) continue;
    B.lock(p, n, lay(n, [c * 0.3, -0.12 - 0.5 * cheek, 1], 0.14 + 0.1 * cheek * f), 0.06 + 0.07 * f * R() + 0.08 * cheek * f, 0.012 + 0.01 * f, C.root, shade(mix(C.fur, C.ash, 0.1 + 0.55 * R() * sat(0.5 + s)), 0.95), H, { droop: 0.15 }); }
  for (let k = 0; k < (lesser ? 50 : 150); k++) { const t = R(), z = lerp(-2.06, -2.6, t), sd = R() < 0.5 ? 1 : -1, a = R() * 1.3, w = lerp(0.15, 0.07, t), p = [sd * Math.cos(a) * w, y0 - 0.115 - Math.sin(a) * 0.05, z], n = norm([sd * Math.cos(a), -Math.sin(a), 0]); B.lock(p, n, lay(n, [sd * 0.2, -0.45, 1], 0.12), 0.06 + 0.08 * (1 - t), 0.013, C.root, mix(C.root, C.fur, R()), J, { droop: 0.1 }); }
  /* and on the bridge and the sides of the nose, no longer than a finger's breadth */
  for (let k = 0; k < (lesser ? 60 : 200); k++) { const z = lerp(-2.42, -2.74, R()), th = (R() * 1.24 - 0.12) * Math.PI, c = Math.cos(th), s = Math.sin(th), w = lerp(0.105, 0.075, sat((-2.42 - z) / 0.32)), p = [c * w * (s > 0.2 ? 0.8 : 1), y0 - 0.005 + s * 0.072, z], n = norm([c, s, 0]); B.lock(p, n, lay(n, [c * 0.1, -0.12, 1], 0.05), 0.045 + R() * 0.03, 0.011, C.root, shade(mix(C.fur, C.ash, 0.5 * R() + 0.3 * sat(s)), 0.9), H); }
  B.xf = null;
}

/* the arms: long, bare and all but a person's. Bound straight out to the side; the palm looks down and the thumb forward */
function arms(B, R) {
  for (const [n, s] of [['0', 1], ['1', -1]]) {
    const U = 'aU' + n, L = 'aL' + n, H = 'aH' + n, F = 'aF' + n, G = 'aG' + n, T = 'aT' + n, at = (d, y = 0, z = 0) => [(ARM.x + d) * s, ARM.y + y, ARM.z + z], e = ARM.up, w = ARM.up + ARM.fore;
    const c = (k) => (cs, sn) => shade(mix(C.armD, C.arm, k), 0.82 + 0.18 * cs + 0.1 * Math.sin(sn * 9)), burnt = (k) => mix(C.char, C.armD, k);
    B.tw = (p) => [s * 0.75 * Math.exp(-Math.pow((Math.abs(p[0]) - ARM.x) / 0.25, 2)), 0.1, 0];
    B.limb([{ p: at(-0.16, -0.2), ra: 0.12, rb: 0.13, c: C.char, w: ['chest', 1] }, { p: at(-0.06, -0.09), ra: 0.115, rb: 0.13, c: C.char, w: ['chest', 0.6, U, 0.4] }, { p: at(0.04), ra: 0.1, rb: 0.115, c: burnt(0.15), w: [U, 1] }, { p: at(0.2, 0.015), ra: 0.105, rb: 0.1, c: burnt(0.5), w: [U, 1] }, { p: at(0.42, 0.01), ra: 0.09, rb: 0.082, c: burnt(1), w: [U, 1] }, { p: at(0.7), ra: 0.068, rb: 0.062, c: c(0.5), w: [U, 1] }, { p: at(e - 0.1), ra: 0.062, rb: 0.058, c: c(0.7), w: [U, 0.8, L, 0.2] },
      { p: at(e), ra: 0.068, rb: 0.062, c: c(0.5), w: [U, 0.5, L, 0.5] }, { p: at(e + 0.13, 0.005), ra: 0.078, rb: 0.064, c: c(0.8), w: [L, 1] }, { p: at(e + 0.36), ra: 0.068, rb: 0.056, c: c(0.9), w: [L, 1] }, { p: at(e + 0.72), ra: 0.048, rb: 0.041, c: c(0.85), w: [L, 1] }, { p: at(w - 0.06), ra: 0.043, rb: 0.035, c: c(0.7), w: [L, 0.7, H, 0.3] }, { p: at(w + 0.02), ra: 0.052, rb: 0.034, c: c(0.7), w: [H, 1] }, { p: at(w + 0.12, 0.004), ra: 0.088, rb: 0.036, c: c(0.8), w: [H, 1] }, { p: at(w + 0.21), ra: 0.09, rb: 0.03, c: c(0.6), w: [H, 0.8, F, 0.2] }], [0, 0, 1], { seg: 10 });
    B.tw = null;
    /* the elbow is a point of bone; the cords stand out on the forearm */
    B.spike(at(e, -0.02, 0.05), [0, 0.1, 1], 0.09, 0.035, C.armD, C.bone, [U, 0.5, L, 0.5]);
    for (const [y, z, l0, l1] of [[0.045, -0.03, 0.2, 0.98], [0.05, 0.02, 0.15, 0.9], [-0.03, 0.045, 0.1, 0.8]]) B.limb([0, 0.33, 0.66, 1].map((k) => ({ p: at(e + lerp(l0, l1, k) * ARM.fore, y * lerp(1.1, 0.72, k), z * lerp(1.2, 0.8, k)), ra: 0.011, c: shade(C.arm, 0.75), w: [L, 1] })), [0, 0, 1], { seg: 4 });
    for (let k = 0; k < 4; k++) {
      const z = (k - 1.5) * 0.048, len = [0.3, 0.35, 0.33, 0.25][k] * 1.12, x0 = w + 0.2 - Math.abs(k - 1.2) * 0.012, kn = at(x0, 0.018, z);
      B.limb([{ p: at(x0 - 0.05, 0, z * 0.9), ra: 0.026, c: c(0.6), w: [H, 0.6, F, 0.4] }, { p: kn, ra: 0.03, rb: 0.03, c: 0x5a2f28, w: [H, 0.3, F, 0.7] }, { p: at(x0 + 0.06, 0.004, z * 1.12), ra: 0.021, c: c(0.8), w: [F, 1] }, { p: at(x0 + len * 0.46, 0.01, z * 1.3), ra: 0.026, c: 0x64382f, w: [F, 0.5, G, 0.5] }, { p: at(x0 + len * 0.72, 0, z * 1.42), ra: 0.02, c: c(0.6), w: [G, 1] }, { p: at(x0 + len, 0, z * 1.5), ra: 0.016, c: burnt(0.6), w: [G, 1] }], [0, 0, 1], { seg: 7 });
      B.spike(at(x0 + len - 0.02, 0.004, z * 1.5), [s, 0, 0], 0.13, 0.015, C.claw, 0x4a4036, [G, 1], [0, -0.05, 0]);
    }
    B.limb([{ p: at(w + 0.05, -0.005, -0.045), ra: 0.032, c: c(0.7), w: [H, 0.7, T, 0.3] }, { p: at(w + 0.13, -0.012, -0.115), ra: 0.028, c: 0x5a2f28, w: [T, 1] }, { p: at(w + 0.22, -0.012, -0.16), ra: 0.02, c: burnt(0.8), w: [T, 1] }], [0, 1, 0], { seg: 6 });
    B.spike(at(w + 0.21, -0.012, -0.157), norm([s, 0, -0.45]), 0.1, 0.014, C.claw, 0x4a4036, [T, 1], [0, -0.035, 0]);
    /* hair where the arm is still the wolf's */
    for (let k = 0; k < 34; k++) { const d = R() * 0.42, th = R() * TAU, nn = [0, Math.sin(th), Math.cos(th)], p = add(at(d - 0.05), nn, 0.09); B.lock(p, nn, lay(nn, [s, -0.2, 0.2], 0.12), 0.13 + R() * 0.1, 0.03, C.char, mix(C.char, C.fur, R()), [U, 1]); }
  }
}

function material() {
  const u = { uFlash: { value: 0 }, uSeam: { value: 0.3 }, uScript: { value: 0.05 }, uWhite: { value: 0 }, uTear: { value: 0.02 }, uUnmake: { value: 0 }, uWave: { value: -9 }, uDark: { value: 0 } };
  const m = lambert({ vertexColors: true }, {
    key: 'faolchu', uniforms: u,
    vpars: 'attribute float aBurn; attribute vec3 aTear; attribute vec3 aGo; uniform float uTear, uUnmake; varying float vBurn; varying vec3 vRest;',
    vmain: 'vBurn = aBurn; vRest = position; transformed += aTear * uTear;\nif (uUnmake > 0.0) { float go_ = smoothstep(0.0, 1.0, uUnmake * 1.7 - fract(dot(aGo, vec3(3.1, 7.7, 5.3))) * 0.7); transformed += aGo * go_ * go_ * 1.5; }',
    fpars: `#define RIM_K 0.22
uniform sampler2D noiseTex; uniform float uFlash, uSeam, uScript, uWhite, uUnmake, uWave, uDark; varying float vBurn; varying vec3 vRest;
float hole_;`,
    fcolor: `hole_ = texture2D(noiseTex, vRest.zy * 0.9 + vRest.x * 0.31).r * 0.6 + texture2D(noiseTex, vRest.zy * 3.1).g * 0.4;
if (uUnmake > 0.0 && hole_ < uUnmake * 1.05 - 0.02) discard;`,
    flight: RIM + `outgoingLight *= 1.0 - 0.86 * uDark; /* a shape against the light, until it has come (Session 3690) */
outgoingLight = mix(outgoingLight, vec3(1.5, 1.2, 0.95), uFlash);
{ float crawl = texture2D(noiseTex, vec2(vRest.z * 0.55 - uTime * 0.07, vRest.x * 1.5 + uTime * 0.03)).r;
  float wave = exp(-pow((vRest.z - uWave) * 3.2, 2.0));
  vec3 red = vec3(1.0, 0.085, 0.018), hot = vec3(1.0, 0.62, 0.34);
  float in_ = vBurn < 1.01 ? vBurn : 0.0, sc_ = vBurn > 1.5 && vBurn < 2.5 ? 1.0 : 0.0, ey_ = vBurn > 2.5 ? 1.0 : 0.0;
  /* burning, it is not one pale thing: white where it is hottest, and that runs; orange about it; red out at the lips */
  float run_ = texture2D(noiseTex, vec2(vRest.z * 0.8 - uTime * 0.35, vRest.x * 1.1)).g, core_ = smoothstep(0.42, 0.72, run_) * smoothstep(0.55, 1.0, in_) * uWhite;
  vec3 fire_ = mix(mix(red, vec3(1.0, 0.2, 0.035), uWhite * in_), vec3(1.5, 0.95, 0.5), core_);
  outgoingLight += fire_ * in_ * in_ * (uSeam * (0.35 + 1.3 * crawl) * (1.0 - 0.35 * uWhite) + wave * 1.6);
  outgoingLight += mix(red, mix(vec3(1.0, 0.36, 0.1), vec3(1.0, 0.84, 0.62), smoothstep(0.38, 0.66, run_)), uWhite) * sc_ * (uScript * mix(0.4 + 1.2 * crawl, 0.35 + 1.5 * run_, uWhite) + wave * 0.5);
  outgoingLight += vec3(0.62, 0.4, 0.2) * ey_ * 0.55;
  if (uUnmake > 0.0) { float e_ = 1.0 - smoothstep(0.0, 0.07, hole_ - uUnmake * 1.05 + 0.02); outgoingLight += mix(red, hot, 0.5) * e_ * 1.4; } }`,
  });
  m.userData = { flash: u.uFlash, seam: u.uSeam, script: u.uScript, white: u.uWhite, tear: u.uTear, unmake: u.uUnmake, wave: u.uWave, dark: u.uDark };
  return m;
}
/* its shadow goes with it: the light's own pass of the body is torn and unmade in the same places */
function depth(m) {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (sh) => { sh.uniforms.uUnmake = m.userData.unmake; sh.uniforms.uTear = m.userData.tear;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTear; attribute vec3 aGo; uniform float uTear, uUnmake; varying float vGone;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aTear * uTear; vGone = fract(sin(dot(floor(position * 9.0), vec3(12.9, 78.2, 37.7))) * 43758.5);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uUnmake; varying float vGone;').replace('void main() {', 'void main() {\nif (vGone < uUnmake) discard;'); };
  d.customProgramCacheKey = () => 'faolchu-depth';
  return d;
}

export function buildFaolchu(o = {}) {
  const { geo } = shape(!!o.lesser), skel = makeSkeleton(o.lesser ? BONES : BONES.concat(ARMB)), mat = material(), mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.customDepthMaterial = depth(mat); mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list, rest: skel.rest, lesser: !!o.lesser };
}

// ---- how it moves
const KEYS = ['rear', 'crouch', 'front', 'arch', 'twist', 'lean', 'nx', 'ny', 'hx', 'hy', 'hz', 'jaw', 'hop', 'fly', 'reach', 'tail', 'shake', 'pitch', 'side'];
const ARMK = ['on', 'x', 'y', 'z', 'open', 'palm', 'roll'];
/* where a hand hangs when the arms are folded along the back, and where the elbow stands: in the trunk's own space */
const FOLD = { hand: [0.6, 1.98, -0.34], pole: [0.35, 0.9, 1], palm: [0.55, -0.55, -0.62] };
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qa = new THREE.Quaternion(), m0 = new THREE.Matrix4(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), ex = V(), ey = V(), ez = V();
/* the turn that takes one pair of ways (along, beside) onto another */
function frame(d, p, out) { ex.copy(d).normalize(); ez.copy(ex).cross(p); if (ez.lengthSq() < 1e-6) ez.set(0.01, 0.02, 1).cross(ex); ez.normalize(); ey.copy(ez).cross(ex); return out.setFromRotationMatrix(m0.makeBasis(ex, ey, ez)); }
const LEGS = [
  { n: 'flU', m: 'flL', e: 'flP', side: 1, fore: true, off: 0.0 }, { n: 'frU', m: 'frL', e: 'frP', side: -1, fore: true, off: 0.5 },
  { n: 'hlU', m: 'hlL', e: 'hlM', side: 1, fore: false, off: 0.75 }, { n: 'hrU', m: 'hrL', e: 'hrM', side: -1, fore: false, off: 0.25 },
];
const GALLOP = [0.0, 0.12, 0.5, 0.62];

export class FaolchuAnim {
  constructor(rig, scale = 1, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = scale; rig.root.scale.setScalar(scale); this.u = rig.mesh.material.userData;
    this.t = r() * 9; this.phase = r(); this.p = {}; this.q = {}; for (const k of KEYS) this.p[k] = this.q[k] = 0;
    this.arm = [0, 1].map(() => ({ p: Object.fromEntries(ARMK.map((k) => [k, 0])), q: Object.fromEntries(ARMK.map((k) => [k, 0])), at: V(), pole: V(), palm: V() }));
    this.Q = {}; this.P = {}; for (const n in this.b) { this.Q[n] = new THREE.Quaternion(); this.P[n] = V(); }
    this.feet = LEGS.map((l) => ({ ...l, at: V(), from: V(), to: V(), u: 1, dur: 0.3, was: 0, up: 0 })); this.placed = false;
    this.K = 10; this.fl = 0; this.flv = 0; this.lx = 0; this.vy = 0; this.pitch = 0; this.pose = null; this.gait = 1; this.last = { x: 0, z: 0 };
    /* the light, as it is wanted; the fight sets these */
    this.seam = 0.35; this.script = 0.04; this.white = 0; this.tear = 0.03; this.wave = -9; this.unmake = 0;
    const R = rig.rest, L = (a, b) => R[a].distanceTo(R[b]); this.len = {}; for (const f of LEGS) this.len[f.n] = [L(f.n, f.m), L(f.m, f.e)];
    this.order = rig.list.map((b) => [b.name, b.parent && b.parent.isBone ? b.parent.name : null]);
  }
  flinch(dx, dz, k = 1) { this.flv += 2.4 * k; }
  bone(n, out, x = 0, y = 0, z = 0) { return out.set(x, y, z).applyMatrix4(this.b[n].matrixWorld); }
  head(out) { return this.bone('head', out, 0, 0, -0.3); }
  jaws(out) { return this.bone('head', out, 0, -0.05, -0.62); }
  /* the middle of the palm, and the ends of the claws */
  hand(i, out) { if (this.rig.lesser || i === undefined || i > 1) return this.jaws(out); return this.bone('aF' + i, out, i ? -0.05 : 0.05); }
  claws(i, out) { return this.bone('aG' + i, out, i ? -0.28 : 0.28); }
  back(out) { return this.bone('mid', out, 0, 0.55, -0.25); }
  blade(a, b) { this.jaws(b); if (a !== b) this.head(a); return true; }
  /* a pose for an arm, in the ground's frame about its feet: `x` to its right, `y` up, `z` ahead of it */
  reach(i, on, x, y, z, open = 0.5, palm = 0, roll = 0) { const q = this.arm[i].q; q.on = on; q.x = x; q.y = y; q.z = z; q.open = open; q.palm = palm; q.roll = roll; }
  update(dt, s) {
    const b = this.b, p = this.p, q = this.q, T = (this.t += dt), sc = this.sc; this.s = s;
    for (const k of KEYS) q[k] = 0; for (const a of this.arm) for (const k of ARMK) a.q[k] = 0;
    const v = Math.hypot(s.vx, s.vz) / sc, run = sat((v - 2.6) / 2.6), moving = sat(v / 0.4); this.K = 9; this.gait = 1;
    /* how it carries itself when nothing is asked: the head low, below the arch, and never still */
    q.nx = -0.22 - 0.1 * run; q.hx = 0.18; q.jaw = 0.07 + 0.04 * Math.sin(T * 1.7); q.tail = 0; if (s.alert) { q.crouch = 0.07; q.nx -= 0.1; }
    if (this.pose) this.pose(this, s, q, dt);
    const kk = 1 - Math.exp(-this.K * dt); for (const k of KEYS) p[k] += (q[k] - p[k]) * kk; p.hop = q.hop;
    if (q.fly > p.fly) p.fly = q.fly;
    for (const a of this.arm) { if (a.p.on < 0.02 && a.q.on > 0) for (const k of ARMK) if (k !== 'on') a.p[k] = a.q[k]; for (const k of ARMK) if (k === 'on' || a.q.on > 0) a.p[k] += (a.q[k] - a.p[k]) * kk; }
    this.flv += (-this.fl * 150 - this.flv * 15) * dt; this.fl += this.flv * dt;
    // the ground it stands on, fore and hind
    const zone = Zones[s.zone || 'vale'], fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), g = (x, z) => zone.groundAt(x, z, s.y + 1), yf = g(s.x + fx * 0.9 * sc, s.z + fz * 0.9 * sc), yb = g(s.x - fx * 0.9 * sc, s.z - fz * 0.9 * sc);
    this.pitch = damp(this.pitch, clamp(Math.atan2(yf - yb, 1.8 * sc), -0.4, 0.4) * (1 - p.rear) * (1 - p.fly), 7, dt);
    this.root.position.set(s.x, s.y + p.hop, s.z); this.root.rotation.set(0, s.yaw, 0);
    // the trunk
    if (v > 0.12) this.phase = (this.phase + dt * lerp(0.62 + v * 0.3, 1.5 + v * 0.1, run) / Math.pow(sc, 0.5) * this.gait) % 1;
    const ph = this.phase * TAU, walk = moving * (1 - run) * (1 - p.fly), gal = run * (1 - p.fly) * (1 - p.rear), breath = Math.sin(T * 1.6), sh = p.shake * Math.sin(T * 37) * 0.025;
    const bend = Math.sin(ph) * 0.3 * gal, bob = Math.sin(ph * 2) * 0.022 * walk + (Math.sin(ph + 1.2) * 0.11) * gal, sway = Math.sin(ph) * 0.05 * walk, R = this.rig.rest, up = p.rear * 0.8;
    let ly = 0, lx = 0; if (s.look) { ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -1.0, 1.0); }
    this.lx = damp(this.lx, ly, 6, dt);
    b.hips.position.set(R.hips.x + sway * 0.8, R.hips.y - p.crouch + bob - this.fl * 0.05 + p.rear * 0.05, R.hips.z - p.rear * 0.55);
    b.hips.rotation.set(this.pitch + up + p.pitch - bend * 0.6 - p.arch * 0.35, sway, p.lean + sway * 0.6);
    b.loin.rotation.set(p.arch * 0.35 + bend * 0.5 - this.fl * 0.1 + up * 0.08, -sway * 0.5 + p.twist * 0.2, 0);
    b.mid.rotation.set(p.arch * 0.3 + bend * 0.45 + breath * 0.008 - up * 0.05, p.twist * 0.35, -p.lean * 0.3);
    b.chest.rotation.set(p.front - bend * 0.5 - breath * 0.012 - up * 0.42, p.twist * 0.45 - sway * 0.8 + sh, -p.lean * 0.3 - sway);
    const tr = b.hips.rotation.x + b.loin.rotation.x + b.mid.rotation.x + b.chest.rotation.x, lk = this.lx * (1 - Math.min(1, Math.abs(p.ny) + Math.abs(p.hy)));
    b.neck.rotation.set(p.nx - tr * 0.55 + this.fl * 0.2 + Math.sin(ph * 2 + 0.7) * 0.05 * walk, lk * 0.4 + p.ny, 0);
    b.neck2.rotation.set(p.nx * 0.5 - tr * 0.25, lk * 0.35 + p.hy * 0.5, 0);
    b.head.rotation.set(p.hx - tr * 0.2 + p.nx * -0.6, lk * 0.25 + p.hy * 0.5 + sh * 2, p.hz + Math.sin(T * 0.7) * 0.05 + sh * 3);
    b.jaw.rotation.set(-p.jaw * 1.15, 0, sh);
    const tw = Math.sin(T * 1.1) * 0.12; b.t1.rotation.set(-0.12 + p.tail * 0.8 - up * 0.8 + bend * 0.4, tw, 0); b.t2.rotation.set(p.tail * 0.4 + 0.1 * Math.sin(ph) * moving, tw * 1.3, 0); b.t3.rotation.set(p.tail * 0.3, tw * 1.6, 0);
    this.fk(); this.root.updateMatrixWorld(true);
    this.legs(dt, s, zone, v, run); if (!this.rig.lesser) for (const i of [0, 1]) this.armTo(i, s);
    this.root.updateMatrixWorld(true);
    const u = this.u; u.seam.value = this.seam; u.script.value = this.script; u.white.value = this.white; u.tear.value = this.tear; u.wave.value = this.wave; u.unmake.value = this.unmake;
  }
  /* where every bone stands in the body's own space, from the turns just given the trunk */
  fk() { for (const [n, par] of this.order) { const o = this.b[n]; if (!par) { this.Q[n].copy(o.quaternion); this.P[n].copy(o.position); } else { this.Q[n].copy(this.Q[par]).multiply(o.quaternion); this.P[n].copy(o.position).applyQuaternion(this.Q[par]).add(this.P[par]); } } }
  /* turn bone `n` so that what lay along `d0` (and beside it `p0`) as it was built lies along `d1` and `p1` */
  aim(n, par, d0, p0, d1, p1) { frame(d1, p1, q0); frame(d0, p0, q1); this.Q[n].copy(q0).multiply(q1.invert()); this.b[n].quaternion.copy(qa.copy(this.Q[par]).invert()).multiply(this.Q[n]); }
  /* two bones from `a` to a target: the bend goes the way of `pole`. Returns where the joint is, in v3 */
  two(top, mid, end, par, target, pole, l0, l1) {
    const R = this.rig.rest, a = v0.copy(this.b[top].position).applyQuaternion(this.Q[par]).add(this.P[par]); this.P[top].copy(a);
    const d = v1.copy(target).sub(a); let l = d.length(); const most = (l0 + l1) * 0.995, least = Math.abs(l0 - l1) + 0.08; d.multiplyScalar(1 / (l || 1)); l = clamp(l, least, most);
    const c = (l0 * l0 + l * l - l1 * l1) / (2 * l0 * l), sn = Math.sqrt(Math.max(0, 1 - c * c)), side = v2.copy(pole).addScaledVector(d, -pole.dot(d)); if (side.lengthSq() < 1e-6) side.set(0, 1, 0).addScaledVector(d, -d.y); side.normalize();
    const j = v3.copy(a).addScaledVector(d, c * l0).addScaledVector(side, sn * l0), e = v4.copy(a).addScaledVector(d, l), up = v5.copy(side);
    const r0 = V().copy(R[mid]).sub(R[top]), r1 = V().copy(R[end]).sub(R[mid]), rp = V().copy(R[mid]).sub(R[top].clone().lerp(R[end], 0.5)); if (rp.lengthSq() < 1e-5) rp.set(0, 0, 1);
    const jj = j.clone(), ee = e.clone(), uu = up.clone();
    this.aim(top, par, r0, rp, V().copy(jj).sub(a), uu); this.P[mid].copy(jj); this.aim(mid, top, r1, rp, V().copy(ee).sub(jj), uu); this.P[end].copy(ee); return ee;
  }
  legs(dt, s, zone, v, run) {
    const sc = this.sc, R = this.rig.rest, inv = m0.clone().copy(this.root.matrixWorld).invert(), p = this.p, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw), up = p.rear;
    const freq = lerp(0.62 + v * 0.3, 1.5 + v * 0.1, run) / Math.pow(sc, 0.5) * this.gait, duty = lerp(0.68, 0.32, run); let stepping = 0; for (const f of this.feet) if (f.u < 1) stepping++;
    this.feet.forEach((f, i) => {
      /* home: under the hip, wider when it is standing up */
      const hx = f.side * (f.fore ? 0.4 : 0.32 + 0.16 * up + p.side * 0.1), hz = f.fore ? 0.84 : -0.96 + up * 0.62 + p.arch * 0.3, X = s.x + (rx * hx + fx * hz) * sc, Z = s.z + (rz * hx + fz * hz) * sc;
      if (!this.placed) { f.at.set(X, zone.groundAt(X, Z, s.y + 1), Z); f.u = 1; }
      const off = lerp(f.off, GALLOP[i], run), k = (this.phase - off + 2) % 1, sw = 1 - duty, inSwing = v > 0.3 && k < sw;
      const err = Math.hypot(f.at.x - X, f.at.z - Z) / sc, begin = (inSwing && !f.was) || (v <= 0.3 && f.u >= 1 && err > 0.2 && stepping < (err > 0.7 ? 4 : 2) && !(stepping && this.feet[i ^ 1].u < 1)) || (err > 1.3 && f.u >= 1);
      f.was = inSwing;
      if (begin) { f.from.copy(f.at); f.u = 0; f.dur = v > 0.3 ? sw / freq : 0.3 * Math.pow(sc, 0.5); f.up = lerp(0.13, 0.3, run); stepping++; f.hit = false; }
      if (f.u < 1) { f.u = Math.min(1, f.u + dt / f.dur); const left = (1 - f.u) * f.dur, lead = v > 0.3 ? left + duty / freq * 0.5 : 0, tx = X + s.vx * lead, tz = Z + s.vz * lead, e = f.u * f.u * (3 - 2 * f.u); f.at.set(lerp(f.from.x, tx, e), 0, lerp(f.from.z, tz, e)); f.at.y = lerp(f.from.y, zone.groundAt(tx, tz, s.y + 1), e) + Math.sin(Math.PI * Math.min(1, f.u * 1.05)) * f.up * sc; if (f.u >= 1) { f.at.y = zone.groundAt(f.at.x, f.at.z, s.y + 1); this.onStep?.(f, v); } }
      const t = V().copy(f.at); t.y += (f.fore ? 0.24 : 0.12) * sc; t.applyMatrix4(inv);
      /* off the ground, or hung before it when it stands: the forelegs gathered to the breast, the paws loose */
      const air = p.fly, chest = this.Q.chest, hang = f.fore ? up : 0;
      if (hang > 0.01) { const h = V(f.side * 0.36, 0.98 + 0.06 * Math.sin(this.t * 2 + i), -1.42).sub(R.chest).applyQuaternion(chest).add(this.P.chest); t.lerp(h, sat(hang * 1.6 - 0.2)); }
      if (air > 0.01) { const h = f.fore ? V(f.side * 0.34, 0.85 + 0.35 * p.reach, -1.1 - 0.95 * p.reach).sub(R.chest).applyQuaternion(chest).add(this.P.chest) : V(f.side * 0.32, 0.62, 1.25 + 0.75 * p.reach).sub(R.hips).applyQuaternion(this.Q.hips).add(this.P.hips); t.lerp(h, sat(air * 1.2)); if (air > 0.6) { f.at.copy(t).applyMatrix4(this.root.matrixWorld); f.at.y = zone.groundAt(f.at.x, f.at.z, s.y + 1); f.u = 1; } }
      const [l0, l1] = this.len[f.n], par = f.fore ? 'chest' : 'hips', swing = f.u < 1 ? Math.sin(Math.PI * f.u) : 0, loose = Math.max(hang, air);
      if (f.fore) {
        this.two(f.n, f.m, f.e, par, t, V(f.side * 0.12, 0, 1), l0, l1);
        this.aim(f.e, f.m, V(0, 0, -1), V(0, 1, 0), V(0, -0.9 * swing - 1.1 * loose, -1), V(0, 1, -0.9 * swing));
      } else {
        /* the hock stands over the foot, behind it: the long bone of the foot leans as the leg goes back */
        const lean = 0.18 + 0.5 * swing + 0.55 * loose, h = V().copy(t).add(V(0, Math.cos(lean) * 0.47, Math.sin(lean) * 0.47 + 0.08));
        const a = this.two(f.n, f.m, f.e, par, h, V(f.side * 0.15, 0.1, -1), l0, l1), n = f.e[1];
        this.aim(f.e, f.m, V().copy(R['h' + n + 'P']).sub(R[f.e]), V(0, 0, -1), V().copy(t).sub(a), V(0, 0, -1)); this.P['h' + n + 'P'].copy(this.b['h' + n + 'P'].position).applyQuaternion(this.Q[f.e]).add(this.P[f.e]);
        this.aim('h' + n + 'P', f.e, V(0, 0, -1), V(0, 1, 0), V(0, -1.1 * swing - 1.2 * loose, -1), V(0, 1, -1.0 * swing));
      }
    });
    this.placed = true;
  }
  armTo(i, s) {
    const a = this.arm[i], sd = i ? -1 : 1, on = sat(a.p.on), R = this.rig.rest, cq = this.Q.chest, U = 'aU' + i, L = 'aL' + i, H = 'aH' + i;
    /* the root goes out with the lips of the seam */
    const o = this.b[U]; o.position.copy(R[U]).sub(R.chest); o.position.x += sd * this.tear * 0.75;
    const f = V(FOLD.hand[0] * sd, FOLD.hand[1] + 0.012 * Math.sin(this.t * 1.6), FOLD.hand[2]).sub(R.chest).applyQuaternion(cq).add(this.P.chest), pf = V(FOLD.pole[0] * sd, FOLD.pole[1], FOLD.pole[2]).applyQuaternion(cq);
    const w = V(a.p.x, a.p.y / this.sc - this.p.hop / this.sc, -a.p.z), e = on * on * (3 - 2 * on), t = f.lerp(w, e); t.y += Math.sin(Math.PI * e) * 0.5; t.x += sd * Math.sin(Math.PI * e) * 0.35;
    const pole = pf.lerp(V(sd * 0.9, 0.75, 0.55), e), at = this.two(U, L, H, 'chest', t, pole, ARM.up, ARM.fore);
    /* the hand: along the forearm, and turned as the pose says: 0, the palm to what is before it; 1, the edge */
    const fore = V().copy(at).sub(this.P[L]).normalize(), dir = V(FOLD.palm[0] * sd, FOLD.palm[1], FOLD.palm[2]).applyQuaternion(cq).lerp(fore, e).normalize(), back = V(0, lerp(0.35, 1, a.p.palm) , lerp(1, -0.4, a.p.palm)); back.lerp(V(sd, 0.6, 0.3).applyQuaternion(cq), 1 - e); if (a.p.roll) back.applyAxisAngle(dir, a.p.roll * sd);
    this.aim(H, L, V(sd, 0, 0), V(0, 1, 0), dir, back);
    const op = lerp(0.12, a.p.open, e), cu = (1 - op) * 1.15, tw = Math.sin(this.t * 2.3 + i * 2) * 0.05; this.b['aF' + i].rotation.set(0, 0, sd * (-cu * 0.8 + 0.25 * sat(op - 0.8) * 3 + tw)); this.b['aG' + i].rotation.set(0, 0, sd * (-cu * 1.1 - 0.12)); this.b['aT' + i].rotation.set(0, sd * (0.5 * op), sd * -cu * 0.6);
  }
}
