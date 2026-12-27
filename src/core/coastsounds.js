// What the Gilded Coast is heard to do (Session 3733; world/coast-sounds.js says where, when and how much). Made in code, as
// every sound of the game's is that is not an instrument, and fetched after the start with the rest of that region. Two halves:
//   ONE-OFFS (`oneOffs`): the great church's bell from near and from far, a lark, a halyard slapped on its mast. The gulls,
//     the mooring ropes, the timbers, a crane's pawl and canvas filling are there already (core/ironsounds.js, shipsounds.js).
//   ONE BED (`BED`), seven sounds in it, each let up and down by itself (`tuneCoast`):
//     sea     the surf along the shore: two swells that do not keep time with each other;
//     lap     small water under a bridge and along a quay (Ironhaven's, from its own buffer);
//     fount   a fountain: a steady fall of thin water, and the drops in it;
//     roar    the great falls from a way off: only their weight, for the near sound of them is the open air's own bed;
//     rig     rigging: a breeze in thin ropes, and one tapping;
//     down    wind over long grass, high up: dry, and it comes and goes;
//     murmur  a crowd from a way off, its voices too many and too far to tell apart. Nobody is given one who is not there.
// The beds are noise that goes round every few seconds under slow swells of periods that never meet; the two with drops and taps
// in them go round in eleven and thirteen seconds, their ends folded together. Every level is set by the meter, and nobody has heard one.
import { laps, folded } from './ironsounds.js';
const rnd = (a, b) => a + Math.random() * (b - a);

export function oneOffs({ def, tone, hiss, trem, filt }) {
  /* the great bell: lower than Ironhaven's hour, and slower to go. The hum, the minor third over it that every cast bell has, and the
     stroke. From far off (`far`) the stroke and everything thin has been left behind on the way */
  const bell = (v, t, f, far) => {
    for (const [r, l, d] of [[0.5, 0.55, 1], [1, 1, 0.8], [1.19, 0.7, 0.62], [1.5, 0.26, 0.44], [2, 0.7, 0.44], [2.51, 0.2, 0.26], [3.02, 0.17, 0.18], [4.15, 0.1, 0.1]]) if (!far || r < 2.2) tone(v, t, { f: f * r, det: rnd(-2, 2), dur: 8.5 * d, vol: 0.18 * l * (far ? 0.9 : 1), a: far ? 0.05 : 0.004 });
    tone(v, t, { f: f * 1.0026, dur: 6, vol: 0.09, a: 0.02 });   /* a hair apart from the first: it beats, slowly */
    if (!far) hiss(v, t, { f: f * 8, q: 1.4, dur: 0.05, a: 0.002, vol: 0.2 });
  };
  def('coast_bell', 9, 0.4, (v, t, p) => bell(v, t, 155.6 * p, false), true);
  def('coast_bell_far', 9, 0.6, (v, t, p) => bell(v, t, 155.6 * p, true), true);
  /* a lark, up out of sight: it never stops for breath. Short notes in runs, each run a figure said three or four times over */
  def('lark', 5.4, 0.25, (v, t, p) => {
    for (let at = 0; at < 4.9;) {
      const f = rnd(2700, 4300) * p, up = rnd(0.86, 1.2), len = rnd(0.035, 0.085), n = 3 + Math.floor(Math.random() * 6), two = Math.random() < 0.5 ? rnd(0.8, 1.25) : 0, k = Math.sin(Math.PI * Math.min(1, (at + 0.2) / 5));
      for (let i = 0; i < n && at < 5; i++) { tone(v, t + at, { f, to: f * up, dur: len, a: len * 0.3, hump: 1, vol: 0.1 * k }); at += len * 1.25; if (two) { tone(v, t + at, { f: f * two, to: f * two * up, dur: len * 0.8, a: len * 0.25, hump: 1, vol: 0.075 * k }); at += len; } }
      at += rnd(0.01, 0.05);
    }
  });
  /* a rope's end on a mast: a wooden tick or three, the last softer */
  def('halyard', 0.7, 0.1, (v, t, p) => { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0, at = 0; i < n; i++) { tone(v, t + at, { type: 'triangle', f: 760 * p, to: 520 * p, dur: 0.05, a: 0.001, vol: 0.16 * (1 - i * 0.25) }); hiss(v, t + at, { f: 2300 * p, q: 2.4, dur: 0.025, a: 0.001, vol: 0.4 * (1 - i * 0.25) }); at += rnd(0.12, 0.24); } });
}

