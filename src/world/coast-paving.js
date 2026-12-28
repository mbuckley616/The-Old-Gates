/* global THREE */
/* The Gilded Coast: the ground its pieces share (Session 3718). Five of them lay streets that run into one another, and it
   must look like one city's. FROZEN once it has landed: a piece calls it and never changes it.

   ---- pave(g, zone, def) -> the mesh ----
   Lays paving on the land and names it `coast:<id>:paving`, which is all the footing it needs (coast-parts.js).
     import { drain } from '../core/util.js';
import { pave, stair } from './coast-paving.js';
     pave(g, zone, { id: 'oldtown', kind: 'sett', within: [226, 480, -30, 290], steps: 0.3,
       ways: [{ pts: [[250, 34], [310, 62], [320, 130]], wide: 5 }, { pts: [[310, 62], [390, 74]], wide: 5 },
              { box: [340, 392, 96, 150], kind: 'slab', turn: 0.2 }],
       cut: [{ x: 352, z: 120, r: 2.2 }] });
     id       'oldtown', or 'oldtown:square' for a second mesh: always begun with the piece's own id
     ways     what is paved, each ONE of
                { pts: [[x, z], ...], wide }   a street along its middle line. Its rows run across it, its bends are taken
                                               round, its middle is worn
                { box: [x0, x1, z0, z1] }, { poly: [[x, z], ...] }, { x, z, r }   a square, a court, a quay
              and with it, if it is not the def's: `kind`, `turn` (a square's rows, in radians), `wet`, `steps`.
              WHERE TWO OVERLAP THE EARLIER LIES OVER THE LATER, cut clean at its edge: so list the great street first, then
              the squares, then the lanes. That is all a crossing needs. One way alone may be written into the def itself
     kind     'slab'    broad pale slabs, swept, worn smoother and paler down the middle: the Avenue, the squares
              'sett'    small warm setts in rows with a gutter down the middle: the old town's lanes, the basins'
              'gravel'  raked pale gravel between two stone edges: the hill, the gardens
              'quay'    great wet blocks, and along the edge a coping worn by iron and rope
     within   [x0, x1, z0, z1]: your own plot. What crosses its line is cut there, so two pieces that lay the same street
              each to the line meet without a seam: rows are counted from the street's first point, so give the whole
              street from `STREETS` and let this cut it
     cut      ways not to be paved: a fountain, a flight of stairs, a flower bed
     steps    0.3: where a street's middle climbs steeper than this (metres in a metre) for more than 2 m, it is laid as a
              stair instead, by itself. Left out, nothing is
     wet      0 to 1, or (x, z) => 0 to 1: how damp it lies. By default the ground under 4.5 m, by the water, is damp
     On the mesh handed back, `trouble` is [[x, z, what], ...]: where a flight could not be made good, because the ground lies
              across it or drops further than the street has room for. Put it right with your row's `land`, and lay again
     up       0.07: how far over the land it lies. A piece's street and a square at the same `up` never overlap in one call
   Grass grows through it where the ground is not painted bare: the city's is, elsewhere give your row a `paint` with `T.bare`
   of the same ways.
   Lay it in as few calls as you can: one mesh, one draw. An arcade's floor and a house's steps lie over it.

   ---- stair(g, zone, def) -> the mesh ----
   A flight along a line, named `coast:<id>:stair`, with the sloped floor that holds a body on it.
     id, pts, wide     as above; pts may bend. Give the ends where the ground is level
     rise     0.17: a step's height, 0.24 at most. Its tread is as deep as the ground lets it be: a slope that eases makes a
              landing of itself. Where the ground drops faster than one can climb (0.72 in a metre), the flight is built out over
              the lower ground instead, with walls at its sides and solid under it: keep that much street free at its foot
     kind     'sett' (setts between nosings of stone: the lanes') or 'slab' (all stone: the great ones')
     wet      as above
   On the land by itself, up hill and down. To carry one where the land does not go (a terrace, a quay's steps into the water)
   give each point its height, pts: [[x, z, y], ...]: it is then a slope between them, with walls down to the land (or to
   `foot`, a height) at its sides. Solid under it is the piece's (`zone.box`).

   Costs, on the city's own streets: the old town's seven lanes 27,000 triangles and its flights 6,000; the Avenue and its four
   lanes 26,000; a flight about 25 to 45 a step. One draw a call, nothing by the frame */
import { lambert } from '../render/shared.js';
import * as Land from './land.js';

const KIND = { slab: 0, sett: 1, gravel: 2, quay: 3 }, C = 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
const MOST = 0.72;   /* the steepest a flight goes: metres up in a metre along */
const damp = (x, z) => clamp((4.5 - Land.heightAt(x, z)) / 1.5, 0, 0.8);

