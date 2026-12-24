// The Deepwood's music as it is written (Session 3494; backlog 4.4, "The wood itself ... music"): three pieces for
// walking the second region, where the vale's own music played until now. Written here by hand, for this game, and
// taken from nothing. The staves are battle-scores.js's words (`a4:1 d5:1.5 c5:.5`; a `|` is a bar line and is not
// read), and the players are orchestra.js's: the recorded strings and horn, four recorded woodwinds that came with
// these pieces (a flute, an oboe, a clarinet, a bassoon; sounds/orchestra/CREDITS.md), and the game's own harp.
//
// THE REGION'S OWN FIGURE, in all three: A, up a fourth to D, down a step to C, down a fourth to G.
// The vale's figure climbs (D A D' E': a fifth, a fourth and a step, and it keeps going up). The wood's takes the
// vale's fourth, A to D, and then turns back and comes down below where it began. The four notes belong to every
// scale the three pieces use, so the figure is never bent to fit:
//   on the road it is the first bar of the tune, at walking pace, and its G is home (the piece is in G with the F
//     natural, which is the vale's own seven notes with the home moved: its kin, and a little homesick for it);
//   in the open wood it is the same four notes at half the pace, low on a clarinet, and its G is no longer home
//     (the piece is in D, Dorian, as the vale is), so it ends in the air; a flute remembers the road's bar once;
//   under the great trees it is one high voice, very slow, over cellos that have barely moved, and after it nothing.
//     Later the voice gets as far as A, D and stops there. (D with the sixth flattened: the vale's notes at night.)
//
// A piece is one long body played round: `bpm`, `bar` (beats), `gain` (its level beside the others, set by the
// meter so that all three sit where the vale's music does), `beats` (its length), `marks` (the beats it may be
// taken up again from, after a fight or after walking away and back: the start of each of its sections) and `cycle`:
// how many times round before it is the same again, because a stave may be played only some times round
// (`on: [0, 2]`), so that the tune changes hands. A stave is [instrument, how hard, its words, options]; options
// besides the orchestra's own (a, r, solo): `on` (which times round, counted from 0, modulo `cycle`), `day` (not by
// night) and `night` (only by night). By night each piece is barer: fewer players, the tune lower or gone.

import { parse } from './battle-scores.js';

