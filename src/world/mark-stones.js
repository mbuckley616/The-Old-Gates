/* The Mark, piece 15: stone's five places, where the moves of stone are earned (Session 4046; docs/regions/the-mark.md, "Stone's moves"; the contract: world/mark-parts.js). They stand on others'
   ground, and each has its file:
     mark-stones-tunnel.js   the charge: the first miners' tunnel, in the iron mine (built by that room: mark-mine.js), and the door it comes out by, here
     mark-stones-wedge.js    the wall: the hut under the slope that lets go
   still to come: the pillar, the crack, the boulders. What they share is mark-stones-plan.js. Every word on the screen is a plain draft */
import { S, setFlag } from '../game/state.js';
import { earnMove } from '../game/earned.js';
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { bar } from './mark-mine-hall.js';
import { cageFrom, stillFalls } from './mark-mine-works.js';
import { ID, GALLERY, TUN } from './mark-mine-plan.js';
import { AWAKE } from './mark-stones-plan.js';
import { DOOR, OPEN, Tunnel } from './mark-stones-tunnel.js';
import * as Wedge from './mark-stones-wedge.js';

let portal = null;
/* where the tunnel comes out, in the bank over the mine's yard: nothing to see till it has been dug through */
function door(g, zone) {
  const M = new Mesher(4170), { x, z, y } = DOOR, H = (a, b) => Land.heightAt(a, b), rock = [0x4a4f59, 0x434852, 0x525863]; for (const s of [-1.05, 1.05]) bar(M, [x + s, y - 0.6, z], [x + s * 0.96, y + 2.5, z - 0.1], 0.17, 0x54402d); bar(M, [x - 1.5, y + 2.55, z], [x + 1.5, y + 2.5, z], 0.2, 0x4a3727); M.ink(0x08090a, SURF.plain, 0); M.quad([x - 1, y - 0.5, z - 0.35], [x + 1, y - 0.5, z - 0.35], [x + 1, y + 2.5, z - 0.35], [x - 1, y + 2.5, z - 0.35]);
  for (let i = 0; i < 17; i++) { const a = i / 16 * Math.PI, r = 1.75 + 0.3 * ((i * 7) % 5) / 5, px = x + Math.cos(a) * r * 1.12, py = y - 0.1 + Math.sin(a) * r * 1.55; M.at(px, Math.max(py, H(px, z) - 0.2), z - 0.25 + 0.2 * ((i * 3) % 4) / 4, i * 1.3).ink(rock[i % 3], SURF.plaster, 0.1).box(0, 0, 0, 0.52, 0.4, 0.55, 0.3); }
  for (let i = 0; i < 16; i++) { const px = x + ((i * 37) % 23 - 11) * 0.22, pz = z + 1 + ((i * 17) % 13) * 0.3; if (Math.abs(px - x) < 0.8) continue; M.at(px, H(px, pz) + 0.05, pz, i).ink(rock[i % 3], SURF.plaster, 0.1).box(0, 0, 0, 0.24, 0.15, 0.2, 0.4); } M.at(0, 0, 0);
  const m = M.mesh('mark:stones:portal'); g.add(m); return { m, box: zone.box(x, z - 0.6, 1.9, 0.5, 0, y - 1, y + 3) };
}
export const STONES = {
  id: 'stones', order: 20, replaces: [], names: [[DOOR.x, DOOR.z, 12, 'The First Miners’ Tunnel']],
  *build(g, zone) { portal = door(g, zone); yield; return yield* Wedge.build(g, zone); },
  tick(dt, p) { if (portal) { const o = !!S.w.flags[OPEN]; portal.m.visible = o; portal.box.dead = !o; } Wedge.tick(dt, p); },
  views: [{ jump: 'mark-stones-wall', name: 'The Mark: the hut under the slope' }],
  jumps(kit) {
    const set = () => { kit.seasoned(); kit.S.c.level = 24; stillFalls(); setFlag(AWAKE); cageFrom(false); }, W = Wedge.at;
    return {
      'mark-stones-charge': { name: 'A stone’s gift: the charge', what: 'in the iron mine, before a tunnel that came down long ago. Green light comes through the chinks of it. The old stone on the sledge gives you a charge: touch it, then hold sprint and run at the rock. There is more behind it, and then you must not stop', hour: 10.5, zone: ID, say: 'Touch the stone. Then run at the blocked tunnel, holding sprint.', at: [-19.5, -7.2, Math.PI / 2], y: GALLERY + 0.02, pitch: 0.02, setup: set },
      'mark-stones-tunnel': { name: 'The first miners’ tunnel, open', what: 'the same tunnel after you have broken through. At its end is the room where the first miners were shut in, and a door out to the hillside', hour: 10.5, zone: ID, say: 'Walk to the end, and look round before you go out.', at: [-36.5, TUN.z, Math.PI / 2], y: GALLERY + 0.02, setup() { set(); setFlag(OPEN); earnMove('cloch:sprint', true); } },
      'mark-stones-wall': { name: 'A stone’s gift: the wall', what: 'at the foot of the slope that lets go. A chimney smokes out of the heaped snow: somebody is under it. Above it is an old stone wedge that parted the snow until its point was lost. The stone beside it gives you a wall: touch it, stand where the point was, face up the hill and hold guard', hour: 10.4, zone: 'mark', say: 'Touch the stone. Then stand in the gap above the chimney, look uphill, and hold guard.', at: kit.facing(...W(166, 43), ...W(146, 20)), setup: set },
      'mark-stones-gap': { name: 'The wall: in the gap', what: 'the wall is yours already, and you stand in the gap of the wedge, facing up the slope. Hold guard: first a little snow comes, then all of it', hour: 10.4, zone: 'mark', say: 'Face up the slope and hold guard. Do not let go.', at: kit.facing(...W(Wedge.GAP.u + 1.4, Wedge.GAP.v), ...W(60, Wedge.GAP.v)), setup() { set(); earnMove('cloch:guard', true); } },
      'mark-stones-hut': { name: 'The hut under the slope, dug out', what: 'the same place afterwards. Your wall is the point of the wedge now, the snow parts at it, and the hut stands clear, with its keeper by the fire', hour: 10.4, zone: 'mark', say: 'Go in at the open door. The slope can still be set off: the snow goes by on both sides.', at: kit.facing(...W(147, 31), ...W(148, 20)), setup() { set(); setFlag(Wedge.DONE); earnMove('cloch:guard', true); } },
    };
  },
};
void Tunnel;
