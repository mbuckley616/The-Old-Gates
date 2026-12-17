// A piano, made as every sound here is: no samples (and, since he heard both, a recorded one before it: RECORDED,
// below, which plays whenever its files have come). Michael, 16 Dec 2026, of the glass (game/opening.js): "very
// atmospheric Piano notes with a lot of echo/reverb. Something slow, deliberate, somber, haunting." (Session 3284.)
//
// The second one. Of the first he said (17 Dec): "a bit less tinny? There isn't much 'body' to them ... It very clearly
// sounds like a fake piano / synth. The harp and music we have in the actual game sounds closer to real instruments."
// The first was one fixed wave under a filter that closed, which is what a synth is. The harp is a string that is
// worked out sample by sample and kept (audio.js, pluckBuf), and this is now made the same way: a note is worked out
// once, as the sum of its string's partials, and kept as a buffer.
//
// What makes it a piano and not an organ, each measured on recorded notes of a real one before it was set here:
//   - a note is mostly its first two partials, and through the middle of the keyboard the second is as strong as
//     the first. The third and above lie twenty decibels under them, not eight;
//   - the partials are not whole multiples: a stiff string's run sharp, more so the higher the note (`stiff`);
//   - every partial dies at a rate of its own, fast at first (the `prompt` sound: eight decibels a second in the
//     bass, over twenty at middle C and thirty above it) and then slowly (the `after` sound, ten decibels down in
//     the bass and thirty at the top), and the two are a fraction of a hertz apart, so that a note moves as it
//     dies. This is most of it: a note that holds its level is an organ's, and the first of these held;
//   - the case gives nothing back under seventy hertz: the lowest notes are heard by their second and third partials;
//   - the hammer lands an eighth of the way along the string, which thins every eighth partial;
//   - under it all is the knock of the case (`knock`): the same few low thuds whatever the note.
// The recordings were measured for those numbers and nothing of them is kept.
//
// Nothing here knows the game's graph. `note` is arithmetic alone, and `strike` and `vault` take the context they are
// to be made in, so that a page with no game in it can render the same piano to a file: that is how a piece is
// listened to before it is chosen. Nobody has heard it but him.

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const db = (d) => 10 ** (d / 20);

export const PIANO = {
  rate: 32000,              // the buffers' own samples a second: nothing in a note lies over 7 kHz
  top: 7000,                // no partial over this (Hz)
  order: [10, 3],           // decibels a partial loses for each doubling of its number, and how many more of them for each octave the note lies over middle C
  tilt: [2500, 8],          // and 8 more for each doubling of its pitch over 2500 Hz
  two: [6, 4, 40, 70, 8],   // through the middle of the keyboard the second partial is as strong as the first: dB more for it, dB less for those over it, between which notes, and over how many that sets in
  low: [72, 12],            // the case gives almost nothing back under this (Hz), and how sharply that sets in
  comb: 0.35,               // how much of a partial is left where the hammer's place thins it most
  prompt: [22, 0.5, 0.12, 34], // the first fall, dB a second at middle C; how it grows with pitch, and with a partial's number; and its most
  after: [-22, 6, -32, -8], // the second sound: its level in dB at middle C, how much lower for each octave up, and its least and most
  slow: [2.5, 0.2, 0.15],   // its fall, dB a second at middle C, and the same two
  beat: [0.25, 0.9],        // how far apart the two are, in Hz, least and most
  twin: [0.3, 0.12],        // the second string of a pair: its share, and how far off it is at most (Hz)
  knock: 0.07,              // the case's knock, beside the note
  secs: [9, 4.5],           // a buffer's length at the bottom of the keyboard and at the top
  damp: [0.2, 0.09],        // the damper's time constant once the key is let go, bottom and top
  soft: [900, 16, 0.75],    // a softer strike is duller: over 900 Hz, 16 dB less for a whole step of `vel` under 0.75
  width: 0.45,              // how far the keyboard is spread from left to right
  peak: [0.6, 0.34],        // how loud a note's buffer is at its loudest, bottom of the keyboard and top
  level: 0.9,
};
/* the case: [Hz, share, seconds to die away by e], the same for every note */
const CASE = [[58, 1, 0.13], [92, 0.9, 0.12], [121, 0.85, 0.1], [163, 0.75, 0.09], [198, 0.7, 0.08], [247, 0.6, 0.07], [305, 0.5, 0.06], [372, 0.45, 0.05],
  [451, 0.38, 0.045], [548, 0.3, 0.04], [663, 0.25, 0.035], [810, 0.2, 0.03], [1010, 0.15, 0.025], [1320, 0.1, 0.02], [1700, 0.07, 0.018], [2300, 0.04, 0.015]];

/* how sharp a stiff string's partials run: measured at 2e-4 an octave under middle C, 3.5e-4 at it, 6e-4 at the A over
   it and 2.5e-3 two octaves up */
const stiff = (midi) => { const o = (midi - 60) / 12; return Math.max(1.5e-4, o < 0.75 ? 3.5e-4 * 2 ** o : 6e-4 * 2 ** (1.6 * (o - 0.75))); };

