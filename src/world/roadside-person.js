/* global THREE */
// Somebody met on a road, as a body and no more (Session 3900; world/roadside.js): a person drawn and moved, whom whoever builds them walks about by hand. Not a
// `Folk`: they have no talk and no day of the world's, stand in none of its lists, and nothing can hurt them. They are heard as people are (`G.wayfarers`,
// game/voices.js), and nobody walks through them.
//   go(x, z, pace, dt)   a step that way; true once there
//   face(yaw, dt)        turned so
//   update(dt, d)        drawn, `d` metres from the player. `pose` is what the hands do (a function (P, t), or null), `rest` what is sat on, `look` where the eyes are
import { G } from '../game/ctx.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { dampAngle, rng } from '../core/util.js';

G.wayfarers = [];
export class Wayfarer {
  constructor(K, id, look, { scale = 1, child = false, she = false, x = 0, z = 0, yaw = 0, wide = 0.6 } = {}) {
    this.id = 'way:' + id; this.zone = K.zone; this.K = K; this.child = child; this.she = she; this.pos = new THREE.Vector3(x, K.y(x, z), z); this.yaw = yaw; this.scale = scale; this.on = true; this.wide = wide; this.does = null; this.turn = null;
    this.pose = null; this.rest = null; this.look = null; this.lift = 0; this.t = 0; this.vx = this.vz = 0; this.rig = person(look); this.anim = new HumanAnim(this.rig, { scale, r: rng('walk:road:' + id) }); G.scene.add(this.rig.root); this.rig.root.visible = false; G.wayfarers.push(this);
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null };
  }
  put(x, z, yaw = this.yaw) { this.pos.x = x; this.pos.z = z; this.yaw = yaw; this.vx = this.vz = 0; this.fresh = true; }
  go(x, z, pace, dt, turn = true) {
    const dx = x - this.pos.x, dz = z - this.pos.z, l = Math.hypot(dx, dz); if (l < 0.07 || dt <= 0) return l < 0.07;
    const v = Math.min(pace, l / dt); this.vx = dx / l * v; this.vz = dz / l * v; this.pos.x += this.vx * dt; this.pos.z += this.vz * dt; if (turn) this.face(Math.atan2(-dx, -dz), dt, 9); return l - v * dt < 0.07;
  }
  face(yaw, dt, k = 5) { this.yaw = dampAngle(this.yaw, yaw, k, dt); }
  at(x, z, dt, k = 5) { this.face(Math.atan2(-(x - this.pos.x), -(z - this.pos.z)), dt, k); }
  update(dt, d) {
    const on = this.on && d < 130, p = G.player, s = this.st; this.rig.root.visible = on; if (!on) return; this.t += dt;
    if (!this.fixed) this.pos.y = this.K.Z.groundAt(this.pos.x, this.pos.z, this.K.y(this.pos.x, this.pos.z) + 0.7) + this.lift;
    if (this.wide) { const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, l = Math.hypot(dx, dz); if (l < this.wide && !p.dead && p.mode !== 'rest' && Math.abs(p.pos.y - this.pos.y) < 1.6) { const k = (this.wide - l) / (l || 1); p.pos.x += dx * k; p.pos.z += dz * k; } }
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vx; s.vz = this.vz; s.gesture = this.pose; s.rest = this.rest; s.look = this.look; this.anim.update(dt, s); this.vx = this.vz = 0;
  }
}
