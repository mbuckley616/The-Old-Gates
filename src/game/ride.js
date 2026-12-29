/* global THREE */
// Riding (Session 3517; backlog 4.5, "A horse"). How a player comes by a horse is the story's; this is what it is to
// sit one. Since Session 3578 it is the horse you own (`S.c.horse`, bought at Hearthwick's stable: world/wickstable.js),
// in any region's outdoors: saved where it stands (`S.w.horse`), carried with you over a way between two regions, and
// called by a whistle. The test links `ride`, `ride-pick` and `ride-wood` (the world's flag `ride`, set by them and by
// nothing else) stand their own horses as they did, and nothing about those is saved.
//   up and down   interact at the horse: you walk to its side, and one movement takes you up (hands to the saddle, a
//                 foot to the stirrup, the other leg over, down into the seat); interact again is the same movement
//                 back, on its near side, or the other, or over its tail, wherever the ground is clear. Moving, the
//                 same press reins in first. The body's root goes along a path and is never set down somewhere else
//                 (`UPDOWN`, Session 3533: Michael found the first ones "a bit goofy / disjointed").
//   the way       it goes the way you push, by the view, as you do on foot (Session 3661; Michael, 26 Dec 2026: "They
//                 should be able to turn and move fairly fluidly, similar to regular movement on foot"): on the spot at
//                 a stand, within its own length at a walk or a trot, in an arc at a gallop, and asked to come right
//                 round at speed it checks itself first. It steers itself round nobody: whoever is on its line gets out
//                 of the way (game/makeway.js).
//   the paces     forward, held, takes it up through walk, trot and canter by itself, a second and a half in all; let go
//                 and it keeps the pace and the line it is on. A press is a pace too, and with walking on (`walk`, as on
//                 foot) a pace is only ever pressed for. Straight back checks it a pace, and held it pulls up and then
//                 backs. Sprint, held, is the gallop, which runs on the horse's wind (`wind`, a small bar): spent in its
//                 `stamina` seconds, it comes back at a stand or a walk, slowly at a trot and not at all faster. A road
//                 adds a tenth.
//   where it      it will not go up or down a face a walker would slide on, nor into water over its belly: it stops,
//   will not go   blows, and must be turned away. A steep hill and a ford slow it little by little, by how steep and
//                 how deep. A wood does not slow it: it slips by a trunk of itself (`WEAVE`), and glances off one met
//                 squarely. Only what is as wide as itself, met head on, stops it.
//   the jump      jump jumps the horse, from any pace: a rail, a log, a brook. Your own powers are on foot only.
//   fighting      none from the saddle. The weapon is put away while you sit. A blow that lands on you at a gallop
//                 throws you (actors/taken.js) and the horse runs on twenty metres and stands; at any slower pace you
//                 keep your seat. An enemy does nothing to the horse: it is in no list a blade, an arrow or a pack reads.
//   the whistle   `interact`, held half a second on foot with nothing in reach (`CALLED`): a tap of it, and a press with
//                 something to use, are what they were. Your own horse comes from where it stands by a way it can go
//                 (game/horses.js, `wayTo`), or, too far off, cut off or in another region, from out of sight behind
//                 you. Indoors and under rock nothing answers. On the test links the `spell` action whistles too, with
//                 no spell made ready.
//   your own      goes under no roof with walls and into no cave, and is not ridden off a drop (`Mount.mind`). It was held
//                 to a trot in a town until Session 3645 (Michael, 26 Dec 2026: "i don't like that we force the horse to
//                 slow down when in towns. That will discourage players from using them."); called, it still is.
// The horse is `actors/horse.js`'s body and animator with a mind of its own here (`Mount`), an `Actor` for the land's
// rules and in no list of the game's. Co-op: there is one horse and one rider, and each is asked for through `Ride`.
// Every timing is on the game's clock and none is under 150 ms. Every number is a first guess.
//   a horse's     top speed, acceleration, stamina, agility and jump (`HORSES`, one row a horse; Michael, 24 Dec 2026):
//   five numbers  the riding reads those five from the row of the horse under you and from nowhere else. The jump-in
//                 `ride-pick` stands three that differ side by side.
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { Actor } from '../actors/actor.js';
import { buildHorse, HorseAnim } from '../actors/horse.js';
import { take, fling } from '../actors/taken.js';
import { Zones, isOpen } from '../world/collide.js';
import { waterAt, maskAt } from '../world/land.js';
import { regionOf } from '../world/regions.js';
import { flag, S, standHorse } from './state.js';
import { HORSES, SALE, YARD, inTown, indoors, wayTo, clearRun, onScreen, unseen, footing } from './horses.js';
import { MakeWay } from './makeway.js';
import { clamp, damp, dampAngle, angDelta, lerp, smooth, sat, rng } from '../core/util.js';

/* the paces, metres a second; `road`: what a road adds to a canter and a gallop; `wind`: seconds of gallop in a full
   wind, and `back`: the share of it that comes back each second at a stand or walk, and at a trot; `blown`: how much
   must be back before a spent horse gallops again; `jump`: the speed it leaves the ground at (1.15 m of rise);
   `reach`: how near its saddle you must stand to mount; `up`, `down`: seconds getting up and down, and `to`: seconds
   stepping to its side first; `belly`: water deeper than this ahead is refused; `face`: a rise or a drop steeper than
   this ahead is refused, and `hill`: the grade at which it begins to go slower, and the one at which it would have lost `HEAVY` of its pace; `ford`: the
   same of the water's depth, metres (Session 4064: they were steps, down to a trot and then a walk, and so was the thickness of a wood, which is nothing to it now); `away`: how far it runs when you are thrown; `come`: how near it comes when whistled */
export const RIDE = { walk: 1.7, trot: 4.0, canter: 0.563, road: 1.1, back: [0.1, 0.03], blown: 0.3, reach: 2.6, up: 1.4, down: 1.2, step: 2.3, hold: 0.85, dwell: 0.45, turn: [1, 3.4, 6], round: [0.9, 2.3, 0.85],
  belly: 0.9, face: 1.2, hill: [0.4, 1.35], ford: [0.25, 1], away: 20, come: 2.8, seat: { y: 1.585, z: -0.1 }, beside: 0.74 };
/* (`walk`, `trot`: every horse's, metres a second, and `canter`: its share of the horse's top speed; `up`, `down`:
   seconds getting up and down, and `step`: the pace of the walk to its side first; `hold`: with forward held, the
   share of a pace's speed it must reach before it is asked for the next, and `dwell`: the least time in a pace first,
   in seconds for the plain horse, shorter for a quicker one; `turn`: how fast it comes round, radians a second: the least
   at any pace, what a stand adds to that, and the pace, metres a second, that halves what is added; `round`: asked for a
   way further off its own than the first of these, in radians, it slows, until at the second it has given up the third
   of its pace) */
/* (the horses' five numbers are in game/horses.js since Session 3578, and are read from there or from here) */
export { HORSES };
const NAMES = ['stand', 'walk', 'trot', 'canter', 'gallop'], GRAV = 24 /* actors/actor.js */;
/* what a hill or a ford can take of its pace, and no more */
const HEAVY = 0.7;
/* among trees (Session 4064; Michael, 29 Dec 2026: "You should be able to race through a forest. Same goes for horses"). It goes where it is pointed, and slips by what stands in the
   line by itself: aside, a body's width or so, with its heading never turned. `from`: the pace it does so from; `see`: seconds ahead that it looks; `most`: the furthest aside it goes for
   one thing, metres, and `step`: how finely it looks; `room`: what it leaves beside the thing; `quick`: metres a second aside at the most, and `share`: no more than this of its pace;
   `wide`: met squarely, a trunk of this radius or less is glanced off, and `keep`: the share of its pace it has after; `held`: seconds of that before it is stopped after all */
export const WEAVE = { from: 1.2, see: 0.65, most: 3, step: 0.2, room: 0.14, quick: 6.5, share: 0.42, wide: 1.3, keep: 0.8, held: 0.5 };
/* where the test horses stand on each link, by the flag's value: rows of [x, z, yaw, horse], set by the jump-ins (game/jumps.js) */
export const RIDE_AT = {};
/* a mount that is no horse, by the key a row names: its class (game/hares.js; Session 3808) */
export const MOUNTS = {};
/* Getting up, as tracks over the movement's own time, 0 to 1; getting down is the same read backwards. Each is keys of
   [time, value] with a curve through them whose speed is continuous, so nothing starts or stops between two keys.
   `w`: how much of the body is the rider's and not the walker's; `lat`: where the root is between the ground beside
   the horse (1) and the saddle (0); `rise`: the hips between standing height and the seat, `crouch` and `over`:
   metres under and over that; `yaw`: how far the body is turned to face the horse, radians; `lean`: the back bent to
   the saddle; and for the leg that takes the stirrup (`st`) and the leg that goes over (`sw`), the thigh forward, the
   thigh out and the shin. At 1 every track is the seat itself. */
