/* global THREE */
// What is seen of a wisp (Session 3667; actors/wisp.js has what it does): moving air with a white light in it. One mesh
// and one draw a wisp, every vertex placed in the shader from a few numbers its mind sets, in the manner of the hall's own
// air (fx/gatewind.js). Four things in it:
//   the knot     streaks of dust wound round a light, each on a ring of its own tilt; it tightens as it gathers, opens
//                into a mouth turned at its mark as it draws, and hangs slack when it is spent;
//   the light    a small white core: bright as it gathers, nearly out when it is spent;
//   the stream   streaks along a line, running out of it in a gust and into it in a pull;
//   the twister  a funnel that stands where it was cast, away from the wisp.
// Nothing here is a face or an eye: it is weather. Every number is a first guess.
import { U, HEAD, FOG } from '../render/shared.js';

const N = { knot: 34, ks: 14, stream: 14, ss: 12, funnel: 12, fs: 18 }, TAU = Math.PI * 2;
const VERT = /* glsl */`
${HEAD}
attribute vec4 aA;     // phase, share of the radius, length, width
attribute vec4 aB;     // a knot's ring: its first axis; a seed
attribute vec4 aC;     // and its second; its pace
uniform vec3 uPos; uniform vec3 uVel; uniform vec3 uDir;
uniform vec4 uKnot;    // radius, turned so far, open (0 a knot, 1 a mouth), hang
uniform vec4 uCore;    // the light's size, its strength, the knot's strength, 0
uniform vec4 uStream;  // strength, run so far, length, width
uniform vec4 uFun;     // the twister's foot, its strength
uniform vec2 uFunT;    // its height, turned so far
uniform float uPx;
varying float vA; varying float vV; varying vec3 vW; varying float vL;
void axes(vec3 d, out vec3 e1, out vec3 e2){ e1 = normalize(cross(d, abs(d.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))); e2 = cross(e1, d); }
vec3 at(float s, float kind, out float fade){
  fade = 1.0; vec3 e1, e2; axes(uDir, e1, e2);
  if (kind < 0.5) {
    float a = aA.x * 6.2832 + uKnot.y * aC.w - s * aA.z, c = cos(a), n = sin(a);
    float r = uKnot.x * aA.y * (0.7 + 0.85 * s * s + 0.15 * sin(a * 2.0 + aB.w * 30.0 + uTime * 1.3));   // each streak winds in from outside: a whirl, not a ball of rings
    vec3 P = mix((aB.xyz * c + aC.xyz * n) * r, (e1 * c + e2 * n) * r * 1.5 - uDir * r * 0.5 * (1.0 - aA.y), uKnot.z);
    P -= uVel * s * 0.13; P.y -= uKnot.w * s * s * (0.6 + aB.w);
    fade = uCore.z * 0.085 / sqrt(aA.w); return uPos + P;   // the broader, the fainter
  }
  if (kind < 1.5) {
    float L = uStream.z, u = fract(aA.x + uStream.y * (0.8 + 0.4 * aB.w) / L), v = clamp(u - s * aA.z / L, 0.0, 1.0);
    float w = uStream.w * (0.25 + 0.75 * smoothstep(0.0, 0.5, v)), a = aB.w * 40.0 + v * 2.2;
    fade = uStream.x * smoothstep(0.0, 0.06, v) * (1.0 - smoothstep(0.75, 1.0, v));
    return uPos + uDir * (0.3 + v * L) + (e1 * cos(a) + e2 * sin(a)) * w * aA.y;
  }
  float h = clamp(aB.w - s * 0.34, 0.0, 1.0), a = aA.x * 6.2832 + uFunT.y * aC.w - s * aA.z, r = (0.18 + 0.95 * h * h + 0.12 * sin(uTime * 3.0 + h * 5.0)) * (0.8 + 0.2 * aA.y);
  fade = uFun.w * smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.8, 1.0, h));
  return uFun.xyz + vec3(cos(a) * r + 0.22 * h * sin(uTime * 2.1), h * uFunT.x, sin(a) * r + 0.22 * h * cos(uTime * 1.7));
}
void main(){
  float s = position.x, kind = position.z, f, f2; vL = 0.0; vV = position.y;
  if (kind > 2.5) {
    vec4 mv = viewMatrix * vec4(uPos, 1.0); mv.xy += position.xy * uCore.x; mv.z += 0.1;
    vL = 1.0; vA = uCore.y; vV = position.x; vW = vec3(position.y, 0.0, 0.0); gl_Position = projectionMatrix * mv; return;
  }
  vec3 P = at(s, kind, f), Q = at(s + 0.03, kind, f2), T = P - Q; T = dot(T, T) > 1e-9 ? normalize(T) : vec3(0.0, 1.0, 0.0);
  vec3 V = cameraPosition - P; float dist = length(V); vec3 side = normalize(cross(T, V) + vec3(0.0, 1e-5, 0.0));
  float w = max(aA.w, dist * uPx / projectionMatrix[1][1] * 1.6), a = smoothstep(0.0, 0.15, s) * pow(max(1.0 - s, 0.0), 0.9) * f;
  a *= max(aA.w / w, 0.5) * smoothstep(0.4, 1.6, dist);
  P += side * position.y * w * 0.5; vA = a; vW = P; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform vec3 uLit; uniform vec4 uCore; uniform float uHurt;
varying float vA; varying float vV; varying vec3 vW; varying float vL;
void main(){
  if (vL > 0.5) {
    float d = min(length(vec2(vV, vW.x)), 1.0), e = max(1.0 - d, 0.0), halo = e * e * 0.45, heart = smoothstep(0.34, 0.08, d);
    float a = clamp(halo + heart, 0.0, 1.0) * min(vA, 1.0); if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(0.93, 0.97, 1.0) * (0.75 + 1.1 * heart) * max(vA, 0.6), a); return;
  }
  float e = 1.0 - vV * vV, a = min(vA, 1.0) * e; if (a < 0.004) discard;
  vec3 c = vec3(0.9, 0.93, 0.97) * (min(uLit, vec3(1.0)) + 0.16 + 0.2 * uCore.y) + vec3(uHurt);
  gl_FragColor = vec4(applyFog(c, vW), a);
}`;
function stream(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
let geo = null;
function geometry() {
  const R = stream(3667), pos = [], A = [], B = [], C = [], idx = [];
  const strip = (kind, n, a, b, c) => { const v0 = pos.length / 3; for (let i = 0; i <= n; i++) for (const sd of [-1, 1]) { pos.push(i / n, sd, kind); A.push(...a); B.push(...b); C.push(...c); } for (let i = 0; i < n; i++) { const k = v0 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } };
  for (let i = 0; i < N.knot; i++) {
    /* rings of every tilt, but more of them lying near level than standing: it turns, as air does over a drop */
    const t = Math.acos(1 - 0.62 * ((i + 0.5) / N.knot)), p = i * 2.4, n = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)];
    let u = [n[1], -n[0], 0]; const l = Math.hypot(...u) || 1; u = u.map((q) => q / l); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const veil = i % 5 === 0; strip(0, N.ks, [R(), 0.25 + 0.9 * ((i * 0.618) % 1), veil ? 2.2 : 1.3 + R() * 1.7, veil ? 0.4 + R() * 0.2 : 0.014 + R() * R() * 0.05], [...u, R()], [...v, 0.7 + R() * 0.7]);
  }
  for (let i = 0; i < N.stream; i++) strip(1, N.ss, [i / N.stream, 0.15 + 0.85 * ((i * 0.618) % 1), 2.2 + R() * 2, i % 3 === 2 ? 0.025 : 0.08 + R() * 0.1], [0, 0, 0, R()], [0, 0, 0, 1]);
  for (let i = 0; i < N.funnel; i++) strip(2, N.fs, [R(), R(), 3.4 + R() * 2.4, i % 3 === 2 ? 0.03 : 0.1 + R() * 0.12], [0, 0, 0, 0.3 + 0.7 * (i + 1) / N.funnel], [0, 0, 0, 0.8 + R() * 0.4]);
  { const k = pos.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, 3); A.push(0, 0, 0, 0); B.push(0, 0, 0, 0); C.push(0, 0, 0, 0); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  for (const [n, v] of [['aA', A], ['aB', B], ['aC', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, 4));
  g.setIndex(idx); return g;
}
/* a body as actors/foes.js keeps one: a root, a mesh with a material that can flash. The shape is shared by every wisp */
export function buildWisp() {
  geo = geo || geometry();
  const v4 = (...a) => ({ value: new THREE.Vector4(...a) }), v3 = (...a) => ({ value: new THREE.Vector3(...a) }), hurt = { value: 0 };
  const u = { ...U, uPos: v3(), uVel: v3(), uDir: v3(0, 0, -1), uKnot: v4(0.6, 0, 0, 0.4), uCore: v4(0.5, 0.8, 0.8, 0), uStream: v4(0, 0, 8, 1.2), uFun: v4(0, 0, 0, 0), uFunT: { value: new THREE.Vector2(3.4, 0) }, uPx: { value: 2 / 720 }, uLit: { value: new THREE.Color(1, 1, 1) }, uHurt: hurt };
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.userData.flash = hurt;
  const mesh = new THREE.Mesh(geo.clone(), m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'wisp';
  const root = new THREE.Group(); root.add(mesh); return { root, mesh, bones: {}, list: [], u };
}
const _s = new THREE.Vector2();
/* the light the dust is seen by, and the picture's height: asked each frame one is drawn */
export function lightWisp(rig, renderer) {
  const sun = U.uSunColor.value, sky = U.uSkyColor.value; rig.u.uLit.value.setRGB(0.2 * sun.r + sky.r * 1.1 + 0.05, 0.2 * sun.g + sky.g * 1.1 + 0.05, 0.2 * sun.b + sky.b * 1.1 + 0.05);
  if (renderer) rig.u.uPx.value = 2 / Math.max(renderer.getDrawingBufferSize(_s).y, 1);
}
