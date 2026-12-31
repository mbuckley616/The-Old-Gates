# The Old Gates — working conventions

A browser action RPG in third person, hand-built and small: regions on three islands and the sea between them, and the old gates in them. `index.html`
loads three.js and the game's ES modules in `src/`; there is no bundler and no build step. Michael designs and playtests; Claude implements.
This file is loaded into every session by itself: **never open it again**. It holds what every session needs; the rest is one page away (below).

## Where the rest is
The game's own rules live by area in `docs/rules/`. The first time you touch a file of an area, a hook hands you that area's rules. If a page's rules have not
come by themselves by the time you change a file of its area, open the page first and read down to the end of *Musts*.

| Before you change | Read | What is there |
|---|---|---|
| `src/world/`, `src/render/`, `src/fx/` | `docs/rules/places.md` | regions, pieces and kits, rooms, what is solid, materials, the sea |
| enemies, the player and blows in `src/actors/`; fighting and magic in `src/game/` | `docs/rules/fights.md` | a new enemy, damage and cost, the camera, moving |
| people, faces, wear and crowds; `src/core/` sounds and music | `docs/rules/people.md` | bodies, voices, sounds |
| the rest of `src/game/`, `src/ui/`, `src/story/`, `src/main.js` | `docs/rules/play.md` | what a start loads, **what is on test links only**, saves, quests, pages |
| `tests/`, `tools/`, `src/dev.js`, `src/perf.js`, `src/game/jumps.js` | `docs/rules/checks.md` | running, measuring, judging the look, jump-ins |

| When you | Read |
|---|---|
| are a scheduled routine | **nothing, until `node tools/next.mjs <role>` has given you work.** Then `docs/team/run.md` and your role's page |
| ask Michael something, write a card or post to Slack | its part of `docs/rules/routines.md` |
| have a pull request that did not simply go green, or start other sessions | `docs/rules/landing.md` |
| are a helper session, or have a role | `docs/team/`: `helpers.md`, or `run.md` and your role's page |
| want to know what a file is for | search `docs/rules/layout.md`, then `docs/rules/build-log.md` |

**Where a new rule goes.** A gotcha you hit goes on its area's page, in *Musts* if breaking it breaks something, in one or two lines. What a session built goes in its devlog entry and
nowhere else. A line is added here only if every session of every role needs it, and this file stays under 200 lines and 24 KB: over that, something moves out.

## What the game is
- Restarted from scratch at Session 3150 (6–7 Dec 2026). **The old game is the tag `legacy-final`**; nothing here shares code with it and no work is done for it. Its documents are history,
  not specifications: `docs/backlog-old-game.md`, `docs/design/` (except pages later than 6 Dec 2026), `docs/qa/`, `docs/look/` but `vale/`, `places/` and `night/`, `docs/prototypes/`, `docs/critic.md`, `docs/critic/`, `docs/proposals.md`, `docs/ops/prompts/`, the devlog before
  3150 and the code-specific answers in `docs/decisions.md`. An old design page may give a rule the backlog cites, never its numbers or file names. What the backlog lists as left behind stays out unless he says otherwise.
- **Quality over quantity** (Michael, 7 Dec 2026): a handful of hand-built regions, each to the bar of section 3 of `docs/backlog.md`. That file is the plan and the open work; his calls are in its section 7. In short: third person only; magic is a way to play on its own; enchantments run down and are fed by embers; nothing a player casts draws on health.
- `docs/design_brief.md` is what the game must feel like: every design call argues from it. `docs/lore_canon.md` and `docs/quest_writing.md` are the author's text: do not edit them unasked.
- `docs/decisions.md` holds his answers. Nothing is a specification without a `Michael:` line, or his word in chat.
- One unit is one metre; **north is −z**; the sea lies at y = 0. A body faces `(−sin yaw, −cos yaw)`, and so does the camera. `G` (`game/ctx.js`) is what every module may reach.
- Every path in `src/` is relative: Pages serves the game under `/The-Old-Gates/`, so an absolute path (`/src/…`) works in the tests and breaks on the site. Pages skips names that begin with `_` or `.`.

## A session
1. Start from your brief. Read the backlog item it names, and the devlog entries that item or your files name; search for them, do not read the lists through ("Keeping the context small").
2. One feature or bug per session: your brief's, or the one Michael names. **After two tries that failed in two different ways, stop** and hand on what you saw. Ask
   before building anything whose design is open.
3. Edit the module the feature lives in with targeted edits. The files have literal Unicode in strings (’ — · ❦); match it,
   don't assume `\u` escapes. Many lines hold several statements: a scripted replace that appends `// note` after code
   comments out the rest of the line and still parses. Mid-line, use `/* */`.
