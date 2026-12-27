/* global THREE */
// The light of the lighthouse (Session 3814; world/lighthouse.js), and the surf at the foot of its rock.
//   The light is four things that turn together (`Beacon.a`): a flame in the lamp; two beams, thin in clear air and thick in rain or mist; a point
// of light seen from as far as the sea goes, that flashes as a beam goes over whoever looks; and what the beam and the lamp lay on the
// waves, which the sea's own shader draws (`LAMP_U`, render/water.js). By day only the point and the flame are left.
//   `k`: how much of it there is, from nothing as it catches to 1.
import { U } from '../render/shared.js';
import { SWELL, SWELL_U, LAMP_U } from '../world/swell.js';
import { clamp, lerp, smooth } from '../core/util.js';

/* a turn in `turn` seconds; `long`: metres a beam is drawn for; how wide it is at the lamp and at its end */
export const BEAM = { turn: 14, long: 1100, near: 0.9, wide: 46, dip: 0.012 };
const TAU = Math.PI * 2, GOLD = [1.0, 0.72, 0.4];

const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uThick: { value: 0 }, uTime: U.uTime, noiseTex: U.noiseTex },
  vertexShader: 'varying float vL; varying vec3 vN; varying vec3 vP; void main(){ vL = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform float uK; uniform float uThick; uniform float uTime; uniform sampler2D noiseTex; varying float vL; varying vec3 vN; varying vec3 vP; void main(){ vec3 e = cameraPosition - vP; float d = length(e), f = abs(dot(normalize(vN), e / max(d, 0.01))); float n = texture2D(noiseTex, vP.xz * 0.006 + vec2(vP.y * 0.01, uTime * 0.006)).r; float a = pow(max(f, 0.0), 2.4) * exp(-vL * (3.0 + 5.0 * uThick)) * (1.0 - smoothstep(0.75, 1.0, vL)) * smoothstep(3.0, 26.0, d) * (0.7 + 0.6 * n); gl_FragColor = vec4(vec3(1.0, 0.76, 0.46) * a * uK, 1.0); }' });
const pointMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
  vertexShader: 'attribute vec2 aLit; uniform float uPx; varying float vK; void main(){ vec4 q = viewMatrix * modelMatrix * vec4(position, 1.0); vK = aLit.x; gl_Position = projectionMatrix * q; gl_PointSize = aLit.x > 0.0 ? aLit.y * uPx : 0.0; }',
  fragmentShader: 'varying float vK; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vK <= 0.0) discard; float c = exp(-r * r * 26.0) * 2.6 + pow(max(1.0 - r, 0.0), 2.6) * 0.42; gl_FragColor = vec4(vec3(1.0, 0.74, 0.42) * c * vK, 1.0); }' });

