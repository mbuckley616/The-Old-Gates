// What the cold sounds like (Session 3988; game/coldland.js). It is all your own body: breath, teeth, a heart. Unheard by anybody yet
export function coldSounds(def, { tone, hiss }) {
  /* one long breath let go */
  def('cold_breath', 1.2, 0.08, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 1500 * p, q: 0.9, dur: 0.35, a: 0.18, hump: 1, vol: 0.4 }); hiss(v, t + 0.42, { buf: 'pink', f: 1200 * p, to: 480, q: 0.8, dur: 0.7, a: 0.12, hump: 1, vol: 0.55 }); });
  /* a breath that shakes on its way in, and the teeth at the end of it */
  def('cold_shudder', 1.7, 0.08, (v, t, p) => {
    for (let i = 0; i < 7; i++) hiss(v, t + i * 0.085, { buf: 'pink', f: (1000 + i * 130) * p, to: (1250 + i * 130) * p, q: 1.1, dur: 0.075, a: 0.02, hump: 1, vol: 0.34 + 0.05 * i });
    for (let i = 0; i < 9; i++) tone(v, t + 0.66 + i * 0.062 + Math.random() * 0.012, { type: 'triangle', f: (1750 + Math.random() * 500) * p, to: 1100, dur: 0.022, a: 0.001, vol: 0.2 + 0.14 * Math.random() });
    hiss(v, t + 1.2, { buf: 'pink', f: 1300 * p, to: 560, q: 0.8, dur: 0.42, a: 0.06, vol: 0.4 });
  });
  /* the sea shutting on you: the slap of it, and the breath it knocks in */
  def('cold_plunge', 1.7, 0.05, (v, t, p) => { hiss(v, t, { f: 1700 * p, to: 420, q: 0.5, dur: 0.22, vol: 0.8 }); tone(v, t, { f: 88 * p, to: 38, dur: 0.4, vol: 0.7 }); [1318, 1397].forEach((f) => tone(v, t + 0.02, { f: f * p, to: f * 0.98, dur: 0.9, a: 0.01, vol: 0.06 })); for (let i = 0; i < 3; i++) hiss(v, t + 0.28 + i * 0.3, { buf: 'pink', f: 1000 * p, to: 2300 * p, q: 1, dur: 0.2, a: 0.1, hump: 1, vol: 0.75 - 0.12 * i }); });
  /* the heart, from inside, slowing no more */
  def('cold_heart', 0.5, 0, (v, t) => { tone(v, t, { f: 66, to: 42, dur: 0.13, a: 0.01, vol: 0.9 }); tone(v, t + 0.16, { f: 57, to: 37, dur: 0.15, a: 0.01, vol: 0.6 }); });
}