/* ---------------- two buffers of the bed's own ---------------- */
/* drops into a basin: each a small bubble closing, which rises */
function drops(ctx) {
  const sr = 22050, n = sr * 11, fold = Math.floor(sr * 0.5), raw = new Float32Array(n + fold);
  for (let i = 0; i < 520; i++) { const at = Math.floor(Math.random() * (raw.length - 2000)), f = rnd(700, 2600), m = Math.floor(rnd(0.012, 0.05) * sr), k = rnd(0.1, 1) ** 2; for (let j = 0, ph = 0; j < m; j++) { ph += f * (1 + 0.6 * j / m) / sr; raw[at + j] += Math.sin(6.2832 * ph) * Math.sin(Math.PI * j / m) ** 2 * k; } }
  return folded(ctx, raw, n, fold, sr, 0.5);
}
/* taps on a mast, in twos and threes, and some alone */
function taps(ctx) {
  const sr = 22050, n = sr * 13, fold = Math.floor(sr * 0.5), raw = new Float32Array(n + fold);
  for (let at = rnd(0.2, 0.9); at < 13.2;) { const n2 = 1 + Math.floor(Math.random() * 3), f = rnd(620, 980), k = rnd(0.25, 1); for (let i = 0; i < n2; i++) { const s = Math.floor(at * sr), m = Math.floor(0.045 * sr); for (let j = 0; j < m && s + j < raw.length; j++) raw[s + j] += (Math.sin(6.2832 * f * j / sr) + 0.5 * (Math.random() * 2 - 1)) * Math.exp(-7 * j / m) * Math.min(1, j / 20) * k * (1 - i * 0.25); at += rnd(0.16, 0.3); } at += rnd(0.5, 2.2); }
  return folded(ctx, raw, n, fold, sr, 0.5);
}

/* ---------------- the bed ---------------- */
/* each part's level at 1, against the others: set by the meter */
export const PART = { sea: 1.15, lap: 1.5, fount: 1.05, roar: 1.7, rig: 2.4, down: 0.85, murmur: 2.4 };
const KEYS = Object.keys(PART), none = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
let N = null, B = null, want = none();
/* what each part is made of; put up the first time it is wanted, and all of it taken down with the bed */
const MAKE = {
  sea(g, { loopSrc, biq, gainTo, lfo, NOISE }) {
    const a = gainTo(0.5, g), b = gainTo(0.26, g), lo = biq('lowpass', 520, 0.4, a), hi = biq('bandpass', 1900, 0.4, b);
    return [loopSrc(NOISE.pink, lo, 0.9), loopSrc(NOISE.white, hi, 0.7), lfo(0.091, 0.3, a.gain), lfo(0.057, 0.12, a.gain), lfo(0.091, 0.16, b.gain), lfo(0.037, 0.07, b.gain), lfo(0.091, 180, lo.frequency), lfo(0.073, 500, hi.frequency)];
  },
  lap(g, { loopSrc, biq, gainTo, lfo, ctx }) { const u = B.lap || (B.lap = laps(ctx)), a = gainTo(1, g); return [loopSrc(u, a, 1), loopSrc(u, biq('lowpass', 900, 0.5, gainTo(0.9, g)), 0.71), lfo(0.17, 0.2, a.gain)]; },
  fount(g, { loopSrc, biq, gainTo, lfo, ctx, NOISE }) {
    const u = B.drops || (B.drops = drops(ctx)), a = gainTo(0.3, g), b = gainTo(0.5, g);
    return [loopSrc(NOISE.white, biq('bandpass', 3400, 0.5, a), 1), loopSrc(NOISE.pink, biq('bandpass', 1300, 0.6, b), 1.1), loopSrc(u, gainTo(0.8, g), 1), loopSrc(u, gainTo(0.5, g), 0.79), lfo(0.23, 0.05, a.gain), lfo(0.31, 0.08, b.gain)];
  },
  roar(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.8, g); return [loopSrc(NOISE.brown, biq('lowpass', 210, 0.4, a), 0.9), loopSrc(NOISE.pink, biq('lowpass', 620, 0.3, gainTo(0.16, g)), 0.8), lfo(0.071, 0.14, a.gain), lfo(0.19, 0.07, a.gain)]; },
  rig(g, { loopSrc, biq, gainTo, lfo, ctx, NOISE }) {
    const u = B.taps || (B.taps = taps(ctx)), w = gainTo(0.22, g), a = biq('bandpass', 980, 9, w), b = biq('bandpass', 1490, 12, gainTo(0.12, g));
    return [loopSrc(u, gainTo(0.55, g), 1), loopSrc(u, gainTo(0.3, g), 0.83), loopSrc(NOISE.pink, a, 0.8), loopSrc(NOISE.pink, b, 1), lfo(0.13, 0.14, w.gain), lfo(0.083, 130, a.frequency), lfo(0.11, 190, b.frequency)];
  },
  down(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.34, g), f = biq('bandpass', 2700, 0.6, a), b = gainTo(0.4, g); return [loopSrc(NOISE.white, f, 0.9), loopSrc(NOISE.pink, biq('bandpass', 480, 0.6, b), 0.7), lfo(0.077, 0.17, a.gain), lfo(0.21, 0.09, a.gain), lfo(0.077, 800, f.frequency), lfo(0.049, 0.2, b.gain)]; },
  murmur(g, { loopSrc, biq, gainTo, lfo, NOISE }) {
    const out = []; for (const [f, q, r1, r2, k] of [[420, 5, 3.1, 0.31, 0.9], [560, 6, 3.7, 0.23, 0.8], [700, 6, 4.3, 0.41, 0.6], [880, 7, 2.9, 0.17, 0.5], [1250, 6, 4.9, 0.37, 0.22]]) { const a = gainTo(0.45 * k, g), b = gainTo(0.5, a); out.push(loopSrc(NOISE.pink, biq('bandpass', f, q, b), 0.7 + r1 * 0.09), lfo(r1, 0.4, b.gain), lfo(r2, 0.28 * k, a.gain)); } return out;
  },
};
function build(root, k) {
  if (!B || B.ctx !== k.ctx) B = { ctx: k.ctx };
  /* a thread of nothing whose end says that the audio has taken the bed down, so that nothing is hung on it afterwards */
  const me = N = { root, k, out: [], g: {} }, end = k.loopSrc(k.NOISE.pink, k.gainTo(0, root)); end.onended = () => { if (N === me) N = null; }; me.out.push(end);
  tuneCoast({}, true); return me.out;
}
export const BED = { level: 0.1, wet: 0.08, open: true, build };
/* { sea, lap, … } each 0 to 1: how much of each is heard where you stand. What is not named keeps what it had */
export function tuneCoast(o, now) {
  want = { ...want, ...o }; if (!N) return;
  try {
    const t = N.k.ctx.currentTime;
    for (const key of KEYS) { if (!N.g[key]) { if (want[key] < 0.01) continue; N.g[key] = N.k.gainTo(0, N.root); N.out.push(...MAKE[key](N.g[key], N.k)); } N.g[key].gain.setTargetAtTime(want[key] * PART[key], t, now ? 0.05 : 0.5); }
  } catch (e) { /* a bed that has been taken down */ }
}
export const coastLevels = () => ({ ...want, made: N ? Object.keys(N.g) : [] });
export const SILENT = none;
let known = false;
/* told to the audio once, by whoever comes first: the region (world/coast-sounds.js) or the page that lists the music */
export function join(KIT) { if (known) return; known = true; oneOffs(KIT); KIT.bed('coast', BED); }

