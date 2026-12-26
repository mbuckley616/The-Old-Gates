// What the Crypt of Embers is heard to do (Session 3618; game/embers.js). Made in code, as `furnacesounds.js` is, from the
// audio's own parts, which core/audio.js hands over. ONE-OFFS: `step_ash`; one of its dead coming apart (`ash_fall`), the
// heap stirring (`ash_stir`: a dry rush that gathers and a low hum rising under it for as long as it takes to begin to stand,
// so that it is known without being looked at) and standing (`ash_rise`); a hearth taking (`hearth_take`), whose light goes
// out over the room for two seconds; the torch guttering, dying, lit. TWO BEDS: a hearth, low and close, that carries
// further than its light round a corner; and the wind in a way that is shut. Every level is a first guess nobody has heard.
export function emberSounds(def, { tone, hiss, trem, filt }) {
  const j = () => 0.92 + Math.random() * 0.16;
  def('step_ash', 0.24, 0.05, (v, t, p) => {
    hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 420 * p * j(), to: 190, q: 0.5, dur: 0.12, a: 0.012, vol: 0.62 });
    hiss(v, t + 0.02, { buf: 'pink', f: 2600 * p * j(), to: 1500, q: 0.7, dur: 0.18, a: 0.05, hump: 1, vol: 0.13 });
    if (Math.random() < 0.3) hiss(v, t + 0.03, { f: 3400 * j(), q: 4, dur: 0.02, vol: 0.16 });   /* a cinder underfoot */
  });
  def('ash_fall', 1.6, 0.2, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 1500 * p, to: 420 * p, q: 0.5, dur: 1.1, a: 0.04, vol: 0.42 });
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, to: 90, q: 0.5, dur: 0.5, a: 0.02, vol: 0.7 });
    for (let i = 0; i < 6; i++) hiss(v, t + 0.05 + Math.random() * 0.7, { f: 2000 + Math.random() * 1800, q: 5, dur: 0.03, vol: 0.14 });
  });
  def('ash_stir', 3.0, 0.25, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 700 * p, to: 2100 * p, q: 0.8, dur: 2.7, a: 2.2, vol: 0.34, dest: trem(v, t, 2.9, 9, 0.7, filt(v, 'highpass', 300, 0.5)) });
    tone(v, t, { type: 'triangle', f: 58 * p, to: 98 * p, dur: 2.8, a: 2.0, vol: 0.3 });
    tone(v, t + 0.6, { type: 'sine', f: 174 * p, to: 291 * p, dur: 2.1, a: 1.6, vol: 0.05 });
    for (let i = 0; i < 12; i++) hiss(v, t + 2.6 * Math.sqrt(Math.random()), { f: 2400 + Math.random() * 2600, q: 5, dur: 0.025, vol: 0.16 });
  });
  def('ash_rise', 2.2, 0.3, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 180, to: 520, q: 0.6, dur: 1.4, a: 0.5, hump: 1, vol: 0.8 });
    hiss(v, t, { buf: 'pink', f: 1100 * p, to: 2600 * p, q: 0.6, dur: 1.5, a: 0.6, hump: 1, vol: 0.32 });
    tone(v, t + 0.25, { type: 'sawtooth', f: 74 * p, to: 92 * p, dur: 1.3, a: 0.3, hump: 1, vol: 0.13, dest: trem(v, t + 0.25, 1.4, 21, 0.8, filt(v, 'bandpass', 420, 2)) });
  });
  def('hearth_take', 3.4, 0.35, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 160 * p, to: 620 * p, q: 0.5, dur: 2.6, a: 0.35, hump: 1, vol: 1.0 });
    hiss(v, t + 0.03, { buf: 'pink', f: 480 * p, to: 1700 * p, q: 0.6, dur: 1.5, a: 0.18, hump: 1, vol: 0.5 });
    tone(v, t + 0.05, { f: 55, to: 82.4, dur: 2.6, a: 0.5, hump: 1, vol: 0.34 }); tone(v, t + 0.5, { f: 164.8, dur: 2.4, a: 0.9, hump: 1, vol: 0.06 }); tone(v, t + 0.9, { f: 246.9, dur: 2.2, a: 0.9, hump: 1, vol: 0.045 });
    for (let i = 0; i < 9; i++) hiss(v, t + 0.2 + Math.random() * 1.8, { f: 1800 + Math.random() * 2400, q: 4, dur: 0.03, vol: 0.22 });
  });
  def('hearth_catch', 0.8, 0.15, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 380 * p, to: 1050 * p, q: 0.7, dur: 0.66, a: 0.45, vol: 0.5 }); for (let i = 0; i < 7; i++) hiss(v, t + Math.random() * 0.6, { f: 1700 + Math.random() * 2600, q: 4, dur: 0.03, vol: 0.26 }); });   /* a hearth beginning to take, once every half second, louder each time */
  def('stone_push', 1.3, 0.12, (v, t, p) => {   /* a shove at a great door: stone and iron grinding for as long as it gives, a groan in the hinge, and the thud of it stopping */
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 210 * p * j(), to: 340 * p, q: 0.8, dur: 0.62, a: 0.1, hump: 1, vol: 1.1, dest: trem(v, t, 0.65, 23, 0.7, filt(v, 'highpass', 40, 0.5)) });
    hiss(v, t + 0.02, { buf: 'pink', f: 760 * p * j(), to: 1050 * p, q: 1.6, dur: 0.55, a: 0.1, hump: 1, vol: 0.32, dest: trem(v, t, 0.6, 31, 0.9, filt(v, 'highpass', 300, 0.5)) });
    tone(v, t + 0.06, { type: 'sawtooth', f: 88 * p * j(), to: 71 * p, dur: 0.5, a: 0.12, hump: 1, vol: 0.1, dest: filt(v, 'bandpass', 330, 3) });
    hiss(v, t + 0.55, { buf: 'brown', ft: 'lowpass', f: 150, to: 60, q: 0.6, dur: 0.3, a: 0.006, vol: 0.9 });
  });
  def('torch_gutter', 1.4, 0.05, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 620 * p, to: 360 * p, q: 0.7, dur: 1.3, a: 0.08, vol: 0.5, dest: trem(v, t, 1.35, 13, 0.9, filt(v, 'lowpass', 1400, 0.5)) }); });
  def('hearth_out', 2.6, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1300 * p, to: 170 * p, q: 0.5, dur: 1.5, a: 0.02, vol: 0.9 }); hiss(v, t + 0.1, { ft: 'highpass', f: 3200, dur: 1.8, a: 0.1, vol: 0.1 }); });   /* a hearth put out: its breath let go, and the coals ticking as they cool */
  def('torch_out', 0.9, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 240 * p, q: 0.6, dur: 0.22, a: 0.01, vol: 0.7 }); hiss(v, t + 0.12, { ft: 'highpass', f: 3000, dur: 0.6, a: 0.05, vol: 0.08 }); });
  def('torch_light', 0.9, 0.08, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 320 * p, to: 1300 * p, q: 0.6, dur: 0.5, a: 0.12, hump: 1, vol: 0.7 }); hiss(v, t + 0.1, { buf: 'brown', ft: 'lowpass', f: 300, q: 0.5, dur: 0.7, a: 0.1, hump: 1, vol: 0.5 }); });
}
export function buildEmbers(root, { biq, gainTo, loopSrc, lfo, NOISE, crackle }) {
  const out = [], low = gainTo(1.1, root), rush = gainTo(0.16, root);
  out.push(loopSrc(NOISE.brown, biq('lowpass', 190, 0.6, low), 0.9), lfo(0.43, 0.18, low.gain), lfo(3.7, 0.08, low.gain));
  out.push(loopSrc(NOISE.pink, biq('bandpass', 640, 0.6, rush), 0.8), lfo(0.29, 0.05, rush.gain));
  if (crackle) out.push(loopSrc(crackle(5), biq('bandpass', 1500, 0.5, gainTo(1.0, root)), 0.8));
  return out;
}
export function buildShutwind(root, { biq, gainTo, loopSrc, lfo, NOISE }) {
  const out = [], a = gainTo(0.5, root), b = gainTo(0.22, root);
  out.push(loopSrc(NOISE.pink, biq('bandpass', 290, 5, a), 0.8), lfo(0.11, 0.3, a.gain), lfo(0.31, 0.12, a.gain));
  out.push(loopSrc(NOISE.pink, biq('bandpass', 610, 9, b), 0.9), lfo(0.17, 0.16, b.gain), lfo(0.07, 0.08, b.gain));
  return out;
}
