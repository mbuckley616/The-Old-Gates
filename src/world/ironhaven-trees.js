/* global THREE */
/* Ironhaven's court trees (Session 3768): what stands in the open courts between Low Town's houses, a lime or a rowan as is let grow in
   a yard, leafy as the Close's garden is, where there had been six plain facets on a post. The timber and the dark of the crown go into
   the mesh of whoever asks (`timber`); the leaves of all of them are drawn together, one draw a colour, near by only (`crowns`) */
import { G } from '../game/ctx.js';
import { rng, drain } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { SURF } from './kit.js';
import { nearFar } from './ironhaven-outside-kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/* the crown at its own size, its foot at the origin: [x, y, z, across, up] */
const PUFFS = [...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + 0.3; return [Math.cos(a) * 1.12, 3.75 + ((i * 7) % 3 - 1) * 0.28, Math.sin(a) * 1.12, 1.12, 0.95]; }), [0.1, 4.75, -0.05, 1.2, 1.05]];
const COLS = [[[0.085, 0.165, 0.04], [0.07, 0.145, 0.036], [0.105, 0.185, 0.042]], [[0.052, 0.115, 0.034], [0.066, 0.135, 0.036], [0.08, 0.15, 0.04]], [[0.2, 0.15, 0.04], [0.16, 0.155, 0.04], [0.25, 0.14, 0.036]]], DARK = [0x33461f, 0x283a1c, 0x5a4a20];
export const HEAD = 2.95, TOP = 5.6;   /* where the crown begins and ends, at a size of one */

export function timber(M, x, y, z, k, kind) {
  const turn = (x * 3.7 + z) % TAU, at = (px, pz) => [x + (px * Math.cos(turn) - pz * Math.sin(turn)) * k, z + (px * Math.sin(turn) + pz * Math.cos(turn)) * k];
  M.ink(0x4a3a2a, SURF.wood, 0.1).drum(x, y - 0.4, z, 0.2 * k, 0.14 * k, 2.2 * k + 0.4, 7, false).drum(x, y + 2.2 * k, z, 0.14 * k, 0.07 * k, 1.9 * k, 6, false);
  M.ink(DARK[kind], SURF.plain, 0.12); for (const [px, py, pz, r, u] of PUFFS) { const [a, b] = at(px, pz), h = y + py * k, R = r * 0.54 * k, U = u * 0.6 * k; M.drum(a, h - U, b, 0.3 * R, 0.86 * R, 0.5 * U, 7, false).drum(a, h - 0.5 * U, b, 0.86 * R, R, 0.5 * U, 7, false).drum(a, h, b, R, 0.8 * R, 0.5 * U, 7, false).drum(a, h + 0.5 * U, b, 0.8 * R, 0.12 * R, 0.5 * U, 7, true); }
}
/* `trees`: [x, y, z, size, kind], as `timber` was told */
export const crowns = (g, name, trees) => drain(crownSteps(g, name, trees));
export function* crownSteps(g, name, trees) {
  const mat = G.flora && G.flora.made && G.flora.made.leafMats.broad; if (!mat || !trees.length) return;
  const X = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0), c = [0, 0, 0], all = new THREE.Group(); for (const t of trees) for (let i = 0; i < 3; i++) c[i] += t[i] / trees.length;
  for (let kind = 0; kind < 3; kind++) {
    const L = trees.filter((t) => t[4] === kind); if (!L.length) continue; yield;
    const I = new THREE.InstancedMesh(crownGeo(PUFFS.map(([x, y, z, r, u]) => ({ c: V(x, y, z), r: V(r, u, r), dense: 30 })), rng('iron:tree:' + kind), COLS[kind], 0.34), mat, L.length);
    L.forEach(([x, y, z, k], i) => I.setMatrixAt(i, X.compose(V(x, y, z), Q.setFromAxisAngle(up, -((x * 3.7 + z) % TAU)), V(k, k, k)))); I.castShadow = I.receiveShadow = true; I.name = `ironhaven:${name}:crowns:${kind}`; I.computeBoundingSphere(); all.add(I);
  }
  nearFar(g, `ironhaven:${name}:crowns`, c, all, new THREE.Object3D(), 95 + Math.max(...trees.map((t) => Math.hypot(t[0] - c[0], t[2] - c[2]))));
}
