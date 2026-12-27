/* global THREE */
/* The Gilded Coast's town trees (Session 3763): one family of leafy trees for the old town, the south court, the tubs on the
   river's stairs and the palace's roof, where each piece had made a plain faceted one of its own. A kind is made once and stood
   in many places: its timber and the dark of its crown are there from any distance, its leaves only near by.
     grow(kind, x, y, z, s)     one tree, in the region's x and z, its foot at `y`; not drawn until
     plant(g, name)             draws all that were grown since the last call, a cell of the town at a time
   Nothing here is solid: whoever grows a tree gives it its trunk in the zone */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { Mesher, SURF } from './kit.js';
import { lathe, look, greenMaterial } from './coast-gardens-kit.js';
import { nearFar } from './ironhaven-outside-kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, CELL = 90, NEAR = 105;
/* a limb from a to b, six-sided, each end `r` thick. It begins a little back along itself, inside whatever it grows out of: end to end, the light
   showed between two at a bend */
export const limb = (M, a, b, r0, r1) => { const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(); A.addScaledVector(d, -r0 * 0.7); const u = V(0, 1, 0).cross(d); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const w = d.clone().cross(u), q = (k, c, r) => c.clone().addScaledVector(u, Math.cos(k / 6 * TAU) * r).addScaledVector(w, Math.sin(k / 6 * TAU) * r).toArray(); for (let i = 0; i < 6; i++) { const n = q(i + 0.5, V(0, 0, 0), 1); look(M, q(i, A, r0), q(i + 1, A, r0), q(i + 1, B, r1), q(i, B, r1), n[0], n[1], n[2], 0.8, 1); } };
const ring = (n, r, y, more) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + (more.a || 0); return { c: V(Math.cos(a) * r * (1 + 0.12 * ((i * 5) % 3 - 1)), y + ((i * 7) % 3 - 1) * (more.up || 0.3), Math.sin(a) * r), r: V(...more.r), dense: more.dense || 30 }; });
const lump = (M, p, k = 0.72) => { for (const { c, r } of p) lathe(M, c.x, c.y, c.z, [[0, -r.y * k], [r.x * k * 0.8, -r.y * k * 0.55], [r.x * k, 0], [r.x * k * 0.75, r.y * k * 0.6], [0, r.y * k]], 8, 0.5); };
const BROAD = [[0.085, 0.155, 0.036], [0.11, 0.185, 0.045], [0.068, 0.13, 0.032], [0.14, 0.205, 0.055]], DARK = [[0.05, 0.115, 0.032], [0.065, 0.14, 0.036], [0.042, 0.095, 0.03], [0.085, 0.155, 0.045]], GREY = [[0.15, 0.2, 0.11], [0.19, 0.24, 0.14], [0.12, 0.17, 0.09]];

