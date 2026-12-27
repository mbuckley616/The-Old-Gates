/* global THREE */
/* What the great church's inside is built with (Session 3731): planes with pointed holes in them, one vault for every shape of
   bay, clustered pillars, and coloured glass that also colours the sun. The room's frame is the region's, moved: x east, z
   south, y 0 the church's floor (52 over the sea), its middle (366, 134), as its outside has it (coast-oldtown-church.js) */
import { TAU, lerp, HUE as H0, Round as Mason, P } from './coast-mages-rooms-kit.js';
import { surface, SURF, DAY } from './ironhaven-rooms-light.js';
export { TAU, lerp, P };
export const HUE = { ...H0, white: 0xd8c9a9, light: 0xe0d3b6, gilt: 0xb58d4c };   /* the city's own pale stone, warmer than the mages' */
/* the mages' mason, whose turned things also keep to the frame they are drawn in (`K.in`): there every one stood in the room's own */
export class Round extends Mason {
  turn(...a) { const M = this.M, k = M.p.length, e = M.m.elements; super.turn(...a); if (e[0] === 1 && !e[12] && !e[13] && !e[14]) return this; for (const [q, w] of [[M.p, 1], [M.n, 0]]) for (let i = k; i < q.length; i += 3) { const x = q[i], z = q[i + 2]; q[i] = e[0] * x + e[8] * z + e[12] * w; q[i + 1] += e[13] * w; q[i + 2] = e[2] * x + e[10] * z + e[14] * w; } return this; }
}

/* ---------------- the plan, in metres ---------------- */
export const NAVE = { x0: -26.17, x1: 5, n: 5, hw: 7.6, back: 8.6 }, CHOIR = { x0: 19, x1: 34, n: 2 }, PORCH = { x0: -39.2, hw: 4.9 }, AISLE = 14, ARM = { x0: 5.6, x1: 18.4, z: 19.5, mid: 12 }, APSE = { x: 34, r: 7.6, back: 8.6, ring: 14 };
export const Y = { spring: 17.5, apex: 26, arch: 5.6, aisle: 10.7, walk: 11.6, walkTop: 16.6 };
export const WIN = { high: { w: 2.5, y0: 18.4, y1: 25.3 }, aisle: { w: 2.3, y0: 2.6, y1: 9.8 }, arm: { w: 2.1, y0: 14.5, y1: 25 }, chapel: { w: 2.3, y0: 2.55, y1: 9.9 }, choir: { w: 1.9, y0: 16.8, y1: 25.2 }, rose: { y: 19.6, west: 3.8, arm: 3.9 } };
export const GLASS = 0.7;   /* how far behind the wall's face the glass stands */

/* a pointed arch: how high it is over its springing (0 to 1) at `u` of the way from its middle to its foot */
const C = 0.75, RR = 1 + C, TOP = Math.sqrt(RR * RR - C * C);
export const arc = (u) => Math.sqrt(Math.max(0, RR * RR - (Math.min(1, Math.abs(u)) + C) ** 2)) / TOP;
export const spr = (h) => (h.round ? h.y1 : h.y1 - Math.min(h.y1 - h.y0, h.rise ?? h.w * 0.95));
export const head = (h, u) => { const s = spr(h); return s + (h.y1 - s) * arc((u - h.u) / (h.w / 2)); };

/* an upright plane from A to B (x, z), looking at `inn`: `at(u, y, o)`, u metres along, o behind the face */
export function plane(A, B, inn) { const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; let nx = -uz, nz = ux; if ((inn[0] - A[0]) * nx + (inn[1] - A[1]) * nz < 0) { nx = -nx; nz = -nz; } return { L, u: [ux, uz], n: [nx, 0, nz], yaw: Math.atan2(-uz, ux), at: (u, y, o = 0) => [A[0] + ux * u - nx * o, y, A[1] + uz * u - nz * o] }; }

