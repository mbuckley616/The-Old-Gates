// The quarry's flooding tunnel, heard (coast-quarry-tunnel.js and coast-quarry.js play them). A file of its own since Session 3864, as
// coast-fountain-sounds.js is.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT;
def('qt_wheel', 1.6, 0.4, (v, t, p) => { for (let i = 0; i < 9; i++) { tone(v, t + i * 0.12, { type: 'triangle', f: 210 * p * j(), to: 120 * p, dur: 0.07, a: 0.002, vol: 0.45 }); hiss(v, t + i * 0.12, { f: 1500 * j(), q: 3, dur: 0.04, a: 0.001, vol: 0.35 }); } });
def('qt_plunge', 1.5, 0.5, (v, t, p) => { tone(v, t, { f: 95 * p, to: 34, dur: 0.5, a: 0.003, vol: 0.9 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 2600 * p, to: 320, q: 0.6, dur: 1.2, a: 0.004, vol: 1.1 }); });
def('qt_drain', 2.8, 0.6, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 210 * p, q: 0.8, dur: 2.4, a: 0.2, vol: 0.9 }); for (let i = 0; i < 9; i++) tone(v, t + 1.3 + i * 0.12, { f: (150 + Math.random() * 160) * p, to: 90, dur: 0.1, a: 0.01, vol: 0.25 }); });
def('qt_flood', 5.6, 0.8, (v, t, p) => { tone(v, t, { f: 52 * p, to: 40 * p, dur: 5, a: 0.5, vol: 0.7 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 500 * p, to: 1500 * p, q: 0.6, dur: 5.2, a: 0.35, vol: 1.1 }); });
def('qt_taken', 1.6, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1800 * p, to: 260, q: 0.7, dur: 1.4, a: 0.01, vol: 1.1 }); tone(v, t, { f: 80 * p, to: 38, dur: 0.6, a: 0.004, vol: 0.7 }); });
