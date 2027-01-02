/* global THREE */
// How what Mildred wears is cut to her and hung on her (Sessions 4061, 4104, 4141, 4186). What it is, is in mildred-queen.js. It is a shape of its own on her own bones, over the body `person` gives her, so that part
// of it can be taken off at supper without her being dressed again, and it is cut to her (`girth`, `skin`). What hangs low is on a bone of its own, `tail`, that swings after her when she turns.
import { HUMAN_BONES } from './rig.js';
import { G } from '../game/ctx.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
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
/* ---- her own surface, to be worn a centimetre out and cut along lines and not along its triangles (Session 4104; Michael, 29 Dec 2026: "something more form-fitting"). So it is taken in where she is, goes with every
   bone she has, and there is no hole at the arm */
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
export const NECK = (z) => 1.52 + 0.24 * Math.max(-0.1, Math.min(0.1, z));   /* where it ends, round her neck */
const ROPE = 0x9a8258, BRASS = 0xb98a3a;
/* the bell off Wilf’s cart, on a rope at her belt (he misses it, game/crew-raid-words.js) */
export function bell(B, R, seg = 12) { const a = -0.85, y = 0.88, r = R(a, y) + 0.06, [x, , z] = at(a, r, y), w = wT(x, 0.9), c = BRASS; B.tube([{ p: at(a, R(a, 1.02) + 0.02, 1.02), ru: 0.007, rv: 0.007, w, c: ROPE }, { p: [x, y + 0.045, z], ru: 0.007, rv: 0.007, w, c: ROPE }], { seg: Math.min(5, seg) }); B.tube([{ p: [x, y + 0.05, z], ru: 0.014, rv: 0.014, w, c }, { p: [x, y + 0.036, z], ru: 0.034, rv: 0.034, w, c }, { p: [x, y - 0.002, z], ru: 0.043, rv: 0.043, w, c: dark(c, 0.85) }, { p: [x, y - 0.036, z], ru: 0.062, rv: 0.062, w, c: dark(c, 1.15) }, { p: [x, y - 0.042, z], ru: 0.052, rv: 0.052, w, c: dark(c, 0.3) }], { seg, cap: 'start' }); ball(B, [x, y - 0.05, z], 0.015, 0x2a2624, w); }

/* ---- the bones of it: hers, and one for what hangs low, from the hips */
export const TAIL = [0, 1.0, 0], DEFS = HUMAN_BONES.concat([['tail', 'hips', ...TAIL]]);
const SWING = { k: 34, c: 5.2, turn: 0.16, go: 0.055, most: 0.5 };
/* her own body with the shirt left out where it is covered, shoulder and sleeve: a lifted arm folds the shirt up through anything cut this close. The same corners, fewer triangles */
/* (`covered(x, y, z, arm)`: whether what is there is, `x` on either side, `arm` if it is of her arm and not of the trunk beside it; a table for each thing worn) */
const WHOLE = new WeakMap(), ARMS = new Set(HUMAN_BONES.map((d, i) => (/^(arm|fore|hand)/.test(d[0]) ? i : -1)));
export const hides = (covered) => { const UNDER = new WeakMap(); return (g) => {
  let u = UNDER.get(g); if (u) return u; const P = g.attributes.position.array, I = g.index.array, J = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, out = [], arm = (k) => { let a = 0; for (let q = k * 4; q < k * 4 + 4; q++) if (ARMS.has(J[q])) a += W[q]; return a > 0.5; }; for (let t = 0; t < I.length; t += 3) { let hid = true; for (let q = 0; q < 3; q++) { const x = Math.abs(P[I[t + q] * 3]), y = P[I[t + q] * 3 + 1]; if (!covered(x, y, P[I[t + q] * 3 + 2], arm(I[t + q]))) hid = false; } if (!hid) out.push(I[t], I[t + 1], I[t + 2]); }
  u = new THREE.BufferGeometry(); for (const n in g.attributes) u.setAttribute(n, g.attributes[n]); u.setIndex(out); u.boundingSphere = g.boundingSphere; u.boundingBox = g.boundingBox; UNDER.set(g, u); WHOLE.set(u, g); return u;
}; };
/* put on her: `rig` is whatever body she is given, `mat` what it is drawn in, `under` what is not drawn of her own beneath it. Its sleeves go in with her arms, which are two centimetres nearer her on the drawn body than on these
   bones (`inX`, people.js). `geo` is all of it as one shape, and `parts` where in it each of its makings is, the one for furthest off first: [where it begins, how much of it stays on her, how much is the `pelt`].
   Which is drawn goes by how far off the eye is that it is drawn for (`at`, in metres), and its shadow is always the first one's */
