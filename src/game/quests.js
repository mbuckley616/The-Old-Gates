// The story's part of the game: what is asked of you, what people say, what they sell, and what your choices change.
import { G, say } from './ctx.js';
import { S, flag, setFlag, setPicked, give, take, count, earn, pay, note, gain, mark, skill, perk, weaponSkill, recalc, wearing, ITEMS } from './state.js';
import { paid } from './lodging.js';   /* the inn's room by the week (Session 3603), on a line of its own */
import { job as liftJob, carry as liftCarry, paid as liftPaid } from './liftjob.js';   /* Redmouth's rope and the lift (Session 3524) */

/* what the first line of the journal says was laid on you (backlog 1.1). The sword's is the slice's; the bow's and the
   staff's he passed as written on 10 Dec */
/* the wand's is his to write and he has not yet: until then the journal of one who woke with a wand leaves the thing out */
const WOKE = { sword: 'a rusted sword laid on me like a knight’s', bow: 'a bow and its arrows laid by me like a hunter’s', staff: 'an old staff laid in my hands like a pilgrim’s', wand: 'a wand laid along my arm like a healer’s' };
const woke = () => { const w = S.c.laid in WOKE ? WOKE[S.c.laid] : WOKE.sword; return w ? w + ' and ' : ''; };
export const QUESTS = {
  out_of_dark: { name: 'Out of the Dark', story: true, stages: {
    10: { obj: 'Go down to the village in the vale', mark: 'village', log: () => 'I woke on a stone bier in a crypt on a hill, with ' + woke() + 'no memory of lying down. The door stood open on morning. There is a village below, and smoke, and somebody’s hammer going.' },
    100: { log: 'Ashenmoor, they call it. Lime walls, thatch, a forge older than the rest. People looked at the hill I had come down and then looked at me.' } } },
  first_blood: { name: 'First Blood', story: true, stages: {
    10: { obj: 'Put down five of the uncleared inside the north door', mark: 'gate', count: 5, log: 'Bram the smith wants five of the dead that walk inside the north door — the Dungeon of Shadows, by the Crown’s name for it. He says he will know what he is talking to when I come back. The door is north over the bridge, under the cliff.' },
    20: { obj: 'Return to Bram', mark: 'bram', log: 'Five. They do not bleed, and they do not stop for a scratch. Back to Bram.' },
    100: { log: 'Bram counted nothing and believed me anyway. He put an iron sword in my hand — owed, he said, not given — and sent me to Edna, who has waited thirty years to tell somebody something.' } } },
  strange_markings: { name: 'Strange Markings', story: true, stages: {
    5: { obj: 'Speak with Edna, the healer', mark: 'edna', log: 'Bram says Edna will want to look at me.' },
    10: { obj: 'Reach the ring of marks at the end of the nave', mark: 'sigil', log: 'Edna went into that door at twenty-two and found a ring of marks cut in the floor at the nave’s end: not letters, and certainly writing. She made a rubbing and said nothing for thirty years. She wants to know if the marks are still as she drew them. There is a keeper before them. There always was.' },
    20: { obj: 'Decide what to do with the sigil', mark: 'sigil', log: 'The keeper is down. The ring is here, and it is not as Edna drew it. Strokes have been lengthened. A circle has been closed that was open. It is warm under the hand, and it knows the hand is there.' },
    30: { obj: 'Return to Edna', mark: 'edna' },
    100: {} } },
  merchant_knows: { name: 'The Merchant Knows', story: true, stages: {
    10: { obj: 'Bring Edna’s account to Corwin, by the east fields', mark: 'corwin', log: 'Edna has written it all down at last: four pages and the rubbing. It goes to Corwin, the merchant at the east edge. He is not what he sells himself as, she says.' },
    20: { obj: 'Take the north road to Ironhaven', mark: 'north_road', log: 'Corwin gave me a name to carry — Aldred — and a man to carry it to: Thurstan, who keeps the Royal Herald’s rolls in Ironhaven. Don’t say it loudly, he said, and don’t say it in there. The road north is long.' } } },
  grey_wheat: { name: 'Grey Wheat', stages: {
    10: { obj: 'Kill the old wolf of the Greywood', mark: 'den', log: () => 'Tom has lost four ewes this month to wolves out of the Greywood, east of the river. There is an old one that leads them. He also says the wheat by the crypt is coming up grey, and that nobody wants to hear it.' + (S.c.met.tom_skin /* (only one who took it from him has heard him ask) */ ? ' He wants to see its skin.' : '') },
    20: { obj: 'Return to Tom', mark: 'tom', log: 'The old wolf is dead. It was thinner than it should have been. The whole pack was.' },
    100: { log: 'Tom paid me. The wolf was starving, with four of his ewes inside it. Something drove it down out of the high wood. Tom’s wheat is still grey.' } } },
  strongbox: { name: 'A Small Matter', stages: {
    10: { obj: 'Recover Corwin’s strongbox from the old watchtower', mark: 'ruin', log: 'Corwin has lost a strongbox off the east road, and the lads carrying it. He thinks the men in the old watchtower have it. Unopened, he said. He was particular about that.' },
    20: { obj: 'Bring the strongbox to Corwin', mark: 'corwin', log: 'I have Corwin’s box. It is heavy, and it does not rattle like coin.' },
    100: {} } },
  moonwort: { name: 'What It Is For', stages: {
    10: { obj: 'Gather six moonwort for Mira', mark: 'meadows', log: 'Mira wants six moonwort. It grows where the grass is long and the ground stays wet — the river meadows.' },
    20: { obj: 'Bring the moonwort to Mira', mark: 'mira' },
    100: { log: 'Mira showed me the steeping of it, and cut my flask a fourth measure.' } } },
};
// what a finished quest pays toward the level (Michael's A on #2059): a step of the story three marks, any other quest two
export const PAYS = { story: 3, other: 2 };
export const stage = (q) => (S.c.quests[q] ? S.c.quests[q].s : 0);
const told = (t) => (G.act ? G.act.told(t) : t);   /* three phrases that the joined first act cuts (game/act-one.js; Session 3700) */
export function setStage(q, s) {
  const d = QUESTS[q], cur = S.c.quests[q] || (S.c.quests[q] = { s: 0, n: 0 });
  if (cur.s >= s || (G.act && G.act.over(q))) return; const was = cur.s; cur.s = s; cur.n = 0;
  const st = d.stages[s] || {};
  if (st.log) note(told(typeof st.log === 'function' ? st.log() : st.log), q);
  if (s >= 100) { const n = d.story ? PAYS.story : PAYS.other; G.emit('banner', d.name, 'Completed · ' + n + ' toward your level'); say('quest'); mark(n); gain('speech', 3); }
  else if (!was) { G.emit('banner', d.name, 'Begun'); say('quest'); }
  else { G.emit('note', 'Journal: ' + d.name, 'quest'); say('ui_page'); }
  G.emit('quest', q, s); G.emit('save');
}
export const active = () => Object.keys(S.c.quests).filter((q) => S.c.quests[q].s > 0 && S.c.quests[q].s < 100 && QUESTS[q].stages[S.c.quests[q].s]);
export const objective = (q) => { const st = QUESTS[q].stages[stage(q)]; if (!st || !st.obj) return ''; return told(st.obj) + (st.count ? ` (${Math.min(S.c.quests[q].n, st.count)}/${st.count})` : ''); };

