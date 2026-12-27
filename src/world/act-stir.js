/* global THREE */
// The great gate stirs (Session 3799; docs/story/act-one-order.md, step 4): the first act's hinge. As you come up out of the ring fort's
// cellar the writing on the great gate burns. On the first act's links alone; asked for by world/act-gate.js the first time it is wanted.
//
// WHAT IS SEEN, and from where. The gate faces south, and from the ring fort, 950 m to its west, a shoulder of land hides all of it but
// its top. So its writing does not stay on the stone: it goes up out of the gate's mouth in rings, over the cliff's top and into the sky
// (`rings`), which is seen from the whole vale. From the gate a front of light runs out over the land at the speed of a sound (`uStir`,
// render/shared.js, asked by everything that has the haze on it), and the low note (`gate_note`, core/audio.js) is heard as it reaches
// you, from that side. Nothing turns the view.
//
// WHEN. `stage` is what the act says (`stirring`, game/act-one.js): 2 from the cellar until Edna has written her account, and it goes on
// breaking out again; 1 from then to the end of the act: low rings, the writing on the stone a little brighter than it was; 0, nothing.
import { G, say } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { glowMaterial, glowMesher, glowMesh, GLOW } from './glow.js';
import { SITES, FOLK, HOUSES } from './layout.js';
import { heightAt } from './land.js';
import { smooth } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { RATH } from './rath.js';
import { farmAt } from './farmstead.js';
import { count, flag } from '../game/state.js';
import { stage } from '../game/quests.js';
import { acting, TONGS, SPINE, Steps } from '../game/act-one.js';
import { addSpot } from '../game/play.js';
import { IRON_AT } from './act-gate.js';
import { Zones } from './collide.js';

const X = SITES.gate.x, Z = -441, SPEED = 340, V3 = THREE.Vector3, _a = new V3();
/* the rings: how many, from what height to what height they climb and how fast (metres a second), how wide at the foot and at the top, how
   tall a band of writing at each, how many signs round it */
const RISE = { n: 9, y0: 14, y1: 560, up: 7, r0: 27, r1: 96, h0: 15, h1: 27, signs: 20 };
/* how long after one breaking out the next comes, and how strong each is: the first is the great one */
const AGAIN = [26, 34, 46, 60], STRONG = [1, 0.75, 0.6, 0.5];

let col = null, stone = null, was = null, st = { n: 0, t: 1e9, heard: true, k: 0, next: 0, stage: 0, dim: 0 };

