/* How a region's guards take you the first time one of them speaks to you (Session 4102; his C on #3673: "man or woman, and one of three peoples"; canon 2.2: "NPCs greet, price, insult and trust by it").
   One line a people a region, said once by whichever guard is asked first, and after that what he always said. ALL OF THEM ARE DRAFTS, his to approve: docs/story/the-peoples-lines.md holds them as he will read
   them. None is about a body: what is joked of is weather, work and trade. `{mark}` is Markman or Markwoman, as you are.
   It is said by game/askway.js; what has been said is `S.c.seen.hail[region]`, the character's own. */
import { S, PEOPLES, clockHours, lookOf, seen } from './state.js';

export const HAIL = {
  vale: {
    gate: 'You’re from round here. Good. Then I needn’t tell you about the mud.',
    mark: 'You’ve come from the Mark. It never gets colder than this here. People will still complain to you about it.',
    coast: 'You’ve come from Aurenne. Somebody in the village will try to sell you a blanket. Buy it.',
  },
  deepwood: {
    gate: 'You’re a Gatelander. So you know about staying on the road, and you’ll leave it anyway.',
    mark: 'You’re from the Mark? You’ll like it here. It’s all timber, and nobody’s cut it yet.',
    coast: 'You’re from Aurenne. The sea’s a long way off. I say it now because they all ask.',
  },
  ironhaven: {
    gate: 'You’re up from the farms, then. The city’s the same as anywhere. People just walk faster.',
    mark: 'A {mark}. I’m supposed to ask how many of you there are. One? One is fine.',
    coast: 'You’re from Aurenne. If it’s about our prices, the whole of Aurenne has already told me.',
  },
  coast: {
    gate: 'You’re a Gatelander. Welcome. Please don’t dig anything up.',
    mark: 'A {mark}. Welcome. We have counted the boats in the harbour, and we will count them again tonight.',
    coast: 'You’re from Aurenne! At last, somebody who will haggle properly. Welcome.',
  },
  mark: {
    gate: 'A Gatelander, up here. Come in, and shut the gate after you. That’s all we ask.',
    mark: 'You’re home, then. There’s a fire on every terrace. Go and stand at one before you do anything else.',
    coast: 'You’re from Aurenne. If you see your furniture in the alehouse, it was a long time ago.',
  },
};
/* the line for you there, the first time only; or nothing */
export function hail(region = '') {
  const t = HAIL[region]; if (!t || region in S.c.seen.hail) return '';
  seen('hail', region, clockHours()); const l = lookOf(S.c.look), P = PEOPLES[l.people]; return t[l.people].replace('{mark}', P.name[l.sex === 'woman' ? 1 : 0]);
}
