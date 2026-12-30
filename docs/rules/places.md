# Places: the land, buildings, rooms, sky, sea and what draws them
For `src/world/`, `src/render/`, `src/fx/`. The first part is the rules; a hook hands it to a session the first time it touches
one of those files. Names in brackets are where to look; numbers are sessions (`docs/devlog/`, and `build-log.md` beside this page).

## Musts
**Whose file is it**
- A region is made of **pieces**, a module each (`world/<region>-<piece>.js`). The head of its list is the contract: `ironhaven-parts.js`,
  `coast-parts.js`, `mark-parts.js`. A piece edits its own files only: never the region's file, the list's other rows,
  `game/jumps.js` or another piece. Its jump-ins are the rows its `jumps(kit)` returns, each id beginning with the region.
- The kits are **frozen**; call them, never change them: `ironhaven-kit.js`, `coast-kit.js` (`lay`), `pave`, `mark-kit.js` (`begin`, then
  the `D.` calls, last `yield* D.done()`; `Pen.quad` given one corner twice draws black).
- Nothing outside a region may `import … from` one of its pieces, rooms or dungeons (`world/far.js`), and nothing shared may import a
  room, or the modules load in a circle and the game does not start. A room is one zone and one file, its line in alphabetical order;
  where a region has two towns the room's id has its town in it (3746).
- A new place in the vale is one line of `valeSteps` that begins `yield;` (`world/build.js`).

**Built in steps, and the same every time**
- What is made ahead is made in pieces of a few milliseconds with `yield`; a stop in the middle of play is a fault (3873). Never a `yield`
  between two lines that share a module's scratch vectors, and it must come out the same run straight through: prove it by hashing.
- A room's `build` is a generator, its slow last work handed to `whenBuilt` (`world/roomwork.js`). Nothing may depend on `core/idle.js` being done.
- What a neighbour region wants made ahead besides its land and buildings is a generator in `COMING` (`core/idle.js`; 3880), or play stalls on the way in.
- A file that `landworker.js`, `sheet.js` or `bodyworker.js` imports never touches the page as it is imported. A shape from `keptShape` is never written to.
- A chest's loot comes from its own id, tier and `reach` (`fillChest`), so a new chest never moves an old one's.

**Solid, and stood on**
- Ask `isOpen(G.zone)`, never `=== 'vale'`, for weather, night, swimming or the ground's sound; ask `Land.waterAt(x, z)`, never `y < 0`.
- An outline given to `Zone.prism` bulges everywhere and says no corner twice, or a body goes through (3838). Lay paving or a floor and
  footing is found from what is drawn (`ironhaven-footing.js`, `laid.js`); a slab on bent land goes through `drape` (3885). A region with a city sets `paved`, and grass keeps out of it (3887).
- The Deepwood's great trees keep off by themselves; a chest within 5 m of one fails `jumps`.
- A chest wants 1.5 m of clear floor before it, faces where a player stands, and its row gives `y` under a dome or a bridge.
- In the Mark what one can land on holds one, made from what is drawn as the region's last step (`world/tops.js`, whose `NOT` leaves things out; 4076). A floor's end reaches past where a rail stops a body (4062). `node tools/hang.mjs` finds a lamp that hangs from nothing (4092).
- Run when a place is built: `node tools/solid.mjs <thing>`, `node tools/poke.mjs <region>`, `tools/wayout.js`, `inside.mjs`, `backs.mjs`.

