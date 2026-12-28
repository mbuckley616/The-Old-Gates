// The jump-ins of Hearthwick's people (Session 3901; world/wat.js, world/oda.js): the stable before you have said anything, and the town a week after each answer.
// `kit` is what game/jumps.js hands over. Nothing here is asked of the player's own save.
import { S } from './state.js';
import { setStage } from './quests.js';
import { sit } from './sitters.js';
import { turnNow } from './wick.js';

export const wickJumps = ({ seasoned, facing }) => {
  /* told on the first day, and it is a week and a day since */
  const after = (said) => { seasoned(); S.w.day = 9; S.w.wick = { said, day: 1, hour: 10, north: false }; sit('wat:asked'); setStage('till_theyre_back', 100); turnNow(); };
  return {
    'wick-stable': { name: 'Hearthwick: Wat and the nine horses', what: 'The inn’s yard at Hearthwick in the morning. Every stall has a horse in it, three more stand in the shut paddock behind you, and most were left by riders who have not come back. Wat, the stablemaster, goes down the row with a bucket. Talk to him: he asks you what to do with them, and your answer cannot be taken back. The mill’s wheel is broken.', hour: 9.2, zone: 'deepwood',
      say: 'Talk to Wat, in the stable. Oda keeps the inn, across the yard.', at: facing(361.4, 363.4, 366.2, 362), setup() { seasoned(); S.w.day = 1; } },
    'wick-sold': { name: 'Hearthwick a week after: sold', what: 'You told Wat to sell. The mill’s wheel, before you, has new boards on it and turns. Up in the town, in the yard behind the inn, six stalls are swept and empty, the paddock’s gate stands open, and the trader by the road sells bread for next to nothing.', hour: 10.2, zone: 'deepwood',
      say: 'Look at the wheel, then find Wat in the stable behind the inn.', at: facing(288, 411, 291.4, 424), setup() { after('sell'); } },
    'wick-kept': { name: 'Hearthwick a week after: kept', what: 'You told Wat to keep them. The nine horses are all still there and eating; his own old grey is gone from the rail and its collar hangs on the nail. The mill’s wheel is still broken, and the trader by the road asks a great deal for bread.', hour: 10.2, zone: 'deepwood',
      say: 'Find Wat in the stable. Then look at the mill, down the lane by the brook.', at: facing(352.2, 361.2, 348.6, 360.4), setup() { after('keep'); } },
  };
};
