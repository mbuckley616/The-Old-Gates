/* global THREE */
// Clearing blows (Session 3491). The critic beat four fights by walking up and only swinging, with no roll and no block
// (docs/reports/2026-12-23.md), and Michael's answer, 23 Dec 2026: "Yeah, there needs to be more 'clearing' attacks if
// you get right in their face, that punish just parking on top of them. Either high damage, or some sort of knockdown
// that keeps you ragdolled/stunned for a few seconds. This should still have a telegraph that you can avoid." The
// dungeon boss's answer is the systems builder's (`fell`, actors/player.js). This is what the bear, the stalker and the
// mimic share for theirs: how an enemy knows it is being stood on, the blow that lands on everyone about a point, and
// the throw. What each one's blow looks like, when it comes and what it costs is in its own module (`PARKED`, there).
//
// PARKED ON: a player is parked on an enemy while they stand within `within` metres of its hide and have landed a blow
// on it by hand in the last `swung` seconds. The seconds of that are counted (and run off again at `cools` a second
// when it stops); at `secs` of them the enemy's next choice of a blow is its clearing blow, and not again for `again`
// seconds. So that the blow is learned before it is needed it also comes now and then unasked: a roll off a seeded
// stream, `chance`, when the enemy chooses a blow close in, no sooner than `rare` seconds after the last.
//
// THE THROW is the thrown, lying, rising of actors/taken.js, entered by `take` and `fling` as the dungeon boss's is,
// so its promises hold: nothing lands on one who is in it but what the thrower's own move counts out, nor for 0.6 s
// after they are up; the landing costs nothing; you always get up. His notes on the boss's throw since (24 Dec 2026:
// "for any swinging attacks, the launch should be a bit further ... a bit more ragdoll time & a slightly slower
// recovery from the ground") are followed here from the start: `lie` seconds on the ground where the boss's was 0.2,
// and `rise` seconds getting up where every taken body's was 0.9. (The boss's own are 0.6 and 1.2 since Session 3498;
// each of these three lies longer than that, and rises no faster.) The one who threw them begins no blow at them while
// they are down (each of the three asks `tg.down`), and is free to the moment they are up: the boss's rule of waiting
// a beat and a half more (`floored`, actors/player.js) is not taken here. Measured with it, a bear that had thrown
// the swinger stood idle for three seconds of every eight, and the swinger did better against it than on main.
//
// PRESSED (Session 3576; Michael of another fight, 25 Dec 2026: "I still can just swing at it and beat it without really
// trying other than spam clicking"). The clearing blow alone did not turn one who only clicks: it came once or twice in
// a fight, and the fight was won in the seconds the enemy stood waiting between its own blows. An enemy whose `PARKED`
// has `knocks` (the bear and the Outlaw Chief) therefore also has these:
//   - it counts the blows by hand it takes, each within `knock` seconds of the last. At `knocks` of them it has done
//     waiting and begins its next blow (`pressed`); every blow is still told in full;
//   - a light blow shakes its footing by only `keeps` of what it did;
//   - a heavy blow stops what it is doing once, and not again for `steady` seconds;
//   - a blow it lands on one who went on striking it through the wind-up does `trade` times its damage.
// None of these, nor the count of being stood on, holds while it is OPEN: for `missed` seconds after a blow of its own
// that got nobody (rolled, stepped out of, guarded), after a parry, and while it is staggered. Then a light blow shakes
// it by `earned` instead. So the way in is to make it miss: that earns what clicking used to.
// Co-op rules: the blow goes through `strike`, whoever it lands on (`targets`); the one roll is seeded by the enemy's
// id and its count of blows; everything is on the game's clock; nothing is timed under 150 ms.
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { take, fling, canTake } from './taken.js';
import { Zones } from '../world/collide.js';
import { rng } from '../core/util.js';

const _p = new THREE.Vector3();
const park = (f) => f.parked || (f.parked = { t: 0, struck: -9, last: -9, knocks: 0, till: -9, shook: -9, openT: -9, act: null, fed: false, P: null });
/* a blow by hand has landed on something that keeps count */
G.on('hit', (att, tgt, dmg, def) => { if (tgt && tgt.parked && att && att.team === 'player' && def && !(def.shot || def.spell || def.word)) { tgt.parked.struck = G.t; knock(tgt, att, def); } if (att && att.parked) { att.parked.fed = true; att.parked.openT = -9; } });
/* it is open: what is landed on it now is earned */
const open = (f) => G.t < f.parked.openT || G.t < f.openT || f.mode === 'stagger';
/* a heavy blow stops what it is doing once; for `steady` seconds after that it has its feet set, and another shakes it
   no more than a light one does, unless it is open. Heavy blows clicked one after another held it still to its death */
