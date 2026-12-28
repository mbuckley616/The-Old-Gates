# The Old Gates

An action RPG that runs in the browser: Ashenmoor and its vale, the North Door, and what is inside it. This is the fresh start
of 7 Dec 2026, rebuilt from the brief, the canon and the concept art. The game it replaces is at the tag `legacy-final`.

Play it at https://mbuckley616.github.io/The-Old-Gates/.

## Run it

    node tools/serve.mjs

then open http://localhost:8765/ in Chrome or Edge. (ES modules need a server; double-clicking `index.html` will not work.)

To open the game at one moment without playing up to it, add `?jumps` to the address for a list of links (the crypt at dawn,
the Warden, the vale after each choice, and so on), or `?jump=<id>` for one. A jump keeps a save of its own and never touches
yours.

To see how the game runs on your machine, add `?perf` to the address: it measures four views at each quality, takes about a
minute and ends with a report to copy. `?perf=live` shows frames a second and the rest in a corner as you play.

To watch how fast a character grows, add `?curve`: a plain fighter plays the vale's fights before you, the roads between
them skipped, with a line for each stop (about seven minutes; `?curve=3` is three times the speed). It keeps a save of its
own. `node tools/curve.mjs` prints the same run as a table, with nothing drawn.

## Play it

| | |
|---|---|
| Move, run, jump, roll | `W A S D`, `Shift`, `Space`, `Q` |
| Strike; hold for a heavy blow | left mouse |
| Guard; tap as a blow lands to turn it | right mouse |
| Lock on | `Tab` or middle mouse |
| Lock on to the next | a quick flick of the mouse to that side, or the key above `Tab` |
| Flask, the old word (once you have one) | `R`, `F` |
| Use, talk, open | `E` |
| The book: pack, character, journal, map | `I`, `K`, `J`, `M` |
| Pause and settings | `Esc` |

A gamepad is read as well (not yet tried on a real one). Three quality levels sit in Settings, and the picture's resolution gives way on its own when frames run long.

## What is in it

- **The vale**, 2 km across: the Crypt of First Light on its hill, Ashenmoor (forge, inn, oratory, stalls, fourteen people who
  talk), Tom's farm, the bridge over An Dearg, the Greywood and its wolves, the old watchtower and the outlaws in it, the
  falls, the Crown's camp, and the North Door in the wall. A full day and night.
- **The Dungeon of Shadows**: one long nave, the uncleared kneeling in it, the Warden before the ring of marks.
- **The main line**, Q0 to Q3 from the canon: Out of the Dark, First Blood (Bram), Strange Markings (Edna), The Merchant
  Knows (Corwin). At the ring you mend it or take what it holds, and the vale is not the same afterwards.
- **Side work**: Tom's wolves, Corwin's strongbox (give it back, or don't), Mira's moonwort, chests for those who look.
- **Fighting**: light chains, held heavy blows, guard and a timed turn, rolls with a moment of safety, posture and ripostes,
  foes that show what is coming and take turns coming at you.
- **Growing**: a book of ten skills raised by use, five major and five minor, with perks at 25/50/75/100. Gains among
  them and quests finished earn a level (five for the first, more for each after), which a rest takes.
- **Saving**: two rows, the character and the world, written at rests, doors and now and then.

## How it is put together

`index.html` loads three.js 0.170 (`vendor/`) as a classic script and `src/main.js` as a module. No build step.

- `src/world/` — `land.js` (the heightfield, roads, river, masks), `layout.js` (where everything is), `build.js` (the
  village, camp, gate, falls), `hall.js` (the nave), `kit.js` (the mesh builder and its surface shader), `collide.js`.
- `src/render/` — terrain, grass, flora, water, sky, post (HDR, bloom, grade), and the shared material patch.
- `src/actors/` — `rig.js` and `anim.js` (people, built and animated in code), `player.js`, `foes.js`, `folk.js`, `cape.js`.
- `src/game/` — `combat.js`, `moves.js`, `state.js` (items, skills, the two save rows), `quests.js` (quests and every
  line of talk), `play.js` (the flow: doors, rests, death, the interact scan), `save.js`.
- `src/ui/` — `hud.js`, `panels.js` (the parchment book, shop, title, pause); styles in `ui.css` and `ui/`.
- `src/core/` — input, audio (everything synthesised but one piano), utilities.
- `sounds/piano/` — the game's only sound files: the piano on the glass. Notes of the Salamander Grand Piano by
  Alexander Holm, CC BY 3.0 (`sounds/piano/CREDITS.md`). It plays Erik Satie's Gymnopédie No. 2 (public domain).

`CLAUDE.md` is the rule book for working on it. `docs/backlog.md` is the plan: what the game is growing into, and in what order.

## Checking it

    npm install                      (once: Playwright and its Chromium)
    node tests/run.mjs --parse       (every module parses; no browser)
    node tests/run.mjs               (every suite, headless)

The `smoke` suite boots the game and walks its spine: new game, a talk, a fight, the door, a save taken up again. `jumps`
opens every jump-in; `saves` proves an older save loads and that one this build cannot read is explained and kept; `budget`
counts the draw calls and the first load against the budgets; `start` holds what a start waits for.

From the browser console, `G.quick()` skips to a new game, `G.go(x, z)` moves you, `G.bot('warden')` fights a foe for you.