function rings() {
  const N = 64, C = [], I = [], Q = [], at = (k, i, v) => { const n = C.length / 4; C.push(i / N, v, k, 0); Q.push(0, 0, 0); return n; };
  for (let k = 0; k < RISE.n; k++) for (let i = 0; i < N; i++) { const a = at(k, i, 0), b = at(k, i + 1, 0), c = at(k, i + 1, 1), d = at(k, i, 1); I.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('ring', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
  const c = GLOW.wind, F = (v) => v.toFixed(1), un = { ...U, uK: { value: 0 }, uLow: { value: 0 }, uFlash: { value: 0 }, uC: { value: new V3(...c) } }, opt = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: un };
  const m = new THREE.ShaderMaterial({ ...opt,
    vertexShader: /* glsl */`uniform float uTime; attribute vec4 ring; varying vec3 vQ; varying float vUp; varying float vSide;
      void main(){
        float t = ring.z / ${F(RISE.n)} + uTime * ${F(RISE.up)} / ${F(RISE.y1 - RISE.y0)}, u = fract(t), id = ring.z + floor(t) * 7.0;
        /* quicker the higher it is, and wider: it is let go of */
        float y = ${F(RISE.y0)} + ${F(RISE.y1 - RISE.y0)} * u * (0.62 + 0.38 * u), r = mix(${F(RISE.r0)}, ${F(RISE.r1)}, u * u * 0.6 + u * 0.4), h = mix(${F(RISE.h0)}, ${F(RISE.h1)}, u);
        float dir = mod(ring.z, 2.0) < 0.5 ? 1.0 : -1.0, a = (ring.x + dir * uTime * 0.007 + ring.z * 0.13) * 6.2831853;
        vec2 o = vec2(cos(a), sin(a)); float lean = (0.05 + 0.16 * u) * sin(a + ring.z * 2.4 + uTime * 0.05);
        vec4 w = modelMatrix * vec4(o.x * r, y + ring.y * h + lean * r, o.y * r, 1.0);
        vQ = vec3(ring.x * ${F(RISE.signs)}, ring.y, id); vUp = u; vec2 V = normalize(w.xz - cameraPosition.xz); vSide = abs(dot(o, V)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform sampler2D noiseTex; uniform float uK; uniform float uLow; uniform float uFlash; uniform vec3 uC; varying vec3 vQ; varying float vUp; varying float vSide;
      void main(){
        vec2 c = vec2(floor(vQ.x), vQ.z), p = vec2(fract(vQ.x), vQ.y);
        float r = texture2D(noiseTex, c * 0.137 + 0.03).r, r2 = texture2D(noiseTex, c * 0.071 + 0.5).g, r3 = texture2D(noiseTex, c * 0.093 + 0.21).b;
        /* a sign: one upright stroke, and two or three laid across it at heights and slants of its own */
        float up = smoothstep(0.11, 0.05, abs(p.x - 0.5 - (r - 0.5) * 0.3)) * smoothstep(0.1, 0.13, p.y) * smoothstep(0.9, 0.87, p.y), b = 0.0;
        for (int i = 0; i < 3; i++) { float h = fract(r * 5.3 + float(i) * (0.27 + 0.2 * r2)), s = fract(r3 * 7.1 + float(i) * 0.41); b = max(b, smoothstep(0.06, 0.03, abs(p.y - 0.17 - 0.66 * h - (p.x - 0.5) * (s - 0.5) * 0.8)) * smoothstep(0.1 + 0.25 * s, 0.14 + 0.25 * s, p.x) * smoothstep(0.66 + 0.24 * r2, 0.62 + 0.24 * r2, p.x)); }
        float sign = max(up, b), line = smoothstep(0.05, 0.01, abs(p.y - 0.03)) + smoothstep(0.05, 0.01, abs(p.y - 0.97));
        float body = 0.05 + 0.1 * (1.0 - abs(p.y * 2.0 - 1.0));   /* the air about the writing holds a little of its light */
        float high = mix(0.1, 1.0, uK), fade = smoothstep(high, high * 0.45, vUp) * smoothstep(0.0, 0.05, vUp);
        gl_FragColor = vec4(uC * (sign * 2.2 + line * 0.6 + body) * (0.4 + 0.6 * vSide) * fade * (uLow + uK * (0.8 + 1.6 * uFlash)), 1.0);
      }` });
  /* the light they go up through: a soft shaft, always turned to the eye, and wider and thinner the higher it goes */
  const s = new THREE.PlaneGeometry(1, 1, 1, 24), sm = new THREE.ShaderMaterial({ ...opt,
    vertexShader: `varying vec2 vS; void main(){ vS = vec2(position.x * 2.0, position.y + 0.5); vec4 w = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 V = normalize(w.xz - cameraPosition.xz); float r = mix(105.0, 230.0, vS.y); w.xz += vec2(-V.y, V.x) * vS.x * r; w.y += -30.0 + 760.0 * vS.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform sampler2D noiseTex; uniform float uTime; uniform float uK; uniform float uLow; uniform float uFlash; uniform vec3 uC; varying vec2 vS;
      void main(){ float x = abs(vS.x), core = exp(-x * x * 26.0), wide = exp(-x * x * 5.0) * smoothstep(1.0, 0.7, x), st = texture2D(noiseTex, vec2(vS.x * 0.9, vS.y * 1.6 - uTime * 0.05)).r;
        float high = mix(0.16, 1.0, uK), f = smoothstep(high, 0.0, vS.y); gl_FragColor = vec4(uC * (core * (0.1 + 0.3 * st * st) + wide * 0.07) * f * f * (uLow * 0.8 + uK * (0.8 + 2.4 * uFlash)), 1.0); }` });
  const out = new THREE.Group(); out.name = 'act:stir'; out.position.set(X, 0, Z); out.visible = false; out.userData.u = un;
  for (const [G3, M] of [[s, sm], [g, m]]) { const o = new THREE.Mesh(G3, M); o.frustumCulled = false; o.renderOrder = 6; o.castShadow = false; out.add(o); } G.scene.add(out); return out;
}
/* the writing cut in the gate's own stone, which is a material of its own while this goes on */
function own(on) {
  if (!stone) { stone = G.scene.getObjectByName('gate:glow'); if (stone && stone.parent && stone.parent.name === 'oldgate') stone = null; if (!stone) return; was = stone.material; }
  stone.material = on ? glowMaterial('wind', 'stir') : was;
}

/* ---- the village in the street: where each stands to look, clear of the well and the stalls, and who points. Anyone not here looks from
   where they are */
const STREET = { bram: [-25.6, 136.4], mira: [-37.4, 163.2], barnaby: [-52.2, 150.6], oswin: [-60.5, 157.2], sera: [-31.2, 146.4], nessa: [-47.6, 163.6], finn: [-43.2, 147.2] }, POINTS = { finn: 1, tom: 1 };
const LOOK = new V3(X, 150, Z);
const point = (P) => { P.rw = 1; P.rh.set(0.2, 1.62, -0.56); P.rd.set(0, 0.35, -1); P.head = 0.16; };
let out = null;
function street(on) {
  if (on === !!out) return;
  if (!on) { for (const o of out) { o.f.put = o.put; o.f.watch = null; o.f.points = null; Object.assign(o.f.home, o.home); } out = null; return; }
  out = [];
  for (const f of G.folk) {
    if (!FOLK[f.id] || f.apart || /^(captain|guard)/.test(f.id)) continue; const q = STREET[f.id]; out.push({ f, put: f.put || null, home: { ...f.home } });
    const x = q ? q[0] : f.home.x, z = q ? q[1] : f.home.z, yaw = Math.atan2(-(X - x), -(Z - z)); f.home.x = x; f.home.z = z; f.put = { x, z, yaw }; f.home.yaw = yaw; f.watch = LOOK; f.points = POINTS[f.id] ? point : null;
    if (q) f.pos.y = Zones.vale.groundAt(x, z, heightAt(x, z) + 1.2);
  }
}

export const Stir = {
  get st() { return st; },
  /* break out now */
  burst(k = 1) { st.t = 0; st.k = k; st.heard = false; },
  tick(dt, k0) {
    errands(dt); const now = k0, here = now > 0 && G.zone === 'vale'; street(now === 2 && G.zone === 'vale' && !G.burned);
    if (!here) { if (col) col.visible = false; U.uStir.value.w = 0; U.uStirNear.value = 0; if (stone && stone.material !== was) own(false); st.dim = 0; st.stage = now; return; }
    col = col || rings(); col.visible = true; if (!stone || stone.material === was) own(true);
    if (now === 2) {
      if (st.stage !== 2) { st.n = 0; st.next = 0; }
      if ((st.next -= dt) <= 0) { const i = Math.min(st.n++, STRONG.length - 1); st.next = AGAIN[i]; this.burst(STRONG[i]); }
    }
    st.stage = now; st.t += dt;
    const p = G.player.pos, d = Math.hypot(p.x - X, p.z - Z), t = st.t, up = Math.min(1, t / 0.9), flash = st.k * up * Math.exp(-Math.max(0, t - 1) / 5);
    /* heard as the light goes by you */
    if (!st.heard && t * SPEED > d) { st.heard = true; const s = 22 / (d || 1); say('gate_note', _a.set(p.x + (X - p.x) * s, p.y + 6, p.z + (Z - p.z) * s), 0.5 + 1.2 * st.k); G.cam.shake?.(0.1 * st.k); }
    const u = col.userData.u, want = now === 2 ? 0.55 : 0; u.uFlash.value = flash; u.uK.value += (want + 0.45 * flash - u.uK.value) * Math.min(1, dt * 1.4); u.uLow.value = 0.16;
    U.uStir.value.set(X, Z, t * SPEED, t < 7 ? st.k * 1.25 * Math.min(1, t * 2) * Math.max(0, 1 - t / 7) : 0); U.uStirNear.value = now === 2 ? 0.45 + 0.9 * flash : 0.14;
    /* the day goes out of the valley as it breaks out, and comes back most of the way: while it burns the light is that of an hour with no sun in it */
    st.dim += ((now === 2 ? Math.min(1, 0.42 + 0.75 * st.k * smooth(0, 1.2, t) * smooth(13, 6, t)) : 0) - st.dim) * Math.min(1, dt * 1.6);
    const c = GLOW.wind, m = stone && stone.material.userData.col, k = now === 2 ? 2.6 + 5 * flash : 1.35; if (m) m.set(c[0] * k, c[1] * k, c[2] * k);
  },
  /* after the sky is worked out, each frame (main.js, by `G.act.sky`): the day dimmed, and colder. By night there is little to take */
  sky() {
    const k = st.dim; if (k < 0.01 || G.zone !== 'vale') return; const s = G.sky, m = s.mat.uniforms, day = 1 - (s.night || 0), q = 1 - 0.74 * k * day;
    for (const [n, r, g, b] of [['uZenith', 0.9, 0.96, 1.12], ['uHorizon', 0.92, 0.98, 1.1], ['uCloudLit', 0.92, 0.97, 1.08], ['uCloudDark', 0.92, 0.97, 1.08], ['uGlow', 0.8, 0.9, 1.1]]) { const c = m[n].value; c.r *= q * r; c.g *= q * g; c.b *= q * b; }
    m.uSunDisc.value *= 1 - 0.85 * k * day; s.sun.intensity *= 1 - 0.8 * k * day; s.hemi.intensity *= 1 - 0.5 * k * day; const f = U.uFogColor.value, h = U.uFogSun.value; f.r *= q * 0.94; f.g *= q; f.b *= q * 1.08; h.multiplyScalar(q); U.uSunColor.value.copy(s.sun.color).multiplyScalar(s.sun.intensity);
  },
};

// ---- what the first errands find (Session 3799): Bram's iron in the farm's barn, and the marks in the floor of the ring fort's cellar.
// Here and not with the farm or the fort, because an ordinary game has neither
let iron = null, marks = null, spots = false, hung = null;
/* a smith's tongs, lying open on the barn's floor: two long reins that cross at the rivet, and the short jaws past it */
function lay() {
  const M = new Mesher(3799), [x, z] = farmAt(...IRON_AT), y = heightAt(x, z) + 0.045, W = 1.15, K = 1.45 /* (a forge's long pair, and big enough to be seen from the door) */;
  const rod = (u, v, a, l, w, h, up = 0) => { const c = Math.cos(W), s = Math.sin(W); M.box(x + (c * u + s * v) * K, y + up * K, z - (s * u - c * v) * K, l * K, h * K, w * K, W + a, 0.95); };
  for (const s of [-1, 1]) { const h = s * 0.012; M.ink(s > 0 ? 0x8d9098 : 0x9a968e, SURF.plain, 0.1); rod(-0.2, s * 0.045, s * 0.17, 0.25, 0.013, 0.012, h); M.ink(0xc6c2b8, SURF.plain, 0.06); rod(-0.41, s * 0.085, s * 0.12, 0.055, 0.014, 0.013, h);   /* the grips, worn bright */
    M.ink(0x7f828a, SURF.plain, 0.1); rod(0.1, -s * 0.03, s * -0.3, 0.06, 0.018, 0.015, h); rod(0.2, -s * 0.03, s * 0.12, 0.06, 0.02, 0.016, h); }
  M.ink(0xd0ccc0, SURF.plain, 0).drum(x, y + 0.03, z, 0.032, 0.026, 0.03, 8, true);
  const m = M.mesh('act:tongs'); G.scene.add(m); return { m, x, z };
}
/* the marks: a ring of signs, each an upright stroke with two or three across it, cut through the dirt and the flags alike to white stone, a line round
   them on either side, and the dust of the cutting swept to one side and left */
function cuts() {
  const C = RATH.chamber, F = RATH.F - RATH.deep, M = glowMesher(3800), cx = C.x - 0.55, cz = C.z, R = 1.28, n = 17, rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  M.glow(1, false, 1); const bar = (u, v, a, len, w = 0.013) => { const ca = Math.cos(a), sa = Math.sin(a); return [cx + sa * (R + v) + ca * u, cz + ca * (R + v) - sa * u, len, w]; };
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; { const [x, z, l, w] = bar((rnd(i, 1) - 0.5) * 0.07, 0, a, 0.17); M.box(x, F + 0.021, z, w, 0.019, l, a, 1.1); }
    const k = 2 + (rnd(i, 2) > 0.5); for (let j = 0; j < k; j++) { const [x, z, l, w] = bar((rnd(i, j + 3) - 0.5) * 0.08, -0.11 + 0.24 * rnd(i, j + 6), a, 0.05 + 0.06 * rnd(i, j + 9)); M.box(x, F + 0.021, z, l, 0.019, w, a + (rnd(i, j + 12) - 0.5) * 0.9, 1.1); }
  }
  for (const r of [R - 0.25, R + 0.25]) for (let i = 0; i < 40; i++) { if (rnd(i, r * 9) < 0.05) continue; const a = (i + 0.5) / 40 * Math.PI * 2; M.box(cx + Math.sin(a) * r, F + 0.021, cz + Math.cos(a) * r, r * Math.PI / 40, 0.019, 0.009, a, 1.05); }
  const D = new Mesher(3801); D.ink(0xb9b3a4, SURF.plain, 0.2); for (let i = 0; i < 26; i++) { const a = 2.6 + 1.1 * rnd(i, 20), r = 0.25 + 0.65 * rnd(i, 21), q = 0.03 + 0.07 * rnd(i, 22); D.box(cx + Math.sin(a) * r, F + 0.036, cz + Math.cos(a) * r, q, 0.003 + 0.006 * rnd(i, 24), q * 0.7, rnd(i, 23) * 6, 1); }
  /* a little light of their own, the gate's: enough to be made out by one whose hands are both on a bow, and no more */
  const m = glowMesh(M, 'act:marks'), c = GLOW.wind; m.material = glowMaterial('wind', 'marks'); m.material.userData.col.set(c[0] * 0.05, c[1] * 0.05, c[2] * 0.05); m.castShadow = false;
  const g = new THREE.Group(); g.add(m, D.mesh('act:dust')); g.children[1].castShadow = false; G.scene.add(g); return g;
}
/* the same pair on its nail again, on the forge's front wall, where Bram hangs it as he pays you: it swings until it has done (`swung`, seconds) */
const NAIL = { u: -1.55, v: -0.22, y: 1.95, for: 7 };
function hang() {
  const h = HOUSES.find((o) => o.kind === 'forge'), M = new Mesher(3801), c = Math.cos(h.yaw), s = Math.sin(h.yaw), v = -h.d / 2 + NAIL.v;
  M.ink(0x5b5d63, SURF.plain, 0).box(0, 0, 0.05, 0.012, 0.012, 0.09);
  for (const k of [-1, 1]) {   /* jaws up over the nail, the two long reins hanging and a little apart */
    M.ink(k > 0 ? 0x8d9098 : 0x9a968e, SURF.plain, 0.1); for (let i = 0; i < 6; i++) M.box(k * (0.014 + i * 0.011), -0.16 - i * 0.085, k * 0.012, 0.013, 0.045, 0.012);
    M.ink(0xc6c2b8, SURF.plain, 0.06).box(k * 0.082, -0.67, k * 0.012, 0.014, 0.05, 0.014);
    M.ink(0x7f828a, SURF.plain, 0.1).box(k * 0.03, -0.06, k * 0.012, 0.017, 0.045, 0.015).box(k * 0.022, 0.01, k * 0.012, 0.016, 0.035, 0.015); }
  M.ink(0xd0ccc0, SURF.plain, 0).box(0, -0.115, 0, 0.02, 0.02, 0.03);
  const m = M.mesh('act:tongs-hung'), x = h.x + NAIL.u * c + v * s, z = h.z - NAIL.u * s + v * c; m.position.set(x, heightAt(h.x, h.z) + NAIL.y, z); m.rotation.order = 'YXZ'; m.rotation.y = h.yaw; m.matrixAutoUpdate = true; G.scene.add(m); return { m, was: null, t: 1e9 };
}
function swing(on, dt) {
  if (on && !hung) hung = hang(); if (!hung) return;
  const up = !!on && stage(SPINE.bram) >= 100 && !flag('burned'); if (up && hung.was === false && G.started) { hung.t = 0; say('anvil', hung.m.position, 0.25); } hung.was = !!on ? up : null;
  hung.m.visible = up; hung.t += dt; hung.m.rotation.z = hung.t < NAIL.for ? 0.42 * Math.exp(-hung.t / 2) * Math.cos(hung.t * 5.2) : 0;
}
const lies = () => acting() && !count(TONGS) && (stage(SPINE.bram) === 10 || stage(SPINE.bram) === 15);
export function errands(dt = 0) {
  const on = acting() && G.zone === 'vale' && G.built; if (on && !iron) { iron = lay(); marks = cuts(); }
  if (iron) { iron.m.visible = !!on && (lies() || stage(SPINE.bram) < 10); marks.visible = !!on; }
  swing(on, dt); if (!on || spots) return; spots = true;
  addSpot({ id: 'act:tongs', zone: 'vale', x: iron.x, z: iron.z, r: 1.9, label: 'Take the tongs', when: lies, act: () => { say('pickup', G.player.pos); Steps.tongs(); } });
  addSpot({ id: 'act:marks', zone: 'vale', x: RATH.chamber.x - 0.55, z: RATH.chamber.z, y: RATH.F - RATH.deep, r: 2.0, label: 'Look at the marks', when: () => acting() && stage(SPINE.marks) === 10, act: () => { say('ui_page'); G.emit('note', 'Marks, cut in the floor. They are not letters. The edges are still white.'); Steps.marksSeen(); } });
}
