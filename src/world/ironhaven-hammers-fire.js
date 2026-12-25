/* global THREE */
/* Ironhaven, piece 7 (Session 3552): the Hammers' smoke and their light after dark. Only `ironhaven-hammers.js` calls this.
   - `smoke`: a ribbon to a chimney, turned to the eye and leant on the wind, all of them one draw (Hearthwick's way of
     it, world/hearthwick.js, taller and darker); the Great Stack's is 120 m long, seen from the Brow, and is lit from
     under by the furnace at night. The particles of fx/fx.js are the smoke close to.
   - `glow`: cards that face the eye, added to the picture, none by day: one at the Stack's mouth and one before each
     fire. And `pools`: the fires' light on the ground before them, flat on it. The numbers are small: they go into bloom */
import { U, HEAD, FOG } from '../render/shared.js';

export function smoke(list) {
  const pos = [], base = [], size = [], idx = [], SEG = 18;
  list.forEach((p, k) => { const v0 = pos.length / 3; for (let i = 0; i <= SEG; i++) for (const s of [-1, 1]) { pos.push(s, i / SEG, p.hot || 0); base.push(p.x, p.y, p.z, (k * 0.37) % 1); size.push(p.tall, p.wide, p.dark || 0); } for (let i = 0; i < SEG; i++) { const a = v0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 4)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`${HEAD}
      attribute vec4 aBase; attribute vec3 aSize; varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark; varying float vHot; varying float vTall;
      vec3 centre(float s) { float h = s * aSize.x; vec2 w = uWind.xy * (0.3 + 0.7 * uWind.z); float drift = pow(s, 1.6) * aSize.x * 0.6; vec3 P = aBase.xyz + vec3(w.x * drift, h * (1.0 - 0.25 * s), w.y * drift);
        float ph = uTime * 0.3 + aBase.w * 6.283, k = aSize.y * 0.5; P.x += sin(h * 0.11 - ph) * k * s; P.z += cos(h * 0.09 - ph * 0.8) * k * s; return P; }
      void main() { float s = position.y; vec3 P = centre(s), Q = centre(s + 0.04), T = normalize(Q - P), side = normalize(cross(T, cameraPosition - P));
        P += side * position.x * aSize.y * (0.26 + 0.9 * pow(s, 0.7)); vUV = vec2(position.x, s); vSeed = aBase.w; vW = P; vDark = aSize.z; vHot = position.z; vTall = aSize.x; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`,
    fragmentShader: /* glsl */`${HEAD}
      ${FOG}
      uniform sampler2D noiseTex; uniform float uNight; varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark; varying float vHot; varying float vTall;
      void main() {
        float k = vTall / 40.0; float n = texture2D(noiseTex, vec2(vUV.x * 0.2 + vSeed, vUV.y * 0.7 * k - uTime * 0.035)).r, n2 = texture2D(noiseTex, vec2(vUV.x * 0.45 + vSeed * 3.1, vUV.y * 1.7 * k - uTime * 0.075)).g;
        float edge = 1.0 - smoothstep(0.2, 1.0, abs(vUV.x) + (n2 - 0.5) * 0.9);
        float a = edge * smoothstep(0.0, 0.02, vUV.y) * pow(1.0 - vUV.y, mix(1.5, 1.05, vDark)) * mix(0.35 + 0.75 * n, 0.6 + 0.8 * n, vDark);
        a *= mix(0.34, 0.95, vDark) * mix(1.0, 0.7, uNight) * smoothstep(3.0, 14.0, distance(cameraPosition, vW)); if (a < 0.004) discard;
        vec3 lit = min(0.25 * uSunColor + 1.2 * uSkyColor + 0.03, vec3(1.25));
        vec3 c = mix(vec3(0.42, 0.41, 0.4), vec3(0.085, 0.08, 0.078), vDark) * (0.7 + 0.5 * n2) * lit;
        c = mix(c, applyFog(c, vW), 1.0 - 0.45 * vDark) + vec3(0.55, 0.16, 0.03) * vHot * uNight * pow(1.0 - vUV.y, 7.0) * (0.5 + n2);
        gl_FragColor = vec4(c, a);
      }` }));
  m.name = 'ironhaven:hammers:smoke'; m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; return m;
}
/* list: { x, y, z, s: how wide, k: how bright }; ground(x, z) lays a pool under each that is within 4 m of it */
export function glow(list, ground) {
  const P = [], O = [], UV = [], K = [], I = []; const quad = (pts, off, kind, k, ph) => { const b = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...pts[i]); O.push(...off[i]); UV.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); K.push(kind, k, ph); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  list.forEach((l, i) => {
    const h = l.s / 2, c = [l.x, l.y, l.z]; if (!l.flat) quad([c, c, c, c], [[-h, -h], [h, -h], [h, h], [-h, h]], 0, l.k, i * 0.7);
    const g = ground ? ground(l.x, l.z) : -1e9; if (l.y - g < 4) { const r = l.pool || l.s * 0.75, q = [[-r, r], [r, r], [r, -r], [-r, -r]].map(([a, b]) => { const x = l.x + a, z = l.z + b; return [x, Math.max(g - 1.5, Math.min(g + 1.5, ground(x, z))) + 0.13, z]; }); quad(q, [[0, 0], [0, 0], [0, 0], [0, 0]], 1, l.k, i * 0.7); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute vec2 aO; attribute vec3 aK; varying vec2 vUv; varying vec3 vK; void main() { vUv = uv; vK = aK; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xy += aO; if (aK.x < 0.5) mv.xyz *= 1.0 - min(1.2 / max(1.0, -mv.z), 0.2); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uTime, uNight; varying vec2 vUv; varying vec3 vK; void main() { float lit = smoothstep(0.1, 0.55, uNight), f = max(0.0, 1.0 - length(vUv * 2.0 - 1.0)), fl = 0.88 + 0.12 * sin(uTime * 5.7 + vK.z * 9.0) * sin(uTime * 2.3 + vK.z); vec3 c = vK.x < 0.5 ? vec3(1.0, 0.4, 0.09) * (f * f * f * 0.32 + pow(f, 9.0) * 0.9) : vec3(1.0, 0.42, 0.12) * f * f * 0.42; gl_FragColor = vec4(c * vK.y * lit * fl, 1.0); }' }));
  m.name = 'ironhaven:hammers:glow'; m.frustumCulled = false; m.renderOrder = 5; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; return m;
}
