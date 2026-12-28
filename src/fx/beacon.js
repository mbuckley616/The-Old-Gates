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
const TAU = Math.PI * 2;

const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uThick: { value: 0 }, uTime: U.uTime, noiseTex: U.noiseTex },
  vertexShader: 'varying float vL; varying vec3 vN; varying vec3 vP; void main(){ vL = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform float uK; uniform float uThick; uniform float uTime; uniform sampler2D noiseTex; varying float vL; varying vec3 vN; varying vec3 vP; void main(){ vec3 e = cameraPosition - vP; float d = length(e), f = abs(dot(normalize(vN), e / max(d, 0.01))); float n = texture2D(noiseTex, vP.xz * 0.006 + vec2(vP.y * 0.01, uTime * 0.006)).r; float a = pow(max(f, 0.0), mix(3.2, 2.4, uThick)) * exp(-vL * (3.4 + 3.6 * uThick)) * mix(0.15, 1.0, max(smoothstep(60.0, 420.0, d), 0.6 * uThick)) * (1.0 - smoothstep(0.75, 1.0, vL)) * smoothstep(3.0, 26.0, d) * (0.7 + 0.6 * n); gl_FragColor = vec4(vec3(1.0, 0.76, 0.46) * a * uK, 1.0); }' });
const pointMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
  vertexShader: 'attribute vec2 aLit; uniform float uPx; varying float vK; void main(){ vec4 q = viewMatrix * modelMatrix * vec4(position, 1.0); vK = aLit.x; gl_Position = projectionMatrix * q; gl_PointSize = aLit.x > 0.0 ? aLit.y * uPx : 0.0; }',
  fragmentShader: 'varying float vK; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vK <= 0.0) discard; float c = exp(-r * r * 26.0) * 2.6 + pow(max(1.0 - r, 0.0), 2.6) * 0.42; gl_FragColor = vec4(vec3(1.0, 0.74, 0.42) * c * vK, 1.0); }' });

export class Beacon {
  /* `y`: the lamp's height; `far`: how many other lights at sea it has with it (the ships that answer) */
  constructor(y, far, shore) {
    this.y = y; this.k = 0; this.a = 0.6; this.slow = 1; this.group = new THREE.Group(); this.group.name = 'light:beacon'; this.far = far;
    const g = new THREE.CylinderGeometry(BEAM.wide, BEAM.near, BEAM.long, 64, 1, true); g.translate(0, BEAM.long / 2, 0); g.rotateZ(-Math.PI / 2 - BEAM.dip);   /* along +x, dipped to the sea */
    this.mat = beamMat(); this.arm = new THREE.Group(); this.arm.position.y = y; for (const e of [0, Math.PI]) { const m = new THREE.Mesh(g, this.mat); m.rotation.y = e; m.frustumCulled = false; m.renderOrder = 8; m.name = 'light:beam'; this.arm.add(m); } this.group.add(this.arm);
    const p = this.g = new THREE.BufferGeometry(), n = far + 1; p.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); this.points = new THREE.Points(p, pointMat()); this.points.frustumCulled = false; this.points.renderOrder = 9; this.points.name = 'light:points'; this.group.add(this.points);
    this.flame = flame(); this.flame.position.y = y - 0.72; this.flame.name = 'light:flame'; this.flame.renderOrder = 9; /* after the sea, which is drawn over what writes no depth */ this.group.add(this.flame);
    this.group.add((this.surf = surf(shore)));
  }
  /* `x`, `z`: the lamp in the loaded numbers; `eye`: the camera; `thick`: rain and mist, 0 to 1; `ships`: [x, y, z, how lit] from the lamp */
  update(dt, t, x, z, eye, night, thick, ships, height) {
    this.group.position.set(x, 0, z); const k = this.k, on = k > 0; this.a = (this.a + dt * TAU / BEAM.turn * this.slow) % TAU; this.arm.rotation.y = -this.a; this.arm.visible = on && night * k > 0.02;
    this.mat.uniforms.uK.value = k * night * night * lerp(0.34, 0.6, thick); this.mat.uniforms.uThick.value = thick;
    this.flame.visible = on; if (on) { const s = Math.sqrt(k); this.flame.scale.set(s, s, s); }
    LAMP_U.uLamp.value.set(x, z, Math.cos(this.a), Math.sin(this.a)); LAMP_U.uLampK.value = k * night;
    const P = this.g.attributes.position, A = this.g.attributes.aLit, dx = eye.x - x, dz = eye.z - z, d = Math.hypot(dx, dz) || 1, c = Math.abs(dx * Math.cos(this.a) + dz * Math.sin(this.a)) / d, flash = Math.pow(c, 260), veil = Math.exp(-d / lerp(9000, 1500, thick));
    P.setXYZ(0, 0, this.y, 0); const px = (height || 720) / 720; this.points.material.uniforms.uPx.value = px;
    A.setXY(0, on ? k * veil * (lerp(0.5, 0.75, night) + flash * lerp(0.7, 3.2, night)) * smooth(6, 40, d) : 0, lerp(15, 30, night) + flash * lerp(12, 130, night) + clamp(2600 / d, 0, 60) * night);
    ships.forEach((q, i) => { const s = Math.hypot(q[0] - dx, q[2] - dz); P.setXYZ(i + 1, q[0], q[1], q[2]); A.setXY(i + 1, q[3] * night * 0.7 * Math.exp(-s / lerp(6000, 1100, thick)), 11 + clamp(900 / s, 0, 26)); }); P.needsUpdate = A.needsUpdate = true;
  }
}

