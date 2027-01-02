/* global THREE */
// A great whale of the Long Blue, and how thirty of them are drawn (Session 4187; world/seawhales.js says where they are and what they do).
//
// ONE BODY, built here by hand: 26 m from the lip to the notch of the tail, which is what the bones on the vale's beach were (world/whale.js). The head is a
// quarter of it. The upper jaw is narrow and flat and sits down into the lower, whose lip stands out past it; the corner of the mouth turns down, and the eye is just
// over the corner. The throat is pleated as far as the navel. The flippers are a third of its length and knobbed in front, the fin on the back is small and hooked, and
// knuckles run from it down to the flukes.
// EVERY ONE IS THE SAME BODY BENT. A whale is a line of `NODES` places down its back, each with the way it is turned; they are written into one small texture, a row to a
// whale, and the shader sets every corner between the two nodes it lies between. So a pod is one draw for those near, one for those far off and one for what is seen of
// them through the water's top, however many there are. What makes one itself (its size, how pale, how scarred, and a number all its marks are laid by) is in its row too.
// THROUGH THE WATER: the sea's sheet is drawn as good as solid (render/water.js), so what lies under it is drawn again after it, paler by how much water the eye looks through.
import { U, lambert } from '../render/shared.js';
import { SWELL, SWELL_U } from '../world/swell.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const LONG = 26, NODES = 15, STEP = 26.6 / (NODES - 1), MOST = 32, WIDE = 36;
/* where things are on it: metres back from the lip, up, and out to the side */
export const AT = { eye: [0, -0.3, 6.4] /* (how far out is the skin's own, below) */, blow: [0, 1.52, 5.35], shoulder: [2.2, -0.95, 8.7], fluke: 24.5 };

/* the body's own line: back from the lip; half its width; its top; its bottom */
const LINE = [[0, 0.16, 0.06, -0.16], [0.18, 0.55, 0.17, -0.5], [0.6, 0.98, 0.3, -0.92], [1.4, 1.36, 0.46, -1.36], [2.6, 1.68, 0.66, -1.72], [3.9, 1.9, 0.9, -2.08], [4.8, 2.0, 1.17, -2.28], [5.3, 2.06, 1.42, -2.38], [5.9, 2.13, 1.36, -2.47], [7, 2.3, 1.48, -2.58],
  [8.6, 2.56, 1.8, -2.62], [10.6, 2.74, 2.04, -2.56], [12.6, 2.66, 2.1, -2.36], [14.6, 2.34, 1.99, -2.04], [16.4, 1.93, 1.8, -1.72], [18.2, 1.44, 1.56, -1.42], [20, 0.96, 1.28, -1.14], [21.8, 0.56, 0.98, -0.86], [23.2, 0.35, 0.68, -0.58], [24.2, 0.3, 0.42, -0.33], [25, 0.24, 0.24, -0.2], [25.6, 0.1, 0.08, -0.07]];
/* a smooth way through such a table (Catmull and Rom's, by uneven steps) */
function along(T, x, c) {
  let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const a = T[Math.max(0, i - 1)], b = T[i], d = T[i + 1], e = T[Math.min(T.length - 1, i + 2)], h = d[0] - b[0], t = clamp((x - b[0]) / h, 0, 1);
  const m0 = (d[c] - a[c]) / Math.max(d[0] - a[0], 1e-6), m1 = (e[c] - b[c]) / Math.max(e[0] - b[0], 1e-6), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[c] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * d[c] + (t3 - t2) * h * m1;
}
const MOUTH = [[0, 0.0], [0.6, 0.1], [2, 0.16], [3.6, 0.1], [4.8, -0.1], [5.7, -0.42], [6.3, -0.82], [7.4, -0.72], [9, -0.5], [13, -0.25], [18, 0.05], [26, 0.05]];
const CORNER = 6.35;
/* how far a place on the side of it is from the middle line: for what must lie on the skin */
export function girth(l) { return { w: along(LINE, clamp(l, 0, 25.6), 1), top: along(LINE, clamp(l, 0, 25.6), 2), bot: along(LINE, clamp(l, 0, 25.6), 3) }; }

