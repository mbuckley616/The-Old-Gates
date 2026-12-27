/* global THREE */
/* What rig.js's bodies, the hats and the beasts are built with: a mesh put together of rings, balls and boxes, each corner told its bones.
   (A file of its own since Session 3778, so that a thread beside the game can read it without rig.js, which hands it on) */
const _c = new THREE.Color();
export class Builder {
  constructor(defs) {
    this.idx = {}; defs.forEach((d, i) => (this.idx[d[0]] = i));
    this.pos = []; this.col = []; this.si = []; this.sw = []; this.ind = [];
    /* what each corner was made as part of (see piece, below): bookkeeping beside the shape, which it does not touch */
    this.tag = null; this.tags = [];
  }
  vert(x, y, z, col, w) {
    if (this.xf) { const p = this.xf(x, y, z); x = p[0]; y = p[1]; z = p[2]; }
    const n = this.pos.length / 3;
    this.pos.push(x, y, z); this.tags.push(this.tag);
    _c.set(col); this.col.push(_c.r, _c.g, _c.b);
    const a = [0, 0, 0, 0], b = [0, 0, 0, 0];
    let sum = 0;
    for (let i = 0; i < w.length && i < 8; i += 2) { a[i / 2] = this.idx[w[i]]; b[i / 2] = w[i + 1]; sum += w[i + 1]; }
    this.si.push(...a); this.sw.push(b[0] / sum, b[1] / sum, b[2] / sum, b[3] / sum);
    return n;
  }
  // rings: [{p:[x,y,z], ru, rv, w:[bone,weight,...] | (cos,sin)=>[...], c:hex}], swept along their centres. o.t, if given,
  // says what each ring is part of by its place in the list (a sleeve's rings are the coat's and its hand's are not)
  tube(rings, o = {}) {
    const u = o.u || [1, 0, 0], v = o.v || [0, 0, 1], seg = o.seg || 10, first = [], was = this.tag, tagOf = (ri) => (o.t ? o.t(ri) : was);
    const a = rings[0].p, b = rings[rings.length - 1].p;
    const cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
    const flip = cx * (b[0] - a[0]) + cy * (b[1] - a[1]) + cz * (b[2] - a[2]) < 0;
    rings.forEach((r, ri) => {
      first.push(this.pos.length / 3); this.tag = tagOf(ri);
      for (let k = 0; k < seg; k++) {
        const th = (k / seg) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
        const rv = s < 0 && r.rvF !== undefined ? r.rvF : r.rv;
        const w = typeof r.w === 'function' ? r.w(c, s) : r.w;
        this.vert(r.p[0] + u[0] * c * r.ru + v[0] * s * rv, r.p[1] + u[1] * c * r.ru + v[1] * s * rv, r.p[2] + u[2] * c * r.ru + v[2] * s * rv, r.c, w);
      }
      if (ri > 0) {
        const p0 = first[ri - 1], p1 = first[ri];
        for (let k = 0; k < seg; k++) {
          const k1 = (k + 1) % seg, A = p0 + k, B = p0 + k1, C = p1 + k, D = p1 + k1;
          if (flip) this.ind.push(A, C, B, B, C, D); else this.ind.push(A, B, C, B, D, C);
        }
      }
    });
    const cap = (ri, rev) => {
      this.tag = tagOf(ri);
      const r = rings[ri], w = typeof r.w === 'function' ? r.w(0, 0) : r.w, c = this.vert(r.p[0], r.p[1], r.p[2], r.capC || r.c, w), p = first[ri];
      for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; if (rev) this.ind.push(c, p + k1, p + k); else this.ind.push(c, p + k, p + k1); }
    };
    if (o.cap !== false && o.cap !== 'end') cap(0, !flip);
    if (o.cap !== false && o.cap !== 'start') cap(rings.length - 1, flip);
    this.tag = was;
    return this;
  }
  ellipsoid(c, r, col, w, o = {}) {
    const ws = o.ws || 8, hs = o.hs || 6, base = this.pos.length / 3, keep = o.keep;
    const pts = [];
    for (let j = 0; j <= hs; j++) for (let i = 0; i < ws; i++) {
      const ph = (j / hs) * Math.PI, th = (i / ws) * Math.PI * 2;
      const x = c[0] + Math.sin(ph) * Math.cos(th) * r[0], y = c[1] + Math.cos(ph) * r[1], z = c[2] + Math.sin(ph) * Math.sin(th) * r[2];
      pts.push([x, y, z]); this.vert(x, y, z, typeof col === 'function' ? col(x, y, z) : col, typeof w === 'function' ? w(x, y, z) : w);
    }
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) {
      const i1 = (i + 1) % ws, A = j * ws + i, B = j * ws + i1, C = (j + 1) * ws + i, D = (j + 1) * ws + i1;
      if (keep) { const m = [(pts[A][0] + pts[D][0]) / 2, (pts[A][1] + pts[D][1]) / 2, (pts[A][2] + pts[D][2]) / 2]; if (!keep(m[0], m[1], m[2])) continue; }
      this.ind.push(base + A, base + B, base + C, base + B, base + D, base + C);
    }
    return this;
  }
  box(c, h, col, w, yaw = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), base = this.pos.length / 3;
    for (let k = 0; k < 8; k++) {
      const x = (k & 1 ? 1 : -1) * h[0], y = (k & 2 ? 1 : -1) * h[1], z = (k & 4 ? 1 : -1) * h[2];
      this.vert(c[0] + x * cs + z * sn, c[1] + y, c[2] - x * sn + z * cs, col, w);
    }
    const f = [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5];
    for (const i of f) this.ind.push(base + i);
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ind);
    g.computeVertexNormals();
    return g;
  }
  // The triangles whose three corners were all made under one tag, as a shape of their own, standing as it was built and
  // with no bones: a thing that is worn, off the body (wornPiece, below). Nothing, if no triangle has the tag.
  piece(tag, move) {
    const at = new Map(), pos = [], col = [], ind = [];
    for (let i = 0; i < this.ind.length; i += 3) {
      const tri = [this.ind[i], this.ind[i + 1], this.ind[i + 2]];
      if (tri.some((v) => this.tags[v] !== tag)) continue;
      for (const v of tri) {
        if (!at.has(v)) { at.set(v, pos.length / 3); const q = [this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]]; pos.push(...(move ? move(q) : q)); col.push(this.col[v * 3], this.col[v * 3 + 1], this.col[v * 3 + 2]); }
        ind.push(at.get(v));
      }
    }
    if (!ind.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ind); g.computeVertexNormals();
    return g;
  }
}
