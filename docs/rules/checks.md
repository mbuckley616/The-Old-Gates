# Checks: running, testing, measuring, pictures and jump-ins
For `tests/`, `tools/`, `src/dev.js`, `src/perf.js`, `src/curve.js` and `src/game/jumps.js`. The first part is the rules; a hook hands it to a session the first
time it touches one of those files. Numbers are sessions (`docs/devlog/`).

## Musts
- Never delete, skip or loosen a test to get green. A new suite is only for what would hurt to lose unnoticed; otherwise extend one, or keep the check in `tests/tmp/`.
- `node tests/run.mjs --parse` after every edit batch. It reads grammar, not names: after removing a thing, search for its name and draw the place once.
- Drive time with `G.run(frames, dt)`, never timeouts, with `G.noDraw = true` first; draw one frame when you want a picture, and leave `G.noDraw` as you found it.
- A check names what it counts: one that counts everything of a kind is broken by the next thing of that kind. One that asks for what the sea's swell decides holds the swell.
- A jump-in's id is searched for in `src/` before it is used. Try a new link in a fresh page, in a browser that does not say a script drives it, and with `&far=late`.
- Whoever rebuilds a place tries the jump-ins that stand in it: a jump-in's line is a promise. `G.go` stands a body on the land, so on a bridge set `y` after it.
- A jump-in on a ship names where she will have carried the player when the check looks (3726).
- What a check must do first: hold a direction to glide (else the glider floats straight down); set an hour between eight and six to find a named person at their place; emit `'skills'` after writing `S.c.spell` by hand;
  wait for `p.rapt` to end after touching an old stone; call `Gangway.free()` before lifting a ship off a quay. Never replace `G.sitters`.
- `G.quick()` or `G.testing` before a script plays, or the pause opens under it. `G.patrolOff` stills the patrols. After a fight allow 60 frames before reading `G.prompt`.
- **Pictures**: look at one contact sheet, not each picture; the frame is judged whole, at High, beside its panel ("Judging the look", below).
- **Long output goes to a file.** Run a suite with its output in `tests/tmp/<name>.out` and read only the last lines and the `FAIL` ones. Run what does not depend on each other side by side.

### Measuring
- One run is one sample: judge a change on several seeds, a whole fight in one call of `G.bot` with a seed of its own. Say whether the fighter drinks and steps back before calling a fight too hard.
- When a measure says a habit is "3 in ten", count that it happens.

