/* global THREE */
// The hare of the chase as light (Session 3849; Michael, 28 Dec 2026, of the furred hare lit with signs: "I was envisioning more of a bright-white
// silhouette, or something more clearly ethereal (with the script as well)"). While she is loose at the ring fort she is a shape of white light and nothing of
// a beast: no hair, no eye, no saddle. Lain down at the stone she gives it back, and what is lying there is a post hare (game/harehunt.js, `shine`).
//   her body    her own shape on her own bones, without a hair on it (`buildHare({ bare: true })`). No lamp or sun shades it, or by day it is a white
//               plastic animal: what is seen in it is thicker and thinner light, drifting back along her, and the gates' script, which is where the light is
//               let through. A second page of it is seen deeper in. Her edge is eaten and never a line.
//   her air     the same shape a hand larger and thin, laid over her: the light off her edge. As she runs it is drawn back off her in tongues.
//   her tails   a thread each from the ears, the back, the scut and the feet, long in a leap and closed up as she lands.
//   the pour    what goes from her into the stone, along a dozen threads.
// One number says how much of her is light (`k`, 1 to 0), and a front crosses her with it, from the scut to the nose: this side of it is light and that side fur, so the
// two are never one through the other. Only drawn. Every number is a first guess.
import { lambert, U } from '../render/shared.js';
import { GLOW } from '../world/glow.js';
import { buildHare } from '../actors/hare-body.js';
import { SIGNS } from '../world/oldstone.js';
import { GLOWS } from '../world/cavedark.js';
import { HT } from '../render/track.js';
import { clamp, damp } from '../core/util.js';

const C = GLOW.wind.map((v) => v.toFixed(2)).join(', '), W = new THREE.Vector3(), Q = new THREE.Matrix4();
/* where in her the front has got to: under 1 all through her when `uLit` is 1, over 0 when it is 0 */
export const FRONT = /* glsl */`float frontAt(vec3 p) { return clamp(0.5 + p.z * 0.33 + (texture2D(noiseTex, p.zy * 0.35 + p.x * 0.2).r - 0.5) * 0.3, 0.02, 0.98); }`;

let bare = null;   /* the shape, made once */
const shape = () => (bare ||= buildHare({ bare: true }));

