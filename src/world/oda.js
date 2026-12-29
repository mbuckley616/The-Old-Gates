// Oda, who keeps the inn at Hearthwick (Session 3901; docs/story/the-deepwood-lines.md, section 2; every word she says is in game/wick-words.js).
// Her body, her day and her bed are the innkeeper's row of world/hearthwick-folk.js, and what an inn sells and the way to a place are still game/askway.js's:
// "A bed for the night." is the page's own door to that, and the answer everybody looks for ("I'm looking for a place.") stands beside it as it does at the
// other inns. What she knows of number nine costs ten gold (Session 3962).
import { G } from '../game/ctx.js';
import { S, pay } from '../game/state.js';
import { heard as heard9 } from '../game/tagnine.js';
import { TALK } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { give, sat, sit, sitter } from '../game/sitters.js';
import { burnt, rider, said } from '../game/wick.js';
import { ODA } from '../game/wick-words.js';
import { homeward } from './wat.js';

/* a line that is said once, and has not been, goes before any that is not (the page's section 13) */
const owed = () => !!rider() && !sat('oda:rider');
const heard = () => !!sat('oda:heard');
/* she asks what you saw once, and it ends on Dunstan, who has not been told: so it is not asked of one who has told him already (Session 3940) */
const done = () => !!sat('oda:burned') || !!sat('dunstan:dead');
export const Oda = sitter('oda', { words: ODA, when: {
  'The first time': () => true,
  'Any other time': () => !!sat('oda:met'),
  'You told Wat to sell: once': () => said() === 'sell' && !heard(),
  'You told Wat to keep them: once': () => said() === 'keep' && !heard(),
  'The quiet rider has come: once': owed,
  'You are going home because of the smoke': () => homeward() && !owed(),
  'You have seen Ashenmoor burned: once': () => burnt() && !done(),
  'Any time after that': () => burnt() && done() && !owed(),
  'you have not told Wat': () => !said(),
  'she has spoken of it, and you have not told Wat': () => !!sat('oda:horses') && !said(),   /* (nobody asks what is in a loft they have not heard of: Session 4058) */
  'Sorcha has told you about it, and you have not paid': () => !!sat('sorcha:nine') && !sat('oda:ghost'),   /* (Tag Nine: game/tagnine.js; Session 3962) */
  'you have ten gold': () => S.c.gold >= 10,
}, does: {
  first: () => sit('oda:met'),
  horses: () => sit('oda:horses'),
  mine: () => { if (!sat('oda:loaf')) { sit('oda:loaf'); give('bread'); } },
  sold: () => { sit('oda:met'); sit('oda:heard'); },
  kept: () => { sit('oda:met'); sit('oda:heard'); },
  smoke: () => sit('oda:met'),
  ghost: () => { if (!sat('oda:ghost') && pay(10)) { sit('oda:ghost'); heard9(); } },
  rider: () => { sit('oda:met'); sit('oda:rider'); },
  burned: () => { sit('oda:met'); sit('oda:burned'); },
} });

/* the inn's own page, under hers: its nodes are read when they are come to (game/askway.js is there only once a game is on), and are not hers to be counted by */
for (const k of ['hub', 'poor', 'list', 'told']) Object.defineProperty(Oda.nodes, k, { get: () => TALK.innkeeper && TALK.innkeeper.nodes[k] });
const BED = 'A bed for the night.', LOOKING = 'I’m looking for a place.' /* game/askway.js's own words */;
for (const n of Object.keys(Oda.nodes)) { const o = Oda.nodes[n][1], i = o.findIndex((q) => q[0] === BED); if (i < 0) continue; o[i][1] = 'hub'; o.splice(i + 1, 0, [LOOKING, 'list', () => !!(G.askway && G.askway.townHere())]); }

/* her face for each line: she sells everything, and is amused by most of it */
LINE_MOOD.oda = { '*': 'amused', horses: 'noticing', why: 'calm', loft: 'tired', any: 'calm', sold: 'pleased', kept: 'amused', smoke: 'wary', hub: 'pleased', poor: 'calm', list: 'noticing', told: 'calm', mine: 'pleased', rider: 'wry', burned: 'afraid', bram: 'sad', dunstan: 'sad', after: 'tired' };
