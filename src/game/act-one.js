// The first act joined end to end (Session 3700), in the order he gave it on 27 Dec 2026 (Session 3799; docs/story/act-one-order.md): the
// outlaws at the burnt farm for Bram, the ring fort's cellar for Edna, the great gate stirring, the Herald in Ironhaven and the Crypt of
// Embers, home to a burned village, the great gate, and the Herald's office with the door shut. NEW GAME IS THIS (his A on #3441, 28 Dec 2026; Session 3898): `startNew`
// (game/play.js) calls `begin`, and so do the links of game/actjumps.js. Everything here is asked behind `acting()`, the world's flag `act`: a world begun before
// that day has none, and keeps the older road, on which the road north is shut and Ashenmoor stands.
//
// THE PIECES. This file is the rule: the quests, what counts toward them, the turn, and `G.act`, the one door the shared files ask
// (`told`, `talk`, `toward`, `road`, `tick`). What people say is `act-one-talk.js`; the people, the body and what stands in the ruin
// are world/act-one-people.js; what is given is `act-one-things.js`; the links are `actjumps.js`.
// EVERY LINE a player reads is Michael's (docs/quest_writing.md and the old game's own text): never add one. Where he has none, silence.
//
// WHAT IS KEPT, and where. In the character's row: the quests, as any; `n` of three of them is a set of bits (`BIT`, `eightOf`), so a
// stone seen or an enemy killed before you were sent is not lost. In the world's: the flags `act`, `burned`, `faolchu`, `act_bram`.
import { G } from './ctx.js';
import { S, flag, setFlag, give, take, count, earn, note, standHorse, ITEMS } from './state.js';
import { QUESTS, stage, setStage } from './quests.js';
import { MARKS } from '../world/layout.js';
import { REGIONS, regionOf } from '../world/regions.js';
import { kept } from './lodging.js';
import { POINTS } from './rest.js';
import { STEPS } from './actwith.js';
import './act-one-things.js';

export const acting = () => !!(S.w && flag('act'));
const early = () => stage(SPINE.order) < 5;
/* `ring` is the small gate in the Deepwood, which may be passed by. `order` is Captain Brynn's, which opens the second act: nothing of the
   first begins it (his A on #3328, 27 Dec 2026), and its own link stands by itself */
const SPINE = { bram: 'first_blood', marks: 'strange_markings', ring: 'lesser_gate', merchant: 'merchant_knows', crypt: 'crypt_of_embers', order: 'caldric_order', home: 'the_rubbing', wind: 'wind_gate' };
export { SPINE };

/* ---- what the journal says of the new order: docs/story/act-one-lines.md, by the step each is written at (Session 3801: drafts for him to
   mend) */
