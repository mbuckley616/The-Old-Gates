/* global THREE */
/* The garden terraces' water (Session 3705): the basins, the channels, the long pool and the six falls between them, one
   mesh and one draw, moved by the clock in its shader. And with it, since it is drawn the same way, the light the garden's
   lanterns throw on the ground after dark, until the city's lamps are lit for good (piece 26, render/lamplight.js).
   What a corner carries: `aHow` (what it is: 0 still or running water, 1 a fall, 2 lantern light; how white; how lit from
   behind), `aRun` (its flow, metres a second, x and z; on a fall, how far down it has come) and its uv. Colours are laid
   on already times their alpha, so that light can be added and water laid over in the same draw */
import { G } from '../game/ctx.js';
import { U, HEAD, FOG } from '../render/shared.js';

const VERT = /* glsl */`attribute vec3 aHow; attribute vec2 aRun; varying vec3 vW; varying vec3 vHow; varying vec2 vRun; varying vec2 vUv;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vHow = aHow; vRun = aRun; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform vec3 uZenith; uniform vec3 uHorizon; uniform float uNight;
varying vec3 vW; varying vec3 vHow; varying vec2 vRun; varying vec2 vUv;
vec2 rip(vec2 p){ vec3 a = texture2D(noiseTex, p * 0.09 + uTime * vec2(0.012, 0.017)).rgb, b = texture2D(noiseTex, p * 0.31 - uTime * vec2(0.023, 0.011)).rgb; return (a.rg - 0.5) * 0.8 + (b.gb - 0.5) * 0.6; }
void main(){
  vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
  vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28, warm = vec3(1.0, 0.5, 0.17) * uNight;
  if (vHow.x > 2.5) {   // the mist where a fall lands: thickest at its foot, drifting, gone at its edges
    float a = texture2D(noiseTex, vec2(vUv.x * 0.16 + uTime * 0.02, vUv.y * 0.22 - uTime * 0.05)).r, b = texture2D(noiseTex, vec2(vUv.x * 0.37 - uTime * 0.03, vUv.y * 0.5 - uTime * 0.09)).g;
    float al = smoothstep(0.35, 0.85, a * 0.6 + b * 0.5) * pow(max(1.0 - vUv.y, 0.0), 1.6) * smoothstep(0.0, 0.9, vHow.y) * smoothstep(0.0, 0.12, vUv.y + 0.03) * smoothstep(0.6, 2.5, dist) * 0.75;
    gl_FragColor = vec4(applyFog(vec3(0.9, 0.94, 0.95) * lit + warm * 0.25, vW) * al, al); return;
  }
  if (vHow.x > 1.5) {   // lantern light: a pool with a soft edge, added to what it lies on
    float r = length(vUv); float g = max(1.0 - r, 0.0); g = g * g * (0.8 + 0.2 * texture2D(noiseTex, vW.xz * 0.7).g);
    gl_FragColor = vec4(warm * g * 0.34 * exp(-dist * 0.0012), 0.0); return;
  }
  if (vHow.x > 0.5) {   // a fall: streaks drawn long and carried down faster as they go
    float y = vRun.x, q = sqrt(y + 0.15);
    float a = texture2D(noiseTex, vec2(vUv.x * 0.33, q * 0.35 - uTime * 0.42)).r, b = texture2D(noiseTex, vec2(vUv.x * 1.1 + 0.3, q * 0.6 - uTime * 0.8)).g, c = texture2D(noiseTex, vec2(vUv.x * 2.7, q * 1.1 - uTime * 1.3)).b;
    float f = smoothstep(0.3, 0.78, a * 0.45 + b * 0.4 + c * 0.25 + vHow.y * 0.28);
    float rag = smoothstep(0.0, 0.05 + 0.1 * b, vUv.y) * smoothstep(1.0, 0.95 - 0.1 * a, vUv.y);
    float al = rag * mix(0.34, 0.9, f);
    if (vHow.x > 1.1) {   // the wide one: thin at its ends, and parted in three tongues that open as it drops
      float t = clamp(y / 5.5, 0.0, 1.0), wob = (texture2D(noiseTex, vec2(0.7, q * 0.22 - uTime * 0.09)).g - 0.5) * 0.7, gap = 0.04 + 0.5 * t;
      float part = min(smoothstep(gap * 0.5, gap * 0.5 + 0.55, abs(vUv.x + 2.9 + wob)), smoothstep(gap * 0.38, gap * 0.38 + 0.5, abs(vUv.x - 2.1 - wob * 0.8)));
      al *= mix(1.0, 0.12 + 0.88 * part, smoothstep(0.02, 0.3, t)) * mix(0.3, 1.0, smoothstep(0.0, 0.16, min(vUv.y, 1.0 - vUv.y)));
    }
    vec3 col = mix(vec3(0.16, 0.31, 0.31), vec3(0.93, 0.97, 0.98), f) * lit;
    vec3 L = -V; col += uSunColor * pow(max(dot(L, uSunDir), 0.0), 6.0) * 0.35 * f;          // the low sun through it
    col += warm * vHow.z * (0.35 + 0.65 * (1.0 - f)) * 1.1;
    gl_FragColor = vec4(applyFog(col, vW) * al, al); return;
  }
  float run = length(vRun), p0 = fract(uTime * 0.4), p1 = fract(uTime * 0.4 + 0.5), w = abs(p0 - 0.5) * 2.0;
  vec2 dn = mix(rip(vW.xz - vRun * p0 * 2.5), rip(vW.xz - vRun * p1 * 2.5 + 7.0), w) * (0.45 + min(run, 1.5) * 0.7 + vHow.y * 1.4);
  if (uRain > 0.0 && dist < 50.0) { vec2 c = floor(vW.xz * 2.3), f = fract(vW.xz * 2.3) - 0.5; float ph = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), r = fract(uTime * 1.1 + ph), l = length(f); dn += f / max(l, 1e-3) * smoothstep(0.08, 0.0, abs(l - r * 0.45)) * (1.0 - r) * uRain; }
  vec3 N = normalize(vec3(dn.x, 2.4 + dist * 0.012, dn.y)), R = reflect(-V, N); R.y = abs(R.y);
  float fr = 0.03 + 0.97 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0);
  vec3 sky = mix(uHorizon, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.45)); sky = mix(vec3(dot(sky, vec3(0.3, 0.55, 0.15))), sky, 0.75);
  vec3 col = mix(vec3(0.05, 0.13, 0.115) * lit, sky, fr);
  col += uSunColor * pow(max(dot(R, uSunDir), 0.0), 220.0) * 1.8;
  float fn = mix(texture2D(noiseTex, (vW.xz - vRun * p0 * 2.5) * 0.5).a, texture2D(noiseTex, (vW.xz - vRun * p1 * 2.5 + 3.0) * 0.5).a, w);
  float foam = smoothstep(0.62, 0.95, fn + vHow.y * 0.85) * min(vHow.y * 1.6, 1.0);
  col = mix(col, vec3(0.86, 0.92, 0.93) * lit, foam * 0.85) + warm * vHow.z * (0.12 + 0.5 * smoothstep(0.1, 0.4, abs(dn.x)));
  float al = clamp(0.5 + fr + foam * 0.5, 0.0, 0.97);
  gl_FragColor = vec4(applyFog(col, vW) * al, al);
}`;

