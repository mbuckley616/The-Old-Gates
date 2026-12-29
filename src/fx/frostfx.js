/* global THREE */
// How cold is seen on a body (game/cold.js; Session 3982): it goes blue and pale, frost stands up round it from the ground as it grows colder, and one that is ice is
// shut in it, until it cracks. The blast that Still Air begins with is here too: a wall of air that goes out along the ground. Nothing here decides anything.
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { NOISE } from './schoolbits.js';
import { Zones } from '../world/collide.js';
import { damp, lerp, smooth } from '../core/util.js';

const TAU = Math.PI * 2, rnd = (a = 1) => (Math.random() * 2 - 1) * a, SEG = 72, MOST = 10, CHIPS = 90;
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Vector3();
const seen = new Map(), free = []; let mat = null, geo = null, chips = null, bits = [], ci = 0, wave = null, W = null;

/* a stand of crystals for a body a metre wide and a metre tall, its middle left open so that who is in it is seen */
function crust() {
  const parts = [], R = (i, k) => ((Math.sin(i * 91.7 + k * 247.3) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU * 3 + R(i, 1), inner = i > 13, rr = inner ? 0.26 + 0.1 * R(i, 2) : 0.42 + 0.14 * R(i, 2), h = inner ? 0.8 + 0.3 * R(i, 3) : 0.3 + 0.5 * R(i, 3), c = new THREE.ConeGeometry(0.11 + 0.1 * R(i, 4), h, 5, 1); c.translate(0, h / 2 - 0.05, 0); c.rotateY(R(i, 5) * 6); c.rotateZ(inner ? 0.08 : -0.26); c.rotateY(-a); c.translate(Math.cos(a) * rr, 0, Math.sin(a) * rr); parts.push(c.toNonIndexed()); }
  const n = parts.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3); let o = 0; for (const g of parts) { P.set(g.attributes.position.array, o); o += g.attributes.position.array.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
function make() {
  geo = crust(); mat = lambert({ color: 0xa6d6ee, transparent: true, opacity: 0.55, emissive: 0x153445, flatShading: true, side: THREE.DoubleSide }, { key: 'cold:ice' });
  for (let i = 0; i < MOST; i++) { const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; G.scene.add(m); free.push(m); }
  chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.14), lambert({ color: 0xc4e8fa, transparent: true, opacity: 0.8, emissive: 0x1d4456, flatShading: true, side: THREE.DoubleSide }, { key: 'cold:chip' }), CHIPS); chips.visible = false; chips.frustumCulled = false; chips.castShadow = false; G.scene.add(chips);
  bits = Array.from({ length: CHIPS }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), ax: new THREE.Vector3(1, 0, 0), a: 0, w: 0, s: 1, g: 0 }));
}
/* the front of the blast: a low wall of driven air, three rows of points round a ring, laid on the ground as it goes */
function makeWave() {
  const g = new THREE.BufferGeometry(), ROWS = 4, P = new Float32Array(ROWS * (SEG + 1) * 3), A = new Float32Array(ROWS * (SEG + 1) * 2), I = [];
  for (let r = 0; r < ROWS; r++) for (let s = 0; s <= SEG; s++) { const i = (r * (SEG + 1) + s) * 2; A[i] = r / (ROWS - 1); A[i + 1] = s / SEG * TAU; if (r < ROWS - 1 && s < SEG) { const a = r * (SEG + 1) + s, b = a + SEG + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.BufferAttribute(A, 2)); g.setIndex(I);
  wave = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'attribute vec2 aW; varying vec2 vW; void main(){ vW = aW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: NOISE + 'varying vec2 vW; uniform float uA, uT; void main(){ float h = clamp(vW.x, 0.0, 1.0), up = smoothstep(0.0, 0.62, h) * (1.0 - smoothstep(0.66, 1.0, h)); float n = fb(vec2(vW.y * 9.0, h * 2.2 - uT * 7.0)); vec3 c = mix(vec3(0.62, 0.66, 0.66), vec3(1.05, 1.12, 1.14), up); gl_FragColor = vec4(c, clamp(uA * up * (0.25 + 1.1 * n), 0.0, 0.8)); }' }));
  wave.visible = false; wave.frustumCulled = false; wave.renderOrder = 6; G.scene.add(wave);
}
/* its own colour goes toward blue. The schools' ice does the same to the same uniform (game/schools.js), so the colour that is put back is the one it had before either */
function tint(f, q, k) { const u = f.rig && f.rig.mesh.material.userData; if (!u || !u.tint) return; if (!q.tint0) q.tint0 = (f.sch && f.sch.tint0 ? f.sch.tint0 : u.tint.value).clone(); const t = q.tint0; u.tint.value.setRGB(lerp(t.r, 0.75, k), lerp(t.g, 1.35, k), lerp(t.b, 2.1, k)); }
function fly(f, n, v) {
  if (G.noDraw) return; if (!geo) make(); const c = f.centre(_p); chips.visible = true;
  for (let i = 0; i < n; i++) { const b = bits[ci]; ci = (ci + 1) % CHIPS; b.t = 1 + Math.random() * 0.7; b.p.set(c.x + rnd(f.radius), f.pos.y + Math.random() * f.height, c.z + rnd(f.radius)); const a = Math.random() * TAU; b.v.set(Math.cos(a) * v * Math.random(), 1 + v * 0.5 * Math.random(), Math.sin(a) * v * Math.random()); b.ax.set(rnd(), rnd(), rnd()).normalize(); b.a = 0; b.w = 5 + Math.random() * 9; b.s = 0.4 + Math.random(); b.g = f.pos.y + 0.04; }
  for (let i = 0; i < n * 0.6; i++) G.fx.soft.emit(c.x + rnd(f.radius), f.pos.y + Math.random() * f.height, c.z + rnd(f.radius), rnd(v * 0.4), rnd(0.8), rnd(v * 0.4), 0.7 + Math.random() * 0.4, 0.15, 0.7, 0.82, 0.9, 0.2, 0.2, 2, 0.6);
}
export const Frost = {
  freeze(f) { fly(f, 10, 1.6); },
  thaw(f) { fly(f, 16, 2.2); },
  shatter(f) { fly(f, 42, 6.5); },
  /* `k` how cold, `ice` shut in it, `left`: how much of the ice is still on it, 1 to 0, as it runs off from the head down */
  on(f, k, ice, left, dt) {
    let q = seen.get(f); if (!q) { q = { m: null, show: 0, tint0: null }; seen.set(f, q); } if (!geo && !G.noDraw) make(); if (!q.m && free.length) q.m = free.pop();
    q.show = damp(q.show, ice ? 1.25 : k * 0.75, ice ? 16 : 5, dt); tint(f, q, ice ? 0.95 : k * 0.7); const m = q.m; if (!m) return;
    /* up from the ground, to the knee, to the belt, and at the last over the head */
    const r = f.radius * 1.9 + 0.35, s = q.show, up = ice ? Math.min(s, 1) * 0.92 : 0.1 + 0.62 * s * s; m.visible = s > 0.04 && f.rig.root.visible; m.position.copy(f.pos); m.rotation.y = f.yaw; const run = ice ? 1 - left : 0; m.scale.set(r * (0.62 + 0.35 * Math.min(s, 1)), f.height * up * (1 - 0.72 * run), r * (0.62 + 0.35 * Math.min(s, 1)) * (f.nose ? 1.7 : 1)); if (run > 0) { m.position.x += Math.sin(G.t * 60) * 0.014 * run; if (dt > 0 && !G.noDraw) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const a = Math.random() * TAU; G.fx.soft.emit(f.pos.x + Math.cos(a) * f.radius, f.pos.y + f.height * (0.25 + 0.75 * left * Math.random()), f.pos.z + Math.sin(a) * f.radius, Math.cos(a) * 0.3, -0.2, Math.sin(a) * 0.3, 0.6, 0.045, 0.62, 0.85, 0.95, 0.75, 9, 0.2); } }
    if (dt > 0 && !G.noDraw && Math.random() < dt * 22 * k) G.fx.soft.emit(f.pos.x + rnd(f.radius), f.pos.y + Math.random() * f.height, f.pos.z + rnd(f.radius), rnd(0.15), -0.35, rnd(0.15), 0.9, 0.1, 0.55, 0.68, 0.78, 0.3, 0, 0.5, 0.25);
  },
  /* the colour it had before the cold (game/schools.js) */
  plain: (f) => { const q = seen.get(f); return q && q.tint0 ? q.tint0.clone() : null; },
  off(f) { const q = seen.get(f); if (!q) return; seen.delete(f); tint(f, q, 0); if (q.m) { q.m.visible = false; free.push(q.m); } },
  /* the blast: out to `r` metres in about a third of a second, and grit off the ground with it */
  blast(x, y, z, r, zone) {
    if (G.noDraw) return; if (!wave) makeWave(); W = { x, y, z, r, zone, t: 0, T: 0.22 + r * 0.018 }; const s = G.fx.soft, n = 26 + r * 7;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, c = Math.cos(a), k = Math.sin(a), v = r / W.T * (0.35 + 0.35 * Math.random()), g = Zones[zone].groundAt(x + c * 1.2, z + k * 1.2, y + 0.8); s.emit(x + c * 0.8, (Math.abs(g - y) < 1.2 ? g : y) + 0.12, z + k * 0.8, c * v, 0.5 + Math.random() * 1.6, k * v, 0.5 + Math.random() * 0.5, 0.15, 0.5, 0.47, 0.39, 0.3, 1.5, 2.2, 0.8); }
  },
  update(dt) {
    if (W && wave) {
      W.t += dt; const u = Math.min(1, W.t / W.T), here = G.zone === W.zone; wave.visible = here && u < 1;
      if (u >= 1 || !here) W = null; else {
        const R = W.r * (1 - (1 - u) ** 2), Z = Zones[W.zone], P = wave.geometry.attributes.position, A = wave.geometry.attributes.aW.array, high = 1.5 * (1 - 0.5 * u); wave.position.set(W.x, W.y, W.z);
        for (let s = 0; s <= SEG; s++) { const a = A[s * 2 + 1], c = Math.cos(a), k = Math.sin(a); let g = Z.groundAt(W.x + c * R, W.z + k * R, W.y + 1.6) - W.y; if (!(Math.abs(g) < 3)) g = 0; for (let r = 0; r < 4; r++) { const h = r / 3, d = Math.max(0.05, R - 0.9 * (1 - h) ** 2 - (h > 0.9 ? 0.5 : 0)); P.setXYZ(r * (SEG + 1) + s, c * d, g + 0.05 + h * high, k * d); } }
        P.needsUpdate = true; wave.material.uniforms.uA.value = 0.85 * smooth(0, 0.08, u) * (1 - u) ** 0.7; wave.material.uniforms.uT.value = G.t;
      }
    }
    if (!chips || !chips.visible) return; let any = false;
    bits.forEach((b, i) => { if (b.t > 0) { any = true; b.t -= dt; b.v.y -= 16 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.g) { b.p.y = b.g; b.v.set(b.v.x * 0.4, Math.abs(b.v.y) * 0.25, b.v.z * 0.4); b.w *= 0.5; } b.a += b.w * dt; } chips.setMatrixAt(i, _m.compose(b.p, _q.setFromAxisAngle(b.ax, b.a), _s.setScalar(b.t > 0 ? b.s * Math.min(1, b.t * 4) : 0.0001))); });
    chips.instanceMatrix.needsUpdate = true; if (!any) chips.visible = false;
  },
  clear() { for (const f of [...seen.keys()]) this.off(f); W = null; if (wave) wave.visible = false; if (chips) { chips.visible = false; for (const b of bits) b.t = 0; } },
};
