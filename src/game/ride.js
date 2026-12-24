/* global THREE */
// Riding (Session 3517; backlog 4.5, "A horse"). How a player comes by a horse is the story's; this is what it is to
// sit one, tried on a test link as the great jump and the wind's run were first tried. It is reached only from the
// jump-ins `ride` and `ride-wood` (the world's flag `ride`, set by them and by nothing else): no horse of the paddock,
// the stable or the inn's rail can be mounted, and nothing about a horse is saved.
//   up and down   interact at the horse swings you up from the side you stand on; interact again gets you down on its
//                 near side, or the other, or behind, wherever the ground is clear. Moving, the same press reins in first.
//   the paces     forward urges it on a pace (walk, trot, canter), back checks it a pace, and held it pulls up and
//                 then backs. It keeps the pace it is in: nothing is held to ride. Sprint, held, is the gallop, which
//                 runs on the horse's wind (`wind`, a small bar): spent in `RIDE.wind` seconds, it comes back at a
//                 stand or a walk, slowly at a trot and not at all faster. Left and right turn it: on the spot at a
//                 stand, in an arc that widens with its pace. A road adds a tenth.
//   where it      it will not go up or down a face a walker would slide on, nor into water over its belly: it stops,
//   will not go   blows, and must be turned away. Steep ground, shallow water and thick wood bring it down to a trot or
//                 a walk whatever is asked. What stands in its way at speed stops it.
//   the jump      jump jumps the horse, from any pace: a rail, a log, a brook. Your own powers are on foot only.
//   fighting      none from the saddle. The weapon is put away while you sit. A blow that lands on you at a gallop
//                 throws you (actors/taken.js) and the horse runs on twenty metres and stands; at any slower pace you
//                 keep your seat. An enemy does nothing to the horse: it is in no list a blade, an arrow or a pack reads.
//   the whistle   the `spell` action, on foot and with no spell made ready (with one, the action is the spell's, and
//                 there is no whistle): the horse comes at a canter from where it was left, and whinnies.
// The horse is `actors/horse.js`'s body and animator with a mind of its own here (`Mount`), an `Actor` for the land's
// rules and in no list of the game's. Co-op: there is one horse and one rider, and each is asked for through `Ride`.
// Every timing is on the game's clock and none is under 150 ms. Every number is a first guess.
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { Actor } from '../actors/actor.js';
import { buildHorse, HorseAnim } from '../actors/horse.js';
import { take, fling } from '../actors/taken.js';
import { Zones } from '../world/collide.js';
import { waterAt, forestAt, maskAt } from '../world/land.js';
import { flag, S } from './state.js';
import { clamp, damp, dampAngle, angDelta, lerp, smooth, sat, rng } from '../core/util.js';

/* the paces, metres a second; `road`: what a road adds to a canter and a gallop; `wind`: seconds of gallop in a full
   wind, and `back`: the share of it that comes back each second at a stand or walk, and at a trot; `blown`: how much
   must be back before a spent horse gallops again; `jump`: the speed it leaves the ground at (1.15 m of rise);
   `reach`: how near its saddle you must stand to mount; `up`, `down`: seconds getting up and down, and `to`: seconds
   stepping to its side first; `belly`: water deeper than this ahead is refused; `face`: a rise or a drop steeper than
   this ahead is refused, and `hill`: the grades that bring it to a trot and to a walk; `wood`: the forest's thickness
   that does the same; `away`: how far it runs when you are thrown; `come`: how near it comes when whistled */
export const RIDE = { walk: 1.7, trot: 4.0, canter: 7.6, gallop: 13.5, road: 1.1, wind: 18, back: [0.1, 0.03], blown: 0.3, jump: 7.4, reach: 2.6, up: 1.0, down: 0.7, to: 0.3,
  belly: 0.9, face: 1.2, hill: [0.3, 0.55], wood: [0.55, 0.8], away: 20, come: 2.8, seat: { y: 1.585, z: -0.1 }, beside: 0.74 };
