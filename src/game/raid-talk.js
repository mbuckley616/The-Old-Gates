// What is said when raiders have beaten you at sea (Session 3972; game/raidyield.js is what happens). Three may speak, and who it is changes everything that is said: their captain, who
// has done this for years and thinks of it as trade; the mate, once the captain is dead, who never did this part; and, with the mate gone too, the ship's boy, whom the rest push forward.
// Every line is a draft for Michael, and none is over twenty-five words. The whole list, by speaker, is in docs/devlog/3972.md.
//   T.price()     { coin, goods: [[id, n], …], words, label }, what is asked; `coin` and `goods` empty: you have next to nothing (`poor`)
//   T.begs()      it is they who are beaten, and one of them asks you: with how much (`T.back()`)
//   T.act(k)      how it ended: 'yield' (what was asked is handed over), 'all' (the little there is, taken), 'let' (let off), 'refuse'; and of theirs: 'paid', 'spared'
import { LINE_MOOD } from './talkmood.js';

export function raidTalk(T) {
  const P = () => T.price(), does = (k) => () => T.act(k), root = () => (T.begs() ? 'beg' : P().poor ? 'poor' : 'ask');
  const label = (t) => { const o = [null, 'yes']; Object.defineProperty(o, 0, { enumerable: true, get: () => `${t} (${P().label})` }); return o; }, back = (t) => { const o = [null, 'paid']; Object.defineProperty(o, 0, { enumerable: true, get: () => `${t} (${T.back()} gold to you)` }); return o; };
  const no = ['No.', 'no'];
  return {
    'raid:captain': { name: 'Raider Captain', title: 'He has done this before', root, nodes: {
      ask: [() => `That was a fight. This is trade. ${P().words}, and you keep the ship.`, [label('Take it.'), ['And if I say no?', 'why'], no], null, 'An axe comes to rest on your shoulder. He is not even leaning on it.'],
      why: ['Then you get up, and we do it again. You do not look as if you have another one in you.', [label('Take it, then.'), no]],
      yes: ['A third. People say raiders cannot count. They have never had to pay ten men.', [['Go, then.', null, null, does('yield')]], null, 'He weighs it in his hand, and does not open it.'],
      no: ['No. From down there.', [['From down here.', null, null, does('refuse')]], null, 'Somebody behind him stops laughing.'],
      poor: ['I have ten men. Which of them do I give this to?', [['Any of them. It is all I have.', 'let'], ['None of them.', 'no']], null, 'He turns your purse out on his palm. Then he looks inside the purse.'],
      let: ['Keep it. If they see me take this, they will want another captain.', [['Good day to you.', null, null, does('let')]]],
      beg: ['A third of my coin, and I keep the ship. I have always called that fair.', [back('A third, then.'), ['Keep it. Go home.', 'spared']], null, 'He gets down on one knee. He is out of practice.'],
      paid: ['You count quickly, for somebody who was dying.', [['Go home.', null, null, does('paid')]]],
      spared: ['That is worse. Now I owe you something. I do not like owing.', [['I know.', null, null, does('spared')]]],
    } },
    'raid:mate': { name: 'The Mate', title: 'He has not done this before', root, nodes: {
      ask: [() => `The captain is dead. So it is me you pay. ${P().words}. I think that is what he says.`, [label('Take it.'), ['And if I say no?', 'why'], no], null, 'He looks round for somebody to do the talking, and remembers.'],
      why: ['I do not know. He did this part.', [label('Take it, then.'), no]],
      yes: ['Good. Well. That was not so hard. Everybody over the side! Our side.', [['Go, then.', null, null, does('yield')]], null, 'He takes it in both hands, and cannot find where to put it.'],
      no: ['You cannot say no. He never told me what comes after no.', [['This does.', null, null, does('refuse')]]],
      poor: ['We threw a harpoon at you for this. Do you know what a harpoon costs?', [['More than this.', 'gone'], ['Then you get nothing.', 'no']], null, 'He counts it. It does not take him long.'],
      gone: ['It goes toward the harpoon.', [['Go, then.', null, null, does('all')]]],
      beg: ['We would like to go now.', [back('Pay me first.'), ['Go.', 'spared']], null, 'His axe is on the planks. He pushes it a little further away with his foot.'],
      paid: ['It was the captain’s. He would have argued.', [['Go home.', null, null, does('paid')]]],
      spared: ['I will tell them you were ten feet tall.', [['Eleven.', null, null, does('spared')]]],
    } },
    'raid:boy': { name: 'The Ship’s Boy', title: 'They pushed him', root, nodes: {
      ask: [() => `Yield! Please. ${P().words}. They said to say it louder.`, [label('Take it.'), ['And if I say no?', 'why'], no], null, 'He has a cutlass as long as his leg, and holds it up with both hands.'],
      why: ['Then I have to hit you with this. I have not hit anybody yet.', [label('Take it, then.'), no]],
      yes: ['Thank you. … Do I say thank you?', [['Not usually.', null, null, does('yield')]], null, 'He tries to take it without putting down the cutlass.'],
      no: ['Oh.', [['Put it down.', null, null, does('refuse')]], null, 'He looks behind him. They are all looking at something else.'],
      poor: ['I cannot take them that. Have you got anything that looks like more?', [['No.', 'let'], ['You are getting nothing.', 'no']], null, 'He holds the purse up to his ear, and shakes it.'],
      let: ['Then I will say you were asleep.', [['Good day to you.', null, null, does('let')]]],
      beg: ['I put it down. Look. It is down.', [['Good. Go home.', null, null, does('spared')]], null, 'The cutlass is on the planks. He is standing on it, so that it stays there.'],
    } },
  };
}
LINE_MOOD['raid:captain'] = { ask: 'calm', why: 'amused', yes: 'pleased', no: 'wary', poor: 'noticing', let: 'tired', beg: 'pain', paid: 'amused', spared: 'sad' };
LINE_MOOD['raid:mate'] = { ask: 'wary', why: 'noticing', yes: 'pleased', no: 'afraid', poor: 'angry', gone: 'angry', beg: 'afraid', paid: 'sad', spared: 'pleased' };
LINE_MOOD['raid:boy'] = { ask: 'afraid', why: 'afraid', yes: 'noticing', no: 'afraid', poor: 'sad', let: 'noticing', beg: 'afraid' };
