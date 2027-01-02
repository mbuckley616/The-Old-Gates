/* global THREE */
// What Mildred wears, wherever she is (Session 4061; Michael, 29 Dec 2026: "she needs more distinct regalia if she's going to be a named recurring character"). One great thing: a
// long coat cut out of the striped sail of the first ship she took, and cut to her (Session 4104: it was a tent on her before). It is ochre gone dull with salt and white gone grey, its stripes run
// down it and close at her waist, one skirt is longer than the other, there is another ship's red in it, and its reef cords were left on. And one small thing: the bell off Wilf's cart, on the
// rope she has for a belt (he misses it, game/crew-raid-words.js). It is a shape of its own on her own bones, over the body `person` gives her, so that it can be hung up at
// supper (`peg`) without her being dressed again, and is cut to her (`girth`). It is heavy: its skirts are on a bone of their own, `tail`, that swings after her when she turns.
import { Builder, HUMAN_BONES } from './rig.js';
import { figureGeometry } from './figure.js';
import { G } from '../game/ctx.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex(), hash = (n) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
const TAU = Math.PI * 2, N = 48, Y0 = 0.36, DY = 0.02, ROWS = 66;
/* ---- how wide she is: [the trunk and its skirt, the trunk with the arms' tops], by height and angle; 0 is before her, and it goes round by her right hand */
export function girth(g) {
  const P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, n = P.length / 3, names = HUMAN_BONES.map((d) => d[0]);
  const T = new Float32Array(ROWS * N), A = new Float32Array(ROWS * N), arm = [1, -1].map(() => new Float32Array(ROWS * 4).map((_, i) => (i % 4 < 2 ? 9 : -9)));
  const put = (M, y, a, r) => { const j = Math.round((y - Y0) / DY), i = ((Math.round(a / TAU * N) % N) + N) % N; for (let q = -1; q <= 1; q++) for (let p = -2; p <= 2; p++) if (j + q >= 0 && j + q < ROWS) { const k = (j + q) * N + (i + p + N) % N; M[k] = Math.max(M[k], r * Math.cos(p / N * TAU)); } };
  for (let k = 0; k < n; k++) {
    const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; let best = 0; for (let q = 1; q < 4; q++) if (W[k * 4 + q] > W[k * 4 + best]) best = q; const nm = names[I[k * 4 + best]] || ''; if (!nm || y > 1.52 || y < Y0) continue;
    const a = Math.atan2(x, -z), r = Math.hypot(x, z);
    if (/^(arm|fore|hand)/.test(nm)) { if (y > 1.24) put(A, y, a, r); const E = arm[x > 0 ? 0 : 1], j = Math.round((y - Y0) / DY); for (let q = -1; q <= 1; q++) if (j + q >= 0 && j + q < ROWS) { const o = (j + q) * 4; E[o] = Math.min(E[o], x); E[o + 1] = Math.min(E[o + 1], z); E[o + 2] = Math.max(E[o + 2], x); E[o + 3] = Math.max(E[o + 3], z); } }
    else if (!/^head/.test(nm)) { put(T, y, a, r); put(A, y, a, r); }
  }
  const ask = (M) => (a, y) => { const v = Math.min(ROWS - 2, Math.max(0, (y - Y0) / DY)), u = ((a / TAU * N) % N + N) % N, j = Math.floor(v), i = Math.floor(u), f = v - j, e = u - i, q = (J, K) => M[J * N + K % N]; return lerp(lerp(q(j, i), q(j, i + 1), e), lerp(q(j + 1, i), q(j + 1, i + 1), e), f); };
  return { trunk: ask(T), all: ask(A), arm: (s, y) => { const o = Math.round((y - Y0) / DY) * 4, E = arm[s > 0 ? 0 : 1]; return [(E[o] + E[o + 2]) / 2, (E[o + 1] + E[o + 3]) / 2, (E[o + 2] - E[o]) / 2, (E[o + 3] - E[o + 1]) / 2]; } };
}
export const at = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];
/* whose each corner is: the trunk's bones by height, the legs' under the belt, the arms' down the sleeve */
export const wT = (x, y, z = 1) => { if (y > 1.4) return ['chest', 1]; if (y > 1.2) { const k = sm(1.2, 1.36, y); return ['spine', 1 - k, 'chest', k]; } if (y > 1.02) { const k = sm(1.02, 1.14, y); return ['hips', 1 - k, 'spine', k]; } const e = 0.86 * sm(1.0, 0.62, y), r = sm(-0.1, 0.1, x), t = 0.55 * e * sm(-0.1, 0.06, z) /* before her it goes with the leg, and behind it swings */; return ['hips', 1 - e, 'thighR', (e - t) * r, 'thighL', (e - t) * (1 - r), 'tail', t]; };
export const wA = (S, y) => { if (y > 1.3) { const k = sm(1.5, 1.38, y); return ['chest', 1 - k, 'arm' + S, k]; } if (y > 1.0) { const k = sm(1.21, 1.09, y); return ['arm' + S, 1 - k, 'fore' + S, k]; } return ['fore' + S, 1]; };
/* a sheet of cloth from rows of places; `c(i, j)` its colour. It has an inside: every material here is drawn from both sides */
export function sheet(B, nu, nv, p, c, w) { const f = B.pos.length / 3; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = p(i / (nu - 1), j / (nv - 1)); B.vert(q[0], q[1], q[2], typeof c === 'function' ? c(i / (nu - 1), j / (nv - 1)) : c, w(q[0], q[1], q[2])); } for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = f + j * nu + i; B.ind.push(a, a + nu, a + 1, a + 1, a + nu, a + nu + 1); } }
const ball = (B, p, r, c, w, o) => B.ellipsoid(p, Array.isArray(r) ? r : [r, r, r], c, w, o || { ws: 7, hs: 5 });