function bodyOf(u) {
  return lambert({ color: 0x000000 }, {
    key: 'hare:light', uniforms: u, vpars: 'varying vec3 vBP; varying vec3 vBN;', vnormal: 'vBP = position; vBN = normal;',
    fpars: `uniform sampler2D noiseTex; uniform float uLit; uniform float uFlow;  uniform vec3 uEyeB; varying vec3 vBP; varying vec3 vBN; ${FRONT} ${SIGNS}
      /* her pages: along her side in rows, up her ears, down her legs */
      float page(vec3 p, float lane, float e) { vec2 q = vec2(-p.z * 4.1 + uFlow * 0.5, p.y * 4.1 - 0.9 * sin(p.z * 1.7 + 0.6)); float s = signAt(q, e, lane);
        if (p.y > 2.02) s = signAt(vec2(p.y * 6.4 - uFlow * 0.7, (abs(p.x) - 0.1 - (p.y - 2.0) * 0.13) * 6.4 + 0.5), e, lane + 3.0);
        return s; }`,
    fcolor: 'float front = uLit - frontAt(vBP); if (front < 0.0) discard;',
    flight: /* glsl */`{ vec3 V = normalize(vViewPosition); float f = abs(dot(normalize(normal), V)), far_ = length(vViewPosition);
      /* the light in her drifts back along her, quicker as she runs */
      vec2 dr = vec2(vBP.z * 0.16 - uFlow * 0.045, vBP.y * 0.3 + vBP.x * 0.2); float n = texture2D(noiseTex, dr).r, n2 = texture2D(noiseTex, dr * vec2(2.3, 3.1) + 0.37).g;
      if (f < 0.2 * n2 + 0.03) discard;   /* her edge, eaten */
      float e = clamp(fwidth(vBP.y + vBP.z) * 3.0, 0.012, 0.3), side = max(smoothstep(0.15, 0.5, abs(normalize(vBN).x)), smoothstep(1.98, 2.06, vBP.y));
      float s = page(vBP, vBP.x > 0.0 ? 1.0 : 5.0, e) * side, s2 = page(vBP + normalize(vBP - uEyeB) * 0.34, 9.0, min(e * 1.6, 0.3)) * smoothstep(0.35, 0.8, f);
      /* bright to the edge; and along her flank and up her ears it is thinner, one sees in, and there the script burns. From far off she is whole */
      float trunk = smoothstep(0.52, 0.76, vBP.y + 0.10 * sin(vBP.z * 4.0)) * smoothstep(1.62, 1.44, vBP.y) * smoothstep(-0.98, -0.70, vBP.z) * smoothstep(1.06, 0.80, vBP.z), ear = smoothstep(2.0, 2.1, vBP.y), head = smoothstep(1.35, 1.6, vBP.y) * smoothstep(-0.9, -1.05, vBP.z) * (1.0 - ear);
      float deep = max(max(trunk * side * smoothstep(0.28, 0.72, f), ear * 0.8 * smoothstep(0.5, 0.9, f)), head * 0.24 * smoothstep(0.35, 0.95, f)) * mix(1.0, 0.5, smoothstep(10.0, 26.0, far_)), thin = n * n2 * 2.0;
      vec3 lit = mix(vec3(${C}) * (0.80 + 0.8 * thin + 1.1 * pow(max(1.0 - f, 0.0), 2.2)), vec3(0.10, 0.14, 0.19) + vec3(0.26, 0.30, 0.33) * thin + vec3(0.42) * s2, deep * 0.93);
      lit = mix(lit, vec3(3.0), s * max(trunk, ear) * smoothstep(0.15, 0.45, f));
      outgoingLight = lit + vec3(${C}) * 2.0 * smoothstep(0.10, 0.0, front) * step(uLit, 0.985); }`,
  });
}
const airOf = (u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide /* its far half, which she stands before: so it is round her and never over her */, blending: THREE.AdditiveBlending, uniforms: { ...u, noiseTex: U.noiseTex, uTime: U.uTime },
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    uniform sampler2D noiseTex; uniform float uTime; uniform float uFlow; uniform vec4 uBack; uniform float uGrow; varying vec3 vN; varying vec3 vV; varying vec3 vBP; varying float vOut;
    void main() { vec3 objectNormal = normal; vec3 transformed = position;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      vec4 w = modelMatrix * vec4(transformed, 1.0); vec3 n = normalize(mat3(modelMatrix) * objectNormal); vBP = position;
      float t = textureLod(noiseTex, vec2(position.x * 0.9 + position.y * 1.3, position.z * 0.5 - uFlow * 0.05), 0.0).r, b = max(dot(n, uBack.xyz), 0.0); vOut = b * smoothstep(0.35, 0.75, t);
      w.xyz += n * uGrow * (0.75 + 0.5 * t) + uBack.xyz * uBack.w * vOut; vN = n; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uLit; uniform sampler2D noiseTex; varying vec3 vN; varying vec3 vV; varying vec3 vBP; varying float vOut; ${FRONT}
    void main() { if (uLit < frontAt(vBP)) discard; float f = max(-dot(normalize(vN), normalize(vV)), 0.0); gl_FragColor = vec4(vec3(${C}) * 1.1 * pow(f, 1.4) * (1.0 - 0.75 * vOut), 1.0); }` });

/* threads of light: `n` of them, `m` places long, each a strip that faces the eye */
class Threads {
  constructor(n, m, name) {
    this.n = n; this.m = m; const g = this.geo = new THREE.BufferGeometry(), N = n * m * 2, A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(N * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; };
    this.p = A('position', 3); this.d = A('dir', 3); this.i = A('info', 3); const idx = []; for (let j = 0; j < n; j++) for (let k = 0; k < m - 1; k++) { const a = (j * m + k) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {},
      vertexShader: 'attribute vec3 dir; attribute vec3 info; varying vec2 vI; void main() { vI = info.xz; vec3 v = cameraPosition - position, s = cross(dir, v); float l = length(s); gl_Position = projectionMatrix * viewMatrix * vec4(position + (l > 1e-5 ? s / l : vec3(0.0)) * info.x * info.y, 1.0); }',
      fragmentShader: `varying vec2 vI; void main() { float e = max(1.0 - vI.x * vI.x, 0.0); gl_FragColor = vec4(vec3(${C}) * e * e * vI.y, 1.0); }` }));
    this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 4;
  }
  /* place `k` of thread `j`: where, how wide, how bright */
  set(j, k, x, y, z, w, a) { const q = (j * this.m + k) * 2; for (let s = 0; s < 2; s++) { const o = (q + s) * 3; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; this.i[o] = s ? 1 : -1; this.i[o + 1] = w; this.i[o + 2] = a; } }
  done() {
    for (let j = 0; j < this.n; j++) for (let k = 0; k < this.m; k++) { const a = (j * this.m + Math.max(0, k - 1)) * 6, b = (j * this.m + Math.min(this.m - 1, k + 1)) * 6, o = (j * this.m + k) * 6; for (let q = 0; q < 3; q++) this.d[o + q] = this.d[o + 3 + q] = this.p[a + q] - this.p[b + q]; }
    for (const k of ['position', 'dir', 'info']) this.geo.attributes[k].needsUpdate = true;
  }
}
/* where a tail begins: the bone, how far from its root (as she was built), how wide */
const FROM = [['earL2', [0.095, 0.5, 0.03], 0.05], ['earR2', [-0.095, 0.5, 0.03], 0.05], ['tail', [0, 0.2, 0.18], 0.07], ['hips', [0, 0.34, 0.1], 0.06], ['back', [0, 0.3, 0.1], 0.05], ['hlP', [0, 0, 0], 0.05], ['hrP', [0, 0, 0], 0.05], ['flP', [0, -0.08, 0], 0.045], ['frP', [0, -0.08, 0], 0.045]];
const LONG = 16, POUR = 12;

export class LightBody {
  constructor(m, scene) {
    const r = m.rig; this.m = m; this.k = 1; this.air = 0; this.out = 0; this.tacked = !!r.tack.visible;
    this.u = { uLit: { value: 1 }, uFlow: { value: 0 }, uEyeB: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector4(0, 0, 1, 0) }, uGrow: { value: 0.07 } };
    const make = (mat, order) => { const o = new THREE.SkinnedMesh(shape(), mat); o.bind(r.mesh.skeleton, r.mesh.bindMatrix); o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = order; r.root.add(o); return o; };
    this.body = make(bodyOf(this.u), 2); this.body.name = 'hare:light'; this.aura = make(airOf(this.u), 5); this.aura.name = 'hare:air';
    this.body.onBeforeRender = (rr, s, cam) => { this.u.uEyeB.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(Q.copy(r.root.matrixWorld).invert()); };
    this.tails = new Threads(FROM.length, LONG, 'hare:tails'); this.pour = new Threads(POUR, 20, 'hare:pour'); scene.add(this.tails.mesh, this.pour.mesh); this.was = FROM.map(() => []); this.even = Array.from({ length: LONG }, () => [0, 0, 0]);
    this.lamp = { zone: m.zone, x: 0, y: 0, z: 0, glow: true, dark: 0, r: 0.5, reach: 13, color: GLOW.wind }; GLOWS.push(this.lamp);
  }
  /* `to`: how much of her is to be light, `rate` how much a second; `into`: a place it goes to as it leaves her */
  tick(dt, to, rate, into) {
    const m = this.m, r = m.rig, u = this.u, was = this.k; this.k = to > was ? Math.min(to, was + rate * dt) : Math.max(to, was - rate * dt); const k = this.k, run = clamp(m.v / 11, 0, 1);
    u.uLit.value = k; u.uFlow.value += dt * (0.5 + run * 2.2); this.air = damp(this.air, m.grounded ? 0 : 1, m.grounded ? 9 : 5, dt);
    this.body.visible = this.aura.visible = k > 0.002; r.mesh.visible = k < 0.998; r.tack.visible = this.tacked && k < 0.998; r.mesh.castShadow = r.tack.castShadow = k < 0.5;
    const len = run * (0.22 + 0.5 * this.air), vx = m.vel.x, vy = m.vel.y, vz = m.vel.z, l = Math.hypot(vx, vy, vz) || 1; u.uBack.value.set(-vx / l, -vy / l * 0.6 + 0.12, -vz / l, len);
    m.root.updateMatrixWorld(true); const L = this.lamp; L.x = m.pos.x; L.y = m.pos.y + 0.9; L.z = m.pos.z; L.zone = m.zone; L.r = 0.55 * k; HT.uHL.value.set(m.pos.x, m.pos.z, k * (0.5 + 0.5 * U.uNight.value), m.pos.y);
    this.trail(dt, k, run); this.give(dt, k < was - 1e-5 && into ? into : null);
  }
  trail(dt, k, run) {
    const T = this.tails, b = this.m.rig.bones, life = 0.1 + 0.16 * run + 0.42 * this.air * run, on = k > 0.5 && run > 0.03; T.mesh.visible = on; if (!on) { for (const w of this.was) w.length = 0; return; }
    FROM.forEach(([name, at, wide], j) => {
      const w = this.was[j]; W.set(...at).applyMatrix4(b[name].matrixWorld); if (w.length && Math.hypot(w[0][0] - W.x, w[0][2] - W.z) > 4) w.length = 0; w.unshift([W.x, W.y, W.z, 0]); for (const q of w) q[3] += dt; while (w.length > 1 && w[w.length - 1][3] > life + dt) w.pop();
      /* drawn smooth: the places she was, evened out, and more so the longer ago */
      const P = this.even; for (let i = 0; i < LONG; i++) { const t = i / (LONG - 1) * (w.length - 1), a = Math.floor(t), c = Math.min(w.length - 1, a + 1), f = t - a, A = w[a], B = w[c]; for (let q = 0; q < 3; q++) P[i][q] = A[q] + (B[q] - A[q]) * f; }
      for (let n = 0; n < 4; n++) for (let i = 1; i < LONG - 1; i++) for (let q = 0; q < 3; q++) P[i][q] = P[i][q] * 0.5 + (P[i - 1][q] + P[i + 1][q]) * 0.25;
      for (let i = 0; i < LONG; i++) { const g = 1 - i / (LONG - 1); T.set(j, i, P[i][0], P[i][1], P[i][2], wide * (0.2 + 0.8 * g), 0.9 * Math.pow(g, 1.5) * Math.min(1, run * 2)); }
    }); T.done();
  }
  /* what is leaving her, on its way into the stone */
  give(dt, into) {
    this.out = damp(this.out, into ? 1 : 0, into ? 4 : 2.2, dt); const T = this.pour; T.mesh.visible = this.out > 0.02; if (into) this.into = into; if (!T.mesh.visible || !this.into) return;
    const m = this.m, [X, Y, Z] = this.into, t0 = this.u.uFlow.value * 1.4, fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw);
    for (let j = 0; j < T.n; j++) {
      const q = (j * 0.618) % 1, s = (q - 0.5) * 1.8, h = (j * 0.37) % 1, o = (j % 2 ? 1 : -1) * 0.3, ax = m.pos.x + fx * s - fz * o, ay = m.pos.y + 0.35 + 0.55 * h, az = m.pos.z + fz * s + fx * o, cy = Math.max(ay, Y) + 0.5 + h * 0.8, bx = (ax + X) / 2 - (Z - az) * (h - 0.5) * 0.9, bz = (az + Z) / 2 + (X - ax) * (h - 0.5) * 0.9;
      for (let i = 0; i < T.m; i++) { const t = i / (T.m - 1), u1 = 1 - t, g = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin((t * 1.6 - t0 * 1.7 - q * 3) * 6.283), 3); T.set(j, i, ax * u1 * u1 + 2 * bx * t * u1 + X * t * t, ay * u1 * u1 + 2 * cy * t * u1 + (Y + (h - 0.5) * 0.9) * t * t, az * u1 * u1 + 2 * bz * t * u1 + Z * t * t, 0.035, this.out * 1.3 * g * Math.min(1, t * 6)); }
    } T.done();
  }
  /* put by: she is as she was made */
  end() {
    const r = this.m.rig; for (const o of [this.body, this.aura]) { o.parent?.remove(o); o.material.dispose(); } for (const t of [this.tails, this.pour]) { t.mesh.parent?.remove(t.mesh); t.geo.dispose(); t.mesh.material.dispose(); }
    r.mesh.visible = r.mesh.castShadow = r.tack.castShadow = true; r.tack.visible = this.tacked; const i = GLOWS.indexOf(this.lamp); if (i >= 0) GLOWS.splice(i, 1); HT.uHL.value.z = 0;
  }
}