export const SPELLS = {
  /* the two old words (Sessions 3150 to 3932): nothing gives either now. A character who has one keeps it until the Wind gate gives still air in its place (game/gatecast.js; his A on
     #3493, 28 Dec 2026; Session 3933). What the great gates give are rows of this table too, laid in there */
  slan: { name: 'Slán', gloss: 'whole', cost: 30, kind: 'heal', power: 45, desc: 'The old word for whole. Wounds close.' },
  caor: { name: 'Caor', gloss: 'ember', cost: 13, kind: 'bolt', power: 34, desc: 'The old word for a thing that burns as it falls.' },
};
export const SHOPS = {
  bram: ['bronze_sword', 'bronze_shield', 'bronze_helm', 'bronze_cuirass', 'bronze_greaves', 'steel_sword', 'iron_greatsword', 'iron_greataxe', 'iron_maul' /* (Session 4078) */, 'wood_axe', 'iron_mace', 'iron_axe', 'iron_sword', 'iron_dagger', 'hunting_bow', 'war_bow', 'iron_staff', 'iron_wand', 'steel_staff', 'steel_wand' /* (the iron and steel step of what is not a blade; Session 3775) */, 'arrows', 'iron_shield', 'iron_mail', 'kettle_hat', 'iron_gauntlets', 'iron_greaves'],
  barnaby: ['round_shield', 'torch', 'leather_jerkin', 'leather_cap', 'hide_gauntlets', 'leather_greaves', 'sack_cape', 'striped_cloak', 'hide_cloak' /* (cloaks; Session 3640) */, 'lockpick', 'bread', 'apple'], /* She has what the flask is brewed with, and once her own errand is done the third herb of it, moonwort, which nobody else
     sells: two of its four effects want it. No shop sells a Healing Draught (his A on #3181; Session 3673) */
  get mira() { return ['yarrow', 'bluecap', ...(stage('moonwort') >= 100 ? ['moonwort'] : []), 'ash_charm', 'ember']; }, corwin: ['crown_mail', 'crown_helm', 'crimson_cloak', 'silver_charm', 'ember'],
};

// ---- what the choices do
/* A ring of marks is mended, or taken from. On the older road it is the great gate's, which gives the wind's spell (game/gatecast.js; Session 3933). In the first act it is the small gate's, and
   that teaches no spell: mended, Arcana rises, about three levels to somebody new to it; taken from, there is magicka in you, which goes back if it is mended after all */
export function chooseSigil(how) {
  const first = !S.w.sigil, small = !!(G.act && G.act.on), mend = how === 'seal', key = '(' + (G.Input && G.Input.pad ? 'LT' : 'F') + ')', back = mend && S.w.sigil === 'tear'; S.w.sigil = how; const gift = !small && G.gateGives ? G.gateGives('gaoth', mend ? 'mend' : 'take') : null;
  if (mend) {
    S.w.corrupt = 0; setFlag('sealed'); setFlag('torn', false);
    note(first ? 'I set my hand to the ring and drew the long strokes short again, and opened the circle that had been closed — I do not know how I knew to. The warmth went out of the stone. Something, a long way off, stopped what it was doing and looked up. ' + (small ? 'I came away reading the old marks a little better than I went in.' : 'I came away with a word in my mouth I did not have before: ciúin.') : 'I went back and mended what I had opened. ' + (small ? 'What I took is gone back into the stone.' : 'The word I took is still mine, and sits easier.') + ' The sky will take a day to forgive me, I think. I do not know about the other thing.', 'strange_markings');
    G.emit('banner', 'The ring is mended', gift ? 'You have learned ' + gift.name + ' ' + key : small && first ? 'You understand the old marks better: Arcana rises' : small ? 'The magicka you took goes back into the stone' : ''); say('sigil_seal');
  } else {
    S.w.corrupt = 3; setFlag('torn'); setFlag('sealed', false);
    note('I set my hand to the ring and took what it held. It came up my arm like heat from a forge door, and the marks ran like wax behind it. The light outside will be different now; I knew that before I saw it. Something, a long way off, stopped what it was doing and looked up. ' + (small ? 'I came away with more in me than I went in with.' : 'I came away with a word in my mouth I did not have before: ciúin.'), 'strange_markings');
    G.emit('banner', 'The ring is opened', gift ? 'You have learned ' + gift.name + ' ' + key : small ? '20 more magicka' : ''); say('sigil_tear');
  }
  if (first) { S.c.bonus.mp += mend ? 0 : 20; gain('arcana', small && mend ? 60 : 30); if (!small) setStage('strange_markings', 30); /* (the act's own quest for it: game/act-one.js; Session 3799) */ } else if (small && back) S.c.bonus.mp = Math.max(0, S.c.bonus.mp - 20);
  recalc(); G.emit('sigil', how); G.emit('save');
}

