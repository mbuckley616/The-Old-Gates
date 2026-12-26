/* global THREE */
// What is seen of the other five gates' wisps (Session 3680; actors/gate-wisps.js has what they do). One family: small,
// floating, no face, a knot of its element about a brighter heart. And five shapes, so that each is told with its colour
// taken away and by its outline against the dark:
//   fire     a teardrop of flame that stands on three or four burning coals, pointed at the top, ragged, blown back as it goes;
//   water    a round globe, whole and smooth, that wobbles and drips; frozen, a burr of ice;
//   stone    separate pieces with air between them, turning about a small light; bare, the light alone;
//   shadow   a black round with a thin bright rim, and long rags hanging under it and trailing after;
//   light    straight needles standing out from a point, with two thin hoops turning about it.
// Each is made to stand at the root's own place (its middle), and is set from a few numbers its mind keeps. Loaded only
// when the wisps' own test links ask (game/jumps.js). Every number is a first guess.
import { NOISE, shardGeometry } from './schoolbits.js';
import { lambert } from '../render/shared.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clock = { value: 0 };
export const tickLooks = (t) => { clock.value = t; };
const MIX = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
const mat = (vertexShader, fragmentShader, uniforms, o = MIX) => new THREE.ShaderMaterial({ ...o, vertexShader, fragmentShader, uniforms: { uT: clock, ...uniforms } });
const num = (value) => ({ value }), vec = (...a) => ({ value: new V3(...a) }), col = (...a) => ({ value: new THREE.Vector3(...a) });
function stream(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const attr = (g, name, list, n) => g.setAttribute(name, new (g.isInstancedBufferGeometry ? THREE.InstancedBufferAttribute : THREE.BufferAttribute)(new Float32Array(list), n));
const seen = (m, order = 5) => { m.frustumCulled = false; m.renderOrder = order; return m; };
/* a point of light with a soft halo: the heart every one of them has */
function heart(core, halo) {
  const g = new THREE.PlaneGeometry(2, 2), u = { uC: col(...core), uH: col(...halo), uR: num(0.4), uK: num(1) };
  const m = seen(new THREE.Mesh(g, mat('uniform float uR; varying vec2 vP; void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uR; mv.z += 0.12; gl_Position = projectionMatrix * mv; }',
    'uniform vec3 uC, uH; uniform float uK; varying vec2 vP; void main(){ float d = min(length(vP), 1.0), e = max(1.0 - d, 0.0); vec3 c = uH * e * e * 0.6 + uC * smoothstep(0.36, 0.05, d); gl_FragColor = vec4(c * uK, 0.0); }', u)), 7);
  m.u = u; return m;
}
const body = (kind, ...parts) => { const root = new THREE.Group(); root.add(...parts); const mesh = parts[0]; mesh.name = 'gate-wisp:' + kind; return { root, mesh, parts, bones: {}, list: [], drop() { for (const p of parts.slice(1)) { p.geometry.dispose(); p.material.dispose(); if (p.dispose) p.dispose(); } } }; };

// ---- fire: tongues that leave the coals, rise, narrow and are eaten away, over and over; the whole of them makes a drop
export function buildFire() {
  const R = stream(11), N = 52, g = new THREE.InstancedBufferGeometry(), a = [], b = []; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < N; i++) { const an = i * 2.4, r = Math.sqrt(R()); a.push(Math.cos(an) * r, R() * 0.7 - 0.45, Math.sin(an) * r, R()); b.push(0.75 + R() * 0.6, 0.8 + R() * 0.5, R(), r); }
  attr(g, 'aP', a, 4); attr(g, 'aQ', b, 4); g.instanceCount = N;
  const u = { uV: vec(), uS: num(1), uK: num(1), uHot: num(0), uTall: num(1), flash: num(0) };
  const flame = seen(new THREE.Mesh(g, mat(`attribute vec4 aP, aQ; uniform float uT, uS, uTall; uniform vec3 uV; varying vec2 vQ; varying vec3 vK;
void main(){ float u = fract(uT * aQ.x * 1.25 + aP.w), rise = u * (1.0 + 0.55 * u) * uTall * (1.15 - 0.5 * aQ.w); vQ = position.xy; vK = vec3(u, aQ.z, uT);
  vec3 p = vec3(aP.x, 0.0, aP.z) * 0.27 * (1.0 - 0.95 * smoothstep(0.05, 0.85, u)) + vec3(0.0, aP.y * 0.3, 0.0); p.y += rise * 0.8 - 0.12; float s = aQ.z * 40.0; p.xz += 0.07 * u * vec2(sin(s + uT * 7.0), cos(s * 1.3 + uT * 8.0)); p *= uS; p -= uV * u * 0.16;
  float sz = uS * 0.2 * aQ.y * (0.35 + 0.8 * sin(3.1416 * min(u * 1.1 + 0.2, 1.0))); vec4 mv = modelViewMatrix * vec4(p, 1.0); vec2 ax = (viewMatrix * vec4(vec3(0.0, 1.0, 0.0) - uV * 0.16, 0.0)).xy; ax = length(ax) > 0.01 ? normalize(ax) : vec2(0.0, 1.0);
  mv.xy += (ax * position.y * 1.7 + vec2(ax.y, -ax.x) * position.x * (1.0 - 0.35 * u)) * sz; gl_Position = projectionMatrix * mv; }`,
    NOISE + `uniform float uK, uHot, flash; varying vec2 vQ; varying vec3 vK;
void main(){ float u = vK.x, s = vK.y * 61.0, n = fb(vQ * vec2(1.7, 1.0) + vec2(s, s * 0.7 - vK.z * 2.4)), r = length(vQ * vec2(1.0 + 0.5 * max(vQ.y, 0.0), 0.9));
  float d = smoothstep(0.0, 0.42, (1.0 - r) + (n - 0.54) * 1.9 - mix(-0.05, 0.95, u * u)) * smoothstep(1.0, 0.72, r) * smoothstep(1.0, 0.8, max(abs(vQ.x), abs(vQ.y))); if (d < 0.004) discard; float h = clamp(d * (0.95 - 0.8 * u) * (0.25 + 1.05 * n) * (1.0 - 0.35 * r) + 0.35 * uHot, 0.0, 1.3);
  vec3 c = mix(vec3(0.42, 0.02, 0.003), vec3(1.25, 0.2, 0.012), smoothstep(0.04, 0.42, h)); c = mix(c, vec3(1.9, 0.74, 0.12), smoothstep(0.42, 0.95, h)); c = mix(c, vec3(2.6, 1.9, 0.9), smoothstep(0.95, 1.3, h)); c += flash * vec3(0.8, 0.5, 0.2);
  float a = d * 0.5 * uK; gl_FragColor = vec4(c * a, a * 0.8); }`, u)), 6);
  flame.material.userData.flash = u.flash; flame.u = u;
  /* the coals: burnt lumps, black outside and lit in their cracks */
  const G = new THREE.IcosahedronGeometry(1, 2), P = G.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.sin(x * 5.1 + 1) * Math.sin(y * 6.3 + 2) * Math.sin(z * 5.7); const k = 1 + 0.24 * n; P.setXYZ(i, x * k, y * k, z * k); const hot = n < -0.12; C.push(...(hot ? [1.7, 0.4, 0.04] : [0.05, 0.03, 0.025])); } G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
  const coals = seen(new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial({ vertexColors: true }), 7), 0), h = heart([1.0, 0.62, 0.2], [1.7, 0.6, 0.1]);
  return { ...body('fire', flame, coals, h), flame, coals, heart: h };
}

