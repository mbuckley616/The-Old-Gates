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
// a fight, and the fight was won in the seconds the enemy stood waiting between its own blows. An enemy whose row has
// `trade` therefore also has these, whatever is in the hand that strikes it (Session 3596: it was measured with a sword
// alone, and an axe, a mace or a greatsword walked through it. It asked whether a blow was light by a mark that only a
// sword's and a dagger's have, and counted blows by a number where a slow weapon lands half as many in the time):
//   - it counts the blows by hand it takes, each within `knock` seconds of the last and as much longer as that weapon is
//     slow, a slow blow for as many of a sword's as would have gone into its time (`beat`). At `knocks` of them it has
//     done waiting and begins its next blow (`pressed`); every blow is still told in full. A row with no `knocks` is
//     never hurried, and keeps the rest;
//   - a quick blow, and the big one that ends a run of them, shakes its footing by `keeps` of what it did, and none by
//     more than `SHAKE` for each second it took: weight is not a way to do in one swing what is not earned in three;
//     A held blow on a held blow, or a shot at arm's length, never keeps more than 0.4 (`far: false`: a kind that has
//     its own say on what a shot does to its footing);
//   - a held blow stops what it is doing once, or beats its guard down once (`braced`), and not again until it has been
//     let alone for `steady` seconds;
//   - a blow it lands on one who went on striking through the wind-up does `trade` times its damage: two quick blows
//     landed since it began, or one slow one; or caught in the middle of a swing they began when its own was there to be
//     seen. That last is what a slow weapon gives it: a greatsword's swing is all there is time for, and whoever begins
//     one under a raised axe is planted there when it falls. The slower the swing, the more it is worth (`WEIGHT`).
//   - where its row says `firm` (Session 3925), from that many blows running on they do not stop what it is doing: an outlaw
//     is stopped by every quick blow, and without this he waited no longer and still never got one in. It lasts `FIRM`
//     seconds from the last of them. A blow with weight stops him as before.
// None of these, nor the count of being stood on, holds while it is OPEN: for `missed` seconds after a blow of its own
// that got nobody (rolled, stepped out of, guarded), after a parry, while it is staggered, and while its own fight has
// left it spent (`wide`), unless the blow it is spent from landed (`sated`). Then a light blow shakes it by `earned`
// instead and a heavy weapon's by its whole weight. So the way in is to make it miss: that earns what clicking used to,
// and a heavy weapon earns the most by it. A shot loosed at arm's length (`within`) is a blow by hand to all of this.
// A kind may have the rule by its row alone: `parked` in KINDS (actors/foes.js) is all the Warden, the sentinel and the
// gargoyle have. The Warden's was measured in Session 3596 and is his since Michael's A on #3105 (Session 3613).
// Co-op rules: the blow goes through `strike`, whoever it lands on (`targets`); the one roll is seeded by the enemy's
// id and its count of blows; everything is on the game's clock; nothing is timed under 150 ms.
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { MOVES, END, ends } from '../game/moves.js';
import { take, fling, canTake } from './taken.js';
import { Zones } from '../world/collide.js';
import { rng } from '../core/util.js';

const _p = new THREE.Vector3();
const park = (f) => f.parked || (f.parked = { t: 0, struck: -9, last: -9, knocks: 0, till: -9, shook: -9, openT: -9, firmT: -9, ate: -9, act: null, fed: false, P: null });
/* a blow by hand has landed on something that keeps count */
G.on('hit', (att, tgt, dmg, def) => { if (tgt && tgt.parked && att && att.team === 'player' && def && (!(def.shot || def.spell || def.word) || (tgt.parked.P && att.dist(tgt) - att.radius - tgt.radius <= tgt.parked.P.within))) { tgt.parked.struck = G.t; knock(tgt, att, def); } if (att && att.parked) { att.parked.fed = true; att.parked.ate = G.t; att.parked.openT = -9; } });
/* it is open: what is landed on it now is earned. `wide`, where an enemy has it, says when its own fight leaves it so
   (the stalker blown, the mimic's mouth hanging): but not (`sated`, which each asks) when the blow it is spent
   from got its mark. Whoever stood and
   took a leap in the face to swing at what comes after has not made it miss (`sated`; Session 3596) */
