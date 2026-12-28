/* global THREE */
// A great gate's keeper comes apart into what it was made of (Session 3968; Michael, 28 Dec 2026, of the Sky Leviathan: "When killed, it should
// disintegrate like the Faolchu wolf (all major Gate bosses probably should)"). The Faolchú goes as fire, in its own way (faolchu-body.js); this is the
// same end for any other body, in the element of its own gate. ONE CALL, once its body is made and before it has been drawn:
//
//   comesApart(f, { school, along, wait, secs, ... })
//     school   'wind', 'water', 'coal': what it goes into, and the light on the line it goes along (`INTO`)
//     along    the way the line runs over the body, in the body's own shape as it was cut (rest metres): [0, 0, -1] is from its tail to its head
//     world    `along` is a way in the world instead: for a body whose shape is not cut lying as it stands
//     wait     seconds from its death till it begins, or a function that says when (true: now), asked each frame with the seconds so far
//     secs     how long it takes
//     size     how big what comes off it is: 1 for a body of a few metres
//     roots    what is drawn of it (its rig's root, if not said)
//     over     called at the end of it, once
//     holds    seconds from its death till what it dropped is thrown out, or a function that says, asked as it dies
//     stays    its own code has it gone when it is done, and not this one
//
//
// What it does: a ragged line of light runs over the body, and what the line has passed is gone, leaf by leaf; what comes off is carried away as signs of the
// gate's writing, rags and dust (fx/blown.js). Then the body is nowhere (`f.gone`). What it dropped waits till then (`f.holds`), and is thrown out of the last of it.
// `coming(id)` says that one is still going: the story waits for it (game/sealgates.js). Its rules are done at the death as ever: a save made in the middle has it dead.
import { G, say } from '../game/ctx.js';
import { Blown, KIND } from './blown.js';
import './unmake-sounds.js';