// ---- water: a globe with waves in its skin and a light sunk in it, and drops that go round it; and what it is frozen
export function buildWater() {
  const R = stream(12), one = new THREE.SphereGeometry(1, 40, 28), small = new THREE.SphereGeometry(1, 8, 6), P = [], O = [], I = [];
  const put = (g, o) => { const n = P.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); O.push(...o); } for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + n); };
  put(one, [0, 0, 1, 0]); for (let i = 0; i < 9; i++) put(small, [1.22 + R() * 0.3, R() * TAU, 0.05 + R() * 0.08, (R() < 0.5 ? -1 : 1) * (0.7 + R())]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 4)); g.setIndex(I); one.dispose(); small.dispose();
  const u = { uS: num(0.55), uTall: num(1), uW: num(1), uRoll: num(0), uDir: vec(0, 0, -1), uK: num(1), uLit: col(1, 1, 1), uHeart: num(1), flash: num(0) };
  const globe = seen(new THREE.Mesh(g, mat(NOISE + `attribute vec4 aO; uniform float uT, uS, uTall, uW, uRoll; uniform vec3 uDir; varying vec3 vN, vV, vO; varying float vD;
vec3 skin(vec3 n){ vec3 q = n; float c = cos(uRoll), s = sin(uRoll); vec3 ax = normalize(vec3(uDir.z, 0.0, -uDir.x) + vec3(1e-4, 0.0, 0.0)); q = q * c + cross(ax, q) * s + ax * dot(ax, q) * (1.0 - c);
  float w = 0.03 * sin(q.x * 5.0 + uT * 3.1) * sin(q.y * 4.3 + uT * 2.3) + 0.018 * sin(q.z * 6.1 - uT * 3.7 + q.y * 3.0) + 0.009 * sin(q.x * 13.0 + q.z * 9.0 + uT * 6.0); vec3 p = n * (1.0 + w * uW); float wide = 1.0 / sqrt(max(uTall, 0.05)); p.y *= uTall; p.xz *= wide; p.y -= (1.0 - uTall) * 0.55 * step(uTall, 1.0); return p; }
void main(){ vec3 n = normalize(position), p; vD = step(0.5, aO.x);
  if (vD < 0.5) { p = skin(n) * uS; vec3 t = normalize(cross(n, abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), b = cross(n, t); vec3 e = skin(normalize(n + t * 0.05)) * uS - p, f = skin(normalize(n + b * 0.05)) * uS - p; vN = normalize(cross(e, f)); if (dot(vN, n) < 0.0) vN = -vN; }
  else { float a = aO.y + uT * aO.w * 1.4, h = 0.55 * sin(aO.y * 3.0 + uT * 0.9); p = position * aO.z * uS + vec3(cos(a) * aO.x, h * uTall, sin(a) * aO.x) * uS; vN = n; }
  vO = p / uS; vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = normalize((vec4(-mv.xyz, 0.0) * viewMatrix).xyz); gl_Position = projectionMatrix * mv; }`,
    NOISE + `uniform float uT, uK, uHeart, flash; uniform vec3 uLit; varying vec3 vN, vV, vO; varying float vD;
void main(){ vec3 N = normalize(vN), V = normalize(vV); float f = pow(max(1.0 - abs(dot(N, V)), 0.0), 2.6), up = N.y * 0.5 + 0.5; float gl = pow(max(dot(N, normalize(vec3(0.35, 0.8, 0.3) + V)), 0.0), 90.0);
  float veins = smoothstep(0.07, 0.0, abs(fb(vO.xz * 2.3 + vO.y * 1.7 + vec2(uT * 0.35, -uT * 0.22)) - 0.5)); vec3 q = vO - V * dot(vO, V); float in_ = exp(-dot(q, q) * 7.0) * (1.0 - vD);
  vec3 deep = vec3(0.012, 0.07, 0.095), top = vec3(0.16, 0.42, 0.48); vec3 c = mix(deep, top, up * 0.55 + 0.45 * f) * (uLit * 0.85 + 0.12) + veins * vec3(0.05, 0.17, 0.18) * (0.3 + uLit * 0.6) * (1.0 - f) + (in_ * vec3(0.12, 0.42, 0.48) + pow(in_, 7.0) * vec3(0.9, 1.7, 1.8)) * uHeart + f * vec3(0.3, 0.52, 0.58) * (uLit * 0.8 + 0.18) + gl * vec3(1.6, 1.8, 1.8) + flash * vec3(0.4, 0.6, 0.6);
  float a = clamp(0.5 + 0.45 * f + 0.2 * in_, 0.0, 0.96) * uK; gl_FragColor = vec4(c * uK, a); }`, u, { ...MIX, side: THREE.FrontSide })), 5);
  globe.material.userData.flash = u.flash; globe.u = u;
  /* the ice: a burr of blunt spikes, each a facet at a time */
  const teeth = [0, 1, 2].map((s) => shardGeometry(40 + s, 5, 0.06)), Q = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new V3(0, 1, 0), v = new V3();
  for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, r = Math.sqrt(1 - y * y), an = i * 2.4; v.set(Math.cos(an) * r, y, Math.sin(an) * r); q.setFromUnitVectors(Y, v); const l = 0.95 + R() * 0.75, w = 0.42 + R() * 0.3; M.compose(new V3(), q, new V3(w, l, w)); const t = teeth[i % 3].clone().applyMatrix4(M); for (const n of t.attributes.position.array) Q.push(n); t.dispose(); }
  for (const t of teeth) t.dispose(); const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); ig.computeVertexNormals();
  const ice = seen(new THREE.Mesh(ig, lambert({ color: 0xa8cfe0, transparent: true, opacity: 0.9, emissive: 0x0c2830 })), 5); ice.visible = false; ice.castShadow = true;
  return { ...body('water', globe, ice), globe, ice };
}

