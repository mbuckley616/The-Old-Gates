/* global THREE */
// The whales' road (Session 4187; docs/regions/the-wide-sea.md, place 5; his A on #3697, 29 Dec 2026): thirty great whales, old and young, going north through the Long Blue. Nothing is fought, won or given.
// The body is actors/whale-body.js, what is heard is actors/whale-sounds.js; here is how they live.
//   THE POD   One place on `ROAD`, by the day and the hour alone, so a save and a friend's game have it where it is. While you are within `SEEN` of it, it is live: it goes on from where it was met, and with you.
//   TRUST     0 to 1. A ship at their pace (half sail) near them raises it in some twenty seconds and one under full sail loses it in six. By it they stand wide of a ship or close in round her (`slots`);
//             while she comes fast, those in her way go down and aside and come up behind her.
//   ONE WHALE its head goes where it is steered and the body follows the head's own path, as a rope does (`follow`), with the tail's beat laid over it. So a roll at the top, a turn and a dive are all one thing.
//   BREATH    some blows at the top, each with its roll, and then down with the tail lifted (`breathe`).
//   THE HAND  one who goes over the side is come to by one of them, which lies still beside them (`befriend`). A hand on it, and it knows (`Touch`).
//   STRUCK    they go, all of them, and the day is marked (`S.w.taken['sea:whales']`), as the isle that dives marks its own.
// Nobody is hit by one. A body's height is held under a lid about a hull and about a swimmer (`lid`), and one who swims into a side is put off it (`keepOff`). Both are last, after all that moves one.
// Places are kept in the world's numbers, heights from the water where they are; what is drawn is in the loaded ones.
import { G } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { Sail, START } from '../game/sail.js';
import { Input } from '../core/input.js';
import { Shots } from '../game/shots.js';
import { addSpot } from '../game/play.js';
import { ik2 } from '../actors/anim.js';
import { angDelta, clamp, damp, lerp, rng, sat, smooth } from '../core/util.js';
import { FOG, HEAD, U } from '../render/shared.js';
import { SHIP } from './ship.js';
import { Swell } from './swell.js';
import { NODES, STEP, Whales as Bodies, girth, turns } from '../actors/whale-body.js';
import * as Heard from '../actors/whale-sounds.js';
import { SAID } from '../game/crew-words.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion, TAU = Math.PI * 2;
/* in the world, south to north: between the stacks and the lighthouse, a thousand metres from anything that stands in the sea */
export const ROAD = [[2650, -7000], [2480, -7900], [2250, -8800], [2120, -9700], [2020, -10600], [1900, -11300]];
/* metres and metres a second. `seen`: nearer than this they are live; `far`: and to here their breath is seen. `own`: their pace when alone */
export const PACE = { own: 2.9, most: 8.2, calm: 8.6, fast: 9.6, seen: 1800, far: 3400 };
const LEN = [0]; for (let i = 1; i < ROAD.length; i++) LEN.push(LEN[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
export const LONG = LEN[LEN.length - 1];
export function onRoad(s, o = {}) { let i = 1; while (i < ROAD.length - 1 && LEN[i] < s) i++; const a = ROAD[i - 1], b = ROAD[i], k = clamp((s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), 0, 1); o.x = lerp(a[0], b[0], k); o.z = lerp(a[1], b[1], k); o.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); return o; }
const nearRoad = (x, z) => { let d = 1e9, s = 0; for (let i = 1; i < ROAD.length; i++) { const a = ROAD[i - 1], b = ROAD[i], dx = b[0] - a[0], dz = b[1] - a[1], k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), q = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); if (q < d) { d = q; s = lerp(LEN[i - 1], LEN[i], k); } } return s; };
/* where they are on it at an hour: a start of the day's own, and their own pace since midnight */
export const hourPlace = (day, hour, seed) => (rng(`sea:whales:${seed || 0}:${day}`)() * LONG + hour / 24 * ((G.sky && G.sky.dayLength) || 2400) * PACE.own) % LONG;

/* ---------------- who they are: the same thirty always ---------------- */
function kin() {
  const R = rng('sea:whales:kin'), out = [], add = (o) => { o.id = 'sea:whale:' + out.length; o.i = out.length; o.seed = R(); out.push(o); return o; };
  for (let i = 0; i < 6; i++) { const m = add({ kind: 'mother', size: R.range(0.93, 1.02), scars: R.range(0.25, 0.55), pale: R.range(0.2, 0.5) }); add({ kind: 'calf', of: m, size: R.range(0.39, 0.5), scars: R.range(0, 0.06), pale: R.range(0.05, 0.3) }); }
  for (let i = 0; i < 6; i++) add({ kind: 'old', size: R.range(1.03, 1.12), scars: R.range(0.75, 1), pale: R.range(0.5, 0.95) });
  for (let i = 0; i < 12; i++) add({ kind: 'grown', size: R.range(0.68, 0.98), scars: R.range(0.1, 0.6), pale: R.range(0.05, 0.6) });
  /* their places about the middle, to the right and behind, in three files on either hand: close in, and wide. Mothers are in the inner two, the old ones first and last */
  const S_ = []; for (const s of [1, -1]) for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) S_.push({ s, c, r, jx: R.range(-2.5, 2.5), jz: R.range(-7, 7) });
  const want = (o, q) => (o.kind === 'mother' ? q.c * 2 + Math.abs(q.r - 1.5) : o.kind === 'old' ? 4 - Math.abs(q.r - 1.5) * 2 + R() : 2) + R() * 1.5;
  for (const o of out) { if (o.of) continue; let b = 0, n = 1e9; S_.forEach((q, i) => { const w = want(o, q); if (w < n) { n = w; b = i; } }); o.slot = S_.splice(b, 1)[0]; }
  return out;
}
/* ---------------- the breath ----------------
   one draw for all there are: a sheet that stands up to the eye, shot up in a third of a second and let hang and drift */
const JETS = 48, LIFE = 4.6;
function jetMesh() {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  for (const n of ['aAt', 'aHow']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(JETS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0;
  const uni = {}; for (const k of ['noiseTex', 'uTime', 'uNight', 'uSunDir', 'uSunColor', 'uSkyColor', 'uFogColor', 'uFogSun', 'uFogDensity', 'uFogHeight', 'uFogFlat']) uni[k] = U[k];
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uni, vertexShader: /* glsl */`
attribute vec4 aAt, aHow; varying vec2 vQ; varying vec3 vW; varying vec4 vH;
void main(){ vQ = uv; vH = aHow; float age = aHow.x, t = age * ${LIFE.toFixed(1)}; vec3 f = normalize(vec3(cameraPosition.x - aAt.x, 0.0, cameraPosition.z - aAt.z));
  float up = 1.0 - exp(-t * 5.5), tall = aHow.y * 7.4 * up * (1.0 + 0.12 * age), wide = aHow.y * (2.4 + 5.4 * age) * (0.4 + 0.6 * up);
  vec3 w = aAt.xyz + vec3(f.z, 0.0, -f.x) * position.x * wide + vec3(0.0, position.y * tall - age * age * aHow.y * 1.6, 0.0) + vec3(1.3, 0.0, 1.0) * t * (0.25 + 0.75 * position.y) * 0.9;
  vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`, fragmentShader: /* glsl */`${HEAD}${FOG}
uniform sampler2D noiseTex; varying vec2 vQ; varying vec3 vW; varying vec4 vH;
void main(){ float age = vH.x, x = vQ.x * 2.0 - 1.0, y = vQ.y; vec2 o = vec2(vH.z * 7.3, vH.z * 3.1);
  float n = texture2D(noiseTex, o + vec2(x * 0.16, y * 0.3 - age * 0.34)).r, m = texture2D(noiseTex, o.yx + vec2(x * 0.47, y * 0.62 - age * 0.5)).g, puff = n * 0.62 + m * 0.38;
  /* two throats, a little apart, that are one cloud by the top; the foot of it is the first to go */
  float mid = 0.2 * pow(y, 0.9), w = 0.1 + 0.52 * pow(y, 0.75), d = min(abs(x - mid), abs(x + mid)) + (puff - 0.5) * (0.35 + 0.5 * y);
  float a = smoothstep(w, w * 0.15, d) * smoothstep(1.0, 0.55, y + (n - 0.5) * 0.5) * smoothstep(age * 1.15 - 0.3, age * 1.15 + 0.25, y + 0.12); a *= (0.5 + 0.9 * puff) * pow(max(1.0 - age, 0.0), 1.25) * vH.w; a *= smoothstep(1.0, 0.82, abs(x));
  if (a < 0.006) discard; vec3 V = normalize(vW - cameraPosition); float back = pow(max(dot(V, normalize(uSunDir)), 0.0), 6.0);
  vec3 c = vec3(0.95) * (uSkyColor * 0.95 + uSunColor * (0.22 + 0.5 * back) + 0.03); gl_FragColor = vec4(mix(applyFog(c, vW), c, 0.4), min(a * 0.95, 0.93)); }` }));
  m.name = 'sea:whales:breath'; m.frustumCulled = false; m.renderOrder = 6; return m;
}

