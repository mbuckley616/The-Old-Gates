---
role: rules
order: 26
files: src/game/ringcast.js, src/fx/ringfx.js, src/game/gatecastjumps.js
from: his A on "What should the Ring of stones do?", 2 January 2027 (`docs/decisions.md`)
---
# The Ring: press again, and you throw the stones down

**His words.** It feels like a worse version of the Water Spring power. Offered: "You throw the stones down. It comes up as now. Press F again and the stones fall outward on everyone around. Today you only get that at Arcana 100." He chose it.
**Make.** F with the Ring up throws the stones outward from the very first, whatever your Arcana. It is the point of the spell, so it must be worth waiting for: seen coming, heard, and strong enough that somebody pressed round by four wants to let them come close first.
**Free.** Its strength at each step of Arcana, how far the stones fall, and what Arcana 100 gives in its place (it still needs something of its own; say what you chose). What happens to one caught inside with you. Whether the stones lie a moment where they fell.
**Read.** The head of `src/game/ringcast.js`, its steps and `again`; `docs/devlog/4071.md`; `docs/design/gate-casts.md`. The Water Spring's numbers, in `src/game/gatecast.js`: the two should be good for different things, and the card says in a sentence what each is for.
**See it.** `gate-cast-stone`, `gate-cast-stone-100`, `gate-cast-stone-taken`. Four enemies who come at you.
**Done when.** At Arcana 10, 50 and 100, mended and taken: the stones fall on everybody round the ring and never on you or whoever fights beside you. A gate that rests on them still stays up. The words on the power's page and under the bars say it. The same fight measured with this and with the Spring. The card's question: would you choose the Ring now?
