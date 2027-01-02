---
role: people
order: 20
files: src/actors/titan*, src/world/mark-gatehall-fight.js
from: his note on the card, 31 Dec 2026 (`docs/decisions.md`, "The new pieces he has tried")
---
# The giant stays on his feet when he is beaten

**His words.** "The giant should not fall over; he should stay upright. Falling over completely contradicts what happens after the fight when you make a decision on what to do with the power, as it either causes him to stay erect or collapses him."
**Make.** Beaten, he stops, sags and stands: spent, held up by the wound, so that one sees he could go either way. Then your choice does it: mend, and he straightens and holds; take, and he comes down. The two ends that exist are kept and begin from him standing.
**Free.** How he stands and how long it takes, up to about four seconds before the player may move on. No rule of the fight changes.
**Read.** `docs/devlog/4118.md`; the head of `mark-gatehall-fight.js`, which says what follows the fight; `mark-seal` has him "lying behind you", and that line changes too.
**See it.** `titan-fight` for the fall, `mark-seal` for the choice, `mark-seal-mend` and `mark-seal-take` for the ends.
**Done when.** The fight won with you on him, off him and under him, each ending chosen once: nobody is crushed or thrown, and he is standing at the moment of choice in all six. A strip of frames for each ending. The card's question: does he look beaten, and still up?
