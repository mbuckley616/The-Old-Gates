/* global THREE */
// Riding a giant hare (Session 3808; docs/story/the-sitters.md, answer A, approved 27 Dec 2026, and Michael's note under it:
// "actually the Hares were meant to be mounts like Horses"). On its test links alone for now: `hare`, `hare-horse`. The rules
// of riding are game/ride.js's and are the same: she goes the way you push, the view is yours, people make way, nothing is
// fought from the saddle. Her body is actors/hare-body.js and how she moves actors/hare.js. What is hers:
//   off the mark   she is at a run before a horse has begun to trot (`accel`).
//   the jink       pushed a new way at any speed over a hop she does not come round in an arc: she plants, throws herself
//                  round on it in a third of a second, loses half her pace and has it back in as long again. Straight back
//                  is still the reins, as on a horse.
//   the leap       twice a horse's height and twice its length: a wall taller than a man, a brook without looking at it, and
//                  up a bank that she would not run at. She will not leap into deep water.
//   her wind       is long (Session 4004; Michael, 29 Dec 2026: "She should have longer sprint endurance, and move faster while loping and running. It
//                  doesn't feel like much of an improvement over sprinting otherwise"): at the run a kilometre, faster than the wind's own sprint and
//                  near twice a horse's gallop; then her lope, half as fast again as a man's sprint, costs her nothing and gives it back.
//   left alone     she crops grass, sits up and looks about, washes an ear, scratches, and lies flat if an enemy is near;
//                  an ear goes round to whatever moves. Called, she thumps the ground with a hind foot and comes.
// Co-op: a rider and a mount, asked for through `Ride`, as a horse is. Every number is a first guess.
import { G, say } from './ctx.js';
import { flag } from './state.js';
import { Input } from '../core/input.js';
import { buildHare } from '../actors/hare-body.js';
import { HareAnim } from '../actors/hare.js';
import { Mount, MOUNTS, RIDE, Ride } from './ride.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { brookAt, hareCourse } from '../world/harecourse.js';
import { angDelta, clamp, rng, smooth } from '../core/util.js';

/* a hare's numbers: a horse's five (game/horses.js), and `canter`, the share of her top speed that is her lope. The names are
   drafts, and nobody's */
export const HARES = {
  hare: { name: 'Brown hare', coat: 'brown', speed: 26, accel: 32, stamina: 40, agility: 1.6, jump: 3.3, canter: 0.425 },
  'hare-slate': { name: 'Slate hare', coat: 'slate', speed: 26, accel: 32, stamina: 40, agility: 1.6, jump: 3.3, canter: 0.425 },
  'hare-white': { name: 'White hare', coat: 'white', speed: 26, accel: 32, stamina: 40, agility: 1.6, jump: 3.3, canter: 0.425 },
};
/* `from`: the pace over which a new way is a jink, metres a second, and `off`: how far from her own it must be, radians;
   `t`: how long she is about it, `keep`: the share of her pace she has at the middle of it, `out`: and as it ends; `rest`:
   seconds before the next */
export const JINK = { from: 4, off: 0.8, t: 0.3, keep: 0.45, out: 0.72, rest: 0.22 };
const RULE = Object.assign(Object.create(RIDE), { face: 1.6, hill: [0.75, 1.05], wood: [0.8, 0.95], round: [1.4, 2.6, 0.6], back: [0.1, 0.06, 0.035] }); /* (`back`: the third is at the lope, where a horse gets none) */
const STEP = 0.35; /* ridden, she is stepped no further than this at once, metres, or at her run a slow frame would put her through a wall */
const PACES = ['still', 'hop', 'lope', 'run', 'bound'], LOUD = { hop: 0.32, lope: 0.5, run: 0.65, bound: 0.85 }, GRAV = 24 /* actors/actor.js */;
const THUD = { step_grass: 'hare_grass', step_dirt: 'hare_dirt', step_stone: 'hare_stone', step_wood: 'hare_wood' };
const SEAT = { y: 1.68, z: -0.1 }, _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3();
/* what she does left alone, and how often */
const IDLE = [['stand', 3], ['graze', 5], ['up', 3], ['wash', 2], ['scratch', 1]], IDLES = IDLE.reduce((n, a) => n + a[1], 0);

