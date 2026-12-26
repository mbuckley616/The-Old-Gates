/* global THREE */
/* Ironhaven, piece 9 (Session 3544): what the three places outside the walls are drawn and made solid with. Only
   `world/ironhaven-outside*.js` reads this. Everything is in the region's own frame, metres, north -z */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* six faces through eight corners, in the order of the kit's own box: 0..3 round the near end (x-,y- / x+,y- / x+,y+ /
   x-,y+) and 4..7 the same round the far end; `lo` shades the four lower corners */
export function hex(M, v, lo = 0.86, skip = 0) {
  M.quad(v[1], v[0], v[3], v[2], lo, lo, 1, 1); M.quad(v[4], v[5], v[6], v[7], lo, lo, 1, 1);
  M.quad(v[0], v[4], v[7], v[3], lo, lo, 1, 1); M.quad(v[5], v[1], v[2], v[6], lo, lo, 1, 1);
  if (!(skip & 1)) M.quad(v[3], v[7], v[6], v[2]);
  if (!(skip & 2)) M.quad(v[0], v[1], v[5], v[4], lo, lo, lo, lo);
  return M;
}
/* a face whose corners may meet: where two are one place it is drawn as the triangle it is (a face with a side of no
   length has no normal, and what has no normal is lit white) */
export function face(M, a, b, c, d) {
  const same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-5;
  if (same(a, d) || same(c, d)) return same(a, b) || same(b, c) ? M : M.tri(a, b, c);
  if (same(a, b)) return M.tri(a, c, d);
  if (same(b, c)) return M.tri(a, b, d);
  return M.quad(a, b, c, d);
}
/* a timber or a bar from a to b, `w` across and `h` upright, whatever way it runs; `top`: a and b are the middle of its
   upper face, not of its heart; `yaw` turns an upright one about itself */
export function beam(M, a, b, w, h, o = {}) {
  const u = norm(sub(b, a)); let s = cross([0, 1, 0], u);
  if (Math.hypot(s[0], s[1], s[2]) < 1e-4) { const y = o.yaw || 0; s = [Math.cos(y), 0, -Math.sin(y)]; } else s = norm(s);
  const v = cross(u, s), d = o.top ? mul(v, -h / 2) : [0, 0, 0], A = add(a, d), B = add(b, d), X = mul(s, w / 2), Y = mul(v, h / 2);
  const c = (P, i, j) => add(add(P, mul(X, i)), mul(Y, j));
  return hex(M, [c(A, -1, -1), c(A, 1, -1), c(A, 1, 1), c(A, -1, 1), c(B, -1, -1), c(B, 1, -1), c(B, 1, 1), c(B, -1, 1)], o.lo === undefined ? 0.9 : o.lo, o.skip || 0);
}
/* an iron tie: three faces and no ends, too thin to stop anyone */
export function rod(M, a, b, r) {
  const u = norm(sub(b, a)); let s = cross([0, 1, 0], u); s = Math.hypot(s[0], s[1], s[2]) < 1e-4 ? [1, 0, 0] : norm(s); const v = cross(u, s);
  const k = [0, 1, 2].map((i) => { const t = i * 2.0944; return add(mul(s, Math.cos(t) * r), mul(v, Math.sin(t) * r)); });
  for (let i = 0; i < 3; i++) { const p = k[i], q = k[(i + 1) % 3]; M.quad(add(a, p), add(a, q), add(b, q), add(b, p));   /* (inside out until Session 3675) */ }
  return M;
}
/* a ring of corners about a middle: `n` of them, `rx` by `rz`, each in or out and round by a little, by `R` (a seeded
   stream); and whether a place is inside one */
export function ring(R, cx, cz, rx, rz, n, j = 0.06) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = ((i + R.range(-0.22, 0.22)) / n) * Math.PI * 2, k = 1 + R.range(-j, j); out.push([cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]); }
  /* never a corner that turns inward: a solid to an outline is cut straight across one (world/collide.js, `prism`), and
     a body then walks into the rock drawn there. A corner that would is left out */
  for (let again = true; again && out.length > 3;) { again = false; for (let i = 0; i < out.length; i++) { const a = out[(i + out.length - 1) % out.length], b = out[i], c = out[(i + 1) % out.length]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 1e-6) { out.splice(i, 1); again = true; break; } } }
  return out;
}
export const inRing = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/* a floor to an outline of its own: one floor, held only inside the ring (world/collide.js, `in`) */
export function floorIn(zone, pts, y) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, f = zone.floor(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, 0, y); f.in = (lx, lz) => inRing(pts, cx + lx, cz + lz); return f;
}
/* a mass of rock or masonry to an outline: its sides in bands from `y0` up to a level top at `y1`, the outline drawn
   to the hand where it is solid (the foot stands `foot` proud); `wet`: under that height it is dark */
