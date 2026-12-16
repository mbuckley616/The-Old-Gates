/* global THREE */
// Anything with a body that can strike and be struck: where it stands, how it moves over the land, the move it is in.
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';
import { clamp, damp } from '../core/util.js';

const V3 = THREE.Vector3;
const _p = new V3();
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));
/* How long a blow turned by a perfect parry leaves its owner open to the answer (Michael's B of 10 Dec 2026, "The
   riposte at once"; the length is the old rule's, which his answer on the deflect quoted). Until then the answer
   waited for the footing to break, which took a second parry */
export const OPEN = 0.8;

export class Actor {
  constructor(o) {
    this.id = o.id; this.kind = o.kind || 'human'; this.team = o.team || 'folk'; this.name = o.name || ''; this.zone = o.zone || 'vale';
    this.pos = new V3(o.x, 0, o.z); this.pos.y = o.y !== undefined ? o.y : Zones[this.zone].groundAt(o.x, o.z, 1e9);
    this.vel = new V3(); this.yaw = o.yaw || 0; this.radius = o.radius || 0.36; this.height = o.height || 1.8; this.mass = o.mass || 1;
    this.hpMax = this.hp = o.hp || 50; this.postMax = o.posture || 40; this.post = 0; this.postT = -9;
    this.power = o.power || 10; this.armor = o.armor || 0; this.poise = o.poise || 0;
    this.mode = 'move'; this.u = 0; this.mt = 0; this.grounded = true; this.airT = 0; this.dead = false; this.iframe = false; this.block = false; this.parryT = -9; this.openT = -9; this.reelT = -9;
    this.armed = false; this.act = null; this.swingN = 0; this.flash = 0; this.wet = 0; this.fallDir = 1; this.steep = false; this.scale = o.scale || 1; this.sink = 0;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 };
  }
  get fx() { return -Math.sin(this.yaw); }
  get fz() { return -Math.cos(this.yaw); }
  dist(o) { return Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  yawTo(o) { return yawTo(this.pos.x, this.pos.z, o.pos.x, o.pos.z); }
  centre(out) { return out.set(this.pos.x, this.pos.y + this.height * 0.6, this.pos.z); }

  physics(dt) {
    const z = Zones[this.zone], p = this.pos, ox = p.x, oz = p.z;
    const mx = this.vel.x * dt, mz = this.vel.z * dt, d = Math.hypot(mx, mz);
    if (d > 1e-6) {
      p.x += mx; p.z += mz;
      // the land may be too steep to climb: slide along it
      if (this.grounded && z.land) {
        const g0 = z.ground(ox, oz), lim = 1.35 * d + 0.01;
        if (z.ground(p.x, p.z) - g0 > lim) {
          if (z.ground(p.x, oz) - g0 <= lim) p.z = oz; else if (z.ground(ox, p.z) - g0 <= lim) p.x = ox; else { p.x = ox; p.z = oz; }
        }
      }
      // and in the air a rise taller than a step is a wall: a body cannot fly into a cliff and be stood on top of it
      if (!this.grounded && z.land) {
        const lim = p.y + 0.6;
        if (z.ground(p.x, p.z) > lim) { if (z.ground(p.x, oz) <= lim) p.z = oz; else if (z.ground(ox, p.z) <= lim) p.x = ox; else { p.x = ox; p.z = oz; } }
      }
    }
    z.resolve(p, this.radius, p.y, this.height);
    p.x = clamp(p.x, -1016, 1016); p.z = clamp(p.z, -1016, 1016);
    /* in a place cut out of rock (the crypt) a body shoved into a wall, by another body or a blow, is put back where it
       last stood clear: its ground there would be the rock's top, forty metres up */
    if (z.solid !== undefined) { if (z.ground(p.x, p.z) >= z.solid) { if (this.clearAt && this.clearAt.zone === z) { p.x = this.clearAt.x; p.z = this.clearAt.z; } } else { const c = this.clearAt || (this.clearAt = {}); c.x = p.x; c.z = p.z; c.zone = z; } }
    // deep water bears a body up at the chest: nobody sinks, and nobody falls through it
    let g = z.groundAt(p.x, p.z, p.y); if (z === Zones.vale && g < -1.25) g = -1.25;
    if (this.grounded) {
      if (g < p.y - 0.6) { this.grounded = false; this.airT = 0; } else { p.y = damp(p.y, g, 40, dt); if (Math.abs(p.y - g) < 0.002 || p.y < g) p.y = g; }
      this.vel.y = 0;
    }
    if (!this.grounded) {
      this.airT += dt; this.vel.y -= 24 * dt;
      // a glider's fall is braked to its sink, and held there (actors/player.js)
      if (this.sink > 0 && this.vel.y < -this.sink) this.vel.y = Math.min(-this.sink, this.vel.y + 60 * dt);
      p.y += this.vel.y * dt;
      if (p.y <= g && this.vel.y <= 0) { const sp = -this.vel.y; p.y = g; this.grounded = true; this.vel.y = 0; this.onLand(sp); }
    }
    this.wet = z === Zones.vale && p.y < 0 ? -p.y : 0;
    if (this.wet > 1.25) { p.y = -1.25; this.wet = 1.25; }
  }
  onLand() {}

  startMove(def, o) {
    this.act = { def, t: 0, hit: new Set(), n: ++this.swingN, keys: def.keys, two: def.two, left: def.left, swing: false, charge: 1, held: 0, lungeK: 1, pb: new V3(), pt: new V3(), has: false, rate: 1, sfx: false };
    if (o) Object.assign(this.act, o);
    return this.act;
  }
  // advance the move in hand: its lunge, its sound. False once it has ended.
  runMove(dt) {
    const a = this.act, d = a.def;
    a.t += dt * a.rate;
    a.swing = !d.noHit && a.t > d.hit[0] - 0.05 && a.t < d.hit[1] + 0.06;
    let sp = 0;
    if (d.lunge && a.t >= d.lunge[0] && a.t < d.lunge[1]) sp = d.lunge[2] * a.lungeK * this.scale / (d.lunge[1] - d.lunge[0]);
    this.vel.x = damp(this.vel.x, this.fx * sp, 28, dt); this.vel.z = damp(this.vel.z, this.fz * sp, 28, dt);
    if (!d.noHit && !a.sfx && a.t >= d.hit[0] - 0.04) { a.sfx = true; say(d.sfx, this.pos); }
    if (a.t >= d.dur) { this.act = null; return false; }
    return true;
  }
  hitting() { const a = this.act; return a && !a.def.noHit && a.t >= a.def.hit[0] && a.t <= a.def.hit[1]; }

  // what a blow does to this body; the resolver in combat.js calls these
  onHurt(from, def, kx, kz) {
    if (this.anim && this.anim.flinch) this.anim.flinch(kx, kz, def.big ? 1.7 : 1);
    this.flash = 1;
    if (this.act && this.act.def.armor && !def.crit) return;
    if (this.poise > 0 && !def.big && !def.crit) return;
    this.act = null; this.block = false; this.mode = 'hurt'; this.mt = def.big ? 0.55 : 0.32;
    const k = (def.big ? 5.5 : 3) / this.mass; this.vel.x = kx * k; this.vel.z = kz * k;
  }
  onStagger(dur = 2) { this.act = null; this.block = false; this.mode = 'stagger'; this.mt = dur; this.post = 0; this.flash = 1; say('stagger', this.pos); G.emit('stagger', this); }
  onParried(by) {
    this.act = null; this.post += this.postMax * 0.6; this.postT = G.t; this.openT = G.t + OPEN; this.riposted = false;
    /* and it is seen to be open: knocked back from the one who turned it, and (a body with hands, actors/anim.js) its
       weapon thrown wide for as long as the answer may be taken. `reelT` is the look of it only; `openT` is the rule */
    this.reelT = G.t + OPEN; if (by && this.anim && this.anim.flinch) { const dx = this.pos.x - by.pos.x, dz = this.pos.z - by.pos.z, l = Math.hypot(dx, dz) || 1; this.anim.flinch(dx / l, dz / l, 0.9); }
    if (this.post >= this.postMax) this.onStagger(2.4);
    else { this.mode = 'hurt'; this.mt = 0.95; if (this.anim && this.anim.flinch) this.anim.flinch(-this.fx, -this.fz, 2); this.vel.x = -this.fx * 3 / this.mass; this.vel.z = -this.fz * 3 / this.mass; }
  }
  onDie(from, kx, kz) {
    this.dead = true; this.mode = 'dead'; this.u = 0; this.act = null; this.block = false; this.iframe = false; this.hp = 0;
    this.fallDir = this.fx * kx + this.fz * kz < 0 ? 1 : -1;
    this.vel.x = kx * 2.5; this.vel.z = kz * 2.5;
    G.emit('death', this, from);
  }
  tickBody(dt) {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7);
    if (this.rig && this.rig.mesh.material.userData.flash) this.rig.mesh.material.userData.flash.value = this.flash * 0.75;
    if (this.post > 0 && G.t - this.postT > 3 && this.mode !== 'stagger') this.post = Math.max(0, this.post - 14 * dt);
  }
  headPos(out) { if (this.anim && this.anim.head) return this.anim.head(out); return out.set(this.pos.x, this.pos.y + this.height * 0.92, this.pos.z); }
  dispose() { if (this.rig) { this.rig.root.parent?.remove(this.rig.root); this.rig.mesh.geometry.dispose(); this.rig.mesh.material.dispose(); } }
}
export { _p };
