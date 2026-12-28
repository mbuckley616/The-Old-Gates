// The island that breathes, heard (Session 3854; world/seaisle-live.js). The breath is under hearing more than in it: two very low notes that beat slowly against each other, and
// air moving somewhere large. It is what goes quiet first.
const j = () => 0.94 + Math.random() * 0.12;
export function isleSounds(def, KIT) {
  const { tone, hiss } = KIT;
  /* the breath let go at the low end: wind in a long wet throat, and the drops coming down after it */
  def('isle_blow', 6.5, 0.25, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 150 * p, to: 95, q: 0.8, dur: 4.6, a: 0.9, hump: 1, vol: 0.462 }); hiss(v, t + 0.1, { buf: 'pink', f: 420 * p, to: 210, q: 0.9, dur: 3.8, a: 0.7, hump: 1, vol: 0.21 }); tone(v, t, { f: 38 * p, to: 29, dur: 4.6, a: 1.1, hump: 1, vol: 0.21 }); hiss(v, t + 2.2, { buf: 'pink', f: 2400 * p, to: 1500, q: 0.6, dur: 3.4, a: 1.1, hump: 1, vol: 0.042 }); });
  /* the last one drawn in, and kept */
  def('isle_draw', 7.5, 0.3, (v, t) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 70, to: 260, q: 1.1, dur: 6.2, a: 5, vol: 0.48 }); hiss(v, t + 0.5, { buf: 'pink', f: 180, to: 520, q: 1.4, dur: 5.6, a: 4.6, vol: 0.136 }); tone(v, t, { f: 27, to: 41, dur: 6.2, a: 5, vol: 0.22 }); });
  /* the pool going down through the floor of it */
  def('isle_drain', 7, 0.2, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300 * p, to: 700, q: 1.6, dur: 6, a: 1, hump: 1, vol: 0.35 }); for (let i = 0; i < 30; i++) { const q = 0.3 + i * 0.19 * j() + (i > 20 ? 0.12 : 0), f = 150 + 130 * Math.random() + i * 5; tone(v, t + q, { f: f * p, to: f * 1.9, dur: 0.11, a: 0.02, hump: 1, vol: 0.091 }); } });
  /* what it does as it goes: no voice, only the weight of it moved */
  def('isle_go', 11, 0.6, (v, t, p) => { tone(v, t, { type: 'triangle', f: 44 * p, to: 25, dur: 8.6, a: 2.6, hump: 1, vol: 0.383 }); tone(v, t + 0.4, { f: 57.5 * p, to: 33, dur: 8, a: 2.2, hump: 1, vol: 0.203 }); tone(v, t + 0.9, { f: 88 * p, to: 49, dur: 6.5, a: 2.4, hump: 1, vol: 0.059 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 90, to: 200, q: 0.7, dur: 9, a: 2.5, hump: 1, vol: 0.45 }); });
  /* and the sea shutting over the last of it */
  def('isle_shut', 9, 0.5, (v, t, p) => { tone(v, t, { f: 62 * p, to: 24, dur: 2.6, a: 0.05, vol: 0.54 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 900, to: 160, q: 0.5, dur: 5.5, a: 0.25, vol: 0.78 }); hiss(v, t + 0.5, { buf: 'pink', f: 1500 * p, to: 500, q: 0.4, dur: 7.5, a: 1.2, hump: 1, vol: 0.24 }); });
  def('isle_pick', 0.7, 0.08, (v, t, p) => { hiss(v, t, { f: 1700 * p, to: 800, q: 1.2, dur: 0.12, vol: 0.28 }); tone(v, t + 0.06, { f: 210 * p, to: 120, dur: 0.08, vol: 0.2 }); hiss(v, t + 0.16, { buf: 'pink', f: 2600 * p, q: 0.8, dur: 0.3, a: 0.05, hump: 1, vol: 0.1 }); });
  /* `k`: where the breath is, 0 let go, 1 drawn in. The two notes stand a fifth of a hertz to one apart, so it comes and goes by itself */
  KIT.held('isle_breath', { level: 0.14, wet: 0.12, fade: 1.6,
    build(root, L, { ctx, biq, gainTo, loopSrc, NOISE }) { const all = [], osc = (f, k) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(gainTo(k, root)); o.start(); all.push(o); return o.frequency; }; L.f = [osc(31, 0.55), osc(31.4, 0.5), osc(62.3, 0.16)]; L.air = biq('lowpass', 110, 0.8, gainTo(0.8, root)); all.push(loopSrc(NOISE.brown, L.air)); return all; },
    tone(L, k, now) { L.f[0].setTargetAtTime(29 + 5 * k, now, 0.8); L.f[1].setTargetAtTime(29.35 + 5.2 * k, now, 0.8); L.f[2].setTargetAtTime(58.4 + 10 * k, now, 0.8); L.air.frequency.setTargetAtTime(70 + 130 * k, now, 0.6); } });
  /* the sea coming up it */
  KIT.held('isle_rush', { level: 0.38, wet: 0.2, fade: 0.9,
    build(root, L, { biq, gainTo, loopSrc, NOISE }) { L.a = biq('lowpass', 420, 0.5, gainTo(1, root)); L.b = biq('bandpass', 1100, 0.6, gainTo(0.28, root)); return [loopSrc(NOISE.brown, L.a), loopSrc(NOISE.pink, L.b)]; },
    tone(L, k, now) { L.a.frequency.setTargetAtTime(260 + 700 * k, now, 0.5); L.b.frequency.setTargetAtTime(600 + 1100 * k, now, 0.5); } });
}
