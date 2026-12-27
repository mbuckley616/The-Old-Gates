// The Gilded Coast's music as it is written (Session 3733; docs/regions/gilded-coast.md, "Sound and music"): the capital by day
// and after dark, the old port, and the lip where the country opens. Written here by hand, for this game, and taken from
// nothing. The staves are battle-scores.js's words, the form is wood-scores.js's, the conductor is core/wood.js, and
// the players are orchestra.js's, all of them recorded: its violins and cellos, and three that came with these pieces, a
// harpsichord, a button accordion and a concert harp (sounds/orchestra/CREDITS.md).
//
// THE REGION'S OWN FIGURE, in all four: G, up a sixth to E, down a step to D, down a third to B. The vale's climbs, the
// wood's and the city's step round a fourth; this one makes a wide easy gesture and comes down by polite degrees, which is
// the place's manners. In the capital it opens the tune, with a turn on the high note when the harpsichord has it.
// After dark the same four notes stand over E minor, and the gesture is a sigh. In the old port one squeezebox plays them as the
// beginning of a tune it cannot get through. At the lip they are four plucks of a harp, seconds apart, under a held note.

import { parse } from './battle-scores.js';

/* a number is that many beats of nothing */
const seq = (...a) => a.map((w) => (typeof w === 'number' ? `-:${w}` : w)).join(' ');
const each = (chords, fn) => chords.map(fn).join(' ');

// ───────────── the capital ─────────────
// chords: the bass, then four notes going up, for the right hand
const G = ['g2', 'g3', 'b3', 'd4', 'g4'], GB = ['b2', 'g3', 'b3', 'd4', 'g4'], AC = ['c3', 'a3', 'c4', 'e4', 'a4'], C = ['c3', 'g3', 'c4', 'e4', 'g4'], D = ['d3', 'a3', 'd4', 'f#4', 'a4'], D7 = ['d3', 'a3', 'c4', 'f#4', 'a4'], DF = ['f#2', 'a3', 'd4', 'f#4', 'a4'],
  EM = ['e2', 'g3', 'b3', 'e4', 'g4'], GD = ['d3', 'g3', 'b3', 'd4', 'g4'], A7 = ['c#3', 'a3', 'c#4', 'e4', 'g4'], AM = ['a2', 'a3', 'c4', 'e4', 'a4'], FD = ['a2', 'a3', 'c4', 'f#4', 'a4'], B7 = ['b2', 'a3', 'b3', 'd#4', 'f#4'], EG = ['g2', 'g3', 'b3', 'e4', 'g4'];
