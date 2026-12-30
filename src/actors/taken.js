/* global THREE */
// Taken off your feet (Session 3420; Michael, 23 Dec 2026, of the bear: "it tackles you to the ground, and bites you",
// and of the cave troll: "it should ragdoll slam you ... and then throw you in a ragdoll pose, and have the player
// recover after they land"). One state for a living player whom an enemy has hold of, for whatever enemy takes it up
// next. It has five parts, and a body goes through them one way only:
//   held     carried by its taker, who says each frame where (`hold`): a troll's fist
//   pinned   on the ground under its taker, where it fell
//   thrown   in the air, limp, going the way it was thrown until the ground has it (`fling`)
//   lying    where it came down
//   rising   getting up; then it is on its feet, and yours again
// While it lasts the body is limp (actors/ragdoll.js lays it; the body's own place, `pos`, is the rule and the limp
// body is hung on it, so it can never lie anywhere the body is not) and takes nothing from the keys but the camera.
//
// The rules, so that being taken is never a death you could not have stopped:
//   - Nothing lands on one who is taken but what the taker's own move counts out (`hurt`): every other blow, a second
//     enemy's or the taker's own, passes as it does through a roll. And for `grace` seconds after you are on your feet.
//   - Coming down costs nothing: not the throw's landing, not a wall met on the way (you stop at it and drop), not a
//     fall off whatever you were thrown from. What a move costs is what its taker counts, and no more.
//   - You always get up. A taker must say it still has you every frame (`hold`); one that dies, is staggered, leaves or
//     simply stops saying so has let go within `kept` seconds. No part lasts longer than its limit (`most`, `air`),
//     whoever forgot what. A body is never carried under the ground or past a region's edge, and one let go inside
//     something solid is put back where it last hung clear.
//   - One whose health runs out in a taker's hands is not dead yet (Session 3441; Michael, 23 Dec 2026: "if you get
//     slammed and die, you drop right there, limp. I think the animation should continue, where you get slammed and
//     thrown"). The move is played out on the body: slammed, thrown, landing, lying. It is `dying` until it has come
//     to rest, and only then is it dead (its fall, its screen). Nothing lands on it meanwhile, the taker's own count
//     included, nothing can take it, and it does not get up. A death by any other blow is what it was.
//   - Everything is timed on the game's clock, `G.t`, never by frames, and nothing here waits on a pause.
// First guesses, all the numbers.
import { G, say } from '../game/ctx.js';
import { strike } from '../game/combat.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { clamp, damp } from '../core/util.js';

const _p = new THREE.Vector3();
/* `lie`: seconds on the ground after a throw, and `pinLie` after a taker steps off; `rise`: seconds getting up; `grace`:
   seconds on your feet that nothing lands; `kept`: how long a taker's word holds; `most`: the longest one may be held or
   pinned; `air`: the longest thrown; `wall`: a thrown body that makes less than this share of its way has met something;
   `hips`: how high over the body's place its hips are hung in the air; `edge`: how near a region's edge one is carried */
/* whether this body died in a taker's hands and has not yet come to rest */
export const dyingOf = (o) => !!(o && o.dying && !o.dead);
export const TAKEN = { lie: 0.7, pinLie: 0.35, rise: 0.9, grace: 0.6, kept: 0.3, most: 9, air: 12, wall: 0.35, hips: 0.55, edge: 1010 };

/* whether this body can be taken now: a living player, not already taken, with the game in their hands */
export const canTake = (o) => !!o && o.team === 'player' && !o.dead && !o.dying && !o.down && o.mode !== 'talk' && !o.knelt /* nor one already on a knee before them (Session 4103) */ && !!G.control;
const floorAt = (o, x, z, y) => { const zn = Zones[o.zone]; let g = zn.groundAt(x, z, y + 1); if (zn.open) g = Math.max(g, waterAt(x, z) - 1.25); return g; };

