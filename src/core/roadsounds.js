// What the small things on the roads need that the game had no sound for (Session 3865; world/roadside.js): a paper wheel thrown round, eight small bells up a
// scale for the eight of them, and what goes with the bearers, who say nothing.
export function roadSounds(def, KIT) {
  const { tone, hiss, trem } = KIT;
  def('road_whirr', 1.1, 0.1, (v, t) => { for (let i = 0; i < 14; i++) hiss(v, t + 0.9 * Math.pow(i / 14, 1.5), { buf: 'pink', ft: 'bandpass', f: 1500 - i * 40, q: 2.5, dur: 0.035, a: 0.004, vol: 0.5 * (1 - i / 15) }); });
  [0, 2, 4, 7, 9, 12, 14, 16].forEach((n, i) => { const f = 784 * Math.pow(2, n / 12); def('road_chime_' + i, 1.6, 0.35, (v, t) => { tone(v, t, { type: 'sine', f, dur: 1.4, a: 0.004, vol: 0.2 }); tone(v, t, { type: 'sine', f: f * 2.76, dur: 0.5, a: 0.002, vol: 0.05 }); }); });
  def('road_bearers', 7, 0.6, (v, t) => { for (const [f, g] of [[146.8, 0.16], [220, 0.12], [293.7, 0.07], [349.2, 0.05]]) tone(v, t, { type: 'triangle', f, to: f * 0.995, dur: 6.5, a: 2.4, hump: 1, vol: g }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 420, q: 0.8, dur: 6, a: 2.5, vol: 0.12, dest: trem(v, t, 6, 0.6, 0.5) }); });
}
