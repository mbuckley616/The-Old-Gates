// Hearthwick's music as it is written (Session 3523): the road town of the Deepwood, which until now had the road's
// walking tune playing through it as through any stretch of road. Written by hand, for this game, and taken from
// nothing; in wood-scores.js's form (a stave is words, a `|` is a bar line and is not read), played by the same
// conductor (core/wood.js) on the same orchestra, with two players that came with these pieces: one fiddle and a
// small drum (sounds/orchestra/CREDITS.md).
//
// WHAT MAKES IT THE ROAD'S KIN AND NOT ASHENMOOR'S. The road's piece is in G with the F natural, which is the seven
// notes of C with the home moved to G: it leans on a C it never reaches, and that is what is homesick in it. The
// town is in C. Its tune begins with the region's four notes exactly as the road's does (A, up to D, down to C,
// down to G), over a C in the bass this time, and where the road's tune wanders on, the town's turns up through E
// and comes down on C: the road's question, answered. Four in a bar like the road, where Ashenmoor (audio.js,
// tickVillage) is a 6/8 lilt on a harp and a whistle made as it goes; a fiddle and reeds and a drum here, a band
// that plays for travellers, where the vale's village has one whistle player and no drum.
//
// One tune, four ways of hearing it:
//   wick-day    the street by day: the band. 96, the drum on every beat, short cellos walking under it.
//   wick-eve    the street at dusk and in the evening: the same tune at 72, three players, heard from outside (the
//               conductor dulls it, `tone`), with cellos held under it that are the evening and not the players.
//   wick-inn    inside the inn: the same three players at the same moment of the same tune (`twin`: walking in at
//               the door, the tune does not start again, it comes nearer), close and dry in the room (`room`).
//   wick-late   late at night: nearly nothing. The four notes on a harp, slow, once; a long gap; one low string.

import { parse } from './battle-scores.js';

