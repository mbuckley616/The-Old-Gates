# Enemies by grade

Session 3852, 28 Dec 2026, a proposal with a trial to play. **In the ordinary game since Session 3917,** on Michael's word of the trial (28 Dec 2026): "It's not out of reach, but it's
definitely appropriately hard at Level 1. This is a good change!" Links: `grade-new`, `grade-strong`, `grade-three`, and two a region since Session 3947, the easy and the
dangerous each at its own home: `grade-vale`, `-vale-bear`, `-wood`, `-wood-troll`, `-iron`, `-iron-bear`, `-coast`, `-coast-guard`.
The rule in code is `src/game/grades.js`; what was built otherwise than this page first said is under *As built*.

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
| 3 Strong | 190 | 19 | 10% | 80% | 20 / 11 / 6 | 6 / 12 / 27 | Hard for a new character, but one alone can be won |
| 4 Fierce | 420 | 32 | 18% | 60% | 47 / 26 / 14 | 4 / 7 / 13 | A new one should leave. Middle: very hard |
| 5 Deadly | 700 | 44 | 28% | 50% | 88 / 49 / 27 | 3 / 5 / 9 | A new one dies in two or three. Strong: a hard fight, and one to win |

- **The heavy blows are worse:** the great enemies' worst are half again to twice their strength. A bear's slam or a troll's fists take most of a new character's health at once.
- **"Of yours, what counts"** is the one new rule. With all armour counted, whatever kills a new character in two blows needs thirteen for a strong one. It is the enemy's, in the
  grade table; the player's armour is not touched. **Steel stays worth wearing:** a strong character's stops 62% of a blow today and against grades 1 and 2, 50% against 3, 37% against
  4 and 31% against 5. Even there it is worth a blow or two more than bare skin: nine to die, where in no armour it is six.
- **Health and strength are never less than the enemy's own:** the Warden keeps his 480.
- **How an enemy moves is not touched, but for one answer each** (Session 3917, `src/actors/answers.js`). A light blow stops a wolf's bite, so with twice his health he only took longer. From grade 3
  up each common kind has one thing it does when struck twice running: a wolf springs aside and leaps back, an outlaw takes the next blow on his mail and swings back, a boar hooks through it, the
  undead sweep low through it, a wraith drifts off, an archer shoves. Each shows itself for half a second, a held blow stops most of them, and one that misses leaves its owner open.
- **Growth is left alone.** No level, point or metal step is changed.
- **Nothing reads your level.** An enemy is what it is; you come back stronger.

## The same enemy, by region
**In the trial,** by kind: 1 wolf, archer. 2 outlaw, boar, undead, wraith. 3 the Old Wolf, the Toll-keeper. 4 bear, Duelist, the Warden. 5 cave troll. One outlaw is a 3 by his own row.
**In the game** (Session 3917): an enemy's grade is its kind's *in that region*, and a row may say its own.

| Region | Wolf | Outlaw, archer | Boar | Undead | Standing higher, to be seen and left alone |
|---|---|---|---|---|---|
| The vale | 1 | 2, 1 | 2 | 2 | 3: an outlaw in steel at the burnt farm. 4: the bears of the two far woods, the Duelists |
| The Deepwood | 2 | 2 | 2 | 2 | 3: Greywatch's best men. 4: the Outlaw Chief, the Thorn Stalker by night. 5: the cave troll at his lair |
| Ironhaven's country | 3 | 3 | 3 | 3 | 4: the bear by the mine, the ice horse in the Vault. 5: the Stone Giant |
| The Gilded Coast | 3 | 3 | 3 | 3 | 4: gargoyles awake by day, the Clearing Light, the ice horse behind the falls. 5: the crab |

Grade 2 is an outlaw's strength today, so a Deepwood wolf at 2 is a wolf with an outlaw's numbers (52 health, 9). A pack counts for more than its marks: three of grade 3 at once
are a grade 4 fight, so Ironhaven's and the Coast's packs would go from three or four to two.
The Leviathan, the Faolchú, the Stone Giant and the Thing in the Ice are 5 in name. Their own rules (a weak place, sails, light) do the work, so their numbers want setting by hand.

## Seen on the enemy itself
Mostly from what the game has already. The trial has one of these, the outlaw in steel.

