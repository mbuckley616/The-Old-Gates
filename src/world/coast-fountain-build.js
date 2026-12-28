/* global THREE */
/* The fountain that never ran: what is built (Session 3810). The stone is the garden terraces' mason's (coast-gardens-kit.js): what
   he draws he makes solid in the same call. Where each thing stands: coast-fountain-plan.js */
import { Mesher, SURF as S } from './kit.js';
import { Mason, C, lathe, look } from './coast-gardens-kit.js';
import { house, raise } from './coast-kit.js';
import { limb } from './coast-trees.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { shelter } from './shelter.js';
import { clamp, rng, TAU } from '../core/util.js';
import { Y, TOP, F, LIP, TANK, HW, WEST, SOUTH, WASH, DINE, GATES, HOPPER } from './coast-fountain-plan.js';

const PALE = 0xe9dcbc, WARM = 0xd9c9a4, LIME = 0xead7b2, LEAD = 0x6d7478, OLD = 0x8a7a62, TILE = 0xb5603c, DARK = 0x1c1712;
const LINEN = [0xe8e0cc, 0xd9cfb8, 0xc9d3d2, 0xe0c9a8, 0xcf8a70, 0x8fa8ac];

/* a flight between two walls' lines, along x, `dir` the way it goes up; drawn a tread at a time and walked as a slope */
function steps(m, x0, x1, z0, z1, y0, y1, dir, o = {}) {
  const n = Math.round((y1 - y0) / 0.2), T = m.t.ink(o.hex || C.flag, S.plain, 0.08), w = (x1 - x0) / n, r = (y1 - y0) / n, foot = o.foot ?? y0 - 0.4;
  for (let i = 0; i < n; i++) {
    const a = dir > 0 ? x0 + i * w : x1 - (i + 1) * w, y = y0 + (i + 1) * r, b = a + w, f = dir > 0 ? a : b;
    look(T, [a, y, z0], [a, y, z1], [b, y, z1], [b, y, z0], 0, 1, 0); look(T, [f, y - r, z0], [f, y - r, z1], [f, y, z1], [f, y, z0], -dir, 0, 0, 0.72, 0.95);
    const lo = o.hung ? Math.max(foot, y - r - 0.28) : foot;
    for (const s of o.sides || [-1, 1]) { const z = s < 0 ? z0 : z1; look(T, [a, lo, z], [b, lo, z], [b, y, z], [a, y, z], 0, 0, s, 0.8, 1); }
    if (o.hung) look(T, [a, lo, z0], [a, lo, z1], [b, lo, z1], [b, lo, z0], 0, -1, 0, 0.6, 0.6);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, at = (x) => y0 + (y1 - y0) * (dir > 0 ? (x + hx) : (hx - x)) / (2 * hx);
  m.zone.floor(cx, cz, hx, hz, 0, (lx) => at(lx)); const k = Math.ceil((x1 - x0) / 0.8);
  for (let i = 0; i < k; i++) { const u = x0 + (i + 0.5) * (x1 - x0) / k, l = (x1 - x0) / k / 2, t = at(u - cx) - l * (y1 - y0) / (x1 - x0) - 0.42, b = o.hung ? t - 0.1 : foot; if (t > b) m.zone.box(u, cz, l, hz, 0, b, t); }
  /* the back of a flight that stands by itself */
  if (!o.hung) { const x = dir > 0 ? x1 : x0; look(T, [x, foot, z0], [x, foot, z1], [x, y1, z1], [x, y1, z0], dir, 0, 0, 0.8, 1); }
}
/* a trough of stone over a box, running along x or z: its bed, and a rim to each side */
function trough(m, x0, x1, z0, z1, bed, top, along) {
  m.s.ink(WARM, S.slab, 0.05); m.block(x0, x1, bed - 0.3, bed, z0, z1); m.s.ink(PALE, S.plain, 0.05); const t = 0.2;
  if (along === 'x') { m.block(x0, x1, bed, top, z0, z0 + t); m.block(x0, x1, bed, top, z1 - t, z1); } else { m.block(x0, x0 + t, bed, top, z0, z1); m.block(x1 - t, x1, bed, top, z0, z1); }
}
/* arches along x between piers: `r` their half width; the faces, the soffits, and what stops a body in them */
function arches(m, xs, z, hw, spring, bed, half, foot) {
  const M = m.s.ink(WARM, S.slab, 0.05); for (const x of xs) m.block(x - half, x + half, foot, bed - 0.3, z - hw, z + hw);
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1] + half, b = xs[i] - half, c = (a + b) / 2, r = (b - a) / 2, rise = Math.min(r, bed - 0.55 - spring), n = 10, P = (k) => { const t = Math.PI * k / n; return [c - Math.cos(t) * r, spring + Math.sin(t) * rise]; };
    for (let k = 0; k < n; k++) { const [x0, y0] = P(k), [x1, y1] = P(k + 1); M.ink(WARM, S.slab, 0.05); for (const s of [-1, 1]) look(M, [x0, y0, z + s * hw], [x1, y1, z + s * hw], [x1, bed - 0.3, z + s * hw], [x0, bed - 0.3, z + s * hw], 0, 0, s); look(M, [x0, y0, z - hw], [x0, y0, z + hw], [x1, y1, z + hw], [x1, y1, z - hw], c - (x0 + x1) / 2, spring - (y0 + y1) / 2 - 0.01, 0, 0.75, 0.75);
      /* the ring of stones, a finger proud */
      M.ink(PALE, S.plain, 0.1); const o = (x, y, d) => [c + (x - c) * (1 + d / r), spring + (y - spring) * (1 + d / rise)]; for (const s of [-1, 1]) { const zz = z + s * (hw + 0.035), p = o(x0, y0, 0), q = o(x1, y1, 0), u = o(x1, y1, 0.32), v = o(x0, y0, 0.32); look(M, [...p, zz], [...q, zz], [...u, zz], [...v, zz], 0, 0, s, 0.95, 1); }
      const lo = Math.min(y0, y1); m.zone.box((x0 + x1) / 2, z, (x1 - x0) / 2, hw, 0, lo, bed - 0.3); }
    M.ink(PALE, S.plain, 0.05); for (const x of [xs[i - 1], xs[i]]) M.box(x, spring - 0.09, z, half + 0.09, 0.09, hw + 0.09);
  }
}
/* iron spikes in a fan across a channel, to keep whoever walks the one from the other */
function fan(m, x, z, y, along) {
  const D = m.d.ink(C.iron, S.plain, 0.03), across = along === 'x'; for (let i = 0; i <= 12; i++) { const t = -1.25 + i * 2.5 / 12, h = 2.5 - 0.25 * Math.abs(t), b = Math.abs(t) > 0.72 ? 0.35 - 0.2 * (Math.abs(t) - 0.7) : 0.0, p = (u, v) => (across ? [x, y + v, z + u] : [x + u, y + v, z]); limb(D, p(t * 0.8, b), p(t, h), 0.02, 0.012); }
  for (const h of [0.55, 1.6]) D.box(x, y + h, z, across ? 0.02 : 1.12, 0.025, across ? 1.12 : 0.02); const hx = across ? 0.09 : 1.2, hz = across ? 1.2 : 0.09; m.zone.box(x, z, hx, hz, 0, y + 0.1, y + 2.5);
}
/* a cloth over a line from a to b: things pegged side by side */
export function washing(M, a, b, R, drop = 0.9, many = 5) {
  const n = 8, P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.35 * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t]; M.at(0, 0, 0).ink(0x8a7a62, S.plain, 0); for (let i = 0; i < n; i++) limb(M, P(i / n), P((i + 1) / n), 0.012, 0.012);
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), sway = 0.05; for (let i = 0; i < many; i++) { const t0 = 0.08 + i * 0.86 / many, w = 0.86 / many * R.range(0.6, 0.92), h = drop * R.range(0.65, 1), p = P(t0), q = P(t0 + w), nz = (b[0] - a[0]) / l, nx = -(b[2] - a[2]) / l; M.ink(R.pick(LINEN), S.cloth, 0.05); const o = R.range(-0.08, 0.08), u = [p[0] + nx * o, p[1] - h, p[2] + nz * o], v = [q[0] + nx * o, q[1] - h * 0.96, q[2] + nz * o]; M.quad(u, v, q, p, 0.86, 0.86, 1, 1, sway, sway, 0, 0); M.quad(v, u, p, q, 0.7, 0.7, 0.82, 0.82, sway, sway, 0, 0); }
}
const ring = (x, z, r, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r]);