// ---- talk. A node is [text, options, onEnter]; an option is [label, next, condition, effect]. Text and next may be functions.
const q = stage;
const bye = ['Farewell.', null];
/* a line said back to an errand taken: the answer that leads to it still counts as leading nowhere on, so the list it was asked from stays beside it (Session 4165's rule) */
const reply = (words) => Object.assign([words, [bye]], { reply: true });
const healed = () => { const p = G.player; p.hp = p.hpMax; G.fx?.heal(p); say('heal'); };
const T = {};
T.bram = { root: () => (!S.c.met.bram ? 'first' : q('first_blood') === 0 ? 'offer' : q('first_blood') === 10 ? 'wait' : q('first_blood') === 20 ? 'done' : 'after'), nodes: {
  first: ['You came down off the crypt hill. Nobody comes down off the crypt hill. They get carried up it.', [['Where is this?', 'where'], ['I woke up there. I don’t know how I came to it.', 'woke'], ['I’m looking for work.', 'offer']]],
  where: ['Ashenmoor. Last hearth before An Bealach Mór and the north door. My grandfather lit the first forge here and the village grew round it like moss round a stone.', [['I woke in the crypt. I don’t know how.', 'woke'], ['I’m looking for work.', 'offer']]],
  woke: ['Then you know less than I do, and I know little enough. Edna will want a look at you. But not before I’ve had one.', [['Meaning?', 'offer']]],
  offer: ['The door in the north wall. The Crown calls it the Dungeon of Shadows and keeps a camp at its foot, and things walk out of it by night all the same. The uncleared, we call them. I’ve asked the council thirty years to take that door seriously.\n\nSo. Go in. Put five of them down. Come back, and I’ll know what I’m talking to.', [['Five. Done.', 'go', null, () => { setStage('first_blood', 10); give('smith_hammer'); }], ['Not yet.', null]]],
  /* the hammer is in your pack as he says it, whatever you carry (his "as picked" on who and on the line, 10 Dec) */
  go: ['Not with that, you won’t. Here. It’s a forge hammer and it’s never been anything else. But those things are old mail with nothing left inside to bleed, and an edge only skates on them. Break them.\n\nNorth over the bridge, then under the cliff. You can’t miss it. Nobody ever has.', [bye]],
  wait: [() => `Five. I’ll know if it’s four. ${S.c.quests.first_blood.n ? 'You’re at ' + S.c.quests.first_blood.n + ', by the look of your sleeves.' : ''}`, [bye]],
  done: ['Five. Hm. You don’t look it.\n\nHere. That’s my work, not my charity — it was owed the moment you walked back out. Now go and see Edna. She has waited thirty years to tell somebody something, and I think it’s you.', [['I’ll go to her.', null]], () => { give('iron_sword'); earn(50); setStage('first_blood', 100); setStage('strange_markings', 5); }],
  after: [() => (flag('torn') ? 'The sky’s gone the colour of old iron since you came out of that door. I’m not a clever man. I can count to one.' : flag('sealed') ? 'Wheat’s standing straighter this morning. Don’t let it go to your head.' : 'Forge is hot. Say what you need.'), [['There’s a name people don’t say here.', 'name', () => q('strange_markings') >= 10], ['What is An Bealach Mór?', 'road'], bye]],
  name: ['There is. My father said it over this anvil, and his father. It isn’t mine to hand on to a stranger off the hill. Ask Corwin. He’s the kind who collects names.', [['Fair enough.', 'after']]],
  road: ['The great road. North through the pass to Ironhaven. The Crown’s clerks write it “the Ballagh,” because they can’t be bothered with the rest. I can be bothered.', [['Thank you.', 'after']]],
} };
T.edna = { root: () => (q('strange_markings') === 0 ? 'early' : q('strange_markings') === 5 ? 'confess' : q('strange_markings') < 30 ? 'wait' : q('strange_markings') === 30 ? (flag('torn') ? 'backTorn' : 'backSealed') : 'after'), nodes: {
  early: ['Bram sent you? No. Then he hasn’t finished with you, and I’ll not have his leavings. Come back when he has.\n\nYou’re favouring that side. Sit.', [['I’m hurt. Can you help?', 'heal'], bye]],
  heal: ['Hold still. It’s moonwort and it stings; that’s how you know it’s working.', [['Thank you.', null]], healed],
  confess: ['So you’re the one from the hill. Sit down. My knees are bad and I will not say this twice.\n\nThirty years ago I went into all three of the doors in this country, because I was young and nothing had ever hurt me. In the deep of the north one, at the end of the nave, there is a ring of marks cut in the floor. Not letters. I read four tongues and it was none of them, and it was certainly writing.\n\nI made a rubbing. I came home. I said nothing, for thirty years, because what would I have said?', [['Why now?', 'why']]],
  why: ['Because the sheep won’t graze the north pasture, and the dead walk by night, and it is getting worse faster. And because I am too old to go and look.\n\nSo you will go and look. The end of the nave. Tell me whether the marks are still as I drew them. Take the rubbing — I know it by heart.', [['I’ll go.', 'go', null, () => { give('rubbing'); setStage('strange_markings', 10); }]]],
  go: reply('Good. Then come back and tell me, whatever you find. Even if it’s nothing. I’d like it to be nothing.'),
  wait: ['The end of the nave. There is a keeper before the ring; there always was. I got past it by being twenty-two. You’ll have to manage some other way.', [['I’m hurt. Can you help?', 'heal'], bye]],
  backSealed: ['You mended it.\n\nI stood in front of that ring at twenty-two and did not know it could be mended. I thought it was a thing you looked at. Thirty years.\n\nNo — don’t say anything kind. Take this, and this. And wait while I write.', [['It noticed me, Edna.', 'noticed']], () => { earn(80); give('yarrow', 2); give('ash_charm'); }],
  backTorn: ['The marks are changed. Don’t tell me they aren’t; I can see the sky from here.\n\nYou took from it. I won’t say I wouldn’t have, at twenty-two. I will say I’m glad I didn’t know how.\n\nSit. Take what you’re owed. And wait while I write, because this goes further than me now.', [['It noticed me, Edna.', 'noticed']], () => { earn(80); give('yarrow', 2); }],
  noticed: ['Something did. I felt it in my teeth from here.\n\nThere. Four pages, and the rubbing inside. This goes to Corwin, at the east edge by the fields. He is not what he sells himself as. He’ll know where it should go — and you’ll tell him exactly what you did in there, because he will know anyway.', [['I’ll take it to him.', 'pages', null, () => { give('edna_account'); take('rubbing'); setStage('strange_markings', 100); setStage('merchant_knows', 10); }]]],
  pages: reply('Straight there, mind. He’ll be charming about it. Let him, and then make sure he reads it.'),
  after: [() => (flag('torn') ? 'It can be put back, you know. I’d not have thought so before you. Think on it.' : 'Thirty years. I keep saying it. Go on — Corwin’s waiting, and I’ve a hip to rest.'), [['I’m hurt. Can you help?', 'heal'], bye]],
} };
T.corwin = { root: () => (!S.c.met.corwin ? 'first' : 'hub'), nodes: {
  first: ['A customer who walks out of a crypt. I do get the interesting ones.\n\nCorwin. I buy, I sell, I mind my own business and a little of everyone else’s.', [['What do you sell?', 'hub'], bye]],
  hub: [() => (flag('corwin_lied') ? 'Ah. The one who couldn’t find my box. Prices have gone up; it’s the season.' : 'What will it be?'), [
    ['I’ve something from Edna.', 'account', () => q('merchant_knows') === 10 && count('edna_account')],
    ['Have you any work for me?', 'box', () => q('strongbox') === 0],
    ['About your strongbox.', 'boxBack', () => q('strongbox') === 20 && count('strongbox')],
    bye]],
  box: ['A strongbox of mine went astray off the east road, along with the lads carrying it. There’s an old watchtower out that way, and men in it who have mistaken themselves for a toll.\n\nBring the box back unopened and I’ll be generous. I am rarely generous. Ask anyone.', [['I’ll find it.', 'box_yes', null, () => setStage('strongbox', 10)], ['Not my trouble.', null]]],
  box_yes: reply('Good. It’s heavier than it looks. And if the men in the tower offer to sell it to you, don’t. I’ve paid for it once.'),
  boxBack: ['You have it. Do go on.', [['Here. Unopened.', 'boxGive'], ['What’s in it?', 'boxWhat'], ['[Lie] I couldn’t find it.', 'boxLie']]],
  boxWhat: ['Papers. The dull kind that get people killed. Which is why I’d rather have them than not.', [['Here. Unopened.', 'boxGive'], ['[Lie] On second thought — I never found it.', 'boxLie']]],
  boxGive: ['Unopened. How refreshing.\n\nThere’s your generosity, and a little more: I’ll remember it. I remember everything, but this I’ll remember kindly.', [bye], () => { take('strongbox'); earn(90); setFlag('corwin_trust'); gain('speech', 8); setStage('strongbox', 100); note('I gave Corwin his box, unopened. He paid well and said he would remember it kindly. I believe both halves of that.', 'strongbox'); }],
  boxLie: ['No? Pity.\n\nIt’s a heavy thing to carry about for no reason. I’d know. Good day to you.', [bye], () => { setFlag('corwin_lied'); setStage('strongbox', 100); note('I told Corwin I never found his box. He looked at my pack, and then at me, and wished me good day. I have it still. It can be forced, I think.', 'strongbox'); }],
  account: [() => 'Edna wrote it down. Thirty years late and four pages long; that’s Edna.\n\n' + (flag('torn') ? 'And you’ve been at the ring yourself — no, don’t; I can smell it on you like smoke. That will make you very interesting to one or two people, and I’d take care which of them finds you first.\n\n' : '') + 'There is a man in Ironhaven named Thurstan who keeps the Royal Herald’s rolls, and several other things. He will want this. He will want you.', [['What am I walking into?', 'aldred']]],
  aldred: ['You’ll want a name before you meet him, so here is one, and it’s the only thing I’ll give you free: Aldred.\n\nDon’t say it loudly. And don’t say it in there.', [['Who is Aldred?', 'who'], ['I’ll go north.', 'north', null, () => { setStage('merchant_knows', 20); Talk.atClose = () => G.emit('ending'); /* (the last page once he has had his word) */ }]]],
  north: reply('Give Thurstan my regards. He’ll tell you he’s never heard of me.'),
  who: ['A man who went through a door two hundred and fifty years ago, and by every account I trust, has not finished coming back. Ask Thurstan. He’ll tell you the rest more carefully than I would.', [['I’ll go north.', 'north', null, () => { setStage('merchant_knows', 20); Talk.atClose = () => G.emit('ending'); /* (the last page once he has had his word) */ }]]],
} };
T.mira = { root: () => 'hub', nodes: {
  hub: [() => (!S.c.met.mira ? 'You’re the one from the hill. You’re favouring the left knee and you’ve not slept properly — no, don’t answer, it wasn’t a question.\n\nMira. Herbs, draughts, and what they’re for.' : 'What do you need?'), [
    ['Can you teach me anything?', 'ask', () => q('moonwort') === 0], ['I have your moonwort.', 'give', () => q('moonwort') > 0 && q('moonwort') < 100 && count('moonwort') >= 6], 
    ['What happened to the light?', 'light', () => flag('torn')], bye]],
  ask: ['Bring me six moonwort. It grows where the grass is long and the ground stays wet — the river meadows, mostly. Pale, low, a leaf like a half moon. Then I’ll show you what it’s for.', [['I’ll look for it.', 'moonwort_yes', null, () => setStage('moonwort', count('moonwort') >= 6 ? 20 : 10)]]],
  moonwort_yes: reply('Good. Pull it up whole, root and all. And bring your flask when you come back. I can do something about that flask.'),
  give: ['Six. And you pulled them with the root, which most don’t.\n\nWatch. Spirits, not water. Steep, don’t boil. There — and give me that flask; it’s cut mean. I’ll make it hold a fourth.', [['Thank you.', null]], () => { take('moonwort', 6); give('yarrow', 2); give('bluecap', 2); setFlag('flask4'); recalc(); G.player.flasks = G.player.flaskMax; setStage('moonwort', 100); }],
  light: ['You tell me. I’m an apothecary; I notice things. The moonwort by the north pasture came up grey this morning, and you came out of the north door yesterday. I notice things.', [bye]],
} };
T.barnaby = { root: () => 'hub', nodes: { hub: [() => (flag('torn') ? 'Trade’s trade. Whatever else has changed, that hasn’t.' : 'Goods and sundries. If you can carry it and pay for it, it’s yours.'), [['Any news?', 'news'], bye]], news: ['News costs. But this is free: the Crown’s doubled the watch at the north door and halved what they pay for bread. Make of that what you like.', [bye]] } };
T.oswin = { root: () => 'hub', nodes: {
  hub: [() => (flag('torn') ? 'I heard it. I was at the altar and I heard it, like a page being torn out of a bound book.\n\nI am not angry with you. I am writing it down.' : flag('sealed') ? 'The marks are at peace this morning; I felt it before I was told. I have written your name in the day-book, if you will forgive the liberty.' : 'Peace on you, traveller. The oratory is open to any who come down off that hill. Few do.'), [
    ['Who do you pray to?', 'gods'], ['What does your church believe?', 'believe'], ['How did you come to be a priest?', 'how'], ['What do you do with your days, Brother?', 'record'], ['A blessing, Brother.', 'bless'], bye]],
  gods: ['Six of them. The Sea, the Sky, the Stone, the Beasts, the Hearth and the Weaver. Each has a shrine in the oratory.\n\nYou’ve met three already. I’m told you woke on stone. You walked down under the sky. And you’ll be glad of a hearth tonight. We say thank you for that. It’s most of what we do.', [['Who is the Weaver?', 'weaver'], ['Just the six?', 'seventh']]],
  weaver: ['The one who holds the rest together. It’s the hardest to explain to children. I tell them to look at their sleeve.\n\nOver the sea, in Aurenne, they have a great church for the Weaver alone. Here we say good morning to all six.', [bye]],
  seventh: ['There’s a seventh shrine, and it’s empty. It was made for a god called the Guest. The great church in Aurenne says there’s no such god, and that whoever carved it made a mistake.\n\nI dust it all the same. It seems rude not to.', [bye]],
  believe: ['That the world was made, that something is holding it together, and that we should look after our corner of it. So I bury people properly, and I say their names. And I open the door to whoever knocks.\n\nThere are longer answers, and I’ve read them. That last one is the only one I’ve never had to think about.', [['What happens when we die?', 'die'], bye]],
  die: ['Your breath goes back to the Sky and your bones go to the Stone. It was only ever lent to you.', [bye]],
  how: ['I went to the capital at seventeen to be a soldier. Then I met some. I came home and asked the old priest here to teach me something else, and he handed me a broom.', [bye]],
  record: ['I bury people, I bless them, and I write. I’ve kept a book on the great gate for eleven years. Not as a mage — I’ve no gift for it — as a clerk. Someone ought to write down what a thing looked like before it changed.\n\nThat’s eleven books, and nobody has ever asked to read one. Would you? Take the eleventh. I have it by heart.', [['I’ll read it.', 'read'], ['What changed?', 'changed']], () => { if (!count('book_oswin') && !S.c.read.book_oswin) give('book_oswin'); }],
  read: ['Will you? Truly?\n\nThen tell me if the writing’s hard to follow. I’ve never had anyone to ask.', [bye]],
  changed: ['The great gate’s marks. A line is longer than it was. A ring is closed that used to be open. It was this spring, and I don’t know who did it.\n\nIt’s all in the book, and I put it better there.', [['I’ll read it.', 'read']]],
  bless: ['Go carefully, and come back the way you went. That is all any blessing has ever meant.', [bye], () => { const p = G.player; p.stam = p.stamMax; }],
} };
T.sera = { root: () => 'hub', nodes: { hub: [() => (flag('torn') ? 'Whatever you did in there, the night watch is paying for it. Three of them at the bridge before dawn. Move along.' : flag('sealed') ? 'Quiet night. First in a year. I don’t trust it, but I’ll take it.' : 'State your business. No — I heard. The crypt hill. I’ll be watching you until I’m sure, and I’m not quick to be sure.'), [['What are you watching for?', 'watch'], bye]], watch: ['The uncleared, by night. Wolves, by day, since something started driving them down out of the Greywood. And strangers. Keep to the road and we’ll not quarrel.', [bye]] } };
T.nessa = { root: () => 'hub', nodes: { hub: ['The Hammer and Sheaf. A bed’s five, the stew’s in the price, and the fire’s free to look at.', [['A bed for the night. (5 gold)', 'bed', () => S.c.gold >= 5 && !paid('vale-room')], ['A bed for the night. (5 gold)', 'poor', () => S.c.gold < 5 && !paid('vale-room')], /* (nobody is sold a night in the room they have paid the week for: Session 3603) */ ['What do people say?', 'say'], bye]],
  bed: ['Up the stair, on the left. Mind the third step.', [], () => { pay(5); G.emit('rest', 'inn'); }], poor: ['Five, I said. I’m not the oratory.', [bye]],
  say: [() => (flag('torn') ? 'They say the sky’s wrong. They say it loudly, and then they look at the door and say it quietly.' : 'That Tom’s wheat is coming up grey by the old crypt. That the captain up at the soldiers’ camp hasn’t slept since midsummer. That somebody walked down off the crypt hill — but you’d know about that.'), [bye]] } };
