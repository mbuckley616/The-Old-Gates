---
role: finisher
order: 35
files: src/world/sea.js, src/world/seachart.js, src/world/seaplaces.js, src/world/crew-aboard.js, src/perf.js
from: "Left over" in the pull requests of Sessions 4187, 4173 and 4188, 2 January 2027
needs: 4187
---
# The sea: the whales' stand-ins go, and four views to measure

**Make.** Small things, each with one right answer.
1. Three grey drums stood in for the whales before there were any (`whale` in `src/world/sea.js`, set down at `SMALL.whales`, `src/world/seachart.js`). They go, and so does the place on the chart that belonged to them, unless the chart marks the whales' road there. The crew's call "Something breathing, {way}. More than one." is kept, and is called for the real whales (`src/world/seawhales.js`, which you read and do not change) when they first come in sight, once a crossing. If nothing that file already tells the rest of the game is enough for that, leave the call out and say so.
2. `SPOTS` (`src/perf.js`) gets four rows, each with the jump-in that shows it best: the Floes, the Drum from near by, the squall about the ship, and the whales round the ship.
**Leave alone.** The arch and the stacks, which have stand-ins of their own and briefs to come.
**Read.** `docs/devlog/4187.md`, "Left over"; the head of `src/perf.js`. `src/world/seaisle.js` and `src/world/seasquall.js` ask `SMALL` where to keep clear: read them, change neither, and say if anything moved.
**See it.** `sea-whales`, and the chart opened at sea.
**Done when.** No grey drum is left where the whales swim, seen from the deck in a picture. An old save at sea loads. `?perf=short` still takes about a minute: the new rows are in the long list only.
