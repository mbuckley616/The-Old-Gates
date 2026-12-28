/* global THREE */
/* Where paving lies, no grass comes through it (Session 3887).

   A piece of a city paints the land bare under what it paves (`paint`), and is out by a strip wherever its list is: full-height grass stood
   in 2,700 square metres of the Coast's streets and 1,100 of Ironhaven's. So the ground of a region whose definition says `paved` is read once from
   what is drawn there: a face that looks up, a hand or two over the land, is a floor, and render/grass.js lays no blade where one is. Nothing
   need be listed: lay a street and it is found. The land's own paint is as it was, and so is what a foot is heard on.
   Not for the vale or the Deepwood: grass through a ruin's floor is what a ruin's floor looks like (`node tools/poke.mjs --kinds=grass` counts
   them all).

   It is a picture a metre to a dot, each as grey as the part of it that is covered (sixteen places to a dot), kept once made. Made in steps with
   the rest of a region one walks to (`COMING`), and otherwise as it is loaded */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { COMING } from '../core/idle.js';
import { REGIONS } from './regions.js';
import * as Land from './land.js';

const N = Land.SIZE, HALF = N / 2, OVER = 0.5, UNDER = -0.03, kept = {}, work = {};
/* not a floor: water, light, cloth, what grows, what moves */
const NOT = /crops?$|greens?$|water|foam|surf|glow|beam|shaft|haze|mist|smoke|cloth|sail|flag|leaves|crown|bush|flower|petal|plants?$|ivy|vine|grass|wheat|boat|ship|duck|far$/i;

function* read(id) {
  const g = G.builtOf[id].group, bits = new Uint16Array(N * N), L = [], v = new Float32Array(9), H = Land.heightAt; let todo = 0; g.updateMatrixWorld(true);
  g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.position && !NOT.test(o.name) && !Array.isArray(o.material) && !o.material.transparent) L.push(o); });
  for (const o of L) {
    const P = o.geometry.attributes.position, I = o.geometry.index, A = P.array, w = P.isInterleavedBufferAttribute ? 0 : P.itemSize, e = o.matrixWorld.elements, n = I ? I.count : P.count; if (!w) continue;
    for (let i = 0; i < n; i += 3) {
      if (++todo > 5000) { todo = 0; yield; }
      for (let k = 0; k < 3; k++) { const q = (I ? I.array[i + k] : i + k) * w, x = A[q], y = A[q + 1], z = A[q + 2]; v[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const ux = v[3] - v[0], uy = v[4] - v[1], uz = v[5] - v[2], wx = v[6] - v[0], wy = v[7] - v[1], wz = v[8] - v[2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      if (ny <= 0 || ny * ny < 0.8 * (nx * nx + ny * ny + nz * nz) || ny < 0.01) continue;
      const x0 = Math.min(v[0], v[3], v[6]) + HALF, x1 = Math.max(v[0], v[3], v[6]) + HALF, z0 = Math.min(v[2], v[5], v[8]) + HALF, z1 = Math.max(v[2], v[5], v[8]) + HALF; if (x0 < 1 || z0 < 1 || x1 > N - 1 || z1 > N - 1) continue;
      /* the metres it lies across, and in each the sixteen places it covers */
      for (let b = Math.floor(z0); b <= z1; b++) for (let a = Math.floor(x0); a <= x1; a++) {
        const cx = Math.max(x0, Math.min(x1, a + 0.5)) - HALF, cz = Math.max(z0, Math.min(z1, b + 0.5)) - HALF, y = v[1] - (nx * (cx - v[0]) + nz * (cz - v[2])) / ny, h = y - H(cx, cz); if (h < UNDER || h > OVER) continue; todo += 4;
        const o4 = b * N + a; if (bits[o4] === 65535) continue; let m = 0;
        for (let k = 0; k < 16; k++) { const x = a - HALF + ((k & 3) + 0.5) / 4, z = b - HALF + ((k >> 2) + 0.5) / 4; if (uz * (x - v[0]) - ux * (z - v[2]) >= -1e-6 && (v[8] - v[5]) * (x - v[3]) - (v[6] - v[3]) * (z - v[5]) >= -1e-6 && -wz * (x - v[0]) + wx * (z - v[2]) >= -1e-6) m |= 1 << k; }
        bits[o4] |= m;
      }
    }
  }
  const out = new Uint8Array(N * N); for (let j = 0; j < N; j++) { if (!(j & 127)) yield; for (let k = j * N, to = k + N; k < to; k++) { let q = bits[k]; if (!q) continue; q -= (q >> 1) & 0x5555; q = (q & 0x3333) + ((q >> 2) & 0x3333); q = (q + (q >> 4)) & 0x0f0f; out[k] = Math.min(255, ((q + (q >> 8)) & 31) * 16); } }
  const t = new THREE.DataTexture(out, N, N, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; kept[id] = t;
}
const paved = (id) => REGIONS[id] && REGIONS[id].paved && G.builtOf[id];
COMING.push(function* laid(id) { if (paved(id) && !kept[id]) yield* (work[id] || (work[id] = read(id))); });
export function laid(id) { if (paved(id) && !kept[id]) { const w = work[id] || (work[id] = read(id)); while (!w.next().done); } U.laidTex.value = kept[id] || null; return kept[id]; }
G.on('region', laid); if (G.region) laid(G.region);
export function time(id) { const t0 = performance.now(), w = read(id), was = kept[id]; let worst = 0, n = 0, t = performance.now(); while (!w.next().done) { const q = performance.now(); worst = Math.max(worst, q - t); t = q; n++; } kept[id] = was; return [Math.round(performance.now() - t0), n, +worst.toFixed(1)]; }
