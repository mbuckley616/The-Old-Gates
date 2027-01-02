---
role: quests
order: 10
files: src/game/act-one-talk.js
from: his notes on the first act, 30 Dec 2026 (`docs/ops/act-one-notes.md`)
---
# Captain Ronan’s answers lead back to the others

**His words.** "Every dialog choice you have with Captain Ronan forces the conversation to end afterwards, you have to reinitiate the conversation 2 more times just to select each dialog option."
**Make.** In `RONAN` (`act-one-talk.js`), an answer that only tells you something (`inside`, `stone`) is followed by the ones not yet asked and by the leaving one, and not by the leaving one alone. The paper, the fight and the way in go as they do now.
**Free.** Nothing. **No word of his or yours is changed or added.**
**Read.** The `TALKS` of one person who does lead back, in the same file (`TALKS.oswin`); `docs/rules/play.md` on talk.
**Pieces.** `node tools/talkorder.mjs`.
**See it.** `act-warden` (turned away), and the North Door from there.
**Done when.** Every answer can be had in one talk, in any order, in each of his states (`turned`, `paper`, `open`, `openfought`, `out`). The same looked for in everybody else of the first act: a list of any other answer that ends a talk and should not, mended if it is this very fault. No card.
