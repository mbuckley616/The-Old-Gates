// The crew: who sails with you (Session 3953; docs/story/the-crew.md, Michael's A of 28 Dec 2026). THE RULES, and nothing that is drawn: the errands ashore stand in
// world/crew-ashore.js, the crew aboard in world/crew-aboard.js, where they sleep and eat in world/crew-berths.js, and every word is game/crew-words.js.
//   when          once your ship is afloat (game/one-tag.js). Three errands at Portclare, in any order. None of them is needed to sail, but one who takes her out short-handed is
//                 stopped once at the wheel and told what they go without (`stops`, ui/crewpage.js; Session 4055)
//   one of hers   is the world's flag `crew:<id>`, set by `signOn(id)` and by nothing else. They stay with the ship, and never fight ashore
//   Gervase       `crew:round`: 1 he is aboard, 2 to 4 that many floats less one gone round, 5 all four; `crew:home` she was tied up with him on her
//   Sera          `crew:watch`: you stood hers to the end. (Only where Ashenmoor has burned: until then she stands in it)
//   Idir          `S.c.sit`: which pots you have tasted; `crew:soup`: you found the bad one
//   the fourth    one of `FOURTH`, after the raid at the quay: game/crew-raid.js (and until one of them is chosen both are aboard: `staying`)
// WHO ELSE MAY BE ABOARD. `aboard()` is everybody who has a place in her, crew or not, and it is what the bunks, the chairs and the table ask. Two more kinds than the crew have one:
//   somebody who walks with you (`G.ally`), who has the guest's chair and the small room's bed while they are told to wait aboard;
//   and a passenger: a row of `RIDERS` (`rider(id, row)`), taken aboard by `takeAboard(id, harbour)` and put down by `setDown(id)`, which is called by itself when she is
//   tied up at that harbour with them on her. It is kept as the flag `rider:<id>`, the harbour's id. No quest uses it yet: docs/devlog/3953.md says how one would.
import { G } from './ctx.js';
import { S, flag, setFlag } from './state.js';
import { QUESTS, Talk, stage, setStage } from './quests.js';
import { MARKS } from '../world/layout.js';
import { LINE_MOOD } from './talkmood.js';
import { afloat, whole } from './one-tag.js';
import { sat, sit, sitter, sitterQuest } from './sitters.js';
import { errand } from './questmarks.js';
import { FINN, GERVASE, GERVASE_HOME, IDIR, SERA } from './crew-words.js';
import { Gangway } from '../world/gangway.js';
import { after, fadeTo } from './play.js';

export { afloat };
export const CREW = ['gervase', 'sera', 'idir'], Q = 'four_bunks', FLOATS = 4;
export const hers = (id) => afloat() && !!flag('crew:' + id), FOURTH = ['mildred', 'wilf'], hands = () => [...CREW, ...FOURTH].filter(hers);
/* the two who want the last bunk, from the raid until one of them has it */
export const fourth = () => FOURTH.find(hers) || null, staying = (id) => FOURTH.includes(id) && afloat() && !!flag('crew:raid') && !fourth();
export const round = () => (afloat() && !hers('gervase') ? Number(flag('crew:round')) || 0 : 0), burned = () => !!flag('burned');
export const SUPPER = [19, 20.5], atSupper = () => { const h = G.sky ? G.sky.hour : 12; return h >= SUPPER[0] && h < SUPPER[1]; };
/* she lies at a harbour, with her lines out and her sails in: read off the plank, however she came to be there */
export const tiedAt = () => (G.sail && G.sail.on && Gangway.at && !G.sail.set ? Gangway.at : null);
export const onDeck = (a = G.player) => !!(G.sail && G.sail.on && G.sail.ship && a && a.deck === G.sail.ship.deck);

/* ---- signing on */
export function signOn(id) { if (flag('crew:' + id)) return false; setFlag('crew:' + id); if (id === 'gervase') setFlag('crew:round', false); const n = CREW.filter(hers).length; G.emit('crew', id); G.emit('note', { gervase: 'Gervase', sera: 'Sera', idir: 'Idir', mildred: 'Mildred', wilf: 'Wilf' }[id] + ' has a bunk on your ship.', 'quest'); moveOn(); nextIs(id); if (n && !left().length && CREW.includes(id) && stage(Q) && stage(Q) < 100) setStage(Q, 100); G.emit('save'); return true; }

