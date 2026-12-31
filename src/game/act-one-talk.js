// What is said in the first act (Session 3700; put in its new order by Session 3799, docs/story/act-one-order.md): Bram, Edna, Corwin and
// the street in the village, Thurstan in Ironhaven, Captain Brynn, and Edna and Brother Oswin in the burned village.
// THE WORDS ARE NOT WRITTEN HERE. They are docs/story/act-one-lines.md node for node, by its own keys (Session 3801: drafts for Michael to
// mend, most of them his): change one there and here together. `W` is his from docs/quest_writing.md, for the second act's captain.
// A node is [words, answers, what coming to it does, what is seen and not said]; an answer is [label, to, when, does].
import { G, say } from './ctx.js';
import { S, ITEMS, count, flag, give } from './state.js';
import { stage, TALK, Talk } from './quests.js';
import { thurstan } from './one-tag.js';   /* the ship he has found (Session 3931) */
import { SPINE, Steps, acting, barred, has, saw, LIT, PAPER } from './act-one.js';
import { UNDER } from './act-two.js'; import { BRYNN, CALDRIC, brynnRoot, next } from './act-two-talk.js';   /* and what comes after her order (Session 3930) */

/* Captain Brynn's, for the second act, as he wrote them */
const W = {
  q5: 'Thurstan’s report reached Lord Caldric an hour after you did. Here’s the order, and it’s direct from him: the Vault of the Tide is the least mapped and the most active of the three active sites. Reach the lower floor. Clear eight targets — we need the deeper population thinned enough that Caldric can send a survey team in behind you. Standard rules: clear, don’t chase. Come back.',
  q5a: 'Good. Speed matters — Lord Caldric wants the survey team in before the week is out.',
  q5b: 'No. But it’s what we have. You’re also what we have. Go.',
  q5c: 'Because that’s the number at which the floor stays cleared long enough for the surveyors to work. Thurstan’s count, not mine. I trust it.',
  q5r: 'Clean work. The survey team deploys tomorrow. Here — this belonged to one of Caldric’s sworn men, who no longer needs it. It’ll serve you better than it served him.',
  brynn: () => `Brynn. Captain of the Gatehouse. I’ll log the name, ${S.c.name || 'Wanderer'}. If it turns out to be the wrong one, that’s information too.`,
};
const bye = ['Farewell.', null], at = (k) => stage(k === 'under' ? UNDER : SPINE[k]);
/* an answer that ends the talk, and one that goes back to what else may be asked */
const leaf = (text, on) => [text, [bye], on], back = (text, opts) => [text, opts];


/* An answer that only tells you something brings back the list it was asked from, whole: what you have asked may be asked again (his notes, 30 and 31 Dec: "I don't like 'deleting' dialog options as the
   conversation progresses"; the Elder Scrolls games' way; Sessions 4149 and 4162). `hubs` are the lines with a list, `told` the lines that bring it back. What a line itself leads on to comes first, and the leaving one last.
   Only the talk in hand sees it: whoever reads a tree gets it as it is written */
function leadBack(T, hubs, told) {
  let hub = null;
  for (const [id, n] of Object.entries(T)) {
    const own = n[1];
    Object.defineProperty(n, 1, { get() {
      if (!Talk.id || Talk.nid !== id || Talk.t.nodes[id] !== n) return own;
      if (hubs.includes(id)) hub = id;
      if (!told.includes(id)) return own;
      const list = T[hub][1].filter((o) => o[1]), on = own.filter((o) => o[1] && !list.some((m) => m[1] === o[1])), off = own.filter((o) => !o[1]);
      return off.length ? [...on, ...list, ...off] : [...list, ...on];
    } });
  }
}

