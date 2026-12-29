// The heights of the Mark, heard (mark-heights-snow.js and mark-heights-farm.js play them; Session 4013).
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT;
/* snow that takes a weight it does not like: a dry squeak, and something under it that gives */
def('snow_creak', 0.9, 0.25, (v, t, p) => { hiss(v, t, { ft: 'bandpass', f: 620 * p * j(), to: 380 * p, q: 5, dur: 0.32, a: 0.05, hump: 1, vol: 0.8 }); hiss(v, t + 0.2, { ft: 'bandpass', f: 880 * p * j(), to: 460 * p, q: 6, dur: 0.24, a: 0.03, hump: 1, vol: 0.5 }); tone(v, t + 0.1, { f: 74 * p, to: 48 * p, dur: 0.4, a: 0.03, vol: 0.35 }); });
/* the sign: the whole slope drops a hand's breadth at once */
def('snow_whumpf', 2.6, 0.7, (v, t, p) => { tone(v, t, { f: 82 * p, to: 30, dur: 0.75, a: 0.008, vol: 1 }); hiss(v, t, { buf: 'brown', f: 420 * p, to: 90, q: 0.7, dur: 0.9, a: 0.01, vol: 0.9 }); for (let i = 0; i < 5; i++) hiss(v, t + 0.18 + i * 0.19 * j(), { ft: 'bandpass', f: (1500 - i * 190) * p * j(), to: 500 * p, q: 4, dur: 0.16, a: 0.004, vol: 0.4 }); hiss(v, t + 0.5, { buf: 'pink', f: 700 * p, to: 260 * p, q: 0.8, dur: 1.7, a: 0.4, hump: 1, vol: 0.25 }); });
/* and the mass of it, coming */
def('snow_roar', 3.4, 0.8, (v, t, p) => { hiss(v, t, { buf: 'brown', f: 240 * p * j(), to: 170 * p, q: 0.6, dur: 3.1, a: 0.7, hump: 1, vol: 1 }); hiss(v, t, { buf: 'pink', f: 900 * p, to: 520 * p, q: 0.7, dur: 2.9, a: 0.9, hump: 1, vol: 0.4 }); tone(v, t, { f: 38 * p, to: 31 * p, dur: 2.8, a: 0.6, vol: 0.5 }); });
def('snow_dig', 0.5, 0.15, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'bandpass', f: 1500 * p * j(), to: 700 * p, q: 1.2, dur: 0.28, a: 0.02, hump: 1, vol: 0.8 }); hiss(v, t + 0.14, { buf: 'brown', f: 500 * p, to: 240 * p, q: 0.8, dur: 0.24, a: 0.02, vol: 0.5 }); });
/* a wooden drum turned under a weight: the pawl, and the axle complaining */
def('windlass_turn', 0.9, 0.25, (v, t, p) => { for (const d of [0, 0.3]) { hiss(v, t + d, { ft: 'bandpass', f: 1700 * p * j(), to: 900 * p, q: 5, dur: 0.05, a: 0.002, vol: 0.7 }); tone(v, t + d, { type: 'triangle', f: 170 * p, to: 120 * p, dur: 0.09, a: 0.002, vol: 0.45 }); } tone(v, t + 0.05, { type: 'sawtooth', f: 206 * p * j(), to: 248 * p, dur: 0.5, a: 0.12, vol: 0.07 }); });
