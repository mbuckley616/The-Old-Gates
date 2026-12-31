---
role: rules
order: 20
files: src/game/moves.js, src/actors/player.js
from: his note on the card, 31 Dec 2026 (`docs/decisions.md`, "The new pieces he has tried")
---
# The charge goes further, with every one-handed weapon

**His words.** "The charge does not last long enough / cover enough ground, and it also only works for the sword. I think I would want this to work for every one-handed melee weapon."
**Make.** Holding the heavy attack carries you forward with sword, axe, mace, dagger and whatever else is held in one hand, further and for longer than today's four metres.
**Free.** The numbers, as first guesses: begin at seven metres. The great weapons do not change.
**Read.** `docs/devlog/4120.md`; `rush` in `src/game/moves.js` (the note above it and the `heavy` row) and in `player.js`.
**See it.** `swing-heavy`, with a weapon of each kind on the wheel.
**Done when.** Measured for each weapon: metres, seconds, stamina, and what it reaches. Somebody who only holds the button does not win against the Warden or a Duelist (`G.bot`, five tries each, as 4120 did). It stops at a wall and an edge. `node tools/curve.mjs` twice prints what main prints, or your entry says why not. The card's question: does it close the distance now?