const FOUR = 4, hand = (o) => () => o[S.c.laid] || o.sword;
const LOG = {
  farm: 'Bram the smith asked me if I was cold before he asked me anything else. There are four outlaws at the burnt farm, south-west over the fields. They have his grandfather’s tongs, and he stood there and let them take them. It is fifty gold and a better weapon if I get rid of them.',
  farmDone: 'Four of them, and a lean-to full of other people’s things. I have the tongs. Back to Bram.',
  bramPaid: hand({
    sword: 'Bram counted nothing and believed me anyway. He put an iron sword in my hand — owed, he said, not given — and sent me to Edna, who is to say whether I am alive.',
    bow: 'Bram counted nothing and believed me anyway. He put his father’s bow in my hand — owed, he said, not given — and sent me to Edna, who is to say whether I am alive.',
    staff: 'Bram counted nothing and believed me anyway. He put a staff in my hand that he had shod himself — owed, he said, though he would not look at the marks on it — and sent me to Edna, who is to say whether I am alive.',
    wand: 'Bram counted nothing and believed me anyway. He put a wand in my hand with iron at both ends — owed, he said, not given — and sent me to Edna, who is to say whether I am alive.' }),
  rath: 'I am alive; Edna has counted. She says somebody laid me out, and did it properly, and that it was not her. Then she offered me eighty gold to look down a stair where Tom’s sheep won’t graze. I do not think it is for Tom’s sheep.',
  rathMarks: 'They were on their knees, all of them, and all one way, at a wall with nothing on it. There are marks cut in the floor. The cuts are still white. I stood where they had knelt and tried to think what lies on the far side of the rock.',
  stirs: 'The great gate. That is what they were facing. Its writing is burning, every line of it, and I can read none of it from here or anywhere.',
  told: 'Edna went into the old gates when she was young and found a ring of marks cut in a floor: not letters, and certainly writing. She made a rubbing and said nothing for thirty years. I have seen it now. It is the same writing.',
  account: 'Edna has written it all down at last: four pages. It goes to Corwin, the merchant at the east edge. He is not what he sells himself as, she says.',
  road: 'There is a man in marble in Ironhaven, Corwin says, and anyone will tell me what he did. Nobody will tell me where he went after. He gave me a man to ask: Thurstan, who keeps the Royal Herald’s rolls. The road is long.',
  lesser: 'Edna’s ring is at the bottom of the small gate, in the Deepwood, beside the road to Ironhaven. If its marks have been cut again, somebody is going round all the gates. She has asked me to go there before Ironhaven. There is a keeper before the ring. There always was.',
  lesserDown: 'The keeper is down. The ring is here, and it is not as Edna drew it. Strokes have been lengthened. A circle has been closed that was open. It is warm under the hand, and it knows the hand is there.',
  believed: 'The marks aren’t decorative — they’re binding inscriptions. They hold whatever’s inside the dungeons in place, and they’re failing. Thurstan calculates one season before the containment breaks. He believes me. He says that is worth less than I’d hope.',
  proof: 'Lord Caldric wants proof before he will spend a soldier. Thurstan sent me to the Crypt of Embers to confirm the state of the sigils there. Touch nothing, he said.',
  leave: 'Months, not centuries. Thurstan says someone is down there working — making the bindings fail faster. He took it up to Lord Caldric, and came down with a promise of men and a paper for me: leave to go in at the great gate at home.\n\nAnd — a rider came in from the South Road an hour ago. Smoke on the horizon. Ashenmoor direction. More than a hearth fire. Thurstan says probably a stubble burn run late. He told me to go home first. Before anything else.',
  climb: 'The gate burned, and then the village did. I have leave to go in, with two seals on it, and Edna has told me to use it. Captain Ronan has the door. He has had it all along.',
  climbed: 'Nobody up there. Wind, and the thing that lived in it, and a ring of marks at the end of everything with no one to read it. I put my hand to it and it gave me what it had. It did not feel like a gift. It felt like being let past.\n\nComing out, I saw how much of Ashenmoor you can see from that door.',
  rubbing: 'Edna’s rubbing is in my bag. Thirty years old; the crease of long storage still in the paper. She made it when she was younger and she never knew what it said. Someone who CAN read it has been writing back to her cottage in the dark.\n\nShe wants this in Thurstan’s hands. Says he’s been sitting on a name and will share it when he sees this. Says not to press him on the road — that’s a scholar’s conversation, not a market one.\n\nThe gate first. Then Ironhaven. Thurstan’s office. The door shut.',
};
/* ---- his words, cut where they no longer stand. The rubbing stays with Edna, who gives it into your hand at the end: so it is not
   inside her account */
const CUT = [
  ['Four close-written pages and the rubbing folded inside, for', 'Four close-written pages, for'],
  ['Edna’s rubbing matches it — almost.', 'You know it from Edna’s rubbing — almost.'],
  [', and you came out of the north door yesterday', ''],
  ['It would cost you the word you took.', 'It would cost you what you took.'],   /* (the small gate gives no word now: game/quests.js, `chooseSigil`; Session 3933) */
];
export function told(text) { if (!acting() || typeof text !== 'string') return text; for (const [a, b] of CUT) if (text.includes(a)) text = text.replace(a, b); return text; }
{ const it = ITEMS.edna_account, was = it.desc; Object.defineProperty(it, 'desc', { enumerable: true, configurable: true, get: () => told(was) }); }

/* ---- the three who are to be seen to, and the Mark: bits of the last quest's `n` */
export const BIT = { bram: 1, oswin: 2, edna: 4, mark: 8 }, THREE = 7;
const rec = (q) => S.c.quests[q] || (S.c.quests[q] = { s: 0, n: 0 });
export const has = (k) => !!(S.c.quests[SPINE.home] && S.c.quests[SPINE.home].n & BIT[k]);
/* a stage moved on with its `n` kept (setStage empties it) */
function on(q, s) { const n = rec(q).n; setStage(q, s); rec(q).n = n; G.emit('save'); }

