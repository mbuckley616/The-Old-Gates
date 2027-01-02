---
role: places
order: 20
files: src/world/farmstead.js, src/world/roadside-farm.js, src/world/build.js, src/world/land.js, src/game/jumps.js+
from: his notes on the first act, 30 Dec 2026 (`docs/ops/act-one-notes.md`); the second half of 4137
---
# The farms fit inside their walls: the mending

**His words.** "A lot of the farms’ dimensions do not match their perimeter walls – they pass outside of the walls, and also areas inside of the farm perimeter walls are left as bare grass."
**Make.** 4137 found why and tried the cure: the crops and the walls are turned in opposite directions. Put in the three changes to `src/world/land.js` that `docs/devlog/4137.md` writes out, and then what it lists as still to do: a gap in the sheep pasture's south wall where the windmill's track goes through it, the `farm-walls` jump-in, and no tree standing in a wall.
**Free.** What grows where, headlands and gates, a wall moved by up to 3 m, a tree moved out of a wall. The valley's land and river are approved: build on them, do not reshape them.
**Read.** `docs/devlog/4137.md` whole, and its picture, `docs/look/night/4137-farms-before-and-tried.jpg`; `docs/devlog/4150.md`, which moved the main road by the north bridge tonight.
**See it.** `farm-room` for the nearest one; add `farm-walls`, on the hill above two of them. Before and after from the same spot.
**Done when.** No crop outside a wall and no unexplained bare grass inside one, at every farm 4137 lists, seen from above and from a walker's height. The grass, the crops one walks through and the map's tilled ground agree with the new paint. Draw calls in the valley's busiest view no higher. The card's question: do the farms look like farms now?
