// Who leads a raider (Session 4001). Michael, 28 Dec 2026: "I don't like the ship's boy ... It should be a dice roll what personality of captain you get. some may ask for more, some may be
// forgiving, some may be cruel and actually just kill you there." So each ship that comes for you has one of five, rolled off a stream of the ship and the day, and the same after a reload.
// You are meant to know which before a word is spoken: each has a build, a dress, a weapon, a voice, a way of standing over you, and a thing done from the rail as she comes within bowshot (`hail`).
//   `often`  how many of forty ships                 `fight`  what is their own in the kind they share (world/raidcrew.js, CAPTAIN)
//   `kind`   what sort of crew follows them: weak, fair or deadly (`STRENGTH`, world/raidcrew.js), which is what Mildred calls out (Session 4123). None: her own men, who are as they were
//   `key`    whose words, and whose price (game/raid-talk.js, `TERMS`)
//   `stand`  how they stand before one who is down    `hands`  and at their place on their own deck
//   `grip`   what is held, and `edge` where the light runs on it before a blow
//   `voice`  [whose recordings, how high], or null: she makes no sound at all (core/voicelist.js)
//   `kills`  asks for nothing. `deaf`: how often without a word first (game/raidyield.js, `kill`)
import { G } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { rng } from '../core/util.js';
import { LOOKS } from './ironhaven-folk-body.js';
import { AGAIN, row } from '../actors/mildred.js'; import { wear } from '../actors/mildred-queen.js';

const BLADE = [[0, 0, -0.35, 0, 0, -0.78, 0.05]], AXE = [[0, -0.23, -0.59, 0, -0.23, -0.77, 0.085], [0, -0.1, -0.6, 0, -0.1, -0.76, 0.075]], HEAD = [[0, 0, -0.52, 0, 0, -0.68, 0.09]];
/* ---- how each stands. Nothing here goes faster than a breath or a shiver: a held pose may turn a joint by less than a degree and a half a frame ---- */
/* the axe held out to your shoulder, at the end of a straight arm */
const LEVEL = (P) => { P.rw = 1; P.rh.set(0.16, 1.2, -0.5); P.rd.set(-0.1, -0.05, -1); P.lean = 0.06; P.head = -0.25; };
/* the blade back over his own shoulder, and the other hand out, open */
const PALM = (P, t) => { P.rw = 1; P.rh.set(0.26, 1.36, -0.16); P.rd.set(0.1, 0.85, 0.5); P.lw = 1; P.lh.set(-0.14, 1.02 + 0.012 * Math.sin(t * 1.4), -0.5); P.lean = 0.1; P.head = -0.25; };
/* leaning on the mace as on a stick */
const STICK = (P, t) => { const b = 0.006 * Math.sin(t * 1.2); P.rw = P.lw = 1; P.rh.set(0.1, 0.76 + b, -0.38); P.lh.set(0.0, 0.81 + b, -0.39); P.rd.set(0, -1, -0.12); P.lean = 0.3; P.crouch = 0.05; P.head = -0.4; };
/* the sword up before him in both hands, and shaking */
const SHAKE = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.07, 1.06 + 0.01 * Math.sin(t * 9), -0.42); P.rd.set(0, 0.8, -0.6); P.lh.set(-0.02, 1.0 + 0.01 * Math.sin(t * 9), -0.4); P.lean = -0.04; P.head = -0.1; };
/* an arm straight out, at the thing he wants */
const POINT = (P) => { P.lw = 1; P.lh.set(-0.1, 1.38, -0.6); P.rw = 1; P.rh.set(0.32, 0.92, -0.2); P.rd.set(-0.1, -0.35, -0.9); P.lean = 0.12; P.head = 0.05; };
/* nothing: the point of the blade by her foot, her head bent to look at you */
const QUIET = (P) => { P.rw = 1; P.rh.set(0.3, 0.9, -0.06); P.rd.set(0.1, -0.7, -0.68); P.lw = 0.6; P.lh.set(-0.26, 0.84, 0.02); P.lean = 0.02; P.head = -0.4; };
/* and a finger drawn once across her throat, a little slower than one would like */
const THROAT = (P, t, f) => { QUIET(P); const u = Math.min(1, (G.t - (f.hailT ?? G.t)) / 2.6), k = Math.max(0, Math.min(1, (u - 0.25) / 0.5)); P.lw = 1; P.lh.set(-0.1 + 0.2 * k, 1.47, -0.2); P.head = 0.12; };

