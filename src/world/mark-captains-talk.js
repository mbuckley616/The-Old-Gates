/* What the Mark's captains say in the ring of shields (Session 4103). Drafts, all of it, and Michael's to change. What you must act on is said whole every time: who takes the token, where she is, and what you
   show it to on the way (his note, 28 Dec 2026: a line that must be acted on says who and what in its own words) */
import { TALK } from '../game/quests.js';

/* who is speaking (`f`), and of what: 'won' you beat them; 'lost' they beat you; 'after' and 'tomorrow' later that day; 'idle' */
export const SAY = { f: null, how: 'idle' };
const who = () => (SAY.f ? SAY.f.row.who : 'osk');
const WON = {
  osk: 'Ow. All right. All right! You win.\n\nDon’t tell Inga I fell over.',
  inga: 'You went round me. Nobody goes round me. They all stand there and hit the shield, poor things.\n\nWell. That’s fair.',
  hakon: 'Too close. You got too close. I’ve asked them for a shorter spear and they laugh.',
  ketil: 'You stood on my axe. That’s not fighting, that’s housekeeping.\n\nI’d have done the same. Well done.',
  svala: 'You turned round. How did you know to turn round? Did somebody tell you?\n\nIt was the breaker. It’s always the breaker.',
  eirik: 'Hm. You waited.\n\nForty years I’ve stood here, and I could count them on one hand. The ones who waited.',
  gunnar: 'Ha! It stuck, didn’t it? It always sticks. I like it too much to stop.\n\nYou’ve beaten me, and nine men saw it.',
};
const LOST = {
  osk: 'Stay down a bit. I did that my first time as well.\n\nI won’t fight you again today. You’d be slow, and I’d feel bad. Whoever’s here tomorrow will.',
  inga: 'No, stay there. Get your breath. You’re not hurt, you’re only flat.\n\nThat’s enough for today. Come back tomorrow, before four.',
  hakon: 'There. Mind the point as you get up.\n\nNobody fights twice in a day here. Come back tomorrow, before four.',
  ketil: 'And down. Mind that axe, it’s right by your foot. No, the other foot.\n\nThat’s you done for today. Come back tomorrow, before four.',
  svala: 'Behind you! I’m always behind you. Are you all right? I didn’t mean the last one so hard.\n\nNobody fights twice in a day. Come back tomorrow, before four.',
  eirik: 'You swing too soon. Everybody does.\n\nGo home. Sit still for an hour. Then come back tomorrow, before four.',
  gunnar: 'Down! Good. That’s where most people finish.\n\nGo and eat something. Come back tomorrow, before four, and one of us will be here.',
};
const TOKEN = 'This is my token. It’s good for one shard of adamant, and one thing made out of it.\n\nTake it to the iron mine. Show it to our man at the weight, and he’ll let you drop it. One bit breaks off. Take that to the breaker, at the bench up top, and she’ll tell you the rest.';
TALK.mark_captain = { get name() { return SAY.f ? SAY.f.name.split(',')[0] : 'The captain'; }, title: 'Captain of the Ring', root: () => SAY.how, nodes: {
  won: [() => WON[who()] || WON.osk, [['What do I get?', 'token'], ['Good fight.', 'token']]],
  token: [TOKEN, [['Where is the iron mine?', 'where'], ['Thank you.', null]]],
  where: ['A long way, south and then west. Go down through the city and take the road west along the coast. There’s a big wheel turning over it, so you can’t miss it. You go down in the cage.', [['Thank you.', null]]],
  lost: [() => LOST[who()] || LOST.osk, [['Tomorrow, then.', null]]],
  tomorrow: ['Not today. Nobody fights twice in a day. Come back tomorrow, between nine and four.', [['Tomorrow, then.', null]]],
  after: ['You’ve had me once today. Go and see our man at the weight, in the iron mine. Show him the token.', [['Tell me again what it’s for.', 'token'], ['I will.', null]]],
  idle: ['Nine till four, one of us stands here. Walk in, and you’ve said yes.', [['All right.', null]]],
} };
