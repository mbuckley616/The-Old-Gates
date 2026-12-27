/* global THREE */
// A bank of mist lying on the sea (Session 3789; game/crossing.js): what is seen of it from outside, a low white wall along a line.
// One draw: soft sheets that turn to the eye, thinning away as the eye comes among them, where the haze itself takes over.
import { U, FOG } from './shared.js';
import { rng } from '../core/util.js';

const VERT = /* glsl */`attribute vec4 aAt; uniform float uTime; varying vec2 vP; varying float vA; varying float vS; varying vec3 vW;
void main(){ vec3 b = (modelMatrix * vec4(aAt.x, 0.0, aAt.y, 1.0)).xyz; b.x += sin(uTime * 0.05 + aAt.w * 6.28) * 9.0; vec3 to = cameraPosition - b; float d = length(to.xz); vec2 s = vec2(to.z, -to.x) / max(d, 1.0);
  float h = aAt.z * (0.86 + 0.14 * sin(uTime * 0.07 + aAt.w * 21.0)); vec3 w = b + vec3(s.x, 0.0, s.y) * position.x * h * 2.1; w.y = -3.0 + position.y * h;
  vP = position.xy; vS = aAt.w; vA = smoothstep(50.0, 170.0, d) * (1.0 - smoothstep(2600.0, 4200.0, d)); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
const FRAG = /* glsl */`${FOG.includes('uniform float uTime') ? '' : 'uniform float uTime; uniform vec3 uSunDir;'}
${FOG}
uniform vec3 uMist; uniform float uK; uniform sampler2D noiseTex; varying vec2 vP; varying float vA; varying float vS; varying vec3 vW;
void main(){ float n = texture2D(noiseTex, vP * vec2(0.34, 0.26) + vS * 7.0 + vec2(uTime * 0.004, 0.0)).r * 0.6 + texture2D(noiseTex, vP * vec2(0.9, 0.7) + vS * 3.0 - vec2(uTime * 0.006, 0.0)).g * 0.4;
  float e = max(1.0 - vP.x * vP.x, 0.0) * smoothstep(1.0, 0.25, vP.y + (n - 0.5) * 0.7); float a = clamp(e * (0.35 + n) * 0.85, 0.0, 1.0) * vA * uK; if (a < 0.004) discard;
  gl_FragColor = vec4(applyFog(uMist, vW), a); }`;

export class SeaMist {
  /* `at`: [x, z] of each sheet */
  constructor(at, seed) {
    const g = new THREE.InstancedBufferGeometry(), r = rng('seamist:' + seed), A = new Float32Array(at.length * 4); at.forEach(([x, z], i) => A.set([x + r.range(-22, 22), z + r.range(-22, 22), r.range(38, 62), r()], i * 4));
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = at.length;
    this.u = { uMist: { value: new THREE.Color() }, uK: { value: 1 } }; for (const k in U) this.u[k] = U[k];
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.name = 'seamist:' + seed;
  }
}