/* ---------------- the fountain ---------------- */
/* a body along a line of [u, y, r] in the plane it lies in, round and smoothly lit; `flat` how thin it is from side to side */
function tube(M, P, L, seg = 12, flat = 0.86) {
  const n = L.length, c = M.col, T = L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), O = P(0, 0, 0), dir = (u, h, v) => { const q = P(u, h, v); return [q[0] - O[0], q[1] - O[1], q[2] - O[2]]; };
  const at = (i, j) => { const a = j / seg * TAU, [tu, th] = T[i], [u, h, r] = L[i], k = Math.cos(a), w = Math.sin(a); return [P(u - th * k * r, h + tu * k * r, w * r * flat), dir(-th * k, tu * k, w / flat)]; };
  const put = ([q, d]) => { const l = Math.hypot(...d) || 1, f = 0.72 + 0.28 * clamp(q[1] - Y, 0, 1); M.corner(q[0], q[1], q[2], d[0] / l, d[1] / l, d[2] / l, c.r * f, c.g * f, c.b * f); };
  /* (which way round the corners go depends on the frame: asked of the first face) */
  const A = at(0, 0), B = at(1, 0), D = at(0, 1), e = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]], u = e(A[0], B[0]), v = e(A[0], D[0]), s = (u[1] * v[2] - u[2] * v[1]) * A[1][0] + (u[2] * v[0] - u[0] * v[2]) * A[1][1] + (u[0] * v[1] - u[1] * v[0]) * A[1][2];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = at(i, k), b = at(i + 1, k), d = at(i + 1, k + 1), f = at(i, k + 1); for (const q of s > 0 ? [a, b, d, a, d, f] : [a, d, b, a, f, d]) put(q); }
}
/* a dolphin as masons have always made them, who had never seen one: a great head, lips, a brow, the body going up into a curl. `a` the way it looks */
function dolphin(M, x, y, z, a) {
  const c = Math.cos(a), s = Math.sin(a), P = (u, h, v = 0) => [x + c * u - s * v, y + h, z + s * u + c * v]; M.at(0, 0, 0).ink(PALE, S.plain, 0.05);
  tube(M, P, [[0.5, 0.52, 0.17], [0.42, 0.53, 0.25], [0.24, 0.54, 0.33], [0, 0.55, 0.36], [-0.24, 0.63, 0.345], [-0.42, 0.82, 0.3], [-0.5, 1.08, 0.25], [-0.46, 1.36, 0.2], [-0.3, 1.59, 0.155], [-0.08, 1.71, 0.115], [0.14, 1.72, 0.08], [0.3, 1.65, 0.05]]);
  /* the jaws, wide open, their lips rolled, and the dark between them */
  tube(M, P, [[0.18, 0.72, 0.2], [0.42, 0.78, 0.17], [0.64, 0.86, 0.115], [0.8, 0.96, 0.08], [0.86, 1.03, 0.05], [0.87, 1.06, 0.001]], 10, 1.15); tube(M, P, [[0.18, 0.36, 0.2], [0.42, 0.3, 0.15], [0.62, 0.22, 0.105], [0.72, 0.17, 0.075], [0.76, 0.15, 0.001]], 10, 1.25); M.ink(0x3a3128, S.plain, 0); tube(M, P, [[0.4, 0.54, 0.24], [0.535, 0.54, 0.17], [0.54, 0.54, 0.001]], 10, 0.95);
  M.ink(PALE, S.plain, 0.03); for (const v of [-1, 1]) {
    /* brow, eye, gill, fin */
    limb(M, P(0.2, 0.84, v * 0.2), P(0.42, 0.88, v * 0.2), 0.075, 0.05); lathe(M, ...P(0.32, 0.72, v * 0.245), [[0, -0.05], [0.05, 0], [0, 0.05]], 8, 0.7); for (const h of [0.35, 0.52]) limb(M, P(0.02, h, v * 0.31), P(-0.04, h + 0.16, v * 0.31), 0.035, 0.02);
    for (const f of [1, -1]) { look(M, P(-0.02, 0.44, v * 0.29), P(-0.2, 0.26, v * 0.56), P(-0.42, 0.24, v * 0.66), P(-0.28, 0.56, v * 0.29), -s * v * f, 0.5 * f, c * v * f); look(M, P(0.26, 1.67), P(0.4, 1.86, v * 0.08), P(0.62, 1.86, v * 0.34), P(0.44, 1.68, v * 0.2), 0, f, 0); look(M, P(0.26, 1.67), P(0.44, 1.68, v * 0.2), P(0.6, 1.52, v * 0.3), P(0.36, 1.52, v * 0.06), 0, f, 0); }
  }
  /* the crest down its back */
  for (const [u, h, k] of [[-0.38, 0.98, 0.9], [-0.62, 1.1, 0.4], [-0.68, 1.38, 0.1]]) for (const v of [-1, 1]) { void k; look(M, P(u - 0.02, h - 0.12, 0), P(u - 0.02, h + 0.14, 0), P(u - 0.17, h + 0.12, 0), P(u - 0.14, h, 0), -s * v, 0, c * v); }
  /* what it lies on: waves, as a mason has them */
  M.ink(WARM, S.plain, 0.05).at(x, y, z, -a).box(-0.05, 0.1, 0, 0.6, 0.13, 0.42); M.at(0, 0, 0); for (const v of [-1, 1]) for (let i = 0; i < 3; i++) { const u = -0.45 + i * 0.4; limb(M, P(u, 0.14, v * 0.4), P(u + 0.16, 0.32, v * 0.4), 0.11, 0.07); limb(M, P(u + 0.16, 0.32, v * 0.4), P(u + 0.27, 0.24, v * 0.42), 0.07, 0.03); }
}

