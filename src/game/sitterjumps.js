// The jump-ins of the four who sit by the old stones (Session 3830; game/sitters.js): each of them at their first words, and at each place where what
// you do or say turns it. `kit` is what game/jumps.js hands over. Nothing here is asked of the player's own save.
import { S, setFlag, give, learn } from './state.js';
import { setStage } from './quests.js';
import { sit, told } from './sitters.js';

export const sitterJumps = ({ blooded, facing, cornered }) => {
/* beside Hodge at the ring fort (Session 3830; world/hodge.js): `how` far it has gone. The words are his to say, so what is set is what was done */
const BY_HODGE = facing(-903.4, -317.8, -905.24, -316.1);
const besideHodge = (how) => { blooded(); S.w.day = 1; setFlag('sitters', how === 'lying' ? 'lying' : true); for (let i = 0; i < 4; i++) S.w.dead['rath:' + i] = true; if (!how) return; sit('hodge:met'); setStage('post_is_late', 10); if (how === 'lying') return;
  setFlag('dorcas', 'had'); sit('hodge:woke'); sit('hodge:thanked'); learn('swift'); if (how === 'done') { sit('hodge:letter'); told('tower'); give('orla_letter', 1, true); setStage('post_is_late', 100); } };

return {
  hodge: { name: 'Hodge, by the old stone', what: 'The old ring fort under the west cliffs on a clear morning. Hodge, who carries the post on a giant hare, sits against the stone behind the round house with one boot on, and the hare is loose outside with the letters on her saddle. Speak to him, and say you will catch her. His camp is outside the fence on the east.', hour: 10,
    say: 'Speak to the man against the stone.', at: BY_HODGE, setup() { besideHodge(); } },
  'hodge-rein': { name: 'The hare cornered for Hodge', what: 'The end of the chase, with Hodge waiting. The hare is cornered against the old stone. Take her rein, or touch the stone first and run her down: either way he comes to her, and talks to you.', hour: 10.5,
    say: 'Take the rein.', at: cornered /* where the chase's own link stands you, or she is not held */, setup() { besideHodge('lying'); } },
  'hodge-after': { name: 'Hodge has the post again', what: 'The hare is caught and the stone has woken. Hodge stands by it with a strap in his hand. Speak to him: he marks another stone on your map, and gives you a letter to carry.', hour: 11,
    say: 'Speak to Hodge.', at: BY_HODGE, setup() { besideHodge('woke'); } },
  'hodge-camp': { name: 'Hodge’s camp', what: 'The camp outside the ring fort in the evening, with the errand done: his tent, his fire, the rack for the post, and the hare at her grass.', hour: 18.6,
    say: 'Look round the camp, and speak to Hodge.', at: facing(-795.5, -309.4, -804, -311.8), setup() { besideHodge('done'); } },
};
};
