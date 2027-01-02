/* global THREE */
// The night garden (Session 4190; docs/regions/the-wide-sea.md, place 6; his A on #3697, 29 Dec 2026): “By day, nothing. After dark the whole sea lights where it is touched. Take in the sails and look over the side. Only beautiful.”
// A wide still piece of sea beside the way from Redmouth to Portclare (`HOME`). Nothing says it is there, on the chart or off it, and nothing is given for finding it.
//   THE LIGHT   What lives in the water shines where the water is stirred. Two square pictures of the sea from above keep what has been touched and how lately: a fine one about you and a broad one about the ship
//               (`Field`). Whatever moves in the water is laid into them as it goes (`seg`, `hoop`), and they fade by the clock: a flash in half a second, a glow in some, and last the sparks, which go out one by one.
//               One sheet laid on the sea's own reads them (`sheet`): it is what breaks the light up into threads and points. Nothing is in them that did not touch the water.
//   WHO         Your ship and any other, by how fast she goes (`hull`); a swimmer's head, hands and feet, each by its own speed (`swimmer`); what falls in: you, an arrow, a thrown stone (`falls`); the rain. Fish start
//               away from whatever comes, and are a line of light and nothing else (`Fish`).
//   THE LARGE   Lie still till it is dark, and some way off something large comes, deep down, and goes by under you: one of the whales' road's own bodies (actors/whale-body.js) with no skin to it, only the light it
//               stirs (`Large`). It keeps its depth from her keel and from a swimmer, and if anything stirs it goes deeper.
// COST: by day, and anywhere else on the sea, nothing is drawn and nothing is kept: one distance is worked out a step.
// Places are kept in the world's numbers, and what is drawn is in the loaded ones (`SEA.origin`). Every rate is by the clock and not by the frame.
import { G } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { Sail, START } from '../game/sail.js';
import { Shots } from '../game/shots.js';
import { Boulders } from '../game/bouldercast.js';
import { clamp, damp, lerp, sat, smooth } from '../core/util.js';
import { U } from '../render/shared.js';
import { SHIP_HEAD, SHIP_U } from '../render/gloom.js';
import { NODES, STEP, turns } from '../actors/whale-body.js';
import { WhaleRoad } from './seawhales.js';
import { SHIP, half, wide } from './ship.js';
import { SWELL, SWELL_U, Swell, WAVES } from './swell.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, rnd = (a = 1) => (Math.random() * 2 - 1) * a, _a = new V3(), _b = new V3();
/* in the world: its middle, where it ends (the edge is ragged) and within what it is whole. The way to Portclare goes through its edge, so that a ship on it by night finds a little light at her bow,
   and more of it the further out she turns. The whales' road is 6,200 m off and no squall comes within 900 m of its edge (docs/devlog/4190.md) */
export const HOME = { x: 2740, z: -760, r: 690, whole: 430 };
export const gardenIn = (x, z) => smooth(HOME.r, HOME.whole, Math.hypot(x - HOME.x, z - HOME.z));
const CALM = [0.3, 0.28, 0.22, 0.25, 0.4];   /* what is left of each wave in the middle of it, by day and by night */
const FADE = [0.32, 2.3, 8.5];   /* seconds: the flash, the glow, the sparks */
const NIGHT = [0.62, 0.97];

/* ---------------- what has been touched, and how lately ----------------
   A square of the sea, `side` metres across, that goes about with you without ever being moved: a place in the world is always at the same place in the picture, which is laid over the sea again and again like tiles.
   What comes in at one edge as you go is wiped first. Red is the flash, green the glow, blue the sparks. What is laid in does not add up, the brighter stands, so that it is the same at any frame rate */
const MOST = 420, HZ = 40;
const quad = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const FLAT = { depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, toneMapped: false };
class Field {
  constructor(side, px, soft) {
    this.side = side; this.px = px; this.c = [0, 0]; this.was = [1e7, 1e7]; this.n = 0; this.owed = 0; this.lit = 1e9;
    this.rt = new THREE.WebGLRenderTarget(px, px, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: soft ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: !!soft });
    this.u = { uKeep: { value: new THREE.Vector4() }, uNow: { value: new THREE.Vector2() }, uWas: { value: new THREE.Vector2() }, uSide: { value: side } };
    this.fade = new THREE.Mesh(quad(), new THREE.ShaderMaterial({ ...FLAT, uniforms: this.u, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      vertexShader: 'varying vec2 vT; void main(){ vT = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 vT; uniform vec4 uKeep; uniform vec2 uNow, uWas; void main(){ vec2 d = abs(floor(uNow - vT + 0.5) - floor(uWas - vT + 0.5)); gl_FragColor = d.x + d.y > 0.5 ? vec4(0.0) : uKeep; }' }));
    const g = new THREE.InstancedBufferGeometry(), q = quad(); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); this.at = {}; for (const k of ['aSeg', 'aHow', 'aLit']) { const a = this.at[k] = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
    /* aSeg: from and to; or, of a ring, its middle, how wide, and how broad its line. aHow: how wide at either end, 1 for a ring, and how soft. aLit: the three lights, and how much of them is left at the far end */
    this.marks = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...FLAT, uniforms: this.u, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: /* glsl */`attribute vec4 aSeg; attribute vec4 aHow; attribute vec4 aLit; uniform float uSide; varying vec2 vP; varying vec4 vSeg; varying vec4 vHow; varying vec4 vLit;
void main(){ vec2 p; if (aHow.z > 0.5) p = aSeg.xy + position.xy * (aSeg.z + aSeg.w); else { vec2 d = aSeg.zw - aSeg.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0); float r = max(aHow.x, aHow.y); p = mix(aSeg.xy, aSeg.zw, position.x * 0.5 + 0.5) + d * position.x * r + vec2(-d.y, d.x) * position.y * r; }
  vP = p; vSeg = aSeg; vHow = aHow; vLit = aLit; gl_Position = vec4(p / uSide * 2.0 - 1.0, 0.0, 1.0); }`,
      fragmentShader: /* glsl */`varying vec2 vP; varying vec4 vSeg; varying vec4 vHow; varying vec4 vLit;
void main(){ float q, e = 1.0; if (vHow.z > 0.5) q = 1.0 - abs(distance(vP, vSeg.xy) - vSeg.z) / vSeg.w; else { vec2 d = vSeg.zw - vSeg.xy; float t = clamp(dot(vP - vSeg.xy, d) / max(dot(d, d), 1e-8), 0.0, 1.0); q = 1.0 - distance(vP, vSeg.xy + d * t) / mix(vHow.x, vHow.y, t); e = mix(1.0, vLit.w, t); }
  if (q <= 0.0) discard; gl_FragColor = vec4(vLit.rgb * e * pow(smoothstep(0.0, 1.0, q), vHow.w), 0.0); }` }));
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.fade.renderOrder = 0; this.marks.renderOrder = 1; for (const o of [this.fade, this.marks]) { o.frustumCulled = false; this.scene.add(o); } this.cam = new THREE.Camera();
  }
  /* metres to the nearer edge of what it holds, from a place in the world: under 0 outside it */
  room(x, z) { return this.side / 2 - Math.max(Math.abs(x - this.c[0]), Math.abs(z - this.c[1])); }
  add(ax, az, bx, bz, ra, rb, ring, soft, h, g, e, end) {
    const S_ = this.side, cell = S_ / this.px, r = ring ? bx + bz : Math.max(ra, rb); if (this.room(ax, az) < r + 2 || (!ring && this.room(bx, bz) < r + 2)) return;
    /* nothing thinner than the picture can hold: it is laid wider, and paler by as much */
    const w = ring ? bz : Math.max(ra, rb), k = Math.min(1, w / (cell * 1.1)), f = 1 / k; if (ring) bz *= f; else { ra *= f; rb *= f; } h *= k; g *= k; e *= k;
    const x0 = Math.floor((Math.min(ax, ring ? ax : bx) - r) / S_), z0 = Math.floor((Math.min(az, ring ? az : bz) - r) / S_), x1 = Math.floor((Math.max(ax, ring ? ax : bx) + r) / S_), z1 = Math.floor((Math.max(az, ring ? az : bz) + r) / S_);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { if (this.n >= MOST) return; const n = this.n++, X = i * S_, Z = j * S_; this.at.aSeg.setXYZW(n, ax - X, az - Z, ring ? bx : bx - X, ring ? bz : bz - Z); this.at.aHow.setXYZW(n, ra, rb, ring ? 1 : 0, soft); this.at.aLit.setXYZW(n, h, g, e, end); }
  }
  /* once a step: wiped and faded at most forty times a second (a half-size number cannot lose a thousandth of itself), and what has touched the water since laid in */
  flush(r, dt, x, z) {
    this.owed += dt; this.lit = this.n ? 0 : this.lit + dt; const go = this.owed >= 1 / HZ; if (!go && !this.n) return; if (this.lit > 60 && this.was[0] < 1e6) { this.owed = 0; return; }   /* (all dark, and nothing to do) */
    if (go) { const cell = this.side / this.px; this.c = [Math.round(x / cell) * cell, Math.round(z / cell) * cell]; this.u.uNow.value.set(this.c[0] / this.side, this.c[1] / this.side); this.u.uWas.value.set(this.was[0] / this.side, this.was[1] / this.side); this.u.uKeep.value.set(Math.exp(-this.owed / FADE[0]), Math.exp(-this.owed / FADE[1]), Math.exp(-this.owed / FADE[2]), 0); this.was = this.c; this.owed = 0; }
    this.fade.visible = go; this.marks.visible = this.n > 0; this.marks.geometry.instanceCount = this.n; if (this.n) for (const k in this.at) { const a = this.at[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
    const had = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); try { r.render(this.scene, this.cam); } finally { r.setRenderTarget(had); r.autoClear = auto; r.shadowMap.autoUpdate = sh; } this.n = 0;
  }
  wipe() { this.was = [1e7, 1e7]; this.owed = 1; this.n = 0; this.lit = 0; }
}