/* A face of wall with holes. A hole: { u, w, y0, y1, rise, d (how deep its sides go), glass, back (a colour: it is blind), sill, open }.
   A round one: { round: r, u, y1: its middle }. What is solid follows what is drawn, `thick` behind the face; false for none */
export function face(R, F, y0, y1, holes = [], { ink = [HUE.white, SURF.stone, 0.03], trim = [HUE.light, SURF.plain, 0.03], thick = 1, panes = null, u0 = 0, u1 = F.L, foot = 0.86 } = {}) {
  const K = R.K, Q = (a, b, c, d, n, ...k) => K.Q(a, b, c, d, n, ...k), N = F.n, E = new Set([u0, u1]);
  for (const h of holes) { const n = h.round ? 10 : h.w > 3 ? 8 : 5, r = h.round || h.w / 2; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) E.add(+(h.u + s * r * Math.sin(i / n * Math.PI / 2)).toFixed(4)); }
  const lo = (h, u) => (h.round ? h.y1 - Math.sqrt(Math.max(0, h.round ** 2 - (u - h.u) ** 2)) : h.y0), hi = (h, u) => (h.round ? h.y1 + Math.sqrt(Math.max(0, h.round ** 2 - (u - h.u) ** 2)) : head(h, u)), half = (h) => h.round || h.w / 2;
  const e = [...E].filter((u) => u >= u0 - 1e-6 && u <= u1 + 1e-6).sort((a, b) => a - b); R.ink(...ink);
  for (let i = 0; i + 1 < e.length; i++) { const a = e[i], b = e[i + 1], m = (a + b) / 2; if (b - a < 1e-4) continue; let pa = y0, pb = y0; const f = (y) => (y < y0 + 1.5 && y0 < 1 ? foot : 1), put = (ya, yb) => { if (ya > pa + 1e-3 || yb > pb + 1e-3) Q(F.at(a, pa), F.at(b, pb), F.at(b, yb), F.at(a, ya), N, f(pa), f(pb), 1, 1); };
    for (const h of holes.filter((q) => Math.abs(m - q.u) < half(q)).sort((p, q) => p.y1 - q.y1)) { put(lo(h, a), lo(h, b)); pa = hi(h, a); pb = hi(h, b); } put(y1, y1); }
  for (const h of holes) { const d = h.d ?? GLASS, l = h.u - half(h), r = h.u + half(h); R.ink(...(h.trim || trim));
    if (h.round) { const n = 28, c = (t, o) => F.at(h.u + Math.cos(t) * h.round, h.y1 + Math.sin(t) * h.round, o); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2; Q(c(a, 0), c(b, 0), c(b, d), c(a, d), [-Math.cos(m) * F.u[0], -Math.sin(m), -Math.cos(m) * F.u[1]]); } }
    else { const s = spr(h), n = h.w > 3 ? 14 : 10, us = Array.from({ length: n + 1 }, (_, i) => h.u + h.w / 2 * Math.sin((i / n - 0.5) * Math.PI)); for (const [u, k] of [[l, 1], [r, -1]]) Q(F.at(u, h.y0, 0), F.at(u, h.y0, d), F.at(u, s, d), F.at(u, s, 0), [F.u[0] * k, 0, F.u[1] * k], 0.9, 0.9, 1, 1);
      for (let i = 0; i < n; i++) { const a = us[i], b = us[i + 1], m = h.u - (a + b) / 2; Q(F.at(a, head(h, a), 0), F.at(b, head(h, b), 0), F.at(b, head(h, b), d), F.at(a, head(h, a), d), [F.u[0] * m, -1, F.u[1] * m]); } if (h.y0 > y0 + 0.01 && !h.nosill) Q(F.at(l, h.y0, 0), F.at(r, h.y0, 0), F.at(r, h.y0, d), F.at(l, h.y0, d), [0, 1, 0]);
      if (h.back !== undefined) { R.ink(h.back, SURF.plain, 0.03); for (let i = 0; i < n; i++) { const a = us[i], b = us[i + 1]; Q(F.at(a, h.y0, d), F.at(b, h.y0, d), F.at(b, head(h, b), d), F.at(a, head(h, a), d), N); } } }
    if (h.glass && panes) panes.push({ F, h, d }); }
  if (!thick || !R.zone) return; const c = [u0, u1]; for (const h of holes) c.push(h.u - half(h), h.u + half(h)); c.sort((a, b) => a - b);
  const box = (a, b, ya, yb) => { const p = F.at((a + b) / 2, 0, thick / 2); R.zone.box(p[0], p[2], (b - a) / 2, thick / 2, F.yaw, ya, yb); };
  for (let i = 0; i + 1 < c.length; i++) { const a = Math.max(u0, c[i]), b = Math.min(u1, c[i + 1]), m = (a + b) / 2; if (b - a < 1e-3) continue; let y = y0 < 1 ? -1 : y0; for (const h of holes.filter((q) => !q.glass && q.back === undefined && Math.abs(m - q.u) < half(q)).sort((p, q) => p.y1 - q.y1)) { if (h.y0 > y + 0.02) box(a, b, y, h.y0); y = lerp(spr(h), h.y1, 0.75); } if (y1 > y) box(a, b, y, y1); }
}