export const sated = (f) => !!f.parked && G.t - f.parked.ate < 1.6;
const open = (f) => G.t < f.parked.openT || G.t < f.openT || f.mode === 'stagger' || !!(f.wide && f.wide());
/* the same, asked from outside: whoever keeps a guard of its own keeps it down for as long (actors/duelist.js; Session 3650) */
export const isOpen = (f) => !!f.parked && open(f);
/* whether the last blow of a chain has been earned from it (the `plain` of a blow, game/moves.js; Session 4077): it is open, or was within the time a chain takes, so that three
   blows begun as it misses are paid in full. One who keeps no count of blows (a wolf, a plain outlaw) pays whoever took their breath and looked: a chain begun the moment the last
   one's breath ran out, or into a blow just taken, is a clicker's (`fresh`, actors/player.js) */
const CHAIN = 1.1;
export const earned = (f, by) => f.mode === 'stagger' || G.t < (f.openT || -9) + CHAIN || (f.parked && f.parked.P ? open(f) || G.t < f.parked.openT + CHAIN : by.fresh !== false);
/* How long a blow takes in the hand: from its landing to the landing of the one after it, thrown with no pause between.
   A sword's first cut is 0.29 s, a mace's 0.41, a greatsword's 0.56, a held blow's its own length again. A third blow of
   a run is a quick blow like the two before it, however big it is: only one that was gathered (`hold`) is a heavy one */
const beat = (def) => { const nx = def.hold ? def : MOVES[def.next] || def; return def.hit ? Math.max(0.2, (def.chain || 0.3) - def.hit[0] + (nx.hit ? nx.hit[0] : def.hit[0])) : SWORD; };
const SWORD = 0.29, SHAKE = 35, FIRM = 1.2;
/* a heavy blow stops what it is doing once; for `steady` seconds after that it has its feet set, and another shakes it
   no more than a light one does, unless it is open. Heavy blows clicked one after another held it still to its death.
   And the big last blow of a run of quick ones does not stop it at all, unless it is open */
function steady(f) {
  const hurt = f.onHurt.bind(f);
  f.onHurt = (from, def, kx, kz) => {
    const p = f.parked, set = def.big && !def.crit && !def.shot && !def.spell && !def.word && !open(f) && (def.hold ? G.t - p.shook < p.P.steady : p.P.keeps < 1);
    const firm = p.P.firm && G.t < p.firmT && !(def.big && !set) && !def.crit && !open(f), was = f.poise; if (firm) f.poise = 1;
    hurt(from, set ? { ...def, big: false } : def, kx, kz); if (firm) f.poise = was; if (def.hold && !def.shot && !open(f)) p.shook = G.t;   /* each one keeps its feet set for as long again: it is stopped by the next only when they have been let alone */
  };
}
/* asked as the blow lands, before its posture is held against its limit (game/combat.js) */
function knock(f, att, def) {
  const p = f.parked, P = p.P; if (!P || !P.trade) return;
  const free = open(f), quick = !def.hold && !def.crit, set = def.hold && !def.crit && G.t - p.shook < P.steady;
  const shot = def.shot || def.spell || def.word;
  if (!def.crit && f.mode !== 'stagger' && !(shot && P.far === false)) {
    /* what it did (game/combat.js has just added it), and what it should have: earned, a light blow does more and a
       heavy weapon's all of its own weight; not earned, `keeps` of it, and never more by the second than SHAKE of that */
    const did = def.post * 10 * (att.postK || 1) * (att.postMod ? att.postMod(def) : 1);
    const due = free ? did * (def.light ? P.earned : 1) : (set || shot ? Math.min(P.keeps, 0.4) : quick ? P.keeps : 1) * (def.hold || P.keeps < 1 ? Math.min(did, SHAKE * beat(def)) : did);
    if (due !== did) f.post = Math.max(0, f.post - did + due);
  }
  if (free) return;
  p.firmN = (G.t < p.till ? p.firmN || 0 : 0) + 1; if (P.firm && p.firmN >= P.firm) p.firmT = G.t + FIRM;
  /* a slow blow counts for as many quick ones as would have gone into its time */
  /* and the breath a chain of three takes (END, game/moves.js; Session 4077) is not a leaving off: the next chain's blows are added to this one's. It is only the count that is
     kept through it: `pressed` goes by `till`, so nobody who has stopped to breathe is hurried by it */
  const rest = att.owes && ends(def) ? (END[att.hand.name] ?? END.other) + 0.1 : 0;
  p.knocks = (G.t < Math.max(p.till, p.bridge || 0) ? p.knocks : 0) + Math.max(1, beat(def) / SWORD); p.till = G.t + (def.hold ? Math.max(P.knock, 1.5) : P.knock + Math.max(0, beat(def) - SWORD)); p.bridge = p.till + rest;
}
/* the same of a blow its guard has met (game/combat.js asks, `n` being all that blow's weight): one with weight
   (more than a sword's plain cut has, 13) beats a guard down, and not another until it has been let alone */
