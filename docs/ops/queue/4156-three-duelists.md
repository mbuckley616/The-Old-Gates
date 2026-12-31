---
role: rules
order: 25
files: src/world/fieldkeep.js, src/world/duelcourt.js, src/world/deepwood.js, src/game/jumps.js+
from: his yes to the sword school, 31 Dec 2026, and his ask of 28 Dec (`docs/decisions.md`, "The bouts at the tiltyard")
---
# Three Duelists at the ruined sword school

**His words.** "This could be a really great place for a duelist as well. Maybe somewhere else in the game we can repeat this but with 3 duelists." The place for it is built (4056) and he has passed it: "Looks right", 31 December.
**Make.** Three Duelists hold bouts in the court as the outlaws do at the jousting field: one steps into the round, two wait on the roofed walk, and each comes out when the one before him is down. Break the terms and all three come.
**Free.** How each differs from the last (weapon, stance, what he answers), so that the third is the hardest and none is the same fight again. Their health and pace, as first guesses. Three in a row belongs to a player of the second region: say what level you built it for.
**Read.** `docs/devlog/4056.md` ("Needs eyes" and what it leaves for this piece), `docs/devlog/3925.md`; `BOUTS` in `src/world/fieldkeep.js`; `courtAt` and `C.walk` in `src/world/duelcourt.js`.
**See it.** `duelcourt`; add one that begins at the third man.
**Done when.** `G.bot` fights all three, five tries, and somebody who only clicks loses to the second at the latest. Break the terms from each side of the court: all three find a way to you, and none falls off the walk. They are back after a rest, as every camp is. The walk's roof and the chest can still be had without a fight. The card's question: is each of the three a fight of his own? Any line they say is a draft for him.
