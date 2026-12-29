/* global THREE */
/* WITHIN WATER'S GREAT GATE (Session 3960; docs/design/the-seal.md). Michael, 28 Dec 2026, of the Wind gate's seal: "Yes, all six. Each with its own element." The gate at the foot of the Vault
   opens by itself when its creature dies (ironhaven-greatgate-wake.js), and one walks into the water that stands in it. This is where one comes out: a round chamber under some other water,
   and in it the seal the gate was built to house. What is done at it, and the moment, are game/sealmoment.js, as at the wind's; this is the place, and `WATER`, the kit that makes the moment water's.

     the place   a platform with the seal at its back, a causeway to it from the door, and about both a basin that is dry
     the wheel   mended, it fills, ring by ring from the innermost, each from its foot up both sides, and spills; the basin fills, and stays full. Taken from, it hangs dry and dark
     the bowls   four about the platform, dry. What the gate gives (The Spring, game/gatecast.js) fills whichever it is near, and each sings
     the slab    he has been here, and comes (Session 4083; game/gatetalk.js). A piece of his own black stone stands at the edge of the way, its writing turned to one who is leaving, and says what he made of what you did at the wind's
     the way out into the door's water again. If the seal has been answered the tide takes you home, as it always did here

   One origin of its own: the seal at z -14, north, as the wind's is north of whoever comes to it. The floor is 0, the basin's bed `DEEP` under it, with sides that can be walked up anywhere. */
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { enterZone } from '../game/play.js';
import { Sealing, views, SPLITS, FRONT } from '../game/sealmoment.js';
import { GATES, gateOf, setGate } from '../game/sealgates.js';
import { metBefore } from '../game/gatetalk.js';
import { U, HEAD, FOG, lambert } from '../render/shared.js';
import { Zones } from './collide.js';
import { GLOWS } from './cavedark.js';
import { GLOW } from './glow.js';
import { makeSeal } from './gateseal.js';
import { Cut } from './oldstone.js';
import { Stone, Script, BELL_U } from './ironhaven-greatgate-stone.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { letGo } from './ironhaven-greatgate-wake.js';
import { T } from './ironhaven-vault-plan.js';
import { VAULT } from './ironhaven-outside-vault.js';
import { cityY } from './ironhaven.js';

export const ID = 'iron-heart', AT = { x: 0, z: -14, floor: 0, foot: 0 /* (the floor he hangs over, where the seal's own is not on a step) */, heart: 15, hand: 1.42, r: 7.1, stand: 1.28 };
const PI = Math.PI, TAU = PI * 2, R = 26, CZ = -4, PLAT = { z: -11.4, r: 13 }, WAY = 3.4, DOOR = 21.4, DEEP = 1.1, HIGH = 38, ROCK = 300, L3 = GLOW.water;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, rnd = (a = 1) => (Math.random() * 2 - 1) * a, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/* how far off the platform and the causeway a place is */
const off = (x, z) => Math.max(0, Math.min(Math.hypot(x, z - PLAT.z) - PLAT.r, z > PLAT.z ? Math.abs(x) - WAY : 1e9));
export const ground = (x, z) => (Math.hypot(x, z - CZ) > R - 0.5 && !(Math.abs(x) < 2.6 && z > 0 && z < DOOR + 1.2) ? ROCK : -DEEP * ramp(off(x, z), 0, 2.4));
const BOWLS = [[-9.6, -5], [9.6, -5], [-9.6, -17.5], [9.6, -17.5]];
const W_U = { uSeal: { value: 0.3 }, uFull: { value: 0 }, uLevel: { value: -2 }, uWave: { value: new THREE.Vector2(-9, 0) }, uFill: { value: 0 }, uSpill: { value: 0 }, uDim: { value: 1 } };
const own = { uTide: { value: -99 }, uMove: { value: 0 }, uRing: { value: 0 }, uCall: { value: new THREE.Vector4(0, 1, 0, 0) }, uFrom: { value: new THREE.Vector3(0, 10, AT.z) } };

