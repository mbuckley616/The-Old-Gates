/* global THREE */
/* The air of the burned village (world/burned.js; Session 3687): ash coming down, the embers that breathe in its beams, and the
   smoke that stands over it, which is what is seen of it from the hills. The smoke that lies in its square is the fog's own
   (`lowSmoke`, render/shared.js) */
import { U, HEAD, FOG } from '../render/shared.js';
import { G } from '../game/ctx.js';
import { heightAt } from '../world/land.js';

const ASH = 520, BOX = [34, 13, 34];
/* [x, z, how tall, how wide at its foot, how thick] */
const COLUMNS = [[-61, 178, 150, 2.6, 1.0], [-14.5, 127, 130, 2.1, 0.95], [-28, 188, 90, 1.4, 0.7], [-106, 142, 70, 1.2, 0.55], [-45, 218, 80, 1.4, 0.55]];
const uni = (o) => ({ ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), ...o });
export class Air {
  constructor(E) {
    const g = this.group = new THREE.Group(); g.name = 'burned:air'; this.u = { uK: { value: 0 }, uEye: { value: new THREE.Vector3() } };
    { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(E.p, 3)); b.setAttribute('aE', new THREE.Float32BufferAttribute(E.a, 3)); b.computeBoundingSphere();
      const m = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: uni({}), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'attribute vec3 aE; varying vec3 vE; varying vec3 vW; void main(){ vE = aE; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
        fragmentShader: HEAD + 'uniform sampler2D noiseTex; varying vec3 vE; varying vec3 vW; void main(){ float n = texture2D(noiseTex, vE.xy * vec2(0.11, 0.05) + vE.z * 0.37).b, breath = 0.5 + 0.5 * sin(uTime * (0.55 + 0.5 * fract(vE.z)) + vE.z * 6.0), e = smoothstep(1.0, 0.35, length(vE.xy)); float a = e * smoothstep(0.42 - 0.2 * breath, 0.8, n); gl_FragColor = vec4(mix(vec3(0.7, 0.045, 0.004), vec3(1.6, 0.42, 0.05), a * breath) * a * (0.25 + 0.95 * breath) * (1.0 + 1.6 * smoothstep(0.5, 0.05, dot(uSunColor, vec3(0.33)))) * smoothstep(95.0, 30.0, distance(vW, cameraPosition)), 1.0); }' }));
      m.name = 'burned:embers'; m.renderOrder = 3; g.add(m); }
    { const b = new THREE.InstancedBufferGeometry(), q = [], id = []; for (let i = 0; i < ASH; i++) id.push(Math.random(), Math.random(), Math.random(), Math.random()); q.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0); b.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); b.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(id), 4)); b.instanceCount = ASH;
      const m = this.ash = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: uni({ ...this.u }), transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: HEAD + `attribute vec4 aI; uniform vec3 uEye; varying float vA; varying vec2 vQ; varying float vT; void main(){ vec3 B = vec3(${BOX.map((v) => v.toFixed(1)).join(',')}); vec3 o = aI.xyz * B; o.y -= uTime * (0.32 + 0.3 * aI.w); o.x += uTime * 0.35 * uWind.x + sin(uTime * 0.7 + aI.w * 40.0) * 0.45; o.z += uTime * 0.35 * uWind.y + cos(uTime * 0.6 + aI.x * 30.0) * 0.45;
          vec3 p = mod(o - uEye + B * 0.5, B) - B * 0.5; vec3 e = abs(p) / (B * 0.5); vA = smoothstep(1.0, 0.7, max(e.x, max(e.y, e.z))) * smoothstep(0.7, 2.2, length(p)); float a = uTime * (0.8 + aI.x) + aI.y * 6.3, s = 0.008 + 0.017 * aI.w * aI.w; vec2 c = position.xy; vQ = c; c = vec2(c.x * cos(a) - c.y * sin(a), (c.x * sin(a) + c.y * cos(a)) * (0.35 + 0.65 * abs(sin(a * 1.3)))); vT = aI.z; vec4 v = viewMatrix * vec4(p + uEye, 1.0); v.xy += c * s; gl_Position = projectionMatrix * v; }`,
        fragmentShader: HEAD + 'uniform float uK; varying float vA; varying vec2 vQ; varying float vT; void main(){ float r = length(vQ); if (r > 0.95) discard; vec3 c = mix(vec3(0.05), vec3(0.42, 0.40, 0.38), vT) * (0.35 + 0.4 * dot(uSunColor, vec3(0.33)) * 0.4 + 0.5 * dot(uSkyColor, vec3(0.33))); gl_FragColor = vec4(c, vA * uK * 0.85); }' }));
      m.name = 'burned:ash'; m.frustumCulled = false; m.renderOrder = 6; g.add(m); }
    { const p = [], a = [], c = []; for (const [x, z, tall, wide, k] of COLUMNS) { const y = heightAt(x, z) + 1.6, n = 14; for (let i = 0; i < n; i++) { const V = (s, u) => { p.push(x, y, z); a.push(s, u, tall); c.push(wide, k, x * 0.37 + z * 0.13); }; const u0 = i / n, u1 = (i + 1) / n; V(-1, u0); V(1, u0); V(1, u1); V(-1, u0); V(1, u1); V(-1, u1); } }
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('aS', new THREE.Float32BufferAttribute(a, 3)); b.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3));
      const m = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: uni({}), transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: HEAD + 'attribute vec3 aS; attribute vec3 aC; varying vec3 vS; varying vec3 vC; varying vec3 vW; void main(){ float u = aS.y; vec3 p = position; float lean = u * u * 0.55 + u * 0.12; p.xz += normalize(uWind.xy + 1e-4) * aS.z * lean; p.y += aS.z * u; p.x += sin(u * 9.0 + aC.z - uTime * 0.12) * u * 5.0; p.z += cos(u * 7.0 + aC.z * 2.0 - uTime * 0.1) * u * 4.0; vec3 to = p - cameraPosition; vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), to + vec3(1e-3))); p += side * aS.x * aC.x * (1.0 + 7.5 * pow(u, 0.8)); vS = aS; vC = aC; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
        fragmentShader: HEAD + FOG + 'uniform sampler2D noiseTex; varying vec3 vS; varying vec3 vC; varying vec3 vW; void main(){ float u = vS.y, t = uTime * 0.012; vec2 q = vec2(vS.x * (0.1 + 0.22 * u) + vC.z, u * vS.z * 0.011 - t * 1.6); float n = texture2D(noiseTex, q).r * 0.6 + texture2D(noiseTex, q * 2.7 - vec2(0.0, t * 2.0)).g * 0.4; float e = max(1.0 - abs(vS.x), 0.0); float a = smoothstep(0.0, 0.75, e) * smoothstep(0.1, 0.62, n + 0.25 * e - 0.1 * u) * smoothstep(0.0, 0.05, u) * pow(max(1.0 - u, 0.0), 0.8) * vC.y; a *= mix(0.45, 1.0, smoothstep(8.0, 60.0, distance(vW, cameraPosition))); float day = dot(uSunColor, vec3(0.33)) * 0.3 + dot(uSkyColor, vec3(0.33)); vec3 c = mix(vec3(0.07, 0.06, 0.052), vec3(0.23, 0.195, 0.16), n) * (0.1 + 0.7 * day) + vec3(0.5, 0.13, 0.02) * n * exp(-u * vS.z / 7.0) * smoothstep(0.6, 0.05, day); gl_FragColor = vec4(applyFog(c, vW), a); }' }));
      m.name = 'burned:columns'; m.frustumCulled = false; m.renderOrder = 5; g.add(m); }
    g.traverse((o) => { o.matrixAutoUpdate = false; });
  }
  update(dt, camera, k) { this.u.uK.value = k; this.u.uEye.value.copy(camera.position); this.ash.visible = k > 0.02; }
}
