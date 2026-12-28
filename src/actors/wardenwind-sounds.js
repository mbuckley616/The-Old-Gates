// The wind that carries the Warden, heard (Session 3921; actors/wardenwind.js): low, and hollow, as air is that goes through a thing with
// nothing in it. A pipe is what is in every one of them: a narrow band of air that rings at the pitch of the empty breastplate and slides.
export function wardenWindSounds(def, KIT) {
  const { tone, hiss, filt, trem } = KIT, R = Math.random;
  /* air blown across a hollow: two narrow bands of it, a fifth and a bit apart, and a breath of tone under them */
  const hollow = (v, t, f, to, dur, vol, a = dur * 0.4) => { hiss(v, t, { buf: 'pink', f, to, q: 7, dur, a, hump: 1, vol: vol * 2.4 }); hiss(v, t, { buf: 'pink', f: f * 1.53, to: to * 1.53, q: 9, dur: dur * 0.9, a: a * 1.1, hump: 1, vol: vol * 1.2 }); tone(v, t, { f: f * 0.5, to: to * 0.5, dur, a, hump: 1, vol: vol * 0.3 }); };
  const rush = (v, t, f, to, dur, vol, a) => hiss(v, t, { buf: 'brown', ft: 'lowpass', f, to, q: 0.8, dur, a, hump: 1, vol });
  const plate = (v, t, f, vol) => { tone(v, t, { type: 'triangle', f, to: f * 0.985, dur: 0.16 + R() * 0.12, a: 0.002, vol: vol * 0.5 }); tone(v, t, { f: f * 2.76, to: f * 2.7, dur: 0.09, a: 0.001, vol: vol * 0.22 }); hiss(v, t, { f: f * 3.1, q: 2, dur: 0.03, a: 0.001, vol: vol * 0.5 }); };
  /* he draws it in: rising, with his plates beginning to stir */
  def('ww_draw', 1.1, 0.06, (v, t, p) => { hollow(v, t, 120 * p, 265 * p, 0.62, 0.42, 0.5); rush(v, t, 180, 760, 0.6, 0.5, 0.5); for (let i = 0; i < 5; i++) plate(v, t + 0.16 + i * 0.075 + R() * 0.03, (330 + 260 * R()) * p, 0.05 + i * 0.016); });
  def('ww_slip', 0.9, 0.08, (v, t, p) => { rush(v, t, 380, 1500, 0.42, 1.0, 0.1); hollow(v, t, 300 * p, 150 * p, 0.55, 0.6, 0.08); hiss(v, t, { f: 1500 * p, to: 500, q: 1.1, dur: 0.34, a: 0.07, hump: 1, vol: 0.32 }); });
  /* long and low, with the hammer's head over the stone under it */
  def('ww_rush', 1.3, 0.05, (v, t, p) => { rush(v, t, 260, 1250, 0.75, 1.3, 0.24); hollow(v, t, 135 * p, 225 * p, 0.8, 0.7, 0.25); hiss(v, t, { f: 2100 * p, to: 1500, q: 5, dur: 0.42, a: 0.04, hump: 1, vol: 0.18, dest: trem(v, t, 0.45, 34, 0.7, v.out) }); tone(v, t, { f: 62 * p, to: 44, dur: 0.6, a: 0.05, vol: 0.5 }); });
  def('ww_up', 1.7, 0.05, (v, t, p) => { tone(v, t, { f: 90 * p, to: 34, dur: 0.35, a: 0.004, vol: 0.75 }); rush(v, t, 300, 1800, 0.95, 1.2, 0.12); hollow(v, t, 150 * p, 430 * p, 1.25, 0.65, 0.2); hiss(v, t + 0.3, { buf: 'pink', f: 900, to: 260, q: 1.2, dur: 1.2, a: 0.2, hump: 1, vol: 0.22 }); });
  /* heard at the place he will come down on, and it is loudest as he does: 0.7 seconds */
  def('ww_fall', 0.95, 0.03, (v, t, p) => { hollow(v, t, 470 * p, 118 * p, 0.8, 0.85, 0.62); rush(v, t, 200, 1100, 0.78, 1.15, 0.66); tone(v, t, { type: 'triangle', f: 210 * p, to: 58, dur: 0.76, a: 0.6, hump: 1, vol: 0.35 }); });
  def('ww_land', 1.9, 0.05, (v, t, p) => { tone(v, t, { f: 74 * p, to: 27, dur: 0.6, a: 0.003, vol: 1 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 700, to: 90, q: 0.7, dur: 0.5, a: 0.004, vol: 1.1 }); rush(v, t + 0.05, 1300, 260, 0.95, 0.9, 0.12); hollow(v, t + 0.04, 240 * p, 96 * p, 1.1, 0.5, 0.1); for (let i = 0; i < 6; i++) plate(v, t + 0.03 + i * 0.05 + R() * 0.03, (240 + 330 * R()) * p, 0.2 - i * 0.02); });
  /* and he is whole: his pieces come in on each other, one after another */
  def('ww_close', 0.9, 0.1, (v, t, p) => { for (let i = 0; i < 9; i++) plate(v, t + 0.42 * (i / 9) ** 1.3 + R() * 0.02, (230 + 420 * R()) * p, 0.26 - i * 0.017); tone(v, t + 0.02, { f: 98 * p, to: 60, dur: 0.22, a: 0.004, vol: 0.4 }); });
}
