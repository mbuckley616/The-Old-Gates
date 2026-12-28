// The blue ice (Session 3819; docs/regions/the-sea.md, the seventh of its places): a mountain of ice adrift by the Mark, and a hall inside it. This is its shape;
// what goes on in it is world/seaice-live.js, and how ice is drawn render/icewall.js.
//   Everything is in its own numbers: x along it, z out toward the lee (where one lands), y = 0 the sea; `TURN` sets it in the world (`out`, `into`).
// It is one sum, `ice(x, y, z)`: how deep in the ice a place is, in metres, under 0 in the air. The mountain is a few great blocks cut by planes; the hall and the
// way to it are taken out of them (`hollow`). The sum is asked on two grids, a coarse one for the outside and a finer for what is walked in, and a surface is laid
// through each where it is nothing (`skin`). The ground one stands on is read from the same sum (`iceAt`), so what is seen is what is stood on.
//   A corner of the surface also carries how much ice lies between it and the sky each of seven ways (`WAYS7`), and that is how the hall is lit: by
// what of the day comes through.
// Every size is a first guess.
import { clamp, fbm, lerp, smooth } from '../core/util.js';

export const TURN = Math.atan2(0.8, 0.6), CT = 0.6, ST = 0.8;
export const out = (x, z) => [x * CT + z * ST, -x * ST + z * CT], into = (X, Z) => [X * CT - Z * ST, X * ST + Z * CT];
/* the hall: its middle, half its length and depth, its floor, how high its vault is over that; the shelf's top; where a ship lies */
export const HALL = { x: 0, z: -14, hx: 43, hz: 27, floor: 3, high: 37, shelf: 1.9, pool: 11, moor: [2, 78], reach: 128 };
/* the way in: its middle line [x, z, the floor, half its width, its height] */
export const WAY = [[-7, 74, 1.9, 8, 26], [-8, 56, 1.9, 4.6, 19], [-10, 44, 2.1, 3.6, 16], [-13, 36, 3.2, 2.7, 10], [-6, 28, 4.6, 2.4, 7], [3, 22, 5.6, 2.5, 6.4], [6, 13, 5.6, 3.4, 8], [4, 5, 4.2, 5, 12], [2, -2, 3, 6, 14]];
/* the niche somebody dug in the far wall, and the banks that go up at the hall's end to the chest */
export const NICHE = { x: -3, z0: -46.5, z1: -36, hx: 2.3, high: 3.1 }, STEPS = { x: 23, step: 3.4, up: 1, n: 4 };
export const CHEST = { x: 36.4, z: -13.5 };