const ripple = ([, a, b, c, d]) => `-:.5 ${a}:.5 ${b}:.5 ${c}:.5 ${d}:.5 ${c}:.5`, running = ([, a, b, c, d]) => `${a}:.25 ${b}:.25 ${c}:.25 ${d}:.25 ${c}:.25 ${b}:.25 `.repeat(2).trim(), low = ([b]) => `${b}:3`, foot = ([b]) => `${b}:1.2 -:1.8`, bow = ([, , b, c]) => `-:1 ${b}+${c}':1 ${b}+${c}':1`;
const pad = ([, a, , c]) => `${a}+${c}:3`;
/* the tune: it asks, and is answered. Eight bars and eight */
const ASK = 'g4:1 e5:1.5 d5:.5 | b4:1.5 c5:.5 d5:1 | c5:1 a5:1.5 g5:.5 | f#5:2 d5:1 | e5:1 g5:1 e5:1 | d5:1.5 b4:.5 g4:1 | a4:1 b4:.25 a4:.25 g4:.5 e5:1 | d5:2 -:1';
const ANSWER = 'g4:1 e5:1.5 d5:.5 | b4:1.5 c5:.5 d5:1 | c5:1 a5:1.5 g5:.5 | f#5:1 e5:.5 f#5:.5 d5:1 | g5:1.5 f#5:.5 e5:1 | d5:1 b4:1 g4:1 | c5:.5 b4:.5 a4:1 b4:.25 a4:.5 f#4:.25 | g4:2 -:1';
const ASK_CH = [G, GB, AC, D, EM, GD, A7, D], ANSWER_CH = [G, GB, AC, DF, C, GD, D7, G];
/* the same from the harpsichord, which cannot hold a note and so dresses it: a turn on each long one */
const TURN = { 'e5:1.5': 'e5:.16 f#5:.16 e5:1.18', 'a5:1.5': 'a5:.16 b5:.16 a5:1.18', 'f#5:2': 'f#5:.16 g5:.16 f#5:1.68', 'b4:1.5': 'b4:.16 c5:.16 b4:1.18', 'd5:1.5': 'd5:.16 e5:.16 d5:1.18', 'g5:1.5': 'g5:.16 a5:.16 g5:1.18', 'g4:2': 'g4:.16 a4:.16 f#4:.16 g4:1.52' };
const dressed = (w) => w.split(' ').map((n) => TURN[n] || n).join(' ');
/* the middle: the gesture handed down a step at a time through every chord there is, which is the oldest politeness in music */
const MIDDLE = 'b4:1 g5:1.5 f#5:.5 | e5:1 c#5:1 a4:1 | a4:1 f#5:1.5 e5:.5 | d5:1 b4:1 g4:1 | g4:1 e5:1.5 d5:.5 | c5:1 a4:1 f#4:1 | f#4:1 d#5:1.5 c#5:.5 | e5:2 -:1 | a4:1 c5:1.5 b4:.5 | a4:1 c5:1 f#5:1 | g5:1.5 f#5:.5 g5:1 | e5:1 d5:.5 c#5:.5 b4:1 | c#5:1 e5:1 g5:1 | f#5:1 e5:.5 f#5:.5 d5:1 | e5:1 c5:1 a4:1 | d5:2.5 -:.5';
const MIDDLE_CH = [EM, A7, D, G, C, FD, B7, EM, AM, D7, G, EM, A7, D, AC, D];
/* what is under the gilt: a cello by itself, and for once nobody turns anything */
const UNDER = 'e3:1 b3:1.5 a3:.5 | g3:1.5 f#3:.5 e3:1 | c3:1 a3:1.5 g3:.5 | f#3:2 d3:1 | g3:1 d4:1.5 c4:.5 | b3:1 g3:1 e3:1 | b3:1 a3:.5 g3:.5 f#3:1 | e3:3';
const UNDER_CH = [EM, EG, AM, D, G, EM, B7, EM];
/* high over the whole of it the last time */
const OVER = 'd6:3 | d6:3 | c6:3 | a5:3 | b5:3 | b5:3 | a5:3 | a5:2 -:1 | b5:3 | d6:3 | e6:3 | d6:3 | c6:3 | b5:3 | a5:3 | b5:2 -:1';
const RUN_CH = [G, C, FD, D, G, EM, D7, G];
const TUNE = seq(ASK, ANSWER), TUNE_CH = [...ASK_CH, ...ANSWER_CH];
// 88, three in a bar. Four bars of harpsichord; the tune (16); the middle (16); the tune again (16); the harpsichord alone, running (8);
// the cello under it all (16); the answer once more, quietly (8); and twelve bars nearly empty. 96 bars, 3:16. The tune changes
// hands, so it is three times before it is the same
const day = {
  name: 'The capital by day', where: 'In the great city by day. Strings and a harpsichord, a shade too polished.', key: 'G', bpm: 88, bar: 3, gain: 0.88, beats: 288, cycle: 3, coast: true, marks: [0, 12, 60, 108, 156, 180, 228],
  staves: [
    ['hc', 0.5, seq(each([G, C, D7, G], ripple), each(TUNE_CH, ripple), each(MIDDLE_CH, ripple), each(TUNE_CH, ripple), each(RUN_CH, running), each(UNDER_CH, (c) => `-:1 ${c[1]}+${c[2]}+${c[3]}:2`), 24, each(ANSWER_CH, ripple), 'g3:.25 b3:.25 d4:.25 g4:2.25', 9, 'g3:.5 e4:.75 d4:.25 b3:1.5', 21)],
    ['hc', 0.46, seq(each([G, C, D7, G], low), each(TUNE_CH, low), each(MIDDLE_CH, low), each(TUNE_CH, low), each(RUN_CH, low), each(UNDER_CH, low), 24, each(ANSWER_CH, low), 'g2:3', 33)],
    /* the tune, said by one and then by all */
    ['vn', 0.5, seq(12, TUNE, 228), { on: [0], a: 0.09, r: 0.22 }],
    ['hc', 0.66, seq(12, dressed(TUNE), 228), { on: [1] }],
    ['vn', 0.5, seq(12, TUNE, 228), { on: [2], solo: true, a: 0.07, r: 0.2 }],
    ['vc', 0.3, seq(12, each(TUNE_CH, foot), 228), { a: 0.08, r: 0.2 }],
    ['vns', 0.26, seq(12, each(TUNE_CH, bow), 228), { on: [1, 2] }],
    ['vn', 0.52, seq(60, MIDDLE, 180), { on: [0, 1], a: 0.09, r: 0.22 }],
    ['hc', 0.66, seq(60, dressed(MIDDLE), 180), { on: [2] }],
    ['vc', 0.34, seq(60, each(MIDDLE_CH, low), 180), { a: 0.16, r: 0.3 }],
    ['vn', 0.6, seq(108, TUNE, 132), { a: 0.08, r: 0.22 }],
    ['vn', 0.34, seq(108, OVER, 132), { on: [0, 2], a: 0.3, r: 0.5 }],
    ['vns', 0.34, seq(108, each(TUNE_CH, bow), 132)],
    ['vc', 0.42, seq(108, each(TUNE_CH, low), 132), { a: 0.12, r: 0.25 }],
    /* and the other thing */
    ['vc', 0.52, seq(180, UNDER, UNDER, 60), { solo: true, a: 0.12, r: 0.3 }],
    ['vn', 0.24, seq(204, each(UNDER_CH, ([, , b, c]) => `${b}+${c}:3`), 60), { a: 0.5, r: 0.8 }],
    ['vn', 0.4, seq(228, ANSWER, 36), { on: [0, 2], solo: true, a: 0.1, r: 0.3 }],
    ['vc', 0.4, seq(228, ANSWER.replace(/([a-g]#?)(\d)/g, (m, n, o) => n + (o - 1)).replace(/\| c4:1 a4:1.5 g4:.5/, '| c4:1 e4:1.5 d4:.5'), 36), { on: [1], solo: true, a: 0.12, r: 0.3 }],
  ],
};

// 50, three in a bar: the same tune an octave down and over E minor, whose last bar is never quite the end. A harpsichord
// that rolls a chord and waits. The cello's strain in the middle; the four notes once more, high and alone; six bars of nothing.
// 44 bars, 2:38, twice before it is the same
const N_ASK = 'g3:1 e4:1.5 d4:.5 | b3:1.5 c4:.5 d4:1 | c4:1 a4:1.5 g4:.5 | f#4:2 d#4:1 | e4:1 g4:1 e4:1 | d4:1.5 b3:.5 g3:1 | b3:1 a3:.5 g3:.5 a3:1 | b3:2.5 -:.5';
const N_ANSWER = 'g3:1 e4:1.5 d4:.5 | b3:1.5 c4:.5 d4:1 | c4:1 a4:1.5 g4:.5 | f#4:1 e4:.5 f#4:.5 d#4:1 | g4:1.5 f#4:.5 e4:1 | d4:1 b3:1 g3:1 | a3:1 c4:.5 b3:.5 a3:1 | g3:2.5 -:.5';
const N_CH1 = [EM, G, AM, B7, C, GB, AM, B7], N_CH2 = [EM, G, AM, B7, C, GB, AM, EM], roll = ([b, m, n, o]) => `${b}:.25 ${m}:.25 ${n}:.25 ${o}:2.25`;
const night = {
  name: 'The capital after dark', where: 'The same city by night: the day’s tune, slower and lower, a few players and a good deal of quiet.', key: 'E minor', bpm: 50, bar: 3, gain: 1.3, beats: 132, cycle: 2, coast: true, marks: [0, 36, 72],
  staves: [
    ['hc', 0.5, seq(each([EM, EM], roll), each(N_CH1, roll), 6, each([EM], roll), 3, each(N_CH2, roll), 12, each(UNDER_CH, roll), 6, 6, 18)],
    ['vn', 0.44, seq(6, N_ASK, 12, N_ANSWER, 66), { on: [0], solo: true, a: 0.16, r: 0.5 }],
    ['hc', 0.7, seq(6, N_ASK, 12, N_ANSWER, 66), { on: [1] }],
    ['vc', 0.22, seq(6, each(N_CH1, ([b]) => `${b}:3`), 12, each(N_CH2, ([b]) => `${b}:3`), 66), { a: 0.7, r: 1.1 }],
    ['vc', 0.44, seq(78, UNDER, 30), { solo: true, a: 0.18, r: 0.6 }],
    ['vn', 0.24, seq(108, 'g4:1 e5:1.5 d5:.5 b4:3', 18), { solo: true, a: 0.4, r: 1.6 }],
  ],
};

// ───────────── the old port ─────────────
// One squeezebox and nobody else: a tune in the right hand, a bass and two chords a bar in the left. It is tired. The first time round it
// loses the tune in the third bar, stops, tries the end of what it had, tries two notes, and has it, and is a while getting over
// its luck; the second time it goes round and round one bar until it lets go of it altogether, and the left hand goes on alone. 54 bars
// at 92, 1:46, the last seven or eleven of nothing
const P1 = 'g4:1 e5:1.5 d5:.5 | b4:2 d5:1', P2 = 'c5:1 b4:.5 a4:.5 g4:1 | a4:3', P3 = 'g4:1 e5:1.5 d5:.5 | b4:1 g4:1 b4:1', P4 = 'a4:1 f#4:1 a4:1 | g4:3';
const Q1 = 'd5:1 g5:1.5 f#5:.5 | e5:2 d5:1 | c5:1 e5:1 d5:.5 c5:.5 | b4:3', Q2 = 'a4:1 c5:1.5 b4:.5', Q3 = 'a4:1 g4:1 e4:1 | d4:1 f#4:1 a4:1 | g4:3';
/* a tired hand: each note after the first of its bar a little early or late, by the same little every time it is played; the bar keeps its length */
function tired(words, seed = 5) {
  let s = seed; const slip = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.35) * 0.17, out = []; let was = null;
  for (const w of words.split(/\s+/)) { if (w === '|') { was = null; continue; } const [n, l] = w.split(':'); const e = [n, +l]; if (was && was[1] > 0.4 && e[1] > 0.4) { const d = slip(); was[1] += d; e[1] -= d; } out.push(e); was = e; }
  return out.map(([n, l]) => `${n}:${+l.toFixed(4)}`).join(' ');
}
const hand = { G: ['g2', 'b3+d4'], C: ['c3', 'c4+e4'], D: ['d3', 'a3+c4'], A: ['a2', 'c4+e4'] }, lh = (s) => s.split('').map((k) => { const [b, c] = hand[k]; return `${b}:.8 -:.2 ${c}':.55 -:.45 ${c}':.5 -:.5`; }).join(' ');
const port = {
  name: 'The old port', where: 'In the poor port down the coast. One squeezebox that keeps losing its place and finding it.', key: 'G', bpm: 92, bar: 3, gain: 1.2, beats: 162, cycle: 2, coast: true, marks: [0, 66],
  staves: [
    ['sq', 0.58, seq(6, tired(P1), 'c5:1 b4:.5 a4:.5 b4:.8 -:.2', 3, 'c5:1.1 b4:.6 a4:.3 -:1', '-:1.2 a4:1.1 b4:.7', tired(P2, 9), tired(P3, 7), tired(P4, 3), tired(Q1, 21), tired(Q2, 4), tired(Q3, 8), tired(P1, 33), tired(P2, 12), tired(P3, 17), tired(P4, 6),
      tired(Q1, 14), 'a4:1 c5:1.1 -:.9', 'a4:.9 c5:1 -:1.1', 6, 'a4:1.1 c5:1.6 b4:.3', tired(Q3, 2), 'g4:1.1 e5:1.7 d5:.2 | b4:3', 3, 'g4:4.5 -:1.5', 21), { on: [0] }],
    ['sq', 0.42, seq(lh('GGGG'), "c3:.8 -:.2 c4+e4':.55 -:.45 c4+e4':.5 -:.5", "c3:.8 -:.2 c4+e4':.55 -:1.45", 6, lh('CDGGDG'), lh('GCCGACDG'), lh('GGCDGGDG'), lh('GCCG'), "a2:.8 -:.2 c4+e4':.55 -:.45 c4+e4':.5 -:.5", "a2:.8 -:.2 c4+e4':.55 -:1.45", 6, lh('ACDG'), lh('GG'), 3, 'g2+b3+d4:4.5 -:1.5', 21), { on: [0] }],
    ['sq', 0.58, seq(6, tired(P1, 41), tired(P2, 5), tired(P3, 23), tired(P4, 19), tired(P1, 2), tired(P2, 31), 'g4:1 e5:1.5 d5:.5 b4:1 g4:1 b4:1 | b4:1 g4:1 b4:1.1 | b4:.9 g4:1 b4:.6 -:.4 | b4:1 g4:.7 -:1.3', 3, 'b4:1.1 g4:1 b4:.9', tired(P4, 13), tired(Q1, 27), tired(Q2, 29), tired(Q3, 37), 12, tired(Q2, 15), tired(Q3, 10),
      'g4:1.2 e5:1.8 -:1 d5:1 b4:4 -:3', 33), { on: [1] }],
    ['sq', 0.42, seq(lh('GG'), lh('GGCDGGDG'), lh('GGCDGGGG'), "g2:.8 -:2.2", 3, lh('GDG'), lh('GCCGACDG'), lh('GGGG'), lh('ACDG'), 'g2+b3+d4:4', 5, 'g2+b3:3', 33), { on: [1] }],
  ],
};

// ───────────── the lip ─────────────
// Almost nothing, so that the view does the work: one held note at a time, high on one violin or low on one cello, and a harp that says the four notes, seconds
// apart, and a few more. 46, 128 beats, 2:47
const lip = {
  name: 'Where the country opens', where: 'At the top of the great cliff, with the whole coast below. A held note and a few plucked ones.', key: 'G', bpm: 46, bar: 4, gain: 1.4, beats: 128, cycle: 1, coast: true, marks: [0, 48, 80],
  staves: [
    ['vn', 0.24, seq(4, 'd5:36', 8, 'e5:20 d5:12', 24, 'd5:20', 4), { solo: true, a: 2.2, r: 3 }],
    ['vc', 0.26, seq(24, 'g2:20', 4, 'c3:16 e2:12 g2:24', 28), { solo: true, a: 2, r: 3 }],
    ['hp', 0.62, seq(8, 'g3:2 e4:3 d4:1 b3:6', 4, 'g4:1 d4:7 c4:2 a4:3 g4:1 e4:6 d5:4 g3:2 e4:3 d4:5', 6, 'c3:1 g3:1 e4:6 e3:1 b3:1 g4:6 g3:2 e4:3 d4:1 b3:10', 4, 'd4:1 g4:1 b4:1 d5:9', 16)],
  ],
};

export const COASTS = { 'coast-day': day, 'coast-night': night, 'coast-port': port, 'coast-lip': lip };
/* the region's figure, as MIDI notes: G4 E5 D5 B4 */
export const FIGURE = [67, 76, 74, 71];

/* what is wrong with the scores as written, if anything (as wood-scores.js asks of its own) */
export function faults() {
  const bad = [], RANGE = { vn: [55, 88], vns: [55, 84], vc: [34, 68], hc: [36, 84], sq: [43, 84], hp: [38, 84] };
  for (const [id, P] of Object.entries(COASTS)) {
    if (P.beats % P.bar) bad.push(`${id}: ${P.beats} beats is not a whole number of bars`);
    for (const m of P.marks) if (m % P.bar || m >= P.beats) bad.push(`${id}: the mark at ${m} is not a bar line of it`);
    let figure = false;
    P.staves.forEach(([ins, , words, o], i) => {
      let p; try { p = parse(words); } catch (e) { bad.push(`${id} ${ins} (stave ${i}): ${e.message}`); return; }
      if (!RANGE[ins]) { bad.push(`${id}: no instrument called ${ins}`); return; }
      if (Math.abs(p.beats - P.beats) > 1e-3) bad.push(`${id} ${ins} (stave ${i}): ${p.beats} beats in a piece of ${P.beats}`);
      if (o && o.on && o.on.some((l) => l >= P.cycle)) bad.push(`${id} ${ins} (stave ${i}): a time round the piece does not have`);
      for (const [at, midis] of p.rows) for (const m of midis) if (m < RANGE[ins][0] || m > RANGE[ins][1]) bad.push(`${id} ${ins} (stave ${i}): ${m} at beat ${at} is out of its reach`);
      const line = p.rows.filter((r) => r[1].length === 1).map((r) => r[1][0]);
      for (let k = 0; k + 4 <= line.length; k++) if (FIGURE.every((n, j) => line[k + j] - line[k] === n - FIGURE[0])) figure = true;
    });
    if (!figure) bad.push(`${id}: the coast’s figure (G E D B) is nowhere in it`);
  }
  return bad;
}
