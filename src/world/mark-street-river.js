/* global THREE */
/* The river beside the Mark's great stair (Session 4024): it leaves the keep's rock, crosses every terrace in a channel cut for it, half frozen, and goes over each wall into the next; the five plank
   bridges; the ice; and the two wheels it turns. The frame is mark-street-draw.js's: x east of the stair, z out over the water. */
import * as Land from './land.js';
import { rng } from '../core/util.js';
import { BRIDGES, KEEP } from './mark-plan.js';
import { fallsMaterial } from './cascade.js';
import { kitMaterial, Pen } from './mark-kit-mat.js';
import { M, SNOW, TIMBER, STONE, IRON, ICE, at, deck, edge, lerp, clamp, icicle, post } from './mark-street-draw.js';

export const RX = -20, HALF = 4.4, DEEP = 34, LIFT = 0.28;      // the channel's middle and half its width; how far the water stands over the paving
const PI = Math.PI, top = (k) => deck(k) + LIFT;
/* a wheel hangs before terrace k's wall, its axle along x */
export const WHEELS = [3, 5].map((k) => ({ k, x: -27.6, z: edge(k) + 5.9, y: deck(k) - 5.6, r: 4.9 }));

/* running and falling water: `P` its middle line from the head down, [x, y, z, half width]; seven strands of it, as every fall of the game has */
function run(B, id, P) {
  const R = rng('mark-river:' + id), n = P.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  for (let k = 0; k < 6; k++) { const sheet = !k, off = sheet ? 0 : (k - 3) / 2.5, ph = R.range(0, 6.28), u0 = R.range(0, 300), first = B.pos.length / 3;
    for (let i = 0; i < n; i++) { const [x, y, z, w] = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dy = a[1] - b[1], dz = b[2] - a[2], st = clamp(dy / (Math.hypot(dy, dz) || 1) * 1.05, 0, 1) * 0.999, q = Math.hypot(dy, dz) || 1, ny = dz / q, nz = dy / q, o = sheet ? 0 : 0.03 + 0.03 * k + 0.16 * st;
      const h = sheet ? w : w * R.range(0.16, 0.24) * (1 + 0.3 * Math.sin(len[i] * 0.2 + ph)), c = x + off * (w - h) + (sheet ? 0 : Math.sin(len[i] * 0.13 + ph) * 0.25), kick = Math.max(0, 1 - Math.abs(st - 0.5) * 3) * 0.6;
      for (const e of [-1, 0, 1]) { B.pos.push(c + e * h, y + ny * (o + (e ? 0 : 0.07)), z + nz * (o + (e ? 0 : 0.07))); B.uv.push(k + (e + 1) / 2, len[i] + u0); B.steep.push(st + k * 4); B.kick.push(kick); }
      if (i) { const c0 = first + i * 3, p0 = c0 - 3; B.idx.push(p0, c0, p0 + 1, p0 + 1, c0, c0 + 1, p0 + 1, c0 + 1, p0 + 2, p0 + 2, c0 + 1, c0 + 2); } } }
}
/* the foam where a fall comes down */
function foam(B, x, y, z, rx, rz) { const c = B.pos.length / 3, N = 18, V = 4; B.pos.push(x, y, z); B.uv.push(0, 0); B.steep.push(36); B.kick.push(0); for (let i = 1; i <= V; i++) for (let j = 0; j <= N; j++) { const a = j / N * PI * 2, r = i / V; B.pos.push(x + Math.cos(a) * rx * r, y, z + Math.sin(a) * rz * r); B.uv.push(j / N * 3, r); B.steep.push(36); B.kick.push(0); if (j) { const p = c + 1 + (i - 1) * (N + 1) + j; if (i === 1) B.idx.push(c, p, p - 1); else { const q = p - N - 1; B.idx.push(q - 1, p, p - 1, q - 1, q, p); } } } }

/* the way each fall goes: off the lip of terrace k's wall, thrown a little out */
const G9 = 9.8, V0 = 2.3;
function over(P, y0, z0, y1, w, v = V0, x = RX) { const T = Math.sqrt(2 * (y0 - y1) / G9); for (let i = 1; i <= 13; i++) { const t = T * (i / 13) ** 0.8; P.push([x, y0 - G9 * t * t / 2, z0 + v * t, w * (1 + 0.012 * (G9 * t * t / 2))]); } return z0 + v * T; }