const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midiOf = (w) => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(w); return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const nameOf = (n) => ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'][((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
const tr = (words, semis) => words.split(/\s+/).map((w) => w.replace(/[a-g][#b]?-?\d/g, (p) => nameOf(midiOf(p) + semis))).join(' ');
/* sections one after another; a number is that many beats of rest */
const seq = (...parts) => parts.map((p) => (typeof p === 'number' ? `-:${p}` : p)).join(' ');

// ───────────── 1. the road: the farmland south of the scarp ─────────────
// G with the F natural, four in a bar, 84: a walk. The harp walks (a bass note, two quavers, a third, two quavers),
// a flute has the tune, and the tune's first bar is the region's figure. Four eight-bar sections and four bars of
// the harp alone: the tune, its answer (which comes home), a middle that goes to E minor and looks back, the answer
// again with a clarinet under it and violins over, and the road going on. 144 beats, 103 seconds; three times round
// before it is the same (the flute, then the clarinet low, then the harp itself has the first tune): 5 minutes.
const RD_A1 = 'a4:1 d5:1.5 c5:.5 g4:1 | g4:1 b4:1 d5:2 | e5:1.5 d5:.5 c5:1 e5:1 | d5:3 -:1 | e5:1 g5:1.5 e5:.5 d5:1 | c5:1 e5:1 d5:1 c5:1 | a4:1 c5:1 f5:1.5 e5:.5 | d5:3 -:1';
const RD_A2 = 'a4:1 d5:1.5 c5:.5 g4:1 | g4:1 b4:1 d5:1 g5:1 | e5:1.5 g5:.5 e5:1 c5:1 | d5:2 b4:1 g4:1 | e4:1 g4:1 b4:1.5 a4:.5 | g4:1 e4:1 g4:1 c5:1 | c5:1.5 a4:.5 f4:1 a4:1 | g4:3 -:1';
const RD_B = 'b4:2 e5:1.5 d5:.5 | b4:3 -:1 | c5:2 e5:1.5 d5:.5 | b4:2 g4:2 | a4:1 c5:1 e5:2 | e5:1 d5:1 c5:1 g4:1 | a4:2 f4:1 a4:1 | a4:2 d5:2';
const RD_A3 = 'a4:1 d5:1.5 c5:.5 g4:1 | g4:1 b4:1 d5:1 g5:1 | e5:1.5 g5:.5 e5:1 c5:1 | d5:2 b4:1 g4:1 | e4:1 g4:1 b4:1.5 a4:.5 | g4:1 e4:1 g4:1 c5:1 | c5:1.5 a4:.5 f4:1 a4:1 | g4:4';
const RD_MAJ = 'g2:1 d3:.5 g3:.5 b3:1 d3:.5 g3:.5', RD_MIN = 'e2:1 b2:.5 e3:.5 g3:1 b2:.5 e3:.5', RD_SUS = 'd2:1 a2:.5 d3:.5 g3:1 a2:.5 d3:.5';
const RD_CH = { G: RD_MAJ, C: tr(RD_MAJ, 5), F: tr(RD_MAJ, -2), Em: RD_MIN, Am: tr(RD_MIN, 5), Dsus: RD_SUS, end: 'g2:1 d3:1 g3:2' };
const RD_NIGHT = { G: 'g2:2 b3:2', C: 'c3:2 e4:2', F: 'f2:2 a3:2', Em: 'e2:2 g3:2', Am: 'a2:2 c4:2', Dsus: 'd2:2 g3:2', end: 'g2:4' };
const RD_ORDER = 'G G C G Em C F G | G G C G Em C F G | Em Em C G Am C F Dsus | G G C G Em C F G | G C G end'.split(/\s+/).filter((w) => w !== '|');
const RD_PAD_A = 'g2+d3:8 c3+g3:4 g2+d3:4 e2+b2:4 c3+g3:4 f2+c3:4 g2+d3:4', RD_PAD_B = 'e2+b2:8 c3+g3:4 g2+d3:4 a2+e3:4 c3+g3:4 f2+c3:4 d2+a2:4';
const road = {
  name: 'The Deepwood: the road', where: 'On the road and the farmland in the south of the second region. A traveller’s tune at walking pace.', key: 'G, with the F natural', bpm: 84, bar: 4, gain: 1.2, beats: 144, cycle: 3, marks: [0, 32, 64, 96],
  staves: [
    ['harp', 0.5, RD_ORDER.map((c) => RD_CH[c]).join(' '), { day: 1 }],
    ['harp', 0.5, RD_ORDER.map((c) => RD_NIGHT[c]).join(' '), { night: 1 }],
    ['vc', 0.3, seq(32, RD_PAD_A, RD_PAD_B, RD_PAD_A, 'g2+d3:4 c3+g3:4 g2+d3:8'), { a: 0.5, r: 0.9 }],
    /* the tune, by day: who has it changes each time round */
    ['fl', 0.5, seq(RD_A1, RD_A2, 32, RD_A3, 16), { on: [0], day: 1 }],
    ['cl', 0.5, seq(64, RD_B, 48), { on: [0, 2], day: 1 }],
    ['cl', 0.5, seq(tr(RD_A1, -12), 112), { on: [1], day: 1 }],
    ['fl', 0.5, seq(32, RD_A2, RD_B, RD_A3, 16), { on: [1], day: 1 }],
    ['harp', 0.62, seq(RD_A1, 112), { on: [2], day: 1 }],
    ['cl', 0.5, seq(32, tr(RD_A2, -12), 80), { on: [2], day: 1 }],
    ['fl', 0.5, seq(96, RD_A3, 16), { on: [2], day: 1 }],
    /* under and over the last time through the tune: a clarinet in long notes, and violins far off */
    ['cl', 0.36, seq(96, 'b3:4 d4:4 e4:4 d4:4 b3:4 c4:4 a3:4 b3:4', 16), { on: [0, 2], day: 1 }],
    ['vn', 0.26, seq(96, 'b4+d5:8 c5+e5:4 b4+d5:4 b4+e5:4 c5+e5:4 a4+c5:4 b4+d5:4', 16), { day: 1, a: 0.6, r: 0.9 }],
    /* by night: the tune an octave down on the clarinet, once, and the middle; the rest is the harp and the cellos */
    ['cl', 0.42, seq(tr(RD_A1, -12), 32, tr(RD_B, -12), 48), { night: 1 }],
  ],
};

// ───────────── 2. the open wood: the upland, to An Dearg ─────────────
// D Dorian, 56: the road's tune thinned to its figure and slowed to half. A clarinet low down has it (A, D, C, G,
// two beats each), then a bar of nothing, then a little more; the harp answers in the gaps and a bassoon holds the
// floor. Then a flute, low and breathy, over C, A minor and G, which ends by remembering the road's first bar at the
// road's own pace; then clarinet and bassoon together, the figure at half pace again, in two parts; then four bars
// of almost nothing. 112 beats, two minutes; three times round before it is the same: 6 minutes.
const OW_T1 = 'a3:2 d4:2 | c4:2 g3:2 | -:4 | a3:1 c4:1 d4:2 | f4:3 e4:1 | d4:4 | -:8';
const OW_T2 = 'e4:2 g4:2 | a4:3 -:1 | -:4 | c5:1.5 a4:.5 g4:2 | e4:4 | -:4 | a4:1 d5:1.5 c5:.5 g4:1 | -:4';
const OW_UP = 'a3:4 d4:4 c4:4 g3:4 a3:2 c4:2 d4:4 -:8', OW_LOW = 'd3:4 f3:4 e3:4 c3:4 d3:8 -:8';
const OW_H1 = 'd2:4 | -:4 | d4:.5 e4:.5 g4:.5 a4:2.5 | -:4 | g2:4 | -:2 a4:.5 g4:.5 e4:1 | d3:.5 a3:.5 d4:1 c4:1 g3:1 | -:4';
const OW_H2 = 'c3:1 g3:1 e4:2 | -:4 | a2:1 e3:1 c4:2 | -:4 | g2:1 d3:1 b3:2 | -:8 | d3:.5 a3:.5 d4:3';
const open = {
  name: 'The Deepwood: the open wood', where: 'On the upland between the scarp and the river (An Dearg). Slower, with more air in it: low woodwinds and a harp.', key: 'D Dorian', bpm: 56, bar: 4, gain: 1.33, beats: 112, cycle: 3, marks: [0, 32, 64],
  staves: [
    ['harp', 0.55, seq(OW_H1, OW_H2, '-:24 d2:4 -:2 d4:.5 a4:.5 d5:1', '-:4 a3:1 d4:3 -:8'), { day: 1 }],
    ['harp', 0.5, seq('d2:4 -:12 g2:4 -:4 d3:.5 a3:.5 d4:1 c4:1 g3:1 -:4', 'c3:4 -:4 a2:4 -:4 g2:4 -:12', '-:24 d2:8', 16), { night: 1 }],
    ['vc', 0.26, seq('d3+a3:16 g2+d3:8 d3+a3:8', 'c3+g3:8 a2+e3:8 g2+d3:8 d2+a2:8', 'd2+a2:24 -:8', 'd2:12 -:4'), { a: 1.2, r: 1.6 }],
    /* the floor: a bassoon, but for the time round on which it has the tune itself */
    ['bn', 0.42, seq('d2:8 -:4 d2:4 g2:4 d2:4 -:8', 'c3:8 a2:8 g2:8 d2:8', 48), { on: [0, 1], a: 0.3, r: 0.6 }],
    ['bn', 0.42, seq(32, 'c3:8 a2:8 g2:8 d2:8', 48), { on: [2], a: 0.3, r: 0.6 }],
    /* the figure and what follows it: clarinet, then a flute an octave up, then the bassoon an octave down */
    ['cl', 0.5, seq(OW_T1, 80), { on: [0], a: 0.16 }],
    ['fl', 0.42, seq(tr(OW_T1, 12), 80), { on: [1], day: 1, a: 0.16 }],
    ['cl', 0.4, seq(OW_T1, 80), { on: [1], night: 1, a: 0.16 }],
    ['bn', 0.55, seq(tr(OW_T1, -12), 80), { on: [2], a: 0.16 }],
    /* the second strain, which remembers the road: by day only */
    ['fl', 0.42, seq(32, OW_T2, 48), { on: [0, 2], day: 1, a: 0.14 }],
    ['cl', 0.46, seq(32, OW_T2, 48), { on: [1], day: 1, a: 0.14 }],
    /* the two together; by night the lower one alone */
    ['cl', 0.46, seq(64, OW_UP, 16), { on: [0, 1], day: 1, a: 0.2 }],
    ['bn', 0.46, seq(64, OW_LOW, 16), { on: [0, 1], a: 0.2 }],
    ['fl', 0.4, seq(64, tr(OW_UP, 12), 16), { on: [2], day: 1, a: 0.2 }],
    ['cl', 0.46, seq(64, tr(OW_LOW, 12), 16), { on: [2], a: 0.2 }],
  ],
};

// ───────────── 3. under the great trees: the close wood north of the river ─────────────
// D with the sixth flattened, 44, and mostly not there. Cellos hold a bare fifth and move twice in half a minute.
// One high voice comes in over them with the region's figure, a note every four seconds, and goes. Later it comes
// back from the flat sixth, the one note here that rubs, and stops on a note that is not home until the cellos move
// under it. Then the wood itself: cellos, a horn and a bassoon in five slow chords and a bare fifth, and the voice
// gets as far as A, D. Then six bars with almost nothing in them: one far drum, two violins very high, and two bars
// of nothing at all before it comes round. 120 beats, 2 minutes 44; three times round before it is the same (the
// voice is an oboe, then a flute, then a clarinet an octave under): 8 minutes. By night: no horn, no bassoon, no
// violins, and the voice only once.
const DW_FIG = '-:8 a4:3 d5:3 c5:2 g4:6 -:10', DW_SIXTH = '-:16 f5:2 e5:1 d5:5 -:8', DW_REACH = '-:24 a4:2 d5:6';
const deep = {
  name: 'The Deepwood: under the great trees', where: 'In the deep wood north of the river, under the great trees. Old and hushed: low strings, one high voice that comes and goes, and silence. Barer still by night.', key: 'D minor (the sixth flattened)', bpm: 44, bar: 4, gain: 1.15, beats: 120, cycle: 3, marks: [0, 32, 64],
  staves: [
    ['vc', 0.4, seq('d2+a2:16 c2+g2:8 d2+a2:8', '-:8 bb1+f2:8 a1+e2:8 d2+a2:8', 'd2+a2:4 c2+g2:4 bb1+f2:4 c2+g2:4 d2+a2:8 -:8', 24), { a: 2, r: 2.6 }],
    /* the voice */
    ['ob', 0.64, seq(DW_FIG, 88), { on: [0], a: 0.3, r: 0.8 }],
    ['ob', 0.64, seq(32, DW_SIXTH, DW_REACH, 24), { on: [0], day: 1, a: 0.3, r: 0.8 }],
    ['fl', 0.62, seq(DW_FIG, 88), { on: [1], a: 0.3, r: 0.8 }],
    ['fl', 0.62, seq(32, DW_SIXTH, DW_REACH, 24), { on: [1], day: 1, a: 0.3, r: 0.8 }],
    ['cl', 0.64, seq(tr(DW_FIG, -12), 88), { on: [2], a: 0.3, r: 0.8 }],
    ['cl', 0.64, seq(32, tr(DW_SIXTH, -12), tr(DW_REACH, -12), 24), { on: [2], day: 1, a: 0.3, r: 0.8 }],
    /* one held note above everything, against the flat sixth and then at rest on the fifth */
    ['vn', 0.2, seq(44, 'a5:10', 66), { day: 1, solo: true, a: 2.2, r: 2.5 }],
    /* the wood itself */
    ['hn', 0.3, seq(64, 'f3:4 e3:4 d3:4 e3:4 d3:8', 32), { day: 1, a: 0.6, r: 1.2 }],
    ['bn', 0.36, seq(64, 'd3:4 c3:4 bb2:4 c3:4 d3:8', 32), { day: 1, a: 0.5, r: 1.2 }],
    ['harp', 0.5, seq(88, 'd2:8', 24)],
    /* and what is left */
    ['bd', 0.2, seq(104, 'd1:1', 15)],
    ['vn', 0.16, seq(108, 'd5+a5:6', 6), { day: 1, a: 2, r: 2.2 }],
  ],
};

export const WOOD = { 'wood-road': road, 'wood-open': open, 'wood-deep': deep };
export const WOOD_KEYS = Object.keys(WOOD);
/* the region's figure, as MIDI notes: A4 D5 C5 G4 (a check looks for it in each piece, at any octave and any pace) */
export const FIGURE = [69, 74, 72, 67];

/* a piece's staves as one list of notes in the order they begin: [beat, instrument, MIDI notes, beats, how hard, the
   stave's options]. Made the first time it is wanted, and kept */
const made = new WeakMap();
export function rowsOf(P) {
  let out = made.get(P); if (out) return out;
  out = [];
  for (const [ins, vel, words, o] of P.staves) for (const [at, midis, len, acc] of parse(words).rows) out.push([at, ins, midis, len, Math.min(1, vel * acc), o || null]);
  out.sort((a, b) => a[0] - b[0]);
  made.set(P, out);
  return out;
}
/* is a stave played this time round, at this much of night (0 to 1)? */
export const plays = (P, o, lap, night) => !o || ((!o.on || o.on.includes(lap % P.cycle)) && !(o.day && night >= 0.5) && !(o.night && night < 0.5));

/* what is wrong with the scores as written, if anything: a stave that is not exactly its piece's length, a note out
   of its instrument's reach, a mark that is not a bar line, a piece that never plays the region's figure */
export function faults() {
  const bad = [], RANGE = { vn: [52, 88], vc: [33, 68], hn: [43, 65], harp: [36, 84], bd: [0, 127], fl: [59, 91], ob: [58, 84], cl: [50, 84], bn: [36, 67] };
  for (const [id, P] of Object.entries(WOOD)) {
    if (P.beats % P.bar) bad.push(`${id}: ${P.beats} beats is not a whole number of bars`);
    for (const m of P.marks) if (m % P.bar || m >= P.beats) bad.push(`${id}: the mark at ${m} is not a bar line of it`);
    let figure = false;
    P.staves.forEach(([ins, , words, o], i) => {
      let p; try { p = parse(words); } catch (e) { bad.push(`${id} ${ins}: ${e.message}`); return; }
      if (!RANGE[ins]) { bad.push(`${id}: no instrument called ${ins}`); return; }
      if (Math.abs(p.beats - P.beats) > 1e-6) bad.push(`${id} ${ins} (stave ${i}): ${p.beats} beats in a piece of ${P.beats}`);
      if (o && o.on && o.on.some((l) => l >= P.cycle)) bad.push(`${id} ${ins} (stave ${i}): a time round the piece does not have`);
      for (const [, midis] of p.rows) for (const m of midis) if (m < RANGE[ins][0] || m > RANGE[ins][1]) bad.push(`${id} ${ins}: ${nameOf(m)} is out of its reach`);
      const line = p.rows.filter((r) => r[1].length === 1).map((r) => r[1][0]);
      for (let k = 0; k + 4 <= line.length; k++) if (FIGURE.every((n, j) => (line[k + j] - n) % 12 === 0 && line[k + j] - line[k] === n - FIGURE[0])) figure = true;
    });
    if (!figure) bad.push(`${id}: the region’s figure (A D C G) is nowhere in it`);
  }
  return bad;
}
