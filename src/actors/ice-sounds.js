// The ice creature heard (Session 3592): ice that creaks under its own weight, cracks, comes apart, and sings. All
// synthesised with the kit core/audio.js hands out (`KIT`), defined as this module loads and played by actors/ice.js.
// Nothing here decides anything: a sound's own small rolls are `Math.random`.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT, R = Math.random;
/* one glassy partial, and a scatter of small ones falling: what is left of a piece as it lands */
const ting = (v, t, f, dur, vol) => { tone(v, t, { f, dur, a: 0.001, vol }); tone(v, t, { f: f * 2.76, dur: dur * 0.5, a: 0.001, vol: vol * 0.35 }); };
const spill = (v, t, n, span, p, vol) => { for (let i = 0; i < n; i++) ting(v, t + R() * R() * span, (1700 + R() * 3600) * p, 0.1 + R() * 0.16, vol * (0.4 + R() * 0.6)); };
const snap = (v, t, p, vol) => { hiss(v, t, { ft: 'highpass', f: 2100 * p, q: 1.4, dur: 0.035, a: 0.001, vol }); tone(v, t, { type: 'triangle', f: 980 * p * j(), to: 240 * p, dur: 0.06, a: 0.001, vol: vol * 0.7 }); };

/* it wakes: a lake's ice taking a weight, a long way down, then its note */
def('ic_wake', 2.4, 0.4, (v, t, p) => {
  tone(v, t, { f: 420 * p, to: 58, dur: 0.7, a: 0.004, vol: 0.5 }); tone(v, t + 0.16, { f: 700 * p, to: 82, dur: 0.5, a: 0.003, vol: 0.28 });
  snap(v, t, p, 0.4); snap(v, t + 0.13, p * 1.2, 0.25);
  for (const [f, d] of [[392, 0.4], [466, 0.55], [622, 0.75]]) tone(v, t + d, { f: f * p, to: f * p * 1.012, dur: 1.5, a: 0.35, hump: 1, vol: 0.1 });
});
/* it comes up out of its pool (Session 3967): water run together off the stone, drawn up in a rush that climbs with it and falls off it again, and then
   the frost going up it, crack over crack, to one hard ring as it is whole */
