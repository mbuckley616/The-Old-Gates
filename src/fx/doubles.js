/* global THREE */
// Shadow's doubles (Session 3602). Michael, 25 Dec 2026, of the first try: "the weapon attack effect is cool, but I feel
// like the shadow disappears to quickly or is interrupted very easily". There was one double, made when a blow landed and
// thrown away by the next. Now each blow leaves its own: it stands where you stood, strikes the whole of the blow again
// a moment later whatever you have done since, holds the end of it, and comes apart. Up to six at once.
//   While shadow is on the weapon every joint of the body is kept for as long as a double could want it: `rec`, a ring
//   of frames shared by all of them. A double is the body's own shape on a skeleton that is laid from those frames.
import { G } from '../game/ctx.js';
import { smooth } from '../core/util.js';
import { TIME, NOISE } from './schoolbits.js';

const M4 = THREE.Matrix4, KEEP = 200, MOST = 6;
/* black, violet where it thins, and eaten away in patches as it goes */
const matter = () => {
  const m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.8 }), u = { uGone: { value: 0 }, uT: TIME };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uGone, uT;\n' + NOISE).replace('#include <opaque_fragment>', `#include <opaque_fragment>
      vec3 nn = normalize(cross(dFdx(vWp), dFdy(vWp))); float rim = pow(max(1.0 - abs(dot(nn, normalize(cameraPosition - vWp))), 0.0), 2.2); float n = fb(vec2(vWp.x + vWp.z, vWp.y) * 5.0 + vec2(0.0, -uT * 0.5));
      float cut = uGone * 1.05 - 0.02; if (n < cut) discard; float edge = 1.0 - smoothstep(cut, cut + 0.09, n); gl_FragColor.rgb = vec3(0.012, 0.004, 0.03) + vec3(0.16, 0.05, 0.42) * rim * 0.8 + vec3(0.75, 0.22, 1.7) * edge * step(0.001, uGone);`);
  };
  m.customProgramCacheKey = () => 'sch:double'; m.userData.u = u; return m;
};

export const Doubles = {
  init(scene) { this.scene = scene; this.rec = []; this.ri = 0; this.list = []; this.src = null; },
  /* this frame of the body, kept */
  keep(p) {
    const src = p.rig.mesh.skeleton.bones, n = src.length; if (this.src !== p.rig.mesh) { this.clear(); this.src = p.rig.mesh; this.rec = []; this.ri = 0; }
    let r = this.rec[this.ri]; if (!r) r = this.rec[this.ri] = { t: 0, b: new Float32Array(n * 16), i: new M4(), it: null }; this.ri = (this.ri + 1) % KEEP;
    r.t = G.t; for (let i = 0; i < n; i++) src[i].matrixWorld.toArray(r.b, i * 16); r.it = p.anim.item; if (r.it) r.i.copy(r.it.matrixWorld);
  },
  /* one who stands where you stood at `from`, and does again `lag` seconds later what you did until `until()` says no more */
  make(p, from, lag, until) {
    let d = this.list.find((q) => !q.on && q.src === this.src); if (!d) { if (this.list.length >= MOST) { d = this.list.reduce((a, b) => (a.end < b.end ? a : b)); this.drop(d); } else { d = this.build(p); this.list.push(d); } }
    if (d.item !== p.anim.item) { d.it?.parent?.remove(d.it); d.it = null; d.item = p.anim.item; if (d.item) { d.it = d.item.clone(); d.it.traverse((o) => { if (o.isMesh) { o.material = d.mat; o.onBeforeRender = () => {}; o.castShadow = false; } }); d.it.matrixAutoUpdate = false; this.scene.add(d.it); } }
    Object.assign(d, { on: true, from, lag, until, last: null, end: G.t + 9, done: false, still: null }); return d;
  },
  build(p) {
    const src = p.rig.mesh, bones = src.skeleton.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; }), sk = new THREE.Skeleton(bones, src.skeleton.boneInverses), mat = matter(), m = new THREE.SkinnedMesh(src.geometry, mat);
    m.bind(sk, src.bindMatrix.clone()); m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.visible = false; this.scene.add(m); return { m, bones, mat, src: this.src, it: null, item: null, on: false };
  },
  drop(d) { d.on = false; d.m.visible = false; if (d.it) d.it.visible = false; },
  clear() { for (const d of this.list) { this.drop(d); d.m.parent?.remove(d.m); d.it?.parent?.remove(d.it); d.m.skeleton.dispose(); d.mat.dispose(); } this.list = []; },
  at(t) { let q = null; for (const e of this.rec) if (e && e.t <= t + 1e-4 && (!q || e.t > q.t)) q = e; return q; },
  update(puff) {
    for (const d of this.list) {
      if (!d.on) continue; const now = G.t - d.lag, stop = d.until();
      /* what it does again ends where the blow ended; then it stands a moment as it finished, and goes */
      if (!d.done && now >= stop) { d.done = true; d.end = G.t + LINGER; }
      if (G.t > d.end) { this.drop(d); continue; }
      const q = now < d.from ? null : d.still || this.at(Math.min(now, stop)); /* `still`: one frame kept (game/mixfour.js) */ const show = !!q && q.b.length === d.bones.length * 16; d.m.visible = show; if (d.it) d.it.visible = show && q.it === d.item; if (!show) continue;
      if (!d.last) { d.last = true; const e = q.b; puff(e[12], e[13], e[14], 10); }
      for (let i = 0; i < d.bones.length; i++) d.bones[i].matrixWorld.fromArray(q.b, i * 16);
      if (d.it) { d.it.matrix.copy(q.i); d.it.matrixWorldNeedsUpdate = true; }
      const come = 1 - smooth(0, 0.12, now - d.from), go = d.done ? smooth(LINGER * 0.35, LINGER, LINGER - (d.end - G.t)) : 0; d.mat.userData.u.uGone.value = Math.max(come * 0.9, go);
      if (d.done && Math.random() < 0.35) { const e = q.b, k = 16 * ((Math.random() * d.bones.length) | 0); puff(e[k + 12], e[k + 13], e[k + 14], 1); }
    }
  },
};
export const LINGER = 0.9;