/* and who is next, in words, as one of them signs on (Session 4096) */
const NEXT = { gervase: 'Next, a carpenter. Gervase is by the harbour office at Portclare.', sera: 'Next, a lookout. Sera is on the quay at Portclare.', idir: 'Next, a cook. There is one at the end of the harbour arm at Portclare.' };
function nextIs(id) { const q = left()[0]; if (CREW.includes(id) && q) G.emit('note', NEXT[q], 'quest'); }

/* ---- anybody else who is carried */
export const RIDERS = {};
export function rider(id, row) { RIDERS[id] = { id, ...row }; }
export const riding = () => Object.keys(RIDERS).filter((id) => flag('rider:' + id));
export function takeAboard(id, to) { if (!RIDERS[id] || flag('rider:' + id)) return false; setFlag('rider:' + id, to); G.emit('rider', id, 'aboard', to); G.emit('save'); return true; }
export function setDown(id, at = tiedAt()) { if (!flag('rider:' + id)) return false; setFlag('rider:' + id, false); G.emit('rider', id, 'ashore', at); G.emit('save'); return true; }
/* the one who walks with you, told to wait on your ship */
export const allyWaits = () => !!(G.ally && !G.ally.dead && G.ally.waiting && onDeck(G.ally));
/* everybody with a place in her: { id, kind } */
export const aboard = () => [...hands().map((id) => ({ id, kind: 'crew' })), ...FOURTH.filter(staying).map((id) => ({ id, kind: 'stays' })), ...(round() && !hers('gervase') ? [{ id: 'gervase', kind: 'crew' }] : []), ...riding().map((id) => ({ id, kind: 'rider', to: flag('rider:' + id) })), ...(allyWaits() ? [{ id: S.c.beside, kind: 'ally' }] : [])];

/* ---- Gervase's round */
export const goRound = () => { if (!hers('gervase') && !round()) { setFlag('crew:round', 1); moveOn(); G.emit('save'); } };
export function float(n) { if (round() !== n) return false; setFlag('crew:round', n + 1); moveOn(); return true; }
/* a scrape: from the first float again; and on the way home, round the last one again */
export function scraped() { const n = round(); if (n < 2 || flag('crew:home')) return 0; const to = n > FLOATS ? FLOATS : 1; setFlag('crew:round', to); moveOn(); return to; }
export function cameHome() { if (round() <= FLOATS || flag('crew:home')) return false; setFlag('crew:home'); moveOn(); G.emit('save'); return true; }

/* ---- the quest, which only says who is where */
const mark = (id, o) => { MARKS['sitter_crew_' + id] = Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(o)), { zone: 'coast' }); return 'sitter_crew_' + id; };
const at = (k) => (G.crewAshore ? G.crewAshore.at(k) : { x: 598, z: 766 });
const M = {
  renaud: mark('renaud', { get x() { return evening() ? onSand().x : 442; }, get z() { return evening() ? onSand().z : 777; }, get room() { return evening() ? null : 'coast-harbour-office'; } }),
  gervase: mark('gervase', { get x() { return G.tagfolk ? G.tagfolk.gervase().x : 446.4; }, get z() { return G.tagfolk ? G.tagfolk.gervase().z : 781; } }), ship: mark('ship', { get x() { return G.sail && G.sail.on ? G.sail.x : 613; }, get z() { return G.sail && G.sail.on ? G.sail.z : 755; } }),
  float: mark('float', { get x() { return at('float').x; }, get z() { return at('float').z; } }), berth: mark('berth', { x: 606, z: 757 }), sera: mark('sera', { who: 'sera_crew', get x() { return at('sera').x; }, get z() { return at('sera').z; } }), idir: mark('idir', { who: 'idir_crew', get words() { return sat('idir:asked') ? 'Idir' : 'The cook'; } /* (nobody has told you his name yet) */, get x() { return at('idir').x; }, get z() { return at('idir').z; } }),
};
/* who may still be asked. Sera only where Ashenmoor has burned: until then she stands in it */
export const left = () => CREW.filter((id) => !hers(id) && (id !== 'sera' || burned()));
/* before any of the three, Renaud, who tied her up and has not told you where (Session 4131; `renaud:berth`, from the blow): until he has said it, or you have begun with one of them, or have taken her out */
export const owes = () => afloat() && !!sat('renaud:berth') && !flag('crew:sailed') && !(G.launch && G.launch.st.on) && left().length > 0;
export const heard = () => { sit('renaud:berth', false); begin(); moveOn(); };
G.on('region', (id) => { if (id === 'sea' && S.c && sat('renaud:berth')) sit('renaud:berth', false); });
const first = () => owes() && !CREW.some(hers) && !flag('crew:watch') && !sat('idir:asked'), onSand = () => (G.tagfolk && G.tagfolk.F.harbour ? G.tagfolk.F.harbour.pos : { x: 577.9, z: 844.3 });
/* ONE PERSON AT A TIME (Michael, 29 Dec 2026: "Is it always clear who to find next?" "Sera doesn't even show as having a quest"; Session 4096): whoever's errand you have begun, else the first of the
   three who has not said yes, in the order they stand along the harbour. The tracker, the compass and every map say that one; the others have a small mark each, and may be asked first all the same */
