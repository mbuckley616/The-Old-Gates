/* The Gilded Coast, piece 8: what floats in the market (Session 3725). Each raft and boat is a `Deck` (world/deck.js), so whoever is
   on one is carried by it and never shaken loose. It rides a slow swell, sinks a little under a body, and leans to the side
   it is stood on; a landing pushes it down and it comes back. It never drifts: it is lashed where it lies.
     WHERE    `F.x, F.z, F.yaw`, and how it moves is worked out from the clock and from who stands on it, never kept
     BACK UP  one in the water who swims at any edge of one for a third of a second climbs out onto it, as at the ship's side
   They are still when the player is over 170 m off: a floor nobody can see need not move */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Deck } from './deck.js';
import { Zones } from './collide.js';
import { Pal } from './coast-palace-draw.js';

const { sin, cos, abs, min, max, hypot, sign } = Math, clamp = (v, a, b) => min(b, max(a, v)), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export const FLEET = [];

export class Float {
  /* `hx`, `hz`: half its size; `top`: its planks over the water; `soft`: how far a body sinks it (metres); `draw(B)` in its own frame */
  constructor(g, id, { x, z, yaw = 0, hx, hz, top = 0.6, soft = 0.09, deep = 0.7 }, draw) {
    Object.assign(this, { id, x, z, yaw, hx, hz, top, soft, sink: 0, vs: 0, pt: 0, rl: 0, ph: x * 0.071 + z * 0.093 });
    const out = (px, pz) => { const a = abs(px) - hx, b = abs(pz) - hz; return a > 0 && b > 0 ? hypot(a, b) : max(a, b); }, d = this.deck = new Deck('coast:river:' + id, 'coast', { out, reach: hypot(hx, hz) + 3.5, low: top });
    d.body.floor(0, 0, hx, hz, 0, top); d.body.box(0, 0, hx - 0.05, hz - 0.05, 0, -deep, top - 0.04);
    const B = new Pal(true, near(d.body), 3725); B.M.at(0, 0, 0, 0); draw(B, this); this.lit = B.lit;
    const m = this.mesh = B.mesh('coast:river:' + id); m.matrixAutoUpdate = false; g.add(m); this.go(0, true); d.lay();
    FLEET.push(this);
  }
  go(dt, jump) {
    const t = G.t || 0, p = G.player, on = !jump && p && p.deck === this.deck && p.deckK > 0.9 && (p.grounded || p.mode === 'mantle'), w = this.ph, big = clamp(6 / hypot(this.hx, this.hz), 0.7, 1.7);
    let sx = 0, sz = 0; if (on) { const l = this.deck.local(p.pos, _a); sx = clamp(l.x / this.hx, -1, 1); sz = clamp(l.z / this.hz, -1, 1); }
    if (dt > 0) {   /* sinking is a spring, so that a landing goes down past where it comes to rest */
      const h = min(dt, 0.05); if (on && !this.had) this.vs += clamp(-(this.fall || 0) * 0.05, 0, 0.55); this.had = on; this.fall = p ? p.vel.y : 0;
      this.vs += ((on ? this.soft : 0) - this.sink) * 30 * h - this.vs * 5.2 * h; this.sink = clamp(this.sink + this.vs * h, -0.12, 0.3);
      const k = 1 - Math.exp(-3.2 * h), lean = this.soft * 0.42; this.pt += (sz * lean / max(1, this.hz * 0.32) - this.pt) * k; this.rl += (-sx * lean / max(1, this.hx * 0.32) - this.rl) * k;
    }
    this.deck.set(this.x + 0.06 * sin(t * 0.31 + w * 3), 0.07 * sin(t * 0.72 + w) + 0.035 * sin(t * 1.17 + w * 2.3) - this.sink, this.z + 0.06 * sin(t * 0.27 + w * 5), this.yaw + 0.006 * sin(t * 0.23 + w), this.pt + 0.009 * big * sin(t * 0.66 + w * 1.7), this.rl + 0.011 * big * sin(t * 0.59 + w * 2.1), jump);
    this.mesh.matrix.copy(this.deck.m); this.mesh.matrixWorldNeedsUpdate = true;
  }
}
/* `Pal` counts from the palace's middle; a raft's own solid counts from its own */
import { OX, OZ } from './coast-palace-draw.js';
/* a zone seen from a frame of its own: what is made solid through it lands at (x, z), turned by `yaw`, in the zone behind it */
export function near(Z, x = 0, z = 0, yaw = 0) {
  const c = cos(yaw), s = sin(yaw), P = (px, pz) => { const u = px - OX, v = pz - OZ; return [x + u * c + v * s, z - u * s + v * c]; };
  return {
    box: (px, pz, hx, hz, w = 0, y0, y1) => Z.box(...P(px, pz), hx, hz, w + yaw, y0, y1), floor: (px, pz, hx, hz, w, y, high) => Z.floor(...P(px, pz), hx, hz, (w || 0) + yaw, y, high),
    circle: (px, pz, r, y0, y1) => Z.circle(...P(px, pz), r, y0, y1), wall: (ax, az, bx, bz, t, y0, y1) => Z.wall(...P(ax, az), ...P(bx, bz), t, y0, y1),
  };
}

