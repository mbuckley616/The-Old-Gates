/* global THREE */
/* THE GATE ANSWERS (Session 3833). Michael, 27 Dec 2026: "I don't like touching the carving as being the trigger to activate the water. That doesn't
   make sense to me." So nothing down there is touched any more. The creature is what kept water's gate shut: when it falls, the gate wakes by itself.

   WAKING, `BEAT` in seconds from the creature's death: the day goes out of the hall and its sounds with it, and the creature's own light leaves
   it and goes to the gate; every line of the writing in the Vault lights in turn, the furthest first, and runs down into the last pool and in at the
   gate's foot; the ice before it breaks; its spine parts, from the foot to the heads and the
   round sign with it, and between the two leaves of it the water stands upright: a sheer wall as tall as the gate, running upward, with some other day behind it.
   OPEN: it hums, the lines of the floor go on running to it, and it waits. That is the state of every world where the creature is dead (`slain`): nothing
   of the waking is saved, so a player who walks off, dies, or loads finds it standing open.
   ANSWERING: one walks into it. Its light goes into them (`gift`; the world's flag `water_answered`, and `gatelight` on the bus, from the instant they step in),
   and then it lets go its water, which carries them home (ironhaven-vault-home.js). To step in again is to be carried home again, and no more.

   The view is never touched. The state is read by the last pool (`iceGone`) and the hall's own light (`dark`); the stone is ironhaven-greatgate.js's */
import { G, say } from '../game/ctx.js';
import { S, setFlag, flag } from '../game/state.js';
import { lightInto } from '../game/earned.js';
import { Moment } from '../fx/awaken.js';
import { BEAT as BEAT_OF, HOLD, LATE } from '../fx/awakentimes.js';
import { U, HEAD, FOG } from '../render/shared.js';
import { T } from './ironhaven-vault-plan.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { DEEP_U } from './ironhaven-vault-basin.js';
import { BELL_U } from './ironhaven-greatgate-stone.js';
import { boss, slain } from './ironhaven-vault-hunter.js';
import { moving, isIn, ringTide } from './ironhaven-vault-tide.js';
import { setOff } from './ironhaven-vault-home.js';

const D = T.deep, Q = T.heart, clamp = (x) => Math.max(0, Math.min(1, x)), ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
/* the water between the leaves: where its face is, how far in from the leaves' own faces, half its width once they are open, and its height. `y`: the middle of the part a body meets */
export const SHIFT = 2.7, WALL = { d: 2, x: Q.front + 2, z: Q.z, y: D.y + 6, foot: D.y + Q.rise, top: D.y + 46, hw: 0.95 + SHIFT };
/* the dark; the creature's light on its way; the lines running, from the roof to the gate; the gate is reached and the ice goes; its stones part; and all is still */
export const BEAT = { dark: [1.5, 3.2], leaves: [2.0, 4.3], call: [2.9, 6.9], reach: 6.9, part: [7.4, 11.6], light: [7.8, 13.0], stand: [7.3, 12.4], day: [12.2, 16.5], done: 17 };
const FAR = 120;
export const Wake = { t: 1e9, who: null, was: null, g: null, hit: 0, parts: null };
const open = () => Wake.t >= BEAT.done, lit = () => ramp(Wake.t, ...BEAT.light);
/* whether the ice before it is gone, 0 to 1: what the last pool asks */
export const iceGone = () => (slain() ? (Wake.was === false ? 0 : ramp(Wake.t, BEAT.reach - 0.1, BEAT.reach + 0.5)) : 0);
export const standsOpen = () => slain() && Wake.t >= BEAT.part[1];
/* the day in the hall while it wakes: it goes out, and comes back once the gate has opened */
const gloom = () => ramp(Wake.t, ...BEAT.dark) * (1 - ramp(Wake.t, ...BEAT.day));
export function dark(L) { const k = gloom(); if (k <= 0) return; L.ambI *= 1 - 0.82 * k; L.keyI *= 1 - 0.95 * k; }