const block = (cx, cz, h, gx, gz, planes) => ({ cx, cz, h, gx, gz, p: planes.map(([a, r, lean]) => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), r, lean]) });
/* each: its middle, its top at the middle and how that tilts, and the planes that cut it: [bearing, metres out at the sea, how much it leans in a metre up] */
const BLOCKS = [
  block(0, -8, 53, 0.13, -0.05, [[8, 101, 0.34], [48, 86, 0.2], [90, 59, 0.09], [128, 84, 0.24], [176, 102, 0.42], [222, 88, 0.3], [268, 56, 0.17], [318, 82, 0.26]]),
  block(63, -16, 112, 0.5, 0.9, [[0, 40, 0.3], [62, 34, 0.26], [125, 38, 0.34], [185, 36, 0.24], [246, 36, 0.3], [305, 38, 0.28]]),
  block(-70, -12, 74, -0.7, 0.3, [[20, 30, 0.2], [80, 38, 0.36], [150, 32, 0.3], [210, 34, 0.3], [275, 36, 0.32], [330, 34, 0.24]]),
  block(-14, -44, 86, 0.5, -0.4, [[10, 32, 0.34], [85, 17, 0.12], [170, 30, 0.3], [265, 21, 0.16]]),
  block(94, 14, 27, -0.2, 0.35, [[10, 24, 0.3], [80, 30, 0.4], [160, 28, 0.2], [250, 30, 0.3], [310, 24, 0.24]]),
];
const SHELF = [-40, 32, 44, 73];
export function mountain(x, y, z) {
  let d = -1e9; for (const b of BLOCKS) { const u = x - b.cx, v = z - b.cz; let e = b.h + b.gx * u + b.gz * v - y; for (const p of b.p) { const q = p[2] - p[0] * u - p[1] * v - p[3] * Math.max(0, y) + (y < -3 ? 0.9 * (-3 - y) : 0); if (q < e) e = q; } if (e > d) d = e; }
  if (d > -14 && d < 26) {
    const f = fbm(x * 0.05 + y * 0.02, z * 0.05 - y * 0.023, 2, 71); d += fbm(x * 0.021, z * 0.021 + y * 0.012, 2, 23) * 6 + 3.6 * (Math.abs(((f * 2.6 + x * 0.03 + 40) % 1) - 0.5) * 2 - 0.5) + 0.7 * Math.sin(y * 0.8 + x * 0.09 - z * 0.05);   /* broken off in slabs, not melted */
    d -= 5.5 * Math.exp(-(((y - 0.9) / 2) ** 2)) * (1 - (z > 36 ? smooth(-46, -38, x) * smooth(38, 30, x) : 0));   /* the sea has cut in under it, but not over the shelf */
  }
  /* the shelf in the lee: a tongue of it, flat, that goes under the water at its near end */
  const top = HALL.shelf + 0.05 - 2.9 * smooth(-22, -40, x), e = Math.min(top - y, x - SHELF[0], SHELF[1] - x + (z - 60) * -0.4, z - SHELF[2] + 8, SHELF[3] - z + fbm(x * 0.09, 3, 3, 8) * 2.2 + x * 0.03);
  return Math.max(d, e);
}
/* the floor of what is hollow */
const seg = (x, z) => { let b = 1e9, o = null; for (let i = 1; i < WAY.length; i++) { const p = WAY[i - 1], q = WAY[i], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t), w = lerp(p[3], q[3], t); if (d - w < b) { b = d - w; o = [d, w, lerp(p[2], q[2], t), lerp(p[4], q[4], t)]; } } return o; };
const rim = (x, z) => { const u = (x - HALL.x) / HALL.hx, v = (z - HALL.z) / HALL.hz; return Math.pow(Math.abs(u) ** 2.4 + Math.abs(v) ** 2.4, 1 / 2.4) * (1 - 0.09 * fbm(x * 0.05, z * 0.05, 2, 33)); };
const hallFloor = (x, z) => { const r = Math.hypot(x, z - HALL.z), u = clamp((x - STEPS.x) / STEPS.step + 1, 0, STEPS.n), s = (Math.floor(u) + smooth(0.5, 1, u - Math.floor(u))) * STEPS.up * smooth(-2, -5, z); return HALL.floor + smooth(HALL.pool, HALL.pool + 9, r) * (0.35 + 0.35 * fbm(x * 0.13, z * 0.13, 3, 12)) + s; };
export function floorOf(x, z) { const q = seg(x, z), h = hallFloor(x, z); if (rim(x, z) > 1) return z < -30 ? HALL.floor + 0.35 : q[2]; const k = smooth(1.5, -1.5, q[0] - q[1]) * smooth(-6, 1, z); return Math.max(h, lerp(h, q[2], k)); }
/* the pillars that hold the vault: [x, z, how thick at the waist] */
export const PILLARS = [[-25, -6, 1.7], [20, -1.5, 1.5], [-31, -25, 1.3], [16, -31, 1.2]];
/* metres within what is hollow; under 0 in the ice */
export function hollow(x, y, z) {
  if (z > 78 || x < -48 || x > 48 || z < -48) return -9; let c = -9; const r = rim(x, z);
  if (r < 1.12) {
    const s = 1 - clamp(r, 0, 1) ** 2.6, n = fbm(x * 0.07 + 9, z * 0.07, 3, 44), a = Math.atan2(z - HALL.z, x), fold = Math.abs(Math.sin(a * 11 + fbm(x * 0.05, z * 0.05 + y * 0.03, 2, 61) * 5)),   /* its walls stand in folds, as a curtain does */
      top = HALL.floor + HALL.high * Math.pow(Math.max(0, s), 0.62) * (1 + n * 0.3) + 2.5; c = Math.min((1 - r) * 24 + fbm(x * 0.12 + y * 0.09, z * 0.12 - y * 0.11, 2, 19) * 2 - 2.6 * fold * smooth(3, 9, y), (top - y - fold * 2.4) * 0.8);
    const k = Math.abs(x - 7 - (z - HALL.z) * 0.42 + Math.sin(z * 0.23) * 1.6); c = Math.max(c, Math.min((1.5 - 0.035 * Math.max(0, y - 30)) - k, 46.5 - y, (0.86 - r) * 24));   /* the crack in the vault, that goes nearly to the sky */
    for (const [px, pz, w] of PILLARS) { const h = clamp((y - 3) / 34, 0, 1); c = Math.min(c, Math.hypot(x - px, z - pz) - w - 7 * Math.pow(Math.abs(h * 2 - 0.9), 3.5) - fbm(y * 0.2, px, 2, 3) * 0.8); }
  }
  const q = seg(x, z), up = y - q[2], t = clamp(up / q[3], 0, 1.3), wide = q[1] * (up < 1.6 ? 1 : 1 - 0.75 * t * t + (q[3] > 12 ? 0 : 0.1)); c = Math.max(c, Math.min(wide - q[0] + fbm(x * 0.2 + y * 0.17, z * 0.2, 2, 27) * 0.9, q[3] - up));
  if (Math.abs(x - NICHE.x) < 5 && z < -30) c = Math.max(c, Math.min(NICHE.hx - Math.abs(x - NICHE.x), z - NICHE.z0, NICHE.z1 + 4 - z, HALL.floor + 0.35 + NICHE.high - y));
  return Math.min(c, y - floorOf(x, z));
}
export const ice = (x, y, z) => Math.min(mountain(x, y, z), -hollow(x, y, z));

