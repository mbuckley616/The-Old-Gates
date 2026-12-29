/* What is drawn over the land is stood on as it is drawn (Session 4076, on the Mark; Session 4085, everywhere. Michael, 29 Dec 2026: "The crenellations / rim on the top has weird collision. I tried to
   climb on top of it before jumping off and gliding, and i phased straight through"). A place lays the floors one is meant to walk on, and a rim, a coping, a ledge or a roof beside them was solid from the
   side and held nobody from above. So once all of a region is built, every face that looks up and stands well over the land is asked whether anything holds a body on it, and one that nothing holds is made a
   floor of its own shape, at its own height. What a place has laid itself is found held, and left as it is: a new place need do nothing.
   They are kept by the square, `TILE` metres to a side: some hundred thousand faces are a few thousand floors so, each answering with the highest face that is not over the feet that ask. They are `high`
   floors (world/collide.js): they hold feet that are on them, and nothing under them is changed by them. Not for what moves, hangs, burns, is leaves or is a far copy: by the mesh's name, in `NOT` and in a
   region's own `not`. A mesh that is hidden holds nobody (a town burned, one mended), but one that is `:near` is hidden only by the distance, and holds.
   `not`: a pattern of names more. `skip(x, y, z, name)`: a face there is left alone (a place that is meant to be shut) */
import * as Land from './land.js';

const OVER = 1.2, UP = 0.35, LEAST = 0.03, HELD = 0.3, LIP = 0.02, TILE = 4;
export const NOT = /snow$|slide|cracks|water|sea|foam|smoke|glow|flame|fire|spark|lamp|dressing|trim|masts|wake|folk|oar|flag|banner|cloth|rag|sail|hull|roll|ship|boat|rope|chain|wheel|hoist|reel|lift|cage|tub|drum|crank|load|leaf|hang|balls|point|grass|flora|\btree|pine|far$|life|paving|:crowns?$|:hedges|:ivy|:vines|:cedars|:roses|:crops|:lavender|:plants|:greens?\b|:yew|:coals|:olive|:orange|:fig|:plane:|:cypress|thorn$|^nests|^lid$/i;