const next = () => { const n = round(); return n ? (flag('crew:home') ? 'home' : n > FLOATS ? 'berth' : n > 1 || onDeck() ? 'float' : 'ship') : G.crewAshore && G.crewAshore.watching() ? 'watch' : first() ? 'renaud' : left().includes('sera') && flag('crew:watch') ? 'sera' : left().includes('idir') && sat('idir:asked') ? (flag('crew:soup') ? 'idir' : 'soup') : left()[0] || 'none'; };
/* who it is, and the town, in words */
const evening = () => !!(G.launch && G.launch.evening()), FIND = {
  gervase: () => 'Ask Gervase, ' + (evening() ? 'on the sand' : 'by the harbour office') + ' at Portclare, to be your carpenter',
  sera: () => (flag('crew:watch') ? 'Offer Sera a bunk on your ship. She is on the quay at Portclare' : 'Ask Sera, on the quay at Portclare, to be your lookout'),
  idir: () => (flag('crew:soup') ? 'Offer Idir a bunk on your ship. He is at the end of the harbour arm at Portclare' : sat('idir:asked') ? 'Go back to Idir, at the end of the harbour arm at Portclare' : 'Ask the cook, at the end of the harbour arm at Portclare, to sail with you'),
};
errand(() => {
  if (stage(Q) !== 10 || (G.region !== 'coast' && !G.paused) || (G.crewAshore && G.crewAshore.watching())) return null; const n = next(); if (n === 'renaud') return null; const lead = n === 'soup' ? 'idir' : round() ? 'gervase' : n;
  return left().filter((id) => id !== lead).map((id) => { const o = MARKS['sitter_crew_' + id]; return { key: 'crew_find_' + id, name: 'Four Bunks', obj: FIND[id](), on: 'person', words: o.words || { gervase: 'Gervase', sera: 'Sera' }[id], who: o.who || id, x: o.x, z: o.z, zone: 'coast' }; });
});
const OBJ = { renaud: () => 'Talk to Renaud, the harbour master, ' + (evening() ? 'on the sand' : 'in his office') + ' at Portclare', ship: 'Take Gervase round the harbour. Go aboard your ship, and take the wheel', home: 'Gervase is on your ship. Talk to him', berth: 'Bring her home, and tie her up', float: () => 'Steer round the ' + ['first', 'second', 'third', 'last'][round() - 1] + ' float, and touch nothing', watch: 'Stand Sera’s watch until dawn', soup: 'Taste Idir’s three soups, and tell him which is bad', ...FIND, none: null };
const WHERE = { renaud: 'renaud', ship: 'ship', home: 'ship', berth: 'berth', float: 'float', watch: 'sera', soup: 'idir', gervase: 'gervase', sera: 'sera', idir: 'idir', none: 'berth' };
sitterQuest(Q, { name: 'Four Bunks', story: false, stages: {
  10: { get obj() { const o = OBJ[next()]; return typeof o === 'function' ? o() : o; }, get mark() { return M[WHERE[next()] || left()[0]]; }, log: 'She has four bunks and nobody in them. Somebody in Portclare might want one.' },
  100: { log: 'A carpenter, a lookout and a cook. One bunk is still empty.' } } });
