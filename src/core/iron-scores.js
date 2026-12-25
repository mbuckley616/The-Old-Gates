// Ironhaven's music as it is written (Session 3570): the capital, which until now had the vale's own music playing in
// it. Written by hand, for this game, and taken from nothing; in wood-scores.js's form (a stave is words, a `|` is a
// bar line and is not read), played by the same conductor (core/wood.js) on the orchestra as it stands: nothing new
// is recorded for it and nothing new is fetched.
//
// THE CITY'S OWN FIGURE, in all three: F, down a fourth to C, up a step to D, up a fourth to G.
// It is the wood's figure turned over. The wood's goes up a fourth, back a step and down a fourth (A D C G): it lets
// go. The city's goes down, takes a step and lifts. Its last note, G, is not home: it has always to go on, to A and
// the tune, or be left hanging, which is what is held back in the first piece and lonely in the last. The three are
// in F and D minor, one flat from the seven notes everything in the vale and the wood is made of.
//
//   iron-seen    the heath, the Brow, the causeway: the city across the water. Slow, 60. Two arches.
//   iron-day     inside the wall by day: the tune, at a procession's walk. 76.
//   iron-night   inside the wall by night: the same tune, a few players, a bell, and mostly air. 54.

import { parse } from './battle-scores.js';

const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midiOf = (w) => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(w); return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const nameOf = (n) => ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'][((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
const tr = (words, semis) => words.split(/\s+/).map((w) => w.replace(/[a-g][#b]?-?\d/g, (p) => nameOf(midiOf(p) + semis))).join(' ');
const seq = (...parts) => parts.map((p) => (typeof p === 'number' ? `-:${p}` : p)).join(' ');
const rep = (words, n) => Array(n).fill(words).join(' ');

// The tune, eight bars. Bar 1 is the figure, in the rhythm the whole city walks to (long, short, step, step); it
// lifts to A, sinks back through B flat and stops on G, a breath; the figure again, and this time it goes on up to D
// and comes down the stair to F.
const T_LAST = 'bb4:1 a4:1 g4:1 e4:1';
const T_A = 'f4:1.5 c4:.5 d4:1 g4:1 | a4:2 g4:.5 f4:.5 g4:1', T_B = 'bb4:1.5 a4:.5 g4:1 d4:1 | g4:3 -:1', T_C = `f4:1.5 c4:.5 d4:1 g4:1 | a4:1 c5:1 d5:1.5 c5:.5 | ${T_LAST}`;
const T = `${T_A} | ${T_B} | ${T_C} | f4:3 -:1`;
/* what is under it: two inner voices, and a line above it that goes the other way */
const PAD = 'a3+c4:2 g3+c4:2 | a3+d4:2 g3+c4:2 | bb3+d4:4 | c4+e4:2 bb3+e4:2 | c4+f4:2 bb3+d4:2 | a3+f4:2 bb3+f4:2 | bb3+d4:2 bb3+e4:2 | a3+c4:4';
/* the same with the seventh bar opened to a ninth, for when the tune is low and its A would rub on a B flat beside it */
const PAD_9 = PAD.replace('bb3+d4:2 bb3+e4:2', 'd4+f4:2 bb3+e4:2');
const OVER = 'c5:4 | d5:2 c5:2 | d5:4 | e5:3 -:1 | c5:2 d5:2 | f5:4 | d5:2 e5:2 | c5:4';
/* The dark strain: the figure on D, on C, on B flat, a step lower each time, over a bass that goes down by step from
   D to D and climbs out again to the C that wants F */
const D = 'd4:1.5 a3:.5 b3:1 e4:1 | f4:2 e4:1 d4:1 | c4:1.5 g3:.5 a3:1 d4:1 | e4:3 -:1 | bb3:1.5 f3:.5 g3:1 c4:1 | d4:2 c4:1 bb3:1';
const D_END = 'a3:1 c4:1 bb3:1 g3:1';
const D_BASS = 'd3:2 b2:2 | a2:4 | g2:2 f2:2 | e2:4 | d2:2 e2:2 | f2:2 g2:2', D_BASS_END = 'a2:2 c3:2';
const D_OVER = 'a4:2 g4:2 | a4:4 | g4:2 a4:2 | g4:4 | f4:2 g4:2 | f4:2 g4:2';

// ───────────── 1. the city seen ─────────────
// 60, so a beat is a second and the bars can be laid against the walk. From the Brow to the causeway's foot is about
// forty-five seconds at a sprint, and the causeway fifty. Bars 1 to 4: bare low strings, one far horn with the figure,
// left on its G. Bars 5 to 12: the figure climbs, on F, on G, on B flat, on C, each time with more under it. Bar 13
// (0:48, the causeway's first steps for one who set out from the Brow as it began): the tune, whole, the orchestra open.
// It does not come home: where F is due the bass goes to D. Bars 21 to 28: the dark strain, low brass, going down.
// Bar 29 (1:52): the tune again, below, on horns and cellos, and the violins over it; so one who walks in from the
// heath's far edge, a minute further off, has the first arch at the Brow and the second on the causeway. It ends on a
// bare fifth, no third in it. The far horn once more; six bars of nothing. 46 bars, 3:04; twice before it is the same.
// By night no trombones, drums or harp, and the tune is one horn's and then the cellos'.
const S_RISE = 'f4:1.5 c4:.5 d4:1 g4:1 | a4:3 -:1', S_RISE2 = 'g4:1.5 d4:.5 e4:1 a4:1 | bb4:3 -:1';
const S_RISE3 = 'bb4:1.5 f4:.5 g4:1 c5:1 | d5:3 -:1 | c5:1.5 g4:.5 a4:1 d5:1 | e5:4';
const S_LOW = 'f2+c3:4 | d2+a2:2 e2+c3:2 | g2+d3:4 | c2+g2:2 bb1+g2:2 | a2+f3:2 bb2+f3:2 | d2+a2:2 bb1+f2:2 | g2+d3:2 c2+g2:2';
const S_BRASS = 'f2+c3+a3:2 f2+c3+g3:2 | a2+d3+f3:2 g2+c3+e3:2 | g2+d3+bb3:4 | c3+e3+g3:2 bb2+e3+g3:2 | a2+c3+f3:2 bb2+d3+f3:2 | a2+d3+f3:2 bb2+d3+f3:2 | g2+d3+f3:2 c3+e3+bb3:2';
const wave = (a, b, c, d) => `${a}:.5 ${b}:.5 ${c}:.5 ${d}:.5`;
const S_HARP = [['f3', 'a3', 'c4', 'f4'], ['f3', 'g3', 'c4', 'g4'], ['d3', 'a3', 'd4', 'f4'], ['e3', 'g3', 'c4', 'e4'], ['g3', 'bb3', 'd4', 'g4'], ['g3', 'bb3', 'd4', 'bb3'], ['c3', 'g3', 'c4', 'e4'], ['bb2', 'g3', 'c4', 'e4'],
  ['a2', 'f3', 'c4', 'f4'], ['bb2', 'f3', 'bb3', 'd4'], ['d3', 'a3', 'd4', 'f4'], ['bb2', 'f3', 'bb3', 'f4'], ['g2', 'd3', 'f3', 'd4'], ['c3', 'g3', 'bb3', 'e4']].map((q) => wave(...q)).join(' ');
const S_DRUM = 'f2!:3 f2:1 | -:4 | -:4 | c3:3 c3:1 | f2:4 | -:4 | -:2';
const seen = {
  name: 'Ironhaven: the city seen', where: 'On the heath, the ridge and the causeway, with the city across the water. Slow, broad, low brass and strings.', key: 'D minor, opening to F', bpm: 60, bar: 4, gain: 0.8, beats: 184, cycle: 2, marks: [0, 48, 80, 112],
  staves: [
    /* the floor */
    ['vc', 0.42, seq('d2+a2:16', 'd2+a2:8 c2+g2:4 bb1+f2:4 g2+d3:4 a2+f3:4 bb2+f3:4 c3+g3:4', 96, 'd2+a2:14 -:2', 24), { a: 1.6, r: 2 }],
    ['vc', 0.62, seq(48, S_LOW, 'd2+a2:4', 104), { a: 0.25, r: 0.6, day: 1 }],
    ['vc', 0.4, seq(48, S_LOW, 'd2+a2:4', 104), { a: 0.5, r: 0.9, night: 1 }],
    /* the far horn, before and after */
    ['hn', 0.42, seq(4, 'f3:2 c3:1 d3:1 g3:5', 131, 'f3:2 c3:1 d3:1 g3:7', 29), { a: 0.25, r: 1.2 }],
    /* the climb */
    ['cl', 0.5, seq(16, S_RISE, 160), { on: [0], a: 0.14 }],
    ['ob', 0.42, seq(16, S_RISE, 160), { on: [1], a: 0.14 }],
    ['vn', 0.42, seq(24, S_RISE2, 152), { a: 0.3, r: 0.5 }],
    ['vn', 0.56, seq(32, S_RISE3, 136), { a: 0.2, r: 0.4, day: 1 }],
    ['hn', 0.5, seq(32, tr(S_RISE3, -12), 136), { a: 0.14, r: 0.4 }],
    ['tb', 0.36, seq(40, 'bb2:4 c3:4', 136), { a: 0.6, day: 1 }],
    ['roll', 0.32, seq(44, 'c3:4', 136), { day: 1 }],
    /* the first arch */
    ['vn', 0.74, seq(48, T, 104), { a: 0.13, r: 0.35, day: 1 }],
    ['vn', 0.46, seq(48, tr(T, 12), 104), { on: [0], a: 0.15, r: 0.4, day: 1 }],
    ['fl', 0.42, seq(48, tr(T, 12), 104), { on: [1], a: 0.12, day: 1 }],
    ['tb', 0.37, seq(48, S_BRASS, 'd3+f3+a3:4', 104), { a: 0.16, r: 0.5, day: 1 }],
    ['harp', 0.42, seq(48, S_HARP, 'd3:.5 a3:.5 d4:.5 f4:2.5', 104), { day: 1 }],
    ['tp', 0.42, seq(48, S_DRUM, 'c3:.5 c3:.5 c3:1 d3!:4', 104), { day: 1 }],
    ['hn', 0.5, seq(48, tr(T, -12), 104), { a: 0.14, r: 0.5, night: 1 }],
    /* the dark strain */
    ['hn', 0.52, seq(80, D, D_END, 'g3:4', 72), { on: [0], a: 0.12, r: 0.4 }],
    ['vc', 0.52, seq(80, D, D_END, 'g3:4', 72), { on: [1], a: 0.16, r: 0.4 }],
    ['tb', 0.34, seq(80, D_BASS.replace('d2:2 e2:2 | f2:2 g2:2', 'f2:2 g2:2 | bb2:4'), D_BASS_END, 'c3:4', 72), { a: 0.2, r: 0.5, day: 1 }],
    ['bn', 0.4, seq(80, D_BASS, D_BASS_END, 'c3:4', 72), { a: 0.2, r: 0.5 }],
    ['vn', 0.34, seq(80, D_OVER, 'f4:2 e4:2 | g4:1 a4:1 bb4:1 c5:1', 72), { a: 0.4, r: 0.7 }],
    ['roll', 0.34, seq(108, 'c3:4', 72), { day: 1 }],
    /* the second arch */
    ['hn', 0.66, seq(112, tr(T, -12), 40), { a: 0.1, r: 0.4, day: 1 }],
    ['vc', 0.6, seq(112, tr(T, -12), 40), { a: 0.14, r: 0.4 }],
    ['vc', 0.5, seq(112, S_LOW, 'f2+c3:4', 40), { a: 0.25, r: 0.9 }],
    ['vn', 0.6, seq(112, tr(OVER, 0), 40), { a: 0.3, r: 0.8, day: 1 }],
    ['vn', 0.36, seq(112, OVER, 40), { a: 0.5, r: 0.8, night: 1 }],
    ['vn', 0.4, seq(112, PAD_9.replace(/a3\+c4:4$/, 'c4+f4:4'), 40), { a: 0.3, r: 0.6, day: 1 }],
    ['tb', 0.46, seq(112, S_BRASS, 'f2+c3+f3:4', 40), { a: 0.14, r: 0.6, day: 1 }],
    ['harp', 0.42, seq(112, S_HARP, 'f2:.5 c3:.5 f3:.5 c4:2.5', 40), { day: 1 }],
    ['tp', 0.46, seq(112, S_DRUM, 'c3:.5 c3:.5 c3:1 f2!:4', 40), { day: 1 }],
    ['bd', 0.32, seq(112, 'c1:28 c1:4', 40), { day: 1 }],
    /* what is left: one high thread */
    ['vn', 0.2, seq(144, 'a5:9', 31), { solo: true, a: 1.8, r: 2.4 }],
  ],
};

// ───────────── 2. the city by day ─────────────
// 76, F. The city's step is the figure's own rhythm: short cellos, long, short, step, step, with a harp on the second
// and fourth beats. Four bars of that; the tune on one player; the tune again with the strings; the market's strain, up
// in B flat, a flute over a bassoon and a light harp, the step gone; four bars of harp alone; the dark strain, the step
// back under it; the tune with everybody, which is still not loud; four bars going away; and eight bars of nothing.
// 60 bars, 3:09. Three times before it is the same, nine and a half minutes: each strain changes hands, the second
// time round nobody plays the first tune over the step, and the third the brass sits out.
const step = (a, b) => `${a}!:1.5 ${a}':.5 ${b}:1 ${b}':1`;
const WALK = [['f2', 'c3'], ['d2', 'e2'], ['g2', 'd3'], ['c3', 'bb2'], ['a2', 'bb2'], ['d3', 'bb2'], ['g2', 'c3'], ['f2', 'c2']].map((p) => step(...p)).join(' ');
const D_WALK = [['d3', 'b2'], ['a2', 'a2'], ['g2', 'f2'], ['e2', 'e2'], ['d2', 'e2'], ['f2', 'g2'], ['a2', 'c3'], ['c3', 'c3']].map((p) => step(...p)).join(' ');
const off = (a, b) => `-:1 ${a}:1 -:1 ${b}:1`;
const PLUCK = [['a3+c4', 'g3+c4'], ['a3+d4', 'g3+c4'], ['bb3+d4', 'bb3+d4'], ['g3+e4', 'g3+e4'], ['a3+c4', 'bb3+d4'], ['a3+f4', 'bb3+f4'], ['d4+f4', 'bb3+e4'], ['a3+c4', 'a3+c4']].map((p) => off(...p)).join(' ');
const LONG = 'f2:4 | d2:2 e2:2 | g2:4 | c3:2 bb2:2 | a2:2 bb2:2 | d3:2 bb2:2 | g2:2 c3:2 | f2:4';   /* the step's bass, held */
const LONG_TB = 'f2:4 | a2:2 g2:2 | g2:4 | c3:2 bb2:2 | a2:2 bb2:2 | a2:2 bb2:2 | g2:2 c3:2 | f2:4';   /* a trombone's, which has no low D */
const M = 'd5:1 bb4:.5 c5:.5 d5:1 f5:1 | c5:2 a4:1 c5:1 | bb4:.5 c5:.5 d5:1 g4:1 bb4:1 | g4:1 a4:.5 bb4:.5 c5:2 | d5:1 bb4:.5 c5:.5 d5:1 g5:1 | f5:1 e5:.5 d5:.5 c5:1 a4:1 | bb4:1 a4:.5 bb4:.5 g4:1 c5:1 | a4:2 f4:1 -:1';
const M_UNDER = 'f4:4 | f4:4 | d4:4 | e4:4 | f4:4 | f4:4 | d4:2 e4:2 | c4:3 -:1';
const M_BASS = 'bb2:3 -:1 | a2:3 -:1 | g2:3 -:1 | c3:3 -:1 | bb2:3 -:1 | a2:2 d3:2 | g2:2 c3:2 | f2:3 -:1';
const lilt = (a, b, c) => `-:.5 ${a}:.5 ${b}:.5 ${c}:.5`;
const M_HARP = [['f3', 'bb3', 'd4'], ['f3', 'bb3', 'd4'], ['f3', 'a3', 'c4'], ['f3', 'a3', 'c4'], ['g3', 'bb3', 'd4'], ['g3', 'bb3', 'd4'], ['g3', 'c4', 'e4'], ['g3', 'c4', 'e4'], ['f3', 'bb3', 'd4'], ['g3', 'bb3', 'd4'], ['f3', 'a3', 'c4'], ['f3', 'a3', 'd4'], ['g3', 'bb3', 'd4'], ['g3', 'c4', 'e4'], ['f3', 'a3', 'c4']].map((q) => lilt(...q)).join(' ') + ' -:2';
const ALONE = 'f2:1 c3:1 a3:2 | bb2:1 f3:1 d4:2 | g2:1 d3:1 bb3:2 | a2:1 e3:1 c4:2';
const GO = 'f3:1.5 c3:.5 d3:1 g3:1 | a3:4';
const day = {
  name: 'Ironhaven: the city by day', where: 'Inside the walls by day. A tune at a procession’s walk, lighter in the middle, with long rests.', key: 'F', bpm: 76, bar: 4, gain: 1.1, beats: 240, cycle: 3, marks: [0, 48, 80, 112, 160],
  staves: [
    /* the step */
    ['vcs', 0.38, seq(rep(step('f2', 'c3'), 4), WALK, WALK, 48, D_WALK, WALK, step('f2', 'c3'), step('f2', 'c3'), "f2:4 f2':4", 32)],
    ['harp', 0.36, seq(8, off('a3+c4', 'a3+c4'), off('a3+c4', 'g3+c4'), PLUCK, PLUCK, 48, 32, PLUCK, off('a3+c4', 'g3+c4'), off('a3+c4', 'a3+c4'), 'f3+c4:4 -:4', 32)],
    ['tp', 0.24, seq('f2:8 f2:8', 144, "f2:4 -:8 c3:4 f2:4 -:6 c3:2 f2:4 f2':8 f2':8", 32)],
    /* the tune, one player */
    ['hn', 0.58, seq(16, tr(T, -12), 192), { on: [0], a: 0.09, r: 0.3 }],
    ['bn', 0.66, seq(16, tr(T, -12), 192), { on: [2], a: 0.08, r: 0.25 }],
    /* and with the strings */
    ['vn', 0.52, seq(48, T, 160), { on: [0], a: 0.12, r: 0.35 }],
    ['cl', 0.5, seq(48, T, 160), { on: [1], a: 0.1 }],
    ['ob', 0.46, seq(48, T, 160), { on: [2], a: 0.1 }],
    ['vc', 0.28, seq(48, PAD, 160), { a: 0.35, r: 0.6 }],
    /* the market */
    ['fl', 0.5, seq(80, M, 128), { on: [0] }],
    ['ob', 0.46, seq(80, M, 128), { on: [1] }],
    ['cl', 0.52, seq(80, M, 128), { on: [2] }],
    ['cl', 0.36, seq(80, M_UNDER, 128), { on: [0, 1], a: 0.14 }],
    ['bn', 0.42, seq(80, M_BASS, 128), { a: 0.1 }],
    ['harp', 0.4, seq(80, M_HARP, 128)],
    /* the harp alone */
    ['harp', 0.72, seq(112, ALONE, 112)],
    /* the dark strain */
    ['vc', 0.46, seq(128, D, D_END, 'g3:3 -:1', 80), { on: [0, 2], a: 0.13, r: 0.35 }],
    ['hn', 0.46, seq(128, D, D_END, 'g3:3 -:1', 80), { on: [1], a: 0.1, r: 0.35 }],
    ['bn', 0.42, seq(128, D, D_END, 'g3:3 -:1', 80), { on: [2], a: 0.1 }],
    ['vn', 0.26, seq(128, D_OVER, 'f4:2 e4:2 e4:4', 80), { a: 0.5, r: 0.8 }],
    /* everybody */
    ['vn', 0.6, seq(160, T, 48), { a: 0.12, r: 0.35 }],
    ['hn', 0.44, seq(160, tr(T, -12), 48), { on: [0, 1], a: 0.1, r: 0.35 }],
    ['vc', 0.4, seq(160, tr(T, -12), 48), { on: [2], a: 0.13, r: 0.35 }],
    ['fl', 0.33, seq(160, OVER, 48), { on: [0, 2], a: 0.14 }],
    ['cl', 0.33, seq(160, OVER, 48), { on: [1], a: 0.14 }],
    ['tb', 0.24, seq(160, LONG_TB, 48), { on: [0, 1], a: 0.14, r: 0.4 }],
    ['bn', 0.4, seq(160, LONG, 48), { on: [2], a: 0.12, r: 0.3 }],
    /* going away */
    ['hn', 0.32, seq(192, GO, 40), { on: [0, 2], a: 0.12, r: 0.8 }],
    ['cl', 0.36, seq(192, tr(GO, 12), 40), { on: [1], a: 0.12, r: 0.8 }],
  ],
};

// ───────────── 3. the city by night ─────────────
// 54, F. The tune in three breaths, a bar or two of nothing after each. The last breath stops one note short of home,
// and two beats late a bell somewhere in the city plays the note that was missing. Three bars of nothing. The dark
// strain on one low player over single harp notes. Then the figure once more, high and alone, left on its G, and the
// bell under it, far down; six bars of nothing. 40 bars, 2:58, sixteen of them empty or nearly. Twice before it is the
// same (a clarinet and one cello; an oboe and a bassoon). The bell has nothing to play in the first minute, so that
// whatever the city itself rings at nightfall is not answered by it.
const N_HARP = seq('f3:2 c3:1 d3:1 g3:4', 8, 'f2+c3:4 d2+a2:2 e2+c3:2', 8, 'g2+d3:4 c3+g3:4', 8, 'a2+f3:2 bb2+f3:2 d3+a3:2 bb2+f3:2 g2+d3:2 c3+g3:2', 20, 'd3:2 b2:2 a2:4 g2:2 f2:2 e2:4 d2:2 e2:2 f2:2 g2:2 a2:2 c3:2', 52);
const N_TUNE = seq(16, T_A, 8, T_B, 8, T_C, 100);
const N_DARK = seq(80, D, D_END, 'g3:3 -:1', 48);
const night = {
  name: 'Ironhaven: the city by night', where: 'Inside the walls after dark. The day’s tune, a few players, one bell and a great deal of quiet.', key: 'F', bpm: 54, bar: 4, gain: 1.45, beats: 160, cycle: 2, marks: [0, 80],
  staves: [
    ['harp', 0.5, N_HARP],
    ['cl', 0.5, N_TUNE, { on: [0], a: 0.14, r: 0.4 }],
    ['ob', 0.46, N_TUNE, { on: [1], a: 0.14, r: 0.4 }],
    ['vc', 0.26, seq('f2+c3:12', 36, 'a2+f3:2 bb2+f3:2 d3+a3:2 bb2+f3:2 g2+d3:2 c3+g3:2', 60, 'f2+c3:14', 26), { a: 1, r: 1.6 }],
    ['vc', 0.44, N_DARK, { on: [0], solo: true, a: 0.18, r: 0.5 }],
    ['bn', 0.46, N_DARK, { on: [1], a: 0.14, r: 0.5 }],
    ['vn', 0.3, seq(120, 'f5:2 c5:1 d5:1 g5:7', 29), { solo: true, a: 0.5, r: 1.8 }],
    ['bell', 0.62, seq(62, 'f4:6', 92)],
    ['bell', 0.55, seq(132, 'f3:6', 22)],
  ],
};

export const IRON = { 'iron-seen': seen, 'iron-day': day, 'iron-night': night };
export const IRON_KEYS = Object.keys(IRON);
/* the city's figure, as MIDI notes: F4 C4 D4 G4 */
export const FIGURE = [65, 60, 62, 67];

/* what is wrong with the scores as written, if anything (as wood-scores.js asks of its own) */
export function faults() {
  const bad = [], RANGE = { vn: [55, 88], vc: [34, 68], vcs: [34, 67], hn: [43, 65], tb: [40, 58], tp: [40, 52], roll: [40, 52], bd: [0, 127], harp: [36, 84], bell: [48, 84], fl: [59, 91], ob: [58, 84], cl: [50, 84], bn: [36, 67] };
  for (const [id, P] of Object.entries(IRON)) {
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
    if (!figure) bad.push(`${id}: the city’s figure (F C D G) is nowhere in it`);
  }
  return bad;
}
