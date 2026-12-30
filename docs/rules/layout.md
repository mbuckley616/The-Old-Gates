# The layout of `src/`: where things are
Look here for what a file is for. Search it (`grep -n "<word>" docs/rules/layout.md | cut -c1-300`); do not read it through. What was built in each round, with
its files, is `build-log.md`, searched the same way.

## The files
- `index.html` — the page: the canvas, the UI's root, the build tag, three.js as a classic script and `src/main.js` as a module.
  `ui.css` and `ui/` are the styles, `fonts/` the two faces.
- `src/` — the game (the layout, below). Every path in it is relative: Pages serves the game under `/The-Old-Gates/`.
- `vendor/three.r170.min.js` — three.js 0.170 as one classic script (`window.THREE`), made by `scripts/three_bundle.py` from
  the pinned module build and never edited by hand; `--check` in CI proves the committed copy.
- `tools/` — `serve.mjs` (the static server), `look.mjs` (draws the look's fixed views; *Judging the look*), `curve.mjs`
  (the fighter of `src/curve.js` plays the vale once through and the character it has at each stop is printed, about ninety
  seconds; `index.html?curve` plays the same run before you, drawn: run it when a session changes the vale's fights, quests
  or roads, or what a use, a quest or a level pays, and say in the devlog where the vale now ends; backlog 1.3 holds the
  target) and `control-room/` (Michael's desk, a page published as an artifact; its `README.md`; `talk.mjs` there copies the game's dialog onto it). `preload.mjs` writes the list of modules in `index.html`: whoever closes a round runs it, nobody else needs to.
  `tests/` —
  `run.mjs` (the runner), `lib/kit.mjs` (serves the game and opens headless Chromium on it) and the suites, `<name>.test.mjs`.
- `scripts/` — `automerge.mjs` (the merge rule), `tag.py` (the build tag's tool; only the `stamp` workflow runs it),
  `cloud-setup.sh`, `three_bundle.py`.
- `docs/devlog/NNNN.md` — one file per session, named by the session's number; this game starts at 3150. `docs/devlog.md` is
  the archive up to Session 1145: never rewrite old entries, and add nothing to it.
- `docs/backlog.md` — the plan and the open work, by stage; a finished item is struck through with its session
  (`~~item~~ — done, Session N`). It stays under 400 lines. `docs/backlog-old-game.md` is the old game's: add nothing to it.
- `docs/lore_canon.md`, `docs/quest_writing.md` — the author's text. Do not edit without being asked.
- `docs/design_brief.md` — Michael's brief: what the game is and the three things it must feel like. Every proposal and every
  design call argues from it. `docs/decisions.md` — questions for Michael and his answers; nothing is a spec without a
  `Michael:` line.
- `docs/team/` — the three routines' prompts as he approved them, and how the team runs; `helpers.md` there is the
  brief a local session's helper sessions follow (23 Dec 2026); `writers.md` and
  `writers-room.md` there are the writers' room, a standing fourth lane since 17 Dec 2026 (Session 3286; a session
  every day and when he asks: his word of 21 Dec); what its sessions make is in `docs/story/`
  (Session 3270), and none of that is the story until he approves it. `docs/reports/` — the critic's
  reports, one file a run; a builder reads the latest before new work.
- `next/index.html` — a redirect to the front page, for the link the slice was first played from.

## The layout — `src/`
One unit is one metre. A region is `SIZE` (2048 m) square about its own origin; **north is −z** and the sea lies at y = 0 (a river or a pool at a height has its own level, `Land.waterAt(x, z)`; a body asks that, never `y < 0`, and keeps it in `waterY`; Session 3355). A body
faces `(−sin yaw, −cos yaw)`, and so does the camera. `G.zone` is where you are: a region's outdoors, named as the region is
(`'vale'`, `'deepwood'`), or a room: `'gate'` (the Old Gate's inside: a passage, x −13 to 13 from z 0, that opens on a hall 140 m by 104 m and 112 m tall, `world/oldgate.js`; the keeper's ground and the ring are still the last of z to −262) and `'crypt'` (inside the Crypt of First
Light: the slab at the origin, the door 77 m north and 6 m up), both the vale's.
- **One region is loaded at a time** (backlog 4.1; Session 3331). A region's land is a definition (`VALE` in `world/land.js`,
  `DEEPWOOD` in `world/deepwood.js`: its `raw` height, river, roads, `forest`, `paint`, `high`, `flora` rules), listed in
  `world/regions.js`. `loadRegion(id)` bakes it into the land's grids in place, and the ground, the trees and the rocks are
  made from them again; `G.region` is the one loaded, and `showZone(name)` (`game/play.js`) loads a zone's region before it
  shows it, a second or two, so behind a fade. `Land.heightAt`, `maskAt`, `forestAt` and `riverDist` answer for the loaded
  region; `Land.PLACES`, `ROADS`, `RIVER` and `TRACK` are the vale's whatever is loaded, and `Land.region()` is the
  definition that is. A zone under the sky has `open` set (`isOpen(G.zone)`, `world/collide.js`): ask that, not
  `=== 'vale'`, for weather, night, swimming or the ground's sound; ask `=== 'vale'` only for what is the vale's own.
  What is built in a region, its chests and its enemies are its own (Session 3334): a definition's `build(g, zone)` is
  called the first time the region is loaded and what it made is kept in `G.builtOf[id]`, shown only there, and its
  `foes` are the rows `spawnFoes` makes while it is the one loaded (the vale's table is made only in the vale). Its
  danger tier and the names of its places are its definition's `tier` and `names` (Session 3342). The vale's
  named people are still the vale's alone, and are hidden anywhere else; a region's map, its small life and a town's
  nodding townsfolk are its own since 24 Dec 2026 (round four, below). The way between two
  regions is walked (Session 3332): a definition's `ways` are stretches of its edge that open on a neighbour, and
  `travel(way)` (`game/play.js`) takes one who reaches the edge there through a fade into the neighbour. A region has an
  `origin` in the world (the vale's is [0, 0]); two that join overlap by a 40 m strip in which their land is the same
  land, so you stand after a crossing where you stood before it, and beyond a region's square the backdrop is its
  neighbours' own land where their squares lie (`farHeight`, `world/regions.js`; Session 3333).
- **`G`** (`game/ctx.js`) is what every module may reach: the scene, the camera, the player, `G.foes`, `G.folk`, the zone, the
  clock, and a bus (`G.on(name, fn)`, `G.emit(name, …)`). It is on `window` for the console and the tests. Everything else is
  an import.
  `groundMarks()` there is whether an enemy's blow may be drawn on the ground before it lands: off unless the settings' *Attack
  warnings* is on (his note, 26 Dec 2026; Session 3633). A new enemy that draws a ring, a line or a shadow so asks it, to
  draw and never to decide, and must be readable from its pose and its sound without.
- `world/` — `land.js` (the loaded region's heightfield and masks, `heightAt`, `use`; and the vale's own `PLACES`, roads and river), `regions.js` (`REGIONS`, `loadRegion`, `regionOf`), `deepwood.js` (the second region, as land only), `layout.js` (where everything is:
  `HOUSES`, `SITES`, `FOLK`, `MARKS`, `HALL`; and `PACKS`, the packs that roam, whose place is read off the hour by `roamAt`: a check that moves the clock moves them; Session 3347), `build.js` (`valeSteps`: the village, the camp, the gate, the falls),
  `hamlet.js` (`buildHamlet`, `Boats`: the hamlet on the bay, its jetty and its boats, two of them sailing the bay on rounds read off the hour; Session 3362), `hall.js` (`buildHall`: the passage in and the keeper's ground; the hall between them is `oldgate.js`, Session 3446), `chests.js` (`buildChest`, `KINDS`: the four chests, hollow under a lid that lifts, each the kind the best thing in it makes it; Session 3295), `crypt.js` (`buildCrypt`, `CRYPT`, `cryptGround`: the five rooms a new character climbs out of, whose rock is its ground: the zone's `land`, `solid` and `roof`; Session 3275), `kit.js` (`Mesher`, the mesh builder and its surface shader), `collide.js` (`Zones`,
  `setZone`, what is solid).
- `render/` — `terrain.js`, `grass.js`, `flora.js`, `water.js`, `sky.js`, `post.js` (HDR, bloom, the grade), `weather.js`
  (`G.weather`: each day's cloud, rain and mist rolled from its number, the first day clear, laid over the sky's light
  each frame; `weatherAt`, `findDay`; Session 3311), `life.js` (`G.life`: hares, birds and fish, drawn only, never
  hunted or saved; `LIFE`, `WARRENS`, `FLOCKS`; Session 3313) and `shared.js` (the shared uniforms `U`, `lambert`, the material
  patch, `mergeGeos`).
- `actors/` — `rig.js` and `anim.js` (people built and animated in code), `actor.js`, `player.js` (`Player`, `Cam`),
  `foes.js` (`Foe`, `KINDS`, `spawnFoes`, `targetOf`; a kind with `ranged` shoots, one with `prey` runs), `folk.js`, `cape.js`,
  `ally.js` (`Ally`, `ALLY`, `syncAlly`: one who fights beside you, a foe's body and mind on a side of its own, `'ally'`, never `'player'`; kept in `G.ally`, never in `G.foes`, and named by `S.c.beside`, which `setBeside` changes. A test with a stand-in soldier, reached only by the jump `companion` or `G.beside('soldier')`; with nobody beside you every fight is what it was; Session 3346. Told to wait and to come by a prompt that is asked last of all, `setWait` and `S.w.waits`; how he keeps up, by your own trail, and is set down only where you do not look, is `ally-way.js`; Session 3769).
- `game/` — `combat.js` (`sweep`, `strike`, `PARRY_WINDOW`), `moves.js` (`MOVES`, and `HANDS`: what each button begins, by what is in the hand; `AIR`: the two blows made off a jump, Session 3370), `drops.js` (`Drops`, `DROP`, `TIER`: what a chest held or an enemy carried is thrown onto the ground and is yours when you walk near it, never put straight in your pack; each thing lying is a row of `S.w.drops`, its shape by what it is and its light by `rarity`; his note of 17 Dec 2026; Session 3294), `lifts.js` (`LIFTS`, `liftAt`, `Lifts`: columns of rising air, each standing in one region's outdoors, that carry a glider up and nobody else; the only way a glide gains height; where they stand is the places builder's to change; Session 3360), `shots.js` (`Shots`: arrows and a staff's or a wand's darts in flight, each a blow through `strike` where it lands, and the arrows left stuck), `state.js` (`ITEMS`, `SKILLS`, the state
  `S`, and the named changes: `give`, `take`, `earn`, `pay`, `equip`, `setFlag`, `gain`, `mark`, `takeLevel`), `quests.js` (`QUESTS`, `stage`,
  `setStage`, `TALK` and every line of talk, `SHOPS`, `SPELLS`), `play.js` (the flow: doors, rests, death, the interact scan,
  `fadeTo`, `after`, `startJump`; and `LOCKS`, `lockOf`: a chest's lock, by its row's `lock` or its id in `LOCKS`, opened on the page of `ui/lock.js` and remembered in the world's flag `picked:chest:<id>`; Session 3398), `jumps.js` (`JUMPS`, `runJump`: the named moments a link opens), `tutor.js` (`Tutor`: the crypt's one hint at a time at the foot of the screen, and nowhere else; Session 3276), `opening.js` (`Opening`, `GLASS`: the glass floor in the void that the title's New Game begins on (his A, 16 Dec 2026; Session 3280), and the jump `opening`; `G.opening` is set while it hangs, and nobody is saved there; Session 3272. Stepping off it is a new game that wakes inside the crypt, `wake: 'crypt'` in what `newGame` is handed; Session 3279. The first thing on it is the look, chosen on your own body: `LOOKS` and `setLook` in `state.js`, kept in `S.c.look`; his A, 16 Dec 2026; Session 3282), `save.js`.
- `ui/` — `hud.js`, `panels.js` (the parchment book, the shop, the title, the pause, the settings). `core/` — `input.js`,
  `audio.js` (everything synthesised but the glass's piano and the battle music's orchestra), `piano.js` and `scores.js` (the glass's music, `GLASS` in `audio.js`: the written piece, row by row, on recorded piano notes, `sounds/piano/` with their credit (the game's only sound files but the orchestra's, `sounds/orchestra/`); and a piano worked out in code that plays until they have loaded or if they never do; his pick by ear, 17 Dec 2026; Session 3284), `util.js`. `fx/fx.js` — particles. `dev.js` — the helpers.
  `perf.js` — the readout behind `?perf` and the budgets in code (`BUDGET`, `SPOTS`: a region's busiest view gets a row there when it is built, or nothing counts it; Session 3359). `curve.js` — the run behind `?curve` and
  `tools/curve.mjs` (`ROUTE`, `FIGHTER`, `begin`, `watch`): fetched only when asked for, on save rows of its own.
