# The team for this game: three prompts, approved and not yet applied

Session 3157, 8 Dec 2026. Backlog item 0.7, Michael's C6 A: "no routine until stage 0 is in, then three at most (places,
systems, a critic who plays the jump-ins), each with a new prompt he reads first."

**Nothing here is applied.** All ten of the old game's routines are off, and stay off until stage 0 is in. Michael read
the three prompts in chat on 8 Dec 2026 and answered: "As drafted" (`docs/decisions.md`).

| Routine | Prompt | Takes | Re-points |
|---|---|---|---|
| Places builder | [places.md](places.md) | `[places]`, `[bodies]` | "Old Gates — backlog sessions" |
| Systems builder | [systems.md](systems.md) | `[systems]`, `[interface]`, `[QA]`; `[quests]` from written text only | "Old Gates — systems builder" |
| Critic | [critic.md](critic.md) | plays the jump-ins, reports, carries questions | "Old Gates — playtester and critic" |

[claude-md.md](claude-md.md) lists what CLAUDE.md would have to say for these to work.

## How they are made
CLAUDE.md already holds what every routine shares ("A routine's run": the freeze, overlap, numbering, one branch and one
PR, asking, stuck). A prompt holds only its role, its files, its order of work and what its sessions owe. Each is about
600 words; the old game's ran to 4,000.

## What the prompts decide (put to him with them, and let stand)
1. **Two builders cover six tags.** The backlog has `[bodies]`, `[interface]`, `[quests]` and `[QA]` as well as the two
   lanes he named. Bodies go with places (what you see); the interface and the suites go with systems (what shows the
   rules, and what proves them).
2. **Nobody writes a new line of talk.** A `[quests]` item is built only from words already in `docs/quest_writing.md`.
   The rest waits for him, or for a local session with him.
3. **The places builder may work ahead inside the vale.** Stage 1 is mostly systems work. When nothing of stage 1 is
   open for it, it takes the vale's later `[places]` items (stages 2 and 3). It never starts a second region.
4. **Rules are asked; numbers are guessed.** A builder asks before it adds or changes what happens. How much (a cost, a
   speed, a size) it builds as a first guess and names in *Needs eyes* with a jump, as the glide was done.
5. **The critic's findings stay out of the backlog**, which is capped and full. It writes one report a run in
   `docs/reports/`; the builders read the latest before new work.
6. **The critic carries questions and notices stalls**, once a day in its Slack post, because no producer runs.
7. **A run is one session**, a second only if the first was small.

## Still open, and his
- **How often they run.** Proposed for the first week: each builder once a day, the critic once a day after both. Then
  twice a day for the builders if the prompts hold. The old game's builders ran every three hours.

## Before anything is switched on
1. Stage 0 is in: 0.3 (his run of `?perf` on his laptop) and 0.4 (a gamepad, the sound) are still open; 0.2 (the look's
   fixed views) was done in Session 3158, the readout for 0.3 in Session 3159, and 0.6 (the title) in Session 3160.
2. ~~The places prompt names the script 0.2 leaves.~~ Done, Session 3158: `node tools/look.mjs --before=origin/main`.
3. CLAUDE.md is changed as [claude-md.md](claude-md.md) shows, on his go, in a PR of its own.
4. On his go, each of the three routines gets its prompt, name and schedule and is switched on (`RemoteTrigger update`),
   then read back to check. The other seven are not touched.
