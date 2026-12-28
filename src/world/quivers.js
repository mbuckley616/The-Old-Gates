// Arrows laid before the first act's long fights, for one who shoots (Session 3775). An arrow in a body is lost until it falls, and a
// boss is one body: read well, the gargoyle takes 40 to 50 of them, the giant 60, the Sky Leviathan 100 and the Faolchú 90, and nobody
// sells any past Ashenmoor or in it once it has burned. So a bundle or two lies on the way in to each. Once a world, a row of its ground
// as any dropped thing is (game/drops.js), and only for a character who has a bow: nobody else is shown arrows. In the act only.
import { G } from '../game/ctx.js';
import { S, ITEMS, count, flag, setFlag } from '../game/state.js';
import { Drops } from '../game/drops.js';
import { Zones } from './collide.js';

/* the zone, where, the floor it lies on (none: the ground), how near you come before it is laid, how many bundles and of how many */
export const QUIVERS = {
  farm: { zone: 'vale', x: -494, z: 336, near: 60, n: [12, 12] },   /* four men at level 1, and what the crypt left in the quiver (Session 3799) */
  gargoyle: { zone: 'gate2', x: 0, z: -4.4, near: 30, n: [10, 10] },
  forge: { zone: 'gate2', x: -26.4, y: -9, z: -11.6, near: 9, n: [20, 20] },   /* in the last door's room, before the Warden (Session 3934) */
  embers: { zone: 'iron-embers', x: 2.4, y: 0, z: 2.6, near: 14, n: [15, 15] },   /* by the torch, before a dungeon whose dead get up again: a bow used sixty in its first room (Session 3822) */
  wet: { zone: 'iron-embers', x: 50.4, y: -16.2, z: -38.6, near: 8, n: [12, 12] },   /* and at the foot of its stair (the same) */
  giant: { zone: 'iron-embers', x: 90.6, y: -33.82, z: 0, near: 14, n: [20, 20, 20] },
  leviathan: { zone: 'gate', x: 0, y: 0, z: -186, near: 60, n: [20, 20, 20] },
  faolchu: { zone: 'vale', x: -141, z: 153.4, near: 60, n: [20, 20], when: () => flag('burned') },
};
const archer = () => S.c.inv.some(([id, n]) => n > 0 && ITEMS[id] && ITEMS[id].hand === 'bow');
/* THEY ARE LAID AGAIN (Session 3822) for one who comes back to them, dead, rested or through a door, with fewer than `FEW` left, and at
   once for one who has shot the last (the Faolchú stood at 9 of 699 when the fortieth and the last had gone): an
   arrow that misses is gone, the bow is all an archer carries, and one with none before the giant, and no gold, could not go on */
const FEW = 15, here = new Set(); let zone = null;
G.on('resting', () => here.clear());
/* once a frame while the act is on (world/act-one-people.js) */
export function layQuivers() {
  const p = G.player; if (!p) return; if (p.dead || zone !== G.zone) { zone = G.zone; here.clear(); } if (p.dead) return;
  for (const id in QUIVERS) {
    const q = QUIVERS[id]; if (q.zone !== G.zone || (here.has(id) && count('arrow') > 0) || Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > q.near || (q.when && !q.when()) || !archer()) continue;
    const key = 'quiver:' + id; if (flag(key) && (count('arrow') >= FEW || S.w.drops.some((d) => d.k.startsWith(key)))) continue;
    here.add(id); setFlag(key); Drops.spill(key, q.x, q.y ?? Zones[q.zone].groundAt(q.x, q.z, 1e9), q.z, q.zone, { loot: q.n.map((n) => ['arrow', n]), up: 0.1 });
  }
}