class Cut {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.l = []; this.i = []; }
  v(p, n, c, b, l) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.b.push(b[0], b[1], b[2], b[3]); this.l.push(l[0], l[1], l[2], l[3]); return this.p.length / 3 - 1; }
  /* a sheet of places, `P[j][i]`, with what each carries; its own normals, by its neighbours; `out`: a place within it, to tell its outside by */
  sheet(P, of, flip) {
    const J = P.length, I = P[0].length, at = [], d = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (let j = 0; j < J; j++) { at.push([]); for (let i = 0; i < I; i++) {
      let a = d(P[Math.max(j - 1, 0)][i], P[Math.min(j + 1, J - 1)][i]), b = d(P[j][Math.max(i - 1, 0)], P[j][Math.min(i + 1, I - 1)]); if (Math.hypot(...b) < 1e-5) { const q = j ? j - 1 : 1; b = d(P[q][Math.max(i - 1, 0)], P[q][Math.min(i + 1, I - 1)]); }
      let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const k = (flip ? -1 : 1) / (Math.hypot(...n) || 1); n = n.map((x) => x * k); const o = of(j, i, P[j][i]); at[j].push(this.v(P[j][i], o.n || n, o.c, o.b, o.l)); } }
    for (let j = 0; j + 1 < J; j++) for (let i = 0; i + 1 < I; i++) { const a = at[j][i], b = at[j + 1][i], c = at[j + 1][i + 1], e = at[j][i + 1]; if (flip) this.i.push(a, c, b, a, e, c); else this.i.push(a, b, c, a, c, e); }
  }
  /* a small dome on the skin: a knob, or what grows there */
  dome(p, n, r, h, k, c, body, limb) {
    const u = new V3(...n).normalize(), t = new V3(0, 0, 1).cross(u); if (t.lengthSq() < 0.01) t.set(1, 0, 0); t.normalize(); const s = u.clone().cross(t), at = [], ring = (q, up, m, tint) => { const R = []; for (let i = 0; i < k; i++) { const a = i / k * TAU, x = t.clone().multiplyScalar(Math.cos(a)).addScaledVector(s, Math.sin(a)); const P = new V3(...p).addScaledVector(x, r * q).addScaledVector(u, up), N = x.multiplyScalar(1 - m).addScaledVector(u, m).normalize(); R.push(this.v(P.toArray(), N.toArray(), c.map((z) => z * tint), body, limb)); } return R; };
    at.push(ring(1, -h * 0.25, 0.35, 0.8), ring(0.68, h * 0.7, 0.62, 1)); const top = this.v(new V3(...p).addScaledVector(u, h).toArray(), u.toArray(), c, body, limb);
    for (let i = 0; i < k; i++) { const j = (i + 1) % k; this.i.push(at[0][i], at[0][j], at[1][j], at[0][i], at[1][j], at[1][i], at[1][i], at[1][j], top); }
  }
  geo() { const g = new THREE.BufferGeometry(), put = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); put('position', this.p, 3); put('normal', this.n, 3); put('color', this.c, 3); put('aBody', this.b, 4); put('aLimb', this.l, 4); g.setIndex(this.i); return g; }
}

