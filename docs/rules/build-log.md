# The build log: what was built, round by round
**A record, searched and never read through** (`grep -n -o ".\{0,160\}<word>.\{0,240\}" docs/rules/build-log.md`: its lines are long). These are the paragraphs CLAUDE.md held until Session 4112, word for
word: how the game was restarted, then each round of 22 to 29 Dec 2026 with its files. The rules in them are gathered at the head of `places.md`, `fights.md`, `people.md`, `play.md`
and `checks.md`; where a head and this record differ, say so in your devlog and mend the head. **Nothing is added here**: a round's list is its closing session's devlog entry.

# The Old Gates — working conventions

A browser action RPG in third person: so far one hand-built valley, Ashenmoor in it, and the old gate at its head.
`index.html` loads three.js and the game's ES modules in `src/`; there is no bundler and no build step.
Michael designs and playtests; Claude implements. This file is what Claude reads first in every session.

## The fresh start (Michael, 6–7 Dec 2026)
The game was restarted from scratch. Michael, 6 Dec: "I feel as though we are bogged down by what the game used to be, rather
than what it could be. Some of the prior stipulations may be holding us back." After playing the rebuilt slice, 7 Dec: "This is
already MILES better. How can we pivot to this instead?" Session 3150 made it the game.
- **The old game is the tag `legacy-final`** (Sessions 1–3149, build s2449): 46 script files sharing one global scope in `js/`,
  the generated continent, 700 suites. Nothing here shares code with it. `git checkout legacy-final` and a double-click on its
  `index.html` still plays it. No work is done for it.
- **What carried over:** the brief (`docs/design_brief.md`), the canon (`docs/lore_canon.md`), the quest writing
  (`docs/quest_writing.md`), the concept art (`docs/art/`), the co-op rules (below), the two-row save, skills raised by use,
  and how work lands (the pipeline, the devlog, decisions).
- **What did not:** opening by double-click (modules need a server; GitHub Pages is one), the one global scope and its
  load-order rules, the two renderers, the generated continent and what stood on it, and old saves.
- **The good of the old game comes back, smaller** (Michael, 7 Dec 2026: "I want to make sure we don't lose the good of what
  we had before", and of the old world, "I think we could probably scale it down, and go quality over quantity").
  `docs/backlog.md` is the plan: what returns and at which stage (its section 4), the world as a handful of hand-built
  regions and the bar each must meet (section 3), the stages (section 5). His choices about how the game plays are designs
  of record again where that file names them; what it lists as left behind stays out unless he says otherwise.
- **The old game's documents are history, not specifications:** `docs/backlog-old-game.md`, `docs/design/` (the 2.0 scope, the
  visual foundation, the build sheets), `docs/qa/`, `docs/look/`, `docs/prototypes/`, `docs/critic.md`, `docs/critic/`,
  `docs/proposals.md`, `docs/ops/prompts/`, the devlog before 3150 and the code-specific answers in `docs/decisions.md`.
  A design page is a starting point for its rule when the backlog cites it, never for its numbers or its file names. Build
  nothing only because one of them says so. One page in `docs/design/` is this game's own: `three-ways-to-fight.md`
  (Session 3167; his A on its three calls, 8 Dec), the grammar that backlog 1.5 to 1.7 are built from.
- **The team is three routines** (his C6 A, 8 Dec 2026): a places builder, a systems builder and a critic, each on a prompt he
  read first. `docs/team/` holds the prompts and says whether each is switched on yet. The other seven of the old game stay
  off, and none is ever switched on with its old prompt. The Studio Floor's pace and Deep Work switches for The Old Gates
  still hold the old team's schedules and would do exactly that: leave them until its sync is changed.
- **Michael's calls on the plan** are in `docs/backlog.md` section 7, answered and open, and in `docs/decisions.md` in his
  words. In short (7 Dec 2026): about eight regions on three small islands; third person only; a sea free to sail with a ship
  of your own for a home; companions; magic as a way to play on its own, with a staff or a wand; enchantments that run down
  and are fed by embers; nothing a player casts draws on health; no routine until the backlog's stage 0 is in.

- **Places and fights built in the night of 22 to 23 Dec 2026** (Sessions 3381 to 3413, local helper sessions; backlog 1.14
  and 1.11 list them with their jump-ins). Each is a module of its own that `build.js` or a region's `build` calls. The
  vale: `world/shrine.js` (the hilltop shrine), `farmstead.js` (the burnt farm, its outlaws), `wreck.js`, `aqueduct.js`
  (three gaps, one for each power), `harbour.js` (the rock off the jetty, the mast-top, what the hamlet holds),
  `barrow.js`, `hollow.js` (the boars' cave), `cryptclimb.js` (the crypt hill's climb); and since, `hermitage.js` (the walled herb garden in the glen behind the crypt hill; Session 3417) and `mill.js` (the old windmill over the walled pasture south-west of the village; Session 3440). The Deepwood: the broad water and
  the cave behind the scarp falls (`world/deepwood.js`; `DIVE` is the pool's depth), `stones.js` (stepping stones that
  sink), `droichead.js` (the bridge), `climb.js` (the climb to the shelf), `lookout.js` (the hunters' lookout in the
  trees), `woodcamps.js` (`CAMPS`, and the Deepwood's `PACKS`). `world/updraft.js` is the sea stack and the crag that
  rising air leads to, and `fx/updraft.js` how a column of it is drawn. `world/under.js` (`under`, `underAt`) is where the
  world is heard as under rock: a cave registers its volume there and `core/audio.js` fades the open air for its bed and
  echo; `fallshint.js` is the glint that gives the falls' cave away. `game/loot.js` (`fillChest`, `gradeOf`) fills a chest
  from its own id, tier and `reach` (0 to 3; a lock adds one) and nothing else, so a new chest never moves an old one's
  loot; the crypt's three and the ruin's strongbox are filled by hand. Eight fights stand on their jump-ins only, in no
  region's table until Michael says where each lives: `actors/bear.js`, `stalker.js`, `sentinel.js`, `troll.js`,
  `duelist.js`, `gargoyle.js` (the first flyer), `mimic.js`, `ember.js` (fire left on the ground). A kind's row in
  `KINDS` hands its fight to its module (`think` for the newest four; `beast`, `mind`, `fights` for the others): a ninth
  uses `think`.
- **Built by day, 23 Dec 2026** (Sessions 3420 to 3437, a second swarm of helper sessions on `docs/team/helpers.md`, the
  brief a helper follows; backlog 1.11, 1.14, 4.4 and 4.6 list them with their jump-ins). `actors/taken.js` (`take`,
  `hold`, `TAKEN`) is one who has been taken off their feet: held, pinned, thrown, lying, rising; the bear's pounce and
  the troll's slam and throw are built on it, and a third grab uses it. `world/wild.js` (`Wild`, `BEARS`, `HUNT`,
  `wildRows`) puts the bear in the vale's far woods and the stalker in the Deepwood by night, each read off the day and
  the hour. The Duelist is a kind met at twelve places (`DUELS`), one a day (`S.w.dead`, `duel:<place>:<day>`).
  `game/mimics.js` (`HAUNTS`, `mimicsIn`) puts a mimic at one or two of its suspect places by the world's seed,
  `S.w.seed`, rolled by a new game; an old save is world 0. `TROPHY` (`game/loot.js`) is what each unique creature
  leaves every time; its things carry a `use` nothing reads yet. `world/oldroad.js` is the old road over the bay and
  its milestone, which gives the glide through `learn(k)` (`game/state.js`; `S.c.glide`). `world/valecave.js` is the
  cave behind the vale's falls, `world/lair.js` the troll's, `world/gate2.js` and `gate2ruin.js` the Deepwood's lesser
  gate. `world/greatwood.js` and `render/greattree.js` are the Deepwood's great trees: they keep off every Deepwood
  jump-in (read from `JUMPS` through `standings`), every row of the region's `foes`, its packs' rounds, the road and
  the water by themselves, and a chest within 5 m of one fails the `jumps` suite. `actors/varek.js` is Varek (`buildVarek({ pose })`;
  made again in Session 3995, with `varek-skin.js`, `-robe.js` and `-cloth.js`), and `game/feast.js` the two drafts of his
  first talk as scenes, reading `docs/story/talk/` through `story/draft.js`: drafts, not the story.
  `tools/solid.mjs` (`node tools/solid.mjs <thing>`) walks and swims at a built thing from every side and counts where
  one passes through it or stands on air; `Zone.prism` (`world/collide.js`) is a solid with a polygon for its plan.