/* ---------------- one vault for every bay ----------------
   `q`, the bay's corners in order (three or four); its webs meet over `c`, or over their middle. Each web climbs from the arch over
   its own side to the crown, and two webs meet along a rib: y = f(|t s|), whatever the bay's shape. `rib`: which sides have one */
export function vault(R, q, spring, apex, { c = null, ink = [HUE.white, SURF.plain, 0.02], ribs = true, sides = [], w = 0.13 } = {}) {
  const M = R.M, n = q.length, O = c || [q.reduce((s, p) => s + p[0], 0) / n, q.reduce((s, p) => s + p[1], 0) / n], f = (v) => spring + (apex - spring) * arc(v), T = 7, S = 10; R.ink(...ink); const col = M.col.clone();
  const at = (i, t, s) => { const A = q[i], B = q[(i + 1) % n], k = (s + 1) / 2, x = lerp(A[0], B[0], k), z = lerp(A[1], B[1], k); return [O[0] + t * (x - O[0]), f(t * s), O[1] + t * (z - O[1])]; };
  const norm = (i, t, s) => { const h = 0.01, a = at(i, Math.min(1, t + h), s), b = at(i, Math.max(0.02, t - h), s), e = at(i, Math.max(t, 0.02), Math.min(1, s + h)), g = at(i, Math.max(t, 0.02), Math.max(-1, s - h)), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [e[0] - g[0], e[1] - g[1], e[2] - g[2]]; let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; const l = Math.hypot(x, y, z) || 1; if (y > 0) { x = -x; y = -y; z = -z; } return [x / l, y / l, z / l]; };
  const tri = (i, a, b, d) => { const p = [a, b, d].map(([t, s]) => at(i, t, s)), k = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]); for (const j of k < 0 ? [0, 1, 2] : [0, 2, 1]) { const m = norm(i, ...[a, b, d][j]); M.p.push(...p[j]); M.n.push(...m); M.c.push(col.r, col.g, col.b); M.s.push(M.surf, 0); } };
  for (let i = 0; i < n; i++) { if (c && i === n - 1) continue; /* a half circle's own open side */ for (let a = 0; a < T; a++) for (let b = 0; b < S; b++) { const t0 = a / T, t1 = (a + 1) / T, s = (k) => Math.sin((k / S - 0.5) * Math.PI), s0 = s(b), s1 = s(b + 1); tri(i, [t0, s0], [t1, s0], [t1, s1]); if (a) tri(i, [t0, s0], [t1, s1], [t0, s1]); } }
  if (!ribs) return; R.ink(HUE.light, SURF.plain, 0.03); const L = 8;
  const run = (g, d, k = w) => { for (let j = 0; j < L; j++) { const A = g(d + (1 - d) * Math.sin(j / L * Math.PI / 2)), B = g(d + (1 - d) * Math.sin((j + 1.02) / L * Math.PI / 2)); A[1] -= 0.04; B[1] -= 0.04; R.tube(A, B, k, k, 5); } };
  for (let i = 0; i < n; i++) run((t) => at(i % n, Math.min(1, t), -1), 0); for (const i of sides) for (const s of [-1, 1]) run((t) => at(i, 1, s * Math.min(1, t)), 0, w * 1.5);
  R.ink(HUE.gilt).turn(O[0], apex - 0.24, O[1], [[0, 0], [w * 1.6, 0.02], [w * 2.6, 0.12], [w * 2.6, 0.22]], 12);
}

