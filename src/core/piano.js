// A piano, made as every sound here is: no samples. Michael, 16 Dec 2026, of the glass (game/opening.js): "very
// atmospheric Piano notes with a lot of echo/reverb. Something slow, deliberate, somber, haunting." (Session 3283.)
//
// It is a soft one, felt on the hammers and the lid down: what is wanted is a note that blooms and hangs, not one that
// rings. A note is two strings a few cents apart (so that it moves as it dies), a tone that is bright as the hammer
// lands and closes in the first half second, and a loudness that falls fast and then slowly, slower the lower the note.
// Nothing here knows the game's graph: every function takes the context it is to be made in, so that a page with no
// game in it can render the same piano to a file (which is how a piece is listened to before it is chosen).
//
// Every number is a first guess, set by measuring what was rendered and never by ear: no one has heard it but him.

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export const PIANO = {
  attack: 0.007,            // seconds for the hammer to land
  bloom: 0.22,              // how fast the first loudness falls to `body` of itself (a time constant, seconds)
  body: 0.42,
  ring: [5.2, 1.1],         // the long fall's time constant at the bottom of the keyboard (A0) and at the top (C8)
  damp: 0.22,               // the damper's, once the key is let go
  cents: [0.7, 2.4],        // how far apart the two strings are, bottom and top
  bright: [10, 6.5],       // the tone's opening, as a multiple of the note's own pitch, at a loud strike: bottom, top
  close: 0.38,              // how fast that closes to `dark` times the pitch
  dark: [4.6, 3.2],
  thud: 0.05,               // the hammer's own knock, beside the note
  width: 0.5,               // how far the keyboard is spread from left to right
};

/* the strings' shapes, three by register, kept on the context they were made for. A low string has many partials and
   a high one few; each falls off faster than a saw's, which is the felt */
const waves = new WeakMap();
function waveOf(ctx, midi) {
  let W = waves.get(ctx);
  if (!W) {
    const make = (n, p, even) => { const re = new Float32Array(n + 1), im = new Float32Array(n + 1); for (let i = 1; i <= n; i++) im[i] = (i % 2 ? 1 : even) / i ** p; return ctx.createPeriodicWave(re, im); };
    W = [make(26, 1.08, 0.8), make(16, 1.28, 0.75), make(8, 1.6, 0.65)]; waves.set(ctx, W);
  }
  return W[midi < 50 ? 0 : midi < 74 ? 1 : 2];
}
const knocks = new WeakMap();
function knockOf(ctx) {
  let b = knocks.get(ctx);
  if (!b) { const n = Math.floor(ctx.sampleRate * 0.06); b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); let s = 7; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647 * 2 - 1) * (1 - i / n) ** 2; } knocks.set(ctx, b); }
  return b;
}

/* One note into `dest`: struck at `t`, `vel` hard (0 to 1), the key held for `hold` seconds. Returns what was started,
   for whoever must be able to stop it, and when it has wholly gone */
export function strike(ctx, dest, t, midi, vel, hold) {
  const P = PIANO, f = mtof(midi), k = clamp((midi - 21) / 87, 0, 1), v = clamp(vel, 0.02, 1);
  /* a soft strike is duller as well as quieter, and the top of the keyboard is quieter than its middle */
  const peak = v ** 1.5 * lerp(0.5, 0.26, k), ring = lerp(P.ring[0], P.ring[1], k), off = t + Math.max(hold, 0.12), end = off + P.damp * 6;
  const env = ctx.createGain(), tone = ctx.createBiquadFilter(), srcs = [];
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(peak, t + P.attack);
  env.gain.setTargetAtTime(peak * P.body, t + P.attack, P.bloom); env.gain.setTargetAtTime(0, t + P.attack + P.bloom * 2.5, ring);
  env.gain.setTargetAtTime(0, off, P.damp);
  tone.type = 'lowpass'; tone.Q.value = 0.4;
  const open = Math.min(f * lerp(P.bright[0], P.bright[1], k) * (0.45 + 0.55 * v), 11000), shut = Math.min(f * lerp(P.dark[0], P.dark[1], k), 7000);
  tone.frequency.setValueAtTime(open, t); tone.frequency.setTargetAtTime(shut, t + P.attack, P.close);
  const cents = lerp(P.cents[0], P.cents[1], k), wave = waveOf(ctx, midi);
  for (const d of [-cents, cents]) { const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = f; o.detune.value = d; o.connect(tone); o.start(t); o.stop(end); srcs.push(o); }
  tone.connect(env);
  if (P.thud > 0) {
    const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = knockOf(ctx); nf.type = 'bandpass'; nf.frequency.value = clamp(f * 3, 300, 2600); nf.Q.value = 0.8; ng.gain.value = P.thud * v * v;
    n.connect(nf); nf.connect(ng); ng.connect(env); n.start(t); srcs.push(n);
  }
  let out = env;
  if (P.width > 0 && ctx.createStereoPanner) { const pan = ctx.createStereoPanner(); pan.pan.value = clamp((midi - 62) / 40, -1, 1) * P.width; env.connect(pan); out = pan; }
  out.connect(dest);
  return { srcs, end, tail: out === env ? [env, tone] : [env, tone, out] };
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

/* A piece is rows of [beat it begins on, MIDI note, beats it is written to last, how hard, 0 to 1], in order of
   beginning (core/scores.js). What is to be struck from beat `a` up to but not at beat `b`, as [row, ...]; a pedal
   holds every note at least `pedal` beats */
export function due(piece, a, b) {
  const out = [];
  for (const r of piece.notes) { if (r[0] >= b) break; if (r[0] >= a) out.push(r); }
  return out;
}
