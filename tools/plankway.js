/* global THREE */
// Does anything that is drawn stand in the way of one who walks a plank (Session 3937; Michael, 28 Dec 2026: "The plank overlaps with the rope that goes to the crows nest")?
// Worked out from the triangles as they are drawn, and not by eye. In the page: `const { across } = await import('/tools/plankway.js'); across(a, b)` with the plank's two ends in the
// world answers with a line for each mesh that has a triangle in the box a body fills on its way from one end to the other: `wide` metres to either side, from the shin to over the
// head, and `past` metres on inside the rail at each end. An empty list is a clear way. `skip` is a name, or part of one, that is not asked (the plank itself). The `jumps` suite asks it
// of both traders on either side and either way about, and of the quays.
const V3 = THREE.Vector3;
/* does a triangle meet the box about the middle with halves h: the thirteen axes that could part them */
const cut = (T, h) => {
  const e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], E = [0, 1, 2].map((i) => T[(i + 1) % 3].map((v, k) => v - T[i][k])), X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (const n of [...e, X(E[0], E[1]), ...E.flatMap((q) => e.map((k) => X(q, k)))]) { if (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) < 1e-9) continue; const d = T.map((p) => p[0] * n[0] + p[1] * n[1] + p[2] * n[2]), r = Math.abs(n[0]) * h[0] + Math.abs(n[1]) * h[1] + Math.abs(n[2]) * h[2]; if (Math.min(...d) > r || Math.max(...d) < -r) return false; }
  return true;
};
export function across(a, b, { wide = 0.36, low = 0.4, high = 1.9, past = 0.8, skip = ['plank', 'gangway'], root = window.G.scene } = {}) {
  const f = new V3().subVectors(b, a), len = f.length(), z = f.clone().normalize(), x = new V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), mid = a.clone().add(b).multiplyScalar(0.5).addScaledVector(y, (low + high) / 2), h = [wide, (high - low) / 2, len / 2 + past], to = new THREE.Matrix4().makeBasis(x, y, z).setPosition(mid).invert(), far = Math.hypot(...h), out = [], M = new THREE.Matrix4(), s = new THREE.Sphere(), v = new V3();
  root.updateMatrixWorld(true);
  const ask = (o) => {
    if (!o.visible) return; for (const c of o.children) ask(c); const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !g.attributes.position || skip.some((k) => o.name.includes(k))) return;
    M.multiplyMatrices(to, o.matrixWorld); if (!g.boundingSphere) g.computeBoundingSphere(); s.copy(g.boundingSphere).applyMatrix4(M); if (s.center.length() > s.radius + far) return;
    const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, L = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(M).toArray(L, i * 3); let k = 0, at = null;
    for (let i = 0; i < n; i += 3) { const T = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j) * 3); let no = false; for (let c = 0; c < 3 && !no; c++) { const p = L[T[0] + c], q = L[T[1] + c], r = L[T[2] + c]; no = Math.min(p, q, r) > h[c] || Math.max(p, q, r) < -h[c]; } if (no) continue; const R = T.map((q) => [L[q], L[q + 1], L[q + 2]]); if (cut(R, h)) { k++; at = at || R[0].map((q) => +q.toFixed(2)); } }
    if (k) out.push(`${o.name || (o.parent && o.parent.name) || 'mesh'}: ${k} at ${at}`);
  };
  ask(root); return out;
}
