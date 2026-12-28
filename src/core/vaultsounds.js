// What the Vault of the Tide is heard to do (Session 3619; world/ironhaven-rooms-vault.js). Made in code as every sound of the
// game's is, from the audio's own parts, which core/audio.js hands over. Two halves: the one-offs, and one held sound, the
// water going or coming (`tide`: how full `k`, 0 far under you, 1 at your feet). Every level is a first guess nobody has heard.
import { LATE } from '../fx/awakentimes.js';
const rnd = (a, b) => a + Math.random() * (b - a);
export function vaultSounds(def, { tone, hiss }) {
  /* bronze under a dome: the hum, the minor third, the beating of two casts of one note, and ten seconds of it coming back */
  const bell = (v, t, f, k, long) => {
    for (const [r, l, d] of [[0.5, 0.62, 1], [1, 1, 0.8], [1.19, 0.62, 0.66], [1.5, 0.26, 0.5], [2, 0.6, 0.46], [2.74, 0.2, 0.26], [4.07, 0.1, 0.12]]) tone(v, t, { f: f * r, det: rnd(-3, 3), dur: long * d, vol: 0.16 * k * l, a: 0.005 });
    tone(v, t, { f: f * 1.004, dur: long * 0.85, vol: 0.09 * k, a: 0.02 }); hiss(v, t, { f: f * 8, q: 1.2, dur: 0.06, a: 0.002, vol: 0.2 * k });
    for (let i = 1; i < 5; i++) tone(v, t + 0.9 * i + rnd(0, 0.1), { f: f * (i % 2 ? 1 : 0.5) * 1.001, dur: 3.4, a: 0.5, hump: 1, vol: 0.055 * k / i });
  };
  def('vault_bell', 10.2, 0.6, (v, t, p) => bell(v, t, 155.6 * p, 1, 9.6), true);
  def('vault_bell_great', 12, 0.7, (v, t, p) => bell(v, t, 77.8 * p, 1.4, 11.4), true);
  /* struck while the water moves: a hand laid on the bronze */
  def('vault_dull', 0.5, 0.2, (v, t, p) => { tone(v, t, { f: 146 * p, to: 128, dur: 0.24, a: 0.002, vol: 0.5 }); tone(v, t, { f: 311 * p, dur: 0.1, a: 0.002, vol: 0.2 }); hiss(v, t, { f: 900, q: 0.9, dur: 0.05, a: 0.001, vol: 0.3 }); });
  def('vault_drip', 1.2, 0.8, (v, t, p) => { const f = rnd(700, 1500) * p; tone(v, t, { f, to: f * 1.7, dur: 0.05, a: 0.003, vol: 0.16 }); tone(v, t + 0.07, { f: f * 0.7, to: f, dur: 0.05, a: 0.003, vol: 0.05 }); });
  /* what still runs, heard in the mouth of the passage: small water in a long stone room */
  def('vault_run', 3, 0.7, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 620, q: 1.1, dur: 2.8, a: 1.1, hump: 1, vol: 0.34 }); for (let i = 0; i < 9; i++) { const f = rnd(380, 980) * p; tone(v, t + 0.2 + rnd(0, 2.2), { f, to: f * rnd(1.2, 1.7), dur: 0.09, a: 0.012, vol: rnd(0.03, 0.1) }); } });
  /* the last of it down a drain */
  def('vault_gulp', 2.4, 0.5, (v, t, p) => { for (let i = 0; i < 9; i++) { const f = rnd(60, 150) * p; tone(v, t + i * 0.2 + rnd(0, 0.12), { f, to: f * 1.8, dur: 0.16, a: 0.02, vol: 0.34 * (1 - i / 12) }); } hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 500, to: 120, q: 0.6, dur: 2, a: 0.1, vol: 0.7 }); });
  def('vault_plunge', 2, 0.5, (v, t, p) => { hiss(v, t, { f: 1400 * p, to: 420, q: 0.5, dur: 0.2, a: 0.002, vol: 1 }); tone(v, t, { f: 92 * p, to: 34, dur: 0.5, a: 0.003, vol: 0.8 }); hiss(v, t + 0.08, { buf: 'pink', ft: 'lowpass', f: 1800, to: 300, q: 0.5, dur: 1.4, a: 0.05, vol: 0.7 }); });
  /* the pale thing: something very large, moving under a great deal of water */
  def('vault_pale', 5, 0.7, (v, t, p) => { tone(v, t, { f: 41 * p, to: 58, dur: 4.2, a: 1.6, hump: 1, vol: 0.8 }); tone(v, t + 0.3, { f: 123 * p, to: 164, dur: 3.4, a: 1.4, hump: 1, vol: 0.12 }); tone(v, t + 0.35, { f: 124.4 * p, to: 162, dur: 3.4, a: 1.4, hump: 1, vol: 0.12 }); });
  def('vault_pale_go', 3.4, 0.7, (v, t, p) => { tone(v, t, { f: 58 * p, to: 34, dur: 3, a: 0.7, hump: 1, vol: 0.6 }); });
  def('vault_pale_up', 1, 0.3, (v, t, p) => { tone(v, t, { f: 46 * p, to: 120, dur: 0.6, a: 0.3, hump: 1, vol: 0.9 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 200, to: 900, q: 0.7, dur: 0.6, a: 0.45, hump: 1, vol: 1 }); });
  def('vault_strike', 1.6, 0.4, (v, t, p) => { tone(v, t, { f: 110 * p, to: 30, dur: 0.55, a: 0.002, vol: 1 }); hiss(v, t, { f: 1000 * p, to: 260, q: 0.5, dur: 0.9, a: 0.004, vol: 1 }); });
  /* the flood door (Session 3678): its float takes the weight and the post begins to turn; bronze going round on bronze; home on its seat; off it; the wheel; the valve */
  const grind = (v, t, p, long, k) => { tone(v, t, { type: 'sawtooth', f: 58 * p, to: 49 * p, dur: long, a: 0.25, hump: 1, vol: 0.2 * k }); hiss(v, t, { buf: 'pink', f: 310 * p, to: 240, q: 3.2, dur: long, a: 0.3, hump: 1, vol: 0.55 * k }); for (let i = 0; i < 4; i++) tone(v, t + long * (i + rnd(0, 0.5)) / 4.4, { type: 'triangle', f: rnd(210, 300) * p, to: rnd(170, 330), dur: 0.42, a: 0.12, hump: 1, vol: 0.09 * k }); };
  def('vault_door_go', 2.6, 0.7, (v, t, p) => { tone(v, t, { type: 'triangle', f: 174 * p, to: 150, dur: 0.5, a: 0.002, vol: 0.5 }); tone(v, t, { f: 62 * p, to: 48, dur: 0.6, a: 0.003, vol: 0.8 }); hiss(v, t, { f: 1300, q: 0.8, dur: 0.07, a: 0.001, vol: 0.5 }); grind(v, t + 0.25, p, 2.1, 1); });
  def('vault_door_groan', 2.2, 0.7, (v, t, p) => grind(v, t, p, 2, 1));
  def('vault_door_home', 4.2, 0.75, (v, t, p) => { tone(v, t, { f: 70 * p, to: 31, dur: 1.1, a: 0.002, vol: 1.1 }); tone(v, t, { f: 98 * p, dur: 3.2, a: 0.004, vol: 0.28 }); tone(v, t, { f: 147.4 * p, dur: 2.4, a: 0.004, vol: 0.15 }); tone(v, t, { f: 233 * p, dur: 1.3, a: 0.003, vol: 0.1 }); hiss(v, t, { f: 640 * p, to: 200, q: 0.6, dur: 0.3, a: 0.001, vol: 0.9 }); hiss(v, t + 0.1, { buf: 'pink', ft: 'lowpass', f: 900, to: 160, q: 0.5, dur: 1.1, a: 0.05, vol: 0.4 }); });
  def('vault_door_off', 1.4, 0.6, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 300, to: 1500, q: 0.6, dur: 0.7, a: 0.2, hump: 1, vol: 0.6 }); tone(v, t, { f: 64 * p, to: 82, dur: 0.6, a: 0.03, vol: 0.6 }); });
  def('vault_wheel', 1.6, 0.35, (v, t, p) => { for (let i = 0; i < 7; i++) { const q = t + 0.05 + i * (0.1 + i * 0.013); tone(v, q, { type: 'triangle', f: 480 * p, to: 390, dur: 0.05, a: 0.001, vol: 0.22 }); hiss(v, q, { f: 2100 * p, q: 2, dur: 0.03, a: 0.001, vol: 0.3 }); } hiss(v, t, { buf: 'pink', f: 700 * p, q: 2.4, dur: 1.1, a: 0.2, hump: 1, vol: 0.25 }); });
  def('vault_valve', 5, 0.4, (v, t, p) => { tone(v, t, { type: 'triangle', f: 620 * p, to: 540, dur: 0.16, a: 0.002, vol: 0.2 }); hiss(v, t + 0.1, { buf: 'pink', f: 1500 * p, to: 700, q: 0.8, dur: 4.6, a: 0.3, hump: 1, vol: 0.7 }); hiss(v, t + 0.1, { buf: 'brown', ft: 'lowpass', f: 420, q: 0.6, dur: 4.6, a: 0.5, hump: 1, vol: 0.7 }); });
  /* WATER'S GREAT GATE (Session 3833). The breath the hall draws in, and holds; the lines called home; its stones; it stands open; it goes into you; it lets go */
  def('gate_breath', 2.6, 0.7, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1500, to: 130, q: 0.6, dur: 2.1, a: 1.1, hump: 1, vol: 0.7 }); tone(v, t, { f: 62 * p, to: 33, dur: 2.3, a: 0.7, hump: 1, vol: 0.9 }); });
  def('gate_call', 5, 0.8, (v, t, p) => {   /* 4 s to the gate: a chord that climbs and thickens, small bright signs running faster and faster over it, and a weight coming under */
    for (const [f, k] of [[77.8, 0.34], [116.5, 0.24], [155.6, 0.22], [233, 0.14], [311, 0.1]]) tone(v, t, { f: f * 0.94 * p, to: f * 1.06, dur: 4.3, a: 3.7, hump: 1, det: rnd(-4, 4), vol: k }); hiss(v, t, { buf: 'pink', f: 260, to: 3400, q: 0.9, dur: 4.15, a: 3.8, hump: 1, vol: 0.55 });
    for (let i = 0; i < 46; i++) { const u = i / 46, q = t + 4 * (1 - (1 - u) ** 1.7), n = [622, 698, 740, 932, 1047, 1245, 1397][(i * 5) % 7]; tone(v, q, { f: n * (i > 26 ? 2 : 1) * p, dur: 0.24, a: 0.004, vol: 0.028 + 0.05 * u }); }
    tone(v, t + 1.6, { f: 38, to: 58, dur: 2.6, a: 2.3, hump: 1, vol: 0.9 }); }, true);
  def('gate_part', 5, 0.8, (v, t, p) => {   /* two stones as tall as houses, going apart: the crack, the long grind, and each set down */
    tone(v, t, { f: 74 * p, to: 27, dur: 1, a: 0.002, vol: 1.1 }); hiss(v, t, { f: 900, to: 180, q: 0.5, dur: 0.5, a: 0.002, vol: 0.9 }); hiss(v, t + 0.5, { buf: 'brown', ft: 'lowpass', f: 190, to: 330, q: 1.1, dur: 3.5, a: 0.7, hump: 1, vol: 1.3 }); hiss(v, t + 0.5, { buf: 'pink', f: 420, to: 260, q: 2.6, dur: 3.4, a: 0.8, hump: 1, vol: 0.4 });
    for (let i = 0; i < 11; i++) tone(v, t + 0.6 + i * 0.3 + rnd(0, 0.14), { type: 'triangle', f: rnd(58, 96) * p, to: rnd(46, 70), dur: 0.36, a: 0.08, hump: 1, vol: 0.26 }); for (const q of [4.05, 4.2]) { tone(v, t + q, { f: 58, to: 24, dur: 0.8, a: 0.002, vol: 1 }); hiss(v, t + q, { f: 500, to: 140, q: 0.6, dur: 0.3, a: 0.002, vol: 0.6 }); } }, true);
  def('gate_open', 11, 0.9, (v, t, p) => {   /* the whole chord, that the call did not finish: E flat, open, from under the floor to over the head */
    for (const [f, k, d] of [[38.9, 0.6, 7], [77.8, 0.5, 9], [116.5, 0.34, 9], [155.6, 0.3, 10], [233.1, 0.2, 9], [311.1, 0.17, 9], [392, 0.13, 8], [466.2, 0.09, 8], [622.3, 0.06, 7]]) { tone(v, t, { f: f * p, det: -3, dur: d, a: 0.5, vol: k * 0.55 }); tone(v, t + 0.05, { f: f * 1.003 * p, dur: d * 0.9, a: 0.9, vol: k * 0.4 }); }
    [622.3, 784, 932.3, 1244.5, 1568, 1864.7].forEach((f, i) => tone(v, t + 0.12 * i, { f: f * p, dur: 3.4, a: 0.004, vol: 0.07 })); hiss(v, t, { buf: 'pink', f: 2400, to: 700, q: 0.5, dur: 5, a: 0.6, hump: 1, vol: 0.3 }); }, true);
  def('gate_touch', 1.6, 0.6, (v, t, p) => { for (const [f, d] of [[466.2, 0], [622.3, 0.06], [932.3, 0.12]]) tone(v, t + d, { f: f * p, to: f * 1.02, dur: 1.2, a: 0.01, vol: 0.12 }); hiss(v, t, { buf: 'pink', f: 900, to: 300, q: 0.7, dur: 0.8, a: 0.05, vol: 0.4 }); });
  def('gate_gift', 7.7, 0.85, (v, t, p) => {   /* it draws in for 2.4 s, and then for 1.7 more as the light goes slower (Session 3874: `LATE`, fx/awakentimes.js), there is a held breath of nothing, and it is yours */
    for (const [f, k] of [[155.6, 0.2], [233.1, 0.16], [311.1, 0.14], [466.2, 0.1]]) tone(v, t, { f: f * p, to: f * 1.12, dur: 2.36 + LATE, a: 2.2 + LATE, hump: 1, vol: k }); hiss(v, t, { buf: 'pink', f: 400, to: 5200, q: 0.8, dur: 2.32 + LATE, a: 2.2 + LATE, hump: 1, vol: 0.5 }); for (let i = 0; i < 26; i++) tone(v, t + (2.3 + LATE) * (i / 26) ** 0.7, { f: [933, 1047, 1245, 1397, 1568][i % 5] * (1 + i / 60) * p, dur: 0.16, a: 0.003, vol: 0.05 });
    const u = t + 2.4 + LATE; tone(v, u, { f: 78, to: 39, dur: 1.4, a: 0.002, vol: 1 }); hiss(v, u, { buf: 'pink', ft: 'lowpass', f: 3800, to: 260, q: 0.5, dur: 1.2, a: 0.004, vol: 0.7 }); for (const [f, k] of [[77.8, 0.3], [155.6, 0.26], [196, 0.2], [233.1, 0.18], [311.1, 0.16], [392, 0.12], [622.3, 0.08], [932.3, 0.05]]) tone(v, u, { f: f * p, dur: 3.4, a: 0.01, vol: k }); }, true);
  def('gate_flood', 6, 0.7, (v, t, p) => { tone(v, t, { f: 66 * p, to: 28, dur: 1.4, a: 0.004, vol: 1.1 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, to: 1500, q: 0.6, dur: 5.6, a: 0.5, hump: 1, vol: 1.5 }); hiss(v, t + 0.1, { buf: 'pink', f: 1700, to: 520, q: 0.5, dur: 5, a: 0.3, hump: 1, vol: 0.8 }); });
  def('vault_bar', 0.9, 0.35, (v, t, p) => { tone(v, t, { type: 'triangle', f: 190 * p, to: 120, dur: 0.12, a: 0.002, vol: 0.35 }); hiss(v, t + 0.1, { buf: 'pink', f: 420 * p, q: 1.2, dur: 0.6, a: 0.2, hump: 1, vol: 0.5 }); });
}
/* a bell that hums to whoever stands by it: its own note, very low, and a second a hair off it, so that it beats */
export function buildGateHum(root, L, { gainTo, tones, biq, loopSrc, NOISE }) { return [...tones([[38.9, 0.5], [77.8, 0.42], [78.2, 0.34], [116.5, 0.26], [155.6, 0.16], [233.4, 0.07]], gainTo(1, root)), loopSrc(NOISE.pink, biq('bandpass', 620, 0.7, gainTo(0.22, root)))]; }   /* the great gate, standing open: a low open fifth, and water in it */
export function buildHum(root, L, { gainTo, tones }) { return tones([[77.8, 0.5], [78.35, 0.5], [155.6, 0.34], [156.3, 0.3], [185.2, 0.12]], gainTo(1, root)); }
/* the water on its way: weight under everything, the rush over it, and the edge of it at your feet */
export function buildTide(root, L, { biq, gainTo, loopSrc, lfo, NOISE }) {
  const low = biq('lowpass', 150, 0.8, gainTo(1.5, root)), rush = biq('bandpass', 520, 0.5, gainTo(0.7, root)), near = gainTo(0, root), wash = biq('highpass', 1500, 0.4, near); L.rush = rush.frequency; L.near = near.gain;
  return [loopSrc(NOISE.brown, low, 0.8), loopSrc(NOISE.pink, rush, 1), loopSrc(NOISE.pink, wash, 0.8), lfo(0.21, 0.18, root.gain), lfo(0.13, 120, rush.frequency)];
}
export function toneTide(L, k, now) { L.rush.setTargetAtTime(380 + 620 * k, now, 0.4); L.near.setTargetAtTime(0.35 * k, now, 0.4); }
