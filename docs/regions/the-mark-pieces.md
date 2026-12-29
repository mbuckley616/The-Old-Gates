# The Mark: how a piece is built

One page for a session that has never seen this game. What the region is and looks like: [the-mark.md](the-mark.md). Every
field a piece may have: the head of `src/world/coast-parts.js`. Whose ground is whose, in metres, and what is not as on the
Coast: the head of `src/world/mark-parts.js`, **which is the contract**. Read those, then `CLAUDE.md`. Michael passed the city's
shape on 28 Dec 2026, with no note.

**What stands now** (Session 4008): the land, the strait and the loch, five roads, the snow, the light, and the whole region in
plain blocks (`mark-grey.js`), solid, every stair and bridge of it walked both ways. Six links show it: `?jump=mark-sail` (the
view the region is for, from your own ship), `mark`, `mark-top` (the whole city below you, with the glide), `mark-harbour`,
`mark-gate`, `mark-port`. Nothing else in the game reaches it, and an ordinary game fetches none of its files.

## A piece is one row

Your file is there already, `src/world/mark-<piece>.js`, with an empty row. Fill the row, and add files of your own named
`mark-<piece>-*.js`. Build in `build(g, zone)`, with a `yield` wherever a pause does no harm; name the grey blocks you have
replaced in `replaces` (`GREY`, `mark-grey.js`, says which are yours), and they go. The table of fields on
[the Coast's page](gilded-coast-pieces.md) is this one's too.

## Never touch

`mark.js`, `mark-plan.js`, `mark-parts.js`, `mark-grey.js`, another piece's file, `game/jumps.js`, `src/perf.js`, `index.html`. If you
think you must, a field is missing or a number is wrong: message whoever started you. Only piece 1 changes the house kit, and
only piece 18 changes `render/lamplight.js`. Nothing in the game may import your file but the list.

## Where things are

`on(s, w)`: s metres in from the strait's mouth, w metres to the left. Inward is west; the city is on the right, at w under 0.

| What | Number |
|---|---|
| The seven terraces | `level(k)` 6 to 102 m, 16 m apart, each 34 m deep, its front at w `front(k)` |
| The great stair | s 306, from the harbour's deck (38 m) to the keep's court (141.2 m), 17 m wide |
| The lesser stairs | s 236 and 378 (the two lowest terraces), s 500 (all of them), 6 m wide |
| The harbour | s 262 to 358; its quay 2.6 m over the sea, with a stair along the back wall up through the deck |
| The arches | three, 32 m wide and 33 m high: your ship goes in under one with her masts up |
| The bridges | five of plank over the river, three of stone over the ravine at s 452 |
| The gate | its stair 1.5 to 45 m, its door at s 1500, 150 m tall |

## What the land will do to you

- **It cannot fall sheer.** Behind each terrace's front the land begins three metres back, so those three metres are a floor of
  yours, and so are the harbour's deck and the ground before the gate.
- **A step over 0.35 m stops a walker.** A stair is a slope with steps drawn on it (`slope` in `mark-grey.js`), and a solid wall
  under a stair's head must stop a metre short of the top, or the last step catches the feet (it did, on every one).
- **Snow lies by itself on the land**, down to the shore, and thins as the ground steepens (`frost`, on the region). On what
  you build it is yours to draw: a roof is white on both slopes, a wall never.
- **The wind at the edge** carries you back from 954 m out. The pass in the north is inside it: no way goes there yet.

- **The cold wears one down everywhere, and the sea kills** (`cold`, on the region; `game/coldland.js`). In plain clothes it is
  about six minutes from warm to frozen by day, and less in the wind, at night or wet. Every fire that burns warms: return it in
  `fires`. When you replace a grey thing with a fire on it, put a fire back.

## The pieces, and what each must measure

By the numbers of [the-mark.md](the-mark.md), section 8. Ground in metres: the head of `mark-parts.js`.

| Piece | File | What it is | Measured, besides the list below |
|---|---|---|---|
| 1 | `mark-kit` | The house kit's Mark look; then frozen | A terrace of its houses against the same terrace in grey: draws, triangles, seconds |
| 3 | `mark-street` | The stair, its fires, the river, the bridges | Harbour deck to keep at a run, both ways (31 and 33 s in grey); no fall off a side |
| 4 | `mark-east`, `mark-west` | The terraces either side; the ravine is the west's | Every terrace walked end to end; the lesser stairs; how many doors are left for piece 16 |
| 5 | `mark-keep` | The captains' keep | The view down from its court is still whole (`mark-top`) |
| 6 | `mark-harbour` | Quays, long ships, lifts, and a berth for your ship | She is steered in from the strait and tied up; the quay's stair both ways |
| 7 | `mark-port` | Port Blackhand | The road up from its beach to the strait |
| 8 | `mark-loch` | The loch, the stair, the gate's outside | The stair both ways; the forecourt; the door seen from the strait's mouth |
| 9, 10 | `mark-gatehall` | The gate's hall, its weights, and the giant's fight | Its own zone; the climb, on the giant's own body |
| 11 | `mark-heights` | The farm, the frozen fall, the slope that lets go | The slide never catches one who read its sign |
| 12 | `mark-shore` | The whirlpool, the whale's hall, the black sand | How long the sea lets one live on the way to each |
| 13 | `mark-mine` | The iron mine, and **adamant** | The way down and out again. Adamant is the one new metal the Mark brings (his A on #3557): a sixth row in `STEPS`, `game/metals.js`, which this piece may add with its look and its numbers |
| 14 | `mark-wild` | Bears in pairs, trolls under the snow, the ring of shields | Nothing crosses a road or a jump-in; each fight won and lost by the scripted fighter |
| 16 | `mark-rooms` | Rooms behind doors | Every room can be left; each one warms |
| 17 | `mark-folk` | People, the watch, ships that go about, sounds, music | Draws on the stair at noon |
| 18 | `mark-lamps` | The city by night, and the budget | The whole region, at every quality |
| 19 | `mark-landing` | The far shore: landing, halls, old watch tower | The road from the port to it |

Pieces 2 and 10's giant are Session 3981's. Piece 15, stone's five places, stands on others' ground and is written when 10 to 13 are in.

## The order they can land in

- **At once, side by side, none waiting on another:** 1, 8, 11, 12, 13, 14, 19. None but the first uses the kit's houses;
  19 has four halls, which stay grey until 1 is in.
- **As soon as 1 is in:** 3, 4 east, 4 west, 5, 7. Piece 3 goes first of these if it can: the terraces meet its stair.
- **After 3:** 6. **After 8 and the giant:** 9, then 10.
- **After the quarters they serve:** 16, 17. **Last and alone:** 18.

## Before you say it is done

1. Your links open in a fresh page with `&far=late`, and what each says is true.
2. Walk every stair, door and bridge of yours both ways with a script (`G.hold`), not by eye.
3. `node tools/poke.mjs mark` and `node tools/solid.mjs` on your ground.
4. `node tests/run.mjs links jumps start budget`. The region's share is 1,000 draws and 4 million triangles; the grey city from
   the keep is about a hundred draws and 0.8 million.
5. The region's load before and after, on one machine (the land is 1.3 s now; the whole must stay under 5).
6. Pictures at High beside the page's own drawing of the same place.