**Drawn**
- Every material is drawn from both sides: one made by hand says `side: THREE.DoubleSide`, or `links` fails (3784). A closed cave says `THREE.FrontSide` (3811).
- A material's own uniform never bears a name every material has (`TWICE`, `render/shared.js`; 4029). `pow(max(x, 0.0), k)`, never `pow(x, k)` (3651).
- A mesh's corner goes in by `M.corner(…)`, never by reaching into `M.p` (3759). A wall in upright strips is drawn as one colour (`_wall`, `world/kit.js`; 3888): stone meant to differ strip by strip differs by more than a third, or is of wood.
- A tree's crown on a terrace is a mesh of its own at that height, or it walks out of its bed (3732).
- `THRU` never goes on what is drawn in many copies or is named in `WIDE`; what is the player's own and new is reached by `yours` (3923).
- Dark under rock is a volume (`gloomVolume`, and `under` for what is heard), never rock painted darker. The Old Gate hall's haze is one fog,
  never cones or sheets of lit air. What glows with a gate's magic is `glowMaterial`; what glows hot says so as it is drawn (`coals`, `hotBed`, `Hot.lay`).
- An old stone that gives a move is one design, a broken piece of its gate in glowing script (`world/oldstone.js`, `oldstones.js`, `fx/awaken.js`): never make another.
- A place that teaches a move shows what there is to do pale and lit, in one manner (`world/mark-stones-hint.js`; 4091, 4098), says it at the foot of the screen, and gives magicka back where it asks for it (4099). His note, 29 Dec: such a guide is plainly laid over the world, never like paint on its ground.
- A region's busiest view gets a row of `SPOTS` (`src/perf.js`), or nothing counts it.

**Told to the rest of the game, one line each**
- On the map: `mapMark(region, name, x, z, kind)`; a mesh that moves, glows or is a far copy is named so, or added to `NOT` (`ui/plan.js`). A roof to
  stand under: a row of `shelter-places.js`. A rest: `addPoint`. A thing met on a road: `road({ id, region, at, build })`. Smoke: a row of `G.fx.smokes`.
  A town's bed: `world/beds.js`. A quay: a row of `BERTHS`. A place at sea: `world/seaplaces.js`. A cold region: a row `cold`.
- In the Mark a lamp at a door means one can go in. A great building in Ironhaven is a shell with its doors shut.

**The sea**
- `Swell.at(x, z)` and the water's shader do the same sum: a line added to one is added to both. A line of the ship's hull changed in
  `world/ship.js` is changed in `SHIP_U` (`render/gloom.js`). A place holds the sea still about it (`Crossing.pin`) and is a pair: what stands, and `-live`, what moves.
- The sea goes by where the player is, never the ship, and a save keeps where (`S.w.sea`, `S.w.aboard`). No two traders are in sight at once (`leaving`, `seaships-course.js`).
- Diving is open in the zone `sea` and nowhere else. Other ships are worked out from the day and hour, with nothing saved. A chart never names what has not been found.

**His rulings on places.** A great gate gives the use of its element and each move of it is earned at a place of its own. No further piece of a region or a dungeon
that waits on his play is built until he has played it. The frame is judged whole at High against the art direction (`checks.md`, "Judging the look").

## What has bitten us here, word for word
- The far backdrop (the terrain drawn beyond the map) pokes up through anything cut into the map's edge; it is sunk 320 m
  inside the map (`render/terrain.js`). The gate's doorway filled with sand-coloured rock before that.
- Glow goes into bloom as HDR: the Warden's embers are `(0.011, 0.005, 0.001)`; ten times that is a flat orange figure. The
  blighted vale's grade desaturates by 0.4 with a violet tint; 0.7 was greyscale.
- In the vale, land steeper than `WALK` (1.35 m a metre, `actors/actor.js`) is a face: a body set on one slides off
  and is given no jump (Session 3312). A jump-in, a spawn or a check that stands someone on a slope must pick ground
  `steepAt` calls level, or a floor; `p.steep` says so once a step has run. The `drop` jump-in stood on one.
- A change to `world/land.js` must leave the vale's land the same to the bit unless the vale is what is being changed: the
  `saves` suite's last check hashes its heights, masks, trees and solids before and after another region is loaded. A
  region's `raw` may be asked while another is loaded (a neighbour's backdrop), so it reads its own river through
  `riverOf(def, x, z)`, never `riverDist` (Session 3331). The same holds for a `forest` a neighbour borrows in the strip they share: the vale's
  takes the ground's height as a third argument, because `heightAt` answers for whichever region is loaded (Session 3333).
