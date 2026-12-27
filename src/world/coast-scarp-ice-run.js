/* global THREE */
/* What happens in the ice behind the Coast's falls (Session 3811; docs/story/the-sitters.md, row 4): a great creature of ice holds the
   gallery, and runs the length of it at whoever is in it. The niches are where one stands while it goes by. At the end is an old
   stone; one who has touched it can turn to water, and must, because the chamber has no niche: stand, let it come, and be water as it
   reaches you. It cannot stop. It goes out through the wall of ice, over the shelf and into the pool, and never comes back.

   It is the body of the ice creature (actors/ice.js) and none of its fight: no health bar, and nothing that is done to it counts. Its
   way up and down is moved here by hand (`drive`), so it is where the clock says whoever looks. What it does to you is one blow
   through `strike`, as every blow is, and what lets it through you is the move's own moment of not being there (`iframe`) and no
   rule of this place. A roll has such a moment too, and is no way past eight hundred pounds of ice in a gallery: whoever is not water
   is pushed along before it, and asked again a step later.

   So that nobody is stuck: a niche is never more than ten metres off; a blow in the gallery throws you back toward the way in; one in
   the chamber leaves you alive with a point of health, and it comes again for as long as you like. Every number is a first guess */
import { G, say } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { KIT } from '../core/audio.js';
import { strike } from '../game/combat.js';
import { theirs } from '../game/challenge.js';
import { seize, take, fling, canTake } from '../actors/taken.js';
import { addSpot } from '../game/play.js';
import { earnStone, hasMove, setMove } from '../game/earned.js';
import { angDelta, clamp, damp, smooth } from '../core/util.js';
import { Zones } from './collide.js';
import { U } from '../render/shared.js';
import * as Land from './land.js';
import * as P from './coast-plan.js';
import { ICE, ICE_U, DRIPS, buildIceCave, floorY, inGallery, inRoom, inside, field } from './coast-scarp-ice.js';

const V3 = THREE.Vector3, I = ICE, W = Math.PI / 2, E = -Math.PI / 2, rnd = (a) => (Math.random() - 0.5) * 2 * a, TAU = Math.PI * 2;
export const BEAST = 'coast:scarp:ice', FLAG = 'coast:scarp:ice:gone';
/* seconds of its warning, of its turn and of its wait after the stone is touched; its pace, metres a second; how far from the end of its
   run it begins to pull up; what a blow takes, of the most health you have; how far out of its way is safe */
export const RUN = { tell: 1.5, turn: 1.7, first: 3.2, again: 0.5, pace: 13, back: 8, brake: 3, front: 1.55, rear: 1.2, harm: 0.3, soft: 0.1, clear: 1.3, half: -612, flare: 0.5 };
const POST = I.room.x - 0.9, FAR = I.meet.x + 0.3, STOP = I.wall - 2.2;   /* its breast to the ice: there is no end of the chamber it does not reach */

const { def, tone, hiss, filt, j } = KIT;
def('ice_breath', 2.6, 0.5, (v, t, p) => { hiss(v, t, { buf: 'brown', f: 240 * p, to: 150 * p, q: 0.9, dur: 1.1, a: 0.4, hump: 1, vol: 0.7 }); hiss(v, t + 1.15, { buf: 'pink', f: 420 * p * j(), to: 190 * p, q: 0.8, dur: 1.3, a: 0.12, vol: 0.5 }); tone(v, t + 1.1, { type: 'sawtooth', f: 46 * p, to: 34 * p, dur: 1.1, a: 0.15, hump: 1, vol: 0.12, dest: filt(v, 'lowpass', 180, 1) }); });
def('ice_scrape', 0.7, 0.2, (v, t, p) => { hiss(v, t, { ft: 'bandpass', f: 1700 * p * j(), to: 900 * p, q: 3, dur: 0.38, a: 0.03, hump: 1, vol: 0.45 }); tone(v, t, { type: 'triangle', f: 210 * p, to: 120 * p, dur: 0.3, a: 0.02, vol: 0.2 }); });
def('ice_drip', 0.6, 0.3, (v, t, p) => { tone(v, t, { f: 900 * p * j(), to: 1500 * p, dur: 0.07, a: 0.002, vol: 0.22 }); tone(v, t + 0.05, { f: 1450 * p, to: 1100 * p, dur: 0.16, a: 0.002, vol: 0.08 }); });
def('ice_stone', 2.4, 0.6, (v, t, p) => { for (const [f, d, k] of [[294, 0, 0.2], [440, 0.05, 0.14], [587, 0.12, 0.1], [880, 0.2, 0.05]]) tone(v, t + d, { f: f * p, dur: 1.9 - d, a: 0.02, vol: k }); });
def('ice_wind', 3.4, 0.7, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 300 * p * j(), to: 620 * p, q: 2.2, dur: 3, a: 1.3, hump: 1, vol: 0.4 }); hiss(v, t + 0.4, { buf: 'pink', f: 820 * p, to: 540 * p, q: 5, dur: 2.2, a: 0.9, hump: 1, vol: 0.12 }); });

