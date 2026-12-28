// A shot in the head heard (Session 3956; game/combat.js, `strike`): a dry crack high up and a short knock under it, over the blow's own sound. No other blow rings so: the right weapon's
// sounds are low and wet, or stone (fx/struck-sounds.js). A first guess, every level.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT;
def('head_hit', 0.35, 0.06, (v, t, p) => {
  hiss(v, t, { f: 3000 * p * j(), to: 1700, q: 3.2, dur: 0.035, a: 0.001, vol: 1.3 }); tone(v, t, { type: 'triangle', f: 980 * p * j(), to: 540, dur: 0.075, a: 0.001, vol: 0.5 });
  tone(v, t + 0.012, { f: 240 * p, to: 95, dur: 0.1, a: 0.002, vol: 0.6 });
});
