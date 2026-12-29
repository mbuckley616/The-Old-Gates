// The places at sea as the chart knows them (Session 3907; Michael, 28 Dec 2026: "we should have tooltips for when we hover over
// locations that are both discovered & undiscovered"). ui/seachart-ink.js draws them; ui/mapslip.js lays the slip beside one that is
// pointed at. A NEW PLACE IS ONE ROW of `PLACES`, and brings all of its own:
//   see, foot   metres: from how far off it is known for what it is, by day in clear air; and how near its middle one stands on it
//   name, side  its name as the chart letters it, and to which side of its sign; `lit`: the lighthouse's, once it burns
//   heard       what a sailor says of that water, before one has set foot there. It names nothing and gives nothing away
//   danger()    what in truth is there now that can hurt you: rows of { k, at } (an enemy's kind, and how many come at once),
//               or { share } (what each touch takes of your health, by something that cannot be fought). None: nothing there does
//   been()      what one who has stood there writes of it, in their own voice. Two or three sentences
//   done()      nothing is left to do there: read off the place's own flags
//   hint()      what is left, only where the player has seen it already; else '' and the slip says `MORE`
// Every word here is a draft of Session 3907's, no line over forty words (its entry lists them for Michael).
import { G } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { TREASURE, treasureLeft } from '../game/loot.js';
import { hasMove } from '../game/earned.js';
import { QUESTS, active } from '../game/quests.js';
import { GRADES, ODDS, odds } from '../game/grades.js';
import { theirs } from '../game/challenge.js';
import { KINDS } from '../actors/foes.js';
import { MARKS } from './layout.js';
import { regionOf } from './regions.js';
import { HARBOURS } from './seachart.js';
import { berthAt } from './gangway.js';
import { SLEEPER } from './fogcrew.js';

/* a chest of a place has been opened, and its treasure with it */
const had = (id) => !!S.w.taken['chest:' + id] && !(TREASURE[id] && treasureLeft({ id, treasure: true }, S.w.taken));
const iceDead = () => !flag('icebound') || !!S.w.dead['icebound:0'];

export const PLACES = {
  light: { see: 1500, foot: 75, name: 'The Dark Lighthouse', lit: 'The Lighthouse', side: 'n',
    heard: 'A black rock, square in the middle of the crossing. Every ship steers by the stars there, and none of them should have to.',
    been: () => (flag('lit:light') ? 'I lit the lamp at the top, and it has burned every night since. Ships far out show a light back to it. Mine can lie at the quay on the sheltered side.' : 'A tower on a bare rock, half its stairs fallen into the sea. Somebody kept a lamp at the top of it once. My ship can lie at the quay on the sheltered side.'),
    done: () => !!flag('lit:light') && had('sea-light'), hint: () => (flag('lit:light') ? '' : 'It still stands dark.') },
  perch: { see: 1300, foot: 40, name: 'The Ship on the Rock', side: 's',
    heard: 'Old hands look up as they pass here. Ask them at what, and they find something to do below.',
    been: () => 'A whole ship, forty metres up a pillar of rock, with her sails full and nowhere to go. I saw nobody aboard, and nothing to say how she got there.',
    done: () => had('sea-perch') },
  town: { see: 800, foot: 270, name: 'The Drowned Town', side: 'n',
    heard: 'The water lies flat here whatever the wind is doing. Swim in it if you like. I would not.',
    danger: () => [{ share: 0.09 }] /* (they take hold and drown one, and strike nothing: a guess at what that is worth. six of them are still there when it is done: world/sea-dead-chase.js) */,
    been: () => 'A church tower leaning out of the sea, and streets under the water all round it. Rocks keep a ship off the tower, but she can tie up at the flat one across from it. The people who lived here have not all left.',
    /* (what lies in the streets asks for diving, which is a test on its links: without it nobody can have it, and it is not asked for) */
    done: () => hasMove('uisce', 'sprint') && had('sea-town') && (!flag('dive') || had('sea-town-deep')), hint: () => (hasMove('uisce', 'sprint') && had('sea-town') ? 'I have not searched the streets under the water.' : '') },
  rings: { see: 1400, foot: 260, name: 'The Five Rings', side: 's',
    heard: 'The air stands straight up off the sea here. Gulls ride it all day and never beat a wing.',
    been: () => (flag('rings:open') ? 'Five broken rings of stone, each over a rock of its own. They lit as I flew through them, and they have stayed lit. Past the last one stands a wind that would lift a cart.' : 'Five broken rings of stone in a line, each over a rock of its own, with the wind rising between them. My ship can lie at the foot of the first.'),
    done: () => !!flag('rings:open') && had('sea-rings'), hint: () => (flag('rings:open') ? 'The wind past the last ring goes higher than I have been.' : '') },
  fog: { see: 800, foot: 130, name: 'The Fog That Stays', side: 's',
    heard: 'A bank of fog that was here when my master was a boy. Count your crew before it, and count them after.',
    danger: () => (flag('fog:away') ? [] : [{ k: SLEEPER, at: 3 }]),
    been: () => (flag('fog:away') ? 'Eleven old ships, tied side by side in the fog. Their crews walked out of it and tried to make mine the twelfth. I cut her loose. They stand at the rails now, and watch.' : 'Old ships tied side by side in the fog, no two of an age. There was supper on a table and nobody to eat it. New rope lies ready at the end of the row.'),
    done: () => had('sea-fog-last') && !!flag('fog:away'), hint: () => (had('sea-fog-last') ? 'I took what was theirs, and I am not clear of them yet.' : '') },
  ice: { see: 1700, foot: 150, name: 'The Blue Ice', side: 'n',
    heard: 'Cold comes off this stretch in high summer. It is never quite where the last man marked it.',
    danger: () => (iceDead() ? [] : [{ k: KINDS.icebound, at: 1 }]),
    been: () => (flag('icebound') && S.w.dead['icebound:0'] ? 'A mountain of blue ice, adrift, with a hall inside it. Something was shut in the far wall. It got out, and I killed it.' : had('sea:ice') ? 'A mountain of blue ice, adrift. The hall inside has no lamp, and the light comes through its walls. Somebody has left gifts there, in front of the far wall.' : 'A mountain of blue ice, adrift, groaning to itself. My ship can lie against a shelf on the sheltered side, and there is a way in above it.'),
    done: () => had('sea:ice') && iceDead(), hint: () => (had('sea:ice') ? 'There is something in the far wall, and it moves.' : '') },
};
export const isDone = (id) => !!PLACES[id].done();

