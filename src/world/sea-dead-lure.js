/* global THREE */
/* The drowned go to the bell that answers (Session 3919). Michael, 28 Dec 2026, of the bell at the top of the drowned tower: what does it do? It rang, and another rang under
   the sea at the town's far end, and nothing came of it. Now the dead in the water hear that one, as they did when it called them to church: they turn from you, lie down in the
   water and go to it, each a dark shape with a white wake over it, and stand about it with their faces to it. For as long as they do there is nobody round the tower's foot nor on
   the straight way home. Then they come back. Nothing on the screen says so: it is seen from where the bell is rung, and Orla has one line of it.
     It is laid over a place's dead from outside (world/sea-dead.js has two words of it, in `crowd`), and holds no rule but where they are: `before` each step a body that has gone is
   made to wait and is out of reach, and `after` it is put where it has got to. While they are away the stone counts them as gathered (`holds`), or ringing would put it to sleep.
   Everything goes by the game's clock. First guesses */
import { G } from '../game/ctx.js';
import { clamp, dampAngle, lerp, smooth } from '../core/util.js';
import { FAR } from '../actors/dead.js';
import { Swell } from './swell.js';

export const LURE = { stay: 92 /* seconds from the first stroke that answers to when they turn back */, slow: 3.6, fast: 9.5, within: 17 /* the longest any of them takes, but for that pace */, near: 3, wide: 15, rise: 1.3 };
const _w = new THREE.Vector3(), turn = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);