const PACE = [0, RIDE.walk, RIDE.trot, RIDE.canter, RIDE.gallop], NAMES = ['stand', 'walk', 'trot', 'canter', 'gallop'];
/* where the test horse stands on each link, by the flag's value: [x, z, yaw], set by the jump-ins (game/jumps.js) */
export const RIDE_AT = {};
const HOOF = { step_grass: 'hoof_grass', step_dirt: 'hoof_dirt', step_stone: 'hoof_stone', step_wood: 'hoof_wood' }, LOUD = { walk: 0.4, trot: 0.55, canter: 0.7, gallop: 0.85 };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();

// ---- the horse
export class Mount extends Actor {
  constructor(o) {
    super({ id: o.id, kind: 'horse', team: 'mount', zone: o.zone, x: o.x, z: o.z, yaw: o.yaw || 0, radius: 0.55, height: 1.7 });
    this.rig = buildHorse({ coat: o.coat || 'bay', seed: o.id, tack: true }); this.anim = new HorseAnim(this.rig, rng('mount:' + o.id)); this.size = this.rig.size;
    this.v = 0; this.turn = 0; this.gear = 0; this.wind = 1; this.blown = false; this.state = 'stand'; this.to = null; this.stuck = 0; this.mv = [0, 0]; this.was = 0; this.backT = 0; this.snortT = 0; this.refused = -9; this.cap = 4; this.road = false; this.rest = 0; this.restT = 6;
    this.s = { x: 0, y: 0, z: 0, yaw: 0, zone: o.zone, v: 0, turn: 0, graze: false, alert: false, shy: false, look: null, rest: 0, air: false, vy: 0 };
    this.anim.onStep = (i, gait) => this.hoof(gait);
    this.pose(0);
  }
  get root() { return this.rig.root; }
  /* a hoof comes down: what it is heard on */
  hoof(gait) { const f = G.surfaceAt; say(this.wet > 0.06 ? 'hoof_water' : HOOF[f ? f(this.pos.x, this.pos.z) : 'step_grass'] || 'hoof_grass', this.pos, LOUD[gait] || 0.5); }
  snort() { if (this.snortT <= 0) { say('horse_snort', this.pos, 0.7); this.snortT = 2.5; } }
  onLand(sp) { if (sp > 2) { say(this.wet > 0.06 ? 'hoof_water' : 'hoof_dirt', this.pos, 0.9); G.fx?.dust(this.pos, 6); if (Ride.phase === 'on') G.cam?.shake(clamp(sp / 40, 0.08, 0.22)); } }
  pose(dt, look = null, alert = false) {
    const s = this.s; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.v = this.v; s.turn = this.turn; s.look = look; s.alert = alert; s.rest = this.rest;
    s.air = !this.grounded && this.airT > 0.05; s.vy = this.vel.y; this.anim.update(dt, s);
  }
  /* what lies ahead of it: the fastest pace the ground lets it keep (`cap`, a row of PACE), and whether it will go at all */
  ahead() {
    const z = Zones[this.zone], p = this.pos, d = 1.5 + Math.abs(this.v) * 0.22, fx = this.fx, fz = this.fz, ax = p.x + fx * d, az = p.z + fz * d;
    let cap = 4, no = false;
    const here = z.groundAt(p.x, p.z, p.y + 0.5), there = z.groundAt(ax, az, p.y + 1.2), land = z.land && Math.abs(z.ground(ax, az) - there) < 0.05 && Math.abs(z.ground(p.x, p.z) - here) < 0.3;
    if (land) {
      const g = (there - here) / d, m = Math.abs(g), near = Math.abs(z.ground(p.x + fx * 0.9, p.z + fz * 0.9) - here) / 0.9;
      if (Math.max(m, near) > RIDE.face) no = true; else if (m > RIDE.hill[1]) cap = 1; else if (m > RIDE.hill[0]) cap = 2;
    } else if (there - here > 0.5) no = true;   /* a step up too tall for it: a wall's foot, a ledge */
    if (z.open) {
      const deep = waterAt(ax, az) - there; if (deep > RIDE.belly) no = true;
      if (this.wet > 0.55) cap = Math.min(cap, 1); else if (this.wet > 0.2) cap = Math.min(cap, 2);
      const f = z.land ? forestAt(p.x, p.z) : 0; if (f > RIDE.wood[1]) cap = Math.min(cap, 1); else if (f > RIDE.wood[0]) cap = Math.min(cap, 2);
      this.road = maskAt(p.x, p.z, 0) > 0.3 || maskAt(p.x, p.z, 1) > 0.45;
    } else this.road = false;
    this.cap = cap; return no;
  }
  /* over the ground at `v` along the way it faces; true if something stopped it */
  go(dt) {
    const ox = this.pos.x, oz = this.pos.z; this.vel.x = this.fx * this.v; this.vel.z = this.fz * this.v; this.physics(dt);
    const want = Math.abs(this.v) * dt, got = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    return want > 0.02 && got < want * 0.3;
  }
  /* ridden: what the hands and the legs ask of it */
  ridden(dt, ctl) {
    const I = Input, mv = this.mv, has = ctl && I.move(mv), f = has ? mv[1] : 0, side = has ? mv[0] : 0;
    this.snortT -= dt;
    /* forward, pressed: on a pace. Back, pressed: down a pace; held, it pulls up, and at a stand it backs */
    if (f > 0.5 && this.was <= 0.5 && this.gear < 3) this.gear++;
    if (f < -0.5 && this.was >= -0.5 && this.gear > 0) this.gear--;
    this.backT = f < -0.5 ? this.backT + dt : 0; if (this.backT > 0.4) this.gear = 0;
    this.was = f;
    const no = this.grounded && this.ahead();
    if (no && this.v > 0.05) { this.gear = 0; if (this.v > 1 && G.t - (this.refused || -9) > 1.5) { this.snort(); this.refused = G.t; G.emit('refused', this); } }
    /* the gallop: asked for with sprint, kept while there is wind */
    const ask = ctl && I.down('sprint') && this.gear >= 1 && !this.blown && this.cap >= 4 && !no;
    let want = PACE[Math.min(this.gear, this.cap)]; if (ask) want = RIDE.gallop;
    if (this.road && want >= RIDE.canter) want *= RIDE.road;
    if (no) want = Math.min(want, 0);
    if (this.gear === 0 && this.backT > 0.4 && this.v < 0.3) want = -1.1;
    if (this.grounded) this.v = damp(this.v, want, want > this.v ? (this.v > 7 ? 0.8 : 1.4) : this.backT > 0 || no ? 3.6 : 1.7, dt);
    if (Math.abs(this.v) < 0.03 && want === 0) this.v = 0;
    /* its wind */
    const fast = this.v > RIDE.canter * RIDE.road + 1;
    if (fast) { this.wind = Math.max(0, this.wind - dt / RIDE.wind); if (this.wind <= 0) { this.blown = true; this.snort(); } }
    else if (this.v < 2.5) this.wind = Math.min(1, this.wind + RIDE.back[0] * dt); else if (this.v < 5.2) this.wind = Math.min(1, this.wind + RIDE.back[1] * dt);
    if (this.blown && this.wind >= RIDE.blown) this.blown = false;
    /* turning: on the spot at a stand, a wide arc at speed */
    const rate = 0.45 + 1.85 / (1 + (this.v / 3.2) ** 2);
    this.turn = damp(this.turn, -side * rate, 6, dt); this.yaw += this.turn * dt;
    /* the jump */
    if (ctl && this.grounded && this.wet < 0.35 && !no && I.buffered('jump', 0.15)) { this.vel.y = RIDE.jump; this.grounded = false; this.airT = 0; if (this.v < 3) this.v = 3; say('jump', this.pos, 0.8); G.emit('horseJumped', this); }
    /* what it cannot pass stops it: it stands at it, and blows if it came on fast */
    if (this.go(dt) && this.v > 1.2) { if (this.v > 4) this.snort(); this.v = Math.min(this.v, 0.5); this.gear = 0; if (G.t - (this.refused || -9) > 1.5) { this.refused = G.t; G.emit('refused', this); } }
    this.rest = 0; this.pose(dt);
  }
  /* by itself: it stands where it was left; called, it comes; after a fall, it runs on and stands */
  alone(dt, p) {
    this.snortT -= dt; this.gear = 0;
    const d = p ? this.dist(p) : 1e9, up = p && !p.dead && Math.abs(p.pos.y - this.pos.y) < 4;
    this.wind = Math.min(1, this.wind + RIDE.back[0] * dt); if (this.wind >= RIDE.blown) this.blown = false;
    let want = 0, yawTo = this.yaw;
    if (this.state === 'come' && up) { if (d < RIDE.come) { this.state = 'stand'; this.to = null; } else this.to = [p.pos.x, p.pos.z, d > 14 ? RIDE.canter : d > 6 ? RIDE.trot : RIDE.walk]; }
    else if (this.state === 'come') { this.state = 'stand'; this.to = null; }
    if (this.to) {
      const dx = this.to[0] - this.pos.x, dz = this.to[1] - this.pos.z, l = Math.hypot(dx, dz);
      if (l < 0.8 + this.v * 0.3) { this.to = null; this.state = 'stand'; }
      else { yawTo = Math.atan2(-dx, -dz); const off = Math.abs(angDelta(this.yaw, yawTo)); this.ahead(); want = Math.min(this.to[2], PACE[Math.max(1, this.cap)]) * sat(1.25 - off * 0.9); }
    }
    const y0 = this.yaw; this.yaw = dampAngle(this.yaw, yawTo, this.v > 5 ? 1.8 : 2.6, dt); this.turn = dt > 0 ? angDelta(y0, this.yaw) / dt : 0;
    if (this.grounded) this.v = damp(this.v, want, want > this.v ? 1.8 : 2.6, dt); if (this.v < 0.03 && !want) this.v = 0;
    if (this.go(dt) && this.to) { this.stuck += dt; if (this.stuck > 1.5) { this.to = null; this.state = 'stand'; this.stuck = 0; } } else this.stuck = Math.max(0, this.stuck - dt);
    /* someone walks into it: they are put off it, fore and aft, and it does not give way */
    if (up && d < 2.2 && p.mode !== 'roll' && p.mode !== 'ride') for (const o of [-0.62, 0, 0.62]) { const cx = this.pos.x - Math.sin(this.yaw) * o * this.size, cz = this.pos.z - Math.cos(this.yaw) * o * this.size, ax = p.pos.x - cx, az = p.pos.z - cz, l = Math.hypot(ax, az), min = 0.42 * this.size + (p.radius || 0.35); if (l < min && l > 1e-4) { p.pos.x += ax / l * (min - l); p.pos.z += az / l * (min - l); } }
    this.restT -= dt; if (this.restT <= 0) { this.restT = 9 + Math.random() * 14; this.rest = this.v > 0 ? 0 : Math.random() < 0.6 ? (Math.random() < 0.5 ? 1 : -1) : 0; } if (this.v > 0) this.rest = 0;
    this.pose(dt, up && d < 12 && !this.to ? p.pos : null, this.state === 'come');
  }
  /* held still while someone gets up or down */
  held(dt) { this.v = damp(this.v, 0, 6, dt); this.turn = 0; this.vel.x = 0; this.vel.z = 0; this.physics(dt); this.rest = 0; this.pose(dt); }
}

