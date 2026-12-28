// What the small things on the roads need that the game had no sound for (Session 3870; world/roadside.js): a paper wheel thrown round, eight small bells up a
// scale for the eight of them, and what goes with the bearers, who say nothing.
export function roadSounds(def, KIT) {
  const { tone, hiss, trem } = KIT;
  def('road_whirr', 1.1, 0.1, (v, t) => { for (let i = 0; i < 14; i++) hiss(v, t + 0.9 * Math.pow(i / 14, 1.5), { buf: 'pink', ft: 'bandpass', f: 1500 - i * 40, q: 2.5, dur: 0.035, a: 0.004, vol: 0.5 * (1 - i / 15) }); });
  [0, 2, 4, 7, 9, 12, 14, 16].forEach((n, i) => { const f = 784 * Math.pow(2, n / 12); def('road_chime_' + i, 1.6, 0.35, (v, t) => { tone(v, t, { type: 'sine', f, dur: 1.4, a: 0.004, vol: 0.2 }); tone(v, t, { type: 'sine', f: f * 2.76, dur: 0.5, a: 0.002, vol: 0.05 }); }); });
  def('road_bearers', 7, 0.6, (v, t) => { for (const [f, g] of [[146.8, 0.16], [220, 0.12], [293.7, 0.07], [349.2, 0.05]]) tone(v, t, { type: 'triangle', f, to: f * 0.995, dur: 6.5, a: 2.4, hump: 1, vol: g }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 420, q: 0.8, dur: 6, a: 2.5, vol: 0.12, dest: trem(v, t, 6, 0.6, 0.5) }); });
  /* the six of Session 3900: a stick on a stick and a stick on a bucket; five small bells of the wood's own making, none quite in tune; salt underfoot; a very big
     snail; glass that touches glass in straw; chalk; a wing going over; and a crust broken */
  def('road_stick', 0.2, 0.06, (v, t, p) => { tone(v, t, { type: 'triangle', f: 620 * p, to: 420 * p, dur: 0.07, a: 0.001, vol: 0.4 }); hiss(v, t, { f: 1900 * p, q: 1.6, dur: 0.04, a: 0.001, vol: 0.6 }); });
  def('road_clonk', 0.45, 0.1, (v, t, p) => { tone(v, t, { type: 'sine', f: 236 * p, to: 190 * p, dur: 0.24, a: 0.001, vol: 0.6 }); tone(v, t, { type: 'triangle', f: 505 * p, to: 455 * p, dur: 0.1, a: 0.001, vol: 0.25 }); hiss(v, t, { f: 950 * p, q: 1.5, dur: 0.05, a: 0.001, vol: 0.6 }); });
  [1244, 1397, 1108, 1568, 1319].forEach((f, i) => def('road_bell_' + i, 1.9, 0.45, (v, t) => { tone(v, t, { type: 'sine', f, dur: 1.7, a: 0.002, vol: 0.18 }); tone(v, t, { type: 'sine', f: f * 1.487, dur: 0.9, a: 0.002, vol: 0.08 }); tone(v, t, { type: 'sine', f: f * 2.71, dur: 0.35, a: 0.001, vol: 0.05 }); hiss(v, t, { f: 4200, q: 1.2, dur: 0.02, a: 0.001, vol: 0.14 }); }));
  def('road_salt', 0.4, 0.05, (v, t) => { for (let i = 0; i < 6; i++) hiss(v, t + i * 0.035, { ft: 'highpass', f: 3600 - i * 200, q: 0.7, dur: 0.07, a: 0.006, vol: 0.4 * (1 - i / 8) }); });
  def('road_snail', 0.9, 0.12, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'bandpass', f: 260 * p, to: 520 * p, q: 3, dur: 0.75, a: 0.25, hump: 1, vol: 1.5 }); for (let i = 0; i < 5; i++) tone(v, t + 0.1 + i * 0.12, { type: 'sine', f: (210 + i * 45) * p, to: (330 + i * 40) * p, dur: 0.05, a: 0.01, vol: 0.12 }); });
  def('road_glass', 0.5, 0.15, (v, t, p) => { [2350, 3120, 2790].forEach((f, i) => tone(v, t + i * 0.07, { type: 'sine', f: f * p, dur: 0.3, a: 0.001, vol: 0.1 - i * 0.02 })); });
  def('road_chalk', 0.26, 0.05, (v, t, p) => hiss(v, t, { f: 2900 * p, to: 2300 * p, q: 3.2, dur: 0.2, a: 0.03, hump: 1, vol: 0.55 }));
  def('road_owl', 1.3, 0.1, (v, t) => { for (let i = 0; i < 3; i++) hiss(v, t + i * 0.36, { buf: 'pink', ft: 'lowpass', f: 420, to: 240, q: 0.7, dur: 0.32, a: 0.13, hump: 1, vol: 0.5 - i * 0.1 }); });
  def('road_bread', 0.35, 0.05, (v, t) => { for (let i = 0; i < 7; i++) hiss(v, t + i * 0.028 + (i % 3) * 0.009, { f: 1500 + (i * 517) % 1400, q: 2, dur: 0.022, a: 0.001, vol: 0.5 }); });
}
