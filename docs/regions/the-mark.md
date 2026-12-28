# The Mark, on paper

**A drawing for Michael to say yes or no to (backlog Stage 8, Session 3970). Nothing here is built.** This is the first of
the island's two regions: the strait, its city, and the gate of stone.

![The ship comes in](the-mark-deck.jpg)

## Sailing in

Black cliffs, snow down to the water, and one crack in the wall. You steer into it. The crack is the city. Far down the end
of it, dead ahead, stands a door 150 m tall with light in the gap.

![The city from the water](the-mark-city.jpg)

## The city: Caer Slíge

**Its main street is the sea.** About two hundred timber halls hang on two cliffs, in five rows, and ships sail between them.
You get about on plank walks, rope bridges and lifts worked by stone weights. The captains' hall sits across the gap, over
everybody's head.

Ironhaven you look up at. Coeur de Vie you look down on. This one you are inside.

![The city, cut across](the-mark-section.jpg)

The pirates have their own town round the coast, **Port Blackhand**, on black sand. Its houses are old ships turned upside down.

## The land

![The map](the-mark.jpg)

One region, the size of the others. Home is green and soft; this is white, black and dark pine, with a low sun, orange
windows, and coloured lights in the sky at night.

**Places off the road.** Each of your ways of moving opens one that nothing else does:

- **Glide:** a farm on a ledge, 92 m up the cliff, with no path to it.
- **Great jump:** a frozen waterfall. You go up it from ice shelf to ice shelf, to a cave behind.
- **Magic sprint:** a slope of loose snow. It lets go as you step on it, and you outrun the avalanche.
- **Ice-skating:** a rock in the middle of a whirlpool. A swimmer or a boat is pulled away.
- **No power:** a feasting hall inside a whale's ribs, and an iron mine that goes down by lift.

**In the wild.** White bears that hunt in pairs: one holds your eye while the other comes round. Trolls asleep under snow,
which look like boulders until you are close. Captains who fight you one to one, inside a ring of shields that pushes you
back in.

## The gate of stone

![The gate, from its loch](the-mark-gate.jpg)

Wind's gate is about height. Water's is about the tide. **Stone's is about weight.**

![The gate, cut in half](the-mark-inside.jpg)

**The one thing you will tell somebody about:** a stone giant kneels inside, holding the mountain up. You come in level with
his head. Three weights hang on chains, each as big as a house, with rooms in it. Let one down and it takes some of the load
off him. Let down the third and his hands are empty.

Then he gets up. He is the boss, and you climb him.

If you mend the gate, he takes the weight again. If you take its power, he lies where he fell, and the top of the mountain
sinks. You can see that from the sea, for the rest of the game.

**Stone's moves** are each learned at a place of their own, once the gate is done: a charge through the mine's blocked
tunnel, a wall raised against an avalanche, a pillar that throws you up a cliff, a crack in the ice that frees a trapped
ship, and boulders thrown back at trolls.

---

## Three questions

**1. What is the city?**

- **A. The crack in the cliff, with the sea for its street.** My pick. No other city in the game can be sailed through.
- **B. Terraces up an open cliff**, as your concept art paints it. Grander from far off; closer to Ironhaven once inside.

| A | B (your concept art) |
|---|---|
| ![A](the-mark-city.jpg) | ![B](the-mark-terraces.jpg) |

**2. Who is inside the gate?**

- **A. The giant who holds the mountain up**, and then stands. My pick. It is the most work of anything here.
- **B. Nobody holds it.** The same hall is a machine of weights, and a smaller guard waits at the bottom. About half the work.

| A | B |
|---|---|
| ![A](the-mark-inside.jpg) | ![B](the-mark-empty.jpg) |

**3. What does the cold do to you?**

- **A. Nothing.** It is a look: snow, breath and wind.
- **B. Only the sea is deadly.** You have about half a minute in the water, and any fire warms you. My pick: it makes the
  ship, the bridges and ice-skating matter, and never nags you on land.
- **C. It wears you down everywhere.** Stamina comes back slowly away from a fire or a warm cloak.

---
---

# For whoever builds it

Everything below is detail. Michael need not read it.

**More pictures:** [the loch](the-mark-loch.jpg), [the whole region from the air](the-mark-high.jpg),
[Port Blackhand](the-mark-port.jpg).

## What is settled and what is a draft

**Canon or his:** the names the Mark, Caer Slíge and Port Blackhand; the League's seat there; captains, pirates, black and
iron; two regions, a strait and an inland one; that stone's gate and shadow's are both on this island; that a gate ends in
the seal, with Varek there after it; that a gate gives an element's use and each move is earned at its own place; that every
gate looks like its element and is an Old Gate all through. **Everything else is a draft:** the crack, the loch, the hall
across the gap, the upturned hulls, the giant, the weights, every place off the road, every fight, every measure. **Shadow's
gate is put in the inland region**, and is not designed here. No person, line of talk or event is invented: what the story
does here (`docs/story/the-ten-beats.md`, beat 7; the first meeting's wedding feast) needs a hall and a quay, and has both.

## The drawings, and how to make them again

One file of numbers, [`the-mark-land.mjs`](the-mark-land.mjs): the land, the line, the places and the roads.
[`the-mark-blocks.mjs`](the-mark-blocks.mjs) is the rough model, in grey blocks from the game's `Mesher`.

- `node docs/regions/the-mark-draw.mjs deck city loch gate high port section inside empty` opens the game, lends it the
  region for the life of the page, and photographs it at High into `tests/tmp/`. It changes nothing in `src/`: the snow, the
  black sand and the dark pines are put into two of the game's files as the page fetches them.
- [`the-mark.html`](the-mark.html) (`?p=map`, `section`, `inside`, `empty`, through `tools/serve.mjs`) draws the map and
  letters the cut pictures.

The giant is the game's own stone giant (`src/actors/colossus-body.js`) at 16.8 times its size, posed by its own joints.
No file of the game imports any of this.

## Measures (first guesses)

| | |
|---|---|
| The region | 2048 m square; origin about (−2460, −6900) in the world |
| The one straight line | from the open sea, through the city and the loch, to the door: about 1,500 m |
| The city | 440 m long; 74 m from wall to wall; cliffs 122 m; five rows of plank walks |
| Halls | 260 in the model: about 200 on the walls, the rest on the rims |
| The loch | 850 m by 370 m, cliffs 60 to 120 m round it |
| The door | 150 m tall and 92 wide, its sill 44 m over the loch, up five flights |
| The mountain | 640 m |
| The gate's hall | 176 m long, 118 wide, 150 tall in all; 118 m clear under the block. (The Wind gate's: 140 by 104, 112 tall) |
| The giant | about 122 m kneeling with his arms up; 133 m on his feet |

