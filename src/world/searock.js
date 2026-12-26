/* global THREE */
// A rock in the sea with a way through it, under water (Session 3614): the place of the diving test, there on that test's
// links alone (game/diving.js; the world's flag `dive`). It stands on the vale's sea bed south-east of the bay, 880 m
// east and 665 m south, where the bed lies fifteen to twenty-one metres down and no boat goes. The land is not touched.
//
// The rock is a field: at every point of a grid, about how far it is to the rock's skin, over 0 in the open and under 0
// in the rock (`rockAt`). It is drawn from that field, once, and it stops a body by the same field (`Zone.rock`,
// world/collide.js), so what is drawn is what is solid, roof and wall and floor alike. A shape made of a few blobs is cut
// by the way through (`WAY`): in by a mouth low on its south side, round inside it by the east and the north, a chimney
// half way whose top holds air (`POCKET`), on round by the west, and up into a hollow with a beach (`HOLLOW`).
//
// Every number is a first guess. Heights are the world's: the sea's top is y 0.
import { clamp, lerp } from '../core/util.js';

export const AT = { x: 880, z: 665 };
/* everything below is in the rock's own plan, metres from AT: x east, z south */
const ring = (deg, r = 17) => [Math.sin(deg * Math.PI / 180) * r, Math.cos(deg * Math.PI / 180) * r];
const w = (deg, y, rad, r = 17) => { const [x, z] = ring(deg, r); return [x, y, z, rad]; };
/* the way: its middle line and how wide it is there (the radius) */
export const WAY = [w(33, -15, 2.9, 30), w(36, -14.8, 2.4, 25.5), w(40, -14.4, 2.1, 21), w(52, -13.6, 1.9), w(70, -12.8, 1.9), w(88, -12.6, 1.75), w(105, -13.2, 1.6), w(122, -13.6, 1.75), w(140, -13, 1.95), w(155, -12.2, 2.3),
  w(172, -12.6, 2.1), w(190, -13, 1.75), w(208, -12.6, 1.6), w(226, -11.9, 1.75), w(244, -11.2, 1.9), w(262, -10.4, 1.9), w(280, -9.4, 1.9, 16), w(292, -8.2, 2.0, 12.5), [-7.4, -6.6, 3.4, 2.2], [-4.2, -4, 1.4, 2.4]];
export const POCKET = { x: ring(157)[0], z: ring(157)[1], r: 1.75, top: 2.1, bx: ring(157, 15.2)[0], bz: ring(157, 15.2)[1], br: 2.9 };   /* the chimney over the way's middle: open water up to y 0, and air over it */
export const HOLLOW = { x: 1.2, y: 1.4, z: 0, rx: 8.6, ry: 7.2, rz: 8 };
const beach = (x) => Math.min(0.75, -2.1 + 0.52 * x);                              /* the hollow's floor: deep on its west, dry on its east */
export const LEDGE = { x: -5, z: 25.5, flat: 4, wide: 9, top: 1.0 };               /* where the test begins: a shelf outside, on the south, whose sides run down into the water */

