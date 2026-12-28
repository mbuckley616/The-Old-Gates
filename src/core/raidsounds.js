// The raider's iron and her men's hands (Session 3911; world/searaid.js): made in code, and importing nothing of the world.
const j = () => 0.95 + Math.random() * 0.1;
export function raidSounds(KIT) {
  const { def, tone, hiss, filt } = KIT;
  /* a heavy iron sent off with its rope running out after it */
  def('raid_iron', 1.4, 0.3, (v, t, p) => { p *= j(); tone(v, t, { type: 'sawtooth', f: 120 * p, to: 70 * p, dur: 0.18, vol: 0.35, dest: filt(v, 'lowpass', 500, 0.8) }); hiss(v, t, { f: 900 * p, q: 0.7, dur: 0.35, a: 0.05, hump: 1, vol: 0.5 }); for (let i = 0; i < 12; i++) hiss(v, t + 0.1 + i * 0.075, { f: (1500 - i * 50) * p * j(), q: 2.5, dur: 0.05, vol: 0.16 }); });
  /* and home, in oak: a crack, the plank's own note, the rope taking the weight */
  def('raid_bite', 1.8, 0.35, (v, t, p) => { p *= j(); hiss(v, t, { f: 2600 * p, q: 0.8, dur: 0.04, vol: 0.9 }); tone(v, t, { f: 96 * p, to: 52 * p, dur: 0.4, a: 0.002, vol: 0.9 }); tone(v, t, { type: 'triangle', f: 240 * p, to: 190 * p, dur: 0.16, a: 0.002, vol: 0.4 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, q: 0.7, dur: 0.35, vol: 0.7 }); const F = filt(v, 'bandpass', 420 * p, 5); for (const q of [0.35, 0.6, 0.95]) tone(v, t + q, { type: 'sawtooth', f: 62 * p * j(), to: 78 * p, dur: 0.24, a: 0.06, hump: 1, vol: 0.32, dest: F }); });
  /* hauled: the rope groans */
  def('raid_haul', 1.3, 0.25, (v, t, p) => { p *= j(); const F = filt(v, 'bandpass', 380 * p, 6); F.frequency.linearRampToValueAtTime(560 * p, t + 1); tone(v, t, { type: 'sawtooth', f: 48 * p, to: 71 * p, dur: 1.1, a: 0.2, hump: 1, vol: 0.6, dest: F }); hiss(v, t, { buf: 'pink', f: 700 * p, q: 3, dur: 1.0, a: 0.3, hump: 1, vol: 0.14 }); });
  /* a blade at the rope, a few of its strands gone */
  def('raid_saw', 0.4, 0.15, (v, t, p) => { p *= j(); hiss(v, t, { f: 1900 * p, q: 1.4, dur: 0.2, a: 0.04, hump: 1, vol: 0.5 }); hiss(v, t + 0.17, { f: 3200 * p, q: 3, dur: 0.03, vol: 0.4 }); });
  /* and through it */
  def('raid_cut', 1.2, 0.3, (v, t, p) => { p *= j(); hiss(v, t, { f: 3000 * p, q: 1, dur: 0.05, vol: 0.8 }); tone(v, t, { type: 'triangle', f: 210 * p, to: 88 * p, dur: 0.35, a: 0.002, vol: 0.6 }); hiss(v, t + 0.04, { f: 1200 * p, q: 0.8, dur: 0.5, a: 0.06, hump: 1, vol: 0.34 }); });
  /* hands and boots on your rail */
  def('raid_grab', 0.6, 0.25, (v, t, p) => { p *= j(); for (const [q, k] of [[0, 1], [0.07, 0.7], [0.22, 0.5]]) { tone(v, t + q, { f: 130 * p * j(), to: 84 * p, dur: 0.12, a: 0.002, vol: 0.5 * k }); hiss(v, t + q, { buf: 'brown', ft: 'lowpass', f: 700, q: 0.7, dur: 0.1, vol: 0.5 * k }); } });
  /* the two hulls come together, and lie against one another */
  def('raid_hulls', 3, 0.45, (v, t, p) => { p *= j(); for (const [q, k] of [[0, 1], [0.32, 0.45]]) { tone(v, t + q, { f: 58 * p, to: 34 * p, dur: 0.7, a: 0.004, vol: 1 * k }); hiss(v, t + q, { buf: 'brown', ft: 'lowpass', f: 300, q: 0.7, dur: 0.7, vol: 0.9 * k }); } const F = filt(v, 'bandpass', 300 * p, 5); tone(v, t + 0.5, { type: 'sawtooth', f: 44 * p, to: 58 * p, dur: 1.8, a: 0.4, hump: 1, vol: 0.45, dest: F }); });
}
