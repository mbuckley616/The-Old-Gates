/* The machines and hammers of Ironhaven's rooms heard, those that no moving part of a room's own sounds (Session 3621). One step a
   frame, from main.js; it does nothing but where they are.
   THE SMITHY  each smith's hammer rings as it lands (it is the pose's own clock that says when, as Bram's does; actors/folk.js), the bellows
               breathe, the stone sings under a blade, and iron goes into the water
   THE STREET  outside the Furnace House its great hammer is heard through the wall, on the beat it keeps inside, by day and by night;
               louder at the door */
import { G, say } from '../game/ctx.js';
import { FURNACE } from './ironhaven-hammers.js';
import { TURN, STRUCK, HAM } from './ironhaven-rooms-furnace-works.js';
import { clamp } from '../core/util.js';

const STRIKE = 0.72, NEAR = 85;
let beat = null, t = { bellows: 2 };
const at = (c, y = 1) => ({ x: c.pos.x, y: c.pos.y + y, z: c.pos.z });

function smithy(dt) {
  const F = G.roomfolk; if (!F || F.in !== 'iron-smithy') return; let fire = null;
  for (const c of F.people) {
    if (c.gone || !c.anim) continue; const does = c.path ? null : c.doing, was = c.swing, k = does === 'hammer' && c.anim.draw >= 1 ? (c.anim.t * 0.9) % 1 : null; c.swing = k;
    if (k !== null && was != null && (k >= was ? was < STRIKE && k >= STRIKE : was < STRIKE || k >= STRIKE)) G.sound.play('smith_blow', { at: at(c), vol: c.at.id === 'great' ? 1.15 : 0.85, pitch: c.at.id === 'great' ? 0.82 : 1.12 });
    if (does === 'grind') { if (!((c.grindT = (c.grindT ?? 0) - dt) > 0)) { c.grindT = 2.4 + Math.random() * 1.2; say('grind_stone', at(c), 0.75); } }
    const id = c.path || !c.at ? null : c.at.id; if (id !== c.stood) { if (id === 'quench') say('furnace_quench', at(c, 0.7), 0.8); c.stood = id; } if (id === 'forge' || id === 'forge2') fire = c;
  }
  if ((t.bellows -= dt) <= 0) { t.bellows = 3.5; say('iron_bellows', fire ? at(fire) : { x: 0.4, y: 1.2, z: -18.4 }, fire ? 1.3 : 0.6); }
}
function street() {
  const c = G.camera.position, n = Math.floor(G.t / TURN * 2 - STRUCK); if (beat === n) return; const first = beat === null || n - beat > 1; beat = n; if (first) return;
  const x = FURNACE.x + HAM.x - HAM.head, z = FURNACE.z + HAM.z, door = Math.hypot(c.x - FURNACE.x + 17.4, c.z - FURNACE.z), d = Math.min(Math.hypot(c.x - x, c.z - z), door + 14); if (d > NEAR) return;
  const by = door + 6 < Math.hypot(c.x - x, c.z - z); say('works_beat', by ? { x: FURNACE.x - 17.4, y: FURNACE.y + 1.5, z: FURNACE.z } : { x, y: FURNACE.y + 1, z }, 1.15 + 0.5 * clamp(1 - door / 16, 0, 1));
}
export const RoomWorks = { update(dt) { if (dt <= 0 || !G.sound || !G.sound.ready || !G.camera) return; if (G.zone === 'iron-smithy') smithy(dt); else if (G.zone === 'ironhaven') street(); else beat = null; } };