export const HEADS = [0.25, 0.75, 1.25, 1.75].map((k) => k * Math.PI);
function* fountain(m, R) {
  const { x, z } = F, M = m.s, D = m.d; M.at(0, 0, 0); m.zone.prism(ring(x, z, F.r - 0.45), Y - 1, Y - 0.02, Y + 0.03);
  /* its rim: a kerb of twenty stones, a lip over them; one at the south is broken low */
  const n = 24; for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU, low = i === 5 || i === 6, h = low ? 0.3 : F.rim, r = F.r - 0.25, hw = Math.tan(Math.PI / n) * F.r * 0.99, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r, yaw = -a;
    M.ink(i % 3 ? 0xdfd0ac : 0xd2c19a, S.block, 0.1).box(cx, Y + h / 2 - 0.05, cz, 0.2, h / 2 + 0.05, hw, yaw, 0.8, 2); if (!low) M.ink(PALE, S.plain, 0.05).box(cx, Y + h - 0.05, cz, 0.27, 0.05, hw + 0.01, yaw);
    m.zone.box(cx, cz, 0.25, hw, yaw, Y - 0.5, Y + h); m.zone.floor(cx, cz, 0.25, hw, yaw, Y + h);
  }
  lathe(M.ink(0xbfae88, S.slab, 0.04), x, Y + 0.03, z, [[F.r - 0.4, 0], [0, 0.001]], 24, 1);
  /* three round steps, and the great round bed the stone lies on */
  let was = 0; F.steps.forEach(([r, h], i) => { const lip = 0.06; lathe(M.ink(i === 2 ? PALE : WARM, S.plain, 0.05), x, Y, z, [[r - lip, was], [r - lip, h - 0.1], [r, h - 0.08], [r, h], [0, h + 0.0005]], 32, 0.85); m.zone.prism(ring(x, z, r), Y - 0.5, Y + h, Y + h); was = h; });
  /* carved waves round the bed's foot */
  D.ink(WARM, S.plain, 0.05); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = a + 0.13; limb(D, [x + Math.cos(a) * 2.02, Y + 0.76, z + Math.sin(a) * 2.02], [x + Math.cos(b) * 2.02, Y + 0.9, z + Math.sin(b) * 2.02], 0.05, 0.035); limb(D, [x + Math.cos(b) * 2.02, Y + 0.9, z + Math.sin(b) * 2.02], [x + Math.cos(b + 0.06) * 2.02, Y + 0.82, z + Math.sin(b + 0.06) * 2.02], 0.035, 0.02); }
  /* four dolphins in the basin, looking out, their mouths open for a thing that has never come */
  yield; for (const a of HEADS) { yield; const px = x + Math.cos(a) * 3.35, pz = z + Math.sin(a) * 3.35; dolphin(D, px, Y + 0.03, pz, a); m.zone.circle(px, pz, 0.5, Y, Y + 1.1); m.zone.circle(px - Math.cos(a) * 0.35, pz - Math.sin(a) * 0.35, 0.3, Y + 1, Y + 1.9); m.f.ink(PALE, S.plain, 0.04).box(px, Y + 0.6, pz, 0.45, 0.6, 0.35, -a); }
  yield; /* four needles of stone on the rim, gold balls on their points: whoever paid for it wanted it seen from the Avenue */
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + (i % 2 ? 0 : 0), px = x + Math.cos(a) * (F.r + 0.3), pz = z + Math.sin(a) * (F.r + 0.3); if (i === 1) continue;   /* the south is left open: it is the way in */
    M.ink(PALE, S.plain, 0.05).box(px, Y + 0.5, pz, 0.5, 0.52, 0.5, 0, 0.8, 2).box(px, Y + 1.07, pz, 0.58, 0.06, 0.58); m.zone.box(px, pz, 0.52, 0.52, 0, Y - 0.5, Y + 1.13); m.zone.floor(px, pz, 0.55, 0.55, 0, Y + 1.13);
    { const q = (h, y) => [[px - h, y, pz - h], [px + h, y, pz - h], [px + h, y, pz + h], [px - h, y, pz + h]], A = q(0.36, Y + 1.13), B = q(0.17, Y + 4.7), T = [px, Y + 5.05, pz]; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; look(M, A[k], A[j], B[j], B[k], [0, 1, 0, -1][k], 0.05, [-1, 0, 1, 0][k], 0.9, 1); M.tri(B[j], B[k], T); } m.zone.box(px, pz, 0.32, 0.32, 0, Y + 1.1, Y + 4.8); }
    M.ink(WARM, S.plain, 0.04); for (const [h, w] of [[1.5, 0.37], [3.9, 0.235]]) M.box(px, Y + h, pz, w, 0.05, w); D.ink(WARM, S.plain, 0.05); for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = 0.51; lathe(D, px + ox * k, Y + 0.42, pz + oz * k, [[0, 0], [0.12, 0.05], [0.17, 0.17], [0.12, 0.29], [0, 0.34]], 9, 0.8); }
    lathe(D.ink(0xe0b45a, S.gilt, 0), px, Y + 4.98, pz, [[0, 0], [0.12, 0.06], [0.17, 0.18], [0.12, 0.3], [0, 0.36]], 10, 0.9);
  }
  /* the leaves of all the autumns there have been */
  const G = m.d.ink(0xa58a48, S.plain, 0.4); for (let i = 0; i < 150; i++) { const a = R() * TAU, r = i % 3 ? R.range(3.0, 4.1) : R.range(3.7, 4.12), w = R.range(0.05, 0.1), h = Y + 0.04 + R() * (r > 3.8 ? 0.09 : 0.02), t = R() * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, u = Math.cos(t) * w, v = Math.sin(t) * w; G.ink([0xa58a48, 0x8a6a3a, 0xb0703a, 0x6f7a44][i % 4], S.plain, 0.2); look(G, [px - u, h, pz - v], [px + v * 0.6, h + 0.015, pz - u * 0.6], [px + u, h + 0.01, pz + v], [px - v * 0.6, h, pz + u * 0.6], 0, 1, 0); }
}