// ---- the rider and the rules
export const Ride = {
  mount: null, have: null, phase: null, t: 0, k: 0, side: -1, from: null, hurtAt: -9, hurtBy: null, askDown: false, look: 0, bar: null, whinny: -1,
  /* a horse to try, on a link: made where the link says, and taken away when the link is left */
  sync() {
    const want = G.started && G.zone === 'deepwood' && !G.opening ? flag('ride') || null : null;
    /* another game under it (a jump-in begun, a save loaded): the horse is put away and stands on its row again, and whoever was on it is left where that game put them */
    if (want !== this.have || S.w !== this.w) {
      this.w = S.w;
      if (this.mount) { if (this.phase) this.free(); this.mount.root.parent?.remove(this.mount.root); this.mount = null; }
      this.have = want; const at = want && RIDE_AT[want];
      if (at) { this.mount = new Mount({ id: 'ride:' + want, zone: 'deepwood', x: at[0], z: at[1], yaw: at[2], coat: at[3] || 'bay' }); G.scene.add(this.mount.root); }
    }
    if (this.mount) this.mount.root.visible = G.zone === this.mount.zone;
  },
  /* what interact would do now, for the prompt (game/play.js): `{ label, go }`, or null */
  prompt() {
    const m = this.mount, p = G.player; if (!m || !G.started || G.paused || !G.control || G.panelOpen || p.dead || p.zone !== m.zone) return null;
    if (this.phase === 'on') return { type: 'ride', label: m.v > 1.2 || !m.grounded ? 'Rein in' : 'Get down', go: () => { this.askDown = true; } };
    if (this.phase || p.mode !== 'move' || !p.grounded || p.down || m.state !== 'stand' || !m.grounded || Math.abs(m.v) > 0.3) return null;
    if (Math.abs(p.pos.y - m.pos.y) > 1.2 || m.dist(p) > RIDE.reach) return null;
    return { type: 'ride', label: 'Mount', go: () => this.up() };
  },
  /* up, from the side you stand on */
  up() {
    const m = this.mount, p = G.player; if (!m || this.phase) return;
    const rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw); this.side = (p.pos.x - m.pos.x) * rx + (p.pos.z - m.pos.z) * rz >= 0 ? 1 : -1;
    this.phase = 'up'; this.t = 0; this.k = 0; this.from = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }; this.askDown = false; m.state = 'ridden'; m.to = null; m.gear = 0;
    p.mode = 'ride'; p.act = null; p.block = false; p.armed = false; p.keepOut = false; p.target = null; p.sneak = false; p.vel.set(0, 0, 0); p.settle = settle; p.pose = hands;
    say('equip', p.pos, 0.5); G.emit('mounted', m);
  },
  /* where you would stand on that side of it, or null if nothing can stand there */
  beside(side) {
    const m = this.mount, z = Zones[m.zone], rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw), fx = m.fx, fz = m.fz;
    const at = side ? [m.pos.x + rx * side * RIDE.beside * m.size + fx * 0.1, m.pos.z + rz * side * RIDE.beside * m.size + fz * 0.1] : [m.pos.x - fx * 1.9, m.pos.z - fz * 1.9];
    const y = z.groundAt(at[0], at[1], m.pos.y + 1.2); if (Math.abs(y - m.pos.y) > 0.9 || z.blocked(at[0], y + 0.9, at[1], 0.3)) return null;
    if (z.open && waterAt(at[0], at[1]) - y > 1.1) return null;
    return { x: at[0], y, z: at[1] };
  },
  down() {
    const m = this.mount; if (this.phase !== 'on') return false;
    /* the near side first, then the off side */
    for (const s of [-1, 1]) if (this.beside(s)) { this.side = s; this.phase = 'down'; this.t = 0; say('equip', m.pos, 0.5); return true; }
    this.off(); return true;
  },
  /* off it at once, wherever there is room: thrown, dead, taken, or with no side clear */
  off() {
    const m = this.mount, p = G.player; if (!this.phase) return;
    const at = (this.phase !== 'on' && this.beside(this.side)) || this.beside(-1) || this.beside(1) || this.beside(0) || { x: m.pos.x, y: m.pos.y, z: m.pos.z };
    p.pos.set(at.x, at.y, at.z); this.free();
  },
  free() {
    const m = this.mount, p = G.player; this.phase = null; this.k = 0; this.askDown = false; p.settle = null; p.pose = null; p.riding = null;
    if (p.mode === 'ride') { p.mode = 'move'; p.grounded = true; p.airT = 0; p.vel.set(0, 0, 0); }
    if (m.state === 'ridden') m.state = 'stand'; m.gear = 0; G.emit('dismounted', m);
  },
  /* thrown: off its back the way it was going, and it runs on */
  thrown(by) {
    const m = this.mount, p = G.player; if (this.phase !== 'on') return;
    const vx = m.fx * m.v, vz = m.fz * m.v;
    p.pos.set(m.pos.x, m.pos.y + 1.1 * m.size, m.pos.z); this.free(); p.grounded = false; p.airT = 0;
    if (take(p, m, 'held')) fling(p, m, vx * 0.3, 4.6, vz * 0.3);
    m.state = 'bolt'; m.to = [m.pos.x + m.fx * RIDE.away, m.pos.z + m.fz * RIDE.away, RIDE.canter]; m.snort(); G.emit('unhorsed', m, by);
  },
  whistle() {
    const m = this.mount, p = G.player; say('ride_whistle', p.pos, 0.8);
    if (m.state !== 'ridden') { m.state = 'come'; m.stuck = 0; this.whinny = G.t + 0.7; } G.emit('whistled', m);
  },
  /* each frame, before the bodies are stepped (main.js) */
  update(dt) {
    this.sync(); const m = this.mount, p = G.player; if (!m) { this.show(null); return; }
    if (m.zone !== G.zone) { if (this.phase) this.off(); this.show(null); return; }
    const I = Input, ctl = G.control && !G.paused && !p.dead;
    if (this.whinny > 0 && G.t >= this.whinny) { this.whinny = -1; say('horse_whinny', m.pos, 0.8); }
    if (!this.phase) {
      if (ctl && p.mode === 'move' && !p.spell && I.pressed('spell')) this.whistle();
      m.alone(dt, G.started ? p : null); this.show(null); return;
    }
    /* whatever takes you off your feet takes you off its back */
    if (p.dead || p.down || p.zone !== m.zone || (p.mode !== 'ride' && p.mode !== 'hurt' && p.mode !== 'stagger')) { this.off(); m.alone(dt, p); this.show(null); return; }
    p.mode = 'ride'; p.act = null; p.block = false; p.armed = false; p.keepOut = false; p.target = null; p.sneak = false; I.clear('lock');
    if (this.phase === 'up') {
      this.t += dt; m.held(dt); this.k = clamp((this.t - RIDE.to) / RIDE.up, 0, 1);
      if (this.k >= 1) this.phase = 'on';
    } else if (this.phase === 'down') {
      this.t += dt; m.held(dt); this.k = 1 - clamp(this.t / RIDE.down, 0, 1);
      if (this.k <= 0) { const at = this.beside(this.side) || { x: m.pos.x, y: m.pos.y, z: m.pos.z }; p.pos.set(at.x, at.y, at.z); p.yaw = m.yaw; this.free(); m.alone(0, p); this.show(null); return; }
    } else {
      /* a blow that landed at a gallop */
      if (this.hurtAt === G.frame - 1 || this.hurtAt === G.frame) { this.hurtAt = -9; if (m.v > RIDE.canter * RIDE.road + 1) { this.thrown(this.hurtBy); m.alone(dt, p); this.show(null); return; } }
      m.ridden(dt, ctl);
      if (this.askDown) { if (m.v > 1.2 || !m.grounded) m.gear = 0; else { this.askDown = false; this.down(); } if (m.gear > 0) this.askDown = false; }
    }
    if (!this.phase) return;
    /* where the body is, for everything that asks: under the saddle, or on its way there */
    const k = this.k, e = smooth(0.4, 0.95, k), b = this.phase === 'on' ? null : this.beside(this.side) || this.from, a = this.phase === 'up' && this.from ? clamp(this.t / RIDE.to, 0, 1) : 1;
    if (b) { const sx = lerp(this.phase === 'up' ? lerp(this.from.x, b.x, a) : b.x, m.pos.x, e), sz = lerp(this.phase === 'up' ? lerp(this.from.z, b.z, a) : b.z, m.pos.z, e); p.pos.set(sx, lerp(b.y, m.pos.y, e), sz); this.b = b; }
    else { p.pos.copy(m.pos); this.b = null; }
    p.yaw = this.phase === 'up' && a < 1 ? dampAngle(p.yaw, m.yaw, 14, dt) : m.yaw; p.vel.set(0, 0, 0); p.zone = m.zone;
    /* the camera: further off and higher with speed, and it comes round behind the horse when the view is left alone */
    this.look = Math.abs(I.lookX) + Math.abs(I.padLook[0]) > 0.01 ? 1.6 : Math.max(0, this.look - dt);
    const sp = sat(Math.abs(m.v) / RIDE.gallop), r = p.riding || (p.riding = { k: 0, lift: 0, yaw: 0, follow: 0, clear: (pos) => clearOf(m, pos) });
    r.k = damp(r.k, sp * smooth(0.5, 1, k), 3, dt); r.lift = 0.72 * m.size * smooth(0.15, 0.7, k); r.yaw = m.yaw; r.follow = this.look <= 0 && Math.abs(m.v) > 1 ? 1.1 + 1.6 * sp : 0; r.pace = NAMES[this.phase === 'on' ? (m.v > RIDE.canter * RIDE.road + 1 ? 4 : Math.min(m.gear, m.cap)) : 0];
    this.show(m);
  },
  /* the wind's bar, while mounted */
  show(m) {
    const h = G.hud && G.hud.root; if (!h) return;
    if (!this.bar) { if (!m) return; const d = this.bar = document.createElement('div'); d.className = 'ride-wind'; d.style.cssText = 'position:absolute;left:50%;bottom:92px;width:132px;height:7px;margin-left:-66px;background:rgba(20,14,8,.55);border:1px solid rgba(196,170,120,.55);border-radius:4px;opacity:0;transition:opacity .4s;pointer-events:none'; d.innerHTML = '<i style="display:block;height:100%;width:100%;background:#cdbb8a;border-radius:3px"></i><span style="position:absolute;left:0;right:0;top:-19px;text-align:center;font:13px/1 Georgia,serif;color:#e9e2d0;text-shadow:0 1px 2px #000;letter-spacing:.06em"></span>'; h.appendChild(d); this.fill = d.firstChild; this.word = d.lastChild; }
    const on = !!m && this.phase === 'on'; this.bar.style.opacity = on ? '1' : '0'; if (!on) return;
    const w = Math.round(m.wind * 100), name = G.player.riding ? G.player.riding.pace : ''; if (w !== this._w) { this._w = w; this.fill.style.width = w + '%'; this.fill.style.background = m.blown ? '#a8553a' : '#cdbb8a'; }
    if (name !== this._n) { this._n = name; this.word.textContent = name; }
  },
};
G.ride = Ride;
/* a blow that lands on the rider is weighed as the next frame begins: the resolver has not finished with the body yet */
G.on('hit', (att, tgt) => { if (Ride.phase === 'on' && tgt === G.player) { Ride.hurtAt = G.frame; Ride.hurtBy = att; } });