/* `i`: its own number; from where it is, to its own place about the bell, and back to its home */
const hear = (i, x, z) => ({ i, x, z, lie: 0, yaw: null, wait: ((i * 7) % 13) / 13 * 1.8, back: false, done: false, ph: i * 1.7 });
function go(c, dt, bell, home, back) {
  if (back && !c.back) { c.back = true; c.wait = ((c.i * 5) % 11) / 11 * 3; c.pace = 0; } if (c.wait > 0) { c.wait -= dt; if (c.yaw === null || !c.back) c.yaw = dampAngle(c.yaw ?? 0, Math.atan2(c.x - bell[0], c.z - bell[1]), 2.5, dt); return; }
  const a = c.i * 2.39996 + 0.5 * Math.sin(c.i * 12.9) + G.t * 0.02, r = lerp(LURE.near, LURE.wide, Math.sqrt(((c.i * 11) % 97) / 97)) + 1.1 * Math.sin(c.i * 7.7), tx = back ? home[0] : bell[0] + Math.cos(a) * r, tz = back ? home[1] : bell[1] + Math.sin(a) * r, dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
  if (!c.pace) c.pace = clamp(d / LURE.within, LURE.slow, LURE.fast); const v = Math.min(c.pace * smooth(-1, 7, d), d / Math.max(dt, 1e-3)); if (d > 1e-3) { c.x += dx / d * v * dt; c.z += dz / d * v * dt; }
  { const q = Math.hypot(c.x, c.z); if (q < 9 && q > 0.01) { c.x *= 9 / q; c.z *= 9 / q; } }   /* round the tower, not through it */
  c.v = v; c.lie += (smooth(0.6, 5, d) - c.lie) * Math.min(1, dt * LURE.rise); c.yaw = dampAngle(c.yaw, d > 2 ? Math.atan2(-dx, -dz) : Math.atan2(c.x - bell[0], c.z - bell[1]), 3, dt); if (back && d < 0.6) c.done = true;
}
/* lying on the water's underside, arms out before it: the legs do the work */
function swim(b, c, dt) {
  const B = b.rig.bones, t = (c.ph += dt * (1.5 + c.v * 0.5)), k = c.lie, s = Math.sin(t * 2), u = Math.sin(t * 0.8);
  turn(B.hips, 0, 0.1 * s); turn(B.spine, 0.04 * u, 0, 0.06 * s); turn(B.chest, 0, 0.12 * s); turn(B.neck, 0.35 * k); turn(B.head, 0.35 * k + 0.05 * u, 0, 0.1 * u);
  for (const [n, e] of [['R', 1], ['L', -1]]) { turn(B['arm' + n], lerp(0.35, 2.75 + 0.2 * e * s, k), 0, e * lerp(0.16, 0.24, k)); turn(B['fore' + n], lerp(0.25, 0.12, k)); turn(B['hand' + n], 0); turn(B['thigh' + n], 0.32 * e * s * lerp(0.4, 1, k)); turn(B['shin' + n], -0.3 - 0.2 * e * s); }
}
export class Lure {
  constructor(dead) { this.dead = dead; this.at = -1e9; this.on = false; this.bell = [0, 0]; }
  /* the other bell has answered, at `x`, `z` in the place's own numbers */
  call(x, z) { const q = this.dead; if (q.quiet() || !q.here) return; this.bell = [x, z]; if (this.on && !this.back) { this.at = G.t; return; } this.at = G.t; this.on = true; for (const b of this.all()) if (b.ear) { b.ear.back = false; b.ear.pace = 0; } }
  all() { const q = this.dead; return [...q.list, ...(q.away || []), ...(q.host || [])]; }
  get back() { return G.t - this.at > LURE.stay; }
  /* they are gone from where they were, and were all up when they went */
  holds() { return this.on && this.dead.peak >= 1; }
  drop() { this.on = false; for (const b of this.all()) if (b.ear) { b.ear = null; b.lie = 0; if (b.rig) { b.rig.root.rotation.x = 0; b.wait = 0; } } }
  before(dt) {
    if (!this.on) return; const q = this.dead, back = this.back; if (!q.here || q.quiet() || q.mode === 'still') { this.drop(); return; } let left = false;
    q.list.forEach((b, i) => { if (!b.ear && !back && b.up > 0.4 && !b.dead) b.ear = hear(i, b.x, b.z); }); (q.away || []).forEach((b, i) => { if (!b.ear && !back && !b.dead) b.ear = hear(40 + i, b.x, b.z); }); (q.host || []).forEach((h, i) => { if (!h.ear && !back && h.up > 0.5) h.ear = hear(50 + i, h.x, h.z); });
    for (const b of this.all()) { const c = b.ear; if (!c) continue; go(c, dt, this.bell, b.home || [b.hx, b.hz], back); if (c.done) { b.ear = null; b.lie = 0; if (b.rig) { b.rig.root.rotation.x = 0; b.x = b.home[0]; b.z = b.home[1]; b.up = q.away && q.away.includes(b) ? 0 : 0.36; b.wait = 0; } continue; } left = true;
      if (b.rig) { b.wait = 9; b.up = 0.2; b.x = c.x; b.z = c.z; } else { b.x = c.x; b.z = c.z; b.up = 1; b.lie = c.lie; b.to = c.yaw; } }
    if (left) q.cry = Math.max(q.cry, 1); else if (back) this.on = false;
  }
  after(dt) {
    if (!this.on) return; const q = this.dead; for (const L of [q.list, q.away || []]) for (const b of L) { const c = b.ear; if (!c) continue; b.x = c.x; b.z = c.z; b.yaw = c.yaw; b.up = 0.2; const r = b.rig.root, y = Swell.at(c.x, c.z); swim(b, c, dt);
      r.visible = true; r.rotation.order = 'YXZ'; r.rotation.set(-1.42 * c.lie, c.yaw, 0.12 * c.lie * Math.sin(c.ph)); r.position.set(c.x, b.y = lerp(y - 1.35 - b.low, y - 0.75 - b.low, c.lie), c.z);
      G.cam.c.getWorldPosition(_w); const off = _w.distanceTo(r.position), far = off > FAR + (b.far ? -1.5 : 1.5); if (far !== b.far) { b.far = far; b.rig.farMesh.visible = far; b.rig.mesh.visible = !far; }
      if (G.noDraw || !G.fx || off > 260 || Math.random() > dt * (c.lie > 0.4 ? 9 : 2)) continue; const e = -1.5 * c.lie, wx = c.x + Math.sin(c.yaw) * e, wz = c.z + Math.cos(c.yaw) * e;   /* its wake: the water broken over it */
      for (let i = 0; i < 3; i++) G.fx.soft.emit(wx + (Math.random() - 0.5) * 0.7, y + 0.06, wz + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5, 1.6, off > 60 ? 0.5 : 0.22, 0.84, 0.92, 0.94, 0.5, 0, 1.2, 0.3); }
  }
}