function steady(f) {
  const hurt = f.onHurt.bind(f);
  f.onHurt = (from, def, kx, kz) => {
    const p = f.parked, set = def.big && !def.crit && !def.shot && !def.spell && !def.word && !open(f) && G.t - p.shook < p.P.steady;
    hurt(from, set ? { ...def, big: false } : def, kx, kz); if (f.mode === 'hurt' && def.big && !set && !open(f)) p.shook = G.t;
  };
}
/* asked as the blow lands, before its posture is held against its limit (game/combat.js) */
function knock(f, att, def) {
  const p = f.parked, P = p.P; if (!P || !P.knocks) return;
  const free = open(f), set = def.big && !def.crit && G.t - p.shook < P.steady;
  if ((def.light || set) && f.mode !== 'stagger') f.post = Math.max(0, f.post + def.post * 10 * (att.postK || 1) * (att.postMod ? att.postMod(def) : 1) * ((!free ? P.keeps : def.light ? P.earned : 1) - 1));
  if (free) return;
  p.knocks = (G.t < p.till ? p.knocks : 0) + (def.big ? 1.5 : 1); p.till = G.t + (def.big ? Math.max(P.knock, 1.5) : P.knock);   /* a heavy blow is slower to come, and counts for more */
}
/* its blows by hand have come often enough that it waits no longer */
export const pressed = (f, P) => { const p = park(f); return p.knocks >= P.knocks && G.t < p.till; };
/* its blow lands on one who struck it while it was being told, and never left off: a trade is worth `trade` times the
   blow to it (`dmgMod`, game/combat.js). One who had stopped to look pays what they always did */
export const traded = (f, P) => { const p = park(f); return p.knocks >= 2 && G.t < p.till ? P.trade : 1; };
/* it has begun its answer: the count starts again */
export function answered(f) { park(f).knocks = 0; }

/* each frame it is in the fight (its mind calls this): the count kept. `d` is the distance between their middles */
export function parking(f, tg, d, dt, P) {
  const p = park(f), a = f.act; if (P.knocks && !p.P) steady(f); p.P = P;
  /* a blow of its own is over (or past the moment it could land) and got nobody: it is open */
  if (P.knocks) {
    if (a !== p.act) { p.act = a; p.fed = false; p.shut = false; }
    if (a && !a.def.slip && !p.shut && !p.fed && a.t > (a.def.land ?? a.def.hit[1]) + 0.06) { p.shut = true; if (!(tg && tg.down)) { p.openT = G.t + P.missed; p.knocks = 0; } }
  }
  const on = !!tg && !tg.dead && !tg.down && d - tg.radius - f.radius <= P.within && G.t - p.struck <= P.swung && !(P.knocks && open(f));
  p.t = on ? Math.min(p.t + dt, P.secs + 1) : Math.max(0, p.t - dt * P.cools);
  return p;
}
/* whether its clearing blow is what it should reach for now: it is being stood on, or the seeded roll says so */
export function clearingDue(f, P) {
  const p = park(f); if (G.t - p.last < P.again) return false;
  if (p.t >= P.secs) return true;
  return G.t - p.last >= P.rare && rng('clear:' + f.id + ':' + f.swingN).chance(P.chance);
}
export const parkedOn = (f, P) => park(f).t >= P.secs && G.t - park(f).last >= P.again;
/* the clearing blow has begun: the count starts again */
export function cleared(f) { const p = park(f); p.t = 0; p.last = G.t; }

/* thrown: `kx, kz` the way (a unit), `T` the throw: `fling` metres a second along and `up` metres a second up, then
   `lie` seconds where they come down and `rise` seconds getting up. False if they cannot be thrown now */
export function throwDown(o, by, kx, kz, T) {
  if (!canTake(o)) return null;
  const d = take(o, by, 'pinned'); if (!d) return null;
  d.lieFor = T.lie; d.rise = T.rise; o.post = 0;
  fling(o, by, kx * T.fling, T.up, kz * T.fling);
  say('body_slam', o.pos, 0.8); G.emit('felled', o, by, T);
  return d;
}
/* The blow itself, once, at everyone of the other side within `r` metres of (x, z): `def` is the blow (it is given to
   `strike` as it is, so it says `unblockable` and `parry: false`: what a guard does to it is said here). One rolling
   is passed, as by any blow. With `def.low` set it takes the legs, and one who is off the ground by that much is
   passed too. With `def.guard` set, a raised guard that faces it takes that blow instead (a lighter one) and its
   bearer is staggered for `def.reel` seconds where they stand, not thrown. Everyone else it lands on is thrown away
   from (fx, fz) by `T`. Answers how many it landed on; `a.caught` is whom it threw */
export function clearBlow(f, a, x, z, r, def, T, fx = x, fz = z) {
  let n = 0; a.caught = a.caught || [];
  for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone || a.hit.has(o)) continue;
    const dx = o.pos.x - x, dz = o.pos.z - z;
    if (dx * dx + dz * dz > (r + o.radius) ** 2 || Math.abs(o.pos.y - f.pos.y) > 2.5) continue;
    if (def.low && !o.grounded && o.pos.y - Zones[o.zone].groundAt(o.pos.x, o.pos.z, o.pos.y + 1) >= def.low) { G.emit('dodged', o, f, def); continue; }
    let kx = o.pos.x - fx, kz = o.pos.z - fz; const kl = Math.hypot(kx, kz) || 1; kx /= kl; kz /= kl;
    const guarded = !!def.guard && o.block && !o.iframe && o.fx * -kx + o.fz * -kz > 0.15;
    const how = strike(f, o, guarded ? def.guard : def, a, _p.set(o.pos.x, o.pos.y + o.height * 0.5, o.pos.z).clone(), fx, fz);
    if (how !== 'hit') continue;
    a.hit.add(o); n++;
    if (o.dead || o.dying) continue;
    if (guarded) { if (o.mode !== 'stagger') o.onStagger(def.reel || 1); say('block', o.pos, 1); }
    else if (throwDown(o, f, kx, kz, T)) a.caught.push(o);
  }
  return n;
}
