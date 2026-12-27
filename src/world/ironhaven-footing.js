/* Ironhaven's paving as ground (Session 3668). The city's pieces lay their paving a hand over the land, so that the two do
   not fight for the same place on the screen, and a body stood on the land: feet sank 4 to 12 cm into every square, yard
   and lane that had no floor of its own. This reads the paving as it is drawn, once, after all of it is built, and hands
   the zone one wide floor that answers with the drawn top under a foot.
   It answers only for what lies on the land, from a hair under it to `UP` over it: a step, a kerb, a baulk of timber, a setted street. What
   stands higher (a stair, a quay, a landing) has floors of its own, laid by the piece that draws it. */
import * as Land from './land.js';
import { drain } from '../core/util.js';

const UP = 0.46, DOWN = 0.03, C = 2;   /* the squares it is looked up by: m */
const PAVED = /^ironhaven:(kingsway|lowtown:(paving|inn|hall)|hammers:yard|garrison:paving|close:paving|barracks|garrison|chapel|guild|causeway|wall|greens|keep|stair|beacon)$/;

/* (`paved`: which meshes are paving, by name. The Gilded Coast hands its own: world/coast-parts.js) */
export const layFooting = (g, zone, paved) => drain(footingSteps(g, zone, paved));
export function* footingSteps(g, zone, paved = PAVED) {
  const T = [], bins = new Map(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  const all = []; g.traverse((m) => { if (m.isMesh && paved.test(m.name)) all.push(m); });
  for (const m of all) {
    m.updateWorldMatrix(true, false);
    const A = m.geometry.attributes.position.array, I = m.geometry.index && m.geometry.index.array, n = I ? I.length : A.length / 3, e = m.matrixWorld.elements, q = new Float64Array(9);
    for (let i = 0; i < n; i += 3) {
      if (!(i % 24000)) yield;
      for (let k = 0; k < 3; k++) { const j = 3 * (I ? I[i + k] : i + k), x = A[j], y = A[j + 1], z = A[j + 2]; q[3 * k] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[3 * k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[3 * k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], wx = q[6] - q[0], wy = q[7] - q[1], wz = q[8] - q[2], ny = uz * wx - ux * wz;
      if (ny < 1e-6 || ny < 0.7 * Math.hypot(ny, uy * wz - uz * wy, ux * wy - uy * wx)) continue;   /* what looks up, and is not a slope to slide off */
      const cx = (q[0] + q[3] + q[6]) / 3, cz = (q[2] + q[5] + q[8]) / 3, cy = (q[1] + q[4] + q[7]) / 3 - Land.heightAt(cx, cz);
      if (cy > UP + 0.3 || cy < -DOWN - 0.3) continue;
      /* its height as a plane, and its three sides as lines */
      const a = -(uy * wz - uz * wy) / ny, c = -(ux * wy - uy * wx) / ny, t = T.length / 9 | 0; T.push(q[0], q[2], q[3], q[5], q[6], q[8], a, c, q[1] - a * q[0] - c * q[2]);
      const mx = Math.min(q[0], q[3], q[6]), Mx = Math.max(q[0], q[3], q[6]), mz = Math.min(q[2], q[5], q[8]), Mz = Math.max(q[2], q[5], q[8]); x0 = Math.min(x0, mx); x1 = Math.max(x1, Mx); z0 = Math.min(z0, mz); z1 = Math.max(z1, Mz);
      for (let j = Math.floor(mz / C); j <= Math.floor(Mz / C); j++) for (let i2 = Math.floor(mx / C); i2 <= Math.floor(Mx / C); i2++) { const k = (j + 512) * 1024 + i2 + 512, b = bins.get(k); if (b) b.push(t); else bins.set(k, [t]); }
    }
  }
  if (!T.length) return null;
  const P = new Float64Array(T), X = (x0 + x1) / 2, Z = (z0 + z1) / 2, E = 0.004; let top = 0;
  const f = zone.floor(X, Z, (x1 - x0) / 2, (z1 - z0) / 2, 0, () => top);
  f.in = (lx, lz) => {   /* the drawn top here, kept for the `y` that is asked for next */
    const x = X + lx, z = Z + lz, b = bins.get((Math.floor(z / C) + 512) * 1024 + Math.floor(x / C) + 512); if (!b) return false;
    const h = Land.heightAt(x, z); top = -1e9;
    for (let i = 0; i < b.length; i++) {
      const o = b[i] * 9, y = P[o + 6] * x + P[o + 7] * z + P[o + 8]; if (y <= top || y > h + UP || y < h - DOWN) continue;
      const ax = P[o], az = P[o + 1], bx = P[o + 2], bz = P[o + 3], cx = P[o + 4], cz = P[o + 5];
      if ((bz - az) * (x - ax) - (bx - ax) * (z - az) < -E || (cz - bz) * (x - bx) - (cx - bx) * (z - bz) < -E || (az - cz) * (x - cx) - (ax - cx) * (z - cz) < -E) continue;
      top = y;
    }
    return top > -1e8;
  };
  return f;
}