/* ---------------- one of them ---------------- */
const _P = new Float32Array(NODES * 3), _W = new Float32Array(NODES), _H = new Float32Array(NODES), _a = new V3(), _b = new V3(), _c = new V3(), _n = new V3(), _q = new QT(), _i = new QT(), _m = new THREE.Matrix4(), rnd = (r) => (Math.random() - 0.5) * 2 * r;
const SEG = Array.from({ length: NODES }, (_, i) => { const g = girth(i * STEP); return [g.w, g.top, g.bot]; });
class Whale {
  constructor(k) {
    Object.assign(this, k); this.R = rng(k.id + ':ways'); this.N = new Float64Array(NODES * 3); this.P = new Float32Array(NODES * 3); this.Q = new Float32Array(NODES * 4); this.W = new Float32Array(NODES); this.rolls = new Float32Array(NODES); this.low = new Float32Array(NODES);
    this.step = STEP * this.size; this.far = 1e9; this.o = { size: this.size, pale: this.pale, scars: this.scars, seed: this.seed, fins: [-0.25, 0.35, -0.25, 0.35], fluke: 0, look: [0, 0], lid: 0.12 }; this.lidTo = 0.12; this.lean = 0; this.shy = 0; this.rise = 0; this.fold = [0, 0]; this.ring = 62;
    this.ph = this.R() * TAU; this.put(0, 0, 0, -6);
  }
  /* set down, straight, heading `yaw`, somewhere in the round of its breathing */
  put(x, z, yaw, y) {
    Object.assign(this, { x, z, y, yaw, v: PACE.own, vy: 0, pitch: 0, roll: 0, rollTo: 0, spin: 0, tail: 0, turn: 0 }); const s = this.step;
    for (let i = 0; i < NODES; i++) { this.N[i * 3] = x + Math.sin(yaw) * s * i; this.N[i * 3 + 1] = y; this.N[i * 3 + 2] = z + Math.cos(yaw) * s * i; } this.rolls.fill(0); this.low.fill(-1); this.laid = true;
    const r = this.R(); this.cy = r < 0.6 ? 'up' : 'down'; this.blows = 1 + Math.floor(this.R() * 4); this.t = this.R() * (this.cy === 'up' ? 9 : 25); this.long = this.cy === 'up' ? this.R.range(9, 13) : this.R.range(25, 50); this.deep = this.R.range(8, 15); this.blew = false; this.fresh = true;
  }
  /* how deep its middle wants to be, and the blow at the top of it */
  breathe(dt, pod) {
    const z = this.size, still = this.friend && this.friend.k === 'lie'; this.t += dt; if (this.cy === 'up' && this.y < -4.4 * z) this.t = Math.min(this.t, 0.16 * this.long);   /* (not before it is there) */
    if (this.cy === 'up') {
      const u = this.t / this.long, top = Math.exp(-(((u - 0.45) / 0.17) ** 2));
      if (!this.blew && u > 0.43) { this.blew = true; if (this.y > -1.5 * z - 0.5) pod.blow(this); }
      if (u >= 1) { this.t = 0; this.blew = false; this.long = this.R.range(8.5, 13) * (still ? 1.35 : 1); if (--this.blows <= 0 && !still) { this.cy = 'dive'; this.long = (27 * z) / Math.max(this.v, 1.6) + 2.5; this.deep = pod.mill ? this.R.range(7, 12) : lerp(this.R.range(12, 19), this.R.range(7, 11), pod.trust); } }
      return still ? lerp(-1.42, -1.18, top) * z + 0.62 * z * this.rise : lerp(lerp(-2.7, -2.1, pod.trust), -0.15, top) * z;
    }
    if (this.cy === 'dive') {   /* over, and the tail after it */
      const u = this.t / this.long; this.tail = this.size > 0.6 ? smooth(0.2, 0.38, u) * (1 - smooth(0.9, 1, u)) : 0; if (!this.sank && u > 0.88) { this.sank = true; if (this.size > 0.6) pod.sank(this); }
      if (u >= 1) { this.cy = 'down'; this.t = 0; this.sank = false; this.tail = 0; this.long = pod.trust > 0.5 || pod.mill ? this.R.range(9, 20) : this.R.range(30, 65); } return -this.deep - 13 * z * (1 - smooth(0.7, 1, u));
    }
    if (this.t >= this.long) { this.cy = 'up'; this.t = 0; this.blew = false; this.long = this.R.range(9, 12); this.blows = pod.trust > 0.5 ? this.R.int(6, 11) : this.R.int(3, 6); }
    return -this.deep + 1.2 * Math.sin(this.t * 0.3 + this.seed * 9);
  }
  /* steered for a velocity (wx, wz), never turning shorter than a body so long can */
  steer(dt, wx, wz, lid) {
    const want = Math.hypot(wx, wz), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), on = want > 0.05 ? (wx * fx + wz * fz) / want : 1, go = want * (0.45 + 0.55 * Math.max(on, 0)); this.v = damp(this.v, clamp(go, 0.05, this.top || PACE.most + 1), want < this.v ? 0.45 : 0.6, dt);
    const r = (0.07 + this.v * 0.034) / (0.35 + 0.65 * this.size), to = want > 0.05 ? clamp(angDelta(this.yaw, Math.atan2(-wx, -wz)) * 0.7, -r, r) : 0; this.turn = damp(this.turn, to, 1.3, dt); this.yaw += this.turn * dt;
    const z = this.want = Math.min(this.aim, lid), m = Math.max(this.v, 1.1), vy = clamp((z - this.y) * 1.5, -Math.max(m * 0.68, this.hurry || 0), m * 0.55); this.vy = damp(this.vy, vy, 3.2, dt); this.pitch = Math.asin(clamp(this.vy / Math.hypot(m, this.vy), -0.95, 0.95));
    const c = Math.cos(this.pitch); this.x += -Math.sin(this.yaw) * this.v * c * dt; this.z += -Math.cos(this.yaw) * this.v * c * dt; this.y += this.vy * dt;
  }
  /* the body after the head; `near`: 0 to 1, how near a swimmer is, who is not to be met by a tail */
  follow(dt, near) {
    const N = this.N, s = this.step, z = this.size; N[0] = this.x; N[1] = this.y; N[2] = this.z;
    for (let i = 1; i < NODES; i++) { const k = i * 3, dx = N[k] - N[k - 3], dy = N[k + 1] - N[k - 2], dz = N[k + 2] - N[k - 1], l = s / (Math.hypot(dx, dy, dz) || 1); N[k] = N[k - 3] + dx * l; N[k + 1] = N[k - 2] + dy * l; N[k + 2] = N[k - 1] + dz * l; }
    /* lying still, the tail comes up level with the rest */
    if (this.v < 0.9) for (let i = 1; i < NODES; i++) N[i * 3 + 1] = damp(N[i * 3 + 1], this.y - 0.02 * i * z, 0.35 * (1 - this.v / 0.9), dt);
    this.ph += dt * (0.55 + 0.3 * this.v) / Math.sqrt(z); this.beat = damp(this.beat || 0, clamp(this.v / 2.6, 0.12, 1) * (1 - 0.8 * near) * (1 - this.tail), 1.2, dt); this.up = damp(this.up || 0, this.tail * (1 - near), 1.9, dt);
    const roll = this.rollTo + this.lean + clamp(this.turn * 1.6, -0.35, 0.35); this.roll = damp(this.roll, roll, 1.1, dt); let was = this.roll + this.spin; for (let i = 0; i < NODES; i++) { this.rolls[i] = was = i ? damp(this.rolls[i], was, 3.2, dt) : was; }
  }
  /* where each part of it is drawn: the beat laid over the path, the tail lifted, and no part over its lid */
  lay(o, lidAt, dt = 0) {
    const N = this.N, P = this.P, s = this.step, z = this.size, W = this.W; let px = 0, py = 0, pz = 0;
    for (let i = 0; i < NODES; i++) { _W[i] = W[i] = Swell.at(N[i * 3] - o[0], N[i * 3 + 2] - o[1]); }
    for (let i = 0; i < NODES; i++) { let h = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(NODES - 1, i + 3); j++) { h += _W[j]; n++; } _H[i] = h / n * lerp(1, 0.3, sat(-N[i * 3 + 1] / 16)); }
    for (let i = 0; i < NODES; i++) {
      const k = i * 3, u = i / (NODES - 1), l = u * 26.6, e = Math.pow(u, 2.3), lift = this.up * smooth(0.3, 0.68, u); let x = N[k], z_ = N[k + 2], y = N[k + 1] + _H[i] + e * 1.55 * z * this.beat * Math.sin(this.ph - l * 0.13) + 0.1 * z * this.beat * Math.sin(this.ph + 0.9) * (1 - u); if (lift > 0) y = lerp(y, Math.max(y, _H[i] + (u - 0.74) * 21 * z), lift);   /* (the stock stood up out of the water, as far as the chain lets it) */
      if (i) { let dx = x - px, dy = y - py, dz = z_ - pz; const q = s / (Math.hypot(dx, dy, dz) || 1); x = px + dx * q; y = py + dy * q; z_ = pz + dz * q; }
      const want = lidAt ? Math.max(0, y - lidAt(x, z_, z, y - _W[i]) - _W[i]) : 0, L = this.low; L[i] = dt && L[i] >= 0 ? Math.max(want, L[i] - 3 * dt) : want; y -= L[i]; if (dt && !this.laid) y = clamp(y, P[k + 1] - 11 * dt, P[k + 1] + 11 * dt);   /* (a back goes down under one at a pace a body can, never in one step) */
      P[k] = x - o[0]; P[k + 1] = y; P[k + 2] = z_ - o[1]; px = x; py = y; pz = z_;
    }
    this.laid = false; turns(P, this.rolls, this.Q, this.yaw);
  }
  /* how far a place (loaded) is off its skin, where on it that is (`out`), and the way out of it (`nor`) */
  skin(p, out, nor) {
    const P = this.P, Q = this.Q, s = this.step; let b = 1e9, bi = 0, bt = 0;
    for (let i = 0; i < NODES - 1; i++) { const k = i * 3, ax = P[k], ay = P[k + 1], az = P[k + 2], dx = P[k + 3] - ax, dy = P[k + 4] - ay, dz = P[k + 5] - az, t = clamp(((p.x - ax) * dx + (p.y - ay) * dy + (p.z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), d = (p.x - ax - dx * t) ** 2 + (p.y - ay - dy * t) ** 2 + (p.z - az - dz * t) ** 2; if (d < b) { b = d; bi = i; bt = t; } }
    const k = bi * 3, j = bi * 4; _a.set(lerp(P[k], P[k + 3], bt), lerp(P[k + 1], P[k + 4], bt), lerp(P[k + 2], P[k + 5], bt)); _q.set(Q[j], Q[j + 1], Q[j + 2], Q[j + 3]); _b.set(p.x - _a.x, p.y - _a.y, p.z - _a.z); const far = _b.length(); _c.copy(_b).applyQuaternion(_i.copy(_q).invert());
    const g = (n) => lerp(SEG[bi][n], SEG[bi + 1][n], bt) * this.size, w = g(0), h = _c.y > 0 ? g(1) : -g(2), f = Math.hypot(_c.x, _c.y) || 1e-4, r = 1 / Math.hypot(_c.x / f / w, _c.y / f / h);
    this.l = (bi + bt) * s / this.size; if (nor) { nor.set(_c.x / (w * w), _c.y / (h * h), 0); if (nor.lengthSq() < 1e-9) nor.set(1, 0, 0); nor.normalize().applyQuaternion(_q); } if (out) { out.set(_c.x / f * r, _c.y / f * r, 0).applyQuaternion(_q).add(_a); } return far - r;
  }
  shift(x, y, z) { const N = this.N; for (let i = 0; i < NODES; i++) { N[i * 3] += x; N[i * 3 + 1] += y; N[i * 3 + 2] += z; } this.x += x; this.y += y; this.z += z; }
}

/* ---------------- a hand on one ---------------- */
/* a swimmer's own room off a whale's skin: at the chest, the knees and the head */
const ROOM = [[0.9, 0.42], [0.35, 0.14], [1.5, 0.2]];
const Touch = {
  w: null, k: 0, t: 0, side: 1, at: new V3(), nor: new V3(), told: 0,
  begin(w) { const p = G.player; if (this.w || p.settle) return; this.w = w; this.k = this.t = this.told = 0; this.off = false; p.settle = (rig, dt) => this.reach(rig, dt); if (p.armed) { p.armed = false; p.keepOut = false; } this.side = 1;   /* (the right: a shield is on the other) */ },
  end() { this.off = true; },
  step(dt, pod) {
    const w = this.w; if (!w) return; const p = G.player, mv = this.mv || (this.mv = [0, 0]); this.t += dt; const d = w.skin(_n.set(p.pos.x, p.pos.y + 1.25, p.pos.z), this.at, this.nor), asked = Input.move(mv) && Math.hypot(mv[0], mv[1]) > 0.3;
    if (p.dead || p.act || (p.mode !== 'move' && p.mode !== 'dive') || d > 1.6 || (this.t > 1.1 && (asked || Input.down('jump') || Input.down('sneak') || Input.down('walk')))) this.off = true;
    this.k = sat(this.k + (this.off ? -dt / 0.5 : dt / 0.9));
    const hx = this.nor.x, hy = this.nor.y, hz = this.nor.z;
    if (!this.off) {   /* drawn in to an arm's length, and round to face it */
      const e = clamp(d - 0.4, -0.5, 1.1) * Math.min(1, dt * 2.4); p.pos.x -= hx * e; p.pos.z -= hz * e; if (p.mode === 'dive') p.pos.y -= hy * e; p.vel.x *= Math.exp(-3 * dt); p.vel.z *= Math.exp(-3 * dt); p.yaw += angDelta(p.yaw, Math.atan2(hx, hz) + this.side * 0.3) * Math.min(1, dt * 2.2);
      w.lidTo = this.t > 1.2 ? 0.62 : 0.12; w.leanTo = this.t > 1.5 ? 0.13 : 0;
      if (this.told < 1 && this.t > 1.3) { this.told = 1; Heard.hum(this.at, w.size); }
      if (this.told < 2 && this.t > 5) { this.told = 2; pod.answer(w); }
    }
    { const l = Math.hypot(hx, hz) || 1, top = p.mode === 'dive' ? 0 : 1; w.skin(_n.set(p.pos.x + (hz * 0.42 - hx * 0.5 * top) / l, p.pos.y + 1.25 + 0.5 * top, p.pos.z + (-hx * 0.42 - hz * 0.5 * top) / l), this.at, this.nor); }   /* the hand: on the top of the water, up on the side of it where it is dry */
    if (this.off && this.k <= 0) { p.settle = null; w.lidTo = 0.12; w.leanTo = 0; w.told = true; this.w = null; }
  },
  /* after the body is posed: the nearer arm out to the skin, and the palm flat on it */
  reach(rig) {
    const k = this.k * this.k * (3 - 2 * this.k), B = rig.bones, p = G.player, sc = p.scale || 1, R = this.side > 0, arm = R ? B.armR : B.armL, fore = R ? B.foreR : B.foreL, hand = R ? B.handR : B.handL; if (!this.w || k <= 0 || !arm || !fore || !hand) return; rig.root.updateMatrixWorld(true);
    const A = this.A || (this.A = [_v(), _v(), _v(), new QT(), new QT(), new QT(), new QT()]), [hip, to, pole, qa, qb, inv, loc] = A; hip.setFromMatrixPosition(arm.matrixWorld); const a = _a.setFromMatrixPosition(fore.matrixWorld).distanceTo(hip), b = _b.setFromMatrixPosition(hand.matrixWorld).distanceTo(_a);
    to.copy(this.at).addScaledVector(this.nor, 0.055 * sc); _c.subVectors(to, hip); if (_c.length() > (a + b) * 0.97) to.copy(hip).addScaledVector(_c, (a + b) * 0.97 / _c.length());
    pole.set(Math.cos(p.yaw) * this.side * 0.5, -0.8, -Math.sin(p.yaw) * this.side * 0.5); ik2(hip, to, a, b, pole, _c.copy(pole).negate(), qa, qb);
    arm.parent.getWorldQuaternion(inv).invert(); arm.quaternion.slerp(loc.copy(inv).multiply(qa), k); arm.updateMatrixWorld(true); arm.getWorldQuaternion(inv).invert(); fore.quaternion.slerp(loc.copy(inv).multiply(qb), k); fore.updateMatrixWorld(true);
    /* the palm to it, the fingers up along the side */
    const s = R ? 1 : -1, n = this.nor; _a.set(-n.x * n.y, 1 - n.y * n.y, -n.z * n.y).normalize(); _b.copy(n).multiplyScalar(s).addScaledVector(_a, 0.25).normalize(); _a.negate(); _a.addScaledVector(_b, -_a.dot(_b)).normalize(); _c.crossVectors(_b, _a); _m.makeBasis(_b, _a, _c); loc.setFromRotationMatrix(_m); hand.parent.getWorldQuaternion(inv).invert(); hand.quaternion.slerp(inv.multiply(loc), k);
  },
};
function _v() { return new V3(); }

/* ---------------- all of them ---------------- */
export const WhaleRoad = {
  on: false, live: false, trust: 0, mill: false, all: [], s: 0, x: 0, z: 0, yaw: 0, v: PACE.own, t: 0, held: null, origin: [0, 0], jets: [], swim: 0, still: 0, fled: 0, next: 0,
  build(root) {
    this.all = kin().map((k) => new Whale(k)); this.calf = new Map(this.all.filter((w) => w.of).map((w) => [w.of.id, w])); for (const w of this.all) if (w.of) w.of = this.all[w.of.i];
    this.bodies = new Bodies(); this.breath = jetMesh(); this.root = new THREE.Group(); this.root.name = 'sea:whales:all'; this.root.add(this.bodies.group, this.breath); this.root.visible = false; root.add(this.root);
    this.spot = addSpot({ id: 'sea:whale', zone: 'sea', x: 0, z: 0, y: 0, r: 2.4, label: 'Lay a hand on it', when: () => this.live && !!this.near && !Touch.w, act: () => this.near && Touch.begin(this.near) });
  },
  gone() { return S.w.taken['sea:whales'] === (S.w.day || 1); },
  /* where you are in the world, and the ship if she is out there */
  eye() { const p = G.player.pos; return [p.x + this.origin[0], p.z + this.origin[1]]; },
  hull() { const s = G.sail; return s && s.on && G.zone === 'sea' && s.ship && !(S.w.wreck) ? s : null; },
  /* in the water: on it or under it */
  swims() { const p = G.player; return !p.dead && (p.mode === 'dive' || (p.wet > 0.8 && p.mode !== 'ride')); },
  /* a link's: the middle of them set down here, heading so */
  set(x, z, yaw, trust = 0) { this.held = this.held || {}; this.s = nearRoad(x, z); Object.assign(this, { x, z, yaw, trust, v: PACE.own, live: true, on: true, mill: false, fled: 0, swim: 0, still: 0 }); this.scatter(); },
  /* each at its own place about the middle */
  scatter() { for (const w of this.all) { if (w.of) continue; const [x, z] = this.slot(w); w.friend = null; w.top = 0; w.hurry = 0; w.put(x, z, this.yaw, -w.R.range(2, 6)); } for (const w of this.all) if (w.of) { const [x, z] = this.beside(w); w.friend = null; w.top = 0; w.hurry = 0; w.put(x, z, this.yaw, w.of.y); w.cy = w.of.cy; w.t = w.of.t; w.long = w.of.long; w.blows = w.of.blows; w.deep = w.of.deep * 0.8; } },
  slot(w) { const q = w.slot, k = smooth(0, 1, this.trust), fast = this.fast || 0, x = q.s * (lerp(38 + q.c * 40, 22 + q.c * 17, k) + fast * 24) + q.jx, z = ((q.r - 1.5) * lerp(88, 47, k) + q.c * 17 - 17) + q.jz + 6 * Math.sin(this.t * 0.05 + w.seed * 20), c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.x + c * x + s * z, this.z - s * x + c * z]; },
  /* a calf's: at its mother's shoulder, away from whoever she is with */
  beside(w) { const m = w.of, s = m.friend ? -m.friend.side : (w.seed < 0.5 ? 1 : -1), c = Math.cos(m.yaw), n = Math.sin(m.yaw), x = s * (4.6 * m.size + 1.4), z = (4 + 5 * Math.sin(this.t * 0.07 + w.seed * 9)) * m.size; return [m.x + c * x + n * z, m.z - n * x + c * z]; },

  step(dt, origin) {
    this.origin = origin; const on = !!this.root && G.zone === 'sea' && G.started; if (!on) { if (this.root) this.root.visible = false; if (Touch.w) { Touch.w = null; if (G.player) G.player.settle = null; } this.live = false; return; }
    this.root.visible = true; if (!(dt > 0)) return; this.t += dt; const [X, Z] = this.eye();
    if (this.gone() && !this.fled) { this.live = false; this.clear(dt); return; }
    if (!this.live) { const q = onRoad(hourPlace(S.w.day || 1, G.sky.hour, S.w.seed)); this.s = hourPlace(S.w.day || 1, G.sky.hour, S.w.seed); this.x = q.x; this.z = q.z; this.yaw = q.yaw; this.trust = 0; }
    const d = Math.hypot(this.x - X, this.z - Z);
    if (!this.live && d < PACE.seen) { this.live = true; this.mill = false; this.swim = this.still = 0; this.v = PACE.own; this.scatter(); } else if (this.live && d > PACE.seen + 250 && !this.fled) { this.live = false; this.held = null; }
    if (!this.live) { if (d < PACE.far) this.distant(dt); this.clear(dt); return; }
    this.company(dt, X, Z); this.move(dt); this.strikes(); Touch.step(dt, this); this.draw(dt); this.hail(d);
  },
  /* the middle of them: on the road alone, and with a ship that keeps their pace */
  company(dt, X, Z) {
    const h = this.hull(), sw = this.swims(), o = this.origin, sx = h ? h.x + o[0] : X, sz = h ? h.z + o[1] : Z, v = h ? Math.abs(h.v) : 0, d = Math.hypot(sx - this.x, sz - this.z), close = d < 290;
    const slow = (h || sw) && v < PACE.calm, fast = h && v > PACE.fast; this.fast = damp(this.fast || 0, fast && d < 330 ? 1 : 0, fast ? 1.2 : 0.35, dt); this.trust = clamp(this.trust + (this.fled ? -1 : close && slow ? 1 / 20 : fast && close ? -1 / 6 : close ? 0 : -1 / 30) * dt, 0, 1);
    this.swim = sw ? this.swim + dt : 0; this.still = close && (sw || v < 1.3) ? this.still + dt : 0; const mill = !this.fled && this.still > (sw ? 1.5 : 7) && this.trust > 0.12; if (mill && !this.mill) { this.ring(sx, sz); } this.mill = mill;
    const r = onRoad(Math.min(this.s, LONG)), yaw = h && !sw && this.trust > 0.3 && close ? r.yaw + clamp(angDelta(r.yaw, h.yaw), -0.7, 0.7) * this.trust : r.yaw;
    if (this.mill) { const [mx, mz] = sw && (!h || Math.hypot(X - sx, Z - sz) > 60) ? [X, Z] : [sx, sz]; this.mx = damp(this.mx, mx, 0.25, dt); this.mz = damp(this.mz, mz, 0.25, dt); this.x = damp(this.x, this.mx, 0.3, dt); this.z = damp(this.z, this.mz, 0.3, dt); this.v = 1.6; this.s = nearRoad(this.x, this.z); }
    else {
      this.yaw += clamp(angDelta(this.yaw, yaw), -0.06, 0.06) * Math.min(1, dt * 2) * (dt > 0 ? 1 : 0); const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), go = slow && h && !sw && close && this.trust > 0.1 ? clamp(v, 1.8, PACE.most) : fast && close ? 4.2 : PACE.own; this.v = damp(this.v, go, 0.5, dt);
      this.x += fx * this.v * dt; this.z += fz * this.v * dt;
      if (slow && h && close && this.trust > 0.1) { const k = Math.min(1, 3.6 * this.trust * dt / Math.max(d, 0.01)) * sat(d / 20); this.x += (sx - this.x) * k; this.z += (sz - this.z) * k; }
      else { const q = onRoad(this.s), l = Math.hypot(q.x - this.x, q.z - this.z); if (l > 30 && !this.held) { const k = Math.min(1, 0.8 * dt / l); this.x += (q.x - this.x) * k; this.z += (q.z - this.z) * k; } }
      this.s = nearRoad(this.x, this.z);
      /* the end of it: they go down together, and it is the far end of the road again when nobody is by to see */
      if (this.s > LONG - 40 && !this.ended) { this.fled = 1; this.ended = true; for (const w of this.all) { if (w.cy !== 'dive') { w.cy = 'dive'; w.t = 0; w.long = 27 * w.size / Math.max(w.v, 1.6) + 2.5; w.deep = 46; } } }
    }
    if (this.fled) { this.fled += dt; if (this.fled > 34) { this.fled = 0; this.live = false; this.held = null; if (this.ended) { this.ended = false; S.w.taken['sea:whales'] = S.w.day || 1; } } }
  },
  /* who goes round where, when what they are with lies still: by where they are, so that none crosses another */
  ring(x, z) { this.mx = x; this.mz = z; const L = this.all.filter((w) => !w.of).map((w) => { w.out = Math.hypot(w.x - x, w.z - z); return w; }).sort((a, b) => a.out - b.out); L.forEach((w, i) => { w.ring = i < 6 ? 40 : i < 14 ? 62 : 86; w.ring += (w.seed - 0.5) * 7; }); let n = 0; for (const w of L) { const a = Math.atan2(w.z - z, w.x - x); n += Math.sign((-Math.sin(w.yaw)) * -Math.sin(a) + (-Math.cos(w.yaw)) * Math.cos(a)); } this.hand = n >= 0 ? 1 : -1; },

  /* how high its middle may be at a place in the world, for one of that size: under her keel, and not under one who swims. Nothing is said of it elsewhere (9) */
  lid(x, z, size, y) {
    let m = 9; const h = this.H; if (h) { const dx = x - h.x, dz = z - h.z, lx = Math.abs(dx * h.c - dz * h.s), lz = dx * h.s + dz * h.c, a = Math.max(lx - 3.9, 0), b = lz < 0 ? Math.max(-lz - 14.5, 0) * h.ahead : Math.max(lz - 14.5, 0), d = Math.hypot(a, b) - 2.8 * size; m = d < 13 ? lerp(-5.4 - 2.5 * size, 4.6, smooth(2.5, 13, d)) : 9; }
    const s = this.W; if (s) { const d = Math.hypot(x - s.x, z - s.z) - 2.75 * size; if (d < 2.8) m = Math.min(m, lerp(9, s.over - 2.1 * size - 0.9, (1 - smooth(0.2, 2.8, d)) * (1 - smooth(s.over - 0.4 * size, s.over + 1.2 * size, y)))); }   /* (one that is over him already stays over him) */
    return m;
  },
  move(dt) {
    const o = this.origin, h = this.hull(), sw = this.swims(), p = G.player, [X, Z] = this.eye(); this.H = h ? { x: h.x + o[0], z: h.z + o[1], c: Math.cos(h.yaw), s: Math.sin(h.yaw), ahead: 1 / (1 + Math.abs(h.v) * 0.22), v: h.v } : null;
    const py = sw ? p.pos.y - Swell.at(p.pos.x, p.pos.z) : 0; this.W = null; if (sw) this.befriend(dt, X, Z); const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    for (const w of this.all) {
      const near = Math.hypot(w.N[21] - X, w.N[22 + 1] - Z), by = sw ? 1 - smooth(14, 26, near - 13 * w.size) : 0; let wx, wz;
      const f = w.friend; w.aim = w.breathe(dt, this);
      if (this.fled) { const a = w.flee ?? w.yaw; wx = -Math.sin(a) * (this.ended ? 3 : 5.6); wz = -Math.cos(a) * (this.ended ? 3 : 5.6); w.aim = this.ended ? w.aim : -48; if (!this.ended) w.tail = 0; }
      else if (f) [wx, wz] = this.keep(w, f, dt, X, Z, py);
      else if (w.of) { const m = w.of, [x, z] = this.beside(w), mv = m.v; wx = -Math.sin(m.yaw) * mv + clamp((x - w.x) * 0.3, -1.8, 1.8); wz = -Math.cos(m.yaw) * mv + clamp((z - w.z) * 0.3, -1.8, 1.8); if (m.cy !== 'up' && w.cy === 'up' && w.t < 1) w.aim = Math.max(m.y * 0.7, -9); }
      else if (this.mill) {
        const dx = w.x - this.mx, dz = w.z - this.mz, r = Math.hypot(dx, dz) || 1, g = this.hand, e = clamp((w.ring - r) * 0.05, -0.9, 0.9), v = 1.5 + 0.7 * w.seed, tx = -dz / r * g, tz = dx / r * g; wx = tx * v + dx / r * e * v; wz = tz * v + dz / r * e * v;
      } else {
        const [x, z] = this.slot(w), ex = x - w.x, ez = z - w.z, al = ex * fx + ez * fz, lx = ex - al * fx, lz = ez - al * fz, l = Math.hypot(lx, lz) || 1, side = Math.min(l * 0.12, 1.5 + 0.28 * this.v), run = Math.max(this.v * 0.3, this.v + clamp(al * 0.09, -3.5, 2.3)); wx = fx * run + lx / l * side; wz = fz * run + lz / l * side;
      }
      /* out of a ship's way: aside, and if she comes fast, down */
      if (this.H && !this.fled) {
        const H = this.H, dx = w.x - H.x, dz = w.z - H.z, lx = dx * H.c - dz * H.s, lz = dx * H.s + dz * H.c, s = Math.sign(lx) || 1, side = Math.abs(lx), ahead = lz < 12 && lz > -30 - H.v * 9, k = (1 - smooth(13, 27, side)) * (lz > -60 - H.v * 5 && lz < 46 ? 1 : 0); if (k > 0) { wx += H.c * s * 2.2 * k; wz += -H.s * s * 2.2 * k; }
        if (Math.abs(H.v) < 2) { const ez = lz - clamp(lz, -12, 12), e = Math.hypot(lx, ez) || 1, j = 4.5 * (1 - smooth(18, 33, e)); if (j > 0) { const ux = lx / e, uz = ez / e; wx += (H.c * ux + H.s * uz) * j; wz += (-H.s * ux + H.c * uz) * j; } }   /* (a ship that lies still is gone round, whoever they are with) */
        const shy = this.fast > 0.3 && ahead && side < 95 ? 1 : 0; w.shy = damp(w.shy, shy, shy ? 1.5 : 0.25, dt); if (w.shy > 0.05) { w.aim = Math.min(w.aim, lerp(w.aim, -17, sat(w.shy * 1.4))); wx += H.c * s * 2.4 * w.shy; wz += -H.s * s * 2.4 * w.shy; }
      } else w.shy = damp(w.shy, 0, 0.5, dt);
      /* and not near one in the water, but the one that came */
      if (sw && !f) { const kid = w.of && w.of.friend, k = 1 - (kid ? smooth(4.5, 8, this.gap(w, X, Z)) : smooth(12, 24, this.gap(w, X, Z)));   /* (its calf may come nearer) */ if (k > 0) { const q = this.q, dx = q[0] - X, dz = q[1] - Z, l = Math.hypot(dx, dz) || 1; wx += dx / l * 2 * k; wz += dz / l * 2 * k; const sp = Math.hypot(wx, wz), m = lerp(4, 1.3, k); if (sp > m) { wx *= m / sp; wz *= m / sp; } w.shift(dx / l * 0.5 * k * dt, 0, dz / l * 0.5 * k * dt); } }
      /* nor through one another */
      for (const u of this.all) { if (u === w || w.of === u || u.of === w || Math.abs(u.y - w.y) > 5.5) continue; if (Math.abs(u.x - w.x) > 46 || Math.abs(u.z - w.z) > 46) continue; for (const j of [1, 5, 9]) { const dx = w.x - u.N[j * 3], dz = w.z - u.N[j * 3 + 2], l = Math.hypot(dx, dz) || 1, r = 6.5 * (w.size + u.size); if (l < r) { const q = (1 - l / r) * 2.4; wx += dx / l * q; wz += dz / l * q; if (f) continue; w.aim = Math.min(w.aim, w.i > u.i ? w.aim - 4 * (1 - l / r) : w.aim); } } }
      w.top = by > 0 ? lerp(PACE.most + 2, 1.5, by) : 0; if (this.fled && !this.ended) w.top = lerp(6.5, 3, by); w.hurry = this.H && w.shy > 0.3 ? 2.6 : 0;
      w.steer(dt, wx, wz, this.lid(w.x, w.z, w.size, w.y) - 0.3); this.antic(w, dt); w.follow(dt, by);
    }
    /* last: no height over its lid, no side in her way, no swimmer inside one */
    if (sw) this.W = { x: X, z: Z, over: py + 0.15 };
    const lid = (x, z, s, y) => this.lid(x, z, s, y), H = this.H;
    for (const w of this.all) { const q = w.friend; const own = this.W; if (q) this.W = null; /* (the one beside you keeps off by its side: a lid would have it bow under you) */
      w.lay(o, (H && Math.hypot(w.x - H.x, w.z - H.z) < 90) || (this.W && Math.hypot(w.x - X, w.z - Z) < 45) ? lid : null, dt); this.W = own; }
    if (sw) this.keepOff(dt);
    this.look(dt, X, Z, sw);
  },
  /* the nearest of its length to a place, on the flat; `q` is where */
  gap(w, x, z) { let b = 1e9; const q = this.q || (this.q = [0, 0]); for (let i = 0; i < NODES; i += 2) { const dx = w.N[i * 3] - x, dz = w.N[i * 3 + 2] - z, d = Math.hypot(dx, dz); if (d < b) { b = d; q[0] = w.N[i * 3]; q[1] = w.N[i * 3 + 2]; } } return b; },
  /* what one does for no reason: over on its side with a long fin in the air; a calf right round */
  antic(w, dt) {
    w.idle = (w.idle ?? w.R.range(5, 40)) - dt; const H = this.H, by = H && Math.hypot(w.x - H.x, w.z - H.z) < 36; if (w.play && by && !w.play.round) w.play.t = Math.max(w.play.t, 0.72 * w.play.long);   /* (never with a fin up beside a ship) */ if (w.play) { w.play.t += dt; const u = w.play.t / w.play.long; if (u >= 1) { w.play = null; w.rollTo = 0; w.spin = 0; w.rolls.fill(0); } else if (w.play.round) w.spin = w.play.s * TAU * smooth(0, 1, u); else w.rollTo = w.play.s * 1.15 * smooth(0, 0.25, u) * (1 - smooth(0.72, 1, u)); }
    else if (w.idle <= 0) { w.idle = w.R.range(25, 70); if (w.cy === 'up' && !w.friend && !this.fled && !by && w.shy < 0.1) { const r = w.of ? w.R() < 0.5 : w.R() < 0.12; w.play = { t: 0, s: w.R() < 0.5 ? 1 : -1, round: r, long: r ? w.R.range(7, 11) * Math.sqrt(w.size) * 1.3 : w.R.range(7, 11) }; } }
    w.rise = damp(w.rise, Touch.w === w ? 1 : 0, 0.8, dt);   /* (it comes up under the hand) */ w.leanTo = w.leanTo || 0; w.lean = damp(w.lean, w.friend ? w.leanTo * w.friend.side : 0, 0.9, dt);
  },
  /* the eye, its lids, and how the fins are carried */
  look(dt, X, Z, sw) {
    for (const w of this.all) {
      const o = w.o, t = this.t + w.seed * 60, v = w.v, r = Math.abs(w.roll) > 0.5 ? 1 : 0; w.r1 = damp(w.r1 || 0, r, 1.2, dt); o.lid = damp(o.lid, Math.sin(t * 0.7) > 0.985 ? 1 : w.lidTo, o.lid < w.lidTo ? 1.6 : 4, dt);
      for (let k = 0; k < 2; k++) { const s = k ? -1 : 1, up = w.r1 * (w.roll * s > 0 ? 0 : 1); o.fins[k * 2] = -0.25 + 0.09 * Math.sin(t * 0.55 + k * 0.7) + 0.5 * up; o.fins[k * 2 + 1] = 0.35 + 0.3 * sat((v - 2.5) / 5) + 0.06 * Math.sin(t * 0.43 + k) - 0.3 * up; const fold = w.fold[k] = damp(w.fold[k], w.friend && w.friend.side * s > 0 && !up ? 1 : 0, 0.8, dt); o.fins[k * 2] = lerp(o.fins[k * 2], -0.5, fold); o.fins[k * 2 + 1] += 0.75 * fold; }   /* (the near one laid back along its side, out of the way of who is there) */
      o.fluke = -Math.cos(w.ph - 3.4) * 0.55 * (w.beat || 0) * w.size - 0.5 * (w.up || 0) * w.size;
      const near = w.friend || (sw && Math.hypot(w.x - X, w.z - Z) < 30), e = near ? 1 : 0; o.look[0] = damp(o.look[0], e * 0.35 * clamp((w.l ?? 7) - 6.4, -1, 1), 2, dt); o.look[1] = damp(o.look[1], e * 0.25, 2, dt);
    }
  },

  /* ---- one that comes to who is in the water */
  befriend(dt, X, Z) {
    const f = this.pal; if (f && f.friend) { const q = f.friend; q.t += dt; const d = this.gap(f, X, Z); q.lost = d > 17 && q.k === 'lie' ? q.lost + dt : 0; if (q.lost > 5 || (q.k === 'come' && q.t > 75) || this.fled) this.part(f); return; }
    if (!this.mill || this.fled || this.swim < 2.5 || this.t < this.next) return; let b = null, n = 1e9;
    for (const w of this.all) { if (w.size < 0.8 || w.cy === 'dive') continue; const d = Math.hypot(w.x - X, w.z - Z), a = Math.abs(angDelta(w.yaw, Math.atan2(-(X - w.x), -(Z - w.z)))), c = d + a * 45 + (w.kind === 'mother' ? -25 : 0) + (w.told ? 30 : 0); if (d > 24 && c < n) { n = c; b = w; } }
    if (b) this.meet(b, X, Z);
  },
  meet(w, X, Z) { const yaw = Math.atan2(-(X - w.x), -(Z - w.z)), h = this.H; /* on the side of you that is away from her hull */ let side = 1; if (h) { const ax = X - h.x, az = Z - h.z; side = ax * Math.cos(yaw) - az * Math.sin(yaw) >= 0 ? -1 : 1; } w.friend = { k: 'come', t: 0, lost: 0, yaw, side }; w.play = null; w.rollTo = 0; w.spin = 0; w.cy = 'up'; w.t = 0; w.long = 11; w.blew = false; w.blows = 9; this.pal = w; },
  part(w) { w.friend = null; w.cy = 'up'; w.blows = 2; this.pal = null; this.next = this.t + 14; },
  /* `side`: which side of it (1 its right) you are to be on */
  keep(w, f, dt, X, Z, py) {
    const g = 2.55 * w.size + 1.75, fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw), rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw), hx = X + fx * 6.9 * w.size - rx * f.side * g, hz = Z + fz * 6.9 * w.size - rz * f.side * g, dx = hx - w.x, dz = hz - w.z, al = dx * fx + dz * fz, d = Math.hypot(dx, dz);
    const deep = G.player.mode === 'dive' ? clamp(py + 1.1, -9, 0) : 0; w.aim = Math.min(w.aim, deep); if (f.k === 'come') w.aim = Math.min(w.aim, lerp(w.aim, -3.4 * w.size, smooth(14, 34, d)));
    if (f.k === 'come') {
      if (d > 34) { f.yaw = Math.atan2(-(X - w.x), -(Z - w.z)); } if (al < 2.5 || d < 4) f.k = 'lie';
      const v = clamp(al * 0.16, 0.5, 3.2), cross = dx * rx + dz * rz; return [fx * v + rx * clamp(cross * 0.14, -1.1, 1.1) * Math.min(1, v), fz * v + rz * clamp(cross * 0.14, -1.1, 1.1) * Math.min(1, v)];
    }
    /* there: it lies, and lets the water carry it to keep by you */
    const q = G.player.pos, skin = w.skin(_n.set(q.x, q.y + 1.0, q.z), _c2, _n2), cross = (X - w.N[12]) * Math.cos(w.yaw) - (Z - w.N[14]) * Math.sin(w.yaw); f.side = Math.sign(cross) || f.side; const e = clamp((skin - 1.05) * 0.35, -0.9, 0.42), c = Math.cos(w.yaw), s = Math.sin(w.yaw), l = clamp((w.l - 6.7) * 0.3, -0.6, 0.6), still = Touch.w === w ? 0.25 : 1; f.e = damp(f.e || 0, e * still, 1.2, dt); f.l = damp(f.l || 0, l * still, 0.8, dt);
    w.shift((c * f.side * f.e + s * f.l) * dt, 0, (-s * f.side * f.e + c * f.l) * dt); return [-s * 0.08, -c * 0.08];
  },
  /* one who swims into a side is set off it, along the flat where they are on the top of the water; and what is by them to be touched */
  keepOff(dt) {
    const p = G.player, q = p.pos, x0 = q.x, y0 = q.y, z0 = q.z; this.near = null; let b = 1.35;
    for (let n = 0; n < 2; n++) for (const w of this.all) {
      if (Math.abs(w.P[18] - q.x) > 34 || Math.abs(w.P[20] - q.z) > 34) continue; const top = p.mode !== 'dive';
      for (const [y, room] of ROOM) {
        const d = w.skin(_n.set(q.x, q.y + y, q.z), _c2, _n2); if (!n && y === 0.9 && d < b && !this.fled) { b = d; this.near = w; this.spot.x = q.x; this.spot.z = q.z; this.spot.y = q.y; if (!Touch.w) Touch.at.copy(_c2); }
        const in_ = room - d; if (in_ <= 0) continue; const top_ = q.y + 1 > w.P[1] + 2.1 * w.size + 1.2; if (top_) continue;   /* (over it in the air: on his way down) */
        const most = 8 * dt; if (!w.friend) w.shift(-_n2.x * Math.min(in_, 3 * dt), 0, -_n2.z * Math.min(in_, 3 * dt));   /* (it gives way as well, or he is held between two) */
        if (top) { let l = Math.hypot(_n2.x, _n2.z); const m = Math.min(in_ / Math.max(l, 0.3), most); if (l < 0.12) { const s = (q.x - w.P[12]) * Math.cos(w.yaw) - (q.z - w.P[14]) * Math.sin(w.yaw) >= 0 ? 1 : -1; _n2.set(Math.cos(w.yaw) * s, 0, -Math.sin(w.yaw) * s); } else _n2.set(_n2.x / l, 0, _n2.z / l); q.x += _n2.x * m; q.z += _n2.z * m; } else q.addScaledVector(_n2, Math.min(in_, most));
        const v = p.vel.x * _n2.x + p.vel.z * _n2.z; if (v < 0) { p.vel.x -= _n2.x * v; p.vel.z -= _n2.z * v; }
      }
    }
    const l = Math.hypot(q.x - x0, q.y - y0, q.z - z0), k = 9 * dt / l; if (k < 1) q.set(x0 + (q.x - x0) * k, y0 + (q.y - y0) * k, z0 + (q.z - z0) * k);   /* (quicker than one can swim, and never in one step) */
  },
  /* the others, one after another, from near to far: a breath, and a call */
  answer(w) { const L = this.all.filter((u) => u !== w && u.cy === 'up').sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z)).slice(0, 7); L.forEach((u, i) => this.later.push([this.t + 0.8 + i * 1.3 + rnd(0.3), u])); }, later: [],

  /* ---- struck */
  strikes() {
    if (this.fled || !this.live) return; const p = G.player, a = G.waterfight && G.waterfight.act;
    if (this.swims() && a && a.def && a.def.hit && a.t > a.def.hit[0] * 0.9 && a.t < a.def.hit[1] * 1.3 && !a.whale) { const D = a.dir || G.waterfight.dir, R = 2.1; for (let k = 0.5; k <= R; k += 0.4) { _n2.set(p.pos.x + D.x * k, p.pos.y + 1.15 + D.y * k, p.pos.z + D.z * k); for (const w of this.all) if (Math.hypot(w.P[18] - p.pos.x, w.P[20] - p.pos.z) < 30 && w.skin(_n2, null, null) < 0.05) { a.whale = true; return this.struck(w); } } }
    for (const s of Shots.flying) if (s.att === p && s.zone === 'sea') for (const w of this.all) if (Math.hypot(w.P[18] - s.p.x, w.P[20] - s.p.z) < 30 && w.skin(s.p, null, null) < 0.35) return this.struck(w);
  },
  struck(w) {
    if (this.fled) return; S.w.taken['sea:whales'] = S.w.day || 1; this.fled = 0.01; this.ended = false; this.trust = 0; if (Touch.w) Touch.end(); this.near = null; this.pal = null; const [X, Z] = this.eye(); Heard.hurt(_c2.set(w.P[9], w.P[10], w.P[11]), w.size);
    for (const u of this.all) { const close = this.gap(u, X, Z) < 16; u.flee = close ? u.yaw : Math.atan2(-(u.x - X), -(u.z - Z)); u.friend = null; u.play = null; u.rollTo = u === w ? 0.5 : 0; u.spin = 0; u.cy = 'down'; u.t = 0; u.long = 99; u.deep = 48; u.tail = 0; u.lidTo = 0.12; }
  },

  /* ---- what is seen and heard of them */
  blow(w) { const P = w.N, j = 9; this.jet(P[j] * 0.17 + P[j - 3] * 0.83, P[j + 2] * 0.17 + P[j - 1] * 0.83, w.size, 1); const o = this.origin; _c2.set(w.x - o[0], 0.5, w.z - o[1]); if (!this.H || Math.hypot(_c2.x - G.camera.position.x, _c2.z - G.camera.position.z) < 640) Heard.breath(_c2, w.size); w.wet = 1; },
  jet(x, z, size, k) { if (this.jets.length >= JETS) this.jets.shift(); this.jets.push({ x, z, t: 0, size: Math.pow(size, 0.8), seed: Math.random(), k }); },
  sank(w) { const o = this.origin, k = (NODES - 1) * 3; _c2.set(w.N[k] - o[0], 0, w.N[k + 2] - o[1]); if (Math.hypot(_c2.x - G.camera.position.x, _c2.z - G.camera.position.z) > 260) return; Heard.under(_c2, w.size); this.foam(_c2.x, _c2.z, 2.6 * w.size, 26); },
  /* too far off to be more than breath on the edge of the sea */
  distant(dt) { if (Math.random() < dt * 0.7) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 190; this.jet(this.x + Math.cos(a) * r, this.z + Math.sin(a) * r, 1, 1); } },
  foam(x, z, r, n) { const F = G.fx && G.fx.soft; if (!F || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = r * Math.sqrt(Math.random()), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; F.emit(px, Swell.at(px, pz) + 0.05, pz, Math.cos(a) * 0.5, 0.3 + Math.random() * 1.2, Math.sin(a) * 0.5, 1.2 + Math.random(), 0.3 + Math.random() * 0.5, 0.82, 0.88, 0.9, 0.22, 2.4, 1, 0.9); } },
  /* water off what comes out of it: the back's edge, the lifted tail */
  spray(w, dt) {
    const F = G.fx && G.fx.soft; if (!F || G.noDraw) return; const P = w.P, c = Math.cos(w.yaw), s = Math.sin(w.yaw);
    for (let n = dt * 46 * clamp(w.v / 3, 0.15, 1.6); n > 0 && (n > 1 || Math.random() < n); n--) { const i = 1 + Math.floor(Math.random() * 8), k = i * 3, top = P[k + 1] + SEG[i][1] * w.size - w.W[i]; if (top < -0.15) continue; const e = Math.random() < 0.5 ? 1 : -1, g = SEG[i][0] * w.size * Math.sqrt(Math.max(0, 1 - (w.P[k + 1] - w.W[i]) ** 2 / (SEG[i][1] * w.size) ** 2)); F.emit(P[k] + c * e * g, w.W[i] + 0.06, P[k + 2] - s * e * g, c * e * 0.7, 0.25 + Math.random() * 0.5, -s * e * 0.7, 0.9 + Math.random() * 0.9, 0.16 + Math.random() * 0.3, 0.86, 0.91, 0.93, 0.26, 2, 1.1, 0.8); }
    if ((w.up || 0) > 0.25) for (let n = dt * 130; n > 0 && (n > 1 || Math.random() < n); n--) { const k = (NODES - 1 - Math.floor(Math.random() * 2)) * 3; if (P[k + 1] < w.W[NODES - 1]) break; const q = (Math.random() - 0.5) * 6.9 * w.size; F.emit(P[k] + c * q, P[k + 1] - 0.2, P[k + 2] - s * q, rnd(0.3), -0.5, rnd(0.3), 0.9 + Math.random() * 0.5, 0.05 + Math.random() * 0.07, 0.88, 0.93, 0.95, 0.5, 9.8, 0.3, 0.1); }
    if (w.wet > 0) { w.wet -= dt * 2.2; const P0 = w.P; for (let n = 0; n < 3; n++) F.emit(P0[9] * 0.83 + P0[12] * 0.17 + rnd(0.15), w.W[3] + 0.9, P0[11] * 0.83 + P0[14] * 0.17 + rnd(0.15), rnd(0.9), 5 + Math.random() * 4, rnd(0.9), 1.3, 0.1 + Math.random() * 0.12, 0.9, 0.94, 0.95, 0.35, 8, 0.6, 0.6); }
  },
  draw(dt) {
    while (this.later.length && this.later[0][0] <= this.t) { const u = this.later.shift()[1]; if (!this.fled) { this.blow(u); _c2.set(u.P[0], u.P[1], u.P[2]); Heard.call(_c2, u.size, 0.75); } }
    if ((this.sing = (this.sing ?? 12) - dt) <= 0) { this.sing = 14 + Math.random() * 22; const u = this.all[Math.floor(Math.random() * 30)]; if (!this.fled) { _c2.set(u.P[0], u.P[1], u.P[2]); Heard.call(_c2, u.size, 0.35 + 0.3 * this.trust); } }
    const cam = G.camera.position, wet = cam.y < Swell.at(cam.x, cam.z), A = this.nearL || (this.nearL = [[], [], []]), [a, b, c] = A; a.length = b.length = c.length = 0;
    for (const w of this.all) {
      const d = Math.hypot(w.P[18] - cam.x, w.P[20] - cam.z); w.far = d; let top = -99, low = 99; for (let i = 0; i < NODES; i++) { const h = w.P[i * 3 + 1] - w.W[i]; top = Math.max(top, h + SEG[i][1] * w.size); low = Math.min(low, h - 0.5); }
      if (wet ? d > 150 : top < -0.4 && d > 130) continue; w.bodies = true; this.bodies.row(w.i, w.P, w.W, w.Q, w.o);
      (d < 150 ? a : b).push(w.i); if (!wet && d < 130 && top > -24 && low < -0.2) c.push(w.i); if (d < 110 && !wet && top > -0.3) this.spray(w, dt);
    }
    if (c.length > 14) { c.sort((p, q) => this.all[p].far - this.all[q].far); c.length = 14; } this.bodies.show(a, b, c); this.puffs(dt, wet);
  },
  clear(dt) { this.near = null; if (this.bodies.near.visible || this.bodies.far.visible || this.bodies.under.visible) this.bodies.show([], [], []); this.puffs(dt, false); },
  puffs(dt, wet) {
    const J = this.jets, g = this.breath.geometry, A = g.attributes.aAt, H = g.attributes.aHow, o = this.origin, cam = G.camera.position; for (const j of J) j.t += dt; while (J.length && J[0].t >= LIFE) J.shift(); let n = 0;
    for (const j of J) { if (j.t >= LIFE) continue; const x = j.x - o[0], z = j.z - o[1], d = Math.hypot(x - cam.x, z - cam.z), far = smooth(200, 950, d), k = 1 + 3.1 * far;   /* (taller the further off, or nobody would ever see one) */ A.setXYZW(n, x, Swell.at(x, z) + 0.15, z, 0); H.setXYZW(n, j.t / LIFE, j.size * k, j.seed, j.k * (1 + 0.7 * far) * (d > 2400 ? 1 - smooth(2400, PACE.far, d) : 1)); n++; }
    g.instanceCount = n; this.breath.visible = n > 0 && !wet; A.needsUpdate = H.needsUpdate = true;
  },
  /* who stands in her bow calls them, in the words already written (game/crew-words.js), once for each time they are come on */
  hail(d) {
    const C = G.crewmates, f = C && C.F && C.F.sera, h = this.hull(); if (d > 1000) this.called = false; if (this.called || d > 800 || this.fled || !h || !f || !f.aboard || !f.place || f.place() !== C.S_.bow || G.talking || (G.fogK || 0) > 0.4) return;
    const o = this.origin, a = angDelta(h.yaw, Math.atan2(-(this.x - h.x - o[0]), -(this.z - h.z - o[1]))); if (Math.abs(a) > 1.25) return; this.called = true; C.said(['Sera', SAID.whales.replace('{way}', Math.abs(a) < 0.3 ? 'ahead' : a > 0 ? 'off to the left' : 'off to the right')]); C.called.whales = 1;
  },
};
const _c2 = new V3(), _n2 = new V3();
G.whales = WhaleRoad;