/* ---- the stone: laid in courses, wet at its foot, and lit by what the seal gives and by what the water throws up */
function stoneMat() {
  return lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'waterseal-room', uniforms: { ...W_U }, vpars: 'attribute vec3 aU; varying vec3 vU; varying vec3 vWN;', vnormal: 'vU = aU; vWN = normal;',
    fpars: 'varying vec3 vU; varying vec3 vWN; uniform sampler2D noiseTex; uniform float uSeal; uniform float uFull; uniform float uLevel; uniform float uDim;',
    fcolor: `{ vec2 q = vU.xy / vec2(2.6, 1.3); q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = fract(q); float px = max(fwidth(q.x), fwidth(q.y)), w = max(0.022, px), k = clamp(0.03 / w, 0.2, 1.0), tone = texture2D(noiseTex, floor(q) * 0.0731 + 0.37).a;
      float j = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 1.8, f.y) * smoothstep(1.0, 1.0 - w * 1.8, f.y); diffuseColor.rgb *= (0.74 + 0.42 * tone) * mix(1.0 - 0.55 * k, 1.0, j) * (0.8 + 0.36 * texture2D(noiseTex, vU.xy * 0.19).g);
      float wet = smoothstep(0.5, -0.4, vWPos.y - max(uLevel, -1.0) - 0.3 * texture2D(noiseTex, vWPos.xz * 0.2).r); diffuseColor.rgb *= mix(1.0, 0.55, wet); }`,
    flight: `{ vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), d = vec3(0.0, clamp(vWPos.y, 2.0, 18.0), ${AT.z.toFixed(1)}) - vWPos; float l = length(d), face = 0.35 + 0.65 * max(dot(nn, d / max(l, 0.01)), 0.0);
      outgoingLight += diffuseColor.rgb * vec3(${L3.join(', ')}) * uSeal * face * 9.0 / (7.0 + 0.14 * l * l);
      vec2 c = (abs(nn.y) > 0.6 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y * 0.8)) * 0.11; float a = texture2D(noiseTex, c + uTime * vec2(0.012, 0.017)).r, b = texture2D(noiseTex, c * 1.3 - uTime * vec2(0.015, 0.009)).g, net = pow(max(1.0 - abs(a - b) * 5.0, 0.0), 6.0);
      outgoingLight += diffuseColor.rgb * vec3(0.4, 1.0, 0.9) * net * uFull * uDim * exp(-max(vWPos.y - uLevel, 0.0) * 0.09) * 1.5; outgoingLight *= uDim; }`,
  });
}

/* ---- the water, in five places and one shader: 0 the basin, 1 the wheel's, 2 what spills from it, 3 the door's, 4 the wave that goes out over the floor */
const water = (kind) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...W_U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
  vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vP = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${HEAD}\n${FOG}\nuniform sampler2D noiseTex; uniform float uSeal; uniform float uFull; uniform float uFill; uniform float uSpill; uniform float uDim; uniform vec2 uWave; varying vec2 vP; varying vec3 vW;
