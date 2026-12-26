// The stone giant heard (Session 3593): "stone grinding, a hum in the seams, footfalls you feel". Synthesised with the
// kit core/audio.js hands out, as every creature's own sounds are; actors/colossus.js plays them, and nothing here
// decides anything.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT, R = Math.random;
/* tons come down: a floor of sound under the ear, the crack of the face that met the ground, grit after it */
const thud = (v, t, p, k, len = 0.9) => {
  tone(v, t, { f: 74 * p * j(), to: 26 * p, dur: len, a: 0.004, vol: 0.95 * k }); tone(v, t, { type: 'triangle', f: 128 * p, to: 44 * p, dur: len * 0.4, a: 0.002, vol: 0.5 * k });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 900 * p, to: 180, q: 0.7, dur: len * 0.55, a: 0.002, vol: 0.75 * k }); hiss(v, t, { f: 2300 * p, q: 0.8, dur: 0.05, a: 0.001, vol: 0.28 * k });
};
const grit = (v, t, n, span, vol) => { for (let i = 0; i < n; i++) hiss(v, t + R() * span, { f: 900 + R() * 2200, q: 3, dur: 0.02 + R() * 0.05, a: 0.001, vol: vol * (0.4 + R() * 0.6) }); };
/* stone drawn over stone */
const grind = (v, t, p, dur, vol, up = 1.25) => {
  const am = trem(v, t, dur, 17 * p * j(), 0.7, filt(v, 'lowpass', 1100 * p, 0.8));
  hiss(v, t, { buf: 'pink', f: 230 * p, to: 230 * p * up, q: 2.2, dur, a: dur * 0.3, hump: 1, vol, dest: am }); tone(v, t, { type: 'sawtooth', f: 41 * p, to: 41 * p * up, dur, a: dur * 0.3, hump: 1, vol: vol * 0.4, dest: am });
};
/* the light in the seams: three tones that do not quite agree */
const hum = (v, t, p, dur, vol, to = 1) => { for (const [f, k] of [[110, 1], [165.8, 0.6], [221.5, 0.42], [331, 0.16]]) tone(v, t, { f: f * p, to: f * p * to, dur, a: dur * 0.35, hump: 1, vol: vol * k }); };

def('giant_step', 0.9, 0.12, (v, t, p) => { thud(v, t, p, 0.55, 0.65); grit(v, t + 0.06, 4, 0.25, 0.08); });
def('giant_slam', 1.6, 0.1, (v, t, p) => { thud(v, t, p, 1, 1.3); thud(v, t + 0.045, p * 1.5, 0.4, 0.4); grit(v, t + 0.08, 14, 0.7, 0.13); });
def('giant_lift', 1.5, 0.2, (v, t, p) => { grind(v, t, p, 1.3, 0.55, 1.5); hum(v, t + 0.2, p, 1.1, 0.12, 1.12); });
def('giant_drag', 0.9, 0.2, (v, t, p) => { grind(v, t, p * 1.15, 0.8, 0.8, 0.8); grit(v, t, 12, 0.7, 0.12); });
def('giant_hum', 1.3, 0.2, (v, t, p) => { hum(v, t, p, 1.25, 0.34, 1.5); grind(v, t, p * 1.3, 1.2, 0.3, 1.3); });
def('giant_open', 1.2, 0.3, (v, t, p) => { grind(v, t, p * 1.4, 0.5, 0.35); hum(v, t + 0.1, p * 2, 1.0, 0.2, 1.02); });
def('giant_crack', 0.6, 0.06, (v, t, p) => { hiss(v, t, { f: 1500 * p * j(), to: 500, q: 1.4, dur: 0.09, a: 0.001, vol: 0.6 }); tone(v, t, { type: 'triangle', f: 330 * p * j(), to: 120, dur: 0.1, a: 0.001, vol: 0.45 }); hum(v, t, p * 3, 0.4, 0.12, 0.8); grit(v, t + 0.03, 6, 0.3, 0.12); });
def('giant_light', 0.6, 0.05, (v, t, p) => { for (const [f, k] of [[659, 1], [988, 0.6], [1397, 0.3]]) tone(v, t, { f: f * p * j(), to: f * p * 0.94, dur: 0.45, a: 0.002, vol: 0.24 * k }); hiss(v, t, { ft: 'highpass', f: 4200, q: 0.8, dur: 0.05, a: 0.001, vol: 0.22 }); });
def('giant_burst', 1.5, 0.2, (v, t, p) => { hum(v, t, p * 1.5, 0.5, 0.3, 0.5); hiss(v, t, { buf: 'pink', f: 500 * p, to: 1500 * p, q: 1, dur: 0.5, a: 0.02, hump: 1, vol: 0.6 }); for (let i = 0; i < 6; i++) thud(v, t + 0.1 + i * 0.05 + R() * 0.04, p * (1.2 + R() * 0.6), 0.28, 0.3); grit(v, t + 0.1, 16, 0.8, 0.12); });
def('giant_gather', 1.3, 0.2, (v, t, p) => { hum(v, t, p, 0.9, 0.24, 1.6); for (let i = 0; i < 9; i++) { const u = 0.2 + i * 0.07 + R() * 0.03; hiss(v, t + u, { f: 1100 + R() * 900, q: 2, dur: 0.05, a: 0.001, vol: 0.3 }); tone(v, t + u, { type: 'triangle', f: 150 + R() * 90, to: 80, dur: 0.07, a: 0.001, vol: 0.26 }); } });
def('giant_wake', 3, 1, (v, t, p) => { hum(v, t, p * 0.75, 2.6, 0.34, 1.35); grind(v, t + 0.2, p * 0.85, 2.3, 0.7, 1.6); for (let i = 0; i < 14; i++) { const u = 0.5 + i * 0.14 + R() * 0.08; tone(v, t + u, { type: 'triangle', f: 130 + R() * 90, to: 60, dur: 0.1, a: 0.001, vol: 0.3 }); hiss(v, t + u, { f: 900 + R() * 900, q: 1.8, dur: 0.05, a: 0.001, vol: 0.26 }); } });
def('giant_fall', 2.8, 0.5, (v, t, p) => { hum(v, t, p * 1.2, 1.3, 0.34, 0.4); for (let i = 0; i < 11; i++) thud(v, t + 0.25 + i * 0.11 + R() * 0.08, p * (0.8 + R() * 0.7), 0.3 + R() * 0.35, 0.6); grit(v, t + 0.4, 34, 1.8, 0.14); });