/* ---- the quests. A stage at 5 is a quest you have been told of and not yet been given */
/* the Mark, lying where the wolf-thing went to ash: the first of what is left to do, and first to be pointed at (Session 3790) */
export const ashen = () => (has('mark') ? null : (S.w.drops || []).find((d) => d.id === 'faolchu_mark' && d.zone === 'vale') || null);
const left = () => [['edna', 'Check on Edna at her cottage'], ['bram', 'See to Bram at the forge'], ['oswin', 'Check on Brother Oswin at the oratory']].filter(([k]) => !has(k));
/* the first three are the ordinary game's by name, and in the act they are other errands: each of them hands over the act's stages while it is on */
const OURS = {
  first_blood: {
    10: { obj: 'Clear the outlaws from the burnt farm, south-west of the village', mark: 'act_farm', count: FOUR, log: LOG.farm },
    15: { obj: 'Find the tongs at the burnt farm', mark: 'act_iron' },
    20: { obj: 'Return to Bram', mark: 'bram', log: LOG.farmDone },
    100: { log: LOG.bramPaid } },
  strange_markings: {
    5: { obj: 'Speak with Edna, the healer', mark: 'edna', log: 'Bram says Edna will want to look at me.' },
    10: { obj: 'Go down under the old ring fort, west of the village', mark: 'act_rath', log: LOG.rath },
    15: { obj: 'Climb back up to the daylight', mark: 'act_out', log: LOG.rathMarks },
    20: { obj: 'Return to Edna', mark: 'edna', log: LOG.stirs },
    100: { log: LOG.told } },
  merchant_knows: {
    10: { obj: 'Bring Edna’s account to Corwin, by the east fields', mark: 'corwin', log: LOG.account },
    /* (what it says to do is what is left to do: it went on sending one west who stood in Thurstan's office; Session 3799) */
    20: { get obj() { const r = regionOf(G.zone); return r === 'ironhaven' ? 'Speak with Thurstan at the Royal Herald’s Office' : r === 'deepwood' ? 'Take the north road through the Deepwood to Ironhaven' : 'Take the road to Ironhaven: west into the Deepwood, then north'; }, mark: 'act_aldwyn', log: LOG.road },
    100: { log: LOG.believed } },
};
for (const q in OURS) { const was = QUESTS[q].stages; Object.defineProperty(QUESTS[q], 'stages', { enumerable: true, get: () => (acting() ? OURS[q] : was) }); }
Object.assign(QUESTS, {
  /* the small gate beside the Deepwood road: Edna's ring of thirty years ago. No part of the road waits for it, and it can be gone to at any time.
     Who goes has a trophy; who mends the ring has four or five levels of Arcana, and Edna's charm; who takes from it has twenty more magicka, and a sky that shows it; who passes it by has none of them */
  lesser_gate: { name: 'As She Drew It', stages: {
    10: { obj: 'Find the ring of marks at the bottom of the small gate, beside the Deepwood road', mark: 'sigil', log: LOG.lesser },
    20: { obj: 'Decide what to do with the ring of marks', mark: 'sigil', log: LOG.lesserDown },
    100: {} } },
  crypt_of_embers: { name: 'The Crypt of Embers', story: true, stages: {
    5: { obj: 'Speak with Thurstan in Ironhaven', mark: 'act_aldwyn' },
    10: { obj: 'Find the sigils in the Crypt of Embers', mark: 'act_embers', log: LOG.proof },
    20: { obj: 'Return to Thurstan', mark: 'act_aldwyn', log: 'The sigils at the Crypt are damaged. Not weathered — chipped, cracked, OVERWRITTEN. New strokes cut on top of the original work, fresh enough the dust hasn’t filled them. Thurstan needs to see what I saw. Walking back to Ironhaven.' },
    100: { log: LOG.leave } } },
  wind_gate: { name: 'The Wind Gate', story: true, stages: {
    10: { get obj() { return barred() ? 'Show the sealed paper to Captain Ronan at the great gate, above Ashenmoor' : 'Climb to the ring of marks at the end of the Wind Gate'; }, mark: 'act_north',
      get log() { return barred() ? LOG.climb : LOG.climb.replace(' I have leave to go in, with two seals on it, and Edna has told me to use it.', ' Edna has told me to go in.'); } },   /* (one who beat him to it was given no paper) */
    100: { log: LOG.climbed } } },
  caldric_order: { name: 'Lord Caldric’s Commission', story: true, stages: {
    5: { obj: 'Speak with Captain Brynn at the gatehouse', mark: 'act_brynn', log: 'I have rested. Captain Brynn has the gatehouse, on the lake, and she keeps the way to the gate under it.' },
    10: { obj: 'Clear the lower floor of the Vault of the Tide', mark: 'act_vault', get count() { return EIGHT; } },
    20: { obj: 'Return to Captain Brynn', mark: 'act_brynn', log: 'Eight clear on the lower floor of the Tide. Brynn said clear, don’t chase. The water down there isn’t moving the way water does. Walking up.' },
    100: { log: 'Heavy cuirass from the gatehouse stores. Brynn said it belonged to one of Caldric’s sworn men, who no longer needs it. Survey team deploys tomorrow.' } } },
  the_rubbing: { name: 'The Rubbing', story: true, stages: {
    10: { obj: 'Return to Ashenmoor', mark: 'village', log: 'Probably nothing, he said. But he wouldn’t have sent me if he believed that.\n\nI need to get home. Fast.' },
    20: { obj: 'Drive off the wolf-shape stalking the ruins', mark: 'village', log: 'Ashenmoor has been burned to the ground.\n\nBram. Edna. Corwin and the children. Brother Oswin. I don’t know who’s alive and I don’t know who isn’t. Someone came through here while I was in Ironhaven.\n\nAnd something is moving in the ruins. I can hear it from here.' },
    30: { get obj() { return [...(ashen() ? ['Look at what is lying in the ash'] : []), ...left().map((q) => q[1])].join('. ') || 'Return to Edna'; }, mark: 'act_three', log: 'The thing in the square is dead. Wolf-shaped, near enough, but the proportions were wrong from the shoulders down — too much chest, the back arched like a horse rather than slung low like a wolf, and from the spine seam two arms grew where no arms should be. Almost human, knuckled and clawed. The seams along its back glowed red until I closed them.\n\nIt went to ash. Something is still in it — bone, half-buried where the binding tried to close. I should look at that before I do anything else. Some of the buildings in the village are still standing. I should check for any survivors.' },
    40: { obj: 'Return to Edna', mark: 'act_edna' },
    /* the rubbing is in the pack, and the great gate comes first: nothing of this quest is on the tracker, so that there is one road and not two */
    45: { log: LOG.rubbing },
    50: { obj: 'Bring the rubbing to Thurstan in Ironhaven', mark: 'act_aldwyn' },
    100: { log: 'Royal Mage Corps commission. Full ink, full seal. I have the name now — Aldred, the man he used to be, and Varek the man he is now. Thurstan was sitting on both of them. The academies must let me in. The carriage-masters have routes I can take. And Thurstan has told Captain Brynn to expect me back when I’m ready.\n\nThere is another gate here, under the lake. Not tonight. Rest tonight.' } } },
});
const LOGS = {
  mark: 'I took it out of the ash. A disc of blackened bone, strung on a sinew cord. There’s a carving on the face — the strokes look like writing, but the order is wrong, as if the hand that made it didn’t know what shape it was making.\n\nThurstan will likely want to see this.',
  bram: 'Bram went out the way he always said he would. Hammer in one hand, axe still stuck in the other. Edna watched him fall.\n\nHe was a good man. He put the first good weapon I ever owned in my hand. The forge behind him is ash now and I can hear him in it.\n\nHe is at the foot of the crypt hill. Somebody will have to do the carrying.',
  oswin: 'Brother Oswin is alive.\n\nHe stayed inside when it started. The oratory door is stone and heavy. He heard the Glenn child through it and did not open. He knows it was the right tactical choice. He is not treating it that way.\n\nHe opened it for me.\n\nHe said something I need to carry to Thurstan: “It wasn’t a binding being strained. It was a binding being edited.” I don’t know what it means. He said Thurstan will.',
  edna: 'Edna is alive. Her hip is broken and she would not leave. She watched most of it through her window.',
  /* (not said by one who has been to the others already: she has nothing to send them to) */
  ednaAsks: '\n\nShe is holding something she made thirty years ago. She won’t tell me what yet. She wants me to check on the others first, and then she says she will tell me the whole of it.',
};
/* one of the three seen to, or the Mark taken: once, and written down */
export function saw(k) {
  const q = SPINE.home, s = stage(q); if (s < 30 || s >= 100 || has(k)) return;
  const both = has('bram') && has('oswin'); rec(q).n |= BIT[k]; note(LOGS[k] + (k === 'edna' && !both ? LOGS.ednaAsks : ''), q); G.emit('note', 'Journal: ' + QUESTS[q].name, 'quest');
  if (s === 30 && (rec(q).n & THREE) === THREE) on(q, 40); G.hud.trackDirty = true; G.emit('quest', q, stage(q)); G.emit('save');
}

