/* global THREE */
// What Mildred wears (Session 4061): one great thing and one small one, wherever she is. A shape of its own on her own bones, over the body `person` gives her, so that it
// can be taken off (she hangs it up at supper) without her being dressed again. It is cut to the body she has: `girth` asks her own shape how wide she is at a height.
import { Builder, HUMAN_BONES } from './rig.js';
import { figureGeometry } from './figure.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex(), hash = (n) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
const TAU = Math.PI * 2, N = 48, Y0 = 0.36, DY = 0.02, ROWS = 66;
/* ---- how wide she is: [the trunk and its skirt, the trunk with the arms' tops], by height and angle; 0 is before her, and it goes round by her right hand */
function girth(look) {
  const g = figureGeometry(look, 'A'), P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, n = P.length / 3, names = HUMAN_BONES.map((d) => d[0]);
  const T = new Float32Array(ROWS * N), A = new Float32Array(ROWS * N), arm = [1, -1].map(() => new Float32Array(ROWS * 4).map((_, i) => (i % 4 < 2 ? 9 : -9)));
  const put = (M, y, a, r) => { const j = Math.round((y - Y0) / DY), i = ((Math.round(a / TAU * N) % N) + N) % N; for (let q = -1; q <= 1; q++) for (let p = -2; p <= 2; p++) if (j + q >= 0 && j + q < ROWS) { const k = (j + q) * N + (i + p + N) % N; M[k] = Math.max(M[k], r * Math.cos(p / N * TAU)); } };
  for (let k = 0; k < n; k++) {
    const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; let best = 0; for (let q = 1; q < 4; q++) if (W[k * 4 + q] > W[k * 4 + best]) best = q; const nm = names[I[k * 4 + best]] || ''; if (!nm || y > 1.52 || y < Y0) continue;
    const a = Math.atan2(x, -z), r = Math.hypot(x, z);
    if (/^(arm|fore|hand)/.test(nm)) { if (y > 1.24) put(A, y, a, r); const E = arm[x > 0 ? 0 : 1], j = Math.round((y - Y0) / DY); for (let q = -1; q <= 1; q++) if (j + q >= 0 && j + q < ROWS) { const o = (j + q) * 4; E[o] = Math.min(E[o], x); E[o + 1] = Math.min(E[o + 1], z); E[o + 2] = Math.max(E[o + 2], x); E[o + 3] = Math.max(E[o + 3], z); } }
    else if (!/^head/.test(nm)) { put(T, y, a, r); put(A, y, a, r); }
  }
  g.dispose(); const ask = (M) => (a, y) => { const v = Math.min(ROWS - 2, Math.max(0, (y - Y0) / DY)), u = ((a / TAU * N) % N + N) % N, j = Math.floor(v), i = Math.floor(u), f = v - j, e = u - i, q = (J, K) => M[J * N + K % N]; return lerp(lerp(q(j, i), q(j, i + 1), e), lerp(q(j + 1, i), q(j + 1, i + 1), e), f); };
  return { trunk: ask(T), all: ask(A), arm: (s, y) => { const o = Math.round((y - Y0) / DY) * 4, E = arm[s > 0 ? 0 : 1]; return [(E[o] + E[o + 2]) / 2, (E[o + 1] + E[o + 3]) / 2, (E[o + 2] - E[o]) / 2, (E[o + 3] - E[o + 1]) / 2]; } };
}
const at = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];
/* whose each corner is: the trunk's bones by height, the legs' under the belt, the arms' down the sleeve */
const wT = (x, y) => { if (y > 1.4) return ['chest', 1]; if (y > 1.2) { const k = sm(1.2, 1.36, y); return ['spine', 1 - k, 'chest', k]; } if (y > 1.02) { const k = sm(1.02, 1.14, y); return ['hips', 1 - k, 'spine', k]; } const e = 0.86 * sm(1.0, 0.62, y), r = sm(-0.1, 0.1, x), s = 0.42 * sm(0.62, 0.4, y); return ['hips', 1 - e, 'thighR', e * r, 'thighL', e * (1 - r)].concat(s > 0 ? [] : []); };
const wA = (S, y) => { if (y > 1.3) { const k = sm(1.5, 1.38, y); return ['chest', 1 - k, 'arm' + S, k]; } if (y > 1.0) { const k = sm(1.21, 1.09, y); return ['arm' + S, 1 - k, 'fore' + S, k]; } return ['fore' + S, 1]; };
/* a sheet of cloth from rows of places; `c(i, j)` its colour. It has an inside: every material here is drawn from both sides */
function sheet(B, nu, nv, p, c, w) { const f = B.pos.length / 3; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = p(i / (nu - 1), j / (nv - 1)); B.vert(q[0], q[1], q[2], typeof c === 'function' ? c(i / (nu - 1), j / (nv - 1)) : c, w(q[0], q[1], q[2])); } for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = f + j * nu + i; B.ind.push(a, a + nu, a + 1, a + 1, a + nu, a + nu + 1); } }
const ball = (B, p, r, c, w, o) => B.ellipsoid(p, Array.isArray(r) ? r : [r, r, r], c, w, o || { ws: 7, hs: 5 });

