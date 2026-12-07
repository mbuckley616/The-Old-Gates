# How work lands (Michael's A on the pipeline decision and his B on approvals, 19 Oct 2026)

Work piled up for five reasons. Every PR ran the whole suite, 16 to 20 jobs of up to an hour, and GitHub runs about 20 at a
time, so about 80 sat queued on 19 Oct. Every branch edited the same lines (the build tag, the devlog's end), so each merge
left the other PRs in conflict and back at the start of the queue. Approvals were pinned to one commit and went stale as
builders added to their branches. Each lane kept one standing PR that collected 100+ commits. And only the producer merged,
once every two hours. Michael chose A: fix all five.

## What CI does now (basic tests, Michael in chat, 20 Oct 2026)
Michael: "This is a game I am making for fun, and do not plan to ever charge for. We don't need bulletproof testing in this
manner. Why can't we just have basic tests?" Every suite boots the whole game on software GL; 522 of them came to 709
runner-minutes, run on main after each merge in 20 shards from the account's one pool of runners (shared with Airsoft),
and the PRs queued 8 to 31 minutes behind each one. So:
- **A pull request runs the smoke set and the suites it adds or edits** (`tests/lib/select.mjs`): `looknew`, `saves`,
  `resolver`, `player`, `dungeon`, `autosave` and `topnames` (a top-level name declared twice, 5 s, no browser; Session 2460),
  about eleven minutes of suites in two short shards. The selection by the
  names a change reaches (19 Oct, `tests/lib/toplevel.cjs`) is gone. A shared kit beside the suites (`tests/budgetkit.mjs`)
  counts as an edit of every suite that imports it (Session 2255).
- **A docs-only PR runs no suites** (parse only). Parse also checks the generated bundles (`three_bundle.py`,
  `people_bundle.py`, `creatures_bundle.py --check`; the last two since Session 1381, carrying Session 1225's #527), so a PR
  that edits `docs/prototypes/levelup/people.js`, a sibling it imports, or `creatures.js` commits the rebuilt `vendor/` copy with it.
- **Every suite runs once a week**, Sunday at 06:00 UTC, and whenever `check` is run by hand (Actions, check, Run workflow;
  on a branch, to try all of it before it lands). Main no longer runs every suite after each merge. The producer files each
  red of the weekly run in the backlog's section I for the builder that owns it; nothing is reverted for it.
- **One check, `gate`**, says whether a PR may merge: parse passed, and the suites passed or were not needed.
- **Every suite boots the new look** (Session 1226, Michael, 20 Oct 2026). One that is red or too slow there is named in
  `tests/skip.json` and runs nowhere (a QA card in `docs/qa/skipped.md`); striking it from the list runs it in that PR. The
  shards are packed by `tests/times.json`, the new look's seconds per suite; refreshing it is not a harness change and runs
  nothing. A pull request's shard has 90 minutes (the new look is about 1.5 times slower); a full run's has 240 (Session 2304: the
  weekly run's runners differ by up to 2.8 times in speed, and 150 cut eight of twenty shards on 15 Nov). A full run takes up to 32 shards,
  a pull request up to 20 (Session 2903: 240 still cut five of twenty on 29 Nov, each 112 minutes by the table; at 32 a shard is 70,
  and the twelve past GitHub's twenty jobs at once wait for a free runner).
- **A suite's time cap follows the runner** (Session 3122). `tests/run.mjs` used to kill any suite at 900 s; on the weekly run of
  6 Dec that killed both tries of ten suites in which no check failed, on runners 1.9 to 2.7 times slower than the table. A suite's
  cap is now 2.5 times its `tests/times.json` seconds at the shard's measured speed (what its suites have taken so far against the
  table, between 1 and 4), never under 900 s nor over 1,800. A hung suite costs up to twice what it did; a slow one finishes.

## How a PR merges now
- **`automerge`** (`.github/workflows/automerge.yml`, `scripts/automerge.mjs`) runs when a check finishes and every fifteen
  minutes. It merges a PR whose `gate` is green and which merges cleanly, if:
  - it changes only `docs/` and `tests/` (not `tests/lib/`, `tests/run.mjs` or `tests/skip.json`): no approval needed; or
  - Michael approved it: the comment `Approved by Michael: <sha>` on the PR, which the producer posts when he taps Approve
    on the control room. The producer no longer merges by hand.
- Commits after the approved one that change only docs or tests, or merge main in, ride along. Any other later commit waits
  for a new tap, and the approved commit lands alone meanwhile (a merge of exactly that commit), so an approval never goes
  stale.
- After a merge it starts `stamp` on main, since a merge made with the workflow's own token starts no workflow by itself.
  (It started `check`, every suite, too until 20 Oct.)

## The build tag
- **`stamp`** (`.github/workflows/stamp.yml`) bumps the tag on main after each merge, in a commit marked `[skip ci]`, and asks
  for the Pages build. **No branch bumps it any more**: that one shared line was the commonest conflict.

## What changes for every session (in CLAUDE.md since this PR, Michael's explicit go in chat)
1. **The files:** `docs/devlog/NNNN.md`: one file per session, named by its number, written at the end of the session.
   `docs/devlog.md` is the archive up to Session 1145; add nothing to it.
2. **A session, step 6:** do not touch the build tag; `stamp` sets it on main.
3. **A session, step 7:** write `docs/devlog/NNNN.md`, mark the backlog, commit. A question for Michael goes in that file
   under `### Decision` and in a `DECISION:` issue; the producer copies it into `docs/decisions.md`, its one writer.
4. **Cloud sessions:** the paragraph above, *How a PR merges now*, replaces "the producer routine merges it through GitHub
   once Michael approves it".
5. **Producer:** on Michael's tap, post `Approved by Michael: <sha>` on the PR; merge nothing by hand; fold sessions'
   `### Decision` sections into `docs/decisions.md`; file the weekly full run's reds in the backlog (20 Oct: no more reverts
   for a red on main, since main no longer runs every suite).
6. **Small batches:** keep a branch's unapproved gameplay work small; what waits for a tap is what blocks.

## Approvals: designs, not merges (Michael's B, 19 Oct 2026, in chat)
Michael, explicitly: "PRs building already-decided work merge automatically once their tests pass, without my review,
except PRs labelled hold and PRs that change the CI/test pipeline." His control stays where it was real: every design
question is a `DECISION:` before it is built, and he judges the result by playing. A PR labelled `hold` (any role may put it
on, saying why; Michael may put it on anything) and a PR that changes the pipeline itself (`.github/`, `tests/lib/`,
`tests/run.mjs`, `scripts/automerge.mjs`) wait for `Approved by Michael: <sha>`. Every suite runs weekly (20 Oct; it ran on
main after each merge until then). This replaces "How a PR merges now" above where they differ.

## One small PR per run
Every run starts a fresh branch from main (`auto/<lane>-<session>`), opens its own PR and leaves it to land; nothing is
added to it after the run ends, and no branch lives from run to run. The standing PRs of before (*Systems sessions*, *Auto
sessions*, *Bodies sessions* and the rest) land once and are not reopened.