const UPDOWN = {
  w: [0, 0, 0.14, 1, 1, 1], lat: [0, 1, 0.2, 1, 0.5, 0.52, 0.78, 0.08, 1, 0], rise: [0, 0, 0.2, 0, 0.5, 1, 1, 1], crouch: [0, 0, 0.18, -0.09, 0.36, 0, 1, 0], over: [0, 0, 0.3, 0, 0.5, 0.15, 0.78, 0.14, 1, 0],
  yaw: [0, 1.25, 0.42, 1.25, 0.8, 0.08, 1, 0], lean: [0, 0, 0.2, 0.3, 0.5, 0.5, 0.8, 0.2, 1, 0],
  st: { x: [0, 0, 0.2, 1.3, 0.5, 0.15, 0.78, 0.3, 1, 0.6], out: [0, 0, 0.5, 0.05, 0.78, 0.32, 1, 0.5], shin: [0, 0, 0.2, -1.85, 0.5, -0.2, 0.78, -0.55, 1, -0.85] },
  sw: { x: [0, 0, 0.2, -0.1, 0.45, -0.45, 0.62, -0.7, 0.8, -0.05, 1, 0.6], out: [0, 0, 0.2, 0.04, 0.45, 0.3, 0.62, 1.05, 0.8, 0.95, 1, 0.5], shin: [0, 0, 0.2, -0.1, 0.45, -0.45, 0.62, -0.75, 0.8, -1.0, 1, -0.85] },
  /* over its tail, where neither side is clear: both legs alike */
  tail: { x: [0, 0, 0.3, 0.5, 0.6, 0.9, 1, 0.6], out: [0, 0, 0.35, 0.2, 0.7, 0.75, 1, 0.5], shin: [0, 0, 0.3, -1.1, 0.7, -0.9, 1, -0.85] },
};
/* a track at `u`: a Catmull-Rom curve through its keys, flat at each end */
function tk(T, u) {
  const n = T.length; if (u <= T[0]) return T[1]; if (u >= T[n - 2]) return T[n - 1];
  let i = 2; while (T[i] < u) i += 2;
  const u0 = T[i - 2], u1 = T[i], v0 = T[i - 1], v1 = T[i + 1], h = u1 - u0, a = (u - u0) / h;
  const m0 = i - 4 >= 0 ? (v1 - T[i - 3]) / (u1 - T[i - 4]) * h : 0, m1 = i + 2 < n ? (T[i + 3] - v0) / (T[i + 2] - u0) * h : 0, a2 = a * a, a3 = a2 * a;
  return (2 * a3 - 3 * a2 + 1) * v0 + (a3 - 2 * a2 + a) * m0 + (-2 * a3 + 3 * a2) * v1 + (a3 - a2) * m1;
}
/* the whistle: seconds `interact` is held; and one that cannot come from where it stands goes off for `off` seconds,
   and as long again while it is still running and in view, before it is brought round behind you; `tries`: how often it looks for another way before it is brought too;
   `long`: seconds after which it stops wherever it is */
const CALLED = { hold: 0.5, off: 3.5, tries: 3, long: 40 };
/* and the hand put to the mouth for it (his note of 26 Dec 2026: "Holding E should show the player hold a hand to their
   mouth, indicating the whistle"; Session 3620): it starts up once the key has been held `from` seconds, so that a tap
   stirs nothing, and is there before the whistle sounds; it stays `stay` seconds from then, and goes down */
const HAND = { from: 0.1, up: 0.28, stay: 0.85, down: 0.35 };
const HOOF = { step_grass: 'hoof_grass', step_dirt: 'hoof_dirt', step_stone: 'hoof_stone', step_wood: 'hoof_wood' }, LOUD = { walk: 0.4, trot: 0.55, canter: 0.7, gallop: 0.85 };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();

