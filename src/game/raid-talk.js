// What is said when raiders have beaten you at sea (Sessions 3972 and 4001; game/raidyield.js is what happens, world/raidcaptains.js who they are). Six may speak: one of five captains, each
// ship having its own, or whoever is left when the captain is dead. Every line is a draft for Michael; the whole list, by speaker, is in docs/devlog/4001.md. They are written for somebody tired
// who reads them once: who is meant, what is asked and what comes of each answer is said outright, and the joke goes on top.
//   T.price(key)  { coin, goods: [[id, n], …], words, label }, what that one asks (`quote`, below); `poor`: you have next to nothing
//   T.begs()      it is they who are beaten, and one of them asks you: with how much (`T.back()`)
//   T.act(k)      how it ended: 'yield' (what was asked is handed over), 'third' (the same, argued down), 'all' (the little there is, taken), 'let' (let off), 'refuse', 'kill' (she kills you);
//                 and of theirs: 'paid', 'spared'
import { LINE_MOOD } from './talkmood.js';

/* what each asks: a share of the coin on you, or a sum; and whether the trade goods you carry as well. Under `POOR` gold and with no goods there is another talk */
export const TERMS = { captain: { share: 1 / 3, goods: true, called: 'A third' }, greedy: { share: 1 / 2, goods: true, called: 'Half' }, old: { sum: 10 }, new: { share: 1 / 3, goods: true, called: 'A third' }, mate: { share: 1 / 3, goods: true, called: 'A third' }, quiet: { sum: 0 }, mildred: { sum: 0 } }, POOR = 15;
export function quote(key, gold, carried, name) {
  const t = TERMS[key] || TERMS.captain, rich = gold >= POOR, coin = !rich ? 0 : t.share ? Math.ceil(gold * t.share) : Math.min(t.sum, gold), goods = t.goods ? carried : [];
  const words = t.share ? [...(coin ? [`${t.called} of your coin, that is ${coin}`] : []), ...(goods.length ? [(coin ? 'e' : 'E') + 'verything in your hold'] : [])].join(', and ') : `${coin} gold`;
  return { coin, goods, poor: !coin && !goods.length, words, label: [...(coin ? [coin + ' gold'] : []), ...goods.map(([id, n]) => (n > 1 ? n + ' × ' : '') + name(id))].join(', ') };
}