/* the bell from Wilf's cart, on a strap at her left hip */
function bell(B, R, c = 0xc9963a) { const a = -0.75, y = 0.9, r = R(a, y) + 0.05, [x, , z] = at(a, r, y), w = ['hips', 0.7, 'thighL', 0.3]; B.box([x, y + 0.075, z], [0.011, 0.04, 0.008], 0x3a2416, w, a); B.tube([{ p: [x, y + 0.045, z], ru: 0.012, rv: 0.012, w, c }, { p: [x, y + 0.034, z], ru: 0.03, rv: 0.03, w, c }, { p: [x, y, z], ru: 0.038, rv: 0.038, w, c }, { p: [x, y - 0.03, z], ru: 0.054, rv: 0.054, w, c: dark(c, 1.15) }, { p: [x, y - 0.036, z], ru: 0.046, rv: 0.046, w, c: dark(c, 0.4) }], { seg: 12, cap: 'start' }); ball(B, [x, y - 0.043, z], 0.013, 0x2a2624, w); }

/* 1. a long coat cut out of the striped sail of the first ship she ever took */
function sail(B, G, look, o = {}) {
  const Y = o.a || 0xd9962a, C = o.b || 0xe6dcc2, hem = 0.45, gap = 0.2;
  const R = (a, y) => { const k = sm(1.02, hem, y), Y1 = Math.max(y, 0.8), b = Math.max(G.trunk(a, Y1), G.trunk(a, Y1 + 0.03), G.trunk(a, Y1 - 0.03), G.trunk(a + 0.13, Y1), G.trunk(a - 0.13, Y1)) + 0.026; return (y > 1.24 ? Math.min(b, lerp(0.2, 0.1, sm(1.3, 1.47, y))) : b) * (1 + 0.46 * k) + 0.02 * k * Math.sin(a * 5 + 0.8) * sm(0.95, 0.6, y); };
  /* its panels, sewn side by side: broad yellow, narrow white */
  const P = []; { const cut = [0.62, 0.34]; let a = gap, i = 0; const end = TAU - gap, sum = 5 * cut[0] + 4 * cut[1], k = (end - gap) / sum; while (i < 9) { const d = cut[i % 2] * k; P.push([a, a + d, i % 2 ? C : Y]); a += d; i++; } }
  for (const [a0, a1, c] of P) { const mid = Math.abs(a0 + a1 - TAU) < 0.02, split = (u, y) => (mid ? 0.05 * sm(0.82, hem, y) * (u < 0.5 ? -1 : 1) : 0);
    const part = (u0, u1) => sheet(B, 5, 14, (u, v) => { const y = lerp(1.47, hem, v), t = lerp(u0, u1, u), a = lerp(a0, a1, t) + (mid && ((u0 === 0 && u === 1) || (u1 === 1 && u === 0)) ? split(u0 === 0 ? 0 : 1, y) : 0); return at(a, R(a, y), y); }, (u, v) => dark(c, (0.86 + 0.14 * Math.sin(Math.PI * u)) * (v > 0.95 ? 0.72 : 1) * (0.95 + 0.1 * hash(Math.round(v * 13) * 3 + Math.round(a0 * 9)))), (x, y) => wT(x, y)); if (mid) { part(0, 0.5); part(0.5, 1); } else part(0, 1); }
  /* the breast, crossed over and buttoned to one side */
  for (const s of [1, -1]) sheet(B, 5, 8, (u, v) => { const y = lerp(1.45, 0.97, v), a = lerp(s * gap, -s * 0.12, u); return at(a, R(a, y) + (s > 0 ? 0.008 : 0.001), y); }, (u) => dark(s > 0 ? Y : C, u > 0.9 ? 0.7 : 1), (x, y) => wT(x, y));
  for (let i = 0; i < 4; i++) { const y = 1.36 - i * 0.105; ball(B, at(-0.06, R(-0.06, y) + 0.014, y), [0.013, 0.013, 0.008], 0x3a2a1c, wT(0, y)); }
  /* sleeves, with a deep cuff turned back */
  for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L', ring = (y, g, c) => { const q = G.arm(s, y); return { p: [q[0], y, q[1]], ru: q[2] + g, rv: q[3] + g, w: wA(S, y), c }; }, body = [1.45, 1.4, 1.34, 1.27, 1.2, 1.15, 1.1, 1.04, 0.98, 0.93].map((y) => ring(y, 0.02, dark(Y, y > 1.13 && y < 1.17 ? 0.86 : 1))); B.tube(body, { seg: 12, cap: false }); B.tube([ring(1.02, 0.024, dark(C, 0.7)), ring(1.018, 0.042, C), ring(0.96, 0.046, C), ring(0.9, 0.05, C), ring(0.898, 0.03, dark(C, 0.6))], { seg: 12, cap: false }); }
  /* a short cape over the shoulders, and the collar, stiff as a board, turned up to her ears */
  const hull = (a, y) => Math.max(G.all(a, y), G.all(a + 0.13, y), G.all(a - 0.13, y)), cy = (v) => 1.235 + 0.3 * Math.pow(Math.cos(v * 1.55), 0.55), capR = (a, v) => { const y = cy(v), h = Math.max(hull(a, 1.42), hull(a, 1.36), hull(a, 1.3), hull(a, 1.26)) + 0.03; return lerp(0.084, h, Math.pow(Math.sin(v * 1.57), 0.85)) + 0.03 * v * v; }, wC = (x, y, z) => { const k = 0.85 * sm(0.12, 0.23, Math.abs(x)) * sm(1.5, 1.38, y); return ['chest', 1 - k, x > 0 ? 'armR' : 'armL', k]; };
  for (let i = 0; i < 9; i++) { const a0 = lerp(0.12, TAU - 0.12, i / 9), a1 = lerp(0.12, TAU - 0.12, (i + 1) / 9); sheet(B, 5, 10, (u, v) => { const a = lerp(a0, a1, u); return at(a, capR(a, v), cy(v)); }, (u, v) => dark(i % 2 ? C : Y, v > 0.9 ? 0.74 : 0.92 + 0.08 * Math.sin(Math.PI * u)), wC); }
  const col = (out) => sheet(B, 21, 5, (u, v) => { const a = lerp(0.62, TAU - 0.62, u), back = 0.5 - 0.5 * Math.cos(a), h = lerp(0.1, 0.225, sm(0, 0.8, back)); return at(a, lerp(0.092, 0.172, Math.pow(v, 0.8)) + out, 1.488 + h * v); }, (u, v) => dark(out ? Y : C, v > 0.9 ? 0.7 : 1), () => ['chest', 0.75, 'neck', 0.25]); col(0.006); col(0);
  /* a patch, and the belt it is held in by */
  belt(B, G, R, 0x3a2416, 1.03); sheet(B, 2, 2, (u, v) => { const a = lerp(2.0, 2.3, u), y = lerp(0.76, 0.64, v); return at(a, R(a, y) + 0.006, y); }, 0x4a5a66, (x, y) => wT(x, y)); bell(B, R);
}
function belt(B, G, R, c, y) { const n = 25; sheet(B, n, 4, (u, v) => { const a = u * TAU, t = [y + 0.03, y + 0.03, y - 0.03, y - 0.03][Math.round(v * 3)], g = [0.002, 0.012, 0.012, 0.002][Math.round(v * 3)]; return at(a, R(a, t) + g, t); }, (u, v) => dark(c, v > 0.2 && v < 0.8 ? 1 : 0.6), (x, yy) => wT(x, yy)); const [x, , z] = at(0, R(0, y) + 0.018, y); B.box([x, y, z], [0.032, 0.028, 0.006], 0xb8bcc0, ['hips', 0.6, 'spine', 0.4]); }