/* the middle of its head and of its quarters, metres fore and aft of its own */
const LONG = [1.05, -0.75], _long = { x: 0, y: 0, z: 0 };
// ---- the horse
export class Mount extends Actor {
  constructor(o) {
    super({ id: o.id, kind: 'horse', team: 'mount', zone: o.zone, x: o.x, y: o.y, z: o.z, yaw: o.yaw || 0, radius: 0.55, height: 1.7 });
    /* its row: the five numbers, and the paces they make */
    this.h = this.row(o); this.pace = [0, RIDE.walk, RIDE.trot, this.h.speed * (this.h.canter || RIDE.canter), this.h.speed]; this.fast = this.pace[3] * RIDE.road + 1; this.gearT = 0;
    this.body(o); this.size = this.rig.size;
    this.v = 0; this.turn = 0; this.gear = 0; this.wind = 1; this.blown = false; this.state = 'stand'; this.to = null; this.stuck = 0; this.mv = [0, 0]; this.was = 0; this.backT = 0; this.snortT = 0; this.refused = -9; this.cap = 4; this.road = false; this.rest = 0; this.restT = 6;
    this.own = !!o.own; this.path = null; this.goal = null; this.wait = false; this.waitT = 0; this.in = false; this.good = { zone: o.zone, x: o.x, y: this.pos.y, z: o.z, yaw: o.yaw || 0 };
    this.s = { x: 0, y: 0, z: 0, yaw: 0, zone: o.zone, v: 0, turn: 0, graze: false, alert: false, shy: false, look: null, rest: 0, air: false, vy: 0 };
    this.anim.onStep = (i, gait) => this.hoof(gait);
    this.pose(0);
  }
  get root() { return this.rig.root; }
  /* ---- what a mount that is no horse says for itself (game/hares.js; Session 3808): its row of numbers, its body and
     animator, the names of its paces, the ground it minds, whether it may leave the ground at what it will not walk
     into, its answer to the whistle, and where its saddle is: a place on it as it was built, in the world, and the
     frame the rider's body is hung in */
  row(o) { return HORSES[o.horse] || HORSES.plain; }
  body(o) { this.rig = buildHorse({ coat: this.h.coat, seed: o.seed || o.id, tack: true }); this.anim = new HorseAnim(this.rig, rng('mount:' + o.id)); }
  get names() { return NAMES; }
  get rule() { return RIDE; }
  leaps(no) { return !no; }
  answer() { say('horse_whinny', this.pos, 0.8); }
  onSaddle(v) { return this.rig.root.localToWorld(v); }
  seat(pos, q) { const hr = this.rig.root; hr.localToWorld(pos.set(0, this.anim.o.bob, RIDE.seat.z)); q.copy(hr.quaternion); return RIDE.seat.y; }
  /* a hoof comes down: what it is heard on */
  hoof(gait) { const f = G.surfaceAt; say(this.wet > 0.06 ? 'hoof_water' : HOOF[f ? f(this.pos.x, this.pos.z) : 'step_grass'] || 'hoof_grass', this.pos, LOUD[gait] || 0.5); if (gait === 'canter' || gait === 'gallop') G.fx?.footDust(this.pos, 3); }
  snort() { if (this.snortT <= 0) { say('horse_snort', this.pos, 0.7); this.snortT = 2.5; } }
  onLand(sp) { if (sp > 2) { say(this.wet > 0.06 ? 'hoof_water' : 'hoof_dirt', this.pos, 0.9); G.fx?.footDust(this.pos, 12); if (Ride.phase === 'on') G.cam?.shake(clamp(sp / 40, 0.08, 0.22)); } }
  pose(dt, look = null, alert = false) {
    const s = this.s; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; const lat = this.lat || 0; s.yaw = this.yaw - 0.6 * Math.atan2(lat, Math.max(4, this.v)); s.v = this.v; s.turn = this.turn - lat * 0.25; /* (slipping by a trunk it is drawn a little into it) */ s.look = look; s.alert = alert; s.rest = this.rest;
    s.air = !this.grounded && this.airT > 0.05; s.vy = this.vel.y; this.anim.update(dt, s);
  }
  /* what lies ahead of it: the fastest pace the ground lets it keep (`cap`, a row of PACE), and whether it will go at all */
  ahead() {
    const z = Zones[this.zone], p = this.pos, d = 1.5 + Math.abs(this.v) * 0.22, fx = this.fx, fz = this.fz, ax = p.x + fx * d, az = p.z + fz * d;
    let cap = 4, no = false, grade = 0;
    const here = z.groundAt(p.x, p.z, p.y + 0.5), there = z.groundAt(ax, az, p.y + 1.2), land = z.land && Math.abs(z.ground(ax, az) - there) < 0.05 && Math.abs(z.ground(p.x, p.z) - here) < 0.3;
    if (land) {
      const g = (there - here) / d, m = Math.abs(g), near = Math.abs(z.ground(p.x + fx * 0.9, p.z + fz * 0.9) - here) / 0.9;
      if (Math.max(m, near) > this.rule.face) no = true; else grade = m;
    } else if (there - here > 0.5) {   /* a step up too tall for it: a wall's foot, a ledge. Looked for a stride at a time: a paved street that climbs one in nine rises as much over the five metres a gallop looks ahead (Session 3645) */
      const n = Math.ceil(d / 0.8); let y = here; for (let i = 1; i <= n && !no; i++) { const g = z.groundAt(p.x + fx * d * i / n, p.z + fz * d * i / n, y + 1.2); if (g - y > 0.5) no = true; y = g; }
    }
    if (z.open) {
      const deep = waterAt(ax, az) - there; if (deep > RIDE.belly) no = true;
      this.road = maskAt(p.x, p.z, 0) > 0.3 || maskAt(p.x, p.z, 1) > 0.45;
    } else this.road = false;
    this.grade = grade; if (this.own) { this.cap = cap; return this.mind(z, ax, az, here, there, land, d) || no; }
    this.cap = cap; return no;
  }
  /* the share of its pace that the hill and the water leave it: by how steep and how deep, and not all at once */
  labour(dt) { const H = this.rule.hill, W = RIDE.ford; this.toil = damp(this.toil || 0, HEAVY * Math.max(smooth(H[0], H[1], this.grade || 0), smooth(W[0], W[1], this.wet)), 5, dt); return 1 - this.toil; }
  /* the trunks, posts and stones ahead, as [ahead, aside, how near its middle may come], and how fast it is to go aside of them. It is only ever put aside, never turned */
  weave(dt) {
    const S = WEAVE, v = this.v, L = this.posts || (this.posts = []); let want = 0; L.length = 0;
    if (v > S.from) {
      const look = 2 + v * S.see, fx = this.fx, fz = this.fz, p = this.pos, Z = Zones[this.zone], low = Z.land && p.y - Z.ground(p.x, p.z) < 0.6;
      /* (a boulder on a slope is under the knees from above it, and over them once you are down beside it: it is judged by the ground it stands in) */
      Z.rounds(p.x + fx * look / 2, p.z + fz * look / 2, look / 2 + 3, low ? p.y - 4 : p.y, this.height + (low ? 4 : 0), (it) => { if (low && it.y1 < Math.min(p.y, Z.ground(it.x, it.z)) + 0.35) return; const dx = it.x - p.x, dz = it.z - p.z, a = dx * fx + dz * fz, s = dz * fx - dx * fz, near = it.r + this.radius + S.room; if (a > -1.2 - it.r && a < look + it.r && Math.abs(s) < near + S.most) L.push([a - it.r, s, near, it.r]); });
      /* where along each line aside the first of them stands; the best is a clear one near by, and else the one that is clear the longest */
      const first = (o) => { let d = look; for (const q of L) if (Math.abs(q[1] - o) < q[2]) d = Math.min(d, Math.max(0, q[0])); return d; }, here = first(0);
      if (here < look) {
        let best = 0, bc = 1e9; for (let i = 0; i <= S.most / S.step; i++) for (const e of i ? [1, -1] : [1]) {
          const o = i * S.step * e, d = o ? first(o) : here; if (o && L.some((q) => q[0] < 1.3 && q[1] * e > 0 && Math.abs(q[1]) < Math.abs(o) + q[2] && Math.abs(q[1]) > 0.3)) continue; /* (not through what is beside it) */
          const c = Math.abs(o) + (1 - d / look) * 5 - (o * (this.lat || 0) > 0 ? 0.3 : 0); if (c < bc) { bc = c; best = o; }
        }
        /* (never aside off a quay, a bridge or a bank) */
        const e = Math.sign(best), at = Math.min(here, 4), sx = p.x + fx * at - fz * (best + e * this.radius), sz = p.z + fz * at + fx * (best + e * this.radius), y = best ? Z.groundAt(sx, sz, p.y + 1.2) : p.y, lost = p.y - y > 1.2 + at || Z.groundAt(p.x - fz * (best + e * this.radius), p.z + fx * (best + e * this.radius), p.y + 1.2) < p.y - 1.4 || (Z.open && waterAt(sx, sz) - y > RIDE.belly);
        if (!lost) want = best / Math.max(0.1, (here - 1.4) / v * 0.8);
      }
    }
    const m = Math.min(S.quick, Math.abs(v) * S.share); this.lat = damp(this.lat || 0, clamp(want, -m, m), 16, dt); if (Math.abs(this.lat) < 0.02 && !want) this.lat = 0;
  }
  /* met squarely all the same: true if it is one to be glanced off, and it goes on round it with most of its pace */
  glance(dt) {
    const S = WEAVE, p = this.pos; let hit = null, bd = 0.25; Zones[this.zone].rounds(p.x, p.z, 3.2, p.y, this.height, (it) => { if (it.r > S.wide) return; for (const o of [0, LONG[0] * this.size]) { const x = p.x + this.fx * o, z = p.z + this.fz * o, d = Math.hypot(it.x - x, it.z - z) - it.r - (o ? 0.3 : this.radius); if (d < bd) { bd = d; hit = it; } } });
    if (!hit) return false; if ((this.held_ = (this.held_ || 0) + dt) > S.held) return false; const s = (hit.z - p.z) * this.fx - (hit.x - p.x) * this.fz; if (!(this.met > G.t)) { this.met = G.t + 0.6; this.v *= S.keep; this.way = s > 0 ? -1 : 1; } this.lat = this.way * Math.min(S.quick, Math.max(2.5, this.v * S.share)); return true;
  }
  /* what your own horse minds besides (Session 3578): a town's streets, people, a way in, and the edge of a drop */
  mind(z, ax, az, here, there, land, d) {
    const p = this.pos, fx = this.fx, fz = this.fz; let no = false; this.in = this.wait = this.folk = false;
    if (this.gear > 0 || this.v > 0.1) {
      if (!indoors(this.zone, p.x, p.y, p.z) && (indoors(this.zone, ax, there, az) || indoors(this.zone, p.x + fx * 1.4, here, p.z + fz * 1.4))) { this.in = true; no = true; }
      if (!land && this.wet < 0.2) { const n = here - z.groundAt(p.x + fx * 1.3, p.z + fz * 1.3, p.y + 0.5), f = here - there; if (n > 1 || (f > 1 && f / d > 0.7)) no = true; }
      /* someone in its way. Ridden, it is they who move (game/makeway.js); called, it walks up to them and waits, for a
         while (nobody is stood behind for ever) */
      if (this.state === 'ridden') return no;
      for (const o of G.actors) {
        const L = o.people || null; if (L) { if (o.zone === this.zone || o.zone === Zones[this.zone]) for (const q of L) if (!q.hide && this.meets(q.pos)) break; continue; }
        if (o === G.player || o.dead || !o.pos || o.zone !== this.zone || G.foes.includes(o) || o === G.ally) continue; this.meets(o.pos);
      }
    }
    return no;
  }
  /* the pace of one that is called: with nobody on its back it goes a pace faster than it would carry you, but in a town
     and up to people it keeps to theirs */
  freed() { const town = inTown(this.zone, this.pos.x, this.pos.z); return this.folk ? 1 : Math.min(town ? 2 : 3, Math.max(1, this.cap) + 1); }
  meets(q) {
    const dx = q.x - this.pos.x, dz = q.z - this.pos.z; if (dx * dx + dz * dz > 49 || Math.abs((q.y ?? this.pos.y) - this.pos.y) > 1.8) return false;
    const f = dx * this.fx + dz * this.fz, s = Math.abs(dx * this.fz - dz * this.fx); if (f < 0.3 || s > 0.85 || f > 2.6 + this.v * 0.6) return false;
    this.cap = Math.min(this.cap, 1); this.folk = true; if (f < 2.1 && this.waitT < 5) this.wait = true; return this.wait;
  }
  /* over the ground at `v` along the way it faces; true if something stopped it */
  go(dt) {
    const ox = this.pos.x, oz = this.pos.z; const lat = this.lat || 0; this.vel.x = this.fx * this.v - this.fz * lat; this.vel.z = this.fz * this.v + this.fx * lat; this.physics(dt);
    /* it is longer than the round body it is stepped as: ridden, its head and its quarters are kept out of a wall too (Session 3661) */
    if (this.state === 'ridden') { const z = Zones[this.zone]; for (const o of LONG) { const x = this.pos.x + this.fx * o * this.size, y = z.groundAt(x, this.pos.z + this.fz * o * this.size, this.pos.y + 0.6), q = _long; q.x = x; q.y = Math.max(y, this.pos.y); q.z = this.pos.z + this.fz * o * this.size; const zz = q.z; if (z.resolve(q, 0.3, q.y, 1.6)) { this.pos.x += q.x - x; this.pos.z += q.z - zz; } } }
    if (this.own && this.grounded && !this.steep && this.wet < RIDE.belly) { const g = this.good; g.zone = this.zone; g.x = this.pos.x; g.y = this.pos.y; g.z = this.pos.z; g.yaw = this.yaw; }
    const want = Math.abs(this.v) * dt, got = lat ? Math.abs((this.pos.x - ox) * this.fx + (this.pos.z - oz) * this.fz) : Math.hypot(this.pos.x - ox, this.pos.z - oz);
    return want > 0.02 && got < want * 0.3;
  }
  /* ridden: what the hands and the legs ask of it */
  ridden(dt, ctl) {
    const I = Input, mv = this.mv, has = ctl && I.move(mv), f = has ? mv[1] : 0, side = has ? mv[0] : 0;
    this.snortT -= dt;
    const h = this.h, PACE = this.pace;
    /* the way you push, by the view, as on foot; straight back is the reins */
    const rein = f < -0.5 && Math.abs(side) < 0.5, go = has && !rein, fore = f > 0.5, to = go ? G.cam.yaw - Math.atan2(side, f) : this.yaw, off = angDelta(this.yaw, to);
    /* forward, pressed: on a pace; held, on through the paces as it comes up to each (Michael, 24 Dec 2026: "I assumed
       holding W would just transition from a walk to a trot/cantor"). Back, pressed: down a pace; held, it pulls up,
       and at a stand it backs */
    this.gearT += dt; const was = this.was;
    if (fore && this.gear < 3 && (was <= 0.5 || (this.gearT > RIDE.dwell * HORSES.plain.accel / h.accel && this.v >= PACE[Math.min(this.gear, this.cap)] * RIDE.hold * (1 - (this.toil || 0)) && this.gear <= this.cap && !(G.player.walk && this.gear > 0)))) { this.gear++; this.gearT = 0; }
    else if (go && !this.gear) { this.gear = 1; this.gearT = 0; }
    if (rein && !this.reined && this.gear > 0) { this.gear--; this.gearT = 0; } this.reined = rein;
    this.backT = rein ? this.backT + dt : 0; if (this.backT > 0.3) this.gear = 0;
    this.was = f;
    const no = this.grounded && this.ahead();
    if (no && this.v > 0.05) { this.gear = 0; if (this.v > 1 && G.t - (this.refused || -9) > 1.5) { this.snort(); this.refused = G.t; if (this.in) G.emit('note', 'Your horse won’t go in. Get down first.'); G.emit('refused', this); } }
    this.waitT = this.wait ? this.waitT + dt : Math.max(0, this.waitT - dt); if (this.wait) this.gear = Math.min(this.gear, 1);
    /* the gallop: asked for with sprint, kept while there is wind */
    const ask = ctl && I.down('sprint') && this.gear >= 1 && !this.blown && this.cap >= 4 && !no;
    let want = PACE[Math.min(this.gear, this.cap)]; if (ask) { want = PACE[4]; this.gear = 3; }
    if (this.road && want >= PACE[3]) want *= RIDE.road;
    { const k = this.labour(dt); if (want > 0) want *= k; } if (no || this.wait) want = Math.min(want, 0);
    if (this.gear === 0 && this.backT > 0.3 && this.v < 0.3) want = -1.4;
    /* asked right round, it checks itself and comes round short */
    const R = this.rule.round; if (want > 0) want *= 1 - R[2] * smooth(R[0], R[1], Math.abs(off));
    /* up to a pace by its acceleration, evenly and with no long tail; down from one by its agility */
    if (this.grounded) { if (want > this.v && this.v >= 0) this.v += Math.min(h.accel * dt, (want - this.v) * (1 - Math.exp(-9 * dt))); else this.v = damp(this.v, want, (rein || no || this.wait ? 5 : 2.6) * h.agility, dt); }
    if (Math.abs(this.v) < 0.03 && want === 0) this.v = 0;
    /* its wind */
    const fast = this.v > this.fast;
    if (fast) { this.wind = Math.max(0, this.wind - dt / h.stamina); if (this.wind <= 0) { this.blown = true; this.snort(); } }
    else this.wind = Math.min(1, this.wind + (this.rule.back[this.v < 2.5 ? 0 : this.v < 5.2 ? 1 : 2] || 0) * dt);
    if (this.blown && this.wind >= RIDE.blown) this.blown = false;
    /* turning: round to the way you push, fast at a stand and slower with its pace; hardly at all in the air */
    const T = this.rule.turn, rate = (T[0] + T[1] / (1 + (this.v / T[2]) ** 2)) * h.agility * (this.grounded ? 1 : 0.3);
    this.turn = damp(this.turn, clamp(off * 6, -rate, rate), 16, dt); this.yaw += this.turn * dt;
    /* the jump */
    if (ctl && this.grounded && this.wet < 0.35 && this.leaps(no) && I.buffered('jump', 0.15)) { this.vel.y = Math.sqrt(2 * GRAV * h.jump); this.grounded = false; this.airT = 0; if (this.v < 3) this.v = 3; say('jump', this.pos, 0.8); G.emit('horseJumped', this); }
    /* what it cannot pass stops it: it stands at it, and blows if it came on fast */
    this.weave(dt); const hit = this.go(dt); if (!hit) this.held_ = Math.max(0, (this.held_ || 0) - dt); if (hit && this.v > 1.2 && G.control && !this.glance(dt) && !(this.springs && !this.grounded) /* (a hare in the air is not stopped by the face of what she is leaping: Session 3808) */) { if (this.v > 4) this.snort(); this.v = Math.min(this.v, 0.5); this.gear = 0; if (G.t - (this.refused || -9) > 1.5) { this.refused = G.t; G.emit('refused', this); } }
    this.rest = 0; this.pose(dt);
  }
  /* by itself: it stands where it was left; called, it comes; after a fall, it runs on and stands */
  alone(dt, p) {
    this.snortT -= dt; this.gear = 0; const PACE = this.pace;
    const d = p ? this.dist(p) : 1e9, up = p && !p.dead && Math.abs(p.pos.y - this.pos.y) < 4;
    this.wind = Math.min(1, this.wind + RIDE.back[0] * dt); if (this.wind >= RIDE.blown) this.blown = false;
    let want = 0, yawTo = this.yaw;
    if (this.own && (this.state === 'come' || this.state === 'off')) this.coming(dt, p, d);
    else if (this.state === 'come' && up) { if (d < RIDE.come) { this.state = 'stand'; this.to = null; } else this.to = [p.pos.x, p.pos.z, d > 14 ? PACE[3] : d > 6 ? RIDE.trot : RIDE.walk]; }
    else if (this.state === 'come') { this.state = 'stand'; this.to = null; }
    if (this.to) {
      const dx = this.to[0] - this.pos.x, dz = this.to[1] - this.pos.z, l = Math.hypot(dx, dz);
      if (!this.path && l < 0.8 + this.v * 0.3) { this.to = null; if (this.state !== 'off') this.state = 'stand'; }
      else { yawTo = Math.atan2(-dx, -dz); const off = Math.abs(angDelta(this.yaw, yawTo)); this.ahead(); want = Math.min(this.to[2], PACE[this.path || this.state === 'off' ? this.freed() : Math.max(1, this.cap)]) * sat(1.25 - off * 0.9) * this.labour(dt); }
    }
    const y0 = this.yaw; this.yaw = dampAngle(this.yaw, yawTo, this.path ? 3.4 : this.v > 5 ? 1.8 : 2.6, dt); this.turn = dt > 0 ? angDelta(y0, this.yaw) / dt : 0;
    if (this.grounded) this.v = damp(this.v, want, want > this.v ? 1.8 : 2.6, dt); if (this.v < 0.03 && !want) this.v = 0;
    this.weave(dt); if (this.go(dt) && this.to) { this.stuck += dt; if (this.path) { if (this.stuck > 0.6) { this.stuck = 0; Ride.reroute(this); } } else if (this.stuck > 1.5 && this.state !== 'off') { this.to = null; this.state = 'stand'; this.stuck = 0; } } else this.stuck = Math.max(0, this.stuck - dt);
    /* someone walks into it: they are put off it, fore and aft, and it does not give way */
    if (up && d < 2.2 && p.mode !== 'roll' && p.mode !== 'ride') for (const o of [-0.62, 0, 0.62]) { const cx = this.pos.x - Math.sin(this.yaw) * o * this.size, cz = this.pos.z - Math.cos(this.yaw) * o * this.size, ax = p.pos.x - cx, az = p.pos.z - cz, l = Math.hypot(ax, az), min = 0.42 * this.size + (p.radius || 0.35); if (l < min && l > 1e-4) { p.pos.x += ax / l * (min - l); p.pos.z += az / l * (min - l); } }
    this.restT -= dt; if (this.restT <= 0) { this.restT = 9 + Math.random() * 14; this.rest = this.v > 0 ? 0 : Math.random() < 0.6 ? (Math.random() < 0.5 ? 1 : -1) : 0; } if (this.v > 0) this.rest = 0;
    this.pose(dt, up && d < 12 && !this.to ? p.pos : null, this.state === 'come');
  }
  /* your own horse on its way to you (Session 3578): along its path, which is read again if you have gone on, and a
     walk at the last; or going off a little, to be brought round behind you once it is out of view */
  coming(dt, p, d) {
    this.comeT += dt;
    if (this.state === 'off') { if (!onScreen(this.pos.x, this.pos.y, this.pos.z) || d > 110 || this.comeT > (this.to && this.stuck < 0.3 ? CALLED.off * 2 : CALLED.off)) Ride.bring(this); return; }
    if (!p || p.dead || this.comeT > CALLED.long) { this.halt(); return; }
    if ((d < RIDE.come && Math.abs(p.pos.y - this.pos.y) < 1.6) || !this.path) { this.halt(); return; }
    if (G.t > this.readT && Math.hypot(p.pos.x - this.goal.x, p.pos.z - this.goal.z) > 5) { this.readT = G.t + 1.5; Ride.reroute(this, true); if (this.state !== 'come' || !this.path) return; }
    const P = this.path; let l = Math.hypot(P[0].x - this.pos.x, P[0].z - this.pos.z);
    while (P.length > 1 && l < 0.9 + this.v * 0.2) { P.shift(); l = Math.hypot(P[0].x - this.pos.x, P[0].z - this.pos.z); }
    if (P.length < 2 && l < 0.7 + this.v * 0.25) { this.halt(); return; }
    let left = l; for (let i = 1; i < P.length; i++) left += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    this.to = [P[0].x, P[0].z, left > 13 ? this.pace[3] : left > 5 ? RIDE.trot : RIDE.walk];
  }
  halt() { this.state = 'stand'; this.to = null; this.path = null; this.stuck = 0; if (this.own) G.emit('save'); }
  /* held still while someone gets up or down */
  held(dt) { this.lat = 0; this.v = damp(this.v, 0, 6, dt); this.turn = 0; this.vel.x = 0; this.vel.z = 0; this.physics(dt); this.rest = 0; this.pose(dt); }
}

