/* global THREE */
// One who fights beside you (backlog 4.8). A test, and a stand-in: Michael, 21 Dec 2026, "Yes, build the test
// companion", after "don't know how companions will feel in combat yet, which makes me uncertain about companions in
// general." So this is a soldier with no name, no word to say and no place in the story, there to be fought beside
// and judged. He is a foe's body and a foe's mind turned round (actors/foes.js): the same closing, waiting, winding
// up and guarding, at whatever fights you. What is his own is here: whom he goes for, how he keeps at your side, how
// he is set beside you again when you have left him behind (his word on the glide and the great jump: "we can just
// teleport / reappear them as needed"), and what falling is for him (his 11A: down until the fight is over).
import { G, say } from '../game/ctx.js';
import { Foe } from './foes.js';
import { steepAt } from './actor.js';
import { Zones } from '../world/collide.js';
import { S } from '../game/state.js';
import { clamp, damp, dampAngle } from '../core/util.js';

const _v = new THREE.Vector3();
/* Every number a first guess. He walks when you are within `near` and comes on again past `far`, runs flat out past
   `run`, and keeps `side` metres off your shoulder, not your back: the camera stands there. He fights what is
   fighting within `reach` of you. He is set beside you again when you are `lost` metres off, when you come down
   `land` metres from him after `air` seconds off the ground, or when he has made no ground toward you for `stall`
   seconds. Down, he gets up `rise` seconds after the last enemy has stopped fighting, with `back` of his health,
   and out of a fight he mends `mend` of it a second */
export const ALLY = { near: 2.4, far: 3.8, run: 9, side: 1.7, reach: 26, lost: 45, land: 9, air: 1, stall: 4, rise: 2.5, back: 0.5, mend: 0.06, pace: 1.3 };
/* where he is set down: so many metres from you, at such an angle off the line straight back from the camera, the
   first that is fit to stand on. Behind the camera first, so that he is seen to run up and not to arrive */
const SPOTS = [[8, 0.35], [8, -0.35], [9, 0.75], [9, -0.75], [6.5, 1.2], [6.5, -1.2], [3, 1.57], [3, -1.57], [1.4, 1.57], [1.4, -1.57]];
/* who may walk beside you, by the id kept in the save (`S.c.beside`): the row of KINDS it fights as, and how it is
   dressed and armed. Crown grey and a dull blue, so that he is never taken for one of the watchtower's men */
const WHO = {
  soldier: { kind: 'soldier', weapon: 'sword', shield: true, look: { skin: 0xc09474, hair: 0x3a2a1c, hairStyle: 'short', beard: 0x3a2a1c, tunic: 0x34465c, armour: 0x6c7279, sleeve: 0x5c6168, trousers: 0x2c3038, boots: 0x241a12, leather: 0x241a12, trim: 0x8a94a0, pauldron: 0x7d8288, bracer: 0x5d6168, greaves: 0x5d6168, helm: 'kettle', helmC: 0x6c7279, helmTrim: 0x4a4e55, metal: true } },
};

