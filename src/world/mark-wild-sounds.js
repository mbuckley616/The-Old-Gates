// The Mark's wild, heard (mark-wild*.js play them; Session 4016). Imports nothing of the world: src/soundsall.js reads it too.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, j } = KIT;
/* a heavy foot let down slowly on crusted snow */
def('mw_creep', 0.6, 0.2, (v, t, p) => { hiss(v, t, { f: 2100 * p * j(), to: 900 * p, q: 1.2, dur: 0.16, a: 0.03, vol: 0.5 }); for (let i = 0; i < 4; i++) hiss(v, t + 0.05 + i * 0.045 * j(), { f: 3200 * p * j(), q: 3, dur: 0.03, a: 0.002, vol: 0.35 }); });
/* something very large asleep under a yard of snow: in, a catch, and out */
def('mw_snore', 4.4, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 210 * p, to: 330 * p, q: 1.4, dur: 1.5, a: 0.6, vol: 0.9 }); tone(v, t + 0.1, { type: 'sawtooth', f: 44 * p, to: 58 * p, dur: 1.3, a: 0.4, vol: 0.16 }); hiss(v, t + 2.0, { buf: 'pink', ft: 'lowpass', f: 420 * p, to: 140 * p, q: 0.9, dur: 2.1, a: 0.3, vol: 1 }); });
/* snow coming off a thing that is getting up */
def('mw_heave', 1.6, 0.4, (v, t, p) => { tone(v, t, { f: 46 * p, to: 72 * p, dur: 1.3, a: 0.3, vol: 0.8 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 420 * p, to: 1500 * p, q: 0.7, dur: 1.4, a: 0.25, vol: 0.9 }); for (let i = 0; i < 6; i++) hiss(v, t + 0.2 + i * 0.17 * j(), { f: 1700 * p * j(), q: 2, dur: 0.06, a: 0.002, vol: 0.4 }); });
def('mw_burst', 1.8, 0.7, (v, t, p) => { tone(v, t, { f: 82 * p, to: 30, dur: 0.7, a: 0.003, vol: 1.1 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 3600 * p, to: 300, q: 0.6, dur: 1.4, a: 0.004, vol: 1.3 }); for (let i = 0; i < 8; i++) hiss(v, t + 0.35 + i * 0.09 * j(), { f: 1200 * p * j(), q: 1.5, dur: 0.08, a: 0.002, vol: 0.35 }); });
/* it goes along under the snow */
def('mw_dig', 0.9, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 700 * p * j(), to: 420 * p, q: 0.8, dur: 0.75, a: 0.12, vol: 0.9 }); tone(v, t, { f: 50 * p * j(), to: 42, dur: 0.6, a: 0.1, vol: 0.6 }); });
/* an axe's flat on a shield's rim, by nine men who have done it before; and a body thrown against them */
def('mw_beat', 0.7, 0.5, (v, t, p) => { for (let i = 0; i < 6; i++) { const q = t + Math.random() * 0.035; tone(v, q, { type: 'triangle', f: 150 * p * j(), to: 88 * p, dur: 0.16, a: 0.002, vol: 0.3 }); hiss(v, q, { f: 1150 * p * j(), q: 2.2, dur: 0.05, a: 0.001, vol: 0.3 }); } tone(v, t, { f: 74 * p, to: 55, dur: 0.3, a: 0.004, vol: 0.5 }); });
def('mw_wall', 0.9, 0.4, (v, t, p) => { for (let i = 0; i < 4; i++) { const q = t + i * 0.03 * j(); tone(v, q, { type: 'triangle', f: 170 * p * j(), to: 90, dur: 0.2, a: 0.002, vol: 0.45 }); hiss(v, q, { f: 1700 * p * j(), q: 4, dur: 0.12, a: 0.001, vol: 0.4 }); } tone(v, t, { f: 90 * p, to: 48, dur: 0.35, a: 0.003, vol: 0.8 }); });
/* a great axe into ice; a pull at it; and out it comes; and an axe's beard over the rim of a shield */
def('mw_stick', 1.3, 0.5, (v, t, p) => { tone(v, t, { f: 98 * p, to: 34, dur: 0.4, a: 0.002, vol: 1.1 }); hiss(v, t, { f: 2600 * p, to: 900, q: 1.4, dur: 0.09, a: 0.001, vol: 1 }); for (let i = 0; i < 6; i++) hiss(v, t + 0.03 + i * i * 0.02 * j(), { f: 4200 * p * j(), q: 9, dur: 0.05, a: 0.001, vol: 0.5 }); for (const f of [610, 987, 1430]) tone(v, t + 0.01, { f: f * p * j(), to: f * 0.94, dur: 0.5, a: 0.002, vol: 0.09 }); });
def('mw_tug', 0.6, 0.3, (v, t, p) => { tone(v, t, { type: 'triangle', f: 130 * p * j(), to: 190 * p, dur: 0.24, a: 0.05, vol: 0.3 }); for (let i = 0; i < 5; i++) hiss(v, t + i * 0.045 * j(), { f: 2300 * p * j(), q: 6, dur: 0.04, a: 0.002, vol: 0.5 }); });
def('mw_wrench', 1.1, 0.5, (v, t, p) => { hiss(v, t, { f: 1500 * p, to: 4600 * p, q: 2, dur: 0.16, a: 0.02, vol: 1 }); tone(v, t + 0.12, { f: 880 * p * j(), to: 860 * p, dur: 0.7, a: 0.002, vol: 0.2 }); for (let i = 0; i < 9; i++) hiss(v, t + 0.14 + i * 0.05 * j(), { f: 3800 * p * j(), q: 8, dur: 0.04, a: 0.001, vol: 0.4 }); });
def('mw_catch', 0.8, 0.4, (v, t, p) => { tone(v, t, { type: 'triangle', f: 210 * p, to: 120 * p, dur: 0.18, a: 0.002, vol: 0.6 }); hiss(v, t, { f: 2900 * p, q: 5, dur: 0.06, a: 0.001, vol: 0.9 }); hiss(v, t + 0.06, { f: 1300 * p, to: 700 * p, q: 3, dur: 0.34, a: 0.02, vol: 0.6 }); });
