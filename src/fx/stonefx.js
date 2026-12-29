/* global THREE */
// How stone looks on the one who holds it (Session 3602). Michael, 25 Dec 2026: "It's almost like the player's arm needs
// to be made of stone or something. But idk how that meshes with an armor system". So it is not the arm that changes:
// plates of rock come up and lie over whatever is worn there, both arms from the shoulder to the fist, and fall away when
// stone is put out. The slab a guard raises, the slab when it is thrown, and the boulders that hang by you are here too.
// The rules are game/stoneway.js.

import { lambert } from '../render/shared.js';
import { clamp, smooth } from '../core/util.js';
import { shardGeometry } from './schoolbits.js';

const V3 = THREE.Vector3, _a = new V3(), _e = new THREE.Euler();
const R = (i, k) => ((Math.sin(i * 91.7 + k * 47.3) * 43758.5453) % 1 + 1) % 1;
function merge(parts) { const n = parts.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3); let o = 0; for (const g of parts) { const f = g.index ? g.toNonIndexed() : g; P.set(f.attributes.position.array, o); o += f.attributes.position.array.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.subarray(0, o), 3)); g.computeVertexNormals(); return g; }
/* one lump, knocked out of true */
function lump(r, sx, sy, sz, seed) { const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = Math.round(x * 71 / r) + Math.round(y * 97 / r) * 7 + Math.round(z * 53 / r) * 13, k = 0.78 + 0.4 * R(key, seed); P.setXYZ(i, x * k * sx, y * k * sy, z * k * sz); } return g; }
/* plates round a limb that runs down its own -y: `rings` of [how far down, how far out, how many, how big] */
function sleeve(rings, seed) { const parts = []; rings.forEach(([y, r, n, w, h], j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + j * 0.7 + R(i, j + seed) * 0.3, g = lump(1, w * (0.85 + 0.35 * R(i, j)), h * (0.8 + 0.5 * R(i, j + 5)), 0.032 + 0.014 * R(i, 9), i + j * 7 + seed); g.rotateX(-0.12); g.translate(0, 0, r); g.rotateY(a); g.translate(0, y + 0.02 * (R(i, 3) - 0.5), 0); parts.push(g); } }); return parts; }

