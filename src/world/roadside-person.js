/* global THREE */
// Somebody met on a road, as a body and no more (Session 3900; world/roadside.js): a person drawn and moved, whom whoever builds them walks about by hand. Not a
// `Folk`: they have no talk and no day of the world's, stand in none of its lists, and nothing can hurt them. They are heard as people are (`G.wayfarers`,
// game/voices.js), and nobody walks through them.
//   go(x, z, pace, dt)   a step that way; true once there
//   steer(x, z, pace, dt) kept at a place that moves: they gather way and lose it as legs do, and go along with it. `run` turns them the way they go (Session 3957: `go`
//                        stops within a hand of where it is sent, so one sent each frame to a place that had moved a little stopped and started eleven times a second)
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
    this.pose = null; this.rest = null; this.look = null; this.lift = 0; this.t = 0; this.vx = this.vz = this.ux = this.uz = 0; this.to = null; this.rig = person(look); this.anim = new HumanAnim(this.rig, { scale, r: rng('walk:road:' + id) }); G.scene.add(this.rig.root); this.rig.root.visible = false; G.wayfarers.push(this);
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null };
  }
  put(x, z, yaw = this.yaw) { this.pos.x = x; this.pos.z = z; this.yaw = yaw; this.vx = this.vz = this.ux = this.uz = 0; this.to = null; this.fresh = true; }
  go(x, z, pace, dt, turn = true) {
    const dx = x - this.pos.x, dz = z - this.pos.z, l = Math.hypot(dx, dz); if (l < 0.07 || dt <= 0) return l < 0.07;
    const v = Math.min(pace, l / dt); this.vx = dx / l * v; this.vz = dz / l * v; this.pos.x += this.vx * dt; this.pos.z += this.vz * dt; if (turn) this.face(Math.atan2(-dx, -dz), dt, 9); return l - v * dt < 0.07;
  }
  steer(x, z, pace, dt, { acc = 13, k = 5, run = 0 } = {}) {
    if (dt <= 0) return false; const q = this.to || (this.to = { x, z, vx: 0, vz: 0 }), gx = (x - q.x) / dt, gz = (z - q.z) / dt, jump = Math.hypot(gx, gz) > pace * 1.6, e = 1 - Math.exp(-9 * dt); if (!jump) { q.vx += (gx - q.vx) * e; q.vz += (gz - q.vz) * e; } q.x = x; q.z = z;
    const dx = x - this.pos.x, dz = z - this.pos.z, l = Math.hypot(dx, dz), near = l < 0.05 && Math.hypot(q.vx, q.vz) < 0.15; let wx = near ? 0 : dx * k + q.vx, wz = near ? 0 : dz * k + q.vz; const w = Math.hypot(wx, wz); if (w > pace) { wx *= pace / w; wz *= pace / w; }
    let ax = wx - this.ux, az = wz - this.uz; const a = Math.hypot(ax, az), m = acc * dt; if (a > m) { ax *= m / a; az *= m / a; } this.ux += ax; this.uz += az; this.pos.x += this.ux * dt; this.pos.z += this.uz * dt; this.vx = this.ux; this.vz = this.uz;
    const v = Math.hypot(this.ux, this.uz); if (run && v > run) this.face(Math.atan2(-this.ux, -this.uz), dt, 9); return l < 0.25 && v < 0.4;
  }
  get speed() { return Math.hypot(this.ux || 0, this.uz || 0); }
  face(yaw, dt, k = 5) { const d = dampAngle(this.yaw, yaw, k, dt) - this.yaw, m = 7.5 * dt; this.yaw += Math.max(-m, Math.min(m, d)); }   /* (no faster than one can turn on their feet) */
  at(x, z, dt, k = 5) { this.face(Math.atan2(-(x - this.pos.x), -(z - this.pos.z)), dt, k); }
  update(dt, d) {
    const on = this.on && d < 130, p = G.player, s = this.st; this.rig.root.visible = on; if (!on) return; this.t += dt;
    if (!this.fixed) this.pos.y = this.K.Z.groundAt(this.pos.x, this.pos.z, this.K.y(this.pos.x, this.pos.z) + 0.7) + this.lift;
    if (this.wide) { const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, l = Math.hypot(dx, dz); if (l < this.wide && !p.dead && p.mode !== 'rest' && Math.abs(p.pos.y - this.pos.y) < 1.6) { const k = (this.wide - l) / (l || 1); p.pos.x += dx * k; p.pos.z += dz * k; } }
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vx; s.vz = this.vz; s.gesture = this.pose; s.rest = this.rest; s.look = this.look; this.anim.update(dt, s); this.vx = this.vz = 0;
  }
}