- A body is held 8 m inside a region's square (`clamp(p.x, -1016, 1016)`, `actors/actor.js`): it never reaches the edge
  at 1024. A way out of a region is taken 12 m inside it (`WAY.near`, `world/regions.js`); a trigger set nearer the edge
  than 8 m is never reached (Session 3332: the walk west stopped dead at −1016 with its speed unchanged). The player
  seldom gets that far: from 70 m inside an edge that is no way a wind carries them back (`edgeWind`, `world/regions.js`;
  `p.blow`; Session 3335), so a jump-in or a check that stands the player near an edge will find them moved.
- A body going up is stopped by what is solid over its middle (`ceilAt`, `actors/actor.js`; Session 3357): a floor, a
  box or a circle whose underside is over its head, a zone's `roof`. A place meant to hold a jump in needs one of those
  over it (the den and the nave have none), and a floor laid across a stairwell or a hatch stops a jump up through it.
- A place that paints the ground's masks adds to the vale's load. Each blurred shape was a pass over the whole grid,
  65 ms whatever its size, and five places in a night doubled the load; each is now drawn in a window cut to fit it (Session 3413),
  the four listed in `WEST` (`world/land.js`) in one that begins at the map's west edge, the same to the bit (Session 3759).
  Count the load (`showZone`'s seconds, the first frame) when a place is added.
- A chest that faces a wall throws what it holds into the wall: face it to where a player stands (Session 3413: the
  barrow's and the den's). And a pack's round must not cross anything built: the `jumps` suite checks the vale's.
- A jump-in's line is a promise about a place. When the Old Gate's hall was built over the nave, `leap-roof` ("a full
  one kills") was left under a roof too high to kill, and nothing failed (Session 3468). Whoever rebuilds a place
  tries the jump-ins that stand in it; and the limp figure of the dead begins at rest where the body died, so a body
  that dies in the air is handed to the drawing hung on the body until it lands (`deadAir`, `actors/player.js`).
- A region that many sessions build at once is laid out first by one: a module kept for each piece, one file that lists
  them, and whose ground is whose, in metres. Six pieces of Ironhaven landed in an hour and a half (25 Dec 2026) and none
  was sent back for a conflict, where the Deepwood's had collided on three files the night before.
- Strewn rock is set by the ground at its middle, so on a face the rest of it hangs in the air. A region's `flora.swept`
  keeps it off ground steeper than 0.95 (`world/ironhaven.js`).
- The land is a 2 m grid and cannot fall sheer: a triangle with one corner on a slope leans as far as its other corners,
  nearly three metres. A shaft cut into it drew grey points out of its walls' foot, and a body on a low ledge stood on
  the leaning land and slid off it as off a cliff (`steepAt` asks the land within 0.3 m of the feet). Keep the land flat
  three metres behind a drawn face, and leave undrawn what leans into view: a hole in `HOLES` may be round, under a
  plane (`r`, `plane()`; `world/sinkhole.js`, Session 3559).
- A varying that runs 0 to 1 over a mesh is a hair outside that at a triangle's edge once antialiasing is on, on a real card
  and never on software GL: `pow(1.0 - v, k)` is then not a number, and the bloom makes one such pixel a black box with a
  white glow (his note, 26 Dec 2026; Session 3651). Write `pow(max(1.0 - v, 0.0), k)`, and hold what goes under a root the
  same way. The picture's last pass now fills such a pixel in, so a fault of this kind shows as nothing or as a speck.
- A material's own uniform must not bear a name every material has (`TWICE`, `render/shared.js`; Session 4029): the thing in the ice was drawn by nobody, live, for an hour, with every suite green, because a shader that will not compile throws nothing and no suite drew it. `links` names one now.
