// The battle music as it is written (Session 3450): five pieces, each a few parts, each part a handful of staves.
// Written here by hand, for this game, and taken from nothing: Michael's note (23 Dec 2026) names a tone and a kind of
// orchestra, "Lord Of the Rings / Elder Scrolls inspired symphonic music", and no tune of anyone's is in these.
//
// What they share with the rest of the game's music, so that all of it is one game's. The open air's music (audio.js,
// tickVale) is in D, Dorian, and its first figure climbs a fifth, a fourth and a step: D A D' E'. That climb is the
// horn's tune in the high battle and the violins' in the skirmish, both in D; the duel is the same notes with A for
// their home, and its line makes the climb from A; the great beast and the dungeon's keeper are in D with the E
// flattened, which is the rub the gate's own music is made of (tickGate: "a drone on D with E♭ rubbing against it"),
// and the keeper's tune is the climb turned over: D' A G F, falling. The keeper's bell is the gate's bell.
//
// A stave is [instrument, how hard (0 to 1), its notes, { lap, a, r, solo }]. Notes are words: a pitch (c4 is middle
// C; `eb3`, `f#4`; several at once joined by +) or `-` for a rest, then `!` for an accent or `'` for a soft one, then
// `:` and how many beats it lasts, which holds for the words after it until another is given. A bar line is not
// written. `lap: n` is a stave that waits for the body's n-th time round, so that a piece can grow. The instruments
// are orchestra.js's. A part's `beats` is its length; a stave that stops short rests to the end.
//
// A piece: `bpm` beats a minute, `bar` beats to a bar, `cut` how often (in beats) it may break off for its ending,
// then `intro` (played once), `body` (played round and round), `lift` (staves laid over the body while the fight is
// nearly won or nearly lost) and `end` (played once when the fight is over, from the next `cut`).

