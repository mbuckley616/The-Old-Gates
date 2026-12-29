/* global THREE */
// The moment an old stone wakes, and the moment it gives (Session 3826). Michael, 27 Dec 2026, of the fountain's stone: "I feel like the revelation of
// the carvings underneath should be a bigger deal. A simple chime felt like it landed flat. There should be more of a dramatic 'whoa - this is something
// important that will give me power'."
//
// `reveal` is the promise and `gift` pays it. In both the world goes dark and quiet but for the stone and you (fx/hush.js), the stone's script runs out over
// the ground and up whatever stands on it (`RUNES`, drawn over the finished picture from what the depth says is where), the circle the stone was torn from
// is finished in light about it (`HALO`), and the wind or the water of the place is drawn to it. The reveal stops there, on an unfinished chord, and lets the
// world go. In the gift the script climbs your own body too, and then all of it runs back, out of the land and the air, through you and into the limb that is to have it.
//
//   Moment.begin(kind, st, then, told)     from game/earned.js alone (`earnStone`, and `lightInto` where there is no stone), which owns the giving: nothing is given here, and nothing here is waited for
//   Moment.update(dt)                      each frame, from there too
// `told` is called as the light goes home, `then` as it ends; both at once, and once, where it is cut short (you walked out of the zone, or died).
// The view is never turned; in a stone's gift it comes nearer, and is given back as the moment ends (Session 3848). The player is held for `HOLD` seconds of the gift (4.7 at a stone: `SLOW`) and none of the reveal, and nothing can hurt them while either lasts.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { U } from '../render/shared.js';
import { Looks } from './schoolfx.js';
import { SIGNS, kinOf } from '../world/oldstone.js';
import { Hush } from './hush.js';
import { Palm } from './palm.js';
import { readyPiece, hushPiece, elementOf } from '../core/elementpiece.js';

import { LASTS, HOLD, BEAT, SLOW, LATE } from './awakentimes.js';
export { LASTS, HOLD, BEAT, SLOW };   /* the times of it, in a file that needs nothing else, so that what sounds in it can be played without it (Session 3864) */
const own = (t) => { const k = (t - SLOW.from) / (SLOW.to - SLOW.from); return k <= 0 ? t : k >= 1 ? t - LATE : SLOW.from + SLOW.of * (k - 0.85 * Math.sin(k * 2 * Math.PI * SLOW.steps) / (2 * Math.PI * SLOW.steps)); };
const CLOSER = 1;   /* how far the view comes in, 0 to 1 (`Cam.closer`, actors/player.js) */
const PI = Math.PI, clamp = (x) => Math.max(0, Math.min(1, x)), ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const STAND = 0.5, BESIDE = 0.12, KNEEL = 0.46, EDGE = 0.16, KNEE = { crouch: 0.74, lean: 1.1, head: -0.55, twist: 0.6 };   /* from the face to the middle of you; how far to its left you stand, so that the right hand is on the socket; and how far before a knee the hand goes down */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), LIMB = [new THREE.Vector3(), new THREE.Vector3()];

/* ---- the script on the land. Rings of it about the stone's foot, some written, some only ruled, broken off here and there, and straight lines between them;
   a wall takes them on up, and a body has them small, from the feet. uRun: how far out it has got; how strong; how far in it has been drawn back; how bright its front is.
   uMan: the player's feet, and how far up them it has climbed (0 to 1). uLimb: the two places it goes home to, and in uHome how near to them is left */