export function raidTalk(T) {
  const does = (k) => () => T.act(k), root = (key) => () => (T.begs() ? 'beg' : T.price(key).poor ? 'poor' : 'ask'), KILL = 'Why not just kill me here?', UP = 'I am getting up.';
  const priced = (key) => (t, to = 'yes') => { const o = [null, to]; Object.defineProperty(o, 0, { enumerable: true, get: () => `${t} (${T.price(key).label})` }); return o; }, back = (t) => { const o = [null, 'paid']; Object.defineProperty(o, 0, { enumerable: true, get: () => `${t} (${T.back()} gold to you)` }); return o; };
  const no = ['No.', 'no'], cap = priced('captain'), half = priced('greedy'), ten = priced('old'), first = priced('new'), mate = priced('mate');
  return {
    'raid:captain': { name: 'Raider Captain', title: 'He has done this before', root: root('captain'), nodes: {
      ask: [() => `That was a fight. This is trade. ${T.price('captain').words}. You keep the ship.`, [cap('Take it.'), ['And if I say no?', 'why'], [KILL, 'kill'], no], null, 'An axe comes to rest on your shoulder. He is not even leaning on it.'],
      why: ['Then you get up, and we go on fighting. You do not look as if you would last long.', [cap('Take it, then.'), [KILL, 'kill'], no]],
      kill: ['And rob who? I rob you, you go and earn more, and I rob you again. A dead sailor pays once.', [cap('Take it, then.'), no]],
      yes: ['A third exactly. People think raiders cannot count. I have ten men to pay. I count everything.', [['Go, then.', null, null, does('yield')]], null, 'He weighs it in his hand, and does not open it.'],
      no: ['You are saying no. On one knee.', [[UP, null, null, does('refuse')]], null, 'Somebody behind him stops laughing.'],
      poor: ['I have ten men. How do I share this between ten men?', [['It is all I have.', 'let'], ['You do not. It is mine.', 'no']], null, 'He tips your purse out on his palm. Then he looks inside the purse.'],
      let: ['Then keep it. If my men see me take this, they will want another captain.', [['Good day to you.', null, null, does('let')]]],
      beg: ['You win. Take a third of my coin, and let us go. It is a fair price. I have always said so.', [back('A third, then.'), ['Keep it. Go home.', 'spared']], null, 'He gets down on one knee. He is out of practice.'],
      paid: ['So that is what it feels like. I do not care for it.', [['Go home.', null, null, does('paid')]]],
      spared: ['For nothing? Now I owe you a favour. I would rather have paid.', [['I know.', null, null, does('spared')]]],
    } },
    'raid:greedy': { name: 'The Greedy Captain', title: 'He wants half', root: root('greedy'), nodes: {
      ask: [() => `Lovely ship. I will not be greedy. ${T.price('greedy').words}.`, [half('Take it.'), ['Half? That is a lot.', 'argue'], [KILL, 'kill'], no], null, 'He looks at your boots, your belt and your ship, in that order.'],
      argue: ['Somebody has told you that other captains take a third. Who? … No, do not tell me. I know who it is.', [['A third.', 'third'], half('Take half, then.'), no], null, 'He is hurt.'],
      third: ['A third, then. But if anybody asks, it was half. I have a name to keep.', [cap('Done.', 'yes3')]],
      yes3: ['I will not sleep tonight.', [['Go, then.', null, null, does('third')]], null, 'He counts it, in case it has turned back into half.'],
      kill: ['Kill you? You go away, you fill your purse, and I come and empty it. Who fills a dead man’s purse?', [half('Take half, then.'), ['Half is a lot.', 'argue'], no]],
      yes: ['A pleasure. Come this way again. Bring more.', [['Go, then.', null, null, does('yield')]], null, 'He counts it twice, and is sorry both times when it stops.'],
      no: ['No? I could have asked for all of it. I was being kind.', [[UP, null, null, does('refuse')]]],
      poor: ['Is this all? With a ship like that? You have spent it all on the ship.', [['It is all I have.', 'gone'], ['You get nothing.', 'no']], null, 'He turns your purse inside out and shakes it.'],
      gone: ['Then I will take all of it. Half of nothing does not buy breakfast.', [['Go, then.', null, null, does('all')]]],
      beg: ['Stop! I will pay! A third. Not half. Nobody should ever have to pay half.', [back('A third, then.'), ['Keep it. Go home.', 'spared']], null, 'He is holding his purse with both hands.'],
      paid: ['I will miss it.', [['Go home.', null, null, does('paid')]], null, 'He watches it all the way into your pocket.'],
      spared: ['You want nothing? Nothing at all? … Are you ill?', [['Go home.', null, null, does('spared')]]],
    } },
    'raid:old': { name: 'The Old Captain', title: 'He was let go himself, once', root: root('old'), nodes: {
      ask: [() => `I am too old for this. Give me ${T.price('old').words}, to pay for the harpoon, and go home.`, [ten('Take it.'), ['Is that all you want?', 'why'], [KILL, 'kill'], no], null, 'He needs a moment to get his breath back before he can rob you.'],
      why: ['I was beaten once, on one knee, as you are now. She let me go home. I never got to thank her.', [['Let me go, then. That will thank her.', 'let'], ten('Take the gold.'), no]],
      kill: ['I have killed sailors. They pay once, and then I cannot sleep. The ones I send home pay me every year.', [ten('Take it, then.'), ['Is that all you want?', 'why'], no]],
      yes: ['Thank you. Put something warm on that knee tonight.', [['Go, then.', null, null, does('yield')]], null, 'He gives it to somebody with better eyes to count.'],
      no: ['No? For ten gold? … I was stubborn too. Up you get, then.', [[UP, null, null, does('refuse')]]],
      poor: ['You have less than I do. Go home, before somebody worse finds you.', [['Thank you.', null, null, does('let')]], null, 'He looks in your purse, and hands it back.'],
      let: ['So it will. Put your purse away. Go on, before I think about it.', [['Good day to you.', null, null, does('let')]], null, 'He says nothing for a while.'],
      beg: ['You win. Take some gold for your trouble, and let my men go home. They have mothers. I have met them.', [back('Pay me, then.'), ['Keep it. Go home.', 'spared']], null, 'He is down on one knee, and in no hurry to get up.'],
      paid: ['Fair. I think I will go home and grow cabbages.', [['Good luck.', null, null, does('paid')]]],
      spared: ['That is the second time somebody has let me go. I will not wait for a third.', [['Go home.', null, null, does('spared')]]],
    } },
    'raid:new': { name: 'The New Captain', title: 'It is his first time', root: root('new'), nodes: {
      ask: [() => `Yield! It is my first time as captain. ${T.price('new').words}. … Was that right?`, [first('Take it.'), ['What happened to the last captain?', 'last'], [KILL, 'kill'], no], null, 'His sword is too heavy for him. He has it in both hands, and it is still shaking.'],
      last: ['He fell in the sea. Then they all looked at me, because I can read.', [first('Take it.'), [KILL, 'kill'], no]],
      kill: ['No. They say a dead sailor only pays once. They want to rob you again next month. Sorry.', [first('Take it, then.'), no], null, 'He turns round and asks his men. It takes a while.'],
      yes: ['Thank you. … Do I say thank you?', [['Not usually.', null, null, does('yield')]], null, 'He tries to take it without letting go of the sword.'],
      no: ['Oh. Nobody told me what to do if you said no.', [[UP, null, null, does('refuse')]], null, 'He looks behind him. His men are all looking at something else.'],
      poor: ['I cannot show them this. Have you got anything that looks like more?', [['No.', 'let'], ['You are getting nothing.', 'no']], null, 'He holds your purse up to his ear, and shakes it.'],
      let: ['Then keep it. I will tell them you paid. I am the one who counts it.', [['Good day to you.', null, null, does('let')]]],
      beg: ['I give up. How do I give up? Is this it?', [back('That is it. Now you pay me.'), ['That is it. Go home.', 'spared']], null, 'His sword is on the planks. He pushes it a little further off, in case it still counts.'],
      paid: ['So that is how you do it. You are very good at this.', [['Go home.', null, null, does('paid')]]],
      spared: ['Thank you. I am going to ask if I can be the cook.', [['Good luck.', null, null, does('spared')]]],
    } },
    /* Mildred again, for one who gave the last bunk to Wilf (Session 4021). She wants no gold: only to hear you say it */
    'raid:mildred': { name: 'Mildred', title: 'She wants another go', root: () => (T.begs() ? 'beg' : 'ask'), nodes: {
      ask: ['I won! That’s one each. Keep your gold. I just want you to say it.', [['You won.', 'yes'], ['I slipped.', 'slip'], ['Weren’t you in a cell?', 'cell'], no], null, 'She is out of breath, and has not looked so happy since you met her.'],
      cell: ['It had a window. Now say it.', [['You won.', 'yes'], ['I slipped.', 'slip'], no]],
      slip: ['You didn’t slip. I hit you with an axe. Say it, or get up and we’ll do it again.', [['You won.', 'yes'], no]],
      yes: ['Louder. I want Wilf to hear it.', [['Mildred won!', null, null, does('let')]], null, 'Somewhere under your feet, a door is shut very quietly.'],
      no: ['Good. I was hoping you’d say that.', [[UP, null, null, does('refuse')]], null, 'She steps back to give you room.'],
      beg: ['All right, you win. Again! Is there still a bunk going?', [['No. Wilf has it.', 'bunk'], ['Weren’t you in a cell?', 'out'], ['Go home, Mildred.', 'spared']], null, 'She is down on one knee, and laughing too hard to get up.'],
      out: ['It had a window. I’d have stayed for the soup, but it wasn’t Idir’s.', [['Go home, Mildred.', 'spared']]],
      bunk: ['Is he any good?', [['He’s learning.', 'spared'], ['He’s better than you.', 'better']]],
      better: ['Nobody has ever said that about Wilf. Tell him. He’ll cry.', [['Go home, Mildred.', 'spared']]],
      spared: ['I will. I’ve got a boat now, and nobody on it tells me when to wash. Take what’s in the chest. You’ve earned it.', [['Goodbye, Mildred.', null, null, does('spared')]]],
    } },
    /* she asks for nothing, and whatever is said she kills you */
    'raid:quiet': { name: 'The Quiet Captain', title: 'She wants nothing', root: () => 'ask', nodes: {
      ask: ['You fought well. I wanted to tell you that first.', [['What do you want?', 'want'], ['Take my gold.', 'gold'], ['Get it over with.', null, null, does('kill')]], null, 'She bends her head to look at you. Nobody behind her says a word.'],
      want: ['Nothing. Other captains let people go, and those people come back with friends. Nobody comes back for me.', [['Take my gold.', 'gold'], ['Get it over with.', null, null, does('kill')]]],
      gold: ['Keep it.', [['Get it over with.', null, null, does('kill')]], null, 'She does not look at your purse.'],
    } },
    'raid:mate': { name: 'The Mate', title: 'The captain did this part', root: root('mate'), nodes: {
      ask: [() => `The captain is dead, so you pay me. ${T.price('mate').words}. I think that is how it goes.`, [mate('Take it.'), ['And if I say no?', 'why'], [KILL, 'kill'], no], null, 'He looks round for somebody to do the talking, and remembers.'],
      why: ['I do not know. The captain always did this part.', [mate('Take it, then.'), [KILL, 'kill'], no]],
      kill: ['I asked the captain that once. Kill a sailor, and you rob him once. Let him go, and you rob him every year.', [mate('Take it, then.'), no]],
      yes: ['Good. That was not so hard. Everybody back to the ship! No. Our ship.', [['Go, then.', null, null, does('yield')]], null, 'He takes it in both hands, and cannot think where to put it.'],
      no: ['No? Then we have to fight again. I was hoping you would say yes.', [[UP, null, null, does('refuse')]]],
      poor: ['We threw a harpoon at you for this. Do you know what a harpoon costs?', [['More than that.', 'gone'], ['Then you get nothing.', 'no']], null, 'He counts it. It does not take him long.'],
      gone: ['I will take it anyway. It will pay for some of the rope.', [['Go, then.', null, null, does('all')]]],
      beg: ['We would like to go home now.', [back('Pay me first.'), ['Go.', 'spared']], null, 'His axe is on the planks. He pushes it a little further away with his foot.'],
      paid: ['It was the captain’s gold anyway.', [['Go home.', null, null, does('paid')]]],
      spared: ['Thank you. I will tell everybody you were ten feet tall.', [['Eleven.', null, null, does('spared')]]],
    } },
  };
}
/* A captain who is beaten, and asks (Session 4145; game/raid-captain.js is what happens). One talk for all five of them, so nothing in it is anybody's own, and nobody is called he or she. Every line a
   draft, his to change; the tree he reads is docs/story/talk/draft-raid-captain.json. `T.alone()`: nobody of the crew is left; `T.act(k)`: 'mercy' or 'death' */