/* a place on the skin: `l` back from the lip, `a` from 0 on the back to 1 at the line of the mouth to 2 under the belly, `s` the side */
function skin(l, a, s) {
  const w = along(LINE, l, 1), top = along(LINE, l, 2), bot = along(LINE, l, 3); let m = along(MOUTH, l, 1); m = clamp(m, bot * 0.72, top * 0.6); const head = 1 - ease(CORNER - 1.2, CORNER + 0.25, l), tuck = mix(1, mix(0.86, 0.9, ease(0, 4, l)), head);
  if (a <= 1) { const t = a * Math.PI / 2, e = mix(1, 0.8, head) /* the upper jaw is flat, with a ridge down it */, x = w * tuck * Math.pow(Math.sin(t), mix(1, 0.92, head)); return [s * x, m + (top - m) * Math.pow(Math.max(Math.cos(t), 0), e) + 0.07 * head * Math.exp(-x * x * 30) * ease(0.4, 1.4, l), l]; }
  const t = (a - 1) * Math.PI / 2; return [s * w * Math.pow(Math.max(Math.cos(t), 0), 0.9), m + (bot - m) * Math.pow(Math.sin(t), 0.92) - 0.0, l];
}
{ let a = 0.5, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (skin(AT.eye[2], m, 1)[1] > AT.eye[1]) a = m; else b = m; } AT.eye[0] = skin(AT.eye[2], a, 1)[0]; }
const WHITE = [1, 1, 1], NO = [0, 0, 0, 0];
function body(fine) {
  const C = new Cut(), J = fine ? 76 : 24, A = fine ? 10 : 4, B = fine ? 12 : 4, L = [];
  for (let j = 0; j <= J; j++) { const u = j / J; L.push(u < 0.42 ? Math.pow(u / 0.42, 1.35) * 7.6 : 7.6 + (u - 0.42) / 0.58 * (25.6 - 7.6)); }
  for (const s of [1, -1]) {
    const arc = (l, a) => { let g = 0, q = skin(l, 0, s); const n = 8; for (let k = 1; k <= n; k++) { const r = skin(l, a * k / n, s); g += Math.hypot(r[0] - q[0], r[1] - q[1]); q = r; } return g; };
    const of = (from, to, n) => (j, i) => { const a = mix(from, to, i / n), l = L[j], lip = l < CORNER + 0.1 ? Math.exp(-Math.abs(a - 1) * 26) : 0; return { c: WHITE.map((x) => x * (1 - 0.55 * lip)), b: [l, arc(l, a) * s, a > 1 ? (a - 1) : 0, a * 0.5], l: NO }; };
    C.sheet(L.map((l) => Array.from({ length: A + 1 }, (_, i) => skin(l, i / A, s))), of(0, 1, A), s > 0);
    C.sheet(L.map((l) => Array.from({ length: B + 1 }, (_, i) => skin(l, 1 + Math.max(i / B, 1e-4), s))), of(1, 2, B), s > 0);
    /* the floor of the lip: what is seen in the line of the mouth */
    const H = L.filter((l) => l < CORNER + 0.5); C.sheet(H.map((l) => [skin(l, 1, s), skin(l, 1.0001, s)]), (j, i, p) => ({ c: [0.12, 0.1, 0.1], b: [H[j], 2, 0, 0.3], l: NO, n: [0, 1, 0] }), s < 0);
  }
  /* the fin on its back, small, and hooked */
  { const F = [], n = fine ? 9 : 3, h = fine ? 5 : 2; for (const s of [1, -1]) { F.length = 0; for (let j = 0; j <= h; j++) { const v = j / h, r = []; for (let i = 0; i <= n; i++) { const u = i / n, c = mix(1.9, 0.16, Math.pow(v, 0.72)), l = 16.5 + v * 1.35 + v * v * 0.5 + u * c; r.push([s * 0.16 * (1 - v * 0.8) * Math.sin(Math.PI * Math.pow(u, 0.7)), girth(Math.min(l, 25)).top - 0.12 + v * 0.78 + (1 - v) * 0.02, l]); } F.push(r); } C.sheet(F.map((r) => r.slice()), (j, i, p) => ({ c: WHITE, b: [p[2], s * j * 0.16, 0, 0.0], l: NO }), s < 0); } }
  /* the flippers: out from the shoulder, swept back, thick in front and thin behind, with knobs down the front of them */
  const CH = [[0, 1.5], [0.12, 1.82], [0.3, 1.85], [0.55, 1.52], [0.78, 1.08], [0.92, 0.7], [1, 0.16]], n = fine ? 34 : 8, m = fine ? 7 : 2, SP = 7.9, S = AT.shoulder;
  const knob = (u) => (fine ? 0.1 * Math.pow(Math.abs(Math.sin(u * 9.5 * Math.PI)), 1.5) * ease(0.1, 0.25, u) * (1 - 0.5 * u) : 0);
  for (const s of [1, -1]) for (const up of [1, -1]) { const P = []; for (let j = 0; j <= n; j++) { const u = j / n, flare = (1 - ease(0.05, 0.24, u)) ** 2 /* (where it comes out of the side it is thick, and runs into it) */, c = along(CH, u, 1) + 0.55 * flare, lead = S[2] - 0.75 + 0.5 * u * u * SP * 0.55 - 0.35 * Math.sin(u * Math.PI) - 0.22 * flare, r = []; for (let i = 0; i <= m; i++) { const v = Math.pow(i / m, 1.5), th = 0.5 * mix(0.5, 0.07, Math.pow(u, 0.7)) * 2.6 * (Math.sqrt(v) * 0.9 * (1 - v)) * (1 + 0.9 * flare); r.push([s * (S[0] - 0.55 + u * SP), S[1] + up * th - 0.25 * u * u, lead - knob(u) * (1 - v) * (1 - v) + v * c]); } P.push(r); }
    C.sheet(P, (j, i, p) => ({ c: WHITE.map((x) => x * (0.45 + 0.55 * ease(0.07, 0.2, j / n))), b: [j / n * SP + 3, i / m * 1.6, 0, up > 0 ? 0.25 : 0.9], l: [s, j / n, 0, 0] }), s * up < 0); }
  /* the flukes: their front edge swept back in a long curve, their back edge in two, with a notch between them */
  const fw = fine ? 16 : 5, fc = fine ? 6 : 2, span = 4.25;
  for (const s of [1, -1]) for (const up of [1, -1]) { const P = []; for (let j = 0; j <= fw; j++) { const u = j / fw, front = 24.0 + 0.35 * u + 2.05 * Math.pow(u, 1.55), back = 25.62 + 0.62 * Math.sin(Math.min(u * 1.25, 1) * Math.PI * 0.5) * (1 - 0.1 * u) + 0.42 * u * u - 0.1 * Math.sin(u * 13) * u * (1 - u), b = Math.max(back, front + 0.05), r = []; for (let i = 0; i <= fc; i++) { const v = Math.pow(i / fc, 1.35), th = mix(0.24, 0.02, Math.pow(u, 0.55)) * 2.2 * Math.sqrt(v) * (1 - v); r.push([s * u * span, 0.02 + up * th, mix(front, b, v)]); } P.push(r); }
    C.sheet(P, (j, i, p) => ({ c: WHITE, b: [20 + j / fw * 4, s * (i / fc) * 2 + 6, 0, up > 0 ? 0.12 : 0.97], l: [0, 0, j / fw, 0] }), s * up < 0); }
  if (!fine) return C.geo();
  /* knobs on the upper jaw and round the chin, a hair's root in each; and what has grown on it: on the chin, the brow, the front of a flipper and the tips of the flukes */
  let q = 7; const R = (a = 0, b = 1) => { q = (q * 16807) % 2147483647; return a + (b - a) * q / 2147483647; }, on = (l, a, s, r, h, c, k) => { const p = skin(l, a, s), e = 0.02, x = skin(l + e, a, s), y = skin(l, a + e, s), A_ = new V3(x[0] - p[0], x[1] - p[1], e), B_ = new V3(y[0] - p[0], y[1] - p[1], 0), N = A_.cross(B_).normalize(); if (N.x * p[0] + N.y * (p[1] - along(MOUTH, l, 1) * 0.9) < 0) N.negate(); C.dome(p, N.toArray(), r, h, k || 7, c, [l, 3, 0, a * 0.5], [0, 0, 0, 0]); };
  for (let i = 0; i < 7; i++) on(0.55 + i * 0.58, 0.001, 1, 0.1 + 0.02 * (i % 2), 0.075, WHITE);
  for (const s of [1, -1]) { for (let i = 0; i < 9; i++) on(0.5 + i * 0.5 + R(-0.05, 0.05), 0.72 + R(-0.05, 0.03), s, 0.085 + R(0, 0.035), 0.07, WHITE); for (let i = 0; i < 6; i++) on(0.9 + i * 0.62 + R(-0.1, 0.1), 0.4 + R(-0.05, 0.05), s, 0.07 + R(0, 0.03), 0.055, WHITE); for (let i = 0; i < 11; i++) on(0.35 + i * 0.43 + R(-0.06, 0.06), 1.14 + R(-0.03, 0.05), s, 0.075 + R(0, 0.04), 0.06, WHITE);
    const shell = [3.4, 3.1, 2.6]; for (let i = 0; i < 26; i++) { const a = R(0, TAU), r = R(0, 0.4) ; on(0.75 + Math.cos(a) * r, 1.66 + Math.sin(a) * r * 0.5, s, R(0.03, 0.07), R(0.03, 0.06), shell, 5); } for (let i = 0; i < 9; i++) on(4.3 + R(-0.4, 0.4), 0.55 + R(-0.1, 0.1), s, R(0.025, 0.055), R(0.02, 0.05), shell, 5);
    for (let i = 0; i < 9; i++) { const u = (i + 1.5) / 9.5, x = S[0] - 0.55 + u * SP, l = S[2] - 0.75 + 0.5 * u * u * SP * 0.55 - 0.35 * Math.sin(u * Math.PI) - knob(u) + 0.03; for (let k = 0; k < (i > 5 ? 4 : 1); k++) C.dome([s * (x + R(-0.12, 0.12)), S[1] - 0.25 * u * u + R(-0.05, 0.05), l + R(0, 0.06)], [0, R(-0.5, 0.5), -1], R(0.03, 0.065), R(0.03, 0.055), 5, shell, [u * SP + 3, 0, 0, 0.3], [s, u, 0, 0]); }
    for (let i = 0; i < 6; i++) { const u = R(0.86, 0.99); C.dome([s * u * span, 0.02, 24.0 + 0.35 * u + 2.05 * Math.pow(u, 1.55)], [0, R(-0.5, 0.5), -1], R(0.025, 0.05), 0.04, 5, shell, [20, 6, 0, 0.3], [0, 0, u, 0]); }
    /* the eye: a ball set in the skin. Where it looks, and how far its lid is down, are the shader's (`aLimb.w`) */
    { const e = AT.eye, r = 0.19, P = []; for (let j = 0; j <= 7; j++) { const a = j / 7 * 1.45, row = []; for (let i = 0; i <= 12; i++) { const b = i / 12 * TAU; row.push([s * (e[0] + Math.cos(a) * r - 0.125), e[1] + Math.sin(a) * Math.sin(b) * r, e[2] + Math.sin(a) * Math.cos(b) * r]); } P.push(row); } C.sheet(P, (j, i, p) => ({ c: WHITE, b: [(p[2] - e[2]) / r, (p[1] - e[1]) / r, 0, 0.4], l: [0, 0, 0, s], n: [(p[0] - s * (e[0] - 0.125)) / r, (p[1] - e[1]) / r, (p[2] - e[2]) / r] }), s > 0); }
  }
  return C.geo();
}

