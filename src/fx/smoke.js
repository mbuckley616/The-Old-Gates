/* global THREE */
/* Smoke from a chimney or a fire (Session 3767): one ribbon to each, turned to the eye, leant on the wind and torn by it as it climbs.
   All that a place has are one draw. It was discs, some thirty to a chimney lying over one another, and by day they added up to a white
   cone; a ribbon is one layer, so the sky and the hills show through all of it, and it costs a card what one thin sheet does.
   A row of `G.fx.smokes` is { x, y, z, zone, k: how much }, and, each optional: `dark` (0 a hearth of dry wood, 1 a coal furnace),
   `tall` and `wide` in metres, if `k` would not say them right. One that stands over a fire is lit by it from under, by night above all.
   (`mist`, the spray at a waterfall's foot, is not smoke: fx/fx.js still makes it of soft discs.) */
import { G } from '../game/ctx.js';
import { U, HEAD, FOG } from '../render/shared.js';

export const SMOKE = { most: 64, far: 900, tall: 20, wide: 2.6, every: 0.4 };
const SEG = 14;
const VERT = /* glsl */`${HEAD}
attribute vec4 aBase; attribute vec4 aSize; uniform float uOpen;
varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark; varying float vFire; varying float vH; varying float vWide; varying float vK; varying float vSun;
vec3 centre(float s, float tall) {
  float h = s * tall; vec2 w = uWind.xy * (0.35 + 0.65 * uWind.z) * uOpen; float drift = pow(s, 1.45) * tall * 0.6;
  vec3 P = aBase.xyz + vec3(w.x * drift, h * (1.0 - 0.18 * s), w.y * drift); float ph = uTime * (0.36 + 0.18 * aBase.w) + aBase.w * 6.283, k = aSize.y * 0.55;
  P.x += sin(h * 0.55 / aSize.y - ph) * k * s; P.z += cos(h * 0.43 / aSize.y - ph * 0.8) * k * s; return P;
}
void main() {
  float s = position.y, tall = aSize.x * (1.0 - 0.35 * uRain * uOpen); vec3 P = centre(s, tall), A = centre(1.0, tall) - aBase.xyz;
  /* one way to face for the whole plume: turned a point at a time, a bend would lay it over itself */
  vec3 across = cross(normalize(A), normalize(cameraPosition - aBase.xyz - A * 0.4)), side = normalize(across + vec3(1e-5, 0.0, 0.0));
  vWide = aSize.y * (0.17 + 0.83 * pow(s, 0.8)); P += side * position.x * vWide;
  float d = distance(cameraPosition, P);
  vK = smoothstep(0.1, 0.35, length(across)) * smoothstep(0.8, 3.0, d) * (1.0 - smoothstep(${(SMOKE.far * 0.6).toFixed(1)}, ${SMOKE.far.toFixed(1)}, d));
  vSun = dot(side * position.x, uSunDir); vUV = vec2(position.x, s); vH = s * tall; vSeed = aBase.w; vW = P; vDark = aSize.z; vFire = aSize.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const FRAG = /* glsl */`${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform float uNight; uniform float uOpen;
varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark; varying float vFire; varying float vH; varying float vWide; varying float vK; varying float vSun;
void main() {
  float v = vUV.y; vec2 q = vec2(vUV.x * vWide + vSeed * 37.0, vH);
  float n = texture2D(noiseTex, q * vec2(0.075, 0.045) - vec2(0.0, uTime * 0.045)).r, n2 = texture2D(noiseTex, q * vec2(0.21, 0.14) - vec2(uTime * 0.01, uTime * 0.16)).g;
  float body = max(1.0 - vUV.x * vUV.x, 0.0), torn = body * (0.62 + (0.35 + 1.1 * v) * (n - 0.42) + (0.35 + 0.9 * v) * (n2 - 0.42));
  float a = smoothstep(0.02 + 0.3 * v, 0.5 + 0.34 * v, torn) * smoothstep(0.0, 0.018, v) * pow(max(1.0 - v, 0.0), 1.25);
  a *= (1.0 + 0.5 * exp(-vH * 0.5)) * vK * mix(0.62, 0.82, vDark) * mix(1.0, 0.4, uNight) * (1.0 - 0.45 * uRain * uOpen); if (a < 0.004) discard;
  vec3 lit = min(0.25 * uSunColor * (0.8 + 0.6 * vSun) + 1.2 * uSkyColor + 0.02, vec3(1.15));
  vec3 c = mix(mix(vec3(0.33, 0.315, 0.3), vec3(0.5, 0.5, 0.51), smoothstep(0.0, 0.45, v)), vec3(0.13, 0.125, 0.12), vDark) * (0.82 + 0.36 * n2) * lit;
  c = applyFog(c, vW) + vec3(1.0, 0.34, 0.08) * vFire * exp(-vH * 0.75) * mix(0.1, 0.42, uNight) * (0.5 + n2);   /* the fire under it */
  gl_FragColor = vec4(c, a);
}`;

export class Smoke {
  constructor(scene) {
    const p = [], ix = [], g = this.geo = new THREE.InstancedBufferGeometry();
    for (let i = 0; i <= SEG; i++) p.push(-1, i / SEG, 0, 1, i / SEG, 0);
    for (let i = 0; i < SEG; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.instanceCount = 0;
    this.base = new THREE.InstancedBufferAttribute(new Float32Array(SMOKE.most * 4), 4); this.size = new THREE.InstancedBufferAttribute(new Float32Array(SMOKE.most * 4), 4);
    g.setAttribute('aBase', this.base); g.setAttribute('aSize', this.size);
    this.open = { value: 1 }; this.t = 0; this.zone = null;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uOpen: this.open }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.name = 'smoke'; m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.visible = false; scene.add(m);
  }
  /* which smoke there is to draw: the nearest of the zone's, the furthest first, looked up again a few times a second (a row may be put
     out, or its zone taken from it: world/burned.js) */
  update(dt, cam, rows, fires) {
    if ((this.t -= dt) > 0 && this.zone === G.zone) return; this.t = SMOKE.every; this.zone = G.zone;
    const c = cam.position, L = [];
    for (const s of rows) { if (s.mist || s.zone !== G.zone) continue; const d = Math.hypot(s.x - c.x, s.z - c.z); if (d < SMOKE.far) L.push([d, s]); }
    L.sort((a, b) => a[0] - b[0]); if (L.length > SMOKE.most) L.length = SMOKE.most; L.reverse();
    L.forEach(([, s], i) => {
      const r = Math.sqrt(s.k || 1), fire = fires.some((f) => !f.torch && !f.ring && f.zone === s.zone && Math.abs(f.x - s.x) < 1.6 && Math.abs(f.z - s.z) < 1.6 && s.y - f.y > -0.6 && s.y - f.y < 2.5);
      this.base.setXYZW(i, s.x, s.y - (fire ? 0 : 0.25), s.z, Math.abs(Math.sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453) % 1 /* (no two alike, however near) */);
      this.size.setXYZW(i, s.tall || SMOKE.tall * r * (fire ? 0.6 : 1), s.wide || SMOKE.wide * r, s.dark || 0, fire ? 1 : 0);
    });
    this.base.needsUpdate = this.size.needsUpdate = true; this.geo.instanceCount = L.length; this.mesh.visible = L.length > 0; this.open.value = G.Zones[G.zone].open ? 1 : 0;
  }
}
