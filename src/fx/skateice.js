/* global THREE */
// The ice under one who skates, wherever it is: the open sea, the drowned town, a lake, a river, a ship's deck, the grass (Session 3825 for the sea; everywhere since
// Session 4079: Michael, 29 Dec 2026, "It looks more realistic - cool with this, but we should apply it everywhere". Until then it was laid in seven-sided plates off the open sea).
// It is a skin of ice on the water itself, wet and clear enough to see down through, that takes under the feet with frost running out to either side, and behind them
// cracks into floes, which drift apart, go small and sink. One strip, one draw. On water it lies at the water's own height there and is lifted by the swell's own sum, so it
// goes up and down as the water does (none but at sea); on land it lies as the ground lies, a little to each side of the feet too. It is drawn only: what is stood on is `rinkUnder` (game/schools.js)
import { DEEP, FROST } from './icematter.js';
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { SWELL, SWELL_U, Swell } from '../world/swell.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { clamp, lerp } from '../core/util.js';

/* metres between one mark and the next, how many are kept, the seconds one lasts, half its width with the frost, and how far before the feet it takes */
export const ICE = { every: 0.5, most: 104, life: 2.7, wide: 1.35, ahead: 0.95 };
const _v = new THREE.Vector3(), CR = [-1, -0.62, -0.3, 0, 0.3, 0.62, 1], C = CR.length;
const CELLS = /* glsl */`varying vec4 vIce; uniform sampler2D noiseTex; uniform float uHead, uGut, uThin;
vec2 ih(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
/* the floes: xy the middle of the one here, z how far to its edge, all in floes; its own roll in w */
vec4 floe(vec2 p){ vec2 n = floor(p), f = p - n, mg = vec2(0.0), mr = vec2(0.0); float d = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + 0.12 + 0.76 * ih(n + g) - f; float q = dot(r, r); if (q < d) { d = q; mr = r; mg = g; } }
  float e = 9.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + 0.12 + 0.76 * ih(n + g) - f, q = r - mr; float l = dot(q, q); if (l > 0.00001) e = min(e, dot(0.5 * (mr + r), q / sqrt(l))); } return vec4(p + mr, e, ih(n + mg + 31.7).x); }`;
const BODY = /* glsl */`{ float t_ = vIce.z; vec2 p_ = vIce.xy, b_ = p_ + (texture2D(noiseTex, p_ * 0.21).rg - 0.5) * 1.1 + (texture2D(noiseTex, p_ * 0.83 + 0.5).gb - 0.5) * 0.16 /* no two of a size, and no edge ruled */; vec4 f_ = floe(b_ * vec2(2.6, 1.7)); float x_ = abs(f_.x / 2.6 + p_.x - b_.x), r_ = f_.w, n_ = texture2D(noiseTex, p_ * 0.9).r, m_ = texture2D(noiseTex, p_ * vec2(0.55, 0.16) + 0.3).g;
  float reach_ = (0.36 + 0.42 * r_) * (1.0 - 0.4 * uThin) * (0.5 + 0.5 * smoothstep(0.0, 0.1, t_)), in_ = 1.0 - smoothstep(reach_, reach_ + 0.05, x_);
  float gap_ = 0.012 + (0.05 + 0.5 * smoothstep(0.2, 1.9, t_)) * smoothstep(0.03, 0.5, t_) * (0.55 + 0.7 * fract(r_ * 7.3)), whole_ = smoothstep(gap_, gap_ + 0.05, f_.z), rim_ = (1.0 - smoothstep(gap_, gap_ + 0.06 + 0.12 * r_, f_.z)) * (0.35 + 0.65 * smoothstep(0.3, 0.7, n_));
  float d_ = uHead - p_.y, bow_ = smoothstep(0.0, 0.22, d_ * 0.8 - abs(p_.x) * (0.75 + 0.5 * n_));   /* it takes from a point, before the feet */
  float sink_ = smoothstep(0.75 + 1.1 * r_, 1.35 + 1.25 * r_, t_), frost_ = smoothstep(0.5, 0.85, n_ * 0.7 + m_ * 0.45);
  float ice_ = in_ * whole_ * (1.0 - sink_) * mix(1.0, smoothstep(0.35, 0.6, fract(r_ * 5.7 + 0.2) + 0.55 * (1.0 - uThin)), uThin) * (0.2 + 0.5 * rim_ + 0.3 * frost_ * (1.0 - sink_));
  /* the frost that runs out over the water as it takes, in needles, gone in half a second */
  float run_ = exp(-t_ * 5.5) * (1.0 - smoothstep(0.35, 1.0, abs(p_.x) / ${ICE.wide.toFixed(1)})) * smoothstep(0.52, 0.8, texture2D(noiseTex, vec2(p_.y * 1.7 - abs(p_.x) * 0.9, p_.x * 0.35)).b * 0.6 + n_ * 0.5);
  float a_ = max(ice_, run_ * 0.4) * vIce.w * bow_; if (a_ < 0.012) discard;
  diffuseColor.rgb = mix(${DEEP}, ${FROST}, clamp(rim_ * 0.8 + frost_ * 0.45 + run_ * 0.8, 0.0, 1.0) * (1.0 - 0.6 * sink_)); diffuseColor.a = min(a_, 0.9); }`;

