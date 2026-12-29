// The Mark's music as it is written (Session 4045): four pieces for the snowy island of the raiders. Written by hand, for this game, and taken from
// nothing; in wood-scores.js's form (a stave is words, a `|` is a bar line and is not read), conducted by core/wood.js and played on the recorded
// orchestra (core/orchestra.js). Every instrument named here is a recording: none of the three that are made in code (choir, harp, bell) is asked for.
// Which plays where: world/mark-sounds.js. He has heard it (29 Dec 2026): the open snow and the keep are right, and are not to be changed by a note.
//
// THE COUNTRY'S FIGURE, in all four: a note, up a fifth, up a third more, and back to the fifth (E B D B). It is what a horn without valves can blow, and the
// great horn on the top terrace blows the first two of it. It never comes home by itself: each piece has its own way down.
//
//   mark-snow    the open snow: E minor, 44. A low note, one horn, one line of cellos, and a great deal of nothing.
//   mark-day     the city and the port by day: E minor, 56. A heavy stroke to a bar and a short hard tune in the low brass, which stops everywhere but at home (Session 4087).
//   mark-night   the same by night: E minor, 46. The same tune in its bones: one cello over a drone, and long silences (Session 4087).
//   mark-day-old, mark-night-old   the first two, which he found too happy. On `?music` only, until he has passed the new ones; then they go.
//   mark-keep    the captains' keep: E minor, 50. The figure at the bottom of the orchestra; brass over it, that ends on a chord which will not settle.
//   mark-hum     the hall of the gate of stone: E minor, 40. The figure as a hum, in the basses; a voice more for each of the giant's faces that is awake (Session 4050).

import { parse } from './battle-scores.js';

