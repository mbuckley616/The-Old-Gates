---
role: quests
order: 5
files: src/game/quests.js, src/game/act-one-talk.js, src/game/crew*.js, src/game/sitters.js, src/game/ship-words.js, src/game/raid*.js, tools/talkorder.mjs, tools/control-room/talk.mjs
from: his notes on two cards, 31 Dec 2026 (`docs/decisions.md`, "The walkway, Renaud, and the talks that lead back")
---
# Every question stays to be asked, with everybody

**His words.** "Generally though, I don't like 'deleting' dialog options as the conversation progresses. You should be able to ask questions again, in case you forgot the response / misclicked. We should try to follow the Elder Scrolls dialog model (Oblivion/Skryim) in that sense as much as we can." And: "just because someone says 'go do a thing' doesn't mean the conversation always ends."
**Make.** The same as `leadBack` does for five people of the first act, for everybody else who can be talked to: after an answer that tells you something, the list it was asked from comes back whole, what was asked with it.
**Decided.** No word is changed or added. What leaves the list is only what is no longer true: an errand taken, a thing handed over, a price paid. A threat, a fight and a send-off that moves the world end the talk as they do now.
**Free.** Whether it is done for each talk or once in `Talk` (`src/game/quests.js`). Once is better if it can tell a question from a deed without a list of names.
**Read.** The talk rule in `docs/rules/play.md`; `docs/devlog/4162.md`; `leadBack` in `src/game/act-one-talk.js`.
**Pieces.** `node tools/talkorder.mjs`. The Dialog tab (`tools/control-room/talk.mjs`) and `talkorder` print a talk as written: have them say which answers bring the list back.
**Done when.** A table of everybody who can be talked to: which answers bring the list back, and each that still ends a talk with its reason in a few words. Every list walked at random without a throw or a dead end. The card's question: is there anybody left who cuts you off?