/* the place as it was built, the enemy, and how it goes: `st` what it is doing and `t` for how long; `dir` 1 toward the chamber;
   `far` which end it is at or going to; `on` the stone has been touched */
const R = { place: null, f: null, st: 'wait', t: 0, dir: -1, x: POST, z: I.z, y: I.y, yaw: W, v: 0, stop: FAR, on: false, onT: -9, tries: 0, met: null, breath: 0, scrape: 0, hush: -9, wash: null, idle: 0, slid: null, slick: null, flared: false, out: null, shards: null, wind: 4, drip: DRIPS.map((_, i) => i * 0.7), seen: false };
export const IceRun = R;
const SLIDE = 1.9;   /* how fast a body thrown down the ice comes to rest: it goes as far as the turning place, or nine metres */
const gone = () => !!S.w.flags[FLAG];
const to = (st) => { R.st = st; R.t = 0; };
const waterNow = (p) => { const w = G.schoolsOf && G.schoolsOf.pw; return !!(G.schools && w && w.kind === 'flow' && p.iframe); };
const dodgeKey = () => (G.Input && G.Input.usedPad ? 'B' : 'Q');

/* THE STONE. What it gives is the move itself, for good (`earnStone`, game/earned.js; Session 3809); this place draws the stone. One who
   has the move already, from a try they walked away from or a save made half way, touches it again to call the creature on */
const had = () => hasMove('uisce', 'dodge'), clearOf = () => R.x < I.x1 - 3;
function touch() {
  if (R.on || gone()) return; R.on = true; R.onT = G.t; R.tries = 0; if (had()) setMove('dodge', 'uisce'); say('ic_break', G.player.pos, 0.6); say('ice_stone', G.player.pos, 1);
  const p = R.place; p.skin.visible = false; burst(I.stone.x, I.y + 1, I.stone.z, 26, 1.4); ICE_U.uGreen.value = 1.2; if (R.st === 'guard') R.t = 0; R.say = { t: G.t + 1.4, text: line() };
}
const line = () => `When it reaches you, press ${dodgeKey()}: you turn to water, and it goes through you`;

/* ---- it, moved by hand */
const ST = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, mode: 'move', action: null, alert: true, look: null, u: 0 }, CHARGE = { pose: 'charge', lunge: [RUN.tell, 99], dur: 200 }, BLOWN = { pose: 'charge', lunge: [-1, 0], dur: 2.2 }, WHEEL = { pose: 'wheel' };
const act = { t: 0, def: CHARGE };
function show(f, dt) {
  const v = R.v, s = ST; s.x = R.x; s.y = R.y; s.z = R.z; s.yaw = R.yaw; s.vx = -Math.sin(R.yaw) * v; s.vz = -Math.cos(R.yaw) * v; s.look = v < 1 && G.player.zone === 'coast' ? G.player.pos : null;
  s.action = R.st === 'tell' ? (act.def = CHARGE, act.t = R.t, act) : R.st === 'go' || R.st === 'out' ? (act.def = CHARGE, act.t = RUN.tell + 0.2 + R.t, act) : R.st === 'turn' ? (R.t < 0.7 ? (act.def = BLOWN, act.t = R.t, act) : (act.def = WHEEL, act.t = 1, act)) : null;
  f.pos.set(R.x, R.y, R.z); f.yaw = R.yaw; f.vel.set(s.vx, 0, s.vz); f.grounded = true; f.anim.update(dt, s);
}
function restart(side) { R.dir = side ? 1 : -1; R.x = side ? FAR : POST; R.yaw = side ? E : W; R.z = I.z; R.y = floorY(R.x); R.v = 0; R.on = false; R.met = null; R.idle = 0; R.tries = 0; R.out = null; to(side ? 'guard' : 'wait'); if (R.place && !gone()) R.place.skin.visible = !had(); }
/* run for the other end, or for the middle of the gallery when it has been at the stone's own chamber */
function ready() { R.dir = R.x < (POST + FAR) / 2 && Math.abs(R.x - POST) > 3 ? 1 : -1; to('tell'); R.scrape = 0; R.met = null; R.flared = false; say('ic_gather', at(), 0.8); if (R.dir > 0 && R.on) G.player.mp = Math.max(G.player.mp, Math.min(G.player.mpMax, 12)); /* the stone's gift is never out of reach for want of magicka */ }
const _at = new V3(), at = () => _at.set(R.x, R.y + 1.5, R.z);