4. `node tests/run.mjs --parse` after every edit batch.
5. Verify in headless Chromium, not by reading the code: run the suites (`node tests/run.mjs`), or a check script of your own
   in `tests/tmp/` (gitignored) that you throw away. **Basic tests, not bulletproof ones** (Michael, 20 Oct 2026): this is a
   game made for fun, and every suite boots the whole game. Add a suite to `tests/` only for something that would hurt to lose
   unnoticed (a save, a crash, a rule of play other systems lean on); otherwise extend one that exists, or keep the check to
   yourself. A picture for Michael is not a suite. The scene runs at a few frames a second on software GL, so drive time with
   `G.run(frames, dt)`, not timeouts.
6. Do not touch the build tag (`<span id="build">` in `index.html`, shown on the title and the pause). The `stamp` workflow
   raises it on main after each merge; it is how Michael confirms which build he is running, and it counts landings.
7. Write the devlog entry as `docs/devlog/NNNN.md` (format below), mark the backlog, commit. A question for Michael goes in that file under
   `### Decision` and in a `DECISION:` issue ("Asking", below).

To run it: `node tools/serve.mjs`, then http://localhost:8765/. `node tests/run.mjs smoke` runs one suite. A dropped animation frame must never change an outcome: read the clock, not the frame count.

## Keeping the context small
Everything a session has read is paid for again at every step it takes afterwards. None of this is a reason to look less at the game, test less or build less.
- **Search, then read the part.** `docs/backlog.md` has lines of thousands of characters and `docs/decisions.md` is over a megabyte: `grep -n "<word>" <file> | cut -c1-400`, never the whole. The same for
  `src/game/jumps.js`, `docs/rules/layout.md` and `docs/rules/build-log.md`.
- **Read a thing once.** What you have read or written is still in front of you: do not read a file again to check an edit, and take a big enough slice the first time.
- **Long output goes to a file** (`> tests/tmp/x.out 2>&1; tail -5 tests/tmp/x.out`): a suite, a diff, a log, a database query. Cut long lines.
- **A wide search is a subagent's** ("where is X decided, in five lines"), so that its reading does not stay with you.
- **Do not wait by asking again and again.** One background command that ends when the thing is done, and other work or the end of the session meanwhile.
- **One session, one task.** When it is done and written up, the session ends. A new task is a new session with a short brief; only a fix to what was just built goes back to the session that built it.
- Stay on the brief. What you notice beside it is a line in the devlog's *Needs eyes* or the backlog, not work. If the brief is wrong or its design is open, stop and say so.

## Jump-ins (Michael, 5 Dec 2026)
Michael tests from links, not by playing through. **Never ask Michael to play through, reach or find something. A request for his eyes carries a link**, `https://mbuckley616.github.io/The-Old-Gates/?jump=<id>`, that puts
him in the moment within about twenty seconds. A session that builds something no jump reaches adds a jump for it (`src/game/jumps.js`), and every *Needs eyes* names its jump (`jump: <id>`). How they are made: `docs/rules/checks.md`.

## Deciding and landing
- **Michael decides designs, not merges.** Ask before building anything whose design is open: a `DECISION: <what>` issue, label `decision`, with 2–4 lettered options and your pick (`docs/rules/routines.md`,
  "Asking"; a role with a brief asks in its pull request). In a local session he answers in chat, and that session writes his `Michael:` line into `docs/decisions.md`. An unanswered question means take another item.
- **His alone:** new lines of talk and names, the story (`docs/story/` is not the story until he approves it), what leaves its test link for the ordinary game, and anything he said he would judge by eye or ear. Work that crosses the roles, and anything he starts in chat, is a chat's until it is a brief.
- **CI** syntax-checks every module and runs every suite, and reports one check, `gate` (a docs-only PR runs none). `automerge` merges a PR the minute `gate` is green and it merges cleanly. Two wait for him: a PR labelled
  `hold` (put it on anything you want his eyes on first, and say why), and one that changes the pipeline (`.github/`, `tests/lib/`, `tests/run.mjs`, `scripts/automerge.mjs`), which merges on `Approved by Michael: <sha>`.
- **A branch of your own from origin/main**, `claude/<name>-<session>` or `auto/<lane>-<session>`; the PR a draft until the work is done. Push after every working step: a session that reaches its limit stops where it stands.
- **Take main in once**, when the work is done and before you mark the PR ready, and again only if GitHub says it conflicts. A clean merge and a green `gate` is enough; main moving on after that is not a reason.
- **Freeze.** An open issue whose title begins `FREEZE:` names files on its `Paths:` line that another session is rewriting: touch none of them. One with no `Paths:` line freezes `src/`, `index.html`, `ui/`, `tests/` and `.github/`.
  Open one yourself before you rewrite files others use (`docs/rules/routines.md`, "Freeze").
