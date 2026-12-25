/* global THREE */
/* Ironhaven, piece 6: lamplight on the ground (Session 3554). The game's lamps are drawn and have a halo, and light
   nothing: no real light is spent on them. Under each of Low Town's lies a flat square that brightens, warm, whatever
   paving is already drawn beneath it (it multiplies, so the setts show in the light), by how dark it is (`uNight`), and
   is nothing by day. One mesh and one draw call for the whole district, two triangles a lamp.
   A lamp may say how far it reaches (`r`), and `on`: [y, x0, x1, z0, z1], a level floor its light lies on and ends at */
import { U } from '../render/shared.js';
import { cityY } from './ironhaven.js';

export function pools(lamps) {
  const p = [], l = [], c = [], up = 0.13;
  for (const q of lamps) { const r = q.r || (q.big ? 8.5 : 6), o = q.on; let x0 = q.x - r, x1 = q.x + r, z0 = q.z - r, z1 = q.z + r; if (o) { x0 = Math.max(x0, o[1]); x1 = Math.min(x1, o[2]); z0 = Math.max(z0, o[3]); z1 = Math.min(z1, o[4]); }
    const V = (x, z) => { p.push(x, o ? o[0] + 0.03 : cityY(x, z) + up, z); l.push((x - q.x) / r, (z - q.z) / r); }; V(x0, z1); V(x1, z1); V(x1, z0); V(x0, z1); V(x1, z0); V(x0, z0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(l, 2)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uNight: U.uNight }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute vec2 aAt; varying vec2 vAt; void main(){ vAt = aAt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uNight; varying vec2 vAt; void main(){ float k = max(0.0, 1.0 - dot(vAt, vAt)); gl_FragColor = vec4(vec3(1.0, 0.5, 0.17) * k * k * 34.0 * smoothstep(0.1, 0.6, uNight), 1.0); }' }));
  m.name = 'ironhaven:lowtown:glow'; m.matrixAutoUpdate = false; m.onBeforeRender = () => {}; m.renderOrder = 2; return m;
}