function braced(f, def, n) {
  const p = f.parked, P = p.P; if (def.crit || n <= 14 || open(f)) return n;
  const set = G.t - p.shook < P.steady; p.shook = G.t;
  return set ? 13 : n;
}
/* its blows by hand have come often enough that it waits no longer */
export const pressed = (f, P) => { const p = park(f); return p.knocks >= P.knocks && G.t < p.till; };
/* its blow lands on one who struck it while it was being told, and never left off: a trade is worth `trade` times the
   blow to it (`dmgMod`, game/combat.js). One who had stopped to look pays what they always did. "Never left off" is
   two quick blows landed on it since it began, or one slow one (`knock`); or to be caught in the middle of a swing that
   was begun `SEEN` seconds or more after its own was there to be seen: with a slow weapon that swing is all there is
   time for, and it had landed nothing yet to be counted by. One begun before the enemy moved is nobody's fault,
   but for a held blow gathered while its feet are still set against the last */
const SEEN = 0.25, WEIGHT = 0.25;
function traded(f, tgt, a) {
  const p = park(f), P = p.P, w = tgt && tgt.act, d = w && w.def, shot = !!(d && (d.shot || d.spell || d.word));
  if (open(f) || P.trade === 1 || (P.shots && !shot) || (shot && f.dist(tgt) - f.radius - tgt.radius > P.within + 1)) return 1;   /* a shot from further off is no trade; `shots`: a kind no blade can stand on asks this only of those who shoot at arm’s length */
  const T = (shot && P.shot) || P.trade;   /* `shot`: what a trade with one who shoots at arm's length is worth, where it is not `trade` */
  const mid = !!(d && a && a.t !== undefined && (d.hit || d.loose) && w.t < (d.chain || d.dur) && (a.t / (a.rate || 1) - w.t - (w.held || 0) >= SEEN || (d.hold && G.t - p.shook < P.steady)));
  return mid || (p.knocks >= 1.9 && G.t < p.till) ? T * (mid ? 1 + WEIGHT * (beat(d) / SWORD - 1) : 1) : 1;   /* and the more weight is in that swing, the worse it is to be caught in it */
}
/* it has begun its answer: the count starts again */
export function answered(f) { const p = park(f); p.knocks = 0; p.answers = true; }

/* each frame it is in the fight (its mind calls this): the count kept. `d` is the distance between their middles */
export function parking(f, tg, d, dt, P) {
  const p = park(f), a = f.act; if (P.trade && !p.P) { steady(f); f.braced = (def, n) => braced(f, def, n); if (!f.dmgMod) f.dmgMod = (tgt, def, b) => traded(f, tgt, b); } p.P = P;
  /* a blow of its own is over (or past the moment it could land) and got nobody: it is open */
  if (P.trade) {
    if (a !== p.act) { p.act = a; if (a && !p.answers) p.knocks = 0; /* what counts against a trade is what lands after this (a mind that says `answered` keeps its own count) */ p.fed = false; p.shut = false; }
    if (P.missed && a && !a.def.slip && !p.shut && !p.fed && a.t > (a.def.land ?? (a.def.hit ? a.def.hit[1] : 1e9)) + 0.06) { p.shut = true; if (!(tg && tg.down)) { p.openT = G.t + P.missed; p.knocks = 0; } }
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
