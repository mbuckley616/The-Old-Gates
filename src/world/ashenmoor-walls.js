/* global THREE */
/* Ashenmoor's walls (Session 4193; Michael's A of 2 January 2027, "Walls, orchards, sheep and an old oak"): a garden for each house,
   the crypt road between two walls, the fold by the inn and the paddock behind the forge. Where everything stands is `ASHEN`
   (world/land.js, because the ground is painted by it); this file raises it, with the farms' own dyke and hurdle
   (`ironhaven-farms-kit.js`, which is frozen) and a gate of its own.
   - A WALL is a line of points, or a `ring`. Where a gate stands it is left out, and the dyke ends in a dressed stone on either side.
   - A GATE has a clear way `w` metres wide. Its leaf stands open, into the garden, so nobody has to open it; over 2.5 m it has two.
     `hinge` -1: hung on its other side, which is the one away from the door, or the leaf is in the way of who comes out. `field`: a field's gate of five bars, and not a garden's of pales. `shut`: it is shut, and is climbed as the wall is.
     `bare`: no leaf, only the way through.
   - SOLID as the farms' are: a dyke can be jumped, stood on and walked along; a leaf and a hurdle stop a body.
   All of it is one mesh, `ashenmoor:walls`. In the burned village it stands as it did, sooted (`sootWalls`; world/burned.js). */
import { Mesher, SURF } from './kit.js';
import { dykes, hurdles, finishSteps, roll } from './ironhaven-farms-kit.js';
import { beam } from './ironhaven-outside-kit.js';
import { HOUSES } from './layout.js';
import * as Land from './land.js';
import { smooth } from '../core/util.js';

const H = (x, z) => Land.heightAt(x, z), STONE = 0.3, WOOD = [0x8a6f4e, 0x937a58, 0x7d6546], IRON = 0x24262a;   /* STONE: half an end stone's length along the wall */

/* the lengths a wall is built in, with its gates left out: each a run of points. A ring is begun at a gate, so that it has no seam */
export function runs(w, gates) {
  const P = w.ring ? [...w.pts, w.pts[0]] : w.pts, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = S[S.length - 1], at = (s) => { let i = 1; while (i < P.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  const cuts = gates.filter((g) => g.wall === w.id).map((g) => { let b = 0, bd = 1e9; for (let s = 0; s <= T; s += 0.05) { const q = at(s), d = Math.hypot(q[0] - g.x, q[1] - g.z); if (d < bd) { bd = d; b = s; } } return [b - g.w / 2 - STONE, b + g.w / 2 + STONE]; }).sort((a, b) => a[0] - b[0]);
  const from = (a, b) => [at(a), ...P.filter((_, i) => S[i] > a + 0.05 && S[i] < b - 0.05), at(b)];
  if (!cuts.length) return [P];
  const out = []; for (let i = 0; i < cuts.length - 1; i++) out.push(from(cuts[i][1], cuts[i + 1][0]));
  const a = cuts[cuts.length - 1][1], b = cuts[0][0]; if (w.ring) out.push([...from(a, T), ...from(0, b).slice(1)]); else out.push(from(0, b), from(a, T));
  return out;
}

/* one leaf: from its hinge at (x, z), `len` long, along `d` */
function leaf(M, zone, x, z, d, len, field, tone, k) {
  const y = Math.max(H(x, z), H(x + d[0] * len, z + d[1] * len) - 0.08), yaw = Math.atan2(-d[1], d[0]), wood = (h = 0.1) => M.ink(WOOD[tone % 3], SURF.wood, h);
  M.at(x, y, z, yaw); wood();
  if (field) {
    M.box(0.06, 0.66, 0, 0.055, 0.62, 0.05).box(len - 0.05, 0.62, 0, 0.045, 0.54, 0.04); for (let i = 0; i < 5; i++) M.box(len / 2, 0.2 + i * 0.22, 0, len / 2 - 0.06, 0.045, 0.022);
    beam(M, [0.1, 0.2, 0.04], [len - 0.1, 1.08, 0.04], 0.03, 0.1);   /* its brace, from the heel up */
  } else {
    M.box(0.05, 0.56, 0, 0.045, 0.52, 0.045).box(len - 0.045, 0.52, 0, 0.04, 0.46, 0.04); for (const h of [0.3, 0.78]) M.box(len / 2, h, 0.03, len / 2 - 0.05, 0.05, 0.022);
    beam(M, [0.12, 0.3, 0.06], [len - 0.1, 0.78, 0.06], 0.026, 0.08); const n = Math.round(len / 0.19), top = (t) => (tone % 3 === 0 ? 0.92 + 0.16 * Math.sin(t * Math.PI) : tone % 3 === 1 ? 1.08 - 0.17 * Math.sin(t * Math.PI) : 1.0);   /* pales: higher in the middle, or lower, or level, to a house */
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = top(t) + 0.03 * (roll(4193, k, i) - 0.5); wood(0.16).box(0.1 + (len - 0.2) * t, 0.12 + (u - 0.12) / 2, -0.012, 0.052, (u - 0.12) / 2, 0.014); }
  }
  M.ink(IRON, SURF.plain, 0.05); for (const h of field ? [0.3, 0.98] : [0.3, 0.78]) M.box(0.16, h, field ? 0.03 : 0.06, 0.2, 0.022, 0.012); M.box(len - 0.07, 0.8, 0.05, 0.05, 0.02, 0.02);
  if (zone) zone.box(x + d[0] * len / 2, z + d[1] * len / 2, len / 2, 0.06, yaw, y - 0.5, y + (field ? 1.2 : 1.05));
}
function gate(M, zone, g, walls, k) {
  const w = walls.find((o) => o.id === g.wall), P = w.ring ? [...w.pts, w.pts[0]] : w.pts; let t = null, bd = 1e9;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], dx = P[i][0] - a[0], dz = P[i][1] - a[1], l = Math.hypot(dx, dz), u = Math.max(0, Math.min(1, ((g.x - a[0]) * dx + (g.z - a[1]) * dz) / (l * l))), d = Math.hypot(a[0] + dx * u - g.x, a[1] + dz * u - g.z); if (d < bd) { bd = d; t = [dx / l, dz / l]; } }
  const q = g.way && g.way[g.way.length - 1]; let n = [-t[1], t[0]]; if (q && (q[0] - g.x) * n[0] + (q[1] - g.z) * n[1] < 0) n = [-n[0], -n[1]];
  const two = g.w > 2.5, len = (two ? g.w / 2 : g.w) - 0.06, turn = g.shut ? 0 : g.field ? 1.72 : 1.3;   /* a field's gate stands a little past square; a garden's a little short of it, so that it is seen from the road */
  for (const s of two ? [1, -1] : [g.hinge || 1]) leaf(M, zone, g.x + t[0] * s * (g.w / 2 - 0.02), g.z + t[1] * s * (g.w / 2 - 0.02), [-t[0] * s * Math.cos(turn) + n[0] * Math.sin(turn), -t[1] * s * Math.cos(turn) + n[1] * Math.sin(turn)], len, g.field, k, k);
}