/* the fire in the bowl: five tongues, the tallest in the middle, that lick and lean as they burn; white low down, gold and then orange at the tips */
function flame() {
  const P = [], F = [], M = [], I = [], N = 12, S = 14; [[0, 0, 0.95, 2.1], [0.42, 0.1, 0.6, 1.3], [-0.3, 0.34, 0.62, 1.45], [-0.24, -0.38, 0.58, 1.2], [0.2, -0.36, 0.55, 1.4]].forEach(([x, z, w, h], n) => { const o = P.length / 3; for (let j = 0; j <= N; j++) { const v = j / N, r = w * 0.5 * Math.pow(1 - v, 0.75) * (0.62 + 1.5 * v * (1 - v) * 1.4); for (let i = 0; i <= S; i++) { const a = i / S * TAU; P.push(x + Math.cos(a) * r, v * h, z + Math.sin(a) * r); F.push(v, n); M.push(Math.cos(a), 0.3, Math.sin(a)); if (j < N && i < S) { const q = o + j * (S + 1) + i; I.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec2 aF; uniform float uTime; varying float vV; varying float vS; void main(){ vec3 p = position; float v = aF.x, t = uTime * (5.0 + aF.y * 0.7) + aF.y * 2.1; p.y *= 0.88 + 0.16 * sin(t * 1.3) + 0.07 * sin(t * 2.9); p.x += v * v * (0.17 * sin(t - v * 4.0) + 0.07 * sin(t * 2.3 - v * 7.0)); p.z += v * v * (0.17 * cos(t * 0.8 - v * 4.0) + 0.06 * sin(t * 2.7 - v * 6.0)); vV = v; vec3 w = (modelMatrix * vec4(p, 1.0)).xyz; vS = abs(dot(normalize(normal), normalize(cameraPosition - w))); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying float vV; varying float vS; void main(){ vec3 c = mix(vec3(1.5, 0.95, 0.42), vec3(1.1, 0.34, 0.06), smoothstep(0.15, 0.85, vV)); gl_FragColor = vec4(c * pow(max(vS, 0.0), 1.5) * (1.0 - smoothstep(0.6, 1.0, vV)) * smoothstep(0.0, 0.08, vV + 0.03), 1.0); }' }));
}
/* the sea breaking on the rock: a skirt round its shore that lies on the swell, white where a wave comes in and lace as it runs out */
export function surf(rings) {
  const P = [], W = [], I = []; rings.forEach((shore, e) => { const n = shore.length, o = P.length / 3, k = e ? 0.5 : 1, R = [-2.6, 0, 3, 8, 16]; shore.forEach(([x, z, c, s], i) => { R.forEach((r, j) => { P.push(x + c * r * k, 0, z + s * r * k); W.push(j / (R.length - 1), c * 0.8 + s * 0.6); const a = o + i * R.length + j, b = o + ((i + 1) % n) * R.length + j; if (j < R.length - 1) I.push(a, b, a + 1, b, b + 1, a + 1); }); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...SWELL_U, uTime: U.uTime, noiseTex: U.noiseTex, uSkyColor: U.uSkyColor, uSunColor: U.uSunColor, uSunDir: U.uSunDir },
    vertexShader: SWELL + 'attribute vec2 aOut; varying vec2 vOut; varying vec2 vXZ; varying float vUp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vXZ = position.xz; vOut = aOut; vUp = swellAt(w.xz); w.y += vUp + 0.07; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform sampler2D noiseTex; uniform vec3 uSkyColor; uniform vec3 uSunColor; uniform vec3 uSunDir; varying vec2 vOut; varying vec2 vXZ; varying float vUp; void main(){ float o = vOut.x, w = smoothstep(0.5, -0.9, vOut.y), n = texture2D(noiseTex, vXZ * 0.045 + uTime * 0.008).r * 0.6 + texture2D(noiseTex, vXZ * 0.19 - uTime * 0.013).g * 0.4, f = texture2D(noiseTex, vXZ * 0.7).b; float run = 0.5 + 0.5 * sin(uTime * 0.9 + n * 5.0 + vXZ.x * 0.05); float reach = mix(0.36, 1.05, w) * (0.65 + 0.35 * run) + vUp * 0.12; float k = 1.0 - smoothstep(reach * 0.3, reach, o + (n - 0.45) * 0.55);
      /* lace: thin threads between cells that drift, two sizes of them; they close up only where a wave has just struck, and open as it draws back */
      vec2 q = vXZ + 0.9 * vec2(n, f) + vec2(uTime * 0.12, -uTime * 0.09); float c1 = abs(texture2D(noiseTex, q * 0.085).r - 0.5) * 2.0, c2 = abs(texture2D(noiseTex, q * 0.21 + 0.37).g - 0.5) * 2.0, c3 = abs(texture2D(noiseTex, q * 0.52 + 0.71).r - 0.5) * 2.0;
      float hit = (1.0 - smoothstep(0.02, 0.2, o)) * smoothstep(0.35, 0.95, run) * mix(0.3, 1.0, w), wide = 0.05 + 0.2 * k * k + 0.55 * hit; float lace = max(max(1.0 - smoothstep(wide * 0.4, wide, c1), 1.0 - smoothstep(wide * 0.35, wide * 0.9, c2)), 0.7 * (1.0 - smoothstep(wide * 0.3, wide * 0.8, c3)));
      float a = lace * min(1.0, k * 1.7) * smoothstep(1.0, 0.7, o) * mix(0.5, 0.88, w) * (0.55 + 0.45 * run); if (a < 0.01) discard; vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28; gl_FragColor = vec4(vec3(0.82, 0.88, 0.9) * lit, a); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 6; o.name = 'light:surf'; o.frustumCulled = false; return o;
}
