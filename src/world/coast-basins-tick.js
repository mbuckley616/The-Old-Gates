/* The basins as you are in them (Session 3722): the barges on their round, the climb out of the water by any rungs, and what
   is near enough to be drawn. A quay's rungs, a moored boat's and a moving barge's are all asked for the same way: swim at
   them for a third of a second and you are on them, with nothing to press (as at the ship's side: game/sail.js) */
import { Input } from '../core/input.js';
import { G, say } from '../game/ctx.js';
import { wayOf } from '../actors/climb.js';
import { RUNGS } from './coast-basins-walls.js';
import { SIDES, MOVING, sail, rungsOf } from './coast-basins-boats.js';

const mv = [0, 0]; let push = 0;
/* the rungs as they are drawn (`rungs` in -walls.js; the boats' own in -boats.js), for the body on them (actors/climb.js; Session 3905). A small boat has none: her side is taken hold of */
function wayTo(r) {
  if (r.deck) { const s = r.s, x = r.girth; return wayOf({ p: [[s * x, -0.9, 0.7], [s * x, r.top, 0.7]], out: [s, 0], y0: -0.87, step: 0.33, frame: r.deck, edge: [s * (x - 0.1), r.top, 0.7] }); }
  const quay = r.y > 2, low = quay ? -1.7 : -0.9, o = r.rung ?? 0.16, at = (d, y) => [r.x + r.nx * d, y, r.z + r.nz * d];
  return wayOf({ p: [at(o, low), at(o, r.y + (r.up || 0))], out: [r.nx, r.nz], y0: low + 0.02, step: quay ? 0.36 : 0.33, kind: r.bare ? 'face' : 'rungs', edge: at(quay ? 0 : o - 0.06, r.y + (r.up || 0)) });
}
function reach(dt, p) {
  if (p.boarding && p.mode !== 'mantle' && MOVING.some((b) => b.deck === p.boarding)) { p.deck = p.boarding; p.deckK = 1; p.boarding = null; }
  if (p.dead || p.down || p.act || p.mode !== 'move' || !(p.wet > 0.8) || G.paused || !G.control || !Input.move(mv)) { push = 0; return; }
  const y = G.cam.yaw, wx = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], wz = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0], x = p.pos.x, z = p.pos.z; let best = null, d = 1.5;
  const look = (r) => { const dx = x - r.x, dz = z - r.z, out = dx * r.nx + dz * r.nz, off = Math.abs(dx * r.nz - dz * r.nx); if (off > 1.05 || out < -1.2 || out > 1.35) return; const e = Math.hypot(dx, dz); if (e < d) { d = e; best = r; } };
  RUNGS.forEach(look); SIDES.forEach(look); for (const b of MOVING) if (!b.idle) rungsOf(b).forEach(look);
  push = best && -(wx * best.nx + wz * best.nz) > 0.4 ? push + dt : 0; if (push <= 0.33) return;
  push = 0; const r = best, back = r.in || 0.8, x0 = r.x + r.nx * 0.12, z0 = r.z + r.nz * 0.12; if (r.deck) p.boarding = r.deck;
  p.pos.x = x0; p.pos.z = z0; p.mode = 'mantle'; p.u = 0; p.act = null; p.block = false; p.vel.set(0, 0, 0); p.yaw = Math.atan2(r.nx, r.nz); p.man = { x0, y0: p.pos.y, z0, x: r.x - r.nx * back, y: r.y, z: r.z - r.nz * back, secs: r.y > 2 ? 1.7 : 1.1, way: r.way || (r.way = wayTo(r)) }; say('step_water', p.pos, 0.8);
}
export function tick(dt, p, hour) {
  if (G.zone !== 'coast') return;
  sail(dt, p, hour);
  if (p.pos.x > 470 && p.pos.x < 720 && p.pos.z > -40 && p.pos.z < 320) reach(dt, p); else push = 0;
}
