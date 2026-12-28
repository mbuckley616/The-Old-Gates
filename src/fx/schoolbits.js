/* global THREE */
// The pieces the schools' powers are drawn with (Session 3602): flame that is thrown and lingers, streaks of moving air,
// a crescent of wind that goes the way a blow went, and teeth of ice or rock that come up out of the ground. Each is one
// draw call however much of it there is, and is out of the scene until it is used. What uses them is fx/schoolfx.js, and
// the rules are game/schools.js: nothing here decides anything.
import { clamp, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _u = new V3(0, 1, 0), _l = new V3();
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
export const TIME = { value: 0 };
/* a cheap moving noise, for flame, wind and ice alike */
export const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 7.3) * 0.3 + vn(p * 4.3 + 1.7) * 0.15; }`;
const OVER = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };

/* a pool of things that each run on the clock from the moment they are made: written once, moved by the shader */
export class Pool {
  constructor(put, g, mat, n, names, order) {
    this.n = n; this.i = 0; this.until = 0; this.a = {}; this.dirty = false;
    for (const k of names) { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); this.a[k] = at; }
    if (this.a.aO) for (let i = 0; i < n; i++) this.a.aO.array[i * 4 + 3] = -99;
    g.instanceCount = n; this.m = put(new THREE.Mesh(g, mat), order);
  }
  set(k, i, x, y, z, w) { const a = this.a[k].array, o = i * 4; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = w; }
  next(life) { const i = this.i; this.i = (i + 1) % this.n; this.until = Math.max(this.until, TIME.value + life); this.dirty = true; return i; }
  tick() { this.m.visible = TIME.value < this.until; if (this.dirty) { this.dirty = false; for (const k in this.a) this.a[k].needsUpdate = true; } }
  clear() { this.until = 0; this.m.visible = false; const a = this.a.aO.array; for (let i = 0; i < this.n; i++) a[i * 4 + 3] = -99; this.dirty = true; }
}
export const quads = (seg) => { const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= seg; i++) P.push(-1, i / seg * 2 - 1, 0, 1, i / seg * 2 - 1, 0); for (let i = 0; i < seg; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };

/* ---- flame, thrown (Michael, 25 Dec 2026: "I want them to travel outward a bit, and then slowly fade, kind of like a
   flamethrower"). Each tongue leaves the blade fast, slows against the air, grows, is lifted by its own heat, and is eaten
   away from its edges till it is gone. TRAVEL is how sharply it slows: nine tenths of the way in half a second */
export const TRAVEL = 4.6;
export class Flames extends Pool {
  constructor(put) {
    super(put, quads(1), new THREE.ShaderMaterial({ ...OVER, uniforms: { uT: TIME },
      vertexShader: `attribute vec4 aO, aD, aS; uniform float uT; varying vec2 vQ; varying vec3 vK;
void main(){ float t = uT - aO.w, L = aD.w, u = t / L; vQ = position.xy; vK = vec3(u, aS.y, t); if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = (1.0 - exp(-${TRAVEL.toFixed(1)} * t)) / (1.0 - exp(-${TRAVEL.toFixed(1)} * L)); vec3 p = aO.xyz + aD.xyz * k; p.y += 0.42 * t * t; float s = aS.y * 40.0;
  p += 0.16 * k * vec3(sin(s + t * 7.0), sin(s * 1.7 + t * 9.0) * 0.6, cos(s * 1.3 + t * 8.0));
  float sz = aS.x * (0.35 + 0.95 * smoothstep(0.0, 0.75, k) + 0.45 * u); p.y = max(p.y, mix(aS.z, aS.w, k) + sz * 0.42);
  vec3 vel = aD.xyz * ${TRAVEL.toFixed(1)} * exp(-${TRAVEL.toFixed(1)} * t) + vec3(0.0, 1.6, 0.0); vec4 mv = viewMatrix * vec4(p, 1.0); vec2 sv = (viewMatrix * vec4(vel, 0.0)).xy; float sp = length(sv); vec2 ax = sp > 0.001 ? sv / sp : vec2(0.0, 1.0);
  mv.xy += (ax * position.y * (1.0 + clamp(sp * 0.055, 0.0, 1.5)) + vec2(ax.y, -ax.x) * position.x) * sz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: NOISE + `varying vec2 vQ; varying vec3 vK;
void main(){ float u = vK.x, s = vK.y * 61.0; float n = fb(vQ * vec2(1.7, 1.15) + vec2(s, s * 0.7 - vK.z * 2.6)); float r = length(vQ * vec2(1.0, 0.86)); float eat = mix(-0.02, 1.05, pow(u, 1.25));
  float d = smoothstep(0.0, 0.42, (1.0 - r) + (n - 0.54) * 2.1 - eat); if (d < 0.004) discard; float h = d * pow(max(1.0 - u, 0.0), 1.6) * (0.25 + 1.25 * n) * (1.0 - 0.45 * r);
  vec3 c = mix(vec3(0.5, 0.025, 0.004), vec3(1.35, 0.2, 0.012), smoothstep(0.04, 0.42, h)); c = mix(c, vec3(2.0, 0.74, 0.1), smoothstep(0.42, 0.95, h));
  float smoke = smoothstep(0.55, 0.95, u); c = mix(c, vec3(0.05, 0.035, 0.03), smoke * 0.75); float a = d * mix(0.62, 0.2, smoke); gl_FragColor = vec4(c * a, a * mix(0.86, 1.0, smoke)); }` }), 1300, ['aO', 'aD', 'aS'], 7);
  }
  /* from `o` toward `d` (a unit), `reach` metres; `g0` and `g1` are the ground at its two ends */
  add(o, d, reach, size, life, g0, g1) { const i = this.next(life); this.set('aO', i, o.x, o.y, o.z, TIME.value - Math.random() * 0.016); this.set('aD', i, d.x * reach, d.y * reach, d.z * reach, life); this.set('aS', i, size, Math.random(), g0, g1); }
}
/* how far a tongue has gone, of its reach, `t` seconds after it left */
export const gone = (t, life = 1.1) => clamp((1 - Math.exp(-TRAVEL * t)) / (1 - Math.exp(-TRAVEL * life)), 0, 1);