// ---------------------------------------------------------------- steps 1 to 4, in the village
const healed = () => { const p = G.player; p.hp = p.hpMax; if (G.fx) G.fx.heal(p); say('heal'); };
const inHand = () => { const it = ITEMS[S.c.equip.weapon], h = it && it.hand; return h === 'bow' || h === 'staff' || h === 'wand' ? h : 'sword'; }, WORDS = ['none', 'one', 'two', 'three', 'four'], heard = (k) => { S.c.met[k] = true; };
const BRAM = {
  first: ['You came down off the crypt hill. Nobody comes down off the crypt hill. They get carried up it. I’ve had the feet end of—\n\nAre you cold?', [['No.', 'hand'], ['I woke up there. I don’t know how I came to it.', 'woke'], ['Where is this?', 'where']], null, 'The hammer stops in the air. He sets it down on the anvil without a sound.'],
  hand: ['Warm. Right.\n\nI don’t know your face. I’ve been stood here trying to.', [['I woke up there. I don’t know how I came to it.', 'woke'], ['Where is this?', 'where']], null, 'He takes hold of your wrist the way he’d touch iron he wasn’t sure had cooled.'],
  where: ['Ashenmoor. Last hearth before An Bealach Mór and the north door. My grandfather lit the first forge here and the village grew round it like moss round a stone.', [['I woke up on that hill. I don’t know how I came to it.', 'woke'], ['I’m not cold.', 'hand']]],
  woke: ['Then you know less than I do, and I know little enough. Edna will want a look at you. That’s her side of it. I only do the carrying.', [['Is that bread for me?', 'ask'], ['What needs doing?', 'ask']], null, 'He cuts a piece of bread, and then another, and forgets to give you either.'],
  ask: [() => ({ sword: 'That sword was laid on you, was it. Can you use it?', bow: 'They left you a bow. Do you know what to do with it?', staff: 'Is that for walking on, or for the other thing?', wand: 'That stick. Is it the kind that does something?' })[S.c.laid], [['Well enough.', 'errand'], ['I couldn’t tell you. I woke up with it.', 'errand']]],
  errand: ['There’s four men at the burnt farm, south-west over the fields. One gable and a chimney; you’ll see their smoke. It was a hen, and then it was a sack, and last week they had my grandfather’s tongs off that wall, and I stood here and let them.\n\nI’m not asking. I’m telling you where they are.', [['I’ll see to them.', 'go', null, Steps.farmGiven], ['Isn’t there a guard for that?', 'crown'], ['Not yet.', null]]],
  crown: ['There’s Sera, and there’s one of her. And there’s the Crown’s man up at the north door, with all his spears, minding a wall. I walked up and told him. He wrote it down.', [['I’ll see to them.', 'go', null, Steps.farmGiven], ['Not yet.', null]]],
  go: ['One of them has a bow.\n\nAnd come back on your own feet. I’m tired of that hill.', [bye]],
  offer: ['They’re still at the burnt farm. So are the tongs.', [['I’ll see to them.', 'go', null, Steps.farmGiven], ['Isn’t there a guard for that?', 'crown'], ['Not yet.', null]]],
  wait: [() => `Four. I’ll know if it’s three. You’re at ${WORDS[S.c.quests.first_blood.n]}, by the look of your sleeves.`, [bye]],
  tools: ['You didn’t see a pair of tongs.', [['I’ll go back for them.', null], ['They’re only tongs.', 'only']], null, 'He looks at your hands first.'],
  only: ['They are.', [['I’ll go back for them.', null]]],
  done: [() => ({ sword: 'Four. Hm. You don’t look it.\n\nHere. That’s my work, not my charity — it was owed the moment you walked back.', bow: 'Four. Hm. You don’t look it.\n\nHere. I don’t make bows. This was my father’s, for deer. The heads on the arrows are mine, and it was owed the moment you walked back.', staff: 'Four. Hm. You don’t look it.\n\nHere. That’s my work, not my charity. I don’t understand a staff, so I did the parts I do: a foot on it, and four bars round the head. The marks I left alone. I didn’t like to touch them.', wand: 'Four. Hm. You don’t look it.\n\nHere. That’s my work, not my charity. There’s iron on both ends of it now. What the middle does is between you and the middle.' })[inHand()], [['I’m obliged.', 'hammer'], ['You said you weren’t asking.', 'hammer']], Steps.bramPaid, 'He takes the tongs and hangs them on the wall, and stands with his back to you until they stop swinging.'],
  hammer: ['Take this as well. It’s a forge hammer and it’s never been anything else. But things walk by night. The uncleared, we call them. They’re old mail with nothing left inside to bleed, and an edge only skates on them. Break them.\n\nNow go and see Edna. She won’t take my word for it that you’re alive.', [['I’ll go to her.', null]], Steps.hammerLent],
  street: ['I’ve asked the council thirty years to take that door seriously.\n\nI’ve left the fire in. I never leave the fire in.', [['What do I do?', 'edna'], ['I’ll leave you to it.', null]], () => heard('bram_street')],
  edna: ['Go and see Edna. She has waited thirty years to tell somebody something, and I think it’s you.', [['I’ll go to her.', null]]],
  parting: ['Ironhaven. That’s a long road.\n\nOn your own feet, mind.', [['On my own feet.', 'after'], ['Who was Aldred?', 'aldred']], () => { heard('bram_parting'); give('bread'); }, 'This time he gives you the bread.'],
  after: ['Forge is hot. Say what you need.', [['Who was Aldred?', 'aldred', () => at('merchant') >= 20], ['What is An Bealach Mór?', 'road'], bye]],
  aldred: ['My father spoke of Aldred. Said he healed three children in this village without asking a coin. Said he had a way of looking at things like he could see through them. I used to think that was just an old man’s exaggeration.', [['And now?', 'now'], ['Thank you.', 'after']]],
  now: ['Now you’ve walked in here.', [['I’ll get on.', 'after']]],
  road: ['The great road. West through the wood, and north to Ironhaven. The Crown’s clerks write it “the Ballagh,” because they can’t be bothered with the rest. I can be bothered.', [['Thank you.', 'after']]],
};
const EDNA = {
  look: ['So you’re the one from the hill. Sit down. Look at the window. Now at me.', [['Well?', 'oil']], null, 'She puts two fingers under your jaw, and counts.'],
  oil: ['You’re alive. I’ll look again tomorrow and see if you still are.\n\nThere’s oil in your hair. Somebody laid you out, and did it properly. It wasn’t me, and in this village it’s always me.\n\nWhat do you remember?', [['A stone, and getting up off it.', 'nothing'], ['Somebody asked me my name.', 'name', () => !!S.c.want]]],
  nothing: ['Then leave it be. It may come back, and you may wish it hadn’t.', [['What now?', 'early', () => at('bram') < 100], ['What now?', 'send', () => at('bram') >= 100], ['I’m hurt. Can you help?', 'heal']]],
  name: ['Did you give it?', [['Yes.', 'given'], ['It was a dream.', 'given']]],
  given: ['I see.\n\nDon’t tell Finn that one. He’ll want it to be a ghost, and he’ll want to go up there.', [['What now?', 'early', () => at('bram') < 100], ['What now?', 'send', () => at('bram') >= 100], ['I’m hurt. Can you help?', 'heal']]],
  early: ['Bram hasn’t finished with you, and I’ll not have his leavings. Come back when he has.', [['I’m hurt. Can you help?', 'heal'], bye]],
  heal: ['Hold still. It’s moonwort and it stings; that’s how you know it’s working.', [['Thank you.', null]], healed],
  send: ['Tom’s sheep won’t graze by the old ring fort. It’s west, in the wood under the scarp. Two stones stand at the gap, and in the middle there’s a stair going down.\n\nSomebody ought to look, and it isn’t going to be these knees.', [['Look for what?', 'what'], ['What is it to you?', 'you'], ['I’ll go.', 'go', null, Steps.rathGiven]]],
  what: ['If I tell you, you’ll see it.', [['I’ll go.', 'go', null, Steps.rathGiven], ['Not yet.', null]]],
  you: ['To me? Nothing. I’m asking for Tom.', [['I’ll go.', 'go', null, Steps.rathGiven], ['Not yet.', null]]],
  go: ['Take a light. And keep your hands off the floor.', [bye]],
  wait: ['In the trees, under the west scarp. You’d have mud to the knee if you’d been.', [['I’m hurt. Can you help?', 'heal'], bye]],
  back: ['I have eyes. I can see the gate. Tell me what was down there.', [['The dead, on their knees. All of them facing the gate.', 'kneel'], ['You knew.', 'knew']]],
  knew: ['I was afraid of it. That isn’t knowing. What was down there?', [['The dead, on their knees. All of them facing the gate.', 'kneel']]],
  kneel: ['And in the floor. Was there anything in the floor?', [['Marks. Not letters. Cut this year.', 'show']], null, 'She sits down.'],
  show: ['Like this?', [['Like that.', 'confess'], ['What is that?', 'confess']], null, 'She is a while at the hearth, with her back to you. She comes back with a folded paper, black with charcoal.'],
  confess: ['My knees are bad and I will not say this twice.\n\nThirty years ago I went into all three of the doors in this country, because I was young and nothing had ever hurt me. Nobody stood guard on them then. In the deep of the small one, in the Deepwood, there is a ring of marks cut in the floor. Not letters. I read four tongues and it was none of them, and it was certainly writing.\n\nI made a rubbing. I came home. I said nothing, for thirty years, because what would I have said?', [['Why now?', 'why'], ['You could have told Bram.', 'told']]],
  told: ['Bram would have gone up there with a hammer. I had only just got him well.', [['Why now?', 'why']]],
  why: ['Because the sheep won’t graze, and the dead walk by night, and it is getting worse faster. And because I am too old to go and look.\n\nYou’ve seen one this year. All I have is a drawing. Wait while I write.', [['(You wait.)', 'account']]],
  account: ['There. Four pages. The rubbing stays with me.\n\nThis goes to Corwin, at the east edge by the fields. He is not what he sells himself as. He’ll know where it should go — and you’ll tell him exactly what you saw down there, because he will know anyway.', [['I’ll take it to him.', 'ring']], Steps.account, 'She writes for a long time, and crosses nothing out.'],
  ring: ['If Corwin sends you to Ironhaven, the small door is beside the road. Go in. Tell me whether the marks are still as I drew them.\n\nThere is a keeper before the ring; there always was. I got past it by being twenty-two. You’ll have to manage some other way.', [['I’ll go and look.', null], ['And if they aren’t?', 'arent']], Steps.ringAsked],
  arent: ['Then I kept quiet too long. Go on, before I think about it.', [bye]],
  after: ['Thirty years. I keep saying it. Go on — Corwin’s waiting, and I’ve a hip to rest.', [['I’m hurt. Can you help?', 'heal'], bye]],
  parting: ['Tomorrow, I said. Look at the window. Now at me.\n\nStill alive. Go on, then.', [['I’m hurt. Can you help?', 'heal'], bye]],
};
leadBack(EDNA, ['send'], ['what', 'you']);
const CORWIN = {
  first: ['A customer who walks out of a crypt. I do get the interesting ones.\n\nCorwin. I buy, I sell, I mind my own business and a little of everyone else’s.', [['I’ve something from Edna.', 'account', () => at('merchant') === 10 && count('edna_account')], bye]],
  account: ['Edna wrote it down. Thirty years late and four pages long; that’s Edna.\n\nThey want the Crown sent for, up the street. The Crown won’t read four pages. There is a man in Ironhaven named Thurstan who will. He keeps the Royal Herald’s rolls, and several other things. He will want this. He will want you.', [['What am I walking into?', 'aldred'], ['You’re not coming?', 'staying']]],
  staying: ['The wagon’s packed, if that’s what you’re looking at. The wagon is always packed.\n\nNo. I’ll stay a while.', [['What am I walking into?', 'aldred']]],
  aldred: ['You’ll pass a man in marble, in the King’s Square. You must be the one soul in this country who needs telling, so: Aldred. He healed the sick and wouldn’t take their money, and half the boys in Ironhaven are named for him.\n\nAsk Thurstan where he went after. Don’t say it loudly. And don’t say it in the square.', [['After what?', 'who'], ['I’ll go.', 'go']]],
  who: ['After the part they carved. He went through a door two hundred and fifty years ago, and by every account I trust, has not finished coming back. Ask Thurstan. He’ll tell you the rest more carefully than I would.', [['I’ll go.', 'go']]],
  go: ['West first, through the Deepwood, and north after. Everyone sets off north. Everyone comes back and asks me.', [bye], Steps.roadGiven],
  later: ['Still here? Thurstan’s an old man. I shouldn’t leave him long.', [['Tell me again.', 'aldred'], bye]],
};
export const STREET = {
  mira: ['There hasn’t been a bird since it started. Listen.', [bye]],
  tom: ['My sheep are stood with their backs to it. All of them. I went round and counted.', [bye]],
  finn: [() => `${S.c.name || 'Wanderer'}. Is it meant to do that?`, [['I don’t know.', null], ['Go indoors, Finn.', null]]],
  sera: ['I told them all to go inside. Somebody asked me what from.', [bye]],
  oswin: ['I came out to write down the hour. I have the book here. I have not written the hour.', [bye]],
  barnaby: ['Somebody tried to buy every candle I have. I said no. I don’t know why I said no.', [bye]],
  nessa: ['There’s stew. It’s free. Will one of you please come in and eat it.', [bye]],
  ronan: ['It hasn’t opened. That’s all I can tell you, and you can tell them that. It hasn’t opened.', [bye]],
  sheep: ['They get as far as the bank and stop. Dog too. So I stopped taking them. Edna’s the first who’s asked.', [bye]],
};
/* told of the ring in the small gate. His own words for it (`T.edna`, game/quests.js), without the account she has already written */
EDNA.mended = ['You mended it.\n\nI stood in front of that ring at twenty-two and did not know it could be mended. I thought it was a thing you looked at. Thirty years.\n\nNo — don’t say anything kind. Take this, and this.', [['It noticed me, Edna.', 'noticed'], ['Farewell.', null]], Steps.ringTold];
EDNA.taken = ['The marks are changed. Don’t tell me they aren’t; I can see the sky from here.\n\nYou took from it. I won’t say I wouldn’t have, at twenty-two. I will say I’m glad I didn’t know how.\n\nSit. Take what you’re owed.', [['It noticed me, Edna.', 'noticed'], ['Farewell.', null]], Steps.ringTold];
EDNA.noticed = ['Something did. I felt it in my teeth from here.', [bye]];
{ const T = CORWIN.account[0]; CORWIN.account[0] = () => (flag('torn') ? T.replace('that’s Edna.\n\n', 'that’s Edna.\n\nAnd you’ve been at the ring yourself — no, don’t; I can smell it on you like smoke. That will make you very interesting to one or two people, and I’d take care which of them finds you first.\n\n') : T); }
/* the ordinary game's trees underneath them: Corwin's strongbox, and in the street whatever each has for you besides the one line */
const lead = () => at('bram') < 100, gone = () => at('merchant') >= 20, stirs = () => G.act.stirring() === 2;
const VILLAGE = {
  bram: { root: () => { const s = at('bram'); return !S.c.met.bram ? 'first' : !s ? 'offer' : s === 10 ? 'wait' : s === 15 ? 'tools' : s === 20 ? 'done' : !S.c.met.bram_hammer ? 'hammer' : stirs() && !S.c.met.bram_street ? 'street' : gone() && !S.c.met.bram_parting ? 'parting' : 'after'; }, nodes: BRAM },
  edna: { root: () => { const s = at('marks'), r = at('ring'); return !S.c.met.edna ? 'look' : lead() ? 'early' : s < 10 ? 'send' : s < 20 ? 'wait' : s === 20 ? 'back' : !r ? 'ring' : S.w.sigil && !S.c.met.ring_told ? (S.w.sigil === 'tear' ? 'taken' : 'mended') : gone() ? 'parting' : 'after'; }, nodes: EDNA },
  corwin: { root: () => (!S.c.met.corwin ? 'first' : at('merchant') === 10 && count('edna_account') ? 'account' : gone() ? 'later' : 'hub'), nodes: { ...TALK.corwin.nodes, ...CORWIN } },
};
CORWIN.later[1].splice(1, 0, ...TALK.corwin.nodes.hub[1].filter((o) => o[1] === 'box' || o[1] === 'boxBack')); VILLAGE.corwin.nodes.later = CORWIN.later;
{ const t = TALK.tom, ask = ['Edna says your sheep won’t graze by the ring fort.', 'sheep', () => at('marks') === 10], nodes = { sheep: STREET.sheep }; for (const k in t.nodes) nodes[k] = [t.nodes[k][0], [ask, ...t.nodes[k][1]], ...t.nodes[k].slice(2)]; VILLAGE.tom = { root: () => t.root(), nodes }; }
/* one line each while it burns, and after it whatever they have at any other time */
const once = (id) => ({ root: () => 'hub', nodes: { hub: [...STREET[id].slice(0, 2), () => heard('stirs:' + id)] } });
const OUT = {}; for (const id in STREET) if (id !== 'sheep' && id !== 'ronan') OUT[id] = once(id);
/* the soldier at the great door has his own file (world/act-gate.js), which asks for this line first */
export const ronanStirs = () => (stirs() && !S.c.met['stirs:ronan']);
export { heard };

