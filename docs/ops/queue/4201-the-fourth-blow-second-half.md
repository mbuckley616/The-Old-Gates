---
role: rules
order: 28
needs: 4200
files: src/game/moves.js, src/actors/player.js, src/core/audio.js, src/game/aimjumps.js, src/game/state.js+
from: his A on "A fourth blow for the other weapons?", 2 January 2027 (`docs/decisions.md`; the page is `docs/design/longer-chains.md`)
---
# A fourth blow at skill 50: dagger, greatsword, staff and wand

**His words.** As in 4200: he chose "All of those".
**Make.** The dagger's two quick stabs as one blow (Blade 50); the greatsword's full turn on the heel, level, that hits all round you (Blade 50); the staff's and the wand's dart that splits in three (Arcana 50).
**Free.** As in 4200.
**Read.** `docs/devlog/4200.md` first: what it learnt holds here. `docs/design/longer-chains.md`.
**See it.** Add `swing-fourth-dagger`, `swing-fourth-great` and `swing-fourth-staff`. The greatsword's has enemies on every side; the staff's has three abreast.
**Done when.** As in 4200, for these. The greatsword's turn does not spin the camera, and its feet pivot and do not slide. The card's question: which of the five is the best, and is any of them wrong?
