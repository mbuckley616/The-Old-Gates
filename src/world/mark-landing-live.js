/* global THREE */
/* The watch fire, and who keeps it (Session 4017; world/mark-landing.js). The fire is three things: the game's own flames for one who stands by it, a tall flame drawn whole for one who does not, and a point of light
   that is seen from as far as the strait is, so that a ship has it before she has the city. It is never out.
     The keeper is a body with a day and no line: on the tower's head from dusk to morning, by the hearth at its foot while the sun is up. They change over only while nobody is by to see it */
import { bred } from './markmen.js';
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { Actor } from '../actors/actor.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { rng, dampAngle } from '../core/util.js';

const TAU = Math.PI * 2, _a = new THREE.Vector3();
const VERT = 'attribute vec2 aF; uniform float uTime; uniform vec4 uWind; varying float vV; varying float vS; void main(){ vec3 p = position; float v = aF.x, t = uTime * (3.4 + aF.y * 0.5) + aF.y * 2.1; p.y *= 0.88 + 0.13 * sin(t * 1.3) + 0.06 * sin(t * 2.9); p.x += v * v * (0.5 * sin(t - v * 4.0) + 0.2 * sin(t * 2.3 - v * 7.0) + uWind.x * uWind.z * 1.6); p.z += v * v * (0.5 * cos(t * 0.8 - v * 4.0) + 0.2 * sin(t * 2.7 - v * 6.0) + uWind.y * uWind.z * 1.6); vV = v; vec4 w = modelMatrix * vec4(p, 1.0); vS = abs(dot(normalize(normal), normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = 'varying float vV; varying float vS; void main(){ vec3 c = mix(vec3(1.7, 1.0, 0.42), vec3(1.15, 0.32, 0.05), smoothstep(0.1, 0.8, vV)); gl_FragColor = vec4(c * pow(max(vS, 0.0), 1.4) * (1.0 - smoothstep(0.55, 1.0, vV)) * smoothstep(0.0, 0.1, vV + 0.03), 1.0); }';
function tongues() {
  const Q = [], F = [], M = [], I = [], N = 12, K = 12; [[0, 0, 2.5, 6.4], [0.65, 0.2, 1.6, 4.2], [-0.6, 0.55, 1.6, 4.9], [-0.45, -0.6, 1.4, 3.9], [0.4, -0.65, 1.4, 4.5]].forEach(([x, z, w, h], n) => { const o = Q.length / 3; for (let j = 0; j <= N; j++) { const v = j / N, r = w * 0.5 * Math.pow(1 - v, 0.75) * (0.62 + 2.1 * v * (1 - v)); for (let i = 0; i <= K; i++) { const a = i / K * TAU; Q.push(x + Math.cos(a) * r, v * h, z + Math.sin(a) * r); F.push(v, n); M.push(Math.cos(a), 0.3, Math.sin(a)); if (j < N && i < K) { const q = o + j * (K + 1) + i; I.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); } } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uWind: U.uWind }, vertexShader: VERT, fragmentShader: FRAG }));
}
/* the glow of it: a disc turned to the eye that keeps a size on the screen however far one is, and is all but gone by day */
function glow() {
  const g = new THREE.PlaneGeometry(2, 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight, uTime: U.uTime },
    vertexShader: 'varying vec2 vQ; varying float vD; void main(){ vQ = position.xy; vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vD = length(c.xyz); c.xyz += vec3(position.xy * max(7.0, vD * 0.06), 2.0); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform float uNight; uniform float uTime; varying vec2 vQ; varying float vD; void main(){ float r = length(vQ); if (r > 1.0) discard; float f = 0.88 + 0.08 * sin(uTime * 7.0) + 0.06 * sin(uTime * 11.3), k = exp(-r * r * 60.0) * 3.4 * smoothstep(60.0, 260.0, vD) + pow(max(1.0 - r, 0.0), 3.0) * 0.5; gl_FragColor = vec4(vec3(1.0, 0.56, 0.22) * k * f * mix(0.16, 1.0, uNight), 1.0); }' }));
  m.frustumCulled = false; return m;
}
export function watchFire(g, x, y, z) { const f = tongues(), o = glow(); f.position.set(x, y - 0.6, z); f.name = 'mark:landing:flame'; f.renderOrder = 8; o.position.set(x, y + 1.8, z); o.name = 'mark:landing:glow'; o.renderOrder = 9; for (const m of [f, o]) { m.castShadow = m.receiveShadow = false; g.add(m); } return { f, o }; }

const LOOK = { woman: true, fair: 0.4, faceSeed: 11, skin: 0xc2906c, hair: 0xb9b4aa, hairStyle: 'tail', tunic: 0x5e4630, sleeve: 0x6a4f34, trousers: 0x3a2f24, dress: 0x4e3a28, skirt: 'long', boots: 0x3a2a1c, leather: 0x4a3420, trim: 0xc9b894, mantle: 0x6b4f35, apron: 0x3f2f22, bulk: 1.16, shoulders: 1.08 };
export class Keeper extends Actor {
  constructor(land, night, day) { const own = bred('landing:keeper', LOOK, { grey: true }); super({ id: 'mark:landing:keeper', team: 'folk', name: '', zone: 'mark', x: night.x, z: night.z, hp: 999, scale: own.scale }); this.at = { night, day }; this.land = land; this.rig = person(own.look, own.o); this.anim = new HumanAnim(this.rig, { scale: own.scale, r: rng('mark:keeper') }); this.rig.root.name = 'mark:keeper'; this.now = null; this.rig.root.visible = false; G.scene.add(this.rig.root); }
  update(dt) {
    if (G.zone !== 'mark') { this.rig.root.visible = false; this.now = null; return; }
    const p = G.player, h = G.sky ? G.sky.hour : 12, want = h > 16 || h < 8.5 ? 'night' : 'day', far = this.now ? Math.hypot(p.pos.x - this.pos.x, p.pos.y - this.pos.y, p.pos.z - this.pos.z) : 1e9;
    if (this.now !== want && far > 45) { this.now = want; const q = this.at[want]; this.pos.set(q.x, q.y, q.z); this.yaw = q.yaw; }
    const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z), dy = Math.abs(p.pos.y - this.pos.y), on = d < 130; this.rig.root.visible = on; if (!on) return;
    const by = d < 5 && dy < 2 && !p.dead; if (d < 0.8 && dy < 2 && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    this.yaw = dampAngle(this.yaw, by && d > 1 ? Math.atan2(-(p.pos.x - this.pos.x), -(p.pos.z - this.pos.z)) : this.at[this.now].yaw, 3, dt); const s = this.st;
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = s.vz = s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = false; s.block = false; s.action = null; s.gesture = by && d < 2.6 ? 'arms' : 'warm'; s.look = by ? p.headPos(_a) : null; this.anim.update(dt, s);
  }
}