/* Tom (the drafts of Session 4152, passed 2 Jan 2027). He has been heard if his asking has: the one line he has while the great gate burns is not it */
const heardTom = () => !!(S.c.met.tom_ask || (S.c.met.tom && !S.c.met['stirs:tom']));
const deal = ['I’ll deal with the wolf.', 'go', null, () => { S.c.met.tom_skin = true; setStage('grey_wheat', 10); }];
const asked = () => { S.c.met.tom_ask = true; };
const tomAsks = [deal, ['What happens if nobody kills him?', 'ruin'], ['Have you tried it yourself?', 'hayfork'], ['Is it only the wolves?', 'wheat'], bye];
const paidTom = () => { if (q('grey_wheat') !== 20) return; earn(40); give('wolf_charm'); setStage('grey_wheat', 100); };
const keepWell = ['Keep well, Tom.', null];
T.tom = { root: () => (q('grey_wheat') === 0 ? (heardTom() ? 'again' : 'ask') : q('grey_wheat') === 10 ? 'wait' : q('grey_wheat') === 20 ? 'done' : 'after'), nodes: {
  ask: ['Can I ask you something? I’m Tom. I’ve got the farm on the east side.\n\nWolves have had four of my ewes this month. They come over the river, out of the Greywood. There’s an old one leads them, grey as a stone wall and half as big again as the others. I sit up every night with a lantern, and he takes one anyway.\n\nI’ll give forty gold to whoever kills him. I know it isn’t much.', tomAsks, asked],
  again: ['The old wolf’s still out there, and I’ve still got forty gold for whoever kills him. I was up all night again.', tomAsks, asked],
  ruin: ['He takes one a week. I’ve worked it out. By spring I won’t have a farm. I’ll have a field.', [deal, bye]],
  hayfork: ['Once. I took a hayfork. He sat down and waited for me.\n\nSo I came home.', [deal, bye]],
  wheat: ['No. The wheat by the crypt’s coming up grey. In the ear. It mills fine and bakes like ash. I showed it to Barnaby at the shop, and he asked what I wanted for it.\n\nBut I can’t pay anybody to fight wheat.', [deal, bye]],
  go: ['You will? Thank you.\n\nGo over the bridge and north along the road. When the great gate fills the sky ahead of you, turn east into the trees, where the oaks go yellow. You’ll hear them before you see them.\n\nAnd bring me his skin, if you can. I’d like to see for myself that it’s him. Then I might sleep.', [bye]],
  wait: [() => (heardTom() ? 'He was out there again last night.\n\nOver the bridge, north along the road, then east into the trees where the oaks go yellow. And bring me his skin, if you can.' : 'You’re the one who’s going after the wolf? I’m Tom, I wrote the notice. Thank you. He’s the old one, half as big again as the others.\n\nGo over the bridge and north along the road. When the great gate fills the sky ahead of you, turn east into the trees, where the oaks go yellow. You’ll hear them before you see them.\n\nAnd bring me his skin, if you can. I’d like to see for myself that it’s him.'), [bye]],
  done: [() => (heardTom() || S.c.met.wolf_notice ? 'You’ve been up in the Greywood. Did you find the old wolf?' : 'Have you come down from the Greywood? I’m Tom. I’ve got the farm on the east side.\n\nYou didn’t see an old grey wolf up there, half as big again as the others? He’s had four of my ewes this month. There’s forty gold for whoever kills him.'), [
    ['He’s dead. This is his skin.', 'skin', () => q('grey_wheat') === 20 && !!S.c.met.old_skin && count('wolf_pelt') > 0], ['He’s dead. I left him in the wood.', 'left', () => q('grey_wheat') === 20]]],
  skin: ['That’s him. None of the others come near that size.\n\nBut feel it. There’s no fat on him at all. He’d had four of my ewes, and he was starving. I don’t think he came down here because he wanted to. I think something drove him out of the high wood.\n\nHere. That’s the forty gold. And have this, it’s wolf’s teeth on a cord. My father wore it every harvest, and he was always the last one to sit down.', [['What could drive out a wolf?', 'drive'], ['Do you want to keep the skin?', 'keep'], keepWell], paidTom, 'You shake the wolf’s skin out. He holds it up against himself, and it comes down past his knees.'],
  left: ['Dead. You’re sure?\n\nNo, I’ll take your word. If I sleep tonight, it was him.\n\nWas he thin? I’ve seen the others cross my top field with the moon behind them, and you can count their ribs. They’d had four of my ewes, and they were starving. I don’t think they came down here because they wanted to. I think something drove them out of the high wood.\n\nHere. That’s the forty gold. And have this, it’s wolf’s teeth on a cord. My father wore it every harvest, and he was always the last one to sit down.', [['What could drive out a wolf?', 'drive'], keepWell], paidTom],
  drive: ['I don’t know. They came down the same month the wheat went grey. That’s all I’ve got. I’m not clever. I just notice when two things happen at once.', [keepWell]],
  keep: ['No. You have it. I’ve had enough of him looking at me.', [keepWell]],
  after: [() => (flag('torn') ? 'Wheat’s gone grey to the hedge now. All of it. I’m not blaming anybody. I’m just saying when.' : 'Quiet nights, since. I keep waking up anyway.'), [bye]] } };