const RUNES = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInvVP; uniform sampler2D noiseTex; uniform float uTime; uniform vec3 uFoot; uniform vec4 uRun; uniform vec3 uLight; uniform vec4 uMan; uniform vec3 uLimb0; uniform vec3 uLimb1; uniform vec2 uHome; uniform vec4 uSlab; varying vec2 vUv;
${SIGNS}
float h1(float a, float b){ return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }
void main(){
  float z = texture2D(tDepth, vUv).x; if (z >= 1.0) discard;
  vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 w = h.xyz / h.w, d = w - uFoot; float flat_ = length(d.xz), m = flat_ + max(0.0, d.y - 0.7 - 0.22 * flat_), a = atan(d.z, d.x) / 6.2831853 + 0.5;
  float W = 0.66, rw = m / W, row = floor(rw), f = fract(rw), px = clamp(fwidth(m) / W, 0.003, 1.0), kind = h1(row, 3.0), way = mod(row, 2.0) < 0.5 ? 1.0 : -1.0, ra = fract(a + way * uTime * 0.006 / (1.0 + row * 0.12) + 1.0);
  float n = max(6.0, floor(6.2831853 * (row + 0.5) * 1.15)), part = floor(ra * (3.0 + floor(row * 0.6))), on = step(0.24, h1(row, part + 9.0)), ink = 0.0, e = clamp(px * 0.8, 0.02, 0.4), far = smoothstep(0.25, 0.7, px);
  if (kind < 0.6) ink = mix(signAt(vec2(ra * n, clamp((f - 0.1) / 0.8, 0.0, 1.0)), e, row + 11.0), 0.26, far); 
  else if (kind < 0.85) ink = mix(max(smoothstep(0.05 + e, 0.05 - e * 0.5, abs(f - 0.3)), 0.7 * smoothstep(0.03 + e, 0.03 - e * 0.5, abs(f - 0.62))), 0.2, far);
  ink *= on;
  /* the lines between, each for some of the way, with a light that runs along them */
  float sp = 36.0, sa = a * sp, si = floor(sa), sd = abs(fract(sa) - 0.5) / sp * 6.2831853 * max(flat_, 0.3), sw = 0.022 + 0.6 * px * W, line = smoothstep(sw, sw * 0.4, sd) * step(0.62, h1(si, floor(m / 3.7) + 21.0)), run = fract(m * 0.16 - uTime * 0.9 + h1(si, 5.0)); ink = max(ink, line * (0.35 + 0.9 * smoothstep(0.75, 1.0, run)));
  float front = uRun.x - m, live = smoothstep(0.0, 0.5, front) * smoothstep(uRun.z, uRun.z - 1.6, m), lead = exp(-max(front, 0.0) * 1.3) * step(0.0, front), back = exp(-abs(uRun.z - m) * 1.1);
  float k = ink * live * (0.62 + 1.5 * lead * uRun.w + 1.3 * back) + live * lead * uRun.w * 0.16 + back * 0.1 * step(m, uRun.z); k *= uSlab.w > 0.0 && d.y > 0.25 && flat_ < uSlab.w && abs(dot(d.xz, uSlab.xy)) < uSlab.z ? 0.0 : 1.0; /* not on the stone, which has its own */ k *= uRun.y * smoothstep(uRun.x + 6.0, 4.0, m * 0.55) * smoothstep(0.35, 0.9, m);
  /* and the body */
  vec3 b = w - uMan.xyz; float br = length(b.xz), in_ = smoothstep(0.66, 0.58, br) * smoothstep(0.05, 0.14, b.y) * smoothstep(2.25, 2.1, b.y);
  if (in_ > 0.0 && uMan.w <= 0.0) k *= 1.0 - in_; else if (in_ > 0.0) { float s = 0.085, up = uMan.w * 2.3, by = b.y / s, bx = (atan(b.z, b.x) * 0.34) / s, pb = clamp(fwidth(by), 0.01, 1.0), eb = clamp(pb * 0.7, 0.04, 0.4), g = mix(signAt(vec2(bx, by), eb, floor(by) + 3.0), 0.3, smoothstep(0.4, 0.9, pb)), edge = exp(-abs(up - b.y) * 6.0);
    float near = min(distance(w, uLimb0), distance(w, uLimb1)), home = smoothstep(uHome.x, uHome.x * 0.55, near); k = mix(k, (g * (0.62 + 0.9 * edge) + 0.22 * edge) * step(b.y, up) * home + uHome.y * home * (0.35 + 0.4 * g), in_); }
  gl_FragColor = vec4(uLight * k, 0.0);
}`;
/* ---- the circle made whole: rings of script in the air in the stone's own plane, where its missing stone was. uK: how much of the way round it has come; how bright; how the light runs; how wide it may be */
const HALO = /* glsl */`
uniform sampler2D noiseTex; uniform float uTime; uniform vec4 uK; uniform vec3 uLight; uniform float uR; uniform float uSize; uniform float uFrom; uniform sampler2D tDepth; uniform vec2 uView; varying vec2 vP;
${SIGNS}
void main(){
  if (texture2D(tDepth, gl_FragCoord.xy / uView).x < gl_FragCoord.z - 0.000002) discard;   /* behind something */
  float r = length(vP), o = r / uR, a = atan(vP.y, vP.x) / 6.2831853; float ri = (o - 0.22) / 0.178, row = floor(ri), f = fract(ri); if (row < 0.0) discard;
  float s = fract(a - uFrom + 1.0), away = min(s, 1.0 - s) * 2.0, to = uK.x * 1.16 - row * 0.025, come = smoothstep(to, to - 0.08, away) + 2.0 * smoothstep(0.05, 0.0, abs(away - to + 0.04)) * step(uK.x, 0.99);   /* it grows both ways from the side the stone was torn on */
  float w = 0.178 * uR, y = f * w / uSize, rows = floor(w * 0.8 / uSize), yy = (y - 0.1 * w / uSize), cnt = floor(6.2831853 * (0.22 + (row + 0.5) * 0.178) * uR / uSize), px = clamp(max(fwidth(vP.x), fwidth(vP.y)) / uSize, 0.01, 1.0), e = clamp(px * 0.7, 0.02, 0.35);
  float turn = (mod(row, 2.0) < 0.5 ? 1.0 : -1.0) * uTime * 0.02, g = yy > 0.0 && yy < rows ? mix(signAt(vec2(fract(a + turn + 1.0) * cnt, yy), e, row * 5.0 + 1.0), 0.28, smoothstep(0.4, 0.9, px)) : 0.0;
  float rim = smoothstep(0.03, 0.0, abs(f - 0.05)) + 0.6 * smoothstep(0.025, 0.0, abs(f - 0.95)), out_ = row > 4.5 ? smoothstep(1.9, 1.1, o) * step(0.35, fract(sin(row * 91.7 + floor(s * 7.0) * 17.3) * 4375.5)) : 1.0;
  float run = fract(o * 0.9 * uK.z - uTime * 0.8), k = (g * (0.55 + 1.2 * smoothstep(0.5, 0.0, run)) + rim * 0.5 + 0.02) * out_ * step(o, uK.w);
  gl_FragColor = vec4(uLight * k * come * uK.y, 0.0);
}`;
const FS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
let runes = null, halo = null, sky = null, hum = false; const heard = new Set();
function make() {
  if (runes) return; const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };
  runes = new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: RUNES, depthTest: false, ...add, uniforms: { tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, noiseTex: U.noiseTex, uTime: U.uTime, uFoot: { value: new THREE.Vector3() }, uSlab: { value: new THREE.Vector4() }, uRun: { value: new THREE.Vector4() }, uLight: { value: new THREE.Vector3(1, 1, 1) }, uMan: { value: new THREE.Vector4() }, uLimb0: { value: LIMB[0] }, uLimb1: { value: LIMB[1] }, uHome: { value: new THREE.Vector2(9, 0) } } });
  if (G.post) { const f = G.post.final.uniforms; runes.uniforms.tDepth = f.tDepth; runes.uniforms.uInvVP = f.uInvVP; }
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: HALO, side: THREE.DoubleSide, depthTest: false, ...add, uniforms: { noiseTex: U.noiseTex, uTime: U.uTime, uK: { value: new THREE.Vector4() }, uLight: { value: new THREE.Vector3(1, 1, 1) }, uR: { value: 1 }, uSize: { value: 0.2 }, uFrom: { value: 0 }, tDepth: runes.uniforms.tDepth, uView: { value: new THREE.Vector2(1, 1) } } });
  halo = new THREE.Group(); halo.name = 'old-stone-halo'; halo.visible = false; const geo = new THREE.PlaneGeometry(2, 2);
  for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = 7; halo.add(q); } halo.mat = m; sky = new THREE.Scene(); sky.add(halo);
}

/* drawn over the finished picture, dark or not: the land's script, and the circle */
const overlay = (post, camera) => { post.pass(runes, null); if (halo.visible) { post.r.getDrawingBufferSize(halo.mat.uniforms.uView.value); post.r.setRenderTarget(null); post.r.render(sky, camera); } };

export const Moment = {
  on: false, st: null, kind: null, t: 0, then: null, told: null, mine: false, was: null,
  /* near one for the first time: its sounds are fetched and its shaders made, so that the moment itself waits for nothing */
  /* the element's own music, from further off: it is a file, and comes over the wire (core/elementpiece.js; Session 3915) */
  hear(magic = 'wind') { if (!heard.has(magic) && readyPiece(magic)) heard.add(magic); },
  ready(magic = 'wind') { this.hear(magic); if (hum) return; hum = true; make(); say('stone_near', G.player.pos); if (!G.post || G.noDraw) return; const r = G.renderer, had = r.getRenderTarget(), c = { traverse: (fn) => halo.traverse(fn), traverseVisible() {} }; r.setRenderTarget(null); r.compile(c, G.camera, sky); const q = new THREE.Mesh(halo.children[0].geometry, runes); r.compile({ traverse: (fn) => fn(q), traverseVisible() {} }, G.post.cam, G.post.qscene); r.setRenderTarget(had); },
  begin(kind, st, then, told) {
    if (this.on) this.cut(); make(); Object.assign(this, { on: true, st, kind, t: 0, real: 0, slow: kind === 'gift' && (!!st.drawn || !!st.long) && !st.free, then: then || null, told: told || null, hit: false, off: false, mine: true, who: S.c });
    const p = G.player, F = st.drawn, K = kinOf(st.magic), size = F ? F.r : 1.7, flat = !F || st.o.form === 'flat'; this.flat = flat; this.size = size;
    say('stone_' + (kind === 'gift' && !this.slow ? 'light' : kind) + '_' + elementOf(st.magic), p.pos); p.upT = Math.max(p.upT, G.t + LASTS[kind] + (this.slow ? LATE : 0) + 0.3);
    Hush.on({ music: 'none', secs: kind === 'gift' ? 0.55 : 0.75 });
    const u = runes.uniforms, h = halo.mat.uniforms; u.uLight.value.set(...K.light); u.uFoot.value.set(st.heart[0], st.floor, st.heart[2]); u.uHome.value.set(9, 0); if (flat) u.uSlab.value.set(0, 0, 0, 0); else u.uSlab.value.set(Math.sin(F.g.rotation.y), Math.cos(F.g.rotation.y), 0.2 * size * 0.6 + 0.12, size * 1.3); u.uMan.value.w = 0; h.uLight.value.set(...K.light); h.uR.value = size; h.uSize.value = flat ? 0.15 : size > 4 ? 0.3 : 0.2; h.uFrom.value = K.torn ?? 0.5;
    this.hold = null;
    if (kind === 'gift' && !st.free /* (a gate's light: the script climbs you and you may walk. world/gateawake.js, Session 3831) */) {
      p.rapt = true; p.vel.x = p.vel.z = 0; const yaw = Math.atan2(-(st.heart[0] - p.pos.x), -(st.heart[2] - p.pos.z)), low = flat && st.heart[1] < p.pos.y + 0.7; let to = null;
      /* to the socket, on the side you came to: a step, to where a palm laid on its face is at the end of a bent arm. And a stone that lies is knelt to, where you are */
      let palm = null; if (p.armed) { p.armed = false; p.keepOut = false; }
      if (F && !flat) { const q = F.g.rotation.y, bx = Math.sin(q), bz = Math.cos(q), side = (p.pos.x - st.heart[0]) * bx + (p.pos.z - st.heart[2]) * bz > 0 ? 1 : -1, n = [bx * side, 0, bz * side], face = side > 0 ? q : q + PI, rx = Math.cos(face), rz = -Math.sin(face); palm = Palm.find(F.g, p.rig, st.heart, n, [-0.2 * rx, 1, -0.2 * rz]); const far = (palm ? palm.out : 0.5) + STAND, x = st.heart[0] + n[0] * far - rx * BESIDE, z = st.heart[2] + n[2] * far - rz * BESIDE; if (Math.hypot(x - p.pos.x, z - p.pos.z) < 2.2) to = [x, z, face]; }
      else if (F && low) { /* one that lies: to the round middle of it, which keeps together while the rest of it opens, and a knee to it */ const c = Math.sin(yaw), d = Math.cos(yaw), rx = d, rz = -c, x = st.heart[0] + c * EDGE, z = st.heart[2] + d * EDGE, X = x + c * KNEEL - rx * BESIDE, Z = z + d * KNEEL - rz * BESIDE; palm = Palm.find(F.g, p.rig, [x, st.heart[1], z], [0, 1, 0], [-c - 0.2 * rx, 0, -d - 0.2 * rz]); if (Math.hypot(X - p.pos.x, Z - p.pos.z) < 2.6) to = [X, Z, yaw]; else palm = null; }
      this.hold = { yaw: to ? to[2] : yaw, to, low, palm }; p.pose = this.pose = (P) => this.hands(P); if (palm && !p.settle) { p.settle = this.settle = (rig) => this.lay(rig); }
    }
    return true;
  },
  /* the hand laid on it; the breath as it comes home; and both hands let down */
  hands(P) {
    const t = this.t, up = ramp(t, 0.05, 0.45), got = ramp(t, 2.3, 2.5), end = 1 - ramp(t, 2.8, 3.2), H = this.hold, k = up * end; if (!H) return; if (H.palm) return this.onto(P, H, t, got, end);
    P.rw = k; P.rd.set(0, 0.75, -0.66); P.rh.set(lerp(0.13, 0.42, got), lerp(H.low ? 0.45 : 1.3, 1.08, got), lerp(-0.56, -0.2, got)); P.lw = k * lerp(0.4, 1, got); P.lh.set(lerp(-0.2, -0.42, got), lerp(0.95, 1.08, got), lerp(-0.2, -0.2, got));
    P.crouch = (H.low ? 0.42 : 0.03) * k * (1 - got) ; P.lean = lerp(H.low ? 0.5 : 0.12, -0.1, got) * k; P.head = lerp(0.05, -0.28, got) * k;
  },
  /* and where there is a face to lay it on: out before it, on to it, and off it before the arm is drawn back */
  onto(P, H, t, got, end) {
    const p = G.player, up = ramp(t, 0.1, 0.5), k = up * end, on = 1 - ramp(t, 2.36, 2.5); Palm.wrist(H.palm, 0.17 * (1 - ramp(t, 0.45, 0.85)) + 0.16 * ramp(t, 2.3, 2.42), _w); p.anim.root.worldToLocal(_w);
    P.rw = k; P.rd.set(0, 0.75, -0.66); P.rh.set(0.42, 1.08, -0.2).lerp(_w, on); if (H.low && t > 0.9 && on === 1) p.anim.cur.rh.copy(P.rh); /* the stone rises under it: no lag */ P.lw = k * lerp(H.low ? 0.9 : 0.4, 1, got); P.lh.set(lerp(-0.2, -0.42, got), lerp(H.low ? 0.27 : 0.95, 1.08, got), lerp(H.low ? -0.16 : -0.2, -0.2, got));
    P.crouch = (H.low ? KNEE.crouch : 0.03) * k * (1 - got); P.lean = lerp(H.low ? KNEE.lean : 0.14, -0.1, got) * k; P.head = lerp(H.low ? KNEE.head : 0.05, -0.28, got) * k; if (H.low) P.twist = KNEE.twist * k * (1 - got); p.rig.curl && (p.rig.curl.Rx = k * on > 0.4 ? 0 : undefined);
  },
  lay(rig) { const H = this.hold, t = this.t; if (H && H.palm) Palm.lay(H.palm, rig, ramp(t, 0.15, 0.5) * (1 - ramp(t, 2.42, 2.6))); },
  update(dt) {
    if (!this.on) { if (this.mine) this.rest(dt); return; }
    const p = G.player, st = this.st, gift = this.kind === 'gift'; this.real += dt; this.t = this.slow ? own(this.real) : this.real; const t = this.t; if (this.who !== S.c) { this.then = this.told = null; this.cut(); return; /* another character's game has been opened */ } if (p.dead || G.zone !== st.o.zone) { this.cut(); return; }
    if (this.slow && G.cam) G.cam.closer = CLOSER * ramp(this.real, 0.1, 1.5) * (1 - ramp(t, 2.6, 3.8));
    if (gift && !st.free) {
      const H = this.hold; if (t < HOLD) { p.vel.x = p.vel.z = 0; let d = H.yaw - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 9); if (H.to && t < 0.6) { const k = Math.min(1, dt * 7); p.pos.x += (H.to[0] - p.pos.x) * k; p.pos.z += (H.to[1] - p.pos.z) * k; } } else p.rapt = false;
      if (t >= LASTS.gift - 0.5 && p.pose === this.pose) p.pose = null;
    }
    this.draw(t, dt, gift); if (this.hold && this.hold.low && this.hold.palm && t < 2.4) Palm.follow(this.hold.palm, st.drawn.g, p.rig, dt); if (t >= BEAT[this.kind] && !this.hit) { this.hit = true; this.arrive(gift); } if (t >= LASTS[this.kind]) this.cut();
  },
  draw(t, dt, gift) {
    const st = this.st, p = G.player, u = runes.uniforms, h = halo.mat.uniforms, B = BEAT[this.kind], size = this.size, flat = this.flat, over = LASTS[this.kind];
    if (!this.off && t > B + (st.free ? -0.05 : gift ? 0.15 : 0.4)) { this.off = true; Hush.off(st.free ? 0.3 : gift ? 0.9 : 1.0); } Hush.at(0, p.pos.x, p.pos.y, p.pos.z, gift ? 1.9 : 1.4); Hush.at(1, st.heart[0], st.floor, st.heart[2], flat ? size * 1.5 : size * 0.62); Hush.update(dt); if (G.post) { const H = G.post.hush; H.tall = flat ? 1.9 : 1.9 + size * 1.3 * ramp(t, 0, 0.5); H.dim = 0.07; H.lift = 1.05; H.flare = flat ? 0 : size * 1.4; }
    /* the land */
    const run = gift ? ramp(t, 0.25, 1.6) * 34 : ramp(t, 0.6, 2.3) * 27, back = gift ? lerp(40, 0.2, ramp(t, 1.55, 2.42) ** 0.8) : 60, let_ = gift ? 1 - ramp(t, 2.35, 2.5) : 1 - ramp(t, B + 0.35, over); u.uRun.value.set(run, let_ * (0.85 - 0.3 * U.uNight.value), back, 1 - ramp(t, 1.4, 2.2)); if (G.post) G.post.over = overlay;
    /* you */
    u.uMan.value.set(p.pos.x, p.pos.y, p.pos.z, gift ? ramp(t, 0.35, 1.6) : 0); if (gift) { this.limbs(); u.uHome.value.set(lerp(2.6, 0.3, ramp(t, 1.65, 2.4)) * (1 - 0.0 * t), 1.3 * ramp(t, 1.9, 2.4) * (1 - ramp(t, 2.5, 3.7))); if (t > 3.7) u.uMan.value.w = 0; }
    /* the circle */
    const whole = gift ? ramp(t, 0.35, 1.5) : ramp(t, 0.9, B), gone = gift ? ramp(t, 1.95, 2.42) : 0, fade = gift ? 1 - ramp(t, 2.4, 2.46) : 1 - ramp(t, B + 0.3, over - 0.2), g = st.drawn && st.drawn.turn; halo.visible = whole > 0.01 && fade > 0.01;
    h.uK.value.set(whole, (0.75 + 1.1 * gone + (t > B ? 1.4 * Math.exp(-(t - B) * 5) : 0)) * (flat ? 1.9 : 1) * fade * (1.05 - 0.45 * U.uNight.value), 1, 1.9);
    halo.children.forEach((q, i) => {
      q.visible = flat || !i; if (!q.visible) return; const s = size * 1.9 * (1 - 0.93 * gone);
      if (flat) { q.position.set(st.heart[0], st.floor + 0.12 + (0.35 + i * 0.8) * whole * (1 - gone), st.heart[2]); q.quaternion.identity(); q.rotation.x = -PI / 2; q.scale.setScalar(s * (0.9 - i * 0.24)); }
      else { g.getWorldPosition(q.position); g.getWorldQuaternion(q.quaternion); q.scale.setScalar(s); }
    });
    /* the plane is one unit to a side: its own measure is put right by uR, so that the rings stand where the stone's do */
    h.uR.value = 1 / 1.9; h.uSize.value = (flat ? 0.15 : size > 4 ? 0.3 : 0.2) / (size * 1.9);
    /* the stone, and how it is thrown open */
    st.glow = ramp(t, 0.2, B) * (t < B ? 0.34 : 0.34 + 0.8 * Math.exp(-(t - B) * 4)) * (1 - ramp(t, B + 0.3, over)); st.wide = (gift ? ramp(t, 0.4, 1.6) * 0.8 * (1 - ramp(t, 1.9, 2.4)) : 0) + (t > B ? Math.exp(-(t - B) * 2.2) * Math.min(1, (t - B) * 14) * 1.1 : 0); st.spin = (gift ? 1 : 0.55) * ramp(t, 0.3, B) * (1 - ramp(t, B, over)) * 0.5;
    this.air(t, dt, gift, B);
    if (G.post) G.post.flash = t > B ? (gift ? 0.95 : 0.55) * Math.exp(-(t - B) * (gift ? 2.4 : 2.8)) : 0;
  },
  /* the element: drawn in until it arrives, and let go */
  air(t, dt, gift, B) {
    const st = this.st, F = G.fx, K = kinOf(st.magic).light, size = this.size, [hx, hy, hz] = st.heart, y = st.floor, rock = st.magic === 'stone', wind = st.magic !== 'water' && !rock, k = ramp(t, 0.2, 1.2) * (t < B ? 1 : 0), out = t > B ? Math.exp(-(t - B) * 2.6) : 0; U.uPull.value.set(hx, hz, 26, wind ? 1.5 * k - 2.2 * out : 0.35 * k - 0.9 * out); if (!F || !dt) return;
    if (k > 0 && wind) for (let i = Math.round(dt * 260 * k); i-- > 0;) { const a = Math.random() * 6.283, r = 4 + Math.random() * 11, s = r * (1.2 + Math.random() * 0.7), c = Math.cos(a), n = Math.sin(a), h = 0.1 + Math.random() * 2.2; F.glow.emit(hx + c * r, y + h, hz + n * r, -c * s - n * s * 0.75, (hy - y - h) * 0.7 + 0.4, -n * s + c * s * 0.75, 0.75, 0.035 + Math.random() * 0.03, K[0] * 0.8, K[1] * 0.8, K[2] * 0.8, 0.8, 0, 0.3); if (!(i % 4)) F.soft.emit(hx + c * r, y + 0.08, hz + n * r, -c * s * 0.6 - n * s * 0.5, 0.5, -n * s * 0.6 + c * s * 0.5, 0.8, 0.1, 0.62, 0.6, 0.55, 0.35, -0.6, 0.6, 0.5); }
    /* stone: small rock lifts off the ground round it, and light with it, straight up */
    if (k > 0 && rock) { for (let i = Math.round(dt * 26 * k); i-- > 0;) { const a = Math.random() * 6.283, r = 1.2 + Math.random() * 5; Looks.rise(hx + Math.cos(a) * r, y + 0.04, hz + Math.sin(a) * r); } for (let i = Math.round(dt * 150 * k); i-- > 0;) { const a = Math.random() * 6.283, r = 0.8 + Math.random() * 7; F.glow.emit(hx + Math.cos(a) * r, y + 0.04, hz + Math.sin(a) * r, 0, 0.8 + Math.random() * 1.6, 0, 1.1, 0.035 + Math.random() * 0.03, K[0] * 0.8, K[1] * 0.8, K[2] * 0.8, 0.9, 0, 0.4); } if (!this.quakeT || t - this.quakeT > 0.35 || t < this.quakeT) { this.quakeT = t; G.cam?.shake(0.05 + 0.1 * k); } }
    if (k > 0 && !wind && !rock) for (let i = Math.round(dt * 210 * k); i-- > 0;) { const a = Math.random() * 6.283, r = 0.7 + Math.random() ** 0.7 * 9, left = Math.max(0.5, B - t + 0.25); F.glow.emit(hx + Math.cos(a) * r, y + 0.03, hz + Math.sin(a) * r, 0, 0.3 + Math.random() * 1.7, 0, left, 0.03 + Math.random() * 0.045, K[0] * 0.9, K[1] * 0.9, K[2] * 0.9, 1, -0.25, 0.1); }
    /* what runs through you, from the stone to where it is to live */
    if (gift && t > 1.55 && t < B) for (let i = Math.round(dt * 320); i-- > 0;) { const to = LIMB[i % 2], L = 0.28 + Math.random() * 0.16; _v.set(hx + rnd(0.25), hy + rnd(0.25), hz + rnd(0.25)); F.glow.emit(_v.x, _v.y, _v.z, (to.x - _v.x) / L, (to.y - _v.y) / L + L * 1.2, (to.z - _v.z) / L, L, 0.07, K[0] * 1.6, K[1] * 1.6, K[2] * 1.6, 1, 2.4, 0); }
    if (gift && t > B) for (const q of LIMB) if (Math.random() < dt * 40 * (1 - ramp(t, B, 3.7))) F.glow.emit(q.x + rnd(0.1), q.y + rnd(0.1), q.z + rnd(0.1), rnd(0.3), 0.3 + Math.random() * 0.5, rnd(0.3), 0.6, 0.05, K[0] * 1.3, K[1] * 1.3, K[2] * 1.3, 1, -0.3, 1);
  },
  limbs() {
    const p = G.player, b = p.anim && p.anim.b, into = this.st.into; if (!b) return;
    if (into === 'hands') { p.anim.hand(1, LIMB[0]); p.anim.hand(-1, LIMB[1]); } else if (into === 'feet' && b.footL) { LIMB[0].setFromMatrixPosition(b.footL.matrixWorld); LIMB[1].setFromMatrixPosition(b.footR.matrixWorld); } else { LIMB[0].set(p.pos.x, p.pos.y + 1.3, p.pos.z); LIMB[1].copy(LIMB[0]); }
  },
  /* the arrival */
  arrive(gift) {
    const st = this.st, F = G.fx, K = kinOf(st.magic).light, [hx, hy, hz] = st.heart, y = st.floor, rock = st.magic === 'stone', wind = st.magic !== 'water', p = G.player;
    if (rock) { Looks.landed(hx, y, hz, Math.min(4, this.size)); G.cam?.shake(0.45); }
    if (F) {
      const c = gift ? p.pos : _w.set(hx, y, hz), n = 90; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(0.05), s = 7 + Math.random() * 6; F.glow.emit(c.x, c.y + 0.08, c.z, Math.cos(a) * s, 0.2 + Math.random() * 0.6, Math.sin(a) * s, 0.6 + Math.random() * 0.4, 0.04, K[0], K[1], K[2], 1, 0.3, 1.3); if (!(i % 3)) F.soft.emit(c.x + Math.cos(a) * 0.6, c.y + 0.06, c.z + Math.sin(a) * 0.6, Math.cos(a) * s * 0.7, 0.4, Math.sin(a) * s * 0.7, 0.8, 0.07, 0.6, 0.58, 0.54, 0.3, 0, 1.6, 0.5); }
      if (!wind) for (let i = 0; i < 160; i++) { const a = Math.random() * 6.283, r = 0.8 + Math.random() * 8, h = 0.5 + Math.random() * 3; F.soft.emit(hx + Math.cos(a) * r, y + h, hz + Math.sin(a) * r, 0, -0.5, 0, Math.sqrt(h / 4.9) + 0.05, 0.035, 0.7, 0.88, 0.85, 0.85, 9.8, 0); }
      if (gift) for (const q of LIMB) F.burst(q, [K[0] * 1.6, K[1] * 1.6, K[2] * 1.6], 26, 2.6, 0.06);
    }
    this.tell();
  },
  tell() { const f = this.told; this.told = null; if (f) f(); },
  /* over, or cut short: whatever was owed is done, once, and what was changed goes back over a moment (`rest`) */
  cut() {
    if (!this.on) return; if (this.t < LASTS[this.kind]) hushPiece(0.8); const p = G.player, st = this.st; this.on = false; this.st = null; this.last = st; p.rapt = false; if (this.pose && p.pose === this.pose) p.pose = null; this.pose = null; if (this.settle && p.settle === this.settle) p.settle = null; this.settle = null; if (p.rig && p.rig.curl) p.rig.curl.Rx = undefined; if (G.cam) G.cam.closer = 0; st.glow = st.wide = st.spin = 0; halo.visible = false; if (G.post) { G.post.over = null; G.post.flash = 0; } U.uPull.value.w = 0; if (Hush.want) Hush.off(0.5);
    this.tell(); const f = this.then; this.then = null; if (f) f();
  },
  rest(dt) { Hush.update(dt); if (Hush.live) return; this.mine = false; if (G.post) Object.assign(G.post.hush, { tall: 1.9, dim: 0.13, lift: 1.3, flare: 0 }); },
};
