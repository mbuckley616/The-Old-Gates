/* global THREE */
/* What grows round the eye, cut into tiles (Session 3753). Grass and standing corn are blades in a square of `S` metres that wraps
   round the eye (render/grass.js), and were one lump each: drawn whole in a paved street, and whole behind one's back, the
   grass alone a million triangles in every view of the game. The blades are the same and stand where they stood; they are
   sorted by where in the square they fall, and a tile whose ground bears nothing, or that the eye does not look at, is left out.

     const T = new Tiles({ name, geo, cells, S, mat, reach, n: 4, pad: 1.5, tall: 1.5, growth, near })
     geo     the blade: position, normal, index        cells   four numbers a blade, its place in the square first (`aCell`)
     reach   how far from the eye one still stands      pad     how far a blade may stand from its cell's place
     tall    its height                                 near    the same in three dimensions, if the shader asks that
     growth  new Growth((x, z, w) => does anything grow in the square of w metres from there?, () => a key that changes with the ground)
     T.group                 goes in the scene          T.update(x, y, z)     each frame, with the place the shader is given as `uGCam`
     T.geometry.instanceCount    how many blades there are in all, to be read or set (the quality)

   Every tile reads one buffer, from a place of its own in it. What is left out for where one looks is asked afresh for each
   camera that draws (the group is an LOD to three, which hands it the camera), so another is as well served as the eye */
import { heightAt } from '../world/land.js';

const VIEW = new THREE.Frustum(), M4 = new THREE.Matrix4(), BOX = new THREE.Box3();
const B = 8, mod = (a, s) => ((a % s) + s) % s;
/* what grows, by squares of 8 m: asked once each, and forgotten when the ground is another's. A square: 0 not asked, 1 bare, 2 grows; and its land's lowest and highest */
export class Growth {
  constructor(ask, key) { this.ask = ask; this.key = key; this.was = undefined; this.k = new Uint8Array(512 * 512); this.lo = new Float32Array(this.k.length); this.hi = new Float32Array(this.k.length); }
  fresh() { const k = this.key(); if (k !== this.was) { this.was = k; this.k.fill(0); } }
  at(i, j) {   /* the square's place in the table, or -1 where nothing grows */
    const a = i + 256, b = j + 256; if (a < 0 || b < 0 || a > 511 || b > 511) return -1; const o = b * 512 + a;
    if (!this.k[o]) { const x = i * B, z = j * B; if (!this.ask(x, z, B)) this.k[o] = 1; else { let lo = 1e9, hi = -1e9; for (let v = 0; v <= B; v += 2) for (let u = 0; u <= B; u += 2) { const h = heightAt(x + u, z + v); if (h < lo) lo = h; if (h > hi) hi = h; } this.k[o] = 2; this.lo[o] = lo; this.hi[o] = hi; } }
    return this.k[o] === 2 ? o : -1;
  }
}

