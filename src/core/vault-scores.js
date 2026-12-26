// The Vault of the Tide's music as it is written (Session 3649). His note of 26 Dec 2026, after playing it: "the music here is
// the slowed ironhaven theme it sounds like. It feels too uplifting for this - it should be more uncertain & cautious. Also, when
// the bell is rung and the water is draining, a specific song playing for that moment would be cool. It should go from cautious and
// atmospheric to grand and awe-inspiring, but not clearly uplifting." Written by hand, for this game, and taken from nothing; in
// wood-scores.js's form, played by the same conductor (core/wood.js) on the orchestra as it stands.
//
// THE HALL'S OWN FIGURE, in both: E flat, down a half step to D, up a fifth to A. E flat is the bells' own note
// (core/vaultsounds.js: 155.6 Hz, and the great one an octave under), so what a bell leaves hanging is where the tune begins; and
// the half step under it is never home, because nothing under it agrees where home is.
//
//   vault-still   the hall while its water is still. 48, no key: the floor under it is a fifth on D, then a tritone on E flat, a
//                 fifth on C sharp, a tritone on D; a reed says the figure or a piece of it and stops; more than half of it is one
//                 held note or nothing. Two times round before it is the same (a clarinet, then an oboe).
//   vault-drain   the water going, and only then: sixteen bars cut to the drain's own length (`T.SECS`), begun by the bell and over
//                 on the frame the water stops. The reed's figure over the same low fifth; then the horn has it on G, on B flat; the
//                 violins on A, on B, on D, each higher, over fifths laid on fifths; everybody at bar fifteen, as the last of the
//                 water leaves the floor: D, A and E, five octaves of them and no third anywhere, with the figure's half step
//                 at the very top (B flat to A). It is let go from there, and the first piece has the last of it.
//                 `clock`: it is laid against the hall's own clock and not its own (Wood.clock), so that a death, a pause or a
//                 save taken up half way finds it where the water is.
import { parse } from './battle-scores.js';
import { T } from '../world/ironhaven-vault-plan.js';

const seq = (...parts) => parts.map((p) => (typeof p === 'number' ? `-:${p}` : p)).join(' ');
const wave = (a, b, c, d) => `${a}:.5 ${b} ${c} ${d} ${c} ${d} ${c} ${b}`;

// ───────────── 1. the hall, its water still ─────────────
const still = {
  name: 'The Vault of the Tide: the still water', where: 'In the drowned hall under the lake. A few low notes, one reed, and long gaps.', key: 'none', bpm: 48, bar: 4, gain: 1, beats: 128, cycle: 2, marks: [0, 32, 64, 96],
  staves: [
    ['vc', 0.4, seq('d2+a2:11', 5, 'eb2+a2:9', 7, 'c#2+g#2:11', 5, 'd2+g#2:9', 7, 'd2+a2:11', 5, 'c2+f#2:9', 7, 'c#2+g#2:11', 5, 'eb2+a2:9', 7), { a: 2.2, r: 3 }],
    ['cl', 0.4, seq(6, 'eb4:3 d4:1.5 a4:4.5', 23, 'g#4:2 a4:1 f4:5', 24, 'eb4:3 d4:1.5 b3:4.5', 25, 'c5:2 b4:1 g#4:5', 16), { on: [0], a: 0.5, r: 1.4 }],
    ['ob', 0.32, seq(22, 'eb4:3 d4:1.5 a4:4.5', 25, 'c5:2 b4:1 f4:5', 28, 'eb4:3 d4:5', 28), { on: [1], a: 0.5, r: 1.4 }],
    ['bn', 0.36, seq(28, 'bb2:3 a2:6', 41, 'g#2:3 a2:1.5 eb3:5.5', 40), { a: 0.6, r: 1.6 }],
    /* glass: one struck note a long way off, and a string an octave over it */
    ['bell', 0.2, seq(17, 'a5:5', 34, 'g#5:5', 27, 'c6:5', 35)],
    ['harp', 0.3, seq(18.5, 'd5:2', 35.5, 'c#5:2', 26, 'f#5:2', 42)],
    ['vn', 0.2, seq(40, 'a5:10', 38, 'g#5:10', 30), { solo: true, a: 2.6, r: 3 }],
  ],
};

