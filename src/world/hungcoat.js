/* global THREE */
// A coat as cloth (Session 3980): on its peg it slopes from the hook and hangs in folds; held up by its shoulders it is pinched at the two fists, sags between them at the
// collar, falls from there in folds that open toward the hem, and the hem and the sleeves come after when the hands move. Godric's rail is hung with them (world/godric.js),
// and the end one is taken down and tried (world/wickstreet-crowd.js).
// Its own frame: the top of the shoulders at the origin, down is -y, the shoulders lie along z, and it is worn facing +x.
//   lay(M, x, y, z, hex, seed, size)   one on its peg, into a Mesher that is already set where it wants it
//   new HungCoat(hex, seed)            one that moves: .mesh, .hang({ held, wide, tip, sx, sz }) with how far the hem is from under the shoulders
import { SURF, kitMaterial } from './kit.js';
import { clamp, lerp, sat, smooth, TAU } from '../core/util.js';

const N = 24, ROWS = [0, 0.035, 0.09, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.0], SN = 8, SR = [0, 0.05, 0.14, 0.26, 0.38, 0.49, 0.56], TRIM = 0.07, _c = new THREE.Color();
const table = (T, v) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < v) i++; const [a, p] = T[i], [b, q] = T[i + 1]; return lerp(p, q, sat((v - a) / (b - a))); };
const WIDE = [[0, 0.19], [0.05, 0.208], [0.12, 0.205], [0.3, 0.182], [0.46, 0.17], [0.7, 0.205], [1, 0.25]], DEEP = [[0, 0.012], [0.05, 0.034], [0.12, 0.05], [0.3, 0.054], [0.46, 0.05], [0.7, 0.072], [1, 0.095]];
/* every corner of it, in rows: the body, then two sleeves, then the collar */
function points(out, { held = 0, wide = 0.2, tip = 0, sx = 0, sz = 0, seed = 1 } = {}) {
  let i = 0; const put = (x, y, z) => { out[i++] = x; out[i++] = y; out[i++] = z; }, spread = lerp(1, wide / 0.2, held), swing = (v) => v * v * (1.35 - 0.35 * v);
  for (const v of ROWS) { const w = table(WIDE, v) * lerp(1, spread, 1 - smooth(0, 0.7, v)), d = table(DEEP, v), open = smooth(0.1, 1, v);
    for (let j = 0; j < N; j++) {
      const a = j / N * TAU, s = Math.sin(a), c = Math.cos(a), fold = 0.55 * Math.sin(a * 5 + seed + v * 1.1) + 0.45 * Math.sin(a * 8 - seed * 2.3 - v * 0.7), z0 = Math.sign(s) * Math.pow(Math.abs(s), 0.8) * w * (1 + 0.05 * open * fold), q = clamp(z0 / w, -1, 1);
      /* from two fists the cloth between them drops and gathers toward each; from a hook the shoulders slope */
      const sag = held * (0.085 * (1 - q * q) * (1 - smooth(0.02, 0.42, v))) + (1 - held) * 0.05 * q * q * (1 - 0.6 * v), pull = held * Math.exp(-v * 7) * 0.3 * Math.sin(q * 9.5) * d, x = c * d * (1 + (0.14 + 0.92 * open) * fold) + pull;
      put(x + sx * swing(v), -v * 1.0 - sag + tip * z0 * (1 - v * 0.5) + 0.012 * open * fold - 0.12 * (sx * sx + sz * sz) * v, z0 + sz * swing(v)); }
  }
  for (const k of [-1, 1]) for (const t of SR) { const r = lerp(0.056, 0.047, t / 0.56) * (t === 0 ? 0.55 : 1), y0 = -0.035 - held * 0.012, cz = k * (0.19 * spread + 0.03 + 0.045 * smooth(0, 0.14, t) - 0.012 * t), bend = 0.05 * Math.sin(t * 4 + seed), lag = t * t * 2.6;
    for (let j = 0; j < SN; j++) { const a = j / SN * TAU, f = 1 + 0.22 * Math.sin(a * 3 + t * 13 + seed * k); put(Math.cos(a) * r * 0.72 * f + bend + 0.02 * held + sx * lag, y0 - t + tip * k * 0.2 - 0.02 * Math.abs(Math.sin(a)) * (t === 0 ? 1 : 0), cz + Math.sin(a) * r * f + sz * lag); } }
  for (const v of [0, 1]) for (let j = 0; j <= 12; j++) { const a = (j / 12 - 0.5) * 1.7 * Math.PI, z = Math.sin(a) * (0.082 + 0.012 * v), q = z / 0.2; put(-Math.cos(a) * 0.036 + 0.006 - 0.012 * v, -held * 0.085 * (1 - q * q) + tip * z + (v ? 0.052 - 0.018 * Math.cos(a * 0.6) : -0.014), z); }
  return out;
}
const INDEX = (() => { const I = [], strip = (o, n, m, close) => { for (let r = 0; r < m - 1; r++) for (let j = 0; j < (close ? n : n - 1); j++) { const a = o + r * n + j, b = o + r * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); } }; const B = N * ROWS.length, S = SN * SR.length; strip(0, N, ROWS.length, true); strip(B, SN, SR.length, true); strip(B + S, SN, SR.length, true); strip(B + S * 2, 13, 2, false);
  for (let j = 1; j < SN - 1; j++) for (const o of [B, B + S]) I.push(o, o + j, o + j + 1);   /* (the top of a sleeve is shut: it is sewn to the shoulder) */ return I; })();
