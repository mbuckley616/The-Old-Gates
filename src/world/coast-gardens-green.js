/* global THREE */
/* What grows in the garden terraces (Session 3705): the parterres, the orange trees in their tubs, the maze, the roses on
   the pergola and the cedars nobody has cut. The clipped green is drawn by the mason (coast-gardens-kit.js) and is there
   from any distance; the leaves here are cards on the region's own leaf (render/flora.js), and stand only near by */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { Mesher, SURF } from './kit.js';
import { C, lathe, dome } from './coast-gardens-kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* the wind moves a leaf by the square of its height in its own mesh (`WIND`, render/flora.js), so a mesh of leaves stands
   on the ground they grow from, `foot`: laid out from the sea's level, the top terrace’s flowers blew a metre and more off
   their beds (Session 3732) */
const leaves = (puffs, seed, cols, size, tex, foot) => { const m = new THREE.Mesh(crownGeo(puffs.map((p) => ({ ...p, c: p.c.clone().setY(p.c.y - foot) })), rng(seed), cols, size), G.flora.made.leafMats[tex]); m.position.y = foot; m.castShadow = m.receiveShadow = true; m.name = seed; return m; };

/* ---------------- the first terrace: box and gravel ----------------
   one square of it: a hedge round it with a gap in the middle of each side, a cone at each corner, four curled hedges
   about a ball, and flowers in what they enclose */
export function parterre(m, x0, x1, z0, z1, y, bloom) {
  const h = 0.42, w = 0.24, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, gap = 1.1;
  for (const z of [z0, z1]) { m.hedge(x0, cx - gap, y, y + h, z - w, z + w); m.hedge(cx + gap, x1, y, y + h, z - w, z + w); }
  for (const x of [x0, x1]) { m.hedge(x - w, x + w, y, y + h, z0 + w, cz - gap); m.hedge(x - w, x + w, y, y + h, cz + gap, z1 - w); }
  for (const x of [x0 + 1.3, x1 - 1.3]) for (const z of [z0 + 1.3, z1 - 1.3]) m.cone(x, y, z, 0.75, 2.7);
  lathe(m.v.ink(C.box, 0, 0.06), cx, y, cz, [[0.16, 0], [0.16, 0.6], ...dome(0.95, 0.95, 1.3).reverse().map(([r, q]) => [r, 2.6 - q]).slice(1), ...dome(0.95, 0.95, 1.3).slice(1)], 12, 0.55); m.zone.circle(cx, cz, 0.85, y - 0.5, y + 2.1);
  /* a curl in each quarter: an arc of box, drawn as short lengths */
  const hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const px = cx + a * hx * 0.5, pz = cz + b * hz * 0.52, R = Math.min(hx, hz) * 0.36;
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 1.75, r = R * (1 - 0.45 * i / 16), q = [px + a * Math.cos(t) * r, pz + b * Math.sin(t) * r]; m.v.ink(C.box, 0, 0.08).box(q[0], y + 0.16, q[1], 0.2, 0.17, R * 0.17, Math.atan2(-a * Math.sin(t) * 1, b * Math.cos(t)), 0.5, 2); }
    bloom.push({ c: V(px, y + 0.16, pz), r: V(R * 0.55, 0.16, R * 0.55), dense: 26 }); }
}
const PINKS = [[0.055, 0.12, 0.03], [0.07, 0.15, 0.035], [0.05, 0.11, 0.03], [0.72, 0.16, 0.2], [0.82, 0.38, 0.4], [0.85, 0.74, 0.62]];
export const blooms = (puffs, name, size = 0.3) => leaves(puffs, name, PINKS, size, 'small', Math.max(...puffs.map((p) => p.c.y)));  /* low flowers on several terraces: they shiver, and none of them leans */