export function downTalk(T) {
  const by = (crew, alone) => () => (T.alone() ? alone : crew), WHY = ['Why did you come after my ship?', 'why'], me = [['Go home, all of you.', 'mercy', () => !T.alone()], ['They can go. You can’t.', 'death', () => !T.alone()], ['Go home.', 'mercy', () => T.alone()], ['I’ll make it quick.', 'death', () => T.alone()]];
  return { name: 'Raider Captain', title: '', root: () => (T.alone() ? 'alone' : 'crew'), nodes: {
    crew: ['That’s enough. You’ve won. My crew only came because I told them to. Let them go home.', [WHY, ['And what about you?', 'you'], ...me], null, 'The captain is down on one knee. On both ships, everybody has stopped to watch.'],
    alone: ['That’s enough. You’ve won. There’s only me now. Let me go, or make it quick.', [WHY, ...me], null, 'The captain is down on one knee, and looks round. Nobody else is left.'],
    why: ['You were the only ship out here, and we thought we’d win. We usually do.', me],
    you: ['That’s for you to say. Let me go with them, or make it quick. They’ll put up no more fight, either way.', me],
    mercy: [by('Thank you. Up, all of you! We’re going home. What’s in our chest is yours.', 'Thank you. I’m going. What’s in the chest is yours.'), [['Go.', null, null, () => T.act('mercy')]]],
    death: [by('All right. Thank you for letting them go. One blow, please. I won’t move.', 'All right. One blow, please. I won’t move.'), [['(You strike, once.)', null, null, () => T.act('death')], ['No. Get up, and go home.', 'mercy']]],
  } };
}
LINE_MOOD['raid:down'] = { crew: 'pain', alone: 'tired', why: 'wry', you: 'calm', mercy: 'calm', death: 'calm' };
LINE_MOOD['raid:captain'] = { ask: 'calm', why: 'amused', kill: 'amused', yes: 'pleased', no: 'wary', poor: 'noticing', let: 'tired', beg: 'pain', paid: 'dour', spared: 'sad' };
LINE_MOOD['raid:greedy'] = { ask: 'pleased', argue: 'angry', third: 'sad', yes3: 'sad', kill: 'amused', yes: 'pleased', no: 'noticing', poor: 'angry', gone: 'dour', beg: 'afraid', paid: 'sad', spared: 'noticing' };
LINE_MOOD['raid:old'] = { ask: 'tired', why: 'sad', kill: 'tired', yes: 'calm', no: 'wry', poor: 'calm', let: 'calm', beg: 'tired', paid: 'calm', spared: 'pleased' };
LINE_MOOD['raid:new'] = { ask: 'afraid', last: 'sad', kill: 'noticing', yes: 'noticing', no: 'afraid', poor: 'sad', let: 'noticing', beg: 'afraid', paid: 'noticing', spared: 'pleased' };
LINE_MOOD['raid:quiet'] = { ask: 'cold', want: 'cold', gold: 'cold' };
LINE_MOOD['raid:mildred'] = { ask: 'pleased', cell: 'wry', slip: 'amused', yes: 'pleased', no: 'pleased', beg: 'amused', out: 'wry', bunk: 'noticing', better: 'amused', spared: 'calm' };
LINE_MOOD['raid:mate'] = { ask: 'wary', why: 'noticing', kill: 'calm', yes: 'pleased', no: 'sad', poor: 'angry', gone: 'angry', beg: 'afraid', paid: 'sad', spared: 'pleased' };
