---
role: rules
order: 22
files: src/world/roadside.js, src/world/roadside-night.js, src/world/roadside-foes.js, src/game/jumps.js+
from: his notes on the first act, 30 Dec 2026, piece F, and his C on "The long walk between places", 2 January 2027 (`docs/decisions.md`)
---
# More to meet on the first valley's roads, and the Uncleared at night

**His words.** "There is a lot of empty space between locations you can run to. I think we need slightly more enemy / encounter density, especially since you have to run to everything at the start. Maybe giving you a low-tier horse as an early quest reward wouldn’t be terrible." And: "There is some mention of the ‘Uncleared’ walking around at night, but I don’t really see any at all." His C: "Both, the roads first."
**Make.** In the first valley, on and beside the ways a player runs in the first act. **By day,** a few more enemies and small finds, so that no stretch of a road is longer than about forty seconds of running with nothing to see, meet or pick up. **By night,** the Uncleared walk the roads: alone or in twos and threes, slow, with the ember in them seen from a long way off, so that you can go round. They come up out of somewhere and are gone by dawn; they do not pop into being in view.
**Free.** Where each stands and who it is, from the enemies the valley has; how many walk, as first guesses. "Slightly more" is his word: a road is still a road, and one who only wants to get home can. None within sight of Ashenmoor's houses, none where a quest puts its own.
**Read.** The head of `src/world/roadside.js`; `src/world/chapelkeep.js` and `barrow.js` for how the Uncleared come by night; `docs/rules/fights.md`; backlog 1.14.
**Pieces.** `road({...})` and its `foes`; the bodies as they are.
**See it.** `roads-day` and `roads-night`: the road north of Ashenmoor at noon and at ten in the evening.
**Done when.** A table of every stretch between two places in the valley: seconds of running with nothing, before and after. A runner with the first weapon, started ten times at night from the crypt hill, reaches the village alive at least nine times without fighting. The frame's cost on the busiest stretch. Rested places stay quiet. The card's question: is it still too empty, or now too much?