/* ---------------- the light, as it is seen ---------------- */
const INK = /* glsl */`
const vec3 DEEP = vec3(0.010, 0.135, 0.80), MID = vec3(0.03, 0.50, 1.0), CORE = vec3(0.50, 0.95, 1.0);
vec3 some(vec2 id){ uvec3 v = uvec3(uint(int(id.x)), uint(int(id.y)), 4190u) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v & 0xffffu) / 65535.0; }
/* points of light, each in its own square of \`s\` metres: as the light goes from 1 to 0 they go out one by one. What is finer than can be seen is what it comes to */
float sparks(vec2 p, float s, float lit, float px){ vec2 q = p / s, id = floor(q); vec3 h = some(id); vec2 d = q - id - 0.5 - (h.xy - 0.5) * 0.66; float r = max(0.085, 0.9 * px / s), on = smoothstep(h.z, h.z + 0.1, lit * 1.1), beat = 0.55 + 0.45 * sin(uTime * (1.5 + 6.0 * h.x) + h.y * 6.2832), at = smoothstep(r, r * 0.1, length(d)) * min(1.0, 0.0072 * 1.6 / (r * r)); return mix(on * beat * at, lit * 0.012, smoothstep(0.3, 0.8, px / s)); }
`;
/* seen down through the top of the water: paler the further through it, and less of it the flatter one looks. To an eye under it, by how far off it is */
const THROUGH = /* glsl */`
float through(vec3 w){ vec3 D = w - cameraPosition; float l = length(D); D /= max(l, 1e-3); if (cameraPosition.y < swellAt(cameraPosition.xz)) return exp(-l * 0.075); float deep = swellAt(w.xz) - w.y; if (deep < 0.02) return 0.0; float dn = -refract(D, vec3(0.0, 1.0, 0.0), 0.75).y, way = deep / max(dn, 0.2), F = pow(1.0 - clamp(-D.y, 0.0, 1.0), 5.0); return exp(-way * 0.088) * (1.0 - F) * smoothstep(0.02, 0.3, deep) * smoothstep(0.0, 0.08, -D.y); }
`;
const GARDEN = /* glsl */`uniform vec4 uHome; uniform float uLive;
float gardenAt(vec2 at){ float n = texture2D(noiseTex, at * 0.0019).r * 0.6 + texture2D(noiseTex, at * 0.0083).g * 0.4 - 0.5; return uLive * smoothstep(uHome.z, uHome.w, distance(at, uHome.xy) + n * 190.0); }
`;
const UNI = { uHome: { value: new THREE.Vector4(HOME.x, HOME.z, HOME.r, HOME.whole) }, uLive: { value: 0 }, uSea: { value: new THREE.Vector2() }, uTime: U.uTime, uRain: U.uRain, noiseTex: U.noiseTex, tNear: { value: null }, tFar: { value: null }, uNear: { value: new THREE.Vector3(0, 0, 64) }, uFar: { value: new THREE.Vector3(0, 0, 400) }, ...SWELL_U, uShipInv: SHIP_U.uShipInv, uShipK: SHIP_U.uShipK };
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide };
const HEADS = 'precision highp sampler2D; uniform float uTime, uRain; uniform vec2 uSea; uniform sampler2D noiseTex;\n';
/* the sheet: the sea's own net (render/water.js, `rough`), as far out as the broad picture goes, and laid on it by the same sum */
const SHEET_V = /* glsl */`varying vec3 vW; attribute float cell; ${SWELL}
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); if (uSwell.x > 0.0) { float lee = leeAt(w.xz); for (int i = 0; i < 5; i++) { vec4 q = uWave[i]; float l = 6.2832 / length(q.xy); w.y += lee * q.w * (exp(sin(dot(q.xy, w.xz) - q.z) - 1.0) - 0.46576) * 2.31481 * (1.0 - smoothstep(l * 0.12, l * 0.28, cell)); } }
  vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SHEET_F = /* glsl */`${HEADS}varying vec3 vW; uniform sampler2D tNear, tFar; uniform vec3 uNear, uFar;