// ---------------------------------------------------------------- steps 6 and 9, and the second act's captain
const HERALD = {
  hello: [() => `Welcome to Ironhaven, ${S.c.name || 'Wanderer'}. Thurstan — the Royal Herald, in such capacity as the Reach still has need of one. Do come in. There’s tea, of a sort.`, [['Edna of Ashenmoor sent you this.', 'pages'], bye]],
  aldred: ['Everyone asks me about the statue. I can give you its height, and what it cost.\n\nNobody asks me that. Ask me again when I can shut that door.', [['Edna of Ashenmoor sent you this.', 'pages', () => at('merchant') === 20], ['I will.', null]], null, 'He looks past you at the door, which is open.'],
  pages: ['Sigil markings, in the deep floors. Yes. I know them. I’ve been trying to get someone to corroborate what I found for two years — and Edna saw them too? That changes things. Those marks aren’t decorative, traveler. They’re binding inscriptions — holding whatever is inside those dungeons in place. And they’re failing.', [['The great gate is burning. The whole valley can see it.', 'burned'], ['What do you mean, ‘failing’?', 'failing'], ['You’ve been sitting on this for two years?', 'sitting']], Steps.marksTold, 'He reads all four standing up, and then the first one again.'],
  burned: ['Burning. Which line went first? No. No, you wouldn’t have—\n\nHow many people live under it?', [['A village.', 'believe'], ['Everyone I know.', 'believe']]],
  failing: ['Degrading. Weakening. The oldest examples are in the Crypt of Embers. If what’s down there matches what I’ve been calculating, Ironhaven has one season before the containment breaks entirely.', [['The great gate at home is burning.', 'burned'], ['Then send somebody.', 'believe']]],
  sitting: ['Sitting on unverifiable speculation, yes. Now it’s not speculation.', [['The great gate at home is burning.', 'burned'], ['Then send somebody.', 'believe']]],
  believe: ['I believe you. That’s worth less than you’d hope. I keep the rolls. Lord Caldric keeps the soldiers, and he has had a letter from me every month for two years. He wants proof.\n\nI can’t go and get it myself. I’d like to say that was my duties.', [['I’ll go.', 'brief'], ['Have you sent anyone before me?', 'sent']]],
  sent: ['Yes. Some of them came back.\n\nI can give you the names of the others. Nobody has ever asked me for them.', [['Later. Tell me what to do.', 'brief'], ['I’ll hear them when I’m back.', 'brief']], () => heard('act_names'), 'He squares Edna’s four pages against the edge of the desk.'],
  brief: ['The sigils at the Crypt of Embers are the oldest binding stones in the region. If that site is degrading at the rate I calculate, it fails first — and whatever the original builders locked inside gets out. Find the sigils. Memorise what you see. Touch nothing.', [['I’ll report back with what I see.', 'q4a', null, Steps.toCrypt], ['What exactly am I looking for?', 'q4b', null, Steps.toCrypt], ['And if the builders are still around?', 'q4c', null, Steps.toCrypt]]],
  q4a: ['Good. Travel well — and if something down there moves that shouldn’t, don’t fight it. Retreat and come back.', [bye]],
  q4b: ['Patterns. Unbroken inscriptions form a closed ring — each sigil flows into the next. If any are cracked, chipped, overwritten, or simply absent, that’s what I need to know. Missing ones worst of all.', [bye]],
  q4c: ['Then we have a much larger problem than broken stone. Don’t confirm what isn’t yours to confirm. Look at the marks. Come back.', [bye]],
  wait: ['East, over the heath. An iron door. I’m told one can’t mistake it.\n\nLook, and touch nothing.', [['I found Edna’s ring, in the Deepwood. I mended it.', 'mended', () => S.w.sigil === 'seal'], ['I found Edna’s ring, in the Deepwood. I took what was in it.', 'took', () => S.w.sigil === 'tear'], ['Where did Aldred go, after?', 'aldred'], bye]],
  mended: ['Mended it. With what?\n\nNo. I’ve read everything there is on this, and nothing I’ve read has that in it. Drink your tea.', [bye]],
  took: ['I see. Thank you for telling me.\n\nI’m not your judge. But I’d ask you not to do it again, and I’d ask you not to tell Lord Caldric it can be done.', [bye]],
  back: ['You saw the marks. Broken — I expected that. But the overwrites down there are recent. Months, not centuries. Someone is down there working.', [['Working on what?', 'q4ra'], ['Who would be down there working?', 'q4rb'], ['There are marks like that at home. Cut this year.', 'one']]],
  q4ra: ['On making the bindings fail faster. Which is — to be direct — a catastrophic piece of information. I need to bring this to Lord Caldric tonight. Wait here.', [['(You wait.)', 'help']]],
  q4rb: ['That is the question. I do not have a good answer yet — and I will not guess at one aloud. Wait here. Lord Caldric is going to be told tonight.', [['(You wait.)', 'help']]],
  one: ['They aren’t separate systems. They’re fragments of one binding inscription, split between the anchor places and reinforcing each other. Weaken one, you weaken them all. Someone has been doing exactly that, deliberately, for a long time.\n\nWait here. Lord Caldric is going to be told tonight.', [['(You wait.)', 'help']]],
  help: [() => 'Lord Caldric will send men. He wouldn’t say how many, and he wouldn’t say when. I have learned to be glad of the first part.' + (count(PAPER) ? '\n\nAnd this. It is leave to go in at your great gate, for Captain Ronan, who will want to read it twice. There are two seals on it. The second is the Royal Mage corps. Don’t ask how I have it.' : ''), [['What do I do in there?', 'inside', () => count(PAPER) > 0], ['Thank you.', 'rider']], Steps.helped, 'He is gone an hour. You hear him on the stair long before you see him.'],
  inside: ['Get to the end of it, if it has one. See whether the marks there have been cut again. I’d tell you what else to expect, but I’ve never met anyone who could say.', [['I’ll go tonight.', 'rider']]],
  rider: ['One other thing, and I want you to hear it plainly. A rider came in from the South Road an hour ago. He says there’s smoke on the horizon — Ashenmoor direction, more than a hearth fire. Probably nothing. Probably a stubble burn run late. But go home first. Before anything else. Check on your people. Then come find me.', [['Smoke. From Ashenmoor.', 'q6ra'], ['What’s the second seal for?', 'q6rb', () => count(PAPER) > 0], ['And the person behind all this?', 'q6rc'], ['I’ll head home.', 'q6rd']], Steps.cryptTold],
  q6ra: ['Could be a dozen things. Rider wasn’t sure. I wouldn’t send you if I thought you could do more good here tonight. Go see. If it’s nothing, you’ve lost an evening. If it’s something — I’d rather it be you than me who walks into it first.', [['I’ll head home.', 'q6rd']]],
  q6rb: ['For later. A name goes with it — I’ll give you the name when you come back and the smoke is explained. Until then, show the paper to Ronan and keep your mouth shut about it to everyone else. That’s the whole instruction.', [['I’ll head home.', 'q6rd']]],
  q6rc: ['I have a working theory and a name I’ve been sitting on. I’ll share it with you next time we speak. Not tonight — there’s only so much weight a night holds. Go see to your village.', [['I’ll head home.', 'q6rd']]],
  q6rd: ['Good. Don’t ride hard — you’re tired and the road isn’t kind to tired riders. Go carefully. I’ll be here.', [bye]],
  home: ['Go home. I say it kindly. Go home first.', [bye]],
  notyet: ['You haven’t been up yet. I can see you haven’t.\n\nThe gate first. I’ll be here. I have had a good deal of practice at being here.', [bye]],
  shut: ['I told you it was a stubble burn. I have thought of very little else.', [['(He looks at your pack.)', 'bag', () => count('faolchu_mark') > 0], ['Edna’s rubbing. Here. There’s a match for it on her west wall.', 'rub', () => !count('faolchu_mark')]], null, 'He gets up, and shuts the door himself.'],
  bag: ['Wait. What’s that in your bag? — Set it on the desk before the rubbing. Carefully. The bone is fresher than it looks.', [['I took it out of the ash.', 'mark']]],
  mark: ['Yes. The strokes are right. The order is wrong. This is the deep tongue — or it’s trying to be. The script the binding’s makers carved in. Not a hand at work here, traveler. The binding itself, misfiring.\n\nI have been waiting for one of these. Longer than I should admit.\n\nI will not translate this for you tonight. I want to be careful with it. What I can tell you is what it confirms — what is happening underground is not a strain that can be reinforced. It is a structure being unwritten, and the world is producing... transcription errors. Like this one. You killed the first I have heard of by name.\n\nNow. The rubbing.', [['Edna’s rubbing. Here. There’s a match for it on her west wall.', 'rub']]],
  rub: ['She kept this. Thirty years. And a match on her own wall — the same mark, inverted. Look at the strokes here, and here. That’s not weathering, traveler. That’s the inversion operator I’ve only ever seen in one hand. He was in Ashenmoor. In her house. While she slept. He is faster than I estimated.', [['Is this enough to move on him?', 'ruba'], ['Who?', 'who'], ['Aldred. The man in the square.', 'rubb']]],
  ruba: ['On him? No. He has been careful for two hundred years and we have a drawing. But it’s enough to change how we look. And it’s enough to change what I can give you.', [['Two hundred years. Who?', 'who']]],
  who: ['You walked under him to get here. It’s a good likeness.\n\nAldred. That’s the name he buried. The man who carries it now is called Varek — on the few occasions anyone sees him carry anything. Do not say the two together to a stranger. I mean that plainly. Now — the desk.', [['(You follow him to the desk.)', 'desk']]],
  rubb: ['That’s the name he buried. The man who carries it now is called Varek — on the few occasions anyone sees him carry anything. Do not say the two together to a stranger. I mean that plainly. Now — the desk.', [['(You follow him to the desk.)', 'desk']]],
  desk: ['Royal Mage corps commission. Full ink, full seal. It says you act under Lord Caldric’s authority in matters of anomalous magic across the realm. Dagna at War Supplies will show you her back-room stock when she sees it. The carriage-masters will take you on routes that don’t exist on any public schedule. And — this matters — the academies must let you in. Whether they like it or not.', [['(You take it.)', 'rest']], () => Steps.commission()],
  rest: [() => 'Keep the commission on you. Always. It doesn’t guarantee safety — the opposite, sometimes — but it guarantees doors open.' + (at('order') >= 10 ? '' /* (she has had you since) */ : ' I’ve told Captain Brynn you’ll be returning. There is a gate under the lake, and she keeps the way to it. Not today. Rest.'), [['I’ll rest, then.', 'resta'], ['Where’s Edna now?', 'restb'], ['I climbed it. The great gate.', 'climbed'], ['You said you had their names.', 'names', () => !!S.c.met.act_names]]],
  resta: ['Do. And eat. You look like you haven’t. There’s a kitchen two doors down that feeds the Herald’s office — tell them you’re on my ledger.', [bye]],
  restb: ['Still at her cottage. She wouldn’t leave. I’ve sent a cart; if she wants to come to Ironhaven she can. I don’t expect her to. Some people root.', [['I’ll rest, then.', 'resta'], bye]],
  climbed: ['I know. Every glass on that shelf rang. Nobody else in the building remarked on it.', [['I’ll rest, then.', 'resta'], bye]],
  names: ['Sit down, then. It takes a little while.', [['I’ll rest, then.', 'resta'], bye], null, 'He does not need the book.'],
};
leadBack(HERALD, ['hello', 'brief', 'wait', 'rider', 'rest'], ['q4b', 'q4c', 'aldred', 'mended', 'took', 'q6ra', 'q6rb', 'q6rc', 'restb', 'climbed', 'names']);
const vault = [['Understood. Eight on the lower floor.', 'q5a', null, Steps.toVault], ['Is a survey team going to be enough?', 'q5b', null, Steps.toVault], ['Why eight?', 'q5c', null, Steps.toVault]];
export const TALKS = {
  thurstan: { root: () => { const h = at('home'), c = at('crypt'); return h >= 100 ? 'rest' : h === 50 ? 'shut' : h >= 45 ? 'notyet' : h >= 10 ? 'home' : c === 20 ? 'back' : c >= 10 ? 'wait' : c >= 5 ? 'believe' : 'hello'; }, nodes: HERALD },
  brynn: { root: () => (at('order') === 20 ? 'q5r' : at('order') >= 5 && at('order') < 100 ? (S.c.met.act_brynn ? 'q5' : 'hello') : at('order') >= 100 ? brynnRoot() : 'hello'), nodes: {
    hello: [() => W.brynn() + (at('order') < 5 ? '\n\nI’ve no orders for you. When I have, you won’t need to ask.' : ''), [['Lord Caldric’s Commission', 'q5', () => at('order') >= 5 && at('order') < 20], bye]],
    q5: [W.q5, vault], q5a: leaf(W.q5a), q5b: leaf(W.q5b), q5c: leaf(W.q5c),
    q5r: [W.q5r, [['What comes next?', next, null, Steps.vaultTold], ['My thanks, Captain.', next, null, Steps.vaultTold]]], ...BRYNN,
  } },
};
/* and the two who send you off: a question about the order takes it, as it did, and leaves the others to be asked (his yes, 31 Dec; Session 4161) */
leadBack(TALKS.brynn.nodes, ['q5'], ['q5b', 'q5c']);