export const SkateIce = {
  mesh: null, marks: [], head: { value: 0 }, gut: { value: 1 }, thin: { value: 0 }, s: 0, x: 1e9, z: 1e9,
  make(scene) {
    const n = ICE.most * C, idx = [], g = this.g = new THREE.BufferGeometry(); for (let i = 0; i < ICE.most - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aIce', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aWet', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx); g.setDrawRange(0, 0);
    /* x how far to the side in metres, y how far along, z how old in seconds, w whether there is any */
    const m = lambert({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key: 'sch:skateice', uniforms: { ...SWELL_U, uHead: this.head, uGut: this.gut, uThin: this.thin }, vpars: SWELL + 'attribute vec4 aIce; attribute float aWet; varying vec4 vIce;', vmain: 'vIce = aIce; if (aWet > 0.5) transformed.y += swellAt((modelMatrix * vec4(transformed, 1.0)).xz);', fpars: CELLS,
      fnormal: '{ vec2 k_ = ih(floor(vIce.xy * vec2(2.6, 1.7) + 0.5)) - 0.5; normal = normalize((viewMatrix * vec4(k_.x * 0.34, 1.0, k_.y * 0.34, 0.0)).xyz); }' /* it lies a little this way and that, and takes the light so */, fcolor: BODY,
      /* the magic in it: a light where the feet are, that dims and fails as the magic runs out (`waning`, game/schools.js; Session 3969) */
      flight: '{ float g_ = exp(-abs(uHead - vIce.y - 1.1) * 1.3) * (1.0 - smoothstep(0.1, 0.95, abs(vIce.x))); outgoingLight += vec3(0.16, 0.62, 0.78) * g_ * uGut * uGut; }' });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.name = 'sch:skateice'; scene.add(this.mesh);
  },
  clear() { this.marks.length = 0; if (this.mesh) this.mesh.visible = false; },
  /* `lay`: the feet are on it this frame (Looks.plates, asked by `ice` in game/schools.js), on water or on land */
  lay(on) { this.on = true; this.wet = on; },
  /* how high a mark lies: a height over the swell on water, and on land the ground at its two sides and its middle, a side never far from the middle (a step, a drop) */
  sit(q, p) {
    const Z = Zones[p.zone]; if (q.wet) { q.y = q.yl = q.yr = Math.max(waterAt(q.x - this.ox, q.z - this.oz), -1e3) - Swell.at(q.x - this.ox, q.z - this.oz) + 0.045; if (Math.abs(q.y + Swell.at(q.x - this.ox, q.z - this.oz) - p.pos.y) > 1.2) q.y = q.yl = q.yr = p.pos.y - Swell.at(p.pos.x, p.pos.z) + 0.015; return; }
    const at = (w) => Z.groundAt(q.x - this.ox - q.uz * w, q.z - this.oz + q.ux * w, p.pos.y + 0.5) + 0.03, y = at(0); q.y = Math.abs(y - p.pos.y) > 0.8 ? p.pos.y + 0.03 : y; q.yl = clamp(at(-0.9), q.y - 0.35, q.y + 0.35); q.yr = clamp(at(0.9), q.y - 0.35, q.y + 0.35);
  },
  /* each frame */
  update(p, dt, scene) {
    const q0 = p.skate, on = this.on && !!p.icy && p.grounded, T = this.marks; this.on = false; if (!on && !T.length) return; if (!this.mesh) this.make(scene);
    if (this.zone !== G.zone || this.lie !== (p.deck || null)) { this.clear(); this.zone = G.zone; this.lie = p.deck || null; if (!on) return; }   /* another place, or on to a ship or off her */
    /* where the numbers begin: at sea they are moved under one (game/crossing.js); on a ship the marks are kept in her own */
    const D = this.lie, sea = G.zone === 'sea' && !D; this.ox = sea ? Swell.ox : 0; this.oz = sea ? Swell.oz : 0; if (D) { this.mesh.matrixAutoUpdate = false; this.mesh.matrix.copy(D.m); } else { this.mesh.matrixAutoUpdate = false; this.mesh.matrix.identity(); } this.mesh.matrixWorldNeedsUpdate = true;
    this.gut.value = q0 && q0.gut !== undefined ? q0.gut : 1; this.thin.value = (q0 && q0.thin) || 0; for (const q of T) q.t += dt; while (T.length && T[T.length - 1].t > ICE.life) T.pop();
    if (on) {
      const v = Math.hypot(p.vel.x, p.vel.z), wet = this.wet && !D; let ux = v > 0.4 ? p.vel.x / v : p.fx, uz = v > 0.4 ? p.vel.z / v : p.fz, x = p.pos.x + this.ox + ux * ICE.ahead, z = p.pos.z + this.oz + uz * ICE.ahead;
      const mark = (t, k) => ({ x, z, ux, uz, t, k, s: this.s, wet }), old = T[1]; let set;
      if (D) { const a = _v.set(p.pos.x, p.pos.y, p.pos.z).applyMatrix4(D.inv).clone(), b = _v.set(p.pos.x + ux, p.pos.y, p.pos.z + uz).applyMatrix4(D.inv).sub(a), l = Math.hypot(b.x, b.z) || 1; ux = b.x / l; uz = b.z / l; x = a.x + ux * ICE.ahead; z = a.z + uz * ICE.ahead; set = (q) => { q.y = q.yl = q.yr = a.y + 0.03; }; } else set = (q) => this.sit(q, p);
      if (T.length === 1) T.length = 0;   /* (the last scrap of an old one: there is nothing to go on from) */ else if (old && T[0].k && old.wet !== wet) T.unshift({ ...T[0], k: 0 });   /* from water on to land, or back: it ends, and begins again */
      if (!T.length || T[0].k === 0) { const b = { ...mark(0, 1), x: x - ux * 1.5, z: z - uz * 1.5, s: this.s - 1.5 }; set(b); T.unshift(mark(0, 0), b); }
      const h = T[0], n = T[1], d = Math.hypot(x - n.x, z - n.z); Object.assign(h, { x, z, ux, uz, wet, t: 0, k: 1, s: n.s + d }); set(h); this.s = h.s; if (d > ICE.every) { T.unshift({ ...h }); if (T.length > ICE.most) T.pop(); } if (v < 1) for (let i = 1; i < 5 && T[i]; i++) T[i].t = Math.min(T[i].t, 0.25);   /* (stood still on, it holds) */
    } else if (T.length && T[0].k) T.unshift({ ...T[0], k: 0 });
    this.mesh.visible = T.length > 1; if (!this.mesh.visible) return; const P = this.g.attributes.position, F = this.g.attributes.aIce, W = this.g.attributes.aWet; if (this.s > 4000) { for (const q of T) q.s -= 4000; this.s -= 4000; }
    this.head.value = T[0].k ? T[0].s : 1e5; T.forEach((q, i) => { const end = i === T.length - 1 ? 0 : 1; for (let j = 0; j < C; j++) { const n = i * C + j, w = CR[j] * ICE.wide; P.setXYZ(n, q.x - this.ox - q.uz * w, CR[j] < 0 ? lerp(q.y, q.yl, -CR[j]) : lerp(q.y, q.yr, CR[j]), q.z - this.oz + q.ux * w); F.setXYZW(n, w, q.s, q.t, q.k * end); W.setX(n, q.wet ? 1 : 0); } });
    P.needsUpdate = F.needsUpdate = W.needsUpdate = true; this.g.setDrawRange(0, (T.length - 1) * (C - 1) * 6);
  },
};