/* one dying sine added into `out`: a point turned round a circle and drawn in a little each sample, which costs two
   multiplies where a sine costs a hundred. It stops once nothing of it is left to hear */
function ring(out, sr, amp, hz, phase, fall, from = 0) {
  const w = 2 * Math.PI * hz / sr, r = 10 ** (-fall / 20 / sr), c = Math.cos(w) * r, s = Math.sin(w) * r, n = out.length;
  let x = Math.sin(phase) * amp, y = Math.cos(phase) * amp, a = amp;
  for (let i = from; i < n && a > 2e-5; i++) { out[i] += x; const nx = x * c + y * s; y = y * c - x * s; x = nx; a *= r; }
}

/* A note, struck firmly (a softer one is made of it in `strike`), as its samples at `sr` a second. Seeded by the note,
   so that a note is the same every time it is made */
export function note(midi, sr = PIANO.rate) {
  const P = PIANO, f0 = mtof(midi), k = clamp((midi - 21) / 87, 0, 1), B = stiff(midi), n = Math.floor(sr * lerp(P.secs[0], P.secs[1], k)), out = new Float32Array(n);
  let seed = 1000 + midi * 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const up = Math.log2(f0 / 261.63), E = (f) => -P.tilt[1] * Math.log2(Math.max(f, P.tilt[0]) / P.tilt[0]);
  const lowcut = (f) => { const x = (f / P.low[0]) ** P.low[1]; return x / (1 + x); }, order = P.order[0] + P.order[1] * Math.max(0, up);
  const mid = clamp((midi - P.two[2]) / P.two[4], 0, 1) * clamp((P.two[3] - midi) / P.two[4], 0, 1);
  const first = Math.min(P.prompt[3], P.prompt[0] * 2 ** (up * P.prompt[1])), second = P.slow[0] * 2 ** (up * P.slow[1]), under = db(clamp(P.after[0] - P.after[1] * up, P.after[2], P.after[3]));
  let sum = 0;
  for (let i = 1; i <= 64; i++) {
    const f = i * f0 * Math.sqrt((1 + B * i * i) / (1 + B)); if (f > Math.min(P.top, sr * 0.45)) break;
    const a = db(-order * Math.log2(i) + E(f) - E(f0) + (i === 2 ? P.two[0] : i > 2 ? -P.two[1] : 0) * mid) * (P.comb + (1 - P.comb) * Math.abs(Math.sin(i * Math.PI / 8))) / (P.comb + (1 - P.comb) * Math.sin(Math.PI / 8)) * lowcut(f);
    if (a < 8e-4) continue;
    const fall = first * (1 + P.prompt[2] * (i - 1)), off = lerp(P.beat[0], P.beat[1], rnd()) * (rnd() < 0.5 ? -1 : 1);
    ring(out, sr, a * (1 - P.twin[0]), f, 0, fall);
    ring(out, sr, a * P.twin[0], f + (rnd() - 0.5) * 2 * P.twin[1], 0, fall * 1.07);
    ring(out, sr, a * under, f + off, rnd() * 6.283, second * (1 + P.slow[2] * (i - 1)), Math.floor(sr * 0.004));
    sum += a;
  }
  /* the case's knock, as loud as the note's strongest partials together make it */
  for (const [hz, share, tau] of CASE) ring(out, sr, P.knock * share * sum, hz, rnd() * 6.283, 8.686 / tau, Math.floor(sr * 0.0005));
  /* the hammer is felt: it takes three thousandths of a second to land. And the buffer's end is brought down to nothing */
  const land = Math.floor(sr * 0.003), tail = Math.floor(sr * 0.5);
  for (let i = 0; i < land; i++) out[i] *= (i / land) ** 2;
  for (let i = 0; i < tail; i++) out[n - 1 - i] *= i / tail;
  /* every note as loud at its loudest as its place on the keyboard says: the bass a little over the top */
  let peak = 0; for (let i = 0; i < n; i++) { const a = Math.abs(out[i]); if (a > peak) peak = a; }
  const g = lerp(P.peak[0], P.peak[1], k) / (peak || 1); for (let i = 0; i < n; i++) out[i] *= g;
  return out;
}

/* a note's buffer on a context, made once and kept; `warm` makes those a piece will want a few at a time, so that none
   has to be made in the frame it is first struck in */
const kept = new WeakMap();
function bufferOf(ctx, midi) {
  let K = kept.get(ctx); if (!K) kept.set(ctx, K = new Map());
  let b = K.get(midi);
  if (!b) { const d = note(midi); b = ctx.createBuffer(1, d.length, PIANO.rate); b.getChannelData(0).set(d); K.set(midi, b); }
  return b;
}
export function warm(ctx, rows, each = 1) {
  const want = [...new Set(rows.map((r) => r[1]))]; let i = 0;
  const some = () => { for (let j = 0; j < each && i < want.length; j++) bufferOf(ctx, want[i++]); if (i < want.length) setTimeout(some, 30); };
  some();
}

