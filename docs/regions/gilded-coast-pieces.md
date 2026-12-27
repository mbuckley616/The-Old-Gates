# The Gilded Coast: how a piece is built

One page for a session that has never seen this game. What the region is and looks like: [gilded-coast.md](gilded-coast.md).
Every field, and whose ground is whose in metres: the comment at the head of `src/world/coast-parts.js`. Read both, then
`CLAUDE.md`.

**What stands now** (Session 3697): the land, sea, river and roads, the shut join to Ironhaven, and the whole region in plain
blocks (`coast-grey.js`), solid, with the houses laid by the house kit. Four links show it: `?jump=coast` (the cliff's edge, the
view the region is for), `coast-sea`, `coast-palace`, and `coast-over` (a deck in the air: glide down to your piece).

## A piece is one row

Your file is there already, `src/world/coast-<piece>.js`, with an empty row. You fill the row, and add files of your own
named `coast-<piece>-*.js`. Build it in `build(g, zone)`; name the grey blocks you have replaced in `replaces`; they go.

| You want | Field |
|---|---|
| Ground at another height; no trees; land cut open | `land`, `clear`, `holes` |
| Paving, grass, crops, bare earth | `paint(T)` |
| Enemies, packs, animals | `foes`, `packs`, `life()` |
| A room behind a door | `rooms` (the row at the head of `ironhaven-rooms.js`) |
| A wayshrine, a bed for the night | `shrines`, `beds` |
| A name on screen; a mark on the map | `names`; call `mapMark('coast', …)` |
| Music, the sound of the air | `scores` with `music(x, z, hour)`; `mix(m)` |
| Something that moves or changes | `tick(dt, p, hour)` |
| Rising air | `lifts` |
| Jump-ins, and views to be counted | `jumps(kit)`, `views` |
| Lamps and lit windows | `lit`, returned by `build`: piece 26 turns them into light |

## Never touch

`coast-parts.js`, `coast.js`, `coast-plan.js`, `coast-grey.js`, another piece's file, `game/jumps.js`, `src/perf.js`, `index.html`.
If you think you must, a field is missing: message whoever started you. Only piece 1 changes `coast-kit.js`; only piece 26
changes `render/lamplight.js`; only piece 25 may reach into everything. Nothing in the game may import your file but the list.

## Rules that save an hour

- **Numbers come from `coast-plan.js`:** `PLAN` (where each thing stands), `H` (heights), `STREETS`, `cityY(x, z)`, `riverD`,
  `inland`. The city's high ground is at 36, its quays at 3, the palace's deck at 36, the sea at 0. North is −z.
- **Stay inside your box**, but keep `ROADS` and `STREETS` open where they cross it: the next piece's streets run into yours.
- **Paving** is a mesh named `coast:<piece>:paving`, on the land, with no floor of its own. **Stairs** are `coast:<piece>:stair`, over a
  sloped `zone.floor` laid within 18 cm of the treads. A block more than 35 cm high stops a walker.
- **Under a bridge or a deck keep the land well below it, or level with it and flat.** Land that rises through a floor
  steeply stops a walker dead, as on a cliff.
- **Far shapes:** draw finely within about 90 m and plainly beyond (`nearFar`, `world/ironhaven-outside-kit.js`).
  `greyMesh('<stand-in>')` from `coast-grey.js` is a far shape ready made.
- **The shoulder** (`SHOULDER`, `coast-plan.js`) is the view the region is for: nothing taller than grass on it, its brow and
  its edge left as they are. Piece 11 works round it.
- **Ribs or a net crawling over a flat face** are a mesh shading itself. Close your shapes and use `Mesher`'s own material; one drawn
  from both sides needs `shadowSide = THREE.BackSide`. The Court's grey paving is clean; piece 3 lays the real one.
- **Ids are for ever:** `coast:<piece>:<what>`; a room's is `coast-<what>`. A jump-in's `at` is written in numbers.
- **Words** on screen are drafts unless the canon has them. No history, no named people, no lines of talk.

## Done means measured

1. **Walked:** every street and stair of yours, both ways, by a script holding *forward*; the main road from `coast` to the Court
   still walks.
2. **Solid as drawn:** `node tools/solid.mjs` on what you built; nothing passed through, nobody on air.
3. **Counted:** draws and triangles at High from `coast`, `coast-over` and your own jump-in, before and after. A piece may add
   about 40 draws and 150,000 triangles to the view from the lip. The budget is 1,000 draws and 4 million triangles.
4. **Loaded:** the region's load before and after, on the same machine. It is 2 s now; the whole Coast must stay under 5.
5. **Looked at:** your jump-in and `coast` at High, before and after, beside the art `gilded-coast.md` names for your piece.
6. **Suites:** `jumps`, `smoke`, `budget`, `saves`, one at a time. `G.errs` names a clash in the rows.

## The order

1 (the house kit's coast look) alone among what uses houses, with 2 (palace), 4 (gardens), 11 (the lip and the scarp road) and 13 (the
broken bridge) beside it. Then 3, 5, 6, 7, 9. Then the rest; 26 after the quarters it lights; 25 last.
