/* global THREE */
// How two of the four new powers look (Session 3699; game/mixfour.js): the air parted, and a burst of daylight under the feet. (A body gone to water is fx/waterform.js.)
// On the test link `schools-mix` alone. Nothing here decides anything.
import { G } from '../game/ctx.js';
import { Looks } from './schoolfx.js';
import { Zones } from '../world/collide.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a, TAU = Math.PI * 2;
/* the flash itself: light with no edge. It is brightest at its middle and at the ground, is nothing at its rim, and is gone in a
   quarter of a second; only its outside is drawn, so an eye within it sees clear */
let fl = null;
function flash(x, y, z) {
  if (!fl) { fl = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = position; vV = cameraPosition - w.xyz; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uA; varying vec3 vN, vV; varying float vY; void main(){ float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0); float a = uA * f * f * f * (1.0 - smoothstep(-0.1, 0.95, vY)); gl_FragColor = vec4(vec3(1.5, 1.2, 0.62) * a, 1.0); }' })); fl.frustumCulled = false; fl.renderOrder = 6; }
  if (fl.parent !== G.fx.scene) G.fx.scene.add(fl); fl.position.set(x, y + 0.3, z); fl.t = 0; fl.visible = true;
}
const FLASH = { secs: 0.24, wide: 3.4 };
export function flashing(dt) { if (!fl || !fl.visible) return; fl.t += dt; const u = fl.t / FLASH.secs; if (u >= 1) { fl.visible = false; return; } fl.scale.setScalar(FLASH.wide * (0.45 + 0.55 * Math.sqrt(u))); fl.material.uniforms.uA.value = u < 0.4 ? 1 : Math.pow((1 - u) / 0.6, 2); }
export function noFlash() { if (fl) fl.visible = false; }

/* the air parting along the ground: low streaks and the dust they lift, more of it the way the enemies go */
export function parted(x, y, z, dx, dz) {
  if (!G.fx) return; const g = Zones[G.player.zone].groundAt(x, z, y + 0.5); if (y - g > 1.6 || G.player.wet > 0) return;
  for (let i = 0; i < 44; i++) {
    const back = i % 3 ? -1 : 1, u = rnd(0.95), c = Math.cos(u), s = Math.sin(u), ax = back * dx * c - dz * s, az = back * dz * c + dx * s, d = 0.5 + Math.random() * 0.9, L = (back < 0 ? 3.4 : 2) * (0.6 + Math.random() * 0.7);
    Looks.streaks.add(x + ax * d, g + 0.12 + Math.random() * 0.35, z + az * d, ax * L, 0.12, az * L, 0.3 + Math.random() * 0.2, 0.03, 0.75, 0.1);
    G.fx.soft.emit(x + ax * d, g + 0.1, z + az * d, ax * L * 3.2, 0.5 + Math.random() * 0.7, az * L * 3.2, 0.45 + Math.random() * 0.3, 0.1, 0.5, 0.47, 0.38, 0.34, 0.6, 3, 0.8);
  }
}

/* daylight, from the ground up: the flash, a ring of it going out over the ground, and rays that stand for a moment */
export function daybreak(x, y, z, r) {
  if (!G.fx) return; flash(x, y, z); /* the game's own ring (`Fx.ring`) without its dust */ const m = new THREE.Mesh(G.fx.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.material.color.multiplyScalar(2.2); m.position.set(x, y + 0.12, z); G.fx.scene.add(m); G.fx.rings.push({ m, t: 0, r, dur: 0.5 }); Looks.lampAt(x, y + 1, z); Looks.burning = G.t + 0.4; const g = G.fx.glow;
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + rnd(0.1), c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 5; j++) { const v = r * (0.7 + j * 0.45); g.emit(x + c * 0.4, y + 0.15, z + s * 0.4, c * v, 0.3 + j * 0.25, s * v, 0.35 + Math.random() * 0.15, 0.1, 2.8, 2.3, 1.2, 1, 0, 2.6, -0.2); } }
  for (let i = 0; i < 40; i++) g.emit(x + rnd(0.5), y + Math.random() * 0.4, z + rnd(0.5), rnd(0.5), 5 + Math.random() * 7, rnd(0.5), 0.5 + Math.random() * 0.4, 0.08, 2.8, 2.4, 1.4, 1, 6, 1.4, -0.08);
}
