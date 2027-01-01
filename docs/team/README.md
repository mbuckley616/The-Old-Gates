# The team

**Approved by Michael on 31 December 2026** ("Approve this version"). **The producer is on from 1 January 2027, 10:05 pm his time, alone** ("I set up the producer alone for 1 January, 10 pm. The rest stay off"). **The places, people and rules designers are on from the same night**, 10:10 to 10:30 pm ("Yeah switch those 3 designer roles on please!", 1 January). **Every other role is off** until he says. Until the producer’s first run a chat does its work.

| Role | What it does | Model, effort | Runs at most | Page |
|---|---|---|---|---|
| **Michael** | Decides what the game is. Plays, judges cards, picks between options | | | |
| **Producer** | Reads his desk, files his words, writes the briefs, checks finished work against his words, posts the cards | Opus 5.6, high | 4 a day | [producer.md](producer.md) |
| *Make new things* | | | | |
| **Places designer** | How a place is laid out; new buildings, kits, materials, light | Opus 5.6, high | 2 a day | [places.md](places.md) |
| **People designer** | New people, creatures, clothes and weapons; all animation | Opus 5.6, high | 2 a day | [people.md](people.md) |
| **Rules designer** | Fights, powers, encounters, what is on the screen, the save, loading, hard faults | Opus 5.6, high | 2 a day | [rules.md](rules.md) |
| *Put approved things together* | | | | |
| **Place finisher** | Dresses places and rooms from an approved plan and ready pieces | Sonnet 5.6, medium | 3 a day | [finisher.md](finisher.md) |
| **Quest builder** | Wires approved quests and talk, shops, marks, rows on menus that exist | Sonnet 5.6, medium | 3 a day | [quests.md](quests.md) |
| **Tester** | Failing tests, faults whose cause is known, measures, audits | Sonnet 5.6, medium | 3 a day | [tester.md](tester.md) |
| *Write and judge* | | | | |
| **Writers' room** | Five writers argue one story question and bring him one choice | Opus 5.6, high | 3 a week | [writers.md](writers.md) |
| **Critic** | Plays the game as a stranger would and says what is wrong | Opus 5.6, high | 1 a day | [critic.md](critic.md) |

Never more than eight at once, the producer and any chat's helpers among them. The three Sonnet seats are provisional ([sonnet.md](sonnet.md): what they may be given, and the trial). Opus goes above high only where a brief says so.

## How work moves
1. He writes a note, taps a card or changes a line of talk.
2. The producer files his words and puts a brief in the queue ([docs/ops/queue/](../ops/queue/README.md)).
3. The role's next run asks one script, `node tools/next.mjs <role> --take`, **before it opens a page**. It gets the brief, or the word *nothing*, and on *nothing* the run ends ([run.md](run.md)).
4. The tests pass and it lands. What is on `hold` waits for him, as ever.
5. The producer looks at it beside his words, and posts the card.

One small file a brief and not one long list: two runs never write to the same file, and what is taken is known by its branch, so there is nothing to forget to cross off.

## Chats
He opens one to talk a design through or to make a big push, and closes it when that is done. What was decided is filed, and what is left becomes briefs, before it closes. **No chat is a role.** A chat that starts helper sessions gives them [helpers.md](helpers.md) and counts them in the eight.

## So that nothing stops in silence
- The control room says at its top when the producer is off, or has missed two runs.
- **Whoever switches a routine off writes down first what stops with it, and who does that now.** On 30 December four were paused and nobody read his notes for most of a day.
- Every brief says which words of his it came from, and the control room shows it: next, being built, landed.
- The control room shows a card whose status it does not know.

## Switching a role on (at his word, one at a time)
Its routine holds one short text, so that what it does is always what these pages say:
```
You are the <ROLE> on The Old Gates (the repository is checked out here). Before you open, read or install anything, run:
node tools/next.mjs <role> --take
If it answers "nothing" or "CANNOT TELL", end the run at once, with no other work. If it gives you a brief, read docs/team/run.md and docs/team/<role>.md and do that brief, and only that.
```
For the producer: `node tools/next.mjs producer`, then `docs/team/producer.md`. For the critic: `node tools/next.mjs critic`; on "nothing" it ends; else `docs/team/critic.md`.

| Role | Cron, UTC | His time (winter) | Needs besides Bash, Read, Write, Edit, Glob, Grep |
|---|---|---|---|
| producer | `5 4,13,18,23 2-31 1 *` | 7:05 am, 12:05, 5:05 and 10:05 pm | ArtifactData, Slack |
| places | `10 4,14 * * *` | 8:10 am, 10:10 pm | |
| people | `20 4,14 * * *` | 8:20 am, 10:20 pm | |
| rules | `30 4,14 * * *` | 8:30 am, 10:30 pm | |
| finisher | `10 16,20,2 * * *` | 10:10 am, 2:10 pm, 8:10 pm | |
| quests | `40 16,20,2 * * *` | 10:40 am, 2:40 pm, 8:40 pm | |
| tester | `10 17,21,3 * * *` | 11:10 am, 3:10 pm, 9:10 pm | |
| writers | `40 19 * * 1,3,5` | 1:40 pm, Monday, Wednesday, Friday | Agent |
| critic | `0 11 * * *` | 5 am | |

Model and effort are both set when the routine is made, side by side in its `session_context`: `model` and **`effort_level`** (`"high"`, `"medium"`). A field called `effort` is dropped without a word, so read the answer back. Five minutes past the hour, because the week's usage resets on the hour and a run that starts before it fails at once. **The producer's dates (`2-31 1`) are how it was made to wait for the reset, and they end on 31 January:** once its first runs are good, give it `CRON_TZ=America/Chicago 5 7,12,17,22 * * *`, the same hours with no end, which also keeps his time when the clocks change. **The four paused routines hold the old prompts: each gets the text above before it is ever switched on again,** and none is switched on beside the role that takes its place. A cron with no `CRON_TZ` slips an hour in March.

**The order I would take:** the producer first, alone, for a day; then the three designers; then the Sonnet three, whose first pieces are the trial; the writers and the critic when the desk is clear.

## Older pages
[history/](history/) keeps the prompts and seats of 8 to 31 December, the draft he approved, and how the writers' room came to be. Nobody works from them.