// ---------------------------------------------------------------- step 7: the two in the burned village. Edna is told of her ring here by one who had not told her before the fire
/* (she has asked you to see to Brother Oswin: only then has she sent you, Session 4058) */
const sent = () => has('edna') && !!S.c.met.edna_oswin;
const open = () => at('home') < 45, untold = (how) => S.w.sigil === how && !S.c.met.ring_told, turns = { edna: 0, oswin: 0 }, again = (who, a, b) => (turns[who]++ % 2 ? b : a);
const AFTER = {
  sit: ['Sit, if you can. I can’t stand, so I won’t.', [['What do you need from me, Edna?', 'ask', () => open() && !has('bram') && !has('oswin')], ['I found Bram at the forge.', 'bram', () => open() && has('bram') && !has('oswin')], ['Brother Oswin is alive. He’s in the oratory.', 'oswin', () => open() && has('oswin') && !has('bram')], ['I saw to them both.', 'both', () => open() && has('bram') && has('oswin')], ['What happened here?', 'what'], ['I found your ring.', 'ringm', () => untold('seal')], ['I found your ring.', 'ringt', () => untold('tear')], ['Why didn’t you leave with the others?', 'leave'], ['What about the old gate?', 'gate', () => !flag(LIT)], ['Take care of yourself, Edna.', null]], () => saw('edna')],
  cameback: ['You came back. Good.', [['What do you need from me, Edna?', 'ask', () => open() && !has('bram') && !has('oswin')], ['I found Bram at the forge.', 'bram', () => open() && has('bram') && !has('oswin')], ['Brother Oswin is alive. He’s in the oratory.', 'oswin', () => open() && has('oswin') && !has('bram')], ['I saw to them both.', 'both', () => open() && has('bram') && has('oswin')], ['What happened here?', 'what'], ['I found your ring.', 'ringm', () => untold('seal')], ['I found your ring.', 'ringt', () => untold('tear')], ['Why didn’t you leave with the others?', 'leave'], ['What about the old gate?', 'gate', () => !flag(LIT)], ['Take care of yourself, Edna.', null]], () => saw('edna')],
  tea: ['I won’t offer tea. There isn’t any. Sit anyway.', [['What do you need from me, Edna?', 'ask', () => open() && !has('bram') && !has('oswin')], ['I found Bram at the forge.', 'bram', () => open() && has('bram') && !has('oswin')], ['Brother Oswin is alive. He’s in the oratory.', 'oswin', () => open() && has('oswin') && !has('bram')], ['I saw to them both.', 'both', () => open() && has('bram') && has('oswin')], ['What happened here?', 'what'], ['I found your ring.', 'ringm', () => untold('seal')], ['I found your ring.', 'ringt', () => untold('tear')], ['Why didn’t you leave with the others?', 'leave'], ['What about the old gate?', 'gate', () => !flag(LIT)], ['Take care of yourself, Edna.', null]], () => saw('edna')],
  ask: ['Two things. My legs won’t carry me that far and I need to know. Go to the forge — Bram went out there, I watched him fall. Then walk to the oratory. Brother Oswin was inside when it started. The door is stone and heavy and I think he’s alive in there, but I can’t walk that far to check. See to both of them and come back to me. Then I’ll tell you what I’ve been holding.', [['I’ll go. I’ll come back when I’ve seen them both.', 'ask1'], ['What are you holding?', 'ask2']], () => heard('edna_oswin')],
  ask1: ['Thank you. Bram first or Oswin first — either way. Just come back.', [bye]],
  ask2: ['Something I showed you once, that matches something that has been carved onto my west wall. That is the whole answer. You’ll see the rest when you’ve checked on the others. Go. Please.', [bye]],
  bram: ['I know. I felt it when you walked in. You don’t have to say the rest — not yet. Later.\n\nI was watching through the window when it happened. I saw enough. Thank you for going to him.', [['What else do you need?', 'bram1']]],
  bram1: ['Brother Oswin. He stayed inside the oratory when it started — I heard him barring the door. The door is stone and heavy; I believe he is alive in there. I cannot walk that far. Please — go and see.', [['I’ll go.', null]], () => heard('edna_oswin')],
  oswin: ['Thank God. Truly. I’ve been sitting here trying not to imagine the worst of it for him. That’s one piece of news I needed and couldn’t get for myself.', [['What else do you need?', 'oswin1']]],
  oswin1: ['Bram. He went out into the yard of the forge when they came. I watched him go. I watched him fall. Please — please walk to the forge and tell me what you see. I need to know for certain.', [['I’ll go to the forge.', null]]],
  both: ['Thank you for going. Bram — no, you don’t have to say it. I watched it from the window. Someone going to him was what I needed. I’ll grieve him. Later. Right now this is what I need you to do. Under that floorboard. No — the one next to the hearth. Yes. Bring it up. That’s the one.', [['(You lift the board, and give her the rubbing.)', 'thirty']]],
  thirty: ['Thirty years. I made this when I was a younger woman than you probably think, and I couldn’t read what was on the floor then and I still can’t. But last summer — last summer someone carved something on the outside of my cottage that matches this. Not the same. Mirrored. Inverted. Like someone who could read it, rewriting it.\n\nTake this to Thurstan in Ironhaven. Tell him Edna sent it and tell him the mark on my west wall is dated — I haven’t scrubbed it. He’ll know what that means.', [['You never said there was a mark on your wall.', 'never'], ['I have leave to go in at the great gate.', 'first', () => !flag(LIT)], ['I’ll take it to him. Straight there.', 'first', () => !flag(LIT)], ['I’ll take it to him. Straight there.', 'name', () => flag(LIT)]]],
  never: ['No. I told you I’d read four tongues and seen a ring. I should have told you I’d stopped sleeping with my back to that wall.', [['I have leave to go in at the great gate.', 'first', () => !flag(LIT)], ['I’ll take it to him.', 'name', () => flag(LIT)]]],
  first: ['The gate first. That door burned, and then we did.\n\nI went into it once, and came out, and said nothing. You go in and come out and tell somebody.', [['And then Ironhaven.', 'name']]],
  name: ['Good. And — one thing more. Thurstan has been sitting on a name. He’ll share it with you when he sees what I’ve sent. Don’t press him for it on the road. Wait till you’re in his office with the door shut. That’s a scholar’s conversation, not a market one. Go now.', [bye], Steps.rubbing],
  gone: ['You’re still here, and it’s still in your bag. I can see the corner of it.', [['What about the old gate?', 'gate', () => !flag(LIT)], ['Take care of yourself, Edna.', null]]],
  what: ['You tell me what you saw on the way in and I’ll tell you which of them were ours. Bram went out at the forge. He went out the way he was going to. Corwin got the children into his wagon and drove them east — I don’t know how far they got before nightfall. Mira and Barnaby and Tom and Nessa went together up the Ironhaven road. Sera fought. I watched her fight. I didn’t see her after.', [['Who did this?', 'whodid'], ['You weren’t hurt worse?', 'worse'], ['Take care of yourself, Edna.', null]]],
  whodid: ['I have a guess and Thurstan has the name. I’ll keep mine to myself tonight. What came to Ashenmoor were the kind of things that come out of the old gates. More than I’d ever seen. They didn’t come to fight. They came to erase.', [['You weren’t hurt worse?', 'worse'], ['Take care of yourself, Edna.', null]]],
  worse: ['Oh, I was. I walked out of the cottage with my hip broken and sat down against the garden wall and counted the ones I could hear screaming. When I’d counted everyone I knew, I pulled myself back inside and I watched the rest through the window. My hip will mend. The counting won’t.', [['Who did this?', 'whodid'], ['Take care of yourself, Edna.', null]]],
  leave: ['I told them to go and I told myself I’d follow. I haven’t, yet. My knees were giving before this and they’re giving more now. And I wanted to see the village once more in daylight, whatever state it was in. That’s the honest answer. Everything else is pride.', [['Take care of yourself, Edna.', null]]],
  gate: ['Still there. Ronan’s still in front of it. What was holding things in is what broke. If you go in, be careful. I won’t be patching you up this time.', [['Take care of yourself, Edna.', null]]],
  ringm: ['You mended it.\n\nI stood in front of that ring at twenty-two and did not know it could be mended. I thought it was a thing you looked at. Thirty years.\n\nNo — don’t say anything kind.', [['It noticed me, Edna.', 'noticed'], ['Take care of yourself, Edna.', null]], () => heard('ring_told')],
  ringt: ['The marks are changed. Don’t tell me they aren’t; I can see the sky from here.\n\nYou took from it. I won’t say I wouldn’t have, at twenty-two. I will say I’m glad I didn’t know how.', [['It noticed me, Edna.', 'noticed'], ['Take care of yourself, Edna.', null]], () => heard('ring_told')],
  noticed: ['Something did. I felt it in my teeth from here.', [['Take care of yourself, Edna.', null]]],
  knocked: ['You knocked, and I got up. I don’t know why I could do it for you.', [['Edna sent me to check on you.', 'edna', () => open() && sent()], ['Edna’s alive.', 'edna', () => open() && has('edna') && !sent()], ['I came to see if you made it.', 'made', () => open() && !has('edna')], ['What happened here?', 'owhat'], ['Why didn’t you fight?', 'fight'], ['Will you stay here?', 'stay'], ['What about the old gate?', 'ogate'], ['Rest, Brother. I’ll come back.', null]], () => saw('oswin')],
  held: ['Come in. The door held. It’s the one thing that did.', [['Edna sent me to check on you.', 'edna', () => open() && sent()], ['Edna’s alive.', 'edna', () => open() && has('edna') && !sent()], ['I came to see if you made it.', 'made', () => open() && !has('edna')], ['What happened here?', 'owhat'], ['Why didn’t you fight?', 'fight'], ['Will you stay here?', 'stay'], ['What about the old gate?', 'ogate'], ['Rest, Brother. I’ll come back.', null]], () => saw('oswin')],
  up: ['You should sit. I got as far as the bar, that once. I won’t get up again. I’m sorry.', [['Edna sent me to check on you.', 'edna', () => open() && sent()], ['Edna’s alive.', 'edna', () => open() && has('edna') && !sent()], ['I came to see if you made it.', 'made', () => open() && !has('edna')], ['What happened here?', 'owhat'], ['Why didn’t you fight?', 'fight'], ['Will you stay here?', 'stay'], ['What about the old gate?', 'ogate'], ['Rest, Brother. I’ll come back.', null]], () => saw('oswin')],
  edna: ['Edna. Edna is alive then. I didn’t know — I heard her cry out near the end and then nothing, and I thought — tell her I’m sorry I wasn’t the one who went out. Tell her that. And tell her I’m alive, and I will come see her when I can walk that far.', [['She said you’d be inside.', 'edna1', sent], ['Rest, Brother. I’ll come back.', null]]],
  edna1: ['She knows me. She knows what I am. She’s a better judge of men than the men she judges.', [['Rest, Brother. I’ll come back.', null]]],
  made: ['I’m alive. That’s as much as I can honestly claim today.\n\nEdna — have you seen Edna? I haven’t heard anything from her cottage. I’ve been sitting here imagining and unable to walk that far to know.', [['I’ll go check on her next.', 'made1']]],
  made1: ['Thank you. Tell her I’m alive. Tell her I will come to her when I can walk the distance. And tell her I’m sorry I wasn’t the one who went out.', [bye]],
  owhat: ['Someone pounded on the door. I know who — I recognized the voice. One of the Glenn children, the middle one. I didn’t open it. I heard her for a while and then I didn’t. That was perhaps an hour in. I stopped counting after that. There were other voices. I didn’t know all of them.', [['You couldn’t have opened it.', 'owhat1'], ['You survived. That matters.', 'owhat2'], ['Rest, Brother. I’ll come back.', null]]],
  owhat1: ['I know. I know that. I am a grown man who did not open a door when a child was dying behind it, and I know with my whole intellect that opening the door would have meant both of us dying in the next minute. I know that. It does not help.', [['Rest, Brother. I’ll come back.', null]]],
  owhat2: ['It does. Someone needs to remember the names and someone needs to say the last words over what can be found. I will do both of those things. Tomorrow. Today I cannot.', [['Rest, Brother. I’ll come back.', null]]],
  fight: ['I am not a fighting man. I haven’t been since I was seventeen and I went to the capital and saw what a fighting man actually was, and came home and asked the old priest here to teach me something else. I would have died in the first minute. I would have saved no one. All of that is true. All of that can be true and the shame can still be the shape it is.', [['That’s not cowardice.', 'fight1'], ['Rest, Brother. I’ll come back.', null]]],
  fight1: ['I know. I’ll get to knowing it. Give me time.', [['Rest, Brother. I’ll come back.', null]]],
  stay: ['I’ll walk to Ironhaven when my legs work. Not tonight. There’s work here first — the people I can find, I will say the words over. I don’t want company for it. It isn’t a brave thing I’m doing. It’s the only thing I know how to do, and it still has to be done.', [['Rest, Brother. I’ll come back.', null]]],
  ogate: ['I’ve been writing about those sigils for eleven years and I have never been so afraid of them as I have been this afternoon. Whatever was done, it wasn’t a binding being strained. It was a binding being edited. That is a different kind of harm. Tell Thurstan I said so. He’ll understand what I mean.', [['Rest, Brother. I’ll come back.', null]]],
};
{ const G1 = AFTER.gone[1]; G1.splice(0, 0, ...AFTER.sit[1].filter((o) => /^ring/.test(o[1]))); }   /* (the ring may be gone to after the rubbing is had, and she is still the one to tell) */
leadBack(AFTER, ['sit', 'cameback', 'tea', 'gone', 'knocked', 'held', 'up'], ['what', 'whodid', 'worse', 'leave', 'gate', 'ringm', 'ringt', 'noticed', 'ask2', 'edna', 'edna1', 'owhat', 'owhat1', 'owhat2', 'fight', 'fight1', 'stay', 'ogate']);
TALKS.edna = { root: () => (at('home') >= 45 && at('home') < 100 ? 'gone' : !has('edna') ? 'sit' : again('edna', 'cameback', 'tea')), nodes: AFTER };
TALKS.oswin = { root: () => (!has('oswin') ? 'knocked' : again('oswin', 'held', 'up')), nodes: AFTER };

