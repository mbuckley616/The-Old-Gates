// What Ironhaven is heard to do (Session 3568; world/ironhaven-alive.js says where, when and how much). Two halves, both
// made in code as every sound of the game's is, from the audio's own parts, which core/audio.js hands over:
//   ONE-OFFS (`ironSounds`): the great hammer near and far, a smith at an anvil, bellows, the hours' bell and the deeper
//     one at dusk, gulls, a rope, a timber's groan, a crane's pawl, an ore tub on its rails and tipped, the drill
//     ground's caller and its wooden swords;
//   ONE BED (`buildIron`), five sounds in it, each let up and down by itself (`tuneIron`):
//     forge    the furnace: a low roar and, over it, the bellows' slow breath;
//     crowd    the market at work: sixteen voices with no words, each a throat's buzz through a mouth that keeps
//              changing shape, at the pace of talk;
//     lap      small water against stone: single laps, no two alike, and a bubble now and then;
//     flame    a great open fire in the wind: the beacon's;
//     high     wind over a wall's edge: a thin band that wanders. The weight of the wind is the open air's own bed.
// Every level is a first guess that nobody has heard; `node tools/ironsounds.mjs` renders and measures them.
const rnd = (a, b) => a + Math.random() * (b - a);

export function ironSounds(def, { tone, hiss, trem, filt }) {
  /* a bell: the hum an octave under what the ear names, the minor third every cast bell has over it, and the rest. Low
     partials last, high ones are the stroke */
  const bell = (v, t, f, k, long) => {
    for (const [r, l, d] of [[0.5, 0.5, 1], [1, 1, 0.72], [1.19, 0.72, 0.6], [1.5, 0.3, 0.42], [2, 0.75, 0.42], [2.52, 0.24, 0.24], [3.01, 0.2, 0.18], [4.1, 0.14, 0.1], [5.4, 0.08, 0.05]]) tone(v, t, { f: f * r, det: rnd(-3, 3), dur: long * d, vol: 0.17 * k * l, a: 0.004 });
    tone(v, t, { f: f * 1.003, dur: long * 0.6, vol: 0.07 * k, a: 0.01 });   /* a hair apart from the first: it beats */
    hiss(v, t, { f: f * 7, q: 1.4, dur: 0.05, a: 0.002, vol: 0.22 * k });
  };
  def('iron_bell', 7, 0.35, (v, t, p) => bell(v, t, 207.7 * p, 1, 6.8), true);
  def('iron_bell_dusk', 10, 0.45, (v, t, p) => bell(v, t, 116.5 * p, 1.15, 9.8), true);

  /* the great hammer: a ton of iron on an anvil a man's height across. The ground first, then the iron, then its frame */
  def('iron_hammer', 1.9, 0.22, (v, t, p) => {
    tone(v, t, { f: 78 * p, to: 34, dur: 0.5, a: 0.002, vol: 0.95 });
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, to: 90, q: 0.5, dur: 0.34, a: 0.002, vol: 1 });
    hiss(v, t, { f: 2100 * p, q: 0.9, dur: 0.05, a: 0.001, vol: 0.4 });
    for (const [f, l, d] of [[318, 0.11, 1.5], [521, 0.08, 1.1], [843, 0.055, 0.8], [1370, 0.03, 0.5], [2240, 0.018, 0.3]]) tone(v, t, { f: f * p, dur: d, vol: l, a: 0.002 });
    hiss(v, t + 0.13, { buf: 'pink', f: 620 * p, q: 2, dur: 0.16, a: 0.01, vol: 0.28 });
    hiss(v, t + 0.27, { buf: 'pink', f: 480 * p, q: 2, dur: 0.12, a: 0.01, vol: 0.14 });
  });
  /* the same from across the city or the lake: no edge left on it, and little of the iron */
  def('iron_hammer_far', 1.4, 0.55, (v, t, p) => {
    tone(v, t, { f: 82 * p, to: 44, dur: 0.42, a: 0.012, vol: 0.75 });
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, to: 110, q: 0.5, dur: 0.32, a: 0.014, vol: 0.8 });
    tone(v, t, { f: 318 * p, dur: 1, vol: 0.1, a: 0.012 }); tone(v, t, { f: 521 * p, dur: 0.7, vol: 0.05, a: 0.012 });   /* what a small speaker has of it */
  });
  /* a smith: a hand hammer on the iron, and now and then its bounce on the anvil's face */
  def('iron_anvil', 1.1, 0.25, (v, t, p) => {
    const f = 1480 * p; for (const [r, l, d] of [[1, 0.1, 0.9], [1.58, 0.07, 0.6], [2.43, 0.045, 0.4], [3.7, 0.02, 0.2]]) tone(v, t, { f: f * r, dur: d, vol: l, a: 0.001 });
    tone(v, t, { type: 'triangle', f: 320 * p, to: 180, dur: 0.06, a: 0.001, vol: 0.2 }); hiss(v, t, { f: 3400, q: 1.2, dur: 0.03, a: 0.001, vol: 0.25 });
    if (Math.random() < 0.3) tone(v, t + 0.19, { f: f * 1.01, dur: 0.4, vol: 0.03, a: 0.001 });
  });
  /* the bellows: a long breath out into the coals, the leather's creak, a shorter one in */
  def('iron_bellows', 2.9, 0.05, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 380 * p, to: 760 * p, q: 0.7, dur: 1.5, a: 0.7, hump: 1, vol: 0.55 });
    hiss(v, t + 0.1, { f: 2300 * p, q: 0.8, dur: 1.2, a: 0.6, hump: 1, vol: 0.05 });
    tone(v, t + 1.55, { type: 'sawtooth', f: 145 * p, to: 118 * p, dur: 0.18, a: 0.05, hump: 1, vol: 0.05, dest: trem(v, t + 1.55, 0.2, 38, 0.8, filt(v, 'bandpass', 700, 3)) });
    hiss(v, t + 1.75, { buf: 'pink', f: 640 * p, to: 330 * p, q: 0.9, dur: 0.95, a: 0.4, hump: 1, vol: 0.26 });
  });

  /* a gull: a long falling cry, or a run of short ones */
  def('gull', 2.4, 0.35, (v, t, p) => {
    const cry = (at, d, k) => { const am = trem(v, at, d, 21, 0.35, filt(v, 'bandpass', 2100 * p, 0.8)); tone(v, at, { type: 'sawtooth', f: 1420 * p, to: 860 * p, dur: d, a: d * 0.22, hump: 1, vol: 0.12 * k, dest: am }); tone(v, at, { type: 'triangle', f: 2830 * p, to: 1730 * p, dur: d, a: d * 0.2, hump: 1, vol: 0.05 * k, dest: am }); };
    if (Math.random() < 0.45) { cry(t, 0.7, 1); cry(t + 0.85, 0.55, 0.7); } else { const n = 4 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) cry(t + i * 0.26, 0.2, 0.55 + 0.45 * Math.sin(Math.PI * (i + 0.5) / n)); }
  });

  /* a mooring rope taking a boat's weight; a timber's groan */
  def('rope_creak', 1, 0.06, (v, t, p) => { let at = 0; for (let i = 0; i < 9 && at < 0.85; i++) { hiss(v, t + at, { buf: 'pink', f: (520 + i * 34) * p, q: 7, dur: 0.05, a: 0.008, vol: 0.8 * Math.sin(Math.PI * (i + 1) / 10) }); at += rnd(0.05, 0.12); } });
  def('timber_groan', 1.5, 0.12, (v, t, p) => { const am = trem(v, t, 1.3, 17 * rnd(0.8, 1.2), 0.8, filt(v, 'bandpass', 360 * p, 2.2)); tone(v, t, { type: 'sawtooth', f: 92 * p, to: 74 * p, dur: 1.3, a: 0.4, hump: 1, vol: 0.26, dest: am }); });
  /* a crane hoisting: its pawl over the teeth, with the chain's small rattle */
  def('iron_pawl', 0.25, 0.1, (v, t, p) => { tone(v, t, { type: 'triangle', f: 940 * p, to: 610 * p, dur: 0.05, a: 0.001, vol: 0.3 }); hiss(v, t, { f: 2600 * p, q: 2.5, dur: 0.03, a: 0.001, vol: 0.7 }); hiss(v, t + 0.06, { f: 4100 * p, q: 3, dur: 0.05, a: 0.004, vol: 0.1 }); });
  /* an ore tub: a joint of the rail under its wheels, and the weight of it going by */
  def('iron_tub', 0.8, 0.12, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260 * p, q: 0.6, dur: 0.75, a: 0.25, hump: 1, vol: 0.75 });
    for (const [at, k] of [[0.05, 1], [0.2, 0.7]]) { tone(v, t + at, { type: 'triangle', f: 210 * p, to: 130, dur: 0.07, a: 0.001, vol: 0.2 * k }); hiss(v, t + at, { f: 1500 * p, q: 2, dur: 0.03, a: 0.001, vol: 0.25 * k }); }
  });
  /* and tipped: the stones start, go all together, and the last few follow */
  def('iron_tip', 2.6, 0.4, (v, t, p) => {
    hiss(v, t + 0.1, { buf: 'brown', ft: 'lowpass', f: 700, to: 240, q: 0.5, dur: 1.7, a: 0.35, hump: 1, vol: 0.9 });
    for (let i = 0; i < 26; i++) { const x = Math.random(), at = 0.05 + 2.2 * x * x * 0.8 + x * 0.3; hiss(v, t + at, { buf: 'pink', f: rnd(420, 1700) * p, q: 2.2, dur: 0.06, a: 0.002, vol: rnd(0.2, 0.6) * (1 - 0.6 * x) }); }
  });

  /* the drill ground: a caller's one word, which is no word; and what answers it, thirty wooden swords and sixty feet */
  def('drill_call', 0.7, 0.4, (v, t, p) => {
    for (const [at, d, f0, f1, a, b] of [[0, 0.16, 172, 190, 560, 1150], [0.2, 0.34, 236, 176, 720, 1240]]) for (const [f, q, k] of [[a, 5, 1], [b, 7, 0.6], [2700, 6, 0.18]]) tone(v, t + at, { type: 'sawtooth', f: f0 * p, to: f1 * p, dur: d, a: 0.03, hump: 1, vol: 0.5 * k, dest: filt(v, 'bandpass', f, q) });
  });
  def('drill_clash', 0.7, 0.35, (v, t, p) => {
    for (let i = 0; i < 13; i++) { const at = Math.abs(rnd(-1, 1) * rnd(0, 1)) * 0.16; tone(v, t + at, { type: 'triangle', f: rnd(560, 980) * p, to: 420, dur: 0.045, a: 0.001, vol: 0.07 }); hiss(v, t + at, { f: rnd(1100, 2200) * p, q: 2.5, dur: 0.03, a: 0.001, vol: 0.16 }); }
    hiss(v, t + 0.1, { buf: 'brown', ft: 'lowpass', f: 210, to: 90, q: 0.6, dur: 0.3, a: 0.03, hump: 1, vol: 0.9 });
  });
}