/* a pillar: a core and four shafts, on one foot, under one capital */
export function pillar(R, x, z, y1, { r = 0.55, y0 = 0, solid = true } = {}) {
  const k = r / 0.55; R.ink(HUE.light, SURF.plain, 0.03).turn(x, y0, z, [[r * 1.72, 0], [r * 1.72, 0.3], [r * 1.5, 0.36], [r * 1.5, 0.5], [r * 1.3, 0.6], [r * 1.02, 0.66]], 8); R.ink(HUE.white, SURF.plain, 0.02).turn(x, y0 + 0.6, z, Array.from({ length: 5 }, (_, i) => [r, (y1 - y0 - 1.3) * i / 4]), 12);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4, u = x + Math.cos(a) * r * 1.05, v = z + Math.sin(a) * r * 1.05; R.turn(u, y0 + 0.6, v, Array.from({ length: 5 }, (_, j) => [0.15 * k, (y1 - y0 - 1.3) * j / 4]), 7); }
  R.ink(HUE.light, SURF.plain, 0.03).turn(x, y1 - 0.75, z, [[r * 1.22, 0], [r * 1.34, 0.06], [r * 1.2, 0.12], [r * 1.35, 0.36], [r * 1.75, 0.58], [r * 1.75, 0.76], [0, 0.76]], 8); if (solid && R.zone) R.zone.circle(x, z, r * 1.25, y0 - 1, y1);
}
/* a slim shaft up a wall, from a corbel */
export function shaft(R, x, z, y0, y1, r = 0.17) { R.ink(HUE.white, SURF.plain, 0.02).turn(x, y0, z, [[0, 0], [r * 1.6, 0.3], [r * 1.6, 0.4], [r, 0.45], ...Array.from({ length: 6 }, (_, i) => [r, 0.45 + (y1 - y0 - 0.9) * (i + 1) / 6]), [r * 1.9, y1 - y0 - 0.12], [r * 1.9, y1 - y0]], 8); }

/* ---------------- the glass, and what the sun is after it ----------------
   One piece of GLSL says what colour a window is at a place in it. The panes are drawn with it, and every surface of the room asks
   it too: from where it stands, back along the line to the sun, which window does that line go out by, and what colour is it there?
   So the patches on the floor are the windows themselves, and go across the church with the day, for no light but the sun's */