// ---- the rider and the rules
const lerpAngle = (a, b, t) => a + angDelta(a, b) * t;
export const Ride = {
  all: [], mount: null, mine: null, have: null, phase: null, t: 0, k: 0, side: -1, holdT: -1, blowT: -9, lipsK: 0, lipsL: false, from: null, b: null, toT: 0, yaw0: 0, hip: 0, hurtAt: -9, hurtBy: null, askDown: false, look: 0, bar: null, whinny: -1,
  /* the horses to try, on a link: made where the link says, and taken away when the link is left. `mount` is the one
     you are on, or else the nearest; `mine` the one you were last on, which a whistle calls */
  sync() {
    const own = G.started && !G.opening && !flag('ride') && S.c.horse && HORSES[S.c.horse] ? 'own:' + S.c.horse : null;
    const at = RIDE_AT[flag('ride')], where = (at && at.zone) || 'deepwood' /* (a link's row may name another region: Session 3808) */;
    const want = own || (G.started && G.zone === where && !G.opening ? flag('ride') || null : null);
    /* another game under it (a jump-in begun, a save loaded): the horses are put away and stand on their rows again, and whoever was on one is left where that game put them */
    if (want !== this.have || S.w !== this.w) {
      this.w = S.w;
      if (this.phase) this.free();
      for (const m of this.all) m.root.parent?.remove(m.root);
      this.all = []; this.mount = null; this.mine = null; this.have = want;
      if (own) this.stand();
      else for (const [i, at] of ((want && RIDE_AT[want]) || []).entries()) { const m = new (MOUNTS[at[3]] || Mount)({ id: 'ride:' + want + ':' + i, zone: where, x: at[0], z: at[1], yaw: at[2], horse: at[3] || 'plain' }); G.scene.add(m.root); this.all.push(m); }
    }
    if (this.mine && this.mine.own) this.settle(this.mine);
    const c = G.camera.position; for (const m of this.all) m.root.visible = G.zone === m.zone && Math.hypot(m.pos.x - c.x, m.pos.z - c.z) < 420;
    if (!this.phase) { let best = null, bd = 1e9; for (const m of this.all) { const d = m.dist(G.player); if (d < bd) { bd = d; best = m; } } this.mount = best; }
  },
  /* ---- your own horse (Session 3578) */
  /* it stands where the world says it was left, or, where that says nothing that can be read, in the stable's yard */
  stand() {
    const w = S.w.horse, ok = w && isOpen(w.zone) && [w.x, w.y, w.z].every(Number.isFinite), at = ok ? w : YARD, key = S.c.horse, p = G.player;
    const m = new Mount({ id: 'own', own: true, zone: at.zone, x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0, horse: key, seed: 'wick:horse:' + SALE[key] /* the look it had in its stall */ });
    G.scene.add(m.root); this.all.push(m); this.mount = this.mine = m; m.set = false; this.settle(m);
  },
  /* its feet on the ground, once its region is the one loaded: a floor or the land under where it was left */
  settle(m) {
    const p = G.player; if (m.set || m.zone !== G.zone || G.region !== regionOf(m.zone)) return; m.set = true;
    m.pos.y = Zones[m.zone].groundAt(m.pos.x, m.pos.z, m.pos.y + 0.6); m.vel.y = 0; m.good.y = m.pos.y;
    /* a save made in the saddle: you stand beside it */
    if (m.zone === G.zone && p.mode === 'move' && m.dist(p) < 0.9 && Math.abs(p.pos.y - m.pos.y) < 2) { const b = this.beside(-1) || this.beside(1) || this.beside(0); if (b) p.pos.set(b.x, b.y, b.z); }
  },
  /* it is written into the world as it stands, as the save is made (game/save.js) */
  keep() { const m = this.mine; if (m && m.own && S.w === this.w) standHorse(m.good); },
  /* bought: led out into the yard, saddled (world/wickstable.js, behind a short dark) */
  ledOut() { standHorse(YARD); this.have = null; this.sync(); },
  /* where the way out of a region is asked from while you ride: as far ahead as it goes while the screen darkens */
  lead() { const m = this.mount, k = this.phase === 'on' ? Math.max(0, m.v) * 0.5 : 0; return { x: m.pos.x + m.fx * k, z: m.pos.z + m.fz * k }; },
  /* over a way between two regions, mounted (game/play.js, `travel`, once you stand in the neighbour) */
  crossed(zone) {
    const m = this.mount, p = G.player; if (!this.phase || !m) return;
    m.zone = zone; m.pos.copy(p.pos); m.vel.set(0, 0, 0); m.grounded = true; m.steep = false; m.wet = 0; m.v = Math.min(m.v, RIDE.trot); m.gear = Math.min(m.gear, 2); m.root.visible = true;
    this.phase = 'on'; this.k = 1; p.mode = 'ride'; m.go(0); m.pose(0);
  },
  /* the map's mark (ui/panels.js): where it stands on that region's sheet, or nothing while you are on it */
  onMap(region) { const m = this.mine; return m && m.own && m.zone === region && !this.phase ? { x: m.pos.x, z: m.pos.z, name: 'Your horse' } : null; },
  /* the whistle: `interact` held with nothing in reach. A press that has something to use is that thing's */
  holding(dt, ctl) {
    const I = Input, p = G.player, free = ctl && !this.phase && p.mode === 'move' && !p.down && !G.prompt && !G.talking && !G.panelOpen;
    if (I.pressed('interact')) this.holdT = free ? 0 : -1;
    if (this.holdT < 0) return; if (!free || !I.down('interact')) { this.holdT = -1; return; }
    this.holdT += dt; if (this.holdT >= CALLED.hold) { this.holdT = -1; this.whistle(); }
  },
  /* the hand at the mouth, `lipsK` of the way there. The right, or the left where the right has a weapon out and the left
     is empty; with both full the weapon is put by. Anything else the body does takes the hand back at once */
  lips(dt) {
    const p = G.player, free = p.mode === 'move' && !p.act && !p.block && !p.down && !p.dead && !this.phase && (!p.pose || p.pose === whistling);
    if (!free) { this.lipsK = 0; this.blowT = -9; if (p.pose === whistling) p.pose = null; return; }
    const on = this.holdT > HAND.from || G.t - this.blowT < HAND.stay; if (!on && !this.lipsK) return;
    if (on && !this.lipsK) { const left = p.anim.shield || p.anim.torch || p.armed && p.anim.item && ['great', 'bow', 'staff'].some((k) => p.anim.item.userData[k]); this.lipsL = p.armed && !left; if (p.armed && left) { p.armed = false; p.combatT = -99; } }
    this.lipsK = clamp(this.lipsK + dt * (on ? 1 / HAND.up : -1 / HAND.down), 0, 1); p.pose = this.lipsK ? whistling : null;
  },
  call(m) {
    const p = G.player, deny = (t) => { G.emit('note', t); };
    if (!isOpen(G.zone) || indoors(G.zone, p.pos.x, p.pos.y, p.pos.z)) { deny('Your horse can’t hear you in here.'); return; }
    if (m.zone === G.zone && m.dist(p) < RIDE.come && Math.abs(m.pos.y - p.pos.y) < 1.6) { this.whinny = G.t + 0.7; return; }
    const way = wayTo(G.zone, p.pos.x, p.pos.y, p.pos.z), from = m.zone === G.zone ? way.near(m.pos.x, m.pos.z, m.pos.y) : null;
    m.tries = 0; m.comeT = 0;
    if (from) { this.follow(m, from); this.whinny = G.t + 0.7; return; }
    if (!unseen(way)) { deny('Your horse can’t reach you here.'); return; }
    this.whinny = G.t + 0.9;
    if (m.zone === G.zone && m.dist(p) < 150 && onScreen(m.pos.x, m.pos.y, m.pos.z)) this.goOff(m); else this.bring(m, way);
  },
  /* in view, with no way from there: it goes off the clearest way there is, and is brought round when it is out of sight */
  goOff(m) {
    const p = G.player; let best = -1; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, X = m.pos.x + Math.sin(a) * 9, Z = m.pos.z + Math.cos(a) * 9; if (!clearRun(m.zone, m.pos.x, m.pos.y, m.pos.z, X, Z)) continue; const q = [m.pos.x + Math.sin(a) * 30, m.pos.z + Math.cos(a) * 30], s = Math.hypot(q[0] - p.pos.x, q[1] - p.pos.z); if (s > best) { best = s; m.to = [q[0], q[1], m.pace[3]]; } }
      if (best < 0) m.to = null; m.state = 'off'; m.path = null; m.comeT = 0;
  },
  /* the cells of its way, from the one it stands in to you, drawn straight where nothing is between */
  follow(m, cell) {
    const C = [], P = []; for (let q = cell; q; q = q.to) C.push(q); let x = m.pos.x, y = m.pos.y, z = m.pos.z;
    for (let i = 0; i < C.length;) { let j = Math.min(C.length - 1, i + 12); while (j > i && !clearRun(m.zone, x, y, z, C[j].x, C[j].z)) j--; P.push(C[j]); x = C[j].x; y = C[j].y; z = C[j].z; i = j + 1; }
    const p = G.player; m.path = P; m.goal = { x: p.pos.x, z: p.pos.z }; m.readT = G.t + 1.5; m.stuck = 0; m.state = 'come'; m.to = [P[0].x, P[0].z, m.pace[3]];
  },
  /* its way read again: you have gone on (`moved`), or it was stopped on it; stopped too often, it is brought round */
  reroute(m, moved) {
    const p = G.player, way = wayTo(G.zone, p.pos.x, p.pos.y, p.pos.z, Math.min(64, m.dist(p) + 22)), q = way.near(m.pos.x, m.pos.z, m.pos.y); if (!moved) m.tries++;
    if (q && m.tries <= CALLED.tries) this.follow(m, q);
    else if (!onScreen(m.pos.x, m.pos.y, m.pos.z) ) this.bring(m, way);
    else this.goOff(m);
  },
  /* put down out of view, on ground there is a way from, and sent */
  bring(m, way) {
    const p = G.player, w = way || wayTo(G.zone, p.pos.x, p.pos.y, p.pos.z), q = unseen(w); if (!q) { m.halt(); return; }
    m.zone = G.zone; m.set = true; m.pos.set(q.x, q.y, q.z); m.vel.set(0, 0, 0); m.grounded = true; m.airT = 0; m.steep = false; m.wet = 0; m.blow = null; m.tries = 0; m.comeT = 0;
    if (q.to) m.yaw = Math.atan2(-(q.to.x - q.x), -(q.to.z - q.z)); m.v = RIDE.trot; this.follow(m, q); m.root.visible = true; m.pose(0);
  },
  /* what interact would do now, for the prompt (game/play.js): `{ label, go }`, or null. `look`: what else is in reach
     from the saddle, which asks you down first */
  prompt(look) {
    const m = this.mount, p = G.player; if (!m || !G.started || G.paused || !G.control || G.panelOpen || p.dead || p.zone !== m.zone) return null;
    const by = this.phase === 'on' && m.own && look ? look(true) : null;
    if (this.phase === 'on') return { type: 'ride', label: m.v > 1.2 || !m.grounded ? 'Rein in' : by ? 'Get down first: ' + by.label : 'Get down', go: () => { this.askDown = true; } };
    if (this.phase || p.mode !== 'move' || !p.grounded || p.down || m.state !== 'stand' || !m.grounded || Math.abs(m.v) > 0.3) return null;
    if (Math.abs(p.pos.y - m.pos.y) > 1.2 || m.dist(p) > RIDE.reach) return null;
    /* your own stands where you left it, which may be by a chest, a bed or somebody: whichever is nearer is what is asked */
    if (m.own && look) { const o = look(); if (o && o.d < m.dist(p)) return null; }
    /* where there are several to choose from, each is named */
    return { type: 'ride', label: this.all.length > 1 ? 'Mount: ' + m.h.name : 'Mount', go: () => this.up() };
  },
  /* up: from the side you stand on, or over its tail, or from its other side, wherever one can stand. First the walk to it */
  up() {
    const m = this.mount, p = G.player; if (!m || this.phase) return;
    const rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw), own = (p.pos.x - m.pos.x) * rx + (p.pos.z - m.pos.z) * rz >= 0 ? 1 : -1;
    let side = own, b = this.beside(own); if (!b) { side = 0; b = this.beside(0); } if (!b) { side = -own; b = this.beside(side); } if (!b) return;
    this.side = side; this.b = b; this.mine = m; this.from = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }; this.toT = Math.hypot(b.x - p.pos.x, b.z - p.pos.z) / RIDE.step;
    this.phase = 'to'; this.t = 0; this.k = 0; this.hip = 0; this.askDown = false; m.state = 'ridden'; m.to = null; m.gear = 0;
    p.mode = 'ride'; p.act = null; p.block = false; p.armed = false; p.keepOut = false; p.target = null; p.sneak = false; p.vel.set(0, 0, 0); p.settle = settle; p.pose = hands;
    p.riding = { root: m.root /* the view lets it through with you (Cam.through) */, k: 0, lift: 0, yaw: m.yaw, follow: 0, pace: m.names[0], walk: null, clear: (pos) => clearOf(m, pos) };
    say('equip', p.pos, 0.5); G.emit('mounted', m);
  },
  /* where you would stand on that side of it (0: behind its tail), or null if nothing can stand there */
  beside(side) {
    const m = this.mount, z = Zones[m.zone], rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw), fx = m.fx, fz = m.fz;
    const at = side ? [m.pos.x + rx * side * RIDE.beside * m.size + fx * 0.1, m.pos.z + rz * side * RIDE.beside * m.size + fz * 0.1] : [m.pos.x - fx * 1.9, m.pos.z - fz * 1.9];
    const y = z.groundAt(at[0], at[1], m.pos.y + 1.2); if (Math.abs(y - m.pos.y) > 0.9 || z.blocked(at[0], y + 0.9, at[1], 0.3)) return null;
    if (z.open && waterAt(at[0], at[1]) - y > 1.1) return null;
    return { x: at[0], y, z: at[1] };
  },
  down() {
    const m = this.mount; if (this.phase !== 'on') return false;
    /* the near side first, then the off side, then over its tail */
    for (const s of [-1, 1, 0]) { const b = this.beside(s); if (b) { this.side = s; this.b = b; this.phase = 'down'; this.t = 0; say('equip', m.pos, 0.5); return true; } }
    this.off(); return true;
  },
  /* off it at once, wherever there is room: dead, taken, or with nowhere clear */
  off() {
    const m = this.mount, p = G.player; if (!this.phase) return;
    const at = (this.phase !== 'on' && this.b) || this.beside(-1) || this.beside(1) || this.beside(0) || { x: m.pos.x, y: m.pos.y, z: m.pos.z };
    p.pos.set(at.x, at.y, at.z); this.free();
  },
  /* the body is the walker's again: upright (the horse's own tilt was on it in the saddle, and only its turn is ever
     written by the walker: left there, it stood leaning after a dismount; Michael, 24 Dec 2026), on its feet, still */
  free() {
    const m = this.mount, p = G.player; this.phase = null; this.k = 0; this.hip = 0; this.b = null; this.askDown = false; p.settle = null; p.pose = null; p.riding = null;
    if (p.rig && p.rig.root) p.rig.root.rotation.set(0, p.yaw, 0);
    if (p.mode === 'ride') { p.mode = 'move'; p.grounded = true; p.airT = 0; p.vel.set(0, 0, 0); }
    if (m) { if (m.state === 'ridden') m.state = 'stand'; m.gear = 0; m.blow = null; if (m.own) G.emit('save'); } G.emit('dismounted', m);
  },
  /* thrown: off its back the way it was going, and it runs on */
  thrown(by) {
    const m = this.mount, p = G.player; if (this.phase !== 'on') return;
    const vx = m.fx * m.v, vz = m.fz * m.v;
    p.pos.set(m.pos.x, m.pos.y + 1.1 * m.size, m.pos.z); this.free(); p.grounded = false; p.airT = 0;
    if (take(p, m, 'held')) fling(p, m, vx * 0.3, 4.6, vz * 0.3);
    m.state = 'bolt'; m.to = [m.pos.x + m.fx * RIDE.away, m.pos.z + m.fz * RIDE.away, m.pace[3]]; m.snort(); G.emit('unhorsed', m, by);
  },
  whistle() {
    const m = this.mine || this.mount, p = G.player; say('ride_whistle', p.pos, 0.8); this.blowT = G.t;
    if (m.own) { if (m.state !== 'ridden') this.call(m); G.emit('whistled', m); return; }
    if (m.state !== 'ridden') { m.state = 'come'; m.stuck = 0; this.whinny = G.t + 0.7; } G.emit('whistled', m);
  },
  /* each frame, before the bodies are stepped (main.js) */
  update(dt) {
    MakeWay.lift(); this.sync(); const m = this.mount, p = G.player; if (!m) { this.show(null); return; }
    const I = Input, ctl = G.control && !G.paused && !p.dead; this.holding(dt, ctl); this.lips(dt);
    if (m.zone !== G.zone) { if (this.phase) this.off(); if (m.own) { m.state = 'stand'; m.to = null; m.path = null; m.v = 0; } this.show(null); return; }
    /* on your own horse, whoever stands in its way moves you and not themselves: it gives ground, and does not press on */
    m.blow = this.phase === 'on' ? p.blow || null : null;
    if (m.own && this.phase === 'on') { const dx = p.pos.x - m.pos.x, dz = p.pos.z - m.pos.z, l = Math.hypot(dx, dz); if (l > 0.004 && l < 1 && !G.foes.some((f) => !f.dead && f.zone === m.zone && f.dist(m) < 3)) { const a = dx * m.fx + dz * m.fz; if (m.v < 2.6) /* at any more than a walk it is not put off its line: they are off it (game/makeway.js) */ { m.pos.x += dx; m.pos.z += dz; if (a < 0) m.v = Math.min(m.v, 0.5); } } }
    if (this.whinny > 0 && G.t >= this.whinny) { this.whinny = -1; (this.mine || m).answer(); }
    for (const o of this.all) if (o !== m || !this.phase) o.alone(dt, G.started ? p : null);
    if (!this.phase) { if (ctl && !m.own && p.mode === 'move' && !p.spell && !S.c.schools && I.pressed('spell')) this.whistle(); this.show(null); return; }
    /* whatever takes you off your feet takes you off its back */
    if (p.dead || p.down || p.zone !== m.zone || (p.mode !== 'ride' && p.mode !== 'hurt' && p.mode !== 'stagger')) { this.off(); m.alone(dt, p); this.show(null); return; }
    p.mode = 'ride'; p.act = null; p.block = false; p.armed = false; p.keepOut = false; p.target = null; p.sneak = false; I.clear('lock');
    const r = p.riding, b = this.b, U = UPDOWN; r.walk = null;
    if (this.phase === 'to') {
      /* the walk to its side: the walker's own legs, at a walk, turning to face it over the last of the way */
      this.t += dt; m.held(dt); const a = this.toT > 0.02 ? clamp(this.t / this.toT, 0, 1) : 1, dx = b.x - this.from.x, dz = b.z - this.from.z, far = Math.hypot(dx, dz) > 0.5;
      p.pos.set(lerp(this.from.x, b.x, a), lerp(this.from.y, b.y, a), lerp(this.from.z, b.z, a));
      const yawTo = far && a < 0.6 ? Math.atan2(-dx, -dz) : m.yaw + this.side * U.yaw[1], turn = angDelta(p.yaw, yawTo);
      p.yaw += clamp(turn * (1 - Math.exp(-9 * dt)), -7 * dt, 7 * dt);   /* a turn, never a snap: seven radians a second at most */
      if (a < 1 && far) r.walk = [dx / this.toT, dz / this.toT];
      if (a >= 1 && (Math.abs(turn) < 0.12 || this.t > this.toT + 0.7)) { this.phase = 'up'; this.t = 0; this.yaw0 = p.yaw; }
    } else if (this.phase === 'up') {
      this.t += dt; m.held(dt); this.k = clamp(this.t / RIDE.up, 0, 1);
      if (this.k >= 1) this.phase = 'on';
    } else if (this.phase === 'down') {
      this.t += dt; m.held(dt); this.k = 1 - clamp(this.t / RIDE.down, 0, 1);
      if (this.k <= 0) { p.pos.set(b.x, b.y, b.z); p.yaw = m.yaw; this.free(); m.alone(0, p); this.show(null); return; }
    } else {
      /* a blow that landed at a gallop */
      if (this.hurtAt === G.frame - 1 || this.hurtAt === G.frame) { this.hurtAt = -9; if (m.v > m.fast) { this.thrown(this.hurtBy); m.alone(dt, p); this.show(null); return; } }
      m.ridden(dt, ctl);
      if (this.askDown) { if (m.v > 1.2 || !m.grounded) m.gear = 0; else { this.askDown = false; this.down(); } if (m.gear > 0) this.askDown = false; }
    }
    if (!this.phase) return;
    /* where the body is, for everything that asks: under the saddle, or on its way there along the same path the
       drawn body takes (`settle`) */
    const k = this.k;
    if (this.phase === 'on') { p.pos.copy(m.pos); p.yaw = m.yaw; }
    else if (this.phase !== 'to') {
      const lat = tk(U.lat, k); p.pos.set(lerp(m.pos.x, b.x, lat), lerp(m.pos.y, b.y, lat), lerp(m.pos.z, b.z, lat));
      /* up, the body turns from facing the horse to facing its way; down, it turns less far and is square again as the feet land */
      p.yaw = this.phase === 'up' ? lerpAngle(this.yaw0, m.yaw + this.side * tk(U.yaw, k), smooth(0, 0.15, k)) : m.yaw + this.side * tk(U.yaw, k) * 0.55 * smooth(0, 0.24, k);
    }
    p.vel.set(0, 0, 0); p.zone = m.zone; r.fast = m.v > 4 ? 0.8 : Math.max(0, (r.fast || 0) - dt); /* the view is not brought in by a trunk that goes by (Cam.update) */
    /* the camera: further off and higher with speed, and it comes round behind the horse when the view is left alone */
    this.look = Math.abs(I.lookX) + Math.abs(I.padLook[0]) > 0.01 ? 1.6 : Math.max(0, this.look - dt);
    const sp = sat(Math.abs(m.v) / 13.5) + 0.4 * smooth(18, 27, Math.abs(m.v)); /* (more of it at a hare's run: Session 4004) */
    r.k = damp(r.k, sp * smooth(0.5, 1, k), 3, dt); r.lift = 0.72 * m.size * tk(U.rise, k); r.yaw = m.yaw; r.follow = this.phase === 'on' && this.look <= 0 && Math.abs(m.v) > 1 ? (1.1 + 1.6 * sp) * (Math.abs(m.mv[0]) < 0.3 ? 1 : m.mv[1] > 0.3 ? 0.55 : 0.3) /* pushed to one side the view comes round slower, or the way to that side would run away from the horse for ever */ : 0; r.pace = m.names[this.phase === 'on' ? (m.v > m.fast ? 4 : Math.min(m.gear, m.cap)) : 0];
    this.show(m);
  },
  /* and once everything has moved: whoever is on the horse's line is out of its way */
  after(dt) { const m = this.mount; MakeWay.lay(this.phase === 'on' && m && m.zone === G.zone ? m : null, dt); },
  /* the wind's bar, while mounted */
  show(m) {
    const h = G.hud && G.hud.root; if (!h) return;
    if (!this.bar) { if (!m) return; const d = this.bar = document.createElement('div'); d.className = 'ride-wind'; d.style.cssText = 'position:absolute;left:50%;bottom:92px;width:132px;height:7px;margin-left:-66px;background:rgba(20,14,8,.55);border:1px solid rgba(196,170,120,.55);border-radius:4px;opacity:0;transition:opacity .4s;pointer-events:none'; d.innerHTML = '<i style="display:block;height:100%;width:100%;background:#cdbb8a;border-radius:3px"></i><span style="position:absolute;left:0;right:0;top:-19px;text-align:center;font:13px/1 Georgia,serif;color:#e9e2d0;text-shadow:0 1px 2px #000;letter-spacing:.06em"></span>'; h.appendChild(d); this.fill = d.firstChild; this.word = d.lastChild; }
    const on = !!m && this.phase === 'on'; this.bar.style.opacity = on ? '1' : '0'; if (!on) return;
    const w = Math.round(m.wind * 100), name = G.player.riding ? G.player.riding.pace : ''; if (w !== this._w || m.blown !== this._b) { this._w = w; this._b = m.blown; this.fill.style.width = w + '%'; this.fill.style.background = m.blown ? '#a8553a' : '#cdbb8a'; }
    if (name !== this._n) { this._n = name; this.word.textContent = name; }
  },
};
G.ride = Ride;
/* a blow that lands on the rider is weighed as the next frame begins: the resolver has not finished with the body yet */
G.on('hit', (att, tgt) => { if (Ride.phase === 'on' && tgt === G.player) { Ride.hurtAt = G.frame; Ride.hurtBy = att; } });

