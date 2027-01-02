---
role: tester
order: 20
files: index.html
from: the team's own list (`docs/ops/after-the-pilot.md`, "Left over from round twenty-three")
---
# The list of what the game loads first, made again

**His words.** None. `tools/preload.mjs` has not been run since round twenty-two; on 1 January its `--check` named 46 modules that are missing from the list. Nothing is broken by it: they are only fetched later, one after another, so the title takes longer to be ready.
**Make.** `node tools/preload.mjs`, which writes the list in `index.html` again.
**Free.** Nothing. The build tag in the same file is not touched.
**Read.** The head of `tools/preload.mjs`.
**Pieces.** That tool.
**See it.** The title, and New Game.
**Done when.** `node tools/preload.mjs --check` says that the list is whole; `smoke` and `start` are green; no line of `index.html` outside the list has changed. No card.