export function moveOn() { if (G.hud) G.hud.trackDirty = true; }
/* it begins as she comes to rest, the evening she goes in (world/coast-launch.js; Session 4055). In a world where she floated before that: the first time you stand on her, or
   speak of it to any of the three. With nobody left to ask there is nothing to begin */
export const begin = () => { if (!afloat() || stage(Q) || !left().length) return false; setStage(Q, 10); return true; };

/* ---- the talk */
const W = (o) => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, { ...(n.tell ? { tell: [['', n.tell]] } : {}), say: [['', n.say]], opts: n.opts }]));
/* what is new each time you speak to one of them aboard: the first, the second, and from then on */
const times = (id) => Number(sat(id + ':days')) || 0, day = (id) => () => sit(id + ':days', times(id) + 1), quayside = (id) => () => hers(id) && !!tiedAt(), table = (id) => () => hers(id) && atSupper();
/* (a node's words are chosen before the visit is counted, `day`, and its answers after it) */
const spoken = (id) => ({ 'The second time': () => times(id) === 1, 'After that': () => times(id) > 1, 'The first time only': () => times(id) === 1, 'The second time only': () => times(id) === 2, 'After that only': () => times(id) > 2 });

/* asked on the evening of the launch, with the town on the sand about you: he goes in the dark between two moments, and not through a wall */
function goes() { if (!evening()) { goRound(); return; } const w = S.w, go = () => { if (S.w !== w) return; if (Talk.id) { after(0.2, go); return; } fadeTo(1, 0.6); after(0.8, () => { if (S.w === w) goRound(); fadeTo(0, 1); }); }; after(0.1, go); }
/* on the sand and on his bench he is the ship's (game/one-tag.js) until she floats. From then on he is asked, and asks you round the harbour, and says nothing else until you have taken him: he said "How's
   she steering?" every time he was spoken to all the evening of the launch, and every other time after it, with the tracker sending you to him (Michael, 29 Dec 2026; Session 4096) */
export const wireGervase = () => {
  const P = G.sitters.PEOPLE.gervase; if (!P || P.crewed) return; P.crewed = true; const add = W(GERVASE_HOME), two = Object.keys(add).filter((k) => P.words.nodes[k]); if (two.length) throw new Error('crew: his page has a ' + two); P.words = { ...P.words, nodes: { ...P.words.nodes, ...add } };
  for (const k in GERVASE_HOME) { const n = GERVASE_HOME[k]; P.nodes[k] = [n.say, n.opts.map((o) => [o[0], o[1]]), () => { if (k === 'home') { sit('gervase:launched'); sit('gervase:asked'); begin(); } if (k === 'home4') goes(); return 0; }, () => n.tell || '']; }
  const root = P.root; P.root = () => (!afloat() || hers('gervase') || (G.launch && G.launch.st.on) ? root() : round() ? 'hat' : !sat('gervase:asked') ? 'home' : 'again');
};
sitter('gervase_crew', { words: GERVASE, when: {
  'Aboard, and not begun': () => true, 'On the round': () => round() > 1, 'All four floats, and not tied up': () => round() > FLOATS, 'Home, and tied up': () => round() > FLOATS && !!flag('crew:home'),
  'He is one of the crew': () => hers('gervase'), 'At a quay': quayside('gervase'), 'At table': table('gervase'), ...spoken('gervase'),
}, does: { day: day('gervase'), yours: () => signOn('gervase') } });

