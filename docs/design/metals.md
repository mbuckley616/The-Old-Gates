# Five metals

His note, 28 Dec 2026: "Bronze > Iron > Steel > Mithril > Orichalcum etc., same applies for weapons. These should have rarity grades that determine
how likely they are to be dropped / be in chests. They should also be impossible to find until certain levels are reached." The look is OG-019's.
Built in Session 3950. The table is `src/game/metals.js`, the rule is in `src/game/loot.js`. Every number is a first guess.

## The steps

| | Bronze | Iron | Steel | Mithril | Orichalcum |
|---|---|---|---|---|---|
| Found from level | 1 | 2 | 5 | 10 | 18 |
| Rarity | Common | Fine | Rare | Prized | Prized |
| A find comes up this good or better | always | 1 in 2 | 1 in 5 | 1 in 14 | 1 in 50 |
| Sword, dagger, greatsword: damage | 15 | 17 | 21 | 24 | 27 |
| Axe | 16 | 18 | 22 | 25 | 28 |
| Mace | 13 | 15 | 19 | 22 | 25 |
| Bow | 15 (hunting) | 17 (yew) | 19 (war) | 21 | 23 |
| Staff (damage always 15) | the old one | wider light | cheaper light | both | both, more |
| Wand (damage always 15) | the old one | reaches further | gathers faster | both | both, more |
| Shield lets through | 70% | 65% | 55% | 48% | 42% |
| Body armour | 19.5% | 25% | 29% | 33.5% | 36% |
| Helm, gauntlets, greaves (%) | 4.5, 3.5, 4.5 | 6, 5, 6 | 7, 6, 7 | 7, 6, 7 | 8, 7, 8 |
| A sword is worth | 32 | 60 | 180 | 460 | 700 |
| Sold | Bram | Bram, Ironhaven | Bram, Ironhaven | nowhere | nowhere |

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

The first staff, wand and bow have no metal in them and stay plain wood. A new kind of weapon gets one shape for each row of this table.

## Owed

- The light steps above steel, and robes as a line.
- OG-019 has five more: adamant green, obsidian black, violet and two past them. Nothing is built for them; a sixth row in `STEPS` is where one would go.
- Smithing (backlog 5.5).