export function water(g) {
  const B = { pos: [], uv: [], steep: [], kick: [], idx: [] }, mist = [];
  /* from the keep's rock: free at first, then broken on the crag */
  { const y0 = KEEP.y - 0.9, z0 = KEEP.door + 0.4, P = [[RX, y0, z0 - 4.5, 2.6], [RX, y0 - 0.05, z0 - 2, 2.7], [RX, y0 - 0.12, z0, 2.8]]; for (let i = 1; i <= 24; i++) { const t = i / 24 * 3.1, z = z0 + 3.4 * t, fall = y0 - G9 * t * t / 2, [wx, wz] = at(RX, z), rock = z < edge(6) - DEEP ? Land.heightAt(wx, wz) + 0.7 : top(6), y = Math.max(fall, rock, top(6)); P.push([RX, Math.min(y, P[P.length - 1][1] - 0.02), z, 2.8 + 0.03 * i]); if (y <= top(6) + 0.01) break; } run(B, 'keep', P); const e = P[P.length - 1]; foam(B, RX, top(6) + 0.05, e[2], 4, 4.2); mist.push([RX, top(6), e[2]]); }
  for (let k = 6; k >= 2; k--) { const y = top(k), P = []; for (let i = 0; i <= 12; i++) P.push([RX + Math.sin(i * 1.1 + k) * 0.35, y - 0.001 * i, lerp(edge(k) - DEEP + (k === 6 ? 0 : 2), edge(k) + (k === 2 ? 0.6 : 0), i / 12), k === 2 ? 4.2 : 2.9]); if (k > 2) { const z = over(P, y, edge(k), top(k - 1), 2.9); foam(B, RX, top(k - 1) + 0.05, z, 4.1, 3.9); mist.push([RX, top(k - 1), z]); } run(B, String(k), P); }
  /* what is led off to each wheel, along a trough and onto its buckets */
  for (const w of WHEELS) { const y = deck(w.k) + 0.02, P = []; for (let i = 0; i <= 6; i++) P.push([w.x, y - 0.04 * i, lerp(edge(w.k) - 3.4, w.z - 0.3, i / 6), 0.55]); over(P, y - 0.24, w.z - 0.3, w.y - w.r * 0.2, 0.62, 2.8, w.x); run(B, 'wheel' + w.k, P); P.length = 0; const y1 = deck(w.k - 1) + LIFT; foam(B, w.x, y1 - 0.12, w.z + 2.4, 1.3, 2.2); }
  const geo = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); geo.setAttribute('position', f(B.pos, 3)); geo.setAttribute('uv', f(B.uv, 2)); geo.setAttribute('aSteep', f(B.steep, 1)); geo.setAttribute('aKick', f(B.kick, 1)); geo.setIndex(B.idx);
  { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const [X, Z] = at(a.getX(i), a.getZ(i)); a.setXYZ(i, X, a.getY(i), Z); } } geo.computeVertexNormals(); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, fallsMaterial()); m.name = 'mark:street:river'; m.renderOrder = 2; m.matrixAutoUpdate = false; g.add(m);
  return mist.flatMap(([x, y, z]) => [[0, 1.4, 2.2], [-2.4, 0.6, 1.4], [2.4, 0.6, 1.4]].map(([dx, k, s]) => { const [X, Z] = at(x + dx, z + 0.8); return { x: X, y: y + 0.6, z: Z, k, s, mist: true }; }));
}