const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const WORD = /^((?:[a-g][#b]?-?\d)(?:\+[a-g][#b]?-?\d)*|-)([!']*)(?::(\d*\.?\d+))?$/;
const midiOf = (w) => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(w); return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const nameOf = (n) => ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'][((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);

/* a stave's words as rows of [beat it begins on, MIDI notes, beats it lasts, accent]; and how long the stave is */
export function parse(words) {
  const rows = []; let at = 0, len = 1;
  for (const w of words.split(/\s+/)) {
    if (!w || w === '|') continue;
    const m = WORD.exec(w); if (!m) throw new Error('a word of music that cannot be read: ' + w);
    if (m[3]) len = parseFloat(m[3]);
    if (m[1] !== '-') rows.push([at, m[1].split('+').map(midiOf), len, m[2].includes('!') ? 1.3 : m[2].includes("'") ? 0.7 : 1]);
    at += len;
  }
  return { rows, beats: at };
}
/* the same words moved up or down by semitones, and said over */
const tr = (words, semis) => words.split(/\s+/).map((w) => w.replace(/[a-g][#b]?-?\d/g, (p) => nameOf(midiOf(p) + semis))).join(' ');
const rep = (words, n) => Array(n).fill(words).join(' ');
const by = (list, fn) => list.map(fn).join(' ');

// ───────────── 1. the skirmish: wolves, outlaws, a pack on the road ─────────────
// D Dorian, four in a bar, quick. Cellos throw the bow in threes and twos, the violins have the vale's climb, short;
// the second half hands the line to the horns, held. Light: one drum on the bar, kettledrums only from the fifth bar.
const SK = 'd2!:.5 a2 d3 d2! a2 d3 d2! a2', SKT = "d3!:1.5 d3':1.5 a2:1";
const SK_A = [0, 0, -2, 5, 0, 0, -2, 7], SK_B = [3, -2, 5, 0, 3, -2, 7, 7];
const SK_T1 = 'd5:.5 -:.5 a4:.5 d5:.5 e5:1 d5:.5 a4:.5';
const skirmish = {
  name: 'Skirmish', where: 'An ordinary fight in the open: wolves, boars, outlaws on the road.', key: 'D Dorian', bpm: 144, bar: 4, cut: 2,
  intro: { beats: 8, staves: [
    ['vcs', 0.7, rep(SK, 2)], ['bd', 0.6, 'd1!:4 d1:4'], ['tp', 0.5, '-:6 a2:.5 a2 d3! d3!'],
  ] },
  body: { beats: 64, staves: [
    ['vcs', 0.72, by([...SK_A, ...SK_B], (s) => tr(SK, s))],
    ['vns', 0.8, `${SK_T1} c5:.5 d5 a4:1 -:2 e5:.5 -:.5 c5:.5 e5:.5 g5:1 e5:.5 c5:.5 b4:.5 d5 g4:1 -:2 ${SK_T1} c5:.5 d5 f5:1 e5:.5 d5 a4:1 g5:.5 e5 c5 e5 d5:1 c5 b4:.5 c5 a4:1 e4:.5 a4 b4 c5
      -:1.5 a4+c5:.5 -:1.5 a4+c5:.5 -:1.5 g4+c5:.5 -:1.5 g4+c5:.5 -:1.5 g4+b4:.5 -:1.5 g4+b4:.5 -:1.5 f4+a4:.5 -:1.5 f4+a4:.5 -:1.5 a4+c5:.5 -:1.5 a4+c5:.5 -:1.5 g4+c5:.5 -:1.5 g4+c5:.5 -:1.5 e4+a4:.5 -:1.5 e4+a4:.5 -:1.5 e4+a4:.5 e4 a4 b4 c5`],
    ['hn', 0.75, '-:32 f3:2 a3:1 c4 c4:1.5 b3:.5 g3:2 g3:2 b3:1 d4 d4:3 -:1 f3:2 a3:1 c4 e4:1.5 d4:.5 c4:2 c4:2 b3:1 a3 a3:2 e3:1 a3'],
    ['vc', 0.5, 'd3:8 c3:4 g2 d3:8 c3:4 a2 f2 c3 g2 d3 f2 c3 a2:8'],
    ['bd', 0.55, rep('d1:4', 16)],
    ['tp', 0.55, '-:16 ' + by([0, 0, -2, -5, -9, -2, -7, 0, -9, -2, -5, -5], (s) => tr(SKT, s))],
  ] },
  lift: [
    ['vn', 0.7, 'a5:8 g5:4 g5 a5:8 g5:4 e5 a5 g5 g5 f5 a5 g5 e5:8'],
    ['hn', 0.8, 'd4:1 a3:.5 d4 e4:1 d4:.5 a3 c4 d4 a3:3 e4:1 c4:.5 e4 e4:1 e4:.5 c4 b3 d4 g3:3 d4:1 a3:.5 d4 e4:1 d4:.5 a3 c4 d4 f4:1 e4:.5 d4 a3:1 e4:.5 e4 c4 e4 d4:1 c4 b3:.5 c4 a3:3'],
    ['bd', 0.5, rep('-:2 d1:2', 16)],
  ],
  end: { beats: 7, staves: [
    ['vcs', 0.85, 'a2+e3!:1 -:.5 c3+g3:.5 d2+a2+d3!:1'], ['vns', 0.85, 'e4+a4+c5!:1 -:.5 e4+g4+c5:.5 d4+a4+d5!:1'],
    ['vc', 0.6, '-:2 d2+a2:4'], ['vn', 0.5, '-:2 d4+a4:4'], ['hn', 0.6, '-:2 d3+a3:4'], ['tp', 0.7, 'a2!:1 -:.5 a2:.5 d3!:1'], ['bd', 0.7, 'd1:2 d1!:1'],
  ] },
};

// ───────────── 2. the great beast: a bear, a troll, the thing that hunts by night ─────────────
// D with the E flattened, slow. A drum that walks, cellos creeping by half-steps under it, trombones in long
// notes, and from the second time round the horns' two calls (a fall of three whole tones; a sigh) and a thin cold
// pair of notes high in the violins, which is the gate's own. Dread, not a fanfare.
const BE_A = 'd2:.5 d2 eb2 d2 d2 d2 f2 eb2', BE_B = 'd2:.5 d2 eb2 d2 d2 d2 c2 eb2', BE_C = 'd2:.5 d2 eb2 d2 f2 eb2 d2 c2';
const beast = {
  name: 'The Great Beast', where: 'One great creature in the wild: the bear, the troll, the night hunter, a gargoyle, a chest with teeth.', key: 'D Phrygian', bpm: 76, bar: 4, cut: 2,
  intro: { beats: 4, staves: [['bd', 0.85, 'd1!:4'], ['tb', 0.75, 'd3+a2:4'], ['vc', 0.7, 'd2:4'], ['roll', 0.6, 'd3:4']] },
  body: { beats: 32, staves: [
    ['bd', 0.85, rep("d1!:1.5 d1':1.5 d1!:.5 d1':.5", 8)],
    ['tp', 0.6, rep('d2!:1.5 -:1.5 d2:.5 d2', 8)],
    ['vcs', 0.55, [BE_A, BE_B, BE_A, BE_B, BE_A, BE_B, BE_A, BE_C].join(' ')],
    ['tb', 0.8, 'd3:6 eb3:2 d3:4 c3:2 bb2 a2:6 bb2:2 c3 eb3 d3:4'],
    ['vc', 0.7, 'd2:6 eb2:2 d2:4 c2:2 bb1 a1:6 bb1:2 c2 eb2 d2:4'],
    ['hn', 0.7, '-:6 a3:1 eb3 -:14 bb3:1 a3 d3+a3:6', { lap: 1 }],
    ['vn', 0.4, '-:16 d5+eb5:8 c5+d5:4 d5+eb5', { lap: 1 }],
  ] },
  lift: [
    ['tp', 0.6, rep('d2!:.5 d2 d2 a2! d2 d2 a2! d2', 8)],
    ['hn', 0.85, 'd3:2 f3 ab3 a3 bb3:4 a3 d3:2 f3 ab3 a3 c4 bb3 a3:4'],
    ['vn', 0.55, 'd6:16 eb6:8 d6'],
  ],
  end: { beats: 8, staves: [
    ['tb', 0.8, 'eb3+bb2:2 d3+a2:5'], ['hn', 0.7, 'g3+bb3:2 d3+a3:5'], ['vc', 0.75, 'eb2:2 d2:5'], ['roll', 0.6, 'd3:2'], ['tp', 0.8, '-:2 d2!:1'], ['bd', 0.9, '-:2 d1!:1'],
  ] },
};

// ───────────── 3. the duel: one skilled enemy, alone ─────────────
// The same notes as the vale's with A for their home, three in a bar. A harp keeps the pulse over a bass that steps
// down (A, G, F, E), and one line of violins, a single desk, moves over it: spare. The second time over the bass
// the line makes the vale's climb from A. The E's bar has its G sharpened, which is the one hard edge in it.
const DU_H = 'a2!:1 e3 e3 a2! e3 a3', DU_S = 'a2!:.5 a2 e3 a2 e3 a3', DU_G = [0, -2, -4, -5];
const duel = {
  name: 'The Duel', where: 'The Duelist on the road: one skilled enemy and nobody else.', key: 'A minor', bpm: 126, bar: 3, cut: 3, gain: 1.5,
  intro: { beats: 6, staves: [['harp', 0.75, DU_H], ['vc', 0.35, 'a2:6', { solo: true }]] },
  /* the bow (Session 3650): the same bass at a quarter of the pace, no pulse at all, a harp note let ring and the violin
     on one long note that leans on the E and does not come home. It goes round until the bow is over */
  held: { beats: 24, staves: [
    ['vc', 0.5, 'a2:12 g2:6 e2', { solo: true }], ['vcs', 0.3, 'a2+e3:12 g2+d3:6 e2+b2'],
    ['harp', 0.6, 'a2:6 e3:3 a3 g2:6 e2:3 g#3'], ['vn', 0.36, '-:6 e5:6 d5:6 b4', { solo: true, a: 0.5 }],
  ] },
  body: { beats: 48, staves: [
    ['harp', 0.75, rep(by(DU_G, (s) => tr(DU_H, s)), 2)],
    ['vcs', 0.5, rep('a2:3 a2 g2 g2 f2 f2 e2 e2', 2)],
    ['vc', 0.4, rep('a2:6 g2 f2 e2', 2), { solo: true }],
    ['vn', 0.62, 'e5:3 e5:1 d5 c5 d5:3 d5:1 c5 b4 c5:2 a4:1 c5:2 d5:1 b4:3 g#4:2 b4:1 a4:.5 e5 a5:2 b5:1 a5 e5 g5:2 d5:1 g5 f5 e5 f5:2 e5:1 d5 c5 a4 b4:3 e5:2 g#4:1', { solo: true, a: 0.14 }],
    ['tp', 0.35, rep('a2:6 g2 f2 e2', 2)],
  ] },
  lift: [
    ['vcs', 0.6, rep(by(DU_G, (s) => rep(tr(DU_S, s), 2)), 2)],
    ['tp', 0.55, rep(by(DU_G, (s) => rep(tr('a2!:2 e3:1', s), 2)), 2)],
    ['hn', 0.5, rep('e3:6 d3 c3 b2', 2)],
  ],
  end: { beats: 7, staves: [
    ['vcs', 0.8, 'e2+b2!:1 -:1 e3:.5 g#3 a2+e3!:1'], ['vn', 0.6, 'g#4:1.5 -:.5 b4:1 a4:3', { solo: true }], ['harp', 0.8, 'e2:1 -:2 a2:.25 e3 a3 c4 e4:1'],
    ['vc', 0.5, 'e2:2 -:1 a2+e3:3'], ['tp', 0.6, '-:3 a2!:1'],
  ] },
};

// ───────────── 4. the high battle: a gate's hall, many at once ─────────────
// D minor, a beat here an eighth and twelve to the bar: a gallop in the cellos, and over it the horns have the tune,
// which is the vale's climb made broad (D, A, D, E), answered from the flat sixth and the seventh. The violins hold
// over its first four bars and then take it up an octave above the horns. Its second half turns to F: the voices
// come in, and it climbs home. Its ending is the one major chord in the five.
const HB = 'd2!:2 d2:1 d2!:2 d2:1 d2!:2 d2:1 d2!:1 a2 d3', HBT = "d3!:3 d3':3 d3!:3 a2:1 a2 d3";
const HB_CH = [0, 0, -4, -2, 0, 0, -4, -5, 3, -2, 0, -4, 3, -2];
const HB_MIN = 'd4:1 f4 a4 d5 a4 f4', HB_MAJ = 'c4:1 e4 g4 c5 g4 e4';
const battle = {
  name: 'The High Battle', where: 'A fight inside a gate, or four enemies or more at once anywhere.', key: 'D minor, ending in D major', bpm: 330, bar: 12, cut: 6,
  intro: { beats: 24, staves: [
    ['hn', 0.8, 'd3:6 a3 d4:12'], ['roll', 0.7, 'd3:12'], ['vc', 0.6, 'd2:24'], ['vcs', 0.7, '-:12 ' + HB], ['tp', 0.6, '-:12 ' + HBT], ['bd', 0.75, 'd1!:12 d1!:6 d1'],
  ] },
  body: { beats: 192, staves: [
    ['vcs', 0.7, by(HB_CH, (s) => tr(HB, s)) + ' bb1!:2 bb1:1 bb1!:2 bb1:1 c2!:2 c2:1 c2!:1 g2 c3 ' + HB],
    ['hn', 0.85, 'd3:6 a3 d4:9 e4:3 d4:6 bb3 c4 e4:3 d4 d3:6 a3 d4:9 e4:3 f4:6 d4 e4:9 c#4:3 f3 a3 c4:6 e4 c4:3 g3 a3 d4 f4:6 d4:9 bb3:3 c4:6 a3:3 c4 e4:6 d4:3 c4 d4:6 e4 d4:12'],
    ['vn', 0.7, 'a4+d5:24 bb4+d5:12 c5+e5 d4:6 a4 d5:9 e5:3 f5:6 d5 e5:9 c#5:3 f4 a4 c5:6 e5 c5:3 g4 a4 d5 f5:6 d5:9 bb4:3 c5:6 a4:3 c5 e5:6 d5:3 c5 d5:6 e5 d5:12'],
    ['vc', 0.7, 'd2:24 bb1:12 c2 d2:24 bb1:12 a1 f2 c2 d2 bb1 f2 c2 bb1:6 c2 d2:12'],
    ['tb', 0.7, '-:48 d3+a2:24 bb2+f3:12 a2+e3 f2+c3 g2+c3 a2+d3 bb2+f3 f2+c3 g2+c3 bb2+f3:6 g2+c3 a2+d3:12'],
    ['choir', 0.6, '-:96 f3+a3+c4:12 e3+g3+c4 d3+f3+a3 d3+f3+bb3 f3+a3+c4 e3+g3+c4 d3+f3+bb3:6 e3+g3+c4 d3+a3+d4:12'],
    ['tp', 0.6, by([0, 0, -4, -2, 0, 0, -4, -5, -9, -2, 0, -4, -9, -2], (s) => tr(HBT, s)) + " bb2!:3 bb2':3 c3!:3 g2:1 g2 c3 " + HBT],
    ['bd', 0.7, rep("d1!:6 d1':6", 16)],
  ] },
  lift: [
    ['vn', 0.6, 'a5:12 a5 bb5 g5 a5 a5 bb5 a5 c6 c6 a5 bb5 c6 c6 bb5:6 c6 d6:12', { solo: true }],
    ['vns', 0.6, [rep(HB_MIN, 4), rep(tr(HB_MAJ, -2), 2), rep(HB_MAJ, 2), rep(HB_MIN, 4), rep(tr(HB_MAJ, -2), 2), rep('a3:1 c#4 e4 a4 e4 c#4', 2), rep(tr(HB_MAJ, 5), 2), rep(HB_MAJ, 2), rep(HB_MIN, 2), rep(tr(HB_MAJ, -2), 2), rep(tr(HB_MAJ, 5), 2), rep(HB_MAJ, 2), tr(HB_MAJ, -2), HB_MAJ, rep(HB_MIN, 2)].join(' ')],
    ['bd', 0.45, rep('-:3 d1:3', 32)],
  ],
  end: { beats: 26, staves: [
    ['hn', 0.85, 'bb3:6 c4 d4:10'], ['vn', 0.7, 'd5+f5:6 e5+g5 f#5+a5:10'], ['vc', 0.75, 'bb1:6 c2 d2:10'], ['tb', 0.75, 'bb2+f3:6 g2+c3 d3+a2:10'],
    ['choir', 0.6, 'd3+f3+bb3:6 e3+g3+c4 d3+f#3+a3:10'], ['roll', 0.7, '-:6 a2:6'], ['tp', 0.75, 'bb2!:6 c3! d3!:12'], ['bd', 0.8, 'd1!:6 d1! d1!:12'], ['vcs', 0.8, 'bb1!:6 c2! d2+a2+d3!:2'],
  ] },
};

// ───────────── 5. the keeper: the boss a dungeon ends in ─────────────
// D minor, very slow, over a bass that only goes down. The tune is the vale's climb turned over (D' A G F), sung by
// voices and doubled by the violins, and it never gets back up to where it began until the bass has gone all the
// way down. It builds: the first time round is the voices, the bass, a drum like a pulse and the gate's bell; the
// second adds a restless figure in the cellos and the horns; the third the trombones. The seventh bar is the gate's
// own E flat. Its ending does not brighten.
const KP_T = 'd5:3 a4:1 g4:2 f4 f4:3 d4:1 e4:2 c#4 d4:3 g4:1 f4:2 a4 bb4:3 g4:1 a4:2 e4 d5:3 a4:1 bb4:2 f4 g4 e4 d4:4';
const KP_A = 'a2:.5 e2 a2 c#3 a2 e2 a2 c#3', KP_D = 'd3:.5 a2 d3 f3 d3 a2 d3 f3', KP_B = 'bb2:.5 f2 bb2 d3 bb2 f2 bb2 d3';
const dread = {
  name: 'The Keeper', where: 'The boss at the end of a dungeon: the Warden, the Clearing Light, the fire in the lesser gate.', key: 'D minor', bpm: 60, bar: 4, cut: 2, gain: 1.4,
  intro: { beats: 8, staves: [['bell', 0.7, 'd4:8'], ['vc', 0.6, 'd2:8', { a: 0.5 }], ['choir', 0.5, 'd3+a3:8'], ['bd', 0.7, "-:4 d1!:.5 d1':3.5"]] },
  body: { beats: 48, staves: [
    ['vc', 0.75, 'd3:4 c3 bb2 a2 g2 f2 eb2 a2 d3 bb2 g2:2 a2 d2:4', { a: 0.18 }],
    ['choir', 0.6, 'd3+f3+a3:4 c3+f3+a3 d3+f3+bb3 c#3+e3+a3 d3+g3+bb3 d3+f3+a3 eb3+g3+bb3 e3+a3+c#4 d3+f3+a3 d3+f3+bb3 d3+g3+bb3:2 c#3+e3+a3 d3+a3+d4:4'],
    ['choir', 0.75, KP_T],
    ['vn', 0.55, KP_T, { solo: true, a: 0.16 }],
    ['bd', 0.7, rep("d1!:.5 d1':3.5", 12)],
    ['tp', 0.5, rep('d2!:8', 6)],
    ['bell', 0.7, 'd4:8 -:8 d4:8 eb4:8 d4:8'],
    ['vcs', 0.5, [KP_D, 'c3:.5 a2 c3 f3 c3 a2 c3 f3', KP_B, KP_A, 'g2:.5 d2 g2 bb2 g2 d2 g2 bb2', 'f2:.5 d2 f2 a2 f2 d2 f2 a2', 'eb2:.5 bb2 eb2 g2 eb2 bb2 eb2 g2', KP_A, KP_D, KP_B, 'g2:.5 d2 g2 bb2 a2 e2 a2 c#3', 'd2:.5 a2 d3 a2 d2 a2 d3 a2'].join(' '), { lap: 1 }],
    ['hn', 0.6, 'a3:8 bb3:4 a3 bb3 a3 g3 a3 a3 bb3 g3:2 a3 a3:4', { lap: 1 }],
    ['tb', 0.6, 'd3:4 c3 bb2 a2 g2 f2 eb3 a2 d3 bb2 g2:2 a2 d3:4', { lap: 2 }],
  ] },
  lift: [
    ['vn', 0.7, tr(KP_T, 12)],
    ['tp', 0.6, rep('d2!:.5 d2:1.5 a2:.5 a2:1.5', 12)],
    ['bd', 0.5, rep('-:2 d1:2', 12)],
  ],
  end: { beats: 10, staves: [
    ['choir', 0.65, 'd3+g3+bb3:3 d3+a3+d4:6'], ['vn', 0.55, 'g4:2 f4:1 d4:6', { solo: true }], ['vc', 0.75, 'g2:3 d2:6'], ['tb', 0.6, 'g2:3 d3+a2:6'],
    ['bell', 0.75, '-:3 d4:6'], ['bd', 0.85, '-:3 d1!:1'], ['tp', 0.7, '-:3 d2!:1'],
  ] },
};

// ───────────── 6. the chase: a raider on the sea who has turned toward you (Session 3911) ─────────────
// D minor, six to the bar and leaning on the first and the fourth, which is the stroke of her oars. While she is far off
// there is the stroke, a long low string and her horn: two notes, a sixth apart, that sag (`held`). When she closes the
// cellos run under it and the horns have the vale's climb again, D A D, but pulled down to an F before it gets home; the
// violins take it up over B flat and F, which is as near as it comes to open water. The harpoon in, and until it is
// settled, the voices and the trombones are laid over it (`lift`).
const CH = 'd2!:.5 d2 a2 d3 a2 d2', CHT = "d3!:1.5 a2:.5 d3:1 d3':1.5 a2:.5 d3:1", CHV = '-:1 d4+a4:.5 d4+a4 -:1', CHR = [0, 0, -2, 0, 0, 3, -2, -5, -4, 3, -2, 0, -4, -2, -5, -5];
const chase = {
  name: 'The Chase', where: 'A raider at sea who has turned toward you. Its slow opening goes on while she is far off; its lift is her harpoon in your side.', key: 'D minor', bpm: 176, bar: 6, cut: 3, gain: 1.05,
  intro: { beats: 12, staves: [['bd', 0.75, "d1!:3 d1':3 d1!:3 d1':3"], ['hn', 0.75, 'd3:4.5 bb3:4.5 a3:3'], ['vc', 0.6, 'd2:12'], ['vcs', 0.6, '-:6 ' + rep(CH, 2)]] },
  held: { beats: 48, staves: [
    ['bd', 0.55, rep("d1!:3 d1':3", 8)], ['vc', 0.5, 'd2:18 c2:6 d2:12 bb1:6 a1', { a: 0.4 }], ['tp', 0.34, rep("-:3 d3':1.5 a2:1.5", 8)],
    ['hn', 0.5, '-:6 d3:4.5 bb3:4.5 a3:9 -:6 d3:4.5 f3:1.5 e3:12', { a: 0.2 }], ['vn', 0.26, '-:24 d5:12 d5:6 c#5', { a: 0.6 }],
  ] },
  body: { beats: 96, staves: [
    ['vcs', 0.72, by(CHR, (s) => rep(tr(CH, s), 2))],
    ['vns', 0.6, by(CHR.slice(0, 8), (s) => rep(tr(CHV, s), 2))],
    ['hn', 0.85, 'd3:3 a3 d4:4.5 e4:.5 f4:1 e4:3 c4 d4:6 f4:3 d4:1 e4 f4 f4:3 c4 e4 g3 a3 c#4 bb3:4.5 c4:.5 d4:1 c4:3 f4 e4:4.5 d4:.5 c4:1 d4:6 d4:3 bb3 c4 e4 c#4 e4 a3:6'],
    ['vn', 0.68, '-:48 d5:4.5 e5:.5 f5:1 a5:3 f5 g5:4.5 f5:.5 e5:1 f5:3 d5 f5:4.5 e5:.5 d5:1 e5:3 c5 e5:4.5 g5:.5 f5:1 e5:3 c#5'],
    ['vc', 0.62, 'd2:12 c2:6 d2:6 d2:6 f2 c2 a1 bb1 f2 c2 d2 bb1 c2 a1:12'],
    ['tp', 0.58, by(CHR, (s) => tr(CHT, s < -2 || s > 0 ? 0 : s))],
    ['bd', 0.72, rep("d1!:3 d1':3", 16)],
    ['tb', 0.6, '-:48 bb2+f3:6 a2+c3 g2+c3 a2+d3 bb2+f3 g2+c3 a2+e3:12', { lap: 1 }],
  ] },
  lift: [
    ['choir', 0.62, 'd3+f3+a3:12 e3+g3+c4:6 d3+f3+a3 d3+f3+a3 f3+a3+c4 e3+g3+c4 c#3+e3+a3 d3+f3+bb3 f3+a3+c4 e3+g3+c4 d3+f3+a3 d3+f3+bb3 e3+g3+c4 c#3+e3+a3:12'],
    ['tb', 0.72, 'd3!:1.5 d3:.5 d3:1 d3!:3 d3:6 c3!:1.5 c3:.5 c3:1 c3!:3 d3:6 d3!:1.5 d3:.5 d3:1 d3!:3 f3:6 c3 a2 bb2!:1.5 bb2:.5 bb2:1 bb2!:3 f3:6 c3 d3 bb2 c3 a2:12'],
    ['vn', 0.5, 'a5:12 g5:6 a5 a5 a5 g5 e5 f5 a5 g5 a5 bb5 g5 a5:12'], ['bd', 0.5, rep('-:1.5 d1:.5 d1:1', 32)],
  ],
  end: { beats: 15, staves: [
    ['hn', 0.8, 'bb3:3 c4 d4:9'], ['vn', 0.6, 'd5+f5:3 e5+g5 d5+a5:9'], ['vc', 0.7, 'bb1:3 c2 d2:9'], ['tb', 0.65, 'bb2+f3:3 g2+c3 d3+a2:9'], ['bd', 0.8, 'd1!:3 d1! d1!:3'], ['vcs', 0.75, 'bb1!:3 c2! d2+a2+d3!:2'], ['tp', 0.7, '-:6 d3!:1'],
  ] },
};

export const PIECES = { skirmish, beast, duel, battle, dread, chase };
export const PIECE_KEYS = Object.keys(PIECES);

/* a part's staves as one list of notes in the order they begin: [beat, instrument, MIDI notes, beats, how hard, the
   stave's own options]. Made the first time a part is wanted, and kept */
const made = new WeakMap();
export function rowsOf(part) {
  let out = made.get(part); if (out) return out;
  const staves = Array.isArray(part) ? part : part.staves; out = [];
  for (const [ins, vel, words, o] of staves) for (const [at, midis, len, acc] of parse(words).rows) out.push([at, ins, midis, len, Math.min(1, vel * acc), o || null]);
  out.sort((a, b) => a[0] - b[0]);
  made.set(part, out);
  return out;
}
/* what is wrong with the scores as written, if anything: a stave longer than its part, a note no instrument has.
   A check's question, and the renderer's (tools/music.mjs) */
export function faults() {
  const bad = [], RANGE = { vn: [52, 88], vc: [33, 68], hn: [43, 65], tb: [38, 56], vns: [56, 82], vcs: [33, 67], tp: [36, 52], bd: [0, 127], roll: [43, 53], choir: [45, 76], harp: [36, 84], bell: [50, 80] };
  for (const [id, P] of Object.entries(PIECES)) for (const part of ['intro', 'held', 'body', 'lift', 'end']) {
    if (!P[part]) continue;
    const staves = part === 'lift' ? P.lift : P[part].staves, beats = part === 'lift' ? P.body.beats : P[part].beats;
    if (part === 'body' && beats % P.bar) bad.push(`${id} body: ${beats} beats is not a whole number of bars`);
    staves.forEach(([ins, , words], i) => {
      let p; try { p = parse(words); } catch (e) { bad.push(`${id} ${part} ${ins}: ${e.message}`); return; }
      if (!RANGE[ins]) { bad.push(`${id} ${part}: no instrument called ${ins}`); return; }
      if (p.beats > beats + 1e-6 && !(part === 'end')) bad.push(`${id} ${part} ${ins} (stave ${i}): ${p.beats} beats in a part of ${beats}`);
      for (const [, midis] of p.rows) for (const m of midis) if (m < RANGE[ins][0] || m > RANGE[ins][1]) bad.push(`${id} ${part} ${ins}: ${nameOf(m)} is out of its reach`);
    });
  }
  return bad;
}
