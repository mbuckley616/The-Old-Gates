/* global THREE */
// The frame: the world drawn into an HDR target, then bloom, a filmic curve, the grade and a vignette.
import { U } from './shared.js';

const FS_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/* A pixel that is no number (Session 3651; Michael, 26 Dec 2026: "black boxes with glowing white outlines that appear over
   many objects in the game"). One sum gone wrong in one shader (a power of something a hair under nought, where
   antialiasing reads past a triangle's edge) leaves one pixel that is not a number or is without end. Alone nobody would
   see it; the bloom's chain made each into a black square sixty pixels wide, with a white glow where a card turns it into
   the brightest thing there is. So neither the bloom nor the picture takes one: `broken` reads the bits themselves,
   which no compiler may reason away as it may a comparison of a number with itself */
const BROKEN = /* glsl */`
bool broken(vec3 c){ uvec3 b = floatBitsToUint(c) & uvec3(0x7fffffffu); return max(b.x, max(b.y, b.z)) > 0x45000000u; }   /* over 2048, without end or no number: their bits stand in that order, and nothing true here is brighter than a few dozen */
vec3 whole(vec3 c){ return broken(c) ? vec3(0.0) : max(c, 0.0); }
`;
const DOWN = /* glsl */`${BROKEN}
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; varying vec2 vUv;
void main(){
  vec3 c = whole(texture2D(tSrc, vUv).rgb) * 0.5;
  c += whole(texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb) * 0.125;
  c += whole(texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb) * 0.125;
  c += whole(texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb) * 0.125;
  c += whole(texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb) * 0.125;
  if (uThreshold > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThreshold * 0.6, uThreshold * 1.6, l); c = min(c, vec3(24.0)); }
  gl_FragColor = vec4(c, 1.0);
}`;
const UP = /* glsl */`
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; uniform float uMix; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 0.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(0.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, 1.0)).rgb;
  c = c * 0.125 + texture2D(tSrc, vUv).rgb * 0.5;
  gl_FragColor = vec4(mix(texture2D(tAdd, vUv).rgb, c, uMix), 1.0);
}`;
const FINAL = /* glsl */`${BROKEN}
uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uExposure; uniform float uBloom; uniform float uCorrupt; uniform float uTime;
uniform float uFade; uniform vec3 uFadeTo; uniform float uHurt; uniform float uDeath; uniform vec3 uTint; uniform float uSat; uniform float uVig;
uniform sampler2D tDepth; uniform mat4 uInvVP; uniform float uHush; uniform vec4 uHushA; uniform vec4 uHushB; uniform vec3 uHushK; uniform float uHushF;
varying vec2 vUv;
// how far inside one of the two lit places a point of the world is: about someone standing, from their feet (s.xyz) to
// their height (uHushK.z), s.w metres out; nothing where s.w is 0
float pool(vec3 w, vec4 s){ if (s.w <= 0.0) return 0.0; vec3 d = w - s.xyz; d.y -= clamp(d.y, 0.0, uHushK.z); return 1.0 - smoothstep(s.w * 0.62, s.w, length(d)); }
vec3 filmic(vec3 x){ // ACES, Narkowicz's fit
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main(){
  vec3 c = texture2D(tScene, vUv).rgb;
  if (broken(c)) {   /* what stands beside it is put in its place */
    vec2 t = 2.0 / vec2(textureSize(tScene, 0)); c = vec3(0.0); float n = 0.0;
    for (int i = 0; i < 12; i++) { vec2 o = (i < 4 ? 1.0 : i < 8 ? 3.0 : 7.0) * t * (i % 2 == 0 ? vec2(i % 4 == 0 ? 1.0 : -1.0, 0.0) : vec2(0.0, i % 4 == 1 ? 1.0 : -1.0)); vec3 q = texture2D(tScene, vUv + o).rgb; if (!broken(q)) { c += q; n += 1.0; } }
    c /= max(n, 1.0);
  }
  c = max(c, 0.0) + whole(texture2D(tBloom, vUv).rgb) * uBloom;
  c *= uExposure;
  // the world fallen away (Post.hush): everything dark and grey but what stands in the two lit places. Where a point
  // of the picture is in the world is read back from its depth; the sky is nowhere
  if (uHush > 0.0) {
    float z = texture2D(tDepth, vUv).x; vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 w = h.xyz / h.w;
    float keep = z >= 1.0 ? 0.0 : max(pool(w, uHushA), pool(w, uHushB + vec4(0.0, 0.0, 0.0, uHushF * smoothstep(0.4, 1.6, w.y - uHushB.y))));
    float lg = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, mix(vec3(lg) * uHushK.x * vec3(0.92, 0.97, 1.08), c * uHushK.y, keep), uHush);
  }
  // a painter's grade before the curve: warm lights, cool shadows, a little more colour
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c *= mix(vec3(0.94, 0.98, 1.08), vec3(1.06, 1.01, 0.93), smoothstep(0.0, 0.9, l));
  c *= uTint;
  c = filmic(c);
  // the world unpicked: colour drains, and what is left leans violet
  float g = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, vec3(g) * vec3(0.95, 0.88, 1.07), uCorrupt * 0.4);
  c = mix(c, vec3(g * 0.55) * vec3(1.0, 0.9, 0.8), uDeath);
  c = pow(c, vec3(1.0 / 2.2));
  vec2 q = vUv - 0.5;
  float v = dot(q, q);
  c *= 1.0 - v * uVig;
  c = mix(c, vec3(0.45, 0.02, 0.01), uHurt * smoothstep(0.08, 0.55, v));
  c += (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(mix(c, uFadeTo, uFade), 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.scale = 1; this.samples = 4; this.levels = 5;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
    this.quad.frustumCulled = false;
    this.qscene = new THREE.Scene(); this.qscene.add(this.quad);
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.down = mk(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } });
    this.up = mk(UP, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uMix: { value: 0.5 } });
    this.final = mk(FINAL, {
      tScene: { value: null }, tBloom: { value: null }, uExposure: { value: 1.0 }, uBloom: { value: 0.09 }, uCorrupt: U.uCorrupt, uTime: U.uTime,
      uFade: { value: 0 }, uFadeTo: { value: new THREE.Color(0, 0, 0) }, uHurt: { value: 0 }, uDeath: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uSat: { value: 1.12 }, uVig: { value: 0.75 },
    });
    /* The world fallen away (Session 3445; Michael, 23 Dec 2026: "make the entire world go dark/greyscale, and just
       illuminate himself and you"). `k`, 0 to 1, is how far; `a` and `b` are the two lit places (x, y, z of someone's
       feet, and how many metres out the light reaches: 0 for none); `dim` is how much of the rest's light is left,
       `lift` how much brighter the lit are, `tall` how high a lit place stands. Whoever wants it sets these each
       frame (fx/hush.js does it for a scene). It costs a depth picture, which the frame only keeps while k is over 0 */
    this.hush = { k: 0, a: new THREE.Vector4(), b: new THREE.Vector4(), dim: 0.13, lift: 1.3, tall: 1.9, flare: 0 };   /* `flare`: how much further out the second is lit over the knees, for what is wide at the top and stands on the dark ground */
    Object.assign(this.final.uniforms, { tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uHush: { value: 0 }, uHushA: { value: this.hush.a }, uHushB: { value: this.hush.b }, uHushK: { value: new THREE.Vector3() }, uHushF: { value: 0 } });
    /* what is drawn over the finished picture (`over(post, camera)`, which may ask the depth where things are), and how much brighter the frame is for a breath
       (an old stone's moment: fx/awaken.js; Session 3826). Null and 0, and nothing is asked */
    this.over = null; this.flash = 0;
    this.rt = null; this.mips = []; this.ups = []; this.deep = false;
    this.resize();
  }
  resize() {
    const size = this.r.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(8, Math.round(size.x * this.scale)), h = Math.max(8, Math.round(size.y * this.scale));
    if (this.rt && this.rt.width === w && this.rt.height === h && this.rt.samples === this.samples && !!this.rt.depthTexture === this.deep) return;
    this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.mips.forEach((m) => m.dispose()); this.ups.forEach((m) => m.dispose());
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: this.samples, ...(this.deep ? { depthTexture: new THREE.DepthTexture(w, h) } : null) });
    this.mips = []; this.ups = [];
    let mw = w, mh = h;
    for (let i = 0; i < this.levels; i++) {
      mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1);
      this.mips.push(new THREE.WebGLRenderTarget(mw, mh, opt));
      if (i < this.levels - 1) this.ups.push(new THREE.WebGLRenderTarget(mw, mh, opt));
    }
  }
  /* Every shader the place in view is drawn with, asked for together (Session 3587). Left to the first frame, each was asked
     for as its first mesh came up and waited for on the spot, one after another, a dozen in a region: asked for all at
     once the card's driver works on several side by side, and the frame waits for the longest and not for the sum. What
     stands behind the view is readied too, so turning round is no hitch. It draws nothing. (`compile` walks a whole scene,
     hidden regions and all: it is handed one that shows only what is visible, and the real one for its lights) */
  /* the shaders of what has just been built, asked for while the next is being built: the card works on them beside the game, and
     the first frame that shows them all has them ready (Session 3771). One that is never asked for here is asked for by `ready` */
  soon(group, camera, scene) { const was = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.compile({ traverse: (fn) => group.traverseVisible(fn), traverseVisible() {} }, camera, scene); this.r.setRenderTarget(was); }
  /* a group not shown yet drawn once, into one pixel of the picture that the next frame draws over: its shapes and its colours go to the card and its
     shaders are finished with now, and not in the frame it is first seen in (game/crossing.js; Session 3789). In steps (Session 3802): its shaders are asked
     for, a few to a step; 'wait' while the card makes them, which it does beside the game where it can; then what is in it, one thing to a step ('first': with a shader not drawn with before).
     `group`: standing in the scene or in nothing */
  *warm(group, camera, scene) {
    if (!this.high) { this.high = camera.clone(); this.high.position.set(0, 2600, 1); this.high.lookAt(0, 0, 0); this.high.updateMatrixWorld(); } camera = this.high;   /* from far over the region's middle, whole in the one pixel */
    const r = this.r, list = [], mats = new Set(), first = new Set(); group.updateMatrixWorld();
    group.traverseVisible((o) => { if (!o.isMesh && !o.isPoints && !o.isLine) return; list.push(o); const M = [].concat(o.material); if (M.some((m) => !mats.has(m))) first.add(o); M.forEach((m) => mats.add(m)); });
    const into = (fn) => { const had = r.getRenderTarget(); r.setRenderTarget(this.rt); try { fn(); } finally { r.setRenderTarget(had); } };
    for (const o of first) { into(() => r.compile({ traverse: (fn) => fn(o), traverseVisible() {} }, camera, scene)); yield 'shader'; }
    const made = () => { for (const m of mats) { const q = r.properties.get(m).currentProgram; if (q && !q.isReady()) return false; } return true; };
    for (let i = 0; i < 300 && !made(); i++) yield 'wait';
    for (const o of list) { this.one(o, camera, scene); yield first.has(o) ? 'first' : 'drawn'; }
  }
  /* one thing drawn by itself into that pixel, with its scene's lights and nothing else of it */
  one(o, camera, scene) {
    const r = this.r, rt = this.rt, had = r.getRenderTarget(), none = [], sh = r.shadowMap.autoUpdate, v = rt.viewport.clone(), cull = o.frustumCulled, kids = scene.children, own = o.children;
    scene.children = [...kids.filter((q) => q.isLight), o]; o.children = none; o.frustumCulled = false; r.shadowMap.autoUpdate = false;
    rt.viewport.set(0, 0, 1, 1); rt.scissor.set(0, 0, 1, 1); rt.scissorTest = true; r.setRenderTarget(rt);
    try { r.render(scene, camera); } finally { rt.viewport.copy(v); rt.scissor.copy(v); rt.scissorTest = false; r.shadowMap.autoUpdate = sh; o.frustumCulled = cull; o.children = own; scene.children = kids; r.setRenderTarget(had); }
  }
  ready(scene, camera) {
    this.r.setRenderTarget(this.rt);
    this.r.compile({ traverse: (fn) => scene.traverseVisible(fn), traverseVisible() {} }, camera, scene);
  }
  /* and those of whatever is here and not to be seen yet: a spark's ribbon, a word's fire, a ring on the ground, somebody who is still far off. Asked for as
     it is first drawn, each stops the game in the middle of the blow that shows it, and the card makes them just as well beforehand, one to a step, in the time a
     frame leaves over (main.js, core/idle.js; Session 3873). An effect that makes its material as it happens keeps one of the same kind hidden in the scene
     (`keep`), both to be asked for here and because three lets a shader go with the last thing drawn with it, and would make it again each time */
  *later(scene, camera) {
    const r = this.r, seen = new Set(), list = []; scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; const M = [].concat(o.material); if (M.every((m) => seen.has(m) || (r.properties.has(m) && r.properties.get(m).currentProgram))) return; M.forEach((m) => seen.add(m)); list.push(o); }); yield;
    for (const o of list) { if ([].concat(o.material).some((m) => !m)) continue; const was = r.getRenderTarget(); r.setRenderTarget(this.rt); try { r.compile({ traverse: (fn) => fn(o), traverseVisible() {} }, camera, scene); } finally { r.setRenderTarget(was); } yield; }
    /* and the finished picture as a save's small copy is cut from it: into a texture, where the frame's own goes to the screen (game/picture.js) */
    const was = r.getRenderTarget(); this.quad.material = this.final; r.setRenderTarget(this.mips[0]); r.compile(this.qscene, this.cam); r.setRenderTarget(was);
  }
  /* materials held for `later`: `o`, what the mesh that will wear it is like (instanced, boned) */
  static keep(scene, mats, o = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); for (const m of [].concat(mats)) { const q = Object.assign(new THREE.Mesh(g, m), o); q.name = 'kept'; q.visible = false; q.matrixAutoUpdate = false; scene.add(q); } }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qscene, this.cam); }
  render(scene, camera) {
    const r = this.r, H = this.hush, f0 = this.final.uniforms, W = this.water && this.water.on ? this.water : null /* the eye is under water (fx/underwater.js; Session 3614) */, deep = H.k > 0.001 || !!W || !!this.over;
    if (deep !== this.deep) { this.deep = deep; this.resize(); }
    f0.uHush.value = deep && H.k > 0.001 ? Math.min(1, H.k) : 0; f0.tDepth.value = deep ? this.rt.depthTexture : null;
    if (deep) { f0.uHushK.value.set(H.dim, H.lift, H.tall); f0.uHushF.value = H.flare; f0.uInvVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); }
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    // bloom: bright pass down the chain, then back up
    const seen = W ? W.pass(this, camera) : this.rt; let src = seen;
    for (let i = 0; i < this.levels; i++) {
      const d = this.down.uniforms;
      d.tSrc.value = src.texture; d.uTexel.value.set(1 / src.width, 1 / src.height); d.uThreshold.value = i === 0 ? 1.0 : 0;
      this.pass(this.down, this.mips[i]); src = this.mips[i];
    }
    for (let i = this.levels - 2; i >= 0; i--) {
      const u = this.up.uniforms;
      u.tSrc.value = src.texture; u.tAdd.value = this.mips[i].texture; u.uTexel.value.set(1 / src.width, 1 / src.height); u.uMix.value = 0.55;
      this.pass(this.up, this.ups[i]); src = this.ups[i];
    }
    const f = this.final.uniforms;
    f.tScene.value = seen.texture; f.tBloom.value = src.texture;
    const e = f.uExposure.value; f.uExposure.value = e * (1 + this.flash);
    this.pass(this.final, null); f.uExposure.value = e;
    if (this.over) { const a = r.autoClear; r.autoClear = false; r.setRenderTarget(null); this.over(this, camera); r.autoClear = a; }
  }
}
