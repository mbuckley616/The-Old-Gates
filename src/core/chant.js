// The old stones' own sound (Session 3848): men's voices low in a great stone room, and over them something exact, a machine. Michael, 28 Dec 2026, of the first
// one: "a bit too 'happy go lucky' - it should convey power, but it's too happy/uplifting at the moment. Maybe more of like a chorus, gregorian chant style,
// mixed with some technical / synthy sounds? Something almost like futuristic UI sound effects."
//
// THE VOICES sing one line in unison, slow, in the first mode (D, and its third is the minor one, F), over the ground note and the fifth over it. As the power
// comes home a second row of them takes the same line a fifth higher, note for note, as the oldest written singing for more than one voice does; and all of them come to rest on
// the bare octave and fifth, with no third in it at all, so that it is neither glad nor sorry. Each is one singer: a buzz (a saw) with a slow
// waver of its own, a few hundredths of a tone off and up to a twentieth of a second late, sung through a man's throat (five resonances, which go from a closed "oo" to an open "ah").
// THE MACHINE keeps the time of the light (SLOW, fx/awaken.js): a row of quick dry ticks at each pull, a stepped chirp that climbs through nothing but octaves and
// fifths, a low hum that opens as the light comes in, and at the end the bolt going home.
//
// `play(c, out, t, o)` takes a context and a node, as core/orchestra.js does, so that a page with no game in it can render it. o: { kind 'gift' | 'reveal', beat (when the light is
// home), pulls [from, to, how many], up (semitones), mix 'a' | 'b' | 'c' }. Every roll in it comes off one stream, so it is the same each time. Levels were set by the meter; nobody here has heard it.
export const MIX = { a: [1.12, 0.36], b: [0.9, 0.78], c: [0.4, 1.2] }, PICK = 'b';   /* mostly voices; half and half; mostly machine: [voices, machine] */
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/* the line: [when, note], as shares of the way to the beat, and what it rests on */
export const LINE = [[0.04, 50], [0.2, 53], [0.31, 52], [0.41, 50], [0.54, 48], [0.63, 50], [0.75, 53], [0.87, 52], [1, 50]];
export const SHORT = [[0.08, 50], [0.42, 53], [0.66, 52], [0.84, 48], [1, 50]];
/* a man's five resonances: Hz, how loud, how wide */
const OO = [[300, 0.9, 80], [640, 0.22, 100], [2250, 0.03, 110], [2450, 0.03, 120], [2750, 0.015, 130]], AH = [[560, 1.5, 130], [980, 0.62, 140], [2250, 0.26, 120], [2480, 0.24, 130], [2800, 0.1, 140]];

