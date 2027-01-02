---
role: rules
order: 27
files: src/game/moves.js, src/actors/player.js, src/core/audio.js, src/game/aimjumps.js, src/game/state.js+
from: his A on "A fourth blow for the other weapons?", 2 January 2027 (`docs/decisions.md`; the page is `docs/design/longer-chains.md`)
---
# A fourth blow at skill 50: the sword's in the game, the axe's and the mace's made

**His words.** His idea, 29 December: "we should consider adding chain attack extensions as perks for reaching certain skill levels (i.e. sword 50 unlocks step 4 in the combo chain, a slightly more powerful attack)." He tried the sword's, passed it, and chose "All of those" for the rest.
**Make.** (1) The sword's fourth blow in the ordinary game at Blade 50: the flag `longer` goes, and the level-up page says what you have learnt. (2) The axe's: wrenched back, it hooks the shield aside. (3) The mace's and the hammer's: straight down with both hands, and it shakes them most. Each at Blunt 50, after the third, as the page's table has it.
**Free.** The poses, the sounds, how long each takes. The page's strengths are first guesses: tune by what a whole chain does in a fight and say what you chose. One may always stop at three, and like the third it does its full damage only to somebody who is open.
**Read.** `docs/design/longer-chains.md`; `docs/devlog/4077.md`; `LONGER` in `src/game/moves.js` and `further` in `src/actors/player.js`. The bow, the maul and the two-handed axe stay as they are.
**See it.** `swing-fourth`; add `swing-fourth-axe` and `swing-fourth-mace`, each before four who stand still, one of them behind a shield.
**Done when.** A strip of eight pictures of each new blow, looked at from the front and the side: both feet where they should be, the weapon in the hand. The third leads into it with no jump. At 49 nobody has it and at 50 everybody does, an old save too. `G.bot`'s fights against the same five enemies, with and without. The card's question: do the axe and the mace feel like themselves?
