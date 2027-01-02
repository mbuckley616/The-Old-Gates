---
role: rules
order: 40
files: src/world/crewfight.js, src/game/crew-raid*, src/game/raid*, src/game/crew-quiet.js, src/ui/shout.js
from: his note on the card, 31 Dec 2026 (`docs/decisions.md`, "The new pieces he has tried")
---
# Raids: harder at the top, quieter, and a captain who kneels

**His words.** "The 'dangerous' crew was not that hard to defeat / Raiders often prioritize trying to attack me even if they have my crewmates actively attacking them / The chat popups are super distracting, in that they appear on like 3 different places on screen. I also find the 'Victory' popups from the crew to be corny and not adding much value. I'd rather the raider captain get 'downed' when he or she is defeated, force a dialog exchange, and either ask for mercy or a swift death, in order to spare their crew (or themselves)."
**Make.** The very dangerous crew harder. A raider turns on whoever is hitting him, through `targetOf`. What is said in a raid appears in one place. The crew say nothing on winning. A beaten captain goes down on one knee, the fighting stops, and the talk box opens: mercy, or a quick death, for the crew's sake or their own, and you choose.
**Free.** The numbers. The captain's lines are **drafts**, one short talk that fits all five captains, on the Dialog tab with the piece.
**Read.** `docs/devlog/4123.md`; `docs/rules/fights.md` on `targetOf`; `raidyield.js`.
**See it.** `raid-danger`, `raid-mildred`, `raid-surrender`.
**Done when.** Ten raids of each kind with `G.bot` and the crew: won, lost, your health at the end. Who each raider aimed at, second by second, in one of them. Both answers to the captain played, with men still standing and without. It stays on its links. The card's question: is the dangerous crew dangerous?