let mesh = null, clean = null, black = null;
export function* buildAshenWalls(group, zone) {
  const A = Land.ASHEN, M = new Mesher(4193), L = A.walls.flatMap((w) => runs(w, A.gates).map((pts) => ({ pts, h: w.h })));
  yield* dykes(M, zone, L, () => false, 4193); yield;
  for (const [i, pts] of A.hurdles.entries()) { hurdles({ M, zone, fine: true }, pts, 4193 + i); yield; }
  for (const [k, g] of A.gates.entries()) if (!g.bare) gate(M, zone, g, A.walls, k);
  /* the stone at either side of a gate is as solid as it is drawn: it stands a hand higher than the wall and a foot past its end */
  for (const { pts, h } of L) for (const [a, b] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) { const y = H(a[0], a[1]); zone.box(a[0], a[1], 0.3, 0.26, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), y - 0.6, y + h + 0.3); }
  yield; mesh = yield* finishSteps(M, 'ashenmoor:walls'); clean = black = null; group.add(mesh);
  return { mesh, runs: L };
}

/* the morning after the burning: `burnt(id)` says which houses burned. The stones by them are black, and their gates are charred */
export function sootWalls(on, burnt) {
  if (!mesh) return; const g = mesh.geometry;
  if (on && !black) {
    clean = g.attributes.color; const P = g.attributes.position.array, S = g.attributes.aSurf.array, C = Float32Array.from(clean.array), by = HOUSES.filter((h) => burnt(h.id));
    for (let i = 0; i < C.length / 3; i++) {
      const x = P[i * 3], z = P[i * 3 + 2]; let d = 1e9; for (const h of by) d = Math.min(d, Math.hypot(x - h.x, z - h.z)); const r = roll(4193, Math.round(x * 0.7), Math.round(z * 0.7));
      const k = smooth(27, 7, d + (r - 0.5) * 8), wood = S[i * 2] === SURF.wood, q = 1 - (wood ? 0.94 : 0.72) * Math.max(k, 0.2); for (let c = 0; c < 3; c++) C[i * 3 + c] *= q * (c ? 1 : 1.04);
    }
    black = new THREE.BufferAttribute(C, 3);
  }
  if (clean) g.setAttribute('color', on ? black : clean);
}
