// The thing in the ice, heard (Session 3840; actors/icebound.js). It has no voice until it is out: before that it is weight, ice giving, and the day going from a hole.
export function iceboundSounds(def, KIT) {
  const { tone, hiss, filt, trem } = KIT, R = Math.random, j = () => 0.94 + R() * 0.12;
  const splits = (v, t, n, secs, vol, p = 1) => { for (let i = 0; i < n; i++) { const at = t + secs * (i / n) ** 1.5 * j(); hiss(v, at, { f: (1500 + 2600 * R()) * p, q: 3, dur: 0.035 + R() * 0.05, vol: vol * (0.35 + 0.65 * i / n) }); if (R() < 0.4) tone(v, at, { f: (900 + 1100 * R()) * p, to: 240, dur: 0.16, a: 0.002, vol: vol * 0.3 }); } };
  const mass = (v, t, f, to, dur, vol) => { tone(v, t, { f, to, dur, a: 0.006, vol }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, to: 60, q: 0.7, dur: dur * 1.4, a: 0.008, vol: vol * 1.2 }); };
  /* it goes by, inside: something long drawn along ice */
  def('ib_prowl', 3.2, 0.1, (v, t, p) => { const am = trem(v, t, 3.2, 7 * j(), 0.6, filt(v, 'lowpass', 340 * p, 1.4)); tone(v, t, { type: 'sawtooth', f: 52 * p, to: 38, dur: 3, a: 1.1, hump: 1, vol: 0.45 }, am); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 240 * p, to: 130, q: 1.2, dur: 3.1, a: 1.3, hump: 1, vol: 0.8 }); });
  /* the wall going: from one place, faster and faster */
  def('ib_crack', 1.9, 0.08, (v, t, p) => { tone(v, t, { type: 'triangle', f: 66 * p, to: 108, dur: 1.6, a: 1.2, hump: 1, vol: 0.6 }); splits(v, t, 26, 1.55, 0.62, p); hiss(v, t + 0.2, { buf: 'brown', ft: 'lowpass', f: 160, to: 420, q: 0.8, dur: 1.5, a: 1.2, vol: 0.5 }); });
  /* a hole that let in the day is stopped up: the air goes out of the room */
  def('ib_breath', 1.6, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 700 * p, to: 130, q: 1.6, dur: 1.1, a: 0.5, hump: 1, vol: 0.7 }); tone(v, t + 0.1, { f: 58 * p, to: 41, dur: 1.2, a: 0.3, vol: 0.6 }); splits(v, t + 0.5, 6, 0.5, 0.2, p); });
  def('ib_burst', 2.6, 0.06, (v, t, p) => { mass(v, t, 120 * p, 30, 0.7, 1); hiss(v, t, { f: 1800, to: 500, q: 0.6, dur: 0.35, a: 0.002, vol: 0.9 }); for (let i = 0; i < 16; i++) { const at = t + 0.12 + R() * 1.1; hiss(v, at, { f: 2200 + 3200 * R(), q: 7, dur: 0.05, vol: 0.26 * R() }); if (i < 6) tone(v, at, { f: 1300 + 1500 * R(), to: 700, dur: 0.12, a: 0.002, vol: 0.09 }); } });
  def('ib_slam', 1.6, 0.08, (v, t, p) => { mass(v, t, 96 * p, 28, 0.6, 0.95); hiss(v, t + 0.01, { f: 1500 * p, q: 1.5, dur: 0.08, vol: 0.6 }); splits(v, t + 0.04, 7, 0.5, 0.25, p); });
  /* it is fast, and pulls: the ice about its hand creaks. This is what says be gone */
  def('ib_tug', 1.0, 0.05, (v, t, p) => { for (let i = 0; i < 4; i++) { const at = t + i * 0.2; tone(v, at, { type: 'sawtooth', f: (150 + i * 34) * p, to: (210 + i * 40) * p, dur: 0.17, a: 0.05, vol: (0.2 + i * 0.05) * 3, dest: filt(v, 'bandpass', 620 + i * 120, 3) }); hiss(v, at + 0.1, { f: 2400, q: 4, dur: 0.04, vol: 0.8 }); } });   /* (three times what it was: 19 dB under everything else it does, and the one that warns; Session 3864) */
  def('ib_rip', 1.4, 0.08, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 420 * p, to: 1500, q: 1, dur: 0.32, a: 0.2, vol: 0.8 }); mass(v, t + 0.24, 110 * p, 40, 0.4, 0.6); splits(v, t, 9, 0.4, 0.4, p); });
  def('ib_sweep', 1.1, 0.08, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, to: 1000, q: 0.8, dur: 0.95, a: 0.45, hump: 1, vol: 1 }); hiss(v, t, { f: 900 * p, to: 2600, q: 1.4, dur: 0.85, a: 0.45, hump: 1, vol: 0.4 }); });
  def('ib_fall', 3.4, 0.05, (v, t) => { for (let i = 0; i < 7; i++) mass(v, t + i * 0.16 + R() * 0.1, 130 - i * 9, 30, 0.5, 0.75 - i * 0.07); splits(v, t, 22, 1.8, 0.4); });
  def('ib_loose', 1.0, 0.12, (v, t, p) => { for (let i = 0; i < 9; i++) tone(v, t + i * 0.09 * j(), { type: 'triangle', f: (2300 + 900 * R()) * p, to: 1900, dur: 0.07, a: 0.002, vol: 0.13 + i * 0.012 }); });
  def('ib_spear', 1.2, 0.1, (v, t, p) => { mass(v, t, 170 * p, 52, 0.25, 0.6); hiss(v, t, { f: 3000 * p, q: 1.4, dur: 0.12, vol: 0.6 }); splits(v, t + 0.03, 8, 0.4, 0.3, p); });
  def('ib_step', 1.0, 0.1, (v, t, p) => { mass(v, t, 74 * p, 31, 0.4, 0.7); hiss(v, t + 0.02, { f: 1300 * p, q: 2.4, dur: 0.06, vol: 0.32 }); });
  /* a blow on it: hide over something as hard as a tree */
  def('ib_hurt', 1.1, 0.12, (v, t, p) => { tone(v, t, { type: 'sawtooth', f: 98 * p, to: 57, dur: 0.7, a: 0.04, vol: 0.34, dest: trem(v, t, 0.8, 24, 0.6, filt(v, 'lowpass', 520, 2)) }); hiss(v, t, { f: 700 * p, q: 2, dur: 0.07, vol: 0.4 }); });
  /* far off, and then not: the only warning of the end */
  def('ib_far', 4.4, 0, (v, t) => { const f = filt(v, 'lowpass', 300, 1.5); for (const [a, b, k] of [[31, 24, 0.9], [46.5, 36, 0.5], [70, 52, 0.25]]) tone(v, t, { type: 'sawtooth', f: a, to: b, dur: 4.2, a: 1.4, hump: 1, vol: k, dest: trem(v, t, 4.3, 3.2, 0.4, f) }); });
  /* and its voice */
  def('ib_cry', 4.6, 0.04, (v, t, p) => { const f = filt(v, 'lowpass', 1700, 1.2); for (const [a, b, c, k] of [[74, 150, 58, 0.55], [111, 223, 86, 0.4], [149, 303, 117, 0.3], [311, 640, 240, 0.1]]) { tone(v, t, { type: 'sawtooth', f: a * p, to: b * p, dur: 1.1, a: 0.35, vol: k }, f); tone(v, t + 0.95, { type: 'sawtooth', f: b * p, to: c * p, dur: 3, a: 0.05, vol: k, dest: trem(v, t + 0.95, 3.1, 11, 0.45, f) }); } hiss(v, t + 0.1, { buf: 'pink', f: 900, to: 2400, q: 0.8, dur: 1.2, a: 0.7, vol: 0.4 }); hiss(v, t + 1, { buf: 'pink', f: 2300, to: 420, q: 0.7, dur: 2.9, a: 0.05, vol: 0.5 }); mass(v, t + 0.9, 60, 26, 1.4, 0.6); });
}