/* 2. the hide of a white bear over her shoulders, its two forepaws crossed on her breast */
function bear(B, G, look) {
  const F = 0xe9e5da, hull = (a, y) => Math.max(G.all(a, y), G.all(a + 0.13, y), G.all(a - 0.13, y)), wC = (x, y) => { const k = 0.8 * sm(0.13, 0.24, Math.abs(x)) * sm(1.5, 1.36, y); return y < 1.2 ? wT(x, y) : ['chest', 1 - k, x > 0 ? 'armR' : 'armL', k]; };
  sheet(B, 33, 14, (u, v) => { const a = lerp(0.95, TAU - 0.95, u), back = sm(0.2, 0.75, 0.5 - 0.5 * Math.cos(a)), y0 = 1.53, y = y0 - v * lerp(0.26, 0.8, back), h = y > 1.2 ? hull(a, Math.min(1.47, y)) + 0.05 : lerp(G.trunk(a, y), hull(a, 1.24), sm(1.0, 1.22, y)) + 0.05; const tuft = 0.028 * hash(Math.round(u * 32) * 7 + Math.round(v * 13) * 3); return at(a, lerp(0.1, h, sm(0, 0.2, v)) + tuft, y - (v > 0.95 ? 0.06 * hash(Math.round(u * 32)) : 0)); }, (u, v) => dark(F, 0.82 + 0.2 * hash(Math.round(u * 32) * 5 + Math.round(v * 13) * 11)), wC);
  for (let i = 0; i < 230; i++) { const a = lerp(0.5, TAU - 0.5, (i * 0.618) % 1), q = hash(i), r = 0.13 + 0.12 * hash(i + 50), y = 1.555 - 0.5 * (r - 0.13) + 0.03 * q; ball(B, at(a, r, y), [0.02, 0.05 + 0.025 * q, 0.02], (x, yy) => dark(F, 0.8 + 0.25 * hash(i * 3 + yy * 90)), ['chest', 0.95, 'neck', 0.05], { ws: 5, hs: 3 }); }
  for (const s of [1, -1]) { const p = [[s * 0.16, 1.45], [s * 0.08, 1.34], [-s * 0.02, 1.25], [-s * 0.07, 1.17]].map(([x, y], i) => { const a = Math.atan2(x, 0.13), r = G.trunk(a, y) + 0.045 + (s > 0 ? 0.02 : 0); return { p: at(a, r, y), ru: 0.05 - 0.005 * i, rv: 0.034, w: wT(x, y), c: dark(F, 0.98 - i * 0.05) }; }); B.tube(p, { seg: 8 }); const e = p[3].p; for (let k = -2; k <= 2; k++) B.tube([{ p: [e[0] + k * 0.016, e[1] - 0.012, e[2] - 0.02], ru: 0.007, rv: 0.007, w: wT(0, 1.17), c: 0x2a2622 }, { p: [e[0] + k * 0.02, e[1] - 0.055, e[2] - 0.03], ru: 0.002, rv: 0.002, w: wT(0, 1.17), c: 0x2a2622 }], { seg: 5 }); }
  /* the harbour master's great key, on a cord */
  const w = wT(0, 1.05), z = -(G.trunk(0, 1.06) + 0.05); B.tube([{ p: [0, 1.12, z], ru: 0.008, rv: 0.008, w, c: 0x9a9ea2 }, { p: [0, 0.98, z], ru: 0.008, rv: 0.008, w, c: 0x9a9ea2 }], { seg: 6 }); B.box([0.022, 0.995, z], [0.018, 0.016, 0.004], 0x9a9ea2, w); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ball(B, [Math.sin(a) * 0.026, 1.145 + Math.cos(a) * 0.026, z], 0.009, 0x9a9ea2, w, { ws: 5, hs: 3 }); }
}

