/* global THREE */
/* What Varek is cut from (Session 3995): sheets of corners, each with its colour, its place in a painted picture and up to
   four bones. It asks nothing of the game. (figure-shape.js has a mesh of the same kind; its corners have no place in a
   picture, and he is the one body in the game with skin and cloth that are painted.) */
export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const gs = (x, s) => Math.exp(-0.5 * (x / s) * (x / s));
export const pw = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
const _c = new THREE.Color();
export const C = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
export const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const wmix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] * (1 - t); for (const k in b) o[k] = (o[k] || 0) + b[k] * t; return o; };
/* a number from 0 to 1 that is always the same for the same i and k */
export const roll = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
/* rows of numbers by the first of each (which must rise), and the row at any place between, smoothly */
export function curve(keys) {
  const n = keys.length;
  return (t) => {
    let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
    const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(n - 1, i + 2)], h = c[0] - b[0], u = clamp01((t - b[0]) / h), u2 = u * u, u3 = u2 * u, out = [t];
    for (let k = 1; k < b.length; k++) { const m0 = ((c[k] - a[k]) / (c[0] - a[0])) * h, m1 = ((d[k] - b[k]) / (d[0] - b[0])) * h; out[k] = (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1; }
    return out;
  };
}

export class Sheets {
  constructor(defs) { this.idx = {}; defs.forEach((d, i) => (this.idx[d[0]] = i)); this.pos = []; this.col = []; this.uv = []; this.si = []; this.sw = []; this.ind = []; this.weld = []; }
  get n() { return this.pos.length / 3; }
  v(p, c, w, uv) {
    this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2]); this.uv.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
    const e = []; for (const k in w) if (w[k] > 0.004) { if (this.idx[k] === undefined) throw new Error('no bone ' + k); e.push([this.idx[k], w[k]]); }
    e.sort((a, b) => b[1] - a[1]); if (e.length > 4) e.length = 4; let s = 0; for (const x of e) s += x[1];
    for (let k = 0; k < 4; k++) { this.si.push(k < e.length ? e[k][0] : 0); this.sw.push(k < e.length ? e[k][1] / s : 0); }
  }
  /* nu by nv corners, f(i, j) -> { p, c, w, uv }. `wrap`: the last column lies on the first and is lit as one with it (give
     nu one more than there are). `out`: a point the sheet faces away from, or a function of a corner that says which way is out */
  grid(nu, nv, f, o = {}) {
    const base = this.n, P = [], tri = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const r = f(i, j); P.push(r.p); this.v(r.p, r.c, r.w, r.uv); }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      if (o.keep && !o.keep(i, j)) continue;
      const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; if ((i + j) & 1 && !o.even) tri.push(a, b, d, a, d, c); else tri.push(a, b, c, b, d, c);
    }
    if (o.wrap) for (let j = 0; j < nv; j++) this.weld.push(base + j * nu, base + j * nu + nu - 1);
    const cap = (j) => { let x = 0, y = 0, z = 0; for (let i = 0; i < nu - 1; i++) { const q = P[j * nu + i]; x += q[0]; y += q[1]; z += q[2]; } const k = nu - 1, r = f(0, j), n = P.length, q = [x / k, y / k, z / k]; P.push(q); this.v(q, o.capC || r.c, r.w, r.uv); for (let i = 0; i < nu - 1; i++) { if (j) tri.push(n, j * nu + i + 1, j * nu + i); else tri.push(n, j * nu + i, j * nu + i + 1); } };
    if (o.capA) cap(0); if (o.capB) cap(nv - 1);
    /* which way it faces is asked of the sheet as a whole */
    let vol = 0; const out = o.out;
    for (let t = 0; t < tri.length; t += 3) {
      const a = P[tri[t]], b = P[tri[t + 1]], c = P[tri[t + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const q = typeof out === 'function' ? out(a) : [a[0] - out[0], a[1] - out[1], a[2] - out[2]]; vol += nx * q[0] + ny * q[1] + nz * q[2];
    }
    const turn = vol < 0; for (let t = 0; t < tri.length; t += 3) if (turn) this.ind.push(base + tri[t], base + tri[t + 2], base + tri[t + 1]); else this.ind.push(base + tri[t], base + tri[t + 1], base + tri[t + 2]);
    return this;
  }
  /* a tube along a line of rings: r = { p (its middle), u, v (its two ways across, with their lengths), c, w, uv0 } */
  tube(R, seg, o = {}) { return this.grid(seg + 1, R.length, (i, j) => { const a = (i / seg) * Math.PI * 2, r = R[j], cs = Math.cos(a), sn = Math.sin(a); return { p: [0, 1, 2].map((k) => r.p[k] + r.u[k] * cs + r.v[k] * sn), c: r.c, w: r.w, uv: o.uv ? o.uv(i / seg, j) : [0, 0] }; }, { wrap: true, capA: o.capA !== false, capB: o.capB !== false, out: o.out || (() => { const m = R[R.length >> 1].p; return [0, 0, 0]; }), ...o }); }
  geometry() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.pos, 3)); g.setAttribute('color', F(this.col, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.ind); g.computeVertexNormals();
    const n = g.attributes.normal.array, W = this.weld; for (let i = 0; i < W.length; i += 2) { const a = W[i] * 3, b = W[i + 1] * 3; let x = n[a] + n[b], y = n[a + 1] + n[b + 1], z = n[a + 2] + n[b + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; n[a] = n[b] = x; n[a + 1] = n[b + 1] = y; n[a + 2] = n[b + 2] = z; }
    return g;
  }
}