let mat = null;
function material() {
  if (mat) return mat;
  const s = G.sky.mat.uniforms, u = { uZenith: s.uZenith, uHorizon: s.uHorizon }; for (const k in U) u[k] = U[k];
  return (mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }));   /* (over the coast's paving, which pulls itself toward the eye a little) */
}

export class WaterWork {
  constructor() { this.p = []; this.h = []; this.r = []; this.u = []; }
  v(x, y, z, how, run, uv) { this.p.push(x, y, z); this.h.push(...how); this.r.push(...run); this.u.push(...uv); }
  quad(a, b, c, d) { for (const q of [a, b, c, a, c, d]) this.v(...q); return this; }
  /* level water over a box, flowing (vx, vz); `white` at its west and its east end */
  flat(x0, x1, z0, z1, y, vx = 0, vz = 0, white = 0, white1 = white, warm = 0) {
    const n = Math.max(1, Math.ceil((x1 - x0) / 3)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, k = (t) => [0, white + (white1 - white) * Math.min(1, t), warm], A = k(i / n), B = k((i + 1) / n), r = [vx, vz], o = [0, 0]; this.quad([a, y, z0, A, r, o], [a, y, z1, A, r, o], [b, y, z1, B, r, o], [b, y, z0, B, r, o]); } return this;
  }
  /* a round of it, or the half that looks east; whiter toward its middle by `white` */
  round(x, z, R, y, white = 0, half = false, warm = 0, seg = 28) {
    for (let i = 0; i < seg; i++) { const a = half ? -Math.PI / 2 + Math.PI * i / seg : 2 * Math.PI * i / seg, b = half ? -Math.PI / 2 + Math.PI * (i + 1) / seg : 2 * Math.PI * (i + 1) / seg, q = (t, w, k) => [x + Math.cos(t) * R * k, y, z + Math.sin(t) * R * k, [0, w, warm], [Math.cos(t) * 0.5, Math.sin(t) * 0.5], [0, 0]];
      this.quad(q(a, white, 0), q(a, white * 0.45, 0.5), q(b, white * 0.45, 0.5), q(b, white, 0)); this.quad(q(a, white * 0.45, 0.5), q(a, 0.02, 1), q(b, 0.02, 1), q(b, white * 0.45, 0.5)); } return this;
  }
  /* a sheet over a lip at x, z `half` either side of `cz`, thrown east as it drops from y1 to y0 */
  fall(x, cz, half, y1, y0, thrown = 1, warm = 0) {
    const what = half > 5 ? 1.25 : 1;
    const n = 7, m = Math.max(1, Math.round(half / 1.5)), H = y1 - y0, at = (i, j) => { const t = i / n, w = -half + 2 * half * j / m; return [x + thrown * t, y1 - H * t * t, cz + w * (1 - 0.05 * t), [what, 0.15 + 0.85 * t * t, warm * (0.35 + 0.65 * t)], [H * t * t, 0], [w, j / m]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); return this;
  }
  /* mist at a fall's foot: two upright sheets across it, its height `h` */
  mist(x, cz, half, y, h) {
    for (const [o, k] of [[-0.25, 1], [0.7, 0.7]]) { const n = 4, W = half + 0.7, q = (j, t) => { const w = -W + 2 * W * j / n; return [x + o + t * 0.35, y + h * k * t, cz + w, [3, j === 0 || j === n ? 0 : 1, 0], [0, 0], [w + o * 5, t]]; }; for (let j = 0; j < n; j++) this.quad(q(j, 0), q(j + 1, 0), q(j + 1, 1), q(j, 1)); } return this;
  }
  /* the skirt that falls all round a fountain's bowl */
  skirt(x, z, r0, r1, y1, y0, seg = 18) { for (let i = 0; i < seg; i++) for (let k = 0; k < 3; k++) { const q = (s, t) => { const a = s / seg * Math.PI * 2, r = r0 + (r1 - r0) * t; return [x + Math.cos(a) * r, y1 - (y1 - y0) * t * t, z + Math.sin(a) * r, [1, 0.25 + 0.5 * t, 0.3], [(y1 - y0) * t * t, 0], [s * r0 * 6.28 / seg, 0.5]]; }; this.quad(q(i, k / 3), q(i + 1, k / 3), q(i + 1, (k + 1) / 3), q(i, (k + 1) / 3)); } return this; }
  /* lantern light on level ground */
  glow(x, y, z, r) { const q = (a, b) => [x + a * r, y, z + b * r, [2, 0, 0], [0, 0], [a, b]]; return this.quad(q(-1, -1), q(-1, 1), q(1, 1), q(1, -1)); }
  mesh(name) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('aHow', f(this.h, 3)); g.setAttribute('aRun', f(this.r, 2)); g.setAttribute('uv', f(this.u, 2)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material()); m.name = name; m.renderOrder = 6; m.matrixAutoUpdate = false; return m;
  }
}