/* 3. a great black hat, pinned up on one side, and a long green scarf */
function hat(B, G, look, o = {}) {
  const K = 0x1e1c20, cy = 1.735, w = ['head', 1], c = 0x1f9a86;
  sheet(B, 33, 5, (u, v) => { const a = u * TAU, r = lerp(0.1, 0.33, v), up = Math.max(0, Math.sin(a)); return [Math.sin(a) * r * (1 - 0.42 * up * v), cy + 0.012 * Math.cos(a * 2) * v - 0.03 * v * (1 - up) + 0.2 * up * up * v * v, -Math.cos(a) * r + 0.01]; }, (u, v) => (v > 0.9 ? 0xb8862e : dark(K, 1 - 0.15 * v)), () => w);
  B.tube([{ p: [0, cy - 0.01, 0.012], ru: 0.108, rv: 0.125, w, c: 0xb8862e }, { p: [0, cy + 0.025, 0.012], ru: 0.107, rv: 0.124, w, c: 0xb8862e }, { p: [0, cy + 0.027, 0.012], ru: 0.106, rv: 0.122, w, c: K }, { p: [0, cy + 0.12, 0.016], ru: 0.098, rv: 0.112, w, c: K }, { p: [0, cy + 0.14, 0.018], ru: 0.07, rv: 0.08, w, c: K }], { seg: 16, cap: 'end' });
  /* Wilf's spoon, in the band */
  B.tube([{ p: [-0.112, cy - 0.01, -0.02], ru: 0.005, rv: 0.005, w, c: 0xc8ccd0 }, { p: [-0.13, cy + 0.15, 0.0], ru: 0.005, rv: 0.005, w, c: 0xc8ccd0 }], { seg: 5 }); ball(B, [-0.135, cy + 0.18, 0.004], [0.01, 0.034, 0.024], 0xc8ccd0, w);
  for (let k = 0; k < 2; k++) B.tube([{ p: [0, 1.475 + k * 0.035, -0.002], ru: 0.118 - k * 0.018, rv: 0.114 - k * 0.018, w: ['chest', 1], c: dark(c, 0.85) }, { p: [0, 1.51 + k * 0.035, -0.004], ru: 0.125 - k * 0.018, rv: 0.12 - k * 0.018, w: ['chest', 0.8, 'neck', 0.2], c }, { p: [0, 1.535 + k * 0.03, -0.004], ru: 0.1 - k * 0.012, rv: 0.098 - k * 0.012, w: ['chest', 0.5, 'neck', 0.5], c: dark(c, 0.8) }], { seg: 14, cap: false });
  for (const [a, l, s] of [[2.75, 1.0, 1], [3.4, 0.78, -1]]) sheet(B, 4, 9, (u, v) => { const y = 1.5 - v * l, q = a + (u - 0.5) * 0.62 * (0.8 + 0.4 * v), r = G.trunk(q, Math.max(0.8, Math.min(1.44, y))) + 0.045 + 0.09 * v * v; return at(q + 0.14 * s * Math.sin(v * 4), r, y); }, (u, v) => dark(c, (0.82 + 0.18 * Math.sin(Math.PI * u)) * (v > 0.9 ? 0.6 : 1)), (x, y) => (y > 1.2 ? ['chest', 1] : wT(x, y)));
}

export const IDEAS = { sail, bear, hat };
const KEPT = {};
export function cut(look, which = 'sail') { const k = which; if (!KEPT[k]) { const G = girth(look), B = new Builder(HUMAN_BONES); IDEAS[which](B, G, look); const g = B.geometry(); g.computeBoundingSphere(); KEPT[k] = g; } return KEPT[k]; }
/* put on her: on the bones she has, under whatever body is drawn */
export function wear(rig, look, which = 'sail') { const m = new THREE.SkinnedMesh(cut(look, which), rig.mesh.material); m.bind(rig.mesh.skeleton, rig.mesh.bindMatrix); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); m.name = 'mildred:' + which; rig.root.add(m); return m; }
