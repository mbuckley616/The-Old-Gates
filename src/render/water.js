/* global THREE */
// One sheet of water at sea level. Its depth comes from the land's height texture, so shallows, foam and colour need no depth pass.
import { U, HEAD, FOG } from './shared.js';

const VERT = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D heightTex; uniform sampler2D noiseTex; uniform vec3 uZenith; uniform vec3 uHorizon;
varying vec3 vW;
void main(){
  vec2 xz = vW.xz, huv = landUV(xz);
  float inb = step(0.0, huv.x) * step(huv.x, 1.0) * step(0.0, huv.y) * step(huv.y, 1.0);
  float ground = mix(-24.0, texture2D(heightTex, huv).r, inb);
  if (ground > 0.06) discard;
  float depth = max(-ground, 0.0);
  vec3 a = texture2D(noiseTex, xz * 0.043 + uTime * vec2(0.011, 0.017)).rgb;
  vec3 b = texture2D(noiseTex, xz * 0.127 - uTime * vec2(0.02, 0.008)).rgb;
  vec3 c = texture2D(noiseTex, xz * 0.41 + uTime * vec2(-0.03, 0.025)).rgb;
  vec2 dn = (a.rg - 0.5) * 0.9 + (b.gb - 0.5) * 0.6 + (c.rb - 0.5) * 0.35;
  float dist = length(vW - cameraPosition);
  // rain (render/weather.js): rings spreading where drops land, near the eye only
  if (uRain > 0.0 && dist < 60.0) {
    for (int k = 0; k < 2; k++) {
      vec2 q = xz * (k == 0 ? 1.7 : 2.9) + float(k) * 0.37, cell = floor(q), f = fract(q) - 0.5;
      float ph = fract(sin(dot(cell, vec2(12.9898, 78.233)) + float(k) * 3.1) * 43758.5453);
      vec2 jit = (vec2(fract(ph * 17.3), fract(ph * 31.7)) - 0.5) * 0.5; f -= jit;
      float r = fract(uTime * 1.1 + ph), l = length(f);
      float w = sin(clamp((l - r * 0.42) * 40.0, -3.1416, 3.1416)) * smoothstep(0.06, 0.0, abs(l - r * 0.42)) * (1.0 - r);
      dn += (f / max(l, 1e-3)) * w * 0.9 * uRain * smoothstep(60.0, 20.0, dist);
    }
  }
  vec3 N = normalize(vec3(dn.x, 2.2 + dist * 0.01, dn.y));
  vec3 V = normalize(cameraPosition - vW);
  float fres = 0.025 + 0.975 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec3 sky = mix(uHorizon, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.45));
  vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28;
  vec3 body = mix(vec3(0.09, 0.34, 0.3), vec3(0.012, 0.075, 0.14), 1.0 - exp(-depth * 0.5)) * lit;
  // under cloud the water loses its blue and goes the grey-green of the sky over it (render/weather.js)
  body = mix(body, vec3(dot(body, vec3(0.3, 0.55, 0.15))) * vec3(0.85, 1.0, 0.98), uCloud * 0.55) * (1.0 - uCloud * 0.3);
  vec3 col = mix(body, sky, fres);
  col += uSunColor * pow(max(dot(R, uSunDir), 0.0), 180.0) * 1.6;
  float fn = texture2D(noiseTex, xz * 0.31 + uTime * vec2(0.02, -0.014)).a;
  float foam = smoothstep(0.42, 0.0, depth + fn * 0.42 - 0.2 + 0.06 * sin(uTime * 1.4 + xz.x * 0.5 + xz.y * 0.3));
  col = mix(col, vec3(0.82, 0.88, 0.9) * lit, foam * 0.7);
  float alpha = clamp(0.3 + depth * 1.1 + fres + foam * 0.5, 0.0, 1.0);
  gl_FragColor = vec4(applyFog(col, vW), alpha);
}`;

export class Water {
  constructor(scene, sky) {
    const u = { uZenith: sky.mat.uniforms.uZenith, uHorizon: sky.mat.uniforms.uHorizon };
    for (const k in U) u[k] = U[k];
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false });
    const g = new THREE.PlaneGeometry(16000, 16000, 1, 1); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    scene.add(this.mesh);
  }
}
