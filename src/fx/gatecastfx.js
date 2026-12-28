/* global THREE */
// How the gates' casts look (game/gatecast.js; Session 3912). Nothing here decides anything. Two things of its own: the skin of the still air, a clear
// round of it that is only seen at its rim and where it was just touched; and the spring, a sheet of water laid on the ground as the ground lies, that
// opens from the hand outward and drains back into it. The rest is the game's own particles, let hang or let rise.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { NOISE } from './schoolbits.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { damp, smooth } from '../core/util.js';

const TAU = Math.PI * 2, rnd = (a = 1) => (Math.random() * 2 - 1) * a, RINGS = 12, SEG = 48;
const RIPPLES = 90, _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
let skin = null, pool = null, ripples = null, motes = 0, drops = 0, last = null;   /* `last`: the one that is going, for as long as it is still seen */

function make() {
  const put = (m) => { m.visible = false; m.frustumCulled = false; m.renderOrder = 6; G.scene.add(m); return m; };
  skin = put(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uTime, uA: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec3 vN, vV, vP; varying float vD; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: NOISE + `varying vec3 vN, vV, vP; varying float vD; uniform float uT, uA, uK; void main(){ float f = clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), rim = pow(f, 4.5); float a = atan(vP.x, vP.z);
  float vein = smoothstep(0.62, 0.8, fb(vec2(a * 2.4, vP.y * 3.0))) * 0.05, foot = smoothstep(0.16, 0.0, abs(vP.y + 0.02)) * 0.07; vec3 c = mix(vec3(0.72, 0.82, 0.86), vec3(1.25, 1.38, 1.42), rim + uK);
  gl_FragColor = vec4(c, clamp((0.015 + 0.26 * rim + vein + foot + 0.3 * uK * (0.25 + rim)) * uA * smoothstep(0.8, 4.0, vD), 0.0, 0.7)); }` })));
  ripples = put(new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 28), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }), RIPPLES));
  const g = new THREE.BufferGeometry(), P = new Float32Array((RINGS * SEG + 1) * 3), I = [];
  for (let s = 0; s < SEG; s++) { const n = (s + 1) % SEG; I.push(0, 1 + s, 1 + n); for (let r = 0; r < RINGS - 1; r++) { const a = 1 + r * SEG; I.push(a + s, a + SEG + s, a + n, a + n, a + SEG + s, a + SEG + n); } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array((RINGS * SEG + 1) * 2), 2)); g.setIndex(I);
  { const R = g.attributes.aR.array; for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEG; s++) { const i = (1 + r * SEG + s) * 2, a = s / SEG * TAU, q = (r + 1) / RINGS; R[i] = Math.cos(a) * q; R[i + 1] = Math.sin(a) * q; } }
  pool = put(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uTime, uSky: U.uSkyColor, uSun: U.uSunColor, uK: { value: 0 }, uR: { value: 3.4 } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec2 aR; varying vec2 vR; varying vec3 vW; void main(){ vR = aR; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: NOISE + `varying vec2 vR; varying vec3 vW; uniform float uT, uK, uR; uniform vec3 uSky, uSun; void main(){ float r = length(vR), a = atan(vR.y, vR.x);
  float edge = uK * (0.9 + 0.1 * fb(vec2(a * 2.0, 3.0)) * 1.6) - r; if (edge < 0.0) discard; float body = smoothstep(0.0, 0.07, edge);
  vec2 q = vW.xz * 1.5; float n1 = fb(q + vec2(uT * 0.35, uT * 0.2)), n2 = fb(q * 1.7 - vec2(uT * 0.28, -uT * 0.31)); float caus = pow(max(1.0 - abs(n1 - n2) * 5.5, 0.0), 3.0);
  float ring = 0.5 + 0.5 * sin(r * 26.0 - uT * 4.2 + n1 * 2.4), rings = ring * ring * ring * (1.0 - smoothstep(0.2, 0.95, r));
  vec3 V = normalize(cameraPosition - vW); float fr = pow(clamp(1.0 - V.y, 0.0, 1.0), 3.0); vec3 deep = vec3(0.012, 0.06, 0.07), c = deep * (0.5 + uSun * 0.5) + uSky * (0.05 + 0.34 * fr);
  c += vec3(0.22, 0.5, 0.5) * (caus * 0.34 + rings * 0.22) * (1.1 - r * 0.7); float lip = smoothstep(0.1, 0.03, edge) * smoothstep(0.0, 0.03, edge); c += vec3(0.5, 0.62, 0.62) * lip;
  gl_FragColor = vec4(c, body * (0.6 + 0.25 * fr)); }` })));
}
/* the air as it closed on each thing that hangs: three rings behind it, that widen and are still */
function ring() {
  let n = 0; if (last || !skin.visible) { if (ripples) ripples.visible = false; return; }
  for (const s of Shots.flying) if (s.hung) for (let i = 0; i < 3 && n < RIPPLES; i++) {
    const k = smooth(i * 0.08, 0.3 + i * 0.12, s.hungT); _d.copy(s.hung).normalize(); _q.setFromUnitVectors(_z, _d); _o.copy(s.p).addScaledVector(_d, 0.2 - i * 0.3); ripples.setMatrixAt(n++, _m.compose(_o, _q, _s.setScalar(Math.max(k, 0.001) * (0.13 + i * 0.1))));
  }
  ripples.count = n; ripples.visible = n > 0; ripples.instanceMatrix.needsUpdate = true;
}
/* the sheet laid on whatever is stood on there: the land, a floor, a step */
function lay(L) {
  const z = Zones[L.zone], A = pool.geometry.attributes, P = A.position.array, R = A.aR.array;
  for (let i = 0; i < P.length / 3; i++) { const x = L.x + R[i * 2] * L.r, zz = L.z + R[i * 2 + 1] * L.r; let g = z.groundAt(x, zz, L.y + 0.7); if (!(Math.abs(g - L.y) < 1.1)) g = L.y; P[i * 3] = R[i * 2] * L.r; P[i * 3 + 1] = g - L.y + 0.07; P[i * 3 + 2] = R[i * 2 + 1] * L.r; }
  A.position.needsUpdate = true; pool.position.set(L.x, L.y, L.z);
}
export const Looks = {
  touch: 0,
  begin(L) {
    if (!skin) make(); last = null; motes = 0; drops = 0; const s = G.fx.soft;
    if (L.id === 'still') {   /* what the wind was carrying stops in it: dust and seed, that hang until it ends */
      this.k = 0; skin.position.set(L.x, L.y + 0.9, L.z);
      for (let i = 0; i < 150; i++) { const a = Math.random() * TAU, d = L.r * Math.sqrt(Math.random()) * 0.92, h = Math.random() ** 1.6 * 4.5; s.emit(L.x + Math.cos(a) * d, L.y + 0.2 + h, L.z + Math.sin(a) * d, 0, 0, 0, L.secs * (0.9 + Math.random() * 0.15), 0.03 + Math.random() * 0.035, 1.1, 1.05, 0.92, 0.75); }
    } else { this.k = 0; lay(L); for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, v = 1.6 + Math.random() * 2; s.emit(L.x + Math.cos(a) * 0.3, L.y + 0.15, L.z + Math.sin(a) * 0.3, Math.cos(a) * v, 1.6 + Math.random() * 2, Math.sin(a) * v, 0.7, 0.07, 0.6, 0.85, 0.9, 0.55, 9, 0.6); } }
  },
  end(L) {
    last = L; if (L.id !== 'still') return; const s = G.fx.soft, w = U.uWind.value;   /* and the wind comes back all at once */
    for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, d = L.r * Math.sqrt(Math.random()), v = 7 + Math.random() * 6; s.emit(L.x + Math.cos(a) * d, L.y + 0.3 + Math.random() * 2.6, L.z + Math.sin(a) * d, w.x * v + rnd(), rnd(0.6), w.y * v + rnd(), 0.8 + Math.random() * 0.5, 0.05, 1, 0.97, 0.88, 0.5, 0, 0.6); }
  },
  /* a body that the spring is mending: a few bright drops going up it */
  mend(o) { for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, r = (o.radius || 0.4) + 0.05; G.fx.glow.emit(o.pos.x + Math.cos(a) * r, o.pos.y + 0.1 + Math.random() * 0.8, o.pos.z + Math.sin(a) * r, 0, 1 + Math.random() * 0.5, 0, 0.8, 0.055, 0.35, 1.5, 1.35, 0.9, 0, 0.5); } },
  steam(x, y, z, r) { for (let i = 0; i < 46; i++) G.fx.soft.emit(x + rnd(r), y + 0.15, z + rnd(r), rnd(0.5), 1.2 + Math.random() * 1.8, rnd(0.5), 1.4 + Math.random() * 1.2, 0.26, 0.62, 0.65, 0.68, 0.15, -0.2, 0.9, 1.1); },
  clear() { last = null; this.k = 0; if (skin) skin.visible = pool.visible = ripples.visible = false; },
  update(L, dt) {
    if (!skin) return; const s = L || last; if (!s) { skin.visible = pool.visible = ripples.visible = false; return; }
    this.k = damp(this.k || 0, L ? 1 : 0, L ? (s.id === 'still' ? 7 : 3.2) : 4, dt); if (!L && this.k < 0.03) { this.clear(); return; }
    const here = G.zone === s.zone; skin.visible = here && s.id === 'still'; pool.visible = here && s.id === 'spring';
    if (skin.visible) { if (s.follow) skin.position.set(s.x, s.y + 0.9, s.z); const u = skin.material.uniforms, left = L ? s.secs - s.t : 0; u.uA.value = this.k * (L && left < 1.2 ? 0.6 + 0.4 * Math.sin(left * 16) : 1); u.uK.value = L ? 1 - smooth(0, 0.5, s.t) : 0; skin.scale.setScalar(s.r * (L ? 0.15 + 0.85 * this.k : 1 + 0.12 * (1 - this.k))); }
    ring();
    if (pool.visible) {
      pool.material.uniforms.uK.value = this.k; if (L && L.how === 'take') lay(L); if (!L) return;
      drops += dt * 14; while (drops > 1) { drops--; const a = Math.random() * TAU, d = L.r * this.k * Math.sqrt(Math.random()) * 0.9; G.fx.glow.emit(L.x + Math.cos(a) * d, L.y + 0.1, L.z + Math.sin(a) * d, 0, 0.5 + Math.random() * 0.7, 0, 0.9 + Math.random() * 0.6, 0.04, 0.3, 1.2, 1.15, 0.7, 0, 0.3); }
    }
  },
};
