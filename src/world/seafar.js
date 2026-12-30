/* global THREE */
// What there is to look at a long way off on the empty legs of the sea (Session 3874). An empty sea is the rule, and seven minutes of it wants one thing or two on the
// skyline: gulls working over a shoal, a whale that breathes and goes down, the grey foot of a rain that passes by, a spar off some wreck, and by night a field of water
// that glows by itself. They are drawn and nothing else: none is solid, heard, met, named or saved, and there is never more than one of a kind.
//   Where they are is read off the day and the hour (`sights`): stations along the ways one sails, each with a chance of holding something for three hours. One that is in
// sight as its hours end stays until it is out of it, so that nothing goes while it is looked at.
import { G } from '../game/ctx.js';
import { FOG, HEAD, U } from '../render/shared.js';
import { SEA } from './sea.js';
import { SWELL, SWELL_U, Swell } from './swell.js';
import { WAYS } from './seachart.js';
import { KEEP, outOf } from './seaships-course.js';
import { Mesher, SURF } from './kit.js';
import { clamp, damp, rng, smooth } from '../core/util.js';

/* how far apart the stations are and how likely each is to hold something; `off`: how far to one side of the way, from and to; `far`: how far off it is still drawn; `day`, `night`: its share of each */
export const FAR = { every: 620, chance: 0.32, hours: 3 };
export const KINDS = {
  birds: { off: [120, 340], far: 1500, day: 3, night: 0 }, whale: { off: [170, 420], far: 1100, day: 2, night: 1.2 }, rain: { off: [2300, 3600], far: 6200, day: 1.6, night: 0 },
  spar: { off: [30, 80], far: 520, day: 1.4, night: 0.8 }, glow: { off: [60, 260], far: 1500, day: 0, night: 3 },
};
const ID = Object.keys(KINDS);
/* what is to be seen in the three hours an hour is in: { kind, x, z, r } in the world's numbers */
export function sights(day, hour, seed = 0) {
  const slot = Math.floor(hour / FAR.hours), mid = (slot + 0.5) * FAR.hours, dark = mid > 20 || mid < 5, out = [];
  WAYS.forEach((w, n) => { let at = 0; const P = w.pts; for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = Math.hypot(dx, dz); for (; at < l; at += FAR.every) {
      const R = rng(`sea:far:${seed}:${day}:${slot}:${n}:${i}:${Math.round(at)}`); if (R() > FAR.chance) continue; let sum = 0; for (const k of ID) sum += KINDS[k][dark ? 'night' : 'day']; let u = R() * sum, kind = null; for (const k of ID) { const s = KINDS[k][dark ? 'night' : 'day']; if (s && (u -= s) <= 0) { kind = k; break; } } if (!kind) continue;
      const [a, b] = KINDS[kind].off, side = R() < 0.5 ? -1 : 1, o = side * R.range(a, b), s = at + R.range(-200, 200), x = ax + dx / l * s - dz / l * o, z = az + dz / l * s + dx / l * o; if (kind !== 'rain' && (outOf(x, z) < 160 || KEEP.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 60))) continue; out.push({ kind, x, z, r: R() });
    } at -= l; } }); return out;
}