const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midiOf = (w) => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(w); return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const nameOf = (n) => ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'][((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
const tr = (words, semis) => words.split(/\s+/).map((w) => w.replace(/[a-g][#b]?-?\d/g, (p) => nameOf(midiOf(p) + semis))).join(' ');
const seq = (...parts) => parts.map((p) => (typeof p === 'number' ? `-:${p}` : p)).join(' ');
const bars = (order, table) => order.split(/\s+/).filter((w) => w && w !== '|').map((c) => table[c]).join(' ');

// The tune. A, eight bars: the region's figure, the turn up through E, a bar on F, a half close on G; the figure
// again, a bar that leans on A minor, and home (F, G, C). B, eight bars, the answer: it starts on F, the note the
// road never rested on, and climbs to the top G twice before it comes home.
const A = 'a4:1 d5:1.5 c5:.5 g4:1 | e4:.5 g4:.5 c5:1 e5:1 d5:.5 c5:.5 | a4:.5 c5:.5 f5:1 e5:.5 d5:.5 c5:1 | d5:1 b4:.5 g4:.5 d5:2 | a4:1 d5:1.5 c5:.5 g4:1 | e5:.5 d5:.5 c5:1 a4:1 c5:1 | f5:1 e5:.5 d5:.5 b4:1 d5:1 | c5:3 -:1';
const B = 'c5:1 a4:.5 c5:.5 f5:2 | e5:1 c5:.5 e5:.5 g5:2 | f5:.5 e5:.5 d5:.5 c5:.5 a4:1 c5:1 | b4:1 d5:1 g4:2 | c5:1 a4:.5 c5:.5 f5:2 | e5:.5 f5:.5 g5:1 e5:1 c5:1 | d5:1 f5:.5 e5:.5 d5:1 b4:1 | c5:2 g4:1 -:1';
const UNDER = 'e4:4 g4:4 a4:4 b4:4 e4:4 e4:4 a4:2 g4:2 e4:4';   /* a second voice in long notes, a third or a sixth under the tune */
/* the chords, a bar each: the tune, the tune, the answer, the tune, and four bars of the harp alone */
const ORDER = 'C C F G C Am FG C | C C F G C Am FG C | F C F G F C DmG C | C C F G C Am FG C | C F C G';
const LINK = { C: 'c3:.5 g3:.5 c4:.5 e4:.5 g4:2', F: 'f2:.5 c3:.5 f3:.5 a3:.5 c4:2', G: 'g2:.5 d3:.5 g3:.5 b3:.5 d4:2' };

// ───────────── 1. the street by day ─────────────
// C, four in a bar, 96. Short cellos walk (the root, then the fifth), the harp answers on the second and fourth
// beats, a small drum keeps all four (a stroke, two light ones, a stroke, two light ones). The fiddle has the tune;
// the second time a clarinet holds long notes under it; a clarinet has the answer over a bassoon; the last time a
// flute doubles the fiddle an octave up and cellos are held under everything; then four bars of the harp alone, the
// drum silent, which is the band taking breath. 36 bars, 90 seconds; three times round before it is the same (an
// oboe, then a clarinet, opens it instead of the fiddle): four and a half minutes.
const WALK = { C: 'c3:2 g2:2', F: 'f2:2 c3:2', G: 'g2:2 d3:2', Am: 'a2:2 e3:2', FG: 'f2:2 g2:2', DmG: 'd3:2 g2:2' };
const OFF = { C: '-:1 e4+g4:1 -:1 e4+g4:1', F: '-:1 f4+a4:1 -:1 f4+a4:1', G: '-:1 b3+d4:1 -:1 b3+d4:1', Am: '-:1 c4+e4:1 -:1 c4+e4:1', FG: '-:1 f4+a4:1 -:1 d4+g4:1', DmG: '-:1 d4+f4:1 -:1 d4+g4:1' };
const BODY = ORDER.split('|').slice(0, 4).join(' '), TAIL = ORDER.split('|')[4];
const DRUM = "d3!:1 d3':.5 d3':.5 d3:1 d3':.5 d3':.5";
const PAD = 'c3+g3:8 f2+c3:4 g2+d3:4 c3+g3:4 a2+e3:4 f2+c3:2 g2+d3:2 c3+g3:4';
const day = {
  name: 'Hearthwick: the street by day', where: 'In the road town by day. A fiddle, reeds and a small drum: the road’s tune, arrived.', key: 'C', bpm: 96, bar: 4, gain: 0.93, beats: 144, cycle: 3, marks: [0, 32, 64, 96], town: true,
  staves: [
    ['vcs', 0.5, seq(bars(BODY, WALK), 'c3:4 f2:4 c3:4 g2:4')],
    ['harp', 0.5, seq(bars(BODY, OFF), bars(TAIL, LINK))],
    ['tab', 0.42, seq(Array(32).fill(DRUM).join(' '), 16)],
    ['bn', 0.4, seq(64, 'f2:4 c3:4 f2:4 g2:4 f2:4 c3:4 d3:2 g2:2 c3:4', 48), { a: 0.12 }],
    ['vc', 0.3, seq(96, PAD, 'c3+g3:4 f2+c3:4 c3+g3:4 g2+d3:4'), { a: 0.4, r: 0.8 }],
    /* the tune: who opens it changes each time round */
    ['fid', 0.62, seq(A, A, 32, A, 16), { on: [0] }],
    ['cl', 0.4, seq(32, UNDER, 80), { on: [0, 1], a: 0.12 }],
    ['cl', 0.52, seq(64, B, 48), { on: [0] }],
    ['fl', 0.38, seq(96, tr(A, 12), 16), { on: [0, 2] }],
    ['ob', 0.5, seq(A, 112), { on: [1] }],
    ['fid', 0.62, seq(32, A, 32, A, 16), { on: [1] }],
    ['fl', 0.46, seq(64, B, 48), { on: [1] }],
    ['cl', 0.4, seq(96, UNDER, 16), { on: [1, 2], a: 0.12 }],
    ['cl', 0.55, seq(tr(A, -12), 112), { on: [2] }],
    ['fid', 0.62, seq(32, A, 32, A, 16), { on: [2] }],
    ['ob', 0.5, seq(64, B, 48), { on: [2] }],
  ],
};

// ───────────── 2 and 3. the evening, from the street and from inside ─────────────
// The same tune at 72, and three players: a fiddle, a harp, and a clarinet for a pipe. The harp no longer answers
// the beat, it spreads each chord slowly from the bass up. The fiddle plays the tune once alone; the second time the
// pipe holds long notes under it; the pipe takes the answer an octave down, where it is breathy, and the fiddle
// rests; the last time both, and a drum touched on the first and third beats, hardly there. Then the harp alone.
// From the street it is dulled and smaller and cellos are held under it. Inside it is only the three.
const SPREAD = { C: 'c3:1 g3:1 e4:1 g3:1', F: 'f2:1 c3:1 a3:1 c3:1', G: 'g2:1 d3:1 b3:1 d3:1', Am: 'a2:1 e3:1 c4:1 e3:1', FG: 'f2:1 a3:1 g2:1 b3:1', DmG: 'd3:1 f3:1 g2:1 b3:1' };
const TRIO = [
  ['harp', 0.55, seq(bars(BODY, SPREAD), bars(TAIL, LINK))],
  ['fid', 0.55, seq(A, A, 32, A, 16), { a: 0.07, r: 0.22 }],
  ['cl', 0.4, seq(32, UNDER, tr(B, -12), UNDER, 16), { a: 0.14 }],
  ['tab', 0.22, seq(96, Array(8).fill('d3:2 d3:2').join(' '), 16)],
];
const eve = {
  name: 'Hearthwick: the street at evening', where: 'In the town from dusk until late. The same tune, slower, three players, as you would hear it from the inn’s door.', key: 'C', bpm: 72, bar: 4, gain: 1, beats: 144, cycle: 1, marks: [0, 32, 64, 96], town: true, tone: 1700, twin: 'wick-inn',
  staves: [...TRIO, ['vc', 0.34, seq(PAD, PAD, 'f2+c3:4 c3+g3:4 f2+c3:4 g2+d3:4 f2+c3:4 c3+g3:4 d3+a3:2 g2+d3:2 c3+g3:4', PAD, 'c3+g3:8 c3+g3:4 g2+d3:4'), { a: 0.8, r: 1.2 }]],
};
const inn = {
  name: 'Hearthwick: inside the inn', where: 'In the inn’s common room and its bedroom. The evening’s tune from three players in the corner: a fiddle, a harp and a pipe.', key: 'C', bpm: 72, bar: 4, gain: 1.15, beats: 144, cycle: 1, marks: [0, 32, 64, 96], town: true, room: true, twin: 'wick-eve',
  staves: TRIO,
};

// ───────────── 4. late at night ─────────────
// 50, sixteen bars, 77 seconds, and fourteen of the bars have almost nothing in them. The harp plays the four notes
// low and slow and lets them ring. Cellos come in under the ringing on a bare C and G and go. Much later, one low
// harp note. The second time round it is a fiddle, very soft, that is still up: three falling notes, E, D, C.
const late = {
  name: 'Hearthwick: late at night', where: 'In the town late at night, indoors or out. Nearly nothing: four notes on a harp, a long gap, one low string.', key: 'C', bpm: 50, bar: 4, gain: 1, beats: 64, cycle: 2, marks: [0], town: true,
  staves: [
    ['harp', 0.5, seq('a3:2 d4:3 c4:1 g3:2', 56), { on: [0] }],
    ['fid', 0.3, seq('e4:4 d4:4 c4:6', 50), { on: [1], a: 0.5, r: 1.2 }],
    ['vc', 0.3, seq(12, 'c3+g3:12', 40), { a: 2, r: 2.5 }],
    ['harp', 0.42, seq(40, 'c3:4', 20)],
  ],
};

export const TOWNS = { 'wick-day': day, 'wick-eve': eve, 'wick-inn': inn, 'wick-late': late };
export const TOWN_KEYS = Object.keys(TOWNS);

/* what is wrong with the scores as written, if anything (as wood-scores.js asks of its own): a stave that is not its
   piece's length, a note out of an instrument's reach, twins that could not keep one clock, no figure */
export function faults() {
  const bad = [], RANGE = { vn: [52, 88], vc: [33, 68], vcs: [33, 67], harp: [36, 84], fl: [59, 91], ob: [58, 84], cl: [50, 84], bn: [36, 67], fid: [55, 88], tab: [0, 127] }, FIGURE = [69, 74, 72, 67];
  for (const [id, P] of Object.entries(TOWNS)) {
    if (P.beats % P.bar) bad.push(`${id}: ${P.beats} beats is not a whole number of bars`);
    for (const m of P.marks) if (m % P.bar || m >= P.beats) bad.push(`${id}: the mark at ${m} is not a bar line of it`);
    if (P.twin) { const T = TOWNS[P.twin]; if (!T || T.bpm !== P.bpm || T.beats !== P.beats || T.twin !== id) bad.push(`${id}: its twin ${P.twin} does not keep its clock`); }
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
