// What is heard indoors on the Mark (Session 4050; world/mark-sounds-in.js says where and how much): the hall of the gate of stone, and the rooms behind the doors.
// Made in code, as core/marksounds.js is and in its form; it imports nothing of the world. Two halves:
//   ONE-OFFS (`oneOffs`): a chain that takes up its load; stone that carries more than it can; grit let go from a roof; a gust under a floor; a drip; a log that ticks.
//   ONE BED (`BED`), eight sounds in it, each let up and down by itself (`tuneMarkIn`):
//     vast    the hall: a very large, still air, that hardly moves;
//     bear    stone that holds up a mountain: three low notes nobody plays, that lean on one another;
//     chain   iron as thick as a man, hung with a house, and never quite still;
//     timber  a house of logs in the cold with the wind round it;
//     hull    a ship turned over and lived in: ribs that give, and small water near;
//     draught a stone room with a great chimney: its flue draws, and hums;
//     spring  hot water out of the rock into a pool, and drips off the roof;
//     drop    the wind that comes up between the boards of a floor with a ravine under it.
// Every level is set by the meter (tools/sounds.mjs), and nobody has heard one.
import { laps, folded } from './ironsounds.js';
const rnd = (a, b) => a + Math.random() * (b - a);

export function oneOffs({ def, tone, hiss, trem, filt }) {
  /* a chain takes up its load: links as long as a man settle one on the next, and the last of them rings */
  def('mi_chain', 4.2, 0.9, (v, t, p) => {
    let at = 0; for (let i = 0, n = 3 + Math.floor(Math.random() * 3); i < n; i++) { const k = 1 - i * 0.16; hiss(v, t + at, { f: 900 * p, q: 1.2, dur: 0.07, a: 0.001, vol: 0.5 * k }); tone(v, t + at, { type: 'triangle', f: 132 * p, to: 84 * p, dur: 0.3, a: 0.002, vol: 0.6 * k }); for (const [f, d, g] of [[211, 1.6, 0.2], [347, 1.1, 0.13], [598, 0.6, 0.08]]) tone(v, t + at, { f: f * p * rnd(0.985, 1.015), dur: d, a: 0.002, vol: g * k }); at += rnd(0.18, 0.55); }
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, q: 0.6, dur: 2.4, a: 0.3, hump: 1, vol: 0.4 });
  });
  /* stone that carries too much: a crack deep in it, and the groan of its settling, which is felt more than heard */
  def('mi_strain', 5.4, 1, (v, t, p) => {
    tone(v, t, { f: 66 * p, to: 33, dur: 1.4, a: 0.003, vol: 0.9 }); hiss(v, t, { buf: 'pink', f: 640 * p, to: 200, q: 0.9, dur: 0.22, a: 0.001, vol: 0.7 }); hiss(v, t + 0.09, { f: 1500 * p, q: 1.4, dur: 0.04, a: 0.001, vol: 0.35 });
    const F = filt(v, 'lowpass', 210 * p, 0.9), am = trem(v, t, 5.2, rnd(9, 13), 0.5, F); let f = rnd(44, 52) * p; for (const [at, d, up] of [[0.35, 2.3, 0.86], [2.2, 2.6, 1.1]]) { tone(v, t + at, { type: 'sawtooth', f, to: f * up, dur: d, a: 0.6, hump: 1, vol: 0.6, dest: am }); tone(v, t + at, { type: 'triangle', f: f * 2.01, to: f * 2.01 * up, dur: d, a: 0.6, hump: 1, vol: 0.3, dest: F }); f *= up; }
  });
  /* grit and a pebble or two, let go from a long way up */
  def('mi_grit', 2.6, 0.7, (v, t, p) => { hiss(v, t, { f: 3300 * p, to: 2100, q: 0.7, dur: 1.7, a: 0.5, hump: 1, vol: 0.16 }); for (let i = 0; i < 11; i++) { const q = 0.3 + 1.9 * Math.random(); hiss(v, t + q, { f: rnd(1400, 3600) * p, q: 3, dur: 0.03, a: 0.001, vol: rnd(0.15, 0.6) }); if (i < 3) tone(v, t + q, { f: rnd(420, 760) * p, to: 260, dur: 0.06, a: 0.001, vol: 0.4 }); } });
  /* a gust from under a floor: the boards whistle, each its own note, and it goes by */
  def('mi_gust', 4.4, 0.15, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420 * p, q: 0.6, dur: 4, a: 1.5, hump: 1, vol: 1 }); for (const [f, at, g] of [[610, 0.3, 0.5], [842, 0.8, 0.34], [1130, 1.1, 0.16]]) hiss(v, t + at, { buf: 'pink', f: f * p, to: f * p * 1.12, q: 16, dur: 2.7, a: 1.2, hump: 1, vol: g }); });
  /* one drop into a pool under a roof */
  def('mi_drip', 0.9, 0.55, (v, t, p) => { tone(v, t, { f: 760 * p, to: 1480 * p, dur: 0.07, a: 0.001, vol: 0.5 }); tone(v, t + 0.05, { f: 1180 * p, to: 1050 * p, dur: 0.3, a: 0.003, vol: 0.14 }); hiss(v, t, { f: 3400 * p, q: 1, dur: 0.02, a: 0.001, vol: 0.2 }); });
  /* a log or a ship's rib gives a little in the cold: a tick, or two */
  def('mi_timber', 1.1, 0.15, (v, t, p) => { let at = 0; for (let i = 0, n = 1 + Math.floor(Math.random() * 2); i < n; i++) { tone(v, t + at, { type: 'triangle', f: 250 * p, to: 140 * p, dur: 0.09, a: 0.001, vol: 0.55 }); hiss(v, t + at, { f: 1500 * p, q: 1.6, dur: 0.03, a: 0.001, vol: 0.5 }); at += rnd(0.12, 0.4); } const f = rnd(84, 104) * p; tone(v, t + at, { type: 'sawtooth', f, to: f * 1.16, dur: 0.5, a: 0.12, hump: 1, vol: 0.12, dest: filt(v, 'bandpass', 420 * p, 1.4) }); });
}

