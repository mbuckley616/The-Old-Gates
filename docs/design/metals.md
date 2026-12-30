# Six metals

His note, 28 Dec 2026: "Bronze > Iron > Steel > Mithril > Orichalcum etc., same applies for weapons. These should have rarity grades that determine
how likely they are to be dropped / be in chests. They should also be impossible to find until certain levels are reached." The look is OG-019's.
Built in Session 3950. The table is `src/game/metals.js`, the rule is in `src/game/loot.js`. Every number is a first guess.
The sixth, adamant, is his A of 28 Dec 2026 on #3557: one new metal with each island. It is the Mark's (Session 4015).

## The steps

| | Bronze | Iron | Steel | Mithril | Orichalcum | Adamant |
|---|---|---|---|---|---|---|
| Found from level | 1 | 2 | 5 | 10 | 18 | 24 |
| Rarity | Common | Fine | Rare | Prized | Prized | Prized |
| A find comes up this good or better | always | 1 in 2 | 1 in 5 | 1 in 14 | 1 in 50 | never |
| Sword, dagger, greatsword: damage | 15 | 17 | 21 | 24 | 27 | 30 |
| Axe | 16 | 18 | 22 | 25 | 28 | 31 |
| Great axe (Session 4078) | 16 | 18 | 22 | 25 | 28 | 31 |
| Mace | 13 | 15 | 19 | 22 | 25 | 28 |
| Maul (Session 4078) | 13 | 15 | 19 | 22 | 25 | 28 |
| Bow | 15 (hunting) | 17 (yew) | 19 (war) | 21 | 23 | 25 |
| Staff (damage always 15) | the old one | wider light | cheaper light | both | both, more | both, more again |
| Wand (damage always 15) | the old one | reaches further | gathers faster | both | both, more | both, more again |
| Shield lets through | 70% | 65% | 55% | 48% | 42% | 37% |
| Body armour | 19.5% | 25% | 29% | 33.5% | 36% | 38.5% |
| Helm, gauntlets, greaves (%) | 4.5, 3.5, 4.5 | 6, 5, 6 | 7, 6, 7 | 7, 6, 7 | 8, 7, 8 | 8.5, 7.5, 8.5 |
| A sword is worth | 32 | 60 | 180 | 460 | 700 | 2,000 |
| Sold | Bram | Bram, Ironhaven, Coeur de Vie | Bram, Ironhaven, Coeur de Vie | nowhere | nowhere | nowhere |

- **Mithril is light.** It stops about what the Crown's own mail does, and is the one metal that costs a roll nothing. Orichalcum stops the most,
  and weighs what iron does. So the last two are a choice and not only a step.
- **What was here already keeps its numbers.** Iron and steel weapons are untouched, so a fight measured before is the same fight. The Crown's mail and
  helm stand on steel's step, the woodcutter's axe and the limewood shield on bronze's. The Warden's sword, the treasures and quest things are on no step.
- **The sword a new game begins with** is the old rusty one by its number (13) and its id, and is now an old bronze sword gone green. So the crypt
  and the first act are no harder. A sound bronze sword (15) is the first thing better.

## The rule

1. A place chooses *what kind* of thing a chest holds, as it always did.
2. As the chest is opened, that thing may come up as a better step of its own line. The roll is seeded by the chest, so it is always the same. A better
   place is luckier: up to twice the chances above.
3. It is never over your level. What would have been comes as the best you may have, and never as nothing. So a hard chest left shut until you are
   stronger holds more, and nothing already opened changes.
4. A smith does not show a metal before its level.
5. An enemy who fights with metal (outlaws, archers, the dead) now sometimes leaves a piece: 3 in 100 of the plainest, 5, 10, 30 and 50 in 100 up
   the grades. The same rule holds. Nothing in the crypt a new character wakes in does.

6. Adamant is in no chest, on no enemy and in no shop. Under the iron mine of the Mark a weight dropped on the great blade breaks three shards from it, once a day, and the
   breaker at the bench there makes them into the piece you choose: two shards for a small thing, three for most, four for a greatsword, a great axe, a maul or a breastplate, and 1,200 to
   2,800 gold (Session 4053: ten times the first draft's, on his note of 29 Dec 2026). A sword is 1,800, a sword with shield and all four of armour 10,800; a shop gives under half of what a piece cost.
   She makes nothing for one under level 24, and nobody may use the weight without the captains' leave (`leave`, `src/world/mark-mine-works.js`). Her prices are `PRICE` in `src/world/mark-mine-folk.js`.
7. A great axe or a maul (Session 4078) lies in one chest in ten of iron's or steel's pool that is not beside a road, by a roll of its own over
   what the chest held before (`twain`, `src/game/loot.js`). An enemy who would have left a greatsword, an axe or a mace now and then leaves the great kind of it.

The backlog's "loot follows the place, nothing grows with your level" (1.10, 5.5) still holds for enemies and for which chest is the good one. His word
changes it for what can be found.

## Light armour, robes and the rest

| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Light (OG-019, second row) | boiled leather | — | deerhide, studded | *wyvern hide* | *shadowsilk* |
| Robe (third row) | *homespun* | *dyed wool* | *Crown velvet* | *moonweave* | *emberweave* |

Names in italics are proposals and are not in the game. Until they are, light armour has the steps it had, and the same levels: deerhide is found from 5.
Robes would stop little and give magicka, which is a design of its own.

## How each metal is told (Session 3989)

By its outline, before its colour. One hand runs through all that is made of one metal.

| | The hand |
|---|---|
| Bronze | Cast. It swells: leaf blades, round knobs, a crescent guard, a drum for a pommel |
| Iron | Hammered square. Straight sides, blunt corners, a plain bar for a guard, a wheel |
| Steel | Drawn out to points, with hoops and a little gilt |
| Mithril | Slight, with openings that light comes through, a pair of wings and a blue stone |
| Orichalcum | Heaviest at its far end. A sun with rays, and a ring |
| Adamant | Knapped. No fire softens it, so it is broken to shape as flint is: every edge of it is a row of teeth |

The first staff, wand and bow have no metal in them and stay plain wood. A new kind of weapon gets one shape for each row of this table.

## Owed

- The light steps above steel, and robes as a line.
- OG-019 has four more: obsidian black, violet and two past them. Each comes with an island, as the next row in `STEPS`, with `only: '<region>'` so that no chest elsewhere rolls it.
- Smithing (backlog 5.5).