- **Session numbers** are handed out by whoever starts the session. With none, take one above the highest in `docs/devlog/` across origin/main and the newest `auto/` and `claude/` branches.
- **Stuck:** never push broken work to a PR. Commit it to `auto/wip-<short-name>`, open `STUCK: <what>` (what you tried, saw and would try next), and end.
- **Always:** commits end with a `Co-Authored-By: Claude` line. Never push main, never force-push, never rewrite an old devlog entry, never delete or skip a test to get green, never overwrite Michael's answer or verdict on the control room.

## Writing for Michael (his note, 16 Dec 2026)
"Posts and requests for review in the control tower are incredibly difficult to parse through / get to the root of. It
is a ton of word vomit that I often have trouble making sense of. Make these way more concise and pointed, and use more
common language. Using terminology that's heavily in-game specific doesn't often make sense when I'm coming in fresh
after working my job all day." This holds for everything he is meant to read: a card, a `DECISION:` issue, the critic's
questions, a line of a Slack post that names him, a pull request held for him, a question in chat.
- **Say what changed for the player first**, in two or three sentences and under 50 words. Then how to try it, in at
  most three short steps. Then the one question. A card's fields and limits: `tools/control-room/README.md`.
- **One card, one decision.** Names or lines that he passes together may share a card, as a list.
- **Everyday game words:** enemy (not foe), damage (not harm), boss, health bar, inventory, dungeon, undead, block,
  roll, charge, on screen, approved (not passed). A name of the game's gets a few words the first time: "the Warden
  (the dungeon boss)", "the nave (the dungeon's first hall)".
- **Leave out** how it was built or measured, the session's history and its corrections, who asked whom and when, what
  was not changed, and a build number for something already live. What he may want in order to answer goes under
  *More detail* (`more`), in under 60 words. Everything else is the devlog's.
- **Numbers** only where he would feel one or must judge it, and rounded.
- This is about writing to him. The devlog, the backlog and the words in the game keep their own manner.

## Devlog entry format
One file, `docs/devlog/NNNN.md` (the session's number, four digits), holding:
```
## v80 — Session N — <title>
<what was asked, what was wrong, what changed — with the reasons, in prose>
### Verified (headless Chromium)
<what the tests showed, with numbers>
### Needs eyes
<what only a real playtest can judge; what was left owed>
```
Corrections to earlier entries go in the new entry, named as corrections. History is useful.

## Co-op rules (Michael's A on DECISION #119, `docs/design/online-play.md`)
Nothing is networked and nothing is built for a second player. These rules keep the door open, so that a later co-op build
(the host's world, each friend arriving with their own character) does not have to tear up the save or the rules of play.
- **Two saves.** The character row (`S.c`) is who you are, what you carry and what you know, with your quests and standing;
  the world row (`S.w`) is the state of places. New saved state goes in the row it describes.
- **Things in the world have ids that survive a reload**, of place and index (`road:0`, `hall:0`), never a position or a
  `Date.now()`. A saved flag is keyed by them.
- **A roll that decides an outcome comes from a seeded stream keyed by place and id** (a chest's loot, a spawn, a hit's damage).
  Cosmetic rolls (sparks, fidgets, particles, phase offsets) may stay `Math.random`.
- **Shared state changes through a named action** (`setStage`, `setFlag`, `give`, `take`, `earn`, `pay`), never by assigning
  into `S` from a builder or a tick. One function per change is what a host can apply and send on.
- **A foe picks its target through one function, `targetOf(e)`** (`actors/foes.js`), not by reading the player. Solo it returns you.
- **Correctness never relies on the pause.** A system may freeze its own view while a panel is open, never its outcome.
- **No timing window under 150 ms** (`PARRY_WINDOW`), so a 60–100 ms connection keeps a parry fair.

## Roles
Michael makes the design calls; Claude flags risks and asks when the design is open. The roles he approved on 31 December 2026 are the producer; three designers (places, people, rules) on Opus, who make new things; the place finisher, the quest builder and the tester on Sonnet, who
put approved things together; the writers' room; and the critic. Who does what, and what is switched on: `docs/team/README.md`. Work is a brief in `docs/ops/queue/`, which the producer alone writes. **No chat is a role.** A brief says who may decide how a thing looks, sounds, moves or is laid out: a session whose brief does not give it that
decision builds what is described and asks about what is not.