/* ---- the big gate (Session 3710; world/act-gate.js is the door, the man on it and what is behind): barred until the Warden gives way,
   to the paper Thurstan gives after the Crypt of Embers, or to a blow. This flag of the world's is his leave. (Michael, 27 Dec 2026, over his A
   on #3233 of an hour before, "when Aldwyn sends you home": "I feel like the wind gate should be completed before the water one.") */
export const STIRS = 'gate_stirs';   /* the great gate's writing has broken out over the valley, and has not gone back (world/act-stir.js) */
export const LEAVE = 'wardens_leave', PAPER = 'sealed_paper', LIT = 'act_lit';   /* LIT: the hall's ring has been touched: its light is yours, and the stones in the world are awake */
export const barred = () => acting() && !flag(LEAVE);
/* the act begun: its own flag, and the two that put the Wind gate's guard and the Sky Leviathan in the hall (world/gatekeepers.js,
   actors/leviathan.js). As a new game begins (game/play.js) or a link's save is made, and never in a world already begun */
export function begin() { setFlag('act'); setFlag('wind_keepers', 'all'); setFlag('leviathan'); }

/* ---- what counts */
/* the eight on the Vault's floor, by their ids (world/ironhaven-vault-*.js); a ninth and a tenth stand on its gallery and are not of it */
const FLOOR = ['a:0', 'a:1', 'a:2', 'b:0', 'b:1', 'b:2', 'c:0', 'c:1'].map((k) => 'vault:' + k), EIGHT = FLOOR.length;
const bits = (n) => { let k = 0; for (; n; n &= n - 1) k++; return k; };
/* the farm's four counted, and his tongs found or still to find */
function farm() { const q = SPINE.bram, r = rec(q); r.n = bits(r.b || 0); G.emit('quest'); if (r.n < 4) { G.emit('note', `The burnt farm: ${r.n} of 4`, 'quest'); return; } setStage(q, count(TONGS) ? 20 : 15); }
export const TONGS = 'brams_tongs';
function fell(a) {
  if (!acting() || a.team !== 'foe') return;
  const o = FLOOR.indexOf(a.id), q = SPINE.order;
  if (o >= 0 && stage(q) < 20) {   /* before you were sent they are remembered by name, and after it they are counted */
    const r = rec(q); if (r.s < 10) r.n |= 1 << o; else { r.n++; G.emit('quest'); if (r.n >= EIGHT) setStage(q, 20); }
  }
  /* Bram's four at the burnt farm, by name, whenever each was put down: one who is up again after a rest is not counted twice */
  const m = /^farmstead:([0-3])$/.exec(a.id); if (m && stage(SPINE.bram) <= 10) { const r = rec(SPINE.bram); r.b = (r.b || 0) | 1 << m[1]; if (r.s === 10) farm(); }
}
/* the oldest stone looked at: it is enough to have looked, before or after he asked */
export function looked() { const q = SPINE.crypt, s = stage(q); if (s >= 20) return; if (s === 10) setStage(q, 20); else { rec(q).n = 1; G.emit('save'); } }

