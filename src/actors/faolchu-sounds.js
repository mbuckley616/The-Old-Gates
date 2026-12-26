// The Faolchú heard (Session 3681): a wolf's voice with another under it that was meant for a person, burnt hide parting,
// and what is behind the seam. All synthesised with the kit core/audio.js hands out (`KIT`), defined as this module loads
// and played by actors/faolchu.js. Nothing here decides anything: a sound's own small rolls are `Math.random`.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT, R = Math.random;
/* a throat: a saw through a narrow mouth, shaken; `two` lays the second voice beside it, a little off */
const throat = (v, t, f, to, dur, p, vol, mouth = 700, rate = 27, two = 1.34) => {
  const am = trem(v, t, dur, rate * p * j(), 0.6, filt(v, 'bandpass', mouth * p, 1.6));
  tone(v, t, { type: 'sawtooth', f: f * p, to: to * p, dur, a: dur * 0.12, hump: 0.5, vol, dest: am });
  if (two) tone(v, t + 0.03, { type: 'sawtooth', f: f * two * p, to: to * two * 0.96 * p, dur: dur * 0.9, a: dur * 0.2, hump: 0.6, vol: vol * 0.5, dest: filt(v, 'bandpass', mouth * 1.7 * p, 3) });
};
const crackle = (v, t, n, span, p, vol) => { for (let i = 0; i < n; i++) hiss(v, t + R() * span, { ft: 'highpass', f: (1500 + R() * 2600) * p, q: 2, dur: 0.02 + R() * 0.03, a: 0.001, vol: vol * (0.4 + R() * 0.6) }); };

