// A maul's head on the ground, and a great axe going all the way round (Session 4078; game/thump.js). Each is played over the blow's own sound. Every level is a first guess.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT, R = Math.random;
def('maul_tap', 0.5, 0.1, (v, t, p) => {   /* a dead weight on earth, and what it shook loose */
  tone(v, t, { f: 92 * p, to: 34, dur: 0.24, a: 0.002, vol: 0.9 }); hiss(v, t, { ft: 'lowpass', f: 900 * j(), to: 160, q: 0.7, dur: 0.14, a: 0.002, vol: 0.9 });
  for (let i = 0; i < 4; i++) hiss(v, t + 0.07 + R() * 0.2, { f: 1300 + R() * 1500, q: 3, dur: 0.025, a: 0.001, vol: 0.2 });
});
def('maul_ground', 1.2, 0.25, (v, t, p) => {   /* the ground itself: a crack, the drop under it, and stones coming down again */
  hiss(v, t, { f: 1700 * p * j(), to: 500, q: 1.2, dur: 0.06, a: 0.001, vol: 1 }); tone(v, t, { f: 84 * p, to: 25, dur: 0.6, a: 0.002, vol: 1 });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 190, to: 70, q: 0.6, dur: 0.85, a: 0.01, vol: 1.3 }); for (let i = 0; i < 9; i++) hiss(v, t + 0.16 + R() * 0.6, { f: 900 + R() * 2200, q: 3, dur: 0.03, a: 0.001, vol: 0.34 * (1 - i / 12) });
});
def('axe_round', 0.8, 0.15, (v, t, p) => {   /* the air of one whole turn: it swells as the head comes by, goes behind you, and comes by again */
  for (const [d, k] of [[0, 1], [0.3, 0.75]]) hiss(v, t + d, { buf: 'pink', f: 420 * p, to: 1050 * p, q: 1.4, dur: 0.34, a: 0.15, hump: 1, vol: 1.3 * k });
});
