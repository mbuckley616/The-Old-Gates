// What the man at the toll says (Session 3899; world/roadside-toll.js has the man, his pole and his box). He is nobody's officer: a goose-boy grown up, in a coat his mother
// made, with a pot on his head. The joke is on him in every line of it and never on the Crown, whose road it is (docs/lore_canon.md) and who would not think of a toll here.
// Every line is a draft for Michael, and none is over twenty words. The whole list, by speaker, is in docs/devlog/3899.md.
//   T.is(key), T.set(key, v)      the flags 'rs:toll:<key>'
//   T.how(k)                      how it ended: paid, kept, partner, friend, thief, caught, refused, owes, drawn. What he greets you by the next day
//   T.act(k)                      what he is seen to do when the talk is over: 'open' his pole, 'run'; and at once: 'clink' a coin into the box, 'halves', 'look'
import { S, earn, pay } from './state.js';
import { LINE_MOOD } from './talkmood.js';

export const TOLL = { price: 1, share: 5, heap: 16 };
const can = (n) => S.c.gold >= n;
export function tollTalk(T) {
  const paid = (how) => () => { if (!pay(TOLL.price)) return; T.act('clink'); T.act('open'); T.how(how); };
  const gold = ['Here is your gold. (1 gold)', 'pay', () => can(1), paid('paid')], poor = ['I have no gold.', 'poor', () => !can(1)], who = ['Who are you, exactly?', 'who'], no = ['I will not pay.', 'refuse'];
  const heap = () => !T.is('coins'), today = () => T.is('day') === S.w.day;
  const next = { paid: 'n_paid', kept: 'n_kept', partner: 'n_partner', friend: 'n_friend', thief: 'n_thief', caught: 'n_caught', refused: 'n_refused', owes: 'n_owes', drawn: 'n_drawn' };
  return { ends: true /* his last word is the last (Talk, game/quests.js; Session 4165) */,
    name: 'The Toll Officer', title: 'Of the Crown, he says',
    root: () => { const h = T.is('how'); if (!h) return T.is('met') ? 'still' : 'halt'; if (!today() && T.is('hello') !== S.w.day) return next[h] || 'again'; return h === 'refused' ? 'sulk' : h === 'paid' || h === 'owes' ? 'again' : 'quiet'; },
    nodes: {
      halt: ['Halt, in the name of the Crown! This road costs one gold.', [gold, poor, who, no], () => { T.set('met'); T.set('day', S.w.day); }, 'He steps into the road with his hand up. His helmet is a cooking pot.'],
      still: ['It is still one gold. I have been here all day and it has not gone down.', [gold, poor, who, no]],
      /* paid, and no more said */
      pay: ['The Crown thanks you. Mind the pole. It is only resting.', [['Good day, officer.', null]], null, 'Your gold goes in at the slot. Something clinks in the grass behind the box.'],
      poor: ['None at all? That is no good. Here.', [['Then here is your gold. (1 gold)', 'back', null, () => { pay(1); T.act('clink'); T.act('open'); T.how('paid'); }], ['Thank you. Good day.', 'kept_it', null, () => { T.act('open'); T.how('owes'); }]], () => { earn(1); }, 'He looks both ways along the road, and puts a gold piece in your hand.'],
      back: ['There. That is a toll. I knew you had it in you.', [['So did you.', null]]],
      kept_it: ['No. No, that was for giving back. That is how a toll goes.', [['Farewell.', null]]],
      /* asked: four steps, and he is worse at each */
      who: ['I am Serjeant Captain of the Crown’s Toll. It is two ranks. I was very good.', [['The Crown wears red. Your sash is green.', 'sash'], gold, ['Good day to you, Serjeant Captain.', 'refuse']]],
      sash: ['It was red when I started. There has been a great deal of weather.', [['And the helmet?', 'pot'], gold]],
      pot: ['It is the Crown’s own pattern. The handle is for hanging it up after a battle.', [['Is that soup?', 'soup'], gold], null, 'Something runs out from under the rim, and down his nose.'],
      soup: ['No. … Leek. Yes. That is soup.', [['You are no soldier.', 'fold'], ['I saw nothing. Carry on, Serjeant Captain.', 'keep']], null, 'He wipes it off, looks at it, and tastes it.'],
      keep: ['You are a good sort. Go through, and tell nobody. Salute me, if you like.', [['Salute him.', null], ['Farewell.', null]], () => { T.act('open'); T.how('kept'); }],
      fold: ['No. Perkin. My mother made the coat. The toll was my own idea. I was proud of it.', [['What have you made by it?', 'made'], ['Your secret is safe with me.', 'keep'], ['Go home, Perkin.', 'home']], () => { T.set('perkin'); }, 'He takes his hand down. Without it up he is a good deal shorter.'],
      home: ['I think I hear my mother.', [['Farewell.', null]], () => { T.how('caught'); T.act('run'); }, 'He looks up the road, and then down it.'],
      made: ['There must be a hundred in there. Half a share is yours for five.', [['Half a share, then. (5 gold)', 'partner', () => can(TOLL.share), () => { pay(TOLL.share); T.act('clink'); T.act('open'); T.how('partner'); }], ['That box has no back.', () => (heap() ? 'grass' : 'gone')], ['Go home, Perkin.', 'home']], null, 'He pulls himself up, and pats the box.'],
      partner: ['Then you own the left half of the road. People mostly walk on the right.', [['Farewell, partner.', null]]],
      grass: ['I have been rich since spring. You might have said.', [['I am saying now.', 'half']], () => { T.act('look'); }, 'He looks in at the slot, and sees grass. He looks behind the box for some time.'],
      half: ['Half is yours, for looking. Do not tell the Crown.', [['Farewell, Perkin.', null]], () => { T.act('halves'); T.act('open'); T.how('friend'); }, 'He counts it out on the lid. He counts it again, and it is still a lot.'],
      gone: ['Gone. Who robs a toll? What sort of a person?', [[`I do. Here it is back. (${TOLL.heap} gold)`, 'gave', () => can(TOLL.heap), () => { pay(TOLL.heap); T.act('gave'); }], ['I could not say.', 'thief']], () => { T.act('look'); }, 'He looks behind the box, at the flat grass. Then he looks at your purse.'],
      gave: ['You robbed me and came back. That is worse. Thank you.', [['Farewell, Perkin.', null]], () => { T.act('open'); T.how('friend'); }],
      thief: ['No. Well. Keep your eyes open. He may still be near.', [['I will.', null]], () => { T.act('open'); T.how('thief'); }],
      refuse: ['You cannot. Nobody ever has. Wait, let me think what happens now.', [['Take your time.', 'round'], gold]],
      round: ['You go round by the field, I suppose. But I will shout.', [['Shout, then.', null]], () => { T.how('refused'); }, 'He looks at the pole. He looks at the field, which has no pole in it.'],
      /* the same day, after */
      again: ['Move along. That is what we say. Move along.', [['Moving along.', null]]],
      quiet: ['Nothing to see here but a soldier.', [['Farewell.', null]], null, 'He looks very hard at the sky.'],
      sulk: ['I am not speaking to you. I am only shouting.', [gold, ['Farewell.', null]]],
      /* and the next: by what you did. `hello`: once a day */
      n_paid: ['My best customer! And my only one. Go through, and bring a friend.', [['I will ask about.', null]], hello],
      n_kept: ['All is well on the Crown’s road. Both of us are on watch.', [['Salute him.', null]], hello, 'He salutes you, with the wrong hand.'],
      n_partner: ['Partner! Your half made two gold. I took one of them for the toll.', [['That seems fair.', null]], () => { hello(); if (!T.is('share')) { T.set('share'); earn(1); } }, 'He puts one gold piece in your hand, and shuts your fingers on it.'],
      n_friend: ['I nailed a back on it. I had to get the board from somewhere.', [['From the front.', null]], hello, 'He drops a coin in at the slot. It falls out on his foot.'],
      n_thief: ['Stand back! There is a thief on this road. I sleep with the box now.', [['Any word of him?', 'word'], ['Farewell.', null]], hello, 'He has the box by both sides, and will not let go of it.'],
      word: ['He is about your height. That is all I have.', [['I will look out.', null]]],
      n_caught: ['I am a changed man. This is a bridge toll now. Do you see a bridge? Then it is free.', [['Good day, Perkin.', null]], hello],
      n_refused: ['I have thought what happens. You pay two. … You will not, will you.', [['I will pay one. (1 gold)', 'pay', () => can(1), paid('paid')], ['No.', 'n_no']], hello],
      n_no: ['No. Round by the field, then. It is a nice field.', [['Farewell.', null]]],
      n_owes: ['You have had my gold all night. Is it well?', [['Here it is back. (1 gold)', 'n_back', () => can(1), paid('paid')], ['It is very well.', 'kept_it']], hello],
      n_back: ['You are the most honest thief I know.', [['Farewell.', null]]],
      n_drawn: ['Free for you. It was always going to be free for you.', [['Your hands can come down.', 'down']], hello, 'His hands are up before you have stopped.'],
      down: ['They like it up there.', [['Farewell.', null]]],
    },
  };
  function hello() { T.set('hello', S.w.day); }
}
LINE_MOOD.toll = { halt: 'angry', still: 'tired', pay: 'pleased', poor: 'noticing', back: 'pleased', kept_it: 'wary', who: 'pleased', sash: 'wary', pot: 'wary', soup: 'afraid', keep: 'pleased', fold: 'sad', home: 'afraid', made: 'pleased', partner: 'pleased', grass: 'sad', half: 'amused', gone: 'angry', gave: 'noticing', thief: 'wary', refuse: 'noticing', round: 'sad', again: 'calm', quiet: 'wary', sulk: 'angry', n_paid: 'pleased', n_kept: 'amused', n_partner: 'pleased', n_friend: 'sad', n_thief: 'wary', word: 'noticing', n_caught: 'calm', n_refused: 'tired', n_no: 'sad', n_owes: 'noticing', n_back: 'pleased', n_drawn: 'afraid', down: 'afraid' };