/* what index.html?music offers of it, each by itself, in a place where it would be heard: [name, what, the bed's parts, the open air's, what sounds now and then: [name, how loud, how far off to the side, seconds between]] */
export const LISTEN = {
  'air-bell': ['The great church’s bell', 'From the street under it, then from across the city, then from the old port: the same bell.', {}, { wind: 0.15 }, [['coast_bell', 0.3, 3, 0, 1], ['coast_bell', 0.15, -4, 4, 1], ['coast_bell_far', 0.12, 6, 8, 1]]],
  'air-sea': ['The sea and the gulls', 'On the shore below the city.', { sea: 1 }, { wind: 0.2 }, [['gull', 0.8, 20, 1.5, 6], ['gull', 0.5, -30, 4, 9]]],
  'air-quay': ['The port', 'Ropes, rigging, small water and a crane.', { lap: 0.9, rig: 1, sea: 0.2 }, { wind: 0.15 }, [['rope_creak', 0.7, 5, 1, 4.5], ['halyard', 0.6, -7, 2.2, 5], ['iron_pawl', 0.7, 9, 5, 0.42, 5], ['timber_groan', 0.4, -6, 7.4, 8]]],
  'air-fount': ['A fountain', 'Beside the great one in the Court.', { fount: 1 }, { wind: 0.1, birds: 0.3 }, []],
  'air-canal': ['A canal', 'Under one of its bridges.', { lap: 1 }, { wind: 0.05 }, []],
  'air-falls': ['The great falls, coming nearer', 'From half a mile off to the foot of them, in twelve seconds.', { roar: 0.12 }, { wind: 0.2 }, [], (s) => ({ parts: { roar: 0.08 + 0.92 * s ** 1.6 }, open: { falls: s < 0.55 ? 0 : ((s - 0.55) / 0.45) ** 2 } })],
  'air-down': ['The open hill', 'Wind in long grass at the top of the cliff, and larks.', { down: 1 }, { wind: 0.4 }, [['lark', 1, 14, 0.8, 6.5], ['lark', 0.8, -34, 4, 8]]],
};
