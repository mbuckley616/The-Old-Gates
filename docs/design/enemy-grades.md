# Enemies by grade

Session 3852, 28 Dec 2026. A proposal with a trial to play (`grade-new`, `grade-strong`, `grade-three`); nothing here is in the ordinary game until Michael says so.

**What he asked** (28 Dec 2026): "Can we have a way to rank / grade enemies by difficulty, based on their health and abilities? ... I want some enemies to be
VERY hard to fight initially, but they become more accessible as you level up and get better gear. Right now, everything feels like it can be fought on Level 1."

**What was found** (`docs/devlog/3852.md` has every enemy). An ordinary enemy has the same numbers in all four regions, and a new character beats any of them. Growth is
large enough: from level 1 to 18 a character does 3.4 times the damage and can take 6.3 times as much. The world was never set against it.

## Five grades
The names are drafts. "New" is level 1 with the crypt's gear, "middle" about level 8 in iron, "strong" about level 18 in steel. Blows are plain ones, nothing guarded.

| Grade | Health | Strength | Its armour | Of yours, what counts | You need, new / middle / strong | It needs, new / middle / strong | What it means |
|---|---|---|---|---|---|---|---|
| 1 Weak | as today | as today | as today | all | 3 / 2 / 1 | 14 / 31 / 83 (a wolf) | A new character wins easily |
| 2 Able | as today | as today | as today | all | 6 / 3 / 2 | 12 / 28 / 74 (an outlaw) | One is no trouble; three are |
| 3 Strong | 190 | 19 | 10% | 80% | 20 / 11 / 6 | 6 / 12 / 27 | A new character wins only by fighting very well |
| 4 Fierce | 420 | 32 | 18% | 60% | 47 / 26 / 14 | 4 / 7 / 13 | A new one should leave. Middle: very hard |
| 5 Deadly | 760 | 50 | 28% | 50% | 96 / 53 / 29 | 3 / 4 / 8 | A new one dies in two or three. Strong: a fair hard fight |

- **The heavy blows are worse:** the great enemies' worst are half again to twice their strength. A bear's slam or a troll's fists take most of a new character's health at once.
- **"Of yours, what counts"** is the one new rule. A strong character's armour stops 62% of a blow. With all of it counted, whatever kills a new one in two blows needs thirteen for a strong one.
- **Health and strength are never less than the enemy's own:** the Warden keeps his 480.
- **From grade 3 a light blow no longer stops an enemy's own.** The Old Wolf has never landed a bite on anyone who keeps clicking. How anything moves is not touched.
- **Growth is left alone.** No level, point or metal step is changed.
- **Nothing reads your level.** An enemy is what it is; you come back stronger.

## Which is which
**In the trial:** 1 wolf, archer. 2 outlaw, boar, undead, wraith. 3 the Old Wolf, the Toll-keeper. 4 bear, Duelist, the Warden. 5 cave troll.
**Proposed for the rest**, not built:

| Region | A new character should run from | And its ordinary enemies |
|---|---|---|
| The vale | the bears of the two far woods, the Duelists | 1 and 2, as today |
| The Deepwood | the cave troll (5), the Thorn Stalker by night (4), the Outlaw Chief (4) | wolves and outlaws 2 |
| Ironhaven | the bear by the mine (4), the ice horse in the Vault (4), the Stone Giant (5) | 3 |
| The Gilded Coast | the crab (5), the ice horse behind the falls (4), the Clearing Light (4) | 3; its gargoyles 3 and 4 |

So the table wants a second column when it is taken up: a kind's grade by region, so that a wolf on the Coast is not the vale's.
The Leviathan, the Faolchú, the Stone Giant and the Thing in the Ice are 5 in name. Their own rules (a weak place, sails, light) do the work, so their numbers want setting by hand.

## Room to see it, and to leave
The marks show over a grade 4 or 5 from 60 m, before it has seen you; the wild bears already growl at 34 m and only charge inside 10. The Duelist lets you walk by.
A mimic or a sleeping gargoyle shows none: the marks would give it away. So neither may be graded over 3 on a road a new character walks.

## The first act
Not graded in the trial. Its bosses are met at about these levels (Session 3822): the small gate's fire elemental 7, the Stone Giant 10, the Leviathan 11 or 12. They have numbers of their
own already (`EASE`, `world/act-gate.js`), found winnable by those who walked it. They should show their marks and keep those numbers.

## Seeing it
One to five small marks over an enemy you look at, and on a boss's bar. The count is the enemy's and never changes. The colour is about you: pale, then amber for a hard fight, then red when it is far
above you. It is worked out from what each of you really does and can take, so better gear or an easier Challenge turns red to amber. No number and no level is shown.
