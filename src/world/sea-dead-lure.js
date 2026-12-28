/* global THREE */
/* The drowned come to the bell (Session 3919; gathered under the tower itself since Session 3944). Michael, 28 Dec 2026, of the bell at the top of the drowned tower: what
   does it do? It rang, and another rang under the sea, and nothing came of it. So the dead heard that one, and went to it: seventy metres off, lying flat, in half a minute. And of that:
   "The army of drowned that appears seems to disappear quickly / I don't know if it's working as intended?" It was, and nobody could see it: they left from under the wall
   he stood at, and were next a ring of white dots far off behind the houses.
     Now they come in and stand as they did when it called them to church: in rows across the water before the tower, an aisle down the middle, near enough to be made out over the wall
   and far enough not to be hidden by it, faces up and arms up to the sound, swaying together. The bell under the sea tolls on for as long as they stand; when it stops they sink where
   they are, and come up again each in its own place. All that while there is nobody round the tower's foot nor on the straight way home: they stand on the side that is neither.
     It is laid over a place's dead from outside (world/sea-dead.js has a few words of it, in `crowd`), and holds no rule but where they are: `before` each step a body that has gone is
   made to wait and is out of reach, and `after` it is put where it has got to. While they are away the stone counts them as gathered (`holds`), or ringing would put it to sleep.
   Everything goes by the game's clock. First guesses */
import { G } from '../game/ctx.js';
import { clamp, dampAngle, lerp, smooth } from '../core/util.js';
import { FAR } from '../actors/dead.js';
import { Swell } from './swell.js';
import { Zones } from './collide.js';
import { pose } from './sea-dead.js';

export const LURE = { stay: 92 /* seconds from the first stroke that answers to when they sink */, toll: 6.5 /* between its strokes while they stand */, slow: 3.6, fast: 9.5, within: 17 /* the longest any of them takes, but for that pace */, rise: 1.3, sink: 0.45,
  row: 49, gap: 3.3 /* metres off the tower's middle to the first row, and from one row to the next */, apart: 2.3, arc: 0.58 /* radians a row reaches to either side of the aisle */, aisle: 1.9 };
const _w = new THREE.Vector3(), _up = new THREE.Vector3(0, 24, 0) /* the bell over them */, turn = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);

