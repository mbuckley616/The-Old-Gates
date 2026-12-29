/* global THREE */
// What it looks like under the water (Session 3614; game/diving.js, on the diving test's links alone).
//
// It is there only while the eye is under: then the world's own haze becomes the water's, thick and green, so that what is near
// is clear and what is thirty metres off is gone; the sky is put away and nothing is drawn past what can be seen, which is why a
// frame under water costs less than one over it; the water's top is seen from beneath, a bright moving skin with
// the sky in a round window over your head and the dark sea given back outside it; and one more pass over the picture lays the
// light on it: what the depth takes (the red first), the bright moving net on whatever faces up, faint shafts, and the dark that
// closes in from the edges as the breath goes. Beside that a haze of motes, bubbles, and a few fish about the ship.
// With the eye over water none of it is asked for, and with the test off none of it exists. Every number is a first guess.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { Zones } from '../world/collide.js';
import { AT, POCKET, HOLLOW, rockAt } from '../world/searock.js';
import { SHIP, within } from '../world/divesite.js';
import { sat, lerp, damp } from '../core/util.js';

const V3 = THREE.Vector3, SEE = 130, MOTES = 700, BUB = 320, FISH = 46;
const PASS = /* glsl */`
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D noiseTex; uniform mat4 uInvVP; uniform vec3 uCam; uniform vec3 uSun; uniform float uTime; uniform float uDens; uniform float uDay; uniform float uClose; uniform float uPulse; uniform float uOpen; uniform vec3 uRay; uniform float uRush; uniform float uDeep; uniform vec3 uMurk; uniform vec4 uBeast; varying vec2 vUv;
/* the net of light the moving top throws down: where two slow noises meet */
float net(vec2 p, float t){
  float a = texture2D(noiseTex, p * 0.031 + t * vec2(0.0062, 0.0041)).r, b = texture2D(noiseTex, p * 0.037 - t * vec2(0.0049, 0.0067)).g;
  float c = texture2D(noiseTex, p * 0.083 + t * vec2(-0.007, 0.009)).b, d = texture2D(noiseTex, p * 0.079 + t * vec2(0.008, -0.006)).r;
  float u = 1.0 - abs(a - b) * 7.0, v = 1.0 - abs(c - d) * 5.0; u = clamp(u, 0.0, 1.0); v = clamp(v, 0.0, 1.0); return u * u * 0.75 + v * v * u * 0.9;
}
void main(){
  vec2 q = vUv - 0.5; float r2 = dot(q, q);
  vec2 uv = vUv + vec2(sin(vUv.y * 9.0 + uTime * 1.1), cos(vUv.x * 8.0 + uTime * 0.9)) * 0.0011; uv = mix(uv, 0.5 + (uv - 0.5) * (1.0 - 0.05 * r2), uRush);
  vec3 c = texture2D(tScene, uv).rgb;
  if (uRush > 0.01) { vec3 s = c; float jj = fract(sin(dot(gl_FragCoord.xy, vec2(39.346, 11.135))) * 43758.5453); for (int i = 1; i < 6; i++) s += texture2D(tScene, 0.5 + (uv - 0.5) * (1.0 - 0.014 * (float(i) - jj) * uRush)).rgb; c = mix(c, s / 6.0, uRush * smoothstep(0.02, 0.2, r2)); }
  float z = texture2D(tDepth, vUv).x; /* (never at the wavering place: a step of one texel in it turned the slope below on its side, and drew a line across the picture) */ vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 w = h.xyz / h.w, d = w - uCam; float dist = min(length(d), 160.0); vec3 V = normalize(d);
  float trans = exp(-dist * uDens);
  if (z < 1.0 && w.y < 0.02) {
    float deep = -w.y; vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, d) > 0.0) n = -n;
    c *= mix(vec3(1.0), exp(-deep * vec3(0.085, 0.012, 0.018)), trans);          /* the red goes first */
    float up = smoothstep(0.12, 0.75, n.y), f = net(w.xz + uSun.xz / max(uSun.y, 0.3) * deep, uTime);
    c *= 1.0 + trans * up * uDay * smoothstep(0.1, 0.9, deep) * exp(-deep * 0.03) * (min(f, 0.62) * 2.3 - 0.4);
  }
  /* the open sea (world/fogdeep.js; Session 3904): what the water itself gives back is by which way one looks. Over the eye there is light in it, and below there is none; and there may be something */
  if (uDeep > 0.0) {
    float e = 1.0 - exp(-(z < 1.0 ? dist : 160.0) * uDens), up = V.y > 0.0 ? 1.0 + 1.5 * V.y * V.y : 1.0 - 0.93 * smoothstep(0.0, 0.85, -V.y);
    if (uBeast.w > 0.0 && V.y < -0.12) { vec3 b = uCam + V * (46.0 / -V.y); vec2 o = b.xz - uBeast.xy; float s = sin(uBeast.z), k = cos(uBeast.z), l = (o.x * s + o.y * k) / 27.0, a = (o.x * k - o.y * s) + 2.6 * sin(l * 2.4 - uTime * 0.5); float w = 5.2 * sqrt(max(1.0 - l * l, 0.0)) * (0.75 + 0.35 * l), body = l * l < 1.0 ? smoothstep(w + 3.5, w * 0.35, abs(a)) : 0.0; body *= smoothstep(1.0, 0.7, abs(l)) * smoothstep(-0.12, -0.4, V.y); up *= 1.0 - 0.62 * body * uBeast.w; }
    c = max(c + uMurk * (up - 1.0) * e * uDeep, vec3(0.0));
  }
  /* shafts: the same net, wide and soft, seen edge on in the water between */
  if (uOpen > 0.01) {
    float s = 0.0, j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), l = min(dist, 34.0);
    for (int i = 0; i < 9; i++) { float t = (float(i) + j) / 9.0 * l; vec3 p = uCam + V * t; if (p.y > 0.0) break; vec2 g = p.xz + uSun.xz / max(uSun.y, 0.3) * -p.y; float a = texture2D(noiseTex, g * 0.021 + uTime * vec2(0.003, 0.002)).r, b = texture2D(noiseTex, g * 0.026 - uTime * vec2(0.0025, 0.0035)).g; s += smoothstep(0.62, 0.98, 1.0 - abs(a - b) * 4.0) * exp(p.y * 0.07 - t * 0.045); }
    c += uRay * s / 9.0 * (0.5 + 1.6 * pow(max(dot(V, uSun), 0.0), 3.0)) * uOpen;
  }
  /* the breath going: dark from the edges in, a little more at each beat of the heart, and the colour with it */
  float e = uClose * (1.0 + 0.16 * uPulse), edge = smoothstep(0.42 - 0.34 * e, 0.62 - 0.3 * e, sqrt(r2 * 1.15)); c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.8, 0.95, 1.0), uClose * 0.55); c *= 1.0 - edge * min(1.0, uClose * 1.25) * 0.97;
  gl_FragColor = vec4(c, 1.0);
}`;
const SKIN = /* glsl */`
uniform sampler2D noiseTex; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uMurk; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uTime; uniform float uDens; uniform float uDay; uniform vec4 uPool[2]; varying vec3 vW;
vec2 rip(vec2 p){ vec3 a = texture2D(noiseTex, p * 0.043 + uTime * vec2(0.011, 0.017)).rgb, b = texture2D(noiseTex, p * 0.127 - uTime * vec2(0.02, 0.008)).rgb, c = texture2D(noiseTex, p * 0.33 + uTime * vec2(-0.03, 0.025)).rgb; return (a.rg - 0.5) * 0.55 + (b.gb - 0.5) * 0.65 + (c.rb - 0.5) * 0.6 + (texture2D(noiseTex, p * 0.71 + uTime * vec2(0.05, -0.03)).gr - 0.5) * 0.35; }
void main(){
  vec3 d = vW - cameraPosition; float dist = length(d); vec3 V = d / dist; vec2 g = rip(vW.xz); vec3 N = normalize(vec3(g.x * 0.62, -1.0, g.y * 0.62));
  float ci = max(-dot(V, N), 0.0), s2 = 1.7689 * (1.0 - ci * ci), open = 1.0 - smoothstep(0.78, 1.06, s2); vec3 col;
  vec3 R = V * 1.33 + N * (1.33 * ci - sqrt(max(1.0 - s2, 0.0))); R = normalize(R + vec3(0.0, 1e-4, 0.0)); R.y = abs(R.y);
  vec3 sky = mix(uHorizon, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.45)) * 0.9 + uSunCol * (pow(max(dot(R, uSun), 0.0), 60.0) * 1.1 + pow(max(dot(R, uSun), 0.0), 700.0) * 5.0);
  float glit = smoothstep(0.1, 0.42, abs(g.x + g.y)); vec3 back = uMurk * (0.75 + 1.5 * glit);
  col = mix(back, sky * vec3(0.82, 1.0, 0.98), open);
  for (int i = 0; i < 2; i++) { vec2 q = vW.xz - uPool[i].xy; float in0 = 1.0 - smoothstep(uPool[i].z * 0.8, uPool[i].z, length(q)); if (in0 > 0.0) col = mix(col, vec3(0.32, 0.5, 0.5) * uPool[i].w * (0.35 + 0.65 * open) * (0.7 + 0.8 * glit) , in0); }
  float f = exp(-dist * uDens * 0.85); gl_FragColor = vec4(mix(uMurk, col, f), 1.0);
}`;
/* the water in the rock's hollow, from above: dark, with what light the cracks give lying on it (the sea's own sheet gives back a whole sky) */
const POOL = /* glsl */`uniform sampler2D noiseTex; uniform float uTime; uniform float uDay; uniform vec3 uGlow; varying vec3 vW;
void main(){ vec3 a = texture2D(noiseTex, vW.xz * 0.16 + uTime * vec2(0.02, 0.013)).rgb, b = texture2D(noiseTex, vW.xz * 0.43 - uTime * vec2(0.017, 0.024)).rgb; vec2 g = (a.rg - 0.5) * 0.5 + (b.gb - 0.5) * 0.35; vec3 N = normalize(vec3(g.x, 1.6, g.y)), V = normalize(cameraPosition - vW), R = reflect(-V, N); float fr = 0.03 + 0.97 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0); vec3 L = normalize(uGlow - vW); float s = pow(max(dot(R, L), 0.0), 26.0); gl_FragColor = vec4(vec3(0.006, 0.04, 0.04) + vec3(0.05, 0.09, 0.1) * fr * uDay + vec3(0.7, 0.88, 0.95) * s * 0.9 * uDay, clamp(0.55 + fr, 0.0, 1.0)); }`;
const PV = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const rnd = (a = 1) => (Math.random() * 2 - 1) * a, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _y = new V3(0, 1, 0);

