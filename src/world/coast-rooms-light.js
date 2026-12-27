/* global THREE */
/* The Gilded Coast, piece 20 (Session 3734): how the sun, the sky and the sea come into a room of the capital's.

   `portSurface(n)`   a room's surface (`surface`, ironhaven-rooms-light.js) with two things more. A LEAF is a shutter's half
                      or a casement in a wall, and the sun that falls through one is cut as its louvres or its bars cut it:
                      stripes, worked out where they fall, because the sun's shadow map is six centimetres to a square and a
                      louvre is four. THE SEA'S LIGHT is what a canal throws up on a ceiling: a net of light that never holds still
   `Outlook`          what stands in a window seen from inside: the houses over the way, the water or the street under them and
                      the sky over them, each where it would be from where one stands */
import { surface, DAY } from './ironhaven-rooms-light.js';
import { U } from '../render/shared.js';

const LEAVES = 24, V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
export const PITCH = 0.078;   /* one louvre to the next */
export function portSurface() {
  const more = { uLeafA: { value: V4(LEAVES) }, uLeafB: { value: V4(LEAVES) }, uLeafK: { value: new Float32Array(LEAVES) }, uLeafN: { value: 0 }, uSeaA: { value: new THREE.Vector4(0, 0, 0, 1) }, uSeaK: { value: 0 }, uSeaR: { value: 3 }, uSeaT: U.uTime };
  const m = surface('coast', /* glsl */`
uniform vec4 uLeafA[${LEAVES}]; uniform vec4 uLeafB[${LEAVES}]; uniform float uLeafK[${LEAVES}]; uniform int uLeafN;
vec3 paneTint(vec3 at){
  vec3 d = uSunDir, c = vec3(1.0, 0.96, 0.9);
  for (int i = 0; i < ${LEAVES}; i++) {
    if (i >= uLeafN) break;
    vec4 a = uLeafA[i], b = uLeafB[i]; float dn = d.z * a.z - d.x * a.w; if (abs(dn) < 0.02) continue;
    float t = ((a.y - at.z) * a.z - (a.x - at.x) * a.w) / dn; if (t < 0.03 || t > 16.0) continue;
    vec3 q = at + d * t; float u = dot(q.xz - a.xy, a.zw); if (u < b.x || u > b.y || q.y < b.z || q.y > b.w) continue;
    float soft = 0.004 + t * 0.0046;
    if (uLeafK[i] < 0.5) { float s = min(u - b.x, b.y - u), w = clamp(soft / ${(PITCH * 0.5).toFixed(4)}, 0.05, 0.85), f = abs(fract((q.y - b.z) / ${PITCH}) - 0.5) * 2.0; c *= smoothstep(0.045 - soft, 0.045 + soft, s) * smoothstep(0.52 - w, 0.52 + w, f) * 0.92; }
    else { float g = 0.024, m = min(abs(u - (b.x + b.y) * 0.5), min(u - b.x, b.y - u)), h = (b.w - b.z) / 3.0, v = abs(fract((q.y - b.z) / h + 0.5) - 0.5) * h; c *= mix(0.12, 0.94, smoothstep(g - soft, g + soft, m) * smoothstep(g - soft, g + soft, v)); }
  }
  return c;
}
uniform vec4 uSeaA; uniform float uSeaK; uniform float uSeaR; uniform float uSeaT;
vec3 seaLight(vec3 at, vec3 n){
  float face = max(-n.y, 0.0) + 0.22 * (1.0 - abs(n.y)); if (uSeaK < 0.002 || face < 0.05) return vec3(0.0);
  float far = dot(at.xz - uSeaA.xy, uSeaA.zw); vec2 p = at.xz * 1.9 + vec2(0.0, at.y * 0.8), i = p; float c = 0.0, t = uSeaT * 0.55 + 20.0;
  for (int k = 1; k < 5; k++) { float q = t * (1.0 - 2.6 / float(k + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1.0 / max(length(vec2(p.x / max(abs(sin(i.x + q)), 0.02), p.y / max(abs(cos(i.y + q)), 0.02)) * 0.16), 0.05); }
  c = pow(clamp(c * 0.115, 0.0, 1.7), 1.6);
  return vec3(1.0, 0.95, 0.8) * c * face * uSeaK * exp(-max(far, 0.0) / uSeaR);
}`, more);
  const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('uSkyIn * vLamp.y);', 'uSkyIn * vLamp.y + seaLight(vWPos, normalize(vWN)));').replace('else if (id < 4.5) { float gr = ', 'else if (id < 4.5) { float gr = id > 4.1 ? (abs(nn.y) > 0.6 ? texture2D(noiseTex, vec2(uv.y * 0.2, uv.x * 2.2)).g : texture2D(noiseTex, vec2(uv.y * 2.2, uv.x * 0.16)).g) : '); };
  m.side = THREE.DoubleSide; return m;
}
/* `leaves`: [{ o: [x, z], ax: [x, z], u0, u1, y0, y1, k }] in the room's metres; `k` 0 louvres, 1 a casement's bars */
export function setLeaves(mat, leaves) {
  const u = mat.userData.u, n = Math.min(LEAVES, leaves.length); if (leaves.length > LEAVES) console.error('coast rooms: more shutters than the light can cut', leaves.length);
  for (let i = 0; i < n; i++) { const l = leaves[i]; u.uLeafA.value[i].set(l.o[0], l.o[1], l.ax[0], l.ax[1]); u.uLeafB.value[i].set(l.u0, l.u1, l.y0, l.y1); u.uLeafK.value[i] = l.k; } u.uLeafN.value = n;
}

