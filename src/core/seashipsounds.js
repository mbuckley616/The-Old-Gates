// The other ships of the open sea, heard (Session 3862; world/seaships.js): a voice over the water with no words in it, a ship's bell, the Crown's pipe, the raider's
// horn, and the water along a hull that is not yours.
const j = () => 0.95 + Math.random() * 0.1;
/* how far each carries: half as loud at the first of these metres, gone at the second */
export const FAR = { hail: [70, 420], bell: [110, 700], pipe: [120, 800], horn: [260, 2200], roar: [60, 420] };
export function seaShipSounds(KIT) {
  const { def, tone, hiss, trem, filt } = KIT;
  /* a throat: a buzz through two hollows that open and close with the mouth, and some breath */
  const shout = (v, t, f0, f1, f2, dur, vol, o1, o2) => { for (const [a, b, q, k] of [[o1[0], o1[1], 6, 1], [o2[0], o2[1], 8, 0.5]]) { const F = filt(v, 'bandpass', a, q); F.frequency.setValueAtTime(a, t); F.frequency.linearRampToValueAtTime(b, t + dur * 0.8); for (const d of [0, 9]) { tone(v, t, { type: 'sawtooth', f: f0, to: f1, det: d, dur: dur * 0.42, a: 0.05, hump: 1, vol: vol * k, dest: F }); tone(v, t + dur * 0.36, { type: 'sawtooth', f: f1, to: f2, det: d, dur: dur * 0.64, a: 0.05, hump: 1, vol: vol * k, dest: F }); } } hiss(v, t, { buf: 'pink', f: 1500, q: 0.8, dur, a: 0.08, hump: 1, vol: vol * 0.12 }); };
  /* “ahoy” without the word: up, and held */
  def('seaship_hail', 1.7, 0.3, (v, t, p) => { p *= j(); shout(v, t, 165 * p, 205 * p, 190 * p, 0.36, 0.5, [560, 760], [1050, 1250]); shout(v, t + 0.42, 215 * p, 285 * p, 225 * p, 1.05, 0.62, [520, 430], [980, 1700]); });
  /* and one that answers it, shorter and higher */
  def('seaship_hail2', 1.1, 0.3, (v, t, p) => { p *= j(); shout(v, t, 230 * p, 320 * p, 270 * p, 0.85, 0.5, [600, 700], [1150, 1350]); });
  /* the raider's people, all at once and low */
  def('seaship_roar', 2.2, 0.35, (v, t, p) => { for (let i = 0; i < 6; i++) shout(v, t + i * 0.045 * j() + (i > 3 ? 0.5 : 0), (92 + i * 13) * p * j(), (128 + i * 14) * p, (98 + i * 10) * p, 1.2 * j(), 0.2, [480, 640], [900, 1080]); });
  def('seaship_bell', 3.2, 0.35, (v, t, p) => { for (const q of [0, 0.34]) { [1, 2.02, 2.74, 3.9, 5.3].forEach((r, i) => tone(v, t + q, { f: 610 * r * p, dur: 2.6 / (1 + i * 0.55), a: 0.002, vol: 0.34 / (1 + i * 0.7) })); hiss(v, t + q, { f: 3600 * p, q: 2, dur: 0.03, vol: 0.12 }); } });
  /* the Crown's: a high pipe, two notes and a fall */
  def('seaship_pipe', 2.4, 0.4, (v, t, p) => { const n = [[0, 0.32, 1180, 1185], [0.36, 0.95, 1580, 1590], [1.34, 0.8, 1580, 1040]]; for (const [q, d, a, b] of n) { const am = trem(v, t + q, d, 23, 0.18, v.out, 'sine'); tone(v, t + q, { f: a * p, to: b * p, dur: d, a: 0.04, hump: 1, vol: 0.4, dest: am }); tone(v, t + q, { type: 'triangle', f: a * 2 * p, to: b * 2 * p, dur: d, a: 0.04, hump: 1, vol: 0.06, dest: am }); hiss(v, t + q, { f: a * 1.6, q: 3, dur: d, a: 0.04, hump: 1, vol: 0.06 }); } });
  /* the raider's: a great horn, one long note that sags and is pushed up again */
  def('seaship_horn', 4.4, 0.55, (v, t, p) => { const F = filt(v, 'lowpass', 340, 0.9); F.frequency.setValueAtTime(190, t); F.frequency.linearRampToValueAtTime(620, t + 0.9); F.frequency.linearRampToValueAtTime(240, t + 4.1); for (const [q, d, a, b] of [[0, 1.5, 73, 70], [1.4, 2.8, 70, 87]]) for (const e of [-6, 0, 7]) { tone(v, t + q, { type: 'sawtooth', f: a * p, to: b * p, det: e, dur: d, a: 0.22, hump: 1, vol: 0.26, dest: F }); tone(v, t + q, { type: 'triangle', f: a * 2 * p, to: b * 2 * p, det: -e, dur: d, a: 0.3, hump: 1, vol: 0.1, dest: F }); } hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, q: 0.6, dur: 4, a: 0.5, hump: 1, vol: 0.2 }); });
  /* water going by a hull: held for as long as there is one near, louder and higher as she is faster (`k`) */
  KIT.held('seahull', { level: 0.22 /* (0.5 was 11 dB over the water at your own ship, and over the battle music: Session 3864) */, wet: 0.12, fade: 0.5,
    build(root, L, { biq, gainTo, loopSrc, lfo, NOISE }) { const beat = gainTo(0.8, root), hush = biq('bandpass', 620, 0.5, gainTo(1.1, beat)), low = biq('lowpass', 210, 0.6, gainTo(0.9, beat)); L.hush = hush.frequency; return [loopSrc(NOISE.pink, hush, 0.9), loopSrc(NOISE.brown, low, 1.1), lfo(0.23, 0.2, beat.gain), lfo(0.61, 0.1, beat.gain)]; },
    tone(L, k, now) { L.hush.setTargetAtTime(420 + 900 * k, now, 0.4); } });
}