const dark = () => { const h = G.sky.hour; return h >= 20 || h < 3; };
sitter('sera_crew', { words: SERA, when: {
  'You find her on the quay': () => true, 'You have asked, and gone away': () => !!sat('sera:asked'), 'She is asleep': () => !!(G.crewAshore && G.crewAshore.watching()), 'It is dawn': () => !!flag('crew:watch'), 'You have not asked her aboard': () => !!flag('crew:watch') && !!sat('sera:dawn'),
  'She is one of the crew': () => hers('sera'), 'At a quay': quayside('sera'), 'At table': table('sera'), 'It is dark': dark, 'It is not dark': () => !dark(), 'Gervase is aboard': () => hers('gervase'), ...spoken('sera'),
}, does: { first: begin, sleep() { sit('sera:asked'); }, dawn() { sit('sera:dawn'); }, go() { G.crewAshore && G.crewAshore.takeWatch(); }, you: () => signOn('sera'), day: day('sera') } });

/* what he makes of an evening (game/meals.js) */
const forSupper = () => G.meals && G.meals.next(), makes = (id) => { if (forSupper() !== id || !G.meals.asked()) G.meals.ask(id); };
export const POTS = ['one', 'two', 'three'], tasted = () => POTS.every((k) => sat('idir:' + k));
sitter('idir_crew', { words: IDIR, when: {
  'You come to his fire': () => true, 'He has asked you': () => !!sat('idir:asked'), 'You have tasted all three': tasted, 'You have found the bad one': () => !!flag('crew:soup'),
  'He is one of the crew': () => hers('idir'), 'At a quay': quayside('idir'), 'At table': table('idir'), 'Gervase is not aboard': () => !hers('gervase'), 'It is fish and limes': () => forSupper() === 'fish', 'It is red soup': () => forSupper() === 'soup', ...Object.fromEntries(['stew', 'fish', 'soup'].map((id) => ['It is something else than ' + id, () => forSupper() !== id])), ...Object.fromEntries(Object.entries(spoken('idir')).filter(([k]) => k !== 'The second time only')),
}, does: { stew: () => makes('stew'), fish: () => makes('fish'), soup: () => makes('soup'), first: begin, try() { sit('idir:asked'); moveOn(); }, one: () => sit('idir:one'), two: () => sit('idir:two'), three: () => sit('idir:three'), no1: again, no3: again, yes() { setFlag('crew:soup'); moveOn(); }, yours: () => signOn('idir'), day: day('idir') } });
/* a wrong guess: he wants all three tasted again before he will hear another */
function again() { for (const k of POTS) sit('idir:' + k, false); }

sitter('finn_quay', { words: FINN, when: { 'You have docked': () => true, 'Not for the first time': () => !!sat('finn:docked'), 'At night, on Sera’s watch': () => !!(G.crewAshore && G.crewAshore.watching()) }, does: { first() { sit('finn:docked'); }, bed() { G.crewAshore && G.crewAshore.sent(); } } });

LINE_MOOD.gervase_crew = { '*': 'dour', home: 'sad', worth: 'wry', bunk: 'pleased', yours: 'amused', day: 'noticing', hear: 'wary', nail: 'noticing', glad: 'pleased', table: 'pleased' };
LINE_MOOD.sera_crew = { '*': 'dour', first: 'wary', alive: 'sad', wagon: 'calm', kids: 'wry', guard: 'wary', sleep: 'tired', go: 'tired', dawn: 'noticing', all: 'wary', oar: 'amused', nothing: 'calm', ask: 'calm', window: 'amused', you: 'pleased', sorry: 'wry', six: 'pleased', under: 'wry', table: 'calm' };
LINE_MOOD.idir_crew = { '*': 'calm', first: 'dour', what: 'tired', hers: 'pleased', one: 'noticing', two: 'wary', which: 'wary', no1: 'sad', no3: 'amused', yes: 'pleased', why: 'wry', after: 'pleased', smoke: 'wry', yours: 'pleased', supper: 'pleased', forget: 'amused', table: 'pleased' };
LINE_MOOD.finn_quay = { '*': 'pleased', night: 'noticing', look: 'noticing', cross: 'calm', bed: 'calm' };

G.crew = { left, owes, heard, CREW, FOURTH, fourth, staying, FLOATS, SUPPER, RIDERS, POTS, afloat, whole, hers, hands, round, burned, signOn, rider, riding, takeAboard, setDown, aboard, allyWaits, goRound, float, scraped, cameHome, begin, tasted, tiedAt, onDeck, atSupper, next, Q, wire: wireGervase };