const OCHRE = 0x86601f, GREY = 0x6f6858, RED = 0x571a14, ROPE = 0x9a8258, BRASS = 0xb98a3a;
/* salt, wet and years: darker at the hem and over the shoulders, and streaked down the cloth */
const worn = (c, a, y, k = 1) => dark(c, k * (1 - 0.5 * sm(0.78, 0.42, y)) * (1 - 0.2 * sm(1.36, 1.5, y)) * (0.93 + 0.12 * hash(Math.round(a * 11) + Math.round(y * 5) * 0.37)));
/* ---- the body of it (Session 4104; Michael, 29 Dec 2026: "the sail coat is very unflattering on her … something more form-fitting"): her own surface, a centimetre out, cut
   along lines and not along its triangles. So it is taken in where she is, goes with every bone she has, and there is no hole at the arm */
export function skin(g) {
  const P = g.attributes.position.array, Nn = g.attributes.normal.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, X = g.index ? g.index.array : null, n = X ? X.length : P.length / 3, names = HUMAN_BONES.map((d) => d[0]), body = [], arms = [];
  const vert = (k) => { const w = {}; for (let q = 0; q < 4; q++) if (W[k * 4 + q] > 0.001) { const b = names[I[k * 4 + q]]; w[b] = (w[b] || 0) + W[k * 4 + q]; } return { p: [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], n: [Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]], w }; };
  for (let t = 0; t < n; t += 3) { const T = [0, 1, 2].map((q) => vert(X ? X[t + q] : t + q)), y = (T[0].p[1] + T[1].p[1] + T[2].p[1]) / 3; if (y < 0.98 || y > 1.57) continue; let a = 0, o = 0; for (const v of T) for (const b in v.w) { if (/^(arm|fore)/.test(b)) a += v.w[b] / 3; else if (!/^(chest|spine|hips|neck)$/.test(b)) o += v.w[b] / 3; } if (o > 0.4) continue; (a > 0.5 ? arms : body).push(T); }
  /* one direction to a place, or the cloth opens where two of her surfaces meet */
  const at3 = (p) => p.map((v) => Math.round(v * 2000)).join(), all = (L) => { const M = new Map(); for (const T of L) for (const v of T) { const k = at3(v.p), m = M.get(k) || [0, 0, 0]; v.n.forEach((q, i) => { m[i] += q; }); M.set(k, m); } for (const T of L) for (const v of T) { const m = M.get(at3(v.p)), l = Math.hypot(...m) || 1; v.n = m.map((q) => q / l); } };
  all(body); all(arms); return { body, arms };
}
export const mixv = (a, b, t) => { const w = {}; for (const k in a.w) w[k] = a.w[k] * (1 - t); for (const k in b.w) w[k] = (w[k] || 0) + b.w[k] * t; return { p: a.p.map((v, i) => lerp(v, b.p[i], t)), n: a.n.map((v, i) => lerp(v, b.n[i], t)), w }; };
/* the part of a piece on the near side of a line: where f is not less than nothing */
export const cut = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], u = f(a.p), v = f(b.p); if (u >= 0) out.push(a); if (u >= 0 !== v >= 0) out.push(mixv(a, b, u / (u - v))); } return out; };
export const four = (w) => Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4).flat();
export function lay(B, poly, off, c) { if (poly.length < 3) return; const f = B.pos.length / 3; for (const v of poly) { B.own.push([B.pos.length / 3, v.n]); const l = Math.hypot(...v.n) || 1, o = typeof off === 'function' ? off(v.p) : off; B.vert(v.p[0] + v.n[0] / l * o, v.p[1] + v.n[1] / l * o, v.p[2] + v.n[2] / l * o, c(v.p), four(v.w)); } for (let i = 1; i < poly.length - 1; i++) B.ind.push(f, f + i, f + i + 1); }