/* the pillar one is thrown up on (Session 4046): seven columns of the ground's own rock pressed together, broken level at the top, `deep` metres of them under it. Kept, for the ones that stand for good are the same stone */
let PILE = null;
export function pillarGeo(deep = 6.4) {
  if (PILE) return PILE; const parts = [], one = (x, z, r, top, k) => { const n = 4, d = deep + top, g = new THREE.CylinderGeometry(r, r * 1.1, d, 6, n); g.rotateY(k * 1.3); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), j = Math.round((y / d + 0.5) * n); if (j === n) continue; const s = 1 + 0.16 * (R(k, j) - 0.4); P.setXYZ(i, P.getX(i) * s + 0.05 * (R(k, j + 9) - 0.5), y + (j ? 0.3 * (R(k, j + 4) - 0.5) : 0), P.getZ(i) * s); } g.translate(x, top - d / 2, z); parts.push(g.toNonIndexed()); };
  one(0, 0, 0.56, 0, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.2; one(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.42 + 0.07 * R(i, 3), -0.015 - 0.05 * R(i, 5), i + 2); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.7; one(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.26 + 0.08 * R(i, 13), -0.7 - 2.6 * R(i, 15), i + 9); }
  return PILE = merge(parts);
}
let PMAT = null; export const pillarMat = () => PMAT || (PMAT = lambert({ color: 0x5b5a5c, flatShading: true }, { key: 'sch:pillar' }));
export const pillarTurn = (q) => q.x * 7 + q.z;
export const StoneFx = {
  init(scene, put) {
    this.scene = scene; this.mat = lambert({ color: 0x7a7164, flatShading: true }, { key: 'sch:rock' }); this.k = 0; this.arms = null;
    this.geo = {
      foreR: merge([...sleeve([[-0.05, 0.062, 5, 0.05, 0.062], [-0.135, 0.058, 5, 0.047, 0.066], [-0.215, 0.05, 5, 0.04, 0.05]], 1)]), foreL: merge([...sleeve([[-0.05, 0.062, 5, 0.05, 0.062], [-0.135, 0.058, 5, 0.047, 0.066], [-0.215, 0.05, 5, 0.04, 0.05]], 4)]),
      armR: merge([...sleeve([[-0.08, 0.078, 5, 0.06, 0.07], [-0.18, 0.068, 5, 0.054, 0.066]], 2), lump(0.135, 1, 0.82, 1.05, 3).translate(0.035, 0.03, 0)]), armL: merge([...sleeve([[-0.08, 0.078, 5, 0.06, 0.07], [-0.18, 0.068, 5, 0.054, 0.066]], 6), lump(0.135, 1, 0.82, 1.05, 8).translate(-0.035, 0.03, 0)]),
      handR: merge([lump(0.062, 1.05, 1, 1.15, 5).translate(0.02, -0.05, 0.0)]), handL: merge([lump(0.068, 1.05, 1.1, 1.15, 7).translate(0, -0.06, 0)]),
    };
    /* the slab: four tall stones side by side, one body */
    const s = []; [[-0.72, 1.28, 0.62, -0.09], [-0.24, 1.62, 0.66, 0.04], [0.27, 1.5, 0.7, -0.03], [0.74, 1.2, 0.6, 0.1]].forEach(([x, h, w, t], i) => { const g = shardGeometry(i + 2, 6, 0.3); g.scale(w, h, 0.42); g.rotateZ(t); g.translate(x, 0, 0.05 * (i % 2)); s.push(g); }); this.slabG = merge(s);
    this.slab = put(new THREE.Mesh(this.slabG, this.mat), 2); this.slab.castShadow = true; this.thrown = Array.from({ length: 3 }, () => { const m = put(new THREE.Mesh(this.slabG, this.mat), 2); m.castShadow = true; return m; });
    const b = lump(0.27, 1, 0.9, 1.08, 11); b.computeVertexNormals(); this.boulders = Array.from({ length: 6 }, () => { const m = put(new THREE.Mesh(merge([b.clone()]), this.mat), 2); m.castShadow = true; return m; });
  },
  /* the plates, gathered as `on` says: the fists first, and up to the shoulders */
  wear(p, on, dt, chips) {
    const was = this.k; this.k = clamp(this.k + dt / (on ? 0.55 : -0.3), 0, 1); const b = p.anim.b; if (!this.k) { if (this.arms) for (const m of Object.values(this.arms)) m.visible = false; if (was && this.arms) for (const n of ['foreR', 'foreL', 'armR', 'armL']) chips(_a.setFromMatrixPosition(b[n].matrixWorld), 5); return; }
    if (!this.arms) { this.arms = {}; for (const n in this.geo) { this.arms[n] = new THREE.Mesh(this.geo[n], this.mat); this.arms[n].castShadow = false; } }
    const from = { handR: 0, handL: 0, foreR: 0.12, foreL: 0.12, armR: 0.42, armL: 0.42 };
    for (const n in this.arms) { const m = this.arms[n]; if (m.parent !== b[n]) b[n].add(m); const u = smooth(from[n], from[n] + 0.4, this.k); m.visible = u > 0.01 && !p.dead; m.scale.setScalar((0.35 + 0.65 * u) * (1 + 0.35 * Math.sin(u * 3.14) * (on ? 1 : 0))); if (on && u > 0 && u < 0.7 && Math.random() < 0.5) chips(_a.setFromMatrixPosition(b[n].matrixWorld), 1); }
  },
  shed() { this.k = 0; if (this.arms) for (const m of Object.values(this.arms)) { m.visible = false; m.parent?.remove(m); } for (const m of [this.slab, ...this.thrown, ...this.boulders]) m.visible = false; },
  /* the pillars that are up: meshes made as they are first wanted, and kept */
  pillars(L) { const K = this.piles || (this.piles = []); if (!L.length && !K.some((m) => m.visible)) return; while (K.length < L.length) { const m = new THREE.Mesh(pillarGeo(), pillarMat()); m.castShadow = m.receiveShadow = true; m.name = 'sch:pillar'; this.scene.add(m); K.push(m); } K.forEach((m, i) => { const q = L[i]; m.visible = !!q; if (q) { m.position.set(q.x, q.top, q.z); m.rotation.y = pillarTurn(q); m.scale.y = q.thin ? Math.max(0.05, (q.top - q.y + 0.25) / 6.4) : 1; /* (`thin`: nothing of it is to be seen under what it stands on) */ } }); },
  /* the slab, up out of the ground by `k` before one who faces `yaw` */
  guard(k, x, y, z, yaw, shake = 0) { const m = this.slab; m.visible = k > 0.01; if (!m.visible) return; m.position.set(x + (Math.random() - 0.5) * shake, y - 1.65 * (1 - k), z + (Math.random() - 0.5) * shake); m.rotation.set(-0.1, yaw, 0); },
  fly(i, s) { const m = this.thrown[i]; m.visible = !!s; if (!s) return; m.position.set(s.x, s.y + 0.12, s.z); m.rotation.set(-0.35 - s.d * 0.02, s.yaw, Math.sin(s.d * 0.9) * 0.06); },
  boulder(i, b) { const m = this.boulders[i]; m.visible = !!b; if (!b) return; m.position.set(b.x, b.y, b.z); m.quaternion.setFromEuler(_e.set(b.t * b.sp, b.t * b.sp * 0.7 + i, 0)); m.scale.setScalar(b.k); },
};

