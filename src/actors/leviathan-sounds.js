// The Sky Leviathan heard (Session 3671): a voice from a long way down, bone rattling along a spine, cloth-thin sails
// taking the wind. Worked out in code with the kit core/audio.js hands out. actors/leviathan.js plays them; nothing here
// decides anything.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT, R = Math.random;
/* its voice: two slow glides that beat against one another, as a whale's do, and air through them */
const song = (v, t, p, path, dur, vol) => { const n = path.length - 1; for (let i = 0; i < n; i++) for (const [k, w] of [[1, 1], [1.503, 0.4], [2.02, 0.28], [3.01, 0.1]]) tone(v, t + dur * i / n, { type: k === 1 ? 'triangle' : 'sine', f: path[i] * p * k, to: path[i + 1] * p * k * (1 + (k - 1) * 0.004), dur: dur / n + 0.12, a: 0.09, hump: 1, vol: vol * w }); hiss(v, t, { buf: 'pink', f: 620 * p, to: 380 * p, q: 1.4, dur, a: dur * 0.3, hump: 1, vol: vol * 0.35 }); };
const rattle = (v, t, n, span, f0, f1, vol) => { for (let i = 0; i < n; i++) { const u = i / n, f = (f0 + (f1 - f0) * u) * j(); hiss(v, t + u * span + R() * 0.015, { f, q: 5, dur: 0.03, a: 0.001, vol: vol * (0.5 + 0.5 * u) }); tone(v, t + u * span, { type: 'triangle', f: f * 0.4, to: f * 0.3, dur: 0.04, a: 0.001, vol: vol * 0.35 }); } };

def('lv_song', 3.2, 0.8, (v, t, p) => { song(v, t, p, [92, 178, 140, 232, 118], 2.9, 0.42); });
def('lv_moan', 1.9, 0.4, (v, t, p) => { song(v, t, p, [150, 96, 64], 1.7, 0.42); });
/* the dive told: its bones closing up along its length, and a rising note */
def('lv_draw', 1.2, 0.3, (v, t, p) => { rattle(v, t, 20, 0.85, 500, 1900, 0.3); song(v, t, p, [110, 150, 330], 1.05, 0.34); });
def('lv_dive', 1.3, 0.2, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 380 * p, to: 1500 * p, q: 0.9, dur: 1.1, a: 0.5, hump: 1, vol: 0.85 }); song(v, t, p, [350, 420, 190], 0.9, 0.3); });
/* the tail drawn away: cracks running down it; and let go */
def('lv_coil', 1.0, 0.3, (v, t, p) => { rattle(v, t, 13, 0.75, 1500, 420, 0.42); tone(v, t, { type: 'sawtooth', f: 52 * p, to: 88 * p, dur: 0.85, a: 0.3, hump: 1, vol: 0.2 }); });
def('lv_lash', 0.6, 0.1, (v, t, p) => { hiss(v, t, { f: 420 * p, to: 2100 * p, q: 1.1, dur: 0.3, a: 0.09, hump: 1, vol: 0.9 }); hiss(v, t + 0.17, { ft: 'highpass', f: 2600, q: 0.8, dur: 0.05, a: 0.001, vol: 0.5 }); });
/* the sails drawn back and filled; and the wind they throw */
def('lv_fill', 1.2, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 260 * p, q: 1.2, dur: 1.05, a: 0.8, vol: 0.6 }); const am = trem(v, t, 1.05, 21 * j(), 0.8, filt(v, 'bandpass', 1500, 1.2)); hiss(v, t, { f: 1500, q: 0.8, dur: 1.0, a: 0.6, vol: 0.4, dest: am }); });
def('lv_gust', 2.0, 0.3, (v, t, p) => { const am = trem(v, t, 1.9, 7.5 * j(), 0.35, filt(v, 'lowpass', 1500, 0.8)); hiss(v, t, { buf: 'pink', f: 520 * p, to: 330 * p, q: 0.7, dur: 1.85, a: 0.1, vol: 1.0, dest: am }); hiss(v, t, { f: 1900 * p, to: 1100 * p, q: 3, dur: 1.6, a: 0.2, hump: 1, vol: 0.2 }); });
/* a sail struck, a sail lost */
def('lv_web', 0.45, 0.05, (v, t, p) => { hiss(v, t, { f: 1700 * p * j(), to: 700, q: 1.1, dur: 0.16, a: 0.002, vol: 0.55 }); for (let i = 0; i < 5; i++) hiss(v, t + i * 0.022 + R() * 0.01, { ft: 'highpass', f: 2800 + R() * 1800, q: 1, dur: 0.02, a: 0.001, vol: 0.3 }); });
def('lv_tear', 1.5, 0.1, (v, t, p) => { for (let i = 0; i < 26; i++) hiss(v, t + i * 0.02 + R() * 0.012, { ft: 'highpass', f: 1500 + R() * 2600, q: 0.9, dur: 0.035, a: 0.001, vol: 0.4 * (1 - i / 34) }); tone(v, t, { type: 'triangle', f: 240 * p, to: 70, dur: 0.14, a: 0.001, vol: 0.55 }); song(v, t + 0.12, p, [330, 410, 170], 1.1, 0.4); });
/* down on the stone */
def('lv_crash', 2.3, 0.4, (v, t, p) => { tone(v, t, { f: 66 * p, to: 27, dur: 0.9, a: 0.003, vol: 0.95 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 800, to: 180, q: 0.7, dur: 0.7, a: 0.003, vol: 0.7 }); rattle(v, t + 0.03, 44, 1.5, 1900, 420, 0.42); });
def('lv_heart', 0.6, 0.05, (v, t, p) => { for (const [f, k] of [[587, 1], [880, 0.55], [1319, 0.3]]) tone(v, t, { f: f * p * j(), to: f * p * 0.9, dur: 0.42, a: 0.002, vol: 0.22 * k }); hiss(v, t, { f: 900, q: 1, dur: 0.07, a: 0.001, vol: 0.4 }); });
def('lv_rise', 1.2, 0.3, (v, t, p) => { rattle(v, t, 26, 0.9, 400, 2100, 0.34); song(v, t, p, [70, 120, 260], 1.05, 0.38); });
def('lv_end', 4.2, 1, (v, t, p) => { song(v, t, p, [260, 190, 220, 120, 74, 48], 3.6, 0.46); rattle(v, t + 1.7, 40, 2.1, 1300, 260, 0.32); });
/* it has been shot at once too often: a scream, falling (Session 3709) */
def('lv_wrath', 1.5, 0.5, (v, t, p) => { song(v, t, p, [420, 610, 480, 210], 1.15, 0.42); rattle(v, t + 0.15, 22, 0.8, 1900, 700, 0.3); hiss(v, t, { f: 2100 * p, to: 900 * p, q: 2.2, dur: 0.9, a: 0.05, hump: 1, vol: 0.4 }); });
