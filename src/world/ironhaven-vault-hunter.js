/* global THREE */
/* The Vault of the Tide: what swims in it (Session 3656; the plan's second question, his answer A: "Something pale swims far below you.
   Stay in too long and it comes up. It is the boss"). One creature with two lives: while there is water it is a light far down, and
   when it comes for you a shape under your feet; with the last pool gone it is a pool on the
   bottom, and then the creature of ice (`actors/ice.js`), up and fighting. It is the same body all the time, the enemy `vault:ice`.

   IN THE WATER. The light is never quite where it was last seen: it goes out, and comes up somewhere else. Its patience is `wait`
   seconds of your swimming over deep water, less the nearer the hall's middle you are, and given back twice as fast out of the water.
   Then, always in this order: `rise`, the light comes up under you; `pass`, a shape goes by beneath your feet, twice; `strike`, it
   goes for the place where you are AT THAT MOMENT, and `lead` seconds later it is there: swim on and it breaks the water behind you.
   Out of the water at any time and it goes down. It takes about a quarter of a health bar, a third at the most, never the last of it,
   and is not seen again for `rest` seconds. With the creature dead there is nothing in the water at all. */
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { theirs } from '../game/challenge.js';
import { clamp, damp, dampAngle, lerp } from '../core/util.js';
import { T } from './ironhaven-vault-plan.js';
import { ID, level, moving, isIn, topAt } from './ironhaven-vault-tide.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { WATER_U } from './ironhaven-vault-water.js';

const TAU = Math.PI * 2, D = T.deep;
export const BOSS = 'vault:ice', HUNT = { wait: 45, middle: 1.6, deep: 9, rise: 6.5, pass: 6, lead: 1.0, near: 1.9, harm: 0.27, most: 0.33, rest: 60, throw: 7, down: 27, len: 4.6 };
export const LAIR = { x: 27.5, z: 25.2, yaw: 1.57 };
export const h = { x: 20, y: 14, z: 20, a: 0.6, t: 0, state: 'deep', swum: 0, since: 99, glow: 0, want: 1, blink: 4, tail: [20, 14, 20], yaw: 0, form: 'swim', k: 0, bed: 0, did: 0, from: null, to: null, sight: 0, mark: [0, 0], perched: 0 };
/* the body as it is seen through the water: where, and how plainly (the sheet is let go thin over it: ironhaven-vault-deep.js) */
export const SEEN = { value: new THREE.Vector4(0, -40, 0, 0) };
export const boss = () => { const f = G.foes.find((q) => q.id === BOSS); return f && !f.dead ? f : null; };
export const slain = () => !!S.w.dead[BOSS];
export function calmDown() { h.state = 'deep'; h.swum = 0; h.t = 0; h.since = 99; SEEN.value.w = 0; }
const swims = (p) => Math.hypot(p.pos.x, p.pos.z) < T.R && p.wet > 1.2 && !p.dead && p.waterY - G.Zones[ID].ground(p.pos.x, p.pos.z) > HUNT.deep;

