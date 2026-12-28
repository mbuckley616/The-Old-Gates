/* global THREE */
// A body gone to water (Session 3850; water's dodge, game/mixfour.js). Michael, 28 Dec 2026: "Being hit should have your shape distend / explode in a
// splash and reconvene. Also, using this to survive a high fall should have the player's shape turn into a puddle on impact, and then reform."
//   Everything the player is drawn with (the body, near or far, old or new; the hair with it; the cloak; what is in the hand, on the hip and on the
// back) is drawn a second time in water and is itself kept from being drawn. Each of those second meshes is on the same bones and the same corners, so
// it is the player's own shape and moves as they do, and one shader does the rest in the world's own metres:
//   a blow      the trunk gives way from it (`uB`), and then the shape comes apart: each corner belongs to a drop of its own size (a cell of a lattice about
//               the body), the drop is rounded, thrown the way the blow went, and brought home again. Between two drops the skin is drawn out and tears.
//   a fall      the shape goes down into the ground from the feet up (`uF`), wide and flat, into a puddle laid on the ground's own lie, and is drawn up out of it.
// Every bit of it is worked out from how long ago it began, and nothing is added up: at the end every corner is where it was, whatever was missed.
//   What is kept from being drawn is so by its layers, and never by `visible`: the new bodies are taken off one who is not shown (actors/people.js), and the
// bones hang under the old one. `release` gives all of it back, and `drawWater` calls it for anything that ends the form: a death, another body, another
// country, a power put down. Nothing here decides anything.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { gloomAt } from '../render/gloom.js';
import { TIME, NOISE, Pool, quads } from './schoolbits.js';
import { Zones } from '../world/collide.js';
import { clamp, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, rnd = (a = 1) => (Math.random() * 2 - 1) * a, _a = new V3(), _b = new V3();
/* seconds: of a blow's whole coming apart and closing, of its swelling before it bursts, of the way out and when the way home begins; of a fall's; of the change to
   water and back; `quick` is the most that may be left of a burst once the move itself is over */
export const FORM = { hit: 0.74, swell: 0.1, out: 0.3, home: 0.36, fall: 1.05, down: 0.13, lie: 0.42, turn: 0.1, back: 0.16, quick: 0.3, wide: 1.1 };

const u = { uT: TIME, uAt: { value: new V3() }, uLit: { value: new THREE.Color(1, 1, 1) }, uSunK: { value: 1 }, uYou: U.uYou, uSunDir: U.uSunDir, uA: { value: 0 }, uIn: { value: 0 }, uDir: { value: new V3(0, 0, 1) }, uH: { value: 1.15 }, uB: { value: 0 }, uO: { value: 0 }, uR: { value: 0 }, uF: { value: 0 }, uUp: { value: 0 }, uLean: { value: new THREE.Vector2() }, uGlint: { value: -1 } };
const CELL = 0.19;
const CELLS = `
vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/* the drop a place on the body belongs to: its middle, and how much nearer that is than the next one's */
vec4 dropOf(vec3 q){ vec3 g = floor(q / ${CELL}), best = vec3(0.0); float d1 = 9.0, d2 = 9.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec3 c = g + vec3(float(i), float(j), float(k)); vec3 s = (c + 0.15 + 0.7 * h33(c + 91.0)) * ${CELL}; float d = distance(q, s); if (d < d1) { d2 = d1; d1 = d; best = s; } else if (d < d2) d2 = d; } return vec4(best, d2 - d1); }`;
const VERT = `
#include <common>
#include <skinning_pars_vertex>
uniform float uT, uIn, uB, uO, uR, uF, uUp, uH; uniform vec3 uAt, uDir; uniform vec2 uLean; uniform float uSolid; uniform vec3 uMid;
varying vec3 vQ, vW, vN; varying vec3 vC; varying float vOpen, vEye;
${CELLS}
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec3 n = normalize(mat3(modelMatrix) * objectNormal), w = (modelMatrix * vec4(transformed, 1.0)).xyz, q = w - uAt; vQ = q; vOpen = 0.0; vC = vec3(0.0);
  /* water that keeps a shape: it is never still */
  q += n * 0.012 * uIn; q.x += sin(uT * 13.0 + vQ.y * 7.0) * 0.032 * uIn; q.z += cos(uT * 11.0 + vQ.y * 6.0) * 0.032 * uIn;
  /* struck: the trunk goes from the blow, thin where it was hit and full behind */
  if (uB > 0.0) { float g = exp(-(vQ.y - uH) * (vQ.y - uH) / 0.16), side = dot(vQ, uDir); vec3 across = vec3(-uDir.z, 0.0, uDir.x); q += (uDir * (0.42 + 0.5 * smoothstep(-0.2, 0.25, side)) + across * dot(vQ, across) * 0.55) * uB * g; }
  /* and comes apart */
  if (uO > 0.0) {
    vec4 d = uSolid > 0.5 ? vec4(uMid - uAt, 1.0) : dropOf(vQ); vec3 h = h33(floor(d.xyz * 37.0) + 5.0), h2 = h33(floor(d.zxy * 41.0) + 17.0);
    float near = exp(-(d.y - uH) * (d.y - uH) / 0.34), late = abs(d.y - uH) * 0.16, out_ = clamp((uO - late) / (1.0 - late), 0.0, 1.0), home = smoothstep(h.x * 0.34, h.x * 0.34 + 0.66, uR);
    float o = (1.0 - (1.0 - out_) * (1.0 - out_)) * (1.0 - home);
    vec3 v = uDir * (0.2 + (0.42 + 0.95 * h.y) * near) + normalize(vec3(d.x, 0.0, d.z) + vec3(h2.x - 0.5, 0.0, h2.y - 0.5) * 0.7) * (0.12 + 0.36 * h.z) * (0.35 + near) + vec3(0.0, (h2.z * 0.62 - 0.1) * (0.3 + near), 0.0);
    vec3 c = d.xyz + v * o; c.y -= 0.42 * o * o * (1.0 - near * 0.5); c.y = max(c.y, 0.05 + 0.05 * h.x + dot(uLean, c.xz)); vec3 swirl = vec3(-uDir.z, 0.0, uDir.x) * sin(home * 3.1416) * (h2.x - 0.5) * 0.5 * (1.0 - home); c += swirl;
    vec3 r = q - d.xyz; float s = smoothstep(0.03, 0.34, o), rad = 0.045 + 0.06 * h2.y * h2.y + 0.03 * near; vec3 b = normalize(r + 1e-5) * rad, way = normalize(v + vec3(0.0, -0.8 * o, 0.0)); b += way * dot(b, way) * (0.9 + 1.4 * h2.z) * (1.0 - smoothstep(0.0, 0.9, uR));
    if (uSolid > 0.5) b = r * (1.0 - 0.25 * s);
    q = c + mix(r, b, s); n = normalize(mix(n, normalize(b + 1e-5), s)); vOpen = s; vC = d.xyz;
  }
  /* come down from high up: into the ground from the feet up, the lowest of it going widest; and up out of it again as one column, that fills */
  if (uF > 0.0) {
    float f = uUp > 0.0 ? smoothstep(0.0, 1.0, uF) : uF, a = atan(vQ.z, vQ.x), lob = 1.0 + 0.24 * sin(a * 3.0 + 1.0) + 0.15 * sin(a * 5.0 + 4.0), y = q.y - f * 2.15, deep = max(-y, 0.0), over = max(y, 0.0);
    /* what stands over the puddle is a column, thick at its foot and never still; what is under is in it, spread by how far down it is */
    float slim = 1.0 - 0.34 * smoothstep(0.0, 0.3, f) * uUp, foot = exp(-over * 6.0) * smoothstep(0.0, 0.25, f); vec2 out2 = normalize(q.xz + 1e-4); q.xz = q.xz * (slim * (1.0 + 0.2 * sin(q.y * 8.0 - uT * 17.0) * f) + foot * 0.5) + out2 * (foot * 0.13 + min(deep, 1.6) * 0.55 * lob);
    q.y = over + 0.05 * exp(-deep * 2.0) * step(0.001, deep); q.y += dot(uLean, q.xz) * smoothstep(0.0, 0.25, f) * exp(-over * 1.5); n = normalize(mix(n, vec3(-uLean.x, 1.0, -uLean.y), smoothstep(0.0, 0.15, deep)));
  }
  vN = n; vW = uAt + q; vec4 mv = viewMatrix * vec4(vW, 1.0); vEye = length(mv.xyz); gl_Position = projectionMatrix * mv;
}`;
/* water as it is lit wherever this is drawn: the sky in what looks up and in every edge, the sun in what faces it, and dark where one looks into it */
const LOOK = `
vec4 wet(vec3 n, vec3 V, float foam, float thin){
  float f = pow(max(1.0 - abs(dot(n, V)), 0.0), 2.4), up = n.y * 0.5 + 0.5; vec3 hv = normalize(uSunDir + V); float sp = pow(max(dot(n, hv), 0.0), 70.0);
  vec3 c = mix(vec3(0.010, 0.055, 0.080), vec3(0.055, 0.17, 0.22), up); c = mix(c, vec3(0.5, 0.68, 0.78), clamp(f * 0.8 + foam * 0.62, 0.0, 1.0)); c = c * uLit + vec3(1.0, 0.96, 0.88) * sp * 1.7 * uSunK;
  return vec4(c, clamp(mix(0.6, 0.42, thin) + 0.45 * f + 0.42 * foam + sp, 0.0, 0.96)); }`;
const FRAG = `
#include <common>
uniform float uT, uA, uO, uGlint, uSunK, uB, uF, uSolid; uniform vec2 uYou; uniform vec3 uLit, uSunDir; varying vec3 vQ, vW, vN; varying vec3 vC; varying float vOpen, vEye;
${CELLS}
${NOISE}${LOOK}
void main(){
  if (uYou.x > 0.0 && vEye < uYou.x && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > 1.0 - 0.7 * uYou.y * (1.0 - smoothstep(uYou.x * 0.8, uYou.x, vEye))) discard;
  float torn = 0.0;
  if (vOpen > 0.02) {
    if (uSolid > 0.5) { float k = vn(vQ.xy * 26.0 + vQ.z * 19.0); if (k < vOpen * 0.42) discard; }
    else { vec4 d = dropOf(vQ); if (d.w < 0.07 * smoothstep(0.12, 0.75, vOpen)) discard; if (distance(d.xyz, vC) > mix(0.3, 0.006, smoothstep(0.1, 0.7, vOpen))) discard; torn = vOpen * (1.0 - smoothstep(0.0, 0.05, d.w)); }
  }
  #ifdef FIRST
    gl_FragColor = vec4(0.0); 
  #else
  float n0 = fb(vec2((vQ.x + vQ.z) * 5.0, vQ.y * 1.6 + uT * 2.6)), n1 = fb(vec2((vQ.x - vQ.z) * 6.0 + 9.0, vQ.y * 2.2 + uT * 2.1)); vec3 V = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, V) < 0.0) n = -n;
  n = normalize(n + vec3(n0 - 0.5, (n1 - n0) * 0.6, n1 - 0.5) * 0.9 * (1.0 - 0.6 * vOpen)); float foam = smoothstep(0.55, 0.8, n0) * 0.32 + torn * 0.7 + uB * 0.12;
  /* what the blow gave back, run up the body as it closes */
  float g = uGlint >= 0.0 ? exp(-pow((vQ.y - uGlint * 2.3) * 5.0, 2.0)) : 0.0;
  vec4 c = wet(n, V, foam, 0.0); c.rgb += vec3(0.25, 0.75, 1.15) * g * 0.9; gl_FragColor = vec4(c.rgb, min(1.0, c.a + g * 0.3) * uA);
  #endif
}`;

/* ---- the second meshes: one pair for each thing drawn, a first that is only depth, so that no part of the water is seen through another */
const mats = {};
const mat = (first) => mats[first] || (mats[first] = [0, 1].map((solid) => new THREE.ShaderMaterial({ uniforms: { ...u, uSolid: { value: solid }, uMid: { value: new V3() } }, defines: first ? { FIRST: 1 } : {}, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, colorWrite: !first, depthWrite: true })));
const F = { p: null, rig: null, zone: null, on: false, k: 0, put: new Map(), hit: null, pud: null, glint: -1, met: 0 };
export const Form = F;
const bare = (o) => { for (let n = o; n; n = n.parent) { if (!n.visible) return false; if (n.isScene) return true; } return false; };
function pair(src) {
  const solid = src.isSkinnedMesh || src === (F.p.cape && F.p.cape.mesh) ? 0 : 1, r = { src, solid, mask: src.layers.mask, off: false, m: [] };
  for (const first of [1, 0]) {
    const M = mat(first)[solid], m = src.isSkinnedMesh ? new THREE.SkinnedMesh(src.geometry, M) : new THREE.Mesh(src.geometry, M); if (src.isSkinnedMesh) m.bind(src.skeleton, src.bindMatrix);
    m.frustumCulled = false; m.renderOrder = first ? 4 : 4.1; m.matrixAutoUpdate = false; m.name = 'water';
    /* where the thing itself is, at the moment it is drawn */
    m.onBeforeRender = () => { m.matrixWorld.copy(src.matrixWorld); if (m.isSkinnedMesh) m.bindMatrixInverse.copy(src.bindMatrixInverse); if (solid) { M.uniforms.uMid.value.setFromMatrixPosition(src.matrixWorld); M.uniformsNeedUpdate = true; } };
    G.scene.add(m); r.m.push(m);
  }
  F.put.set(src, r); return r;
}
/* what is drawn of the player now: found again each frame, for a hand takes a weapon out and a body changes with how far off it is seen */
function gather(p, hide) {
  const seen = new Set(), look = (o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !bare(o)) return; let r = F.put.get(o); if (!(r && r.off) && !(o.layers.mask & 1)) return; if (!r) r = pair(o); seen.add(o); if (r.src.geometry !== r.m[0].geometry) for (const m of r.m) m.geometry = o.geometry; };
  p.rig.root.traverse(look); if (p.cape) look(p.cape.mesh);
  for (const [o, r] of F.put) { const s = seen.has(o); for (const m of r.m) m.visible = s && !p.hidden; if (s && hide && !r.off) { r.off = true; r.mask = o.layers.mask; o.layers.mask = 0; } else if (r.off && !hide) back(o, r); if (!s && !o.parent) { back(o, r); for (const m of r.m) m.removeFromParent(); F.put.delete(o); } }
}
function back(o, r) { if (r.off) { r.off = false; if (o.layers.mask === 0) o.layers.mask = r.mask; } }
/* all of it let go, at once: what was kept from being drawn is drawn, and the water is gone */
export function release() { lay(null, 0); for (const [o, r] of F.put) { back(o, r); for (const m of r.m) m.removeFromParent(); } F.put.clear(); F.on = false; F.k = 0; F.hit = F.pud = null; F.glint = -1; F.p = F.rig = null; u.uB.value = u.uO.value = u.uR.value = u.uF.value = u.uUp.value = u.uA.value = 0; if (disc) disc.visible = false; for (const s of sheets) s.m.visible = false; if (drops) drops.clear(); }

