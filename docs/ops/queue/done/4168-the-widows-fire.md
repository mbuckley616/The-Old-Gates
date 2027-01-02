---
role: rules
order: 4
files: src/game/chase.js, src/actors/gargoyle.js, src/game/quests.js, src/game/act-one.js, src/game/act-one-talk.js, src/game/actjumps.js, tests/act.test.mjs
from: his tap on "Which of the three open ideas should come first after the reset?", 1 Jan 2027 (`docs/decisions.md`)
---
# The widow's fire

**His words.** 26 Dec 2026: "It would be cool to have quests set in Ironhaven. Running across rooftops as well as through the empty city streets at night is a very cool vibe". His choice of B, the same day, is whole in `docs/decisions.md` ("Who runs over Ironhaven's roofs"): "you can ask her to put it out, or tell her you'll keep the secret, but the gargoyle comes immediately afterwards regardless." And 1 Jan 2027: the widow's fire, before the five waters and Varek's page.
**Make.** The quest of `docs/story/the-fire-on-the-tower.md`, in the ordinary game, its six steps in order: Captain Brynn asks, or you see the lantern; the chase; Nell at the top, beside the fire; your choice; the gargoyle, at once, whichever you chose; what she sees when it is dead, in two versions. After it the tower burns at night.
**What is there.** The chase (`src/game/chase.js`, on `ironhaven-chase` alone today, passed by him), its tower and brazier, the gargoyle and its fight (`src/actors/gargoyle.js`).
**Decided.** It is a side errand: the first act never waits for it, and it can be begun on the first visit to Ironhaven, before the village burns. She is not to be struck or hurt, and nobody is asked to spare the gargoyle: it is a force of nature. Jory is very likely dead and nobody proves it. Nell tells you herself, in the talk box. Every question stays on the list (Session 4165: begin from a main that has it).
**Draft, and marked so.** The names Nell and Jory, and every line: short, plain, hers a baker's. Ten lines for each of the three talks at most. Why she runs, when the tower is where she is going: she leads whoever follows her away first (the page's own offer). The watch lights the fire afterwards, and she brings the bread: a draft as well.
**Free.** How the gargoyle comes down to the tower; the journal's words; the reward, in keeping with the act's others.
**Mind.** The act's enemies are kept winnable: measure the gargoyle against a player as they first come to Ironhaven, and hold it to that here alone. A death at the top brings you back to the foot of the tower with the chase done. Left half way, by day or by a save, it is begun again the next night. Brynn has no *order* in the first act, and `act` checks that: this is an errand beside it.
**Read.** The page; `docs/devlog/3652.md`; `docs/devlog/3410.md`; the talk rule in `docs/rules/play.md`.
**See it.** Three jump-ins: Brynn's asking, the top of the tower before the choice, and the fight.
**Done when.** It is played from Brynn to the burning tower, both choices, in one sitting and over a save; the act's own suite is green with one check added. The card's question: does her story work, and is the fight fair?
