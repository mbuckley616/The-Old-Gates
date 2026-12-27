/* global THREE */
/* The needle off the headland (Session 3714): a piece of the cliff the sea has left behind, drawn with the cliff's own rock
   (render/terrain.js, the ground a way's window is drawn with, which goes by a mesh's own shape and not by the land's).
   It is three pillars that lean on one another, split where they meet: the one you land on, level at `TOP`; a taller one
   behind it, broken off; and a low shoulder to the south. Each is laid in courses of its own (`pillar`), a block standing
   out here and gone there, with ledges, and only the first hangs out over the sea, and on one side. Solid as it is drawn:
   each course a ring of wedges. A ledge is stood on, and the next is three metres
   up at the least, which nothing climbs */
import { material } from '../render/terrain.js';
import { Mesher, SURF } from './kit.js';
import { rng, hash2 } from '../core/util.js';

export const TOP = 48;
const TAU = Math.PI * 2, LOW = -14, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* x and z from the needle's middle; r its half width at the sea and at its head; `hang` how far it stands out over the sea toward `to`,
   and from what height; `cracks` where it is split, in radians */
const PILLARS = [
  { id: 1, x: -1.5, z: 0.5, top: TOP, r: [12.2, 11.6], hang: 4.2, to: 2.5, from: 24, cracks: [3.7, 1.1], n: 96 },
  { id: 2, x: 6.2, z: -7.4, top: 57.5, r: [9.6, 6.4], hang: 0, to: 0, from: 0, cracks: [4.3], n: 72, broke: [-2.2, -0.9] },
  { id: 3, x: 5.4, z: 8.8, top: 33, r: [9.4, 6.2], hang: 0, to: 0, from: 0, cracks: [0.6], n: 72 },
];
/* the beds of the stone run through all three at the same heights, as they did when it was one cliff; so no ledge of one is a step up to a ledge of another */
const BEDS = (() => { const R = rng('coast:headland:needle:beds'), B = [LOW]; for (const to of [33, TOP, 57.5]) { const from = B[B.length - 1], n = Math.floor((to - from) / 4.1), w = Array.from({ length: n }, () => R.range(0.82, 1.2)), sum = w.reduce((p, q) => p + q, 0); let y = from; for (const k of w) B.push(+(y += k / sum * (to - from)).toFixed(2)); } return B; })();
function pillar(P, D) {
  const R = rng('coast:headland:needle:' + P.id), ph = [R() * TAU, R() * TAU, R() * TAU], C = BEDS.filter((y) => y <= P.top);
  const course = C.slice(1).map((_, i) => ({ out: R.range(-0.55, 0.55), n: 5 + Math.floor(R() * 5), at: R(), i })), at = (y) => { let c = 0; while (c < course.length - 1 && y >= C[c + 1]) c++; return c; };
  if (P.broke) P.broke.forEach((k, i) => { course[course.length - 1 - i].out = k; });   /* its head worn away in steps */
  /* how far out it stands, at an angle and a height */
  const rad = (a, y, c = at(y)) => {
    const t = (y - LOW) / (P.top - LOW), q = course[c], turn = ((a / TAU + q.at) % 1 + 1) % 1, k = Math.floor(turn * q.n), f = (y - C[c]) / (C[c + 1] - C[c]);
    let r = (P.r[0] + (P.r[1] - P.r[0]) * t) * (1 + 0.1 * Math.sin(2 * a + ph[0]) + 0.07 * Math.sin(3 * a + ph[1] + y * 0.02) + 0.035 * Math.sin(7 * a + ph[2])) + 1.8 * ss(6, -10, y) - 0.9 * ss(9, 1, Math.abs(y - 5));
    r += P.hang * ss(P.from, P.top - 6, y) * Math.max(0, Math.cos(a - P.to)) ** 1.5 - 1.6 * ss(P.from, P.top, y) * Math.max(0, -Math.cos(a - P.to)) * (P.hang ? 1 : 0);
    r += q.out + (hash2(k, c, P.id) - 0.5) * 1.2 - 0.28 * f;   /* a course, a block of it, and each leaning in a little */
    for (const e of P.cracks) { const d = Math.atan2(Math.sin(a - e - 0.13 * Math.sin(y * 0.23 + e)), Math.cos(a - e - 0.13 * Math.sin(y * 0.23 + e))) * r; r -= 1.7 * Math.exp(-((d / 0.75) ** 2)) * ss(-4, 12, y); }
    return r;
  };
  /* the skin: at each course's edge two rings, so that a ledge is level and the face under it sheer */
  const rings = []; for (let c = 0; c < course.length; c++) { const n = Math.max(2, Math.round((C[c + 1] - C[c]) / 1.2)); for (let i = 0; i <= n; i++) rings.push([C[c] + (C[c + 1] - C[c]) * (i === 0 ? 0.015 : i === n ? 0.985 : i / n), c]); }
  const base = D.p.length / 3, n = P.n; for (const [y, c] of rings) for (let j = 0; j < n; j++) { const a = j / n * TAU, r = rad(a, y, c); D.p.push(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r); }
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = base + i * n + j, b = base + i * n + (j + 1) % n; D.i.push(a, a + n, b, b, a + n, b + n); }
  /* its head, with corners of its own so that the brink is sharp */
  const last = course.length - 1, rim = (a, k = 1) => { const r = rad(a, P.top - 0.1, last) * k; return [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r]; }, cap = D.p.length / 3, K = [0.35, 0.7, 0.93, 1];
  D.p.push(P.x, P.top, P.z); for (const k of K) for (let j = 0; j < n; j++) { const q = rim(j / n * TAU, k); D.p.push(q[0], P.top - (k === 1 ? 0.12 : 0), q[1]); }
  for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; D.i.push(cap, cap + 1 + j2, cap + 1 + j); for (let k = 0; k + 1 < K.length; k++) { const a = cap + 1 + k * n + j, b = cap + 1 + k * n + j2; D.i.push(a, b, a + n, b, b + n, a + n); } }
  return { P, C, rad, rim, last };
}
const hull = (P) => { const Q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(Q), ...half(Q.reverse())]; };
/* each course a ring of wedges round a core, and each head the floor that is drawn */
function* solids(zone, N, q) {
  const n = 32, { P, C, rad } = q, X = N.x + P.x, Z = N.z + P.z; /* near the sea its foot spreads: there a course is cut into thinner rings */
  for (let c = 0; c + 1 < C.length; c++) { const cut = C[c] < 12 && C[c + 1] > -4 ? 4 : 2; for (let i = 0; i < cut; i++) { const y0 = C[c] + (C[c + 1] - C[c]) * i / cut, h = (C[c + 1] - C[c]) / cut, L = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; let r = 0; for (const f of [0.1, 0.5, 0.9]) r += rad(a, y0 + h * f, c) / 3; L.push([X + Math.cos(a) * r, Z + Math.sin(a) * r]); }
    for (let j = 0; j < n; j++) zone.prism([[X, Z], L[j], L[(j + 1) % n]], y0, y0 + h - 0.02);
    /* and a core a stride inside them, of one piece: one pressed into the seam of two pillars was handed from wedge to wedge round the inside of the rock and fell down through it */
    zone.prism(hull(L.map(([x, z]) => { const d = Math.hypot(x - X, z - Z), k = (d - 0.9) / d; return [X + (x - X) * k, Z + (z - Z) * k]; })), y0, y0 + h - 0.02); } }
  /* every course's top is a floor, so that one who comes down on a ledge stands on it as it is drawn: in strips half a metre
     wide, each as long as the stone under it, and only what the course above leaves bare. The outlines are read once */
  const H = 0.25, K = 256, ringOf = (y, c) => Array.from({ length: K }, (_, j) => rad(j / K * TAU, y, c)), most = (L) => Math.max(...L);
  for (let c = 1; c < C.length; c++) { const y = C[c]; if (y < -4) continue; if (!(c & 3)) yield; const A = ringOf(y - 0.05, c - 1), B = c < C.length - 1 ? ringOf(y + 0.05, c) : null, R = Math.ceil(most(A) / 0.5) * 0.5;
    const is = (x, z) => { const d = Math.hypot(x, z), k = Math.round((Math.atan2(z, x) / TAU + 1) * K) % K; return d < A[k] - 0.15 && (!B || d > B[k] - 0.7); };
    for (let z = -R; z <= R; z += H * 2) { let x0 = null; for (let x = -R; x <= R + 0.2; x += 0.15) { const on = is(x, z - H * 0.8) && is(x, z + H * 0.8); if (on && x0 === null) x0 = x; if (!on && x0 !== null) { if (x - x0 > 0.2) zone.floor(X + (x0 + x - 0.15) / 2, Z + z, (x - 0.15 - x0) / 2 + 0.05, H + 0.01, 0, y); x0 = null; } } } }
}

