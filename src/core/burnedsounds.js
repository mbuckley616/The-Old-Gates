// What is heard in the burned village besides the wind (Session 3687; world/burned.js): a burnt beam settling, a crack or two in the
// wood and what was lying on it coming down after. Made in code from the audio's own parts; nobody has heard it.
const rnd = (a, b) => a + Math.random() * (b - a);
export function burnedSounds(def, { tone, hiss }) {
  def('burned_settle', 2.6, 0.4, (v, t, p) => {
    for (let i = 0; i < 3; i++) hiss(v, t + i * rnd(0.05, 0.16), { f: rnd(1500, 2600) * p, q: 1.6, dur: 0.03, a: 0.001, vol: 0.4 / (i + 1) });
    tone(v, t + 0.22, { type: 'triangle', f: 104 * p, to: 58, dur: 0.3, a: 0.004, vol: 0.5 }); tone(v, t + 0.5, { type: 'triangle', f: 82 * p, to: 46, dur: 0.36, a: 0.004, vol: 0.34 });
    hiss(v, t + 0.24, { buf: 'brown', ft: 'lowpass', f: 900, to: 240, q: 0.5, dur: 1.5, a: 0.02, vol: 0.7 });
    for (let i = 0; i < 9; i++) hiss(v, t + 0.35 + rnd(0, 1.5), { f: rnd(700, 2400) * p, q: 2.2, dur: 0.035, a: 0.001, vol: rnd(0.05, 0.16) });
  });
}
