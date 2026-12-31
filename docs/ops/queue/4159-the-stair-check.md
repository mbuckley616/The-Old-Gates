---
role: tester
order: 15
files: tests/moments.test.mjs
from: Session 4130's devlog, "Needs eyes"
---
# The cliff stair's jump check, with nobody striking at the jumper

**His words.** None: found by Session 4130 as it counted jumps.
**Make.** In `tests/moments.test.mjs`, the check that begins with the jump-in `cliffstair-gap` takes the four outlaws out of `G.foes` and no more. One cut out that way still strikes, so a jump can fail for a reason that is not the stair's. Take them out so that they cannot (4130 set `dead` as well), and say so in the comment.
**Decided.** The nine jumps, their places and what counts as a miss stay as they are. The comment above it still says that the stair's foot stands out from the rock; since 4130 it is back by the rock and the walkway is wider: put that right.
**Read.** `docs/devlog/4130.md`; that check, and nothing else of the suite.
**Done when.** `moments` passes three times running, and the check still fails on 4117's parent with the outlaws gone (`git show` its `src/world/cliffstair.js` into place, run, put it back). No card: there is nothing for him to see.
