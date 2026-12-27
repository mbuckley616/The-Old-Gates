/* global THREE */
/* Ironhaven by night: the lights near the lake, seen in it (Session 3567). Only `ironhaven-lamps.js` calls this.
   A light over moving water is seen as a broken streak that runs toward whoever looks. Each is one card laid on the
   lake where its reflection falls for the eye that is drawing (worked out in the vertex shader), long toward the eye
   and broken by the ripples; the land and the quays hide what falls on them. One draw for all, none by day */
import { U, HEAD } from '../render/shared.js';
import { tideAt } from './ironhaven.js';

/* rows: { x, y, z, k: how bright, w: how wide, red: 0 a lamp to 1 a fire, t: when it is lit } */
/* `level`: another water's height, where it is not this lake's; `most`: how wide a streak may grow with distance, where lamps are many and seen from far (Session 3735) */
export function lake(rows, hour, level = null, most = 99) {
  const P = [], A = [], B = [], I = [];
  rows.forEach((l) => { const b = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(l.x, l.y, l.z); A.push(u, v, l.w, l.k); B.push(l.red, l.t); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I);
  const own = { uLake: { value: 215 }, uMost: { value: most }, uNight: U.uNight, noiseTex: U.noiseTex }; for (const k of ['uTime', 'uSunDir', 'uSunColor', 'uSkyColor', 'uWind', 'uCorrupt', 'uPlayer', 'uLift', 'uWet', 'uRain', 'uCloud', 'uHigh', 'uRust', 'uHeath', 'uTown', 'uFogDensity']) own[k] = U[k];
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: own, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: /* glsl */`uniform float uLake, uNight, uMost; attribute vec4 aA; attribute vec2 aB; varying vec2 vAt; varying vec3 vW; varying vec4 vK;
      void main() {
        vec2 to = cameraPosition.xz - position.xz; float D = max(length(to), 0.1), h = position.y - uLake, H = max(cameraPosition.y - uLake, 0.3); vec2 dir = to / D, side = vec2(-dir.y, dir.x);
        float s = D * h / (h + H), e = D - s;                               /* where the mirror of it lies, and how far that is from the eye */
        float run = clamp(e * 0.38, 1.0, 60.0), wide = aA.z * min(0.5 + e * 0.011, uMost);   /* the ripples draw it out toward the eye more the lower one looks */
        vec2 q = position.xz + dir * (s + aA.y * run) + side * aA.x * wide;
        vW = vec3(q.x, uLake + 0.1, q.y); vAt = aA.xy; float lit = aB.y < 0.0 ? smoothstep(0.0, 0.5, uNight) : smoothstep(aB.y, aB.y + 0.035, uNight);
        vK = vec4(aA.w * lit, aB.x, e, H / max(e, 0.1)); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: /* glsl */`${HEAD}
      uniform sampler2D noiseTex; uniform float uFogDensity; varying vec2 vAt; varying vec3 vW; varying vec4 vK;
      void main() {
        float n = texture2D(noiseTex, vW.xz * vec2(0.09, 0.09) + uTime * vec2(0.012, 0.02)).r, n2 = texture2D(noiseTex, vW.xz * 0.31 - uTime * vec2(0.03, 0.021)).g;
        float x = vAt.x + (n - 0.5) * 1.1, core = exp(-x * x * 7.0), y = 1.0 - vAt.y * vAt.y;
        float broken = smoothstep(0.42, 0.7, n * 0.5 + n2 * 0.62), far = smoothstep(60.0, 260.0, vK.z);   /* far off the breaks are too small to see */
        float a = core * y * y * mix(broken * 1.5, 0.62, far) * (1.0 - vAt.x * vAt.x);
        a *= mix(1.0, 0.3, smoothstep(0.1, 0.8, vK.w)) * exp(-vK.z * uFogDensity * 0.6) * (1.0 - 0.5 * uRain);   /* looked straight down on, water gives back little */
        gl_FragColor = vec4(mix(vec3(1.0, 0.6, 0.27), vec3(1.0, 0.36, 0.08), vK.y) * a * vK.x, 1.0);
      }`,
  }));
  m.name = 'ironhaven:lamps:lake'; m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false;
  m.onBeforeRender = () => { own.uLake.value = level === null ? tideAt(hour()) : level; };
  return m;
}