const M = (o) => ({ skirt: 'tunic', hairStyle: 'short', ...o });
Object.assign(LOOKS, {
  reavergreedy: M({ tunic: 0x57304a, wear: { felt: 0x2b1d1a, sash: 0xb08a3a, scarf: 0xb08a3a }, trim: 0xb08a3a, beard: true, bulk: 1.46, shoulders: 1.12 }),
  reaverold: M({ tunic: 0x4d5150, wear: { cap: 0x47505a, shawl: 0x6b5a44 }, grey: true, old: true, beard: true, full: true, bulk: 0.98 }),
  /* the last captain's furs, on somebody half the size */
  reavernew: M({ tunic: 0x6b5a44, wear: { shawl: 0x8b8a88, scarf: 0x864f33 }, bulk: 0.84, shoulders: 0.88 }),
  reaverquiet: M({ robe: true, tunic: 0x141316, trim: 0x0c0c0e, woman: true, grey: true, hairStyle: 'long', wear: { shawl: 0x0e0e10 }, bulk: 0.94, shoulders: 0.98 }),
});

export const CAPTAINS = {
  /* he has done it for years, and thinks of it as trade */
  trade: { key: 'captain', kind: 'fair', often: 13, name: 'Raider Captain', look: 'reavercaptain', stand: LEVEL, grip: 'rogueaxe', edge: AXE, voice: ['outlaw', 0.94], hail: '“Stand still, and this goes quicker!” their captain calls.', fight: {} },
  /* he asks for half, and may be argued down */
  greedy: { key: 'greedy', kind: 'fair', often: 9, name: 'The Greedy Captain', look: 'reavergreedy', stand: PALM, sign: POINT, grip: 'roguefalchion', edge: BLADE, voice: ['outlaw2', 0.86], hail: 'A fat man in a hat is pointing at your ship. “What a lovely ship!” he shouts.', fight: { hp: 200, power: 15, posture: 95, fight: 2.0, run: 3.9, gap: [1.0, 1.9], scale: 1.12, gold: [110, 150] } },
  /* he was let go himself, once */
  old: { key: 'old', kind: 'weak', often: 6, name: 'The Old Captain', look: 'reaverold', stand: STICK, hands: STICK, grip: 'mace', edge: HEAD, voice: ['outlaw', 0.88], hail: 'Their captain is an old man, leaning on a mace. “Mind their heads!” he tells his bowmen.', fight: { hp: 150, power: 13, posture: 70, fight: 1.9, run: 3.6, gap: [1.2, 2.2], scale: 1.0, gold: [30, 50] } },
  /* captain since the last one fell in the sea */
  new: { key: 'new', kind: 'weak', often: 7, name: 'The New Captain', look: 'reavernew', stand: SHAKE, hands: SHAKE, grip: 'takensword', edge: BLADE, voice: ['outlaw2', 1.16], hail: 'Their captain is shouting something. The wind takes it. He looks relieved.', fight: { hp: 125, power: 12, posture: 55, fight: 2.4, run: 4.6, gap: [1.0, 2.2], scale: 0.99, gold: [40, 60] } },
  /* never rolled: Mildred, who tried to steal your ship at the quay (world/quayraid.js, whose boat she leads too), and who comes once more if the last bunk was given to Wilf (Session 4021).
     `lives`: no blow kills her, and none at the rail puts her in the sea; `talks`: beaten, she has something to say though you never refused her */
  mildred: { key: 'mildred', often: 0, name: 'Mildred', look: 'mildred_crew', dress: wear, stand: LEVEL, sign: POINT, grip: 'rogueaxe', edge: AXE, voice: ['woman', 0.95], lives: true, talks: true, hail: '“It’s me!” Mildred shouts from the black ship. “I want another go!”', fight: { hp: 290, power: 15, gold: [40, 60], ...row(AGAIN) } /* (how she fights is actors/mildred.js; Session 4061) */ },
  /* she asks for nothing. No horn, no shouting: the only quiet ship there is */
  quiet: { key: 'quiet', kind: 'deadly', often: 5, name: 'The Quiet Captain', look: 'reaverquiet', stand: QUIET, hands: QUIET, sign: THROAT, grip: 'duelblade', edge: BLADE, voice: null, silent: true, kills: true, deaf: 0.5, turned: 'A black sail has turned toward you. No horn sounds.', hail: 'Nobody on her is shouting. Their captain looks at you, and draws a finger across her throat.', fight: { hp: 190, power: 19, posture: 85, fight: 2.6, run: 4.8, gap: [0.6, 1.3], scale: 1.13, gold: [60, 90] } },
};
for (const id in CAPTAINS) CAPTAINS[id].id = id;
/* whose ship this is: of the ship and the day, so that a save opened again finds the same one at the rail */
export const rematch = (day = S.w.day) => !!flag('crew:wilf') && !flag('crew:rematch') && day - (Number(flag('crew:refused')) || 0) >= 2;   /* (two days: she had to get out of a cell, and find a boat) */
export function captainOf(q, day = S.w.day) { if (rematch(day)) return CAPTAINS.mildred; const R = rng('raid:captain:' + q.id + ':' + day + ':' + (S.w.seed || 0)); let n = R() * Object.values(CAPTAINS).reduce((a, c) => a + c.often, 0); for (const c of Object.values(CAPTAINS)) if ((n -= c.often) < 0) return c; return CAPTAINS.trade; }
