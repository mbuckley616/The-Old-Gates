/* global THREE */
// A cloak: a small sheet of points hung from the shoulders, pulled by its own weight and the wind, kept off the body.
import { lambert, U } from '../render/shared.js';

const V3 = THREE.Vector3;
const _p = new V3(), _c = new V3(), _h = new V3(), _w = new V3(), _n = new V3(), _x = new V3(), _y = new V3();
const W = 6, H = 8;
export class Cape {
  constructor(rig, o = {}) {
    this.rig = rig; this.len = o.length || 0.78; this.wide = o.width || 0.19; this.n = W * H; this.scale = rig.root.scale.x;
    this.p = new Float32Array(this.n * 3); this.q = new Float32Array(this.n * 3); this.ready = false;
    const col = new THREE.Color(o.color || 0x5a1f1a), trim = new THREE.Color(o.trim || o.color || 0x5a1f1a), cols = new Float32Array(this.n * 3), idx = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, c = j === H - 1 ? trim : col, sh = 0.82 + 0.18 * Math.abs(i - 2.5) / 2.5;
      cols[k * 3] = c.r * sh; cols[k * 3 + 1] = c.g * sh; cols[k * 3 + 2] = c.b * sh;
      if (j < H - 1 && i < W - 1) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3));
    this.mesh = new THREE.Mesh(g, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'cape' }));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.acc = 0;
    // 0 hung, 1 spread: a glider holds the hem out in both hands, and the cloak is the wing (actors/player.js)
    this.spread = 0;
    // what is slung over it, if anything: { at, dir } on the chest's axes (a two-hander across the back, actors/anim.js)
    this.under = null;
  }
  pin(i, out) { const u = (i / (W - 1)) * 2 - 1; return out.set(u * this.wide * (1 + this.spread * 0.9), 0.2 - 0.035 * u * u, 0.128 - 0.07 * u * u).applyMatrix4(this.rig.bones.chest.matrixWorld); }
  reset() {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { this.pin(i, _p); const k = (j * W + i) * 3; this.p[k] = this.q[k] = _p.x; this.p[k + 1] = this.q[k + 1] = _p.y - j * this.len / (H - 1) * this.scale; this.p[k + 2] = this.q[k + 2] = _p.z; }
    this.ready = true;
  }
  update(dt, t) {
    const p = this.p, q = this.q, sc = this.scale, b = this.rig.bones, sp = this.spread;
    this.pin(0, _p);
    if (!this.ready || Math.abs(p[0] - _p.x) + Math.abs(p[2] - _p.z) + Math.abs(p[1] - _p.y) > 3) this.reset();
    this.acc = Math.min(this.acc + dt, 0.05);
    const rv = this.len / (H - 1) * sc, rh = this.wide * 2 / (W - 1) * sc * 1.06;
    _c.setFromMatrixPosition(b.chest.matrixWorld); _h.setFromMatrixPosition(b.hips.matrixWorld);
    const wind = U.uWind.value;
    // a glider's cloak lies over the back. Spread, nothing of it over the trunk may come before the plane of the back:
    // the body pushes cloth out of itself by the nearest way, and for a hem stretched from hand to hand under a lying
    // body that way was the front, so the cloak hung under the chest (his note of 9 Dec, Session 3176)
    const e = b.chest.matrixWorld.elements; _n.set(e[8], e[9], e[10]).normalize(); _x.set(e[0], e[1], e[2]).normalize(); _y.set(e[4], e[5], e[6]).normalize();
    /* a blade slung across the back lies on the cloak and holds it down: the cloth for a hand's breadth either side of
       the blade's line is kept under the blade, and eases free beyond that. (His note of 10 Dec on the two-hander: laid
       flat, the blade was half sunk in a cloak that the body holds a hand's breadth off the back) */
    const un = this.under, ux = un ? un.dir[0] : 0, uy = un ? un.dir[1] : 0, ul = Math.hypot(ux, uy) || 1;
    while (this.acc >= 1 / 90) {
      const h = 1 / 90; this.acc -= h; const gust = (0.5 + 0.5 * Math.sin(t * 2.3 + p[0] * 0.7)) * wind.z;
      for (let k = W; k < this.n; k++) {
        const a = k * 3, vx = (p[a] - q[a]) * 0.975, vy = (p[a + 1] - q[a + 1]) * 0.975, vz = (p[a + 2] - q[a + 2]) * 0.975;
        q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
        const fl = Math.sin(t * 5 + k * 1.3) * 0.5;
        p[a] += vx + (wind.x * gust * 3.2 + fl * wind.y * gust) * h * h; p[a + 1] += vy - 13 * (1 - sp * 1.2) * h * h; p[a + 2] += vz + (wind.y * gust * 3.2 - fl * wind.x * gust) * h * h;
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < W; i++) { this.pin(i, _p); p[i * 3] = _p.x; p[i * 3 + 1] = _p.y; p[i * 3 + 2] = _p.z; }
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (j > 0) this.link(k - W, k, rv, j === 1);
          if (i > 0 && j > 0) this.link(k - 1, k, rh * (1 + j * (0.035 + sp * 0.42)), false);
        }
        if (sp > 0.02) for (let s = 0; s < 2; s++) {
          _w.setFromMatrixPosition((s ? b.handR : b.handL).matrixWorld); const a = ((H - 1) * W + (s ? W - 1 : 0)) * 3;
          p[a] += (_w.x - p[a]) * sp; p[a + 1] += (_w.y - p[a + 1]) * sp; p[a + 2] += (_w.z - p[a + 2]) * sp;
        }
        // off the body: the chest, the hips, the thighs
        for (let k = W; k < this.n; k++) {
          const a = k * 3; let w = 0, lim = 0;
          if (un) {
            /* how nearly under the blade this point is (1 on its line, 0 a hand's breadth and more to the side), and
               how far out from the chest it may then be: under the blade no farther than the blade's inner face,
               easing to free at the side. The body's own push is drawn in by as much, or the two would fight and the
               cloth be squeezed out sideways from between them */
            const dx = p[a] - _c.x, dy = p[a + 1] - _c.y, dz = p[a + 2] - _c.z, lx = (dx * _x.x + dy * _x.y + dz * _x.z) / sc - un.at[0], ly = (dx * _y.x + dy * _y.y + dz * _y.z) / sc - un.at[1];
            const along = (lx * ux + ly * uy) / ul, side = Math.abs(lx * uy - ly * ux) / ul;
            if (along > -0.15 && along < 1.6) { w = 1 - Math.min(1, Math.max(0, (side - 0.09) / 0.09)); lim = un.at[2] + along * un.dir[2] / ul - 0.03 + (1 - w) * 0.08; }
          }
          const cut = 0.085 * w * sc;
          this.push(a, _c.x, _c.y + 0.08 * sc, _c.z, 0.2 * sc - cut); this.push(a, _h.x, _h.y + 0.02 * sc, _h.z, 0.215 * sc - cut); this.push(a, _h.x, _h.y - 0.3 * sc, _h.z, 0.2 * sc - cut);
          if (sp > 0.02) {
            const dx = p[a] - _c.x, dy = p[a + 1] - _c.y, dz = p[a + 2] - _c.z, u = Math.min(1, Math.max(0, (Math.abs(dx * _x.x + dy * _x.y + dz * _x.z) / sc - 0.2) / 0.14));
            const need = (0.12 * sc - (dx * _n.x + dy * _n.y + dz * _n.z)) * sp * (1 - u * u * (3 - 2 * u));
            if (need > 0) { p[a] += _n.x * need; p[a + 1] += _n.y * need; p[a + 2] += _n.z * need; }
          }
          if (w > 0) {
            /* and no nearer the chest than the back itself, which the smaller push no longer answers for */
            const d = (p[a] - _c.x) * _n.x + (p[a + 1] - _c.y) * _n.y + (p[a + 2] - _c.z) * _n.z, over = d - lim * sc, short = ((lim - (1 - w) * 0.08 - 0.014) * sc - d) * w, m = over > 0 ? -over : short > 0 ? short : 0;
            if (m) { p[a] += _n.x * m; p[a + 1] += _n.y * m; p[a + 2] += _n.z * m; }
          }
          const gy = this.floor; if (gy !== undefined && p[a + 1] < gy + 0.03) p[a + 1] = gy + 0.03;
        }
      }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  link(a, b, rest, firm) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-5, k = (d - rest) / d;
    if (a < W || firm) { p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; }
    else { const h = k * 0.5; p[i] += dx * h; p[i + 1] += dy * h; p[i + 2] += dz * h; p[j] -= dx * h; p[j + 1] -= dy * h; p[j + 2] -= dz * h; }
  }
  push(a, x, y, z, r) { const p = this.p, dx = p[a] - x, dy = p[a + 1] - y, dz = p[a + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-5, k = r / d; p[a] = x + dx * k; p[a + 1] = y + dy * k; p[a + 2] = z + dz * k; } }
}

