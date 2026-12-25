/* global THREE */
// Aldred's statue, the figure (Session 3526; world/aldredstatue.js stands it on its plinth). The most carefully
// modelled thing in the game, and made another way from everything else in it: the body is not boxes and tubes put
// side by side but one surface, sculpted. A list of rounded shapes (ellipsoids, and cones with a ball at each end) is
// blended into each other as clay is, or cut into each other; the surface where that blend is nought thick is then
// meshed (surface nets), finest where the eye rests: the face at 1.2 cm, the open hand at 1.7 cm, the head and hair at
// 3.5 cm and the body at 10 cm, in the statue's own metres as modelled (`CUT`). Each corner's normal is the blend's own slope, so the meshes of
// different fineness shade as one stone where they meet, and each corner is darkened by how shut in it is (a fold, an
// armpit, the eye's socket), which is most of why it reads as carved.
//
// This file knows nothing of the game: three.js and nothing else, so the figure can be turned in a page of its own.
// Everything here is in the model's metres (a man 1.86 m tall, facing -z, his right hand at +x) and is scaled by
// `scale` as it is made.

const V = () => new THREE.Vector3();
const lerp = (a, b, t) => a + (b - a) * t, sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* a frame whose y lies along `dir` and whose z is as near `hint` as that leaves it: the three axes, one after another */
const frame = (dir, hint = [0, 0, -1]) => { const y = norm(dir), x = norm(cross(y, hint)), z = cross(x, y); return [...x, ...y, ...z]; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- the clay: shapes, each added to what is there or cut from it, blended over `k` metres
const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function dE(q, x, y, z) {
  const dx = x - q.c[0], dy = y - q.c[1], dz = z - q.c[2], a = q.ax, r = q.r;
  const ux = (dx * a[0] + dy * a[1] + dz * a[2]) / r[0], uy = (dx * a[3] + dy * a[4] + dz * a[5]) / r[1], uz = (dx * a[6] + dy * a[7] + dz * a[8]) / r[2];
  const k0 = Math.sqrt(ux * ux + uy * uy + uz * uz); if (k0 < 1e-6) return -Math.min(r[0], r[1], r[2]);
  const vx = ux / r[0], vy = uy / r[1], vz = uz / r[2];
  return k0 * (k0 - 1) / Math.sqrt(vx * vx + vy * vy + vz * vz);
}
function dC(q, x, y, z) {
  const px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], b = q.ba, yy = px * b[0] + py * b[1] + pz * b[2], zz = yy - q.l2;
  const wx = px * q.l2 - b[0] * yy, wy = py * q.l2 - b[1] * yy, wz = pz * q.l2 - b[2] * yy, x2 = wx * wx + wy * wy + wz * wz, y2 = yy * yy * q.l2, z2 = zz * zz * q.l2;
  const k = Math.sign(q.rr) * q.rr * q.rr * x2;
  if (Math.sign(zz) * q.a2 * z2 > k) return Math.sqrt(x2 + z2) * q.il2 - q.rb;
  if (Math.sign(yy) * q.a2 * y2 < k) return Math.sqrt(x2 + y2) * q.il2 - q.ra;
  return (Math.sqrt(x2 * q.a2 * q.il2) + yy * q.rr) * q.il2 - q.ra;
}
function evalList(L, x, y, z) {
  /* the cones of one run are one shape (the least of them), and that shape is then blended in: blended one by one
     they swell where each meets the next */
  let d = 1e9, gd = 1e9, gid = 0, gk = 0, gs = false;
  for (let i = 0; i < L.length; i++) {
    const q = L[i], di = q.t ? dC(q, x, y, z) : dE(q, x, y, z);
    if (q.g && q.g === gid) { if (di < gd) gd = di; continue; }
    if (gid) d = gs ? -smin(-d, gd, gk) : smin(d, gd, gk);
    if (q.g) { gid = q.g; gd = di; gk = q.k; gs = q.sub; } else { gid = 0; d = q.sub ? -smin(-d, di, q.k) : smin(d, di, q.k); }
  }
  if (gid) d = gs ? -smin(-d, gd, gk) : smin(d, gd, gk);
  return d;
}
class Clay {
  constructor() { this.prims = []; this.g = 0; this.m = new THREE.Matrix4(); this.rot = new THREE.Matrix4(); this.stack = []; }
  push(m) { this.stack.push(this.m.clone()); this.m.multiply(m); this.rot.extractRotation(this.m); return this; }
  pop() { this.m = this.stack.pop(); this.rot.extractRotation(this.m); return this; }
  pt(p) { const v = V().set(p[0], p[1], p[2]).applyMatrix4(this.m); return [v.x, v.y, v.z]; }
  /* an ellipsoid: its middle, its three half-widths, and how it is turned (three angles, or a frame's nine numbers) */
  E(c, r, rot, k = 0.02, sub = false) {
    const e = new THREE.Matrix4();
    if (rot && rot.length === 9) e.set(rot[0], rot[3], rot[6], 0, rot[1], rot[4], rot[7], 0, rot[2], rot[5], rot[8], 0, 0, 0, 0, 1);
    else if (rot) e.makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ'));
    const el = this.rot.clone().multiply(e).elements, cc = this.pt(c), rm = Math.max(r[0], r[1], r[2]) + k;
    this.prims.push({ t: 0, c: cc, r, ax: [el[0], el[1], el[2], el[4], el[5], el[6], el[8], el[9], el[10]], k, sub, lo: cc.map((q) => q - rm), hi: cc.map((q) => q + rm) });
    return this;
  }
  /* a cone from a to b with a ball at each end */
  C(a, b, ra, rb = ra, k = 0.02, sub = false) {
    const A = this.pt(a), B = this.pt(b), ba = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2]; if (l2 < 1e-10) return this;
    const l = Math.sqrt(l2); if (Math.abs(ra - rb) > l * 0.95) { if (ra > rb) rb = ra - l * 0.95; else ra = rb - l * 0.95; }
    const rr = ra - rb, rm = Math.max(ra, rb) + k;
    this.prims.push({ t: 1, a: A, ba, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, ra, rb, k, sub,
      lo: [0, 1, 2].map((i) => Math.min(A[i], B[i]) - rm), hi: [0, 1, 2].map((i) => Math.max(A[i], B[i]) + rm) });
    return this;
  }
  /* a run of cones through `pts`, rounded off between them (`sub` more points a span) */
  chain(pts, rad, k = 0.02, sub = 2, cut = false) {
    const n = pts.length, P = [], R = [], at = (i) => pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sub; s++) {
      const t = s / sub, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), t2 = t * t, t3 = t2 * t;
      P.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)));
      R.push(lerp(rad[i], rad[i + 1], t));
    }
    P.push(pts[n - 1]); R.push(rad[n - 1]);
    const g = ++this.g; for (let i = 0; i < P.length - 1; i++) { const n0 = this.prims.length; this.C(P[i], P[i + 1], R[i], R[i + 1], k, cut); if (this.prims.length > n0) this.prims[n0].g = g; }
    return this;
  }
}