const COUNT = N * ROWS.length + SN * SR.length * 2 + 26;
/* the cloth, darker in its folds and where it laps over at the front, with a worn hem, cuffs, and a paler collar */
function colours(hex, seed) {
  const C = []; const put = (k) => { _c.set(hex).multiplyScalar(k); C.push(_c.r, _c.g, _c.b); };
  for (const v of ROWS) for (let j = 0; j < N; j++) { const a = j / N * TAU, fold = 0.55 * Math.sin(a * 5 + seed + v * 1.1) + 0.45 * Math.sin(a * 8 - seed * 2.3 - v * 0.7); put((j === 1 ? 0.5 : j === 0 ? 1.1 : 1) * (1 + 0.36 * fold * smooth(0.05, 0.6, v)) * (v > 1 - TRIM ? 0.72 : 1)); }
  for (const k of [-1, 1]) for (const t of SR) for (let j = 0; j < SN; j++) put((t > 0.48 ? 0.66 : 0.94) * (1 + 0.16 * Math.sin(j / SN * TAU * 3 + t * 13 + seed * k)));
  for (let j = 0; j < 26; j++) put(j < 13 ? 0.8 : 1.22); return C;
}
const _v = new THREE.Vector3(), _n = new THREE.Vector3();
export function lay(M, x, y, z, hex, seed = 1, size = 1) {
  const g = new THREE.BufferGeometry(), P = points(new Float32Array(COUNT * 3), { seed }), C = colours(hex, seed); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(INDEX); g.computeVertexNormals(); const n = g.attributes.normal.array;
  for (const i of INDEX) { _v.set(x + P[i * 3] * size, y + P[i * 3 + 1] * size, z + P[i * 3 + 2] * size).applyMatrix4(M.m); _n.set(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]).transformDirection(M.m); M.corner(_v.x, _v.y, _v.z, _n.x, _n.y, _n.z, C[i * 3], C[i * 3 + 1], C[i * 3 + 2], SURF.cloth); }
}
export class HungCoat {
  constructor(hex, seed = 1) {
    const g = this.g = new THREE.BufferGeometry(); this.seed = seed; g.setAttribute('position', new THREE.BufferAttribute(points(new Float32Array(COUNT * 3), { seed }), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colours(hex, seed), 3)); const S = new Float32Array(COUNT * 2); for (let i = 0; i < COUNT; i++) S[i * 2] = SURF.cloth; g.setAttribute('aSurf', new THREE.BufferAttribute(S, 2)); g.setIndex(INDEX); g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.5, 0), 0.9); this.mesh = new THREE.Mesh(g, kitMaterial()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.was = null;
  }
  hang(o) { const still = !o.held && !o.sx && !o.sz; if (still && this.was) return; this.was = still; points(this.g.attributes.position.array, { ...o, seed: this.seed }); this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); }
}