const PAINT = /* glsl */`
vec3 hue_(float i){ i = mod(floor(i + 0.5), 4.0); return i < 0.5 ? vec3(0.74, 0.05, 0.05) : (i < 1.5 ? vec3(0.07, 0.17, 0.66) : (i < 2.5 ? vec3(0.95, 0.43, 0.06) : vec3(0.05, 0.36, 0.16))); }
vec3 lancet_(vec2 q, float w, float h, float s){ float k = floor(q.y / 1.15), y = fract(q.y / 1.15) * 1.15 - 0.575, r = length(vec2(q.x, y)) / w, e = w * 0.5 - abs(q.x);
  vec2 g = vec2(q.x + q.y, q.x - q.y) * 2.1; float c = mod(floor(g.x) + floor(g.y), 2.0); vec3 v = mix(vec3(0.05, 0.13, 0.56), vec3(0.1, 0.3, 0.8), c);
  v = mix(v, hue_(k + s + 2.0), 1.0 - smoothstep(0.31, 0.33, r)); v = mix(v, hue_(k + s), 1.0 - smoothstep(0.21, 0.23, r)); v = mix(v, vec3(0.95, 0.76, 0.38), 1.0 - smoothstep(0.08, 0.1, r));
  return mix(hue_(floor(q.y * 2.6) + s), v, smoothstep(0.12, 0.14, e)); }
vec3 rose_(vec2 p, float R){ float r = length(p) / R, a = atan(p.y, p.x) / 6.2832 * 12.0, i = floor(a), f = abs(fract(a) - 0.5); vec3 v = vec3(0.07, 0.18, 0.62);
  float o = length(vec2((fract(a) - 0.5) * r * 0.52, r - 0.83)); v = mix(v, hue_(i), 1.0 - smoothstep(0.115, 0.125, o)); float n = length(vec2((fract(a) - 0.5) * r * 0.52, (r - 0.5) * 0.55)); v = mix(v, hue_(i + 1.0), 1.0 - smoothstep(0.095, 0.105, n)); v = mix(v, vec3(1.0, 0.66, 0.2), 1.0 - smoothstep(0.24, 0.26, r)); return mix(v, vec3(0.78, 0.07, 0.06), 1.0 - smoothstep(0.1, 0.12, r)); }
/* a pointed window's outline: 1 within it */
float in_(vec2 q, float w, float h){ float c = 0.75, u = min(1.0, abs(q.x) / (w * 0.5)) , R = 1.0 + c, s = h - w * 0.95, y = s + w * 0.95 * sqrt(max(0.0, R * R - (u + c) * (u + c))) / ${TOP.toFixed(5)}; return smoothstep(-0.05, 0.05, w * 0.5 - abs(q.x)) * smoothstep(-0.05, 0.05, q.y) * smoothstep(-0.05, 0.05, y - q.y); }
`;
const g1 = (v) => (+v).toFixed(4), W = (w) => `${g1(w.w)}, ${g1(w.y1 - w.y0)}`;
const TINT = /* glsl */`uniform vec3 uTo; uniform float uDayOn; ${PAINT}
vec3 win_(vec2 q, float w, float h, float s){ float k = in_(q, w, h); return k > 0.0 ? lancet_(q, w, h, s) * k : vec3(0.0); }
vec3 ros_(vec2 p, float R){ return rose_(p, R) * smoothstep(0.06, -0.06, length(p) - R); }
vec3 paneTint(vec3 at){ if (uDayOn < 0.5) return vec3(1.0); vec3 d = uTo, c = vec3(0.0), h; float s, t, k, n;
  if (abs(d.z) > 0.02) { s = sign(d.z);
    for (int i = 0; i < 2; i++) { t = (s * (i < 1 ? ${g1(NAVE.hw + GLASS)} : ${g1(AISLE + GLASS)}) - at.z) / d.z; if (t < 0.0) continue; h = at + d * t; h.y -= i < 1 ? ${g1(WIN.high.y0)} : ${g1(WIN.aisle.y0)}; if (h.y < -0.1 || h.y > 7.4) continue;
      if (h.x > ${g1(NAVE.x0)} && h.x < ${g1(NAVE.x1)}) { n = ${g1((NAVE.x1 - NAVE.x0) / NAVE.n)}; k = floor((h.x - ${g1(NAVE.x0)}) / n); if (i == 1 && s < 0.0 && k > 3.5) continue; h.x = (fract((h.x - ${g1(NAVE.x0)}) / n) - 0.5) * n; }
      else if (h.x > ${g1(CHOIR.x0)} && h.x < ${g1(CHOIR.x1)}) { k = floor((h.x - ${g1(CHOIR.x0)}) / 7.5) + 5.0; h.x = (fract((h.x - ${g1(CHOIR.x0)}) / 7.5) - 0.5) * 7.5; } else continue;
      h.x *= s; c += i < 1 ? win_(h.xy, ${W(WIN.high)}, k) : win_(h.xy, ${W(WIN.aisle)}, k + 2.0); }
    t = (s * ${g1(ARM.z + GLASS)} - at.z) / d.z; if (t > 0.0) { h = at + d * t; c += ros_(vec2((h.x - ${g1(ARM.mid)}) * s, h.y - ${g1(WIN.rose.y)}), ${g1(WIN.rose.arm)}); } }
  if (d.x < -0.02) { t = (${g1(PORCH.x0 - GLASS)} - at.x) / d.x; if (t > 0.0) { h = at + d * t; c += ros_(vec2(h.z, h.y - ${g1(WIN.rose.y)}), ${g1(WIN.rose.west)}); } }
  if (d.x > 0.02) for (int i = 0; i < 6; i++) { float a = (float(i) - 2.5) * 0.5235988; vec2 m = vec2(cos(a), sin(a)), l = vec2(-m.y, m.x); s = dot(d.xz, m); if (s < 0.03) continue; vec2 o = at.xz - vec2(${g1(APSE.x)}, 0.0);
    t = (${g1(APSE.r * Math.cos(Math.PI / 12) + GLASS)} - dot(o, m)) / s; if (t > 0.0) { h = at + d * t; c += win_(vec2(dot(h.xz - vec2(${g1(APSE.x)}, 0.0), l), h.y - ${g1(WIN.choir.y0)}), ${W(WIN.choir)}, float(i)); }
    t = (${g1(APSE.ring * Math.cos(Math.PI / 12) + GLASS)} - dot(o, m)) / s; if (t > 0.0) { h = at + d * t; c += win_(vec2(dot(h.xz - vec2(${g1(APSE.x)}, 0.0), l), h.y - ${g1(WIN.chapel.y0)}), ${W(WIN.chapel)}, float(i) + 1.0); } }
  return c * c * 1.6 + c * 0.2; }   /* deeper than the pane: white stone in full sun would bleach it */`;
