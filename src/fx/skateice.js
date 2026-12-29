/* global THREE */
// The ice under one who skates on the open sea (Session 3825). In the lake it is laid in plates (fx/schoolfx.js, `plates`); out here a plate was a table top
// that hid the water. This is what the feet need: a skin of ice on the wave itself, wet and clear enough to see the sea through, that takes under the feet with
// frost running out to either side, and behind them cracks into floes, which drift apart, go small and sink. One strip, drawn on the swell by the swell's
// own sum, so it goes up and down as the water does. It is drawn only: what is stood on is `rinkUnder` (game/schools.js)
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { SWELL, SWELL_U, Swell } from '../world/swell.js';

/* metres between one mark and the next, how many are kept, the seconds one lasts, half its width with the frost, and how far before the feet it takes */
export const ICE = { every: 0.5, most: 104, life: 2.7, wide: 1.35, ahead: 0.95 };
const CR = [-1, -0.62, -0.3, 0, 0.3, 0.62, 1], C = CR.length;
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
  diffuseColor.rgb = mix(vec3(0.20, 0.44, 0.52), vec3(0.86, 0.95, 1.0), clamp(rim_ * 0.8 + frost_ * 0.45 + run_ * 0.8, 0.0, 1.0) * (1.0 - 0.6 * sink_)); diffuseColor.a = min(a_, 0.9); }`;

export const SkateIce = {
  mesh: null, marks: [], head: { value: 0 }, gut: { value: 1 }, thin: { value: 0 }, s: 0, x: 1e9, z: 1e9,
  make(scene) {
    const n = ICE.most * C, idx = [], g = this.g = new THREE.BufferGeometry(); for (let i = 0; i < ICE.most - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aIce', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(idx); g.setDrawRange(0, 0);
    /* x how far to the side in metres, y how far along, z how old in seconds, w whether there is any */
    const m = lambert({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key: 'sch:skateice', uniforms: { ...SWELL_U, uHead: this.head, uGut: this.gut, uThin: this.thin }, vpars: SWELL + 'attribute vec4 aIce; varying vec4 vIce;', vmain: 'vIce = aIce; transformed.y += swellAt((modelMatrix * vec4(transformed, 1.0)).xz);', fpars: CELLS,
      fnormal: '{ vec2 k_ = ih(floor(vIce.xy * vec2(2.6, 1.7) + 0.5)) - 0.5; normal = normalize((viewMatrix * vec4(k_.x * 0.34, 1.0, k_.y * 0.34, 0.0)).xyz); }' /* it lies a little this way and that, and takes the light so */, fcolor: BODY,
      /* the magic in it: a light where the feet are, that dims and fails as the magic runs out (`waning`, game/schools.js; Session 3969) */
      flight: '{ float g_ = exp(-abs(uHead - vIce.y - 1.1) * 1.3) * (1.0 - smoothstep(0.1, 0.95, abs(vIce.x))); outgoingLight += vec3(0.16, 0.62, 0.78) * g_ * uGut * uGut; }' });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.name = 'sch:skateice'; scene.add(this.mesh);
  },
  clear() { this.marks.length = 0; if (this.mesh) this.mesh.visible = false; },
  /* each frame: `on` while the feet are on it */
  update(p, dt, scene) {
    const q0 = p.skate, on = p.icy && p.grounded && p.zone === 'sea' && !p.deck && Swell.k > 0, T = this.marks; if (!on && !T.length) return; if (!this.mesh) this.make(scene);
    if (G.zone !== 'sea') { this.clear(); return; } this.gut.value = q0 && q0.gut !== undefined ? q0.gut : 1; this.thin.value = (q0 && q0.thin) || 0; for (const q of T) q.t += dt; while (T.length && T[T.length - 1].t > ICE.life) T.pop();
    if (on) {
      const v = Math.hypot(p.vel.x, p.vel.z), ux = v > 0.4 ? p.vel.x / v : p.fx, uz = v > 0.4 ? p.vel.z / v : p.fz, x = p.pos.x + Swell.ox + ux * ICE.ahead, z = p.pos.z + Swell.oz + uz * ICE.ahead;
      const mark = (t, k) => ({ x, z, ux, uz, t, k, s: this.s }); if (T.length === 1) T.length = 0;   /* (the last scrap of an old one: there is nothing to go on from) */ if (!T.length || T[0].k === 0) { T.unshift(mark(0, 0), { ...mark(0, 1), x: x - ux * 1.5, z: z - uz * 1.5, s: this.s - 1.5 }); }
      const h = T[0], n = T[1], d = Math.hypot(x - n.x, z - n.z); Object.assign(h, { x, z, ux, uz, t: 0, k: 1, s: n.s + d }); this.s = h.s; if (d > ICE.every) { T.unshift({ ...h }); if (T.length > ICE.most) T.pop(); } if (v < 1) for (let i = 1; i < 5 && T[i]; i++) T[i].t = Math.min(T[i].t, 0.25);   /* (stood still on, it holds) */
    } else if (T.length && T[0].k) T.unshift({ ...T[0], k: 0 });
    this.mesh.visible = T.length > 1; if (!this.mesh.visible) return; const P = this.g.attributes.position, F = this.g.attributes.aIce; if (this.s > 4000) { for (const q of T) q.s -= 4000; this.s -= 4000; }
    this.head.value = T[0].k ? T[0].s : 1e5; T.forEach((q, i) => { const end = i === T.length - 1 ? 0 : 1; for (let j = 0; j < C; j++) { const n = i * C + j, w = CR[j] * ICE.wide; P.setXYZ(n, q.x - Swell.ox - q.uz * w, 0.045, q.z - Swell.oz + q.ux * w); F.setXYZW(n, w, q.s, q.t, q.k * end); } });
    P.needsUpdate = F.needsUpdate = true; this.g.setDrawRange(0, (T.length - 1) * (C - 1) * 6);
  },
};
