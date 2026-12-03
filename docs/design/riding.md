# Riding

*The systems designer, 3 Dec 2026. A proposal for the game half of backlog L3's* Beasts of burden and wagons *(OG-046, OG-077), which two earlier pages left to it: "Mounts: the rider is the only horse; riding is its own proposal" (`the-road-between-towns.md`) and "Mounts on mud: mounts are undesigned" (`ground-that-pushes-back.md`). Nothing here is a spec until `decisions.md` carries a `Michael:` line under it.*

## The problem in Michael's words

Backlog L3, from his review of the concept art: "**Beasts of burden and wagons** (OG-046, OG-077): horse, mule, donkey, ox, camel, reindeer, yak; covered and merchant wagons, the stagecoach, supply carts on the roads." The backlog's last word: "every beast of burden has a body; nothing rides it yet".

## Today

Every beast of OG-046 has a body in the game (`buildAnimal(name, key, island)`, keyed `burden:<key>`, coats by island). The coach (`tickCoaches`, `87-world-quests.js`) runs each road at 13 m/s twice a day, free; the road's rider (Session 2289) sits astride on `rideTick` (`32-people.js`); coaching inns have a stable range. You jog at 3.83 m/s and sprint at 4.7; beasts chase at 6. `fastTravel` is free and costs the minutes of walking there. `streaming-and-quality-build.md` already holds the ring whole at a 12 m/s gallop (`streamgallop`). Carry is `maxCarry()`, 50 + Might × 5. Nothing the player owns can be ridden.

## Direction A: a horse for the road, that grows by use

**The loop.** You buy a beast from the ostler at a coaching inn's or a town's stables. E mounts (0.6 s) and dismounts (0.4 s); W and S step through four gaits; Shift gallops on the beast's own stamina bar; G whistles it to you (H is the sheath). It carries a saddlebag and waits at every door you go through. You gain the road at twice your run, for gold and a little care. It grows by the distance it is ridden, as your skills grow by use: the horse of three evenings is better than this morning's, and no ostler sells that.

**The gaits.**

| Gait | Speed | Stamina | Reason |
|---|---|---|---|
| Walk | 1.7 m/s | +10 a second | a horse's walk; the gait inside a town |
| Trot | 4.0 m/s | +6 a second | about your run, so trotting is never a loss |
| Canter | 7.5 m/s | none | twice your run, past a wolf's 6: the gait you travel in |
| Gallop | 12 m/s | −8 a second (100 bar: 12.5 s) | the streaming sheet's top speed; a burst, never a cruise |

