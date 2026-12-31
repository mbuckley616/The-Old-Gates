# The queue

One small file a brief, `<number>-<name>.md`. The number is the session that will build it, its branch (`auto/<role>-<number>`) and its devlog entry. **The producer alone writes here**, and a chat of Michael's at his word.

| Where it lies | What that means | Who moves it |
|---|---|---|
| `docs/ops/queue/` | to be built. Its branch, if there is one, says who is on it | the producer puts it in |
| `docs/ops/queue/done/` | built and landed | the pull request that builds it, with `git mv` |
| `docs/ops/queue/closed/` | checked against his words, its card posted | the producer |

`node tools/next.mjs <role>` gives a role its next brief; `--check` says whether the files here are well made; `--number` gives the next free number.

## The form
```
---
role: places | people | rules | finisher | quests | tester | writers
order: 100                      the lowest goes first; leave gaps of ten
files: src/world/a.js, src/game/jumps.js+      what it may change. + is a file it adds a line or two to, as others do
from: his word, and where it is written
needs: 4136, 4137               briefs that must land first (leave the line out if none)
waits: his look at the court    what of his it waits for (the same). Taken out when he has answered
---
# What is made, in one line

**His words.** Quoted, whole where they are short.
**Make.** The one thing, and what is decided about it.
**Free.** What the builder may settle. Everything else a player would see, hear or feel is asked about.
**Read.** The pages, entries and modules it needs, by name. Nothing is read that is not here or that the work does not lead to.
**Pieces.** Ready pieces to use, by name (a finisher's brief always; else where there are some).
**See it.** The jump-in, and the picture it must match.
**Done when.** What must be true, in things that can be checked. The question for his card.
```
Under a page. A brief that needs more is two briefs, or its design is still open. For the three Sonnet roles every line is filled in, or it is not given to them (`docs/team/sonnet.md`).