/* ---- the named steps the talk takes */
const keeperDown = () => { if (S.w.sigil) setStage(SPINE.ring, 100); else if (S.w.dead[KEEPER]) setStage(SPINE.ring, 20); };
const KEEPER = 'gate2:warden';
const ironStep = () => { const it = ITEMS[S.c.equip.weapon], h = it ? it.hand : S.c.laid; return (STEPS[h] && STEPS[h].iron_sword) || 'iron_sword'; };
export const Steps = {
  on: (q, s) => on(q, s),
  marksTold() { if (stage(SPINE.merchant) !== 20) return; take('edna_account'); setStage(SPINE.merchant, 100); earn(60); give('of_binding_stones'); on(SPINE.crypt, 5); },
  toCrypt() { const q = SPINE.crypt, was = rec(q).n; if (stage(q) >= 10) return; setStage(q, 10); if (was) setStage(q, 20); },
  farmGiven() { if (stage(SPINE.bram) >= 10) return; const b = rec(SPINE.bram).b || 0; setStage(SPINE.bram, 10); if (b) farm(); },
  /* it lies in the barn for one he has sent, and may be had with every outlaw still up */
  tongs() { if (count(TONGS) || stage(SPINE.bram) !== 10 && stage(SPINE.bram) !== 15) return; give(TONGS); if (stage(SPINE.bram) === 15) setStage(SPINE.bram, 20); G.emit('save'); },
  /* what he owes you, in the shape of whatever you fight with (game/actwith.js); and the forge hammer, for what does not bleed */
  bramPaid() { if (stage(SPINE.bram) !== 20) return; take(TONGS); const w = ironStep(); give(w); if (w === 'hunting_bow') give('arrow', 40); earn(50); setStage(SPINE.bram, 100); setStage(SPINE.marks, 5); },
  hammerLent() { if (S.c.met.bram_hammer) return; S.c.met.bram_hammer = true; if (!count('smith_hammer')) give('smith_hammer'); },
  rathGiven() { if (stage(SPINE.marks) >= 10) return; setStage(SPINE.marks, 10); if (count('torch')) S.c.met.had_torch = true; else give('torch'); },
  marksSeen() { if (stage(SPINE.marks) === 10) setStage(SPINE.marks, 15); },
  account() { if (stage(SPINE.marks) !== 20) return; give('edna_account'); earn(80); give('yarrow', 2); setStage(SPINE.marks, 100); setStage(SPINE.merchant, 10); G.emit('save'); },
  /* the small gate spoken of, after the account, so that it is never first on the compass. A ring already seen to is one she is told of */
  ringAsked() { if (stage(SPINE.ring)) return; setStage(SPINE.ring, 10); keeperDown(); const L = S.c.quests, r = L[SPINE.ring]; delete L[SPINE.ring]; const m = L[SPINE.merchant]; delete L[SPINE.merchant]; L[SPINE.ring] = r; L[SPINE.merchant] = m; G.hud.trackDirty = true; G.emit('save'); },
  roadGiven() { if (stage(SPINE.merchant) < 20) setStage(SPINE.merchant, 20); },
  /* told her before the fire, when she has something to give for it. After it she has not (`ring_told` is all that is kept) */
  ringTold() { if (S.c.met.ring_told || !S.w.sigil) return; S.c.met.ring_told = true; earn(80); give('yarrow', 2); if (S.w.sigil === 'seal') give('ash_charm'); G.emit('save'); },
  /* he has his proof: the paper with its two seals, unless the door is open already; and then, in the same talk, the smoke. The village burns behind his words */
  helped() { if (stage(SPINE.crypt) === 20 && barred() && !count(PAPER)) give(PAPER); },
  cryptTold() { if (stage(SPINE.crypt) !== 20) return; Steps.helped(); setStage(SPINE.crypt, 100); earn(100); burn(); setStage(SPINE.home, 10); },
  /* the hall's ring touched. One who has the rubbing is sent on with it; one who climbed before that has it to come */
  windDone() { if (!flag(LIT)) return; G.emit('note', 'The gate’s light is yours. Three stones out in the world have woken.'); if (stage(SPINE.wind) === 10) { setStage(SPINE.wind, 100); earn(100); } if (stage(SPINE.home) === 45) on(SPINE.home, 50); },
  toVault() { const q = SPINE.order, was = bits(rec(q).n); if (stage(q) >= 10) return; setStage(q, 10); rec(q).n = was; if (was >= EIGHT) setStage(q, 20); },
  vaultTold() { if (stage(SPINE.order) !== 20) return; setStage(SPINE.order, 100); give('crown_mail'); earn(120); if (two) two.below(); },
  /* the rubbing in your hand, and the great gate first: it is over their heads, and the paper for it is in your pack */
  rubbing() { if (stage(SPINE.home) >= 45 || !has('bram') || !has('oswin')) return; saw('edna'); if (!count('rubbing')) give('rubbing'); if (flag(LIT)) { note(LOG.rubbing.replace('The gate first. Then Ironhaven.', 'Ironhaven, then.'), SPINE.home); on(SPINE.home, 50); } else { on(SPINE.home, 45); setStage(SPINE.wind, 10); } },
  commission(quiet) { if (stage(SPINE.home) !== 50) return; take('rubbing'); give('mage_commission'); setStage(SPINE.home, 100); if (quiet === true) S.c.met.act_end = true; }   /* (the last page is opened when his talk is over: `tick`) */,
  hammer() { if (flag('act_bram')) return; setFlag('act_bram'); give('forge_hammer'); },
};

