# The Mark: how a piece is built

One page for a session that has never seen this game. What the region is and looks like: [the-mark.md](the-mark.md). Every
field a piece may have: the head of `src/world/coast-parts.js`. Whose ground is whose, in metres, and what is not as on the
Coast: the head of `src/world/mark-parts.js`. Read those, then `CLAUDE.md`. **No piece is begun until Michael has said that
the city's shape is right.**

**What stands now** (Session 4002): the land, the strait and the loch, five roads, the snow, the light, and the whole region in
plain blocks (`mark-grey.js`), solid, every stair and bridge of it walked both ways. Six links show it: `?jump=mark-sail` (the
view the region is for, from your own ship), `mark`, `mark-top` (the whole city below you, with the glide), `mark-harbour`,
`mark-gate`, `mark-port`. Nothing else in the game reaches it, and an ordinary game fetches none of its files.

## A piece is one row

Your file is there already, `src/world/mark-<piece>.js`, with an empty row. Fill the row, and add files of your own named
`mark-<piece>-*.js`. Build in `build(g, zone)`, with a `yield` wherever a pause does no harm; name the grey blocks you have
replaced in `replaces` (`GREY`, `mark-grey.js`, says which are yours), and they go. The table of fields on
[the Coast's page](gilded-coast-pieces.md) is this one's too.

**Never touch:** `mark.js`, `mark-plan.js`, `mark-parts.js`, `mark-grey.js`, `game/jumps.js`, `src/perf.js`, or another piece.
If a number of the plan is wrong, say so in your pull request and to whoever started you.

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

## Before you say it is done

1. Your links open in a fresh page with `&far=late`, and what each says is true.
2. Walk every stair, door and bridge of yours both ways with a script (`G.hold`), not by eye.
3. `node tools/poke.mjs mark` and `node tools/solid.mjs` on your ground.
4. `node tests/run.mjs links jumps start budget`. The region's share is 1,000 draws and 4 million triangles; the grey city from
   the keep is about a hundred draws and 0.8 million.
5. Pictures at High beside the page's own drawing of the same place.