/* ---- the water that stands in it */
/* a wall of it, running UPWARD. It is looked into, not at: the ray goes on behind its face, and the light and what passes are so far back in it, and move so as one walks */
export function door() {
  const { x, z, foot, top, hw } = WALL, H = top - foot + 0.3, W = hw * 2 + 0.3, g = new THREE.PlaneGeometry(W, H), m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uTide: DEEP_U.uTide, uUp: { value: 0 }, uLit: { value: 0 }, uGap: { value: 1 }, uHit: { value: new THREE.Vector3(0, -3, 99) }, uPass: { value: new THREE.Vector4(-99, 0, 40, 1) } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vP; varying vec3 vW; void main(){ vP = vec2(position.x, position.y + ${(H / 2).toFixed(2)}); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HEAD}\n${FOG}
uniform sampler2D noiseTex; uniform float uTide; uniform float uUp; uniform float uLit; uniform float uGap; uniform vec3 uHit; uniform vec4 uPass; varying vec2 vP; varying vec3 vW;
float tx(vec2 p){ return texture2D(noiseTex, p).g; }
float rx(vec2 p){ return texture2D(noiseTex, p).r; }
void main(){
  /* it climbs as it wakes, and at its head it always comes to pieces and goes up as spray */
  float torn = rx(vec2(vP.x * 0.06, uTime * 0.10)) - 0.5 + 0.6 * (tx(vec2(vP.x * 0.21, vP.y * 0.02 - uTime * 0.35)) - 0.5), top = mix(-1.5, ${(H - 2.6).toFixed(2)}, uUp) + torn * 5.0; if (vP.y > top) discard;
  float lip = exp(-(top - vP.y) * 0.9), edge = uGap - abs(vP.x);
  float hd = length(vP - uHit.xy), hit = exp(-pow((hd - uHit.z * 4.6) / 0.24, 2.0)) * exp(-uHit.z * 1.3) * 0.4 + exp(-hd * 1.6) * exp(-uHit.z * 1.1) * 0.8;
  /* the skin: threads and sheets of it, drawn out tall, going up, the quick ones over the slow */
  float bend = (tx(vec2(vP.x * 0.05, vP.y * 0.012 - uTime * 0.03)) - 0.5) * 1.6; float u = vP.x + bend * 0.5;
  float s0 = tx(vec2(u * 0.060, vP.y * 0.0085 - uTime * 0.055)), s1 = rx(vec2(u * 0.170 + 0.3, vP.y * 0.016 - uTime * 0.135)), s2 = tx(vec2(u * 0.430 + 0.7, vP.y * 0.030 - uTime * 0.30));
  float sheet = smoothstep(0.40, 0.78, s0), thread = smoothstep(0.60, 0.86, s1) * 0.7 + smoothstep(0.62, 0.88, s2) * 0.5;
  /* and through it: how far one has looked to a thing far behind the face, bent as water bends it, and shaken by the skin */
  vec3 dir = normalize(vW - cameraPosition); vec2 go = vec2(dir.z, dir.y) / max(dir.x, 0.2) * 0.78, wob = vec2(s0 - 0.5, s1 - 0.5) * 2.2 + (vP - uHit.xy) / max(hd, 0.2) * hit;
  vec2 a = vP + go * 14.0 + wob * 0.7, b = vP + go * uPass.z + wob * vec2(0.5, 0.8), c = vP + go * 70.0 + wob * 2.6;
  /* the day of some other place, seventy metres in: a broad brightness high up, and what comes down out of it in shafts */
  float day = exp(-dot((c - vec2(-7.0, 44.0)) * vec2(0.036, 0.024), (c - vec2(-7.0, 44.0)) * vec2(0.036, 0.024))), sl = c.x + c.y * 0.30, sh = smoothstep(0.40, 0.76, tx(vec2(sl * 0.0105 + uTime * 0.0016, c.y * 0.0011 - uTime * 0.002)) * 0.7 + tx(vec2(sl * 0.031 - uTime * 0.003, 0.37)) * 0.34), low = smoothstep(-26.0, 52.0, c.y);
  float near = tx(vec2(a.x * 0.022 - uTime * 0.004, a.y * 0.018 - uTime * 0.017));
  vec3 back = mix(vec3(0.001, 0.014, 0.024), vec3(0.006, 0.082, 0.102), low * (0.4 + 0.8 * near)) + vec3(0.03, 0.36, 0.36) * day * (0.22 + 0.9 * sh) + vec3(0.62, 1.10, 0.95) * day * day * (0.30 + 0.85 * sh) + vec3(0.012, 0.13, 0.14) * sh * low;
  /* something goes by in there. How far on it is, how high, how deep in, and which way it is going */
  { vec2 q = vec2((b.x - uPass.x) * uPass.w, b.y - uPass.y); float along = q.x / 21.0, w = 0.8 * sin(along * 2.6 - uTime * 0.55) * smoothstep(0.5, -1.0, along); q.y += 0.021 * (q.x - 3.0) * (q.x - 3.0) - w - 1.6;
    float body = 5.2 * sqrt(max(1.0 - pow(max(along, 0.0), 2.4), 0.0)) * pow(clamp(1.0 + min(along, 0.0) * 0.86, 0.0, 1.0), 1.3); float sd = abs(q.y + 0.25 * body) - body - 0.9 * exp(-pow((q.x + 5.0) / 3.2, 2.0)) * step(0.0, q.y); sd = max(sd, abs(q.x) - 21.0);
    vec2 fl = q - vec2(6.0, -4.2); fl = vec2(fl.x * 0.86 + fl.y * 0.5, -fl.x * 0.5 + fl.y * 0.86 + 0.10 * fl.x * sin(uTime * 0.4)); sd = min(sd, (length(fl * vec2(0.42, 0.12) + vec2(0.0, 0.6)) - 1.0) * 1.6);
    vec2 tl = q - vec2(-19.5, 0.0); sd = min(sd, max(abs(tl.y) - 0.5 - max(-tl.x, 0.0) * 0.75, max(tl.x - 1.0, -tl.x - 5.0 + abs(tl.y) * 0.25)));
    back = mix(back, back * 0.13 + vec3(0.0, 0.012, 0.016), 0.92 * smoothstep(1.4, -1.2, sd)); }
  /* what is carried up in it, near the face */
  { vec2 q = vec2(a.x * 0.9 + 0.4 * sin(uTime * 0.23 + a.y * 0.3), a.y * 0.9 - uTime * 0.7), k = floor(q); float h = texture2D(noiseTex, k * 0.0731 + 0.13).a; vec2 f = fract(q) - 0.5 - (vec2(h, fract(h * 17.0)) - 0.5) * 0.7; back += vec3(0.4, 0.85, 0.75) * smoothstep(0.05, 0.0, length(f)) * step(0.62, h) * (0.2 + 0.8 * day); }
  /* it is thickest where it springs out of the floor and along the two straight edges of the stone, and white there */
  float fringe = exp(-max(edge, 0.0) * 3.2) * (0.35 + 0.9 * s2), root = exp(-vP.y * 0.75) * (0.4 + 0.9 * s1), white = fringe * 0.75 + root * 0.8 + lip * 0.8;
  vec3 col = back * (0.72 + 0.5 * sheet); col += vec3(0.10, 0.52, 0.47) * (thread * (0.10 + 0.55 * day) + sheet * 0.03); col *= 0.08 + 0.92 * uLit;
  col += vec3(0.20, 0.70, 0.60) * white * (0.22 + 0.55 * uLit) + vec3(0.7, 1.5, 1.25) * hit;
  vec3 V = cameraPosition - vW; float deep = uTide - vW.y, dist = length(V), thr = deep > 0.0 ? (V.y > deep ? dist * deep / max(V.y, 0.01) : dist) : 0.0; col *= exp(-thr * vec3(0.10, 0.030, 0.034));
  gl_FragColor = vec4(applyFog(max(col, 0.0), vW), 1.0);
}` }));
  m.name = 'greatgate:water'; m.position.set(x, foot + H / 2, z); m.rotation.y = -Math.PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; m.visible = false; m.userData.tris = 2; return m;
}
/* what goes by, far in: once soon after it opens, and then seldom; the second time the other way, higher and further off. Seen, and nothing else: it is no enemy and has no name */
let seen = 0; const GOES = [[13, 17, 34, 1], [66, 30, 52, -1]], ROUND = 150;
function passes(u, dt, L) { seen = L < 0.3 ? 0 : (seen + dt) % ROUND; u.x = -999; for (const [at, y, far, way] of GOES) { const k = (seen - at + 11) / 22; if (k > 0 && k < 1) u.set((k * 2 - 1) * (far * 0.6 + 34) * way, y, far, way); } }
/* handed over by the gate as it is built: the two leaves of its spine (each its stone and its writing), what stops one while they are shut, and once they are open */
export function hang(parts) { Wake.parts = parts; Wake.was = null; Wake.who = null; }

/* ---- */
const spot = { x: WALL.x, y: WALL.y, z: WALL.z }, foot = { x: Q.front - 1, y: D.y + 2, z: Q.z }, from = new THREE.Vector3(D.x, D.y + 1.1, D.z), _v = new THREE.Vector3();
const once = (t, dt, at) => t >= at && t - dt < at;
export function waken() { Wake.t = 0; Wake.was = true; const f = boss(); if (f) from.set(f.pos.x, D.y + 1.1, f.pos.z); else from.set(D.x, D.y + 1.1, D.z); }
function wake(p, dt) {
  const t = Wake.t, F = G.fx, near = p.pos.y < T.FLOOR + 3 && !p.dead;
  if (!near && t < BEAT.done) { Wake.t = 1e9; return; }   /* nobody is there to see it: it stands open */
  if (once(t, dt, BEAT.dark[0])) say('gate_breath', null, 0.9);
  if (once(t, dt, BEAT.call[0])) say('gate_call', null, 1);
  if (once(t, dt, BEAT.reach)) { say('ic_shatter', foot, 1); say('vault_bell_great', foot, 0.8); G.cam.shake(0.45); shards(F); }
  if (once(t, dt, BEAT.part[0])) say('gate_part', foot, 1);
  if (once(t, dt, BEAT.part[1])) { say('gate_open', null, 1); G.cam.shake(0.3); }
  if (dt <= 0 || !F) return;
  /* the creature's light leaves it, along the floor, to the gate's foot */
  const k = ramp(t, ...BEAT.leaves); if (t > BEAT.leaves[0] - 0.8 && t < BEAT.leaves[1]) for (let i = Math.round(dt * 620); i-- > 0;) {
    const e = Math.max(0, k - Math.random() * 0.16), a = Math.random() * 6.283, w = 0.25 + 1.1 * Math.sin(Math.PI * Math.min(1, e * 1.4)); _v.lerpVectors(from, foot, e); const y = _v.y + Math.sin(e * Math.PI) * 1.6;
    F.glow.emit(_v.x + Math.cos(a) * w * 0.4, y + Math.sin(a) * w * 0.5, _v.z + Math.sin(a + 1) * w, (foot.x - from.x) * 0.12, rnd(0.4), (foot.z - from.z) * 0.12, 0.5 + Math.random() * 0.7, 0.07 + Math.random() * 0.13, 0.45, 1.5, 1.8, 1, -0.1, 0.6); }
  /* the stones go: grit from over them, and water let out from between */
  if (t > BEAT.part[0] && t < BEAT.part[1]) { const s = shift(); for (let i = Math.round(dt * 130); i-- > 0;) { const e = Math.random() < 0.5 ? -1 : 1, u = 0.95 + s + rnd(0.3), y = D.y + 3 + Math.random() * 24; F.soft.emit(Q.front - 0.3 + rnd(0.3), y, Q.z + e * (u + Math.random() * 3), -0.6 - Math.random(), -0.5, rnd(0.5), 1.4, 0.05 + Math.random() * 0.05, 0.42, 0.5, 0.48, 0.6, 9, 0.2); }
    for (let i = Math.round(dt * 220); i-- > 0;) { const u = rnd(0.95 + s); F.soft.emit(Q.front - 0.2, WALL.foot + Math.random() * 0.6, Q.z + u, -2 - Math.random() * 3, 0.6 + Math.random(), rnd(0.8), 0.8, 0.12, 0.4, 0.62, 0.62, 0.35, 7, 0.6, 1.4); } }
}
function shards(F) { if (!F) return; for (let i = 0; i < 190; i++) { const a = Math.random() * 6.283, z = Q.z + rnd(6.4), x = D.x + 19.4 + rnd(0.7), y = D.y + 0.3 + Math.random() * 5; F.soft.emit(x, y, z, -2.5 * Math.random() - 0.5, Math.random() * 3, rnd(2.4), 1.1 + Math.random() * 0.6, 0.04 + Math.random() * 0.1, 0.5, 0.78, 0.86, 0.85, 10, 0.2); if (i % 3 === 0) F.glow.emit(x, y, z, Math.cos(a) * 3, Math.random() * 3, Math.sin(a) * 3, 0.7, 0.06, 0.3, 1.0, 1.1, 1, 2, 0.8); } }
/* how far each leaf has gone: it starts hard, and is set down softly */
const shift = () => { const k = clamp((Wake.t - BEAT.part[0]) / (BEAT.part[1] - BEAT.part[0])); return SHIFT * (k < 0.12 ? 0.02 * ramp(k, 0, 0.05) : 0.02 + 0.98 * ramp(k, 0.12, 1)); };

/* ---- stepping in. Water's light goes into whoever stands there: the old stones' own moment, played with no stone (`lightInto`, game/earned.js; Session 3826).
   It holds the body, for GIFT seconds, and shows; what it means is saved before it is begun */
const GIFT = HOLD + LATE, HOME = BEAT_OF.gift + LATE;   /* as long as an old stone's (Session 3874) */
function step(p) {
  const first = !flag('water_answered'); Wake.g = { t: 0, first, long: first ? GIFT : 0.5 }; Wake.parts.water.material.uniforms.uHit.value.set(p.pos.z - WALL.z, p.pos.y + 1.1 - WALL.foot, 0); BELL_U.uFrom.value.set(WALL.x, WALL.y, WALL.z);
  if (!first) { say('gate_touch', p.pos, 0.8); return; }
  setFlag('water_answered'); setFlag('vault_carving'); /* (what the last carving was read for, for whoever builds what it is for: docs/regions/ironhaven-dungeons.md) */ say('gate_gift', null, 0.45); G.emit('gatelight', 'water'); G.emit('save');
  lightInto({ zone: G.zone, heart: [WALL.x - 0.12, p.pos.y + 1.45, p.pos.z], floor: p.pos.y, magic: 'water', into: 'body', long: true });
}
function answering(p, dt) {
  const g = Wake.g, was = g.t; g.t += dt; if (p.dead || moving() || !slain()) { end(p); return; }
  if (g.first && once(g.t, dt, HOME)) VAULT_U.uRing.value = 1;
  if (was < g.long && g.t >= g.long) { end(p); letGo(p); }
}
const end = (p) => { Wake.g = null; p.rapt = false; };
/* it lets go its water */
function letGo(p) {
  if (moving() || isIn()) return; setOff(); ringTide(); Wake.hit = G.t; BELL_U.uFrom.value.set(WALL.x, WALL.y, WALL.z); VAULT_U.uRing.value = 1; say('gate_flood', null, 1); say('vault_bell_great', null, 0.6); G.cam.shake(0.5); p.vel.x -= 4; G.emit('save');
}
function flood(dt) {
  const F = G.fx, k = 1 - clamp((G.t - Wake.hit - 5) / 4); if (!F || k <= 0 || dt <= 0) return;
  for (let i = Math.round(dt * 420 * k); i-- > 0;) { const u = rnd(3.1), y = WALL.foot + Math.random() ** 2 * 2.4; F.soft.emit(WALL.x - 0.1, y, Q.z + u, -4 - Math.random() * 5, 0.4 + Math.random() * 1.6, u * 0.5 + rnd(0.6), 1.1, 0.16 + Math.random() * 0.2, 0.42, 0.66, 0.66, 0.4, 7, 0.4, 1.6); }
}

/* each frame one is in the Vault. `still`: the last pool has gone down, so one can walk there */
export function tickWake(p, dt, still) {
  const P = Wake.parts; if (!P) return; const dead = slain(); if (Wake.who !== S.w) { Wake.who = S.w; Wake.was = null; Wake.hit = -99; if (Wake.g) end(p); }
  if (dead && Wake.was === false) waken(); else if (dead !== Wake.was) Wake.t = dead ? 1e9 : -1; Wake.was = dead;
  if (dead && Wake.t < 1e8) { Wake.t += dt; wake(p, dt); }
  const t = Wake.t, s = dead ? shift() : 0, up = dead ? ramp(t, ...BEAT.stand) : 0, L = dead ? lit() : 0, calling = dead && t < 1e8 ? ramp(t, BEAT.dark[0], BEAT.dark[1]) * (1 - ramp(t, BEAT.day[0], BEAT.day[1])) : 0, dim = dead ? gloom() : 0, wait = dead && still && !isIn() ? ramp(t, BEAT.reach, BEAT.day[1]) : 0;
  if (P.s !== s) { P.s = s; for (const e of [0, 1]) for (const m of P.leaves[e]) { m.matrix.makeTranslation(0, 0, (e ? 1 : -1) * s); m.matrixWorldNeedsUpdate = true; } }
  const half = s > SHIFT * 0.45; for (const b of P.shut) b.dead = half; for (const b of P.open) b.dead = !half;
  P.water.visible = up > 0.001; const u = P.water.material.uniforms; u.uUp.value = up; u.uGap.value = 0.95 + s; passes(u.uPass.value, dt, L); u.uHit.value.z += dt; const g = Wake.g, full = g && g.first ? 1 + 0.9 * ramp(g.t, 0.2, HOME - 0.2) : 1; u.uLit.value = L * full * (0.93 + 0.07 * Math.sin(G.t * 0.9));
  /* the light it throws, and the writing: uCall is where the front of it has got to, how quiet the rest is, how much of all this there is, and how much the lines run home */
  VAULT_U.uDoor.value = (0.10 * ramp(t, BEAT.part[0], BEAT.part[0] + 0.6) + 0.9 * L) * (dead ? 1 : 0) * full; const c = clamp((t - BEAT.call[0]) / (BEAT.call[1] - BEAT.call[0])); VAULT_U.uCall.value.set(FAR * (1 - c) ** 1.35 - (c >= 1 ? 30 * (t < 1e8 ? t - BEAT.reach : 1) : 0), 0.045 + 0.955 * ramp(t, BEAT.reach, BEAT.part[1]), calling, wait * (flag('water_answered') ? 0.4 : 1));
  VAULT_U.uEye.value.w *= 1 - 0.93 * dim; Wake.heart = dead ? 0.5 + 0.5 * L + (t < 1e8 ? 1.6 * ramp(t, BEAT.reach - 0.3, BEAT.reach) * (1 - ramp(t, BEAT.reach, BEAT.part[1])) : 0) : 0.5; Wake.heart *= 1 - 0.75 * dim * (1 - ramp(t, BEAT.call[1] - 1.5, BEAT.reach));
  quiet(dim);
  if (dead && L > 0.02 && G.sound && G.sound.hold) { const d = Math.hypot(p.pos.x - spot.x, p.pos.y - spot.y, p.pos.z - spot.z); G.sound.hold('gatehum', L * clamp(1.15 - d / 46), clamp(1 - d / 24)); if (d < 60 && !flag('water_answered')) Moment.hear('water'); /* the music it gives to */ }
  if (g) answering(p, dt); else if (still && !p.dead && standsOpen() && !moving() && !isIn() && p.pos.x > WALL.x - 0.75 && Math.abs(p.pos.z - WALL.z) < WALL.hw && p.pos.y < WALL.y && G.control) step(p);
  if (G.t - Wake.hit < 10) flood(dt);
}
let hushed = false;
function quiet(k) { if (k <= 0.001 && !hushed) return; if (G.sound && G.sound.duck) G.sound.duck(k * 0.9); const on = k > 0.05; if (on) G.music = 'none'; else if (G.music === 'none') G.music = null; hushed = k > 0.001; }
