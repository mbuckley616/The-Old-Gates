// What a ship is heard to do (game/sail.js; Session 3698): the water along her side, her timbers working, canvas as it fills,
// the wheel, and what she touches. Worked out in code as the game's sounds are; the primitives are the audio's own, handed in
// (core/audio.js). Every level is a first guess that nobody has heard in the game.
const j = () => 0.94 + Math.random() * 0.12;
export function shipSounds(def, { tone, hiss, trem, filt }) {
  /* a long timber working against another: a low note that sticks and slips */
  def('ship_creak', 0.9, 0.16, (v, t, p) => { const am = trem(v, t, 0.8, 17 * j(), 0.8, filt(v, 'bandpass', 520 * p * j(), 2.2)); tone(v, t, { type: 'sawtooth', f: 118 * p * j(), to: 92 * p, dur: 0.7, a: 0.16, hump: 1, vol: 0.4, dest: am }); tone(v, t + 0.12, { type: 'triangle', f: 236 * p * j(), to: 262 * p, dur: 0.45, a: 0.12, hump: 1, vol: 0.12, dest: am }); });
  /* canvas dropped, shaking, and then filled: a flutter and a soft heavy clap */
  def('ship_canvas', 1.3, 0.1, (v, t, p) => { for (let i = 0; i < 6; i++) hiss(v, t + i * 0.11 * j(), { buf: 'pink', f: 480 * p * j(), q: 0.8, dur: 0.09, a: 0.015, hump: 1, vol: 0.28 }); hiss(v, t + 0.72, { buf: 'pink', ft: 'lowpass', f: 700 * p, to: 180, q: 0.6, dur: 0.34, a: 0.03, vol: 1 }); tone(v, t + 0.73, { f: 74 * p, to: 42, dur: 0.24, vol: 0.5 }); });
  /* and gathered up again: rope through a block, and the cloth going quiet */
  def('ship_furl', 1, 0.1, (v, t, p) => { for (let i = 0; i < 7; i++) hiss(v, t + i * 0.1, { f: 1500 * p * j(), q: 2.4, dur: 0.05, vol: 0.16 }); hiss(v, t, { buf: 'pink', f: 620 * p, to: 320, q: 0.7, dur: 0.8, a: 0.2, hump: 1, vol: 0.4 }); });
  /* a spoke of the wheel passing: a wooden tick with the tiller's rope behind it */
  def('ship_wheel', 0.13, 0.05, (v, t, p) => { hiss(v, t, { f: 1250 * p * j(), q: 4, dur: 0.03, vol: 0.4 }); tone(v, t, { type: 'triangle', f: 310 * p * j(), to: 240, dur: 0.05, vol: 0.2 }); });
  /* her keel on sand: a long soft grind */
  def('ship_ground', 1.4, 0.12, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420 * p, to: 150, q: 0.7, dur: 1.2, a: 0.1, hump: 1, vol: 1.3 }); hiss(v, t, { buf: 'pink', f: 900 * j(), to: 420, q: 0.9, dur: 0.9, a: 0.08, hump: 1, vol: 0.3 }); });
  /* and on rock with way on: one deep knock, and everything aboard after it */
  def('ship_rock', 1.5, 0.25, (v, t, p) => { tone(v, t, { f: 82 * p, to: 34, dur: 0.5, vol: 1 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 900, to: 160, q: 0.6, dur: 0.35, vol: 1.2 }); for (const [a, f] of [[0.05, 700], [0.16, 430], [0.3, 560], [0.46, 380]]) { hiss(v, t + a, { f: f * j(), q: 3, dur: 0.06, vol: 0.5 }); tone(v, t + a, { type: 'triangle', f: f * 0.45 * j(), to: f * 0.3, dur: 0.09, vol: 0.25 }); } });
  /* her bow come down into a wave: a deep soft blow, the water thrown up from it, and it falling back over a second */
  def('ship_slap', 1.7, 0.2, (v, t, p) => { tone(v, t, { f: 70 * p, to: 36, dur: 0.34, a: 0.02, vol: 0.6 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 620 * p, to: 170, q: 0.5, dur: 0.6, a: 0.03, vol: 1.2 }); hiss(v, t + 0.06, { buf: 'pink', ft: 'highpass', f: 900 * j(), to: 2100, q: 0.4, dur: 1.4, a: 0.16, hump: 1, vol: 0.5 }); });
  /* the blue ice (Session 3819): a groan of the whole mountain, that carries over the water; a crack run through it, high and then falling away; small ice against a hull */
  def('ice_groan', 7, 0.12, (v, t, p) => { const am = trem(v, t, 6.5, 3.1 * j(), 0.5, filt(v, 'lowpass', 420 * p, 2)); tone(v, t, { type: 'sawtooth', f: 41 * p, to: 29, dur: 5.6, a: 1.2, vol: 0.6 }, am); tone(v, t + 0.7, { type: 'triangle', f: 88 * p, to: 57, dur: 4.4, a: 0.9, vol: 0.4 }, am); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 160, to: 90, q: 0.7, dur: 6, a: 1.4, hump: 1, vol: 1 }); });
  def('ice_crack', 2.6, 0.12, (v, t, p) => { hiss(v, t, { f: 2600 * p, q: 2, dur: 0.05, vol: 0.7 }); tone(v, t + 0.01, { f: 1500 * p, to: 210, dur: 0.5, a: 0.004, vol: 0.28 }); for (let i = 0; i < 5; i++) hiss(v, t + 0.09 + i * 0.11 * j(), { f: 1900 * j() * p, q: 6, dur: 0.05, vol: 0.24 - i * 0.035 }); hiss(v, t + 0.05, { buf: 'brown', ft: 'lowpass', f: 300, to: 70, q: 0.6, dur: 2, a: 0.03, vol: 0.7 }); });
  def('ice_knock', 0.7, 0.14, (v, t, p) => { tone(v, t, { f: 170 * p, to: 92, dur: 0.18, a: 0.004, vol: 0.7 }); hiss(v, t, { f: 1250 * p, q: 3, dur: 0.05, vol: 0.4 }); hiss(v, t + 0.03, { buf: 'pink', ft: 'lowpass', f: 900, to: 300, q: 0.5, dur: 0.4, a: 0.02, vol: 0.35 }); });
  /* the lighthouse's lamp taking fire (Session 3814): the oil catches with a soft blow and runs round the bowl; then the great hoops begin to turn, iron that has not moved for years */
  def('light_catch', 4.5, 0.1, (v, t, p) => { tone(v, t, { f: 90 * p, to: 48, dur: 0.7, a: 0.03, vol: 0.7 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, to: 1100, q: 0.5, dur: 1.6, a: 0.25, hump: 1, vol: 1 }); hiss(v, t + 0.5, { buf: 'pink', ft: 'bandpass', f: 700, to: 420, q: 0.6, dur: 3.6, a: 0.8, hump: 1, vol: 0.45 }); });
  def('light_turn', 4, 0.1, (v, t, p) => { const am = trem(v, t, 3.6, 7 * j(), 0.7, filt(v, 'bandpass', 300 * p, 3)); tone(v, t, { type: 'sawtooth', f: 62 * p, to: 74, dur: 3.4, a: 0.9, vol: 0.5 }, am); for (let i = 0; i < 5; i++) hiss(v, t + 0.5 + i * 0.62, { f: 900 * j(), q: 5, dur: 0.06, vol: 0.25 }); });
  /* the ships in the fog (Session 3817; world/fogbank.js): water let go of between two hulls; a rope taking the weight; one hull touching another; a plank going; a lantern lit; and a bell with its top taken off, as fog does */
  def('fog_lap', 0.9, 0.06, (v, t, p) => { for (let i = 0; i < 3; i++) { const q = i * 0.13 * j(); tone(v, t + q, { f: (210 + 90 * Math.random()) * p, to: 420 * p * j(), dur: 0.09, a: 0.02, hump: 1, vol: 0.2 }); hiss(v, t + q, { buf: 'pink', f: 640 * p * j(), to: 300, q: 1.6, dur: 0.24, a: 0.05, hump: 1, vol: 0.4 }); } });
  def('fog_rope', 1.1, 0.08, (v, t, p) => { const am = trem(v, t, 1, 26 * j(), 0.85, filt(v, 'bandpass', 880 * p * j(), 3)); tone(v, t, { type: 'sawtooth', f: 190 * p * j(), to: 236 * p, dur: 0.8, a: 0.3, hump: 1, vol: 0.34, dest: am }); });
  def('fog_knock', 0.8, 0.2, (v, t, p) => { tone(v, t, { f: 96 * p * j(), to: 58, dur: 0.3, vol: 0.7 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 460, to: 160, q: 0.7, dur: 0.16, vol: 0.6 }); tone(v, t + 0.22, { f: 88 * p, to: 54, dur: 0.2, vol: 0.28 }); });
  def('fog_crack', 0.9, 0.16, (v, t, p) => { hiss(v, t, { f: 2100 * p, q: 0.9, dur: 0.05, vol: 0.9 }); for (const a of [0.03, 0.09, 0.2, 0.26]) { hiss(v, t + a, { f: 1200 * j(), q: 2, dur: 0.05, vol: 0.5 }); tone(v, t + a, { type: 'triangle', f: 320 * p * j(), to: 150, dur: 0.08, vol: 0.35 }); } });
  def('fog_lamp', 0.7, 0.05, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 3600 * p, dur: 0.03, vol: 0.4 }); hiss(v, t + 0.1, { buf: 'pink', ft: 'lowpass', f: 420, to: 900, q: 0.5, dur: 0.5, a: 0.08, hump: 1, vol: 0.5 }); });
  def('fog_bell', 3.2, 0.12, (v, t, p) => { for (const [f, a, d] of [[392, 0.42, 2.8], [196, 0.3, 3], [786, 0.13, 1.3], [1010, 0.05, 0.6]]) tone(v, t, { f: f * p, to: f * p * 0.998, dur: d, a: 0.006, vol: a }); }, true);
}
/* the water along her side, for as long as she has way on: `k`, 0 to 1, how much. The low rush of the hull, and the hiss of foam
   over it that only speed opens */
export function buildHull(root, L, { biq, gainTo, loopSrc, lfo, NOISE }) {
  const body = biq('bandpass', 260, 0.5, gainTo(1.1, root)), top = gainTo(0.05, root), foam = biq('highpass', 1700, 0.4, top); L.body = body.frequency; L.top = top.gain;
  return [loopSrc(NOISE.brown, body, 1), loopSrc(NOISE.pink, foam, 0.8), lfo(0.23, 0.22, root.gain), lfo(0.61, 0.1, root.gain), lfo(0.17, 60, body.frequency)];
}
export function toneHull(L, k, now) { L.body.setTargetAtTime(200 + 330 * k, now, 0.4); L.top.setTargetAtTime(0.03 + 0.34 * k * k, now, 0.4); }
