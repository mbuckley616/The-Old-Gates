/* The Mark, piece 15: stone's five places, where the moves of stone are earned (Sessions 4046 and 4070; docs/regions/the-mark.md, "Stone's moves"; the contract: world/mark-parts.js). They stand on others'
   ground, and each has its file:
     mark-stones-tunnel.js   the charge: the first miners' tunnel, in the iron mine (built by that room: mark-mine.js), and the door it comes out by, here
     mark-stones-wedge.js    the wall: the hut under the slope that lets go
     mark-stones-beacon.js   the pillar: the dead beacon under the north road
     mark-stones-ice.js      the crack: the ship in the ice, and mark-stones-ship.js, her and her people
     mark-stones-gorge.js    the boulders: the gorge under the pass, and the two on its far side (Session 4100)
   What they share is mark-stones-plan.js. Every word on the screen is a plain draft */
import { S, setFlag } from '../game/state.js';
import { earnMove } from '../game/earned.js';
import { rng } from '../core/util.js';
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { bar, lump } from './mark-mine-hall.js';
import { cageFrom, stillFalls } from './mark-mine-works.js';
import { ID, GALLERY, TUN } from './mark-mine-plan.js';
import { Hint } from './mark-stones-hint.js';
import { ended } from './mark-stones-plan.js';
import { DOOR, OPEN, Tunnel } from './mark-stones-tunnel.js';
import * as Wedge from './mark-stones-wedge.js';
import * as Beacon from './mark-stones-beacon.js';
import * as Cove from './mark-stones-ice.js';
import * as Gorge from './mark-stones-gorge.js';
import { HOME, Ship } from './mark-stones-ship.js';
import { at as harbour } from './mark-harbour-plan.js';

