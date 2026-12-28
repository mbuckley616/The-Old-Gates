// What is said from the gate under the lake to Lord Caldric's charge (Session 3930; game/act-two.js is the rule). Michael's words are
// docs/quest_writing.md's, "Caldric Safehouse grant scene", as they stand there but for the Herald's name, which is Thurstan now. A line
// marked DRAFT is new and his to mend: there are six.
// A node is [words, answers, what coming to it does, what is seen and not said]; an answer is [label, to, when, does] (game/act-one-talk.js).
import { stage } from './quests.js';
import { Two, UNDER } from './act-two.js';

const at = () => stage(UNDER), bye = ['Farewell.', null];

/* Captain Brynn, once her order is done */
/* what follows her thanks for the floor cleared: the gate under it, or, for one who has been to that already, where she is to send you */
export const next = () => (at() === 20 ? 'relay' : 'below');
export const brynnRoot = () => (at() >= 30 ? 'relay' : at() === 20 ? 'back' : 'below');
export const BRYNN = {
  below: [/* DRAFT 1 */ 'There’s a gate under the lake, below the floor you cleared. The surveyors won’t go near it, and I don’t blame them. Something lives in the last pool. I can’t order you down there. I’m telling you it’s there.', [['I’ll go down.', null], bye]],
  back: [/* DRAFT 2 */ 'There you are. I’ve had a man out looking for you since the bells went.', [['You called for me?', 'relay']]],
  relay: ['Lord Caldric wishes to see you. Now would be appropriate. Through the gatehouse, across the courtyard, the door at the back. The guards will not stop you — you are listed.', [bye], () => Two.called()],
};

const HOUSE = 'There is a house in the south-west of the town, near the chapel. Modest. Burgundy door, you cannot mistake it. It belonged to a sworn man of mine who fell at the Vault of the Tide. His widow has been at the capital for two years and has, with my help, been re-housed. The deed has been transferred to your name. The key is in the lock; the lock answers to no other key in this town.\n\nThis is not lodging. This is yours. There is a bed in it, and a chest, and the chest is the only one in the Reach that I will guarantee against my own household. Use it.';
const scholarly = [['What other things?', 'other'], ['I understand.', 'yes']], how = ['How do I cross the sea?', 'sea'], go = ['And the rest of it?', 'matter'];
export const CALDRIC = { root: () => (at() === 30 ? 'come' : 'after'), nodes: {
  come: ['You are the one Thurstan signed for. Sit, if you want. Stand if you prefer. I will not keep you long.\n\nI have read the rubbing. I have read the Mark — Thurstan’s transcription of what he is willing to commit to paper, which is not all of it. I have read his commission, which I countersigned in the small hours of yesterday because he came to me in the small hours of yesterday. He does not do that often.', [['I am listening.', 'question']]],
  question: ['There is a question I do not yet have an answer to. There is a man who has been doing this work for two centuries, and whatever he is doing matters more than anything else this office has dealt with in my lifetime. I cannot send a regiment after him. I cannot send a herald. I have sent a young scholar who would not have come back, and I have sent two soldiers who did not come back. I am, at present, sending you.', [['Sending me where?', 'where']]],
  where: [/* DRAFT 3 */ 'There were six great gates. Thurstan has that from his rolls, and I have it from Thurstan. You have stood in two. I have had this island walked from end to end, twice, and there is not a third on it.', [['Then the others are over the sea.', 'four']]],
  four: [/* DRAFT 4 */ 'Four of them. Go to each. See what has been cut there, and how lately, and whether he is still at it. Then come back and tell me. A report is worth more to me than a body. I have had the other.', [how, go]],
  sea: [/* DRAFT 5 */ 'In a ship. I have none to give you. Thurstan believes he has found one in his rolls, which is like him. See him when we are done.', [go]],
  matter: ['Thurstan frames this as a scholarly matter. It is a scholarly matter. It is also other things.', scholarly],
  other: ['It is a question of who acts when nothing official can act. The capital has not answered three ravens. Thurstan writes letters that do not move policy. You are not a soldier and not a scholar and not under the academies’ jurisdiction. That is — usefully — what you are. I am being plain because I respect you enough to be plain. Now, here.', [['(You wait.)', 'house']]],
  yes: ['Yes. I think you do. Now, here.', [['(You wait.)', 'house']]],
  house: [HOUSE, [['My thanks, Lord Caldric.', 'thanks', null, () => Two.charged()]]],
  thanks: ['Thank Thurstan. He is the reason I am giving you a house instead of a contract. I prefer contracts. He persuaded me you respond better to trust. We will see if he is right. Go. Brynn will not detain you on your way out.', [bye]],
  after: [/* DRAFT 6 */ 'You have four gates to see. I would rather hear about one of them than be asked about it.', [bye]],
} };
/* the ones who have something to say (world/act-two-people.js) */
export const lordSpeaks = () => at() >= 30;
