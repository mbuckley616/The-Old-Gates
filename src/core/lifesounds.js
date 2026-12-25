// What the small life of a region is heard to do (render/wildlife.js; Session 3493): synthesised as every sound of the
// game's is, quiet, and played at a place, so each thins with distance and is gone at ninety metres (core/audio.js).
// `def` and the primitives are the audio's own, handed in: this file makes no sound by itself. Each recipe is
// (voice, time, pitch). Every level is a first guess that nobody has heard in the game.
const rnd = (a, b) => a + Math.random() * (b - a);
export function lifeSounds(def, { tone, hiss, trem, filt }) {
  /* a lark going up: a long run of quick high notes that never settles */
  def('lark', 3.2, 0.25, (v, t, p) => { let at = 0; while (at < 2.9) { const d = rnd(0.045, 0.11), f = rnd(3000, 5400) * p; tone(v, t + at, { f, to: f * rnd(0.82, 1.22), dur: d, vol: 0.035, a: 0.008, hump: 1 }); at += d + (Math.random() < 0.12 ? rnd(0.06, 0.16) : 0.012); } });
  /* a swallow's twitter as it goes by: a few dry chips and a little rattle */
  def('swallow', 0.9, 0.15, (v, t, p) => { let at = 0; for (let i = 0, n = 5 + Math.floor(Math.random() * 5); i < n; i++) { const f = rnd(4200, 6600) * p; tone(v, t + at, { f, to: f * rnd(0.7, 0.9), dur: 0.04, vol: 0.03, a: 0.004, hump: 1 }); at += rnd(0.05, 0.11); } });
  /* a crow: two or three flat harsh caws */
  def('crow_caw', 1.5, 0.3, (v, t, p) => {
    for (let i = 0, n = Math.random() < 0.5 ? 2 : 3; i < n; i++) {
      const at = t + i * 0.42, am = trem(v, at, 0.3, 74 * rnd(0.9, 1.1), 0.75, filt(v, 'bandpass', 1350 * p, 1.6));
      tone(v, at, { type: 'sawtooth', f: 560 * p, to: 440 * p, dur: 0.28, a: 0.02, hump: 1, vol: 0.2, dest: am });
      hiss(v, at, { buf: 'pink', f: 1700 * p, q: 1.2, dur: 0.26, a: 0.03, hump: 1, vol: 0.1 });
    }
  });
  /* a raven overhead: a deep croak, twice, from the chest */
  def('raven_croak', 1.2, 0.45, (v, t, p) => {
    for (let i = 0; i < 2; i++) {
      const at = t + i * 0.5, am = trem(v, at, 0.34, 36 * rnd(0.9, 1.1), 0.85, filt(v, 'bandpass', 820 * p, 1.4));
      tone(v, at, { type: 'sawtooth', f: 205 * p, to: 160 * p, dur: 0.32, a: 0.025, hump: 1, vol: 0.34, dest: am });
      tone(v, at, { type: 'square', f: 410 * p, to: 330 * p, dur: 0.3, a: 0.03, hump: 1, vol: 0.05, dest: am });
    }
  });
  /* a woodpecker: a roll of knocks on a dead bough, a second long, falling away */
  def('woodpecker', 1.0, 0.5, (v, t, p) => {
    const n = 12 + Math.floor(Math.random() * 5), gap = rnd(0.046, 0.056), f = rnd(820, 1050) * p;
    for (let i = 0; i < n; i++) { const k = 1 - 0.55 * (i / n), at = t + i * gap; tone(v, at, { type: 'triangle', f, to: f * 0.62, dur: 0.028, vol: 0.2 * k, a: 0.001 }); hiss(v, at, { f: 1500 * p, q: 3, dur: 0.02, a: 0.001, vol: 0.2 * k }); }
  });
  /* a woodpigeon: five soft low notes, the second the longest */
  def('pigeon_coo', 3.0, 0.3, (v, t, p) => {
    const f = rnd(400, 450) * p;
    for (const [at, d, k] of [[0, 0.36, 0.7], [0.5, 0.62, 1], [1.3, 0.36, 0.8], [1.82, 0.26, 0.6], [2.22, 0.3, 0.6]]) tone(v, t + at, { f: f * 1.04, to: f * 0.93, dur: d, vol: 0.085 * k, a: d * 0.35, hump: 1 });
  });
  /* pigeons going up: wings struck together, quick, and the whistle of them after */
  def('pigeon_clap', 1.3, 0.2, (v, t, p) => {
    for (let i = 0; i < 7; i++) hiss(v, t + i * 0.085 + rnd(0, 0.03), { f: rnd(1900, 2600) * p, q: 1.1, dur: 0.05, a: 0.002, vol: 0.5 * (1 - i * 0.08) });
    hiss(v, t + 0.3, { buf: 'pink', f: 3200 * p, to: 2200 * p, q: 3, dur: 0.9, a: 0.3, hump: 1, vol: 0.08 });
  });
  /* a heron put up: one long harsh croak */
  def('heron_cry', 0.7, 0.35, (v, t, p) => {
    const am = trem(v, t, 0.55, 52, 0.9, filt(v, 'bandpass', 1500 * p, 1.1));
    tone(v, t, { type: 'sawtooth', f: 400 * p, to: 300 * p, dur: 0.5, a: 0.04, hump: 1, vol: 0.3, dest: am });
    hiss(v, t, { buf: 'pink', f: 2000 * p, q: 1, dur: 0.45, a: 0.05, hump: 1, vol: 0.16, dest: am });
  });
  /* the farms' animals (Session 3586). A sheep: a voice that shakes, held on one vowel and let fall at its end; the ewe's
     broad and flat, the ram's low and rough, the lamb's thin and high */
  const bleat = (name, f0, dur, shake, body, rough) => def(name, dur + 0.15, 0.4, (v, t, p) => {
    const long = dur * rnd(0.8, 1.15), am = trem(v, t, long + 0.1, shake * rnd(0.92, 1.08), 0.5, filt(v, 'bandpass', body * p, 1.5)), hi = trem(v, t, long + 0.1, shake, 0.45, filt(v, 'bandpass', body * 2.3 * p, 2.4));
    tone(v, t, { type: 'sawtooth', f: f0 * 0.94 * p, to: f0 * 1.05 * p, dur: long * 0.3, a: 0.04, hump: 1, vol: 0.2, dest: am });
    tone(v, t + long * 0.12, { type: 'sawtooth', f: f0 * 1.04 * p, to: f0 * 0.84 * p, dur: long * 0.86, a: 0.05, hump: 1, vol: 0.42, dest: am });
    tone(v, t + long * 0.12, { type: 'sawtooth', f: f0 * 1.04 * p, to: f0 * 0.84 * p, dur: long * 0.8, a: 0.05, hump: 1, vol: 0.2, dest: hi });
    hiss(v, t, { buf: 'pink', f: body * 1.6 * p, q: 1, dur: long, a: 0.06, hump: 1, vol: rough, dest: am });
  });
  bleat('ewe_bleat', 265, 0.85, 9.5, 900, 0.07); bleat('ram_bleat', 150, 0.95, 8, 620, 0.12); bleat('lamb_bleat', 520, 0.5, 11.5, 1500, 0.03);
  /* a cow lowing: it opens from a shut mouth, swells and is let down */
  const low = (name, f0, dur, open) => def(name, dur + 0.3, 0.5, (v, t, p) => {
    const long = dur * rnd(0.85, 1.15), a = filt(v, 'lowpass', open * p, 1.4), b = filt(v, 'bandpass', open * 1.7 * p, 3);
    tone(v, t, { type: 'sawtooth', f: f0 * 0.86 * p, to: f0 * p, dur: long * 0.45, a: 0.18, hump: 1, vol: 0.3, dest: a });
    tone(v, t + long * 0.2, { type: 'sawtooth', f: f0 * 1.02 * p, to: f0 * 0.8 * p, dur: long * 0.8, a: long * 0.25, hump: 1, vol: 0.55, dest: a });
    tone(v, t + long * 0.3, { type: 'sawtooth', f: f0 * 1.02 * p, to: f0 * 0.82 * p, dur: long * 0.55, a: long * 0.2, hump: 1, vol: 0.16, dest: b });
  });
  low('cow_low', 118, 1.7, 420); low('calf_low', 215, 0.9, 760);
  /* a hen talking to herself: a few short soft clucks, now and then a long one drawn up at the end */
  def('hen_cluck', 1.4, 0.3, (v, t, p) => {
    const out = filt(v, 'bandpass', 1050 * p, 1.6); let at = 0; for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) { const f = rnd(420, 520) * p; tone(v, t + at, { type: 'sawtooth', f: f * 1.2, to: f * 0.7, dur: 0.055, a: 0.006, vol: 0.28, dest: out }); at += rnd(0.13, 0.3); }
    if (Math.random() < 0.3) tone(v, t + at, { type: 'sawtooth', f: 480 * p, to: 760 * p, dur: 0.3, a: 0.05, hump: 1, vol: 0.2, dest: out });
  });
  def('hen_squawk', 1.0, 0.25, (v, t, p) => {
    const out = filt(v, 'bandpass', 1500 * p, 1.1); for (let i = 0; i < 4; i++) { const f = rnd(620, 840) * p; tone(v, t + i * 0.15 + rnd(0, 0.03), { type: 'sawtooth', f, to: f * 1.35, dur: 0.1, a: 0.01, hump: 1, vol: 0.36, dest: out }); }
    for (let i = 0; i < 7; i++) hiss(v, t + 0.05 + i * 0.075, { f: 900, q: 0.8, dur: 0.05, a: 0.01, vol: 0.12 });
  });
  /* the cock at daybreak: four notes, the third the high one and the last held and let go */
  def('cock_crow', 2.2, 0.5, (v, t, p) => {
    const out = filt(v, 'bandpass', 1500 * p, 0.9), n = (at, f, to, dur, vol) => { tone(v, t + at, { type: 'sawtooth', f: f * p, to: to * p, dur, a: 0.03, hump: 1, vol, dest: out }); tone(v, t + at, { type: 'square', f: f * 2 * p, to: to * 2 * p, dur, a: 0.03, hump: 1, vol: vol * 0.2, dest: out }); };
    n(0, 430, 560, 0.18, 0.32); n(0.22, 560, 640, 0.16, 0.34); n(0.42, 760, 900, 0.42, 0.46); n(0.86, 860, 480, 0.85, 0.42);
  });
  /* a squirrel going up its tree: a few dry chits and claws on bark */
  def('squirrel_chit', 0.6, 0.15, (v, t, p) => {
    for (let i = 0; i < 4; i++) tone(v, t + i * 0.1 + rnd(0, 0.02), { f: 2700 * p, to: 1700 * p, dur: 0.04, vol: 0.05, a: 0.003 });
    hiss(v, t + 0.05, { f: 3800, q: 2, dur: 0.4, a: 0.05, hump: 1, vol: 0.05 });
  });
}
