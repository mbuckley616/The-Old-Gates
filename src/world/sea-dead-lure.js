/* global THREE */
/* The drowned come to the bell (Session 3919; made again in Session 3969). Michael, 28 Dec 2026, of the crowd that stood in rows before the tower with its arms up: "I don't like the mindless horde that
   spawns and cannot be attacked. I want to have actual targetable enemies". So the crowd is gone, and the bell calls the ones there are (world/sea-dead.js has the list): from wherever in the town each
   of them lies or is swimming it comes to the water before the tower, under the wall one looks over, at its own pace and round the houses, and stays there, looking up, for as long as the bell goes on by its own weight: `stay` seconds
   from the last time it was rung, each stroke fainter than the one before. All that while it is an enemy like any other: it can be locked on to, struck and killed; and one you come within `deaf` metres of
   has done with listening. When the bell stops they are after you again, from there.
     So it is a thing to use, and nobody need: ring it and get down on the other side, and a swimmer is most of the way to the ship before they turn round. It moves nobody and holds nobody; it is one more
   place to wish to be, read by the chase (world/sea-dead-chase.js). Everything goes by the game's clock. First guesses */
import { G } from '../game/ctx.js';
import { clamp, lerp } from '../core/util.js';
import { Zones } from './collide.js';

export const LURE = { stay: 90, toll: 5.5 /* between its strokes */, deaf: 7, ring: [41, 53], wide: 0.42 /* radians to either side */ };
const turn = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);
/* lying on the water's underside, arms out before it: the legs do the work */
export function swim(b, c, dt) {
  const B = b.rig.bones, t = (c.ph += dt * (1.5 + c.v * 0.5)), k = c.lie, s = Math.sin(t * 2), u = Math.sin(t * 0.8);
  turn(B.hips, 0, 0.1 * s); turn(B.spine, 0.04 * u, 0, 0.06 * s); turn(B.chest, 0, 0.12 * s); turn(B.neck, 0.35 * k); turn(B.head, 0.35 * k + 0.05 * u, 0, 0.1 * u);
  for (const [n, e] of [['R', 1], ['L', -1]]) { turn(B['arm' + n], lerp(0.35, 2.75 + 0.2 * e * s, k), 0, e * lerp(0.16, 0.24, k)); turn(B['fore' + n], lerp(0.25, 0.12, k)); turn(B['hand' + n], 0); turn(B['thigh' + n], 0.32 * e * s * lerp(0.4, 1, k)); turn(B['shin' + n], -0.3 - 0.2 * e * s); }
}
export class Lure {
  /* `to`: the way, off the middle, that one who rings it looks out: they come to the water on that side, where they can be seen, and leave the others free */
  constructor(dead, to) { this.dead = dead; this.to = Math.atan2(to[1], to[0]); this.at = -1e9; this.seats = new Map(); this.up = { x: 0, y: 24, z: 0 }; /* the bell over them: what they look at */ this.way = null; }
  /* it has been rung */
  call() { if (this.dead.here) { this.dead.fresh(); this.at = G.t; } }
  still() { this.at = -1e9; }
  get on() { return G.t >= this.at && G.t - this.at < LURE.stay; }
  /* how much of it is left, 1 to 0 */
  get left() { return clamp(1 - (G.t - this.at) / LURE.stay, 0, 1); }
  /* they were all up when it was rung, and are now under the tower: the stone does not go to sleep for it */
  holds() { return this.on && this.dead.peak >= 1; }
  /* does this one hear it, with you so far off? Not one that has you, or is at you */
  hears(b, off) { return this.on && b.st === 'wait' && off > LURE.deaf + (b.hunt && b.hunt.at ? 2 : 0); }
  /* where it comes to: before the tower, each at a place of its own, in open water */
  seat(b) {
    let s = this.seats.get(b); if (s) return s; const Z = Zones.sea; for (let k = 0; k < 40; k++) { const a = this.to + LURE.wide * (((b.i * 0.618 + k * 0.137) % 1) * 2 - 1), r = lerp(LURE.ring[0], LURE.ring[1], ((b.i * 5 + k) % 7) / 6), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Z.blocked(x, -0.3, z, 0.7) || Z.blocked(x, -1, z, 0.7) || Z.groundAt(x, z, 0.5) > -1.6) continue; s = [x, z]; break; }
    this.seats.set(b, s = s || [b.home[0], b.home[1]]); return s;
  }
  /* the way there through the streets (sea-dead-way.js): the same water, counted from where they come to */
  ways(waters) { if (!this.way) { this.way = waters.twin(); const r = (LURE.ring[0] + LURE.ring[1]) / 2; this.way.from(Math.cos(this.to) * r, Math.sin(this.to) * r); } return this.way; }
  /* how many have come */
  get stood() { let n = 0; for (const b of this.dead.list) if (b.hunt && !b.dead && b.up > 0.5) { const s = this.seat(b); if (Math.hypot(b.x - s[0], b.z - s[1]) < 5) n++; } return n; }
}