/* ---- the turn: Ashenmoor burns while you are away, and is burned from then on */
const ENDED = ['grey_wheat', 'strongbox', 'moonwort'], ABOVE = { zone: 'vale', x: -171, y: 60, z: 155.6, yaw: -1.6 }, VILLAGE = { x: -40, z: 158, r: 95 };
/* an errand whose giver is gone leaves the list: closed, unpaid and with nothing said */
function lapse(q) { if (stage(q) > 0 && stage(q) < 100) S.c.quests[q] = { s: 100, n: 0 }; }
export function burn() {
  if (!acting() || flag('burned')) return;
  setFlag('burned'); setFlag('faolchu'); for (const q of ENDED) lapse(q);
  if (S.w.rents) delete S.w.rents['vale-room'];   /* what is in its chest stays in the world's row, and in the ruin (world/act-one-people.js) */
  if (S.w.restAt === 'inn') S.w.restAt = 'crypt';
  /* a horse left in the village stands on the road over it */
  if (G.ride && G.ride.keep) G.ride.keep(); const near = (a) => a && a.zone === 'vale' && Math.hypot(a.x - VILLAGE.x, a.z - VILLAGE.z) < VILLAGE.r; if (near(S.w.horse)) { standHorse({ ...ABOVE }); if (G.ride) { G.ride.have = null; G.ride.sync(); } }
  G.hud.trackDirty = true; G.emit('save');
}