- The six schools' powers are **prototypes behind the `?jump=schools` links and nowhere else** (Sessions 3601 and 3602): `S.c.schools`
  sets `G.schools`, and without it every hook in the player, the combat, the bars and the shots does nothing. `game/schools.js`
  holds the rules (what a lit weapon does, the ways of moving in `ways` and `ownWay`, the big acts, what a foe is under in `f.sch`),
  `game/stoneway.js` stone's, `game/schoolfield.js` the practice field and its panel; `fx/schoolfx.js` draws them from the pools in
  `fx/schoolbits.js`, with `fx/stonefx.js` (rock on the arms, the slab, boulders) and `fx/doubles.js` (shadow's); `actors/skating.js`
  is the stride on ice and `core/schoolsounds.js` the sounds. A body carried by anything must be let go when that thing ends or is replaced.
- **Built in the night of 23 to 24 Dec 2026** (Sessions 3441 to 3466, a third round of helper sessions; Session 3460's
  entry tells it). `world/oldgate.js` is the Old Gate's hall, a gate of wind: the way goes down great stairs to the
  floor and up to a viaduct and a hung bridge; a flight is a slope to walk with a block of stone drawn for each tread,
  and `GATE_FOES` are the ones off the way. `render/gloom.js` (`gloomVolume`) makes a place under rock dark by the
  place, so whoever stands in it is dark too: a cave registers its volume, and never paints its rock darker instead.
  `fx/hush.js` (and `Post.hush`) is the world gone dark and grey but for two lit places, for a scene; `story/page.js`
  draws a page of Varek's list. `game/rest.js` is a rest as a place you are in (seated or abed, the view brought
  round, travel, passing time) and `ui/restmenu.js` its leaf; its rows are `G.restOptions`
  (`{ id, label, order, when, open, rest }`; a later row with the same id replaces; the contract is the comment at
  the file's head), and what a rest does (heal, fill the flask, bring the enemies back, save) is `restNow()` in `play.js`, which the place calls as it begins. `game/attrs.js` and
  `ui/levelup.js` are the level: `S.c.points` placed in `S.c.attrs` (five of them), applied in `recalc` beside a
  skill's factor; `S.c.pending` is gone. `game/brew.js` and `ui/potions.js` are what the flask's drinks do besides
  heal (`S.c.brew` and `S.c.brewed` are lists; Alchemy, a skill, sets how many effects a flask takes).
  `actors/spider.js`, `spider-body.js`, `world/nests.js`, `world/trunks.js` (`trunkAt`), `game/venom.js` and
  `actors/bound.js` (`Wrap`: one bound in a web, rigid, the wrap built on the body) are the Deepwood's spiders;
  `actors/goat.js` the old road's goats. `game/war.js` chooses which of five battle pieces a fight is given,
  `core/battle.js` plays it and `core/orchestra.js` is its instruments, recorded notes (`sounds/orchestra/`, with
  their credit) over ones worked out in code; `core/battle-scores.js` holds the pieces, `index.html?music`
  (`src/musicpage.js`) plays every piece in the game, and `tools/music.mjs` and `tools/orchestra.py` made them.
- **Built in the night of 24 Dec 2026** (Sessions 3472 to 3503, a fourth round of helper sessions; Session 3479's entry
  tells it and lists each with its jump-in). The Deepwood's places: `world/hearthwick.js` (the road town; `STALLS`,
  `BEDS`) and `hearthwick-folk.js` (its seven townsfolk, who nod and have no lines), `thorngate.js`, `portegrise.js`,
  `circle.js` (the Standing Stones, `CIRCLE`), `greywatch.js` (the outlaws' fort) and `paddock.js`; each is called from
  the foot of `world/deepwood.js` and tells the land of its level ground there. `world/mapmarks.js`
  (`mapMark(region, name, x, z, kind)`) is how a place puts itself on its region's map, one line in its own module, and
  `ui/mapink.js` draws any region's map from its definition; the book turns between the maps of regions visited.
  `render/wildlife.js` and `core/lifesounds.js` are a region's deer, herons, owls and the rest from its `life` table
  (`world/woodlife.js`), drawn and heard and never hunted, solid or saved. `actors/horse.js` (`Horses.add`, `COATS`) is
  a horse as a body: not a foe, not ridden, nothing saved. `core/wood.js`, `wood-scores.js` and `game/woodmusic.js` are
  the Deepwood's three pieces of music, chosen by where you stand. `world/wayshrines.js` is the wayshrines of both
  regions and `world/beds.js` (`BEDS`, one row a town) the towns' beds: each a rest point through `addPoint`
  (`game/rest.js`), and travel is between the ones found in one region. `world/cavedark.js` gives each cave its dark
  through `render/gloom.js`. In the Old Gate: `world/gatewind.js`, `fx/gatewind.js` and `core/gale.js` (the hall's
  wind: heard, seen as dust, and rising air for a glider) and `world/gatecarving.js` (its tracery and carved bands).
  `actors/clearing.js` (`clearBlow`) is the blow that throws down one who stands in an enemy's face and only swings:
  the bear, the stalker and the mimic have one. `actors/spider-sounds.js` is the spiders heard. `world/herbs.js`
  (`PATCHES`) is the three herbs as plants and where they grow; the Stamina Tonic is gone and Yarrow, picked, is in its
  place. `world/redmouth.js` is the hamlet's name, its five people as bodies and its one rope, given to the lift or to
  the big boat for good (`S.w` remembers which). A save keeps the height you stood at (`S.w.y`), so one made on a
  bridge or a ledge loads there. Every leaf of a rest can be left by a click. `tools/solid.mjs --table` is the audit of
  what is solid against what is drawn, one line a place.
- **Built on 24 Dec 2026, a fifth round** (Sessions 3509 to 3529 but 3525, helper sessions again; Session 3508's entry
  tells it and lists each with its jump-ins). `world/shelter.js` (`shelter`, `shelterAt`, `roofOver`) is where it does
  not rain: a roofed place is a volume, and `world/shelter-places.js` gives it the roofs of both regions; a place with a
  roof you can stand under adds its row there, and `core/roofrain.js` is the rain heard on it. `world/glow.js`
  (`glowMaterial`, `glowMesher`) is what glows with a gate's own magic: white in the Wind gate. In that hall the haze
  is one fog (`LIT.hall`, `world/oldgate.js`), never cones or sheets of lit air, and `world/gatesecret.js` is its
  hidden place. `actors/band.js` is enemies who answer for each other: a row of a region's `foes` with `band: '<name>'`
  is of a band that is roused together (Greywatch), and `gangs` makes a band with no horn of any that stand within
  16 m of each other, so that touching one brings its group; no two on one mark begin a blow within `TURN`
  (`actors/foes.js`, 0.7 s). Never grouped: the unique fights, what runs, the crypt's three, spiders.
  `actors/chief.js` is Greywatch's Outlaw Chief, who calls two men. `actors/crown.js` is the Crown's soldiers as a
  side that fights, a fighting body stood in for a post's nodding one when there is something to fight, and
  `world/patrol.js` the two who walk each region's road (`G.patrolOff` stills them for a check). `game/ride.js`,
  `core/ridesounds.js` and `world/ridecourse.js` are riding, on its two test links only (the world's flag `ride`):
  nothing about a horse is saved. Travel from a rest reaches the rest points found in any region, and a found one is
  on its map. `world/hearthwick-ground.js` is Hearthwick's footing (terraces, quays, the street kept), `game/townmusic.js`
  and `core/town-scores.js` its music, `world/woodden.js` the Deepwood's wolves' den, `actors/deer.js` and
  `render/fowl.js` the wood's animals redrawn. `game/liftjob.js` (`job`, `PAY`) is the lift's rope as a job: asked for
  by the goatherd, carried up the old road, tied at the top, paid for in the hamlet. `docs/regions/ironhaven.md` is
  Ironhaven on paper, with its pieces in the order they are to be built: nothing of it is built until he has answered
  its five questions.
- **Ironhaven, and the sixth round** (Session 3530 on, begun 24 Dec 2026). The third region is `world/ironhaven.js`
  (`PLAN`, `H`, `cityY`, `streetY`: every measured number the city is built to; `tideAt(hour)`: its lake rises and falls
  2.4 m twice a day). The city is ten **pieces**, each a module of its own, `world/ironhaven-<piece>.js`, that hands over
  one row: `{ id, order, replaces, build(g, zone), jumps(kit) }`. `ironhaven-parts.js` lists them and no piece edits it, nor
  `ironhaven.js`, `game/jumps.js` or another piece; `replaces` names the grey stand-ins a piece has built for real. A
  piece's jump-ins are the rows its `jumps(kit)` returns, each id beginning `ironhaven-`. Its houses come from the house kit
  (`ironhaven-kit.js`, whose head is its contract: `layDistrict`, `D.add`, `watch`): the kit is frozen, a district calls
  it. A street is painted into the land in `paint` of `ironhaven.js` from the line its piece reports; `bareStreets` is the
  stop-gap until then. A great building there is a shell: solid, lit at night, its doors shut. The road from the Deepwood
  into it stays shut until he opens it. `actors/figure.js` (`buildFigure`, `LEVELS` A, B, C and far) is the more realistic
  person, on the same bones as `rig.js`, and `actors/people.js` (`person`) the one place that says who wears it: everybody,
  since Session 3674.
- **Built on 25 Dec 2026, a seventh round** (Sessions 3561 to 3577, helper sessions; Session 3580's entry tells it and
  lists each with its jump-ins). Ironhaven is lived in. **A room behind a door** is one zone and one file,
  `world/ironhaven-rooms-<what>.js`, listed in `ironhaven-rooms.js` (its head is the rule: an import and a line of `ROWS`,
  each in alphabetical order), and is built the first time it is entered; nothing shared may import a room, or the modules
  load in a circle and the game does not start. Ten are in: the inn, the smithy, the Keep's hall, the library, the
  chapel, the Herald's Office, War Supplies, the barracks and two houses. `render/lamplight.js` is a town's lamps, fires
  and lit windows as light that falls on things: one table in one texture that every world material asks
  (`ironhaven-lamps.js` fills it; a fire with `baked` is left out of the three real lights). `ironhaven-folk*.js` is the
  townsfolk, seventy and more by the hour (`G.ironfolk.on = false` puts them away for a check), and `ironhaven-guards.js`
  the watch, standing and walking (`addRound` and `Patrol.posts` in `world/patrol.js`). `ironhaven-alive*.js` and
  `core/ironsounds.js` are what moves and is heard there; `game/ironmusic.js` and `core/iron-scores.js` its music;
  `ironhaven-farms*.js` the hamlets outside the walls and `ironhaven-heath*.js` the country round them. A piece's row may
  hand over `foes`, `packs`, `life` and `paint` as well as `build` and `jumps`. `world/valefour.js` is what lives in the
  vale's ring fort, whale, sinkhole and old oak. In `actors/clearing.js`, `PRESSED` is the rule that beats one who only
  clicks, whatever is in the hand (Session 3596): a kind has it by the numbers of its `PARKED` or its row's `parked`, and it
  is off while the enemy has just missed. The Warden has it too since Session 3613 (his A on #3105).
- **Built on 25 Dec 2026, an eighth round** (Sessions 3578 to 3600, helper sessions; Session 3597's entry tells it and
  lists each with its jump-ins). **What the player owns:** `game/horses.js` (the three horses for sale at Hearthwick, and
  where yours stands: `S.w.horse`), `game/lodging.js` (a rented room and its chest: `S.w.rents`, `S.w.stores`, by the room's
  id, a row of `LET`; Ironhaven's is `world/ironhaven-rooms-loft*.js`, the two at Ashenmoor's and Hearthwick's inns `world/lodgings.js`) and `actors/gear.js` (the iron and steel step of each kind of
  weapon, shield and armour; a better staff or wand never does more damage, it has a `casts` row: `wide`, `far`, `cost`
  or `gather`). **How hard it is:** `game/challenge.js` (`S.w.challenge`, five steps, damage only: `harmFrom` in `strike`; harm
  that does not go through `strike` asks `yours()` or `theirs()` itself). **Time:** `game/calendar.js` (`dateOf(day)`: every date shown asks it), `game/journal.js` and
  `ui/journal.js` (the book's four chapters), `world/market.js` (Ashenmoor's market, one day in seven),
  `actors/folk-day.js` (`DAYS`: the ten named people by the hour) and `world/shutters.js`: a check that wants one of them
  at their own place sets an hour between eight and six. `core/idle.js` runs work cut into pieces in the time a frame
  leaves over, and nothing may depend on its being done; each region's land is kept once made. `index.html` lists the
  modules for the browser to fetch at once: whoever closes a round runs `node tools/preload.mjs`. **People and animals:**
  `ironhaven-roomfolk*.js` (who is in Ironhaven's rooms, by the hour), `actors/farmstock.js` and `world/livestock.js`
  (sheep, hens, cattle). **Two fights on test links only:** `actors/ice.js` and `actors/colossus.js`, the giant one climbs.
  An enemy too big or too strange for the ordinary tests of a blow answers for itself: `swept`, `within`, `shove`, `eye`
  and `aimAt` on the enemy, asked for in `combat.js`, `shots.js` and `main.js`. `world/chapelkeep.js` is who holds the
  chapel in the wood. The Furnace House and the Lake Gate are rooms like the ten before them.
- **Built on 25 and 26 Dec 2026, rounds nine and ten** (Sessions 3596 to 3632, helper sessions; Sessions 3606 and 3632 tell
  them and list each with its jump-ins). **The new people:** `actors/figure.js` is the body and head, `figure-wear.js` what it
  wears (by the keys `rig.js` and `gear.js` read), `figure-piece.js` a worn thing off the body, `gaze.js` what a person looks
  at (eyes, lids, brows, a turn of the head; a sound that turns heads is a row of its `LOUD`), ticked by `People.faces(dt)`.
  `EVERYONE` in `actors/people.js` puts them on everybody, on since his yes of 26 Dec 2026 (Session 3674); `?people=off` on a
  link shows the old bodies for that page. Whoever is never changed is there too (the undead, the Warden, Varek, the wraith),
  and the old build in `rig.js` stays for them. **Things:** `actors/things.js` (`THINGS`, one row an item) is what every item
  looks like by itself; an item with no row fails `smoke` by name. `ui/figure.js` draws it large, `ui/thumbs.js` small in a list.
  **Voices:** `core/chatter.js` turns who is there into a room's sound (its head has the rule of how loud), `game/voices.js`
  says who is talking; a new room needs nothing but its people, and its manner in `PLACE` if it is not like the rest.
  **Two dungeons begun**, each one zone made of pieces, with its plan and the numbers its pieces share in
  `docs/regions/ironhaven-dungeons.md`: the Crypt of Embers (`world/embers.js`, whose head is the contract; its list
  `embers-pieces.js`; `game/embers.js` its rule: the dead rise again until the room's hearth burns, and a hearth can be put
  out) and the Vault of the Tide (`world/ironhaven-rooms-vault.js` and `ironhaven-vault-*.js`; the contract is the head of
  `ironhaven-vault-parts.js`; a zone's `tide` is water that moves and carries a body). No further piece of either until he has
  played its first. **The dead** have bodies of their own, `actors/dead.js` (Session 3636): three families by place (the gates' soldiers,
  the graves', the burnt), four of each. A row's own `family` (`'gate'`, `'grave'`, `'burnt'`) says which, or else how its id
  begins (`deadOf`), and one with neither is a gate's soldier: a new place of graves writes it on its rows.
  **Diving** is a test on its links only (`game/diving.js`; the world's flag `dive`): without it no body
  goes under, and nothing is saved there. A prompt is given only for what stands on your own floor (Session 3620).
- **Built by day, 26 Dec 2026, an eleventh round** (Sessions 3636 to 3680, helper sessions; each entry lists its jump-ins).
  **Worn and held:** `actors/cloaks.js` (a cloak is a slot of its own, ten of them; save step 9; the glide needs none) and
  `actors/arms.js` (who holds what: only the look, never the blow). **The dead:** `actors/deadways.js` (a shield soldier, and
  one that rises once), `core/deadsounds.js`. **Faces:** `actors/mood.js` (`MOODS`), `mood-wire.js` (`feel`: the moments of the
  game they are hung on) and `game/talkmood.js` (a face for a line; no line is in it); in a talk with the new people the camera is
  on the one who speaks. **Feet:** `render/feet.js`, the dark under a foot. **A horse goes the way you push**, as on foot
  (`Mount.ridden`, `game/ride.js`), and `game/makeway.js` moves people out of its way: nothing steers it but the player. A
  glider with no way asked for floats straight down (`hover`, `actors/player.js`), so a check that glides must hold a
  direction. **The Crypt of Embers** is whole but for its last rooms (`world/embers-chimney.js`, `-deep`, `-ring`, `-light`,
  `-mouth`, `-way`), and **the Vault of the Tide** is whole: `world/ironhaven-vault-way.js` (the stair down), `-giant`, `-solid`,
  `-pillarhall`, `-well`, `-gallery`, `-deep`, `-basin`, `-hunter` (the creature, in the water and out of it) and `-home`, its music
  in `core/vault-scores.js`. `game/chase.js` and `chase-route.js` are a chase over Ironhaven's roofs, on its test link only.
  `world/roundtower.js`, `theatre.js` and `towerstage.js` are the vale's round tower, its old theatre and who is at them.
  `G.bot`'s fourth argument is a seed. **The Wind gate's own guard**, wisps and sleeping gargoyles (`world/gatekeepers.js`),
  is on its test links only (the world's flag, read by `keepers()`). In Ironhaven a body stands on the paving as it is drawn
  (`world/ironhaven-footing.js`, read once as the city is built; the rooms' stairs by `ironhaven-treads.js`): lay paving and it is found.
  A **Healing Draught** is a pickup that refills one drink where it lies, never carried, sold or in a chest (`refill`,
  `game/state.js`; `REFILL`, `actors/foes.js`). A new face's jaw is `deep` (`figure.js`), and a mouth has seven bones: move them
  through `MOODS`, never one by one. **A start builds only the region its link
  opens in** (Session 3669): the vale is raised when somebody first goes there (`raiseVale`; `G.built` is null until then), and
  Ironhaven's files come after the first frame (`world/far.js`, whose head is the rule): nothing outside Ironhaven may
  `import … from` one of its pieces, rooms or dungeons, or `start` goes red and names the file. `tools/start.mjs` measures a start;
  `&far=late` tries it in a script as a player gets it. **The Sky Leviathan** (`actors/leviathan.js`), the Wind gate's boss, is on its links only.
- **The rest of 26 Dec 2026** (Sessions 3673 to 3690, the same helpers; each entry lists its jump-ins). **The view is the hand's**
  (Session 3684; his note: "somewhat annoying"): nothing but a lock-on, a glider's turn, the saddle or a creature that has hold of you may
  turn, tilt or raise it. In a tight place the body is drawn through, never the camera moved. **Weapons hang:** `actors/scabbard.js` is what each is
  carried in, cut to its blade and worn whether it is out or not, and `actors/hang.js` its sway; both are the look only, and what
  a blow does is read from the weapon at rest. **Hot ground:** `world/hotground.js`; whatever is drawn glowing says so as it is drawn (`coals`,
  `hotBed`, `Hot.lay`) and burns with nothing more to write; the first touch is free, and it never kills. The ribs of the Old Gate's
  hall are solid as drawn, and a gargoyle's body is kept out of what is solid (`standOff`). **On test links only:** a power chosen for each action
  (`game/mixed.js`; `way(action)` in `game/schools.js` says which school an action answers to), a wisp for each of the other five gates
  (`actors/gate-wisps.js`; a foe's row may carry `own`, a kind in no table), the Faolchú (`actors/faolchu*.js`, the flag `faolchu`) and Ashenmoor
  burned (`world/burned.js`, the flag `burned`: the village's own meshes cut down, put by and brought back whole). On paper: `docs/regions/gilded-coast.md`
  and `docs/regions/the-sea.md`, whose questions are his to answer before any of either is built.
- **The Gilded Coast, and the twelfth round** (Sessions 3697 to 3758, 27 Dec 2026, helper sessions; Session 3756's entry tells it and lists
  the jump-ins). The fourth region, `'coast'`, its capital Coeur de Vie: `world/coast.js` (the land), `coast-plan.js` (`cityY`, `STREETS`:
  every measured number), `coast-grey.js` (the grey stand-ins a piece replaces). It is made of **pieces**, one row each, as Ironhaven is:
  `world/coast-<piece>.js`, listed in `coast-parts.js`, **whose head is the contract** (every field a row may have; `land`, `water`, `paint`, `tick`,
  `rooms`, `views`); a piece edits its own files and nothing else, its jump-ins begin `coast-`, and nothing outside may import one
  (`world/far.js`). Its rooms are `coast-rooms-*.js`, its people `coast-folk*.js` and `coast-roomfolk*.js`, the guard `coast-guards*.js`. The map of who has which ground, and what each must measure, is `docs/regions/gilded-coast-pieces.md`. The kits are
  frozen: houses by `lay` (`coast-kit.js`), paving by `pave` (Session 3718: one paving for the whole city, stood on as it is drawn).
  `CoastAir` (`G.CoastAir`, `coast-sounds.js`) is what is heard and played there, `core/coast-scores.js` its four pieces. Its own light and clouds are `fair`
  on the region (`coast-skyline.js`, read by `render/sky.js`; Session 3758): a region without one has the sky it always had. A tree's crown made by `crownGeo` sways by its
  height over its mesh's own origin: a crown on a terrace is a mesh of its own at that terrace's height, or it walks out of its bed (3732).
  A chest's row may give `y`, the floor it stands on, where there is a dome or a bridge over it (`addChest`, `game/play.js`), and it needs
  1.5 m of clear floor before it (`jumps`). A ship one can stand on is `world/deck.js` (Session 3698): the deck carries a body by its own frame,
  and a jump-in on one names where she will have carried you when the check looks (3726).
- **The first act is one road** (Sessions 3700 and 3710): `game/act-one.js` from waking in the crypt to Aldwyn, and the `act` suite walks it with
  a death in each dungeon. New Game begins it (his A, 28 Dec 2026; Session 3898); a world begun before that has no flag `act`, keeps the older road, and finds the road into Ironhaven shut. `actors/figure-child.js` is a child's own head and
  build. The Sky Leviathan finds its way through the whole hall (the foot of `leviathan.js`). **The rule of the gates** (his yes, 27 Dec 2026): a great
  gate gives the use of its element, and each move of it is earned at a place of its own; the wind's is done before the water's.
- **Rules the Coast taught.** A room's id has its town in it where a region has two (`coast-port-inn`, Session 3746): two pieces each called a room `coast-inn`,
  each green alone, and main was red. `links` opens every jump-in and fails one that drops the player to their hurt; `jumps` tries what is in them. Two floors laid edge to edge
  hold a body on the line between them (`SEAM`, `world/collide.js`; Session 3751). A crowd's people wear a middle body beyond a few metres
  (`rig.detail`, `actors/people.js`; Session 3736). What grows round the eye is drawn in tiles, only where something grows and somebody looks
  (`render/tiles.js`; Session 3753), in every region. The kit's door steps are solid from the side (Session 3748), and the crowd's ways are bent
  round them as they are worked out (Session 3757): lay houses and nobody need be told. What is dangerous there is `coast-danger*.js` (Session 3755).
- **The thirteenth round: four who had built none of it** (Sessions 3759 to 3773, 27 Dec 2026; Session 3773's entry tells it). Each walked one region, and one the
  first act, as a stranger would, and mended what was wrong. A link of the first act may say `lives` (`game/actjumps.js`; Session 3761): it goes on from its own save, a
  death wakes you where you rested, and `&fresh=1` begins it again. `G.act.row()` is what the tracker says when no quest does. Coming in at a door you are
  brought far enough in to be seen whole (`comeIn`, `world/roomkit.js`; a row with `climb` up its stair; Sessions 3763 and 3770): a new room needs nothing written.
  Smoke is one ribbon to a fire, all in one draw (`fx/smoke.js`; a row of `G.fx.smokes`; Session 3767). Boulders keep off ground steeper than 0.95 in every region
  (`render/flora.js`). Ironhaven's crowd and the Coast's are one engine, `ironhaven-folk-crowd.js`; the people who fill Ironhaven's streets are
  `ironhaven-folk-more.js` (Session 3768). A mesh's corner is added with `M.corner(x, y, z, nx, ny, nz, r, g, b)`: reaching into `M.p`, `n`, `c` or `s` still works
  and is four times slower from then on for that mesher (`world/kit.js`; Session 3759).
- **The fourteenth round** (Sessions 3774 to 3804, 27 Dec 2026, on his notes of that day; Session 3813's entry tells it and lists the jump-ins). **What a start waits for is three
  lists:** the start's own files, what any game needs (`src/game/late-all.js`, reached through `LATE.all`, never by `import … from` in a start's file; Session 3800) and what a region needs
  (`world/far.js`). A module that matters only once a game is on, or on a test link, is one line of `late-all.js`; the `start` suite names the file that breaks this. **Threads:** the vale's
  land and the Coast's are worked out in `world/landworker.js` and `sheet.js` (3774), people's shapes in `actors/bodyworker.js` (3778): a file one of them imports never touches the
  page as it is imported, and a shape file imports only shape files. A piece of the Coast may build in steps (`*build`; 3802). **Every material is drawn from both sides** (`lambert`,
  `render/shared.js`; 3784): one made by hand says `side: THREE.DoubleSide`, or `links` fails and names it; `&sides=one` on a link draws the old way. **Who sells** is a table a town
  (`game/sellers.js`; `sells` on a crowd's row; 3798), and **the way**, told by guards and innkeepers, another (`game/askway.js`, `<town>-ways.js`; 3787). Birds that sit go up by one
  rule (`render/perched.js`; 3795). `tools/wayout.js`, `inside.mjs` and `backs.mjs` find a room one cannot leave, a person standing in something, a face not drawn. The Vault's great gate
  glows by `gatelight` (3788) and gives nothing yet; the crossing by sea is `game/crossing.js` (3789). **The moves are earned** (Session 3809): `earnStone` (`game/earned.js`, whose head is
  how a place uses it) is a stone that gives one, and the page of powers offers what has been earned.
- **The fifteenth round** (Sessions 3805 to 3816, 27 Dec 2026; Session 3823's entry tells it and lists the jump-ins). **The sea has a height:** `Swell.at(x, z)` (`world/swell.js`), and the water's shader does the
  same sum: a line added to one is added to both. A place in the sea holds the sea's middle still about it (`Crossing.pin`) and is modules of its own, as the lighthouse is (`world/lighthouse.js`, `lighthouse-live.js`,
  `fx/beacon.js`). **Four stones give a move each:** `world/harefort.js` with `game/harehunt.js`, `seatown-live.js`, `coast-fountain*.js`, `coast-scarp-ice*.js`. `actors/hare.js` is the giant hare as a mount. **A chain of blows** is
  `actors/wardenchain.js`: each swing a blow by itself, and an opening after the last. In a talk the page gives way and never the face (3806). A pair pushed apart is kept out of ground over its knees (`kept`,
  `main.js`; 3816), and one who falls is held by a raised floor at any frame rate (`drop` in `groundAt`, `world/collide.js`; 3815). A closed cave names its side (`side: THREE.FrontSide`), or small bright gaps open in it (3811).
- **The sixteenth round** (Sessions 3817 to 3847 and 3854, 27 and 28 Dec 2026, on his notes of that night; Session 3847's entry tells it and lists the jump-ins). **An old stone is one design** (`world/oldstone.js`, `oldstones.js`, `fx/awaken.js`): a broken
  piece of its own gate in glowing script, and one moment as it gives, in which the player is held (`p.rapt`: a check that touches one waits for it to end). The drowned spire is gone from Ironhaven's lake: water's stone stands in the drowned town at
  sea. **The sea's places** are pairs, what stands and what moves (`-live`): `world/fogships.js`, `seatown*.js`, `seaice*.js`, `fiverings*.js`, `seaperch*.js`, `seaisle*.js`; a sea cliff is `world/stack.js`, drawn and solid from one table (`sheer`: the
  height over which nobody can stand on its ledges); `world/sea-dead.js` is the drowned rising round one who skates. An outline given to `Zone.prism` bulges everywhere and says no corner twice, or a body goes through (3838). **Two gates answer:** the
  Wind gate's hall is cut in `world/gatecut.js`, `gateornate.js`, `gatepass.js` and wakes in `gateawake.js`; water's opens by itself when its creature dies (`ironhaven-greatgate-wake.js`; nothing is touched). **The four who wait by the stones** are
  `game/sitters*.js`, with `world/hodge.js`, `orla.js` and two rooms of Ironhaven: a check that replaces `G.sitters` breaks every frame after it. **Fights:** the Warden is empty armour (`actors/warden-*.js`), the thing in the ice
  `actors/icebound*.js` with its shadow in `render/icewall.js`, and the crab stands while one is at its legs (3835). An enemy's pain bends its joints within what they allow (`leviathan` suite; 3834). When the merge job hangs, merge all that waits in a
  scratch copy and run the suites there: ten landed together so on the 28th, none red.
- **The seventeenth round** (Sessions 3848 to 3871 but 3854, 28 Dec 2026, on his answers of that night; Session 3871's entry tells it and lists the jump-ins). **An old stone gives** with a hand laid on it (`fx/palm.js`), the view nearer and never
  turned (`Cam.closer`), and a chant (`core/chant.js`; `PICK` is the one that is his). `fx/lightbody.js` is a body of white light, `fx/waterform.js` one of water. **Grades of enemy** (`game/grades.js`, the flag `grades`, `docs/design/enemy-grades.md`)
  are on links until he passes them. **The lock** goes to the next by a flick (`core/flick.js`), and to a part of an enemy that carries `parts` (`actors/lockon.js`, whose head is the contract). **A treasure** found in one place alone is a row of `TREASURE`
  (`game/loot.js`); what it does is in `game/treasures.js`, and its chest is shut again for one who had opened it. **The sea** goes by where the player is, never the ship, and a save keeps where in it (`S.w.sea`, `S.w.aboard`). Its one chart is
  `ui/seachart-ink.js` (`G.openChart()`, `S.w.chart`), and never names what has not been found. `world/ship-below.js` is the rooms in your ship, in her deck's own frame; `Zone.dry` is a place under the water's height that is not water; a line of her hull changed in
  `world/ship.js` is changed in `SHIP_U` (`render/gloom.js`). A harbour with a quay is a row of `BERTHS` (`world/gangway.js`). Other ships are `world/seaships-*.js`, worked out from the day and the hour, with nothing saved; the fog's crews are `world/fogtie.js`.
  **A small thing on a road** is `road({ id, region, at, build })` (`world/roadside.js`), done once and kept as `rs:<id>`. **A face the eye has come up to from behind** is let through by the pixel (`THRU`, `render/shared.js`), never on what is drawn in many copies
  or is named in `WIDE`; `&thru=off` leaves it out. **A new sound** wants a line in `src/soundlist.js` (its set, how loud it is played, a plain name) and a new file of sounds one in `src/soundsall.js`, or `smoke` names it; recipes go in a `…-sounds.js` that
  imports nothing of the world. `node tools/sounds.mjs --only=<name>` measures one, and `?sounds` plays them all to him. `G.sound` is null for the first moment of a start: use `say`.
- **The eighteenth round** (Sessions 3872 to 3882, 28 Dec 2026: mends, and no new place; Session 3882's entry tells it). **A stop in the middle of play** is a fault: what is made ahead is made in pieces of a few milliseconds with `yield`, which changes
  nothing that is made, and that is proved by hashing what stands before and after (3873). A beast's shape is kept and shared (`keptShape`, `actors/builder.js`): never write to one. `budget` counts without filling a picture in (`unfilled`, `src/perf.js`). **What a dark hides is made while one is coming**
  (3880): a neighbour region from 420 m before its way (`nearing`, `world/regions.js`; what it wants made besides land and buildings is a generator in `COMING`, `core/idle.js`), a room from 45 m before its door (`G.atDoors`, `world/roomkit.js`). So a room's `build` is a
  generator with a `yield` wherever a pause does no harm, and hands its slow last work (light on corners, a painted picture) to `whenBuilt` (`world/roomwork.js`, whose head is the rule); one written as a plain function still works, and is dark at its door. (Ironhaven's too since 3886.)
  **The eye** with rock at your back comes in toward you and is never lifted on to the rock (`EYE`, `Cam.update`; 3872). A small map has a room's own floor from `G.floors`. **The sea:** `world/sealamps.js` (light on the nearest ship's crew), `seafar.js` (things far
  off on the long legs, drawn only), `seaice-way.js`; a ship steered in ties up by `Gangway.tie`; no two traders in sight at once (`leaving`, `seaships-course.js`; 3874). The crypt's hints keep the order of `docs/story/the-crypt.md`: *Lock on* while it walks to you, then the
  blow, sooner for what shoots (`reach`, `game/tutor.js`). Hearthwick's lines are drafts (`docs/story/the-deepwood-lines.md`, his to approve: #3444).
- **The nineteenth round** (Sessions 3884 to 3887, 28 Dec 2026: mends again; Session 3887's entry tells it). **Every region is made ahead now** (3886): `lumps` is gone, a piece of Ironhaven may build in steps as the Coast's do (`*build`; never a
  `yield` between two lines that share a module's scratch vectors, and it must come out the same when run straight through), and the vale is `valeSteps` (`world/build.js`; a new place there is one line that begins `yield;`). `G.built`, `G.hall`, `G.crypt` and the people are set only
  when the whole vale stands. **Grass in a city** (3887): a region with `paved` has its floors read from what is drawn (`world/laid.js`), so lay paving and no grass comes through it; nothing is listed. A slab on bent land goes through `drape` (`world/drape.js`; 3885), or the earth
  stands through it. `node tools/poke.mjs <region>` counts ground and grass through floors and walls, gaps under a foot and faces that flicker: run it when a place is built. **One who shoots** (3884): `lockReach` (`actors/player.js`), `farLock` on an enemy
  that flies off, and a blow that armour turns by 0.7 or more shows grey (`WASTED`, `game/combat.js`). `G.bot` fights with a blade's habits, so it measures nothing about a bow, a staff or a wand.
  Since 3888 the page of travel makes the region of the row that is lit (`making`, `game/rest.js`; `canRaise(id)` says if a region may be made ahead), and a wall laid in upright strips is one colour (`_wall`, `world/kit.js`): stone meant to
  differ strip by strip must differ by more than a third, or be of wood. Open every link of a card before it is written: one named a jump-in that never was, and `links` cannot see a card.
- **The twentieth round** (Sessions 3896 to 3925, 28 Dec 2026, on his notes of that day; Session 3936's entry tells it and lists the jump-ins). **Aim:** a staff or a wand with no lock goes where the middle of the screen points (`aimPoint`, `shotFrom`, `actors/sightline.js`; 3896), and
  a lock is taken and kept only on what can be seen. `node tools/weakness.mjs` prints what hurts what (3897). **Grades of enemy are in the ordinary game** (3917): `WHERE` by region, `WHO` by kind, `ROWS` by name in `game/grades.js`, a row's own `grade` before them all; from grade 3 each kind answers one who only clicks (`actors/answers.js`). A measure of a fight
  that held an old number of health is brought up by hand. **A thing is rare by one ladder:** `RARITY` and `rarity(id)` (`game/state.js`; 3909), a thing's own `rare` or else its worth, asked by the pack, the shops, the light on the ground and the kind of chest. **How a body climbs** is one call, `st.climb = wayOf({ p, out, y0, step })` (`actors/climb.js`; 3905); a new climb writes no pose.
  **What a power given sounds like** is `elementPiece(school, { at, length })` (`core/elementpiece.js`; 3915), one piece an element from `sounds/stones/`, made by `tools/elementpieces.py` and heard layer by layer at `?stones`; `core/chant.js` is only what is sung until a file has come. `?voices` (3906) sets voices three ways to choose by ear, from `sounds/voices/`; nothing in the game plays
  them, and the plan is `docs/design/voices.md`. **A great gate's ending** is on links until he passes it: the seal (`world/gateseal.js`, `game/sealmoment.js`, `docs/design/the-seal.md`; 3913, 3924; the flag `gate_seal`), whose half minute of held views is the one place the view is not the hand's; and a cast from each gate on F (`CASTS`, `gateGives(school, how)`,
  `game/gatecast.js`, `docs/design/gate-casts.md`; 3912). **Being stopped on a road** is `game/waylay.js` (3899); six more things met by walking are `world/roadside-*.js` (3900). **Hearthwick's choice** is `S.w.wick`, written once by `tellWat` (`game/wick.js`; 3901), and its words are `game/wick-words.js`, held to the draft by a check. **The sea:** diving is open in the whole zone `sea`
  and nowhere else (`world/fogdeep.js`; 3904), and the fog's crews take hold and never strike (`foggrab.js`); a place on the chart is a row of `world/seaplaces.js` with the slip that is shown when it is pointed at (`ui/mapslip.js`; 3907); a berth may move with what it is on (`Gangway.add`, `there`; 3918); the drowned hear a bell (`sea-dead-lure.js`; 3919); a raider's hunt is
  `world/searaid.js`, on its links only (3911). **You are seen through** by how far the eye really is from you (`YOU`, `Cam.through`; 3923): what is yours and new must be reached by `yours` (`render/shared.js`), and `node tools/ownback.mjs` finds where your own back fills the picture. Somebody who should not greet you with a smile has a `bearing` (`actors/mood-wire.js`; 3919). **Other ships** are five hulls by whose they are (`world/seaships-kinds.js`), and a trader steered for stops and sells across a plank (`seaships-helm.js`, whose `STOP` is how; `seaships-trade.js`,
  `game/seatrader.js`; a seller's `gives(item)` is what they pay; 3910). **In the water** every weapon has a blow, on top and under (`game/waterfight.js`, whose head is the rule, `actors/waterblow-pose.js`), and the drowned can be fought (`world/sea-dead-fight.js`; 3920). The Warden's three moves of wind are `actors/wardenwind.js` (`WIND`) and `warden-gust.js` (3921).
  **A book is drawn, never described** (`ui/openbook.js`, `story/register.js`, `hand.js`, `vellum.js`; a new one is `booked(text, kind)`, `written.js`; 3922).
- **The twenty-first round** (Sessions 3927 to 3951 but 3943, 3955, 3956 and 3958, 28 Dec 2026, on his answers of that day; Session 3966's entry tells it and lists the jump-ins). **What a blow costs and does:** `MAGE` (`game/moves.js`; 3927) is what a staff and a wand run on, darts and the ward stamina, held casts and spells magicka; `game/weakness.js` (`FAMILY`, `KIND`, `rowOf`, `share`; 3928) is the one table of which kind of
  blow does more to which enemy, so a new enemy gets a row or is plain, and `node tools/weakness.mjs --part=table` prints it; a shot in the head is `HEAD` there, and a head is the drawn one, off the bone `head` (`game/headshots.js`, an enemy that should have none a row of its `NONE`; 3956). An arrow with no lock goes where the ring points, and straight for `STRAIGHT` metres. `actors/bowled.js` (`bowl`; 3958) knocks an enemy off its feet. **Metals** are `game/metals.js` with `foundAs` in `loot.js`: what is found is held by your level, on paper in `docs/design/metals.md` (3950).
  **The second act** is `game/act-two.js`, `act-two-talk.js` and `world/act-two-people.js`, wired by `wireAct({ two })` (3930), and on to *The One Tag*, which gives you your ship (`game/one-tag.js`, `ship-words.js`, `world/shipfolk.js`, `coast-launch.js`, `ui/shipname.js`; the suite `ship`; 3931). A person far from you is not stepped: one who is wanted elsewhere is set down with `settle()`. **After the fire** Hearthwick is `world/wickafter.js`, a step a visit
  by `after()` of `game/wick.js` (3929, 3948), with `world/dunstan.js` and `world/wickrider.js` (3940). **A great gate's end** is `game/sealmoment.js`, what is kept of it `game/sealgates.js`, and who comes after `game/gatetalk.js` (3932); `G.elsewhere` is set while another zone is drawn from where you stand. The lesser gate's last room is the Warden's, and the fire elemental is at `world/kiln.js` (3934); a foe's row may have `ground: { x, z, ap }`, `name` and `sees`.
  **The great gates' spells** (3933) are rows of `CASTS` (`game/gatecast.js`, whose head is the contract), with `steps` by Arcana; read a number through `stats(id)`, never the row. `gateGives(school, how)` is the one way one is had, and it goes on F by its element's number (`pick`); `SPELLS.slan` and `caor` are for old saves: give neither. `p.spell` is worked out on `'skills'`: a check that
  writes `S.c.spell` by hand emits it, or F does nothing.
  **People and creatures are recordings** (3935): `core/voicelist.js` answers `Sound.play` by who stands at `at`, so a sound a body makes is asked for with that body's own `pos`, never a copy; a new creature's voice is a row of `VOICES` (`core/voicetable.js`), a line of `voiceOf` and of `ASKED`, and its takes in `tools/voiceset.py`. **At sea:** the masters who talk are `game/seamasters.js`, what each town wants `WANT` (`game/wares.js`; 3937); boarding is walked, every step (`world/boarding.js`,
  `deckway.js`; 3938); how quick anybody climbs is `PACES` (`actors/climb.js`), and a rope that is climbed is `world/ropes.js` (3955). An enemy that goes far overhead gives a locked view its tilt by `cam.tiltTo` in its `eye`, and hangs out before the player, never over their head, or no view holds both (3949). A jump-in's `setup` runs
  before its region is loaded: what asks for the land's height goes in `open` (3950).
- **The twenty-second round** (Sessions 3952 to 4048 but 3966, 28 and 29 Dec 2026, on his answers of those days; Session 4048's entry tells it and lists the jump-ins). **The Mark**, the fifth region, on its own links only (4008): `world/mark.js`, `mark-plan.js`, and pieces as the Coast has, `mark-<piece>*.js`, listed in `mark-parts.js`, whose head is the contract; `docs/regions/the-mark-pieces.md` is the order and what each must
  measure. Its houses are `world/mark-kit.js` (4011; the head is the contract, frozen: `begin`, then `D.terrace`, `D.house`, `D.row`, `D.stair`, `D.shape`, and last `yield* D.done()`; `Pen.quad` given one corner twice draws black), its rooms one file and one line of `mark-rooms.js` (4037). A lamp at a door there means one can go in. Adamant is the sixth metal (4015). The giant of its gate is `actors/titan.js`.
  **Where an errand points is one list,** `game/questmarks.js` (3977; its head is the contract): the compass, the maps and the marks in the world (`ui/worldmarks.js`) read it and nothing else. A new quest stage wants a mark in `MARKS` and a row of `WHAT`, or a line in `NONE`, or `smoke` names it. What is to be found is an area, never a point. **The map** goes from the world to a town
  (`ui/atlas.js`; 3976): `ui/plan.js` draws any ground from overhead from what is built there, by the names of its meshes (what moves, glows or is a far copy is named so, or added to `NOT`); `ui/townmap.js` has the towns and the signs, `ui/minimap.js` the small map, which turns with the view (3975), `ui/anchors.js` the anchor over a berth (a check that lifts a ship off a quay calls `Gangway.free()` first).
  **Your ship and her people:** `shipmate(id, { plan })` (`actors/shipmate.js`; 3953) is one who lives aboard, who is aboard is `aboard()` (`game/crew.js`), who is carried a `rider`; a supper leaves `fed()` (`game/state.js`; 3954), applied in `recalc`. She can be hurt, holed, sunk and raised behind the flag `hull` (`world/hull.js`, whose head is the rule; 3973). Raiders who beat you ask (`game/raidyield.js`; 3972), their captain is rolled (`world/raidcaptains.js`; 4001),
  and the raid at the quay is `world/quayraid.js` (3999). `Rope.free(p)` lets a climber go (3986). The drowned who come after you are `world/sea-dead-chase.js`; skating ends when the key is let go, everywhere (3969). **Cold** is `game/coldland.js` (3988): a region that is cold has a row `cold`. (`game/cold.js` is the spell's.) What spilled water reaches is `Spill` (`world/spill.js`; 4006). **An enemy that hides** is asked for with
  `shown(foe)` and `hid(f)` before anything tells of it (3967). `comesApart` (`fx/unmake.js`; 3968) is how a gate's keeper dies; a gate's own part of the ending is its kit, `Sealing.kits[zone]` (3960). Who comes after it is `Stranger.add` (`game/gatetalk.js`), whose `before` names the gates he has met you at; three gates have him (4083). A thing lent is `loan` with a `leash` (`game/harehunt.js`; 3978). Arms are folded by `folded(P)`, a thing held to the breast by `clutched(P)` (3983); a blow lands with the weapon's edge or face (4019, 4034), which is the look only.
  **The eye** comes in along its own line for every height of rock, and `node tools/eyejumps.mjs <zone>` counts where the view turns by itself (3971). One whose footing is a floor is on no slope, whatever the land under it does (4029; `actors/actor.js`). **A line the player must act on says who and what in its own words** (his note, 28 Dec): an *it* that points at the line before is the first thing he does not follow. Voices are a high T at most (his word; 3996).

## Roles
- Michael makes the design calls; Claude flags risks and asks when the design is open.
- The team is three routines, by lane (the branch prefix, "A routine's run"); their prompts are in `docs/team/`. The places
  builder makes the land, buildings, light and bodies (`places`; the backlog's `[places]` and `[bodies]`). The systems builder
  makes the rules, the interface and the suites (`systems`; `[systems]`, `[interface]`, `[QA]`, and `[quests]` only from text
  already written). The critic plays the jump-ins, reports and carries questions (`critic`).
- The writers' room is a fourth lane (`writers`; his word, 17 Dec 2026): five writers who take one question about the story
  a session and bring him one choice (`docs/team/writers.md`). It writes `docs/story/` only, and nothing there is the story
  until he approves it. It meets every day (his word, 21 Dec 2026; three times a week before that), and when he asks.
- A new line of talk is Michael's, or a local session's with him, or one written inside a page of `docs/story/` he has
  approved, which he fixes when he plays (his A, 17 Dec 2026: only the big things come to him). Work that crosses both
  lanes (regions in the code, backlog 4.1) is a local session's, and so is anything he starts in chat.