He is taller standing than the hall is clear, so the weights must do what weights on wheels do: as they go down, the block
goes up into the mountain. That is what frees his hands, and it makes his room to stand.

The model held 57 to 162 draws and 0.4 to 0.9 million triangles a view at High, with no people, no rooms and no lamps in it.
Draws are cheap here because the halls are one mesh a level. The view up the street sees everything at once: it is the budget's
view, and is judged first.

## What each part leans on, and its risk

- **The street.** The ship is steered in (`Gangway`, the sea's helm). The crack is 74 m wide and your ship 28 m long, so
  there is room to turn. Quays are rows of `BERTHS`. Plank walks need a rail or a fall into the sea that is a swim, not a death.
- **The lifts** are the Old Road's lift again. The rope bridges are the Wind gate's hung bridge.
- **Farm on the ledge:** rising air from the loch (`LIFTS`), and a chest that a glider alone reaches. The road's end over it
  must not let a fall do instead.
- **Frozen fall:** ice shelves about 10 m apart, out of a mantle's reach and inside the great jump's.
- **Avalanche slope:** the snow lets go behind you, and a low roof of rock at the foot shuts. It must kill nobody: it carries
  you back to the bottom.
- **Whirlpool:** the vault's moving water (`tide`) with a pull toward a circle. Skates stand on it.
- **Stone's moves** exist as test powers (`src/game/stoneway.js`): charge, slab, pillar, ridge, heave. The gate's own cast is
  the Ring (`docs/design/gate-casts.md`). A move is given by `earnStone` at a broken stone, seen from the first day and asleep
  until the gate is done.
- **The giant** is climbed by the rules of the stone giant that stands on its links now (`src/actors/colossus.js`), whose
  body is made for any size, but whose ways up, blows and camera are made for 8 m. This is the largest single risk. Build it
  on a test link first, in an empty hall, before the hall round it.
- **The weights** are three small places, each one lesson of weight: load it, balance it, let go of it. The way down between
  them has trolls on the floor and gargoyles in the niches, both built.
- **Taken or mended** is a world flag. The mountain's top is a mesh with two shapes, so that it can be seen from the sea.
- **Cold sea,** if question 3 is B: the timer is the world's, read off the clock, with a fire at every quay. In the city a fall
  must always land within reach of a ladder.

## The pieces, in order

| | Piece | After |
|---|---|---|
| 0 | The land, the sea's join, the roads, the light and the snow, the list of pieces, grey stand-ins | alone |
| 1 | The house kit's Mark look: timber halls on struts, plank walks, steep snowed roofs; then frozen | 0, alone |
| 2 | **The giant on a test link:** the size, the climb, the way it stands up | 0 |
| 3 | The street's south wall | 1 |
| 4 | The street's north wall | 1 |
| 5 | The captains' hall, the rim halls and the two keeps at the mouth | 1 |
| 6 | Quays, long ships, lifts and bridges | 3, 4 |
| 7 | Port Blackhand | 1 |
| 8 | The loch, the stair and the gate's outside | 0 |
| 9 | The gate's hall and its three weights | 2, 8 |
| 10 | The giant's fight in his hall, the seal, both endings | 9 |
| 11 | The farm, the frozen fall and the avalanche slope | 0 |
| 12 | The whirlpool, the whale's hall, the black sand | 0 |
| 13 | The iron mine | 0 |
| 14 | Bears in pairs; snow on the trolls; the ring of shields | 0 |
| 15 | Stone's five places and its moves | 10 to 13 |
| 16 | Rooms behind doors | 3 to 7 |
| 17 | People and their day, the watch, sounds, music | 3 to 7 |
| 18 | The city by night, and the budget | last, alone |

About twenty-two sessions, since the giant, the hall and the walls take two each. With 2B, about three fewer.

## The art it answers

| Art | What it asks | Here |
|---|---|---|
| OG-102 | the island's shape: a strait on the sea side, mountains behind | the coast, the loch, the wall of peaks |
| OG-034 | a stone and timber city on a cliff over water, with bridges | the bridges, the timber, the banners; **its open terraces are question 1's B** |
| OG-105, OG-119 | the stone gate: a square mass, stepped arches, great figures, hanging weights | the front, the two who stand, the hall |
| OG-147 | the key frame's haze and scale | the door seen down the whole street |
| OG-031 | the animals: white bear, elk, goats, ravens | the bears; the rest are drawn as small life |
| OG-002, OG-018 | the Mark's people and ships | long ships, striped sails |

OG-034 names a capital of its own; the canon's name, Caer Slíge, is used.
