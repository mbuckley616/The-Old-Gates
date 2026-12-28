/* global THREE */
// One who fights beside you (backlog 4.8). A test, and a stand-in: Michael, 21 Dec 2026, "Yes, build the test
// companion", after "don't know how companions will feel in combat yet, which makes me uncertain about companions in
// general." So this is a soldier with no name, no word to say and no place in the story, there to be fought beside
// and judged. He is a foe's body and a foe's mind turned round (actors/foes.js): the same closing, waiting, winding
// up and guarding, at whatever fights you. What is his own is here: whom he goes for, how he keeps at your side, how
// he is set beside you again when you have left him behind (his word on the glide and the great jump: "we can just
// teleport / reappear them as needed"), and what falling is for him (his 11A: down until the fight is over).
import { seenLately } from './sightline.js';
import { G, say } from '../game/ctx.js';
import { Foe } from './foes.js';
import { targetOf } from './foes.js';
import { Trail, bodies, find, round, unseen, walk } from './ally-way.js';   /* how he finds the way, and where he may be set down (Session 3769) */
import { Zones } from '../world/collide.js';
import { S, setWait } from '../game/state.js';
import { clamp, damp, dampAngle } from '../core/util.js';

/* Every number a first guess. He walks when you are within `near` and comes on again past `far`, runs flat out past
   `run`, and keeps `side` metres off your shoulder, not your back: the camera stands there. He fights what is
   fighting within `reach` of you. He is set beside you again when you are `lost` metres off, when you come down
   `land` metres from him after `air` seconds off the ground, or when he has made no ground toward you for `stall`
   seconds, `watched` where you can see him try; and never while you go faster than `pace` can follow (`quick`). Down,
   he gets up `rise` seconds after the last enemy has stopped fighting, with `back` of his health, and out of a fight
   he mends `mend` of it a second. Under or over you by `storey` he is not with you, however near across the ground.
   While you crouch he does, `heel` metres behind you */
export const ALLY = { near: 2.4, far: 3.8, run: 9, side: 1.7, reach: 26, lost: 45, land: 9, air: 1, stall: 2.5, watched: 6, quick: 8.5, rise: 2.5, back: 0.5, mend: 0.06, pace: 1.3, storey: 1.6, heel: 2.1 };
/* told to wait (Session 3769): he fights what is fighting within `guard` metres of his spot, and what has turned on him
   as far as `chase`, and goes back. `ask`: how near you stand to tell him so, and to tell him to come.
   THE RULE: he stays where you left him until you tell him to come; rest, or fall and wake, and he is with you again */
export const WAIT = { guard: 8, chase: 14, ask: 2.6 };
/* who may walk beside you, by the id kept in the save (`S.c.beside`): the row of KINDS it fights as, and how it is
   dressed and armed. Crown grey and a dull blue, so that he is never taken for one of the watchtower's men */
const WHO = {
  soldier: { kind: 'soldier', weapon: 'sword', shield: true, look: { skin: 0xc09474, hair: 0x3a2a1c, hairStyle: 'short', beard: 0x3a2a1c, tunic: 0x34465c, armour: 0x6c7279, sleeve: 0x5c6168, trousers: 0x2c3038, boots: 0x241a12, leather: 0x241a12, trim: 0x8a94a0, pauldron: 0x7d8288, bracer: 0x5d6168, greaves: 0x5d6168, helm: 'kettle', helmC: 0x6c7279, helmTrim: 0x4a4e55, metal: true } },
};