export function mass(M, R, pts, y0, y1, o = {}) {
  const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n, bands = o.bands || 2, foot = o.foot === undefined ? 0.25 : o.foot, rough = o.rough === undefined ? 0.12 : o.rough, wet = o.wet === undefined ? -1e9 : o.wet;
  const out = (p, d) => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1; return [p[0] + dx / l * d, p[1] + dz / l * d]; };
  const rings = []; for (let b = 0; b <= bands; b++) { const t = b / bands; rings.push(pts.map((p) => { const q = out(p, b === bands ? 0 : foot * (1 - t) + (b ? R.range(-rough, rough) : 0)); return [q[0], y0 + (y1 - y0) * t + (b && b < bands ? R.range(-0.5, 0.5) * Math.min(1, (y1 - y0) / 4) : 0), q[1]]; })); }
  const k = (p) => (p[1] < wet ? 0.5 : p[1] < wet + 0.5 ? 0.7 : 0.82 + 0.18 * Math.min(1, (p[1] - y0) / Math.max(1, y1 - y0)));
  for (let b = 0; b < bands; b++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = rings[b][i], B = rings[b][j], C = rings[b + 1][j], D = rings[b + 1][i]; M.quad(B, A, D, C, k(B), k(A), k(D), k(C)); }
  if (o.cap !== undefined) M.ink(o.cap, o.capSurf === undefined ? M.surf : o.capSurf, 0.1);
  if (!o.open) for (let i = 0; i < n; i++) { const A = rings[bands][i], B = rings[bands][(i + 1) % n]; M.tri(A, [cx, y1, cz], B); }
  return M;
}
/* a great door in a wall's face: `n` arches one inside the next, each `da` narrower and `dd` deeper, round-headed,
   and two leaves shut at the back of them. `at` is the middle of the face at the threshold, `yaw` turns the face
   (its own x runs along the wall; it looks down its own -z). Draws the orders and the door; the wall they are cut
   in is the caller's, which leaves the face open over `a0` either side up to the arch. With a zone, what is drawn is
   solid: the jambs of each order, the stone over each arch from half way up its curve, and the door itself */
