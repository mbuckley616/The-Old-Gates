// The widow's fire (Session 4168; docs/story/the-fire-on-the-tower.md, his B of 26 Dec 2026, and his word of 1 Jan 2027 that it is built). An errand of
// Ironhaven's, beside the first act and never in its way: a baker builds up a fire on the city wall every night for a husband who rode north, and
// something else comes to it. In here is what it is: its stages, its words, its marks, what it pays. What is seen of it (the lantern on the roofs, the
// ladder up to them, the woman at the top, the gargoyle and the burning tower) is game/widow-top.js, which comes with the city.
//
//   10   somebody carries a lantern over the roofs after midnight. Given by Captain Brynn, or begun by climbing after the lantern unasked
//   20   the chase is done and she is at the top of the tower, by her fire
//   30   you have said one thing or the other (`S.c.met.nell_said`), and it has come. Whichever you said
//   40   it is dead, and she has something to say: two versions
//   50   Captain Brynn is to be told. She pays, and lets the fire be lit
//   100  the tower burns every night (the world's flag `tower_fire`)
// A stage never goes back. Left half way, by a door, a save or the day, what is next is there again after the next midnight (`hours`).
// EVERY LINE AND BOTH NAMES ARE DRAFTS for Michael to mend (the numbers are the page's for his card).
import { G } from './ctx.js';
import { S, earn, give, setFlag } from './state.js';
import { QUESTS, stage, setStage } from './quests.js';
import { acting, markAt, wireAct } from './act-one.js';

export const FIRE = 'widows_fire', NELL = 'act_nell', THING = 'widow:garg';
export const TOWER = { x: 63.33, z: -84, y: 241, r: 5.7 };                 /* the top of the wall's tower over the Lake Gate's side (world/ironhaven-wall.js) */
export const ROOFS = { x: -13.2, z: -284.6, y: 241.3 };                    /* the foot of the ladder, in the lane at the top of the King's Way */
export const at = () => stage(FIRE), said = () => S.c.met.nell_said || null;
/* she goes up between midnight and five, and the quest's nights are those */
export const hours = (h = G.sky ? G.sky.hour : S.w.hour || 0) => h < 5;
/* and when the tower burns, once it may: dusk to sunrise */
export const dark = (h = G.sky ? G.sky.hour : S.w.hour || 0) => h >= 18.5 || h < 6;

const bye = ['Farewell.', null], asked = () => !!S.c.met.widow_asked;
let top = null;                                                            /* (`Top`, game/widow-top.js, once the city has come) */
export const wireTop = (o) => { top = o; };

// ---------------------------------------------------------------- what it does, by name
export const Widow = {
  /* Brynn's asking taken */
  taken() { S.c.met.widow_asked = true; if (!at()) setStage(FIRE, 10); G.hud.trackDirty = true; G.emit('save'); },
  /* or the lantern followed by one whom nobody asked */
  seen() { if (!at()) setStage(FIRE, 10); G.hud.trackDirty = true; },
  reached() { if (at() && at() < 20) setStage(FIRE, 20); G.hud.trackDirty = true; },
  /* said to her, one thing or the other, and the first of them stands */
  say(how) { if (at() !== 20) return; S.c.met.nell_said = how; setStage(FIRE, 30); G.hud.trackDirty = true; },
  killed() { if (at() !== 30) return; setStage(FIRE, 40); G.hud.trackDirty = true; },
  thanked() { if (at() !== 40) return; give('bread', 3); setStage(FIRE, 50); G.hud.trackDirty = true; },
  paid() { if (at() !== 50) return; S.c.met.widow_asked = true; earn(80); setFlag('tower_fire'); setStage(FIRE, 100); G.hud.trackDirty = true; },
};

