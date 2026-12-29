/* The bell of the drowned (Session 3919; 3969; what it is now, Session 4073). Michael, 29 Dec 2026: "Ringing the bell should summon a ton of them, and you should not be able to un-summon them. Basically, it should be a
   temptation for players, but doing so should almost definitely doom them. They should be surrounded by the drowned, who will gather, and then wait until the player touches the water."
     Rung, it brings every one there is and `crowd` more, up off the bottom from everywhere in the town. They swim to whatever you stand on and stand about it in the water, head and shoulders, as near as they can come (`lay`),
     facing you, quite still and without a sound. Go to another roof and they come there and stand about that.
     THEY DO NOT GO: not by time, not by a second ring, not for one who hides. It is over when you have died of it, or are gone from the place (`run`, sea-dead.js), and then they are as they were before.
     THEY DO NOT MOVE until you touch the water. Then every one does (`loosed`), with the most that may come at once and take hold at once, and nobody is let alone after breaking free. Out of the water again for `calm`
     seconds, they gather and wait once more.
     Each is an enemy like any other: it can be struck, shot and killed where it stands. It goes down, and in `again` seconds another has come up. Nothing on the screen says anything of all this.
   Everything goes by the game's clock, and nothing is saved. First guesses */
import { G } from '../game/ctx.js';
import { clamp, lerp, rng } from '../core/util.js';
import { Zones } from './collide.js';
import { rouse } from './sea-dead-chase.js';
import { Waters } from './sea-dead-way.js';

export const LURE = { stay: 90 /* how long the bell goes on by its own weight. They stay when it has stopped */, toll: 5.5 /* between its strokes */, crowd: 112, calm: 1.4, again: 20, off: 6 /* metres you go before they stand about somewhere else */, near: 2, gap: 1.6 /* between two of them */,
  /* how far out they stand, and how much farther apart the farther out: close in about a roof; and wide about the tower, from the top of which the water at its foot is out of sight, and one who rang the bell is to see them */
  low: { far: 34, strew: 7, wide: 0.05 }, high: { far: 54, strew: 5, wide: 0.05, close: 34 /* so many of them close in */, from: 19, apart: 4.6 /* and the rest from here out, strewn over the water */ }, tall: 6 };
