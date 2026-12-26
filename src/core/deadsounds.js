// What the two ways the dead fight are heard to do (Session 3643; actors/deadways.js). Made in code from the audio's own
// parts, which core/audio.js hands over. `shield_turn`: a blade turned on old boards, a knock with wood under it and no
// ring. `bones_fall`: one of the graves' dead coming apart, a clatter that runs down. `bones_rattle`: the heap stirring,
// dry clicks that come quicker (it is played twice or more before the heap draws together, so that it is known without
// being looked at). `bones_rise`: the heap drawn together and standing. Every level is a first guess nobody has heard.
export function deadSounds(def, { tone, hiss }) {
  const click = (v, t, f, vol) => { hiss(v, t, { f, q: 6, dur: 0.022, vol }); tone(v, t, { type: 'triangle', f: f * 0.32, to: f * 0.22, dur: 0.035, vol: vol * 0.8 }); };
  def('shield_turn', 0.3, 0.1, (v, t, p) => {
    tone(v, t, { type: 'triangle', f: 150 * p, to: 82, dur: 0.14, vol: 0.55 });
    hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 900 * p, to: 300, q: 0.7, dur: 0.09, a: 0.002, vol: 0.6 });
    hiss(v, t + 0.004, { f: 2300 * p, q: 3, dur: 0.03, vol: 0.2 });
  });
  def('bones_fall', 1.0, 0.25, (v, t, p) => {
    for (let i = 0; i < 14; i++) { const u = Math.random(); click(v, t + 0.75 * u * u + 0.02 * i, (900 + Math.random() * 1500) * p, 0.34 * (1 - 0.5 * u)); }
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 240, to: 90, q: 0.5, dur: 0.4, a: 0.01, vol: 0.6 });
    hiss(v, t + 0.05, { buf: 'pink', f: 1300 * p, to: 500, q: 0.5, dur: 0.6, a: 0.03, vol: 0.2 });
  });
  def('bones_rattle', 0.9, 0.2, (v, t, p) => {
    for (let i = 0; i < 9; i++) click(v, t + 0.8 * (1 - Math.pow(1 - i / 9, 1.8)) + Math.random() * 0.02, (1200 + Math.random() * 1400) * p, 0.16 + 0.02 * i);
    tone(v, t, { type: 'sine', f: 70 * p, to: 96 * p, dur: 0.8, a: 0.5, vol: 0.12 });
  });
  def('bones_rise', 1.2, 0.3, (v, t, p) => {
    for (let i = 0; i < 12; i++) click(v, t + 0.07 * i + Math.random() * 0.02, (800 + i * 110) * p, 0.26);
    hiss(v, t, { buf: 'pink', f: 500 * p, to: 1900 * p, q: 0.6, dur: 0.9, a: 0.5, hump: 1, vol: 0.26 });
    tone(v, t + 0.1, { type: 'triangle', f: 62 * p, to: 104 * p, dur: 0.9, a: 0.4, vol: 0.2 });
  });
}