/* ---------------- a grid of the sum, and the skin through it ---------------- */
function* gridOf(f, x0, y0, z0, nx, ny, nz, c) { const D = new Float32Array(nx * ny * nz); for (let k = 0, n = 0; k < nz; k++) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) D[n] = f(x0 + i * c, y0 + j * c, z0 + k * c); yield; } return { D, x0, y0, z0, nx, ny, nz, c }; }
const tap = (g, x, y, z) => { const u = clamp((x - g.x0) / g.c, 0, g.nx - 1.001), v = clamp((y - g.y0) / g.c, 0, g.ny - 1.001), w = clamp((z - g.z0) / g.c, 0, g.nz - 1.001), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, e = w - k, n = (k * g.ny + j) * g.nx + i, D = g.D, X = g.nx, Y = g.nx * g.ny; return lerp(lerp(lerp(D[n], D[n + 1], a), lerp(D[n + X], D[n + X + 1], a), b), lerp(lerp(D[n + Y], D[n + Y + 1], a), lerp(D[n + Y + X], D[n + Y + X + 1], a), b), e); };
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
/* seven ways, in the world: straight up, and six round it, low */
export const LOW = 0.36, WAYS7 = [[0, 1, 0], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3, r = Math.sqrt(1 - LOW * LOW), [x, z] = into(Math.cos(a) * r, Math.sin(a) * r); return [x, LOW, z]; })];
/* `keep(x, y, z)`: whether a cell is of this skin at all; `thick`: the grid the ice is measured in */
function* skin(g, keep, thick, depth) {
  const { D, nx, ny, nz, c } = g, V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], X = nx, Y = nx * ny, O = [0, 1, X, X + 1, Y, Y + 1, Y + X, Y + X + 1], q = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = k * Y + j * X + i; let m = 0; for (let e = 0; e < 8; e++) { q[e] = D[n + O[e]]; if (q[e] > 0) m |= 1 << e; } if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, w = 0; for (const [a, b] of EDGE) { if ((q[a] > 0) === (q[b] > 0)) continue; const t = q[a] / (q[a] - q[b]); sx += lerp(a & 1, b & 1, t); sy += lerp((a >> 1) & 1, (b >> 1) & 1, t); sz += lerp(a >> 2, b >> 2, t); w++; }
    const x = g.x0 + (i + sx / w) * c, y = g.y0 + (j + sy / w) * c, z = g.z0 + (k + sz / w) * c; if (!keep(x, y, z)) continue; V[n] = P.length / 3; P.push(x, y, z);
  } yield; }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const n = k * Y + j * X + i, s = D[n] > 0; for (const [a, b, e] of [[1, X, Y], [X, Y, 1], [Y, 1, X]]) { if ((D[n + a] > 0) === s) continue; const p = V[n - b - e], r = V[n - e], t = V[n], u = V[n - b]; if (p < 0 || r < 0 || t < 0 || u < 0) continue; if (s) I.push(p, r, t, p, t, u); else I.push(p, t, r, p, u, t); } }
  yield; const N = new Float32Array(P.length), A = new Float32Array(P.length / 3 * 4), B = new Float32Array(P.length / 3 * 4), h = c * 0.7;
  for (let v = 0, m = P.length / 3; v < m; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let a = tap(g, x - h, y, z) - tap(g, x + h, y, z), b = tap(g, x, y - h, z) - tap(g, x, y + h, z), e = tap(g, x, y, z - h) - tap(g, x, y, z + h); const l = Math.hypot(a, b, e) || 1; a /= l; b /= l; e /= l; N[v * 3] = a; N[v * 3 + 1] = b; N[v * 3 + 2] = e;
    for (let w = 0; w < 7; w++) { const q7 = WAYS7[w]; let t = 0; for (let s = 1.2; s < 74; s += 3) { const X3 = x + a * 0.6 + q7[0] * s, Y3 = y + b * 0.6 + q7[1] * s, Z3 = z + e * 0.6 + q7[2] * s; if (Y3 > 112) break; if (thick(X3, Y3, Z3) > 0) t += 3; } if (w < 4) A[v * 4 + w] = t; else B[v * 4 + w - 4] = t; }
    B[v * 4 + 3] = clamp(0.5 - (tap(g, x + a * 4, y + b * 4, z + e * 4) + 4) / 8, 0, 1);   /* how shut in it is: 0.5 on a flat face, less on an edge, more in a cleft */
    if (v % 260 === 0) yield;
  }
  const M = new Float32Array(P.length / 3); for (let v = 0; v < M.length; v++) M[v] = depth ? mountain(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) : 0;
  const G3 = new THREE.BufferGeometry(); G3.setAttribute('aM', new THREE.BufferAttribute(M, 1)); G3.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G3.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G3.setAttribute('aTa', new THREE.BufferAttribute(A, 4)); G3.setAttribute('aTb', new THREE.BufferAttribute(B, 4)); G3.setIndex(I); G3.computeBoundingSphere(); G3.computeBoundingBox(); return G3;
}
/* the two skins and the ground, worked out a little at a time: { shell, lip, inside, H, F } */
export const MADE = { shell: null, lip: null, inside: null, H: null, F: null };
const HC = 3, HX = -132, HZ = -84, FC = 0.75, FX = -46.5, FZ = -47.25, FN = 126, FM = 163;
export function* makeIce() {
  const big = yield* gridOf(mountain, -132, -10, -84, 89, 45, 56, 3), near = yield* gridOf(ice, -51, -1.5, -51, 69, 35, 86, 1.5), thick = (x, y, z) => (x > -49 && x < 49 && z > -49 && z < 75 && y > -1 && y < 49 ? tap(near, x, y, z) : tap(big, x, y, z));
  /* the outside is whole but for the face one lands at, where the inside's finer skin takes over */
  const mouth = (x, y, z, e = 0) => x > -48 + e && x < 48 - e && z > 34 + e && y > -1.4 + e * 0.5 && y < 48 - e; MADE.shell = yield* skin(big, (x, y, z) => !mouth(x, y, z, 5), thick);
  MADE.lip = yield* skin(near, (x, y, z) => mouth(x, y, z) && mountain(x, y, z) < 14, thick, true);
  MADE.inside = yield* skin(near, (x, y, z) => mountain(x, y, z) > -1.5, thick, true);   /* (the two overlap widely, and which is seen is asked a pixel at a time, `EDGE` in render/icewall.js: where the mountain breaks off in a step, a face with a corner on either side of a narrow overlap was in neither, and the sea was seen through it; Session 3846) */
  const { D, nx, ny, nz, c } = big; MADE.H = new Float32Array(nx * nz); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let h = -26; for (let j = ny - 2; j >= 0; j--) { const a = D[(k * ny + j) * nx + i], b = D[(k * ny + j + 1) * nx + i]; if (a > 0) { h = -10 + (j + (b < 0 ? a / (a - b) : 1)) * c; break; } } MADE.H[k * nx + i] = h; }
  /* the floor's height as it is drawn: a mesh of a metre and a half takes the edge off a ledge, and the feet go by what is seen */
  const drawn = (x, z, f) => { let a = tap(near, x, f - 1.5, z); for (let y = f - 1.5; y < f + 1.6; y += 0.25) { const b = tap(near, x, y + 0.25, z); if (a > 0 && b <= 0) return y + 0.25 * a / (a - b); a = b; } return f; };
  /* where one walks within: the floor, or -99 where it is wall */
  const F = MADE.F = new Float32Array(FN * FM); for (let k = 0; k < FM; k++) { for (let i = 0; i < FN; i++) { const x = FX + i * FC, z = FZ + k * FC, f = floorOf(x, z); F[k * FN + i] = hollow(x, f + 1, z) > 0.25 && mountain(x, f - 0.5, z) > 0 ? drawn(x, z, f) : -99; } yield; }
}
const topAt = (x, z) => { const u = (x - HX) / HC, v = (z - HZ) / HC, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= 88 || j >= 55) return -26; const a = u - i, b = v - j, H = MADE.H, k = j * 89 + i; return lerp(lerp(H[k], H[k + 1], a), lerp(H[k + 89], H[k + 90], a), b); };
/* on the shelf the sum itself is asked: its edge is what one steps from, and what a ship lies against */
const shelf = (x, z) => { const e = Math.min(x - SHELF[0], SHELF[1] - x + (z - 60) * -0.4, SHELF[3] - z + fbm(x * 0.09, 3, 3, 8) * 2.2 + x * 0.03); return z > SHELF[2] && e > 0 ? HALL.shelf + 0.05 - 2.9 * smooth(-22, -40, x) : -26; };
/* the ground at a place of its own numbers: the floor within, or the ice's top; -26 where there is none */
export function iceAt(x, z) {
  if (!MADE.F || x < -131 || x > 131 || z < -83 || z > 82) return -26; const u = (x - FX) / FC, v = (z - FZ) / FC, i = Math.floor(u), j = Math.floor(v);
  const lie = z > 47 ? mountain(x, 3.4, z) > 0 : true, h = lie ? Math.max(topAt(x, z), z > 44 ? shelf(x, z) : -26) : shelf(x, z);
  if (i < 0 || j < 0 || i >= FN - 1 || j >= FM - 1) return h; const F = MADE.F, k = j * FN + i, a = u - i, b = v - j, q = [F[k], F[k + 1], F[k + FN], F[k + FN + 1]], w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b]; let s = 0, g = 0; for (let n = 0; n < 4; n++) if (q[n] > -90) { s += w[n]; g += q[n] * w[n]; } if (s <= 0) return h; const fl = g / s;
  return s > 0.5 ? fl : lie ? Math.max(h, fl + 14) : h;
}
/* whether a place is within: under the vault, or in the way to it */
export const within = (x, y, z) => x > -47 && x < 47 && z > -48 && z < 47 && y > 1 && y < 46 && MADE.F !== null && hollow(x, y + 1, z) > 0;
