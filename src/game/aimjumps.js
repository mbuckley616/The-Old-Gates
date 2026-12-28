// Where a staff's and a wand's aim is tried (Session 3896): the practice field of world/aimfield.js, on this link alone
import { AIM } from '../world/aimfield.js';
import { setFlag, equip } from './state.js';

export const aimJumps = ({ facing, arrived, carry, hand }) => ({
  'aim-magic': { name: 'A staff and a wand, aimed', what: 'A test: a field with five painted targets, the nearest six metres off and the furthest forty-six, a staff in your hands and a wand and a bow in your pack. Every shot goes where the small ring in the middle of the screen is. Behind the tall wall on the right stands an outlaw you cannot lock on to until you can see him; over the low wall on the left another shows his head, and him you can.', hour: 9.5,
    say: 'Aim with the ring in the middle and attack.', at: facing(...AIM.from, AIM.butts[1][0], AIM.butts[1][1]), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 30); carry('iron_wand', 'hunting_bow', 'iron_staff'); equip('iron_staff'); setFlag('aim_field'); } },
});
