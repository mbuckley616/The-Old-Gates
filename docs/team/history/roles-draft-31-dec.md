# Who does what (second draft for Michael, 31 Dec 2026)

**Nothing here is switched on.** It takes the place of `README.md`'s seats and routines when he approves it.

The first draft had six roles on Opus and one on Sonnet. He had approved five and three on 30 December, and the proposal he brought that day drew its line between making things and putting them
together. The first draft kept neither, and gave its cost at the holiday's half weight. This one mends all three.

## The roles
| Role | What it does | Model, effort | Runs at most | Today |
|---|---|---|---|---|
| **Michael** | Decides what the game is. Plays, judges cards, picks between options | | | |
| *Runs the team* | | | | |
| **Producer** *(new)* | Reads his desk, files his words, writes the briefs in one queue, checks finished work against what he asked, posts the cards | Opus 5.6, high | 4 a day | a chat is standing in |
| *Make new things* | | | | |
| **Places designer** | How a place is laid out; new buildings, kits, materials, light | Opus 5.6, high | 2 a day | paused (the places builder) |
| **People designer** | New people, creatures, clothes and weapons; all animation | Opus 5.6, high | 2 a day | sessions started by hand |
| **Rules designer** | Fights, powers, encounters, the save, loading, hard faults | Opus 5.6, high | 2 a day | paused (the systems builder) |
| *Put approved things together* | | | | |
| **Place finisher** | Dresses places and rooms from an approved plan and ready pieces; doors, chests, solids | Sonnet 5.6, medium | 3 a day | not begun |
| **Quest builder** | Wires approved quests and talk, shops, map marks, rows on menus that exist | Sonnet 5.6, medium | 3 a day | not begun |
| **Tester** | Failing tests, faults whose cause is known, measures | Sonnet 5.6, medium | 3 a day | sessions started by hand |
| *Write and judge* | | | | |
| **Writers' room** | Five writers argue one story question and bring him one choice ([writers-room.md](writers-room.md)) | Opus 5.6, high | 3 a week | paused |
| **Critic** | Plays the game as a stranger would and says what is wrong | Opus 5.6, high | 1 a day | paused |

Never more than eight at once, the producer among them. The three Sonnet seats are provisional, as he said on 30 December, and the trial in [sonnet.md](sonnet.md) is run on their first pieces.

**On effort.** Of forty of the game's sessions on his computer between 21 and 26 December, thirty-eight ran at medium and two at high; the thirteen of the pilot and after it ran at extra high, which no brief had set. Opus begins at high and
goes up only for a job that needs it. Sonnet's jobs come already decided, so it begins at medium. Each routine has its own model and effort on its page.

## The first thing every run does (his word, 31 Dec 2026: "That should be the first check.")
Before it opens a single page, a run asks one script: `node tools/next.mjs <role>` (to be written). It prints one brief or the word *nothing*. On *nothing* the run ends there: no rule page, no backlog, no devlog, no Slack, no `npm install`.

- **With a brief,** it reads what the brief names and no more. A list of pages to read every time is still in the prompts of the paused routines, and goes.
- **The producer** asks whether anything is new on the desk, in the pull requests or in the checks. Reading the desk is its work; with nothing new it ends as well.
- **The critic** asks whether anything a player can see has landed since its last report. **The writers' room** asks whether his answer to its last card is in, or a question of his is waiting.
- `CLAUDE.md` loads by itself and cannot be put off. It is 15 KB now, against 118 on 29 December.
- **Later:** a builder started by the producer's brief itself and not by the clock, so that an empty run never begins. Tried on one role first.

What it is worth: in the one scheduled run that was taken apart (Session 4056, 29 Dec), 28 of 128 calls went on finding out what to do, before anything was built.

## What a brief holds
The one thing to make; his words that ask for it; the pages to read; the files it may write; the ready pieces, by name; the pictures or the link it must match; when it is done; when to stop. A builder that has failed twice in two different ways stops and
hands on what it tried. One role at a time writes to a shared file.

## How a note of his becomes a thing in the game
1. He writes it on a card, in Notes, or in the Dialog tab.
2. The producer files his words as he wrote them, looks for what he has said of the same thing before, and puts a brief in the queue.
3. The role whose brief it is takes it at its next run.
4. The tests pass and it lands, as now. Anything on `hold` waits for him, as now.
5. The producer compares it with his words, then posts the card.

The queue is one file, `docs/ops/queue.md`, and the control room shows it: what is next, who has it, and which of his notes it came from.

## Chats
He opens one to talk a design through or to make a big push, and closes it when that is done. What was decided is filed before it closes. No chat is a role.

## So that this week does not happen again
- If the producer is paused or misses two runs, the control room says so at its top.
- Whoever pauses a routine first writes down what stops with it and who does that now.
- Every note of his shows its state on the control room: read, in the queue, being built, live.
- The page shows a card whose status it does not know, and does not hide it.

## What it would cost
**About two fifths of a week,** if every run found work: some $600 at API prices, by what the pilot's sessions cost, against a week of about $1,500 once the holiday's half weight ends on 3 January. The first draft said a fifth to a quarter and had left
that out. The old eleven runs a day were put at 31 points of a hundred on the same footing (`docs/ops/usage-baseline.md`). It is a guess until the first week is measured, and the number of runs is his to change.

## The proposal of 30 December, point by point
| What it asks | Where it stands |
|---|---|
| A short root rule book, a page for each area, history on demand | **Done** (#3709) |
| Each session measures what it cost | **Done** (`tools/usage.mjs`) |
| Eight at once as a ceiling | **Done** |
| Every test gate and every approval of his kept | **Done** |
| Opus makes, Sonnet puts together; Sonnet never makes a new shape, clip, sound or line | **Agreed, left out of the first draft,** back in this one |
| Read what the task needs, not a fixed list | **Half done:** true of the rule book, not of the four paused prompts |
| A standard brief for every task | **Half done:** Sonnet's has a form, the others do not |
| Stop after two failed fixes | **Agreed, never written down.** In this draft |
| **A catalogue of ready pieces** | **Agreed, not built.** It is what lets Sonnet take more; the first job for the places designer |
| One writer for shared files | **Agreed, not built.** `src/game/jumps.js` is still one file of 1,523 lines that everybody adds to |
| A trial of Sonnet, measured | **Not begun.** Set for after the reset |
| Five Sonnet seats of eight | **Not followed:** three, his word of 30 December. About a third of the work looked at was fit for Sonnet. More once the trial and the catalogue say so |
| Sonnet lays out places from kits | **Followed in part:** it dresses from a plan. Where things stand in a place is the art of it, and stays with Opus |

## What is still his to say
- Whether these are the roles.
- When they are switched on. The pick: the producer on the reset (1 January, 10 pm his time), the others once the queue holds briefs for them.