let portal = null;
/* where the tunnel comes out, in the bank over the mine's yard: nothing to see till it has been dug through */
function door(g, zone) {
  const M = new Mesher(4170), { x, z, y } = DOOR, H = (a, b) => Land.heightAt(a, b), R = rng('mark:stones:portal'); for (const s of [-1.1, 1.1]) bar(M, [x + s, y - 0.8, z], [x + s * 0.94, y + 2.45, z - 0.1], 0.17, 0x54402d); bar(M, [x - 1.55, y + 2.52, z], [x + 1.55, y + 2.44, z], 0.2, 0x4a3727); M.ink(0x08090a, SURF.plain, 0); M.quad([x - 1.1, y - 0.6, z - 0.32], [x + 1.1, y - 0.6, z - 0.32], [x + 1.1, y + 2.5, z - 0.32], [x - 1.1, y + 2.5, z - 0.32]);
  /* it is a way out only: what lay over it came down in it behind you */
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) lump(M, x + (i - 1.5) * 0.62 + (j % 2 ? 0.18 : -0.12), y - 0.25 + j * 0.68, z - 0.12 + R.range(-0.1, 0.14) - j * 0.05, R.range(0.42, 0.56), 200 + j * 9 + i, 0.12); bar(M, [x - 0.9, y - 0.1, z + 0.5], [x + 0.7, y + 1.9, z + 0.32], 0.13, 0x4a3727);
  /* what was broken out and what was always there: an arch of boulders, heaped back against the bank, snow on the upper ones */
  for (let j = 0; j < 3; j++) for (let i = 0, n = 10; i <= n; i++) { const a = i / n * Math.PI, r = 1.95 + 0.12 * j, px = x + Math.cos(a) * r * (1 + 0.1 * j), py = y + 0.15 + Math.sin(a) * (2.75 - 0.35 * j), pz = z - 0.35 - j * 1.15 + R.range(-0.15, 0.15), k = R.range(0.62, 0.9); lump(M, px, Math.max(py, H(px, pz) - 0.1), pz, k, i * 7 + j * 31, 0.12); if (i > 2 && i < n - 2) { M.at(px, py + k * 0.78, pz, i).ink(0xe3eaf2, SURF.plain, 0.02).box(0, 0, 0, k * 0.6, 0.09, k * 0.5, 0.1); M.at(0, 0, 0); } }
  for (let i = 0; i < 9; i++) lump(M, x + R.range(-0.9, 0.9), y + 2.9 + R.range(-0.1, 0.3), z - 0.6 - R() * 1.6, R.range(0.5, 0.7), 90 + i, 0.12); for (let i = 0; i < 12; i++) { const px = x + (i % 2 ? 1 : -1) * R.range(1.2, 3.4), pz = z + R.range(0.4, 4); lump(M, px, H(px, pz) + 0.05, pz, R.range(0.14, 0.4), 120 + i, 0.12); }
  const m = M.mesh('mark:stones:portal'); g.add(m); return { m, box: zone.box(x, z - 1.25, 2.7, 1.6, 0, y - 1, y + 3.4) };
}
export const STONES = {
  id: 'stones', order: 20, replaces: [], names: [[DOOR.x, DOOR.z, 12, 'The First Miners’ Tunnel'], [Beacon.B.x, Beacon.B.z, 24, 'The Beacon'], [Cove.C.x, Cove.C.z, 45, 'The Frozen Cove'], [Gorge.C.x, Gorge.C.z, 40, 'The Gorge']], land: [Beacon.LAND, Cove.LAND, Gorge.LAND], foes: Gorge.FOES, paint: Cove.paint, clear: [{ x: Cove.C.x, z: Cove.C.z - 6, r: 46 }, { x: Beacon.B.x, z: Beacon.B.z, r: 15 }, ...Gorge.CLEAR],
  *build(g, zone) { portal = door(g, zone); yield; const a = yield* Wedge.build(g, zone); yield; const b = yield* Beacon.build(g, zone); yield; const c = yield* Cove.build(g, zone); yield; yield* Gorge.build(g, zone); for (const q of [b, c]) for (const k in q) a[k] = [...(a[k] || []), ...q[k]]; return a; },
  tick(dt, p) { if (portal) { const o = !!S.w.flags[OPEN]; portal.m.visible = o; portal.box.dead = !o; } Wedge.tick(dt, p); Beacon.tick(dt, p); Cove.tick(dt, p); Gorge.tick(dt, p); if (G.zone === 'mark') Hint.end(); },
  views: [{ jump: 'mark-stones-wall', name: 'The Mark: the hut under the slope' }, { jump: 'mark-stones-pillar', name: 'The Mark: the beacon under the north road' }, { jump: 'mark-stones-crack', name: 'The Mark: the ship in the ice' }, { jump: 'mark-stones-boulders', name: 'The Mark: the gorge under the pass' }],
  jumps(kit) {
    const set = () => { kit.seasoned(); kit.S.c.level = 24; stillFalls(); ended(); cageFrom(false); }, W = Wedge.at, Q = Beacon.B, I = Cove.at;
    return {
      'mark-stones-charge': { name: 'A stone’s gift: the charge', what: 'in the iron mine, before a tunnel that came down long ago. Green light comes through the chinks of it. The old stone on the sledge gives you a charge. There is more behind the first fall than there looks', hour: 10.5, zone: ID, say: 'Touch the stone on the sledge.', at: [-19.5, -7.2, Math.PI / 2], y: GALLERY + 0.02, pitch: 0.02, setup: set },
      'mark-stones-tunnel': { name: 'The first miners’ tunnel, open', what: 'the same tunnel after you have broken through. At its end is the room where the first miners were shut in, and a door out to the hillside', hour: 10.5, zone: ID, say: 'Walk to the end, and look round before you go out.', at: [-36.5, TUN.z, Math.PI / 2], y: GALLERY + 0.02, setup() { set(); setFlag(OPEN); earnMove('cloch:sprint', true); } },
      'mark-stones-wall': { name: 'A stone’s gift: the wall', what: 'at the foot of the slope that lets go. A chimney smokes out of the heaped snow: somebody is under it. Above it is an old stone wedge that parted the snow until its point was lost. The stone that lies in the gap gives you a wall', hour: 10.4, zone: 'mark', say: 'There is smoke coming out of the snow. Go up to the two walls above it.', at: kit.facing(...W(148, 37), ...W(138, 16.4)), setup: set },
      'mark-stones-gap': { name: 'The wall: in the gap', what: 'the wall is yours already, and you stand in the gap of the wedge, facing up the slope. Hold guard: first a little snow comes, then all of it', hour: 10.4, zone: 'mark', say: 'You are where the point of the two walls was.', at: kit.facing(...W(Wedge.GAP.u + 1.4, Wedge.GAP.v), ...W(60, Wedge.GAP.v)), setup() { set(); earnMove('cloch:guard', true); } },
      'mark-stones-hut': { name: 'The hut under the slope, dug out', what: 'the same place afterwards. Your wall is the point of the wedge now, the snow parts at it, and the hut stands clear, with its keeper by the fire', hour: 10.4, zone: 'mark', say: 'Go in at the open door. The slope can still be set off: the snow goes by on both sides.', at: kit.facing(...W(147, 31), ...W(148, 20)), setup() { set(); setFlag(Wedge.DONE); earnMove('cloch:guard', true); } },
      'mark-stones-pillar': { name: 'A stone’s gift: the pillar', what: 'under the north road, at a black tooth of rock with an iron basket on its head. The stair that went up to it has fallen, all but six stumps. The old stone gives you a pillar', hour: 10.2, zone: 'mark', say: 'Touch the stone. The fire at the top has been out for years.', at: kit.facing(Q.x + 7.4, Q.z - 14.2, Q.x + 1, Q.z), setup: set },
      'mark-stones-stumps': { name: 'The beacon, half way up', what: 'the pillar is yours and three of the six stand, with the old treads back between them. The wind comes and goes: jump when it drops. A fall ends in snow', hour: 10.2, zone: 'mark', say: 'Three stand. Three more, and the fire.', at: [...((s) => [s.x, s.z])(Beacon.stump(2)), 2.9], y: Beacon.stump(2).y + Beacon.B.lift + 0.02, setup() { set(); earnMove('cloch:rise', true); for (let i = 0; i < 3; i++) setFlag(Beacon.UPF(i)); } },
      'mark-stones-beacon': { name: 'The beacon, burning', what: 'the same tooth of rock by night, afterwards. Your pillars carry the stair again, and the fire can be seen from the city', hour: 21.5, zone: 'mark', say: 'Walk up the stair and look at the city from the top.', at: kit.facing(Q.x - 11.5, Q.z - 9.5, Q.x, Q.z), setup() { set(); earnMove('cloch:rise', true); for (let i = 0; i < Q.n; i++) setFlag(Beacon.UPF(i)); setFlag(Beacon.LIT); } },
      'mark-stones-crack': { name: 'A stone’s gift: the crack', what: 'on the shore of a frozen cove, between two horns of black rock. A long ship stands upright in the ice, and her crew are at a fire beside her. They have bored lines of holes round her and got no further. The old stone gives you a crack', hour: 10.6, zone: 'mark', say: 'Touch the stone. The ship’s people need a way out.', at: kit.facing(...I(-26, -43), ...I(-2, 2)), setup: set },
      'mark-stones-ship': { name: 'The ship in the ice', what: 'the crack is yours and the little boat is afloat. Three lines of holes go round the ship and meet at three tall poles. Open all three, and then run for her side: the ice will not hold', hour: 10.6, zone: 'mark', say: 'Stand at a tall pole, look along the line to the next, and hold attack. Three times.', at: kit.facing(...I(-17.5, -14.6), ...I(22, -12)), y: Cove.C.ice + 0.02, setup() { set(); earnMove('cloch:blow', true); setFlag(Cove.BOAT); } },
      'mark-stones-boulders': { name: 'A stone’s gift: the boulders', what: 'on the road to the pass, where a gorge cuts it. Two trolls on the far side throw rocks at whoever comes near, and behind them a stone as tall as a tower leans out over the drop. The old stone gives you boulders of your own', hour: 11.2, zone: 'mark', say: 'Get behind the boulders on the road, and touch the stone.', at: kit.facing(...Gorge.at(1.5, -57), ...Gorge.at(1.5, -20)), setup: set },
      'mark-stones-trolls': { name: 'The boulders: the two on the far side', what: 'the boulders are yours, and you are behind the lesser stone, which lies across the road. The trolls have seen you', hour: 11.2, zone: 'mark', say: 'F, and F again. Stay close behind the stone when a rock is coming.', at: kit.facing(...Gorge.at(-1, -29.2), ...Gorge.at(0, 14)), setup() { set(); G.castGiven('boulders'); setFlag(Gorge.FIRST); } },
      'mark-stones-gorge': { name: 'The gorge, bridged', what: 'the same place afterwards. The great stone lies across the gorge, and the road goes on over it', hour: 11.2, zone: 'mark', say: 'Walk over it.', at: kit.facing(...Gorge.at(0.6, -30), ...Gorge.at(0, 0)), setup() { set(); G.castGiven('boulders'); setFlag(Gorge.FIRST); setFlag(Gorge.DONE); } },
      'mark-stones-moored': { name: 'The ship, in the harbour', what: 'on the quay of the city, beside the arches, afterwards. She lies along the grass under the quay wall, with a wooden stair hung on it to go down to her, and her crew are aboard', hour: 11, zone: 'mark', say: 'The stair down to her is ahead, over the low wall.', at: (([x, z], [a, b]) => kit.facing(x, z, a, b))(harbour(-88, -89), harbour(HOME.stair.x0, HOME.z)), y: 6.12, setup() { set(); earnMove('cloch:blow', true); setFlag(Cove.BOAT); setFlag(Cove.DONE); } },
    };
  },
};
void Tunnel; void Ship;
