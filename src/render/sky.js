/* global THREE */
// The sky and the light: one clock drives the sun, the dome's colours, the fog and the two lights.
import { U, MURK } from './shared.js';
import { clamp, lerp, smooth } from '../core/util.js';
import { region } from '../world/land.js';   // a region's own light, `fair`: { keys, fog, bank, sat } (the Gilded Coast's, world/coast-skyline.js; Session 3758)

// Keyed by the sun's height (sin of its elevation). Colours are linear.
const KEYS = [
  { e: -0.35, zen: [0.004, 0.009, 0.03], hor: [0.018, 0.035, 0.08], sun: [0.3, 0.42, 0.8], sunI: 0.55, amb: [0.16, 0.24, 0.5], ambI: 0.75, gnd: [0.03, 0.04, 0.07], glow: [0.05, 0.07, 0.14], cl: [0.07, 0.1, 0.19], cd: [0.012, 0.02, 0.045] },
  { e: -0.1, zen: [0.03, 0.045, 0.16], hor: [0.3, 0.17, 0.2], sun: [0.4, 0.4, 0.7], sunI: 0.3, amb: [0.3, 0.3, 0.55], ambI: 0.9, gnd: [0.08, 0.06, 0.08], glow: [0.8, 0.3, 0.16], cl: [0.55, 0.3, 0.3], cd: [0.07, 0.06, 0.13] },
  { e: 0.03, zen: [0.1, 0.17, 0.42], hor: [0.95, 0.5, 0.24], sun: [1.0, 0.5, 0.22], sunI: 2.2, amb: [0.5, 0.45, 0.6], ambI: 1.2, gnd: [0.2, 0.13, 0.08], glow: [1.4, 0.6, 0.22], cl: [1.25, 0.72, 0.42], cd: [0.2, 0.15, 0.24] },
  { e: 0.2, zen: [0.13, 0.27, 0.62], hor: [0.78, 0.68, 0.56], sun: [1.0, 0.78, 0.52], sunI: 3.3, amb: [0.5, 0.62, 0.9], ambI: 1.5, gnd: [0.26, 0.2, 0.11], glow: [1.0, 0.72, 0.42], cl: [1.2, 1.02, 0.84], cd: [0.34, 0.36, 0.5] },
  { e: 0.55, zen: [0.11, 0.3, 0.74], hor: [0.5, 0.68, 0.9], sun: [1.0, 0.93, 0.8], sunI: 3.7, amb: [0.56, 0.68, 0.96], ambI: 1.6, gnd: [0.27, 0.24, 0.13], glow: [0.75, 0.7, 0.6], cl: [1.15, 1.12, 1.08], cd: [0.4, 0.47, 0.64] },
  { e: 1.0, zen: [0.1, 0.29, 0.76], hor: [0.48, 0.68, 0.92], sun: [1.0, 0.95, 0.86], sunI: 3.8, amb: [0.56, 0.68, 0.96], ambI: 1.65, gnd: [0.27, 0.25, 0.14], glow: [0.7, 0.68, 0.62], cl: [1.15, 1.13, 1.1], cd: [0.42, 0.5, 0.66] },
];
export const DAY = KEYS;
const KEYSN = ['zen', 'hor', 'sun', 'amb', 'gnd', 'glow', 'cl', 'cd'];

