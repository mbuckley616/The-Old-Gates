// Your own ship hurt (Session 3973; world/hull.js), heard: a plank stove in, water running in below, the pumps, and a board nailed over the hole. Made in code, and importing nothing of the world.
const j = () => 0.94 + Math.random() * 0.12;
export function hullSounds(def, { tone, hiss, trem, filt }) {
  /* oak giving way: the blow, three long splits, and the sea behind it */
  def('hull_burst', 2.2, 0.25, (v, t, p) => { p *= j(); tone(v, t, { f: 74 * p, to: 32, dur: 0.6, a: 0.002, vol: 1 }); for (const [q, f, a] of [[0.02, 1500, 0.9], [0.11, 980, 0.7], [0.25, 1240, 0.5]]) { hiss(v, t + q, { f: f * p * j(), q: 1.1, dur: 0.06, vol: a }); tone(v, t + q, { type: 'triangle', f: 330 * p * j(), to: 120, dur: 0.14, vol: 0.3 * a }); } hiss(v, t + 0.3, { buf: 'pink', ft: 'lowpass', f: 1300, to: 420, q: 0.5, dur: 1.6, a: 0.2, hump: 1, vol: 0.7 }); });
  /* water coming in under the floor: a run of it, with the drops of it in the bilge */
  def('hull_leak', 1.9, 0.12, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p * j(), to: 700, q: 0.7, dur: 1.7, a: 0.35, hump: 1, vol: 0.6 }); for (let i = 0; i < 7; i++) { const q = 0.1 + i * 0.22 * j(); tone(v, t + q, { f: (260 + 190 * Math.random()) * p, to: 520 * p * j(), dur: 0.07, a: 0.012, hump: 1, vol: 0.2 }); } });
  /* one stroke of the pump: iron on iron, the pipe drawing, and what it brings up thrown over the side */
  def('hull_pump', 1.3, 0.1, (v, t, p) => { p *= j(); hiss(v, t, { f: 1500 * p, q: 5, dur: 0.05, vol: 0.5 }); tone(v, t, { type: 'triangle', f: 190 * p, to: 140, dur: 0.16, vol: 0.4 }); const am = trem(v, t + 0.1, 0.5, 21, 0.6, filt(v, 'bandpass', 420 * p, 2)); tone(v, t + 0.1, { type: 'sawtooth', f: 92 * p, to: 128 * p, dur: 0.42, a: 0.1, hump: 1, vol: 0.3, dest: am }); hiss(v, t + 0.5, { buf: 'pink', f: 820 * p, to: 520, q: 0.6, dur: 0.7, a: 0.08, hump: 1, vol: 0.7 }); });
  /* a hammer on a nail in wet oak */
  def('hull_nail', 0.5, 0.12, (v, t, p) => { p *= j(); hiss(v, t, { f: 2700 * p, q: 3, dur: 0.02, vol: 0.8 }); tone(v, t, { type: 'triangle', f: 560 * p, to: 470, dur: 0.05, vol: 0.4 }); tone(v, t, { f: 150 * p, to: 88, dur: 0.2, a: 0.002, vol: 0.8 }); });
}
