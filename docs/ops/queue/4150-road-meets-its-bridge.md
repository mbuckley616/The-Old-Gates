---
role: tester
order: 10
files: src/world/build.js, src/world/layout.js, src/world/land.js, src/actors/arms.js, src/game/jumps.js+
from: his notes on the first act, 30 Dec 2026 (`docs/ops/act-one-notes.md`)
---
# The road that misses its bridge, and the white bows

**His words.** "The road no longer aligns with the bridge over the river just north of ashenmoor." "Bows held by outlaws / enemies appear Bright White, and stand out VERY clearly at night."
**Make.** The road runs onto the bridge, and off it, down its middle. An enemy's bow at night is as dark as the hand that holds it.
**Free.** Which end of the road bends, within 20 m of the bridge. The bridge and the river stay where they are.
**Read.** The bridge is at x 112, z 30 (`layout.js` and `land.js`, which must agree); search those two and `build.js` for the road that crosses it. For the bows: `roguebow` and `oldbow`, what they are drawn with, and what other thing in a hand is right at night.
**Pieces.** The bow's own model with the shading other weapons have. If the cause is another, stop and say what it is.
**See it.** `village-night` for the hour; add `north-bridge`, on the road twenty metres short of the bridge.
**Done when.** From above, the road's middle is within half a metre of the bridge's at both ends. The brightness of bow and sleeve at midnight, before and after, in numbers, for every bow an enemy carries. Two pictures. The card's question: does the road meet the bridge?
