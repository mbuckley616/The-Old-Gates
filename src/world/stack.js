/* global THREE */
// A stack of the sea (Session 3837; the five rings' rocks, world/fiverings.js): a sheer rock of layered stone, broad where the waves cut it and undercut there,
// split down its joints, leaning, with turf hanging over its edge, white down the side the birds have, weed and barnacles at the water and surf round its foot.
//   A stack is a table: round it in columns, and up each column a line of points, [how far out, how high]. It is drawn from the table and it is solid by the same
// table (`stackField`, which a zone takes as its `rock`: world/collide.js, as world/searock.js is), so an overhang is a roof, a ledge is a floor, and nothing is
// stopped by what is not drawn. A line may go in and out as it goes up but never down, so there are no caves in one: a rock with a gap in it is two stacks.
//   `P`: x, z; `top`, `low`; `foot`, `waist`, `crown` (metres out, at the water, half way and at the top); `long` and `turn` (drawn out along one line); `sides`
// (how many great joints face it); `lean` [x, z] of its top; `clefts` [[degrees, half width in degrees, depth, from what height]]; `notch` [degrees, half width,
// depth]; `dip` (how the beds lean); `white` (degrees, the birds' side); `bare` (no turf); `sheer`, a height over which its beds hold nobody up, so that whoever falls short goes all the way down. `shape(a, y, r)` has the last word, and `line(a)` a height at which it may step.
import { SURF } from './kit.js';
import { U } from '../render/shared.js';
import { clamp, lerp, rng, smooth, vnoise } from '../core/util.js';

