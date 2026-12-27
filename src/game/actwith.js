// The first act's links with another weapon in the hand (Session 3775): `&with=bow`, `&with=staff` or `&with=wand` after any link whose id
// begins `act-`. The character is one who took that thing on the glass, and has what such a one would have by then: the skill a sword would
// have been raised to is that weapon's, and in place of the sword is the weapon's own step of the same iron or steel. `&with=sword`, or
// nothing, is the link as it always was. The long links keep rows of their own for each weapon, so that none goes on from another's save.
import { S, LAID, ITEMS, majorsFor, give, take, count, equip } from './state.js';

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
/* what stands in a sword's place, by the sword */
export const STEPS = {
  bow: { rusty_sword: 'worn_bow', iron_sword: 'hunting_bow', steel_sword: 'war_bow' },
  staff: { rusty_sword: 'old_staff', iron_sword: 'iron_staff', steel_sword: 'steel_staff' },
  wand: { rusty_sword: 'old_wand', iron_sword: 'iron_wand', steel_sword: 'steel_wand' },
};
const ARROWS = 60;   /* what an archer past the crypt has bought: six sheaves of Bram's */
export const withOf = (id) => { const w = query.get('with'); return String(id).startsWith('act-') && STEPS[w] ? w : null; };
/* the character begins with it laid on them */
export const makeWith = (make, w) => ({ ...make, laid: w, majors: majorsFor(w) });
/* and once the link's own setup has run, its swords are that weapon's */
export function rearm(w) {
  const c = S.c, to = STEPS[w], had = Object.keys(to).filter((k) => count(k) && k !== 'rusty_sword');
  if (!had.length) return;   /* (one who wakes in the crypt has what the glass gave and nothing else) */
  const held = c.equip.weapon, k = c.skills; k[LAID[w].skill] = [...k.blade]; k.blade = [10, 0];
  for (const id of had) { take(id, count(id)); give(to[id], 1, true); }
  equip(to[held] && count(to[held]) ? to[held] : to[had[had.length - 1]]);
  if (w === 'bow' && count('arrow') < ARROWS) give('arrow', ARROWS - count('arrow'), true);
  if (ITEMS[c.equip.weapon].hand !== 'wand') c.equip.shield = null;   /* a bow and a staff take both hands */
}
