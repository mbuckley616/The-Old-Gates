// The voice of the Old Gate's hall (Session 3490; world/gatewind.js says where and how much): a wind that never quite
// stops. One bed of the ambience (`gale`, core/audio.js), built from the sound's own parts, which audio.js hands over:
//   the weight   brown noise under a low door: the hall's size. Most of it on the floor;
//   the body     pink noise in a band that climbs with your height: a broad breath, slow and never level;
//   the thread   a thin high band, nearly nothing on the floor and plain on the bridges: air over an edge;
//   the gust     a band of its own behind a pan: it swells as a gust's front comes by, and is heard on the side the
//                front is on, so a gust is heard to cross the hall;
//   the whistle  two narrow bands that wander, for the narrow places: the passage's mouth, the viaduct's arches.
// `tuneGale` is told, a few times a second, how high the listener stands, how hard the gust is here and on which side,
// and how near a narrow place is. Nothing reads any of it back but a check that has no ears (`galeLevels`).
// It sits under a fight and under the music by its level alone (AMB.gale, and the mix's `gale` in game/play.js, which
// is lower while a fight is on). Every number is a first guess that nobody has heard.
let N = null;
export function buildGale(root, k) {
  const { ctx, biq, gainTo, loopSrc, lfo, NOISE } = k;
  const low = gainTo(0.8, root), lowF = biq('lowpass', 150, 0.5, low);
  const mid = gainTo(0.5, root), midF = biq('bandpass', 340, 0.7, mid);
  const thin = gainTo(0.03, root), thinF = biq('bandpass', 2100, 2.4, thin);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) pan.connect(root);
  const gust = gainTo(0, pan || root), gustF = biq('bandpass', 420, 0.8, gust);
  const wh = gainTo(0, root), w1 = biq('bandpass', 1040, 28, wh), w2 = biq('bandpass', 1570, 36, gainTo(0.5, wh));
  const ws = loopSrc(NOISE.white, w1, 0.8); ws.connect(w2);
  N = { ctx, low, lowF, mid, midF, thin, thinF, gust, gustF, pan, wh, w1, w2, want: null };
  return [loopSrc(NOISE.brown, lowF), loopSrc(NOISE.pink, midF, 0.7), loopSrc(NOISE.white, thinF, 1.1), loopSrc(NOISE.pink, gustF, 0.9), ws,
    lfo(0.047, 0.2, low.gain), lfo(0.083, 0.13, mid.gain), lfo(0.031, 40, midF.frequency), lfo(0.19, 260, thinF.frequency), lfo(0.11, 55, w1.frequency), lfo(0.07, 80, w2.frequency)];
}
/* high: 0 on the hall's floor to 1 on its highest bridge. gust: how hard the gust is where you stand, 0 to 1.
   pan: which side its front is on, -1 left to 1 right. whistle: how near a narrow place is, 0 to 1 */
export function tuneGale(o) {
  if (!N) return;
  N.want = o;
  try {
    const t = N.ctx.currentTime, set = (p, v, tc = 0.3) => p.setTargetAtTime(v, t, tc), h = o.high, g = o.gust;
    set(N.low.gain, 0.8 - 0.5 * h + 0.25 * (o.warm || 0)); set(N.lowF.frequency, 140 + 70 * h);
    set(N.mid.gain, 0.5 - 0.12 * h); set(N.midF.frequency, 320 + 420 * h + 120 * g);
    set(N.thin.gain, (0.03 + 0.2 * h + 0.06 * g) * (1 - 0.6 * (o.warm || 0)));   /* (`warm`: the hall awake, its edge gone: Session 3831) */ set(N.thinF.frequency, 1900 + 900 * h);
    set(N.gust.gain, 1.5 * g, 0.2); set(N.gustF.frequency, 380 + 380 * g + 200 * h, 0.2);
    if (N.pan) set(N.pan.pan, Math.max(-1, Math.min(1, o.pan)), 0.15);
    set(N.wh.gain, 5 * o.whistle * (0.45 + 0.55 * g), 0.25);
    const pitch = o.pitch || 1; set(N.w1.frequency, 1040 * pitch, 0.4); set(N.w2.frequency, 1570 * pitch, 0.4);   /* (`pitch`: a narrower place whistles higher; the crack in the south wall, Session 3521) */
  } catch (e) { /* a bed that has been taken down */ }
}
/* what the bed was last told and what its graph holds, for a check that has no ears */
export function galeLevels() {
  if (!N) return null;
  return { want: N.want, low: N.low.gain.value, lowF: N.lowF.frequency.value, mid: N.mid.gain.value, midF: N.midF.frequency.value, thin: N.thin.gain.value, gust: N.gust.gain.value, pan: N.pan ? N.pan.pan.value : 0, whistle: N.wh.gain.value, whistleF: N.w1.frequency.value };
}
