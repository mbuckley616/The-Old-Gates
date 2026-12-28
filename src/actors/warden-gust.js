/* global THREE */
// The Warden in the wind, as it is seen (Session 3921; the moves are wardenwind.js). A man leaps from his feet up. There is nobody in
// this armour to leap, so it is taken as a coat is taken off a line: every piece of it goes the same way, and not all at once. The
// breast goes first with the light in it, the helm and the arms after, the greaves and the rings later, the cloth last; a piece that is
// behind is out in the open air and turns there, and when he comes to a stop they come in one after another and he is whole again.
//   so a piece's place is his own place some hundredths of a second ago (`LAG`), asked of the move itself (`placeAt`): nothing is
//   simulated, nothing drifts, and a frame that is dropped changes nothing. It is laid on in the shader after his bones (`uGone`, warden-kit.js)
//   and is only seen: what strikes is the way he came
// The air is seen by what it carries, as everywhere in that hall (his rule, 24 Dec 2026: never a cone or a sheet of lit air): short soft
// ribbons of dust along the way he went a moment ago, or drawn in to him as he gathers, or running out with the ring along the floor,
// in one mesh of one draw; and motes from the game's own pool. Nothing here is saved, decides anything or outlives a second.
import { G } from '../game/ctx.js';
import { sat, smooth, lerp } from '../core/util.js';
import { U, HEAD, FOG } from '../render/shared.js';
import { PIECES } from './warden-body.js';
import { piecesOf } from './warden-fall.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), N = PIECES.length + 1;
/* seconds behind him that each piece is; the hammer is the last of the list */
const LAG = { breast: 0, gorget: 0.012, helm: 0.02, belt: 0.018, shoulder: 0.026, arm: 0.036, fore: 0.05, tasset: 0.044, thigh: 0.034, shin: 0.052, foot: 0.068, before: 0.06, behind: 0.074, cloak: 0.082, ring: 0.058, maul: 0.046 };
const lagOf = [...PIECES, 'maul'].map((n, i) => { const k = n.replace(/[RL]$|\d$/, ''), r = /^ring(\d)/.exec(n); return (LAG[k] ?? 0.04) + (r ? 0.005 * r[1] : 0) + (/L$/.test(n) ? 0.008 : 0) + (i % 3) * 0.002; });
/* how much of that lag a move has, and how slowly they come in again once he has stopped */
const LOOSE = { slip: 1.05, cross: 1.0, leap: 0.7 }, INTO = 0.34;
const RIB = { n: 18, seg: 12, gather: 10 };

const VERT = /* glsl */`
${HEAD}
attribute vec3 aQ; attribute vec3 aK;   // the point before it along the ribbon; which side, how wide, how plain
varying float vA; varying float vV; varying vec3 vW;
void main(){
  vec3 T = position - aQ; T = dot(T, T) > 1e-9 ? normalize(T) : vec3(0.0, 1.0, 0.0); vec3 V = cameraPosition - position; float dist = length(V);
  vec3 side = normalize(cross(T, V) + vec3(0.0, 1e-5, 0.0)), P = position + side * aK.x * aK.y * 0.5;
  vA = aK.z * smoothstep(0.8, 3.0, dist); vV = aK.x; vW = P; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform vec3 uLit; varying float vA; varying float vV; varying vec3 vW;
void main(){
  float e = max(1.0 - vV * vV, 0.0), a = vA * e * e; if (a < 0.004) discard;
  gl_FragColor = vec4(applyFog(min(vec3(0.9, 0.92, 0.94) * uLit, vec3(1.0)), vW), a);
}`;

const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;