// ---- the field
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, t = z - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); t = t * t * (3 - 2 * t);
  const e = (a, b, c) => hash(xi + a, yi + b, zi + c);
  return lerp(lerp(lerp(e(0, 0, 0), e(1, 0, 0), u), lerp(e(0, 1, 0), e(1, 1, 0), u), v), lerp(lerp(e(0, 0, 1), e(1, 0, 1), u), lerp(e(0, 1, 1), e(1, 1, 1), u), v), t) * 2 - 1;
}
const BLOBS = [[0, -13, 0, 25.5, 24, 25.5], [-5, 1, -3, 14, 15, 13], [9, 0, -7, 12, 11, 12], [6, -2, 8, 12, 9, 11], [-13, -16, 8, 14, 12, 13]];
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
function outer(x, y, z) {
  let d = 1e9;
  for (const [bx, by, bz, rx, ry, rz] of BLOBS) { const k = Math.hypot((x - bx) / rx, (y - by) / ry, (z - bz) / rz); d = smin(d, (k - 1) * Math.min(rx, ry, rz), 3); }
  d += noise(x * 0.11, y * 0.16, z * 0.11) * 2.2 + noise(x * 0.31 + 9, y * 0.42, z * 0.31) * 0.8;
  /* the shelf, level where you stand and running down into the water round it */
  const L = LEDGE, q = Math.hypot(x - L.x, z - L.z), s = Math.max((y - (L.top - 0.66 * Math.max(0, q - L.flat))) * 0.83, q - L.wide - Math.max(0, -y) * 0.08);
  /* and nothing of the rock hangs over it */
  if (y > L.top - 0.4) d = Math.max(d, Math.min(9, 7.2 - q));
  return Math.min(d, s);
}
function hollow(x, y, z) {
  /* how far outside the way through a point is */
  let d = 1e9;
  for (let i = 0; i + 1 < WAY.length; i++) {
    const a = WAY[i], b = WAY[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], t = clamp(((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez), 0, 1);
    d = Math.min(d, Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t, z - a[2] - ez * t) - lerp(a[3], b[3], t));
  }
  const P = POCKET, py = clamp(y, -11, P.top - P.r); d = smin(d, Math.hypot(x - P.x, y - py, z - P.z) - P.r - 0.25 * Math.max(0, -y / 11), 0.8);
  /* over the water it opens into a bell, leaning in to the middle of the rock where there is most of it: room for the eye behind you */
  d = smin(d, Math.max(Math.hypot(x - P.bx, (y - 0.1) * (y > 0.1 ? 0.95 : 1.5), z - P.bz) - P.br, -2 - y), 0.5);
  const H = HOLLOW, k = Math.hypot((x - H.x) / H.rx, (y - H.y) / H.ry, (z - H.z) / H.rz), cave = Math.max((k - 1) * H.ry, (beach(x) - y) * 0.88);
  d = Math.min(d, cave);
  return d + (d > -1.2 && d < 1.5 ? noise(x * 0.55, y * 0.55, z * 0.55 + 40) * 0.28 : 0);
}

/* the grid: `S` metres a square */
const S = 0.75, X0 = -34.5, Y0 = -26.25, Z0 = -33, NX = 93, NY = 62, NZ = 93, FAR = 3;
let F = null, G_ = null;
function make() {
  F = new Float32Array(NX * NY * NZ);
  for (let k = 0, o = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++, o++) {
    const x = X0 + i * S, y = Y0 + j * S, z = Z0 + k * S, d = outer(x, y, z);
    F[o] = d > FAR ? FAR : clamp(Math.max(d, -hollow(x, y, z)), -FAR, FAR);
  }
}
/* how far the rock's skin is from a place of the world: over 0 in the open, under 0 in the rock, FAR and no more */
export function rockAt(wx, y, wz) {
  const x = (wx - AT.x - X0) / S, v = (y - Y0) / S, z = (wz - AT.z - Z0) / S;
  if (!(x >= 0 && v >= 0 && z >= 0 && x < NX - 1 && v < NY - 1 && z < NZ - 1)) return FAR;
  const i = x | 0, j = v | 0, k = z | 0, a = x - i, b = v - j, c = z - k, o = (k * NY + j) * NX + i, n = NX, m = NX * NY;
  const f = (q) => (F[q] * (1 - a) + F[q + 1] * a) * (1 - b) + (F[q + n] * (1 - a) + F[q + n + 1] * a) * b;
  return f(o) * (1 - c) + f(o + m) * c;
}
const N = { x: 0, y: 1, z: 0, k: 1 };
/* which way is out of the rock there, and how fast the field grows that way */
export function rockOut(x, y, z, e = 0.35) { const a = rockAt(x + e, y, z) - rockAt(x - e, y, z), b = rockAt(x, y + e, z) - rockAt(x, y - e, z), c = rockAt(x, y, z + e) - rockAt(x, y, z - e), l = Math.hypot(a, b, c) || 1e-6; N.x = a / l; N.y = b / l; N.z = c / l; N.k = clamp(l / (2 * e), 0.35, 1.5); return N; }

