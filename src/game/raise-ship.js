// What you do about a ship that is lost, or hurt (Session 4059; Michael's notes of 29 Dec 2026 on `ship-hull-sink`: "The harbormaster needs to be in a building ... clearly marked", "You should be given a quest").
// THE RULES AND THE WORDS; nothing is drawn here. The words are drafts, his to change.
//   raise_ship   begins as you are ashore, or on her, after she has gone down ('ashore', world/sinking.js) and is done as she floats at the quay ('afloat'). It says where she lies and who can raise her
//   mend_ship    begins as a hole is made in her. 10: boards over it. 20: made whole, at either harbour. Done as she is. A sinking puts it away
//                Both can be had again and again (`again`), pay nothing toward the level after the first time, and are told of in one line
//   Renaud       at his desk in the harbour office at Portclare: one door for all of it. While she is wrecked he has this talk; while she is hurt and lies at his quay, this one with a price; else his own (game/one-tag.js).
//                With goods lying by her there are two ways and he says both: raised now, his divers keep a third; or fetched by you first (`S.w.wreck.first`), and then the marks lead to the boatman and to her
import { G } from './ctx.js';
import { S, flag } from './state.js';
import { QUESTS, setStage, stage } from './quests.js';
import { sitterQuest } from './sitters.js';
import { WHAT } from './questmarks.js';
import { MARKS } from '../world/layout.js';
import { FULL, Hull } from '../world/hull.js';
import { Sinking, SINK } from '../world/sinking.js';
import { YARDS, cost, mend, raise, raising } from '../world/hullyard.js';
import { HARBOURS } from '../world/seachart.js';
import { REGIONS } from '../world/regions.js';

const R = 'raise_ship', M = 'mend_ship', OFFICE = 'coast-harbour-office';
export const lost = () => !!(Sinking.wreck && Sinking.wreck.home);
/* she lies at Portclare's quay, or near enough to be warped in to it */
const here = () => { const q = S.w.sea, h = HARBOURS.portclare; return flag('tied') === 'portclare' || Array.isArray(q) && Math.hypot(q[2] - h.x, q[3] - h.z) < 450; };
const hurt = () => Hull.has && !Sinking.down && Hull.hp < FULL - 0.5;
const again = (q) => { const c = S.c.quests[q]; if (c && c.s >= 100) { delete S.c.quests[q]; return true; } return false; };
const begin = (q, s) => { if (stage(q) && stage(q) < 100) return; again(q); setStage(q, s); };
const drop = (q) => { if (stage(q) && stage(q) < 100) { delete S.c.quests[q]; if (S.c.follow === q) delete S.c.follow; G.emit('quest', q, 0); if (G.hud) G.hud.trackDirty = true; } };

/* ---- the marks */
const first = () => lost() && !!Sinking.wreck.first && Sinking.goods() > 0, out = () => Sinking.ferry === 'wreck', o = REGIONS.coast.origin;
const mark = (id, at, on, words, who) => { MARKS['sitter_' + id] = Object.defineProperties({ zone: 'coast' }, Object.getOwnPropertyDescriptors(at)) /* (a getter is kept one) */; WHAT['sitter_' + id] = { on, words, who }; return 'sitter_' + id; };
const K = {
  office: mark('hull_office', { x: 442, z: 777, room: OFFICE }, 'person', 'The harbour master', 'renaud'), boat: mark('hull_boat', { x: 602.4, z: 762.5 }, 'person', 'The boatman'),
  goods: mark('hull_goods', { get x() { const q = Sinking.port(); return q[0]; }, get z() { const q = Sinking.port(); return q[2]; } }, 'thing', 'Your goods'),
};
MARKS.sitter_hull_wright = { zone: 'vale', x: YARDS.redmouth.x, z: YARDS.redmouth.z }; WHAT.sitter_hull_wright = { on: 'person', words: 'The shipwright' };
MARKS.sitter_hull_hole = { get zone() { return G.sail && G.sail.on ? G.sail.zone : 'sea'; }, get x() { return G.sail && G.sail.on ? G.sail.x : 0; }, get z() { return G.sail && G.sail.on ? G.sail.z : 0; } }; WHAT.sitter_hull_hole = { on: 'thing', words: 'Your ship' };
const afloatIn = () => (G.region === 'vale' ? 'sitter_hull_wright' : K.office);

sitterQuest(R, { name: 'Raise Your Ship', stages: {
  10: { get obj() { return !first() ? 'See the harbour master at Portclare. He can raise your ship' : out() ? 'Dive for your goods, on the sand beside your ship' : 'Get your goods from the wreck. A boatman on the south quay will row you out'; }, get mark() { return !first() ? K.office : out() || G.player && G.player.wet > 0.4 ? K.goods : K.boat; },
    log: 'My ship went down. The sea has set her on the sand off Portclare, where the whole town can see her. The harbour master there can have her raised.' },
  100: { log: 'She is up, and tied to the quay at Portclare. She smells of weed.' } } });