const VERT = /* glsl */`
varying vec3 vDir;
void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 5000.0 + cameraPosition, 1.0); gl_Position = p.xyww; }
`;
const FRAG = MURK + /* glsl */`
uniform vec3 uFogColor; uniform float uFogDensity;
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uGlow; uniform vec3 uCloudLit; uniform vec3 uCloudDark;
uniform float uNight; uniform float uCover; uniform float uTime; uniform float uCorrupt; uniform float uSunDisc; uniform float uBank; uniform vec3 uAway; uniform sampler2D noiseTex;
varying vec3 vDir;
float cloudD(vec2 uv){ return texture2D(noiseTex, uv).r * 0.6 + texture2D(noiseTex, uv * 2.9 + 0.31).g * 0.28 + texture2D(noiseTex, uv * 7.3 + 0.7).b * 0.12; }
/* one of a ring of clouds that stand round the horizon (Session 3758), each flat at its foot and heaped above: x how deep in it this is, y how far
   up it. s stand in the ring, a whole number, or the sky has a seam; the foot at foot, the highest top over it */
vec2 heap(float az, float el, float s, float foot, float top, float seed){
  float up = (el - foot) / top; if (up < -0.1 || up > 1.35) return vec2(-1.0, 0.0);
  float a = az * s, id = mod(floor(a), s), f = fract(a) - 0.5; vec3 r = fract(sin(vec3(id * 1.3 + seed, id * 2.7 + seed * 3.1, id * 4.1 + seed * 7.7)) * 43758.5453);
  if (r.x < 0.26) return vec2(-1.0, 0.0);
  float w = 0.27 + 0.17 * r.y, x = (f - (r.z - 0.5) * (0.96 - 2.0 * w)) / w, M = s * 3.0; vec2 p = vec2(az, el * 0.159) * M;
  float big = texture2D(noiseTex, p * 0.5 + seed * 0.13).r, billow = abs(texture2D(noiseTex, p).r - 0.5) * 1.5 + abs(texture2D(noiseTex, p * 1.0 + 0.21).g - 0.5) * 0.62 + abs(texture2D(noiseTex, p * 2.0 + 0.6).g - 0.5) * 0.2;
  float h = pow(max(1.0 - x * x, 0.0), 0.8) * (0.5 + 0.5 * fract(r.x * 7.3)) * (0.3 + 1.15 * big) * (0.72 + 0.9 * billow) - 0.45 * max(up - 0.5, 0.0);
  return vec2((h - max(up, 0.0)) * top, up);
}
void main(){
  vec3 dir = normalize(vDir);
  float up = dir.y;
  /* the low sky away from the sun may have a colour of its own (away, in a region's light): gold in the west and blue in the east */
  vec3 hor = uBank > 0.0 ? mix(uAway, uHorizon, smoothstep(-0.75, 0.75, dot(normalize(dir.xz + vec2(1e-5)), normalize(uSunDir.xz + vec2(1e-5))))) : uHorizon;
  vec3 col = mix(hor, uZenith, pow(clamp(up, 0.0, 1.0), 0.42));
  col = mix(col, hor * 0.9, smoothstep(0.0, -0.2, up));
  float sd = max(dot(dir, uSunDir), 0.0);
  col += uGlow * (pow(sd, 7.0) * 0.3 + pow(sd, 80.0) * 0.9);
  float cov = 0.0;
  if (up > -0.03) {
    vec2 uv = dir.xz / (up + 0.13) * 0.085 + uTime * vec2(0.0016, 0.0007);
    float d = cloudD(uv);
    cov = smoothstep(uCover, uCover + 0.2, d);
    vec2 sdir = normalize(uSunDir.xz + vec2(1e-4)) * 0.024;
    float d2 = cloudD(uv + sdir);
    float lit = clamp((d - d2) * 5.5 + 0.5, 0.0, 1.0);
    lit = mix(lit, 1.0, (1.0 - smoothstep(uCover, uCover + 0.34, d)) * 0.6);
    vec3 cc = mix(uCloudDark, uCloudLit, lit);
    cc += uGlow * pow(sd, 10.0) * 0.55;
    cov *= smoothstep(-0.03, 0.14, up) * 0.95;
    col = mix(col, cc, cov);
  }
  if (uBank > 0.0 && up > 0.0 && up < 0.55) {
    float az = atan(dir.z, dir.x) / 6.2831853 + 0.5, sw = dot(normalize(vec2(-dir.z, dir.x)), uSunDir.xz) > 0.0 ? 1.0 : -1.0;
    for (int i = 0; i < 4; i++) {
      float s = i == 0 ? 26.0 : i == 1 ? 15.0 : i == 2 ? 9.0 : 7.0, foot = i == 0 ? 0.014 : i == 1 ? 0.038 : i == 2 ? 0.078 : 0.17, top = i == 0 ? 0.05 : i == 1 ? 0.12 : i == 2 ? 0.22 : 0.2, sd2 = float(i) * 3.7 + 1.3, k = uBank * (i == 3 ? 0.9 : 1.0);
      float z = az + uTime * 0.00003 * float(i + 1); vec2 d = heap(z, up, s, foot, top, sd2);
      float a = smoothstep(0.0, top * (i > 1 ? 0.12 : 0.07), d.x) * smoothstep(-0.02, 0.03, d.y); if (a <= 0.0) continue;
      float e = top * 0.12; vec2 d2 = heap(z + sw * e * 0.1, up + e, s, foot, top, sd2);
      float lit = clamp((d.x - max(d2.x, -e) - e * 0.4) / e * 0.75 + 0.5, 0.0, 1.0); lit = mix(lit, 1.0, 0.4 * smoothstep(top * 0.14, 0.0, d.x)); lit *= smoothstep(0.03, 0.42, d.y);
      vec3 cc = mix(mix(uCloudDark, hor, 0.22) * mix(0.8, 1.02, smoothstep(0.0, 0.3, d.y)), uCloudLit * 1.16, lit); cc += uGlow * pow(sd, 6.0) * 0.35; cc = mix(cc, hor, (i == 0 ? 0.5 : i == 1 ? 0.26 : 0.1) + 0.3 * smoothstep(0.06, 0.0, up));
      a *= k; col = mix(col, cc, a); cov = max(cov, a);
    }
  }
  col += vec3(1.0, 0.9, 0.75) * uSunDisc * smoothstep(0.99955, 0.99985, sd) * (1.0 - cov);
  if (uNight > 0.01) {
    vec3 q = dir * 190.0; vec3 id = floor(q); vec3 f = fract(q) - 0.5;
    float h = fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float star = step(0.9962, h) * smoothstep(0.3, 0.0, length(f)) * (0.4 + 0.6 * fract(h * 91.7));
    col += vec3(0.9, 0.95, 1.0) * star * uNight * 2.2 * (1.0 - cov) * smoothstep(0.0, 0.2, up);
    float md = max(dot(dir, uMoonDir), 0.0);
    col += vec3(0.75, 0.82, 1.0) * (smoothstep(0.9992, 0.9995, md) * 2.4 + pow(md, 300.0) * 0.4) * uNight * (1.0 - cov * 0.85);
  }
  float g = dot(col, vec3(0.3, 0.55, 0.15));
  col = mix(col, vec3(g) * vec3(0.92, 0.84, 1.02) + vec3(0.02, 0.0, 0.035) * g, uCorrupt * 0.8);
  if (uMurk.w > 0.0) { vec4 m = murkOn(dir, 1e5, uSunDir); if (m.a > 0.0) { float far_ = 1.0 - exp(-uFogDensity * length(cameraPosition.xz - uMurk.xy)); col = mix(col, mix(m.rgb, uFogColor, far_ * 0.75), m.a); } }   /* a bank of fog that stands on the sea (Session 3817) */
  gl_FragColor = vec4(col, 1.0);
}
`;