// ---- the rider's body. `settle` is called by the player's own update after its animator and before its cloak is
// stepped (actors/player.js): the body is put in the saddle, or on its way up to it or down from it. Everything here
// is a function of where the movement is (`Ride.k`) and of the horse this frame, laid over the walker's body afresh
// each frame: nothing is carried from the frame before, so nothing is left behind when it ends
const SIT = { foot: [0.2, 0] };
function settle(rig, dt) {
  const R = Ride, m = R.mount, p = G.player; if (!m || !R.phase) return;
  const b = rig.bones, root = rig.root, hr = m.rig.root, o = m.anim.o, ps = p.scale || 1, hs = m.size, U = UPDOWN;
  root.rotation.set(0, p.yaw, 0); if (R.phase === 'to') { R.hip = 0; return; }
  const u = R.k, side = R.side, w = tk(U.w, u), seat = smooth(0.72, 1, u), lat = tk(U.lat, u);
  /* the root: from the ground beside it to the horse's own frame under the seat, and turned as the horse is once seated */
  hr.updateMatrixWorld(true); const up = m.seat(_a, _q2);
  if (R.b && lat > 0) { _b.set(R.b.x, R.b.y, R.b.z); root.position.copy(_a).lerp(_b, lat); if (!side) root.position.y += Math.sin(Math.PI * sat(1 - lat)) * 0.28; } else root.position.copy(_a);
  if (seat > 0) root.quaternion.slerp(_q2, seat);
  /* the hips: a dip, up to stand in the stirrup a little over the saddle, and down into it. A trot is risen to, a gallop is stood over, a canter is sat */
  const post = ((0.5 - 0.5 * Math.cos(o.p2 * 2 + 0.5)) * 0.07 * o.tr + 0.075 * o.ga + Math.max(0, -Math.sin(o.p2 - 2.2)) * 0.02 * o.ca * (1 - o.ga)) * seat;
  const h0 = b.hips.position.y, hy = lerp(h0 + tk(U.crouch, u) / ps, (up * hs + post) / ps, tk(U.rise, u)) + tk(U.over, u) / ps;
  b.hips.position.y = hy; R.hip = (hy - h0) * ps; b.hips.position.x *= 1 - w; b.hips.position.z *= 1 - w;
  /* the legs: one to the stirrup and straightened on it, the other back, over and down; then round the barrel, knees forward, heels down */
  for (const [th, sh, ft, s] of [[b.thighR, b.shinR, b.footR, 1], [b.thighL, b.shinL, b.footL, -1]]) {
    const L = !side ? U.tail : s === side ? U.st : U.sw, grip = Math.sin(o.p2 * 2) * 0.03 * o.tr * seat;
    th.quaternion.slerp(_q.setFromEuler(_e.set(tk(L.x, u) - 0.12 * o.ga * seat + grip, 0, s * tk(L.out, u))), w);
    sh.quaternion.slerp(_q.setFromEuler(_e.set(tk(L.shin, u) - 0.25 * o.ga * seat, 0, 0)), w);
    ft.quaternion.slerp(_q.setFromEuler(_e.set((SIT.foot[0] + 0.1 * o.ga) * smooth(0.3, 1, u), 0, 0)), w);
  }
  /* the back: bent to the saddle on the way up; then with the horse at a walk, forward at a trot, over its neck at a gallop, giving against the rock of a canter */
  const lean = (0.07 * o.tr + 0.1 * o.ca + 0.42 * o.ga) * seat, bend = tk(U.lean, u);
  b.spine.rotation.x += -lean * 0.55 - bend * 0.6 - o.rock * 0.6 * seat; b.chest.rotation.x += -lean * 0.45 - bend * 0.4; b.neck.rotation.x += lean * 0.55 + bend * 0.5; b.spine.rotation.z += Math.sin(o.p2) * 0.03 * o.w * seat;
}
/* the hands (the animator's `gesture`, in the standing body's own places): getting up or down, on the saddle, the
   one nearer its head on the pommel and the other on the cantle until the leg must pass it; seated, on the reins
   before the pommel, forward up the neck at a gallop */