function drive(f, dt) {
  const p = G.player, here = p.zone === 'coast' && !p.dead, px = p.pos.x, pz = p.pos.z, low = here && p.pos.y < I.y + 5 && p.pos.y > I.y - 2.5, room = low && inRoom(px, pz), hall = low && !room && (inGallery(px, pz) || Math.hypot(px - I.meet.x, pz - I.meet.z) < I.meet.r + 0.2);
  f.rig.root.visible = G.zone === 'coast' && Math.hypot(px - R.x, pz - R.z) < 90; if (f.ic) f.ic.F.g.visible = false;
  if (!here || !(low && inside(px, p.pos.y, pz))) { R.idle += dt; if (R.idle > 4 && R.st !== 'out' && (Math.hypot(px - R.x, pz - R.z) > 55 || !here)) restart(false); } else R.idle = 0;
  R.t += dt; if (dt <= 0) return;
  const want = R.dir > 0 ? E : W;
  if (R.st === 'wait' || R.st === 'guard') {
    R.v = damp(R.v, 0, 8, dt); breathe(dt, R.st === 'guard' ? 2.6 : 3.4);
    if (R.st === 'wait') { if ((hall && px < R.x - 2) || room) ready(); }
    else if (hall && px > R.x) ready();                                      /* at the way in's end, and somebody in the gallery before it */
    else if (room && R.on && G.t - R.onT > (R.tries ? RUN.again : RUN.first)) ready();
    else if (!room && !hall && R.t > 3.5) { R.dir = 1; to('home'); }
  } else if (R.st === 'tell') {
    R.v = 0; R.yaw = turnTo(R.yaw, want, dt, 6); breathe(dt, 0.7); R.scrape -= dt; if (R.scrape <= 0) { R.scrape = 0.48; say('ice_scrape', at(), 0.9); frost(R.x - Math.sin(R.yaw) * 1.2, R.y, R.z, 5, 0.7); }
    if (R.t >= RUN.tell) { to('go'); say('horse_snort', at(), 1); say('ic_creak', at(), 1); R.stop = R.dir > 0 ? STOP : room && R.on ? RUN.half : FAR; R.v = 2; }
  } else if (R.st === 'go') {
    const left = (R.stop - R.x) * R.dir, brake = R.dir > 0 && R.on && R.met !== 'past' ? 0.05 /* it does not slow for you: what is judged is when it reaches you, wherever in the chamber you stand */ : RUN.brake; R.v = damp(R.v, left < brake ? Math.max(1.5, RUN.pace * left / brake) : RUN.pace, left < brake ? 14 : 3.6, dt);
    /* in the chamber it bends to where you are: there is nowhere in it to stand aside */
    R.z = damp(R.z, R.dir > 0 && room && R.x > I.x1 - 6 ? I.z + clamp(pz - I.z, -1.1, 1.1) : I.z, 9, dt);
    if (R.dir > 0 && R.on && !R.flared && low) { const d = (px - R.x) - RUN.front; if (d > 0 && d < RUN.pace * RUN.flare) { R.flared = true; ICE_U.uGreen.value = 1.1; say('ice_stone', p.pos, 0.8); } }
    R.x += R.dir * R.v * dt; if (low) meet(f, p, room, hall);
    if (R.st === 'go' && (R.stop - R.x) * R.dir < 0.15) { say('ic_hoof', at(), 1); frost(R.x + R.dir, R.y, R.z, 14, 1.6); to('turn'); }
  } else if (R.st === 'turn') {
    R.v = R.t > 0.7 ? 2.6 : 0; if (R.t > 0.6) R.yaw = turnTo(R.yaw, -want, dt, 3.4); breathe(dt, 0.9);
    if (R.t >= RUN.turn) {
      R.yaw = -want; R.dir = -R.dir; R.v = 0;
      if (R.dir > 0) { if (hall && px > R.x + 1) ready(); else if (room && R.on && R.x > RUN.half - 2 && R.x < RUN.half + 2) ready(); else to('guard'); }
      else if (hall) ready(); else if (room) { to('home'); } else to('wait');
    }
  } else if (R.st === 'home') {
    /* at a walk, or back off for another run: to its post, or down the gallery from one who is in the chamber */
    const goal = R.dir > 0 ? POST : R.on ? RUN.half : FAR, left = (goal - R.x) * R.dir; R.yaw = turnTo(R.yaw, want, dt, 4); R.v = damp(R.v, left > 0.6 ? (R.dir > 0 ? 3 : RUN.back) : 0.8, 4, dt); R.z = damp(R.z, I.z, 4, dt); R.x += R.dir * R.v * dt;
    if (R.dir > 0 && hall && px > R.x) { ready(); } else if (left < 0.15) { if (R.dir > 0) { R.dir = -1; to('swing'); } else { R.dir = 1; to('swing'); } }
  } else if (R.st === 'swing') { R.v = 1.6; R.yaw = turnTo(R.yaw, want, dt, 3.2); if (Math.abs(angDelta(R.yaw, want)) < 0.05) { R.v = 0; R.yaw = want; to(R.dir > 0 ? 'guard' : 'wait'); } }
  else if (R.st === 'out') leave(f, dt);
  if (R.st !== 'out') R.y = floorY(R.x);
}
const turnTo = (a, b, dt, k) => { const d = angDelta(a, b) || 1e-3, s = k * dt; return Math.abs(d) <= s ? b : a + (Math.abs(d) > 3.1 ? s : Math.sign(d) * s); };

