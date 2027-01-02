// The very dangerous crew (Session 4145). Michael, 31 Dec 2026, of `raid-danger`: "The 'dangerous' crew was not that hard to defeat". It had been more health and heavier blows (`STRENGTH`, world/raidcrew.js),
// and that is a longer fight and not a harder one. What is here asks something of you, and is only for a crew of the `deadly` kind met with some of yours beside you:
//   they answer clicking   two quick blows in a row on one of them and he waits no longer, a third does not stop his arm, and a blow that lands on one who went on swinging under it is worth more
//                          (`parked`: actors/clearing.js's, as the watchtower's swordsmen have). The way in is to guard, parry or step out of it, and then strike
//   they strike twice      a blow that got nobody, guarded or stepped out of, has another on its heels nearly as often as not (`twice`, off a stream of the ship, the day and who it is): wait for it. A parry stops it
//   they do not wait       the next of them come over sooner, while the last are still standing
//   a fair crew            only the last of these, and by less (`fair`): a raider turns on whoever is hitting him now (world/crewfight.js), so fewer of them are on you, and the fight is to be no easier for it
//   and the one promise    nobody is held still to be killed: hurt you, and for `breath` seconds no one of them begins another blow at you. Those begun already still fall
import { G } from './ctx.js';
import { targetOf } from '../actors/foes.js';
import { CAPTAINS } from '../world/raidcaptains.js';
import { S } from './state.js';
import { rng } from '../core/util.js';

/* `sooner`: seconds taken off the thirteen between two waves, for each second that goes by; `twice`: how often, and `heels`, how soon after the first; the rest of a row is actors/clearing.js's */
export const DANGER = {
  sooner: 0.9, fair: 0.6, breath: 0.9, twice: 0.45, heels: 0.12,
  man: { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 3, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 1.6 },
  captain: { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 2, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 1.8 },
};
export const Danger = {
  DANGER, hurtT: -9,
  is(R) { return !!(R && R.on && R.strong && R.cap && (CAPTAINS[R.cap.id] || R.cap).kind === 'deadly'); },
  tick(dt, R) {
    if (!R.on || R.phase !== 'lashed' || !R.strong) return; if (!this.is(R)) { if ((CAPTAINS[R.cap.id] || R.cap).kind === 'fair') R.sentAt -= dt * DANGER.fair; return; } R.sentAt -= dt * DANGER.sooner; const p = G.player, still = G.t - this.hurtT < DANGER.breath && G.t >= this.hurtT;
    for (const f of R.men) { if (f.dead || f.gone) continue; if (!f.danger) { f.danger = rng('raid:twice:' + R.q.id + ':' + S.w.day + ':' + f.id); if (!R.refused) f.k = { ...f.k, parked: f.captain ? DANGER.captain : DANGER.man }; } const a = f.act; if (a !== f.was1) { /* (the one just done, unless it was stopped or is itself the second) */ const b = f.was1; f.was1 = a; if (b && !a && f.mode === 'move' && !f.second && b.def.hit && b.t >= b.def.hit[1] && !(this.hurtT >= G.t - b.t && this.by === f) && f.danger() < DANGER.twice) { f.second = true; f.cool = DANGER.heels; } else if (!a) f.second = false; }
      if (still && !a && targetOf(f) === p) f.cool = Math.max(f.cool, DANGER.breath - (G.t - this.hurtT)); }
  },
};
G.on('hit', (a, t, n) => { if (t === G.player && a && a.raid && n > 0) { Danger.hurtT = G.t; Danger.by = a; } });
