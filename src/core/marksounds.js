// What the Mark is heard to do (Session 4045; world/mark-sounds.js says where, when and how much). Made in code, as every sound of the game's is that is not
// an instrument or a throat, and fetched after the start with the rest of that region. It imports nothing of the world. Two halves:
//   ONE-OFFS (`oneOffs`): ice that cracks, near and far, and settles; the great horn, near and far; a frozen rope's end; snow let go off a roof. Gulls, ravens,
//     hammers, mooring ropes and timbers are there already (core/ironsounds.js, lifesounds.js).
//   ONE BED (`BED`), six sounds in it, each let up and down by itself (`tuneMark`):
//     snow    wind that has come over snow: low and hollow, with nothing in it to rustle, and the dry hiss of the grains it carries;
//     brash   the strait: broken ice lifted and let down, small water between, and the ticks and pops of it;
//     fall    the river's fall from a way off and from under the arches: its weight, and the stone round it answering;
//     lap     small water along a quay;
//     rig     tight frozen ropes: a hum that wanders, and a block that knocks;
//     work    the iron terrace from the street: a bellows a long way up.
// Every level is set by the meter (tools/sounds.mjs), and nobody has heard one.
import { laps, folded } from './ironsounds.js';
const rnd = (a, b) => a + Math.random() * (b - a);

