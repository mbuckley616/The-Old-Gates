/* global THREE */
// What Mildred wears, wherever she is (Session 4061; Michael, 29 Dec 2026: "she needs more distinct regalia if she's going to be a named recurring character"). One great thing: a
// long coat cut out of the striped sail of the first ship she took, by somebody who had never cut a coat. It is ochre gone dull with salt and white gone grey, its stripes run
// crooked from cloth to cloth, its hems are three lengths, there is another ship's red in it, and its reef cords were left on. And one small thing: the bell off Wilf's cart, on the
// rope she has for a belt (he misses it, game/crew-raid-words.js). It is a shape of its own on her own bones, over the body `person` gives her, so that it can be hung up at
// supper (`peg`) without her being dressed again, and is cut to her (`girth`). It is heavy: its skirts are on a bone of their own, `tail`, that swings after her when she turns.
import { Builder, HUMAN_BONES } from './rig.js';
import { figureGeometry } from './figure.js';
import { G } from '../game/ctx.js';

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
const wT = (x, y) => { if (y > 1.4) return ['chest', 1]; if (y > 1.2) { const k = sm(1.2, 1.36, y); return ['spine', 1 - k, 'chest', k]; } if (y > 1.02) { const k = sm(1.02, 1.14, y); return ['hips', 1 - k, 'spine', k]; } const e = 0.86 * sm(1.0, 0.62, y), r = sm(-0.1, 0.1, x), t = 0.55 * e; return ['hips', 1 - e, 'thighR', (e - t) * r, 'thighL', (e - t) * (1 - r), 'tail', t]; };
const wA = (S, y) => { if (y > 1.3) { const k = sm(1.5, 1.38, y); return ['chest', 1 - k, 'arm' + S, k]; } if (y > 1.0) { const k = sm(1.21, 1.09, y); return ['arm' + S, 1 - k, 'fore' + S, k]; } return ['fore' + S, 1]; };
/* a sheet of cloth from rows of places; `c(i, j)` its colour. It has an inside: every material here is drawn from both sides */
function sheet(B, nu, nv, p, c, w) { const f = B.pos.length / 3; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = p(i / (nu - 1), j / (nv - 1)); B.vert(q[0], q[1], q[2], typeof c === 'function' ? c(i / (nu - 1), j / (nv - 1)) : c, w(q[0], q[1], q[2])); } for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = f + j * nu + i; B.ind.push(a, a + nu, a + 1, a + 1, a + nu, a + nu + 1); } }
const ball = (B, p, r, c, w, o) => B.ellipsoid(p, Array.isArray(r) ? r : [r, r, r], c, w, o || { ws: 7, hs: 5 });


const OCHRE = 0x86601f, GREY = 0x6f6858, RED = 0x571a14, ROPE = 0x9a8258, BRASS = 0xb98a3a;
/* salt, wet and years: darker at the hem and over the shoulders, and streaked down the cloth */
const worn = (c, a, y, k = 1) => dark(c, k * (1 - 0.5 * sm(0.78, 0.42, y)) * (1 - 0.2 * sm(1.36, 1.5, y)) * (0.93 + 0.12 * hash(Math.round(a * 11) + Math.round(y * 5) * 0.37)));
const wY = (x, y) => { const k = 0.85 * sm(0.12, 0.23, Math.abs(x)) * sm(1.5, 1.38, y); return ['chest', 1 - k, x > 0 ? 'armR' : 'armL', k]; };