/* drops, a few to a second at the most, over seventeen seconds */
function drops(ctx) {
  const sr = 22050, n = sr * 17, fold = Math.floor(sr * 0.5), raw = new Float32Array(n + fold);
  for (let at = rnd(0.2, 0.8); at < 17; at += rnd(0.12, 1.3)) { const s = Math.floor(at * sr), f = rnd(620, 1250), m = Math.floor(rnd(0.05, 0.12) * sr), k = rnd(0.12, 1) ** 1.5; let ph = 0; for (let j = 0; j < m && s + j < raw.length; j++) { const u = j / m; ph += 6.2832 * f * (1 + 0.8 * u) / sr; raw[s + j] += Math.sin(ph) * Math.exp(-5 * u) * Math.min(1, j / 14) * k; } }
  return folded(ctx, raw, n, fold, sr, 0.5);
}

/* each part's level at 1, against the others: set by the meter */
export const PART = { vast: 1.5, bear: 2.2, chain: 3.4, timber: 1.5, hull: 1.4, draught: 1.5, spring: 1.4, drop: 1.6 };
const KEYS = Object.keys(PART), none = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
let N = null, B = null, want = none();
const MAKE = {
  vast(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.6, g), lo = biq('lowpass', 170, 0.3, a), b = gainTo(0.12, g), hi = biq('bandpass', 620, 0.5, b); return [loopSrc(NOISE.brown, lo, 0.8), loopSrc(NOISE.pink, hi, 0.7), lfo(0.031, 0.2, a.gain), lfo(0.053, 60, lo.frequency), lfo(0.041, 0.06, b.gain)]; },
  /* (its three notes are the music's: a low E, a B, and the E over it, each through its own narrow gate) */
  bear(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const o = []; for (const [f, q, k, r, d] of [[41.2, 9, 1, 0.043, 0.5], [61.7, 12, 0.8, 0.061, 0.5], [82.4, 14, 0.5, 0.037, 0.35]]) { const a = gainTo(k, g); o.push(loopSrc(NOISE.brown, biq('bandpass', f, q, a), 0.7 + k * 0.2), lfo(r, d * k, a.gain)); } return o; },
  chain(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.24, g), b = gainTo(0.1, g); return [loopSrc(NOISE.pink, biq('bandpass', 212, 22, a), 0.9), loopSrc(NOISE.pink, biq('bandpass', 349, 26, b), 0.8), lfo(0.071, 0.2, a.gain), lfo(0.097, 0.09, b.gain)]; },
  timber(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.5, g), lo = biq('lowpass', 260, 0.5, a), b = gainTo(0.08, g), eave = biq('bandpass', 720, 4, b); return [loopSrc(NOISE.brown, lo, 0.9), loopSrc(NOISE.pink, eave, 0.8), lfo(0.059, 0.24, a.gain), lfo(0.083, 0.07, b.gain), lfo(0.11, 120, eave.frequency)]; },
  hull(g, { loopSrc, biq, gainTo, lfo, ctx, NOISE }) { const u = B.lap || (B.lap = laps(ctx)), a = gainTo(0.8, g), b = gainTo(0.3, g); return [loopSrc(u, biq('lowpass', 520, 0.5, a), 0.72), loopSrc(NOISE.brown, biq('lowpass', 200, 0.5, b), 0.8), lfo(0.12, 0.25, a.gain), lfo(0.12, 0.14, b.gain)]; },
  draught(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.5, g), b = gainTo(0.4, g), flue = biq('bandpass', 98, 9, b); return [loopSrc(NOISE.brown, biq('lowpass', 330, 0.4, a), 0.7), loopSrc(NOISE.pink, flue, 0.9), lfo(0.047, 0.18, a.gain), lfo(0.069, 0.3, b.gain), lfo(0.031, 7, flue.frequency)]; },
  spring(g, { loopSrc, biq, gainTo, lfo, ctx, NOISE }) { const d = B.drops || (B.drops = drops(ctx)), a = gainTo(0.3, g), b = gainTo(0.16, g); return [loopSrc(NOISE.pink, biq('bandpass', 540, 0.7, a), 0.8), loopSrc(NOISE.white, biq('bandpass', 1900, 0.8, b), 0.7), loopSrc(d, gainTo(0.6, g), 1), loopSrc(d, gainTo(0.35, g), 0.71), lfo(0.31, 0.07, a.gain), lfo(0.23, 0.05, b.gain)]; },
  drop(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.6, g), lo = biq('bandpass', 170, 0.7, a), b = gainTo(0.4, g), w1 = biq('bandpass', 610, 18, b), c = gainTo(0.2, g), w2 = biq('bandpass', 842, 22, c); return [loopSrc(NOISE.brown, lo, 1), loopSrc(NOISE.pink, w1, 0.9), loopSrc(NOISE.pink, w2, 0.8), lfo(0.079, 0.3, a.gain), lfo(0.079, 0.3, b.gain), lfo(0.113, 0.16, c.gain), lfo(0.057, 38, w1.frequency), lfo(0.091, 50, w2.frequency)]; },
};
function build(root, k) {
  if (!B || B.ctx !== k.ctx) B = { ctx: k.ctx };
  const me = N = { root, k, out: [], g: {} }, end = k.loopSrc(k.NOISE.pink, k.gainTo(0, root)); end.onended = () => { if (N === me) N = null; }; me.out.push(end);   /* (as in marksounds.js: its end says that the bed is down) */
  tuneMarkIn({}, true); return me.out;
}
export const BED = { level: 0.1, wet: 0.2, open: false, build };
export function tuneMarkIn(o, now) {
  want = { ...want, ...o }; if (!N) return;
  try {
    const t = N.k.ctx.currentTime;
    for (const key of KEYS) { if (!N.g[key]) { if (want[key] < 0.01) continue; N.g[key] = N.k.gainTo(0, N.root); N.out.push(...MAKE[key](N.g[key], N.k)); } N.g[key].gain.setTargetAtTime(want[key] * PART[key], t, now ? 0.05 : 0.5); }
  } catch (e) { /* a bed that has been taken down */ }
}
export const markInLevels = () => ({ ...want, made: N ? Object.keys(N.g) : [] });
export const SILENT = none;
let known = false;
export function join(KIT) { if (known) return; known = true; oneOffs(KIT); KIT.bed('markin', BED); }