/* `n` places in rows before the tower, on the side the bell under the sea is; nowhere there is a roof or a wall */
function rows(n, bell) {
  const L = [], a0 = Math.atan2(bell[1], bell[0]) - 0.14 /* (clear of the tall houses) */, Z = Zones.sea; for (let k = 0; L.length < n && k < 24; k++) {
    const r = LURE.row + k * LURE.gap, m = Math.floor((LURE.arc * r - LURE.aisle) / LURE.apart); for (let j = 0; j <= m; j++) for (const e of [-1, 1]) {
      const a = a0 + e * (LURE.aisle + (j + (k % 2) * 0.5) * LURE.apart) / r, q = r + 0.35 * Math.sin(j * 5.3 + k * 2.1 + e), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!Z.blocked(x, -0.6, z, 0.6) && Z.groundAt(x, z, 0.5) < -1.6) L.push([x, z]);
    }
  }
  return L;
}
/* `i`: its own number, and its place in the rows; from where it is to that, and down again there */
const hear = (i, x, z) => ({ i, x, z, lie: 0, up: 1, yaw: null, wait: ((i * 7) % 13) / 13 * 1.8, back: false, done: false, ph: i * 1.7 });
function go(c, dt, seat, back) {
  if (back) { if (!c.back) { c.back = true; c.wait = ((c.i * 5) % 11) / 11 * 3; } if (c.wait > 0) c.wait -= dt; else if ((c.up -= dt * LURE.sink) <= 0) { c.up = 0; c.done = true; } return; }
  if (c.wait > 0) { c.wait -= dt; c.yaw = dampAngle(c.yaw ?? 0, Math.atan2(c.x - seat[0], c.z - seat[1]), 2.5, dt); return; }
  const dx = seat[0] - c.x, dz = seat[1] - c.z, d = Math.hypot(dx, dz); if (!c.pace) c.pace = clamp(d / LURE.within, LURE.slow, LURE.fast);
  const v = Math.min(c.pace * smooth(-1, 7, d), d / Math.max(dt, 1e-3)); if (d > 1e-3) { c.x += dx / d * v * dt; c.z += dz / d * v * dt; }
  { const q = Math.hypot(c.x, c.z); if (q < 11 && q > 0.01) { c.x *= 11 / q; c.z *= 11 / q; } }   /* round the tower, not through it */
  c.v = v; c.lie += (smooth(0.6, 5, d) - c.lie) * Math.min(1, dt * LURE.rise); c.yaw = dampAngle(c.yaw, d > 2 ? Math.atan2(-dx, -dz) : Math.atan2(c.x, c.z), 3, dt);   /* there: it looks up at the tower */
}
/* lying on the water's underside, arms out before it: the legs do the work */
export function swim(b, c, dt) {
  const B = b.rig.bones, t = (c.ph += dt * (1.5 + c.v * 0.5)), k = c.lie, s = Math.sin(t * 2), u = Math.sin(t * 0.8);
  turn(B.hips, 0, 0.1 * s); turn(B.spine, 0.04 * u, 0, 0.06 * s); turn(B.chest, 0, 0.12 * s); turn(B.neck, 0.35 * k); turn(B.head, 0.35 * k + 0.05 * u, 0, 0.1 * u);
  for (const [n, e] of [['R', 1], ['L', -1]]) { turn(B['arm' + n], lerp(0.35, 2.75 + 0.2 * e * s, k), 0, e * lerp(0.16, 0.24, k)); turn(B['fore' + n], lerp(0.25, 0.12, k)); turn(B['hand' + n], 0); turn(B['thigh' + n], 0.32 * e * s * lerp(0.4, 1, k)); turn(B['shin' + n], -0.3 - 0.2 * e * s); }
}
/* all of them together, as one leans at a hymn */
const sway = () => Math.sin(G.t * 0.95);
export class Lure {
  constructor(dead) { this.dead = dead; this.at = -1e9; this.on = false; this.seats = null; }
  /* the other bell has answered, at `x`, `z` in the place's own numbers */
  call(x, z) { const q = this.dead; if (q.quiet() || !q.here) return; if (this.on && !this.back) { this.at = G.t; return; } this.at = G.t; this.on = true; this.seats = rows(q.o.n + (q.o.strays || []).length + (q.o.host || []).length + 12, [x, z]); for (const b of this.all()) if (b.ear) { b.ear.back = false; b.ear.up = Math.max(0.05, b.ear.up); } }
  all() { const q = this.dead; return [...q.list, ...(q.away || []), ...(q.host || [])]; }
  get back() { return G.t - this.at > LURE.stay; }
  /* how many stand in their rows */
  get stood() { let n = 0; for (const b of this.all()) if (b.ear && b.ear.lie < 0.3 && b.ear.v < 1 && !b.ear.back) n++; return n; }
  /* they are gone from where they were, and were all up when they went */
  holds() { return this.on && this.dead.peak >= 1; }
  drop() { this.on = false; for (const b of this.all()) if (b.ear) { b.ear = null; b.lie = 0; if (b.rig) { b.rig.root.rotation.set(0, b.yaw, 0); b.wait = 0; } } }
  before(dt) {
    if (!this.on) return; const q = this.dead, back = this.back; if (!q.here || q.quiet() || q.mode === 'still') { this.drop(); return; } let left = false; const n = q.o.n, m = n + (q.o.strays || []).length;
    q.list.forEach((b, i) => { if (!b.ear && !back && b.up > 0.4 && !b.dead) b.ear = hear(i, b.x, b.z); }); (q.away || []).forEach((b, i) => { if (!b.ear && !back && !b.dead) b.ear = hear(n + i, b.x, b.z); }); (q.host || []).forEach((h, i) => { if (!h.ear && !back && h.up > 0.5) h.ear = hear(m + i, h.x, h.z); });
    for (const b of this.all()) { const c = b.ear; if (!c) continue; if (!back && c.up < 1) c.up = Math.min(1, c.up + dt); go(c, dt, this.seats[c.i % this.seats.length], back);
      if (c.done) { b.ear = null; b.lie = 0; b.up = 0; if (b.rig) { b.rig.root.rotation.set(0, b.yaw, 0); b.rig.root.visible = false; b.x = b.home[0]; b.z = b.home[1]; b.want = 0; b.wait = 0; } else { b.x = b.hx; b.z = b.hz; } continue; } left = true;   /* and it comes up at home as it did at first */
      if (b.rig) { b.wait = 9; b.up = 0.2; b.x = c.x; b.z = c.z; } else { b.x = c.x; b.z = c.z; b.up = c.up; b.lie = c.lie; b.to = c.yaw; b.sway = (1 - c.lie) * 0.17 * sway(); } }
    if (left) q.cry = Math.max(q.cry, 1); else if (back) this.on = false;
  }
  after(dt) {
    if (!this.on) return; const q = this.dead; for (const L of [q.list, q.away || []]) for (const b of L) { const c = b.ear; if (!c) continue; b.x = c.x; b.z = c.z; b.up = 0.2; const r = b.rig.root, y = Swell.at(c.x, c.z);
      if (c.lie < 0.25) { const w = b.yaw = c.yaw; pose(b, dt, _up, true); c.yaw = b.yaw = w; } else { b.yaw = c.yaw; swim(b, c, dt); }
      r.visible = true; r.rotation.order = 'YXZ'; r.rotation.set(-1.42 * c.lie, c.yaw, 0.12 * c.lie * Math.sin(c.ph) + (1 - c.lie) * 0.17 * sway()); r.position.set(c.x, b.y = lerp(y - 3.3, lerp(y - 0.72 - b.low * 0.6, y - 0.75 - b.low, c.lie), smooth(0, 1, c.up)), c.z);
      G.cam.c.getWorldPosition(_w); const off = _w.distanceTo(r.position), far = off > FAR + (b.far ? -1.5 : 1.5); if (far !== b.far) { b.far = far; b.rig.farMesh.visible = far; b.rig.mesh.visible = !far; }
      if (G.noDraw || !G.fx || off > 260 || Math.random() > dt * (c.lie > 0.4 ? 9 : 2)) continue; const e = -1.5 * c.lie, wx = c.x + Math.sin(c.yaw) * e, wz = c.z + Math.cos(c.yaw) * e;   /* its wake: the water broken over it */
      for (let i = 0; i < 3; i++) G.fx.soft.emit(wx + (Math.random() - 0.5) * 0.7, y + 0.06, wz + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5, 1.6, off > 60 ? 0.5 : 0.22, 0.84, 0.92, 0.94, 0.5, 0, 1.2, 0.3); }
  }
}
