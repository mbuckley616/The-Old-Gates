// The Old Gates — the horses of Hearthwick's stable (Session 3503).
// The inn's stable has nine stalls (`STALLS`, world/hearthwick.js), and since Session 3901 every one is full. Three hold
// the horses Wat sells. The other six, and three more in the paddock by the brook, were left by riders who took a fresh one
// north and have not come back: "Six in here, three in the field. All eating." An old grey stands at the further hitching
// rail, his own; a saddled roan at the nearer one is a traveller's. They are `actors/horse.js`'s horses, put in as that
// file says a stall is filled: nobody's enemy, not ridden, not saved. Told to sell, the nine are gone; told to keep them,
// the grey is (game/wick.js). After the fire eight of the nine are lent: they stand on a rope and then are gone (world/wickafter.js, which moves them; Session 3929). Which stalls, which coats and whose is whose are this file's lists and nothing else's.
import { Horses } from '../actors/horse.js';
import { PADDOCK, STALLS } from './hearthwick.js';
import { GREY } from './wicktown.js';
import { after, town } from '../game/wick.js';
import { G, say } from '../game/ctx.js';
import { S, ownHorse } from '../game/state.js';
import { HORSES, PRICE, SALE, YARD } from '../game/horses.js';
import { Talk } from '../game/quests.js';
import { trades } from '../game/trade.js';
import { fadeTo, after as later } from '../game/play.js';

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
    (out.spots ||= []).push({ id: 'wick:sale:' + key, x: s.door[0], z: s.door[1], y: s.y, r: 2.1, label: 'Trade: the ' + HORSES[key].name + ', ' + PRICE + ' gold', trade: { only: true }, when: () => !S.c.horse, act: (q, h) => G.Panels.open('horse', { key, buy: (k) => buy(k, h) }) }); }
}

/* and by the man himself, whose they are to sell (Session 4090): the same page, the first of the three marked */
trades('wat', { word: 'Trade', why: () => (S.c.horse ? 'you have a horse already' : ''), open: () => G.Panels.open('horse', { key: FOR[0], buy: (k) => { Talk.close(); buy(k, { fadeTo, after: later }); } }) });

/* stall (0 at the south end), coat, and for a horse somebody has left what is on its tag. All nine are full (Session 3901; docs/story/the-deepwood-lines.md):
   the three that are Wat's to sell, and six whose riders went north and said when they would be back. One of the six is as it was left, saddled */
export const STABLED = [[0, 'bay'], [1, 'grey'], [2, 'whiteface', 'A week'], [3, 'chestnut', 'Till Stoneday'], [4, 'brown', 'Two nights'], [5, 'dun', 'Don’t unsaddle him'], [6, 'roan', 'A week'], [7, 'black'], [8, 'piebald', 'A week']];
/* the other three who were left, in the paddock by the brook, whose gate is shut on them (world/wicktown.js): clear of its shelter and its trough */
const field = () => ({ box: [PADDOCK.x, PADDOCK.z + 2.4, PADDOCK.hx - 1, PADDOCK.hz - 3.6, 0] });
export const FIELDED = [[0, 331, 342, 1.2, 'dun', 'graze', 'Back by supper'], [1, 341, 344.5, -2.0, 'chestnut', 'curious', null], [2, 346.5, 339, 0.4, 'brown', 'graze', null]];
/* there until they are sold, and then not (game/wick.js says when it turns) */
const held = () => town() !== 'sell';
/* the eight he lends, in the order they stand on the rope, first to last: the saddled dun and Two Nights are ridden, and the last carries a bag. The ninth, the mare
   in the stall at the north end, stays: which of the nine she is, is a first guess */
export const LENT = ['wick:horse:5', 'wick:horse:4', 'wick:horse:2', 'wick:field:1', 'wick:horse:3', 'wick:field:0', 'wick:field:2', 'wick:horse:6'];
const here = (id) => (LENT.includes(id) ? () => held() && !(town() === 'keep' && after() === 'gone') : held);
/* the traveller's horse: at the nearer of the two hitching rails by the inn's east wall, facing it, saddled */
export const AT_RAIL = { id: 'wick:horse:rail', x: 350.25, z: 363.5, yaw: Math.PI / 2, coat: 'roan' };

function* build(g) {
  const made = [];
  for (const [i, coat, tag] of STABLED) {
    const s = STALLS[i]; if (!s) continue;
    yield; made.push(Horses.add({ id: 'wick:horse:' + i, zone: s.zone, keep: { box: [s.x, s.z, Math.min(0.9, s.wide / 2 - 0.5), 1.3, s.yaw] }, x: s.x, z: s.z, yaw: s.yaw, coat, tack: i === 5, when: keyOf(i) ? () => S.c.horse !== keyOf(i) : here('wick:horse:' + i) })); made[made.length - 1].tag = tag || null;
  }
  const r = AT_RAIL; made.push(Horses.add({ id: r.id, zone: 'deepwood', keep: { box: [r.x, r.z, 0.9, 1.3, r.yaw] }, x: r.x, z: r.z, yaw: r.yaw, coat: r.coat, tack: true }));
  for (const [i, x, z, yaw, c, habit, tag] of FIELDED) { yield; const h = Horses.add({ id: 'wick:field:' + i, zone: 'deepwood', keep: field(), x, z, yaw, coat: c, tack: false, habit, when: here('wick:field:' + i) }); h.tag = tag || null; made.push(h); }
  /* Wat's own old grey, nineteen, who is not the grey for sale: at the further rail until he goes to a farm to pay for the oats */
  yield; made.push(Horses.add({ id: 'wick:grey', zone: 'deepwood', keep: { box: [GREY.x, GREY.z, 0.9, 1.3, GREY.yaw] }, x: GREY.x, z: GREY.z, yaw: GREY.yaw, coat: 'grey', tack: false, when: () => town() !== 'keep' }));
  for (const h of made) g.add(h.root);
  return made;
}

/* Tell the Deepwood of them: the one call in world/deepwood.js, after Hearthwick's own, whose stalls must stand first */
export function wickStable(def) {
  const build0 = def.build;
  def.build = function* (g, zone) { const out = yield* build0(g, zone); yield; out.wickHorses = yield* build(g); sale(out); return out; };
}