export const Under = {
  on: false, built: false, eyeIn: 0, deep: 0, beast: new THREE.Vector4(),
  build(D) {
    if (this.built) return; this.built = true; const u = (v) => ({ value: v }), sky = G.sky.mat.uniforms, scene = G.scene;
    const murk = this.murk = new THREE.Color(), dens = this.dens = u(0.04), day = this.day = u(1), pools = [new THREE.Vector4(AT.x + POCKET.bx, AT.z + POCKET.bz, 4.4, 1), new THREE.Vector4(AT.x + HOLLOW.x, AT.z + HOLLOW.z, 8.6, 0.8)]; this.pools = pools;
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: PASS, depthTest: false, depthWrite: false,
      uniforms: { tScene: u(null), tDepth: u(null), noiseTex: U.noiseTex, uInvVP: u(new THREE.Matrix4()), uCam: u(new V3()), uSun: U.uSunDir, uTime: U.uTime, uDens: dens, uDay: day, uClose: u(0), uPulse: u(0), uOpen: u(1), uRay: u(new THREE.Color()), uRush: u(0), uDeep: u(0), uMurk: u(murk), uBeast: u(this.beast) } });
    const g = new THREE.CircleGeometry(230, 40); g.rotateX(Math.PI / 2);
    this.skin = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: SKIN, uniforms: { noiseTex: U.noiseTex, uZenith: sky.uZenith, uHorizon: sky.uHorizon, uMurk: u(murk), uSun: U.uSunDir, uSunCol: U.uSunColor, uTime: U.uTime, uDens: dens, uDay: day, uPool: u(pools) } })); this.skin.frustumCulled = false; this.skin.name = 'dive:skin';
    this.poolMat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: POOL, transparent: true, depthWrite: false, uniforms: { noiseTex: U.noiseTex, uTime: U.uTime, uDay: day, uGlow: u(new V3(AT.x + HOLLOW.x + 1.5, 7, AT.z - 0.6)) } });
    /* motes: a box of them that goes with the eye, each staying where it is in the water */
    const at = new Float32Array(MOTES * 3); for (let i = 0; i < at.length; i++) at[i] = Math.random(); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(at, 3));
    this.motes = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uEye: u(new V3()), uTime: U.uTime, uCol: u(new THREE.Color()), uScale: u(600) },
      vertexShader: 'uniform vec3 uEye; uniform float uTime; uniform float uScale; varying float vA; void main(){ vec3 b = vec3(18.0, 12.0, 18.0), p = position * b + vec3(sin(uTime * 0.13 + position.y * 40.0), uTime * -0.05, cos(uTime * 0.11 + position.x * 40.0)) * vec3(0.5, 1.0, 0.5); p = mod(p - uEye, b) - b * 0.5; vA = smoothstep(9.0, 5.0, length(p)) * smoothstep(0.5, 1.4, length(p)) * step(p.y + uEye.y, -0.1); vec4 mv = viewMatrix * vec4(p + uEye, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((0.012 + 0.016 * fract(position.x * 37.0)) * uScale / max(-mv.z, 0.2), 1.0, 9.0); }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uCol, vA * 0.5 * smoothstep(1.0, 0.2, d)); }' })); this.motes.frustumCulled = false; this.motes.renderOrder = 6; this.motes.name = 'dive:motes';
    /* bubbles: a bright rim and a clear middle, which wobble up and are gone at the top */
    this.bp = new Float32Array(BUB * 3); this.bv = new Float32Array(BUB * 4); this.bs = new Float32Array(BUB); this.bi = 0; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(this.bp, 3)); bg.setAttribute('aSize', new THREE.BufferAttribute(this.bs, 1));
    this.bub = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCol: u(new THREE.Color()), uScale: this.motes.material.uniforms.uScale, uDens: dens }, vertexShader: 'attribute float aSize; uniform float uScale; uniform float uDens; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vA = exp(mv.z * uDens) * step(0.0001, aSize); gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.2), 1.0, 90.0); }', fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ vec2 q = (gl_PointCoord - 0.5) * 2.0; float d = length(q); if (d > 1.0) discard; float rim = smoothstep(0.5, 0.95, d) * smoothstep(1.0, 0.93, d), hi = smoothstep(0.34, 0.05, length(q - vec2(-0.32, -0.36))); gl_FragColor = vec4(uCol * (0.6 + 1.6 * hi), vA * clamp(0.08 + rim * 0.75 + hi, 0.0, 1.0)); }' })); this.bub.frustumCulled = false; this.bub.renderOrder = 6; this.bub.name = 'dive:bubbles';
    /* a few fish about the ship, round and through her masts. Drawn only */
    const f = new THREE.BufferGeometry(), P = [], n = [[0, 0, -0.17, 0], [0, 0.05, -0.05, 0.02], [0, 0.045, 0.06, 0.014], [0, 0, 0.13, 0]]; const v = (x, y, z) => P.push(x, y, z), side = (s) => { for (let i = 0; i < 3; i++) { const a = n[i], b = n[i + 1], q = [[0, a[1], a[2]], [s * a[3], 0, a[2]], [0, -a[1], a[2]]], w = [[0, b[1], b[2]], [s * b[3], 0, b[2]], [0, -b[1], b[2]]]; for (let k = 0; k < 2; k++) { const t = [q[k], q[k + 1], w[k + 1], q[k], w[k + 1], w[k]]; if (s < 0) t.reverse(); for (const o of t) v(...o); } } }; side(1); side(-1); for (const s of [1, -1]) { const t = [[0, 0, 0.12], [0, 0.055, 0.2], [0, -0.055, 0.2]]; if (s < 0) t.reverse(); for (const o of t) v(...o); }
    f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.computeVertexNormals(); this.fish = new THREE.InstancedMesh(f, new THREE.MeshLambertMaterial({ color: 0x9fb4ae, side: THREE.DoubleSide }), FISH); this.fish.frustumCulled = false; this.fish.name = 'dive:fish'; this.fk = Array.from({ length: FISH }, (_, i) => [Math.random() * 6.283, 3 + Math.random() * 4.5, 1.5 + Math.random() * 5, 0.75 + Math.random() * 0.5, i % 2 ? 1 : -1, Math.random() * 6]);
    /* the fish's stuff and the water's haze: through the game's own patch it would be one more shader; its light is close enough (see `frame`) */
    this.all = new THREE.Group(); this.all.name = 'dive:under'; this.all.add(this.skin, this.motes, this.bub, this.fish); this.all.visible = false; scene.add(this.all);
    this.rt = null; G.post.water = this; this.home = AT.y;
  },
  bubble(x, y, z, r, vx = 0, vy = 0, vz = 0) { const i = this.bi; this.bi = (i + 1) % BUB; this.bp[i * 3] = x; this.bp[i * 3 + 1] = y; this.bp[i * 3 + 2] = z; this.bv[i * 4] = vx; this.bv[i * 4 + 1] = vy; this.bv[i * 4 + 2] = vz; this.bv[i * 4 + 3] = Math.random() * 6.283; this.bs[i] = r; },
  burst(p, n) { if (!this.built) return; for (let i = 0; i < Math.min(n, 120); i++) this.bubble(p.pos.x + rnd(0.45), Math.min(-0.1, p.pos.y + 0.6 + rnd(0.8)), p.pos.z + rnd(0.45), 0.012 + Math.random() ** 3 * 0.07, rnd(1.4), p.vel.y * 0.25 + rnd(0.6), rnd(1.4)); },
  /* the eye goes under, and comes out */
  set(on) {
    if (on === this.on) return; this.on = on; this.all.visible = on; if (G.fx) G.fx.soft.mesh.visible = !on;   /* (spray is not seen from under it) */ const r = G.renderer, cam = G.camera;
    if (on) { this.kept = { far: cam.far, col: r.getClearColor(new THREE.Color()).clone(), a: r.getClearAlpha() }; cam.far = SEE; } else { cam.far = this.kept.far; r.setClearColor(this.kept.col, this.kept.a); this.eyeIn = 0; }
    /* what stands over the water is not drawn from under it: the sky, the sea's own sheet, and a million triangles of grass and trees.
       (In another place than the vale these are that place's to show or not, and are left as it has set them) */
    if (G.zone === 'sea' || G.zone === 'coast') { G.sky.dome.visible = G.water.mesh.visible = !on; } else if (on || G.zone === 'vale') { G.sky.dome.visible = G.water.mesh.visible = G.grass.group.visible = G.flora.group.visible = !on; }
    cam.updateProjectionMatrix();
  },
  off() { if (!this.built) return; this.set(false); if (G.water.mesh.material === this.poolMat) G.water.mesh.material = G.water.mat; this.bs.fill(0); },
  frame(dt, D, p) {
    const cam = G.camera, c = cam.position, open = G.zone === 'sea', wreck = G.zone === 'coast' && !!G.diving /* (by your ship off Portclare; Session 4059) */, sea = open || wreck, on = (G.zone === 'vale' || sea) && c.y < (sea ? D.top(c) : 0) && !(sea && Zones[G.zone].dry && Zones[G.zone].dry(c.x, c.y, c.z)); /* (nor in a ship that lies low: her water is her own; world/sinking.js, Session 3973) */ if (!this.built) return;
    if (G.zone !== 'vale' && !sea) { this.set(false); return; }
    const L = U.uFogColor.value, lum = L.r * 0.3 + L.g * 0.55 + L.b * 0.15, day = sat(lum / 0.42), night = U.uNight.value || 0;   /* (before the haze is made the water's, below) */
    this.day.value = damp(this.day.value, (1 - night) * (1 - 0.7 * (U.uCloud.value || 0)), 6, dt || 1);
    this.set(on);
    /* the water in the hollow, seen from over it */
    const dry = !sea && !on && Math.hypot(c.x - AT.x, c.z - AT.z) < 22 && within(c.x, c.y, c.z), wm = G.water.mesh; if (dry !== (wm.material === this.poolMat)) wm.material = dry ? this.poolMat : G.water.mat;
    for (const [i, q] of [0.95, 0.75].entries()) this.pools[i].w = q * (0.08 + 0.92 * (1 - night));
    this.bubbles(dt, D, p);
    if (!on) return;
    const d = sat(-c.y / 20), k = 0.05 + 0.95 * day, m = this.murk; m.setRGB(lerp(0.03, 0.012, d) * k, lerp(0.215, 0.115, d) * k, lerp(0.2, 0.128, d) * k);
    /* the open sea's: bluer, clearer, and gone to nothing by forty metres down */
    const O = sea ? this.deep : 0; if (O > 0) { const h = sat(-c.y / 26), g = Math.exp(-Math.max(0, -c.y) / 13); m.setRGB(lerp(m.r, 0.010 * g * k, O), lerp(m.g, (0.105 * g + 0.0012) * k, O), lerp(m.b, (0.165 * g + 0.004) * k, O)); void h; }
    this.dens.value = lerp(0.044, 0.034, O); this.mat.uniforms.uDeep.value = O; if (sea) U.uMurk.value.w = 0; /* (the bank of fog lies on the water, and not in it: what floats is black from under. Session 3904) */ U.uFogColor.value.copy(m); U.uFogSun.value.copy(m).multiplyScalar(1.5); U.uFogDensity.value = this.dens.value; U.uFogHeight.value.set(0, 1e-5); U.uFogFlat.value = 1; U.uWet.value = 0;
    G.renderer.setClearColor(m, 1); G.sky.sun.intensity *= lerp(0.85, 0.42, d); G.sky.hemi.intensity *= lerp(0.95, 0.72, d); G.sky.hemi.color.lerp(_c.setRGB(0.35, 0.95, 0.9), 0.55);
    this.skin.position.set(c.x, sea ? D.top(c) : 0, c.z); const near = this.motes.material.uniforms; near.uEye.value.copy(c); near.uCol.value.setRGB(0.4, 0.62, 0.55).multiplyScalar(0.1 + 0.6 * k); this.bub.material.uniforms.uCol.value.setRGB(0.55, 0.85, 0.85).multiplyScalar(0.15 + 0.85 * k);
    const size = G.post.rt; near.uScale.value = (size ? size.height : 600) / (2 * Math.tan(cam.fov * Math.PI / 360));
    this.eyeIn = damp(this.eyeIn, !sea && rockAt(c.x, c.y, c.z) < 3 && within(c.x, c.y, c.z) && Math.hypot(c.x - AT.x, c.z - AT.z) < 21 ? 1 : 0, 3, dt || 0.02);
    const q = this.mat.uniforms; q.uCam.value.copy(c); q.uClose.value = D.low; q.uPulse.value = D.pulse || 0; q.uOpen.value = (1 - this.eyeIn) * this.day.value * (1 - 0.8 * O * (G.fogK || 0)); q.uRay.value.setRGB(0.12, 0.3, 0.28).multiplyScalar(0.2 + k); q.uRush.value = damp(q.uRush.value, D.spear ? 1 : 0, 7, dt || 0.02);
    this.fish.visible = false; if (!sea) this.swim(D);
  },
  bubbles(dt, D, p) {
    if (dt > 0 && D.under && !p.dead) {
      /* breath let go a little at a time; off the hands as they pull; and a trail behind the throw */
      p.anim.head(_p); this.blow = (this.blow || 0) - dt; if (this.blow <= 0 && D.breath > 0) { this.blow = 2.6 + Math.random() * 1.6; this.puff = 7; } if (this.puff > 0) { this.puff -= dt * 16; this.bubble(_p.x - Math.sin(p.yaw) * 0.14 + rnd(0.04), _p.y, _p.z - Math.cos(p.yaw) * 0.14 + rnd(0.04), 0.012 + Math.random() * 0.03, rnd(0.2), 0.3, rnd(0.2)); }
      if (D.look.k > 0.4 && D.ph > 0.22 && D.ph < 0.42 && Math.random() < dt * 22) { p.anim.hand(Math.random() < 0.5 ? 1 : -1, _p); this.bubble(_p.x, _p.y, _p.z, 0.008 + Math.random() * 0.014, rnd(0.3), rnd(0.2), rnd(0.3)); }
      if (D.spear) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, r = 0.25 + Math.random() * 0.3, h = D.head; this.bubble(p.pos.x - h.x * Math.random() * 1.3 + Math.cos(a) * r, p.pos.y + 0.95 - h.y * Math.random() * 1.3 + Math.sin(a) * r, p.pos.z - h.z * Math.random() * 1.3 + rnd(0.3), 0.015 + Math.random() ** 2 * 0.05, -h.x * 2, -h.y * 2, -h.z * 2); }
    }
    /* and one string of them that rises for ever in the chimney, so the way to its air is seen from below */
    if (dt > 0 && this.on && G.zone === 'vale') { this.str = (this.str || 0) - dt; if (this.str <= 0) { this.str = 0.16 + Math.random() * 0.25; this.bubble(AT.x + POCKET.x + rnd(0.35), -13.4, AT.z + POCKET.z + rnd(0.35), 0.02 + Math.random() * 0.035); } }
    if (!dt || (!this.on && !D.under)) return; const P = this.bp, W = this.bv, s = this.bs;
    for (let i = 0; i < BUB; i++) { if (!s[i]) continue; const a = i * 3, b = i * 4, k = Math.exp(-3 * dt), rise = 0.55 + s[i] * 14; W[b] *= k; W[b + 1] = rise + (W[b + 1] - rise) * k; W[b + 2] *= k; W[b + 3] += dt * 7; P[a] += (W[b] + Math.sin(W[b + 3]) * 0.16) * dt; P[a + 1] += W[b + 1] * dt; P[a + 2] += (W[b + 2] + Math.cos(W[b + 3] * 0.9) * 0.16) * dt; if (P[a + 1] > -0.03) s[i] = 0; }
    const g = this.bub.geometry.attributes; g.position.needsUpdate = true; g.aSize.needsUpdate = true;
  },
  /* the fish: rounds about the ship, that open where you swim */
  swim(D) {
    const c = G.camera.position, x0 = AT.x + SHIP.x, z0 = AT.z + SHIP.z, near = Math.hypot(c.x - x0, c.z - z0) < 45; this.fish.visible = near; if (!near) return; const p = G.player.pos, y0 = D.site.floor.ship;
    for (let i = 0; i < FISH; i++) { const f = this.fk[i], a = f[0] + G.t * 0.16 * f[3] * f[4], r = f[1] + Math.sin(G.t * 0.3 + f[5]) * 0.8; _p.set(x0 + Math.cos(a) * r * 1.3, y0 + 3.6 + f[2] + Math.sin(G.t * 0.5 + f[5]) * 0.3, z0 + Math.sin(a) * r * 1.3); const dx = _p.x - p.x, dy = _p.y - p.y - 0.9, dz = _p.z - p.z, d = Math.hypot(dx, dy, dz) || 1; if (d < 2.4) { const k = (2.4 - d) / d; _p.x += dx * k; _p.y += dy * k; _p.z += dz * k; } _q.setFromAxisAngle(_y, -a + (f[4] > 0 ? Math.PI : 0) + Math.sin(G.t * 9 * f[3] + f[5]) * 0.16); _s.setScalar(0.9 + 0.7 * f[3]); this.fish.setMatrixAt(i, _m.compose(_p, _q, _s)); }
    this.fish.instanceMatrix.needsUpdate = true; this.fish.material.color.copy(this.murk).multiplyScalar(1.4).lerp(_c.setRGB(0.4, 0.5, 0.48), 0.45);
  },
  /* the extra pass, between the world drawn and the bloom (render/post.js) */
  pass(post, camera) {
    const a = post.rt; if (!this.rt || this.rt.width !== a.width || this.rt.height !== a.height) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(a.width, a.height, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); }
    const u = this.mat.uniforms; u.tScene.value = a.texture; u.tDepth.value = a.depthTexture; u.uInvVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); post.pass(this.mat, this.rt); return this.rt;
  },
};
const _c = new THREE.Color();
