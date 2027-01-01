---
role: people
order: 3
files: src/actors/stride.js, src/actors/anim.js, src/actors/player.js
from: his note on the charge, 1 Jan 2027 (`docs/decisions.md`, "Dialog, the charge, and the ideas")
---
# The charge runs on the new legs

**His words.** The charge, passed with a note: "The legs still look like they use the previous running/sprinting mechanics - they move very oddly." And of the old run, 29 Dec 2026: "Knees don't drive up very high, and the legs just reach outward more, which looks really goofy".
**The cause, looked up.** He is right. `runs` (`src/actors/stride.js`, `step`) is on only where `mode === 'move' && !s.action`: "a blow has the whole body". The charge (`rush`, `src/actors/player.js`) is part of a blow, so for its seven metres at 7.5 m/s the body falls back to the old feet. The phase of the step is not moved on in a blow either (`anim.js`, where `this.phase` is counted).
**Make.** While a charge covers ground, the legs, hips and bounce are those of the sprint (Session 4094, "driving"); the arms, chest and weapon stay the held blow's. The run hands over to the blow's own last step with no foot sliding or snapping, also when it is cut short by a wall, an edge, an enemy or the button let go.
**Free.** How much the chest turns with the hips, and where the weapon is carried, if the two do not sit together.
**Not.** No number of the charge, and no other blow.
**Read.** `docs/devlog/4094.md`, `docs/devlog/4143.md`.
**See it.** `swing-heavy`, each of the four one-handed weapons, from the side.
**Done when.** A strip from the side, before and after, for sword and dagger; no foot that is down moves more than the sprint's own does; the suites that watch blows and the run are green. The card's question: do the legs run now?