// ---------------------------------------------------------------- the journal
const night = (by, day) => (hours() || (top && top.near) ? by : day);
const LOG = {
  brynn: 'Somebody builds up a fire on the city wall at night, and Captain Brynn wants to know who, and why. They come over the roofs at the top of the King’s Way after midnight, with a lantern. Something else comes to the fire, she says. She did not say what.',
  roofs: 'There is somebody on the roofs over the King’s Way, after midnight, with a lantern. They saw me, and they did not put it out.',
  top: 'I followed the lantern over the roofs and down into the street and up onto the wall. It is a woman, and the fire is hers.',
  out: 'I asked her to put it out. She wanted one more night. We did not get one.',
  keep: 'I told her I would keep it to myself. That was the last quiet moment anyone had up there.',
  dead: 'It is dead. It came down off the mountains to a fire that was lit for somebody else.',
  nell: 'Her name is Nell, and she bakes. Jory rode north in the spring, and she lit the tower so that he could find the city in the dark. I do not know where he is. I think she does not ask any more. Captain Brynn should hear it from me.',
  end: 'The watch lights the tower at dusk now, and builds it high. Nothing comes to it. Nell takes them bread.',
};
QUESTS[FIRE] = { name: 'The Fire on the Tower', stages: {
  10: { get obj() { return top && top.chasing ? 'Follow the lantern' : night('Climb to the roofs at the top of the King’s Way, and find the lantern', 'After midnight, find the lantern on the roofs at the top of the King’s Way'); }, mark: 'widow_roofs', log: () => (asked() ? LOG.brynn : LOG.roofs) },
  20: { get obj() { return night('Speak with the woman by the fire on the tower', 'After midnight, go back to the fire on the tower'); }, mark: 'widow_tower', log: LOG.top },
  30: { get obj() { return night('Kill the gargoyle that has come to the fire', 'After midnight, go back to the tower and kill the gargoyle'); }, mark: 'widow_tower', log: () => LOG[said() || 'out'] },
  40: { obj: 'Speak with Nell on the tower', mark: 'widow_tower', log: LOG.dead },
  50: { obj: 'Tell Captain Brynn about the fire', mark: 'act_brynn', log: LOG.nell },
  100: { log: LOG.end } } };
/* where it points: an area of roofs, or the lantern itself while you run after it; then the tower, and who is on it */
markAt('widow_roofs', { zone: 'ironhaven', get x() { const r = top && top.chasing; return r ? r.x : ROOFS.x; }, get z() { const r = top && top.chasing; return r ? r.z : ROOFS.z; }, get y() { const r = top && top.chasing; return r ? r.y : undefined; },
  get on() { return top && top.chasing ? 'thing' : 'area'; }, r: 26, get words() { return top && top.chasing ? 'The lantern' : 'The top of the King’s Way'; } });
markAt('widow_tower', { zone: 'ironhaven', x: TOWER.x, z: TOWER.z, y: TOWER.y, get on() { return at() === 30 ? 'thing' : 'person'; }, get words() { return at() === 30 ? 'The fire on the tower' : S.c.met[NELL] ? 'Nell' : 'The fire on the tower'; }, get who() { return at() === 30 ? null : NELL; } });

// ---------------------------------------------------------------- what Captain Brynn says of it. Her own tree is game/act-one-talk.js, which takes these in
const open = () => at() < 50 && !asked();
/* whether hers begins with this: always where she has to be told, and otherwise only where she has nothing of her own to say (`idle`) */
export const brynnOpens = (idle) => (at() === 50 ? 'w_done' : !idle ? null : at() >= 100 ? 'w_after' : asked() ? 'w_wait' : S.c.met.act_brynn ? 'w_hail' : null);
/* laid at the end of what she says to one she has no orders for; and the question that asks for it, beside her orders */
export const HAIL = () => (open() ? '\n\n' + /* DRAFT 1 */ 'There is one small thing, if you’re ever up late.' : '');
export const ANY = ['What small thing?', 'w_ask', open], ELSE = ['Is there anything else, Captain?', 'w_ask', open];
const why = ['Why does a fire matter?', 'w_why'], who = ['Do you know who it is?', 'w_who'];
export const BRYNN_FIRE = (name) => ({
  w_hail: [/* DRAFT 1 */ 'No orders. There is still that one small thing, if you’re ever up late.', [ANY, bye]],
  w_ask: [/* DRAFT 2 */ 'Somebody lights a fire on my wall. The tower over the lake, along from this gate. The baskets up there are kept low, by my order. That one gets built up at night until you could see it from the mountains.', [why, who, ['I’ll find out.', 'w_go', open, Widow.taken], ['Not tonight.', null]]],
  w_why: [/* DRAFT 3 */ 'Because something comes to it. Two of my men have seen it go over the roofs, and neither of them will tell me what it was. I want that fire out before it lands.', []],
  w_who: [/* DRAFT 4 */ 'No. They come after midnight, over the roofs at the top of the King’s Way, with a lantern. My men wear mail. They tried the roofs once.', []],
  w_go: [/* DRAFT 5 */ 'After midnight, then. There’s a roofer’s ladder in the lane at the top of the King’s Way. Don’t hurt whoever it is. I want to know why they do it.', [bye]],
  w_wait: [/* DRAFT 6 */ 'It was lit again last night. The roofs at the top of the King’s Way, after midnight. There’s a ladder in the lane.', [why, who, bye]],
  w_done: [() => (S.c.met.act_brynn ? '' : name() + '\n\n') + /* DRAFT 7 */ 'There’s a dead gargoyle on my tower. It took four men to turn it over. That was you, I think.', [['It came to the fire. The fire was Nell’s, the baker. She lit it for her husband.', 'w_nell']]],
  w_nell: [/* DRAFT 8 */ 'I know Nell. I eat her bread. Jory’s on my gate roll, going out. He isn’t on it coming in.', [['It would mean a lot to her to see it lit.', 'w_fire']]],
  w_fire: [/* DRAFT 9 */ 'Then it’s lit. Nothing is coming to it now. The watch will see to it at dusk, every night, and they can build it as high as they like.\n\nAnd this is yours. It’s out of the gate’s purse, so don’t count it in front of me.', [bye], () => { Widow.paid(); }],
  w_after: [/* DRAFT 10 */ 'They light it at dusk now. I’ve men asking for that post. She brings them bread.', [bye]],
});

