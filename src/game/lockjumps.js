// Where the lock is tried (Session 3857; actors/lockon.js): three plain outlaws side by side on the troll's high ground, on this link alone. The great
// enemies with parts to choose are met on links of their own: `ice`, `leviathan-foot`, `leviathan-down`, `coast-wreck` and `sea-ice-arms`
import { GUESTS, KINDS } from '../actors/foes.js';
import { setFlag } from './state.js';

const man = (n, x, z, more) => ({ k: KINDS.bandit, flag: 'lock_three', row: () => ({ id: 'lock:' + n, kind: 'bandit', x, z, yaw: -Math.PI / 2, sight: 15, stay: true, ...more }) });
Object.assign(GUESTS, { 'lock:left': man('left', -876, 401, { weapon: 'axe' }), 'lock:middle': man('middle', -878, 392, { weapon: 'sword' }), 'lock:right': man('right', -876, 383, { weapon: 'sword', shield: true }) });

export const lockJumps = ({ facing, arrived, carry, hand }) => ({
  'lock-three': { name: 'Three at once, to change between', what: 'A test: three outlaws side by side, eighteen metres ahead, that have not seen you. Lock on with Tab or the middle mouse button. Then flick the mouse quickly to one side: the lock goes to the next one on that side. The key above Tab does the same, and a flick of the right stick on a pad. Walk nearer and they come. When one falls, the lock goes to the nearest of those still fighting.', hour: 9,
    say: 'Lock on with Tab. Then flick the mouse to one side.', at: facing(-858, 392, -878, 392), setup() { arrived(); carry('steel_sword', 'steel_shield', 'studded_coat'); hand(40, 28, 28, 28, 9, 50, 30); setFlag('lock_three'); } },
});