/* the channel on terrace k: its two kerbs, the ice along them, the boom before the drop */
export function channel(S, k) {
  const { b, t, K, r } = S, y = deck(k), z1 = edge(k), z0 = z1 - DEEP, wheel = WHEELS.find((w) => w.k === k), e = HALF, n = 11;
  /* the bed, dark under the water */
  b.ink(0x1d3a44, M.plain, 0.04).T(RX - e, RX + e, z0, z1, y + 0.1);
  for (const q of [-1, 1]) for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n), x0 = RX + q * e, x1 = RX + q * (e + 0.7), lo = Math.min(x0, x1), hi = Math.max(x0, x1), h = 0.52 + 0.05 * r(); if (wheel && q < 0 && c > z1 - 3.4 - 0.1) continue;
    b.ink(STONE[Math.floor(r() * 4)], M.block, 0.03).box(lo, hi, y - 0.1, y + h, a, c, 63, 0.8); b.ink(SNOW, M.snow, 0).box(lo - 0.04, hi + 0.04, y + h, y + h + lerp(0.08, 0.2, r()), a, c, 63, 0.93); K.hard(lo, hi, y - 0.2, y + h + 0.1, a, c); K.hold(lo, hi, a, c, y + h + 0.12); }
  /* ice out from either side, thick at the stone and rotten at its edge, with snow lying on it */
  const reach = Array.from({ length: 25 }, (_, i) => [lerp(1.1, 2.5, r()), lerp(1.1, 2.5, r())]), low = top(k); for (const q of [0, 1]) { const s = q ? 1 : -1; for (let i = 0; i < 24; i++) { const a = lerp(z0 + (k < 6 ? 9 : 14), z1 - 1.4, i / 24), c = lerp(z0 + (k < 6 ? 9 : 14), z1 - 1.4, (i + 1) / 24), A = reach[i][q], C = reach[i + 1][q], X = RX + s * e, y0 = low + 0.07; const quad = (u0, u1, v0, v1, h) => { const p = [X - s * u0, h, a], o = [X - s * v0, h, a], d = [X - s * v1, h, c], w = [X - s * u1, h, c]; s > 0 ? b.quad(...p, ...o, ...d, ...w) : b.quad(...o, ...p, ...w, ...d); };
      b.ink(ICE[i % 3], M.ice, 0.05); quad(0, 0, A, C, y0); b.ink(SNOW, M.snow, 0); quad(0, 0, A * 0.62, C * 0.55, y0 + 0.05); b.ink(ICE[1], M.ice, 0.04).two(X - s * A, y0 - 0.12, a, X - s * C, y0 - 0.12, c, X - s * C, y0, c, X - s * A, y0, a); } }
  /* stones in the stream, capped with ice */
  for (let i = 0; i < 5; i++) { const x = RX + lerp(-1.6, 1.6, r()), z = lerp(z0 + 12, z1 - 3, (i + r() * 0.6) / 5), R = lerp(0.35, 0.7, r()); if (Math.abs(z - (z1 - 8.5)) < 1.2) continue; b.ink(0x4b4f55, M.rubble, 0.05).drum(x, y, z, R * 1.2, R * 0.7, 0.35 + R * 0.4, 7).ink(SNOW, M.snow, 0).drum(x, y + 0.35 + R * 0.4, z, R * 0.78, R * 0.3, 0.13, 7); K.round(x, z, R, y, y + 0.35 + R * 0.4); }
  K.hold(RX - e, RX + e, z0, z1, low + 0.02);
  if (k > 2) { /* a boom of two logs on iron, so that nothing that floats, and nobody, goes over */
    for (const h of [0.78, 1.32]) b.ink(TIMBER[0], M.grain, 0.05).beam(RX - e - 0.3, y + h, z1 - 0.5, RX + e + 0.3, y + h, z1 - 0.5, 0.13); b.ink(SNOW, M.snow, 0).box(RX - e, RX + e, y + 1.44, y + 1.53, z1 - 0.62, z1 - 0.38, 63); for (const x of [-e - 0.35, -1.5, 1.5, e + 0.35]) b.ink(IRON, M.iron).box(RX + x - 0.07, RX + x + 0.07, y + 0.05, y + 1.55, z1 - 0.58, z1 - 0.42, 63); K.hard(RX - e - 0.4, RX + e + 0.4, y + 0.5, y + 1.5, z1 - 0.65, z1 - 0.35);
    for (const q of [-1, 1]) b.ink(STONE[1], M.block).box(RX + q * (e + 0.42) - 0.42, RX + q * (e + 0.42) + 0.42, y - 1.2, y + 1.7, z1 - 0.95, z1 + 0.12, 63).ink(SNOW, M.snow, 0).box(RX + q * (e + 0.42) - 0.46, RX + q * (e + 0.42) + 0.46, y + 1.7, y + 1.88, z1 - 1, z1 + 0.16, 63), K.hard(RX + q * (e + 0.42) - 0.42, RX + q * (e + 0.42) + 0.42, y - 1.2, y + 1.7, z1 - 0.95, z1 + 0.12);
    /* and the ice of a whole winter down the wall either side of the fall, some of it to the ground */
    const f = deck(k - 1) + 0.02; for (const q of [-1, 1]) for (let i = 0; i < (q < 0 && wheel ? 2 : 6); i++) { const x = RX + q * (3.4 + i * 0.62 + r() * 0.3), full = i < 3 && r() < 0.75, l = full ? 99 : lerp(5, 12, r()), y1 = y - lerp(0.3, 0.9, r()), R = lerp(0.35, 0.85, r()) * (1 - i * 0.07); if (Math.abs(x) > 33) continue; icicle(S, x, z1 + 0.15 + r() * 0.5, Math.max(f, y1 - l), y1, full ? R * 1.5 : 0.05, R, 7, full ? 7 : 5, i); if (full) K.round(x, z1 + 0.3, R, f, f + 9); }
  }
}

