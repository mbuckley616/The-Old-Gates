/* Ironhaven's townsfolk, the way from one place to another (Session 3566): the streets of `ironhaven-folk-plan.js` joined into
   one net, the shortest way over it, and that way moved to the right-hand side of each street with its corners rounded.
   Worked out the first time a person needs a way and kept; where someone is on it is read off the hour, so nothing is saved */
import { JOIN } from './ironhaven-folk-plan.js';

const near = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), px = a[0] + dx * t, pz = a[1] + dz * t; return { t, x: px, z: pz, d: Math.hypot(x - px, z - pz) }; };

/* `lines`: WAYS. `doors`: every place that is walked to, { id: [x, z] } where it comes out onto a way. A way with a fourth thing, a name, lies over or
   under the others (a quay under a deck; Session 4044): it is joined only to ways of that name, or to an end laid upon it, and `doors` name theirs so too */
export function* netSteps(lines, doors) {
  const P = [], E = [], on = lines.map(() => []);   /* on[i]: [how far along the line, its node] */
  const node = (x, z) => { P.push([x, z]); E.push([]); return P.length - 1; }, tie = (a, b, w) => { const l = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); E[a].push([b, l, w]); E[b].push([a, l, w]); };
  const put = (i, k, t, x, z) => { const at = k + t; for (const [a, n] of on[i]) if (Math.abs(a - at) < 1e-6 || Math.hypot(P[n][0] - x, P[n][1] - z) < 0.02) return n; const n = node(x, z); on[i].push([at, n]); return n; };
  lines.forEach(([, pts], i) => pts.forEach((p, k) => put(i, Math.min(k, pts.length - 2), k === pts.length - 1 ? 1 : 0, p[0], p[1])));
  /* the nearest point of line i to a place */
  const closest = (i, x, z) => { const pts = lines[i][1]; let b = null; for (let k = 0; k < pts.length - 1; k++) { const q = near(x, z, pts[k], pts[k + 1]); if (!b || q.d < b.d) b = { ...q, k }; } return b; };
  const joins = [];
  for (let i = 0; i < lines.length; i++) for (let j = (i & 7 || (yield), i + 1); j < lines.length; j++) {
    if (lines[i][3] !== lines[j][3]) continue; const A = lines[i][1], B = lines[j][1];
    for (let a = 0; a < A.length - 1; a++) for (let b = 0; b < B.length - 1; b++) {
      const [x1, z1] = A[a], [x2, z2] = A[a + 1], [x3, z3] = B[b], [x4, z4] = B[b + 1], den = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3); if (Math.abs(den) < 1e-6) continue;
      const u = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / den, v = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / den; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const x = x1 + (x2 - x1) * u, z = z1 + (z2 - z1) * u; joins.push([put(i, a, u, x, z), put(j, b, v, x, z)]);
    }
  }
  /* an end that is not on another way is joined across to the nearest */
  lines.forEach(([, pts], i) => { for (const [e, k, t] of [[pts[0], 0, 0], [pts[pts.length - 1], pts.length - 2, 1]]) { let b = null, j = 0; lines.forEach((l, n) => { if (n === i) return; const c = closest(n, e[0], e[1]); if (l[3] !== lines[i][3] && c.d > 0.5) return; if (!b || c.d < b.d) { b = c; j = n; } }); if (b && b.d < JOIN) joins.push([put(i, k, t, e[0], e[1]), put(j, b.k, b.t, b.x, b.z)]); } });
  /* every place's own node, on the way nearest to where it comes out */
  yield; let n_ = 0; const at = {}; for (const id in doors) { if (!(++n_ & 31)) yield; const [x, z, on_] = doors[id]; let b = null, i = 0; lines.forEach((l, n) => { if (l[3] !== on_) return; const c = closest(n, x, z); if (!b || c.d < b.d) { b = c; i = n; } }); at[id] = put(i, b.k, b.t, b.x, b.z); }
  lines.forEach((l, i) => { on[i].sort((a, b) => a[0] - b[0]); for (let k = 1; k < on[i].length; k++) tie(on[i][k - 1][1], on[i][k][1], l[2]); });
  for (const [a, b] of joins) if (a !== b) tie(a, b, 1.4);
  /* the shortest way between two nodes, as [node, the width of the way that led to it] */
  const find = (a, b) => {
    const H = (n) => Math.hypot(P[n][0] - P[b][0], P[n][1] - P[b][1]);   /* (looked for toward where one is going: a third of the time; Session 3768) */
    const D = new Float64Array(P.length).fill(Infinity), from = new Int32Array(P.length).fill(-1), W = new Float64Array(P.length), heap = [[0, a]]; D[a] = 0;
    while (heap.length) {
      const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
      const u = top[1], d = D[u]; if (u === b) break; if (top[0] > d + H(u) + 1e-9) continue;
      for (const [v, l, w] of E[u]) { const e = d + l; if (e < D[v]) { D[v] = e; from[v] = u; W[v] = w; heap.push([e + H(v), v]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } } }
    }
    if (D[b] === Infinity) return null;
    const out = []; for (let u = b; u >= 0; u = from[u]) out.push({ x: P[u][0], z: P[u][1], w: W[u] }); return out.reverse();
  };
  return { P, E, at, find, joins };
}

