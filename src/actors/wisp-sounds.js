// A wisp heard (Session 3667): air, and nothing that breathes. Each of its three acts begins on a sound of its own, so
// that one who is looking elsewhere knows which is coming: a gust gathers as a whistle that climbs; a pull is a long low
// breath drawn in that does not stop until it does; a twister spins up in turns, faster and faster. Spent, it sinks on a
// falling sigh. Synthesised with the kit core/audio.js hands out. Every level is a first guess.
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT;
def('wi_wake', 1.0, 0.25, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 500 * p, to: 1700 * p, q: 2, dur: 0.8, a: 0.3, hump: 1, vol: 0.7 }); tone(v, t + 0.1, { f: 1180 * p * j(), to: 1560 * p, dur: 0.6, a: 0.2, hump: 1, vol: 0.05 }); });
/* 1.15 s, and the gust is on its end */
def('wi_gather', 1.25, 0.2, (v, t, p) => {
  hiss(v, t, { f: 620 * p, to: 2900 * p, q: 7, dur: 1.15, a: 0.9, vol: 1.3 }); tone(v, t, { f: 520 * p, to: 1900 * p, dur: 1.12, a: 0.85, vol: 0.09 });
  hiss(v, t, { buf: 'pink', f: 300 * p, to: 1100 * p, q: 1, dur: 1.15, a: 1.0, vol: 0.5 });
});
def('wi_gust', 1.2, 0.25, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 900 * p * j(), to: 300 * p, q: 0.8, dur: 0.75, a: 0.03, vol: 1.3 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, dur: 0.6, a: 0.02, vol: 1.1 }); hiss(v, t + 0.04, { f: 2600 * p, to: 900 * p, q: 1.2, dur: 0.6, a: 0.05, vol: 0.25 });
});
/* 0.9 s of warning and 2.6 s of pull, one breath */
def('wi_draw', 3.6, 0.25, (v, t, p) => {
  const am = trem(v, t, 3.5, 6.5, 0.3, filt(v, 'lowpass', 1500, 0.6), 'sine');
  hiss(v, t, { buf: 'pink', f: 190 * p, to: 720 * p, q: 1.5, dur: 3.45, a: 1.1, vol: 1.2, dest: am }); tone(v, t, { f: 82 * p, to: 146 * p, dur: 3.4, a: 1.0, vol: 0.22, dest: am });
});
def('wi_spin', 1.3, 0.2, (v, t, p) => { let at = 0, g = 0.2; for (let i = 0; i < 9; i++) { hiss(v, t + at, { buf: 'pink', f: (520 + i * 130) * p, q: 2.2, dur: g * 1.1, a: g * 0.45, hump: 1, vol: 0.5 + i * 0.07 }); at += g; g *= 0.84; } });
def('wi_toss', 0.7, 0.2, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 420 * p, to: 2100 * p, q: 1, dur: 0.45, a: 0.05, vol: 1.1 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, dur: 0.25, vol: 0.8 }); });
def('wi_spent', 1.3, 0.25, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1300 * p, to: 260 * p, q: 1.6, dur: 1.15, a: 0.06, vol: 0.8 }); tone(v, t, { f: 980 * p, to: 330 * p, dur: 1.0, a: 0.05, vol: 0.06 }); });
def('wi_hurt', 0.4, 0.2, (v, t, p) => { hiss(v, t, { f: 2100 * p * j(), to: 800 * p, q: 1.4, dur: 0.22, a: 0.01, vol: 0.8 }); tone(v, t, { f: 1500 * p * j(), to: 900 * p, dur: 0.18, vol: 0.06 }); });
def('wi_burst', 1.8, 0.4, (v, t, p) => {
  hiss(v, t, { ft: 'highpass', f: 1500, q: 0.6, dur: 0.08, vol: 0.7 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 240, dur: 0.5, a: 0.01, vol: 1.2 });
  hiss(v, t + 0.04, { buf: 'pink', f: 380 * p, to: 1500 * p, q: 0.9, dur: 1.5, a: 0.15, vol: 0.9 }); [1318, 1976, 2637].forEach((f, i) => tone(v, t + i * 0.05, { f: f * p, dur: 0.7, vol: 0.04 }));
});
