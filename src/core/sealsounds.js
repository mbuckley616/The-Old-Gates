// The seal at the end of a great gate, heard (Session 3913; game/sealmoment.js has the times). Four sorts of thing and no tune: stone on stone; the wind, and its absence, which is
// the loudest thing in it; the wind's own piece (core/elementpiece.js; Session 3924), whose great beat falls as the hall lights and which is silent again before the glimpse; and for the one
// who looks up, one low knock with nothing after it. Nobody has heard any of it: levels are by the meter.
import { ready } from './chant.js';
import { elementPiece } from './elementpiece.js';
import { strike, vault, record, recorded } from './piano.js';

/* the glass's room, made once; and the piano's recorded notes sent for with it. Both as the hand goes on the seal, a good ten seconds before they are wanted, or the first chord is the piano worked out in code */
const rooms = new WeakMap(), room = ([c, out]) => { let R = rooms.get(c); if (R) return R; record(c); const conv = c.createConvolver(), back = c.createGain(), dry = c.createGain(), low = c.createBiquadFilter(); conv.buffer = vault(c); back.gain.value = 2.1; dry.gain.value = 1.35; low.type = 'highpass'; low.frequency.value = 90;
  low.connect(conv); conv.connect(back); back.connect(out); dry.connect(out); rooms.set(c, R = { dry, low }); return R; };