/* Marren Hob, Redmouth's goatherd, at the lift's foot (Session 3524; world/redmouth.js; game/liftjob.js): the first of the
   hamlet's five to speak, and only of this. Her lines are drafts Michael has seen in chat (24 Dec 2026) and his to
   change; the second is hearsay and must stay so. One sentence of the ask is a draft of Session 3535, changed because
   it had become untrue: it was "Tie it on at the legs and come down in the basket." */
T.goatherd = { name: 'Marren Hob', title: 'Goatherd', root: () => (liftJob() === 'given' ? 'ask' : 'done'), nodes: {
  ask: ['You’re going up the old road. Everyone who comes through here with that look is. Then take the line with you. Somebody cut ours at the top, where I can’t get to. Tie it on at the top and bring the end down to the drum here. I’ll make it worth the climb.', [['I’ll take it up.', 'rope', null, () => liftCarry()], ['Who rigged it before?', 'before'], ['Who cut it?', 'cut'], ['Not now.', null]]],
  before: ['Last one to rig it from the top was Aldred, if you believe my gran’s gran. Climbed up with the rope on his back and took nothing for it. That’s a story, mind. The rope’s real enough.', [['I’ll take it up.', 'rope', null, () => liftCarry()], ['Who cut it?', 'cut'], ['Not now.', null]]],
  cut: ['If I knew that I’d not be standing here.', [['I’ll take it up.', 'rope', null, () => liftCarry()], ['Who rigged it before?', 'before'], ['Not now.', null]]],
  rope: reply('Here’s the line, then. Tie it off before you look down. You’ll want to do it the other way round. Don’t.'),
  done: ['That’s my herd seen to before rent day. Here. And the basket’s yours to ride, whenever you like.', [bye], () => { liftPaid(); }],
} };
T.finn = { root: () => 'hub', nodes: { hub: [() => `${S.c.name.toUpperCase()}! Are you the one from the CRYPT? Did you see a ghost? Sera says there’s no ghosts, but Sera says there’s no everything.`, [['No ghosts. Just me.', 'me'], ['Seen anything strange yourself?', 'strange'], bye]],
  me: ['That’s what a ghost would say.', [bye]],
  strange: ['There’s a BOX behind the waterfall. Up past the north door, where the river comes off the cliff. I saw it shine. I’m not allowed up there. You’re allowed everywhere; you’ve got a SWORD.', [['Behind the waterfall. I’ll look.', 'waterfall', null, () => setFlag('finn_tip')]]],
  waterfall: reply('You have to tell me what’s in it! If it’s a sword, it’s MINE, because I saw it first. If it’s spiders, you can have it.') } };