export class Ally extends Foe {
  constructor(o) {
    super({ ...o, team: 'ally' });
    this.who = o.who; this.going = false; this.sideOf = 1; this.fresh = true; this.air = 0; this.stall = 0; this.from = { x: o.x, z: o.z }; this.quiet = 0; this.foe = null;
    this.trail = new Trail(); this.tryT = 0; this.wayT = 0; this.to = null; this.left = false; this.low = false; this.hidden = false; this.waiting = null; this.set = false; this.lookT = 0; this.lookY = 0; this.press = 0; this.pass = 0; this.giveT = 0; this.give = null; this.shun = null; this.shunT = 0; this.crowd = [];
    if (o.who !== 'crown') { const an = this.anim, tick = an.update; an.update = (dt, s) => { const wet = this.wet > 1.2 && s.mode === 'move' && !this.act && !this.block; s.sneak = this.low && this.ai === 'idle' && !wet; s.tread = wet && Math.hypot(this.vel.x, this.vel.z) < 0.6; if (wet) s.mode = 'swim'; tick.call(an, dt, s); }; }   /* he crouches when you do, and swims as you swim */
    /* his blows come quicker than the watchtower men's, whose pace is set to be read and answered by you: what he
       fights does not stand and wait for a slow one */
    this.rate = ALLY.pace;
  }
  reset() { this.fresh = true; }
  /* he waits on nobody's turn: the two who may strike at once are counted among those on one mark (actors/foes.js) */
  token() { return true; }
  crowded() { return false; }
  /* his blows are not told: the gold on an edge means a blow coming at you */
  tell() {}
  /* whom he goes for: whoever has hold of you, before anything; else the nearest of those fighting you or him within `reach`
     of you, and the one he has until another is nearer by two and a half metres. He begins nothing: what has not turned on
     you is left alone, and so are game, what has given up, and a fight of somebody else's a way off */
  markOf() {
    const p = G.player, w = this.waiting; if (!p || p.dead || this.dead) return this.foe = null;
    const by = p.down && p.down.by; if (by && !by.dead && !by.gone && by.k && by.zone === this.zone && (!w || Math.hypot(by.pos.x - this.home.x, by.pos.z - this.home.z) < WAIT.chase)) return this.foe = by;
    let best = null, bd = 1e9;
    for (const f of G.foes) {
      if (f.dead || f.gone || f.zone !== this.zone || f.ai !== 'fight' || f.k.prey || (f === this.shun && G.t < this.shunT)) continue;
      if (w) { const h = Math.hypot(f.pos.x - this.home.x, f.pos.z - this.home.z); if (h > WAIT.chase || (h > WAIT.guard && targetOf(f) !== this)) continue; }
      else { const h = f.dist(p); if (h > ALLY.reach) continue; if (h > 10) { const t = targetOf(f); if (t !== p && t !== this) continue; } }
      const d = this.dist(f) - (f === this.foe ? 2.5 : 0); if (d < bd && (f === this.foe || seenLately(this, f) || targetOf(f) === this) /* never one behind a wall or under the ground (Session 3896) */) { bd = d; best = f; }
    }
    return this.foe = best;
  }
  /* what he fights gives ground while it waits its turn, where you would stand and guard. So his step in is not
     measured once as the blow begins, as a foe's at you is: it is measured again until the step starts, to where the
     mark will be when the blow lands, and may be half as long again as the blow's own */
  reachFor(a, tg) {
    const mv = a.def, d = this.dist(tg), t = Math.max(0, mv.hit[0] - a.t) / this.rate;
    const away = (tg.vel.x * (tg.pos.x - this.pos.x) + tg.vel.z * (tg.pos.z - this.pos.z)) / (d || 1) * t, room = d + Math.max(0, away) - tg.radius - this.radius - 0.6 * this.scale;
    a.lungeK = clamp(room / (mv.lunge[2] * this.scale), 0.12, 1.5);
  }
  swung(a, tg) { if (a.hit.size) this.unbalk(); else super.swung(a, tg); }
  /* a drop he will not go over, following you or fighting: a cliff's, not a step's. (The Crown's keep the enemies' own rule) */
  deep(x, z, y) { return this.fort ? super.deep(x, z, y) : Zones[this.zone].groundAt(x, z, y) <= y - 3.5 && super.deep(x, z, y); }
  brink(dt) { if (this.fort) { super.brink(dt); return; } const t = this.team; this.team = 'foe'; super.brink(dt); this.team = t; }
  steer(tx, tz, sp, dt, face) { return super.steer(tx, tz, this.wet > 1.2 ? Math.min(sp, 3.6) : sp, dt, face); }
  /* set down at a place, out of whatever he was doing */
  place(q, yaw) {
    this.zone = G.zone; this.pos.set(q.x, q.y, q.z); this.vel.set(0, 0, 0); this.yaw = yaw; this.grounded = true; this.clearAt = null; this.firm = null; this.anim.started = false;
    this.release(); this.unbalk(); this.act = null; this.block = false; if (!this.dead) this.mode = 'move'; this.ai = 'idle'; this.cool = 0; this.off = false; this.lost = null; this.foe = null;
    this.fresh = false; this.left = false; this.hidden = false; this.going = false; this.air = 0; this.stall = 0; this.to = null; this.wayT = 0; this.give = null; this.from.x = q.x; this.from.z = q.z;
  }
  /* beside you, if there is a place for it; in the dark there always is */
  beside(p, dark) {
    const Z = Zones[G.zone], q = find(Z, p, this.trail, dark, this.radius, this) || (dark ? { x: p.pos.x, y: p.pos.y, z: p.pos.z } : null); if (!q) return false;
    if (dark && q.x === p.pos.x) this.pass = 2; this.place(q, 0); this.yaw = dark ? p.yaw : this.yawTo(p); return true;
  }
  /* is he here to be stepped this frame: with you, or on his way */
  keepUp(dt, p) {
    const riding = p.mode === 'ride', feet = p.grounded || riding, m = G.ride && G.ride.phase ? G.ride.mount : null, pace = m ? Math.abs(m.v) : Math.hypot(p.vel.x, p.vel.z), dark = !!(G.dark && G.dark());
    if (this.zone !== G.zone) this.fresh = true;
    const d = this.dist(p), dy = Math.abs(p.pos.y - this.pos.y), was = this.air; this.air = feet ? 0 : this.air + dt; this.tryT -= dt; this.trail.note(p, feet);
    if (this.fresh) {
      if (dark) return this.beside(p, true);
      if (this.zone === G.zone && !this.hidden && d < 10 && dy < ALLY.storey && this.trail.at.length) { this.fresh = false; return true; }
      this.hidden = true; if (this.tryT <= 0) { this.tryT = 0.3; return this.beside(p, false); } return false;
    }
    /* stalled: he is coming to you from well off, and has not been two metres from one spot for so long */
    const apart = d > 7 || dy > ALLY.storey;
    if (this.ai !== 'idle' || !apart || !feet || Math.hypot(this.pos.x - this.from.x, this.pos.z - this.from.z) > 2) { this.stall = 0; this.from.x = this.pos.x; this.from.z = this.pos.z; } else this.stall += dt;
    if (!this.left && feet && (d > ALLY.lost || (was > ALLY.air && (d > ALLY.land || dy > 2.5)) || (this.stall >= ALLY.stall && (this.stall >= ALLY.watched || d > 25 || unseen(Zones[this.zone], this.pos.x, this.pos.y, this.pos.z))))) this.left = true;
    if (this.left && d < 7 && dy < ALLY.storey) this.left = false;
    if (this.left && feet && pace < ALLY.quick && this.tryT <= 0) { this.tryT = 0.3; this.beside(p, dark); }
    return true;
  }
  /* on toward a place, straight where it can be walked and else by the way you went; and round whoever is in it */
  go(p, x, z, y, sp, dt) {
    const Z = Zones[this.zone];
    this.wayT -= dt; if (this.wayT <= 0) {
      this.wayT = 0.2; const me = this.pos, plain = walk(Z, me, x, y, z); let turn = 0, to = plain ? null : p && walk(Z, me, p.pos.x, p.pos.y, p.pos.z) ? p.pos : (p && this.trail.next(Z, me)) || (Z.via && Z.via(me, { x, y, z }, this)) || null;
      if (!plain && !to) { to = round(Z, me, x, y, z, p && this.trail); turn = to ? Math.min(1, Math.hypot(to.x - me.x, to.z - me.z) / Math.max(1, sp)) : 0; }   /* (a way round is kept to until he is there) */
      this.to = to ? { x: to.x, z: to.z } : null; this.wayT += turn;
      this.crowd.length = 0; bodies(this.zone, me.x, me.z, me.y, 2.5, (q) => { this.crowd.push(q); }, this);
    }
    const t = this.to; this.steer(t ? t.x : x, t ? t.z : z, sp, dt);
    for (const q of this.crowd) { const ox = this.pos.x - q.x, oz = this.pos.z - q.z, l = Math.hypot(ox, oz); if (l > 1.1 || l < 0.01) continue; const k = (1.1 - l) * 14 * dt * Math.max(1, sp), s = ox * -this.vel.z + oz * this.vel.x < 0 ? -1 : 1, v = Math.hypot(this.vel.x, this.vel.z) || 1; this.vel.x += (ox / l * 0.5 - this.vel.z / v * s) * k; this.vel.z += (oz / l * 0.5 + this.vel.x / v * s) * k; }
  }
  still(dt) { this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); }
  /* walked at, he gives way: to the side he is on, or the other, or back before you until there is room (Session 3769) */
  yields(dt, p) {
    const dx = this.pos.x - p.pos.x, dz = this.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1, v = Math.hypot(p.vel.x, p.vel.z), Z = Zones[this.zone];
    if (p.mode === 'move' && v > 0.8 && d < 1.7 && Math.abs(p.pos.y - this.pos.y) < 1.2 && (p.vel.x * dx + p.vel.z * dz) / (v * d) > 0.6) {
      const fx = p.vel.x / v, fz = p.vel.z / v, s = dx * -fz + dz * fx < 0 ? -1 : 1, me = this.pos; let to = null;
      for (const [f, a] of [[0.3, s], [0.3, -s], [1.6, 0]]) { const x = me.x + fx * f - fz * a * 1.1, z = me.z + fz * f + fx * a * 1.1; if (walk(Z, me, x, me.y, z)) { to = { x, z }; break; } }
      this.give = to; this.giveT = 0.45;
    }
    if (!(this.giveT > 0)) return false; this.giveT -= dt; if (!this.give) return false;
    this.steer(this.give.x, this.give.z, Math.max(2.6, v + 0.6), dt, false); return true;
  }
  /* shouldered by you, he is moved and not you; and where he has nowhere to go you go through him (main.js, once a step) */
  shoulder(p, dt, apart) {
    const d = this.dist(p), in_ = d < (this.radius + p.radius) * 0.95 && Math.abs(p.pos.y - this.pos.y) < 1.6;
    if (this.pass > 0) { this.pass = in_ ? 0.15 : this.pass - dt; return; }
    this.press = in_ && Math.hypot(p.vel.x, p.vel.z) > 0.8 ? this.press + dt : 0; if (this.press > 0.35) { this.press = 0; this.pass = 0.15; return; }
    const m = this.mass; this.mass = m * 0.12; apart(this, p); this.mass = m;
  }
  /* with nothing to fight he keeps at your shoulder, at your pace; crouched when you are, and then behind you */
  idle(dt) {
    const p = G.player, d = this.dist(p), k = this.k, rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    if (this.fort) {   /* a soldier of the Crown's (actors/crown.js): as it was */
      if (d > ALLY.far) this.going = true; else if (d < ALLY.near) this.going = false;
      if (!this.going) { this.sideOf = (this.pos.x - p.pos.x) * rx + (this.pos.z - p.pos.z) * rz < 0 ? -1 : 1; this.still(dt); this.yaw = dampAngle(this.yaw, p.yaw, 2.5, dt); return; }
      this.steer(p.pos.x + rx * ALLY.side * this.sideOf, p.pos.z + rz * ALLY.side * this.sideOf, d > ALLY.run ? k.run : Math.max(k.walk, Math.min(k.run, Math.hypot(p.vel.x, p.vel.z) + (d - ALLY.near) * 0.9)), dt); return;
    }
    if (this.yields(dt, p)) return;
    if (this.waiting) { this.abide(dt, p); return; }
    const v = Math.hypot(p.vel.x, p.vel.z), up = Math.abs(p.pos.y - this.pos.y) > ALLY.storey, facing = d < WAIT.ask && this.facedBy(p);
    if (this.low) {
      /* in your steps: he moves only while you do, or when he has been left */
      const bx = p.pos.x + Math.sin(p.yaw) * ALLY.heel, bz = p.pos.z + Math.cos(p.yaw) * ALLY.heel, l = Math.hypot(bx - this.pos.x, bz - this.pos.z);
      this.going = up || d > 3.4 || (v > 0.5 && l > (this.going ? 0.4 : 1.1));
      if (this.going && !(d < 1 && up)) this.go(p, bx, bz, p.pos.y, d > 7 ? 3.6 : Math.min(2.8, Math.max(1, v + l * 0.7)), dt); else { this.still(dt); this.yaw = dampAngle(this.yaw, facing ? this.yawTo(p) : p.yaw, 2.5, dt); }
      return;
    }
    if (d > ALLY.far || up) this.going = true; else if (d < ALLY.near) this.going = false;
    if (!this.going || (up && d < 1)) { this.sideOf = (this.pos.x - p.pos.x) * rx + (this.pos.z - p.pos.z) * rz < 0 ? -1 : 1; this.still(dt); this.yaw = dampAngle(this.yaw, facing ? this.yawTo(p) : p.yaw, 2.5, dt); return; }
    this.go(p, p.pos.x + rx * ALLY.side * this.sideOf, p.pos.z + rz * ALLY.side * this.sideOf, p.pos.y, d > ALLY.run ? k.run : Math.max(k.walk, Math.min(k.run, v + (d - ALLY.near) * 0.9)), dt);
  }
  facedBy(p) { const dx = this.pos.x - p.pos.x, dz = this.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; return (p.fx * dx + p.fz * dz) / d > 0.5; }
  /* waiting: at his spot, looking about him; back to it after a fight or a step aside */
  abide(dt, p) {
    const l = this.distHome();
    if (l > (this.going ? 0.3 : 0.9)) {
      this.going = true; this.go(null, this.home.x, this.home.z, this.spotY, l > 5 ? 4 : Math.max(0.7, Math.min(2, l * 1.6)), dt);
      if (this.dist(p) < 2.5 || Math.hypot(this.pos.x - this.from.x, this.pos.z - this.from.z) > 1.5) { this.stall = 0; this.from.x = this.pos.x; this.from.z = this.pos.z; } else this.stall += dt;
      const Z = Zones[this.zone]; if (this.stall > 4 && unseen(Z, this.pos.x, this.pos.y, this.pos.z) && unseen(Z, this.home.x, this.spotY, this.home.z)) this.place({ x: this.home.x, y: this.spotY, z: this.home.z }, this.home.yaw);
      return;
    }
    this.going = false; this.stall = 0; this.still(dt); this.lookT -= dt; if (this.lookT <= 0) { this.lookT = 2.5 + Math.random() * 4; this.lookY = Math.random() < 0.35 ? 0 : (Math.random() - 0.5) * 2.4; }
    this.yaw = dampAngle(this.yaw, this.dist(p) < WAIT.ask && this.facedBy(p) ? this.yawTo(p) : this.home.yaw + this.lookY, 1.8, dt);
  }
  /* what interact would do with him, when nothing else is in reach (game/play.js): asked of one you stand by and look at */
  prompt() {
    const p = G.player; if (this.fort || !p || this.dead || this.hidden || this.act || this.ai !== 'idle' || this.zone !== G.zone || G.paused || G.talking || !G.control || G.opening || p.dead || p.down || p.mode !== 'move' || !p.grounded) return null;
    if (this.dist(p) > WAIT.ask || Math.abs(p.pos.y - this.pos.y) > 1.2 || !this.facedBy(p) || (G.enemyNear && G.enemyNear())) return null;
    return this.waiting ? { type: 'ally', label: 'Come with me', go: () => { setWait(null); G.emit('note', 'The soldier comes with you.'); } } : { type: 'ally', label: 'Wait here', go: () => this.bid(p) };
  }
  /* told to wait where he stands, looking the way you were going */
  bid(p) { const A = this.trail.at, a = A[Math.max(0, A.length - 4)], far = a && Math.hypot(p.pos.x - a.x, p.pos.z - a.z) > 1; setWait({ zone: this.zone, x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: far ? Math.atan2(a.x - p.pos.x, a.z - p.pos.z) : this.yaw }); G.emit('note', 'The soldier waits here.'); }
  /* the order as the world holds it (`S.w.waits`), taken up: true while it stands and he is elsewhere than where you are */
  ordered(p) {
    const w = S.w.waits && S.w.waits.who === this.who ? S.w.waits : null;
    if (w !== this.waiting) {
      this.waiting = w; this.stall = 0; this.going = false; this.to = null; this.trail.clear(); this.homeDeck = null;
      if (w) { const by = this.zone === w.zone && !this.fresh && Math.hypot(this.pos.x - w.x, this.pos.z - w.z) < 1; this.home.x = w.x; this.home.z = w.z; this.home.yaw = w.yaw; this.spotY = w.y; this.set = by; this.lookT = 3; this.lookY = 0; if (by && this.deck) this.homeDeck = this.deck; }
    }
    if (!w) return false;
    if (this.zone !== w.zone) { this.zone = w.zone; this.set = false; }
    if (this.zone !== G.zone) { this.set = false; if (this.dead) { this.dead = false; this.mode = 'move'; this.hp = this.hpMax * ALLY.back; } return true; }
    if (!this.set || this.fresh) {
      /* his spot as it is now: a save made on what has gone from there (a ship) finds nothing to stand on, and he is with you */
      const Z = Zones[this.zone], g = Z.groundAt(w.x, w.z, w.y + 0.5); if (Math.abs(g - w.y) > 0.9 || (Z.solid !== undefined && Z.ground(w.x, w.z) >= Z.solid)) { setWait(null); this.waiting = null; this.fresh = true; return false; }
      this.place({ x: w.x, y: g, z: w.z }, w.yaw); this.spotY = g; this.set = true;
    }
    if (this.homeDeck) this.spotY = this.pos.y;
    return false;
  }
  /* down is on one knee and out of it: nothing goes for him, and he is up again when the fight is over */
  onDie(from, kx, kz) {
    this.release(); this.dead = true; this.mode = 'dead'; this.u = 0; this.act = null; this.block = false; this.iframe = false; this.hp = 0;
    this.vel.x = kx * 2; this.vel.z = kz * 2; this.ai = 'idle'; this.foe = null; this.quiet = 0; say('stagger', this.pos); G.emit('note', 'The soldier is down.');
  }
  down(dt, p) {
    this.rig.root.visible = this.zone === G.zone;
    this.u += dt; this.vel.x = damp(this.vel.x, 0, 5, dt); this.vel.z = damp(this.vel.z, 0, 5, dt); this.physics(dt); this.tickBody(dt); this.pose(dt, null);
    this.quiet = p.dead || G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === this.zone && (f.dist(p) < 40 || (this.waiting && f.dist(this) < WAIT.chase))) ? 0 : this.quiet + dt;
    if (this.quiet >= ALLY.rise) { this.dead = false; this.mode = 'move'; this.hp = this.hpMax * ALLY.back; this.post = 0; this.hpShown = G.t; G.emit('note', 'The soldier is on his feet.'); }
  }
  /* the one pose a body has for being out of a fight and not dead is the kneel a broken footing gives */
  pose(dt, tg) { const d = this.dead, m = this.mode; if (d) { this.dead = false; this.mode = 'stagger'; } super.pose(dt, tg); this.dead = d; this.mode = m; }
  update(dt) {
    const p = G.player; if (!p || G.opening) { this.rig.root.visible = false; return; }
    if (this.ordered(p)) { this.rig.root.visible = false; this.release(); this.act = null; this.block = false; this.ai = 'idle'; this.foe = null; return; }
    /* his post is wherever you are, or where he waits: a foe's leash is measured from its home, and so is his */
    if (!this.waiting) { this.home.x = p.pos.x; this.home.z = p.pos.z; this.home.yaw = p.yaw; if (!this.keepUp(dt, p)) { this.rig.root.visible = false; return; } }
    if (this.dead) { this.down(dt, p); return; }
    this.low = !!p.sneak && this.dist(p) < 25;
    /* a foe that gives a fight up walks home and mends there. He goes back to your side; and one he could not come at he lets be a while */
    if (this.ai === 'return') { if (this.foe && !this.foe.dead) { this.shun = this.foe; this.shunT = G.t + 6; } this.ai = 'idle'; this.off = false; this.lost = null; this.woke = false; this.unbalk(); }
    const act = this.act, tg = this.foe; if (act && tg && !tg.dead && act.def.lunge && !act.def.past && act.t < act.def.lunge[0]) this.reachFor(act, tg);
    super.update(dt);
    if (this.ai !== 'fight' && this.hp < this.hpMax) this.hp = Math.min(this.hpMax, this.hp + this.hpMax * ALLY.mend * dt);
  }
}

/* the one beside you is whoever the save names, made or unmade to match it; `whole` sets him at your side again as he
   began (a rest, a death, a door: whenever everything that fights is put back at its post) */
export function syncAlly(whole) {
  const id = S.c.beside && WHO[S.c.beside] ? S.c.beside : null, a = G.ally, p = G.player;
  if (a && a.who !== id) { a.release(); a.dispose(); const i = G.actors.indexOf(a); if (i >= 0) G.actors.splice(i, 1); G.ally = null; }
  if (id && !G.ally && p) { const w = WHO[id], n = new Ally({ id: 'beside:' + id, who: id, kind: w.kind, look: w.look, weapon: w.weapon, shield: w.shield, zone: G.zone, x: p.pos.x, z: p.pos.z, y: p.pos.y }); G.ally = n; G.actors.push(n); }
  else if (whole && G.ally) { const n = G.ally; n.dead = false; n.mode = 'move'; n.hp = n.hpMax; n.post = 0; n.fresh = true; n.pass = 0; }
}
export function wireAlly() { G.on('foes', (add) => { if (!add) syncAlly(true); }); G.on('beside', () => syncAlly()); }
