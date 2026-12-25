// What the schools' powers are heard to do, on their test links alone (game/schools.js; Session 3596). Michael, 25 Dec
// 2026: water wants "more ice crackling sound effects / sliding or carving on the ice sounds while moving", and wind
// "more gusts of wind visually to highlight this, and some sound effects". Synthesised as every sound of the game's is:
// `def` and the primitives are the audio's own, handed in (core/audio.js). Every level is a first guess.
const j = () => 0.92 + Math.random() * 0.16;
export function schoolSounds(def, { tone, hiss, trem, filt }) {
  /* flame thrown: a soft roar that opens and dies down, with a flutter in it */
  def('flame_lash', 1.2, 0.12, (v, t, p) => {
    const am = trem(v, t, 1.1, 17 * j(), 0.5, filt(v, 'lowpass', 2600, 0.5), 'triangle');
    hiss(v, t, { buf: 'pink', f: 420 * p * j(), to: 950 * p, q: 0.6, dur: 0.34, a: 0.05, hump: 1, vol: 0.9, dest: am });
    hiss(v, t + 0.14, { buf: 'pink', ft: 'lowpass', f: 900 * p, to: 260, q: 0.5, dur: 0.95, a: 0.12, vol: 0.55, dest: am });
    for (let i = 0; i < 5; i++) hiss(v, t + 0.25 + Math.random() * 0.7, { f: 2400 * j(), q: 3, dur: 0.018, vol: 0.18 });
  });
  /* ice taking a strain: a run of small dry cracks, and the thin sing it sends out through the sheet */
  def('ice_crack', 0.7, 0.3, (v, t, p) => {
    let at = 0; for (let i = 0; i < 7; i++) { hiss(v, t + at, { f: (2600 + Math.random() * 3600) * p, q: 5, dur: 0.014 + Math.random() * 0.016, vol: 0.5 * (1 - i * 0.09) }); at += 0.012 + Math.random() * 0.05; }
    tone(v, t + 0.01, { f: 2900 * p * j(), to: 620 * p, dur: 0.2, vol: 0.045 }); tone(v, t + 0.05, { f: 1900 * p * j(), to: 420 * p, dur: 0.3, vol: 0.03 });
  });
  /* one push of a blade: the edge bites, is drawn long, and leaves */
  def('skate_push', 0.5, 0.06, (v, t, p) => {
    hiss(v, t, { f: 1500 * p * j(), to: 3700 * p, q: 1.1, dur: 0.36, a: 0.07, hump: 1, vol: 0.5 }); hiss(v, t + 0.03, { ft: 'highpass', f: 5200, dur: 0.3, a: 0.06, hump: 1, vol: 0.13 });
    hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 420, dur: 0.1, vol: 0.3 });
  });
  /* water made ice at once, on a body or out of the ground */
  def('ice_form', 0.8, 0.3, (v, t, p) => {
    for (let i = 0; i < 12; i++) hiss(v, t + i * 0.022 * j(), { f: (1800 + i * 330) * p, q: 4, dur: 0.02, vol: 0.4 });
    hiss(v, t, { f: 900 * p, to: 5200 * p, q: 0.8, dur: 0.3, a: 0.05, hump: 1, vol: 0.4 }); [2093, 3136, 4186].forEach((f, i) => tone(v, t + 0.12 + i * 0.05, { f: f * p * j(), dur: 0.4, vol: 0.04 }));
  });
  def('ice_break', 1.0, 0.35, (v, t, p) => {
    hiss(v, t, { ft: 'highpass', f: 1600 * p, q: 0.7, dur: 0.12, vol: 0.8 }); tone(v, t, { f: 180 * p, to: 60, dur: 0.14, vol: 0.4 });
    for (let i = 0; i < 16; i++) tone(v, t + 0.03 + Math.random() * 0.5, { f: (1700 + Math.random() * 4200) * p, dur: 0.05 + Math.random() * 0.12, vol: 0.05 });
  });
  /* a gust: it comes, goes by and is gone */
  def('gust', 0.8, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 360 * p * j(), to: 1300 * p, q: 1.3, dur: 0.5, a: 0.16, hump: 1, vol: 1 }); hiss(v, t + 0.05, { f: 2200 * p, to: 900 * p, q: 0.7, dur: 0.55, a: 0.15, hump: 1, vol: 0.14 }); });
  def('gust_big', 1.5, 0.22, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 240 * p * j(), to: 1100 * p, q: 1.1, dur: 0.85, a: 0.2, hump: 1, vol: 1 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 210, dur: 0.7, a: 0.08, vol: 0.9 });
    hiss(v, t + 0.12, { f: 900 * p, to: 2600 * p, q: 2.4, dur: 0.7, a: 0.3, hump: 1, vol: 0.22 }); hiss(v, t + 0.5, { buf: 'pink', f: 700 * p, to: 260, q: 0.9, dur: 0.9, a: 0.2, vol: 0.35 });
  });
  /* rock forced up out of the ground: the grind, then what falls off it */
  def('rock_rise', 1.1, 0.15, (v, t, p) => {
    const am = trem(v, t, 0.6, 31 * j(), 0.7, filt(v, 'lowpass', 1500, 0.5)); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420 * p, dur: 0.5, a: 0.03, vol: 1, dest: am }); hiss(v, t, { buf: 'pink', f: 700 * p, to: 300, q: 0.8, dur: 0.4, a: 0.02, vol: 0.6, dest: am });
    tone(v, t, { f: 74 * p, to: 36, dur: 0.32, vol: 0.6 }); for (let i = 0; i < 6; i++) hiss(v, t + 0.22 + Math.random() * 0.6, { buf: 'pink', f: (500 + Math.random() * 900) * p, q: 3, dur: 0.03, vol: 0.35 });
  });
  def('rock_hit', 0.6, 0.12, (v, t, p) => { tone(v, t, { f: 120 * p * j(), to: 46, dur: 0.16, vol: 0.7 }); hiss(v, t, { buf: 'pink', f: 900 * p, to: 380, q: 0.9, dur: 0.1, vol: 0.9 }); for (let i = 0; i < 5; i++) hiss(v, t + 0.06 + Math.random() * 0.35, { buf: 'pink', f: (700 + Math.random() * 1100) * p, q: 4, dur: 0.025, vol: 0.3 }); });
  def('rock_step', 0.3, 0.06, (v, t, p) => { tone(v, t, { f: 84 * p * j(), to: 40, dur: 0.12, vol: 0.55 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 620 * j(), dur: 0.07, vol: 0.6 }); });
  /* the dark closing or opening: breath drawn in, and a low note under it */
  def('shade', 1.1, 0.35, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 300 * p, to: 900 * p, q: 1.6, dur: 0.6, a: 0.45, vol: 0.5 }); tone(v, t, { f: 98 * p, to: 49 * p, dur: 0.9, a: 0.25, hump: 1, vol: 0.3 }); tone(v, t + 0.1, { f: 147 * p, to: 70 * p, dur: 0.7, a: 0.2, hump: 1, vol: 0.12 }); });
  /* a double's blow: the swing heard from behind a wall */
  def('shade_swing', 0.5, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 240 * p, to: 900 * p, q: 1.4, dur: 0.24, a: 0.12, hump: 1, vol: 0.7 }); tone(v, t + 0.1, { f: 130 * p, to: 62, dur: 0.25, vol: 0.2 }); });
}
