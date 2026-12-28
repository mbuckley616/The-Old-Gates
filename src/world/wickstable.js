// The Old Gates — the horses of Hearthwick's stable (Session 3503).
// The inn's stable has nine stalls (`STALLS`, world/hearthwick.js) and until now nothing in them. Seven hold a horse, in
// a mix of coats, and two stand empty, as a working inn's stable does on any one morning; an eighth horse stands saddled
// at the hitching rail in the yard, a traveller's, come or going. They are `actors/horse.js`'s horses, put in as that
// file says a stall is filled: nobody's enemy, not ridden, not saved. Which stalls, which coats and the horse at the
// rail are this file's lists and nothing else's: change them here.
import { Horses } from '../actors/horse.js';
import { STALLS } from './hearthwick.js';
import { G, say } from '../game/ctx.js';
import { S, ownHorse } from '../game/state.js';
import { HORSES, PRICE, SALE, YARD } from '../game/horses.js';

/* The three for sale (Session 3578; Michael, 25 Dec 2026, "Buy one at the forest town's stable"): the bay, the grey and
   the black, `SALE`'s stalls. At each stall's door its horse's name and price are the prompt, and the page is
   ui/horsepage.js. Once you own one nobody asks about the other two, and the stall of the one you bought stands empty:
   it is out in the yard, saddled */
const FOR = Object.keys(SALE), keyOf = (i) => FOR.find((k) => SALE[k] === i) || null;
function buy(key, h) {
  if (G.control === false || !ownHorse(key, PRICE)) { say('deny'); return; }
  const p = G.player; G.control = false; p.vel.set(0, 0, 0);
  h.fadeTo(1, 0.6, () => {
    G.ride.ledOut(); p.yaw = G.cam.yaw = Math.atan2(-(YARD.x - p.pos.x), -(YARD.z - p.pos.z)); G.cam.init = false; G.control = true; h.fadeTo(0, 0.9);
    h.after(0.4, () => { G.emit('banner', 'The ' + HORSES[key].name, 'Yours, and saddled in the yard'); G.emit('save'); });
  });
}
function sale(out) {
  for (const key of FOR) { const s = STALLS[SALE[key]]; if (!s) continue;
    (out.spots ||= []).push({ id: 'wick:sale:' + key, x: s.door[0], z: s.door[1], y: s.y, r: 2.1, label: 'Look at the ' + HORSES[key].name + ', ' + PRICE + ' gold', when: () => !S.c.horse, act: (q, h) => G.Panels.open('horse', { key, buy: (k) => buy(k, h) }) }); }
}

/* stall (0 at the south end) and coat; 2 and 6 are empty */
export const STABLED = [[0, 'bay'], [1, 'grey'], [3, 'chestnut'], [4, 'brown'], [5, 'dun'], [7, 'black'], [8, 'piebald']];
/* the traveller's horse: at the nearer of the two hitching rails by the inn's east wall, facing it, saddled */
export const AT_RAIL = { id: 'wick:horse:rail', x: 350.25, z: 363.5, yaw: Math.PI / 2, coat: 'roan' };

function* build(g) {
  const made = [];
  for (const [i, coat] of STABLED) {
    const s = STALLS[i]; if (!s) continue;
    yield; made.push(Horses.add({ id: 'wick:horse:' + i, zone: s.zone, keep: { box: [s.x, s.z, Math.min(0.9, s.wide / 2 - 0.5), 1.3, s.yaw] }, x: s.x, z: s.z, yaw: s.yaw, coat, tack: false, when: keyOf(i) ? () => S.c.horse !== keyOf(i) : null }));
  }
  const r = AT_RAIL; made.push(Horses.add({ id: r.id, zone: 'deepwood', keep: { box: [r.x, r.z, 0.9, 1.3, r.yaw] }, x: r.x, z: r.z, yaw: r.yaw, coat: r.coat, tack: true }));
  for (const h of made) g.add(h.root);
  return made;
}

/* Tell the Deepwood of them: the one call in world/deepwood.js, after Hearthwick's own, whose stalls must stand first */
export function wickStable(def) {
  const build0 = def.build;
  def.build = function* (g, zone) { const out = yield* build0(g, zone); yield; out.wickHorses = yield* build(g); sale(out); return out; };
}