/* what a zone asks of a rock that is a field (`Zone.rock`, world/collide.js) */
const near = (x, z) => x > AT.x + X0 && x < AT.x + X0 + (NX - 1) * S && z > AT.z + Z0 && z < AT.z + Z0 + (NZ - 1) * S, TOP = Y0 + (NY - 1) * S;
export const ROCK = {
  /* the highest of the rock at or under `feet` (and a step over them), if it is over `g` */
  ground(x, z, feet, g) {
    if (!near(x, z)) return g;
    let y = Math.min(feet + 0.65, TOP), was = rockAt(x, y, z), open = was > 0; const low = Math.max(g, Y0);
    while (y > low) { const n = Math.max(low, y - 0.25), d = rockAt(x, n, z); if (open && d <= 0) return Math.max(g, n + (y - n) * (d / (d - was))); if (d > 0) open = true; y = n; was = d; if (n === low) break; }
    return g;
  },
  /* a standing body put out of the rock's walls, level: what is under the knees is stepped on, what is overhead is a roof */
  push(p, r, feet, height) {
    if (!near(p.x, p.z)) return false; let hit = false;
    for (let h = 0.55; h <= height; h += 0.4) {
      const d = rockAt(p.x, feet + h, p.z); if (d >= r) continue; const n = rockOut(p.x, feet + h, p.z), l = Math.hypot(n.x, n.z); if (l < 0.35) continue;
      const k = Math.min(0.5, (r - d) / (n.k * l)); p.x += n.x / l * k; p.z += n.z / l * k; hit = true;
    }
    return hit;
  },
  at: rockAt, out: rockOut, blocked: (x, y, z) => near(x, z) && rockAt(x, y, z) < 0.22,
  ceil(x, z, lo, hi) { if (!near(x, z)) return Infinity; for (let y = lo; y <= hi + 0.12; y += 0.12) if (rockAt(x, y, z) < 0) return y; return Infinity; },
};
/* is a place inside the rock's own hollow ways (not in its stone, nor outside it) */
export function within(wx, y, wz) { const x = wx - AT.x, z = wz - AT.z; return y < 9 && Math.hypot(x, z) < 23.5 && hollow(x, y, z) < 0.6; }

/* the rock drawn: a skin laid through the field's cells (one corner a cell, set where the skin crosses it) */
export function rockMesh(material) {
  if (!F) make();
  const at = new Int32Array(NX * NY * NZ).fill(-1), P = [], C = [], I = [], id = (i, j, k) => (k * NY + j) * NX + i;
  const cx = new Int8Array([0, 1, 0, 1, 0, 1, 0, 1]), cy = new Int8Array([0, 0, 1, 1, 0, 0, 1, 1]), cz = new Int8Array([0, 0, 0, 0, 1, 1, 1, 1]), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = new Float32Array(8);
  for (let k = 0; k < NZ - 1; k++) for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { g[q] = F[id(i + cx[q], j + cy[q], k + cz[q])]; if (g[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if ((g[a] < 0) === (g[b] < 0)) continue; const t = g[a] / (g[a] - g[b]); x += lerp(cx[a], cx[b], t); y += lerp(cy[a], cy[b], t); z += lerp(cz[a], cz[b], t); n++; }
    at[id(i, j, k)] = P.length / 3; P.push(X0 + (i + x / n) * S, Y0 + (j + y / n) * S, Z0 + (k + z / n) * S);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < NZ - 1; k++) for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const s = F[id(i, j, k)] < 0;
    if (s !== F[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], s);
    if (s !== F[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], s);
    if (s !== F[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], s);
  }
  const nrm = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2], n = rockOut(x + AT.x, y, z + AT.z, 0.5); nrm[i] = n.x; nrm[i + 1] = n.y; nrm[i + 2] = n.z;
    /* grey over the water, a pale crust where it wets and dries, brown weed under that, and a cold green-grey below */
    const v = 0.86 + 0.2 * noise(x * 0.7, y * 0.7, z * 0.7), up = clamp(n.y, 0, 1); let c;
    const inn = Math.hypot(x, z) < 22 && hollow(x, y, z) < 0.9;
    if (y > 1.4) c = [0.33, 0.32, 0.295]; else if (y > -0.15) c = [0.47, 0.455, 0.4]; else if (y > -1.6) c = lerp3([0.16, 0.15, 0.07], [0.3, 0.3, 0.25], 1 - up); else c = lerp3([0.27, 0.3, 0.26], [0.22, 0.25, 0.14], up * 0.8);
    if (inn) c = lerp3(c, y < 0 ? [0.27, 0.31, 0.31] : [0.36, 0.35, 0.33], 0.75);
    if (inn && y > -2.5 && n.y > 0.7 && x > 1) c = [0.5, 0.45, 0.34];   /* the beach's sand */
    C.push(c[0] * v, c[1] * v, c[2] * v);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
  const mesh = new THREE.Mesh(geo, material); mesh.position.set(AT.x, 0, AT.z); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'searock'; return mesh;
}
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/* how high the dark of the way through reaches at a place of the plan, for render/gloom.js: null where there is no way */
export function darkTop(wx, wz) {
  const x = wx - AT.x, z = wz - AT.z, r = Math.hypot(x, z); if (r > 25) return null; let top = null;
  for (let y = -17; y < 9.5; y += 0.5) if (hollow(x, y, z) < 1.7) top = y; return top === null ? null : top + 0.3;
}
