// The raid at the quay, and who gets the last bunk (docs/story/the-crew.md, parts 4 to 6; the page is Michael's A of 28 Dec 2026). THE RULES, and nothing that is drawn: the fight is
// world/quayraid.js's, where the two of them are aboard is world/crew-aboard.js's, and every word is game/crew-raid-words.js's. All of it is the world's:
//   `crew:warned`   Sera has told you to sleep aboard: once all three are of the crew and she lies at Portclare
//   `crew:raid`     their captain is beaten and her prisoner untied. Mildred and Wilf are both on your ship from then until one of them has the bunk (`staying`, game/crew.js)
//   `crew:six`      everybody has eaten at one table. Until then neither can be given it: a choice between two people, and not two labels
//   `crew:<id>`     as with the other three (`signOn`): Mildred or Wilf. It is given at Portclare, where the other can go ashore, and there is no swapping
import { G } from './ctx.js';
import { S, flag, setFlag } from './state.js';
import { Talk, stage, setStage } from './quests.js';
import { MARKS } from '../world/layout.js';
import { LINE_MOOD } from './talkmood.js';
import { CREW, FOURTH, afloat, atSupper, fourth, hers, moveOn, signOn, staying, tiedAt } from './crew.js';
import { sat, sit, sitter, sitterQuest } from './sitters.js';
import { CRIES, DONE, MILDRED, WILF } from './crew-raid-words.js';
import { after, fadeTo } from './play.js';

export const LAST = 'last_bunk', PORT = 'portclare', NIGHT = [21.5, 4.5];
const crewed = () => afloat() && CREW.every(hers), hour = () => (G.sky ? G.sky.hour : 12);
/* she has been warned of them and they have not been: tonight, or any night after */
export const owed = () => crewed() && !flag('crew:raid') && !fourth(), night = () => hour() >= NIGHT[0] || hour() < NIGHT[1];
export const supped = () => !!flag('crew:six');

const mark = (id, o) => { MARKS['sitter_bunk_' + id] = Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(o)), { zone: 'coast' }); return 'sitter_bunk_' + id; };
const SHIP = mark('ship', { get x() { return G.sail && G.sail.on && G.zone === G.sail.zone ? G.sail.x : 613; }, get z() { return G.sail && G.sail.on && G.zone === G.sail.zone ? G.sail.z : 755; } });
const WAITS = 'Sleep aboard your ship at Portclare, or wait there after dark';
sitterQuest(LAST, { name: 'The Last Bunk', story: false, stages: {
  10: { obj: WAITS, mark: SHIP, log: 'Sera has seen a black boat go past the harbour twice. She thinks it will come for the ship tonight.' },
  20: { get obj() { return G.quayraid && G.quayraid.on ? 'Beat the raiders’ captain' : WAITS; }, mark: SHIP, log: 'They came over the rail in the dark.' },
  30: { get obj() { return !sat('mildred:heard') ? 'Talk to Mildred, their captain' : 'Untie the man on their boat'; }, mark: SHIP, log: 'Their captain is called Mildred. There is a man tied to the mast of her boat.' },
  40: { obj: 'Sit down to supper on your ship, at seven in the evening', mark: SHIP, log: 'Mildred the raider and Wilf the trader are both on your ship. Both come from the Mark, across the sea, and both want a way home. There is one bunk.' },
  50: { obj: 'Tell Mildred or Wilf that the last bunk is theirs, at Portclare', mark: SHIP, log: 'All of you have eaten at one table. One of them can stay. It cannot be changed afterwards.' },
  100: { get log() { return DONE[fourth() || 'wilf']; } } } });
const to = (n) => { if ((stage(LAST) || 0) < n) setStage(LAST, n); moveOn(); };

/* ---- what happens, in order */
export function warn() { if (flag('crew:warned') || !owed()) return; setFlag('crew:warned'); G.emit('note', `${CRIES.warn[0]}: “${CRIES.warn[1]}”`, 'said'); to(10); G.emit('save'); }
export const begun = () => { setFlag('crew:warned'); to(20); }, beaten = () => to(30);
/* driven off without being beaten: another night */
export const lost = () => moveOn();
export function over() { setFlag('crew:raid'); to(40); G.emit('note', DONE.morning, 'quest'); G.emit('save'); }
export function ate() { if (supped() || !FOURTH.every(staying)) return; setFlag('crew:six'); to(50); }
/* the bunk given: the other goes ashore, in the dark between two moments */
let giving = false;
function give(id) { if (giving || !staying(id)) return; giving = true; const go = () => { if (Talk.id) { after(0.2, go); return; } fadeTo(1, 0.6); after(0.9, () => { giving = false; signOn(id); setFlag('crew:refused', S.w.day); if (stage(LAST)) setStage(LAST, 100); G.emit('note', DONE[id], 'quest'); if (G.crewmates) G.crewmates.settle(); G.emit('save'); fadeTo(0, 1); }); }; go(); }

/* ---- the talk */
const times = (id) => Number(sat(id + ':days')) || 0, day = (id) => () => sit(id + ':days', times(id) + 1), here = () => tiedAt() === PORT;
const spoken = (id) => ({ 'The second time': () => times(id) === 1, 'After that': () => times(id) > 1 }), chooses = (id) => ({ 'You have all had supper': () => staying(id) && supped(), 'She lies at Portclare': here, 'She is somewhere else': () => !here() });
sitter('mildred_crew', { words: MILDRED, when: {
  'She is beaten': () => true, 'She has sent you to her boat': () => !!sat('mildred:heard'), 'She is waiting to hear': () => staying('mildred'), ...chooses('mildred'),
  'She is one of the crew': () => hers('mildred'), 'At a quay': () => hers('mildred') && !!tiedAt(), 'At table': () => hers('mildred') && atSupper(), ...spoken('mildred'), 'The first time only': () => times('mildred') === 1,
}, does: { home() { sit('mildred:heard'); moveOn(); }, yours: () => give('mildred'), day: day('mildred') } });
const stalled = () => hers('mildred');
sitter('wilf_crew', { words: WILF, when: {
  'He is tied up': () => true, 'He is waiting to hear': () => staying('wilf'), ...chooses('wilf'),
  'He is one of the crew': () => hers('wilf'), 'At a quay': () => hers('wilf') && !!tiedAt(), 'At table': () => hers('wilf') && atSupper(), 'He has his stall': stalled, 'He has told you of his cart': () => !!sat('wilf:cart'), ...spoken('wilf'),
}, does: { name() { sit('wilf:cart'); }, lose() { sit('wilf:cart'); }, free() { if (G.quayraid) G.quayraid.free(); }, yours: () => give('wilf'), day: day('wilf'), stall: day('wilf'), shop() { const w = () => { if (Talk.id) after(0.15, w); else if (G.Panels && stalled()) G.Panels.open('shop', 'wilf-stall'); }; after(0.15, w); } } });
LINE_MOOD.mildred_crew = { '*': 'amused', beaten: 'pleased', why: 'calm', asked: 'noticing', wait: 'wry', steal: 'pleased', can: 'calm', sorry: 'noticing', sure: 'noticing', yours: 'pleased', song: 'pleased', quay: 'wary', table: 'pleased' };
LINE_MOOD.wilf_crew = { '*': 'calm', tied: 'wary', name: 'sad', free: 'pleased', wait: 'noticing', ask: 'noticing', lose: 'sad', want: 'sad', sure: 'noticing', yours: 'pleased', cart: 'sad', table: 'pleased', bunk: 'calm' };
G.bunk = { LAST, owed, night, supped, warn, begun, beaten, lost, over, ate, give, stage: () => stage(LAST) };