export function* topSteps(g, zone, { not = null, skip = null } = {}) {
  const all = [], q = new Float64Array(9), H = Land.heightAt; let asks = 0, todo = 0, laid = 0, area = 0; const by = {};
  g.updateMatrixWorld(true);
  g.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !NOT.test(m.name) && !(not && not.test(m.name)) && m.geometry.attributes.position?.array && !Array.isArray(m.material) && !m.material.transparent) all.push(m); });
  const T = [], clock = [performance.now()];
  for (const m of all) {
    const A = m.geometry.attributes.position.array, w = m.geometry.attributes.position.itemSize, I = m.geometry.index && m.geometry.index.array, N = I ? I.length : A.length / w, e = m.matrixWorld.elements;
    const e0x = e[0], e1x = e[1], e2x = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], tx = e[12], ty = e[13], tz = e[14];
    for (let i = 0; i < N; i += 3) {
      if (++todo > 6000) { todo = 0; yield; }
      const j0 = w * (I ? I[i] : i), j1 = w * (I ? I[i + 1] : i + 1), j2 = w * (I ? I[i + 2] : i + 2);
      let x = A[j0], y = A[j0 + 1], z = A[j0 + 2]; const ax = e0x * x + e4 * y + e8 * z + tx, ay = e1x * x + e5 * y + e9 * z + ty, az = e2x * x + e6 * y + e10 * z + tz;
      x = A[j1]; y = A[j1 + 1]; z = A[j1 + 2]; const bx = e0x * x + e4 * y + e8 * z + tx, by1 = e1x * x + e5 * y + e9 * z + ty, bz = e2x * x + e6 * y + e10 * z + tz;
      x = A[j2]; y = A[j2 + 1]; z = A[j2 + 2]; const cx = e0x * x + e4 * y + e8 * z + tx, cy = e1x * x + e5 * y + e9 * z + ty, cz = e2x * x + e6 * y + e10 * z + tz;
      const ux = bx - ax, uy = by1 - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < LEAST * 2 || Math.abs(ny) < UP * l || (ay < OVER && by1 < OVER && cy < OVER)) continue;
      const mx = (ax + bx + cx) / 3, my = (ay + by1 + cy) / 3, mz = (az + bz + cz) / 3;
      q[0] = ax; q[1] = ay; q[2] = az; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; q[3] = cx; q[4] = cy; q[5] = cz; q[6] = bx; q[7] = by1; q[8] = bz; } else { q[3] = bx; q[4] = by1; q[5] = bz; q[6] = cx; q[7] = cy; q[8] = cz; }   /* (every material is drawn from both sides, and some tops are laid face down) */
      /* asked at places spread over it, one about every two metres along its longest side and across from it (a wide face is held in one part and not in another), a little in from its edges */
      let o = 0, far = 0; for (let k = 0; k < 9; k += 3) { const j = (k + 3) % 9, d = Math.hypot(q[j] - q[k], q[j + 1] - q[k + 1], q[j + 2] - q[k + 2]); if (d > far) { far = d; o = k; } }
      const o1 = (o + 3) % 9, o2 = (o + 6) % 9, wide = l / far, one = far < 0.9, KU = one ? 0 : Math.min(60, Math.ceil(far / 2)), KV = one ? 0 : Math.min(60, Math.max(1, Math.ceil(wide / 2))), e0 = one ? 1 / 3 : Math.min(0.12, 0.3 / far); let bare = false;
      for (let v = 0; v <= KV && !bare; v++) { const s2 = one ? 1 / 3 : Math.min(0.12, 0.3 / wide) + v / KV * (1 - Math.min(0.12, 0.3 / wide) - 2 * e0), run = 1 - s2 - 2 * e0, n = one ? 0 : Math.max(1, Math.ceil(KU * run)); for (let u = 0; u <= n && !bare; u++) {
        const s1 = e0 + (one ? 0 : run * u / n), s0 = 1 - s1 - s2; x = s0 * q[o] + s1 * q[o1] + s2 * q[o2]; y = s0 * q[o + 1] + s1 * q[o1 + 1] + s2 * q[o2 + 1]; z = s0 * q[o + 2] + s1 * q[o1 + 2] + s2 * q[o2 + 2]; if (y < OVER || y <= H(x, z) + OVER) continue; todo += 2; asks++; bare = zone.groundAt(x, z, y + 0.05) < y - HELD && !zone.blocked(x, y + 0.5, z, 0);
      } }
      if (!bare || (skip && skip(mx, my, mz, m.name))) continue;
      T.push([m, Float64Array.from(q), nx / ny, nz / ny, l / 2]);
    }
  }
  clock.push(performance.now()); yield;
  /* laid when all have been asked, or one would answer for the next that lies along it. Eleven numbers a face: its plane, its three sides as lines, and where it begins */
  const P = new Float64Array(T.length * 12), bins = new Map(), own = [];
  for (let i = 0; i < T.length; i++) {
    const [m, t, sx, sz, ar] = T[i], o = i * 12, name = m.name; own.push(/:near$/.test(name) ? null : m); P[o] = -sx; P[o + 1] = -sz; P[o + 2] = t[1] + sx * t[0] + sz * t[2];
    for (let k = 0; k < 3; k++) { const c = k * 3, j = (c + 3) % 9, dx = t[j] - t[c], dz = t[j + 2] - t[c + 2], d = Math.hypot(dx, dz) || 1e-6; P[o + 3 + c] = dz / d; P[o + 4 + c] = -dx / d; P[o + 5 + c] = (dx * t[c + 2] - dz * t[c]) / d; }
    const c0 = Math.floor((Math.min(t[0], t[3], t[6]) - LIP) / TILE), c1 = Math.floor((Math.max(t[0], t[3], t[6]) + LIP) / TILE), d0 = Math.floor((Math.min(t[2], t[5], t[8]) - LIP) / TILE), d1 = Math.floor((Math.max(t[2], t[5], t[8]) + LIP) / TILE);
    for (let d = d0; d <= d1; d++) for (let c = c0; c <= c1; c++) { const k = (d + 512) * 1024 + c + 512, b = bins.get(k); if (b) b.push(o); else bins.set(k, [o]); }
    area += ar; const s = by[name] || (by[name] = [0, 0]); s[0]++; s[1] += ar;
  }
  clock.push(performance.now()); yield;
  for (const [k, b] of bins) {
    square(zone, P, own, g, ((k % 1024) - 512 + 0.5) * TILE, (Math.floor(k / 1024) - 512 + 0.5) * TILE, Int32Array.from(b)); laid++; if (++todo > 1500) { todo = 0; yield; }
  }
  clock.push(performance.now()); return (topSteps.last = { clock, laid, faces: T.length, asks, area, by });   /* for a check */
}
const seen = (m, g) => { for (; m && m !== g; m = m.parent) if (!m.visible) return false; return true; };
/* one square of them */
function square(zone, P, own, g, X, Z, L) {
  let top = 0; const f = zone.floor(X, Z, TILE / 2, TILE / 2, 0, () => top, true);
  f.in = (lx, lz, feet = 1e9) => {   /* the height is kept for the `y` that is asked for next. With none at the feet or under them, the lowest over them: what refuses them is known by it (collide.js) */
    const x = X + lx, z = Z + lz; let low = -1e9, high = 1e9;
    for (let i = 0; i < L.length; i++) { const o = L[i], y = P[o] * x + P[o + 1] * z + P[o + 2]; if (y <= feet + 0.1 ? y > low : y < high) if (P[o + 3] * x + P[o + 4] * z + P[o + 5] >= -LIP && P[o + 6] * x + P[o + 7] * z + P[o + 8] >= -LIP && P[o + 9] * x + P[o + 10] * z + P[o + 11] >= -LIP && seen(own[o / 12], g)) { if (y <= feet + 0.1) low = y; else high = y; } }
    top = low > -1e8 ? low : high; return top < 1e8;
  };
}
