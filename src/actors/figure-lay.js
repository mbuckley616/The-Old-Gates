// The Old Gates — what lies on the shoulders, laid on the shoulders there are (Session 4139; Michael, 31 Dec 2026: "Their
// shoulders now pop out of their clothing / their shoulder coverings"). A cape, a fur, a plate or a strap was cut to its own
// numbers and then moved by the same rules as the body (`yoked`, `massed`, figure-shape.js). But those rules ask whose bones a
// corner follows, and a fur's corner over the arm followed the chest: the arm grew and the fur did not. So a garment is
// now laid on the finished body: first cut, then moved, and last asked of the surface under it (`bust`: the trunk, the neck and
// the sleeves of that very look, made by the same code and nothing else of it). Each corner is lifted until it stands clear of
// the body, each face until no corner of the body looks out of it, and each corner is then given the bones of what it lies
// on, so that an arm that is raised takes its cloth with it. No body is changed here, and nothing worn on the head.
// It imports nothing: figure-shape.js, which a thread reads too, hands it what it needs.

/* which corners of a bust lie inside another part of it (an arm's top is inside the chest): they are no part of what is seen. Asked before the shoulders are moved, while every ring is still level. `parts`: [first corner, rows, corners a row] */
export function hidden(m) {
  const P = m.pos, n = P.length / 3, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (const [a, rows, seg] of m.parts) {
      if (i >= a && i < a + rows * seg) continue; let j = -1, t = 0;
      for (let r = 0; r < rows - 1; r++) { const y0 = P[(a + r * seg) * 3 + 1], y1 = P[(a + (r + 1) * seg) * 3 + 1]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1) { j = r; t = (y - y0) / (y1 - y0); break; } }
      if (j < 0) continue; let c = false; const at = (k, d) => { const u = (a + j * seg + k % seg) * 3 + d; return P[u] + (P[u + seg * 3] - P[u]) * t; };
      for (let k = 0; k < seg; k++) { const ax = at(k, 0), az = at(k, 2), bx = at(k + 1, 0), bz = at(k + 1, 2); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; }
      if (c) { out[i] = 1; break; }
    }
  }
  return out;
}
/* the bust as a surface to lie on: its corners, the way each faces, the faces round each, and the bones */
export function surface(m, hid) {
  const P = m.pos, n = P.length / 3, N = new Float32Array(P.length), T = [], round = [], out = []; for (let i = 0; i < n; i++) round.push([]);
  for (let t = 0; t < m.ind.length; t += 3) {
    const a = m.ind[t], b = m.ind[t + 1], c = m.ind[t + 2]; if (hid[a] && hid[b] && hid[c]) continue;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i * 3] += nx; N[i * 3 + 1] += ny; N[i * 3 + 2] += nz; round[i].push(T.length); } T.push([a, b, c]);
  }
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; if (!hid[i] && round[i].length) out.push(i); }
  return { P, N, T, round, out, si: m.si, sw: m.sw };
}
/* the nearest place of triangle a b c to p, as its three shares */
function near(P, a, b, c, p, o) {
  a *= 3; b *= 3; c *= 3; const ax = P[a], ay = P[a + 1], az = P[a + 2], abx = P[b] - ax, aby = P[b + 1] - ay, abz = P[b + 2] - az, acx = P[c] - ax, acy = P[c + 1] - ay, acz = P[c + 2] - az, apx = p[0] - ax, apy = p[1] - ay, apz = p[2] - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let v = 0, w = 0;
  if (!(d1 <= 0 && d2 <= 0)) {
    const e = abx * abx + aby * aby + abz * abz, f = abx * acx + aby * acy + abz * acz, g = acx * acx + acy * acy + acz * acz, d3 = d1 - e, d4 = d2 - f, d5 = d1 - f, d6 = d2 - g, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d3 >= 0 && d4 <= d3) v = 1; else if (d6 >= 0 && d5 <= d6) w = 1; else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3); else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6);
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w; } else { const q = 1 / (va + vb + vc || 1); v = vb * q; w = vc * q; }
  }
  o[0] = 1 - v - w; o[1] = v; o[2] = w; return Math.hypot(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w);
}
const _o = [0, 0, 0];
function onto(S, p) {
  const { P, N, T, round, out } = S; let i0 = -1, i1 = -1, d0 = 1e9, d1 = 1e9;
  for (const i of out) { const x = P[i * 3] - p[0], y = P[i * 3 + 1] - p[1], z = P[i * 3 + 2] - p[2], d = x * x + y * y + z * z; if (d < d0) { i1 = i0; d1 = d0; i0 = i; d0 = d; } else if (d < d1) { i1 = i; d1 = d; } }
  if (i0 < 0 || d0 > 0.0144) return null;   /* (a dozen centimetres off it lies on nothing) */
  let best = 1e9, r = null; for (const i of i1 < 0 ? [i0] : [i0, i1]) for (const t of round[i]) { const [a, b, c] = T[t], d = near(P, a, b, c, p, _o); if (d < best) { best = d; r = { t: T[t], s: [_o[0], _o[1], _o[2]] }; } }
  const n = [0, 0, 0], q = [0, 0, 0]; r.t.forEach((c, k) => { for (let a = 0; a < 3; a++) { n[a] += N[c * 3 + a] * r.s[k]; q[a] += P[c * 3 + a] * r.s[k]; } });
  const l = Math.hypot(...n) || 1; for (let a = 0; a < 3; a++) n[a] /= l; r.n = n; const e = (p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1] + (p[2] - q[2]) * n[2]; r.d = Math.abs(e) > 0.5 * best ? Math.sign(e) * best : best; return r;
}
/* how far along n from q the outermost face of `F` is met, within `lo` and `hi` */
function met(P, F, box, q, n, lo, hi, o) {
  let best = -1e9; const ax = q[0] + n[0] * lo, ay = q[1] + n[1] * lo, az = q[2] + n[2] * lo, bx = q[0] + n[0] * hi, by = q[1] + n[1] * hi, bz = q[2] + n[2] * hi, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  for (let f = 0; f < F.length; f++) {
    const k = f * 6; if (box[k] > x1 || box[k + 1] < x0 || box[k + 2] > y1 || box[k + 3] < y0 || box[k + 4] > z1 || box[k + 5] < z0) continue;
    const [a, b, c] = F[f], ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const px = n[1] * vz - n[2] * vy, py = n[2] * vx - n[0] * vz, pz = n[0] * vy - n[1] * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-10) continue;
    const sx = q[0] - P[a * 3], sy = q[1] - P[a * 3 + 1], sz = q[2] - P[a * 3 + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < -0.001 || u > 1.001) continue;
    const rx = sy * uz - sz * uy, ry = sz * ux - sx * uz, rz = sx * uy - sy * ux, v = (n[0] * rx + n[1] * ry + n[2] * rz) / det; if (v < -0.001 || u + v > 1.001) continue;
    const t = (vx * rx + vy * ry + vz * rz) / det; if (t > best && t >= lo && t <= hi) { best = t; o.f = f; o.u = u; o.v = v; }
  }
  return best;
}
/* the garment `m` (a Mesh or a Builder) laid on the bust `S`. `off[i]` is how far corner i is to stand clear, or 0 for one that is no part of it; `bones` whether it takes the bones of what it lies on */
export function lay(m, S, off, bones = true) {
  const P = m.pos, n = P.length / 3, F = [], on = []; for (let i = 0; i < n; i++) if (off[i] > 0) on.push(i); if (!on.length) return m;
  for (let t = 0; t < m.ind.length; t += 3) { const a = m.ind[t], b = m.ind[t + 1], c = m.ind[t + 2]; if (off[a] > 0 && off[b] > 0 && off[c] > 0) F.push([a, b, c]); }
  /* corners made twice (a hem and its lining, the first column and the last) go together, or a seam opens */
  const same = new Map(), twin = new Int32Array(n).fill(-1); for (const i of on) { const k = Math.round(P[i * 3] * 5e3) + ',' + Math.round(P[i * 3 + 1] * 5e3) + ',' + Math.round(P[i * 3 + 2] * 5e3); if (same.has(k)) twin[i] = same.get(k); else same.set(k, i); }
  const lift = () => { for (const i of on) { if (twin[i] >= 0) continue; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], r = onto(S, p); if (!r || r.d >= off[i] || r.d < -0.07) continue; for (let a = 0; a < 3; a++) P[i * 3 + a] += r.n[a] * (off[i] - r.d); } for (const i of on) if (twin[i] >= 0) for (let a = 0; a < 3; a++) P[i * 3 + a] = P[twin[i] * 3 + a]; };
  lift();
  /* and the faces: where a corner of the body still looks out between three corners of the cloth, those three go up */
  const box = new Float32Array(F.length * 6), fit = () => F.forEach((f, k) => { for (let a = 0; a < 3; a++) { const x = P[f[0] * 3 + a], y = P[f[1] * 3 + a], z = P[f[2] * 3 + a]; box[k * 6 + a * 2] = Math.min(x, y, z); box[k * 6 + a * 2 + 1] = Math.max(x, y, z); } }), h = {};
  for (let turn = 0; turn < 4; turn++) {
    fit(); let moved = 0; const up = new Float32Array(P.length);
    for (const i of S.out) { const q = [S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]], d = [S.N[i * 3], S.N[i * 3 + 1], S.N[i * 3 + 2]], t = met(P, F, box, q, d, -0.06, 0.05, h); if (t < -1) continue;
      const f = F[h.f], want = 0.75 * Math.min(off[f[0]], off[f[1]], off[f[2]]); if (t >= want) continue; const s = [1 - h.u - h.v, h.u, h.v], g = (want - t) / (s[0] * s[0] + s[1] * s[1] + s[2] * s[2]); moved++;
      f.forEach((c, k) => { c = twin[c] >= 0 ? twin[c] : c; const l = g * s[k]; for (let a = 0; a < 3; a++) { const e = d[a] * l; if (Math.abs(e) > Math.abs(up[c * 3 + a])) up[c * 3 + a] = e; } }); }
    for (const i of on) { const j = twin[i] >= 0 ? twin[i] : i; for (let a = 0; a < 3; a++) P[i * 3 + a] = (j === i ? P[i * 3 + a] : P[i * 3 + a]) + up[j * 3 + a]; }
    if (!moved) break;
  }
  if (bones) for (const i of on) {
    const r = onto(S, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); if (!r || r.d > 0.06) continue; const w = new Map(); r.t.forEach((c, k) => { for (let q = 0; q < 4; q++) { const s = S.sw[c * 4 + q] * r.s[k]; if (s > 0) w.set(S.si[c * 4 + q], (w.get(S.si[c * 4 + q]) || 0) + s); } });
    const e = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0) || 1; for (let q = 0; q < 4; q++) { m.si[i * 4 + q] = q < e.length ? e[q][0] : 0; m.sw[i * 4 + q] = q < e.length ? e[q][1] / s : 0; }
  }
  return m;
}
