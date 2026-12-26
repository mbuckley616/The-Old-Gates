// The jump-ins of the burned village (backlog 5.8; Session 3687; world/burned.js), handed to game/jumps.js as rows. They alone set the
// world's flag `burned`, on save rows of their own: the ordinary game never does. Day 1, whose weather is always clear.
import { S, setFlag, seen, clockHours } from './state.js';
import { setStage } from './quests.js';

const home = (hour) => () => { S.w.day = 1; S.w.hour = hour; setStage('out_of_dark', 100); for (const id of ['bram', 'edna', 'oswin', 'mira', 'finn', 'barnaby', 'nessa']) { S.c.met[id] = true; seen('people', id, clockHours()); } setFlag('burned'); };
/* `cityward`: the character of one who has been to the city (game/jumps.js) */
export const burnedJumps = (cityward) => ({
  burned: { name: 'Coming home to a burned village', what: 'A test: the first village, Ashenmoor, on the morning after it burned, at the end of the first act. You are on the road home from the capital, above it. Walk down into it. Nobody speaks and there is nothing to fight yet.', hour: 7,
    say: 'The road home. Walk down into the village.', at: [-166, 153.4, -Math.PI / 2 - 0.04], setup: home(7) },
  'burned-square': { name: 'The burned village’s square', what: 'A test: the square of Ashenmoor on the morning after it burned, with the well, the market’s stalls and the inn round you. The middle is kept clear for a fight that comes later. The oratory, up the road to the west, can be gone into.', hour: 7.2,
    say: 'The square. Look round it.', at: [-41, 145.5, Math.PI], setup: home(7.2) },
  'burned-night': { name: 'The burned village by night', what: 'A test: the same village after dark, when the embers in its beams and the last three fires are what lights it. One window is lit.', hour: 22.4,
    say: 'The square, after dark.', at: [-49, 146, -2.7], setup: home(22.4) },
  /* the Faolchú in it, where his text has the fight (backlog 5.7; Session 3690; actors/faolchu-square.js) */
  'burned-wolf': { name: 'Something in the burned village', what: 'A test: the end of the first act. The morning after the village burned, on the road above it, and something is moving down there. Walk in and look toward the inn as you come between the houses. The Faolchú comes when you reach the square, over the fallen gable: the first great fight, in three parts. Get behind the gable or the burnt stalls when it throws fire. Then stay a while after it is dead.', hour: 7,
    say: 'Walk down into the village. Something is there.', at: [-150, 153.6, -Math.PI / 2 - 0.04], setup() { cityward(); home(7)(); setFlag('faolchu'); } },
  'burned-wolf-fire': { name: 'The burned village: its fire', what: 'The same fight from its last part. You are in the square and it comes in three seconds, over the fallen gable ahead of you. It leaps again and again, tears with both arms, and throws fire up out of its back. What has fallen in the square stops the fire: stand close behind it. When the seam on its back hangs open, strike.', hour: 7,
    say: 'It comes over the fallen gable. Hide from its fire; strike when its back hangs open.', at: [-41, 149, Math.PI - 0.15], setup() { cityward(); home(7)(); setFlag('faolchu'); setFlag('faolchu_fire'); } },
});
