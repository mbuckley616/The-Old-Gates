// Redmouth's one rope and the job the lift makes of it (Sessions 3486 and 3524; world/redmouth.js draws what these say).
// The rope is taken from the wreck's hold and given once, to the big boat or to the lift. Given to the boat, the boat
// sails. Given to the lift it is a job (Michael, 24 Dec 2026: the lift is a reward for the climb to the old road, not a
// way round it): the lift's old line was cut at the top, the goatherd asks you to carry the new one up, you tie it on at
// the top station, come down, and she pays you; then the basket runs for good. Nothing here is drawn and nothing is
// said: these are the named changes, each made once, that a host could apply and send on.
//
//   the world's flags   `redmouth:rope`  the coil has been taken from the hold
//                       `redmouth`       'lift' or 'boat': what the rope was given to
//                       `redmouth:job`   'given' (it lies at the lift's foot), 'carried' (it is in your pack again, to go
//                                        up), 'tied' (made fast at the top, the basket still up there), 'down' (the
//                                        basket has made its first ride and stands at the foot), 'done' (paid: it runs)
// A world whose rope went to the lift before there was a job (Session 3486's) has no `redmouth:job`: its lift runs, and
// the job is counted done.
import { G } from './ctx.js';
import { give, take, flag, setFlag, earn } from './state.js';

export const ROPE = 'redmouth_rope', FLAG = 'redmouth', TAKEN = 'redmouth:rope', JOB = 'redmouth:job';
/* what the hamlet pays: gold, and one thing of the goatherd's own make */
export const PAY = { gold: 60, thing: 'hide_gauntlets' };

/* where the lift's job stands: null while the rope has not gone to the lift */
export const job = () => (flag(FLAG) === 'lift' ? flag(JOB) || 'done' : null);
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
/* it is tied on at the top */
export function tie() { if (job() !== 'carried' || !take(ROPE)) return false; setFlag(JOB, 'tied'); G.emit('save'); return true; }
/* the basket has come down on it for the first time */
export function landed() { if (job() !== 'tied') return false; setFlag(JOB, 'down'); G.emit('save'); return true; }
/* she pays, whichever way you came down: the lift runs from now on */
export function paid() { const j = job(); if (j !== 'tied' && j !== 'down') return false; setFlag(JOB, 'done'); earn(PAY.gold); give(PAY.thing); G.emit('save'); return true; }