export class Beacon {
  /* `y`: the lamp's height; `far`: how many other lights at sea it has with it (the ships that answer) */
  constructor(y, far, shore) {
    this.y = y; this.k = 0; this.a = 0.6; this.slow = 1; this.group = new THREE.Group(); this.group.name = 'light:beacon'; this.far = far;
    const g = new THREE.CylinderGeometry(BEAM.wide, BEAM.near, BEAM.long, 28, 1, true); g.translate(0, BEAM.long / 2, 0); g.rotateZ(-Math.PI / 2 - BEAM.dip);   /* along +x, dipped to the sea */
    this.mat = beamMat(); this.arm = new THREE.Group(); this.arm.position.y = y; for (const e of [0, Math.PI]) { const m = new THREE.Mesh(g, this.mat); m.rotation.y = e; m.frustumCulled = false; m.renderOrder = 8; m.name = 'light:beam'; this.arm.add(m); } this.group.add(this.arm);
    const p = this.g = new THREE.BufferGeometry(), n = far + 1; p.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); this.points = new THREE.Points(p, pointMat()); this.points.frustumCulled = false; this.points.renderOrder = 9; this.points.name = 'light:points'; this.group.add(this.points);
    const f = new THREE.SphereGeometry(0.42, 14, 10); f.scale(1, 1.75, 1); this.flame = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ color: 0xffffff })); this.flame.position.y = y; this.flame.name = 'light:flame'; this.group.add(this.flame);
    this.group.add((this.surf = surf(shore)));
  }
  /* `x`, `z`: the lamp in the loaded numbers; `eye`: the camera; `thick`: rain and mist, 0 to 1; `ships`: [x, y, z, how lit] from the lamp */
  update(dt, t, x, z, eye, night, thick, ships, height) {
    this.group.position.set(x, 0, z); const k = this.k, on = k > 0; this.a = (this.a + dt * TAU / BEAM.turn * this.slow) % TAU; this.arm.rotation.y = -this.a; this.arm.visible = on && night * k > 0.02;
    this.mat.uniforms.uK.value = k * night * lerp(0.34, 0.6, thick); this.mat.uniforms.uThick.value = thick;
    this.flame.visible = on; if (on) { const q = 0.92 + 0.08 * Math.sin(t * 11) * Math.sin(t * 7.3), s = Math.sqrt(k) * q; this.flame.scale.set(s, s * (1.03 + 0.05 * Math.sin(t * 9)), s); this.flame.material.color.setRGB(3.4 * GOLD[0], 3.4 * GOLD[1] * 0.92, 3.4 * GOLD[2] * 0.62); }
    LAMP_U.uLamp.value.set(x, z, Math.cos(this.a), Math.sin(this.a)); LAMP_U.uLampK.value = k * night;
    const P = this.g.attributes.position, A = this.g.attributes.aLit, dx = eye.x - x, dz = eye.z - z, d = Math.hypot(dx, dz) || 1, c = Math.abs(dx * Math.cos(this.a) + dz * Math.sin(this.a)) / d, flash = Math.pow(c, 260), veil = Math.exp(-d / lerp(9000, 1500, thick));
    P.setXYZ(0, 0, this.y, 0); const px = (height || 720) / 720; this.points.material.uniforms.uPx.value = px;
    A.setXY(0, on ? k * veil * (lerp(0.5, 0.75, night) + flash * lerp(0.7, 3.2, night)) * smooth(6, 40, d) : 0, lerp(15, 30, night) + flash * lerp(12, 130, night) + clamp(2600 / d, 0, 60) * night);
    ships.forEach((q, i) => { const s = Math.hypot(q[0] - dx, q[2] - dz); P.setXYZ(i + 1, q[0], q[1], q[2]); A.setXY(i + 1, q[3] * night * 0.7 * Math.exp(-s / lerp(6000, 1100, thick)), 11 + clamp(900 / s, 0, 26)); }); P.needsUpdate = A.needsUpdate = true;
  }
}

/* the sea breaking on the rock: a skirt round its shore that lies on the swell, white where a wave comes in and lace as it runs out */
function surf(rings) {
  const P = [], W = [], I = []; rings.forEach((shore, e) => { const n = shore.length, o = P.length / 3, k = e ? 0.5 : 1, R = [-2.6, 0, 3, 8, 16]; shore.forEach(([x, z, c, s], i) => { R.forEach((r, j) => { P.push(x + c * r * k, 0, z + s * r * k); W.push(j / (R.length - 1), c * 0.8 + s * 0.6); const a = o + i * R.length + j, b = o + ((i + 1) % n) * R.length + j; if (j < R.length - 1) I.push(a, b, a + 1, b, b + 1, a + 1); }); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...SWELL_U, uTime: U.uTime, noiseTex: U.noiseTex, uSkyColor: U.uSkyColor, uSunColor: U.uSunColor, uSunDir: U.uSunDir },
    vertexShader: SWELL + 'attribute vec2 aOut; varying vec2 vOut; varying vec2 vXZ; varying float vUp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vXZ = position.xz; vOut = aOut; vUp = swellAt(w.xz); w.y += vUp + 0.07; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uTime; uniform sampler2D noiseTex; uniform vec3 uSkyColor; uniform vec3 uSunColor; uniform vec3 uSunDir; varying vec2 vOut; varying vec2 vXZ; varying float vUp; void main(){ float o = vOut.x, w = smoothstep(0.5, -0.9, vOut.y), n = texture2D(noiseTex, vXZ * 0.045 + uTime * 0.008).r * 0.6 + texture2D(noiseTex, vXZ * 0.19 - uTime * 0.013).g * 0.4, f = texture2D(noiseTex, vXZ * 0.7).b; float run = 0.5 + 0.5 * sin(uTime * 0.9 + n * 5.0 + vXZ.x * 0.05); float reach = mix(0.36, 1.05, w) * (0.65 + 0.35 * run) + vUp * 0.12; float k = 1.0 - smoothstep(reach * 0.35, reach, o + (n - 0.45) * 0.55); float a = smoothstep(0.72 - 0.8 * k, 0.98 - 0.66 * k, n * 0.5 + f * 0.6 + 0.12) * min(1.0, k * 2.0) * smoothstep(1.0, 0.8, o) * mix(0.6, 0.95, w); if (a < 0.01) discard; vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28; gl_FragColor = vec4(vec3(0.82, 0.88, 0.9) * lit, a); }' });
  const o = new THREE.Mesh(g, m); o.renderOrder = 6; o.name = 'light:surf'; o.frustumCulled = false; return o;
}
