/* global THREE */
/* Three things three.js works out for a mesh by lifting each corner into a vector and putting it back: its box, its ball and its
   normals. A region is a million corners and more, and that was a quarter of a second of its making. The same sums on the bare
   numbers, in the same order, so the same answers to the bit (Session 3771). Anything but a plain run of 32-bit places
   (morphs, places shared in one buffer, nothing at all, a place that is not a number) is left to three's own */
const G = THREE.BufferGeometry.prototype, own = { box: G.computeBoundingBox, ball: G.computeBoundingSphere, normals: G.computeVertexNormals };
const plain = (a) => !!a && a.isBufferAttribute === true && !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === 3 && a.array instanceof Float32Array && a.count > 0;
const B = new Float64Array(6);
function box(A, end) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, sum = 0;
  for (let i = 0; i < end; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; sum += x + y + z; }
  B[0] = x0; B[1] = y0; B[2] = z0; B[3] = x1; B[4] = y1; B[5] = z1; return Number.isFinite(sum);
}
G.computeBoundingBox = function () {
  const a = this.attributes.position; if (!plain(a) || this.morphAttributes.position || !box(a.array, a.count * 3)) return own.box.call(this);
  if (this.boundingBox === null) this.boundingBox = new THREE.Box3(); this.boundingBox.min.set(B[0], B[1], B[2]); this.boundingBox.max.set(B[3], B[4], B[5]);
};
G.computeBoundingSphere = function () {
  const a = this.attributes.position; if (!plain(a) || this.morphAttributes.position || !box(a.array, a.count * 3)) return own.ball.call(this);
  const A = a.array, end = a.count * 3, cx = (B[0] + B[3]) * 0.5, cy = (B[1] + B[4]) * 0.5, cz = (B[2] + B[5]) * 0.5; let far = 0;
  for (let i = 0; i < end; i += 3) { const x = cx - A[i], y = cy - A[i + 1], z = cz - A[i + 2], d = x * x + y * y + z * z; if (d > far) far = d; }
  if (this.boundingSphere === null) this.boundingSphere = new THREE.Sphere(); this.boundingSphere.center.set(cx, cy, cz); this.boundingSphere.radius = Math.sqrt(far);
};
G.computeVertexNormals = function () {
  const a = this.attributes.position; if (!plain(a)) return own.normals.call(this);
  let n = this.attributes.normal; if (n && (!plain(n) || n.count < a.count)) return own.normals.call(this);
  if (!n) this.setAttribute('normal', n = new THREE.BufferAttribute(new Float32Array(a.count * 3), 3)); else n.array.fill(0, 0, n.count * 3);
  const P = a.array, N = n.array, I = this.index && this.index.array, m = I ? this.index.count : a.count;
  for (let k = 0; k < m; k += 3) {
    const i = 3 * (I ? I[k] : k), j = 3 * (I ? I[k + 1] : k + 1), l = 3 * (I ? I[k + 2] : k + 2), bx = P[j], by = P[j + 1], bz = P[j + 2];
    const cx = P[l] - bx, cy = P[l + 1] - by, cz = P[l + 2] - bz, ax = P[i] - bx, ay = P[i + 1] - by, az = P[i + 2] - bz, x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    if (!I) { N[i] = N[j] = N[l] = x; N[i + 1] = N[j + 1] = N[l + 1] = y; N[i + 2] = N[j + 2] = N[l + 2] = z; continue; }
    /* (a sliver that names one corner twice adds to it once: all three are read before any is written) */
    const ix = N[i] + x, iy = N[i + 1] + y, iz = N[i + 2] + z, jx = N[j] + x, jy = N[j + 1] + y, jz = N[j + 2] + z, lx = N[l] + x, ly = N[l + 1] + y, lz = N[l + 2] + z;
    N[i] = ix; N[i + 1] = iy; N[i + 2] = iz; N[j] = jx; N[j + 1] = jy; N[j + 2] = jz; N[l] = lx; N[l + 1] = ly; N[l + 2] = lz;
  }
  for (let i = 0; i < n.count * 3; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * s; N[i + 1] = y * s; N[i + 2] = z * s; }
  n.needsUpdate = true;
};
