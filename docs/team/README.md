# The team for this game: three prompts, approved; all three switched on

Session 3157, 8 Dec 2026. Backlog item 0.7, Michael's C6 A: "no routine until stage 0 is in, then three at most (places,
systems, a critic who plays the jump-ins), each with a new prompt he reads first."

**Two of the three are on since 9 Dec 2026:** the places builder and the critic, at his word ("Yes, switch them on",
`docs/decisions.md`). The systems builder was held off while a local session worked the
fighting with him. On 17 Dec 2026 he said yes to switching it on, once a day, on a prompt brought up to date
([systems.md](systems.md)). Its new routine was made paused (Session 3299) and is **on since 18 Dec 2026**, daily at
3:20 am his time, once he had added the repository and Slack on its page (Session 3306). He deleted the old one. The other seven of the old game's routines are off and were not touched.
Stage 0 is in (Session 3161). Michael read the three prompts in chat on 8 Dec 2026 and answered: "As drafted".
The same day he chose how his answers get back to a builder (2B) and how often the team runs (3A), and Session 3162
changed the prompts and CLAUDE.md to match (`docs/decisions.md`).

| Routine | Prompt | Takes | Re-points |
|---|---|---|---|
| Places builder | [places.md](places.md) | `[places]`, `[bodies]` | "Old Gates — backlog sessions" |
| Systems builder | [systems.md](systems.md) | `[systems]`, `[interface]`, `[QA]`; `[quests]` from written text only | a new routine, "Old Gates — systems builder (17 Dec prompt)" |
| Critic | [critic.md](critic.md) | plays the jump-ins, reports, carries questions | "Old Gates — playtester and critic" |

[claude-md.md](claude-md.md) lists what CLAUDE.md had to say for these to work, and what Session 3162 wrote in its place.

**A fourth lane since 17 Dec 2026: the writers' room** (his words: "I'd like to cement the writers room we established
earlier, and incorporate that into the control room"; Session 3286). Five writers with names and pasts, Ruth, Edmund,
Rosa, Derek and Nina, who take one question about the story a session and bring him one choice.

| Lane | Prompt | Takes | Runs |
|---|---|---|---|
| Writers' room | [writers.md](writers.md); the five and the method in [writers-room.md](writers-room.md) | the story plan in `docs/story/`: one question a session, one card to him | every day, 1:40 pm his time (his word, 21 Dec 2026; Monday, Wednesday and Friday before that), and when he asks |

Its routine (`trig_01MKx3g21RYWxk4ajR4jSqvA`) was made from a chat session, and so starts with no repository it
may push to and no Slack until he adds both on its page (found on 18 Dec, Session 3299). He added both that day,
an hour after its first run; what that run made was saved to the repository by hand (Session 3306).