function sail(B, G) {
  const open = (y) => 0.3 + 0.1 * sm(1.25, 1.45, y) + 0.2 * sm(1.0, 0.5, y);   /* how far each front stands off the middle: she wears it open */
  const R = (a, y) => { const k = sm(1.02, 0.45, y), Y = Math.max(y, 0.8), b = Math.max(G.trunk(a, Y), G.trunk(a, Y + 0.03), G.trunk(a, Y - 0.03), G.trunk(a + 0.13, Y), G.trunk(a - 0.13, Y)) + 0.028; return (y > 1.24 ? Math.min(b, lerp(0.2, 0.13, sm(1.28, 1.4, y))) + 0.022 * Math.pow(Math.abs(Math.sin(a)), 6) : b) * (1 + 0.5 * k) + 0.024 * k * Math.sin(a * 4.4 + 0.8) * sm(0.98, 0.6, y); };
  /* three cloths, each cut at its own slant: [from, to, slant, where its stripes begin, its hem] */
  const S1 = 2.12, S2 = 4.05, W = 0.74;
  for (const [n, f, t, slant, off, hem] of [[0, null, S1, 0.52, 0.1, 0.45], [1, S1, S2, -0.34, 0.36, 0.4], [2, S2, null, 0.66, 0.22, 0.49]]) {
    const lo = (y) => (f === null ? open(y) : f + (n === 2 ? 0.05 * sm(0.8, 0.5, y) : 0)), hi = (y) => (t === null ? TAU - open(y) : t - (n === 0 ? 0.04 * sm(0.78, 0.5, y) : 0));
    for (let i = -3; i < 9; i++) { const e = (q, y) => Math.min(hi(y), Math.max(lo(y), (f === null ? 0 : f) + off + q * W + slant * (y - 0.95))); let any = false; for (let y = 0.45; y < 1.43; y += 0.08) if (e(i + 1, y) - e(i, y) > 0.01) any = true; if (!any) continue; const c = i & 1 ? GREY : OCHRE;
      sheet(B, 5, 17, (u, v) => { const y = lerp(1.42, hem + (n === 1 ? 0.02 * Math.sin(u * 3 + i) : 0), v), a = lerp(e(i, y), e(i + 1, y), u); return at(a, R(a, y), y); }, (u, v) => { const y = lerp(1.42, hem, v); return worn(c, e(i + u, y), y, v > 0.95 ? 0.7 : 1); }, wT); }
  }
  /* where two cloths meet: a lapped seam in tarred thread, that stops short of the hem */
  for (const [a, d] of [[S1, 0.02], [S2, -0.02]]) sheet(B, 2, 12, (u, v) => { const y = lerp(1.36, 0.8, v), q = a + (u - 0.5) * 0.05 + d; return at(q, R(q, y) + 0.005, y); }, (u, v) => dark(0x4a3a26, Math.round(v * 11) & 1 ? 1 : 0.7), wT);
  /* turned back down each front: the wrong side of the cloth */
  for (const s of [1, -1]) sheet(B, 3, 14, (u, v) => { const y = lerp(1.36, 0.47, v), a = s * (open(y) + 0.13 * u); return at(a, R(a, y) + 0.004 + 0.012 * (1 - Math.abs(u * 2 - 1)), y); }, (u, v) => worn(0x8c8674, u, lerp(1.36, 0.47, v), 0.9), wT);
  /* another ship's red, put on with big stitches */
  const patch = (a0, a1, y0, y1, c) => { sheet(B, 4, 4, (u, v) => { const a = lerp(a0, a1, u) + 0.05 * v, y = lerp(y0, y1, v) + 0.02 * u; return at(a, R(a, y) + 0.007, y); }, (u, v) => dark(c, 0.85 + 0.25 * hash(u * 7 + v * 3)), wT); for (let i = 0; i < 6; i++) { const e = i / 5, a = lerp(a0, a1, e), y = i & 1 ? y0 + 0.02 * e : y1 + 0.02 * e; B.box(at(a, R(a, y) + 0.011, y), [0.004, 0.018, 0.003], 0xcabf9c, wT(0.1, y), a); } };
  patch(2.36, 3.0, 0.84, 0.62, RED);
  /* its reef cords, in a row across the back and the sides of the skirt, no two the same length */
  for (let i = 0; i < 11; i++) { const a = 1.0 + i * 0.43, y = 0.735 + 0.05 * Math.sin(a * 1.3), l = 0.1 + 0.07 * hash(i + 3), r = R(a, y) + 0.01, r2 = R(a, y - l) + 0.014, p = at(a, r, y), q = at(a + 0.02, r2, y - l); ball(B, p, 0.011, 0x4a3a26, wT(p[0], y), { ws: 5, hs: 3 }); B.tube([{ p, ru: 0.0065, rv: 0.0065, w: wT(p[0], y), c: ROPE }, { p: q, ru: 0.006, rv: 0.006, w: wT(q[0], y - l), c: ROPE }], { seg: 5 }); ball(B, q, 0.0095, ROPE, wT(q[0], y - l), { ws: 5, hs: 3 }); }
  /* the doubled cloth over the shoulders */
  const hull = (a, y) => Math.max(G.all(a, y), G.all(a + 0.13, y), G.all(a - 0.13, y)), cy = (v) => 1.31 + 0.225 * Math.pow(Math.cos(v * 1.55), 0.55), cr = (a, v) => lerp(0.086, Math.max(hull(a, 1.42), hull(a, 1.36), hull(a, 1.32)) + 0.034, Math.pow(Math.sin(v * 1.57), 0.8)) + 0.014 * v * v;
  for (const s of [1, -1]) sheet(B, 17, 9, (u, v) => { const a = s > 0 ? lerp(open(cy(v)), 3.1, u) : lerp(TAU - open(cy(v)), 3.18, u); return at(a, cr(a, v), cy(v) - (s > 0 ? 0.02 : 0) * v); }, (u, v) => worn(s > 0 ? GREY : OCHRE, u * 3 + s, cy(v), v > 0.92 ? 0.62 : 0.88), wY);
  /* the collar, stiff, and on the left folded down on itself */
  const col = (s) => sheet(B, 13, 6, (u, v) => { const a = s > 0 ? lerp(0.62, Math.PI, u) : lerp(TAU - 0.62, Math.PI, u), h = lerp(0.085, 0.125, sm(0, 0.8, u)), f = s < 0 ? 1 - sm(0.55, 0.95, u) : 0, up = Math.min(v, lerp(1, 0.45, f)), over = Math.max(0, v - 0.45) / 0.55 * f; return at(a, lerp(0.094, 0.14, up) + 0.006 + 0.05 * over, 1.49 + h * up - 0.085 * over); }, (u, v) => dark(s > 0 ? OCHRE : GREY, v > 0.9 ? 0.6 : 0.82 + 0.1 * hash(u * 9)), () => ['chest', 0.8, 'neck', 0.2]); col(1); col(-1);
  /* sleeves, wide, and turned back over themselves above the elbow */
  for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L', ring = (y, g, c) => { const q = G.arm(s, y); return { p: [q[0], y, q[1]], ru: q[2] + g, rv: q[3] + g, w: wA(S, y), c }; }, C = s > 0 ? OCHRE : GREY, K = s > 0 ? GREY : OCHRE;
    B.tube([1.47, 1.42, 1.35, 1.28, 1.24, 1.2].map((y, i) => ring(y, 0.014 + 0.004 * i, worn(C, i, 1.2))), { seg: 12, cap: false }); B.tube([ring(1.245, 0.026, dark(K, 0.55)), ring(1.24, 0.04, dark(K, 0.8)), ring(1.2, 0.046, dark(K, 0.88)), ring(1.155, 0.043, dark(K, 0.8)), ring(1.145, 0.026, dark(K, 0.45))], { seg: 12, cap: false }); }
  /* two toggles of bone, each on its loop across the red under it */
  for (const y of [1.34, 1.19]) { const a = open(y), l = -a - 0.03, r = a + 0.02; B.tube([l, l * 0.5, 0, r * 0.5, r].map((q) => { const p = at(q, Math.max(R(q, y), G.trunk(q, y) + 0.012) + 0.012, y - 0.012 * Math.cos(q / a * 1.5)); return { p, ru: 0.006, rv: 0.006, w: wT(0, y), c: ROPE }; }), { seg: 5 }); const p = at(r, R(r, y) + 0.024, y); B.tube([{ p: [p[0] - 0.006, y + 0.032, p[2]], ru: 0.007, rv: 0.007, w: wT(0, y), c: 0xd8cdb0 }, { p: [p[0], y, p[2] - 0.004], ru: 0.012, rv: 0.012, w: wT(0, y), c: 0xd8cdb0 }, { p: [p[0] + 0.006, y - 0.032, p[2]], ru: 0.007, rv: 0.007, w: wT(0, y), c: 0xb8ab8a }], { seg: 6 }); }
  /* a rope for a belt, twice round, its knot and its ends; and on it the bell from Wilf's cart */
  const Rb = (a, y) => { const o = open(y), d = Math.min(Math.abs(a), Math.abs(TAU - a)); return d < o ? Math.max(G.trunk(a, y) + 0.02, R(o, y)) : R(a, y); };
  for (const y of [1.045, 1.012]) sheet(B, 61, 5, (u, v) => { const a = u * TAU, q = v * Math.PI, yy = y + 0.017 * Math.cos(q) + 0.006 * Math.sin(a * 2 + y * 40); return at(a, Rb(a, y) + 0.004 + 0.018 * Math.sin(q), yy); }, (u, v) => dark(ROPE, (Math.round(u * 60 + v * 2) % 3 ? 1 : 0.6)), wT);
  { const a = 0.3, r = Rb(a, 1.03), k = at(a, r + 0.03, 1.03); ball(B, k, [0.03, 0.028, 0.024], ROPE, wT(0, 1.03)); for (const [d, l] of [[-0.04, 0.24], [0.06, 0.17]]) B.tube([k, at(a + d, r + 0.03, 0.96), at(a + d * 1.4, R(0.6, 0.95 - l * 0.6) + 0.03, 1.0 - l)].map((p) => ({ p, ru: 0.011, rv: 0.011, w: wT(p[0], p[1]), c: ROPE })), { seg: 6 }); }
  bell(B, R);
}
function bell(B, R) { const a = -0.85, y = 0.88, r = R(a, y) + 0.06, [x, , z] = at(a, r, y), w = wT(x, 0.9), c = BRASS; B.tube([{ p: at(a, R(a, 1.02) + 0.02, 1.02), ru: 0.007, rv: 0.007, w, c: ROPE }, { p: [x, y + 0.045, z], ru: 0.007, rv: 0.007, w, c: ROPE }], { seg: 5 }); B.tube([{ p: [x, y + 0.05, z], ru: 0.014, rv: 0.014, w, c }, { p: [x, y + 0.036, z], ru: 0.034, rv: 0.034, w, c }, { p: [x, y - 0.002, z], ru: 0.043, rv: 0.043, w, c: dark(c, 0.85) }, { p: [x, y - 0.036, z], ru: 0.062, rv: 0.062, w, c: dark(c, 1.15) }, { p: [x, y - 0.042, z], ru: 0.052, rv: 0.052, w, c: dark(c, 0.3) }], { seg: 12, cap: 'start' }); ball(B, [x, y - 0.05, z], 0.015, 0x2a2624, w); }

