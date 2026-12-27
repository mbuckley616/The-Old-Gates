// What a giant hare is heard to do (game/hares.js; Session 3808). Four hundred kilos on fur and long pads and no shoe: a soft
// low double thud, the fore feet and then the hind, and never a clop. Laid into the audio's own kit as every creature's are.
// Every level is a first guess that nobody has heard in the game.
export function hareSounds(def, { tone, hiss, j }) {
  const thud = (v, t, p, f, cut, vol) => { tone(v, t, { f: f * p * j(), to: f * 0.5, dur: 0.12, a: 0.006, vol }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: cut * j(), q: 0.5, dur: 0.09, a: 0.008, hump: 1, vol: vol * 0.9 }); };
  def('hare_grass', 0.2, 0.03, (v, t, p) => { thud(v, t, p, 74, 300, 0.6); hiss(v, t + 0.015, { buf: 'pink', f: 1300 * j(), q: 0.7, dur: 0.07, a: 0.015, hump: 1, vol: 0.1 }); });
  def('hare_dirt', 0.2, 0.04, (v, t, p) => { thud(v, t, p, 82, 420, 0.62); hiss(v, t + 0.01, { f: 2000 * j(), q: 1, dur: 0.03, vol: 0.05 }); });
  def('hare_stone', 0.18, 0.08, (v, t, p) => { thud(v, t, p, 96, 620, 0.5); hiss(v, t, { buf: 'pink', f: 1100 * j(), q: 0.9, dur: 0.05, a: 0.006, vol: 0.22 }); });   /* pads on paving: a slap, no ring */
  def('hare_wood', 0.24, 0.08, (v, t, p) => { thud(v, t, p, 104, 480, 0.6); tone(v, t, { type: 'triangle', f: 170 * p * j(), to: 120, dur: 0.1, vol: 0.12 }); });
  def('hare_land', 0.34, 0.05, (v, t, p) => { thud(v, t, p, 66, 260, 0.75); thud(v, t + 0.09, p, 58, 240, 0.7); hiss(v, t + 0.03, { buf: 'pink', f: 1200, q: 0.6, dur: 0.16, a: 0.03, hump: 1, vol: 0.2 }); });
  /* the feet dug in and the turf torn */
  def('hare_jink', 0.3, 0.03, (v, t, p) => { thud(v, t, p, 80, 360, 0.6); hiss(v, t, { buf: 'pink', f: 900 * j(), to: 2100, q: 0.8, dur: 0.2, a: 0.03, hump: 1, vol: 0.45 }); });
  /* a hind foot brought down on the ground, twice: what a hare says */
  def('hare_thump', 0.6, 0.12, (v, t, p) => { for (const at of [0, 0.17]) { tone(v, t + at, { f: 70 * p, to: 36, dur: 0.17, a: 0.003, vol: 0.85 }); hiss(v, t + at, { buf: 'pink', ft: 'lowpass', f: 260, q: 0.6, dur: 0.08, vol: 0.7 }); } });
}
