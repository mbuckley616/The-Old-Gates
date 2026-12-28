// Where the seal is tried (Session 3913; game/sealmoment.js), handed to game/jumps.js as rows. They alone set the world's flag `gate_seal`: the ordinary game never does
import { S, setFlag, give } from './state.js';
import { G } from './ctx.js';

export const sealJumps = ({ keeperDown }) => {
  const down = () => { keeperDown(); setFlag('gate_seal'); S.c.spell = null; give('ember', 1, true); }, begin = (how) => () => { G.sealAsked = { how, w: S.w }; };   /* (taken up by game/sealmoment.js once it is there: a player's comes after the first frame) */
  return {
    'gate-seal': { name: 'The Wind gate: the seal', what: 'A test: the end of the Wind gate, its boss dead. The old ring of marks is gone and a great seal stands in its place. Walk up to it. Two things can be done there, each by holding a key down: hold E, or hold F. Let go early and nothing has happened; hold on and it is done, and what follows lasts half a minute. Afterwards, F down the hall. Walk back to the seal and the other choice is still there.', say: 'Walk up to the seal. Hold E, or hold F.', zone: 'gate', at: [0, -213, 0], setup: down },
    'gate-seal-mend': { name: 'The Wind gate: the seal mended', what: 'A test: the moment the Wind gate gives you its power, from its first second, after drawing the dark stone out of the seal. About half a minute; then you are yourself again, with the power in your hand. Press F down the hall.', zone: 'gate', at: [0, -253.1, 0], setup: down, open: begin('mend') },
    'gate-seal-take': { name: 'The Wind gate: the seal’s light taken', what: 'A test: the same moment, after drawing the light out of the seal instead. The first part is the same, and the end is not. Then press F down the hall.', zone: 'gate', at: [0.6, -253.5, 0], setup: down, open: begin('take') },
  };
};