**By island.** Each island its own beasts (Michael's B on #1046), as jobs, not tiers: the choice is which ground you ride, never *buy better*.

| Beast | Sold | Price | Gallop | Footing | Saddlebag |
|---|---|---|---|---|---|
| Gatelands horse | the Gatelands' inns and towns | 250 g | 12 m/s | +10% on a road; slopes to 35° | +40 |
| Fjord horse | the Mark | 220 g | 11 | snow without slowing; slopes to 40° | +40 |
| Reindeer | the Mark's upland | 180 g | 10.5 | deep snow and ice; slopes to 42° | +25 |
| Mule | Aurenne | 120 g | 9 | slopes to 42° | +80 |
| Camel | Aurenne's dry coast | 300 g | 10.5 | sand without slowing; slopes to 30° | +100 |

Prices sit under the sloop's 400: the first large thing you buy. The canon's Gatelands are "known for horses", so theirs is the road's fastest.

**The ground.** Past its slope the beast stops; you dismount and climb. Mud (*weather underfoot*) takes 30% off, deep snow 40% (not the fjord horse or reindeer), sand 30% (not the camel). Past 1.4 m of water it swims at 1.5 m/s. Inside a town's pad it walks. The step, the dash and the mantle are foot moves only, so platforming's places stay foot places.

**A blow in the saddle.** No fighting from the saddle. A foe's blow that lands while you ride lands on the beast (health 120; the mule 100, the camel 140) except a heavy one (`HEAVY_ROW`), which unhorses you: you land in 0.8 s, take the blow, and fight on foot. Under 40% the beast bolts, and at 0 it does not die: it runs for the stable it was bought at and is there at the next dawn, where the ostler asks 15 gold for its care. Death costs a reload in this game; a horse lost for good to one wolf pack would teach a player to stop riding.

**Growth by use.** A beast's `km` counts what it is ridden.

| Stage | At | Gallop bar lasts | Whistle reaches | Wolves |
|---|---|---|---|---|
| Green | 0 km | 12.5 s | 150 m | shies for 1 s at a wolf within 15 m |
| Steady | 15 km (about 35 min at a canter) | 18 s | 300 m | shies at a pack of three or more |
| Seasoned | 50 km (about 2 hours) | 25 s | 600 m | never shies; clears a 1.2 m fence |

Riding gives your own skills nothing (Athletics is "10 m sprinted or swum", and a gallop is not you sprinting), so there is nothing to farm.

**The rest.** Fast travel brings your beast and, mounted, costs half the minutes. A cog or larger carries it in the hold (10 space); a sloop cannot, so it waits at the port's stable, 2 gold a day. The coach stays.

**What it touches.** `10-player.js` (the mounted mode, the eye at 2.5 m), `34-creatures.js` (the mount, keyed `mount:<charId>`), `54-thirdperson.js` and `32-people.js` (`rideTick` on the player's builder body), `16-viewmodel.js` (the reins), `83-world-generator.js` (the ostler; `fastTravel`), `62-actions.js` (`interact`, `updateHUD`'s second bar), `85-world-sea.js` (the hold). `worldState.mount` (kind, name, km, health, where it stands) is the character's, in `SS_CHAR_WS` and the S242 list, unlike the ship: a friend arrives with their own horse. The shy roll is seeded on `mount:<charId>:<n>`; foes still target through `targetOf(e)`, and the beast takes the blow in damage resolution.

**Cost.** Four systems sessions (the gaits; the ostler, whistle and save; the ground, doors, ships, fast travel; the blow, bolting home, growth) and one bodies session (the player astride). Ordinary sessions, no freeze.

## Direction B: A, plus the saddle in a fight

**The loop.** Elden Ring's Torrent, at the game's weight: everything in A, and you fight from the saddle. The bow at a walk or trot as on foot (at a canter its spread doubles); one-handed weapons swing to either side, and a strike at a canter or gallop adds the speed (damage × 1 + speed ÷ 24, posture × 1.5), so a ride-by is a real move with a real risk, since foes' blows then find you, not the beast, half the time (seeded). Wolves and beasts go for the beast's legs. A stolen horse is a crime (`86-world-crime.js`).

**Cost.** A's five, three systems sessions and two bodies (the swings and draw astride): ten. It doubles combat's reach and hit tables while F2b and the resolver are still tuning them on foot (`v2-scope.md` §4), and every foe family needs an answer to a rider.

## Direction C: a pack beast, not a mount

**The loop.** Morrowind's answer: no riding; the world is walked, and the coach and fast travel carry you far. A pack mule, donkey or reindeer walks 3 m behind you, carries 80 and waits at doors. It changes looting, not travel.

**Cost.** Two systems sessions (the kit's `Pack Mule` follows; its bags and doors) and none for bodies. It leaves the brief's "fluid movement" where it is, and the road and the beasts' bodies still go unridden.

## Recommendation

**A.** Five sessions put bodies that already exist under the player, at a speed the streaming already budgets, with a progression a purse cannot buy (the brief's second feeling). Every fight stays on foot, where combat B's timing lives, until the resolver and F2b settle those numbers; B's saddle can follow as its own page without undoing A. C is cheaper, but across three islands of road a canter is the difference between riding to a gate and fast-travelling past everything between.

## What must be true first

- F4 and F10 (merged): the beasts' bodies and the player's builder body.
- Michael's A on *weather underfoot* (`ground-that-pushes-back.md`) for mud; F3's snow cover for the snow rules.
- The streaming sheet's `streamgallop` should pass before the gallop ships; if it is not yet built, the gallop waits and the canter goes first.

## Not asked

- **Horse races at the fairs**: `festivals.md` declined them for want of mounts; later.
- **The post hare** (OG-077): the post-rider's alone; sold, the strange turns ordinary.
- **Carts you drive**: a second vehicle for little gain.
- **Feeding and shoeing**: survival C (no hunger) was declined; the stable's 15 gold is the care.
- **A beast that dies for good**: against the brief's tone.