const D = Math.PI / 180, TAU = Math.PI * 2, off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const BEDS = [[0.31, 0.265, 0.2], [0.23, 0.2, 0.16], [0.36, 0.31, 0.225], [0.175, 0.155, 0.13], [0.29, 0.245, 0.185]], WEED = [0.045, 0.05, 0.02], CRUST = [0.4, 0.385, 0.32], WHITE = [0.72, 0.71, 0.64], TURF = [[0.1, 0.17, 0.04], [0.15, 0.2, 0.055], [0.2, 0.19, 0.08]], EARTH = [0.1, 0.075, 0.045];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* the table of one: `n` columns of `m` points */
export function stack(P) {
  const R = rng(P.id + ':stack'), low = P.low ?? -14, top = P.top, n = P.columns || 72, seed = Math.floor(R() * 1e6), lean = P.lean || [0, 0], turn = (P.turn || 0) * D, long = P.long || 1, H = P.mid || 0.5;
  /* the great joints: flat faces met at an edge, one set at the foot and another at the head */
  const set = () => { const o = [], a0 = R() * TAU, k = P.sides || 7; for (let i = 0; i < k; i++) o.push([a0 + (i + R.range(-0.32, 0.32)) / k * TAU, R.range(0.76, 1.06)]); return o; }, F0 = set(), F1 = F0.map(([a, d]) => [a + R.range(-0.14, 0.14), clamp(d + R.range(-0.12, 0.12), 0.72, 1.08)]);
  const face = (F, a) => { let r = 1.2, k = 0; F.forEach(([b, d], i) => { const c = Math.cos(a - b); if (c > 0.2 && d / c < r) { r = d / c; k = i; } }); return [r, k]; };
  /* the beds: each as thick as it is, standing out or worn back */
  const beds = []; for (let y = 1.6, hard = 1; y < top - 1.4;) { const h = Math.min(hard ? R.range(2, 4.4) : R.range(0.7, 1.7), top - y), last = y + h > top - 1.9; beds.push({ y, h: last ? top - y : h, out: hard ? R.range(0.08, 0.5) : -R.range(0.18, 0.62), ink: hard ? R.int ? BEDS[[0, 2, 4][Math.floor(R() * 3)]] : BEDS[0] : BEDS[R() < 0.6 ? 3 : 1], k: beds.length }); y += h; hard = 1 - hard; if (last) break; }
  const dip = (P.dip ?? 0.05), da = R() * TAU, tilt = (a, y) => Math.cos(a - da) * dip * P.waist * smooth(1.6, 6, y) * smooth(top - 0.5, top - 5, y);
  const rows = [{ y: low, b: -1 }, { y: -7, b: -1 }, { y: -3, b: -1 }, { y: -1.1, b: -1 }, { y: -0.2, b: -1 }, { y: 0.6, b: -1 }, { y: 1.2, b: -1 }]; for (const b of beds) { const q = Math.max(1, Math.round(b.h / 1.5)); for (let i = 0; i <= q; i++) rows.push({ y: b.y + 0.03 + (b.h - 0.06) * i / q, b: b.k }); } while (rows[rows.length - 1].y > top - 1.5) rows.pop(); rows.forEach((q, i) => { q.i = i; });
  const C = [], ink = []; let far = 0, cap = 0;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, L = [], K = [], ca = Math.cos(a), sa = Math.sin(a), la = off(a, turn) > Math.PI / 2 ? off(a, turn + Math.PI) : off(a, turn), draw = lerp(1, long, Math.cos(la) ** 2);
    const at = (y, b) => {
      const t = clamp((y - 1) / (top - 1), 0, 1), [r0, k0] = face(F0, a), [r1] = face(F1, a); let r = lerp(r0, r1, t) * draw * (t < H ? lerp(P.waist * 1.06, P.waist, t / H) : lerp(P.waist, P.crown, smooth(H, 1, t)));
      /* a bed stands out along some of its length and is lost in the face along the rest; and the joints that go from top to bottom part the face into buttresses, each
         set forward or back, with the blocks of a bed a little out of line in them */
      const kk = Math.min(1, P.waist / 8), J = a * P.waist * 0.42, j0 = Math.floor(J), step = (vnoise(j0 * 5.7, 2.2, seed + 11) - 0.5) * 2.3 * kk; r += lerp(step, (vnoise((j0 + 1) * 5.7, 2.2, seed + 11) - 0.5) * 2.3 * kk, smooth(0.78, 1, J - j0)) * (a > TAU * 0.96 ? (TAU - a) / (TAU * 0.04) : 1);
      if (b >= 0) { const q = beds[b], here = smooth(0.34, 0.62, vnoise(ca * 2.1 + 9, sa * 2.1 + b * 3.3, seed + 12)); r += q.out * here * kk * 1.25 + (vnoise(k0 * 7.3 + j0 * 3.7, b * 5.1, seed) - 0.5) * 0.5 * kk; }
      r += (P.foot - P.waist) * smooth(2.4, -0.6, y) + Math.max(0, -y) * 0.12;
      r += (vnoise(ca * P.waist * 0.45 + 40, sa * P.waist * 0.45 + y * 0.42, seed + 3) - 0.5) * 1.1 * Math.min(1, P.waist / 8);
      for (const [c, w, d, y0 = -20] of P.clefts || []) { const k = off(a, (c + (y - top / 2) * 0.35) * D) / (w * D); if (k < 1) r -= d * (1 - k * k) * smooth(y0, y0 + 3, y); }
      if (P.notch) { const [c, w, d] = P.notch, k = off(a, c * D) / (w * D); if (k < 1) r -= d * Math.sqrt(1 - k * k) * smooth(0.7, 1.7, y) * smooth(6.2, 3, y); }
      const X = lean[0] * t, Z = lean[1] * t, along = X * ca + Z * sa, across = X * sa - Z * ca; r = Math.max(r, P.crown * 0.3); return along + Math.sqrt(Math.max(0.2, r * r - across * across));
    };
    const s = P.line ? P.line(a) : null, up = rows.map((q) => ({ y: q.b < 0 ? q.y : Math.min(q.y + tilt(a, q.y), top - 1.5 + q.i * 1e-4), b: q.b, s: 0 })); if (s !== null) up.push({ y: s - 0.02, b: -2, s: -1 }, { y: s + 0.02, b: -2, s: 1 }); up.sort((p, q) => p.y - q.y); let bed = -1;
    for (const q of up) { if (q.b >= -1) bed = q.b; let r = at(q.y, bed); if (P.shape) r = P.shape(a, q.y, r, q.s); L.push([Math.max(0.4, r), q.y]); K.push(bed); }
    /* the head: the last of the rock, and over it the turf, hanging out past the edge as far and as low as it has crept */
    const e = L[L.length - 1][0], j = vnoise(i * 0.9, 3.3, seed + 9), lip = P.bare ? -0.2 : 0.16 + 0.42 * vnoise(i * 0.55, 8.1, seed + 5), hang = P.bare ? 0.9 : 0.3 + 0.95 * j * j; let r = e; if (P.shape) r = P.shape(a, top - hang, r, 0);
    L.push([r - 0.12, top - hang - 0.03], [r + lip, top - hang], [r + lip * 0.8, top - 0.16], [Math.max(0.3, r - 0.75), top]); K.push(bed, -3, -3, -4); far = Math.max(far, ...L.map((q) => q[0])); cap += (r - 0.75) / n; C.push(L); ink.push(K);
  }
  return { P, n, m: C[0].length, C, ink, beds, far, top, low, seed, x: P.x, z: P.z, r: cap };
}

