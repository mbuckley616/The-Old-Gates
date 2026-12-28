// Bowled over (Session 3958): an enemy, or whoever fights beside you, taken off its feet by something heavy that nobody swung: so far the log over the Deepwood's road
// (world/roadside-purse.js; Michael, 28 Dec 2026: it "should continue to knock you or the outlaws down while it still swings, just with reduced force"). The player's own fall is
// actors/taken.js; this is the same for a `Foe` with a person's body: in the air and limp, lying, getting up, and then its own mind again.
//   bowl(f, vx, up, vz, lie)   thrown, and `lie` seconds on the ground (BOWLED.lie where nothing is said). False for what cannot be: one already down, the dead, a beast, and whatever is too heavy (`mass` over BOWLED.mass)
//   f.bowled              while it lasts
// It is stepped by an `update` of its own that is laid over the body's and taken off again, so nothing of the enemies' code knows of it. It may be struck as it lies.
import { G, say } from '../game/ctx.js';
import { clamp, damp } from '../core/util.js';

export const BOWLED = { lie: 0.85, rise: 0.8, mass: 2, hang: 0.9, wait: 0.5, most: 6 };
export function bowl(f, vx, up, vz, lie = BOWLED.lie) {
  if (!f || f.dead || f.gone || f.bowled || typeof f.anim?.hold !== 'function' /* (a beast) */ || (f.mass || 1) > BOWLED.mass || !f.st) return false;
  const own = Object.hasOwn(f, 'update') ? f.update : null, b = f.bowled = { phase: 'air', t: 0, all: 0, vx, vz }, L = { phase: 'thrown', pin: { name: 'pel', x: f.pos.x, y: f.pos.y, z: f.pos.z, free: false }, push: { x: vx, y: up, z: vz } };
  const off = () => { f.bowled = null; if (own) f.update = own; else delete f.update; f.st.limp = null; f.st.rise = -1; };
  f.act = null; f.block = false; f.release?.(); f.mode = 'hurt'; f.mt = 1; f.post = 0; f.vel.set(vx, up, vz); f.grounded = false; f.airT = 0; f.pos.y += 0.05;
  f.update = (dt) => {
    if (f.dead || f.zone !== G.zone || f.mode === 'move' /* set back in its place by a rest or a death: `reset` */) { off(); f.update(dt); return; }
    if (!(dt > 0)) return; const s = f.st; b.t += dt; b.all += dt; f.act = null; f.block = false; f.mode = 'hurt';
    if (b.phase === 'air') {
      const px = f.pos.x, pz = f.pos.z, want = Math.hypot(b.vx, b.vz) * dt, sp = -f.vel.y; f.vel.x = b.vx; f.vel.z = b.vz; f.physics(dt); if (f.dead) { off(); f.update(0); return; }
      if (!f.grounded && want > 0.03 && Math.hypot(f.pos.x - px, f.pos.z - pz) < want * 0.35) b.vx = b.vz = 0;   /* a trunk, a wall: it drops there */
      if (f.grounded || f.wet > 0.8 || b.all > BOWLED.most) { b.phase = 'lie'; b.t = 0; say(f.wet > 0.6 ? 'step_water' : 'body_land', f.pos, clamp(0.45 + sp / 20, 0.45, 1)); G.fx?.dust(f.pos, 6); }
    } else { f.vel.x = damp(f.vel.x, 0, 6, dt); f.vel.z = damp(f.vel.z, 0, 6, dt); f.physics(dt); if (b.phase === 'lie' && b.t > lie) { b.phase = 'rise'; b.t = 0; } }
    f.tickBody(dt); const k = b.phase === 'rise' ? clamp(b.t / BOWLED.rise, 0, 1) : -1;
    Object.assign(s, { x: f.pos.x, y: f.pos.y, z: f.pos.z, yaw: f.yaw, vx: f.vel.x, vz: f.vel.z, vy: f.vel.y, zone: f.zone, u: 0, action: null, block: false, look: null, aim: null, gesture: null, open: false, graze: false });
    if (k < 0) { const lies = b.phase === 'lie'; L.phase = lies ? 'lying' : 'thrown'; L.pin.free = lies; L.pin.x = f.pos.x; L.pin.z = f.pos.z; L.pin.y = f.pos.y + (lies ? 0.55 : BOWLED.hang) * (f.scale || 1); s.limp = L; s.mode = 'air'; s.rise = -1; } else { s.limp = null; s.rise = k; s.mode = k < 0.5 ? 'stagger' : 'move'; }
    f.anim.update(dt, s); if (f.shroud) { f.shroud.floor = f.pos.y; f.shroud.update(dt, G.t); }
    if (k >= 1) { off(); f.mode = 'move'; f.cool = Math.max(f.cool || 0, BOWLED.wait); }
  };
  return true;
}
/* pushed, and on its feet still: whoever it is, `v` metres a second along (kx, kz) */
export function shoved(f, kx, kz, v) {
  if (f.dead || f.bowled) return; f.act = null; f.block = false; f.release?.(); f.mode = 'hurt'; f.mt = Math.max(0.25, 0.12 * v); f.vel.x = kx * v / (f.mass || 1); f.vel.z = kz * v / (f.mass || 1); f.anim?.flinch?.(kx, kz, clamp(v / 4, 0.4, 1.2));
}