export function oneOffs({ def, tone, hiss, trem, filt }) {
  /* a long crack running through sheet ice, a way off. The high of it comes through the ice before the low, so that one blow is heard as a note falling: two or three, as it runs */
  def('mark_ice_far', 3.2, 0.55, (v, t, p) => {
    for (let i = 0, n = 1 + Math.floor(Math.random() * 3), at = 0; i < n; i++) {
      const f = rnd(1500, 2300) * p, k = 1 - i * 0.28; tone(v, t + at, { f, to: 150 * p, dur: 0.34, a: 0.002, vol: 0.3 * k }); tone(v, t + at + 0.012, { f: f * 0.62, to: 92 * p, dur: 0.6, a: 0.004, vol: 0.34 * k });
      hiss(v, t + at, { buf: 'pink', f: 900 * p, to: 240, q: 0.8, dur: 0.5, a: 0.004, vol: 0.3 * k }); at += rnd(0.22, 0.7);
    }
    tone(v, t + 0.05, { f: 74 * p, to: 41, dur: 1.9, a: 0.03, vol: 0.4 });
  });
  /* the same under your feet or beside the quay: a shot, a run of splinters, and a floe that rocks */
  def('mark_ice_crack', 1.8, 0.3, (v, t, p) => {
    hiss(v, t, { f: 2100 * p, q: 0.7, dur: 0.05, a: 0.001, vol: 1 }); tone(v, t, { type: 'triangle', f: 620 * p, to: 130, dur: 0.16, a: 0.001, vol: 0.7 }); tone(v, t, { f: 118 * p, to: 52, dur: 0.7, a: 0.004, vol: 0.75 });
    for (let i = 0; i < 9; i++) { const q = 0.05 + 0.75 * Math.random() ** 1.6; hiss(v, t + q, { f: rnd(2400, 5200) * p, q: 3, dur: 0.03, a: 0.001, vol: rnd(0.15, 0.5) * (1 - q) }); tone(v, t + q, { f: rnd(900, 1700) * p, to: 500, dur: 0.05, a: 0.001, vol: 0.12 * (1 - q) }); }
    hiss(v, t + 0.5, { buf: 'pink', f: 520 * p, to: 300, q: 0.8, dur: 1.1, a: 0.3, hump: 1, vol: 0.3 });
  });
  /* ice that settles on the tide: a long low groan that slips twice */
  def('mark_ice_groan', 4.6, 0.5, (v, t, p) => {
    const F = filt(v, 'bandpass', 260 * p, 1.1), am = trem(v, t, 4.2, rnd(17, 24), 0.55, F); let f = rnd(66, 82) * p;
    for (const [at, d, up] of [[0, 1.9, 1.32], [1.7, 1.3, 0.78], [2.9, 1.4, 1.18]]) { tone(v, t + at, { type: 'sawtooth', f, to: f * up, dur: d, a: 0.3, hump: 1, vol: 0.55, dest: am }); tone(v, t + at, { f: f * 2.02, to: f * 2.02 * up, dur: d, a: 0.35, hump: 1, vol: 0.2, dest: F }); f *= up * rnd(0.92, 1.06); }
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 230, q: 0.6, dur: 4.3, a: 0.8, hump: 1, vol: 0.4 });
  });
  /* the great horn on the top terrace: longer than a man, and blown by two. A low E pushed up, and the fifth over it: the first two notes of the country's music. `far`: the top of it left behind on the way */
  const horn = (v, t, p, far) => {
    const F = filt(v, 'lowpass', 300, 0.8); F.frequency.setValueAtTime(far ? 150 : 190, t); F.frequency.linearRampToValueAtTime(far ? 330 : 900, t + 1.3); F.frequency.linearRampToValueAtTime(far ? 260 : 700, t + 4.4); F.frequency.linearRampToValueAtTime(far ? 170 : 240, t + 7);
    for (const [at, d, a, b] of [[0, 2.7, 79.5, 82.4], [2.55, 4.3, 121.5, 123.5]]) for (const [det, k] of [[-7, 1], [0, 1], [6, 0.9]]) { tone(v, t + at, { type: 'sawtooth', f: a * p, to: b * p, det, dur: d, a: 0.3, hump: 1, vol: 0.27 * k, dest: F }); if (!far) tone(v, t + at, { type: 'triangle', f: a * 2 * p, to: b * 2 * p, det: -det, dur: d, a: 0.4, hump: 1, vol: 0.12, dest: F }); }
    if (!far) { hiss(v, t, { buf: 'pink', f: 420, q: 0.7, dur: 0.5, a: 0.05, hump: 1, vol: 0.28 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 240, q: 0.6, dur: 6.4, a: 0.6, hump: 1, vol: 0.24 }); }
  };
  def('mark_horn', 7.4, 0.5, (v, t, p) => horn(v, t, p, false), true);
  def('mark_horn_far', 7.4, 0.75, (v, t, p) => horn(v, t, p, true), true);
  /* a rope's end stiff with ice, on a mast or a post: a dull knock and a rattle after it */
  def('mark_rope', 0.8, 0.1, (v, t, p) => { let at = 0; for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) { const k = 1 - i * 0.22; tone(v, t + at, { type: 'triangle', f: 430 * p, to: 260 * p, dur: 0.07, a: 0.001, vol: 0.34 * k }); hiss(v, t + at, { f: 3100 * p, q: 1.6, dur: 0.03, a: 0.001, vol: 0.4 * k }); at += rnd(0.09, 0.2); } });
  /* a roof lets its snow go: a slide, and a soft heavy fall */
  def('mark_snowfall', 2.2, 0.12, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 2100 * p, q: 0.6, dur: 0.95, a: 0.6, hump: 1, vol: 0.5 }); hiss(v, t + 0.9, { buf: 'brown', ft: 'lowpass', f: 420 * p, to: 130, q: 0.7, dur: 0.6, a: 0.01, vol: 1 }); tone(v, t + 0.9, { f: 88 * p, to: 44, dur: 0.35, a: 0.004, vol: 0.6 }); hiss(v, t + 1.0, { f: 3600 * p, q: 0.6, dur: 0.9, a: 0.08, vol: 0.09 }); });
}