export function sealSounds(def, KIT) {
  const { tone, hiss, trem } = KIT, R = Math.random;
  const grind = (v, t, dur, vol, f = 150) => { hiss(v, t, { buf: 'brown', ft: 'bandpass', f, to: f * 1.5, q: 1.6, dur, a: dur * 0.3, vol, dest: trem(v, t, dur, 19, 0.6, v.out) }); hiss(v, t, { buf: 'pink', f: 900 + 300 * R(), to: 600, q: 3, dur: dur * 0.9, a: dur * 0.4, vol: vol * 0.16 }); };
  const thud = (v, t, vol, f = 62) => { tone(v, t, { f, to: f * 0.5, dur: 0.5, a: 0.004, vol }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, to: 90, q: 0.7, dur: 0.35, a: 0.003, vol: vol * 0.9 }); };
  const wind = (v, t, dur, a, f0, f1, vol, q = 0.8) => hiss(v, t, { buf: 'pink', f: f0, to: f1, q, dur, a, vol });
  /* the hands on it: stone taken hold of; a palm, and the hum of what is under it */
  def('seal_grip', 0.8, 0.4, (v, t) => { thud(v, t, 0.3, 90); grind(v, t + 0.1, 0.5, 0.3); });
  def('seal_palm', 1.6, 0.4, (v, t) => { const w = KIT.way && KIT.way(); if (w) { ready(w[0]); room(w); } tone(v, t, { f: 73.4, dur: 1.5, a: 0.3, vol: 0.3 }); tone(v, t + 0.1, { f: 293.7, dur: 1.2, a: 0.4, vol: 0.05 }); });
  def('seal_draw', 0.7, 0.4, (v, t) => { grind(v, t, 0.6, 0.62, 120 + 40 * R()); wind(v, t, 0.65, 0.3, 500, 1300, 0.12); });
  def('seal_pull', 0.9, 0.5, (v, t) => { wind(v, t, 0.7, 0.55, 1500, 260, 0.3, 1.4); tone(v, t, { f: 147, to: 110, dur: 0.8, a: 0.2, vol: 0.14 }); });
  def('seal_back', 0.9, 0.4, (v, t) => { grind(v, t, 0.4, 0.4, 190); thud(v, t + 0.34, 0.35, 70); });
  /* what the seal does under each hand (Session 3932). Mended it eases, a note at a time, up the wind's own chord; taken from, the stone cries out: a long bent note with its own half-tone against it, and grit in it */
  [146.8, 220, 293.7, 440, 493.9, 587.3].forEach((f, i) => def('seal_ease' + i, 2.2, 0.4, (v, t) => { tone(v, t, { type: 'triangle', f, dur: 2, a: 0.25, vol: 0.18 }); tone(v, t + 0.04, { f: f * 2, dur: 1.4, a: 0.3, vol: 0.03 }); wind(v, t, 1.4, 0.6, 400, 1100, 0.1); }));
  def('seal_cry', 1.9, 0.5, (v, t) => { const f = 420 + 70 * R(), w = trem(v, t, 1.8, 27, 0.55, v.out); for (const [k, a] of [[1, 0.2], [1.059, 0.16], [2.02, 0.07]]) { tone(v, t, { type: 'sawtooth', f: f * k, to: f * k * 1.32, dur: 0.7, a: 0.12, vol: a * 1.5, dest: w }); tone(v, t + 0.6, { type: 'sawtooth', f: f * k * 1.32, to: f * k * 0.8, dur: 1.2, a: 0.05, vol: a * 1.5, dest: w }); } hiss(v, t, { buf: 'pink', ft: 'bandpass', f: 900, to: 2100, q: 4, dur: 1.3, a: 0.3, vol: 0.7, dest: w }); thud(v, t, 0.16, 70); });
  /* the moment. It is had: a ring of stone struck once, far in. Then the wind stops */
  def('seal_first', 2.4, 0.5, (v, t) => { early(); thud(v, t, 0.8, 55); [146.8, 220, 293.7].forEach((f, i) => tone(v, t + 0.02, { f, dur: 2.2 - i * 0.3, a: 0.01, vol: 0.12 / (i + 1) })); });
  def('seal_still', 3.2, 0.3, (v, t) => { early(); wind(v, t, 2.4, 0.1, 900, 90, 0.4, 0.7); tone(v, t, { f: 49, to: 36.7, dur: 3, a: 0.6, vol: 0.4 }); });
  /* the light coming in: the wind's piece, home as the front sets out (`FRONT` less 4 s), and let go by the glimpse, 9.2 s on. Where its file has not come, the old chant is sung for it, with
     the wind and the ground drawn in under it; and what the hall itself does at that beat is heard only then, for the piece has a stroke of its own there */
  let own = false;
  def('seal_gather', 9.4, 0.35, (v, t) => { own = elementPiece('wind', { at: 4.7, length: 9.2 }).recorded; if (own) return; wind(v, t, 4.6, 4.2, 200, 1700, 0.5, 1.1); tone(v, t, { f: 36.7, to: 55, dur: 4.7, a: 4, vol: 0.5 }); });
  def('seal_hall', 6, 0.6, (v, t) => { if (!own) { thud(v, t, 1, 44); wind(v, t, 5, 0.25, 1500, 180, 0.95, 0.6); for (let i = 0; i < 9; i++) tone(v, t + 0.8 + i * 0.32, { f: [146.8, 220, 293.7, 440, 587.3][i % 5], dur: 1.4, a: 0.02, vol: 0.05 }); } wind(v, t + 0.9, 3.6, 0.9, 340, 700, own ? 0.3 : 0.5, 1.2); });
  /* taken: the same piece, wrong, its beat as the hall's light begins to be hauled in, and one line of it left that breaks off */
  def('seal_torn', 9.4, 0.35, (v, t) => { own = elementPiece('wind', { at: 4.7, kind: 'taken' }).recorded; if (!own) { tone(v, t, { f: 73.4, to: 69, dur: 8.6, a: 3, vol: 0.3 }); tone(v, t, { f: 77.8, dur: 8.6, a: 4, vol: 0.2 }); } });
  def('seal_haul', 4.6, 0.6, (v, t) => { for (let i = 0; i < 7; i++) { const u = t + 0.27 + i * 0.6; grind(v, u, 0.42, 0.55, 90 + 8 * i); wind(v, u, 0.4, 0.3, 1400, 300, 0.4, 1.3); thud(v, u + 0.24, 0.5, 60 - 2 * i); } });
  /* the land going bad: its own air thins to nothing, and something dry comes down */
  def('seal_land', 4.6, 0.5, (v, t) => { wind(v, t, 4.2, 0.5, 700, 130, 0.5, 0.7); tone(v, t, { f: 73.4, to: 69.3, dur: 4.2, a: 1.4, vol: 0.3 }); tone(v, t, { f: 77.8, dur: 4.2, a: 2, vol: 0.16 }); for (let i = 0; i < 26; i++) hiss(v, t + 0.9 + 3 * R(), { buf: 'pink', f: 2200 + 2400 * R(), to: 1400, q: 3, dur: 0.05, a: 0.002, vol: 0.12 }); });
  /* and he, going: what was written very fast, and then the air closing where he was */
  def('seal_gone', 2.8, 0.5, (v, t) => { for (let i = 0; i < 26; i++) tone(v, t + i * 0.05 + 0.02 * R(), { type: 'square', f: 1800 + 2200 * R(), dur: 0.012, a: 0.001, vol: 0.03 }); tone(v, t, { f: 1174.7, dur: 1.6, a: 0.5, vol: 0.03 }); thud(v, t + 1.35, 0.7, 46); wind(v, t + 1.3, 1.1, 0.1, 1300, 200, 0.3); });
  /* what is seen: nearly nothing. A high thin line, and quick dry ticks, as of something written very fast */
  def('seal_glimpse', 2, 0.2, (v, t) => { early(); tone(v, t, { f: 1174.7, dur: 1.7, a: 0.5, vol: 0.03 }); tone(v, t, { f: 1760, dur: 1.5, a: 0.6, vol: 0.016 }); tone(v, t, { f: 36.7, dur: 1.8, a: 0.6, vol: 0.35 }); for (let i = 0; i < 18; i++) { const at = 0.1 + i * 0.066 + 0.02 * R(); tone(v, t + at, { type: 'square', f: 1800 + 2200 * R(), dur: 0.012, a: 0.001, vol: 0.022 }); } });
  /* He is seen (Session 3994). Michael: "When he does appear in the cinematic, 1 or 2 dissonant piano chords should play." The piano is the glass's, in the glass's room, for that is where he first
     spoke. Each is struck once, low, and left: D under an A flat and an A, a tritone and a semitone at once; and as his face comes round, the same hand a semitone lower. A hand does not land four keys together */
  const early = () => { const w = KIT.way && KIT.way(); if (w) room(w); };   /* (asked again on the way, for one whose sound began late) */
  const chord = (keys, vel) => { const w = KIT.way && KIT.way(); if (!w) return; const [c] = w, R = room(w), t = c.currentTime + 0.02, real = recorded(c); keys.forEach((m, i) => { const g = c.createGain(); g.connect(R.dry); g.connect(R.low); strike(c, g, t + i * 0.022, m, vel * (i ? 0.86 : 1), 5.5, real); }); };
  def('varek_there', 9, 0, () => chord([38, 56, 57, 62], 0.62));
  def('varek_turns', 9, 0, () => chord([37, 55, 56, 61], 0.56));
  def('seal_look', 1.8, 0.7, (v, t) => { thud(v, t, 0.95, 40); tone(v, t + 0.02, { f: 73.4, to: 69.3, dur: 1.6, a: 0.05, vol: 0.22 }); });
  /* and what you did */
  def('seal_free', 6, 0.5, (v, t) => { grind(v, t - 0, 0.5, 0.8, 100); thud(v, t + 0.45, 1, 50); wind(v, t + 0.5, 5, 0.9, 300, 1500, 0.85, 0.8); [73.4, 110, 146.8, 220, 293.7].forEach((f, i) => tone(v, t + 0.7 + i * 0.16, { type: 'triangle', f, dur: 4.6, a: 0.9, vol: 0.13 })); });
  def('seal_bar', 1.2, 0.5, (v, t) => { thud(v, t, 0.6, 80 + 20 * R()); for (let i = 0; i < 6; i++) hiss(v, t + 0.5 + R() * 0.5, { buf: 'pink', f: 1200 + 1500 * R(), to: 500, q: 2, dur: 0.07, a: 0.002, vol: 0.22 }); });
  def('seal_dead', 6, 0.5, (v, t) => { wind(v, t, 4.6, 3.8, 1700, 120, 0.7, 1.2); [146.8, 110, 73.4].forEach((f, i) => tone(v, t + i * 0.9, { type: 'triangle', f, to: f * 0.94, dur: 3.4, a: 0.4, vol: 0.16 })); });
  def('seal_ring_out', 1.6, 0.6, (v, t) => { grind(v, t, 0.5, 0.55, 90); thud(v, t + 0.45, 0.7, 48); });
  def('seal_yours', 3, 0.35, (v, t) => { [293.7, 440, 587.3].forEach((f, i) => tone(v, t + i * 0.12, { f, dur: 2.4, a: 0.25, vol: 0.09 })); wind(v, t, 2.4, 0.9, 700, 1500, 0.2, 2); });
  def('seal_yours_dark', 3, 0.35, (v, t) => { [146.8, 220, 233.1].forEach((f, i) => tone(v, t + i * 0.12, { f, dur: 2.4, a: 0.3, vol: 0.1 })); wind(v, t, 2.4, 0.9, 500, 900, 0.24, 2); });
  /* the four rings on the way out: D, A, D, E */
  [146.8, 220, 293.7, 329.6].forEach((f, i) => def('seal_vane' + i, 3.4, 0.6, (v, t) => { grind(v, t, 0.5, 0.2, 260); tone(v, t, { f, dur: 3.2, a: 0.02, vol: 0.2 }); tone(v, t, { f: f * 2.76, dur: 1.2, a: 0.004, vol: 0.04 }); tone(v, t, { f: f * 2, dur: 2, a: 0.05, vol: 0.05 }); }));
}