/* ---------------- a line, with its bends taken round ---------------- */
function path(pts, wide) {
  const P = [pts[0]], n = pts.length; for (let i = 1; i < n - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], la = hyp(b[0] - a[0], b[1] - a[1]), lc = hyp(c[0] - b[0], c[1] - b[1]), t = Math.min(wide * 0.7 + 0.8, la * 0.48, lc * 0.48), p = [0, 1, 2].map((k) => lerp(b[k], a[k], t / la)), q = [0, 1, 2].map((k) => lerp(b[k], c[k], t / lc)); for (let j = 0; j <= 8; j++) { const s = j / 8; P.push([0, 1, 2].map((k) => (1 - s) * (1 - s) * p[k] + 2 * s * (1 - s) * b[k] + s * s * q[k])); } } P.push(pts[n - 1]);
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  /* its lengths in one run of numbers for `along`, which is asked for every corner of the paving and every foot on a stair: where each begins, how it goes, that squared, and which it is (Session 3771) */
  const L = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; if (l2 >= 1e-9) L.push(a[0], a[1], dx, dz, l2, i); }
  return { P, S, len: S[S.length - 1], L: new Float64Array(L) };
}
/* how far along a path a place is, and how far to its right: past an end the line runs on straight */
function along({ P, S, L }, x, z) {
  const end = P.length - 2; let best = 1e18, k = -1, at = 0;
  for (let o = 0; o < L.length; o += 6) { const px = x - L[o], pz = z - L[o + 1], dx = L[o + 2], dz = L[o + 3], i = L[o + 5]; let t = (px * dx + pz * dz) / L[o + 4]; if (i > 0 && t < 0) t = 0; if (i < end && t > 1) t = 1; const ex = px - t * dx, ez = pz - t * dz, d = ex * ex + ez * ez; if (d < best) { best = d; k = o; at = t; } }
  if (k < 0) return [0, 0]; const dx = L[k + 2], dz = L[k + 3], ex = x - L[k] - at * dx, ez = z - L[k + 1] - at * dz; return [S[L[k + 5]] + at * Math.sqrt(L[k + 4]), Math.sign(dx * ez - dz * ex) * Math.sqrt(best)];
}
function at({ P, S }, s) { let i = 0; while (i < P.length - 2 && s > S[i + 1]) i++; const a = P[i], b = P[i + 1], l = S[i + 1] - S[i] || 1, t = (s - S[i]) / l; return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), y: a.length > 2 && b.length > 2 ? lerp(a[2], b[2], t) : NaN, tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; }
/* the direction taken over the bend, not the chord: so two treads never cross */
function facing(W, s) { const a = at(W, Math.max(0, s - 0.35)), b = at(W, Math.min(W.len, s + 0.35)), l = hyp(b.x - a.x, b.z - a.z) || 1, m = at(W, s); return { ...m, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }; }

/* the ground carried out from the head of a drop at `MOST`, so that a flight down a bank is one to walk */
const reach = (H, d) => { const E = H.slice(); for (let i = 1; i < E.length; i++) E[i] = Math.max(E[i], E[i - 1] - MOST * d); for (let i = E.length - 2; i >= 0; i--) E[i] = Math.max(E[i], E[i + 1] - MOST * d); return E; };

/* ---------------- a way as a field: under 0 inside, in metres from its edge ---------------- */
const inside = (x, z, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(x - a[0] - t * dx, z - a[1] - t * dz); };
const FAR = 4 * C, FINE = new Float64Array((2 * C + 1) ** 2);
function field(w) {
  if (w.pts) { /* butt ends: a street stops square where its line stops */
    const Q = w.pts, h = w.wide / 2, n = Q.length, e = (a, b) => { const l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, A = e(Q[0], Q[1]), B = e(Q[n - 1], Q[n - 2]);
    const xs = Q.map((p) => p[0]), zs = Q.map((p) => p[1]);
    /* (each length's box, let out by half the way's width and FAR more: a place outside it is not measured from that length, so a
       distance is right to the bit up to FAR from the edge, and past that it is only known to be more; nothing here asks more; Session 3745) */
    const N = new Float64Array(9 * (n - 1)), m = h + FAR, near = (h * 1.5 + 2) * (h * 1.5 + 2); for (let i = 0; i < n - 1; i++) { const a = Q[i], b = Q[i + 1], dx = b[0] - a[0], dz = b[1] - a[1]; N.set([Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m, a[0], a[1], dx, dz, dx * dx + dz * dz || 1], i * 9); }
    /* (and the root is taken only of one that may be the least: the squares are compared first, a hair wide; Session 3771) */
    return { box: [Math.min(...xs) - h, Math.max(...xs) + h, Math.min(...zs) - h, Math.max(...zs) + h], f: (x, z) => { let d = 1e9, dd = 1e18; for (let o = 0; o < N.length; o += 9) { if (x < N[o] || x > N[o + 1] || z < N[o + 2] || z > N[o + 3]) continue; const px = x - N[o + 4], pz = z - N[o + 5], dx = N[o + 6], dz = N[o + 7]; let t = (px * dx + pz * dz) / N[o + 8]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - t * dx, ez = pz - t * dz; if (ex * ex + ez * ez > dd) continue; const e = hyp(ex, ez); if (e < d) { d = e; dd = e * e * 1.000000001; } }
      let cap = -1e9; const ax = x - A[0], az = z - A[1], bx = x - B[0], bz = z - B[1]; if (ax * ax + az * az < near) cap = Math.max(cap, -(ax * A[2] + az * A[3])); if (bx * bx + bz * bz < near) cap = Math.max(cap, -(bx * B[2] + bz * B[3])); return Math.max(d - h, cap); } };
  }
  if (w.r) return { box: [w.x - w.r, w.x + w.r, w.z - w.r, w.z + w.r], f: (x, z) => hyp(x - w.x, z - w.z) - w.r };
  if (w.box) { const [a, b, c, d] = w.box; return { box: w.box, f: (x, z) => Math.max(a - x, x - b, c - z, z - d) }; }
  const Q = w.poly, xs = Q.map((p) => p[0]), zs = Q.map((p) => p[1]); return { box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], f: (x, z) => { let d = 1e9; for (let i = 0; i < Q.length; i++) d = Math.min(d, seg(x, z, Q[i], Q[(i + 1) % Q.length])); return inside(x, z, Q) ? -d : d; } };
}