/* ---------------- the bed's own buffers ---------------- */
/* voices with no words: each a buzz at its own pitch through two bands that move to a new vowel at every syllable; a
   phrase of syllables, a breath, another. Eight of them on a slow sample rate, five and a half seconds, folded so the
   loop has no seam; the bed plays it twice at two speeds, which makes sixteen and hides the loop */
function babble(ctx) {
  const sr = 16000, n = Math.floor(sr * 5.5), fold = Math.floor(sr * 0.3), raw = new Float32Array(n + fold), V = [[300, 870], [390, 1990], [530, 1840], [660, 1720], [730, 1090], [570, 840], [440, 1020], [490, 1350]];
  for (let s = 0; s < 8; s++) {
    const f0 = s % 2 ? rnd(165, 235) : rnd(92, 140), k = 0.35 + 0.65 * Math.random(); let ph = 0, at = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0, lp = 0, f = V[0], pitch = f0, left = Math.floor(rnd(0, 0.8) * sr), len = 1, on = false, words = 0;
    for (at = 0; at < raw.length; at++) {
      if (left-- <= 0) { if (words-- > 0) { on = true; f = V[Math.floor(Math.random() * V.length)]; pitch = f0 * rnd(0.88, 1.18); len = left = Math.floor(rnd(0.11, 0.26) * sr); } else { on = false; words = Math.floor(rnd(4, 13)); len = left = Math.floor(rnd(0.25, 1.3) * sr); } }
      const u = 1 - left / len, e = on ? Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.7 : 0;
      ph += (pitch * (1 + 0.06 * (0.5 - u))) / sr; if (ph > 1) ph -= 1;
      lp += 0.32 * ((ph < 0.12 ? 1 - ph / 0.06 : -0.02) + (Math.random() - 0.5) * 0.25 - lp);
      const x = lp * e, w1 = 2 * Math.cos(2 * Math.PI * f[0] / sr) * 0.965, w2 = 2 * Math.cos(2 * Math.PI * f[1] / sr) * 0.95;
      const y1 = x + w1 * a1 - 0.931 * a2, y2 = x + w2 * b1 - 0.9025 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2;
      raw[at] += (y1 * 0.055 + y2 * 0.045) * k;
    }
  }
  return folded(ctx, raw, n, fold, sr, 0.5);
}
/* small water on stone: a lap is a breath of noise whose top closes as it falls back, and one in four leaves a bubble */
function laps(ctx) {
  const sr = 22050, n = Math.floor(sr * 7.3), fold = Math.floor(sr * 0.6), raw = new Float32Array(n + fold);
  for (let i = 0, at = 0; at < raw.length - 100; i++) {
    const len = Math.floor(rnd(0.28, 0.75) * sr), k = rnd(0.25, 1) ** 1.4, up = rnd(0.12, 0.3); let l1 = 0, l2 = 0;
    for (let j = 0; j < len && at + j < raw.length; j++) { const u = j / len, e = u < up ? (u / up) ** 1.5 : ((1 - u) / (1 - up)) ** 2, c = 0.05 + 0.24 * (u < up ? u / up : (1 - u) / (1 - up)); l1 += c * (Math.random() * 2 - 1 - l1); l2 += 0.02 * (l1 - l2); raw[at + j] += (l1 - l2) * e * k; }
    if (Math.random() < 0.28) { const b = at + Math.floor(len * 0.6), f = rnd(330, 620), m = Math.floor(0.07 * sr); for (let j = 0, ph = 0; j < m && b + j < raw.length; j++) { ph += f * (1 + j / m) / sr; raw[b + j] += Math.sin(6.2832 * ph) * Math.sin(Math.PI * j / m) ** 2 * 0.09 * k; } }
    at += Math.floor(rnd(0.12, 0.62) * sr);
  }
  return folded(ctx, raw, n, fold, sr, 0.6);
}
function folded(ctx, raw, n, fold, sr, peak) {
  const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0); let top = 0;
  d.set(raw.subarray(0, n)); for (let i = 0; i < fold; i++) { const k = i / fold; d[i] = raw[i] * k + raw[n + i] * (1 - k); }
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= peak / (top || 1);
  return buf;
}

