/* global THREE */
/* The green stone under the iron mine as a crystal, and the rock it stands in (Session 4015).
   A crystal is the space inside a few planes: long sides that lean in a very little, and as many slopes at its head that do not quite meet in one point. So every face of it is truly flat and
   every edge truly straight, whatever its size, and what a body is stopped by is cut from the same planes. Each face knows at every corner how far in from its nearest edge it is, and
   the surface below draws from that: a line of light along the edge, pale behind it, deep and dark in the middle, and a slow light further in than the face, which slides as the eye moves.
   The rock's colour is worked out where it is drawn, from where it is: beds that dip to the east, iron along some of them, damp low down and in streaks, and a floor trodden even. */
import { surface, SURF } from './ironhaven-rooms-light.js';
import { bulging } from './collide.js';

const TAU = Math.PI * 2, frac = (v) => v - Math.floor(v), hash = (a, b = 0, c = 0) => frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/* what is left of a ring of points on the side of a line where f is not over nought */
const clip = (R, f) => { const o = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], p = f(a), q = f(b); if (p <= 0) o.push(a); if ((p < 0 && q > 0) || (p > 0 && q < 0)) { const t = p / (p - q); o.push(a.map((v, k) => v + (b[k] - v) * t)); } } return o; };

/* one crystal. `at` its foot, `axis` the way it grows, `h` how long, `r` how thick, `flat` how thin the other way; `cut` a level top in place of a point */
export function crystal(M, zone, { at, axis = [0, 1, 0], h, r, flat = 0.75, yaw = 0, seed = 1, cut = false, n: N = 6, cell = 4, head = [0.5, 0.8] }) {
  const up = unit(axis), side = unit(cross(up, Math.abs(up[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), fore = cross(side, up), turn = (v) => [0, 1, 2].map((k) => side[k] * v[0] + up[k] * v[1] + fore[k] * v[2]), F = [];
  const add = (v, d) => { const l = Math.hypot(...v), w = turn(v.map((q) => q / l)); F.push({ n: w, d: d / l + dot(w, at) }); };
  for (let i = 0; i < N; i++) {
    const a = (i + 0.42 * hash(i, seed, 9)) / N * TAU, R = r * Math.hypot(Math.cos(a), flat * Math.sin(a)) * (0.86 + 0.2 * hash(i, seed)), c = Math.cos(a + yaw), s = Math.sin(a + yaw), hs = h * (head[0] + (head[1] - head[0]) * hash(i, seed, 5)), e = r * 0.16 * hash(i, seed, 6);
    add([c, 0.012, s], R); if (!cut) { const k = R - 0.012 * hs, u = h - hs; add([c * u, k - e, s * u], k * u + (k - e) * hs); }
  }
  if (cut) add([0, 1, 0], h); const foot = { n: up.map((v) => -v), d: -dot(up, at) }, all = [...F, foot];
  F.forEach((f, fi) => {
    const o = f.n.map((v) => v * f.d), t = unit(cross(f.n, Math.abs(f.n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(f.n, t), B = 400; let R = [[-B, -B], [B, -B], [B, B], [-B, B]].map(([u, v]) => o.map((q, k) => q + t[k] * u + b[k] * v));
    for (const g of all) if (g !== f) R = clip(R, (p) => dot(g.n, p) - g.d); R = R.filter((p, i) => Math.hypot(...p.map((v, k) => v - R[(i + 1) % R.length][k])) > 1e-4); if (R.length < 3) return;
    /* its edges, each a line in its own plane and the face on the other side of it */
    const E = R.map((p, i) => { const q = R[(i + 1) % R.length], m = p.map((v, k) => (v + q[k]) / 2), g = all.find((w) => w !== f && Math.abs(dot(w.n, m) - w.d) < 1e-3) || f; let inn = unit(cross(f.n, q.map((v, k) => v - p[k]))); const mid = R.reduce((s2, w) => s2.map((v, k) => v + w[k] / R.length), [0, 0, 0]); if (dot(inn, mid) < dot(inn, p)) inn = inn.map((v) => -v); return { inn, c: dot(inn, p), g }; });
    const far = (e, p) => dot(e.inn, p) - e.c, deep = Math.max(...R.map((p) => Math.min(...E.map((e) => far(e, p)))), ...[0.2, 0.35, 0.5, 0.65, 0.8].flatMap((k) => { const m = R.reduce((s2, w) => s2.map((v, i) => v + w[i] / R.length), [0, 0, 0]); return R.map((p) => Math.min(...E.map((e) => far(e, m.map((v, i) => v + (p[i] - v) * k))))); }).concat(0.01));
    const line = Math.min(0.014 + 0.007 * r, deep * 0.2), wide = Math.min(0.42 * r, deep * 0.95), tone = hash(fi, seed, 3), put = (p, n, d, e) => M.corner(p[0], p[1], p[2], n[0], n[1], n[2], d, e, tone, SURF.plain);
    const lay = (Q, n, d, e) => { if (Q.length < 3) return; const ys = Q.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), m = Math.max(1, Math.round((y1 - y0) / cell)); for (let k = 0; k < m; k++) { let S = Q; if (k) S = clip(S, (p) => y0 + (y1 - y0) * k / m - p[1]); if (k < m - 1) S = clip(S, (p) => p[1] - y0 - (y1 - y0) * (k + 1) / m); for (let i = 1; i + 1 < S.length; i++) { const T = [S[0], S[i], S[i + 1]]; if (dot(cross(T[1].map((v, q) => v - T[0][q]), T[2].map((v, q) => v - T[0][q])), f.n) < 0) T.reverse(); for (const p of T) put(p, n, d(p), e); } } };
    for (const e of E) { let C = R; for (const w of E) if (w !== e) C = clip(C, (p) => far(e, p) - far(w, p)); const soft = unit(f.n.map((v, k) => v + e.g.n[k])); lay(clip(C, (p) => far(e, p) - line), e.g === foot ? f.n : soft, () => 0, e.g === foot ? 0 : 1); C = clip(C, (p) => line - far(e, p)); lay(clip(C, (p) => far(e, p) - wide), f.n, (p) => Math.min(1, far(e, p) / wide), 0); lay(clip(C, (p) => wide - far(e, p)), f.n, () => 1, 0); }
  });
  if (!zone) return; const tip = at.map((v, k) => v + up[k] * h), lo = at[1], hi = tip[1], m = Math.max(1, Math.round((hi - lo) / 2.2));
  for (let k = 0; k < m; k++) { const a = lo + (hi - lo) * k / m, b = lo + (hi - lo) * (k + 1) / m, y = (a + b) / 2; let R = [[-60, -60], [60, -60], [60, 60], [-60, 60]]; for (const g of F) R = clip(R, (p) => g.n[0] * p[0] + g.n[2] * p[1] + g.n[1] * y - g.d); if (R.length < 3) continue; const q = bulging(R); if (q.length < 3) continue; cut && k === m - 1 ? zone.prism(q, a - 0.2, hi, hi) : zone.prism(q, a - 0.2, b); }
}

/* the kit's plain surface, drawn another way */
const redrawn = (key, code) => { const m = surface(key), was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('if (id < 0.5) diffuseColor.rgb *= 0.9 + 0.2 * n2;', `if (id < 0.5) { ${code} }`); }; return m; };
export const adamant = redrawn('markadamant2', /* glsl */`
  float d_ = vColor.r, edge_ = vColor.g, tone_ = vColor.b; vec3 V_ = normalize(wp - cameraPosition), R_ = refract(V_, nn, 0.62);
  /* what is in it: three sheets of cloud, each further in, that slide over one another as the eye moves and rise slowly */
  float in_ = 0.0; for (int i = 0; i < 3; i++) { float t_ = 0.5 + 1.5 * float(i); vec3 q_ = wp + R_ * t_; float k_ = texture2D(noiseTex, vec2(dot(q_.xz, vec2(0.8, 0.6)) * 0.055 + float(i) * 0.31, q_.y * 0.018 - uTime * 0.004)).r; in_ += smoothstep(0.48, 0.86, k_) * (1.0 - 0.22 * float(i)); }
  float along_ = texture2D(noiseTex, vec2(dot(wp.xz, vec2(-nn.z, nn.x)) * 0.35 + tone_, wp.y * 0.012)).g, near_ = 1.0 - d_, rim_ = pow(1.0 - clamp(abs(dot(nn, V_)), 0.0, 1.0), 3.0);
  vec3 deep_ = mix(vec3(0.002, 0.018, 0.009), vec3(0.008, 0.052, 0.027), tone_), c_ = mix(deep_, vec3(0.03, 0.17, 0.085), pow(near_, 3.0) * 0.75 + 0.1 * along_);
  c_ = mix(c_, vec3(0.2, 0.46, 0.29), pow(near_, 9.0) * 0.55 + 0.22 * rim_); c_ += vec3(0.012, 0.1, 0.05) * in_ * (0.3 + 0.7 * d_);
  vec3 l_ = reflect(V_, nn); float glint_ = pow(clamp(dot(l_, normalize(vec3(0.25, 0.85, 0.45))), 0.0, 1.0), 5.0) + 0.7 * pow(clamp(dot(l_, normalize(vec3(-0.7, 0.1, 0.7))), 0.0, 1.0), 6.0) + 0.5 * pow(clamp(dot(l_, normalize(vec3(0.9, 0.2, 0.3))), 0.0, 1.0), 8.0);
  diffuseColor.rgb = mix(c_, vec3(0.34, 0.6, 0.42), edge_ * (0.25 + 0.75 * clamp(glint_ * 2.0, 0.0, 1.0))); kEm = vec3(0.006, 0.07, 0.035) * in_ * d_ * 0.6 + edge_ * vec3(0.3, 0.6, 0.42) * 0.6 * glint_ + (1.0 - edge_) * vec3(0.1, 0.24, 0.16) * glint_ * 0.3;`);
const BED = /* glsl */`
  float b_ = wp.y + wp.x * 0.16 + sin(wp.x * 0.13 + wp.z * 0.19) * 2.2 + (n1 - 0.5) * 1.6, wide_ = texture2D(noiseTex, vec2(b_ * 0.052, 0.31)).r, thin_ = texture2D(noiseTex, vec2(b_ * 0.31 + n2 * 0.05, 0.73)).g, joint_ = fract(b_ * 0.42 + 0.2 * n1);
  float level_ = smoothstep(0.72, 0.9, nn.y), run_ = texture2D(noiseTex, vec2((abs(nn.x) > abs(nn.z) ? wp.z : wp.x) * 0.11, wp.y * 0.008)).r;
  float iron_ = smoothstep(0.5, 0.72, wide_ + 0.25 * (n2 - 0.5) + 0.3 * smoothstep(-16.0, -26.0, wp.x) * smoothstep(5.0, 12.0, wp.z) * smoothstep(-6.0, -2.0, wp.y));
  vec3 wall_ = mix(vec3(0.62, 0.64, 0.7), vec3(1.25, 1.22, 1.18), smoothstep(0.25, 0.75, wide_ * 0.6 + thin_ * 0.4)); wall_ = mix(wall_, vec3(1.32, 0.76, 0.52), iron_ * 0.85); wall_ *= 0.82 + 0.3 * n3; wall_ *= 1.0 - 0.38 * (1.0 - smoothstep(0.0, 0.07, joint_)) * (0.4 + n2);
  float damp_ = clamp(smoothstep(0.52, 0.8, run_) * 0.8 + smoothstep(-24.0, -36.0, wp.y) * 0.4, 0.0, 1.0); wall_ *= mix(vec3(1.0), vec3(0.5, 0.55, 0.6), damp_);
  vec3 floor_ = vec3(0.86, 0.83, 0.79) * (0.9 + 0.2 * n1) * (0.93 + 0.14 * n3); floor_ *= 1.0 - 0.3 * smoothstep(-20.0, -34.0, wp.y) * smoothstep(0.4, 0.75, n1); floor_ = mix(floor_, floor_ * vec3(1.14, 0.88, 0.74), iron_ * smoothstep(-14.0, -26.0, wp.x) * 0.7);
  diffuseColor.rgb *= mix(wall_, floor_, level_);`;
export const bedrock = redrawn('markbedrock', BED), deeprock = redrawn('markbedrock2', BED);   /* the second is lit by what glows in the shut tunnel, and never by a lamp (mark-stones-tunnel.js) */

/* rock is round where it is worn and sharp only where it broke: corners that share a place share a slope, unless they are more than sixty degrees apart. `plain`: only the bare rock, never the dressed stone */
export function worn(M) {
  const p = M.p, n = M.n, s = M.s, G = new Map(), m = p.length / 3, was = Float32Array.from(n); for (let i = 0; i < m; i++) { if (s[i * 2] > 0.5) continue; const k = Math.round(p[i * 3] * 50) + ',' + Math.round(p[i * 3 + 1] * 50) + ',' + Math.round(p[i * 3 + 2] * 50); const g = G.get(k); g ? g.push(i) : G.set(k, [i]); }
  for (const g of G.values()) for (const i of g) { let x = 0, y = 0, z = 0; const a = was[i * 3], b = was[i * 3 + 1], c = was[i * 3 + 2]; for (const j of g) { const u = was[j * 3], v = was[j * 3 + 1], w = was[j * 3 + 2]; if (a * u + b * v + c * w > 0.5) { x += u; y += v; z += w; } } const l = Math.hypot(x, y, z) || 1; n[i * 3] = x / l; n[i * 3 + 1] = y / l; n[i * 3 + 2] = z / l; }
}
/* a smooth swelling of the rock, nought to one, some metres across */
export const swell = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), h = (a, b) => hash(a, b, s); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