/* what a zone asks of its stacks. A place is asked for by the line up the rock at its bearing (`cut`): where a plane from the middle through that place cuts the very
   triangles that are drawn (`drawStack` lays them the same way, two to a square, parted from its first corner to its third). A body is put out of a rock by the rock's outline at a height (`edge`, `push`) */
export function stackField(list) {
  const S = { q: null, a: -1, l: 0, n: 0 }, X = new Float64Array(512), Y = new Float64Array(512), dn = TAU;
  const on = (q, x, z) => { const dx = x - q.x, dz = z - q.z, l = dx * dx + dz * dz; if (l > (q.far + 1) * (q.far + 1)) return -1; S.l = Math.sqrt(l); let a = Math.atan2(dz, dx) / dn * q.n; if (a < 0) a += q.n; return a >= q.n ? 0 : a; };
  const cut = (q, x, z) => {
    const a = on(q, x, z); if (a < 0) return false; if (S.q === q && S.a === a) return true; S.q = q; S.a = a; const i = Math.floor(a), A = q.C[i], B = q.C[(i + 1) % q.n], w = dn / q.n, s0 = Math.sin((a - i) * w), s1 = Math.sin((i + 1 - a) * w), sw = Math.sin(w); let n = 0;
    const put = (P, Q) => { const t = P[0] * s0 / (P[0] * s0 + Q[0] * s1); X[n] = P[0] * Q[0] * sw / (P[0] * s0 + Q[0] * s1); Y[n++] = P[1] + (Q[1] - P[1]) * t; };
    for (let k = 0; k < q.m; k++) { put(A[k], B[k]); if (k < q.m - 1) put(A[k], B[k + 1]); } S.n = n; return true;
  };
  const wide = (h) => { let r = -1; for (let k = 0; k < S.n - 1; k++) { const a = Y[k], b = Y[k + 1]; if ((a <= h) === (b <= h)) continue; r = Math.max(r, X[k] + (X[k + 1] - X[k]) * (h - a) / (b - a)); } return r; };
  /* how far out a column stands at a height */
  const edge = (q, c, h) => { const L = q.C[((c % q.n) + q.n) % q.n]; let r = -1; for (let k = 0; k < q.m - 1; k++) { const a = L[k][1], b = L[k + 1][1]; if ((a <= h) === (b <= h)) continue; r = Math.max(r, L[k][0] + (L[k + 1][0] - L[k][0]) * (h - a) / (b - a)); } return r; };
  return {
    list,
    ground(x, z, feet, g) {
      for (const q of list) {
        if (feet + 0.65 < q.low || !cut(q, x, z)) continue; if (S.l <= X[S.n - 1]) { if (q.top <= feet + 0.65) { g = Math.max(g, q.top); continue; } }
        const sheer = q.P.sheer ?? 1e9; for (let k = S.n - 2; k >= 0; k--) { if (Y[k + 1] > sheer && Y[k + 1] < q.top - 1) continue; const a = X[k], b = X[k + 1]; if (!(S.l <= a && S.l > b)) continue; const h = Y[k] + (Y[k + 1] - Y[k]) * (a - S.l) / (a - b); if (h <= feet + 0.65) { g = Math.max(g, h); break; } }
      }
      return g;
    },
    push(p, rad, feet, height) {
      let hit = false; for (const q of list) for (let e = 0.55; e <= height; e += 0.4) {
        const h = feet + e; if (h < q.low || h >= q.top) continue; const a = on(q, p.x, p.z); if (a < 0) continue; const i = Math.floor(a), px = p.x - q.x, pz = p.z - q.z; let best = 1e9, nx = 0, nz = 0, inside = false, r0 = edge(q, i - 3, h), c0 = i - 3;
        for (let c = i - 2; c <= i + 4; c++) {
          const r1 = edge(q, c, h); if (r0 > 0 && r1 > 0) {
            const a0 = c0 / q.n * dn, a1 = c / q.n * dn, ax = Math.cos(a0) * r0, az = Math.sin(a0) * r0, ex = Math.cos(a1) * r1 - ax, ez = Math.sin(a1) * r1 - az, l2 = ex * ex + ez * ez || 1e-9, t = clamp(((px - ax) * ex + (pz - az) * ez) / l2, 0, 1), dx = px - ax - ex * t, dz = pz - az - ez * t, d = Math.hypot(dx, dz), side = (px - ax) * ez - (pz - az) * ex;
            if (c0 === i) inside = side < 0; if (d < best) { best = d; const l = Math.sqrt(l2); if (d > 0.02) { nx = dx / d; nz = dz / d; } else { nx = ez / l; nz = -ex / l; } S.out = d > 0.02 ? 1 : 0; }
          } r0 = r1; c0 = c;
        }
        if (best > 1e8 || (!inside && best >= rad)) continue; const k = inside && S.out ? -Math.min(0.6, best + rad) : Math.min(0.5, rad - (inside ? -best : best)); p.x += nx * k; p.z += nz * k; hit = true;
      }
      return hit;
    },
    blocked(x, h, z) { for (const q of list) { if (h < q.low || h > q.top || !cut(q, x, z)) continue; const w = wide(h); if (w > 0 && S.l < w + 0.12) return true; } return false; },
    ceil(x, z, lo, hi) {
      let c = Infinity; for (const q of list) { if (hi < q.low || lo > q.top || !cut(q, x, z)) continue; for (let k = 0; k < S.n - 1; k++) { const a = X[k], b = X[k + 1]; if (!(S.l > a && S.l <= b)) continue; const h = Y[k] + (Y[k + 1] - Y[k]) * (S.l - a) / (b - a); if (h >= lo && h <= hi) { c = Math.min(c, h); break; } } }
      return c;
    },
    /* how far it is to the nearest of them (over 0 in the open), and which way is out: what a diver asks (game/diving.js) */
    at(x, h, z) { let d = 3; for (const q of list) if (cut(q, x, z)) { const w = wide(h); if (w > 0) d = Math.min(d, S.l - w); } return d; },
    out(x, h, z) { for (const q of list) if (cut(q, x, z) && S.l < q.far) return { x: (x - q.x) / (S.l || 1), y: 0, z: (z - q.z) / (S.l || 1), k: 1 }; return { x: 0, y: 1, z: 0, k: 1 }; },
  };
}