/* the clay asked at a point, quickly: the box it lies in is cut into blocks, and a block knows which shapes reach it */
class Field {
  constructor(prims, bs = 0.07) {
    this.bs = bs; this.map = new Map();
    prims.forEach((q) => { const a = q.lo.map((v) => Math.floor(v / bs)), b = q.hi.map((v) => Math.floor(v / bs));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const key = x + 512 + (y + 512) * 1024 + (z + 512) * 1048576; let L = this.map.get(key); if (!L) this.map.set(key, L = []); L.push(q); } });
    this.none = [];
  }
  list(x, y, z) { const bs = this.bs; return this.map.get(Math.floor(x / bs) + 512 + (Math.floor(y / bs) + 512) * 1024 + (Math.floor(z / bs) + 512) * 1048576) || this.none; }
  at(x, y, z) { const L = this.list(x, y, z); return L.length ? evalList(L, x, y, z) : 1; }
}

const sdBox = (b, x, y, z) => { const qx = Math.max(b.lo[0] - x, x - b.hi[0]), qy = Math.max(b.lo[1] - y, y - b.hi[1]), qz = Math.max(b.lo[2] - z, z - b.hi[2]); return Math.max(qx, qy, qz); };

/* surface nets over a box: `f` under nought is stone. Returns corners and triangles; which way a triangle faces is
   put right afterwards, from the clay's slope */
function* nets(f, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h), ny = Math.ceil((hi[1] - lo[1]) / h), nz = Math.ceil((hi[2] - lo[2]) / h), sx = nx + 1, sy = ny + 1, g = new Float32Array(sx * sy * (nz + 1));
  let i = 0, w = 0; for (let z = 0; z <= nz; z++) for (let y = 0; y <= ny; y++) { for (let x = 0; x <= nx; x++) g[i++] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h); if ((w += sx) > 900) { w = 0; yield; } }
  const idx = new Int32Array(nx * ny * nz).fill(-1), pos = [], tri = [], c = new Float32Array(8);
  const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz; z++) { yield; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const o = x + sx * (y + sy * z); let m = 0;
    for (let k = 0; k < 8; k++) { c[k] = g[o + (k & 1) + sx * ((k >> 1 & 1) + sy * (k >> 2))]; if (c[k] < 0) m |= 1 << k; }
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of EDG) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); px += lerp(a & 1, b & 1, t); py += lerp(a >> 1 & 1, b >> 1 & 1, t); pz += lerp(a >> 2, b >> 2, t); n++; }
    idx[x + nx * (y + ny * z)] = pos.length / 3; pos.push(lo[0] + (x + px / n) * h, lo[1] + (y + py / n) * h, lo[2] + (z + pz / n) * h);
  } }
  const I = (x, y, z) => idx[x + nx * (y + ny * z)], quad = (a, b, cc, d) => { if (a < 0 || b < 0 || cc < 0 || d < 0) return; tri.push(a, b, cc, a, cc, d); };
  for (let z = 0; z < nz; z++) { yield; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const o = x + sx * (y + sy * z), s = g[o] < 0;
    if (y && z && s !== (g[o + 1] < 0)) quad(I(x, y - 1, z - 1), I(x, y, z - 1), I(x, y, z), I(x, y - 1, z));
    if (x && z && s !== (g[o + sx] < 0)) quad(I(x - 1, y, z - 1), I(x, y, z - 1), I(x, y, z), I(x - 1, y, z));
    if (x && y && s !== (g[o + sx * sy] < 0)) quad(I(x - 1, y - 1, z), I(x, y - 1, z), I(x, y, z), I(x - 1, y, z));
  } }
  return { pos, tri };
}

// ---- the man
/* where he is parted, in the middle, and how far the hair comes down over each brow, the same over both. His right
   is +x */
export const PARTING = { x: 0, left: 1.812, right: 1.812 };
/* the sword's grip, in the model's metres: the statue's file puts the bronze through the fist here */
export const GRIP = { x: 0.531, z: -0.112, y0: 1.985, y1: 2.16, tip: 3.08 };
/* the head's own turn: a little to his left, the chin lifted */
const HEAD = { pivot: [0, 1.56, 0.012], yaw: 0.26, pitch: 0.13, roll: -0.04 };
export const headMatrix = () => { const p = HEAD.pivot; return new THREE.Matrix4().makeTranslation(p[0], p[1], p[2]).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(HEAD.pitch, HEAD.yaw, HEAD.roll, 'YXZ'))).multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); };