/* a whistle through the fingers: two at the lips, the elbow out, the chin up a little as it sounds */
function whistling(P) {
  const k = smooth(0, 1, Ride.lipsK), s = Ride.lipsL ? -1 : 1, h = s > 0 ? P.rh : P.lh, blow = G.t - Ride.blowT < 0.7 ? 1 : 0;
  if (s > 0) P.rw = k; else P.lw = k;
  h.set(s * (0.24 - (s > 0 ? 0.11 : 0.13) * k), 1.12 + (s > 0 ? 0.44 : 0.42) * k, -0.3 + 0.155 * k); P.out = s * k; if (s > 0) P.rd.set(0.1, 1, 0.1);   /* (the wrist beside the mouth and the fingers across to the lips: the right hand turns by where a blade in it would point, so that way is up; it had hung from the wrist to the collar; Session 3632) */
  P.head = 0.1 * k * blow; P.twist = 0.05 * s * k;
}
function hands(P) {
  const R = Ride, m = R.mount, p = G.player; if (!m || !R.phase || R.phase === 'to') return;
  const o = m.anim.o, u = R.k, g = o.ga, ps = p.scale || 1, rein = smooth(0.8, 1, u), give = Math.sin(o.p2 * 2) * 0.012 * (o.w + o.tr) + Math.sin(o.p2 - 0.9) * 0.03 * o.ca;
  const c = Math.cos(p.yaw), sn = Math.sin(p.yaw), near = R.side || -1, pass = smooth(0.5, 0.66, u);
  P.rw = P.lw = smooth(0, 0.14, u);
  for (const [H, s] of [[P.rh, 1], [P.lh, -1]]) {
    /* a place on the saddle, in the world, then in the body's own frame as it stands this frame, less what the hips are about to rise */
    const pommel = s === near || !R.side; _a.set(s * 0.07, RIDE.seat.y + 0.14, RIDE.seat.z + (pommel ? -0.3 : lerp(0.32, -0.24, pass))); m.onSaddle(_a);
    const dx = (_a.x - p.pos.x) / ps, dy = (_a.y - p.pos.y - R.hip) / ps, dz = (_a.z - p.pos.z) / ps, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    H.set(lerp(lx, s * 0.1, rein), lerp(dy, 1.09 - 0.03 * g, rein), lerp(lz, -0.34 - 0.13 * g + give, rein));
  }
  P.rd.set(0, 0.2, -1);
}
/* the camera is kept out of the horse's head and neck: put outside a ball about each (actors/player.js, Cam) */
function clearOf(m, pos) {
  for (const [bone, r] of [['head', 0.62], ['neck2', 0.6], ['neck1', 0.6]]) { _b.setFromMatrixPosition(m.rig.bones[bone].matrixWorld); const dx = pos.x - _b.x, dy = pos.y - _b.y, dz = pos.z - _b.z, l = Math.hypot(dx, dy, dz); if (l < r) { const s = l > 1e-3 ? r / l : 0; if (s) { pos.x = _b.x + dx * s; pos.y = _b.y + dy * s; pos.z = _b.z + dz * s; } else pos.y = _b.y + r; } }
}