const V3 = THREE.Vector3, _p = new V3(), _q = new V3();
const PALE = [1.5, 1.75, 2.0], INTO = {
  wind: { cry: 'um_wind', lit: [0.9, 1.05, 1.2], sign: PALE, rag: [0.62, 0.66, 0.68], dust: [0.86, 0.9, 0.95], rise: 2.6, way: 5, curl: 7 },
  water: { cry: 'um_water', lit: [0.22, 0.75, 1.0], sign: [0.5, 1.5, 1.9], rag: [0.5, 0.75, 0.82], dust: [0.7, 0.88, 0.94], rise: -2.4, way: 1.1, curl: 1.6 },
  coal: { cry: 'um_iron', lit: [0.95, 0.98, 1.1], sign: PALE, rag: [0.09, 0.09, 0.1], dust: [0.2, 0.2, 0.22], rise: 1.7, way: 1.5, curl: 2.4 },
};
const LEAF = /* glsl */`
float um_h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float um_n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(um_h(i), um_h(i + vec3(1,0,0)), f.x), mix(um_h(i + vec3(0,1,0)), um_h(i + vec3(1,1,0)), f.x), f.y), mix(mix(um_h(i + vec3(0,0,1)), um_h(i + vec3(1,0,1)), f.x), mix(um_h(i + vec3(0,1,1)), um_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
uniform float umU, umGrain; uniform vec4 umA; varying vec3 vUm; varying float vUf;
float um_left(){ return vUf + (um_n(vUm * umGrain) * 0.65 + um_n(vUm * umGrain * 3.7) * 0.35 - 0.5) * 0.2 - (umU * 1.24 - 0.12); }   /* under nothing, it is gone */
`;
const VPARS = 'uniform float umU; uniform vec4 umA; uniform float umW; varying vec3 vUm; varying float vUf;\n';
/* onto a material that is one of three's own (`lambert`, a shadow's): never twice, and before it is first drawn */
function patch(m, u, shade) {
  if (m.umDone) return; m.umDone = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <project_vertex>', '#include <project_vertex>\nvUm = position; { vec3 w_ = position; if (umW > 0.5) { vec4 q_ = vec4(transformed, 1.0); w_ = (modelMatrix * q_).xyz; } vUf = dot(w_, umA.xyz) - umA.w; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LEAF + (shade ? '' : 'uniform vec3 umC; float um_l = 9.0;\n'));
    if (shade) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\nif (umU > 0.0 && um_left() < 0.0) discard;');
    else sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (umU > 0.0) { um_l = um_left(); if (um_l < 0.0) discard; }')
      .replace('#include <opaque_fragment>', `if (umU > 0.0) {   /* the line itself, the light that goes before it, and signs in that light */
        float e_ = 1.0 - smoothstep(0.0, 0.022, um_l), b_ = 1.0 - smoothstep(0.0, 0.17, um_l); vec2 c_ = vec2(vUm.z + vUm.x * 0.7, vUm.y + vUm.x * 0.4) * umGrain * 2.4, g_ = fract(c_); vec3 k_ = vec3(floor(c_), 1.0); float r_ = um_h(k_);
        float s_ = step(0.15, g_.y) * step(g_.y, 0.85) * max(step(abs(g_.x - 0.35 - 0.3 * r_), 0.07), step(abs(fract(g_.y * (2.0 + floor(r_ * 3.0))) - 0.5), 0.13) * step(0.2, g_.x) * step(g_.x, 0.8)) * step(0.3, r_);
        outgoingLight += umC * (e_ * 2.2 + b_ * b_ * (0.1 + 1.1 * s_)); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key() + (shade ? ':gone-shade' : ':gone');
}
/* who is going, and by when they must be done with: the story never waits longer than that, whatever became of the body */
const going = new Map();
export const coming = (id) => (going.get(id) || 0) > G.t;
G.coming = coming;

export function comesApart(f, o) {
  const I = INTO[o.school], size = o.size || 1, u = { umU: { value: 0 }, umA: { value: new THREE.Vector4() }, umW: { value: o.world ? 1 : 0 }, umGrain: { value: 1.5 / size }, umC: { value: new THREE.Color(...I.lit) } }, parts = [];
  for (const root of o.roots || [f.rig.root]) root.traverse((m) => {
    if (!m.isMesh || !m.material || m.material.isShaderMaterial || !m.geometry.attributes.position) return; patch(m.material, u, false); parts.push(m);
    if (m.castShadow && !m.customDepthMaterial) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); patch(d, u, true); m.customDepthMaterial = d; }
  });
  const a = new V3(...o.along).normalize(), E = f.ending = { u: 0, t: 0, on: false, done: false, at: new V3(), secs: o.secs }; let P = [], next = 0, said = false;
  /* where a corner of it is now, in the world */
  const where = (m, i, out) => m.getVertexPosition(i, out).applyMatrix4(m.matrixWorld);
  function begin() {
    E.on = true; let lo = 1e9, hi = -1e9; P = []; const seen = (m) => { for (let q = m; q; q = q.parent) if (!q.visible && q !== f.rig.root) return false; return true; }, all = parts.filter((m) => seen(m) && !m.material.transparent), n = all.reduce((s, m) => s + m.geometry.attributes.position.count, 0);
    for (const m of all) { const A = m.geometry.attributes.position, st = Math.max(1, Math.floor(n / 1400)); for (let i = 0; i < A.count; i += st) { if (o.world) { where(m, i, _p); if (_p.y < f.pos.y - 12) continue; } else _p.fromBufferAttribute(A, i); const d = _p.dot(a); lo = Math.min(lo, d); hi = Math.max(hi, d); P.push([d, m, i]); } }
    const s = 1 / Math.max(hi - lo, 0.1); u.umA.value.set(a.x * s, a.y * s, a.z * s, lo * s); for (const q of P) q[0] = (q[0] - lo) * s; P.sort((p, q) => p[0] - q[0]); next = 0;
  }
  /* what comes off it where the line is */
  function shed(dt) {
    const line = E.u * 1.24 - 0.12; let k = 0; while (next < P.length && P[next][0] < line) { next++; k++; } if (!k || G.noDraw || !G.fx) return;
    const many = Math.max(3, Math.round(170 * dt)), R = () => Math.random() - 0.5, w = o.way ? o.way() : null, wx = w ? w.x : 0, wz = w ? w.z : 0;
    for (let i = 0; i < many; i++) { const [, m, v] = P[Math.max(0, Math.min(P.length - 1, next - 1 - Math.floor(Math.random() * Math.max(k, 24))))]; where(m, v, _p); if (i === 0) E.at.copy(_p);
      const r = Math.random(), sp = I.way * (0.6 + Math.random()), vx = wx * sp + R() * 2.4, vy = I.rise * (0.3 + Math.random() * 0.9), vz = wz * sp + R() * 2.4;
      if (r < 0.42) Blown.add(KIND.sign, _p.x, _p.y, _p.z, vx, vy, vz, 1.6 + Math.random() * 1.6, (0.055 + Math.random() * 0.07) * Math.sqrt(size), { c: I.sign, drag: 0.5, curl: I.curl });
      else if (r < 0.62) Blown.add(KIND.rag, _p.x, _p.y, _p.z, vx * 1.3, vy, vz * 1.3, 1.3 + Math.random(), (0.07 + Math.random() * 0.1) * Math.sqrt(size), { c: I.rag, drag: 0.4, curl: I.curl });
      else G.fx.soft.emit(_p.x, _p.y, _p.z, vx * 0.8, vy * 0.6, vz * 0.8, 1 + Math.random(), 0.1 + 0.09 * Math.random() * size, I.dust[0] * 0.8, I.dust[1] * 0.8, I.dust[2] * 0.8, 0.2, 0, 0.5, 0.45);
    }
    if (Math.random() < dt * 22) G.fx.glow.emit(_p.x, _p.y, _p.z, 0, 0.3, 0, 0.5, 0.5 * size, I.lit[0] * 0.5, I.lit[1] * 0.5, I.lit[2] * 0.5, 0.5);
  }
  /* the last of it */
  function out() {
    E.done = true; u.umU.value = 1; if (o.over) o.over(E.at); if (G.noDraw || !G.fx) return; const n = Math.round(70 * Math.sqrt(size));
    for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2, v = (3 + Math.random() * 5) * Math.sqrt(size); Blown.add(KIND.sign, E.at.x, E.at.y, E.at.z, Math.cos(an) * v, I.rise * 0.6 + Math.random() * 2.5, Math.sin(an) * v, 1.8 + Math.random(), (0.06 + Math.random() * 0.07) * Math.sqrt(size), { c: I.sign, drag: 0.9, curl: I.curl }); }
    G.fx.burst(E.at, I.lit, 26, 5 * Math.sqrt(size), 0.09);
  }
  function clear() { u.umU.value = 0; E.u = E.t = 0; E.on = E.done = false; said = false; going.delete(f.id); }
  const die = f.onDie.bind(f); f.onDie = (...q) => { clear(); going.set(f.id, G.t + 14); if (o.holds) f.holds = typeof o.holds === 'function' ? o.holds() : o.holds; die(...q); };
  const upd = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => {
    upd(dt, s); if (!f.dead) return; E.t += dt; if (!o.stays && f.deadT > 15) f.deadT = 15;   /* (not into the ground, as the dead go after a while) */
    if (!E.on) { if (typeof o.wait === 'function' ? !o.wait(E.t) : E.t < o.wait) return; begin(); }
    if (E.done) { E.gone = (E.gone || 0) + dt; if (E.gone > 0.1) { if (!o.stays) f.gone = true; going.delete(f.id); } return; }
    if (!said) { said = true; say(I.cry, f.centre(_q), 1); }
    E.u = Math.min(1, E.u + dt / o.secs); u.umU.value = Math.max(E.u, 1e-4); shed(dt); if (E.u >= 1) out();
  };
  const reset = f.reset.bind(f); f.reset = () => { clear(); reset(); }; const dispose = f.dispose.bind(f); f.dispose = () => { going.delete(f.id); dispose(); };
  return E;
}
