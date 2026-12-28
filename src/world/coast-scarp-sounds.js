// The creature of ice behind the great falls, and its cave, heard (coast-scarp-ice-run.js plays them). A file of its own since Session 3864, as
// coast-fountain-sounds.js is.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, filt, j } = KIT;
def('ice_breath', 2.6, 0.5, (v, t, p) => { hiss(v, t, { buf: 'brown', f: 240 * p, to: 150 * p, q: 0.9, dur: 1.1, a: 0.4, hump: 1, vol: 0.7 }); hiss(v, t + 1.15, { buf: 'pink', f: 420 * p * j(), to: 190 * p, q: 0.8, dur: 1.3, a: 0.12, vol: 0.5 }); tone(v, t + 1.1, { type: 'sawtooth', f: 46 * p, to: 34 * p, dur: 1.1, a: 0.15, hump: 1, vol: 0.12, dest: filt(v, 'lowpass', 180, 1) }); });
def('ice_scrape', 0.7, 0.2, (v, t, p) => { hiss(v, t, { ft: 'bandpass', f: 1700 * p * j(), to: 900 * p, q: 3, dur: 0.38, a: 0.03, hump: 1, vol: 0.45 }); tone(v, t, { type: 'triangle', f: 210 * p, to: 120 * p, dur: 0.3, a: 0.02, vol: 0.2 }); });
def('ice_drip', 0.6, 0.3, (v, t, p) => { tone(v, t, { f: 900 * p * j(), to: 1500 * p, dur: 0.07, a: 0.002, vol: 0.22 }); tone(v, t + 0.05, { f: 1450 * p, to: 1100 * p, dur: 0.16, a: 0.002, vol: 0.08 }); });
def('ice_stone', 2.4, 0.6, (v, t, p) => { for (const [f, d, k] of [[294, 0, 0.2], [440, 0.05, 0.14], [587, 0.12, 0.1], [880, 0.2, 0.05]]) tone(v, t + d, { f: f * p, dur: 1.9 - d, a: 0.02, vol: k }); });
def('ice_wind', 3.4, 0.7, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 300 * p * j(), to: 620 * p, q: 2.2, dur: 3, a: 1.3, hump: 1, vol: 0.4 }); hiss(v, t + 0.4, { buf: 'pink', f: 820 * p, to: 540 * p, q: 5, dur: 2.2, a: 0.9, hump: 1, vol: 0.12 }); });
