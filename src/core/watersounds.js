// What a fight in the water sounds like (Session 3920; game/waterfight.js). Under it everything is dull: a push of water, a thud with no ring in it. Unheard by anybody yet
export function waterSounds(def, { tone, hiss }) {
  const blobs = (v, t, n, over, lo, hi, vol) => { for (let i = 0; i < n; i++) { const f = lo + Math.random() * (hi - lo); tone(v, t + Math.random() * over, { f, to: f * (1.5 + Math.random() * 0.8), dur: 0.05 + Math.random() * 0.06, a: 0.008, vol: vol * (0.4 + Math.random() * 0.6) }); } };
  def('thrust_under', 0.8, 0.07, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300 * p, to: 760 * p, q: 0.9, dur: 0.34, a: 0.12, hump: 1, vol: 1 }); blobs(v, t + 0.12, 9, 0.4, 260, 640, 0.09); });
  def('thrust_water', 0.7, 0.08, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 700 * p, to: 1500 * p, q: 0.7, dur: 0.24, a: 0.08, hump: 1, vol: 0.6 }); hiss(v, t + 0.12, { buf: 'pink', ft: 'lowpass', f: 1900, to: 500, q: 0.6, dur: 0.3, vol: 0.45 }); });
  def('thud_under', 0.7, 0.08, (v, t, p) => { tone(v, t, { f: 104 * p, to: 44, dur: 0.2, a: 0.004, vol: 0.95 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 520 * p, to: 160, q: 0.8, dur: 0.24, vol: 0.9 }); blobs(v, t + 0.05, 7, 0.3, 200, 480, 0.08); });
  def('kick_under', 0.9, 0.07, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 240 * p, to: 900 * p, q: 0.8, dur: 0.5, a: 0.06, hump: 1, vol: 1 }); blobs(v, t + 0.08, 14, 0.5, 220, 620, 0.09); });
  def('string_under', 0.7, 0.04, (v, t, p) => { tone(v, t, { type: 'triangle', f: 92 * p, to: 58, dur: 0.16, a: 0.004, vol: 0.55 }); blobs(v, t + 0.06, 8, 0.35, 300, 620, 0.09); });
  def('fizz_under', 0.9, 0.08, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 2200 * p, to: 420, q: 0.7, dur: 0.5, a: 0.01, vol: 0.55 }); blobs(v, t, 16, 0.6, 320, 900, 0.09); });
}
