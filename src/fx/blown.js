/* global THREE */
// What a great wind carries (Session 3968; Michael, 28 Dec 2026, of the Sky Leviathan: "The visual effects of the wind attacks could also be
// more apparent than they currently are"). One pool of small things that fly and are gone, all in one draw: a streak that lies along the way it goes,
// a leaf and a rag of cloth that tumble, a speck of grit, and one sign of a gate's own writing, lit. It is only seen: nothing here is solid or saved.
//   Blown.add(kind, x, y, z, vx, vy, vz, life, size, o)   `o`: { c: its colour, drag, curl: how it winds as it goes, up: how it is borne }
// Used by the Leviathan's wind (actors/leviathan-wind.js) and by whatever comes apart into its own element (fx/unmake.js).
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';

const N = 1100;
export const KIND = { streak: 0, leaf: 1, rag: 2, grit: 3, sign: 4 };
const VERT = /* glsl */`
attribute vec3 aP, aV; attribute vec4 aD; attribute vec3 aC;   // aD: kind, how much of its life is left (1 to 0), size, a number of its own
varying vec2 vQ; varying float vK, vL, vN, vF; varying vec3 vC; uniform float uTime;
mat3 turn(vec3 k, float a){ float c = cos(a), s = sin(a), t = 1.0 - c; return mat3(t*k.x*k.x + c, t*k.x*k.y + s*k.z, t*k.x*k.z - s*k.y, t*k.x*k.y - s*k.z, t*k.y*k.y + c, t*k.y*k.z + s*k.x, t*k.x*k.z + s*k.y, t*k.y*k.z - s*k.x, t*k.z*k.z + c); }
void main(){
  vQ = position.xy; vK = aD.x; vL = aD.y; vN = aD.w; vC = aC; vec3 P = aP; float s = aD.z;
  if (aD.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (aD.x < 0.5) { vec3 d = normalize(aV + 1e-4), e = normalize(cameraPosition - P), w = cross(d, e); w /= max(length(w), 0.05); P += d * position.y * s + w * position.x * 0.017 * (1.0 + 0.05 * distance(cameraPosition, P)); }
  else if (aD.x > 3.5 || aD.x > 2.5) { vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float a = aD.x > 3.5 ? 0.35 * sin(uTime * 2.0 + aD.w * 40.0) : 0.0; P += (r * (position.x * cos(a) - position.y * sin(a)) + u * (position.x * sin(a) + position.y * cos(a))) * s * (aD.x > 3.5 ? smoothstep(0.0, 0.12, 1.0 - aD.y) : 1.0); }
  else { vec3 k = normalize(vec3(sin(aD.w * 51.0), cos(aD.w * 23.0), sin(aD.w * 17.0 + 1.0))); vec3 q = vec3(position.xy * s, 0.0); if (aD.x > 1.5) q.z = 0.22 * s * sin(position.x * 3.0 + uTime * 17.0 + aD.w * 30.0); P += turn(k, uTime * (5.0 + 6.0 * fract(aD.w * 9.0)) + aD.w * 40.0) * q; }
  vF = smoothstep(0.9, 2.6, distance(cameraPosition, aP));   /* (nothing of it fills the eye) */
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const FRAG = /* glsl */`
varying vec2 vQ; varying float vK, vL, vN, vF; varying vec3 vC; uniform vec3 uLit;
float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float a = vF * smoothstep(0.0, 0.3, vL) * smoothstep(0.0, 0.06, 1.0 - vL); vec3 c = vC * uLit; vec2 q = vQ;
  if (vK < 0.5) a *= (1.0 - q.x * q.x) * (1.0 - q.y * q.y) * 0.8;
  else if (vK < 1.5) { if (abs(q.x) > 0.62 * (1.0 - q.y * q.y)) discard; c *= 0.8 + 0.4 * step(0.0, q.x); }
  else if (vK < 2.5) { float e = 0.34 + 0.07 * sin(q.x * 3.0 + vN * 50.0) - 0.16 * smoothstep(0.2, 1.0, q.x) * (0.5 + 0.5 * sin(vN * 80.0)), tip = 0.82 - 0.24 * abs(sin(q.y * 9.0 + vN * 31.0)); if (abs(q.y) > e || q.x > tip || q.x < -0.94) discard; c *= 0.6 + 0.4 * smoothstep(-1.0, 0.6, sin(q.x * 6.0 + vN * 12.0)); }   /* a torn strip, frayed at one end */
  else if (vK < 3.5) a *= max(1.0 - dot(q, q), 0.0);
  else {   /* a sign: a stem or two and what is cut across them, no two alike */
    vec2 u = q * 0.5 + 0.5; float st = step(abs(u.x - (0.3 + 0.4 * h(vN * 91.0))), 0.055), n = 2.0 + floor(3.0 * h(vN * 37.0)), row = floor(u.y * n), hr = h(row + vN * 71.0), bar = step(abs(fract(u.y * n) - 0.5), 0.1) * step(0.35, hr) * step(0.12 + 0.3 * h(hr * 9.0), u.x) * step(u.x, 0.9 - 0.3 * h(hr * 5.0));
    float s2 = step(abs(u.x - 0.8), 0.05) * step(0.5, h(vN * 13.0)) * step(0.3, u.y), ring = step(abs(length(u - vec2(0.5, 0.72)) - 0.17), 0.04) * step(0.6, h(vN * 19.0)), in_ = step(0.08, u.y) * step(u.y, 0.92);
    float g = max(max(st, s2) * in_, max(bar, ring)), soft = max(1.0 - length(q), 0.0); a *= max(g, 0.1 * soft * soft); c = vC * (g + 0.12); }
  if (a < 0.004) discard; gl_FragColor = vec4(c, a);
}`;

const P = new Float32Array(N * 3), V = new Float32Array(N * 3), D = new Float32Array(N * 4), C = new Float32Array(N * 3), L = new Float32Array(N), M = new Float32Array(N), Q = new Float32Array(N * 3);
let mesh = null, at = 0, live = 0;
function make() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [n, a, k] of [['aP', P, 3], ['aV', V, 3], ['aD', D, 4], ['aC', C, 3]]) { const b = new THREE.InstancedBufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); } g.instanceCount = N;
  mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: U.uTime, uLit: { value: new THREE.Color(1, 1, 1) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  mesh.name = 'fx:blown'; mesh.frustumCulled = false; mesh.renderOrder = 5; G.scene.add(mesh);
}
const NONE = {};
export const Blown = {
  get mesh() { return mesh; }, get live() { return live; },
  /* laid ready with its fight, so that its first gust is not where its shader is made */
  ready() { if (!mesh && G.scene) make(); },
  add(kind, x, y, z, vx, vy, vz, life, size, o = NONE) {
    if (G.noDraw) return; if (!mesh) make(); const i = at, j = i * 3, c = o.c; at = (at + 1) % N; P[j] = x; P[j + 1] = y; P[j + 2] = z; V[j] = vx; V[j + 1] = vy; V[j + 2] = vz; L[i] = M[i] = life;
    D[i * 4] = kind; D[i * 4 + 1] = 1; D[i * 4 + 2] = size; D[i * 4 + 3] = Math.random(); C[j] = c ? c[0] : 0.86; C[j + 1] = c ? c[1] : 0.9; C[j + 2] = c ? c[2] : 0.95; Q[j] = o.drag || 0; Q[j + 1] = o.curl || 0; Q[j + 2] = o.up || 0; live = Math.max(live, 1); mesh.visible = true;
  },
  update(dt) {
    if (!mesh || !live) return; if (dt <= 0) return; live = 0; const t = G.t;
    for (let i = 0; i < N; i++) {
      const k = i * 4 + 1; if (L[i] <= 0) { D[k] = 0; continue; } L[i] -= dt; D[k] = Math.max(0, L[i] / M[i]); if (L[i] > 0) live++;
      const j = i * 3, dr = Math.exp(-Q[j] * dt), c = Q[j + 1], n = D[i * 4 + 3] * 40; V[j] = V[j] * dr + c * Math.sin(t * 3.1 + n + P[j + 1]) * dt; V[j + 1] = V[j + 1] * dr + (Q[j + 2] + c * 0.5 * Math.sin(t * 2.3 + n * 1.7)) * dt; V[j + 2] = V[j + 2] * dr + c * Math.cos(t * 2.7 + n + P[j + 1]) * dt;
      P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
    }
    if (!live) mesh.visible = false; const s = U.uSunColor.value, y = U.uSkyColor.value; mesh.material.uniforms.uLit.value.setRGB(0.25 * s.r + y.r * 1.1 + 0.08, 0.25 * s.g + y.g * 1.1 + 0.08, 0.25 * s.b + y.b * 1.1 + 0.08);
    for (const a of ['aP', 'aV', 'aD', 'aC']) mesh.geometry.attributes[a].needsUpdate = true;
  },
};
