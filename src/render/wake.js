/* global THREE */
// What a ship leaves on the water (Session 3698; game/sail.js): foam along her sides, highest at the bow, and behind her a broad
// streak that dies away between two arms that spread. It is laid flat over the sea and drawn after it. Two meshes; while
// she lies still there is only the thin line the sea makes along her planks.
import { lambert, U } from './shared.js';
import { SWELL, SWELL_U } from '../world/swell.js';
import { clamp, lerp } from '../core/util.js';

/* `every`: metres between one mark of the trail and the next, `most` how many are kept, `life` the seconds one lasts; `spread`: how
   fast the arms part. First guesses */
export const WAKE = { every: 2.6, most: 84, life: 15, wide: 2.6, spread: 1.25 };
const CR = [-1, -0.84, -0.5, 0, 0.5, 0.84, 1];
const foam = (key, body) => { const m = lambert({ color: 0xe8f0f2, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key, uniforms: SWELL_U, vpars: SWELL + 'attribute vec4 aFoam; varying vec4 vFoam;', vmain: 'vFoam = aFoam; transformed.y += swellAt((modelMatrix * vec4(transformed, 1.0)).xz);' /* it lies on the swell (Session 3805) */, fpars: 'varying vec4 vFoam; uniform sampler2D noiseTex;', fnormal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);', fcolor: body }); return m; };

export class Wake {
  constructor(half, len) {
    this.trail = []; this.group = new THREE.Group(); const n = WAKE.most * CR.length, idx = [];
    for (let i = 0; i < WAKE.most - 1; i++) for (let j = 0; j < CR.length - 1; j++) { const a = i * CR.length + j, b = a + CR.length; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aFoam', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(idx); g.setDrawRange(0, 0);
    /* x across it (-1 to 1), y how old (0 to 1), z how fast she went by, w how far along she was */
    this.back = new THREE.Mesh(g, foam('ship:wake', /* glsl */`{ float a_ = abs(vFoam.x), old_ = clamp(vFoam.y, 0.0, 1.0); vec2 q_ = vWPos.xz; float n_ = texture2D(noiseTex, q_ * 0.09).r * 0.6 + texture2D(noiseTex, q_ * 0.31 + 0.4).g * 0.4, f_ = texture2D(noiseTex, q_ * 1.1).b;
      a_ += (n_ - 0.5) * 0.16 + (f_ - 0.5) * 0.1; float tail_ = 1.0 - smoothstep(0.35, 1.0, old_), w_ = 0.12 * tail_;
      float arm_ = smoothstep(0.82 - w_, 0.82, a_) * (1.0 - smoothstep(0.84, 0.85 + w_, a_)) * tail_, mid_ = (1.0 - smoothstep(0.05, 0.6, a_)) * exp(-old_ * 3.4) * tail_;
      float g_ = n_ * 0.6 + f_ * 0.5, k_ = arm_ * 0.62 + mid_ * 0.85; diffuseColor.a = smoothstep(0.86 - 0.62 * k_, 1.12 - 0.45 * k_, g_ + 0.12) * min(1.0, k_ * 1.8) * 0.85 * vFoam.z; if (diffuseColor.a < 0.01) discard; }`));
    this.back.frustumCulled = false; this.back.renderOrder = 6; this.back.name = 'ship:wake'; this.back.receiveShadow = false;
    /* her sides: a band from her planks out over the water, thrown up at the bow */
    const N = 40, P = [], F = [], I = [], M = [];
    for (const s of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= N; i++) { const t = lerp(-1.0, 1.02, i / N), b = half(clamp(t, -1, 1)) * 0.93, up = Math.exp(-Math.pow((t + 0.9) / 0.16, 2)), w = lerp(0.5, 1.5, clamp((t + 1) * 0.9, 0, 1)); for (let j = 0; j < 3; j++) { P.push(s * (b - 0.05 + w * j / 2), 0.07 + (j === 0 ? 0.62 : j === 1 ? 0.4 : 0) * up, t * len / 2 + j * 0.25); F.push(j / 2, t, 1, 0); M.push(0, 1, 0); if (i < N && j < 2) { const a = o + i * 3 + j; I.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } } } }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); h.setAttribute('aFoam', new THREE.Float32BufferAttribute(F, 4)); h.setIndex(I);
    this.u = { uWay: { value: 0 }, uRun: { value: 0 } };
    const m = lambert({ color: 0xeef4f5, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key: 'ship:side', uniforms: { ...this.u, ...SWELL_U }, vpars: SWELL + 'attribute vec4 aFoam; varying vec4 vFoam; uniform float uWay;', vmain: 'vFoam = aFoam; transformed.y = 0.07 + (transformed.y - 0.07) * uWay; transformed.y += swellAt((modelMatrix * vec4(transformed, 1.0)).xz);', fpars: 'varying vec4 vFoam; uniform sampler2D noiseTex; uniform float uWay; uniform float uRun;',
      fnormal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);', fcolor: /* glsl */`{ vec2 q_ = vec2(vFoam.x * 0.9, vFoam.y * 14.0 - uRun); float n_ = texture2D(noiseTex, q_ * vec2(0.35, 0.085)).r * 0.6 + texture2D(noiseTex, q_ * vec2(0.9, 0.31)).g * 0.4; float bow_ = exp(-pow((vFoam.y + 0.9) / 0.22, 2.0)), k_ = (1.0 - vFoam.x) * (0.62 + 0.6 * bow_) * uWay; diffuseColor.a = clamp(smoothstep(0.8 - 0.7 * k_, 1.02 - 0.5 * k_, n_ + 0.2) * min(1.0, k_ * 2.0), 0.0, 1.0) * 0.9; if (diffuseColor.a < 0.01) discard; }` });
    this.side = new THREE.Mesh(h, m); this.side.renderOrder = 6; this.side.name = 'ship:side'; this.group.add(this.back, this.side);
  }
  shift(x, z) { for (const q of this.trail) { q.x += x; q.z += z; } }   /* (game/crossing.js; Session 3789) */
  clear() { this.trail.length = 0; this.g.setDrawRange(0, 0); }
  /* x, z, yaw: where she is; `sx`, `sz` her stern; `v` her speed */
  update(dt, x, z, yaw, sx, sz, v) {
    const T = this.trail, way = clamp(v / 13, 0, 1); this.u.uWay.value = Math.max(way, 0.13); this.u.uRun.value = (this.u.uRun.value + v * dt) % 1400; this.side.position.set(x, 0, z); this.side.rotation.y = yaw;
    for (const q of T) q.t += dt; while (T.length && T[T.length - 1].t > WAKE.life) T.pop();
    const cx = Math.cos(yaw), cz = -Math.sin(yaw);
    /* the nearest mark is always her stern as it is now; one is left behind every few metres */
    if (!T.length) { if (v > 0.6) T.unshift({ x: sx, z: sz, cx, cz, t: 0, k: way }, { x: sx, z: sz, cx, cz, t: 0, k: way }); }
    else { const h = T[0], n = T[1] || h; h.x = sx; h.z = sz; h.cx = cx; h.cz = cz; h.t = 0; h.k = way; if (Math.hypot(sx - n.x, sz - n.z) > WAKE.every) { T.unshift({ x: sx, z: sz, cx, cz, t: 0, k: way }); if (T.length > WAKE.most) T.pop(); } }
    this.back.visible = T.length > 1; if (!this.back.visible) return;
    const P = this.g.attributes.position, F = this.g.attributes.aFoam, C = CR.length;
    T.forEach((q, i) => { const w = WAKE.wide + q.t * WAKE.spread, end = i === T.length - 1 && T.length === WAKE.most ? 0 : 1; for (let j = 0; j < C; j++) { const n = i * C + j; P.setXYZ(n, q.x + q.cx * CR[j] * w, 0.06, q.z + q.cz * CR[j] * w); F.setXYZW(n, CR[j], q.t / WAKE.life, q.k * end, 0); } });
    P.needsUpdate = F.needsUpdate = true; this.g.setDrawRange(0, (T.length - 1) * (C - 1) * 6);
  }
}
