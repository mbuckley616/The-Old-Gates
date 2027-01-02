---
role: finisher
order: 34
files: src/world/woodcut.js, src/world/mill.js, src/world/seafar.js, src/game/loot.js, src/actors/foes.js, src/world/duelcourt.js
from: "Left over" in the pull requests of Sessions 4198, 4156 and 4188, 2 January 2027
---
# Four small things left over from one night

**Make.** Each is small, has been seen by the one who left it, and has one right answer.
1. Two of the woodcutters' stumps stand in the wheat, inside the south-west corner of the field south of Tom's farm (`src/world/woodcut.js`, the scatter of stumps). No stump inside a field's wall: the walls are in `src/world/build.js`, which you read and do not change.
2. The windmill's track turns along the inside of the sheep pasture's south wall and goes out under its corner (`millPaint`, `src/world/mill.js`). It comes out by the new gap with the gate and turns outside the wall.
3. All three Duelists at the sword school leave a Duelist's clasp, worth 130, after every rest. Only the third does (`TROPHY`, `src/game/loot.js`; given by kind in `src/actors/foes.js`). Every other Duelist keeps his.
4. Far off at sea the old curtain of rain (`rain` in `src/world/seafar.js`) is still drawn beside the new squall (Session 4188), which does the same and better. The old one goes, with what only it used.
**Free.** Where a stump goes that is moved, by up to 4 m. How far outside the wall the track runs, 1.5 to 3 m.
**Read.** `docs/devlog/4198.md`, `4156.md` and `4188.md`, each at "Left over" or "Needs eyes".
**See it.** `farm-walls`, `mill`, `duelcourt-third`, `sea-squall`.
**Done when.** One picture each of 1, 2 and 4, before and after, from the same spot, and 3 counted over ten kills of each man. The valley's other stumps stand where they stood. No card of its own: say what you did in a line each, and the producer adds it to the cards there are.