// ---- stone: seven stones it throws and a dozen pebbles, each its own piece, lit as any rock is
export const STONES = 7, PEBBLES = 13;
export function buildStone() {
  const rock = (seed) => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.sin(x * 3.1 + seed) * 0.5 + Math.sin(y * 4.7 + seed * 2) * 0.35 + Math.sin(z * 3.9 + seed * 3) * 0.4; const k = 0.86 + 0.24 * n; P.setXYZ(i, x * k, y * k * 0.78, z * k * 0.9); } g.computeVertexNormals(); return g; };
  const h = heart([1.9, 2.0, 1.0], [0.42, 0.5, 0.16]), m = lambert({ color: 0x8d8778 }), big = seen(new THREE.InstancedMesh(rock(3), m, STONES), 0), bits = seen(new THREE.InstancedMesh(rock(8), lambert({ color: 0x9a937f }), PEBBLES), 0); big.castShadow = true;
  const c = new THREE.Color(); for (let i = 0; i < STONES; i++) big.setColorAt(i, c.setHSL(0.1, 0.08, 0.42 + 0.22 * ((i * 0.618) % 1)));
  h.material.userData.flash = num(0);
  return { ...body('stone', h, big, bits), heart: h, big, bits };
}

// ---- shadow: a round of nothing with a rim, and its rags. It takes light away, so it is laid over the picture and adds only at its rim
export function buildShadow() {
  const u = { uS: num(0.5), uSee: num(1), uOpen: num(0), uRim: num(1), flash: num(0) }, g = new THREE.PlaneGeometry(4, 4, 1, 1);
  const disc = seen(new THREE.Mesh(g, mat('uniform float uS; varying vec2 vP; void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uS; gl_Position = projectionMatrix * mv; }',
    NOISE + `uniform float uT, uSee, uOpen, uRim, flash; varying vec2 vP; void main(){ float r = length(vP), a = atan(vP.y, vP.x), n = fb(vP * 1.7 + vec2(9.0, uT * 0.5)) + fb(-vP.yx * 2.1 + vec2(30.0, uT * 0.6)) * 0.5 - 0.75;
  float edge = 1.0 + n * 0.42, dark = smoothstep(edge + 0.12, edge - 0.1, r), veil = max(1.0 - r / 1.95, 0.0); veil *= veil * 0.75; float k = r - 0.76 - n * 0.22; float rim = exp(-k * k * 520.0) * smoothstep(-0.55, 1.0, sin(a - 1.9 + 0.5 * sin(uT * 0.4))) * (0.25 + 1.1 * smoothstep(0.35, 0.7, fb(vP * 3.4 + vec2(uT * 0.4, -uT * 0.5))));
  float A = clamp(max(dark * 0.985, veil), 0.0, 1.0) * uSee; gl_FragColor = vec4(vec3(0.62, 0.5, 1.05) * rim * uRim + vec3(0.004, 0.002, 0.008) * A + flash * dark * vec3(0.25, 0.2, 0.4), A); }`, u)), 6);
  disc.material.userData.flash = u.flash; disc.u = u;
  /* the rags: strips hung from under it, each wound its own way; opened, they stand out all round like a cloak thrown wide */
  const R = stream(14), P = [], A = [], I = [], S = 16, N = 15; for (let i = 0; i < N; i++) { const v0 = P.length / 3, an = i / N * TAU, len = 1.5 + R() * 1.9, w = 0.1 + R() * 0.13, sd = R(); for (let k = 0; k <= S; k++) for (const s of [-1, 1]) { P.push(k / S, s, 0); A.push(an, len, w, sd); } for (let k = 0; k < S; k++) { const j = v0 + k * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rg.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); rg.setIndex(I);
  const v = { uS: u.uS, uSee: u.uSee, uOpen: u.uOpen, uV: vec(), uDir: vec(0, 0, -1) };
  const rags = seen(new THREE.Mesh(rg, mat(`attribute vec4 aA; uniform float uT, uS, uOpen; uniform vec3 uV, uDir; varying vec2 vP; varying float vS;
vec3 at(float s){ vec3 e = normalize(cross(uDir, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0)), h = vec3(cos(aA.x), 0.0, sin(aA.x)); float l = aA.y * uS, w = aA.w * 30.0;
  vec3 hang = h * (0.62 * uS + 0.1 * s) + vec3(0.0, -0.2 * uS - l * s, 0.0) - uV * s * s * 0.34 + vec3(sin(w + uT * 1.9 + s * 4.0), 0.0, cos(w * 1.3 + uT * 1.6 + s * 4.0)) * 0.12 * s;
  vec3 o = (e * cos(aA.x) + vec3(0.0, 1.0, 0.0) * sin(aA.x)); vec3 wide = o * (0.5 * uS + l * s * 0.95) + uDir * (0.55 * s * s) + e * 0.08 * sin(w + uT * 6.0 + s * 5.0) * s; return mix(hang, wide, uOpen); }
void main(){ float s = position.x; vec3 p = at(s), q = at(s + 0.03) - p; vP = vec2(s, position.y); vS = aA.w; vec4 mv = modelViewMatrix * vec4(p, 1.0); vec2 d = (modelViewMatrix * vec4(q, 0.0)).xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, -1.0); mv.xy += vec2(d.y, -d.x) * position.y * aA.z * (uS * 2.0) * (1.0 - 0.75 * s) ; gl_Position = projectionMatrix * mv; }`,
    NOISE + 'uniform float uT, uSee; varying vec2 vP; varying float vS; void main(){ float n = fb(vec2(vP.y * 1.3 + vS * 50.0, vP.x * 6.0 - uT * 0.9)); float a = smoothstep(0.0, 0.2, 1.15 - abs(vP.y) * 0.9 - vP.x * 0.75 + (n - 0.62) * 1.1) * smoothstep(0.0, 0.24, vP.x) * uSee * 0.96; if (a < 0.01) discard; gl_FragColor = vec4(vec3(0.005, 0.003, 0.01) * a, a); }', v)), 5);
  rags.u = v; return { ...body('shadow', disc, rags), disc, rags };
}

// ---- light: needles about a point, two hoops, and the ray it lets down on the dead
export function buildLight() {
  const R = stream(15), N = 34, P = [], A = [], B = [], I = []; const h = heart([3.2, 2.9, 2.2], [0.9, 0.78, 0.5]);
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), an = i * 2.4, long = i % 4 === 0 ? 1.15 + R() * 0.3 : 0.45 + R() * 0.4, v0 = P.length / 3; for (const [s, w] of [[0, -1], [0, 1], [1, 0]]) { P.push(s, w, 0); A.push(Math.cos(an) * r, y, Math.sin(an) * r, long); B.push(i % 4 === 0 ? 0.034 : 0.02, R()); } I.push(v0, v0 + 1, v0 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I);
  const u = { uLen: num(1), uK: num(1), uSpin: num(0), uJit: num(0), flash: num(0) };
  const rays = seen(new THREE.Mesh(g, mat(`attribute vec4 aA; attribute vec2 aB; uniform float uT, uLen, uSpin, uJit; varying float vS;
void main(){ float c = cos(uSpin), s = sin(uSpin); vec3 d = vec3(aA.x * c - aA.z * s, aA.y, aA.x * s + aA.z * c); float l = aA.w * uLen * (0.9 + 0.1 * sin(uT * 3.0 + aB.y * 40.0) + uJit * 0.25 * sin(uT * 31.0 + aB.y * 90.0)); vec3 p = d * (0.09 + l * position.x); vS = position.x;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vec2 q = (modelViewMatrix * vec4(d, 0.0)).xy; float k = length(q); q = k > 1e-4 ? q / k : vec2(1.0, 0.0); mv.xy += vec2(q.y, -q.x) * position.y * aB.x; gl_Position = projectionMatrix * mv; }`,
    'uniform float uK, flash; varying float vS; void main(){ float a = pow(max(1.0 - vS, 0.0), 0.7); gl_FragColor = vec4((vec3(1.7, 1.5, 1.05) + flash) * a * uK, 0.35 * a * uK); }', u)), 6);
  rays.material.userData.flash = u.flash; rays.u = u;
  const hoops = [0.44, 0.58].map((r) => seen(new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 5, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.75), transparent: true, depthWrite: false })), 6));
  const beam = seen(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.75, 1, 24, 1, true), mat('varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', NOISE + 'uniform float uT, uK; varying vec2 vQ; void main(){ float n = fb(vec2(vQ.x * 14.0, vQ.y * 1.2 + uT * 0.5)); float a = (0.12 + 0.5 * smoothstep(0.45, 0.8, n)) * smoothstep(0.0, 0.25, vQ.y) * uK; gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * a, 0.0); }', { uK: num(0) })), 5); beam.visible = false;
  return { ...body('light', rays, h, ...hoops, beam), rays, heart: h, hoops, beam };
}

// ---- laid over the view: white after a flash, dark after a shadow's grasp. One soft rise and one slow fall, never a flicker
const veils = {};
export function veil(kind, k) {
  let e = veils[kind]; if (!e) { if (k <= 0) return; e = veils[kind] = document.createElement('div'); e.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:' + (kind === 'white' ? 'radial-gradient(circle at 50% 46%, #fffdf4 30%, #fdf3da 100%)' : 'radial-gradient(circle at 50% 52%, rgba(3,2,8,.5) 4%, rgba(3,2,8,.93) 34%, #030208 70%)'); const ui = document.getElementById('ui'); ui.insertBefore(e, ui.firstChild); }
  const o = Math.max(0, Math.min(1, k)).toFixed(3); if (e.dataset.o !== o) { e.dataset.o = o; e.style.opacity = o; e.style.display = k > 0 ? '' : 'none'; }
}
