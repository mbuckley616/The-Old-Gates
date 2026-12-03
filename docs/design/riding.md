# Riding

*The systems designer, 3 Dec 2026. A proposal for the game half of backlog L3's* Beasts of burden and wagons *(OG-046, OG-077), which two earlier pages left to it: "Mounts: the rider is the only horse; riding is its own proposal" (`the-road-between-towns.md`) and "Mounts on mud: mounts are undesigned" (`ground-that-pushes-back.md`). Nothing here is a spec until `decisions.md` carries a `Michael:` line under it.*

## The problem in Michael's words

Backlog L3, from his review of the concept art: "**Beasts of burden and wagons** (OG-046, OG-077): horse, mule, donkey, ox, camel, reindeer, yak; covered and merchant wagons, the stagecoach, supply carts on the roads." The bodies are done; the backlog's last word on them is "every beast of burden has a body; nothing rides it yet". The brief asks for "fluid movement" and a world that is crossed, not chopped up: "Don't chop the world into twenty-minute pieces."

## Today

The bodies builder has given every beast of OG-046 a body in the game: `buildAnimal('Horse' | 'Pack Mule' | 'Donkey' | 'Camel' | 'Reindeer' | 'Highland Yak' | 'Giant Goat', key, island)`, keyed `burden:<key>`, with the Mark's dun and Aurenne's mules by `COATS`. The coach (`buildCoachLine`, `tickCoaches`, `87-world-quests.js`) runs each road at 13 m/s from 06:00 and 18:00, free, with a held seat (`worldState.coachSeat`). The road's rider (Session 2289) sits astride a horse on the old driver (`rideTick`, `32-people.js`). Coaching inns already have a yard and a stable range (`83-world-generator.js`). You jog at 3.83 m/s and sprint at 4.7 (Athletics takes the run to 4.2); beasts chase at 6. Fast travel (`fastTravel`, `83-world-generator.js`) is free to a discovered place and costs the game minutes of walking there. The streaming sheet already budgets a gallop: `streaming-and-quality-build.md` holds the ring whole at 12 m/s (`streamgallop`). Carry is `maxCarry()`, 50 + Might × 5. Nobody but the rider and the coach's passengers sits on anything.

## Direction A: a horse for the road, that grows by use

**The loop.** You buy a beast from an ostler at a coaching inn's stables or a town's (one per island's kind, below). E on it mounts (0.6 s), E again dismounts (0.4 s). W and S step through four gaits; Shift is the gallop, which runs the horse's own stamina bar, not yours. H whistles it to you from where you left it. It carries a saddlebag. It cannot go indoors, into a dungeon or a gate: you leave it at the door, and it is there when you come out. What you gain is the road at three times your run; what it costs is gold, a little care, and a beast you must leave at every door. Its progression is its own: a horse grows by the distance it is ridden, the way your skills grow by use, so the horse you have ridden for three evenings is better than one you bought this morning, and no ostler sells that.

**The gaits.**

| Gait | Speed | Stamina | Reason |
|---|---|---|---|
| Walk | 1.7 m/s | +10 a second | a horse's walk; the gait inside a town |
| Trot | 4.0 m/s | +6 a second | about your run, so trotting is never a loss |
| Canter | 7.5 m/s | none | twice your run, past a wolf's 6: the gait you travel in |
| Gallop | 12 m/s | −8 a second (100 bar: 12.5 s) | the streaming sheet's top speed; a burst, never a cruise |

**By island.** Michael's B on #1046 gave each island its own beasts; here they are jobs, not tiers, so the choice is which ground you ride, never which is "better" (the brief's "not *buy more/better*").

| Beast | Sold | Price | Gallop | Footing | Saddlebag |
|---|---|---|---|---|---|
| Gatelands horse | the Gatelands' inns and towns | 250 g | 12 m/s | +10% on a road; slopes to 35° | +40 |
| Fjord horse | the Mark | 220 g | 11 | snow without slowing; slopes to 40° | +40 |
| Reindeer | the Mark's upland | 180 g | 10.5 | deep snow and ice; slopes to 42° | +25 |
| Mule | Aurenne | 120 g | 9 | slopes to 42° | +80 |
| Camel | Aurenne's dry coast | 300 g | 10.5 | sand without slowing; slopes to 30° | +100 |

Prices sit against the sloop's 400: a horse is the first large thing you buy, a ship the second. The canon's Gatelands are "known for horses", so the Gatelands' horse is the road's fastest; the Mark's two read the snow, and Aurenne's two carry its trade.

**The ground.** Steeper than the beast's slope, it stops and will not climb (you dismount and climb). Mud from *weather underfoot* (Michael's A on `ground-that-pushes-back.md`) takes 30% off, deep snow 40% off except the fjord horse and reindeer, sand 30% except the camel. Water past 1.4 m is swum at 1.5 m/s with you seated. Inside a town's pad the gait is held to a walk, and a townsperson knocked down at a trot or faster is the law's assault (`law-in-three-registers.md`). The step, the dash and the mantle are on foot only: platforming's places stay foot places.

