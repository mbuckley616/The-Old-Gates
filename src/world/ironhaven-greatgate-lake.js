/* global THREE */
/* WATER'S GREAT GATE, as it stands in the Tidewater (Session 3788; his C on #3263, 27 Dec 2026: "The ruined great gate stands in
   the lake, and its glowing heart is at the bottom"; docs/regions/vault-great-gate.md). Five rings of pale stone, 132 m
   across, going down into the lake at both ends, and a spine of tall slabs before them with a dark slit between, which is the way
   in to the Vault. The hill behind is the country's own land (`ironhaven-greatgate-hill.js`); what is here is the stone,
   the writing on it, what has grown over it, and what of it is solid:
     a ring       in upright columns a little over a metre wide, each from the ring's underside to its top, and a floor that is its curve
     a slab       in four lifts, each as wide as it is drawn there, and its broken head a sloping floor
     the court    floors to the drawn half rounds, each under a hand and a half over the last, so that one swims up to it at any water
   Its writing is brightest at the slit, one ring has gone dead, and it is quieter by day (`scriptMaterial`) */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { heightAt, slopeAt } from './land.js';
import { tideAt } from './ironhaven.js';
import { mass, ring as outline, floorIn, grow, nearFar } from './ironhaven-outside-kit.js';
import { frame, Stone, Script, gateStone, LAKE_U } from './ironhaven-greatgate-stone.js';
import { greatGate } from './ironhaven-greatgate-build.js';
import { GATE, hillGreen } from './ironhaven-greatgate-hill.js';

const PI = Math.PI, W0 = GATE.water, foot = GATE.foot, F = frame(GATE.x, GATE.z, ...GATE.n);
const RINGS = [[13, 18.4, 3, 9, -0.75, PI + 0.75], [21.4, 28, 6.5, 10, -0.6, PI + 0.6], [31.4, 39, 11, 12, -0.42, PI + 0.42, [[2.33, 2.6]]], [43, 51.6, 17, 14, -0.34, PI + 0.34], [56, 66, 25, 18, -0.27, PI + 0.27, [[0.92, 1.14], [2.05, 2.11]]]];
const SLABS = [[1.7, 8.2, 0, 15, foot, W0 + 101, 1], [1.7, 7.6, 0, 15, foot, W0 + 87, -1], [8.6, 12.6, 1.6, 14, foot, W0 + 60, 1], [8.0, 12.2, 1.6, 14, foot, W0 + 69, -1]];
/* the court: [radius, height], from the sill down to the way's own level and on under the lowest water */
const STEPS = [[7.4, GATE.sill], ...[0, 1, 2, 3].map((i) => [8.5 + i * 1.1, 216.16 - i * 0.44]), [15.5, 214.4], ...Array.from({ length: 9 }, (_, i) => [16.6 + i * 0.95, 213.96 - i * 0.44])], C = 2;
export const COST = {};

/* an upright band of a ring, made solid: in columns, each in as many lengths as the stone has there (a break in it is a break),
   and a floor along whatever of it faces up. `out(a)`: is it broken away at an angle from the right */
