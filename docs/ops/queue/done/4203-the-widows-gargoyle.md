---
role: rules
order: 24
files: src/game/widow-top.js, src/actors/gargoyle.js, src/game/grades.js, src/game/jumps.js+
from: his note on The widow's fire, 2 January 2027 (`docs/decisions.md`)
---
# The thing that comes to the widow's fire is no ordinary gargoyle

**His words.** "This gargoyle is pretty easy to kill. Maybe we make it a special gargoyle that's a bit harder? One well timed block and I can kill it in like 3 seconds."
**Make.** A gargoyle of its own for that roof, told apart at a glance and a bit harder. First the fault he found: a block as it dives staggers it, and staggered it has no hide at all (`f.armor = 0`), so one good block is most of the fight. A well-timed block must still be the best thing you can do, and never the whole of it.
**Free.** What is special about it, in its looks and in one thing it does that no other gargoyle does; the fire is there to be used. Whether the mending goes to every gargoyle or to this one: if to all, measure the others, and change none of them by much without saying so.
**Read.** `docs/devlog/4168.md` (the roof, the fights and how they were measured) and `docs/devlog/3410.md`; `think`, `onParried` and the line that sets `f.armor` in `src/actors/gargoyle.js`; `docs/design/enemy-grades.md`.
**See it.** `widow-fight`.
**Done when.** A scripted fighter who blocks each dive in time, with the iron sword a new player has and again with a good one of the second region, needs at least four such openings and not under 40 seconds; one who never blocks or dodges mostly loses; the one who dodges most blows still wins. He fell off that roof in four fights of ten, in 4168: no more than that now. The card's question: is it a fight now?
