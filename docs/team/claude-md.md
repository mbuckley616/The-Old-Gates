# What CLAUDE.md would say once the team is on

A draft for Michael (Session 3157, 8 Dec 2026), **applied in Session 3162 the same day, in a pull request held for him
to read.** CLAUDE.md described a team of ten that reported through a producer. With three routines and no producer,
these passages changed. The table is the draft as it stood; what was written differently is listed under it.

| Where | Now | Would read |
|---|---|---|
| The fresh start, "The routines are paused" | All ten are off until he approves new prompts. | Three make the team (his C6 A): a places builder, a systems builder and a critic, each on a prompt he read first (`docs/team/`). The other seven of the old game stay off, and none is ever switched on with its old prompt. |
| The files | `docs/team/` and `docs/reports/` are not named. | `docs/team/` holds the prompts as approved; `docs/reports/` the critic's reports, one file a run. `docs/critic.md`, `docs/critic/`, `docs/proposals.md` and `docs/ops/prompts/` join the old game's history. |
| Cloud sessions | Only the producer notifies Michael. | Only the critic brings Michael what waits on him, in its one Slack post a day. Every other session raises a `DECISION:` issue and stays silent. A local session he answers in chat still writes his `Michael:` line itself. |
| A routine's run, its first line | "No routine runs at present." | Removed. |
| Freeze | A deep-work card opens it; the producer closes an orphan. | Any session that rewrites files both builders use opens it, naming the paths, and closes it when its PR has merged. A local session does the same. The critic reports one left open over a day. |
| Overlap | "the builders and QA" | "the builders" |
| Session numbers | Counted across origin/main and every `origin/auto/*` branch. | Counted across origin/main and the `origin/auto/*` and `origin/claude/*` branches pushed since 8 Dec 2026. The 1,900 older ones are the old game's and none is above 3149. |
| One branch, one PR | Names the deep-work card as the exception. | No exception. |
| A red of your own first | "Then anything the backlog files for your lane by name." | "Then whatever the critic's latest report lists as broken for your lane." |
| (new) Two lanes on one item | Not said. | The lane named first leads. It builds its half with a plain stand-in for the other's and adds what is owed to the item's own line, named for the other lane, which takes that before new work. |
| Michael's answers | The producer writes the `Michael:` line. | The critic writes it from his answer in Slack, or a local session he answered in chat. |
| Blockers | The producer checks every run and raises a card on the control room. | The critic checks once a day and raises each stall in its Slack post, as `**Blocker — <what>**` with two or three fixes. |
| The room | Decisions are the producer's alone; the producer routes. | Decisions are the critic's alone. Nobody routes: a builder takes its work from the backlog and the critic's report. |
| Roles | The team is paused. | The places builder makes the land, buildings, light and bodies (`places`; `[places]` and `[bodies]`). The systems builder makes the rules, the interface and the suites (`systems`; `[systems]`, `[interface]`, `[QA]`, and `[quests]` only from text already written). The critic plays the jump-ins, reports and carries questions (`critic`). A new line of talk is Michael's, or a local session's with him. Work that crosses both lanes (regions in the code, 4.1) is a local session's. |

## As applied (Session 3162): where CLAUDE.md differs from the table
- **Michael's answers** (his 2B). Not "the critic writes it from his answer in Slack". The lane that asked reads his
  reply in the thread under the critic's post, records it (the `Michael:` line, a comment on the issue, the issue
  closed) and builds from it. The critic records what is left. A `DECISION:` issue names its lane on its first line.
- **The room.** Questions are posted by the critic alone, numbered, and answered in that post's thread (`1B 2A`); a
  letter reaction is no longer an answer, since one post can hold several questions. A note of his that names a lane is
  that lane's instruction, and the critic names in its report any note nobody has taken up (the producer used to file them).
- **Blockers.** The stalls are the three the critic's prompt names (a lane silent two days, a PR held a day, a question
  open two). The old list's "a phase with nothing left" shows up as a silent lane, and "a routine failing" is not
  something the critic can see.
- **The control room** has a section of its own since Session 3164 (his 1C, and his taps on the page): who writes what,
  that a tap answers a question as a reply in Slack does, and that the critic alone posts a pipeline approval he tapped.
- **The Studio Floor's switches** for The Old Gates are named as still holding the old team's schedules (the fresh start).
- **Roles** adds that anything he starts in chat is a local session's.