T.captain = { root: () => 'hub', nodes: { hub: [() => (flag('torn') ? 'I’ve sent to Ironhaven. They’ll want a name. I gave them a description. Stay where I can see you.' : flag('sealed') ? 'My watch slept last night. All of them, at once, and nothing came out. I don’t know what you did. I’ve put it in the report as “weather.”' : 'The Crown holds this door. Nobody goes in but by my leave, and I don’t give it — Bram sent you? Then go in. It’s your funeral and his conscience.'), [['What’s inside?', 'inside'], ['May I rest at your fire?', 'fire'], bye]],
  inside: ['A nave. Longer than any church you’ve stood in, and older than the word. The dead in it were our people once — the ones who went in and were never cleared out. We call them the uncleared. And at the far end, a keeper. We don’t go that far.', [bye]],
  fire: ['Sit. The Crown can spare a fire.', [], () => G.emit('rest', 'camp')] } };
T.guard = { root: () => 'hub', nodes: { hub: [() => (flag('torn') ? 'Keep walking.' : S.w.flags.ronan_beaten /* (his leave is past asking for) */ ? 'You beat the captain, so I won’t stop you. Mind how you go in there.' : 'Nobody goes in without Captain Ronan’s leave. If you want to go in, talk to him. I just stand here.'), [bye]] } };
/* The Crown's patrol on the road (world/patrol.js). DRAFTS of Session 3532, for Michael to reword on the Dialog tab: he
   gave the manner, 24 Dec 2026 ("move along, citizen"; "stay on the roads - we've seen wolves in the woods nearby").
   One line and a farewell: the first below whose condition holds. `PATROL_WHEN` is the conditions, each plain, asked of
   the soldier spoken to: where he is (`place`: a bridge, a town, the gate, the outlaws' stretch of road), his region,
   when he last fought beside you. The line is written as the other speakers' are, a chain of `?:` over strings, so that
   the Dialog tab's copy (tools/control-room/talk.mjs) shows each line under its condition */
export const PATROL_WHEN = {
  fought: (w) => G.t - w.foughtT < 90,
  rain: () => !!(G.weather && G.weather.now.rain > 0.05),
  bridge: (w) => w.place === 'bridge',
  night: () => G.sky.hour >= 19.2 || G.sky.hour < 6,
  outlaws: (w) => w.place === 'outlaws',
  gate: (w) => w.place === 'gate',
  town: (w) => w.place === 'town',
  bed: () => G.sky.hour >= 14,
  wood: (w) => w.region === 'deepwood',
};
const patrol = (k) => (!Talk.npc || !Talk.npc.says || Talk.npc.says.includes(k)) /* one posted where some of these are not true has a list of those that are (world/ironhaven-guards.js; Session 3561) */ && PATROL_WHEN[k](Talk.npc || {});
T.patrol = { name: 'A soldier of the Crown', title: 'On patrol', root: () => 'hub', nodes: { hub: [() => (patrol('fought') ? 'That’s the road kept. Wipe your blade before it dries on.' : patrol('rain') ? 'Wet since the last milestone, and the Crown pays the same wet or dry. Mind the bank; it’s all mud.' : patrol('bridge') ? 'Bridge is sound. One side each, and we’ll all get over.' : patrol('night') ? 'Late to be on the road. Keep where a torch can find you.' : patrol('outlaws') ? 'Outlaws keep the old fort west of here. If you see smoke that isn’t ours, walk on.' : patrol('gate') ? 'The door’s up the road. We walk away from it every morning, and glad to.' : patrol('town') ? 'Town’s close. Walk in it, don’t run: it frightens the hens, and then we hear of it.' : patrol('bed') ? `We’re for ${Talk.npc.bed} by dark. Go your way, and keep to the road doing it.` : patrol('wood') ? 'Stay on the road. There are wolves in these woods, and the road is the one thing they leave to us.' : 'Road’s quiet as far as we’ve walked it. Move along, and it stays quiet for you.'), [bye]] } };
T.sigil = { root: () => (S.w.sigil === 'seal' ? 'sealed' : S.w.sigil === 'tear' ? 'torn' : 'first'), nodes: {
  first: ['A ring of marks, cut a hand deep in the floor and filled with slow amber light. Edna’s rubbing matches it — almost. Strokes have been lengthened since. A circle has been closed that was open.\n\nIt is warm. It knows your hand is there.\n\nYou find you know two things you could do.', [['Mend it. Draw the strokes back as Edna drew them.', null, null, () => chooseSigil('seal')], ['Take what it holds.', null, null, () => chooseSigil('tear')], ['Leave it, for now.', null]]],
  sealed: ['The ring is as Edna drew it. The light in it is steady and asks nothing.', [['Leave it.', null]]],
  torn: ['The marks have run like wax. What is left in the ring is thin, and yours.\n\nIt could be put back. It would cost you the word you took.', [['Mend it. Give the word back.', null, () => !(G.act && G.act.on), () => chooseSigil('seal')], ['Mend it. Give it back.', null, () => !!(G.act && G.act.on), () => chooseSigil('seal')], ['Leave it.', null]]],
} };
T.board = { name: 'The Notice Board', title: 'Ashenmoor', root: () => 'hub', nodes: {
  hub: ['Three notices, pinned one over another, and the oldest gone the colour of tea.', [['The Crown’s notice.', 'crown'], ['The one in a farmer’s hand.', 'tom'], ['The old one underneath.', 'old'], ['Step away.', null]]],
  crown: ['BY ORDER. The door in the north wall is held by the Crown. Entry is by leave of the Warden of the camp and at the entrant’s own peril. Bread for the garrison will be bought at the posted rate.\n\nSomeone has written under “posted rate,” in charcoal: half.', [['Read the others.', 'hub'], ['Step away.', null]]],
  tom: ['WOLVES. Four ewes since the new moon. Coin for the old grey one that leads them — ask for Tom, east farm, past the merchant’s wagon.\n\nAnd lower down, smaller: the wheat is coming up grey. Somebody look at it.', [['I’ll see to the wolf.', null, () => q('grey_wheat') === 0, () => { S.c.met.wolf_notice = true; setStage('grey_wheat', 10); }], ['Read the others.', 'hub'], ['Step away.', null]]],
  old: ['The ink has all but gone. A list of names, eleven of them, and at the foot: went in at the north door, the spring of the dry year. Not yet cleared.\n\nNobody has taken it down. Nobody has pinned anything over the names.', [['Read the others.', 'hub'], ['Step away.', null]]],
} };
T.sigil.name = 'The Ring of Marks';
export const TALK = T;