const plane = [...ring(6, 2.9, 7.0, { r: [1.95, 1.45, 1.95], up: 0.35 }), ...ring(4, 1.5, 8.7, { r: [1.8, 1.35, 1.8], a: 0.5 }), { c: V(0, 9.7, 0), r: V(1.5, 1.1, 1.5), dense: 30 }];
const fig = [...ring(6, 2.7, 5.0, { r: [1.75, 1.2, 1.75], up: 0.4 }), ...ring(3, 1.1, 6.3, { r: [1.7, 1.15, 1.7], a: 0.4 })];
const orange = [...ring(3, 0.62, 2.45, { r: [0.85, 0.75, 0.85], up: 0.16, dense: 40 }), { c: V(0, 3.05, 0), r: V(0.8, 0.62, 0.8), dense: 40 }];
const olive = [[0.9, 2.6, 0.2], [-0.8, 2.8, 0.5], [0.1, 3.4, -0.6], [-0.2, 2.5, -1], [0.3, 3.2, 0.9]].map(([x, y, z]) => ({ c: V(x, y, z), r: V(1.2, 0.9, 1.2), dense: 30 }));
const ball = [{ c: V(0, 2.1, 0), r: V(1.02, 0.95, 1.02), dense: 120 }], bay = [...ring(5, 0.85, 3.0, { r: [0.85, 0.72, 0.85], up: 0.14, dense: 40 }), { c: V(0, 3.65, 0), r: V(0.95, 0.7, 0.95), dense: 40 }];
const KINDS = {
  /* a plane, as they are kept in a square: a tall patched trunk, its arms cut back and risen again */
  plane: { puffs: plane, cols: BROAD, size: 0.3, tex: 'broad', wood(M) { const P = [[0, -0.5, 0], [0.05, 1.1, 0.02], [-0.03, 2.5, 0.06], [0.04, 3.9, 0]], R = [0.52, 0.36, 0.31, 0.34]; for (let i = 0; i < 3; i++) { M.ink(0x90866b, SURF.wood, 0.12); limb(M, P[i], P[i + 1], R[i], R[i + 1]); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = [Math.cos(a) * 1.5, 5.0 + (i % 2) * 0.35, Math.sin(a) * 1.5]; M.ink(i % 2 ? 0x9b9176 : 0x7f755d, SURF.wood, 0.1); limb(M, [0.04, 3.6 + (i % 3) * 0.12, 0], m, 0.19, 0.13); limb(M, m, [Math.cos(a + 0.12) * 2.6, 6.9, Math.sin(a + 0.12) * 2.6], 0.13, 0.06); } } },
  /* a fig: low, wide, on a trunk of several stems grown together */
  fig: { puffs: fig, cols: BROAD, size: 0.34, tex: 'broad', wood(M) { M.ink(0x877a66, SURF.wood, 0.1); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, c = Math.cos(a), s = Math.sin(a); limb(M, [c * 0.24, -0.4, s * 0.24], [c * 0.2, 2.1, s * 0.2], 0.32, 0.24); limb(M, [c * 0.2, 2.0, s * 0.2], [c * 1.5, 3.7, s * 1.5], 0.23, 0.14); limb(M, [c * 1.5, 3.7, s * 1.5], [c * 2.6, 4.9, s * 2.6], 0.14, 0.06); } } },
  /* what is grown in a yard: an orange with its fruit on it */
  orange: { puffs: orange, cols: DARK, size: 0.3, tex: 'small', wood(M) { M.ink(0x6b5640, SURF.wood, 0.1); limb(M, [0, -0.4, 0], [0.06, 1.5, 0.03], 0.14, 0.09); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; limb(M, [0.06, 1.4, 0.03], [Math.cos(a) * 0.6, 2.3, Math.sin(a) * 0.6], 0.07, 0.04); } M.ink(0xe08a24, 0, 0.1); for (let i = 0; i < 11; i++) { const a = i * 2.4, y = 2.05 + ((i * 7) % 11) * 0.1, r = 1.18 - Math.abs(y - 2.5) * 0.35; lathe(M, Math.cos(a) * r, y, Math.sin(a) * r, [[0, -0.075], [0.075, 0], [0, 0.075]], 5, 0.8); } } },
  olive: { puffs: olive, cols: GREY, size: 0.46, tex: 'small', dark: 0x56633f, k: 0.6, wood(M) { M.ink(0x7a6c58, SURF.wood, 0.1); limb(M, [0, -0.4, 0], [0.18, 1.2, 0.1], 0.34, 0.24); limb(M, [0.18, 1.2, 0.1], [0.9, 2.5, 0.3], 0.17, 0.09); limb(M, [0.18, 1.2, 0.1], [-0.7, 2.6, -0.4], 0.18, 0.08); limb(M, [0.18, 1.2, 0.1], [0, 2.9, 0.7], 0.14, 0.07); } },
  /* the two that stand in tubs: one clipped to a ball, one let grow */
  ball: { puffs: ball, cols: DARK, size: 0.2, tex: 'small', k: 0.88, wood(M) { M.ink(0x6b4f36, SURF.wood, 0.06); limb(M, [0, 0, 0], [0, 1.5, 0], 0.12, 0.09); } },
  bay: { puffs: bay, cols: BROAD, size: 0.3, tex: 'small', wood(M) { M.ink(0x6b4f36, SURF.wood, 0.06); limb(M, [0, 0, 0], [0.05, 2.4, 0.03], 0.15, 0.1); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; limb(M, [0.05, 2.2, 0.03], [Math.cos(a) * 0.7, 2.9, Math.sin(a) * 0.7], 0.08, 0.04); } } },
};
const made = {}, waiting = [];
function shape(kind) {
  if (made[kind]) return made[kind]; const K = KINDS[kind], M = new Mesher(37630); M.at(0, 0, 0); K.wood(M); M.ink(K.dark || 0x32481f, 0, 0.12); lump(M, K.puffs, K.k);
  return (made[kind] = { body: M.mesh('b').geometry, crown: crownGeo(K.puffs, rng('coast:tree:' + kind), K.cols, K.size), mat: G.flora.made.leafMats[K.tex] });
}
export function grow(kind, x, y, z, s = 1) { waiting.push([kind, x, y, z, s]); }
export function plant(g, name) {
  const by = new Map(), X = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (const t of waiting.splice(0)) { const k = t[0] + ':' + Math.floor(t[1] / CELL) + ':' + Math.floor(t[3] / CELL); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
  for (const [k, L] of by) {
    const S = shape(L[0][0]), c = [0, 0, 0]; for (const t of L) for (let i = 0; i < 3; i++) c[i] += t[i + 1] / L.length; const reach = Math.max(...L.map((t) => Math.hypot(t[1] - c[0], t[3] - c[2])));
    const set = (geo, mat) => { const I = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([, x, y, z, s], i) => { const a = (Math.sin(x * 12.9 + z * 78.2) * 43758.5) % TAU; I.setMatrixAt(i, X.compose(V(x, y, z), Q.setFromAxisAngle(up, a), V(s, s * (0.95 + 0.1 * Math.abs(Math.sin(x + z))), s))); }); I.castShadow = I.receiveShadow = true; I.name = `coast:${name}:${k}`; I.computeBoundingSphere(); return I; };
    g.add(set(S.body, greenMaterial())); nearFar(g, `coast:${name}:leaves:${k}`, c, set(S.crown, S.mat), new THREE.Object3D(), NEAR + reach);
  }
  return by.size;
}
