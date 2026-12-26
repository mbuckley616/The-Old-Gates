// What the Furnace House is heard to do (Session 3584; world/ironhaven-rooms-furnace.js), twice as heavy since Session 3621
// (Michael: "this is an industrial site, should sound a bit more intense / machinery should probably be a bit louder"), and
// the city's other machines from within. Made in code, as `ironsounds.js` is, from the audio's own parts, which core/audio.js hands over:
//   ONE-OFFS: `furnace_hammer`, the tilt hammer under its own roof: a thump low enough to be felt, the hard ring over it, the
//     floor's answer; `furnace_blast`, a bellows as tall as a house pressed down and the fire's answer to it; `furnace_pour`,
//     iron going into a mould; `furnace_quench`, hot iron put in water; `works_chain`, a chain running over its wheel; `works_beat`, the
//     hammer through a stone wall, from the street; `smith_blow` and `grind_stone`, the smithy's; `gate_clank`, a tooth of the Lake Gate's wheel.
//   ONE BED (`buildFurnace`), four sounds in it, each let up and down by where you stand (`tuneFurnace`):
//     roar    the fire: its weight, its rush, and iron that spits. It grows as you near the mouth;
//     trough  the water on the wheel, and in its pit;
//     works   the shaft and the beams turning: a low iron rumble that is everywhere on the floor;
//     draught up on the gallery: hot air going by on its way to the roof, the fire below it only a weight.
//   It is of indoors: no wall muffles it, and it is wanted only in that room.
// The levels are set by the meter (`node tools/roomsounds.mjs`); nobody has heard them.
export function furnaceSounds(def, { tone, hiss, trem, filt }) {
  def('furnace_hammer', 2.4, 0.3, (v, t, p) => {
    tone(v, t, { f: 96 * p, to: 41, dur: 0.62, a: 0.002, vol: 1.15 }); tone(v, t + 0.004, { type: 'triangle', f: 150 * p, to: 62, dur: 0.2, a: 0.001, vol: 0.42 });
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 520, to: 100, q: 0.5, dur: 0.38, a: 0.002, vol: 1.1 });
    hiss(v, t, { f: 2500 * p, q: 0.8, dur: 0.045, a: 0.001, vol: 0.75 });
    for (const [f, l, d] of [[318, 0.15, 1.7], [527, 0.13, 1.4], [861, 0.1, 1.1], [1403, 0.07, 0.8], [2290, 0.045, 0.5], [3650, 0.022, 0.25]]) tone(v, t, { f: f * p, dur: d, vol: l, a: 0.001 });
    hiss(v, t + 0.09, { buf: 'pink', f: 700 * p, q: 1.4, dur: 0.3, a: 0.02, vol: 0.4 });                                    /* the frame takes it, and the loose iron on the floor */
    for (let i = 0; i < 4; i++) hiss(v, t + 0.12 + i * 0.05 + Math.random() * 0.03, { f: 1700 + Math.random() * 1600, q: 3, dur: 0.04, a: 0.002, vol: 0.16 / (1 + i * 0.5) });
    hiss(v, t + 0.17, { buf: 'brown', ft: 'lowpass', f: 210, q: 0.6, dur: 0.6, a: 0.05, hump: 1, vol: 0.55 });             /* and the far wall gives it back */
  });
  def('furnace_blast', 3.4, 0.08, (v, t, p) => {
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 230 * p, to: 420 * p, q: 0.5, dur: 2.0, a: 0.85, hump: 1, vol: 1.25 });
    hiss(v, t, { buf: 'pink', f: 380 * p, to: 940 * p, q: 0.7, dur: 1.9, a: 0.8, hump: 1, vol: 0.72 });
    hiss(v, t + 0.15, { f: 2100 * p, q: 0.7, dur: 1.5, a: 0.8, hump: 1, vol: 0.055 });
    tone(v, t + 0.05, { f: 56 * p, to: 74 * p, dur: 1.7, a: 0.7, hump: 1, vol: 0.34 });
    tone(v, t + 2.0, { type: 'sawtooth', f: 92 * p, to: 70 * p, dur: 0.5, a: 0.12, hump: 1, vol: 0.17, dest: trem(v, t + 2.0, 0.55, 27, 0.8, filt(v, 'bandpass', 460, 3)) });   /* the leather and its beam */
    hiss(v, t + 2.1, { buf: 'pink', f: 760 * p, to: 360 * p, q: 0.9, dur: 1.1, a: 0.5, hump: 1, vol: 0.34 });              /* and it fills again */
  });
  def('furnace_pour', 6.5, 0.08, (v, t, p) => {
    hiss(v, t, { buf: 'pink', f: 1500 * p, to: 900 * p, q: 0.8, dur: 5.6, a: 1.2, hump: 1, vol: 0.4 });
    hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 300, to: 180, q: 0.5, dur: 5.8, a: 1, hump: 1, vol: 0.85 });
    for (let i = 0; i < 16; i++) hiss(v, t + 0.6 + i * 0.3 + Math.random() * 0.2, { f: 3200 + Math.random() * 2600, q: 2, dur: 0.05, a: 0.002, vol: 0.2 + Math.random() * 0.24 });
  });
  def('furnace_quench', 2.6, 0.12, (v, t, p) => {
    hiss(v, t, { f: 3300 * p, to: 5200 * p, q: 0.5, dur: 1.9, a: 0.03, vol: 0.62 });
    hiss(v, t, { buf: 'pink', f: 900 * p, to: 1900 * p, q: 0.7, dur: 1.4, a: 0.06, vol: 0.5 });
    for (let i = 0; i < 9; i++) { const at = t + 0.1 + i * 0.13 + Math.random() * 0.08, f = 260 + Math.random() * 380; tone(v, at, { f: f * p, to: f * 1.7 * p, dur: 0.07, a: 0.01, hump: 1, vol: 0.12 * (1 - i / 11) }); }
  });
  /* a boot on glowing iron, and iron spitting at one who comes near it (world/hotground.js; Session 3685) */
  def('hot_foot', 0.8, 0.2, (v, t, p) => { hiss(v, t, { f: 3600 * p, to: 5400 * p, q: 0.5, dur: 0.55, a: 0.008, vol: 0.6 }); hiss(v, t, { buf: 'pink', f: 1200 * p, to: 2100 * p, q: 0.7, dur: 0.4, a: 0.02, vol: 0.4 }); });
  def('hot_near', 0.7, 0.35, (v, t, p) => { hiss(v, t, { f: 4200 * p, q: 0.7, dur: 0.5, a: 0.12, hump: 1, vol: 0.2 }); for (let i = 0; i < 4; i++) hiss(v, t + 0.05 + i * 0.1 + Math.random() * 0.06, { f: 3000 + Math.random() * 2600, q: 2, dur: 0.03, a: 0.002, vol: 0.28 }); });
  def('works_chain', 1.1, 0.12, (v, t, p) => { for (let i = 0; i < 12; i++) { const at = t + i * 0.078 + Math.random() * 0.02, k = 0.6 + Math.random() * 0.4; tone(v, at, { type: 'triangle', f: (760 + Math.random() * 420) * p, dur: 0.07, a: 0.001, vol: 0.1 * k }); hiss(v, at, { f: (2100 + Math.random() * 1500) * p, q: 2.4, dur: 0.035, a: 0.001, vol: 0.5 * k }); } });
  def('works_beat', 1.2, 0.12, (v, t, p) => { tone(v, t, { f: 88 * p, to: 46, dur: 0.42, a: 0.008, vol: 0.95 }); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, to: 110, q: 0.5, dur: 0.32, a: 0.008, vol: 0.9 }); for (const [f, l] of [[318, 0.085], [527, 0.035]]) tone(v, t, { f: f * p, dur: 0.6, vol: l, a: 0.01 }); });
  def('smith_blow', 1.3, 0.22, (v, t, p) => {
    const f = 1130 * p; for (const [r, l, d] of [[1, 0.15, 1], [1.58, 0.11, 0.7], [2.43, 0.075, 0.45], [3.7, 0.035, 0.2]]) tone(v, t, { f: f * r, dur: d, vol: l, a: 0.001 });
    tone(v, t, { f: 170 * p, to: 74, dur: 0.16, a: 0.001, vol: 0.55 }); hiss(v, t, { f: 3000, q: 1, dur: 0.03, a: 0.001, vol: 0.45 });
    if (Math.random() < 0.3) tone(v, t + 0.2, { f: f * 1.01, dur: 0.4, vol: 0.05, a: 0.001 });
  });
  def('grind_stone', 2.2, 0.1, (v, t, p) => { hiss(v, t, { f: 3400 * p, to: 4100 * p, q: 1.6, dur: 1.9, a: 0.25, hump: 1, vol: 0.34 }); hiss(v, t, { buf: 'pink', f: 1100 * p, q: 1.2, dur: 1.9, a: 0.3, hump: 1, vol: 0.3, dest: trem(v, t, 2, 5.5, 0.6, v.out, 'sine') }); });
  def('gate_clank', 0.9, 0.2, (v, t, p) => {
    tone(v, t, { f: 118 * p, to: 58, dur: 0.24, a: 0.001, vol: 0.7 }); hiss(v, t, { f: 1700 * p, q: 1.2, dur: 0.05, a: 0.001, vol: 0.7 });
    for (const [f, l, d] of [[410, 0.13, 0.6], [690, 0.09, 0.45], [1130, 0.05, 0.3]]) tone(v, t, { f: f * p, dur: d, vol: l, a: 0.001 });
    for (let i = 0; i < 3; i++) hiss(v, t + 0.09 + i * 0.06, { f: 2600 * p, q: 3, dur: 0.03, a: 0.001, vol: 0.28 / (1 + i) });
  });
}
/* each part of the bed at 1, against the others; and how much of each is wanted where you stand */
const FULL = { roar: 1, trough: 1, works: 1, draught: 1 }, KEYS = Object.keys(FULL);
let N = null, want = { roar: 0.35, trough: 0.1, works: 0.6, draught: 0 };
export function buildFurnace(root, { ctx, biq, gainTo, loopSrc, lfo, NOISE, crackle }) {
  const out = [], g = {}; for (const k of KEYS) g[k] = gainTo(want[k] * FULL[k], root); N = { ctx, g };
  const roar = gainTo(1.5, g.roar), rush = gainTo(0.34, g.roar), wash = gainTo(0.16, g.trough), pit = gainTo(0.5, g.trough), turn = gainTo(0.5, g.works), grate = gainTo(0.055, g.works), up = gainTo(0.34, g.draught);
  out.push(loopSrc(NOISE.brown, biq('lowpass', 170, 0.7, roar), 1), lfo(0.7, 0.14, roar.gain), lfo(5.1, 0.09, roar.gain));
  out.push(loopSrc(NOISE.pink, biq('bandpass', 520, 0.6, rush), 0.9), lfo(0.37, 0.09, rush.gain), lfo(6.3, 0.05, rush.gain));
  if (crackle) out.push(loopSrc(crackle(4), biq('bandpass', 1900, 0.6, gainTo(1.2, g.roar)), 0.9));
  out.push(loopSrc(NOISE.white, biq('bandpass', 1500, 0.5, wash), 0.7), lfo(0.37 * 2, 0.05, wash.gain), loopSrc(NOISE.pink, biq('bandpass', 420, 0.9, pit), 1.1), lfo(1.48, 0.12, pit.gain));
  out.push(loopSrc(NOISE.brown, biq('bandpass', 92, 1.2, turn), 0.8), lfo(0.74, 0.2, turn.gain), loopSrc(NOISE.pink, biq('bandpass', 980, 5, grate), 0.6), lfo(0.37, 0.045, grate.gain));
  const f = biq('bandpass', 310, 0.8, up); out.push(loopSrc(NOISE.pink, f, 0.7), lfo(0.21, 90, f.frequency), lfo(0.37, 0.1, up.gain));
  return out;
}
/* { roar, trough, works, draught }, each 0 to 1 */
export function tuneFurnace(o) { want = { ...want, ...o }; if (N) try { for (const k of KEYS) N.g[k].gain.setTargetAtTime(want[k] * FULL[k], N.ctx.currentTime, 0.35); } catch (e) { /* a bed that has been taken down */ } }
export const furnaceLevels = () => ({ ...want });
