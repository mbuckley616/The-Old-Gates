---
role: rules
order: 27
files: src/world/oldstones.js, src/game/stones-quest.js, src/game/act-one.js, src/game/questmarks.js+, src/game/jumps.js+
from: his note on `mark-stones-crack`, 31 December 2026 (`docs/decisions.md`), and `docs/ops/powers-and-quests.md`
---
# The run, the great jump and the glide, as a quest with marks

**His words.** "We should add quest markers/make this a quest (honestly should do the same for every power like this one)." (his note on `mark-stones-crack`, 31 December 2026; `docs/decisions.md`)
**Make.** As the gate's light becomes yours the game says "Three stones out in the world have woken", and names none. That line begins an errand in the journal instead, with a mark for each: the small stone beside the north door (the run); the roof of the tall ruin over the bay, its way up through the breach (the great jump); the milestone at the far end of the old road, which wants both of the others (the glide), so its step opens when you have them. Any one you already have is ticked off. The first two in either order.
**And a fault, to be seen first.** `act:leap` in `oldstones.js` wakes in the first act alone (`acting()`). So a character begun before 28 December may never earn the great jump, nor the glide that asks for it. Show it on such a save. Then the stone wakes to anyone who has the light of wind's gate, whichever way their game began, and gives nobody a power twice.
**Free.** The errand's name and its lines: short, plain, drafts for him, listed in your entry. Where the stones stand and what each asks is settled (`docs/story/the-glide-and-the-great-jump.md`).
**Read.** The rows of these three in `powers-and-quests.md`; `world/oldstones.js`, `game/earned.js`; `windDone` and `LIT` in `game/act-one.js`; how `game/sitters-errands.js` makes a quest with marks.
**Pieces.** The journal, the compass and the map as they are.
**See it.** `act-run`, `act-stone`, `old-road-top`; add `stones-quest`, just as the light is yours.
**Done when.** From the light to the glide on marks alone, in a headless run. Save and load at each step. An older save gets the errand with what it has ticked off, and can finish it. The suites `act`, `smoke`, `jumps`. His question: could you find all three without being told?