export class Sky {
  constructor(scene) {
    this.hour = 9.2; this.dayLength = 2400;       // seconds of play for a full day
    this.cover = 0.5;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, side: THREE.BackSide,
      uniforms: {
        uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
        uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3() }, uMoonDir: { value: new THREE.Vector3() },
        uNight: { value: 0 }, uCover: { value: 0.5 }, uSunDisc: { value: 30 }, uBank: { value: 0 }, uAway: { value: new THREE.Color() }, uTime: U.uTime, uCorrupt: U.uCorrupt, noiseTex: U.noiseTex, uMurk: U.uMurk, uMurkB: U.uMurkB, uMurkC: U.uMurkC, uFogColor: U.uFogColor, uFogDensity: U.uFogDensity,
      },
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.mat);
    this.dome.frustumCulled = false; this.dome.renderOrder = 1000;
    scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048); s.bias = -0.00012; s.normalBias = 0.03;   /* five centimetres down the light's way, not twenty: a shadow began that far from what threw it (Session 3654) */
    s.radius = 2.2;
    this.range = 62;
    Object.assign(s.camera, { left: -this.range, right: this.range, top: this.range, bottom: -this.range, near: 1, far: 420 });
    s.camera.updateProjectionMatrix();
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    scene.add(this.sun, this.sun.target, this.hemi);
    this.sunDir = new THREE.Vector3(); this.lightDir = new THREE.Vector3();
    this.k = {}; for (const n of KEYSN) this.k[n] = [0, 0, 0];
    this.interior = null;
    this._r = new THREE.Vector3(); this._u = new THREE.Vector3();
  }
  // An interior replaces the sky's light with its own: { amb:[r,g,b], ambI, gnd, fog:[r,g,b], fogD, key:[r,g,b], keyI, dir:Vector3 }
  setInterior(def) { this.interior = def; this.dome.visible = !def; }
  update(dt, focus) {
    this.hour = (this.hour + (dt * 24) / this.dayLength) % 24;
    const a = ((this.hour - 6) / 12) * Math.PI;
    this.sunDir.set(Math.cos(a), Math.sin(a) * 1.15, Math.sin(a) * 0.62 + 0.12).normalize();
    const air = region().waters || null; if (air) air.sun(this.sunDir);   /* the wide sea's five waters, each with a sky of its own, laid over the day's by how far in one is (world/seawaters-live.js; Session 4173) */
    const e = this.sunDir.y;
    const fair = region().fair || null, keys = fair ? fair.keys : KEYS;
    let i = 0; while (i < keys.length - 2 && e > keys[i + 1].e) i++;
    const A = keys[i], B = keys[i + 1], t = clamp((e - A.e) / (B.e - A.e), 0, 1);
    for (const n of KEYSN) for (let c = 0; c < 3; c++) this.k[n][c] = lerp(A[n][c], B[n][c], t);
    const own = air ? air.paint(this, this.k, e) : null, sunI = lerp(A.sunI, B.sunI, t) * (own ? own.sun : 1), ambI = lerp(A.ambI, B.ambI, t) * (own ? own.amb : 1);
    const night = smooth(0.02, -0.16, e);
    const m = this.mat.uniforms, k = this.k;
    m.uZenith.value.fromArray(k.zen); m.uHorizon.value.fromArray(k.hor); m.uGlow.value.fromArray(k.glow);
    m.uCloudLit.value.fromArray(k.cl); m.uCloudDark.value.fromArray(k.cd);
    m.uSunDir.value.copy(this.sunDir); m.uMoonDir.value.set(-this.sunDir.x * 0.8, Math.max(0.35, -this.sunDir.y), -this.sunDir.z * 0.6 + 0.3).normalize();
    if (this.moonAt) m.uMoonDir.value.copy(this.moonAt);   /* one night's own moon, and how full it is (`moon`): game/chase.js sets both and clears them; Session 3652 */
    m.uNight.value = night; m.uCover.value = this.cover; m.uBank.value = fair ? fair.bank : 0; this.fair = fair; if (fair) { const p = A.away || A.hor, q = B.away || B.hor; m.uAway.value.setRGB(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)); } m.uSunDisc.value = 34 * smooth(-0.03, 0.05, e); if (own) { m.uBank.value = own.bank; m.uSunDisc.value *= own.disc; m.uAway.value.copy(m.uHorizon.value); }

    // by day the sun lights the land; by night the moon does, from the other side
    this.lightDir.copy(e > -0.04 ? this.sunDir : m.uMoonDir.value);
    const horizonDip = e > -0.04 ? smooth(-0.04, 0.05, e) : smooth(-0.04, -0.14, e);
    const it = this.interior;
    if (it) {
      this.sun.color.fromArray(it.key); this.sun.intensity = it.keyI; this.lightDir.copy(it.dir);
      this.hemi.color.fromArray(it.amb); this.hemi.groundColor.fromArray(it.gnd); this.hemi.intensity = it.ambI;
      U.uFogColor.value.fromArray(it.fog); U.uFogSun.value.fromArray(it.fog); U.uFogDensity.value = it.fogD; U.uFogHeight.value.set(it.fogY || 0, it.fogB || 0.0001);   /* (`fogB`: a room whose fog thins with height, the Old Gate's hall; Session 3528) */
      U.uSkyColor.value.fromArray(it.rim || it.amb);
    } else {
      this.sun.color.fromArray(k.sun); this.sun.intensity = sunI * horizonDip * (e > -0.04 ? 1 : this.moon ?? 1);
      this.hemi.color.fromArray(k.amb); this.hemi.groundColor.fromArray(k.gnd); this.hemi.intensity = ambI;
      const c = U.uCorrupt.value;
      U.uFogColor.value.setRGB(lerp(k.hor[0], k.zen[0], 0.22), lerp(k.hor[1], k.zen[1], 0.22), lerp(k.hor[2], k.zen[2], 0.22));
      if (fair) { const w = m.uAway.value; U.uFogColor.value.setRGB(lerp(lerp(w.r, k.hor[0], 0.3), k.zen[0], 0.2), lerp(lerp(w.g, k.hor[1], 0.3), k.zen[1], 0.2), lerp(lerp(w.b, k.hor[2], 0.3), k.zen[2], 0.2)); }   /* the haze is the low sky's away from the sun; toward it, uFogSun */
      if (c > 0) { const g = U.uFogColor.value; const l = g.r * 0.3 + g.g * 0.55 + g.b * 0.15; g.lerp(new THREE.Color(l * 0.95, l * 0.85, l * 1.05), c * 0.8); }
      U.uFogSun.value.setRGB(k.glow[0] * 0.8 + k.hor[0] * 0.4, k.glow[1] * 0.8 + k.hor[1] * 0.4, k.glow[2] * 0.8 + k.hor[2] * 0.4);
      U.uFogDensity.value = lerp(0.00042, 0.0007, night) * (1 + c * 1.2) * (fair ? fair.fog : own ? own.fog : 1); U.uFogHeight.value.set(0, 0.011);
      U.uSkyColor.value.setRGB(k.amb[0] * ambI * 0.5, k.amb[1] * ambI * 0.5, k.amb[2] * ambI * 0.5);
    }
    U.uSunDir.value.copy(this.lightDir); U.uNight.value = it ? 1 : smooth(0.12, -0.08, e); this.night = night; this.elev = e;
    U.uSunColor.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);

    // the shadow box rides with the focus, snapped to its own texels so edges do not crawl
    const sc = this.sun.shadow.camera, texel = (this.range * 2) / this.sun.shadow.mapSize.x;
    this._r.set(0, 1, 0).cross(this.lightDir).normalize(); if (this._r.lengthSq() < 0.01) this._r.set(1, 0, 0);
    this._u.copy(this.lightDir).cross(this._r).normalize();
    const px = Math.round(focus.dot(this._r) / texel) * texel, py = Math.round(focus.dot(this._u) / texel) * texel, pz = focus.dot(this.lightDir);
    this.sun.target.position.set(0, 0, 0).addScaledVector(this._r, px).addScaledVector(this._u, py).addScaledVector(this.lightDir, pz);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.lightDir, 200);
    this.sun.target.updateMatrixWorld(); sc.updateMatrixWorld();
    this.dome.position.set(0, 0, 0);
  }
}