${SHIP_HEAD}${GARDEN}${INK}
/* what is kept of a place: the fine picture about you, and the broad one past it */
vec3 kept(vec2 at){ vec2 a = abs(at - uNear.xy), b = abs(at - uFar.xy); float n = 1.0 - smoothstep(uNear.z * 0.40, uNear.z * 0.47, max(a.x, a.y)), f = 1.0 - smoothstep(uFar.z * 0.40, uFar.z * 0.485, max(b.x, b.y)); vec3 c = f > 0.0 ? texture2D(tFar, at / uFar.z).rgb * f : vec3(0.0); return n > 0.0 ? mix(c, texture2D(tNear, at / uNear.z).rgb, n) : c; }
void main(){
  if (uShipK > 0.0 && shipIn((uShipInv * vec4(vW, 1.0)).xyz) > 0.09) discard;
  vec2 at = vW.xz + uSea; float in_ = gardenAt(at); if (in_ < 0.003) discard;
  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; float px = length(fwidth(at)) * 0.7;
  /* the small ripples bend what is under them, and what was stirred goes on turning over: the older it is, the more it has come apart */
  vec2 lens = (texture2D(noiseTex, at * 0.127 - uTime * vec2(0.02, 0.008)).gb - 0.5) * 0.35 + (texture2D(noiseTex, at * 0.41 + uTime * vec2(-0.03, 0.025)).rb - 0.5) * 0.16; vec3 f = kept(at + lens * 0.5); float age = clamp(3.15 * log((f.b + 0.003) / (f.g + 0.003)), 0.0, 12.0);
  vec2 w1 = texture2D(noiseTex, at * 0.037 + uTime * 0.003).rg - 0.5, w2 = texture2D(noiseTex, at * 0.17 - uTime * vec2(0.006, 0.009)).gb - 0.5, w3 = texture2D(noiseTex, at * 0.73 + uTime * vec2(0.021, -0.013)).rb - 0.5;
  float near = 1.0 - smoothstep(25.0, 90.0, dist); vec2 churn = w1 * min(age * 0.45, 2.6) + w2 * (0.22 + min(age * 0.22, 1.5)) + w3 * (0.16 + min(age * 0.03, 0.2)); f = kept(at + lens + churn);
  float a = texture2D(noiseTex, (at + churn * 1.3) * 0.23).r, b = texture2D(noiseTex, (at - churn) * 0.83 + 0.3).g, d = texture2D(noiseTex, (at + churn * 0.6) * 2.3).a, n = a * 0.5 + b * 0.3 + d * 0.2, thread = smoothstep(0.10, 0.0, abs(a - 0.5 + (b - 0.5) * 0.3 + (d - 0.5) * 0.08));
  /* it does not go out evenly: where it is thin it is gone first, and what is left is cloud and thread */
  float whole = smoothstep(0.70 - 0.72 * f.g, 1.04 - 0.62 * f.g, n + 0.22), hot = pow(f.r, 1.6), cloud = smoothstep(0.30, 0.66, n); vec3 c = DEEP * f.g * (0.09 + whole * mix(0.16, 0.95, cloud)) + MID * f.g * f.g * whole * (0.16 * cloud + 0.62 * thread) + CORE * hot * (0.06 + 0.7 * thread + 1.9 * max(n - 0.45, 0.0));
  /* and the water about it lit from within */
  vec2 by = at + w2 * 2.5; vec3 h = textureLod(tFar, by / uFar.z, 2.2).rgb * 0.5 + textureLod(tFar, by / uFar.z, 3.6).rgb * 0.6; { vec2 q = abs(at - uFar.xy); h *= 1.0 - smoothstep(uFar.z * 0.40, uFar.z * 0.485, max(q.x, q.y)); } c += DEEP * (h.g * 0.16 + h.r * 0.12);
  float e = max(f.b * (0.5 + 0.9 * a), f.r); vec2 sp = at + lens * 0.35 + churn * 0.25; float wide_ = smoothstep(0.02, 0.07, px); c += mix(MID, CORE, 0.45 + 0.5 * f.r) * (sparks(sp, 0.07, e * 0.7, px) * 1.5 * near + sparks(sp + 3.7, 0.19, e, px) * 2.6 + sparks(sp - 1.9, 0.75, e * 0.85, px) * 2.4 * wide_);
  /* rain: each drop a point and a small ring, and in no place twice */
  if (uRain > 0.01) {
    float far_ = 1.0 - smoothstep(18.0, 70.0, dist), r_ = 0.0;
    if (far_ > 0.0) for (int k = 0; k < 3; k++) { float s = k == 0 ? 0.27 : k == 1 ? 0.52 : 0.86; vec2 q = at / s + float(k) * 11.3, id = floor(q); float ph = some(id + 977.0 * float(k)).z, t = uTime * (0.9 - 0.13 * float(k)) + ph, n = floor(t), g = t - n; vec3 o = some(id + n * 131.0 + 31.0 * float(k)); if (o.z < uRain * 0.72) { float l = length(q - id - 0.28 - 0.44 * o.xy) * s, R = (k == 0 ? 0.0 : 0.09 + 0.2 * fract(o.z * 37.0)) * (1.0 - exp(-g * 2.6)); r_ += exp(-g * 6.0) * smoothstep(0.035, 0.0, l) * (k == 0 ? 2.2 : 4.0) + (k == 0 ? 0.0 : smoothstep(0.022, 0.0, abs(l - R)) * exp(-g * 4.2) * 0.75); } }
    c += uRain * (mix(DEEP, CORE, 0.35) * r_ * far_ + DEEP * (0.02 + 0.13 * smoothstep(0.35, 0.75, texture2D(noiseTex, at * 0.05 + uTime * 0.03).r)));
  }
  float F = pow(1.0 - clamp(V.y + 0.06, 0.0, 1.0), 5.0); gl_FragColor = vec4(c * in_ * (1.0 - 0.85 * F) * exp(-dist * 0.0011), 1.0);
}`;
/* and a ship's own white water, which shines: what is thrown up at her bow and along her, and for one too far off for the pictures, all she leaves (render/wake.js) */
const foamMat = (back) => new THREE.ShaderMaterial({ ...ADD, uniforms: { ...UNI, uWay: { value: 0 }, uRun: { value: 0 } },
  vertexShader: `${SWELL} attribute vec4 aFoam; varying vec4 vFoam; varying vec3 vW; uniform float uWay; void main(){ vec3 p = position; ${back ? '' : 'p.y = 0.07 + (p.y - 0.07) * uWay;'} vec4 w = modelMatrix * vec4(p, 1.0); w.y += swellAt(w.xz) + 0.01; vFoam = aFoam; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`${HEADS}varying vec4 vFoam; varying vec3 vW; uniform float uWay, uRun; uniform vec3 uFar; ${GARDEN}${INK}
void main(){ vec2 at = vW.xz + uSea; float in_ = gardenAt(at), dist = distance(cameraPosition, vW); if (in_ < 0.003) discard; vec3 c;
${back ? /* glsl */`float a = abs(vFoam.x), old = clamp(vFoam.y, 0.0, 1.0), n = texture2D(noiseTex, at * 0.09).r * 0.6 + texture2D(noiseTex, at * 0.31 + 0.4).g * 0.4; vec2 q = abs(at - uFar.xy); float out_ = smoothstep(uFar.z * 0.40, uFar.z * 0.485, max(q.x, q.y)); a += (n - 0.5) * 0.3; float mid = (1.0 - smoothstep(0.1, 0.8, a)) * exp(-old * 5.0), arm = smoothstep(0.55, 0.8, a) * (1.0 - smoothstep(0.84, 1.05, a)) * exp(-old * 4.0); c = (MID * 0.9 + CORE * 0.5 * exp(-old * 14.0)) * (mid * 0.9 + arm * 0.5) * (0.4 + 1.2 * n) * vFoam.z * out_ + CORE * sparks(at, 1.4, exp(-old * 2.5) * (1.0 - smoothstep(0.7, 1.0, a)) * vFoam.z, length(fwidth(at))) * 1.6 * out_;`
    : /* glsl */`vec2 q = vec2(vFoam.x * 0.9, vFoam.y * 14.0 - uRun); float n = texture2D(noiseTex, q * vec2(0.35, 0.085)).r * 0.6 + texture2D(noiseTex, q * vec2(0.9, 0.31)).g * 0.4, bow = exp(-pow((vFoam.y + 0.9) / 0.22, 2.0)), k = (1.0 - vFoam.x) * (0.5 + 0.8 * bow) * uWay; float s = smoothstep(0.86 - 0.7 * k, 1.12 - 0.5 * k, n + 0.2) * min(1.0, k * 2.0); float br = texture2D(noiseTex, q * vec2(1.9, 0.9) + 0.2).b; s *= smoothstep(0.25, 0.75, br + 0.35 * bow * n); c = MID * s * 0.5 + CORE * s * s * (0.12 + 0.75 * bow); c += CORE * sparks(at, 0.11, s, length(fwidth(at))) * 2.0;`}
  gl_FragColor = vec4(c * in_ * exp(-dist * 0.0011), 1.0); }` });

/* and her own side, which takes the light of the water it stands in: as much as there is of it there, in the net that water throws on whatever is over it */
function shine() {
  const P = [], K = [], I = [], N = 48, Y = [-0.25, 0.15, 0.6, 1.1, 1.75, 2.6]; for (const s of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= N; i++) { const t = lerp(-0.985, 0.985, i / N); Y.forEach((y, j) => { P.push(s * (wide(t * SHIP.len / 2, y) + 0.06 + 0.2 * smooth(-0.72, -0.95, t)), y, t * SHIP.len / 2); K.push(s, 0, 0); if (i < N && j < Y.length - 1) { const a = o + i * Y.length + j, b = a + Y.length; I.push(a, a + 1, b, b, a + 1, b + 1); } }); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -600 /* (she is planked in flat lengths, which stand out past the curve) */, uniforms: UNI, vertexShader: 'varying vec3 vW; varying vec3 vP; varying vec3 vO; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vP = position; vO = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`${HEADS}varying vec3 vW; varying vec3 vP; varying vec3 vO; uniform sampler2D tFar; uniform vec3 uFar; ${SWELL}${GARDEN}${INK}
void main(){ if (dot(vO, cameraPosition - vW) < 0.0) discard; vec2 at = vW.xz + uSea; float in_ = gardenAt(at), y = vW.y - swellAt(vW.xz); if (in_ < 0.003 || y < -0.02) discard; vec3 k = textureLod(tFar, (at + vO.xz * 0.8) / uFar.z, 1.5).rgb; float net = 1.0 - abs(texture2D(noiseTex, vP.zy * vec2(0.21, 0.33) + uTime * vec2(0.03, 0.021)).r - texture2D(noiseTex, vP.zy * vec2(0.19, 0.29) - uTime * vec2(0.024, 0.03)).g) * 3.6; net = pow(max(net, 0.0), 2.0); float plank = 0.6 + 0.8 * texture2D(noiseTex, vP.zy * vec2(0.13, 1.3)).a;
  gl_FragColor = vec4((DEEP * 0.34 + MID * 0.16 * (net + k.r)) * (k.g + 0.8 * k.r) * (0.5 + 0.9 * net) * plank * exp(-max(y, 0.0) * 0.95) * smoothstep(2.6, 1.2, vP.y) * in_, 1.0); }` })); m.name = 'sea:garden:shine'; m.renderOrder = 4.9; return m;
}

/* ---------------- fish ----------------
   Each is a line it has swum: a dart away that slows, and the light of it behind it. Where every point of the line is comes of the clock alone */
const SHOAL = 60, FLEE = { v: 5.4, T: 0.75, life: 2.6 };
class Fish {
  constructor() {
    const n = 18, P = [], I = []; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) P.push(i / n, s, 0); for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.a = new THREE.InstancedBufferAttribute(new Float32Array(SHOAL * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(SHOAL * 4), 4); for (let i = 0; i < SHOAL; i++) this.a.setW(i, -99); g.setAttribute('aFrom', this.a); g.setAttribute('aGo', this.b); g.instanceCount = SHOAL; this.i = 0; this.last = -99; this.next = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: UNI, vertexShader: /* glsl */`${SWELL} attribute vec4 aFrom; attribute vec4 aGo; uniform vec2 uSea; uniform float uTime; varying vec3 vW; varying vec3 vK;
/* aFrom: x, z, how deep, when. aGo: its way, how fast, how it bends, how long it is */
vec3 at(float t){ t = max(t, 0.0); float d = aGo.y * ${FLEE.T.toFixed(2)} * (1.0 - exp(-t / ${FLEE.T.toFixed(2)})) + 0.35 * t, s = aGo.z * d * d * 0.045 + 0.035 * sin(t * 21.0 + aGo.w * 40.0) * exp(-t); vec2 f = vec2(-sin(aGo.x), -cos(aGo.x)); return vec3(aFrom.x + f.x * d - f.y * s, -aFrom.z - 0.5 * (1.0 - exp(-t)), aFrom.y + f.y * d + f.x * s); }
void main(){ float age = uTime - aFrom.w, u = position.x, t = age - u * 0.85; vec3 p = at(t), q = at(t - 0.03), e = at(t + 0.03); p.xz -= uSea; p.y += swellAt(p.xz); vec2 d = e.xz - q.xz; float l = length(d); d = l > 1e-5 ? vec2(-d.y, d.x) / l : vec2(0.0); float w = aGo.w * (0.055 + 0.15 * u) * smoothstep(0.0, 0.05, u); w = max(w, 0.0011 * distance(cameraPosition, p)); p.xz += d * w * position.y;
  vK = vec3(u, position.y, step(0.0, age) * (1.0 - smoothstep(${(FLEE.life * 0.5).toFixed(2)}, ${FLEE.life.toFixed(2)}, age)) * smoothstep(0.0, 0.08, t) * exp(-max(t, 0.0) * 0.9)); vW = p; gl_Position = vK.z <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`${HEADS}varying vec3 vW; varying vec3 vK; ${SWELL}${GARDEN}${INK}${THROUGH}
void main(){ vec2 at = vW.xz + uSea; float side = 1.0 - vK.y * vK.y, body = exp(-pow(vK.x / 0.09, 2.0)), tail = exp(-vK.x * 3.2); vec3 c = CORE * body * side * 1.9 + mix(DEEP, MID, 0.55) * tail * side * side * 1.1 + CORE * sparks(at, 0.1, tail * side, length(fwidth(at))) * 1.3; gl_FragColor = vec4(c * vK.z * gardenAt(at) * through(vW), 1.0); }` }));
    this.mesh.name = 'sea:garden:fish'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 5.6;
  }
  /* some of them, at a place in the world, away from `x`, `z` */
  start(x, z, fx, fz, n, v = 1) {
    const way = Math.atan2(-(x - fx), -(z - fz)) + rnd(0.5), deep = 0.5 + Math.random() * 1.3; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % SHOAL; this.a.setXYZW(i, x + rnd(1.3), z + rnd(1.3), deep + rnd(0.3), G.t + Math.random() * 0.22); this.b.setXYZW(i, way + rnd(0.45), FLEE.v * v * (0.65 + Math.random() * 0.6), rnd(1), 0.7 + Math.random() * 0.7); }
    this.a.needsUpdate = this.b.needsUpdate = true; this.last = G.t;
  }
  show() { this.mesh.visible = G.t - this.last < FLEE.life + 0.4; }
}

