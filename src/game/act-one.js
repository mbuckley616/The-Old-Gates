// The first act joined end to end (Session 3700; docs/story/act-one-spine.md): from Corwin's letter up the north road to Aldwyn, through
// the two dungeons of Ironhaven, home to a burned village and back. ON TEST LINKS ONLY: everything here is asked behind `acting()`, the
// world's flag `act`, which game/actjumps.js alone sets. Without it the road north is shut and Ashenmoor stands.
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
import { QUESTS, stage, setStage, active } from './quests.js';
import { MARKS } from '../world/layout.js';
import { REGIONS, regionOf } from '../world/regions.js';
import { kept } from './lodging.js';
import { POINTS } from './rest.js';
import './act-one-things.js';

export const acting = () => !!(S.w && flag('act'));
const early = () => stage(SPINE.order) < 5;
const SPINE = { merchant: 'merchant_knows', crypt: 'crypt_of_embers', order: 'caldric_order', stone: 'binding_stone', home: 'the_rubbing', wind: 'wind_gate' };
export { SPINE };

/* ---- his words, cut where they no longer stand. The rubbing stays with Edna, who gives it into your hand at the end: so it is not
   inside her account in the three places that said it was */
const CUT = [
  ['four pages and the rubbing. It goes', 'four pages. It goes'],
  ['Four pages, and the rubbing inside. This', 'Four pages. This'],
  ['Four close-written pages and the rubbing folded inside, for', 'Four close-written pages, for'],
  /* and the two first errands, which go to the Deepwood's small gate and not in at the barred north door (Session 3710) */
  ['The door in the north wall. The Crown calls it the Dungeon of Shadows and keeps a camp at its foot, and things walk out of it by night all the same. The uncleared, we call them. I’ve asked the council thirty years to take that door seriously.\n\nSo. Go in. Put', 'Things walk by night. The uncleared, we call them.\n\nSo. Put'],
  ['\n\nNorth over the bridge, then under the cliff. You can’t miss it. Nobody ever has.', ''],
  ['Put down five of the uncleared inside the north door', 'Put down five of the uncleared in the Lesser Gate, west in the Deepwood'],
  [' inside the north door — the Dungeon of Shadows, by the Crown’s name for it', ''],
  [' The door is north over the bridge, under the cliff.', ''],
  ['In the deep of the north one, at the end of the nave, there', 'In the deep of one there'],
  ['The end of the nave. ', ''],
  ['Take the north road to Ironhaven', 'Take the road to Ironhaven: west into the Deepwood, then north'],
  ['Reach the ring of marks at the end of the nave', 'Reach the ring of marks at the bottom of the Lesser Gate, in the Deepwood'],
  [' at the nave’s end', ''],
  [', and you came out of the north door yesterday', ''],
  /* and where Aldwyn sends you to Captain Brynn, who has nothing for you until the Wind gate is climbed (his word of 27 Dec 2026: it comes
     "before the water one"). Once she has, he says it whole */
  [' Speak with Captain Brynn at the gatehouse. She’ll have orders for you by morning.', '', () => early()],
  [' Go to Captain Brynn at the gatehouse.', '', () => early()],
  [' Captain Brynn at the gatehouse will have orders for me by morning.', '', () => early()],
  ['Aldwyn’s report reached Lord Caldric an hour after you did. Here’s', 'Aldwyn’s report reached Lord Caldric. Here’s'],
];
export function told(text) { if (!acting() || typeof text !== 'string') return text; for (const [a, b, when] of CUT) if (text.includes(a) && (!when || when())) text = text.replace(a, b); return text; }
{ const it = ITEMS.edna_account, was = it.desc; Object.defineProperty(it, 'desc', { enumerable: true, configurable: true, get: () => told(was) }); }

