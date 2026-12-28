// The fountain that never ran, heard (Session 3810; coast-fountain-play.js plays them). A file of its own since Session 3864, so that the page of
// every sound (index.html?sounds) can have them without the city.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT;
def('ftn_wheel', 1.7, 0.2, (v, t, p) => { for (let i = 0; i < 9; i++) { tone(v, t + i * 0.16, { type: 'triangle', f: 260 * p * j(), to: 190 * p, dur: 0.07, a: 0.003, vol: 0.16 }); hiss(v, t + i * 0.16 + 0.05, { f: 1500 * j(), q: 4, dur: 0.05, vol: 0.12 }); } });
def('ftn_rush', 2.6, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 700 * p, to: 1500 * p, q: 0.6, dur: 2.4, a: 0.5, hump: 1, vol: 0.5 }); });
def('ftn_knock', 0.8, 0.45, (v, t, p) => { tone(v, t, { f: 140 * p * j(), to: 84 * p, dur: 0.3, a: 0.002, vol: 0.6 }); tone(v, t, { type: 'triangle', f: 520 * p * j(), to: 430 * p, dur: 0.16, a: 0.001, vol: 0.2 }); });
def('ftn_groan', 2.2, 0.4, (v, t, p) => { tone(v, t, { type: 'sawtooth', f: 58 * p, to: 82 * p, dur: 1.9, a: 0.4, hump: 1, vol: 0.16 }); tone(v, t + 0.1, { type: 'triangle', f: 171 * p, to: 133 * p, dur: 1.6, a: 0.3, hump: 1, vol: 0.12 }); });
def('ftn_heave', 1.2, 0.3, (v, t, p) => { for (let i = 0; i < 7; i++) hiss(v, t + i * 0.12 * j(), { buf: 'pink', f: 330 * p * j(), q: 1.4, dur: 0.2, a: 0.05, hump: 1, vol: 0.5 }); tone(v, t + 0.1, { type: 'triangle', f: 62 * p, to: 88 * p, dur: 0.9, a: 0.25, hump: 1, vol: 0.3 }); });
def('ftn_slam', 1.8, 0.2, (v, t, p) => { tone(v, t, { f: 104 * p, to: 34 * p, dur: 0.8, a: 0.001, vol: 1.1 }); tone(v, t, { type: 'triangle', f: 310 * p, to: 140 * p, dur: 0.16, a: 0.001, vol: 0.4 }); hiss(v, t, { buf: 'pink', f: 900 * p, to: 240 * p, q: 0.6, dur: 0.6, a: 0.001, vol: 0.9 }); for (let i = 0; i < 6; i++) hiss(v, t + 0.15 + Math.random() * 0.8, { f: 2600 * j(), q: 5, dur: 0.05, vol: 0.12 }); });
def('ftn_run', 2.4, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1250 * p * j(), q: 0.5, dur: 2.3, a: 0.7, hump: 1, vol: 0.3 }); for (let i = 0; i < 9; i++) tone(v, t + Math.random() * 2, { f: 620 * p * (0.7 + Math.random() * 0.9), to: 980 * p, dur: 0.05, a: 0.004, hump: 1, vol: 0.025 }); });
def('ftn_drip', 2.0, 0.4, (v, t, p) => { for (let i = 0; i < 7; i++) tone(v, t + Math.random() * 1.8, { f: 900 * p * (0.7 + Math.random() * 0.7), to: 1500 * p, dur: 0.045, a: 0.003, hump: 1, vol: 0.05 }); hiss(v, t, { buf: 'pink', f: 2100 * p, q: 0.7, dur: 1.9, a: 0.6, hump: 1, vol: 0.06 }); });
def('ftn_spoon', 0.9, 0.25, (v, t, p) => { for (const [a, k] of [[0, 1], [0.17, 0.6], [0.27, 0.35], [0.33, 0.2]]) for (const f of [2950, 4730, 7100]) tone(v, t + a, { f: f * p * j(), dur: 0.2 * k + 0.05, a: 0.001, vol: 0.1 * k }); });