/* once a frame, before anybody has moved */
let push = 0; const mv = [0, 0];
export function tick(dt, p) {
  if (p.boarding && p.mode !== 'mantle') { const F = FLEET.find((f) => f.deck === p.boarding); if (F) { p.boarding = null; p.deck = F.deck; p.deckK = 1; } }
  if (p.pos.x < -80 || p.pos.x > 680 || Math.abs(p.pos.z + 165) > 340) return;
  for (const F of FLEET) { const q = hypot(F.x - p.pos.x, F.z - p.pos.z); if (q > 170) continue; F.go(dt); if (q < 45) F.deck.step(dt); }
  climb(dt, p);
}
function climb(dt, p) {
  if (p.dead || p.down || p.act || p.mode !== 'move' || !(p.wet > 0.7) || G.paused || !G.control || !Input.move(mv)) { push = 0; return; }
  const y = G.cam.yaw, wx = -sin(y) * mv[1] + cos(y) * mv[0], wz = -cos(y) * mv[1] - sin(y) * mv[0]; let best = null, bd = 1.0;
  for (const F of FLEET) {
    if (hypot(F.x - p.pos.x, F.z - p.pos.z) > hypot(F.hx, F.hz) + 1.4) continue; const l = F.deck.local(p.pos, _a), ax = abs(l.x) - F.hx, az = abs(l.z) - F.hz; if (max(ax, az) > bd || max(ax, az) < -0.3) continue;
    const X = ax > az, nx = X ? -sign(l.x) : 0, nz = X ? 0 : -sign(l.z), c = cos(F.yaw), s = sin(F.yaw), into = wx * (nx * c + nz * s) + wz * (-nx * s + nz * c);
    if (into > 0.35) { bd = max(ax, az); best = { F, x: l.x, z: l.z, nx, nz }; }
  }
  push = best ? push + dt : 0; if (push < 0.3) return; push = 0;
  /* onto the planks, 0.7 m in, where nothing stands */
  const { F, nx, nz } = best, d = F.deck; let q = null;
  for (const o of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) { const qx = nx ? -nx * (F.hx - 0.65) : clamp(best.x + o, 0.6 - F.hx, F.hx - 0.6), qz = nz ? -nz * (F.hz - 0.65) : clamp(best.z + o, 0.6 - F.hz, F.hz - 0.6); if (!d.body.blocked(qx, F.top + 0.9, qz, 0.35)) { q = [qx, qz]; break; } }
  if (!q) return; d.world(q[0], F.top, q[1], _b);
  p.boarding = d; p.mode = 'mantle'; p.u = 0; p.act = null; p.block = false; p.vel.set(0, 0, 0); p.yaw = Math.atan2(-(_b.x - p.pos.x), -(_b.z - p.pos.z)); p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x: _b.x, y: _b.y, z: _b.z, secs: 0.75 }; G.emit && G.emit('hauled', d.id);
}
