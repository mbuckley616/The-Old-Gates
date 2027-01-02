# Ashenmoor, finished: two ways

**Michael chose A, 2 January 2027** (briefs 4193, 4194, 4195): the houses stay as they are. Drawn in Session 4177. His note, 30 Dec 2026: "Compared to our cities that we now have, Ashenmoor
feels somewhat lackluster and bare. I feel like we could polish it a bit and make it look more of a finished product."

The sheet is `docs/look/places/ashenmoor-finished-4177.jpg`: four places a player stands, each as it is now, as A and as B, at 11 in the morning, at High.
Nothing in the game has changed. What the pictures were made with is kept beside this page, `ashenmoor-finished.js.txt`: every place and turn below is in it,
so that whoever builds the one he picks starts from it. It is a sketch that draws and nothing more (see "What the pictures leave out").

## What is wrong today
The houses are good. Each stands alone on an empty lawn: nothing says whose ground is whose, no tree stands in the village, and the square is a bare disc of
paving 34 m across with a well at its edge. Two things could finish it. One is the **land between** the houses; the other is the **houses and the square**.

| | Now | A: walls, gardens and a green | B: a street and a proper square |
|---|---|---|---|
| What it says | | a farming village, half hidden in its own trees | a place where people work and trade |
| The houses | | as they are, roses on six | nine of the ten dressed (not the one far out west) |
| New buildings | | none | twelve outbuildings |
| The square | bare paving | a green with an old tree | paved to its edge, a stone cross in the middle |
| Draw calls: crypt / square / inn / north | 262 / 269 / 268 / 283 | 292 / 299 / 297 / 311 | 276 / 284 / 283 / 299 |
| **Busiest of the four** (the road north) | **283** | **311** | **299** |
| Triangles in that view | 2.40 M | 2.50 M | 2.46 M |
| Sessions, about | | 3 | 4 to 5 |

In both, every house, road, lamp, the well, the board, the stall and the market's pitches stay where they are, and there is nobody new and no new name. The Old
Gate must stay in sight at the end of the road from the crypt: a tree in the middle of the green hid it, so A's stands to the west of the middle.

## A: walls, gardens and a green
| What | Where | Piece |
|---|---|---|
| Dry stone walls, about a metre high, along both sides of the road from the crypt, round a garden for each house | the two lots by the crypt road (x −80 to −54 and −46 to −12, z 202 to 247), Mira's (z 175 to 201), Edna's and her neighbour's (x −119 to −62, z 122 to 153), the north house's (x −62 to −26, z 88 to 126) | ready: `dykes`, `ironhaven-farms-kit.js` |
| A walled fold beside the inn, and a paddock behind the forge, with the sheep in them | x −112 to −68, z 160 to 173; x −17 to 26, z 90 to 133 | ready: `dykes`, `hurdles`, and rows of `VALE_STOCK` |
| A green in the square, edged with set stones, an old oak with a seat round it | middle (−44.5, 150), 9.8 m; the oak (−50.6, 148.6) | the tree ready (the vale's oak, half as large again); **new**: the round seat, the edging stones, the ground's paint |
| Orchards behind the walls: 26 small trees, and 16 large ones over the houses | see the sketch | ready: the vale's own trees, planted one by one |
| Kitchen gardens, beehives, washing, log piles, hay ricks, two hay carts, troughs, a scarecrow | in the lots | ready: `THINGS`, `rick`, `cart` |
| A gate in each garden wall, and a trodden path to the door | at seven gates | **new**: the gate (small) |
| Flowers at the foot of the walls, a climbing plant on each of six houses and on the forge's blank end | | **new**: flowers and climbers from the vale's leaf |

**Sessions, about three.** One for the walls, gates and paths, solid, with the people's walks tried against them. One for the green, the trees and the
gardens. One for the animals, the flowers, the far copies and the look by night.

## B: a street and a proper square
| What | Where | Piece |
|---|---|---|
| The houses dressed: painted shutters (a colour to a house), flower boxes, a thatched hood over the door, a band of stone at the foot, a cut straw ridge, a lean-to on five, log piles | all but the one far out west; the forge takes only the stone, the ridge and the logs | **new**: small parts, made once and laid on each house by its own size |
| Outbuildings that give the square its sides: the inn's stable, a bakehouse with a round oven, a shearing shed, the wool store (the one tall one, with a loft, a hoist and an outside stair), the smith's wood and coal | (−61.5, 163.9), (−58.5, 133.2), (−46.9, 122.6), (−15.6, 149.2), (−13.2, 137.2) | **new**: one plain shed in the village's manner, drawn in several sizes, and the oven and the wool store on their own |
| Seven more, along the road from the crypt and beside the outer houses, so that one comes in by a street | (−63.4, 231.6), (−57.6, 202.6), (−41.2, 211.5), (−41.8, 235.5), (−93, 141.5), (−31, 91.2), (−4.6, 118.5) | **new**: the same shed |
| The cross on three steps, with a lantern at its head | (−42.5, 150.5) | ready in Hearthwick's file; it must move to a shared one |
| The crypt road paved from the first house in, a paved yard before the inn and the forge, a kerb round the square | | the paving is the ground's paint; **new**: the kerb |
| Lanterns on iron posts, benches, flower tubs, racks of dyed wool, bales, a cart, a trough | round the square and down the street | cart and trough ready; **new**: the lantern, the rack, the tub |
| Four large trees | see the sketch | ready |

**Sessions, about four or five.** Two for the outbuildings (solid, roofs one can land on, the wool store by itself). One for the houses' dressing. One for the square
and the street. Perhaps one for the far copies, the lanterns by night and the burned village (`world/burned.js`), which is made from these same houses.

## What the pictures leave out, whichever he picks
- **Nothing in them is solid.** The people's walks, the market day and the jump-ins that stand in the village were not tried against the new things.
- B's hoods stand over the doors people go in by: with the eye close to the inn's door, its hood filled the picture. The camera wants trying there first.
- The burned village shows these houses after the fire: it must follow whatever is added.
- Night was not pictured. B's lanterns want a place among the vale's lamps.

## If he wants some of each
They can be put together: A's walls and trees at the outside, B's dressed houses and cross in the middle. What cannot be had together is the square, which is either a green or paved.