// ---------------------------------------------------------------- step 8: Captain Ronan. `leave` is handed in by the door's own file (world/act-gate.js)
let give_ = () => {}; const leave = () => give_(); export const wireDoor = (f) => { give_ = f; };
/* the old stone beside his door (`act:run`, world/oldstones.js), to one who asks: asleep, awake, and once you have touched it. A draft (Session 4101); every other line of his is as Michael passed it */
const ASK_STONE = ['What’s the old stone by the door?', 'stone'];
const RONAN = {
  turned: ['The Crown holds this door. Nobody goes in but by my leave, and I don’t give it.', [['What’s inside?', 'inside'], ASK_STONE, bye]],
  inside: ['Wind. You can hear it through the bars if you stand where I stand.', [bye]],
  paper: ['The Crown holds this door.', [['(You hand him the sealed paper.)', 'reads'], ['You could see the village from here.', 'saw']]],
  saw: ['All night.', [['(You hand him the sealed paper.)', 'reads'], ['You could have come down.', 'down']]],
  down: ['I could. My orders are the door. I’ve read them again since.', [['(You hand him the sealed paper.)', 'reads']]],
  reads: ['Nothing came past me. I want that known. I held this door all night, and nothing came past me, and look at it down there.', [['Let me in.', 'goin'], ['I know.', 'goin']], null, 'He reads it twice.'],
  goin: ['Then go in. It’s your funeral, and Lord Caldric’s conscience.', [bye], leave],
  strike1: ['Don’t.', [['(He stands where he was.)', null]]],
  strike2: ['That’s twice. I can count to two.', [['(He stands where he was.)', null]]],
  fight: ['All right.', [['(He fights you.)', null]]],
  beaten: ['Go in, then. I’ll write that I was beaten. It’ll make a change to write something true.', [['(He stands aside. The bars go up.)', null]]],
  open: ['You have my leave. I’d use it before I read that again.', [ASK_STONE, bye]],
  openfought: ['It’s open. You know how it came to be open.', [ASK_STONE, bye]],
  out: ['I’d put you in the book already. I’ll have to cross that out.', [ASK_STONE, bye]],
  stone: [() => (S.c.swift ? 'You put your hand on it, and now you run like that. I’ve stood beside that stone for nine years, and I never touched it. My orders are the door.' : flag(LIT) ? 'It lit up while you were in there. Nobody has touched it. I’ve told my men to leave it alone. You’re not one of my men.' : 'It was here before any of us were. It’s never done anything. I’ve still had to put it in the report every night for nine years. “Stone: no change.”'), [bye]],
  stirs: [STREET.ronan[0], [bye], () => heard('stirs:ronan')],
};
leadBack(RONAN, ['turned', 'open', 'openfought', 'out'], ['inside', 'stone']);
export const STRUCK = [RONAN.strike1[0], RONAN.strike2[0], RONAN.fight[0], RONAN.beaten[0]];
TALKS.captain = { root: () => (ronanStirs() ? 'stirs' : barred() ? (count(PAPER) ? 'paper' : 'turned') : flag(LIT) ? 'out' : S.w.flags.ronan_beaten ? 'openfought' : 'open'), nodes: RONAN };

