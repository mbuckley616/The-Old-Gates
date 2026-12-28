// Redmouth's one rope and the job the lift makes of it (Sessions 3486 and 3524; world/redmouth.js draws what these say).
// The rope is taken from the wreck's hold and given once, to the big boat or to the lift. Given to the boat, the boat
// sails. Given to the lift it is a job (Michael, 24 Dec 2026: the lift is a reward for the climb to the old road, not a
// way round it): the lift's old line was cut at the top, the goatherd asks you to carry the new one up, you tie it on at
// the top station, come down, and she pays you; then the basket runs for good. Nothing here is drawn and nothing is
// said: these are the named changes, each made once, that a host could apply and send on.
//
//   the world's flags   `redmouth:rope`    the coil has been taken from the hold
//                       `redmouth`         'lift' or 'boat': what the rope was given to
//                       `redmouth:job`     'given' (it lies at the lift's foot), 'carried' (it is in your pack again, to
//                                          go up), 'held' (one end is tied at the top, and the other is to come down),
//                                          'fast' (made fast at the foot too: the lift works), 'done' (and she has paid)
//                       `redmouth:basket`  'foot' or 'top': where the basket stands, or is going
// Since Session 3535 (Michael, 24 Dec 2026: "I half expected the rope to be in my hand... and I could bring it back to
// the anchor point at the bottom") the line comes down in your hand. While the job is 'held' the coil in your pack IS
// the line in your hand: `inHand()`. It is let go if you die, rest or travel (`drop`), hangs at the top until you take it
// up again there (`takeUp`), and nothing is lost. Tying it off at the foot (`fasten`) is what makes the lift work; the
// goatherd's pay comes after, when you speak to her.
// A world whose rope went to the lift before there was a job (Session 3486's) has no `redmouth:job`: its lift runs, and
// the job is counted done. Session 3524's two states that are gone are read as what they have become: 'tied' as 'held'
// (the line hangs at the top to be taken up) and 'down' as 'fast'.
import { G } from './ctx.js';
import { give, take, count, flag, setFlag, earn } from './state.js';
import { errand } from './questmarks.js';

export const ROPE = 'redmouth_rope', FLAG = 'redmouth', TAKEN = 'redmouth:rope', JOB = 'redmouth:job';
/* what the hamlet pays: gold, and one thing of the goatherd's own make */
export const PAY = { gold: 60, thing: 'hide_gauntlets' };

export const BASKET = 'redmouth:basket';
const WAS = { tied: 'held', down: 'fast' };
/* where the lift's job stands: null while the rope has not gone to the lift */
export const job = () => { if (flag(FLAG) !== 'lift') return null; const j = flag(JOB) || 'done'; return WAS[j] || j; };
/* the lift works: the line is fast at both ends */
export const works = () => { const j = job(); return j === 'fast' || j === 'done'; };
/* the line is in your hand: one end tied at the top, the rest of the coil paying out from your pack */
export const inHand = () => job() === 'held' && count(ROPE) > 0;
/* where the basket stands (or is on its way to): at the top until the lift works, then where it was last sent */
export const basketEnd = () => (works() ? (flag(BASKET) === 'top' ? 'top' : 'foot') : 'top');
/* the rope is taken from the hold: once, in any world */
export function takeRope() { if (flag(TAKEN)) return false; setFlag(TAKEN); give(ROPE); G.emit('save'); return true; }
/* the rope is given: to the lift or to the boat, once, and not undone */
export function rig(which) {
  if (which !== 'lift' && which !== 'boat' || flag(FLAG) || !take(ROPE)) return false;
  if (which === 'lift') setFlag(JOB, 'given');
  setFlag(FLAG, which); G.emit('save'); return true;
}
/* she is told yes: the rope is yours to carry up */
export function carry() { if (job() !== 'given') return false; setFlag(JOB, 'carried'); give(ROPE); G.emit('save'); return true; }
/* one end is tied on at the top: the line is in your hand from here */
export function tie() { if (job() !== 'carried' || !count(ROPE)) return false; setFlag(JOB, 'held'); G.emit('save'); return true; }
/* it is let go (you died, rested or travelled): it hangs at the top */
export function drop() { if (!inHand()) return false; take(ROPE, count(ROPE)); return true; }
/* and taken up again there */
export function takeUp() { if (job() !== 'held' || count(ROPE)) return false; give(ROPE, 1, true); G.emit('save'); return true; }
/* the end is made fast at the foot: the lift works, and the basket is brought down to you */
export function fasten() { if (!inHand()) return false; take(ROPE, count(ROPE)); setFlag(JOB, 'fast'); setFlag(BASKET, 'foot'); G.emit('save'); return true; }
/* the basket is sent to an end, with a rider or without */
export function send(to) { if (!works() || (to !== 'foot' && to !== 'top') || basketEnd() === to) return false; setFlag(BASKET, to); return true; }
/* where it is to go next, for the compass, the maps and the marks in the world (Session 3977). It is no quest, so its words are only on its mark */
errand(() => {
  const j = job(); if (!j || j === 'done' || !G.at) return null; const on = (id, kind, words) => { const s = G.at.spotOf(id); return s && [{ key: 'lift', name: 'The Lift’s Rope', on: kind, words, x: s.x, y: s.y, z: s.z, zone: 'vale' }]; };
  return j === 'carried' ? on('redmouth:tie', 'thing', 'Tie the rope on') : j === 'held' ? (inHand() ? on('redmouth:fasten', 'thing', 'Tie the rope to the drum') : on('redmouth:tie', 'thing', 'Take up the rope')) : on('redmouth:goatherd', 'person', 'Marren Hob');
});
/* she pays, once the lift works */
export function paid() { if (job() !== 'fast') return false; setFlag(JOB, 'done'); earn(PAY.gold); give(PAY.thing); G.emit('save'); return true; }