/* ---------------- how it is written down ---------------- */
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, SHARP = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'bb', 'b'];
const midi = (w) => { const m = /^([a-g])([#b]?)(\d)$/.exec(w); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); }, nm = (m) => SHARP[m % 12] + (Math.floor(m / 12) - 1);
/* a chord by its name: `Em`, `D`, `D/F#` (over another bass) */
const chord = (s) => { const [a, b] = s.split('/'), m = /^([A-G])(#?)(m?)$/.exec(a), r = (PC[m[1].toLowerCase()] + (m[2] ? 1 : 0)) % 12, p = b ? (PC[b[0].toLowerCase()] + (b[1] ? 1 : 0)) % 12 : r; return { set: [r, (r + (m[3] ? 3 : 4)) % 12, (r + 7) % 12], root: r, bass: p }; };
const line = (s) => s.trim().split(/\s+/).map(chord), from = (p, lo) => { let m = lo; while (m % 12 !== p) m++; return m; };
const tones = (c, lo, n) => { const o = []; for (let m = lo; o.length < n; m++) if (c.set.includes(m % 12)) o.push(m); return o; }, up = (c, lo, n) => tones(c, lo, n).map(nm).join('+'), bass = (c, lo) => nm(from(c.bass, lo));
const seq = (...a) => a.map((w) => (typeof w === 'number' ? `-:${w}` : w)).join(' '), rep = (w, n) => Array(n).fill(w).join(' '), each = (cs, fn) => cs.map(fn).join(' ');
const tr = (words, k) => words.replace(/[a-g][#b]?\d/g, (p) => nm(midi(p) + k));
/* held chords, a bar each; one that does not change is held through two */
const hold = (cs, bar, fn) => { const o = []; for (const c of cs) { const w = fn(c), l = o[o.length - 1]; if (l && l[0] === w && l[1] < bar * 2) l[1] += bar; else o.push([w, bar]); } return o.map(([w, l]) => `${w}:${l}`).join(' '); };

/* ---------------- the open snow ---------------- 44, four in a bar, 48 bars, 4:22. Of its six parts two are nearly empty */
const COLD = 'b2:3 e3:1 | g3:4 | f#3:3 d3:1 | e3:3 -:1 | c3:3 e3:1 | b3:4 | a3:2 f#3:2 | e3:3 -:1', COLD_CH = line('Em G D Em C G D Em');
const snow = {
  name: 'The open snow', where: 'The Mark, anywhere outside its towns. A low note, one far horn, and long silences.', key: 'E minor', bpm: 44, bar: 4, gain: 1.5, beats: 192, cycle: 2, big: true, marks: [0, 32, 64, 96, 128, 160],
  staves: [
    /* the ground: one low note that comes and goes */
    ['cb', 0.42, seq('e1:6 -:10 e1:6 -:10', 'e1:7 -:1 g1:7 -:1 a1:7 -:1 f#1:7 -:1', 'e1:9 -:7 f#1:9 -:7', hold(COLD_CH, 4, (c) => bass(c, 28)), 'e1:6 -:10 c2:6 -:10', 'e1:7 -:9 e1:7 -:9'), { a: 1.2, r: 1.4 }],
    /* one high line, very quiet, as light on ice */
    ['vn', 0.27, seq('-:4 b5:6 -:6 -:4 a5:6 -:6', 32, 32, 32, 'g5:6 -:2 f#5:6 -:2 e5:6 -:10', 32), { a: 1.6, r: 1.8, day: true }],
    /* the horn, and what is left of the chord under it */
    ['hn', 0.42, seq(32, 'e3:2 b3:3 d4:1 b3:2 | -:8 | a3:2 g3:2 a3:3 -:1 | f#3:3 -:5', 128), { a: 0.18, r: 0.7, solo: true }],
    ['vc', 0.3, seq(32, 'e2+b2:7 -:1 g2+b2:7 -:1 a2+e3:7 -:1 a2+d3:7 -:1', 128), { a: 0.9, r: 1.2 }],
    /* a few drops of a harp, a long way apart */
    ['hp', 0.64, seq(64, 'b4:1 e5:1 b5:6 | -:4 e5:4 | a4:1 d5:1 a5:6 | -:4 d5:4', 64, 32), { on: [0] }],
    ['va', 0.25, seq(68, 'b3+e4:8 -:8 a3+d4:8 -:4', 96), { a: 1.6, r: 1.8 }],
    ['cl', 0.34, seq(64, '-:4 e4:2 b4:2 | d5:2 b4:2 -:4 | -:4 a4:2 g4:1 e4:1 | f#4:3 -:5', 96), { on: [1], a: 0.2, r: 0.6 }],
    /* the one tune there is, eight bars, alone but for two violas */
    ['vc', 0.56, seq(96, COLD, 64), { a: 0.22, r: 0.5, solo: true }], ['va', 0.28, seq(96, hold(COLD_CH, 4, (c) => up(c, 55, 2)), 64), { a: 0.8, r: 0.9 }],
    /* the horn again, further off, and the cellos under it going out */
    ['hn', 0.3, seq(128, '-:4 e3:2 b3:2 | d4:2 b3:2 -:4 | -:4 g3:2 a3:2 | e3:3 -:5', 32), { a: 0.25, r: 0.9, solo: true }],
    ['vc', 0.27, seq(160, 'e2+b2:7 -:1 e2+a2:7 -:1 e2+b2:7 -:9'), { a: 1, r: 1.6 }], ['va', 0.24, seq(168, 'c4+e4:7 -:1 b3+e4:6 -:10'), { on: [1], a: 1, r: 1.4 }],
    ['bd', 0.3, seq('e2:32 e2:64 e2:32 e2:32 e2:32')],
  ],
};

/* ---------------- the first city by day: kept to be heard beside the new one until he has passed that, and played nowhere in the game ---------------- 84, four in a bar, 80 bars, 3:49 */
const M1 = 'e4:1 b4:2 d5:1 | b4:2.5 a4:.5 g4:1 | a4:1.5 g4:.5 f#4:1 d4:1 | e4:3 -:1 | e4:1 b4:2 d5:1 | b4:1 d5:1 e5:1.5 d5:.5 | b4:1.5 a4:.5 f#4:2 | e4:3 -:1', CH1 = line('Em G D Em Em G Bm Em');
const M2 = 'g4:1 d5:2 e5:1 | d5:2.5 c5:.5 b4:1 | c5:1.5 b4:.5 a4:1 e5:1 | d5:3 -:1 | e5:1 g5:2 f#5:1 | e5:1.5 d5:.5 c5:2 | a4:1 b4:1 d5:1 a4:1 | b4:3 -:1', CH2 = line('G G Am D Em C D Em');
/* the shady side: what is sung when nobody is rowing for anybody */
const LEE = 'b3:3 e4:1 | g4:3 f#4:1 | a4:3 f#4:1 | d4:4 | c4:3 e4:1 | g4:2 a4:1 g4:1 | f#4:3 d4:1 | b3:4 | b3:3 e4:1 | g4:3 b4:1 | a4:3 f#4:1 | d4:4 | e4:2 g4:2 | c5:2 b4:1 a4:1 | b4:2 a4:1 f#4:1 | e4:4', LEE_CH = line('Em Em D D C C Bm Bm Em Em D D C Am Bm Em');
/* one stroke: the pull on one, the blades out, and the reach. Low strings have it, and the drum has the pull and a knock on three */
const oar = (c) => { const r = from(c.bass, 40), v = c.bass === c.root ? r + 7 : r + 5; return `${nm(r)}!:1 -:.5 ${nm(r)}':.5 ${nm(v)}:.5 -:.5 ${nm(r)}':.5 ${nm(r)}':.5`; };
const PULL = "c2!:2 c2':1 -:1", PULL2 = "c2!:2 c2':1.5 c2':.5", HAND = "-:1.5 c4':.5 c4:1 -:.5 c4':.5";
const low = (c) => bass(c, 28), body = (c) => up(c, 52, 2), press = (c) => { const x = up(c, 45, 2); return `${x}!:1.5 ${x}':.5 ${x}:1.5 -:.5`; }, INTRO = line('Em Em D D C C Bm Em'), ALL = [...CH1, ...CH2];
const dayOld = {
  name: 'The first city by day', where: 'As it was: the one you found too happy. The game no longer plays it.', key: 'E minor', bpm: 84, bar: 4, gain: 0.6, beats: 320, cycle: 2, big: true, marks: [0, 32, 64, 128, 192, 256],
  staves: [
    ['gd', 0.56, seq(rep(PULL, 8), rep(PULL, 24), rep('c2:4', 16), rep(PULL2, 16), rep(PULL, 12), rep("c2':4", 4))], ['tab', 0.4, seq(32, rep(HAND, 24), 64, rep(HAND, 16), rep(HAND, 8), 32)],
    ['vcs', 0.62, seq(each(INTRO, oar), each(CH1, oar), each(ALL, oar), 64, each(ALL, oar), each(INTRO, oar), 32)],
    ['cb', 0.52, seq(16, hold([...INTRO.slice(4), ...CH1, ...ALL, ...LEE_CH, ...ALL, ...INTRO], 4, low), 32), { a: 0.1 }],
    /* two horns call across the water before anybody sings */
    ['hn', 0.56, seq(8, 'e3:1 b3:2 d4:1 | b3:4 | -:8 | e3:1 b3:2 d4:1 | f#4:3 -:1', 288), { a: 0.06 }],
    /* the tune low, then in the horns, both halves */
    ['vc', 0.72, seq(32, tr(M1, -12), 256), { on: [0], a: 0.07 }], ['va', 0.78, seq(32, tr(M1, -12), 256), { on: [1], a: 0.07 }],
    ['hn', 0.62, seq(64, tr(M1, -12), tr(M2, -12), 192), { a: 0.05 }], ['va', 0.4, seq(64, hold(ALL, 4, body), 192), { a: 0.12 }], ['vns', 0.34, seq(64, each(ALL, (c) => { const x = up(c, 59, 2); return `-:1 ${x}:.5 -:1.5 ${x}':.5 ${x}':.5`; }), 192)],
    /* the lee: the drum steps back, and one voice has it */
    ['va', 0.66, seq(128, LEE, 128), { on: [0], a: 0.1 }], ['ob', 0.46, seq(128, 32, tr(LEE.split('|').slice(8).join('|'), 12), 128), { on: [0], a: 0.1 }], ['cl', 0.62, seq(128, LEE, 128), { on: [1], a: 0.1 }], ['vn', 0.46, seq(128, 32, tr(LEE.split('|').slice(8).join('|'), 12), 128), { on: [1], a: 0.12 }],
    ['vc', 0.4, seq(128, hold(LEE_CH, 4, (c) => up(c, 43, 2)), 128), { a: 0.25 }],
    /* everybody: the tune in the violins and the horns, trombones on the pull */
    ['vn', 0.72, seq(192, M1, M2, 64), { a: 0.05, r: 0.2 }], ['hn', 0.72, seq(192, tr(M1, -12), tr(M2, -12), 64), { a: 0.04 }], ['tb', 0.54, seq(192, each(ALL, press), 64), { a: 0.03, r: 0.12 }], ['tu', 0.46, seq(192, hold(ALL, 4, (c) => bass(c, 35)), 64)],
    ['va', 0.42, seq(192, hold(ALL, 4, body), 64), { a: 0.1 }], ['tp', 0.5, seq(192, each(ALL, (c) => `${nm(from(c.bass, 38))}!:3 ${nm(from(c.bass, 38))}':1`), 64)], ['cw', 0.36, seq(184, 'c4:8', 128)],
    /* and the boat goes away */
    ['hn', 0.44, seq(256, 'e3:1 b3:2 d4:1 | b3:4 | -:8 | g3:1 d4:2 e4:1 | d4:3 -:1 | f#3:2 a3:2 | e3:3 -:1', 32), { a: 0.08 }], ['vc', 0.34, seq(288, 'e2+b2:8 e2+b2:7 -:17'), { a: 0.6, r: 1 }],
  ],
};

/* ---------------- the first city by night: kept in the same way ---------------- 88, three in a bar, 84 bars, 2:52 */
const N_A = 'g4:1 d5:1 f5:1 | d5:2 c5:1 | b4:1 c5:1 a4:1 | g4:3 | g4:1 d5:1 f5:1 | d5:1 e5:1 c5:1 | b4:1 a4:1 b4:1 | a4:2 -:1', N_B = 'g4:1 d5:1 f5:1 | d5:2 c5:1 | b4:1 c5:1 a4:1 | g4:3 | g4:1 d5:1 f5:1 | e5:1 d5:1 c5:1 | a4:1 c5:1 a4:1 | g4:2 -:1', N_C = 'e5:2 d5:1 | c5:1 b4:1 a4:1 | b4:2 c5:1 | d5:3 | e5:2 f5:1 | e5:1 d5:1 c5:1 | a4:1 c5:1 a4:1 | d5:2 -:1';
const H_A = line('G Dm Em C G C G Dm'), H_B = line('G Dm Em C G C F G'), H_C = line('C Am G G C Am F G'), HUM = seq(N_A, N_B, N_C, N_B), H = [...H_A, ...H_B, ...H_C, ...H_B];
const pick = (c) => { const r = from(c.bass, 38), t = tones(c, 55, 2); return `${nm(r)}:1 ${nm(t[0])}+${nm(t[1])}':1 ${nm(t[0])}+${nm(t[1])}':1`; }, THIN = line('G G C C Am Am D D G F C G');
const nightOld = {
  name: 'The first city by night', where: 'As it was: the one you found too happy. The game no longer plays it.', key: 'G', bpm: 88, bar: 3, gain: 0.72, beats: 252, cycle: 2, town: true, big: true, marks: [0, 12, 60, 108, 144, 192],
  staves: [
    ['cp', 0.62, seq(each(line('G G C G'), pick), each(H, pick), each(THIN, (c) => `${nm(from(c.bass, 38))}:3`), each(H, pick), each(line('G C G G'), (c) => `${nm(from(c.bass, 38))}:3`))],
    ['tab', 0.24, seq(60, rep("c4:2 c4':1", 16), 36, rep("c4:2 c4':1", 32), 12)],
    /* the fiddle; the second time round, the clarinet begins it */
    ['fid', 0.56, seq(12, HUM, 144), { on: [0], a: 0.06, r: 0.2 }], ['cl', 0.64, seq(12, HUM, 144), { on: [1], a: 0.08, r: 0.2 }],
    ['vc', 0.32, seq(60, hold([...H_C, ...H_B], 3, (c) => up(c, 43, 2)), 144), { a: 0.3, r: 0.4 }],
    /* between: two voices that only hold, and the figure a long way down */
    ['va', 0.34, seq(108, hold(THIN, 3, (c) => up(c, 55, 2)), 108), { a: 0.4, r: 0.5 }], ['bn', 0.44, seq(108, 'g2:2 d3:1 | f3:2 d3:1 | -:6 | a2:2 e3:1 | g3:2 e3:1 | -:18', 108), { a: 0.1 }],
    /* the cello sings it, with the fiddle a little over it where the tune opens */
    ['vc', 0.7, seq(144, tr(HUM, -12), 12), { a: 0.09, r: 0.25, solo: true }], ['fid', 0.36, seq(192, 'g5:2 f5:1 | e5:3 | g5:2 e5:1 | g5:3 | g5:2 a5:1 | g5:1 f5:1 e5:1 | f5:3 | g5:2 -:1', 36), { on: [0], a: 0.12, r: 0.3 }], ['fl', 0.42, seq(192, 'g5:2 f5:1 | e5:3 | g5:2 e5:1 | g5:3 | g5:2 a5:1 | g5:1 f5:1 e5:1 | f5:3 | g5:2 -:1', 36), { on: [1], a: 0.12, r: 0.3 }],
    ['va', 0.32, seq(144, hold(H, 3, (c) => up(c, 48, 2)), 'd4+g4:6 -:6'), { a: 0.3, r: 0.5 }], ['cb', 0.32, seq(144, hold(H, 3, (c) => bass(c, 31)), 'g1:6 -:6'), { a: 0.2, r: 0.4 }],
  ],
};

/* ---------------- the city, made hard ---------------- (Session 4087; his word, 29 Dec 2026: "This is a hard place full of hard people. the music at the Keep is more in line with what I envisioned for the whole city")
   One tune for both pieces, the cousin of the Keep's: the Keep's goes long, short, long and up; this one says a low note twice, climbs a step or two and is put down again. It moves by steps, lies under middle C, and each of its
   phrases stops on the second or the fifth, never at home. What is under it is bare fifths, so that no chord has a third in it to be glad or sorry with, and whatever is struck is struck on the beat. */
const T1 = 'e3:1.5 e3:.5 g3:1 f#3:1 | b2:3 -:1 | e3:1.5 e3:.5 g3:1 a3:1 | f#3:3 -:1 | e3:1.5 e3:.5 g3:1 f#3:1 | d3:2 b2:1 -:1 | c3:1.5 d3:.5 e3:1 g3:1 | f#3:3 -:1', T1_CH = line('Em Em Em Bm Em Bm C Bm');
const T2 = 'b3:1.5 b3:.5 d4:1 c4:1 | b3:3 -:1 | a3:1.5 a3:.5 c4:1 b3:1 | g3:2 f#3:1 -:1 | b3:1.5 b3:.5 d4:1 e4:1 | c4:3 -:1 | a3:1.5 b3:.5 g3:1 e3:1 | f#3:3 -:1', T2_CH = line('Em Em Am Em Em Am Am Bm');
const two = (r) => nm(r) + '+' + nm(r + 7), fifth = (c, lo) => two(from(c.root, lo));
/* the stroke: everybody's weight on one, and the oars let fall on three. The cellos have it short and hard, in the tune's own beat */
const heave = (c) => { const r = from(c.root, 35); return `${two(r)}!:1.5 ${two(r)}':.5 ${two(r)}:1 -:1`; }, STROKE = "c2!:2 c2':2", SPENT = 'c2:4 -:4', NAIL = (c) => { const r = nm(from(c.root, 40)); return `${r}!:2 ${r}':2`; };
const HARD = [...T1_CH, ...T2_CH], GOING = line('Em Em Em Em Em Em Bm Bm');

/* ---------------- the city by day ---------------- 56, four in a bar, 60 bars, 4:17 */
const day = {
  name: 'The city by day', where: 'The seven terraces and the port, by day. A slow heavy stroke, as of oars, and a short hard tune in the low brass that never comes home.', key: 'E minor', bpm: 56, bar: 4, gain: 0.7, beats: 240, cycle: 2, big: true, marks: [0, 32, 64, 128, 160, 224],
  staves: [
    ['gd', 0.6, seq(rep(STROKE, 32), rep(SPENT, 4), rep(STROKE, 16), rep(SPENT, 2))], ['tp', 0.44, seq(64, each(HARD, NAIL), 32, each(HARD, NAIL), 16)], ['bd', 0.4, seq(128, rep('e2:8', 4), rep('e2:4', 16), 16)],
    ['vcs', 0.62, seq(each(GOING, heave), each(T1_CH, heave), each(HARD, heave), 32, each(HARD, heave), 16)],
    ['cb', 0.56, seq(hold([...GOING, ...T1_CH, ...HARD], 4, (c) => bass(c, 28)), rep('e1:14 -:2', 2), hold(HARD, 4, (c) => bass(c, 28)), 'e1:14 -:2'), { a: 0.12, r: 0.4 }],
    /* the great horn's call, over the oars; and the trombones, who do not answer it so much as shut it */
    ['hn', 0.52, seq(8, 'e3:1 b3:2 d4:1 | b3:3 -:1', 16, 208), { a: 0.07, r: 0.3 }], ['tb', 0.42, seq(16, 'e2+b2!:3 -:1 | -:4 | f#2+b2!:3 -:1 | -:4', 208), { a: 0.05, r: 0.2 }],
    /* the tune, at the bottom, by those who are rowing */
    ['vc', 0.72, seq(32, T1, 176), { a: 0.06, r: 0.2 }], ['bn', 0.5, seq(32, T1, 176), { on: [0], a: 0.06 }], ['hn', 0.36, seq(32, T1, 176), { on: [1], a: 0.07 }],
    /* and by the street: horns and trombones together, the second half of it a fifth up, which is as high as it goes */
    ['hn', 0.62, seq(64, T1, T2, 112), { a: 0.05, r: 0.2 }], ['tb', 0.44, seq(64, T1, 32, 112), { a: 0.05, r: 0.18 }], ['va', 0.5, seq(96, T2, 112), { a: 0.07 }], ['vc', 0.36, seq(64, hold(HARD, 4, (c) => fifth(c, 35)), 112), { a: 0.14, r: 0.3 }], ['tu', 0.36, seq(64, hold(HARD, 4, (c) => bass(c, 30)), 112), { a: 0.1 }],
    /* they ship their oars. One low voice, half as fast, and nothing under it but the drone */
    ['bn', 0.5, seq(128, 'e3:3 e3:1 g3:2 f#3:2 | b2:6 -:2 | c3:3 d3:1 e3:2 g3:2 | f#3:6 -:2', 80), { on: [0], a: 0.12, r: 0.4 }], ['vc', 0.56, seq(128, 'e3:3 e3:1 g3:2 f#3:2 | b2:6 -:2 | c3:3 d3:1 e3:2 g3:2 | f#3:6 -:2', 80), { on: [1], a: 0.14, r: 0.5, solo: true }],
    ['roll', 0.34, seq(152, 'e2:8', 80)], ['cw', 0.3, seq(152, 'c4:8', 80)],
    /* everybody, and still no higher */
    ['hn', 0.74, seq(160, T1, T2, 16), { a: 0.04, r: 0.18 }], ['tb', 0.6, seq(160, T1, each(T2_CH, (c) => `${fifth(c, 40)}!:3 -:1`), 16), { a: 0.04, r: 0.16 }], ['va', 0.56, seq(192, T2, 16), { a: 0.06 }], ['vc', 0.6, seq(160, T1, tr(T2, -12), 16), { a: 0.06 }],
    ['tu', 0.52, seq(160, hold(HARD, 4, (c) => bass(c, 30)), 16), { a: 0.07 }],
    /* and the stroke goes on without them */
    ['hn', 0.36, seq(224, 'e3:2 b3:3 d4:1 b3:6 -:4'), { a: 0.1, r: 0.8, solo: true }], ['vc', 0.3, seq(224, 'e2+b2:14 -:2'), { a: 0.6, r: 1 }],
  ],
};

/* ---------------- the city by night ---------------- 46, four in a bar, 48 bars, 4:10. The same bones, bare: one cello, by itself, over a drone that breathes; and as long again of nothing, for the fires and the wind */
const N1 = 'e3:3 g3:1 f#3:2 b2:4 -:6 | e3:3 g3:1 a3:2 f#3:5 -:5 | e3:3 g3:1 f#3:2 d3:2 b2:4 -:4 | c3:3 e3:1 g3:2 f#3:6 -:4', N2 = 'b3:3 d4:1 c4:2 b3:4 -:6 | a3:3 c4:1 b3:2 g3:2 f#3:4 -:4 | b3:3 d4:1 e4:2 c4:5 -:5 | a3:3 b3:1 g3:2 e3:2 f#3:5 -:3';
const night = {
  name: 'The city by night', where: 'The same streets after dark. One cello alone over a low note, with long silences for the fires and the wind.', key: 'E minor', bpm: 46, bar: 4, gain: 1, beats: 192, cycle: 2, big: true, marks: [0, 16, 80, 112, 176],
  staves: [
    ['cb', 0.38, seq(rep('e1:13 -:3', 5), 'e1:13 -:3 b1:12 -:4', rep('e1:13 -:3', 4), 'e1:10 -:6'), { a: 1.6, r: 2 }],
    ['vc', 0.56, seq(16, N1, 32, N2, 16), { a: 0.24, r: 0.8, solo: true }],
    /* between: a horn a long way off, and the second time nobody at all */
    ['hn', 0.28, seq(80, 'e3:2 b3:3 d4:1 b3:5 -:21', 80), { on: [0], a: 0.3, r: 1.2, solo: true }],
    ['va', 0.24, seq(112, 'e3+b3:12 -:4 -:16 e3+b3:12 -:4 -:16', 16), { a: 1.4, r: 1.8 }],
    /* and one oar, put down */
    ['bd', 0.26, seq('e2:16 e2:64 e2:32 e2:64 e2:16')],
  ],
};

/* ---------------- the captains' keep ---------------- 50, four in a bar, 40 bars, 3:12 */
const K = 'b3:3 d4:1 | e4:4 | d4:3 a3:1 | b3:4 | c4:3 e4:1 | g4:4 | f#4:2 a4:2 | f#4:3 -:1', K_CH = line('Em Em D G C C Bm B'), K2 = 'b3:3 d4:1 | e4:4 | g4:3 f#4:1 | d4:4 | e4:3 g4:1 | b4:4 | a4:2 f#4:2 | e4:3 -:1', K2_CH = line('Em Em G D C Em D Em');
const DEEP = 'e1:2 b1:4 d2:2 | b1:6 -:2 | e1:2 b1:3 a1:1 g1:2 | f#1:6 -:2';
const keep = {
  name: 'The captains’ keep', where: 'On the crag over the city, and in its hall. The deepest instruments, slow, with the brass over them.', key: 'E minor', bpm: 50, bar: 4, gain: 0.66, beats: 160, cycle: 2, big: true, marks: [0, 32, 64, 96, 128],
  staves: [
    ['cb', 0.66, seq(DEEP, hold([...K_CH, ...K2_CH], 4, low), DEEP, 'e1:7 -:1 c2:7 -:1 b1:7 -:1 e1:7 -:1'), { a: 0.12, r: 0.5 }], ['vc', 0.5, seq(tr(DEEP, 12), 128), { a: 0.12, r: 0.5 }], ['tu', 0.42, seq(96, tr(DEEP, 12), 32), { a: 0.09, r: 0.4 }],
    ['gd', 0.52, seq(rep('c2!:7 c2\':1', 4), rep('c2:4', 16), rep('c2!:7 c2\':1', 4), rep('c2:8', 4))], ['roll', 0.3, seq(28, 'b2:4', 28, 'b2:4', 28, 'e2:4', 64)],
    /* the horns first, by themselves; then with everybody */
    ['hn', 0.62, seq(32, K, 96), { a: 0.09 }], ['va', 0.4, seq(32, hold(K_CH, 4, (c) => up(c, 48, 2)), 96), { a: 0.3, r: 0.5 }], ['vc', 0.42, seq(32, hold([...K_CH, ...K2_CH], 4, (c) => up(c, 40, 2)), 64), { a: 0.2, r: 0.4 }],
    ['vn', 0.68, seq(64, tr(K2, 12), 64), { a: 0.1, r: 0.35 }], ['hn', 0.66, seq(64, K2, 64), { a: 0.07 }], ['tb', 0.52, seq(64, hold(K2_CH, 4, (c) => up(c, 45, 2)), 64), { a: 0.09, r: 0.3 }], ['tu', 0.46, seq(64, hold(K2_CH, 4, (c) => bass(c, 35)), 64), { a: 0.1 }],
    ['va', 0.42, seq(64, hold(K2_CH, 4, (c) => up(c, 55, 2)), 64), { a: 0.2 }], ['tp', 0.5, seq(64, each(K2_CH, (c) => `${nm(from(c.bass, 38))}:4`), 64)], ['cw', 0.34, seq(56, 'c4:8', 96)],
    /* what is left in the hall when they have stopped: one line over the figure, and then the chord that does not settle */
    ['cl', 0.5, seq(96, '-:8 | -:4 g4:2 f#4:2 | b3:4 d4:2 e4:2 | d4:3 -:5', 32), { on: [0], a: 0.12 }], ['ob', 0.38, seq(96, '-:8 | -:4 g5:2 f#5:2 | b4:4 d5:2 e5:2 | d5:3 -:5', 32), { on: [1], a: 0.12 }],
    ['vc', 0.56, seq(128, 'e3:2 b3:3 d4:1 b3:2 | c4:2 b3:2 g3:3 -:1 | f#3:4 a3:4 | b3:6 -:2'), { a: 0.18, r: 0.6, solo: true }], ['va', 0.3, seq(128, 'b3+e4:7 -:1 e4+g4:7 -:1 d4+f#4:7 -:1 e4+f#4:6 -:2'), { a: 0.7, r: 0.9 }],
  ],
};

/* ---------------- the hall of the gate of stone ---------------- 40, four in a bar, 32 bars, 3:12 (Session 4050). His call, as if the mountain hummed it: the same four notes by everybody, each at a pace of its
   own, so that they cross and never quite meet. The basses always; and one voice more for each of his faces that is awake (`from`: Wood.grow, world/mark-sounds-in.js). Not a tune, and nothing to fight to */
const hum = {
  name: 'The gate of stone', where: 'The hall behind the great doors, where the giant holds up the mountain. The basses hum his call; each face that wakes adds a voice.', key: 'E minor', bpm: 40, bar: 4, gain: 1.25, beats: 128, cycle: 1, big: true, marks: [0, 32, 64, 96],
  staves: [
    ['cb', 0.4, seq('e1:14 -:2 b1:14 -:2 d2:14 -:2 b1:14 -:2', 'e1:14 -:2 g1:14 -:2 a1:14 -:2 e1:12 -:4'), { a: 2.2, r: 2.4 }],
    ['bd', 0.24, seq('e2:64 e2:64')],
    /* the one that looks at the doors */
    ['vc', 0.34, seq(10, 'e2:7 -:1 b2:7 -:1 d3:7 -:1 b2:7 -:1', 14, 'g2:7 -:1 b2:7 -:1 a2:7 -:1 e2:7 -:1', 40), { from: 1, a: 1.6, r: 1.8 }],
    /* the worn one */
    ['va', 0.32, seq(22, 'e3:5 -:1 b3:5 -:1 d4:5 -:1 b3:5 -:1', 26, 'e3:5 -:1 g3:5 -:1 b3:5 -:1 a3:5 -:1', 32), { from: 2, a: 1.3, r: 1.5 }],
    /* and the blind one, who has it nearly at the pace the great horn has */
    ['hn', 0.3, seq(38, 'e3:3 b3:3 d4:3 b3:5', 34, 'e3:3 b3:3 d4:3 b3:3 a3:6', 24), { from: 3, a: 0.5, r: 1.2, solo: true }],
  ],
};

export const MARKS = { 'mark-snow': snow, 'mark-day': day, 'mark-day-old': dayOld, 'mark-night': night, 'mark-night-old': nightOld, 'mark-keep': keep, 'mark-hum': hum };
export const MARK_KEYS = Object.keys(MARKS);

/* what is wrong with the scores as written, if anything (as coast-scores.js asks of its own) */
const REACH = { vn: [55, 88], vns: [55, 84], vc: [34, 68], vcs: [34, 67], va: [48, 76], cb: [28, 48], cp: [34, 68], hn: [43, 77], tb: [40, 58], tu: [28, 50], tp: [38, 52], roll: [38, 52], ob: [58, 84], cl: [50, 84], bn: [36, 67], fl: [60, 86], hp: [38, 84], fid: [55, 84], tab: [0, 127], bd: [0, 127], gd: [0, 127], cw: [0, 127] };
export function faults() {
  const bad = [], FIG = [7, 10, 7];
  for (const [id, P] of Object.entries(MARKS)) {
    if (P.beats % P.bar) bad.push(`${id}: ${P.beats} beats is not a whole number of bars`);
    for (const m of P.marks) if (m % P.bar || m >= P.beats) bad.push(`${id}: the mark at ${m} is not a bar line of it`);
    let figure = false;
    P.staves.forEach(([ins, , words, o], i) => {
      let p; try { p = parse(words); } catch (e) { bad.push(`${id} ${ins} (stave ${i}): ${e.message}`); return; }
      if (!REACH[ins]) { bad.push(`${id}: no instrument called ${ins}`); return; }
      if (Math.abs(p.beats - P.beats) > 1e-6) bad.push(`${id} ${ins} (stave ${i}): ${p.beats} beats in a piece of ${P.beats}`);
      if (o && o.on && o.on.some((l) => l >= P.cycle)) bad.push(`${id} ${ins} (stave ${i}): a time round the piece does not have`);
      for (const [at, ms] of p.rows) for (const m of ms) if (m < REACH[ins][0] || m > REACH[ins][1]) bad.push(`${id} ${ins} (stave ${i}): ${nm(m)} at beat ${at} is out of its reach`);
      const l = p.rows.filter((r) => r[1].length === 1).map((r) => r[1][0]); for (let k = 0; k + 4 <= l.length; k++) if (FIG.every((n, j) => l[k + 1 + j] - l[k] === n)) figure = true;
    });
    if (!figure) bad.push(`${id}: the Mark’s figure is nowhere in it`);
  }
  return bad;
}