export function* buildNeedle(g, zone, N, def) {
  const D = { p: [], i: [] }, Q = PILLARS.map((P) => pillar(P, D)), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(D.p, 3)); geo.setAttribute('worn', new THREE.Float32BufferAttribute(new Float32Array(D.p.length / 3), 1)); geo.setIndex(D.i); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const m = material(true, def, true); m.defines.SCARP = 1; const rock = new THREE.Mesh(geo, m); rock.position.set(N.x, 0, N.z); rock.name = 'coast:headland:needle'; rock.castShadow = rock.receiveShadow = true; g.add(rock);
  yield; for (const q of Q) { yield* solids(zone, N, q); yield; }
  /* what lives on it: grass and thrift on the heads and wherever a course stands out; gulls sitting; blocks awash at its foot */
  const M = new Mesher(3714), R = rng('coast:headland:needle:green'), S = SURF.cloth, inside = (q, x, z, k) => { const dx = x - q.P.x, dz = z - q.P.z, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) < q.rad(a, q.P.top - 0.1, q.last) * k; };
  const tuft = (x, y, z, s, pink) => { M.at(N.x + x, y, N.z + z, R() * 3).ink(pink ? 0xcf90a6 : [0x66793f, 0x73844a, 0x5a7038][Math.floor(R() * 3)], S, 0.2); for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(), l = s * R.range(0.6, 1.2), dx = Math.cos(a), dz = Math.sin(a), A = [dx * 0.1 - dz * 0.06, 0, dz * 0.1 + dx * 0.06], B = [dx * 0.1 + dz * 0.06, 0, dz * 0.1 - dx * 0.06], T = [dx * l * 0.5, l, dz * l * 0.5]; M.tri(A, B, T, 0.6, 0.6, 1.1).tri(B, A, T, 0.6, 0.6, 1.1); } };
  const gull = (x, y, z, yaw) => { M.at(N.x + x, y, N.z + z, yaw).ink(0xe9e8e2, SURF.plaster, 0.04).box(0, 0.16, 0, 0.09, 0.09, 0.2).box(0, 0.32, 0.16, 0.055, 0.06, 0.07).ink(0x9aa0a6, SURF.plaster, 0.04).box(0, 0.22, -0.06, 0.1, 0.06, 0.22).ink(0xd9a13a, SURF.plaster, 0).box(0, 0.31, 0.26, 0.02, 0.02, 0.05); };
  Q.forEach((q, i) => {
    for (let k = 0, n = [130, 45, 50][i]; k < n; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.94, p = q.rim(a, r); if (i === 0 && inside(Q[1], p[0], p[1], 1.05)) continue; tuft(p[0], q.P.top, p[1], R.range(0.2, 0.55), k % 4 === 0); }
    for (let c = 4; c < q.last; c++) for (let j = 0; j < 40; j++) { const a = R() * TAU, y = q.C[c + 1], lo = q.rad(a, y - 0.2, c), hi = q.rad(a, y + 0.2, c + 1); if (y < 7 || lo - hi < 0.4) continue; const r = (lo + hi) / 2, x = q.P.x + Math.cos(a) * r, z = q.P.z + Math.sin(a) * r; if (Q.some((o) => o !== q && o.P.top > y && inside(o, x, z, 1.02))) continue; if (R() < 0.13) gull(x, y, z, R() * TAU); else tuft(x, y, z, R.range(0.3, 0.8), R() < 0.2); }
  });
  for (let k = 0; k < 4; k++) { const p = Q[1].rim(k * 1.7 + 0.4, 0.8); gull(p[0], Q[1].P.top, p[1], k * 2); }
  const GREY = [0x6f6b61, 0x77736a, 0x67645c]; for (let i = 0; i < 8; i++) { const a = i * 0.8 + R.range(-0.2, 0.2), r = R.range(20.5, 25), s = R.range(1.1, 2.4), x = N.x + Math.cos(a) * r, z = N.z + Math.sin(a) * r, yaw = R.range(0, 3), t = R.range(0.2, 1.3), hx = s * R.range(1, 1.4); M.at(x, 0, z, yaw).ink(GREY[i % 3], SURF.block, 0.1).box(0, t - 4, 0, hx, 4, s, 0, 0.5); zone.box(x, z, hx, s, yaw, -8, t - 0.02); zone.floor(x, z, hx, s, yaw, t); }
  yield; const G = M.mesh('coast:headland:needle:green'); g.add(G);
  return { id: 'coast:headland:needle', x: N.x - 3.2, z: N.z + 3.4, yaw: 1.05, reach: 3 };
}