/* the walked line: out of A by its own points, along the streets on their right-hand side, in to B by its own.
   `keep`, 0 to 1: how far out toward the side this walker keeps */
export function route(N, A, B, keep) {
  const out = [[A.x, A.z], ...(A.via || [])], back = [[B.x, B.z], ...(B.via || [])].reverse();
  let mid = A.id === B.id ? [] : N.find(N.at[A.id], N.at[B.id]); const lost = mid === null; mid = mid || [];
  const C = []; for (const p of mid) { const l = C[C.length - 1]; if (l && Math.hypot(l.x - p.x, l.z - p.z) < 0.05) { l.w = Math.min(l.w || 9, p.w); continue; } C.push({ ...p }); }
  /* points in the middle of a straight street carry nothing */
  for (let i = C.length - 2; i > 0; i--) { const a = C[i - 1], p = C[i], b = C[i + 1], cr = (p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x), l = Math.hypot(b.x - a.x, b.z - a.z); if (Math.abs(cr) / (l || 1) < 0.02 && Math.abs(p.w - b.w) < 0.01 && (p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z) > 0) C.splice(i, 1); }
  /* each stretch moved to its right by its own width, and where two meet the corner of the two moved lines */
  const D = []; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; D.push({ x: (b.x - a.x) / l, z: (b.z - a.z) / l, o: Math.min(b.w / 2, l) * keep }); }
  const side = C.map((p, i) => {
    const a = D[i - 1], b = D[i]; if (!a && !b) return [p.x, p.z]; const u = a || b, v = b || a, nu = [-u.z, u.x], nv = [-v.z, v.x], cr = u.x * v.z - u.z * v.x;
    let ox, oz; if (Math.abs(cr) > 0.35) { ox = (u.o * nv[1] - v.o * nu[1]) / (nu[0] * nv[1] - nu[1] * nv[0]); oz = (nu[0] * v.o - nv[0] * u.o) / (nu[0] * nv[1] - nu[1] * nv[0]); } else { const o = Math.min(u.o, v.o); ox = (nu[0] + nv[0]) / 2 * o; oz = (nu[1] + nv[1]) / 2 * o; }
    const l = Math.hypot(ox, oz), m = Math.max(u.o, v.o) * 1.5; if (l > m && l > 0) { ox *= m / l; oz *= m / l; } return [p.x + ox, p.z + oz];
  });
  let way = [...out, ...side, ...back]; way = way.filter((p, i) => !i || Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) > 0.12);
  /* a corner is cut by up to 0.9 m either side of it */
  const R = [way[0]]; for (let i = 1; i < way.length - 1; i++) { const a = way[i - 1], p = way[i], b = way[i + 1], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(0.9, la * 0.4), rb = Math.min(0.9, lb * 0.4); R.push([p[0] + (a[0] - p[0]) * ra / la, p[1] + (a[1] - p[1]) * ra / la], [p[0] + (b[0] - p[0]) * rb / lb, p[1] + (b[1] - p[1]) * rb / lb]); }
  if (way.length > 1) R.push(way[way.length - 1]);
  const len = [0]; for (let i = 1; i < R.length; i++) len.push(len[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
  return { way: R, len, total: len[len.length - 1], lost, near: [A.clear || (A.hide ? 2.4 : 0.5), B.clear || (B.hide ? 2.4 : 0.5)], eased: false, easing: null };
}
/* a way worked out from the streets' widths alone brushes a lamp or a cask here and there: this goes along it with a body's own
   width, a few dozen steps a call, and bends it round what it touches. True when it is done */
export function ease(r, zone, y0, r0, steps = 60) {
  const s = r.easing || (r.easing = { m: 0, y: y0, out: [], hits: 0 }), q = {}, p = { x: 0, z: 0 };
  while (steps--) {
    if (s.m > r.total) { const W = s.out; if (s.hits) { W.push(r.way[r.way.length - 1]); const K = [r.way[0]]; for (let i = 1; i < W.length - 1; i++) { const a = K[K.length - 1], b = W[i], c = W[i + 1], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.012 * Math.hypot(...u) || u[0] * v[0] + u[1] * v[1] < 0) K.push(b); } K.push(W[W.length - 1]);
      const len = [0]; for (let i = 1; i < K.length; i++) len.push(len[i - 1] + Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1])); const old = r.total; r.way = K; r.len = len; r.total = len[len.length - 1]; r.shift = old - r.total; } r.easing = null; r.eased = true; return true; }
    along(r, s.m, q); let y = zone.groundAt(q.x, q.z, s.y); p.x = q.x; p.z = q.z; const e = Math.min(s.m - (r.near[0]), r.total - r.near[1] - s.m);
    /* over the corner of somebody's doorstep: round it, on the side that is level */
    if (e > 0 && Math.abs(y - s.y) > 0.36) for (const o of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) { const x = q.x - q.dz * o, z = q.z + q.dx * o, g = zone.groundAt(x, z, s.y); if (Math.abs(g - s.y) < 0.3) { p.x = q.x = x; p.z = q.z = z; y = g; s.hits++; break; } }
    s.y = y; if (e > 0) { zone.resolve(p, r0, s.y, 1.6); const d = Math.hypot(p.x - q.x, p.z - q.z); if (d > 0.02 && d < 1.3) {
      s.hits++;
      /* a thin post met in the middle was passed first on one side and then on the other: whichever side it was begun on is kept to */
      const side = Math.sign((p.x - q.x) * -q.dz + (p.z - q.z) * q.dx) || 1; if (s.side && s.m - s.sideAt < 1.2 && side !== s.side) for (const o of [0.35, 0.5, 0.7, 0.9]) { const x = q.x - q.dz * o * s.side, z = q.z + q.dx * o * s.side; if (zone.clearAt(x, z, s.y, 0.3, null, r0)) { p.x = x; p.z = z; break; } } else s.side = side; s.sideAt = s.m;
    } else { p.x = q.x; p.z = q.z;
      /* deep in something: past it on the nearer side that is clear and level (it was walked through; Session 3768) */
      if (d >= 1.3) for (const o of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4]) { const x = q.x - q.dz * o, z = q.z + q.dx * o; if (Math.abs(zone.groundAt(x, z, s.y) - s.y) < 0.3 && zone.clearAt(x, z, s.y, 0.3, null, r0)) { p.x = x; p.z = z; s.hits++; break; } } } }
    s.out.push([p.x, p.z]); s.m += 0.35;
  }
  return false;
}
/* where `m` metres along it is, and which way it goes there */
export function along(r, m, out) {
  const L = r.len, W = r.way; if (W.length < 2) { out.x = W[0][0]; out.z = W[0][1]; out.dx = 0; out.dz = 0; return out; }
  let lo = 0, hi = L.length - 1; m = Math.max(0, Math.min(r.total, m)); while (hi - lo > 1) { const k = (lo + hi) >> 1; if (L[k] <= m) lo = k; else hi = k; }
  const a = W[lo], b = W[lo + 1], l = L[lo + 1] - L[lo] || 1e-6, t = (m - L[lo]) / l; out.dx = (b[0] - a[0]) / l; out.dz = (b[1] - a[1]) / l; out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; return out;
}