/* ---- the three who are to be seen to, and the Mark: bits of the last quest's `n` */
export const BIT = { bram: 1, oswin: 2, edna: 4, mark: 8, name: 16 }, THREE = 7;
/* the names Aldwyn gives to one who asks him that way: the last page is written by whether he did */
let named = false;
const rec = (q) => S.c.quests[q] || (S.c.quests[q] = { s: 0, n: 0 });
export const has = (k) => !!(S.c.quests[SPINE.home] && S.c.quests[SPINE.home].n & BIT[k]);
/* a stage moved on with its `n` kept (setStage empties it) */
function on(q, s) { const n = rec(q).n; setStage(q, s); rec(q).n = n; G.emit('save'); }

/* ---- the quests. A stage at 5 is a quest you have been told of and not yet been given */
const left = () => [['edna', 'Check on Edna at her cottage'], ['bram', 'See to Bram at the forge'], ['oswin', 'Check on Brother Oswin at the oratory']].filter(([k]) => !has(k));
Object.defineProperty(QUESTS.merchant_knows.stages[20], 'mark', { enumerable: true, get: () => (acting() ? 'act_aldwyn' : undefined) });
QUESTS.merchant_knows.stages[100] = { log: 'The marks aren’t decorative — they’re binding inscriptions. They hold whatever’s inside the dungeons in place, and they’re failing. Aldwyn calculates one season before the containment breaks. He sent me to the Crypt of Embers next to confirm the state of those sigils. Touch nothing, he said.' };
Object.assign(QUESTS, {
  crypt_of_embers: { name: 'The Crypt of Embers', story: true, stages: {
    5: { obj: 'Speak with Aldwyn in Ironhaven', mark: 'act_aldwyn' },
    10: { obj: 'Find the sigils in the Crypt of Embers', mark: 'act_embers' },
    20: { obj: 'Return to Aldwyn', mark: 'act_aldwyn', log: 'The sigils at the Crypt are damaged. Not weathered — chipped, cracked, OVERWRITTEN. New strokes cut on top of the original work, fresh enough the dust hasn’t filled them. Aldwyn needs to see what I saw. Walking back to Ironhaven.' },
    100: { log: 'Months, not centuries. Aldwyn says someone is down there working — making the bindings fail faster. He’s bringing it to Lord Caldric tonight. Captain Brynn at the gatehouse will have orders for me by morning.' } } },
  /* the climb (Session 3710). It has no words of his yet: its name is the approved page's, its one line the name of the place, and it writes nothing down */
  wind_gate: { name: 'The Wind Gate', story: true, stages: { 10: { get obj() { return barred() ? 'Show the sealed paper to Captain Ronan at the North Door, above Ashenmoor. It is your leave to go in' : 'Climb the Wind Gate to the ring of marks at its end'; }, mark: 'act_north' }, 100: {} } },
  caldric_order: { name: 'Lord Caldric’s Commission', story: true, stages: {
    5: { obj: 'Speak with Captain Brynn at the gatehouse', mark: 'act_brynn' },
    10: { obj: 'Clear the lower floor of the Vault of the Tide', mark: 'act_vault', get count() { return EIGHT; } },
    20: { obj: 'Return to Captain Brynn', mark: 'act_brynn', log: 'Eight clear on the lower floor of the Tide. Brynn said clear, don’t chase. The water down there isn’t moving the way water does. Walking up.' },
    100: { log: 'Heavy cuirass from the gatehouse stores. Brynn said it belonged to one of Caldric’s sworn men, who no longer needs it. Survey team deploys tomorrow. Aldwyn wants to see me — Royal Herald’s office, same as always. He has something bigger than this. Don’t keep him waiting, she said.' } } },
  binding_stone: { name: 'The Binding Stone', story: true, stages: {
    5: { obj: 'Speak with Aldwyn in Ironhaven', mark: 'act_aldwyn' },
    10: { obj: 'Kill enemies in Ironhaven dungeons', mark: 'act_dungeons', count: 20 },
    20: { obj: 'Return to Aldwyn', mark: 'act_aldwyn', log: 'Twenty across the Ironhaven dungeons. Aldwyn said the pressure had to drop while he put the next move together. Done. Back to the Royal Herald’s.' },
    100: { log: 'The three sites are one binding. Shadows, Embers, Tide — fragments of a single inscription, split between three anchor points. Someone has been working at it for a long time. Aldwyn pressed a wax seal into my hand without explanation. Royal Mage corps. Carry it always, he said.\n\nAnd — a rider came in from the South Road an hour ago. Smoke on the horizon. Ashenmoor direction. More than a hearth fire. Aldwyn says probably a stubble burn run late. He told me to go home first. Before anything else.' } } },
  the_rubbing: { name: 'The Rubbing', story: true, stages: {
    10: { obj: 'Return to Ashenmoor', mark: 'village', log: 'Aldwyn heard smoke on the south road — Ashenmoor direction, more than a hearth fire. Probably nothing, he said. But he wouldn’t have sent me if he believed that.\n\nI need to get home. Fast.' },
    20: { obj: 'Drive off the wolf-shape stalking the ruins', mark: 'village', log: 'Ashenmoor has been burned to the ground.\n\nBram. Edna. Corwin and the children. Brother Oswin. I don’t know who’s alive and I don’t know who isn’t. Someone came through here while I was in Ironhaven.\n\nAnd something is moving in the ruins. I can hear it from here.' },
    30: { get obj() { return left().map((q) => q[1]).join('. ') || 'Return to Edna for the rubbing'; }, mark: 'act_three', log: 'The thing in the square is dead. Wolf-shaped, near enough, but the proportions were wrong from the shoulders down — too much chest, the back arched like a horse rather than slung low like a wolf, and from the spine seam two arms grew where no arms should be. Almost human, knuckled and clawed. The seams along its back glowed red until I closed them.\n\nSomething is still on the body — bone, half-buried in the seam where the binding tried to close. I should look at that before I do anything else. Some of the buildings in the village are still standing. I should check for any survivors.' },
    40: { obj: 'Return to Edna for the rubbing', mark: 'act_edna' },
    50: { obj: 'Bring the rubbing to Aldwyn in Ironhaven', mark: 'act_aldwyn', log: 'Edna’s rubbing is in my bag. Thirty years old; the crease of long storage still in the paper. She made it when she was younger and she never knew what it said. Someone who CAN read it has been writing back to her cottage in the dark.\n\nShe wants this in Aldwyn’s hands. Says he’s been sitting on a name and will share it when he sees this. Says not to press him on the road — that’s a scholar’s conversation, not a market one.\n\nIronhaven, then. Aldwyn’s office. The door shut.' },
    /* (his words, less what was not told: the names are in one of Aldwyn's two answers, and there is no second act yet to be sent to; its last line is ours. Session 3762) */
    100: { log: () => 'Royal Mage Corps commission. Full ink, full seal. ' + (named ? 'I have the name now — Aldred, the man he used to be, and Varek the man he is now. Aldwyn was sitting on both of them. ' : '') + 'The academies must let me in. The carriage-masters have routes I can take.\n\nNot tonight. Rest tonight. This is as far as the road goes, for now.' } } },
});
const LOGS = {
  mark: 'I took it off the seam. A disc of blackened bone, strung on a sinew cord. There’s a carving on the face — the strokes look like writing, but the order is wrong, as if the hand that made it didn’t know what shape it was making.\n\nAldwyn will likely want to see this.',
  bram: 'Bram went out the way he always said he would. Hammer in one hand, axe still stuck in the other. Edna watched him fall. I saw what she saw.\n\nHe was a good man. He made the first weapon I ever owned. The forge behind him is ash now and I can hear him in it.',
  oswin: 'Brother Oswin is alive.\n\nHe stayed inside when it started. The oratory door is stone and heavy. He heard the Glenn child through it and did not open. He knows it was the right tactical choice. He is not treating it that way.\n\nHe said something I need to carry to Aldwyn: “It wasn’t a binding being strained. It was a binding being edited.” I don’t know what it means. He said Aldwyn will.',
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
   to the paper Aldwyn gives after the Crypt of Embers, or to a blow. This flag of the world's is his leave. (Michael, 27 Dec 2026, over his A
   on #3233 of an hour before, "when Aldwyn sends you home": "I feel like the wind gate should be completed before the water one.") */
export const LEAVE = 'wardens_leave', PAPER = 'sealed_paper', LIT = 'act_lit';   /* LIT: the hall's ring has been touched: its light is yours, and the stones in the world are awake */
export const barred = () => acting() && !flag(LEAVE);
/* the act begun: its own flag, and the two that put the Wind gate's guard and the Sky Leviathan in the hall (world/gatekeepers.js,
   actors/leviathan.js). A new game's first act or a link's: the ordinary game calls it never */
export function begin() { setFlag('act'); setFlag('wind_keepers', 'all'); setFlag('leviathan'); }

/* ---- what counts */
/* the eight on the Vault's floor, by their ids (world/ironhaven-vault-*.js); a ninth and a tenth stand on its gallery and are not of it */
const FLOOR = ['a:0', 'a:1', 'a:2', 'b:0', 'b:1', 'b:2', 'c:0', 'c:1'].map((k) => 'vault:' + k), EIGHT = FLOOR.length;
const bits = (n) => { let k = 0; for (; n; n &= n - 1) k++; return k; };
const DEEP = /^iron-(embers|vault)/;
const once = new WeakSet();   /* (one that gets up again is one enemy: game/embers.js) */
function fell(a) {
  if (!acting() || a.team !== 'foe') return;
  const o = FLOOR.indexOf(a.id), q = SPINE.order;
  if (o >= 0 && stage(q) < 20) {   /* before you were sent they are remembered by name, and after it they are counted */
    const r = rec(q); if (r.s < 10) r.n |= 1 << o; else { r.n++; G.emit('quest'); if (r.n >= EIGHT) setStage(q, 20); }
  }
  if (DEEP.test(a.zone) && !once.has(a)) { once.add(a); const r = S.c.quests[SPINE.stone]; if (r && r.s === 10) { r.n++; G.emit('quest'); if (r.n >= 20) setStage(SPINE.stone, 20); } }
}
/* the oldest stone looked at: it is enough to have looked, before or after he asked */
export function looked() { const q = SPINE.crypt, s = stage(q); if (s >= 20) return; if (s === 10) setStage(q, 20); else { rec(q).n = 1; G.emit('save'); } }

/* ---- the named steps the talk takes */
export const Steps = {
  marksTold() { if (stage(SPINE.merchant) !== 20) return; take('edna_account'); setStage(SPINE.merchant, 100); earn(60); give('of_binding_stones'); on(SPINE.crypt, 5); },
  toCrypt() { const q = SPINE.crypt, was = rec(q).n; if (stage(q) >= 10) return; setStage(q, 10); if (was) setStage(q, 20); },
  /* the Wind gate next, and Captain Brynn's order after it; one who has climbed it already, by beating its Warden, has the order at once */
  cryptTold() { if (stage(SPINE.crypt) !== 20) return; const lit = flag(LIT); if (lit) on(SPINE.order, 5); setStage(SPINE.crypt, 100); earn(100); if (lit) return; if (barred()) give(PAPER); setStage(SPINE.wind, 10); },
  windDone() { if (!flag(LIT)) return; G.emit('note', 'The gate’s light is yours. Three stones out in the world have woken.'); if (stage(SPINE.crypt) < 100 || stage(SPINE.order) >= 5) return; setStage(SPINE.wind, 100); on(SPINE.order, 5); },
  toVault() { const q = SPINE.order, was = bits(rec(q).n); if (stage(q) >= 10) return; setStage(q, 10); rec(q).n = was; if (was >= EIGHT) setStage(q, 20); },
  vaultTold() { if (stage(SPINE.order) !== 20) return; setStage(SPINE.order, 100); give('crown_mail'); earn(120); setStage(SPINE.stone, 5); },
  toTwenty() { if (stage(SPINE.stone) < 10) setStage(SPINE.stone, 10); },
  sentHome() { if (stage(SPINE.stone) !== 20) return; setStage(SPINE.stone, 100); give('aldwyn_seal'); earn(150); burn(); setStage(SPINE.home, 10); },
  rubbing() { if (stage(SPINE.home) >= 50 || !has('bram') || !has('oswin')) return; saw('edna'); if (!count('rubbing')) give('rubbing'); on(SPINE.home, 50); },
  heard() { if (stage(SPINE.home) === 50) rec(SPINE.home).n |= BIT.name; },
  commission() { if (stage(SPINE.home) !== 50) return; named = has('name'); take('rubbing'); give('mage_commission'); setStage(SPINE.home, 100); },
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
export const markAt = (key, m, room, at) => { MARKS[key] = m; spots[key] = { room, at }; };
const ORDER = ['vale', 'deepwood', 'ironhaven'];
function gateTo(region, to) {   /* the way out of a region toward another, in its own metres */
  const i = ORDER.indexOf(region), j = ORDER.indexOf(to); if (i < 0 || j < 0 || i === j) return null;
  const w = REGIONS[region].ways.find((q) => q.to === ORDER[i + Math.sign(j - i)]), H = 1010; return w && (w.edge === 'w' ? { x: -H, z: w.at } : w.edge === 'e' ? { x: H, z: w.at } : w.edge === 'n' ? { x: w.at, z: -H } : { x: w.at, z: H });
}
/* { x, z } in the zone you stand in, null for what the compass would have said without this, false for nowhere */
const SMALL = { x: 458, z: 170, ring: { x: -30, z: 14 } };   /* the small gate's door in the Deepwood (world/gate2ruin.js, `RUIN`), and the ring in its last room */
export function toward(key, m) {
  if (!acting()) return null;
  if (key === 'gate' || key === 'sigil') return G.zone === 'gate2' ? (key === 'sigil' ? SMALL.ring : false) : G.zone === 'deepwood' ? SMALL : REGIONS[G.zone] ? gateTo(G.zone, 'deepwood') : false;
  const s = spots[key], to = regionOf((m && m.zone) || 'vale'), room = s && (typeof s.room === 'function' ? s.room() : s.room); if (room && G.zone === room) return s.at ? s.at() : false;
  if (REGIONS[G.zone]) return G.zone === to ? null : gateTo(G.zone, to);
  return null;
}

let talkFor = null, tick_ = null, gate = null;
/* the talk and the people are handed in by their own files, so that nothing imports in a circle */
export const wireAct = (o) => { if (o.talk) talkFor = o.talk; if (o.tick) tick_ = o.tick; if (o.gate) gate = o.gate; };
let hurry = 0;
G.act = {
  get on() { return acting(); }, told, toward,
  /* the road to Ironhaven: open to one who carries Corwin's word north */
  road: () => acting() && stage(SPINE.merchant) >= 20,
  /* the Vault of the Tide's door does not open until its order can be had: what was fought in there before would be fought for nothing */
  shut: (room) => acting() && room === 'iron-vault' && early(),
  /* an errand of the village's cannot begin once it has burned (game/quests.js, `setStage`) */
  /* what the tracker says when no quest does: whom to see first in the village, and that the act is over (Session 3762). Not a quest: nothing is kept or paid */
  row: () => (!acting() ? null : stage('out_of_dark') === 100 && !stage('first_blood') ? { name: 'Ashenmoor', obj: 'Speak with Bram at the forge', mark: 'bram' } : stage(SPINE.home) === 100 && !active().length ? { name: 'The First Act', obj: 'It ends here, for now. The land is still yours to walk' } : null),
  over: (q) => acting() && flag('burned') && ENDED.includes(q),
  talk: (id, npc) => (!acting() ? null : id === 'captain' && gate ? gate.talk : talkFor ? talkFor(id, npc) : null),
  /* the big gate (world/act-gate.js): E at its door, E at the ring in its hall, and who is not in the table of enemies */
  turned: () => !!gate && gate.turned(), light: (s) => !!gate && gate.light(s), keep: (rows) => (gate ? gate.keep(rows) : rows),
  tick(dt) {
    if (gate) gate.tick(dt); if (tick_) tick_(dt); if (!acting() || !G.started || G.player.dead) return;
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
G.on('death', fell);
G.on('inv', () => { if (acting() && stage(SPINE.home) >= 30 && count('faolchu_mark')) saw('mark'); });
export { kept };
