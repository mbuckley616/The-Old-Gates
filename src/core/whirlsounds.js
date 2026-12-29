// The whirl off the Mark (Session 4014; world/mark-shore-whirl.js), heard. Made in code, and importing nothing of the world.
const j = () => 0.94 + Math.random() * 0.12;
export function whirlSounds(KIT) {
  const { def, tone, hiss } = KIT;
  /* it itself: a great deal of water going down a hole. Deep, and going round: the near side of it is always coming and always gone. `k`: how near its throat, which is a hoarser and a higher thing */
  KIT.held('whirl', { level: 0.5, wet: 0.2, fade: 1.2,
    build(root, L, { biq, gainTo, loopSrc, lfo, NOISE }) { const turn = gainTo(0.75, root), low = biq('lowpass', 150, 0.8, gainTo(1.5, turn)), mid = biq('bandpass', 330, 0.7, gainTo(0.9, turn)), top = gainTo(0.0, turn), hush = biq('bandpass', 1500, 0.5, top); L.mid = mid.frequency; L.top = top.gain; return [loopSrc(NOISE.brown, low, 0.8), loopSrc(NOISE.pink, mid, 0.9), loopSrc(NOISE.pink, hush, 1.1), lfo(0.31, 0.22, turn.gain), lfo(0.113, 0.12, turn.gain)]; },
    tone(L, k, now) { L.mid.setTargetAtTime(300 + 420 * k, now, 0.4); L.top.setTargetAtTime(0.75 * k, now, 0.4); } });
  /* one it has taken: under, and the roar gone to a thud */
  def('whirl_take', 2.6, 0.3, (v, t, p) => { p *= j(); hiss(v, t, { buf: 'pink', f: 1500 * p, to: 180, q: 0.6, dur: 1.0, a: 0.03, vol: 1 }); hiss(v, t + 0.4, { buf: 'brown', ft: 'lowpass', f: 420, to: 120, q: 0.7, dur: 2.0, a: 0.2, vol: 0.9 }); tone(v, t + 0.2, { f: 88 * p, to: 34, dur: 1.5, a: 0.1, vol: 0.7 }); for (let i = 0; i < 6; i++) tone(v, t + 0.7 + i * 0.2 * j(), { f: 190 + 160 * Math.random(), to: 420, dur: 0.1, a: 0.02, hump: 1, vol: 0.14 }); });
  /* a cask got hold of and stove in */
  def('whirl_cask', 0.8, 0.12, (v, t, p) => { p *= j(); hiss(v, t, { f: 1700 * p, q: 1.2, dur: 0.07, vol: 0.9 }); tone(v, t, { type: 'triangle', f: 210 * p, to: 96, dur: 0.24, a: 0.002, vol: 0.8 }); hiss(v, t + 0.06, { buf: 'pink', f: 900, to: 500, q: 0.7, dur: 0.6, a: 0.05, vol: 0.45 }); });
}
