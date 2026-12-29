/* global THREE */
// How the gates' casts look (game/gatecast.js; Session 3912). Nothing here decides anything. Two things of its own: the skin of the still air, a clear
// round of it that is only seen at its rim and where it was just touched; and the spring, a sheet of water laid on the ground as the ground lies, that
// opens from the hand outward and drains back into it. The rest is the game's own particles, let hang or let rise.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { NOISE } from './schoolbits.js';
import { RingLooks } from './ringfx.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { CELL, EDGE, SIDE } from '../world/spill.js';
import { clamp, damp, smooth } from '../core/util.js';

const TAU = Math.PI * 2, rnd = (a = 1) => (Math.random() * 2 - 1) * a, RIM = 96;
const RIPPLES = 90, _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
let skin = null, pool = null, rim = null, mask = null, ripples = null, drops = 0, turn = -1, open = 0, last = null;   /* `last`: the one that is going, for as long as it is still seen */

function make() {
  const put = (m) => { m.visible = false; m.frustumCulled = false; m.renderOrder = 6; G.scene.add(m); return m; };
  skin = put(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uTime, uA: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec3 vN, vV, vP; varying float vD; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: NOISE + `varying vec3 vN, vV, vP; varying float vD; uniform float uT, uA, uK; void main(){ float f = clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), rim = pow(f, 4.5); float a = atan(vP.x, vP.z);
  float vein = smoothstep(0.62, 0.8, fb(vec2(a * 2.4, vP.y * 3.0))) * 0.05, foot = smoothstep(0.16, 0.0, abs(vP.y + 0.02)) * 0.07; vec3 c = mix(vec3(0.72, 0.82, 0.86), vec3(1.25, 1.38, 1.42), rim + uK);
  gl_FragColor = vec4(c, clamp((0.015 + 0.26 * rim + vein + foot + 0.3 * uK * (0.25 + rim)) * uA * smoothstep(0.8, 4.0, vD), 0.0, 0.7)); }` })));
  ripples = put(new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 28), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }), RIPPLES));
  /* the water: a square of ground in half metres, cut in the shader to where the water is (`mask`, world/spill.js) and to its true radius */
  const g = new THREE.BufferGeometry(), I = []; for (let j = 0; j + 1 < SIDE; j++) for (let i = 0; i + 1 < SIDE; i++) { const a = j * SIDE + i; I.push(a, a + SIDE, a + 1, a + 1, a + SIDE, a + SIDE + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SIDE * SIDE * 3), 3)); g.setIndex(I);
  mask = new THREE.DataTexture(new Uint8Array(SIDE * SIDE), SIDE, SIDE, THREE.RedFormat); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.unpackAlignment = 1;
  const W = { uT: U.uTime, uSky: U.uSkyColor, uSun: U.uSunColor, uMask: { value: mask }, uO: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uR: { value: 5 }, uK: { value: 0 }, uOut: { value: 1 }, uIce: { value: 0 } };
  pool = put(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: W, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: NOISE + `varying vec3 vW; uniform sampler2D uMask; uniform vec2 uO, uC; uniform float uT, uR, uK, uOut, uIce; uniform vec3 uSky, uSun; void main(){
  float m = texture2D(uMask, (vW.xz - uO) / ${(SIDE * CELL).toFixed(1)}).r; if (m < ${EDGE.toFixed(2)}) discard; float r = length(vW.xz - uC), edge = uR * uK - r; if (edge < 0.0) discard;
  float body = smoothstep(0.0, 0.12, edge) * uOut; vec2 w = mod(vW.xz, 256.0), q = w * 1.5; float n1 = fb(q + vec2(uT * 0.35, uT * 0.2)), n2 = fb(q * 1.7 - vec2(uT * 0.28, -uT * 0.31)); float caus = pow(max(1.0 - abs(n1 - n2) * 5.5, 0.0), 3.0);
  float ring = 0.5 + 0.5 * sin(r * 7.6 - uT * 4.2 + n1 * 2.4), rings = ring * ring * ring;
  vec3 V = normalize(cameraPosition - vW); float fr = pow(clamp(1.0 - V.y, 0.0, 1.0), 3.0); vec3 deep = vec3(0.012, 0.06, 0.07), c = deep * (0.5 + uSun * 0.5) + uSky * (0.05 + 0.34 * fr);
  c += vec3(0.22, 0.5, 0.5) * (caus * 0.34 + rings * 0.16) * 0.8;
  float plate = fb(w * 0.9 + 17.0), crack = 1.0 - smoothstep(0.0, 0.05, abs(vn(w * 1.3 + plate * 2.0) - 0.5)), ice = uIce * smoothstep(0.44, 0.6, plate); c = mix(c, vec3(0.1, 0.2, 0.25) * (0.5 + 0.5 * uSun) + vec3(0.14, 0.2, 0.22) * crack, ice * 0.7);
  float lip = smoothstep(0.34, 0.08, edge) * smoothstep(0.0, 0.08, edge); c += vec3(0.5, 0.62, 0.62) * lip;
  gl_FragColor = vec4(c, body * (0.6 + 0.25 * fr + 0.1 * ice)); }` })));
  /* and its rim, stood up (from 50 of Arcana): thin, so that whoever is outside is seen through it */
  const R = new THREE.BufferGeometry(), J = []; for (let i = 0; i < RIM; i++) { const a = i * 2; J.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  R.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RIM + 1) * 6), 3)); R.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array((RIM + 1) * 6), 3)); R.setIndex(J);
  rim = put(new THREE.Mesh(R, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uTime, uSun: U.uSunColor, uA: { value: 0 } },
    vertexShader: 'attribute vec3 aQ; varying vec3 vQ; varying float vD; void main(){ vQ = aQ; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: NOISE + `varying vec3 vQ; varying float vD; uniform float uT, uA; uniform vec3 uSun; void main(){ if (vQ.z < 0.99) discard; float h = clamp(vQ.y, 0.0, 1.0), n = fb(vec2(vQ.x * 2.2, h * 1.6 - uT * 1.5)), s = fb(vec2(vQ.x * 7.0, h * 0.9 - uT * 2.4));
  float top = 0.62 + 0.38 * fb(vec2(vQ.x * 1.1, uT * 0.6)), a = (0.06 + 0.24 * smoothstep(0.5, 0.78, s) + 0.1 * n) * (1.0 - smoothstep(top * 0.55, top, h)) + 0.3 * smoothstep(0.12, 0.0, h);
  gl_FragColor = vec4(vec3(0.45, 0.72, 0.76) * (0.35 + 0.65 * uSun) + 0.25 * smoothstep(0.66, 0.85, s), clamp(a * uA * smoothstep(0.6, 2.5, vD), 0.0, 0.6)); }` })));
}
/* the air as it closed on each thing that hangs: three rings behind it, that widen and are still */
function ring() {
  let n = 0; if (last || !skin.visible) { if (ripples) ripples.visible = false; return; }
  for (const s of Shots.flying) if (s.hung) for (let i = 0; i < 3 && n < RIPPLES; i++) {
    const k = smooth(i * 0.08, 0.3 + i * 0.12, s.hungT); _d.copy(s.hung).normalize(); _q.setFromUnitVectors(_z, _d); _o.copy(s.p).addScaledVector(_d, 0.2 - i * 0.3); ripples.setMatrixAt(n++, _m.compose(_o, _q, _s.setScalar(Math.max(k, 0.001) * (0.13 + i * 0.1))));
  }
  ripples.count = n; ripples.visible = n > 0; ripples.instanceMatrix.needsUpdate = true;
}
/* the water laid where the spill says it is, and its rim stood round it */
function lay(L) {
  const s = L.pool, u = pool.material.uniforms; u.uC.value.set(s.x, s.z); u.uR.value = L.r; u.uIce.value = L.solid ? 1 : 0;
  if (s.turn !== turn) { turn = s.turn; const A = pool.geometry.attributes.position, P = A.array; for (let i = 0; i < SIDE * SIDE; i++) { P[i * 3] = (i % SIDE + 0.5) * CELL; P[i * 3 + 1] = s.h[i] + 0.07; P[i * 3 + 2] = (((i / SIDE) | 0) + 0.5) * CELL; } A.needsUpdate = true; mask.image.data.set(s.mask); mask.needsUpdate = true; u.uO.value.set(s.ox, s.oz); pool.position.set(s.ox, 0, s.oz); }
  if (!L.stand || L.wall > 1) return; const A = rim.geometry.attributes, P = A.position.array, Q = A.aQ.array;
  for (let i = 0; i <= RIM; i++) { const a = i / RIM * TAU, c = Math.cos(a), n = Math.sin(a), y = s.at(s.x + c * (L.r - 0.3), s.z + n * (L.r - 0.3)); for (let k = 0; k < 2; k++) { const o = (i * 2 + k) * 3; P[o] = c * L.r; P[o + 1] = (y === null ? 0 : y - L.y) + k * 2.3; P[o + 2] = n * L.r; Q[o] = Math.round(TAU * L.r) * i / RIM; Q[o + 1] = k; Q[o + 2] = y === null ? 0 : 1; } }
  A.position.needsUpdate = A.aQ.needsUpdate = true; rim.position.set(s.x, L.y, s.z);
}
export const Looks = {
  touch: 0,
  begin(L) {
    if (L.row.look) return;   /* (it draws itself: fx/ringfx.js) */
    if (!skin) make(); last = null; drops = 0; const s = G.fx.soft;
    if (L.id === 'still') {   /* what the wind was carrying stops in it: dust and seed, that hang until it ends */
      this.k = 0; skin.position.set(L.x, L.y + 0.9, L.z);
      for (let i = 0; i < 150; i++) { const a = Math.random() * TAU, d = L.r * Math.sqrt(Math.random()) * 0.92, h = Math.random() ** 1.6 * 4.5; s.emit(L.x + Math.cos(a) * d, L.y + 0.2 + h, L.z + Math.sin(a) * d, 0, 0, 0, L.secs * (0.9 + Math.random() * 0.15), 0.03 + Math.random() * 0.035, 1.1, 1.05, 0.92, 0.75); }
    } else { this.k = 0; turn = -1; lay(L); for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, v = 1.6 + Math.random() * 2; s.emit(L.x + Math.cos(a) * 0.3, L.y + 0.15, L.z + Math.sin(a) * 0.3, Math.cos(a) * v, 1.6 + Math.random() * 2, Math.sin(a) * v, 0.7, 0.07, 0.6, 0.85, 0.9, 0.55, 9, 0.6); } }
  },
  end(L) {
    if (L.row.look) return; last = L; if (L.id !== 'still') return; const s = G.fx.soft, w = U.uWind.value;   /* and the wind comes back all at once */
    for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, d = L.r * Math.sqrt(Math.random()), v = 7 + Math.random() * 6; s.emit(L.x + Math.cos(a) * d, L.y + 0.3 + Math.random() * 2.6, L.z + Math.sin(a) * d, w.x * v + rnd(), rnd(0.6), w.y * v + rnd(), 0.8 + Math.random() * 0.5, 0.05, 1, 0.97, 0.88, 0.5, 0, 0.6); }
  },
  /* a body that the spring is mending: a few bright drops going up it */
  mend(o) { for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, r = (o.radius || 0.4) + 0.05; G.fx.glow.emit(o.pos.x + Math.cos(a) * r, o.pos.y + 0.1 + Math.random() * 0.8, o.pos.z + Math.sin(a) * r, 0, 1 + Math.random() * 0.5, 0, 0.8, 0.055, 0.35, 1.5, 1.35, 0.9, 0, 0.5); } },
  /* a shot the standing water has taken: it goes up in spray, and rings run out under it */
  took(p, v, y) { const s = G.fx.soft, k = 0.05; for (let i = 0; i < 26; i++) s.emit(p.x + rnd(0.15), p.y + rnd(0.2), p.z + rnd(0.15), v.x * k + rnd(1.3), 1 + Math.random() * 2.4, v.z * k + rnd(1.3), 0.6 + Math.random() * 0.3, 0.06, 0.7, 0.92, 0.98, 0.65, 9, 0.5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; s.emit(p.x, y + 0.12, p.z, Math.cos(a) * 1.8, 0.3, Math.sin(a) * 1.8, 0.5, 0.05, 0.7, 0.9, 0.95, 0.5, 2, 0.6); } },
  steam(x, y, z, r) { for (let i = 0; i < 46; i++) G.fx.soft.emit(x + rnd(r), y + 0.15, z + rnd(r), rnd(0.5), 1.2 + Math.random() * 1.8, rnd(0.5), 1.4 + Math.random() * 1.2, 0.26, 0.62, 0.65, 0.68, 0.15, -0.2, 0.9, 1.1); },
  clear() { RingLooks.clear(); last = null; this.k = 0; if (skin) skin.visible = pool.visible = rim.visible = ripples.visible = false; },
  update(L, dt) {
    RingLooks.after(dt); if (L && L.row.look) L = null; if (!skin) return; const s = L || last; if (!s) { skin.visible = pool.visible = rim.visible = ripples.visible = false; return; }
    this.k = damp(this.k || 0, L ? 1 : 0, L ? (s.id === 'still' ? 7 : 3.2) : 4, dt); if (!L && this.k < 0.03) { this.clear(); return; }
    const here = G.zone === s.zone; skin.visible = here && s.id === 'still'; pool.visible = here && s.id === 'spring';
    if (skin.visible) { if (s.follow) skin.position.set(s.x, s.y + 0.9, s.z); const u = skin.material.uniforms, left = L ? s.secs - s.t : 0; u.uA.value = this.k * (L && left < 1.2 ? 0.6 + 0.4 * Math.sin(left * 16) : 1); u.uK.value = L ? 1 - smooth(0, 0.5, s.t) : 0; skin.scale.setScalar(s.r * (L ? 0.15 + 0.85 * this.k : 1 + 0.12 * (1 - this.k))); }
    ring();
    rim.visible = pool.visible && !!s.stand && !(s.wall > 1);
    if (pool.visible) {
      const u = pool.material.uniforms; open = L ? Math.min(1, this.k * 1.04) : open; u.uK.value = L ? open : open * Math.max(this.k, 0.02); u.uOut.value = L ? 1 : smooth(0, 0.3, this.k); rim.material.uniforms.uA.value = L ? smooth(0.85, 1, open) : this.k * 0.6; if (!L) return; lay(L);
      drops += dt * clamp(14 * (L.r / 3.4) ** 2, 14, 80); while (drops > 1) { drops--; const a = Math.random() * TAU, d = L.r * open * Math.sqrt(Math.random()), x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d, y = L.pool.at(x, z); if (y !== null) G.fx.glow.emit(x, y + 0.1, z, 0, 0.5 + Math.random() * 0.7, 0, 0.9 + Math.random() * 0.6, 0.04, 0.3, 1.2, 1.15, 0.7, 0, 0.3); }
    }
  },
};
