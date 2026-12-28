/* global THREE */
// How near the stone of a hall is, as it is drawn (Session 3856). What is solid in the Old Gate's hall is boxes and rounds, and its carving stands
// out of them: a body as long as the Sky Leviathan's, told only of the boxes, brushed the carving as it went by. This is asked instead:
// `far(p)` is the way from a point to the nearest stone drawn, up to `MOST` metres, less than nothing inside what is solid, and `out(p, o)` the way out.
//
// It is a lattice of `L` metres. The meshes' triangles are laid by into cells once, and a point of the lattice is measured the first time
// anybody comes near it and kept, so it costs what is flown through and no more. Whoever asks is not where the stone moves.
const V3 = THREE.Vector3, L = 0.5, C = 2, MOST = 3;
export class StoneField {
  constructor(meshes, solid, box) {
    this.solid = solid; const [x0, y0, z0, x1, y1, z1] = box; this.o = [x0, y0, z0]; this.n = [x1 - x0, y1 - y0, z1 - z0].map((v) => Math.ceil(v / L) + 1); this.v = new Int8Array(this.n[0] * this.n[1] * this.n[2]);
    this.c = [x1 - x0, y1 - y0, z1 - z0].map((v) => Math.ceil(v / C) + 1); const a = new V3(), pos = []; for (const m of meshes) { m.updateWorldMatrix(true, false); const Q = m.geometry.attributes.position, I = m.geometry.index, k = I ? I.count : Q.count; const T = new Float32Array(k * 3); for (let i = 0; i < k; i++) { a.fromBufferAttribute(Q, I ? I.getX(i) : i).applyMatrix4(m.matrixWorld); T[i * 3] = a.x; T[i * 3 + 1] = a.y; T[i * 3 + 2] = a.z; } pos.push(T); }
    let len = 0; for (const T of pos) len += T.length; const T = this.t = new Float32Array(len); len = 0; for (const q of pos) { T.set(q, len); len += q.length; }
    /* two passes: how many in each cell, then which */
    const cells = this.c[0] * this.c[1] * this.c[2], start = this.start = new Uint32Array(cells + 1); this.each((c) => { start[c + 1]++; }); for (let i = 0; i < cells; i++) start[i + 1] += start[i]; const at = start.slice(), ids = this.ids = new Uint32Array(start[cells]); this.each((c, i) => { ids[at[c]++] = i; });
    this.seen = new Uint32Array(T.length / 9); this.turn = 0;
  }
  each(fn) {
    const T = this.t, lo = [0, 0, 0], hi = [0, 0, 0], [nx, ny, nz] = this.c;
    for (let i = 0; i < T.length; i += 9) {
      for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + 3 + k], c = T[i + 6 + k]; lo[k] = Math.max(0, Math.floor((Math.min(a, b, c) - this.o[k]) / C)); hi[k] = Math.min(this.c[k] - 1, Math.floor((Math.max(a, b, c) - this.o[k]) / C)); }
      for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) fn(x + nx * (y + ny * z), i / 9);
    }
  }
  /* a point of the lattice, measured */
  measure(x, y, z, most) {
    const MOST = most, T = this.t, [nx, ny, nz] = this.c, turn = ++this.turn; let best = MOST * MOST; const cx = (v, k) => Math.floor((v - this.o[k]) / C), lim = (v, n) => Math.max(0, Math.min(n - 1, v));
    for (let k = lim(cx(z - MOST, 2), nz), ke = lim(cx(z + MOST, 2), nz); k <= ke; k++) for (let j = lim(cx(y - MOST, 1), ny), je = lim(cx(y + MOST, 1), ny); j <= je; j++) for (let i = lim(cx(x - MOST, 0), nx), ie = lim(cx(x + MOST, 0), nx); i <= ie; i++) {
      const c = i + nx * (j + ny * k); for (let s = this.start[c]; s < this.start[c + 1]; s++) {
        const id = this.ids[s]; if (this.seen[id] === turn) continue; this.seen[id] = turn; const d = toTri(T, id * 9, x, y, z, best); if (d < best) best = d;
      }
    }
    const d = Math.sqrt(best); return this.solid(x, y, z) ? -d : d;
  }
  node(i, j, k) {
    const [nx, ny, nz] = this.n, V = this.v; if (i < 1 || j < 1 || k < 1 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return MOST; const n = i + nx * (j + ny * k); let v = V[n]; if (v) return v / 126 * MOST;
    /* no further from stone than a point beside it is, and the step between: so little of the stone need be looked at once one is known */
    let m = MOST; for (const q of [1, nx, nx * ny]) for (const u of [n - q, n + q]) if (V[u]) m = Math.min(m, Math.abs(V[u]) / 126 * MOST + L + 0.02);
    v = V[n] = Math.round(this.measure(this.o[0] + i * L, this.o[1] + j * L, this.o[2] + k * L, m) / MOST * 126) || 1; return v / 126 * MOST;
  }
  /* what is solid has changed: measured afresh as it is come to */
  forget() { this.v.fill(0); }
  /* the way to the nearest stone from here; with `o`, the way straight out of it is laid there */
  far(p, o) {
    const x = (p.x - this.o[0]) / L, y = (p.y - this.o[1]) / L, z = (p.z - this.o[2]) / L, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k;
    const a = this.node(i, j, k), b = this.node(i + 1, j, k), c = this.node(i, j + 1, k), d = this.node(i + 1, j + 1, k), e = this.node(i, j, k + 1), f = this.node(i + 1, j, k + 1), g = this.node(i, j + 1, k + 1), h = this.node(i + 1, j + 1, k + 1);
    const lo = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v, hi = (e * (1 - u) + f * u) * (1 - v) + (g * (1 - u) + h * u) * v;
    if (o) { o.set(((b - a) * (1 - v) + (d - c) * v) * (1 - w) + ((f - e) * (1 - v) + (h - g) * v) * w, ((c - a) * (1 - u) + (d - b) * u) * (1 - w) + ((g - e) * (1 - u) + (h - f) * u) * w, hi - lo); const l = o.length(); if (l > 1e-4) o.multiplyScalar(1 / l); else o.set(0, 0, 0); }
    return lo * (1 - w) + hi * w;
  }
}
/* the square of the way from a point to a triangle, or `best` if it is no nearer */
function toTri(T, i, x, y, z, best) {
  const ax = T[i] - x, ay = T[i + 1] - y, az = T[i + 2] - z, bx = T[i + 3] - x, by = T[i + 4] - y, bz = T[i + 5] - z, cx = T[i + 6] - x, cy = T[i + 7] - y, cz = T[i + 8] - z;
  let m = Math.max(Math.min(ax, bx, cx), -Math.max(ax, bx, cx), 0), s = m * m; m = Math.max(Math.min(ay, by, cy), -Math.max(ay, by, cy), 0); s += m * m; m = Math.max(Math.min(az, bz, cz), -Math.max(az, bz, cz), 0); s += m * m; if (s >= best) return best;
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, d1 = -(ux * ax + uy * ay + uz * az), d2 = -(vx * ax + vy * ay + vz * az);
  const at = (p, q) => { const X = ax + ux * p + vx * q, Y = ay + uy * p + vy * q, Z = az + uz * p + vz * q; return X * X + Y * Y + Z * Z; };
  if (d1 <= 0 && d2 <= 0) return at(0, 0); const d3 = -(ux * bx + uy * by + uz * bz), d4 = -(vx * bx + vy * by + vz * bz); if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const C_ = d1 * d4 - d3 * d2; if (C_ <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0); const d5 = -(ux * cx + uy * cy + uz * cz), d6 = -(vx * cx + vy * cy + vz * cz); if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const B = d5 * d2 - d1 * d6; if (B <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6)); const A = d3 * d6 - d5 * d4; if (A <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); }
  const k = 1 / ((A + B + C_) || 1e-12); return at(B * k, C_ * k);
}