const SPHERE = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6), HOLD = 0.06;
export function hang(rig, { geo, parts }, mat, under, at) {
  const H = rig.mesh.skeleton, tail = new THREE.Bone(), hr = rig.rest.hips; tail.name = 'tail'; tail.position.set(TAIL[0] - hr.x, TAIL[1] - hr.y, TAIL[2] - hr.z); rig.bones.hips.add(tail);
  const inv = (b) => { const i = H.bones.indexOf(b); return H.boneInverses[i].clone(); }, bones = HUMAN_BONES.map((d) => rig.bones[d[0]]), sk = new THREE.Skeleton(bones.concat([tail]), bones.map(inv).concat([new THREE.Matrix4().makeTranslation(-TAIL[0], -TAIL[1], -TAIL[2])]));
  const arms = bones.map((b, i) => [sk.boneInverses[i], /R$/.test(b.name) ? -1 : 1, sk.boneInverses[i].elements[12], /^(arm|fore|hand)[RL]$/.test(b.name)]).filter((a) => a[3]); let inX = 0;
  const m = new THREE.SkinnedMesh(geo, mat); m.bind(sk, rig.mesh.bindMatrix); m.castShadow = m.receiveShadow = true; m.boundingSphere = SPHERE; m.pelt = true; m.level = -1;
  const draws = (i) => { const [a, n, p] = parts[i]; geo.setDrawRange(a, m.pelt ? n + p : n); }; m.onBeforeShadow = () => draws(0);
  m.onBeforeRender = (r, scene, eye) => {
    const a = m.matrixWorld.elements, c = eye.matrixWorld.elements, d = Math.hypot(a[12] - c[12], a[13] + 1.2 - c[13], a[14] - c[14]) * (eye.fov || 58) / 58; let i = 0;
    while (i < at.length && d < at[i] * (i < m.level ? 1 + HOLD : 1)) i++; draws(m.level = i);   /* (one it has come to it keeps a little further off, or a breath would change it) */
  };
  rig.mesh.material.addEventListener('dispose', () => { sk.dispose(); mat.dispose(); });   /* (whoever lets the body go lets this go: `dispose`, actor.js) */
  /* it swings after her: worked out as the body is laid, once for each moment of the game's own clock */
  const s = { t: null, yaw: 0, x: 0, z: 0, wy: 0, wx: 0, wz: 0, ay: 0, ax: 0, az: 0, vx: 0, vz: 0 }, up = m.updateMatrixWorld.bind(m);
  m.updateMatrixWorld = (force) => {
    const n_ = rig.person ? rig.person.inX || 0 : 0; if (n_ !== inX) { inX = n_; for (const [M, k, x] of arms) M.elements[12] = x + k * inX; }
    /* and the loop her axe rides in hangs outside what is worn, not in it */
    for (const o of rig.bones.hips.children) if ((o.userData.carrier || o.userData.kind) && o.position.x < -0.1 && o.position.x > -0.2) { o.position.x -= 0.026; o.updateMatrixWorld(true); }
    up(force); for (const o of rig.root.children) { if (!o.isSkinnedMesh) continue; if (o === m) continue;   /* (each of the bodies she is given by how far off you are: actors/people.js) */
      const b = o.geometry, whole = WHOLE.get(b); if (m.visible && !whole && b.index && !b.groups.length) o.geometry = under(b); else if (!m.visible && whole) o.geometry = whole; }
    if (!m.visible || G.t === s.t) return; const e = rig.root.matrixWorld.elements, yaw = Math.atan2(e[8], e[0] === undefined ? 1 : e[10]), dt = s.t === null ? 0 : G.t - s.t; s.t = G.t;
    if (dt <= 0 || dt > 0.2 || Math.hypot(e[12] - s.x, e[14] - s.z) > 1.5) { s.yaw = yaw; s.x = e[12]; s.z = e[14]; return; }
    let d = yaw - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const c = Math.cos(yaw), q = Math.sin(yaw), gx = (e[12] - s.x) / dt, gz = (e[14] - s.z) / dt, vx = gx * c - gz * q, vz = gx * q + gz * c; s.yaw = yaw; s.x = e[12]; s.z = e[14];
    const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, lim = (v, l) => Math.max(-l, Math.min(l, v)), Ty = lim(-d / dt * SWING.turn, 0.6), Tx = lim(vz * SWING.go, 0.4), Tz = lim(-vx * SWING.go, 0.3);
    for (let i = 0; i < n; i++) { s.wy += ((Ty - s.ay) * SWING.k - s.wy * SWING.c) * h; s.ay += s.wy * h; s.wx += ((Tx - s.ax) * SWING.k - s.wx * SWING.c) * h; s.ax += s.wx * h; s.wz += ((Tz - s.az) * SWING.k - s.wz * SWING.c) * h; s.az += s.wz * h; }
    tail.rotation.set(lim(s.ax, SWING.most), lim(s.ay, 0.8), lim(s.az, SWING.most)); tail.updateMatrixWorld(true);
  };
  rig.root.add(m); return m;
}