// ---- the rider's body. `settle` is called by the player's own update after its animator and before its cloak is
// stepped (actors/player.js): the body is put in the saddle, or on its way up to it or down from it
const SIT = { thigh: [0.6, 0.5], shin: [-0.85, -0.44], foot: [0.2, 0] };
function settle(rig, dt) {
  const R = Ride, m = R.mount, p = G.player; if (!m || !R.phase) return;
  const b = rig.bones, hr = m.rig.root, o = m.anim.o, k = R.k, e1 = smooth(0.4, 0.95, k), e2 = smooth(0.1, 0.68, k), ps = p.scale || 1, hs = m.size;
  /* seated: on the horse's own frame, under the seat, and turned as it is turned */
  hr.updateMatrixWorld(true); _a.set(0, o.bob, RIDE.seat.z); hr.localToWorld(_a);
  /* a trot is risen to, a gallop is stood over, a canter is sat */
  const post = (0.5 - 0.5 * Math.cos(o.p2 * 2 + 0.5)) * 0.07 * o.tr + 0.075 * o.ga + Math.max(0, -Math.sin(o.p2 - 2.2)) * 0.02 * o.ca * (1 - o.ga);
  const seatY = (RIDE.seat.y * hs + post) / ps, over = Math.sin(Math.PI * smooth(0.3, 0.98, k)) * (R.phase === 'on' ? 0 : 1);
  if (e1 < 1) { rig.root.position.lerp(_a, e1); rig.root.quaternion.slerp(hr.quaternion, e1); } else { rig.root.position.copy(_a); rig.root.quaternion.copy(hr.quaternion); }
  b.hips.position.y = lerp(b.hips.position.y, seatY, e2) + over * 0.16; b.hips.position.x *= 1 - e2; b.hips.position.z = lerp(b.hips.position.z, 0, e2);
  /* the legs: round the barrel, knees forward, heels down; and getting up, the leg on the horse's side is swung over */
  for (const [th, sh, ft, s] of [[b.thighR, b.shinR, b.footR, 1], [b.thighL, b.shinL, b.footL, -1]]) {
    const sw = s === -R.side ? over : 0, grip = Math.sin(o.p2 * 2) * 0.03 * o.tr;
    th.quaternion.slerp(_q.setFromEuler(_e.set(SIT.thigh[0] - sw * 0.9 - 0.12 * o.ga + grip, 0, s * (SIT.thigh[1] + sw * 0.95))), e2);
    sh.quaternion.slerp(_q.setFromEuler(_e.set(SIT.shin[0] + sw * 0.5 - 0.25 * o.ga, 0, s * SIT.shin[1])), e2);
    ft.quaternion.slerp(_q.setFromEuler(_e.set(SIT.foot[0] + 0.1 * o.ga, 0, 0)), e2);
  }
  /* the back: with the horse at a walk, forward at a trot, over its neck at a gallop; and it gives against the rock of a canter */
  const lean = 0.07 * o.tr + 0.1 * o.ca + 0.42 * o.ga + over * 0.3;
  b.spine.rotation.x += (-lean * 0.55 - o.rock * 0.6) * e2; b.chest.rotation.x += (-lean * 0.45) * e2; b.neck.rotation.x += lean * 0.55 * e2; b.spine.rotation.z += Math.sin(o.p2) * 0.03 * o.w * e2;
}
/* the hands (the animator's `gesture`, in the standing body's own places): on the reins before the pommel, forward up
   the neck at a gallop; getting up or down, on the saddle */
