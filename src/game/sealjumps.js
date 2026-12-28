// The seal at the end of the Wind gate, by a link (Sessions 3913 and 3932; game/sealmoment.js), handed to game/jumps.js as rows
import { S, give } from './state.js';
import { G } from './ctx.js';
import { setGate } from './sealgates.js';

export const sealJumps = ({ keeperDown }) => {
  const down = () => { keeperDown(); S.c.spell = null; give('ember', 1, true); }, begin = (how) => () => { G.sealAsked = { how, w: S.w }; };   /* (taken up by game/sealmoment.js once it is there: a player's comes after the first frame) */
  /* the seal answered, and he not yet heard: what the gate gave is given too, once there is something to give it */
  const after = (how) => ({ setup() { down(); setGate('gaoth', how); }, open() { if (G.gateGives) G.gateGives('gaoth', how); } });
  const HIM = [0.25, -247.4, Math.PI];
  return {
    'gate-seal': { name: 'The Wind gate: the seal', what: 'A test: the end of the Wind gate, its boss dead. Walk up to the great seal. Two things can be done there, each by holding a key down: E mends it, F tears its light out for yourself. Let go early and nothing has happened; hold on and it is done, and what follows lasts half a minute. Then somebody is standing there. Talk to him. Once he has gone, the other choice is there for you at the seal.', say: 'Walk up to the seal. Hold E, or hold F.', zone: 'gate', at: [0, -213, 0], setup: down },
    'gate-seal-mend': { name: 'The Wind gate: the seal mended', what: 'A test: the moment the Wind gate gives you its power, from its first second, after mending its seal. About half a minute; then you are yourself again, and somebody is there.', zone: 'gate', at: [0, -253.1, 0], setup: down, open: begin('mend') },
    'gate-seal-take': { name: 'The Wind gate: the seal’s light taken', what: 'A test: the same moment, after tearing the light out of the seal instead. It is not the same, from its first second. Then somebody is there.', zone: 'gate', at: [0.6, -253.5, 0], setup: down, open: begin('take') },
    'gate-varek-mend': { name: 'The Wind gate: the stranger, after mending', what: 'A test: straight to the man who is there once you have mended the seal. Talk to him, walk past him, or swing at him.', say: 'Talk to the man.', zone: 'gate', at: HIM, ...after('mend') },
    'gate-varek-take': { name: 'The Wind gate: the stranger, after taking', what: 'A test: straight to the man who is there once you have torn the light out of the seal. Talk to him, walk past him, or swing at him.', say: 'Talk to the man.', zone: 'gate', at: HIM, ...after('take') },
  };
};
