/* The floors of Ironhaven's rooms, set to what is drawn (Session 3668). A stair in a room is a slope to walk with a tread
   drawn for each step, and nearly every one of them ran along the backs of its treads: a foot sank as much as a whole step
   into each. Here and there a level floor lay a hand off its boards. This is asked once, as a room is raised: how far
   what is drawn lies from each floor, over all of it. A slope is then carried through the middle of its treads, and a
   level floor is brought to its boards. What differs by less than 3 cm, or is not one thing all over, is left as it was. */
const LEAST = 0.03, MOST = 0.13, STEP = 0.18, LOOK = 0.3;

export function setTreads(group, zone) {
  const T = [], bins = new Map(), key = (i, j) => (j + 512) * 1024 + i + 512;
  group.updateMatrixWorld(true);
  group.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.material.transparent) return;
    const A = m.geometry.attributes.position.array, I = m.geometry.index && m.geometry.index.array, n = I ? I.length : A.length / 3, e = m.matrixWorld.elements, q = new Float64Array(9);
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) { const j = 3 * (I ? I[i + k] : i + k), x = A[j], y = A[j + 1], z = A[j + 2]; q[3 * k] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[3 * k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[3 * k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], wx = q[6] - q[0], wy = q[7] - q[1], wz = q[8] - q[2], ny = uz * wx - ux * wz;
      if (ny < 0.004 || ny < 0.7 * Math.hypot(ny, uy * wz - uz * wy, ux * wy - uy * wx)) continue;   /* what looks up, and is no crumb: a tread, a board, a flag */
      const a = -(uy * wz - uz * wy) / ny, c = -(ux * wy - uy * wx) / ny, t = T.length / 9 | 0; T.push(q[0], q[2], q[3], q[5], q[6], q[8], a, c, q[1] - a * q[0] - c * q[2]);
      for (let j = Math.floor(Math.min(q[2], q[5], q[8])); j <= Math.floor(Math.max(q[2], q[5], q[8])); j++) for (let k = Math.floor(Math.min(q[0], q[3], q[6])); k <= Math.floor(Math.max(q[0], q[3], q[6])); k++) { const b = bins.get(key(k, j)); if (b) b.push(t); else bins.set(key(k, j), [t]); }
    }
  });
  const E = 1e-3, drawn = (x, z, y) => {
    let top = -1e9; for (const t of bins.get(key(Math.floor(x), Math.floor(z))) || []) {
      const o = t * 9, h = T[o + 6] * x + T[o + 7] * z + T[o + 8]; if (h <= top || h > y + LOOK || h < y - LOOK) continue;
      const ax = T[o], az = T[o + 1], bx = T[o + 2], bz = T[o + 3], cx = T[o + 4], cz = T[o + 5];
      if ((bz - az) * (x - ax) - (bx - ax) * (z - az) >= -E && (cz - bz) * (x - bx) - (cx - bx) * (z - bz) >= -E && (az - cz) * (x - cx) - (ax - cx) * (z - cz) >= -E) top = h;
    }
    return top - y;
  };
  const done = [];
  for (const f of [...zone.floors]) {
    const y = f.y, slope = typeof y === 'function'; if (!slope && f.hx * f.hz < 0.5) continue;   /* (the top of a stool, a chest) */
    const nx = Math.min(48, 3 + Math.ceil(f.hx * 10)), nz = Math.min(48, 3 + Math.ceil(f.hz * 10)), D = []; let cap = -1e9;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lx = f.hx * 0.998 * (2 * i / (nx - 1) - 1), lz = f.hz * 0.998 * (2 * j / (nz - 1) - 1); if (f.in && !f.in(lx, lz)) continue;
      const h = slope ? y(lx, lz) : y, x = f.x + lx * f.c + lz * f.s, z = f.z - lx * f.s + lz * f.c; cap = Math.max(cap, h);
      if (Math.abs(zone.groundAt(x, z, h + 0.02) - h) > 0.004 || !zone.clearAt(x, z, h, 1, null, 0.25)) continue;   /* only where one can stand on it */
      const d = drawn(x, z, h); if (d > -1) D.push(d);
    }
    if (D.length < 12) continue; D.sort((a, b) => a - b); const mid = D[D.length >> 1]; let d = mid;
    if (slope) { const cut = D.slice(D.length * 0.05 | 0, Math.ceil(D.length * 0.95)); d = cut.reduce((a, b) => a + b, 0) / cut.length; } else if (D.filter((v) => Math.abs(v - mid) < 0.015).length < D.length * 0.65) continue;
    if (Math.abs(d) < LEAST || Math.abs(d) > (slope ? STEP : MOST)) continue;
    done.push([f, slope ? (lx, lz) => Math.min(cap, y(lx, lz) + d) : y + d, d]);
  }
  for (const [f, y] of done) f.y = y;   /* all at once: each was asked against the floors as they were laid */
  return done;
}