// ───────────── 2. the water going ─────────────
const Q = { C: wave('c3', 'g3', 'd4', 'g4'), B: wave('bb2', 'f3', 'c4', 'f4'), G: wave('g2', 'd3', 'a3', 'e4'), A: wave('a2', 'e3', 'b3', 'e4'), F: wave('f2', 'c3', 'g3', 'd4') };
const run = (a, b) => `${a}':.5 ${b}' ${a}' ${b}' ${a}' ${b}' ${a}' ${b}'`;
const drain = {
  name: 'The Vault of the Tide: the water going', where: 'Only while the water drains out of the hall, and exactly as long. From one low note to everybody.', key: 'D, with no third', bpm: 64 * 60 / T.SECS, bar: 4, gain: 1, beats: 64, cycle: 1, marks: [0], clock: true,
  staves: [
    /* bars 1 to 4: where the still water left off */
    ['vc', 0.42, seq('d2+a2:8 eb2+bb2:8', 48), { a: 1.6, r: 1.6 }],
    ['cl', 0.44, seq(3, 'eb4:3 d4:3', 1, 'eb4:2 d4:1 a4:4', 47), { a: 0.35, r: 0.9 }],
    /* 5 to 8: it has begun to run */
    ['vc', 0.54, seq(16, 'c2+g2:8 bb1+f2:8', 32), { a: 0.8, r: 1 }],
    ['hn', 0.42, seq(16, 'g3:3 f3:1 c4:4 | bb3:3 a3:1 d4:4', 32), { a: 0.2, r: 0.8 }],
    ['harp', 0.3, seq(16, Q.C, Q.C, Q.B, Q.B, 32)],
    ['vn', 0.3, seq(16, 'd4+g4:8 c4+f4:8', 32), { a: 1.4, r: 1 }],
    /* 9 to 12: the violins have it, and the floor under them walks */
    ['vc', 0.64, seq(32, 'g2+d3:8 a2+e3:8', 16), { a: 0.4, r: 0.7 }],
    ['vn', 0.56, seq(32, 'a4:3 g4:1 d5:4 | b4:3 a4:1 e5:4', 16), { a: 0.16, r: 0.6 }],
    ['harp', 0.42, seq(32, Q.G, Q.G, Q.A, Q.A, 16)],
    ['vcs', 0.36, seq(32, run('g2', 'd3'), run('g2', 'd3'), run('a2', 'e3'), run('a2', 'e3'), 16)],
    ['hn', 0.5, seq(32, 'd3+a3:8 e3+b3:8', 16), { a: 0.3, r: 0.7 }],
    ['choir', 0.3, seq(40, 'e4+b4:8', 16)],
    ['tp', 0.34, seq(32, 'g2:4 g2:4 a2:4 a2:2 a2:2', 16)],
    /* 13 and 14: the last step up */
    ['vc', 0.76, seq(48, 'f2+c3:8', 8), { a: 0.2, r: 0.4 }],
    ['vn', 0.7, seq(48, 'd5:3 c5:1 g5:4', 8), { a: 0.13, r: 0.4 }],
    ['vn', 0.56, seq(48, 'd4+g4:3 c4+g4:1 g4+d5:4', 8), { a: 0.16, r: 0.4 }],
    ['hn', 0.64, seq(48, 'f3+c4:8', 8), { a: 0.16, r: 0.4 }],
    ['tb', 0.44, seq(48, 'f2+c3+g3:8', 8), { a: 0.2, r: 0.4 }],
    ['harp', 0.5, seq(48, Q.F, Q.F, 8)],
    ['vcs', 0.5, seq(48, run('f2', 'c3'), run('f2', 'c3'), 8)],
    ['choir', 0.42, seq(48, 'c4+g4+d5:8', 8)],
    ['roll', 0.5, seq(50, 'd3:6', 8)],
    /* 15 and 16: the floor is bare. All of it, and let go from there */
    ['vc', 0.9, seq(56, 'd2+a2:8'), { a: 0.06, r: 0.5, swell: 0.4 }],
    ['vn', 0.86, seq(56, 'bb5:1.5 a5:6.5'), { a: 0.1, r: 0.5, swell: 0.6 }],
    ['vn', 0.7, seq(56, 'e4+a4+e5:8'), { a: 0.1, r: 0.5, swell: 0.4 }],
    ['hn', 0.76, seq(56, 'd3+a3+e4:8'), { a: 0.08, r: 0.5, swell: 0.4 }],
    ['tb', 0.56, seq(56, 'a2+d3+a3:8'), { a: 0.08, r: 0.5, swell: 0.35 }],
    ['choir', 0.5, seq(56, 'd4+a4+e5:7', 1)],
    ['harp', 0.6, seq(56, 'd2:.25 a2 e3 a3 e4 a4 e5:6.5')],
    ['tp', 0.66, seq(56, 'd3!:8')],
    ['bd', 0.6, seq(56, 'd1!:8')],
    ['bell', 0.4, seq(56, 'd4:8')],
  ],
};
export const VAULT = { 'vault-still': still, 'vault-drain': drain };
export const VAULT_KEYS = Object.keys(VAULT);
/* the hall's figure, as MIDI notes: E flat 4, D 4, A 4 */
export const FIGURE = [63, 62, 69];

/* what is wrong with the scores as written, if anything (as wood-scores.js asks of its own); and any major third over the bass of
   the last two bars of the drain, which is meant to have none */
export function faults() {
  const bad = [], RANGE = { vn: [55, 88], vc: [34, 68], vcs: [34, 67], hn: [43, 65], tb: [40, 58], tp: [40, 52], roll: [40, 52], bd: [0, 127], harp: [36, 84], bell: [48, 84], choir: [48, 79], ob: [58, 84], cl: [50, 84], bn: [36, 67] };
  for (const [id, P] of Object.entries(VAULT)) {
    let figure = false; if (P.beats % P.bar) bad.push(`${id}: ${P.beats} beats is not a whole number of bars`);
    P.staves.forEach(([ins, , words, o], i) => {
      let p; try { p = parse(words); } catch (e) { bad.push(`${id} ${ins}: ${e.message}`); return; }
      if (!RANGE[ins]) { bad.push(`${id}: no instrument called ${ins}`); return; }
      if (Math.abs(p.beats - P.beats) > 1e-6) bad.push(`${id} ${ins} (stave ${i}): ${p.beats} beats in a piece of ${P.beats}`);
      if (o && o.on && o.on.some((l) => l >= P.cycle)) bad.push(`${id} ${ins} (stave ${i}): a time round the piece does not have`);
      for (const [at, midis] of p.rows) for (const m of midis) { if (m < RANGE[ins][0] || m > RANGE[ins][1]) bad.push(`${id} ${ins}: ${m} is out of its reach`); if (P.clock && at >= 56 && (m - 38) % 12 === 4) bad.push(`${id} ${ins}: a major third at its end`); }
      const line = p.rows.filter((r) => r[1].length === 1).map((r) => r[1][0]); for (let k = 0; k + 3 <= line.length; k++) if (FIGURE.every((n, j) => line[k + j] === n)) figure = true;
    });
    if (!figure) bad.push(`${id}: the hall’s figure (E flat, D, A) is nowhere in it`);
  }
  return bad;
}