/* `panes`: [{ x, y, w, h, o, ax, nm (into the room), out: how far off the houses over the way are, low: the height of what lies between, wet }] */
export function outlook(panes, name) {
  const P = [], N = [], W = []; for (const w of panes) { const at = (u, y) => [w.o[0] + w.ax[0] * u, y, w.o[1] + w.ax[1] * u], l = w.x - w.w / 2, r = w.x + w.w / 2, v = [at(l, w.y), at(r, w.y), at(r, w.y + w.h), at(l, w.y + w.h)]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...v[i]); N.push(-w.nm[0], 0, -w.nm[1]); W.push(w.out ?? 14, w.low ?? 0, w.roofs ? 2 : w.wet ? 1 : 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(W, 3));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uSky: { value: DAY.col }, uDir: { value: DAY.dir }, uK: { value: 1 }, uSun: { value: 1 }, uTime: U.uTime },
    vertexShader: 'attribute vec3 aWay; varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normal; vW = aWay; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform vec3 uSky; uniform vec3 uDir; uniform float uK; uniform float uSun; uniform float uTime; varying vec3 vP; varying vec3 vN; varying vec3 vW;
    float h1(float n){ return fract(sin(n * 91.7) * 43758.5); }
    void main(){
      vec3 r = normalize(vP - cameraPosition); float go = max(dot(r, vN), 0.02), t = vW.x / go; vec3 q = vP + r * t, c; float u = dot(q.xz, vec2(-vN.z, vN.x));
      vec3 sky = uSky * mix(vec3(0.95, 0.97, 0.98), vec3(0.42, 0.62, 0.9), clamp(r.y * 1.8, 0.0, 1.0)); float cell = floor(u / 8.3), a = h1(cell + 3.0), top = 8.5 + 6.0 * h1(cell + 17.0), x = fract(u / 8.3);
      if (vW.z > 1.5) {   /* over the roofs: four rows of them, one behind another, tiles under the sky; "low" is the height one looks from */
        c = sky; for (int i = 0; i < 4; i++) { float e = float(i), d = i == 0 ? 46.0 : i == 1 ? 21.0 : i == 2 ? 9.5 : 2.4, s = d / go, wide = i == 3 ? 40.0 : 6.4; vec3 p = vP + r * s; float v = dot(p.xz, vec2(-vN.z, vN.x)) / wide + e * 3.7 + 0.31, k = floor(v), f = abs(fract(v) - 0.5), up = (i == 0 ? 1.4 : i == 1 ? 0.5 : i == 2 ? 0.1 : -0.3) + 1.6 * step(e, 2.5) * (h1(k + e * 13.0) - 0.3), side = step(0.5, h1(k + e * 29.0)), peak = vW.y + up - (i == 3 ? 0.0 : side * f * 2.6 + (1.0 - side) * max(f - 0.36, 0.0) * 7.0), wall = i == 3 ? 0.0 : step(p.y, peak - 1.9 + side * f * 2.0);
          if (p.y < peak) { float row = fract(p.y * (i == 3 ? 9.0 : 3.4)), col = fract(v * wide * 4.5); vec3 tile = mix(vec3(0.6, 0.27, 0.15), vec3(0.5, 0.24, 0.15), h1(k + e * 7.0)) * (0.8 + 0.2 * smoothstep(0.0, 0.5, row)) * (0.88 + 0.12 * smoothstep(0.0, 0.35, abs(col - 0.5))) * (0.93 + 0.12 * h1(floor(p.y * (i == 3 ? 9.0 : 3.4)) + 31.0 * floor(v * wide * 4.5))); c = mix(mix(tile, vec3(0.42, 0.34, 0.25), wall) * (0.4 + 0.5 * uSun), vec3(0.6, 0.66, 0.7), 1.0 - exp(-s * 0.009)) * uSky; } } }
      else if (q.y > top) c = sky;
      else {
        vec3 wall = mix(mix(vec3(0.62, 0.5, 0.33), vec3(0.6, 0.36, 0.22), step(0.4, a)), vec3(0.55, 0.47, 0.37), step(0.75, a)); float lit = 0.42 + 0.75 * uSun * max(-dot(vN, uDir), 0.0);
        vec2 b = vec2(x * 4.0, (q.y - vW.y) / 3.1), f = abs(fract(b) - 0.5); float in_ = step(f.x, 0.14) * step(f.y, 0.24), leaf = step(f.x, 0.3) * step(f.y, 0.24) - in_, night = step(0.72, h1(dot(floor(b), vec2(7.0, 31.0)) + cell));
        float n1 = h1(floor(u * 1.7) + 57.0 * floor(q.y * 1.3)), stain = 0.5 + 0.5 * sin(u * 0.9 + sin(q.y * 1.4) * 1.3 + cell * 5.0); wall *= (0.9 + 0.1 * step(0.03, x)) * (0.93 + 0.05 * n1 + 0.06 * stain) * (0.8 + 0.2 * smoothstep(0.0, 2.2, q.y - vW.y));   /* the house's edge, its plaster, its foot */
        { vec2 k = fract(b) - 0.5; float ledge = step(abs(k.x), 0.2) * step(-0.29, k.y) * step(k.y, -0.24), shade = step(abs(k.x - 0.03), 0.31) * step(-0.36, k.y) * step(k.y, 0.24); wall *= mix(1.0, 0.72, shade * (1.0 - ledge)); wall = mix(wall, vec3(0.66, 0.6, 0.48), ledge); wall *= 1.0 - 0.45 * smoothstep(top - 1.5, top - 0.35, q.y); } wall = mix(wall, mix(vec3(0.05, 0.05, 0.055), vec3(0.16, 0.18, 0.2), step(0.02, abs(fract(b.x) - 0.5)) * step(0.0, 0.1 - fract(b.y) + 0.5)), in_); wall = mix(wall, mix(vec3(0.2, 0.34, 0.42), vec3(0.3, 0.4, 0.3), a) * (0.72 + 0.28 * step(0.45, fract(b.y * 22.0))), leaf); if (q.y > top - 0.35) wall = vec3(0.5, 0.26, 0.16);
        c = mix(wall * lit, vec3(0.6, 0.66, 0.7), 1.0 - exp(-t * 0.006)) * uSky + vec3(1.0, 0.55, 0.2) * in_ * night * 0.7 * (1.0 - uK);
        if (q.y < vW.y) { float s = (vW.y - vP.y) / min(r.y, -0.001); vec3 g = vP + r * s; vec2 w = g.xz; float rip = sin(w.x * 3.1 + uTime * 1.1) * sin(w.y * 2.3 - uTime * 0.8 + w.x) + 0.6 * sin(w.x * 7.0 - w.y * 5.0 + uTime * 1.9);
          c = mix(vec3(0.62, 0.54, 0.42) * uSky * (0.5 + 0.5 * uSun), uSky * (vec3(0.08, 0.26, 0.27) + 0.22 * smoothstep(0.35, 1.3, rip) * (0.3 + uSun)), vW.z); }
      }
      gl_FragColor = vec4(c * 0.9 + vec3(0.002), 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.userData.tick = () => { mat.uniforms.uK.value = DAY.k; mat.uniforms.uSun.value = DAY.sun; }; return m;
}