/* one drawn, into a mesher's mesh */
export function drawStack(M, q) {
  const { P, n, m, C, ink, seed } = q, V = [], N = [], cos = Math.cos, sin = Math.sin, w = P.white === undefined ? null : P.white * D;
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i / n * TAU, [r, y] = C[i][k]; V.push([cos(a) * r, y, sin(a) * r]); N.push([0, 0, 0]); }
  const id = (i, k) => ((i + n) % n) * m + k, T = [], tri = (a, b, c, i, k) => { const A = V[a], B = V[b], E = V[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = E[0] - A[0], vy = E[1] - A[1], vz = E[2] - A[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-5) return; for (const t of [a, b, c]) { N[t][0] += x; N[t][1] += y; N[t][2] += z; } x /= l; y /= l; z /= l; T.push([a, b, c, x, y, z, k]); };
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = id(i, k), b = id(i + 1, k), c = id(i + 1, k + 1), d = id(i, k + 1); tri(a, d, c, i, k); tri(a, c, b, i, k); }
  const mid = V.length; V.push([0, q.top, 0]); N.push([0, 1, 0]); for (let i = 0; i < n; i++) tri(id(i, m - 1), mid, id(i + 1, m - 1), i, m);
  for (const v of N) { const l = Math.hypot(...v) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }
  const colour = (v, k, y) => {
    const [x, h, z] = V[v], X = x + P.x, Z = z + P.z, a = Math.atan2(z, x), g = vnoise(X * 0.35 + 5, Z * 0.35 + h * 0.2, seed), f = vnoise(X * 1.7, Z * 1.7 + h * 1.9, seed + 1);
    if (!P.bare && k >= m - 3) { const c = mix(TURF[0], TURF[g > 0.55 ? 1 : 2], clamp(Math.abs(g - 0.5) * 2.4, 0, 1)), e = 0.8 + 0.4 * f; return k === m - 3 ? mix(c, EARTH, 0.45).map((o) => o * e) : c.map((o) => o * e); }
    const bed = v < mid ? ink[Math.floor(v / m)][v % m] : -1; let c = bed >= 0 ? q.beds[bed].ink : bed < -2 ? EARTH : BEDS[4]; const s = 0.8 + 0.36 * g + 0.14 * f; c = c.map((o) => o * s);
    /* rain has run down it from the joints, and lichen has it where it is dry */
    c = mix(c, [0.12, 0.115, 0.1], 0.5 * smooth(0.6, 0.85, vnoise(a * P.waist * 0.8, h * 0.07, seed + 6)) * smooth(2, 6, h)); c = mix(c, [0.36, 0.27, 0.08], 0.55 * smooth(0.66, 0.84, vnoise(X * 0.5 + 9, Z * 0.5 + h * 0.6, seed + 7)) * smooth(5, 10, h));
    if (w !== null) { const k0 = smooth(1.25, 0.6, off(a, w)) * smooth(q.top * 0.3, q.top * 0.62, h), run = vnoise(a * P.waist * 1.3, h * 0.1, seed + 8); c = mix(c, WHITE, k0 * smooth(0.26, 0.5, run + (y > 0.4 ? 0.35 : 0) + 0.14 * smooth(q.top * 0.7, q.top, h)) * 0.95); }
    if (h < 3.2) c = mix(c, [0.09, 0.105, 0.05], 0.55 * smooth(3.2, 1.6, h)); if (h < 1.7) c = mix(c, CRUST, 0.75 * smooth(1.7, 1.1, h) * (0.5 + 0.5 * f)); if (h < 0.85) c = mix(c, WEED, smooth(0.85, 0.3, h - 0.3 * f)); if (h < -2) c = c.map((o) => o * 0.6);
    return c;
  };
  const cool = new Map(), hue = (v, k, y) => { const u = v * 4 + (y > 0.4 ? 1 : 0) + (k >= m - 3 ? 2 : 0); let c = cool.get(u); if (!c) cool.set(u, c = colour(v, k, y)); return c; };
  for (const [a, b, c, x, y, z, k] of T) {
    const shut = y < -0.25 ? 0.5 : 1;   /* an underside sees the sea and no sky */
    for (const v of [a, b, c]) { const u = N[v], s = u[0] * x + u[1] * y + u[2] * z > 0.8, h = v === mid ? hue(v, m, 1) : hue(v, v % m, y); M.corner(V[v][0] + P.x, V[v][1], V[v][2] + P.z, s ? u[0] : x, s ? u[1] : y, s ? u[2] : z, h[0] * shut, h[1] * shut, h[2] * shut, !P.bare && k >= m - 3 ? SURF.plain : SURF.plaster); }
  }
  /* long grass on it, thickest at the edge, and thrift in it */
  if (!P.bare) { const R = rng(P.id + ':grass'), num = Math.round(q.r * 11); for (let i = 0; i < num; i++) {
    const a = R() * TAU, e = q.C[Math.floor(a / TAU * n)][m - 1][0], r = e * Math.sqrt(R.range(0.35, 1.06)), x = P.x + cos(a) * r, z = P.z + sin(a) * r; if (P.keep && P.keep(x, z)) continue; const t = R.pick(TURF), pink = R() < 0.14;
    for (let b = 0; b < 4; b++) { const s = R() * TAU, h = R.range(0.22, 0.52), l = R.range(0.05, 0.3), wx = cos(s) * 0.035, wz = sin(s) * 0.035, ox = R.range(-0.16, 0.16), oz = R.range(-0.16, 0.16), c = t.map((o) => o * 1.25), d = pink && b < 2 ? [0.5, 0.2, 0.28] : c.map((o) => o * 1.5); M.corner(x + ox - wx, q.top - 0.04, z + oz - wz, 0, 1, 0, ...c, 0, 0); M.corner(x + ox - sin(s) * l, q.top + h, z + oz + cos(s) * l, 0, 1, 0, ...d, 0, 0.5); M.corner(x + ox + wx, q.top - 0.04, z + oz + wz, 0, 1, 0, ...c, 0, 0); }
  } }
}

