// The Gilded Coast's music written again (Session 3794). Michael, 27 Dec 2026, of the first (coast-scores.js): "I think the music needs to
// be a bit more epic and bold. It should feel exciting to be there - this feels a bit too prim and proper. I don't mind the music
// for the Poor Port though. The capital by day / by night, and where the country opens need to be revisited."
//
// Two ways of the capital by day, one of it after dark, and two of the cliff's edge, for him to choose between by ear. Written here by hand, for this
// game, and taken from nothing. The form is wood-scores.js's, the conductor core/wood.js, the players orchestra.js's, every one of them recorded.
//
// THE REGION'S FIGURE still opens every tune (up a sixth, down a step, down a third), but it is a leap now and not a gesture: it is struck, and
// the tune goes on climbing. TWO TUNES. The brass one, in B flat, four in a bar, at a march: it leaps, takes the high B flat in its second bar, and in the
// middle steps out through G flat and A flat to come home from above. The strings' one, in D, a fast three: the same leap off the
// back foot, a bar to a stride, that ends an octave over where it began. The night is the brass tune over G minor with a
// limping pulse under it. At the cliff each tune has an opening of eight seconds, out of one low note.

import { parse } from './battle-scores.js';

/* ---------------- how it is written down ---------------- */
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, FLAT = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
const pc = (n) => (PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? 11 : 0)) % 12, nm = (m) => FLAT[m % 12] + (Math.floor(m / 12) - 1);
const midi = (w) => { const m = /^([a-g][#b]?)(\d)$/.exec(w); return pc(m[1]) + 12 * (+m[2] + 1) + (m[1] === 'cb' ? 12 : 0); };
/* a chord by its name: `Bb`, `Gm`, `Fs` (a fourth in it for a third), `Bb/D` (over another bass) */
const chord = (s) => { const [a, b] = s.split('/'), m = /^([A-G][#b]?)(m|s|)$/.exec(a), r = pc(m[1].toLowerCase()), t = m[2] === 'm' ? 3 : m[2] === 's' ? 5 : 4; return { set: [r, (r + t) % 12, (r + 7) % 12], root: r, bass: b ? pc(b.toLowerCase()) : r }; };
const line = (s) => s.trim().split(/\s+/).map(chord);
const from = (p, lo) => { let m = lo; while (m % 12 !== p) m++; return m; };
/* the first `n` notes of a chord from `lo` up, and its bass and its root from `lo` up */
const tones = (c, lo, n) => { const o = []; for (let m = lo; o.length < n; m++) if (c.set.includes(m % 12)) o.push(m); return o; };
const up = (c, lo, n) => tones(c, lo, n).map(nm).join('+'), bass = (c, lo) => nm(from(c.bass, lo));
const seq = (...a) => a.map((w) => (typeof w === 'number' ? `-:${w}` : w)).join(' '), each = (cs, fn) => cs.map(fn).join(' '), rep = (w, n) => Array(n).fill(w).join(' ');
const tr = (words, k) => words.replace(/[a-g][#b]?\d/g, (p) => nm(midi(p) + k));
/* held chords, a bar each, one that does not change held through */
const hold = (cs, bar, fn) => { const o = []; for (const c of cs) { const w = fn(c); if (o.length && o[o.length - 1][0] === w && o[o.length - 1][1] < bar * 2) o[o.length - 1][1] += bar; else o.push([w, bar]); } return o.map(([w, l]) => `${w}:${l}`).join(' '); };

/* ---------------- the brass tune ---------------- */
const A = 'bb4:1 g5:1.5 f5:.5 d5:1 | eb5:1 g5:1 bb5:2 | ab5:1.5 g5:.5 f5:1 eb5:1 | f5:3 c5:1 | bb4:1 g5:1.5 f5:.5 d5:1 | d5:.5 f5:.5 bb5:1.5 a5:.5 g5:1 | g5:1 eb5:1 c5:.5 d5:.5 eb5:1 | f5:3 -:1';
const A2 = 'bb5:1.5 ab5:.5 gb5:1 db5:1 | ab5:1.5 gb5:.5 eb5:1 c5:1 | f5:1 d5:1 f5:1 bb5:1 | c6:3 a5:1 | bb4:1 g5:1.5 f5:.5 d5:1 | eb5:1 g5:1 c6:1.5 bb5:.5 | a5:1 g5:.5 f5:.5 c5:1 f5:1 | bb5:3 -:1';
const TUNE = seq(A, A2), CH1 = line('Bb Eb Ab F Bb Gm Cm F'), CH2 = line('Gb Ab Bb/D F Bb Cm F Bb'), CH = [...CH1, ...CH2];
/* over it the last time: one long line that only climbs and falls by steps */
const HIGH = 'd6:4 | eb6:4 | eb6:2 c6:2 | c6:4 | d6:4 | d6:2 bb5:2 | c6:4 | c6:2 a5:2 | db6:4 | eb6:2 c6:2 | d6:4 | c6:4 | d6:4 | eb6:4 | c6:2 a5:2 | bb5:3 -:1';
/* the other subject, broad, in G minor: a street seen from its shady side */
const SHADE = 'g4:3 bb4:1 | eb5:2 d5:1 bb4:1 | d5:3 f5:1 | c5:4 | g4:2 bb4:1 d5:1 | g5:2 f5:1 eb5:1 | eb5:1.5 c5:.5 ab4:2 | a4:2 f#4:2 | bb4:3 d5:1 | eb5:2 g5:2 | f5:1.5 eb5:.5 c5:1 a4:1 | d5:3 bb4:1 | g5:2 bb5:2 | g5:1 eb5:1 c5:2 | ab5:2 eb5:1 c5:1 | f5:2 a5:2';
const SHADE_CH = line('Gm Eb Bb F Gm Eb Ab D Gm Cm F Bb Eb Cm Ab F');
/* what goes under: cellos thrown at the string in eighths, drums at a walk */
const run = (c) => { const r = from(c.bass, 36), f = tones(c, r + 4, 3), v = c.bass === c.root ? r + 7 : f[1], h = r + 12; return `${nm(r)}!:.5 ${nm(r)} ${nm(v)} ${nm(r)} ${nm(h)}! ${nm(r)} ${nm(v)} ${nm(h)}`; };
const stab = (c) => { const x = up(c, 59, 2); return `-:.5 ${x}:.5 -:.5 ${x}:.5 -:.5 ${x}:.5 ${x}':.5 ${x}:.5`; };
const quill = (c) => { const t = tones(c, 60, 4).map(nm); return `${t[0]}:.5 ${t[1]} ${t[2]} ${t[3]} ${t[2]} ${t[1]} ${t[2]} ${t[1]}`; };
const punch = (c, lo, n) => { const x = up(c, lo, n); return `${x}!:1.5 ${x}:.5 ${x}:1.75 -:.25`; };
const WALK = "c2!:1.5 c2':.5 c2:1 c2':.5 c2':.5", SIDE = "-:1 c4:.5 c4':.25 c4':.25 -:1 c4:.5 c4':.5", SIDE2 = "c4':.5 c4':.25 c4':.25 c4:.5 c4':.25 c4':.25 c4':.5 c4':.25 c4':.25 c4!:.5 c4':.5";
const kettle = (c) => `${nm(from(c.bass, 40))}!:3 ${nm(from(c.bass, 40))}:.5 ${nm(from(c.bass, 40))}:.5`;
const RISE = line('Gb Gb Ab Ab Bb Bb F F'), RISE_T = 'gb4:1 eb5:1.5 db5:.5 bb4:1 | db5:4 | ab4:1 f5:1.5 eb5:.5 c5:1 | eb5:4 | bb4:1 g5:1.5 f5:.5 d5:1 | f5:4 | f5:2 a5:2 | c6:3.5 -:.5';
// 104, four in a bar, 92 bars, 3:32: the drums (8); the tune low (16); the tune in the trumpets, everybody in (16); the shady side (16); the climb (8); the
// tune with the high line over it (16); and twelve bars in which the city is let be heard
const LULL = line('Bb Eb Ab F Bb Gm Cm F Bb Bb Bb Bb');
const dayA = {
  name: 'The capital by day: brass and drums', where: 'Trumpets and horns over marching drums. A tune with a great leap in it.', key: 'B flat', bpm: 104, bar: 4, gain: 0.56, beats: 368, cycle: 2, coast: true, big: true, marks: [0, 32, 96, 160, 224, 256, 320],
  staves: [
    /* the ground */
    ['gd', 0.5, seq(rep(WALK, 8), rep(WALK, 16), rep(WALK, 16), 64, rep(WALK, 8), rep(WALK, 16), "c2:4", rep("c2':4", 11))],
    ['sn', 0.4, seq(16, rep(SIDE, 4), rep(SIDE, 16), rep(SIDE2, 16), 64, rep(SIDE, 4), rep("c4':.25", 64), rep(SIDE2, 16), 48)],
    ['vcs', 0.48, seq(rep(run(CH[0]), 6), rep(run(CH[3]), 2), each(CH, run), each(CH, run), each(SHADE_CH, (c) => `${bass(c, 36)}:1.5 ${bass(c, 36)}':.5 ${bass(c, 36)}:1 -:1`), each(RISE, run), each(CH, run), 48)],
    ['cb', 0.48, seq(16, hold([...line('Bb Bb F F'), ...CH, ...CH], 4, (c) => bass(c, 29)), hold(SHADE_CH, 4, (c) => bass(c, 29)), hold([...RISE, ...CH], 4, (c) => bass(c, 29)), hold(LULL, 4, (c) => bass(c, 29))), { a: 0.09 }],
    ['hc', 0.26, seq(32, each(CH, quill), 64, each(SHADE_CH, quill), 144)],
    /* the calls that begin it */
    ['hn', 0.81, seq(8, 'bb3:1 g4:3 | f4:4 | -:4 | -:4 | f3+c4:4 | f3+a3+c4:3.5 -:.5', 336), {}],
    ['tr', 0.69, seq(16, 'd5:1 bb5:2 a5:.5 f5:.5 | g5:3 -:1', 344), {}],
    ['cw', 0.44, seq(24, 'c4:8', 56, 'c4:8', 120, 32, 'c4:8', 112)],
    /* the tune low, and then in the light */
    ['hn', 0.9, seq(32, tr(TUNE, -12), 272), { on: [0], a: 0.05 }], ['vc', 0.34, seq(32, hold(CH, 4, (c) => up(c, 46, 2)), 272), { on: [0], a: 0.15 }],
    ['va', 0.87, seq(32, tr(TUNE, -12), 272), { on: [1] }], ['tb', 0.48, seq(32, 32, each(CH2, (c) => punch(c, 46, 2)), 272), { on: [1] }],
    ['vns', 0.34, seq(32, each(CH, stab), 272)],
    ['tr', 0.9, seq(96, TUNE, 208), { a: 0.03, r: 0.14 }], ['vn', 0.74, seq(96, TUNE, 208), { a: 0.05, r: 0.18 }],
    ['hn', 0.53, seq(96, hold(CH, 4, (c) => up(c, 53, 2)), 208)], ['tb', 0.53, seq(96, each(CH, (c) => punch(c, 46, 2)), 208), { a: 0.03, r: 0.12 }],
    ['tu', 0.48, seq(96, hold(CH, 4, (c) => bass(c, 34)), 208)], ['va', 0.4, seq(96, each(CH, (c) => { const x = up(c, 58, 2); return `${x}:2 ${x}:2`; }), 208)],
    ['tp', 0.53, seq(96, each(CH, kettle), 64, 32, each(CH, kettle), 48)], ['cy', 0.48, seq(96, 'c4:32 c4:32', 64, 32, 'c4:32 c4:24 c4:8', 48)],
    /* the shady side */
    ['vn', 0.67, seq(160, SHADE, 144), { on: [0], a: 0.08 }], ['va', 0.83, seq(160, tr(SHADE, -12), 144), { on: [1], a: 0.08 }], ['ob', 0.4, seq(192, SHADE.split('|').slice(8).join('|'), 144), { on: [1] }],
    ['va', 0.31, seq(160, hold(SHADE_CH, 4, (c) => up(c, 53, 2)), 144), { on: [0], a: 0.2 }], ['vc', 0.37, seq(160, hold(SHADE_CH, 4, (c) => up(c, 46, 2)), 144), { a: 0.2 }],
    ['hn', 0.34, seq(192, hold(SHADE_CH.slice(8), 4, (c) => up(c, 55, 2)), 144), { a: 0.2 }], ['gd', 0.32, seq(192, rep("c2':4", 8), 144)],
    /* the climb, and the whole of it */
    ['hn', 0.81, seq(224, tr(RISE_T, -12), 112)], ['tr', 0.78, seq(240, RISE_T.split('|').slice(4).join('|'), 112), { a: 0.04 }], ['va', 0.48, seq(224, hold(RISE, 4, (c) => up(c, 60, 2)), 112), { swell: 1.3 }], ['tb', 0.48, seq(224, hold(RISE, 4, (c) => up(c, 46, 2)), 112)], ['roll', 0.48, seq(248, 'f2:8', 112)],
    ['tr', 0.95, seq(256, TUNE, 48), { a: 0.03, r: 0.14 }], ['hn', 0.94, seq(256, tr(TUNE, -12), 48), { a: 0.04 }], ['vn', 0.62, seq(256, HIGH, 48), { a: 0.07 }],
    ['va', 0.48, seq(256, each(CH, (c) => { const x = up(c, 58, 2); return `${x}:1.5 ${x}:.5 ${x}:2`; }), 48)], ['tb', 0.59, seq(256, each(CH, (c) => punch(c, 46, 2)), 48), { a: 0.03, r: 0.12 }], ['tu', 0.56, seq(256, hold(CH, 4, (c) => bass(c, 34)), 48)],
    /* and it lets go */
    ['va', 0.34, seq(320, hold(LULL, 4, (c) => up(c, 55, 2))), { a: 0.4, r: 0.6 }], ['hn', 0.52, seq(328, 'bb3:1 g4:1.5 f4:.5 d4:1 | f4:4 | -:8 | -:4 | bb3:1 g4:1.5 f4:.5 d4:1 | d4:4 | -:12'), { a: 0.1, r: 0.4 }],
    ['hp', 0.4, seq(320, each(LULL, (c) => { const t = tones(c, 46, 4).map(nm); return `${t[0]}:.5 ${t[1]} ${t[2]} ${t[3]}:2.5`; }))],
  ],
};

/* ---------------- the strings' tune ---------------- */
const B1 = 'd5:1 b5:2 | a5:2 f#5:1 | g5:1 a5:1 b5:1 | c#6:2 a5:1 | d6:2 c#6:1 | b5:2 g5:1 | e5:1 g5:1 b5:1 | a5:3', B2 = 'd5:1 b5:2 | a5:2 f#5:1 | g5:1 c6:2 | b5:2 d6:1 | e6:2 b5:1 | d6:1 b5:1 g5:1 | c#6:1 b5:1 a5:1 | d6:2 -:1';
const B3 = 'd5:2 f5:1 | bb5:3 | c6:2 bb5:1 | g5:3 | a5:2 f5:1 | c6:3 | bb5:1 a5:1 g5:1 | a5:3', B4 = 'f5:1 bb5:1 d6:1 | e6:2 c6:1 | d6:2 a5:1 | f#5:3 | g5:1 b5:1 e6:1 | d6:2 b5:1 | a5:1 b5:1 c#6:1 | d6:2 -:1';
const SWING = seq(B1, B2, B3, B4), SW1 = line('D D G A Bm G Em A D D C G/B Em G A D'), SW2 = line('Bb Bb C C Dm F Gm A Bb C D D Em G A D'), SW = [...SW1, ...SW2];
const LILT = 'b3:2 d4:1 | f#4:3 | g4:2 f#4:1 | d4:3 | a3:2 d4:1 | f#4:2 e4:1 | e4:3 | c#4:3 | b3:1 e4:1 g4:1 | g4:2 f#4:1 | d4:2 b3:1 | g4:3 | f#4:2 e4:1 | c#4:2 a#3:1 | b3:3 | b3:2 -:1', LI = line('Bm Bm G G D D A A Em Em G G F# F# Bm Bm');
const step = (c) => `${bass(c, 36)}!:1 -:2`, hop = (c) => { const x = up(c, 60, 2); return `-:1 ${x}:.5 -:.5 ${x}':.5 ${x}':.5`; }, spin = (c) => { const t = tones(c, 62, 4).map(nm); return `${t[0]}:.5 ${t[2]} ${t[1]} ${t[3]} ${t[2]} ${t[1]}`; }, whirl = (c) => { const t = tones(c, 50, 3).map(nm); return `${t[0]}!:.5 ${t[1]}' ${t[2]}' ${t[0]} ${t[1]}' ${t[2]}'`; };
const BEAT = "c2!:2 c2':1", TAP = "-:1 c4':.5 -:.5 c4':.5 c4':.5", B_IN = line('D D D D G G A A'), B_OUT = line('D D G G D D A A D D G G D D D D');
// 176, three in a bar and one to a stride, 152 bars, 2:35: eight bars to find the step; the tune (32) in the violins; again with horns answering (32); a darker turn
// (32), the cellos and then the violins; the tune with all of them (32); and sixteen bars that thin out
const dayB = {
  name: 'The capital by day: strings in three', where: 'Fast strings in a swinging three, horns answering. More dance than march.', key: 'D', bpm: 176, bar: 3, gain: 0.55, beats: 456, cycle: 2, coast: true, big: true, marks: [0, 24, 120, 216, 312, 408],
  staves: [
    ['cp', 0.67, seq(each([...B_IN, ...SW, ...SW, ...LI, ...LI, ...SW, ...B_OUT], step))], ['cb', 0.42, seq(24, hold([...SW, ...SW], 3, (c) => bass(c, 29)), 96, hold(SW, 3, (c) => bass(c, 29)), 48), { a: 0.07 }],
    ['vcs', 0.42, seq(12, each(B_IN.slice(4), whirl), each(SW, whirl), each(SW, whirl), 48, each(LI, whirl), each(SW, whirl), 48)],
    ['vns', 0.42, seq(12, each(B_IN.slice(4), hop), each(SW, hop), 96, each(LI, hop), each(LI, hop), 96, 48)],
    ['gd', 0.35, seq(12, rep(BEAT, 4), rep(BEAT, 32), rep(BEAT, 32), rep("c2':3", 32), rep(BEAT, 32), 48)], ['sn', 0.37, seq(24, 48, rep(TAP, 16), rep(TAP, 32), 48, rep(TAP, 16), rep(TAP, 32), 48)],
    ['hc', 0.31, seq(each(B_IN, spin), 96, 96, each(LI, spin), each(LI, spin), 96, each(B_OUT, spin)), { on: [0] }], ['hp', 0.35, seq(each(B_IN, spin), 96, 96, each(LI, spin), each(LI, spin), 96, each(B_OUT, spin)), { on: [1] }],
    ['vn', 0.9, seq(24, SWING, 336), { a: 0.045, r: 0.14 }], ['va', 0.3, seq(24, each(SW, (c) => `${up(c, 55, 2)}:3`), 336), { a: 0.1 }],
    ['vn', 0.75, seq(120, SWING, 240), { a: 0.045, r: 0.14 }], ['va', 0.7, seq(120, tr(SWING, -12), 240), { a: 0.05, r: 0.14 }],
    /* what the horns answer: into the bars where the tune holds its breath, and then under it */
    ['hn', 0.68, seq(120, '-:3 | -:1 d4:1 f#4:1 | b3:3 | -:1 e4:1 c#4:1 | d4:3 | -:1 d4:1 g4:1 | g4:2 e4:1 | e4:1 c#4:1 a3:1 | f#4:3 | -:1 d4:1 f#4:1 | e4:3 | d4:3 | g4:3 | -:1 g4:1 d4:1 | e4:3 | f#4:2 -:1 | d4:2 f4:1 | f4:1 d4:1 bb3:1 | e4:3 | e4:1 c4:1 g3:1 | f4:3 | f4:1 c4:1 a3:1 | d4:3 | e4:1 c#4:1 a3:1 | f4:3 | g4:3 | f#4:3 | d4:1 f#4:1 a3:1 | g4:3 | d4:3 | e4:3 | d4:2 -:1', 240)],
    ['cw', 0.42, seq(108, 'c4:12', 180, 'c4:12', 144)], ['cy', 0.42, seq(120, 'c4:48 c4:48', 96, 'c4:48 c4:24 c4:24', 48)],
    /* the darker turn */
    ['vc', 0.95, seq(216, LILT, 192), { a: 0.07 }], ['vn', 0.81, seq(264, tr(LILT, 12), 144), { a: 0.06 }], ['va', 0.36, seq(264, hold(LI, 3, (c) => up(c, 57, 2)), 144), { a: 0.15 }], ['hn', 0.35, seq(264, hold(LI, 3, (c) => up(c, 54, 1)), 144), { a: 0.15 }], ['ob', 0.39, seq(240, tr(LILT.split('|').slice(8).join('|'), 12), 192), { on: [1] }], ['roll', 0.42, seq(300, 'a2:12', 144)],
    /* everybody */
    ['vn', 0.9, seq(312, SWING, 48), { a: 0.04, r: 0.14 }], ['va', 0.76, seq(312, tr(SWING, -12), 48), { a: 0.05, r: 0.14 }], ['tr', 0.76, seq(312, 48, tr(seq(B3, B4), -12), 48), { a: 0.03, r: 0.12 }], ['tr', 0.49, seq(312, each(SW1, (c) => `${up(c, 66, 1)}!:1 -:2`), 48, 48), { a: 0.02, r: 0.12 }],
    ['hn', 0.6, seq(312, hold(SW, 3, (c) => up(c, 54, 2)), 48), { a: 0.05 }], ['tb', 0.52, seq(312, each(SW, (c) => `${up(c, 45, 2)}!:1 -:1 ${up(c, 45, 2)}':1`), 48), { a: 0.03, r: 0.1 }], ['tu', 0.49, seq(312, hold(SW, 3, (c) => bass(c, 34)), 48)], ['tp', 0.5, seq(312, each(SW, (c) => `${nm(from(c.bass, 40))}!:2 ${nm(from(c.bass, 40))}':1`), 48)],
    ['vn', 0.36, seq(408, 'd5:1 b5:2 | a5:2 f#5:1 | g5:6 | f#5:6 | e5:6 | d5:1 b5:2 | a5:2 f#5:1 | g5:6 | f#5:9 -:3'), { a: 0.12, r: 0.4 }], ['va', 0.32, seq(408, hold(B_OUT, 3, (c) => up(c, 54, 2))), { a: 0.3, r: 0.5 }],
  ],
};

/* ---------------- after dark ---------------- */
const N1 = 'bb4:1 g5:1.5 f5:.5 d5:1 | eb5:1 g5:1 bb5:2 | ab5:1.5 g5:.5 f5:1 eb5:1 | f5:3 d5:1 | bb4:1 g5:1.5 f5:.5 d5:1 | d5:.5 f5:.5 bb5:1.5 a5:.5 g5:1 | g5:1 eb5:1 c5:.5 d5:.5 eb5:1 | f#5:3 -:1';
const N2 = 'bb5:1.5 ab5:.5 gb5:1 db5:1 | ab5:1.5 gb5:.5 eb5:1 c5:1 | f5:1 d5:1 f5:1 bb5:1 | a5:3 f#5:1 | bb4:1 g5:1.5 f5:.5 d5:1 | eb5:1 g5:1 c6:1.5 bb5:.5 | a5:1 g5:.5 f5:.5 c5:1 a4:1 | g4:3 -:1';
const NC1 = line('Gm Eb Ab Dm Gm Bb Cm D'), NC2 = line('Ebm Ab Bb/D D Gm Cm F Gm'), NC = [...NC1, ...NC2], GM = line('Gm')[0], N_END = line('Gm Eb Ab Dm Gm Eb Gm Gm');
/* the pulse: three, three and two, low, plucked and thrown; and a drum that is a heart */
const limp = (c) => { const r = from(c.bass, 36), v = nm(from(c.set[2], r + 3)); return `${nm(r)}!:.75 ${nm(r)}':.75 ${v}:.5 ${nm(r)}:.75 ${v}':.75 ${nm(r + 12)}':.5`; }, HEART = "c2:.75 c2':2.25 c2':1";
const drip = (c) => { const t = tones(c, 67, 3).map(nm); return `-:.5 ${t[2]}':.5 -:1 ${t[1]}':.5 ${t[0]}':.5 -:1`; };
// 88, four in a bar, 76 bars, 3:27: the pulse (4); the tune from one horn (16); from the violas and violins, low, with the brass breathing under them (16); the shady side from a cello and a clarinet, over water (16); the
// tune's second half, all of them (8), and its first (8); and eight bars of the pulse going away
const nightA = {
  name: 'The capital after dark', where: 'The brass tune over a dark, limping pulse: horns, violas, drums a long way down.', key: 'G minor', bpm: 88, bar: 4, gain: 0.62, beats: 304, cycle: 2, coast: true, big: true, marks: [0, 16, 80, 144, 208, 272],
  staves: [
    ['vcs', 0.5, seq(rep(limp(GM), 4), each(NC, limp), each(NC, limp), each(SHADE_CH, limp), each([...NC2, ...NC1], limp), each(N_END.slice(0, 4), limp), 16)], ['cp', 0.62, seq(rep(limp(GM), 2), 8, 128, each(SHADE_CH, limp), 64, each(N_END, limp))],
    ['gd', 0.46, rep(HEART, 76)], ['cb', 0.56, seq(hold([GM, GM, GM, GM, ...NC, ...NC, ...SHADE_CH, ...NC2, ...NC1, ...N_END], 4, (c) => bass(c, 29))), { a: 0.14, r: 0.4 }],
    ['hc', 0.42, seq(8, each([GM, GM, ...NC], drip), 64, each(SHADE_CH, drip), 64, each(N_END, drip))],
    ['hn', 0.72, seq(16, tr(seq(N1, N2), -12), 224), { on: [0], a: 0.08, r: 0.3 }], ['vc', 0.7, seq(16, tr(N1, -12).replace('bb4:2', 'eb4:2').replace('bb4:1.5 a4:.5', 'd4:1.5 a3:.5'), 32, 224), { on: [1], solo: true, a: 0.1 }], ['hn', 0.72, seq(48, tr(N2, -12), 224), { on: [1], a: 0.08 }],
    ['va', 0.42, seq(16, hold(NC, 4, (c) => up(c, 50, 2)), 224), { a: 0.35, r: 0.5 }],
    ['va', 0.8, seq(80, tr(seq(N1, N2), -12), 160), { a: 0.08, r: 0.24 }], ['vn', 0.67, seq(80, 32, N2, 160), { a: 0.08, r: 0.24 }], ['vn', 0.5, seq(80, tr(N1, -12), 192), { a: 0.1 }], ['tb', 0.39, seq(80, hold(NC, 4, (c) => up(c, 45, 2)), 160), { a: 0.2, swell: 1.25 }], ['hn', 0.39, seq(80, hold(NC, 4, (c) => up(c, 55, 1)), 160), { a: 0.2 }],
    ['vc', 0.86, seq(144, tr(SHADE.split('|').slice(0, 8).join('|'), -12), 128), { solo: true, a: 0.1, r: 0.35 }], ['cl', 0.72, seq(176, SHADE.split('|').slice(8).join('|'), 96), { a: 0.09, r: 0.3 }], ['va', 0.29, seq(144, hold(SHADE_CH, 4, (c) => up(c, 53, 2)), 96), { a: 0.4, r: 0.5 }], ['hp', 0.34, seq(144, each(SHADE_CH, quill), 96)],
    ['cw', 0.4, seq(196, 'c4:12', 96)], ['cy', 0.34, seq(208, 'c4:32 c4:32', 32)], ['roll', 0.38, seq(200, 'd3:8', 96)],
    ['vn', 0.83, seq(208, N2, N1, 32), { a: 0.06, r: 0.22 }], ['hn', 0.8, seq(208, tr(seq(N2, N1), -12), 32), { a: 0.06 }], ['va', 0.48, seq(208, each([...NC2, ...NC1], (c) => { const x = up(c, 56, 2); return `${x}:1.5 ${x}:.5 ${x}:2`; }), 32)], ['tb', 0.48, seq(208, hold([...NC2, ...NC1], 4, (c) => up(c, 45, 2)), 32)], ['tu', 0.48, seq(208, hold([...NC2, ...NC1], 4, (c) => bass(c, 34)), 32)],
    ['tp', 0.42, seq(208, each([...NC2, ...NC1], (c) => `${nm(from(c.bass, 40))}:.75 ${nm(from(c.bass, 40))}':3.25`), 32)],
    ['vn', 0.34, seq(272, 'bb4:1 g5:1.5 f5:.5 d5:1 | eb5:4 | -:8 | d5:8 | -:8'), { solo: true, a: 0.2, r: 0.8 }],
  ],
};

/* ---------------- where the country opens ---------------- */
// An opening of eight seconds out of one low note, the tune whole and at its broadest, eight bars of coming down, and then (`back`) the quiet that is there before
// it and stays after it: one held note, a harp, now and then a horn far off. 92, 51 bars: 12 beats, 64, 32, and 96 that go round
const OP = 12, SET = line('Bb Eb Bb F Gm Eb Bb Bb'), REST = line('Bb Bb Eb Eb Bb Bb F F Gm Gm Eb Eb Bb Bb Ab Ab Eb Eb F F Bb Bb Bb Bb');
const wave = (c) => { const t = tones(c, 46, 5).map(nm); return `${t[0]}:.5 ${t[1]} ${t[2]} ${t[3]} ${t[4]} ${t[3]} ${t[2]} ${t[1]}`; };
const lipA = {
  name: 'Where the country opens: brass', where: 'One low note at the cliff top, eight seconds of climbing, and then the whole orchestra. It settles after a minute.', key: 'B flat', bpm: 92, bar: 4, gain: 0.6, beats: 204, back: 108, cycle: 2, coast: true, big: true, marks: [0, 12, 44, 76, 108, 156],
  staves: [
    ['cb', 0.34, seq('bb1:12', 192), { a: 1.2, swell: 2.6 }], ['tu', 0.3, seq(4, 'bb1:4 f2:4', 192), { a: 0.8, swell: 2 }], ['roll', 0.71, seq(2, 'bb2:10', 192)], ['cw', 0.8, seq('c4:12', 192)],
    ['va', 0.34, seq(4, 'f4+bb4:4 f4+c5:4', 192), { a: 0.6, swell: 2.4 }], ['hn', 0.69, seq(2, 'bb3:2 f4:4 c4:1 f4:3', 192), { a: 0.12, swell: 1.4 }], ['vn', 0.51, seq(6, 'f4:.5 g4 a4 bb4 c5 d5 eb5 f5 g5! a5! bb5! c6!', 192), { a: 0.03, r: 0.1, swell: 1.2 }], ['hp', 0.69, seq(8, 'f3:.25 a3 c4 eb4 f4 a4 c5 eb5 f5 a5 c5 eb5 f5 a5 c6:.5', 192)],
    ['gd', 0.58, seq(8, "c2':1 c2:1 c2:.5 c2:.5 c2!:.5 c2!:.5", rep(WALK, 16), 'c2:4', rep("c2':4", 7), 96)], ['sn', 0.4, seq(12, rep(SIDE2, 16), 32, 96)], ['cy', 0.58, seq(12, 'c4:32 c4:16 c4:16', 'c4:4', 28, 96)],
    ['tr', 0.95, seq(12, TUNE, 128), { a: 0.03, r: 0.14 }], ['hn', 0.93, seq(12, tr(TUNE, -12), 128), { a: 0.04 }], ['vn', 0.64, seq(12, HIGH, 128), { a: 0.06 }], ['va', 0.5, seq(12, each(CH, (c) => { const x = up(c, 58, 2); return `${x}:1.5 ${x}:.5 ${x}:2`; }), 128)],
    ['tb', 0.61, seq(12, each(CH, (c) => punch(c, 46, 2)), 128), { a: 0.03, r: 0.12 }], ['tu', 0.58, seq(12, hold(CH, 4, (c) => bass(c, 34)), 128)], ['cb', 0.53, seq(12, hold(CH, 4, (c) => bass(c, 29)), 128)], ['vcs', 0.5, seq(12, each(CH, run), 128)], ['tp', 0.58, seq(12, each(CH, kettle), 128)],
    ['vn', 0.5, seq(76, 'd5:4 | eb5:4 | d5:4 | c5:4 | bb4:4 | g4:4 | f4:8', 96), { a: 0.2, r: 0.6 }], ['va', 0.5, seq(76, hold(SET, 4, (c) => up(c, 55, 2)), 96), { a: 0.25, r: 0.6 }], ['hn', 0.5, seq(76, 8, 'bb3:1 g4:1.5 f4:.5 d4:1 | c4:4 | -:4 | -:4 | bb3:8', 96), { a: 0.12, r: 0.5 }], ['cb', 0.44, seq(76, hold(SET, 4, (c) => bass(c, 29)), 96), { a: 0.2, r: 0.6 }], ['hp', 0.5, seq(76, each(SET, wave), 96)],
    /* the quiet */
    ['cb', 0.47, seq(108, hold(REST, 4, (c) => bass(c, 29))), { a: 0.8, r: 1.4 }], ['vn', 0.34, seq(108, 'f5:16 d5:16', 8, 'bb4:8 eb5:16 c5:8 d5:16', 8), { solo: true, a: 1.8, r: 2.6 }], ['va', 0.34, seq(108, hold(REST, 4, (c) => up(c, 53, 2))), { a: 1.4, r: 2 }],
    ['hp', 0.65, seq(108, 8, 'bb3:1 g4:1.5 f4:.5 d4:5', 8, 'f3:1 c4:1 f4:6', 8, 'eb4:1 g4:1 bb4:6', 8, 'ab3:1 eb4:1 c5:6', 8, 'f4:1 c5:7', 'bb3:1 g4:1.5 f4:.5 d4:5', 8), { on: [0] }], ['hp', 0.65, seq(108, 'bb2:1 f3:1 d4:6', 8, 'eb3:1 bb3:1 g4:6', 8, 'g3:1 d4:1 bb4:6', 24, 'eb3:1 bb3:1 g4:6', 8, 'bb3:1 g4:1.5 f4:.5 d4:13'), { on: [1] }],
    ['hn', 0.44, seq(108, 40, 'bb3:1 g4:1.5 f4:.5 d4:5', 48), { on: [1], a: 0.25, r: 0.9 }],
  ],
};
// 150, three in a bar: 21 beats to open, the tune (96), twelve bars down (36), and 96 that go round
const SB = line('D D G G D D A A G G D D'), RB = line('D D D D G G G G D D D D A A A A Bm Bm Bm Bm G G G G C C G G D D D D');
const lipB = {
  name: 'Where the country opens: strings', where: 'The same moment, led by strings in three: harp and violins lift off, and the horns come in under them. It settles after a minute.', key: 'D', bpm: 150, bar: 3, gain: 0.68, beats: 249, back: 153, cycle: 2, coast: true, big: true, marks: [0, 21, 69, 117, 153, 201],
  staves: [
    ['cb', 0.28, seq('d2:21', 228), { a: 1.4, swell: 2.4 }], ['va', 0.3, seq(3, 'a3+d4:6 b3+e4:6 c#4+e4:6', 228), { a: 0.7, swell: 2 }], ['vn', 0.34, seq(6, 'a4:3 b4:3 c#5:3 d5:1 e5:1 f#5:1 g5:.5 a5 b5! c#6! d6! c#6!', 228), { a: 0.08, r: 0.14, swell: 1.4 }], ['hp', 0.42, seq(3, each(line('D G A'), (c) => { const t = tones(c, 50, 6).map(nm); return `${t.join(':.5 ')}:.5 ${t.slice().reverse().join(':.5 ')}:.5`; }), 228)], ['cw', 0.69, seq(3, 'c4:18', 228)], ['hn', 0.57, seq(9, 'd4:6 e4:6', 228), { a: 0.3, swell: 1.5 }], ['roll', 0.44, seq(12, 'a2:9', 228)],
    ['vn', 0.94, seq(21, SWING, 132), { a: 0.045, r: 0.16 }], ['va', 0.85, seq(21, tr(SWING, -12), 132), { a: 0.05, r: 0.16 }], ['hn', 0.61, seq(21, hold(SW, 3, (c) => up(c, 54, 2)), 132), { a: 0.07 }], ['tr', 0.69, seq(21, 48, tr(seq(B3, B4), -12), 132), { a: 0.04 }],
    ['vcs', 0.5, seq(21, each(SW, whirl), 132)], ['cb', 0.51, seq(21, hold(SW, 3, (c) => bass(c, 29)), 132)], ['tb', 0.43, seq(21, hold(SW, 3, (c) => up(c, 45, 2)), 132)], ['hp', 0.45, seq(21, each(SW, spin), 132)], ['gd', 0.45, seq(21, rep(BEAT, 32), 132)], ['tp', 0.45, seq(21, each(SW, (c) => `${nm(from(c.bass, 40))}!:3`), 132)], ['cy', 0.5, seq(21, 'c4:48 c4:24 c4:24', 132)], ['tu', 0.42, seq(21, 48, hold(SW2, 3, (c) => bass(c, 34)), 132)],
    ['vn', 0.46, seq(117, 'f#5:6 | d5:6 | a4:1 f#5:2 | e5:3 | c#5:6 | b4:6 | a4:6', 96), { a: 0.2, r: 0.6 }], ['va', 0.46, seq(117, hold(SB, 3, (c) => up(c, 54, 2)), 96), { a: 0.25, r: 0.6 }], ['cb', 0.44, seq(117, hold(SB, 3, (c) => bass(c, 29)), 96), { a: 0.2, r: 0.6 }], ['hp', 0.5, seq(117, each(SB, spin), 96)],
    ['cb', 0.44, seq(153, hold(RB, 3, (c) => bass(c, 29))), { a: 0.8, r: 1.4 }], ['vn', 0.34, seq(153, 'a5:24', 6, 'f#5:18 d5:24', 6, 'e5:12 d5:6'), { solo: true, a: 1.8, r: 2.4 }], ['va', 0.34, seq(153, hold(RB, 3, (c) => up(c, 54, 2))), { a: 1.4, r: 2 }],
    ['hp', 0.68, seq(153, 6, 'd4:1 b4:2 a4:3', 'g3:1 d4:1 b4:10', 6, 'a3:1 f#4:5', 'a3:1 e4:1 c#5:10 b3:1 f#4:1 d5:10', 'g3:1 b3:1 g4:10 c4:1 g4:5 b3:1 g4:5', 'd4:1 b4:2 a4:2 f#4:7')], ['hn', 0.42, seq(153, 66, 'd4:3 b3:3', 24), { on: [1], a: 0.4, r: 1 }],
  ],
};

export const GRAND = { 'coast-day-a': dayA, 'coast-day-b': dayB, 'coast-night-a': nightA, 'coast-lip-a': lipA, 'coast-lip-b': lipB };
/* what the game plays until he has chosen */
export const PICK = { day: 'coast-day-a', night: 'coast-night-a', lip: 'coast-lip-a' };

/* what is wrong with the scores as written, if anything (as coast-scores.js asks of its own) */
export const REACH = { vn: [55, 88], vns: [55, 84], vc: [34, 68], vcs: [34, 67], va: [48, 76], cb: [28, 48], cp: [34, 68], hn: [43, 77], tb: [40, 58], tr: [58, 84], tu: [29, 50], tp: [38, 52], roll: [38, 52], ob: [58, 84], cl: [50, 84], hc: [36, 84], hp: [38, 84], gd: [0, 127], sn: [0, 127], cy: [0, 127], cw: [0, 127] };
export function faults() {
  const bad = [], FIG = [9, 7, 4];
  for (const [id, P] of Object.entries(GRAND)) {
    if (P.beats % P.bar) bad.push(`${id}: ${P.beats} beats is not a whole number of bars`);
    for (const m of [...P.marks, P.back || 0]) if (m % P.bar || m >= P.beats) bad.push(`${id}: the mark at ${m} is not a bar line of it`);
    let figure = false;
    P.staves.forEach(([ins, , words, o], i) => {
      let p; try { p = parse(words); } catch (e) { bad.push(`${id} ${ins} (stave ${i}): ${e.message}`); return; }
      if (!REACH[ins]) { bad.push(`${id}: no instrument called ${ins}`); return; }
      if (Math.abs(p.beats - P.beats) > 1e-6) bad.push(`${id} ${ins} (stave ${i}): ${p.beats} beats in a piece of ${P.beats}`);
      if (o && o.on && o.on.some((l) => l >= P.cycle)) bad.push(`${id} ${ins} (stave ${i}): a time round the piece does not have`);
      for (const [at, ms] of p.rows) for (const m of ms) if (m < REACH[ins][0] || m > REACH[ins][1]) bad.push(`${id} ${ins} (stave ${i}): ${nm(m)} at beat ${at} is out of its reach`);
      const l = p.rows.filter((r) => r[1].length === 1).map((r) => r[1][0]); for (let k = 0; k + 4 <= l.length; k++) if (FIG.every((n, j) => l[k + 1 + j] - l[k] === n)) figure = true;
    });
    if (!figure) bad.push(`${id}: the coast’s figure is nowhere in it`);
  }
  return bad;
}
