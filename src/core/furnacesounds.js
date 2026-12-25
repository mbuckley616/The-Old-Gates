// What the Furnace House is heard to do from within (Session 3584; world/ironhaven-rooms-furnace.js). Made in code, as
// `ironsounds.js` is, from the audio's own parts, which core/audio.js hands over:
//   TWO ONE-OFFS: `furnace_blast`, a bellows as tall as a house pressed down and the fire's answer to it, on the works'
//     own beat; `furnace_pour`, iron going into a mould. Its hammer, its pawls and its skip are the city's own sounds.
//   ONE BED (`buildFurnace`): the fire's roar, low enough to be felt; its rush, higher; iron that spits; and the water on
//     the wheel. It is of indoors: no wall muffles it, and it is wanted only in that room.
// Every level is a first guess that nobody has heard.
export function furnaceSounds(def, { tone, hiss, trem, filt }) {
  def('furnace_blast', 3.2, 0.04, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 210 * p, to: 330 * p, q: 0.5, dur: 1.9, a: 0.8, hump: 1, vol: 0.9 });
    hiss(v, t, { buf: 'pink', f: 420 * p, to: 820 * p, q: 0.7, dur: 1.7, a: 0.7, hump: 1, vol: 0.34 });
    tone(v, t + 0.05, { f: 52 * p, to: 64 * p, dur: 1.6, a: 0.6, hump: 1, vol: 0.22 });
    tone(v, t + 1.9, { type: 'sawtooth', f: 92 * p, to: 74 * p, dur: 0.3, a: 0.08, hump: 1, vol: 0.06, dest: trem(v, t + 1.9, 0.32, 27, 0.8, filt(v, 'bandpass', 460, 3)) });   /* the leather and its beam */
  });
  def('furnace_pour', 6.5, 0.05, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 1500 * p, to: 900 * p, q: 0.8, dur: 5.6, a: 1.2, hump: 1, vol: 0.2 });
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, to: 180, q: 0.5, dur: 5.8, a: 1, hump: 1, vol: 0.4 });
    for (let i = 0; i < 16; i++) hiss(v, t + 0.6 + i * 0.3 + Math.random() * 0.2, { f: 3200 + Math.random() * 2600, q: 2, dur: 0.05, a: 0.002, vol: 0.12 + Math.random() * 0.14 });
  });
}
export function buildFurnace(root, { biq, gainTo, loopSrc, lfo, NOISE, crackle }) {
  const out = [], roar = gainTo(1.25, root), rush = gainTo(0.2, root), wash = gainTo(0.1, root);
  out.push(loopSrc(NOISE.brown, biq('lowpass', 150, 0.6, roar), 1), lfo(0.7, 0.12, roar.gain), lfo(5.1, 0.07, roar.gain));
  out.push(loopSrc(NOISE.pink, biq('bandpass', 520, 0.6, rush), 0.9), lfo(0.37, 0.05, rush.gain), lfo(6.3, 0.03, rush.gain));
  out.push(loopSrc(NOISE.white, biq('bandpass', 1500, 0.5, wash), 0.7), lfo(0.37 * 2, 0.03, wash.gain));
  if (crackle) out.push(loopSrc(crackle(4), biq('bandpass', 1900, 0.6, gainTo(0.7, root)), 0.9));
  return out;
}