/* ---------------- how dangerous ----------------
   The words are `GRADES`' own (game/grades.js), so that they are changed there and nowhere else; `NONE` is said of a place where nothing hurts anybody. How many marks
   is worked out against you as you are now, by the same sum that colours an enemy's marks (`odds`): the blows you need to kill it for each it needs to kill you. With `at`
   coming at once each must be killed while the rest go on: at * (at + 1) / 2 times one. So better gear, a level or an easier Challenge takes marks off.
   What cannot be fought is told by how many touches it needs: `TOUCH`, the needs of a new character in that page's table. */
export const NONE = 'None', STEPS = [0.35, 1.5, ODDS.red, 20], TOUCH = [14, 8, 5, 3];
const gradeOf = (o) => 1 + STEPS.filter((s) => o >= s).length;
export function dangerAt(id) {
  let n = 0;
  for (const q of PLACES[id].danger ? PLACES[id].danger() : []) {
    if (q.share) { const t = 1 / Math.max(0.01, q.share * theirs()); n = Math.max(n, 1 + TOUCH.filter((s) => t < s).length); continue; }
    const k = q.k; if (!k) continue; n = Math.max(n, gradeOf(odds({ hpMax: k.hp, power: k.power, armor: k.armor }) * q.at * (q.at + 1) / 2));
  }
  return { n, word: n ? GRADES[n].name : NONE, shade: n > 3 ? 'red' : n > 2 ? 'warm' : '' };
}

/* ---------------- what the slip says ----------------
   { title, sub, danger, text, said (somebody else's words), notes: [..], state: 'done' | 'left' | '', foot } */
const MORE = 'There is more here than I found.', DONE = 'Nothing left to do here.';
export function placeSlip(id, known) {
  const P = PLACES[id];
  if (known < 2) return { title: known ? 'Seen from the water' : 'Only heard of', danger: dangerAt(id), text: P.heard, said: true, notes: [], state: '', foot: '' };
  const done = isDone(id); return { title: id === 'light' && flag('lit:light') ? P.lit : P.name, text: P.been(), notes: [], state: done ? 'done' : 'left', foot: done ? DONE : (P.hint && P.hint()) || MORE };
}

/* the harbours: `heard` before one has come in to it, `been` after */
export const PORTS = {
  redmouth: { been: 'A fishing hamlet: a jetty, nets drying, and boats out in the bay. The road inland goes to Ashenmoor.' },
  portclare: { heard: 'The Crown’s harbour on the Gilded Coast. Half of what is sold in the capital comes over its quay.', been: 'The Crown’s harbour on the Gilded Coast, busy from first light. The capital, Coeur de Vie, is just along the shore.' },
  slige: { heard: 'The Mark’s harbour. Iron, timber, and captains it is better not to ask about.', been: 'The Mark’s harbour. I have seen it only from the water: a quay, and cold mountains straight up behind it.' },
  aurenne: { heard: 'The first port of Aurenne. They say it is warm there, and that everything has a price.', been: 'The first port of Aurenne. I have seen it only from the water: a quay, and tawny hills behind it.' },
};
const TIES = 'My ship can tie up at the quay.', LIES = 'No berth for my ship. She would lie off, and I would stay aboard.', HERE = 'My ship is here now.', EMPTY = 'Nothing is waiting for me there.', ASHORE = 'Waiting ashore: ';
/* the errands whose mark lies in the country behind it, or in a room of it */
const waiting = (region) => (region ? active().filter((q) => { const st = QUESTS[q].stages[S.c.quests[q].s], m = st && st.mark && MARKS[st.mark]; return m && regionOf(m.zone || 'vale') === region; }).map((q) => QUESTS[q].name) : []);
export function harbourSlip(id) {
  const q = HARBOURS[id], P = PORTS[id], been = !P.heard || !!flag('sailed:' + id) || !!q.region && (S.c.been || []).includes(q.region), C = G.crossing, at = C && C.on ? C.at() : S.w.sea && S.w.sea.slice(2, 4), b = berthAt(id) || [q.x, q.z], w = waiting(q.region);
  return { title: q.say, text: been ? P.been : P.heard, said: !been, notes: [at && Math.hypot(at[0] - b[0], at[1] - b[1]) < 300 ? HERE : berthAt(id) ? TIES : LIES], state: w.length ? 'left' : '', foot: w.length ? ASHORE + w.slice(0, 2).join(', ') + (w.length > 2 ? ', and ' + (w.length - 2) + ' more' : '') + '.' : been ? EMPTY : '' };
}