float tx(vec2 p){ return texture2D(noiseTex, p).g; } float rx(vec2 p){ return texture2D(noiseTex, p).r; }
void main(){ vec3 c = vec3(0.0), G = vec3(${L3.join(', ')}); float a = 0.0;
${[/* the basin: dark, and the light of the wheel and the day lying on it */`
  vec2 p = vW.xz; float n = rx(p * 0.05 + uTime * vec2(0.012, 0.02)), m = tx(p * 0.13 - uTime * vec2(0.02, 0.011)), g = smoothstep(0.52, 0.8, 0.55 * n + 0.55 * m); vec3 V = normalize(cameraPosition - vW); float fr = pow(max(1.0 - max(abs(V.y), 0.0), 0.0), 3.0);
  vec2 d = p - vec2(0.0, ${AT.z.toFixed(1)}); float near = exp(-length(d) * 0.075); c = vec3(0.004, 0.036, 0.042) + G * (0.05 + 0.4 * fr) * (0.3 + 0.9 * near) + G * g * (0.12 + 0.75 * near) * uSeal; a = 0.72 + 0.25 * fr;`,
/* the wheel: ring by ring, from the innermost, and each from its foot */`
  float r = length(vP), side = abs(atan(vP.x, -vP.y)) / 3.14159, i = clamp(floor((r - 1.7) / 1.36), 0.0, 3.0), k = clamp(uFill * 4.0 - i, 0.0, 1.0), lip = k * 1.04 - side + 0.02 * (rx(vP * 0.3 + uTime * 0.2) - 0.5); if (lip < 0.0 || r > 7.0 || r < 1.62) discard;
  float an = atan(vP.y, vP.x), s = tx(vec2(an * 0.8 + uTime * 0.05, r * 0.16 - uTime * 0.09)), t = rx(vec2(an * 1.9 - uTime * 0.11, r * 0.31 + uTime * 0.05)); c = vec3(0.01, 0.09, 0.1) + G * (0.16 + 0.95 * smoothstep(0.42, 0.78, s) + 0.7 * smoothstep(0.6, 0.86, t)) * 0.85 + vec3(0.7, 1.1, 1.0) * exp(-lip * 26.0) * step(k, 0.995) * 1.4; a = 0.8;`,
/* what spills: threads and sheets of it, falling, torn toward the foot */`
  float y = vP.y, s = tx(vec2(vP.x * 0.33, y * 0.035 + uTime * 0.42)), t = rx(vec2(vP.x * 0.9 + 0.3, y * 0.06 + uTime * 0.7)), fall = smoothstep(uSpill * 17.0, uSpill * 17.0 - 1.6, vP.y), k = smoothstep(0.42, 0.72, s) * 0.75 + smoothstep(0.55, 0.85, t) * 0.6; a = fall * clamp(k, 0.0, 1.0) * 0.6; c = (G * 0.62 + 0.14) * a * (0.55 + 0.6 * exp(-vW.y * 0.8)) * 1.5;`,
/* the door's: it stands, and goes upward */`
  float s = tx(vec2(vP.x * 0.07, vP.y * 0.012 - uTime * 0.06)), t = rx(vec2(vP.x * 0.19, vP.y * 0.02 - uTime * 0.15)), e = exp(-(3.0 - abs(vP.x)) * 2.2) + exp(-vP.y * 0.9); c = vec3(0.004, 0.05, 0.06) + G * (0.10 + 0.5 * smoothstep(0.45, 0.78, s) + 0.35 * smoothstep(0.62, 0.86, t)) + vec3(0.3, 0.8, 0.7) * e * 0.45; a = 1.0;`,
/* the wave: one low front of it over the whole floor, white at its lip */`
  float d = length(vW.xz - vec2(0.0, ${(AT.z + 1).toFixed(1)})), q = uWave.x - d + 0.9 * (rx(vW.xz * 0.12) - 0.5), k = step(0.0, q) * exp(-q * 0.42) * uWave.y; if (k < 0.01) discard; float n = tx(vW.xz * vec2(0.2) - uTime * 0.05); c = (G * (0.35 + 0.7 * smoothstep(0.45, 0.8, n)) + vec3(0.8, 1.1, 1.0) * exp(-q * 3.2)) * k; a = 0.6 * k;`][kind]}
  gl_FragColor = vec4((applyFog(max(c * uDim, 0.0), vW) - applyFog(vec3(0.0), vW) * (1.0 - a)), a); }`,
});

/* ---- the seal, and what is water's own about it */
let mats = null, basin = null, film = null, scripts = [], bowls = [], slab = null, pane = null, spill = null, room = null;
export const WaterSeal = makeSeal(AT, {
  id: 'water', light: L3, ink: [0x7f918b, 0xb9c9be], bed: 0x1b2726, zone: () => Zones[ID], group: () => room, swing: 0.07,
  more(seal, g, stone) {
    const m1 = water(1), m2 = water(2);
    { const q = new THREE.RingGeometry(1.6, 7.05, 72, 1), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); pane = new THREE.Mesh(q, m1); pane.position.z = -0.12; pane.renderOrder = 5; pane.name = 'waterseal:wheel'; g.add(pane); }
    /* it falls from the outer ring's lower half, on both sides, to the floor: behind the spine and the rings, and open in the middle */
    { const pos = [], uv = [], ix = []; for (const s of [-1, 1]) { const n = 14, b = pos.length / 3; for (let i = 0; i <= n; i++) { const a = lerp(0.25, PI / 2, i / n), x = s * Math.sin(a) * 7.05, y = -Math.cos(a) * 7.05; pos.push(x, y, -0.36, x, -AT.heart, -0.5); uv.push(x, 0, x, y + AT.heart); if (i < n) { const k = b + i * 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } } }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); spill = new THREE.Mesh(q, m2); spill.renderOrder = 6; spill.name = 'waterseal:spill'; g.add(spill); }
    /* his slab */
    { const C = new Cut(7), h = new THREE.Group(), dark = stone(true, 0.082); C.ring = 7 + 20 * 14; C.arc(-0.62, 0.62, 0, 1.1, 0.34, 411, { straight: true, worn: 0.03, sign: 0.082, jag: 0.03 }); C.arc(-0.58, 0.52, 1.1, 2.05, 0.3, 412, { straight: true, worn: 0.03, sign: 0.082, jag: 0.16 }); const m = C.mesh('waterseal:slab', dark); m.castShadow = true; h.add(m); h.position.set(SLAB.x, -0.03, SLAB.z); h.rotation.set(0, SLAB.yaw, 0); m.rotation.x = -0.09; room.add(h); slab = h; Zones[ID].box(SLAB.x, SLAB.z, 0.64, 0.24, SLAB.yaw, -1, 2.1); }
  },
  tick(seal) { W_U.uFill.value = clamp(seal.s.free * 1.02); W_U.uSpill.value = damp(W_U.uSpill.value, seal.s.free > 0.97 ? 1 : 0, seal.s.free > 0.97 ? 1.6 : 5, G.dt || 0); pane.visible = seal.s.free > 0.004; spill.visible = W_U.uSpill.value > 0.01; },
});
const SLAB = { x: -2.75, z: -0.2, yaw: PI - 0.4 };   /* at the edge of the way, so that nobody goes by it out of reach, in or out */

/* ---- the four bowls: dry, until the Spring is called near one */
const Bowls = {
  live: false, build() {}, on() {},
  tick(dt) {
    const c = G.gatecast && G.gatecast.live, up = c && c.id === 'spring' && c.t > 0.5 ? c : null;
    for (const b of bowls) { const wet = up && Math.hypot(up.x - b.x, up.z - b.z) < up.r + 1.4; if (wet && !b.on) { b.on = true; b.hold = G.t + 40; say('seal_vane' + b.i, b.top.position); } if (b.on && !wet && G.t > b.hold) b.on = false; b.k = damp(b.k, b.on ? 1 : 0, b.on ? 1.3 : 0.4, dt); b.top.position.y = 0.42 + 0.5 * b.k; b.top.visible = b.k > 0.02; b.ink.material.uniforms.uK.value = 0.12 + 1.5 * b.k; }
  },
};

/* ---- the place built */
function* build(g, zone) {
  room = g; const V = G.rooms['iron-vault']; if (!V.out) V.raise(); yield;   /* (the moment looks into the hall: it is there already for one who has walked here, and not for one who comes by a link) */
  const M = new Stone(3960), W = new Script(), mat = (mats = stoneMat()), at = (a, r, y) => [r * Math.sin(a), y, CZ - r * Math.cos(a)];
  /* the floor, as it is walked on */
  { const uv = (p) => [p[0], p[2]], Q = (A, B, C, E) => M.quad(A, B, C, E, uv(A), uv(B), uv(C), uv(E)), D = [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4], y = (d) => -DEEP * ramp(d, 0, 2.4), n = 96, c = (j, r, h) => { const a = j / n * TAU; return [r * Math.sin(a), h, PLAT.z - r * Math.cos(a)]; };
    /* the platform, the causeway, and the side of each going down to the bed: each drawn whole, and what is uppermost is the ground */
    M.ink(0x73807a); for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) { const r = PLAT.r * i / 6, r1 = PLAT.r * (i + 1) / 6; Q(c(j, r, 0), c(j, r1, 0), c(j + 1, r1, 0), c(j + 1, r, 0)); }
    const z0 = PLAT.z + Math.sqrt(PLAT.r ** 2 - WAY ** 2) - 0.02, z1 = DOOR + 1.2; for (let i = 0; i < 10; i++) { const u = lerp(z0, z1, i / 10), v = lerp(z0, z1, (i + 1) / 10); for (let k = -2; k < 2; k++) Q([k * WAY / 2, 0, u], [k * WAY / 2, 0, v], [(k + 1) * WAY / 2, 0, v], [(k + 1) * WAY / 2, 0, u]); }
    M.ink(0x4a5855); for (let i = 0; i + 1 < D.length; i++) { const d = D[i], e = D[i + 1]; for (let j = 0; j < n; j++) Q(c(j, PLAT.r + d, y(d)), c(j, PLAT.r + e, y(e)), c(j + 1, PLAT.r + e, y(e)), c(j + 1, PLAT.r + d, y(d))); for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const u = lerp(z0 - 1, z1, k / 10), v = lerp(z0 - 1, z1, (k + 1) / 10); Q([s * (WAY + d), y(d), u], [s * (WAY + d), y(d), v], [s * (WAY + e), y(e), v], [s * (WAY + e), y(e), u]); } }
    M.ink(0x3f4c49); for (let j = 0; j < 72; j++) for (let i = 0; i < 6; i++) { const f = (r, k) => { const a = k / 72 * TAU; return [r * Math.sin(a), -DEEP - 0.01, CZ - r * Math.cos(a)]; }, r = (R + 0.3) * i / 6, r1 = (R + 0.3) * (i + 1) / 6; Q(f(r, j), f(r1, j), f(r1, j + 1), f(r, j + 1)); } } yield;
  /* the wall: sixteen tall bays between ribs, and the dome they go up into; and the round of water in its head that the day comes through */
  const N = 16, eye = 7, prof = [[-1.2, R], [2.2, R], [2.6, R - 0.35], [3.3, R - 0.35], [3.7, R], [21, R], [21.5, R - 0.6], [22.8, R - 0.6], [23.2, R - 0.1]]; for (let i = 1; i <= 9; i++) { const a = i / 9 * PI / 2 * 0.86, r = lerp(eye, R, Math.cos(a / 0.86) ** 0.8); prof.push([23.2 + (HIGH - 23.2) * Math.sin(a / 0.86), r]); }
  const gap = (a, y) => Math.abs(Math.sin(a) * R) < 3 && Math.cos(a) < 0 && y < 12;   /* the door */
  { const q = 96; let run = 0; for (let i = 0; i + 1 < prof.length; i++) { const [y0, r0] = prof[i], [y1, r1] = prof[i + 1], len = Math.hypot(y1 - y0, r1 - r0); for (let j = 0; j < q; j++) { const a = j / q * TAU, b = (j + 1) / q * TAU, m = (a + b) / 2; if (gap(m, (y0 + Math.min(y1, 12)) / 2) && y1 < 12.1) continue; M.ink(i > 4 ? 0x55625e : 0x65736e); const lo = gap(m, 5) && y0 < 12 ? 12 : y0; M.quad(at(a, r0, lo), at(b, r0, lo), at(b, r1, y1), at(a, r1, y1), [a * R, run], [b * R, run], [b * R, run + len], [a * R, run + len]); } run += len; } } yield;
  for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, c = Math.cos(a), s = Math.sin(a), f = (u, y, d) => { const r = R - 1.1 + d; return [r * s + u * c, y, CZ - r * c + u * s]; }; M.ink(0x87958e).block(f, -0.6, 0.6, -1.2, 23.4, 0, 1.4); M.ink(0x97a59c).block(f, -0.85, 0.85, -1.2, 1.4, -0.25, 1.4).block(f, -0.85, 0.85, 20.6, 23.4, -0.25, 1.4);
    W.lane3((q, w) => f(w * 0.36, 2 + q, -0.03), 0, 18, 0.36, 0.42, 0.9, { step: 6 }); }
  /* the door's own frame, and the passage behind it */
  { const f = (u, y, d) => [u, y, DOOR - 0.6 + d]; M.ink(0x9aa89f); for (const e of [-1, 1]) M.block(f, e > 0 ? 2.6 : -3.8, e > 0 ? 3.8 : -2.6, -1.2, 12.4, 0, 1.8); M.block(f, -4.2, 4.2, 12, 13.6, -0.2, 1.8); for (const e of [-1, 1]) W.lane3((q, w) => [e * 3.2 + w * 0.34, 0.6 + q, DOOR - 0.64], 0, 11, 0.34, 0.42, 1.1, { step: 4 }); W.lane3((q, w) => [-3.9 + q, 12.8 + w * 0.42, DOOR - 0.84], 0, 7.8, 0.42, 0.46, 1.1, { step: 4 }); }
  /* the writing on the floor: down the causeway, and round the platform */
  { const y = 0.03; for (const e of [-1, 1]) W.lane3((q, w) => [e * 2.6 + w * 0.32, y, DOOR - 1.5 - q], 0, 18.6, 0.32, 0.42, 0.9, { step: 1 }); for (const [r, h] of [[11.6, 0.55], [8.2, 0.4]]) W.lane3((q, w) => { const a = q / r; return [(r + w * h) * Math.sin(a), y, PLAT.z - (r + w * h) * Math.cos(a)]; }, 0, TAU * r, h, 0.46, 0.9, { step: 0.8 }); }
  yield; g.add(M.mesh('waterseal:room', mat)); { const m = W.mesh('waterseal:script', 'hall', 1); Object.assign(m.material.uniforms, own, { uK: { value: 0.3 } }); g.add(m); scripts = [m]; } yield;
  /* the bowls */
  bowls = BOWLS.map(([x, z], i) => { const K = new Stone(3970 + i), Q = new Script(), ring = [[0.45, 0], [0.32, 0.25], [0.4, 0.5], [1.15, 0.86], [1.3, 1.0], [1.16, 1.0], [0.95, 0.8], [0, 0.42]], p = (a, r, y) => [x + r * Math.sin(a), y, z - r * Math.cos(a)]; K.ink(0xa3b0a6); for (let j = 0; j < 20; j++) { const a = j / 20 * TAU, b = (j + 1) / 20 * TAU; for (let k = 0; k + 1 < ring.length; k++) { const [r0, y0] = ring[k], [r1, y1] = ring[k + 1]; K.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1), [a, k * 0.5], [b, k * 0.5], [b, k * 0.5 + 0.5], [a, k * 0.5 + 0.5]); } }
    g.add(K.mesh('waterseal:bowl' + i, mat)); Q.strip((s, w) => p(s / 1.24, 1.24 + w * 0.05, 1.012), 0, TAU * 1.24, 0.05, 0, 1, { step: 0.4 }); Q.lane3((s, w) => p(s / 1.0, 0.88 + w * 0.13, 0.7 + w * 0.05), 0, TAU, 0.14, 0.14, 1, { step: 0.4 }); const ink = Q.mesh('waterseal:bowl-ink' + i, 'hall', 0.12); Object.assign(ink.material.uniforms, own, { uK: { value: 0.12 } }); g.add(ink); zone.circle(x, z, 1.2, -1, 1.0);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28).rotateX(-PI / 2), water(0)); Object.assign(top.material.uniforms, { uSeal: { value: 1.2 }, uDim: { value: 1.3 } }); top.position.set(x, 0.5, z); top.visible = false; top.renderOrder = 5; g.add(top); return { x, z, i, k: 0, on: false, hold: 0, top, ink }; });
  /* the waters */
  const flat = (r, kind, name) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-PI / 2), water(kind)); m.name = name; m.renderOrder = 4; g.add(m); return m; }; basin = flat(R, 0, 'waterseal:basin'); basin.position.set(0, -2, CZ); film = flat(R - 0.3, 4, 'waterseal:wave'); film.position.set(0, 0.07, CZ); film.visible = false;
  { const q = new THREE.PlaneGeometry(5.4, 12.6), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i) + 6.3); const m = new THREE.Mesh(q, water(3)); m.name = 'waterseal:door'; m.position.set(0, 6.0, DOOR + 0.3); g.add(m); const e = new THREE.Mesh(new THREE.CircleGeometry(eye + 0.4, 40).rotateX(PI / 2), water(3)); e.name = 'waterseal:eye'; e.position.set(0, HIGH - 0.05, CZ); g.add(e); }
  return { spots: [{ id: 'iron-heart:slab', x: SLAB.x + Math.sin(SLAB.yaw) * 1.2, z: SLAB.z + Math.cos(SLAB.yaw) * 1.2, y: 0, r: 2.9, label: 'Read the black stone', act: () => { say('seal_glimpse', G.player.pos, 0.4); G.Panels.open('book', { name: 'Cut in the black stone, small and close', text: words() }); } }], glows: [], chests: [] };
}

/* ---- WHAT HE LEFT. Drafts, all three, and short: they say that he was here and what he saw, and nothing of who he is. By what was done at the wind's seal, which he has been to see */
const LEFT = {
  mend: 'You mended the first. It is good work. I have been to look.\n\nI was here before you, and I have changed nothing. I want to see whether you do it twice.',
  take: 'You emptied the first. I stood in it for a while. It was very dark.\n\nI was here before you, and I have changed nothing. It is easier the second time. I ask only that you notice.',
  none: 'I was here before you, and I have changed nothing.\n\nDo as you like with it. I will come and look.',
};
const words = () => LEFT[gateOf('gaoth')] || LEFT.none;

/* ---- the kit (game/sealmoment.js says what each is) */
const D = T.deep, GATE_AT = new THREE.Vector3(T.heart.front, D.y + 6, T.heart.z), lake = [VAULT.x, VAULT.z];
const HALL = { zone: 'iron-vault', why: 'the Vault answers, from its last pool to its roof', at: (k) => [[-44 + 3 * k, 50 + 3 * k, 34], [30, -4, 10], 66] };
const LAND = { zone: 'ironhaven', why: 'the lake, and the gate that stands in it', at: (k) => [[3.6 + 3 * k, cityY(3.6, 100) + 7, 100 - 4 * k], [lake[0], cityY(3.6, 100) + 4, lake[1]], 42] };
const jerk = (k, n = 6) => { const x = clamp(k) * n, i = Math.floor(x); return Math.min(1, (i + ramp(x - i, 0.45, 0.85)) / n); };
const Now = { level: -2, lit: 0.3 };
function show(level, lit, dim) { Now.level = level; Now.lit = lit; W_U.uLevel.value = level; W_U.uSeal.value = lit; W_U.uFull.value = clamp((level + 1.0) / 0.8); W_U.uDim.value = dim; if (basin) { basin.position.y = level; basin.visible = level > -DEEP + 0.03; } for (const m of scripts) m.material.uniforms.uK.value = 0.1 + 0.95 * lit; }
const FULL = -0.14, DRY = -1.3;
export const WATER = {
  gate: GATES.uisce, at: AT, seal: WaterSeal, light: L3, cuts: views(AT, HALL, LAND), land: LAND, lies: 'ironhaven', tries: Bowls, say: { hall: 'vault_bell_great', haul: 'seal_haul', free: 'gate_flood' },
  off() { own.uRing.value = 0; W_U.uWave.value.set(-9, 0); if (film) film.visible = false; },
  rest(how, m, t, dt) {
    const j = dt > 100, to = (a, b, k) => (j ? b : damp(a, b, k, dt)), level = how === 'mend' ? lerp(FULL, -0.7, t) : how === 'take' ? lerp(DRY, -1.0, m) : lerp(DRY, -0.95, m), lit = how === 'mend' ? 1 - 0.75 * t : how === 'take' ? 0.03 + 0.4 * m : 0.32 + 0.4 * m - 0.27 * t;
    show(to(Now.level, level, how && !m && !t ? 0.5 : 2.5), to(Now.lit, lit, 3), 1); own.uRing.value = 0; const w = W_U.uWave.value; if (w.y > 0) { w.x += 13 * dt; w.y = Math.max(0, w.y - dt * 0.35); } if (film) film.visible = w.y > 0.01;
  },
  hall(o, t, mend, dt, out) {
    const u = VAULT_U.uCall.value, stam = 0.6 + 0.4 * Math.sin(t * 23) * Math.sin(t * 7.3);
    if (o.cut === 'hall') {   /* what is written in the Vault: mended, one front of light goes out through it from the gate, and stays; taken, it is hauled in to the gate, and is not there after it */
      const k = clamp((t - FRONT) / 4.4); BELL_U.uFrom.value.copy(GATE_AT); if (mend) { u.set(-30, 0.05 + 0.95 * ramp(k, 0.1, 0.9), 0, 0); VAULT_U.uRing.value = 1 - 0.86 * k; VAULT_U.uDoor.value = 1.6; } else { VAULT_U.uRing.value = 0; u.set(120 * (1 - jerk(k, 7)), 0.02, 1, 0); VAULT_U.uDoor.value = 1 - 0.85 * k; }
    }
    const end = ramp(t, SPLITS + 0.8, SPLITS + 4), w = W_U.uWave.value; let lit = Now.lit, level;
    if (mend) { lit = t < 8.6 ? lerp(0.32, 0.04, out) + 0.5 * ramp(t, 4.6, 7.6) : t < SPLITS ? 0.06 : lerp(0.06, 1.15, end); level = lerp(DRY, FULL, ramp(t, SPLITS + 1.6, 26)); if (o.was === 'mend') level = FULL; }
    else { lit = t < 8.6 ? 0.32 * (1 - 0.8 * out) * stam : t < SPLITS ? 0.05 : lerp(0.3 * stam, 0.03, end); level = o.was === 'mend' ? lerp(FULL, DRY, ramp(t, 4, 21)) : DRY; }
    show(level, lit, 1 - 0.55 * out * (1 - end)); own.uFrom.value.set(0, 10, AT.z); own.uRing.value = mend && t > SPLITS + 0.8 ? clamp(1 - (t - SPLITS - 0.8) / 7) * 0.98 : 0;
    /* a wave goes out from it over the floor and past you, and you stay standing */
    if (mend && t > SPLITS + 1.3 && t < 27.4) { w.x = 9.5 * (t - SPLITS - 1.3); w.y = 1 - ramp(t, SPLITS + 3.6, SPLITS + 5.5); } else w.set(-9, 0); film.visible = w.y > 0.01;
  },
  moved() {},
  front(t, mend, n, F) { if (t > FRONT && t < 13.2 && mend) for (let i = n(260); i--;) { const a = rnd(PI), r = Math.random() * 60; F.glow.emit(r * Math.sin(a), 5 + Math.random() * 30, r * Math.cos(a), 0, 3 + Math.random() * 3, 0, 1.6, 0.09, L3[0], L3[1], L3[2], 1, 0, 0.2); } },
  freed(t, n, F, L) { for (let i = n(360 * ramp(t, SPLITS + 1.4, SPLITS + 2.4)); i--;) { const s = Math.random() < 0.5 ? -1 : 1, x = s * (1.8 + Math.random() * 5.4); F.soft.emit(x, 0.1, AT.z - 0.3 + rnd(0.5), s * Math.random() * 1.6, 1 + Math.random() * 2.8, 0.6 + Math.random() * 2, 1.0, 0.12 + Math.random() * 0.2, 0.5, 0.8, 0.76, 0.4, 6, 0.4, 1.2); if (i % 3 === 0) F.glow.emit(x, Math.random() * 12, AT.z + 0.4, rnd(0.6), -2, 1 + Math.random() * 2, 0.9, 0.045, L[0], L[1], L[2], 1, 5, 0.2); } },
};
Sealing.kits[ID] = WATER;

/* ---- the room */
const FACE = { zone: ID, x: 0, y: 2.5, z: -5, glow: true, r: 0.5, reach: 7, color: [0.62, 0.95, 0.92], dim: 0 };
let going = false, hum = 0, face = 0;
function tick(p, dt) {
  /* the day in here comes from over the door, behind whoever stands before it: while he talks there is a light of the water's on his face (Session 4083) */
  face = damp(face, G.Stranger && G.Stranger.talking ? 1 : 0, 2.2, dt); { const on = face > 0.02, i = GLOWS.indexOf(FACE), h = G.Stranger && G.Stranger.him; if (on !== i >= 0) { if (on) GLOWS.push(FACE); else GLOWS.splice(i, 1); } if (on && h) { const w = Math.hypot(p.pos.x - h.pos.x, p.pos.z - h.pos.z) || 1, a = (p.pos.x - h.pos.x) / w, b = (p.pos.z - h.pos.z) / w; FACE.x = h.pos.x + a * 1.5 - b * 1.1; FACE.z = h.pos.z + b * 1.5 + a * 1.1; FACE.y = h.pos.y + 2.5; } FACE.dim = 0.32 * face; }
  if (G.sound && G.sound.hold) { G.sound.hold('gatehum', 0.25 + 0.6 * Now.lit, 0.6); if (W_U.uSpill.value > 0.1) G.sound.hold('fallwater', 0.32 * W_U.uSpill.value, clamp(1 - Math.hypot(p.pos.x, p.pos.z - AT.z) / 34)); }
  if (going) { if (G.zone === ID && G.control && p.pos.z < DOOR - 2) going = false; return; }
  if (p.pos.z > DOOR - 0.5 && G.control && !p.dead && !Sealing.scene) { going = true; say('gate_touch', p.pos, 0.8); enterZone('iron-vault', { x: 41.5, z: T.heart.z, y: D.y, yaw: PI / 2, name: 'The Vault of the Tide', then: () => { going = false; if (gateOf('uisce')) letGo(p); } }); }
}
export const WATERSEAL_ROOM = {
  id: ID, name: 'Within water’s great gate', within: 'Within water’s great gate',
  get door() { const o = VAULT.out; return { x: o[0], z: o[1], y: VAULT.sill, yaw: o[2] }; }, stand: [0, DOOR - 6.4, 0, 0], wake: [0, DOOR - 6.4, 0, 0], air: 0, doors: () => [],
  step: (x, z, y) => (Now.level > y + 0.04 ? 'step_water' : 'step_stone'), music: () => 'vault-still',
  zone(Z) { Z.ground = ground; Z.solid = 290; Z.land = true; }, roof: (x, z) => (Math.hypot(x, z - CZ) > R - 0.4 ? 11.9 : 23 + (HIGH - 23) * Math.sqrt(Math.max(0, 1 - (Math.hypot(x, z - CZ) / R) ** 2))),
  light: { day: { amb: [0.36, 0.52, 0.55], ambI: 0.75, gnd: [0.07, 0.12, 0.13], fog: [0.012, 0.03, 0.036], fogD: 0.006, key: [0.6, 0.95, 0.98], keyI: 0.95, dir: [0.16, 0.95, 0.3], rim: [0.03, 0.05, 0.05], fill: 0.25 }, night: { amb: [0.28, 0.4, 0.43], ambI: 0.6, gnd: [0.05, 0.1, 0.11], fog: [0.008, 0.02, 0.024], fogD: 0.007, key: [0.4, 0.65, 0.7], keyI: 0.6, dir: [0.16, 0.95, 0.3], rim: [0.03, 0.045, 0.045], fill: 0.28 } },
  plan: [[-18, -22, 18, 14], [-3.4, 14, 3.4, DOOR]], build, tick,
  jumps({ seasoned }) {
    /* the Vault as it is once its creature is dead: the water out, the last pool gone down, the gate open. What was done at the wind's, for what is written there */
    const lake = (wind) => () => { seasoned(); S.w.tide = { in: false, at: -1e9 }; S.w.flags.vault_deep = true; S.w.dead['vault:ice'] = true; if (wind) setGate('gaoth', wind); S.c.spell = null; }, begin = (how) => () => { G.sealAsked = { how, w: S.w }; }, HEART = [0, AT.z + 2.2, 0], met = (how) => ({ setup() { lake()(); metBefore(how, 'gaoth'); setGate('uisce', how); }, open() { if (G.gateGives) G.gateGives('uisce', how); } }), HIM = [0.25, AT.z + 7.9, PI];
    return {
      'gate-water-seal': { name: 'Water’s great gate: the seal', what: 'A test: the floor of the last pool under the lake, the creature dead and the great gate open. Walk into the water that stands in it and you come out where the gate keeps its seal. As at the Wind gate, E mends it and F tears its light out for yourself; let go early and nothing has happened. Read the black stone by the way out. Then walk back into the water, and the tide takes you home. You mended the Wind gate before this.', say: 'Walk into the water. Then up to the seal.', hour: 12, zone: 'iron-vault', at: [38, T.heart.z, -PI / 2], y: D.y, pitch: -0.05, setup: lake('mend') },
      'gate-water-mend': { name: 'Water’s great gate: the seal mended', what: 'A test: the moment water’s great gate gives you its power, from its first second, after mending its seal. About half a minute, and then you are yourself again.', hour: 12, zone: 'iron-heart', at: HEART, y: 0, setup: lake('mend'), open: begin('mend') },
      'gate-water-take': { name: 'Water’s great gate: the seal’s light taken', what: 'A test: the same moment, after tearing the light out of the seal instead. You took the Wind gate’s light before this, and the black stone by the way out says something else for it.', hour: 12, zone: 'iron-heart', at: HEART, y: 0, setup: lake('take'), open: begin('take') },
      /* and who comes after it (Session 4083; game/gatetalk.js, `uisce`) */
      'varek-water-mend': { name: 'Water’s great gate: the stranger, after mending', what: 'A test: straight to the man who is there once you have mended water’s great gate. You mended the Wind gate before it, and he knows. Talk to him, walk past him, or swing at him.', say: 'Talk to the man.', hour: 12, zone: 'iron-heart', at: HIM, y: 0, ...met('mend') },
      'varek-water-take': { name: 'Water’s great gate: the stranger, after taking', what: 'A test: straight to the man who is there once you have torn the light out of water’s great gate. You took the Wind gate’s light before it, and he knows. Talk to him, walk past him, or swing at him.', say: 'Talk to the man.', hour: 12, zone: 'iron-heart', at: HIM, y: 0, ...met('take') },
    };
  },
};
