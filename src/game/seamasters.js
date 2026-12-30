// The masters of the trading ships talk (Session 3937; Michael, 28 Dec 2026: "Expected a small list of dialog options, including Barter, not just jumping straight into trade"). Every line here is a draft.
//   One tree (`TALK.seamaster`) and four who speak in it, two of each people; which of them has a ship goes by the ship's own name. What each says of where they are bound is that ship's own way, and what
// is wanted there is game/wares.js's and `SCARCE`'s, so that nobody can say what is not so. A place worth seeing is one of the sea chart's that you have not found: the nearest, one a ship, and it is
// marked on the chart as one seen from far off is.
//   `ERRANDS` is where a master may ask something of you later (his own thought of the same day, ferrying people from island to island): a row is an answer of the talk, [label, node, when, do], offered before the
// farewell. It is empty, and nothing reads it but the list below
import { G } from './ctx.js';
import { S, chartMark } from './state.js';
import { TALK } from './quests.js';
import { SELLERS } from './sellers.js';
import { SCARCE, TO, Trader } from './seatrader.js';
import { startTalk } from './play.js';
import { trades } from './trade.js';
import { rng } from '../core/util.js';
import { SEA } from '../world/sea.js';
import { THINGS } from '../world/seachart.js';

export const ERRANDS = [];
/* where a way comes from, as a master says it */
const FROM = { north: 'the Coast', south: 'Aurenne', west: 'the Coast', east: 'the Mark', over: 'Aurenne', back: 'the outer isles', coastwise: 'Portclare', homeward: 'the Coast' };
/* told to one who has not seen them. The low green island is never told of: it does not stay where it is said to be */
export const SIGHTS = {
  light: 'There is a lighthouse with no light, square in the middle of the crossing. We go round it by the stars.',
  perch: 'There is a ship up on a rock. Up on it, forty metres over the water, with her sails set. No, I had not been drinking.',
  town: 'A church tower stands out of the sea on the western side, and the water round it lies flat in any wind. We do not anchor there.',
  rings: 'Far to the north are five rings of stone, each on a rock of its own. The gulls go up through them and never beat a wing.',
  fog: 'There is a fog to the west that has not moved in my lifetime. We heard bells in it once. Nobody aboard likes to talk about it.',
  ice: 'We passed ice, far up in the north. Blue, and high as a tower. In summer. I sat up all night, listening for more of it.',
};
const WHO = {
  aurenne: [
    { hello: 'Be welcome aboard. Mind the wet paint, and mind my cousin, who will try to sell you the rail you are leaning on. What can I do for you?', again: 'Still aboard? Good. What else?', from: 'Four days from', bound: 'and bound for', want: 'They are short of', pay: 'Bring me any of that and I will pay you well for it. They will pay me better.', none: 'Everything out here that I know of, you have seen already. You should be telling me.', mark: 'Give me your chart. There.', bye: 'A fair wind to you.' },
    { hello: 'You walk my deck as if you had paid for it. I like that. The hold is open. What do you need?', again: 'Yes?', from: 'Out of', bound: 'and we make for', want: 'What sells there is', pay: 'I will buy it from you out here and pay well. Nobody takes a tax at sea.', none: 'You have been to every place I know. I only ever sail round them.', mark: 'I have drawn it on your chart. The line is a little unsteady. So was I.', bye: 'Go well. Tell them who treated you fairly.' },
  ],
  gate: [
    { hello: 'Morning, or whatever it is. We don’t get many walk aboard. What are you after?', again: 'What else, then?', from: 'We’re out of', bound: 'and going to', want: 'They’ll want', pay: 'If you’ve any of that, I’ll give you a good price. Saves me hunting for it.', none: 'You’ve seen more of it than I have. I just carry fleeces.', mark: 'Hold your chart still. There, that’s it.', bye: 'Go on, then. Mind how you go.' },
    { hello: 'You’re not from the harbour office, are you? Good. Have a look at what we’ve got, or sit down a minute. Nobody’s in a hurry.', again: 'Go on.', from: 'Left', bound: 'and we’ll see', want: 'What they can’t get enough of is', pay: 'I’d take it off your hands for a fair bit over what a shop would.', none: 'No, you’ve had all my stories. Come back when I’ve seen something.', mark: 'I’ve put a cross on your chart. Don’t blame me if you go.', bye: 'Safe home.' },
  ],
};
const run = () => Trader.q || '', me = () => { const n = talking.npc, L = WHO[n.people]; return L[Math.floor(rng('sea:master:' + run())() * L.length)]; };
const talking = { npc: null, told: new Map() };
/* the place this ship tells of: the nearest to where she is that you have not found; the same one for as long as she lies here */
function sight() {
  const id = run(); if (talking.told.has(id)) return talking.told.get(id); const O = SEA.origin, C = S.w.chart || {}, p = G.player.pos;
  const k = Object.keys(SIGHTS).filter((q) => !C[q]).map((q) => [Math.hypot(THINGS[q].x - O[0] - p.x, THINGS[q].z - O[1] - p.z), q]).sort((a, b) => a[0] - b[0])[0]; const got = k ? k[1] : null; talking.told.set(id, got); return got;
}
const ask = [['Where have you come from, and where are you bound?', 'way'], ['Is there anything out here worth seeing?', 'sight']], leave = ['Farewell.', 'bye'];
const list = () => [...ask, ...ERRANDS, leave];
TALK.seamaster = { name: 'The Master', title: '', root: () => 'hub', nodes: {
  get hub() { return [() => me().hello, list()]; },
  get more() { return [() => me().again, list()]; },
  way: [() => { const m = me(), h = Trader.hold; return `${m.from} ${FROM[talking.npc.way] || 'the Coast'}, ${m.bound} ${TO[h.to]}. ${m.want} ${SCARCE[h.to].says}.\n\n${m.pay}`; }, [['Something else.', 'more']]],
  sight: [() => { const k = sight(); return k ? SIGHTS[k] : me().none; }, [['Would you mark it on my chart?', 'mark', () => { const k = sight(); return !!k && !(S.w.chart || {})[k]; }], ['Something else.', 'more']]],
  mark: [() => me().mark, [['Thank you.', 'more']], () => { const k = sight(); if (k && !(S.w.chart || {})[k]) { chartMark(k, 1, THINGS[k].x, THINGS[k].z); G.emit('note', 'Drawn on your chart.'); } }],
  bye: [() => me().bye, null],
} };
/* the one at the hatch, as the talk and its view ask of one who is spoken to; where they stand goes with the ship under them */
function dress(b) { const m = b.master; if (!m.pos) { m.pos = b.deck.pos.clone(); m.scale = m.scale || 1; } m.pos.set(m.wx, m.wy, m.wz); m.people = b.people; m.way = b.q.way; m.shop = 'sea-' + b.people; m.name = 'The Master'; m.title = b.people === 'aurenne' ? 'Of a Compact trader' : 'Of a Gatelands trader'; return m; }
for (const id of ['sea-aurenne', 'sea-gate']) { const s = SELLERS[id].spot; s.label = 'Talk to the master'; s.act = () => { const b = Trader.at; if (!b || !b.master) return; Trader.stock(b.q); talking.npc = dress(b); startTalk('seamaster', talking.npc); }; }
/* and sells and buys by the key for it, before them or as they talk (Session 4090) */
trades('seamaster', { word: 'Trade', why: () => '', when: () => !!(Trader.at && Trader.at.master), open: () => { const b = Trader.at; Trader.stock(b.q); G.Panels.open('shop', 'sea-' + b.people); } });
for (const id of ['sea-aurenne', 'sea-gate']) SELLERS[id].spot.trade = () => G.trade.of('seamaster');
/* spoken to, they rise and fall with their deck; called away (a raid, a blow, your own sail), the talk is over */
export function follow() { const n = talking.npc; if (!n) return; if (!G.talking) { talking.npc = null; return; } const b = Trader.at; if (b && b.master === n) n.pos.set(n.wx, n.wy, n.wz); }
G.seamasters = { follow, talking, WHO, SIGHTS, ERRANDS };