export class Tiles {
  constructor({ name, geo, cells, S, mat, reach, n = 4, pad = 1.5, tall = 1.5, growth, near = null }) {
    this.S = S; this.n = n; this.s = S / n; this.reach = reach; this.pad = pad; this.tall = tall; this.growth = growth; this.near = near;
    this.group = new THREE.Object3D(); /* (never a Group: three does not ask one whether it is an LOD) */ this.group.name = name; this.tiles = []; this.group.isLOD = this.group.autoUpdate = true; this.group.update = (cam) => this.look(cam);
    const count = cells.length / 4, of = new Uint8Array(count), N = new Uint32Array(n * n), at = (v) => Math.min(n - 1, Math.floor(v / this.s));
    for (let k = 0; k < count; k++) N[of[k] = at(cells[k * 4 + 1]) * n + at(cells[k * 4])]++;
    const from = new Uint32Array(n * n); for (let t = 1; t < n * n; t++) from[t] = from[t - 1] + N[t - 1]; const next = from.slice(), D = new Float32Array(cells.length);
    for (let k = 0; k < count; k++) { const o = next[of[k]]++ * 4; D[o] = cells[k * 4]; D[o + 1] = cells[k * 4 + 1]; D[o + 2] = cells[k * 4 + 2]; D[o + 3] = cells[k * 4 + 3]; }
    const data = new THREE.InstancedInterleavedBuffer(D, 4);
    for (let t = 0; t < n * n; t++) {
      const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
      g.setAttribute('aCell', new THREE.InterleavedBufferAttribute(data, 4, from[t] * 4)); g.instanceCount = N[t];
      const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.matrixAutoUpdate = m.frustumCulled = m.visible = false; this.group.add(m); this.tiles.push({ m, g, k: 0, at: [], N: N[t], a: (t % n) * this.s, b: Math.floor(t / n) * this.s });
    }
    const T = this; let now = count; this.geometry = { get instanceCount() { return now; }, set instanceCount(v) { now = v; const q = v / count; for (const t of T.tiles) t.g.instanceCount = Math.round(t.N * q); } };
  }
  /* A tile of the square lies in the world as one patch, or as two or four at the square's far edges. What is kept is a box
     round so much of each patch as lies within reach on ground that bears */
  update(x, y, z) {
    const { S, s, reach, pad, growth } = this, half = S / 2, X = [], Z = [], R = reach * reach; growth.fresh();
    for (const t of this.tiles) {
      const u = mod(t.a - x, S), v = mod(t.b - z, S), nx = u + s > S ? 2 : 1, nz = v + s > S ? 2 : 1;
      X[0] = u; X[1] = Math.min(S, u + s); X[2] = 0; X[3] = u + s - S; Z[0] = v; Z[1] = Math.min(S, v + s); Z[2] = 0; Z[3] = v + s - S;
      t.k = 0;
      for (let p = 0; p < nx; p++) for (let q = 0; q < nz; q++) {
        const ax = x + X[p * 2] - half - pad, bx = x + X[p * 2 + 1] - half + pad, az = z + Z[q * 2] - half - pad, bz = z + Z[q * 2 + 1] - half + pad; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let j = Math.floor(az / B); j * B < bz; j++) for (let i = Math.floor(ax / B); i * B < bx; i++) {
          const cx0 = Math.max(ax, i * B), cx1 = Math.min(bx, i * B + B), cz0 = Math.max(az, j * B), cz1 = Math.min(bz, j * B + B);
          const dx = Math.max(cx0 - x, x - cx1, 0), dz = Math.max(cz0 - z, z - cz1, 0); if (dx * dx + dz * dz > R) continue;
          const o = growth.at(i, j); if (o < 0) continue; const lo = growth.lo[o], hi = growth.hi[o] + this.tall;
          if (this.near) { const dy = Math.max(lo - y, y - hi, 0); if (dx * dx + dz * dz + dy * dy > this.near * this.near) continue; }
          if (cx0 < x0) x0 = cx0; if (cx1 > x1) x1 = cx1; if (cz0 < z0) z0 = cz0; if (cz1 > z1) z1 = cz1; if (lo < y0) y0 = lo; if (hi > y1) y1 = hi;
        }
        if (x1 > x0) { const b = t.at[t.k] || (t.at[t.k] = new Float32Array(6)); b[0] = x0; b[1] = y0 - 1; b[2] = z0; b[3] = x1; b[4] = y1; b[5] = z1; t.k++; }
      }
    }
  }
  look(cam) {
    VIEW.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const t of this.tiles) { let on = false; for (let k = 0; k < t.k && !on; k++) { const b = t.at[k]; BOX.min.set(b[0], b[1], b[2]); BOX.max.set(b[3], b[4], b[5]); on = VIEW.intersectsBox(BOX); } t.m.visible = on; }
  }
  still() { for (const t of this.tiles) t.k = 0; }
}