/* ---------------- the way of the water ---------------- */
function* works(m) {
  const T = TANK, M = m.s; M.at(0, 0, 0);
  /* the terrace: a wall to the square, its top paved, a rail but for the stair's head */
  M.ink(WARM, S.slab, 0.05); m.block(176, 230, 34.8, TOP, LIP - 6, LIP, { foot: 0.85 }); M.ink(PALE, S.plain, 0.05); M.box(209, TOP - 0.09, LIP + 0.06, 20.5, 0.1, 0.1);
  for (let x = 206.5; x < 224; x += 4) M.ink(WARM, S.slab, 0.05).box(x, 37.9, LIP + 0.12, 0.45, 1.85, 0.14, 0, 0.85);
  m.rail(190.4, LIP - 0.25, 202.3, LIP - 0.25, TOP); m.rail(204.9, LIP - 0.25, 229.8, LIP - 0.25, TOP);
  /* up to it from the square, along its face */
  steps(m, 197, 202.6, LIP, LIP + 1.8, Y, TOP, 1, { sides: [1] }); M.ink(WARM, S.slab, 0.05); m.block(202.6, 204.8, 35, TOP, LIP, LIP + 1.8);
  M.ink(PALE, S.plain, 0.05); m.block(202.6, 204.8, TOP, TOP + 0.9, LIP + 1.5, LIP + 1.8); m.block(204.5, 204.8, TOP, TOP + 0.9, LIP, LIP + 1.5); yield;
  /* the cistern: a box of water as big as a house, with blind arches on its face and a lion who has always dribbled */
  M.ink(0xdccca6, S.slab, 0.05); m.block(T.x0, T.x1, TOP - 1, T.in, T.z0, T.z1); M.ink(PALE, S.plain, 0.05); M.box((T.x0 + T.x1) / 2, TOP + 0.35, (T.z0 + T.z1) / 2, 6.14, 0.36, 3.34); M.box((T.x0 + T.x1) / 2, T.in - 0.12, (T.z0 + T.z1) / 2, 6.16, 0.14, 3.36);
  M.ink(WARM, S.slab, 0.05); m.block(T.x0, T.x1, T.in, T.y, T.z1 - 1, T.z1); m.block(T.x0, T.x1, T.in, T.y, T.z0, T.z0 + 1); m.block(T.x1 - 1, T.x1, T.in, T.y, T.z0 + 1, T.z1 - 1); m.block(T.x0, T.x0 + 1, T.in, T.y, T.z0 + 1, T.mouth - 0.45); m.block(T.x0, T.x0 + 1, T.in, T.y, T.mouth + 0.45, T.z1 - 1); m.block(T.x0, T.x0 + 1, T.in, T.in + 0.3, T.mouth - 0.45, T.mouth + 0.45);
  for (let i = 0; i < 4; i++) { const x = 196.5 + i * 3; M.ink(PALE, S.plain, 0.05).box(x - 1.5 + (i ? 0 : 0.35), 42.8, T.z1 + 0.09, 0.3, 2.2, 0.1); if (i === 3) M.box(206.65, 42.8, T.z1 + 0.09, 0.3, 2.2, 0.1); const r = 0.85, cy = 43.2, n = 8; M.ink(0x8f8263, S.slab, 0.04); for (let k = 0; k < n; k++) { const a = Math.PI * k / n, b = Math.PI * (k + 1) / n, p = [x - Math.cos(a) * r, cy + Math.sin(a) * r], q = [x - Math.cos(b) * r, cy + Math.sin(b) * r]; look(M, [p[0], 40.75, T.z1 + 0.012], [q[0], 40.75, T.z1 + 0.012], [...q, T.z1 + 0.012], [...p, T.z1 + 0.012], 0, 0, 1, 0.8, 1); } }
  /* the stair up behind it, from the lane's side */
  steps(m, 199.1, 207.5, T.z0 - 1.4, T.z0, TOP, T.y, -1, { sides: [-1] }); M.ink(WARM, S.slab, 0.05); m.block(197.5, 199.1, TOP - 1, T.y, T.z0 - 1.4, T.z0); M.ink(PALE, S.plain, 0.05); m.block(197.2, 197.5, TOP - 1, T.y + 0.8, T.z0 - 1.4, T.z0); m.block(197.2, 199.1, TOP - 1, T.y + 0.8, T.z0 - 1.7, T.z0 - 1.4);
  yield;
  /* the flume to the roofs, over the terrace's end; along the eaves; over the arches */
  const W = WEST, Q = SOUTH, x0 = W.x - HW, x1 = W.x + HW; trough(m, x1, T.x0, T.mouth - HW, T.mouth + HW, W.bed, W.top, 'x'); arches(m, [W.x, T.x0 + 0.62], T.mouth, HW, 41.3, W.bed, 0.6, TOP - 0.5);
  M.ink(WARM, S.slab, 0.05); m.block(x0, x1, W.bed - 0.3, W.bed, T.mouth - HW, T.mouth + HW); M.ink(PALE, S.plain, 0.05); m.block(x0, x1, W.bed, W.top, T.mouth - HW, T.mouth - HW + 0.2); m.block(x0, x0 + 0.2, W.bed, W.top, T.mouth - HW + 0.2, T.mouth + HW);
  trough(m, x0, x1, T.mouth + HW, Q.z - 1.4, W.bed, W.top, 'z'); for (let z = -485.2; z < -462; z += 1.55) { if (z < LIP - 0.2) continue; M.ink(PALE, S.plain, 0.06).box(W.x - 0.1, W.bed - 0.5, z, 0.5, 0.2, 0.14).box(W.x - 0.35, W.bed - 0.78, z, 0.3, 0.14, 0.13); }
  M.ink(WARM, S.slab, 0.05); m.block(x0 - 0.2, x1 + 0.2, 35.5, Q.bed - 0.3, Q.z - 1.4, Q.z + 0.9); M.ink(PALE, S.plain, 0.05).box(W.x, Q.bed - 0.4, Q.z - 0.25, 1.0, 0.1, 1.25); M.ink(WARM, S.slab, 0.05); m.block(x0, x1, Q.bed - 0.3, Q.bed, Q.z - 1.4, Q.z + HW); M.ink(PALE, S.plain, 0.05); m.block(x0, x0 + 0.2, Q.bed, W.top, Q.z - 1.4, Q.z + HW); m.block(x0 + 0.2, x1, Q.bed, Q.top, Q.z + HW - 0.2, Q.z + HW); m.block(x1 - 0.2, x1, Q.bed, Q.top, Q.z - 1.4, Q.z - HW);
  /* (the trough's south end is one with the first pier; the last of its rim on the north is let down, for the hopper) */
  arches(m, Q.piers, Q.z, HW, 40.1, Q.bed, 0.5, 35.5); trough(m, x1, HOPPER.x - 0.4, Q.z - HW, Q.z + HW, Q.bed, Q.top, 'x'); M.ink(WARM, S.slab, 0.05); m.block(HOPPER.x - 0.4, Q.x1, Q.bed - 0.3, Q.bed, Q.z - HW, Q.z + HW); M.ink(PALE, S.plain, 0.05); m.block(HOPPER.x - 0.4, WASH.x0, Q.bed, Q.top, Q.z + HW - 0.2, Q.z + HW); m.block(HOPPER.x - 0.4, WASH.x0, Q.bed, Q.bed + 0.12, Q.z - HW, Q.z - HW + 0.2); m.block(WASH.x0 - 0.1, WASH.x0 + 0.3, Q.bed, Q.bed + 0.3, Q.z - HW, Q.z + HW);
  fan(m, 192, T.mouth, W.bed, 'x'); fan(m, 191.4, Q.z, Q.bed, 'x'); yield;
  /* the hopper, the pipe down the laundry's face, and along the ground to the basin: old lead, banded */
  const D = m.d, H = HOPPER; lathe(D.ink(LEAD, S.plain, 0.05), H.x, H.y - 0.75, H.z, [[0.16, 0], [0.2, 0.1], [0.42, 0.55], [0.46, 0.75], [0.4, 0.75], [0.3, 0.4]], 12, 0.7); limb(D, [H.x, H.y - 0.6, H.z], [H.x, Y + 0.3, H.z], 0.15, 0.15); for (const y of [41, 39.6, 38.2, 37]) D.ink(0x596064, S.plain, 0.03).drum(H.x, y, H.z, 0.19, 0.19, 0.14, 10);
  m.zone.box(H.x, H.z, 0.2, 0.2, 0, Y - 0.2, H.y - 0.1);
  { const dx = F.x - H.x, dz = F.z - H.z, l = Math.hypot(dx, dz), e = (l - F.r + 0.3) / l, B = [H.x + dx * e, Y + 0.1, H.z + dz * e], A = [H.x, Y + 0.16, H.z], n = 6; D.ink(LEAD, S.plain, 0.05); limb(D, [H.x, Y + 0.32, H.z], A, 0.17, 0.17); limb(D, A, B, 0.15, 0.15); for (let i = 1; i < n; i++) { const t = i / n, p = [A[0] + (B[0] - A[0]) * t, Y + 0.13, A[2] + (B[2] - A[2]) * t], k = 0.07 / l; D.ink(0x596064, S.plain, 0.03); limb(D, [p[0] - dx * k, p[1], p[2] - dz * k], [p[0] + dx * k, p[1], p[2] + dz * k], 0.195, 0.195); }
    m.zone.floor((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, l * e / 2, 0.14, Math.atan2(-dz, dx), Y + 0.27); m.f.ink(LEAD, S.plain, 0.03).box((A[0] + B[0]) / 2, Y + 0.13, (A[2] + B[2]) / 2, l * e / 2, 0.13, 0.13, Math.atan2(-dz, dx)); }
  m.f.ink(LEAD, S.plain, 0.03).box(H.x, 39.2, H.z, 0.15, 3.1, 0.15);
  /* the frames the three gates run in: two posts and a beam */
  for (const q of GATES) { const o = q.runs === 'x', w = 0.56, y0 = q.sill - 0.05, y1 = q.y + 0.94; for (const s of [-1, 1]) { D.ink(OLD, S.wood, 0.08).box(q.x + (o ? 0 : s * w), (y0 + y1) / 2, q.z + (o ? s * w : 0), 0.075, (y1 - y0) / 2, 0.075); } D.box(q.x, y1, q.z, o ? 0.1 : 0.72, 0.075, o ? 0.72 : 0.1); m.zone.box(q.x, q.z, o ? 0.1 : 0.7, o ? 0.7 : 0.1, 0, q.sill, y1 + 0.1); m.f.ink(OLD, S.wood, 0.05).box(q.x, (y0 + y1) / 2, q.z, o ? 0.08 : 0.6, (y1 - y0) / 2, o ? 0.6 : 0.08); }
}

/* ---------------- the way up to the roofs, from the terrace ---------------- */
function woodshed(m) {
  const M = m.d; M.ink(OLD, S.wood, 0.1); /* a lean-to against the end house's gable, logs in it, and a water butt upon a box */
  const box = (x0, x1, y0, y1, z0, z1, hex, surf) => { m.s.ink(hex, surf, 0.08); m.block(x0, x1, y0, y1, z0, z1); };
  box(183.4, 187.6, TOP - 0.5, 41.55, -484.4, -482.1, OLD, S.wood); m.s.ink(TILE, S.plain, 0.1); m.block(183.2, 187.8, 41.55, 41.68, -484.6, -482.05); M.ink(0x6b4f34, S.wood, 0.2); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) M.at(183.7 + i * 0.44, TOP + 0.2 + k * 0.36, -484.41).drum(0, 0, 0, 0.001, 0.001, 0.001, 3).box(0, 0, 0, 0.17, 0.15, 0.03); M.at(0, 0, 0);
  box(185.8, 187.5, 41.68, 43.0, -483.3, -482.05, 0xcdbb94, S.slab); m.s.ink(PALE, S.plain, 0.05); m.block(185.7, 187.6, 43, 43.12, -483.4, -482.02);
}

