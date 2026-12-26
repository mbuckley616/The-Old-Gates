// The challenge (backlog 3.8; Session 3598; Michael's B on DECISION #208: "a challenge setting with five steps from
// Novice to Master. It only changes damage"). One number of the world's row, `S.w.challenge`, changed by `setChallenge`
// and read by `harmFrom`, which `strike` (game/combat.js) asks once for every blow there is. What it changes is the
// health a blow takes and nothing else: what a guard pays for it, what staggers, parries and throws, an enemy's level,
// loot and gold are the same at every step. Two harms have no blow in them and
// ask for themselves: venom in the blood (game/venom.js, `theirs`) and what a lit school does as it lingers, a burn or a
// throw's landing (`sear`, game/schools.js, `yours`). Your own falls and drowning are nobody's, and never ask.
// The middle step is the game as it was before this. A new game's is chosen with the look (game/opening.js), and it can be
// changed at any time from the pause (ui/challenge.js). Jump-ins, the measuring fighter and the suites begin at the middle.
import { G } from './ctx.js';
import { S } from './state.js';

/* the factors are his; the names are the old game's; the lines are drafts */
export const CHALLENGE = [
  { id: 'novice', name: 'Novice', yours: 2, theirs: 0.5, line: 'You hit twice as hard. Enemies hit half as hard.' },
  { id: 'apprentice', name: 'Apprentice', yours: 1.5, theirs: 0.75, line: 'You hit half as hard again. Enemies hit a quarter softer.' },
  { id: 'adept', name: 'Adept', yours: 1, theirs: 1, line: 'The game as it was made.' },
  { id: 'expert', name: 'Expert', yours: 0.75, theirs: 1.5, line: 'You hit a quarter softer. Enemies hit half as hard again.' },
  { id: 'master', name: 'Master', yours: 0.5, theirs: 2, line: 'You hit half as hard. Enemies hit twice as hard.' },
];
export const MIDDLE = 2;
/* the step of a world: a number that is no step is the middle one */
export const stepOf = (w) => (CHALLENGE[w && w.challenge] ? w.challenge : MIDDLE);
export function setChallenge(n) { if (!CHALLENGE[n] || S.w.challenge === n) return false; S.w.challenge = n; G.emit('challenge', n); return true; }
/* what a blow's harm is multiplied by, by whose it is: yours, and theirs who fight on your side; or anyone else's */
export const yours = () => CHALLENGE[stepOf(S.w)].yours, theirs = () => CHALLENGE[stepOf(S.w)].theirs;
export const harmFrom = (att) => (att.team === 'player' || att.team === 'ally' ? yours() : theirs());
