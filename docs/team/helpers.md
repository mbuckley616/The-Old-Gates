# A helper session's brief

The roles that take a brief from the queue read this from "Rules that keep many sessions from colliding" on, with the differences `run.md` gives. It was written for helpers, and is theirs whole.

Not a routine, and not a prompt of Michael's: this is what a local session hands to the cloud sessions it starts when he
asks for many things built at once (his word, 22 Dec 2026: "I'd like to swarm the shit out of development"; and again
on 23 Dec). Each helper builds ONE thing, start to finish, on its own branch and pull request. The session that
started it (its parent) reads what it made, writes the control room's card, and keeps the pull requests in order.
Written from the night of 22 Dec (Sessions 3381 to 3414); `docs/devlog/3414.md` says what that night taught.

Nobody is watching a helper: never stop to ask. Decide, build, and write down what you decided. **The one exception is a Sonnet seat**, which stops and
asks its parent rather than decide what a player would see, hear or feel (`sonnet.md`).

## Before anything
`CLAUDE.md` is already in front of you: follow it, and do not open it again. The rules of each area come to you as you touch its files. Read what your
brief names: its files, the backlog's item (search for it), the devlog entries that built what you will change; and `docs/design_brief.md` where you
will decide how something looks, sounds or plays. If your brief says you are in one of **Sonnet's seats**, read `docs/team/sonnet.md` first: it says what you may settle yourself.

You build one thing and then you are done. You are not given a second.

## Rules that keep many sessions from colliding
- **Your session number is given to you.** Within your first ten minutes push your branch with a stub of
  `docs/devlog/<N>.md` (its heading line and "in progress"), so that no routine takes the number. If `<N>.md` is on
  origin/main before you get there, take the next free number above every number on main and in open pull requests,
  and say so in your entry.
- **Do not edit** `docs/backlog.md`, `docs/decisions.md`, `CLAUDE.md`, `README.md`, `docs/team/`, `tools/control-room/`,
  the build tag, or the pipeline (`.github/`, `tests/lib/`, `tests/run.mjs`, `scripts/`). Do not post to Slack, write
  to the control room or open issues. Your parent does all of that from your pull request.
- **What is yours goes in a module of your own** where it can. In files others are editing (`src/game/jumps.js`,
  `src/world/layout.js`, `src/world/build.js`, `src/world/deepwood.js`, `src/actors/foes.js`, `src/perf.js`,
  `src/main.js`, `src/core/audio.js`, `tests/*.test.mjs`) add hook lines only, beside the related entry, never at the
  end of a list or a file. A list that everyone appends to holds one entry a line, in its order.
- **Push after every working step**, without merging. **Take main in once**, when the work is done: `git fetch origin main && git merge origin/main`, keep
  both sides, `node tests/run.mjs --parse`, then the suites, then mark the pull request ready. Again only if GitHub says it conflicts. Never force-push, never rebase.
- **A check of yours must survive what lands beside it** (23 Dec 2026: main was red twice in an hour). One that
  counts *everything* a kind leaves, or forbids something near *every* jump-in, is broken by the next session's addition:
  name what you count, or make the rule keep itself. And when main is red on a check that is not yours, do not mend it
  in your pull request: say in its body what fails and where, tell `@parent`, and end. Your parent runs the checks again when main is mended.
- **Build with what the game has** unless your task says otherwise: no new line of talk, no person, no new item. A name
  shown on screen is a plain, descriptive draft, and you say so.
- **Nothing may be a copy** of a specific place, creature, boss or move set from another game.
- **The vale's land and river are a look Michael has approved.** Build on the land (floors, solids, meshes, a levelled
  footing the way existing sites do it); reshape it only where your task says so.
- **The co-op rules hold** (`CLAUDE.md`): a roll that decides an outcome comes from a seeded stream keyed by place and
  id, a foe's target comes from `targetOf(e)`, no timing window is under 150 ms, shared state changes through a named
  action.

## What every task owes
- **A jump-in** with the id your task names (`src/game/jumps.js`): the player at the thing, facing it, on level
  ground, on a clear morning, with whatever is needed to try it already on. Where the jump-in exists, keep its id.
- **Verified in headless Chromium, never by reading code.** `node tests/run.mjs --parse`, then the suites `jumps`,
  `smoke`, `budget`, `start` and `saves`, one at a time (never two browsers at once) in one background command whose output goes to `tests/tmp/suites.out`: read its last lines
  and any `FAIL`, once, when it ends. All green without raising a budget,
  skipping or deleting a check. Where you changed a fight, a road, a spawn or what anything pays, `node tools/curve.mjs`
  twice must print what main's prints (or your entry says where the vale now ends, and why). In a script of your own
  set `G.noDraw = true` and stub `G.hud.drawMini` before stepping; draw one frame for a picture.
- **What a place must pass** (the night's audit found each of these): anything a player can touch is solid and its
  solid matches what is drawn (stand on it, walk into it from four sides, try to pass through it); a chest faces
  where a player stands and its loot lands on dry, level ground; no road, pack's round or enemy's spawn crosses it; a
  cave registers its volume in `world/under.js`; a region's new busiest view gets a row in `SPOTS`; and the region
  loads no slower than before (say the seconds, before and after).
- **What a body must pass:** it reads at once, from twenty metres, as what it is, beside its concept art
  (`docs/art/thumbs/`, `docs/art/catalogue.csv`). Four bodies went back for a second pass that night. Look at your own
  pictures hard, from four sides and in each pose, and fix what a stranger would not recognise before the pull request.
- **Pictures** at High quality (`tools/look.mjs` shows how quality is set and the canvas read), each under 400 KB, in
  `docs/look/night/<N>-<name>.jpg`: one of the thing from its jump-in, and before-and-after where you changed a look.
- **Your devlog entry**, `docs/devlog/<N>.md`, in `CLAUDE.md`'s format, with what you decided and why.
- **What it cost:** `node tools/usage.mjs`, last of all; its line goes in the pull request's body, under the card.
- Commits end with the attribution lines your own session was given.

## The pull request
Open it as a draft with your first working build, titled `Local: Session <N>, <what>`, base main, no `hold` label unless your brief says so; mark it ready when the
work is done. It merges by itself when its `gate` check is green. Its body: one line on what changed and what the suites showed, then this block, written for a
tired man on his phone in everyday game words (enemy, chest, boss, health, block, roll; no file or function names, no
history):

```
Card:
Title: <six words or fewer>
Changed: <what is new for the player, under 45 words>
Try: https://mbuckley616.github.io/The-Old-Gates/?jump=<id> then <at most two short steps>
Question: <the one thing only he can judge>
Picture: docs/look/night/<N>-<name>.jpg
More detail: <under 50 words: what is a first guess, a placeholder or unfinished>
```

**You are done when it is ready and your suites were green, not when it has merged.** Do not wait for `gate` or watch the pull request. Your last act is a message to
your parent (`send_message` of the Claude Code Remote tools, session `@parent`): the pull request's number, the jump-in's id, anything left owed, and the `Usage:` line. Your
parent sees it land. If it goes red or conflicts within the hour your parent may call you back, and you mend that and nothing else; later than that a fresh session does it from
a short brief, because by then taking your whole context up again costs more than starting.
