# The team for this game: three prompts, approved and not yet applied

Session 3157, 8 Dec 2026. Backlog item 0.7, Michael's C6 A: "no routine until stage 0 is in, then three at most (places,
systems, a critic who plays the jump-ins), each with a new prompt he reads first."

**Nothing here is applied yet.** All ten of the old game's routines are off. Stage 0 is in (Session 3161), and each of
the three is switched on at his word. Michael read the three prompts in chat on 8 Dec 2026 and answered: "As drafted".
The same day he chose how his answers get back to a builder (2B) and how often the team runs (3A), and Session 3162
changed the prompts and CLAUDE.md to match (`docs/decisions.md`).

| Routine | Prompt | Takes | Re-points |
|---|---|---|---|
| Places builder | [places.md](places.md) | `[places]`, `[bodies]` | "Old Gates — backlog sessions" |
| Systems builder | [systems.md](systems.md) | `[systems]`, `[interface]`, `[QA]`; `[quests]` from written text only | "Old Gates — systems builder" |
| Critic | [critic.md](critic.md) | plays the jump-ins, reports, carries questions | "Old Gates — playtester and critic" |

[claude-md.md](claude-md.md) lists what CLAUDE.md had to say for these to work, and what Session 3162 wrote in its place.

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

## How an answer gets back (his 2B, 8 Dec 2026)
As first drafted the critic both asked and recorded, which made a question a two-day trip: asked one noon, recorded the
next, built the morning after. Now:
1. A builder opens a `DECISION:` issue, naming its lane, gives the question a card on the control room, and takes
   another item.
2. The critic's post at noon lists every open question, numbered, with its lettered options and the asker's pick.
3. Michael answers in that post's thread (`1B 2A`, or his own words), or by a tap on the question's card on the control
   room. The later answer counts.
4. The builder that asked reads both at its next run, the following morning. It writes his `Michael:` line into
   `docs/decisions.md`, puts the answer on the issue and closes it, and builds from it before new work.
5. The critic records only what is left: its own questions, a blocker's fix, an answer a day old that nobody took.

## How often they run (his 3A, 8 Dec 2026)
"Each builder once a day and the critic once a day after both, for a week, then the builders twice a day." The hours are
the session's, within that: the builders early in his morning, the critic at noon, so that the report and every question
reach him once, at about lunch, and an answer given that day is built from the next morning.

| Routine | The first week (US Central) | Cron |
|---|---|---|
| Places builder | 05:00 | `CRON_TZ=America/Chicago 0 5 * * *` |
| Systems builder | 06:30 | `CRON_TZ=America/Chicago 30 6 * * *` |
| Critic | 11:00 | `CRON_TZ=America/Chicago 0 11 * * *` |

After a week, at his word and if the prompts have held, each builder gets a second run in the late afternoon (17:00 and
18:30 proposed), which would build from an answer the day it is given. The old game's builders ran every three hours.

## The control room (his 1C, and his taps on it, 8 Dec 2026)
"i still want a control room absolutely." A new and smaller one, built in Session 3163 (`tools/control-room/`, with its
`README.md`). It keeps an address of its own, and the old game's page stays as it was on 7 Dec, a record (the session had
picked the old address; he tapped the other). The critic fills it in once a day and each builder writes its part at the
start and end of its run (CLAUDE.md, "The control room", since Session 3164). What is left of his about the team: to
release pull request 2589, and each switch-on.

## Before anything is switched on
1. ~~Stage 0 is in.~~ Done, Session 3161 (8 Dec): his numbers are in the backlog's section 8, and he has played with a
   gamepad and the sound on. 0.2 was Session 3158, the readout 3159, the title 3160.
2. ~~The places prompt names the script 0.2 leaves.~~ Done, Session 3158: `node tools/look.mjs --before=origin/main`.
3. ~~CLAUDE.md is changed as [claude-md.md](claude-md.md) shows.~~ Done, Session 3162, in a pull request held for him to
   read.
4. ~~The control room is written into the prompts and CLAUDE.md.~~ Done, Session 3164: what each run writes there, and
   that it reads his taps as it reads his replies in Slack (the later of the two counts).
5. The Studio Floor learns the new team as the routines are switched on (his 2A, 8 Dec 2026). Its hourly sync reads the
   routines and the repository itself, so it already shows the old ten as off and counts this game's sessions as landed.
   Three things in it are still the old team's: the names and the list of routines; its pace and Deep Work switches for
   The Old Gates, which hold the every-three-hours schedules and would switch a routine on with its old prompt; and its
   count of what waits on Michael, which it reads from the old control room. It is pointed at the new one.
6. `saves` has gone red in CI on a slow reload (Session 3161's pull request, fixed in the suite there). A builder's
   pull request merges itself only on a green run, so the suites must be steady on the runner before a routine is on.
7. A cloud run is checked first: that it can still post to Slack and write the control room's database.
8. On his go, each of the three routines gets its prompt, name and schedule and is switched on (`RemoteTrigger update`),
   then read back to check. The other seven are not touched.