/* ---------------- the laundry: a real house, all its floors ---------------- */
function* laundry(m, R) {
  const L = WASH, M = m.s, t = 0.3, D = m.d, wall = (x0, x1, y0, y1, z0, z1) => { M.ink(LIME, S.plaster, 0.04); m.block(x0, x1, y0, y1, z0, z1, { stand: y1 > L.top }); }, X0 = L.x0 + t, X1 = L.x1 - t, Z0 = L.z0 + t, Z1 = L.z1 - t, P = L.top + 0.85;
  /* a wall along x or z with openings [from, to, sill, head] in it */
  const pierced = (ax, at, a0, a1, holes) => { const B = (u0, u1, y0, y1) => (u1 - u0 > 0.01 && y1 - y0 > 0.01 ? (ax === 'x' ? wall(u0, u1, y0, y1, at, at + t) : wall(at, at + t, y0, y1, u0, u1)) : 0), us = [...new Set([a0, a1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q); for (let i = 1; i < us.length; i++) { const u0 = us[i - 1], u1 = us[i], H = holes.filter((h) => h[0] < u1 - 0.01 && h[1] > u0 + 0.01).sort((p, q) => p[2] - q[2]); let y = 35.4; for (const h of H) { B(u0, u1, y, h[2]); y = h[3]; } B(u0, u1, y, P); }
    for (const h of holes) { if (h[2] > L.f0 + 0.3) { const y = h[2] - 0.05; M.ink(PALE, S.plain, 0.04); if (ax === 'x') M.box((h[0] + h[1]) / 2, y, at + t / 2, (h[1] - h[0]) / 2 + 0.12, 0.05, t / 2 + 0.08); else M.box(at + t / 2, y, (h[0] + h[1]) / 2, t / 2 + 0.08, 0.05, (h[1] - h[0]) / 2 + 0.12); } const out = ax === 'x' ? (at > -460 ? 1 : -1) : (at < 216 ? -1 : 1), o = at + (out > 0 ? t + 0.03 : -0.03); if (h[2] > L.f0 + 0.3) for (const e of [-1, 1]) { const c = e < 0 ? h[0] - 0.3 : h[1] + 0.3; D.ink(0x93a08b, S.wood, 0.06); if (ax === 'x') D.box(c, (h[2] + h[3]) / 2, o, 0.28, (h[3] - h[2]) / 2, 0.03); else D.box(o, (h[2] + h[3]) / 2, c, 0.03, (h[3] - h[2]) / 2, 0.28); } } };
  const f0 = L.f0, f1 = L.f1; pierced('x', L.z1 - t, L.x0, L.x1, [[219.4, 220.7, f0, f0 + 2.25], [215.6, 216.9, f0 + 1, f0 + 2.3], [218, 219.1, f1 + 0.9, f1 + 2.3]]); pierced('z', L.x0, L.z0 + t, L.z1 - t, [[-460.55, -459.45, L.top, P], [-462.0, -460.95, f1 + 0.8, f1 + 2.2], [L.z0 + 1.0 + 0.9, L.z0 + 3.0, f0 + 1.1, f0 + 2.3]].filter((h) => h[1] - h[0] > 0.9)); yield;
  pierced('z', L.x1 - t, L.z0 + t, L.z1 - t, [[-460.9, -459.7, f0 + 1, f0 + 2.3], [-460.9, -459.7, f1 + 0.9, f1 + 2.3]]); wall(L.x0, L.x1, 35.4, P, L.z0, L.z0 + t);
  /* the terrace's edge: open to the west, where the water comes in over the arches */
  /* floors: the ground, the garret's, the terrace, each with its hole for the stair */
  const W = S.wood; M.ink(0xb9a482, S.slab, 0.06); m.block(X0, X1, 35.4, f0, Z0, Z1); M.ink(0x9a7a52, W, 0.07); const slab = (x0, x1, y, z0, z1, th = 0.22) => m.block(x0, x1, y - th, y, z0, z1);
  slab(X0, X1, f1, -461.9, Z1); slab(X0, 215.5, f1, Z0, -461.9); M.ink(0xc9b08a, S.slab, 0.06); slab(X0, X1, L.top, Z0, -458.7, 0.25); slab(X0, 217.2, L.top, -458.7, Z1, 0.25); slab(220.9, X1, L.top, -458.7, Z1, 0.25);
  M.ink(0x7a5c3e, W, 0.06); for (const x of [216, 218.2, 220.4]) { M.box(x, f1 - 0.32, -460, 0.09, 0.1, 1.9); M.box(x, L.top - 0.36, -460.8, 0.09, 0.11, 2.1); }
  steps(m, 215.5, 220.7, Z0, -461.9, f0, f1, -1, { hex: 0x9a7a52, hung: true }); steps(m, 215.7, 220.9, -458.7, Z1, f1, L.top, 1, { hex: 0x9a7a52, hung: true }); yield;
  /* rails, and a little roof of tiles over the stair's head */
  D.ink(OLD, W, 0.08); const bar = (x0, x1, z, y) => { for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 5) D.box(x, y + 0.45, z, 0.035, 0.45, 0.035); D.box((x0 + x1) / 2, y + 0.9, z, (x1 - x0) / 2 + 0.04, 0.035, 0.045); m.zone.box((x0 + x1) / 2, z, (x1 - x0) / 2, 0.06, 0, y - 0.1, y + 0.92); }; bar(215.6, 221.6, -461.84, f1); bar(217.2, 220.9, -458.76, L.top); D.box(217.16, L.top + 0.45, -458.15, 0.04, 0.45, 0.55); m.zone.box(217.16, -458.15, 0.06, 0.55, 0, L.top - 0.1, L.top + 0.92);
  for (const [x, z] of [[217.2, -458.8], [221.6, -458.8]]) D.box(x, L.top + 1.15, z, 0.06, 1.2, 0.06); M.ink(TILE, S.plain, 0.1); { const x0 = 216.9, x1 = 222.1, a = [L.top + 2.35, -459.1], b = [L.top + 1.85, -457.1]; for (const [o, ny] of [[0, 1], [-0.09, -1]]) look(M, [x0, a[0] + o, a[1]], [x0, b[0] + o, b[1]], [x1, b[0] + o, b[1]], [x1, a[0] + o, a[1]], 0, ny, 0.2, ny > 0 ? 1 : 0.6, ny > 0 ? 1 : 0.6); look(M, [x0, a[0] - 0.09, a[1]], [x1, a[0] - 0.09, a[1]], [x1, a[0], a[1]], [x0, a[0], a[1]], 0, 0, -1); look(M, [x0, b[0] - 0.09, b[1]], [x1, b[0] - 0.09, b[1]], [x1, b[0], b[1]], [x0, b[0], b[1]], 0, 0, 1); for (const [x, s] of [[x0, -1], [x1, 1]]) look(M, [x, a[0] - 0.09, a[1]], [x, b[0] - 0.09, b[1]], [x, b[0], b[1]], [x, a[0], a[1]], s, 0, 0); M.ink(0xa04f33, S.plain, 0.1); for (let x = x0 + 0.15; x < x1; x += 0.3) limb(M, [x, a[0] + 0.02, a[1]], [x, b[0] + 0.02, b[1]], 0.055, 0.055); }
  for (const x of [217.05, 221.75]) D.ink(OLD, W, 0.05).box(x, L.top + 1.35, L.z1 - 0.12, 0.06, 0.55, 0.06); shelter({ id: 'coast:fountain:laundry', zone: 'coast', kind: 'wood', x: 218, z: -460.3, hx: 3.7, hz: 2.7, top: f1 + 3.2, floor: 35 });
  /* below: two tubs, a copper on its hearth, baskets; the sheets that have not been taken up yet */
  const tub = (x, z, r, h, y) => { D.ink(0x9c7a4c, W, 0.1).at(x, y, z).drum(0, 0, 0, r * 0.88, r, h, 12, false); D.ink(C.iron, S.plain).drum(0, h * 0.25, 0, r * 0.93, r * 0.95, 0.05, 12, false).drum(0, h * 0.75, 0, r * 0.99, r, 0.05, 12, false); D.ink(0xaebfc2, S.plain, 0.03).drum(0, h * 0.8, 0, r * 0.93, r * 0.93, 0.01, 12); D.at(0, 0, 0); m.zone.circle(x, z, r, y - 0.2, y + h); };
  tub(215.4, -459.5, 0.55, 0.62, f0); tub(217.3, -460.3, 0.62, 0.6, f0); M.ink(0xa08e70, S.stone, 0.08); m.block(220.6, X1, f0, f0 + 0.75, -462.0 + 0.6, -460.3); lathe(D.ink(0xa85f38, S.plain, 0.05), 221.15, f0 + 0.75, -460.85, [[0.42, 0], [0.46, 0.2], [0.4, 0.34], [0.36, 0.34], [0.34, 0.2]], 12, 0.7); D.ink(0xdfe6e4, S.plain, 0).drum(221.15, f0 + 1.0, -460.85, 0.37, 0.37, 0.01, 12); D.ink(DARK, S.plain).box(220.59, f0 + 0.32, -460.85, 0.015, 0.2, 0.26);
  washing(D, [214.4, f0 + 2.5, -460.9], [221.6, f0 + 2.5, -460.9], R, 1.0, 6); washing(D, [215.0, f1 + 2.7, -459.5], [221.6, f1 + 2.7, -459.5], R, 0.9, 3);
  /* the garret: a bed not made, a chair, a trunk */
  M.ink(0x7a5c3e, W, 0.06); m.block(219.3, 221.5, f1, f1 + 0.36, -461.6, -460.6); D.ink(0xe0d6c0, S.cloth, 0.04).box(220.4, f1 + 0.43, -461.1, 1.06, 0.09, 0.48).ink(0x8fa8ac, S.cloth, 0.05).box(219.95, f1 + 0.5, -461.05, 0.55, 0.06, 0.5, 0.12).ink(0xefe8d6, S.cloth, 0.03).box(221.2, f1 + 0.56, -461.1, 0.2, 0.08, 0.34, 0.1); M.ink(0x6b4a2e, W, 0.05); m.block(214.4, 215.0, f1, f1 + 0.5, -460.6, -459.7);
  /* the terrace: four lines of sheets, a basket, pots */
  for (const [z, k] of [[-462.5, 5], [-461.6, 4]]) washing(D, [215.0, L.top + 2.1, z], [221.6, L.top + 2.1, z], R, 1.25, k); for (const x of [215.0, 221.6]) for (const z of [-462.5, -461.6]) { D.ink(OLD, W, 0.08).box(x, L.top + 1.08, z, 0.04, 1.08, 0.04); m.zone.circle(x, z, 0.06, L.top, L.top + 2.1); }
  for (const [x, z, y] of [[218.8, -460.3, L.top], [214.95, -457.75, f0]]) { D.ink(0xb08c52, S.cloth, 0.1).at(x, y, z).drum(0, 0, 0, 0.24, 0.32, 0.28, 11, false); D.ink(0xe8e0cc, S.cloth, 0.05).drum(0, 0.2, 0, 0.29, 0.2, 0.16, 9); D.at(0, 0, 0); }
  /* by its open door: a line across the lane's mouth, a stool */
  washing(D, [214.6, 40.4, L.z1 + 0.25], [219.0, 40.6, L.z1 + 0.25], R, 0.9, 5); m.f.ink(0xe0d6c0, S.cloth, 0.1).box(218.3, L.top + 1.4, -462.05, 2.6, 0.55, 0.5);
}

/* ---------------- the house where they dine: its balcony, and the stair down its side ---------------- */
function balcony(m) {
  const q = DINE, M = m.s, D = m.d, z1 = q.z1, z0 = q.z0, y = q.y; M.ink(PALE, S.plain, 0.04); m.block(q.x0, q.x, y - 0.34, y, z0, z1); M.box((q.x0 + q.x) / 2, y - 0.42, (z0 + z1) / 2, (q.x - q.x0) / 2 - 0.12, 0.1, (z1 - z0) / 2 - 0.12);
  for (const z of [z0 + 0.4, (z0 + z1) / 2, z1 - 0.4]) { M.ink(WARM, S.slab, 0.04).box(q.x0 + 0.4, Y + 0.35, z, 0.36, 0.42, 0.36); lathe(M.ink(PALE, S.plain, 0.03), q.x0 + 0.4, Y + 0.75, z, [[0.3, 0], [0.24, 0.12], [0.25, 0.3], [0.2, y - Y - 1.9], [0.3, y - Y - 1.55], [0.36, y - Y - 1.25]], 14, 0.8); m.zone.box(q.x0 + 0.4, z, 0.3, 0.3, 0, Y - 0.5, y - 0.5); }
  m.rail(q.x0 + 0.22, z0 + 0.22, q.x0 + 0.22, z1 - 0.22, y); m.rail(q.x0 + 0.22, z1 - 0.22, q.x - 0.1, z1 - 0.22, y); m.rail(q.x0 + 0.22, z0 + 0.22, 212.5, z0 + 0.22, y);
  /* a screen with a vine on it, to the south: the laundry is that way */
  D.ink(OLD, S.wood, 0.08); for (let i = 0; i <= 6; i++) { const x = q.x0 + 0.3 + i * 0.68; D.box(x, y + 1.7, z1 - 0.12, 0.025, 1.1, 0.025); } for (const h of [1.1, 1.6, 2.1, 2.7]) D.box((q.x0 + q.x) / 2 + 0.1, y + h, z1 - 0.12, 2.1, 0.025, 0.025); m.zone.box((q.x0 + q.x) / 2, z1 - 0.12, 2.2, 0.08, 0, y, y + 2.8); const R = rng('coast:fountain:vine'); for (let i = 0; i < 46; i++) { const x = R.range(q.x0 + 0.3, q.x - 0.1), h = R.range(0.9, 2.85), r = R.range(0.14, 0.28); m.v.ink([C.box, C.bright, 0x4a6e30][i % 3], 0, 0.1).box(x, y + h, z1 - 0.12 + R.range(-0.08, 0.1), r, r * 0.7, 0.1, R.range(-0.5, 0.5)); }
  /* the table: a cloth to the floor, plates, a jug, a loaf, a lamp; four chairs, two pushed in at each side */
  const [tx, tz] = q.table, hx = 0.55, hz = 1.15; D.ink(0xefe8d6, S.cloth, 0.03).box(tx, y + 0.42, tz, hx, 0.34, hz, 0, 0.75); D.box(tx, y + 0.765, tz, hx + 0.02, 0.012, hz + 0.02); m.zone.box(tx, tz, hx, hz, 0, y - 0.1, y + 0.78); m.zone.floor(tx, tz, hx, hz, 0, y + 0.78);
  for (const [s, o] of SEATS) { const cx = tx + s * 0.98, cz = tz + o; D.ink(0x6b4a2e, S.wood, 0.05).box(cx, y + 0.44, cz, 0.22, 0.03, 0.22); for (const a of [-1, 1]) for (const b of [-1, 1]) D.box(cx + a * 0.18, y + 0.21, cz + b * 0.18, 0.025, 0.21, 0.025); D.box(cx + s * 0.21, y + 0.74, cz, 0.02, 0.28, 0.21); m.zone.box(cx + s * 0.08, cz, 0.28, 0.26, 0, y - 0.1, y + 1.0); D.ink(0xe8e2d2, S.plain, 0.02).drum(tx + s * 0.32, y + 0.78, cz, 0.14, 0.17, 0.02, 14); D.ink([0xb0703a, 0x7f9a56, 0xc9a060, 0x9a4a30][(s > 0 ? 2 : 0) + (o > 0 ? 1 : 0)], S.plain, 0.1).drum(tx + s * 0.32, y + 0.8, cz, 0.09, 0.05, 0.035, 9); D.ink(0x8fa8ac, S.plain, 0.02).drum(tx + s * 0.2, y + 0.78, cz - 0.24, 0.03, 0.045, 0.12, 8); }
  lathe(D.ink(0xb4683f, S.plain, 0.03), tx, y + 0.78, tz - 0.2, [[0.07, 0], [0.12, 0.1], [0.11, 0.2], [0.05, 0.27], [0.07, 0.33]], 10); D.ink(0xc98d4e, S.plain, 0.08).box(tx + 0.02, y + 0.84, tz + 0.18, 0.09, 0.055, 0.2, 0.3); D.ink(0xe8e0cc, S.plain, 0).drum(tx, y + 0.78, tz + 0.62, 0.03, 0.03, 0.2, 8); D.ink(0xffd9a0, S.window, 0).drum(tx, y + 0.98, tz + 0.62, 0.02, 0.004, 0.07, 6);
  /* the way out onto it, standing open: the room behind is only a light */
  D.ink(PALE, S.plain, 0.03); const dz = -469.0; for (const s of [-1, 1]) D.box(q.x - 0.06, y + 1.3, dz + s * 0.85, 0.12, 1.3, 0.12); D.box(q.x - 0.06, y + 2.68, dz, 0.16, 0.12, 1.05); D.ink(0x98836a, S.window, 0.02).box(q.x - 0.03, y + 1.28, dz, 0.03, 1.28, 0.74); for (const s of [-1, 1]) D.ink(0xd9694a, S.cloth, 0.04).box(q.x - 0.1, y + 1.3, dz + s * 0.6, 0.03, 1.22, 0.16);
  /* the stair: along the house's north side, down to the lane, with a gate at its foot that opens from within */
  const s0 = 214, s1 = q.foot, a = z0 - 1.55, b = z0 - 0.12; M.ink(PALE, S.plain, 0.04); m.block(212.5, s0, y - 0.34, y, a, z0); m.block(212.5, s0, y - 0.34, y, z0, z0 + 0.4, { solid: false }); m.block(212.5, 212.8, y, y + 0.85, a, z0 + 0.1); m.block(212.8, s0, y, y + 0.85, a, a + 0.3); M.ink(WARM, S.slab, 0.04); m.block(212.6, 213.2, Y - 0.6, y - 0.34, a + 0.1, a + 0.7);
  steps(m, s0, s1, a + 0.25, b, Y, y, -1, { foot: 35.4, sides: [-1, 1] }); const n = 14; for (let i = 0; i < n; i++) { const x0 = s0 + (s1 - s0) * i / n, x1 = s0 + (s1 - s0) * (i + 1) / n, h = y - (y - Y) * (x0 - s0) / (s1 - s0); M.ink(WARM, S.slab, 0.04); m.block(x0, x1, 35.4, Math.max(h + 0.75, Y + 2.7), a, a + 0.26); if (x1 > 225) m.block(Math.max(x0, 225), x1, 35.4, Y + 2.7, b, b + 0.26); }
  M.ink(PALE, S.plain, 0.04).box(s1 + 0.02, Y + 2.8, (a + b) / 2 + 0.13, 0.2, 0.16, 0.95);
}
export const SEATS = [[-1, -0.55], [-1, 0.55], [1, -0.55], [1, 0.55]], GATE = { x: DINE.foot + 0.02, z: DINE.z0 - 0.7, hz: 0.6, h: 2.6 };

/* ---------------- all of it ---------------- */
export function* buildSquare(g, zone) {
  const m = new Mason(zone), R = rng('coast:fountain'); yield* fountain(m, R); yield; yield* works(m); yield; woodshed(m); yield* laundry(m, R); yield; balcony(m); yield;
  /* the kit's houses: three under the flume, one that dines */
  const row = [['old', 3, 462, -478.7, 6.5], ['sailor', 3, 462, -472.1, 6.7], ['old', 3, 231, -465.5, 6.5]], sheets = [], ground = (x, z) => (x < 177 && z < LIP ? 38 : 36.05); let prev = null;
  for (const [i, [lk, n, seed, z, w]] of row.entries()) { const spec = { look: lk, w, d: 10.6, storeys: n, roof: 'side', chimney: 1, seed, party: { left: i > 0, right: i < 2 }, dress: { L: false, R: false, B: false } }, place = (x) => ({ x, z, yaw: Math.PI / 2, floor: 36.2 + (i === 1 ? 0.02 : 0), low: 35.9, ground }), h0 = house(spec, place(183)); sheets.push(house(spec, place(188.42 - h0.zt))); prev = h0; }
  void prev; sheets.push(house({ look: 'avenue', w: DINE.w, d: DINE.d, storeys: 3, roof: 'flat', chimney: 1, seed: 693, party: { left: false, right: true } }, { x: DINE.x + DINE.d / 2, z: DINE.z, yaw: -Math.PI / 2, floor: 36.25, low: 35.9, ground })); const H = raise(g, zone, sheets, 'fountain'); yield;
  /* the square: a seat for two under the olive, lanterns, and washing between two of the needles */
  m.bench(194.6, Y, -478.4, 0.6, 1); m.bench(208.2, Y, -465.2, 0, -1); m.lantern(193.2, Y, -464.6); m.lantern(208.6, Y, -478.6); m.lantern(203.9, TOP, -483.2);
  const N = yield* m.meshes('coast:fountain'); g.add(N.s, N.t, N.v); nearFar(g, 'coast:fountain:lod', [F.x, 40, F.z], N.d, N.f, 85);
  const line = new Mesher(38101); washing(line, [F.x - F.r - 0.3, Y + 2.7, F.z], [F.x + 0.1, Y + 2.75, F.z - F.r - 0.3], rng('coast:fountain:line'), 1.0, 6); const L = line.mesh('coast:fountain:line'); g.add(L);
  return { line: L, district: H, lit: [...H.lit, ...m.lamps.map((l) => [l.x, l.y, l.z, 1, 0.62, 0.3, 9]), [DINE.table[0], DINE.y + 1.2, DINE.table[1], 1, 0.66, 0.36, 8]], lamps: m.lamps.map((l) => ({ ...l, zone: 'coast', size: 1.1 })) };
}
void THREE;