**A blow in the saddle.** No fighting from the saddle. A foe's blow that lands while you ride lands on the beast (health 120; the mule 100, the camel 140) except a heavy one (`HEAVY_ROW`), which unhorses you: you land in 0.8 s, take the blow, and fight on foot. Under 40% the beast bolts, and at 0 it does not die: it runs for the stable it was bought at and is there at the next dawn, where the ostler asks 15 gold for its care. The brief's tone is pleasant and death costs a reload: a horse lost for good to one wolf pack is the kind of loss that makes a player stop riding, which is the opposite of the point.

**Growth by use.** A beast's `km` counts what it is ridden.

| Stage | At | Gallop bar lasts | Whistle reaches | Wolves |
|---|---|---|---|---|
| Green | 0 km | 12.5 s | 150 m | shies for 1 s at a wolf within 15 m |
| Steady | 15 km (about 35 min at a canter) | 18 s | 300 m | shies at a pack of three or more |
| Seasoned | 50 km (about 2 hours) | 25 s | 600 m | never shies; clears a 1.2 m fence |

Riding gives your own skills nothing (Athletics is "10 m sprinted or swum", and a gallop is not you sprinting), so there is nothing to farm.

**The rest.** Fast travel takes your beast with you and, mounted, costs the minutes at a canter rather than a walk (half). A cog or larger hull carries it in the hold (10 of the hold's space); a sloop cannot, so it waits at the port's stable, 2 gold a day. The coach stays, free.

**What it touches.** `10-player.js` (a mounted mode: the gaits, the eye at 2.5 m from `SCALE`, the stamina bar), `34-creatures.js` (`buildAnimal` for the mount, keyed `mount:<charId>`), `54-thirdperson.js` and `32-people.js` (S2289's `rideTick` on the builder's body for the player), `16-viewmodel.js` (the reins in first person), `83-world-generator.js` (the ostler at the stables, a *Horses* topic), `62-actions.js` (`interact`, `updateHUD`'s second bar), `83`'s `fastTravel`, `85-world-sea.js` (the hold), `70-saves.js`. The save: `worldState.mount` (kind, name, km, health, where it stands) is the character's and goes in `SS_CHAR_WS`, unlike the ship: a friend who joins the host's world arrives with their own horse. It goes in the S242 list. Its shy roll is seeded on `mount:<charId>:<n>` (co-op rules); a foe still picks through `targetOf(e)`, and the beast takes the blow in damage resolution, so a friend's horse works the same.

**Cost.** Four systems sessions (the mount and its gaits; the ostler, the whistle and the save; the ground, doors, ships and fast travel; the blow in the saddle, bolting home and growth) and one bodies session (the player astride on the builder's body, first and third person). Contained: ordinary sessions, no freeze.

## Direction B: A, plus the saddle in a fight

**The loop.** Elden Ring's Torrent, at the game's weight: everything in A, and you fight from the saddle. The bow at a walk or trot as on foot (at a canter its spread doubles); one-handed weapons swing to either side, and a strike at a canter or gallop adds the speed (damage × 1 + speed ÷ 24, posture × 1.5), so a ride-by is a real move with a real risk, since foes' blows then find you, not the beast, half the time (seeded). Wolves and beasts go for the beast's legs. A stolen horse is a crime (`86-world-crime.js`).

**Cost.** A's five, plus three systems sessions (the swing and the bow in the saddle, the hit volumes from 2.5 m up, the foes that answer them) and two bodies sessions (the swings and the draw astride, both sides). Ten. It doubles combat's reach and hit tables at a time when F2b and the resolver are still tuning them on foot (`v2-scope.md` §4), and every foe family would need its answer to a rider.

## Direction C: a pack beast, not a mount

**The loop.** Morrowind's answer: no riding at all; the world is sized to walk, and the coach and fast travel carry you far. Instead you buy a pack mule, donkey or reindeer that walks 3 m behind you and carries 80, waits at doors and is whistled from 150 m. It changes looting, not travel.

**Cost.** Two systems sessions (the kit's `Pack Mule` follows; its bags and doors) and none for bodies. It leaves the brief's "fluid movement" where it is, and the road and the beasts' bodies still go unridden.

## Recommendation

**A.** It puts the bodies that already exist under the player for five sessions, uses a speed the streaming has already budgeted, and gives a horse a progression of its own that a purse cannot buy, which is the brief's second feeling. It keeps every fight on foot, where combat B's timing, dodge and parry live, until the resolver and F2b have settled those numbers; B's saddle can come after them as its own page without undoing anything in A. C is cheaper, but the home island is small and the far islands are not: once the sea opens three islands of road, a canter is the difference between riding to a gate and fast-travelling past everything between.

## What must be true first

- F4 and F10 (merged): the beasts' bodies and the player's builder body.
- Michael's A on *weather underfoot* (`ground-that-pushes-back.md`) for mud; F3's snow cover for the snow rules.
- The streaming sheet's `streamgallop` should pass before the gallop ships; if it is not yet built, the gallop waits and the canter goes first.

## Not asked

- **Horse races at the fairs**: `festivals.md` declined them for want of mounts; a later page once A is in.
- **The post hare** (OG-077): it stays the Gatelands post-rider's, an NPC; selling it would make the strange ordinary.
- **Carts and wagons you drive**: the road's traffic is the look builder's and `the-road-between-towns.md`'s; driving a cart is a second vehicle for little gain.
- **Feeding, shoeing and grooming**: survival C (no hunger) was declined; the 15 gold at the stable is the whole of care.
- **A beast that can die for good**: against the brief's tone and its "death costs a reload".