export class HareMount extends Mount {
  row(o) { return HARES[o.horse] || HARES.hare; }
  body(o) {
    this.rig = buildHare({ coat: this.h.coat, seed: o.seed || o.id, tack: o.tack !== false }); this.anim = new HareAnim(this.rig, rng('mount:' + o.id));
    this.springs = true; this.act = 'stand'; this.actT = 3; this.jk = null; this.jkAt = -9; this.earT = 0; this.dice = rng('hare:' + o.id);
  }
  get names() { return PACES; }
  get rule() { return RULE; }
  /* she leaps at what she will not run into, unless it is deep water she would come down in */
  leaps() {
    const z = Zones[this.zone], v = Math.max(this.v, 3), far = v * 2 * Math.sqrt(2 * GRAV * this.h.jump) / GRAV, x = this.pos.x + this.fx * far, zz = this.pos.z + this.fz * far;
    if (z.open && waterAt(x, zz) - z.groundAt(x, zz, this.pos.y + 3) > RIDE.belly) { if (Input.buffered('jump', 0.15)) this.snort(); return false; }
    return true;
  }
  /* a jetty or a plank walk, with deep water close by on either side, she takes at a trot, and is down to one before she is on it (Session 4004) */
  ahead() {
    const no = super.ahead(), z = Zones[this.zone]; if (!z.open || this.cap < 3) return no;
    for (const d of [0, this.v * 0.35]) { const x = this.pos.x + this.fx * d, q = this.pos.z + this.fz * d; if (z.groundAt(x, q, this.pos.y + 0.6) - z.ground(x, q) > 0.5 && [-1.8, 1.8].some((o) => { const a = x + this.fz * o, b = q - this.fx * o; return waterAt(a, b) - z.groundAt(a, b, this.pos.y + 0.6) > RIDE.belly; })) this.cap = 2; }
    return no;
  }
  /* she neither blows nor whinnies: a hind foot is brought down on the ground, twice */
  snort() { if (this.snortT <= 0) { say('hare_thump', this.pos, 0.7); this.snortT = 1.6; } }
  answer() { say('hare_thump', this.pos, 1); }
  hoof(gait) {
    const wet = this.wet > 0.06 || (this.zone === 'vale' && brookAt(this.pos.x, this.pos.z)), f = G.surfaceAt;
    say(wet ? 'hoof_water' : THUD[f ? f(this.pos.x, this.pos.z) : 'step_grass'] || 'hare_grass', this.pos, LOUD[gait] || 0.4); if (gait === 'bound' || gait === 'run') G.fx?.footDust(this.pos, 3);
  }
  onLand(sp) { if (sp > 2) { say('hare_land', this.pos, clamp(sp / 14, 0.4, 1)); G.fx?.footDust(this.pos, 10); if (Ride.phase === 'on') G.cam?.shake(clamp(sp / 60, 0.05, 0.16)); } }
  onSaddle(v) { this.anim.saddle(_m); return v.applyMatrix4(_m); }
  /* the rider sits where the saddle is, and tips with it by half: her back goes through a third of a turn in a bound */
  seat(pos, q) {
    this.anim.saddle(_m).decompose(_p, _q, _s); q.copy(this.rig.root.quaternion).slerp(_q, 0.45); this.onSaddle(pos.set(0, SEAT.y, SEAT.z)); pos.sub(UP.set(0, SEAT.y * this.size, 0).applyQuaternion(q)); return SEAT.y;
  }
  /* pushed a new way at speed: planted, thrown round, and gone */
  jink(dt, ctl) {
    const mv = [0, 0], J = this.jk;
    if (!J) {
      if (!ctl || !this.grounded || this.v < JINK.from || G.t - this.jkAt < JINK.rest || !Input.move(mv) || (mv[1] < -0.5 && Math.abs(mv[0]) < 0.5)) return null;
      const to = G.cam.yaw - Math.atan2(mv[0], mv[1]), off = angDelta(this.yaw, to); if (Math.abs(off) < JINK.off) return null;
      this.jk = { t: 0, from: this.yaw, off, v: this.v }; say('hare_jink', this.pos, 0.8); G.fx?.footDust(this.pos, 8); return this.jink(dt, ctl);
    }
    J.t += dt; const u = Math.min(1, J.t / JINK.t); this.yaw = J.from + J.off * smooth(0.12, 0.85, u); this.turn = 0;
    this.v = J.v * (u < 0.45 ? 1 - (1 - JINK.keep) * smooth(0, 0.45, u) : JINK.keep + (JINK.out - JINK.keep) * smooth(0.45, 1, u));
    this.s.jink = Math.sign(J.off) * Math.sin(Math.PI * u) * Math.min(1, Math.abs(J.off) / 1.4); if (u >= 1) { this.jk = null; this.jkAt = G.t; } return J;
  }
  go(dt) { const n = this.state === 'ridden' ? Math.ceil(Math.abs(this.v) * dt / STEP) || 1 : 1; let hit = false; for (let i = 0; i < n; i++) hit = super.go(dt / n) || hit; return hit; }
  ridden(dt, ctl) { this.act = 'stand'; this.actT = 2; this.s.jink = 0; this.jink(dt, ctl); super.ridden(dt, ctl); }
  alone(dt, p) {
    this.jk = null; this.s.jink = 0;
    const foe = G.foes.some((f) => !f.dead && f.zone === this.zone && f.dist(this) < 22), by = p && !p.dead && this.dist(p) < 5;
    if (foe) { this.act = 'flat'; this.actT = 2; }
    else if (by) { if (this.act !== 'stand') { this.act = 'stand'; } this.actT = Math.max(this.actT, 2.5); }
    else if ((this.actT -= dt) <= 0) { let n = this.dice() * IDLES; for (const [k, w] of IDLE) if ((n -= w) <= 0) { this.act = k; break; } this.actT = this.act === 'graze' ? 6 + this.dice() * 9 : 3 + this.dice() * 4; }
    /* what moves near her is heard */
    if ((this.earT -= dt) <= 0) { this.earT = 1.1; if (p && p.dist && this.dist(p) < 16 && Math.hypot(p.vel.x, p.vel.z) > 1) this.anim.hear(p.pos.x, p.pos.z); }
    /* called, and something stands in her way: over it */
    if (this.to && this.stuck > 0.2 && this.grounded && this.leaps()) { this.stuck = 0; this.v = Math.max(this.v, 6); this.vel.y = Math.sqrt(2 * GRAV * this.h.jump); this.grounded = false; this.airT = 0; }
    super.alone(dt, p);
  }
  pose(dt, look = null, alert = false) { this.s.act = alert ? 'watch' : this.act || 'stand'; this.s.zone = this.zone; this.s.ridden = this.state === 'ridden'; super.pose(dt, look, alert); }
}
for (const k in HARES) MOUNTS[k] = HareMount;
/* where the test hares stand is a thing to try them on (world/harecourse.js): there while the link is, and put by with it */
const sync = Ride.sync; Ride.sync = function () { sync.call(this); hareCourse(G.zone === 'vale' && !flag('harehunt') && this.all.some((m) => m instanceof HareMount && !m.hers /* (Dorcas is nobody's test: world/hodge.js; Session 3830) */ && m.zone === 'vale')); };