/* ---------------- two buffers of the bed's own ---------------- */
/* the ticks and pops of broken ice: air let go, and one piece on another. Few, and in clusters as a swell goes by */
function ticks(ctx) {
  const sr = 22050, n = sr * 17, fold = Math.floor(sr * 0.5), raw = new Float32Array(n + fold);
  for (let g = 0; g < 20; g++) { const at0 = Math.random() * 16.4, many = 2 + Math.floor(Math.random() * 9); for (let i = 0; i < many; i++) { const s = Math.floor((at0 + rnd(0, 0.9)) * sr), f = rnd(700, 2900), m = Math.floor(rnd(0.01, 0.05) * sr), k = rnd(0.1, 1) ** 1.8, glass = Math.random() < 0.3 ? 1.52 : 0; for (let j = 0; j < m && s + j < raw.length; j++) { const u = j / m; raw[s + j] += (Math.sin(6.2832 * f * j / sr) + (glass ? 0.6 * Math.sin(6.2832 * f * glass * j / sr) : 0.4 * (Math.random() * 2 - 1))) * Math.exp(-6 * u) * Math.min(1, j / 12) * k; } } }
  return folded(ctx, raw, n, fold, sr, 0.5);
}
/* a block knocking on its mast, low, with long waits */
function knocks(ctx) {
  const sr = 22050, n = sr * 19, fold = Math.floor(sr * 0.5), raw = new Float32Array(n + fold);
  for (let at = rnd(0.4, 1.4); at < 19;) { const two = 1 + Math.floor(Math.random() * 2), f = rnd(210, 330), k = rnd(0.35, 1); for (let i = 0; i < two; i++) { const s = Math.floor(at * sr), m = Math.floor(0.09 * sr); for (let j = 0; j < m && s + j < raw.length; j++) raw[s + j] += (Math.sin(6.2832 * f * j / sr) + 0.35 * Math.sin(6.2832 * f * 2.7 * j / sr) + 0.25 * (Math.random() * 2 - 1)) * Math.exp(-6 * j / m) * Math.min(1, j / 16) * k * (1 - i * 0.4); at += rnd(0.25, 0.5); } at += rnd(1.2, 3.8); }
  return folded(ctx, raw, n, fold, sr, 0.5);
}

/* ---------------- the bed ---------------- */
/* each part's level at 1, against the others: set by the meter */
export const PART = { snow: 1.7, brash: 1.7, fall: 1.5, lap: 1.5, rig: 2.4, work: 2 };
const KEYS = Object.keys(PART), none = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
let N = null, B = null, want = none();
/* what each part is made of; put up the first time it is wanted, and all of it taken down with the bed */
const MAKE = {
  snow(g, { loopSrc, biq, gainTo, lfo, NOISE }) {
    const a = gainTo(0.6, g), lo = biq('bandpass', 190, 0.9, a), b = gainTo(0.3, g), hol = biq('bandpass', 430, 3.2, b), c = gainTo(0.07, g), dry = biq('highpass', 5200, 0.4, c);
    return [loopSrc(NOISE.brown, lo, 1), loopSrc(NOISE.pink, hol, 0.8), loopSrc(NOISE.white, dry, 0.9), lfo(0.061, 0.26, a.gain), lfo(0.143, 0.12, a.gain), lfo(0.061, 70, lo.frequency), lfo(0.047, 0.18, b.gain), lfo(0.089, 130, hol.frequency), lfo(0.061, 0.05, c.gain), lfo(0.27, 0.018, c.gain)];
  },
  brash(g, { loopSrc, biq, gainTo, lfo, ctx, NOISE }) {
    const u = B.ticks || (B.ticks = ticks(ctx)), a = gainTo(0.34, g), lo = biq('lowpass', 340, 0.4, a), b = gainTo(0.09, g), slush = biq('bandpass', 2300, 0.8, b), w = B.lap || (B.lap = laps(ctx));
    return [loopSrc(NOISE.pink, lo, 0.8), loopSrc(NOISE.white, slush, 0.8), loopSrc(u, gainTo(0.7, g), 1), loopSrc(u, gainTo(0.4, g), 0.63), loopSrc(w, biq('lowpass', 700, 0.5, gainTo(0.4, g)), 0.6), lfo(0.083, 0.16, a.gain), lfo(0.083, 0.055, b.gain), lfo(0.037, 0.02, b.gain)];
  },
  fall(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.7, g), r = gainTo(0.5, g); return [loopSrc(NOISE.brown, biq('lowpass', 260, 0.4, a), 0.9), loopSrc(NOISE.pink, biq('bandpass', 148, 4, r), 0.8), loopSrc(NOISE.pink, biq('bandpass', 236, 5, gainTo(0.3, g)), 0.9), loopSrc(NOISE.pink, biq('lowpass', 900, 0.3, gainTo(0.14, g)), 0.8), lfo(0.071, 0.12, a.gain), lfo(0.17, 0.12, r.gain)]; },
  lap(g, { loopSrc, biq, gainTo, lfo, ctx }) { const u = B.lap || (B.lap = laps(ctx)), a = gainTo(1, g); return [loopSrc(u, a, 0.94), loopSrc(u, biq('lowpass', 800, 0.5, gainTo(0.9, g)), 0.67), lfo(0.15, 0.2, a.gain)]; },
  rig(g, { loopSrc, biq, gainTo, lfo, ctx, NOISE }) {
    const u = B.knocks || (B.knocks = knocks(ctx)), w = gainTo(0.3, g), a = biq('bandpass', 390, 14, w), b = biq('bandpass', 610, 17, gainTo(0.14, g));
    return [loopSrc(u, gainTo(0.6, g), 1), loopSrc(NOISE.pink, a, 0.8), loopSrc(NOISE.pink, b, 1), lfo(0.11, 0.18, w.gain), lfo(0.067, 45, a.frequency), lfo(0.093, 70, b.frequency)];
  },
  work(g, { loopSrc, biq, gainTo, lfo, NOISE }) { const a = gainTo(0.34, g); return [loopSrc(NOISE.brown, biq('lowpass', 190, 0.5, a), 1), loopSrc(NOISE.pink, biq('bandpass', 520, 0.8, gainTo(0.16, a)), 0.8), lfo(0.27, 0.3, a.gain)]; },
};
function build(root, k) {
  if (!B || B.ctx !== k.ctx) B = { ctx: k.ctx };
  /* a thread of nothing whose end says that the audio has taken the bed down, so that nothing is hung on it afterwards */
  const me = N = { root, k, out: [], g: {} }, end = k.loopSrc(k.NOISE.pink, k.gainTo(0, root)); end.onended = () => { if (N === me) N = null; }; me.out.push(end);
  tuneMark({}, true); return me.out;
}
export const BED = { level: 0.1, wet: 0.08, open: true, build };
/* { snow, brash, … } each 0 to 1: how much of each is heard where you stand. What is not named keeps what it had */
export function tuneMark(o, now) {
  want = { ...want, ...o }; if (!N) return;
  try {
    const t = N.k.ctx.currentTime;
    for (const key of KEYS) { if (!N.g[key]) { if (want[key] < 0.01) continue; N.g[key] = N.k.gainTo(0, N.root); N.out.push(...MAKE[key](N.g[key], N.k)); } N.g[key].gain.setTargetAtTime(want[key] * PART[key], t, now ? 0.05 : 0.5); }
  } catch (e) { /* a bed that has been taken down */ }
}
export const markLevels = () => ({ ...want, made: N ? Object.keys(N.g) : [] });
export const SILENT = none;
let known = false;
/* told to the audio once, by whoever comes first: the region (world/mark-sounds.js) or the page that lists the music */
export function join(KIT) { if (known) return; known = true; oneOffs(KIT); KIT.bed('mark', BED); }