/* ---------------- the second: orange trees in tubs ---------------- */
export function orchard(m, at, y) {
  const M = new Mesher(37061); M.at(0, 0, 0); M.ink(0x4f6a58, SURF.wood, 0.06).box(0, 0.42, 0, 0.5, 0.34, 0.5, 0, 0.8); M.ink(C.light, SURF.plain, 0.04); for (const a of [-1, 1]) for (const b of [-1, 1]) { M.box(a * 0.5, 0.45, b * 0.5, 0.07, 0.45, 0.07); M.box(a * 0.5, 0.95, b * 0.5, 0.09, 0.07, 0.09); }
  M.ink(0x3a2c1e, SURF.plain, 0.1).box(0, 0.77, 0, 0.44, 0.02, 0.44); M.ink(0x6d5a44, SURF.wood, 0.05); lathe(M, 0, 0.76, 0, [[0.1, 0], [0.065, 0.3], [0.06, 1.75]], 6);
  const R = rng('coast:gardens:oranges'); M.ink(0xe8851c, SURF.plain, 0.2); for (let i = 0; i < 16; i++) { const a = R() * 6.28, e = R() * 1.45 - 0.5, c = Math.sqrt(Math.max(0, 1 - e * e)); lathe(M, Math.cos(a) * c * 0.87, 2.7 + e * 0.8, Math.sin(a) * c * 0.87, [[0, 0], [0.07, 0.06], [0, 0.13]], 5); }
  const base = M.mesh('b'), crown = leaves([{ c: V(0, 2.75, 0), r: V(0.92, 0.9, 0.92), dense: 78 }], 'coast:gardens:orange', [[0.055, 0.125, 0.032], [0.07, 0.15, 0.035], [0.045, 0.105, 0.03], [0.09, 0.17, 0.04]], 0.36, 'small', 0), out = [];
  for (const q of [base, crown]) { const I = new THREE.InstancedMesh(q.geometry, q.material, at.length), X = new THREE.Matrix4(); at.forEach(([x, z], i) => { X.makeRotationY(Math.floor(i * 2.7) * Math.PI / 2).setPosition(x, y, z); I.setMatrixAt(i, X); }); I.name = 'coast:gardens:orchard'; I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); out.push(I); }
  for (const [x, z] of at) { m.zone.box(x, z, 0.56, 0.56, 0, y - 0.5, y + 1.0); m.zone.floor(x, z, 0.5, 0.5, 0, y + 0.8, true); m.zone.circle(x, z, 0.1, y + 0.7, y + 2.2); m.zone.circle(x, z, 0.8, y + 2.0, y + 3.5);
    lathe(m.v.ink(C.yew, 0, 0.12), x, y + 2.75, z, [[0, -0.42], [0.62, -0.3], [0.68, 0.2], [0.4, 0.55], [0, 0.66]], 7, 0.5); }
  return out;
}

/* ---------------- the fourth: a maze one can see over ----------------
   squares of 2.5 m, 7 deep and 13 long, about an open heart of nine. One way in from the west and one out to the east; a
   wall between two squares is taken down only where they are not joined already, so the heart can always be come to. Two
   walls more are taken down, so that there is more than one way. Rolled once, for ever, from its own name */
export const MAZE = { x0: 552.8, cell: 2.5, nx: 7, nz: 13, from: 12.5, tall: 1.18, half: 0.27, in: 6, out: 4 };
export const heart = (ax, s) => [MAZE.x0 + 3.5 * MAZE.cell, ax + s * (MAZE.from + 6.5 * MAZE.cell)];
export function maze(m, ax, s, y, name) {
  const { x0, cell, nx, nz, from, tall, half } = MAZE, R = rng(name), id = (i, j) => j * nx + i, up = Array.from({ length: nx * nz }, (_, i) => i), root = (a) => { while (up[a] !== a) a = up[a]; return a; }, open = new Set(), core = (i, j) => i >= 2 && i <= 4 && j >= 5 && j <= 7, E = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (i + 1 < nx) E.push([i, j, 0]); if (j + 1 < nz) E.push([i, j, 1]); }
  const key = (e) => e.join(), next = ([i, j, d]) => (d ? [i, j + 1] : [i + 1, j]);
  for (const e of E) if (core(e[0], e[1]) && core(...next(e))) { open.add(key(e)); up[root(id(e[0], e[1]))] = root(id(...next(e))); }
  for (let k = E.length - 1; k > 0; k--) { const q = Math.floor(R() * (k + 1)); [E[k], E[q]] = [E[q], E[k]]; }
  let extra = 2; for (const e of E) { const a = root(id(e[0], e[1])), b = root(id(...next(e))); if (a !== b) { up[a] = b; open.add(key(e)); } }
  for (const e of E) if (extra && !open.has(key(e)) && !core(e[0], e[1]) && !core(...next(e))) { open.add(key(e)); extra--; }
  const wx = (i, j) => (i === 0 ? j !== MAZE.in : i === nx ? j !== MAZE.out : !open.has(key([i - 1, j, 0]))), wz = (i, j) => j === 0 || j === nz || !open.has(key([i, j - 1, 1])), zAt = (j) => ax + s * (from + j * cell), xAt = (i) => x0 + i * cell;
  const lay = (a, b, c, d) => m.hedge(a, b, y, y + tall, Math.min(c, d), Math.max(c, d));
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) if (wx(i, j)) { let e = j; while (e + 1 < nz && wx(i, e + 1)) e++; lay(xAt(i) - half, xAt(i) + half, zAt(j) - s * half, zAt(e + 1) + s * half); j = e; }
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) if (wz(i, j)) { let e = i; while (e + 1 < nx && wz(e + 1, j)) e++; lay(xAt(i) + half, xAt(e + 1) - half, zAt(j) - half, zAt(j) + half); i = e; }
  return { open, wx, wz };
}