/* ---------------- what both are drawn into ---------------- */
class Ground {
  constructor() { this.p = []; this.n = []; this.a = []; this.k = []; this.i = []; }
  /* u along, v across, e from the edge, h half the width (0: a square); then the kind, how wet, and the shade */
  v(x, y, z, nx, ny, nz, u, v, e, h, kind, wet, dim = 1) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.a.push(u, v, e, h); this.k.push(kind, wet, dim); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  mesh(name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('aWay', new THREE.BufferAttribute(new Float32Array(this.a), 4)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(this.k), 3)); g.setIndex(this.i); const m = new THREE.Mesh(g, material()); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; }
}
const wetOf = (w) => (typeof w === 'function' ? w : typeof w === 'number' ? () => w : damp);

export const pave = (g, zone, def) => drain(paveSteps(g, zone, def));
/* the same in steps, for a region made while another is played in (Session 3802) */
export function* paveSteps(g, zone, def) {
  const { id, within, up = 0.07 } = def, ways = def.ways || [def], G = new Ground(), cuts = (def.cut || []).map(field), flights = [];
  if (!ways[0]) throw new Error('pave ' + id + ': no ways');
  /* where a street climbs too steeply to walk well, a stair, and no paving under it */
  for (const w of ways) { const lim = w.steps ?? def.steps; if (!lim || !w.pts) continue; const W = path(w.pts, w.wide), N = Math.ceil(W.len / 0.5), H = []; for (let i = 0; i <= N; i++) { const q = at(W, W.len * i / N); H.push(Land.heightAt(q.x, q.z)); }
    const d = W.len / N, E = reach(H, d), st = (i) => E[i] > H[i] + 0.04 || Math.abs(H[Math.min(N, i + 2)] - H[Math.max(0, i - 2)]) / (d * (Math.min(N, i + 2) - Math.max(0, i - 2))) > lim; let a = -1; for (let i = 0; i <= N + 1; i++) { if (i <= N && st(i)) { if (a < 0) a = i; continue; } if (a < 0) continue; let more = false; for (let j = i; j < Math.min(N, i + 5); j++) if (st(j)) more = true; if (more) continue; const s0 = Math.max(0, a * d - 0.6), s1 = Math.min(W.len, i * d + 0.1); a = -1; if (s1 - s0 < 2) continue; flights.push({ w, W, s0, s1 }); } }
  const mine = flights.map((F) => { const Q = []; for (let i = 0, n = Math.max(2, Math.ceil((F.s1 - F.s0) / 1.2)); i <= n; i++) { const q = at(F.W, lerp(F.s0, F.s1, i / n)); Q.push([q.x, q.z]); } F.pts = Q; return { ...field({ pts: Q, wide: F.w.wide + 0.02 }), way: F.w }; });
  const over = [];
  for (const w of ways) {
    const F = field(w), kind = KIND[w.kind || def.kind || 'sett'], wet = wetOf(w.wet ?? def.wet), W = w.pts && path(w.pts, w.wide), h = w.pts ? w.wide / 2 : 0, cs = Math.cos(w.turn || 0), sn = Math.sin(w.turn || 0), key = new Map(), c = kind === 1 ? C / 2 : C, own = mine.filter((q) => q.way === w || !over.includes(q.way));
    const clash = [...over.map((o) => o.F), ...cuts, ...mine], B = within ? [Math.max(F.box[0], within[0]), Math.min(F.box[1], within[1]), Math.max(F.box[2], within[2]), Math.min(F.box[3], within[3])] : F.box; void own;
    const near = clash.filter((q) => q.box[0] < B[1] && q.box[1] > B[0] && q.box[2] < B[3] && q.box[3] > B[2]);
    const at0 = (x, z) => { let d = F.f(x, z); for (const q of near) { if (x < q.box[0] - 3 || x > q.box[1] + 3 || z < q.box[2] - 3 || z > q.box[3] + 3) continue; d = Math.max(d, -q.f(x, z)); } if (within) d = Math.max(d, within[0] - x, x - within[1], within[2] - z, z - within[3]); return d; };
    const vert = (x, z) => { const k = Math.round(x * 256) * 1e7 + Math.round(z * 256); let i = key.get(k); if (i !== undefined) return i; let u, v; if (W) [u, v] = along(W, x, z); else { const dx = x - B[0], dz = z - B[2]; u = dx * cs - dz * sn; v = dx * sn + dz * cs; } const e = 0.25, nx = Land.heightAt(x - e, z) - Land.heightAt(x + e, z), nz = Land.heightAt(x, z - e) - Land.heightAt(x, z + e), l = hyp(nx, 2 * e, nz); i = G.v(x, Land.heightAt(x, z) + up, z, nx / l, 2 * e / l, nz / l, u, v, Math.max(0, -F.f(x, z)), h, kind, wet(x, z)); key.set(k, i); return i; };
    const edge = (a, b) => { /* the paving's own thickness, where it stops */ const l = hyp(b[0] - a[0], b[1] - a[1]); if (l < 0.02) return; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, V = (q, dy) => G.v(q[0], Land.heightAt(q[0], q[1]) + dy, q[1], nx, 0, nz, 0, 0, 9, 0, 0, wet(q[0], q[1]), 0.7), i = V(a, up), j = V(b, up), m = V(b, -0.12), n = V(a, -0.12); G.tri(i, j, m); G.tri(i, m, n); };
    const tri = (A) => { const f = A.map((q) => q[2]); if (f[0] >= 0 && f[1] >= 0 && f[2] >= 0) return; if (f[0] <= 0 && f[1] <= 0 && f[2] <= 0) { G.tri(vert(...A[0]), vert(...A[1]), vert(...A[2])); return; }
      const O = [], X = []; for (let i = 0; i < 3; i++) { const a = A[i], b = A[(i + 1) % 3]; if (a[2] <= 0) O.push(a); if ((a[2] < 0 && b[2] > 0) || (a[2] > 0 && b[2] < 0)) { const t = a[2] / (a[2] - b[2]), q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), 0]; O.push(q); X.push(q); } } const I = O.map((q) => vert(q[0], q[1])); for (let i = 1; i < I.length - 1; i++) if (I[0] !== I[i] && I[i] !== I[i + 1] && I[0] !== I[i + 1]) G.tri(I[0], I[i], I[i + 1]);
      if (X.length === 2 && F.f((X[0][0] + X[1][0]) / 2, (X[0][1] + X[1][1]) / 2) > -0.05) { const k = O.indexOf(X[0]), m = O.indexOf(X[1]); (k + 1) % O.length === m ? edge(X[0], X[1]) : edge(X[1], X[0]); } };
    /* on the land's own triangles, cut finer: so it lies level with what is under it everywhere */
    const x0 = Math.floor(B[0] / c), x1 = Math.ceil(B[1] / c), z0 = Math.floor(B[2] / c), z1 = Math.ceil(B[3] / c), nx = x1 - x0 + 1, V = new Float32Array(nx * (z1 - z0 + 1)); for (let j = z0; j <= z1; j++) for (let i = (j & 7 || (yield), x0); i <= x1; i++) V[(j - z0) * nx + i - x0] = at0(i * c, j * c);
    yield; for (let j = z0; j < z1; j++) for (let i = (j & 3 || (yield), x0); i < x1; i++) { const v = (a, b) => V[(j + b - z0) * nx + i + a - x0], hi = Math.max(v(0, 0), v(1, 0), v(0, 1), v(1, 1)), lo = Math.min(v(0, 0), v(1, 0), v(0, 1), v(1, 1)); if (lo > c * 1.5) continue;
      /* and an edge cut finer again, so that a corner is a corner and a round is round */
      const M = c * 2, W1 = M + 1, fine = FINE; fine.fill(NaN, 0, W1 * W1); const sub = (a, b) => { const k = b * W1 + a; let v = fine[k]; if (v !== v) v = fine[k] = at0(i * c + a * 0.5, j * c + b * 0.5); return v; };   /* (each corner of the finer squares is asked once, though four of them share it; Session 3771) */
      const off = (s, t) => Math.abs(sub(s * M, t * M) - lerp(lerp(v(0, 0), v(1, 0), s), lerp(v(0, 1), v(1, 1), s), t)) > 0.05, n = hi < -c * 0.72 || !(off(0.5, 0.5) || off(0.5, 0) || off(0, 0.5) || off(1, 0.5) || off(0.5, 1)) ? 1 : c * 2, e = c / n; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const q = (s, t) => { const x = i * c + (a + s) * e, z = j * c + (b + t) * e; return [x, z, n === 1 ? v(s, t) : sub(a + s, b + t)]; }, A = q(0, 0), B2 = q(1, 0), D = q(0, 1), E = q(1, 1); tri([A, D, B2]); tri([B2, D, E]); } }
    over.push(Object.assign(w, {}) && { F, w });
  }
  yield; const m = G.mesh('coast:' + id + ':paving'); g.add(m); m.stairs = []; m.trouble = [];
  if (flights.length) { const S = new Ground(); yield; for (const F of flights) { m.trouble.push(...flight(S, zone, { pts: F.pts, wide: F.w.wide, kind: F.w.kind || def.kind || 'sett', wet: F.w.wet ?? def.wet, up, within }).trouble); yield; } const q = S.mesh('coast:' + id + ':stair'); if (S.i.length) { g.add(q); m.stairs.push(q); } }
  return m;
}

