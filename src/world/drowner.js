/* global THREE */
/* The drowner (Session 3945): about one in three of the drowned. Michael, 28 Dec 2026, of the fight in the water: "If you are grabbed, these skeletons should pull you underwater ... at least
   some should. Some should try to drown you, and you should have to click free of their grip." Told by world/sea-dead-fight.js, which has the rest of them; nothing here is saved.
     (and one that is swum past within its arms' reach has you by the legs from there: Session 4073)
     stalk    it swims at you, seen, and some metres off puts its head down and goes in under your legs. Bubbles come up over it
     rise     a low call, both its arms go up over its head (`warn` seconds), and it comes straight up under you. It has no swing. Swim aside, strike it or kick away and it misses;
              a guard is no use against what comes from below
     clutch   it has you by the legs, and strikes nothing: you go under and down, and your breath runs twice as fast. And then the others come (below)
   THE PILE (Session 4010). Michael, 29 Dec 2026: "They should pile on and make it harder and harder to break free. You should potentially 5-10 all pulling at you at once if you're not careful ... They should
   swim to wherever you are, grab you, and then pull at your legs." While one has you, any other that is by swims in and takes a hold of its own (`PLACES`), up to ten. Each more pulls you down faster, runs your breath
   quicker and holds harder. Presses shake them off one at a time, the last to come first, and each thrown off is struck and out of it for `spent` seconds, so a press is always worth it.
   HOW MANY COME is what you do (`Shoal.heat`): staying where you are, striking at nothing, bleeding, and hanging in their hands without a fight all draw more. Swimming on and hitting what you strike at draws fewer
   BREAKING FREE is as it is from the fog's crews (world/foggrab.js): the same button, the same words and the same bar. Each press of attack is a wrench at it, and the one that breaks the grip
   is a blow as well: it is struck, and thrown off for `reel` seconds, and you kick up. No more than `pace` presses a second count for anything, and the button held down does it too, at `held`.
   Anything else that lands on it looses it at once. It lets go of itself after `keep` seconds, or it would drown one who has not seen what to do.
   Nobody is drawn under again for `grace`. It follows nobody out of the water. First guesses, measured in the devlog */
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { clamp, damp, dampAngle, lerp, sat } from '../core/util.js';
import { Zones } from './collide.js';
import { strike } from '../game/combat.js';
import { HEAT } from './sea-dead-heat.js';
import { MOVES } from '../game/moves.js';
import { Under } from '../fx/underwater.js';

/* after the bell (`Shoal.doom`, sea-dead-lure.js): they are on you one after another as fast as they can swim it, however you struggle, and the first holds harder */
const DOOM = { first: 0.1, join: 0.2, come: 5.4, need: 9, pause: 0.5 };
export const PULL = { lead: 1.45, hunt: 5.8, one: 3, under: 3.7, swim: 3.3, find: 6, warn: 0.6, climb: 2.8, veer: 1.3, touch: 0.85, miss: 2.6, need: 6, pace: 4.5, held: 3, idle: 0.6, drain: 1.5, sink: 1.45, deep: 10.5, keep: 7.5, reel: 3.2, up: 5.2, grace: 8, calm: 5,
  duck: 4 /* how near it goes under */, come: 3.6, near: 14, first: 0.5, wild: 2 /* and so much longer while you struggle */, join: [1.3, 0.6] /* seconds from one taking hold to the next, unhurried and with the whole crowd drawn */, each: 3.6, more: 0.2, heavy: 0.22, fast: 3.1, burn: 0.07, spent: 15 /* one thrown off is out of that struggle */, power: 5 };
const V3 = THREE.Vector3, _a = new V3();
/* is this one of them? By its number, so the same one always is; a link may say (`b.pulls`) */
export const pulls = (b) => b.pulls ?? b.i % PULL.one === 1;
/* and can it be done here: under water of its own depth, by one who can go under it */
export function room(p) { return !!G.diving && !p.down && Zones[p.zone].groundAt(p.pos.x, p.pos.z, p.pos.y + 0.3) < p.pos.y - 3; }
const trail = (b, n, r = 0.25) => { if (Under.built && !G.noDraw) for (let i = 0; i < n; i++) Under.bubble(b.x + (Math.random() - 0.5) * 2 * r, b.y + 1.9 + Math.random() * 0.4, b.z + (Math.random() - 0.5) * 2 * r, 0.015 + Math.random() ** 2 * 0.05, 0, 0.5, 0); };