/* ---- the coat's bones: hers, and one for the skirts, that hangs from the hips */
const TAIL = [0, 1.0, 0], DEFS = HUMAN_BONES.concat([['tail', 'hips', ...TAIL]]);
let CUT = null, FLAT = null;
export function coat(look) { if (!CUT) { const B = new Builder(DEFS); sail(B, girth(look)); CUT = B.geometry(); CUT.computeBoundingSphere(); } return CUT; }
const SWING = { k: 34, c: 5.2, turn: 0.16, go: 0.055, most: 0.5 };
/* put on her: `rig` is whatever body she is given */
export function wear(rig, look) {
  const H = rig.mesh.skeleton, tail = new THREE.Bone(), hr = rig.rest.hips; tail.name = 'tail'; tail.position.set(TAIL[0] - hr.x, TAIL[1] - hr.y, TAIL[2] - hr.z); rig.bones.hips.add(tail);
  const inv = (b) => { const i = H.bones.indexOf(b); return H.boneInverses[i].clone(); }, list = HUMAN_BONES.map((d) => rig.bones[d[0]]), sk = new THREE.Skeleton(list.concat([tail]), list.map(inv).concat([new THREE.Matrix4().makeTranslation(-TAIL[0], -TAIL[1], -TAIL[2])]));
  const m = new THREE.SkinnedMesh(coat(look), rig.mesh.material); m.bind(sk, rig.mesh.bindMatrix); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'coat:mildred';
  /* it swings after her: worked out as the body is laid, once for each moment of the game's own clock */
  const s = { t: null, yaw: 0, x: 0, z: 0, wy: 0, wx: 0, wz: 0, ay: 0, ax: 0, az: 0, vx: 0, vz: 0 }, up = m.updateMatrixWorld.bind(m);
  m.updateMatrixWorld = (force) => {
    up(force); if (!m.visible || G.t === s.t) return; const e = rig.root.matrixWorld.elements, yaw = Math.atan2(e[8], e[0] === undefined ? 1 : e[10]), dt = s.t === null ? 0 : G.t - s.t; s.t = G.t;
    if (dt <= 0 || dt > 0.2 || Math.hypot(e[12] - s.x, e[14] - s.z) > 1.5) { s.yaw = yaw; s.x = e[12]; s.z = e[14]; return; }
    let d = yaw - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const c = Math.cos(yaw), q = Math.sin(yaw), gx = (e[12] - s.x) / dt, gz = (e[14] - s.z) / dt, vx = gx * c - gz * q, vz = gx * q + gz * c; s.yaw = yaw; s.x = e[12]; s.z = e[14];
    const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, lim = (v, l) => Math.max(-l, Math.min(l, v)), Ty = lim(-d / dt * SWING.turn, 0.6), Tx = lim(vz * SWING.go, 0.4), Tz = lim(-vx * SWING.go, 0.3);
    for (let i = 0; i < n; i++) { s.wy += ((Ty - s.ay) * SWING.k - s.wy * SWING.c) * h; s.ay += s.wy * h; s.wx += ((Tx - s.ax) * SWING.k - s.wx * SWING.c) * h; s.ax += s.wx * h; s.wz += ((Tz - s.az) * SWING.k - s.wz * SWING.c) * h; s.az += s.wz * h; }
    tail.rotation.set(lim(s.ax, SWING.most), lim(s.ay, 0.8), lim(s.az, SWING.most)); tail.updateMatrixWorld(true);
  };
  rig.root.add(m); return m;
}
/* off her, on a peg: the same coat hung flat by its collar, its peg at the origin and the wall behind it at +z */
export function hung(look) {
  if (!FLAT) { FLAT = coat(look).clone(); const P = FLAT.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], k = sm(1.5, 1.2, y); P[i] = P[i] * lerp(0.8, 0.95 + 0.2 * sm(1.0, 0.5, y), k); P[i + 2] = P[i + 2] * 0.3 - 0.05; P[i + 1] = (y - 1.58) * 1.0 - 0.05 * Math.abs(P[i]) * 3 * sm(1.5, 1.4, y); } FLAT.deleteAttribute('skinIndex'); FLAT.deleteAttribute('skinWeight'); FLAT.computeVertexNormals(); }
  return FLAT;
}