/* `dry`: is the bed bare. Called each frame after the bodies have been stepped */
export function hunter(p, dt, d, dry) {
  const f = boss(); if (!f) { WATER_U.uPale.value.w = damp(WATER_U.uPale.value.w, 0, 1, dt); SEEN.value.w = 0; return; }
  if (!f.ofVault) mount(f);
  const L = level(), here = Math.min(L, d); h.t += dt; h.since += dt;
  if (dry) { lies(f); return; }
  /* while it swims it is nobody's to fight: it cannot be struck, locked or seen by the game's own rules */
  if (h.form !== 'swim') { f.reset(); h.form = 'swim'; HER.value.z = 0; } f.gone = f.iframe = true;
  const wet = swims(p), out = !isIn(), inPool = Math.hypot(p.pos.x - D.x, p.pos.z - D.z) < D.r - 0.5, top = p.waterY;
  let gx, gy, gz, k = 0.5, sp = 0.16;
  if (wet && !(moving() && isIn()) && h.since > HUNT.rest) h.swum += dt * lerp(HUNT.middle, 1, clamp(Math.hypot(p.pos.x, p.pos.z) / 50, 0, 1)); else h.swum = Math.max(0, h.swum - (wet ? 0 : dt * 2));
  if (h.state === 'deep') {
    /* far down, going out and coming up elsewhere; or in the last pool, when that is all the water there is */
    h.blink -= dt; if (h.blink < 0) { if (h.want) { h.want = 0; h.blink = 1.6 + Math.random() * 1.4; } else { h.want = 1; h.blink = 5 + Math.random() * 5; h.a += 0.9 + Math.random() * 2.6; if (h.glow < 0.12) { place(p, out, d); h.x = goal[0]; h.y = goal[1]; h.z = goal[2]; h.tail = [h.x, h.y - 2, h.z]; } } }
    place(p, out, d); [gx, gy, gz] = goal;
    if (wet && h.swum > HUNT.wait) { h.state = 'rise'; h.t = 0; h.want = 1; say('vault_pale', null, 0.8); }
  } else if (h.state !== 'gone' && !wet) { h.state = 'gone'; h.t = 0; h.swum = 0; say('vault_pale_go', null, 0.5); }
  if (h.state === 'rise') { const u = clamp(h.t / HUNT.rise, 0, 1); gx = p.pos.x + Math.sin(h.a) * lerp(13, 5, u); gz = p.pos.z - Math.cos(h.a) * lerp(13, 5, u); gy = top - lerp(24, 7, u * u); k = lerp(0.6, 2.4, u); sp = lerp(0.3, 0.9, u); if (u >= 1) { h.state = 'pass'; h.t = 0; h.a = h.yaw; say('vault_pale', null, 0.5); } }
  else if (h.state === 'pass') {   /* along a line under the feet, out past them, round, and back under */
    const u = clamp(h.t / HUNT.pass, 0, 1), w = u * TAU; gx = p.pos.x - Math.sin(h.a) * Math.cos(w) * 8 + Math.cos(h.a) * Math.sin(w * 2) * 2.6; gz = p.pos.z - Math.cos(h.a) * Math.cos(w) * 8 - Math.sin(h.a) * Math.sin(w * 2) * 2.6; gy = top - lerp(5.2, 3.6, u); k = 5; sp = 0;
    if (u >= 1) { h.state = 'strike'; h.t = 0; h.from = [h.x, h.y, h.z]; h.mark = [p.pos.x, p.pos.z]; say('vault_pale_up', null, 1); }
  } else if (h.state === 'strike') {
    const u = clamp(h.t / HUNT.lead, 0, 1), e = u * u; gx = lerp(h.from[0], h.mark[0], u); gz = lerp(h.from[2], h.mark[1], u); gy = u < 0.4 ? lerp(h.from[1], top - 9, u / 0.4) : lerp(top - 9, top + 0.9, (e - 0.16) / 0.84); k = 30; sp = 0;
    if (u >= 1) { land(p, top); h.state = 'gone'; h.t = 0; h.swum = 0; h.since = 0; }
  } else if (h.state === 'gone') { gx = h.x - Math.sin(h.yaw) * 5; gz = h.z - Math.cos(h.yaw) * 5; gy = Math.max(D.y + 3, top - 34); k = h.since < 1 ? 0.35 + h.t * 0.9 : 1.3; if (h.t > 3) { h.state = 'deep'; h.t = 0; h.want = 0; h.blink = 2; } }
  /* it keeps to the water there is, and out of the giant's stone */
  { const r = Math.hypot(gx, gz), m = T.R - 5; if (r > m) { gx *= m / r; gz *= m / r; } const G_ = T.giant, q = Math.hypot(gx - G_.x, gz - G_.z); if (h.state === 'deep' && q < 13) { gx = G_.x + (gx - G_.x) / (q || 1) * 13; gz = G_.z + (gz - G_.z) / (q || 1) * 13; } }
  if (out && (L < 6 || inPool)) { const r = Math.hypot(gx - D.x, gz - D.z); if (r > 15) { gx = D.x + (gx - D.x) / r * 15; gz = D.z + (gz - D.z) / r * 15; } }
  const lid = h.state === 'strike' || (h.state === 'gone' && h.since < 0.9) ? 1.2 : -0.7; gy = clamp(gy, D.y + 1.4, here + lid);
  h.a += sp * dt; const ox = h.x, oy = h.y, oz = h.z; h.x = damp(h.x, gx, k, dt); h.y = Math.min(damp(h.y, gy, k, dt), here + lid); h.z = damp(h.z, gz, k, dt);
  const vx = h.x - ox, vy = h.y - oy, vz = h.z - oz, v = Math.hypot(vx, vz); if (v > dt * 0.4) h.yaw = dampAngle(h.yaw, Math.atan2(-vx, -vz), 6, dt);
  { const t = h.tail, dx = t[0] - h.x, dy = t[1] - h.y, dz = t[2] - h.z, l = Math.hypot(dx, dy, dz) || 1; if (l > HUNT.len) { t[0] = h.x + dx / l * HUNT.len; t[1] = h.y + dy / l * HUNT.len; t[2] = h.z + dz / l * HUNT.len; } }
  const close = h.state === 'pass' || h.state === 'strike' ? 1 : h.state === 'rise' ? clamp((h.t / HUNT.rise - 0.55) / 0.45, 0, 1) : h.state === 'gone' ? clamp(1 - h.t / 1.4, 0, 1) : 0;
  h.glow = damp(h.glow, h.state === 'deep' ? h.want * 0.62 : h.state === 'gone' ? 0.1 : lerp(0.95, 0.5, close), h.state === 'deep' ? 1.1 : 1.8, dt);
  const flick = 0.86 + 0.14 * Math.sin(G.t * 1.3) * Math.sin(G.t * 0.47); WATER_U.uPale.value.set(h.x, Math.min(h.y, here - 1.4), h.z, h.glow * flick * lerp(3.4, 1.5, close)); WATER_U.uPaleB.value.set(h.tail[0], Math.min(h.tail[1], here - 1.6), h.tail[2], lerp(0.95, 1.2, close));
  SEEN.value.set(h.x, h.y, h.z, damp(SEEN.value.w, close, 6, dt)); swim(f, dt, v / Math.max(dt, 1e-3), vy / Math.max(dt, 1e-3), close > 0.02 || SEEN.value.w > 0.02);
}
const goal = [0, 0, 0];
function place(p, out, d) {
  const L = level(); if (out && L < 30) { goal[0] = D.x + Math.sin(h.a) * 11; goal[2] = D.z - Math.cos(h.a) * 11; goal[1] = clamp(Math.min(L, d) - 9, D.y + 3, 12); return; }
  /* it keeps under whoever is in the water, but well to a side; under nobody it goes its own round */
  const w = swims(p) ? 0.8 : 0; goal[0] = lerp(6 + Math.sin(h.a) * 30, p.pos.x + Math.sin(h.a) * 10, w); goal[2] = lerp(8 - Math.cos(h.a) * 30, p.pos.z - Math.cos(h.a) * 10, w); goal[1] = clamp(L - HUNT.down - 6 * Math.sin(h.a * 0.7), T.FLOOR + 5, L - 6);
}
/* its body, galloping in the water */
const ST = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, mode: 'move', action: { t: 1, def: { pose: 'wheel' } }, alert: true, look: null, u: 0 };
function swim(f, dt, v, vy, show) {
  const R = f.rig.root; R.visible = show && G.zone === ID; f.ic.F.g.visible = false; if (!R.visible || dt <= 0) return;
  const pitch = clamp(Math.atan2(vy, Math.max(v, 1.5)), -1.2, 1.35), pace = clamp(v, 3, 7); ST.x = h.x; ST.y = h.y - 1.5; ST.z = h.z; ST.yaw = h.yaw; ST.vx = -Math.sin(h.yaw) * pace; ST.vz = -Math.cos(h.yaw) * pace; const fx = G.fx; G.fx = null; f.anim.update(dt, ST); G.fx = fx;
  h.pitch = damp(h.pitch || 0, pitch, 7, dt); R.rotation.x = h.pitch; R.updateMatrixWorld(true);
}
function land(p, top) {
  const [x, z] = h.mark, at = { x, y: top, z }; say('vault_strike', at, 1); G.cam.shake(clamp(1.1 - Math.hypot(p.pos.x - x, p.pos.z - z) / 14, 0, 0.9)); VAULT_U.uRing.value = Math.max(VAULT_U.uRing.value, 0.6);
  const S0 = G.fx.soft; G.fx.ripple(x, z, 3.4, 26);
  for (let i = 0; i < 260; i++) { const a = Math.random() * TAU, v = Math.random() ** 0.6, up = 4 + Math.random() * 8 * (1.2 - v); S0.emit(x + Math.cos(a) * v * 1.1, top + 0.05, z + Math.sin(a) * v * 1.1, Math.cos(a) * (0.6 + v * 3.4), up, Math.sin(a) * (0.6 + v * 3.4), 0.9 + Math.random() * 0.8, 0.025 + Math.random() * 0.06, 0.6, 0.76, 0.78, 0.7, 12, 0.3, 0.05); }
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU; S0.emit(x + Math.cos(a), top + 0.3, z + Math.sin(a), Math.cos(a) * 2, 1 + Math.random() * 3, Math.sin(a) * 2, 0.9 + Math.random() * 0.6, 0.5, 0.45, 0.58, 0.6, 0.13, 5, 1, 1.8); }
  if (p.dead || Math.hypot(p.pos.x - x, p.pos.z - z) > HUNT.near || p.wet < 1) return;
  p.hp = Math.max(1, p.hp - Math.min(HUNT.most, HUNT.harm * theirs()) * p.hpMax); G.emit('playerHurt'); say('hurt', p.pos); p.act = null; p.grounded = false; p.airT = 0; p.vel.y = HUNT.throw;
}