function sculpt() {
  const P = new Clay(), R = rng(3526);
  const E = (c, r, rot, k) => P.E(c, r, rot, k), C = (a, b, ra, rb, k) => P.C(a, b, ra, rb, k), cutE = (c, r, rot, k) => P.E(c, r, rot, k, true), cutC = (a, b, ra, rb, k) => P.C(a, b, ra, rb, k, true);
  /* a muscle on a limb from a to b: `t` along it, `off` out from its line in the limb's own frame, and its half-sizes
     (across, along, deep) */
  const belly = (a, b, hint, t, off, r, k = 0.025) => { const f = frame([b[0] - a[0], b[1] - a[1], b[2] - a[2]], hint), m = mix(a, b, t); E([m[0] + f[0] * off[0] + f[6] * off[1], m[1] + f[1] * off[0] + f[7] * off[1], m[2] + f[2] * off[0] + f[8] * off[1]], r, f, k); };

  // the trunk: hips tilted up on his left, where the weight is, and the shoulders tilted the other way
  E([0, 1.0, 0.012], [0.158, 0.105, 0.106], [0, 0, -0.07], 0.05);
  E([0, 1.15, 0.0], [0.128, 0.13, 0.092], [0.05, 0, -0.02], 0.06);
  E([0.004, 1.35, 0.014], [0.172, 0.17, 0.118], [-0.08, 0, 0.04], 0.06);
  E([0.004, 1.47, 0.036], [0.192, 0.07, 0.088], [0, 0, 0.07], 0.05);
  /* the chest: two slabs, the right one drawn up by the lifted arm; the groove between and under them */
  E([-0.09, 1.398, -0.088], [0.094, 0.066, 0.04], [0.12, 0.28, 0.14], 0.026);
  E([0.096, 1.422, -0.084], [0.096, 0.07, 0.038], [0.12, -0.3, -0.5], 0.026);
  cutC([0.002, 1.43, -0.138], [0.0, 1.335, -0.134], 0.006, 0.006, 0.03);
  for (const s of [1, -1]) cutC([s * 0.02, 1.33, -0.128], [s * 0.15, 1.345 + (s > 0 ? 0.02 : 0), -0.09], 0.004, 0.004, 0.02);
  /* the belly's six, shallow; the line down its middle, the navel, and the flanks */
  for (const [y, w, d] of [[1.272, 0.038, -0.088], [1.212, 0.037, -0.09], [1.152, 0.035, -0.088]]) for (const s of [1, -1]) E([s * 0.04, y, d], [w, 0.027, 0.014], [0.05, 0, 0], 0.022);
  E([0, 1.085, -0.086], [0.062, 0.046, 0.02], null, 0.03);
  cutC([0, 1.32, -0.12], [0, 1.1, -0.112], 0.0055, 0.005, 0.016); cutE([0, 1.118, -0.105], [0.008, 0.009, 0.01], null, 0.008);
  for (const s of [1, -1]) { E([s * 0.12, 1.125, -0.03], [0.036, 0.078, 0.064], [0, 0, s * 0.12], 0.03); for (let i = 0; i < 3; i++) E([s * (0.14 - i * 0.008), 1.3 - i * 0.042, -0.064 + i * 0.006], [0.024, 0.015, 0.03], [0, s * 0.5, s * 0.5], 0.016);
    /* the furrow from the hip's crest down toward the groin */
    cutC([s * 0.15, 1.085, -0.04], [s * 0.05, 0.99, -0.105], 0.004, 0.004, 0.02); }
  /* the back: the blades, the long muscles each side of the spine, and the furrow between them */
  for (const s of [1, -1]) { E([s * 0.09, 1.4, 0.104], [0.076, 0.088, 0.032], [0, s * -0.2, s * 0.15], 0.03); E([s * 0.045, 1.2, 0.084], [0.036, 0.14, 0.025], null, 0.03); E([s * 0.162, 1.29, 0.035], [0.042, 0.135, 0.082], [0, 0, s * 0.12], 0.035); }
  cutC([0, 1.46, 0.136], [0, 1.08, 0.11], 0.007, 0.007, 0.03);
  /* the neck, its two cords, the slope from neck to shoulder and the collar bones */
  C([0, 1.5, 0.026], [0, 1.645, 0.006], 0.067, 0.058, 0.04);
  for (const s of [1, -1]) { C([s * 0.014, 1.512, -0.05], [s * 0.06, 1.668, 0.022], 0.014, 0.014, 0.022); C([s * 0.03, 1.512, -0.066], [s * 0.2, 1.53 + (s > 0 ? 0.022 : 0), -0.02], 0.013, 0.014, 0.035); E([s * 0.1, 1.53, 0.034], [0.085, 0.036, 0.055], [0, 0, s * -0.34], 0.03); }

  // the right arm, thrust up and out with the sword
  const shR = [0.214, 1.54, 0.0], elR = [0.392, 1.782, -0.047], wrR = [0.494, 2.014, -0.095], inR = [-0.6, 0.3, -0.2];
  E([0.226, 1.548, 0.002], [0.078, 0.086, 0.078], [0, 0, -0.65], 0.035);
  C([0.182, 1.5, 0.03], [0.162, 1.33, 0.03], 0.052, 0.046, 0.04);
  C(shR, elR, 0.056, 0.044, 0.03); belly(shR, elR, inR, 0.5, [0, -0.02], [0.044, 0.105, 0.046]); belly(shR, elR, inR, 0.48, [0, 0.026], [0.042, 0.125, 0.04]);
  E(elR, [0.041, 0.041, 0.043], null, 0.02);
  C(elR, wrR, 0.044, 0.029, 0.025); belly(elR, wrR, inR, 0.28, [0.01, -0.008], [0.045, 0.095, 0.04]); belly(elR, wrR, inR, 0.3, [-0.014, 0.014], [0.034, 0.09, 0.034]);
  E(wrR, [0.03, 0.03, 0.023], frame([0.42, 0.89, -0.18], [0, 0, -1]), 0.015);
  /* the fist round the grip: the hand's back, four fingers wound round from his side of it by the front, the thumb
     laid over them the other way */
  { const gx = GRIP.x, gz = GRIP.z, ring = (y, a, r) => [gx + Math.cos(a) * r, y, gz + Math.sin(a) * r];
    E([gx - 0.03, 2.085, gz + 0.004], [0.027, 0.052, 0.038], [0, 0, -0.15], 0.014);
    E([gx - 0.018, 2.045, gz + 0.006], [0.03, 0.026, 0.032], null, 0.014);
    C([gx, 2.03, gz], [gx, 2.14, gz], 0.017, 0.017, 0.004);
    for (let i = 0; i < 4; i++) { const y = 2.049 + i * 0.0245, r = 0.0118 - (i === 0 ? 0.0012 : 0), pts = [], rad = [];
      for (let j = 0; j <= 6; j++) { const a = lerp(3.5, 7.45, j / 6); pts.push(ring(y - (j > 4 ? 0.002 : 0), a, 0.0295 + (j === 1 || j === 4 ? 0.004 : 0))); rad.push(r * (j > 4 ? 0.85 : 1)); }
      P.chain(pts, rad, 0.0045, 2); }
    P.chain([[gx - 0.04, 2.1, gz + 0.022], ring(2.128, 2.2, 0.034), ring(2.14, 1.35, 0.031), ring(2.141, 0.7, 0.03)], [0.015, 0.0135, 0.012, 0.0105], 0.006, 2); }

  // the left arm, let fall and held a little out, the hand open and offered
  const shL = [-0.238, 1.488, 0.004], elL = [-0.31, 1.2, 0.032], wrL = [-0.366, 0.992, -0.088], outL = [-0.8, 0.1, -0.5];
  E([-0.244, 1.482, 0.004], [0.074, 0.088, 0.076], [0, 0, 0.18], 0.035);
  C(shL, elL, 0.056, 0.044, 0.03); belly(shL, elL, [0, 0, -1], 0.45, [0, 0.022], [0.042, 0.105, 0.046]); belly(shL, elL, [0, 0, -1], 0.5, [0, -0.024], [0.042, 0.125, 0.038]);
  E(elL, [0.04, 0.04, 0.042], null, 0.02);
  C(elL, wrL, 0.044, 0.028, 0.025); belly(elL, wrL, outL, 0.28, [0.008, 0.01], [0.044, 0.09, 0.038]); belly(elL, wrL, outL, 0.32, [-0.012, -0.012], [0.034, 0.085, 0.034]);
  { const hd = norm([-0.2, -0.72, -0.66]), n0 = [0.1, 0.66, -0.74], ax = norm(cross(hd, n0)), n = cross(ax, hd), F = [...ax, ...hd, ...n];
    /* (`ax` runs toward his thumb, which is the side away from him) */
    const side = ax[0] < 0 ? 1 : -1, pc = add(wrL, hd, 0.052), at = (u, v, w) => [pc[0] + ax[0] * u + hd[0] * v + n[0] * w, pc[1] + ax[1] * u + hd[1] * v + n[1] * w, pc[2] + ax[2] * u + hd[2] * v + n[2] * w];
    E(wrL, [0.029, 0.03, 0.021], F, 0.015); E(pc, [0.043, 0.05, 0.0155], F, 0.012);
    /* where the marks are carved (below): up the arm from the wrist, down the heel of the hand, and the side they face */
    WRIST = { at: wrL, up: norm([elL[0] - wrL[0], elL[1] - wrL[1], elL[2] - wrL[2]]), down: hd, face: n };
    E(at(side * 0.024, -0.012, 0.008), [0.02, 0.03, 0.013], F, 0.012); E(at(-side * 0.022, -0.008, 0.006), [0.016, 0.03, 0.011], F, 0.012);
    for (let i = 0; i < 4; i++) { const u = side * (0.031 - i * 0.0205), len = [0.04, 0.045, 0.042, 0.033][i], curl = [0.1, 0.16, 0.24, 0.34][i], sp = (1.5 - i) * 0.085 * side, r = [0.0094, 0.0097, 0.0092, 0.0082][i];
      let p = at(u, 0.046 - (i === 3 ? 0.006 : 0), 0); const pts = [p], rad = [r];
      for (let j = 0; j < 3; j++) { const c = curl * (j + 0.6), l = len * [1, 0.68, 0.56][j], d = norm([ax[0] * sp + hd[0] * Math.cos(c) + n[0] * Math.sin(c), ax[1] * sp + hd[1] * Math.cos(c) + n[1] * Math.sin(c), ax[2] * sp + hd[2] * Math.cos(c) + n[2] * Math.sin(c)]); p = add(p, d, l); pts.push(p); rad.push(r * [0.93, 0.84, 0.72][j]); }
      for (let j = 0; j < 3; j++) { C(pts[j], pts[j + 1], rad[j], rad[j + 1], 0.003); E(pts[j], [rad[j] * 1.14, rad[j] * 1.14, rad[j] * 1.14], null, 0.003); } }
    const t0 = at(side * 0.036, -0.022, 0.006), td = norm([ax[0] * side * 0.8 + hd[0] * 0.58 + n[0] * 0.2, ax[1] * side * 0.8 + hd[1] * 0.58 + n[1] * 0.2, ax[2] * side * 0.8 + hd[2] * 0.58 + n[2] * 0.2]), t1 = add(t0, td, 0.042), t2 = add(t1, norm(add(td, hd, 0.5)), 0.032);
    C(t0, t1, 0.012, 0.0102, 0.007); C(t1, t2, 0.0102, 0.0084, 0.004); E(t1, [0.0112, 0.0112, 0.0112], null, 0.003); }

  // the legs: the left one straight under him, the right one forward with its foot on a stone
  const hipL = [-0.098, 0.985, 0.004], knL = [-0.108, 0.53, -0.006], anL = [-0.114, 0.085, 0.03], hipR = [0.104, 0.965, -0.012], knR = [0.14, 0.598, -0.22], anR = [0.164, 0.205, -0.3], ROCK = 0.118;
  for (const [hip, kn, an, s] of [[hipL, knL, anL, -1], [hipR, knR, anR, 1]]) {
    E([s * 0.09, 0.95, 0.078], [0.09, 0.095, 0.078], null, 0.04);
    C(hip, kn, 0.094, 0.058, 0.04);
    belly(hip, kn, [0, 0, -1], 0.42, [s * 0.012, 0.034], [0.064, 0.17, 0.05], 0.03); belly(hip, kn, [0, 0, -1], 0.72, [-s * 0.034, 0.026], [0.032, 0.07, 0.032], 0.02); belly(hip, kn, [0, 0, -1], 0.7, [s * 0.036, 0.024], [0.03, 0.08, 0.03], 0.02);
    belly(hip, kn, [0, 0, -1], 0.5, [0, -0.034], [0.06, 0.17, 0.044], 0.03); belly(hip, kn, [0, 0, -1], 0.4, [s * 0.046, 0], [0.038, 0.16, 0.054], 0.03);
    E([kn[0], kn[1] + 0.004, kn[2] - 0.012], [0.052, 0.054, 0.052], null, 0.025); belly(hip, kn, [0, 0, -1], 1.0, [0, 0.038], [0.027, 0.03, 0.02], 0.014);
    C(kn, an, 0.052, 0.032, 0.03);
    belly(kn, an, [0, 0, -1], 0.3, [s * 0.014, -0.03], [0.048, 0.105, 0.044], 0.025); belly(kn, an, [0, 0, -1], 0.33, [-s * 0.016, -0.028], [0.042, 0.095, 0.04], 0.025); belly(kn, an, [0, 0, -1], 0.45, [s * 0.006, 0.02], [0.022, 0.16, 0.018], 0.02);
    for (const o of [1, -1]) E([an[0] + o * 0.03, an[1] - (o * s > 0 ? 0.004 : -0.006), an[2] + 0.004], [0.012, 0.014, 0.013], null, 0.01);
    /* the foot: heel, arch, the ball, five toes */
    const fy = an[1] - 0.085, yaw = s > 0 ? -0.2 : 0.16, fw = [Math.sin(yaw), 0, -Math.cos(yaw)], sd = [-fw[2] * s, 0, fw[0] * s], at = (f, o, y) => [an[0] + fw[0] * f + sd[0] * o, fy + y, an[2] + fw[2] * f + sd[2] * o];
    E(at(-0.03, 0, 0.034), [0.034, 0.036, 0.04], null, 0.02); C(at(0.0, 0, 0.05), at(0.11, 0.004, 0.03), 0.04, 0.032, 0.03);
    E(at(0.085, 0.006, 0.022), [0.05, 0.02, 0.06], [0, yaw, 0], 0.02); C(an, at(0.04, 0, 0.05), 0.033, 0.036, 0.03);
    for (let i = 0; i < 5; i++) { const o = -0.036 + i * 0.0185 + (i === 0 ? -0.003 : 0), f0 = 0.142 - i * 0.008 - (i > 2 ? (i - 2) * 0.008 : 0), r = i === 0 ? 0.0148 : 0.0105 - i * 0.0006, l = i === 0 ? 0.04 : 0.034 - i * 0.003;
      C(at(f0 - 0.012, o, 0.017), at(f0 + l * 0.55, o, 0.015), r, r * 0.95, 0.006); C(at(f0 + l * 0.55, o, 0.015), at(f0 + l, o, 0.011), r * 0.95, r * 0.86, 0.004); }
  }
  /* the stone under the right foot: a split block of the hill, not a cushion */
  E([0.172, 0.03, -0.36], [0.16, ROCK - 0.03, 0.2], [0.06, 0.3, -0.05], 0.012); E([0.09, 0.02, -0.26], [0.12, 0.085, 0.1], [0.1, 0.7, 0.2], 0.012); E([0.27, 0.01, -0.3], [0.09, 0.075, 0.13], [0.15, -0.4, -0.2], 0.012); E([0.2, 0.0, -0.5], [0.1, 0.06, 0.08], [-0.2, 0.2, 0], 0.012);
  cutE([0.02, 0.12, -0.42], [0.09, 0.06, 0.12], [0.3, 0.5, 0.5], 0.01); cutE([0.33, 0.12, -0.42], [0.07, 0.06, 0.1], [0.2, -0.3, -0.6], 0.01);

  // the cloth. A roll round the hips, slung low in front; from it a fall of folds round his left side and his back,
  // open over the right thigh; a band of it up the back and over the left shoulder; and a mantle from that shoulder
  // down his back, its foot taken by the wind and resting on the ground behind him, which is also what holds two tons
  // of marble up
  const hipsAt = (th, r, y) => [Math.sin(th) * r * 1.0, y, 0.012 - Math.cos(th) * r * 0.74];
  const rollY = (th) => 1.0 - 0.05 * Math.cos(th) - 0.022 * Math.sin(th);
  { const pts = [], rad = []; for (let i = 0; i <= 24; i++) { const th = i / 24 * Math.PI * 2; pts.push(hipsAt(th, 0.188, rollY(th) + 0.006 * Math.sin(th * 7))); rad.push(0.027 + 0.005 * Math.sin(th * 5 + 1)); }
    P.chain(pts, rad, 0.022, 1);
    for (let i = 0; i < 26; i++) { const th = i / 26 * Math.PI * 2 + 0.1; C(hipsAt(th, 0.202, rollY(th) + 0.03), hipsAt(th + 0.2, 0.205, rollY(th + 0.2) - 0.03), 0.004, 0.004, 0.012, true); } }
  E([-0.05, 0.66, 0.07], [0.15, 0.4, 0.138], [0.1, 0, 0.03], 0.05);
  const D2R = Math.PI / 180, hem = (d) => (d < 180 ? lerp(0.47, 0.2, sat((d - 108) / 60)) : d < 270 ? lerp(0.2, 0.27, (d - 180) / 90) : lerp(0.27, 0.74, sat((d - 270) / 108) ** 1.4));
  for (let d = 108; d <= 380; d += 10) {
    const j = R(), th = (d + (j - 0.5) * 6) * D2R, yh = hem(d) + (R() - 0.5) * 0.05, back = Math.max(0, -Math.cos(th + 0.5)), w = 0.03 + 0.2 * back, deep = R(), r0 = 0.015 + deep * 0.008, r1 = 0.022 + deep * 0.024, y0 = rollY(th) - 0.03, lean = (R() - 0.5) * 0.12;
    const top = hipsAt(th, 0.188, y0), m1 = hipsAt(th + 0.03 + lean * 0.4, 0.208 + deep * 0.02, lerp(y0, yh, 0.4)), m2 = hipsAt(th + 0.05 + lean * 0.8, 0.22 + deep * 0.03, lerp(y0, yh, 0.75)), bot = hipsAt(th + 0.06 + lean, 0.23 + deep * 0.045, yh);
    m1[2] += w * 0.25; m1[0] -= w * 0.08; m2[2] += w * 0.62; m2[0] -= w * 0.2; bot[2] += w; bot[0] -= w * 0.32;
    P.chain([top, m1, m2, bot], [r0, lerp(r0, r1, 0.5), r1, r1 * 0.9], 0.022, 3);
  }
  /* the swags across the front, hip to hip, each hanging lower than the last */
  for (let j = 0; j < 4; j++) { const pts = [], rad = [], sag = 0.04 + j * 0.046; for (let i = 0; i <= 6; i++) { const u = i / 6, th = lerp(250, 386, u) * D2R; pts.push(hipsAt(th, 0.204 + 0.02 * Math.sin(Math.PI * u) + j * 0.004, rollY(th) - 0.035 - sag * Math.sin(Math.PI * u) ** 0.8 - j * 0.014 * (1 - u))); rad.push(0.014 + 0.006 * Math.sin(Math.PI * u)); } P.chain(pts, rad, 0.02, 3); }
  /* the edge that falls from the right hip across the thigh, turned back on itself */
  P.chain([hipsAt(22 * D2R, 0.19, 0.95), hipsAt(8 * D2R, 0.215, 0.84), hipsAt(-6 * D2R, 0.228, 0.72), hipsAt(-16 * D2R, 0.235, 0.63)], [0.022, 0.026, 0.028, 0.024], 0.02, 3);
  /* over the left shoulder: three folds gathered into a band, up his left side, over, and into the mantle behind */
  for (let i = 0; i < 3; i++) { const o = (i - 1) * 0.024, r = 0.017 + (i % 2) * 0.005;
    P.chain([hipsAt((286 + i * 7) * D2R, 0.198, rollY(5.1) + 0.012), [-0.15 + o * 0.9, 1.2, -0.088 + Math.abs(o) * 0.2], [-0.158 + o, 1.36, -0.11 + Math.abs(o) * 0.3], [-0.152 + o * 1.1, 1.49, -0.074], [-0.146 + o * 1.2, 1.556 - Math.abs(o) * 0.3, 0.012], [-0.13 + o * 1.1, 1.5, 0.1]],
      [r, r, r * 1.05, r, r * 0.95, r], 0.018, 3); }
  /* the mantle: gathered at the shoulder, down his back, and blown out at its foot */
  for (let i = 0; i < 13; i++) { const u = i / 12, deep = R(), r1 = 0.026 + deep * 0.022, a = lerp(-1.2, 0.9, u), wv = Math.sin(u * 7 + 0.6);
    const top = [-0.15 + (u - 0.35) * 0.2, 1.51 - Math.abs(u - 0.3) * 0.1, 0.092 + 0.02 * Math.sin(u * 3.1)], m1 = [-0.13 + (u - 0.4) * 0.36, 1.2, 0.15 + deep * 0.015], m2 = [-0.13 + (u - 0.42) * 0.44, 0.78, 0.175 + 0.02 * wv + deep * 0.02],
      m3 = [-0.15 + (u - 0.45) * 0.56, 0.36, 0.24 + 0.035 * wv + deep * 0.03], m4 = [-0.16 + Math.sin(a) * 0.36, 0.12, 0.35 + Math.cos(a) * 0.1 + 0.04 * wv], bot = [-0.17 + Math.sin(a) * 0.42, 0.014, 0.4 + Math.cos(a) * 0.16 + deep * 0.03];
    P.chain([top, m1, m2, m3, m4, bot], [0.018, 0.022, 0.025, r1, r1 * 1.08, r1 * 1.1], 0.026, 3); }
  E([-0.12, 0.85, 0.165], [0.15, 0.42, 0.04], [-0.06, 0, 0], 0.04); E([-0.15, 0.2, 0.3], [0.22, 0.16, 0.07], [-0.9, 0, 0], 0.04);

  // the head, turned a little to his left with the chin up
  P.push(headMatrix());
  E([0, 1.755, 0.01], [0.075, 0.098, 0.092], null, 0.03);
  E([0, 1.7, -0.03], [0.054, 0.076, 0.065], null, 0.035);
  E([0, 1.645, -0.072], [0.024, 0.021, 0.023], null, 0.02);
  /* the jaw, square and strong, and a chin that stands */
  E([0, 1.64, -0.077], [0.0265, 0.021, 0.0235], null, 0.014);
  for (const s of [1, -1]) {
    C([s * 0.017, 1.641, -0.066], [s * 0.056, 1.674, 0.002], 0.0165, 0.021, 0.018);
    E([s * 0.047, 1.724, -0.057], [0.02, 0.013, 0.02], null, 0.026);
    /* the brow: one clean ridge from the nose's root out over each eye */
    E([s * 0.03, 1.7712, -0.078], [0.03, 0.0098, 0.0155], [0, s * -0.34, s * -0.06], 0.018);
  }
  /* the nose: straight from the brow, a fine bridge, the wings small and cut */
  C([0, 1.772, -0.0905], [0, 1.72, -0.1195], 0.0074, 0.008, 0.013); E([0, 1.7165, -0.1195], [0.0084, 0.0078, 0.0094], null, 0.007);
  for (const s of [1, -1]) { E([s * 0.0104, 1.7122, -0.1064], [0.0064, 0.006, 0.0086], null, 0.007); cutE([s * 0.0058, 1.7052, -0.112], [0.004, 0.0034, 0.006], null, 0.003); }
  /* the eyes: a socket cut under the ridge, a ball set in it, a lid over and a lid under. Blank, as marble eyes are */
  for (const s of [1, -1]) {
    cutE([s * 0.0325, 1.7495, -0.1], [0.021, 0.0125, 0.0165], [0, 0, s * -0.06], 0.012);
    E([s * 0.0325, 1.7482, -0.0712], [0.0142, 0.0142, 0.0142], null, 0.003);
    E([s * 0.0325, 1.7578, -0.0768], [0.0175, 0.0052, 0.0125], [0.3, 0, s * -0.12], 0.003);
    E([s * 0.0325, 1.7392, -0.0756], [0.0158, 0.004, 0.0112], [-0.3, 0, s * 0.05], 0.004);
  }
  /* the mouth: shut, firm and level. Two lips that meet, and the line between them cut fine */
  E([0, 1.683, -0.0855], [0.0255, 0.016, 0.011], null, 0.03);
  E([0, 1.6862, -0.0945], [0.0235, 0.004, 0.0052], null, 0.005); E([0, 1.6772, -0.0935], [0.02, 0.0046, 0.0054], null, 0.005);
  cutE([0, 1.6818, -0.1025], [0.026, 0.0026, 0.0052], null, 0.003);
  cutE([0, 1.6645, -0.1], [0.0085, 0.0025, 0.003], null, 0.008);
  for (const s of [1, -1]) { E([s * 0.077, 1.735, 0.006], [0.008, 0.027, 0.016], [0, s * 0.3, s * -0.1], 0.008); cutE([s * 0.084, 1.737, 0.002], [0.004, 0.015, 0.008], null, 0.005); }

  /* the hair: long, and the wind in it. No cap: it begins at a hairline, springs up and back off the brow and the
     temples in thick locks, and streams out behind him, back and down and to his left, as one mass that the locks lie
     on. A lock is a ribbon of two strands side by side with a cut between them, laid in an S */
  const hc = [0, 1.79, 0.03], hr = [0.084, 0.083, 0.097];
  const cap = (az, el, out = 1) => [hc[0] + Math.sin(az) * Math.cos(el) * hr[0] * out, hc[1] + Math.sin(el) * hr[1] * out, hc[2] - Math.cos(az) * Math.cos(el) * hr[2] * out];
  /* out to at least `k` of the skull's round */
  const lift = (q, k) => { const d = [(q[0] - hc[0]) / hr[0], (q[1] - hc[1]) / hr[1], (q[2] - hc[2]) / hr[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return l >= k ? q : [hc[0] + d[0] / l * k * hr[0], hc[1] + d[1] / l * k * hr[1], hc[2] + d[2] / l * k * hr[2]]; };
  E([0, 1.803, 0.052], [0.077, 0.071, 0.082], null, 0.02); E([0, 1.826, 0.016], [0.076, 0.05, 0.08], null, 0.016); E([0, 1.745, 0.068], [0.074, 0.066, 0.06], null, 0.02);
  /* the mass behind: where its middle runs, and how thick it is there */
  const flow = (u) => [-0.02 - 0.15 * u, 1.735 - 0.1 * u - 0.22 * u * u, 0.085 + 0.37 * u], thick = (u) => lerp(0.07, 0.03, sat(u) ** 1.4);
  { const pts = [], rad = []; for (let i = 0; i <= 5; i++) { pts.push(flow(i / 5)); rad.push(thick(i / 5) * 0.9); } P.chain(pts, rad, 0.03, 4); }
  const fax = norm([-0.15, -0.32, 0.37]), fe2 = norm(cross(fax, [0, 1, 0])), fe1 = cross(fe2, fax);   /* (fe1 is up from the mass, fe2 to his right of it) */
  const onFlow = (u, ph, k = 1) => { const c = flow(u), r = thick(u) * k; return [c[0] + (fe1[0] * Math.sin(ph) + fe2[0] * Math.cos(ph)) * r, c[1] + (fe1[1] * Math.sin(ph) + fe2[1] * Math.cos(ph)) * r, c[2] + (fe1[2] * Math.sin(ph) + fe2[2] * Math.cos(ph)) * r]; };
  const ribbon = (path, r, w, k = 0.007) => { const n = path.length, A = [], B = [], rad = [];
    for (let i = 0; i < n; i++) { const q = path[i], t = norm([path[Math.min(n - 1, i + 1)][0] - path[Math.max(0, i - 1)][0], path[Math.min(n - 1, i + 1)][1] - path[Math.max(0, i - 1)][1], path[Math.min(n - 1, i + 1)][2] - path[Math.max(0, i - 1)][2]]);
      const o = norm([q[0] - hc[0] + 0.05 * (i / n), q[1] - (hc[1] - 0.1 * i / n), q[2] - hc[2] - 0.2 * (i / n)]), sd = norm(cross(t, o)), e = i > n - 3 ? (n - 1 - i) / 2 : 1, ww = w * e;
      A.push([q[0] + sd[0] * ww, q[1] + sd[1] * ww, q[2] + sd[2] * ww]); B.push([q[0] - sd[0] * ww, q[1] - sd[1] * ww, q[2] - sd[2] * ww]); rad.push(r * (i === 0 ? 0.8 : i === n - 1 ? 1.05 : 1.12 - 0.12 * e)); }
    P.chain(A, rad, k, 3); P.chain(B, rad, k, 3); };
  const NL = 14;
  for (let i = 0; i < NL; i++) {
    const ph = (i + 0.5) / NL * 6.2832 + (R() - 0.5) * 0.12, sx = Math.cos(ph), upn = Math.sin(ph), top = Math.max(upn, 0), low = Math.max(-upn, 0);
    /* where it begins: the upper ones along the hairline from the middle of the brow to the temples, the lower ones behind the ears and at the nape */
    const az0 = (sx >= 0 ? 1 : -1) * (upn >= 0 ? lerp(1.5, 0.12, top ** 0.8) + 0.02 : 1.75 + 0.95 * low), el0 = upn >= 0 ? lerp(0.02, 0.3, top) : -0.1 - 0.15 * low;
    const start = cap(az0, el0, 1.0), entry = onFlow(0.16, ph, 1.02), path = [start], wob = 0.012 + R() * 0.01, w0 = R() * 6.3, end = 0.86 + R() * 0.24;
    const mid = (t, k) => lift([lerp(start[0], entry[0], t), lerp(start[1], entry[1], t) + 0.02 * top * Math.sin(t * 3.1416), lerp(start[2], entry[2], t)], k);
    path.push(mid(0.2, 1.1 + 0.07 * top), mid(0.5, 1.12 + 0.04 * top), mid(0.8, 1.08), entry);
    for (let j = 1; j <= 5; j++) { const u = lerp(0.16, end, j / 5), q = onFlow(u, ph + Math.sin(u * 5 + w0) * 0.22, lerp(1.02, 0.7, sat((u - 0.6) / 0.5))), s2 = Math.sin(u * 7.5 + w0) * wob; path.push([q[0] + fe2[0] * s2, q[1] + fe1[1] * s2 * 0.6, q[2] + fe2[2] * s2]); }
    ribbon(path, 0.011 + R() * 0.002, 0.011);
  }
  /* between them, shorter ones from the hairline back over the crown, so that no bare cap shows */
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36 + (R() - 0.5) * 0.08, st = cap(a, 0.24 - Math.abs(a) * 0.12, 1.0), en = cap(a * 1.25 + Math.PI * (a < 0 ? -1 : 1) * 0.72, 0.5, 1.08);
    ribbon([st, lift([lerp(st[0], en[0], 0.3), lerp(st[1], en[1], 0.3) + 0.02, lerp(st[2], en[2], 0.3)], 1.13), lift([lerp(st[0], en[0], 0.65), lerp(st[1], en[1], 0.65) + 0.02, lerp(st[2], en[2], 0.65)], 1.11), en], 0.0105, 0.0105); }
  /* one come forward over his left shoulder */
  ribbon([cap(-1.95, -0.2, 1.05), [-0.082, 1.69, 0.06], [-0.092, 1.63, 0.045], [-0.1, 1.575, 0.02], [-0.112, 1.53, -0.012], [-0.118, 1.49, -0.04], [-0.114, 1.455, -0.058]], 0.0105, 0.008);
  P.pop();
  return P.prims;
}

// ---- the stone
const BOXES = () => {
  const m = headMatrix(), c = V().set(0, 1.71, -0.07).applyMatrix4(m);
  return [
    { name: 'face', lo: [c.x - 0.085, c.y - 0.085, c.z - 0.07], hi: [c.x + 0.085, c.y + 0.085, c.z + 0.06], h: 0.003 },
    { name: 'fist', lo: [GRIP.x - 0.085, 2.0, GRIP.z - 0.08], hi: [GRIP.x + 0.075, 2.175, GRIP.z + 0.08], h: 0.0046 },
    { name: 'hand', lo: [-0.5, 0.83, -0.27], hi: [-0.335, 0.985, -0.085], h: 0.0046 },
    { name: 'head', lo: [-0.46, 1.3, -0.16], hi: [0.16, 1.93, 0.56], h: 0.009 },
  ];
};
const BODY = { lo: [-0.62, 0.004, -0.6], hi: [0.6, 2.2, 0.62], h: 0.0165 };

/* THE ONE THING OF VAREK'S. He is Old Blood, and the Old Blood carry the marks from childhood (canon, Part III: "pale
   raised lines under the skin, branching like veins, at the wrist, the back of the hand"). Varek keeps his under a cuff
   and under the hand he rests over it, and turns his wrist up to read them when he thinks nobody looks. The sculptor
   carved what he saw: on the inside of the wrist of the hand this man holds open, the same lines in the same order as
   on Varek's (`bareWrist`, actors/varek.js: a stem up the middle and one to each side, forking, crossed by short
   strokes). Each stroke is [how far up the arm, how far round, and the same for its end], in Varek's own numbers. */
let WRIST = null;
const MARKS = [[0, 0, 0.03, 0.002], [0.03, 0.002, 0.056, -0.003], [0.056, -0.003, 0.084, 0], [0.002, -0.014, 0.026, -0.018], [0.026, -0.018, 0.05, -0.013], [0.05, -0.013, 0.08, -0.021],
  [0.002, 0.014, 0.022, 0.019], [0.022, 0.019, 0.046, 0.014], [0.046, 0.014, 0.078, 0.022], [0.03, 0.002, 0.044, 0.014], [0.056, -0.003, 0.068, -0.016], [0.016, -0.016, 0.03, 0.002],
  [0.014, -0.008, 0.014, 0.01], [0.04, -0.01, 0.04, 0.004], [0.064, -0.002, 0.064, 0.016], [0.074, -0.012, 0.074, -0.002],
  /* and down onto the heel of the hand, as his run */
  [0, 0, -0.03, 0.003], [0, -0.012, -0.024, -0.019], [0, 0.012, -0.022, 0.02]];
export const MARK = { long: 1.7, round: 1 / 0.036, wide: 0.0021, high: 0.0017 };
function marks(F, scale, pos, nor, col, idx) {
  const W = WRIST, f = W.face, d0 = f[0] * W.up[0] + f[1] * W.up[1] + f[2] * W.up[2], inn = norm([f[0] - W.up[0] * d0, f[1] - W.up[1] * d0, f[2] - W.up[2] * d0]), lat = cross(W.up, inn), e = 0.003;
  const grad = (p) => norm([F.at(p[0] + e, p[1], p[2]) - F.at(p[0] - e, p[1], p[2]), F.at(p[0], p[1] + e, p[2]) - F.at(p[0], p[1], p[2] + 0) + F.at(p[0], p[1], p[2]) - F.at(p[0], p[1] - e, p[2]), F.at(p[0], p[1], p[2] + e) - F.at(p[0], p[1], p[2] - e)]);
  /* a place on the skin: out from the arm's middle on the side the palm faces, then in until the stone is met */
  const skin = (s, z) => { const ax = s >= 0 ? W.up : W.down, l = Math.abs(s) * MARK.long, a = z * MARK.round, r = [inn[0] * Math.cos(a) + lat[0] * Math.sin(a), inn[1] * Math.cos(a) + lat[1] * Math.sin(a), inn[2] * Math.cos(a) + lat[2] * Math.sin(a)];
    const p = [W.at[0] + ax[0] * l + r[0] * 0.075, W.at[1] + ax[1] * l + r[1] * 0.075, W.at[2] + ax[2] * l + r[2] * 0.075];
    for (let i = 0; i < 40; i++) { const d = F.at(p[0], p[1], p[2]); if (Math.abs(d) < 0.0002) break; p[0] -= r[0] * d * 0.8; p[1] -= r[1] * d * 0.8; p[2] -= r[2] * d * 0.8; }
    return p; };
  for (const m of MARKS) {
    const n = 6, row = [];
    for (let i = 0; i <= n; i++) row.push(skin(lerp(m[0], m[2], i / n), lerp(m[1], m[3], i / n)));
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const p = row[i], q = row[Math.min(n, i + 1)], o = row[Math.max(0, i - 1)], N = grad(p), t = norm([q[0] - o[0], q[1] - o[1], q[2] - o[2]]), S = norm(cross(t, N)), end = i === 0 || i === n ? 0.35 : 1, w = MARK.wide * (0.6 + 0.4 * end), h = MARK.high * end;
      for (const k of [-1, 0, 1]) { const x = p[0] + S[0] * w * k + N[0] * (k ? -0.0006 : h), y = p[1] + S[1] * w * k + N[1] * (k ? -0.0006 : h), z = p[2] + S[2] * w * k + N[2] * (k ? -0.0006 : h), nn = k ? norm([N[0] * 0.5 + S[0] * k, N[1] * 0.5 + S[1] * k, N[2] * 0.5 + S[2] * k]) : N, c = k ? 0.5 : 1;
        pos.push(x * scale, y * scale, z * scale); nor.push(nn[0], nn[1], nn[2]); col.push(c, c, c); }
    }
    for (let i = 0; i < n; i++) { const a = base + i * 3, b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1, a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
  }
}

/* A circlet over the hair, for the statue's file to leaf with gold (`aMat` 1): a plain band a little lower behind than
   before, laid on the hair wherever the hair is, in the head's own frame */
function circlet(F, scale, pos, nor, col, idx) {
  const M = headMatrix(), v = V(), N = 56, rad = [], first = pos.length / 3;
  const at = (a, y, r) => { v.set(Math.sin(a) * r, y, 0.036 - Math.cos(a) * r).applyMatrix4(M); return [v.x, v.y, v.z]; }, yOf = (a) => 1.826 + 0.012 * Math.cos(a);
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832; let r = 0.05; for (let k = 0; k < 60; k++) { const p = at(a, yOf(a), r), d = F.at(p[0], p[1], p[2]); if (d > -0.0003) break; r += Math.max(-d * 0.8, 0.0015); } rad.push(r); }
  /* it lies on the highest hair near it, and runs evenly */
  const hi = rad.map((_, i) => Math.max(rad[(i + N - 2) % N], rad[(i + N - 1) % N], rad[i], rad[(i + 1) % N], rad[(i + 2) % N])), sm = hi.map((_, i) => { let t = 0; for (let j = -3; j <= 3; j++) t += hi[(i + N + j) % N]; return t / 7; });
  const up = V().set(0, 1, 0).transformDirection(M).toArray();
  const put = (A, B, C, D, want, round) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; let n = norm(cross(u, w)); const sg = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? -1 : 1; n = n.map((q) => q * sg);
    const o = pos.length / 3; for (const q of sg > 0 ? [A, B, C, D] : [A, D, C, B]) { const m = round ? norm([q[0] - round[0], q[1] - round[1] + (q === C || q === D ? 0.02 : -0.02), q[2] - round[2]]) : n; pos.push(q[0] * scale, q[1] * scale, q[2] * scale); nor.push(m[0], m[1], m[2]); col.push(1, 1, 1); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832, o0 = sm[i] + 0.0045, o1 = sm[j] + 0.0045, h = 0.0058, y0 = yOf(a0), y1 = yOf(a1);
    const A = at(a0, y0 - h, o0), B = at(a1, y1 - h, o1), C = at(a1, y1 + h, o1), D = at(a0, y0 + h, o0), c = at(a0, y0, 0);
    put(A, B, C, D, [A[0] - c[0], A[1] - c[1], A[2] - c[2]], c); put(D, C, at(a1, y1 + h, o1 - 0.012), at(a0, y0 + h, o0 - 0.012), up); put(at(a0, y0 - h, o0 - 0.012), at(a1, y1 - h, o1 - 0.012), B, A, up.map((q) => -q)); }
  return first;
}