const turn = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);
/* lying on the water's underside, arms out before it: the legs do the work */
export function swim(b, c, dt) {
  const B = b.rig.bones, t = (c.ph += dt * (1.5 + c.v * 0.5)), k = c.lie, s = Math.sin(t * 2), u = Math.sin(t * 0.8);
  turn(B.hips, 0, 0.1 * s); turn(B.spine, 0.04 * u, 0, 0.06 * s); turn(B.chest, 0, 0.12 * s); turn(B.neck, 0.35 * k); turn(B.head, 0.35 * k + 0.05 * u, 0, 0.1 * u);
  for (const [n, e] of [['R', 1], ['L', -1]]) { turn(B['arm' + n], lerp(0.35, 2.75 + 0.2 * e * s, k), 0, e * lerp(0.16, 0.24, k)); turn(B['fore' + n], lerp(0.25, 0.12, k)); turn(B['hand' + n], 0); turn(B['thigh' + n], 0.32 * e * s * lerp(0.4, 1, k)); turn(B['shin' + n], -0.3 - 0.2 * e * s); }
}
const R = rng('sea:dead:bell');
export class Lure {
  constructor(dead) { this.dead = dead; this.at = -1e9; this.crowd = LURE.crowd; this.again = LURE.again; this.still(); }
  /* it has been rung. Once is all there is: again is only the sound of it */
  call() { if (!this.dead.here) return; this.dead.fresh(); this.at = G.t; if (!this.on) { this.still(); this.at = G.t; this.on = true; } }
  still() { this.on = false; this.loosed = false; this.dryT = 0; this.mid = null; this.seats = null; this.dead.shoal && (this.dead.shoal.doom = false); }
  /* how much is left of its sound, 1 to 0 */
  get left() { return clamp(1 - (G.t - this.at) / LURE.stay, 0, 1); }
  /* does this one stand and wait, or make for where it is to stand? Not one that has you, or is hurt; and none, once you are in the water */
  hears(b) { return this.on && !this.loosed && b.st === 'wait'; }
  /* one more of them: where it lies, on the bottom, anywhere in the town */
  from(i) { const Z = Zones.sea, e = this.dead.o.edge; for (let k = 0; k < 60; k++) { const a = R() * Math.PI * 2, r = 24 + Math.sqrt(R()) * 95, x = 34 * R() + Math.cos(a) * r, z = 40 * R() + Math.sin(a) * r; if (e && e(x, z) > -6) continue; if (!Z.blocked(x, -0.3, z, 0.8) && !Z.blocked(x, -1, z, 0.8) && Z.groundAt(x, z, 0.5) < -4) return [x, z]; } return this.dead.homeOf(i % this.dead.count); }
  /* once a step. `touch`: you are in the water, or on ice on it; `out`: metres outside the place */
  step(dt, p, touch, out) {
    if (touch) { this.loosed = true; this.dryT = 0; this.mid = null; } else if (p.grounded && !p.icy && !(p.wet > 0.1)) { this.dryT += dt; if (this.dryT > LURE.calm) this.loosed = false; }
    const W = this.dead.waters; if (this.loosed || !W || !W.ready) return;
    /* about whatever you stand on; and about the tower for one who rang it from outside, or is on the ship */
    const inside = out < 0 && p.grounded && !p.dead, x = inside ? p.pos.x : 0, z = inside ? p.pos.z : 0; if (this.mid && (!inside || Math.hypot(this.mid[0] - x, this.mid[1] - z) < LURE.off)) return; this.lay(W, x, z, !inside || p.pos.y > LURE.tall ? LURE.high : LURE.low);
  }
  /* the places: open water all round it, the nearest mostly first, no two within a body's width */
  lay(W, x, z, o) {
    this.mid = [x, z]; W.gx = W.gz = 1e9; W.from(x, z); const Z = Zones.sea, C = [], n = W.n, P = []; for (let j = W.at(z - o.far - 14); j <= W.at(z + o.far + 14); j++) for (let i = W.at(x - o.far - 14); i <= W.at(x + o.far + 14); i++) { const d = W.d[j * n + i]; if (d >= LURE.near && d < o.far && !W.shut[j * n + i]) for (let k = 0; k < 2; k++) C.push([d + R() * o.strew, W.mid(i) + (R() - 0.5) * W.c, W.mid(j) + (R() - 0.5) * W.c, d]); }
    const shoal = (x, z) => [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([u, v]) => Z.groundAt(x + u, z + v, 0.5) > -2.3);   /* (over a roof's edge none stands: only where the water takes the whole of one) */
    const want = this.dead.count + this.crowd, set = (out, most) => { for (const [, a, b, d] of C) { if (P.length >= most) break; if (out && d < o.from) continue; const g = out ? o.apart : LURE.gap + d * o.wide; if (P.some((q) => Math.hypot(q[0] - a, q[1] - b) < g) || Z.blocked(a, -0.3, b, 0.55) || Z.blocked(a, -1, b, 0.55) || shoal(a, b)) continue; P.push([a, b]); } };
    C.sort((a, b) => a[0] - b[0]); set(false, o.close || want); if (o.close) { for (const q of C) q[0] = R(); C.sort((a, b) => a[0] - b[0]); set(true, want); }
    this.free = P; this.seats = new Map();
  }
  /* where this one stands: the nearest to it that nobody has. Null while there is none */
  seat(b) {
    if (!this.seats) return null; let s = this.seats.get(b); if (s) return s; let bd = 1e9, k = -1; this.free.forEach((q, i) => { const d = Math.hypot(q[0] - b.x, q[1] - b.z); if (d < bd) { bd = d; k = i; } }); if (k < 0) return null; [s] = this.free.splice(k, 1); this.seats.set(b, s); return s;
  }
  /* they have been here a while already: for a link that opens on it (game/townjumps.js) */
  settle() {
    const D = this.dead, p = G.player; D.still(); this.call(); p.wet = 0; D.waters = D.waters || new Waters(D.o.edge); while (!D.waters.ready) D.waters.look(40); while (D.list.length < D.count + this.crowd) D.make(); D.mode = 'gather'; D.peak = 1; this.dryT = LURE.calm; this.lay(D.waters, p.pos.x, p.pos.z, LURE.low);
    for (const b of D.list) { const s = this.seat(b); if (!s) continue; [b.x, b.z] = s; rouse(b, D, 0); b.deep = 0; b.up = b.hush = 1; b.hunt.from = b.hunt.lie = 0; b.hunt.set = true; b.yaw = Math.atan2(b.x - p.pos.x, b.z - p.pos.z); }
  }
  /* how many have come, and stand */
  get stood() { let n = 0; for (const b of this.dead.list) if (b.hunt && b.hunt.set && !b.dead && b.up > 0.5) n++; return n; }
}