/* ---------------- the fifth: roses ---------------- */
export function roses(posts, x0, x1, z0, z1, y, top) {
  const R = rng('coast:gardens:roses'), P = [];
  for (let z = z0 + 0.8; z < z1; z += 1.55) for (const x of [x0 + 0.3, (x0 + x1) / 2, x1 - 0.3]) if (R() < 0.86) P.push({ c: V(x + (R() - 0.5) * 0.9, y + top + 0.12 + R() * 0.12, z + (R() - 0.5)), r: V(1.0 + R() * 0.35, 0.3 + R() * 0.16, 1.0), dense: 22 });
  for (const [x, z] of posts) { const n = R() < 0.75 ? 3 : 1; for (let i = 0; i < n; i++) P.push({ c: V(x, y + 0.5 + i * 0.95, z), r: V(0.36, 0.55, 0.36), dense: 44 }); }
  return leaves(P, 'coast:gardens:roses', [[0.06, 0.13, 0.03], [0.08, 0.16, 0.04], [0.055, 0.115, 0.03], [0.09, 0.17, 0.045], [0.66, 0.12, 0.17], [0.84, 0.42, 0.44], [0.88, 0.8, 0.7]], 0.3, 'small', y);
}

/* ---------------- the sixth: cedars ----------------
   a short thick trunk that parts low, and flat shelves of dark leaf one over another */
export function cedars(m, at, y) {
  const P = [], R = rng('coast:gardens:cedars'), S = m.s;
  const limb = (a, b, r0, r1) => { const d = b.clone().sub(a).normalize(), u = V(0, 1, 0).cross(d); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const w = d.clone().cross(u); S.ink(0x5b4a3a, SURF.wood, 0.08); for (let i = 0; i < 7; i++) { const q = (k, c, r) => { const t = k / 7 * 6.2832; return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r).toArray(); }; S.quad(q(i + 1, a, r0), q(i, a, r0), q(i, b, r1), q(i + 1, b, r1), 0.8, 0.8, 1, 1); S.quad(q(i, a, r0), q(i + 1, a, r0), q(i + 1, b, r1), q(i, b, r1)); } };
  for (const [x, z, k] of at) {
    const foot = V(x, y - 0.4, z), lean = V((R() - 0.5) * 1.4, 0, (R() - 0.5) * 1.4), mid = foot.clone().add(V(0, 4.2 * k, 0)).add(lean), top = mid.clone().add(V(-lean.x * 0.4, 6.2 * k, lean.z * 0.6)); limb(foot, mid, 0.72 * k, 0.5 * k); limb(mid, top, 0.5 * k, 0.14 * k);
    m.zone.circle(x, z, 0.72 * k, y - 1, y + 2); m.zone.circle(x + lean.x * 0.6, z + lean.z * 0.6, 0.6 * k, y + 2, y + 4.6 * k);
    let a = R() * 6.28; for (let i = 0; i < 9; i++) { const t = i / 8, from = mid.clone().lerp(top, Math.max(0, t * 1.05 - 0.08)), len = (4.6 - 3.3 * t) * k * (0.8 + R() * 0.4), to = from.clone().add(V(Math.cos(a) * len, (0.7 + R() * 0.5) * k, Math.sin(a) * len)); limb(from, to, 0.17 * k, 0.07 * k); P.push({ c: to.clone().add(V(0, 0.35, 0)), r: V((2.5 - 0.9 * t) * k, 0.62 * k, (2.3 - 0.8 * t) * k), dense: 15 }); a += 2.4; }
    P.push({ c: top.clone().add(V(0, 0.2, 0)), r: V(1.7 * k, 0.6 * k, 1.7 * k), dense: 16 });
  }
  for (const p of P) lathe(m.v.ink(0x20381f, 0, 0.12), p.c.x, p.c.y, p.c.z, [[0, -p.r.y * 0.3], [p.r.x * 0.75, 0], [p.r.x * 0.5, p.r.y * 0.6], [0, p.r.y * 0.72]], 7, 0.55);
  return leaves(P, 'coast:gardens:cedars', [[0.04, 0.095, 0.045], [0.05, 0.115, 0.05], [0.035, 0.08, 0.042], [0.065, 0.13, 0.05]], 0.36, 'needle', y);
}
