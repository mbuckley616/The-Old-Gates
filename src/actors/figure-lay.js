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
export function surface(m, hid, caps) {
  const P = m.pos, n = P.length / 3, N = new Float32Array(P.length), T = [], round = [], out = []; for (let i = 0; i < n; i++) round.push([]);
  for (let t = 0; t < m.ind.length; t += 3) {
    const a = m.ind[t], b = m.ind[t + 1], c = m.ind[t + 2], in3 = hid[a] && hid[b] && hid[c];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i * 3] += nx; N[i * 3 + 1] += ny; N[i * 3 + 2] += nz; if (!in3) round[i].push(T.length); } if (!in3) T.push([a, b, c]);
  }
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; if (!hid[i] && round[i].length) out.push(i); }
  /* and those about the shoulders, with what of the chest an arm hides until it is raised: what a garment is tried on over */
  const [t0, rows, seg] = m.parts[0], bare = []; for (let i = 0; i < n; i++) if (P[i * 3 + 1] > 1.22 && P[i * 3 + 1] < 1.53 && Math.abs(P[i * 3]) > 0.09 && (!hid[i] || (i >= t0 && i < t0 + rows * seg))) bare.push(i);
  return { P, N, T, round, out, bare, si: m.si, sw: m.sw, caps };
}
/* where a shoulder's cloth points when its arm points along x, y, z (`sx` 1 for the right): half way there from hanging. As the arm goes overhead it turns out to the side, so that there is always one way to go, and it stops short of a right angle */
export function halfway(x, y, z, sx) {
  x += 0.35 * sx * (1 + y); y -= 1; let l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const a = Math.acos(Math.max(-1, Math.min(1, -y))), b = Math.tanh(a), k = a > 1e-4 ? Math.sin(b) / Math.sin(a) : 0; return a > 1e-4 ? [x * k, -Math.cos(b), z * k] : [0, -1, 0];
}
/* the turn that takes what hangs straight down to d, as nine numbers in rows */
const turn = ([x, y, z]) => { const k = 1 / Math.max(0.05, 1 - y); return [1 - x * x * k, -x, -x * z * k, x, -y, z, -x * z * k, -z, 1 - z * z * k]; };
/* how the arms are held while a garment is tried on: before the breast, behind, out to the side, and across the body */
const TRY = [[0.1, -0.15, -1], [0.1, -0.75, 0.65], [1, -0.25, -0.15], [-0.55, -0.55, -0.65]].map((d) => { const l = Math.hypot(...d); return d.map((x) => x / l); });
/* corners `list` as they stand in one of those: their places, and for each the turn it has had */
function moved(P, si, sw, list, S, d, out, how) {
  const B = {}; S.caps.forEach(([arm, cap, , c], k) => { const sx = k ? -1 : 1, e = [d[0] * sx, d[1], d[2]]; B[arm] = [turn(e), c]; B[cap] = [turn(halfway(...e, sx)), c]; });
  for (const i of list) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let X = 0, Y = 0, Z = 0;
    for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q]; if (!w) continue; const b = B[si[i * 4 + q]]; if (!b) { X += w * x; Y += w * y; Z += w * z; M[0] += w; M[4] += w; M[8] += w; continue; } const [R, c] = b, a = x - c[0], e = y - c[1], g = z - c[2]; X += w * (R[0] * a + R[1] * e + R[2] * g + c[0]); Y += w * (R[3] * a + R[4] * e + R[5] * g + c[1]); Z += w * (R[6] * a + R[7] * e + R[8] * g + c[2]); for (let k = 0; k < 9; k++) M[k] += w * R[k]; }
    out[i * 3] = X; out[i * 3 + 1] = Y; out[i * 3 + 2] = Z; if (how) how[i] = M;
  }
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
const _o = [0, 0, 0], KA = 0.8;   /* (how much of what would go with the arm goes with the shoulder's bone instead) */
function onto(S, p) {
  const { P, N, T, round, out } = S; let i0 = -1, i1 = -1, d0 = 1e9, d1 = 1e9;
  for (const i of out) { const x = P[i * 3] - p[0], y = P[i * 3 + 1] - p[1], z = P[i * 3 + 2] - p[2], d = x * x + y * y + z * z; if (d < d0) { i1 = i0; d1 = d0; i0 = i; d0 = d; } else if (d < d1) { i1 = i; d1 = d; } }
  if (i0 < 0 || d0 > 0.0144) return null;   /* (a dozen centimetres off it lies on nothing) */
  let best = 1e9, r = null; for (const i of i1 < 0 ? [i0] : [i0, i1]) for (const t of round[i]) { const [a, b, c] = T[t], d = near(P, a, b, c, p, _o); if (d < best) { best = d; r = { t: T[t], s: [_o[0], _o[1], _o[2]] }; } }
  const n = [0, 0, 0], q = [0, 0, 0]; r.t.forEach((c, k) => { for (let a = 0; a < 3; a++) { n[a] += N[c * 3 + a] * r.s[k]; q[a] += P[c * 3 + a] * r.s[k]; } });
  const l = Math.hypot(...n) || 1; for (let a = 0; a < 3; a++) n[a] /= l; r.n = n; const e = (p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1] + (p[2] - q[2]) * n[2]; r.d = Math.abs(e) > 0.5 * best ? Math.sign(e) * best : best; return r;
}
/* how far along n from q the outermost face of `F` is met, within `lo` and `hi` */
const SLAB = 0.045, slab = (x) => Math.max(0, Math.min(31, Math.floor(x / SLAB) + 16));   /* (the faces are kept by how far across they stand, so that each corner asks the few beside it) */
function met(P, F, box, bins, q, n, lo, hi, o) {
  let best = -1e9; const ax = q[0] + n[0] * lo, ay = q[1] + n[1] * lo, az = q[2] + n[2] * lo, bx = q[0] + n[0] * hi, by = q[1] + n[1] * hi, bz = q[2] + n[2] * hi, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  for (let s = slab(x0), e = slab(x1); s <= e; s++) for (const f of bins[s]) {
    const k = f * 6; if (box[k] > x1 || box[k + 1] < x0 || box[k + 2] > y1 || box[k + 3] < y0 || box[k + 4] > z1 || box[k + 5] < z0) continue;
    const [a, b, c] = F[f], ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const px = n[1] * vz - n[2] * vy, py = n[2] * vx - n[0] * vz, pz = n[0] * vy - n[1] * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-10) continue;
    const sx = q[0] - P[a * 3], sy = q[1] - P[a * 3 + 1], sz = q[2] - P[a * 3 + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < -0.001 || u > 1.001) continue;
    const rx = sy * uz - sz * uy, ry = sz * ux - sx * uz, rz = sx * uy - sy * ux, v = (n[0] * rx + n[1] * ry + n[2] * rz) / det; if (v < -0.001 || u + v > 1.001) continue;
    const t = (vx * rx + vy * ry + vz * rz) / det; if (t > best && t >= lo && t <= hi) { best = t; o.f = f; o.u = u; o.v = v; }
  }
  return best;
}
/* the garment `m` (a Mesh or a Builder) laid on the bust `S`. `off[i]` is how far corner i is to stand clear, or 0 for one that is no part of it; `give`, how far more it may be let out where an arm that moves would come through it */
export function lay(m, S, off, give = 0.018) {
  const P = m.pos, n = P.length / 3, F = [], on = []; for (let i = 0; i < n; i++) if (off[i] > 0) on.push(i); if (!on.length) return m;
  for (let t = 0; t < m.ind.length; t += 3) { const a = m.ind[t], b = m.ind[t + 1], c = m.ind[t + 2]; if (off[a] > 0 && off[b] > 0 && off[c] > 0) F.push([a, b, c]); }
  /* corners made twice (a hem and its lining, the first column and the last) go together, or a seam opens */
  const same = new Map(), twin = new Int32Array(n).fill(-1); for (const i of on) { const k = Math.round(P[i * 3] * 5e3) + ',' + Math.round(P[i * 3 + 1] * 5e3) + ',' + Math.round(P[i * 3 + 2] * 5e3); if (same.has(k)) twin[i] = same.get(k); else same.set(k, i); }
  const lift = () => { for (const i of on) { if (twin[i] >= 0) continue; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], r = onto(S, p); if (!r || r.d >= off[i] || r.d < -0.07) continue; for (let a = 0; a < 3; a++) P[i * 3 + a] += r.n[a] * (off[i] - r.d); } for (const i of on) if (twin[i] >= 0) for (let a = 0; a < 3; a++) P[i * 3 + a] = P[twin[i] * 3 + a]; };
  lift();
  const box = new Float32Array(F.length * 6), bins = Array.from({ length: 32 }, () => []), h = {}, first = P.slice ? P.slice() : Array.from(P);
  /* and the faces: where a corner of the body still looks out between three corners of the cloth, those three go up. `Q`: where the cloth stands now, `SP` and `SN` the body and how it faces, `how` the turns the cloth has had, `far` how far a corner may be moved in all */
  const cover = (all, Q, SP, SN, how, k0, far) => {
    for (const b of bins) b.length = 0; const wide = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    F.forEach((f, k) => { for (let a = 0; a < 3; a++) { const x = Q[f[0] * 3 + a], y = Q[f[1] * 3 + a], z = Q[f[2] * 3 + a]; box[k * 6 + a * 2] = Math.min(x, y, z); box[k * 6 + a * 2 + 1] = Math.max(x, y, z); wide[a * 2] = Math.min(wide[a * 2], x, y, z); wide[a * 2 + 1] = Math.max(wide[a * 2 + 1], x, y, z); } for (let s = slab(box[k * 6]), e = slab(box[k * 6 + 1]); s <= e; s++) bins[s].push(k); });
    let n = 0; const up = new Float32Array(P.length);
    for (const i of all) {
      const nx = SN[i * 3], ny = SN[i * 3 + 1], nz = SN[i * 3 + 2]; if (!(nx || ny || nz)) continue; const q = [SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2]], d = [nx, ny, nz]; if (q[0] < wide[0] - 0.06 || q[0] > wide[1] + 0.06 || q[1] < wide[2] - 0.06 || q[1] > wide[3] + 0.06 || q[2] < wide[4] - 0.06 || q[2] > wide[5] + 0.06) continue; const t = met(Q, F, box, bins, q, d, -0.06, 0.05, h); if (t < -1) continue;
      const f = F[h.f], want = k0 * Math.min(off[f[0]], off[f[1]], off[f[2]]); if (t >= want) continue; const s = [1 - h.u - h.v, h.u, h.v], g = (want - t) / (s[0] * s[0] + s[1] * s[1] + s[2] * s[2]); n++;
      f.forEach((c, k) => { const l = Math.min(0.03, g * s[k]); let e = [d[0] * l, d[1] * l, d[2] * l]; if (how) { const M = how[c]; e = [M[0] * e[0] + M[3] * e[1] + M[6] * e[2], M[1] * e[0] + M[4] * e[1] + M[7] * e[2], M[2] * e[0] + M[5] * e[1] + M[8] * e[2]]; } if (twin[c] >= 0) c = twin[c]; for (let a = 0; a < 3; a++) if (Math.abs(e[a]) > Math.abs(up[c * 3 + a])) up[c * 3 + a] = e[a]; });
    }
    if (n) for (const i of on) { const j = twin[i] >= 0 ? twin[i] : i; let x = P[i * 3] + up[j * 3], y = P[i * 3 + 1] + up[j * 3 + 1], z = P[i * 3 + 2] + up[j * 3 + 2]; const a = x - first[i * 3], b = y - first[i * 3 + 1], c = z - first[i * 3 + 2], l = Math.hypot(a, b, c); if (l > far) { const k = far / l; x = first[i * 3] + a * k; y = first[i * 3 + 1] + b * k; z = first[i * 3 + 2] + c * k; } P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
    return n;
  };
  for (let k = 0; k < 4; k++) if (!cover(S.out, P, S.P, S.N, null, 0.75, 1)) break;
  for (const i of on) {
    const r = onto(S, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); if (!r || r.d > 0.06) continue; const w = new Map(); r.t.forEach((c, k) => { for (let q = 0; q < 4; q++) { const s = S.sw[c * 4 + q] * r.s[k]; if (s > 0) w.set(S.si[c * 4 + q], (w.get(S.si[c * 4 + q]) || 0) + s); } });
    /* between the chest and the arm it goes with the shoulder's own bone, which turns whole: a cloth shared between two that part by a right angle sinks */
    for (const [arm, cap, chest] of S.caps) { const a = w.get(arm) || 0, c = w.get(chest) || 0, b = Math.min(a, c); const g = KA * (a - b); if (a > 0) { w.set(cap, 2 * b + g); w.set(arm, a - b - g); w.set(chest, c - b); } }
    const e = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0) || 1; for (let q = 0; q < 4; q++) { m.si[i * 4 + q] = q < e.length ? e[q][0] : 0; m.sw[i * 4 + q] = q < e.length ? e[q][1] / s : 0; }
  }
  /* tried on: the same, with the arms held in each of four ways; and what that let out is shared with the cloth beside it, or it stands in points */
  for (let i = 0; i < P.length; i++) first[i] = P[i]; const Q = new Float32Array(P.length), SP = new Float32Array(S.P.length), SN = new Float32Array(S.P.length), how = [], hs = [], all = S.bare;
  for (const d of TRY) {
    moved(P, m.si, m.sw, on, S, d, Q, how); moved(S.P, S.si, S.sw, all, S, d, SP, hs);
    for (const i of all) { const M = hs[i], x = S.N[i * 3], y = S.N[i * 3 + 1], z = S.N[i * 3 + 2], X = M[0] * x + M[1] * y + M[2] * z, Y = M[3] * x + M[4] * y + M[5] * z, Z = M[6] * x + M[7] * y + M[8] * z, l = Math.hypot(X, Y, Z), k = l > 0.45 ? 1 / l : 0; SN[i * 3] = X * k; SN[i * 3 + 1] = Y * k; SN[i * 3 + 2] = Z * k; }   /* (where two turns undo each other the body folds in, and says nothing) */
    cover(all, Q, SP, SN, how, 0.4, give);
  }
  const D = new Float32Array(P.length), K = new Float32Array(n), own = (i) => (twin[i] >= 0 ? twin[i] : i); for (const f of F) for (const i of f) for (const j of f) if (i !== j) { const o = own(i), e = own(j); K[o]++; for (let a = 0; a < 3; a++) D[o * 3 + a] += P[e * 3 + a] - first[e * 3 + a]; }
  const go = on.map((i) => { const o = own(i), k = K[o] || 1; return [0, 1, 2].map((a) => first[i * 3 + a] + 0.6 * (P[o * 3 + a] - first[o * 3 + a]) + 0.4 * D[o * 3 + a] / k); }); on.forEach((i, k) => { for (let a = 0; a < 3; a++) P[i * 3 + a] = go[k][a]; });
  return m;
}