/* old, but by lengths of cloth and not by its triangles */
const faded = (c, y, k = 1) => dark(c, k * (1 - 0.16 * sm(1.36, 1.5, y)) * (1 - 0.1 * sm(1.16, 1.04, y)));
export const NECK = (z) => 1.52 + 0.24 * Math.max(-0.1, Math.min(0.1, z));   /* where it ends, round her neck */
const LINEN = 0x8c8674, TAR = 0x3a2c1c, CUFF = 1.07;
/* how far each front stands off the middle: a narrow opening from the collar to the belt; and under it the skirts are cut away, and lie back from the legs */
const gape = (y) => 0.022 + 0.05 * sm(1.18, 1.46, y), open = (y) => 0.16 + 1.0 * sm(1.03, 0.42, y), vent = (y) => 0.02 + 0.2 * sm(0.86, 0.42, y);
function sail(B, G, her) {
  const { body, arms } = skin(her);
  /* where a place is round her: nothing at the front, one at the side, two at the back, on either hand. The stripes run down it, and come together at her waist as she does */
  const across = ([x, , z]) => Math.atan2(Math.abs(x), -1.35 * z) / (Math.PI / 2);
  const BAND = 0.31, lines = (s, q) => 0.12 * s + q * BAND, ARMHOLE = 0.158;
  for (const T of body) { let P0 = cut(cut(T, (p) => p[1] - 1.02), (p) => NECK(p[2]) + 0.1 * sm(0.1, 0.14, Math.abs(p[0])) - p[1]); if (P0.length < 3) continue; const z = (T[0].p[2] + T[1].p[2] + T[2].p[2]) / 3;
    if (z < 0) { const s = T[0].p[0] + T[1].p[0] + T[2].p[0] > 0 ? 1 : -1; P0 = cut(P0, (p) => s * p[0] - gape(p[1])); if (P0.length < 3) continue; }
    for (const s of [1, -1]) { const H = cut(P0, (p) => s * p[0]); if (H.length < 3) continue; const top = (p) => s * p[0] - ARMHOLE - 0.09 * sm(1.4, 1.28, p[1]);
      const sl = cut(H, top); if (sl.length > 2) lay(B, sl, 0.0125, (p) => faded(s > 0 ? OCHRE : GREY, p[1], 0.86));
      const tr = cut(H, (p) => -top(p)); if (tr.length < 3) continue; for (let q = -1; q < 8; q++) { const f = (p) => across(p) + 0.12 * (p[1] - 1.2) * s; lay(B, cut(cut(tr, (p) => f(p) - lines(s, q)), (p) => lines(s, q + 1) - f(p)), 0.0125, (p) => faded((q + (s > 0 ? 1 : 0)) & 1 ? GREY : OCHRE, p[1])); }
    } }
  /* its sleeves, as close as the rest, to under the elbow, and there turned back once */
  for (const T of arms) { const s = T[0].p[0] > 0 ? 1 : -1; lay(B, cut(T, (p) => p[1] - CUFF), 0.0105, (p) => faded(s > 0 ? OCHRE : GREY, p[1], 0.86)); }
  for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L', K = s > 0 ? GREY : OCHRE, ring = (y, o, c) => { const q = G.arm(s, y); return { p: [q[0], y, q[1]], ru: q[2] + o, rv: q[3] + o, w: wA(S, y), c }; }; B.tube([ring(CUFF + 0.062, 0.006, dark(K, 0.5)), ring(CUFF + 0.058, 0.016, dark(K, 0.8)), ring(CUFF + 0.02, 0.019, dark(K, 0.92)), ring(CUFF - 0.004, 0.016, dark(K, 0.75)), ring(CUFF - 0.01, 0.006, dark(K, 0.42))], { seg: 14, cap: false }); }
  /* where her front is, straight before a place: what is laid down the opening lies on it */
  const F = body.filter((T) => T.every((v) => Math.abs(v.p[0]) < 0.16 && v.p[2] < 0.02)), front = (x, y) => { let z = 0; for (const [a, b, c] of F) { const d = (b.p[1] - c.p[1]) * (a.p[0] - c.p[0]) + (c.p[0] - b.p[0]) * (a.p[1] - c.p[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b.p[1] - c.p[1]) * (x - c.p[0]) + (c.p[0] - b.p[0]) * (y - c.p[1])) / d, v = ((c.p[1] - a.p[1]) * (x - c.p[0]) + (a.p[0] - c.p[0]) * (y - c.p[1])) / d; if (u < -0.01 || v < -0.01 || u + v > 1.01) continue; z = Math.min(z, a.p[2] * u + b.p[2] * v + c.p[2] * (1 - u - v)); } return z; };
  const wF = (x, y) => (y > 1.36 ? ['chest', 1] : wT(x, y));
  /* turned back down each front, broad at the breast and nothing at the belt: the wrong side of the cloth */
  for (const s of [1, -1]) sheet(B, 4, 15, (u, v) => { const y = lerp(1.462, 1.04, v), x = s * (gape(y) - 0.003 + u * (0.012 + 0.045 * sm(1.1, 1.36, y) * sm(1.475, 1.42, y))); return [x, y, front(x, y) - 0.0135 - 0.007 * u - 0.007 * Math.sin(u * Math.PI)]; }, (u, v) => worn(LINEN, u, 1.2, v > 0.97 || u > 0.9 ? 0.62 : 0.95), wF);
  /* two toggles of bone over the red */
  for (const y of [1.2, 1.105]) { const x = gape(y) + 0.014; B.tube([-1, -0.4, 0.4, 1].map((k) => ({ p: [k * x, y - 0.006 * (1 - k * k), front(k * x, y) - 0.022], ru: 0.0045, rv: 0.0045, w: wF(0, y), c: ROPE })), { seg: 5 }); const z = front(x, y) - 0.028; B.tube([[0.024, 0.005], [0, 0.0085], [-0.024, 0.005]].map(([d, r]) => ({ p: [x, y + d, z], ru: r, rv: r, w: wF(0, y), c: 0xcfc4a6 })), { seg: 6 }); }
  /* the collar: it stands close, and on the left is folded down */
  const col = (s) => sheet(B, 13, 6, (u, v) => { const a = s > 0 ? lerp(0.62, Math.PI, u) : lerp(TAU - 0.62, Math.PI, u), rb = 0.092 + 0.012 * Math.abs(Math.sin(a)), y0 = NECK(-Math.cos(a) * rb) - 0.012, h = lerp(0.03, 0.066, sm(0, 0.7, u)), f = s < 0 ? 1 - sm(0.6, 0.95, u) : 0, up = Math.min(v, lerp(1, 0.5, f)), over = Math.max(0, v - 0.5) / 0.5 * f; return at(a, rb + 0.004 + 0.012 * up + 0.035 * over, y0 + h * up - 0.05 * over); }, (u, v) => dark(s > 0 ? OCHRE : GREY, v > 0.9 ? 0.6 : 0.84), () => ['chest', 0.6, 'neck', 0.4]); col(1); col(-1);
  /* ---- the skirts: close over the hip and nearly straight from there; two, cut away before and split behind, the left the longer */
  const R = (a, y) => { const k = sm(0.92, 0.42, y), Y = Math.max(y, 0.86), b = Math.max(G.trunk(a, Y), G.trunk(a + 0.13, Y), G.trunk(a - 0.13, Y)) + 0.014 + 0.012 * sm(2.2, 1.2, Math.min(Math.abs(a), Math.abs(TAU - a))) * sm(1.02, 0.86, y); return b * (1 + 0.13 * k) + 0.013 * k * Math.sin(a * 5 + 0.8); };
  /* over her shirt the skirt goes as the shirt does (`wTunic`, figure-wear.js), or a bent leg brings the one through the other; below it hangs a little more, and behind it swings */
  const wS = (x, y, z) => { const h = Math.max(lerp(1, 0.08, sm(1.02, 0.8, y)), 0.3 * sm(0.72, 0.5, y)), r = sm(-0.03, 0.03, x), t = 0.6 * (1 - h) * sm(0, 0.1, z) * sm(0.95, 0.65, y), e = 1 - h - t; return ['hips', h, 'thighR', e * r, 'thighL', e * (1 - r), 'tail', t]; };
  const hem = (s, a) => (s > 0 ? 0.47 : 0.42) - 0.05 * sm(0.8, 3, a) + 0.008 * Math.sin(a * 9), Yw = 1.05;
  for (const s of [1, -1]) for (let q = 0; q < 10; q++) { const e = (k, y) => Math.min(Math.PI - vent(y), Math.max(open(y), 0.1 + 0.05 * s + k * 0.44 + 0.16 * (Yw - y) * s)); if (e(q + 1, 0.8) - e(q, 0.8) < 0.01 && e(q + 1, 0.45) - e(q, 0.45) < 0.01) continue;
    sheet(B, 5, 16, (u, v) => { const h = hem(s, lerp(e(q, 0.5), e(q + 1, 0.5), u)), y = lerp(Yw, h, v), a = s * lerp(e(q, y), e(q + 1, y), u); return at(a, R(a, y), y); }, (u, v) => { const y = lerp(Yw, 0.45, v); return worn((q + (s > 0 ? 1 : 0)) & 1 ? GREY : OCHRE, q + u, y, v > 0.95 ? 0.7 : 1); }, wS); }
  /* its edges bound in tarred thread */
  for (const s of [1, -1]) for (const E of [(y) => open(y), (y) => Math.PI - vent(y)]) sheet(B, 2, 12, (u, v) => { const y = lerp(1.0, hem(s, E(0.5)), v), a = s * E(y) + (u - 0.5) * 0.07; return at(a, R(a, y) + 0.004, y); }, (u, v) => dark(TAR, 1.3 + 0.3 * (Math.round(v * 11) & 1)), wS);
  /* another ship's red, put on with big stitches */
  const patch = (a0, a1, y0, y1, c) => { sheet(B, 4, 4, (u, v) => { const a = lerp(a0, a1, u) + 0.05 * v, y = lerp(y0, y1, v) + 0.02 * u; return at(a, R(a, y) + 0.006, y); }, (u, v) => dark(c, 0.85 + 0.25 * hash(u * 7 + v * 3)), wS); for (let i = 0; i < 6; i++) { const e = i / 5, a = lerp(a0, a1, e), y = i & 1 ? y0 + 0.02 * e : y1 + 0.02 * e; B.box(at(a, R(a, y) + 0.01, y), [0.004, 0.015, 0.003], 0xcabf9c, wS(...at(a, R(a, y), y)), a); } };
  patch(1.95, 2.5, 0.76, 0.6, RED);
  /* what is left of its reef cords, short, over the back of the hips */
  for (const [a, l] of [[1.75, 0.09], [2.35, 0.13], [2.85, 0.08], [-2.8, 0.12], [-2.2, 0.08], [-1.7, 0.12]]) { const y = 0.845, p = at(a, R(a, y) + 0.006, y), q = at(a + 0.02, R(a, y - l) + 0.01, y - l); ball(B, p, 0.008, TAR, wS(...p), { ws: 5, hs: 3 }); B.tube([{ p, ru: 0.005, rv: 0.005, w: wS(...p), c: ROPE }, { p: q, ru: 0.0045, rv: 0.0045, w: wS(...q), c: ROPE }], { seg: 5 }); }
  /* a rope for a belt, twice round, its knot and its ends; and on it the bell from Wilf's cart */
  const Rb = (a, y) => Math.max(G.trunk(a, y), G.trunk(a + 0.1, y), G.trunk(a - 0.1, y)) + 0.014;
  for (const y of [1.05, 1.027]) sheet(B, 61, 5, (u, v) => { const a = u * TAU, q = v * Math.PI, yy = y + 0.0125 * Math.cos(q) + 0.004 * Math.sin(a * 2 + y * 40); return at(a, Rb(a, y) + 0.002 + 0.013 * Math.sin(q), yy); }, (u, v) => dark(ROPE, (Math.round(u * 60 + v * 2) % 3 ? 1 : 0.6)), wT);
  { const a = 0.3, r = Rb(a, 1.03), k = at(a, r + 0.02, 1.035); ball(B, k, [0.024, 0.022, 0.018], ROPE, wT(0, 1.03)); for (const [d, l] of [[-0.03, 0.2], [0.05, 0.14]]) B.tube([k, at(a + d, r + 0.018, 0.97), at(a + d * 1.4, Rb(a, 0.92) + 0.018, 1.0 - l)].map((p) => ({ p, ru: 0.008, rv: 0.008, w: wT(p[0], p[1]), c: ROPE })), { seg: 6 }); }
  bell(B, R);
}
export function bell(B, R) { const a = -0.85, y = 0.88, r = R(a, y) + 0.06, [x, , z] = at(a, r, y), w = wT(x, 0.9), c = BRASS; B.tube([{ p: at(a, R(a, 1.02) + 0.02, 1.02), ru: 0.007, rv: 0.007, w, c: ROPE }, { p: [x, y + 0.045, z], ru: 0.007, rv: 0.007, w, c: ROPE }], { seg: 5 }); B.tube([{ p: [x, y + 0.05, z], ru: 0.014, rv: 0.014, w, c }, { p: [x, y + 0.036, z], ru: 0.034, rv: 0.034, w, c }, { p: [x, y - 0.002, z], ru: 0.043, rv: 0.043, w, c: dark(c, 0.85) }, { p: [x, y - 0.036, z], ru: 0.062, rv: 0.062, w, c: dark(c, 1.15) }, { p: [x, y - 0.042, z], ru: 0.052, rv: 0.052, w, c: dark(c, 0.3) }], { seg: 12, cap: 'start' }); ball(B, [x, y - 0.05, z], 0.015, 0x2a2624, w); }

