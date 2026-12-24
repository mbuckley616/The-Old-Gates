// The Old Gates — the horses of Hearthwick's stable (Session 3503).
// The inn's stable has nine stalls (`STALLS`, world/hearthwick.js) and until now nothing in them. Seven hold a horse, in
// a mix of coats, and two stand empty, as a working inn's stable does on any one morning; an eighth horse stands saddled
// at the hitching rail in the yard, a traveller's, come or going. They are `actors/horse.js`'s horses, put in as that
// file says a stall is filled: nobody's enemy, not ridden, not saved. Which stalls, which coats and the horse at the
// rail are this file's lists and nothing else's: change them here.
import { Horses } from '../actors/horse.js';
import { STALLS } from './hearthwick.js';

/* stall (0 at the south end) and coat; 2 and 6 are empty */
export const STABLED = [[0, 'bay'], [1, 'grey'], [3, 'chestnut'], [4, 'brown'], [5, 'dun'], [7, 'black'], [8, 'piebald']];
/* the traveller's horse: at the nearer of the two hitching rails by the inn's east wall, facing it, saddled */
export const AT_RAIL = { id: 'wick:horse:rail', x: 350.25, z: 363.5, yaw: Math.PI / 2, coat: 'roan' };

function build(g) {
  const made = [];
  for (const [i, coat] of STABLED) {
    const s = STALLS[i]; if (!s) continue;
    made.push(Horses.add({ id: 'wick:horse:' + i, zone: s.zone, keep: { box: [s.x, s.z, Math.min(0.9, s.wide / 2 - 0.5), 1.3, s.yaw] }, x: s.x, z: s.z, yaw: s.yaw, coat, tack: false }));
  }
  const r = AT_RAIL; made.push(Horses.add({ id: r.id, zone: 'deepwood', keep: { box: [r.x, r.z, 0.9, 1.3, r.yaw] }, x: r.x, z: r.z, yaw: r.yaw, coat: r.coat, tack: true }));
  for (const h of made) g.add(h.root);
  return made;
}

/* Tell the Deepwood of them: the one call in world/deepwood.js, after Hearthwick's own, whose stalls must stand first */
export function wickStable(def) {
  const build0 = def.build;
  def.build = (g, zone) => { const out = build0(g, zone) || {}; out.wickHorses = build(g); return out; };
}