const TO = { value: new THREE.Vector3(0, 1, 0) }, ON = { value: 0 };
/* the room's surface: asked about the sun as above; and its walls are laid in great pale blocks with a joint one can hardly find, where the
   kit's stone is a cottage's */
export function stained(key) { const m = surface(key, TINT, { uTo: TO, uDayOn: ON }), own = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { own(sh, r); sh.fragmentShader = sh.fragmentShader.replace('vec2(0.66, 0.31)', 'vec2(1.5, 0.68)').replace('w = mix(0.07, 0.035, big)', 'w = mix(0.016, 0.016, big)').replace('(0.7 + 0.5 * tone) * mix(0.5, 1.0, mortar)', '(0.86 + 0.24 * tone) * mix(0.72, 1.0, mortar)').replace('* 0.35 * (1.0 - big)', '* 0.0'); }; return m; }
export function sunTick() { TO.value.copy(DAY.dir); ON.value = DAY.sun > 0.02 ? 1 : 0; }

/* the panes themselves: `list` as `face` leaves it; each hole has its `seed` */
export function coloured(list, name) {
  const p = [], uv = [], sh = []; for (const { F, h, d } of list) { const s = h.seed || 0, put = (u, y) => { p.push(...F.at(u, y, d)); uv.push((u - h.u) * (h.flip ? -1 : 1), h.round ? y - h.y1 : y - h.y0); sh.push(h.round ? h.round : h.w, h.round ? -1 : h.y1 - h.y0, s); };
    if (h.round) for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, b = (i + 1) / 32 * TAU; put(h.u, h.y1); put(h.u + Math.cos(a) * h.round, h.y1 + Math.sin(a) * h.round); put(h.u + Math.cos(b) * h.round, h.y1 + Math.sin(b) * h.round); }
    else for (let i = 0; i < 12; i++) { const a = h.u + h.w / 2 * Math.sin((i / 12 - 0.5) * Math.PI), b = h.u + h.w / 2 * Math.sin(((i + 1) / 12 - 0.5) * Math.PI); put(a, h.y0); put(b, h.y0); put(b, head(h, b)); put(a, h.y0); put(b, head(h, b)); put(a, head(h, a)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('shape', new THREE.Float32BufferAttribute(sh, 3));
  const u = { uSky: { value: new THREE.Vector3() }, uTo: TO, uSun: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec3 shape; varying vec2 q_; varying vec3 s_; varying vec3 w_; void main(){ q_ = uv; s_ = shape; w_ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uSky; uniform vec3 uTo; uniform float uSun; varying vec2 q_; varying vec3 s_; varying vec3 w_; ${PAINT}
    void main(){ vec3 c; float l = 0.0, w = max(fwidth(q_.x), fwidth(q_.y)) * 0.7; if (s_.y < 0.0) { float r = length(q_), a = atan(q_.y, q_.x) / 6.2832 * 12.0; c = rose_(q_, s_.x); l = max(l, smoothstep(0.075 + w, 0.075, abs(fract(a) - 0.5) < 0.0 ? 1.0 : min(fract(a), 1.0 - fract(a)) * r * 0.5236) * step(0.25 * s_.x, r)); l = max(l, smoothstep(0.08 + w, 0.08, abs(r - 0.66 * s_.x))); l = max(l, smoothstep(0.08 + w, 0.08, abs(r - 0.26 * s_.x))); l = max(l, smoothstep(0.14 + w, 0.14, s_.x - r)); }
      else { c = lancet_(q_, s_.x, s_.y, s_.z); l = smoothstep(0.022 + w, 0.022, abs(abs(q_.x) - s_.x * 0.5 + 0.13)); float y = fract(q_.y / 1.15) * 1.15 - 0.575, r = length(vec2(q_.x, y)) / s_.x; l = max(l, smoothstep(0.022 + w, 0.022, abs(r - 0.32) * s_.x)); l = max(l, smoothstep(0.018 + w, 0.018, abs(r - 0.22) * s_.x)); l = max(l, smoothstep(0.03 + w, 0.03, min(fract(q_.y / 1.15), 1.0 - fract(q_.y / 1.15)) * 1.15)); vec2 g = abs(fract(vec2(q_.x + q_.y, q_.x - q_.y) * 2.1) - 0.5); l = max(l, 0.8 * smoothstep(0.47 - w, 0.47, max(g.x, g.y)) * step(0.33, r)); }
      float k = 0.75 + 0.25 * sin(q_.x * 7.0 + s_.z) * sin(q_.y * 5.3); float into = pow(max(dot(normalize(w_ - cameraPosition), uTo), 0.0), 6.0) * uSun; gl_FragColor = vec4(mix(c * k * uSky * (1.0 + 2.2 * into) + c * 0.006, vec3(0.004), clamp(l, 0.0, 1.0)), 1.0); }` })); m.name = name; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false;
  m.userData.tick = () => { u.uSky.value.copy(DAY.col).multiplyScalar(1.25); u.uSun.value = DAY.sun; }; return m;
}
/* the same windows for `light`, one lamp's worth of sky each */
export const skies = (list) => list.map(({ F, h, d }) => { const y = h.round ? h.y1 : (h.y0 + h.y1) / 2, a = F.at(0, 0), A = h.round ? 3.1 * h.round ** 2 : h.w * (h.y1 - h.y0); return { x: h.u, y: y - 1.2, w: Math.sqrt(A), h: 2.4, d, gain: 0.34 * Math.sqrt(A), o: [a[0], a[2]], ax: F.u, nm: [F.n[0], F.n[2]] }; });