/* ---- where to point. A mark of a city's room is its street door until you are inside, and then the one you have come for */
const spots = {};   /* by mark: { room, at() } (world/act-one-people.js fills it) */
export const markAt = (key, m, room, at) => { MARKS[key] = m; spots[key] = { room, at }; if (room) Object.defineProperty(m, 'room', { enumerable: true, configurable: true, get: () => (typeof room === 'function' ? room() : room) }); };
const ORDER = ['vale', 'deepwood', 'ironhaven'];
function gateTo(region, to) {   /* the way out of a region toward another, in its own metres */
  const i = ORDER.indexOf(region), j = ORDER.indexOf(to); if (i < 0 || j < 0 || i === j) return null;
  const w = REGIONS[region].ways.find((q) => q.to === ORDER[i + Math.sign(j - i)]), H = 1010; return w && (w.edge === 'w' ? { x: -H, z: w.at } : w.edge === 'e' ? { x: H, z: w.at } : w.edge === 'n' ? { x: w.at, z: -H } : { x: w.at, z: H });
}
/* { x, z } in the zone you stand in, null for what the compass would have said without this, false for nowhere */
const SMALL = { x: 458, z: 170, ring: { x: -30, z: 14 } };   /* the small gate's door in the Deepwood (world/gate2ruin.js, `RUIN`), and the ring in its last room */
export function toward(key, m) {
  if (!acting()) return null;
  if (key === 'sigil') return G.zone === 'gate2' ? SMALL.ring : G.zone === 'deepwood' ? SMALL : REGIONS[G.zone] ? gateTo(G.zone, 'deepwood') : false;
  const s = spots[key], to = regionOf((m && m.zone) || 'vale'), room = s && (typeof s.room === 'function' ? s.room() : s.room); if (room && G.zone === room) return s.at ? s.at() : false;
  if (REGIONS[G.zone]) return G.zone === to ? null : gateTo(G.zone, to);
  return null;
}

/* where a mark's place really is, for what draws a map of it: in the act the ring of marks is the small gate's (Session 3977) */
export const goal = (key) => (acting() && key === 'sigil' ? { x: SMALL.x, z: SMALL.z, zone: 'deepwood', room: 'gate2' } : null);

