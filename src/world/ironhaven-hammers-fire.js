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
      attribute vec4 aBase; attribute vec3 aSize; varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark; varying float vHot; varying float vTall; varying float vAlong;
      vec3 centre(float s) { float h = s * aSize.x; vec2 w = uWind.xy * (0.3 + 0.7 * uWind.z); float drift = pow(s, 1.6) * aSize.x * 0.6; vec3 P = aBase.xyz + vec3(w.x * drift, h * (1.0 - 0.25 * s), w.y * drift);
        float ph = uTime * 0.3 + aBase.w * 6.283, k = aSize.y * 0.5; P.x += sin(h * 0.11 - ph) * k * s; P.z += cos(h * 0.09 - ph * 0.8) * k * s; return P; }
      void main() { float s = position.y; vec3 P = centre(s), A = centre(1.0) - aBase.xyz, across = cross(normalize(A), normalize(cameraPosition - aBase.xyz - A * 0.5)), side = normalize(across);
        /* one way to face for the whole plume (Session 3555): turned a point at a time, a bend laid its wide lengths over one another, and where two lay the smoke was drawn twice, a dark wedge with straight edges on the sky from the Keep's wall */
        vAlong = smoothstep(0.12, 0.4, length(across));
        P += side * position.x * aSize.y * (0.26 + 0.9 * pow(s, 0.7)); vUV = vec2(position.x, s); vSeed = aBase.w; vW = P; vDark = aSize.z; vHot = position.z; vTall = aSize.x; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`,
    fragmentShader: /* glsl */`${HEAD}
      ${FOG}
      uniform sampler2D noiseTex; uniform float uNight; varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark; varying float vHot; varying float vTall; varying float vAlong;
      void main() {
        float k = vTall / 40.0; float n = texture2D(noiseTex, vec2(vUV.x * 0.2 + vSeed, vUV.y * 0.7 * k - uTime * 0.035)).r, n2 = texture2D(noiseTex, vec2(vUV.x * 0.45 + vSeed * 3.1, vUV.y * 1.7 * k - uTime * 0.075)).g;
        float edge = 1.0 - smoothstep(0.2, 1.0, abs(vUV.x) + (n2 - 0.5) * 0.9); edge *= 1.0 - smoothstep(0.6, 0.98, abs(vUV.x));   /* the noise alone let smoke stand at the ribbon's own side, a straight line on the sky */
        float a = edge * smoothstep(0.0, 0.02, vUV.y) * pow(max(1.0 - vUV.y, 0.0), mix(1.5, 1.05, vDark)) * mix(0.35 + 0.75 * n, 0.6 + 0.8 * n, vDark);
        a *= vAlong * mix(0.34, 0.95, vDark) * mix(1.0, 0.7, uNight) * smoothstep(3.0, 14.0, distance(cameraPosition, vW)); if (a < 0.004) discard;
        vec3 lit = min(0.25 * uSunColor + 1.2 * uSkyColor + 0.03, vec3(1.25));
        vec3 c = mix(vec3(0.42, 0.41, 0.4), vec3(0.085, 0.08, 0.078), vDark) * (0.7 + 0.5 * n2) * lit;
        c = mix(c, applyFog(c, vW), 1.0 - 0.45 * vDark) + vec3(0.55, 0.16, 0.03) * vHot * uNight * pow(max(1.0 - vUV.y, 0.0), 7.0) * (0.5 + n2);
        gl_FragColor = vec4(c, a);
      }` }));
  m.name = 'ironhaven:hammers:smoke'; m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; return m;
}
/* the beds of coals (`coals`, the kit): lumps with red between them, hottest in the middle, dead at the edges. Not lit by
   the sun; brighter at night, when the eye is open to them */
export function coalbed(list) {
  const P = [], C = [], I = []; for (const { nx, nz, P: at } of list) { const b = P.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const q = at(i, j); P.push(q[0], q[1], q[2]); C.push(q[3], q[4], q[5], q[6], q[7]); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } }
  const g = new THREE.BufferGeometry(), B = new THREE.InterleavedBuffer(new Float32Array(C), 5); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(B, 4, 0)); g.setAttribute('aHot', new THREE.InterleavedBufferAttribute(B, 1, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aAt; attribute float aHot; varying vec4 vAt; varying float vHot; varying vec2 vS; void main() { vAt = aAt; vHot = aHot; vS = aAt.xy + position.xz * 0.37; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`${HEAD}
      uniform float uNight; varying vec4 vAt; varying float vHot; varying vec2 vS;
      vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5); }
      void main() {
        vec2 p = vS * 5.5, c = floor(p), f = fract(p), id = c; float d1 = 9.0, d2 = 9.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = g + h2(c + g) * 0.85 - f; float d = length(o); if (d < d1) { d2 = d1; d1 = d; id = c + g; } else if (d < d2) d2 = d; }
        vec2 r = h2(id + 7.3); float gap = 1.0 - smoothstep(0.02, 0.32, d2 - d1);
        vec2 e = min(vAt.xy, vAt.zw - vAt.xy) / (min(vAt.z, vAt.w) * 0.42); float mid = smoothstep(0.0, 1.0, min(e.x, 1.0)) * mix(0.35, 1.0, smoothstep(0.0, 1.0, min(e.y, 1.0)));
        float heat = mid * vHot * (0.18 + 0.62 * r.x * r.x + 0.5 * gap) * (0.88 + 0.12 * sin(uTime * (1.0 + r.y * 2.0) + r.x * 40.0));
        vec3 col = vec3(0.016, 0.009, 0.007) + vec3(0.5, 0.035, 0.004) * smoothstep(0.08, 0.5, heat) + vec3(0.6, 0.2, 0.015) * smoothstep(0.45, 1.0, heat);
        gl_FragColor = vec4(col * mix(1.0, 2.4, uNight), 1.0);
      }` }));
  m.name = 'ironhaven:hammers:coals'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; return m;
}
/* list: { x, y, z, day: how much of it shows by day (then low over its coals, with no bright heart), s: how wide, k: how bright }; ground(x, z) lays a pool under each that is within 4 m of it */
export function glow(list, ground) {
  const P = [], O = [], UV = [], K = [], I = []; const quad = (pts, off, kind, k, ph, day) => { const b = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...pts[i]); O.push(...off[i]); UV.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); K.push(kind, k, ph, day); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  list.forEach((l, i) => {
    const h = l.s / 2, c = [l.x, l.y, l.z]; if (!l.flat) quad([c, c, c, c], [[-h, -h], [h, -h], [h, h], [-h, h]], 0, l.k, i * 0.7, l.day || 0);
    const g = ground ? ground(l.x, l.z) : -1e9; if (l.y - g < 4) { const r = l.pool || l.s * 0.75, q = [[-r, r], [r, r], [r, -r], [-r, -r]].map(([a, b]) => { const x = l.x + a, z = l.z + b; return [x, Math.max(g - 1.5, Math.min(g + 1.5, ground(x, z))) + 0.13, z]; }); quad(q, [[0, 0], [0, 0], [0, 0], [0, 0]], 1, l.k, i * 0.7, l.day || 0); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'uniform float uNight; attribute vec2 aO; attribute vec4 aK; varying vec2 vUv; varying vec4 vK; void main() { vUv = uv; vK = aK; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xy += aO; if (aK.x < 0.5 && aK.w > 0.0) mv.y -= abs(aO.x) * 0.26 * (1.0 - smoothstep(0.1, 0.55, uNight)); if (aK.x < 0.5) mv.xyz *= 1.0 - min(1.2 / max(1.0, -mv.z), 0.2); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uTime, uNight; varying vec2 vUv; varying vec4 vK; void main() { float n = smoothstep(0.1, 0.55, uNight), lit = mix(vK.w, 1.0, n), f = max(0.0, 1.0 - length(vUv * 2.0 - 1.0)), fl = 0.88 + 0.12 * sin(uTime * 5.7 + vK.z * 9.0) * sin(uTime * 2.3 + vK.z); vec3 c = vK.x < 0.5 ? vec3(1.0, 0.4, 0.09) * (f * f * f * 0.32 + pow(f, 9.0) * 0.9 * n) : vec3(1.0, 0.42, 0.12) * f * f * 0.42; gl_FragColor = vec4(c * vK.y * lit * fl, 1.0); }' }));
  m.name = 'ironhaven:hammers:glow'; m.frustumCulled = false; m.renderOrder = 5; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; return m;
}
