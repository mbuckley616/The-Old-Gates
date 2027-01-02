---
role: rules
order: 30
files: src/game/questmarks.js, src/game/journal.js, src/ui/journal.js, src/ui/worldmarks.js, src/ui/minimap.js, src/ui/atlas.js, src/game/jumps.js+
from: his notes on the first act, 30 Dec 2026 (`docs/ops/act-one-notes.md`)
---
# Who has work for you, and which quest is the main one

**His words.** "Quest markers for who can offer new quests should probably be added. It’s also difficult to know if someone is an interactable NPC or if they’re just a ‘background’ NPC, but this could help with that somewhat." And: "Main Quest should have some sort of different coloration for Quest Markers / in the Quest Journal." And: "We need better map markers for a lot of the misc discoveries, like old buildings, jousting field, etc. Map looks very bare because those are not represented."
**Make.** (1) A small mark over anybody who has a quest you have not taken, seen from about 25 metres. (2) The main quest in a colour of its own, the same on the mark, the compass, the map and in the journal. (3) A mark on the map for each place you have found that has none today, by kind: ruin, tower, field, cave, camp, mill.
**Free.** The shapes, in the manner of the marks there are; the shades; how they fade. Nothing on the screen that is not needed.
**Read.** `questmarks.js` and `worldmarks.js` whole; how the atlas inks a place (`mapink.js`).
**See it.** Add `marks-new`: Ashenmoor by day, one with new work, one with the main quest and one with nothing, in view; the map one key away.
**Done when.** The three read apart at arm's length on a phone-sized picture and to somebody who does not see red from green. Every place that can be found has a mark or is named as left out. The card, with a picture: can you tell at a glance who has work for you?