/* ---- the coat's bones: hers, and one for the skirts, that hangs from the hips */
export const TAIL = [0, 1.0, 0], DEFS = HUMAN_BONES.concat([['tail', 'hips', ...TAIL]]);
let CUT = null, FLAT = null;
export function coat(look) { if (!CUT) { const B = new Builder(DEFS); const her = figureGeometry(look, 'A'); B.own = []; sail(B, girth(her), her); her.dispose(); CUT = B.geometry(); { const N3 = CUT.attributes.normal; for (const [k, n] of B.own) N3.setXYZ(k, n[0], n[1], n[2]); } CUT.computeBoundingSphere(); } return CUT; }
const SWING = { k: 34, c: 5.2, turn: 0.16, go: 0.055, most: 0.5 };
/* her own body with the shirt left out where the coat covers it, shoulder and sleeve: a lifted arm folds the shirt up through any coat cut this close. The same corners, fewer triangles */
/* (`covered(x, y, z)`: whether what is there is, `x` on either side; a table for each thing worn) */
const WHOLE = new WeakMap();
export const hides = (covered) => { const UNDER = new WeakMap(); return (g) => {
  let u = UNDER.get(g); if (u) return u; const P = g.attributes.position.array, I = g.index.array, out = []; for (let t = 0; t < I.length; t += 3) { let hid = true; for (let q = 0; q < 3; q++) { const x = Math.abs(P[I[t + q] * 3]), y = P[I[t + q] * 3 + 1]; if (!covered(x, y, P[I[t + q] * 3 + 2])) hid = false; } if (!hid) out.push(I[t], I[t + 1], I[t + 2]); }
  u = new THREE.BufferGeometry(); for (const n in g.attributes) u.setAttribute(n, g.attributes[n]); u.setIndex(out); u.boundingSphere = g.boundingSphere; u.boundingBox = g.boundingBox; UNDER.set(g, u); WHOLE.set(u, g); return u;
}; };
const under = hides((x, y) => x >= 0.115 && y >= 1.1 && y <= 1.52);
/* put on her: `rig` is whatever body she is given */
export const wear = (rig, look) => hang(rig, [[coat(look), null, 'coat:mildred']], under);
/* the same for anything cut on these bones (the raider queen's mail and pelt: mildred-queen.js; Session 4141). `list`: [a shape, its material or her body's own, its name]; the first is what is handed back, and hides the rest with itself. `near`: its sleeves go in with her arms, which are
   two centimetres nearer her on the drawn body than on these bones (`inX`, people.js). The coat's never have, under its own fulness, and it is left as he has seen it */