/* what index.html?music offers of it, each by itself: as LISTEN of core/coastsounds.js */
export const LISTEN = {
  'mark-air-horn': ['The great horn', 'Blown at first light and at dusk: from the terrace under it, then from across the water.', {}, { wind: 0.15 }, [['mark_horn', 0.5, 4, 0.2, 1e3], ['mark_horn_far', 0.4, -6, 9, 1e3]]],
  'mark-air-snow': ['Wind over snow', 'Out on the open hill, with a raven.', { snow: 1 }, { wind: 0.15 }, [['raven_croak', 0.7, 24, 5, 13]]],
  'mark-air-ice': ['Ice in the strait', 'It ticks, cracks a long way off, and settles.', { brash: 1, snow: 0.2 }, {}, [['mark_ice_far', 0.7, -8, 1.5, 8], ['mark_ice_groan', 0.6, 9, 5, 12], ['mark_ice_crack', 0.5, 7, 9, 14]]],
  'mark-air-harbour': ['Under the harbour’s arches', 'Ropes, small water, and the river falling past the middle arch.', { fall: 1, lap: 0.8, rig: 0.8, brash: 0.3 }, { falls: 0.35 }, [['rope_creak', 0.7, 5, 1, 5], ['mark_rope', 0.6, -7, 2.2, 6], ['timber_groan', 0.4, -6, 7.4, 9]]],
  'mark-air-iron': ['Hammers on the iron terrace', 'From the street beside it, then two terraces down.', { work: 1, snow: 0.2 }, {}, [['iron_hammer', 0.4, 8, 0.5, 1.6, 4], ['iron_hammer_far', 0.5, -9, 1.1, 2.1, 3]]],
};