/* ---------------- the bed ---------------- */
/* each part's level at 1, against the others */
export const PART = { forge: 0.8, crowd: 1.2, lap: 1, flame: 1, high: 1 };
const KEYS = Object.keys(PART);
let N = null, B = null, want = { forge: 0, crowd: 0, lap: 0, flame: 0, high: 0 };
export function buildIron(root, k) {
  const { ctx, biq, gainTo, loopSrc, lfo, NOISE, crackle } = k, out = [], g = {};
  if (!B || B.ctx !== ctx) B = { ctx };
  N = { ctx, g, made: {}, root, k, out };
  for (const key of KEYS) g[key] = gainTo(0, root);
  /* the furnace */
  const roar = gainTo(1.1, g.forge); out.push(loopSrc(NOISE.brown, biq('lowpass', 170, 0.6, roar), 1), lfo(0.7, 0.09, roar.gain));
  const breath = gainTo(0.2, g.forge); out.push(loopSrc(NOISE.pink, biq('bandpass', 430, 0.7, breath), 0.8), lfo(0.27, 0.17, breath.gain));
  /* the beacon */
  const body = gainTo(1, g.flame); out.push(loopSrc(NOISE.brown, biq('lowpass', 340, 0.5, body), 1.2), lfo(3.1, 0.16, body.gain), lfo(0.83, 0.2, body.gain));
  const lick = gainTo(0.24, g.flame); out.push(loopSrc(NOISE.pink, biq('bandpass', 900, 0.6, lick), 1), lfo(5.3, 0.1, lick.gain));
  if (crackle) out.push(loopSrc(B.crackle || (B.crackle = crackle(4)), biq('bandpass', 1500, 0.5, gainTo(1.4, g.flame)), 0.8));
  /* wind on an edge */
  const e1 = biq('bandpass', 760, 5, g.high), e2 = biq('bandpass', 1240, 9, gainTo(0.5, g.high)); out.push(loopSrc(NOISE.pink, e1, 0.7), loopSrc(NOISE.white, e2, 0.5), lfo(0.09, 190, e1.frequency), lfo(0.061, 260, e2.frequency));
  tuneIron(want, true);
  return out;
}
/* the two with buffers of their own are made the first time they are wanted, one at a time (each a few hundredths of a second) */
function grow(key) {
  const { ctx, g, k, out, made } = N; if (made[key]) return true;
  if (!B[key]) { B[key] = key === 'crowd' ? babble(ctx) : laps(ctx); }
  made[key] = true; const { loopSrc, biq, gainTo, lfo } = k;
  if (key === 'crowd') { const f = biq('lowpass', 2300, 0.4, g.crowd), a = gainTo(0.8, f); out.push(loopSrc(B.crowd, a, 1), loopSrc(B.crowd, gainTo(0.7, f), 0.86), lfo(0.13, 0.15, a.gain)); }
  else { const a = gainTo(1, g.lap); out.push(loopSrc(B.lap, a, 1), loopSrc(B.lap, biq('lowpass', 900, 0.5, gainTo(0.9, g.lap)), 0.71), lfo(0.17, 0.2, a.gain)); }
  return true;
}
/* { forge, crowd, lap, flame, high }, each 0 to 1: how much of each is heard where you stand */
export function tuneIron(o, now) {
  want = { ...want, ...o };
  if (!N) return;
  try { const t = N.ctx.currentTime; for (const key of KEYS) { if ((key === 'crowd' || key === 'lap') && want[key] > 0.01 && !grow(key)) continue; N.g[key].gain.setTargetAtTime(want[key] * PART[key], t, now ? 0.05 : 0.4); } } catch (e) { /* a bed that has been taken down */ }
}
/* what the bed was last told, for a check that has no ears */
export const ironLevels = () => ({ ...want, built: !!N, made: N ? Object.keys(N.made) : [] });