/* ---- air that can be seen: a thin line that draws itself along its way and is drawn in after itself */
export class Streaks extends Pool {
  constructor(put) {
    super(put, quads(12), new THREE.ShaderMaterial({ ...OVER, uniforms: { uT: TIME },
      vertexShader: `attribute vec4 aO, aD, aS, aC; uniform float uT; varying float vA; varying float vX;
vec3 at(float k){ vec3 p = aO.xyz + aD.xyz * k; float a = aC.w * k; if (aC.w != 0.0) { vec2 q = p.xz - aC.xz; p.xz = aC.xz + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)); } vec3 up = vec3(0.0, 1.0, 0.0), sd = normalize(cross(aD.xyz + vec3(0.001, 0.0, 0.002), up)); return p + (up * sin(k * 7.0 + aS.w * 40.0) + sd * cos(k * 5.0 + aS.w * 23.0)) * aS.z * k; }
void main(){ float u = (uT - aO.w) / aD.w; if (u < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float e = 1.0 - (1.0 - u) * (1.0 - u), y = position.y * 0.5 + 0.5; float hd = min(1.0, e * 1.45), tl = max(0.0, e * 1.45 - 0.45); float k = mix(tl, hd, y); vec3 p = at(k), n = at(k + 0.02) - p;
  vX = position.x; vA = aS.y * smoothstep(0.0, 0.35, y) * smoothstep(1.0, 0.82, y) * (1.0 - u * u); vec4 mv = viewMatrix * vec4(p, 1.0); vec2 d = (viewMatrix * vec4(n, 0.0)).xy; float l = length(d); d = l > 0.00001 ? d / l : vec2(1.0, 0.0); mv.xy += vec2(d.y, -d.x) * position.x * aS.x * (0.35 + 0.65 * sin(y * 3.1416)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vA; varying float vX; void main(){ float a = vA * (1.0 - vX * vX); gl_FragColor = vec4(vec3(0.93, 0.96, 0.97) * a, a * 0.85); }' }), 420, ['aO', 'aD', 'aS', 'aC'], 6);
  }
  /* `turn` radians round (cx, cz) as it goes; `wave` metres of wander */
  add(x, y, z, dx, dy, dz, life, width, alpha, wave = 0.1, turn = 0, cx = 0, cz = 0) { const i = this.next(life); this.set('aO', i, x, y, z, TIME.value - Math.random() * 0.02); this.set('aD', i, dx, dy, dz, life); this.set('aS', i, width, alpha, wave, Math.random()); this.set('aC', i, cx, 0, cz, turn); }
}

/* ---- a crescent of wind: it lies in the plane the blow was swung in, and goes out from the one who swung */
export class Crescents {
  constructor(put) {
    const A = 40, R = 6, g = new THREE.BufferGeometry(), P = [], I = []; for (let i = 0; i <= A; i++) for (let k = 0; k <= R; k++) P.push(i / A * 2 - 1, k / R, 0); for (let i = 0; i < A; i++) for (let k = 0; k < R; k++) { const v = i * (R + 1) + k; I.push(v, v + 1, v + R + 1, v + 1, v + R + 2, v + R + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    this.list = Array.from({ length: 6 }, () => ({ t: 9, T: 1, m: put(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, uniforms: { uT: TIME, uU: { value: 0 }, uF: { value: new V3() }, uS: { value: new V3() }, uA: { value: 1 }, uR: { value: 6 }, uK: { value: 1 } },
      vertexShader: 'uniform vec3 uF, uS; uniform float uU, uA, uR; varying vec2 vP; void main(){ vP = position.xy; float an = position.x * uA, front = 1.0 + (uR - 1.0) * uU, thick = min(front, 0.9 + 2.4 * uU) * (1.0 - 0.55 * position.x * position.x); float r = front - thick * (1.0 - position.y); vec3 n = normalize(cross(uF, uS)); vec3 p = (uF * cos(an) + uS * sin(an)) * r + n * sin(position.x * 5.0 + uU * 4.0) * 0.12 * uU; gl_Position = projectionMatrix * viewMatrix * vec4(modelMatrix[3].xyz + p, 1.0); }',
      fragmentShader: NOISE + 'uniform float uU, uT, uK, uA, uR; varying vec2 vP; void main(){ float n = fb(vec2(vP.x * uA * 7.0, vP.y * 2.2 - uT * 3.0)); float lines = smoothstep(0.52, 0.86, fb(vec2(vP.x * uA * 2.2 + uT * 1.5, vP.y * 16.0 - uT * 5.0))); float edge = smoothstep(0.0, 0.5, vP.y) * smoothstep(1.0, 0.94, vP.y); float lip = smoothstep(0.80, 0.93, vP.y) * smoothstep(1.0, 0.95, vP.y); float ends = 1.0 - smoothstep(0.72, 1.0, abs(vP.x)); float a = (0.10 * n + 0.42 * lines * edge + 0.34 * lip * (0.5 + n)) * edge * ends * uK * (1.0 - uU * uU); gl_FragColor = vec4(vec3(0.92, 0.95, 0.97) * a, a * 0.8); }' })), 6) })); this.i = 0;
  }
  /* `f` the way it goes and `s` the way the blade went across it, both units at right angles */
  add(x, y, z, f, s, arc, reach, T, k) { const q = this.list[this.i]; this.i = (this.i + 1) % this.list.length; q.t = 0; q.T = T; const u = q.m.material.uniforms; u.uF.value.copy(f); u.uS.value.copy(s); u.uA.value = arc; u.uR.value = reach; u.uK.value = k; q.m.position.set(x, y, z); q.m.updateMatrixWorld(); q.m.visible = true; }
  tick(dt) { for (const q of this.list) { if (q.t >= q.T) { q.m.visible = false; continue; } q.t += dt; const u = Math.min(1, q.t / q.T); q.m.material.uniforms.uU.value = 1 - (1 - u) * (1 - u); } }
  clear() { for (const q of this.list) { q.t = 9; q.m.visible = false; } }
}

/* ---- teeth, up out of the ground and back into it: ice, or rock */
export function shardGeometry(seed, sides = 6, cut = 0.16) {
  const g = new THREE.CylinderGeometry(cut, 0.5, 1, sides, 3), P = g.attributes.position, R = (i, k) => ((Math.sin(i * 127.1 + k * 311.7 + seed * 17.3) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = Math.round((y + 0.5) * 3), key = Math.round(Math.atan2(z, x) * 7) + h * 53, k = 0.78 + 0.44 * R(key, 1); if (Math.hypot(x, z) > 0.01) P.setXYZ(i, x * k + 0.06 * h * (R(h, 3) - 0.5), y + (h === 3 ? (R(key, 2) - 0.5) * 0.34 : 0), z * k); }
  g.translate(0, 0.5, 0); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
export class Teeth {
  constructor(put, g, mat, n) { this.m = put(new THREE.InstancedMesh(g, mat, n), 2); this.b = Array.from({ length: n }, () => ({ t: 9, end: 0 })); this.i = 0; for (let i = 0; i < n; i++) this.m.setMatrixAt(i, _m.makeScale(1e-4, 1e-4, 1e-4)); }
  /* at a place on the ground, leaning (lx, lz), `w` wide and `h` tall, `wait` seconds from now, stood for `stay` */
  add(x, y, z, lx, lz, w, h, wait, stay, up = 0.1, down = 0.45) { const b = this.b[this.i]; this.i = (this.i + 1) % this.b.length; b.t = -wait; b.end = up + stay + down; b.up = up; b.down = down; b.x = x; b.y = y; b.z = z; b.w = w; b.h = h; _l.set(lx, 1, lz).normalize(); (b.q || (b.q = new THREE.Quaternion())).setFromUnitVectors(_u, _l).multiply(_q.setFromAxisAngle(_u, Math.random() * 6)); (b.l || (b.l = new V3())).copy(_l); this.m.visible = true; return b; }
  tick(dt) {
    if (!this.m.visible) return; let any = false;
    this.b.forEach((b, i) => { if (b.t >= b.end) { if (!b.off) { b.off = true; this.m.setMatrixAt(i, _m.makeScale(1e-4, 1e-4, 1e-4)); } return; } b.off = false; any = true; b.t += dt; const u = b.t / b.up, k = b.t <= 0 ? 0 : (u < 1 ? 1 - (1 - u) * (1 - u) * (1 - u) : 1) * (1 - smooth(b.end - b.down, b.end, b.t)); this.m.setMatrixAt(i, k <= 0 ? _m.makeScale(1e-4, 1e-4, 1e-4) : _m.compose(_p.set(b.x, b.y, b.z).addScaledVector(b.l, -b.h * (1 - k) - 0.08), b.q, _s.set(b.w, b.h, b.w))); });
    this.m.instanceMatrix.needsUpdate = true; if (!any) this.m.visible = false;
  }
  clear() { for (const b of this.b) { b.t = 9; b.end = 0; } this.m.visible = false; }
}
export { rnd, lerp };