function band(zone, r0, r1, d0, deep, out, floor = true) {
  const cy = GATE.cy, n = Math.ceil(r1 * 2 / 1.1), w = r1 * 2 / n, low = foot - 1, q = 0.4;
  const spans = (u) => { const L = []; let a = null; if (Math.abs(u) >= r1) return L; for (let y = low; ; y += q) { const r = Math.hypot(u, y - cy), on = r > r0 && r < r1 && !(out && out(Math.atan2(y - cy, u))); if (on && a === null) a = y; if (!on && a !== null) { L.push([a - q / 2, y - q / 2]); a = null; } if (y > cy + r1) break; } return L; };
  for (let k = 0; k < n; k++) { const u = -r1 + (k + 0.5) * w, p = F(u, 0, d0 + deep / 2); for (const [a, b] of spans(u)) if (b - a > 0.6) zone.box(p[0], p[2], w / 2, deep / 2, F.yaw, a <= low ? -1e9 : a, b - 0.5); }
  if (!floor) return;
  const N = Math.ceil(r1 * 2 / 0.3), T = [new Float32Array(N + 1).fill(-1e9), new Float32Array(N + 1).fill(-1e9)]; for (let i = 0; i <= N; i++) { const u = -r1 + i * 2 * r1 / N, L = spans(u).reverse(); L.slice(0, 2).forEach(([, b], k) => { const y = cy + Math.sqrt(Math.max(0, r1 * r1 - u * u)); T[k][i] = k === 0 && b > y - 0.6 ? y : b; }); }
  const p = F(0, 0, d0 + deep / 2); for (const t of T) if (t.some((y) => y > low + 2)) { const f = zone.floor(p[0], p[2], r1, deep / 2, F.yaw, (u) => { const g = (u + r1) / (2 * r1) * N, i = Math.max(0, Math.min(N - 1, Math.floor(g))), a = t[i], b = t[i + 1]; return Math.abs(a - b) > 3 ? (g - i < 0.5 ? a : b) : a + (b - a) * (g - i); }); f.in = (u) => t[Math.max(0, Math.min(N, Math.round((u + r1) / (2 * r1) * N)))] > low; }
}
function rings(S, zone) {
  RINGS.forEach(([r0, r1, d0, deep, a0, a1, holes], i) => {
    /* a break goes from joint to joint, as the ring's own blocks are laid (`sweep`) */
    const mid = (r0 + r1) / 2, n = Math.round((a1 - a0) * mid / 3.6), at = (k) => a0 + (a1 - a0) * k / n, gone = holes && holes.map(([g0, g1]) => { const K = [...Array(n).keys()].filter((k) => at(k + 0.5) > g0 && at(k + 0.5) < g1); return [at(K[0]), at(K[K.length - 1] + 1)]; });
    band(zone, r0, r1, d0, deep, gone && ((a) => gone.some(([g0, g1]) => PI - a > g0 && PI - a < g1)));
    /* the back of a break in it, and what closes the way between it and the next: nobody gets in behind the gate */
    for (const [g0, g1] of gone || []) { S.ink(0x8a887c); const back = (s, r, d) => { const a = PI - s / mid; return F(Math.cos(a) * r, GATE.cy + Math.sin(a) * r, d); }; S.sweep(back, g0 * mid - 0.5, g1 * mid + 0.5, 3.6, [[r0, d0 + deep, 0.5], [r0, d0 + deep - 2, 0.6], [r1 - 1, d0 + deep - 2, 0.7], [r1 - 1, d0 + deep, 0.9], [r0, d0 + deep, 0.5]], { jit: 0 }); band(zone, r0, r1 - 1, d0 + deep - 2, 2, (a) => !(PI - a > g0 && PI - a < g1)); }
    const nx = RINGS[i + 1]; if (nx) band(zone, r1 - 0.6, nx[0] + 0.6, Math.min(d0 + deep, nx[2] + nx[3]) - 0.6, 1, null, false);
  });
}
function slabs(zone) {
  for (const [u0, u1, d0, deep, y0, y1, side] of SLABS) {
    const w = u1 - u0, H = y1 - y0, N = 4, i = SLABS.findIndex((s) => s[0] === u0 && s[6] === side), wide = (s) => w * (1 - 0.1 * s / H), tip = (r) => (r - 0.5) * w * 0.55 * (i % 2 ? -1 : 1), low = y1 - w * 0.275;
    for (let k = 0; k < N; k++) { const a = y0 + (low - y0) * k / N, b = y0 + (low - y0) * (k + 1) / N, m = wide((a + b) / 2 - y0), p = F(side * (u0 + m / 2), 0, d0 + deep / 2); zone.box(p[0], p[2], m / 2, deep / 2, F.yaw, k ? a : -1e9, k === N - 1 ? b - 0.45 : b); }
    const m = wide(H), p = F(side * (u0 + m / 2), 0, d0 + deep / 2); zone.floor(p[0], p[2], m / 2, deep / 2, F.yaw, (lx) => y1 + tip(side * lx / m + 0.5));
  }
}
function court(S, W, zone) {
  const D = (a, r, y) => F(Math.cos(a) * r, y, C - Math.sin(a) * r), n = 34; S.ink(0xaaa798);
  STEPS.forEach(([r, y], i) => {
    const r0 = i ? STEPS[i - 1][0] : 0, below = i + 1 < STEPS.length ? STEPS[i + 1][1] : y - 5;
    for (let k = 0; k < n; k++) { const a = PI * k / n, b = PI * (k + 1) / n; S.quad(D(a, r0, y), D(b, r0, y), D(b, r, y), D(a, r, y), [a * r, r0], [b * r, r0], [b * r, r], [a * r, r], 1); S.quad(D(a, r, y), D(b, r, y), D(b, r, below), D(a, r, below), [a * r, 0], [b * r, 0], [b * r, 0.5], [a * r, 0.5], 0.8); }
    { const P = []; for (let k = 0; k <= 16; k++) { const q = D(PI * k / 16, r - 0.1, 0); P.push([q[0], q[2]]); } zone.prism(P, -1e9, y - 0.5); }   /* and it is stone right through: nobody swims in under it */
    /* its back, where it meets the rings */
    S.quad(D(0, r, y), D(PI, r, y), D(PI, r, below - 0.01), D(0, r, below - 0.01), [-r, y], [r, y], [r, below], [-r, below], 0.6);
    /* a line of the writing along each edge: which of them are dry is what the hour is */
    if (i && i < 11) W.strip((s, w) => D(PI - s / r, r - 0.34 + w * 0.15, y + 0.03), 0, PI * r, 0.15, 0.3, 1.25, { step: 1.2 });
  });
  const R = STEPS[STEPS.length - 1][0], c = F(0, 0, C - R / 2), f = zone.floor(c[0], c[2], R, R / 2, F.yaw, (x, z) => { const r = Math.hypot(x, z + R / 2), s = STEPS.find((q) => r <= q[0]); return s ? s[1] : -50; }); f.in = (x, z) => Math.hypot(x, z + R / 2) < R;
  const q = F(0, 0, 9); zone.floor(q[0], q[2], 1.75, 7.2, F.yaw, GATE.sill);
  S.block(F, -1.75, 1.75, GATE.sill - 3, GATE.sill, C - 0.1, 14.2, 0.8);
}
/* what has come down: a ring that lay round the court, broken, its crest covered at middle water; and lengths of the great rings lying where they fell */
function fallen(S, W, zone, M) {
  const cut = (a) => (a > 0.98 && a < 1.32) || (a > 2.2 && a < 2.36), at = (s, r, d) => { const a = PI - s / 27; return F(Math.cos(a) * (27 + r), 214.4 - d, C - Math.sin(a) * (27 + r)); }; S.ink(0xa5a294);
  S.sweep(at, 0.1 * 27, 3.04 * 27, 3.4, [[-1.6, 7, 0.5], [-1.6, 0.3, 0.7], [-1.3, 0], [1.3, 0], [1.6, 0.3], [1.6, 7, 0.8]], { jit: 0.2, fine: 2, skip: (s) => cut(s / 27), each(i, a, b, jr, jd) {
    W.lane = 80; W.strip((s, w) => at(s, w * 0.72 + jr, jd - 0.04), a, b, 0.72, 0.5, 1.3, { step: 1.5 });
    for (const m of [a + (b - a) * 0.25, a + (b - a) * 0.75]) { const t = PI - m / 27, p = at(m, jr, 0), y = 214.4 - jd; zone.box(p[0], p[2], (b - a) / 4 + 0.05, 1.6, F.yaw + PI / 2 - t, -1e9, y - 0.45); zone.floor(p[0], p[2], (b - a) / 4 + 0.05, 1.6, F.yaw + PI / 2 - t, y); }
  } });
  /* [u, d, turn, how much of it is over the water at its head, how long, its size]: a length of a ring, laid down on its back and aslant */
  for (const [u, d, turn, y, slope, len, k] of [[-46, -9, 0.5, 217.6, 0.17, 17, 1], [33, -14, -0.75, 216.2, -0.12, 11, 0.8], [-27, -22, 1.9, 214.9, 0.1, 9, 0.7]]) {
    const c = Math.cos(turn), n = Math.sin(turn), hw = 3.9 * k, P = (s, r, o) => { const q = (s - len / 2), bow = q * q / 90; return F(u + q * c - (r + bow) * n, y + q * slope - o, d + q * n + (r + bow) * c); };
    S.ink(0xb2af9f); S.sweep(P, 0, len, 3.6 * k, [[-hw, 9, 0.5], [-hw, 0.5, 0.7], [-hw + 0.5, 0], [-1.5 * k, 0], [-1.4 * k, 0.4, 0.7], [1.4 * k, 0.4, 0.7], [1.5 * k, 0, 0.7], [hw - 0.5, 0], [hw, 0.5], [hw, 9, 0.8]], { jit: 0.3, fine: 2, each(i, s0, s1, jr, jd) {
      if (i % 3 !== 1) W.strip((s, w) => P(s, w * 1.1 * k, 0.36 + jd), s0, s1, 1.1 * k, 0.6 * k, 0.4, { step: 1.2 });
      const m = (s0 + s1) / 2, p = P(m, jr, 0), ya = F.yaw + turn + (m - len / 2) / 45, h = p[1] - jd; zone.box(p[0], p[2], (s1 - s0) / 2 + 0.1, hw - 0.1, ya, -1e9, h - 0.75); zone.floor(p[0], p[2], (s1 - s0) / 2 + 0.1, hw - 0.1, ya, (lx) => h + lx * slope);
    } });
  }
  const R = rng('greatgate:lake'); for (const [u, d, r, h] of [[-53, 8, 4, 2.4], [56, 9, 5, 3], [-33, 3, 3, 1.4], [40, 1, 3.4, 1.6], [61, 2, 2.6, 1.1]]) { const p = F(u, 0, d), pts = outline(R, p[0], p[2], r, r * 0.86, 9, 0.12), y = W0 + h; M.ink(0x9c8877, SURF.plaster, 0.2); mass(M, R, pts, foot - 1, y, { bands: 3, wet: 216.4, foot: 0.6, rough: 0.3, cap: 0x7d8050 }); zone.prism(grow(pts, 0.3), -1e9, y - 0.45); floorIn(zone, pts, y); }
}
/* what has grown over it, from the shapes the country's own bushes and trees have: on every ledge that faces up, thicker where a
   ring stands under the hill, and hanging down the faces. [kind, place, size across, up and deep, turn] */