/* ---- what stays to be asked (Michael, 31 Dec 2026 and 1 Jan 2027: nobody's questions are taken off the list, you can go back, and a talk does not railroad you; Session 4165).
   One rule for everybody, and no list of names. The talk keeps its `way`: the lines you have come through, and whether you went on from each by asking (a question mark in
   the answer) or by saying something (`said`). What is offered at a line is:
     what the line itself leads on to, first;
     beside it, every QUESTION of the lists you came through (a line with more than three ways on of its own keeps to them: a smith's prices, a guard's list of places);
     where a line leads nowhere on, the list it was asked from as well, whole: what was asked with it, and the errand that is still to be taken;
     and how you leave, last.
   Once you have answered somebody ("Yes."), what else might have been answered is gone by, and so is a question that led to what you have answered: they come back only where
   the talk comes round to that list by itself (`hub`), or the answer has a condition of its own that still holds. An answer that changed something (an errand taken, a thing
   handed over) is `spent` for this talk; of a choice that does something, whichever you took is `chosen`, and no other line hands it to you again (a name for the ship); one whose condition no longer holds is not offered, as ever.
   A line that leads nowhere on ends the talk, as it is written, once a price is paid or you have said farewell, and always where the tree says `ends: true` and the page goes nowhere on (the stranger at a gate, the toll, the raid: they have the last word, and no farewell is added to theirs); `still: true` is a scene, and offers what is written and nothing beside (story/draft.js) */