/* A shroud (backlog 1.11; his note of 11 Dec on the gate's foe: "it needs flowing cloth material ... It should also float
   a few feet off of the ground"). Sheets of the cloak's kind of cloth, each hung from points on the body's bones, all in
   one mesh: a ring all round the waist where legs would be, a long fall from the shoulders behind, and a streamer under
   each forearm. Below a sheet's `tear` row the strips part (no links across them) and each ends at its own length, so
   the hem is rags. It weighs a third of a cloak and is never still: a slow swell runs up through it, as through
   something hung in water. o.color is the cloth at the top, o.hem what it fades to at the ends. */
export class Shroud {
  constructor(rig, o = {}) {
    this.rig = rig; this.scale = rig.root.scale.x; this.sheets = []; this.ready = false; this.acc = 0; this.floor = undefined;
    const rest = rig.rest, ring = (n, y, rx, rz) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { b: 'hips', at: [Math.sin(a) * rx, y, -Math.cos(a) * rz] }; });
    const SHEETS = [
      { pins: ring(16, 1.0, 0.2, 0.16), loop: true, H: 10, len: 0.95, tear: 5 },
      { pins: [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].map((x) => ({ b: 'chest', at: [x, 1.47 - 0.6 * x * x, 0.13 - 0.4 * x * x] })), H: 14, len: 1.75, tear: 6, wide: 0.06 },
      ...['R', 'L'].map((sd) => ({ pins: [0.06, -0.04, -0.14, -0.24].map((dy) => ({ b: 'fore' + sd, at: [(sd === 'R' ? 1 : -1) * 0.2, rest['fore' + sd].y + dy, 0.04] })), H: 8, len: 0.85, tear: 2 })),
    ];
    const top = new THREE.Color(o.color || 0xb8b6ae), hem = new THREE.Color(o.hem || 0x3a3a3c), _c2 = new THREE.Color();
    let n = 0; const idx = [], cols = [];
    for (const d of SHEETS) {
      const W = d.pins.length, sh = { ...d, W, o: n, pins: d.pins.map((p) => ({ b: rig.bones[p.b], at: new V3(p.at[0] - rest[p.b].x, p.at[1] - rest[p.b].y, p.at[2] - rest[p.b].z) })) };
      /* each strip's own length below the tear, by its column, from a fixed list: a seeded look, the same every time */
      sh.ends = Array.from({ length: W }, (_, i) => d.H - 1 - ((i * 5 + 3) % 4));
      for (let j = 0; j < d.H; j++) for (let i = 0; i < W; i++) { _c2.copy(top).lerp(hem, Math.pow(j / (d.H - 1), 1.4)); const shd = 0.85 + 0.15 * ((i * 7) % 3) / 2; cols.push(_c2.r * shd, _c2.g * shd, _c2.b * shd); }
      const cw = d.loop ? W : W - 1;
      for (let j = 0; j < d.H - 1; j++) for (let i = 0; i < cw; i++) {
        const i2 = (i + 1) % W;
        /* below the tear a quad is drawn only within a strip (two columns wide) and only above the strip's end */
        if (j >= d.tear && (i % 2 === 1 || j >= Math.min(sh.ends[i], sh.ends[i2]))) continue;
        const k = n + j * W + i, k2 = n + j * W + i2; idx.push(k, k + W, k2, k2, k + W, k2 + W);
      }
      this.sheets.push(sh); n += W * d.H;
    }
    this.n = n; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.mesh = new THREE.Mesh(g, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'cape' }));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  }
  pin(s, i, out) { const p = s.pins[i]; return out.copy(p.at).applyMatrix4(p.b.matrixWorld); }
  reset() {
    for (const s of this.sheets) for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) {
      this.pin(s, i, _p); const k = (s.o + j * s.W + i) * 3; this.p[k] = this.q[k] = _p.x; this.p[k + 1] = this.q[k + 1] = _p.y - j * s.len / (s.H - 1) * this.scale; this.p[k + 2] = this.q[k + 2] = _p.z;
    }
    this.ready = true;
  }
  update(dt, t) {
    const p = this.p, q = this.q, sc = this.scale, b = this.rig.bones, s0 = this.sheets[0];
    this.pin(s0, 0, _p);
    if (!this.ready || Math.abs(p[0] - _p.x) + Math.abs(p[2] - _p.z) + Math.abs(p[1] - _p.y) > 3) this.reset();
    this.acc = Math.min(this.acc + dt, 0.05);
    _c.setFromMatrixPosition(b.chest.matrixWorld); _h.setFromMatrixPosition(b.hips.matrixWorld);
    const e = b.hips.matrixWorld.elements; _n.set(e[8], e[9], e[10]).normalize(); _x.set(e[0], e[1], e[2]).normalize();
    while (this.acc >= 1 / 90) {
      const h = 1 / 90; this.acc -= h;
      for (const s of this.sheets) for (let j = 1; j < s.H; j++) for (let i = 0; i < s.W; i++) {
        const k = s.o + j * s.W + i, a = k * 3, f = j / (s.H - 1);
        const vx = (p[a] - q[a]) * 0.985, vy = (p[a + 1] - q[a + 1]) * 0.985, vz = (p[a + 2] - q[a + 2]) * 0.985;
        q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
        /* the swell: a slow wave up the cloth, out from the body and round it, strongest at the ends */
        const ph = t * 1.7 - j * 0.55 + i * 1.1 + s.o * 0.3, sw = Math.sin(ph) * 2.4 * f, tw = Math.cos(ph * 0.8 + 1.3) * 1.6 * f;
        /* and it streams behind, as if the thing were always drifting forward through water (the body's back is +z) */
        p[a] += vx + (_n.x * (sw + 2.2 * f) + _x.x * tw) * h * h; p[a + 1] += vy + (-4.2 + Math.sin(ph * 0.6) * 1.2 * f) * h * h; p[a + 2] += vz + (_n.z * (sw + 2.2 * f) + _x.z * tw) * h * h;
      }
      for (let it = 0; it < 3; it++) {
        for (const s of this.sheets) {
          const rv = s.len / (s.H - 1) * sc;
          for (let i = 0; i < s.W; i++) { this.pin(s, i, _p); const a = (s.o + i) * 3; p[a] = _p.x; p[a + 1] = _p.y; p[a + 2] = _p.z; }
          for (let j = 1; j < s.H; j++) for (let i = 0; i < s.W; i++) {
            const k = s.o + j * s.W + i; this.link(k - s.W, k, rv, j === 1);
            /* across: the width it hangs at, a little wider as it falls; below the tear only within a strip */
            const i2 = i + 1 < s.W ? i + 1 : s.loop ? 0 : -1;
            if (i2 >= 0 && (j < s.tear || i % 2 === 0)) { this.pin(s, i, _p); this.pin(s, i2, _w); this.link(k, s.o + j * s.W + i2, _p.distanceTo(_w) * (1 + j * (s.wide || 0.03)), false); }
          }
        }
        // off the body: the chest and the hips (there are no legs)
        for (let k = 0; k < this.n; k++) { const a = k * 3; this.push(a, _c.x, _c.y + 0.05 * sc, _c.z, 0.2 * sc); this.push(a, _h.x, _h.y, _h.z, 0.21 * sc); const gy = this.floor; if (gy !== undefined && p[a + 1] < gy + 0.03) p[a + 1] = gy + 0.03; }
      }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
}
Shroud.prototype.link = Cape.prototype.link; Shroud.prototype.push = Cape.prototype.push;