/* ON THE BOTTOM (Session 3967). Michael, 28 Dec 2026: "The ice horse should be a puddle at first, and take it's shape to begin the fight. Also,
   showing it's difficult rating is a giveaway that there is a monster waiting there."
   The last of the water leaves the floor in pools (ironhaven-vault-deep.js), and one of them is it. That one is too still and too dark: no drop from
   the roof rings in it, it gives back none of the day in the roof, and to one who comes close it runs, faintly, inward. Until it is stepped in it is not
   there by any rule of the game (`gone`, and so `shown` says no: game/ctx.js). Stepped in, or struck from the floor, it runs out from under the boots, draws together a few steps on, and
   climbs: a foreleg, the neck, the whole of it, and freezes from the hooves up (actors/ice-body.js, `RISE_V`). `RISE.secs`, in which it harms nobody and cannot be hurt.
   It is a pool again, whole, after a death, a rest or a save, and when its mark has left the floor. One who goes back up the stair or stands on the rim is
   let alone, and it with them: from up there it is not to be shot down. One who walks round it is come to: at the gate, or after `late` seconds on its floor */
export const RISE = { secs: 2.75, r: 2.5, on: 5.6, aside: 0.46, late: 40, gate: 41, melt: 1.5, home: 0.9 };
/* its pool as the water's own shader draws it: where, how wide, and how hard it runs inward */
export const HER = { value: new THREE.Vector4(LAIR.x, LAIR.z, 0, 0) };
const onBed = (p) => G.zone === ID && !p.dead && p.pos.y < D.y + 1.6 && Math.hypot(p.pos.x - D.x, p.pos.z - D.z) < D.r;
/* it is a pool, lying at its place: nobody's to see, lock, shoulder or hurt */
function pool(f, at) { h.form = 'pool'; h.k = h.bed = 0; f.gone = f.iframe = f.adrift = true; f.sight = 0; f.height = 0.35; f.radius = RISE.r * 0.85; f.anim.wet = null; if (!at) { HER.value.x = LAIR.x; HER.value.y = LAIR.z; } }
function whole(f) { h.form = 'whole'; f.iframe = f.adrift = false; f.height = f.k.height; f.radius = f.k.radius; f.anim.wet = null; HER.value.z = HER.value.w = 0; }
function lies(f) { WATER_U.uPale.value.w = 0; SEEN.value.w = 0; if (h.form === 'swim') { h.state = 'deep'; h.swum = 0; HER.value.z = 0; f.reset(); } }
/* where it draws itself together: a few steps on, the way one is going, on its own floor and short of the gate */
function spotFor(p, far) {
  if (far) return [HER.value.x, HER.value.y]; const a0 = Math.hypot(p.vel.x, p.vel.z) > 0.5 ? Math.atan2(-p.vel.x, -p.vel.z) : p.yaw;
  /* never straight ahead: your own back would hide it. To the side the floor is wider on */ const w = (D.x - p.pos.x) * -Math.cos(a0) + (D.z - p.pos.z) * Math.sin(a0) >= 0 ? 1 : -1;
  for (const e of [RISE.aside, -RISE.aside, 0.9, -0.9, 1.3, -1.3, 1.8, -1.8, 2.4, -2.4, Math.PI]) { const d = e * w; const x = p.pos.x - Math.sin(a0 + d) * RISE.on, z = p.pos.z - Math.cos(a0 + d) * RISE.on; if (Math.hypot(x - D.x, z - D.z) < 14.6 && x < RISE.gate - 1.5) return [x, z]; }
  return [D.x, D.z];
}
function wake(f, p, struck) {
  if (h.form !== 'pool') return; const q = HER.value; h.form = 'rise'; h.k = 0; h.from = [q.x, q.y, Math.max(q.z, 1.2)]; h.to = spotFor(p, struck && Math.hypot(p.pos.x - q.x, p.pos.z - q.y) > RISE.r + 1.5); h.did = 0;
  f.pos.set(h.to[0], D.y, h.to[1]); f.vel.set(0, 0, 0); f.yaw = f.yawTo(p); f.gone = false; f.ai = 'idle'; say('ic_rise', f.pos, 1); say('step_water', p.pos, 1.3); f.anim.wet = { floor: D.y + 0.05, sink: 3.5, front: -0.5 }; G.emit('ice-rise', f);
}
const soft = (...a) => { if (!G.noDraw && G.fx) G.fx.soft.emit(...a); }, drops = (x, y, z, n, out, up, r = 0.25) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = Math.random(); soft(x + Math.cos(a) * r * v, y + (Math.random() - 0.5) * 0.2, z + Math.sin(a) * r * v, Math.cos(a) * out * (0.4 + v), up * (0.5 + Math.random() * 0.8), Math.sin(a) * out * (0.4 + v), 0.5 + Math.random() * 0.5, 0.018 + Math.random() * 0.03, 0.6, 0.78, 0.82, 0.75, 10, 0.3, 0.05); } };
const _q = new THREE.Vector3(), sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/* `k` seconds into it: the pool runs to its place and in, the body up out of it, the frost up the body */
function rises(f, p, dt) {
  const q = HER.value, k = h.k += dt, u = sm(0, 0.6, k), x = h.to[0], z = h.to[1], w = f.anim.wet, at = (t) => h.did < t && k >= t && (h.did = t);
  q.x = lerp(h.from[0], x, u); q.y = lerp(h.from[1], z, u); q.z = lerp(h.from[2], 1.75, sm(0, 0.7, k)) * (1 - sm(1.0, 2.3, k)); q.w = sm(0, 0.15, k) * (1 - sm(1.6, 2.2, k));
  w.sink = 3.5 * (1 - sm(0.35, 1.7, k)); w.front = lerp(-0.4, 3.9, sm(1.35, 2.6, k)); f.pos.set(x, D.y, z); f.vel.set(0, 0, 0); if (k < 1.4) f.yaw = dampAngle(f.yaw, f.yawTo(p), 5, dt);
  if (k < 1.3) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = 1.4 + Math.random() * 1.3; soft(q.x + Math.cos(a) * r, D.y + 0.1, q.y + Math.sin(a) * r, -Math.cos(a) * 2.6, 0.5 + Math.random(), -Math.sin(a) * 2.6, 0.4, 0.02 + Math.random() * 0.02, 0.6, 0.78, 0.82, 0.7, 4, 0.3, 0.05); }
  if (k > 0.5 && k < 2.1 && Math.random() < 0.8) { f.anim.b[['head', 'neck', 'chest', 'fRL', 'fLL'][Math.floor(Math.random() * 5)]].getWorldPosition(_q); if (_q.y - w.sink > D.y + 0.2) drops(_q.x, _q.y - w.sink, _q.z, 3, 0.7, 0.2); }
  if (at(0.62)) { drops(x, D.y + 0.15, z, 70, 1.9, 3.4, 0.7); G.cam?.shake(0.1); }
  if (at(1.86)) { say('ic_hoof', f.pos, 1); say('ic_slam', f.pos, 0.35); drops(x - Math.sin(f.yaw) * 1.1, D.y + 0.1, z - Math.cos(f.yaw) * 1.1, 60, 2.6, 2.2, 0.5); G.cam?.shake(0.22); }
  if (at(2.16)) { f.anim.head(_q); drops(_q.x, _q.y, _q.z, 80, 3.4, 2.4, 0.35); }
  if (k >= RISE.secs) { whole(f); f.sight = h.sight; if (onBed(p)) f.aggro(); }
}
/* and down again: the frost off it from the crest, and it into its pool, which runs home */
function melts(f, dt) {
  const k = h.k += dt, u = clamp(k / RISE.melt, 0, 1), w = f.anim.wet || (f.anim.wet = { floor: D.y + 0.05, sink: 0, front: 3.9 }), q = HER.value; if (k <= dt * 1.5) { q.x = f.pos.x; q.y = f.pos.z; say('ic_crack', f.pos, 0.6); say('step_water', f.pos, 1.4); }
  w.front = lerp(3.9, -0.5, sm(0, 0.55, u)); w.sink = 3.5 * sm(0.3, 1, u); q.z = lerp(0, RISE.r * 0.8, sm(0.35, 1, u)); f.vel.set(0, 0, 0);
  if (u >= 1) { const x = q.x, y = q.y; f.reset(); q.x = x; q.y = y; }
}
G.on('dodged', (t, att) => { if (t && t.ofVault && h.form === 'pool' && att === G.player && onBed(att)) { drops(HER.value.x, D.y + 0.1, HER.value.y, 30, 1.6, 2.4, 0.8); wake(t, att, true); } });   /* a blow, an arrow or a dart that goes into it */
/* what the enemy asks before it thinks, each step, once it is out of the water */
function mount(f) {
  f.ofVault = true; f.hid = () => h.form !== 'whole'; h.sight = f.sight; const leash = f.leash, upd = f.update.bind(f), an = f.anim.update.bind(f.anim), reset = f.reset.bind(f); h.form = 'swim'; f.home.yaw = LAIR.yaw;
  f.reset = () => { reset(); if (f.dead) return; pool(f); };   /* put back, however it comes to be: it is water */
  f.update = (dt) => {
    if (h.form === 'swim' || f.dead) { upd(dt); return; }
    const p = G.player, on = onBed(p), q = HER.value;
    if (h.form === 'pool') {
      upd(dt); const d = Math.hypot(p.pos.x - q.x, p.pos.z - q.y); h.bed = on ? h.bed + dt : 0; q.x = damp(q.x, LAIR.x, RISE.home, dt); q.y = damp(q.y, LAIR.z, RISE.home, dt); q.z = damp(q.z, RISE.r, 1.6, dt); q.w = damp(q.w, on ? 0.3 * clamp((7 - d) / 3, 0, 1) : 0, 3, dt);
      if (on && ((d < q.z * 0.8 && p.grounded) || p.pos.x > RISE.gate || h.bed > RISE.late)) wake(f, p, false); return;
    }
    if (h.form === 'rise') { rises(f, p, dt); f.sight = h.form === 'rise' ? 0 : h.sight; upd(dt); if (h.form === 'rise') { f.pos.set(h.to[0], D.y, h.to[1]); f.ai = 'idle'; } return; }
    if (h.form === 'melt') { f.sight = 0; const { x, z } = f.pos; f.ai = 'idle'; upd(dt); f.pos.set(x, D.y, z); melts(f, dt); return; }
    h.perched = on ? 0 : h.perched + dt; f.sight = h.sight; f.leash = h.perched > 4 ? -1 : leash; upd(dt);
    for (const i of f.ic.ice) if (!i.up) { i.up = true; i.y += 0.04; }   /* what freezes is the top of the water, not the stone under it */
    if (f.ai !== 'fight' && !f.dead) { h.form = 'melt'; h.k = 0; f.iframe = f.adrift = true; f.act = null; f.release(); if (G.boss === f) G.boss = null; if (p.target === f) p.target = null; }
  };
  f.anim.update = (dt, s) => { an(dt, h.form === 'rise' && s.mode !== 'dead' ? { ...s, mode: 'move', alert: true, vx: 0, vz: 0, look: h.k > 1.9 ? s.look : null, action: { t: h.k, def: { pose: 'rise' } } } : h.form === 'melt' && s.mode !== 'dead' ? { ...s, mode: 'move', alert: true, vx: 0, vz: 0, look: null, action: null } : s); };
}