export function portal(M, zone, o) {
  const { at, yaw, a0, spring, n, da, dd, half, top } = o, c = Math.cos(yaw), s = Math.sin(yaw), SEG = o.seg || 10;
  const P = (x, y, d) => [at[0] + x * c + d * s, at[1] + y, at[2] - x * s + d * c];   /* d: metres into the wall */
  const q = (a, b, cc, e, ka = 1, kb = 1) => M.quad(a, b, cc, e, ka, ka, kb, kb);
  for (let k = 0; k < n; k++) {
    const a = a0 - da * k, d0 = dd * k, d1 = dd * (k + 1), w = k ? a0 - da * (k - 1) : half;
    M.ink(o.stone[k % o.stone.length], o.surf, 0.08);
    if (k) {   /* the face of this order: a band between the arch before it and its own */
      for (const sx of [-1, 1]) { const A = P(sx * w, 0, d0), B = P(sx * a, 0, d0), C = P(sx * a, spring, d0), D = P(sx * w, spring, d0); if (sx < 0) q(B, A, D, C, 0.8, 1); else q(A, B, C, D, 0.8, 1); }
      for (let i = 0; i < SEG; i++) { const t0 = Math.PI * i / SEG, t1 = Math.PI * (i + 1) / SEG, e = (r, t) => P(Math.cos(t) * r, spring + Math.sin(t) * r, d0); M.quad(e(w, t1), e(w, t0), e(a, t0), e(a, t1)); }
    }
    /* its reveal: the jambs and the arch's underside, going in */
    for (const sx of [-1, 1]) { const A = P(sx * a, 0, d0), B = P(sx * a, 0, d1), C = P(sx * a, spring, d1), D = P(sx * a, spring, d0); if (sx < 0) q(B, A, D, C, 0.7, 0.85); else q(A, B, C, D, 0.7, 0.85); }
    for (let i = 0; i < SEG; i++) { const t0 = Math.PI * i / SEG, t1 = Math.PI * (i + 1) / SEG, e = (t, d) => P(Math.cos(t) * a, spring + Math.sin(t) * a, d); M.quad(e(t1, d0), e(t0, d0), e(t0, d1), e(t1, d1), 0.8, 0.8, 0.7, 0.7); }
    if (zone) {
      const mid = (x, d) => [at[0] + x * c + d * s, at[2] - x * s + d * c], y0 = at[1] - 30, dm = (d0 + d1) / 2;
      for (const sx of [-1, 1]) { const m = mid(sx * (a + half) / 2, dm); zone.box(m[0], m[1], (half - a) / 2, dd / 2, yaw, y0, top); }
      const m = mid(0, dm); zone.box(m[0], m[1], a, dd / 2, yaw, at[1] + spring + a * 0.5, top);
    }
  }
  /* the door: two leaves, banded, a dark line where they meet */
  const a = a0 - da * (n - 1), D = dd * n, L = o.leaf, B = o.band, e = 0.04;
  M.ink(L, o.leafSurf === undefined ? 0 : o.leafSurf, 0.05);
  for (const sx of [-1, 1]) {
    const x0 = sx * 0.06, x1 = sx * a, A = P(Math.min(x0, x1), 0, D), Bq = P(Math.max(x0, x1), 0, D), C = P(Math.max(x0, x1), spring, D), E = P(Math.min(x0, x1), spring, D); M.quad(Bq, A, E, C, 0.8, 0.8, 1, 1);
    for (let i = 0; i < SEG / 2; i++) { const t0 = (sx > 0 ? 0 : Math.PI / 2) + (Math.PI / 2) * i / (SEG / 2), t1 = t0 + Math.PI / SEG, g = (t) => P(Math.cos(t) * a, spring + Math.sin(t) * a, D), f = (t) => P(Math.cos(t) * a, spring, D); face(M, f(t0), f(t1), g(t1), g(t0)); }
  }
  M.ink(B, 0, 0.04);
  M.quad(P(0.06, 0, D - e), P(-0.06, 0, D - e), P(-0.06, spring + a, D - e), P(0.06, spring + a, D - e));
  for (const f of o.bands || [0.14, 0.5, 0.86]) { const y = spring * f, h = o.bandH || 0.22; for (const sx of [-1, 1]) { const x0 = Math.min(sx * 0.3, sx * (a - 0.15)), x1 = Math.max(sx * 0.3, sx * (a - 0.15)); M.quad(P(x1, y - h, D - e), P(x0, y - h, D - e), P(x0, y + h, D - e), P(x1, y + h, D - e)); } }
  if (o.ringY) for (const sx of [-1, 1]) { const x = sx * a * 0.3, r = o.ringR || 0.4; for (let i = 0; i < 8; i++) { const t0 = i * Math.PI / 4, t1 = t0 + Math.PI / 4, g = (t, k) => P(x + Math.cos(t) * r * k, o.ringY + Math.sin(t) * r * k, D - e * 2); M.quad(g(t1, 1), g(t0, 1), g(t0, 0.7), g(t1, 0.7)); } }
  if (zone) { const m = [at[0] + (D + 0.5) * s, at[2] + (D + 0.5) * c]; zone.box(m[0], m[1], half, 0.5, yaw, at[1] - 30, top); }
  return { door: P(0, 0, D), a };
}
/* a place drawn finely near to and plainly far off: the two meshes under one switch, by how far the eye is from `c` */
export function nearFar(g, name, c, near, far, dist) {
  const lod = new THREE.LOD(); lod.name = name; lod.position.set(c[0], c[1], c[2]); lod.matrixAutoUpdate = false; lod.updateMatrix();
  for (const m of [near, far]) { m.position.set(-c[0], -c[1], -c[2]); m.updateMatrix(); }
  lod.addLevel(near, 0); lod.addLevel(far, dist); lod.autoUpdate = true; g.add(lod); lod.updateMatrixWorld(true);
  return lod;
}
/* an outline stood out (or in) by `d` all round */
export const grow = (pts, d) => { const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n; return pts.map((p) => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1; return [p[0] + dx / l * d, p[1] + dz / l * d]; }); };
