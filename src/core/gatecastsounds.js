// What the gates' casts are heard to do (game/gatecast.js; Session 3912). Worked out in code as the rest are; every level is a first guess.
const j = () => 0.94 + Math.random() * 0.12;
export function gateCastSounds(def, { tone, hiss }) {
  /* the air stopping: a breath drawn in that rises, narrows and is cut off, and a low note left standing under it */
  def('air_stop', 2.2, 0.2, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 260 * p * j(), to: 2100 * p, q: 1.1, dur: 0.42, a: 0.36, vol: 1 }); hiss(v, t + 0.1, { f: 1200 * p, to: 4200 * p, q: 1.6, dur: 0.32, a: 0.28, vol: 0.3 });
    tone(v, t + 0.38, { f: 98 * p, to: 92 * p, dur: 1.5, a: 0.04, vol: 0.42 }); tone(v, t + 0.4, { f: 1568 * p, dur: 1.1, a: 0.1, vol: 0.035 });
  });
  /* the blast before it: a thump that is felt, and the air torn outward after it */
  def('air_blast', 1.6, 0.25, (v, t, p) => {
    tone(v, t, { f: 118 * p, to: 34 * p, dur: 0.5, a: 0.004, vol: 0.9 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, to: 110, dur: 0.6, a: 0.005, vol: 1.1 }); hiss(v, t, { buf: 'pink', f: 1900 * p * j(), to: 300 * p, q: 0.7, dur: 0.75, a: 0.012, vol: 0.9 }); hiss(v, t + 0.12, { f: 3400 * p, to: 1100 * p, q: 0.7, dur: 0.7, a: 0.1, vol: 0.16 });
  });
  /* one thing caught in it */
  def('air_catch', 0.5, 0.15, (v, t, p) => { tone(v, t, { f: 760 * p * j(), to: 1180 * p, dur: 0.22, vol: 0.16 }); hiss(v, t, { f: 3200 * p, to: 900, q: 1.4, dur: 0.12, vol: 0.35 }); });
  /* and the wind let back */
  def('air_go', 1.6, 0.2, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, dur: 0.7, a: 0.03, vol: 0.9 }); hiss(v, t, { buf: 'pink', f: 1500 * p * j(), to: 340 * p, q: 0.9, dur: 1.1, a: 0.06, vol: 1 }); hiss(v, t + 0.08, { f: 2800 * p, to: 900 * p, q: 0.8, dur: 0.7, a: 0.08, vol: 0.2 });
  });
  /* the spring: water finding its way up, then two clear drops into it */
  def('water_catch', 0.6, 0.12, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1900 * p * j(), to: 420 * p, q: 0.8, dur: 0.3, a: 0.004, vol: 0.8 }); for (let i = 0; i < 4; i++) { const f = (640 + 260 * i) * p * j(); tone(v, t + 0.03 + i * 0.05, { f, to: f * 1.5, dur: 0.09, vol: 0.1 }); } });
  def('spring_rise', 2.4, 0.3, (v, t, p) => {
    for (let i = 0; i < 13; i++) { const at = t + i * 0.07 * j(), f = (240 + i * 34 + Math.random() * 90) * p; tone(v, at, { f, to: f * 1.7, dur: 0.09, vol: 0.2 }); }
    hiss(v, t, { buf: 'pink', f: 420 * p, to: 1500 * p, q: 0.7, dur: 1.3, a: 0.4, hump: 1, vol: 0.75 }); [[1.0, 1047], [1.22, 1397], [1.5, 1760]].forEach(([d, f]) => tone(v, t + d, { f: f * p, dur: 0.7, vol: 0.09 }));
  });
  def('spring_sink', 1.4, 0.2, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1100 * p, to: 260 * p, q: 0.8, dur: 1.0, a: 0.1, hump: 1, vol: 0.7 }); for (let i = 0; i < 7; i++) { const f = (520 - i * 42) * p * j(); tone(v, t + 0.1 + i * 0.11, { f, to: f * 0.6, dur: 0.09, vol: 0.16 }); } });
  /* fire going out under it */
  def('spring_douse', 1.9, 0.2, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 2200 * p, q: 0.6, dur: 1.5, a: 0.02, vol: 0.75 }); hiss(v, t, { buf: 'pink', f: 900 * p, to: 300, q: 0.7, dur: 0.8, a: 0.02, vol: 0.7 }); for (let i = 0; i < 8; i++) hiss(v, t + 0.2 + Math.random() * 1.1, { f: 2600 * j(), q: 4, dur: 0.02, vol: 0.3 }); });
  /* stone: a ring of stones forced up all round, one after another, and the last of them home with a knock; one shot stopped by it; the ring let down; and thrown down */
  def('ring_rise', 2, 0.25, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 330 * p, to: 180, dur: 0.75, a: 0.03, vol: 1.1 }); tone(v, t, { f: 62 * p, to: 38, dur: 0.8, a: 0.02, vol: 0.7 });
    for (let i = 0; i < 9; i++) { const at = t + 0.03 + i * 0.042 * j(); hiss(v, at, { buf: 'pink', f: (380 + Math.random() * 700) * p, q: 1.6, dur: 0.09, vol: 0.5 }); tone(v, at, { f: (84 + Math.random() * 40) * p, to: 46, dur: 0.12, vol: 0.3 }); }
    tone(v, t + 0.44, { f: 110 * p, to: 52, dur: 0.4, a: 0.003, vol: 0.8 }); [220, 331].forEach((f) => tone(v, t + 0.46, { f: f * p, dur: 1.2, a: 0.02, vol: 0.05 }));
  });
  def('ring_hit', 0.5, 0.1, (v, t, p) => { tone(v, t, { f: 640 * p * j(), to: 380, dur: 0.07, vol: 0.2 }); hiss(v, t, { buf: 'pink', f: 1700 * p * j(), to: 700, q: 1.2, dur: 0.09, a: 0.002, vol: 0.8 }); });
  def('ring_sink', 1.5, 0.2, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260 * p, to: 120, dur: 0.9, a: 0.1, hump: 1, vol: 0.9 }); for (let i = 0; i < 6; i++) hiss(v, t + 0.1 + Math.random() * 0.8, { buf: 'pink', f: (400 + Math.random() * 600) * p, q: 3, dur: 0.04, vol: 0.3 }); });
  /* boulders: torn up, two knocks and the earth running off them; one sent on its way; and one gone to pieces */
  def('boulder_rise', 1.8, 0.25, (v, t, p) => { hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 380 * p, to: 160, dur: 0.6, a: 0.03, vol: 1.1 }); tone(v, t, { f: 70 * p, to: 44, dur: 0.6, a: 0.02, vol: 0.7 }); for (const d of [0.12, 0.24, 0.35]) { tone(v, t + d, { f: 128 * p * j(), to: 58, dur: 0.2, a: 0.003, vol: 0.6 }); hiss(v, t + d, { buf: 'pink', f: 620 * p * j(), q: 1.3, dur: 0.12, vol: 0.6 }); } for (let i = 0; i < 12; i++) hiss(v, t + 0.35 + Math.random() * 0.9, { buf: 'pink', f: (700 + Math.random() * 1200) * p, q: 4, dur: 0.03, vol: 0.22 }); });
  def('boulder_throw', 0.9, 0.12, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 260 * p * j(), to: 900 * p, q: 1, dur: 0.24, a: 0.12, vol: 1 }); hiss(v, t + 0.16, { buf: 'pink', f: 820 * p, to: 300 * p, q: 1.1, dur: 0.5, a: 0.04, vol: 0.7 }); tone(v, t + 0.12, { f: 96 * p, to: 52, dur: 0.25, a: 0.01, vol: 0.5 }); });
  def('boulder_break', 1.8, 0.12, (v, t, p) => { tone(v, t, { f: 132 * p * j(), to: 36, dur: 0.45, a: 0.002, vol: 1 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 900, to: 150, dur: 0.5, a: 0.002, vol: 1.1 }); hiss(v, t, { buf: 'pink', f: 1500 * p * j(), to: 420, q: 0.8, dur: 0.22, a: 0.002, vol: 1 }); for (let i = 0; i < 14; i++) { const d = 0.08 + Math.random() ** 1.6 * 1.3; hiss(v, t + d, { buf: 'pink', f: (500 + Math.random() * 1300) * p, q: 4, dur: 0.035, vol: 0.4 * (1 - d / 1.7) }); } });
  def('ring_fall', 2.2, 0.2, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 300 * p, to: 700 * p, q: 0.8, dur: 0.32, a: 0.2, vol: 0.6 });
    for (let i = 0; i < 7; i++) { const at = t + 0.3 + i * 0.028 * j(); tone(v, at, { f: (96 + Math.random() * 30) * p, to: 34, dur: 0.4, a: 0.003, vol: 0.5 }); hiss(v, at, { buf: 'brown', ft: 'lowpass', f: 700, to: 160, dur: 0.35, a: 0.003, vol: 0.7 }); } for (let i = 0; i < 10; i++) hiss(v, t + 0.5 + Math.random() * 1.2, { buf: 'pink', f: (500 + Math.random() * 1100) * p, q: 4, dur: 0.03, vol: 0.25 });
  });
}