const rooms = new WeakMap();
function room(c) {   /* 4.2 seconds of stone: a gap, a few hard early answers, and a tail that darkens as it goes */
  let b = rooms.get(c); if (b) return b; const r = c.sampleRate, n = Math.round(r * 4.2); b = c.createBuffer(2, n, r); const R = stream(77);
  for (let q = 0; q < 2; q++) { const d = b.getChannelData(q); let lo = 0; for (let i = 0; i < n; i++) { const t = i / r, k = 0.5 * Math.exp(-t * 1.4) + 0.03; lo += ((R() * 2 - 1) - lo) * k; d[i] = t < 0.028 ? 0 : lo * Math.exp(-t * 1.65) * Math.min(1, (t - 0.028) * 22) / Math.sqrt(k); } for (let i = 0; i < 9; i++) { const at = Math.round(r * (0.03 + 0.014 * i + 0.012 * R())); d[at] += (R() < 0.5 ? -1 : 1) * 2.2 * 0.8 ** i; } }
  rooms.set(c, b); return b;
}
export const ready = (c) => { room(c); };
const stream = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export function play(c, out, t0, o = {}) {
  const { kind = 'gift', beat = 4.1, pulls = [1.6, 4.1, 5], up = 0, mix = PICK } = o, gift = kind === 'gift', [V, M] = MIX[mix] || MIX[PICK], R = stream(gift ? 4111 : 907), B = t0 + beat, end = B + (gift ? 2.5 : 1.7), all = [];
  const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, pan = (x, to) => { const p = c.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
  const osc = (type, f, to, a, b) => { const q = c.createOscillator(); q.type = type; q.frequency.value = f; q.connect(to); q.start(a); q.stop(b); all.push(q); return q; };
  const filt = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  const master = gain(gift ? 0.8 : 0.7, out), hall = c.createConvolver(); hall.buffer = room(c); hall.connect(gain(0.62, master));
  const voices = gain(V, null), wetV = gain(0.75, hall); voices.connect(gain(0.8, master)); voices.connect(wetV); const machine = gain(M, null); machine.connect(gain(1, master)); machine.connect(gain(0.16, hall));

  /* ---- the voices. Three throats, left, middle and right, a little unlike each other */
  const throats = [[-0.5, 0.96], [0.06, 1], [0.5, 1.05]].map(([x, k]) => {
    const into = gain(1, null), p = pan(x, voices); OO.forEach(([f, a, w], i) => { const [f2, a2, w2] = AH[i], q = filt('bandpass', f * k, f / w, null), g = gain(a, p); q.connect(g); into.connect(q); for (const [P, v, z] of [[q.frequency, f * k, f2 * k], [q.Q, f / w, f2 / w2], [g.gain, a, a2]]) { P.setValueAtTime(v, t0); P.linearRampToValueAtTime(v + (z - v) * 0.35, t0 + beat * 0.55); P.linearRampToValueAtTime(z, B + 0.12); P.setTargetAtTime(v + (z - v) * 0.5, B + 0.9, 0.7); } });
    into.connect(gain(0.5, filt('lowpass', 330, 0.7, p))); return into;   /* (the chest: the note itself, under what the mouth makes of it) */
  });
  /* the ground is sung with the mouth all but shut: the fifth part of a low note is the glad third, and an open mouth would let it out */
  throats.push(filt('lowpass', 190, 0.8, gain(0.95, voices)));
  const sing = (line, off, from, loud, th, rest) => {
    const late = R() * 0.05, cents = (R() * 2 - 1) * 9, g = gain(0, throats[th]), q = osc('sawtooth', hz(line[0][1] + off + up), g, Math.max(t0, t0 + from * beat - 0.05), end + 0.8); q.detune.value = cents;
    const wave = osc('sine', 4.6 + R() * 0.9, gain(0, q.detune), t0, end + 0.8), deep = gain(0, q.detune); wave.connect(deep); deep.gain.setValueAtTime(3, t0); deep.gain.linearRampToValueAtTime(13, B + 0.6);
    let last = 0; for (const [k, m] of line) { if (k < from - 0.001) { q.frequency.setValueAtTime(hz(m + off + up), t0); continue; } const at = t0 + k * beat + late, home = k === 1; q.frequency.setTargetAtTime(hz((home ? rest : m + off) + up), at, home ? 0.02 : 0.045); const level = loud * (0.5 + 0.5 * k) * (home ? 1.75 : 0.9 + 0.2 * R()); if (last) g.gain.setTargetAtTime(level * 0.72, at - 0.05, 0.03); g.gain.setTargetAtTime(level, at, last ? 0.09 : 0.22); last = at; }
    g.gain.setTargetAtTime(0, end - 0.55 - R() * 0.15, 0.32);
  };
  const L = gift ? LINE : SHORT, held = [[0.02, 38], [1, 38]];
  sing(held, 0, 0.02, 0.42, 3, 38); sing(held, 0, 0.02, 0.36, 3, 38); sing([[0.02, 45], [1, 45]], 0, 0.02, 0.24, 3, 45);
  for (let i = 0; i < 4; i++) sing(L, 0, L[0][0], 0.36, [0, 1, 2, 1][i], 50); sing(L, -12, L[0][0], 0.2, 2, 38);
  /* (the last note of the low row is the ground's own; of the high row, the fifth) */
  if (gift) for (let i = 0; i < 3; i++) sing(L, 7, 0.54, 0.27, i, 57);

  /* ---- the machine */
  const tick = (at, f, vol, x = 0, len = 0.012) => { const g = gain(0, pan(x, machine)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.001); g.gain.exponentialRampToValueAtTime(vol * 0.002, at + len); osc('square', f, filt('bandpass', f, 2.2, g), at, at + len + 0.01); };
  const note = (at, m, vol, len, x = 0, type = 'sine') => { const g = gain(0, pan(x, machine)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.003); g.gain.setValueAtTime(vol, at + len * 0.7); g.gain.linearRampToValueAtTime(0, at + len); osc(type, hz(m + up), g, at, at + len + 0.01); };
  /* it answers the hand: two dry notes, the second a fourth under the first */
  if (gift) { note(t0 + 0.42, 74, 0.14, 0.05, -0.15); note(t0 + 0.5, 69, 0.17, 0.09, 0.15); tick(t0 + 0.42, 3100, 0.2); }
  const [p0, p1, n] = pulls, one = (p1 - p0) / n;
  for (let i = 0; i < n; i++) {
    const a = t0 + p0 + i * one; for (let j = 0; j < 12; j++) if (j < 8 || (i * 5 + j * 3) % 4) tick(a + one * (0.06 + j / 16), j % 4 ? 2300 + ((i * 7 + j * 5) % 4) * 380 : 1500, (0.36 + 0.06 * i) * (j % 4 ? 0.7 : 1), ((j * 5) % 7 - 3) / 5);
    /* the data: eight short steps through octaves and fifths only, from a note higher at each pull */
    const S = [0, 12, 7, 12, 0, 19, 12, 24], base = [50, 50, 57, 57, 62][Math.min(i, 4)]; for (let j = 0; j < 8; j++) note(a + one * (0.5 + j * 0.055), base + S[j], 0.075 + 0.012 * i, one * 0.05, (j % 2 ? 0.4 : -0.4), 'square');
    { const g = gain(0, machine), q = osc('sine', hz(38 + up), g, a, a + one); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.16 + 0.03 * i, a + 0.02); g.gain.setTargetAtTime(0, a + 0.05, 0.07); q.frequency.setValueAtTime(hz(45 + up), a); q.frequency.exponentialRampToValueAtTime(hz(38 + up), a + 0.08); }
  }
  /* the hum under it, that opens as the light comes in, and is cut off dead as it is home */
  { const g = gain(0, machine), f = filt('lowpass', 120, 5, g); for (const [d, x] of [[-5, 38], [6, 38], [0, 45]]) osc('sawtooth', hz(x + up), f, t0 + 0.2, B + 0.05).detune.value = d; f.frequency.setValueAtTime(110, t0 + 0.2); f.frequency.exponentialRampToValueAtTime(190, t0 + p0); f.frequency.exponentialRampToValueAtTime(gift ? 1250 : 700, B - 0.03); g.gain.setValueAtTime(0, t0 + 0.2); g.gain.linearRampToValueAtTime(0.045, t0 + p0); g.gain.linearRampToValueAtTime(0.11, B - 0.04); g.gain.linearRampToValueAtTime(0, B); }
  /* the bolt: a low blow that sinks, the clack of it, and after it one small dry sign that it has been taken in */
  { const g = gain(0, machine), q = osc('sine', 120, g, B, B + 1.3); q.frequency.setValueAtTime(gift ? 118 : 90, B); q.frequency.exponentialRampToValueAtTime(hz(26 + up), B + 0.22); const h = gift ? 0.95 : 0.5; g.gain.setValueAtTime(0, B); g.gain.linearRampToValueAtTime(h, B + 0.006); g.gain.setTargetAtTime(h * 0.45, B + 0.03, 0.09); g.gain.setTargetAtTime(0, B + 0.35, 0.22);
    const nb = c.createBuffer(1, Math.round(c.sampleRate * 0.12), c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / c.sampleRate * 55); for (const [at, f, v] of [[0, 340, 1.5], [0.055, 190, 1.2]]) { const s = c.createBufferSource(); s.buffer = nb; s.connect(filt('bandpass', f, 1.1, gain(v * (gift ? 1 : 0.55), machine))); s.start(B + at); } tick(B, 1700, 0.35, 0, 0.02);
    if (gift) { note(B + 0.62, 74, 0.09, 0.06, 0.2); note(B + 0.72, 74, 0.11, 0.12, -0.2); tick(B + 0.62, 2900, 0.13); } }
  /* what is left of it is let go of when the last of the room has gone */
  if (all.length) all[0].onended = () => setTimeout(() => { try { master.disconnect(); } catch (e) { /* gone already */ } }, 5200);
  return { end: end + 4 };
}
