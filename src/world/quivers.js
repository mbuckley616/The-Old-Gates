// Arrows laid before the first act's long fights, for one who shoots (Session 3775). An arrow in a body is lost until it falls, and a
// boss is one body: read well, the gargoyle takes 40 to 50 of them, the giant 60, the Sky Leviathan 100 and the Faolchú 90, and nobody
// sells any past Ashenmoor or in it once it has burned. So a bundle or two lies on the way in to each. Once a world, a row of its ground
// as any dropped thing is (game/drops.js), and only for a character who has a bow: nobody else is shown arrows. In the act only.
import { G } from '../game/ctx.js';
import { S, ITEMS, flag, setFlag } from '../game/state.js';
import { Drops } from '../game/drops.js';
import { Zones } from './collide.js';

/* the zone, where, the floor it lies on (none: the ground), how near you come before it is laid, how many bundles and of how many */
export const QUIVERS = {
  farm: { zone: 'vale', x: -494, z: 336, near: 60, n: [12, 12] },   /* four men at level 1, and what the crypt left in the quiver (Session 3799) */
  gargoyle: { zone: 'gate2', x: 0, z: -4.4, near: 30, n: [10, 10] },
  giant: { zone: 'iron-embers', x: 90.6, y: -33.82, z: 0, near: 14, n: [15, 15] },
  leviathan: { zone: 'gate', x: 0, y: 0, z: -186, near: 60, n: [20, 20, 20] },
  faolchu: { zone: 'vale', x: -141, z: 153.4, near: 60, n: [20, 20], when: () => flag('burned') },
};
const archer = () => S.c.inv.some(([id, n]) => n > 0 && ITEMS[id] && ITEMS[id].hand === 'bow');
/* once a frame while the act is on (world/act-one-people.js) */
export function layQuivers() {
  const p = G.player; if (!p || p.dead) return;
  for (const id in QUIVERS) {
    const q = QUIVERS[id]; if (q.zone !== G.zone || flag('quiver:' + id) || Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > q.near || (q.when && !q.when()) || !archer()) continue;
    setFlag('quiver:' + id); Drops.spill('quiver:' + id, q.x, q.y ?? Zones[q.zone].groundAt(q.x, q.z, 1e9), q.z, q.zone, { loot: q.n.map((n) => ['arrow', n]), up: 0.1 });
  }
}