/* ---- a blow gone through: it goes from `from`, a place, `y` over the feet. One that comes while the last is still open turns it and holds it open longer */
export function struck(p, from, y = 1.15, gave = false) {
  if (!F.on) return; const d = u.uDir.value; _a.set(p.pos.x - from.x, 0, p.pos.z - from.z); if (_a.lengthSq() < 1e-4) _a.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)).negate(); _a.normalize(); if (F.pud) return;
  if (F.hit && F.hit.t < FORM.hit * 0.8) { d.lerp(_a, 0.5); if (d.lengthSq() < 0.05) d.copy(_a); d.normalize(); if (F.hit.t > FORM.home) F.hit.t = Math.min(F.hit.t, lerp(FORM.home, FORM.swell, openness(F.hit.t))); else F.hit.t = Math.min(F.hit.t, FORM.out); F.hit.burst = F.hit.t > FORM.swell; }
  else { d.copy(_a); F.hit = { t: 0, burst: false }; } u.uH.value = clamp(y, 0.5, 1.5); if (gave) F.glint = 0;
}
const openness = (t) => (t < FORM.swell ? 0 : t < FORM.home ? smooth(0, 1, (t - FORM.swell) / (FORM.out - FORM.swell)) : 1 - smooth(FORM.home, FORM.hit, t));
/* ---- come down from high up, as water */
export function fallen(p, sp) {
  if (!F.on) return; F.hit = null; const z = Zones[p.zone], x = p.pos.x, y = p.pos.y, zz = p.pos.z, g = (a, b) => { const h = z.groundAt(x + a, zz + b, y + 0.5) - y; return Math.abs(h) < 0.9 ? h : null; };
  const e = g(0.6, 0), w = g(-0.6, 0), s = g(0, 0.6), n = g(0, -0.6), lean = (a, b) => (a === null || b === null || Math.abs(a - b) > 1.3 ? 0 : clamp((a - b) / 1.2, -1.1, 1.1)); u.uLean.value.set(lean(e, w), lean(s, n));
  F.pud = { t: 0, k: clamp(0.75 + (sp - 17) / 40, 0.75, 1.25) }; layDisc(p); const R = FORM.wide * F.pud.k;
  sheet(x, y, zz, 0, Math.PI, 0.35, R * 1.5, 0.55 + 0.35 * F.pud.k, 0.5, 0); const L = u.uLean.value;
  for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, c = Math.cos(a), q = Math.sin(a), v = 1.5 + Math.random() * 3.6 * F.pud.k; drop(x + c * 0.4, y + 0.08 + (L.x * c + L.y * q) * 0.4, zz + q * 0.4, c * v, 1.2 + Math.random() * 3.6, q * v, 0.35 + Math.random() * 0.45, 0.014 + Math.random() * 0.03, y - 0.5); }
  G.sound?.play('step_water', { vol: 1.7, pitch: 0.55, at: p.pos }); G.sound?.play('step_water', { vol: 1, pitch: 1.1, at: p.pos }); G.cam?.shake(0.3);
}