/* the surf round the feet of them all: one mesh, drawn over the sea */
export function stackSurf(list, name) {
  const P = [], A = [], I = []; let run = 0; for (const q of list) {
    const k0 = P.length / 3, k = q.C[0].findIndex((e) => e[1] >= -0.2); for (let i = 0; i <= q.n; i++) { const a = i / q.n * TAU, r = q.C[i % q.n][k][0]; for (const [d, o] of [[0, -0.9], [1, 3.4]]) { P.push(q.x + Math.cos(a) * (r + o), 0.06, q.z + Math.sin(a) * (r + o)); A.push(d, run + i / q.n * TAU * r); } if (i < q.n) { const b = k0 + i * 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } } run += 37;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight, noiseTex: U.noiseTex },
    vertexShader: 'attribute vec2 aF; varying vec2 vF; varying vec3 vP; void main() { vF = aF; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uNight; uniform sampler2D noiseTex; varying vec2 vF; varying vec3 vP;
      void main() { float d = clamp(vF.x, 0.0, 1.0), surge = 0.5 + 0.5 * sin(uTime * 1.05 + vF.y * 0.21); float n = texture2D(noiseTex, vP.xz * 0.13 + vec2(uTime * 0.018, -uTime * 0.013)).r, f = texture2D(noiseTex, vP.xz * 0.47 - uTime * 0.03).g, h = texture2D(noiseTex, vP.xz * 1.4 + uTime * 0.04).r;
        float edge = 0.42 + 0.4 * surge + (n - 0.5) * 0.9, a = 1.0 - smoothstep(edge - 0.3, edge, d); a *= smoothstep(0.36, 0.64, 0.6 * f + 0.4 * h + 0.34 * (1.0 - d)); a = max(a, (1.0 - smoothstep(0.24, 0.3 + 0.1 * h, d)) * 0.8) * (1.0 - smoothstep(0.86, 1.0, d));
        gl_FragColor = vec4(vec3(0.86, 0.94, 0.96) * mix(1.0, 0.2, uNight), a * 0.9); }` })); m.renderOrder = 7; m.name = name; return m;
}
