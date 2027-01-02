---
role: finisher
order: 10
files: src/world/build.js, src/world/ashenmoor-ways.js, src/actors/folk.js
from: his notes on the first act, 30 Dec 2026 (`docs/ops/act-one-notes.md`)
---
# Ashenmoor: the stumps, the inn’s passage, the well

**His words.** "Some of the entrances to houses have stone stumps in front of them, but they have no collision, so they just look dumb." "Upstairs hallway in the inn in Ashenmoor is too narrow to walk through … Got stuck right between the middle door and the railing of the staircase." "The well in Ashenmoor visually looks buggy. Transparent from some sides."
**Make.** The stones before the doors are solid, as drawn. The inn's upstairs passage is at least 1.1 m clear between every door and the rail, door open or shut. The well is closed from every side.
**Free.** The rail or the passage's wall may move, by up to 0.4 m. If that is not enough, stop and say what is.
**Read.** `docs/devlog/4125.md` for the size of such an entry; in `build.js`, search for the house's door stones, the inn's landing and the village well. See each fault before you mend it: some may have changed since he played.
**Pieces.** Only what stands there.
**See it.** `village-dusk`; `inn-chamber`, and walk from that room to the stair.
**Done when.** `node tools/solid.mjs` finds the stones; the walk from each of the inn's upstairs doors to the stair succeeds ten times in ten, running, along the rail; the well from eight sides. The card's question: can you walk about upstairs now?