/* ---------------- the links (game/jumps.js). The words are drafts ---------------- */
const OFF = [34, 4];   /* of her side, where the one in the water is */
const BY = { road: { s: 1250, v: 14, set: 2 }, water: { s: 1900, v: 0, set: 0 } };
const row = (id, o) => {
  const q = onRoad(BY[id].s), b = SHIP.helm[2] + 0.74, go = BY[id].v * 1.5, yaw = q.yaw, at = id === 'road' ? [(b - go) * Math.sin(yaw), (b - go) * Math.cos(yaw), yaw] : [OFF[0] * Math.cos(yaw) + OFF[1] * Math.sin(yaw), -OFF[0] * Math.sin(yaw) + OFF[1] * Math.cos(yaw), yaw - Math.PI / 2];
  START['whales-' + id] = { zone: 'sea', x: q.x, z: q.z, yaw, v: BY[id].v, set: BY[id].set, blow: 0.3 };
  return { zone: 'sea', far: true, at, y: id === 'road' ? SHIP.quarter + 0.02 : -1.25, ...o,
    setup() { S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; S.w.day = 1; setFlag('ship', 'whales-' + id); setFlag('sea'); for (const k of ['redmouth', 'portclare', 'aurenne']) setFlag('sailed:' + k); G.Seas.build(); [G.Seas.region.origin[0], G.Seas.region.origin[1]] = [q.x, q.z]; },
    open() {
      Sail.sync(); WhaleRoad.origin = [q.x, q.z];
      if (id === 'road') { Sail.take(); const a = onRoad(BY.road.s + 800), c = Math.cos(a.yaw) * 130, n = Math.sin(a.yaw) * 130; WhaleRoad.set(a.x + c, a.z - n, a.yaw); /* (a little to the right of her masts; and the first of them blow as you look) */ WhaleRoad.all.forEach((w, i) => { if (i % 3) return; w.cy = 'up'; w.blew = false; w.long = 10; w.t = 3.2 - i * 0.16; w.blows = 3; w.y = -2.5 * w.size; }); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.1; return; }
      const X = q.x + at[0], Z = q.z + at[1], W = WhaleRoad, c = Math.cos(yaw), n = Math.sin(yaw); W.set(q.x, q.z, yaw, 1); W.still = W.swim = 20; W.mill = true; W.mx = X; W.mz = Z;
      const L = W.all.filter((w) => !w.of), w = W.all[0]; L.forEach((u, i) => { if (u === w) return; let a = i * 2.39996; const r = u.ring = (i < 7 ? 40 : i < 14 ? 62 : 86) + (u.seed - 0.5) * 7; for (let n = 0; n < 20 && Math.hypot(X + Math.cos(a) * r - q.x, Z + Math.sin(a) * r - q.z) < 34; n++) a += 0.16;   /* (none of them lies across the ship) */ u.put(X + Math.cos(a) * r, Z + Math.sin(a) * r, Math.atan2(Math.sin(a), -Math.cos(a)), -u.R.range(2, 6)); }); w.ring = 40; W.hand = 1;
      const g = 2.55 * w.size + 1.9, x = 0; w.put(X - n * 6.9 * w.size + c * (g + x), Z - c * 6.9 * w.size - n * (g + x), yaw, -1.3 * w.size); w.v = 0.1; w.friend = { k: 'lie', t: 0, lost: 0, yaw, side: -1 }; w.cy = 'up'; w.t = 3; w.long = 12; w.blew = false; w.blows = 9; W.pal = w; for (const u of W.all) if (u.of) { const [cx, cz] = W.beside(u); u.put(cx, cz, u.of.yaw, u.of.y); }
      G.cam.yaw = yaw - Math.PI / 2 - 0.35; G.cam.pitch = 0.16;
    } };
};
export const whaleJumps = ({ seasoned }) => Object.fromEntries(Object.entries({
  'sea-whales': row('road', { name: 'The whales’ road', hour: 10, what: 'Thirty great whales are half a mile ahead of your ship, going the same way. Under full sail you catch them in a minute, and they part and go under. Take in to half sail and keep near them, and they close in round you.', say: 'Full sail to catch them. Half sail to keep them.' }),
  'sea-whales-water': row('water', { name: 'In the water with the whales', hour: 10.5, what: 'Your ship has stopped and you are in the water beside one of the whales. Swim to its side and lay a hand on it with the use key. The dive key takes you under.', say: 'Swim up to its side.' }),
}).map(([k, r]) => { const own = r.setup; r.setup = () => { seasoned(); own(); }; return [k, r]; }));
