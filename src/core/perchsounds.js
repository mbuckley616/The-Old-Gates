// The ship on the rock heard (Session 3838; world/seaperch-live.js): the water that has not finished running off her, the water that stands in her hold, and a cup that rolls on a table.
const j = () => 0.93 + Math.random() * 0.14;
export function perchSounds(def, { tone, hiss }) {
  /* a scupper running: thin, wet and close, three seconds of it, one laid over the last */
  def('perch_run', 3.6, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1500 * p, to: 1250 * p, q: 0.7, dur: 3.4, a: 1.2, hump: 1, vol: 0.34 }); for (let i = 0; i < 12; i++) { const q = 0.3 + i * 0.24 + Math.random() * 0.16; tone(v, t + q, { f: (700 + 900 * Math.random()) * p, to: 1500 * p * j(), dur: 0.045, a: 0.006, hump: 1, vol: 0.07 }); } });
  /* what stands in the hold, come up against her side and gone back */
  def('perch_wash', 2.4, 0.1, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 380 * p, to: 820 * p, q: 0.5, dur: 1.3, a: 0.6, hump: 1, vol: 0.9 }); hiss(v, t + 0.7, { buf: 'pink', f: 900 * j(), to: 420, q: 0.7, dur: 1.2, a: 0.12, hump: 1, vol: 0.22 }); for (let i = 0; i < 4; i++) tone(v, t + 0.8 + i * 0.15 * j(), { f: (240 + 120 * Math.random()) * p, to: 470 * p, dur: 0.07, a: 0.012, hump: 1, vol: 0.1 }); });
  /* a pewter cup going over its own side on a board */
  def('perch_cup', 1, 0.1, (v, t, p) => { for (let i = 0; i < 7; i++) { hiss(v, t + i * 0.11 * j(), { f: 1900 * p * j(), q: 5, dur: 0.03, vol: 0.12 }); } tone(v, t + 0.8, { f: 1250 * p, to: 1230 * p, dur: 0.16, a: 0.002, vol: 0.13 }); });
  def('perch_flap', 0.5, 0.06, (v, t, p) => { for (let i = 0; i < 3; i++) { hiss(v, t + i * 0.09 * j(), { buf: 'pink', ft: 'lowpass', f: 1500 * p, to: 420, q: 0.6, dur: 0.05, vol: 0.55 }); tone(v, t + i * 0.09, { f: 170 * p, to: 95, dur: 0.05, vol: 0.2 }); } });
}