/* the five bridges: two bent beams and planks, a rail each side, snow left where nobody treads */
export function bridge(S, b0) {
  const { b, t, K, r } = S, y = deck(b0.k), L = b0.long, H = b0.half, z = b0.w, Y = (x) => y + 1.75 * (1 - (x / L) ** 2), n = 26;
  for (const q of [-1, 1]) { const zz = z + q * (H - 0.12); for (let i = 0; i < 10; i++) { const a = lerp(-L, L, i / 10), c = lerp(-L, L, (i + 1) / 10); b.ink(TIMBER[0], M.grain, 0.03).beam(RX + a, Y(a) - 0.3, zz, RX + c, Y(c) - 0.3, zz, 0.16, 0.2); if (i && i < 9) b.ink(TIMBER[1], M.grain, 0.03).beam(RX + a, Y(a) + 0.98, zz, RX + c, Y(c) + 0.98, zz, 0.075); if (i && i < 9) b.ink(SNOW, M.snow, 0).beam(RX + a, Y(a) + 1.09, zz, RX + c, Y(c) + 1.09, zz, 0.06); if (i && i < 9) K.hard(RX + a, RX + c, Math.min(Y(a), Y(c)) - 0.2, Math.max(Y(a), Y(c)) + 1.05, zz - 0.1, zz + 0.1); }
    for (let i = 1; i < 10; i += 2) { const a = lerp(-L, L, i / 10); b.ink(TIMBER[0], M.grain).box(RX + a - 0.1, RX + a + 0.1, Y(a) - 0.5, Y(a) + 1.12, zz - 0.1, zz + 0.1, 63); }
    for (const e of [-1, 1]) { const x = RX + e * L * 0.8, yy = Y(L * 0.8); b.ink(TIMBER[2], M.carved).box(x - 0.17, x + 0.17, yy - 0.7, yy + 1.7, zz - 0.17, zz + 0.17, 63).ink(SNOW, M.snow, 0).drum(x, yy + 1.7, zz, 0.27, 0.05, 0.24, 6); K.hard(x - 0.17, x + 0.17, yy - 0.7, yy + 1.7, zz - 0.17, zz + 0.17); } }
  for (let i = 0; i < n; i++) { const a = lerp(-L, L, i / n) + 0.02, c = lerp(-L, L, (i + 1) / n) - 0.03, u = Y(a), v = Y(c), j = r() * 0.06; S.w.ink(TIMBER[3 + (i % 2) * 1] , M.grain, 0.12).quad(RX + a, u, z + H + j, RX + c, v, z + H + j, RX + c, v, z - H - j, RX + a, u, z - H - j).quad(RX + a, u - 0.12, z + H + j, RX + c, v - 0.12, z + H + j, RX + c, v, z + H + j, RX + a, u, z + H + j).quad(RX + c, v - 0.12, z - H - j, RX + a, u - 0.12, z - H - j, RX + a, u, z - H - j, RX + c, v, z - H - j); b.ink(0x2c211b, M.grain).quad(RX + c, v - 0.12, z + H, RX + a, u - 0.12, z + H, RX + a, u - 0.12, z - H, RX + c, v - 0.12, z - H, 0.5, 0.5);
    for (const q of [-1, 1]) { const w = lerp(0.35, 0.85, r()), z0 = z + q * H, z1 = z + q * (H - w), A = Math.max(z0, z1), Bz = Math.min(z0, z1); b.ink(SNOW, M.snow, 0).quad(RX + a, u + 0.06, A, RX + c, v + 0.06, A, RX + c, v + 0.06, Bz, RX + a, u + 0.06, Bz); } }
  K.hold(RX - L, RX + L, z - H, z + H, (x) => Y(x - RX));
  /* its feet, on stone */
  for (const e of [-1, 1]) { const x = RX + e * (HALF + 1.25); b.ink(STONE[2], M.block).box(x - 0.5, x + 0.5, y - 0.1, Y(HALF + 1.7) - 0.3, z - H + 0.3, z + H - 0.3, 63); K.hard(x - 0.5, x + 0.5, y - 0.1, Y(HALF + 1.7) - 0.45, z - H + 0.3, z + H - 0.3); }
}