/* ---- how it is bent, and its skin ---- */
const f = (x) => x.toFixed(4), v3 = (a) => `vec3(${a.map(f).join(', ')})`;
const VPARS = /* glsl */`
attribute vec4 aBody; attribute vec4 aLimb; attribute float aRow; uniform highp sampler2D uSpine; varying vec4 vBody; varying vec4 vLimb; varying vec4 vKind; varying vec4 vLook; varying float vTop; varying vec2 vRest;
vec4 rowAt(float i){ return texelFetch(uSpine, ivec2(int(i), int(aRow + 0.5)), 0); }
vec3 spun(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 flip(vec3 p, vec2 a, float s, float along){ float r = a.x * (0.55 + 0.75 * along), c = cos(r), n = sin(r) * s; p = vec3(p.x * c - p.y * n, p.x * n + p.y * c, p.z); r = -a.y * s * (0.3 + 0.9 * smoothstep(0.0, 0.45, along)); c = cos(r); n = sin(r); return vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n); }
vec3 wrest; vec3 wturn;
`;
const VNORMAL = /* glsl */`
{ vec4 kind = rowAt(30.0), fins = rowAt(31.0), look = rowAt(32.0); vec3 r = position, n = objectNormal;
  if (aLimb.x != 0.0) { vec3 o = ${v3(AT.shoulder)}; o.x = (o.x - 0.35) * aLimb.x; vec2 a = aLimb.x > 0.0 ? fins.xy : fins.zw; r = o + flip(r - o, a, aLimb.x, aLimb.y); n = flip(n, a, aLimb.x, aLimb.y); }
  r.y += look.x * aLimb.z * aLimb.z; n.z -= 0.0 ; n.x -= sign(r.x) * look.x * aLimb.z * 0.45 * n.y;
  float at = clamp(r.z / ${f(STEP)}, 0.0, ${f(NODES - 1.001)}), i = floor(at), t = at - i; t = t * t * (3.0 - 2.0 * t);
  if (aLimb.x != 0.0) { at = clamp(${f(AT.shoulder[2] / STEP)}, 0.0, 99.0); i = floor(at); t = at - i; t = t * t * (3.0 - 2.0 * t); }
  vec4 p0 = rowAt(i * 2.0), q0 = rowAt(i * 2.0 + 1.0), p1 = rowAt(i * 2.0 + 2.0), q1 = rowAt(i * 2.0 + 3.0);
  vec3 a0 = p0.xyz + spun(q0, vec3(r.xy, r.z - i * ${f(STEP)})) * kind.x, a1 = p1.xyz + spun(q1, vec3(r.xy, r.z - (i + 1.0) * ${f(STEP)})) * kind.x;
  wrest = mix(a0, a1, t); wturn = normalize(mix(spun(q0, n), spun(q1, n), t)); objectNormal = wturn;
  vBody = aBody; vLimb = aLimb; vKind = kind; vLook = look; vTop = mix(p0.w, p1.w, t); vRest = position.xz; }
`;
const FPARS = /* glsl */`varying vec4 vBody; varying vec4 vLimb; varying vec4 vKind; varying vec4 vLook; varying float vTop; varying vec2 vRest; float wBump; float wWet;
uniform sampler2D noiseTex; vec4 nz(vec2 p){ return texture2D(noiseTex, p); }
`;
/* `p` is the skin laid flat, in metres: along it, and round it from the middle of the back */
const FCOLOR = /* glsl */`
{ vec2 p = vBody.xy; float seed = vKind.w, px = max(length(fwidth(p)), 1e-4), near = 1.0 - smoothstep(0.01, 0.06, px), mid = 1.0 - smoothstep(0.05, 0.35, px), fin = abs(vLimb.x), tail = step(0.0001, vLimb.z), eyeK = abs(vLimb.w);
  vec4 big = nz(p * vec2(0.021, 0.034) + seed), mot = nz(p * vec2(0.09, 0.13) + seed * 1.7), fine = nz(p * 0.61 + seed * 3.1), pore = nz(p * 2.7);
  float under = vBody.w, edge = (big.r - 0.5) * 0.55 + (mot.g - 0.5) * 0.3, pale = smoothstep(0.60, 0.74, under + edge * mix(0.55, 1.0, vKind.y) + (vKind.y - 0.5) * 0.2) * (1.0 - 0.85 * smoothstep(13.0, 19.0, p.x) * (1.0 - tail) * (1.0 - fin));
  pale = mix(pale, smoothstep(0.35, 0.62, under + (big.g - 0.5) * 0.9 + (mot.r - 0.5) * 0.5 + (vKind.y - 0.5) * 0.5), max(fin, tail));
  vec3 dark = mix(vec3(0.050, 0.064, 0.082), vec3(0.085, 0.088, 0.088), vKind.y), light = vec3(0.56, 0.585, 0.56);
  vec3 c = mix(dark, light, pale * 0.92); c *= 0.74 + 0.5 * mot.b * (1.0 - 0.3 * pale) + 0.24 * (fine.r - 0.5) * mid;
  c = mix(c, dark * 1.5, (1.0 - pale) * smoothstep(0.55, 0.75, big.b) * 0.5);                              /* a greyer cloud here and there on the back */
  c = mix(c, vec3(0.30, 0.27, 0.19), pale * smoothstep(0.5, 0.78, mot.a) * 0.35);                          /* and a yellow bloom on the white */
  wBump = (mot.r - 0.5) * 0.022 * mid + (fine.g - 0.5) * 0.02 * near + (pore.r - 0.5) * 0.004 * near;
  /* its marks: long white scrapes, in twos and threes, the round bites of small sharks, and flecks. The old have most */
  float scar = 0.0; if (eyeK < 0.5) { for (int i = 0; i < 2; i++) { float fi = float(i), a = 0.2 + fi * 2.1 + seed * 5.0; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 q = m * p; q.y += 0.9 * sin(q.x * 0.35 + seed * 9.0 + fi) ; float n = nz(q * vec2(0.006, 0.34) + seed * (2.3 + fi)).a, where = nz(p * vec2(0.055, 0.06) + seed * 4.1 + fi * 0.5).r; scar = max(scar, smoothstep(0.74, 0.8, n) * smoothstep(0.60, 0.68, where)); }
    vec2 g = p * 0.8 + seed * 19.0, id = floor(g); vec2 h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453); float d = length(g - id - 0.3 - 0.4 * h), bite = smoothstep(0.075, 0.055, d) * step(0.86, fract(h.x * 7.3 + h.y * 3.1)); scar = max(scar, bite * 0.8); wBump -= bite * 0.02;
    scar *= mid * vKind.z * smoothstep(0.25, 0.6, fine.b + 0.25 * mot.r) * smoothstep(0.5, 1.2, length(p - vec2(6.42, 0.0) - vec2(0.0, sign(p.y) * 2.75))); c = mix(c, vec3(0.36, 0.385, 0.39), scar * 0.6 * (1.0 - 0.6 * pale)); wBump += scar * 0.006; }
  /* the pleats of the throat: shut, each a dark line with the skin standing up either side of it */
  float pl = (1.0 - fin) * (1.0 - tail) * step(eyeK, 0.5) * smoothstep(0.16, 0.24, vBody.z) * smoothstep(0.35, 1.1, p.x) * (1.0 - smoothstep(12.2, 14.6, p.x + (big.a - 0.5) * 3.0 - 1.4 * vBody.z)); if (pl > 0.0) { float g = vBody.z * 13.0 + (mot.a - 0.5) * 0.25, w = fwidth(g), x = abs(fract(g) - 0.5) * 2.0, cut = smoothstep(0.62 - w, 1.0, x) * pl * (1.0 - smoothstep(0.35, 0.8, w)); c *= 1.0 - 0.72 * cut; wBump += pl * 0.055 * (1.0 - x * x) * (1.0 - smoothstep(0.2, 0.6, w)); c *= 1.0 - 0.3 * pl * smoothstep(0.3, 0.8, w); }
  if (fin + tail + eyeK < 0.5) {
    /* the two nostrils, on the top of the head */
    vec2 b = vec2(abs(vRest.x) - 0.11 - 0.16 * (vRest.y - ${f(AT.blow[2])}), (vRest.y - ${f(AT.blow[2])}) * 0.42); if (under < 0.25) { float s = smoothstep(0.055, 0.02, length(b * vec2(1.0, 0.42))), r = smoothstep(0.2, 0.06, length(b * vec2(1.0, 0.45))); c = mix(c, c * 0.25, s); wBump += (r - 1.8 * s) * 0.03; }
    /* and the skin in folds about the eye */
    vec2 e = vec2(p.x - ${f(AT.eye[2])}, vWorldY - 0.0); float d = length(vec2(e.x * 0.62, vEyeY)); if (abs(e.x) < 0.9) { float k = smoothstep(0.62, 0.14, d) * smoothstep(0.3, 0.4, under); float w = near * sin(d * 34.0 + 5.0 * (fine.r - 0.5) + e.x * 3.0) * (0.35 + 0.65 * smoothstep(0.35, 0.65, fine.b)); wBump += k * 0.012 * w; c *= 1.0 - 0.16 * k * smoothstep(0.1, 0.9, -w); c *= 1.0 - 0.45 * smoothstep(0.26, 0.15, d); }
  }
  if (eyeK > 0.5) { /* brown, with a wide dark pupil, and a lid that comes down */
    vec2 e = vec2(vBody.x, vBody.y), o = e - vLook.yz * 0.38; float d = length(o * vec2(1.0, 1.15)), lid = mix(0.30, -0.6, vLook.w) + 0.22 * (1.0 - e.x * e.x), low = -0.40 - 0.12 * (1.0 - e.x * e.x);
    vec3 i = mix(vec3(0.10, 0.045, 0.018), vec3(0.028, 0.012, 0.006), smoothstep(0.3, 0.52, d)); i = mix(vec3(0.002), i, smoothstep(0.2, 0.25, length(o * vec2(0.72, 1.3)))); i = mix(i, vec3(0.045, 0.036, 0.032), smoothstep(0.52, 0.62, d)); float shut = max(smoothstep(lid - 0.03, lid + 0.03, e.y), smoothstep(low + 0.03, low - 0.03, e.y)); c = mix(i, dark * 1.25, shut); wWet = 1.0 - shut; wBump = shut * 0.012 * smoothstep(0.0, 0.1, max(e.y - lid, low - e.y)); } else wWet = 0.0;
  diffuseColor.rgb = c * vColor; }
`.replace('vWorldY - 0.0', '0.0').replace('vEyeY', `vEye - ${f(AT.eye[1])}`);
const FNORMAL = /* glsl */`
{ vec3 px_ = dFdx(-vViewPosition), py_ = dFdy(-vViewPosition), r1 = cross(py_, normal), r2 = cross(normal, px_); float det = dot(px_, r1) * faceDirection; vec3 g = sign(det) * (dFdx(wBump) * r1 + dFdy(wBump) * r2); normal = normalize(abs(det) * normal - g); }
`;
/* wet, it gives back the sky at its edges and the sun in points, as far down as it stands out of the water; and where the water's top meets it there is white */
const FLIGHT = /* glsl */`
{ vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); outgoingLight += diffuseColor.rgb * uSkyColor * 0.3 * (0.5 - 0.5 * wn.y); float up = vWPos.y - vTop, out_ = smoothstep(-0.05, 0.25, up); vec3 V = normalize(vViewPosition), S = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz), Y = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; float F = pow(max(1.0 - max(dot(normal, V), 0.0), 0.0), 4.0), rn = nz(vBody.xy * vec2(0.9, 0.35) + vec2(uTime * 0.02, uTime * 0.16)).r;
  vec3 H = normalize(V + S); float sp = max(dot(normal, H), 0.0); outgoingLight += out_ * (vColor.r * uSkyColor * (0.03 + 0.6 * F) * (0.5 + 0.5 * dot(reflect(-V, normal), Y)) * (0.75 + 0.5 * rn) + uSunColor * (pow(sp, 140.0) * 0.4 + pow(sp, 22.0) * 0.022) * (0.4 + 1.2 * rn) * step(0.0, dot(normal, S)));
  outgoingLight += wWet * (uSunColor * pow(sp, 160.0) * 0.8 + uSkyColor * pow(max(dot(normal, normalize(V + Y)), 0.0), 120.0) * 0.7);
  float fo = nz(vWPos.xz * 0.31 + uTime * 0.03).a + 0.4 * nz(vWPos.xz * 1.1 - uTime * 0.05).b; outgoingLight = mix(outgoingLight, (uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28) * vec3(0.82, 0.88, 0.9), uFroth * smoothstep(0.16, 0.0, abs(up - 0.02)) * smoothstep(0.5, 0.95, fo) * 0.6); }
`;
const VARY_EYE = 'varying float vEye;\n';
/* what is seen of them from over the water: more of it gone the longer the way through it */
const THROUGH = /* glsl */`
{ float deep = swellAt(vWPos.xz) - vWPos.y; vec3 D = normalize(vWPos - cameraPosition); float dn = -refract(D, vec3(0.0, 1.0, 0.0), 0.75).y, way = deep / max(dn, 0.2), F = pow(1.0 - clamp(-D.y, 0.0, 1.0), 5.0); if (deep < 0.02) discard;
  vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28; gl_FragColor.rgb = gl_FragColor.rgb * exp(-way * vec3(0.24, 0.045, 0.03)) + vec3(0.004, 0.040, 0.085) * lit * (1.0 - exp(-way * 0.1)); gl_FragColor.a = exp(-way * 0.085) * (1.0 - F) * smoothstep(0.02, 0.3, deep) * smoothstep(0.03, 0.16, -D.y) * 0.9; }
`;
const both = (o) => ({ ...o, vpars: VARY_EYE + o.vpars, fpars: VARY_EYE + o.fpars, vnormal: o.vnormal + 'vEye = position.y;\n' });