/* its feet, and its breath, which is all there is of it for the first ten seconds */
def('fa_step', 0.3, 0.12, (v, t, p) => { tone(v, t, { f: 96 * p * j(), to: 38, dur: 0.12, a: 0.003, vol: 0.55 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 520, q: 0.7, dur: 0.09, a: 0.002, vol: 0.4 }); for (let i = 0; i < 3; i++) hiss(v, t + 0.01 + i * 0.012, { ft: 'highpass', f: 2600 * p * j(), q: 2, dur: 0.012, a: 0.001, vol: 0.08 }); });
def('fa_breath', 1.5, 0.2, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 620 * p, to: 380, q: 1.2, dur: 0.6, a: 0.2, hump: 1, vol: 0.34 }); hiss(v, t + 0.7, { buf: 'pink', f: 380 * p, to: 760, q: 1.4, dur: 0.6, a: 0.25, hump: 1, vol: 0.22 }); throat(v, t + 0.05, 62, 54, 0.5, p, 0.14, 300, 19, 0); });
def('fa_growl', 1.5, 0.25, (v, t, p) => throat(v, t, 74, 58, 1.2, p, 0.5, 420, 24));
/* the howl: it rises like a wolf's, and the second voice comes in under it and will not follow */
def('fa_howl', 3.4, 0.7, (v, t, p) => {
  const m = filt(v, 'bandpass', 900 * p, 1.1); tone(v, t, { type: 'sawtooth', f: 190 * p, to: 430 * p, dur: 0.8, a: 0.15, vol: 0.34, dest: m }); tone(v, t + 0.72, { type: 'sawtooth', f: 430 * p, to: 350 * p, dur: 1.9, a: 0.1, hump: 0.4, vol: 0.38, dest: m });
  const w = trem(v, t + 0.5, 2.2, 6.2, 0.35, filt(v, 'bandpass', 1150 * p, 5)); tone(v, t + 0.5, { type: 'sawtooth', f: 228 * p, to: 206 * p, dur: 2.2, a: 0.5, hump: 0.7, vol: 0.4, dest: w }); hiss(v, t + 0.4, { buf: 'pink', f: 900, to: 500, q: 1, dur: 2.0, a: 0.5, hump: 1, vol: 0.12 });
}, true);
/* the light going up the seam: a hiss that climbs and stops as the feet leave the ground */
def('fa_wave', 1.1, 0.15, (v, t, p) => { hiss(v, t, { f: 420 * p, to: 3600 * p, q: 3.5, dur: 0.85, a: 0.35, hump: 0.2, vol: 0.4 }); tone(v, t, { type: 'triangle', f: 110 * p, to: 440 * p, dur: 0.85, a: 0.3, hump: 0.2, vol: 0.2 }); throat(v, t + 0.1, 66, 96, 0.7, p, 0.28, 380, 30, 0); });
def('fa_leap', 0.7, 0.2, (v, t, p) => { throat(v, t, 150, 92, 0.42, p, 0.6, 760, 34); hiss(v, t, { buf: 'pink', f: 500, to: 1500, q: 0.8, dur: 0.35, a: 0.03, hump: 1, vol: 0.4 }); });
def('fa_land', 0.9, 0.25, (v, t, p) => { tone(v, t, { f: 84 * p, to: 28, dur: 0.35, a: 0.002, vol: 0.95 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 600, q: 0.7, dur: 0.3, a: 0.002, vol: 0.7 }); hiss(v, t + 0.06, { f: 1900, to: 700, q: 1.2, dur: 0.4, a: 0.02, hump: 1, vol: 0.2 }); });
/* the jaw: how far it opens is heard, and then the teeth */
def('fa_gape', 0.6, 0.12, (v, t, p) => { for (let i = 0; i < 5; i++) hiss(v, t + i * 0.055 + R() * 0.01, { f: (900 + i * 190) * p, q: 9, dur: 0.018, a: 0.001, vol: 0.3 }); throat(v, t, 88, 120, 0.4, p, 0.3, 560, 31, 0); });
def('fa_snap', 0.35, 0.15, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 1500 * p, q: 1.2, dur: 0.035, a: 0.001, vol: 0.9 }); tone(v, t, { type: 'triangle', f: 640 * p, to: 180, dur: 0.05, a: 0.001, vol: 0.6 }); tone(v, t + 0.01, { f: 130 * p, to: 52, dur: 0.12, a: 0.002, vol: 0.5 }); });
/* the arms: joints, one after another, and the air */
def('fa_joints', 0.8, 0.15, (v, t, p) => { for (let i = 0; i < 7; i++) { const a = t + i * 0.06 + R() * 0.03; hiss(v, a, { f: (520 + R() * 900) * p, q: 11, dur: 0.02, a: 0.001, vol: 0.5 }); tone(v, a, { type: 'triangle', f: (210 + R() * 160) * p, to: 90, dur: 0.03, a: 0.001, vol: 0.3 }); } });
def('fa_rake', 0.5, 0.15, (v, t, p) => { hiss(v, t, { f: 700 * p, to: 2300 * p, q: 1.6, dur: 0.24, a: 0.05, hump: 1, vol: 0.7 }); tone(v, t, { f: 150 * p, to: 70, dur: 0.2, a: 0.03, hump: 1, vol: 0.3 }); });
def('fa_slam', 1.1, 0.35, (v, t, p) => { tone(v, t, { f: 120 * p, to: 26, dur: 0.5, a: 0.002, vol: 1 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 900, q: 0.7, dur: 0.35, a: 0.002, vol: 0.8 }); crackle(v, t + 0.03, 7, 0.3, 0.6, 0.25); });
def('fa_grab', 0.6, 0.15, (v, t, p) => { tone(v, t, { type: 'triangle', f: 330 * p, to: 210, dur: 0.1, a: 0.001, vol: 0.5 }); hiss(v, t + 0.04, { f: 1400 * p, to: 500, q: 5, dur: 0.4, a: 0.04, hump: 1, vol: 0.45 }); throat(v, t + 0.05, 104, 78, 0.4, p, 0.3, 520, 29, 0); });
/* hide tearing, wet and then dry, with the fire let out from behind it */
def('fa_tear', 2.0, 0.4, (v, t, p) => { const am = trem(v, t, 1.2, 38 * p, 0.95, filt(v, 'bandpass', 1300 * p, 1.4)); hiss(v, t, { f: 700 * p, to: 2600 * p, q: 0.7, dur: 1.15, a: 0.2, hump: 0.4, vol: 0.9, dest: am }); tone(v, t + 0.1, { f: 60 * p, to: 34, dur: 1.4, a: 0.1, hump: 0.6, vol: 0.6 }); throat(v, t + 0.2, 168, 210, 0.9, p, 0.45, 980, 33); crackle(v, t + 0.5, 16, 1.2, 1, 0.22); });
def('fa_birth', 1.9, 0.3, (v, t, p) => { const am = trem(v, t, 1.5, 15 * p, 0.9, filt(v, 'lowpass', 900 * p, 2)); hiss(v, t, { buf: 'brown', f: 420, to: 900, q: 1.4, dur: 1.5, a: 0.4, hump: 0.3, vol: 0.9, dest: am }); for (let i = 0; i < 6; i++) hiss(v, t + 1.15 + i * 0.05, { f: (700 + R() * 1400) * p, q: 7, dur: 0.03, a: 0.001, vol: 0.4 }); throat(v, t + 1.3, 210, 150, 0.45, p, 0.34, 1100, 36, 0); });
def('fa_yelp', 0.6, 0.2, (v, t, p) => throat(v, t, 330, 170, 0.35, p, 0.5, 1200, 30));
/* fire: gathered, thrown, and come down */
def('fa_draw', 1.1, 0.25, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 300, to: 1900, q: 1, dur: 0.9, a: 0.6, hump: 0.2, vol: 0.6 }); tone(v, t, { f: 55 * p, to: 130 * p, dur: 0.9, a: 0.5, hump: 0.2, vol: 0.5 }); crackle(v, t, 10, 0.9, 1, 0.16); });
def('fa_spit', 0.7, 0.2, (v, t, p) => { tone(v, t, { f: 210 * p, to: 60, dur: 0.18, a: 0.002, vol: 0.6 }); hiss(v, t, { buf: 'pink', f: 1100 * p, to: 380, q: 0.7, dur: 0.45, a: 0.01, vol: 0.6 }); });
def('fa_burst', 1.0, 0.3, (v, t, p) => { tone(v, t, { f: 140 * p, to: 34, dur: 0.35, a: 0.002, vol: 0.8 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 2400, to: 400, q: 0.6, dur: 0.5, a: 0.003, vol: 0.8 }); crackle(v, t + 0.05, 9, 0.6, 1, 0.2); });
/* spent: the seam wide, and air going the wrong way through it */
def('fa_spent', 1.6, 0.25, (v, t, p) => { for (const k of [0, 0.55]) hiss(v, t + k, { buf: 'pink', f: 1500 * p, to: 480, q: 1.8, dur: 0.5, a: 0.12, hump: 1, vol: 0.42 }); throat(v, t + 0.05, 92, 66, 1.0, p, 0.26, 460, 13); });
/* the end: both voices, each let go of in turn, and then only what they were written on */
def('fa_unmake', 4.4, 0.8, (v, t, p) => {
  throat(v, t, 260, 96, 1.1, p, 0.55, 900, 18); const w = trem(v, t + 0.6, 2.4, 5.4, 0.4, filt(v, 'bandpass', 1050 * p, 5)); tone(v, t + 0.6, { type: 'sawtooth', f: 206 * p, to: 138 * p, dur: 2.4, a: 0.4, hump: 0.4, vol: 0.4, dest: w });
  tone(v, t + 0.3, { f: 70, to: 30, dur: 2.2, a: 0.2, hump: 0.4, vol: 0.6 }); hiss(v, t + 0.8, { buf: 'pink', f: 700, to: 3200, q: 0.8, dur: 2.8, a: 1.0, hump: 0.5, vol: 0.4 }); crackle(v, t + 0.4, 40, 3.2, 1, 0.2);
}, true);