/* what index.html?music offers of it, as LISTEN of core/marksounds.js */
export const LISTEN = {
  'mark-in-hall': ['The hall of the gate of stone', 'A very large still air, stone that carries a mountain, and three great chains.', { vast: 1, bear: 1, chain: 0.7 }, {}, [['mi_chain', 0.6, 9, 2, 12], ['mi_strain', 0.6, -8, 6, 15], ['mi_grit', 0.6, 5, 10, 16]]],
  'mark-in-drop': ['The house over the drop', 'The wind comes up between the boards of its floor.', { drop: 1, timber: 0.4 }, {}, [['mi_gust', 0.7, 3, 3, 10], ['mi_timber', 0.6, -4, 5, 7]]],
  'mark-in-baths': ['The hot baths', 'A spring out of the rock, and drips from the roof.', { spring: 1, timber: 0.15 }, {}, [['mi_drip', 0.6, 5, 1, 2.6], ['mi_drip', 0.5, -4, 2.2, 3.7]]],
  'mark-in-hull': ['In a ship turned over', 'The alehouse and the captains’ hall at the port, with nobody in them.', { hull: 1, timber: 0.4 }, { fire: 0.4 }, [['mi_timber', 0.6, 5, 2, 6], ['timber_groan', 0.3, -5, 4, 11]]],
  'mark-in-keep': ['The keep’s hall', 'A great chimney drawing, with nobody there.', { draught: 1 }, { fire: 0.4 }, [['mi_timber', 0.4, 8, 5, 13]]],
};
