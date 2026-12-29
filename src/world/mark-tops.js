/* The Mark's tops, stood on as they are drawn (Session 4076; Michael, 29 Dec 2026: "The crenellations / rim on the top has weird collision. I tried to climb on top of it before jumping off and gliding,
   and i phased straight through"). A piece lays the floors one is meant to walk on, and a rim, a coping, a ledge or a roof beside them was solid from the side and held nobody from above. So once all of it is
   built and its paving is laid, every face that looks up and stands well over the land is asked whether anything holds a body on it, and one that nothing holds is made a floor of its own shape, at its own
   height. What a piece has laid itself is found held, and left as it is: a new piece need do nothing.
   They are kept by the square, `TILE` metres to a side: some hundred thousand faces are a few thousand floors so, each answering with the highest face that is not over the feet that ask. They are `high` floors (world/collide.js): they hold feet that are on them, and nothing under them is changed by them. Not for what moves, hangs or is a far copy (`NOT`): by the mesh's name */
import * as Land from './land.js';

const V3 = THREE.Vector3, OVER = 1.2, UP = 0.35, LEAST = 0.03, HELD = 0.3, LIP = 0.02, TILE = 4;
export const NOT = /snow$|slide|cracks|water|sea|foam|smoke|glow|flame|fire|spark|lamp|dressing|trim|masts|wake|folk|oar|flag|banner|cloth|rag|sail|hull|roll|ship|boat|rope|chain|wheel|hoist|reel|lift|cage|tub|drum|crank|load|leaf|hang|balls|point|grass|flora|\btree|pine|far$|life|paving/i;

export function* topSteps(g, zone) {
  const all = [], q = new Float64Array(9), a = new V3(), b = new V3(), n = new V3(), H = Land.heightAt; let todo = 0, laid = 0, area = 0; const by = {};
  g.updateMatrixWorld(true);
  g.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !NOT.test(m.name) && m.geometry.attributes.position?.array && !Array.isArray(m.material) && !m.material.transparent) all.push(m); });
  const T = [], clock = [performance.now()];
  for (const m of all) {
    const A = m.geometry.attributes.position.array, w = m.geometry.attributes.position.itemSize, I = m.geometry.index && m.geometry.index.array, N = I ? I.length : A.length / w, e = m.matrixWorld.elements;
    for (let i = 0; i < N; i += 3) {
      if (++todo > 4000) { todo = 0; yield; }
      for (let k = 0; k < 3; k++) { const j = w * (I ? I[i + k] : i + k), x = A[j], y = A[j + 1], z = A[j + 2]; q[3 * k] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[3 * k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[3 * k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      a.set(q[3] - q[0], q[4] - q[1], q[5] - q[2]); b.set(q[6] - q[0], q[7] - q[1], q[8] - q[2]); n.crossVectors(a, b); const l = n.length(); if (l < LEAST * 2 || Math.abs(n.y) < UP * l) continue; if (n.y < 0) { n.negate(); for (let k = 0; k < 3; k++) { const s = q[3 + k]; q[3 + k] = q[6 + k]; q[6 + k] = s; } }   /* (every material is drawn from both sides, and some tops are laid face down) */
      if (Math.max(q[1], q[4], q[7]) < OVER) continue;
      /* asked at places spread over it, more of them the larger it is (a wide one is held in one part and not in another), a little in from its edges */
      const far = Math.max(a.length(), b.length()), K = far < 0.9 ? 0 : Math.min(90, Math.ceil(far / 2)), e0 = K ? Math.min(0.12, 0.3 / far) : 1 / 3, e1 = 1 - 3 * e0; let bare = false;
      for (let u = 0; u <= K && !bare; u++) for (let v = 0; v <= K - u && !bare; v++) {
        const s1 = e0 + e1 * u / (K || 1), s2 = e0 + e1 * v / (K || 1), s0 = 1 - s1 - s2, x = s0 * q[0] + s1 * q[3] + s2 * q[6], y = s0 * q[1] + s1 * q[4] + s2 * q[7], z = s0 * q[2] + s1 * q[5] + s2 * q[8]; if (y < OVER) continue; todo += 2; bare = zone.groundAt(x, z, y + 0.05) < y - HELD && y > H(x, z) + OVER && !zone.blocked(x, y + 0.5, z, 0);
      }
      if (!bare) continue;
      T.push([m.name, Float64Array.from(q), n.x / n.y, n.z / n.y, l / 2]);
    }
  }
  clock.push(performance.now()); yield;
  /* laid when all have been asked, or one would answer for the next that lies along it. Eleven numbers a face: its plane, its three sides as lines, and where it begins */
  const P = new Float64Array(T.length * 12), bins = new Map();
  for (let i = 0; i < T.length; i++) {
    const [name, t, sx, sz, ar] = T[i], o = i * 12; P[o] = -sx; P[o + 1] = -sz; P[o + 2] = t[1] + sx * t[0] + sz * t[2];
    for (let k = 0; k < 3; k++) { const c = k * 3, j = (c + 3) % 9, dx = t[j] - t[c], dz = t[j + 2] - t[c + 2], d = Math.hypot(dx, dz) || 1e-6; P[o + 3 + c] = dz / d; P[o + 4 + c] = -dx / d; P[o + 5 + c] = (dx * t[c + 2] - dz * t[c]) / d; }
    const c0 = Math.floor((Math.min(t[0], t[3], t[6]) - LIP) / TILE), c1 = Math.floor((Math.max(t[0], t[3], t[6]) + LIP) / TILE), d0 = Math.floor((Math.min(t[2], t[5], t[8]) - LIP) / TILE), d1 = Math.floor((Math.max(t[2], t[5], t[8]) + LIP) / TILE);
    for (let d = d0; d <= d1; d++) for (let c = c0; c <= c1; c++) { const k = (d + 512) * 1024 + c + 512, b = bins.get(k); if (b) b.push(o); else bins.set(k, [o]); }
    area += ar; const s = by[name] || (by[name] = [0, 0]); s[0]++; s[1] += ar;
  }
  clock.push(performance.now()); yield;
  for (const [k, b] of bins) {
    square(zone, P, ((k % 1024) - 512 + 0.5) * TILE, (Math.floor(k / 1024) - 512 + 0.5) * TILE, Int32Array.from(b)); laid++; if (++todo > 1500) { todo = 0; yield; }
  }
  clock.push(performance.now()); return (topSteps.last = { clock, laid, faces: T.length, area, by });   /* for a check */
}
/* one square of them */
function square(zone, P, X, Z, L) {
  let top = 0; const f = zone.floor(X, Z, TILE / 2, TILE / 2, 0, () => top, true);
  f.in = (lx, lz, feet = 1e9) => {   /* the height is kept for the `y` that is asked for next. With none at the feet or under them, the lowest over them: what refuses them is known by it (collide.js) */
    const x = X + lx, z = Z + lz; let low = -1e9, high = 1e9;
    for (let i = 0; i < L.length; i++) { const o = L[i], y = P[o] * x + P[o + 1] * z + P[o + 2]; if (y <= feet + 0.1 ? y > low : y < high) if (P[o + 3] * x + P[o + 4] * z + P[o + 5] >= -LIP && P[o + 6] * x + P[o + 7] * z + P[o + 8] >= -LIP && P[o + 9] * x + P[o + 10] * z + P[o + 11] >= -LIP) { if (y <= feet + 0.1) low = y; else high = y; } }
    top = low > -1e8 ? low : high; return top < 1e8;
  };
}