/* `by` takes `o`: 'held' (carried: say where with `hold` every frame) or 'pinned' (borne down where it stands; `push`
   is the way it goes over, metres a second, and the body slides to a stop that way). The state, or null if it cannot be */
export function take(o, by, how = 'held', push = null) {
  /* one its own opening blow has just killed (`o.seize`, `seize`) is taken as a body; nobody else's is */
  if (!canTake(o) && !(o.dying && o.dying.from === by && !o.dead && !o.down && o.team === 'player')) return null;
  return seized(o, by, how, push);
}
/* the blow a grab opens with, and the grab if it lands: `blow()` strikes them and answers as `strike` does. One it
   kills is taken all the same, as a body, and the move is played out on it (`dying`); one it does not reach is not taken */
export function seize(o, by, blow, how = 'held', push = null) {
  if (!canTake(o)) return null;
  o.seize = by; let r; try { r = blow(); } finally { o.seize = null; }
  if (r !== 'hit' || o.dead) { if (o.dying && !o.dead) o.onDie(o.dying.from, 0, 0); return null; }
  return seized(o, by, how, push);
}
function seized(o, by, how, push) {
  const d = o.down = { by, phase: how, t0: G.t, kept: G.t, vx: 0, vz: 0, lie: TAKEN.lie, push, pdt: 0, px: o.pos.x, pz: o.pos.z, clear: { x: o.pos.x, y: o.pos.y, z: o.pos.z }, pin: { name: 'pel', x: o.pos.x, y: o.pos.y + 0.95, z: o.pos.z, free: how !== 'held' } };
  o.mode = 'down'; o.u = 0; o.act = null; o.block = false; o.iframe = true; o.gliding = false; o.leaping = false; o.sneak = false; o.charge = -1; o.swift = 0; o.rollAsk = -1; o.armed = true; o.combatT = G.t;
  if (how === 'held') { o.vel.set(0, 0, 0); o.grounded = false; o.airT = 0; } else if (push) { o.vel.x = push.x; o.vel.z = push.z; }
  G.emit('taken', o, by, how);
  return d;
}
/* the taker's word that it still has them, said every frame; and, for one it carries, where: the point its hand is at.
   False once it no longer has them */
export function hold(o, by, x, y, z) {
  const d = o.down; if (!d || d.by !== by || (d.phase !== 'held' && d.phase !== 'pinned')) return false;
  d.kept = G.t;
  if (d.phase === 'held' && x !== undefined) {
    x = clamp(x, -TAKEN.edge, TAKEN.edge); z = clamp(z, -TAKEN.edge, TAKEN.edge);
    const g = floorAt(o, x, z, y);
    d.pin.x = x; d.pin.y = Math.max(y, g + 0.2); d.pin.z = z;
    o.pos.set(x, Math.max(y - TAKEN.hips, g), z); o.vel.set(0, 0, 0); o.grounded = false; o.airT = 0;
    if (!Zones[o.zone].blocked(x, o.pos.y + 0.9, z)) { d.clear.x = x; d.clear.y = o.pos.y; d.clear.z = z; }
  }
  return true;
}
/* what the taker's move costs them: a blow like any other (game/combat.js), but one that nothing turns and that leaves
   them as they are, taken. `def` wants `dmg`, and `post: 0` */