/* One note into `dest`: struck at `t`, `vel` hard (0 to 1), the key held for `hold` seconds. With `real`, a recorded
   note where there is one to play (RECORDED, below). Returns what was started, for whoever must be able to stop it,
   and when it has wholly gone */
export function strike(ctx, dest, t, midi, vel, hold, real = false) {
  const P = PIANO, k = clamp((midi - 21) / 87, 0, 1), v = clamp(vel, 0.02, 1), off = t + Math.max(hold, 0.12), R = real ? take(ctx, midi) : null;
  const damp = R ? RECORDED.damp : lerp(P.damp[0], P.damp[1], k), end = off + (R ? RECORDED.tail : damp * 7);
  const src = ctx.createBufferSource(), env = ctx.createGain();
  if (R) { src.buffer = R.buf; src.playbackRate.value = R.rate; env.gain.setValueAtTime(v ** 1.2 * RECORDED.gain * P.level, t); src.connect(env); }
  else {
    const tone = ctx.createBiquadFilter(); src.buffer = bufferOf(ctx, midi);
    tone.type = 'highshelf'; tone.frequency.value = P.soft[0]; tone.gain.value = clamp(-P.soft[1] * (P.soft[2] - v), -18, 4);
    env.gain.setValueAtTime(v ** 1.4 * P.level, t); src.connect(tone); tone.connect(env);
  }
  env.gain.setTargetAtTime(0, off, damp); src.start(t); src.stop(end);
  let out = env;
  if (P.width > 0 && ctx.createStereoPanner) { const pan = ctx.createStereoPanner(); pan.pan.value = clamp((midi - 62) / 40, -1, 1) * P.width; env.connect(pan); out = pan; }
  out.connect(dest);
  return { srcs: [src], end };
}

/* The recorded piano. He heard the piece on the piano above and on recorded notes of a real one, and of the second:
   "It sounds a bit better" (Michael, 17 Dec 2026). These are the game's only sound files (sounds/piano/, with whose
   they are and on what terms: CREDITS.md there): one soft strike of every third key, and a key between two is the
   nearer one played a little faster or slower. They are asked for once, when the sound is first made, and until every
   one has come, or if one never does, the piano above plays: a note here is never silence. `near` is how far a note
   may lie from a recorded one and still be played from it. */
export const RECORDED = {
  from: '../../sounds/piano/', near: 2, gain: 1.15, damp: 0.16, tail: 1.2,
  notes: { 33: 'A1', 36: 'C2', 39: 'Ds2', 42: 'Fs2', 54: 'Fs3', 57: 'A3', 60: 'C4', 63: 'Ds4', 66: 'Fs4', 69: 'A4', 72: 'C5', 75: 'Ds5', 78: 'Fs5', 81: 'A5', 84: 'C6' },
};
const takes = new WeakMap();
export function record(ctx) {
  let T = takes.get(ctx); if (T) return T;
  takes.set(ctx, T = { ready: false, failed: false, bufs: new Map() });
  Promise.all(Object.entries(RECORDED.notes).map(async ([m, name]) => {
    const r = await fetch(new URL(RECORDED.from + name + '.mp3', import.meta.url)); if (!r.ok) throw new Error(name + ' ' + r.status);
    T.bufs.set(+m, await ctx.decodeAudioData(await r.arrayBuffer()));
  })).then(() => { T.ready = true; }, () => { T.failed = true; });
  return T;
}
/* whether a note struck now would be a recorded one */
export const recorded = (ctx) => !!takes.get(ctx)?.ready;
function take(ctx, midi) {
  const T = takes.get(ctx); if (!T || !T.ready) return null;
  let near = null; for (const m of T.bufs.keys()) if (near === null || Math.abs(m - midi) < Math.abs(near - midi)) near = m;
  return near !== null && Math.abs(near - midi) <= RECORDED.near ? { buf: T.bufs.get(near), rate: 2 ** ((midi - near) / 12) } : null;
}

/* The room it is heard in: a long one. Stereo noise under a fall that is fast at first and then very slow, the top
   going first, as the game's hall is made (audio.js, impulse) but three times its length, and with a gap before it
   so that a note is heard clean and then answered. `seed` makes it the same room every time */
export function vault(ctx, secs = 6.5, gap = 0.035, seed = 11) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), g = Math.floor(sr * gap), buf = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c); let lp = 0, low = 0, s = seed + c * 977;
    for (let i = g; i < n; i++) {
      const x = (i - g) / (n - g); s = (s * 16807) % 2147483647;
      lp += (0.42 * (1 - x) ** 2.2 + 0.06) * ((s / 2147483647) * 2 - 1 - lp);
      /* (and nothing under about 200 Hz: a room that answers the bass as loudly as the rest is a rumble, not a room) */
      low += 0.028 * (lp - low);
      d[i] = (lp - low) * (0.75 * Math.exp(-9 * x) + 0.25 * Math.exp(-4.2 * x)) * Math.min(1, (i - g) / 400);
    }
  }
  return buf;
}