/* a wheel: what stands still about it. What turns is `wheelMesh` */
export function wheelSeat(S, w) {
  const { b, K } = S, y0 = deck(w.k - 1), y1 = deck(w.k), z1 = edge(w.k);
  /* the trough from the channel, out through the wall's head and over the wheel */
  b.ink(TIMBER[1], M.grain, 0.05); for (const q of [-1, 1]) b.beam(w.x + q * 0.72, y1 + 0.08, z1 - 3.5, w.x + q * 0.72, y1 - 0.14, w.z - 0.2, 0.09, 0.26); b.quad(w.x - 0.7, y1 - 0.38, w.z - 0.2, w.x + 0.7, y1 - 0.38, w.z - 0.2, w.x + 0.7, y1 - 0.12, z1 - 3.5, w.x - 0.7, y1 - 0.12, z1 - 3.5); b.quad(w.x + 0.7, y1 - 0.42, w.z - 0.2, w.x - 0.7, y1 - 0.42, w.z - 0.2, w.x - 0.7, y1 - 0.16, z1 - 3.5, w.x + 0.7, y1 - 0.16, z1 - 3.5, 0.6, 0.6);
  /* the cut that feeds it, across the terrace's head */
  for (const zz of [z1 - 4.7, z1 - 3.4]) { b.ink(STONE[0], M.block).box(w.x - 1.0, RX - HALF, y1 - 0.1, y1 + 0.5, zz - 0.2, zz + 0.2, 63).ink(SNOW, M.snow, 0).box(w.x - 1.0, RX - HALF, y1 + 0.5, y1 + 0.62, zz - 0.22, zz + 0.22, 63); } b.ink(STONE[0], M.block).box(w.x - 1.25, w.x - 0.85, y1 - 0.1, y1 + 0.5, z1 - 4.9, z1 - 0.8, 63); K.hard(w.x - 1.25, RX - HALF, y1 - 0.1, y1 + 0.55, z1 - 4.9, z1 - 3.2); b.ink(ICE[1], M.ice).T(w.x - 0.85, RX - HALF, z1 - 4.5, z1 - 3.6, y1 + 0.3); K.hold(w.x - 1.25, RX - HALF, z1 - 4.9, z1 - 3.2, y1 + 0.55);
  for (const zz of [z1 + 2.2, w.z - 0.7]) for (const q of [-1, 1]) { b.ink(TIMBER[0], M.grain).box(w.x + q * 1.25 - 0.13, w.x + q * 1.25 + 0.13, zz < w.z - w.r - 0.4 ? y0 : y1 - 1.0, y1 - 0.3, zz - 0.13, zz + 0.13, 63); } b.ink(TIMBER[0], M.grain).beam(w.x - 1.5, y1 - 0.5, z1 + 2.2, w.x + 1.5, y1 - 0.5, z1 + 2.2, 0.13).beam(w.x + 1.25, y1 - 1.0, w.z - 0.7, w.x + 1.25, w.y, w.z, 0.12).beam(w.x + 1.25, y1 - 0.5, z1, w.x + 1.25, y1 - 0.7, w.z - 0.6, 0.12).beam(w.x - 1.25, y1 - 0.5, z1, w.x - 1.25, y1 - 0.7, w.z - 0.6, 0.12);
  /* its axle's two bearings: great posts, braced; and the pit it turns in, walled off */
  for (const q of [-1.3, 1.3]) { const x = w.x + q; b.ink(TIMBER[0], M.grain).box(x - 0.24, x + 0.24, y0, w.y + 0.5, w.z - 0.24, w.z + 0.24, 63).beam(x, y0 + 0.2, w.z + 3.0, x, w.y - 0.8, w.z + 0.2, 0.15).beam(x, y0 + 0.2, w.z - 3.0, x, w.y - 0.8, w.z - 0.2, 0.15).ink(IRON, M.iron).box(x - 0.28, x + 0.28, w.y - 0.32, w.y + 0.32, w.z - 0.32, w.z + 0.32, 63).ink(SNOW, M.snow, 0).box(x - 0.26, x + 0.26, w.y + 0.5, w.y + 0.64, w.z - 0.26, w.z + 0.26, 63); }
  const X0 = w.x - 1.6, X1 = w.x + 1.6, Z0 = z1, Z1 = w.z + w.r + 0.5; b.ink(STONE[1], M.block).box(X0 - 0.3, X0, y0 - 0.1, y0 + 1.0, Z0, Z1, 63).box(X1, X1 + 0.3, y0 - 0.1, y0 + 1.0, Z0, Z1, 63).box(X0 - 0.3, X1 + 0.3, y0 - 0.1, y0 + 1.0, Z1, Z1 + 0.3, 63).ink(SNOW, M.snow, 0).box(X0 - 0.33, X1 + 0.33, y0 + 1.0, y0 + 1.13, Z1 - 0.03, Z1 + 0.33, 63).box(X1 - 0.03, X1 + 0.33, y0 + 1.0, y0 + 1.13, Z0, Z1, 63); b.ink(0x1d3a44, M.plain).T(X0, X1, Z0, Z1, y0 + 0.14); K.hard(X0 - 0.3, X1 + 0.3, y0 - 0.1, y0 + 1.05, Z0, Z1 + 0.3); K.hard(w.x - 1.5, w.x + 1.5, y0 + 1.0, w.y + 0.6, w.z - 0.5, w.z + 0.5); K.hard(w.x - 1.0, w.x + 1.0, y0 + 1.0, w.y + w.r * 0.7, w.z - w.r * 0.8, w.z + w.r * 0.8); K.hard(w.x - 0.9, w.x + 0.9, w.y + w.r * 0.7, w.y + w.r + 0.2, w.z - 2.2, w.z + 2.2);
  /* ice hangs from the trough */
  for (let i = 0; i < 6; i++) icicle(S, w.x + (i % 2 ? 0.8 : -0.8), z1 + 0.6 + i * 0.62, y1 - lerp(1.4, 3.4, S.r()), y1 - 0.4, 0.03, 0.13, 5, 3, i);
}
export function wheelMesh(g, w) {
  const b = new Pen(false, 1 << 12); b.home({ x: 0, z: 0, a: 0, cs: 1, sn: 0, F: 0, seed: 7 + w.k }); b.frame(0, 0, 0); const n = 24, P = (i, R) => { const a = i / n * PI * 2; return [Math.sin(a) * R, Math.cos(a) * R]; };
  for (const x of [-0.72, 0.72]) for (let i = 0; i < n; i++) { const [y0, z0] = P(i, w.r - 0.35), [y1, z1] = P(i + 1, w.r - 0.35); b.ink(TIMBER[0], M.grain, 0.08).beam(x, y0, z0, x, y1, z1, 0.09, 0.34); if (i % 3 === 0) { const [a, c] = P(i, w.r - 0.6); b.ink(TIMBER[3], M.grain, 0.05).beam(x, 0, 0, x, a, c, 0.1); } }
  for (let i = 0; i < n; i++) { const [a, c] = P(i, w.r + 0.02), [d, e] = P(i + 0.55, w.r - 0.72); b.ink(i % 4 ? TIMBER[1] : ICE[1], i % 4 ? M.board : M.ice, 0.08).two(-0.72, a, c, 0.72, a, c, 0.72, d, e, -0.72, d, e); const [f, h] = P(i + 1, w.r - 0.72); b.ink(TIMBER[3], M.board, 0.05).two(-0.72, d, e, 0.72, d, e, 0.72, f, h, -0.72, f, h); }
  b.ink(TIMBER[3], M.grain).beam(-1.9, 0, 0, 1.6, 0, 0, 0.27).ink(IRON, M.iron).beam(-0.86, 0, 0, -0.62, 0, 0, 0.42).beam(0.62, 0, 0, 0.86, 0, 0, 0.42);
  const m = new THREE.Mesh(b.geometry(), kitMaterial()), [x, z] = at(w.x, w.z); m.name = 'mark:street:wheel'; m.castShadow = m.receiveShadow = true; m.position.set(x, w.y, z); g.add(m); return m;
}
export { BRIDGES, post };
