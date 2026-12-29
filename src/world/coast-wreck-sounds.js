// The crab in the wreck, heard (Session 3715): a ship's timbers that groan as it goes, sand let fall, a claw like a door,
// and a voice that is mostly air through plates. Worked out in code with the kit core/audio.js hands out;
// coast-wreck-crab.js and coast-wreck-sands.js play them, and nothing here decides anything.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT, R = Math.random;
const thud = (v, t, p, k, len = 0.8) => { tone(v, t, { f: 66 * p * j(), to: 25 * p, dur: len, a: 0.004, vol: 0.95 * k }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 700 * p, to: 150, q: 0.7, dur: len * 0.7, a: 0.004, vol: 0.8 * k }); };
const sand = (v, t, dur, vol, f = 2600) => hiss(v, t, { buf: 'pink', f, to: f * 0.6, q: 0.6, dur, a: dur * 0.15, vol });
/* wood under strain: a slow run of small ticks that is nearly a note */
const creak = (v, t, dur, f0, f1, vol) => { const n = Math.round(dur * 26); for (let i = 0; i < n; i++) { const u = i / n, f = f0 + (f1 - f0) * u; tone(v, t + dur * u + R() * 0.012, { type: 'triangle', f: f * j(), to: f * 0.8, dur: 0.05, a: 0.001, vol: vol * (0.4 + 0.6 * Math.sin(u * 3.14)) }); hiss(v, t + dur * u, { f: f * 3.2, q: 7, dur: 0.03, a: 0.001, vol: vol * 0.5 }); } };
const crack = (v, t, p, vol) => { hiss(v, t, { f: 1700 * p * j(), to: 600, q: 1.1, dur: 0.1, a: 0.001, vol }); tone(v, t, { type: 'triangle', f: 260 * p * j(), to: 90, dur: 0.13, a: 0.001, vol: vol * 0.8 }); };
const voice = (v, t, p, dur, f0, f1, vol) => { const am = trem(v, t, dur, 31 * p * j(), 0.8, filt(v, 'lowpass', 900 * p, 1)); tone(v, t, { type: 'sawtooth', f: f0 * p, to: f1 * p, dur, a: dur * 0.2, hump: 1, vol: vol * 0.7, dest: am }); hiss(v, t, { buf: 'pink', f: 420 * p, to: 760 * p, q: 1.1, dur, a: dur * 0.25, hump: 1, vol, dest: am }); };