export function hurt(o, by, def) {
  const d = o.down; if (!d || d.by !== by || o.dead || o.dying) return 'none';
  const vx = o.vel.x, vy = o.vel.y, vz = o.vel.z, gr = o.grounded;
  o.iframe = false; o.block = false;
  const how = strike(by, o, def, { n: ++by.swingN, charge: 1 }, _p.set(o.pos.x, o.pos.y + 0.5, o.pos.z).clone());
  if (!o.dead) { o.down = d; o.mode = 'down'; o.act = null; o.iframe = true; o.post = 0; o.vel.set(vx, vy, vz); o.grounded = gr; }
  return how;
}
/* thrown: limp through the air at that pace, until the ground has them */
export function fling(o, by, vx, vy, vz) {
  const d = o.down; if (!d || d.by !== by || (d.phase !== 'held' && d.phase !== 'pinned')) return false;
  if (Zones[o.zone].blocked(o.pos.x, o.pos.y + 0.9, o.pos.z)) o.pos.set(d.clear.x, d.clear.y, d.clear.z);
  d.phase = 'thrown'; d.t0 = G.t; d.vx = vx; d.vz = vz; d.pdt = 0; d.pin.free = false;
  o.vel.set(vx, vy, vz); o.grounded = false; o.airT = 0;
  G.emit('thrown', o, by);
  return true;
}
/* let go: one who was pinned lies a moment and gets up; one who was carried drops from where they hung */
export function free(o, by) {
  const d = o.down; if (!d || d.by !== by) return false;
  if (d.phase === 'pinned') { d.phase = 'lying'; d.t0 = G.t; d.lie = TAKEN.pinLie; d.pin.free = true; return true; }
  if (d.phase === 'held') return fling(o, by, 0, 0, 0);
  return false;
}
/* the ground has them (Player.onLand): heard and seen, and it costs nothing */
export function landed(o, sp = 0) {
  const d = o.down; if (!d || d.phase !== 'thrown') return;
  d.phase = 'lying'; d.t0 = G.t; d.lie = o.wet > 1 ? 0.15 : d.lieFor ?? TAKEN.lie; d.pin.free = true;   /* `d.lieFor`, `d.rise`: a blow that leaves them down longer says so on the state it was given (actors/clearing.js; Session 3491) */
  if (o.wet > 0.6) say('step_water', o.pos, 1); else { say('body_land', o.pos, clamp(0.5 + sp / 20, 0.5, 1)); G.fx?.dust(o.pos, 8); }
  G.cam?.shake(clamp(0.2 + sp / 40, 0.2, 0.5));
  G.emit('downed', o, d.by);
}
/* Bound (Session 3449; Michael, 23 Dec 2026, of the spider's web: "You should be able to click rapidly to free yourself,
   but it should take ~10-15 seconds of fast clicking (some sort of meter that depletes when not actively clicking)").
   A taker that binds what it holds gives the state a meter, `d.bound.v`, 0 to 1: each press of `attack` adds `press`
   to it (`pull`, which the body calls: actors/player.js), it runs down by `drain` a second once `idle` seconds have
   gone by with no press, and at 1 the body is loose, on its feet where it hangs (`loose`). `SLIP.secs` of pressing at
   `SLIP.rate` presses a second fills it from empty. The meter is drawn by ui/hud.js. First guesses */
