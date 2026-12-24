// Rain on a roof (Session 3519; world/shelter.js says where a roof is and what it is made of). One bed of the ambience
// (`roof`, core/audio.js), built from the sound's own parts, which audio.js hands over. It is not a bed of the open
// air: no wall stands between you and it. Two parts:
//   the hush     pink noise under a low door: the whole roof taking the rain at once, steady, with no drop in it;
//   the patter   single drops, a few hundred a second, each a click a few thousandths of a second long, rung through a
//                band of the roof's own pitch: what tells one roof from another. Two loops of the same drops at
//                speeds that do not divide, so that the ear never finds the loop.
// What each roof is meant to sound like (`VOICE`; every number a first guess that nobody has heard):
//   thatch   a soft, close hush with almost no drop in it: rain into straw. The dullest of them, and the quietest;
//   slate    a bright, hard tick, many and sharp, over a thin hush: rain on tile. The one that sounds wet;
//   canvas   a drumming: low, taut, each drop a small thump, the hush under it nearly gone. A tent or an awning;
//   wood     a knock, mid and dry, between the thatch and the slate: planks or shingles a hand's width over your head;
//   stone    hardly a drop: a low weight overhead and the rain heard from the open side. An arch, a gatehouse's passage.
// `tuneRoof(kind)` is told which roof the listener is under when that changes; the bed's level is the mix's
// (`roof` in game/play.js: how hard it rains by how far under the roof you are). `roofLevels` is for a check with no ears.
export const VOICE = {
  thatch: { hush: 0.9,  low: 520, pat: 0.22, at: 640,  q: 0.6 },
  slate:  { hush: 0.34, low: 950, pat: 1.0,  at: 2700, q: 1.7 },
  canvas: { hush: 0.3,  low: 300, pat: 1.25, at: 290,  q: 2.4 },
  wood:   { hush: 0.5,  low: 620, pat: 0.8,  at: 1150, q: 1.3 },
  stone:  { hush: 0.6,  low: 230, pat: 0.1,  at: 1500, q: 0.8 },
};
let N = null, kindNow = 'thatch';
/* four seconds of single drops: each a click with a fast fall, of its own weight, at no even pace */
function dropsBuf(ctx) {
  const sr = ctx.sampleRate, n = Math.floor(sr * 4), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), len = Math.floor(sr * 0.006);
  for (let h = 0; h < 4 * 260; h++) {
    const at = Math.floor(Math.random() * (n - len)), w = (0.25 + 0.75 * Math.random() ** 2) * (Math.random() < 0.5 ? -1 : 1);
    for (let i = 0; i < len; i++) d[at + i] += w * Math.exp(-i / (len * 0.22)) * (i < 2 ? 0.5 : 1);
  }
  return buf;
}
export function buildRoof(root, k) {
  const { ctx, biq, gainTo, loopSrc, lfo, NOISE } = k, v = VOICE[kindNow];
  const hush = gainTo(v.hush, root), low = biq('lowpass', v.low, 0.4, hush);
  const pat = gainTo(v.pat, root), band = biq('bandpass', v.at, v.q, pat), drops = dropsBuf(ctx);
  N = { ctx, hush, low, pat, band };
  return [loopSrc(NOISE.pink, low, 0.9), loopSrc(drops, band, 1), loopSrc(drops, band, 0.83), lfo(0.11, 0.05, root.gain), lfo(0.23, 0.08, pat.gain)];
}
export function tuneRoof(kind) {
  if (!VOICE[kind] || kind === kindNow) return;
  kindNow = kind;
  if (!N) return;
  try {
    const v = VOICE[kind], t = N.ctx.currentTime, set = (p, x) => p.setTargetAtTime(x, t, 0.35);
    set(N.hush.gain, v.hush); set(N.low.frequency, v.low); set(N.pat.gain, v.pat); set(N.band.frequency, v.at); set(N.band.Q, v.q);
  } catch (e) { /* a bed that has been taken down */ }
}
export const roofLevels = () => ({ kind: kindNow, built: !!N });