sitterQuest(M, { name: 'A Hole in Your Ship', stages: {
  10: { get obj() { const n = Hull.has ? Hull.holes().length : 1; return n > 1 ? 'Go below and nail boards over the ' + n + ' holes in your ship' : 'Go below and nail boards over the hole in your ship'; }, mark: 'sitter_hull_hole', log: 'She has a hole in her. There are boards and nails below.' },
  20: { obj: 'Have your ship mended, at the harbour office in Portclare or by the shipwright at Redmouth', get mark() { return afloatIn(); }, log: 'The boards are holding. Somebody should do it properly.' },
  100: { log: 'My ship is whole again.' } } });

G.on('hull', (h) => { if (!h || !Hull.has || Sinking.down) return; if (h.hp >= FULL - 0.5) { if (stage(M) > 0 && stage(M) < 100) setStage(M, 100); return; } if (h.hole) { if (stage(M) === 20) { S.c.quests[M].s = 10; if (G.hud) G.hud.trackDirty = true; } else begin(M, 10); } });
G.on('nailed', () => { if (stage(M) === 10 && !Hull.holes().length) setStage(M, 20); });
G.on('wreck', () => drop(M));
G.on('ashore', () => begin(R, 10));
G.on('afloat', () => { if (stage(R) > 0 && stage(R) < 100) setStage(R, 100); });
G.on('goods', () => { if (Sinking.wreck) Sinking.wreck.first = false; if (G.hud) G.hud.trackDirty = true; });

/* ---- his talk while there is something to be done about her: made as it is opened, so that the price in it is today's */
const leave = ['(You leave.)', null], gold = (n) => n + ' gold';
function wrecked() {
  const g = Sinking.goods(), q = raising(), poor = q.nights > 1, third = Math.floor(g / SINK.share), price = poor ? (q.gold ? 'all you have' : 'nothing') : gold(q.gold);
  const terms = poor ? 'It’s ' + gold(SINK.price) + ' to raise a ship. You haven’t got it. Give me what you have, and it will take three nights.' : 'I can raise her for ' + gold(q.gold) + '. She’ll be at the quay in the morning.';
  return { id: 'renaud', name: 'Renaud', title: 'Harbour Master', root: () => 'lost', nodes: {
    lost: ['That’s your ship on her side out there. ' + terms, g ? [['What about the goods I had aboard?', 'goods'], ['Raise her. (' + price + ')', 'divers'], leave] : [['Raise her. (' + price + ')', null, null, () => raise('portclare')], leave], null, () => 'He is looking out of the window.'],
    goods: ['They’re on the sand beside her. My divers can bring them up when they raise her, and they keep a third. Or you get them first, and keep the lot.', [['Raise her now. Your divers can have a third.', null, null, () => raise('portclare')], ['I’ll get them myself first.', 'self'], leave]],
    divers: ['Your goods are on the sand beside her. My divers will bring them up too, and they keep a third' + (third ? '. That’s ' + third + ' of your ' + g : '') + '.', [['Raise her now. They can have a third.', null, null, () => raise('portclare')], ['I’ll get them myself first.', 'self'], leave]],
    self: ['Swim out to her, or go with the boatman. He’s at the far end of the south quay, by the round tower. ' + (Sinking.wreck && Sinking.wreck.rowed ? '' : 'The first trip is free. ') + 'Come back when you have your goods.', [leave], () => { if (Sinking.wreck) { Sinking.wreck.first = true; if (G.hud) G.hud.trackDirty = true; G.emit('save'); } }],
  } };
}
function holed() {
  const all = cost(), have = Math.min(all, S.c.gold), n = Hull.holes().length;
  return { id: 'renaud', name: 'Renaud', title: 'Harbour Master', root: () => 'hurt', nodes: {
    hurt: [(n ? 'Your ship has a hole in her.' : 'Your ship’s been knocked about.') + ' We mend ships here. ' + (have >= all ? 'For ' + gold(all) + ' she’ll be good as new.' : have ? 'It’s ' + gold(all) + ' for all of it. For your ' + have + ' we’ll do what we can.' : 'It’s ' + gold(all) + '. Come back when you have some.'), have ? [['Mend her. (' + gold(have) + ')', null, null, mend], leave] : [leave]],
  } };
}
const talk = G.sitters.talk; G.sitters.talk = (id) => (id !== 'renaud' ? talk(id) : lost() ? wrecked() : hurt() && here() ? holed() : talk(id));
void QUESTS;
