---
role: rules
order: 50
files: src/actors/foes.js, src/game/jumps.js+
from: his A, 16 Dec 2026 (`docs/decisions.md`, search "leash-end")
---
# An enemy at the end of its range goes home, whole

**His words.** A, "It draws off, whole": an enemy shot at the end of its range goes home and is whole again within about a second, and a shot does not turn it round.
**Make.** That, everywhere. Today it is so only for one that cannot reach you (`drawOff`); one that has come to the end of its range is set to `return` without it.
**Free.** Nothing but where in the code.
**Read.** The option's note in decisions; `drawOff` and every place that sets `ai = 'return'` in `foes.js`.
**See it.** Add `leash-end`: a bow in your hand, an outlaw at the end of his range.
**Done when.** Ten kinds of enemy drawn to the end of their range and shot as they turn: each goes home, is whole within a second and a half, and does not come back for a shot. A boss, a band and one with a way of its own (`via`) among them. `node tools/curve.mjs` twice. The card's question: does it feel fair?
