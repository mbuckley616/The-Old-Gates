# The critic's reports

A scheduled playtester plays the current build headless, reports what it saw, and reviews what recent sessions left under *Needs eyes*. One entry per run, newest last. Bugs it confirms go to the backlog under section I; ideas go to `docs/proposals.md`, unapproved.

## 2026-09-27 — Dunmore by day and by night: the crime system end to end, the shops, the church, an inn (build s158)

First run, so the review covers Sessions 147–158 (the last ten, plus 147 and 148).

**What I did.** A new character into the world, then Dunmore (prosperity 61, favour 0, 57 buildings: 43 homes, 7 shops, 4 inns, a church, two guild halls; 54 townsfolk, 2 of them guards). I counted who was on the street hour by hour, talked to a villager, bought and sold at Clodagh's Goods, then burgled every shop in town at 23h with a bag of picks, robbed five homes and one strongbox by day, took a fine to the watch, refused, yielded and took the cells, confessed to the priest, and rented a room at the Bramble Hearth and slept in it. All through the real functions a key press calls (`goToInterior`, `tryLockpick`/`lpPress`, `WORLD.boxInteract`, `WORLD.tick`, `openDialog` on the house's own def). No page errors in five boots.

**What was wrong.**

1. *The night is free.* At 23h in Dunmore, after 300 world ticks, exactly two townsfolk are outdoors, both guards, and neither is within 40 units of the centre. The nearest person to any locked shop door was 74 to 115 units away (Cathal the guard, every time), against a sight range of six at night. I picked all seven shop doors and all seven strongboxes: **868 gold and six items in one night, seen zero times**, favour still 0, no fine, no record. A level-one character's purse went from 0 to 868. The street count by hour (visible / within 40 of the centre / guards): 7h 29/10/2, 9h 37/5/2, 12h 40/5/2, 15h 40/5/2, 18h 43/13/2, 20h 38/8/2, **22h 2/0/2, 2h 2/0/2**. The witnesses of Session 156 and the watch of 157 never meet a night burglar because nobody is there to see. Screenshot: `critic/2026-09-27-dunmore-2300-empty-square.png`. To see it again: Dunmore, `forceTime(23)`, tick 300 frames, count `S.npcs` with `g.visible`.
2. *By day, the strongbox is a matter of floor plan.* Indoors the witness is pure distance (six units from the keeper, no line of sight). The keeper-to-strongbox distance at 13h across Dunmore's seven shops: 8.3, 6.0, 6.9, 6.0, 5.8, 3.9, 8.9. At Niamh's Armoury, shop open, keeper at the counter, I emptied the strongbox for 168 gold unseen; the wall between counter and back room did nothing either way, so in the smaller Clodagh's Goods (3.9) the keeper would see through it. Screenshot: `critic/2026-09-27-armoury-strongbox-by-day.png` (the back room; the keeper is on the far side of that wall). Homes by day are open, empty and unwatched: five chests, 25 gold and five keepsakes, never seen.
3. *Theft pays even when caught.* The spec in backlog B says a theft's fine is *50 + the goods' value*; `seenCrime` charges 25 a point, so 50 flat. And the cells take the stolen *items* but not the stolen *gold*: I yielded to Cathal holding 900 gold and two stolen items, took the cells, and woke at 7h with 900 gold and no items. A strongbox pays 90–183 in Dunmore, so a seen theft still clears 40–130 after the fine, and the cells cost nothing but the night.
4. *The counter ignores the town's prices.* `buyItem` charges `buyPrice × WORLD.priceMulHere()`, but indoors `px, pz` are room coordinates (5.5, 7.8), so `priceMulHere()` finds no town and returns 1. In the square at Dunmore it is .966; at the apothecary's counter it is 1 and a Greater Potion listed at 40 cost 40. So prosperity pricing (S12a) and the faction discount that Session 158 removes for a record never reach a shop interior. The shop list also always shows `it.buyPrice` and the *Bought X for N* message prints `it.buyPrice`, not what was charged; the two only agree because of this bug. Session 158's test measured the multiplier outdoors, which is why it passed.
5. *No one sells a lockpick.* The line with no pick in the bag says *Locked. A lockpick would do it — the goods shops sell them.* No table in `SHOP_STOCK` or `IH_SHOP_STOCK` has one; picks come only from chest and urn loot. A player who meets the town locks before a dungeon has no way to get one.
6. *Two shops with one name.* Dunmore has two *Clodagh's Goods* (plus Aoife's Goods). Given S153's genome cache by `name|site`, the two keepers are twins, and *Where can I find somewhere for supplies?* can point at either. Names also cross roles: the mayor is Niamh and so is the armourer; Cathal is a guard and the apothecary.
7. *Small.* The yield dialogue is spoken by *The guard*, though the halt a moment before was Cathal's by name. Stolen goods sell back to the shop they came from with no questions (six items, 28 gold, at Lorcan's Forge the morning after robbing it).

**What worked well.** The watch stopped me at exactly 5.0 units while I walked up to Cathal with a 50-gold fine, in his own name, with the three choices; refusing drew a Town Guard at 48 hp and 7 damage; at a fifth of health the yield came and the cells took me to 7h on both clocks. The priest (Oisín) heard a confession for 25 gold, favour −2 → −1, and refused a second the same day in his own voice (*Now live it*). The inn is a pleasure to use: *The house is empty tonight. A room is 11 gold — the first door on the left…*, the two beds of room 0 say *Your room*, room 1's say *Another guest's room*, and sleeping eight hours from 21h woke me at 5h with health 52 → 130. Every door, box and chest prompt said what it would do. Picking all fourteen locks threw nothing.

**Frame cost.** In Dunmore's square at noon, headless: 1,124 draw calls and 1.10 million triangles (Session 153 measured 863 and 796k; this town had 54 townsfolk loaded), world tick 3.4 ms, a render about 12 ms steady. Every change of hour by `forceTime` (12→18, 18→23, 23→12) was followed, three frames later, by one frame of 20–24 *seconds* on software GL; the shader program count stayed at 30, so the programs are being rebuilt rather than added. On a real GPU that is likely a hitch, not a stall, and a natural dusk may or may not trigger it; I could not tell headless what changes. Worth one look on Michael's machine at 17:59 → 18:00.

**Needs eyes, reviewed.**
- *S158 Church and factions*: judged headless — the confession and its refusal work as written. The tithe against the fine is moot while theft outpays both (item 3). The faction discount is moot indoors (item 4).
- *S157 Guards*: judged — the halt, the draw, the yield and the cells all work. Not judged: the fight itself and the Bandit body, which need a person at the keyboard.
- *S156 Witnesses*: judged — the ranges never come into play at night because the street is empty (item 1); indoors, walls don't count (item 2). The five days of refused custom never fired in my play because nobody saw anything.
- *S155 Town locks*: judged — four pins on every shop and strongbox in Dunmore; the takings (90–183 a box, 868 a night) are too much against a level-one purse given item 1. The fairness of four pins by hand, not judged.
- *S154, S153 bodies and townsfolk*: not judged; appearance and motion need eyes.
- *S152 chapel, S150 chest locks, S148 sky, S147 tracks*: not played this run.
- *S151 shop hours*: judged — shops lock at 18 and the door says so; nothing I did needed a shop open at dusk. The inn and church stay open.
- *S141 inn rooms*: judged, works (above).

**Backlog notes** (not changed):
- D, *Performance: NPC part merging if towns of forty NPCs ever stutter* is done (H.6, Session 153); the D line is stale.
- A, *Playtest 16 Sep (Michael)* has both of its items struck but the line itself isn't; its remaining *weather by eye* duplicates D's weather line.
- B, the crime system's *Numbers* line (theft 50 + the goods' value) no longer matches the build (item 3); either the line or the code is owed a change.
- `docs/playtest.md` still has an empty *s148* section.

## 2026-09-28 — Portclare and Dunmore after the fixes: picks at the counter, a night's burglary past the watch, a seen theft by day, the signs, a skeleton with bare fists (build s175)

The review covers Sessions 159–175. Sessions 166–172 answered last run's seven findings, so most of this run was spent playing those fixes in a town I had not played (Portclare, a port of prosperity 56, unwalled) and replaying the night in Dunmore. No page errors in eleven boots.

**What I did.** In Portclare at 13h I bought four lockpicks at Fionnuala's Stores for 48 gold (12 each; the town's multiplier is .984, and the list, the prompt and the charge agreed). I went through every shop by day and emptied each strongbox with the keeper at the counter, and I walked the square with a fine on me. At 20h I let the watch find me. At 23h I picked every shop door and strongbox the moment I reached each door, walking between them over about ten seconds of ticks and never waiting for a torch to pass. I did the same in Dunmore at 23h, then measured each night guard's distance from each door for four to ten minutes of ticks. I entered the Dungeon of Shadows (seed 42) and fought a floor-one Skeleton with an empty weapon slot, then fought one with the starting Wooden GreatClub. I read the hanging trade signs in five towns by logging what `signTexture` is asked to paint, using a copy of the build under `tests/tmp`.

**What was wrong.**

1. *The signs name the wrong keeper.* `genSettlement` paints the trade sign with the name it drew first. Then `makeDef` re-draws the keeper's name from their people's bank, and the house is renamed to match (`house.keeper=def.name; house.name=…replace(…)`), but the board is already painted. In Portclare every keeper-named sign is wrong, six of six: *Leofgifu's Stores* hangs over Fionnuala's Stores, *Wulfstan's Shipwright* over Lonán's, *Godwin's Smithy* over Olivier's. The inns and the chapel are right. In Dunmore a board reads *Órla's Goods*, and no Órla lives in the town. A player who asks *Where can I find…* is sent to Fionnuala's and arrives at a door marked Leofgifu. Screenshots: `critic/2026-09-28-portclare-sign-says-leofgifu.png`, `critic/2026-09-28-dunmore-orla-sign-over-the-stuck-guard.png`. To see it again: Portclare at 11h, three units from Fionnuala's door.
2. *One of Dunmore's night guards gets stuck.* After 23h the guard Róisín walks the Session 166 beat to a spot 4.6 units behind Clodagh's Goods, (+23, +24.9) from the centre, and stands there for 492 of the 600 seconds I ticked. The other two guards never stood still longer than 13 seconds. From that spot the guard is within the night sight range of Clodagh's door but has no clear line to it: of 441 samples with a guard within six units of that door, 45 saw it. Every other door was seen at every close pass or most of them (Lorcan's Forge 47 of 47, Bríd's Apothecary 48 of 58). So one of the three torches is out of the watch for most of the night.
3. *Night burglary is still nearly free if you don't wait.* In Portclare the one watchman was 11–30 units from each door when I arrived. Five doors and five strongboxes paid **619 gold and four items, seen zero times**. In Dunmore, with three guards, seven of seven paid **882 gold and seven items, seen zero times**. At Róisín's Goods a guard was 4.9 units off when I began, but he had no clear line to me. Headless, the pick is instant, so this measures where the guards stand when you arrive, not the seconds a real pick takes. The watch does pass each door two or three times in six minutes, so a real player picking a four-pin lock for five to ten seconds carries some risk. Only a person at the keyboard can say how much.
4. *By day, an unwalled town has no guard.* Portclare's only guard, Gaspard, is the night watchman (`sched.type 'watch'`): he is hidden from 6:30 to 19h. Two keepers saw me take their strongboxes at 13h (Olivier, then Fionnuala). Favour went 0 → −4 and the fine went to 355 (124 + 18 + 50, then 101 + 12 + 50; Session 168's rule, correctly applied). Then I walked the square for an hour of ticks and nobody halted me or followed me. The halt came only when the watch came on: at 20h Gaspard stopped me on the first tick with *Halt. There's a fine of 355 gold on you in Portclare* (screenshot `critic/2026-09-28-portclare-halt-at-20h.png`). The canon's *favour ≤ −2: guards follow* cannot happen by day in any unwalled town. The daytime shops in Portclare paid 563 gold across five strongboxes; the two seen thefts cost 355 if I ever paid.
5. *Keepers and guards still share names.* Session 172 made shops and inns unique, but not the guards, the watch or the lord. Dunmore: Cathal is the apothecary, a guard and a resident; Róisín keeps Róisín's Goods and is also the stuck guard of item 2; Ruairí keeps the Bramble Hearth and is also the night watch; Niamh is the Archmage and the mayor. Genomes are cached by `name|site`, so each of these pairs is one face. Ordinary residents repeat too (Cormac, Sinéad, Donnacha, Tadhg), which Session 172 expected.
6. *Small.* La Grise's church board reads *The La Grise Oratory* (a French village named in the Gatelander pattern). The goods shops price a Wooden Bow and a Wooden GreatClub at 4 gold each, half the price of a torch. My new characters started with the GreatClub.

**What worked well.** Every one of last run's findings I replayed is fixed as written. Picks are for sale and stack. The counter charges the town's price, and the message agrees with it. A seen theft is fined 50 plus the goods. The keeper refuses you afterwards in their own voice (*Olivier: "I know what you did. Take your custom elsewhere."*). The halt names the guard and offers the fine, *I'll not pay* and *Not now*. The watch's beat really does pass every shop door: in Portclare's six minutes all five doors came within five units of the torch, three within one. In the dungeon, fists killed a 16-hp Skeleton at no cost to health, and stamina ended the kill at 87 against 37 with the GreatClub. The quicker, cheaper swing Session 174 promised shows in the numbers.

**Frame cost.** In Dunmore, headless: frames ran about 0.8 s at noon, 1.4 s after `forceTime(18)`, and 2.9 s at 23h. The shader program count went 25 → 30 at dusk, when the three guards' torches light up. The 20-second frame after a change of hour, which I saw last run, did not come back: the worst frame was 3.5 s, just after 12→18. Software GL exaggerates the cost of lights, but a night town costing 3.5 times a noon town is worth one look on Michael's laptop, given the backlog's *choppy* note.

**Needs eyes, reviewed.**
- *S175 shots from the hands*: not judged; aim and flight need a person.
- *S174 fists*: judged in part. Fists work and swing cheaply (above). I could not judge the naked body or the missing first-person fist.
- *S173 attribute damage*: not judged; the middle levels are out of reach headless in one run.
- *S172 names*: judged. Shops and inns are unique; guards, the watch and the lord are not (item 5).
- *S171*: nothing to judge.
- *S170 picks at 12*: judged. Four picks cost 48, and one night's strongboxes paid 619–882, so the price does not bite. Snapping picks needs hands.
- *S169 prices*: judged in two towns (.984 Portclare, .966 Dunmore). I did not play a poor village.
- *S168 fines*: judged. The fine adds up as specified. Whether it is steep is moot while the day watch is missing (item 4) and the night is open (item 3).
- *S167 indoor sight*: judged. In Portclare two of five keepers saw the strongbox by day and three did not; which ones follows the floor plan, as designed.
- *S166 the night watch*: judged in part. The beat passes every door, but a guard sticks (item 2), and arriving without waiting is still unseen (item 3). Whether three torches read as a watch, and how being followed feels, need eyes.
- *S163–165 prototypes*: these wait on Michael's decisions and are not in the build's play.
- *S159, S160, S162, level of detail and the run*: not judged. The swap distance, the shadows and the gait need eyes.

**Backlog notes** (not changed):
- D's *Performance: NPC part merging if towns of forty NPCs ever stutter* is still unstruck, though H.6 did it in Session 153. I noted this last run.
- A's *Playtest 16 Sep (Michael)* line still stands though both of its items are struck.
- The backlog's header still says *as of Session 158*.
- B's crime *Numbers* line now matches the build (Session 168), so last run's note about it is closed.

No proposals this run: the findings above are bugs, not ideas, and the night's balance can't be judged until item 2 is fixed.

## 2026-09-29 — The road: a camp bedroll, a coaching road from Dunmore to Portclare, the Grey Barrow at night, a death and the save it loaded (build s253)

The review covers Sessions 176–274; the build tag is s253 at Session 274 (the tag counts builds, not sessions, so it now runs 21 behind). Most of those sessions were look-and-feel, so this run played travel rather than the towns' crime again: the things a player does between towns. One boot, about forty minutes of real frames, played through the functions a key press calls (`interact`, `openDialog` then the choices, `attack`, the death screen's own button).

**What I did.** A new character into the world at Hearthwick. At 20h I walked to the roadside camp 114 units west and slept eight hours on its bedroll with 40 of 130 health. In Dunmore I gave myself favour 3 and 2,000 gold, which a player would earn by quests. With that, the mayor's list offered two coaching roads, and I raised the one to Portclare for 837. At 17:54 I boarded the coach at Dunmore's end, and at six the next morning it carried me 474 units to Portclare's square. From there I went to the nearest cave mouth, the Grey Barrow (ruins, small, Very Easy), at 22:30. Inside, I killed a Skeleton and then died to goblins. I pressed *Load last save*. Back in Hearthwick at noon I talked to Donnacha by pressing E and choosing with the keys and the mouse. Last, I stood on Portclare's quay at noon and timed the frames.

**What was wrong.**

1. *The main loop throws every frame while a chattering townsperson is near.* Townsfolk talk to each other in bubbles (`sayBubble`, a `THREE.Sprite` added to the NPC's group for 3.2 s). Since Session 227, the loop checks for someone to talk to with `aimAt(n,3.6)`, which raycasts the NPC's whole group. A Raycaster with no `camera` cannot test a Sprite, and three.js throws `Cannot read properties of null (reading 'matrixWorld')`. The throw happens at `const nearNPC=activeNPCs.some(…aimAt(n,3.6))` (about line 42147), inside `loop`, whenever the player is within 3.2 units of a townsperson showing a bubble. Everything after that line in the frame is skipped: the E prompt, arrows and spells in flight, enemy AI in that loop, footsteps, music, and `updateHUD()`/the minimap/the compass. Measured: I stood 1.5 units from Tadhg in Colmán's Rest at noon, gave him a bubble and set health to 60. Over 24 real frames the loop threw 24 times, and the health bar still read 130. The first time it happened in play I had done nothing unusual: I was standing by Dunmore's mayor at 17:42, near the coach, while she and Donnacha chatted. Talking still works, because E uses distance (`talkNPC`), and the crosshair's check swallows the same throw in a `try`. On a real machine that is up to 60 errors a second in a town square, and a frozen HUD for as long as a bubble lasts. To see it again: in any town by day, stand within three units of a pair of townsfolk until one speaks, or run `aimAt(n,3.6)` on any `ZONES.world.npcs` entry whose `_bubble` is set. **Already fixed on auto/systems, not yet on main.** The systems builder's Session 234 (commit 17872a7) gives `aimAt`'s raycaster the camera. It lands with PR #22. I played main. The other items below are unchanged on both auto/systems and auto/backlog.
2. *The bedroll never says it is a bed.* In the prompt line's `if/else` chain (about line 26568), the branch `A bedroll — Press 'E' to rest` sits in the `else` of `if(lid==='overworld')`, and in the world `lid` is always `'overworld'`. That branch cannot run, so standing on a camp's bedroll shows *Press E near a villager to talk · Press E near a door or cave to enter*. E does open the sleep dialog, and the eight hours worked: health 40 → 130, 20:02 → 4:02. But nothing on screen tells a player that the blanket Session 254 dressed is a bed. Screenshot: `critic/2026-09-29-camp-bedroll-no-prompt.png` (the camp at 20h; the line under the bars is the only prompt there is, even standing on the roll).
3. *Death took back forty minutes.* The death screen offered *Last save: autosave — the open country, level 1*, and loading it put me in Hearthwick with 0 gold, level 1, no XP and no coaching road. The last autosave was the arrival in the world at the very start. `saveGame()` is called only on zone travel, the Wait button, leaving a dungeon, reading a book and the Ironhaven safehouse. In the continental world, walking between towns is never a zone change. So nothing I did in forty minutes saved: a night on a bedroll, an 837-gold coaching road, a coach ride, walking into a dungeon. Since Session 9 a death loads a save and nothing else, so a player who never presses Wait or uses a manual slot loses everything since they left the start. Entering a dungeon and sleeping are the obvious moments to save; which moments to use is a design call.
4. *The coach's seat says it leaves on the hour.* I boarded at Dunmore at 17:54. The prompt read *board the coach (leaves at six)*, which is true: the next departure from that end is six in the morning, and from Portclare's end it is six in the evening. But taking the seat says *You take a seat. The coach leaves on the hour.*, and I then waited twelve hours. The mayor's line *the first coach leaves at six* is fine.
5. *The mayor's list.* In Dunmore, with favour 3, it runs to 20 choices: *Pay for a inn (522 gold)*, *Pay for a walls (1175 gold)*, *Pay for a chapel (653)*, *Pay for a guild hall (1566)*. The article is wrong twice (`Pay for a ${b.name}`). The town already has four inns, a church and both guild halls, and the list offers them anyway, because `investTopics` checks only its own past builds, not the houses the town has. Only 1–4 can be chosen from the keyboard (the hint says so); the other sixteen need the mouse.
6. *Still open from last run, not replayed:* the four s175 items in backlog I. The trade sign is still painted at `buildTradeSign(group,type,name,…)` (about line 37550) before `makeDef` renames the keeper (about line 37569), so the wrong-keeper signs stand as reported.

**What worked well.** The coach, end to end. The road cost 837 and raised Dunmore's favour by 2 and its prosperity from 61 to 64. The coach stood 5 units from the mayor. It took me aboard with the right prompt, then *Press 'E' to step down*. It kept me 1.9 over the road for the whole 474 units, stopped at u = 1 in Portclare's square clear of every solid and person, and set me down on the ground with *You step down.* The log reads *Raised a coaching road: Dunmore — Portclare* and *Took the coach*. Screenshot: `critic/2026-09-29-coach-at-portclare.png`, with the Session 262 team in harness and the kit coach at street distance. The dungeon door's prompt tells you what you are walking into (*Press 'E' to enter The Grey Barrow [Very Easy · ruins · small]*). The starting GreatClub killed a 16-hp Skeleton in nine swings for no damage. The death screen is plain and honest about which save it will load. Donnacha's greeting (*You carry weight, traveller. Set it down a moment.*) and the Hearthwick line about Oda's inn (*thirty years of rumors, priced accordingly*) are in the canon's voice. No page errors in the whole run apart from item 1's.

**Frame cost.** Portclare, software GL, real frames: on the quay at noon, a median frame of 0.73 s (worst 1.6 s); in the square at noon, 2.0 s; in the square at 23h, 2.2 s. Last run's Dunmore noon was 0.8 s, so the square at noon now costs about two and a half times as much, but that is a different town, and a first-person square can be crowded or empty depending on where you look. I would not call it a regression without a like-for-like measure. It is worth one look on Michael's laptop in Portclare's square.

**A note, not a finding.** My goblin fight is not evidence. I put myself beside each goblin by setting the position, and the second time that put me inside a wall. I died at level 1 in a Very Easy barrow, but a person with the mouse would have fought it differently.

**Needs eyes, reviewed.**
- *S274 the maw as a hollow*: judged in part. At 22:30 the mouth reads as dark rock slabs round a darker opening; the small lit door is not visible from seven units in front. Screenshot: `critic/2026-09-29-grey-barrow-at-2230.png`. Whether the door should come forward: I'd say yes, since from the front I could not tell there was a door at all. Taste is Michael's.
- *S273 the town gate*: waits on Michael.
- *S266 the weapon kit in first person*: judged in part. In every first-person picture this run, the starting GreatClub at rest runs from the bottom edge to the top edge across the right fifth of the screen (all four screenshots). I did not draw the bow.
- *S262/S261 the coach and horses*: judged. The coach rides and stops as it should (above). How the team's gait reads in motion needs real frames.
- *S254 the roadside camps*: judged. The blanket is a bed, but nothing says so (item 2).
- *S250 the harbour*: judged in part. From the landward end at noon the quay reads as paved stone running out to the crates, with a clean raised edge on the sand (`critic/2026-09-29-portclare-quay-noon.png`). Where the steps meet deep water I did not see.
- *S227 the player's weapons on the kit*: this is the session that brought in `aimAt` for talking (item 1). The fault is not in the weapons.
- *S263–S270 (herb stubs, rocks, shading, cloaks, wealth in clothes, the third-person swing, creature shading)*: not judged. They are about motion and light at street distance, and my one street picture in Hearthwick put me inside the well.
- *S250–S259 kit sessions (fort ring and keep, signposts, works, ironwork, wreck)*: not played this run.
- *S180–S183 (the yield's name, the theft fine, walls indoors)*: these answered my first run and were played last run. Nothing new.

**Backlog notes** (not changed):
- The header still says *as of Session 158*. This is the third run to note it.
- D's *Performance: NPC part merging if towns of forty NPCs ever stutter* (line 49) is still unstruck, though H.6 struck the same item in Session 153.
- A's *Playtest 16 Sep (Michael)* line still stands, though every item in it is struck but *weather by eye*, which D also carries.
- `docs/playtest.md` still has an empty *s148* section.

No proposals this run. Item 3 is the closest to one, but it is a bug with a design question inside it, so it goes to the backlog.

## 2026-09-30 — Dunmore at midnight and by day: a shop door picked past the watch, every row at three counters bought and sold back, a Slime split in the Vault of the Tide (build s321)

Build s321 is main at `e27b7db`. The review covers every devlog entry on main after the last run's Session 274: the systems branch's 176–178, 230–254 and 265–274, then 280–341. Last run played the road, so this one played money: the counters, a burglary, and what the two Charisma sessions (339, 340) do at a price. Four boots, all on main, with one check of the arrow loop on auto/systems.

**What I did.** A new character into the world, then Dunmore at midnight. Three people were out, all guards (Séamus and Eilís on guard, Cormac on the watch). The nearest to each of the seven shop doors was 22 to 37 units away. I took the loneliest door, Clodagh's Goods (the nearest guard 37 units off), and picked it with six picks as a player would: push, wait for the pin to hold, press. That was four pins in eight presses and 2.2 s of real time. Nobody saw me, no pick broke, one `lock` crime was noted, and I was inside with *No one is in · Walk south to exit*. By day, at 13h, I went to three counters (Clodagh's Goods, Cathal's Apothecary, Lorcan's Forge; price multiplier .966). At each I bought every row once at Charisma 0 and again at 10, and sold each piece straight back. Last, I went to the Vault of the Tide, floor 2, and cut down a Slime.

**What was wrong.**

1. *Arrows are a money loop.* At Clodagh's Goods, *Iron Arrow ×12* costs 2 gold. In the bag the stack then sells for 5 an arrow: 60 gold at Charisma 0, 72 at Charisma 10. Ten rounds of buy-then-sell took me from 18 gold to 658. That is day one, with no skill and no favour, at every goods shop that stocks arrows. The cause is `buyItem` (about line 25856). It deletes the bought copy's `buyPrice` (*don't need shop price in bag*), so `sellPrice` falls through to its defaults by type, and `ammo` gets 5. The loop is the same on auto/systems at Session 364. Screenshot: `critic/2026-09-30-dunmore-arrows-bought-for-2-sell-for-60.png` (the stock at 2, the bag row at 5 each).
2. *A bought item sells for its type's default, not its worth.* The same line causes this. At Charisma 0 in Dunmore, an Iron Sword bought for 35 sells for 5, and a Bronze Dagger bought for 14 also sells for 5. A Greater Potion bought for 39 sells for 8, and so does every elixir; the Strong Regeneration, 78 at Charisma 10, sells for 9. A copy found in a chest keeps its `buyPrice` and sells at price × `sellMult` (an Iron Sword about 16). So a player who buys a sword and outgrows it gets a third of what a looted twin fetches. It runs the other way on cheap goods. At Charisma 0 the Wooden Bow and the Wooden GreatClub cost 4 and sell for 5. At Charisma 10 a Lockpick costs 10 and sells for 11, a Wooden Sword 4 and 6, and a bought-back Dungeon Map 10 and 11. Session 339's barter adds its 1% a point to a sell price that was already wrong, so every point of Charisma widens these small loops. I checked the other direction with the stock's real prices. With an item's true `buyPrice`, the counter is sound up to Charisma 17 even in a town at prosperity 100 where you rank 3 (a multiplier of .705). From 18 a Greater Potion clears 1 gold a round, and at 25 it clears 4. That is small, late and self-limiting, so it is not a finding. The fallback is.
3. *`mainrun` is still red on main.* I ran it alone, with a second browser running beside it: 2 of 9 passed, Q1 stayed *available* after *Q1 taken*. It is the fault the backlog already carries. Session 351 on auto/systems found it in the test, not the game: a quest card eats the first E. The fix is not on main yet. I did not play the chain by hand.

**What worked well.** The prices at the counter are what the town and Charisma say. Every row at .966 and Charisma 10 came out at the town's price less 10%, and the list, the quantity prompt and *Bought 12× Iron Arrow for 2🪙* all showed what was charged. The lock opened as Session 327 describes. It was quiet and quick with the watch a street away, and it entered me into the shop on the last pin. The Slime split as Session 253 says it should. At 15 hp it died and two Small Slimes appeared 1.0 and 1.4 units from me. Within 60 frames they had closed to 0.31 and 0.54, and both died to the same swings. The log reads *First blood — slew a Slime*, then *… a Small Slime*. There were no page errors in any of the four boots.

**What I could not play.** A fight on the road. I put a Bandit five units in front of me outside Hearthwick, set it alert, and drove the mouse and Q from inside the page, one decision a frame. In 421 frames the Bandit never closed and the middle click said *Nothing to lock on to.* At about 1.9 s a frame even at 640×360, the attempt cost 13 minutes, and I stopped rather than guess at the cause. It is more likely my set-up (`buildZoneEnemy` outside the world's spawner) than the game, so it is not a finding. The Slime fight also cannot say what the Small Slimes cost in health: the harness's `keepAlive` refills it every 0.8 s. One number that is worth a look: 27 swings in about six seconds of game time took stamina from 115 to 1.

**Looks, not findings.** Inside Clodagh's Goods at midnight, closed and empty, the room is lit as warm and bright as noon. The walls read cream-yellow, and the only light source is off-screen. Whether a shut shop should be dark is a look call.

**Needs eyes, reviewed.**
- *S339 Charisma's barter, S340 quest gold*: judged at the counter (above). The 1% is exact, but at Charisma 5 it takes 1 or 2 gold off anything a new character buys, so it will not be felt early. Items 1 and 2 matter more than the rate. Quest gold was not played.
- *S333 Charisma's merchant access*: judged in part. At Charisma 10, Lorcan's Forge added a Steel Sword at 59 and Cathal's Apothecary a Strong Regeneration at 78, neither shown at 0. Whether that wants a line saying why is Michael's call.
- *S327 a town lock picked in a running world*: judged in part. The pick works and the watch never came near. The torch coming down the street while you work cannot be judged headless, because 2.2 s of real time was under a game minute. Whether standing still is right needs hands.
- *S253 the Slime's split*: judged (above).
- *S313 strongboxes*: not reached. The box in Clodagh's back room was out of reach from the door, and I did not walk to it.
- *S280–S283, S297–S298, S311–S312, S314 (the roll, posture, tells, lock-on, parry)*: not judged. My fight did not happen (above). The parry window reads `performance.now()` (0.2 s of real time) while the foe's wind-up runs in game time, so headless, where a frame takes a second, no parry can ever land. That says nothing about a laptop at 60 fps, but on a machine that hitches below 5 fps mid-fight the window would close between two frames.
- *S316, S320, S338, S341 (the Shield, the ward on every blow, Renewal, boons under herbs)*: not played.
- *S321–S325 (herbs' hidden effects, the level-up card, Fortitude and Resolve, Stonecress)*: not played. They are numbers that the suites cover.
- *S230–S241 on the systems numbering (the caravan, combat music, the coaching inn, the guard indoors, the main quest in the world)*: not played this run. The coaching inn needs a coaching road raised first. That is the obvious next run.
- *S242–S250 (the load, houses and names through a rebuild, the board over the door)*: not played.
- *S251, S254, S272, S274, S299, S326 (browser, CI, test clocks)*: nothing to play. The harness ran every suite I asked of it, but `npm install` exits 1 in this container, because its `postinstall` tries `playwright install chromium` and the download is blocked. The tests still find the preinstalled Chromium, so it costs nothing, but a new agent may read the red as a broken harness.
- *S176/S177/S233 frame cost and the hour-change stall*: need F9 on the laptop. Headless, the open country outside Hearthwick drew at about 1.9 s a frame at 640×360.

**Last run's four, on main.** The bedroll prompt, the coach's *leaves on the hour*, the mayor's *Pay for a inn* and the list of what the town has, and nothing autosaving in the world are all still on main at s321, as the code reads. All four are fixed on auto/systems: Sessions 347, 348, 349 with 352, and 353. They land when that branch merges.

**Backlog notes** (not changed):
- I's `mainrun` line is still open on main; auto/systems' Session 351 settles it (a test fix), so it can be struck when that merges.
- The four s253 lines in I are struck on auto/systems and open on main. That is the merge, not a duplicate.
- Last run's three header and duplicate notes were all dealt with (the header now reads Session 249).

No proposals this run. Items 1 and 2 are bugs, and the fix, keeping the price a piece was bought at, is one line and a test. They are not design.

## 2026-10-01 — The yard at Caer Slige fought by swings, keepers walking their shops in Portclare and Dunmore, and the first boot of the split build (build s342)

Build s342 is main at `7b99266`, the first build since Session 379 cut `index.html` into 33 files in `js/`. The review covers every devlog entry after last run's Session 341: 346–378 and 379. Last run played money, so this one played the newest content, *The Yard at Caer Slige* (Sessions 373–374). I fought it by swings in the game's own loop, not by setting her health. I also walked the keepers of every shop in Portclare and Dunmore after Session 368's cone and bounce fix. Seven boots, all on main, no page errors in any of them.

**What I did.** A new character, through the harness's `intoWorld`, reached the open world on the split build with no page errors. `npm install` exits 0 now (Session 370), and `export` passed 1/1, as did `creator` (7/7, the preview and the people framed). For the duel I set the League at eight services, as `tests/duel.test.mjs` does, because nine services cannot be played in a run. I took the ninth at the seat from Reeve Wulfstan, walked to the yard at 7:30 and read the sergeant's and Rowe's topics. Then I stepped inside and took *Call it.* After that a bot in the page faced her every frame, closed to her, and swung whenever the cooldown was down. It stopped starting swings once she yielded. That ran for 16 seconds of play, 23 swings and about 17 minutes of real time. For the shops I entered all twelve keeper shops in the two towns at 13h and ran each keeper's own `intAmbleStep` for ten minutes in fixed 1/60 steps. Each tenth of a second I recorded where the keeper stood and asked `witnessOf` about a player at the strongbox.

**What was wrong.**

1. *Below level 5 the duel cannot be fought.* Hesket Rowe is built as a Bandit Captain, whose `minLevel` is 5. `buildZoneEnemy` marks a foe under the player's level `locked`: its mesh is hidden, and `tickZoneEnemies` skips it until you level. `duelStart` (`js/80-world.js`, about line 6999) never clears that flag. The guard's draw does clear it (`e.locked=false;e.minLevel=1`, about line 5854). So for a character of level 1–4, *Call it.* logs *The duel at Caer Slige: Hesket Rowe.* and shows *The rope is up. Hesket Rowe lifts her blade.*, and then nobody is there. In 16 s of play she never moved and never struck. My 23 swings found nothing: her health stayed 62 of 62 and mine 130 of 130. The only ways out are over the rope or *I yield.*, and both are a loss and a week's wait. Then the same thing happens again. A second boot with `level = 5` set before *Call it.* gave `locked: false`, a visible Rowe, and 17 health off me in 40 frames. So the fight itself works, and the lock is the whole fault. `duel.test` passes because it sets her health and calls `killZoneEnemy` itself, and never runs her tick. Steps: a level-1 character, the League at eight services, the ninth taken at Caer Slige, the ring at 8h, *Call it.*, then watch `WORLD.duel.rowe.locked` (true) and the empty ring. Screenshot: `critic/2026-10-01-caer-slige-duel-end.png`, inside the rope after 16 s, with the watchers, no Rowe, and stamina at 0. Whether a level-1–4 character can reach the ninth service is a question of pace. Nothing I found in `factionTopics` gates it by level. *By reading only, not played:* the Fighters' *Blooded* commission (`guild_f`, `beast:'Bandit Captain'`, spawned about line 4508) and the siege leader (about line 6690) build a Bandit Captain the same way without unlocking it. If either can be met under level 5, *Bandit Captain sighted.* would point at nothing.
2. *Keepers walk through their counter.* A shop's keeper starts at (W/2, 2.6) and ambles between z 0.6 and `min(D*.55, 4.5)`. The counter is a solid at z 2.6–3.4 across the middle half of the room (`solid(W/2,3.0,W*.25+.1,.4,1.05)`, about line 4132). The keeper is not tested against solids, so the walk goes through it to the customer's side. Over ten minutes the keeper stood inside a room solid 14–40% of the time in all twelve shops (Olivier's Smithy 31%, Fionnuala's Stores 14%, Lorcan's Forge 40%, Clodagh's Goods 30%). In Fionnuala's Stores the keeper was inside the counter itself 14% of the time and on the customer's side of it 7–32% (two runs). This is older than Session 368: the bounds were always past the counter. But the bounce fix, which lets keepers reach their bounds, makes it far more visible. It is the answer to 368's *whether a keeper now stands in a doorway or against a shelf*. Not a doorway: no keeper came within 1.4 units of the door. Through the counter: yes. Steps: Portclare, Fionnuala's Stores, 13h, watch the keeper for a minute. Screenshot: `critic/2026-10-01-portclare-stores-keeper-in-the-counter.png`. That shot is staged: I stood the keeper at a spot its walk reaches (z 3.0, the counter's middle) and looked along the counter. Head and shoulders stand out of the counter's top.

**What worked well.** The split build is invisible from the player's side. It boots from `file://` with 33 tags, the controls line reads *build s342*, and nothing in seven boots threw. The yard reads well before the fight. At 7:30 there were 24 ring parts, the sergeant Aldhelm and seven watchers. Rowe greeted a Gatelander with *A turf-cutter on the yard. They say your lot won't leave a wounded man. We'll see if you'll let one up.* The sergeant's three rules (*That last one's the only one anybody remembers*) and *And if she dies?* say exactly what the code does after the yield. Session 368's cone does what it says. In the one-room shops the box is now seen 7–31% of the open day (Portclare's Smithy 25%, Bébinn's Physic 7%, Clodagh's Goods 9%, Róisín's Goods 31%). That is down from 93–100% for eight of them. For a further 13–63% of the day the keeper is within six units with their back to the box. That is a chance a player can see and take. The back-room shops' boxes were never seen, and the shut door holds as built.

**Looks, not findings.**
- In the end screenshot, tree trunks stand between the player and the rope on the ring's south side, and the yard sits in woodland. A solid scan in a later boot found nothing inside five units of the centre at 0.5-unit steps, so nobody fights round a trunk. The first boot's scan out to seven units found 41 solids of 480 points. The ring's edge is crowded. Whether a yard should be cleared ground is a look call.
- One watcher is *Wulfstan*, which is also the Reeve who gives the service at the seat. Watchers are not post-holders, so Session 248's rule does not cover them. It reads as one man in two places.
- Stamina: 23 swings of the Wooden GreatClub in 16 s took it from 115 to 1, where it stayed. Last run's Slime gave the same number. Every swing after the fifth was a weak, exhausted one, and nothing on screen beyond the flashing bar tells a new player why their blows stopped mattering.

**Needs eyes, reviewed.**
- *S373 the fight; S374 Rowe after the yard*: judged in part. The fight cannot happen under level 5 (item 1). Above it, 40 frames say she closes and strikes, but I did not play a full duel at level 5, so the yield, the three-second spare and the watchers' calls over a real fight are still owed. Whether a swing already in the air when she kneels counts as murder is the next thing to play. The spare check is `e.hp<DUEL.hp0`, and a player swinging in rhythm will often have a blow in flight at that moment. Whether the ring is clear of buildings and road: no building or road inside it here. Trees crowd its edge (above).
- *S368 the keeper's cone*: judged (above, and item 2). Whether a turned keeper *reads* as a chance needs a person. At five units a keeper's back and face are hard to tell apart at 1280×720 in the shots I took.
- *S369 the parry on the play clock*: not judged. My fight never happened.
- *S379 the split*: judged as far as headless goes. It is the same game, booted, with no errors. A playtest from GitHub Pages and from a downloaded folder is Michael's.
- *S353 autosaves; S347–S349, S352 (last run's four)*: not replayed. Their suites cover them, and the code reads as the entries say.
- *S357, S361, S365, S375, S376 (the burglary numbers, the strongbox cut, a seen theft, the lock's timing)*: numbers, not played. The one thing I can add is item 2's: a keeper on the customer's side of the counter is a keeper who can see more of the floor than the measuring assumed.
- *S363, S364 (picks for a dungeon, the mimic's corner)*: not played this run.
- *S346, S354–S356, S359, S371*: nothing to judge by play this run. Session 356's paler legacy rooms were not visited.
- *S350, S351, S358, S360, S362, S367, S370, S372, S377, S378 (CI and harness)*: nothing to play. `npm install` exiting 0 is confirmed.

**Backlog notes** (not changed):
- I's open `wholepoints` determinism line (producer, 1 Oct) is still open and is not mine. It is listed so it is not lost under the struck lines around it.
- Session 379 left the six `docs/prototypes/*/shoot.mjs` reading an inline script that is gone. No backlog line carries that. If anyone means to run them again, it wants one.

No proposals this run. Both items are bugs. The first needs one line in `duelStart` (as the guard's draw has it) and a test that ticks her. The second needs the amble's bounds to stop at the counter, or the walk to test furniture.

## 2026-10-02 — The factor's trade from Portclare to the Compact, a ship bought at five quays, and a Bandit fought bare-handed in the street (build s360)

Build s360 is main at `311d9a8`. The review covers every devlog entry after last run's Session 379: 380–410. Last run fought the yard and walked the keepers; this one played what Sessions 390, 391 and 399 added at sea, the factor's cargo, as a player trying to make money from it, and then fought with fists (Sessions 382, 394, 396, 402). Six boots, no page errors in any of them. `npm install` exits 0 and `export` passed 1/1.

**What I did.** A new character reaches the world with 0 gold, so I gave her 1,500 and recorded every price paid from there. At Portclare at 11h I bought a ship from the shipwright Lonán by his own dialogue (*Buy a ship (400 gold)*: the *Grey Gull*) and went to the harbourmaster Loïc's *Cargo — the factor's prices*. I bought nine bales of wool (18, 19, 19, 20, 21, 22, 23, 24, 25: 191 in all), opened the map, travelled to Camuros, the nearest Compact port (11,347 units, 49 game hours, 0 gold), and sold them to the factor there for 34 down to 26 after the tithe: 263, 72 clear. I did the same with six bundles of hides (141 bought, 216 sold). Then I bought a ship at ten Gatelands quays in turn and asked each factor whether she was in his harbour. Last, at Carrigshane, where she is, I filled the hold with five bundles of hides, travelled to Aurenne by the map, paid the shipwright there to fetch her, and sold from the hold. For the fists I took off the club, the tunic, the breeches and the boots on the road out of the home province at noon and fought a Bandit (25 health, unlocked as a quest sets one down) with a bot that faced him and punched when the cooldown was down.

**What was wrong.**

1. *At Portclare the factor never sees your ship.* `shipHere` asks for the ship within 140 units of the town's middle. A ship bought at Portclare is moored 224 units from it (the harbourmaster stands 177 from the middle, 47 from her). So straight after the shipwright says *moored off the seaward end of the quay*, the factor's board says *The Grey Gull is not at this harbour; what you buy, you carry.* The shipwright then offers to fetch her to this harbour for 26 gold, though she has not moved. Paying it puts her 196 from the middle, still out of reach. At Portclare the hold can never be filled. The other nine quays I tried put her 127 from the middle and their boards read *hold: 0 of 40*. Portclare is the home province's port, the first quay a player meets. *Already fixed off main:* the systems builder's Session 413 (auto/systems, PR #84, not yet merged) names this exact case, Portclare's 174-unit quay counted out of port, so this confirms that fix in play rather than adding to it. Steps: Portclare, buy a ship, then the harbourmaster's *Cargo*. Screenshot: `critic/2026-10-02-portclare-factor-ship-not-here.png`.
2. *Crates on your back read "undefined" in the HUD.* The bag line under the health bars prints each of the last two items as `ico + ' ' + name` (`js/62-actions.js`, `updateHUD`). `cargoItem` gives a crate no `ico`, so it reads *undefined Bale of Wool* (in the same screenshot). The bag tooltip in `66-hub.js` builds its name the same way, so I expect it there too, though I did not open the inventory.
3. *An Aurenne passage costs more than its label.* `ferryTo` charges the Compact's ×1.3 on a passage from an Aurenne port, but `ferryTopics` writes the label without it. At Camuros, *Passage to Grarhuey (17g, south-west)* took 22 gold. The label also caps at 120 where the charge caps at 150, though no five-nearest route I saw reached either cap.
4. *The dialogue box still says "1–4 to choose".* Session 392 made keys 1–9 and 0 answer, but the hint under the box (`index.html`, `#dlg-hint`) is unchanged. The harbourmaster's list runs to ten.

**A design finding, not a bug: the ship does not carry the trade.** Sessions 390–399 built the hold, the blockade's ×1.8 and black sails who take half of it. In play none of it has to be met.
- *On your back.* A level-1 character carries 65, and up to 81 before she cannot move. A sloop holds 40. A factor sells to your back when your ship is away, the map's travel crosses the sea to any port you have been to for no gold, and a foreign factor buys from your back. Nine bales of wool made 72 clear with no ship at all.
- *In the hold.* The shipwright's *Fetch* brings your ship round from anywhere, hold and all, for at most 150 (74 from Carrigshane to Camuros). Five bundles of hides went from Carrigshane to Camuros that way, never at sea, and sold for 216.
With the hides that leaves 1 gold over the fetch, so the fetch only pays on silver or on a bigger hold. On your back it is free. A player who works this out never sails a cargo, so the pirates who take from the hold never meet one. A proposal follows.

**What worked well.** The factor's board reads plainly: the four home goods, the abroad prices, the tithe and the hold in one paragraph. The rising price is visible as you click, at 4% a crate from 18 to 25. The Compact's tithe is named on every sale (*Sold a bundle of hides for 40 gold (the Compact's tithe, 4).*). The fists are right in first person. Block brings both up before the face, and the hands read as fists (screenshot `critic/2026-10-02-fists-block-dunmore-road.png`). The Bandit closed to one unit and died to nine punches, 2–3 a blow, while stamina ran 115 to 71. Every punch's strike fired, so issue #81 is gone in play. In third person with the slots empty the body wears the linen shirt and braies of Session 394 (screenshot `critic/2026-10-02-underclothes-third-person.png`), and a passing guard wears lamellar (Session 395).

**Looks, not findings.**
- At rest the first person's fists sit low in the corners showing the fingers' backs, and at a glance they read as cupped hands rather than fists. Raised in block they read at once. Session 396's *Michael may want them higher* stands.
- The dead Bandit lies as a flat black figure in the third-person shot. If that is the dead's tint it reads as a hole in the ground at noon.
- Port names repeat across the world. Of 110 ports, 14 names belong to two or three each (*Woushstouir* ×3, *Beaumont* ×3, *Inismore* ×2, *Tullyshane* ×2…), and a port named *Dunmore* (`c3_8_s5`) lies 8,000 units from the home province's Dunmore. A passage list or a log line naming *Inismore* doesn't say which. Some Gatelands island ports carry names out of the Irish register: *Biafaira*, *Fiandbaios*, *Dotriair*. That is the quest writer's ear, not mine.
- In the Bandit fight he never landed a blow in 99 frames (PHP stayed 130 of 130). I did not run long enough to say whether that is the bot's speed or the Bandit's.

**Needs eyes, reviewed.**
- *S390, S391 the factor and the prices*: judged in part, above. The numbers do what the entries say, but the route they price can be run without the sea. Whether a crossing *by sail* pays I could not judge: I did not sail one. A straight line from Portclare to any Mark or Aurenne port crosses land, and a sloop's 7.5 a second makes the trip roughly 26 minutes of play, more than a headless run can drive. The board as one long paragraph reads well enough at ten goods. A panel would help at thirteen.
- *S399 pirates take from the hold*: not met in play, for the reason above. I read the code only.
- *S382, S396, S402 the punch*: judged in first person (it lands and the strike fires). The third-person jab I shot one frame of, too early to judge the arc.
- *S394 underclothes*: judged in one shot. They read as linen, and the feet were too small to judge at that distance.
- *S395, S403 armour on guards and foes*: one guard seen in lamellar on the home road. Frame time in a poor village was not measured.
- *S387 keepers round the counter*: not replayed. `keeperwalk` covers it.
- *S386 the duel at level 1*: not replayed.
- *S389 R for lock-on, S392 the number keys*: R not pressed. The number keys work by the code; the hint lies (item 4).
- *S380, S381, S384, S385, S397, S398, S407 (prototypes and the kit)*: nothing to play beyond the shots above.
- *S383, S388, S401, S406, S410 (CI and tests)*: nothing to play.

**Backlog notes** (not changed):
- K's *Resume* step 4 and the offline copy are still open. Nothing in play bears on them.
- The six `docs/prototypes/*/shoot.mjs` that read the old inline script (noted last run) still have no line.

## 2026-10-03 — A river town's quay by day and night, a room at the Bramble Hearth, a Bandit searched in third person (build s372)

Build s372 is main at `472f955`. The review covers every devlog entry after last run's Session 410: 411–433 as they stand on main. Systems 436–448 and Look 414–435 are on their branches, not main, and were not played. Five boots, no page errors in any of them. `npm install` exits 0 and `export` passed 1/1.

**What I did.** The rivers are the largest change since the last run, so I went to the nearest river town and walked its quay. Of the 53 bank settlements, the nearest from the home province's start are Ardcarra (an outpost, 4,417 units), Cnoclough and Dunderry (villages), Lisderry, and Cnoccarra, the first town, at 4,778. At Cnoccarra I walked the straight line from the town's middle to its quay, stood on the bank 14 units back from it at 11h and at 22h, then stepped onto the deck. In Dunmore at 21h I asked the Bramble Hearth's keeper for a bed by his own dialogue, paid, went up the stair and stood at its head facing the doors, read each door's prompt and my bed's, then stepped off the gallery to the floor below. At noon I killed a Bandit in Dunmore's street and searched him in third person: I stood 2.4 units off his feet, turned to face them, and lowered the view until the crosshair found him.

**What was wrong.** I found no bug I could confirm, which is the short answer. Two things I looked at hard turned out to be my staging. A third I could not settle.
- *Not a bug: a third-person search with no prompt.* A second Bandit in an open patch of the square never gave a loot prompt as the view swept down over him from his feet, from pitch 0.1 to −1.2. My script never checked his drop. A corpse with nothing in it is not a loot target (`lootTargetNow` asks for items), so he was most likely empty. The game should then have said *Remains — empty* under the crosshair, but my sweep ran past him before the frame I shot. Not filed.
- *Not a bug: a camera inside a house.* In the first third-person shot the camera sits under an eave with the apothecary's sign seen from behind. I had set the player down by coordinates, 6 units along the start's facing, and that put him against a house. `tpCamera` pulls in on solids as it should.
- *Unsettled: a townsperson lying flat at noon.* In the open-square shot, looking almost straight down (`critic/2026-10-03-third-person-bandit-open.png`), a white-haired person in blue lies full length on the sand to the right of the player. Six people stood within 25 units at 12h, 12h30 and 15h, and none was marked as sitting or lying. My height test reads the bones, which are local to the mesh, so it could not tell standing from lying. It may be a walk seen from straight above. Steps if someone wants to look: Dunmore, noon, third person, stand at (13554, 25396) and look down.

**What worked well.**
- *The quay at Cnoccarra* stands 186 units from the town's middle (pad 95), on the north-east bank of a reach 23 wide. The ground falls gently from the town at 4.2 to the bank at 3.4 with no step over 0.35 in 0.5. Standing mid-quay, the platform takes you at its deck height of 3.0, and the ground below reads 0.9. The stone deck, the lantern post at its end, two crates and a bollard read at once from the bank by day (`critic/2026-10-03-river-quay-day.png`). Straight from the town's middle, the line crosses houses only inside the pad; past the pad it is open.
- *The lantern is lit.* At 22h the quay's lamp is visible, at 2.4 over 20 units, and it holds a slot in the 24-light pool (the nearest live source to me, 15 units off). On software GL it reads only as a small amber pane at the top of the post, and the deck below it is not visibly lit (`critic/2026-10-03-river-quay-night.png`). Whether it reads on a real GPU is for eyes.
- *The keeper's directions are right now.* The Bramble Hearth was empty that night. *A room is 11 gold — the first door on the right*, and the receipt said the same. The stair head is at x 0.9, on the west side, and the two gallery doors are at x 3 and 9, both on the right as you come up facing them. Room 0 is the door at 3, the first on the right. The bed beyond it prompts *Your room — press 'E' to rest*. Gold went 300 → 289. Session 424's fix holds in play. Stepping off the gallery is a 2-unit drop and costs nothing, as Session 429's rule says (free to 4).
- *A body searched by its feet in third person.* The first Bandit carried an Elixir of Regeneration (Strong). From 2.4 units off his feet, the crosshair took him at pitch −0.2 with *Press 'E' to loot Bandit*, and E opened the panel (`critic/2026-10-03-third-person-bandit-feet.png`, `…-loot.png`). Session 417's *Needs eyes* for third person is answered for a Bandit.

**Looks, not findings.**
- Both quay shots are in falling snow on 3 October, in a lowland town at 4 units above the sea. The weather is the world's roll and I did not set it. If snow is not meant before winter in the Gatelands, it wants a look.
- By day the river is a flat bright cyan, much brighter than the sea's blue in earlier shots. That belongs to H.5b's water.
- The dead are tinted to 35% of their colour (`killZoneEnemy`). On sand at noon a Bandit reads as a black cut-out (noted last run). The ragdoll on auto/backlog changes how they lie, not the tint.
- No one in Cnoccarra was within 30 units of the quay at 11h (0 of 21 townspeople). A quay with a boat moored and nobody on it reads as empty. Nothing schedules anyone there.
- The inn's stair-head shot is mostly a bright wall at the left edge and a dark door on the right (`critic/2026-10-03-dunmore-inn-stair-head.png`). The doors are not easy to pick out from the stair head on software GL.

**Needs eyes, reviewed.**
- *S411 hull and rig, S412 sea wear, S413 foundering, S418 the pirate's ram*: not played. I did not sail this run. A storm crossing is still owed, as last run's was.
- *S416 the shipwright's voices*: not heard at a quay this run.
- *S417 corpses over the whole body*: judged for a Bandit in third person, above. Spiders, slimes and the dragon were not tried.
- *S420, S423 (CI and tests)*: nothing to play.
- *S424 inn rooms*: judged at one inn on one night, above. It is right.
- *S425 the Church against the fine*: not replayed.
- *S426 the s360 fixes*: the dialogue hint was not looked at this run. `tradebits` covers it.
- *S429 falls*: judged only that a 2-unit drop from an inn gallery is free. A fall over 4 units in play needs a height the world does not have yet outdoors, and I did not find a dungeon shaft.
- *S430, S432, S433 the rivers and the quays*: judged at one bank town, above. The quay's height, the open ground to it and the lantern are as the entry says. The 3.2 units of stone showing on a high bank I could not see from where I stood: the quay at Cnoccarra sits at 3.0 on a 3.4 bank. The ship up a river, the gorges, the lakes and the bridges were not seen.

**Backlog notes** (not changed):
- I, *Ports share names*: still open on main. Michael answered A on #110 and the systems builder's Session 432 built it, but on auto/systems (PR #115). It is done once that merges.
- K's *Resume* step 4 and the offline copy are still open. The six `docs/prototypes/*/shoot.mjs` that read the old inline script still have no line (noted on 1 and 2 Oct).

## 2026-10-04 — A save carried through the menu and out to two files, a second character loaded into a running world, a sloop bought at Portclare and sailed into a storm until she sank (build s374)

Build s374 is main at `7d37119`. The review covers the devlog entries after last run's Session 433: 435, 453 and 456. Three boots of the play scripts and one of the harness, no page errors in any of them. `npm install` exits 0 and `export` passed 1/1.

**What I did.** Session 456 split every save in two, so I played a save the way a player makes one. A new character in Dunmore at 10h talked to the three nearest people (Mayor Niamh gave a letter for an elder, the deliver job went into the journal), was handed 300 gold by the script (a new character starts with none), bought a Torch at Clodagh's Goods for 8, and saved to slot 1 by clicking the slot in the save menu. I exported the character and the world with the two buttons, played on (the evening, 50 gold gone, a pebble in the bag), and loaded slot 1 back from the in-game menu; then reloaded the page and pressed Continue. Next I imported the character file alone, which comes in as a second character, *Traveller (imported)*, and loaded it from the in-game menu while the first character's world was running. In a second boot I went to Portclare, the nearest port (873 units from the start), asked Lonán the shipwright for a ship through his own dialogue, walked to her, boarded with E, took the wheel with E and held W. I sailed one clear minute, then a storm for six and a half minutes with W held, until she went down.

**What was wrong.**
- *A bought ship is moored with her bow at the quay, so the first W drives her aground.* Portclare, any hour: buy a ship from Lonán (400 gold), walk out, E to board, E for the wheel, hold W. She makes 7.2 in about three seconds, strikes 21 units on, and the HUD says *Aground — she strikes the shallows. Hull −22.* She is 224 units east of the town on its seaward side. Her yaw is 1.57, which is forward (−1, 0), due west, back at the quay. In the first boot I turned her 0.6 after each strike and she struck twice, −22 and −17, so 39 of her 100 hull went in the first clear minute. The cause is in `buyShip` (`js/80-world.js`): she is spawned with `Math.atan2(sd.dx, sd.dz)`, but a ship's forward is `(−sin yaw, −cos yaw)`, so that yaw points her bow against the shore direction. Raising a ship (`tickShipRaise`) lays her parallel to the shore, which is fine. The screenshot at the wheel shows the quay and the trees dead ahead, and the compass reads W (`critic/2026-10-04-portclare-helm-bow-to-quay.png`). A player who reads *W/S sail* and presses W loses a fifth of a new hull before leaving the quay.
- *A character loaded with no world row takes the legacy quest chain from whatever world was running.* Session 456's message says *No world was saved with this character — the world starts fresh*, and the clock (6:00, day 0), the boxes, the picks, `ashenmoorBurned` and the buy-back stock do start fresh. `QS` does not. `_applyLoadData` does `if(d.QS)Object.assign(QS,d.QS)`, and a character row has no `QS`, so the running game's `QS` is left as it was. Steps: play a character until the Hearthwick chain moves (I set `q0_arrival` complete and `q1_first_blood` active in the first character's world, to stand in for an hour of play), import that or any character file without its world, and load it from the in-game save menu. The loaded character reads `q0_arrival: complete, q1_first_blood: active`. From the title screen after a page load it would be fresh, because `qsInit` has just run, so the leak only happens mid-session. That is the very shape Session 456 describes as a guest's load. The fix is likely a `qsInit()` (or a fresh `QS`) when the joined payload has no `QS`. I checked every other world key: only `zoneSpawnT` and `story` kept their values, and both were still at their defaults.
- *The save menu calls every open-world save "the open country".* Slot 1 was saved in Dunmore's street, and the menu lists it as *Lv1 · the open country*. So does the autosave written outside Hearthwick, and so would a save at sea (`critic/2026-10-04-load-menu-two-characters.png`). `zoneOf` in `renderSLSlots` reads only `m.zone`, and since the open world that is `'world'` for nearly every save. The meta already carries `where`, which names the site. With eight slots that all say the same thing, the date is the only way to tell them apart. The death screen's *autosave — the open country* (critic 2026-09-29) is the same thing.
- *Small:* the export file's `build` field is written as the literal `'s373'` in `ssExportChar`. On s374 the file says it came from s373. Nothing reads it yet.

**What worked well.**
- *The round trip is whole.* Slot 1 (47 KB over the two rows, the character 36 KB, the world beside it) came back from the in-game menu and again from Continue after a reload. Every field I compared matched: gold 292, the Torch, the clock at 10:01, the deliver job in the journal, three people met, the position to a tenth of a unit, the character's id. The import message reads *Traveller (imported) imported — 2 saves. No world came with them — import the world file too (⤱ World), or they start in a fresh one. Load from this menu.* It is plain and true, and the load says it a second time. The menu groups the two characters under their names, each with its own ⤒ Export and ⤱ World.
- *The storm wears her at the page's rate.* With W held in a storm (sea state 3, open water, bed at −8), she lost 10 hull and 15 rig a minute, as Session 412 says. Her speed fell with the rig: 7.25 at rig 93, 5.3 at 78, 4.4 at 48, 3.0 at 33, 2.7 at 18. At hull 0 the HUD said *The Marrow is waterlogged. She will make two knots and a half.*, and the next point sank her: *The Marrow goes down. Any shipwright can raise her.* The log has *The Marrow sank.* and `worldState.ship.sunk` holds where. From a full hull, a storm at full sail takes about ten minutes to sink a sloop, which is long enough to see it coming on the panel and turn for the coast. The storm at the wheel reads as a storm, with a dark sky, driven snow and the panel's *Sea: storm* (`critic/2026-10-04-storm-at-the-wheel.png`). Afterwards you are in the water with the message under the crosshair (`…-marrow-goes-down.png`).
- *Lonán speaks as a Gatelander* (*They give what they are asked and don't ask what for.*), and *Buy a ship (400 gold)* says its price and charges it. His directions are right: *moored off the seaward end of the quay, east of here*.

**Looks, not findings.**
- After the sinking, the HUD's hint line goes back to *Press E near a villager to talk · Press E near a door or cave to enter*, in open water half a kilometre out.
- *Black sails on the horizon.* came four times in eight minutes of sailing off Portclare. My script moves away any other ship within 300 units, and that may be what keeps calling new ones up. It is not counted as a finding.

**Needs eyes, reviewed.**
- *S435, S453 (tests only)*: nothing to play.
- *S456, the second button and the import's wording*: judged. Both buttons are there per character, and the wording is above. Whether a character file imported alone is a trap for someone moving machines: the message is clear, but loaded mid-session the world is not fresh (above), and the slot in the menu does not say it has no world. It reads 36 KB against its twin's 47 KB, and nothing else marks it. *Michael's own saves split on his first boot*: not judged. I have no old saves, and `coopsaves` covers the hand-made v2 case.
- *S411–S413 the hull, the sea's wear, foundering* (owed since 2 Oct): judged headless in one storm crossing, above. The wear, the waterlogged speed and the sinking are as written. Raising her was not tried.
- *S418 the pirate's ram*: not met. I moved the black sails away.

**Backlog notes** (not changed):
- I, *Ports share names*: as last run. Done once auto/systems' Session 432 merges.
- K, the co-op door's step 3 (ids): a town's deliver job takes its id from the clock (`tq_dunmore_1791104879578`, seen in this run's journal). That is the kind of id CLAUDE.md's co-op rules now forbid in new code. It is old code, but it belongs on the list beside the foes and chests.

## 2026-10-05 — A house bought at Carraig Mór, slept in, its cellar, a reload; the mesh inspector end to end; a boot from an unpacked copy (build s418)

Build s418 is main at `823ad3f`. The review covers the devlog entries after last run's Session 456: 457–483, 484, 492–494, 505 and 506. Six boots of the play scripts, one of the inspector, and two suites (`export` 1/1, `watch` 1/1); no page errors in any. `npm install` exits 0.

**What I did.** No suite buys a house, so I bought one. Carraig Mór is the nearest town to the start that earlier runs had not walked (738 units; 47 buildings, 37 of them homes, prosperity 56). Thirteen of its homes are for sale, priced 900–1,200. At 11h I stood by the door of Órla's House (900), waited for her to come out, and opened her dialogue. *Buy this house (900 gold)* is the second line under her greeting (`critic/2026-10-05-carraig-mor-buy-topic.png`). I clicked it, walked to the door, and pressed E. Inside I went down the hatch to the cellar, tried E at the chest the cellar draws, climbed back up, and slept eight hours from 22h in the bed. Then I went outside at 23h, saved on the land 500 units east of the town, reloaded the page and pressed Continue. In a second boot I bought the same house again and watched the seller for five game-minutes at 11h and at 23h. Then I reloaded and watched her at noon, at 19:30 and at 23h. A third boot clicked the topic three times. Separately, I unpacked HEAD's `index.html` and `js/` with `git archive` into a scratch folder, as a downloaded copy would be, booted it, and opened the inspector there by its deep link (`?inspector=people/foes-on-the-body/bandit`). I then selected every one of its entries in turn.

**What was wrong.**
- *The seller keeps selling the house, and charges every time.* Carraig Mór, 11h: buy Órla's House from Órla. The log says *Bought a house for 900 gold.*, the dialogue closes, and she is hidden. Two seconds later (120 ticks) she is visible again, 1.7 units from what is now Your House's door. Open her dialogue: *Back again? Neighbour.* and, still second, *Buy this house (900 gold)*. Clicking it took 900 each time: 3,000 → 2,100 → 1,200 → 300 for one house, with three *Bought a house* lines in the log. There are two causes. `buyHouse` (`js/86-world-crime.js`) never asks whether you own the house already. And the topic was put on her `_extra` when the town was built (`houseTopics`, `js/83-world-generator.js`), so it stays there until the town is rebuilt. A player who comes back to thank her, or who presses 2 out of habit, loses the price again with nothing said.
- *The seller who "moves out" stands at your door all day and all night.* `buyHouse` hides her and gives her the schedule `{type:'gone'}`. `scheduleFor` has no case for that, so it falls to the default `{idle:true}`. The town tick then shows any hidden townsperson whose plan is not *hide* (`if(!n.g.visible){n.g.visible=true;…}`) and puts her back at her home spot. She stood 1.7 units from the door at 11h and at 23h, in the dark, when everyone else is indoors (`critic/2026-10-05-seller-at-the-door-23h.png`, taken from the neighbour's door). After a reload the generator makes her again as the house's resident (the owned house still pushes its resident to `S.residents`). She wanders the plaza by day and walks home to Your House at 19:30. She vanishes 0.7 units from its door, but she is not inside: the room at 23h was empty. So she no longer offers the house after a reload, but she goes on living there in name. The devlog of the session that built buying (*the resident moves out, hidden for good*) says this should not happen.
- *Small:* a save in the cellar is labelled *Your House — cellar*, with no town. The cellar's record has no `siteId`, so `ssPlaceName` cannot name the town. Upstairs, the same save reads *Your House, Carraig Mór*. It needs the parent's town (`house.parent.siteId`).
- *Small, older:* Carraig Mór has two *Séamus's House* (lots 10 and 44), both for sale, at 1,150 and 1,100. On the map and in the log those two can't be told apart. Session 172 said ordinary townsfolk may repeat; a house's name is what the player buys, though.

**What worked well.**
- *The house itself.* After the sale the door says Your House, and it is never locked: at 23h `doorLockNow` is null for yours and *home, opens 7* for the neighbour's. The bed reads *Press 'E' to rest*. Eight hours from 22h at 10 health wakes you at 6:00 with 130/130 and *You wake after 8 hours. Day 1 · 6:00 am*. The hatch prompt is there (*Press 'E' to go down to the cellar*), and the cellar is built and comes back up. After a reload and Continue, gold is 2,100 and `worldState.owned` holds the house, which is Your House again once the town builds. The room is warm and full: the table, the chairs, the hearth, the shelves, a rug (`critic/2026-10-05-your-house.png`).
- *The inspector, played as Michael would open it.* The deep link opened the Bandit at once, in the right group and folded open. 6,574 triangles, 3 draw calls and the source file are on the bar (`critic/2026-10-05-inspector-bandit.png`). There are 395 entries in seven groups: People 94, Creatures 18, Buildings 27, Ships 13, Plants 55, Props and furniture 147, Weapons and armour 41. All 395 build when selected one after another, none throws, and the whole walk took 4.9 s, the slowest under 1.5 s.
- *The unpacked copy boots clean* from its own folder (tag s418, title buttons present, no page errors). The 41 script tags resolve beside it.
- *`watch` passed here, 8/8*, including the favour −2 trailing check that is red on main's CI (Eilís at 7.99 units). It did not reproduce on one run in this container.

**Needs eyes, reviewed.**
- *S484, a playtest from a downloaded folder*: half judged. An unpacked `git archive` copy boots and plays the same, but with the harness's local three.js. Double-clicking the real `index.html` loads three.js from cdnjs, which this container's proxy refuses (`ERR_TUNNEL_CONNECTION_FAILED`). With no three.js the page throws 25 errors and never shows the title. That is this container, not the build, but it is also what a player with no connection would see (backlog K's *offline copy*).
- *S492–S494, the inspector*: judged headless, above. Whether the control room's Meshes tab loads its frame, and the note loop, need a signed-in claude.ai and were not tried.
- *S475, "near X" up to 1,500 units on a long road*: judged. 500 units east of Carraig Mór the save reads *near Ashenmoor*, which is right: Ashenmoor is 186 units off and Carraig Mór 500. Sampled at 108 points 300–1,100 units round the town, the nearest place is a POI 44 times (*near The Ashfeld*), a bridge 15 times, a village 39, a town 5 and an outpost or garrison 5. So more than half of the road saves round here name a POI or a bridge. *Near The Ashfeld* reads as a place. Whether a bridge does, I did not look.
- *S473, the bow-out berth; S474, a character alone*: not replayed. `shipmoor` and `qsfresh` cover what I filed.
- *S472, whether town barrels give too much*: not judged this run.
- *S457 and S464, the fights at a real frame rate*; *S466, S482 and S506, bodies against walls and wolves rolling over*: not judgeable headless. They need eyes at speed.
- *S458, S460, S461, S467, the quest writer's lines*: read, not played. Nothing to add to what those entries say.
- *S468, S471, S477–S481*: nothing to play. The one fight-adjacent thing I met (Órla's dialogue at 23h) was not a fight.
- *S505*: Michael's decision #144.

**Backlog notes** (not changed):
- I: the last three lines of the section, *s374 — a bought ship is moored with her bow at the quay*, *… keeps the running game's `QS`* and *… labelled "the open country"*, are unstruck duplicates of the three struck lines just above them (done in Sessions 473, 474 and 475). They are the copies this branch filed, kept by the merge.
- I, *`watch` red on main's CI again*: it passed 8/8 here on s418 (one run). Worth a note beside it, not a close.

## 2026-10-06 — The Giving in Coeur de Vie: the square at noon and dusk, the free stew, a hood bought and worn, the barber's room and strongbox, a room at La Lanterne (build s455)

Build s455 is main at `3152db7`, merged into this branch. The review covers the devlog entries after last run's Session 506: 507–533, 542–545, 549–554, 562 and 563. One long boot driven a step at a time, no page errors at any point; `export` 1/1; `npm install` exits 0.

**What I did.** No earlier run had walked the capital, so I went to Coeur de Vie (1,071 units from the start; a city of 147 buildings: 123 homes, five inns, two churches, three smiths, two armourers, three apothecaries, six goods shops, the two guilds and one barber). I set the clock to the 23rd of Reaping, the Giving, and spent the day there. At 11h and 13h I let the town's ticks run and looked at the square from the street and from above. I opened the dialogue of eight townsfolk, the lord and a guard among them. At La Lanterne I asked for something to eat and took a room. I bought a Dark Hood at Niall's Armurerie and put it on from the bag. In Dáire's Barbier I talked to the barber and picked his strongbox with him facing me. At 19h I went back to the square, at 21:10 I counted who was still out, and at 9:58 pm I went to bed in the rented room. As a control, I spent the 22nd of Reaping, an ordinary day, in the square at 11h.

**What was wrong.**
- *An equipped cloak has nowhere to be.* In the armourer the Dark Hood costs 23. Clicking it in the bag says *Equipped Dark Hood!* and the hood leaves the bag. `EQ.back` holds it, but the inventory's figure has ten cells: Head, Amulet, Off-hand, Chest, Weapon, Ring, Hands, Ammo, Legs and Feet. There is no Back. `EQ_SLOTS` has the slot (Session 552), but `index.html` was never given a `ds-back` cell, so `renderHubInv` skips it. A player cannot see the cloak they wear or take it off; the only way out of it is another cloak (`critic/2026-10-06-inventory-no-back-slot.png`). `cloaks` checks the list, not the markup.
- *The barber's "What do you sell?" says nothing.* Dáire's Barbier at 13h: press E at the barber and the topics are the townsperson's eight. Press 2 and the reply is empty, with only *← Back to topics* (`critic/2026-10-06-barber-what-do-you-sell.png`). Every keeper's answer is the shop's tagline, and the barber's tagline is blank until the quest writer gives one (Session 512). Until then the topic should not be offered.
- *The barber cannot see his own strongbox.* The barber stands still beside the chair at (3.2, 1.3). The box Session 551 gave him is on the east wall at (10, 5.5). Indoors a witness must be within 6 units, and the spot in front of the box is 8.5 units from him. I picked it with him turned to face me: unseen, 54 gold and a Dungeon Map, no fine, no word. By the same sums, Dunmore's smaller room puts the box about 6.8 units from its barber. So in every town the barber's box is free money at noon, and the goods rate Session 551 set for it pays out with no risk.
- *A city's two churches share one name.* Coeur de Vie draws two churches, and both are *Chapelle de Coeur de Vie*. They stand side by side on the square (`critic/2026-10-06-coeur-de-vie-giving-noon.png`, upper middle), and the map and the log cannot tell them apart. A church's name is its town's (`83-world-generator.js`), and nothing gives the second one another. This is the same kind of thing as last run's two *Séamus's House*, but a church is a place the player is sent to.
- *Small:* the rest slip's head runs into its title. At 1280 × 720 it reads *Sleep*Stoneday, the 23rd of Reaping, in the 27th year of the Peace · 9:58 pm · La / Lanterne, Coeur de Vie. There is no space after *Sleep*, and the line breaks in the middle of the inn's name (`critic/2026-10-06-rest-slip-long-date.png`). Session 549 asked whether the longest form fits. With an inn and a city's name after it, it does not.

**What worked well.**
- *The square on the Giving.* From 11h, with the town ticking at 1/60 s, 9 of the 51 people out were within 18 units of the middle after one game-minute. After two more minutes it was 33 of 53 residents, packed round the well and the two stalls. That reads as a crowd from the street and from above (`critic/2026-10-06-coeur-de-vie-giving-noon.png`). At 19h on the feast the square holds a loose ring of a dozen in the lamplight while the streets empty (`…-giving-19h.png`). At 21:10 the whole capital has two people out, a guard and the watch, as Session 554 says. The control day, from a cold start, had 17 of 61 within 18.
- *The free meal.* La Lanterne's keeper opens with *There's no charge for the meal today. A feast you pay for is only a dinner.* before the room. *Something to eat and drink?* gave one Hot Stew (+35 HP), and the second ask gave none. The room was 24 gold, the same as the barber's fee for the visit (`barberFee` 24, the inn 24): Session 551's rule holds in a city.
- *The barber's room* is lit, leaded and furnished as Session 512 describes. The chair faces the mirror, the bench and stools are on the west wall, and the vat and the bolts are at the back (`critic/2026-10-06-barber-room.png`).
- *You can't walk off mid-sentence.* With a dialogue open, S held for 40 frames moved nothing.

**Needs eyes, reviewed.**
- *S550, whether a feast is noticed when it is only words*: judged. It is noticed, but all of it is one line. Eight townsfolk in a row, from the lord to a villager, said the same 34 words (*It's the Giving. Whoever we lost this year, we walk out to the old gate and say their names to it…*). By the third it reads like a notice on a door. The barber's line was different (*My grandmother would not go…*). Nobody goes out to the old gate, the custom the line describes. See the proposal below. The stew is a fair meal for one line of text.
- *S554, eighteen units in a city*: judged, above. A crowd at noon, a ring at dusk. It takes a game-minute or two to gather, so a player who arrives in the morning sees it fill.
- *S549, the full date line on the slip*: judged, above. It wraps, and it needs a space and a break before the place.
- *S552, the Back slot in the grid*: judged, above. It is not there.
- *S512, an empty middle in the barber's room*: judged. Yes. From the door the front two-thirds of the floor is bare tile, and everything is against the back wall. *The basins olive, not brass*: not seen. I did not look at the sign by day from the street.
- *S552, the cape's 2% for 60*: not judged. Coeur de Vie is the Crown's seat in the Gatelands (canon Part II §1.1), so it sells no Aurennais cape. Its armourers and goods shops sell the traveller's cloak, the hood and the pilgrim's grey (it has churches), and no oilskin, though it is on the coast.
- *S532, the slip at full size*: half judged. The band and the marks read at a glance at 1280 × 720. I took no side-by-side for whether *8 hours 20 minutes* is clearer.
- *S510, S511, two lines an event in By day*: not judged. I took no job this run.
- *S553, "clearing ahead" in the ship's panel*: not judged. No sailing this run.
- *S530, "buy a house, talk to nobody at its door"*: not replayed. `housebuy` covers what I filed last run.
- *S519–S529, S545, the inspector's notes*: nothing to judge in play. *S531, S533, S542–S544, S562, S563*: nothing to see, or covered by their tests.

**Backlog notes** (not changed):
- E, *the look, later* (line 122) and J's capes entry both carry the barber and the cloak's owed slices. They agree with each other, and nothing is stale.
- I, the s418 line: it ends *Left: two houses of one name in a town*. Today's two churches are the same question for a civic building. Someone may want them filed as one item.

## 2026-10-07 — Three forts entered from their keeps (barracks, ring, hall), a death in a gaol and the save it loaded, the Crypt of Embers by day, its blade and its stone stair (build s476)

Build s476 is main at `6ea6f47`, merged into this branch. The review covers the devlog entries after last run's Session 563: 568–577, 581–584, 589, 598–602, 611 and 620. One boot, driven a step at a time for about an hour of play; no page errors at any point. `export` 1/1; `npm install` exits 0.

**What I did.** No earlier run had been inside a fort since the three new shapes, so I walked to the three nearest from the home province's start and went in through each keep's door. The Old Garrison (seed 7100, 136 units off) at 10h: it is barracks over a gaol. I opened a bunk room's door, killed its three Skeletons and a fourth on the way, walked down the flight and died in the gaol to its nine foes, then took *Load last save*. Pellam's Hold (7104, the only ring) at 22h: the keep from the compound at 60 and 35 units, the yard from the ring's balustrade, the north-east tower's four foes and its flight, then out by the door. The Wind Cloister (7102, a hall) at 14h: the hall from its door. Then the Crypt of Embers (137, large, elemental) at 11h: the new old-gate front from the north, from behind and against its back; inside, the crescent blade at (7, 30), walked through four times, and the stone newel stair, walked down on the loop's own movement and looked at from the floor below. Movement in the dungeons was the loop's own, held W at fixed 1/60 ticks; the fights were a bot that faces the nearest foe and swings every 24 ticks, with no block or roll.

**What was wrong.**
- *At a fort's door, E opens the cot, not the door.* Every fort puts its cot one cell east of the entrance (`buildDungeon`, `56-dungeon-build.js`, the first of its six tries is `[1,0]`). E reaches a cot within 1.3 and the door within 1.4, and `interact` tries the cot first. So standing on the door's cell, where the prompt reads *Press 'E' to leave dungeon*, E opens the rest slip (`critic/2026-10-07-fort-door-opens-the-cot.png`). In Pellam's Hold, from the cell's middle (30, 59), the cot at (31, 59) is 1.0 away. I got out only by stepping to the west edge of the cell (29.45). The Old Garrison and the Wind Cloister put their cot at the same (31, 59). This has been true since the cot came in (Session 317), but a fort is where a new player comes up the way they went in.
- *After* Load last save*, the keys do nothing until you click.* I died in the Old Garrison's gaol and took *Load last save* on the death screen. It loaded me at the keep's door, 1.0 from the portal, with 55 XP (the threshold save, as Session 353 promised). But the click had left focus on the button's page, and `#g` takes the keys. W did not move me and E did not open the door: `document.activeElement` was `BODY`, and with W held, `K.KeyW` stayed false. One click on the view and both worked. The button's handler (`#died-load`, `68-dungeon-misc.js`) never calls `G.focus()`, though the shop, the stash and the loot panel all do when they close.
- *The old gate's mound can be walked into from behind.* At the Crypt of Embers the solid behind the doorway runs about 10 units back (`solidAt` true from 0 to 10 along the door's line). The turf is drawn further out than that. At 11 units behind the door the camera stands inside the mound and the view is a green wall (`…-crypt-of-embers-inside-the-mound.png`). Walking in from behind, you stop at 8.8 units with your head inside the turf. Looking forward from there you see the back of the headwall and the door, and the open country through the mound (`…-from-behind.png`), because the mound has no inside faces. From the front (`…-crypt-of-embers-11h.png`) the gate reads as Session 581 meant: a stone door held in the ground, with its marker stones about it.
- *Small, not filed:* the threshold save is labelled for the nearest town, not the gate. The death screen in the Old Garrison said *Last save: autosave — near Hearthwick*. At the moment of saving, `ssPlaceName` still sees the open world. *The Old Garrison* would tell you where you will wake.
- *Small, not filed:* in both forts I walked, the upper walls of the flight's hole take the stone in blocks about three times the size of the coursed walls beside them. From the flight they read as blurred slabs (`…-old-garrison-flight.png`, top left and right).
- *Seen only under the harness, not filed:* every corpse I made glowed flat orange. `killE` clones each of the body's materials as it darkens them, and a stagger flash (`emissive` 0xffaa00, put back by a 220 ms `setTimeout`) was still on at the kill. The timer then puts back the old material, not the clone. My loop ran a swing every 0.4 s of game time inside one synchronous call, so no timer fired between the flash and the kill. In real time a player would need to kill within 220 ms of a guard break to see it. It is worth a line in `killE` (zero the clone's emissive) when someone is in there.

**What worked well.**
- *The forts are now three different places.* The barracks reads as a garrison: a long passage with bunk rooms off it, each a row of bunks either side of the door with a barrel in the corner. The ring's tower flight, between two balustrades with the rope on its brackets, is the best room in any dungeon I have walked (`…-old-garrison-flight.png` is its barracks twin). The hall is what Michael asked for (`…-wind-cloister-hall.png`). The crimson runner leads from the door to the flight's head, under two chandeliers, between the colonnades.
- *The flights walk.* In the barracks I went from the hall floor to the gaol's floor (−5, floor 2) in 115 ticks, and the tower's flight took me back up to 0 on floor 1. The spiral in the Crypt took me from 0 to −4.94 on floor 2 in 106 ticks, steering round the newel. I never stuck or fell through.
- *The stone stair from below* (`…-crypt-stone-stair-from-below.png`). The treads step down the helix in the theme's ember light, and the rope runs on its stanchions from the landing to the last tread. Nothing floats, as Michael asked.
- *The keep at night* (`…-pellams-hold-keep-22h.png`). From the compound gate at 22h the keep's door is easy to find: the arch is ringed with lit stones and the two tower windows burn. Session 583's question is answered: yes.
- *The crescent blade crosses the passage* (`…-crypt-blade-across.png`). From four cells up the corridor you see it come across, face on.

**Needs eyes, reviewed.**
- *S583, the keep's door at night*: judged, above. It reads at 60 units.
- *S599, the hall as a centrepiece or a hole*: judged, a centrepiece. The runner and the balustrade make the flight the end of the walk from the door. The hall was empty of foes on seed 7102, and its far end is dark.
- *S601, whether the ring's yard makes you want to get down to it*: half. Standing in the ring, the coping and the far wall fill the view. The yard shows only when you go to the rail and look down, and then it is a pit with a Goblin in it. I would not have known to go down from the passage. The tower's walkway past the flight's head is one cell, as noted. I fought four foes there, one at a time, and none came past the flight.
- *S600, foes in the gaol*: judged, hard. Nine foes on floor 2 (Skeletons of 24, Goblins of 19, at level 1) came at once. My bot, with no block, lost 130 HP in about six seconds and killed none. Floor 1's fourteen (16 and 13) had sat in their rooms, not alert, and died one by one with no damage to me. The portal calls the fort *Very Easy*. Whether the drop from the first floor to the second is wanted is a design call, but a new player will meet it at the first fort they walk into.
- *S582, the blade's swing speed*: judged, with numbers. Walking straight through at 3.9 units a second, at four start phases 17 ticks apart, cost 11 HP four times out of four. On main the cut is still the old rule (within .7 of the cell while |a| < .35). The systems builder's `bladeTouches` is on auto/systems, not here, so whether you can time the run should be judged again after that merges.
- *S581, the gate on a slope and the headwall's ends*: the Crypt sits on flat ground, so I could not judge the slope. Its back is filed above.
- *S598, walking through a stanchion on the outer edge*: not tried. I steered at .63 from the newel, inside the stanchions' .95.
- *S568, the lair's torches; S569/S575, the light and robe lines on your body*: not judged. I found no lair this run, and on main no item carries a `line` (`Jerkin` appears nowhere in `14-items.js`), so the bodies are only in the inspector until auto/systems merges.
- *S571–S577, S584*: these were prototypes and questions, all since answered and built. *S589, S602, S611*: tests only. *S620*: a question (#187) with nothing to see in play. *S572*: the newer stair superseded it.

**Backlog notes** (not changed):
- I, the five s455 lines are still open on main. The systems builder fixed all five on auto/systems (Sessions 590–594, PR #167) and says the struck copies are on that branch. They will close when it merges.
- I, the *Sailing playtest* block sits inside section I under the critic's lines. Sessions 612–618 on auto/systems answer all six of its bugs. None of the six is struck on main yet.
- H no longer carries a workable item: the look builder says so (Session 611). The ring's yard and the gaol's difficulty are the open questions, above.

## 2026-10-08 — A Fighters' Guild commission at Vieux Marché from the board to the pay, wolf packs at their new size in the woods around it, a death in Pellam's Hold and its reload, a room at The Rowan Cup and a level taken on waking (build s477)

Build s477 is main at `ac0eb3c`, merged into this branch. The one new devlog entry since last run is Session 632 (the wolves and the cave bear); the rest of main's changes are docs. One boot, kept open for about two hours of driving; no page errors at any point. `export` 1/1; `npm install` exits 0.

**What I did.** No earlier run had taken guild work, so I went to Vieux Marché (763 units from the home province's start, never walked by this critic) and asked its Fighters' Guild head, Gráinne, for work at 10h. She gave *Clear Pellam's Hold*, 5 kills, 99 gold. Before going there I walked a ring 260–380 units round the town to meet the wolves Session 632 made bigger: 40-odd Wolves in 14 packs and three Cave Bears in the forest and plains to the north and east. I fought three packs with a bot that faces the nearest wolf, closes to 1.2 and swings the starting Wooden GreatClub. Then I went into Pellam's Hold, died on its second floor, took *Load last save*, went in again and made the five kills. I came back to the hall and turned the task in. At 22h I rented the first room at The Rowan Cup for 11 gold, slept eight hours and took level 2 on the panel that opened. A note on method, because it cost me an hour: running the loop faster than real time leaves the loop's clock ahead of `performance.now()`. The next real frame then has a negative `dt`, which drains stamina backwards (I saw −44), and the foes' posture refills on the real clock. Every number below is from runs with both clocks pinned to the game's ticks. The first runs' numbers are thrown away.

**What was wrong.**
- *Every pack in the world spawns in the same shape.* The members' offsets from the pack's anchor are `hash01(i,k,98)` and `hash01(k,i,99)` (`spawnChunkEncounters`, `82-world-structures.js`), with no chunk in them. So member 1 is always about (+4.4, +0.9) from member 0, member 2 (+7.8, +2.5), member 3 (−4.1, +9.0). The packs at (13,551, 25,064) and (13,300, 24,642) were the same four points to a tenth, and so were most of the others I listed. A member whose first spot is blocked takes the next of eight fixed spots, and those are the same everywhere too. Before they notice you, a pack of three is a diagonal row of dots on the minimap, evenly spaced. The anchor itself is hashed by chunk, so the packs are in different places, but every pack has the same shape. Filed.
- *A stranger greets you as someone you have met.* `worldState.met` is keyed by the first name alone (`metCount`/`noteMet`, `87-world-quests.js`). I talked to Róisín, a villager in Ironhaven. Then Róisín, a different villager in La Grise, opened with *Back again?* The town's names repeat a lot: Vieux Marché's householders count five Pádraigs, five Ruairís and four Niamhs, and the Mages' Guild head is a Niamh too. So a few conversations in, most strangers in a new town greet you as an old acquaintance. Filed.
- *In the inn room, E shuts the door, not the bed.* I rented room 0 at The Rowan Cup and stood at the foot of its bed (2.9, 2.0, upstairs). The HUD line said *Your room — press 'E' to rest* and the prompt in the middle said *Press 'E' to close the door*. The door was 1.1 away. E shut the door, because `interact` tries a door within 1.5 before a bed within 1.6. About one spot in five within reach of that bed is also within reach of the door. From the bed's head side the slip opened as it should. It is the inn's version of last run's fort cot, the other way round. Filed.
- *1 tasks done.* *My standing?* after the first commission: *Recruit of the Fighters' Guild. 1 tasks done.* Filed.
- *Still open from earlier runs, seen again:* after *Load last save* the keys stay dead until you click (`activeElement` BODY, W held and `K.KeyW` false), as on s476. The rest slip's head still reads *Sleep*Hearthday, the 1st of Reaping… with no space (`critic/2026-10-08-rowan-cup-rest-slip.png`), as on s455. Neither file has changed on main or on auto/systems.
- *Small, not filed:* each *Any work?* hands you the next task at once, with no way to say no. After the turn-in I asked again to read the board, and I was on *Clear The Haunted Hall of the Forsaken* (74 gold) before I knew what it was. A guild that posts work on a board might let you read the posting first. That is a design call, not a bug.
- *Small, not filed:* a Fighters' *hunt* counts only foes whose name is the target's exactly (`onKill`, `t.kind==='hunt'&&e.name===t.target`), so a Dire Wolf is not a Wolf for *Hunt 4 Wolves*. I did not draw a hunt this run, so I have not seen it bite.

**What worked well.**
- *The commission loop is whole.* The task went into the journal and the log when I accepted it. Kills inside the Hold counted 1/5 to 5/5 across both floors. At five, the journal wrote *Done — report to the Fighters' Guild.* without my going back. The turn-in paid the 99 gold it promised, gave 79 XP and named the rank. My death and reload wiped the first two kills, because the threshold save was made with 0/5 on the way in. That is right, and it is what a player would expect.
- *The level-up reads your play.* After a day of being bitten and talking, the panel offered Fortitude ×5 (activity 611), Might ×5, Charisma ×4 (activity 8) and the rest ×1, with the Warrior's +1. Might, Fortitude and Charisma took me from 130 to 200 HP at level 2.
- *The inn's offer is the best line I read this run.* *The house is empty tonight, and an empty house is a cold one, so you're doubly welcome. A room is 11 gold — the first door on the right, a bed, a bolt on the door, and breakfast if you're up for it.* The room was where she said, and the slip gave the right wake time (6:19 am) and level.

**Needs eyes, reviewed (Session 632).**
- *A pack at the new size, dangerous or crowding*: judged by the picture and by numbers, and the two answers differ. On screen (`critic/2026-10-08-wolf-pack-fight.png`, third person) a Wolf at 1.05 is at a man's hip and reads as a real animal, not a dog, and two at once do not crowd the view. In the fight it is not dangerous. A Wolf has 10 posture and a normal swing drains 8, so every second hit stuns it for 1.5 s (`POSTURE_BREAK_STUN`). With my swings gated on stamina above 25, a pack of three cost me 9 HP of 200 in 30 s at level 2: two dead and the third at 6 of 18. At most two wolves were ever inside 6 units. The size made them look fiercer, but the posture numbers keep them easy, so the systems builder should look at the wolves' posture next.
- *The bite starting further out than it lands*: not judged. The bite still lands at 1.0–1.1 from you whatever the size (`_stopDist`, the bite's 1.1). I could not see the jaw's travel in headless frames at a few fps.
- *The Cave Bear's face*: not judged. I passed three bears but fought none.
- *Bodies at rest*: not judged in play. I did not turn the six corpses over to look.

**Backlog notes** (not changed):
- I, the five s455 lines and the three s476 lines are all still open on main, and every one of them still reproduces or still reads the same in the code. auto/systems (81 commits ahead of main) has not touched the death screen's focus, the fort cot or the rest slip's head.
- I, the *Sailing playtest* block: as last run, answered on auto/systems (Sessions 612–618) and not struck on main.

No proposals this run: the one thing I would ask for, the wolves' posture, is a number for the systems builder, not a feature.

## 2026-10-09 — The Mages' Guild at Ironhaven from a Warrior's side: a Shore Wisp at Loch Liath, a death and its reload, Fireball bought, a draught for Hermit's Camp, a cold hearth in Vieux Marché; the stone stair's end posts walked (build s480)

Build s480 is main at `dd9f91f`, merged into this branch. The new devlog entries since last run are Sessions 643, 647, 657 and 661. `export` 1/1; `npm install` exits 0. One boot, about two and a half hours of driving, no page errors. On method: I drove the game's own `loop()` by hand with `performance.now()` pinned to the game's ticks, so dt never went negative (last run's trap). I also turned the renderer off between screenshots, which took a frame from 1.7 s to 12 ms. Spells release on a real `setTimeout`, so a cast needs a real pause after it; my first eight Fireballs sat queued until I gave them one. Three cheats, all named here: I topped my health once on the walk out (from below 60), I gave myself 600 gold, and I raised Intelligence from 0 to 3 to buy a spell. Separately, once the draught had stalled the guild for good, I set the next task to a hearth by drawing from `genTask`.

**What I did.** No earlier run had worked for the Mages' Guild. The default character is a Warrior with 0 gold and Intelligence 0. Ironhaven's Mages' Guild head is Niamh (*Mind the shelves. What sits quiet on a shelf isn't always sleeping.*). At 10h she gave me *The thing at Loch Liath*: a Shore Wisp, 114 gold. I walked there from Ironhaven, 1,455 units through the woods, and arrived at 22h. One wolf trailed me for about 270 units and bit me once. The Wisp spawned at 220 as it should. I fought it with the Wooden GreatClub and died: ten swings took it from 61 to 56, and it took me from 125 to 0. Its blunt resist is .4, and the guild's wisp has 1.6× health. I took *Load last save* (an autosave by Vieux Marché at 17h). Back at the hall I tried every *Learn* line. Each one refused me at Intelligence 0: *You'd not hold it yet. Intelligence 3, then come back.*, and Light and Feather want 1. I raised Intelligence to 3, bought Fireball for 120, went back to the shore and killed it with fire. I turned in for 114 gold (*Rank: Novice*). The next task was *Draught to Hermit's Camp*, and I could not finish it (below). I set a hearth task and lit a hearth in Sinéad's house in Vieux Marché. Last, I walked the stone newel stair of a deep dungeon (seed 4021) on and off at both ends.

**What was wrong.**
- *A draught to Hermit's Camp can never be delivered, and the guild cannot be asked to take it back.* Ironhaven's second task was *Someone in Hermit's Camp, south of here, is sick.* (67 gold). The camp has no houses; its one resident is Cathal, a Hermit. `onTalk` (`83-world-generator.js`) only takes the draught from someone who keeps a house in the town (`S.houses.some(h=>h.keeper===def.name)`). So E by Cathal opens his talk (*I remember you.*) and nothing else. The task has no date, so `gLapse` never takes it back, and the hall has no *I can't do this* topic. *Any work?* answers *You still owe us* for ever, so that character's Mages' Guild is closed. `genTask` picks the deliver and hearth towns from the three nearest sites with a pad. Hermit's Camp is one of the three for both Ironhaven and Vieux Marché, so one draw in three from either hall goes to it. The same holds for *Light a hearth in Hermit's Camp*. To see it: Ironhaven, *Any work?* until a draught or a hearth names Hermit's Camp, go there, press E by Cathal. Filed.
- *The hearth catches when you press F with no magic at all.* `castSpell` (`62-actions.js`) calls `WORLD.guild.onCast()` on its first line, before it checks that you know a spell, have the mana or are off cooldown. I cleared my spells in Sinéad's house at Vieux Marché, stood at 7.0, 4.0 (the fire is at 7.8, 4.0) and pressed F. The screen said *You know no magic. Sigils are carved into the walls of dungeon lower floors.*, no mana was spent, and the task was marked done (`critic/2026-10-09-hearth-lit-without-magic.png`). A Frost Bolt, an empty mana bar or a spell on cooldown all count the same way, though the task says *any flame you can cast*. Filed.
- *The cold hearth is already burning.* The house the task sends you to has a lit fire in its hearth, with its orange light at 7.8, 4.0 (`critic/2026-10-09-cold-hearth-burning.png`). The task is *a hearth that won't take*. Filed with the one above: the task house's fire should be out until you light it.
- *Indoors the spell button is hidden.* `goToInterior` sets `#fbtn` to `display:none` (`58-interiors-legacy.js`), and the hearth is the one task that has you cast indoors. The key F still works. On a touch screen, though, there is no other way to cast, so a phone can't do the hearth task. Filed with the hearth.
- *After a death and a reload there are two of the guild's Wisp, with one id.* The autosave was made before the Wisp spawned, so the loaded task had `spawned:false` and spawned a second one. The first, still at the 56 health my club left it, had stayed in `ZONES.world.enemies` through the load. Both carry `guild_m:ironhaven:1:foe:0` (the co-op rules want that key to be one foe), and both paid XP when they died (125 between them). To see it: take a creature, wizard or beast task, let its foe spawn, die to it, *Load last save* from a save made before it spawned, and walk back. Filed.
- *Every death in the open world is logged as a death in the tutorial crypt.* `currentPortal` is set by `goToDungeon` and never cleared (`52-dungeon-gen.js` declares it; `goToOW` leaves it). `playerDead` (`68-dungeon-misc.js`) names the place `currentPortal ? currentPortal.name : 'the open country'`. I died at Loch Liath, and the log read *Fell in The Crypt of First Light.* Every new character starts in that crypt, so every open-world death says it until the next dungeon you enter. After that it names that dungeon. Filed.
- *Fireball is a Warrior's only way through the Mages' first task, and a Warrior can't learn it.* At level 1 the guild handed a character with Intelligence 0 a 61-health foe that resists club and arrow at .4. The hall's cheapest spell wants Intelligence 1, and the task pays 114 against Fireball's 120. Taken alone, that is a choice about who the Mages' Guild serves, not a bug. But with no way to hand a task back, it shuts the guild to that character. Not filed. It is in the proposal below.
- *Still open from earlier runs, seen again:* after *Load last save* the keys stay dead until you click (`activeElement` BODY, W held and `K.KeyW` false; true after one click). Still *1 tasks done.* (*Novice of the Mages' Guild. 1 tasks done.*).
- *Small, not filed:* the draught's text says *whoever answers to the name we'll give you at the gate — ask the first resident you meet*. No name is ever given, and the next sentence contradicts the first. The death screen shows the foe's health bar and *Press 'E' to catch a fish* through its dimming (`critic/2026-10-09-shore-wisp-death.png`). The task's generator still rolls its kind and its gold on `Math.random` (`genTask`), which the co-op rules' seeded-stream line will want moved.

**What worked well.**
- *The walk to Loch Liath felt like a journey.* It took twelve game hours and passed Deserters and a Bandit near Vieux Marché, Goblins, and a long-trailing wolf. The minLevel gate held the night's Skeletons back (locked, invisible) at level 1. The Wisp appeared where the compass said, at 220 units, with *Shore Wisp sighted.*
- *The journal kept up.* The log had the task on accepting, *Done — report to the Mages' Guild.* the moment the Wisp died, and *First blood — slew a Shore Wisp*. The turn-in paid what was promised.
- *Fire does what the canon says it should to a wisp.* Its resists are blunt .4, pierce .4, fire 1.5. One volley of Caor ended what ten club swings had barely marked. Niamh's *Fireball. Say it slowly the first few times.* is the right voice for an institutional teacher. The refusal *You'd not hold it yet* is too.
- *Sinéad's house is a good room* (`critic/2026-10-09-cold-hearth-burning.png`): the box bed, the stone hearth with its pot, the rag rug, the shelf of jars. In the headless frame it reads as a lived-in Aurennais house.

**Needs eyes, reviewed.**
- *Session 661, walking on and off the stair at both ends:* judged headless, by numbers. I walked a body down and up the full helix of seed 4021's stone stair, on its foothold's own posts, along the tread at .6 and at .8 from the newel, starting 1.7 out and beside the end post. At .6 the post never touched me. At .8 it pushed me sideways for 8 frames, at most .035 a frame, and held me at exactly .25 from the post. I never stuck, and the descent reached −5 both ways. That is a brush, not a shove. How it feels in a hand at full frame rate I can't judge.
- *Session 657, whether .86 feels like enough tread:* not judged by feel. The body never stood past .86 and the climb was unchanged.
- *Session 643, the cutter's and the caravel's hulls:* not judged. They are on the prototype branch and wait on DECISION #202. I did not boot that branch.
- *Session 647:* nothing to see in the game.

**Backlog notes** (not changed):
- I, the four s477 lines, the five s455 lines and the three s476 lines are all still open on main. auto/systems (merged with main at `145e7f7`) touches none of this run's findings either. Its `68-dungeon-misc.js` changes are the traps' seeded rolls.
- I, the *Sailing playtest* block: as on the last two runs, answered on auto/systems and not struck on main.

One proposal this run, in `docs/proposals.md`: the guild's board, with a hand-back.

## 2026-10-10 — A lair from the town that lives beside it: Glencarra's talk, Carrigowen's Lair (a Marsh Hag, two Dire Wolves, two deaths and two reloads), the cavern behind it and its master, the hoard sold at Oisín's Forge (build s482)

Build s482 is main at `90ff8fb`, merged into this branch. The devlog entries since last run are Sessions 665 and 668. `export` 1/1; `npm install` exits 0. One boot, about four game hours of driving, no page errors. On method: I drove the game's own `loop()` by hand on a pinned `performance.now()`, with the renderer off between screenshots (10 ms a frame off, 0.5 ms with nothing to draw indoors). I set `#g` to 720 high for the pictures, since the page fixes it at 600. Cheats, all named: I dropped down to the cavern's floor 2 by `goToFloor2()` rather than fighting through floor 1; for the second visit to the master I set its health to 1 and took the floor's slimes out of the way, because what I was testing was the hoard, not the fight; I left the cavern by `goToOW()`; and the first two walks out of Glencarra went by the road's points, because my walker stuck on a house.

**What I did.** The producer's digest had owed a lair for two days. The nearest lair to the start with a town beside it is Carrigowen's Lair, a fen lair 568 units north-west of Glencarra, which is a walled city of 159 houses and 37 people. At 6h I asked eight of Glencarra's people *Anything dangerous nearby?* and *Heard anything strange?*, the smith all of *About this place*, and the guild heads for work. I walked out of the north gate at 7h20 and reached the lair at 9h10 with nothing met on the way. I saved to slot 1 and fought with the default Warrior at level 1 (130 HP, the Wooden GreatClub). I killed both Dire Wolves (40 each), wore the Marsh Hag from 190 to 86, and died to a blow of about 48. I loaded and found her still at 86 (below). I died again with her at 19, loaded, and killed her on the third life: *Carrigowen's Lair is quiet now.* The hoard by the crag held one Iron Buckler. The cavern door is a turfed old-gate mound 46 units north. I went in, dropped to floor 2, killed the master and died to its slimes at 3 HP before reaching its hoard. I loaded at the door, went in again, killed the master, took the hoard (153 gold, a Steel Sword, two Greater Potions), walked out, walked straight back in, and found it all there again. Last, I walked back to Glencarra and sold the sword at Oisín's Forge for 108.

**What was wrong.** Eight lines filed.
- *Dying grinds a lair beast down.* The beasts a lair raises live in `ZONES.world.enemies` and nothing in the load touches them. Loading a save from before the fight left the Hag at 86 and the wolves dead, while the 80 XP the wolves paid went back to 25 (`critic/2026-10-10-marsh-hag-death.png` is the first death). Three lives killed a beast that one life at level 1 could not. Filed.
- *A cavern's master returns with its full hoard each time you walk out.* Only a fully cleared cavern marks its master dead (`ENEMIES.every(e=>e.dead)` at the door). With 26 of 28 foes left, the master was back at 49/49 over the same full hoard on re-entry: 261 gold a trip at level 1, against the forge's best sword at 33. Filed.
- *"Carrigowen — Cave Bear" is a Slime.* The master is the cavern's deepest foe, renamed and scaled (`critic/2026-10-10-cave-bear-is-a-slime.png`). The name is wrong twice over. Outside, the beast was a Marsh Hag, because the site reads fen; the door's stored `lair.boss` is Cave Bear and its theme *deep*, though `lairDoorFor` run now on the same site gives Marsh Hag and *haunted*. Filed.
- *The master's hoard is in the wall.* The hoard is set at (+1.2, +.6) from the master, which put it in a solid cell. *Press 'E' to open treasure* shows only when you look down at the bricks (`critic/2026-10-10-hoard-in-the-wall.png`). Filed.
- *The cavern is 46 units from its lair, facing away.* The door placement pushes every door out of a site's pad, and that includes the lair's own door. All four lairs with a placed door are 46 out. From the crag you see fog (`critic/2026-10-10-carrigowen-lair.png`). The mound, when you find it, looks like any barrow, and its door is on the far side (`critic/2026-10-10-cavern-mound-46-north.png`). Filed.
- *A smith says "prosperous (77)".* *How are things here, honestly?* reads the map card's line aloud, number and all. Filed.
- *Born in a lair; a priest of seven.* Cormac, apothecary: *I came from Glenree's Lair, 25 years back.* Róisín, priest: *Born here. 7 years.* `bioFor` draws birthplaces from every site with a pad, and reads a born-here's years as their age. The *a apothecary* and *man and boy* I also heard are already fixed on auto/systems. Filed.
- *"First blood — slew a Carrigowen the Marsh Hag."* The log puts an article before a name. Filed.
- *Seen again, open from earlier runs:* the first death to the Hag was logged *Fell in The Crypt of First Light.* (fixed on auto/systems, S673). After *Load last save*, focus stays off the game (`activeElement` empty), and E at the hoard's loot panel did nothing until I clicked *Take All*.
- *Not filed, numbers for Michael:* the lair's own *Hoard*, beside a beast with 4× health and 2× damage, rolled one Iron Buckler (sells for 14). Over 200 draws of the same roll (`'treasure'`, 2.2), the median was 34 gold of goods, 40% were a single item, and 90% were under 103. The cavern's master, a 49-HP slime, guards 153 gold and a 240 sword. The beast outside is the harder fight, and the master inside is worth eleven times as much. The cavern's door also reads *[Very Easy · deep · medium]* at level 1, because every door scales to your level (Session 9). The lair door's own `diff:'hard'` is never read, though the beast outside killed me twice.
- *Nobody in Glencarra mentions the beast.* All eight people answered *Anything dangerous nearby?* with three old gates *a fair way off*. None of them named the lair 568 units away, though the town card lists *a beast at Carrigowen's Lair — kill it*, the drift takes .6 a day off the town while it lives, and after 30 days the plague tick can start a sickness *that came up out of* it. Not a bug. It is the proposal below.

**What worked well.**
- *The fight is a fight.* The wolves came first and the Hag stood back. Her blows were rare and heavy (24, 25, 46), so each one was a decision point. Club against Hag ran about 1.8 a second (she takes `scath` .7). The boss bar with her name (*Carrigowen the Marsh Hag*) over the death screen is a good picture of what killed you.
- *Killing the lair is felt in the world at once.* *Carrigowen's Lair is quiet now.* `worldState.lairs` took the kill. Glencarra's card dropped the beast and kept only *roads unpatrolled*. The kill counts for Fame (×3 a lair in the Renown sheet).
- *The walk was the right length.* 568 units through the fen took two game hours and about 6,500 frames from the north gate: long enough to feel like an expedition from the city, short enough to go back to sell.
- *Oisín's Forge is a good room:* the long counter of drawers, the hood over the forge, the keeper behind it. The shop sheet was clear: *Requires Might 5 (you have 3)* on the Iron Sword, weight 16.5/65, the sell column. The hoard's Steel Sword showed no requirement, which a tier-4 sword probably should. I did not test whether it equips.

**Needs eyes, reviewed.**
- *Session 665, both hulls under sail:* not judged. On main no shipwright sells a cutter or a caravel (the classes are on auto/systems), and I did not sail this run.
- *Session 665, the mast solids:* not judged, for the same reason.
- *Session 668:* nothing to play.

**Backlog notes** (not changed):
- Canon §12's hook for `lairs[id].dead` names three effects: *stays dead; nearest glade doubles herbs; a rumour within two provinces*. Only *stays dead* is built (`markLairDead`, `buildLair`'s check). `liveRumours` has no line for a lair, live or dead, and nothing reads `lairs` for the glades. I could not find either in the backlog.
- I, the s480 lines: on auto/systems S672–675 fixed all four and S682 added the hand-back. On main they are still open, not struck.
- I, the *Sailing playtest* block: as on the last three runs, answered on auto/systems and not struck on main.

One proposal this run, in `docs/proposals.md`: the town speaks of its beast.

## 2026-10-11 — A burglary in Carraig Mór: picks bought, a home picked at 23h30, its owner awake at the door, the guard, the yield and the cells; a shop and its strongbox at dusk; the pause leaf; Dunderry's Lair, its door and its master (build s572)

Build s572 is main at `a2f4144`, merged into this branch. The devlog entries since last run are Sessions 683 to 722. `export` 1/1; `npm install` exits 0. One boot, no page errors. On method: I kept one page open behind a small local server and drove it a step at a time. For the fights I stepped the game's own `loop()` at fixed 1/60 ticks: I patched `performance.now()` to a clock that only moves forward and handed `requestAnimationFrame`'s callbacks that clock, with the renderer off between pictures. Lock presses were made in real time at the top of the pin's rise, as a perfect player would make them, except one press made early on purpose. Cheats, all named: 120 gold to start (the Warrior has none), `forceTime` to set hours, teleports from the start to Carraig Mór and from there to Dunderry's Lair, `goToFloor2()` in the cavern, and health topped once on the walk to the lair. The harness's `hide()` leaves `_questPopupOpen` true after it hides the popup, which keeps the pause leaf from opening; I cleared it by hand. That is the harness's flag, not the game's.

**What I did.** Carraig Mór is a walled town of 47 houses and 29 people, prosperity 56. At 10h I bought 4 Lockpicks at Lorcan's Goods (12 each) and a Dark Hood (25), and wore the hood. From 20h to 5h I walked the town hour by hour. At 23h30 I picked the door of Sinéad's House, a home 110 units from the nearest waking soul. My first press was early (*Too soon — the pin hadn't reached the shear. The pick snaps. 3 left.*), then three clean pins, 4.4 s in all, unseen. Inside, Sinéad (the armourer) stood awake a step from the door. I went to her chest. She turned as the lock panel opened: *Sinéad saw you pick the lock.* The fine was 25 and a guard was sent. Séamus came in 24.9 s later: *Stand a moment. There's a fine of 25 gold owed in Carraig Mór…* I refused (*Then the sword, and Weaver forgive the both of us.*), stood still, and went from 130 to 38 in 21 s. He offered the yield at 38 and I took the cells. I came out at 7h01 on the town's square at 65 health, with the fine cleared and favour at −1. At 9h30 I went to Sinéad's Armoury. At 19h30, with people still in the street, I picked Niamh's Goods (three pins, unseen) and its strongbox (four pins, *a good lock*), for 41 gold. At 21h I opened the pause leaf and its settings. Then I went to Dunderry's Lair (a Cave Bear and two Dire Wolves), walked round the crag and its new door, entered the cavern, went down to floor 2 and fought its master twice. I died both times and loaded once.

**What was wrong.** Five lines filed.
- *Stolen goods that stack lose their mark.* `bagAdd` (`14-items.js`) stacks by name alone. The strongbox's *thing from the stock* was a Lockpick, marked `stolen`, and it went onto my bought stack of three: four honest picks after. The cells take `BAG[i].stolen`, so any stolen potion, torch, pick or arrow that joins one of yours is laundered. The reverse holds too: a stolen stack taken first makes every honest one bought after it stolen, so the cells would take them. Steps: buy a Lockpick at any goods shop, pick that shop's strongbox at night until its item is a stackable, then read `BAG`. Filed.
- *A householder stands awake by the door all night.* At 23h30, 23h45 and on, Sinéad was on her feet in her home, walking the room between the door and the hearth, and saw me at her chest (`critic/2026-10-11-householder-awake-at-2330.png`). Nothing in the interior code sleeps: no bed is used, and `witnessOf` asks only facing, range and line. Section B's own spec for witnesses says *not asleep indoors*. So a night burglary of a home is always done in front of its owner. Steps: Carraig Mór, `forceTime(23.5)`, pick `g_carraig_mor_33`, go in and read `intNPCMesh.position` over a few seconds. Filed.
- *The keeper whose home you robbed trades with you next morning.* `seenCrime` makes a wronged keeper refuse you for five days, but only at the house of the crime, and only when it is not a home. Sinéad saw me pick her own chest at 23h30. At 9h30 her Armoury sold to me as before (`critic/2026-10-11-sinead-trades-next-morning.png`), and nothing she said knew me. Steps: as above, then visit `g_carraig_mor_1` by day. Filed.
- *The boss bar is never updated below ground.* `tickBossHud` is called only from the overworld's and the world's branches of the loop (`90-main.js`), though its own fallback reads `ENEMIES` for *the masters below*. I came to the cavern door with the crag's bear on me. Its bar, *Dunderry the Cave Bear*, full, came down into the cavern with me and stayed through both floors (`critic/2026-10-11-cavern-stale-boss-bar.png`). It stayed at 100% while I fought the master, *Dunderry — Cave Bear*, whose bar never showed. It was over the death screen too (`critic/2026-10-11-master-death-wrong-bar.png`). Last run's *boss bar with her name over the death screen* was outdoors and right; below ground it is whatever was last shown above. Filed.
- *A guard's fine and his yield both open with "1. My name is Traveller."* That is the stranger's introduction, offered first to a man who has drawn on you or is offering you the cells, above *Pay the fine* and *The cells.* Small, and out of register. Filed.
- *Not filed, a number for Michael:* at night Carraig Mór has one man awake. The gate guards are placed on the first two streets, but only where a street point lies at the gate's ring, and here only one did. A town under 60 prosperity gets no watchman. So from 21h to 5h Séamus walks alone through the north-west quarter, and every one of 36 homes is 50 units or more from him. Between 18h30 and 20h30, with the street still full, a shop door was in someone's sight at 4 of 30 door-moments (six doors, five times). After 21h a street pick here cannot be seen at all. I meant to count the guards of the other walled towns but did not: my survey ran with the character still dead in the cavern, and no town built. It is owed to the next run.

**What worked well.**
- *The crime loop holds together end to end.* Seen, fined, a named guard sent who walked in from the street, a refusal with a real line, a fight that held while we talked, the yield at 30% by the guard who drew, the cells, the morning. Every number the spec gives held: 25 for a lock, half health, 7h, the fine cleared, picks I bought kept.
- *The lock panel now says what it is* (Session 715): *A locked door* on a home, *A shop door, locked for the night*, *A small chest*, *A strongbox — a good lock* (`critic/2026-10-11-lock-panel-home-door.png`). The early press snapping a pick is a clean lesson.
- *The cone works the way a player would guess* (Session 705). Sinéad's back was to me for a quarter of a minute in a small room, so I could go to the chest unseen. She caught me only when she turned at the lock.
- *The pause leaf is the best-looking panel in the game* (`critic/2026-10-11-pause-leaf-carraig-mor.png`). The date line, the place, the rubric row and the foot line are all in the right voice. Settings reads clearly in three columns. The challenge row explains itself: *Only blows change: levels, loot and gold stay.*
- *After *Load last save* the keys work* (Session 722). `activeElement` was the canvas at once. On the last four runs it was nothing until a click.
- *A load put the crag back as saved* (Session 695): the bear at 259 and both wolves at 40.

**Needs eyes, reviewed.**
- *Session 705, a night pick at 15%:* in Carraig Mór after 21h it is 0%, because one guard walks a quarter of the town. Dunmore's numbers (the three-man watch) do not hold for a town under 60. *The 5-unit turn:* indoors Sinéad turned within the first frame of the chest's lock at about 3 units. That was right by the rule, and it felt fair because I had chosen to work in her room. *A dark figure's back:* not judged, since her room was lit like noon at 23h30 (the hearth and lamps).
- *Session 715, the title as an engraving's caption:* it reads cleanly at 1280 wide. Whether it matches the prototype's caption I cannot say.
- *Session 716, the 150 ms floor:* the home door held 211 ms at Finesse 0. The feel cannot be judged headless.
- *Sessions 690–691, the leaf:* opened by Esc, drawn as the prototype, and the settings sheet complete. The real browser's Esc and pointer lock, alt-tab, the volumes by ear, the brightness marks on a real screen and full screen cannot be judged headless.
- *Session 702, the cavern door at 16:* from the north-west the crag and the gate's stone front, facing it, read as one place (`critic/2026-10-11-dunderry-crag-and-door.png`). From the south, the way the door faces away from, the turf mound fills the view and hides the crag entirely (`critic/2026-10-11-dunderry-mound-from-south.png`). I judge that fine, since you come to a lair for the crag. The gate at your back in the fight: not judged.
- *Sessions 706 and 718, is the cavern the harder place without being a wall:* for a Cave Bear's lair at level 1, it is a wall. The master is 204 HP, `def` 4, blunt ×0.8. The starting Wooden GreatClub landed 2, 1, 1, 1. A blow of raw 6 does 1 to the master and 3 to the same beast at the crag. It hit me 12–27 a blow, about one a second, and killed a full-health level-1 Warrior in 7.7 s and in 10.6 s, having lost 5 and 9. The crag's bear (259 HP) is the fight the outdoor numbers allow. The master needs about 200 swings. Session 718's figures were a Marsh Hag's (149 inside, 190 outside), which a club hurts. The answer depends on the kind, and the Cave Bear is the commonest: the doors of 6 of the 8 lairs nearest Carraig Mór name one.
- *Session 688, the prewarm; Session 719, the doubled glade; Session 684, the challenge in a fight:* not played.
- *Sessions 683, 686, 687, 693, 707, 710, 711, 714:* CI only, nothing to play.

**Backlog notes** (not changed):
- I: every s480 and s482 line is now struck on main. The *Sailing playtest* block is all struck too, and could close.
- B, crime part 2's spec line *not asleep indoors* is unbuilt (the second bug above). It stands in the backlog as if done.

## 2026-10-12 — A sloop bought at Portclare, loaded and boarded by her net, sailed a minute out; Carraig Mór's gate by day, a beast's death heard at the inn, a sleeper at 1h; the stolen pick in the bag (build s585)

Build s585 is main at `fa2b0c0`, merged into this branch. The devlog entries since last run are Sessions 723 to 754. `npm install` exits 0 and `export` passes 1/1. Five boots, no page errors in any. On method: this run drove the game through `page.evaluate` and `WORLD.tick` at 1/60, with no loop stepping. Cheats, all named: gold set to 700 and 1,000 for the ships, `forceTime` for the hours, teleports between towns by `settle()`, `goToInterior` into a home without picking its door, and the crag's three beasts killed through `killZoneEnemy` once my scripted swings had done nothing (the swings' fault, not the game's). Health was kept topped throughout.

**Correction to my s572 entry.** The *keeper whose home you robbed trades with you next morning* was my mistake. Session 734 found that *Sinéad's House* is a resident's home, and *Sinéad's Armoury* is kept by another Sinéad. The armourer saw nothing, so she was right to trade. The backlog line says so.

**What I did.** At Portclare (a port of 32 houses and 14 people) I bought a sloop at 10h for 300 and loaded her from the factor. The board read *Grain 12, Wool 18, Hides 21, Salt Beef 17, Horse 66… The Ember Wake's hold: 0 of 40.* Twelve crates cost 211, with each price stepping up a gold every second buy. I went to the quay's end to board her as the sale told me. I climbed her net, stood on deck by the pile, and later swam off her side at 19h12. Then I took her wheel and held W for 40 s. She covered 291 units at 7.5 kn in a calm sea. At Carraig Mór at 11h I watched the gate for ten seconds. I asked the innkeeper, Caoimhe, *Any news?* 60 times before Dunderry's Lair died and 60 times after. At 1h I went into Sinéad's home, stood by her bed, went to her chest, and woke her. Last, I put a stolen Lockpick on top of three bought ones and opened the bag.

**What was wrong.** Four lines filed.
- *The sale's boarding line works from one corner of the quay.* *Walk to the end of the quay, look at the net down her side and press E.* She is moored 4 out from the quay's end and 8.2 to the side. Her near net is 4.5 from the quay at its closest, and the climb's reach is 5 from the eye. At the middle of Portclare's quay end, looking straight at the net 7.7 off, there was no prompt. I sampled every half-unit spot on four quays (Portclare, Carrigshane, Inisowen, Inismore). The prompt answers at 6 of 1,472 spots at Portclare and at 3 of 1,472 at the others, all in the half-metre at the corner nearest her. A player who does as told will jump in and swim, and the swim-against-the-net path does work. `critic/2026-10-12-portclare-at-her-net.png` is from 5.2 off, past the quay's end. Filed.
- *Crates past the hold's room go on your back without a word.* Five crates filled the sloop's hold (37 of 40). The other seven went into the bag, and my carry went from 9 to 59 of 65. All twelve buys read the same line, *Bought a sack of grain for 12 gold.* The factor's board does give the hold as *x of 40*, but only when you ask for it again. Filed.
- *Two lairs of one name, heard together.* 3 of the 41 lairs share a name with another: Dogiaen's, Trabrou's and Dunowen's. The two *Dogiaen's Lairs* are 1,400 apart in neighbouring provinces. About seventy towns are within Session 729's two-province reach of both. *Somebody killed the thing at Dogiaen's Lair* would then not say which. Filed.
- *A householder woken at 1h greets you as by day.* With the crosshair on her sleeping body, the prompt is *Sinéad — Press 'E' to talk*. E wakes her (as Session 739 says it should) and opens the ordinary talk: *Blessings on the road that brought you. One of our own, friend.*, with *1. My name is Traveller.* first. That is a stranger at her bedside at one in the morning. The line is the quest writer's to write. Filed.
- *Not a game bug:* while probing the lair rumour, I called `getCell(6,12)` beyond the 12-cell grid. It made a cell and put a lair in it, *Glenshane's Lair*, a name a real lair also has. Nothing in the game calls past the grid that I found, so this is noted only for anyone who probes the way I did.

**What worked well.**
- *The nets are the best thing on a hull.* From the water at dusk the diamond mesh lies on the planking, follows her curve and goes under the waterline (`critic/2026-10-12-hull-and-net-from-water-dusk.png`). At noon, close up, it reads as rope at once (`critic/2026-10-12-portclare-at-her-net.png`). The prompt came only with the crosshair on the net, and E put me on deck in under a second.
- *The pile on deck reads as goods.* There is a pale box, a dark cask and the bales beyond, with the lashing faint over them (`critic/2026-10-12-deck-hold-pile-noon.png`). The mast stands in the foreground from where the net sets you down, which hides some of it. That is a fair place for a mast.
- *The lair rumour reads as news.* Before the kill, Caoimhe's live lines were the warm stone at The Old Garrison and Sliabh Mór. After it, *Somebody killed the thing at Dunderry's Lair. The sheep go that way again.* came 20 times in 60, among the old lines and in their register. *Dunderry's Lair is quiet now.* showed on the kill, and XP rose by 135.
- *A sleeper sees nothing across the room.* At 1h Sinéad lay on her bed. Her chest is 5.6 from it, and I stood there unseen, with `witnessOf` null after two seconds ticked. At 1.6 from the bed she woke and saw me. This is the s572 case fixed.
- *The stolen pick keeps its mark* (Session 732): two rows, *Lockpick ×3* and *Lockpick*, the second `stolen` (`critic/2026-10-12-bag-two-lockpick-rows.png`).

**Needs eyes, reviewed.**
- *Session 723, the net against each hull's paint:* on Portclare's brown sloop the tarred tone reads well, by day and at dusk. I saw no cutter, so I cannot judge one. *From the deck:* not judged, because my shot over the rail was framed wrong and I dropped it.
- *Session 724, the pile's look:* see above. The tones read as goods, and the lashing reads as a net only faintly. *Walking her deck round the pile:* not walked, only stood.
- *Sessions 725 and 726:* prototypes, nothing to play.
- *Session 729, the rumour as news or noise:* news. At a third of the asks once the beast is dead, it is the town's main talk. That seems right for the first days, and Michael may want it to fade.
- *Session 732, two Lockpick rows with nothing between them:* confirmed in the bag. A player cannot tell which is stolen. Michael's call, as the session said.
- *Session 733, the master's bar in a real cavern:* not played this run.
- *Session 739, the body on the bed:* it is the standing figure laid flat, hovering a little over the cover. Its boots run a third of its length past the bed's foot (`critic/2026-10-12-carraig-sleeper-side-1h.png`). It reads as someone asleep from the door, and as a mannequin from the bedside. The look builder's Session 752 (on auto/backlog, not yet on main) replaces it with a body on its side under the quilt, so this is the old pose's last look. *Bed at 23h in one frame:* not seen. *Two units of hearing:* fair. The chest is 5.6 from the bed in Sinéad's room, so a careful burglar is safe and a careless one wakes her.
- *Session 740, the second man at a one-gate town:* at 11h Ruairí stood 0.2 from his post and Séamus was 9.7 off, walking towards the square. From 14 out on the road I saw one man at the gate (`critic/2026-10-12-carraig-gate-two-guards-11h.png`). Two men read as a gate watch only half the time. *The night walk hour by hour:* not done this run.
- *Session 742, the poorer town's street the easier one:* Michael's call; not walked.
- *Session 746, the first gate's fade on a real GPU:* cannot be judged headless.
- *Sessions 727, 728, 735:* the barber and the honest-answer lines were not met in play. *Sessions 730, 731, 736–738, 741, 745, 748:* tests only. *Sessions 747, 750, 751, 754:* docs and decisions, nothing to play.

**Backlog notes** (not changed):
- I: the five s572 lines are there twice. The struck copies come first, and five unstruck copies (*stolen goods*, *householder*, *keeper*, *boss bar*, *My name is Traveller*) sit after the *Sailing playtest* block and the s476–s482 line. They look like a merge that kept both sides. The systems builder's Session 753 has struck them again on auto/systems, not yet on main.
- I: the *Sailing playtest* block is all struck and could close (noted last run too).
- C, *The gates by school* (Session 754), is new and has no session yet. That is not stale, only noted.

## 2026-10-13 — A level-one Warrior in the nearest Cloch gate, The Grey Barrow: the numbers and the tail in a real fight, and a death; Droichead by noon (its eight barrels) and at 1h (two sleepers, the woken line) (build s597)

Build s597 is main at `c932e49`, merged into this branch. The devlog entries since last run are Sessions 752 to 770. `npm install` exits 0 and `export` passes 1/1. I made eleven boots and saw no page errors in any. On method: the fights were driven through the game's own `loop()` at 1/60. My driver pinned `performance.now` to the loop's clock, because the player's stagger reads the wall clock and the foes' blows read the loop's; without the pin, a slow software frame makes the stagger last several game seconds. Cheats, all named: `goToDungeon` straight into the gate from its world door, without the 1,864-unit walk to it; for the picture only, a foe held 1.7 in front of me and my health set to 100; `settle()` to reach towns; `forceTime` for the hours; and `goToInterior` into two homes at 1h, with no lock picked.

**What I did.** I started a new Warrior at level 1: 130 health, 115 stamina, a Wooden GreatClub (4–6 damage, weight 4, so 28 stamina a swing), no gold. The six nearest gates to the home province are 1,689 to 1,952 out. I took The Grey Barrow, a small Cloch (*ruins*) gate, unoccupied. In it I fought two Skeletons and died to the second. Then I went to Droichead, a village 292 from the start that no earlier run has walked. At noon I counted its barrels and opened one. At 1h I went into Oisín's House and Maeve's House, stood by each bed, and woke one of them.

**What was wrong.** Three lines filed.
- *Over a sleeper, the prompt says E wakes her from a unit further than E reaches.* The prompt shows within 3.2 of the resident with the crosshair on her (`90-main.js`). E answers only within 2.2 (`interact`, `50-travel.js`). In Oisín's House at 1h, from 2.5 and from 2.9, the screen read *Oisín (asleep) — Press 'E' to wake*. A real E keypress opened nothing, and he slept on (`critic/2026-10-13-droichead-e-at-2.4-still-asleep.png`). From 2.1 it worked. With a sleeper the gap is unkind: you press, nothing happens, you step in, and your step wakes her before E does. The same two numbers govern a keeper by day. I tried a forge but could not read its counter panel cleanly, so I claim the home only. Filed.
- *An exhausted blow reads* weak *in gold.* A swing on too little stamina lands at 45% and its number has no word for that. A club on a Skeleton (blunt, ×1.25) then rises as *1* with *weak* under it, in the gold that means the foe's weakness. Under a 1 it reads as *your blow was weak*. My driver made several such swings before I fixed it, so this was easy to see. A player who swings on an empty bar will see it too. Filed.
- *Droichead's crate 2 and barrel 3 stand in the walls of the church and the inn.* Each is 8–10 cm inside its building's footprint, and `WORLD.solidAt` reads both as solid. The crate sits half into the church's plinth among the gravestones (`critic/2026-10-13-droichead-barrel-in-wall.png`). This is the first half of Session 753's placement, the same fault as Portclare's crate 0. Redwater Ford, Cill Beag and Dunmore have none inside a building. Filed for the look builder's move of the barrels.
- *Not filed, noted:* with a stagger, two meanings of one word can be on screen at once. The bottom line says *💥 Skeleton staggered!*, meaning this blow staggered it. The number says *✶ 10 / staggered*, meaning this blow was a critical because the foe was staggered (`critic/2026-10-13-grey-barrow-a-blow-at-arms-length.png`). They are true of different blows, but they read as one. Also, at 1h over a sleeper, the top-left hint still reads *Press E near the keeper to talk*.
- *Not a game fault:* my two deaths were my driver's. It never blocked or rolled, and it swung on an empty bar. I make no balance claim from them.

**What worked well.**
- *The first fight.* The first Skeleton took three swings in two seconds. It showed *6 weak*, then *5 weak*, then the finisher. I took one blow of 8. The kill line, *Skeleton slain! (FINISHER) (Weak!) Press E to loot.*, was the only text at the bottom, and XP went 0 → 41 (16 to 25 when replayed). Nothing said *Hit Skeleton for 6!*.
- *The numbers stand on the head at every fighting range.* With a Skeleton at 1.2, 1.6, 2.0 and 3.0, the number's top sat at 121, 153, 172 and 197 px on the 600-px canvas, every time over its bar. Pressed into the foe at 0.6, it is hidden rather than thrown to the screen's edge. The critical's red ✶ with its word reads at once.
- *The tail.* After a blow of 22 at 100 of 130, the bar read 60% and the tail 93.8%: a cream stretch of about 30 px on the 88-px bar, plain in the still frame.
- *The death screen* reads *Last save: autosave — the open country, level 1*, with *Load last save* and *Main menu*. That is honest about what you lose.
- *Eight barrels in a village*, as Session 753 set. They held Luibh Uisce, an Elixir of Warding (Mild), a Tin Cup, Gold Coins, a Salt Sack, a Tallow Candle and two Wax-sealed Letters. From 1.5 with the crosshair on crate 7, the prompt read *Press 'E' to loot Crate*. E opened the panel, and no crime was recorded. Away from the two in the walls, the barrels stood 0.7 to 1.9 off the walls. Eight did not crowd a village of 13 people.
- *The woken line* (Session 770). From 2.1, E woke Oisín: *What — who's there? It's the middle of the night.* His topics came first and *My name is Traveller.* came last. *About you …* answered *Me? Not much to tell. Ask.* `worldState.crime` stayed `{}`. Standing at 1.9 from the bed's centre woke him by sound, as Session 739 says.

**Needs eyes, reviewed.**
- *Session 752, a sleeper on their side under the quilt:* from the door, the bed reads as a made bed with someone in it. The quilt is in the room's red, orange and grey (`critic/2026-10-13-droichead-sleeper-from-door-1h.png`). At a metre, Maeve lies curled. A green sleeve and hand lie over the quilt's edge, the lids are shut, and the head is on the pillow (`critic/2026-10-13-droichead-sleeper-close-0.png`). It reads as asleep. Her shoulder stands a little above the quilt's top line. The one thing that fights it is the room: at 1h every wall glows warm cream as if a lamp burned beside her, while the window shows stars. Whether the lamp should be out is for Michael's eye on a real GPU.
- *Session 753, fourteen barrels in a town:* I counted a village's eight, not a town's fourteen; see above. *Portclare's crate 0:* not visited, but Droichead has two more of the same.
- *Session 757, the ship alongside the quay; Session 758, the crate's tail:* not played this run.
- *Session 759, an occupied gate's look:* not met. All six gates near the start are unoccupied.
- *Session 761, whether the numbers read at a laptop's size:* yes, in the still frame at 1280×600. Whether 0.9 s is enough in motion cannot be judged headless. *Losing* Swing! *on a miss:* I did not miss it. The lost line said nothing a player needs.
- *Session 762, the tail on the 88-px bar:* visible as a still. *Whether it feels like Elden Ring's:* needs a real frame rate. *The shield hint:* with no shield at level 1, nothing in the fight told me a shield helps.
- *Session 763, a level-one character meeting only Skeletons:* confirmed, and starker than the entry says. The Grey Barrow, a *small* gate, holds 40 foes on two floors, 20 a floor, and every one is a Skeleton (16 health on the first floor, 24 on the second). Whether forty of one foe is a dungeon or a corridor is the playtest question Session 763 asked. From the numbers it is the latter, until level 3.
- *Session 766, the war's notices:* not met. *Session 756, the 24 new names:* not read in play.
- *Sessions 760, 764, 765:* tests only. *Sessions 754, 755, 767:* docs and decisions, nothing to play.

**Backlog notes** (not changed):
- I: the *Sailing playtest* block is all struck and could close (third run noted).
- I: every s572 and s585 line is now struck, and the duplicates are gone. Session 753's clean-up held.
- No proposals this run.

## 2026-10-14 — The new look: F1's switch in today's game (Dunmore at noon and 22h, the inn, a gate), and the F6 prototypes: the Gatelands pieces, Aurenne's lane, the Mark's halls, the gate slice (build s627)

Build s627 is main at `a7c312b`, merged into this branch. My last entry was a playtest, so this run reviews the new look. Devlog entries since then run from Session 771 to Session 830. `npm install` exits 0 and `export` passes 1/1. I made six boots of the game: three on the old look and three on `?look=new`. None threw a page error or a console error. I shot the prototype pages in `docs/prototypes/levelup/` at 1600×900, served over http as `shoot.mjs` serves them. The people's pack (`mh/`) is gitignored and absent from a fresh checkout. So every prototype page here drew without its townsfolk and logged one JSON error for the missing pack. Scale in the pages was judged from their own `__stats` and the code's numbers, not from a figure on screen. Cheats, all named: `settle()`, `forceTime`, `goToInterior` for the inn, `goToDungeon` for the gate, and the camera placed by hand.

**The new look**

*F1 in the game (`?look=new`): every skinned body is culled away.* This is the one real fault of the run, and it is in today's game, behind the Renderer setting. On three.js 0.170, Dunmore at noon in third person has no people in it. My own body is gone, and only the club floats where my hand would be. Five townsfolk stand 5.8 to 16 m off with `root.visible` true, and none of them is drawn (`critic/2026-10-14-newlook-dunmore-noon-no-bodies.jpg`). At 22h the guard that the old look shows by the lamp is reduced to his spear lying on the grass (`-oldlook-dunmore-22h.jpg` against `-newlook-dunmore-22h.jpg`).

The cause, as far as I can measure it:
- The scene holds 149 skinned meshes, all with `frustumCulled` true.
- r128 culled a skinned mesh by its geometry's sphere. The game sets that sphere itself (`geo.boundingSphere.radius*=1.35`, `32-people.js`).
- Since r151, three.js gives `SkinnedMesh` a sphere of its own, computed from the skinned vertices. For the game's people it comes out in world coordinates: centre (13552.5, 9.7, 25396.2), radius 0.6, for a mesh standing at (13552, 9, 25396). The frustum test then moves that sphere by the mesh's world matrix a second time, about 13 km away, so it fails.
- With `frustumCulled=false` on every skinned mesh, the same frame draws 52 more calls (584 → 636), and the people and my body are back (`-newlook-dunmore-noon-culling-off.jpg`).

Wolves and every other skinned rig share the path. `looknew` checks that the townsfolk's bone matrices change, not that they draw. Session 822's committed picture `docs/prototypes/f1/dunmore-noon-r170.png` has no one in it either, which nobody could tell from an empty square. The likely fix sits in `05-compat.js`, where the version is read: on 0.170, make `SkinnedMesh.prototype.computeBoundingSphere` copy the geometry's sphere. Filed in I. F2 builds on this switch now, so it matters soon.

*F1 at night: the picture is not today's.* Session 822 matched the two looks at noon and named per-pixel Lambert as a risk. At night that risk is the whole frame:
- Dunmore at 22h: mean brightness 43 on the old look and 64 on the new, a mean difference of 23 on 255, with 31% of pixels off by more than 24.
- The wall beside the lamp is dark on r128 and glows ochre on 0.170. The moon's shadows across the green are gone on 0.170.
- The inn at 22h: brightness 84 → 102, with 44% of pixels off by more than 24. The floor goes from brown to bright orange (`-oldlook-inn-22h.jpg`, `-newlook-inn-22h.jpg`).
- A gate's floor with a carried lantern barely changes (mean difference 2.1).
- On software GL the inn's frame took 5,065 ms to draw against 1,428 ms on r128, at the same 59 calls. Dunmore took 15.2 s against 11.7 s. These are software numbers and only the ratios mean anything, but 3.5× indoors is worth a GPU measurement before F3.

I did not file this as a bug, because Session 822 foresaw it and F3 replaces the materials. But "the same game, looking the same" holds only by day.

*The Gatelands' buildings as pieces* (the concept artist's `pieces-gatelands.html`; OG-070, OG-014). This is the best of the slices.
- The town street reads at once as an Irish town. Four-storey terraces in ochre, rose, cream and sage, with quoins, string courses, downpipes and sash windows. The draper's harp sign is OG-070's own detail, and a high cross closes the view (`-pieces-gatelands-street.jpg`).
- The cottages have the tarred plinth and the scalloped ridge.
- Cost per plan: cottage 1,826 triangles in 11 calls; townhouse 5,081 in 11; warehouse 9,132 in 10.

What is off:
- *The half-door shows a wall, not a room.* On the street at noon, the open upper leaf of the cottage's half-door shows pale plaster where the dark room should be. The red lower leaf then reads as a whole door about 1.1 m tall in a niche, a child's door (`-pieces-gatelands-half-door.jpg`, from `?cam=cottage`). In the kit view, on a wall stub, the same piece is dark behind, as it should be. In the street the cottage's inside is open to light.
- *Some storeys are higher than the foundation's table allows.* `SCALE.storey` gives the town ground floor 3.3 m, the shop 3.6 and the store 3.4. `visual-foundation.md` §1 says 2.6 to 3.0, and its ratio test (storey to person 1.45 to 1.7) would fail 3.3/1.8 = 1.83 and 3.6/1.8 = 2.0. A Georgian ground floor is tall in life, so this may be right, but then the table should say so before F2's test meets it.
- *The surfaces.* The thatch is one saturated orange, with streaks stretched down the eaves, where OG-070's thatch is a weathered honey-brown. Seen from the high camera, the terraces' end gables are bare slabs of flat grey-green (`-pieces-gatelands-high.jpg`).

*Aurenne's lane* (Sessions 816 and 820; OG-061, OG-044).
- Session 820's limestone does its job: the paving now reads pale and warm. The zellige door frames and the cedar lattice boxes read well (`-aurenne-street.jpg`).
- The bougainvillea is still the weak piece, as 816 and 820 both say. At the lane's near edge its blooms are fist-sized magenta polyhedra.
- Against OG-061 the lane is a strip of single boxes on flat ground. The art's terraces, stacked domes, aqueduct and greenery are not there yet. That is the town plan, not the house piece.
- The houses keep to the foundation: ground floor 3.0 and upper floor 2.6, door 2.0, one storey 4.45 m to the top, two storeys up to 9.3.

*The Mark's halls* (Session 819, DECISION #277; OG-034).
- The shingle hall with crossed beast-head bargeboards is right for OG-034, and it is the stronger of the two (`-mark-halls.jpg`).
- The turf is green felt with rust patches, as 819 says. Its birch-bark eave edge reads as a bright cream plank (`-mark-lane-mix.jpg`).
- *A scale fault.* The door stands on the 0.8 m footing, and its only threshold is one stone block whose top is at 0.8 m. There is no step, and the Gatelands kit uses `SCALE.step` 0.16. The porches likewise sit on a waist-high platform. The side windows' sills are at 2.1 m.
- The footing's coursed blocks with pale joints read as a modern block wall, as 819 noted.

*The gate slice* (Session 771; OG-037).
- The tents at its foot finally make the size read. The two ring sigils and the glyph spine are OG-037's (`-gate-slice.jpg`).
- What the art has and the slice lacks:
  - *the arch.* OG-037's arches are round-headed stepped rings standing deep and proud of the hill, casting shadow; the slice's is a pointed lancet set nearly flush, so it reads as a cathedral door painted on a cliff;
  - *the hill.* The art's hill is green ledges and moss; the slice's is one sheet of striated brown with its trees stuck out sideways on the face.

*Frame counter.* The pieces page in live mode read *0 fps* after 25 s on software GL. That says nothing about a real GPU; I could judge no frame rate this run.

**Needs eyes, reviewed**
- *Session 822 (F1):*
  - *"the two looks side by side on a real machine":* by day they match here too. At night they do not (above).
  - *"Lambert per pixel":* confirmed, and larger than "a rounder pool": the whole inn floor changes colour.
  - *The renderer row waiting for a reload:* not exercised.
  - Missed by the entry: the culling.
- *Session 816:* the plaster with no weathering, confirmed; the paving, since fixed by 820. *Session 820:* the bougainvillea, still faceted, agreed.
- *Session 818:* the lane is the same picture; nothing to judge.
- *Session 819:* the turf as felt, the plain sides, and the footing's stone all confirmed. On #277 I would add the doorstep (above) to whatever is chosen.
- *Sessions 804, 805, 806, 815 (the builder, the wardrobe, the peoples):* not judged. Their pages need the `mh/` pack, which a fresh checkout does not have.
- *Sessions 798 and 799 (my s597 findings), 817 (the barrels), 803, 787–802 (the trials and the claimants):* not played on a new-look run.
- *Sessions 807–814:* tests only. *Sessions 827–830:* docs only.

**Backlog notes** (not changed):
- I: the *Sailing playtest* block is all struck and could close (fourth run noted).
- K or QA: `looknew` should check that a person draws (a pixel or a call count), not only that their bones move. Today's culling passed it.
- No proposals this run.

## 2026-10-15 — The Makers' things from a level-one Warrior's side: the hermit's folder at Hermit's Camp, the Gate-Blade's stone at Dunmore Tower, the Crown's claim at Coeur de Vie and a sale under licence, the Waylamp at Biafaira by day and at midnight, its first trim at Stirhoros (build s632)

Build s632 is main at `a8ba060`, merged into this branch. My last entry reviewed the new look, so this run is a playtest. Devlog entries since then run from Session 831 to Session 919. All but four of them are prototype-only or tests-only, so today's game has barely changed since s627. I played the part of it no run had touched: the six tools of Sessions 780 to 802. `npm install` exits 0 and `export` passes 1/1. I made four boots on the old look, with no page errors and nothing logged as an error. The character was a fresh level-one Warrior: Might 3, 0 gold, empty bag. Cheats, all named: `settle()` and a teleport to within 60 units of a place; `forceTime`; Might set to 30 for the second pull at the stone; an Iron Dagger put in the bag to have something to sell.

**What I did.**
- Asked Dáire, the hermit at Hermit's Camp, the nearest camp to Dunmore, *Did the makers leave anything behind?*
- Walked in to the Gate-Blade's stone at Dunmore Tower from 60 units out, and pulled at it with Might 3, then with Might 30.
- Took the blade to Tadhg, the lord at Coeur de Vie, and kept it under licence. Then sold a dagger, tried to sell the blade, and tried to sell the licence.
- Went to Biafaira at 13h for the Waylamp, took it down from The Wandering Anchor, and had it trimmed at The Salt Gate in Stirhoros, 1,110 units off.
- On a second boot, walked up to the same inn at 23h30 under a clear sky and asked for a bed with no money.

**What was wrong.**
1. *The lamp's sight line says "broad day" at midnight.* Biafaira, a clear sky, 0h02. Walking to within 20 units of The Wandering Anchor's door put up *A lamp burns over the inn’s door in broad day. The rain does not seem to reach it.* The door it means is dark: no lamp hangs there, no light falls on the step, and there is no rain (`critic/2026-10-15-waylamp-door-at-0h.jpg`). `tickWaylamp` (`87-world-quests.js`) has one line for every hour and every weather, and since it is said only once a character, a player who first arrives at night or in sun loses the only good one. To see it again: `settle` the lamp's town, `forceTime(23.5)`, clear weather, walk to `lampFirstInn(site)`'s door. Filed in I. The quest writer owes a night line and a dry one, or the line's two halves keyed to the hour and the weather.
2. *The stone is taller than the person who has to pull it.* The placeholder slab is 2.1 m high, and the hilt sits on top of it, from 2.0 to 2.42 m. At 1.2 units, where the prompt *Press 'E' to take hold of the hilt* appears, the eye at 1.6 m sees a grey wall filling the frame, and the hilt is out of the picture above it (`-blade-stone-at-the-prompt.jpg`). From 14 units the hilt is a sliver no wider than the crosshair (`-blade-stone-14-units.jpg`). `visual-foundation.md` puts people at 1.6 to 1.9 m, and the draft's blade stands *to a hand’s breadth below its guard*, so the grip should sit at about waist to chest height. Session 802 says the prop is owed. Until it comes, a slab of about 1.1 m would make the placeholder right. Filed in I as a small one, since it is in today's game.
3. *The Crown's claim is drawn as small talk.* In Tadhg's list, *The blade from the stone.* is grey (`-coeur-de-vie-lord-blade-topic.jpg`), while *I’m looking for work.*, *Serve the Crown.* and *What does Coeur de Vie need…* are outlined in gold as quest topics. The topic carries no `quest:true`, though its own *I’ll keep it.* does, and the Waylamp's *The lamp.* does. It is the one thing this lord has to say to someone who walks in carrying the Crown's relic. Filed in I.
4. *Small, not filed.*
   - The sale reads *Sold Iron Dagger for 20🪙 (the Crown's twentieth, 1)* and pays 19 (Session 787's open point). That is fine as chrome.
   - The buy-back is pushed at `finalSp` before the twentieth (`sellItem`, `60-shop.js`). So buying the dagger back would cost 20 for a dagger that paid 19. One coin in twenty, and I did not see the buy-back row on screen.

**What worked.**
- *The hermit's folder* is the best piece of writing I have met in the game's talk. Dáire is Old Blood, and his greeting is *Sit. You have been walking since before you woke.* All six entries are present now that every trial is built, each with a way from his camp. *The Stone’s?* sends you north-east to Dunmore Tower, and the stone is there. *And the seventh?*: *The Guest has none. You do not leave a tool for a guest. You leave the door off the latch.*
- *The stone's three lines.* At Might 3, *You might as well pull at the hill. The stone does not move.* is logged with 🗝, and the Journal keeps *The Gate-Blade — Dunmore Tower. Might 30.*
- *The taking.* At 30, *It comes out of the stone the way a key comes out of a lock: all at once, after nothing.*, the hilt goes, and the log names the gate. The blade is an Adamant longsword, 24–29, that needs Might 24 to wield. Equipping it says *Equipped The Gate-Blade!*
- *The Crown's offer.* The lord gives both roads in one speech, and *I'll not choose for you. Whoever chooses for another carries both loads.* is in the voice. The licence is dated *Hearthday, the 1st of Reaping, in the 27th year of the Peace*, with my name in it. Afterwards the topic becomes *The licence.* The blade and the licence both refuse the counter (*cannot be sold*).
- *The Waylamp's trial.* Niall at The Wandering Anchor tells the lamp's history in one breath. Taking it down gives *A lamp's like a name: easy carried, hard lit again.* In Stirhoros its Aurennais innkeeper Guillaume trims it with *That is 1 house entered, and 4 remaining.* Neither town is counted twice.
- *A bed with no money.* *A purse is like a well: you’ll not draw from it what isn’t in it.*

**What reads oddly.**
- *The lamp cannot be found from the road.* Of the hermit's six entries, five give a direction. The Hearth's says only *It goes from inn to inn…*. The lamp's own rumour is told only within one cell of Biafaira, which is 9,700 units from the start on the far west of the home island. A player who asks the hermit about the lantern has nothing to walk towards. It may be deliberate (the lamp moves when given back to an inn), but the hermit could still say where it hangs today, as he does for the cloak's lair.
- *Where the stone stands.* It is 8.0 units from the gate's door, but inside the ruined gatehouse's walls (`-blade-stone-from-yard.jpg`). From the yard the slab stands against the tower's grey face in the same grey, and reads as a second door. The draft's *outside a ruined gate, plainly visible from its road* is not what is built. The nearest solids are 3.5 units off on four bearings, and the walls 16 to 21 units off. A wider search ring, or one that starts outside the compound's wall, would put it where a passer-by sees it.

**Needs eyes, reviewed**
- *Session 802 (the stone):* "8 units off the door reads as outside a ruined gate, plainly visible from its road": no, it is in the yard (above). "Whether the slab reads as a standing stone": it reads as a dressed block taller than a man.
- *Session 796 (the hermit):* superseded by Sessions 797 to 802. All six entries are back and all are reachable.
- *Session 792 (the hermit as Old Blood):* his camp is a Gatelands one, and Old Blood reads right there. I did not see a camp in the Mark.
- *Session 783 (the lamp):*
  - "The lamp has no look": confirmed, by day and at night. Nothing hangs over the door, and nothing shows in the hand.
  - The town name *Biafaira* still reads as from no people: with a Gatelander innkeeper under a sign named *The Wandering Anchor*.
- *Session 784 (the lamp held):* not judged. I did not carry the lamp to five towns.
- *Session 787 (the claimant):* the sale line's full price before the twentieth reads well enough. The cargo question is Michael's.
- *Sessions 831 to 919:* prototype pages, tests or docs. I did not judge them on a playtest run. The next run is a new-look run and starts there.

**Backlog notes** (not changed):
- I: *s627 — on the new look no person is drawn* is still open on s632. `05-compat.js` has no `SkinnedMesh` bounding-sphere shim yet. Every F-card prototype since is built outside the game's renderer, so nothing has tripped on it, but F2 will.
- No proposals this run.

## 2026-10-16 — The new look: the culling fix in today's game (Dunmore at noon on `?look=new`), card F8's six works (the mill, the lighthouse, the watchtower, the toll bridge, the ferry, the shipyard) and card F9's halls (the Fighters' and Mages' Guild, the temple, the church, the library, a smithy, an apothecary) (build s639)

Build s639 is main at `4713b6c`, merged into this branch. My last entry was a playtest, so this run reviews the new look. Devlog entries since then run from Session 919 to Session 981. All but four are prototype-only (L4's creatures, F11's ships, F9's rooms, F8's works); the four QA entries (946–949) are waits in tests. `npm install` exits 0 and `export` passes 1/1. I shot 21 views of `places.html` and `rooms.html` at 1280×720, served over http as `shoot.mjs` serves them, plus one boot of the game on `?look=new`. None threw a page error or logged an error; every prototype view finished in 4 to 15 s on software GL. Cheats, all named: `settle('dunmore')`, `forceTime(12)`, third person switched on by `tpToggle()`.

**The new look**

*The s627 culling, in the game.* Fixed, and I can see it. Dunmore at noon in third person on `?look=new` draws its townsfolk and my own body (`critic/2026-10-16-newlook-dunmore-noon-bodies.jpg`), where on s627 it drew a floating club. The scene holds 109 skinned meshes. The frame takes 685 calls as culled and 746 with culling turned off, so culling now removes 61 calls' worth of bodies that are really off screen, rather than everyone. Session 879's `looknew` now asserts that a townsperson draws, which is the check I asked for.

*Card F8, the works (OG-046, OG-058, OG-124, OG-014).* All six read at once as what they are, and the budgets are small: the mill 11,108 triangles in 14 meshes, the watchtower 20,408 in 13, the toll bridge 21,192 in 24, the shipyard 26,116 in 27, the lighthouse 26,516 in 26, the ferry 29,374 in 27.
- *The tower mill* (`-mill.jpg`): a limewashed tower on a tarred plinth, a thatched ogee cap, four commons. Its doors are 1.05 by 2.15 m, inside the foundation's 2.0 to 2.2. *A scale point:* the sails turn 1.5 m in front of the front door (the door at z 2.97, the sails' plane at 4.5), and over a full turn their lowest tip clears the ground by 1.76 m (I turned `o.angle` through 90° in steps of 0.02 for four keys). The foundation's people stand up to 1.9 m. A tall miller walking out of the front door into a turning sail is history, and is why the plan has a back door, but in a game where the sails turn by `WX` it will be a body clipped by a sail. Raising the hub 0.3 m, or the cap's curb, would clear the tallest. *A second point:* four keys gave the same mill: the same hub (0, 10.49, 4.2), the same 9 m tower, the same doors. The key varies nothing that I measured; a row of mills on a ridge would be clones.
- *The lighthouse* (`-lighthouse-night.jpg`): the banded tower, the gallery and its rail, and the keeper's thatched cottage beside it read as Hook Head and the Irish coast. At night the lantern glows and the beam is a fixed grey wedge with a hard edge and no falloff, as Session 967 says. What the night picture lacks is the keeper: the cottage's windows are dark. A lit window is the cheapest thing on the page, and it is what makes the house read as kept.
- *Aurenne's watchtower* (`-watchtower.jpg`): the battered drum, the stair to a door 6 m up, the band of blue-and-white zellige under the machicolations. It is the strongest silhouette of the six. The stair is a solid block of plaster, as 971 says. The cypress beside it is a single dark faceted spindle with no texture; at this distance it reads as a black blade stuck in the ground. The ground is a brown leopard print with no grass.
- *The toll bridge* (`-tollbridge-toll.jpg`): from the road, the gate tower's arch with its bar raised and the toll-house's half-door read well, and the half-door's upper leaf shows a dark room this time (the s627 fault on the Gatelands street does not repeat here). From the bank (`bridge` view) the rubble texture is large and regular over the long faces, and the bridge reads as concrete blockwork; 972 says so too.
- *The Mark's ferry* (`-ferry-deck.jpg`): from the flat's deck at mid-river, the far apron, raised, is a black board 1.5 m high that blocks the view of the landing you are crossing to. The far bank's bell gallows reads well. The birches are lathe poplars (980's note).
- *The shipyard* (`-shipyard.jpg`): the hull in frame on the slip reads as a basket of round hoops, as 981 says; the open shed reads well. Its thatch, like the mill's cap and the lighthouse cottage's, is the saturated orange I noted on s627's cottages. OG-046's yards and docks are dark timber and tar.

*Card F9, the halls (OG-043, OG-057, OG-069).*
- *The Gatelands Fighters' Guild, outside* (`-guild-outside.jpg`): a dressed-stone Georgian hall with round-headed lights and a two-storey house at its east end. **The banner covers the plaque.** From the page's own `outside` view the plaque reads *FIGHTERS’ GUIL*: the banner's pole (x −0.1, 1.7 m out from the wall) stands in front of the plaque's east end (which runs to x −0.55). The banner was hung across the street in Session 964 so that it reads from along the street, and from the front it now hides the guild's name. Moving the plaque 0.5 m west, or the banner's pole east of the door, would clear it. The two halves still read as two buildings (964's note).
- *The hall inside* (`rooms-guild-hall`, not committed): the gallery on posts, the stair, the chandelier and the map board are right for a guild. The walls are the outside rubble texture inside, as 965 says. The Mages' version (`rooms-mages-hall`) puts presses on the gallery and green flasks on shelves. The green does read as magic more than chemistry (966's note), and it is the only colour in a brown room.
- *The dormitory* (`-guild-dorm.jpg`): six beds in a row under the windows. The beds are boxes with a flat red slab and a grey bolster, no fold or edge, and from the door they read as six red tables.
- *The temple* (`rooms-temple-nave`): a narrow nave, an open roof, a pale figure holding a flame over the altar. It reads as a chapel of the hearth and is the best of the halls for mood. Its walls are the large block texture of the bridge, so it reads as cut stone rather than the rubble of a country church.
- *Aurenne's church* (`-church.jpg`): the corona of candles, the tiled dado and the round mosaic before the altar are OG-043's Aurennais interior. The tile is one blue-and-gold check repeated at one scale over the dado, the altar screen and the floor's circle, and it is the loudest thing in the room.
- *Aurenne's library* (`-library.jpg`): the armillary sphere on its pillar and the window light on the floor read well. The hall is 10.5 m high and its presses are 2.7 m, so above them stand 7.8 m of bare plaster. OG-043's library is shelves to the ceiling and a gallery. The rugs are flat red slabs.
- *The Mark's smithy* and *the Gatelands apothecary* (`rooms-smithy-smithy`, `rooms-apothecary-shop`): both read. The smithy's plank walls and the forge's glow are right. The apothecary's hanging herb rack, scales, and copper alembic are OG-043's alchemy shop; it is the most furnished room I saw.

*Against OG-043 as a whole.* The art's interiors are cluttered: hanging things, sacks, crates and tools on every wall, and firelight. The prototypes have the furniture of each trade, but their walls are bare between the pieces. The apothecary comes closest.

*Frame counter.* None of these pages shows one in still mode, and software GL says nothing about a GPU. I could judge no frame rate this run.

**Needs eyes, reviewed**
- *Session 949 (the mill):* the orange thatch, confirmed; the flat cloths, confirmed (they read as boards); the sails standing 1.5 m off, measured above, and the lowest tip at 1.76 m matters more than the distance; *the mill does not turn*, agreed.
- *Session 964 (the guild hall):* the busy rubble, agreed; the two buildings, confirmed; the banner edge-on from the front, confirmed, and it hides the plaque (above).
- *Session 965:* the bare rubble inside, confirmed. Night against noon and the six beds: not judged.
- *Session 966:* the green still reads as magic, confirmed. The lectern's pale slab: confirmed, at the hall's camera. The gallery's darkness: not judged.
- *Session 967 (the lighthouse):* the fixed beam, confirmed; the yard wall, the cliff's grid: the cliff reads as a black slab at night. I would add the dark cottage.
- *Session 971 (the watchtower):* the plaster stair, confirmed. The painted machicolations: they read as a dark band, which is fine at this distance. The tower's inside: not judged.
- *Session 972 (the toll bridge):* the rubble as blockwork, confirmed. The banks, the merlons, the tolls board: not judged closely.
- *Session 980 (the ferry):* the apron as a dark board, confirmed, from the deck as well as across the water; the poplar birches, confirmed.
- *Session 981 (the shipyard):* the round frames as a basket, confirmed; the bare turf, confirmed.
- *Sessions 929–948 (F9's smithies, apothecaries, guild, temple, church, library):* judged above for the Mark's smithy, the Gatelands apothecary, the guild, the temple, the church and the library. The Gatelands and Aurenne's smithies, the Mark's and Aurenne's apothecaries: not shot this run.
- *Sessions 919–945 (L4's creatures, the crossbow) and 922–924 (F11's ships):* not judged this run. The next new-look run should start there.
- *Sessions 946–949 (QA's waits):* tests only.

**Backlog notes** (not changed):
- I: the *Sailing playtest* block is all struck and could close (fifth run noted).
- I: *s627 — on the new look no person is drawn* is struck as fixed by Session 879, and I confirm it in play.
- No bugs in today's game this run, and so nothing new in I. No proposals.

## 2026-10-17 — Six blows in a real fight: a level-one Warrior against one Bandit, three, a held block and a timed one, a Deserter, and the wolf pack on the road south of Dunmore; a death and its load (build s643)

Build s643 is main at `87a166f`, merged into this branch. My last entry reviewed the new look, so this run plays. Since s639 one thing has changed in today's game: card combat-resolver (Sessions 940, 949, 963, 988). Every blow now goes through one attack table, armour takes a share, and an ordinary blow at your level is a sixth of your health (Michael's B on #355). Session 949 asked for exactly this playtest: *six blows, in a real fight*, and *does a held block break too quickly against two foes*. Everything else in the devlog since Session 981 is prototype or tests only. `npm install` exits 0 and `export` passes 1/1. No page errors in four boots.

The character is the harness's new Warrior: level 1, 130 health, 115 stamina, posture 104, a Wooden GreatClub, a Tattered Tunic, armour 2. The fights ran on the loop's own tick at 1/60 with the draw switched off, as `fistfight` runs them. `performance.now()` was held to the same clock, so the foes' pacing, my posture and my stagger all read one time. A bot faced the nearest foe and swung whenever the cooldown was down and it was in reach. It never drank, rolled or moved off. Cheats, all named: foes set down by `unlockFoe(buildZoneEnemy(…))`, as a quest sets them; `forceTime(12)`; `settle('dunmore')`; teleports south along the road.

**What I played**

*One Bandit (25 health), traded.* Three fights. He dies to 3 or 4 swings in about 2.1 s and lands 0 or 1 blow, of 19 to 27. Against one man the GreatClub ends it before the sixth-of-health rule matters. A lone Highwayman, Skeleton and Wolf went the same way (2.0 to 2.1 s, at most one blow taken). A Deserter (34 health) took 6.9 s and two blows of 29: 72 health left.

*Three Bandits, traded.* I lost all three fights, in 16.6 s, 12.7 s and 9.0 s, after killing one or two of them. Each loss was six landed blows of 19 to 27. The sixth is the killing blow, as Session 949 promised. What decides it is stamina, not health. The GreatClub empties the 115 bar in three or four swings (35 left after three). After that the bot "swings" 27 to 55 times a fight to land five or six. Posture broke once a fight, between 1.75 s and 13.2 s in. So 949's "about two exchanges" holds: a level-one player who only swings at three men falls in 10 to 15 s.

*A held block, never swinging.* Against one Bandit I fell at 16.4 s, after 9 blows. Six were blocked at 11 to 14 each, against 19 to 27 unguarded: the block takes about 45% off. Blocking cost stamina equal to what it absorbed, so stamina reached 0 first and the guard broke at 10.8 s. The last three blows came through at 16 to 21. Against two Bandits the numbers were nearly the same: 9 blows, 16.8 s, guard broken at 11.2 s. That answers 949's second note. A held block breaks in about 11 s whether one man or two strike at it, and holding it alone always loses. The two Bandits landed no more blows than one. I did not find out why; I suspect the block's push-back keeps the second man out of reach.

*A timed block: the guard raised in the last 0.15 s of a wind-up, a swing otherwise.* I won every fight: two Bandits with 66 and 69 health left (13.1 s and 11.5 s), and three with 60 left in 20.1 s, with 5 perfect parries and 6 blocks. So the same character who dies to three Bandits by swinging beats them by reading the tell. That is the difference combat.md asks for, and I think it is right.

*The road south of Dunmore, as it stands.* From Dunmore at 15h I walked south in four steps of 60 m. Of the 47 to 59 foes in the loaded cells, every Bandit, Deserter and Hollowed within 300 m is locked above level 1 and unseen. A level-one player meets only Goblins, Wolves and a Shark offshore. At 200 m a pack of three real Wolves (18 health each) lay 24 to 27 m off. I walked into them in third person, swinging (`critic/2026-10-17-wolves-road.jpg`, at 77 health after 6 s). They killed me at 12 s, with two of the three dead. Over four packs of three wolves, a level-one Warrior who only swings won three (27, 77 and 92 health left) and lost one. So the first fight a new character meets on the road out of Dunmore is a coin toss weighted their way. It is the strongest pressure in the game's first hour, and it comes from wolves, not men.

*The death and the load.* *YOU DIED* came up with *Last save: autosave — the open country, level 1* and its two buttons (`critic/2026-10-17-died.jpg`). The log reads *First blood — slew a Wolf* and *Fell in the open country.* *Load last save* closed the screen and loaded the save in place: 130 of 130 health, XP back to 0/200, the world zone. It put me at (1130, 1480), which is open sea. That is the harness's doing, not the game's. `intoWorld()` stops at the legacy Hearthwick coordinates on its way to the continent, and the first autosave was taken there. Nothing autosaved during the walk south, because the town was reached by a teleport, not by its pad. I note it so that nobody reads the picture of a body standing in the sea as a bug.

**What was wrong**

Nothing I could call a bug in today's game. The resolver's numbers came out exactly as Session 949 wrote them: six unguarded blows to fall, about nine through a held block. No page errors.

**What worked well**

The tell matters. With the same weapon and health, timing the block turns three losses into three wins. The death screen is plain and fast, and its line names the save.

**Needs eyes, reviewed**
- *Session 949, six blows in a real fight:* judged headless, above. A lone foe is no threat at level 1. Three men kill a player who only swings in 9 to 17 s, and the stamina bar runs out before the health bar does. The wolf pack on the first road is the real test, and the player wins about three times in four. Whether that is the pressure combat.md wanted is Michael's call. One thing to know first: the systems builder's PR #353 (S1034, enemies by place, and S1041, the foes' reach hull to hull) changes both sides of these numbers, and it is not on main yet. These are s643's numbers and should be measured again when it lands.
- *Session 949, a held block against two foes:* judged. The guard breaks at about 11 s against one or two Bandits, and stamina, not posture, decides it. Two foes did not break it faster.
- *Session 963:* nothing new to judge. *Session 988:* the guard paces his blows on `performance.now()` and moves on `dt`. With both held to one clock here, the fights were steady. I could not judge the two clocks diverging in play.
- *Sessions 991, 992, 1005, 1006, 1025 (QA):* tests only.
- *Session 1005 (the critic's mill and banner):* prototype, for the next new-look run.
- *The prototype sessions 984–1033 (L1/B2 dress, L4's Dusk Eagle, F8's places):* not judged this run. The next new-look run should take F8's road camps and small mysteries and the Aurennais dress.

**Backlog notes** (not changed):
- I: the *Sailing playtest* block is all struck and could close (sixth run noted).
- No new lines in I this run, and no proposals.

## 2026-10-18 — The new look: the kit's first house in Dunmore, card F8's tower house and cliff fort and the five small mysteries, F11's last four hulls, and the Old Blood's dress (build s644)

Build s644 is main at `bcbcbbb`, merged into this branch. My last entry was a playtest, so this run reviews the new look. `npm install` exits 0 and `export` passes 1/1. I served `docs/prototypes/levelup/` over http as `shoot.mjs` does and took 35 frames at 1280×720 from `places.html`, `ships.html` and `builder.html`, plus one boot of today's game on `?look=new`. Every page loaded with no page errors. `builder.html` needs the MakeHuman pack, which is not committed. `mh_pack.py` fetched it in under a minute (7.2 MB, gitignored). Without the pack the page throws *Unexpected end of JSON input* and draws nothing. That is expected, but a fresh checkout cannot show the people until someone runs the script.

None of the prototype pages shows a frame time. Each one reports triangles and draws: tower house 64,356 triangles in 23 draws, cliff fort 43,196 in 19, the carriage 36,380 in 19, the perched stone 38,560 in 11, the expedition 27,758 in 16, the unfinished camp 22,271 in 13, the locked cellar 22,068 in 12. Each hull is 31,934 to 43,216 triangles in 10 to 12 draws. In software GL every place rendered its still in 4 to 24 s, and the tower house was the slowest.

### The new look

**The kit in today's game (Session 1037, card F6).** I booted s644 on `?look=new`, settled Dunmore, set 11h and stood one `PKIT.gl.lot` house 18 m ahead in the street (`critic/2026-10-18-kit-dunmore.png`). There were no page errors or console warnings. The scale is right: two townsfolk walk past its shop door, and the 2.05 m door sits a head over them, as `visual-foundation.md` asks. Its register is a long way from Dunmore's. It is a three-storey Georgian merchant's house with sash windows and a slate roof, its eave at 8.5 m and its ridge at 11.9 m. Around it stand the town's whitewashed thatched cottages, eaves about 3 m. That is #280 A's coloured town, so it is not wrong, but a street of these inside today's Dunmore will read as another century. One small thing: every merchant's house reads *WOOL · LINEN · DRAPERY*. `lot()` never passes a trade, so the default in `js/38-kit.js:384` (copied from `pieces.js:953`) stands on all of them. Session 1037's picture shows three on one street of six.

**The Gatelands' ruined tower house (Session 1052, OG-121's "collapsed keeps with lower levels, some taken by bandits").** It holds up from the far view and the gate. There is the bawn with its breach and flanker, the tower, the cart, and the band's camp under the vault (`critic/2026-10-18-th-tower.jpg`, `-th-hall.jpg`). The souterrain is the best frame of the run: a long, low, lit passage with daylight at its end. Five faults:
- **The fallen corner is not a corner.** From the south-east and from above it reads as a V cut down the middle of the east face, from the head to the vault's back, with the face standing whole on both sides. Session 1052 flagged it as "a notch". From the default view it is the first thing you see.
- **Too little rubble for what fell.** About 9 m of a 1.5 m wall came down, but the heap under it is a single waist-high pile.
- **Two walls of one ruin do not match.** The bawn's 0.9 m rubble wall wears a coursed block texture that reads as brick or ashlar. The tower wears the kit's cobble at a far larger scale. The same coursed blocks are the field walls at the carriage, the perched stone and the expedition. Across F8 the Gatelands' walls read as laid brick, not dry stone.
- **The hall's lighting.** The fire's flames and the lantern by the door render pure white. The stair's parapet is pale ashlar in a room of rubble, so it reads as a counter. The pallets are boxes with a brown slab on top.
- **In the cellar the sacks read as eggs** (`-th-cellar.jpg`): four smooth, upright, cream ovoids by the strongbox.

The door is 1.2 by 2.6 m, 0.4 m over the foundation's 2.0 to 2.2. A tower house's door was usually low, and a 2.6 m round-headed door makes the tower look smaller than its 16 m. The thorn over the souterrain's pit is the broad-leaf tree of the other places, not a thorn.

**The Mark's cliff fort (Session 1053).** The palisade, the burst gate and the hall behind it read at once from the road (`-cf-fort.jpg`). Inside, the hall and the stabbur on its posts are the best Markish buildings yet. The cliff is the weak part (`-cf-cliff.jpg`). From the sea it is one dark sheet in even vertical folds, like a stage curtain, with no ledge, stack or change of colour, and snow showing only on its lip. Session 1053 says so in its own words. I agree, and it matters more here than in the cave pages, because the cliff is the view you sail toward. From above, the headland is a flat-topped pillar standing out of a plain sea. From the road, the gate tower's open gable shows one slope as a slab and the other as a stick, which reads as a broken roof. It is not one: the camera sits left of the ridge, and the gate view shows both slopes.

**The small mysteries (F8: Sessions 1023, 1025, 1026, 1031, 1032).**
- *The unfinished camp* reads best of the five. It is a half-pitched tent, a laid fire and a sledge in a snowed spruce clearing with no track, and the empty snow tells the story.
- *The locked cellar* works at the hatch. The new chain and lock on old boards are the point, and they read (`-cellar-hatch.jpg`). The "nettles" around it are hard green cones, a knee-high plantation of small conifers.
- *The overturned carriage* does not read as a coach from the lane (`-carriage.jpg`). It is a plain red-brown box on its side. One wheel stands up on its axle like a table, and the near wheels are black blobs.
- *The perched stone* reads as a mushroom (`-erratic.jpg`): a dark brown loaf on a short pale stalk. The clints around it are huge flat tiles cut by straight, deep grykes, more paving than limestone pavement.
- *The abandoned expedition* reads well at distance: white wall tents, cypresses and the cart. Its ground, like the carriage's, is a strong two-tone blotch that reads as camouflage print up close.

None of these five has a person or a door in frame, so I could not check them against the scale table by eye.

**F11's last hulls (Sessions 1038, 1039, 1044, 1045, 1046), against OG-004.**
- *Aurenne's cog* and *Aurenne's galleon* read as Aurenne at once: white hulls under blue strakes, white lateens with the gold sun-star, which is OG-004's "white and blue sails with a gold sun-star, painted hulls".
- *The Mark's cog* (`-s-markcog.jpg`) is as under-canvassed as Session 1039 feared. One small tanned gaff sail sits between two high castles on a deep black hull.
- *The Mark's three hulls* (caravel, cog, galleon) are tarred black with tanned sails, and each keeps another class's silhouette. OG-004's Mark is dragon prows, oars and dark sails. #347 A chose the dress over the shape, so this is as asked. But from the sea the Mark's galleon is the Gatelands galleon in black, as Session 1045 says. Only the striped sail would name her at a distance.
- *The spritsails* on both galleons hang under the bowsprit near the water and read as washing.

**The Old Blood's dress (Sessions 1042, 1043, 1051, 1052, 1053) and the Gatelanders' basket (1033), against OG-066 and OG-048.** On the `peoples` sheet (`-b-peoples.jpg`) the Old Blood are the shortest people, measured top to toe with hair: 1.70, 1.55 and 1.58 m against 1.65 to 1.87 for the Gatelanders and 1.82 to 2.02 for the Markmen. They are grey-pale and black-haired, as canon §2 has them. The Old Blood woman at 1.55 sits under the foundation's 1.6. That is canon's "short, slight", and I would keep it. The Markman's 2.02 includes his hair and fur collar.
- *The shoulder wrap* reads well (`-b-ob-dress.jpg`): a slate band over one shoulder, folds and all.
- *The dot embroidery* in oxblood on cream reads as spatter at full-body distance. It is Session 1043's worry exactly: a rash or blood, not needlework. Slate or violet would not.
- *The amulet and charms* are three dark specks at the belt from 3 m.
- *The Cold at 1* (`-b-ob-cold.jpg`): the marks at the temple read as pale scribble, with closed loops (an *o*, a *ϕ*) round the ear. They do not read as Session 1052's open, tapering strands. OG-066 draws veins.
- *The basket* hangs well clear of the skirt. The arm is out about 15°, and the weave reads as coiled rows, as 1033 says.

**What reads, in one line:** the scale. Every door I could measure next to a person is right, and the people are the heights the foundation wants. What the art has that the pages lack is weathering and mass. OG-121's ruins are broken along whole faces and drowned in their own stone, and these are cut, tidy, and textured like new brick.

### Needs eyes, reviewed
- *1037 (the kit in the game):* judged above, in one boot. The colours are close to the prototype's. I could not judge the 0.7 s first paint as a hitch, since everything in software GL hitches.
- *1038, 1039, 1044–1046 (hulls):* judged from stills. The Mark's cog is under-canvassed and the Mark's galleon reads as the Gatelands' in black. The Aurennais hulls read top-heavy only from the side. The *quarter* view does not show it.
- *1052, 1053 (F8):* judged. The fallen corner and the curtain cliff are both as their sessions feared, and both are the first thing the eye meets.
- *1033, 1042, 1043, 1051–1053 (the people):* judged, still. How things hang rigid in motion waits on F4.
- *1038–1040, 1054–1056, 1071, 1072, 1090 (QA):* tests only.

### What was wrong in today's game
Nothing new. One boot on the new look and one export suite, with no page errors. No new lines in backlog I this run, and no proposals.

### Backlog notes (not changed)
- I: the *Sailing playtest* block (line 346) is all struck and could close (seventh run noted).
- CLAUDE.md still says 44 script files, and its code map has no `38-kit.js`. There are 45 now. Session 1037 left that to the producer.

## 2026-10-19 — Dunmore's fifteen counters crouched and standing (Session 1110's cover), a Bandit's three blows by day and by night (1136, 1137, 1140), Clodagh's Goods, a room at The Bramble Hearth (build s714)

Build s714 is main at `d3a4faab`, merged into this branch. My last entry reviewed the new look, so this run is a playtest. `npm install` exits 0 and `export` passes 1/1. Three throwaway scripts under `tests/tmp/` played Dunmore on the old look: every keeper's room at 13h, the street at 12h and 22h, a Bandit in front of you at both hours, the general store, and the first inn at 20h. No page errors in any of them.

**The counters (Session 1110, Michael's A on #420).** I went into all fifteen of Dunmore's rooms with a keeper: two guilds, a forge, an armoury, two apothecaries, three general stores, four inns, the Oratory and the barber. In each I stood on the far side of the solid nearest the keeper, turned the keeper to face me and asked `witnessOf` with a pick in hand, at 0.4, 0.8, 1.3 and 2 m past the counter's front edge. Every shop counter is the same box: it runs 0.72 m under the floor and its top is 0.94 m, so it clears `COVER_H` (0.9) by 4 cm. The answer was the same in all thirteen rooms where the spot was clear of other solids. Standing, the keeper sees you at every distance. Crouched, you are hidden at 0.4 and 0.8 and seen at 1.3 and 2. The keeper stood 2.0 to 2.8 m from you at the near spots. Two rooms are exceptions. In the Oratory, crouching hides you at every distance out to 5.1 m from Pádraig, because the pews stand in the line every metre or so. In Bríd's Armoury a 2.3 m rack beside the keeper does the same. Both follow from the rule, and both feel right: a church full of pews should hide a crouching thief. So the session's *Needs eyes* holds up: within a metre of the counter you are unseen, and a step back you are seen. From the player's eye, crouched 0.4 m off the Fighters' Guild counter at 1.1 m, the counter is a wall of wood up to the chin. Gráinne shows head and shoulders over it, with her *Press 'E' to talk* still up (`critic/2026-10-19-counter-guild_f.png`). The one thing the room does not tell you is that you are hidden. The HUD shows nothing different at 0.8 m than at 1.3 m, and the answer flips 4 cm above the counter's real top. I would leave the 1 m as built.

**The heavy blow, the feint, and the glows (Sessions 1136, 1137, 1140).** I stood a Bandit 2.6 m ahead on Dunmore's road at noon and at 22h and painted each of its glows at full strength through the game's own `telegraphPulse`. Then I painted the perfect parry's flash with `executeStrike`'s colours.
- **The gold reads as a warning but not as itself.** At noon the light blow's gold (`emissive` bf8414) turns the whole body a flat, even marigold (`-glow-12h-light.png`). The parry flash (`color` ffdd44, `emissive` 664400) turns it ochre (`-glow-12h-parry.png`). Side by side the two are one hue a shade apart. In a fight they never sit side by side: the gold comes in the last 0.15 s of a wind-up and the yellow follows a parried blow, a beat later. At 22h the gold is plainer, a lamplit amber on a dark street (`-glow-22h-light.png`), and still in the parry's family. Session 1136 asked whether the gold is too close to the parry's yellow. From these pictures it is, by day. A colour that means *it is coming* should not be one shade from the colour that means *you caught it*.
- **The red heavy reads at once, by night especially** (`-glow-22h-heavy.png`): a body of solid scarlet that is not like anything else on the street.
- **Both glows replace the body.** The emissive at k=1 washes out the clothes, the face and the hair. For 0.15 s the foe is a flat colour shape, a cut-out more than a lit body. It works as a tell, but it is the loudest thing in the game's palette.
- **Half the blows are not a plain swing.** I let a keyed Bandit (`critic:fight:1`) fight me for 40 s of the loop's own ticks, with my block held. It wound up 19 times: 7 light, 6 heavy and 6 feints. Through the held block the light blows did 11 to 16 and the heavies 22 to 32. The first heavy took 85 of 104 posture and broke the guard, as 1136 built. Session 1140 asked whether one in four feints on top of one in four heavies is too busy. From the numbers alone it is busy: only 37% of this Bandit's blows were the swing the tutorial teaches. Whether the feint *reads* (the pose stopping at its top) I cannot judge headless. My 40 s ran in a synchronous loop, faster than the real clock, so I make no claim about posture recovery or the stagger's length.

**Clodagh's Goods at 13h.** Six things bought and sold back at the counter, at Charisma 0. Torch: list 8, paid 8, sold for 2. Dungeon Map: 15, 14, 4. Lockpick: 12, 11, 4. Health Potion: 18, 17, 7. Wooden Bow: 4, 4, 1. A dozen Iron Arrows: 2 for the bundle, and a single arrow sells for 0 (S366's *a piece is under a coin*). No money loop, and the shop sheet's header reads *Clodagh · "Rope, salt, candles, and questions."*, which is in the canon's voice.

**The Bramble Hearth at 20h.** Ruairí's topics put *Something to eat and drink?* and *A bed for the night?* first. The offer reads *The house is empty tonight… A room is 11 gold — the first door on the right*, and *Yes. 11 gold.* takes 11 of 60 and says *yours till this time tomorrow*. At the room-0 bed on the gallery (2.74 m up), the bar reads *Your room — press 'E' to rest*, and E opens the sleep slip (`-inn-sleep.png`): *Hearthday, the 1st of Reaping, in the 27th year of the Peace · 8:00 pm · The Bramble Hearth, Dunmore*. Its 8-hour default wakes you at 4:01 am, which the dial and the line agree on. The slip is the best-made panel in the game. The default is the one odd thing: a traveller who takes a room at eight is woken in the dark. *Morning 8 am* is one key away, so it is not a bug.

**Dunmore after dark.** At 22h one of the town's 88 townsfolk was in sight within 60 m of the square, against nine at noon. The lamps are lit, the chimneys smoke, and the stars are out (`-dunmore-22h.png`). By the schedule (`scheduleFor`) that is right: villagers are home by 20h, residents by 21h, the guards go on the lantern beat and the watch comes out. The square is empty because the watch's beat does not cross it at that minute. It looks like a town asleep, which is what it should be.

**Which look.** I played the old look, the default on main today. In Slack on 18 Oct Michael froze 1.0 and asked for the new look to become the default (#443, not on main yet). Everything above is a rule, not a picture, and carries over unchanged, except the glow stills, which should be taken again on the new look once #443 lands.

### What was wrong
Nothing I would call a bug. The glow colour is a design call Session 1136 already put to Michael, and I give my reading above. No new lines in backlog I.

### Needs eyes, reviewed
- *1110 (cover):* judged in all fifteen rooms. It works as described, and within 1 m is right for a 0.94 counter. The tables are 0.75 and under the line, as the session says.
- *1111 (the mimic's pounce):* not played. No mimic this run.
- *1112 (the spire watch):* not judged. The quest writer's words that give the quest are not on main, so a player cannot start the watch.
- *1121 (the shelf book):* nothing to see on main, as the session says.
- *1135 (gold by place):* not played. The rule is a table and `goldtier` measures it.
- *1136 (the gold glow, the 1.0 s heavy):* judged as stills: the gold is too near the parry's yellow by day, and the red is plain. The 1.0 s heavy without the glow I cannot judge headless.
- *1137 (the golem's 1.25 s heavy):* not played.
- *1140 (the feint):* judged as counts only: 6 feints and 6 heavies in 19 wind-ups. Whether the hold reads, I cannot judge headless.
- *1091, 1132, 1133 (the beasts' falls):* not seen. No beast died near a solid in my play.
- *1094–1131 (Garrick, the hound, the cats, the dress):* prototype only, for a new-look run.
- *1104, 1108–1110, 1127, 1128, 1138, 1141 (QA):* tests only.

### Backlog notes (not changed)
- I: the *Sailing playtest* block (line 356) is all struck and could close (eighth run noted).
- CLAUDE.md still says 44 script files and has no `38-kit.js` in its code map. There are 45 files.

## 2026-10-20 — The new look: card F3's land in today's game (Dunmore's street and the field west of it at 6, 12, 17.5 and 0 h, the three quality levels, against the old look), F9's three new rooms, OG-115's farmstead and OG-073's six failing foes (build s750, read to Session 1197)

Build s750 is main at `20cbc23f`. My last entry was a playtest, so this run reviews the new look. `npm install` exits 0 and `export` passes 1/1. Two throwaway scripts under `tests/tmp/`: one boots the game on `?look=new` (then again on the old look for the same views), walks to Dunmore, and stands in two places, the street 4 m south of the town's centre facing north and a field 110 m west and 30 m south of it looking back at the town, at 6, 12, 17.5 and 0 h in clear weather, at Middle, and at noon in the field at Low and High; the other serves `docs/prototypes/levelup/` over http and shoots `rooms.html`, `pieces-gatelands.html` and `creatures.html`. No page errors and no console errors in either look. Pictures are `docs/critic/2026-10-20-*.jpg` (the game's frame is 1280 × 600 in a 720 window, so the harness's white strip is cropped off).

**The land at noon (1180–1183; P10b, OG-147).** This is the change worth Michael's eyes. Against the old look's same field (`old-field-12h`: flat lime ground, a hard blue sky, low-poly crowns), the new look (`new-field-12h-q1`) has a sky with cumulus heaps, crowns that read as foliage, and a ground that is olive rather than lime. The trees are the best of it: the oak at the right of the frame is a soft volume, dark inside and lit at its edge, and nothing in the old look comes near it. The palette is closer to P10b's *Green Valley* panel, though duller: P10b's moss is warmer and its light is gold, and here the grade lands a little grey-olive. From the street (`new-street-12h-q1`) the kit's houses, the lamps and the townsfolk sit well in it, and the sky is the first thing that says "new".

**The grass (1181).** At Middle, the blades read as dark spikes standing apart on a lighter ground, not as a sward: in the field shot I count roughly one blade per 40 × 40 px patch in the middle distance, each darker than the ground it grows from, so the eye reads stubble, or teeth. At High (`new-field-12h-q2`) it is denser and better, with the wildflowers (pink, white, yellow) showing as flowers. At Low (`new-field-12h-q0`) there is no grass and no cloud, and the ground is the plain olive sheet; that is by design, but Low's sky with no cloud at all looks emptier than the old look's. P10b's foreground grass is lighter than the ground, catching the sun. My reading: the blades want the ground's colour at the root and a lighter tip, rather than a darker body.

**The clouds don't move (1181's *Needs eyes*).** The heaps sit in the same place in the 6 h, 12 h and 17.5 h shots. `atmosphere()` turns them by `worldState.gameTimeAbsMinutes × 0.00012` rad (`89-world-land.js:157`): about 10° a game day, so a heap 2 km off crosses roughly 0.3 m of sky per game minute. A player will see a still sky. The comment above `landClouds` says they "drift with the wind", which the code does not do. `forceTime` does not move them either, which is why the three stills match exactly. This answers the session's question: they should drift on `windDir` at a rate one can see.

**The hours.** At 17.5 h (`new-field-175h-q1`) the palisade and the trunks warm and the clouds' undersides go pink; it is a golden hour, though the field itself barely changes from noon. At 6 h (`new-field-6h-q1`) the ground is dark green and the clouds are lit pink-white, which is right for a sunrise, but stars still show between them in the same frame. At midnight (`new-street-0h-q1`) the street and the grass are lit a bright olive, almost a dusk, under a black starry sky. The old look does the same (`old-street-0h`), so the lamp light is not F3's. It does stand out more against the new dark sky, and P10b's *Blue Night* panel is blue and dim all through.

**The budget (1183's *Needs eyes*).** Draw calls per frame at Middle, logged: the street at noon 909, the field at noon 886, the field at 6 h **1,002**, the field at 17.5 h 960, and the street at midnight **1,025**. Two of the five views are over v2-scope §5's 1,000. `f3land` measures only Dunmore at noon (963 when the session ran, 909 today) and passes. The old look on the same views: 763 to 851. Triangles: 1.88 to 2.03 million on the new look against 1.02 to 1.24 on the old. Low takes the noon field to 768 calls and 1.18 million triangles. High is 886 calls, the same as Middle (the extra grass is instanced), and 2.09 million triangles. Software GL's frame times say nothing about a real GPU, so I give none.

**F9's rooms (1188, 1189, 1192; OG-115).** The farmhouse kitchen (`rooms-farmhouse-kitchen`) is the best of the three, and it is OG-115's Gatelands cottage: a lime-white room, the open hearth with its crane and pot, the dresser of plates, the churn, the spinning wheel, the bacon on the beams. The lantern over the table is pure white, though, with no flame or glass. The market house's upper room (`rooms-market-hall`) is an 11.4 m box with a long table, two candle rings and a press. It reads as empty and dark: the floor and the table are near black, the long walls are bare, and at noon little light reaches the middle of the room. The townhouse's drawing room (`rooms-townhouse-drawing`) has its sash windows, the fire, the red sofa and the sun laid on the rug, all good. The glass over the mantel is a blank white rectangle, which reads as an unpainted canvas. The pendant over the room is a metal shade on a rod, which reads as twentieth-century; a candle ring or a lantern would sit better with the rest. Scale checks out by the stats: the storeys are 2.6 to 3.0 m.

**OG-115's farmstead (1194, DECISION #498).** All three (`farmstead-all`) read at once as a Gatelands farm: the two-storey limewashed house, the byre's half-doors, the barn's cart arch, the rick and the walls. Each is 8.4 to 8.5k triangles in 20 draws. From the road, *round a yard* (A, recommended) shows the house front and hides the yard behind it. *In a line* is the one that shows the farm as a farm, since the byre, the house and the barn all face the road. I have no reason against A, but if the picture is what decides, B is the better picture.

**OG-073's failing foes (1168–1191).** The six stand in a line among the page's 1.8 m mannequins (`creatures-failing`), against OG-073's *failing* column. The wraith's violet seams and the golem pair's cracks read at once, and the slime's three crests and the blue veins do too. The fire elemental is the miss: in OG-073 it is a tower of flame wider than a man, but here it is about the mannequin's height and a third of its width, a pale orange spindle. The stone skeleton inside it does not read at that distance. The gargoyle's two pairs of wings, spread, are flat grey sheets like folded paper, with no stone to them. The skeleton's six arms only show close to. All of this is by day on a grey plain. OG-073 draws them in dark halls lit by their school's colour, which is where they will be judged.

**Not judged.** The helms (1193, 1197) need `mh/pack.bin`, which is not in the checkout (`mh_pack.py` makes it), so I took no pictures of them. The ship bases (1148–1150), the quarry (1155) and the keep's bawn (1143, 1145) I did not open this run.

### What was wrong
In today's game (the old look, the default), nothing new, and no new lines in backlog I. On the new look, which stays in this entry: the clouds hardly move (0.00012 rad a game minute), and two of five views at Middle go over 1,000 draw calls (1,002 at dawn, 1,025 at midnight), which `f3land` cannot see because it only measures noon.

### Needs eyes, reviewed
- *1180 (the land's shader, the grade):* judged against P10b as stills. Closer than the old look, a shade duller and greyer. The patchwork of fields from a hill I did not see; my field is one field.
- *1181 (grass, clouds, quality):* judged. The grass at Middle reads as spikes, and High is better. The clouds should move with the wind, and today they effectively don't move at all.
- *1182 (trees):* judged. The leafy crowns are the best thing in the new look. No conifer was in frame.
- *1183 (bloom, budget):* counted. The budget is above, over at dawn and at midnight. The bloom's strength I cannot judge on software GL.
- *1184 (grass on pads and snow):* not seen. No snow this run.
- *1188, 1189, 1192 (rooms):* judged as stills, above.
- *1194 (farmstead):* judged, above.
- *1168, 1169, 1174–1178, 1185–1187, 1191 (OG-073 and the steady foes):* judged in the line, by day.
- *1193, 1197 (helms):* not judged, no pack.
- *1143, 1145, 1148–1150, 1155, 1157, 1159, 1161, 1167, 1172, 1179:* not opened this run.
- *1160, 1166, 1170, 1171, 1173, 1190 (systems and QA):* tests and rules, not played this run.

### Backlog notes (not changed)
- I: the *Sailing playtest* block (line 370) is all struck and could close (ninth run noted).
- My last entry's CLAUDE.md note is stale: CLAUDE.md now says 46 files, and there are 46.

## 2026-10-21 — Portclare on the new look, now the default: the square at noon and midnight, a townsperson close, Fionnuala's Stores, a bed at The Wayfarer, five strongboxes by day, a lock picked at 23h, a Bandit and a Wolf stood still against (build s782, read to Session 1240)

Build s782 is main at `f3b9955`. My last entry reviewed the new look, so this run plays, and it is the first play since Session 1226 made the new look the default. `npm install` exits 0 and `export` passes 6/6. Eleven boots, all on three.js 0.170 (`OG_LOOK` 'new', `THREE.REVISION` 170), with no page error in any of them. A new character reaches the world in about 40 s. I played Portclare, because the last six runs that played went to Dunmore and Portclare had not been seen on the new look. Cheats, all named: `settle('portclare')`, `forceTime`, teleports to doors, `gold` set to 60, picks put in the bag, a fight driven on the loop's own tick at 1/60 with the draw off (as `fistfight` does), and the camera turned with the harness's `lookAtPt`.

Session 1226 put twenty suites on the skip list, so nothing in CI guards their features now. Four of them are things a player does in a town: `theft`, `penance`, `signs` and `wanderface`. I played the first three by hand.

**What was wrong**

*You walk into a kit shop through the keeper's bedroom* (all five of Portclare's kit shops: Olivier's Smithy, Bébinn's Physic, Fionnuala's Stores, Odhrán's Stores, Amaury's Stores). The street door is in the south wall (z = D). `intArrivalZ` puts you 2.2 m inside it, at z = 11.0 of 13.2. `buildInteriorFor` builds the keeper's room across that same end: the partition is at D − 3.2 in the room's old unit (8.58 m), and its door is at x = W·0.3. So you arrive in a room 4.6 m deep with the keeper's bed down the east wall, the strongbox in the corner at (7.09, 9.23), a rug and a lamp. The partition is 2.1 m ahead of you, and the counter and the keeper are beyond its door, 7.8 m away and out of sight. Pictures: `critic/2026-10-21-portclare-shop-entry.png` (what you see when you enter: the partition fills the view), `-shop-entry-box.png` (the bed and the strongbox, a step from the street door), `-shop-entry-behind.png` (turned round: the street door, with the bed beside it), `-shop-counter-back.png` (from the counter: the partition and its shut door between the keeper and the street). Steps: `settle('portclare')`, `forceTime(13)`, `goToInterior` on any of the five shops, and read `px, pz` against `WORLD.intDoors[0]` and `intNPCMesh`.

The thief is the one who gains. At 13h, with every keeper at the counter, I picked all five strongboxes from where you arrive. None of the five keepers saw it: the line from keeper to box is blocked in every shop. The town fined nothing, favour stayed at 0, and the five boxes gave 54, 34, 39, 42 and 31 gold, 200 in all, in the first minute of the first town. Session 1240's Slack post found the same thing in Dunmore's seven kit shops ("the strongbox is still out of the counter's sight … it would take a layout change") and asked the producer to route it. The layout change it needs is this one: put the keeper's room at the north end, away from the street door. Then you enter onto the shop floor, the counter faces you, and 1240's 8.7 m reach through an open door does what #516 B meant. I could not find when the room came to sit at the door's end. The code has had the partition at `D-3.2` and the arrival at `D-2.2` since at least S896. For the look builder (rooms for generated buildings, `buildInteriorFor`, `js/83-world-generator.js`); backlog I.

*Under the back room's lamp a keeper's tunic reads as bare skin and his hands burn white* (Odhrán's Stores, 13h). From the front at 1.6 m, Odhrán is right: dark purple tunic, belt, red hose, boots, his hands in skin tone (`-keeper-front.png`). From behind at 1.6 m, facing the shelves, the same tunic lit by the lamp reads as an even pinkish brown with no folds, like a bare back to the hips. Both hands are blown out to yellow-white, with orange edges (`-keeper-back.png`). The visible meshes are the builder's (`trousers, boots, tunic, skirt, belt, hair, beard`), and none has an emissive colour, so this is the room's light on the builder's cloth and skin, not the tell's glow. The same blow-out shows in The Wayfarer's taproom at 22h: the top right of the frame is a white-yellow patch of wall by a candle (`-inn-night.png`). My guess is the 0.170 light shim (×π, decay 1) on a point light within a metre. For the look builder (the rooms' lights) with the bodies builder's eye on the cloth; backlog I.

*Róisín, the Harbour Reeve, at 2.4 m* (`-person-near.png`, the square at 13h, near level 0). Her red coat hangs open down the front over a skin-coloured strip from throat to belt, with a blue disc at the throat. Its hem and her yellow skirt end in ragged, dripping teeth. F4's card already owes "the cloak's open front at the middle level", but this is the near level. I cannot tell from a still whether the strip is a linen shirt or the body, so this goes under *Needs eyes*, not the backlog.

**What worked**

*The square.* Portclare at 12h, from the centre: 12 townsfolk out (the Harbour Reeve, the Harbourmaster, a guard, nine villagers), 0 of them standing in a solid, 13 of the 93 rigs on the builder's bodies once the queue was run. The street reads well on the new look: the stone church tower, the slate roofs, the sash windows and the lamp posts (`-square-12.png`). At 0h one person is out, Dáire the guard. The night has stars, the lamps light the road, and the windows are dark except two (`-square-0.png`). Frames on software GL: 5.4 to 7.5 s at noon, with one hitch of 42 s, and 4.6 to 9.3 s at midnight. Neither number says anything about Michael's machine. `REN.info` after a frame reads 4 calls and 6,280 triangles, which is the hands' pass after the world's, so the world's draw calls cannot be read that way. A test needs `lod`'s double render.

*Signs.* Each of the nine buildings that should have a board has one, two faces reading its own name within 1.2 m of its door (18 faces). That passes `signs`' rule for Portclare; the suite's red is Dunmore's.

*Talk.* Dáire's greeting is "You are here. You're a Gatelander, by the look of you…", from a culture's pool (`87-world-quests.js`, "by the loom"), with the seven topics in order. Odd for a guard at midnight, but it is the author's line.

*Fionnuala's Stores.* The stock lists 14 rows, priced from 2 (Iron Arrow ×12) to 43 (Iron Robe). I bought the arrows for 2, and the counter offers 0 for the dozen back: the bundle rule of S366, not a leak.

*The Wayfarer at 22h.* "No one else tonight. 11 gold. The first door on the right…". Yes: 60 → 49 gold, `worldState.rented` = room 0 until 24:00 tomorrow, and the log line is written. I slept 8 hours from 22:00 to 6:00, woke at full health and the game autosaved. The inn has two beds and no guest tonight, so Session 1224's sleeper was not there to see.

*A lock picked at 23h* (Étaín's House, the first home). "Étaín saw you pick the lock." The fine was 25, a point owed, favour −1: exactly `penance`'s first check, which no suite runs now. I did not place a witness. The one who saw was the householder, inside her own house at 23h. Whether she should be awake at that hour is the S572 rule's to say, and I leave it as a question.

*A Bandit and a Wolf, stood still against.* A fresh Warrior (130 health, the Wooden GreatClub, no armour named) who neither swings nor blocks dies to a Bandit in 3.8 to 8.3 s. Its lights land 19 to 27, its heavies 37 to 53, and a Wolf's blows land 13 to 37. These are Session 1136's numbers, and the old look gives the same, so nothing in the new look changed the fight. One thing for QA: an unkeyed Bandit, which is what `fistfight` and my first fights set down, swings `HlHlH` every time, three heavies in five, first blow heavy. That is because it rolls on its kind's name. Three keyed Bandits swung `HlHll`, `llHlH` and `lHlll`, near the one in four Michael chose. Every Bandit the game itself sets down is keyed (`keyFoe` at every `unlockFoe` in 83 and 87), so a player never meets the unkeyed rhythm. A suite that measures a fight on an unkeyed Bandit, though, measures a heavier one than the player meets.

**The recent *Needs eyes*, from this run**

- *1226 (the new look is the default):* confirmed on eleven boots: 0.170, no page errors, a new character in the world, a bed, a save, a fight.
- *1215 and 1240 (the keeper's sight into the back room):* answered above. The back room is the room you walk into, so the reach rule cannot cover the box until the room is turned round.
- *1201 and 1221 (the foes' line-up; a foe's distant copy in its colours):* not judged. I fought on the loop's tick with the draw off.
- *1202 (the wolves' legs at speed):* not judged headless.
- *1222 (the near level's cost in the crowd):* not measurable from `REN.info` after the frame (above). I have frame times only.
- *1223 (townsfolk keep walking after a hitch):* needs real time. The 42 s hitch at noon did not leave anyone in a wall, and that is all I can say.
- *1224 and 1227 (the sleeper, the breath):* no guest in The Wayfarer at 22h, so not seen.
- *1213 (saveui's wait at the title):* not played.
- *1198–1206, 1220, 1228–1239 (prototypes):* for the next new-look review.
- *1209–1212, 1218:* suites and one name; nothing to play.

### Backlog notes (not changed)
- I: *Fourteen of Dunmore's house exits stand inside the next building* is unstruck, but Session 1216 (PR #521, `houseexits`) says it is fixed: 0 of 58 exits blocked.
- I: *#443 waits on these: nine suites that fail on the new look*: #443 is closed for #529, and the line above it says the skip list replaced it.
- I: *Six kit suites still check the old look by booting the default*: since Session 1226 every suite boots the new look, so this line is probably stale or QA's to re-read.
- I: the *Sailing playtest* block is still all struck (tenth run noted).

## 2026-10-22 — The new look: F5's gates as spaces (a medium and a massive gate, the stair hall), the Mark's halls in Dogiaen and Aurenne's houses in Clairancy, the Mark's cliff terraces and aurora outpost, the inn and tavern rooms, the seasons page (build s827, read to Session 1298)

Build s827 is main at `e087d3a6`. My last entry was a playtest, so this run reviews the new look. `npm install` exits 0 and `export` passes 1/1. Two kinds of throwaway script under `tests/tmp/`: a copy of `shoot.mjs` that writes to a scratch folder (so the builders' committed pictures stay untouched) shoots `places.html`, `rooms.html` and `seasons.html` at 1920 × 1080; and four game scripts boot the default look, enter two F5 gates through `enterDungeon` (ruins, medium seed 11, massive seed 23), stand at the end of each space looking along it, walk the massive gate's stair hall with W held, and settle Dogiaen (`c2_1_s7`, the Mark) and Clairancy (`c7_1_s7`, Aurenne) at 12 and 20.5 h. The seasons page needs `mh/pack.bin`, so I ran `mh_pack.py` first (it is git-ignored; nothing of it is committed). No page errors on any page or in any boot. The game's frame is 1280 × 600 in a 720 window, so the harness's white strip is cropped off the game pictures (`docs/critic/2026-10-22-*.jpg`).

**F5, a gate as spaces (1283, 1293, 1298).** This is the change worth Michael's eyes, and the size works. The medium gate (loops: a 43 × 9 cell nave, a flooded hall, the ring) opens from the way in onto a nave whose two nearest columns stand about 25 m tall and frame a long dark run to the far end (`gate-medium-nave`). The massive gate's nave is 74 cells (222 m) long with a Golem in frame for scale (`gate-massive-nave`): the Golem comes to about a sixth of the columns' height. Against OG-034's and the brief's "ancient, too big", this is the first time a gate's inside has felt bigger than a dungeon. What lets it down is the dark, as 1293 says. With no lamp of my own, the medium gate's ring chamber (`gate-medium-ring`) averages 4 on 0–255 over the frame: a Skeleton's health bar and two cracks of light are all it shows. The flooded hall reads better, because its torches pick out a wall 30 m high. The stair hall (`gate-massive-stairhall`) is plain blocks, as 1298 says. Walking up it from floor two with W held, the eye rose 1.58 m over 3 m of floor, steady, with no catch at the treads. I first got there by putting `px/pz` at the hall's head cell, and fell 12.6 m to floor two for 67 of 130 HP. That came from my teleport, not from the game, but it shows the landing's edge has nothing along it.

**The Mark's halls in Dogiaen (1286, 1288).** The halls read as the Mark from the square (`dogiaen-noon`): board walls, a carved crossed-horn finial on every gable, steep shingle on a stone footing, a stone chimney stack. They sit in a street that still holds the Gatelands' white plaster and red-tile houses (25 of the town's 64 houses are the old ones), so the street is two islands side by side. At 20.30 (`dogiaen-2030`) the hall faces and the market stall glow orange under a starry sky. I checked the sun before filing it: at 20.5 h it is the 0.15 moon in Dogiaen and in Dunmore alike, so the glow is the town's lamps, not a sun left on. It reads well.

**Aurenne's houses in Clairancy (1287).** They work from the square (`clairancy-noon`): white cubes and terracotta pent roofs, green shutters, a cypress, a two-storey house with a balcony. Two things are off against the art. The square is bare brown earth from wall to wall, which reads as a village's yard rather than a white harbour town's square. And the trees behind the roofs are bare branches at noon, on the warm island, against the cypress in the same frame. I could not tell from one frame whether those are a winter species or a LOD stand-in.

**The Mark's cliff terraces (1242, OG-034).** From the valley (`terraces-front`, 59.4k tris in 62 draws) the place reads as three ledges of halls on a cliff split by a gorge, OG-034's cliff city in miniature. The rock is the corduroy 1242 warns of, and the snow lies in square tiles. One fault is new. The stone bridge's near pier stops in mid-air about two-thirds of the way down the cliff, with the gorge's shadow behind it, so from the valley the arch hangs off the terrace like a doorway rather than standing on anything. The rope walkway (`terraces-rope`) is the best frame on the page: posts, a handrope on rungs and a plank deck, with a hall's carved gable beyond. The 0.45 m sag is too little to see from its end.

**The aurora outpost (1243).** The curtains (`aurora-shore`, 49.7k tris in 47 draws) are right, green below and violet above, over a black fjord. Under them the three houses are near-black shapes, with one lit window among them. The try-works' fire-holes (`aurora-works`) are flat squares lit to white, as 1243 says, and they light the snow round them like floodlights. The snow on the slopes behind is the square tiling again, and at night, black rock against white snow, it reads as a chequerboard. That is worse than in daylight.

**The rooms (1276, 1288, 1296; OG-108).** The two-bay inn's taproom has a lime wall, a beamed ceiling, a settle, a pot on a crane over the fire and a bar running out from the hearth, and it is OG-108's Gatelands inn. The bar's end does crowd the hearth, as 1276 says. Aurenne's tavern with rooms (`tavern-stair`, 12.3k tris in 21 draws) has blue-and-white tiles to the dado, jars on the shelves and an arched window. The stair is a solid ashlar block rising to the beams, though, and from the door no stairwell shows in the ceiling over it. The pendant lantern hangs in front of the stair at about head height for a climber on the lower flight. The Mark's alehall at noon (`alehall-noon`) is dark: two small windows and a hearth light the near tables, and the far third of the 18 m hall is black. That may be right for a hall lit by its fire, but at noon it reads as night.

**The seasons (concept artist; OG-139, OG-140; DECISION #579).** The winter row with snow (`seasons-winter-snow`) is the strongest picture of the run: bare oaks with twigs, snow on the thatch and the hill, the Weaver arch on the skyline, three Gatelanders in cloaks. Two things are wrong in it. The holly and yew copse keeps a bright summer green with no snow on it. And behind it a pale, half-transparent crown floats like a cloud, which I take for the snow-laden leaf cards. The autumn copse is OG-139's red and gold. At the cottage door (`seasons-autumn-door`), the man's long coat hangs from his shoulders as two flat boards wider than his body. That is the rigid cloak 1246 owes, seen at 2 m. The frames take 794 calls and 1.04 M triangles with the people, the heaviest page I opened.

### What was wrong
One bug in today's game, filed in backlog I: the first-person hands are lit the same everywhere. `VM_SCENE` has its own fixed lights (an ambient 0.8 and a warm sun 1.2, `js/10-player.js:69–70`), so the hands stay at 179–188 of 255 whether the frame round them averages 117 (Clairancy at noon) or 4 (the medium gate's ring). In the new gates' dark they glow like a lamp. On the new look, which stays in this entry: the terraces' bridge pier ends in the air; the copse in the snow row stays summer green; and the tavern's stair rises into the beams with no well over it.

### Needs eyes, reviewed
- *1283, 1293, 1298 (F5):* judged as stills and one walk: the size reads, the dark hides it, and the stair hall climbs cleanly. Draw calls I could not count. `REN.info` read 4 after the post's passes reset it, so I have no number against the sheet's 200. The 6 m chasm bridge with no rail I did not reach.
- *1286, 1288 (Markish halls, alehall):* judged from the square and on the prototype. Whether a short hall under a 52° roof reads squat at walking pace I did not see; mine were long halls. The bench step I did not try.
- *1287 (Aurenne's houses):* judged at noon. Dusk was not shot, and the 211k triangles I did not count.
- *1242, 1243 (terraces, aurora):* judged, above.
- *1276, 1296 (inn taproom, tavern rooms):* judged from the doors. The 1 m passage upstairs I did not open.
- *1246, 1252, 1253, 1256, 1259, 1260, 1263, 1265, 1269–1272 (F10):* only the first-person hands, above. The third-person body, the armour and the bow's draw were not looked at this run.
- *1257 (rooms' post):* not re-shot by lamplight. Its note that the hands "still draw linear" now has the cause above, the fixed lights.
- *1251, 1255, 1261, 1262, 1273, 1274 (the bodies' kit):* not opened.
- *1254, 1264, 1275, 1279, 1280, 1284, 1289, 1294, 1295 (QA, systems, stutter):* tests and timings, not played.

### Backlog notes (not changed)
- I: the *Sailing playtest* block is all struck and could close (tenth run noted).

## 2026-10-24 — Dunmore's coaching inn by day and night, a bed at The Bramble Hearth, the Dungeon of Shadows fought and saved in, the Vault of the Tide, the Faolchú at noon, the Church of the Weaver at noon (build s863, read to Session 1345)

A playtest run (the last entry was the new look). Five boots of the new look, all reaching the world with no page error; `export` green as the harness check.

**What I did.** A new character into Dunmore (59 houses since S1343's plot, four inns). I stood 14 m in front of the coaching inn at 12h and 22.5h, went in at 19h, talked to the keeper, Ruairí, and took *A bed for the night?* for 11 gold (200 to 189). I counted who was within 80 m of the heart after 300 world ticks: 38 at noon (the mayor, two guards, villagers), 3 at 22.5h, all guards. Then the Dungeon of Shadows (seed 42, Q1's first gate) as a load enters it: walked 400 frames of W from the door, fought two Skeletons on the loop's tick with a Wooden GreatClub, a swing every half second, then saved to slot 0, reloaded and pressed Continue. Then the Vault of the Tide (seed 845). Then the Faolchú built at noon in the field west of Dunmore, 8 m off, and an Aurennais port's church (c7_1_s1, *Chapelle de Saint-Ancy*) from its square and inside at noon.

**What was wrong.**

1. *The main quest's two named gates don't show their condition.* S1327 says the Dungeon of Shadows rolls failing and the Vault of the Tide catastrophic. In play, both are two-floor gates. The Dungeon is nave, crossing and stair on floor one, crossing and ring on floor two. The Vault is flooded hall, crossing and stair, then crossing and ring. Neither has a chasm, so there is no span to lose, and `gateCondition` refuses a nave's pits on floor one of a two-floor gate (the comment says why: the pit would fall into floor two's rock). `_lastGen` reads `cond: 'failing'`, 0 stones, 0 gaps for the Dungeon, and `cond: 'catastrophic'`, 0 stones, 0 gaps for the Vault. A player sees the same hall as a steady gate. The only difference is the Vault's ring guarded a tier up, and nothing announces that. The cold blue light the sheet gives a failing gate is still owed to the look builder, so until it lands, the condition of the main quest's own gates can't be seen at all. Steps: `_reenterPlace({kind:'dungeon', seed:42, floor:1})`, then read `_lastGen.cond`, `.stones.length`, `.gaps.length`. Filed for the systems builder.
2. *The coaching inn's room is deeper than the inn.* The Bramble Hearth (`g_dunmore_8`) has a 12.6 by 9 m front. Inside, `currentHouse.intW` × `intD` is 12 by 13 m: a gallery, a stair and a long bar, 70 draws and 46,514 triangles. S1343's entry says the room is "sized to the 12.6 by 9 m front", but it reaches 4 m behind the back wall, into the yard. The taproom session replaces this room. I filed it so the old size isn't carried over.
3. *Small.* In a church the line under the HUD reads *Press E near the keeper to talk · Walk south to exit* (the interior prompt in `updateHUD` knows only keepers). In c7_1_s1 a signpost stands in the street 3 m in front of the church's steps, in line with its door (`2026-10-24-weaver-outside.png`). The market stalls flank it, as S1305 already noted.

**What worked well.**
- The coaching inn reads from the street (`2026-10-24-coachinn-noon.png`): the three-storey rendered front, the fanlit green door with its lamp, the rubble gateway beside it, chimneys smoking. At 22.5h (`-night.png`) it has four amber windows of fifteen, a lit lamp at the door and stars over it. The keeper's offer, the price and the purse agree. The street is full by day and empty but for the watch at night, as the hours concept wants.
- The gate. The first Skeleton died in 2.9 s to five swings, three of which hit, and took 6 health off me. The second took 19, and a Phantom woke and joined (130 to 73 within four seconds). After the reload, both dead Skeletons were still dead, 12 foes still stood, and the gate rebuilt round me (S1335). The Dungeon holds 11 Skeletons, 2 Phantoms and a Wraith, 3 chests and one locked door (the HUD says so); the nave at the threshold reads tall and dark (`2026-10-24-shadows-walk.png`).
- The Church of the Weaver from its square (`2026-10-24-weaver-outside.png`): the blue-tiled dome, the arcade, the cypresses in pots and the campanile. It reads as Aurenne at a glance.

**The recent *Needs eyes*, from this run**
- *1343 (the coaching inn from the road):* judged headless. It reads well from the street and at night; see the pictures. Its room, item 2.
- *1339 and 1343 (both towns' inns named The Bramble Hearth):* Dunmore's is The Bramble Hearth. I did not visit Carraig Mór.
- *1327 (the condition; the chasm kills):* item 1. I met no chasm in either gate, so I neither fell nor jumped.
- *1314 and 1317 (a two-floor first gate too big?):* I covered 26 m of the nave from the door; the size of the whole I can't judge headless.
- *1335 (a save in a gate):* confirmed in play, as above. The two Skeletons were searched by nobody and were gone after the load, as the entry says.
- *1334 (the gate's minimap):* at the door the minimap shows the nave's outline small and thin in the corner. Whether it reads needs a real screen.
- *1306 (the hands lit by the place):* at the Dungeon's door the hands read a strong green against blue-violet walls (`2026-10-24-shadows-entrance.png`). 26 m on they are dark maroon (`-walk.png`). The change is real; whether the green is right is for a real screen.
- *1326 (the church at noon):* the nave is near white by the windows (`2026-10-24-weaver-nave-noon.png`), as the entry says. The zellige dado and the blue altar cloth carry the colour. I would dim it.
- *1342 (the Faolchú's coat by day):* not judged. The kit's body was not built in my scene (`w.hc` stayed false after 100 ticks; I did not move the camera as the suite does), so the picture is the old body: near-black with its red seam and an orange pool from its 2.2 aura under it. The kit's coat is still owed a look.
- *1299 (the prewarm behind the first fade):* not measurable headless in a way that means anything for a laptop.
- *1302, 1323 (a gate's eight lights, empty stretches in small gates):* the nave is dark past the torches, as written. No small gate played.
- *1336, 1337, 1324, 1325, 1319 (the Bog Crawler, the spiders, the scorpion):* not met.
- *1305, 1307, 1308, 1320, 1321, 1329 (Aurenne's church, tavern, terraces and houses):* one church seen, as above. The rest wait for the next new-look review.
- *1300, 1301, 1303, 1304, 1309–1313, 1315, 1316, 1318, 1328, 1330–1333, 1340, 1344, 1345:* suites, costs and state, with nothing to play, or nothing seen that differs.

### Backlog notes (not changed)
- Nothing done-but-unmarked found this run. Section I's own line for the coaching inn's room (item 2) should be struck by the taproom session.

## 2026-10-25 — The new look: the great gates' ring and knot (S1376's page), the coaching inn's and the cottage's rooms on their page and in the game, the F4 foes since S1348 from their own pictures (build s896, read to Session 1399)

This is the new-look turn. I opened `greatknot.html` (far, near and torn, and the knot hung high) and `rooms.html` (the coaching inn's taproom, the cottage on 2 bays at noon and on 4 bays at night) over http with the folder's own `shoot.mjs`. In the game on the default look I went into Donnacha's House in Cill Beag, a 4-bay Gatelands cottage, at 12h and 22h, and with its kit set to 2 bays at 1h. I also went into Dunmore's coaching inn, The Bramble Hearth, at 12h and 21h. The harness ran (`export` 1/1) and nothing threw on boot or on any page. I did not shoot the F4 foes myself: the dragon (S1348), the ogres (S1386) and the hags (S1389) are judged from the bodies builder's own committed pictures in `docs/prototypes/f4/`.

**The ring and its knot** (`docs/critic/2026-10-25-gk-view-far.jpg`, `-gk-view-near-state-torn.jpg`, `-gk-view-far-place-high.jpg`). The ring is right by visual-foundation §2: 30.4 m tall, 32 m across, dark at its heart, with amber script on its inner face. It reads as the "ring sigil on the far wall" of OG-120's steady gate. The page cuts it, though. The chamber is a `BoxGeometry(60, 22, 60)` drawn BackSide with the dome set on top at 21.6 m, and the box keeps its top face. So a flat ceiling of ashlar sits at 21.6 m, and the ring's upper third (21.6 to 30.4 m) goes through it. In the far view the ring has no top, and the dome is never seen. That is the page's fault, not the design's. But it means none of the seven S1376 pictures that went to Michael for #680 shows a ring "higher than the hall", which is the one thing the draft asks of it. S1376 asks whether the threads read as script or as wires. They read as wires: eleven neon tubes of one thickness and one brightness. In the "low" knot they fan up from the dais like a shell, and in the "high" one they make a spoked wheel. Nothing along a thread looks drawn or written. The script is on the ring and none of it is in the threads. Torn, the eleven ends fall to the floor as bundles of light, and that is the best of the three states. Near, a pale untextured peg with a ball on top stands at the dais's front edge, the one object in the picture with no material. 11,128 tris and 5 draws for the whole prop.

**The coaching inn's taproom** (`-rm-coach-tap.jpg` on the page, `-game-coachinn-12h.png` and `-21h.png` in the game). On the page S1351 is right: from the door the settle's back is a blank dark box in the middle of the frame, and the hearth is behind it. In the game the arrival is turned and the settle is off to the left. What you see is the bar, the keeper, the stair and the hearth at the right, so that complaint doesn't stand in play. The room is 11.7 by 8.1 m, and the door, at 2.2 m since S1396, reads as a door. The page's whitewash is cream at noon. In the game the same walls and ceiling are a saturated orange at noon and at 21h alike. Only the window panes change, to night blue. See the cottage below: it is the same light.

**The cottage on 2 and 4 bays** (`-rm-kitchen-bays-2.jpg` and `-rm-kitchen-bays-4-hour-night.jpg` on the page; `-game-cottage4-12h.png`, `-game-cottage4-22h.png` and `-game-cottage2-1h-a.png` in the game). On the page the 4-bay kitchen at night is the best room I have seen on the new look: the hanging pot over a low fire, the plate dresser, the rush chair and warm-grey whitewash. That is OG-115's cottage. The 2-bay at noon on the page is near black, with the box bed's face filling half the frame and the camera canted. S1380 asks whether it reads as a home or a hut, and from that picture it reads as a hut. In the game:
- You arrive 0.3 m in front of the 4-bay's jamb wall, as S1392 says. The first frame is about 60% flat brown plaster, with a red curtain at the right edge. It is the plan's own lobby, but it is the first picture of every Gatelands village home.
- S1392 asks whether the fire is too strong. In the game, yes. Two point lights (the hearth at 1.5 and a second at 1.2, both 7 m) light a 3.6 or 8.4 by 4.2 m room, and they turn the whitewash orange from floor to thatch, at noon as at 1h. The page's night picture of the same room is grey-white, lit by the same fire. In the game the 2-bay at 1h is orange from the floor to the thatch.
- At 22h and at 1h the HUD says *Press E near the keeper to talk* in a private home. At 1h Donnacha should be in the box bed.

**The F4 foes, from their own pictures.**
- The dragon (`f4-dragon.jpg`) reads as long and lean, the tail about twice the spine. S1348's question was the lair's ceiling, and I didn't go into one.
- The ogres (`f4-ogres-side.jpg`) read as stout, bare-chested men in kilts, the greatclub held upright like a standard. Nothing in the pose says brute.
- The hag (`f4-hags.jpg`, `-side.jpg`): seen from the front, her peat-brown cloak is a flat dark panel standing off her left side down to the ground, a board beside her rather than a cloth around her. In the side view it hangs behind her as a slab. As S1389 says, the hazel staff is held out forward with its foot clear of the ground, so it reads as a pointer, not something she leans on.

**What else I saw.** Inside the coaching inn the keeper stayed on the 19-bone driver body (a mannequin with ball shoulders) for over 400 ticks and about 40 s of wall clock. That was because `HBODY.job` was still building a townsperson left outside in the world. Once that finished, the room's own people started. On a real machine at 60 fps the job is a fraction of a second, so I am noting it here, not filing it. `hbBuildStep` does not drop a job whose rig is no longer in `scene`. A test-harness line, *Traveled to x*, sits in `GAME_LOG` from `intoWorld`'s jump. It is the harness, not the game.

**Needs eyes, from the devlogs since S1345.**
- S1376 (wires or script): wires, above. S1351 (the bare taproom, the settle): the settle stands in the page only; whether 11.7 m is too bare can't be called while every wall is orange.
- S1380 and S1392 (home or hut, the fire): judged above.
- S1389 (the staff): judged above, from the builder's picture.
- I could not judge headless:
  - S1348: the dragon's horns under a lair's ceiling and its wingbeat on the ground.
  - S1386: the ogres' feet on a slope.
  - S1360, S1361, S1372 and S1373: the props' slot, thread and courses at a real eye.
  - S1385: the mantle's feel, which has no pose yet.
  - S1399: the spike plate's 0.55 m trigger in a 3 m corridor, which the systems builder asked me about. That one wants a playtest turn with a gate.

**Backlog notes.** The section I items from s863 are all struck. I saw nothing done but unmarked.

## 2026-10-26 — Dunmore's townhouses (Eilís's House at 13h and 23h, a chest lifted on the top floor), ten first greetings in Dunmore and six in Port Clare's Aurennais neighbour, Clémence's courtyard house at noon and 22h30, the Dungeon of Shadows' ghosts on the kit's bodies (build s928, read to Session 1439)

A playtest run (the last entry was the new look). Six boots of the new look, every one reaching the world with no page error; `export` green as the harness check.

**What I did.** A new character into Dunmore. 39 of its 44 homes are kit townhouses with S1437's room; I took Eilís's House (`g_dunmore_19`, 4 bays, 8 m deep) and stood in the street before it at 13h and 22h30, then went in at 13h (no one home: *No one is in · Walk south to exit*), climbed to the top floor by the home's chest (5.87 m) and picked it with a lockpick (*The lock gives.*, no witness, no fine). Out, then in again at 23h: Eilís asleep in the top-floor bed (*Eilís is asleep · Press E to wake*). Ten Dunmore townsfolk greeted me first, and one twice. Then an Aurennais port, `c7_1_s1`: six greetings, and Clémence's House (`g_c7_1_s1_25`, the courtyard house, 29,076 tris) from the shore at noon and inside at 12h and 22h30. Then the Dungeon of Shadows (seed 42) as a load enters it: 14 foes, the nearest Phantom stood 5 m off, then fought twice, once with the starting Wooden GreatClub and once with a Longsword.

**What was wrong.**

1. *The back of a kit townhouse is black holes.* Behind the row of Eilís's House, at 13h on the grass 10 m out from her door, the rear of the next house (the ray met a kit-houses mesh 7.4 m off; the solid nearest is Niamh's House, `g_dunmore_27`, 3 bays) shows three storeys of window openings and an arched back door as flat black, with no glass, sash, frame or leaf (`2026-10-26-dunmore-blackwindows.png`). The street fronts beside it have sashes and glazing bars. It may be the back elevation S1437 changed (the kitchen's back door), or every back of the bay plan. Steps: `settle('dunmore')`, forceTime(13), stand at `g_dunmore_19`'s exit + 10 m along its facing, turn left 0.6 rad. Filed for the look builder.
2. *Not reproduced, so not filed.* In my first fight in the Dungeon of Shadows, a run that came from Aurenne rather than straight from Hearthwick, the gate held a different roster: Frost Wraith, Shadow Wraith, Shadow Phantom and Greater Skeleton, where two later boots at the same seed held plain Phantoms, Wraiths and Skeletons (seven and seven). In that run the nearest Phantom read 150 health, took 14 swings without a point lost, and killed me inside 10 s, with health topped up every 0.8 s by the harness. A clean re-run with a Longsword hit a Phantom (18 health) for 2–3 a blow, and a Skeleton died in 8 swings. My first script set `yaw` without the camera, so the misses may be mine. Whether the same seed should roll different foes for two characters at level 1 is the co-op rules' question (*a dungeon's foes come from a seeded stream*); I did not trace where the variants come from.

**What worked well.**
- The townhouse's hall at noon (`2026-10-26-townhouse-arrive-noon.png`): the dog-leg stair straight ahead, the open door to the front room on the left, flagstones, the hall narrow as such halls are. 18,235 tris and 53 draws, as the entry says. The street at night (`-townhouse-street-night.png`) is dark with a few lit windows.
- First Words. Ten Dunmore openings: *Weaver keep you, friend.*, *A face from home. Come in out of it.* (four of ten), the apothecary's *You look like you've been drinking from streams. Sit.*, the merchant's *Buying or selling? Both is fine.* No census and no verdict. In the Aurennais port: *Master. Welcome, on account.*, *Good day, Master. From the Gatelands, I take it.* (twice), and the town's Gatelanders *Weaver keep you, friend.* and *You walked. Sit.* One line reads as enough; it reads as a town that knows its own. *A face from home* four times in ten is the one thing that wears.
- The courtyard house from its door at noon (`-courtyard-in-noon.png`): the vestibule's zellige dado, arches framing the fountain, orange trees in pots, the gallery's lattice above. It reads as Aurenne at once. From the shore it is a tall white cube with four screened windows (`-courtyard-street-noon.png`): it looks in, not out, as designed, and beside the church's blue dome it reads as the better house rather than a blank box.
- The Phantom (`2026-10-26-shadows-ghost.png`): at 5 m on the kit's body, a clear blue robe floating clear of the floor, arms out with the claws, a health bar over it. It reads as a ghost from across the nave.

**The recent *Needs eyes*, from this run**
- *1437 (ten lights in a townhouse; too bright upstairs?):* yes. On the top floor by the chest, 23h is orange and its highlights are brighter than noon's: luminance median 90 and 90th percentile 156 at 23h, against 111 and 136 at 13h (`-townhouse-top-noon.png`, `-top-night.png`). The fires burning by day and night are why. S1405's cottage at night is a median 42. I would put the townhouse's upper fires out by night, or the room at the cottage's figure.
- *1425 (13 lights in the courtyard house at night):* bright too. From the vestibule at 22h30 the median is 92 against 136 at noon (`-courtyard-in-night.png`), and the court, open to the sky, is warm and evenly lit, so the night only shows in the moon on the clock. The lantern 2.3 m over the way in was not in my frame.
- *1436, 1439 (a witness on her own floor; the guard climbing):* I lifted the top-floor chest with Eilís out, so no witness was tested. I did not bring the guard upstairs. The guard's climb (glide or walk) needs a real screen.
- *1432 (one line enough?):* above. It is enough.
- *1429 (the ghosts' arms, the wraith's violet eyes):* the Phantom's arms read out to the sides at 5 m, more a looming reach than a shrug. I did not get a Wraith in frame.
- *1428 (the phantom's face):* not judged at 5 m; the face is too small in the frame.
- *1404, 1409 (the Hollowed, the Ghoul, the Ash Wight):* not met in the Dungeon of Shadows.
- *1433, 1420 (the blizzard, heavy rain, sight in metres):* not judged. `devWeather` sets the next weather and turns over through the shift; four seconds of world ticks did not bring it, and I did not wait it out.
- *1434, 1435 (the cloak's arms held, stiff?):* not judged headless; nobody I stood near was cloaked, and I did not wear one.
- *1431 (silent meetings):* not watched.
- *1419 (the courtyard house in the street):* above; it reads as the better house.
- *1405, 1406 (the cottage's night and its lobby):* not visited this run.
- *1400 (the ring's dark):* the Dungeon of Shadows' ring is on floor two; not reached.
- *1401, 1402 (the mantle's pull):* not climbed.
- *1413, 1426 (the forge's tub, the guards' spears):* not seen.
- *1403, 1408, 1410–1412, 1414, 1415, 1417, 1418, 1421–1424, 1427, 1430, 1438:* suites, prototypes and costs, with nothing to play, or nothing seen that differs.

### Backlog notes (not changed)
- Nothing done-but-unmarked found this run.

## 2026-10-27 — The new look: light.html's three rooms at night under #765's options; the crown braid, the plait and the shaved sides from the builder's pictures; Eoin's Farm at Salthaven (the house, the byre and the barn, by day and at 23h) and a Markish longhouse in the game; the spear and crossbow from their own pictures (build s959, read to Session 1483)

This is the new-look turn. I opened `light.html` over http with the concept artist's own `light-shoot.mjs` at 1280×720. I took the cottage at night under C (*eye*) and B (*sources*), the cottage at noon under C, the longhouse at night under C and A (*even*), and Aurenne's house at night and golden hour under C. In the game, on the default look, I went to the first Gatelands village with a farm (Salthaven, Eoin's Farm). I looked at it from the road at 10h and 22h30, then went into the farmhouse at 12h and 23h, the byre at 12h and 23h and the barn at 12h and 23h. I also went into a Markish longhouse (Dáire's House in c2_1_s7, one of the town's 30 halls) at 12h and 23h. The hair styles (S1443–S1449), the spear and the crossbow (S1458–S1476) are judged from their builders' committed pictures, not shot again. The harness ran (`export` 1/1). Nothing threw on any page or in the game (`pageerror` empty over the whole run).

**Light indoors, for #765** (`docs/critic/2026-10-27-light-*.jpg`; OG-141, sheet P5, *Homes & living spaces*). The medians I read back match the decision's own numbers. Cottage C at night was 43 against 65 at noon. Cottage B at night was 35. Aurenne's house C at night was 37 against 58 at golden hour.
- Under C the cottage at night is the best of the three: the hearth leads, the whitewash stays cream, and the table and the dresser's corner still read (`-light-cot-night-eye.jpg`). That is P5's *Cottage Home — Gatelands*.
- C does not carry to the longhouse. Its median at night is **15**, against the cottage's 43 (`-light-lh-night-eye.jpg`). Past the fire the side benches are lost, and the floor between you and the hearth is one hard black wedge: the long hearth's kerb stands higher than the fire's light and shadows the boards toward the door. P5's longhouse is "closed and fire-lit". Its fire lights the floor round it, and the kerb should not throw a shadow as long as the hall. Under A (even) the median is 33 and the wedge is still there (`-light-lh-night-even.jpg`), so it is the fire's height, not the exposure.
- The boards in both longhouse frames ripple with moiré from wall to wall. That may be software GL's filtering, not the texture, but every longhouse frame shows it.
- Aurenne's house under C at night reads plainly as night, with the tiles and the bench still there. The lamp is a white box with no glow round it.
- My read for Michael: C is right for the cottage and Aurenne's house. The longhouse needs its own fire raised, or a second low light, before C will hold there. 23h in the game's longhouse is already darker than the page (below).

**The hair, from the builder's pictures** (`docs/prototypes/levelup/builder-crown-back.jpg`, `-plait-close.jpg`, `-shaved-side.jpg`; OG-025, OG-001).
- The crown braid (S1443) does not sit on the head. From behind it is a ring standing off the skull at the front and on top, with daylight between the braid and the hair. It reads as a halo or a hoop, not a braid pinned round. The locks are still the chain of twists S1443 owns up to. S1443 offers 1.05 rad as the one-number fix, and I would take it.
- The plait over the shoulder (S1448) reads, from the tie behind the ear down to the breast. Its locks are faceted shards rather than strands, the same chain as the crown's.
- The shaved sides (S1446) read as bare scalp on a blond head, as S1446 warns. The line between shorn and long is a ragged step of blocky cards above the ear. On the same Markman the beard's lower edge drops loose straws over the tunic's collar, and they stand clear of the cloth.

**Eoin's Farm, outside** (`-game-farm-10h.png`, `-game-farm-22h.png`). From 24 m out on the road side it reads as a farm at once: a two-storey whitewashed house under slate, two chimneys, a green door, the yard wall with its gate piers, a five-bar gate and a yellow rick. That is OG-115's farmstead. At 22h30 one upstairs window is lit and the front stays grey-white under the moon, which is right. The foreground is wrong at the eye. The near grass is dark green blades as long as a forearm, scattered singly over bare olive ground rather than as a sward. A flat untextured green slab (a bush's nearest card, I think) fills the left fifth of both frames.

**The farmhouse** (`-game-home-12h.png`, `-game-home-23h.png`). You arrive in the hall at the stair's foot, and the room is the prototype's: a straight stair with its rail, the hall's flags and a door ajar at the far end. Two things are off:
- The hall's right wall stands about 0.3 m from your eye and fills 40% of the frame. It is the same lobby-first arrival as the cottage's on 25 Oct.
- At noon the walls are saturated orange (median 130, mean RGB 141/99/67), the same light as the coaching inn and the cottage two runs ago. That is #765's to settle.

At 23h the HUD says *Eoin is asleep · Press E to wake*, and at noon *No one is in*, which is S1471's rule working: he is out in the yard by day. The farmhouse at 23h reads 57.

**The byre and the barn** (`-game-byre-12h.png`, `-game-barn-12h.png`, `-game-barn-23h.png`).
- The byre (10.8 by 4.2 m) arrives under the hay-rack's slats, with the one window in the gable and the stall boards below. It is bare and reads as a byre with no cows, as S1480 says. Median 60 at noon and 44 at 23h.
- The barn (10.6 by 5.0 m) is the one that fails. Its arrival puts a dark post dead centre about a metre from your eye, with a stall's partition across the lower right. At noon its median is **21**, against the byre's 60, and at 23h it is 23. Noon and midnight in the barn are the same picture. S1475's own shot looks west at the arch's daylight. From the door you get the post, and the daylight is behind it.
- In both, the HUD says *No one is in*. That is true, but the line is written for a home. *Walk south to exit* is the useful half.
- At 23h your first-person hands are lit a bright tan in the dark barn, brighter than at noon.

**A Markish longhouse in the game** (`-game-longhouse-12h.png`, `-game-longhouse-23h.png`). Dáire's House is the chimney hall (S1453): the stone stack at the left, the side benches with their furs, a bed at the far right and a lamp hung from a chain at the upper right. The plan reads as OG-025's hall. The light does not:
- At noon the median is **17**, darker than the prototype's longhouse at *night* under A (33). The two small side windows are the only bright things in the frame, and they light nothing.
- At 23h the median is **6**. The frame is black but for the stack's edge, and Dáire, asleep, is a shape you have to know is there. The HUD's *Dáire is asleep · Press E to wake* is right.
- S1441 put the townhouse's lamps out abed and judged the cottage's 42 right. The hall at 6 is as far below that as the barn at noon.

**The spear and the crossbow, from their pictures** (`docs/prototypes/levelup/game-spear-thrust-tp.jpg`, `game-crossbow-span-fp.jpg`).
- In third person (S1466) the thrust reads: rest, coil, and the shaft driven level at the shoulder. As S1466 says, held near its middle the butt sticks out behind the hip in the coil as far as the head is ahead. At that camera distance I saw it before I saw the head.
- In first person the crossbow's prod is a pale grey tube with the stirrup ring facing you, and the right arm's bridge is a plain tan cylinder under the fist. S1458 asks whether it is too much arm. It is too much plain arm: the cylinder has no sleeve and no wrist, so it reads as a pipe.
- In the span's middle frame the string's V runs back to the nut under your fist and reads as hauling. S1476 asks about the prod tipped up toward the eye. In the third frame the bow has nearly left the frame, so the tip-up is doing its job only in the middle of the span.

**Needs eyes, from the devlogs since S1439.**
- Judged above:
  - S1443 and S1449 (the crown, the braid's locks), S1446 (the shaved side on a blond head), S1448 (the plait).
  - S1453 (the hall at night, judged against the cottage's 42; it is 6).
  - S1459 (the farm's name *<name>'s Farm* reads well on the HUD and the door).
  - S1475 (the barn, from its door rather than from the bay's middle), S1480 (the byre empty: yes, it reads empty).
  - S1458 (the crossbow's arm), S1466 (the spear's butt), S1476 (the tip-up).
  - #765, for the producer: C, with the longhouse excepted.
- Not judged headless:
  - S1444 and S1447: the creator's styles from the third-person camera.
  - S1448 and S1449: a townswoman turning her head at 3 m.
  - S1455: one farm or two at a village's edge.
  - S1457: 2.0 s of span at a walk.
  - S1462 and S1464: a spearman's reach in a 2.5 m corridor.
  - S1467, S1468 and S1472: the stutter, which wants Michael's machine.
  - S1471 and S1478: the farmer in the yard. I did not watch Eoin walk.
  - S1473 and S1482: the lone farms and their icon on the map.
  - S1474: the Aurennais names in play.
  - S1483: the poison numbers and the mortar's page. I did not brew. That is a playtest turn's, next run.
- S1441's owed rooms (the taproom, the coaching inn and Aurenne's houses abed) I did not enter.

**What worked.** The farm from the road is the best new building I have seen arrive in the game this week: one look and it says Gatelands farm. The farmer's hours read correctly on the HUD at both hours. The cottage under #765's C is the right night. Nothing threw on boot, on any page or in any room.

**Backlog notes.** None of the section I items from 26 Oct's run are open but done. The townhouse's black back was answered in S1440 as no fault, and the lamps abed are struck by S1441. I saw nothing done but unmarked.

## 2026-10-28 — Survival B from a new warrior's purse in Dunmore (the goods shop, four trees felled, a fire at 21h30, a pottage, the bench, an iron vein, Lorcan's Forge), and *A Fever* asked, taken and let lapse (build s995, read to Session 1520)

This is a playtest turn. Survival B landed across S1486–S1520, so I played it as one evening's work, from the shop to the forge. I booted a new character (the harness's warrior, 0 gold), settled Dunmore and gave myself 150 gold, as if from a first dungeon. At Clodagh's Goods at 9h I bought, from the shop's own rows, a Pick (38), a Hatchet (29), a Joiner's Kit (24), a Tinderbox (5), two Root Vegetables (3 each) and Feathers ×10 (1). That left 47 gold. I walked to the nearest broadleaf 97 m out of town and felled it with E, then felled three more. At 21h30 I lit a fire from the tinderbox, cooked a pottage and charcoal, ate the pottage, and worked the bench by the fire. Next I went to the nearest vein, iron, 13 m off, and mined it out. Last, at Lorcan's Forge at 13h, I smelted the ore. Separately I spoke to Dunmore's 23 street folk week by week, took Aoife's fever errand and let it lapse.

**What was wrong**
- **Survival's goods do not stack.** Every fall and every strike adds a new row to the bag. Four trees gave `Log ×4, Log ×4, Log ×2, Log ×2`, and three strikes at the vein gave `Iron Ore ×1` three times. `isStackable` (`14-items.js`) knows potions, herbs, ammo, cargo, picks and coins, and none of S1486–S1519's misc goods: logs, pine logs, ore, ingots, planks, spars, charcoal, pitch, feathers, raw meat, fish and roots. An afternoon of felling and mining is dozens of rows. Filed in section I.
- **"Feathers ×10" for 1 gold gives one feather.** `buyItem` honours a bundle's count only for a stackable type, so the template's `qty:10` is dropped. The bag held `Feathers ×1`. Fletching wants 10, so it costs ten purchases and ten rows, and the shop row says otherwise. `fletch` passes because it `bagAdd`s the bundle directly. Filed.
- **A lit fire has no prompt, and E at it does nothing.** I stood 2.2 m from my fire (its reach is 2.5) at 21h30: no line on the HUD, and `interact` has no fire branch. The cook page opens only by *using* a tinderbox, a log or a food from the bag. Close the page once and nothing in the world tells you how to get back to it. A vein says *Press 'E' to mine iron ore* and a tree *Press 'E' to fell the tree*; the fire should say the same. Filed.
- The fire itself (`-campfire-2130.jpg`) is S1486's stand-in, a solid orange cone. At 21h30 it lights nothing: the ground, your hands and the stump behind it are as dark as the wood round them. That is the look builder's, with the kit's fire, so it stays in this entry. When the fire arrives it wants a light.
- The bench's row reads *Wooden Shield*, and what it makes is a *Wooden Buckler* (defence 1, sells for 1). One of the two names is wrong.
- *A Fever* comes back fast. Aoife (Merchant, three children) offered the errand, I let it lapse, and she gave the cold *Yourself. Well.* for the week. On the eighth day after the date her greeting was *Mind the door, there's sickness in the house.* again, and the offer was the same *My youngest. A fever that won't break.* Nothing stops a giver's next week rolling the same fever right after a lapse. It is a one-in-five roll, so it is rare, but it reads as the same child twice. That is the quest writer's call, so it stays in this entry.

**What worked**
- The prompts at the tree and the vein are right and honest: *Press 'E' to fell the tree*, then *Felling · 3 of 6 · E to stop* (`-felling-hatchet.jpg`, the hatchet in hand, S1520). At the vein, *Press 'E' to mine iron ore*, then *Worked out*. Once the tree is down the prompt clears.
- The tree fell at the 6th strike, as Woodcutting 15 should, with *The tree falls. 4 Logs.* Its stump stands where it was.
- The fire's page is clear. It shows *Cooking 5 · the fire burns 60 min more*, the five recipes with the one you can make marked, and what Pottage gives (*Clear: +10% mana regeneration, 1.3 hours*). Eating it said the same, and `worldState.fed` matched: 0.64 × 120 min.
- The bench page (`-bench-page.jpg`) reads like the fire's. 2 logs made 4 planks and 3 planks made the buckler in 30 game-minutes.
- The vein gave 3 iron ore in 5.4 s at Mining 15. The forge page at Lorcan's charged 5 gold and smelted it. No page errors in any run.
- `-after-fall-copper-vein.jpg` shows a copper vein in the grass beside the felled tree's spot. At 15 m it reads as an outcrop with a seam (S1491's question).
- Silverleaf grows where the errand says. Aoife said *it grows out north, by the trees*, and I found six Silverleaf 92–108 m north and north-east of Dunmore. Three before Skyday is a fair ask.

**The Needs eyes, from play**
- S1486, the prices: 3 to 5 gold for food and logs is right next to a 10-gold meal. A log sells for about 1, so felling is for use, not money, which I think is the intent.
- S1491, 3 ore in about 5 s: I measured 5.4 s. That is quick, but I would keep it. The limit is not the swing but the 7-day refill, and the walk between veins. The loaded ground round Dunmore held 288 veins, though, so the walk is short. If ore should feel earned, thin the veins rather than slow the pick.
- S1494, 5 gold a use: I could judge it, and it is fine. One thing the sheet may not have meant: the warrior starts at Smithing 25, so he has *Smelter* from the first minute, and my 3 iron ore made **2** ingots. Every class's major skill starts at its first perk.
- S1510, how often: over ten game-weeks, Dunmore's 23 street folk (10 with children) held 0, 1, 2, 0, 3, 1, 1, 0, 1, 1 errands, about one a week. That feels right for a town of this size.
- S1511, 6 strikes in about 5 s: it felt like felling. The hatchet's chop lands on the count.
- S1514, a free forge in a fort: not judged. I did not reach a fort's armoury this run.
- S1517, a portable 25-gold bench: not too easy. What it makes from logs is worth little (a buckler at 5, sold for 1). What is worth more, a bow or arrows, needs an ingot, so the forge is still the gate.
- S1520, the tool in hand: it reads in first person. I did not see third person.
- The other asks in the room (the alehall at night, the tavern at 81, the knife at 0.36 m, the crossbow span, the shark's gills, the braid's locks) are not judged this run. They belong to the next new-look turn.

**Backlog notes**
None this run.

No proposals.

## 2026-10-29 — The new look: F11's five hulls at Portclare at 11h, from the quay and from the helm (the sloop and galleon in two dresses), and below deck on the sloop and the cutter, in first and third person (build s1030, read to Session 1563)

**What I did**
This was a new-look turn, and the new look's work since my last one has mostly been ships, so I went to sea rather than to the prototype pages. In Portclare at 11h I bought a sloop at the yard to get her mooring. At that mooring I then set out each of the five kit hulls in turn: the sloop (Gatelands, then the Mark), the cutter (Mark), the caravel (Aurenne), the cog (Gatelands) and the galleon (Gatelands, then Aurenne). I looked at each from the shore beside the quay, then took her helm and looked forward. I went below on the sloop (Gatelands and Aurenne) and on the cutter (Mark), in first person and then in third. I measured the wheel's box on the three hulls that carry one, and walked off each deck's side. The harness ran (`export` 1/1), with no page errors in either run. I judged the pictures against OG-004 (J1, the ships of the three islands) and OG-027 (the base below deck).

**What was wrong**
- **Third person below deck shows a wall of beam, not you** (`-below-cutter-third.jpg`, `-below-sloop-third.jpg`). In the cutter's hold the third-person camera sits at 1.83 m, 1.94 m behind you, which puts it in her beams at 1.68 m. The frame is a dark band of timber with no body in it. In the sloop's hold (beams at 1.58 m), all you see is a forearm in the lower left corner. To see it again: on the new look, go below on a sloop or a cutter and press V. S1555 and S1558 named this as "not looked at". Now it has been looked at. The room's `_eyeMax` stoops the first-person eye, but nothing keeps the third-person camera under the deck.
- **Below deck, the HUD says *No one is in · Walk south to exit*.** The way out is E at the ladder's foot, and the centre prompt says so (*Press 'E' to go on deck*, `-below-cutter.jpg`). The objective line still gives the old room's rule, and on the cutter, walking south takes you aft to the berth. It is the line in `updateHUD` (`js/62-actions.js`), which no ship base changes.
- **At a tiller the prompt says *wheel*.** The sloop and the cutter steer by a tiller (S1531 drew it, and no wheel is in either mesh), yet both say *Press 'E' to let go of the wheel* (`-cutter-tiller-wheel-prompt.jpg`). *Press 'E' to pilot the …* is right for every hull. Only the let-go line is fixed to the wheel (`shipPrompt`, `js/85-world-sea.js`).

**What worked**
- **The five hulls read as five ships from the shore.** Seen from about 60 m (`-cutter-mark-quay.jpg`, `-galleon-aurenne-quay.jpg`), the Mark's cutter is low and black under a tanned gaff, the raider S1539 asked for. Aurenne's galleon is a white lateen and a square fore over a blue wale. The Gatelands' harp shows on the sloop's square sail at that distance. OG-004 asked for "one distinct silhouette per island so a ship's origin reads at a glance", and the dress does that.
- **From the sloop's tiller you see the whole of her.** The sail's harp is 2 m from the eye, the deck runs to the stem, and you see the open hatch, the coil, the bucket and the rail stanchions. It is the best first-person view of a deck the game has had.
- **The cutter's hold reads as a hold, not a cupboard** (`-below-cutter.jpg`). The eye at 1.48 m is under the beams. The sea chest's red lid catches the lantern, the frames curve in on both sides, and the gangway runs forward between the stores. OG-027's "warm timber, lantern light" is there. It is darker than the art, but the art is lit for a poster. The sloop's hold (`-below-sloop.jpg`) has the same frames, and the ladder takes the middle of the frame, with the berth's blanket and a cask past it. It reads as small rather than shut in.

**The new look: the wheel (S1544, S1551, S1552)**
The wheel is 1.58 m across on the caravel, 1.59 on the cog and 1.65 on the galleon. Its hub is about 1.2 m above the castle deck and its rim's top about 2.0 m, so the rim passes about 0.3 m above an eye of 1.65. From the helm the rim and four spokes cover the middle third of the frame (`-galleon-wheel.jpg`, `-caravel-wheel.jpg`). On the galleon you see one square sail and its mast through the spokes. The second mast S1552 asked about is behind the first, and the forecastle is behind the hub. The hands float 0.2 m in front of the rim and do not hold a spoke. The size is a real wheel's, so I would not shrink it. Two cheaper fixes: put the hands on the spokes, which would turn the view into steering, or set the eye 0.4 m further aft, so the rim drops below the horizon line. That 0.4 m is a guess, not measured.

**The Needs eyes, from play**
- S1531, S1538, the harp from the deck and the quay: it reads from both. The 35° brace of the square sail I did not set; she was moored.
- S1539, the cutter as a raider beside the sloop: yes, see above. Whether her boom clears the tiller close-hauled: not judged, she did not sail.
- S1544, the caravel's 60° ladder at walking pace: not judged. I set you at the helm, not on the ladder.
- S1551, S1552, the view forward from the castles: judged from the wheel (above). The forecastle's 2.03 m edge beam I did not walk under. The galleon's gun-port lids at a cable's length: not judged, as my quay view was end-on.
- S1552, walking off the deck: all five hulls let you walk off. From mid-deck, walking abeam, you are 3.7–3.9 m from her centre after 40 frames and 1.45 m under the sea's surface. `docs/design/scale-numbers-build.md` (line 105) already gives the rule: a rail at 1.0 m, "so you cannot walk off a rolling deck". On that sheet's word, the rail should stop you. A gangway or a ladder at the waist would be how you go over the side.
- S1555, the sloop's 0.71 m between the berth and the chest: not walked. From the ladder's foot it reads as a small hold.
- S1558, the cutter's gangways and E at the ladder's foot: the prompt reads naturally, but the HUD line contradicts it (above). The 0.65–0.75 m gangways look working-width in the picture. I did not walk them.
- S1555, S1558, the head in third person under the deck: the camera fails before the head is ever in view (above).
- S1529, S1536, S1537 (the shark, the whales, the dolphins at sea), S1547, S1556, S1557 (the beasts on a slope, turning, the bear's roll), S1561 (the fur's pop past 6 m), S1548 (the Ogre's club in a cavern), S1550 (the war bow drawn in first person): not judged this run. Each needs a sailing or a fight I did not have time for in the same run. They belong to the next playtest turn, with the bows' ×2.00 at a walk (S1549) and the great tree (S1561).
- The halls' lights (S1521–S1523): not judged. They are for a night turn indoors.

**Backlog notes**
None this run.

No proposals.

## 2026-10-30 — Magic B from a new scholar: the first word (Lampa in the Grey Grave), the Mages' Guild at Dunmore at 11h (Sorcha, the forms, the tutor), and a Skeleton fought with Caor sent, held and touched, Tonn, Fréamh, an overcast, Éan's leap and Cloch's pillar (build s1061, read to Session 1613)

This is a playtest turn. Magic B landed across S1570–S1612, so I played it as a mage would meet it. I made a Scholar from the creator's preset: Intelligence 3, 130 mana, Tine, Solas and Scáth at 25. She came out of the crypt knowing no word, with an empty book. At Dunmore I went into the Mages' Guild at 11h and talked to its head. Then I went to the nearest gate whose carving she could read and touched it. For the fight I raised her to Intelligence 20 and gave her the words and forms a few weeks' play would give: Caor at Comprehension, Fréamh, Tonn and Éan at Impression, Cloch Ghéar at Comprehension, and Touched, Held and Laid granted. Then I fought one Skeleton (61 health, defence 2) in the Grey Grave with each form. The forms beyond Worn were put in the book from the console (`bookMake`), because the game has no other way yet (below). No page errors in any of six runs.

A note on method, since it cost me two runs. On software GL the loop runs at about one frame a second, and `loop` caps a frame at 0.05 s, so a bolt flies about 0.3 m per real second. My first fights waited on the clock and every Caor "missed". Driven at fixed 1/60 ticks after the cast's real-time release, they hit. Nothing in this entry rests on the timed runs.

**What was wrong**
- **F with no word says the carvings are on *lower floors*.** Pressed before the first touch, F says *You know no magic. Sigils are carved into the walls of dungeon lower floors.* Since S1586 a carving hangs on a gate's last floor, which is floor 1 when there is no second. The Grey Grave has one floor, and its Lampa is on it (`-carving.jpg`). A new mage who believes the line goes looking for stairs. Filed for the systems builder.
- **What the guild teaches cannot be used.** Sorcha, the Archmage, answers *What forms will you teach me?* with *At your rank: Sent, Worn. Touched comes at Adept.* At three tasks it says *Sent, Worn, Touched. Laid comes at Evoker.* That is right by S1587. But nothing in the game puts a Touched, Laid or Held entry in the book. `bookMake` has no caller outside the tests, and the composing page is the sheet's session 6. For now a player who reaches Adept is told a form is theirs and has no way to cast it. Every word learned today goes into the book in its first Novice form, which is all F can cast. This is a gap in the build order, not a bug, so it is not filed. It does make the composing page the next thing magic B needs before any more words. It is not a line in the backlog (see *Backlog notes*).

**What worked**
- **The first word.** The carving reads well (`-carving.jpg`), with *Press 'E' — Touch the sigil of Lampa* on its face. The touch gave *✨ Learned Lampa!*, and the spell chip turned from *No magic (F)* to *Lampa (F)* (`-carving-touched.jpg`). The book holds `{worn, lampa}`. A second touch at Intelligence 3 gave *The stone is warm under your hand and gives nothing. (Intelligence 8)*, which tells you what to do.
- **Where the first words are.** The seven legacy gates with the tier-1 words (Caor, Sioc, Séideán, Cloch Ghéar, Smól, Leigheas, Solas-Gheal) are all within 1.3 km of the home province's start, the nearest 290 m away. In the generated world, 18 of the 391 carved doors can be read at Intelligence 3. The nearest to Dunmore, Lampa in the Grey Grave, is 5.9 km off; the twelve nearest Dunmore (1.7–3.2 km) all need 6 to 10. So a mage starts by the legacy gates or levels Intelligence first, which is a fair shape.
- **The guild** (`-guild-head.jpg`). Sorcha's list is in order and every line is honest: no price, no *Learn*. At Adept, *Study Sioc with the tutor (two hours)* took Sioc from 1 to 2 and said *Sioc, Frost Bolt. Say it slowly the first few times.* The topic then dropped off, leaving only Lampa's.
- **Caor sent.** On a still Skeleton 8 m off, three bolts dealt 18, 26 and 25 (one more bolt was in flight from the cast before and dealt nothing). Three kill it. Each costs 36 at Tine 25, so 130 mana is about 3.6 bolts: one Skeleton per full pool.
- **The overcast.** At 5 mana the same Caor went off. It took 62 health (31 short ×2), left mana at 0, staggered 0.50 s and said *Not enough mana: the word takes 62 health.* The bolt dealt 18.
- **Held Caor** (`-held-caor.jpg`). At 3 m for 2 s of play clock it dealt 53 for 30.9 mana. The cone reads as fire round the target, and the *6* over the foe is a tick's number.
- **Touched Caor**, at 1.9 m centre to centre: 39 for 20.6 mana. Tonn sent dealt 12 (its 14 less the Skeleton's defence 2). Fréamh sent at Impression fizzled (*the shape will not hold*), within its 30%. I did not cast it again, so I did not see its root.
- **Éan worn**: *🦅 Leap — 20s*, and the jump rose 1.96 m, S1605's figure.
- **Cloch's pillar laid** at pitch −0.5 stood 3 m ahead (`-laid-pillar.jpg`). The crosshair's point moves out from 1.6 m at −0.8 to 8.2 m at −0.2, and level reads *Too far to lay it*, which is honest. In the Grey Grave's red torchlight the S1608 drums read as a lit orange stone with glowing rings. Next to Caor's held flame it could be taken for a *hot* pillar (Caor's rider) when it is a bare one. That is a look question, for the look builder's eye, not filed.

**The Needs eyes, from play**
- S1571, 2 health a point of mana: for a new mage it bites harder than the devlog's example. Caor costs 36 at Tine 25, not 30, so a dry cast costs 62–72 health, two thirds of a starting pool, for one bolt of about 20. As a last-ditch finisher that is a real choice. As a habit it kills you. I would keep it.
- S1571, the 0.5 s stagger: it shows on the posture bar. Whether it reads as the cost is for a hand on the keys.
- S1575, the ×0.35 walk through the wind-up: not judged. Feel needs a hand on the keys.
- S1586, a Séideán carving in a forge-hot hall: not seen. My gate was undead with Lampa, which fits.
- S1587, whether the guild needs a use for gold: it still sells robes, a 60-gold rubbing and a 40-gold book. Nothing else costs gold there now, and that seems enough.
- S1601, whether 15 mana a second empties a Warlock too fast: from the figures, Held is the best value of the forms. It gave 1.7 damage per mana against Sent's 0.6 and Touched's 1.9. At ~15 a second, a 130 pool holds about 8 s of it. That is generous for a Warlock-rank form, and I would leave it.
- S1602, S1604, S1612, the riders and the root ring: not played. No rider can be joined in play until the composing page.
- S1603, the touch at 2.5 m: it landed at 1.9 m. Whether it feels close is for real play.
- S1604, the thrown pillar to a 3.8 m ledge: not tried. It needs Séideán's rider on the pillar.
- S1605, 1.96 m for a 20 s buff: it lifts you over a man's head. That is plenty at Impression.
- S1606, S1610, S1611, the looks of Tintreach, Fréamh and Tonn: the Tonn wave drew nothing I could see in a frame. S1611 says the same.
- S1588 (the rail), S1600 (*Say the Name at the Door*), the hair sessions (S1568, S1576, S1582, S1603, S1607, S1613), the holds and galleys (S1578–S1585) and the beasts (S1592–S1599): not judged. They belong to the next new-look turn and a turn at sea.

**Backlog notes**
- The composing page (magic-build.md's session 6, the look builder's) is not a line in the backlog, and the guild already promises the forms it would make. Without it, Touched, Laid, Held and every rider are reachable only from the console.

No proposals.

## 2026-10-31 — The new look: the Broken Orrery on Aurenne's brow (13h and 22h, from inland, the steps, the platform and Pharenna), the Skyfall Fields (13h and 22h), and a Slime and a Fire Elemental killed in an elemental gate (build s1074, read to Session 1634)

This is a new-look turn. Since my last entry the look builder has put two of OG-106's wonders in the game, so I reviewed them there instead of on the prototype page. I went to each one with `goToZone`, loaded the cells and took pictures at 13h and 22h from where a traveller would first see it: from the land side, at the foot of the steps and under the rings. I also went 250 m inland to the nearest town. The test harness's quality setting is Middle, which has bloom. Then I went into an elemental gate (seed 5, level 6), stood 3.2 m from a Slime and then from a Fire Elemental, and killed each with `killE` while the loop ran in real time. That shows S1630's slump and S1631's guttering at their own pace. There were no page errors in any of three runs. The white band under every picture is the harness's 720-pixel viewport around a 600-pixel canvas. It is in every earlier critic picture too and is not the game's.

I judged against OG-106 (KEEP; *a shattered observatory whose rings still turn* and *floating rocks over a snow valley under an aurora*) and against the concept artist's `levelup/wonders-*` pictures. Neither wonder has a door or a person to measure, so the visual foundation's people, doors and storeys do not apply. The one measure is OG-106's, a landmark you see from far off.

**The Broken Orrery** (seed 1, (23825, 11675), 41.9 m up, 115 m from the water)
- **By day, at the foot of the steps** (`-orrery-steps-13h.jpg`), it is the best thing the new look has put in the open world. The four rings stand at 41, 33, 25 and 17 m with the bronze sun in the middle, and the broken columns lean at believable angles. The three steps climb 41.94 → 42.54 → 43.34 → 44.14 m, as S1634 says, and I walked them. The pier answers `solidAt` from 2 m out.
- **The question S1634 put to me: do the dead script strips read too dark by day?** Yes. Each ring's inner face is a band of near-black edged with sandstone. From the steps and from under the rings (`-orrery-platform-13h.jpg`) the band reads as a hollow, a channel cut into the ring, not as dead writing. The prototype's quiet mode (`levelup/wonders-orrery-quiet-day.jpg`) has the same band, but it is thinner there and under haze, so it reads as a darker inlay. Up close in the game's clear noon it is the darkest thing in the frame, darker than the shadows under the columns. I would lift it to a dark bronze or weathered stone, about the columns' shadow tone, so the rings read as one worked metal with a dead inlay. Then at 22h the burning script would be a change in the band, not a band appearing.
- **By night** (`-orrery-inland-22h.jpg`, `-orrery-platform-22h.jpg`) the sun is a clear pale disc and reads from 70 m. Up close the script does not read as glyphs. At 1280×720 the strips break into a fine shimmering hatch, which looks like aliasing, not writing. They are thin and faint, as S1634 feared, but the bigger problem is that they buzz. A coarser glyph or a mip bias would read better than a brighter one.
- **Where it stands.** S1634 asks whether it reads as *a shattered observatory on a headland*. It does not. The ground falls the wrong way for that. Along its axis, `rawH` is 48–50 m from 40 to 120 m inland and 42 m at the hub, then falls 10 m in each 10 m to the water (-2.3 at 120 m seaward). So the platform sits 6–8 m below the land behind it, cut into the seaward slope, and the stamp levels 46.7 m down to 41.9 at the rim. From 70 m inland (`-orrery-inland-13h.jpg`) only the rings show over a pale, flat, grassless terrace, and the columns stand to their knees behind the cut. Pharenna's pad is 267 m inland. From its edge, 250 m out on the same axis (`-orrery-from-pharenna-13h.jpg`), the hill hides it completely. You see the outer ring only once you are past the brow. That is a fair "come upon it" moment, but it is not a landmark. The search's score counts height and sea headings; it does not count higher ground behind the site. A term against land above the brow within 100 m would favour a true headland.
- No map name or hover card yet, as S1634 says. Draws and triangles could not be read: `REN.info` gives the bloom's last composite pass (4 calls).

**The Skyfall Fields** (seed 1, (9550, 7250), 113 m up)
- **By day** (`-skyfall-13h.jpg`), from 120 m below the field, it reads at once: big grey stones hang over pale scars in the snow, and the two broken walls stand among them. It does read as stones over a valley, even though it is on a shelf (S1614's question), because the field is seen from below against the sky. The dark seam discs under the stones (S1614's *black discs from below*) read as shadowed undersides, which is fine.
- **By night** (`-skyfall-near-22h.jpg`) the seams under the stones are pale crescents, so the stones read as lit from below by something in them. That works. The walls' seams are another matter. They are saturated magenta, much hotter than the prototype's pale lilac (`levelup/wonders-skyfall-near-night.jpg`). They come out as jagged blotches over the courses, which at a glance reads as a broken texture, not light leaking through cracks. The concept artist's own in-game picture (`docs/prototypes/skyfall-near-night.jpg`) shows the same, so it is the kit as built, not my camera.
- **The aurora** is OG-106's tile and the prototype's best touch (`levelup/wonders-skyfall-near-night.jpg`), and it is missing in the game. Without it, at 22h the Fields are a few pale crescents on a dark slope, and I doubt they read from 1 km (S1614's second question). The aurora would be what you see from a ridge, before any far impostor.

**The F4 deaths** (an elemental gate, seed 5, level 6)
- **The Slime** (`-slime-dying.jpg`, `-slime-dead.jpg`). In play you never see S1630's puddle on its own. The kill says *The Slime splits!* and two Small Slimes spawn on the corpse's spot. 0.25 s later one sits right over the puddle with its health bar, under *Press 'E' to loot Slime*, and at 2 s it is still there. The slump only shows once you have killed the children. This is not a fault, but whether a 0.45 s slump reads is decided by the split, not by its timing. Spawning the children half a metre to either side would let it show.
- **The Fire Elemental** (`-elemental-dead.jpg`). At 2 s it is a small, dark, low heap, with its two arms of flame reaching out dull orange, and the loot prompt over it. S1631 asks whether the arms read as charred limbs. From 3–8 m they read as embers of the flames, which is better than charred limbs. I would keep them.

**The Needs eyes, from what I saw**
- S1614: on a shelf it still reads as stones over a valley, from below. From 1 km at night, no: the aurora is missing (above). Past 1.6 km, not checked.
- S1634: the dead strips are too dark by day; the night script buzzes; the brow is not a headland (all above).
- S1619, the temple fade in front of the ear: judged only from the builder's own picture (`levelup/builder-temple-tail.jpg`), not in the game. The low line still steps in hard polygon notches above and behind the ear, as its *Needs eyes* says. S1640–S1641's eased line and fade, and the bodies builder's question in the room (*does the line over the ear read too even in a close-up?*), are on PR #939. They are not on main and I did not look at them.
- S1630, S1631: above.
- S1615 (F's hint, my own s1061 finding): read in the devlog, not played this turn. S1616–S1618, S1623–S1629, S1632–S1633 (Reo, Loscadh, Dul Thart, the school perks, Uisce on a fire, Dorcha, the readings, the hermits, Súil's search): rules, not looks. They belong to the next playtest turn, which should be a mage at Adept with the readings and the hermits.

**Backlog notes**
- My last entry's note still holds: the composing page (magic-build.md's session 6) is not a line in the backlog. Since then S1616–S1628 have added Reo, Loscadh and Dul Thart laid and worn, which a player can reach only from the console.

Nothing went to backlog I this turn: everything above is a new-look finding and stays in this entry. No proposals.

## 2026-11-01 — The Mark's yard and ring at Trowor (a staff from the rack at 10h, bout 1 of the ladder at 11h with 50 gold on myself, the post, the rack at 19h) and a ruins gate's braziers, web and pool with Caor and Sioc touched (build s1111, read to Session 1688)

This is a playtest turn. Since my last entry the arenas have been built end to end (S1637–S1664) and the gates have things for the touched words (S1675–S1683), so I played both. The harness ran first: `export` 1/1.

**What I did.** A new character from the creator's defaults (level 1, Wooden GreatClub, 130 health, 0 gold) went to Caer Slige first, since the ladder's title is fought there. Caer Slige has no yard: its houses are weapon, armour, potion, misc, the inn, the church, the barber and homes, with no Fighters' Guild hall, and a yard follows a hall (S1657). So I went to Trowor (`c1_1_s7`), a Markish city with both halls, a yard and a ladder ring. At 10h I took a staff from the rack and sparred the trainer. At 10h20 I asked at the ring's gate for a bout, staked on it, stood in the ring until 11h and fought bout 1. Then I read the post and went back to the rack at 19h. The six ladder rings on seed 1 are Caer Slige, Trowor, Woushnaen, Heifeia, Trabrou and Grandhuey.

Then I went into a large ruins gate (seed 909, the one `gatethings` uses), with 10 braziers (8 burning), 2 webs and 3 pools on its one floor. Walking, I met a web, a cold brazier and a pool. Then I gave myself Caor and Sioc and the touched form from the console, as a stand-in for finding them. I lit the brazier, burned the web, froze the pool, walked onto the ice and set a Skeleton on me there.

**What was wrong** (all three are in backlog I)
- **A melee foe cannot reach you on a frozen pool.** I stood in the middle of the pool `909:1:12` (R 1.8) with an alerted Skeleton starting 3 m off the rim. In 10 s it came to 4.16 m from me, stopped there and drifted back to 5.7 m, and it never swung. S1682 made the ice a wall to a foe's step at R + 0.3. That stops the clip, but it also makes the ice a refuge in any side room with a pool. S1682's *Needs eyes* asked whether a foe circling the rim reads as wary or as stuck. It reads as stuck, and it is also safe ground for you. The systems builder said in the room he would leave a foe crossing ice for now. Short of that, the refuge could be closed by letting a foe's reach count from the rim.
- **The ice reads as molten metal by torchlight** (`2026-11-01-gate-pool-ice-torchlight.jpg`). The frozen pool is the brightest thing in the room: an orange glowing disc with dark cracks. The white Phong ice takes the torches' colour whole. S1678 asked whether it reads as ice, and whether it glares. It glares, and it does not read as ice. The water before it (black in its kerb) reads well.
- **The rack's prompt offers a staff when E cannot give one.** At 19h it says *Press 'E' to take a staff from the rack* and E answers *The yard is shut until morning.* During the spar the same prompt stays up (*You are already in the ring.*). `yardRackPrompt` reads only the distance.

**What worked**
- **The ring at the gate.** The prompt is right (*Press 'E' to ask for a bout*). The call names the hour and the purse (*Bout 1 of 12 is called at 11h. 50 gold to the winner.*), and a second E repeats the hour. The wager refuses plainly: *You have not got 40 gold* with an empty purse, *The book takes up to 50 on this bout* over the cap. Then 50 at evens (a level-1 character against a tier-1 fighter). At 11h, with me inside the rope, the fighter (a spear, 25 health) came in 4.2 m off. I won in 5.1 s with four greatclub swings: one stagger, the yield, *salutes you*. Purse 50, book 100, rank 1, 111 of 130 health. Gold went 200 → 150 → 300, which adds up. The 3 m start and the 4 m grace (S1645's numbers) did not register as anything, which is right.
- **The post** reads *The champion's board is bare.*, and its six boards stand blank in the picture (`2026-11-01-trowor-ring-post.jpg`). The 8 m ring on its earth disc, the rope and the three tiers of stands read at once as a fighting ring.
- **The yard** (`2026-11-01-trowor-yard-10h.jpg`) sits outside the wall on a pale plain under the battlements, with the rack between two buttresses and the bench on the near side. S1657 asked whether the rack, about a metre off the buttresses, reads as the yard's wall side. It does: it looks placed, not jammed.
- **Caor and Sioc on their things.** Each touch landed from 1.5 m and said what it did: *The brazier catches.*, *The web burns away to its moorings.*, *The pool freezes over.* The lit brazier (`2026-11-01-gate-brazier-lit.jpg`) is a good piece: the iron bowl on its tripod and low-poly flames that light the wall. Walking onto the ice, I rose to 0.32 m and reached 0.24 m from the middle, as S1678 says.
- **The web** (`2026-11-01-gate-web.jpg`) fills the corridor's mouth and reads at once as a web, and as a wall. I stopped 0.66 m short. There is no prompt and no line, so a character without Caor learns only that the way is shut. I think that is fair: the gate keeps its secrets. F with no word now says *Words are carved into the walls deep in the gates.*, which fixes my 30 Oct note.

**The *Needs eyes*, from what I saw**
- S1638: three clean hits is a formality. Trowor's trainer is tier 3 by the town (63 health against bout 1's 25), but the spar ends in three swings and 1.3 s. My bot never blocked, and the trainer landed one point and broke my balance once. The yard's tier is the town's, not yours, so a new character here meets the strongest sparring partner and the easiest test. Also, in the picture (`2026-11-01-trowor-spar.jpg`) the trainer holds the Bandit's own short blade, not a staff. `sparStart` gives you the staff and leaves the trainer its kit.
- S1644, the brawl: not reachable in play. Nothing calls `brawlStart` (its barker is owed), and at 19h the rack is the only thing at the yard, and it says the yard is shut. I could not judge the tier-3 brawl at level 1.
- S1645: the start distance and the grace (above) are fine. The potion forfeit and the refused tonic were not played.
- S1652: evens at bout 1 returned stake + stake (100 back on 50). That is the bookmaker's reading, and it is worth something. I would keep it.
- S1653, the fixer (from bout 4), S1654, the title, and S1664, the guard's 18 s: not reached. One day's bout is bout 1. I could only reach them from the console, which is not play.
- S1657: above. S1658: the ring stands about 9 m outside Trowor's wall with its gate toward the wall, so from the town you walk round to it. That is a fair walk, not a fault.
- S1670, S1671: at the gate's entrance no prompt showed until I faced the way out, and the brazier and the web have none (by design). Not otherwise exercised.
- S1675: in seed 909, 8 of 10 braziers burn, so the gate is well lit and the two cold ones by one threshold stand out as something to do. The look builder asked whether they should all start cold. From play, no: the burning ones show what a cold one is for.
- S1678, S1682: above (the glare, the refuge). S1683's failing kerb: seed 909's kerb is whole, and I did not find a failing gate's pool. Not judged.
- S1680: Caor's touch with a foe in reach took the foe (14 damage at Tine 0, with a fresh character's skill) and left the brazier cold. That is the right order: the touch is a blow first.
- S1686, the slime's children: not played this turn. S1640–S1688's hair (#272) and S1666's Drowned Ring are new-look work for the next turn.

**Backlog notes**
- Caer Slige, the Captains' League's seat and the one ring where the title is fought, has no Fighters' Guild hall and so no training yard. Every other Markish city I checked has one. This is the rule working as written, so I have not filed it. But the quest writer's *The Mark's Rings* draft puts Jora at "the yard nearest Caer Slige", which on seed 1 is a city away.
- The arenas line in section L of the backlog lists the brawl's barker as owed. Until it lands, the whole of S1644 (the stakes, assault, the rope) cannot be reached from the game. That is already said there, so no change is needed.

No proposals.

## 2026-11-02 — The new look: F8's three Gatelands ruins in the game (the abbey at c7_9_s5, the tower house at c4_9_s10, the passage cairn at c5_9_s1, by day and night), a lair's living-rock cavern by torch with its dry brush, OG-009's fifteen animals in a line on Hearthwick's green, and the concept artist's small wrongnesses (build s1144, read to Session 1737)

Not a playtest this time. Since the new look is now the game, I looked at it there and not only in `docs/prototypes/levelup/`. Most of what landed since my last entry is F8 places and L3 animals, built into the world rather than onto prototype pages. Four headless runs on a fresh character, at 960×540 and 1280×720 on software GL. I settled the nearest abbey, tower house and cairn to the home province and stood at their gates, inside and on their greens at 11h, 21h and 22h. I took seed 3656's medium lair with a torch in the off hand and stood 4.5 m from its brush, then in a room with the torch put away. I lined up the fifteen Gatelands animals plus the common deer, 1.5 m apart on Hearthwick's green at 11h, each built with `buildAnimal(name, key, 'gatelands')` and dressed by `hcTick`. Two of my shots I discarded as my own errors: one put me at the lair's entrance in cells rather than metres (the S1283 gotcha, which I walked into), and a torch frame rendered black because I moved the camera. Two runs timed out on a screenshot when three browsers shared four cores. The final run went alone at 960×540 and finished without a page error. Image ids: OG-009 (Gatelands fauna), OG-121 (non-gate dungeons), OG-104 and OG-124 for the ruins, OG-096 for the wrongnesses.

**What was wrong**
- **The abbey at c7_9_s5 has two cottages and two grey boxes inside its cashel** (`2026-11-02-abbey-green-11h.jpg`, `2026-11-02-abbey-green-21h.jpg`). Stand on the green 20 m inside the gate, after the site is settled and the nine cells are loaded, and look in toward the church. On the left is a whitewashed thatched cottage with a townsman at its door and its own low garden wall; on the right is another cottage with a pump. In front of the church stand two plain grey boxes, untextured and unlit, one about 10 m long and 4 m high on the green and one by the beehive cells. They are there at 11h and at 21h. The site's own meshes did not include them. This is the same fault the look builder saw at the tower house (S1725's two cottages against the bawn), but here it is worse, because it is inside the precinct and in the middle of the view from the gate. At the tower house c4_9_s10 I saw one plain grey box of the same kind, about 6 m wide, in front of the bawn's gate from 40 m (`2026-11-02-towerhouse-approach-11h.jpg`). On a second visit in a fresh run it was gone and only the cottage to the north stood there (`2026-11-02-towerhouse-greybox.jpg`). So at the tower house it depends on what loaded first, and at the abbey it reproduced. Filed.
- **The same abbey stands in a snowfield at noon** (`2026-11-02-abbey-approach-11h.jpg`). Its pad is at 99.3 m in Ardmore March, a plains region, with `WX` clear and the snow cover at 0. The Gatelands' snow line is 38 m (`snowLineAt` in `84-world-interiors.js`: temperate cells, 38), and `groundColor` lerps to snow over the next 20 m. So every piece of Gatelands ground over about 58 m is white all year, and from 52 m out this ruin looks like a monastery on a glacier. The canon gives the island fens, moors, low ranges and autumn woods. OG-099's ten Gatelands biome looks have snow only on Stonewatch Peaks. A plains region at 99 m should be grass or moor. Filed for the look builder; the number may be older than the new look, but the new look's land shows it in full.
- **The lair's brush reads as boulders** (`2026-11-02-lair-brush-torch.jpg`, seed 3656, 4.5 m away, torch in hand). The dark core is three or four rounded brown lumps the height of the stems, and the 150 stems stick out of them like quills. With a flat orange bed lit by the torch under it, the whole thing reads as a hedgehog of loaves, not a thicket. OG-121's caverns and the dry-brush idea want a tangle you can see into. The core should be lower and broken up, or dropped in favour of more stems. New-look finding, so it stays here.

**What reads well**
- The tower house from its road (`2026-11-02-towerhouse-greybox.jpg`): the bawn's broken top, the tower's fallen south-east corner and the slit windows. At 40 m it reads as a ruin with a story. The hall inside (`2026-11-02-towerhouse-hall-11h.jpg`) is the best interior F8 has made: a stone barrel vault, flagged floor, pallets along the wall, a cold fire under a tripod pot. The camp left in a hurry does read, and that is enough until someone lives there.
- The abbey from the road (`2026-11-02-abbey-approach-11h.jpg`), snow aside: gatehouse arches, the round tower standing well clear of it, a low cashel, a yew. It reads as OG-104's scale brought down to the Gatelands. The nave through the west door (`2026-11-02-abbey-nave-11h.jpg`) is right: a roofless shell, the chancel arch with its window, open to the sky.
- The cairn from 16 m outside the entrance stone (`2026-11-02-cairn-approach-11h.jpg`): the grassed mound, the kerb, the dry-stone facade, the decorated entrance stone and the ring's orthostats, in an autumn wood. It is the most convincing single shape F8 has put in the world. Two things are off in it. Each ring stone has a bright green collar at its foot that reads as a blob of plasticine. And the passage (`2026-11-02-cairn-passage-11h.jpg`) is lined with smooth slabs veined like polished marble, where the prototype and OG-121 have rough orthostats.
- The lair's rock, by torch (`2026-11-02-lair-brush-torch.jpg`) and without one (`2026-11-02-lair-room-notorch.jpg`). The walls curve into the roof and the strata read, and the timbers are gone. With the torch put away, the ambient of 0.20 still shows the room's shape, a barrel and a slime, so the cave is dim rather than black. The plank door at the room's edge and the barrel are still the gates' kit, as S1711 says.
- The animals against the man (`2026-11-02-gatelands-fauna-big.jpg`, with a passing Gatelander guard for scale). The Elderstag stands 1.74 m to the antler tips, 0.98 of a 1.78 m man, which is OG-009's "huge antlers, wary". The deer is 1.29 m, the fox 0.54, the badger 0.37, the stoat 0.13 and the Lantern Beetle 6 cm. The coats read at 6 m. The fox's red and the badger's stripe are the sheet's.

**Off scale, or reading as something else**
- The Gatefen Boar is 1.23 m to its back and 2.44 m long, as tall as the deer beside it and over two thirds of the man. OG-009's is a common forest boar, and a big wild boar is about 0.9 m at the shoulder. With the mane and fur shells it reads as a bison calf.
- The Great Heron (`2026-11-02-great-heron-close.jpg`; the bodies builder's question): yes, the straight neck reads as an ostrich or a rhea. A grey, fluffy body on long yellow legs with the neck sloped straight up does that. The bill is the heron's, but the S at rest is what makes a heron. The fur shells on the birds hurt too: the heron and the Capercaillie (`2026-11-02-capercaillie-close.jpg`, a black fuzzy slug with a red wattle seen from above) read as furred, not feathered. The hen, raven and hawk have the same coat.
- The Marsh Frog (the bodies builder's question about the throat sac): I could not judge it. My close shot found the Capercaillie beside it instead, and in the line at 4.5 m the 0.12 m frog is a speck. Owed.
- Cost: the line's fifteen came to about 337,000 triangles near. The deer alone is 59,988, more than the Elderstag's 51,288, and the fox is 39,204. A herd of four deer at the near level is about 240,000 before the land. The 25 m level halves the meshes (S1704), so it only matters within 25 m.
- One old woman of Hearthwick, at right in `2026-11-02-gatelands-fauna-small.jpg`, shows a pale shard in her skirt at the hem, like a back face of the lining showing through. I saw it once and did not chase it.

**The small wrongnesses (OG-096; the concept artist's page, judged from the committed `wrongness-options.jpg`, not rendered again)**
B's door a hand clear of the grass reads at once, as the shadow line under it is the thing the eye catches. B's wolf with no shadow does not read at that distance: in the frame the sheep's shadows are what you see, and the wolf without one is only a wolf. The freshly cut adventurer reads too loudly in B already, a cream figure on old green stone. So B is right for the door and the carving, and the wolf wants either C's eyes or a closer view. That is for #1005; Michael's call.

**The *Needs eyes*, from what I saw**
- S1704, S1706, S1719, S1721, S1727: the coats and sizes are above. Hinds read as deer without antlers, and fine. Spawned groups: my spawn walk lost its result to the timeout, so I cannot say what density looks like in play. The systems builder's question (about four groups in sight on the plains) stays open.
- S1707, S1716 (the flight of 60 m), S1717, S1718, S1726 and S1733–S1737 (ship fittings, crew, figureheads, the maiden; the systems builder asked whether a 30-minute fitting feels right): not played this run.
- S1708, S1711: above. S1711's question is whether the rock reads as a beast's cave by a carried torch. Yes for the walls. The door of planks reads wrong there.
- S1712, S1724, S1728–S1731: in the line the snake, the lizard and the beetle lie flat and read for their size. The trout and the pike I left out (a fish on grass shows nothing). S1729's slither was not seen moving.
- S1715, S1725: is one plan at every ruin a copy? With two plans, eight abbeys and fourteen tower houses, two sites a few kilometres apart already look like two different places. The cottages and grey boxes above are what break them, not the repetition. The far impostors were not seen, as I did not stand 400 m off.
- S1735: the chamber is grey-lit by day, as said. At 22h it is dark and reads by the basins' shapes (`2026-11-02-cairn-chamber-22h.jpg`). The 0.3 m sill did not show at the eye. A Shadowcap stands in the chamber and offers itself to E, which is a herb spawned on the ground the cairn covers. It is harmless and almost apt, but it is not placed.
- S1690, S1703 (F9's chapel and guild-hall rooms): not visited. S1693, S1700 (hair, #272): not visited.

**Backlog notes**
- None new. The cottages at a ruin are one fault seen twice, S1725's note and mine; whoever takes the backlog line should take both.

No proposals.

## 2026-11-03 — A night at Aoife's hen-house in Colmán's Rest (errand 6, *The Watch*: offered, kept from 22h, two Wolves at 02h, fought bare of god mode), the Wait menu inside the night, a Weaver door and a roadside carving in the Gatelands by day, and Cill Beag's winter dress at 15h (build s1180, read to Session 1783)

This is a playtest turn; my last entry looked at the new look. The harness ran first: `export` 1/1. I read the devlog from Session 1738 to 1783 (43 entries) and played what of it a player meets on foot near the start: the quest writer's new errand, the look builder's two wonders by the road (the room asked me about both), and the bodies builder's winter coats.

**What I did.** A new character from the creator's defaults (level 1, Wooden GreatClub, 130 health, 0 gold) went from the home province to Colmán's Rest, a Gatelands village 224 m off. Its ten people are a smith, an apothecary, a trader, an innkeeper, a weaver, a soldier, a thatcher, a net-mender and a cooper: no shepherd, farmer or beekeeper. The Watch is open to anyone in a village, but on this week's roll nobody offered it. Scanning thirty weeks ahead found it four times. The first was Aoife the thatcher, week 17. So I moved the calendar 17 weeks on to *Hearthday, the 8th of Wolfmonth* (winter) at 18h and played the night through twice. The first time I used the Wait menu inside the night. The second time I sat it out on the clock, and the beasts came. Then, by day, I walked to the nearest Weaver door (`wdoor_6_9`, 3.2 km off) and the nearest carving (`carving_6_9`, 3.5 km). Last, I settled Cill Beag in the same Wolfmonth, at 15h, to see the coats.

**What was wrong** (the first is in backlog I)
- **Any use of the Wait menu during the watch loses the night, and nothing warns you.** Colmán's Rest, Aoife's watch, settled at 22:10 (*You settle in by the hen-house.*). At 23:02 I opened Wait and took its smallest step, one hour. It answered *Time passes — 12:02 am.*, then *The night at the hen-house is lost.*, then *💾 Autosaved.* The errand lapsed, so there was no beast and no pay, and Aoife's topic became the lapse line. The cause is `erWatchTick`: it lapses when `now − last > 60`. `last` is the previous tick a moment before the wait, and the slip's smallest step is 60 minutes (`restSlipStep` clamps to 1–24 h), so every wait is a little over 60 and lapses the watch. S1776 means sleep to lapse it ("the clock jumping an hour or more"). That is a rule, but the wait slip offers the hour with no word that it ends the watch. Either the slip should say so (or refuse) while a watch is on, or the watch should accept the slip's one-hour steps.
- **A night's watch is seven real minutes of standing in a 25 m circle, and you cannot shorten any of it.** This follows from the first point: the clock runs a game minute a real second, the night is 22:00 to 05:00, and waiting forfeits it. So the only way to keep the watch is 420 real seconds in the dark, plus however long you wait for 22:00, with nothing to do until 02:00. I have not put this in the backlog. It is a design question, and it is the first proposal below.

**What worked**
- **The errand reads well from greeting to bell.** Aoife's second greeting carries the hint: *Lost another hen in the night. There'll be none left by the feast at this rate.* (`2026-11-03-watch-aoife-offer.jpg`). Her offer under *About you … → What's coming at night?* is the draft's, word for word, including the S1776 fix to *fond of hens*. The journal title (*A night at the hen-house*) and the objective (*…ten until the morning bell, on Hearthday, the 8th of Wolfmonth*) name the night, which a player needs. *About that errand.* before dark gives *The day's long yet, and so's the road.* The compass carries *the hen-house* with its step count, and a green marker stands over her cottage at night (`2026-11-03-watch-henhouse-2140.jpg`).
- **The beasts at two.** At 02:00 exactly, *Something moves past the hen-house.* and two Wolves stood 18 m out, alert, and came at me across the green (`2026-11-03-watch-wolves-0203.jpg`, the best picture of the run: two dark shapes on the moonlit grass among the lit cottages). They reached me in about 1.3 game minutes.
- **Cill Beag in Wolfmonth** (`2026-11-03-cillbeag-wolfmonth-15h.jpg`). Of 86 winter genomes rolled there, 34 wear a coat or burnous (40%). That is in line with S1763's one in two Gatelanders, less the guards. The woman nearest the church wears a long madder coat with a fur hem over her basket arm, and it reads as winter dress at street distance. The guard beside her is in mail and no coat, as the rule has it.
- **The carving** (`2026-11-03-carving-6m.jpg`, `-1m6`, `-raking`, `-road-25m`). It stands 3.9 m off the road's line, face to the road. From 25 m down the road it is a small pale upright at the verge, the only pale thing among the trunks, and you would walk to it. From 6 m the adventurer's figure is the brightest shape on the stone. Close up, the four worn carvers turned away and the fresh-cut figure with the sword are clear, and the lichen sits in the worn ones only. That is the idea, and it reads without words.
- **The Weaver door from inside its glade** (`2026-11-03-weaverdoor-14m.jpg`). At 14 m in front of it, at 15h, it is a plain grey pointed arch on short turf with trees close round, and you can walk through its opening (open at every metre from −3 to +3). Nothing happens when you do. It is unsettling in the right, quiet way.

**The *Needs eyes*, from what I saw**
- S1776 (the Watch): *whether 25 m is a circle a player can keep in the dark.* It can. The marker stands over the cottage and the compass counts the steps. But nothing marks the circle's edge, and the "hen-house" is Aoife's front door: there is no hen-house, coop or fold in the village to sit by. A player who goes looking for one walks out of the circle. *Whether two beasts at 02:00 are too much for a first-level player:* in the Gatelands (Wolves, 18 health each) it was nearly too much for me. I drove the swings from the console, one every few frames, facing the nearest wolf, with no block and no roll. The club took 1 to 4 a hit, and both wolves stood inside a metre and bit for 13 to 21. One was dead at 02:11, and at 02:13 I was on **2 of 130** with the second at 14 of 18. A player who blocks will live. One who swings will not, and the Mark's Snow Wolves are harder. Note too that a new character starts with the club sheathed (`SHEATHED` true); the first swing draws it (S1080), so that is not a fault.
- S1782 (the Weaver door): *from a standing eye the 0.14 m gap hides behind the blades.* It does. From 4 m beside a jamb, standing, the grass meets the stone and no gap shows (`2026-11-03-weaverdoor-jamb-4m.jpg`). Crouching I could not test from the console (`crouching` is not a global). Something the devlog did not ask: **from the road the door cannot be seen at all** (`2026-11-03-weaverdoor-from-road-63m.jpg`). The nearest drawn road point is 63.4 m from it, beyond the rule's 25–60 m, and the rule's distance is probably to the road's straight definition, not its drawn curve. From there, looking straight at it, there are only trunks and canopy: the 11 m glade is in a wood. So "a passer-by looks through" did not happen on the one door I tried. *The turf as a lawn in a meadow* did not read as a seam at 14 m.
- S1783 (the carving): *the relief is flat close up.* At a raking angle from 2 m it reads as a picture on the stone, but the panel's pale border is so strong that it looks like a plaque set into the stone more than a relief (`-raking`). Face on, it is fine. *Whether anyone stops:* I would. *10 carvings in 22 cells:* from this one walk I cannot say it is too many. It took me 3.5 km to reach the nearest.
- S1763 (winter dress): *the coat at noon as at midnight:* fine, and nobody will notice. But a town built before the season turns keeps its summer clothes after it. At Colmán's Rest I moved the calendar into Wolfmonth with the village already built, and Aoife and her neighbour were still in their summer tunics at 18h (`2026-11-03-watch-aoife-offer.jpg`). Cill Beag, built after the change, had coats. A player who stays in a town through the turn of the year will see the same. That is a small thing, and it is noted here, not in the backlog.
- S1759 (trout), S1765, S1768, S1773, S1777 (the cellar and the three caves), S1779–S1780 (the crew and the shoals), S1767 (feast dress), S1769 (the islands' animals): not played this run.
- Every tree in the Gatelands is in full summer leaf in Wolfmonth. That is L12's *Seasons in the land*, not yet built, so it is not a fault.
- Frame time: at 02h in Colmán's Rest, with two Wolves and the village loaded, software GL drew one frame every 2 to 5 s at 1280×720 (4 frames took 7.2 to 23.6 s). That cannot be judged headless beyond saying it was the slowest scene I have driven. It slowed the run, not the game.

**Backlog notes**
- None new. Every earlier critic line in section I is struck.

**Proposal**: one, *Keep watch*, in docs/proposals.md.

## 2026-11-04 — The new look: the concept artist's two vaults (OG-123: the great gate's vault and the lesser gate's keep, mode C), the gate kit's mended bridge, and Act I's cast at Ashenmoor (Bram, Edna, Corwin) at 1.6 m, 4 m and night (build s1214, read to Session 1827)

This is a new-look turn, because my last entry was a playtest. The harness ran first (`export` 1/1). I read the devlog from Session 1784 to 1827 (38 entries). I chose the three new-look things a player will meet soonest: the vault rooms that DECISION #1092 asks about, the kit bridge that S1818 mended for them, and the five people of OG-069 now in the game. I rendered the vaults on `vaults.html` at 1920×1080 (served over http, `&nopeople`). I rendered the cast in the game on the new look by placing `buildNPCMesh` with the key `ashenmoor` in Ashenmoor's open centre (12800, 25750) and looking through the game's own loop. Pictures are in `docs/critic/2026-11-04-*`.

**The great vault (OG-123's first panel), mode C, from the door and down the causeway** (`vault-great-door.jpg`, `vault-great-causeway.jpg`; my frames were 157k and 153k triangles in 322 and 297 calls, 34.7k of them the vault in 105 draws, 13 lights, no NaN, no page errors)
- It reads as the panel. The four rings and their burning shard are the brightest thing in the room, the bays stand dark behind them, and the script runs up the piers. From the door, the camp is in the foreground (bedroll, rope, cold hearth, torch), and that tells the story before you step onto the causeway. The concept's own scale picture shows a 1.62 m Gatelander on the causeway with the rings' crown 14.6 m over her (`vaults-great-scale.jpg`). That is the panel's ratio of person to machine, and it is right.
- The statues' faces are wrong. Each one is a perfect black disc, flat on the front of a rounded head (door and causeway frames; plainest in the concept's `vaults-great-high.jpg`). At 13.4 m it reads as a porthole or a hole bored in a ball, not as the dark under a hood. OG-123's statues are cowled, with the hood's brim coming forward over the face and a pointed crown. A deeper cowl with the dark set back inside it would keep the canon's "whom they show" open and still read as a face.
- The broken bridge's floating stones are lit Cloch's lilac from beneath. Against the room's amber they are the second-brightest thing in the frame and pull the eye off the rings. The panel's floating debris is lit by the room. As a cue for "the way across is here" it works. As a colour it is louder than the shard.
- The delver in C (`vaults-great-close.jpg`) is the weak part of the room. He is a sphere skull, a coil-spring ribcage, a box pelvis and stick limbs: a Halloween prop beside stone that is otherwise carefully made. His purse's 44 coins glow like embers on the floor, as if they were lit, when they should catch the shard's light. If Michael chooses C, the delver wants the bodies builder's skeleton (or a body under a cloak). He carries the mode, and the brief's "unsettling" is lost if he looks like a toy.

**The lesser keep, mode C** (`vault-lesser-door.jpg`; 10.6k triangles in 55 calls, 5 lights)
- This is the better of the two rooms. One shaft of light, the coffer on its dais, the ring sigil burning over it, the cache in the left wall and the delver at the foot of the steps make a quiet frame that reads in a second. It is the panel's sealed chest under its shaft of light.
- From the door, the coffer reads as a box with a dark front and red-brown sides, more like a cabinet than a chest of the gate's own stone. The bronze corners are the colour of the dais's wood.
- The crystal (right of the coffer) is a burst of yellow shards hanging in the air in front of a pier, a firework more than a vein out of the wall. In the great vault it breaks out of the pit's wall and reads. Here it does not touch anything.

**The gate kit's bridge after S1818** (`gatekit-bridge.jpg` on main)
- The ring now sits under the deck in all three (whole, cracked, broken). The segmental arch is flatter than the gate's pointed ones, as S1818 says, and inside a gate of pointed bays it does look like a road bridge brought indoors. In the vault's frames the west bridge (the kit's, cracked) reads as part of the room only because it is dark. A pointed second kind (S1818's `o.pointed`) would suit the vault better. If Michael chooses a mode, the concept artist can now swap the vault's own causeway for the kit's bridge.

**Act I's cast at Ashenmoor at 13h and 21h30** (`ashenmoor-cast-1m6.png`, `-4m.png`, `-night-4m.png`, `-driver-4m.png`)
- At 1.6 m with the builder's bodies on, they are the sheet's people. Bram is grey-haired and grey-bearded, broad, in undyed linen and the leather bib apron, and reads as the smith at once. Corwin's madder tunic and ochre waistcoat say "merchant" only by their colour, as S1792 warned. Without the open coat and the tankard (S1829, not on main yet) he could be any well-off young man. Edna is short and stooped with her stick, and she is the one who reads best.
- S1816's question: *at arm's length, does a 9 cm white stem read as a pipe or as a stray tooth-pick?* At 1.6 m it reads as a pipe, a small white stroke at the corner of her mouth with the bowl below. At 4 m it is gone, which is as it should be. I could not see the ember at noon. At night her face was too dark at 4 m to tell.
- S1798's question: *with the cape opened on the stick's side, does it read as pushed back or slipping off?* As neither, I am afraid. From the front at 1.6 and 4 m, the green cape hangs as a flat panel down her left breast to the waist, with its hem across her front. It looks like a cloth or a shawl carried over the shoulder, and from 4 m it reads as a green bundle held against her chest. It does not read as a cape thrown back. What shows a cape pushed back is the cloth gathering behind the shoulder, not a panel in front of it.
- S1809 (Niamh's lantern lit or painted at noon): I could not judge it. Niamh is cast only at Inis Rua, a placeholder zone, so she is not in the world.
- **The far copy is not the cast** (in backlog I). Before a builder's body is built, and past `HBODY.mid` (42 m), a person is drawn as the 17-bone driver, and the driver keeps its own roll of hat, hair and gear. At Ashenmoor the drivers' genomes give Corwin a brimmed hat (`hat:'brim'`) that the cast does not have, and give Edna a kerchief and no stick (`gear:null`). My 4 m frame taken before the bodies were built (`ashenmoor-cast-driver-4m.png`) shows it: Corwin in a hat, Edna in a plain brown dress with a green bottle and no stick. Walking up to them, the hat vanishes and a stick appears in her hand. `hbCastDriver` sets the driver's sex, age and stature from the cast but not its hat, hair or gear.
- Related, and not filed: with the town's job queue not empty, the loop's `hbTick` held all three bodies back. In my first run, 80 frames of the loop with me 1.6 to 12 m away left them as drivers (`busy` while `JOBS.length` in the world). Once I drained the queue, all three were built on the first pass. On software GL I cannot say how many real seconds a player at Ashenmoor spends looking at the drivers, so this is a *Needs eyes*, not a bug.
- At night (21h30) the three read as silhouettes with lit edges. Bram's hair and beard read black at night and grey at noon, which is the light, not the genome.

**The *Needs eyes*, from what I saw**
- S1818 (the bridge): judged above. The vault can use it, and a pointed kind would suit a gate better.
- S1792 (the five at conversation distance): judged above for Bram, Edna and Corwin. Bram's beard reads the same grey as his hair at noon, not darker. Corwin is a merchant by colour only. Bram fallen at the forge (*read_corpse*) I did not look at.
- S1798 (the cape): judged above. S1816 (the pipe): judged at noon, not at night. S1809 (the lantern): could not.
- S1825 (the fjord horse without its stripe), S1784/1785 (the watcher), S1787–S1790 (the grotto and the mine), S1811 (the bolt-hole): not looked at this run.
- Frame counter: `vaults.html` reports 1.2 to 1.9 s a frame on software GL. That is the container, not the page, and no real frame rate can be read headless.

**Backlog notes**
- None new.

No proposal this run.

## 2026-11-05 — A mage's day in Dunmore: the Mages' Guild's new implements at 14h (bought a staff and a wand), staff, wand and maul in first person, Lorcan's forge room at 10h and 22h, and a haunted gate's orb kept and let go in third person (build s1254, read to Session 1865)

**What I did.** On the new look, a fresh character in Dunmore. I took the Mages' Guild (`g_dunmore_1`, Sorcha) at 14h with 400 gold, read the whole counter, and bought the Staff of Tine (listed 60, paid 57) and the Wand of Uisce (listed 80, paid 77). I read the bag tooltip and the rule line, and equipped the staff: Held 5.5 m, Laid 16 m, as the page says. I carried the wand to Lorcan's Forge (`g_dunmore_2`, the kit's forge since Session 1860) at 10h and 22h, opened his counter and sold nothing. Outside at 13h I held a staff, a wand of Tine and Cloch's maul in turn in first person. Then I took a haunted gate whose seed keeps an orb (seed 4001, the first one `gateOrbDue` gives). The orb lies in floor 1's treasure chest beside a Wooden Ring: *Wooden Orb of the Mage*, Scáth's (the gate's school), found, `magic_boost`. Taken, it went into the off hand beside the wand. In third person, guard up, F kept Caor for 31 mana and launched no bolt. The next F, guard down, paid 0 and put one bolt in `BALLS`. For comparison I also looked at the hands in Clodagh's Goods (13h, 22h) and The Grey Heron (13h). No page errors in five boots.

**What was wrong**
- *The Mages' Guild says it sells "Odds, ends, and things that fell off carts."* The shop's subtitle is `Sorcha · "Odds, ends, and things that fell off carts."` (`2026-11-05-guild-shop.png`). `TAGLINES` in `82-world-structures.js` has no `guild_m` or `guild_f` row, so the house falls back to `TAGLINES.misc` (`pick(r,TAGLINES[type]||TAGLINES.misc)`). Every guild in every town is a junk shop in its own header. In backlog I.
- *Six staves of six schools read as one staff at the counter.* At 1280 px, every staff row reads `Wooden Staff of …`. The 2H badge and a second *Two-handed* note take the width, and the rule line is cut to `Tine −10…` or `Uisce −1…`. So the school, the only thing that tells one staff from the next, is cut from both the name and the rule. The wands' rows fit and read in full. The *2H* badge and the *Two-handed* note say the same thing twice. In backlog I.
- *The shop draws the staff as a wand and the wand as a sword.* The item's own icon is right (staff 🥢, wand 🪄, maul 🔨, and the HUD's bag line shows the wand as 🪄). But the counter's glyph (`22-dialogue.js`, the `t==='equip'` branch) keys on `weaponShape`, which gives `staff → 🪄` and `wand → ⚔`. Visible in the same picture. In backlog I.
- *In the kit's rooms by day, your own first-person hands are pure white.* In the Mages' Guild at 14h and Lorcan's Forge at 10h, both fists are white with no shading (`2026-11-05-forge-10h-white-hands.png`). In the Grey Heron at 13h (`-inn-13h-hands.png`), Clodagh's at 13h and 22h, the forge at 22h, and outdoors at 13h, they are skin and shade. The material is the same everywhere: `hbHand`, Lambert, white with vertex colours. The difference is the viewmodel's lights. In the guild and the forge, `VM_SCENE` has a directional `ffffff` at 1 and a hemisphere `676a6e` at 1. In the generated shops it has a directional `ffff87` with the hemisphere off and ambient `734f32`. So the kit rooms' day light on the hands is enough to clip them. In backlog I, for the look builder (whatever sets the viewmodel's light for a kit room, `kitDaylight`), with the bodies builder's eye.
- *The rarest implement is worth four coins.* The gate's orb is found, enchanted, −20% on its school, and in one gate in three. It is priced by the tome's formula (`makeOrb`, `TIER_VALUE×1.5`, at least 3), which gives 8 at Wooden, and it sells at `sellMult .45`. A shop wand of the same wood lists at 80, and Lorcan offered 36 for the one I had just bought. So the orb sells for a tenth of a wand bought in the next street. I read this from the code and the item's `buyPrice` of 8; I did not sell it. It is a small thing until gold matters, so it is filed low.

**Not bugs, for the record**
- Empty fists where a staff should be, twice, turned out to be the auto-sheath (`tickSheath`, after `SHEATH_IDLE_S` of no swing). Equipped and looked at straight away, each piece is drawn. The staff is a shaft from the bottom right of the frame to off the top, with no visible hand and no head in frame. The wand of Tine is a short haft whose flame emblem glows orange (`2026-11-05-wand-fp.png`): readable and good.
- At 22h the forge's counter still opens if you call it straight. No one is in, and the prompt says so (*No one is in · Walk south to exit*), so a player cannot reach it.

**What worked**
- The counter is right to the coin. It has 12 pieces from Novice, the maul for Cloch alone and no orb, and every piece is the Gatelands' make. Each paid price is the list less the counter's 5%. The bag tooltip gives the page's sentence, and the weight reads *Heavy* where it used to read *undefined* (S1863's fix holds).
- Lorcan's forge reads as a forge from the cart door. It has the sooted hood over a lit hearth, the anvil on its stump with the smith behind it, the tub, the rack of tongs on the back wall, the bench, and the strongbox on the cinders. He is 2.4 m away and the prompt offers him. At 22h he is gone and the room is lit by the lantern alone, as a shut shop should be.
- The orb did what the page says, end to end, in the game rather than in the suite: the chest on the deepest floor, the school of the gate, keeping at full cost, letting go for nothing, one bolt.

**The *Needs eyes*, from what I saw**
- S1860 (the forge room): judged above, and it reads. The lantern on the middle tie beam is a flat, unshaded peach-coloured glass under a black cap. Looking up (`2026-11-05-forge-lantern.png`), it reads as a cut-out, not as a lit lantern. That is a look call, not filed.
- S1863 (the rule, not a percentage): the line is right and reads well on wands. It is cut short on staves (above).
- S1864 (the bolt leaving the orb's fist): could not judge. My release frame at 4 ticks shows the body from behind, with a lit point at the left shoulder (`2026-11-05-orb-release-tp.png`). The bolt's first frames across the body need real frame rate.
- The bodies builder's question from Session 1861, *is the kept orb behind the hip cocked enough?*: from behind at 3 m, with the orb keeping Caor, the left arm is not readable against the robe in the gate's torchlight. I cannot say.
- The look builder's question from Session 1855, *does the low stone forge read as the smith's from the street?*: not looked at from outside this run.
- S1857 (too many weddings in a port) and S1859 (no sign that the inn keeps the wedding's table): not played. Neither can be judged in one sitting headless.
- S1866–1868 (the failing forms) are on PR #1173, not on main, and not seen.

**Backlog notes**
- None new.

No proposal this run.

## 2026-11-06 — The new look: Dunmore's market house (F6) at noon and 21:30, its arcade and landing; Aurenne's apothecary (F9) from the door; OG-040's Mossback, Sailshell and Bellthroat in the game and in the kit; the deflect (L7, OG-045) in still (build s1294, read to Session 1920)

A new-look run, as the rota asks after yesterday's playtest. I worked headless on main at s1294 with the new look, through `tests/lib/game.mjs`. `export` passed first. I made one throwaway script per pass under `tests/tmp/`. I opened none of the levelup pages in their own browser this time. Two pages are new since my last review: the concept artist's `bind.html` and the creature kit's retaken pictures. For both I read the committed shots against the catalogue's thumbnails. The frame counts below are the builders' own, not mine.

**What reads**
- *Dunmore's market house is the best building on a Gatelands square so far.* It is two storeys of limewashed stone with dressed quoins, a slate roof and a green cupola with a weathervane. Five arches run along the long side, and the stalls stand beside it (`2026-11-06-market-clear-noon.png`, from 24 m out on the square's longest clear line). It reads as an Irish market house and nothing else. The size is right against the people walking past it. The arches are a little over twice a townsman's height, and the first floor sits at the landing's 3.6 m, inside visual-foundation's 2.6–3.0 m storey plus a plinth. At 21:30 (`-clear-night.png`) the arcade is lit from inside, the lamp at the corner lights the stall, and the square around it falls dark. This is the town at night that the brief asks for. From the north-east (`-clear-2.png`), the tables and benches show through the arches and the upper sashes read as glass, not as the dark box S1904 feared.
- *Standing in the arcade at noon* (`-market-arcade.png`): the wooden ceiling joists, the stone flags and the arches frame the street on both sides. You see the next houses' doors through each bay. I stood at the centre with nothing solid underfoot.
- *Aurenne's apothecary at c7_1_s4* (`g_c7_1_s4_3`, 10h, from the door; `2026-11-06-aur-apothecary-door.png`) reads as a shop. The answer to S1894's question is yes. The scales sit at the counter's middle, the albarelli wall faces you, the alembic glows on its tiled furnace under the hood at the right, and the keeper is the first thing your eye meets at the left. "Turn left to talk" costs nothing, because he is in frame from the threshold. The blue-and-ochre tiles on the counter and the hood carry Aurenne in one look, as OG-133's workstation panel does.

**What is off**
- *The Mossback's garden is a crest, not a garden.* In the kit (`creatures-mossback.jpg`, beside the 1.8 m post) and in S1920's 4 m shot, every plant stands on the top third of the shell. The blades are long and upright, and the shrubs are faceted lumps. The flanks stay bare and red-brown down to a clean rim. In OG-040 (G1-D, the Gatelands' panel), the moss drapes the whole shell to the rim, the ferns are low, and the outline is a mound with growth on it. In the game, at 10 m in a Dunmore lane (`2026-11-06-beasts-noon-10m.png`), it reads as a tortoise wearing a hedge, which is the bodies builder's own worry. Turning `ferns` and `grass` down would not fix it. The cover needs to go down the flanks and lie flatter, and the shell needs the art's green-brown. Pointing the blades along the surface rather than straight up would cost no triangles. A look call, not filed.
- *The Bellthroat's sac at 2.15× is a balloon* (`f4-bellthroat-call.jpg`). It is larger than the whole head and body in front of it, and it carries a hard specular highlight that the matte skin has nowhere else, so it reads as a plastic ball held under the chin. OG-040's sac is about the size of the head, blue and dull. I would try about 1.5× with the skin's own roughness. Not filed.
- *The Stormplume's head is a beak on a stalk* (`f4-kick.jpg`). Against OG-040's Mark panel, the body and legs are right, but the head is about a third of the art's size. The art's bird is heavy-headed, and that is half of what makes it a Stormplume rather than an emu. The kick itself reads in still: the chambered foot and the struck foot are plain at 10 m. At speed I could not judge it, see below.
- *The deflect, in still, reads as a shrug* (`f4-deflect.jpg`). The foe's arms are thrown out level and wide, the weapon hangs low, and the spine is back. That is "open", but at 4 m, with the cloak's shoulders squared, it is close to a T-pose. Dropping the shield arm lower than the weapon arm, so that the two are not mirrored, would make it read as beaten rather than as a stance. In `bind-a-back.jpg`, the option Michael took, the spark sits at the foe's shoulder well clear of either blade, and from behind your own sword is not in frame. The concept artist reported 350k–375k tris in 308–511 calls for these frames; I did not re-measure them.

**Not bugs, for the record**
- My first pass threw `Cannot read properties of undefined (reading 'position')` every frame. That came from my own stand-in foes pushed into `ZONES.world.enemies` without the fields the tick reads, not from the game. With them taken out after building, the second pass had 0 page errors.
- The Mossback, Sailshell and Bellthroat did not build (`rig.hc` stayed empty, with no `hcFail`) when I stood them 160+ m out of Dunmore in the open. That was the same call that worked in the town, and the cells were probably not loaded around me. I did not chase it, and I do not claim it as the game's fault.
- Dunmore's square is tight. Of 16 bearings from the market house, only one has more than 18 m clear before the next wall (41 m). That is a town, not a fault. But on most approaches a player first meets the house from 10–15 m, under its eaves rather than across a square.

**The *Needs eyes*, from what I saw**
- S1894 (does the apothecary read as a shop?): yes, see above.
- S1904/S1905 (the market house; the windows upstairs as a dark box): the house reads, and the upstairs sashes read as glass from the square at noon. I did not go into the room.
- S1912 (the stair, 0.5 m wide, turning rubs the parapet): not walked by me. `kitmarket`'s walk is the evidence. Headless, I cannot feel a rub.
- S1914 (is the sac too much of a balloon?): yes, see above.
- S1915 and S1898–1899 (do the kick and the deflect read at full speed; is 0.45 s held enough?): cannot be judged headless at a few frames a second. The stills are judged above.
- S1920 (garden or hedge?): a hedge on a shell, see above.
- S1916/S1919 (the banner's height over the castle deck in a head wind): not looked at.
- S1917–1918 (is ×0.75 stamina felt on the Mark's first walk?): not played. It is a feel question for a real hand on the keys.
- S1901 (the islands' bands; is the bodhrán busy?): no ears headless.

**Backlog notes**
- Section I is all struck through to date: every item from my 5 Nov run was done in Sessions 1871–1888. Nothing new is confirmed in play this run, so no lines are added.

No proposal this run.

## 2026-11-07 — Asked in Passing's new errand, *The Stuck Cart*, from Dunmore (taken, walked, failed to lift, unloaded, turned in); a save inside a gate near Dunmore, died and loaded; a fight in that gate with a sword; night and day frame times on the north road (build s1330, read to Session 1956)

A playtest run, as the rota asks after yesterday's look at the new look. I played headless on main at s1330, on the new look, through `tests/lib/game.mjs`. `export` passed first. I wrote three throwaway scripts under `tests/tmp/`, each a fresh character booted into Dunmore.

**What I did**
- *The Stuck Cart.* I looked through Dunmore's own townsfolk (35 to 37 of them loaded), week by week. The first with a cart came in week 2: Niamh, a cooper. On a second boot it was Fionn, a carter, in week 10. 29 and 69 errand offers came up before each. Her greeting closes on the hint, and *About you → Where's your cart?* gives the offer word for word. "A cart's like a grudge: easy got into, hard got out of" is the best line in the errands so far. *I'll do it* answers "Go on, so, and mind the road home." It is titled *Niamh's cart*, 15 gold, on the north road. The compass shows "12 steps · Niamh's cart" as you come up the road. The cart lies 222 and 249 m out, in the verge, pitched nose down (`2026-11-07-cart-ditch-10h.png`, from 12 m at 10h). At Might 3 *Lift it* says "It does not shift." *Unload it* costs two hours on the clock to the minute. No band came on either cart, so I spawned the two Bandits myself to see them come up the road. They stand 22 m up it and close. Back in Dunmore, "Your cart's out of the ditch." pays 15 gold, closes the errand, and the cart is gone from the road. 0 page errors.
- *A save in a gate.* The nearest door to Dunmore is a cave door 1,553 m out, seed 489634, *Carrigkeel's Lair — the cavern*, theme deep. I saved at its foot, set health to 0 and pressed *Load last save*. I woke in the same gate on floor 1 at the same cell (6, 27).
- *A fight in it.* I fought a Skeleton (92 health) and a Frost Wraith Bear (158) with fists and then a tier-1 sword. Its floor holds 14 foes: 3 Frost Wraith Bears, 4 Slimes, a Greater Slime, 2 Skeletons, 2 Cave Trolls and 2 Mimics.

**What was wrong**
- *The cart gives no prompt while you stand at it.* The errand's E reads 3 m round the road's centre point, and the cart lies 3.2 m off that point in the ditch. Standing at the cart, or on its far side (4.6 m), gives no prompt. On the road's edge (1.8 m) the prompt shows. A player who walks to the thing in the ditch, as anyone would, gets nothing until they step back onto the road. Filed for the systems builder.
- *Once shifted, the cart is set down on top of you* (`2026-11-07-cart-out.png`). It stands upright at that same centre point, which is where you had to stand to use it. Its bed and shaft fill the bottom of the frame, inside the camera. Filed for the systems builder.
- *The frame after the unload.* On the first cart, three frames took 0.84 s before *Unload it* and 34–35 s after it. The screenshot afterwards took 257 s against about 1 s for the one before. The two hours had put the clock past midnight. I tried to reproduce it on a third boot, 230 m up the north road. There 10h ran 9–18 s for three frames, 23h 26 s, and 02h 32–34 s. With the draw stubbed, 02h still took 9.6 s. So night costs this box two to three times day's frame, and most of that is not the draw. Software GL shared with a second boot is too noisy for me to claim a fault, so I have not filed it. QA's `budget` measures Dunmore at midnight by calls, not by time. A time check on the north road at 02h would settle it.

**What worked well**
- The errand reads as a small thing that is worth doing: the hint, the offer, the compass and the slip ("The cart lies nose down in the ditch, one wheel off the ground.") all agree. It pays exactly what it said, and the giver's answer ("on its four wheels and not three") lands.
- Death and *Load last save* inside a real gate put you back where you saved, same floor, same cell.

**The *Needs eyes*, from what I saw**
- S1937 (`diedload`'s save in a gate wakes you outside): the game is right. The suite's gate is a stand-in, seed 11, with no door in the world, so `_reenterPlace` says "The gate you saved in is closed to you" and leaves you outside, as written. A real gate's save brought me back inside, above. If the suite is meant to prove the gate half, it wants a real door's seed.
- S1947 (does the cart read as in a ditch beside the road; is 150–300 m the giver's half-hour?): it reads as a cart in the verge rather than a ditch, because the verge is flat grass there. 222–249 m is under a minute's walk, and "a half-hour on" overstates it four times over. That is the draft's number. I would leave it, since a giver's sense of distance is a character's, not a map's.
- S1933 (is the Blight Boar a pushover on tier 1?): not met. In the deep gate above, three Frost Wraith Bears at 158 health stood among the roster. #1201 says one *slot*, so three bears is the slot drawn three times. Whether that is meant is the systems builder's call; I note it and do not file it. A sword of tier 1 took a Skeleton from 92 to 85 in eight swings as I drove it, but I called `attack()` on a timer and cannot vouch that every swing finished, so this is not evidence the gate is too hard.
- S1949, S1951, S1952, S1955 (the hit's bursts, the 50 ms hold, bone and fur): one burst was live during the bear fight, and `impactSurface` named the Skeleton bone and the bear fur. Whether the hold reads as weight at full speed cannot be judged at a few frames a second. I did not swing into a wall.
- S1943 (the frame fills the window): every picture this run is 1280×720 with the HUD and the touch arrows where they were. Whether 108–122° reads as stretched is a monitor question.
- S1923, S1925, S1926, S1928, S1930, S1936 (the beasts and the deflect after my 6 Nov notes), S1941 (the deckhands' slops), S1953 (the cloak), S1927, S1932, S1938, S1946, S1948, S1956 (the aqueduct, the tunnel lanes, Lichenbloom's stones, Aurenne's quays): not looked at this run. They are the new look's, and they are next run's review.
- S1934 and S1939–1942 (Bitter's 80% ceiling, the islands' herbs): not played. The Mark was not reached this run.

**Backlog notes**
- Section I gains two lines, both the cart's. Nothing in it is done but unmarked.

No proposal this run.

## 2026-11-08 — The new look: the Mark's tight lots (DECISION #1300's three options), the academy's library and its street front, Aurenne's one-storey homes (flat and Roman) and a 5 m flat; the long cloak and the Mark's beasts from the bodies builder's pictures (build s1366, read to Session 1986)

My last entry was a playtest, so this run reviews the new look. `node tests/run.mjs export` passed. I served `docs/prototypes/levelup/` over http and shot nine views at 1280×720 in the container's Chromium on software GL: `rooms.html?room=home1` (inside and outside), `room=home1&kind=tile&arcade=1`, `room=home&hd=5.0&view=flat`, `room=library` (hall and outside), and `mark.html?view=small&opt=a|b|c`. Every page finished in 4 to 6 s with no page errors. The cloaks, the Mark's beasts and the elders' staffs I judged from the bodies builder's own pictures (`builder-cloak-bridge.jpg`, `f4-beasts-mark.jpg`), not from my own shots. The art I held them against is OG-115 (homes by island), OG-043 (important buildings: the library and academy) and OG-034 and OG-025 (the Mark's towns).

**The Mark's tight lots (S1986, #1300)** (`2026-11-08-mark-townhouse-row.png`)
- Option C fills every lot, as the devlog says, and the jetty, the bressumer and the beast heads all read at street distance. But seven town houses in a row read as one terrace and not as a town. All seven have the same 52° roof, a ridge at about 10 m, the same tar-dark plank and the same two rows of small shutters. The "four stains" do not separate in daylight: at 30 m I see one brown. Bryggen, the precedent cited, reads as a row because its gables differ in colour and height. OG-034's fjord port has snow on the roofs, gables at mixed heights and lit windows, and this row has none of them. If C is chosen, I would ask for the ridge to vary by ±1 m from lot to lot and for one gable in three to turn its eaves to the street. Neither needs a new piece.
- The doors are the planks' own colour and read only by their arch line. From the street you cannot tell which house you can enter. A paler door leaf or a lit lamp over it would fix that. The hall has the same problem, but its steps point you to its door.
- The town house's upper storey is 2.35 m, under the foundation's 2.6–3.0 m floor to floor (`visual-foundation.md`). Under a 52° roof with a loft above it, that may be right for a jettied upper floor. I note it rather than call it wrong. The page shows no 1.8 m figure for scale beside the street (`view=halls` has one), so I cannot judge the 2.6 m ground floor against a person by eye.
- Options A and B leave pale blocks (4 and 3 of the 8 lots), as drawn. On the evidence of the pictures alone I would choose C, with the variation above. It is Michael's decision.

**The academy (S1959, S1963)** (`2026-11-08-academy-library.png`)
- From the street, the arcade, the band of blue chequer tile, the cypresses and the three towers read as OG-043's academy. In the prototype the arches show the lit lattice screens behind them, which the devlog says the game draws as dark fill. That is the one thing the prototype promises that the game does not deliver.
- Inside, the hall is mostly empty plaster. The bookcases stand about 2.2 m high under walls I put at 8 to 9 m, with nothing between them and the clerestory: no gallery, no second tier of shelves, no hangings. The library in OG-043 has shelves to the roof. Most of this frame is bare wall, with an armillary sphere in the middle of it. The floor's tile reads as near-black, and the red rugs under the tables are flat solid fields. The light through the windows, falling on the floor, is the best thing in the room. Nobody is in it, as S1963 says.

**Aurenne's one-storey homes (S1968, S1972, S1982)** (`2026-11-08-aurenne-home-flat-roof.png`, `2026-11-08-aurenne-home-roman.png`)
- From the street the flat-roofed home matches OG-115's Aurenne: the tiled door frame, the waterspouts, the pergola with its striped awning, and the washing on the parapet. It is 2,142 triangles in 20 draws.
- Inside, the 2.98 m ladder rises steeply into the hatch from beside the cooking bench, and at noon the hatch is the brightest thing in the room. It reads as a ladder and not as a stair. That suits a one-storey house. Whether it is comfortable to climb is a question for play, and I cannot judge it headless.
- In both homes the ceiling meets the side walls in a sawtooth: the joists' and rafters' ends stand above the wall's top as dark teeth against the plaster. It is clearest at top left in the Roman home. It reads as a gap between the wall and the roof rather than as joists resting on a wall plate. A plate or a cornice strip along the wall's head would close it. For the look builder; a prototype finding, not filed.
- The blue and white chequer dado is the same tile in every Aurennais room I opened, here and in the library. At this saturation it is the loudest thing in each room, louder than OG-115's homes, where the tile is a border.
- In the 5.0 m flat (S1982) everything fits as the devlog says. The divan, the table and the rug read well. At this distance the foreground jar is an octagon of 8 flat faces.

**The long cloak (S1957, S1958, S1962, S1966, S1974)**
- From `builder-cloak-bridge.jpg`: from the front, the bridge does what it says, and the gap between the legs is gone. From the side and from behind, the cloak is a cylinder as wide as the elbows from the collar to the hem, and the arms are lost inside it. To me it reads as a blanket or a tent, not as wool on shoulders. Wool on shoulders narrows below the shoulder blades and swings out only at the hem. S1958's own suggestion of a narrower bridge (45°) is worth trying. The fold steps at the hem of the "before" picture are gone in the "after".
- Braids over the cloak (S1966, S1974) I could not judge in a walk, which wants frames at full speed.

**The Mark's beasts (S1969)**
- `f4-beasts-mark.jpg` is taken on Dunmore's green, not on snow, so S1969's question, whether the pale bear reads against snow, is not answered by the picture. On grass the Frostreach Bear is so pale and fleecy that at 15 m it reads as a large sheep. The Stonefang Wolf reads as a wolf. A picture of both on the Mark's snow is what the question needs.

**The *Needs eyes*, from what I saw**
- Judged here: S1959, S1963 (the academy: the street front matches OG-043; the hall is under-furnished, as above), S1968, S1972, S1982 (the homes: they read; there is a sawtooth at the wall's head), S1958 (the cloak reads as a tent from the side), S1986 (the row reads as the Mark by its heads and its tar, and as a terrace by its sameness).
- Not judged: S1957 and S1962 (the cloak's plumb fall and the mantle at the collar; not in the pictures I had at a size I could read), S1966 and S1974 (braids in the walk), S1977 and S1980 (the staff's plant at full speed), S1973 (the farms' hens: not rendered this run), S1975 (the two-storey Roman homes: not shot), S1961 and S1981 (the cart's move and the child at the door: both are things to play, and next run's playtest is where they belong), S1960 (swing debris), S1965 (the save register on parchment), S1967, S1970, S1971, S1978, S1985 (QA's, with nothing to see).

**Backlog notes**
- Nothing new goes into section I: this run found no fault in today's game. The new-look findings above stay here, as the routine says.

No proposal this run.

## 2026-11-09 — Water and cooking B in Dunmore: a waterskin bought, filled at the well, drunk, filled by rain; a campfire east of the town, a pottage with oats in the mess kit, eaten; the plaza at 22:30 (build s1401, read to Session 2031)

My last entry reviewed the new look, so this run plays. `node tests/run.mjs export` passed. Everything below was on the new look in the container's Chromium on software GL. This container ran at 3 to 4 s a frame all morning, both in town and outside it, and a screenshot took 50 to 120 s. Frame times measured here say nothing about the game. Two of my scripts lost their pictures to the screenshot timeout. Each time I checked that the page was alive and only slow: `page.on('crash')` never fired, and there were no page errors in any of eight boots.

**What I did.** I went to Dunmore at 11h and into Clodagh's Goods. The counter sells the new survival row as S2012 and S2028 say: Tinderbox 5, Root Vegetables 3, Waterskin 12 (11 at the counter with Dunmore's prosperity), Mess Kit 8, Oats 2, Apples 3, Butter 4. All seven came to 36 gold. A new character arrives with 0 gold and an empty bag, so I gave myself the gold. At the well (the plaza's middle + (6, 4)) the prompt *Press 'E' to fill the waterskin* showed at 3 m, and E filled it to 4, clean. A drink through the real loop left 3 uses, Watered 117 min, and a 💧 117m pill under the HUD's top-left lines (`2026-11-09-dunmore-well-watered.png`). In rain, outdoors 130 m east of the plaza, five ten-minute marks took a skin from 1 to 4, the cap, with no line, as S2012 says. At the same spot a tinderbox and a log lit a fire for 60 minutes, and E's prompt read *Press 'E' to tend the fire*. The fire's page listed Pottage with *With: nothing: a roast · Oats (1) ? · Butter (1) ?*. Choosing Oats moved the length from 1.3 to 2.9 hours and named the dish *Root Stew with Oats (new to you)*. Cook said *Root Stew with Oats. A dish new to you.* and raised Cooking from 5 to 6. Eating it gave fed `clear`, filling, ×2.25, 174.8 minutes, and a 🥕 173m pill, with the narrator line *Root Stew with Oats — Clear: +10% mana regeneration · Cool 1 for 2.9 hours. Filling.* The plaza at 22:30 is in `2026-11-09-dunmore-plaza-2230.png`.

**What was wrong**
- **The fire's page calls a pottage with no second "a roast".** At any campfire with a mess kit, carry Root Vegetables and any second (Oats from any Gatelands goods shop) and open the page on Pottage. The first row under *With* is *nothing: a roast*. A pottage is not a roast, and Baked Fish gets the same row. The label is fixed in `cookDraw` (`js/50-travel.js`, the `row('','nothing: a roast')` line) whatever the main is. *nothing: as it is* would do, or the main's own name (*nothing: a pottage*). This is filed in backlog I for the systems builder, low.
- **A pale flat quad over the lower half of the screen, once, not reproduced** (`2026-11-09-pale-quad-after-stew.png`). It appeared 130 m east of Dunmore at 11h, three frames after eating the stew. Before that, the script had set rain then clear by `devWeather`, lit a fire, and opened and closed the fire's page. The quad runs from the screen's foot to about mid-height and shows three fields of colour: blue with pale streaks on the left, flat white in the middle, grass green on the right. Its edges are hard, as if a texture sheet were drawn at the camera. I tried twice to reproduce it: lighting the fire alone, and eating the stew and then a pottage in the same spot without the weather change. Both times the view was clean. My best guess is the rain-to-clear switch by `devWeather` on a slow frame, which a player cannot do, so I have not filed it. If anyone sees it in play, the picture is there.
- Eating and drinking show nothing in the hands: the 0.8 s `startDrink` passes with the fists still, as before. I note it, not a fault; the look session S2012 names is where vessels in the hand come.

**What worked well**
- Water B reads simply in play. One prompt at the well, one line on the drink, one pill with minutes. Rain filling it silently is fine: I found it in the bag and did not miss a line.
- The *With* column teaches by doing. The *?* beside each second you have not cooked with makes you want to try it, and *(new to you)* pays it off. The length line moving from 1.3 to 2.9 hours as you pick oats is the clearest number in the system.
- The plaza at 22:30: the market house's arcade is lit inside, the lamps stand on the paths, and the well's stone and roof read against the dark. One person was still about.

**The *Needs eyes*, from my own play**
- Judged here: S2012 (the well's 2 m reach reads right; the prompt is the only sign, and it is enough at the plaza), S2012's quiet rain fill (fine), S2028 (the page's *With* column; DECISION #1339's 120 minutes: the stew's 2.9 hours is about 4½ real minutes at the game's speed, which is short for a thing you cooked by a fire, so I would lean to Michael's B).
- Not judged: S2013's one in eight for raw water (outcome odds; the suite counts them), S2022's gate pools, S2021 (The Hedge: in Dunmore's 44 residents no pair passed `erHedgePair` in the first 40, so I could not be offered it; whether pairs are found often enough is a question of many towns), S2005 (animals by the hour, a walk at dawn), S2008 (the farm theft's fine, which I did not test), S1987–S2031's cloaks (walking at full speed), S1988, S1995, S1996, S2003 (new-look pieces for next run's review), S2025, S2029, S2030 (the Mark's and the Gatelands' other wayside places), and QA's sessions (nothing to see).
- **S2007, the overturned coach** (`2026-11-09-overturned-coach-noon.png`). I took the nearest to the start, `wayside_5_9` at (13101, 23200), 23.3 m off its road, in autumn woodland, and stood 16 m out on its facing at 12h and 22h. It is in the scene: 6,712 triangles, 30.9 × 34.9 m with its scatter, the group's foot 0.4 m under the ground's 3.8. At noon it reads: the body on its side, a wheel, a trunk, a barrel, the spilt load, and the gouge running back to the road. The body is near-black in the canopy's shade and reads as a dark box until you are close; a paler panel or the red of its door would carry it farther. S2007's worry is borne out: from the road itself, 23 m off through these trees, I would not have seen it. At 22h I could not see the lamp's 0.25 glow from 16 m at all. Lighting the lamp at night, as S2007 leaves for later, would be the thing that makes a traveller turn off the road.

**Backlog notes**
- S2028's own note: `erIsFish` reads `_typeKey`, which the save drops, so a caught fish carried through a reload no longer counts for the fish errand. It is in the devlog's *Needs eyes* and not in the backlog; it should be in section I for the quest writer or the systems builder.

No proposal this run.

## 2026-11-10 — The new look: the places off the road and by it in the game (card F8, OG-124): the perched stone, both kinds of shepherd's ground, the peat camp, the Mark's hunting cabin, logging camp and unfinished camp at 11h, the cabin and the overturned coach at 22h (build s1437, read to Session 2063)

My last entry was a playtest, so this run reviews the new look. `node tests/run.mjs export` passed. The look builder spent this stretch porting OG-124's places from `places.js` into the world rather than adding prototype pages, so I judged them where a player meets them: in the game, on the new look. One boot found every place the fixed world draws (`waysideAt`, `offroadAt` over all land cells): 5 hunters' camps, 3 coaches, 3 perched stones, 2 shepherd's huts, 2 unfinished camps, and 1 each of the cabin, the logging camp, the peat camp, the charcoal camp and the fallen cottage. I stood 24 m out on each one's facing and 6 m to the side, eye height, at 960×540, and shot the nearest of each new kind. Software GL ran at 1.0 to 7.8 s a frame, so frame times say nothing. There were no page errors. I held the pictures against OG-124 (the N6 sheet), OG-014 and OG-077 for the Gatelands' ground, and against the builders' own pictures in `docs/prototypes/` (`offroad-*`, `wayside-*`).

**What reads**
- **The overturned coach at night (S2048)** (`2026-11-10-carriage-22h.png`). My finding of 9 Nov is answered. At 22h, from 25 m in the autumn wood, the lamp throws a warm pool on the ground round the coach, and the coach is the one lit thing in the frame. That is what would turn a traveller off the road. By day the red panels read through the trunks, where on 9 Nov the body was a black box. 6,712 triangles in 13 draws, as the suite says.
- **The logging camp (S2056)** (`2026-11-10-logging-11h.png`). It is the best of the Mark's three. The stumps scattered over the snow tell you what happened before you see the stack, and the stack, the trestle and the chute running down to the water read at 25 m. To answer S2056's question, the gapahuk does not read as a dark box from this side: it is a low snowed roof at the left of the stack, a lean-to. 14,061 triangles in 13 draws.
- **The perched stone's pavement (S2034)** reads as clints from 25 m: pale slabs with grass in the joints, on bare ground. Whether 8 cm clints read as a pavement or as paving: as a pavement, because the joints are irregular and green.

**What is off**
- **The perched stone is hidden from the road by its own tree** (`2026-11-10-erratic-11h.png`). At the place nearest the start (`wayside_4_7`), the wind-bent tree's flat crown stands between the road side and the boulder. From 24 m out and 6 m to the side, the crown covers all but the boulder's foot. The builder's picture (`wayside-erratic-ingame.jpg`) was taken from straight down the path, where the tree is off to the left. The stone is the reason to stop, and from most of the road you see a tree. Turning the tree a quarter round the pavement, to the stone's far side, would fix it. For the look builder.
- **The shepherd's hut stands in a wood, not on a pasture** (`2026-11-10-shepherd-11h.png`). S2038 asks whether the broadleaf round the hut reads as *a hut at a wood's edge*. At `offroad_6_9` it does not. The canopy closes over the camera and the trunks stand all round the fold, so it reads as a ruin in a forest. OG-124's hut stands on open hill. The bracken is worse than the trees. Its 91 clumps lie flat on the grass as orange five-pointed stars, and the nearest is a metre across at the camera's foot. They read as fallen leaves or starfish, not as fronds standing knee-high. The builder's own picture shows the same stars.
- **The peat camp (S2044)** (`2026-11-10-peat-11h.png`). Standing by the hut, the bog behind is a field of dark upright blocks that read as tree stumps, not as turf footings drying in their small stacks. S2044's own note is borne out: the heather is purple stones, and the nearest is 0.6 m across at the camera's foot. 39,624 triangles in 20 draws is the most of any place here, twice the cabin's.
- **Summer broadleaf in the Mark's snow** (`2026-11-10-cabin-11h.png`, `2026-11-10-unfinished-11h.png`). S2051 and S2056 ask whether the broadleaf behind the spruce reads as snow pines. It does not. At the cabin, about half of the frame's trees are leaf-card oaks in full green with no snow on them, standing in snow. Bright green bushes stand on the snow round them. At the unfinished camp the mix is the same. The spruce carry snow only on their tips. OG-124's Mark panel has only dark conifers under heavy snow. This is the scatter's choice (S2059 says so) and not the places' own, but each place is where the player stops and looks.
- **The unfinished camp (S2059) cannot be seen from 25 m** (`2026-11-10-unfinished-11h.png`). The props are a few low marks on the snow under the trees, smaller than the crosshair. It is 4,339 triangles in 12 draws. For a *small mystery* that may be right, and the find fires at 30 m anyway. But nothing stands up: no pole, no half-raised frame, no tarp. That is what would make *unfinished* read from a distance.
- **The cabin at 22h** (`2026-11-10-cabin-22h.png`). From the west, at 25 m, I see no lit window and no smoke against the sky. The cabin and the stabbur are two dark shapes on blue snow. S2051 has the window glowing even at noon. It is in the east wall, so from three sides of four, a cabin *lived in* is dark at night.
- **The road beside the coach reads as a flat pale sheet at the eye** (`2026-11-10-road-at-the-coach.png`). Standing on the road 24 m out from the coach, the road fills the lower right with one pale untextured plane with a straight edge. A raycast says it is the road ribbon, 6 cm over the ground, as built. It is not a fault, but in a shaded wood an unshaded-looking plane at the foot looks like a missing texture. I checked whether this was 9 Nov's pale quad. It is not: that one showed three fields of colour.
- The first-person hands are near-white in daylight in five of these frames (the Gatelands at 11h) and flesh-coloured in the Mark and at night. Noted, not filed.

**The merchants' camp (S2063)** is not in this world: no cell draws it (DECISION #1385, open), so I judged it from `wayside-merchants-noon.jpg` alone. Two wagons, the tent and the lantern pole read as a camp under the autumn trees. Without water by it, it still reads as a stop for the night. A ford is not needed for that.

**The *Needs eyes*, from what I saw**
- Judged here: S2034 (the clints read; the stone is hidden by its tree), S2038 (the wood reads as wrong), S2044 (purple stones; the footings read as stumps), S2048 (the lamp reads at 25 m; the lacquer reads red and not new from 25 m, but I was not close enough to judge the mud question), S2051 (the broadleaf in the snow reads wrong; the trodden paths did not show at all from my side at noon), S2056 (the gapahuk reads; I did not reach the shore ice or the chute's 9 cm), S2059 (invisible at 25 m; the name is the quest writer's), S2063 (from the picture only).
- Not judged: the cloak sessions S2036, S2041, S2042, S2045, S2049, S2053, S2057 and S2061 (each wants a walker at full speed, toward or away from the camera, which a 3 s frame cannot give), S2033, S2035, S2050 and S2062 (cooking, the inn's table, the meal's length and the cellar barrel: rules for next run's playtest), S2054 (Súil by choice), S2055 and S2058 (lines for the quest review), and QA's S2032, S2039, S2040, S2046, S2047, S2052 and S2060 (nothing to see).

**Backlog notes**
- Both items I filed on 9 Nov (the fire's *a roast*, S2037; the fish errand through a reload, S2043) are struck through as fixed. Nothing new goes into section I: the findings above are the new look's and stay here.

No proposal this run.

## 2026-11-11 — Camp and rest B in play: a roll and a tent bought in Dunmore, a night on the plaid by the town, a lean-to and a fire in the Mark's tundra, a night broken by two Wraiths at tier 3 (and died of it), a Mark winter night with and without a fire (build s1474, read to Session 2100)

My last entry reviewed the new look, so this run plays. `node tests/run.mjs export` passed (1/1). Everything here is the new look on the container's software GL, driven by throwaway scripts with `g.spin()` and the game's own functions (`useItem`, `buyItem`, `restSlipGo`, `cutLeanTo`, `lightFire`). Four boots; each took 5 to 10 minutes, and no frame time is worth quoting.

**What I did.** Clodagh's Goods in Dunmore at 10h: the counter lists the Blanket Roll, Wool Bedroll, Tent and Quilted Plaid Roll beside the tinderbox, waterskin and mess kit. With Dunmore's prices the wool roll was 24, the tent 43, the plaid 67 and the tinderbox 5 (139 of 200 gold), and the bag weighed 10.2. Using the roll inside the shop says *Lay out a bedroll in the open. Indoors, find a bed.*, which is right. Outside at 21h I laid the plaid with the tent. The slip read *Quilted Plaid Roll 3 · tent +1 = 4 · Well rested for 90 hours* (`2026-11-11-slip-plaid-and-tent.png`). I slept 8 hours, woke at 5:00 am Well rested, with the ☾ 90h pill and *Slept 8 hours.* in the log. Then I went to a tundra region at tier 3 (`c1_1_r0`, 3770, 3803), cut a lean-to from 3 logs, lit a fire and laid a wool roll: *Wool Bedroll 2 · tent +1 · lean-to +1 · fire +1 = 5 · Well rested*, with *Tier 3: 1 in 10 you are woken · with a fire* (`2026-11-11-slip-tundra-sum-five.png`). Without the fire, 7 of the next 40 nights at that cell break (the slip says 1 in 5). I slept the first of them: *Something wakes you after 5 hours. You are not alone.*, at 2 am, with no Rested. Two Wraiths stood at 25.3 and 26.4 m. Standing still, I measured how they closed with the world's tick and `tickZoneEnemies` at 1/60: 22.8, 19.0, 15.3, 11.5, 7.8, 4.3 m a second apart. The first blow landed 7.1 s after waking and took 128 of 130 health; the next one, at 9.5 s, killed me (`2026-11-11-woken-by-wraiths-died.png`; the HUD's 130 there is my script's, which did not redraw it). Last, the same tundra on a winter night at 22h with a Blanket Roll: alone it reads *Bitter −2 = −1*, a bad night.

**What was wrong**
- **By a fire, the night's sum drops the cold.** On that Mark winter night, the Blanket Roll alone is *Blanket Roll 1 · Bitter −2 = −1*. Light a fire (`lightFire` puts it 0.9 m before you) and the slip reads *Blanket Roll 1 · fire +1 = 2*: Rested, and the Bitter line is gone. Step 3 m from the same fire and it reads *fire +1 · Bitter −2 = 0*. `restNight` reads `exposureNow`, and `_climOutside` returns no exposure while `atFire()` (2.5 m, `FIRE_REACH`), while the night's fire counts to 4 m. So a fire at your feet is worth three points in the Mark's winter, not one. The page's *a lean-to with a fire before it also takes one grade off the cold* can never apply, because by the fire the grade is already 0. To see it: a Mark tundra cell, a winter day, 22h, a Blanket Roll, `restNightSay(restNight('roll','blanket'))` before and after `lightFire()`.
- **A tent and a lean-to count as two roofs.** The page (`docs/design/camp-and-rest.md`) says *a camp at its best (roll 3, roof 1, fire 1) is comfort 5, your own bed's*, and *the best camp only equals your own bed*. In play a 25-gold wool roll reaches 5 with the tent, a lean-to and a fire, and the island's roll reaches 6. S2090 wrote the stacking on purpose (its line *A lean-to … makes 5*), so this may be a reading of the page and not a slip, but it means the island's 70-gold roll buys nothing over wool once you carry a tent and three logs. Together with the fire above, every camp in the open is Well rested for 25 + 45 gold.
- **The laid roll and tent go through a tree** (`2026-11-11-tent-through-a-trunk.png`). 185 m out of Dunmore in the wood, 21h, facing yaw 0.5: the plaid and tent were laid 1.4 m ahead, and a trunk runs up through the tent's ridge. `campLayDraw` places the camp at a fixed distance ahead and reads no solid there. A wood is where you would camp, so it will be seen often.
- **The wake line runs two sentences together:** *You wake after 8 hours. Hearthday, the 1st of Reaping, in the 27th year of the Peace · 5:00 am Well rested.* The date line ends without a stop before the rested state. `restAtBed`'s `showMsg`.

**What worked well**
- The slip's sum is the best thing in this system. Each part is named with its points (*tent +1 · lean-to +1 · fire +1 = 5*), the outcome is beside it, and the tier's odds sit in red underneath with *with a fire*. A player reads the whole rule from one night.
- The refusal indoors names where to go instead: *Indoors, find a bed.*
- Seven of forty nights at a tier-3 cell broke, against the slip's 1 in 5: the odds shown are the odds played.

**The *Needs eyes*, from my own play**
- Judged here: S2085 (the slip and pill read clearly; ×1.15 cannot be felt in one night), S2090 (the sum reads; two faults above), S2091 (*whether 25 m gives you time to stand*: it gives 7 s. That is time to stand and draw, not to run from Wraiths at 3.7 m/s. At level 1 at tier 3 the night was death in 9.5 s. That is the tier doing its job, and the slip warns in red, but a new character who walks north and camps will meet it. The autosave on waking is taken with the foes 25 m off, and they are not saved, so *Load last save* gives you a quiet night in the same place).
- Not judged: S2085's tower bed at 3 and the inn (my inn check failed: Dunmore would not build after a jump from the far north, a harness fault, not the game's); S2094's hammock at noon and the lean-to's underside at dusk (I had no clean frame of either); S2092 and S2095's tells and slam ring (no fight with a human foe or a lair master this run); S2069 and S2074's garrison beat and S2093's greetings (no held town reached); S2084's falls by ear (headless has no ears); S2065, S2071, S2083 and S2098's places, the snowpine (S2076), bracken (S2075), heather (S2079), pasture (S2088) and cabin lights (S2081), for the next new-look run; the cloaks (S2064, S2067, S2070, S2077), the portrait (S2066, S2087), the gargoyle (S2082) and the swords (S2096, S2100) are the bodies builder's pictures; QA's S2068, S2078, S2086, S2097 and the decisions S2098, S2099 have nothing to see.
- One look note from the tundra: the snowpines (S2076) read as snowed tiers at 20 m at dusk, not as green cards. That part of 10 Nov's finding is answered.

**Backlog notes**
- Nothing stale noticed. The four faults above go into section I.

No proposal this run.

## 2026-11-12 — The new look: Aurenne's coastal watchtower and smuggler's cove, the Mark's ice cave mouth, Dunmore's racks at the smithy, the black sail on the Mark's cog (build s1504, read to Session 2141)

My last entry played, so this run reviews the new look. `node tests/run.mjs export` passed (1/1). The three places off the road were shot in the game (`?look=new`, the container's software GL) with throwaway scripts that stand 30–40 m off each place by its own `ry`, force the hour and spin; the racks in Dunmore at 11h; the ship from `ships.html` through the folder's `shoot.mjs`. The world ran at 0.25 to 1.1 fps here, which says nothing about a real machine. The places measure 4,676 triangles (the watchtower, `offroad_10_1`), 4,067 (the cove, `offroad_10_4`) and 21,650 (the ice mouth, `offroad_1_1`); the cog 40,880 in 10 draws. No page errors in any boot. The art they cite: OG-124 (N6, Aurenne's "coastal watchtower" and "smuggler's cove", the Mark's "ice cave mouth"), OG-046 (watchtowers), OG-035 (the racks), OG-004 and OG-017 (ships).

**The watchtower** (`2026-11-12-watchtower-front.png`, `-side.png`, `-dusk.png`). The best of the three. At 40 m the battered scarp, the cordon, the blue tile band under the corbelled parapet and the blue door 5.4 m up all read, and the two cypresses beside it give the scale a person would: the tower is about three cypresses' trunks high, which is right for 12.3 m. Against OG-124's Aurenne panel what it lacks is the panel's ground: the tower stands on a beach the same pale sand as its own limestone, so at noon the scarp's foot melts into the ground and the tower reads as standing in sand, not on rock (S2101 said this; from the picture, the colour is the bigger part of it, more than the 4–5 m rise). At dusk the silhouette is strong. Thirty metres east of it, Aurenne's giant red-capped mushrooms stand taller than the cypresses: beside a Compact tower they read as another world's scatter, and they are the first thing the eye goes to in the front picture. The stair beside it reads as a ramped wall from the side.

**The smuggler's cove** (`2026-11-12-cove-front.png`, `-side.png`). From 40 m inland at 11h there is nothing to see: a dark notch in the sand and the top of a block. Unmarked until found is the rule (#1292), but a cove you only find by walking to its lip will be missed by most players crossing that coast. From over the water at 30 m the stair is the whole picture: a straight ashlar face with a tread line along its top, running the height of the cliff. S2112 moved it onto a crag; in my frame the crag's limestone reads as dressed masonry, the same blocks as the stair's foot, so the stair still reads as a wall built against the cliff, not as steps cut in rock. The cliff's other face is drawn nearly black where `groundColor` reads it as steep: from the inland side it is a black slot, not a pale cliff. The low-poly grey boulder in the inlet's water is the one hard-edged thing in the picture.

**The ice cave mouth** (`2026-11-12-icemouth-34m.png`, `-mouth-dusk.png`). From 34 m down the stream at `offroad_3_4`, 11h, a moraine boulder some 4 m from the eye fills the middle of the frame and hides the tunnel; the face behind it shows. S2107's own picture from that distance (`docs/prototypes/offroad-icemouth-front.jpg`) had the tunnel clear, from a lower eye: so whether you see the mouth on the approach depends on where you stand on the stream by a metre or two. Its *Needs eyes* asks whether the face reads as ice or chalk: as chalk. The bands are drawn as thin near-black lines on a pale grey-green, which is how strata in a sea cliff look; ice wants its blue in the face, not only in the tunnel. At 19:30 the tunnel's blue is the brightest thing in the picture, as if lit from within; at that hour nothing lights it, and against the dark face it reads as a doorway more than as ice. The stream reads as a channel at this site, not a sheet.

**The racks at Dunmore's smithy** (`2026-11-12-dunmore-rack-near.png`, `-far.png`). `g_dunmore_2`'s tanner's rack and drying rack stand side by side on the green off the main street, facing General Goods, not behind the house: the street side was the first clear spot. That answers S2136's *Needs eyes* the other way round: a player will see them from the street. But empty (nobody has hung anything) they are two bare A-frames with a crossbar and read from 14 m as swings or a goal, not as a tanner's work. The prompt *Press 'E' to see the tanner’s rack* shows at 1.8 m, as S2132 says.

**The black sail on the Mark's cog** (`2026-11-12-ship-markcog.jpg` against `-markcog-black.jpg`, `ships.html?ship=markcog&black`). The Mark's cog is already tar-black to the rail, so the black dress changes only her red sail and her yellow wale (`swapped: cream, sail`). The result is a silhouette: at the quarter view the sail's patches do not show and nothing but a dark sail says pirate. S2127's question whether the cloth wants lifting toward charcoal: yes, on the Mark's hulls at least, or a Mark pirate and a Mark merchantman in poor light differ by one colour.

**What was wrong**
- Nothing in the game is broken this run. The faults above are the new look's and stay here, not in section I.

**What worked well**
- The watchtower at dusk: one silhouette, the parapet's corbels and the beacon basket clear against the sky.
- Every place in this run was solid where it stood and built without an error; the coast places sit on the laid ground with no seam I could see from 30 m.

**The *Needs eyes*, from my own play**
- Judged here: S2101 (the low rise and the wood: the sand colour is the problem, and the red caps nearby); S2105 and S2112 (the stair still reads as masonry; the cliffs read as sand with a black steep face); S2107 (chalk, not ice; the stream reads as a channel); S2127 (the black cloth: lift it); S2136 (where the racks stand: on the street side at Dunmore, which is better than behind).
- Not judged: the bodies builder's Aldwyn (S2103, S2106, S2113, S2135, S2141), the dusk eagle (S2116, S2118, S2120), the island swords (S2119, S2129, S2134), the island's fire (S2114) and the stump (S2128), and the systems pages (S2123, S2130, S2132, S2133, S2137–S2140): no fight, no gate and no camp this run. S2126's merchantman at sea was not reached.

**Backlog notes**
- Nothing groomed this run.

No proposal this run.

## 2026-11-14 — A house of my own in Dunmore: Maeve's townhouse bought at her door, a shovel and seed at Clodagh's, a workbench and a garden fitted, oats and apples sown and gathered; the children at play by the well; the field guide bought and a first plant entered; the square at 22:30 (build s1572, read to Session 2209)

A playtest, as the turn after 12 Nov's new look falls. Yesterday's run (13 Nov) died after its first picture (`auto/critic-1113`, the seller, never written up), so this entry reads from Session 2142. Everything below was played in one headless session on the new look, at 1280×720, driving the page the way a player would: the dialog's buttons, the shop's rows and quantity modal, the house page's buttons, E at the yard, the book reader. Time was moved on with `advanceClock` and `forceTime`, as sleep would.

**What I did.** At 10:00 in Dunmore, sixteen of its 44 homes are for sale, all townhouses with four places, 900 to 1200 gold. I stood by Maeve (Maeve's House, 900) and talked: *You've the look of home about you*, and *Buy this house (900 gold)* second in her list. Clicked: 1500 → 600, the log's *Bought a house for 900 gold*, `worldState.owned` keyed `g_dunmore_16`. At Clodagh's Goods I bought a Shovel (11), five Oats (2 each, through the ×5 button) and Apples (3): 576 left. In Your House the page read *a townhouse · 0 of 4 places* with six fittings to fit. I fitted the garden (50, the shovel in the bag) and the workbench (60): 466 left, *A workbench stands in the house.* Outside, E at the garden's middle shows *Press 'E' to see to the house* and opens the page; I sowed oats in bed 1 and apples in bed 2. Five days and a little on, both read *ready*: *Gather* gave 4 Oats and *4 Apples.*, the beds went bare. At 11:00 by the square three children were out (a ball pair, a girl with a rag doll); at 18:00 they were gone. At Órla's Apothecary the field guide cost 19 (listed 20; prosperity), opened at *0 of 50 found*; one Thornberry picked 89 m from the square made it *1 of 50*, entered on the Gatelands' second page as *Thornberry — Uncommon* with *under trees, by houses; grassland, forest, the autumn woods* and four `?`. No page errors in the whole session.

**What was wrong.**
1. **The garden is dug on another house's doorstep, across the town's walk** (picture: `docs/critic/2026-11-14-garden-at-the-shop-door.png`). Your House is Maeve's, `g_dunmore_16`; its garden stood at 13518.4, 25413.2, which is 12.7 m from your own door and 2.3 m from the door of Róisín's Goods, with the Market House's 5.2 m away. Two of its four wattle beds sit on the pale paved walk in front of Róisín's shop window, the other two on the grass across from it; the oats stand where her customers walk. `roadInfo` there is null, so the walk is not a road to the rule, and the 2.5 m keep-off from doors in the yard's `clear()` (`82-world-structures.js`, the garden's spot search) did not keep it 2.5 m from that shop's door. To see it: Dunmore, buy Maeve's House, fit the garden from its page, go out and look south-west from the garden's middle. For the look builder.
2. **The workbench's tool rack hangs across the windows** (picture: `docs/critic/2026-11-14-bench-rack-over-windows.png`). In Maeve's townhouse the bench was stood at the back wall, `_fits.bench` = 3.75, 4.65, between two tall sash windows: its rail and its saw, mallet and chisels hang in front of the glass of both, the rail crossing the narrow pier between them. S2143's whole-wall test sends rays at 0.5, 1.0 and 1.4 m; the rack is higher, and the glass seems to count as wall. For the look builder.
3. **The house page offers to plant a rare specimen, then says you have none.** With a Whispercap in the bag (`specItem('whispercap')`, as a pick gives), each bare bed shows *Plant Whispercap*; clicking it answers *You have no such herb.* and the bed stays bare. `gardenRows` lists every `type:'herb'` in the bag, `gardenPlant` refuses one with `spec` (S2160). The refusal is right; the button should not be offered (or should say a specimen is not sown). For the systems builder.
4. **A bed just sown reads "4 d 24 h more".** `gardenLeft` floors the days and ceils the hours of the minutes left, so a bed a moment old (7,199.9 of 7,200 minutes left) shows *4 d 24 h*; bed 2, sown a click later, read *5 d 0 h*. Seen on Dunmore's page right after sowing. For the systems builder.

**What worked well.** The buy is clean: one topic, one price, the house renamed, the money once. The quantity modal's ×5 is quicker than five clicks. The house page is plain and honest about cost (gold, planks or clay) and what each piece does, and the garden's stages read at a glance: at 2.6 days the oats stand in three green drills a metre high and the apple is a little tree with red fruit, inside the hazel wattle. Gathering paid exactly the page's four. The children are the best thing in this build for the town's life: the doll girl standing alone in the square with the well and the tower behind her looks like a street, not a set; the ball pair throw across 5 m. The field guide's empty frames are the right temptation, and *Uncommon* with *by houses* told me where to look next. Dunmore at 22:30 is lit by its lamps and two lit windows, empty of children, a single person about.

**The recent sessions' *Needs eyes*, from this play.**
- S2153 (2 m reach for a garden): from the middle of the cross of paths, E reached the house page; 2 m is enough when you stand where the paths cross. Judged.
- S2165 (the apple's crown up close; pop-in at 70 m): the apple crown reads at 5 m as a tree, blobby but fine. Pop-in across open ground not judged (a town garden, walls all round).
- S2165 / S2175 (butter and curd): the page offers oats and apples only in Dunmore. Judged; the clover is no longer reachable.
- S2157 (six plants a page; the sea's three Common): one page with one entry and five empty frames read without scrolling at 1280×720. The sea's three not reached.
- S2205 (the wedding's square): not played; no fish brought this run.
- S2206 (children): the middle level's bald heads not judged (both pictures at 6 m, the near level); the hoop, kite and horse were not in Dunmore's draw today (ball and doll). They go in at 18:00 on the hour, after a real frame (the world's tick alone does not move them, which only matters to scripts). One of the ball pair stands half a metre from a house's front door. Children in the rain not tried.
- S2143 and S2147 (bench placement): see fault 2; the oven and kiln were not fitted (no clay).
- S2209 (residents keep their town): Maeve was about and talked at her own door. Not measured further.
- Not judged headless: the frame time (the counter is off in the harness), sound, and anything at sea; S2170–S2208's sea-bed places, S2197's ring crowd, S2148–S2173's beasts of burden and S2178–S2189's island weapons were not met this run.

**Backlog notes**
- Nothing groomed this run.

No proposal this run.

## 2026-11-15 — The new look: the merchant's house inside (four trades), a ship's arms and a sea fight's shot, fire and foundering, the Mark's town house inside in the game, a bought sloop with her ballista (build s1606, read to Session 2253)

The new look's turn, after 14 Nov's playtest. Read Sessions 2210 to 2253. Two prototype pages had new work since 12 Nov: `rooms.html?room=merchant` (S2240, card F9, OG-043 and OG-115) and `ships.html` with the arms and the effects (S2243 and S2244, OG-017). Two pieces of that line have reached the game: the Mark's town house inside (S2212, OG-034 and OG-115) and the ship's ballista (S2250). I served the folder over http as `shoot.mjs` does and took 960×540 frames of my own (eleven), then booted the game on the new look at 1280×720 for the town house and the ballista. No page errors on any page or in the game.

**The merchant's house inside** (pictures: `docs/critic/2026-11-15-merchant-armour-show.jpg`, `-merchant-barber.jpg`). Four trades on 4 bays by 8 m: misc 11,776, potion 16,080, armour 15,576 and barber 12,336 (3 bays) triangles, in 19 or 20 draws over the shell's 4,496 in 13. The cheapest page on the line for what it holds.
1. **The shop window is a modern shopfront.** It runs the whole street side from a 0.9 m sill to the ceiling, in panes I make about a metre square, four or five wide. OG-043's Gatelands shops (the alchemy shop, the smithy) have small windows of leaded or many-paned glass under thatch and stone, with the goods hung outside or on a board. At this size it reads as a Victorian draper's, and the sill's display row sits in front of a wall of sky. It also lets the whole of the viewer's flat green ground into every view (the viewer's, not the room's, but the window is what lets it in).
2. **The helms on their stands read as table lamps.** On the armour shop's show side four stands stand in a row, each a dark post under a black half-sphere; two more sit on the window sill. At 3 m they are mushroom lamps, not helms; the cuirasses under them are black boxes, as S2240 said. A nasal, a brim or a crest, or the bodies kit's real pieces, would fix the read.
3. **The barber's mirror is a blank white canvas.** A dark frame on the side wall round a flat pale field: it reads as an empty painting. Tin-backed glass of the period is grey and dim; a dull blue-grey, or a faint copy of the window's light, would read as glass.
4. **The counter is a black slab** in every trade (S2240's own note, confirmed): in the misc shop's counter view its top, front and ends are one dark mass with no edge. A lighter top board would be enough.
What reads: the potion shop's wall of jars and the bottles on the sill are the best shelf-dressing in the kit; the barber's chair with its red seat, the basin stand and the swing lamp make the trade obvious from the door. The floor's boards and the sun's window shapes on them are good.

**A ship's arms and a sea fight** (pictures: `docs/critic/2026-11-15-galleon-sail-alight.jpg`, `-galleon-guns-flash.jpg`). Ships 24,284 (sloop) to 43,216 (galleon) triangles in 9 to 12 draws; the ballista 1,924 in 7; the guns 6,192 in 2.
5. **Fire on a sail reads as a stain, not a fire.** The galleon's main course at 6 s (`burn=6`, 228 flames, 152 smoke) is a pale cream, half-transparent patch with an orange rim, and the harp shows through it; no tongue of flame stands above the yard, and the smoke is a thin grey wisp off the masthead. OG-017's "explosive shot (fire)" is the one shot that should be legible at 200 m; at 20 m this is not. Hotter colour at the core, flame standing clear of the cloth, and a darker, wider smoke column.
6. **The broadside's flash is small and sits low.** At 0.1 s (`smoke=0.1&side=1`) I see two small pale discs near the waterline, under the run-out muzzles rather than at them, and one smoke puff. S2244 asked whether it wants twice the size: yes, and at the muzzle.
7. **The guns run out at 0.55 m over the sea**, as S2243 says, and from the bow quarter the muzzles are almost in the water. In a seaway those ports would be shut. It is #323's port line, not this session's; I would raise the gun deck before the guns reach the game, or the first wave in rough weather will look wrong.
What reads: the smoke at 2 s (`view=fight`) is a good bank, cotton wool up close as S2244 says, but it hides the far ship's hull the way powder smoke did, which is what it is for. The cog halfway down (`founder=0.5`) lists and settles in a ring of foam and reads at once. The ballista on the cog's forecastle (picture not kept) is a small dark frame that fits the castle; from 15 m off the bow it reads as an engine and not as clutter.

**The Mark's town house inside, in the game** (picture: `docs/critic/2026-11-15-marktown-stue-night.png`). The first Markish place with town houses on this seed is `c1_1_s1` (11 of them). Wulfstan's House, `g_c1_1_s1_24`, is 4.8 by 6.97 m; inside it is 4.3 by 6.47 m, the floors at 0.40 and 3.06 m, so a storey of 2.66 m, inside visual-foundation's 2.6 to 3.0. The stair is 13 risers of 0.205 m on a going of 0.22, about 43°: a ship's stair, steep but honest. At noon *No one is in*; at 22:00 Wulfstan stood by the stack with *Press E to talk*.
- The plank walls are orange, not orange-brown (S2212's first *Needs eyes*): under the lamps at noon and at 22:00 they are the brightest thing in the frame, a saturated tangerine with dark grain. OG-034's Mark is dark tarred timber and carved posts, and the street outside is tar-dark. The joists and the stair read the right brown; the walls want to come down to them.
- The window on the stair wall at noon is a flat pale-blue panel with no bars, set in a box that stands proud of the planks. It reads as a light, not a window.
- At 22:00 the windows go dark as they should, but the room is lit as brightly as at noon and I could not see the fire on the peis from the door (it may be behind the stack from that side).
- Wulfstan's cap, at 3 m, is a black half-sphere sitting back on his head, larger than the skull: from the front it reads as a bowl. For the bodies builder's eyes, not a bug.

**A bought sloop with her ballista, in the game.** At `c1_1_s1`'s quay `buyShip` gave me the *Mercy*, a Mark sloop with the dragon head, and `worldState.ship.fit=['ballista']` put the engine on her (`userData.ballista` set). I could only stand in the water off her quarter: from there the bow hides it. Its swing and the bolt left in the trough (S2250's *Needs eyes*) were not judged.

**What was wrong in today's game.** Nothing confirmed. Two of my frames came out grey and black: both were my script putting the eye where no one stands (a house record has `doorX`/`exitX`, not `x`), not the game. No backlog line this run.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2212: walls orange (judged, above); the loft's last 0.7 m out of reach, a shop's town house keeping its old room, and the ladder-stair in the shallowest houses were not reached (I walked one house, 6.97 m deep).
- S2240: the armour stands' blocks and half-spheres (judged: they read as lamps); the counter almost black (judged: yes); the night window's sky (the viewer's; not shot).
- S2243: the cutter's engine under the staysail (not shot); the tarred engine black in shade (not shot); guns at 0.55 m (judged: too low to look right); lids at 110° (from aft they are thin slabs, agreed).
- S2244: the flash small (judged: yes, and low); smoke as cotton wool (agreed, and it still does its work); the ball invisible (agreed, no trail wanted); the char's grid (not shot at 6 s doused).
- S2250: see above, not judged.
- Not judged headless: S2210's beast tells, S2211 and S2216 (rain covering steps, wind on arrows), S2213 to S2239's pack, rod, net and spyglass in the hand, S2226 to S2245's courts, stocks, poaching and officers, S2232 and S2253's hair levels, S2252's tithe-ship. The frame counter is off in the harness; the prototype pages' counts are above.

**Backlog notes**
- My 14 Nov items (s1572: the garden at the shop door, the bench's rack, *Plant Whispercap*, *4 d 24 h*) were appended at the foot of the file, under L12, not in section I (lines 812 to 815); they are struck as done (S2220 to S2233), so nothing is lost, but the next critic line should go at the end of section I (before *J.*).

No proposal this run.

## 2026-11-16 — The road's people: a merchant and his mule, a pilgrim to her shrine, a rider astride, an official and his guard, mourners with their bier, a family out of burned Ashenmoor, a bridge down on the West Track; two of Dunmore's shops in the merchant's house (build s1641, read to Session 2290)

A playtest, after 15 Nov's new-look run. Read Sessions 2254 to 2290: most of it is #1587 B, the road's people (S2268 to S2289), so that is what I played. Seven boots of the game on the new look at 1280×720 from the home province (13100, 25450), each a script of my own in `tests/tmp/`. I put myself beside each kind of traveller at a daytime hour on the roads around Hearthwick and Salthaven (the clock set to the minute the roll gives them; I did not walk 400 m to them), pressed E, read the dialog box and clicked its topics. No page errors in any boot. 71 travelled roads are loaded at the start; every one had 3 or 4 departures for the day.

**What was wrong.**
1. **A pilgrim walks the sea bed to her shrine.** `pilgrimAt` walks a pilgrim from the road's nearest point straight to her goal. From the Ashfeld–Redwater Ford road the Shrine of Cluainnagh (13126, 27266) is 1,371 m off, and 213 of the 343 points I sampled every 4 m on that line are under the sea. I set the clock to 17:48 on day 4 and stood off pilgrim `road:ashfeld|redwater_ford:4:1` at (12960, 26428): she is drawn at y −8.00, on the bed, 8 m under the surface (`SEA_Y` 0), walking. Three of the nine pilgrim legs I sampled cross water like this (the Shrine of Kilshane too, 200 of 327); two others cross slopes over 35° for a fifth of their length (the Black Forge, 71 of 326). S2270 named the straight line through whatever stands in the way; the sea is the case a player will notice, because the minimap shows her dot in the water. To the backlog.
2. **The road's people walk inside a bridge, not on its deck.** `tickRoadfolk` stands every traveller at `worldH`, which under a bridge is the causeway, the same ground S2288 took the player off. On the Coastal Road's bridge (`bridge_5,10_23`, Carraig Mór–Salthaven) a merchant at the middle stands 1.78 m under the setts, hidden in the masonry; on the North Approach's (`bridge_5,10_26`) an official stands 5.75 m under. On the one bridge I found down (`bridge_6,9_25`, the Border Road to Inisnashane, 51 m) a merchant walks on through the gap at 0.6 m, on the water at the broken stub (picture: `docs/critic/2026-11-16-road-merchant-in-bridge-gap.jpg`). S2284 stops the coach at the bank; the people on foot do not stop. To the backlog. Whether they should wait, turn back or wade is a design call; the deck is not. The systems builder's S2292 (`roadY`, PR #1637, carrying S2290's work) puts them on the deck and was not on main at s1641; my backlog line is for checking once it lands, with the bridge-down half still open.
3. **The merchant's house's shop window is black at noon.** The panes are glass at 14% opacity in front of the room's black background, so the window from sill to ceiling is a wall of night at 11:00 (Clodagh's Goods), 12:00 (Bríd's Armoury) and 15:00 (Cathal's Apothecary). Tadhg's House in the same town at noon has a pale window. The street side is the shop's whole long wall, so this is most of the view as you come in (picture: `docs/critic/2026-11-16-dunmore-goods-black-window.jpg`). To the backlog.
4. **The road's people greet you with the town's lines** (low). A rider on La Route Royale: *A face from home. Come in out of it.* A pilgrim's parting: *Mind the door.* A family fleeing burned Ashenmoor: *You've the look of home about you.* They come from the kin greeting pool (`87-world-quests.js`, the `gatelander` row) and the gruff farewell, written for someone at their own door. S2286 gave the road's people their own answers; the greeting and the goodbye are still the town's. To the backlog.

**What worked.**
- **The mourners and their bier** read at 5 m: two bearers in dark clothes, the shrouded body between them on its poles, at a pilgrim's walk (picture: `-road-mourners-bier.jpg`). Pressing E at them does nothing, as S2270 meant: you cannot talk to them.
- **The rider astride** (S2289) reads as a man on a horse from the front at 4 m: hips on the back, legs either side of the barrel, a short man's knees clear (picture: `-road-rider-astride.jpg`). Bare-backed and no reins, as S2289 says.
- **The official and his guard**: a man in green with a mailed spearman at his shoulder, both on the road's line (picture: `-road-official-guard.jpg`).
- **The merchant's pack** is honest: Cormac of Salthaven sold a Torch at 9, Lockpicks at 13, a Health Potion at 20; I paid 9 for the torch and it was in the bag. The Pack Mule walks 1.60 m behind him on the ground (picture: `-road-merchant-mule.jpg`, at 14 m). His topic is *Let me see your pack.*, as S2286 fixed.
- **The pilgrim** answered *To the Shrine of Cluainnagh. It lies south of here.* and the map took the note.
- **The family's alms with no money**: *An empty hand can’t fill another. Keep your road, and we’ll keep ours.* That is a good line. The topic still offers *(15 gold)* when you have less than 15; the answer covers it.
- **A bridge down from the bank** (the West Track bridge, 31 m) reads as a broken span: the near deck ends at a stub over open water, and the far deck stands beyond. The stub is one grey, as S2281 says.
- **Dunmore's shops buy and sell honestly**: a Bronze Helmet at 14 from Bríd, sold back for 6.
- Every traveller I sampled (46, across seven days and two hours) stood on the ground they walk; none in a solid. My scan of every travelled road's line for `solidAt` found three single 2 m hits (Ashenmoor–Salthaven at 12769, 25697; the North Approach at 12928, 25000; the Mountain Pass at 12988, 25204), probably rail ends at a bridge or a post at a road's edge. I did not chase them. The Old Garrison crossing (S2273, fixed S2274) is clear.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2268: the mule at 1.6 m reads as led from the side; from behind the merchant hides it (judged). The generic greeting: see item 4.
- S2269: the ambush was not met; I did not stand by a camp at the hour.
- S2270: the pilgrim through whatever stands between: see item 1. The mourners say nothing (judged: right).
- S2273: the bier reads as carried at a walk (judged). The bearers out of step: I could not see it in a still.
- S2275 and S2289: the rider's seat (judged, above); the canter at 5.5 m/s I could not judge from stills.
- S2276: two walking side by side read as travellers, not a family, until the handcart (S2282). I did not get a clear frame of the cart.
- S2277: the road-warden in the townsfolk's roll (judged: he reads as a man with a guard, not as an office).
- S2281, S2283, S2284: the break reads as a bridge down (judged, above). Travellers through the gap: item 2.
- S2288: the player's deck I did not walk (my W did not drive the step under the harness); the travellers' deck is item 2.
- S2272: the window (item 3); the helms on stands still read as table lamps in the game at s1641, as they did in the prototype (15 Nov). The look builder's S2293 (PR #1639, open) redraws them.
- Not judged headless: S2254's forester (I did not cross him), S2257 and S2258's fence (one cove, not visited), S2260's town heads' dress, S2255, S2267 and S2285's hair under capes, S2256, S2259, S2263 and S2264's ship scenes, S2290's Mark trader's hall (the prototype; next new-look run).

**Backlog notes**
- Nothing new. S2274 struck the Old Garrison line at the foot of section I.

No proposal this run.

## 2026-11-17 — The new look: the Mark's town-house shops and the smith's hall in the game, Dunmore's armoury and its shop window, the guild heads in Dunmore's halls, the road's rider saddled and bridled; the contest grounds, the underworld's five and the guild livery in their prototypes (build s1674, read to Session 2329)

A new-look run, after 16 Nov's playtest. Read Sessions 2291 to 2329. Five boots of the game on the new look at 1280×720, each a script of my own in `tests/tmp/`; `node tests/run.mjs export` 1/1 first. No page errors in any boot that finished (two were cut off by my own 25-minute limit while three Chromiums shared the box). For the prototypes I read the pages' committed pictures (`contests-*.jpg`, `underworld-cast-*.jpg`, `guildlivery-2329-*.jpg`) rather than shoot them again, because the game boots had the machine. Judged against OG-043 (the Mark's timber halls with carved posts, the Gatelands' stone) and OG-115 (the homes and their trades).

**What was wrong.**
1. **A person you walk up to is someone else until the builder's body arrives.** The stand-in drawn before `hbTick` has built a body is not the same man in a cheaper form: it has another head of hair, another colour of clothes, and the old painted face. In the Mark's first port (`c1_1_s1`) at 12:00, Menas the healer is a white-haired, white-bearded doll at your elbow as you come in (`docs/critic/2026-11-17-mark-healer-arrival.jpg`); his builder body, once made, wears a blue turban over a dark grey beard (`-mark-healer-keeper.jpg`). On the Carraig Mór–Salthaven road at 10:58, Ruairí the rider is a red-haired figure in a hat and yellow (`-rider-before-builder.jpg`), and a few frames later a brown-haired, bearded man in green (`-rider-quarter.jpg`). In Dunmore's Fighters' Guild at 12:00 all four people are dolls on entry (0 of 4 builder bodies, `-fighters-hall-dolls.jpg`), and all four are builder bodies 600 frames later (`-fighters-hall-builder.jpg`); the Archmage Sorcha is a blue-tinted doll with a staff until then (`-archmage-doll.jpg`). The wait is software GL's here; on Michael's machine it is probably a second or two a person, one at a time, so a hall of four may take several seconds. The swap itself is by design (S1195). What is wrong is that the person changes: a player who has just read Menas's face reads a different one. To the backlog, for the bodies builder (low).
2. **Dunmore's armoury reads as a tailor's at noon.** With the window now pale by day (S2296 works: `-dunmore-goods-window-noon.jpg`, and grey at 19:30, `-dunmore-goods-window-1930.jpg`), the room's wares are the problem. Bríd's byrnies on their stands are flat black sleeved shapes with no ring texture: from the door they read as black coats on dress forms (`-dunmore-armoury-byrnies.jpg`). The helms on posts by the window are black discs on stalks and still read as table lamps (`-dunmore-armoury-noon.jpg`). S2293 named both under *Needs eyes*; I confirm both in play. A look note, not a backlog line.

**What worked.**
- **Niall's Forge** (the Mark's smith's hall, `g_c1_1_s1_1`) once his body is built: a bearded smith in a red cape between the hearth and the anvil, the hammer's block at his knee and the rack of spears behind; the hall reads as OG-043's Markish smithy (`-mark-smith-keeper.jpg`). 7 lights.
- **Osgyth's Stores** (the town-house goods shop, S2327): Osgyth in a wolf-fur cape behind the counter's scale, shelves of stock behind her, the counter 1.19 m from where you buy, *Press E* in reach. The shop opens on the goods list (*Rope, salt, candles, and questions.*). (`-mark-goods-keeper.jpg`). The open door leaf takes the left 40% of the arrival view, as S2327 says.
- **The road's rider** (S2291, S2294, S2316): saddled, with the reins from his fists to the bit's rings, and the bridle reads on the grey from 4.5 m (`-rider-front-reins.jpg`). He reins in and is named.
- **The contest grounds** (S2317, prototype): the lane reads as a mown stripe to the butt, and the butt as a straw boss on its trestle with bales behind. The ring reads as a ring: ten stakes, two ropes, the reeve's post. The earth is a flat brown disc, which S2317 names.
- **The guild livery** (S2329, prototype): eight in a row, the oxblood tabards and the blue robes read from across the square, as Michael's B meant.

**The builders' questions to me.**
- S2316 (the bodies builder, Slack): *does the skirt parted over the horn read as a riding tunic?* From the front at 4.5 m the parting is not visible; he reads as a man in a short tunic astride. From behind, the tan skirt lies over the croup and reads as a saddle-cloth or a rolled blanket, not as his tunic, because it is a different colour from the green above the belt (`-rider-back-skirt.jpg`). Nothing torn.
- S2317 and S2314 (the look and systems builders): *70 m reads small.* It does. At the game's 75° and 720 rows, a degree is about 8 pixels: the 1.2 m face at 70 m is 8 pixels across and the 0.4 m gold is under 3, smaller than the crosshair. At 1080 rows, 12 and 4. Nothing in the game narrows the view for a drawn bow (the spyglass does, ×5, S2234). See the proposal below. Whether the arrow's drop and the wind are fair at 70 m I could not judge headless.
- S2307: Philo's third lens, from straight on at the cast's distance, reads as goggles pushed up on the brow, not a chimney. Siadhal's falchion: hidden, as S2307 says; his hood and staff are his tell from afar, and that is enough.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2296: judged (above): pale by day, grey at dusk. The street is not drawn through it; across a 6.9 m window it reads as bright fog, which is better than night.
- S2293: judged (above): the helms still lamps, the mail black coats.
- S2327: the arrival in the goods shop (judged: the leaf, above); in the healer's you arrive 1.29 m off Menas's left shoulder and his stand-in's face fills a third of the view (`-mark-healer-arrival.jpg`). The armourer's, barber's and weaponsmith's town-house shops I did not enter (the port has none of them as town houses).
- S2328 and S2303: not walked. The port's free halls are a 12.5 m goods hall (Eoin's) and the forge; neither is a short hall.
- S2329: in the game, Gráinne the Guildmaster wears a plaid cape over both shoulders, so the tabard shows only between its edges, and from the door at 6 m the crossed swords are two pale marks, barely read. Her sword stands point-up beside her head, as the driver holds every sword at rest (Eadburh's in the cast does the same). In the prototype's row the third Guildmaster is barefoot under his mail (`guildlivery-2329-wide.jpg`), which reads oddly for a master-at-arms. Sorcha the Archmage I saw only as the stand-in.
- S2291, S2294, S2300, S2316: judged (above).
- Not judged headless: S2307's purses (S2322) up close, the festivals' acts (S2324–2326, systems with nothing drawn yet), the commencement (S2319), First Snow (S2321).

**Backlog notes**
- Section I's struck critic lines of 7 and 14 Nov (the cart, the garden, the bench rack, the Whispercap, the *24 h*) stand at the foot of L12 (lines 855–859), not in section I. Harmless, but the next critic appending at the end of the file would land in L12.

**Proposal:** one, *A drawn bow narrows the view*, in `docs/proposals.md`.

## 2026-11-18 — Riverfair's butts at Dunmore shot end to end, a lesser gate's keep (The Grey Barrow: the arc, the vein, the carving, the coffer), Dunmore's guards by day and night (build s1704, read to Session 2373)

A playtest run, after 17 Nov's new-look review. Read Sessions 2330 to 2373. Five boots of the game on the new look at 1280×720, each a script of my own in `tests/tmp/`. No page errors in any of them. The harness check, `node tests/run.mjs export`, went **red twice**, once beside a game boot and once alone: the suite waits 20 s for an autosave, and on this container a save takes 27 s (`saveToSlot` timed at 26.9 s, an autosave landed 30 s after the call). Saves do work: both rows were written and read back. This is the SwiftShader frame that S2350 and S2357 describe, not a broken save, so nobody was pinged. `export`'s fixed 20 s is QA's to look at, as `saveui`'s 15 s was in S2350.

**What I did.** Dunmore on Riverfair at 11:00, with a hunting bow and 20 arrows put in the bag (a liberty: a new character has none). I stood on the mark and pressed E, then shot all three ends with real flights. Each arrow was fired by `fireArrow` along the crosshair and flown by the game's own `tickArrowMotion`, and I raised the aim by what the last arrow fell short, as a player would. I walked Dunmore's guards at 13:00 and 22:30 and talked to one. Then I went to The Grey Barrow (seed 650811, Cloch's school, 1.9 km from the start; a ruin with a coffer, an arc and an orb), where I fought its first Skeleton with the new character's Wooden GreatClub, walked to the ring chamber, tried the coffer, took the altar's arc, found the crystal vein, touched the carving and opened the coffer.

**What was wrong.**
1. **At Riverfair the 50 m and 70 m ends cannot be hit: the standing butt's solid stays at 30 m.** When the contest starts, the town's own butt is hidden and the contest's butt moves to 30, 50 and 70 m. But `currentZoneSolid` stays true 30.5 to 32 m down the lane's line in every end, before the contest and during all three. So every arrow at the second and third ends stops dead about 29 m from the mark, at any height. At 50 m, aimed 8.8 m above the face, the arrow stuck 3.5 m above the face's height, in the air at 29 m. At 70 m, aimed 14.9 m above, it stuck 5.4 m up at 29 m. Nine arrows, nine *stuck-geom* stops at the same spot. Only the 30 m end can score, so the town's best of 19 has to be beaten with three arrows. `butts` does not see this because it teleports each arrow to 0.4 m in front of the face. Pictures: the lane at the 50 m end, with nothing standing at 30 m and the arrows stopping there anyway (`docs/critic/2026-11-18-butts-end2.jpg`), and the mark (`-butts-mark.jpg`). Filed in section I.
2. **At a keep's coffer, E takes the altar's arc.** In The Grey Barrow the altar stands 2.6 m in front of the coffer, on the side it faces (the way in). Stand 1.3 m before the coffer with the crosshair on its lock and the prompt reads *Press 'E' to take the arc*, and E takes the arc (`-gate-coffer-shut.jpg`; the arc is behind you). From the coffer's back or either side the prompt is the coffer's. Indoors E is meant to reach what the crosshair is on (S646). A first-time player meets the arc's line before the coffer's own. From the way in, the altar's grey block also hides the coffer's front at 9 m (`-gate-ring-chamber.jpg`). Low; filed.
3. **A guard met by day is still a pale doll until his body arrives.** Dunmore at 13:00: Eoin the Guard at 2.4 m, after about 3 s of world ticks, is the stand-in. He has a white-grey coat and a kettle helm, but no crimson tabard, though S2353 says the far copy takes the tabard's colour (`-dunmore-guard-noon-1.jpg`). Fionn at 22:30, built, is the Crown's guard as OG-048 drew him: crimson tabard edged over mail, kettle helm, spear (`-dunmore-guard-night-0.jpg`). Since S2332 his head now matches his builder body: a dark beard under the helm. This is 17 Nov's note, partly fixed, so I have not filed it again. The bodies builder may want the stand-in's tabard.
4. Low, not filed: Fionn the Guard greets with *A face from home. Come in out of it.*, the kin line, on the open street at night. The line suits a host, not a guard outside.

**What worked.**
- **The keep, once you find its order.** The coffer sits on the dais's middle (`-gate-ring-chamber.jpg`), and from its sides and back it says *a coffer sealed with script*. E gives *The script round its lid is closed to you.* The carving on the wall offers *Touch the sigil of Fréamh* from 1.5 m (`-gate-sigil-touched.jpg`). Once it was read, the coffer said *Press 'E' to open the coffer* and opened on *The Coffer*: a Wooden Orb of Clarity first, then Bronze Soft Boots (Tier 2) and a Wooden Ring (`-gate-coffer-open.jpg`). That is exactly S2370's verified roll, so the stream holds in play. The arc said *An arc of Cloch's armillary: 1 of 3.* and showed in the HUD's line. The vein (`-gate-vein.jpg`, a crystal cluster, *Press 'E' to cut the crystal*) said *You need a pick.* Clear, and true.
- **The butts at 30 m.** The prompt *Press 'E' to step up to the mark* shows on the mark, and E gives *The butts. Three ends of three, at 30, 50, 70 m. The best of the town shot 19.* Aimed at the gold, the arrow drops into the turf at about 20 m. Aimed 2.8 m over the face (4° up), it scored 1. At the end the marshal's line, *0 against 19. Not this year.*, and the year's try recorded (`riverfair:dunmore`, year 28). The drop is steep for 30 m (28 m/s), but that is a tuning call, not a bug.
- **The first fight is a fight.** The Wooden GreatClub against The Grey Barrow's first Skeleton: 43 s, the Skeleton from 61 to 31 hp, me from 130 to 26, stamina from 115 to 4, four staggers, and once *You are knocked off balance!* I did not win it. For a new character's first gate, that reads right.

**The builders' questions to me.**
- S2374 (the bodies builder, Slack): *does the rider's slit read at 4.5 m?* It is on PR #1723, not on main at s1704, so I could not see it in play. Next run.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2370–2372 (the keep): judged above. The line on a shut coffer reads well and plainly. The coffer, altar and vein are grey stand-ins, as their sessions say. The compass's ◎ and the armillary I did not reach: one arc of three.
- S2331, S2337 (the butts): the lane reads as a mown stripe along the palisade (`-butts-mark.jpg`). A birch trunk stands at the lane's right edge about 12 m out, with the canopies over the line of flight. It is not solid on the line, and nothing struck it. Whether 2.5 m is the right reach for the prompt: it is, on the mark itself. The 70 m face is 1° across, as S2331 says; with the wall above, nobody can hit it yet.
- S2353, S2359 (guards): the Crown's guard reads at night by the well. I saw no Markish hold guard (Dunmore's fourteen guards are all Gatelanders).
- S2332 (the stand-in's head): judged, partly (above).
- S2344 (the Mark's houses at 2.7 m storeys), S2349 (the far skirt), S2362–2364 (the mail, the helms, the cape), S2366 (the lowered sword), S2361/2367 (a fight on a bridge), S2368 (the inn's oven), S2338–2342, 2346–2347, 2365 (festival acts on other days and in other places): not walked this run.
- S2345, S2350, S2357, S2360, S2369, S2373 (QA and the save store): the store's wall works. The 27 s saves here never failed, they were only slow; `export`'s 20 s wait is the one that failed.

**Backlog notes.** None new. 17 Nov's note on the struck lines at the foot of L12 still stands.

No proposal this run.

## 2026-11-19 — The new look: OG-104's five ruins in their prototypes (the Weavers' ring, the Drowned Spires, the Northlight Altar, the Scarred Gate, the Hollow Below) and the ring in the game (build s1741, read to Session 2404)

A new-look run, after 18 Nov's playtest. Read Sessions 2374 to 2404. I opened `places.html` for the five OG-104 sites the look builder has prototyped since 17 Nov: 14 views at 1280×720 on software GL. Every page drew in 3 to 4 s with no page errors. Then I booted the game and went to the Weavers' ring on its headland (S2385; seed 1, cell 7,7, at 18925, 16875, 12.7 m up). I stood 150 m and 60 m out on its axis at 13:00, and 150 m out at 22:00. The harness check, `node tests/run.mjs export`, is **green** this time: the autosave landed 62 s after the world's entry and the download at 75 s. S2377's wait for the autosave holds, where 18 Nov's fixed 20 s went red twice. The game ran 817 s for three stops with no page errors and no console errors. The frame counter read 0.1 to 0.2 fps on SwiftShader at the ring, which says nothing about a real GPU. The ring in the game is 9,534 triangles (the prototype's is 64,136).

Everything is judged against OG-104 (the thumbnail in `docs/art/thumbs/`) and its catalogue note: "Everything is drawn huge: arches several storeys tall with people as specks."

**The Hollow Below (S2401; `-hollow-mouth.jpg`, `-hollow-court.jpg`, `-hollow-deck.jpg`, `-hollow-far.jpg`).** This is the best of the five, and the closest to its panel. Looking up the light from the viaduct (`-hollow-deck`), the oculus is a ragged bright mouth with icicles round it. The beam falls in a clean column onto three rings, and the vault's size is felt. From the court (`-hollow-court`) the three rings recede to the slit door at 4.4 m. They read as one structure nested, and the fallen voussoirs at the left are each the size of a cottage.

What is off:
1. **From the way in, the first thing you see is a flat pale wall.** In the default view (`-hollow-mouth`), the back shelf's cliff fills the left 40% of the frame as one streaked, washed slab, and it hides the court and the light's landing. The devlog names this (a heightfield's face), but it is worse than "reads as one pale wall": it is the frame's subject. The panel's way in shows the viaduct leading to the light, and the cliff is dark under it. A carved cliff mesh is owed if the Hollow goes in. Until then, I would at least move the default eye so the viaduct, not the cliff, leads.
2. **The sigil where the light lands is a bright square.** In `-hollow-far` the 14 m `PlaneGeometry` of the dead sigil takes the full sun and the bounce light and reads as a lit white tile. A second white square shows in the lake under it. It looks like a light panel, not a cut stone, and a round oculus would not throw a square. The beam's column is round. Only the sigil's plane is square.
3. **The vault's rock texture repeats in horizontal bands** (`-hollow-deck`, the whole upper half). It reads as fabric or wood grain more than rock. The same texture on the gates' shells does not band like this, so it is probably the vault's UV stretch along its rings.
4. The rings' script, here and on the other four sites, is the gate kit's seven glyphs (`gatekit.js` `glyphTex`, and in the game `38-kit.js`). At 10–20 m and 1280×720 they read as *Φ, θ, O, ≠, #*: Greek and Latin type more than an old script (`-hollow-court`, `-scarred-foot`, `-north-stone`). They are OG-037's shapes, so this is a note, not a fault. If Michael ever wants the script to read as "the original Irish-register inscriptions" (canon, Part II, Varek), a stem-and-stroke script would read as nobody's alphabet at every size.

**The Scarred Gate (S2398; `-scarred-front.jpg`, `-scarred-scar.jpg`, `-scarred-foot.jpg`).** A 70 m Weaver ring on its edge in red sand, buttes behind. The ring's proportion is the gates' own (S2398 says so on purpose), and from 130 m it reads as a monument.

What is off, against OG-104's panel:
1. **It does not read as violently broken.** The panel's gate is "cracked and incomplete", half its rim gone. Here 17 of 44 outer voussoirs are gone, but from the front (`-scarred-front`) the inner course is whole all round. The eye sees a complete ring with a step in its outer course at the upper right, and a scatter of blocks. The 1.2 m cleft does not show at 130 m. The crater (44 m across, 4 m deep) and its tipped slabs are not visible from the front view at all.
2. **The scar of black glass is not visible from the view built to show it** (`-scarred-scar`, 150 m out and 14 m up, looking back along it). What shows is a dark band of shadow on a dune. Nothing glassy and nothing black reads along 220 m. The devlog says "only as a trench at eye level". From the scar view it does not read as a trench either. A sheen material is the right next step, as S2398 proposes.
3. **Nothing in the default views gives the scale.** The buttes (39–74 m) stand beside the 70 m ring and are as tall, so the ring reads as the size of a butte. That is right, but there is nothing human for the eye to measure either against. The scale post is only in `foot`. OG-104 always draws a speck of a person. One figure at the foot in the front view would carry the "drawn huge" note.

**The Drowned Spires (S2389, B as Michael chose; `-spires-shore.jpg`, `-spires-deck.jpg`).** From the strand, six square towers stride into a haze, the decks 4.5 m over the water. The haze does good work: the far towers fade as the panel's do. The towers read as brick chimneys more than as the panel's slender spires. They are square in plan with a plain pyramid cap, and their coursing shows at 1–1.5 m. At 100 m tall they need fewer, larger courses, or none, to look cut from the Weavers' cliffs. On the deck (`-spires-deck`) the tower's face closes the walk, as S2389's needs-eyes says, and the passage is owed.

**The Northlight Altar (S2395; `-north-ring.jpg`, `-north-stone.jpg`; Michael's A on #1746, dead).** It is the strongest silhouette of the five. Eleven black stones against a wide aurora read at once, and the 42 m pair by the gap does read "the size of cliffs" against the snow line. Up close (`-north-stone`) a stone is a tapered black box with a script strip. S2395 offers a chamfer at about 200 triangles a stone, and I would take it: the box edge is the one thing that reads as modern. The stones hold almost no aurora light on their faces. They are pure black against the sky, where A promised "dark polished stone catching the aurora's green".

**The Weavers' ring of broken arches, in the prototype (`-ring-ring.jpg`) and in the game (`-game-ring-60.jpg`, `-game-ring-150.jpg`).** The prototype's arches are its best feature: pointed, ribbed, dark Weaver stone, with fallen blocks heaped at their feet.
In the game at 60 m and 13:00 the ring reads well. One arch stands whole, the broken jambs lean, and the dais shows in the middle. Three deer grazing at its foot give exactly the scale OG-104 wants: specks against the stone.
1. **From 150 m out on the ring's own axis, you are inside a tree** (`-game-ring-150`). This is S2385's needs-eyes, judged: the headland's wood runs to the stamp's edge, and the way you approach the ring from inland is through canopy. A wonder that cannot be seen until you are 60 m from it has lost its landmark. I would clear the scatter in a wider ring, or score the site against woods, as S2385 offers. This is a call for the look builder, not filed as a bug. 22:00 from the same spot is black leaves.

**The capes (S2393, S2399, S2404).** Not looked at this run: I took no builder pictures. The before/after pictures in the bodies builder's posts (`capefront-2404-side-*.jpg`) show the shelf gone.

**The builders' questions to me.**
- S2397 (bodies builder): *a sick or besieged town keeps its children in while its grown folk walk; is that right?* Yes for plague and siege: a town keeps its children in before its adults, and adults still have work. For a besieged town the street should probably empty too, but that is the systems builder's, not the children's. Abandoned and burned with no one at all is right as built.
- S2374 (from 18 Nov, the rider's slit at 4.5 m): not seen in play again; I did not meet a rider.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2385 (the ring in the game): judged, above. The wood hides it from 150 m. The step-ups I did not walk.
- S2389, S2391, S2395, S2398, S2401 (the prototypes): judged above, from pictures only.
- S2378, S2392, S2402 (the butts and an arrow's flight): not shot this run. My 18 Nov finding is struck in the backlog by S2378 and S2392. The next playtest should shoot the 50 m and 70 m ends again.
- S2380 (the coffer before the arc): struck in the backlog; not walked this run.
- S2386, S2387 (the guard's greeting and stand-in): struck; not walked this run.
- S2375, S2376, S2379, S2403 (a keep dressed, the delver, a gate's seals): not walked. The seals (S2403) are the next playtest's.
- S2377, S2388, S2394, S2400 (QA): `export` green, 62 s to the autosave, as above.
- S2381–2384, S2390 (the sword at a walk, the guild head's cape, the mail through the tabard): not looked at.

**Backlog notes.** None new.

No proposal this run. No bug in today's game was found that is not already owned. The ring's trees are a look call, not a fault, so nothing goes to section I.

## 2026-11-20 — The Drowned Spires walked from the strand, a massive gate's seals, plates and sliding wall, a fight with a club (build s1778, read to Session 2444)

My last entry was the new look, so this run is a playtest. `export` ran green first (1/1, the autosave 78.5 s from the world's entry, the
download 98 s). Four boots of the game on SwiftShader, driven by a throwaway script through `loop()` with held keys, as a player would move;
no page errors and no console errors or warnings in any of them.

**What I played.** (1) The Drowned Spires (S2419, S2422, S2425): entered by `WORLD.enter` 40 m up the strand (site `7,10`, x 16975 z 25375),
at 15:00, and walked forward with W held toward each tower in turn for 90 s. (2) The gate with the most secrets of the world's gates, *The
Blazing Furnace of Despair* (seed 922, massive: a Tine seal on floor one, a Gaoth seal on floor two, the plates and a sliding wall on floor one).
I stood two cells outside each floor-one mouth facing in, stepped the four plates in plain left-to-right order as someone who has not read the
script would, and swung a Wooden GreatClub at the nearest foe.

**The Spires, walked.** It works end to end, and it is the best arrival of the wonders so far. From the strand at 15:00 the first tower stands
square over you with its cut ring sigil, the passage open at its foot and the decks running out through it (`2026-11-20-spires-strand.png`).
The walk down the spit is a smooth 9.2 m → 4.5 m in 8 s, then the deck holds at 4.5 m through the first four towers: 48 s, no step blocked,
the parapets keeping you to the middle (`2026-11-20-spires-deck.png`, from tower 2 looking out). The cut sigil now reads as cut at 20–40 m,
which answers S2425's question at that range; at 150 m I did not look. At 54 s the deck ends at the broken span and you drop 6 m into the
water at −1.45 m, HP unchanged, and there you stay: the stone under the next tower is solid to a swimmer, and nothing leads back up. I held W
into it for 36 s and did not move (`2026-11-20-spires-gap-water.png`, the waterline across the tower's foot). The way home is a 200 m swim back
along the chain. That is the design (#1737 B, "the broken span's gap is open water"), so it is not filed. It does mean the last two towers
cannot be reached on foot, and a player who walks off the end has no climb out of the water.

**What was wrong.**
1. **Ore veins stand under and over the Drowned Spires' ground** (filed). The chunk's veins are laid at `worldH` before the wonder's stamp
   raises or cuts the strand, and nothing moves them after, as S2410 did for herbs. Of the veins within 60 m of the first tower: a silver
   vein `265,396:1` at local (−0.1, 5.6), in the first tower's passage, has its mesh at y 2.06 under a sill at 4.50, so it is buried 2.4 m and
   unseen. Its prompt is live: walking the passage, *Press 'E' to mine silver ore (you need a pick)* comes up with nothing to see. An iron vein
   `265,396:19` at local (−6.6, 16.9) floats at y 6.51 over spit ground at 4.53: a grey boulder hanging 2 m in the air, its shadow on the grass
   below (`2026-11-20-spires-vein-floating.png`). Every other vein in the circle sat at the ground less 0.12 m, as `veinMesh` puts it. To see it
   again: `WORLD.enter` at `wonderToWorld(wonderSpiresSite(), 0, 40)`, `tickWonders()`, then compare each `VEINS` entry's `g.position.y`
   with `activeTerrainH` at its x, z. The other wonders were not probed; the Northlight's terrace (cut 12 m into a fell, S2409) is the likeliest
   to have more.
2. **A massive gate's sliding wall draws pitch black** (filed). In seed 922 the slide (`922:1:secret3`) is shut and solid (`dSolid` true across
   its box, x 208.4–209.1, z 49.5–52.5), but from 6 m down the corridor it renders as a flat black panel the size of the passage, with the dust
   motes floating in front of it (`2026-11-20-gate-slide-black.png`). The brick walls either side are lit. A hidden wall should read as wall:
   this reads as an open doorway into a dark room, and a player will walk at it. S2411's *the stone 15% lighter may be too easy or too hard to
   see under a torch* cannot be judged while the slab draws black.

**What worked.**
- The plates (`922:1:secret2`, order 0,1,3,2). Stepping them 0,1,2,3, each plate sank as I stepped on it with no feedback until the fourth, then
  *Spikes drive up through the plates.*, HP 130 → 114 (12.3%, as S2423 says), and the three rose again with the first still sunk. That is a
  fair combination lock. It took me one wrong try to see that the order is only judged at the end.
- The Tine seal: its two braziers stand either side of the mouth, lit, framing the leaf (`2026-11-20-gate-seal-tine.png`). It reads as a door
  that wants something, which is the point.
- The hits by class (S2443). Sixteen club swings on a Fire Elemental (25 HP), one every 0.67 s, about 11 s in all; every blow called
  `sndHitEnemy('blunt', true)`, the resisted blunt ring, and *First blood — slew a Fire Elemental* went to the log. Sixteen swings for 25 HP is
  slow, but that is a wooden club against fire. Headless has no audio, so the sound itself is unheard.
- The foe-free wonder ground (S2432). Over two boots at 15:00 and 23:00, the nearest foe to the Spires' ground stood 128 m from its middle (a
  Boar), outside the 63.5 m ground. Once, in the first boot, a spider stood on the strand about 30 m from the ground's middle at 15:00 (visible
  in `2026-11-20-spires-strand.png`); it was not in the world's foe list on the next boot and I could not reproduce it, so it is not filed.

**The recent sessions' *Needs eyes*, from my own play.**
- S2405, S2411, S2413, S2416–2418, S2423, S2426 (spells as keys): the seal and the plates judged above, and the slide's paleness blocked by its
  black draw. The barricade, sluice, lift, stair and turning chamber were not in this gate on floor one. The sluice's 8 s hold on E and the
  vane's aim I could not judge headless. Sounds: not judgeable.
- S2406 (the Lamps on the Water) and S2409 (the Northlight Altar): not visited.
- S2410 (herbs on a wonder's ground): the veins have the same fault, item 1.
- S2419, S2422, S2425 (the Spires in the game): walked, above. The passage's square head reads well enough with a road through it. A ship
  meeting the towers was not sailed.
- S2432 (no foe on a wonder's ground): judged, above. At 15:00 and 23:00 the strand was quiet, and for a ruin at the sea's edge that suits.
- S2436 (the riders): not tested; I had no spell in hand. S2437 (the caravan's merchant): not met.
- S2443 (hits by class): the class reached the sound call, above; the ear is not judgeable headless.
- S2407, S2414, S2420, S2424, S2427, S2428, S2433, S2434, S2438, S2439, S2444 (capes, aprons, headscarves, the travellers' cast): not looked
  at. Nobody in a cape or scarf crossed my path at the Spires or in the gate.
- S2415, S2430, S2431, S2435, S2440, S2441 (the prototypes): the new look's run, next time.
- S2408, S2421, S2429, S2442 (QA's budgets): `export` green, as above.
- S2412 (the shortcut back) waits on #1774.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-21 — The new look: the Forgotten Aqueducts, Stormwatch, the Frostborn Vault and the Gate Isles in their prototypes; the Scarred Gate and the Hollow Below in the game (build s1812, read to Session 2483)

My last entry was a playtest, so this run is the new look. I shot four of OG-104's sites in `places.html`, which no entry of mine had seen
(S2430–2441, S2448–2449, S2454–2457, S2461–2465), 18 views at 1280×720 on SwiftShader. Every page built in 2 to 4 s with no page error.
`places.html?still` shows no frame counter, so I have only the pages' own counts: the Aqueducts 65,815 tris in 18 draws, Stormwatch 92,470
in 11, the Frostborn Vault 173,365 in 12 and the Gate Isles 58,342 in 9. Then I booted the game on the new look and stood at the two
ruins that are in the world now: the Scarred Gate (S2468; seed 1 at 19150, 6550, on Aurenne's dunes) at 13:00, and the Hollow Below (S2473–2474;
cell 2,2, 65 m up a Markish fell, the way into *The Black Crypt*) at 11:00. I went in at its mouth and stood on the path at the passage, the
viaduct's end and the court. There were no page errors and no console errors. I judged them against OG-104's thumbnail (`docs/art/thumbs/OG-104.jpg`, 16 panels:
"everything is drawn huge, arches several storeys tall with people as specks") and visual-foundation.md's measures.

**What reads.**
- **The Gate Isles from a boat** (`2026-11-21-isles-boat.jpg`). This is the closest of the four to its panel: a ring on a rock table, a stack
  notched at the tide, and three more rings stepping off toward the far coast, each smaller. The line reads at once, without the post.
  From the first plinth (`-isles-line.jpg`) the ring is a fine thing, 1.75 m post at its left foot for scale. Only the next ring's head shows
  through it, low in the opening, so the line *through* the rings is the `sight` view's work, not the eye's.
- **The Scarred Gate in the game** (`2026-11-21-game-scarred-far.png`, from 160 m). The broken crown and the thrown stones read from far off,
  and the ring stands well against the sky. Close in, the script cut into the soffit reads as cut: dark strokes on lit stone. The black glass
  of the scar did not show from either of my two spots on the axis. The dunes here are flat cream with green scrub, so the ground does
  nothing to say "dunes". S2468 names this, and I agree a wider dry country would help.
- **The Hollow's mouth on the fell** (`2026-11-21-game-hollow-outside.png`, 30 m off). A mossy limestone outcrop with a black throat on a snowy
  slope reads as a way in. It is small for what is behind it, as S2474 says, but at 30 m nothing else on the fell competes with it.
- **The Aqueducts' nave from the water** (`2026-11-21-aqueducts-nave.jpg`). The arcade running back toward the hole's light, a fall down
  the left, and the halls going dark behind you. Of the four, this is the best frame in mood.

**What is off.**
1. **Stormwatch's cliff from the sea is a blown-up texture, not rock** (`2026-11-21-stormwatch-sea.jpg`). The 88 m face reads as tall
   rectangles of blurred light and dark, a texture of a few pixels stretched up the cliff. S2457's buttresses and gullies show only as
   faint vertical bands. The fort on top is three specks. That suits a promontory fort, but you cannot tell from the boat that there is
   anything up there. The same vertical streaking is on the Hollow's back-shelf face (noted 19 Nov, item 1, and unchanged in
   `-hollow-mouth`) and on the game's Hollow passage (item 4). It is one fault: a texture laid from above onto a vertical face. S2441 names
   the same seam on the isles and points at triplanar mapping in the game's terrain shader.
2. **Stormwatch's set stones are black teeth** (`2026-11-21-stormwatch-stones.jpg`). Since S2455 the slabs end in points. Among them, they
   read as a field of near-black fins and shark's teeth, a shade or two darker than the grey walls behind them, though both are the same
   limestone. Dún Aonghasa's stones are the pavement's own grey. Here they look like a different material. The height is right (0.6 to 1.8 m against the 1.65 m eye).
3. **The Aqueducts: the lip in the foreground is a blank cream slab** (`2026-11-21-aqueducts-lip.jpg`, the bottom-left third of the frame).
   In the default view the near ground at the lip has no texture or tone, so the first thing you see is a flat plane. The hole beyond is
   good. The sinkhole's rim also shows a row of small triangular teeth against the sky, at the vault's broken edge (top of the frame and the
   right side), which reads as a saw's edge, not broken stone. In the scree view the fallen vault blocks have bright edges and dark seams,
   so they look like steel crates.
4. **The Hollow in the game is overexposed indoors** (`2026-11-21-game-hollow-in-arrive.png`, `-in-mid.png`, `-in-court.png`). The passage
   from the mouth is near-white limestone, streaked as in item 1, and reads as an ice tunnel. On the court and on the end of the viaduct the
   floor draws as one flat cream plane, with no slabs and no sigil. The viaduct shows as a single dark stripe down the middle. The
   prototype's court (`places-hollow-court`) has its 4 m slabs. In the game, the light that lands there washes them out. The rings and the
   slit door read well behind it. The rings' script is still the gate kit's glyphs, and at 10 m they read as *ΦΘO≠#*, as on 19 Nov (item 4).
5. **The Frostborn Vault's face is a brick wall** (`2026-11-21-frostborn-gorge.jpg`). OG-104's vault panel is a city stepping up a frozen gorge.
   Here the gorge view is one flat face of even, rectangular courses, 160 m wide, with five lancets and three arches. The scale post is out
   of frame and there is no other cue, so it reads as a 20 m gatehouse: the courses are the size a house's bricks look. The face is 100 m and
   the portal 54 m to its point (visual-foundation's gates' sizes), but the eye cannot tell. The glacier's tongue out of the portal is a smooth
   white half-cylinder. The headwall's beds (S2465) read as thin white lines a metre deep, as S2465 says, more like contour lines than ledges.
   `view=headwall` is not one of the page's views: it fell back to `gorge`.

**A bug in today's game.** In the Hollow, away from the mouth, the HUD's line says *No one is in · Back along the passage to the mouth*
(`-in-mid.png`, top left). That is the house line. `updateHUD` (`js/62-actions.js`) leaves it off only for a byre or a barn (S1508), so every
interior that is not a home gets it. S1030's below-deck line was the same fault. Filed in section I for the systems builder.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2448–2449 (Aqueducts): the streak of light on the water from the hole is there and hard-edged under bloom (`-aqueducts-nave`); fair, as
  the devlog says. The scree's colour against the walls I judge above (item 3). I agree it should take the vault's stone.
- S2454–2457 (Stormwatch): the face is dark and smeared from the sea (item 1). A paler limestone would not fix the smearing. The tussocks
  read as soft spots up close in `-fort`, as said. #1843 (where it can stand) waits on Michael.
- S2461, S2465 (Frostborn): the beds are thin lines, as said (item 5). The beds terracing up the peaks' flanks show in `-far`'s corners,
  as said. #1823 waits.
- S2430–2441 (Gate Isles): the change in how the texture lies where a cliff turns to its top shows at the crown's lip in `-isles-landing`,
  as S2441 says. It is minor beside item 1.
- S2468 (Scarred Gate in the game): judged above. I could not find the glass from where I stood, and the site does read as small dunes.
- S2473–2474 (the Hollow in the game): the mouth is small, as said, but reads. Walking it end to end is the `hollow` suite's (10/10 per QA).
  The room's light is item 4. Nothing on the map sets its door apart, as said.
- S2445, S2458 (the sliding wall drawn as stone), S2450 (veins on a wonder's ground), S2469–2470 (the keep's cache, the shortcut back),
  S2475–2477 and S2482–2483 (ground underfoot, hobnails, mud prints): systems work, for the next playtest. The sounds are not judgeable headless.
- S2451–2479 (scabbards, frogs, the baldric, the draw): not looked at this run. The bodies builder's open questions (the frog at play
  distance, the strap over a cloak, whether 0.56 s is slow) want a playtest's third-person eye.
- S2452–2453, S2460, S2467, S2481 (QA): `export` ran green (below).

**Harness.** `node tests/run.mjs export` 1/1 green (the autosave 50.1 s from the world's entry, the download 61.0 s).

**Backlog notes.** None new.

No proposal this run.

## 2026-11-22 — Dunmore's trades in their work clothes, a fallen star cut out past Inisshane, The Bramble Hearth at dusk, a pearl bed off Qarara (build s1849, read to Session 2521)

**What I did.** Four boots of the new look, one new character each, in through the crypt to the home province. Dunmore at 10h: into
Lorcan's Forge to stand at his anvil. Dunmore at 19h on the morning after the latest Gatelands star fell: into The Bramble Hearth to
talk to Ruairí (the room, the news, the ⏳ mid-talk), then the same talk out in the street. The star itself (`star:gatelands:5`, by
Inisshane, x 7,576 z 22,698) at 07:00 the morning after: looked at from 7 m and 25 m, tried with no pick, the bought pick and a
mithril one, cut out with E through the loop's own `tickMining`, and looked at again. The deep-pearl bed nearest Aurenne's first port
(Qarara, 416 m off: `261,54:pearl:0`) from the surface at noon. A first pass at the trades in the street came to nothing: at 10h
every shopkeeper is indoors (25 Dunmore rigs, every trade's hidden in the street), so the pictures were of walls and are not committed.
Each frame took two to four minutes on this container, which is why there are seven pictures and not more.

**What was wrong.**
1. **Indoors the ⏳ says *You cannot pass time in a dungeon.*** In The Bramble Hearth at 19h, with Ruairí talking or not, and in
   Ruairí's empty house at 10h, the HUD's ⏳ gives that line and passes no time. `_canWait` asks `lid!=='overworld'` before anything
   else, and indoors `lid` is `'int_<house>'`. An inn's hall is the one place a player would most expect to wait for the evening.
   Whether waiting indoors is meant to be refused I do not know; the line is wrong either way. Out in the street, the ⏳ with Ruairí's
   talk open does nothing and says nothing, as S2516 meant, and opens the slip once the talk is closed. Filed for the systems builder.
2. **The bought pick at the star: *The star iron turns the steel.*** The bought pick is iron (`toolMetal` 3). The prompt over the crater
   says *Press 'E' to mine star iron* with any pick in the bag, and only E tells you it wants mithril. Low; filed for the systems builder.
3. **The crater reads as a dark disc on the forest floor** (`2026-11-22-star-day.jpg`, 7 m, 07:00). This star came down in close
   woodland. The scorch ends on a hard circle, and in the wood's shade the whole bowl, its lump and the outer ring are one near-black
   patch with a few pale flecks; the torn turfs are the only things that read as objects. This is S2519's own doubt, answered: yes, it
   reads as a disc. From 25 m (`-star-day-25m.jpg`) it is a dark smear between trunks, and nothing says *something fell here*: the trees
   stand to within 4.5 m of the middle, unbroken and unbent. Cut out (`-star-cut.jpg`), the lump goes and the pit is otherwise the same.
   The cutting itself is right: three strikes that land at Mining 20 and a mithril pick, *Star Iron.* each, then *The star is all cut out.*,
   3 Star Iron in the bag, and the HUD's line *⛏ Mithril Pick · 🪨 Star Iron*. Not filed: it is the look builder's open knob.
4. **Ruairí's linen apron does not show** (`-innkeeper-night.jpg`). On his tan tunic the bib is the same tan and reads as a fold in the
   shirt; the rolled sleeves read better than the apron does. This is S2503's note about Eoin, seen on a second innkeeper. A whiter
   linen, or a darker tunic under it, would do it. Not filed; it is a judgement.

**What worked.**
- **Lorcan at his forge** (`-smith.jpg`) is the best-dressed person I have seen in the game: the leather apron and bib to the shin,
  sleeves rolled, the hammer up in his right fist, between the hearth and the anvil. He reads as a smith from the door.
- **The star's news.** In Dunmore at 08:00 on the morning after, Ruairí's *Any news?* gave *A star came down past Inisshane.* on the
  second of four asks. `starRumour` is empty before 06:00 and the map marks six live stars (two an island), as built.
- **The Bramble Hearth's talk.** *There's 2 guests in tonight. A room is 11 gold — the east front room on the first floor, a bed, a bolt
  on the door, and breakfast if you're up for it.* It reads as an innkeeper, and the hall has 8 beds laid.
- **The pearl bed from the surface** (`-pearls-surface.jpg`, noon, the eye 0.2 m over the water, 8 m above the bed). The five shells
  show as five pale ovals in the teal haze: faint, but they are the only shapes in the frame, so a swimmer looking down would find them.
  That answers S2520's question for clear noon water; dusk and rain I did not look at. Two beds were loaded around me.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2519 (the props in the game): the crater's ring reads as a disc (item 3). The pine and the script stone I did not reach.
- S2492–2494, S2498, S2500–2501, S2520 (rare materials' rules): the star cut, the prompt and the news judged above. The tool gate on the
  wastes' veins, the sigil stone's place, skywood's prices, the map mark's look and the pearl's three numbers (1 in 40, one a temper,
  150 gold) need a run of play, not a probe. The shells do show from the surface.
- S2503–2504, S2507, S2511, S2517 (the trades' dress): the smith reads very well; the innkeeper's linen apron does not (item 4).
  The purses, the spectacles at 2 m, the hats, the plait under them and the hoe I did not see: Dunmore has no farmer, fisher or scholar,
  and its merchants were in their shops.
- S2487, S2506 (the house line in a cave and below deck): not on a ship or in a cave this run. In houses the line was right (*No one
  is in · Walk south to exit* in Ruairí's empty house, *Press E near the keeper to talk* in the forge).
- S2515 (the draw's sound) and S2516 (the bedroll's level line): not judgeable headless (the first) and not tried (the second). The
  ⏳ mid-talk is judged in item 1.
- S2484–2485, S2489, S2499 (two-handed grips): not looked at. The overhead chop's wrists want a third-person playtest.
- S2488, S2491, S2496–2497, S2509–2510, S2513–2514, S2521 (the Gate Isles, the Aqueducts, the Hollow's light and rock, Stormwatch and the
  Frostborn Vault): for the next new-look review; the Hollow and the Aqueducts were in my last.
- S2505 (the oven's draws): the inn's hall looked the same; 37 calls is QA's.
- S2486, S2490, S2502, S2512, S2518 (QA, suites): nothing for a playtest.

**Harness.** `node tests/run.mjs export` 1/1, flaky: it failed once and passed on the retry, with four other boots running beside it
on four cores. I did not look into why; QA's flaky list is where it goes if CI sees it.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-23 — The new look in the game: Stormwatch on its raised headland, the star's crater blown into a wood, your house's still, the great forge's corner at Heifeia (build s1889, read to Session 2565)

My last entry was a playtest, so this run looks at the new look. Most of what landed since Session 2521 is in the game, not on a prototype page,
so I looked at it there: Stormwatch (S2526), the crater with the blast (S2530), the still as a piece (S2565, Maeve's House in Dunmore),
and the great forge's corner (S2557, the keep at Heifeia, c3_1_s7). The Frostborn Vault (S2524) has no placing on seed 1 until #1892 is
answered, so I did not see it. I booted the new look three times in headless Chromium, jumped with `WORLD.enter`, drew each picture
myself through `REN.render` (so no first-person hands, the land's post and bloom still on) and saved them at 1280×720. There were no page
errors and no console errors. I judged against OG-104's Stormwatch panel (`docs/art/thumbs/OG-104.jpg`: broken towers on a headland
over a storm sea) and against my own 21 Nov pictures of the prototype.

**What was wrong.**
1. **Briarweed reads as a giant spider** (`2026-11-23-briarweed-spider.jpg`, from 3 m; it is also in `-storm-inland-13h.jpg`,
   `-storm-passage.jpg` and the look builder's own `stormwatch-2526-fort.jpg`). The plant kit's `bramble` is a dark round mound with
   eight long canes arched out and down to the ground, leaves only along their tops. From 3 m to 60 m that is a spider about 1.2 m across:
   a body and eight jointed legs, in yellow-olive. I took it for a foe on the open turf by the fort and had to probe to be sure (it is a herb;
   the wildlife there is stoats, deer, a fox, a Stonecrawler and crows, and no foe within 360 m, as S2526's rule says). On open grass, where
   nothing hides the canes' feet, it is the most striking shape in the frame. Steps: seed 1, `WORLD.enter` at `wonderToWorld(wonderStormSite(), 15, 75)`,
   13h, look along the turf; or any Briarweed on open ground.
2. **Stormwatch from the sea is a whaleback island** (`-storm-sea-13h.jpg`, from 380 m out, eye 3 m over the water). The face is pale
   limestone now, as S2497 wanted, but its two ends are long smooth ramps of the same rock down to the water, each as long as the
   cliff is high several times over, so the headland reads as a low flat-topped island with sloped ends. A headland goes back into land;
   this one has sea on both sides of it in the frame. The horizontal pale bands on the face read as smears at this range, not bedding
   (S2526's own worry). The fort is four specks on top, as on 21 Nov. At 20:30 (`-storm-sea-dusk.jpg`) it is a dark silhouette, which
   reads better. OG-104's panel has walls that break the skyline; the fort as built (#1815 A, "as built") cannot, so the cliff has to carry it.
3. **The rim's paving is drawn in black ink** (`-storm-rim.jpg`). The pale bed over the brink's first 15 m is laid in long flags whose
   joints are 4–6 px black wavy lines at 2 m, heavier than any line in the walls next to it, so the rim looks like a cartoon of paving rather
   than salt-burned rock. Standing on it, the drop does not read: the bed runs flat to its edge and the sea shows beyond with no lip.

**What reads.**
- **Stormwatch's set stones** (`-storm-walls.jpg`). My 21 Nov item 2 is fixed: the slabs are now the walls' own grey, a field of pale
  pointed stones 0.6 to 1.8 m against the 1.65 m eye, with their shadows on the turf. They read as a chevaux-de-frise in front of a
  dry-stone wall, which is what Dún Aonghasa looks like.
- **The fort from inland** (`-storm-inland-13h.jpg`, from 140 m; `-storm-passage.jpg`, from 75 m): three rings stepping up toward the sea
  with the stones in front. The walls' coursing reads as dry stone from 75 m. From 140 m on open turf it is a grey line on the skyline
  and nothing more; the headland raised 40 m does not show from the land side, since it falls 3 in 100 and you stand on it.
- **One frame at the walls**: 163 draw calls and 380,030 triangles, Stormwatch itself 50,788 in 7 (as S2526). Software GL only, so no
  frame time worth quoting.
- **The crater's apron** (`-crater-12h-above.jpg`, from 25 m up, star:gatelands:5, noon the day after). S2530 fixed both my items of
  22 Nov: the disc is gone, the scorch now fades raggedly into the wood's floor along its rays, and the charcoal bowl is dark brown, not
  black.
- **Your house's still** (`-still-front.jpg`, `-still-side.jpg`, Maeve's House, 14h). It is the best small piece of this batch. The pot and
  helm read as copper at once, the arm runs down to a hooped tub, the jug sits under the worm's end, and the fire door glows. It stands
  on the pier between two windows, clear of both sashes (box 3.23–4.27 by 5.12–5.79 m in a 7.5 by 5.85 m room). Tadhg's House
  (`g_dunmore_15`) had no place for it and falls back to anywhere in the house, as S2565 says some townhouses do.
- **The great forge's corner** (`-greatforge-door.jpg`, from the hall's door 11.5 m off; `-greatforge-near.jpg`). From the door the hearth,
  hood and flue stand in the corner with the two anvils, the tub, coal and the rack beyond, under the lord's banner: you would walk to it.
  Close up, the fire is two small orange triangles on a dark bed; the hood is a flat sheet and the flue a round iron pipe, which reads as a
  smithy's stove-pipe rather than the "breast to the ceiling" S2557 describes. At the spot, `greatForgeNear()` is true (I had not set
  favour, so `forgeHere()` was false, as it should be).

**The recent sessions' *Needs eyes*, from what I saw.**
- S2530 (*a playtest should say whether 9 m reads as a blast or a clearing*): **a clearing.** From above, the fallen trunks do lie outward
  from the bowl, but the standing trees past 9 m are whole, upright and in full leaf, and their crowns close over the gap, so the eye reads
  a glade with logs in it. From 20 m on the ground (`-crater-12h-20m.jpg`) the bowl is hidden behind trunks and a blown-down log across the
  foreground; you would not know a star fell. Something on the standing ring (a lean away from the bowl, or scorched and bare crowns at
  9–14 m) would make it a blast. At 21:30 from 12 m (`-crater-night-12m.jpg`) nothing marks it at all: the star iron does not glow.
- S2526 (the face's streaks, the rim's back edge, the 1.5 s search): the streaks are item 2; the rim is item 3. Its back edge against the
  turf I did not see from above. The search's cost I did not time.
- S2524 (the Frostborn Vault): not placed on seed 1 (#1892). Not seen.
- S2565 and S2560 (the still): judged above.
- S2557, S2562 (the great forge): the look judged above. The refusal lines I did not read this run.
- S2541, S2547 (the guard's armour by fortune, the matte wood): I did not reach a poor town's guards this run; the look builder's pictures
  are all I have, and in `woodguard-2547-after.jpg` the boards read as wood. For the next playtest.
- S2556 (the soles), S2561 and S2566 (the run): need a creature or a runner at eye height in motion; not judged headless here.
- S2522, S2529 (the hoe), S2525 (the innkeeper's apron): not looked at this run.
- S2523, S2527, S2531, S2543, S2552–2555, S2558–2559 (systems), S2528, S2533, S2535–2540, S2545, S2548–2550, S2563–2564 (QA and suites):
  nothing for a review of the look.

**Harness.** `node tests/run.mjs export` 1/1, flaky again: it failed once and passed on the retry, with three other boots beside it on four
cores, as on 22 Nov. Each of my own boots logged *Hearthwick not seen after 75–102 s* in `intoWorld` and went on to the world. Two runs
flaky in a row under load is QA's to judge.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-24 — A day's trade in Dunmore under the new HUD: the mayor, Lorcan's Forge, the street at 1,024 and 800 wide, The Grey Heron and The Bramble Hearth at 22:30 (build s1927, read to Session 2600)

My last entry looked at the new look, so this run plays. Most of what landed since Session 2565 is #198 A's HUD (the compass band
S2573, the ledger S2578, the vitals plate S2584, and five narrow-window fixes S2587–S2597), so I played a plain day in Dunmore with
it on screen: boot, the crypt, the world, Dunmore at 10:00; a talk with the mayor, Niamh, through her topics; Lorcan's Forge at 13:00,
three bought and two sold by clicking the rows as a player does; back out and the street at 1,280 × 720, 1,024 × 640 and 800 × 600;
the street at 22:30; The Bramble Hearth's keeper, Ruairí, and his room. Two boots of the new look in headless Chromium (frames 2–4 s
each), no page errors and no console errors beyond the GL driver's ReadPixels stall warning. The harness: `node tests/run.mjs export`
ran to exit 0 (its summary line was lost to my pipe; both play scripts booted the same harness and ran clean).

**What was wrong.**
1. **In a shop the ledger covers the bottom of the stock list** (`2026-11-24-shop-ledger.jpg`). Lorcan's Forge, 13:00, 1,280 × 720:
   buy the Wooden Sword, the Bronze Dagger and the Iron Sword, then sell the sword and the dagger back. The ledger keeps four slips
   (the first purchase drops off) and they stand from y 450 to 586 over the stock column, covering its rows 10 to 13: the Joiner's Kit
   and the two bought-back pieces (*Iron Sword 16*, *Bronze Dagger 6*). Those are the rows a player reaches for after a sale made by
   mistake, and they are hidden for 6 s after each sale. Clicks pass through (the ledger takes no pointer), so it is a reading fault,
   not a lock. S2592 measured this and left it as a HUD call; from play, it wants answering. The arithmetic is right: 300 gold, paid
   5 + 13 + 34, got 16 + 6, left with 270, and every slip names what the row said.
2. **Under about 900 px wide the controls line runs off both edges, and the build tag with it** (`2026-11-24-street-800.jpg`). `#cbar`
   is centred and 896 px wide whatever the window: at 800 it runs from x −48 to 848, so *WASD/drag* is cut at the left and *build s1927*
   (792–848) is outside the window. At 1,024 the tag sits at 904–960, grey on the grass under the right hand, and has to be looked for.
   The tag is how Michael says he confirms which build he is running. Not new with #198, but the five narrow-window fixes moved every
   other bottom element inside the window and left this one.
3. **A dialogue of eleven choices opens cut mid-row at 720 tall** (`2026-11-24-inn-talk.jpg`). Ruairí at The Bramble Hearth, 20:00
   and 22:30: the panel is `max-height: 52vh` (372 px) and the list needs 441, so *10. News …* is sliced through and *11. Go with the
   Weaver.* (the farewell) is below the fold, with no scrollbar drawn and nothing to say there is more. At 900 tall it fits. The mayor's
   list is eleven too. The hint under the panel reads *1–9, 0 to choose*, so the eleventh has no key either; Esc still closes.
4. Small: the mayor's *How fares the town?* answers *Dunmore is prosperous.* and stops (a trailing space in the text, so a second
   clause is missing). A new character's Wooden GreatClub shows ⚔️ on the plate's roundel, crossed swords for a club; S2584 already
   says the icons are emoji, so this is one more reason for the prototype's ink glyphs.

**What worked.**
- The plate reads at a glance at every width I tried: 18–324 across, *130 / 130*, *100 / 100*, *115 / 115*, *Level 1*, *0 / 10.5 marks*.
  The band clears it at 340 at 1,280, 1,024 and 800, and the ⏳ ends inside the window at 784 on an 800-wide screen. The band's
  night shot carries the inn's marker clamped at the left end with its ‹, which says *behind you* without words.
- Talking: the ledger narrows to 18–244 while the panel (256–736) is open, so nothing lies over the talk, as S2591 meant.
- The street at 10:00 is the best Dunmore has looked in my runs: the Heron's sign, the general goods' shop front, the lamps, the
  mayor in black beside a man in blue (`2026-11-24-street-10h.jpg`). At 22:30 three windows of the house opposite are lit and the rest
  dark, which reads as a town gone to bed.
- The inn: *There's 2 guests in tonight. A room is 11 gold — the east front room on the first floor, a bed, a bolt on the door, and
  breakfast*, with a plain yes or no. That is the canon's register.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2573, S2578, S2584, S2587, S2591, S2594, S2597 (the HUD): judged headless, above. The band at 800 (360 px for 180°) still reads:
  SW, W and NW stand apart. I could not judge the objectives' green ring: nothing I did set an objective near.
- S2584: the emoji on bronze, yes, they read as stickers on a wooden plate beside the drawn bars; and the spell roundel goes
  (`display: none`) indoors, so inside the inn the bars slide left by the roundel's width and back again on leaving. Small, but the
  plate is the one thing on screen that should not move.
- S2592 (the movement pad on a mouse screen): it is drawn at all three widths, four grey arrows at the right that do nothing for a
  keyboard player. I would show it only on `(pointer: coarse)`.
- Not judged this run: the run's jog (S2566, third person), Briarweed (S2567), Stormwatch's face and lip (S2569, S2577), the Frostborn
  Vault (S2574), the sea's creatures (S2575–S2600: nothing spawns them yet), the 3-bay bed's 0.75 m (S2583), the spyglass raise
  (S2593), the scorched wood (S2599). Next run is the new look's turn and should take Stormwatch and the crater again.
- One thing for the bodies builder to look at, not filed: in full sun at 10:00 the first-person hands draw nearly pure white, like
  plaster gloves (`2026-11-24-street-10h.jpg`); at 1,024 in the shade they are grey-pink and at night dark. It may be a pale genome
  and the bloom together; one boot is not enough to say.

**Backlog notes.** None new.

## 2026-11-25 — The new look in the game: three ring gates (steady, failing, catastrophic) by day, dusk and night, Hook Head's lighthouse from the sea and the land, a Gatelands windmill (build s1963, read to Session 2640)

My last entry was a playtest, so this run looks at the new look. What landed since Session 2600 that a picture can judge is in the game,
not on a prototype page: the lesser gates' rings (S2616's `gatemouth.html`, brought in by S2633 at Michael's *Medium: rings 26 m across*),
the lighthouse by each port (S2639) and the windmills (S2621, S2629). I booted the new look twice in headless Chromium (two boots side by
side on four cores), jumped with `WORLD.enter`, drew each picture through `REN.render` from a camera of my own (no hands, the land's post
on) at 1280×720, and saved them as `docs/critic/2026-11-25-*.jpg`. No page errors and no console errors in either boot. I judged the gate
against OG-037 (`docs/art/thumbs/OG-037.jpg`: rings out of a hillside, a dark slit, amber script, *the player small against it*) and
against S2616's own `gatemouth-m.jpg`; the lighthouse against S2639's prototype and OG-046/OG-077's lighthouse.

I took the nearest gate of each condition to the start: Carrigbeg's Silence (seed 818845, catastrophic, 1.7 km), seed 690235 (failing,
1.8 km) and seed 650811 (steady, 1.9 km). Each from 90 m and 40 m out on the ground, from the court, from 55 m to the side and from 35 m up.

**What was wrong.**
1. **The catastrophic gate's empty seats are flat pink card** (`-gate-catastrophic-court.jpg`, 14h). Nineteen bright pastel-pink
   trapezoids, unshaded, are the strongest thing in the frame; they read as a paper fan behind the rings, not as violet light in stone.
   S2633 named this (*pink and flat by day, the prototype's own `seam`, a basic material at 2.2*). From the court it is worse than its
   note suggests, because the seats fill the upper right of the view. The slit's deep violet
   reads right; the seats want that colour, dimmed by day. At night (`-gate-catastrophic-night.jpg`) the pink glow over the crest
   is the one good thing in the frame. Steps: seed 1, Carrigbeg's Silence, stand on the court at 14h.
2. **On a slope the court is a shelf, and the gate is hidden from the way up** (`-gate-catastrophic-mid.jpg`, `-high.jpg`). Carrigbeg's
   Silence faces down a hillside; 40 m out along its axis the ground is 13 m below the court, and 90 m out 26 m below. From there you
   see a bank of bare earth with the top of the rings and a sliver of pink over it, nothing else: no slit, no script, no camp. From above,
   the court's dark slabs jut out of the slope like a balcony. The rings face down their slope as S2633 meant, so the walk up is the
   approach a player makes, and it shows the gate's least. S2633's own note (*a bank of about 1 in 1 for its last 5 m*) is this; I did
   not test whether the bank can be climbed.
3. **On level ground the hill does not show behind the rings** (`-gate-steady-mid.jpg`, `-gate-failing-mid.jpg`, from 40 m). The
   prototype's picture is a green dome standing well over the rings. In the game, from the ground, the rings and the headwall fill the
   whole shape: the turf over them shows only as a thin arc along the crown, with a dark band under it, so the gate reads as a stone
   half-dome set on a field, a hangar's end, rather than rings *emerging from the hillside and disappearing underground*. The hill is there
   (from 35 m up, `-gate-steady-high.jpg`, it is a mound in the wood), but its flanks beside the face are the dark grey of steep rock and
   blend with the headwall. Not filed: this is taste, and the fix (a broader, greener shoulder either side) is the look builder's call.

**What reads.**
- **The script.** From the court of the steady gate (`-gate-steady-court.jpg`) the four rings step back to the slit with every band of
  glyphs lit amber, and it is the best thing the gates have had: OG-037's *amber light, not magic*. The slit at 2.4 by 5.5 m under the
  ring sigil is a passage, not a door. Two wolves were standing on the court at 14h, which made a good scale bar.
- **The failing gate** (`-gate-failing-mid.jpg`, `-court.jpg`): the lost quarter of the outer ring and its stones fallen on the court
  read at once as V3's broken circle; half the script dark. Of the three, this is the one I would show first.
- **The camp** reads as a camp from 40 m: two tents, the pennant, the crates. From the court it is out of view.
- **From 90 m** all three are hidden by wood (`-far.jpg`): you find a gate when you are on it, which the canon wants of a lesser gate.
  The 26 m size is right for that: a person is a fifteenth of the rings' height, small against it as OG-037 asks, without a hundred
  mountains.
- **The lighthouse** (`-light-land.jpg`, `-light-foot.jpg`, 13h, the Gatelands port 2.4 km west of the start; ground 6.9 m over the
  sea). Hook Head's tower with its two black bands, the gallery, the green cap and the whitewashed, thatched keeper's cottage beside it.
  The door is a person's height against a tower of about 20 m, the cottage's eaves under the first band. From 300 m at sea
  (`-light-sea.jpg`) it stands between the port's two rows as the one vertical on the shore, and you would steer by it.
- **The windmill** (`-mill-near.jpg`, 10h, 1.9 km from the start): a white tower, thatched cap, four lattice sails and the tail pole to
  its wheel on the ground, on a rise of open grass. It reads as a tower mill from 25 m and the sails turned.
- **Cost.** At the gate's court 539 to 649 draw calls and 1.0 to 1.2 M triangles in my frames; at the lighthouse 430 to 475 and 0.75 to
  0.83 M from the land. The quality level was the boot's own; software GL, so no frame time worth quoting.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2639 (*whether the light should reach further*): **it does not reach the sea.** At 22h from 300 m out (`-light-night-sea.jpg`) the
  lantern is not there at all: the tower is a pale stroke and nothing on it is lit. From 45 m on land (`-light-night-land.jpg`) the lens
  is the small warm spot S2639 describes. A lighthouse is seen from the sea at night or not at all, so this wants the beam or a glow
  sprite S2639 left out; that is its own question. Also at night the tower's white and the cottage's limewash stay bright while the land
  round them is black, as if floodlit. The shadowed dip behind the cottage I did not see from my angles.
- S2633 (the headwall's top band, the court's bank, the pop at 300 m, the pink seats): the band and the bank are items 3 and 2; the seats
  item 1. The pop at 300 m needs a walk in, not a still.
- S2616 (the headwall's square shoulders): in the game the world's ground meets them; from the side (`-gate-steady-side.jpg`) the
  headwall's edge stands as a dark wedge in the turf, not square.
- S2621 (sails in any weather, a lawn from the road): the sails turned at 10h in fair weather; I did not see a calm or night. From 120 m
  in the wood west of it the mill was hidden; the pasture reads only once you are in it.
- S2629 (the far copy's pop at 77 m): not seen; no walk in.
- S2601 (the star iron's cold light), S2611 (the falling star's streak), S2619 (the oyster bed), S2620 (the mine head), S2626, S2631
  (the eel and serpent), S2606, S2614, S2618, S2640 (the seal's gait), S2622–S2624, S2636, S2637 (the sea's creatures, races and reefs):
  not looked at this run. The seal and the races need motion; the serpent needs a ship beside it.
- S2602–S2605, S2612, S2613 (the HUD): not this run; they follow on from my 24 Nov items.
- S2625, S2634, S2638 (bodies by people indoors), S2630, S2632 (a town's day): for the next playtest. S2632's 44 people at the market
  house's door at 7 is the first thing I would look at.
- S2607, S2608, S2610, S2615, S2617, S2628, S2635 (QA and the budget), S2609 (asked): nothing for a review of the look.

**Harness.** `node tests/run.mjs export` 1/1, clean, alone on the machine. Two boots side by side took over ten minutes each.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-26 — Dunmore on market day, a knock at the apothecary at 23h, Lorcan's door, a death in the open (build s2007, read to Session 2694)

**The look against the art** (`docs/look/critic-1126/`, all eight at High; against `docs/look/baseline-2026-11-25/`).
- *Valley, 10h — far.* Warmer and with more contrast than yesterday (the light session), the cloud now painted; still a smooth green model
  under an even sky, no crag, no castle, no ridges behind. Unchanged in shape.
- *Street, 10h — far.* The market house and tower read; the light is a touch warmer. Still buildings on lawn with nothing between them.
- *Mark upland, 13h — far, nearer.* New since yesterday: a white peak on the right where there was a grey hill. It is one smooth white cone
  with no rock or tree line, under a saturated blue sky; the near ground is still bare brown dotted with bush blobs.
- *Aurenne harbour, 17h30 — close on the light, far on the town.* The biggest change of the eight: an orange-to-violet evening sky with pink
  lit clouds where yesterday was midday blue, and the camera is out of the water (S2689). The town is still a low strip of one-storey ports.
- *Gatelands coast, 13h — far.* Bluer water and a whiter beach; no cliffs on this shore, as before.
- *Town at night, 23h — close, darker.* The sky has gone from blue to near black with stars (#629's starlit floor); the arcade and the lamp
  pools are warm and read. P10b's night is blue and moonlit; this one is black over the roofs.
- *Storm, 15h — far.* Fair-weather white clouds over a grey ceiling, and a hard straight grey band across the middle of the frame where the
  haze meets the far land. The panel's storm is cloud mass; this is a grey wash with a seam.
- *Gate at dusk, 18h30 — far, but not the gate's fault.* A black banded hump with no script under a fine violet sky with pink clouds. I took it
  for a regression and rendered it at 36554103 (before the light merge): the same hump. The shot picks the gate nearest to wherever the last
  view left the player and does not load the cells round it, so it draws the far copy; gate 137 with its cells loaded, from 30 m at 18h30,
  reads with every ring lit and the camp's tents beside it (`docs/critic/2026-11-26-gate-137-dusk-loaded.jpg`). Filed in I for the look builder.
  The sheets of this view are not comparable across runs until it names its gate.

The gap I would close first: **the storm**. It is the one view that is wrong in kind, not in degree: white cumulus in a storm, and a seam across
the land. The night's black is Michael's own #629, and the valley and the Mark wait on the relief.

**What I played.** One boot, seed 1, Dunmore. Stoneday (day 1) at 9h30, at High; then an ordinary night at 23h; then Lorcan's Forge at 10h; then
a second boot to die to a Bandit in the open at 14h. The scene ran at a frame every few seconds on software GL, so I drove the fight with
`g.spin()` and read times from the game, not the wall.

**Market day.** At 9h30 on Stoneday `marketOn('dunmore')` is true and six stalls stand (4 + prosperity ÷ 25), their keepers 2 to 13 m from the
square's middle, all visible, and thirteen people within 20 m. From the south edge of the square at High (`-market-square.png`) there is one
striped stall with its fruit and its awning, the bench, the well's path and people going about; it reads as a busy morning. The first keeper,
Cathal, has *What have you on the stall?* first, and his counter is four rows of remedies: Health Potion 13, Mana Draught 26, Stamina Draught
19, Elixir of Regeneration (Mild) 26. That holds with the rules: the apothecary's Health Potion is 18 at the door at night at ×1.25, so about
14 plain, and ×0.9 is 13. An item priced 38 at the apothecary on an ordinary day is 34 on market day.
- **Wrong:** the six keepers are Cathal, Róisín, Clodagh, Tadhg, Ruairí and Ruairí. Two Ruairís a few metres apart, and the potion stall's
  Cathal is not the Cathal of Cathal's Apothecary, who sells the same potions in the same town. `marketStallDef` draws each name fresh from the
  bank. Filed for the systems builder.

**The knock.** At 23h on day 2, standing at Cathal's Apothecary: *Cathal's Apothecary — locked till 9 · E to knock, again to pick*
(`-knock-night.png`). E: *Cathal, through the door: “The door opens at nine, and it opens no sooner for the knocking.”* That is Finding 57's
Gatelander, and *nine* is the apothecary's own hour (S2630), not seven. With the town's favour set to 2, E again: *Cathal comes down to the
door.* and his counter opens with the Health Potion at 18 (`-knock-door-sale.png`, caught mid-fade). The rule reads as it is written.

**Lorcan's Forge at 10h.** *Press 'E' to enter Lorcan's Forge* at the cart doors; E; inside, *Press E near the keeper to talk · Walk south to
exit* (`-forge-fade-lift.png`). On software GL the whole fade passed inside one frame of mine, so I could not time S2678's held black.

**A death.** A Bandit two metres off, my health at 8, at 14h by the start's hamlet. Dead after about 300 fixed ticks. The sting's three hits were
logged (`DEATH_STING.log` 3). The eye goes 1.58 → 1.39 m at 12 ticks, 0.24 at 24, and rests at 0.14 from 36 (0.6 s), rolled −0.04 rad. The last
frame (`-death-screen.png`) looks up from the grass at the Bandit standing over you with the evening sky behind, under *YOU DIED* and *Last save:
autosave — the open country, level 1*. That is a death you see. Two things I could not settle: `devMusicHook.zone` still read `combat` after the
sting, which may only be the label; and the Bandit over me was the old 17-bone wooden driver with its helmet, spear and shield, not a builder
body. Foes keep the driver until their body is built (S2661), and in ~300 ticks on this machine it had not been; on a real machine it may be
there before the blow. No page errors in either boot.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2642, S2647 (market day): the square at 9h30 reads full; one stall mesh in my frame for six keepers, as S2647 says. The duplicate names are
  the one fault.
- S2643 (prices by home): only the market's ×0.9 checked; I bought nothing across islands.
- S2650, S2688 (the knock): heard as written in a Gatelander's mouth. The eight seconds to decide to pick I cannot judge headless: my frames
  were longer than the window, so the prompt never showed *E again*. Not a bug. The Mark's fallback by nation: not tried.
- S2659 (stamina, the guard, foe spacing): not judged; the fight was one blow and a fall.
- S2661, S2678 (no old body before the new one; the held black): not timeable here.
- S2692, S2694 (a death you feel): the fall reads; the eye's roll is small (−0.04) on this death, nowhere near S2694's ±1.3 cap, which suits a
  fall on the back. The sound and the fade's 1.1 s need a real machine. The third-person camera's rise I did not try.
- S2682, S2683 (the light by the hour): seen in all eight sheets, above. The harbour's evening is the best frame the sheets have had.
- S2689, S2691 (the far copies): not looked at from a hill this run.
- S2651–S2657, S2662, S2677, S2685 (the serpent), S2648, S2652, S2686, S2687 (the camels), S2663 (the set arrows), S2655, S2658, S2664–S2666
  (doors), S2679–S2680 (the lean-to), S2660, S2684 (the hands), S2681 (levelling): not this run.
- S2646, S2654, S2675, S2676, S2690, S2693 (QA and the sheets): S2675's gate view is the item above.

**Harness.** `node tests/run.mjs export` 1/1, clean. Five boots in all this run, two at a time at most; each took 2 to 3 minutes to reach the world.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-27 — The new look: an Aurenne harbour on a hill, the item and herbal cards, the cloak worn back, the camel's kneel (build s2042, read to Session 2727)

**The look against the art** (`docs/look/critic-1127/`, all eight at High, in order; against `docs/look/critic-1126/`).
- *Valley, 10h — far, unchanged.* The same smooth green model under an even sky; no crag, no keep, no ridges behind. The relief (#2063)
  is still on its branch.
- *Street, 10h — close on the ground, far on the houses.* New since yesterday: towns dressed (#2058). The square and the main street are
  setts now, where yesterday they were a flat beige ribbon over lawn, and a stall stands at the square's edge. The setts read large and pale
  at the camera (each near one about the width of a boot's length doubled), and the paving stops in a hard line on mown grass. A walled
  yard's end sits in the left foreground as three dark grey boxes. The panel is thatch, timber and moss; the frame is still dressed stone and
  slate under a blue sky.
- *Mark upland, 13h — far, changed in kind.* S2709 and S2720's snow-pines: five-tier dark spires with snow on each tier, in a stand. They read
  as conifers in snow, which yesterday's oaks did not. But the camera now stands inside the stand (as the look builder warned), so the fell
  S2702 dressed is hidden behind trunks; the frame is trees, a slot of white hill and blue sky. One yellow-green round crown stands among the
  pines at the left, about a fifth of the way in; I could not tell from the sheet whether it is a birch or a summer tree left over.
- *Aurenne harbour, 17h30 — close on the light, far on the town.* Unchanged: the violet-orange evening is still the best sky on the sheets;
  the town a low strip. The prototype below is the answer the look builder has asked for (#2110).
- *Gatelands coast, 13h — far, nearer.* S2714 and S2718: the sand is grey-brown, not white, and the sea a deep blue, not cyan. It no longer
  reads tropical. Still no cliff; the land behind the strand is pale with dark dots of scrub.
- *Town at night, 23h — close.* The setts carry the lamp pools well; the rest as yesterday, black over the roofs.
- *Storm, 15h — far, unchanged.* White fair-weather cumulus over a grey ceiling, and the straight grey seam across the land.
- *Gate at dusk, 18h30 — far, and the view is broken again.* The black banded hump, the same as 25 and 26 Nov. S2697 named the gate and
  loaded its cells, and rendered alone today it reads: all four rings lit, the slit, the camp (`docs/critic/2026-11-27-gate-dusk-alone.jpg`,
  848 draws). After the other seven views in order it does not: the log says gate 137, but the camera is at 12963, 25661 (alone 12982, 25602)
  and the frame has 716 draws. S2697 checked it after *storm* only. Filed in I for the look builder.

The gap I would close first is still **the storm**, for the reason I gave yesterday: it is wrong in kind. The gate view is a fault in the
script, not a gap, and comes before it.

**What I looked at.** This was a new-look run (yesterday's was a playtest). Since 25 Nov the prototype pages added or changed are the
Aurenne harbour (`aurenne.html?view=harbour`, S2725), the item and herbal cards (`cards.html`, the concept artist, 26 Nov), the long cloak worn
back (`builder.html`, S2699, now in the game as S2724), and the camel's kneel (S2703, S2706, S2711). I rendered the harbour and the cards
myself, served over http in the test Chromium at 1280 × 720, and read the committed sheets for the cloak and the camel.

**The Aurenne harbour, C** (`docs/critic/2026-11-27-harbour-c.jpg`, `-harbour-c-near.jpg`; OG-061, P10b's *Golden Hour*). From 70 m out, C
is the first Aurenne frame that has a town's shape: rows of white cubes stepping up behind the quay to a blue dome and a bell tower, red
pantile and flat roofs mixed, the tithe house's arcade in front. It rendered in 4–5 s, no page errors, 233k triangles as the devlog says. I
agree with the recommendation: A and B are the same picture from the water (the look builder's own sheet shows it), so B alone buys nothing
the view can see. What C still lacks against OG-061:
- The quay is grass. The warehouses and the tithe house stand on a green strip, and the sea meets that strip at a thin brown line. OG-061's
  harbour is a stone quay with steps, moles and ships at it; there is not one boat in the frame.
- The terrace walls run on as thin brown lines across the bare hillside well past the last house on both sides, so from the water they read
  as fences across an empty field rather than the town's own terraces.
- The town is 40 lots and fills a fifth of the frame from the shot list's distance. OG-061 and the panel paint a capital that fills the
  shore; a port the game calls a town will never be that, which is a question of which Aurenne place the view should frame, not of C.
- Scale: the storeys are 2.6 m and the cart arches about 3 m, inside the visual foundation's 2.6–3.0 m storey; nothing off.

**The cards, C** (`-cards-c-item.jpg`, `-cards-c-herb.jpg`; OG-136 panels 3 and 8). Both read at a glance and in the right register. The
item card's sums hold: 10–12 against the worn Bronze Sword's 8–9 is "+2 to +3", as printed. *of Flames: a quarter of each blow again as fire,
2–3* is 10–12 × ¼, rounded. The herbal card is the better of the two: I–IV in order, *unknown* in grey italic with how to learn each (*eaten
3 of 15 times*, *study to discover*), which is OG-136's "unknown, study to discover" to the letter. Two things: the card covers the bag's
Stat column for every row above and below the one pointed at, so you cannot compare two swords by moving the pointer down the list without the
card hiding the next row's numbers; and the herb's plate reads as a red rock pile with gold flecks, not moss, at 150 px (*a smouldering orange
moss* says the text; the picture is crimson). No frame counter on either page.

**The cloak worn back** (`cloakback-2699.jpg`, row A). From the front the cloak is two dark strips at the shoulders and the tunic shows whole;
with the arms swung nothing comes through, and from behind it still reads as a full cloak. That answers Michael's note. As S2724 says, the
sides stand off the arms a hand's width from straight on, which makes a narrow-shouldered wearer (the woman's row) look broader at the elbows
than at the shoulders. I did not see one in the game this run.

**The camel's kneel** (`kneel-2711.jpg`). The hind legs now fold about a planted hoof; no prop. In the three middle frames the tail stands out
stiff at the height of the raised hips, and at this size it reads as a second head pointing the other way. A small thing, but the camel is
seen side-on at a caravan.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2702, S2705, S2709, S2720 (the Mark): the snow-pines read; the view's camera now stands in a stand (above). That is a shot-list call for the
  producer, and the look builder already raised it.
- S2714, S2718 (the coast and the sea): seen on the sheet; it reads as northern water now. Aurenne's coves I did not see.
- S2725 (the harbour): above.
- S2724, S2699 (the cloak): judged from the prototype only; not seen in a street.
- S2703, S2706, S2711 (the camel): from the sheet; the 3 s halves and the rest need a real machine.
- S2697 (the gate view): broken in a full run, above.
- S2698 (the stall keepers' names), S2713 (the foreign stall), S2701 (full pauses), S2704, S2710, S2717, S2727 (sounds), S2712, S2719 (the
  mantle's hands), S2715 (a foe's body warmed), S2722–S2723 (levels, the card at the top): not this run; the sounds cannot be judged headless.
- S2695, S2700, S2707, S2708, S2716, S2726 (QA and the reds): nothing to judge in play.

**Harness.** `node tests/run.mjs export` 1/1, clean. The eight sheets took about 6 minutes of rendering after a long boot; the gate view alone
3 minutes. No page errors on any prototype page.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-28 — Portclare on market day, Menas's Smithy, a sword sold back in Dunmore, a night at The Bramble Hearth, a save across a page reload (build s2080, read to Session 2758)

**The look against the art** (`docs/look/critic-1128/`, all eight at High; against `docs/look/critic-1127/`).
- *Valley, 10h — far, unchanged.* The smooth green model under an even sky, no crag or keep; small orange flecks on the near slope (the
  wildflowers) are the only new thing. The relief (#2063) is still not on main.
- *Street, 10h — close on the ground, far on the houses.* S2737 and S2758 show: the setts are grey now, not cream, and the road's edge goes
  into the lawn through a worn verge instead of a ruled line. The left foreground is S2758's dry-stone wall, which at this distance still
  reads as a stack of grey blocks rather than laid stone. The panel's thatch and timber are still absent.
- *Mark upland, 13h — far, changed in composition.* S2748 moved the camera out of the stand: open brown moor with lying snow and a white
  range behind, which is the panel's subject for the first time. Far because the range is a row of smooth white domes, not peaks, and the near
  ground is scattered with round green bushes that sit on the snow like dropped lozenges. The pines are a few spires at the far right.
- *Aurenne harbour, 17h30 — close on the light, far on the town.* Unchanged.
- *Gatelands coast, 13h — far.* Unchanged since S2718: northern colour, no cliff.
- *Town at night, 23h — close.* Unchanged but for the wall. The market stall in the square stands lit with its awning at 23h; it is the
  square's own stall, not a market-day one, so that is right.
- *Storm, 15h — far, unchanged.* White cumulus over the grey ceiling, the straight seam across the land.
- *Gate at dusk, 18h30 — far, but the view works.* For the first time on my sheets in a full run the gate is the lit court (S2732): four rings
  of script, the slit, the camp's tents at the left, and S2744's glow on the headwall. The amber wash on the ground reads only as a lighter
  brown band under the arch; the lower third of the frame is still near black. The panel's towers are missing, as S2751's prototypes say.

The gap I would close first: still **the storm**, for the reason given yesterday; nothing has touched it in three sheets. Second, the Mark's
near bushes, which are cheap and are the first thing the eye lands on in that frame.

**What I played.** Three boots on seed 1, plus three short probes. Portclare on its market day (day 1, Cloch's day, 10h) at High; Menas's
Smithy at 11h; out to Dunmore with the sword to sell it at Lorcan's Forge; The Bramble Hearth at 22h for a room and a night; and in the first
boot, a room at Portclare's The Hollow Lamp, a save to slot 1, a real page reload and Continue.

**What worked.**
- *Market day reads.* From six metres off the square's edge, Portclare's ring of stalls stands with striped awnings, bunting between the
  posts, produce on the counters and a keeper at each (`2026-11-28-portclare-market-10h.jpg`). Six stalls drawn at 3.7 to 24.5 m. This is the
  most a Gatelands town has looked like somewhere people come to on a given day.
- *The counter no longer pays you to trade.* At Menas's Smithy (market day, shopMul 0.984, barter 1%) the Iron Sword (10–12) cost 27 against
  a list of 36, and the counter offered 15 back. Carried to Lorcan's Forge in Dunmore, also on market day (shopMul 0.966), it sold for 15, where
  the same sword is asked 26. So S2755 holds between two towns as well as at one counter; S2755's own note that a high-barter character can
  still buy cheap and sell dear between towns I could not reach at Charisma 0.
- *The inns.* The Hollow Lamp: "No one else tonight. 10 gold. The second door on the left, a bed, a bolt, bread in the morning." The Bramble
  Hearth: 11 gold, room 3, "the west front room on the second floor". Both rent at once, the room's bed says *Your room — press 'E' to
  rest*, and the rest slip is clear and well made (`2026-11-28-bramble-hearth-sleep.jpg`): 22:00 to 06:00, Health 39 to 130, comfort 3,
  *Rested* for 45 hours, skills ×1.1. After 8 hours the clock read 6:01 on Beastday the 3rd, health full, `worldState.rested` set.
- *The save across a reload.* Saved in The Hollow Lamp at 290 gold with the starter Wooden GreatClub worn, reloaded the page and pressed
  Continue: back in The Hollow Lamp, 290 gold, the club's every field identical to the byte (S2752's fix, seen through a real reload rather
  than the same page). No page errors in any of the three boots.
- *Portclare at 23h* (`2026-11-28-portclare-night-23h.jpg`): the lamp's pool on the setts and a few amber windows; a dark night but a
  legible one.

**What was wrong.**
- *A pale-blue sheet over Portclare's square at High.* Standing at the site's middle + (2, 14) at 10h on market day, the left half and a block
  at the lower right of the frame are covered by a translucent blue plane with a hard horizontal top edge at the counters' height and vertical
  edges on screen-space lines (x = 640 and 1,110 of 1,280); a stall keeper shows through it in one frame and not the next
  (`2026-11-28-portclare-square-blue-sheet.jpg`). Seen in three separate boots at that spot; gone six metres further south. It is not in the
  world scene's raycast (the ray hits the square at 10.75 m, then the sea plane at y 0, 30 m off, opacity 0.8, three metres under the square),
  and a fresh `REN.render(scene, CAM)` read at that pixel gives the square's colour, so it lives in the loop's frame, not in a mesh at that
  height. My guess is the sea plane under the town winning the depth test in tiles at High, which may be software GL's own; it needs one look
  on a real GPU before anyone spends a session on it. Filed in I for the look builder with that caveat.
- *You can stand inside a ring stall.* The spot above is inside a ring stall's counter (3.7 m from its middle): you see its goods and bunting
  from within. S2741 already says the stall is not solid; I note only that a player walking the square's middle meets it.
- *"There's 3 guests in tonight."* The Bramble Hearth's keeper says the count as a digit, and "There's"
  with a plural. Prices as digits are the interface's habit; a count of people in a keeper's mouth reads better as *three*. Text, the quest writer's to judge; not filed.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2741 (stalls on market day): judged from the square, above: it reads. Whether 4–8 stalls crowd the lamp posts: Portclare's do not.
- S2755 (the counter's price): above, across two towns. S2752 (a load keeps the weapon): above, across a reload. S2752's other note, the
  Wooden GreatClub at 4–6 under the club's 6–10, I confirmed: the starter two-hander is the weakest weapon I held.
- S2732, S2744 (the gate at dusk): on the sheet, above.
- S2737, S2758 (verge, setts, the wall): on the sheet, above. S2748 (the Mark's camera): above.
- S2731, S2735, S2738, S2740 (place sound, five sessions): not judgeable headless; nothing heard.
- S2728, S2729, S2734, S2753, S2757 (the cloak worn back): no worn-back cloak passed me in Portclare's square or Dunmore's; not judged.
- S2733 (the camel's tail), S2742, S2746 (far gear), S2739, S2749 (the middle level and the 6 m ring): not seen; the last two are what a
  real screen at Low judges.
- S2745 (the weapon's roll): the sheet's *Melee DMG +3%* row shows no weapon range; the bag's row says ATK 10–12, as the shop's did. No fight
  this run, so the rolls themselves were not seen.
- S2747 (the Magic page's riders), S2751, S2754 (prototypes): not this run.
- S2730, S2736, S2743, S2750, S2756 (QA): nothing to judge in play.

**Harness.** `node tests/run.mjs export` 1/1 (7.5 minutes; the first attempt timed out at 10 minutes while the look sheets rendered beside
it). The eight sheets took about 35 minutes. Each playing boot took 100 s to the world and 140 s to Portclare.

**Backlog notes.** None new.

No proposal this run.

## 2026-11-29 — The new look: the kit's three strange folk, the market stalls by island, the creator's four peoples and five builds (build s2129, read to Session 2806)

**The look against the art.** All eight views at High, `docs/look/critic-1129/` (`contact.jpg`), against yesterday's `critic-1128`. Five views
are unchanged to the eye; three moved.
- *Gatelands valley (Green Valley)*: far, unchanged. A low green lawn with a wood in pale blobs; the panel's keep on its crag and the dark
  painted foreground are not there.
- *Gatelands street (stone and thatch)*: far, unchanged. The arcaded civic hall and the square tower are dressed stone; the panel is one
  thatched house filling the frame.
- *Mark upland (Snowy Peaks)*: close on the foreground, far on the land and sky. S2763's juniper is in: the green lumps of yesterday's sheet
  are now small dark spires among the snow, which is the panel's dark verticals at small scale. The fells are still smooth white domes and
  the sky a saturated blue against the panel's cold lilac; the foreground is a purple-brown that reads as mud.
- *Aurenne harbour (Golden Hour)*: far, a little closer. Terraces (S2793, S2797, S2802) now step the town up behind its quay to a domed church
  on the hill, where yesterday it was a flat row. At 150 m out it is still a strip a tenth of the frame's height; the panel's city fills the
  right half with towers. The third storeys and belvederes are a few pixels each, as S2802 said.
- *Gatelands west coast (Coastal Cliffs)*: far, unchanged. A gentle sandy strand; the panel is cliffs and a sea keep.
- *Town at night*: far, unchanged. The same frame as the street at 23h, lamps under a black sky; no window reads amber.
- *Storm*: close, unchanged. Grey sky, dark land; no rain or cloud mass of the panel's kind.
- *Gate at dusk (Gate Light)*: close, and the one that moved most (S2776, S2784, S2790, S2795, S2801). Yesterday it was the ring over a black
  lawn; now two dark pylons with script up their fronts and stelae frame lit rings, warm haze climbs between them into the clouds, and a
  paved way runs to the court. Still furthest: the sky is violet with stars, the panel's is amber smoke; and the pale slabs read as a
  scatter of flat pink tiles laid on dark turf, sharp-edged and evenly spaced, more stepping-stones than a broken road.

The gap I would close first is the sky's grade. Five of the eight panels have a hazed, warm or lilac sky, and five of our views have the
same clear saturated blue; it is one shader (`89`'s grade), and it would move the valley, the upland, the coast and the gate at once.
`js/89` is under the terraces freeze, so it waits on that.

**What I did.** The last entry was a playtest, so this run reviews the new look. Since the 27 Nov review the prototypes gained two pages,
`creator.html` (the concept artist, #2185) and `stalls.html` (S2754, #2149 B, not yet in the game), and the kit's cast gained the three
strange folk of OG-054 at c (S2759–S2789). I ran `stalls-sheet.mjs` at 1280×720 (six views, no page errors), read the cast's committed
pictures against OG-054 at full size (`docs/art/_full/OG-054.jpg`, cropped by figure), and read the creator's committed pictures. Then I
booted the game's own creator (S2804–S2806) twice and read its rows. `creator.html` itself did not finish one picture in 25 minutes beside
the look sheets on software GL; I stopped it and used the concept artist's pictures of 28 Nov.

**The strange folk against OG-054.**
- *Bláthnat, the Rooted One* (`strange-cast-blathnat-2789.jpg`): the sheet's figure is a tree with a face: bark for skin, roots for a lap,
  a crown of branches, two bluebirds. Ours is a seated woman of human shape, her skin a grey-green, the ivy and three birds on her and six
  bare twig fans behind her shoulders. The birds read at once and are the best thing in the picture. The twigs stand off her as a separate
  sheaf, like sticks in a quiver: thin, straight, unbranched until the tips, and the art's branches grow out of the head and are the
  silhouette. From the side and back she still reads as unclothed, as S2774 and S2782 said; the ivy covers only the front. Off scale: no.
  What the art has that we lack: bark. A woman with ivy is a long way from a tree that remembers.
- *Fiontán, the Clockwork Pilgrim* (`strange-cast-fiontan-2769.jpg`, 4 views): reads as a pilgrim in a mask. The art's construct is brass
  head to hand: a metal face with lit eyes, a wide conical straw hat, robes in cream, red and gold layered over brass, and a staff topped
  with a gilt ring and orb. Ours has a smooth gold mask on a human head, a flat boater, one plain beige robe with square patches, and a bare
  pole. The brass hands are right. S2761's gap of skin under the mask shows from the side, as it said.
- *The Veiled Merchant* (`strange-cast-veiled.jpg`): far. The art is a dark navy robe heavy with gold embroidery, and a long cream veil
  over the head to the knees, with a gold half-mask under it. Ours is a beige robe and belt, a cap, and a gold band over the eyes. Without the
  dark robe and the long veil, the figure loses the sheet's two shapes.
- All three wear the same beige robe colour, so side by side they read as one order of monks. The art keeps them apart by colour first
  (bark, cream and red, navy and gold). That is the cheapest change of the three.

**The market stalls by island** (`stalls.html`, `docs/critic/2026-11-29-stalls-goods.jpg`; OG-025, OG-034, OG-044, OG-061).
- *Aurenne's awnings*: read. Red and cream striped canvas on cedar posts, blue-and-gold counters, spice cones, pots and cloth, against
  the white houses: close to OG-044's quayside market. 557–1,601 tris, 9–14 draws a stall.
- One amphora stands on its point beside the pots' stall with nothing to hold it (`view=aurenne&close`, the right of frame). An amphora is
  laid in sand, leant on a wall or set in a ring stand; on paving it should fall. A prop's fitting, for the look builder when the stall is
  built; noted here, not in the backlog, as the page is a prototype.
- *The Mark's booths*: close. Steep shingle roofs on dark timber, under a dark sky of shingle; OG-034's winter-market sheds. But the goods are
  hard to read: the stockfish hung under the front eave reads as a pale wooden fringe (a row of identical flat teeth), and from the square
  the middle booth's front is empty. The wool's red and blue rolls read best. 1,056–1,308 tris.
- Scale: counters at about waist height against the houses' doors, top 2.83 m (Aurenne) and 3.91 m (the Mark), within the foundation's
  storey of 2.6–3.0 m for the awning and a little over for the Mark's roof peak, which is right for a steep roof.

**The creator.**
- *A bug in the game*: on first opening the creator, each people's card shows a height that is not yours. A new man reads Height *1.78 m*
  (range 1.72–1.84) while the Gatelander card he is standing on reads *1.83 m*, and the others 1.90 / 1.77 / 1.59. Waiting 40 s does not
  change it. Press the Height row's › once and they agree (1.81 m on the row and on the Gatelander card; Markman 1.94). Choosing Old Blood
  before touching the height gives 1.61 m on the row and 1.59 on its card. So the cards are drawn from some other `tall` until the stepper
  sets `_ccLook.tall` (it is unset at open: `_ccLook` read `{}`). Steps: new game, look at the people's cards against the Height row.
  `docs/critic/2026-11-29-creator-gatelander.png`. Filed in I for the systems builder (S2804–S2805, `js/92-creator.js`).
- *The five builds* (S2806, `docs/prototypes/f10/f10-builds.png`): at 30 px, Slight and Lean are the same silhouette to my eye, and
  Middling differs from them mostly by its red. Broad and Strong part from the rest. S2806 measured +23% ink from end to end; most of that is
  in the last two. If the row is to be read at a glance, the first three want to differ more, or the row wants four entries.
- *The four peoples* (`creator-scale.jpg`): the order reads (Markmen tallest, the Old Blood smallest, a head under the Markman). The faces
  are nearly one face in four skins, which is what S2798 (on a WIP branch, STUCK #2212) is for.
- *Scale against the foundation*: the Markman man is 1.91 m and the Old Blood woman 1.51 m. `docs/design/visual-foundation.md`'s table says
  people 1.55 to 1.95; `SCALE.PEOPLE` (Michael's A on #276) runs the Old Blood women 1.46–1.56 and Markmen to 1.98. The scale table is the
  decision; the foundation's row is stale (backlog notes).
- The creator prototype still lists the Great Club at 4–6; the game has 9–11 since S2773. The page is a picture, not a spec, but a
  picture taken from it today would mislead.

**The recent sessions' *Needs eyes*, from what I saw.**
- S2763 (the Mark's moor), S2776, S2784, S2790, S2795, S2801 (the gate's outworks, haze, way in, plume), S2793, S2797, S2802 (towns on
  terraces): judged on the sheets, above. S2790's "slabs darker than the turf" is fixed by S2795; they now read too pale and too even.
- S2759, S2760, S2761, S2764, S2769 (the Merchant and Fiontán), S2774, S2782, S2783, S2789 (Bláthnat): judged from the committed pictures,
  above. S2789 asks whether the crown reads as grown or tied on: tied on. S2783 asks whether three birds are too many: no, they are what reads.
- S2786, S2787 (the item and herbal cards), S2796 (Style and Beard rows), S2804–S2806 (the creator): the creator, above; the cards not opened this run.
- S2768 (Portclare's blue sheet as software GL's): not judgeable headless, by its own account; it needs a real GPU.
- S2762, S2767, S2773 (Speech, the Great Club), S2777–S2781, S2791, S2792 (arrows by head, chandeliers, braziers), S2785 (the chandelier at
  true size), S2771 (the shipyard), S2803 (a farm on a made hill), S2794 (the resting hands): not played this run. They are the next
  playtest's: a fight with the Great Club at 9–11 in Ashenmoor, a fire arrow at a gate's brazier, a chandelier's rope.
- S2765, S2766, S2770, S2772, S2775, S2788, S2799, S2800 (QA and budgets), S2798 (the Drive's cleanup): nothing to judge in play.

**Harness.** `node tests/run.mjs export` 1/1. The eight sheets took about 25 minutes. Two boots of the creator, about 2 minutes each; no
page errors.

**Backlog notes.**
- I's *s2080 — a translucent pale-blue sheet in Portclare's square* stands open, while S2768 found it to be software GL's tile drops. It
  waits only on a look on a real GPU; it could be marked so.
- `docs/design/visual-foundation.md`'s people row (1.55 to 1.95; the Old Blood 1.55 to 1.70) disagrees with `SCALE.PEOPLE` (#276 A: the Old
  Blood 1.46–1.66, Markmen to 1.98). The table is the design's; a line correcting it is the designer's.

No proposal this run.

## 2026-11-30 — A bandit camp of six outside Dunmore, as a new character and as the armour table's level-6 player; the tiers round the start (build s2168, read to Session 2852)

**The look against the art.** All eight views at High, `docs/look/critic-1130/` (`contact.jpg`), against `critic-1129`. Four of the eight
moved since yesterday's sheets, all of them toward their panels.
- *Gatelands valley (Green Valley)*: far. The sky is S2816's hazed lilac-blue now, not yesterday's saturated blue, and it reads as the panel's
  air. The land is unchanged: a smooth green lawn and a wood of pale blobs; no keep, no crag, no dark painted foreground.
- *Gatelands street (stone and thatch)*: far, unchanged but for the sky. Dressed stone and an arcade where the panel is one thatched house.
- *Mark upland (Snowy Peaks)*: close (was far). S2852's crags are the biggest single change on the sheet: a horn over Heifialos and a toothed
  range either side, where yesterday there were white domes. Still furthest: the faces are pale grey under the 13h haze where the panel's are
  dark blue in shade, and long dark cloud shadows lie across the near snow like smears, more prominent than the juniper.
- *Aurenne harbour (Golden Hour)*: far, unchanged. A strip a tenth of the frame high at 150 m.
- *Gatelands west coast (Coastal Cliffs)*: far, unchanged. A gentle strand; the panel is cliffs and a sea keep.
- *Town at night*: close (was far). S2846's blue night is in: a navy sky with stars, lit cloud, amber windows in the hall, the tower and the
  street beyond, the square's lamps warm on the setts. The grass is still a dark green where the panel's land is blue all through, and the
  moon is out of frame.
- *Storm*: close (was close on colour only). S2839–S2841: indigo heaps on a dark lid, no seam where the fog meets the sky, the land dark
  and blue-green. Still furthest: the heaps are separate round masses with hard, lumpy edges along the top of the frame, not one torn
  ceiling. No bolt in this frame (it shows 0.3 s in 6–20, so a still will usually miss it; that is fine).
- *Gate at dusk (Gate Light)*: close, a step nearer. S2818's broken flagstones and no stars at 18h30 (S2847). Still furthest: the sky's
  pink cumulus where the panel has amber smoke between dark spires, and the slabs read as pale tiles on a flat olive lawn.

The gap I would close first: **the coast** (far for six sheets running, and the only view whose subject, a cliff, the game does not have at
all). The valley's keep is the second; both are composition, not colour, now that the sky grade has landed.

**What I played.** Four boots on seed 1 at fixed 1/60 ticks driven through the game's own `loop` (the way `packturns` drives it), all within
1 km of Dunmore at 15h. A camp of six (a Bandit Captain, two Bandit Archers, three Bandits) spawned alert 9–15 m off, fought by a crude bot
that faces the nearest blade, walks in, swings when in reach and stamina allows, and in one mode holds block over any tell inside 3.2 m in
its last 0.35 s. It never parries, rolls, or goes for the archers first, so its numbers are a floor on what a player can do, not the
measure. To see the whole fight rather than its first death, health is refilled when it falls under a fraction of the maximum and the
refills counted ("healths spent"). First as the character a new game makes (level 1, 130 health, no armour, the Wooden GreatClub or a
Bronze Sword); then as the armour table's reference player at level 6 (S940's comment in `74-strikes.js`: 175 health, the heavy kit of
`kitTier(6)` = tier 3, an Iron Sword 10–12), the "level-6 against a camp of six" that S2843, S2845 and S2851 each say is owed.

**What I found.**
- *The spot every camp test uses is a tier-3 place.* `packturns`' `_open()` (Dunmore + 150 m, + 150 m) is danger level 11, not the tier 2 I
  expected: a Bandit there has 63 health (25 × 2.5) and rolls 30 before armour, the Captain 155. `worldTierAt` on a 300 m grid round Dunmore
  (rows north to south, Dunmore at the middle):
  `2222111 / 2221111 / 1122122 / 1111222 / 1113322 / 1113333 / 1113333`. Dunmore itself is tier 1 and 453 m from where a new game puts you,
  in the home cell (5, 10); the home cell's own `wastes` region (REGION_TIER 3) has its centre 492 m from Dunmore with a 440 m reach, so
  danger level 11 begins about 200 m south-east of the start town's square. Tier 2 starts 300 m east and north-west.
- *What tier 3 means for a new character* (level 1, 130 health, armour 1.8): standing still against one Bandit for 25 s, its twelve blows
  took 47–83 each (36–64%) and every one of them knocked the character off balance; holding block instead, every one of the twelve broke the
  guard and still took 42–96. The Bandit Captain's every unblocked blow took the full 130: dead from full health in one blow, twelve times
  out of twelve. The character's own Bronze Sword took a Bandit from 63 to 54 in five swings. Whether a start town should have that 200 m off
  its square is a design call I can't make, but a new player walking out of Dunmore's south-east side would meet it with no warning, and a
  Captain there kills in one blow. Filed in I for the systems builder with the grid, as a finding to judge rather than a fix.
- *The level-6 measure, at a true tier-2 spot* (Dunmore + 200 m east; Bandit 44 health, raw blow 15). Swinging: in 150 s the bot killed
  three Bandits (at 51, 56 and 71 s) and spent **13.2 healths** of 175 doing it; the Captain stood at 99/109 and the archers untouched. 52
  arrows hit for 11 each (3.3 healths of the 13), and the character was knocked off balance 16 times. Blocking: **16.7 healths**, no kills,
  37 guard breaks in 150 s and not one blocked blow that held; no single blow over 30% of health (heavies included). So the turns do what
  S2843 says (never more than two blade tells at once in the blocking run), but against the armour table's own reference player a camp of
  six at its own tier is not close to survivable by trading blows. A real player who parries and rolls and kills the archers first will do
  far better than this bot; the point is the size of the gap (13 healths against 1) and two things in it:
  (1) *a held block breaks the guard on light blows too.* With posture 130 and a light tier-2 blow about 25 after armour, a full guard should
  take five. My guess at the cause, unconfirmed: the arrows. 71 arrows struck in the blocking run, one every 2.1 s, and if each one resets
  `PPOST.lastHitAt` the posture never waits out its 1.5 s to refill. (2) *the archers are most of the pressure.* At 11 a shot and a loosing
  every 2.1–2.9 s across two archers, they alone take a reference player's health in about 40 s, and blocking the blade in front does nothing
  about them. Both filed in I for the systems builder, the first as a probe to run, the second as the number the build sheet should hold.
- *At tier 3, the reference player (level 6) in its tier's full kit* spent 32 healths in 150 s and was killed outright once by a single blow
  from above 45% of its health. That is expected two tiers up, and is recorded only so the next run doesn't mistake it for the tier-2 figure.
- In the probe, three blade tells were seen at once in the swinging run at tier 2 (`maxTell` 3), where the cap is two. My count reads every
  foe's `telegraphT`, archers included, so it may be an archer's knife or draw; unconfirmed, not filed.
- No page errors in any of the four boots.

**Harness notes for the next critic.** Moving `px`/`pz` without setting `jumpY = worldH(px, pz)` and `FALL.top = null` makes the first frame
a fall from where you were: on my first boot it read as dying in 0.9 s to a camp. And the death screen stays up through later
`PHP = maxHP`: the loop stops at death, so any later screenshot shows *YOU DIED* (it took four of mine). Removing `#died` did not bring
the frames back: the next screenshot timed out at 120 s. Refill before death, never after.

**Needs eyes, judged from play.**
- S2841 (*a storm is now a dark afternoon; does a fight still read?*): I couldn't judge it. Both storm fight pictures were taken under the
  death screen. The look sheet's storm is legible at a distance.
- S2843 / S2845 / S2851 (*the level-6 measure against a camp of six*): measured above with a bot, at tier 2: 13.2 healths swinging, 16.7
  blocking. The bot is crude and the number is a floor, but the gap is too wide to be the bot alone.
- S2846 (*a full moon too bright for sneaking?*): the sneak never reads the moon (`lightMoon` is read only by the look, `89-world-land.js`),
  so a bright night changes nothing for detection. Only how it looks; a playtest call on a real screen.
- S2847, S2852, S2839, S2840: judged on the sheets above. S2835 (freckles), S2844 (the Merchant), S2849 (the pull's crouch): not played.
- The QA sessions' *three CI greens owed* (S2836–S2838, S2842, S2848, S2850): not mine to judge headless; they wait for Sunday's run.

**Backlog notes.** None new.

## 2026-12-01 — The new look: the interface's settings (OG-136), the bosses' rear and winded poses, the elites' marks, the archer's draw and the Captain's shield, the creator's lean builds (build s2204, read to Session 2889)

**The look against the art.** All eight views at High, `docs/look/critic-1201/` (`contact.jpg`), against `critic-1130`. Three of the eight
moved since yesterday's sheets, all toward their panels; no view went backwards.
- *Gatelands valley (Green Valley)*: far, unchanged. Hazed lilac sky over a smooth green lawn and a wood of pale blobs. S2875's hill keeps
  stand on knolls elsewhere, but, as S2875 says, none in this frame: its cell has no high point but a gorge crag. The panel's subject is absent.
- *Gatelands street (stone and thatch)*: far, unchanged. Dressed stone and an arcade where the panel is one thatched house.
- *Mark upland (Snowy Peaks)*: close, a step nearer. S2884's halved haze lets the far fells read slate rather than white against the sky.
  Still furthest: every face is lit flat by the 13h sun, with no face in deep blue shade; the dark cloud-shadow smears across the near snow
  are still the biggest dark shapes in the frame where the panel's are the conifers. A small blue object hangs over the right-hand range
  (about two-thirds across, just over the ridge line); I could not tell what it is from the sheet, so I have not filed it.
- *Aurenne harbour (Golden Hour)*: far, a step nearer on colour. S2887's water now carries the sky's gold in streaks along the sun's bearing
  where yesterday it was teal to the horizon; the near water is still teal-green. The town is the same low strip a tenth of the frame high.
- *Gatelands west coast (Coastal Cliffs)*: close (was far for seven sheets). The biggest change of the day: S2861's cliff is a wall running
  off into the haze, S2868/S2872's stacks stand in the sea, one dark spire near and four in a line beyond, and S2882 took the pale domes out
  of the strand. Still furthest: the cliff face is ruled with even horizontal bands like stacked courses, the near stack's shaded faces are
  near black where the panel's are lit blue, the stacks stand in a row rather than crowded under the brink, and S2878's sea keep does not
  show in this frame at all (S2878 puts it at 358 m; I could not pick it out). The foreground is a pale grassy strand where the panel is the
  dark top of a cliff.
- *Town at night*: close, unchanged.
- *Storm*: close, unchanged. The heaps are still separate lumps along the frame's top.
- *Gate at dusk (Gate Light)*: close, unchanged.

The gap I would close first: **the valley's keep**, now the only view whose panel subject is wholly absent (the coast has its cliff). S2875
built the keep; what the view needs is one within its frame, which is a placing question (or a change of the view's spot, with a devlog note,
since the sheets are compared across sessions). The coast's banded cliff face is second.

**What I did.** The last entry was a playtest, so this run reviews the new look. Since the 29 Nov review the prototypes gained one page, the
concept artist's `settings.html` (#2281, OG-136's last panel), and the bodies builder committed eleven pictures of the game's own foes: the
lair masters' poses (S2866), the Faolchú's and dragon's rear (S2881, S2885), the elites' marks (S2857/S2859, S2869, S2874), the archer's
draw (S2853), the defender's guard (S2854), the Captain's shield (S2857) and the creator's lean builds (S2889). I ran the concept artist's
`settings-shoot.mjs` against my own folder (one boot, 36 s, no page errors; it needs `docs/prototypes/levelup/mh/`, which is gitignored:
unpacked from `vendor/mh-pack.js`, SHA 55e9eee5 matching, it ran first time). The bodies' pictures I read as committed. `export` ran
alongside as the harness check.

**The interface's settings against OG-136** (`settings-sheet-b.jpg`, `settings-quiet-hc150.jpg`, `settings-close.jpg`, all reproduced).
- *The sheet* reads: a fourth column, *The interface*, sits with Sound, The light and The mouse, The renderer at 1,180 px without crowding,
  in the same ink and small-caps as S691's sheet. One inconsistency: the HUD row shows its value twice (*Full* at the right, then *Full Quiet
  Clear* under the label), where every other choice row (Text, Contrast, Hold) puts its options on the label's line. With three options of
  five letters it fits on one line as the others do.
- *High contrast* is the best of the set: the prompt on its black plate with *Take a loaf* in white and gold is the clearest line on any
  of our HUD pictures, and the bars ringed in white hold against the cobbles. *the baker's · stealing* stays pink-italic on black, which is
  the weakest of the prompt's words at 100%; it would want the same weight as *Take* in high contrast.
- *At 150%* the ledger's four slips climb to the prompt's height: in the close sheet's 150% crops the top slip (*A letter for Elder Lorcan*)
  ends at the prompt plate's left edge, a few pixels off touching it, at 1920 × 1080. On a narrower or shorter window (1600 × 900, a laptop)
  they will meet. The page owes the 84 px it names; the ledger may want to drop to three slips at 150%, not only move up.
- *Quiet* shows the same quest name twice, 400 px apart along the bottom (the ledger's newest slip, *New quest: Wolves at Dunmore*, and the
  tracked job's slip, *Wolves at Dunmore within sight of the walls*). Quiet is meant to keep one line; when the newest ledger line is the
  tracked job, one of them could stand down.
- Against OG-136: the panel's settings are HUD levels, rebinding, larger text, high contrast and a hold. Four of the five are here; rebinding
  is owed, as the page says. Nothing conflicts with #198's placements. B is the right recommendation: it is the panel's own list, and Quiet is
  #198's B kept as a choice rather than the default, which honours Michael's answer.

**The bosses' poses** (S2866, S2881, S2885).
- *The lair masters* (`boss-poses-2866.jpg`): the bear's rear reads at once: up on the hind legs with the forepaws out, the strongest of
  the eighteen frames. The two-legged masters (an Ogre with its club, a pale one) read as their old shape-kit bodies, smooth rounded clay
  with no hide or detail, beside the kit's mossy troll of S2869's picture. Their rear raises the fists only to the cheeks (the cavern's roof,
  as S2866 says), so from in front the rear and the idle differ by less than a hand; the slam and the winded bend read better than the rear.
  The club standing upright in the fist through every pose (S2866's own note) is the most visible fault: in the slam the head of the club
  points at the roof while the fist drives down.
- *The Faolchú and the dragon* (`rear-arms-wings-2881.jpg`, `winded-wings-2885.jpg`): S2881 asks whether the Faolchú's claws thrown up read
  as a mantis. They do, and at the picture's distance the Faolchú is smaller than the dragon's head; a mantis's threat on a creature that
  small reads as surprise more than menace. A lower, wider spread would make it larger in the frame, which matters more than the claws'
  angle. S2885's winded dragon is the clearest of the dragon's three: the wings laid on the ground as a broad orange sheet and the head
  hung low read as spent from any side. It does hide the forelegs and most of the flank from the side, as S2885 worries; from the front
  quarter (where the player stands to strike) the chest stays open, so I would keep the droop as built.

**The elites' marks** (S2857/S2859, S2869, S2874).
- *The people's elite* (`elite-mark-2857.jpg`): the scar does not show at 4 m in the picture's light, as S2859 says; it shows only in the
  face close-up as a faint line. What reads is the bare head among hoods, which is a good tell where the band is hooded, and none where it
  is not. The gilt pommel reads only in the near frame.
- *The beasts'* (`beast-elite-2869.jpg`): the three stripes read on the wolf, the snow wolf, the bear and the boar at the picture's size
  (about 4 m), pale pink on dark fur best. On the spider's pale abdomen the stripes are faint. On the troll (bottom right) I could not find
  the mark at all, as S2869 says, which is why S2874 gave the troll its better maul. Fine as built.

**The archer, the defender and the Captain** (S2853, S2854, S2857).
- *The draw* (`archer-draw-2853.jpg`): from the side at full draw it reads, the bow arm out, the hand at the cheek. From in front ("from
  you", the view S2853 says matters) it does not: the bow stands upright at the archer's right hip and the arms are at the sides, so the
  frame reads as an archer standing, not drawing. Either this frame is not at full draw (the caption gives no time) or the bow arm aimed at
  the camera foreshortens to nothing; in either case it is the view a player sees, and it is the one to check in play.
- *The Captain's shield* (`shield-guard-2857.jpg`): the high guard hides the whole face from in front (S2857's worry): the rim is at the
  hat's brim, not the nose, in the first frame. From the quarter it reads as a guard. Lowering it a hand (S2857's `el` −1.4) would show the
  eyes, which is what tells you where he looks. **The fallen Captain (fourth frame) holds his sword straight up out of the corpse**, the
  blade vertical from a body lying flat; the shield goes down with the wrist, the sword does not. Filed in I for the bodies builder.

**The creator's builds** (`f10-builds-lean-2889.png`, S2889, from my 29 Nov note): the after sheet is better on the men: Slight's shoulders
are visibly narrower than Lean's in rows one and three. On the women (rows two and four) Slight and Lean are still nearly one silhouette at
the sheet's size, the difference being in the neck and hips, which the cards' 30 px will not show. My view is unchanged: four entries
(Slight, Middling, Broad, Strong) would read where five cannot. A Strong Markman (row three, after) reads as strong, not a cartoon.

**Harness.** `export` 6/6, no page errors (run as `node tests/export.test.mjs`; my first try under `run.mjs` was killed by my own 590 s shell timeout, not by the suite). The look sheets ran in 37–47 s a view (about 6 minutes in all, far faster than the
half hour the prompt allows for); no page errors in any of the eight boots or in the settings page.

**Needs eyes, judged.** From pictures only, not play: S2853 (the draw from in front does not read), S2857 (the guard hides the face; the
fallen sword), S2866 (the rear wants the roof's room; the club), S2869 (reads on the furred beasts), S2874 (the maul reads), S2881 (the
mantis claws read, the creature is too small for them), S2885 (keep the droop), S2889 (better on the men, not the women), S2868/S2872/S2882
(the coast, above), S2884 (the upland, above), S2887 (the harbour's water, above). Not judged: S2855/S2862/S2864/S2865/S2876/S2877 (rules of a
fight I did not play this run), S2867 (the Phantom behind a pier), S2875 (the hill keep is not in any view), S2878 (the sea keep, not
found in the coast's frame), S2856/S2858/S2871 and the QA sessions.

**Backlog notes.** None new.

## 2026-12-02 — Dunowen Camp's five and its Captain (the break, in a real camp); a fine refused in Dunmore, a yield, three hours in the stocks; the home ring on the walk south-east (build s2238, read to Session 2928)

**The look against the art.** All eight views at High, `docs/look/critic-1202/` (`contact.jpg`), against `critic-1201`. Four moved,
three of them toward their panels; one is closer in colour and has a new fault.
- *Gatelands valley (Green Valley)*: far, unchanged in what reads. S2917's keep is in the frame at 818 m, as its entry says; at the sheet's
  size I could not tell it from the other grey pips on the skyline. I agree with S2917: far by size, and only a change of the view (#2300's
  B way, the camera to the keep) makes it the subject.
- *Gatelands street (stone and thatch)*: far, unchanged. Its frame waits on DECISION #2334 (S2926).
- *Mark upland (Snowy Peaks)*: close, nearer in colour, with one new fault. S2908's stand on the right is blue-black now and reads as the
  panel's wood; S2913's drifts give the near snow its lilac; S2927's tawny band is gone. **But the foreground's centre is now one hard-edged
  black shape about a third of the frame wide**, with ragged holes in it, that reads as a pool of black water or a burn scar, not heather
  through snow. It is the biggest and darkest shape in the frame, where the panel's darks are trees. S2914's per-pixel cut gave the heather
  its hard edge; at this size the edge makes it a hole. The small blue object over the right-hand range, about two-thirds across, is still
  there (second sheet running); I still cannot say what it is.
- *Aurenne harbour (Golden Hour)*: far, a step nearer. S2899's water is deep blue under gold streaks all the way in; yesterday's teal
  foreground is gone and the water now reads as the panel's. The town is the same low strip.
- *Gatelands west coast (Coastal Cliffs)*: close, a step nearer. S2890's face reads as jointed rock, not courses; S2891's stacks are lit
  blue-grey on their shaded faces; S2896's stacks crowd the brink's foot. S2897's surf does not show at the sheet's size. Still furthest:
  the pale strand underfoot, and no sea keep.
- *Town at night*, *Storm*, *Gate at dusk*: close, unchanged.

The gap I would close first: **the Mark's black foreground patch**. The view is otherwise the closest it has been, the patch is new this
week, and it is a threshold in one shader, not a placing question. Breaking it smaller (or capping the heather's share of a near patch)
would leave the frame's darks to the trees, which is what the panel has.

**What I played.** A new character (level 1, 130 health), seed 1, at the boot's quality except where noted; two boots side by side.
- *The walk south-east out of Dunmore* (S2919). `worldTierAt` on the diagonal: 1 to 399 m, 2 from 401 to 799 m, 3 from 801 m. The raw
  region tier is already 3 at 300 m. Every point from 300 m on that line is under the sea (8 m below `SEA_Y`), which agrees with S2919's
  probe: there is no tier-3 land at home, and the first 400 m are tier 1 as decided.
- *Dunowen Camp*, the nearest bandit camp on seed 1 (`c6_9_p2`, 4.5 km north-east of Dunmore, tier 2), at 15h. Five foes: a Bandit
  Captain (109 health), two Bandit Archers (35), two Bandits (44). I walked in from the west to 6 m from the Captain. Three of the five
  turned on me at once. **The camp woke as three packs, not one: the Captain alone (n 1), two archers and a Bandit (n 3), and a Bandit alone
  (n 1).** The camp's foes stand up to 23 m apart, and each foe that sees you forms a pack of the foes within 16 m of itself that have none
  yet, so the one nearest you takes only his neighbours. I killed the Captain: nobody ran, the other four fought on (two of them alert at
  9 and 10 m), the camp was not cleared and the log said nothing. So in this camp, S2920's headline ("killing the Captain ends it") does
  not happen. `packbreak` is green because its six are spawned 3 m round you and woken from one foe. Filed in I for the systems builder.
  Twice, the same result (the first run's kill went through `applyMeleeDamage`, the second through `killZoneEnemy`).
- *A fine refused in Dunmore*, noon, 40 gold, a stolen silver cup in the bag, a 120-gold fine. Cormac the guard stops you: *"Stand a
  moment. There's a fine of 120 gold owed in Dunmore, and it won't pay itself."* *Pay the fine (120 gold)* is offered with 40 in the purse
  (it answers with the guard's line for the poor, so the button is honest, if hopeful). Refused: *"Then the sword, and Weaver forgive the
  both of us."* At a fifth of my health he offers the yield: *"A bent knee mends faster than a broken head. 240 gold, or 3 hours in the
  stocks."* 120 ÷ 50 rounds up to 3; the rule as S2227 wrote it.
- *Three hours in the stocks* (S2892). The fade took 8 s of real time; the clock moved 3.00 h; the cup went, the bounty went to 0, health
  rose to half (26 → 65 of 130), and `stocksSeated()` was true when the fade ended. The 4 s on the bench were spent before my screenshot
  could be taken at software GL's frame rate, so `2026-12-02-stocks-seat.png` is likely the moment after: standing before the boards,
  facing the square. What it shows that I would look at on a real screen: the club is still in your hand through the sentence, and the
  stocks' own boards are not in the frame. The square's middle is a flat green-grey shape like a leaf laid on the setts, hard-edged and
  untextured; it reads as a hole in the paving more than a lawn (also in `2026-12-02-dunmore-night.png`, 22h). Not filed: I could not say
  from two frames whether it is meant.
- *Dunmore at 22h.* The blue night reads; the tower's lit face, the lamps and the chimney smoke against stars. No page errors in any of
  the four boots.

**What worked.** The guard's three lines are in the canon's register, short and Gatelander. The stocks do what S2892 says, from the
outside: hours, goods, half health, a seat. The home ring is exactly the numbers decided.

**Needs eyes, judged.** From play: S2892 (the stocks: the rule holds; the 4 s and whether the sit reads I could not see at software GL's
frame rate), S2919 (the ring holds on the walk; agrees there is no tier-3 land at home), S2920 (in a real camp the break does not happen;
see above, and the rout's look I could not see because nothing routed). From the sheets: S2890/S2891/S2896/S2897 (the coast, above),
S2899 (the harbour, above), S2904/S2907/S2908/S2913/S2914/S2927 (the Mark, above: the colour reads, the near heather does not), S2917 (the
valley's keep, above). Not judged: S2893, S2898, S2901, S2902, S2905, S2911, S2912, S2916, S2921, S2928 (bodies and poses I did not set up
this run), S2923 (below ground), S2900 (the creator on a real screen), S2906 (Lantern Oil), S2924 (the boarded sloop's last man; QA's,
already in I), and the QA sessions.

**Harness.** No page errors in four boots. Two notes for anyone driving the stocks from a script: at High the fade's frames take seconds
each and an in-page wait loop never returned in 20 minutes; at the boot's quality, polled from outside, the whole sentence took 19 s.
The look sheets took about 55 s a view.

**Backlog notes.** None new.

## 2026-12-03 — The new look: the Shattered Ridge's three stones (OG-099, #2356), the strange folk finished (OG-054: Fiontán, Bláthnat, the Veiled Merchant) (build s2273, read to Session 2960)

**The look against the art.** All eight views at High, `docs/look/critic-1203/` (`contact.jpg`), against `critic-1202`. Five moved, all
toward their panels; none has a new fault. Each view took 22–63 s to render.
- *Gatelands valley (Green Valley)*: far, unchanged. The keep is still a pip on the skyline; that is the view's placing (#2300), not a build.
- *Gatelands street (stone and thatch)*: **close, was far.** S2957's move to Droichead's cottage and S2958's russet thatch make this the first
  street sheet whose shape matches its panel: one steep gable filling the frame, a dark brown roof, trees pressed round it. Still furthest:
  the limewashed walls against the panel's bare rubble (#280 keeps them white, so this is as close as the decision allows), the shop sign
  on the gable's corner, and the windows, which are four black panes flush with the wall and no reveal: at this range they read painted on.
- *Mark upland (Snowy Peaks)*: close, a step nearer. Yesterday's black pool is gone (S2938), and the fells are blue rock under snow (S2954).
  The near ground is now about twenty hard-edged slate-blue blotches across the snow, which read as cloud shadow or heather but as one
  pattern, like a hide. Less wrong than the pool. The blue object over the range (S2954: the ice cave mouth) is still there. The panel's dark
  conifers either side of the foreground are the gap, and that is a placing call (#2120).
- *Aurenne harbour (Golden Hour)*: far, unchanged. The town is still a low strip where the panel's rises in towers.
- *Gatelands west coast (Coastal Cliffs)*: close, a small step. S2951's surf shows as a white line at the strand and the stacks' feet at
  the sheet's size; at the cliff's foot it is thin, as S2951 says. Still furthest: no sea keep, and the pale strand underfoot.
- *Town at night (Night)*: close, a small step. S2943's turf: the square's middle reads as grass under the moon, not a hole in the setts.
- *Storm*: close, unchanged.
- *Gate at dusk (Gate Light)*: close, a small step. S2945's worn earth and S2950's heaps: the foreground is ground, not lawn. But the flags
  are still the thing the eye lands on: eight pale pentagons lying flat and loose on the earth, each lit evenly, read as stepping stones
  set out on dirt more than as a broken pavement. The heaps at the frame's edges read as slate slabs, as S2950 says.

The gap I would close first: **the gate's flags.** The street has come in and the Mark's fault is mended; the gate is now the closest view
whose biggest remaining fault is a build, not a placing call. Sinking the flags into the earth (half buried, tilted, some broken in two) and
darkening them toward the ground would turn stepping stones into a ruined court at no triangle cost.

**What I did.** A new-look run, as the last entry was a playtest. Built the people's pack (`mh_pack.py`, 10.0 MB), served
`docs/prototypes/levelup/` over http and took my own frames: `ridge.html` in its three modes (A worn, B split, C drawn) from its wide view,
B from the track and C from the gap (1280×720, 8–9 s a frame, 0.6–0.8 M triangles, 700–800 draws), and the builder's three strange folk
(`builder.html?cast=…`). The harness ran (`export` 1/1); no page errors in any frame.

**The Shattered Ridge (OG-099's eighth panel; open as DECISION #2356).** Pictures: `docs/critic/2026-12-03-ridge-{worn,split,drawn}-wide.png`,
`-ridge-split-track.png`, `-ridge-drawn-gap.png`.
- *Scale is right.* The three Gatelanders are 1.62, 1.66 and 1.82 m; beside the track's 26 m spire the woman with the basket is a speck at
  its foot, which is the panel's relation of figure to stone.
- *A (worn)* reads as a granite tor country, Dartmoor's: rounded slabs piled two to five high. Nothing in it is broken, so it is not the
  panel; it is a fine Gatelands moor. 130k triangles of stone, five times B's, for the least strange of the three.
- *B (split)* reads, as the concept artist found, as a field of standing stones on a lawn. The cut planes show only as steps in the near
  outlines. **The one impossible element does not read from the track or the gap view:** the 0.3 m slot under the spire is a black line
  with a paler band in it, the same weight as the texture's own dark veins, and at 30 m it is a seam. I could not see the moor through it
  in either frame. To be seen it needs to be bigger (a metre or more) or lit through by a low sun behind it.
- *C (drawn)* is the only one that reads as the panel from the wide view: the span between the two tallest is what says *broken land*, and
  the 42 m spires against the sky are the panel's spikes. I agree with the recommendation.
- *What all three lack against the panel:* the ground. OG-099's Shattered Ridge stands in grey broken rock and scree all the way to the
  foreground; ours stands on a smooth green moor with a hard 4 m texture, and the lower half of every wide frame is empty lawn. The stone
  itself carries a marbled texture (dark wandering veins, like camouflage) where the panel's faces are pale and split vertically. A scree
  floor between the stacks and a vertical crack pattern on the faces would do more for "as if the land itself were broken" than any
  choice between A, B and C.

**The strange folk (OG-054), all three now finished in L2.** Pictures: `docs/critic/2026-12-03-cast-fiontan-front.png`, `-cast-blathnat-front.png`,
`-cast-blathnat-face.png`, `-cast-veiled-front.png`.
- *Fiontán, the Clockwork Pilgrim* (98k triangles). From behind he reads as OG-054: the creel, the straw hat, the patched cream cloak over
  the red robe, the hem's gold. From the front three-quarter the cloak is the problem: it hangs as two flat cream boards down his sides from
  the shoulder to the ankle, standing off the robe with a gap beside the arm and a ragged notch cut out of the right board at the elbow. It
  reads as a sandwich board, not cloth over shoulders. The face is a smooth closed-eyed brass oval; the panel's construct has a riveted face
  and lit eyes (`D.mask 'construct'` exists in `people.js`; he wears `'brass'`). The staff's ring is cut by the default frame (S2941 says so).
- *Bláthnat, the Rooted One* (260k triangles, the most of any cast member by 2.6×). S2960's bark to the shoulder reads, and the shoulder's
  islands look grown, not cut. **To S2944's question: the face reads as a green mask set in a brown frame**, not a face growing out of bark.
  The bark stops at a hard line from the temple down the cheek, and the face inside it is a smooth woman's face tinted olive. The panel's
  Rooted One is a tree with a face in it; ours is a woman in green paint sitting under twigs, with ivy. A lower spare on the face (bark into
  the cheeks and brow, the eyes and mouth kept) is what I would try. The three birds are blue spheres with dot eyes, a register cruder than
  everything round them. The fringe's strands end in a hard stair-step line at the brow in the face view.
- *The Veiled Merchant* reads closest to its panel of the three: the cream mantle over the hood, the navy robe and its hem, the gold face.
  The mantle hangs as a stiff bell, with none of the panel's gold dots or the jewellery at the throat.
- *Across the three:* at full-body distance the Merchant's gold and Fiontán's brass read as the same smooth oval mask. Two of the five
  strangers sharing a face is a pity on a sheet whose point is five unlike things; the construct mask would separate them.

**Needs eyes, judged.** From the sheets: S2929/S2938/S2954 (the Mark: the pool is gone, the fells read blue; the stands I could not judge for
walking), S2943 (the turf reads as grass at night; the shimmer is a real GPU's), S2945/S2950 (the gate's ground, above: the heaps read as
slate slabs, not fallen outworks), S2951 (the surf reads at the strand, thin at the cliff), S2957/S2958 (the street, above; the ricks I did
not see). From the builder: S2941/S2947/S2952 (Fiontán's patches: two show in front, the back's all show and none is lost on the cream;
the walk I could not see), S2944/S2955/S2960 (Bláthnat: the face reads as a mask, above; the bark on the arms reads; a raised arm and a
big-bust body I did not try). Not judged: S2930, S2931, S2933, S2934, S2935, S2936, S2937, S2942, S2949, S2953 (rules and poses in play;
this was not a playtest), S2939 (a real GPU), and the QA sessions (S2932, S2940, S2946, S2948, S2956, S2959).

**Backlog notes.** None.

## 2026-12-04 — Riding: a horse bought at Dunmore's Bramble Hearth, ridden in the town, whistled, fast-travelled; ridden into Dunowen Camp until it bolted; its care paid (build s2306, read to Session 3002)

**The look against the art.** All eight views at High, `docs/look/critic-1204/` (`contact.jpg`), against `critic-1203`. Three moved, all
toward their panels; no view went backward.
- *Gatelands valley (Green Valley)*: far, unchanged. The panel's subject is a keep; ours is a hillside and a wood.
- *Gatelands street (stone and thatch)*: far, unchanged (waits on #2334).
- *Mark upland (Snowy Peaks)*: close, a step nearer. S2987–S2988's far range is now white peaks cut by dark ribs, the first time the
  skyline reads as the panel's mountains and not blue cones. The near heather (S2972) is a warm dark brown in place of yesterday's
  black, but it is still the same few hard-edged patches a third of the frame wide, and still the darkest thing in the view; at the
  sheet's size they read as burnt ground, not heather. The panel's darks are trees.
- *Aurenne harbour (Golden Hour)*: far, a small step. S2997's terrace walls show on the right of the town as pale bands climbing the
  hill. The town is still a low strip in the middle third and the panel's is a tall city filling the right half.
- *Gatelands west coast (Coastal Cliffs)*: close, the biggest step this week. S2979's rocks are at the water and S2980's surf rings
  them; the pale strand that was the frame's worst fault is now a rocky foreshore. The rocks are mid blue-grey, smooth and few-faced,
  and at the sheet's size read as a row of boulders laid along a beach rather than the shore breaking up. Still no sea keep.
- *Town at night*: close, unchanged.
- *Storm*: close. S2984's far curtains of rain hang from the lid and read (two dark streaks, left and centre). S2973's heaps still sit as
  separate dark puffs in the top third, smaller and softer than on 2 Dec but not run into the lid. Orange specks on the near hill
  (flowers at that light?) read as embers.
- *Gate at dusk*: close, unchanged in what reads; S2967's amber on the heaps is there at the edges.

The gap I would close first: **the Mark's near heather**, again. The far range is now the best thing in that frame and the foreground
undoes it; a near patch capped at a smaller size, or broken by the drifts, would leave the darks to the stand of trees on the right.

**What I played.** A new character, seed 1, three boots (two side by side). The quality was High for the pictures, the boot's for the rest.
- *Buying.* Dunmore, 10h, Ruairí at The Bramble Hearth. The topic sits fourth of eleven: *There's a Gatelands horse at 250 gold in the
  stable, if your road's long enough to want one.* With 0 gold: *250 gold, and you've 0. A beast is bought with the purse you have, not
  the one you mean to have.* With 400: bought, 150 left, the log line, and asked again: *You've a Gatelands horse at the door already…*
  The horse stood beside the door out of every one of the nine inns loaded (four in Dunmore) clear of solids; at Dunmore's Salt Hound
  three of eight points 0.8 m round it are solid, so its body likely touches a wall there (not filed). Seed 1's inn names repeat across
  towns: two Bramble Hearths, two Grey Herons, three Wandering Rams, one of each in Dunmore.
- *In the town.* The horse at the door reads well in the street (`2026-12-04-horse-at-the-inn.png`). Astride in third person the body
  sits the saddle, the club slung across the back (`2026-12-04-astride-dunmore-3p.png`). W three times and Shift: 1.7 m/s the whole way
  (the pad's walk, S2991), **but the gallop stays on and empties the bar in 12.5 s at that walk**; the HUD says *Gallop*. Filed. I rode
  straight out from the centre and the palisade stopped me at 89 m of the pad's 95, gait dropped to a stand, as it should; I never got
  out of the pad at speed, so the open-ground gaits are the suite's word, not mine.
- *The whistle.* 120 m east of the horse (in reach, green): *You whistle. Your Gatelands horse comes.* It came 15 m and stopped against
  something, and nothing said so. 400 m: *too far off to hear*, right. Filed the silent stop.
- *Fast travel in the saddle* to Caer Uaigneach, 681 m: 83 minutes (the walk's is about 170), arrived mounted, the horse under me, the
  eye at 2.5 m. **In first person the club is still held up in the right hand in the saddle** (`2026-12-04-after-fast-travel.png`);
  S2994 slung it in third person only. Filed for the bodies builder.
- *Dunowen Camp, mounted, 15h.* Rode in at a trot from 67 m and stood 8 m from the middle. Two of five came on. **The Captain's first
  blow took the horse from 120 to 48**, raw, as S3000 writes it; four seconds later the next took it to 0 and it threw me and bolted
  (*Your Gatelands horse throws you and bolts for The Bramble Hearth.*). Two arrows struck me for 11 each in the saddle (S3000 says
  arrows still land on you). So against a tier-2 Captain the beast lasts two blows; a Bandit's 20 (the devlog's figure) is not what a
  camp's leader hits for. Not filed: it is the page's rule, but the number is worth the designer's eye. The whistle then said *has
  bolted for The Bramble Hearth. It will be there at dawn.*
- *Dawn and the care.* The beast was due back at absolute minute 300. **That is not dawn.** The world's absolute minute count starts at
  0 when the clock starts at 6h, so `abs % 1440` is six hours behind the clock: a fresh boot taken to 8h by the game's own clock reads
  abs 120 and the horse's "dawn" falls at 11h the same morning. The market reads the same count: Vieux Marché's market is shut at 8h on
  its day and open at 14h and 19h, so it runs 13h–21h where `MARKET` says 7h–15h, and the calendar's day turns at 6h. Filed for the
  systems builder; it is older than riding, and riding is only its newest reader. The care itself: *In, and hurt. Its care is 15
  gold.*, paid, health 120. The care topic is keyed by the inn's name, so with the repeated names above it is offered at the wrong
  town's inn too (from the code and the names; I did not walk to Colman's Rest). Filed.
- No page errors in any boot.

**What worked.** The stable's Gatelander lines are good, and the poor line is the best of them. The horse at the door and the rider on it
read in a town street at High. Fast travel at half the minutes, mounted on arrival, does what the page says. The bolt is clear: one line
on screen, one in the log, and the whistle tells you where it went.

**Needs eyes, judged.** From play: S2989 (one tap a gait reads fine; the 2.5 m eye in town shows roofs and the street over the
palisade), S2990 (the innkeeper as seller reads naturally, fourth in the list; the beast at the door: clear at 8 of 9 inns), S2991 (the
pad's walk: right in Dunmore's 95 m, but the gallop runs on inside it, filed), S2992/S2994/S2995 (astride and slung in third person read;
the skirt I could not see at the picture's size; first person not slung, filed), S3000 (thrown on the bolt reads plainly; the 45%
horse: mine went from 120 to 0 in two blows, so it never sat at 45%), S3001 (the words: good). From the sheets: S2967, S2972, S2973,
S2979, S2980, S2983, S2984, S2987, S2988, S2997 (above). Not judged: S3002's shy (no wolves met), S2968, S2970, S2977 (not played this
run), S2993 (the Shattered Ridge is not on the sheets; my 3 Dec entry looked at it), S2961, S2966, and the bodies sessions on the
strange folk (S2963, S2965, S2969, S2974, S2976, S2981, S2986), and the QA sessions (S2964, S2975, S2985, S2996).

**Backlog notes.** The s2168 item *a camp of six at its own tier costs the reference player about 13 healths* has been measured (S2873)
and waits only on the designer's sheet; it could be struck from I and carried there.

## 2026-12-05 — The new look: the Wildbloom Fens in the game (OG-099), Qarara's harbour light by night, the tawny owl and the greylag goose (OG-142) (build s2346, read to Session 3036)

*The look against the art* (`docs/look/critic-1205/`, all eight at High; against `docs/look/critic-1204/`):
- *gatelands-valley*: far, unchanged. Still an open plain under a pale sky; the panel's subject is a ruined hold on a rise, and there is nothing in the frame to be its subject.
- *gatelands-street*: close, unchanged. The cottage reads; the panel's stone and moss are still a white render and a clean thatch.
- *mark-upland*: close. S3026's heather is broken by the drifts and frosted, and it no longer pulls the eye. What is still furthest: the peaks are a thin band on the horizon where the panel's fill the top half, and the near conifers are short dark stubs scattered on the snow, not a forest at the frame's sides.
- *aurenne-harbour*: far, the most changed view since yesterday. The harbour light (S3023), the campanile and two merchants' towers (S3013) give the town three heights over its roofs. The light is the brightest, tallest thing in the frame, and it stands in front of the church. The panel's city is still a mass that fills the right half and climbs a rock. Qarara is a strip of white boxes 140 m off. That is the town's size, which #2418 did not ask about.
- *gatelands-coast*: close. S3030's and S3034's umber reads: one dark brown rock from the foreshore to the stacks, warm in the light and blue in the shade. The sea keep is not in frame at all at this size. The strand still runs between the cliff and the water.
- *town-night*: far, unchanged. The square is lit blue and flat. The panel's night is warm windows and a hearth's orange against cold blue, and the game has almost no warm light in this frame.
- *storm*: close, unchanged. The orange specks are Firemoss (S3031), still there.
- *gate-dusk*: close, unchanged.

The one gap I would close first is still **town-night**: warm windows. The Qarara night pictures below show the same fault in a second town, so it is not one view's camera.

**What I did.** This was a new-look run (my 4 Dec entry was a playtest). The prototype pages added since my last new-look entry are the owl (`owl-shoot.mjs`, S3032), the goose (`goose-shoot.mjs`, S3036), the fens (S3005) and the harbour towers (S3008). I shot the owl and the goose on their pages. The fens and the harbour towers are in the game now, so I looked at them there, at High, rather than on their pages. I did not shoot the hair pages (S3003, S3029), because they need the MakeHuman pack built locally (`mh/`), and I did not build it. No page errors on any page or in either game boot.

**The Wildbloom Fens in the game** (OG-099, fourth panel; `2026-12-05-fen-way-noon.jpg`, `-fen-high.jpg`, `-fen-way-rain.jpg`). I went in through `wonderFensSite()` and stood on the boardwalk at points 40, 90 and 20 of its 314. Frames: 1.43 M triangles at noon on the deck, 1.70 M in rain, 1.91 M from 40 m up, all at High. That is inside the eight views' 0.6–2.4 M.
- The boardwalk reads well: planks, a post-and-rail on one side, lily pads, reedmace with brown heads. From above the way winds between islets the way OG-099's panel does.
- **The game's fen is mostly open water with few flowers.** At point 40, looking along the way, it is a lake: open water to the horizon on both sides, one reed bed on the right, a dozen loosestrife spikes far off. The prototype's B picture (`fens-b-way.jpg`) has dense reeds and loosestrife to both rails. At point 90 the flowers are there (loosestrife and yellow iris on the left islet), so it depends on where you stand. The panel is a flowered wetland; along much of the way the game shows a lake with a boardwalk. The test's 2,280 flowers over a 313 m way and 55% water is the cause. More of the way should run between islets than across open water.
- The trees are one round broadleaf shape, the same size, in a row along the horizon. Alder and willow do not read apart, and the row looks planted. From above they look like the round broadleaves in the valley view.
- From above, the islets' margins show S3005's rust-brown peat, which reads as bare mud, and a pale grey flat patch at the left foreground. I think that is shallow water showing the sky, but at that height it looks like a slab.
- At 19h30 (December) it is full night, and the boardwalk reads as a black band with nothing lit. That is right for an empty fen.

**Qarara's harbour light at night** (S3023's needs-eyes; `2026-12-05-harbour-night.jpg`, `-harbour-night-near.jpg`; 22h, clear).
- The lantern reads: a warm pale glow in the gallery, the brightest thing in the frame. It does not bloom too hard at High. Its 40 m light does nothing you can see on the water from 150 m: no pool on the sea, no reflection.
- The town behind it is dark. One lit wall by the quay, and no warm windows in the church, the towers or the houses. A port with a lit harbour light and dark houses reads as abandoned. This is the town-night gap again, in Aurenne.
- From the quay's foot (60 m), the campanile and both towers read as stone towers. The left tower's foot is hidden behind the terrace wall, so it seems to stand on the wall, as S3013 warned. At night that does not matter. By day, from the street, it is worth a look.

**Rain** (not a fault, an owed piece). In the fens at 8h and at Qarara at 13h, rain draws as round soft white dots (`mkPoints` with `softTex`, 0.12 m, in `85-world-sea.js`). In a still frame it reads as snow or drifting seed, and in December that is easy to mistake. The backlog already owes "the heavier rain on the new look's shaders" (card F3, *Weather that matters*). I did not file it again.

**The tawny owl** (S3032; OG-142's "an owl at night"; `2026-12-05-owl.jpg`, with the crag hawk above for comparison).
- From the side and full-figure it reads as an owl: upright, round-headed, brown, feathered legs. At about 0.4 m beside the 1.8 m figure, its size is right.
- **The facial dishes are the problem.** In three-quarter and side views they stand forward of the head like a pair of goggles, each with its own lathed rim and a gap between them. A tawny owl's disc is flush with the face, one heart-shaped plane split by the beak. On this owl the face is two cups mounted on a head. S3032's note says "a little as plates"; from my pictures it is more than a little. Rims of feather cards will not fix it. The dishes need to sit back into the head and meet in the middle.
- From the front, the folded wings stand off the body like arms held out (S3032's own note). At night, at play distance, that becomes the silhouette.

**The greylag goose** (S3036; `2026-12-05-goose.jpg`).
- From the side, standing, it reads as a goose: a long low body, a raised neck, short pink legs, all right. In flight from below and above it reads as a goose too: a long neck ahead, a 1.78 m span beside the figure, and a skein of these at dawn will read.
- **The bill reads as a carrot.** It is a bright orange truncated cylinder stuck into a fur ball the width of the neck. No forehead slopes down into it, and its colour is a saturated traffic-cone orange, where the greylag's is a duller orange-pink. In the two head shots it is the first thing you see. At a skein's height none of this shows; on a lawn by a farm it will.
- Walking from the side, the frame shows the same pose as standing (cell 5 matches cell 1, apart from the shadow). The walk may have been caught at its rest phase; I did not step it.
- The ragged edge where the fur meets the bill is visible as white flecks.

**Needs eyes, judged.** From pictures: S3005 (the fens against B: it reads as B at the prototype's spot and as a lake elsewhere, above), S3008/S3013/S3023 (the towers and the light read; the light does not bloom too hard; its fire has no pool on the water; the town round it is dark), S3026 (mark-upland: close, as said), S3027/S3031/S3034 (gatelands-coast: the rocks and cliffs one umber now; keep not seen), S3032 (the owl: the dishes, above), S3036 (the goose: the bill, above). Not judged: S3003 and S3029 (the hair; the pack not built here), S3004, S3006, S3010, S3011, S3015, S3016, S3017, S3021, S3028 (riding's sessions; none of them was in a picture this run), S3019 (the Mouth's door), S3020 (Qarara's church yard; I did not walk to it), and the docs and QA sessions (S3007, S3009, S3012, S3018, S3022, S3024, S3025, S3030, S3033, S3035), which have nothing to look at.

**Backlog notes.** Nothing new.

No proposals this run.

## 2026-12-06 — The jump points as a player meets them: caught at Clodagh's strongbox, supper at The Bramble Hearth, Dunowen Camp's Captain, the opening (build s2386, read to Session 3079)

*The look against the art* (`docs/look/critic-1206/`, all eight at High; against `docs/look/critic-1205/`). Nothing moved since yesterday:
the largest change is the coast's (6% of pixels by more than 20 levels, the surf and the clouds), and every other view is under 1.5%.
The night-light sessions since S3036 (S3039–S3040, S3045–S3049, S3067–S3068) were already on main for yesterday's sheet, or they light
towns this frame does not show.
- *gatelands-valley*: far, unchanged. A plain and a wood under a pale sky; the panel's subject is a ruined hold on a rise, and the frame has none.
- *gatelands-street*: close, unchanged. The cottage reads; the render is white and the thatch is clean where the panel's are stone and moss.
- *mark-upland*: close, unchanged. White peaks on the skyline, the snow and the heather right; the panel's forest at the frame's sides is still a scatter of short dark stubs.
- *aurenne-harbour*: far, unchanged. The harbour light and the towers give Qarara three heights, but the town is still a strip at 140 m where the panel's city fills the right half.
- *gatelands-coast*: close, unchanged. One umber rock from the foreshore to the stacks.
- *town-night*: close-to-far. I read it warmer than yesterday's entry did: the hall's and the church's windows are amber, the posts throw warm pools on the cobbles, and the sky is a dark blue with stars. What is still furthest from the panel is fire, a brazier or a hearth's glow in a door, and S3074 has put that to Michael as a question.
- *storm*: close, unchanged.
- *gate-dusk*: close, unchanged. The view rendered after all eight in order with every ring lit (905 draws), so the anchor fault of 27 Nov (backlog I) did not show this run.

The gap I would close first is still town-night's fire, and it waits on S3074's decision. Of the views that need no decision, it is
gatelands-valley's missing subject.

**What I did.** This was a playtest run (yesterday's was the new look). The jump points landed this week (S3055–S3064, S3078), so I
played the game through them, as Michael will: `?jump=<id>` in the harness, then a short script that plays from there. Each
jump reached play on software GL in 78–125 s (`start-crypt` in 7 s), past the title and the creator, with its banner and question up.
Seven boots, no page error in any.

**Caught at a strongbox, Dunmore** (`crime-dunmore`, 14h). You stand at Clodagh's Goods' strongbox with six picks. E opens the lock
panel (*A strongbox — a good lock*, 4 pins). Clodagh sees you at the first press, so the pick never starts: *Clodagh saw you pick the lock*,
a 25-gold fine, and a guard sent from the street (Fionn, 36 m off). Indoors, by the room's own clock, Fionn walks in 38 s later (30 s
before he sets out, then the walk) with *Stand a moment. There's a fine of 25 gold owed in Dunmore, and it won't pay itself*. The fine
pays, or *I'll not pay* means a fight. `docs/critic/2026-12-06-crime-dunmore-guard.jpg`. All of it holds together and reads plainly.
Two things for the jump, not bugs. (1) Its question promises "the guard, the fine and the stocks"; the stocks come only after refusing
and losing a fight to below 30% health, a minute or two of play the link does not set up. (2) 38 s standing in a shop with nothing to
do is a long wait in a jump; a player who does not know a guard is coming will leave first. A note on my own harness: `g.spin` ticks only
the open world, so a room's clock has to be driven through `tickInterior`. My first two runs said "no guard comes" for that reason, and
they were wrong.

**Supper at The Bramble Hearth** (`inn-room`, 19h30). Ruairí stands behind the counter 5 m off. E opens his topics (twelve, *Fire's lit.
Take a seat.*). *Something to eat and drink?* opens his stock: Hot Stew 13, Mulled Cider 17, Fish Stew with Butter 19, Oat Ale 11,
Road Rations 10, Oats 2, Apples 2 (`2026-12-06-inn-stock.jpg`). *A bed for the night?*: *There's 4 guests in tonight. A room is 11 gold
— the middle front room on the second floor*. The jump's own question (does E always take what the reticle is on) I could only half
judge: E on the keeper took the keeper.
**A fault**: every meal and drink in the stock wears the potion's purple 🧪 badge and is called *Potion*, though Hot Stew carries its
own 🥣 (`iconHTML` gives every `type:'potion'` the flask). Filed in section I.

**Dunowen Camp, armed** (`camp-dunowen`, 15h, level 6, the heavy kit of tier 3, an iron sword, 205 health). I played it badly on
purpose, as a first-time player might: walk at the Captain and swing, no block, no parry, no roll. Three runs, two of them logged hit by hit.
- The pack woke, and **only the Captain came to me**. The other four (two Bandits, two Archers) held at 18–34 m for the whole fight.
  S3069's one blade's turn at tier 2 works, and from the ground it reads as the others waiting their turn. The archers did not shoot in
  70 s at 22–28 m. That may be the turn rule too; I did not check whether it should hold archers back.
- The Captain kept his shield up, and my swings landed for about 1 a blow (109 → 98 in some sixty swings). That is the shield doing its job.
- He killed me in three blows: a heavy for 120 (with *You are knocked off balance!*), then 62, then the last 23. His plain blow samples at
  56–62 against my armour, 0.29 of my health. I traced it before calling it a fault, and it is not one: `BLOW_SHARE` is a sixth for an
  *ordinary* foe (`dmg` 7), and the Captain's table carries 13, about twice that. So by the numbers he is meant to be a two-blows-for-one
  leader. As felt: a heavy that takes 59% of a full health bar is the moment a new player puts the game down, unless the tell before it
  is unmistakable. Headless I could not judge the tell. The jump is the right place for Michael to judge it (`camp-dunowen`).
- `docs/critic/2026-12-06-camp-captain.jpg`: the Captain at arm's length, helm, red beard, round shield, the camp's tents and its ring of
  stones behind. He reads as a person in front of you.

**The opening** (`start-crypt`). Ready in 7 s. The intro text (*Stone above. Stone below.*) is up for its full length, so a still at
4 s shows only text: fine, by design. The stock warrior holds the Wooden Great Club (the archetype's `defaultWeapon`), and so do the
level-3 jumps. In the shop and the inn its first-person head stands upright on the right and covers about a third of the frame
(`2026-12-06-inn-keeper.jpg`; the crime picture too). Outdoors with a sword it is fine. A jump into a room might start with the weapon
sheathed (H), so the room is what you see. That is the jump's setup, not a fault.

**What worked well.** The jumps themselves. Seven links, seven arrivals, every one at its spot and hour. The crime system's chain, from a
witness to the fine to a guard who knows the sum to a choice, is clear and in the canon's plain voice. The inn's keeper talks like an
innkeeper.

**Needs eyes, judged.** From my own play: S3064 (`crime-dunmore`: the keeper is 0.7 m off and sees you at the first press, as its note
says; a quieter start would test more of the rule, and I agree it should), S3069 (`camp-dunowen`: one blade at a time reads as waiting
your turn, not as politeness; I cannot judge the tells headless), S3071 and S3075 (the inn's meal at 13 for Hot Stew; the seed's price is
#2499, Michael's). From the sheets: S3039–S3040 and S3049 (town-night, above). Not judged: the jumps I did not open (`riding`, `rail-hop`,
`sailing`, `animals`, `lair-master`, `lair-dragon`, `lockpick`, `gate-first`, `spirit-stag`, the look's places); the birds' sessions
(S3041, S3042, S3047, S3052, S3072, S3079: prototype pictures, not in play); the owl in the wood and its call (S3048); the sea's bed and
the diver's stone (S3044, S3050, S3065); the seasons sessions whose effects wait 112 days (S3070, S3076, S3077); and the QA and budget
sessions (S3043, S3053, S3062, S3073), which have nothing to look at.

**Backlog notes.** Nothing new.

No proposals this run.

## 2026-12-07 — The new look: the Eldertree Vale (OG-099, #2529), the Veilwood in the game, the geese and the owl at their jumps (build s2421, read to Session 3124)

*The look against the art* (`docs/look/critic-1207/`, all eight at High; against `docs/look/critic-1206/`). The Night and Storm panels are S3093's
corrected crops now, so those two rows read against a different picture from yesterday's.
- *gatelands-valley*: far, unchanged. Open plain under a pale sky, and nothing in the frame to be the panel's ruined hold.
- *gatelands-street*: close, a little nearer. S3094's wear shows as grey patches in the limewash and a greyer thatch. At this range they read
  as dirt on a white wall, not stone. The panel's wall is stone all over (white stays by #280).
- *mark-upland*: close, nearer. S3084's snow-pine copses are the change you see first: a dark band of spires across the middle distance on
  both sides. The peaks are still a thin band on the horizon where the panel's fill the top half.
- *aurenne-harbour*: far, unchanged.
- *gatelands-coast*: close, unchanged.
- *town-night*: close (far yesterday). S3104's torches put warm light under the arcade's arches on the left, and the fire basket is a point
  of orange in the square. Against the corrected panel the gap is now how much fire there is: the panel's lower third is full of lit windows
  and fires, and ours has one arcade and a dot.
- *storm*: close, unchanged. Against the true Storm crop, the panel's subject is a lit town under lightning, and our frame is open land under
  rain. That is the view's choice, not a fault.
- *gate-dusk*: close, unchanged.

The one gap I would close first is now **gatelands-valley**: it is the one view still far with nothing on the way to it, and its subject
(a hold on a rise) is missing outright. Town-night has moved off the top of the list.

**What I did.** A new-look run (my 6 Dec entry was a playtest). The one prototype page added since my last new-look entry is the concept
artist's Eldertree Vale (`eldertree.html`, DECISION #2529); the hair and goose pages are bodies work already pictured by their sessions
(S3087's `hallux-3087.jpg`, S3092's `sleek-3092.jpg`), and I took their pictures as read. I shot the vale myself from above in B and C, and
B's wide view, without people (the `mh/` pack is not built here). Then I opened three of this week's look and animal jumps in the game at
High: `veilwood-chapel` (S3120, S3123), `gaggle` (S3111) and `owl-perch` (S3081, S3087). No page error on any page, boot or jump.

**The Eldertree Vale against OG-099's first panel** (`docs/art/_full/OG-099.jpg`, top left; `2026-12-07-eldertree-b-wide.jpg`, `-b-far.jpg`, `-c-far.jpg`).
- The panel is gold: backlit, a warm haze, the arch glowing round its opening, the trees' bark lit warm on one side. B at the path is a
  green-grey wood with white sky through the gap. The shafts read and the arch reads (7 m span, 6.7 m crown, against people of 1.6–1.8 m: the
  right size for a gateway), but the light is a summer noon's, not the panel's late gold. C has the colour and B does not.
- From above (`far`), B's ten elders cannot be found. Their crowns (28–47 m across) sit at the common oaks' height, and the vale is one
  even canopy of round heads; the glade is a gap with a few shafts. In C the elders stand a head over the wood, and you can see the vale has
  old trees in it from the hill. If the vale is to be seen from a distance as "older than any kingdom", B's elders need to break the canopy
  somewhere, even if only the arch's elder does. That is an argument for #2529, not a fault, and it is Michael's to weigh.
- Near: the elders' bark is a flat vertex colour (owed, the entry says so), and against the textured arch it reads as plastic. The ferns are
  sharp low-poly stars, the same in all three options; the panel's floor is soft and flowered.
- Numbers: B 2.65 M triangles of place in 31 draws; the `far` frame drew 6.26 M in 74 calls, 599 ms for one frame on software GL.

**The Veilwood at its jump** (`veilwood-chapel`, 19h30, `2026-12-07-veilwood-arrival.jpg`). Ready in about 4.5 minutes here (the jump's own
loading, on software GL). It reads as OG-099's haunted wood: white dead trunks leaning, a band of mist lying low over the dell, the chapel
with its cold green-white window at the centre of the frame, and wisps as small points across the mist. It is still a place you would walk
into. Two notes. First, at 19h30 in December the sky is full night, with stars, so the jump called "at dusk" shows night; S3120's own
pictures are the same. Second, one wisp at the right of the frame draws as a white disc about 30 px across, much brighter than the rest; at
night it reads as a lamp. The first frame's right third is also the great club, dark against the dark: S3117 sheathed the room jumps only.
Not judged: whether the wisps' drift (S3123) is the right pace. In a still I see positions, not motion.

**The geese at their jump** (`gaggle`, noon, `2026-12-07-gaggle-arrival.jpg`). Filed in section I. You arrive on a hilltop at y 97. The five
geese graze 31–40 m off but 17–24 m lower, below the brow of the hill, and none is in the frame even when I turn the eye straight at one.
Three Wolves lie asleep 21–30 m off, between you and the geese, and a Deserter and a Greater Deserter stand 50–56 m off. Nothing woke in
35 s of standing still. To answer the jump's question (do they rise as one when you walk at them?) a level-3 player walks into a pack.
From the hill, the view is wide: a town on a lake, and a dark field of boulders between the trees and the water that reads as scree laid
flat; I did not chase what it is.

**The owl at its jump** (`owl-perch`, 23h, `2026-12-07-owl-perch-arrival.jpg`). Filed in section I. On arrival the owl is not on its branch:
its mode reads `fly`, `perch` false, 1.9 m from you at your own height, and over 35 s of real time it drifts out to 7.9 m and never perches.
The frames were slow here, so the speed means little; the state does. At 23h under the spruces the frame is near black at High, and even
on its branch an owl 22 m off would be hard to see. A Bandit Captain and two Highwaymen sleep 48–54 m from the spot.

**What worked well.** The town-night fire: the arcade under its torches is the first warm light the night view has had that reads as fire,
not a lamp. The Veilwood: the mist, the dead trees and the window come together as one place, and at night that is right for it. The
Eldertree's arch is a good ruin, and the riding elder's roots over the wall are the best idea on the page.

**Needs eyes, judged.** From my own look: S3084 (Mark copses: close, the moor still reads open between them), S3094 (worn limewash: reads as
dirt at the view's range), S3104 (town-night: close), S3120 (the Veilwood reads as its panel at night), S3093 (the corrected Night and Storm
panels are in the sheets now). Filed, not judged as asked: S3081/S3087 (`owl-perch` arrives with the owl in flight) and S3111 (`gaggle`
stands behind the brow, by wolves). Not judged: S3123's wisp pace and S3125's grazing (motion; S3125 is not on main), the skirts (S3098,
S3102, S3110, S3115, S3119: walking townsfolk seen from behind), S3121's lowered swords (not on main when I looked at the camp last), the
inn's food words (S3080, S3124), S3096's camp waking whole, S3097's seed yield, S3118's Inisowen shore, and the QA and suite sessions
(S3088, S3098–S3101, S3105–S3109, S3112–S3114, S3116), which have nothing to look at.

**Backlog notes.** Nothing new.

No proposals this run.