export function hang(rig, list, under, near) {
  const H = rig.mesh.skeleton, tail = new THREE.Bone(), hr = rig.rest.hips; tail.name = 'tail'; tail.position.set(TAIL[0] - hr.x, TAIL[1] - hr.y, TAIL[2] - hr.z); rig.bones.hips.add(tail);
  const inv = (b) => { const i = H.bones.indexOf(b); return H.boneInverses[i].clone(); }, bones = HUMAN_BONES.map((d) => rig.bones[d[0]]), sk = new THREE.Skeleton(bones.concat([tail]), bones.map(inv).concat([new THREE.Matrix4().makeTranslation(-TAIL[0], -TAIL[1], -TAIL[2])]));
  const arms = near ? bones.map((b, i) => [sk.boneInverses[i], /R$/.test(b.name) ? -1 : 1, sk.boneInverses[i].elements[12], /^(arm|fore|hand)[RL]$/.test(b.name)]).filter((a) => a[3]) : []; let inX = 0;
  const worn = list.map(([geo, mat, name]) => { const q = new THREE.SkinnedMesh(geo, mat || rig.mesh.material); q.bind(sk, rig.mesh.bindMatrix); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.name = name; return q; }), m = worn[0];
  /* it swings after her: worked out as the body is laid, once for each moment of the game's own clock */
  const s = { t: null, yaw: 0, x: 0, z: 0, wy: 0, wx: 0, wz: 0, ay: 0, ax: 0, az: 0, vx: 0, vz: 0 }, up = m.updateMatrixWorld.bind(m);
  m.updateMatrixWorld = (force) => {
    const n_ = near && rig.person ? rig.person.inX || 0 : 0; if (n_ !== inX) { inX = n_; for (const [M, k, x] of arms) M.elements[12] = x + k * inX; }
    /* and the loop her axe rides in hangs outside what is worn, not in it */
    if (near) for (const o of rig.bones.hips.children) if ((o.userData.carrier || o.userData.kind) && o.position.x < -0.1 && o.position.x > -0.2) { o.position.x -= 0.026; o.updateMatrixWorld(true); }
    up(force); for (const o of rig.root.children) { if (!o.isSkinnedMesh) continue; if (worn.includes(o)) { o.visible = m.visible; continue; }   /* (each of the bodies she is given by how far off you are: actors/people.js) */
      const b = o.geometry, whole = WHOLE.get(b); if (m.visible && !whole && b.index && !b.groups.length) o.geometry = under(b); else if (!m.visible && whole) o.geometry = whole; }
    if (!m.visible || G.t === s.t) return; const e = rig.root.matrixWorld.elements, yaw = Math.atan2(e[8], e[0] === undefined ? 1 : e[10]), dt = s.t === null ? 0 : G.t - s.t; s.t = G.t;
    if (dt <= 0 || dt > 0.2 || Math.hypot(e[12] - s.x, e[14] - s.z) > 1.5) { s.yaw = yaw; s.x = e[12]; s.z = e[14]; return; }
    let d = yaw - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const c = Math.cos(yaw), q = Math.sin(yaw), gx = (e[12] - s.x) / dt, gz = (e[14] - s.z) / dt, vx = gx * c - gz * q, vz = gx * q + gz * c; s.yaw = yaw; s.x = e[12]; s.z = e[14];
    const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, lim = (v, l) => Math.max(-l, Math.min(l, v)), Ty = lim(-d / dt * SWING.turn, 0.6), Tx = lim(vz * SWING.go, 0.4), Tz = lim(-vx * SWING.go, 0.3);
    for (let i = 0; i < n; i++) { s.wy += ((Ty - s.ay) * SWING.k - s.wy * SWING.c) * h; s.ay += s.wy * h; s.wx += ((Tx - s.ax) * SWING.k - s.wx * SWING.c) * h; s.ax += s.wx * h; s.wz += ((Tz - s.az) * SWING.k - s.wz * SWING.c) * h; s.az += s.wz * h; }
    tail.rotation.set(lim(s.ax, SWING.most), lim(s.ay, 0.8), lim(s.az, SWING.most)); tail.updateMatrixWorld(true);
  };
  rig.root.add(...worn); return m;
}
/* off her, on a peg: the same coat hung flat by its collar, its peg at the origin and the wall behind it at +z */
export function hung(look) {
  if (!FLAT) { FLAT = coat(look).clone(); const P = FLAT.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], k = sm(1.5, 1.2, y); P[i] = P[i] * lerp(0.8, 0.95 + 0.2 * sm(1.0, 0.5, y), k); P[i + 2] = P[i + 2] * 0.3 - 0.05; P[i + 1] = (y - 1.58) * 1.0 - 0.05 * Math.abs(P[i]) * 3 * sm(1.5, 1.4, y); } FLAT.deleteAttribute('skinIndex'); FLAT.deleteAttribute('skinWeight'); FLAT.computeVertexNormals(); }
  return FLAT;
}