| Kind | Grade 3 | Grade 4 and up |
|---|---|---|
| Outlaw | Mail, a nose-helm, steel hands and legs, a shield, a head taller (**built**) | The Outlaw Chief as he is |
| Archer | Mail and a war bow | |
| Wolf | The Old Wolf's dark coat, a third bigger | |
| Boar | The old boar's size, black, longer tusks | |
| Undead | Whole armour in place of rags, a shield, brighter embers | The Warden |
| Bear | | Bigger, near black, scars across the shoulder (**built**, on every bear) |
| Duelist | | The place's tier already dresses him |
| Gargoyle | Cracked, mossed stone | Dark stone, whole horns |

## Room to see it, and to leave
The marks show over a grade 4 or 5 from 60 m, before it has seen you; the wild bears already growl at 34 m and only charge inside 10. The Duelist lets you walk by.
A mimic or a sleeping gargoyle shows none: the marks would give it away. So neither may be graded over 3 on a road a new character walks.

## The first act
It stays winnable in its order, and the trial does not touch it. Its bosses have numbers of their own already (`EASE`, `world/act-gate.js`), found winnable by those who walked it.
They would show marks and keep those numbers. What each is **for the character one has there** (levels from Session 3822):

| In order | Met at level | Grade, for that character | Its numbers in the act (health, strength, as a share of its own) |
|---|---|---|---|
| The fire elemental, the small gate | 5 to 7 | 3 | 0.70, 0.56 |
| The Stone Giant, the end of the Crypt of Embers | 8 to 10 | 3: its light is the way, not its health | 0.70, 0.58 |
| The Faolchú, at the village | 10 | 4 | 0.76, 0.76 |
| The Leviathan, the great gate | 10 to 12 | 4, the act's hardest | 0.52, 0.70 |

Outside the act the same four are grade 5. The one to take care of off its road is the Warden: at 4 he is too much for whoever comes to him by the vale's own quests, at about level 7 or 8.

## Seeing it
One to five small marks over an enemy you look at, and on a boss's bar. The count is the enemy's and never changes. The colour is about you: pale, then amber for a hard fight, then red when it is far
above you. It is worked out from what each of you really does and can take, so better gear or an easier Challenge turns red to amber. No number and no level is shown.

## As built (Session 3917)
- **By name.** Kept at grade 1 or 2 for the first act's sake: the two archers of the Deepwood's road, the outlaw in steel at the burnt farm until Bram's errand there is done, and the dead of the
  Crypt of Embers, who get up again. The small gate's and the Wind gate's gargoyles keep their own numbers and show marks. The Vault's floor counts eight for an errand, so none could be taken
  away: the first in each room is a 3 and the rest are 2.
- **Numbers kept.** The Warden, the four great fights of the act, the thing in the ice, spiders and wisps show marks and keep their own numbers.
- **Raised part of the way:** the stalker (200 health, 19), the Coast's guard (400, 22) and the ice horse (380, 22). They land blow after blow, and at the grade's whole numbers a strong character lost to them every time.
- **Two of a pack** in Ironhaven's country and on the Coast: whoever leads, and an archer where there is one.
- **A bear lets a runner go** at 42 m from its place (it was 70, and nobody at level 1 lived through it).
- **What it pays.** Grade 3: 14 to 24 gold more, or everything a beast can give and one more of the first. Grade 4: 40 to 60, two more, and 2 marks toward the level. Grade 5: 70 to 100, three more, 4 marks.

## Who is seen from afar, and who is not (Session 3947)
A dangerous one (grade 4 or 5) is one of two things. **A warning** stands in the open: its marks show from sixty metres and it lets you turn back.
Every bear on open ground (the vale's two, the mine's by Ironhaven, the Coast's oak wood's) growls at 34 m, rears up at 20, and charges only one who stays or comes inside 10
(`WARY`, `world/wild.js`; a bear given to a region by a pack does it with nothing more written); the guard of the Coast's arch keeps its post until one is within 17 m. **A surprise** is not seen, and no mark tells on it: the
troll in its cave (bones and broken trees before it), the bear in the old lodge's cellar, the Outlaw Chief inside his fort, the gargoyles that pass for stone, the thing in
the ice, and the stalker by night. No animal has its place or its round within 60 m of an enemy of another kind, by day or by night.