/* ---------------- how each is drawn: all of them about their own middle, on the sea ---------------- */
const uni = (o) => ({ noiseTex: U.noiseTex, uTime: U.uTime, uNight: U.uNight, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyColor: U.uSkyColor, uFogColor: U.uFogColor, uFogSun: U.uFogSun, uFogDensity: U.uFogDensity, uFogHeight: U.uFogHeight, uFogFlat: U.uFogFlat, uK: { value: 0 }, ...o });
const shader = (vertexShader, fragmentShader, o = {}, more = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...uni(o) }, vertexShader, fragmentShader, side: THREE.DoubleSide, transparent: true, depthWrite: false, ...more });
function birds() {
  /* forty gulls, each four corners of a wing and a wing: round and round over the shoal at their own heights, and one here and there stooping to the water */
  const p = [], q = [], R = rng('sea:far:birds'); for (let i = 0; i < 40; i++) { const a = R(), r = 8 + R() * 46, h = 5 + R() * 24, f = [a, r, h, R()]; for (const t of [[0, 0, -0.3], [1, 0, 0.05], [0, 0, 0.3], [0, 0, 0.3], [-1, 0, 0.05], [0, 0, -0.3]]) { p.push(...t); q.push(...f); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aBird', new THREE.Float32BufferAttribute(q, 4));
  const m = new THREE.Mesh(g, shader(/* glsl */`${HEAD}
attribute vec4 aBird; varying float vUp; varying vec3 vW;
void main(){ float w = (0.16 + 0.12 * aBird.w) * (aBird.w > 0.5 ? 1.0 : -1.0), a = aBird.x * 6.2832 + uTime * w; float dive = pow(max(sin(uTime * 0.31 + aBird.x * 40.0), 0.0), 14.0); vec3 c = vec3(cos(a) * aBird.y, mix(aBird.z + 2.5 * sin(uTime * 0.7 + aBird.x * 19.0), 1.4, dive), sin(a) * aBird.y * 0.8);
  vec2 d = vec2(-sin(a), cos(a)) * sign(w), s = vec2(-d.y, d.x); float flap = sin(uTime * (5.0 + 2.0 * aBird.w) + aBird.x * 30.0) * smoothstep(-0.2, 0.6, sin(uTime * 0.5 + aBird.x * 11.0)); float k = 2.1; vec3 v = c + vec3(s.x * position.x + d.x * position.z, 0.0, s.y * position.x + d.y * position.z) * k; v.y += abs(position.x) * (0.18 + 0.5 * flap) * k;
  vUp = abs(position.x); vec4 W = modelMatrix * vec4(v, 1.0); vW = W.xyz; gl_Position = projectionMatrix * viewMatrix * W; }`, /* glsl */`${HEAD}
${FOG}
uniform float uK; varying float vUp; varying vec3 vW; void main(){ vec3 c = mix(vec3(0.5), vec3(0.1, 0.11, 0.13), smoothstep(0.2, 0.7, vUp)) * (uSkyColor * 0.9 + uSunColor * 0.22); gl_FragColor = vec4(applyFog(c, vW), uK); }`)); m.renderOrder = 4; return m;
}
function rain() {
  /* a curtain of rain under its own cloud, a mile and a half across: one sheet, turned to the eye */
  const g = new THREE.PlaneGeometry(2600, 900); g.translate(0, 435, 0); const m = new THREE.Mesh(g, shader('varying vec2 vQ; varying vec3 vW; void main(){ vQ = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', /* glsl */`${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform float uK; varying vec2 vQ; varying vec3 vW;
void main(){ float x = vQ.x * 2.0 - 1.0, y = vQ.y, s = x + (y - 0.4) * 0.22; float big = texture2D(noiseTex, vec2(s * 0.31 + uTime * 0.0012, 0.37)).r, thin = texture2D(noiseTex, vec2(s * 1.7 + 0.2, y * 0.05 + uTime * 0.012)).g, cl = texture2D(noiseTex, vec2(x * 0.42 - uTime * 0.0015, y * 0.55)).r;
  float fall = smoothstep(0.92, 0.3, abs(s) + (big - 0.5) * 0.7) * (0.62 + 0.5 * thin) * smoothstep(0.8, 0.55, y); float cloud = smoothstep(0.42, 0.6, y + (cl - 0.5) * 0.3) * smoothstep(1.0, 0.74, y + (cl - 0.5) * 0.4) * smoothstep(1.0, 0.6, abs(x) + (cl - 0.5) * 0.6);
  float a = max(fall * 0.8, cloud * 0.92) * uK; if (a < 0.004) discard; vec3 c = mix(uFogColor * 0.5, uSkyColor * 0.36 + 0.02, 0.45) * mix(1.0, 0.8, cloud); gl_FragColor = vec4(mix(c, uFogColor, 0.05), a); }`));
  m.renderOrder = 2; return m;
}
function whale() {
  /* her back, and what she breathes out */
  const o = new THREE.Group(), M = new Mesher(3); M.ink(0x2c343b, SURF.plain, 0.06); const N = 12, S = 8, r = (t) => 1.75 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.78))), 0.7), at = (i, j) => { const t = i / N, a = j / S * Math.PI, z = -8 + 16 * t; return [Math.cos(a) * r(t), Math.sin(a) * r(t) * 0.8 - 0.28 * ((z / 8) ** 2) * 3, z]; }; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) M.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); M.quad([0, 1.0, 2.2], [0, 1.9, 3.4], [0, 1.0, 4.0], [0, 0.6, 3.0]); const b = M.mesh('sea:far:whale:back'); b.matrixAutoUpdate = true; b.castShadow = false; o.add(b);
  const g = new THREE.PlaneGeometry(4.6, 7); g.translate(0, 3.4, 0); const j = new THREE.Mesh(g, shader('uniform float uAge; varying vec2 vQ; varying vec3 vW; void main(){ vQ = uv; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, f = normalize(vec3(cameraPosition.x - c.x, 0.0, cameraPosition.z - c.z)); vec3 w = c + vec3(f.z, 0.0, -f.x) * position.x * (0.5 + 0.5 * uAge) + vec3(0.0, position.y * min(1.0, uAge * 4.0) - uAge * uAge * 1.2, 0.0) + vec3(1.6, 0.0, 1.2) * uAge * uAge; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }', /* glsl */`${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform float uK, uAge; varying vec2 vQ; varying vec3 vW; void main(){ float x = vQ.x * 2.0 - 1.0, y = vQ.y, n = texture2D(noiseTex, vec2(x * 0.3, y * 0.4 - uAge * 0.25)).r; float w = 0.14 + 0.7 * pow(y, 0.8); float a = smoothstep(w, w * 0.2, abs(x) + (n - 0.5) * 0.4) * smoothstep(1.0, 0.62, y) * (0.55 + 0.7 * n) * pow(max(1.0 - uAge, 0.0), 1.3) * uK; if (a < 0.005) discard; gl_FragColor = vec4(applyFog(vec3(0.95) * (uSkyColor * 0.95 + uSunColor * 0.2 + 0.03), vW), a * 0.85); }`, { uAge: { value: 1 } }));
  j.position.set(0, 1.2, -5); j.frustumCulled = false; o.add(j); o.back = b; o.jet = j; return o;
}
function spar() {
  const M = new Mesher(8), R = rng('sea:far:spar'); M.ink(0x4a4034, SURF.wood, 0.14); const log = (a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), s = [d[2] / l, 0, -d[0] / l], u = [0, 1, 0], n = 7, P = (c, r, k) => { const t = k / n * 6.2832, x = Math.cos(t) * r, y = Math.sin(t) * r; return [c[0] + s[0] * x + u[0] * y, c[1] + u[1] * y, c[2] + s[2] * x]; }; for (let k = 0; k < n; k++) M.quad(P(a, r0, k), P(a, r0, k + 1), P(b, r1, k + 1), P(b, r1, k)); };
  log([0, 0, -7], [0.3, 0.12, 6.4], 0.34, 0.24); log([-3.6, 0.05, -2.2], [3.1, 0.35, -1.2], 0.15, 0.12); for (let i = 0; i < 5; i++) log([R.range(-0.1, 0.1), 0.1, 6.3], [R.range(-0.2, 0.6), R.range(0, 0.35), R.range(6.8, 7.4)], 0.09, 0.02); M.ink(0x8d8468, SURF.cloth, 0.14); for (let i = 0; i < 6; i++) { const x = -3.2 + i * 0.95; M.cloth([x, 0.22, -2 + i * 0.13], [x + 0.95, 0.24, -1.9 + i * 0.13], [x + 0.9, -0.2, 0.4 + 0.5 * R()], [x, -0.2, 0.3 + 0.5 * R()], 0); } M.ink(0x2f3a25, SURF.cloth, 0.2); for (let i = 0; i < 14; i++) { const z = R.range(-6.5, 6), x = R.range(0.2, 0.34) * (i % 2 ? 1 : -1); M.quad([x, 0.12, z], [x, 0.12, z + 0.3], [x * 2.4, -0.5, z + 0.35], [x * 2.4, -0.5, z - 0.05]); }
  const m = M.mesh('sea:far:spar'); m.matrixAutoUpdate = true; m.rotation.order = 'YXZ'; return m;
}
function glow() {
  /* a round of the sea itself, lit from within where the swell breaks the skin of it */
  const n = 40, p = [], I = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= 48; k++) { const r = Math.pow(i / n, 1.1), a = k / 48 * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i && k) { const c = i * 49 + k, d = c - 49; I.push(d - 1, d, c, d - 1, c, c - 1); } } const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G3.setIndex(I);
  const m = new THREE.Mesh(G3, shader(`${SWELL}
varying vec2 vQ, vP; varying float vH, vD; void main(){ vec4 w = modelMatrix * vec4(position.x * 210.0, 0.0, position.z * 130.0, 1.0); vQ = position.xz; vP = w.xz; vH = swellAt(w.xz); vD = distance(cameraPosition, w.xyz); w.y = vH + 0.12 + vD * 0.0035; gl_Position = projectionMatrix * viewMatrix * w; }`, /* glsl */`uniform sampler2D noiseTex; uniform float uTime, uK, uNight; varying vec2 vQ, vP; varying float vH, vD;
void main(){ float a = texture2D(noiseTex, vP * 0.0042 + uTime * 0.0011).r, b = texture2D(noiseTex, vP * vec2(0.021, 0.017) - uTime * vec2(0.006, 0.004)).g, c = texture2D(noiseTex, vP * 0.093 + uTime * vec2(0.021, -0.013)).r; float in_ = smoothstep(1.0, 0.25, length(vQ) + (a - 0.5) * 1.1); in_ *= smoothstep(1.0, 0.75, length(vQ)); float veins = smoothstep(0.5, 0.78, b * 0.6 + c * 0.45) * 0.55 + 0.05 + 0.4 * smoothstep(0.3, 1.4, vH); float k = in_ * veins * uK * smoothstep(0.35, 0.9, uNight) * (1.0 - 0.5 * smoothstep(500.0, 1500.0, vD)); gl_FragColor = vec4(vec3(0.04, 0.27, 0.3) * k, 0.0); }`, { ...SWELL_U }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }));
  m.renderOrder = 6 /* after the sea, which is 5 and would lie over it */; return m;
}
const MAKE = { birds, rain, whale, spar, glow };

