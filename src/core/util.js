// Small maths: easing, damping, hashes, seeded streams, value noise.
export const TAU = Math.PI * 2;
/* work written as steps (a generator), done all at once: what it returns (Session 3802) */
export const drain = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
export const smax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k));
export const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
export function angDelta(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
export const dampAngle = (a, b, lambda, dt) => a + angDelta(a, b) * (1 - Math.exp(-lambda * dt));
export const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
export const easeIn = (t) => t * t * t;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function strSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// A seeded stream. Outcomes (loot, spawns, damage) draw from one keyed by place and id; cosmetics may use Math.random.
export function rng(seed) {
  let a = (typeof seed === 'string' ? strSeed(seed) : seed) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}

export function vnoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
/* The land of a region asks for some fifty million octaves of this, so `vnoise` and `hash2` are written out in its loop, and a
   cell's four corners share their sums (Session 3759): a step of one along x or y adds its prime. The same numbers to the bit */
const PX = 374761393, PY = 668265263, PS = 1442695041, SCR = 1274126177;
export function fbm(x, y, oct = 4, seed = 0) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) {
    const px = x * f, py = y * f, x0 = Math.floor(px), y0 = Math.floor(py), xf = px - x0, yf = py - y0, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const S = Math.imul(seed + i * 17, PS), hx = Math.imul(x0, PX), hx1 = (hx + PX) | 0, hy0 = Math.imul(y0, PY), hy = hy0 ^ S, hy1 = (hy0 + PY) ^ S;
    let p = hx ^ hy, q = hx1 ^ hy, r = hx ^ hy1, w = hx1 ^ hy1;
    p = Math.imul(p ^ (p >>> 13), SCR); q = Math.imul(q ^ (q >>> 13), SCR); r = Math.imul(r ^ (r >>> 13), SCR); w = Math.imul(w ^ (w >>> 13), SCR);
    const A = ((p ^ (p >>> 16)) >>> 0) / 4294967296, B = ((q ^ (q >>> 16)) >>> 0) / 4294967296, C = ((r ^ (r >>> 16)) >>> 0) / 4294967296, D = ((w ^ (w >>> 16)) >>> 0) / 4294967296;
    s += a * ((A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v) * 2 - 1); n += a; a *= 0.5; f *= 2.03;
  }
  return s / n;
}
export function ridged(x, y, oct = 5, seed = 0) {
  let s = 0, a = 0.5, f = 1, n = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    let r = 1 - Math.abs(vnoise(x * f, y * f, seed + i * 13));
    r *= r * w; w = sat(r * 1.6);
    s += a * r; n += a; a *= 0.5; f *= 2.07;
  }
  return s / n;
}

// Catmull-Rom through points [[x,z],...] sampled every `step` metres -> [{x,z,t}] with t in 0..1 along the length.
export function spline(pts, step = 3) {
  const out = [];
  const P = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  const last = pts[pts.length - 1];
  out.push({ x: last[0], z: last[1] });
  let d = 0;
  out[0].d = 0;
  for (let i = 1; i < out.length; i++) { d += Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z); out[i].d = d; }
  for (const p of out) p.t = p.d / d;
  out.length_ = d;
  return out;
}
export function distToPath(path, x, z) {
  let best = 1e9, bt = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? sat(((x - a.x) * dx + (z - a.z) * dz) / l2) : 0;
    const px = a.x + dx * u - x, pz = a.z + dz * u - z;
    const d = px * px + pz * pz;
    if (d < best) { best = d; bt = a.t + (b.t - a.t) * u; }
  }
  return [Math.sqrt(best), bt];
}
/* `distToPath` for one who asks it of a whole grid (Session 3587): the same answer to the bit, with most of the path left
   unmeasured. The path is taken in runs of eight, each with the box it lies in, and a run whose box is further off than
   the nearest found is passed over. `out` is filled with the distance and the t. What was nearest to the last point asked
   is measured first, which is what makes the rest easy to rule out; it only ever rules out, so the order of the points does
   not matter. (A run is passed over only when it is further by more than rounding could make up.) */
export function pathNear(path) {
  const RUN = 8, n = path.length - 1, m = Math.ceil(n / RUN), box = new Float64Array(m * 4); let last = 0;
  for (let q = 0; q < m; q++) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = q * RUN; i <= Math.min(n, (q + 1) * RUN); i++) { const p = path[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    box.set([x0, x1, z0, z1], q * 4);
  }
  const sq = (i, x, z) => {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, u = l2 > 0 ? sat(((x - a.x) * dx + (z - a.z) * dz) / l2) : 0;
    const px = a.x + dx * u - x, pz = a.z + dz * u - z; return px * px + pz * pz;
  };
  return (x, z, out) => {
    let best = 1e9, bi = -1, lim = n > 0 ? sq(last, x, z) : 0;
    for (let q = 0; q < m; q++) {
      const o = q * 4, ex = Math.max(box[o] - x, 0, x - box[o + 1]), ez = Math.max(box[o + 2] - z, 0, z - box[o + 3]);
      if ((ex * ex + ez * ez) * 0.999999 - 1e-6 > lim) continue;
      for (let i = q * RUN, e = Math.min(n, i + RUN); i < e; i++) { const d = sq(i, x, z); if (d < best) { best = d; bi = i; if (d < lim) lim = d; } }
    }
    out[0] = Math.sqrt(best); out[1] = 0; if (bi < 0) return out;
    const a = path[bi], b = path[bi + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, u = l2 > 0 ? sat(((x - a.x) * dx + (z - a.z) * dz) / l2) : 0;
    out[1] = a.t + (b.t - a.t) * u; last = bi; return out;
  };
}
