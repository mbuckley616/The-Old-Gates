// A level is points placed in five attributes (Session 3457; Michael, 23 Dec 2026: "I like C's level up screen with
// attributes, and their descriptions", and "I want to stick with the 5 attributes, I think 3 is too simplistic").
// docs/design/levelling.md, option C, is where the five come from, and its warning is what this file is built round:
// a blow's damage already comes from the skill raised by use (0.6 to 1.4 times, `harmK` in game/state.js), so an
// attribute is kept the smaller part of a blow, it is applied in one place beside the skill's factor (`recalc`,
// game/state.js), and it locks nothing out: with no Finesse a bow shoots as well as its skill says.
//
// Everything here is plain numbers and arithmetic, with no state of its own: the points are the character's
// (`S.c.attrs`, and `S.c.points` not yet placed), changed only through `placePoints` (game/state.js).
// The names are plain drafts of his to change, and every number is a first guess.

/* How many points a level gives. */
export const PER_LEVEL = 2;

/* The five, in the order the screen shows them. `what`: the one line under the name. `hp`, `stam`, `mp`: what a point
   adds to that bar. `harm`: the hands whose blows a point makes harder (a weapon's `hand`, game/moves.js; a sword has
   none and is 'sword' here). `heavy`: this one eases what heavy armour adds to a roll. */
export const ATTRS = {
  vig: { name: 'Vigour', what: 'More health.', hp: 10 },
  end: { name: 'Endurance', what: 'More stamina for blows, blocks and rolls. Heavy armour slows a roll less.', stam: 8, heavy: true },
  might: { name: 'Might', what: 'Swords, axes and maces hit harder.', harm: ['sword', 'great', 'axe', 'mace', 'greataxe', 'maul'] },
  fin: { name: 'Finesse', what: 'Bows and daggers hit harder.', harm: ['bow', 'dagger'] },
  will: { name: 'Will', what: 'More magicka for spells, the glide and the great jump, and it comes back a little faster. A staff or a wand hits harder.', mp: 8, regen: true, harm: ['staff', 'wand'] },
};
export const ORDER = ['vig', 'end', 'might', 'fin', 'will'];

/* What points do to a blow: 2% a point for the first ten, 1% a point for the next ten, and nothing after, so the most
   an attribute ever adds is 30%. The skill beside it runs from 0.6 to 1.4 times. This is what keeps the attribute the
   smaller part: at level 10 (18 points, all of them in one) it is 28% on a blow, 22 parts in a hundred of the blow; at
   level 20 and for ever after it is 30%, 23 parts in a hundred. */
export const HARM = { first: 0.02, upTo: 10, then: 0.01, cap: 20 };
/* What a point of Endurance takes off the extra that each heavy piece adds to a roll's cost (HEAVY, game/state.js): a
   twentieth of it, so twenty points carry heavy armour as if it were light. */
export const HEAVY_EASE = 0.05;
/* What a point of Will does to how fast magicka comes back, by itself or by a staff's breath: 3% a point for the first
   ten points and nothing after, so 30% faster at the most (his word on the card, 23 Dec 2026: "one of those attributes
   should increase Magic regen slightly"; Session 3462) */
export const REGEN = { each: 0.03, cap: 10 };
export const regenOf = (pts) => 1 + Math.min(Math.max(0, pts | 0), REGEN.cap) * REGEN.each;

const n = (v) => Math.max(0, v | 0);
export const blank = () => ({ vig: 0, end: 0, might: 0, fin: 0, will: 0 });
export const placed = (a) => ORDER.reduce((s, k) => s + n(a && a[k]), 0);
/* how much harder a blow lands for this many points in its attribute: 1 for none */
export const harmOf = (pts) => { const p = n(pts); return 1 + Math.min(p, HARM.upTo) * HARM.first + Math.max(0, Math.min(p, HARM.cap) - HARM.upTo) * HARM.then; };
/* which attribute feeds what is in the hand (a weapon's row of ITEMS, or nothing for a bare fist, which none feeds) */
export const attrFor = (w) => { if (!w) return null; const h = w.hand || 'sword'; return ORDER.find((k) => ATTRS[k].harm && ATTRS[k].harm.includes(h)) || null; };
/* the one factor a blow's damage is multiplied by, beside the skill's */
export const attrK = (a, w) => { const k = attrFor(w); return k ? harmOf(a && a[k]) : 1; };
/* what the points give to the three bars, and to a roll in heavy armour */
export const gives = (a) => ({
  hp: ORDER.reduce((s, k) => s + n(a && a[k]) * (ATTRS[k].hp || 0), 0),
  stam: ORDER.reduce((s, k) => s + n(a && a[k]) * (ATTRS[k].stam || 0), 0),
  mp: ORDER.reduce((s, k) => s + n(a && a[k]) * (ATTRS[k].mp || 0), 0),
  heavyK: Math.max(0, 1 - HEAVY_EASE * n(a && a.end)),
  regenK: regenOf(a && a.will),
});
/* a way of spending points, made safe: whole numbers, none below nothing, only the five */
export const spendOf = (s) => { const o = blank(); for (const k of ORDER) o[k] = n(s && s[k]); return o; };