/* WHERE EACH HAS HOLD, up to ten of them, no two in one place (Session 4010). `a`: the way it hangs from you, off your back; `r`, `y`: where its feet are, out from you and over your own; `lean`: how far it is
   stretched toward you, so that its hands are where they hold: five at the legs, all round; two at the cloak, from behind; three at the ankles of those who have your legs. Given out in this order */
const TAU = Math.PI * 2, leg = (i) => ({ a: 0.63 + i * TAU / 5, r: 1.2, y: -1.62, lean: 0.5 }), low = (i) => ({ a: 0.63 + i * TAU / 5, r: 1.98, y: -3.62, lean: 0.36, on: i });
export const PLACES = [leg(0), leg(1), leg(2), leg(3), leg(4), { a: 0.34, r: 2.15, y: 0.16, lean: 1.12 }, { a: -0.34, r: 2.15, y: 0.16, lean: 1.12 }, low(0), low(2), low(3)], ORDER = [0, 2, 5, 3, 1, 6, 4, 7, 8, 9];

/* the hold itself, as game/diving.js asks after one (`hold`): one pile in the game, `men` in the order they came */
export const Drag = {
  men: [], p: null, shoal: null, sea: null /* the diving it holds you in: G.diving may be put away before it ends */, t: 0, got: 0, owed: 0, last: -9, nextJoin: 0, most: 0, bound: { v: 0, last: -9, say: '' }, sink: Array(11).fill(0),
  get b() { return this.men[0] || null; },
  get n() { return this.men.length; },
  has(b) { return this.men.includes(b); },
  /* presses that the last to come is worth: one alone is as it was; each more there are, the harder every one of them holds */
  need() { return this.n > 1 ? PULL.each + PULL.more * (this.n - 1) : this.shoal && this.shoal.doom ? DOOM.need : PULL.need; },
  slot(b) { return ORDER.find((k) => !this.men.some((m) => m.place === k) && !(this.shoal && this.shoal.coming.some((q) => q !== b && q.aim === k))); },
  take(b, shoal, p) {
    if (this.n || !G.diving || G.diving.hold || p.dead || p.down || p.rapt) return false;
    if (p.mode !== 'dive') { if (p.mode !== 'move' || p.gliding) return false; G.diving.enter(p, -3); }
    this.men = [b]; b.place = ORDER[0]; this.p = p; this.shoal = shoal; this.t = this.got = this.owed = 0; this.most = 1; this.last = G.t; this.nextJoin = G.t + (shoal.doom ? DOOM.first : PULL.first); this.bound.v = 0; this.bound.last = -9; p.clutch = this.bound; this.sea = G.diving; this.sea.hold = this; if (G.waterfight) { G.waterfight.end(); G.waterfight.jolt(p); }
    Input.clear('attack'); G.cam?.shake(0.35); say('fog_grab', p.pos, 1); G.emit('gripped', p, b.foe); return true;
  },
  /* may this one come and take hold as well: as many as you have drawn (`Shoal.heat`), one after another */
  open(shoal) { return this.n > 0 && this.shoal === shoal && G.t > this.nextJoin && this.n + shoal.coming.length < shoal.crowd && this.slot() !== undefined; },
  /* and it has set out */
  sets(b, shoal) { b.st = 'join'; b.sT = 0; b.aim = this.slot(b); shoal.coming.push(b); this.nextJoin = G.t + (shoal.doom ? DOOM.join : lerp(PULL.join[0], PULL.join[1], shoal.heat) * (G.t - this.last < PULL.idle ? PULL.wild : 1)); },
  join(b) { b.place = this.slot(b); if (b.place === undefined) return false; this.men.push(b); this.most = Math.max(this.most, this.n); /* (what you had done toward the last one's grip counts against this one's) */ G.cam?.shake(0.2); say('fog_grab', this.p.pos, 0.8); return true; },
  /* where the feet of the one who has that place are */
  at(k, p, o) { const q = PLACES[k], a = p.yaw + q.a; o.set(p.pos.x + Math.sin(a) * q.r, p.pos.y + q.y, p.pos.z + Math.cos(a) * q.r); return o; },
  /* one of them is off, however it came off */
  drop(b) { const i = this.men.indexOf(b); if (i < 0) return; this.men.splice(i, 1); b.place = undefined; b.spent = G.t + PULL.spent; if (!this.n) this.end(); },
  /* it is over, however it ended */
  end() { const p = this.p; if (!this.sea) return; for (const b of this.men) { b.place = undefined; b.spent = G.t + PULL.spent; } this.men = []; if (p.clutch === this.bound) p.clutch = null; if (this.sea.hold === this) this.sea.hold = null; this.sea = null; this.bound.v = 0; const s = this.shoal; s.heat *= 0.4; s.nextPull = G.t + (s.doom ? DOOM.pause : PULL.grace); s.next = Math.max(s.next, G.t + (s.doom ? DOOM.pause : PULL.calm)); /* (after the bell nobody is let alone) */ G.emit('ungripped', p); },
  /* loose of all of them: you kick up, and they go back and down */
  free(p) { this.end(); if (p.dead || p.mode !== 'dive') return; p.vel.y = Math.max(p.vel.y, PULL.up); G.diving.drift = true; Under.burst(p, 26); say('fog_loose', p.pos, 1); say('kick_under', p.pos, 0.9); G.cam?.shake(0.3); },
  /* asked by game/diving.js each step under water: how many have hold of you */
  under(p, dt, ctl) {
    for (const b of [...this.men]) if (b.st !== 'clutch' || !b.foe || b.dead) { if (this.n === 1) { this.free(p); return 0; } this.drop(b); }
    if (!this.n) return 0; this.t += dt; const was = this.got;
    if (ctl && Input.pressed('attack')) { this.owed = Math.min(1.5, this.owed + 1); this.last = this.bound.last = G.t; say('fog_wrench', p.pos, 0.5 + 0.3 * this.bound.v); }
    /* presses are worked off at a pace, so that a fast hand is no better than an ordinary one */
    const m = Math.min(this.owed, PULL.pace * dt); this.owed -= m; let add = m; if (ctl && Input.down('attack')) { this.last = G.t; if (Input.heldFor('attack') > 0.25 || !m) add = Math.max(add, PULL.held * dt); }
    if (G.diving.spear) { add += PULL.power * dt; this.last = G.t; }   /* (the water's own power, on jump: they are torn off by the speed of it) */
    this.got += add; if (Math.floor(this.got) > Math.floor(was) && !Input.pressed('attack')) this.bound.last = G.t; if (G.t - this.last > PULL.idle) this.got = Math.max(0, this.got - PULL.drain * dt);
    this.bound.v = clamp(this.got / this.need(), 0, 1); this.bound.say = G.diving.magic && p.mp > 8 ? 'power' : ''; Input.clear('attack'); Input.clear('heavy');
    const under = p.pos.y - Zones[p.zone].groundAt(p.pos.x, p.pos.z, p.pos.y + 0.3), foot = -Math.min(...this.men.map((b) => PLACES[b.place].y)), deep = p.pos.y <= G.diving.top(p.pos) - PULL.deep || under < foot + 0.4; for (let i = 1; i < 11; i++) this.sink[i] = deep ? 0 : Math.min(PULL.fast, PULL.sink + PULL.heavy * (i - 1));
    if (this.got >= this.need() - 1e-6) { this.wrench(p); return this.n; }
    /* one alone lets go of itself in the end, or it would drown one who has not seen what to do. Not while others are coming */
    if (this.n === 1 && this.t > PULL.keep) { const b = this.b; b.st = 'hurt'; b.sT = PULL.reel; b.vx = b.vz = 0; b.vy = -1.5; this.free(p); return 0; } if (this.n > 1) this.t = Math.min(this.t, PULL.keep - 2); return this.n;
  },
  /* how much faster your breath goes than with one */
  burn() { return 1 + PULL.burn * Math.max(0, this.n - 1); },
  /* the press that breaks a grip is a blow with whatever is in the hand, at the last who came; the rest have you still */
  wrench(p) {
    const b = this.men[this.n - 1], f = b.foe, W = G.waterfight, h = p.weapon ? p.hand : { name: 'steel', quick: 'light1' }, m = MOVES[h.quick] || {}, k = W ? W.PART[h.name]?.[0] || 1 : 1; f.centre(_a); this.got = 0;
    if (this.n === 1) this.free(p); else { this.drop(b); this.shoal.heat = Math.max(0, this.shoal.heat - HEAT.off); p.vel.y = Math.max(p.vel.y, 0.6); Under.burst(p, 10); say('fog_loose', p.pos, 0.6); G.cam?.shake(0.18); this.nextJoin = Math.max(this.nextJoin, G.t + (this.shoal.doom ? DOOM.join : PULL.join[1])); }
    strike(p, f, { name: 'water', dmg: (p.shoots ? 0.8 : m.dmg || 1) * k, post: 0.4, stop: 0.06, light: true }, { def: {}, hit: new Set(), n: ++p.swingN, charge: 1, water: true }, _a.clone()); say('thud_under', _a, 1);
    if (!b.dead) { b.st = 'hurt'; b.sT = PULL.reel; const x = b.x - p.pos.x, z = b.z - p.pos.z, l = Math.hypot(x, z) || 1; b.vx = x / l * 3; b.vz = z / l * 3; b.vy = -4; }
  },
};
/* along the way it is going: 0 is up, a quarter turn level, more is head down */
const along = (vx, vy, vz) => Math.atan2(Math.hypot(vx, vz), vy);