export const FarSights = {
  off: false, root: null, key: '', list: [], on: {},
  /* asked once a step while the sea is what is sailed */
  update(dt) {
    const S = G.S.w, h = G.sky.hour, key = `${S.day || 1}:${Math.floor(h / FAR.hours)}:${S.seed || 0}`; if (key !== this.key) { this.key = key; this.list = sights(S.day || 1, h, S.seed || 0); }
    const here = !this.off && G.zone === 'sea', e = G.player.pos, o = SEA.origin; if (!this.root) { if (!here) return; this.root = new THREE.Group(); this.root.name = 'sea:far'; G.scene.add(this.root); } this.root.visible = here; if (!here) return;
    for (const k of ID) {
      const K = KINDS[k]; let q = this.on[k]; const d2 = (s) => Math.hypot(s.x - o[0] - e.x, s.z - o[1] - e.z); if (q && q.s && q.k <= 0 && d2(q.s) > K.far) { q.s = null; q.o.visible = false; }
      if (!q || !q.s) { let s = null, b = K.far * 0.97; for (const c of this.list) if (c.kind === k) { const d = d2(c); if (d < b && !(k === 'rain' && d < 1500)) { b = d; s = c; } } if (!s) continue; if (!q) { q = this.on[k] = { o: MAKE[k](), k: 0, s: null, t: 0, dx: 0, dz: 0 }; q.o.name = 'sea:far:' + k; q.o.frustumCulled = false; this.root.add(q.o); } q.s = s; q.k = 0; q.t = s.r * 30; q.dx = q.dz = 0; q.o.visible = true; }
      this.move(k, q, dt, q.s.x - o[0] + q.dx, q.s.z - o[1] + q.dz, d2(q.s), K);
    }
  },
  move(k, q, dt, x, z, d, K) {
    /* it comes up out of the distance and goes back into it; the fog that stays has nothing in it to see */
    const w = G.weather && G.weather.now, dim = (1 - (G.fogK || 0)) * (1 - 0.8 * (w ? w.mist : 0)) * (k === 'rain' || k === 'birds' ? 1 - (w ? Math.min(1, w.rain * 2.5) : 0) : 1) /* (in the rain itself no other is seen, and the gulls are ashore) */, to = smooth(K.far, K.far * 0.8, d) * dim * (k === 'rain' ? smooth(1100, 1700, d) * (1 - U.uNight.value) : 1); q.k = Math.abs(to - q.k) < 0.004 ? to : damp(q.k, to, 0.5, dt); q.t += dt; const m = q.o; m.visible = q.k > 0.003;
    if (!m.visible) return; if (m.material && m.material.uniforms) m.material.uniforms.uK.value = q.k; m.position.set(x, 0, z);
    if (k === 'rain') m.rotation.y = Math.atan2(G.camera.position.x - x, G.camera.position.z - z);
    if (k === 'birds') m.position.y = Math.max(0, Swell.at(x, z));
    if (k === 'whale') {
      /* three breaths and a long time down; and down she stays while anybody is near */
      const T = q.t % 64, up = T < 30 ? Math.max(0, Math.sin(T / 10 * Math.PI * 2 - 1.2)) : 0, shy = smooth(60, 130, d), j = m.jet.material.uniforms, b = T < 30 ? (T % 10) - 2.2 : -1; m.rotation.y = q.s.r * 6.28; m.position.x -= Math.sin(m.rotation.y) * (T - 20) * 0.9; m.position.z -= Math.cos(m.rotation.y) * (T - 20) * 0.9; m.back.position.y = -2.6 + 2.75 * up * shy + Swell.at(m.position.x, m.position.z); m.back.rotation.x = 0.16 * Math.cos(T / 10 * Math.PI * 2 - 1.2); m.back.visible = up * shy > 0.02;
      j.uAge.value = clamp(b / 3.4, 0, 1); j.uK.value = q.k * shy; m.jet.visible = b > 0 && b < 3.4; m.jet.position.y = Swell.at(m.position.x, m.position.z) + 0.3;
    }
    if (k === 'spar') {
      /* a hull or a swimmer shoulders it aside, as the small ice is */
      const s = G.sail, push = (px, pz, r) => { const a = x - px, b = z - pz, l = Math.hypot(a, b) || 1; if (l < r) { q.dx += a / l * (r - l) * Math.min(1, dt * 3); q.dz += b / l * (r - l) * Math.min(1, dt * 3); } }; if (s && s.on) for (const t of [-10, 0, 10]) push(s.x + Math.sin(s.yaw) * t, s.z + Math.cos(s.yaw) * t, 11); if (e2() < 3) push(G.player.pos.x, G.player.pos.z, 7);
      const yaw = q.s.r * 6.28 + 0.05 * Math.sin(G.t * 0.2), c = Math.cos(yaw), n = Math.sin(yaw), a = Swell.at(x - n * 5, z - c * 5), b = Swell.at(x + n * 5, z + c * 5); m.position.y = (a + b) / 2 - 0.08; m.rotation.set(Math.atan2(a - b, 10), yaw, 0.12 * Math.sin(G.t * 0.7)); m.scale.setScalar(Math.max(0.001, smooth(0, 0.15, q.k)));
    }
  },
  end() { if (this.root) this.root.visible = false; },
};
const e2 = () => G.player.pos.y;
G.FarSights = FarSights;