const MOST = 9;   /* as many answers as there are number keys; the nearest first */
const asks = (o) => o[0].includes('?'), deed = (o) => !!o[3] && !asks(o), key = (o) => o[0] + '|' + (typeof o[1] === 'string' ? o[1] : ''), moved = () => JSON.stringify([S.c.inv, S.c.gold, S.c.quests, S.w.sigil]);
const may = (o) => !o[2] || o[2](), written = (t, nid) => { const n = t.nodes[nid]; return n && n[1] && n[1].length ? n[1] : [bye]; };
/* whether this line is a list of things to talk of: the talk comes round to it again by its own answers, from where it opened, or from two lines or more, or by a question (“Where else?”) */
function hub({ t, way }, nid) {
  if (nid === 'hub') return true; const seen = new Set(), todo = [nid]; let back = way[0].n === nid ? 1 : 0;
  while (todo.length) { const L = written(t, todo.pop()), to = L.map((o) => o[1]); if (to.includes(nid)) back += L.some((o) => o[1] === nid && asks(o)) ? 2 : 1; for (const n of to) if (typeof n === 'string' && n !== nid && !seen.has(n)) { seen.add(n); todo.push(n); } }
  return back > 1;
}
/* what may be answered now: [the answer, the line of the way it belongs to] */
function offered(T) {
  const { t, way, spent, chosen } = T, here = way[way.length - 1], rows = written(t, here.n).filter(may).map((o) => [o, here]); T.dead = false; if (T.over || t.still) return rows;
  const goes = (o) => o[1] && !(t.nodes[o[1]] || []).reply, on = (o) => way.find((e) => e !== here && e.n === o[1]), done = (o) => spent.has(key(o)) || (o[1] && spent.has(o[1])) || (deed(o) && chosen.has(o[0]));
  const back = (o) => on(o) && (!asks(o) || on(o).said) && !hub(T, o[1]) /* it only leads to where you have been, and have answered */, out = rows.filter(([o]) => goes(o) && !done(o) && !back(o)), off = rows.filter(([o]) => !goes(o) && !done(o)), dead = (T.dead = !out.length), home = rows.some(([o]) => o[1] && back(o)) || (dead && (!t.ends || rows.some(([o]) => o[1] && done(o))));   /* `home`: the list comes back */
  if (dead ? !home : new Set(out.map(([o]) => o[1])).size > 3 || out.length > 5) return [...out, ...off, ...(dead && !off.length ? rows : [])];
  let whole = home, past = false;   /* `whole`: until the nearest of two or more has; `past`: something has been answered since */
  for (let i = way.length - 2; i >= 0; i--) {
    const e = way[i], all = hub(T, e.n), its = written(t, e.n); if (e.said) past = true;
    const list = its.filter((o) => (o[1] || o[3]) && !done(o) && may(o) && (all || e.by !== key(o)) && (dead ? !(on(o) && on(o).said) : o[1] !== here.n && !on(o)) && (asks(o) || (home && e.waits) || (whole && (all || !past || o[2]))));
    for (const o of list) if (![...out, ...off].some(([p]) => p[0] === o[0] || (!dead && o[1] && p[1] === o[1])) && out.length + Math.max(1, off.length) < MOST) out.push([o, e]);
    if (new Set(list.map(key)).size > 1) whole = false;
  }
  if (home && !t.ends && out.length && !off.length) off.push([way.slice(0, -1).reverse().map((e) => written(t, e.n).find((o) => !o[1] && !o[3] && may(o))).find(Boolean) || bye, here]);
  return out.length || off.length ? [...out, ...off] : t.ends ? rows : [[bye, here]];
}
/* what has been picked before is remembered with the character (`setPicked`, game/state.js), by a short number made of the words and where they lead: reword an answer and it is a new one */
const mark4 = (o) => { let h = 5381; for (const c of key(o)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

// the conversation in hand: the interface draws Talk.view and calls Talk.pick
export const Talk = {
  atClose: null, id: null, npc: null, view: null, way: [], spent: new Set(), chosen: new Set(), over: false, loose: null, said: null,
  open(id, npc) {
    const t = (G.act && G.act.talk(id, npc)) /* the first act (game/act-one.js) */ || (G.sitters && G.sitters.talk(id)) /* the four by the old stones (game/sitters.js; Session 3830) */ || T[id] || T.guard; this.id = id; this.t = t; this.npc = npc || null; this.fresh(null);
    this.go(t.root()); if (npc) S.c.met[id] = true;
    G.emit('talkOpen', this);
  },
  /* a conversation that is not in the table: a tree handed in whole (a writers' draft on a jump-in: story/draft.js; Session 3431). Nothing of a scene (`still`) is saved; what you have picked at the crew's table is */
  play(t, npc) { this.id = t.id || 'draft'; this.t = t; this.npc = npc || null; this.fresh(t.still ? {} : null); this.go(t.root()); G.emit('talkOpen', this); },
  fresh(loose) { this.way = []; this.spent = new Set(); this.chosen = new Set(); this.over = false; this.said = null; this.loose = loose; },
  go(nid) {
    const n = this.t.nodes[nid]; if (!n) return this.close(); this.nid = nid;   /* (which node this is: actors/mood-wire.js, for the speaker's face) */
    const k = this.way.findIndex((e) => e.n === nid); if (k >= 0) this.way.length = k; this.way.push({ n: nid, said: false });
    /* what is told and not said (a node's fourth part): what somebody does, or what you see. The panel draws it in
       italics over the words, and nobody speaks it. What the node does as it is come to may answer with a number: the
       seconds the telling is given before the words and the answers follow, while what it tells is shown in the
       world (`until`, on the game's clock; whoever shows it may move that). Session 3445; Michael, 23 Dec 2026:
       "it should be in the chat body, italicized, so it is clearly exposition" */
    const gold = S.c.gold, w = n[2] ? n[2]() : 0; if (S.c.gold < gold) this.over = true; if (this.said) this.said(nid);
    this.view = { name: this.npc ? this.npc.name : this.t.name || '', title: this.npc ? this.npc.title : this.t.title || '', text: told(typeof n[0] === 'function' ? n[0]() : n[0]), tell: (typeof n[3] === 'function' ? n[3]() : n[3]) || '', until: typeof w === 'number' && w > 0 ? G.t + w : 0, options: [], fresh: [] };
    this.list();
    G.emit('talk', this.view);
  },
  /* the answers, and which of them are new to this character. One that only leaves is never marked new: what is bright is what there is still to hear */
  list() {
    const rows = offered(this); this.opts = rows.map((r) => r[0]); this.from = rows.map((r) => r[1]); const had = this.loose || (S.c.picked && S.c.picked[this.id]) || {};
    this.view.options = this.opts.map((o) => o[0]); this.view.fresh = this.opts.map((o) => !!(o[1] || o[3]) && !had[mark4(o)]);
  },
  pick(i) {
    const o = this.id && this.opts[i]; if (!o || (this.view && this.view.until > G.t)) return; say('ui_tick');
    const e = this.from[i], own = e === this.way[this.way.length - 1], was = moved(), gold = S.c.gold, way = this.way; if (o[1] || o[3]) { if (this.loose) this.loose[mark4(o)] = 1; else setPicked(this.id, mark4(o)); }
    /* asked from a list further back, the talk stays where it was; said there, it goes on from there */
    if (!own && this.dead) way.pop(); if (!asks(o)) { way.length = way.indexOf(e) + 1; e.said = true; e.by = key(o); e.waits = false; if (o[3] && !hub(this, e.n)) for (const q of written(this.t, e.n)) if (deed(q)) this.chosen.add(q[0]); } else if (!own && way.length) way[way.length - 1].waits = true;   /* (`waits`: you asked something else there, and what it is waiting to hear is offered again) */
    this.over = o[0] === bye[0]; if (o[3]) o[3]();
    const nx = typeof o[1] === 'function' ? o[1]() : o[1]; if (S.c.gold < gold) this.over = true;
    this.said = asks(o) ? null : (to) => { this.said = null; if (moved() !== was) this.spent.add(to).add(key(o)); };
    if (nx) this.go(nx); else this.close();
  },
  /* the same words again, and what may be answered now: a shop was opened over it, and is shut (game/trade.js). Nothing the node does is done twice */
  again() { if (!this.id || !this.t.nodes[this.nid]) return; this.list(); },
  close() { if (!this.id) return; this.id = null; this.view = null; G.emit('talkClose'); const f = this.atClose; this.atClose = null; if (f) f(); },
};

// ---- what the world tells the quests
export function wireQuests() {
  G.on('death', (a, by) => {
    if (a.team !== 'foe') return;
    S.c.kills++;
    if (a.kind === 'dead' && q('first_blood') === 10 && !(G.act && G.act.on)) { const c = S.c.quests.first_blood; c.n++; G.emit('quest'); if (c.n >= 5) setStage('first_blood', 20); else G.emit('note', `The uncleared: ${c.n} of 5`, 'quest'); }
    if (a.id === 'alpha' && q('grey_wheat') <= 10) { if (!q('grey_wheat')) setStage('grey_wheat', 10); setStage('grey_wheat', 20); }
    if (a.id === 'warden') { setFlag('warden_dead'); if (q('strange_markings') === 10) setStage('strange_markings', 20); }
  });
  const oldPelt = (d) => d.k.startsWith('foe:alpha:') && d.id === 'wolf_pelt';
  G.on('spill', (key, o) => { const n = key.startsWith('foe:alpha:') ? (o.loot || []).filter((l) => l[0] === 'wolf_pelt').length : 0; if (n) { setFlag('old_pelt', S.w.day + 1); setFlag('old_pelts', n); } });
  G.on('inv', () => {
    const fell = flag('old_pelt'); if (fell && !S.c.met.old_skin && S.w.day - (fell - 1) < 3 && count('wolf_pelt') && (S.w.drops || []).filter(oldPelt).length < flag('old_pelts')) S.c.met.old_skin = true;
    if (q('moonwort') === 10 && count('moonwort') >= 6) setStage('moonwort', 20);
    if (q('strongbox') <= 10 && count('strongbox')) { if (!q('strongbox')) setStage('strongbox', 10); setStage('strongbox', 20); }
  });
  /* what a fight with one is worth as practice: all of it, but with one that gets up again and again (`practice`; game/embers.js, Session 3618) */
  const worth = (a) => (a && a.practice !== undefined ? a.practice : 1);
  /* a blow teaches the skill that swung it (the weapon's, or Hand-to-hand with none); a blow taken teaches Armour */
  G.on('hit', (att, tgt, dmg, def) => { if (att.team === 'player') { gain(def.spell ? 'arcana' : def.skill || weaponSkill(), (2.5 + dmg / 12) * worth(tgt)); if (att.sneak && tgt.knows && !tgt.knows(att)) gain('sneak', 5); /* from hiding, as game/combat.js has it: it does not know yet when this is told */ } else if (tgt.team === 'player' && wearing().length) gain('armour', worth(att)); });
  /* metres gone crouched and unseen close by one who would know you (CREEP, actors/foes.js) */
  G.on('crept', (a, m) => { if (a.team === 'player') gain('sneak', m * 0.35); });
  G.on('blocked', (tgt, att) => { if (tgt.team === 'player') gain('guard', 1.6 * worth(att)); });
  G.on('parry', (tgt, att) => { if (tgt.team === 'player') { gain('guard', 5 * worth(att)); tgt.answer = G.t; } });
  G.on('dodged', (tgt, att) => { if (tgt.team === 'player' && !tgt.dodgeCredit) { tgt.dodgeCredit = true; gain('acrobatics', 4 * worth(att)); if (perk('acrobatics', 75)) tgt.stam = Math.min(tgt.stamMax, tgt.stam + 12); G.emit('note', 'Slipped', 'skill'); } });
  G.on('rolled', () => { G.player.dodgeCredit = false; });
  G.on('jumped', () => gain('acrobatics', 0.35));
  /* every ten metres sprinted (actors/player.js) */
  G.on('ran', () => gain('athletics', 0.2));
}
export { ITEMS };