/* one of them for a step, while it is at it. `go`: where it swims to and how fast (world/sea-dead-fight.js moves it); its look is `tip`, `lift` and `grab`, as there, and `flat` (it swims) and `lean`. False: it is not at any of this */
export function stalks(b, dt, p, shoal, on, q) {
  const F = PULL, W = G.waterfight, flat = Math.hypot(p.pos.x - b.x, p.pos.z - b.z), f = b.foe; q.v = 0; q.tip = q.grab = q.lift = q.flat = q.lean = 0;
  if (Drag.has(b) && b.st !== 'clutch') { if (Drag.n === 1) Drag.free(p); else Drag.drop(b); }
  if (b.st === 'stalk') {
    if (!on || !room(p) || G.diving.hold || b.sT > F.find) { shoal.loose(b); return true; } /* one who swims hard for home it gets ahead of, and comes up on the line they are on: hold it and you are caught, turn aside and it misses (the chase, world/sea-dead-chase.js; Session 3969) */
    /* it swims at you along the top of the water, or at your own depth, where it can be seen; near you it puts its head down and goes in under your legs. (It sank where it stood, eight metres off, and was next seen
       under you: "it looks like they drop into the water, and then pull you"; Michael, 29 Dec 2026; Session 4010) */
    const hard = shoal.haste > 0, slow = Math.hypot(p.vel.x, p.vel.z) < 1.2 /* one who swims on it does not go under for: it meets them, and has them if they come within its arms (sea-dead-fight.js, `snatch`; Session 4073) */, L = hard ? F.lead : 0, tx = p.pos.x + p.vel.x * L, tz = p.pos.z + p.vel.z * L, off = Math.hypot(tx - b.x, tz - b.z), y = p.pos.y - F.under; q.x = tx; q.z = tz; q.y = off > F.duck || !slow ? (p.mode === 'dive' ? p.pos.y : b.base) : y; q.v = hard ? F.hunt : F.swim; q.flat = 1; q.lean = along(tx - b.x, q.y - b.y, tz - b.z); if (off < 0.9) { q.flat = 0; q.lean = 0; } if (Math.random() < dt * 8) trail(b, 1);
    if (off < 0.7 && b.y < p.pos.y - 2.4 && G.t > (shoal.told || 0) && !Drag.n) { b.st = 'rise'; b.sT = 0; b.tried = false; shoal.told = G.t + 0.7; say('drowner_call', p.pos, 1); trail(b, 26, 0.5); if (p.mode !== 'dive' && G.fx) G.fx.ripple(p.pos.x, p.pos.z, 1.5, 22); }
    return true;
  }
  if (b.st === 'rise') {
    q.lift = sat(b.sT / (F.warn * 0.8)); if (!on) { shoal.loose(b); return true; } if (Math.random() < dt * 30) trail(b, 1); if (b.sT < F.warn) return true;
    /* up, and a little toward where you have got to; not so much that swimming on does not leave it behind */
    const l = flat || 1, m = Math.min(flat, F.veer * dt) / l; shoal.go(b, b.x + (p.pos.x - b.x) * m, b.y + F.climb * dt, b.z + (p.pos.z - b.z) * m, true); const gap = p.pos.y - b.y;
    if (!b.tried && gap < 1.35) { b.tried = true; if (flat < F.touch && gap > -0.6 && !(W && W.bursting(p)) && Drag.take(b, shoal, p)) { b.st = 'clutch'; b.sT = 0; return true; } }
    if (gap < -0.2 || b.sT > F.miss) { shoal.loose(b); b.rest = 2.5; } return true;
  }
  /* another, while one has you: it swims to the place there is for it, from outside and below, stretches, and has hold of that */
  if (b.st === 'join') {
    const k = Drag.shoal === shoal && Drag.n ? (b.aim = Drag.slot(b)) : undefined; if (!on || k === undefined || b.sT > F.find) { shoal.loose(b); b.rest = 0.6; return true; }
    const P = PLACES[k]; Drag.at(k, p, _a); const d = Math.hypot(_a.x - b.x, _a.y - b.y, _a.z - b.z), out = Math.hypot(_a.x - b.x, _a.z - b.z); q.x = _a.x; q.y = _a.y - (out > 1.6 ? 0.7 : 0); q.z = _a.z; q.v = shoal.doom ? DOOM.come : F.come; const t = sat((d - 0.5) / 1.4); q.flat = t > 0.3 ? 1 : 0; q.lift = 1 - t; q.lean = lerp(P.lean, along(q.x - b.x, q.y - b.y, q.z - b.z), t); if (Math.random() < dt * 10) trail(b, 1);
    if (d < 0.5 && Drag.join(b)) { b.st = 'clutch'; b.sT = 0; } return true;
  }
  if (b.st === 'clutch') {
    q.lift = 1; q.grab = 1; if (!Drag.has(b) || p.dead || p.rapt || p.mode !== 'dive') { if (Drag.has(b)) Drag.end(); b.st = 'hurt'; b.sT = F.reel; b.vx = b.vz = 0; b.vy = -2; return true; }
    /* one who has another's ankles goes over that one's place when it is gone */
    { const P = PLACES[b.place]; if (P.on !== undefined && !Drag.men.some((m) => m.place === P.on)) b.place = P.on; }
    /* hauling, each in its own time, and shaken about as you kick */
    const P = PLACES[b.place], s = Math.sin(G.t * 7 + b.i * 1.9) * 0.05, h = Math.max(0, Math.sin(G.t * 3.1 + b.i * 2.3)) * 0.14, e = 1 - Math.exp(-14 * dt); Drag.at(b.place, p, _a); b.x += (_a.x + s - b.x) * e; b.z += (_a.z - s - b.z) * e; b.deep = damp(b.deep, Math.max(0, b.base - (_a.y - h)), 14, dt); q.lean = P.lean + s; b.yaw = dampAngle(b.yaw, p.yaw + P.a, 12, dt); if (Math.random() < dt * 5) trail(b, 1); f.combatT = G.t; return true;
  }
  return false;
}

/* and it is over if you die in its hands, or are somewhere else (another scene begun) */
G.on('region', () => Drag.end()); G.on('death', (a) => { if (a === Drag.p) Drag.end(); });
