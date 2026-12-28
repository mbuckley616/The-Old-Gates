// The second act, from the first one's last page to Lord Caldric's charge (Session 3930): Captain Brynn has her order, the Vault's floor
// is cleared, the gate under the lake answers, and Lord Caldric sends you after the other four. Everything here is asked behind
// `acting()` (game/act-one.js, whose rule this keeps): a world begun before the act has none of it.
//
// THE PIECES. This file is the rule: the order's quest is the first act's own (`SPINE.order`), and this adds the one after it, `UNDER`.
// What is said is `act-two-talk.js`; Lord Caldric in his seat, his two guards and where the compass points are
// world/act-two-people.js; the house he gives is world/ironhaven-rooms-sworn.js, and whose it is a row of `LET` (game/lodging.js).
//
// WHERE IT ENDS. Charged (`UNDER` at 100), the next quest is The One Tag, `one_tag`, which is its own file's (Session 3931). It is begun
// here once the talk is over, and by `tick`, so that a save charged before that file was there has it the day it is.
import { G } from './ctx.js';
import { S, flag, setFlag, foundRest } from './state.js';
import { QUESTS, stage, setStage } from './quests.js';
import { SPINE, Steps, acting } from './act-one.js';

export const UNDER = 'gate_under_lake', GIVEN = 'sworn_house', WATER = 'water_answered', NEXT = 'one_tag';
const HERE = 'act_brynn', LORD = 'act_caldric';
/* the journal's: drafts, for Michael to mend */
const LOG = {
  under: 'The surveyors have their floor. Brynn says there is a gate under it, below the last of the water, and something living in front of that. She did not order me down. She told me it was there.',
  answered: 'The gate under the lake is open. I put my hand to it as I did at home, and it gave me what it had, and then the lake came in and carried me up. Every bell down there rang at once. Brynn will have heard them.',
  called: 'Lord Caldric wants to see me. I am on a list, Brynn says, and the guards will not stop me.',
  charged: 'Lord Caldric does not trust me, and says so, and has given me a house. There were six great gates. I have stood in two. He wants the other four looked at, and he wants to be told what I find: a report is worth more to him than a body.\n\nNone of the four is on this island. Thurstan is to find me a way over.',
};
QUESTS[UNDER] = { name: 'The Gate Under the Lake', story: true, stages: {
  10: { obj: 'Find the gate under the lake, below the floor of the Vault of the Tide', mark: 'act_under', log: LOG.under },
  20: { obj: 'Return to Captain Brynn', mark: HERE, log: LOG.answered },
  30: { obj: 'Speak with Lord Caldric in the Keep', mark: LORD, log: LOG.called },
  100: { log: LOG.charged } } };

const at = () => stage(UNDER), order = () => stage(SPINE.order);
export const answered = () => flag(WATER), charged = () => acting() && at() >= 100, summoned = () => acting() && at() === 30;
export const Two = {
  /* the first act is over and its last page shut: Brynn's order can be had, and the Vault's door opens with it */
  opens() { if (order() < 5) Steps.on(SPINE.order, 5); },
  /* her order done and paid for: the gate below it, or straight on, for one who has been there already */
  below() { if (order() < 100 || at()) return; setStage(UNDER, answered() ? 20 : 10); },
  called() { if (at() === 20) setStage(UNDER, 30); },
  /* his thanks given for the house: it is yours, and the four gates are to be gone to */
  charged() { if (at() !== 30) return; setFlag(GIVEN); foundRest('iron-sworn'); setStage(UNDER, 100); G.emit('note', 'Lord Caldric granted you the safehouse.', 'quest'); G.hud.trackDirty = true; G.emit('save'); },
  sail() { if (charged() && QUESTS[NEXT] && stage(NEXT) < 10) setStage(NEXT, 10); },
};
/* the tracker's line where no quest says it: only until The One Tag is in the game */
export const row = () => (charged() && !QUESTS[NEXT] ? { name: 'Four More Gates', obj: 'The other four are over the sea' } : null);
export function tick() {
  if (!acting() || !G.started || G.player.dead || G.talking || (G.Panels && G.Panels.current)) return;
  if (stage(SPINE.home) < 100 || !S.c.met.act_end) return;
  Two.opens(); if (order() >= 100) Two.below(); if (at() === 10 && answered()) setStage(UNDER, 20); Two.sail();
}
