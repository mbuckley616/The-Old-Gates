# Landing: pull requests, merging, the site, and running several sessions at once
Read this when you open, mend or merge a pull request that did not simply go green, and before you start other sessions. How a PR lands in the
ordinary way is in `CLAUDE.md`.

- **Whoever closes a round runs `node tools/preload.mjs`** (it writes the list of modules in `index.html`), and nobody else needs to: `smoke` only notes a module that is missing from it.
- **Old switches stay off.** None of the old game's routines is ever switched on with its old prompt, and the Studio Floor's pace and Deep Work switches for The Old Gates would do exactly that: leave them.

## How a PR lands
Michael's A on the pipeline and his B on approvals, 19 Oct 2026; basic tests, 20 Oct. CI (`check`) syntax-checks every module
and runs every suite, one job for each, side by side (a docs-only PR runs none), and reports one check, `gate`. The
`automerge` workflow merges a PR the minute `gate` is green and it merges cleanly. **Michael decides designs, not merges:** a PR that builds what he has already
decided needs no tap. Two exceptions wait for him: a PR labelled `hold` (put it on anything you want his eyes on first, and say
why in the PR), and a PR that changes the pipeline itself (`.github/`, `tests/lib/`, `tests/run.mjs`, `scripts/automerge.mjs`),
which merges on the comment `Approved by Michael: <sha>`. An open design question is still a `DECISION:` before anything is
built. There is no weekly run: every PR runs every suite. A new suite gets a job of its own with nothing
added to `check.yml`; when one suite is too long for its job, split that suite (Session 3556).

## What has bitten us here, word for word
- A Windows checkout with `core.autocrlf` holds CRLF in the working copy: `scripts/three_bundle.py --check` fails locally on the
  hash of its source and passes in CI.
- GitHub calls a clean branch conflicting when a commit it shares with another has landed: land such a pair as one, or have the second take main in once (29 Dec 2026, six times in a night). All that waits is merged in a scratch copy and parsed before a group lands, and a clash is told to its two owners with the order.
  A session asleep at its limit wakes by itself when the limit resets and goes on where it stood (30 Dec 2026, #3707): one whose piece has been given to another is told to stop. An entry that says *In work* is not done, however green.
- Many sessions at once starve each other at the merge: each landing makes the rest conflict, and a pull request that
  re-merges every time is never the one in front (the hollow re-merged nine times, 23 Dec 2026). Whoever started them
  holds the later ones as drafts until the starved one is in. What they collide on is a line everyone appends to: give
  such a list one entry a line, in an order (the `jumps` suite's chest `KINDS` is alphabetical for this). And a session
  number handed out in advance can be taken by a routine first: check `docs/devlog/` before the first push.
- Two pull requests that are each green can be red together: a session's check counted what a beaten Duelist leaves,
  and the trophies landed beside it; another forbade a great tree within 8 m of any jump-in, and two new jump-ins landed
  beside that (23 Dec 2026: main red twice in an hour, every open pull request with it). A check that ranges over
  *everything of a kind* is broken by the next thing of that kind: name what it counts, or make the rule keep itself
  (the trees now read the jump-ins). When main is red on a check that is not yours, do not mend it in your own pull
  request: say so to whoever started you, and its owner mends it in one of its own.
- Pages cancels a build when a newer one starts. With merges minutes apart no build finishes until they pause, and one
  that does can report `error`: a card waits for a deployment that reports success *and* holds its merge.
- Fifteen sessions building in one region collide on three places: the calls at the foot of `world/deepwood.js`, its
  import lines, and wherever in `game/jumps.js` the last jump-in was added. The map was knocked back five times in two
  hours (24 Dec 2026). Whoever runs the sessions lets a region's pull requests in one or two at a time from the start,
  the rest held as drafts, and marks one ready only on a head that holds main. `automerge` looks only when a check
  finishes and every fifteen minutes, so a green draft marked ready sits until then: run it
  (`gh api -X POST repos/mbuckley616/the-old-gates/actions/workflows/automerge.yml/dispatches -f ref=main`).
- "Take the next free session number" told four sessions at once to take the same one, because the numbers already
  handed out had not been pushed. Hand every session its number, and follow-up work too.
- "A head must hold main before it is marked ready" cannot be kept while landings are minutes apart: the stamp moves
  main after every one, so a session merges main, waits for its suites and is behind again. A clean merge and a green
  `gate` is enough (round five, Session 3508: twenty landings so, none red for it).
- A session that reaches its model's weekly limit stops where it stands, in silence, with whatever it had not pushed
  (25 Dec 2026: five at once, two of them with nothing pushed but a stub). A helper pushes after its stub, after its first
  drawing build and every half hour after that, and whoever runs the helpers looks at `list_sessions` when one goes quiet.
- A job of `check` can hang in GitHub's own checkout step and never reach its suite (four times on 25 Dec 2026, one for
  twenty-two minutes). A step in "Run actions/checkout" for more than three minutes is dead: merge main into the branch
  and push, which starts a clean run; never an empty commit.
- Branches that have merged one another are called conflicting by GitHub once the first of them lands, though git merges
  them cleanly. Land such a chain as one pull request: the last branch, which holds the rest, takes main in once.
- One run of `automerge` hung in its checkout holds every merge behind it (one runs at a time and none is cancelled): an hour lost, 27 Dec 2026. After ten minutes it is a question for
  Michael, not something to cancel unasked. And a helper's own *mark it ready* is often refused by its permissions: whoever runs the round marks ready.
- Two branches that each pass a count can fail it together (338 of 340 files a start may wait for, twice): a count is measured on the trial of all that wait to land, not on each.
- The site may hold 1 GB and was 1.45 GB: its deployment waited ten minutes and gave up, twice, with ten landings behind it (28 Dec 2026). `_config.yml` names what the site leaves out (the old game's `docs/prototypes` and `docs/critic`;
  Session 3844). A deployment that stays *in progress* for more than three minutes is a size to look at: `gh api …/actions/artifacts?name=github-pages` says it.
- A helper's pull request may be marked ready one commit short of its last (Session 3851). Compare the head with what the helper named before you mark it.
- An empty list of what has failed is not a pass: a head pushed a moment ago has no checks yet, and lists none (28 Dec 2026: a pull request called green that had been red twice). Ask that `gate` says success, on the head that was named.
- `src/soundsall.js`, a list each piece adds a line to, was knocked back three times in an evening: add by the alphabet. All that waits to land is merged in a scratch copy and drawn there before the first of it does (Session 4048), and when main is red for everybody and the machines are full, merged into one branch whose suites run once (sixteen so, 29 Dec 2026).
