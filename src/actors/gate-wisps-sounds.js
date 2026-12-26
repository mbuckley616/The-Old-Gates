// The other five gates' wisps heard (Session 3680), each by its element and none by a voice: a sound it makes by itself every
// few seconds, so that it is heard before it is seen; one that climbs or tightens for as long as its blow is coming; and what
// it sounds like open. Synthesised with the kit core/audio.js hands out. Every level is a first guess.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT, rnd = Math.random;
const crackle = (v, t, p, n, over, vol) => { for (let i = 0; i < n; i++) hiss(v, t + rnd() * over, { f: (1700 + rnd() * 2200) * p, q: 3, dur: 0.014 + rnd() * 0.012, vol: vol * (0.5 + rnd() * 0.5) }); };
/* fire: a small flutter and its crackle; swelling, a roar that is drawn up for as long as the swell is */
def('ws_fire', 1.6, 0.2, (v, t, p) => { const am = trem(v, t, 1.5, 13 * j(), 0.5, filt(v, 'lowpass', 1500, 0.5), 'triangle'); hiss(v, t, { buf: 'pink', f: 380 * p, q: 0.7, dur: 1.4, a: 0.4, hump: 1, vol: 0.55, dest: am }); crackle(v, t, p, 9, 1.3, 0.4); });
def('ws_swell', 1.4, 0.2, (v, t, p) => { const am = trem(v, t, 1.2, 21, 0.45, filt(v, 'lowpass', 3000, 0.5), 'triangle'); hiss(v, t, { buf: 'pink', f: 240 * p, to: 1500 * p, q: 0.9, dur: 1.2, a: 1.1, vol: 1.5, dest: am }); tone(v, t, { f: 70 * p, to: 210 * p, dur: 1.2, a: 1.05, vol: 0.3 }); crackle(v, t + 0.3, p * 1.3, 16, 0.9, 0.5); });
def('ws_snuff', 1.2, 0.2, (v, t, p) => { hiss(v, t, { f: 5200 * p, to: 1500, q: 0.6, dur: 0.9, a: 0.02, vol: 0.5 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 700, to: 180, dur: 0.6, vol: 0.5 }); });
def('ws_boom', 1.5, 0.35, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, to: 90, dur: 0.8, a: 0.005, vol: 1.6 }); tone(v, t, { f: 120 * p, to: 38, dur: 0.4, vol: 0.8 }); hiss(v, t, { buf: 'pink', f: 1400 * p, to: 300, q: 0.6, dur: 0.7, a: 0.01, vol: 1.1 }); crackle(v, t + 0.1, p, 14, 1.1, 0.4); });
/* water: a round low note that bends, as a big bubble does; gathered, the bubbles climb; loosed, a wave */
const bubble = (v, t, f, dur, vol) => tone(v, t, { f, to: f * 1.9, dur, a: 0.012, vol });
def('ws_water', 1.7, 0.25, (v, t, p) => { let at = 0; for (let i = 0; i < 6; i++) { bubble(v, t + at, (170 + rnd() * 210) * p, 0.09 + rnd() * 0.08, 0.24); at += 0.1 + rnd() * 0.24; } hiss(v, t, { buf: 'pink', f: 520 * p, q: 1.2, dur: 1.4, a: 0.6, hump: 1, vol: 0.3 }); });
def('ws_well', 1.4, 0.25, (v, t, p) => { let at = 0, g = 0.17; for (let i = 0; i < 12; i++) { bubble(v, t + at, (150 + i * 46) * p, 0.1, 0.26 + i * 0.022); at += g; g *= 0.86; } hiss(v, t, { buf: 'pink', f: 240 * p, to: 1300 * p, q: 1.6, dur: 1.15, a: 1.05, vol: 0.9 }); });
def('ws_wave', 1.4, 0.25, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 620 * p, to: 1500 * p, q: 0.5, dur: 1.1, a: 0.18, hump: 1, vol: 1.4 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, dur: 0.9, a: 0.1, vol: 1.1 }); for (let i = 0; i < 6; i++) bubble(v, t + 0.3 + rnd() * 0.6, 300 + rnd() * 500, 0.06, 0.12); });
def('ws_plop', 0.5, 0.2, (v, t, p) => { tone(v, t, { f: 130 * p * j(), to: 330 * p, dur: 0.14, vol: 0.5 }); hiss(v, t, { buf: 'pink', f: 700 * p, to: 300, q: 0.8, dur: 0.22, vol: 0.6 }); });
/* stone: pebbles knocking together; made ready, the grind of a mill that quickens; a stone struck, a dry clack */
const clack = (v, t, p, vol) => { tone(v, t, { f: 620 * p * j(), to: 380 * p, dur: 0.035, vol }); hiss(v, t, { buf: 'pink', f: (1300 + rnd() * 900) * p, q: 2.5, dur: 0.03, vol: vol * 2 }); };
def('ws_stone', 1.7, 0.18, (v, t, p) => { let at = 0; for (let i = 0; i < 8; i++) { clack(v, t + at, 0.7 + rnd() * 0.6, 0.16 + rnd() * 0.12); at += 0.07 + rnd() * 0.24; } });
def('ws_grind', 1.3, 0.18, (v, t, p) => { let at = 0, g = 0.15; for (let i = 0; i < 16; i++) { clack(v, t + at, (0.75 + i * 0.035) * p, 0.16 + i * 0.012); at += g; g *= 0.88; } const am = trem(v, t, 1.1, 27, 0.6, filt(v, 'lowpass', 1300, 0.6)); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 380 * p, to: 760 * p, dur: 1.05, a: 0.95, vol: 1.5, dest: am }); });
def('ws_clack', 0.4, 0.15, (v, t, p) => { clack(v, t, p, 0.5); clack(v, t + 0.05, p * 1.2, 0.2); hiss(v, t, { ft: 'highpass', f: 3800, dur: 0.04, vol: 0.4 }); });
def('ws_sling', 0.5, 0.15, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 500 * p, to: 1700 * p, q: 1.4, dur: 0.26, a: 0.03, vol: 0.8 }); clack(v, t, p * 0.8, 0.25); });
/* shadow: a breath let go, too low for anything so small, and then the breath drawn in, which is the only warning it gives */
def('ws_shadow', 2.2, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 420 * p, to: 210 * p, q: 2.2, dur: 1.9, a: 0.5, hump: 1, vol: 0.55 }); tone(v, t, { f: 62 * p, to: 55 * p, dur: 2.0, a: 0.8, hump: 1, vol: 0.3 }); tone(v, t, { f: 65.5 * p, to: 57 * p, dur: 2.0, a: 0.8, hump: 1, vol: 0.22 }); });
def('ws_breath', 1.3, 0.35, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 260 * p, to: 1250 * p, q: 3, dur: 1.02, a: 0.95, vol: 1.7 }); hiss(v, t, { f: 1500 * p, to: 3400 * p, q: 4, dur: 1.02, a: 0.98, vol: 0.4 }); tone(v, t, { f: 55 * p, to: 110 * p, dur: 1.02, a: 0.95, vol: 0.35 }); });
def('ws_close', 1.1, 0.4, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 320, to: 80, dur: 0.8, a: 0.01, vol: 1.4 }); tone(v, t, { f: 92 * p, to: 37, dur: 0.8, vol: 0.6 }); });
def('ws_shy', 1.0, 0.35, (v, t, p) => { hiss(v, t, { f: 2300 * p, to: 500 * p, q: 3, dur: 0.6, a: 0.02, vol: 0.7 }); tone(v, t, { f: 210 * p, to: 70 * p, dur: 0.6, vol: 0.18 }); });
/* light: glass touched, a few high notes; drawing in, one that climbs and thins; the flash is a bell with the air sucked out after it */
def('ws_light', 2.2, 0.5, (v, t, p) => { [1568, 2093, 2637, 3136].forEach((f, i) => tone(v, t + i * 0.16 + rnd() * 0.1, { f: f * p * (0.998 + rnd() * 0.004), dur: 1.0, a: 0.05, vol: 0.06 })); });
def('ws_draw', 1.8, 0.4, (v, t, p) => { tone(v, t, { f: 440 * p, to: 2640 * p, dur: 1.5, a: 1.35, vol: 0.12 }); tone(v, t, { f: 443 * p, to: 2668 * p, dur: 1.5, a: 1.35, vol: 0.09 }); hiss(v, t, { f: 1800 * p, to: 7400 * p, q: 5, dur: 1.5, a: 1.4, vol: 0.4 }); });
def('ws_flash', 2.4, 0.6, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 2600, dur: 0.12, vol: 0.7 }); [880, 1318, 1760, 2217, 2637].forEach((f, i) => tone(v, t + 0.01 * i, { f: f * p, dur: 1.9 - i * 0.2, vol: 0.11 })); hiss(v, t + 0.05, { buf: 'pink', f: 3000, to: 300, q: 0.8, dur: 0.9, vol: 0.5 }); });
def('ws_call', 2.6, 0.5, (v, t, p) => { [220, 277, 330, 440].forEach((f, i) => tone(v, t + i * 0.45, { f: f * p, dur: 2.2 - i * 0.4, a: 0.3, vol: 0.13 })); hiss(v, t, { f: 2400 * p, to: 4200 * p, q: 5, dur: 2.2, a: 2.0, vol: 0.2 }); });
/* any of them come apart */
def('ws_end', 1.5, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 260, q: 0.8, dur: 1.0, a: 0.02, vol: 0.8 }); tone(v, t, { f: 392 * p, to: 196 * p, dur: 1.0, a: 0.02, vol: 0.1 }); });