/* it has come to you, or it has not */
function meet(f, p, room, hall) {
  if (p.down || p.dead || p.dying || R.met === 'past') return;
  const rel = (p.pos.x - R.x) * R.dir, dz = Math.abs(p.pos.z - (room ? R.z : I.z)); if (rel > RUN.front || rel < -RUN.rear) return;
  if (!room && dz > (hall && Math.hypot(p.pos.x - I.meet.x, p.pos.z - I.meet.z) < I.meet.r ? 1.7 : RUN.clear)) return;   /* in a niche, or well to a side of the turning place */
  const water = waterNow(p); if (p.iframe && !water) { if (G.t < p.upT) { R.met = 'past'; return; } if (rel > 0) p.pos.x += Math.min(R.v * G.dt, RUN.front - rel + 0.02) * R.dir; return; }
  const lesson = R.on && room, frac = lesson ? 0 : RUN.harm, d = { name: 'charge', dmg: frac * p.hpMax / f.power || 1e-6, post: 0, big: true, unblockable: true, parry: false, stop: 0.08, sfx: 'ic_slam' };
  let how = 'none'; const blow = () => (how = strike(f, p, d, { n: ++f.swingN, charge: 1 }, p.centre(new V3()), R.x - R.dir, R.z));
  if (water) { blow(); R.met = 'past'; if (R.dir > 0 && R.on) through(p); return; }
  if (lesson) p.hp = Math.max(p.hp, 3);   /* a blow takes a point whatever it is, and none of these is the last */
  const got = canTake(p) ? seize(p, f, blow, 'held') : (blow(), null);
  if (lesson && !p.dead && !p.dying) p.hp = Math.max(1, p.hp - Math.min(0.2, RUN.soft * theirs()) * p.hpMax);
  const held = got || (how === 'none' && take(p, f, 'held'));   /* a power that stops the blow does not stop the weight behind it */
  if (held) { p.pos.y += 0.35; if (room) fling(p, f, 4.5 * R.dir, 3.2, rnd(1)); else fling(p, f, -12, 4.6, 0); if (p.down) { p.down.lieFor = room ? 0.6 : 1.3; R.slid = { t: 0, v: 0, room }; } }
  say('ic_slam', p.pos, 1); frost(p.pos.x, p.pos.y + 0.8, p.pos.z, 22, 2.2); G.cam?.shake(0.6); R.met = 'past';
  if (R.on && room) { R.tries++; const was = G.t - (G.schoolsOf ? G.schoolsOf.mix.four.flowT : -9); R.say = { t: G.t + 1.6, text: was < 1.8 ? `Too soon. Press ${dodgeKey()} just as it reaches you` : `Press ${dodgeKey()} just as it reaches you` }; R.stop = Math.min(R.stop, R.x + 0.9); }
}
/* it goes through you: half a second with no sound in it, green light, and water on both sides of you. Then it cannot stop */
function through(p) {
  R.hush = G.t; R.wash = { t: 0, x: p.pos.x, y: p.pos.y, z: p.pos.z }; ICE_U.uGreen.value = 2.6; to('out'); R.out = { t: 0, k: 0, vy: 0, broke: false }; setFlag(FLAG); G.sound?.duck && G.sound.duck(1); G.cam?.shake(0.25); G.emit('save');
}
/* out: down the chamber, through the ice, over the shelf, through the falling water and into the pool */
const pool = P.UP.ledge, LINE = [[I.wall, I.z], [I.face - 1, I.z], [-569, -84.4], [-563, -81.6], [-556.5, -79.6]];
function leave(f, dt) {
  const o = R.out; o.t += dt; R.v = damp(R.v, 14, 4, dt); const q = LINE[Math.min(o.k, LINE.length - 1)], dx = q[0] - R.x, dz = q[1] - R.z, l = Math.hypot(dx, dz);
  if (l < 0.7 && o.k < LINE.length - 1) o.k++; else if (l > 0.02) { const s = Math.min(1, R.v * dt / l); R.x += dx * s; R.z += dz * s; R.yaw = turnTo(R.yaw, Math.atan2(-dx, -dz), dt, 7); }
  if (!o.broke && R.x + 1.5 > I.wall) { o.broke = true; if (G.t - R.hush < 0.5) R.hush = G.t - 0.5; open(true); }
  if (R.x < I.face - 0.3) R.y = floorY(R.x); else { const g = Land.heightAt(R.x, R.z); if (R.x > -567.5) { if (!o.leapt) { o.leapt = true; o.vy = 4.4; } o.vy -= 20 * dt; R.y += o.vy * dt; } else R.y = damp(R.y, Math.max(g, pool.y - 0.4), 14, dt); }
  if (o.leapt && !o.wet && R.y < pool.y - 0.2) { o.wet = true; splash(R.x, pool.y, R.z); }
  if (o.wet && R.y < pool.y - 3.4 || o.t > 6) { f.gone = true; f.rig.root.visible = false; to('gone'); }
}
/* the wall of ice comes down: now, with all that goes with it, or already long ago */
function open(now) {
  const p = R.place; if (!p || p.open) return; p.open = true; Zones.coast.remove(p.solid); p.wall.visible = false; p.skin.visible = false; p.teeth.visible = true; ICE_U.uOpen.value = 1;
  p.dark.mouth = [-580, -84]; p.dark.ramp = [3, 23];
  if (!now) return; const w = { x: I.wall, y: I.y + 1.5, z: I.z }; say('ic_shatter', w, 1.2); say('ic_burst', w, 1); G.cam?.shake(0.7); burst(I.wall, I.y + 1.5, I.z, 90, 5, 6);
  R.shards = p.shards; p.shards.visible = true; p.fly = p.fly.map((_, i) => ({ x: I.wall + rnd(0.3), y: I.y + 0.2 + Math.random() * 2.9, z: I.z + rnd(1.5), vx: 5 + Math.random() * 7, vy: 1 + Math.random() * 4.5, vz: rnd(2.6), a: Math.random() * 6, b: Math.random() * 6, w: 3 + Math.random() * 9, s: 0.14 + Math.random() ** 2 * 0.5, t: 0, i }));
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _v = new V3();
function flying(dt) {
  const p = R.place, F = p.fly; let live = 0;
  for (const s of F) { s.t += dt; const k = 1 - smooth(9, 12, s.t); if (k > 0) live++; if (!s.rest) { s.vy -= 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z = s.x < I.face ? clamp(s.z + s.vz * dt, I.z - 1.6, I.z + 1.6) : s.z + s.vz * dt; s.a += s.w * dt; s.b += s.w * 0.7 * dt; const g = (s.x < I.face ? floorY(s.x) : Math.max(Land.heightAt(s.x, s.z), pool.y - 0.5)) + s.s * 0.3; if (s.y < g) { s.y = g; if (s.vy < -2) { s.vy *= -0.3; s.vx *= 0.55; s.vz *= 0.55; s.w *= 0.5; } else { s.rest = true; } } } p.shards.setMatrixAt(s.i, _m.compose(_v.set(s.x, s.y, s.z), _q.setFromEuler(_e.set(s.a, s.b, 0)), _s.setScalar(Math.max(0.0001, s.s * k)))); }
  p.shards.instanceMatrix.needsUpdate = true; if (!live) { R.shards = null; p.shards.visible = false; }
}

/* ---- what is seen and heard of it */
const soft = () => G.fx && G.fx.soft;
function frost(x, y, z, n, v) { const s = soft(); if (s) for (let i = 0; i < n; i++) s.emit(x + rnd(0.5), y + 0.1 + Math.random() * 0.4, z + rnd(0.5), rnd(v), 0.3 + Math.random() * v * 0.6, rnd(v), 0.9 + Math.random() * 0.7, 0.16, 0.74, 0.84, 0.9, 0.16, 1, 1.2, 0.5); }
function burst(x, y, z, n, v, push = 0) { const s = soft(); if (!s) return; for (let i = 0; i < n; i++) { s.emit(x + rnd(0.3), y + rnd(1), z + rnd(0.8), push * Math.random() + rnd(v), Math.random() * v, rnd(v), 0.6 + Math.random() * 0.6, 0.03 + Math.random() * 0.04, 0.75, 0.9, 0.96, 0.85, 10, 0.3); if (i % 3 === 0) s.emit(x + rnd(0.4), y + rnd(1), z + rnd(0.9), push * 0.6 * Math.random() + rnd(v * 0.4), rnd(0.5), rnd(v * 0.4), 1.4, 0.4, 0.75, 0.85, 0.9, 0.16, 0.3, 1.4, 0.8); } }
function splash(x, y, z) { const s = soft(); say('step_water', { x, y, z }, 1.4); say('ic_slam', { x, y, z }, 0.9); if (!s) return; for (let i = 0; i < 200; i++) { const a = Math.random() * TAU, v = Math.random() ** 0.6; s.emit(x + Math.cos(a) * v, y + 0.05, z + Math.sin(a) * v, Math.cos(a) * (0.6 + v * 3.6), 4 + Math.random() * 7 * (1.2 - v), Math.sin(a) * (0.6 + v * 3.6), 1 + Math.random() * 0.8, 0.03 + Math.random() * 0.06, 0.62, 0.78, 0.8, 0.7, 12, 0.3, 0.05); } }
function breathe(dt, every) { R.breath -= dt; if (R.breath > 0) return; R.breath = every * (0.9 + Math.random() * 0.2); say('ice_breath', at(), every < 1.5 ? 0.75 : 0.95); const s = soft(), fx = -Math.sin(R.yaw), fz = -Math.cos(R.yaw); if (s) for (let i = 0; i < 9; i++) s.emit(R.x + fx * 1.5 + rnd(0.15), R.y + 2.1 + rnd(0.15), R.z + fz * 1.5 + rnd(0.15), fx * (1 + Math.random() * 1.6), -0.35 + rnd(0.2), fz * 1.4 + rnd(0.4), 1.2 + Math.random() * 0.7, 0.09, 0.5, 0.62, 0.68, 0.07, 0, 1.1, 0.5); }

/* its enemy is made with the region's others, and is moved from here for as long as it lasts */
function mount(f) {
  f.ofFalls = true; f.sight = 0; f.iframe = true; f.sneakable = false; const reset = f.reset.bind(f), step = f.anim.onStep;
  f.anim.onStep = (k) => { if (G.t - R.hush > 0.5) { step(k); if (R.st === 'go') G.cam?.shake(0.14 * clamp(1 - f.dist(G.player) / 16, 0, 1)); } };
  f.update = (dt) => { if (f.gone || gone() && R.st !== 'out') { f.gone = true; f.rig.root.visible = false; return; } drive(f, dt); if (!f.gone) show(f, dt); };
  f.reset = () => { reset(); f.sight = 0; f.iframe = true; restart(false); };
}
let told = -9;
G.on('dodged', (t, att) => { if (!t || t !== R.f || att !== G.player || G.t - told < 0.25) return; told = G.t; G.fx?.spark(at(), 'block', 8); say('ic_crack', at(), 0.6); });   /* struck, it rings, and nothing comes off it */

export function buildIce(g, zone) {
  const p = R.place = buildIceCave(g, zone); p.open = false;
  const geo = new THREE.IcosahedronGeometry(0.6, 0); { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * (1 + Math.sin(a.getY(i) * 9) * 0.3), a.getY(i) * 1.5, a.getZ(i) * 0.6); geo.computeVertexNormals(); const k = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { k[i * 3] = 0.8; k[i * 3 + 1] = 0.12; k[i * 3 + 2] = 1; } geo.setAttribute('aIk', new THREE.BufferAttribute(k, 3)); }
  p.shards = new THREE.InstancedMesh(geo, p.wall.material, 46); p.shards.frustumCulled = false; p.shards.visible = false; p.shards.name = 'coast:scarp:ice-shards'; p.fly = Array.from({ length: 46 }, () => ({})); g.add(p.shards);
  /* what is left of the wall once it is down: teeth of it round the edge */
  const T = [], q = { d: 0, h: 0 }; for (let i = 0; i <= 22; i++) { const u = i / 22 * 2 - 1, z = I.z + u * 1.72, h = field(I.wall, z, q).h, l = 0.25 + 0.5 * Math.abs(Math.sin(i * 7.3)); T.push([z, I.y + h + 0.05, -l]); if (Math.abs(u) > 0.35) T.push([z, I.y - 0.05, l * 0.9]); }
  const tg = geo.clone(); p.teeth = new THREE.InstancedMesh(tg, p.wall.material, T.length); T.forEach(([z, y, l], i) => p.teeth.setMatrixAt(i, _m.compose(_v.set(I.wall + rnd(0.12), y + l * 0.3, z), _q.setFromEuler(_e.set(Math.sin(i * 3.1) * 0.25, i * 1.3, 0)), _s.set(0.26, Math.abs(l), 0.26)))); p.teeth.visible = false; p.teeth.name = 'coast:scarp:ice-teeth'; p.teeth.frustumCulled = false; g.add(p.teeth);
  const o = { zone: 'coast', x: I.stone.x, z: I.stone.z + 0.7, y: I.y, r: 1.7, label: 'Touch the stone' };
  earnStone({ ...o, id: 'coast:scarp:ice-stone', move: 'uisce:dodge', bare: true, parent: g, off: () => had() || !gone() && !clearOf(), then: touch });
  addSpot({ ...o, id: 'coast:scarp:ice-stone-again', when: () => had() && !R.on && !gone() && clearOf(), act: touch });
  if (gone()) open(false);
}