It writes `docs/story/` and nothing else of the game. Nothing it makes is the story until he approves it. Only the big
things come to him (his A, 17 Dec 2026: the story, the cast, each region's page); lines inside a page he has approved
he fixes when he plays. Its first two sessions were run by hand
on 16 Dec (Sessions 3270 and 3271). On the control room it has the *Story* tab, a row under *Team* and one card a
session.

## Who works, and how many (Michael, 30 Dec 2026)
**Eight sessions at once at the most, the lead and any scheduled run among them. Eight is a ceiling, not a target:** a seat with no ready brief stays empty. Provisional: five Opus and three Sonnet, looked at again after the trial in [sonnet.md](sonnet.md).

| Seat | Model | Owns |
|---|---|---|
| Lead | Opus | what is built next, the briefs, the review against them, the order things land in, Michael's cards |
| Places | Opus | how a place is laid out, its light and its look; new buildings and kits |
| Bodies | Opus | new people, creatures, clothes and weapons, and how they move and sound |
| Systems | Opus | rules, the save, the renderer, loading, anything two areas share |
| Play | Opus | fights, encounters, quests from approved words. The writers' room or the critic sits here on its day |
| Building, two seats | Sonnet | what an Opus session has decided: dressing from a plan, rooms from a kit, wiring |
| Checks | Sonnet | reds, audits, measures, mends whose cause is known |

**What the lead does**
- **Reads Michael's desk first, at the start of every turn** (Session 4133): the cards he has answered (`looks` with `status` seen, and the note even on a yes), his notes and his changes to the talk. Files his words, gives each to a piece, and looks for what he has said of the same thing before. While the routines are off nobody else does it. Whoever pauses a routine first writes down what stops with it, and who does that now.
- **Reads the meter before a round** (`docs/ops/usage-baseline.md`, "The rule for a round"), and starts what fits it.
- **Writes a brief before it starts a session**, in under a page: the one thing, why, its files, what is decided and what is open, *Done when*, the seat. It looks up what the helper would have to look for, once, and writes down the answer: the backlog's words, the module, the entry.
- **One session, one task.** New work is a new session. It sends a session back only what that session just built, within the hour.
- **Reviews from the pull request**: its body, its pictures on one sheet, its `gate`. A diff is read by a subagent told what to look for, never through by the lead.
- **Watches landings with one query** (`gh pr list --json number,title,isDraft,mergeable,statusCheckRollup`), when told something is ready and otherwise no oftener than every twenty minutes. It lets a region's pull requests in one or two at a time.
- **Begins afresh each round.** What the next lead must know is in the closing session's devlog, with a table of what each session cost; a lead that has run for days is the dearest seat there is.
- **Stops work that has outgrown its brief**, and does not send two sessions to find out the same thing.

## How they are made
`docs/rules/routines.md` holds what every routine shares ("A routine's run": the freeze, overlap, numbering, one branch and one
PR, asking, stuck). A prompt holds only its role, its files, its order of work and what its sessions owe. Each is about
600 words; the old game's ran to 4,000.

## What the prompts decide (put to him with them, and let stand)
1. **Two builders cover six tags.** The backlog has `[bodies]`, `[interface]`, `[quests]` and `[QA]` as well as the two
   lanes he named. Bodies go with places (what you see); the interface and the suites go with systems (what shows the
   rules, and what proves them).
2. **Nobody writes a new line of talk outside a page he has approved.** A `[quests]` item is built only from words
   already in `docs/quest_writing.md`, or from a page of `docs/story/` he has approved (his A, 17 Dec 2026). The rest
   waits for him, or for a local session with him.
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
| Places builder | 01:00, 05:00, 09:00, 13:00, 17:00 and 21:00 (see below) | `CRON_TZ=America/Chicago 0 1,5,9,13,17,21 * * *` |
| Systems builder | 06:30 | `CRON_TZ=America/Chicago 30 6 * * *` |
| Critic | 11:00 | `CRON_TZ=America/Chicago 0 11 * * *` |

**The places builder runs six times a day since 14 Dec 2026**, every four hours (his "Yes, both", when he asked for
more speed; `docs/decisions.md`). It ran three times a day from 9 Dec (his "Yes, three a day", after its first run landed
clean). That changes his 3A for the places builder only; the critic stays once a day at 11:00, and
the systems builder's hour is as proposed for when it is switched on.

**The systems builder runs three times a day since 20 Dec 2026**, at 3:20 am, 12:20 pm and 8:20 pm his time (his
"Yes to all 3!!", when he said he had not seen much movement; `docs/decisions.md`, Session 3324). What follows was the
plan before that.

After a week, at his word and if the prompts have held, the systems builder would get a second run in the late afternoon
(18:30 proposed), which would build from an answer the day it is given. The old game's builders ran every three hours.

## The control room (his 1C, and his taps on it, 8 Dec 2026)
"i still want a control room absolutely." A new and smaller one, built in Session 3163 (`tools/control-room/`, with its
`README.md`). It keeps an address of its own, and the old game's page stays as it was on 7 Dec, a record (the session had
picked the old address; he tapped the other). The critic fills it in once a day and each builder writes its part at the
start and end of its run (`docs/rules/routines.md`, "The control room", since Session 3164). Pull request 2589 is merged (9 Dec). What is left of his about the
team: the systems builder's switch-on.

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
7. ~~A cloud run is checked first: that it can still post to Slack and write the control room's database.~~ Done, 9 Dec
   2026, 20:25 to 20:27 UTC, by the session that keeps his control room: the critic's routine, still off, was given a
   one-off test prompt and run once. It read the control room's database, wrote a document there (since removed) and
   posted in #old-gates. What it turned up: neither routine had the tool that writes the control room (`ArtifactData`);
   both have it now.
8. On his go, each of the three routines gets its prompt, name and schedule and is switched on (`RemoteTrigger update`),
   then read back to check. The other seven are not touched. **Done for two, 9 Dec 2026** ("Yes, switch them on"): the
   places builder (`trig_01565a9oNDMi1P9cmXdr16dB`, renamed "Old Gates — places builder") and the critic
   (`trig_01K7fp3kmwZZ2PUQCskuBe8r`), each on the block in its file here. The places builder's first run was that
   evening, at his "Run it now" (Session 3187). The systems builder waits for his word.
