/* global THREE */
// How water's jump looks (Session 3682; game/mixed.js): a column of water that stands up out of the ground under your feet and
// carries you, white and broken at the top and falling back in a ring at the foot. On the schools' test links alone. One
// mesh made the first time it is asked for, and drops from the game's own particles. Nothing here decides anything.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { TIME, NOISE } from './schoolbits.js';
import { clamp, damp } from '../core/util.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a, TAU = Math.PI * 2;
let m = null, k = 0; const at = { x: 0, y: 0, z: 0, h: 0 };
function make() {
  const g = new THREE.CylinderGeometry(1, 1, 1, 20, 18, true); g.translate(0, 0.5, 0);
  m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: TIME, uH: { value: 1 }, uK: { value: 0 }, uNight: U.uNight },
    vertexShader: 'varying vec2 vQ; varying float vF; uniform float uT, uH; void main(){ vQ = vec2(uv.x, position.y * uH); float h = position.y, top = (1.0 - h) * uH; float r = 0.34 + 0.75 * exp(-h * uH * 2.2) + 0.3 * exp(-top * 1.8) + 0.05 * sin(uT * 11.0 + h * uH * 3.0 + uv.x * 12.566); vec3 p = vec3(position.x * r, h * uH, position.z * r); p.x += sin(uT * 5.0 + h * uH * 0.9) * 0.07 * min(h * uH, 2.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); vF = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: NOISE + 'varying vec2 vQ; varying float vF; uniform float uT, uK, uH, uNight; void main(){ float a = vQ.x * 6.0; float n = fb(vec2(a * 1.5, vQ.y * 1.1 - uT * 7.0)), n2 = vn(vec2(a * 5.0, vQ.y * 3.0 - uT * 13.0)); float foam = clamp(smoothstep(0.45, 0.8, n) * 0.8 + smoothstep(0.62, 0.95, n2) * 0.6 + exp(-(uH - vQ.y) * 1.6) * 0.7 + exp(-vQ.y * 2.5) * 0.6, 0.0, 1.0); vec3 c = mix(vec3(0.05, 0.17, 0.22), vec3(0.8, 0.9, 0.94), foam) * mix(1.0, 0.18, uNight); float edge = 0.45 + 0.55 * (1.0 - clamp(vF, 0.0, 1.0)); gl_FragColor = vec4(c, clamp((0.45 + 0.5 * foam) * edge + 0.15 * foam, 0.0, 0.95) * uK); }' }));
  m.visible = false; m.frustumCulled = false; m.renderOrder = 5; G.scene.add(m);
}
/* `s` is the spout as it stands ({ x, z, base, top }), or nothing: it then falls back into itself */
/* `who` stands on it: the one column is the player's own and the dry fountain's (world/coast-fountain-play.js; Session 3810), and only whoever raised it lets it fall */
let owner = 'self';
export function drawSpout(s, dt, who = 'self') {
  if (s) owner = who; else if (owner !== who) return;
  if (!s && k < 0.01) { if (m && m.visible) m.visible = false; return; }
  if (!m) make(); if (dt > 0) k = damp(k, s ? 1 : 0, s ? 18 : 7, dt);
  if (s) { at.x = s.x; at.y = s.base; at.z = s.z; at.h = Math.max(0.15, s.top - s.base); } else at.h = Math.max(0.1, at.h - dt * 9);
  m.visible = true; m.position.set(at.x, at.y, at.z); m.scale.set(1, 1, 1); m.material.uniforms.uH.value = at.h; m.material.uniforms.uK.value = clamp(k, 0, 1);
  if (!(dt > 0) || !G.fx) return; const S = G.fx.soft, n = s ? dt * 95 : dt * 30;
  for (let i = 0; i < n || Math.random() < n - i; i++) {
    if (i > 7) break; const a = Math.random() * TAU, foot = Math.random() < 0.45, v = foot ? 2.6 : 1.6, y = foot ? at.y + 0.1 : at.y + at.h * (s ? 0.93 : Math.random());
    S.emit(at.x + Math.cos(a) * 0.35, y, at.z + Math.sin(a) * 0.35, Math.cos(a) * v * Math.random(), foot ? 1.4 + Math.random() * 1.8 : 0.8 + rnd(0.8), Math.sin(a) * v * Math.random(), 0.45 + Math.random() * 0.4, 0.1 + Math.random() * 0.1, 0.72, 0.83, 0.88, 0.55, 9, 0.6, 0.5);
  }
}
export function noSpout() { k = 0; owner = 'self'; if (m) m.visible = false; }

/* fire's burst (game/mixed.js): flame that is gone before the camera, which follows five metres behind, comes through it. The
   flight's own trail filled the whole picture with fire, because a burst is a straight dash away from the eye */
export function drawBurst(p, dt) {
  const g = G.fx && G.fx.glow; if (!g) return; const c = p.centre(new THREE.Vector3()), v = p.vel, n = Math.max(3, Math.round(dt * 480)), r = (k) => (Math.random() - 0.5) * 2 * k;
  for (let i = 0; i < n; i++) { const k = Math.random() * dt; g.emit(c.x - v.x * k + r(0.25), c.y - v.y * k + r(0.6), c.z - v.z * k + r(0.25), v.x * 0.45 + r(0.7), r(0.7), v.z * 0.45 + r(0.7), 0.1 + Math.random() * 0.14, 0.42, 2.7, 0.45 + Math.random() * 0.4, 0.05, 0.5, -1, 1.2, -0.45); }
}