export const SLIP = { secs: 12, rate: 6, drain: 0.12, idle: 0.4 };
export function bind(o, by, spec = SLIP) {
  const d = o.down; if (!d || d.by !== by) return null;
  d.bound = { v: 0, press: 1 / (spec.secs * spec.rate), drain: spec.drain, idle: spec.idle, last: -9, n: 0 };
  return d.bound;
}
export function pull(o) {
  const d = o.down, b = d && d.bound; if (d && d.grip && !o.dying) return d.grip.pull(o);
  if (!b || o.dying || (d.phase !== 'held' && d.phase !== 'pinned')) return false;
  b.v = Math.min(1, b.v + b.press); b.last = G.t; b.n++; G.emit('pulled', o, d.by, b.v);
  if (b.v >= 1) loose(o, d.by);
  return true;
}
/* let go on their feet: where they hang they fall from, and the fall costs nothing */
export function loose(o, by) {
  const d = o.down; if (!d || d.by !== by || o.dying) return false;
  if (Zones[o.zone].blocked(o.pos.x, o.pos.y + 0.9, o.pos.z)) o.pos.set(d.clear.x, d.clear.y, d.clear.z);
  o.softFall = true; o.grounded = false; o.airT = 0; o.vel.set(0, 0, 0); up(o); G.emit('loosed', o, by);
  return true;
}
/* come to rest, one who died in it is dead */
const rest = (o) => { o.onDie(o.dying.from, 0, 0); };
function up(o) { if (o.dying) { rest(o); return; } o.down = null; o.mode = 'move'; o.u = 0; o.upT = G.t + TAKEN.grace; o.rollAsk = -1; G.emit('risen', o); }
/* each frame of it, before the body's own physics (Player.update) */
export function tick(o, dt) {
  const d = o.down; if (!d) { o.mode = 'move'; return; }
  o.iframe = true; o.block = false; o.act = null; if (o.dying) o.hp = 0;
  if (d.grip) { d.grip.step(o, dt); return; }   /* held on their feet by one or more who walk them somewhere: who has hold, where they go and when they are loose is the taker's own (world/foggrab.js; Session 3904) */
  const by = d.by, age = G.t - d.t0;
  if (d.phase === 'held' || d.phase === 'pinned') {
    if (!by || by.dead || by.zone !== o.zone || G.t - d.kept > TAKEN.kept || age > (d.most || TAKEN.most)) free(o, by);   /* `d.most`: a taker that holds longer says so on the state it was given (actors/spider.js) */
    if (d.bound && G.t - d.bound.last > d.bound.idle) d.bound.v = Math.max(0, d.bound.v - d.bound.drain * dt);
    if (d.phase === 'held') o.vel.set(0, 0, 0);
    else { o.vel.x = damp(o.vel.x, 0, 5, dt); o.vel.z = damp(o.vel.z, 0, 5, dt); }
  }
  if (d.phase === 'thrown') {
    /* a wall: the body made almost none of the way it was going. It stops there and drops */
    if (d.pdt > 0 && !o.grounded) {
      const want = Math.hypot(d.vx, d.vz) * d.pdt, got = Math.hypot(o.pos.x - d.px, o.pos.z - d.pz);
      if (want > 0.02 && got < want * TAKEN.wall) { d.vx = 0; d.vz = 0; d.walled = true; say('body_land', o.pos, 0.9); G.cam?.shake(0.3); G.fx?.dust(_p.set(o.pos.x, o.pos.y + 0.8, o.pos.z), 5); G.emit('walled', o); }
    }
    o.vel.x = d.vx; o.vel.z = d.vz;
    if (o.grounded) landed(o, 0);
    else if (G.t - d.t0 > TAKEN.air) { o.softFall = true; up(o); return; }
  } else if (d.phase === 'lying') {
    o.vel.x = damp(o.vel.x, 0, 6, dt); o.vel.z = damp(o.vel.z, 0, 6, dt);
    if (G.t - d.t0 >= d.lie && o.dying) { rest(o); return; }
    if (G.t - d.t0 >= d.lie) { d.phase = 'rising'; d.t0 = G.t; say('equip', o.pos, 0.4); }
  } else if (d.phase === 'rising') {
    o.vel.x = damp(o.vel.x, 0, 9, dt); o.vel.z = damp(o.vel.z, 0, 9, dt);
    if (G.t - d.t0 >= (d.rise || TAKEN.rise)) { up(o); return; }   /* `d.rise`: a throw that is got up from more slowly says so on its state (FELL, actors/player.js) */
  }
  d.pdt = dt; d.px = o.pos.x; d.pz = o.pos.z;
}
/* what the body's drawing is told (Player.update, after its physics): where its hips hang, and whether it is limp */
export function limpOf(o) {
  const d = o.down; if (!d || d.phase === 'rising' || d.grip /* (on their feet, and fighting it: Session 3904) */) return null;
  if (d.phase !== 'held') { d.pin.x = o.pos.x; d.pin.z = o.pos.z; d.pin.y = o.pos.y + TAKEN.hips; }
  return d;
}
export const riseOf = (o) => (o.down && o.down.phase === 'rising' ? clamp((G.t - o.down.t0) / (o.down.rise || TAKEN.rise), 0, 1) : -1);