export function stair(g, zone, def) { const S = new Ground(); const f = flight(S, zone, def), m = S.mesh('coast:' + def.id + ':stair'); m.trouble = f.trouble; m.castShadow = true; g.add(m); return m; }

/* ---------------- a flight ---------------- */
function flight(S, zone, { pts, wide, rise = 0.17, kind = 'sett', wet, up = 0.07, foot, within }) {
  rise = Math.min(rise, 0.24); const own = pts[0].length > 2, W = path(pts, wide), h = wide / 2, damped = wetOf(wet), LAT = [-1, -0.5, 0, 0.5, 1], top = [], D = 0.05, N = Math.max(4, Math.ceil(W.len / D));
  const trouble = [], tell = (s, what) => { const q = at(W, s); if (!trouble.some((t) => t[2] === what && hyp(t[0] - q.x, t[1] - q.z) < 6)) trouble.push([Math.round(q.x), Math.round(q.z), what]); };
  const lie = (s) => { const q = facing(W, s); if (own) return q.y; const m = Land.heightAt(q.x, q.z); let y = -1e9; for (const t of LAT) y = Math.max(y, Land.heightAt(q.x - q.tz * t * h * 0.98, q.z + q.tx * t * h * 0.98)); if (y > m + 0.5) tell(s, 'the ground lies across the flight: level it'); return Math.min(y, m + 0.5, m + 0.3 * Math.min(s, W.len - s)) + 0.04; };   /* (its ends come down to the street) */
  const G = []; for (let i = 0; i <= N; i++) G.push(lie(W.len * i / N)); if (!own) { const E = reach(G, W.len / N); for (const i of [0, N]) if (E[i] > G[i] + 0.4) tell(W.len * i / N, 'the drop is higher than there is room for'); for (let i = 0; i <= N; i++) G[i] = E[i]; } const ground = (s) => G[Math.round(s / W.len * N)];
  /* each tread lies over the ground under it and less than a step above: walk the line, and step up or down when it asks */
  let y = own ? ground(0) : Math.max(ground(0), Land.heightAt(pts[0][0], pts[0][1]) + up), s0 = 0; for (let i = 1; i <= N; i++) { const s = W.len * i / N, q = ground(s); let ny = y; while (q > ny + 0.002) ny += rise; while (q < ny - rise - 0.002) ny -= rise; if (ny !== y) { top.push([s0, s - W.len / N * (ny > y ? 1 : 0), y]); s0 = top[top.length - 1][1]; y = ny; } } top.push([s0, W.len, y]);
  /* a part of a tread that the ground stands over is laid on the ground, in small faces: earth came through the setts beside a door
     (Session 3887). Where none does, nothing is laid here and the tread is the one flat face it always was */
  const CUT = 6, laid = (A, B, D, E, k) => { const mix = (i, j) => { const u = i / CUT, w = j / CUT; return A.map((q, n) => (q * (1 - u) + B[n] * u) * (1 - w) + (E[n] * (1 - u) + D[n] * u) * w); }, P = []; let over = false;
    for (let j = 0; j <= CUT; j++) for (let i = 0; i <= CUT; i++) { const q = mix(i, j), g = Land.heightAt(q[0], q[2]); if (g > q[1] - 0.01) { over = true; q[1] = Math.max(q[1], Math.min(q[1] + 0.3, g + 0.035)); } P.push(q); }
    if (!over) return false; const I = P.map(([x, y, z, s, v, e]) => S.v(x, y, z, 0, 1, 0, s, v, e, h, k, damped(x, z), 1)), w = CUT + 1;
    for (let j = 0; j < CUT; j++) for (let i = 0; i < CUT; i++) { const o = j * w + i; S.tri(I[o], I[o + 1], I[o + w]); S.tri(I[o + w], I[o + 1], I[o + w + 1]); } return true; };
  const T = top.filter((t) => t[1] - t[0] > 0.01), k = kind === 'slab' ? 5 : 4, side = (q, y) => (foot !== undefined ? foot : Math.min(y, Land.heightAt(q.x, q.z)) - 0.3);
  for (let i = 0; i < T.length; i++) {
    const [a, b, y] = T[i], n = Math.max(1, Math.ceil((b - a) / 0.9)), before = T[i - 1], after = T[i + 1], fa = !before || before[2] < y, fb = !after || after[2] < y;
    let last = null, corners = null; for (let j = 0; j <= n; j++) { let s = lerp(a, b, j / n); if (j === 0 && fa && before) s -= 0.03; if (j === n && fb && after) s += 0.03; const q = facing(W, clamp(s, 0, W.len)), R = [], at4 = []; const e = Math.min(fa ? s - a + 0.03 : 9, fb ? b + 0.03 - s : 9);
      for (const t of LAT) { const v = t * h, x = q.x - q.tz * v, z = q.z + q.tx * v; R.push(S.v(x, y - 0.022 * (1 - t * t), z, 0, 1, 0, s, v, Math.max(0, e), h, k, damped(x, z), 1)); at4.push([x, y - 0.022 * (1 - t * t), z, s, v, Math.max(0, e)]); }
      if (last) for (let t = 0; t < 4; t++) if (own || !laid(corners[t], corners[t + 1], at4[t + 1], at4[t], k)) { S.tri(last[t], last[t + 1], R[t]); S.tri(R[t], last[t + 1], R[t + 1]); }
      if (last) for (const sd of [-1, 1]) { const p = facing(W, clamp(lerp(a, b, (j - 1) / n), 0, W.len)), P0 = { x: p.x - p.tz * sd * h, z: p.z + p.tx * sd * h }, P1 = { x: q.x - q.tz * sd * h, z: q.z + q.tx * sd * h }, nx = -q.tz * sd, nz = q.tx * sd, V = (Q, yy) => S.v(Q.x, yy, Q.z, nx, 0, nz, s, yy, 9, 0, 6, damped(Q.x, Q.z), 0.85), A = V(P0, y), Bq = V(P1, y), Cq = V(P1, side(P1, y)), Dq = V(P0, side(P0, y)); if (sd > 0) { S.tri(A, Dq, Cq); S.tri(A, Cq, Bq); } else { S.tri(A, Cq, Dq); S.tri(A, Bq, Cq); } }
      last = R; corners = at4; }
    /* the face of the step up into this tread, and of the one down out of it */
    const face = (s, y0, dir) => { const q = facing(W, clamp(s, 0, W.len)), nx = q.tx * dir, nz = q.tz * dir, V = (t, yy) => { const v = t * h; return S.v(q.x - q.tz * v, yy, q.z + q.tx * v, nx, 0, nz, v, yy, 9, 0, 6, damped(q.x, q.z), 0.72); }; for (let t = 0; t < 4; t++) { const dip = (l) => y - 0.022 * (1 - l * l), A = V(LAT[t], dip(LAT[t])), B = V(LAT[t + 1], dip(LAT[t + 1])), Cq = V(LAT[t + 1], y0), Dq = V(LAT[t], y0); if (dir < 0) { S.tri(A, Cq, B); S.tri(A, Dq, Cq); } else { S.tri(A, B, Cq); S.tri(A, Cq, Dq); } } };
    const low = (s) => (own ? side(at(W, clamp(s, 0, W.len)), y) : y - 0.3);
    if (fa) face(a - (before ? 0.03 : 0), before ? before[2] - 0.03 : low(a), -1); if (fb) face(b + (after ? 0.03 : 0), after ? after[2] - 0.03 : low(b), 1);
  }
  void within;
  /* where the land under it is steeper than a body may walk (actors/actor.js, `WALK`), the land has no say: the flight alone is stood on */
  if (!own) { const steep = (s) => { const q = facing(W, s), H = Land.heightAt, e = 0.5; return hyp(H(q.x + e, q.z) - H(q.x - e, q.z), H(q.x, q.z + e) - H(q.x, q.z - e)) > 1.1; }; let a = -1;
    for (let s = 0; ; s += 0.5) { const on = s <= W.len && steep(s); if (on && a < 0) a = s; if (a >= 0 && (!on || s - a >= 3)) { const s0 = Math.max(0, a - 0.7), s1 = Math.min(W.len, s + 0.4), A = at(W, s0), B = at(W, s1), l = hyp(B.x - A.x, B.z - A.z); let lo = 1e9, hi = -1e9; for (let u = s0; u <= s1; u += 0.4) { const q = at(W, u); lo = Math.min(lo, Land.heightAt(q.x, q.z)); hi = Math.max(hi, ground(u)); } if (l > 0.2) zone.pit((A.x + B.x) / 2, (A.z + B.z) / 2, h, l / 2, Math.atan2(B.x - A.x, B.z - A.z), lo - 0.2).top = hi + 3; a = on ? s : -1; } if (s > W.len) break; } }
  /* solid under it where it stands clear of the land, to a little under the treads: nobody walks in at its side */
  if (!own) for (let s = 0.5; s < W.len; s += 1) { const q = facing(W, s), y = ground(s); if (y - Land.heightAt(q.x, q.z) > 0.7) zone.box(q.x, q.z, h - 0.05, 0.5, Math.atan2(q.tx, q.tz), y - 6, Math.min(ground(Math.max(0, s - 0.5)), ground(Math.min(W.len, s + 0.5))) - 0.45); }
  /* the floor: a slope through the treads' middles, along the line */
  const K = [[0, T[0][2]]]; for (const [a, b, y] of T) { if (b - a > 0.7) K.push([a + 0.3, y], [b - 0.3, y]); else K.push([(a + b) / 2, y]); } K.push([W.len, T[T.length - 1][2]]); K.sort((a, b) => a[0] - b[0]);
  const X = W.P.map((p) => p[0]), Z = W.P.map((p) => p[1]), x0 = Math.min(...X) - h, x1 = Math.max(...X) + h, z0 = Math.min(...Z) - h, z1 = Math.max(...Z) + h, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; let lx = NaN, lz = NaN, ly = 0, ok = false;
  const ask = (x, z) => { if (x === lx && z === lz) return; lx = x; lz = z; const [s, v] = along(W, cx + x, cz + z); ok = s >= 0 && s <= W.len && Math.abs(v) <= h; if (!ok) return; let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]]; ly = lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0] || 1), 0, 1)); };
  const f = zone.floor(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, 0, (x, z) => { ask(x, z); return ok ? ly : -1e9; }); f.in = (x, z) => { ask(x, z); return ok; };
  f.trouble = trouble; return f;
}

