// The jump-ins that lay out the eight treasures (Session 3859; game/treasures.js), handed to game/jumps.js as rows; the one before the
// chest on the ship on the rock is with that ship's own (game/perchjumps.js). The words are drafts.
import { S, drop, equip, give } from './state.js';
import { TREASURE } from './loot.js';
import { heightAt } from '../world/land.js';

const ORDER = ['swallow_bow', 'still_shield', 'rings_cloak', 'dawn_circlet', 'captains_needle', 'keepers_lantern', 'crag_gloves', 'otter_boots'];
const able = () => { S.c.glide = S.c.leap = true; S.c.bonus.mp = (S.c.bonus.mp || 0) + 40; S.c.skills.bow = [32, 0]; give('arrow', 20, true); give('ember', 6, true); };
export const treasureJumps = ({ blooded, at }) => ({
  treasures: { name: 'The eight treasures', what: 'On the grass by the road, the eight new things that lie at the end of eight hard ways, one found in each place and nowhere else. Walk over them to pick them up, then open your pack: each says what it does. Two wolves are on the road ahead for the bow, and you can glide.', hour: 10.5,
    say: 'Walk over them, then open your pack and put them on.', at,
    setup() {
      blooded(); able(); const f = [-Math.sin(at[2]), -Math.cos(at[2])];
      ORDER.forEach((id, i) => { const r = i >> 2, s = (i % 4 - 1.5) * 1.9, d = 5 + r * 2.6, x = at[0] + f[0] * d - f[1] * s, z = at[1] + f[1] * d + f[0] * s; drop({ k: 'jump:treasure:' + i, id, n: 1, x, y: +Math.max(0, heightAt(x, z)).toFixed(2), z, zone: 'vale', day: S.w.day }); });
    } },
  'treasures-night': { name: 'The treasures, worn, by night', what: 'The same place in the dark, with the lantern lit at your belt, the bow in your hand and the cloak, the gold circlet, the gloves and the boots on you. The other two are in your pack.', hour: 23,
    say: 'The lantern lights your way, with both hands free.', at,
    setup() { blooded(); able(); for (const id in TREASURE) give(TREASURE[id][0], 1, true); for (const id of ['swallow_bow', 'rings_cloak', 'dawn_circlet', 'keepers_lantern', 'crag_gloves', 'otter_boots']) if (!Object.values(S.c.equip).includes(id)) equip(id); } },
});