function hands(P) {
  const R = Ride, m = R.mount; if (!m || !R.phase) return; const o = m.anim.o, k = R.k, e = smooth(0.55, 1, k), g = o.ga, give = Math.sin(o.p2 * 2) * 0.012 * (o.w + o.tr) + Math.sin(o.p2 - 0.9) * 0.03 * o.ca;
  const hx = -R.side * 0.5 * (1 - e), up = (RIDE.seat.y * m.size - 0.98) * smooth(0.1, 0.68, k), hy = 1.46 - up;   /* the saddle stays where it is as the body rises to it */
  P.rw = 1; P.lw = 1;
  P.rh.set(lerp(hx + 0.02, 0.1, e), lerp(hy, 1.09 - 0.03 * g, e), lerp(-0.32, -0.34 - 0.13 * g + give, e));
  P.lh.set(lerp(hx - 0.02, -0.1, e), lerp(hy, 1.09 - 0.03 * g, e), lerp(0.12, -0.34 - 0.13 * g + give, e));
  P.rd.set(0, 0.2, -1);
}
/* the camera is kept out of the horse's head and neck: put outside a ball about each (actors/player.js, Cam) */
function clearOf(m, pos) {
  for (const [bone, r] of [['head', 0.62], ['neck2', 0.6], ['neck1', 0.6]]) { _b.setFromMatrixPosition(m.rig.bones[bone].matrixWorld); const dx = pos.x - _b.x, dy = pos.y - _b.y, dz = pos.z - _b.z, l = Math.hypot(dx, dy, dz); if (l < r) { const s = l > 1e-3 ? r / l : 0; if (s) { pos.x = _b.x + dx * s; pos.y = _b.y + dy * s; pos.z = _b.z + dz * s; } else pos.y = _b.y + r; } }
}