let talkFor = null, tick_ = null, gate = null, two = null, widow = null;   /* (`two`: the second act's row for the tracker, and its own tick: game/act-two.js; Session 3930) */
/* the talk and the people are handed in by their own files, so that nothing imports in a circle */
export const wireAct = (o) => { if (o.two) two = o.two; if (o.talk) talkFor = o.talk; if (o.tick) tick_ = o.tick; if (o.gate) gate = o.gate; if (o.widow) widow = o.widow; /* an errand beside the act (game/widow.js; Session 4168) */ };
let hurry = 0, stir = null, asked = false, again = false;
/* a save of the act's old order is not gone on with: these links begin on rows of their own, and say so once (game/actjumps.js) */
export const anew = () => { again = true; };
const cellar = (p) => Math.hypot(p.x + 888, p.z + 318) < 13 && p.y < 46.2;   /* (the green over it is at 47; its floor at 44: world/rath.js) */
G.act = { begin,
  get on() { return acting(); }, told, toward, goal,
  /* the road to Ironhaven: open to one who carries Corwin's word north */
  road: () => acting() && stage(SPINE.merchant) >= 20,
  /* the Vault of the Tide's door does not open until its order can be had: what was fought in there before would be fought for nothing */
  closed: (room) => acting() && room === 'iron-vault' && early(),   /* the same asked by a map, with nothing said (ui/townmap.js; Session 3975) */
  shut(room) { if (!acting() || room !== 'iron-vault' || !early()) return false; G.emit('note', 'It does not move.'); return true; },
  /* an errand of the village's cannot begin once it has burned (game/quests.js, `setStage`) */
  /* what the tracker says when no quest does: whom to see first in the village, and that the act is over (Session 3762). Not a quest: nothing is kept or paid */
  row: () => (!acting() ? null : stage('out_of_dark') === 100 && !stage('first_blood') ? { name: 'Ashenmoor', obj: 'Speak with Bram at the forge', mark: 'bram' } : stage(SPINE.home) === 100 && early() ? { name: 'The First Act', obj: 'Ashenmoor is ash, and you have a name. The land is still yours to walk' } : two ? two.row() : null),
  over: (q) => acting() && flag('burned') && ENDED.includes(q),
  talk: (id, npc) => (!acting() ? null : id === 'captain' && gate ? gate.talk : talkFor ? talkFor(id, npc) : null),
  /* the big gate (world/act-gate.js): E at its door, E at the ring in its hall, and who is not in the table of enemies */
  turned: () => !!gate && gate.turned(), keep: (rows) => (gate ? gate.keep(rows) : rows),
  /* how much of the great gate's writing is out: 2 while it is new, until Edna has written her account, and 1 from then to the end of the act */
  stirring: () => (!acting() || !flag(STIRS) || stage(SPINE.home) >= 10 /* dark and cold over the burned village */ ? 0 : stage(SPINE.marks) < 100 ? 2 : 1),
  sky() { if (stir) stir.sky(); }, get done() { return acting() && stage(SPINE.home) >= 100; },
  tick(dt) {
    const k = this.stirring(); if (stir) stir.tick(dt, k); else if (acting() && !asked) { asked = true; import('../world/act-stir.js').then((m) => { stir = m.Stir; }).catch((e) => { console.error('act', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); }); }
    if (again && G.started) { again = false; G.emit('note', 'The first act has a new order, so this link begins it again.'); }
    /* up out of the cellar, with what is cut in its floor seen */
    if (acting() && !flag(STIRS) && stage(SPINE.marks) === 15 && G.zone === 'vale' && !cellar(G.player.pos)) { setFlag(STIRS); setStage(SPINE.marks, 20); G.emit('banner', '', 'The great gate is burning.'); G.hud.trackDirty = true; G.emit('save'); }
    if (gate) gate.tick(dt); if (tick_) tick_(dt); if (widow) widow.tick(dt); if (!acting() || !G.started || G.player.dead) return;
    if (this.done && !S.c.met.act_end && !G.talking && !(G.Panels && G.Panels.current)) { S.c.met.act_end = true; G.emit('ending'); } else if (two) two.tick(); /* (the page first, and the next errand once it is shut) */
    const q = SPINE.home, s = stage(q); if (s < 10 || s >= 30 || G.zone !== 'vale') return;
    const p = G.player.pos; if ((hurry -= dt) > 0) return; hurry = 0.25;
    if (s === 10 && Math.hypot(p.x - VILLAGE.x, p.z - VILLAGE.z) < 136) {
      setStage(q, 20); G.emit('banner', '', 'Ashenmoor has been burned to the ground.');
      if (!POINTS[S.w.restAt] || POINTS[S.w.restAt].region !== 'vale') S.w.restAt = 'crypt';   /* one who falls here gets up on the hill, and not three countries off */
      G.emit('save');
    }
    if (S.w.dead['faolchu:0']) { if (stage(q) < 20) setStage(q, 20); setStage(q, 30); if (count('faolchu_mark')) saw('mark'); }
  },
};
G.on('death', fell); G.on('sigil', () => { if (acting() && stage(SPINE.ring)) setStage(SPINE.ring, 100); });
G.on('inv', () => { if (acting() && stage(SPINE.home) >= 30 && count('faolchu_mark')) saw('mark'); });
export { kept };
