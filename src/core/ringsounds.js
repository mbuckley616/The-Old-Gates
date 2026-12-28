// The five rings heard (Session 3837; world/fiverings-live.js). Each has a note of its own, struck as one flies through it and held for as long as the
// flight goes on, so that the five sound together at the end of it: D, A, D, F sharp, A, each over the last. It is glass, wind and a low string, no player's.
export const NOTES = [146.83, 220, 293.66, 369.99, 440];
export function ringSounds(def, KIT) {
  const { tone, hiss } = KIT;
  const strike = (v, t, f, vol, dur) => { for (const [r, k, d] of [[1, 1, 1], [2, 0.42, 0.7], [3.01, 0.2, 0.45], [4.98, 0.09, 0.25], [0.5, 0.5, 1]]) tone(v, t, { f: f * r, dur: dur * d, a: 0.006, vol: vol * k }); };
  NOTES.forEach((f, i) => def('ring_note' + i, 4.5, 0.55, (v, t) => { strike(v, t, f, 0.34, 4); tone(v, t, { type: 'triangle', f: f / 2, dur: 1.2, a: 0.02, vol: 0.3 }); hiss(v, t, { f: 500, to: 2600, q: 0.9, dur: 0.5, a: 0.12, vol: 0.4 }); hiss(v, t + 0.35, { f: 2200, to: 500, q: 0.7, dur: 1.1, a: 0.05, vol: 0.26 }); }));
  /* one that goes dark again */
  def('ring_out', 1.6, 0.4, (v, t, p) => { tone(v, t, { f: 220 * p, to: 146 * p, dur: 1.2, a: 0.03, vol: 0.2 }); hiss(v, t, { f: 900, to: 260, q: 1, dur: 0.8, a: 0.05, vol: 0.14 }); });
  /* all five, and the great air getting up out of the sea */
  def('ring_all', 9, 0.6, (v, t) => {
    NOTES.forEach((f, i) => { strike(v, t + i * 0.09, f, 0.24, 6.5); tone(v, t + 0.2, { type: 'triangle', f: f / 2, dur: 5.5, a: 0.9, vol: 0.09 }); }); strike(v, t + 0.6, 587.33, 0.18, 5); strike(v, t + 0.75, 739.99, 0.12, 5);
    tone(v, t, { f: 36.7, to: 73.4, dur: 4.5, a: 1.4, vol: 0.6 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 120, to: 700, q: 0.8, dur: 4.5, a: 1.8, vol: 0.9 }); hiss(v, t + 0.8, { f: 320, to: 1900, q: 0.8, dur: 4, a: 1.6, vol: 0.4 });
  });
  /* the notes that go on, by how many are lit (`k`: that many fifths of 1) */
  KIT.held('rings', { level: 0.16, wet: 0.5, fade: 0.5,
    build(root, L, { ctx, gainTo, lfo }) { L.of = []; const all = []; NOTES.forEach((f, i) => { const g = gainTo(0, root); L.of.push(g.gain); for (const [r, k] of [[1, 0.5], [1.004, 0.4], [2, 0.12]]) { const o = ctx.createOscillator(); o.type = r === 2 ? 'sine' : 'triangle'; o.frequency.value = f * r; o.connect(gainTo(k, g)); o.start(); all.push(o); } all.push(lfo(0.17 + i * 0.05, 0.1, root.gain)); }); return all; },
    tone(L, k, now) { L.of.forEach((g, i) => g.setTargetAtTime(k * 5 > i + 0.5 ? 0.24 : 0, now, 0.35)); } });
}
