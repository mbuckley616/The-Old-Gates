// When the works in the mages' tower are heard, and from where (Session 3731); the sounds themselves are coast-mages-sounds.js.
import { G } from '../game/ctx.js';
import { TOWER } from './coast-hill-court.js';
import './coast-mages-sounds.js';

let wait = 1; const AT = { x: TOWER.x, y: TOWER.y + 5, z: TOWER.z };
/* once every five seconds or so, where it can be heard: called while the Coast is where one is */
export function heard(dt, p) {
  const inn = G.zone === 'coast-mages-tower', d = inn ? 0 : G.zone === 'coast' ? Math.hypot(p.pos.x - TOWER.x, p.pos.z - TOWER.z) : 1e9; if (d > 62) { wait = Math.min(wait, 1); return; }
  wait -= dt; if (wait > 0) return; wait = 4.6 + Math.random() * 0.8; if (!G.sound) return;
  if (inn) G.sound.play('mages_works', { at: { x: 0, y: p.pos.y + 5, z: 0 }, vol: 0.75 });
  else { const k = Math.max(0, d - 9) / (d || 1); /* from the wall that is nearest */ G.sound.play('mages_works_far', { at: { x: p.pos.x + (AT.x - p.pos.x) * k * 0.6, y: AT.y, z: p.pos.z + (AT.z - p.pos.z) * k * 0.6 }, vol: 0.9 }); }
}
