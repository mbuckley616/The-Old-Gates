// The changing of the guard on the Gilded Coast (Session 3737; world/coast-guards.js says when): a deep side drum, a step of the march to each
// stroke, and eight iron-shod poles put down on stone at once. Made in code from the audio's own parts; nobody has heard it.
const rnd = (a, b) => a + Math.random() * (b - a);
export function guardSounds(def, { tone, hiss }) {
  /* a stroke: the skin, falling; the shell; the gut snares under it. `far`: the air has taken its edge */
  const stroke = (v, t, p, k, far) => {
    tone(v, t, { f: 172 * p, to: 92, dur: far ? 0.3 : 0.24, a: far ? 0.008 : 0.002, vol: 0.62 * k }); tone(v, t, { type: 'triangle', f: 305 * p, to: 236, dur: 0.12, a: 0.003, vol: 0.18 * k });
    hiss(v, t, { buf: 'pink', f: far ? 900 : 1700, q: 0.6, dur: far ? 0.12 : 0.17, a: 0.002, vol: (far ? 0.2 : 0.42) * k }); if (!far) hiss(v, t, { f: 3600, q: 0.8, dur: 0.025, a: 0.001, vol: 0.24 * k });
  };
  /* a ruff: the sticks let bounce up to the step */
  const ruff = (v, t, p, far) => { for (let i = 0; i < 6; i++) stroke(v, t + i * 0.066 + rnd(0, 0.004), p * 1.03, 0.2 + i * 0.07, far); };
  for (const far of [false, true]) { const n = far ? '_far' : '', rev = far ? 0.6 : 0.3; def('guard_drum' + n, 0.5, rev, (v, t, p) => stroke(v, t, p, 1, far)); def('guard_tap' + n, 0.4, rev, (v, t, p) => stroke(v, t, p * 1.05, 0.46, far)); def('guard_ruff' + n, 0.8, rev, (v, t, p) => ruff(v, t, p, far)); }
  /* eight poles, a hair apart */
  def('guard_ground', 0.9, 0.45, (v, t, p) => {
    for (let i = 0; i < 8; i++) { const a = t + rnd(0, 0.028); tone(v, a, { type: 'triangle', f: rnd(150, 205) * p, to: 88, dur: 0.12, a: 0.002, vol: 0.24 }); hiss(v, a, { f: rnd(1300, 2700), q: 1.6, dur: 0.045, a: 0.001, vol: 0.16 }); }
    tone(v, t, { f: 84 * p, to: 46, dur: 0.26, a: 0.003, vol: 0.5 });
  });
}