/* whose talk it is, asked by game/quests.js as one begins: null leaves the game's own */
export function talkFor(id) {
  if (!acting()) return null;
  if (id === 'act_aldwyn') return thurstan(TALKS.thurstan) || TALKS.thurstan; if (id === 'act_brynn') return TALKS.brynn; if (id === 'act_caldric') return CALDRIC;
  if (flag('burned')) return TALKS[id] || null;
  if (stirs() && OUT[id] && !S.c.met['stirs:' + id]) return OUT[id];
  return VILLAGE[id] || (id === 'oswin' ? early() : null);
}
/* Brother Oswin before the fire: his own talk, ended a line sooner. “It is being edited” is what he has to say after it, and is said once (Session 3799) */
function early() { const T = TALK.oswin, r = T.nodes.record, end = 'I have it by heart.', n = r[0].indexOf(end); return n < 0 ? T : { ...T, nodes: { ...T.nodes, record: [r[0].slice(0, n + end.length), ...r.slice(1)] } }; }
/* whether one of the two of the city has anything to say (world/act-one-people.js: one who has not is not offered) */
export const speaks = (id) => (id === 'act_aldwyn' ? at('home') < 20 || at('home') >= 45 : at('under') < 100 && (!S.c.met.act_brynn || at('order') >= 5));