export class Gust {
  constructor(f, placeAt, waveAt) {
    this.f = f; this.at = placeAt; this.waveAt = waveAt; this.u = f.rig.mesh.material.userData; this.due = 0; this.on = false; this.shown = 0;
    this.off = Array.from({ length: N }, () => new THREE.Vector4());
    piecesOf(f.rig.near || f.rig.mesh.geometry).at.forEach((p, i) => this.u.mid.value[i].copy(p)); this.u.mid.value[N - 1].set(0, 0, -0.5);
    this.mesh();   /* made with him, so that its shader is ready before the first gust */
  }
  mesh() {
    if (this.air) return this.air;
    const v = RIB.n * (RIB.seg + 1) * 2, g = new THREE.BufferGeometry(), idx = [];
    for (const [k, n] of [['position', 3], ['aQ', 3], ['aK', 3]]) { const b = new THREE.BufferAttribute(new Float32Array(v * n), n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    for (let r = 0; r < RIB.n; r++) for (let i = 0; i < RIB.seg; i++) { const k = (r * (RIB.seg + 1) + i) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setIndex(idx); const m = this.air = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uLit: { value: new THREE.Color(1, 1, 1) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; m.name = 'warden:air'; m.visible = false; G.scene.add(m); return m;
  }
  /* where the air of one ribbon was, `t` seconds into the move: about the way he went, or coming in to him, or going out with the ring */
  point(a, r, t, out) {
    const d = a.def, w = a.w, h1 = hash(r, 1), h2 = hash(r, 2), h3 = hash(r, 3), an = h1 * 6.283 + t * (5 + 5 * h2) * (r % 2 ? 1 : -1), e0 = d.go[0];
    if (t < e0) {   /* drawn in to him, low and round, and up as it comes */
      const k = sat((t - e0 + 0.62) / 0.62), R = lerp(3.6 + 1.6 * h2, 0.5, k ** 1.4); out.set(w.x + Math.sin(an * 0.55 + k * 2) * R, w.y + 0.15 + (0.3 + 2.4 * h3) * k * k, w.z + Math.cos(an * 0.55 + k * 2) * R); return smooth(0, 0.35, k) * 0.8;
    }
    const end = d.down || d.go[1], tt = Math.min(t, end); if (!this.at(a, tt, out)) return 0; const over = t - end, tall = d.wind === 'leap' ? 1.1 : 1; let k = 1;
    if (d.wind === 'leap' && t > d.go[1] && t < d.drop) k = 0;
    const R = (0.45 + 0.8 * h2) * (1 + Math.max(0, over) * 4); out.x += Math.sin(an) * R; out.z += Math.cos(an) * R; out.y += (0.25 + 2.7 * h3 * tall) + Math.max(0, over) * 0.5; return k * (over > 0 ? Math.exp(-over * 5) : 1);
  }
  ribbons(a) {
    const d = a.def, w = a.w, t = a.t, m = this.mesh(), P = m.geometry.attributes.position.array, Q = m.geometry.attributes.aQ.array, K = m.geometry.attributes.aK.array, end = d.down || d.go[1]; let any = false;
    const wave = d.wind === 'leap' && t > d.down ? this.waveAt(t) : -1, wk = wave > 0 ? Math.exp(-Math.max(0, t - 2.95) * 5) * smooth(d.down, d.down + 0.1, t) : 0, stir = d.wind === 'leap' && t > d.fix && t < d.down + 0.15 ? smooth(d.fix, d.fix + 0.25, t) : 0;
    for (let r = 0; r < RIB.n; r++) {
      const h1 = hash(r, 1), h2 = hash(r, 2), h3 = hash(r, 3), out = wave > 0 && r % 3 !== 0, in_ = !out && stir > 0 && r >= 6, long = t < d.go[0] ? 0.2 : d.wind === 'leap' ? 0.13 : 0.15;
      for (let i = 0; i <= RIB.seg; i++) {
        const s = i / RIB.seg, q = (e, o) => {
          if (out) { const an = h1 * 6.283 + e * (0.5 + 0.35 * h2), R = wave * (1 - 0.1 * h3) - e * 0.5; o.set(w.tx + Math.sin(an) * R, w.ty + 0.12 + 0.75 * h2 * (0.6 + 0.4 * Math.sin(e * 5 + h1 * 9)), w.tz + Math.cos(an) * R); return wk * 0.9; }
          if (in_) { const u = ((t - d.fix) * (1.5 + h2) + h1 + 1 - e * 0.32) % 1, an = h3 * 6.283 + u * 2.6, R = lerp(4.6, 0.4, u); o.set(w.tx + Math.sin(an) * R, w.ty + 0.1 + 1.2 * u * u * h2, w.tz + Math.cos(an) * R); return stir * Math.sin(Math.PI * u) * 0.75; }
          return this.point(a, r, t - r * 0.004 - e * long, o);
        };
        const k = q(s, _a); q(s + 0.04, _b); const j = (r * (RIB.seg + 1) + i) * 2, thin = r % 4 === 3, wide = (thin ? 0.09 : 0.3 + 0.3 * h2) * (out ? 1.25 : 1), al = k * (thin ? 0.42 : 0.3) * smooth(0, 0.18, s) * (1 - smooth(0.45, 1, s)); if (al > 0.004) any = true;
        for (const sd of [0, 1]) { const v = (j + sd) * 3; P[v] = _a.x; P[v + 1] = _a.y; P[v + 2] = _a.z; Q[v] = _b.x; Q[v + 1] = _b.y; Q[v + 2] = _b.z; K[v] = sd ? 1 : -1; K[v + 1] = wide; K[v + 2] = al; }
      }
    }
    m.visible = any; for (const k of ['position', 'aQ', 'aK']) m.geometry.attributes[k].needsUpdate = true;
    const sun = U.uSunColor.value, sky = U.uSkyColor.value; m.material.uniforms.uLit.value.setRGB(0.2 * sun.r + sky.r * 1.1 + 0.05, 0.2 * sun.g + sky.g * 1.1 + 0.05, 0.2 * sun.b + sky.b * 1.1 + 0.05);
  }
  /* after he is posed */
  update(dt) {
    const f = this.f, a = f.act && f.act.def.wind ? f.act : null, w = a && a.w, O = this.u.gone.value;
    if (!a || !w || f.dead) {   /* over, or broken off: what is still out comes in */
      if (this.on) { let m = 0; const k = Math.exp(-dt * 11); for (const o of O) { o.multiplyScalar(k); m = Math.max(m, Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.z)); } if (m < 0.004 || f.dead) { for (const o of O) o.set(0, 0, 0, 0); this.on = false; } }
      if (this.air) this.air.visible = false; return;
    }
    const d = a.def, t = a.t, end = d.down || d.go[1], going = w.set && t > d.go[0]; this.on = true;
    if (going) {
      this.at(a, Math.min(t, end), _c); const from = d.wind === 'leap' && t >= d.drop ? d.drop : d.go[0];
      for (let i = 0; i < N; i++) {
        const L = lagOf[i] * LOOSE[d.wind], q = t < end ? Math.max(from, t - L) : Math.min(end, end - L + (t - end) * INTO); this.at(a, q, _a).sub(_c);
        const l = _a.length(), sw = Math.min(0.32, l * 0.16), an = i * 2.1 + t * 15; O[i].set(_a.x + Math.sin(an) * sw, _a.y + Math.cos(an * 0.7) * sw * 0.6, _a.z + Math.cos(an) * sw, Math.min(l * 0.55, 1.5) * (i % 2 ? 1 : -1));
      }
      if (t < end) this.light(dt);
    } else {   /* he draws in: his plates begin to lift and stir where they are */
      const k = smooth(0.1, 1, sat(t / d.go[0])) * 0.035; for (let i = 0; i < N; i++) O[i].set(Math.sin(t * 31 + i * 1.7) * k, Math.abs(Math.sin(t * 23 + i)) * k * 1.4, Math.cos(t * 27 + i * 2.3) * k, Math.sin(t * 29 + i) * k * 1.6);
    }
    if (d.wind === 'leap' && t > d.go[1] - 0.06 && t < d.drop) f.rig.root.visible = false;   /* gone, up in the dark */
    this.ribbons(a);
  }
  still() { for (const o of this.u.gone.value) o.set(0, 0, 0, 0); this.on = false; if (this.air) this.air.visible = false; }
  dispose() { const m = this.air; if (m) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); this.air = null; } }
  many(dt, rate) { this.due += dt * rate; const n = Math.min(40, Math.floor(this.due)); this.due -= Math.floor(this.due); return n; }
  /* his light, drawn out behind him: small, white, and gone in a quarter of a second */
  light(dt) { const fx = G.fx, f = this.f; if (!fx || !f.rig.root.visible) return; f.anim.b.chest.getWorldPosition(_a); for (let i = this.many(dt, 130); i > 0; i--) fx.glow.emit(_a.x + rnd(0.3), _a.y + rnd(0.6), _a.z + rnd(0.3), rnd(0.5), rnd(0.4), rnd(0.5), 0.16 + Math.random() * 0.16, 0.055, 0.85, 0.95, 1.05, 0.7); }
  puff(p, n) { const fx = G.fx; if (!fx) return; for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, v = 1.5 + Math.random() * 3; fx.soft.emit(p.x + Math.sin(an) * 0.4, p.y + 0.08, p.z + Math.cos(an) * 0.4, Math.sin(an) * v, 0.2 + Math.random() * 0.8, Math.cos(an) * v, 0.6 + Math.random() * 0.6, 0.2, 0.6, 0.59, 0.56, 0.3, 0.1, 2.4, 1.1); } }
  /* dust on the floor that begins to move, in toward a place */
  stir(x, y, z, dt, k) {
    const fx = G.fx; if (!fx) return;
    for (let i = this.many(dt, 95 * k); i > 0; i--) { const an = Math.random() * 6.283, R = 2.4 + Math.random() * 2.6, v = R * 2.1, s = Math.sin(an), c = Math.cos(an); fx.soft.emit(x + s * R, y + 0.07, z + c * R, (-s + c * 0.5) * v, 0.1 + Math.random() * 0.35, (-c - s * 0.5) * v, 0.45, 0.13, 0.6, 0.59, 0.56, 0.32, 0, 0.6, 0.45); }
    if (k >= 1) for (let i = Math.random() < dt * 40 ? 1 : 0; i > 0; i--) fx.glow.emit(x + rnd(0.9), y + 3 + Math.random() * 7, z + rnd(0.9), 0, -11, 0, 0.34, 0.06, 0.85, 0.95, 1.05, 0.7);   /* and his light coming down over it */
  }
  wave(x, y, z, r, dt) { const fx = G.fx; if (!fx) return; for (let i = this.many(dt, 330); i > 0; i--) { const an = Math.random() * 6.283, v = 5 + Math.random() * 3; fx.soft.emit(x + Math.sin(an) * r, y + 0.08 + Math.random() * 0.2, z + Math.cos(an) * r, Math.sin(an) * v, 0.3 + Math.random() * 0.8, Math.cos(an) * v, 0.4 + Math.random() * 0.35, 0.2, 0.62, 0.61, 0.58, 0.32, 0.3, 2, 1.2); } }
}
