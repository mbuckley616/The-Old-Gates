# What you can buy for your ship

**A draft for Michael** (Session 3902, 28 Dec 2026), from his answer on #3430: “a whole suite of upgrades you can pay for at any harbor to improve the
ship”. Nothing here is built. How you get her is [the-ship.md](../story/the-ship.md).
**This is the one page to read on it.** It takes the place of two from the old game; what it keeps of them is at the foot.

**The rules**
- **Any harbour with a quay sells all of it.** You ask at the quay; the work is done while you rest, or behind a short fade.
- **None is needed.** She can go everywhere the day she is launched.
- **None waits on another.** There is no first, better and best of anything. You buy what annoys you most.
- **Each is seen on her and felt at sea.** If it cannot be both, it is not on the list.
- **She is never lost,** and nothing bought is ever lost with her.

**What gold is worth now:** the best horse costs 1,200, a steel longsword 180, a week’s room at Portclare 20. A quest in the first act pays 60 to 150.

## The eight
| | Gold | Seen on her | Felt at sea |
|---|---|---|---|
| **Copper on her bottom** | 900 | Bright metal below the waterline, green after a while | A tenth faster on every wind |
| **A sail for the head wind** | 700 | A great slanting sail behind the main mast | Sailing into the wind costs her almost nothing. Today it costs a third of her speed |
| **A deeper rudder** | 450 | A taller blade at the stern, new iron on it | She turns a quarter tighter under full sail |
| **An iron bow** | 800 | Iron plates and studs from her stem to her first mast | She can take more: rocks, ice, and raiders when they board |
| **A captain’s glass** | 300 | A brass telescope on a stand by the wheel | Look through it, and what you can see from there is drawn on your chart |
| **A fog lamp** | 350 | A great lamp at the bow, lit at dusk and in mist | You see twice as far in fog and at night. So does whoever is looking for you |
| **Rooms below** | 600 | Light in all her windows, smoke from a small chimney | A stove, a chest for your things, and a bunk for each companion |
| **Her colours** | 150 | Hull, sails and flag in colours you pick; a carved figure at her bow for 150 more | Bought ones are looks alone. The figures you *find* each do one small thing (below) |

All of it is 4,500: a little under four of the best horses. 

## Figures for her bow that you find
Kept from your answer of 1 Nov. One rides at a time; a harbour swaps them free. Where each lies is a first idea.

| | Where | What it does |
|---|---|---|
| **The Sea’s hull** | The drowned town | A little faster in rough water |
| **A wreck’s maiden** | The old ships in the fog | Raiders wait ten seconds before they close |
| **A beast’s skull** | A great creature you have beaten at sea | Other ships keep out of your way |

## Why it is a choice and not a ladder
Each answers a different complaint, so the first one you buy says how you sail. Always beating home against the wind: the sail. Always in the fog:
the lamp. Fighting raiders: the bow. Living aboard: the rooms. The two that make her faster do it differently, copper a little always, the sail a lot
sometimes, and neither passes her best speed downwind by more than a tenth.

## What each would touch
| | In the code |
|---|---|
| All of them | A list on the world’s row, `S.w.ship.fit`, bought through one named change, `fitShip(id)`. No step for old saves: a new key with a default. A page like the smith’s, `ui/`, opened from each row of `BERTHS` (`world/gangway.js`). Hull pieces are extra meshes on the ship’s own group, so her walking floor does not change |
| Copper | `PACE` in `game/sail.js`, all of it times 1.1; the ink of the lowest strakes in `drawn()` (`world/ship.js`) |
| Head-wind sail | `PACE.against` 10 to 13; one more sail in `Canvas` (`world/ship.js`), and what it hides of the view (`THIN`) |
| Rudder | `HELMS.full` 0.155 to 0.19; the rudder of `world/coast-portclare-yard.js`, moved to the ship |
| Iron bow | **Waits for a rule that is not there:** nothing can hurt her yet. `touch()` in `sail.js` is where she grounds |
| Glass | A view from the wheel (`VIEW`, `sail.js`) and marks on `S.w.chart` (`world/seachart.js`) by what is in sight |
| Fog lamp | The mist’s distance (`render/seamist.js`, `world/fogbank.js`); her lamps (`world/sealamps.js`); how far raiders see (`world/seaships-*.js`) |
| Rooms | `world/ship-below*.js`: they are there now, all at once. Unbought, she would have the cabin and a bare hold |
| Colours, figure | The inks of `C` in `world/ship.js`, chosen and not fixed; the figure is a mesh at her stem; the pennant’s colour in `Canvas` |

Build first the two that need only numbers and a mesh (the rudder, the copper), with the page they are bought on. The iron bow is last.

## His to settle, when this is built
Whether raiders may damage her at all. If not, the iron bow goes, and seven are left.

## What became of the older plan
`making-a-ship-yours.md` and its build sheet were written for the old game. On 1 Nov 2026 Michael chose its B: rooms that take up cargo space, figureheads and crew that are found.

| | Here |
|---|---|
| Figureheads found, with a small gift each | **Kept,** three of the five. The gate stone eased storm damage, and there is none; the shuttle worked through a navigator |
| Colours 50 gold each, renaming free, a carved figurehead 150 | **Kept:** hull, sails and flag are the 150 |
| Crew are met and never bought | **Kept.** They are the companions now; *Rooms below* gives them bunks |
| Galley, chest, bunks, each bought alone | **One purchase.** They were kept apart so that each cost cargo space |
| Rooms against cargo space | **Left out:** there is no cargo in this game to give up. If trade by sea ever comes, this comes back with it |
| Five sizes of ship | **Left out:** you keep one ship for the whole game |
| Building fittings yourself, by a carpentry skill | **Left out:** that skill is not in this game |
| Speed, turning, hull, glass, lamp | **New,** from his answer of 28 Dec: things you pay for at any harbour |
