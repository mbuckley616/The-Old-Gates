/* global THREE */
/* The drowner (Session 3945): about one in three of the drowned. Michael, 28 Dec 2026, of the fight in the water: "If you are grabbed, these skeletons should pull you underwater ... at least
   some should. Some should try to drown you, and you should have to click free of their grip." Told by world/sea-dead-fight.js, which has the rest of them; nothing here is saved.
     stalk    it does not swim at you. It goes down, out of sight, until it is right under you. Bubbles come up over it
     rise     a low call, both its arms go up over its head (`warn` seconds), and it comes straight up under you. It has no swing. Swim aside, strike it or kick away and it misses;
              a guard is no use against what comes from below
     clutch   it has you by the legs, and strikes nothing: you go under and down, and your breath runs twice as fast. One of them at a time, and no other can take hold meanwhile
   BREAKING FREE is as it is from the fog's crews (world/foggrab.js): the same button, the same words and the same bar. Each press of attack is a wrench at it, and the one that breaks the grip
   is a blow as well: it is struck, and thrown off for `reel` seconds, and you kick up. No more than `pace` presses a second count for anything, and the button held down does it too, at `held`.
   Anything else that lands on it looses it at once. It lets go of itself after `keep` seconds, or it would drown one who has not seen what to do.
   Nobody is drawn under again for `grace`. It follows nobody out of the water. First guesses, measured in the devlog */
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { clamp, damp, dampAngle, sat } from '../core/util.js';
import { Zones } from './collide.js';
import { strike } from '../game/combat.js';
import { MOVES } from '../game/moves.js';
import { Under } from '../fx/underwater.js';

export const PULL = { lead: 1.45, hunt: 5.8, one: 3, under: 3.7, swim: 3.3, find: 6, warn: 0.6, climb: 2.8, veer: 1.3, touch: 0.85, miss: 2.6, need: 6, pace: 4.5, held: 2, idle: 0.6, drain: 1.5, sink: 1.45, deep: 10.5, keep: 7.5, reel: 3.2, up: 5.2, grace: 8, calm: 5 };
const V3 = THREE.Vector3, _a = new V3();
/* is this one of them? By its number, so the same one always is; a link may say (`b.pulls`) */
export const pulls = (b) => b.pulls ?? b.i % PULL.one === 1;
/* and can it be done here: under water of its own depth, by one who can go under it */
export function room(p) { return !!G.diving && !p.down && Zones[p.zone].groundAt(p.pos.x, p.pos.z, p.pos.y + 0.3) < p.pos.y - 3; }
const trail = (b, n, r = 0.25) => { if (Under.built && !G.noDraw) for (let i = 0; i < n; i++) Under.bubble(b.x + (Math.random() - 0.5) * 2 * r, b.y + 1.9 + Math.random() * 0.4, b.z + (Math.random() - 0.5) * 2 * r, 0.015 + Math.random() ** 2 * 0.05, 0, 0.5, 0); };

/* the hold itself, as game/diving.js asks after one (`hold`). One in the game */
export const Drag = {
  b: null, p: null, shoal: null, sea: null /* the diving it holds you in: G.diving may be put away before it ends */, t: 0, got: 0, owed: 0, last: -9, bound: { v: 0, last: -9, say: '' }, sink: [0, PULL.sink],
  take(b, shoal, p) {
    if (this.b || !G.diving || G.diving.hold || p.dead || p.down || p.rapt) return false;
    if (p.mode !== 'dive') { if (p.mode !== 'move' || p.gliding) return false; G.diving.enter(p, -3); }
    this.b = b; this.p = p; this.shoal = shoal; this.t = this.got = this.owed = 0; this.last = G.t; this.bound.v = 0; this.bound.last = -9; p.clutch = this.bound; this.sea = G.diving; this.sea.hold = this; if (G.waterfight) { G.waterfight.end(); G.waterfight.jolt(p); }
    Input.clear('attack'); G.cam?.shake(0.35); say('fog_grab', p.pos, 1); G.emit('gripped', p, b.foe); return true;
  },
  /* it is over, however it ended */
  end() { const p = this.p; if (!this.b) return; this.b = null; if (p.clutch === this.bound) p.clutch = null; if (this.sea && this.sea.hold === this) this.sea.hold = null; this.bound.v = 0; const s = this.shoal; s.nextPull = G.t + PULL.grace; s.next = Math.max(s.next, G.t + PULL.calm); G.emit('ungripped', p); },
  /* loose of it: you kick up, and it goes back and down */
  free(p) { this.end(); if (p.dead || p.mode !== 'dive') return; p.vel.y = Math.max(p.vel.y, PULL.up); G.diving.drift = true; Under.burst(p, 26); say('fog_loose', p.pos, 1); say('kick_under', p.pos, 0.9); G.cam?.shake(0.3); },
  /* asked by game/diving.js each step under water: how many have hold of you */
  under(p, dt, ctl) {
    const b = this.b; if (!b || b.st !== 'clutch' || !b.foe || b.dead) { if (b) this.free(p); return 0; } this.t += dt; const was = this.got;
    if (ctl && Input.pressed('attack')) { this.owed = Math.min(1.5, this.owed + 1); this.last = this.bound.last = G.t; say('fog_wrench', p.pos, 0.5 + 0.3 * this.bound.v); }
    /* presses are worked off at a pace, so that a fast hand is no better than an ordinary one */
    const m = Math.min(this.owed, PULL.pace * dt); this.owed -= m; let add = m; if (ctl && Input.down('attack')) { this.last = G.t; if (Input.heldFor('attack') > 0.25 || !m) add = Math.max(add, PULL.held * dt); }
    this.got += add; if (Math.floor(this.got) > Math.floor(was) && !Input.pressed('attack')) this.bound.last = G.t; if (G.t - this.last > PULL.idle) this.got = Math.max(0, this.got - PULL.drain * dt);
    this.bound.v = clamp(this.got / PULL.need, 0, 1); this.bound.say = G.diving.magic && p.mp > 8 ? 'power' : ''; this.sink[1] = p.pos.y > G.diving.top(p.pos) - PULL.deep ? PULL.sink : 0; Input.clear('attack'); Input.clear('heavy');
    if (this.got >= PULL.need - 1e-6) { this.wrench(p, b); return 0; } if (this.t > PULL.keep) { b.st = 'hurt'; b.sT = PULL.reel; b.vx = b.vz = 0; b.vy = -1.5; this.free(p); return 0; } return 1;
  },
  /* the press that breaks it is a blow with whatever is in the hand */
  wrench(p, b) {
    const f = b.foe, W = G.waterfight, h = p.weapon ? p.hand : { name: 'steel', quick: 'light1' }, m = MOVES[h.quick] || {}, k = W ? W.PART[h.name]?.[0] || 1 : 1; f.centre(_a); this.free(p);
    strike(p, f, { name: 'water', dmg: (p.shoots ? 0.8 : m.dmg || 1) * k, post: 0.4, stop: 0.06, light: true }, { def: {}, hit: new Set(), n: ++p.swingN, charge: 1, water: true }, _a.clone()); say('thud_under', _a, 1);
    if (!b.dead) { b.st = 'hurt'; b.sT = PULL.reel; const x = b.x - p.pos.x, z = b.z - p.pos.z, l = Math.hypot(x, z) || 1; b.vx = x / l * 3; b.vz = z / l * 3; b.vy = -4; }
  },
};

