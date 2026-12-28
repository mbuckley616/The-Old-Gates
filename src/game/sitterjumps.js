// The jump-ins of the four who sit by the old stones (Session 3830; game/sitters.js): each of them at their first words, and at each place where what
// you do or say turns it. `kit` is what game/jumps.js hands over. Nothing here is asked of the player's own save.
import { G } from './ctx.js';
import { S, setFlag, give, learn } from './state.js';
import { setStage } from './quests.js';
import { sit, told } from './sitters.js';

export const sitterJumps = ({ blooded, facing, cornered }) => {
/* beside Hodge at the ring fort (Session 3830; world/hodge.js): `how` far it has gone. The words are his to say, so what is set is what was done */
const BY_HODGE = facing(-903.4, -317.8, -905.24, -316.1);
const besideHodge = (how) => { blooded(); S.w.day = 1; setFlag('sitters', how === 'lying' ? 'lying' : true); for (let i = 0; i < 4; i++) S.w.dead['rath:' + i] = true; if (!how) return; sit('hodge:met'); setStage('post_is_late', 10); if (how === 'lying') return;
  if (how === 'run') { sit('hodge:woke'); learn('swift'); return; }
  setFlag('dorcas', 'had'); sit('hodge:woke'); sit('hodge:thanked'); learn('swift'); if (how === 'done') { sit('hodge:letter'); told('tower'); give('orla_letter', 1, true); setStage('post_is_late', 100); } };

return {
  hodge: { name: 'Hodge, by the old stone', what: 'The old ring fort under the west cliffs on a clear morning. Hodge, who carries the post on a giant hare, sits against the stone behind the round house with one boot on, and the hare is loose outside with the letters on her saddle. Speak to him, and say you will catch her. His house is outside the fence on the east.', hour: 10,
    say: 'Speak to the man against the stone.', at: BY_HODGE, setup() { besideHodge(); } },
  'hodge-rein': { name: 'The hare cornered for Hodge', what: 'The end of the chase, with Hodge waiting. The hare is cornered against the old stone. Take her rein, or touch the stone first and run her down: either way he comes to her, and talks to you.', hour: 10.5,
    say: 'Take the rein.', at: cornered /* where the chase's own link stands you, or she is not held */, setup() { besideHodge('lying'); } },
  'hodge-run': { name: 'Run her down, and ride her back', what: 'You touched the stone a moment ago and have the wind’s run. The noise has frightened Hodge’s hare out of the fort. Hold sprint and run after her until she stops, climb up on her, and ride her back to him.', hour: 10.6,
    say: 'She is off! Hold sprint and run her down. Then get on her and ride her back to Hodge.', at: facing(-902.9, -314.4, -904, -319), setup() { besideHodge('run'); }, open() { if (G.sitters && G.sitters.bolt) G.sitters.bolt(); } },
  'hodge-after': { name: 'Hodge has the post again', what: 'The hare is caught and the stone has woken. Hodge stands by it with a strap in his hand. Speak to him: he marks another stone on your map, and gives you a letter to carry.', hour: 11,
    say: 'Speak to Hodge.', at: BY_HODGE, setup() { besideHodge('woke'); } },
  'hodge-borrow': { name: 'Borrow Hodge’s hare', what: 'Hodge’s house by day, with his errand done. Dorcas is at her grass beside the fire. Ride her anywhere in the valley, get down and walk away, and watch her go home by herself.', hour: 10.5,
    say: 'Walk up to the hare and ride her. Get down anywhere and walk off: she goes home.', at: facing(-795.2, -312.6, -798.6, -314.8), setup() { besideHodge('done'); } },
  'hodge-camp': { name: 'Hodge’s house', what: 'Hodge’s house outside the ring fort in the evening, with the errand done: the house he has built against the old wall, the hare’s stall beside it, his fire, and the rack for the post. You can go in.', hour: 18.6,
    say: 'Go in at the door, look round, and speak to Hodge.', at: facing(-795.5, -309.4, -804, -311.8), setup() { besideHodge('done'); } },
};
};
