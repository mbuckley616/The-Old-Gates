/* global THREE */
/* What grows on the mages’ hill (Session 3720): cypresses in rows on the hanging terraces, umbrella pines and olives on its
   slopes, lavender and ivy on its walls. Four kinds of tree, each one made once and stood in many places */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { Mesher, SURF } from './kit.js';
import { lathe, look, greenMaterial } from './coast-gardens-kit.js';
import * as H from './coast-hill-plan.js';
import * as P from './coast-plan.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const CARDS = (puffs, name, cols, size, tex) => { const q = new THREE.Mesh(crownGeo(puffs, rng(name), cols, size), G.flora.made.leafMats[tex]); return q; };
/* a limb from a to b, seven-sided */
const limb = (M, a, b, r0, r1) => { const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(), u = V(0, 1, 0).cross(d); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const w = d.clone().cross(u), q = (k, c, r) => c.clone().addScaledVector(u, Math.cos(k / 6 * TAU) * r).addScaledVector(w, Math.sin(k / 6 * TAU) * r).toArray(); for (let i = 0; i < 6; i++) { const n = q(i + 0.5, V(0, 0, 0), 1); look(M, q(i, A, r0), q(i + 1, A, r0), q(i + 1, B, r1), q(i, B, r1), n[0], n[1], n[2], 0.8, 1); } };
const KINDS = {
  cypress: { r: 0.45, wood(M) { M.ink(0x4d3b2a, SURF.wood, 0.06); lathe(M, 0, -0.5, 0, [[0.22, 0], [0.16, 1.4]], 6); }, core(M) { M.ink(0x1f3320, 0, 0.08); lathe(M, 0, 0.5, 0, [[0.3, 0], [0.82, 1.4], [0.9, 3.2], [0.62, 6.4], [0.3, 8.6], [0, 10]], 8, 0.55); },
    puffs: [[0, 1.6, 0.8, 1.2], [0, 3.4, 1.0, 1.7], [0, 5.6, 0.88, 1.8], [0, 7.7, 0.6, 1.6], [0, 9.4, 0.32, 1.2]].map(([, y, r, h]) => ({ c: V(0, y, 0), r: V(r, h, r), dense: 34 })), cols: [[0.035, 0.085, 0.036], [0.045, 0.1, 0.04], [0.03, 0.07, 0.034]], size: 0.42, tex: 'needle' },
  pine: { r: 0.4, wood(M) { M.ink(0x6a5442, SURF.wood, 0.06); limb(M, [0, -0.6, 0], [0.25, 3.4, 0.1], 0.42, 0.27); limb(M, [0.257, 3.28, 0.103], [0, 7.4, 0], 0.274, 0.18); /* begun inside the length under it: end to end, the sky showed between them at the bend */ for (let i = 0; i < 6; i++) { const a = i * 1.047; limb(M, [0.05, 5.7 + (i % 3) * 0.45, 0], [Math.cos(a) * 2.3, 8, Math.sin(a) * 2.3], 0.13, 0.06); } }, core(M) { M.ink(0x2c4722, 0, 0.1); lathe(M, 0, 7.6, 0, [[0, -0.1], [2.9, 0.2], [3.1, 0.7], [2, 1.5], [0, 1.9]], 11, 0.5); },
    puffs: [...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return { c: V(Math.cos(a) * 2.5, 8.2 + (i % 2) * 0.3, Math.sin(a) * 2.5), r: V(1.5, 0.75, 1.5), dense: 24 }; }), { c: V(0, 9.1, 0), r: V(2.2, 0.8, 2.2), dense: 34 }], cols: [[0.055, 0.12, 0.038], [0.07, 0.145, 0.042], [0.045, 0.1, 0.036]], size: 0.5, tex: 'needle' },
  olive: { r: 0.4, wood(M) { M.ink(0x7a6c58, SURF.wood, 0.1); limb(M, [0, -0.4, 0], [0.18, 1.2, 0.1], 0.36, 0.24); limb(M, [0.18, 1.2, 0.1], [0.9, 2.5, 0.3], 0.17, 0.09); limb(M, [0.18, 1.2, 0.1], [-0.7, 2.6, -0.4], 0.18, 0.08); limb(M, [0.18, 1.2, 0.1], [0, 2.9, 0.7], 0.14, 0.07); }, core(M) { M.ink(0x56633f, 0, 0.12); for (const [x, y, z] of [[0.8, 2.55, 0.2], [-0.7, 2.75, 0.4], [0.05, 3.3, -0.4], [-0.2, 2.5, -0.9]]) lathe(M, x, y, z, [[0, -0.55], [0.75, -0.2], [0.8, 0.2], [0, 0.65]], 6, 0.5); },
    puffs: [[0.9, 2.6, 0.2], [-0.8, 2.8, 0.5], [0.1, 3.4, -0.6], [-0.2, 2.5, -1], [0.3, 3.2, 0.9]].map(([x, y, z]) => ({ c: V(x, y, z), r: V(1.2, 0.9, 1.2), dense: 34 })), cols: [[0.15, 0.2, 0.11], [0.19, 0.24, 0.14], [0.12, 0.17, 0.09]], size: 0.5, tex: 'small' },
};
/* where each stands. The slopes are planted by a roll from the hill’s own name; what is built is kept clear of */
function places(D) {
  const R = rng('coast:hill:trees'), O = { cypress: [], pine: [], olive: [] }, taken = [], F = H.FRONT, put = (k, x, z, s = 1, gap = 5) => { if (D.roofAt(x, z) > 0 || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < gap)) return false; taken.push([x, z]); O[k].push([x, z, s, R() * TAU]); return true; };
  for (let k = 0; k < 3; k++) for (let x = F.x0 + 5; x < F.x1 - 3; x += 7) if (Math.abs(x - H.STAIR.x) > 8.5) put('cypress', x, F.z[k] - 9.4, 0.8 + R() * 0.22, 4);
  for (let i = 8; i < H.RIDE.length; i += 5) { const q = H.RIDE[i], a = i <= H.WEST ? -1 : i > H.WEST + 6 && i < H.EAST ? 1 : 0; if (a) { const x = q.x - q.tz * a * 6.6, z = q.z + q.tx * a * 6.6; if (Math.abs(x - H.STAIR.x) > 9 && z < -478) put(a > 0 ? 'pine' : 'cypress', x, z, 0.72 + R() * 0.2, 9); } }
  /* olives in lines along the slope over the sea, as they are planted */
  for (let r = 0; r < 6; r++) for (let z = -486; z > -664; z -= 8.4) { const x = 574 + r * 9.6 + R() * 1.6, q = z + R() * 1.6; if (H.hillY(x, q) > 5 && H.LANES.every((L) => H.near(L, x, q).d > L.half + 2.4) && P.inland(x, q) > 14) put('olive', x, q, 0.85 + R() * 0.35, 6); }
  for (let i = 0; i < 1500; i++) { const x = 122 + R() * 510, z = -474 - R() * 198; if (!H.loose(x, z) || P.inland(x, z) < 10) continue; const h = H.hillY(x, z), s = Math.hypot(H.hillY(x + 1.5, z) - H.hillY(x - 1.5, z), H.hillY(x, z + 1.5) - H.hillY(x, z - 1.5)) / 3; if (s > 0.95 || H.LANES.some((L) => H.near(L, x, z).d < L.half + 2.6) || H.WALLS.some((w) => w.pts.some((p) => Math.hypot(p.x - x, p.z - z) < 6.5)) || Math.hypot(x - H.M.x, z - H.M.z) < 50) continue; const w = R(); put(x > 535 ? (w < 0.72 ? 'olive' : 'cypress') : h > 47 || x < 300 ? (w < 0.62 ? 'pine' : w < 0.8 ? 'cypress' : 'olive') : w < 0.5 ? 'olive' : w < 0.8 ? 'cypress' : 'pine', x, z, 0.78 + R() * 0.45, 7.5 + R() * 4); }
  return O;
}
export function* plant(root, fine, zone, D) {
  const O = places(D), X = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0), all = [];
  for (const k in KINDS) { yield; const K = KINDS[k], list = O[k]; if (!list.length) continue; const M = new Mesher(37200); M.at(0, 0, 0); K.wood(M); K.core(M); const body = M.mesh('b'), crown = CARDS(K.puffs, 'coast:hill:' + k, K.cols, K.size, K.tex);
    for (const [geo, mat, to] of [[body.geometry, greenMaterial(), root], [crown.geometry, crown.material, fine]]) { const I = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, s, a], i) => { X.compose(V(x, zone.ground(x, z), z), Q.setFromAxisAngle(up, a), V(s, s, s)); I.setMatrixAt(i, X); }); I.name = 'coast:hill:' + k; I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); to.add(I); }
    for (const [x, z, s] of list) { const y = zone.ground(x, z); zone.circle(x, z, K.r * s * (k === 'cypress' ? 1.4 : 1), y - 1, y + (k === 'olive' ? 2 : 7) * s); } all.push(list.length); }
  /* lavender along the back of each terrace, and ivy down the walls */
  yield; const R = rng('coast:hill:flowers'), lav = [], ivy = [], F = H.FRONT;
  for (let k = 0; k < 3; k++) for (let x = F.x0 + 3; x < F.x1 - 2; x += 1.7) if (Math.abs(x - H.STAIR.x) > 7) lav.push({ c: V(x, F.y[k] + 0.28, F.z[k] - 6.2), r: V(0.85, 0.32, 0.42), dense: 20 });
  for (const w of H.WALLS) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i], h = a.y - a.f; if (h < 1.6) continue; if (!w.walk) for (const t of [0.25, 0.75]) lav.push({ c: V(H.lerp(a.x, b.x, t) + a.nx * 1.1, H.lerp(a.y, b.y, t) + 0.3, H.lerp(a.z, b.z, t) + a.nz * 1.1), r: V(0.9, 0.34, 0.5), dense: 16 }); const n = R() < 0.6 ? 5 : 0; for (let j = 0; j < n; j++) { const t = R(), d = h * (0.2 + R() * 0.5); if (w.front !== undefined && Math.abs(H.lerp(a.x, b.x, t) - H.STAIR.x) < 8.2) continue; ivy.push({ c: V(H.lerp(a.x, b.x, t) - a.nx * 0.12, H.lerp(a.y, b.y, t) - d * 0.5, H.lerp(a.z, b.z, t) - a.nz * 0.12), r: V(1.1 + R() * 1.1, d * 0.62, 0.14), dense: 26 }); } }
  for (let i = 0; i < 46; i++) { const a = R() * TAU, f = H.footOf(a); if (f > 60) continue; const d = 2 + R() * 5; ivy.push({ c: V(H.M.x + Math.cos(a) * 44.9, H.TOP - 0.6 - d / 2, H.M.z + Math.sin(a) * 44.9), r: V(1.1, d * 0.6, 1.1), dense: 40 }); }
  for (const [x, z, y] of D.lav) lav.push({ c: V(x, y + 0.28, z), r: V(0.6, 0.34, 0.6), dense: 16 }); for (const [x, z, y, r] of D.ivy) ivy.push({ c: V(x, y, z), r: V(r, r, r), dense: 26 });
  yield; for (const [p, n, cols, s] of [[lav, 'coast:hill:lavender', [[0.13, 0.17, 0.1], [0.1, 0.14, 0.08], [0.24, 0.16, 0.42], [0.3, 0.2, 0.5]], 0.24], [ivy, 'coast:hill:ivy', [[0.075, 0.155, 0.04], [0.1, 0.19, 0.045], [0.06, 0.13, 0.036]], 0.36]]) { for (const f of p) f.c.y -= 130; const q = CARDS(p, n, cols, s, 'small'); q.position.y = 130;   /* a leaf sways by the square of its height in its own mesh: at 60 m over the sea these would blow metres off their walls */ q.name = n; q.receiveShadow = true; fine.add(q); }
  return all;
}