/* one of them for a step, while it is at it. `go`: where it swims to and how fast (world/sea-dead-fight.js moves it); its look is `tip`, `rear`, `lift` and `grab`, as there. False: it is not at any of this */
export function stalks(b, dt, p, shoal, on, q) {
  const F = PULL, W = G.waterfight, flat = Math.hypot(p.pos.x - b.x, p.pos.z - b.z), f = b.foe; q.v = 0; q.tip = q.rear = q.grab = q.lift = 0;
  if (Drag.b === b && b.st !== 'clutch') Drag.free(p);
  if (b.st === 'stalk') {
    if (!on || !room(p) || G.diving.hold || b.sT > F.find) { shoal.loose(b); return true; } /* one who swims hard for home it gets ahead of, and comes up on the line they are on: hold it and you are caught, turn aside and it misses (the chase, world/sea-dead-chase.js; Session 3969) */
    const hard = shoal.haste > 0, L = hard ? F.lead : 0, tx = p.pos.x + p.vel.x * L, tz = p.pos.z + p.vel.z * L, flat = Math.hypot(tx - b.x, tz - b.z), y = p.pos.y - F.under; q.x = tx; q.z = tz; q.y = flat > 3.5 ? Math.min(y, b.y) : y; q.v = hard ? F.hunt : F.swim; q.tip = flat > 1.4 ? 0.95 : 0.1; if (Math.random() < dt * 8) trail(b, 1);
    if (flat < 0.7 && b.y < p.pos.y - 2.4 && G.t > (shoal.told || 0) && !shoal.holder) { b.st = 'rise'; b.sT = 0; b.tried = false; shoal.told = G.t + 0.7; say('drowner_call', p.pos, 1); trail(b, 26, 0.5); if (p.mode !== 'dive' && G.fx) G.fx.ripple(p.pos.x, p.pos.z, 1.5, 22); }
    return true;
  }
  if (b.st === 'rise') {
    q.lift = sat(b.sT / (F.warn * 0.8)); if (!on) { shoal.loose(b); return true; } if (Math.random() < dt * 30) trail(b, 1); if (b.sT < F.warn) return true;
    /* up, and a little toward where you have got to; not so much that swimming on does not leave it behind */
    const l = flat || 1, m = Math.min(flat, F.veer * dt) / l; shoal.go(b, b.x + (p.pos.x - b.x) * m, b.y + F.climb * dt, b.z + (p.pos.z - b.z) * m, true); const gap = p.pos.y - b.y;
    if (!b.tried && gap < 1.35) { b.tried = true; if (flat < F.touch && gap > -0.6 && !(W && W.bursting(p)) && !shoal.holder && Drag.take(b, shoal, p)) { b.st = 'clutch'; b.sT = 0; shoal.holder = b; return true; } }
    if (gap < -0.2 || b.sT > F.miss) { shoal.loose(b); b.rest = 2.5; } return true;
  }
  if (b.st === 'clutch') {
    q.lift = 1; q.grab = 1; if (Drag.b !== b || p.dead || p.rapt || p.mode !== 'dive') { if (Drag.b === b) Drag.end(); b.st = 'hurt'; b.sT = F.reel; b.vx = b.vz = 0; b.vy = -2; shoal.holder = null; return true; }
    /* by the legs, a little behind them, and shaken about as you kick */
    const s = Math.sin(G.t * 7) * 0.05, bx = Math.sin(p.yaw) * 0.16 + s, bz = Math.cos(p.yaw) * 0.16 - s, k = 1 - Math.exp(-16 * dt); b.x += (p.pos.x + bx - b.x) * k; b.z += (p.pos.z + bz - b.z) * k; b.deep = damp(b.deep, Math.max(0, b.base - (p.pos.y - 1.75)), 16, dt); if (Math.random() < dt * 9) trail(b, 1); f.combatT = G.t; return true;
  }
  return false;
}

/* and it is over if you die in its hands, or are somewhere else (another scene begun) */
G.on('region', () => Drag.end()); G.on('death', (a) => { if (a === Drag.p) Drag.end(); });