## Running and checking
- `node tools/serve.mjs` then http://localhost:8765/ (a port as its argument). Caching is off, so an edit shows on reload.
- `node tests/run.mjs --parse` syntax-checks every module of `src/`, `tools/` and `tests/` (two seconds, no browser).
- `node tests/run.mjs` runs every suite; `node tests/run.mjs smoke` runs one (`links` opens every jump-in there is and `jumps` tries what
  is in them, with `moments` its other half, because the slowest one is what every pull request waits for, and a suite is given fifteen minutes; `links` is three since Session 4018, `links` for the cities and new regions, `links-wild` and `links-vale`, all of it in `tests/links-each.mjs`; `moments` is two since Session 4080, and `moments-wild` has who and what lives in the wild and the places out there; `jumps` is two since Session 4088: `jumps-sea` has the sea, the islands, the towns and what is said, `jumps` the fights, sounds, caves and ways of moving, and a new place's check goes by that). A failed suite is run once more and called FLAKY
  if the retry passes; a FLAKY suite is still a bug. `--no-retry` turns that off. A worktree with no `node_modules` of its own
  borrows a neighbour's: start the runner from a folder that has Playwright installed.
- `index.html?perf=short` measures this machine in about a minute: eight views at High (`SHORT`, `src/perf.js`; Session 3777), then a
  report to copy. `?perf` is every view there is (`SPOTS`, and the Coast's pieces') at each quality, over ten minutes. `?perf=live`
  shows the same numbers as you play. `node tools/hitch.mjs <jump-in>` finds stutter: it runs on from a
  jump-in and says every step of the game's own work that took too long, and in what (Session 3777). `G.perf.count()` is the count without a clock that the `budget` suite checks against
  section 8 of the backlog (`src/perf.js`, Session 3159). Frames a second mean nothing on software GL.
- From the browser's console (`src/dev.js`): `G.quick()` starts a new game past the title with the loop in your hands: the first act, as New Game does
  (Session 3898; `G.quick('Wanderer', 'old')` is the road before it, which a save made before 28 Dec 2026 keeps),
  `G.jump('<id>')` opens a jump-in (`G.jumps` is their ids),
  `G.run(frames, dt)` steps it, `G.go(x, z, yaw)` puts the player somewhere, `G.hold(action, on)` and `G.tap(action)` press,
  `G.bot('<foe id>', secs, skill)` fights a foe for you, `G.sheet(n, cols, fn)` lays frames out in one picture, `G.errs` is
  what was thrown since the page loaded.

## Judging the look (Michael, 25 Nov 2026)
The whole frame is judged against the art direction (P10b, OG-147 in `docs/art/`): land, sky, light, haze and the village
together, at **High** quality, never one object against one image and never at software GL's boot quality. A session that
changes what the world, the village, the sky, the light or the people look like shows before and after beside the panel it
answers, and says in *Needs eyes* whether the view reads as its panel, is close or is far. The vale's fixed views are
`docs/look/vale/views.json` (Session 3158): six of the vale and three of the gate, each beside the concept art of its own
subject, that first and large, and its panel of P10b last (Session 3177: the North Door beside the Old Gate's key frame).
`node tools/look.mjs --before=origin/main` draws them at High into `docs/look/vale/`, one sheet a view and `contact.jpg`.
Change a view only with a note in the devlog. The other folders of `docs/look/` are the old game's.

## Jump-ins (Michael, 5 Dec 2026)
Michael tests from links, not by playing through: "It's just the tedium of grinding to get to certain areas in each game to even
begin testing them. If I can immediately test them, this pain point vanishes." **Never ask Michael to play through, reach or
find something. A request for his eyes carries a link.** A jump point is a named setup, `index.html?jump=<id>` on the build
Pages serves, that puts a player in one moment within about twenty seconds, on save rows of its own (`og2.jump.c` and
`og2.jump.w`) that never touch the player's. They are in `src/game/jumps.js` (Session 3154): each has a name, a line saying
what it shows, a place, an hour and a `setup()` that makes its save with the game's own named changes (quests walked stage
by stage, things given and worn). `index.html?jumps` lists them as links, `G.jump('<id>')` runs one from the console, and
dying in one begins it again. A session that builds something no jump reaches adds a jump for it, and every *Needs eyes*
names its jump (`jump: <id>`). On the site a link is `https://mbuckley616.github.io/The-Old-Gates/?jump=<id>`.

## What has bitten us here, word for word
- After a fight allow about 60 frames before reading `G.prompt`: the interact scan waits for the player to be moving again.
- Losing pointer lock opens the pause. A test sets `G.testing` (`G.quick()` does), or the pause opens under it. A browser
  that a script drives never asks for the pointer (below), and the app's browser pane never grants it, so mouse look is
  only ever checked by hand.
- A hidden browser tab freezes CSS transitions: a screenshot of one shows stale UI.
- A test's check label is usually a template literal: a backtick inside it ends the string. `--parse` reads the tests too.
- Playwright's `page.screenshot` timed out (30 s) with the game's canvas showing on software GL. To picture a panel, hide the
  canvas first (`G.renderer.domElement.style.visibility = 'hidden'`); to picture the world, read the canvas (`tools/look.mjs`).
- The HUD's small map is a canvas of its own, redrawn every tenth of a second of the game's time even with `G.noDraw` set. On
  software GL, minutes of play stepped in seconds queue thousands of those redraws and the page then hangs on them (its GPU
  process busy, its own idle) for longer than the run took. A script that steps a long way stubs `G.hud.drawMini` first
  (`src/curve.js` does, for a measured run); a suite's sixty-second fight has never been long enough to show it.
- Stopping a background run on Windows ends the shell and leaves its `node` and its headless Chromium working, and the next
  run crawls beside them. Find the `node` by its command line and end its tree (`taskkill /PID <id> /T /F`).
- A suite's check that sets `G.noDraw = false` when it ends turns drawing on for every check after it. The fights that
  follow are stepped by the thousand, each step is then a frame on software GL, and the suite's `reload` times out at
  30 s waiting for them (Session 3168: smoke, red twice before it was found). Leave `G.noDraw` as the check found it.
- `node tools/curve.mjs` prints the same table twice since Session 3173, and one unseeded roll in a fight ends that
  silently. What keeps it: a foe's turns and a villager's walk come off streams of their own (`turns`); an animator that
  can fight begins its breath from one too (the hands follow the breath and a blow follows the hands, so a phase offset
  is not cosmetic there); and the run pins `G.t` as it begins (the clock runs under the title for as long as the machine
  took to load, and a timer's rounding follows the clock's size). After changing what a foe or the fighter does, run it
  twice with `--fights --raw` and `cmp` the two. One run is still one sample: judge a change to the curve on several
  seeds (`--seed=N`), not one.
- A script of your own that steps the game with drawing on (`G.quick()`, `G.run`) queues every frame to software GL and
  returns at once. Three hundred frames took the browser to 4.5 GB, the kernel killed the page, and the next call hung
  for minutes (Session 3272). Set `G.noDraw = true` first, as the suites do, and draw one frame when you want a picture.
- Headless Chromium does grant pointer lock, when it is asked within five seconds of a script's own call (Playwright's
  `page.evaluate` counts as a gesture; asked later it is refused, so it came and went with the machine's speed). Once
  it holds the lock its browser process sends the page mouse moves without end, and a page kept busy stepping the game
  queues every one: a million in seven seconds, the browser and the page at 9 to 12 GB over the fighter's run, *Target
  crashed* one run in two, and the JS heap at 40 MB throughout (Session 3323). `Input.capture` (`core/input.js`) asks
  for nothing where `navigator.webdriver` is set; never ask for the lock any other way. When a browser's memory climbs
  and the page's heap does not, ask it what it holds before counting calls: `Tracing.requestMemoryDump` over CDP, with
  the `disabled-by-default-memory-infra` category, names the kind of object and how many.
- `G.go` stands a body on the land, not on a floor over it: on a bridge's deck, set `y` after it (Session 3425).
- The measuring fighter let its guard fall on the frame a blow came due, which is the frame it lands: of 128 blows it
  took in a vale it guarded one, and for weeks its table was a fighter who rolls or is hit (Session 3471). When a
  measure says a habit is "3 in ten", count that it happens (`guards`, `parries` in its table) before trusting what it
  says about a fight.
- `G.bot` (`src/dev.js`) ended every fight by setting `G.noDraw = false`, the fault of Session 3168 again by another
  door: every step of the `smoke` suite after its first fight was a drawn frame, and its `page.reload` after the hall's
  fights took 59 to 75 s of a 120 s limit on every pull request until one ran on a slow machine and went red twice
  (Session 3500 mended it: the reload now takes 7 s). A helper of `dev.js` leaves `G.noDraw` as it found it, and a
  step of a suite that takes most of its limit is a fault to find, not a slow day.
- A suite that counts everything of a kind as a number (the Deepwood's chests were `10`, its enemies `140`, in `saves`)
  is broken by each place built there, and each place's pull request then mends the same line and they conflict on it.
  The two counts keep themselves since Session 3483; write a new one that way.
- `G.bot` (`src/dev.js`) begins its stream of rolls again on every call. A measure that drives a fight in many short
  calls is the same fighter whatever skill it is handed: the Outlaw Chief was "unbeatable at every skill" for an hour
  (Session 3511). Fight a whole fight in one call, or hand each call a seed of its own.
- One who walks the world and fights (a patrol, a companion) will walk into whatever a suite holds still to measure:
  the patrol killed the wolves `smoke` counts blows on. Give such a thing a switch a check can set (`G.patrolOff`),
  and check the thing itself elsewhere (Session 3516).
- `--parse` reads grammar, not names: a variable left behind when its line was taken out parses, and stops the region as
  it loads. After removing a thing, search for its name, and draw the place once.
- A jump-in's `at` is worked out as `game/jumps.js` is imported, before any land is baked: one that asks `Land.heightAt` there
  stops the game at its boot (Session 3608). Write a place's numbers out in its table, and ask the land in `setup()` or `open()`.
- A link is opened in a page of its own, and `links` opened the vale's first: five links of the first act stood on a hall not yet built and never
  started for anybody who clicked them, while every suite was green (Session 3766). The suite opens the other regions' first now, with the vale not raised. Try a new
  link in a fresh page, and whatever a flag or a link builds asks whether the place it stands in is there.
- A jump-in's name may be taken: two rows of one table with one name, and the later hides the earlier without a word (`ironhaven-night`, Session 3773). Search `src/` for
  the id before you use it; in both cities a doubled one is an error now.
- A fight that a scripted fighter loses ten times of ten may be a fair one: it swung and never drank or stepped back, and one that read the enemy's moves won ten of
  ten (Session 3762). Say which of the two was measured before a fight is called too hard.
- A page left drawing holds the next `page.goto` on GitHub's machines for a minute or more: `budget` was red on eight pull requests in a day for it (Session 3804). Stop the drawing, or close the
  page, before a suite opens another.
- A green check and the words "unheard by anybody" were both true of seven sounds that had never been made: they were written inside a function that threw each time it ran, and the throw was swallowed (Session 3864). What cannot be judged from here can still be
  counted: ask that it exists.
- **A link is tried in a browser that does not say a script drives it** (3985): every link into the Deepwood was dead for a player while every suite was green, because `navigator.webdriver` makes a start wait for every file. `start` opens one so now, and every link of a card is opened so before the card is written.
- A check that asks for a number the sea's swell decides is red by the hour (4018), and one that asks where a body stands some frames after it lands may find it on its next leap (4035): ask on the frame, or hold the swell.
- Suites read the files as they lie: run them from a worktree nobody is merging in. And a helper's worktree knows no jump-in newer than itself: a link "that does not start" may be an old copy.