def('wk_step', 0.8, 0.06, (v, t, p) => { thud(v, t, p * 1.2, 0.5, 0.45); sand(v, t + 0.02, 0.35, 0.28); });
def('wk_plash', 0.9, 0.06, (v, t, p) => { thud(v, t, p, 0.4, 0.4); hiss(v, t, { f: 1100 * p, to: 500, q: 0.8, dur: 0.4, a: 0.01, vol: 0.5 }); });
def('wk_suck', 0.6, 0.15, (v, t, p) => { hiss(v, t, { f: 300 * p, to: 1300 * p, q: 3.2, dur: 0.3, a: 0.2, vol: 0.5 }); tone(v, t + 0.27, { f: 170 * p, to: 330 * p, dur: 0.07, a: 0.003, vol: 0.35 }); });
def('wk_slam', 1.6, 0.08, (v, t, p) => { thud(v, t, p * 0.95, 1, 1.2); sand(v, t + 0.04, 1.0, 0.5, 2100); });
def('wk_wake', 4.2, 2, (v, t, p) => { creak(v, t, 2.4, 70, 150, 0.4); sand(v, t + 0.3, 3.4, 0.55, 2300); for (let i = 0; i < 8; i++) thud(v, t + 1.05 + i * 0.14, p * 1.3, 0.35, 0.35); });
def('wk_groan', 1.9, 0.5, (v, t, p) => { creak(v, t, 1.5, 120 * p, 78 * p, 0.5); tone(v, t, { type: 'sawtooth', f: 44 * p, to: 36 * p, dur: 1.6, a: 0.4, hump: 1, vol: 0.2 }); });
def('wk_creak', 0.7, 0.2, (v, t, p) => { creak(v, t, 0.5, 190 * p, 300 * p, 0.5); });
def('wk_roar', 2.2, 0.6, (v, t, p) => { voice(v, t, p, 1.9, 58, 43, 0.95); for (let i = 0; i < 9; i++) hiss(v, t + 0.2 + i * 0.13, { f: 2400 * j(), q: 4, dur: 0.03, a: 0.001, vol: 0.3 }); });
def('wk_clack', 0.4, 0.09, (v, t, p) => { for (const d of [0, 0.075, 0.15]) { hiss(v, t + d, { f: 1900 * p * j(), q: 3, dur: 0.035, a: 0.001, vol: 0.5 }); tone(v, t + d, { type: 'triangle', f: 420 * p * j(), to: 210, dur: 0.05, a: 0.001, vol: 0.4 }); } });
def('wk_drag', 1.4, 0.3, (v, t, p) => { sand(v, t, 1.2, 0.7, 1500); creak(v, t + 0.1, 0.9, 85 * p, 120 * p, 0.25); });
def('wk_lift', 1.4, 0.3, (v, t, p) => { creak(v, t, 1.1, 90 * p, 210 * p, 0.4); sand(v, t + 0.2, 0.9, 0.3); });
def('wk_open', 1.3, 0.3, (v, t, p) => { creak(v, t, 0.9, 140 * p, 330 * p, 0.5); voice(v, t + 0.1, p * 1.4, 0.9, 50, 70, 0.3); });
def('wk_shoot', 0.5, 0.1, (v, t, p) => { hiss(v, t, { f: 500 * p, to: 1900 * p, q: 1, dur: 0.24, a: 0.04, vol: 0.9 }); });
/* the claw on its way down: air, and it rises until it lands */
def('wk_down', 0.7, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 260 * p, to: 1250 * p, q: 1.1, dur: 0.44, a: 0.34, vol: 1.0 }); creak(v, t, 0.3, 260 * p, 150 * p, 0.35); });
def('wk_sweep', 0.9, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 380 * p, to: 900 * p, q: 0.8, dur: 0.6, a: 0.2, hump: 1, vol: 1.0 }); sand(v, t, 0.7, 0.5, 1700); });
def('wk_shut', 0.7, 0.08, (v, t, p) => { crack(v, t, p * 0.8, 0.9); thud(v, t, p * 1.7, 0.6, 0.3); });
def('wk_bite', 1.0, 0.2, (v, t, p) => { crack(v, t, p * 0.7, 1); thud(v, t, p * 1.5, 0.7, 0.4); creak(v, t + 0.08, 0.7, 240 * p, 120 * p, 0.6); });
def('wk_haul', 0.9, 0.3, (v, t, p) => { creak(v, t, 0.7, 100 * p, 240 * p, 0.6); voice(v, t, p, 0.6, 52, 60, 0.4); });
def('wk_mast', 1.4, 0.2, (v, t, p) => { for (let i = 0; i < 7; i++) crack(v, t + i * 0.045 + R() * 0.02, p * (0.6 + R() * 0.7), 0.8); thud(v, t + 0.12, p, 0.7, 0.7); });
def('wk_rush', 1.6, 0.3, (v, t, p) => { for (let i = 0; i < 15; i++) thud(v, t + i * 0.085 + R() * 0.02, p * 1.7, 0.3, 0.16); sand(v, t, 1.4, 0.6, 1800); });
def('wk_gulp', 1.2, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 300 * p, to: 1500 * p, q: 1.6, dur: 1.05, a: 0.9, vol: 0.8 }); voice(v, t, p, 1.0, 40, 66, 0.35); });
def('wk_jet', 1.9, 0.3, (v, t, p) => { const am = trem(v, t, 1.6, 23 * j(), 0.4, filt(v, 'lowpass', 3800, 0.7)); hiss(v, t, { f: 1500 * p, to: 950 * p, q: 0.5, dur: 1.55, a: 0.04, vol: 1.0, dest: am }); });
def('wk_leap', 1.2, 0.3, (v, t, p) => { voice(v, t, p * 1.2, 0.7, 60, 90, 0.6); sand(v, t, 0.8, 0.6); });
def('wk_fall', 1.6, 0.4, (v, t, p) => { creak(v, t, 0.95, 70 * p, 170 * p, 0.7); voice(v, t, p * 1.3, 0.9, 70, 48, 0.6); });
def('wk_crash', 2.4, 0.4, (v, t, p) => { thud(v, t, p * 0.8, 1, 1.5); for (let i = 0; i < 14; i++) crack(v, t + R() * 0.8, p * (0.5 + R() * 0.9), 0.5 * (1 - i / 18)); sand(v, t + 0.1, 1.8, 0.5, 1900); });
def('wk_heave', 1.2, 0.3, (v, t, p) => { creak(v, t, 0.8, 60 * p, 130 * p, 0.8); thud(v, t + 0.1, p * 1.2, 0.5, 0.5); });
def('wk_snapleg', 0.9, 0.2, (v, t, p) => { crack(v, t, p, 1); crack(v, t + 0.05, p * 0.6, 0.8); voice(v, t + 0.08, p * 1.6, 0.6, 80, 50, 0.6); });
def('wk_crack', 0.4, 0.05, (v, t, p) => { crack(v, t, p * 1.4, 0.55); });
def('wk_knock', 0.4, 0.05, (v, t, p) => { tone(v, t, { type: 'triangle', f: 150 * p * j(), to: 95, dur: 0.14, a: 0.001, vol: 0.7 }); hiss(v, t, { f: 900 * p, q: 2, dur: 0.05, a: 0.001, vol: 0.4 }); });
def('wk_plank', 0.4, 0.05, (v, t, p) => { tone(v, t, { type: 'triangle', f: 110 * p * j(), to: 80, dur: 0.2, a: 0.001, vol: 0.7 }); });
def('wk_soft', 0.5, 0.05, (v, t, p) => { hiss(v, t, { f: 520 * p * j(), to: 240, q: 1.4, dur: 0.14, a: 0.003, vol: 0.8 }); tone(v, t, { f: 130 * p, to: 60, dur: 0.16, a: 0.002, vol: 0.5 }); });
/* a blade gone home in the soft of it (Session 4067): the thud of it going in, the wet of it, and the suck of it coming away */
def('wk_deep', 0.7, 0.05, (v, t, p) => { tone(v, t, { f: 96 * p * j(), to: 44, dur: 0.24, a: 0.002, vol: 1 }); hiss(v, t, { f: 760 * p * j(), to: 190, q: 1.1, dur: 0.12, a: 0.002, vol: 0.9 }); hiss(v, t + 0.13, { f: 260 * p, to: 900 * j(), q: 3, dur: 0.16, a: 0.05, vol: 0.5 }); for (let i = 0; i < 4; i++) tone(v, t + 0.18 + i * 0.045 * j(), { f: (240 + 60 * i) * p * j(), to: 150, dur: 0.04, a: 0.004, vol: 0.22 }); });
/* what strikes while it is over (Session 4000): the plates of its back lifted and rattled, and the lash of it; the hooked legs of it, and the rake of them; a leg reared, and brought down */
def('wk_bunch', 1.1, 0.25, (v, t, p) => { let d = 0; for (let i = 0; i < 26 && d < 0.95; i++) { const u = d / 0.95; hiss(v, t + d, { f: (1300 + 900 * u) * p * j(), q: 4, dur: 0.03, a: 0.001, vol: 0.25 + 0.5 * u }); tone(v, t + d, { type: 'triangle', f: (310 + 160 * u) * p * j(), to: 170 * p, dur: 0.045, a: 0.001, vol: 0.25 + 0.4 * u }); d += 0.075 - 0.045 * u; } creak(v, t, 0.6, 90 * p, 150 * p, 0.3); });
def('wk_slap', 0.9, 0.1, (v, t, p) => { hiss(v, t, { f: 1500 * p, to: 320, q: 0.7, dur: 0.16, a: 0.002, vol: 1.0 }); thud(v, t, p * 1.5, 0.8, 0.4); for (let i = 0; i < 6; i++) hiss(v, t + 0.07 + R() * 0.3, { f: 700 + R() * 1200, q: 2.4, dur: 0.05, a: 0.002, vol: 0.3 }); });
def('wk_hooks', 0.9, 0.2, (v, t, p) => { for (let i = 0; i < 11; i++) { const d = i * 0.062 + R() * 0.015; hiss(v, t + d, { f: 2700 * p * j(), q: 5, dur: 0.025, a: 0.001, vol: 0.5 }); tone(v, t + d, { type: 'triangle', f: 760 * p * j(), to: 430, dur: 0.035, a: 0.001, vol: 0.35 }); } });
def('wk_raking', 0.8, 0.12, (v, t, p) => { hiss(v, t, { f: 900 * p, to: 2600 * p, q: 1.2, dur: 0.2, a: 0.08, vol: 0.9 }); for (let i = 0; i < 9; i++) crack(v, t + 0.1 + i * 0.026, p * 1.7, 0.4 * (1 - i / 12)); });
def('wk_rear', 1.1, 0.25, (v, t, p) => { creak(v, t, 0.75, 170 * p, 420 * p, 0.6); sand(v, t + 0.1, 0.7, 0.25, 3200); });
def('wk_kick', 0.9, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 500 * p, to: 1500 * p, q: 1, dur: 0.2, a: 0.15, vol: 0.9 }); thud(v, t + 0.19, p * 1.5, 0.75, 0.35); crack(v, t + 0.19, p * 0.9, 0.5); });
def('wk_mend', 1.7, 0.4, (v, t, p) => { for (let i = 0; i < 13; i++) { const f = 240 + R() * 420; tone(v, t + R() * 1.4, { f, to: f * 1.7, dur: 0.07, a: 0.01, vol: 0.2 }); } hiss(v, t, { buf: 'pink', f: 600 * p, q: 0.6, dur: 1.5, a: 0.6, hump: 1, vol: 0.4 }); });
def('wk_end', 4, 1, (v, t, p) => { voice(v, t, p, 1.6, 66, 40, 0.9); voice(v, t + 1.5, p * 0.8, 1.6, 48, 24, 0.6); creak(v, t + 0.8, 2.4, 110, 48, 0.5); });
