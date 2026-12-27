/* global THREE */
// How two of the four new powers look (Session 3699; game/mixfour.js): a body gone to water, and a burst of daylight under the feet.
// On the test link `schools-mix` alone. Nothing here decides anything.
import { G } from '../game/ctx.js';
import { TIME, NOISE } from './schoolbits.js';
import { Looks } from './schoolfx.js';
import { damp } from '../core/util.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a, TAU = Math.PI * 2;
let body = null, src = null, k = 0;
const water = () => {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }), u = { uT: TIME, uK: { value: 0 }, uHit: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uT, uK, uHit;').replace('#include <project_vertex>', 'transformed.x += sin(uT * 13.0 + transformed.y * 7.0) * (0.035 + 0.09 * uHit) * uK; transformed.z += cos(uT * 11.0 + transformed.y * 6.0) * (0.035 + 0.09 * uHit) * uK;\n#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uT, uK, uHit;\n' + NOISE).replace('#include <opaque_fragment>', `#include <opaque_fragment>
      vec3 nn = normalize(cross(dFdx(vWp), dFdy(vWp)) + vec3(1e-6)); float rim = pow(clamp(1.0 - abs(dot(nn, normalize(cameraPosition - vWp))), 0.0, 1.0), 1.6);
      float n = fb(vec2((vWp.x + vWp.z) * 5.0, vWp.y * 1.6 + uT * 2.6)), f = smoothstep(0.48, 0.7, n), lit = clamp(nn.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 deep = mix(vec3(0.004, 0.022, 0.036), vec3(0.02, 0.085, 0.115), lit); gl_FragColor = vec4(mix(deep, vec3(0.42, 0.55, 0.6), clamp(rim * rim * 0.6 + f * 0.6 + uHit * 0.35, 0.0, 1.0)), clamp(0.42 + 0.45 * rim + 0.4 * f, 0.0, 0.93));`);
  };
  m.customProgramCacheKey = () => 'sch:water'; m.userData.u = u; return m;
};
export function drawWater(p, w, dt) {
  if (!w) { if (body && body.visible) { body.visible = false; p.rig.root.visible = true; splash(p, 16); } return; }
  const mesh = p.rig.mesh; if (!body || src !== mesh) { if (body) { body.parent?.remove(body); body.material.dispose(); } src = mesh; body = new THREE.SkinnedMesh(mesh.geometry, water()); body.bind(mesh.skeleton, mesh.bindMatrix.clone()); body.frustumCulled = false; body.renderOrder = 4; body.matrixAutoUpdate = false; body.visible = false; G.scene.add(body); }
  if (!body.visible) { body.visible = true; splash(p, 22); k = 0; } mesh.updateWorldMatrix(true, false); body.matrix.copy(mesh.matrixWorld); body.matrixWorldNeedsUpdate = true; p.rig.root.visible = false;
  k = damp(k, 1, 18, dt); w.hitK = damp(w.hitK, 0, 5, dt); const u = body.material.userData.u; u.uK.value = k; u.uHit.value = w.hitK;
  if (dt > 0 && G.fx) for (let i = 0; i < 2; i++) G.fx.soft.emit(p.pos.x + rnd(0.25), p.pos.y + 0.3 + Math.random() * 1.4, p.pos.z + rnd(0.25), rnd(0.4), -0.4, rnd(0.4), 0.4, 0.03, 0.6, 0.76, 0.84, 0.45, 9, 0.6, 0.12);
}
function splash(p, n) { if (!G.fx) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1 + Math.random() * 2.2; G.fx.soft.emit(p.pos.x + Math.cos(a) * 0.2, p.pos.y + 0.2 + Math.random() * 1.3, p.pos.z + Math.sin(a) * 0.2, Math.cos(a) * v, 1 + Math.random() * 1.6, Math.sin(a) * v, 0.5 + Math.random() * 0.3, 0.05, 0.64, 0.78, 0.85, 0.5, 9, 0.6, 0.2); } }
export function noWater() { if (body) body.visible = false; }

/* daylight, from the ground up: the flash, a ring of it going out over the ground, and rays that stand for a moment */
export function daybreak(x, y, z, r) {
  Looks.flash(x, y + 0.4, z, r); if (!G.fx) return; /* the game's own ring (`Fx.ring`) without its dust */ const m = new THREE.Mesh(G.fx.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.material.color.multiplyScalar(2.2); m.position.set(x, y + 0.12, z); G.fx.scene.add(m); G.fx.rings.push({ m, t: 0, r, dur: 0.5 }); Looks.lampAt(x, y + 1, z); Looks.burning = G.t + 0.4; const g = G.fx.glow;
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + rnd(0.1), c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 5; j++) { const v = r * (0.7 + j * 0.45); g.emit(x + c * 0.4, y + 0.15, z + s * 0.4, c * v, 0.3 + j * 0.25, s * v, 0.35 + Math.random() * 0.15, 0.1, 2.8, 2.3, 1.2, 1, 0, 2.6, -0.2); } }
  for (let i = 0; i < 40; i++) g.emit(x + rnd(0.5), y + Math.random() * 0.4, z + rnd(0.5), rnd(0.5), 5 + Math.random() * 7, rnd(0.5), 0.5 + Math.random() * 0.4, 0.08, 2.8, 2.4, 1.4, 1, 6, 1.4, -0.08);
}