// ---------------------------------------------------------------- Nell: at the top, and after
const how = () => (said() === 'keep' ? 'kept' : 'faced');
export const NELL_TALK = {
  root: () => (at() >= 50 ? 'later' : at() === 40 ? 'after' : 'hello'),
  /* what ends it is what you choose: the thing comes as her words stop, and nothing else is asked */
  get ends() { return at() >= 30; },
  nodes: {
    hello: [/* DRAFT 11 */ 'You can run. Most of them go home from the second roof.\n\nI’m Nell. I bake, down by the gate. Mind the sparks.', [['Who is the fire for?', 'who'], ['Why did you run from me?', 'ran']], null, 'She puts another log on. She does not stop for you.'],
    ran: [/* DRAFT 12 */ 'So you’d follow me, and not find this. I take everyone round by the roofs first. You were meant to fall off.', []],
    who: [/* DRAFT 13 */ 'My husband. Jory. He rode north in the spring. He’ll come home in the dark, because he never set out on time in his life, and he’ll go straight past. He gets lost going to the privy.', [['Has there been any word of him?', 'word'], ['What if he isn’t coming, Nell?', 'late'], ['Put it out, Nell. They can see it from the mountains.', 'out'], ['I’ll keep your secret.', 'keep']]],
    word: [/* DRAFT 14 */ 'No. He can’t write. He can’t cook, either. I think about that more.', []],
    late: [/* DRAFT 15 */ 'He’s late.', []],
    out: [/* DRAFT 16 */ 'I know. I know it has to be.\n\nGive me tonight. One more night, and then I’ll—', [['(You look up.)', null]], () => { Widow.say('out'); }, null],
    keep: [/* DRAFT 17 */ 'Would you? Nobody’s ever said that. I’ll put a loaf by for you. Every morning, I’ll—', [['(You look up.)', null]], () => { Widow.say('keep'); }, null],
    after: [/* DRAFT 18 */ 'It came for my fire. There are children asleep under this wall, and I was up here putting wood on.\n\nHe isn’t coming, is he?', [['I don’t know, Nell.', how], ['No. I don’t think he is.', how]], null, 'She is looking at the thing, and not at the fire.'],
    faced: [/* DRAFT 19 */ 'No. Well.\n\nYou asked me to put it out, and I’d have said one more night until somebody was dead. Thank you for that. I couldn’t have looked at it by myself.\n\nHere. It’s this morning’s. Tell the captain it was me.', [['What will you do now?', 'now'], bye], () => { Widow.thanked(); }],
    kept: [/* DRAFT 20 */ 'No. Well.\n\nYou said you’d keep it for me. There’s nothing left to keep, with that lying there. But you said you would, and I’ll remember it. Thank you.\n\nHere. It’s this morning’s. Tell the captain it was me.', [['What will you do now?', 'now'], bye], () => { Widow.thanked(); }],
    now: [/* DRAFT 21 */ 'Go down and light the oven. They’ll all want bread, whatever’s on the wall.', [bye]],
    later: [/* DRAFT 22 */ 'The watch do the fire now. They build it all wrong. I only bring the bread.', [bye]],
  },
};
export const nellSpeaks = () => at() === 20 || at() >= 40;

wireAct({ widow: { tick(dt) { if (top) top.tick(dt, acting()); } } });

