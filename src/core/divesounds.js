// What is heard under water (Session 3614; game/diving.js, on the diving test's links alone). Synthesised as every sound of the
// game's is: `def` and the primitives are the audio's own, handed in (core/audio.js). Under water the ear is shut: the world over
// it is a dull rumble (UNDER.water there), and what is near is your own body: the water you push, your heart. Every level is a first guess.
const j = () => 0.93 + Math.random() * 0.14;
export function diveSounds(def, { tone, hiss, trem, filt }) {
  const blobs = (v, t, n, over, lo, hi, vol) => { for (let i = 0; i < n; i++) { const f = lo + Math.random() * (hi - lo); tone(v, t + Math.random() * over, { f, to: f * (1.5 + Math.random() * 0.8), dur: 0.05 + Math.random() * 0.06, a: 0.008, vol: vol * (0.4 + Math.random() * 0.6) }); } };
  /* the head goes under: a short wash that shuts, and the air it takes down with it */
  def('dive_in', 1.1, 0.1, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 2600 * p, to: 240, q: 0.6, dur: 0.5, a: 0.03, vol: 0.7 }); blobs(v, t + 0.12, 12, 0.7, 260, 700, 0.11); });
  /* fallen in from a height: the slap, the weight of it, and a long rush of bubbles */
  def('plunge', 1.9, 0.16, (v, t, p) => { hiss(v, t, { f: 1500 * p, to: 500, q: 0.5, dur: 0.16, vol: 0.9 }); tone(v, t, { f: 96 * p, to: 36, dur: 0.42, vol: 0.7 }); hiss(v, t + 0.06, { buf: 'brown', ft: 'lowpass', f: 900, to: 170, q: 0.6, dur: 1.2, a: 0.05, vol: 1 }); blobs(v, t + 0.15, 30, 1.3, 180, 760, 0.12); });
  def('stroke_under', 0.8, 0.05, (v, t, p) => hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260 * p * j(), to: 520, q: 0.8, dur: 0.6, a: 0.22, hump: 1, vol: 0.9 }));
  /* the heart, as it is heard from inside */
  def('heart_under', 0.5, 0, (v, t) => { tone(v, t, { f: 62, to: 40, dur: 0.13, a: 0.012, vol: 0.85 }); tone(v, t + 0.17, { f: 54, to: 36, dur: 0.15, a: 0.012, vol: 0.55 }); });
  /* the breath got back: a great one, drawn in through the mouth; and a small one */
  def('gasp', 1.4, 0.08, (v, t, p) => { hiss(v, t + 0.04, { buf: 'pink', f: 900 * p, to: 2300 * p, q: 0.9, dur: 0.5, a: 0.3, hump: 1, vol: 0.85 }); hiss(v, t + 0.72, { buf: 'pink', f: 1100 * p, to: 520, q: 0.8, dur: 0.5, a: 0.08, vol: 0.4 }); });
  def('breath_in', 0.7, 0.05, (v, t, p) => hiss(v, t + 0.03, { buf: 'pink', f: 1000 * p, to: 1900 * p, q: 0.9, dur: 0.34, a: 0.18, hump: 1, vol: 0.45 }));
  /* water swallowed */
  def('gulp', 0.9, 0.05, (v, t, p) => { tone(v, t, { f: 150 * p, to: 330, dur: 0.12, a: 0.02, vol: 0.5 }); tone(v, t + 0.15, { f: 120 * p, to: 250, dur: 0.14, a: 0.02, vol: 0.4 }); blobs(v, t + 0.1, 14, 0.6, 220, 620, 0.12); });
  /* the power: let go, and spent */
  def('spear_go', 1.2, 0.3, (v, t, p) => { tone(v, t, { f: 82 * p, to: 196, dur: 0.35, a: 0.03, vol: 0.5 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 300, to: 1700 * p, q: 1, dur: 0.6, a: 0.1, hump: 1, vol: 0.9 }); [392, 587].forEach((f, i) => tone(v, t + 0.04 * i, { type: 'triangle', f: f * p, to: f * 1.5, dur: 0.5, a: 0.08, hump: 1, vol: 0.07 })); });
  def('spear_end', 0.8, 0.2, (v, t, p) => hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1300 * p, to: 200, q: 0.8, dur: 0.6, vol: 0.6 }));
}