export class Ally extends Foe {
  constructor(o) {
    super({ ...o, team: 'ally' });
    this.who = o.who; this.going = false; this.sideOf = 1; this.fresh = true; this.air = 0; this.stall = 0; this.stallT = 0; this.from = { x: o.x, z: o.z }; this.quiet = 0; this.foe = null;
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
  /* whom he goes for: the nearest of those fighting within `reach` of you, and the one he has until another is nearer
     by two and a half metres. He begins nothing: what has not turned on you is left alone, and game always is */
  markOf() {
    const p = G.player; if (!p || p.dead || this.dead) return null;
    let best = null, bd = 1e9;
    for (const f of G.foes) {
      if (f.dead || f.gone || f.zone !== this.zone || f.ai !== 'fight' || f.k.prey || f.dist(p) > ALLY.reach) continue;
      const d = this.dist(f) - (f === this.foe ? 2.5 : 0); if (d < bd) { bd = d; best = f; }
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
  /* is this a place to be set down: ground near your own height, dry, level, clear of anything solid, and in your sight */
  fits(Z, x, z, p) {
    if (Math.abs(x) > 1000 || Math.abs(z) > 1000) return false;
    if (Z.solid !== undefined && Z.ground(x, z) >= Z.solid) return false;
    const g = Z.groundAt(x, z, p.pos.y + 1.5);
    if (Math.abs(g - p.pos.y) > 2.5 || (Z.open && g < 0.05)) return false;
    if (Z.land && Z.solid === undefined && steepAt(Z, x, z)) return false;
    if (Z.resolve(_v.set(x, g, z), this.radius, g, this.height)) return false;
    return Z.sight(p.pos.x, p.pos.y + 1.4, p.pos.z, x, g + 1.2, z);
  }
  /* set beside you, out of whatever he was doing */
  place(p) {
    const Z = Zones[G.zone], yaw = G.cam ? G.cam.yaw : p.yaw; let x = p.pos.x + Math.cos(p.yaw) * 1.2, z = p.pos.z - Math.sin(p.yaw) * 1.2;
    for (const [r, a] of SPOTS) { const qx = p.pos.x + Math.sin(yaw + a) * r, qz = p.pos.z + Math.cos(yaw + a) * r; if (this.fits(Z, qx, qz, p)) { x = qx; z = qz; break; } }
    this.zone = G.zone; this.pos.set(x, Z.groundAt(x, z, p.pos.y + 1.5), z); this.vel.set(0, 0, 0); this.yaw = this.yawTo(p); this.grounded = true; this.clearAt = null;
    this.release(); this.unbalk(); this.act = null; this.block = false; if (!this.dead) this.mode = 'move'; this.ai = 'idle'; this.cool = 0; this.off = false; this.lost = null; this.foe = null;
    this.fresh = false; this.going = false; this.air = 0; this.stall = 0; this.stallT = 0; this.from.x = x; this.from.z = z;
  }
  keepUp(dt, p) {
    const d = this.dist(p), was = this.air; this.air = p.grounded ? 0 : this.air + dt;
    /* stalled: a second in which he was coming to you from well off and made under a metre of ground */
    this.stallT += dt;
    if (this.stallT >= 1) { const made = Math.hypot(this.pos.x - this.from.x, this.pos.z - this.from.z); this.stall = this.going && this.ai === 'idle' && d > 7 && made < 0.8 ? this.stall + 1 : 0; this.stallT = 0; this.from.x = this.pos.x; this.from.z = this.pos.z; }
    if (this.fresh || this.zone !== G.zone || (p.grounded && d > ALLY.lost) || (p.grounded && was > ALLY.air && d > ALLY.land) || this.stall >= ALLY.stall) this.place(p);
  }
  /* with nothing to fight he keeps at your shoulder, at your pace */
  idle(dt) {
    const p = G.player, d = this.dist(p), k = this.k, rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    if (d > ALLY.far) this.going = true; else if (d < ALLY.near) this.going = false;
    if (!this.going) {
      this.sideOf = (this.pos.x - p.pos.x) * rx + (this.pos.z - p.pos.z) * rz < 0 ? -1 : 1;
      this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); this.yaw = dampAngle(this.yaw, p.yaw, 2.5, dt); return;
    }
    const sp = d > ALLY.run ? k.run : Math.max(k.walk, Math.min(k.run, Math.hypot(p.vel.x, p.vel.z) + (d - ALLY.near) * 0.9));
    this.steer(p.pos.x + rx * ALLY.side * this.sideOf, p.pos.z + rz * ALLY.side * this.sideOf, sp, dt);
  }
  /* down is on one knee and out of it: nothing goes for him, and he is up again when the fight is over */
  onDie(from, kx, kz) {
    this.release(); this.dead = true; this.mode = 'dead'; this.u = 0; this.act = null; this.block = false; this.iframe = false; this.hp = 0;
    this.vel.x = kx * 2; this.vel.z = kz * 2; this.ai = 'idle'; this.foe = null; this.quiet = 0; say('stagger', this.pos); G.emit('note', 'The soldier is down.');
  }
  down(dt, p) {
    this.rig.root.visible = this.zone === G.zone;
    this.u += dt; this.vel.x = damp(this.vel.x, 0, 5, dt); this.vel.z = damp(this.vel.z, 0, 5, dt); this.physics(dt); this.tickBody(dt); this.pose(dt, null);
    this.quiet = p.dead || G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === this.zone && f.dist(p) < 40) ? 0 : this.quiet + dt;
    if (this.quiet >= ALLY.rise) { this.dead = false; this.mode = 'move'; this.hp = this.hpMax * ALLY.back; this.post = 0; this.hpShown = G.t; G.emit('note', 'The soldier is on his feet.'); }
  }
  /* the one pose a body has for being out of a fight and not dead is the kneel a broken footing gives */
  pose(dt, tg) { const d = this.dead, m = this.mode; if (d) { this.dead = false; this.mode = 'stagger'; } super.pose(dt, tg); this.dead = d; this.mode = m; }
  update(dt) {
    const p = G.player; if (!p || G.opening) { this.rig.root.visible = false; return; }
    /* his post is wherever you are: a foe's leash is measured from its home, and so is his from you */
    this.home.x = p.pos.x; this.home.z = p.pos.z; this.home.yaw = p.yaw;
    this.keepUp(dt, p);
    if (this.dead) { this.down(dt, p); return; }
    /* a foe that gives a fight up walks home and mends there. He has no home to walk to: he is at your side again */
    if (this.ai === 'return') { this.ai = 'idle'; this.off = false; this.lost = null; this.woke = false; this.unbalk(); }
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
  else if (whole && G.ally) { const n = G.ally; n.dead = false; n.mode = 'move'; n.hp = n.hpMax; n.post = 0; n.fresh = true; }
}
export function wireAlly() { G.on('foes', (add) => { if (!add) syncAlly(true); }); G.on('beside', () => syncAlly()); }
