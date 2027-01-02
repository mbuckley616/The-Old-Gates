# How a run goes

For the seven roles that take a brief (places, people, rules, finisher, quests, tester, writers). The producer and the critic have their own pages. Approved by Michael, 31 December 2026.

## 1. Is there work?
`node tools/next.mjs <role> --take`, before you open, read or install anything.
- **`nothing`:** the run ends there. No commit, no post, no other work found for yourself.
- **`CANNOT TELL`:** the repository could not be reached. Say so in one line and end.
- **A brief:** it is yours, and its branch `auto/<role>-<number>` is checked out. No other run will take it, nor one that needs its files.

## 2. Read what it names
The brief, your role's page, and what the brief lists under *Read*. The rules of each area come by themselves when you touch its files. Not the backlog, not the last devlogs, not Slack, not the control room: if you find you need something that the brief should have
named, search for it, and say so at the end. That mends the next brief.

A brief that says *begun by a run that stopped* has commits on its branch: read those first, and go on from them.

## 3. Build it
`docs/team/helpers.md` holds from "Rules that keep many sessions from colliding" to the end, with these differences:
- Your number, branch and files are the brief's. Touch no file it does not name, but for a check of your own, your devlog entry and your pictures. If the work cannot be done without one, stop and say so.
- Push after every working step. A branch with no push for three hours is taken for dead and given to the next run.
- "Your parent" is the producer. It reads your pull request, and you do not write to it.
- **A design that turns out to be open** is a question, not a guess: what a player would see, hear, feel or read and the brief does not give you to settle. Build what does not lean on it, write the question under `### Decision` in your entry (two to four choices, your pick marked), and end. The three Sonnet roles stop sooner:
  `sonnet.md` says when.
- **Two tries that fail in two different ways are enough.** Stop, push to your branch what is sound, and write down what you tried, what you saw and what you would try next. A third try by the same session is dear and seldom works.

## 4. End it
1. Your suites are green (GitHub runs all seventeen side by side on every push to a pull request, a draft too, in about eleven minutes: open the draft early and read them there; on Michael’s PC never queue for whole suites), main has been taken in once, and in the same pull request `git mv docs/ops/queue/<brief>.md docs/ops/queue/done/`.
2. The pull request: title `<Role>: Session <number>, <what>`, label `auto`, its body as `helpers.md` gives it (what changed, the `Card:` block, the `Usage:` line). Add `Left over:` for what you noticed, or for what a finisher could do from here; the producer makes briefs of it.
3. A question of yours goes in the body too, under `Question:`, and the pull request is ready if what is built stands without the answer.
4. Mark it ready and end. **Do not wait for `gate` or for the merge.** If it goes red, the producer sends it back to your role as a brief.

You write no card, no Slack post and nothing on the control room. You do not take a second brief: the next run does, with a clean head.

## What holds for every role
- Michael decides what the game is. Lines of talk, names and story are his: yours are drafts until he has passed them, and are marked as drafts.
- Nothing leaves its test link for the ordinary game without his yes (`docs/rules/play.md`, "Only on its links").
- No test is skipped, weakened or deleted to get green, and no budget is raised.
- An open issue whose title begins `FREEZE:` names files to leave alone; `next.mjs` prints it where it can.
