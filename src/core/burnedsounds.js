// What is heard in the burned village besides the wind (Session 3687; world/burned.js): a burnt beam settling, a crack or two in the
// wood and what was lying on it coming down after. Made in code from the audio's own parts; nobody has heard it.
const rnd = (a, b) => a + Math.random() * (b - a);
export function burnedSounds(def, { tone, hiss }) {
  /* the one bird, when it is over (Session 3690): a robin's few notes, thin, with a rest in them */
  def('burned_bird', 3.2, 0.03, (v, t, p) => {
    for (const [at, a, b, d, k] of [[0, 3900, 3500, 0.16, 1], [0.2, 4300, 4700, 0.09, 0.7], [0.32, 4650, 3300, 0.24, 0.9], [1.25, 3300, 3450, 0.2, 0.8], [1.5, 5000, 4200, 0.07, 0.5], [1.6, 4900, 4100, 0.07, 0.5], [1.72, 3700, 2900, 0.34, 0.8]]) tone(v, t + at, { f: a * p, to: b * p, dur: d, a: 0.02, hump: 1, vol: 0.16 * k });
  });
  def('burned_settle', 2.6, 0.4, (v, t, p) => {
    for (let i = 0; i < 3; i++) hiss(v, t + i * rnd(0.05, 0.16), { f: rnd(1500, 2600) * p, q: 1.6, dur: 0.03, a: 0.001, vol: 0.4 / (i + 1) });
    tone(v, t + 0.22, { type: 'triangle', f: 104 * p, to: 58, dur: 0.3, a: 0.004, vol: 0.5 }); tone(v, t + 0.5, { type: 'triangle', f: 82 * p, to: 46, dur: 0.36, a: 0.004, vol: 0.34 });
    hiss(v, t + 0.24, { buf: 'brown', ft: 'lowpass', f: 900, to: 240, q: 0.5, dur: 1.5, a: 0.02, vol: 0.7 });
    for (let i = 0; i < 9; i++) hiss(v, t + 0.35 + rnd(0, 1.5), { f: rnd(700, 2400) * p, q: 2.2, dur: 0.035, a: 0.001, vol: rnd(0.05, 0.16) });
  });
  /* the two doors (Session 3790). Edna's: it grinds on the step, a board cracks, and it goes */
  def('door_give', 1.6, 0.2, (v, t, p) => {
    for (let i = 0; i < 7; i++) hiss(v, t + 0.05 + i * rnd(0.08, 0.1), { f: rnd(380, 760) * p, q: 3.5, dur: 0.12, a: 0.01, vol: rnd(0.14, 0.3) });
    tone(v, t + 0.08, { type: 'sawtooth', f: 74 * p, to: 112, dur: 0.6, a: 0.06, vol: 0.12 });
    for (const [at, k] of [[0.62, 1], [0.7, 0.6], [0.78, 0.8]]) { hiss(v, t + at, { f: 1900 * p, q: 1.4, dur: 0.035, a: 0.001, vol: 0.55 * k }); tone(v, t + at, { type: 'triangle', f: 210 * p, to: 90, dur: 0.07, a: 0.001, vol: 0.4 * k }); }
  });
  def('door_down', 1.8, 0.1, (v, t, p) => {
    tone(v, t, { type: 'triangle', f: 96 * p, to: 44, dur: 0.42, a: 0.002, vol: 0.95 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 1500, to: 260, q: 0.5, dur: 0.6, a: 0.002, vol: 0.9 });
    tone(v, t + 0.13, { type: 'triangle', f: 150 * p, to: 80, dur: 0.12, a: 0.002, vol: 0.35 }); for (let i = 0; i < 7; i++) hiss(v, t + 0.12 + rnd(0, 0.9), { f: rnd(900, 2600) * p, q: 2.4, dur: 0.03, a: 0.001, vol: rnd(0.05, 0.16) });
  });
  /* the oratory's: a fist on stone, three times; then, a good while after, a heavy bar out of its hooks and stood against the wall; then the slab itself */
  def('door_knock', 1.2, 0.1, (v, t, p) => { for (const [at, k] of [[0, 0.85], [0.3, 1], [0.6, 0.9]]) { tone(v, t + at, { type: 'triangle', f: 168 * p, to: 92, dur: 0.1, a: 0.001, vol: 0.7 * k }); hiss(v, t + at, { buf: 'brown', ft: 'lowpass', f: 1100, to: 400, q: 0.6, dur: 0.09, a: 0.001, vol: 0.55 * k }); } });
  def('bar_drawn', 1.6, 0.1, (v, t, p) => {
    for (let i = 0; i < 6; i++) hiss(v, t + i * 0.085, { f: rnd(420, 620) * p, q: 2.6, dur: 0.1, a: 0.015, vol: 0.2 }); tone(v, t + 0.52, { f: 640 * p, to: 610, dur: 0.16, a: 0.001, vol: 0.12 });
    for (const [at, k] of [[0.52, 0.7], [0.86, 1]]) { tone(v, t + at, { type: 'triangle', f: 128 * p, to: 74, dur: 0.16, a: 0.002, vol: 0.6 * k }); hiss(v, t + at, { buf: 'brown', ft: 'lowpass', f: 800, to: 300, q: 0.6, dur: 0.13, a: 0.002, vol: 0.5 * k }); }
  });
  def('stone_door', 1.8, 0.2, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420 * p, to: 200, q: 0.8, dur: 1.1, a: 0.15, vol: 0.95 }); for (let i = 0; i < 9; i++) hiss(v, t + i * 0.1, { f: rnd(260, 520) * p, q: 3, dur: 0.11, a: 0.02, vol: rnd(0.08, 0.18) }); });
}
