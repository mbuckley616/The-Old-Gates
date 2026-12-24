// What a ridden horse is heard to do (game/ride.js; Session 3517): a hoof on each kind of ground, a whinny, and the
// rider's whistle. Synthesised as every sound of the game's is; `def` and the primitives are the audio's own, handed
// in (core/audio.js), and this file makes no sound by itself. A hoof is a foot with four hundred kilos on it: lower
// and shorter than a boot's step, with a knock in it. Every level is a first guess that nobody has heard in the game.
const j = () => 0.94 + Math.random() * 0.12;
export function rideSounds(def, { tone, hiss, trem, filt }) {
  /* turf: a dull thud and the grass it parts */
  def('hoof_grass', 0.16, 0.03, (v, t, p) => { tone(v, t, { f: 92 * p * j(), to: 48, dur: 0.09, vol: 0.5 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 420 * j(), q: 0.6, dur: 0.07, vol: 0.7 }); hiss(v, t + 0.01, { buf: 'pink', f: 1500 * j(), q: 0.7, dur: 0.05, a: 0.01, hump: 1, vol: 0.14 }); });
  /* a dirt road: the same thud, harder, and grit */
  def('hoof_dirt', 0.15, 0.04, (v, t, p) => { tone(v, t, { f: 118 * p * j(), to: 56, dur: 0.075, vol: 0.55 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 900 * j(), to: 300, q: 0.7, dur: 0.06, vol: 0.8 }); hiss(v, t + 0.008, { f: 2600 * j(), q: 1.2, dur: 0.025, vol: 0.1 }); });
  /* stone: the shoe's clop, bright and short, with the weight under it */
  def('hoof_stone', 0.14, 0.12, (v, t, p) => { hiss(v, t, { f: 1500 * p * j(), q: 3.2, dur: 0.04, vol: 0.75 }); hiss(v, t, { ft: 'highpass', f: 4200, dur: 0.01, vol: 0.14 }); tone(v, t, { f: 190 * p * j(), to: 96, dur: 0.05, vol: 0.3 }); });
  /* boards: a hollow knock that rings a little under the foot */
  def('hoof_wood', 0.2, 0.08, (v, t, p) => { tone(v, t, { f: 150 * p * j(), to: 92, dur: 0.12, vol: 0.5 }); tone(v, t, { type: 'triangle', f: 300 * p * j(), to: 210, dur: 0.07, vol: 0.14 }); hiss(v, t, { f: 760 * j(), q: 3.5, dur: 0.035, vol: 0.55 }); });
  /* shallow water: the plunge and what it throws */
  def('hoof_water', 0.32, 0.06, (v, t, p) => { tone(v, t, { f: 104 * p * j(), to: 52, dur: 0.07, vol: 0.3 }); hiss(v, t, { f: 760 * p, to: 2200 * j(), q: 1.1, dur: 0.2, a: 0.025, hump: 1, vol: 0.5 }); hiss(v, t + 0.06, { ft: 'highpass', f: 3000, dur: 0.16, a: 0.04, hump: 1, vol: 0.12 }); });
  /* a whinny: a high note that shakes and falls away, then two low grunts of breath */
  def('horse_whinny', 1.5, 0.2, (v, t, p) => {
    const am = trem(v, t, 1.05, 13 * j(), 0.7, filt(v, 'bandpass', 1500 * j(), 0.9));
    tone(v, t, { type: 'sawtooth', f: 980 * p, to: 1320 * p, dur: 0.22, a: 0.05, hump: 1, vol: 0.2, dest: am });
    tone(v, t + 0.2, { type: 'sawtooth', f: 1320 * p, to: 520 * p, dur: 0.8, a: 0.03, vol: 0.24, dest: am });
    tone(v, t + 0.2, { type: 'square', f: 660 * p, to: 262 * p, dur: 0.8, a: 0.03, vol: 0.07, dest: am });
    for (const at of [1.08, 1.26]) hiss(v, t + at, { buf: 'pink', f: 520 * p * j(), q: 0.8, dur: 0.14, a: 0.02, hump: 1, vol: 0.3 });
  });
  /* the rider's whistle: two notes through the teeth, the second held and rising */
  def('ride_whistle', 0.8, 0.3, (v, t, p) => { tone(v, t, { f: 1750 * p, to: 2300 * p, dur: 0.16, a: 0.02, hump: 1, vol: 0.16 }); tone(v, t + 0.2, { f: 2100 * p, to: 2950 * p, dur: 0.42, a: 0.05, hump: 1, vol: 0.2 }); hiss(v, t, { f: 2600, q: 4, dur: 0.6, a: 0.05, hump: 1, vol: 0.05 }); });
}