/* the grass is beaten down under it and stands again after (`uPull`, render/shared.js), unless a stone's own moment has hold of that (fx/awaken.js) */
let laid = false;
function lay(p, k) { const q = U.uPull.value; if (k && q.w && !laid) return; if (k) { q.set(p.pos.x, p.pos.z, FORM.wide * 2, k); laid = true; } else if (laid) { q.w = 0; laid = false; } }

/* ---- the puddle: a sheet laid on the ground's own lie, ragged at its edge */
const RINGS = 7, ROUND = 28; let disc = null;
const DISC = { ...u, uW: { value: 0 }, uD: { value: 0 } };
function makeDisc() {
  const P = new Float32Array(((RINGS + 1) * (ROUND + 1)) * 3), Q = new Float32Array(((RINGS + 1) * (ROUND + 1)) * 2), I = [], g = new THREE.BufferGeometry();
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= ROUND; i++) { const k = j * (ROUND + 1) + i, a = i / ROUND * TAU; Q[k * 2] = Math.cos(a) * j / RINGS; Q[k * 2 + 1] = Math.sin(a) * j / RINGS; if (j < RINGS && i < ROUND) I.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aQ', new THREE.BufferAttribute(Q, 2)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(P.length / 3), 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
  disc = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: DISC, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec2 aQ; attribute float aM; uniform vec3 uAt; varying vec2 vQ; varying vec3 vW; varying float vM; void main(){ vQ = aQ; vM = aM; vW = uAt + position; vec4 mv = viewMatrix * vec4(vW, 1.0); mv.xyz *= 1.0 - 0.012; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT, uW, uD, uSunK; uniform vec3 uLit, uSunDir; uniform vec2 uLean; varying vec2 vQ; varying vec3 vW; varying float vM; ${NOISE}${LOOK}
void main(){ float r = length(vQ); vec2 dr = vQ / max(r, 1e-4); float edge = uW * (0.8 + 0.42 * (fb(dr * 1.7 + 4.0) - 0.5) + 0.35 * (fb(dr * 4.5 + 11.0) - 0.5)); float d = edge - r; if (d < 0.0 || vM < 0.05) discard;
  float ring = sin(r * 34.0 - uT * 15.0) * exp(-r * 1.8) * uD; vec2 q = vQ * 5.0; float n0 = fb(q + uT * 0.7), n1 = fb(q.yx * 1.2 - uT * 0.6 + 5.0); float lip = 1.0 - smoothstep(0.0, 0.09, d); vec3 n = normalize(vec3(-uLean.x + (n0 - 0.5) * 0.35 + dr.x * (lip * 0.9 + ring * 0.4), 1.0, -uLean.y + (n1 - 0.5) * 0.35 + dr.y * (lip * 0.9 + ring * 0.4)));
  float foam = lip * 0.22 + smoothstep(0.62, 0.85, n0) * 0.3 * uD; vec4 c = wet(n, normalize(cameraPosition - vW), foam, 0.3); gl_FragColor = vec4(c.rgb, c.a * smoothstep(0.0, 0.03, d) * smoothstep(0.05, 0.5, vM)); }` }));
  disc.frustumCulled = false; disc.renderOrder = 3.9; disc.visible = false;
}
function layDisc(p) {
  if (!disc) makeDisc(); const g = disc.geometry, P = g.attributes.position, Q = g.attributes.aQ.array, M = g.attributes.aM, z = Zones[p.zone], R = FORM.wide * 1.25 * F.pud.k; let was = 0;
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= ROUND; i++) {
    const k = j * (ROUND + 1) + i; if (i === ROUND) { const o = k - ROUND; P.setXYZ(k, P.getX(o), P.getY(o), P.getZ(o)); M.setX(k, M.getX(o)); continue; }
    const x = Q[k * 2] * R, zz = Q[k * 2 + 1] * R; was = j ? P.getY(k - ROUND - 1) : 0; const top = j && M.getX(k - ROUND - 1) < 0.5 ? null : z.groundAt(p.pos.x + x, p.pos.z + zz, p.pos.y + was + 0.45) - p.pos.y, ok = top !== null && Math.abs(top - was) < 0.32;   /* a wall, or an edge: it stops there */
    P.setXYZ(k, x, (ok ? top : was) + 0.025, zz); M.setX(k, ok ? 1 : 0);
  }
  P.needsUpdate = M.needsUpdate = true; if (disc.parent !== G.scene) G.scene.add(disc); disc.visible = true; DISC.uW.value = 0;
}

/* ---- sheets of it thrown: a wall of water that goes out, stands, is torn into fingers and falls. All the way round for a fall; a fan the way a blow went */
const sheets = []; let si = 0, sg = null;
function sheet(x, y, z, yaw, arc, r0, out, high, life, lift, roll = 0) {
  if (!sg) { const nu = 72, nv = 9, P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(i / nu * 2 - 1, j / nv, 0); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setIndex(I); }
  let s = sheets[si]; if (!s) { const un = { uT: TIME, uLit: u.uLit, uSunK: u.uSunK, uSunDir: U.uSunDir, uO: { value: new V3() }, uS: { value: new THREE.Vector4() }, uG: { value: new THREE.Vector4() }, uE: { value: 0 }, uX: { value: 0 }, uLean: { value: new THREE.Vector2() } };
    const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      /* uS: which way, half its arc, how far out it begins and how far it goes; uG: how high, how far up its foot is, where it is cut from */
      vertexShader: `uniform vec3 uO; uniform vec4 uS, uG; uniform float uE; uniform vec2 uLean; varying vec2 vQ; varying vec3 vW, vN; ${NOISE}
vec3 at(float a, float v){ float yw = uS.x + a * uS.y, e = 1.0 - (1.0 - uE) * (1.0 - uE), lob = 0.75 + 0.5 * vn(vec2(a * uS.y * 2.6 + uG.z, 3.0)), side = uS.y > 3.0 ? 1.0 : 1.0 - 0.55 * a * a; if (uG.y > 0.0) { /* a tongue of it, that leaves the body and lies along the way it is thrown */
  float fing = 0.55 + 0.9 * fb(vec2(a * uS.y * 3.1 + uG.z, 1.0)), rr = uS.z + uS.w * e * v * fing * (1.0 - 0.45 * a * a); vec2 dd = vec2(-sin(yw), -cos(yw)); float t = uE, yy = uG.y + uG.x * v * (1.6 * t - 2.1 * t * t) * fing + uG.w * a * v * (0.35 + 0.65 * e) + 0.09 * sin(v * 7.0 + a * 5.0 + uG.z - uE * 5.0) * v; return uO + vec3(dd.x * rr, max(yy, 0.03), dd.y * rr); }
  float r = uS.z + uS.w * e * side * (0.55 + 0.45 * v) * lob; vec2 d = vec2(-sin(yw), -cos(yw)); float up = uG.x * v * sin(min(uE * 1.25, 1.0) * 3.1416) * lob * side; return uO + vec3(d.x * r, up + dot(uLean, d * r), d.y * r); }
void main(){ float a = position.x, v = position.y; vec3 p = at(a, v), pa = at(a + 0.02, v) - p, pv = at(a, v + 0.03) - p; vN = normalize(cross(pa, pv) + vec3(1e-5)); vQ = vec2(a * uS.y, v); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uT, uE, uX, uSunK; uniform vec4 uS, uG; uniform vec3 uLit, uSunDir; varying vec2 vQ; varying vec3 vW, vN; ${NOISE}${LOOK}
void main(){ float n = fb(vec2(vQ.x * 4.2 + uG.z, vQ.y * 1.5 - uE * 1.4)), m = vn(vec2(vQ.x * 13.0 + uG.z * 3.0, vQ.y * 5.0 - uE * 4.0)); float tip = vQ.y, end = uS.y > 3.0 ? 0.0 : smoothstep(0.35, 1.0, abs(vQ.x) / uS.y) + 1.3 * (1.0 - smoothstep(0.0, 0.7, vQ.y + 1.0 - uE * 1.6));
  float d = 1.02 - tip * (0.35 + 0.6 * n) - end * 0.5 - uE * 0.95 + (n - 0.5) * 0.75 + (m - 0.5) * 0.4 * uE; if (d < 0.18) discard; float lip = 1.0 - smoothstep(0.18, 0.3, d); vec3 V = normalize(cameraPosition - vW), nn = normalize(vN + vec3(n - 0.5, m - 0.5, n - m) * 0.9); if (dot(nn, V) < 0.0) nn = -nn;
  vec4 c = wet(nn, V, lip * 0.55 + smoothstep(0.55, 0.8, n) * 0.25, 1.0); gl_FragColor = vec4(c.rgb, c.a * 0.9 * (1.0 - smoothstep(0.75, 1.0, uE))); }` })); m.frustumCulled = false; m.renderOrder = 4.2; s = sheets[si] = { m, un }; }
  si = (si + 1) % 5; if (s.m.parent !== G.scene) G.scene.add(s.m); s.un.uO.value.set(x, y, z); s.un.uS.value.set(yaw, arc, r0, out); s.un.uG.value.set(high, lift, Math.random() * 40, roll); s.un.uLean.value.copy(lift ? s.un.uLean.value.set(0, 0) : u.uLean.value); s.t = 0; s.life = life; s.m.visible = true; s.un.uE.value = 0;
}

/* ---- and drops: round, lit like the rest, drawn out by how fast they go */
class Drops extends Pool {
  constructor(put) {
    super(put, quads(1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: TIME, uLit: u.uLit, uSunK: u.uSunK },
      vertexShader: `attribute vec4 aO, aD, aS; uniform float uT; varying vec2 vQ; varying float vK;
void main(){ float t = uT - aO.w, k = t / aD.w; vQ = position.xy; vK = k; vec3 p = aO.xyz + aD.xyz * t; p.y -= 5.6 * t * t; if (t < 0.0 || k >= 1.0 || p.y < aS.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 mv = viewMatrix * vec4(p, 1.0); vec2 sv = (viewMatrix * vec4(aD.x, aD.y - 11.2 * t, aD.z, 0.0)).xy; float sp = length(sv); vec2 ax = sp > 0.01 ? sv / sp : vec2(0.0, 1.0); mv.xy += (ax * position.y * (1.0 + min(sp * 0.22, 1.6)) + vec2(ax.y, -ax.x) * position.x) * aS.x * (1.0 - 0.5 * k); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uLit; uniform float uSunK; varying vec2 vQ; varying float vK; void main(){ float r = dot(vQ, vQ); if (r > 1.0) discard; float e = smoothstep(0.35, 1.0, r), s = exp(-dot(vQ - vec2(-0.3, 0.35), vQ - vec2(-0.3, 0.35)) * 14.0); vec3 c = mix(vec3(0.10, 0.25, 0.31), vec3(0.62, 0.78, 0.86), e * 0.8) * uLit + s * (0.35 * uLit + 0.7 * uSunK); gl_FragColor = vec4(c, clamp(0.5 + 0.4 * e + s, 0.0, 0.95) * smoothstep(1.0, 0.8, r) * (1.0 - smoothstep(0.7, 1.0, vK))); }` }), 420, ['aO', 'aD', 'aS'], 4.3);
  }
  add(x, y, z, dx, dy, dz, life, r, floor) { const i = this.next(life); this.set('aO', i, x, y, z, TIME.value); this.set('aD', i, dx, dy, dz, life); this.set('aS', i, r, floor, 0, 0); }
}
let drops = null;
function drop(...a) { if (!drops) drops = new Drops((m, order) => { m.frustumCulled = false; m.renderOrder = order; m.visible = false; G.scene.add(m); return m; }); if (drops.m.parent !== G.scene) G.scene.add(drops.m); drops.add(...a); }
/* what is shaken off as the shape changes, one way or the other */
function shed(p, n, v0 = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (0.5 + Math.random() * 1.6) * v0, c = Math.cos(a), s = Math.sin(a); drop(p.pos.x + c * 0.22, p.pos.y + 0.2 + Math.random() * 1.4, p.pos.z + s * 0.22, c * v, 0.6 + Math.random() * 1.6, s * v, 0.35 + Math.random() * 0.3, 0.012 + Math.random() * 0.018, p.pos.y); } }
function burst(p) {
  const d = u.uDir.value, h = u.uH.value, yaw = Math.atan2(-d.x, -d.z), x = p.pos.x, y = p.pos.y, z = p.pos.z;
  sheet(x, y, z, yaw + 0.12, 0.55, 0.05, 2.1, 1.1, 0.44, h, 0.5); sheet(x, y, z, yaw - 0.2, 0.75, 0.05, 1.6, 1.9, 0.4, h + 0.15, -0.55); sheet(x, y, z, yaw + rnd(0.3), 1.0, 0.05, 1.35, 0.3, 0.38, h * 0.7, rnd(0.3));
  for (let i = 0; i < 95; i++) { const a = rnd(0.95) * Math.random(), c = Math.cos(a), s = Math.sin(a), wx = d.x * c - d.z * s, wz = d.z * c + d.x * s, v = 1.4 + Math.random() * 4.6; drop(x + wx * 0.2 + rnd(0.18), y + h + rnd(0.4), z + wz * 0.2 + rnd(0.18), wx * v, rnd(1) + 1.5 + Math.random() * 1.8, wz * v, 0.35 + Math.random() * 0.4, 0.012 + Math.random() * Math.random() * 0.045, y - 0.6); }
  G.sound?.play('step_water', { vol: 1.5, pitch: 0.7, at: p.pos }); G.sound?.play('step_water', { vol: 0.9, pitch: 1.25, at: p.pos });
}

/* its shaders, made ready as soon as the move is had: else the first press of it, in a fight, would wait for them */
let warmed = false;
export function warm(p) {
  if (warmed || G.noDraw || !G.post || !G.cam || !p.rig || !p.rig.mesh.skeleton) return; warmed = true;
  const list = [], src = p.rig.mesh, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  for (const first of [0, 1]) { const m = new THREE.SkinnedMesh(src.geometry, mat(first)[0]); m.bind(src.skeleton, src.bindMatrix); list.push(m, new THREE.Mesh(g, mat(first)[0]), new THREE.Mesh(g, mat(first)[1])); }
  if (!disc) makeDisc(); sheet(0, 0, 0, 0, 1, 1, 1, 1, 0.01, 0); for (const s of sheets) s.m.visible = false; if (!drops) drop(0, -999, 0, 0, 0, 0, 0.01, 0.01, 0); drops.m.visible = false; list.push(disc, sheets[0].m, drops.m);
  const at = G.renderer.getRenderTarget(); G.renderer.setRenderTarget(G.post.rt); G.renderer.compile({ traverse: (fn) => list.forEach(fn), traverseVisible() {} }, G.cam.c, G.scene); G.renderer.setRenderTarget(at);
}

/* ---- every frame. `w` is the move while it holds, or nothing */
export function drawWater(p, w, dt) {
  const s0 = U.uSunColor.value, sk = U.uSkyColor.value;
  if (F.on && (F.p !== p || F.rig !== p.rig || F.zone !== p.zone || p.dead || p.dying || p.down)) { const q = F.p === p && F.zone === p.zone; release(); if (q) shed(p, 26, 1.6); }
  if (!F.on && w && !p.dead) { F.on = true; F.p = p; F.rig = p.rig; F.zone = p.zone; F.k = 0; shed(p, 26); }
  if (F.on) {
    const dark = 1 - 0.75 * gloomAt(p.zone, p.pos.x, p.pos.y + 1, p.pos.z); u.uLit.value.setRGB(0.27 * s0.r + sk.r * 0.95 + 0.04, 0.27 * s0.g + sk.g * 0.95 + 0.04, 0.27 * s0.b + sk.b * 0.95 + 0.04).multiplyScalar(dark); u.uSunK.value = Math.min(1.2, (s0.r + s0.g + s0.b) / 3) * (1 - gloomAt(p.zone, p.pos.x, p.pos.y + 1, p.pos.z));
    u.uAt.value.copy(p.pos); let busy = false;
    if (F.hit) {
      const h = F.hit; h.t += dt * (w ? 1 : Math.max(1, (FORM.hit - h.t) / Math.max(0.02, h.left === undefined ? (h.left = FORM.quick) : h.left))); if (h.left !== undefined) h.left -= dt; if (!h.burst && h.t >= FORM.swell * 0.7) { h.burst = true; burst(p); }
      if (h.t >= FORM.hit) { F.hit = null; u.uB.value = u.uO.value = u.uR.value = 0; shed(p, 8, 0.5); } else { busy = true; const t = h.t; u.uB.value = smooth(0, FORM.swell, t) * (1 - smooth(FORM.swell, FORM.home, t)); u.uO.value = clamp((t - FORM.swell * 0.7) / (FORM.out - FORM.swell * 0.7), 0, 1); u.uR.value = clamp((t - FORM.home) / (FORM.hit - FORM.home), 0, 1); }
    }
    if (F.pud) {
      const q = F.pud; q.t += dt; if (q.t >= FORM.fall) { F.pud = null; u.uF.value = u.uUp.value = 0; if (disc) disc.visible = false; lay(p, 0); shed(p, 14, 0.7); } else { busy = true; const t = q.t, up = clamp((t - FORM.lie) / (FORM.fall - FORM.lie), 0, 1); u.uUp.value = up > 0 ? 1 : 0; u.uF.value = up > 0 ? 1 - up : Math.max(0.001, 1 - (1 - Math.min(1, t / FORM.down)) ** 2); DISC.uW.value = Math.min(1, 0.25 + 0.75 * (1 - (1 - Math.min(1, t / 0.28)) ** 3)) * (1 - 0.97 * smooth(0.05, 1, up)) * 0.8; DISC.uD.value = 1 - 0.7 * smooth(0.1, 0.6, t); lay(p, -2.6 * Math.min(1, t / 0.06) * (1 - smooth(FORM.lie + 0.15, FORM.fall, t))); }
    }
    if (F.glint >= 0) { const at = F.hit ? Math.max(0, (F.hit.t - 0.42) / 0.34) : F.glint + dt / 0.34; F.glint = at; if (at > 1.15) F.glint = -1; } u.uGlint.value = F.glint;
    const want = w || busy; F.k = clamp(F.k + dt / (want ? FORM.turn : -FORM.back), 0, 1); u.uA.value = smooth(0, 1, F.k); u.uIn.value = F.k;
    if (!want && F.k <= 0) { release0(); } else gather(p, !!want && (F.k > 0.55 || !!F.hit || !!F.pud));
    if (dt > 0 && w && !F.pud && Math.random() < dt * 34) drop(p.pos.x + rnd(0.25), p.pos.y + 0.3 + Math.random() * 1.2, p.pos.z + rnd(0.25), rnd(0.3), 0, rnd(0.3), 0.5, 0.012 + Math.random() * 0.012, p.pos.y);
  }
  for (const s of sheets) if (s.m.visible) { s.t += dt; if (s.t >= s.life) s.m.visible = false; s.un.uE.value = Math.min(1, s.t / s.life); }
  if (drops) drops.tick();
}
/* the form over, of itself: what was thrown is left to fall */
function release0() { const d = drops; drops = null; const vis = sheets.map((s) => s.m.visible); release(); drops = d; sheets.forEach((s, i) => { s.m.visible = vis[i]; }); }
