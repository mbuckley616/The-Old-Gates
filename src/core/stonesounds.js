// The old stones heard (Session 3826; the voices and the machine, Session 3848: core/chant.js, which has his words for both). A stone turned over wakes to `stone_reveal_…`,
// a touched one gives to `stone_gift_…`, and a great gate's light, where one may walk in it (`lightInto`, game/earned.js), to the quicker `stone_light_…`; water's gate gives to `stone_gift_water` (Session 3874).
// Beside the chant, what is neither voice nor machine: the ground, the wind or the water drawn in, and let go. And `stone_hum`, what the ground does near one.
// Three versions, until Michael has chosen by ear: `&sound=a` on a link is mostly voices, `b` half and half (the one played with nothing said), `c` mostly machine.
import { query } from '../game/late.js';
import { play, ready, MIX, PICK } from './chant.js';
import { SLOW, BEAT } from '../fx/awakentimes.js';

const asked = query.get('sound'), mix = MIX[asked] ? asked : PICK, HOME = SLOW.to + BEAT.gift - SLOW.from - SLOW.of;   /* when a stone's light is home, by the clock */
/* how the chant stands to each magic: the wind's in D, the water's a tone lower, in C */
const UP = { wind: 0, water: -2 };

export function stoneSounds(def, KIT) {
  const { tone, hiss, trem } = KIT, R = Math.random;
  const chant = (o) => { const w = KIT.way && KIT.way(); if (w) play(w[0], w[1], w[0].currentTime + 0.02, { mix, ...o }); };
  /* the first time one is near: the room it sings in is made, so that the touch waits for nothing */
  def('stone_near', 0.1, 0, () => { const w = KIT.way && KIT.way(); if (w) ready(w[0]); });
  /* the ground: something large, far under, that turns */
  const under = (v, t, to, hard) => { tone(v, t, { f: 34, to: 52, dur: to, a: to * 0.7, hump: 1, vol: 0.55 * hard }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 90, to: 240, q: 1, dur: to, a: to * 0.8, vol: 0.8 * hard, dest: trem(v, t, to, 11, 0.4) }); };
  const drawn = { wind: (v, t, at, hard) => { hiss(v, t, { buf: 'pink', f: 260, to: 1500, q: 1.1, dur: at - 0.05, a: at * 0.85, vol: 0.55 * hard }); hiss(v, t + at, { buf: 'pink', f: 1700, to: 240, q: 0.7, dur: 1.3, a: 0.03, vol: 0.6 * hard }); },
    water: (v, t, at, hard) => { for (let i = 0; i < 26; i++) { const k = R(); tone(v, t + 0.5 + k * (at - 0.6), { f: 420 + 900 * R(), to: 900 + 900 * R(), dur: 0.06, a: 0.004, vol: 0.09 * hard * (0.4 + k) }); } hiss(v, t + 0.3, { buf: 'pink', ft: 'lowpass', f: 240, to: 1300, q: 0.8, dur: at - 0.3, a: at * 0.7, vol: 0.5 * hard }); hiss(v, t + at, { buf: 'pink', ft: 'lowpass', f: 2600, to: 300, q: 0.6, dur: 1.5, a: 0.02, vol: 0.55 * hard }); for (let i = 0; i < 18; i++) tone(v, t + at + 0.25 + R() * 1.1, { f: 900 + 1500 * R(), to: 500, dur: 0.05, a: 0.002, vol: 0.06 * hard }); } };
  for (const magic of ['wind', 'water']) {
    def('stone_reveal_' + magic, 5, 0.35, (v, t) => { chant({ kind: 'reveal', beat: BEAT.reveal, pulls: [0.7, 2.1, 3], up: UP[magic] }); under(v, t, BEAT.reveal, 0.6); drawn[magic](v, t, BEAT.reveal, 0.35); });
    for (const [name, B, pulls, secs] of [['gift', HOME, [SLOW.from, SLOW.to, SLOW.steps], 7], ['light', BEAT.gift, [1.1, 2.35, 3], 6]]) def('stone_' + name + '_' + magic, secs, 0.35, (v, t) => { chant({ beat: B, pulls, up: UP[magic] }); under(v, t, B - 0.05, 0.7); drawn[magic](v, t, B, 0.3); });
  }
  KIT.held('stone_hum', { level: 0.5, wet: 0.3, fade: 0.8,
    build(root, L, { ctx, biq, gainTo, loopSrc, lfo, NOISE }) {
      const low = biq('lowpass', 130, 0.9, root), sing = gainTo(0.05, root), osc = [[36.7, 0.5], [55, 0.34], [73.6, 0.2]].map(([f, g]) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(gainTo(g, low)); o.start(); return o; }), hi = [293.7, 440.6].map((f) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(sing); o.start(); return o; });
      L.sing = sing.gain; return [...osc, ...hi, loopSrc(NOISE.brown, gainTo(0.5, low), 0.5), lfo(0.21, 0.22, root.gain), lfo(0.13, 0.02, sing.gain)];
    },
    tone(L, k, now) { L.sing.setTargetAtTime(0.012 + 0.07 * k, now, 0.4); } });
}
