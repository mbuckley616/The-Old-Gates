// The jump-ins of the burned village (backlog 5.8; Session 3687; world/burned.js), handed to game/jumps.js as rows. They alone set the
// world's flag `burned`, on save rows of their own: the ordinary game never does. Day 1, whose weather is always clear.
import { S, setFlag, seen, clockHours } from './state.js';
import { setStage } from './quests.js';

const home = (hour) => () => { S.w.day = 1; S.w.hour = hour; setStage('out_of_dark', 100); for (const id of ['bram', 'edna', 'oswin', 'mira', 'finn', 'barnaby', 'nessa']) { S.c.met[id] = true; seen('people', id, clockHours()); } setFlag('burned'); };
export const burnedJumps = () => ({
  burned: { name: 'Coming home to a burned village', what: 'A test: the first village, Ashenmoor, on the morning after it burned, at the end of the first act. You are on the road home from the capital, above it. Walk down into it. Nobody speaks and there is nothing to fight yet.', hour: 7.5,
    say: 'The road home. Walk down into the village.', at: [-166, 153.4, -Math.PI / 2 - 0.04], setup: home(7.5) },
  'burned-square': { name: 'The burned village’s square', what: 'A test: the square of Ashenmoor on the morning after it burned, with the well, the market’s stalls and the inn round you. The middle is kept clear for a fight that comes later. The oratory, up the road to the west, can be gone into.', hour: 8.2,
    say: 'The square. Look round it.', at: [-41, 145.5, Math.PI], setup: home(8.2) },
  'burned-night': { name: 'The burned village by night', what: 'A test: the same village after dark, when the embers in its beams and the last three fires are what lights it. One window is lit.', hour: 22.4,
    say: 'The square, after dark.', at: [-49, 146, -2.7], setup: home(22.4) },
});
