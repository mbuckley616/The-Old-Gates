// The drowned town heard (Session 3818; world/seatown-live.js): its bell over the water, and the one that answers it from under.
export function townSounds(def, { tone, hiss }) {
  const toll = (v, t, f, vol, dur, dull) => { for (const [r, k, d] of [[0.5, 0.75, 1], [1, 1, 0.8], [1.19, 0.6, 0.62], [1.5, 0.42, 0.5], [2, 0.5, 0.4], [2.74, 0.24, 0.26], [3.76, 0.14, 0.16]]) { if (dull && r > 1.6) continue; tone(v, t, { f: f * r, to: f * r * 0.998, dur: dur * d, a: dull ? 0.07 : 0.004, vol: vol * k }); } };
  /* a church bell of a man's height, close by; and the stroke of its tongue */
  def('town_bell', 8.5, 0.6, (v, t, p) => { toll(v, t, 196 * p, 0.3, 8, false); hiss(v, t, { f: 1900, q: 1.2, dur: 0.05, vol: 0.35 }); tone(v, t, { f: 92, to: 70, dur: 0.3, vol: 0.4 }); }, true);
  /* the other: lower, with no edge to it, and it swells where that one strikes */
  def('town_answer', 8, 0.6, (v, t, p) => { toll(v, t, 130.8 * p, 0.5, 7, true); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 180, to: 90, q: 0.7, dur: 1.6, a: 0.3, vol: 0.4 }); }, true);
  def('town_rope', 0.9, 0.2, (v, t, p) => { hiss(v, t, { f: 700 * p, to: 300, q: 2, dur: 0.35, a: 0.08, vol: 0.4 }); tone(v, t + 0.1, { f: 120, to: 84, dur: 0.18, vol: 0.3 }); });
}
