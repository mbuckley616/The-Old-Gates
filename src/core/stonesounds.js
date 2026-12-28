// The old stones heard (Session 3826). Michael, 27 Dec 2026, of a stone turned over: "A simple chime felt like it landed flat. There should be more of
// a dramatic 'whoa - this is something important that will give me power'."
//
// Two short pieces for the recorded players the battle music has (core/orchestra.js), written out below: `REVEAL`, as a stone is uncovered, and `GIFT`, as it
// is touched. Each is one long low breath in, and one arrival. The first arrives on a chord that is not finished (the fourth held where the third should be);
// the second begins on that chord and finishes it. Wind's are in D with violins going up over them; water's a third higher, in F, with a harp running down.
// Beside them, what is no instrument: the ground, the wind or the water drawn in, and the light going home. And `stone_hum`, what the ground does near one.
import { record, sound, stage } from './orchestra.js';

/* [player, when it begins, its note, how long, how hard, how it is bowed]: seconds from the moment's own beginning (fx/awaken.js, `BEAT`) */
const LOW = [['vc', 0, 38, 3.0, 0.42, { a: 1.1, swell: 1.5 }], ['vc', 0.3, 45, 2.7, 0.36, { a: 1, swell: 1.5 }], ['tb', 0.8, 38, 1.5, 0.3, { a: 0.9, swell: 1.6 }], ['choir', 0.5, 50, 1.6, 0.4], ['choir', 0.9, 57, 1.2, 0.4]];
export const REVEAL = [...LOW, ['roll', 0.9, 38, 1.3, 0.5], ['vn', 1.2, 69, 1.1, 0.3, { a: 0.8, swell: 1.5 }],
  ['bd', 2.2, 38, 1, 0.8], ['tp', 2.2, 38, 1, 0.7], ['bell', 2.2, 62, 3.5, 0.75], ['bell', 2.24, 69, 3.5, 0.5], ['vc', 2.2, 38, 2, 0.6, { a: 0.05, r: 1.4 }], ['vc', 2.2, 50, 1.9, 0.5, { a: 0.06, r: 1.4 }], ['hn', 2.2, 57, 1.5, 0.55, { r: 1.2 }], ['hn', 2.2, 55, 1.5, 0.45, { r: 1.2 }],
  ['choir', 2.05, 62, 1.7, 0.75], ['choir', 2.05, 67, 1.7, 0.7], ['choir', 2.05, 69, 1.7, 0.6], ['vn', 2.2, 74, 1.7, 0.36, { a: 0.3, r: 1.4 }], ['vn', 2.2, 81, 1.7, 0.28, { a: 0.4, r: 1.5 }]];
export const GIFT = [...LOW, ['choir', 0.4, 55, 1.7, 0.4], ['vn', 0.8, 67, 1.4, 0.3, { a: 0.8, swell: 1.7 }], ['vn', 1.3, 69, 1, 0.34, { a: 0.5, swell: 1.7 }], ['hn', 1.5, 57, 0.8, 0.4, { a: 0.5, swell: 1.5 }], ['roll', 1.0, 38, 1.4, 0.75],
  ['bd', 2.4, 38, 1, 1], ['tp', 2.4, 38, 1, 0.95], ['tp', 2.55, 45, 1, 0.5], ['vc', 2.4, 38, 2.2, 0.75, { a: 0.04, r: 1.6 }], ['vc', 2.4, 45, 2.1, 0.65, { a: 0.04, r: 1.6 }], ['tb', 2.4, 50, 1.7, 0.6, { r: 1.4 }], ['hn', 2.4, 54, 1.7, 0.7, { r: 1.4 }], ['hn', 2.4, 57, 1.7, 0.65, { r: 1.4 }],
  ['choir', 2.25, 62, 1.9, 0.85], ['choir', 2.25, 66, 1.9, 0.8], ['choir', 2.25, 69, 1.9, 0.75], ['choir', 2.25, 74, 1.9, 0.6], ['vn', 2.4, 74, 2, 0.5, { a: 0.1, r: 1.7 }], ['vn', 2.4, 78, 2, 0.44, { a: 0.14, r: 1.7 }], ['vn', 2.9, 81, 1.6, 0.36, { a: 0.3, r: 1.9 }],
  ['bell', 2.4, 62, 4, 0.9], ['bell', 2.46, 66, 4, 0.6], ['bell', 2.6, 74, 4, 0.55], ['bell', 3.0, 81, 3, 0.35]];
/* what each magic adds of its own, and how much higher the whole of it stands */
const OWN = {
  wind: { up: 0, reveal: [[1.5, 74], [1.68, 76], [1.86, 79], [2.04, 81]].map(([t, m]) => ['vn', t, m, 0.3, 0.32, { a: 0.06 }]), gift: [[1.6, 69], [1.75, 74], [1.9, 76], [2.05, 79], [2.2, 81]].map(([t, m]) => ['vn', t, m, 0.26, 0.4, { a: 0.05 }]) },
  water: { up: 3, reveal: [81, 79, 76, 74, 69, 67, 64, 62].map((m, i) => ['harp', 1.3 + i * 0.1, m, 1.6, 0.6]), gift: [50, 57, 62, 64, 67, 69, 74, 76, 79, 81, 86].map((m, i) => ['harp', 1.3 + i * 0.095, m, 1.6, 0.5 + i * 0.03]) },
};
const LEVEL = { reveal: 0.62, gift: 0.72 };
export const written = (kind, magic) => { const w = OWN[magic] || OWN.wind; return [...(kind === 'gift' ? GIFT : REVEAL), ...w[kind]].map(([i, t, m, d, v, o]) => [i, t, i === 'bd' ? m : m + w.up, d, v * LEVEL[kind] ** 0.6, o]); };
/* it is set going whole: nothing waits for it, and it is let ring where the moment is cut short */
export const perform = (S, t, kind, magic) => { for (const [i, at, m, d, v, o] of written(kind, magic)) sound(S, i, t + at, m, d, v, o); };

