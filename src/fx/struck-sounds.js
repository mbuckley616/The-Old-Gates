// The right blow heard (Session 3928; fx/struck.js): bone that splits, a beast cut deep, a small flier knocked out of the air, magic going through what it struck. Stone and ice have
// theirs already (`giant_crack`, `ic_crack`). Each is played over the blow's own sound, so each is short and sits above it. Every level is a first guess.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT, R = Math.random;
def('right_bone', 0.4, 0.08, (v, t, p) => {   /* two dry cracks, one on the other's heels, and bits of it */
  for (const [d, k] of [[0, 1], [0.045, 0.7]]) { hiss(v, t + d, { f: 2100 * p * j(), to: 900, q: 2.6, dur: 0.045, a: 0.001, vol: 1.1 * k }); tone(v, t + d, { type: 'triangle', f: 620 * p * j(), to: 240, dur: 0.06, a: 0.001, vol: 0.34 * k }); }
  for (let i = 0; i < 4; i++) hiss(v, t + 0.09 + R() * 0.2, { f: 1700 + R() * 1500, q: 5, dur: 0.02, a: 0.001, vol: 0.4 });
});
def('right_beast', 0.4, 0.06, (v, t, p) => {   /* a deep cut: a wet tear that opens, and a little after it */
  hiss(v, t, { buf: 'pink', f: 1300 * p * j(), to: 420 * p, q: 1.5, dur: 0.2, a: 0.006, vol: 1.6 }); hiss(v, t + 0.01, { f: 3400 * p, to: 1500, q: 1.6, dur: 0.09, a: 0.002, vol: 0.3 });
  tone(v, t, { f: 190 * p, to: 70, dur: 0.14, a: 0.002, vol: 0.35 }); for (let i = 0; i < 3; i++) tone(v, t + 0.13 + i * 0.06 * j(), { f: (300 + R() * 160) * p, to: 160, dur: 0.035, vol: 0.13 });
});
def('right_wing', 0.5, 0.12, (v, t, p) => {   /* knocked flat, and the air it was riding let go */
  tone(v, t, { type: 'triangle', f: 520 * p * j(), to: 150, dur: 0.11, a: 0.001, vol: 0.4 }); hiss(v, t, { f: 1800 * p, q: 1.2, dur: 0.04, a: 0.001, vol: 0.8 });
  for (let i = 0; i < 5; i++) hiss(v, t + 0.05 + i * 0.055, { buf: 'pink', f: (1500 - i * 190) * p, q: 1.4, dur: 0.05, a: 0.012, hump: 1, vol: 0.9 * (1 - i * 0.16) });
});
def('right_magic', 0.7, 0.25, (v, t, p) => {   /* it goes in and runs over the whole of it */
  tone(v, t, { f: 1240 * p * j(), to: 410 * p, dur: 0.3, a: 0.003, vol: 0.17 }); tone(v, t, { f: 1863 * p, to: 620 * p, dur: 0.26, a: 0.003, vol: 0.07 });
  for (let i = 0; i < 7; i++) hiss(v, t + 0.02 + i * 0.045 * j(), { f: 2600 + R() * 2600, q: 5, dur: 0.03, a: 0.002, vol: 0.55 * (1 - i * 0.1) });
});