function grown() {
  const R = rng('greatgate:green'), L = [], add = (k, u, y, d, a, b, c, t = F.yaw + R.range(-0.4, 0.4)) => L.push([k, F(u, y, d), a, b, c, t]);
  RINGS.forEach(([r0, r1, d0, deep, , , gone], i) => {
    const n = [9, 18, 32, 54, 84][i], out = (a) => gone && gone.some(([g0, g1]) => PI - a > g0 - 0.03 && PI - a < g1 + 0.03);
    for (let k = 0; k < n; k++) {
      const a = PI / 2 + (R() - 0.5) * 2 * 1.18, clump = Math.sin(a * 5.3 + i * 2.1); if (out(a) || clump < -0.6) continue;
      const u = Math.cos(a), v = Math.sin(a), d = d0 + R.range(0.7, 2.4), s = R.range(0.9, 2.1) * (0.8 + i * 0.12) * (1 + 0.35 * clump);
      add('bush', u * r1, GATE.cy + v * (r1 - 0.35), d, s, s * 0.85, s);
      /* and what hangs from it down the face */
      if (R() < 0.6) { const drops = 1 + Math.floor(R() * 3 + (clump > 0.4 ? 2 : 0)); let y = GATE.cy + v * r1 - 0.7; for (let q = 0; q < drops; q++) { const w = R.range(0.9, 1.6) * (1 - q * 0.15) * (0.75 + i * 0.1); if (Math.hypot(u * r1, y - 1.4 * w - GATE.cy) < r0 + 0.6 && y > GATE.cy) break; add('bush', u * r1 + R.range(-0.5, 0.5), y - w * 1.5, d0 - 0.05, w, w * 1.5, 0.3, F.yaw); y -= w * 1.6; } }
    }
    /* in the dark between it and the next, on what has gathered there */
    if (i < 4) for (let k = 0; k < 12 + i * 9; k++) { const a = PI / 2 + (R() < 0.5 ? -1 : 1) * R.range(0.1, 1.25), r = r1 - 0.2, s = R.range(0.9, 1.9) * (0.85 + i * 0.12), d1 = RINGS[i + 1][2], d = d0 + 1 + (d1 - d0) * Math.sqrt(R()); if (out(a) || Math.sin(a * 4.1 + i * 1.7) < -0.5) continue; add('bush', Math.cos(a) * r, GATE.cy + Math.sin(a) * r, d, s, s * 0.9, s); }
  });
  /* on the slabs' broken heads and down their outer edges */
  for (const [u0, u1, d0, , , y1, side] of SLABS) { const m = (u0 + u1) / 2 * side; for (let k = 0; k < 3; k++) add('bush', m + R.range(-1.4, 1.4), y1 - 0.4, d0 + R.range(1, 9), 0.9, 0.7, 1.1); for (let y = y1 - 1.5, k = 0; k < 5; k++) { const w = R.range(0.8, 1.3) * (1 - k * 0.12); add('bush', side * (u1 - (u1 - u0) * 0.1 - 0.4), y - w, d0 - 0.05 + 0.018 * (y - foot), w * 0.8, w * 1.5, 0.3, F.yaw); y -= w * 1.9; } }
  /* a few trees that have taken hold on the outermost, and by its feet */
  for (const [k, a, d, s] of [['birch', 1.18, 33, 0.8], ['oak', 1.92, 35, 0.75], ['birch', 0.62, 32, 0.9], ['pine', 2.5, 34, 0.55], ['birch', 2.62, 31, 0.7], ['oak', 0.44, 34, 0.7]]) { const r = RINGS[4][1]; add(k, Math.cos(a) * r, GATE.cy + Math.sin(a) * r - 0.2, d, s, s, s, R() * 6); }
  /* and on the hill: bushes on its ledges, and at the foot and the head of each face */
  for (let k = 0, n = 0; k < 2600 && n < 210; k++) { const u = R.range(-108, 108), d = R.range(8, 108), p = F(u, 0, d), y = heightAt(p[0], p[2]); if (y < 218.5 || hillGreen(p[0], p[2]) < 0.6 || slopeAt(p[0], p[2]) > 0.62 || R() > 0.75) continue; const s = R.range(0.8, 2.1); add('bush', u, y - 0.15, d, s, s * 0.8, s, R() * 6); n++; }
  return L;
}
const COLS = { bush: [[0.09, 0.17, 0.04], [0.12, 0.19, 0.045], [0.07, 0.14, 0.045]], oak: [[0.105, 0.2, 0.045]], birch: [[0.2, 0.28, 0.06]], pine: [[0.04, 0.1, 0.05]] };
function green(g, zone) {
  const made = G.flora && G.flora.made; if (!made) return null;
  const near = new THREE.Group(), far = new THREE.Group(), L = grown(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), c = new THREE.Color(), v = new THREE.Vector3(), z = new THREE.Vector3(), mid = F(0, 250, 20);
  for (const kind of ['bush', 'oak', 'birch', 'pine']) {
    const list = L.filter((t) => t[0] === kind), sh = made.shapes[kind][0], R = rng('greatgate:green:' + kind); if (!list.length) continue;
    const inst = (to, geo, mat, shadow) => { if (!geo) return; const I = new THREE.InstancedMesh(geo, mat, list.length); I.name = 'greatgate:green:' + kind; I.castShadow = shadow; I.receiveShadow = true; list.forEach(([, p, a, b, d, t], i) => { q.setFromAxisAngle(up, t); I.setMatrixAt(i, m.compose(v.set(...p), q, z.set(a, b, d))); if (geo !== sh.trunk) { const k = COLS[kind][i % COLS[kind].length], j = R.range(0.8, 1.15); I.setColorAt(i, c.setRGB(k[0] * j, k[1] * j, k[2] * j)); } }); I.computeBoundingSphere(); to.add(I); };
    inst(near, sh.leaf, made.leafMats[sh.tex], true); inst(near, sh.trunk, made.trunkMat, true); inst(far, sh.lo, made.loMat, false);
    if (kind !== 'bush') for (const [, p, a] of list) zone.circle(p[0], p[2], Math.max(0.2, sh.rad * a), p[1] - 1, p[1] + 6);
  }
  nearFar(g, 'greatgate:green', mid, near, far, 210); return L.length;
}
export function buildGate(g, zone) {
  const { S, W } = greatGate(F, { cy: GATE.cy, glyph: 0.62, power: 1.15, seed: 37121, fade: [1.25, 0.9, 0.55, 0.03, 0.26], rings: RINGS, slabs: SLABS,
    slit: { hw: 1.7, y0: GATE.sill, y1: W0 + 29, deep: 14, shaft: true }, sign: { y: W0 + 37, r: 4.6 } }), M = new Mesher(3788);
  rings(S, zone); slabs(zone); court(S, W, zone); fallen(S, W, zone, M);
  /* the dark within the innermost ring, behind the slabs, and the end of the slit */
  S.ink(0x3a403f, 2); { const r = 13.6, N = 24, P = (a) => F(Math.cos(a) * r, GATE.cy + Math.sin(a) * r, 11.4); for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI; S.tri(P(a), P(b), F(0, GATE.cy, 11.4), [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * r, Math.sin(b) * r], [0, 0], 1); } }
  { const p = F(0, 0, 14.6); zone.box(p[0], p[2], 2.2, 0.6, F.yaw, -1e9, W0 + 80); const q = F(0, 0, 2.4); zone.box(q[0], q[2], 2.6, 1.5, F.yaw, W0 + 29, W0 + 45); }
  const stone = S.mesh('greatgate', gateStone('lake')), light = W.mesh('greatgate:script', 'lake', 1), rock = M.mesh('greatgate:rock');
  light.onBeforeRender = () => { LAKE_U.uTide.value = tideAt(G.sky && isFinite(G.sky.hour) ? G.sky.hour : 9); };
  g.add(stone, light, rock); const n = green(g, zone);
  COST.outside = { metres: light.userData.metres, tris: stone.userData.tris + light.userData.tris, greens: n }; return { stone, light };
}