export function stoneSounds(def, KIT) {
  const { tone, hiss, filt, trem } = KIT, R = Math.random;
  const players = () => { const w = KIT.way && KIT.way(); if (!w) return null; record(w[0]); return stage(w[0], w[1], 'stones'); };
  /* the first time one is near: the players' notes are fetched, so that they are there for it */
  def('stone_near', 0.1, 0, () => { players(); });
  /* the ground: something large, far under, that turns; and the script waking, sign after sign, like a wall of small shutters */
  const under = (v, t, to, hard) => { tone(v, t, { f: 34, to: 52, dur: to, a: to * 0.7, hump: 1, vol: 0.55 * hard }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 90, to: 240, q: 1, dur: to, a: to * 0.8, vol: 0.8 * hard, dest: trem(v, t, to, 11, 0.4) }); };
  const signs = (v, t, n, secs, f0, f1, vol) => { for (let i = 0; i < n; i++) { const k = i / n; tone(v, t + secs * k ** 0.7 + R() * 0.02, { type: 'triangle', f: (f0 + (f1 - f0) * k) * (R() < 0.4 ? 1.5 : 1) * (0.99 + R() * 0.02), dur: 0.09, a: 0.002, vol: vol * (0.5 + 0.5 * R()) }); } };
  const drawn = { wind: (v, t, at, hard) => { hiss(v, t, { buf: 'pink', f: 260, to: 1500, q: 1.1, dur: at - 0.05, a: at * 0.85, vol: 0.55 * hard }); hiss(v, t + at, { buf: 'pink', f: 1700, to: 240, q: 0.7, dur: 1.3, a: 0.03, vol: 0.6 * hard }); },
    water: (v, t, at, hard) => { for (let i = 0; i < 26; i++) { const k = R(); tone(v, t + 0.5 + k * (at - 0.6), { f: 420 + 900 * R(), to: 900 + 900 * R(), dur: 0.06, a: 0.004, vol: 0.09 * hard * (0.4 + k) }); } hiss(v, t + 0.3, { buf: 'pink', ft: 'lowpass', f: 240, to: 1300, q: 0.8, dur: at - 0.3, a: at * 0.7, vol: 0.5 * hard }); hiss(v, t + at, { buf: 'pink', ft: 'lowpass', f: 2600, to: 300, q: 0.6, dur: 1.5, a: 0.02, vol: 0.55 * hard }); for (let i = 0; i < 18; i++) tone(v, t + at + 0.25 + R() * 1.1, { f: 900 + 1500 * R(), to: 500, dur: 0.05, a: 0.002, vol: 0.06 * hard }); } };
  for (const magic of ['wind', 'water']) {
    def('stone_reveal_' + magic, 5, 0.35, (v, t) => { const S = players(); if (S) perform(S, t, 'reveal', magic); under(v, t, 2.2, 0.8); signs(v, t + 0.7, 40, 1.5, 700, 1700, 0.05); drawn[magic](v, t, 2.2, 0.7); });
    def('stone_gift_' + magic, 6, 0.35, (v, t) => {
      const S = players(); if (S) perform(S, t, 'gift', magic); under(v, t, 2.35, 1); signs(v, t + 0.3, 46, 1.2, 600, 1900, 0.055); drawn[magic](v, t, 2.4, 0.9);
      hiss(v, t + 1.75, { f: 500, to: 5200, q: 1.3, dur: 0.62, a: 0.56, vol: 0.3 }); hiss(v, t + 2.4, { ft: 'highpass', f: 3800, q: 0.6, dur: 0.5, a: 0.002, vol: 0.16 });   /* all of it running back to the one place, and in */
    });
  }
  KIT.held('stone_hum', { level: 0.5, wet: 0.3, fade: 0.8,
    build(root, L, { ctx, biq, gainTo, loopSrc, lfo, NOISE }) {
      const low = biq('lowpass', 130, 0.9, root), sing = gainTo(0.05, root), osc = [[36.7, 0.5], [55, 0.34], [73.6, 0.2]].map(([f, g]) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(gainTo(g, low)); o.start(); return o; }), hi = [293.7, 440.6].map((f) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(sing); o.start(); return o; });
      L.sing = sing.gain; return [...osc, ...hi, loopSrc(NOISE.brown, gainTo(0.5, low), 0.5), lfo(0.21, 0.22, root.gain), lfo(0.13, 0.02, sing.gain)];
    },
    tone(L, k, now) { L.sing.setTargetAtTime(0.012 + 0.07 * k, now, 0.4); } });
}