def('ic_rise', 3.2, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 380 * p, to: 900 * p, q: 0.8, dur: 0.75, a: 0.3, hump: 1, vol: 0.32 }); tone(v, t + 0.3, { f: 46 * p, to: 92 * p, dur: 1.3, a: 0.5, hump: 1, vol: 0.5 });
  hiss(v, t + 0.45, { buf: 'pink', f: 520 * p, to: 2400 * p, q: 0.7, dur: 1.15, a: 0.45, hump: 1, vol: 0.55 }); hiss(v, t + 1.45, { f: 3100 * p, to: 900 * p, q: 0.8, dur: 0.75, a: 0.03, vol: 0.3 });
  for (let i = 0; i < 9; i++) tone(v, t + 0.5 + i * 0.12 + R() * 0.05, { f: (260 + R() * 420) * p, to: (520 + R() * 700) * p, dur: 0.07, a: 0.01, hump: 1, vol: 0.09 });
  for (let i = 0; i < 12; i++) { const u = i / 11; snap(v, t + 1.25 + 1.25 * Math.pow(u, 0.8), p * (0.7 + 0.9 * u) * j(), 0.12 + 0.16 * u); }
  tone(v, t + 1.3, { type: 'sawtooth', f: 150 * p, to: 420 * p, dur: 1.2, a: 0.4, hump: 0.4, vol: 0.2, dest: trem(v, t + 1.3, 1.25, 19 * p, 0.85, filt(v, 'bandpass', 1500 * p, 3)) });
  spill(v, t + 2.1, 10, 0.6, p, 0.08); ting(v, t + 2.52, 1180 * p, 0.55, 0.16); ting(v, t + 2.54, 1760 * p, 0.4, 0.09);
});
/* a joint, or a hoof's weight going down: a short dry creak */
def('ic_creak', 0.5, 0.15, (v, t, p) => { const am = trem(v, t, 0.42, 24 * p * j(), 0.85, filt(v, 'bandpass', 1250 * p * j(), 4)); tone(v, t, { type: 'sawtooth', f: 175 * p * j(), to: 250 * p, dur: 0.38, a: 0.04, hump: 1, vol: 0.32, dest: am }); hiss(v, t, { f: 3900 * p, q: 5, dur: 0.24, a: 0.05, hump: 1, vol: 0.05 }); });
def('ic_hoof', 0.3, 0.12, (v, t, p) => { tone(v, t, { f: 170 * p * j(), to: 60, dur: 0.1, a: 0.002, vol: 0.45 }); ting(v, t, 1500 * p * j(), 0.07, 0.12); hiss(v, t, { buf: 'pink', f: 1500 * p, q: 1, dur: 0.05, a: 0.001, vol: 0.2 }); });
/* a blow of its own gathering: the creak drawn up and up, which stops as it lets go */
def('ic_gather', 1.0, 0.2, (v, t, p) => { const am = trem(v, t, 0.95, 17 * p, 0.8, filt(v, 'bandpass', 1600 * p, 3)); tone(v, t, { type: 'sawtooth', f: 130 * p, to: 390 * p, dur: 0.85, a: 0.2, hump: 0.4, vol: 0.34, dest: am }); tone(v, t, { f: 830 * p, to: 1240 * p, dur: 0.85, a: 0.3, hump: 0.4, vol: 0.07 }); });
/* a piece of it struck, and a piece of it broken off */
def('ic_crack', 0.5, 0.2, (v, t, p) => { snap(v, t, p * j(), 0.5); snap(v, t + 0.03 + R() * 0.03, p * 1.4, 0.25); spill(v, t + 0.04, 3, 0.2, p, 0.06); });
def('ic_break', 1.5, 0.35, (v, t, p) => { tone(v, t, { f: 520 * p, to: 70, dur: 0.32, a: 0.002, vol: 0.6 }); snap(v, t, p, 0.8); snap(v, t + 0.045, p * 1.3, 0.5); hiss(v, t, { ft: 'highpass', f: 2600, q: 0.7, dur: 0.3, a: 0.002, vol: 0.4 }); spill(v, t + 0.06, 16, 0.95, p, 0.11); });
/* all of it at once */
def('ic_shatter', 2.6, 0.5, (v, t, p) => { tone(v, t, { f: 300 * p, to: 36, dur: 0.8, a: 0.002, vol: 0.9 }); for (let i = 0; i < 5; i++) snap(v, t + i * 0.035, p * (0.7 + R() * 0.8), 0.6); hiss(v, t, { ft: 'highpass', f: 1900, q: 0.6, dur: 0.7, a: 0.002, vol: 0.6 }); spill(v, t + 0.05, 34, 1.9, p, 0.12); });
/* it calls what it has lost: a glass rubbed round its rim, two notes that will not sit together */
def('ic_sing', 2.4, 0.5, (v, t, p) => { for (const [f, d, k] of [[587, 0, 0.17], [622, 0.12, 0.13], [880, 0.4, 0.09], [1174, 0.7, 0.05]]) tone(v, t + d, { f: f * p, to: f * p * 1.03, dur: 2.0 - d, a: 0.5, hump: 1, vol: k }); hiss(v, t, { f: 5200, q: 8, dur: 1.9, a: 0.6, hump: 1, vol: 0.04 }); }, true);
/* what it throws, and what comes up out of the floor */
def('ic_throw', 0.5, 0.15, (v, t, p) => { hiss(v, t, { f: 1500 * p, to: 4600 * p, q: 2, dur: 0.24, a: 0.02, hump: 1, vol: 0.4 }); for (let i = 0; i < 4; i++) ting(v, t + i * 0.02, (2300 + i * 310) * p, 0.12, 0.09); });
def('ic_spike', 0.7, 0.2, (v, t, p) => { tone(v, t, { f: 90 * p, to: 330 * p, dur: 0.1, a: 0.003, vol: 0.5 }); snap(v, t + 0.03, p * j(), 0.6); spill(v, t + 0.06, 5, 0.3, p, 0.08); });
def('ic_slam', 1.0, 0.3, (v, t, p) => { tone(v, t, { f: 130 * p, to: 34, dur: 0.45, a: 0.002, vol: 0.95 }); snap(v, t, p * 0.7, 0.7); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 700, q: 0.8, dur: 0.3, a: 0.002, vol: 0.6 }); spill(v, t + 0.05, 7, 0.5, p, 0.08); });
def('ic_burst', 1.4, 0.4, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 1200, q: 0.5, dur: 0.55, a: 0.004, vol: 0.7 }); tone(v, t, { f: 210 * p, to: 48, dur: 0.5, a: 0.002, vol: 0.8 }); spill(v, t, 14, 0.7, p * 1.1, 0.1); });
/* the floor going over to ice: a run of small ticks outward */
def('ic_freeze', 0.9, 0.2, (v, t, p) => { for (let i = 0; i < 14; i++) hiss(v, t + i * i * 0.0036 + R() * 0.02, { ft: 'highpass', f: (2600 + i * 180) * p, q: 3, dur: 0.02, a: 0.001, vol: 0.2 - i * 0.01 }); hiss(v, t, { f: 6100, to: 3500, q: 2, dur: 0.7, a: 0.1, hump: 1, vol: 0.09 }); });
def('ic_die', 3.2, 0.6, (v, t, p) => { tone(v, t, { f: 622 * p, to: 311 * p, dur: 1.4, a: 0.05, hump: 0.3, vol: 0.2 }); tone(v, t + 0.05, { f: 587 * p, to: 277 * p, dur: 1.4, a: 0.05, hump: 0.3, vol: 0.16 }); snap(v, t, p, 0.4); snap(v, t + 0.4, p * 0.8, 0.4); snap(v, t + 0.7, p * 0.7, 0.5); });