/* ---------------- how it looks ---------------- */
let mat = null;
function material() {
  if (mat) return mat;
  mat = lambert({ color: 0xffffff }, {
    key: 'coastpave', vpars: 'attribute vec4 aWay; attribute vec3 aKind; varying vec4 vWay; varying vec3 vK; varying vec3 vNp;', vnormal: 'vWay = aWay; vK = aKind; vNp = normal;',
    fpars: /* glsl */`varying vec4 vWay; varying vec3 vK; varying vec3 vNp; uniform sampler2D noiseTex; vec3 pSheen;
      /* blocks of a size, in rows: how deep in a joint (0 to 1), a number for each block, and how round its top lies */
      float phash(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float pebble(vec2 p) { p *= 26.0; vec2 c = floor(p), f = p - c; float d = 9.0, s = 0.5; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), q = mod(c + o, 512.0); vec2 e = o + vec2(phash(q), phash(q + 7.3)) - f; float l = dot(e, e); if (l < d) { d = l; s = phash(q + 3.1); } } return (0.25 + 0.75 * s) * (1.0 - 0.6 * smoothstep(0.08, 0.5, d)); }
      vec3 course(vec2 p, vec2 sz, float gap, float vary) { vec2 q = p / sz; float row = floor(q.y); q.x += texture2D(noiseTex, vec2(row * 0.137, 0.31)).g * 7.0; float c = floor(q.x), w = (texture2D(noiseTex, vec2(c * 0.071, row * 0.093)).b - 0.5) * vary; vec2 f = vec2(fract(q.x), fract(q.y)); f.x = clamp(f.x + w * f.x * (1.0 - f.x), 0.0, 1.0); vec2 d = min(f, 1.0 - f) * sz, fw = fwidth(p) * 0.7 + 0.0006; vec2 j = 1.0 - smoothstep(vec2(gap), vec2(gap) + fw + gap * 0.6, d); float near = 1.0 - smoothstep(0.35, 0.9, max(fw.x / sz.x, fw.y / sz.y)); return vec3(max(j.x, j.y) * near, texture2D(noiseTex, vec2(c * 0.0531 + 0.13, row * 0.0717)).a, mix(0.75, smoothstep(0.0, 0.42, min(d.x, d.y) / min(sz.x, sz.y)), near)); }`,
    fcolor: /* glsl */`{
      float k = floor(vK.x + 0.5), u = vWay.x, v = vWay.y, e = vWay.z, h = vWay.w, st = step(0.01, h), av = abs(v); vec2 wp = vWPos.xz;
      vec4 nA = texture2D(noiseTex, wp * 0.021), nB = texture2D(noiseTex, wp * 0.13), nC = texture2D(noiseTex, wp * 0.71); float grime = nA.r * 0.6 + nB.g * 0.4, wet = vK.y, close = 1.0 - smoothstep(14.0, 60.0, length(vWPos - cameraPosition));
      vec3 c; float shine = 0.0; float worn = st * (1.0 - smoothstep(h * 0.2, h * 0.75, av));
      if (k < 0.5) {
        float band = st * (1.0 - smoothstep(0.55, 0.57, e)); vec3 a = course(vec2(v, u), vec2(1.55, 0.86), 0.008, 0.5), b = course(vec2(u, e), vec2(1.2, 0.56), 0.008, 0.2); a = mix(a, b, band);
        c = mix(vec3(0.60, 0.505, 0.345), vec3(0.735, 0.645, 0.48), a.y) * (0.93 + 0.14 * nC.b); c = mix(c, vec3(0.75, 0.67, 0.515), worn * 0.45); c = mix(c, vec3(0.50, 0.40, 0.26), band * 0.55); c *= 1.0 - 0.38 * a.x; c *= 0.86 + 0.24 * grime; shine = 0.25 * worn;
      } else if (k < 1.5 || (k > 3.5 && k < 4.5 && e > 0.3)) {
        float gut = st * (1.0 - smoothstep(0.17, 0.19, av)) * step(k, 1.5), kerb = st * (1.0 - smoothstep(0.24, 0.26, h - av)); vec3 a = course(vec2(v, u), vec2(0.17, 0.125), 0.007, 0.7); if (gut > 0.0) a = course(vec2(u, v + 0.19), vec2(0.21, 0.19), 0.009, 0.4); if (kerb > 0.0) a = course(vec2(u, h - av), vec2(0.62, 0.25), 0.007, 0.4);
        c = mix(vec3(0.42, 0.285, 0.155), vec3(0.645, 0.495, 0.30), a.y); c = mix(c, vec3(0.50, 0.33, 0.215), step(0.72, a.y) * 0.5); c = mix(c, vec3(0.60, 0.52, 0.38), kerb * 0.6); c *= (0.78 + 0.3 * a.z) * (1.0 - 0.45 * a.x); c = mix(c, c * 1.13, worn * (1.0 - gut)); c *= mix(1.0, 0.62, gut); c *= 1.0 - 0.2 * st * step(k, 1.5) * (1.0 - smoothstep(0.17, 0.5, av)); c = mix(c, vec3(0.23, 0.245, 0.11), smoothstep(0.55, 0.8, nB.g) * a.x * 0.5 * (1.0 - worn)); c *= 0.84 + 0.28 * grime; shine = 0.4 * worn; 
      } else if (k < 2.5) {
        float band = st * (1.0 - smoothstep(0.2, 0.215, e)); vec3 b = course(vec2(u, e), vec2(0.8, 0.22), 0.008, 0.3); float gr = mix(0.5, pebble(wp), 1.0 - smoothstep(0.012, 0.035, length(fwidth(wp)))); gr = mix(gr, texture2D(noiseTex, mat2(0.8, 0.6, -0.6, 0.8) * wp * 0.37).b, 0.4);
        c = mix(vec3(0.47, 0.375, 0.235), vec3(0.76, 0.655, 0.475), smoothstep(0.15, 0.85, gr)); c *= 0.9 + 0.2 * grime; c = mix(c, c * 1.08, worn); c = mix(c, vec3(0.62, 0.53, 0.38) * (0.85 + 0.25 * b.y) * (1.0 - 0.4 * b.x), band);
      } else if (k < 3.5) {
        float cop = 1.0 - smoothstep(0.88, 0.9, e); vec3 a = course(st > 0.5 ? vec2(u, v) : vec2(u, v), vec2(1.9, 0.98), 0.011, 0.5), b = course(vec2(u + v, e), vec2(2.3, 0.9), 0.012, 0.3); a = mix(a, b, cop);
        c = mix(vec3(0.40, 0.325, 0.215), vec3(0.56, 0.47, 0.325), a.y) * (0.9 + 0.2 * nC.b); c = mix(c, vec3(0.60, 0.51, 0.365), cop * 0.5); c *= 1.0 - 0.45 * a.x; c *= 0.8 + 0.34 * grime;
        float iron = cop * smoothstep(0.62, 0.78, texture2D(noiseTex, vec2((u + v) * 0.19, e * 0.05)).r) * smoothstep(0.75, 0.1, e); c = mix(c, vec3(0.27, 0.125, 0.05), iron * 0.5); c *= 1.0 - 0.3 * cop * smoothstep(0.02, 0.0, abs(e - 0.42 - 0.05 * nB.r)) * close; shine = 0.35; wet = max(wet, 0.15);
      } else if (k < 5.5) {
        vec3 a = course(vec2(v, e), vec2(1.1, k > 4.5 ? 0.42 : 0.3), 0.007, 0.5); c = mix(vec3(0.58, 0.49, 0.335), vec3(0.70, 0.605, 0.44), a.y) * (0.9 + 0.2 * nC.b); c *= 1.0 - 0.38 * a.x; c = mix(c, c * 1.14, smoothstep(0.1, 0.02, e) * close); c *= 0.84 + 0.26 * grime; c = mix(c, c * 1.08, worn); shine = 0.3 * worn;
      } else { vec3 a = course(vec2(u, v), vec2(0.9, 0.36), 0.008, 0.5); c = mix(vec3(0.50, 0.42, 0.285), vec3(0.62, 0.53, 0.38), a.y) * (1.0 - 0.35 * a.x) * (0.86 + 0.26 * grime); }
      float w = clamp(max(wet * (0.45 + 0.9 * nB.g), uWet * 0.8), 0.0, 1.0); c *= vK.z * (1.0 - 0.42 * w); diffuseColor.rgb = c;
      vec3 V = normalize(cameraPosition - vWPos); float fr = pow(max(1.0 - max(V.y, 0.0), 0.0), 4.0); pSheen = uSkyColor * fr * (w * 0.26 + shine * 0.04) * step(0.5, vNp.y);
    }`,
    flight: 'outgoingLight += pSheen;',
  });
  mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2; return mat;
}