/* ---------------- the large thing ----------------
   It goes along one wide bend laid down as it sets out, at a steady pace, each part of it where the part before was (so nothing of it can move faster than that and the beat of its tail). `deep`: how far down its middle goes
   by, under a ship and under one who swims (her keel is 1.9 m down, and its back 2.1 m over its middle); `far`: how deep it comes from and goes to; `run`: metres of the way before it is under you, and after */
const BIG = { v: 3.1, deep: 8.6, swim: 7.4, far: 19, run: [96, 112], wait: 11, again: [42, 60], sink: 0.7 }, TRAIL = 64, LINES = 6, MARK = 0.2;
class Large {
  constructor(root) {
    this.on = false; this.data = new Float32Array(36 * 2 * 4); this.tex = new THREE.DataTexture(this.data, 36, 2, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.needsUpdate = true; this.count = 0; this.sink = 0; this.k = 0;
    this.P = [0, 1].map(() => new Float32Array(NODES * 3)); this.Q = new Float32Array(NODES * 4); this.roll = new Float32Array(NODES); this.u = { ...UNI, uSpine: { value: this.tex }, uK: { value: 0 }, uGone: { value: 0 } };
    const src = WhaleRoad.bodies.near.geometry, g = this.g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aBody', 'aLimb']) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); g.setAttribute('aRow', new THREE.InstancedBufferAttribute(new Float32Array([0, 1]), 1)); g.instanceCount = 1;
    const f = (x) => x.toFixed(4); this.body = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: this.u,
      /* bent as the whales are (actors/whale-body.js): every corner between the two places down its back that it lies between */
      vertexShader: /* glsl */`attribute vec4 aBody; attribute vec4 aLimb; attribute float aRow; uniform highp sampler2D uSpine; uniform float uTime; varying vec4 vBody; varying vec4 vLimb; varying vec3 vN; varying vec3 vW;
vec4 rowAt(float i){ return texelFetch(uSpine, ivec2(int(i), int(aRow + 0.5)), 0); }
vec3 spun(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 flip(vec3 p, vec2 a, float s, float along){ float r = a.x * (0.55 + 0.75 * along), c = cos(r), n = sin(r) * s; p = vec3(p.x * c - p.y * n, p.x * n + p.y * c, p.z); r = -a.y * s * (0.3 + 0.9 * smoothstep(0.0, 0.45, along)); c = cos(r); n = sin(r); return vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n); }
void main(){ vec4 kind = rowAt(30.0), fins = rowAt(31.0), look = rowAt(32.0); vec3 r = position, n = normal;
  if (aLimb.x != 0.0) { vec3 o = vec3(1.85 * aLimb.x, -0.95, 8.7); vec2 a = aLimb.x > 0.0 ? fins.xy : fins.zw; r = o + flip(r - o, a, aLimb.x, aLimb.y); n = flip(n, a, aLimb.x, aLimb.y); }
  r.y += look.x * aLimb.z * aLimb.z; n.x -= sign(r.x) * look.x * aLimb.z * 0.45 * n.y;
  float at = clamp(r.z / ${f(STEP)}, 0.0, ${f(NODES - 1.001)}); if (aLimb.x != 0.0) at = ${f(8.7 / STEP)}; float i = floor(at), t = at - i; t = t * t * (3.0 - 2.0 * t);
  vec4 p0 = rowAt(i * 2.0), q0 = rowAt(i * 2.0 + 1.0), p1 = rowAt(i * 2.0 + 2.0), q1 = rowAt(i * 2.0 + 3.0);
  vec3 w = mix(p0.xyz + spun(q0, vec3(r.xy, r.z - i * ${f(STEP)})) * kind.x, p1.xyz + spun(q1, vec3(r.xy, r.z - (i + 1.0) * ${f(STEP)})) * kind.x, t); vN = normalize(mix(spun(q0, n), spun(q1, n), t));
  w.xz += 0.10 * vec2(sin(w.z * 1.7 + uTime * 1.9), sin(w.x * 1.5 - uTime * 1.6)); vBody = aBody; vLimb = aLimb; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      /* and no skin: where the water goes over it, it shines. Most at its brow and the front of every fin; streaming back along it; and points of it everywhere, that are left behind */
      fragmentShader: /* glsl */`${HEADS}varying vec4 vBody; varying vec4 vLimb; varying vec3 vN; varying vec3 vW; uniform float uK, uGone; ${SWELL}${GARDEN}${INK}${THROUGH}
void main(){ if (!gl_FrontFacing || abs(vLimb.w) > 0.5) discard; vec2 p = vBody.xy; vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float rim = pow(1.0 - abs(dot(N, V)), 2.0), fin = abs(vLimb.x), tail = step(0.0001, vLimb.z), v = mix(p.y / 1.6, abs(p.y - 6.0) / 2.0, tail), x = mix(p.x, 8.0 + 6.0 * vLimb.y, fin);
  vec2 s = vec2(x - uGone, p.y); float n = texture2D(noiseTex, vec2(s.x * 0.045, s.y * 0.16 + 0.2)).r, m = texture2D(noiseTex, vec2(s.x * 0.15, s.y * 0.47)).g, run = smoothstep(0.42, 0.72, n * 0.65 + m * 0.4), thread = smoothstep(0.09, 0.0, abs(n - 0.5 + (m - 0.5) * 0.3));
  float front = (1.0 - fin) * (1.0 - tail) * smoothstep(3.2, 0.0, p.x), lead = max(fin, tail) * smoothstep(0.42, 0.0, v), back = max(fin, tail) * smoothstep(0.75, 1.0, v) * 0.5, along = (1.0 - fin) * (1.0 - tail) * (0.35 + 0.65 * smoothstep(3.0, 21.0, p.x));
  float lit = rim * 0.55 + run * along * 0.5 + thread * (0.25 + 0.3 * along) + front * 0.5 + lead * 0.95 + back; float px = length(fwidth(p)); float root = mix(1.0, smoothstep(0.1, 0.3, vLimb.y), fin); lit *= root; vec3 c = DEEP * (0.10 * root + lit * 0.95) + MID * lit * lit * 0.45 + CORE * (sparks(s, 0.34, 0.25 + 0.5 * lit, px) * 2.2 + sparks(s + 7.0, 0.9, 0.35 + 0.5 * lit, px) * 3.0 + pow(lead, 2.0) * 0.5 * root);
  gl_FragColor = vec4(c * 1.25 * uK * gardenAt(vW.xz + uSea) * through(vW), 1.0); }` }));
    /* what it leaves behind it: from the tips of its flippers, from its flukes, and the lit water it goes in */
    const n = TRAIL * LINES * 2, I = []; for (let l = 0; l < LINES * 2; l++) for (let i = 0; i < TRAIL - 1; i++) { const a = (l * TRAIL + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const t = this.t = new THREE.BufferGeometry(); this.tp = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3); this.tk = new THREE.BufferAttribute(new Float32Array(n * 2 * 4), 4); for (const a of [this.tp, this.tk]) a.setUsage(THREE.DynamicDrawUsage); t.setAttribute('position', this.tp); t.setAttribute('aK', this.tk); t.setIndex(I); this.past = Array.from({ length: LINES * 2 }, () => []);
    this.silk = new THREE.Mesh(t, new THREE.ShaderMaterial({ ...ADD, uniforms: this.u, vertexShader: 'attribute vec4 aK; varying vec4 vK; varying vec3 vW; void main(){ vK = aK; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`${HEADS}varying vec4 vK; varying vec3 vW; uniform float uK; ${SWELL}${GARDEN}${INK}${THROUGH}
/* aK: across it, how old, what it is (0 a line, 1 the water it has been through, 2 the water about it), how bright */
void main(){ if (vK.w <= 0.002) discard; vec2 at = vW.xz + uSea; float n = texture2D(noiseTex, at * 0.19 + uTime * 0.01).r, m = texture2D(noiseTex, at * 0.7 - uTime * 0.02).g, a = abs(vK.x + (n - 0.5) * 0.9 * vK.y), s = 1.0 - smoothstep(0.0, 1.0, a); vec3 c;
  if (vK.z > 1.5) c = DEEP * exp(-vK.x * vK.x * 4.5) * (1.0 - vK.x * vK.x) * 0.26; else if (vK.z > 0.5) c = DEEP * s * s * 0.30 * (1.0 - vK.y) * (0.3 + 1.2 * n) + CORE * sparks(at, 0.55, s * (1.0 - vK.y) * 0.75, length(fwidth(at))) * 2.2; else { float e = exp(-vK.y * 3.4); c = (DEEP * 0.9 + MID * 0.5 * e) * s * s * e * (0.3 + 1.3 * smoothstep(0.35, 0.7, m)) + CORE * sparks(at, 0.3, s * (1.0 - vK.y) * 0.8, length(fwidth(at))) * 1.9 * (1.0 - vK.y); }
  gl_FragColor = vec4(c * vK.w * uK * gardenAt(at) * through(vW), 1.0); }` }));
    this.root = new THREE.Group(); this.root.name = 'sea:garden:large'; this.body.renderOrder = 5.55; this.silk.renderOrder = 5.52; for (const o of [this.body, this.silk]) { o.frustumCulled = false; this.root.add(o); } root.add(this.root);
  }
  /* it sets out: to go by under `x`, `z` in the world, the way `yaw` at that place, bending a little */
  go(x, z, yaw, deep) { this.on = true; this.s = -BIG.run[0]; this.x = x; this.z = z; this.yaw = yaw; this.bend = (Math.random() < 0.5 ? -1 : 1) * 0.0035; this.deep = deep; this.sink = 0; this.t0 = Math.random() * 20; this.count++; this.two = this.count % 3 === 2; this.hand = Math.random() < 0.5 ? -1 : 1; for (const l of this.past) l.length = 0; this.each = 0; }
  /* where its way is, `s` metres along it */
  way(s, o) { const b = this.bend, y = this.yaw + b * s; o.yaw = y; o.x = this.x + (Math.cos(y) - Math.cos(this.yaw)) / b; o.z = this.z - (Math.sin(y) - Math.sin(this.yaw)) / b; o.y = -lerp(BIG.far, this.deep, smooth(-78, -14, s) * (1 - smooth(24, 104, s))); return o; }
  step(dt, origin, live, stirred) {
    if (!this.on) { this.root.visible = false; return; } const s0 = this.s; this.s += BIG.v * dt; this.sink += (stirred ? BIG.sink : 0) * dt; if (this.s > BIG.run[1] || this.sink > 15) { this.on = false; this.root.visible = false; return; }
    const t = G.t + this.t0, D = this.data, o = _o; this.u.uGone.value = (this.u.uGone.value + (this.s - s0) * 0.55) % 1000; this.u.uK.value = live * smooth(-BIG.run[0], -58, s0) * (1 - smooth(70, BIG.run[1], s0)) * (1 - smooth(7, 15, this.sink)); this.root.visible = this.u.uK.value > 0.002;
    const many = this.two ? 2 : 1; this.g.instanceCount = many; let l = 0; this.each -= dt; const mark = this.each <= 0; if (mark) this.each = MARK;
    for (let w = 0; w < many; w++) {
      /* the small one goes at its mother's shoulder, a little over her */
      const size = w ? 0.47 : 1, P = this.P[w], lag = w ? 5.5 : 0, aside = w ? 5.4 * this.hand : 0, up = w ? 1.1 : 0, beat = w ? 1.9 : 1.15, R = 0.42 * this.hand * Math.exp(-Math.pow((this.s - 4) / 16, 2)) * (w ? 0.4 : 1);
      for (let i = 0; i < NODES; i++) { this.way(this.s - lag - i * STEP * size, o); const c = Math.cos(o.yaw), n = -Math.sin(o.yaw), a = i / (NODES - 1); P[i * 3] = o.x - origin[0] + c * aside; P[i * 3 + 1] = o.y + up - this.sink + (0.12 + 1.15 * Math.pow(a, 2.1)) * size * Math.sin(t * beat - a * 3.1 + w); P[i * 3 + 2] = o.z - origin[1] + n * aside; this.roll[i] = R * (1 - 0.35 * a); }
      turns(P, this.roll, this.Q, o.yaw); const base = w * 36 * 4; let k = base; for (let i = 0; i < NODES; i++) { D[k++] = P[i * 3]; D[k++] = P[i * 3 + 1]; D[k++] = P[i * 3 + 2]; D[k++] = 0; for (let j = 0; j < 4; j++) D[k++] = this.Q[i * 4 + j]; }
      const fl = 0.12 * Math.sin(t * 0.5 + w * 2); k = base + 120; D[k++] = size; D[k++] = D[k++] = D[k++] = 0; D[k++] = -0.2 + fl; D[k++] = 0.4 - fl; D[k++] = -0.2 - fl; D[k++] = 0.4 + fl; D[k++] = 0.5 * Math.cos(t * beat - 3.1 + w); D[k++] = D[k++] = D[k++] = 0;
      /* where its ends are now: two flippers, two flukes, and its middle */
      const tip = (i, x, y, z) => { const a = i * 4, q = _q.set(this.Q[a], this.Q[a + 1], this.Q[a + 2], this.Q[a + 3]); return _a.set(x, y, z - i * STEP).multiplyScalar(size).applyQuaternion(q).add(_b.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); };
      const F = base + 124, tail = D[base + 128], R1 = flip(D[F], D[F + 1], 1), L1 = flip(D[F + 2], D[F + 3], -1);
      for (const [i, x, y, z, wide, kind] of [[5, ...R1, 0.5, 0], [5, ...L1, 0.5, 0], [NODES - 1, 4.15, tail, 26.3, 0.7, 0], [NODES - 1, -4.15, tail, 26.3, 0.7, 0], [NODES - 4, 0, 0, 20, 2.6, 1]]) { const q = tip(i, x, y, z), L = this.past[l], h = [q.x + origin[0], q.y, q.z + origin[1], 0, wide * size, kind]; for (const e of L) e[3] += dt; if (mark || !L.length) { L.unshift(h); if (L.length > TRAIL) L.pop(); } else { h[3] = 0; L[0] = h; } l++; }
      /* and the lit water it goes in, which goes with it */
      { const L = this.past[l++]; L.length = 0; for (let i = 0; i < NODES; i++) L.push([P[i * 3] + origin[0], P[i * 3 + 1] - 0.6 * size, P[i * 3 + 2] + origin[1], 0, 6.4 * size * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, (i + 2) / 11))), 2]); }
    }
    Garden.about = Math.max(Garden.about, 0.4 * this.u.uK.value * smooth(26, 6, Math.abs(this.s - 12)) * (1 - smooth(0, 5, this.sink)));
    this.tex.needsUpdate = true; for (; l < LINES * 2; l++) this.past[l].length = 0; this.draw(origin);
  }
  /* each line a flat ribbon through where its end has been; the lit water round it goes with the body, and so lies along that */
  draw(o) {
    const P = this.tp, K = this.tk; for (let l = 0; l < LINES * 2; l++) { const L = this.past[l], n = L.length; for (let i = 0; i < TRAIL; i++) { const j = (l * TRAIL + i) * 2; if (n < 2 || i >= n) { const q = L[n - 1]; for (const e of [0, 1]) { P.setXYZ(j + e, q ? q[0] - o[0] : 0, q ? q[1] : -50, q ? q[2] - o[1] : 0); K.setXYZW(j + e, 0, 1, 0, 0); } continue; }
      const a = L[Math.max(i - 1, 0)], b = L[Math.min(i + 1, n - 1)], q = L[i]; let dx = b[0] - a[0], dz = b[2] - a[2]; const m = Math.hypot(dx, dz) || 1; dx /= m; dz /= m; const age = q[3] / (TRAIL * MARK), ring = q[5], w = ring > 1 ? q[4] : ring ? q[4] * (0.5 + 0.9 * smooth(0, 0.5, age)) : q[4] * (0.35 + 1.7 * age), lit = (ring > 1 ? (i ? 1 : 0) : ring ? smooth(0, 0.05, age) * (1 - smooth(0.5, 1, age)) : 1 - smooth(0.7, 1, age)) * (i === n - 1 ? 0 : 1);
      for (const e of [0, 1]) { const s = e ? 1 : -1; P.setXYZ(j + e, q[0] - o[0] - dz * w * s, q[1], q[2] - o[1] + dx * w * s); K.setXYZW(j + e, s, age, ring, lit); } } }
    P.needsUpdate = K.needsUpdate = true;
  }
}
const _o = { x: 0, y: 0, z: 0, yaw: 0 }, _q = new THREE.Quaternion();
/* where the tip of a flipper is, held so: the sum of the shader above, for the one place */
function flip(a, b, s) { const x = 9.4 * s - 1.85 * s, y = -0.25, z = 1.5; let r = a * 1.3, c = Math.cos(r), n = Math.sin(r) * s; const X = x * c - y * n, Y = x * n + y * c; r = -b * s * 1.2; c = Math.cos(r); n = Math.sin(r); return [1.85 * s + X * c + z * n, -0.95 + Y, 8.7 + z * c - X * n]; }

/* ---------------- as it is met ---------------- */
export const Garden = {
  here: 0 /* how far in it you are, 0 to 1, by day and by night */, live: 0 /* and how much of its light there is */, on: false, off: false, rings: [], quiet: 0, dark: 0, about: 0, was: new Map(), spray: 0, lamp: [0, 0, 0], big: null,
  build(root) {
    if (this.root) return; this.root = new THREE.Group(); this.root.name = 'sea:garden'; root.add(this.root); this.fish = new Fish(); this.big = new Large(this.root); this.root.add(this.fish.mesh);
    const net = new THREE.PlaneGeometry(40, 40, 1, 1).rotateX(-Math.PI / 2); net.setAttribute('cell', new THREE.Float32BufferAttribute([1, 1, 1, 1], 1)); this.sheet = new THREE.Mesh(net, new THREE.ShaderMaterial({ ...ADD, vertexShader: SHEET_V, fragmentShader: SHEET_F, uniforms: UNI })); this.sheet.name = 'sea:garden:sheet'; this.sheet.frustumCulled = false; this.sheet.renderOrder = 5.1;
    this.mats = { side: foamMat(false), back: foamMat(true) }; this.foams = new Map();
    this.shine = shine();
    /* what any of it is drawn with, made now and not as she sails in */
    const g = new THREE.Group(), stub = new THREE.PlaneGeometry(1, 1); stub.setAttribute('aFoam', new THREE.Float32BufferAttribute(new Float32Array(16), 4)); g.add(this.sheet, this.shine, new THREE.Mesh(stub, this.mats.side), new THREE.Mesh(stub, this.mats.back), this.root); G.scene.add(g); this.big.root.visible = true; for (const _ of G.post.warm(g, G.camera, G.scene)); G.scene.remove(g); g.remove(this.shine); root.add(this.root); this.root.visible = false;
    /* a ring spread on the water by whoever spreads one (fx/fx.js) is a touch, and is lit */
    const fx = G.fx, ripple = fx.ripple; fx.ripple = (x, z, r, n) => { ripple.call(fx, x, z, r, n); if (this.on) this.ring(x + this.o[0], z + this.o[1], r, 0.75); };
  },
  fields() { const q = G.quality ?? 2; if (this.near && this.q === q) return; this.q = q; for (const f of [this.near, this.far]) if (f) f.rt.dispose(); const n = q > 1 ? 1024 : 512; this.near = new Field(64, n); this.far = new Field(400, n, true); UNI.tNear.value = this.near.rt.texture; UNI.tFar.value = this.far.rt.texture; },

  /* once a step, after the ship has moved and the waters and the squall have set the waves (`Seas.update`) */
  step(dt, origin) {
    const p = G.player, sea = !this.off && !!this.root && G.zone === 'sea' && !!origin && !!p, X = sea ? p.pos.x + origin[0] : 1e6, Z = sea ? p.pos.z + origin[1] : 1e6, d = Math.hypot(X - HOME.x, Z - HOME.z);
    this.here = smooth(HOME.r, HOME.whole, d); if (this.here > 0) { WAVES.forEach((w, i) => { w.a *= lerp(1, CALM[i], this.here); }); SWELL_U.uSwell.value.x *= lerp(1, 0.1, smooth(0, 0.6, this.here)); /* (and no white on it: what is drawn of the swell but not its height; world/swell.js) */ }
    this.live = d < HOME.r + 260 ? smooth(NIGHT[0], NIGHT[1], U.uNight.value) : 0; const on = this.live > 0.004; if (on !== this.on) this.turn(on); if (!on) return;
    this.o = origin; UNI.uLive.value = this.live; UNI.uSea.value.set(origin[0], origin[1]); if (!(dt > 0)) return; this.fields();
    this.about = damp(this.about, 0, 1.1, dt); this.ships(dt, origin); this.bodies(dt, origin); this.falls(dt, origin); this.hoops(dt); this.still(dt, origin, X, Z);
    const r = G.renderer; this.near.flush(r, dt, X, Z); this.far.flush(r, dt, X, Z); UNI.uNear.value.set(this.near.c[0], this.near.c[1], this.near.side); UNI.uFar.value.set(this.far.c[0], this.far.c[1], this.far.side);
    this.fish.show(); this.foam();
  },
  turn(on) {
    this.on = on; this.root.visible = on; UNI.uLive.value = this.live; this.rings.length = 0; this.quiet = 0; this.was.clear();
    if (on) { this.fields(); this.near.wipe(); this.far.wipe(); const s = G.water.sea; if (s && !this.net) { /* the sea's own net, no further than is needed of it */ const g = this.net = new THREE.BufferGeometry(); g.setAttribute('position', s.g.attributes.position); g.setAttribute('cell', s.g.attributes.cell); g.setIndex(s.g.index); let r = 0, n = 0; while (r < 620) { r += Math.max(0.8, r * 0.05); n++; } g.setDrawRange(0, 150 * 3 + (n - 1) * 150 * 6); this.sheet.geometry = g; } G.water.mesh.add(this.sheet); } else { G.water.mesh.remove(this.sheet); this.big.on = false; this.big.root.visible = false; this.about = 0; }
    if (!on && this.shine.parent) this.shine.parent.remove(this.shine); this.sheet.visible = on; for (const [, f] of this.foams) for (const m of f) m.visible = on;
  },

  /* ---- what touches the water. `h`, `g`, `e`: how much of a flash, of a glow and of sparks. Places in the world ---- */
  seg(ax, az, bx, bz, ra, rb, h, g, e, end = 1, soft = 1) { this.near.add(ax, az, bx, bz, ra, rb, 0, soft, h, g, e, end); this.far.add(ax, az, bx, bz, ra, rb, 0, soft, h, g, e, end); },
  hoop(x, z, R, w, h, g, e) { this.near.add(x, z, R, w, 0, 0, 1, 1, h, g, e, 1); this.far.add(x, z, R, w, 0, 0, 1, 1, h, g, e, 1); },
  /* something has gone in: a ring that spreads, and for a stone more than one behind it */
  ring(x, z, r, k = 1, more = 0) { if (this.rings.some((q) => q.t < 0.12 && Math.hypot(q.x - x, q.z - z) < 0.5 && q.r >= r)) return; if (this.rings.length > 40) this.rings.shift(); this.rings.push({ x, z, r: clamp(r, 0.35, 9), k, more, t: 0 }); if (r > 1) { this.stir = 0; this.about = Math.max(this.about, 0.5 * k); } },
  hoops(dt) {
    for (const q of this.rings) { q.t += dt; for (let i = 0; i <= q.more; i++) { const t = q.t - i * 0.38; if (t < 0) continue; const R = q.r * (1 - Math.exp(-t * 1.7)) * (1.45 - 0.2 * i), e = q.k * Math.exp(-t * 1.5) * (1 - 0.22 * i); if (e > 0.02) this.hoop(q.x, q.z, R, 0.1 + 0.07 * q.r + 0.1 * t, e * Math.exp(-t * 1.3) * 0.9, e * 0.42, e * 0.8); } if (q.t < 0.1) { const w = 0.22 + 0.34 * q.r; this.seg(q.x, q.z, q.x, q.z, w, w, q.k, q.k * 0.85, q.k, 1, 1.5); } }
    this.rings = this.rings.filter((q) => q.t < 3.6);
  },
  /* a hull: along her side, most at the bow; the water she throws off it; and what she leaves. `L`: half her length, `beam(t)`: half her width, -1 at the stem; `T`: where her stern has been (render/wake.js), in the loaded numbers */
  hull(x, z, yaw, v, L, beam, T, o) {
    const w = clamp(Math.abs(v) / 11, 0, 1.15); if (w < 0.02) return 0; const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, t) => [x + c * a + s * t * L, z - s * a + c * t * L], N = 12, k = Math.pow(w, 0.7);
    for (const e of [-1, 1]) {
      let p = at(0, -1.0); for (let i = 1; i <= N; i++) { const t = -1 + 2 * i / N, q = at(e * (beam(t) + 0.15 + 0.3 * w), t), bow = Math.exp(-Math.pow((t + 0.95) / 0.3, 2)), E = k * (0.42 + 0.75 * bow); this.seg(p[0], p[1], q[0], q[1], 0.4 + 0.55 * w, 0.45 + 0.6 * w, E * (0.35 + 0.75 * bow), E, Math.min(1, E * 1.2)); p = q; }
      /* the fold of water off her bow, which stands out from her and dies */
      p = at(e * 0.2, -1.01); for (let i = 1; i <= 7; i++) { const u = i / 7, t = -1 + 0.95 * u, q = at(e * (beam(-1 + 0.5 * u) + 0.5 + 3.4 * w * Math.pow(u, 0.85)), t), E = k * Math.pow(1 - u, 1.1); this.seg(p[0], p[1], q[0], q[1], 0.28 + 0.3 * w, 0.28 + 0.4 * w * (1 - u) + 0.1, E * 0.9, E, E * 1.1); p = q; }
    }
    const a = at(-beam(0.9) * 0.7, 1.02), b = at(beam(0.9) * 0.7, 1.02); this.seg(a[0], a[1], b[0], b[1], 0.9 + 0.9 * w, 0.9 + 0.9 * w, k * 0.55, k * 0.95, Math.min(1, k * 1.15));
    /* and the two arms that part behind her */
    if (T) for (let i = 1; i < Math.min(T.length - 1, 34); i++) { const q = T[i], r = T[i + 1], u = Math.sin((q.x + o[0]) * 0.31 + Math.sin((q.z + o[1]) * 0.17) * 2) * Math.sin((q.z + o[1]) * 0.43 + 1), E = Math.pow(q.k, 0.7) * Math.exp(-q.t / 3.4) * (0.5 + 0.35 * u); if (E < 0.02) break; const wa = 2.35 + q.t * 1.05, wb = 2.35 + r.t * 1.05; for (const e of [-1, 1]) this.seg(q.x + o[0] + q.cx * wa * e, q.z + o[1] + q.cz * wa * e, r.x + o[0] + r.cx * wb * e, r.z + o[1] + r.cz * wb * e, 0.7 + 0.14 * q.t, 0.7 + 0.14 * r.t, E * 0.2, E, E); }
    return w;
  },
  ships(dt, o) {
    const s = G.sail, p = G.player; this.mine = 0;
    if (s && s.on && s.ship && G.zone === 'sea') {
      const x = s.x + o[0], z = s.z + o[1], w = this.mine = this.hull(x, z, s.yaw, s.v, SHIP.len / 2, half, s.wake && s.wake.trail, o) * gardenIn(x, z);
      if (w > 0.05) { this.about = Math.max(this.about, w); const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
        if (!G.noDraw && w > 0.3) { this.spray += dt * 46 * w; while (this.spray >= 1) { this.spray -= 1; const e = Math.random() < 0.5 ? -1 : 1, cx = Math.cos(s.yaw) * e, cz = -Math.sin(s.yaw) * e, X = s.x + fx * (SHIP.len / 2 - 0.4) + cx * 0.5, Z = s.z + fz * (SHIP.len / 2 - 0.4) + cz * 0.5; G.fx.glow.emit(X, 0.25 + Swell.at(X, Z), Z, fx * s.v * 0.55 + cx * (1 + Math.random() * 2.6), 1.2 + Math.random() * 2.6 * w, fz * s.v * 0.55 + cz * (1 + Math.random() * 2.6), 0.5 + Math.random() * 0.5, 0.05 + Math.random() * 0.04, 0.25, 1.5, 2.6, 0.9 * this.live, 7.5, 0.4, 0); } }
        /* fish, out of her way */
        if ((this.fish.next -= dt) <= 0) { this.fish.next = 0.9 + Math.random() * 2.2; const a = 7 + Math.random() * 12, e = Math.random() < 0.5 ? -1 : 1, b = e * (2.4 + Math.random() * 5), X = x + fx * (SHIP.len / 2 + a) + Math.cos(s.yaw) * b, Z = z + fz * (SHIP.len / 2 + a) - Math.sin(s.yaw) * b; this.fish.start(X, Z, x + fx * (SHIP.len / 2 + a - 5), z + fz * (SHIP.len / 2 + a - 5), 3 + Math.floor(Math.random() * 7), 0.8 + 0.35 * w); } }
    }
    if (G.seaships && G.seaships.made) for (const b of G.seaships.hulls) if (b.q && b.q.d < 1100) { const q = b.q; if (Math.hypot(q.x - this.far.c[0], q.z - this.far.c[1]) < 190) this.hull(q.x, q.z, q.yaw, q.v, b.H.L, (t) => b.H.half(t), b.wake.trail, o); }
  },
  /* her own white water and theirs, laid over again in light: made for a ship the first time she is near */
  foam() {
    { const r = G.sail && G.sail.on && G.sail.ship && G.sail.ship.root; if (r && this.shine.parent !== r) r.add(this.shine); }
    const L = []; if (G.sail && G.sail.on && G.sail.wake) L.push(G.sail.wake); if (G.seaships && G.seaships.made) for (const b of G.seaships.hulls) if (b.q && b.wake && b.wake.group.visible) L.push(b.wake);
    for (const w of L) { let f = this.foams.get(w); if (!f) { const a = new THREE.Mesh(w.side.geometry, foamMat(false)), b = new THREE.Mesh(w.back.geometry, this.mats.back); a.material.uniforms.uWay = w.u.uWay; a.material.uniforms.uRun = w.u.uRun; a.frustumCulled = b.frustumCulled = false; a.renderOrder = b.renderOrder = 6.1; a.name = b.name = 'sea:garden:foam'; w.side.add(a); w.back.add(b); this.foams.set(w, f = [a, b]); } const go = w.u.uWay.value > 0.14; f[0].visible = f[1].visible = go; }
  },
  /* who is in the water: the head and the chest as they go, each hand and each foot by its own speed */
  bodies(dt, o) {
    const p = G.player; for (const a of G.actors) {
      if (a.zone !== 'sea' || a.deck || !a.anim || !a.anim.b || !(a.afloat || a.mode === 'dive' || (a.wet || 0) > 0.3) || Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) > 60) { if (this.was.has(a)) this.was.delete(a); continue; }
      let w = this.was.get(a); const fresh = !w; if (!w) this.was.set(a, w = { at: {}, drip: 0 }); const top = Swell.at(a.pos.x, a.pos.z), me = a === p, tired = me ? lerp(1, 0.16, smooth(1, 9, this.quiet)) : 1 /* (what lives there has only so much light in it, and one who treads water in one place has soon had all of it) */, b = a.anim.b, v = a.vel ? Math.hypot(a.vel.x, a.vel.z) : 0; let most = 0;
      const limb = (id, v3, r, soft, k) => { const x = v3.x + o[0], z = v3.z + o[1], y = v3.y - top, l = w.at[id]; if (l && !fresh) { const sp = Math.hypot(x - l[0], y - l[1], z - l[2]) / dt; if (sp < 14) { const e = k * tired * smooth(soft, soft + 2.6, sp) * smooth(0.22, 0.02, Math.max(y, 0)) * smooth(-3.5, -0.5, y); if (e > 0.01) { this.seg(l[0], l[2], x, z, r, r, e * 0.9, e, Math.min(1, e * 1.25)); if (e > most) most = e; } } } w.at[id] = [x, y, z]; return y; };
      a.anim.head(_a); limb('head', _a, 0.34, 0.45, 0.75); if (b.chest) limb('chest', _a.setFromMatrixPosition(b.chest.matrixWorld), 0.42, 0.45, 0.7); if (b.hips) limb('hips', _a.setFromMatrixPosition(b.hips.matrixWorld), 0.34, 0.5, 0.6);
      for (const s of [1, -1]) { a.anim.hand(s, _a); const y = limb('hand' + s, _a, 0.2, 0.5, 1); /* and what runs off an arm as it comes up out of it */ if (me && !G.noDraw && y > 0.03 && y < 0.7 && v > 1 && Math.random() < dt * 34) G.fx.glow.emit(_a.x + rnd(0.05), _a.y - 0.03, _a.z + rnd(0.05), rnd(0.25), rnd(0.2), rnd(0.25), 0.55, 0.022 + Math.random() * 0.014, 0.3, 1.7, 2.8, this.live, 8, 0.2, 0); limb('foot' + s, _a.setFromMatrixPosition((s > 0 ? b.footR : b.footL).matrixWorld), 0.2, 0.6, 0.95); }
      if (me) { this.about = Math.max(this.about, 0.55 * most); this.swims = v; if (v > 1.2 && (this.fish.next -= dt) <= 0) { this.fish.next = 2.2 + Math.random() * 3.5; const A = p.yaw + rnd(0.9), D = 3 + Math.random() * 4, X = a.pos.x + o[0] - Math.sin(A) * D, Z = a.pos.z + o[1] - Math.cos(A) * D; this.fish.start(X, Z, a.pos.x + o[0], a.pos.z + o[1], 2 + Math.floor(Math.random() * 5), 0.75); } }
    }
    if (!this.was.has(p)) this.swims = 0;
  },
  /* what comes down into it: whatever was over the water a step ago and is under it now. An arrow goes on a little way, and a stone goes down, and both are lit as they go */
  falls(dt, o) {
    const one = (s, x, y, z, r, k, more, deep) => { const top = Swell.at(x, z), was = s.gardenY, now = y - top; s.gardenY = now; if (was === undefined) return; if (was > 0 && now <= 0) { this.ring(x + o[0], z + o[1], r, k, more); this.shed(x, top, z, r); } if (now <= 0 && now > -deep && s.gardenX !== undefined) { const e = k * smooth(deep, 0, -now); this.seg(s.gardenX + o[0], s.gardenZ + o[1], x + o[0], z + o[1], 0.12 * r + 0.06, 0.12 * r + 0.06, e, e, e); } s.gardenX = x; s.gardenZ = z; };
    for (const s of Shots.flying) if (s.zone === 'sea') one(s, s.p.x, s.p.y, s.p.z, 0.9, 1, 1, 3); for (const s of Boulders.flung) if (s.zone === 'sea') one(s, s.x, s.y, s.z, 3.4, 1, 3, 12);
  },
  /* drops of it thrown up, that shine as they fall */
  shed(x, y, z, r) { if (G.noDraw) return; for (let i = Math.round(10 + 16 * r); i > 0; i--) { const a = Math.random() * TAU, v = (0.3 + Math.random()) * (0.5 + 0.5 * r); G.fx.glow.emit(x + Math.cos(a) * 0.1 * r, y + 0.04, z + Math.sin(a) * 0.1 * r, Math.cos(a) * v, 1.1 + Math.random() * (1.3 + 0.9 * r), Math.sin(a) * v, 0.5 + Math.random() * 0.5, 0.022 + 0.02 * Math.random() * (1 + 0.4 * r), 0.25, 1.6, 2.7, this.live, 8.5, 0.3, 0); } },

  /* ---- lying still ---- */
  still(dt, o, X, Z) {
    const s = G.sail, p = G.player, aboard = !!(s && s.on && s.ship && p.deck === s.ship.deck), v = aboard ? Math.abs(s.v) : this.swims || 0, moves = v > (aboard ? 0.45 : 0.7) || this.rings.some((q) => q.r > 1.05); this.quiet = moves ? 0 : this.quiet + dt;
    const B = this.big; if (!B.on && this.quiet > (this.wait ?? BIG.wait) && this.here > 0.55 && this.live > 0.5 && (aboard || p.afloat) && !(G.weather && G.weather.now.rain > 0.5)) {
      /* under the middle of her and across her, from the side that is looked over; or by one who swims, ahead of them and then under */
      const look = G.cam.yaw, yaw = aboard ? s.yaw : look, side = Math.sin(look - yaw) > 0 ? -1 : 1, from = aboard ? yaw - side * 1.0 : look - side * 0.35, x = aboard ? s.x + o[0] + Math.sin(yaw) * -1.5 : X + Math.cos(look) * 1.6 * side, z = aboard ? s.z + o[1] + Math.cos(yaw) * -1.5 : Z - Math.sin(look) * 1.6 * side;
      B.go(x, z, from + Math.PI, aboard ? BIG.deep : BIG.swim); this.wait = BIG.again[0] + Math.random() * BIG.again[1]; this.quiet = 0;
    }
    B.step(dt, o, this.live, moves || p.mode === 'dive');
  },

  /* ---- what the light does to what is over it: asked by render/sky.js through the sea (world/sea.js), before the night's own light is worked out. Her side, her sails and a swimmer take it from below ---- */
  paint(k, own) { if (!this.on) { if (G.water) G.water.u.uGleam.value = 1; return; } const a = this.live * this.here; own.amb *= lerp(1, 0.85, a); own.sun *= lerp(1, 0.6, a); G.water.u.uGleam.value = lerp(1, 0.08, a); const g = k.gnd, n = a * clamp(this.about, 0, 1); g[0] += 0.01 * n; g[1] += 0.32 * n; g[2] += 0.95 * n; },
};

/* ---------------- to be seen ---------------- */
/* (worked out as the list of jump-ins asks for it, as the squall's is) */
export const gardenJumps = ({ seasoned }) => {
  const x = HOME.x + 20, z = HOME.z + 40, yaw = 2.5, b = SHIP.helm[2] + 0.74; const row = (id, o) => {
    const v = o.v || 0, go = v * 1.5; START[id] = { zone: 'sea', x, z, yaw, v, set: 0 };
    return { zone: 'sea', far: true, at: o.at || [(b - go) * Math.sin(yaw), (b - go) * Math.cos(yaw), yaw], y: SHIP.quarter + 0.02, ...o,
      setup() { seasoned(); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; S.w.day = 1; S.w.seed = 4190 /* so that the island which breathes lies in the same place each time (world/seaisle.js) */; setFlag('ship', id); setFlag('sea'); for (const k of ['redmouth', 'portclare', 'aurenne']) setFlag('sailed:' + k); G.Seas.build(); [G.Seas.region.origin[0], G.Seas.region.origin[1]] = [x, z]; },
      open() { Sail.sync(); if (!o.at) Sail.take(); G.cam.yaw = o.look ?? G.player.yaw; G.cam.pitch = o.pitch ?? 0.2; } };
  };
  return {
    'sea-garden': row('sea-garden', { v: 6, hour: 23, pitch: 0.32, name: 'The night garden', what: 'You are at the wheel at night, sails already in, on a still piece of sea. Whatever moves in this water is lit: the ship as she slows, fish under her bow, anything you throw or drop in. Let her stop, go to the side with the use key, and wait a minute without doing anything.', say: 'Let her stop. Then look over the side, and wait.' }),
    'sea-garden-day': row('sea-garden-day', { v: 6, hour: 12, name: 'The night garden at noon', what: 'The same place in the middle of the day. There is nothing here, and nothing says there ever is.', say: 'Nothing. That is right.' }),
    'sea-garden-swim': row('sea-garden-swim', { at: [22, 6, 2.1], y: -1.25, hour: 23, look: 2.1, pitch: 0.42, name: 'Swimming in the night garden', what: 'You are in the water at night, beside your ship. Swim, and every stroke is lit, with a line of light behind you. Then stop, and wait a minute. She can be climbed with the use key.', say: 'Swim. Then lie still, and wait.' }),
  };
};