export class Whales {
  constructor() {
    this.data = new Float32Array(WIDE * MOST * 4); this.tex = new THREE.DataTexture(this.data, WIDE, MOST, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    const uni = { uSpine: { value: this.tex }, uFroth: (this.froth = { value: 1 }) }, o = both({ uniforms: uni, vpars: VPARS, vnormal: VNORMAL, vmain: 'transformed = wrest;', fpars: 'uniform float uFroth;\n' + FPARS, fcolor: FCOLOR, fnormal: FNORMAL, flight: FLIGHT });
    const side = { vertexColors: true, side: THREE.DoubleSide, forceSinglePass: true };
    this.mat = lambert(side, { ...o, key: 'whale' });
    const g = lambert({ ...side, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, { ...o, key: 'whale:under', uniforms: { ...uni, ...SWELL_U }, fpars: o.fpars + SWELL, ffinal: '/* */' }); { const was = g.onBeforeCompile; g.onBeforeCompile = (sh, r) => { was(sh, r); const end = sh.fragmentShader.lastIndexOf('}'); sh.fragmentShader = sh.fragmentShader.slice(0, end) + THROUGH + '}'; }; }
    this.glass = g; const fine = body(true), far = body(false); this.tris = [fine.index.count / 3, far.index.count / 3]; this.group = new THREE.Group(); this.group.name = 'sea:whales';
    const make = (geo, mat, name) => { const q = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) q.setAttribute(k, geo.attributes[k]); q.setIndex(geo.index); const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute('aRow', a); q.instanceCount = 0; const m = new THREE.Mesh(q, mat); m.name = name; m.frustumCulled = false; m.receiveShadow = true; this.group.add(m); return m; };
    this.near = make(fine, this.mat, 'sea:whales:near'); this.far = make(far, this.mat, 'sea:whales:far'); this.under = make(fine, g, 'sea:whales:under'); this.under.renderOrder = 5.5; this.under.receiveShadow = false;
  }
  /* who is drawn and how: three lists of rows */
  show(near, far, under) { for (const [m, l] of [[this.near, near], [this.far, far], [this.under, under]]) { const a = m.geometry.attributes.aRow; for (let i = 0; i < l.length; i++) a.array[i] = l[i]; a.needsUpdate = true; m.geometry.instanceCount = l.length; m.visible = l.length > 0; } this.tex.needsUpdate = true; }
  /* one whale's row: `P` its nodes (x, y, z each) and `W` the water's height at each, `Q` their turns (four numbers each); `o` what it is and how its fins lie */
  row(r, P, W, Q, o) {
    const D = this.data; let k = r * WIDE * 4; const base = k; for (let i = 0; i < NODES; i++) { D[k++] = P[i * 3]; D[k++] = P[i * 3 + 1]; D[k++] = P[i * 3 + 2]; D[k++] = W[i]; D[k++] = Q[i * 4]; D[k++] = Q[i * 4 + 1]; D[k++] = Q[i * 4 + 2]; D[k++] = Q[i * 4 + 3]; }
    k = base + 120; D[k++] = o.size; D[k++] = o.pale; D[k++] = o.scars; D[k++] = o.seed; D[k++] = o.fins[0]; D[k++] = o.fins[1]; D[k++] = o.fins[2]; D[k++] = o.fins[3]; D[k++] = o.fluke; D[k++] = o.look[0]; D[k++] = o.look[1]; D[k++] = o.lid;
  }
}

/* the turn at each node, from where its neighbours are and how far it is rolled there. `P` as above; `roll` one number a node; into `Q` */
const _b = new V3(), _u = new V3(), _r = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), _Z = new V3(0, 0, 1), _h = new V3();
export function turns(P, roll, Q, yaw) {
  for (let i = 0; i < NODES; i++) {
    const a = Math.max(i - 1, 0) * 3, b = Math.min(i + 1, NODES - 1) * 3; _b.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]).normalize();   /* toward the tail: its own +z */
    /* its right side is level, but for the roll; by the way it heads where it stands on its nose */
    _h.set(Math.cos(yaw), 0, -Math.sin(yaw)); _r.set(_b.z, 0, -_b.x); const l = _r.length(); if (_r.dot(_h) < 0) _r.negate(); _r.multiplyScalar(l > 0.25 ? 1 / l : 4).lerp(_h, l > 0.25 ? 0 : 1 - l * 4); _r.addScaledVector(_b, -_r.dot(_b)).normalize(); _u.crossVectors(_b, _r);
    _m.makeBasis(_r, _u, _b); _q.setFromRotationMatrix(_m); if (roll[i]) _q.multiply(_t.setFromAxisAngle(_Z, roll[i]));
    const k = i * 4; if (i && _q.x * Q[k - 4] + _q.y * Q[k - 3] + _q.z * Q[k - 2] + _q.w * Q[k - 1] < 0) { _q.x *= -1; _q.y *= -1; _q.z *= -1; _q.w *= -1; } Q[k] = _q.x; Q[k + 1] = _q.y; Q[k + 2] = _q.z; Q[k + 3] = _q.w;
  }
}
export { U };
