---
role: quests
order: 10
files: src/game/act-one-talk.js, src/game/act-one.js, src/game/quests.js, src/game/actjumps.js+
from: his notes on the first act, 30 Dec 2026, and the drafts of Session 4152
waits: his yes to "The first hour's talk, written again" (card writers-14)
---
# The first hour's talk goes into the game

**His words.** Filled in from his answer on the card. What he rewords on the Dialog tab goes in as he wrote it.
**Make.** The five trees in `docs/story/talk/draft-act-*.json`, word for word, in the place of what Bram, Tom, Edna and Brother Oswin say; the replies when an errand is taken; the guards' line and Nessa's; the journal's sentences. All of it is in `docs/story/the-first-hour.md`, and its last part, "For whoever builds it", says what the game must remember.
**Free.** Nothing that is said. Where a line does not fit a state the game can be in, stop and say which.
**Read.** `docs/story/the-first-hour.md` whole; `docs/devlog/4165.md` (a question comes back by itself); `docs/rules/play.md` on talk.
**Pieces.** The trees; the talks as they stand (`act-one-talk.js`, `T` in `quests.js`); `node tools/talkorder.mjs`.
**See it.** `act-one` (Bram), `act-edna` and the links beside them in `src/game/actjumps.js`; add one for Tom and one for Brother Oswin, each with `&fresh=1`.
**Done when.** Each talk is held in every order, by day and of an evening, indoors and out. "This is his skin" is said only by one who took the old wolf's own; killing the wolf before meeting Tom, and taking the errand from the notice, each have their own line. A save made before this still finishes each of the four quests. The card's question: do you know now what each of them wants from you?