/* gone from the Coast altogether (a rest's travel, a link, another save): this place's frame no longer runs, so what it holds of the player and the sound is let go here */
G.on('region', () => { if (R.slick) { R.slick.slick = 0; R.slick = null; } if (R.hush > 0) { R.hush = -9; if (G.sound && G.sound.duck) G.sound.duck(0); } R.slid = null; R.say = null; R.wash = null; });
/* every frame, whatever it is doing: the light, the drips, the wind once the way is open, the ice underfoot */
export function tickIce(dt) {
  const p = G.player, L = R.place; if (!L || G.zone !== 'coast') { if (R.slick) { R.slick.slick = 0; R.slick = null; } return; }
  if (!R.f || !G.foes.includes(R.f)) { const f = G.foes.find((q) => q.id === BEAST); if (f) { R.f = f; if (!f.ofFalls) mount(f); restart(inRoom(p.pos.x, p.pos.z) && Math.abs(p.pos.y - I.y) < 3); } }
  if (gone() && !L.open && R.st !== 'out') open(false);
  const d = Math.hypot(p.pos.x + 600, p.pos.z + 82); if (d > 90) { if (R.slick) { R.slick.slick = 0; R.slick = null; } return; }
  const u = ICE_U, day = 1 - U.uNight.value; u.uDayIn.value = (L.open ? 0.8 : 1) * (0.05 + 0.95 * day) * (1 - 0.35 * U.uCloud.value) * (1 + 0.06 * Math.sin(G.t * 2.1) * Math.sin(G.t * 0.83));
  const rest = R.on && !gone() ? 0.34 + 0.1 * Math.sin(G.t * 2.4) : gone() ? 0.12 : 0.05; u.uGreen.value = damp(u.uGreen.value, rest, u.uGreen.value > rest ? (R.st === 'out' ? 1.6 : 2.6) : 6, dt);
  const m = 0.25 + u.uGreen.value * 1.6; L.marks.material.color.setRGB(0.045 + 0.05 * m, 0.045 + 0.7 * m * u.uGreen.value * 2, 0.045 + 0.42 * m * u.uGreen.value * 2);
  if (R.hush > 0) { const t = G.t - R.hush; if (t >= 0.5) { R.hush = -9; G.sound?.duck && G.sound.duck(0); } }
  if (R.say && G.t > R.say.t) { if (R.on && !gone()) G.emit('note', R.say.text); R.say = null; }
  if (R.wash) { const w = R.wash, s = soft(); w.t += dt; if (w.t > 0.6) R.wash = null; else if (s && dt > 0) for (let i = 0; i < 16; i++) { const e = i % 2 ? 1 : -1, y = Math.random() * 2.2; s.emit(w.x - 0.4 + Math.random() * 0.8, w.y + y, w.z + e * (0.35 + Math.random() * 0.3), 5 + Math.random() * 6, 0.6 + Math.random() * 2, e * (0.6 + Math.random() * 1.8), 0.5 + Math.random() * 0.5, 0.05 + Math.random() * 0.07, 0.5, 0.95, 0.85, 0.7, 7, 0.5, 0.15); } }
  if (R.shards) flying(dt);
  /* down, and sliding on the ice toward the way in */
  if (R.slid) { const w = p.down; if (!w || w.by !== R.f || p.dead) R.slid = null; else if (w.phase === 'lying') { const q = R.slid; if (q.room) { R.slid = null; } else { if (!q.v) q.v = -clamp((p.pos.x + 628.5) * SLIDE, 0, 17); q.t += dt; p.vel.x = q.v * Math.exp(-SLIDE * q.t); if (soft() && Math.random() < dt * 40) frost(p.pos.x, p.pos.y, p.pos.z, 2, 0.6); } } }
  const inn = inside(p.pos.x, p.pos.y, p.pos.z), ice = inn && p.grounded && !p.down && !(p.pos.z > -81.6 && p.pos.x > -621); if (ice) { p.slick = 0.42; R.slick = p; } else if (R.slick) { R.slick.slick = 0; R.slick = null; }
  if (dt <= 0) return; const s = soft();
  /* the drips, over the wet of the way in */
  if (s && p.pos.x < -580) DRIPS.forEach((q, i) => { R.drip[i] -= dt; if (R.drip[i] > 0) return; R.drip[i] = 1.4 + Math.random() * 3.4; const fall = Math.sqrt(2 * (q.y - q.f) / 9.8); s.emit(q.x, q.y, q.z, 0, 0, 0, fall, 0.028, 0.7, 0.82, 0.86, 0.8, 9.8); R.land = R.land || []; R.land.push({ t: fall, q }); });
  if (R.land) for (let i = R.land.length - 1; i >= 0; i--) { const l = R.land[i]; l.t -= dt; if (l.t > 0) continue; R.land.splice(i, 1); say('ice_drip', { x: l.q.x, y: l.q.f, z: l.q.z }, 0.7); if (s) for (let k = 0; k < 5; k++) s.emit(l.q.x, l.q.f + 0.03, l.q.z, rnd(0.8), 0.5 + Math.random() * 0.7, rnd(0.8), 0.25, 0.014, 0.75, 0.86, 0.9, 0.7, 9.8); }
  /* open, the wind has it: in at the cliff, down the gallery and out by the room */
  if (L.open && s && inn) { R.wind -= dt; if (R.wind < 0) { R.wind = 5 + Math.random() * 5; say('ice_wind', { x: p.pos.x + 4, y: p.pos.y + 1.5, z: p.pos.z }, 0.7); } if (Math.random() < dt * 9 * clamp(1.6 - Math.abs(R.wind - 3) * 0.4, 0.3, 1.5)) s.emit(p.pos.x + 3 + Math.random() * 7, floorY(p.pos.x) + 0.2 + Math.random() * 2, I.z + rnd(1), -4 - Math.random() * 3, 0.1, rnd(0.2), 1.4, 0.05 + Math.random() * 0.1, 0.8, 0.88, 0.92, 0.2, 0.1, 0.2, 0.1); }
}
/* its row among the region's enemies: it sees nobody (what it knows, it is told here) */
export const iceFoes = [{ id: BEAST, kind: 'ice', x: POST, z: I.z, y: I.y, yaw: W, sight: 0, unique: true }];
export const iceJumps = (kit) => ({
  'coast-ice': { name: 'The Gilded Coast: the ice behind the falls', what: 'in the room behind the great falls, facing a low door in its back wall. Behind it a passage goes into the rock, wet and then frozen, to a long gallery that something large holds. Stand in the niches while it runs by', hour: 11, zone: 'coast', say: 'Go in by the low door. Wait in the niches while it runs past.', at: kit.facing(-583.4, -76.7, -590, -77), y: I.y, setup() { kit.glider(200); } },
  'coast-ice-stone': { name: 'The Gilded Coast: the stone in the ice', what: 'in the small round chamber at the end of the ice gallery, an old stone beside you and the creature turning at the gallery’s far end. Touch the stone, stand still, and turn to water as it reaches you', hour: 11, zone: 'coast', say: 'Touch the stone. Then stand, and press Q as it reaches you.', at: kit.facing(-586.6, -87.7, -590.5, -88.6), y: I.y, setup() { kit.glider(200); } },
});
