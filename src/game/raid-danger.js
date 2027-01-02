// The very dangerous crew (Session 4145). Michael, 31 Dec 2026, of `raid-danger`: "The 'dangerous' crew was not that hard to defeat". It had been more health and heavier blows (`STRENGTH`, world/raidcrew.js),
// and that is a longer fight and not a harder one. What is here asks something of you, and is only for a crew of the `deadly` kind met with some of yours beside you:
//   they answer clicking   two quick blows in a row on one of them and he waits no longer, a third does not stop his arm, and a blow that lands on one who went on swinging under it is worth more
//                          (`parked`: actors/clearing.js's, as the watchtower's swordsmen have). The way in is to guard, parry or step out of it, and then strike
//   they do not wait       the next of them come over sooner, while the last are still standing
//   and the one promise    nobody is held still to be killed: hurt you, and for `breath` seconds no one of them begins another blow at you. Those begun already still fall
import { G } from './ctx.js';
import { targetOf } from '../actors/foes.js';
import { CAPTAINS } from '../world/raidcaptains.js';

/* `sooner`: seconds taken off the thirteen between two waves, for each second that goes by; the rest of a row is actors/clearing.js's */
export const DANGER = {
  sooner: 0.6, breath: 0.9,
  man: { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 3, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 1.6 },
  captain: { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 2, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 1.8 },
};
export const Danger = {
  DANGER, hurtT: -9,
  is(R) { return !!(R && R.on && R.strong && R.cap && (CAPTAINS[R.cap.id] || R.cap).kind === 'deadly'); },
  tick(dt, R) {
    if (!this.is(R) || R.phase !== 'lashed') return; R.sentAt -= dt * DANGER.sooner; const p = G.player, still = G.t - this.hurtT < DANGER.breath && G.t >= this.hurtT;
    for (const f of R.men) { if (f.dead || f.gone) continue; if (!R.refused && !f.danger) { f.danger = true; f.k = { ...f.k, parked: f.captain ? DANGER.captain : DANGER.man }; } if (still && !f.act && targetOf(f) === p) f.cool = Math.max(f.cool, DANGER.breath - (G.t - this.hurtT)); }
  },
};
G.on('hit', (a, t, n) => { if (t === G.player && a && a.raid && n > 0) Danger.hurtT = G.t; });