/* how much coarser than the finest carving each part is cut, to hold the figure to what a city's square can spend on
   him (about 40,000 triangles; the plan of Ironhaven, docs/regions/ironhaven.md). `fine: true` cuts every part at 1,
   which is about 94,000 */
export const CUT = { face: 1.3, fist: 1.9, hand: 1.25, head: 1.3, body: 2 };
/* The figure as a geometry: position, normal, colour (how open each corner is to the sky, as a grey), and `aMat`,
   nought but on the circlet: the statue's file adds the sword. `detail` 1 is the carved figure; 0 is a plain one for far off */
export function buildFigure(o = {}) { const k = carving(o); for (const _ of k.work); delete BEGUN[k.key]; return k.geo; }
/* The same carving a millisecond at a time, before it is wanted: six hundred of them, the most of any one thing in the city
   (Session 3587; ironhaven-kingsway.js asks for it). `buildFigure` finishes what is begun */
export function* figureAhead(o) { const k = carving(o); while (BEGUN[k.key] === k && !k.geo && !k.work.next().done) yield; }
const BEGUN = {};
const carving = ({ scale = 3, detail = 1, fine = false } = {}) => { const key = [scale, detail, fine].join(); let k = BEGUN[key]; if (!k) { k = BEGUN[key] = { key, geo: null, work: null }; k.work = carve({ scale, detail, fine }, k); } return k; };
function* carve({ scale, detail, fine }, out) {
  const prims = sculpt(); yield; const F = new Field(prims), boxes = BOXES(), parts = [], bh = BODY.h * (fine ? 1 : CUT.body);
  if (!fine) for (const b of boxes) b.h *= CUT[b.name];
  const f0 = (x, y, z) => Math.max(F.at(x, y, z), 0.004 - y);
  if (!detail) parts.push({ lo: BODY.lo, hi: BODY.hi, h: 0.042, f: f0 });
  else {
    boxes.forEach((b, i) => { const ov = b.h * 0.6; parts.push({ lo: b.lo, hi: b.hi, h: b.h, f: (x, y, z) => { let d = Math.max(f0(x, y, z), sdBox(b, x, y, z) + b.h * 1.01); for (let j = 0; j < i; j++) d = Math.max(d, -(sdBox(boxes[j], x, y, z) + boxes[j].h * 1.01 + ov)); return d; } }); });
    parts.push({ lo: BODY.lo, hi: BODY.hi, h: bh, f: (x, y, z) => { let d = f0(x, y, z); for (const b of boxes) d = Math.max(d, -(sdBox(b, x, y, z) + b.h * 1.01 + bh * 0.6)); return d; } });
  }
  const pos = [], nor = [], col = [], idx = [];
  for (const p of parts) {
    const pad = p.h * 1.5, m = yield* nets(p.f, p.lo.map((v) => v - pad), p.hi.map((v) => v + pad), p.h), base = pos.length / 3, n = m.pos.length / 3, e = Math.min(p.h * 0.6, 0.004), keep = new Uint8Array(n), N = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (i % 48 === 47) yield;
      let x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], gx, gy, gz, d0 = F.at(x, y, z);
      keep[i] = d0 > -p.h * 0.25 && y > 0.006 ? 1 : 0;   /* a corner deep in the stone is the inside of a cut: nobody sees it */
      const slope = () => { gx = F.at(x + e, y, z) - F.at(x - e, y, z); gy = F.at(x, y + e, z) - F.at(x, y - e, z); gz = F.at(x, y, z + e) - F.at(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; };
      slope();
      /* where a part was cut off from its neighbour, the cut's first corners lie just inside the stone: each is brought
         out to the surface, so the cut's lip lies on the stone and is lit as it is, and no dark seam shows */
      if (d0 < -p.h * 0.25 && d0 > -p.h * 1.7 && y > 0.006) { const x0 = x, y0 = y, z0 = z; for (let it = 0; it < 3; it++) { const d = F.at(x, y, z); x -= gx * d; y -= gy * d; z -= gz * d; slope(); }
        keep[i] = Math.abs(F.at(x, y, z)) < p.h * 0.2 && Math.hypot(x - x0, y - y0, z - z0) < p.h * 2.2 ? 1 : 0; m.pos[i * 3] = x; m.pos[i * 3 + 1] = y; m.pos[i * 3 + 2] = z; }
      N[i * 3] = gx; N[i * 3 + 1] = gy; N[i * 3 + 2] = gz;
      const o1 = sat(F.at(x + gx * 0.012, y + gy * 0.012, z + gz * 0.012) / 0.012), o2 = sat(F.at(x + gx * 0.04, y + gy * 0.04, z + gz * 0.04) / 0.04), o3 = sat(F.at(x + gx * 0.11, y + gy * 0.11 + 0.03, z + gz * 0.11) / 0.11);
      const ao = 0.3 + 0.7 * (0.3 * o1 + 0.4 * o2 + 0.3 * o3);
      pos.push(x * scale, y * scale, z * scale); nor.push(gx, gy, gz); col.push(ao, ao, ao);
    }
    for (let t = 0; t < m.tri.length; t += 3) {
      let a = m.tri[t], b = m.tri[t + 1], c = m.tri[t + 2]; if (!keep[a] || !keep[b] || !keep[c]) continue;
      const ax = m.pos[a * 3], ay = m.pos[a * 3 + 1], az = m.pos[a * 3 + 2], ux = m.pos[b * 3] - ax, uy = m.pos[b * 3 + 1] - ay, uz = m.pos[b * 3 + 2] - az, vx = m.pos[c * 3] - ax, vy = m.pos[c * 3 + 1] - ay, vz = m.pos[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, s = nx * (N[a * 3] + N[b * 3] + N[c * 3]) + ny * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + nz * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
      if (s < 0) { const q = b; b = c; c = q; }
      idx.push(base + a, base + b, base + c);
    }
  }
  yield; if (detail) marks(F, scale, pos, nor, col, idx);
  yield;
  const gilt = circlet(F, scale, pos, nor, col, idx);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(1, gilt), 1)); g.setIndex(idx);
  out.geo = g;
}
