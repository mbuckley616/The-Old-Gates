# Daily digest

Written by the producer once a day, after 12:00 UTC. Newest last.

## 27 Sep 2026

**Landed on main since yesterday.** The crime system in four parts (town locks and strongboxes, witnesses and favour, guards, the Church and the factions; sessions 155–158). The look builder's prototypes up to session 165 (wolves, plants, boats). The systems builder's first six sessions (166–171): the night watch, indoor witnesses who need a line of sight, a theft fined 50 plus the goods with the cells taking the stolen gold, the town's price at the counter, lockpicks for sale, and the yield in the guard's own name. Also your design brief and the designer's skills-and-perks page. The build is s171.

**Waiting on you.** Nothing: all eight decisions are answered.

**Waiting to merge.** Systems session 172 (one name per shop, inn and keeper in a town) and the look builder's sessions 166–184 (wolves, plants, ships, spider, boar, bandits, skeleton, the risen dead, wraith, dragon, goblins and kobolds in the game; a house prototype). Each merges cleanly onto main and CI is running on both. They collide only on the build tag, one backlog line and the devlog, so systems goes first and the look branch takes main after.

**Blocked.** Nothing. The two builders' duplicated section-I fixes were reconciled on the look branch at 19:33 UTC, keeping main's versions.

**Critic.** The night was free: two guards, nobody near the shops, 868 gold in one night. The watch that answers it is on main.

**Designer.** Skills and perks answered (Morrowind's book, mindful of Oblivion Remastered's levelling); combat is next.

**Quest writer, concept artist.** First runs tonight (21:00 and 03:00 UTC).

## 28 Sep 2026

**Landed on main since yesterday.** The systems builder's sessions 172–175: one name per shop, inn and keeper in a town; attributes a small buff on damage (1% a point); fists, with every slot allowed to be empty; shots leaving from the hands in third person. Also the concept artist's parchment interface page and your answers on the last box creatures, the caravan attack and the weapon kit. The build is s175.

**Waiting on you.** Twelve decisions: the rocks, the road coach and the shark, the first-person weapon, the picked herb, cloaks and hair, shading in the townsfolk's creases, the third-person swings, wealth in clothes (all look prototypes), coach tickets, how Ashenmoor burns in Q7, the Compact's tithe and the League's duels, and combat.

**Waiting to merge.** The look branch (93 commits, sessions to 254, build s236) merges cleanly; its CI is running now. It goes first: it brings the six-shard CI the others need. The systems branch (sessions to 245) then needs main merged in; it conflicts with the look branch in the code and the docs. The critic, designer and quest writer branches are docs only.

**Blocked.** Nothing open.

**Critic.** Portclare and Dunmore at s175: shop signs name the wrong keeper, a night guard sticks behind Clodagh's Goods, an unwalled town has no guard by day, and keepers and guards still share names.

**Designer.** Combat: tightened, Elden Ring's, or directional; recommends B.

**Quest writer.** First run: three dialogue findings on main and a draft, The Seventh Niche.

**Concept artist.** The parchment interface page, nine screens; you chose A.

**Roadmap.** 79 of 120 stories done; this week the look branch put the bridges, walls, harbour, fort, signposts and camps on the kit, and the systems branch made saves and towns survive a rebuild.

## 29 Sep 2026

**Landed on main since yesterday.** Nothing yet — main still sits at build s253 (8c0d74a), unchanged since yesterday's digest; six branches are queued to merge.

**Waiting on you.** One decision: what Fortune's "+1% loot quality" card line actually does (issue #64).

**Waiting to merge.** auto/backlog (Sessions 333–337: interior shells and chimney smoke prototypes, the black sail's flag) is approved and CI green — Claude merges it first. auto/producer, auto/critic, auto/quests, auto/concept and auto/design are all docs-only and green. auto/systems (Sessions 176–341: the Boon of Renewal, Charisma's barter, quest-gold and buff-stacking fixes) just pushed a new head; CI is running.

**Blocked.** Nothing beyond ordinary CI waits.

**Critic.** Five findings from 40 minutes on main: the coach's wrong boarding line, the mayor's stale investment offers, no autosave in the open world, a missed bedroll prompt, and one bug already fixed upstream.

**Designer.** Magic's shape answered (B, words of the deep tongue); folding in Michael's note for a main-quest sigil questline next.

**Quest writer.** Reviewed ~110 new strings; drafted The Shrines Remember (third-prayer boons).

**Concept artist.** Furniture inside homes and inns, built from the kit — draw calls cut by more than half in both.

**Roadmap.** Roughly 116 of 150 stories done, most of them this week. Combat and equipment moved the most (the Boon of Renewal and Charisma's barter both built); look and feel gained two fresh decisions (interior shells, chimney smoke) ready to build.

## 30 Sep 2026

**Landed on main since yesterday.** auto/critic at 2df57a3 as 3651f82 (the arrows/resale money-loop fix, s321); auto/backlog at 4ab9a6c as 2c18a2b (look sessions 275–343: church/keep hall shells, forts smoking, chimney smoke by hearth hours, sails trimmed to a wind, town gate, 43 decisions built in). Michael also pushed two CI/settings fixes and the split-plan doc straight to main.

**Waiting on you.** One decision: does `join.py` (the split tooling's way back to one file) stay in the repo once switch-over day passes? A, keep it one release then drop it, recommended.

**Merging.** auto/producer's own green docs head (362226a) queued; its next edit (adb8564, this run's queue write) queues in turn.

**Done.** Wrote four of Michael's answers to decisions.md (Hesket Rowe, the spellmaking page, survival & alchemy, the strongbox sight cone) and closed their issues; queued and landed auto/critic and auto/backlog; opened a decision card and Slack post for the split branch's join.py question; corrected the roadmap's split epic (the freeze/merge step was wrongly marked done) and closed out look-and-feel (53/53 stories) as the first fully-done epic.

**Team.** Systems builder — Session 368 built the strongbox facing-cone fix (Michael's B, issue #73), merged main, CI running on the new head. Look builder — section H has no item left, standing down until a new look item lands. Fable — opened PR #74, backlog K step 1 (split.py/join.py tooling), CI running.

**Blocked.** Nothing beyond ordinary CI waits (auto/systems and auto/split both mid-run).

**Roadmap.** 128 of 160 stories done, up from roughly 116 three days ago. Look and feel (H) is the first epic to close in full.

## 1 Oct 2026

**Waiting on you.** Approve auto/backlog (PR #82: first-person fist, bare body, guard armour by town wealth, armour-kit build; CI green 9/9) and auto/systems (PR #84: the duel-below-level-5 fix, keepers routing round shop counters; CI 8/9, one re-run in progress).

**Landed on main since yesterday.** The split cutover — index.html into 33 js/ files, build s342 (7733a5b); quest writer run 4, dialogue review and The Spire Held draft (35998f1); the sailing wear-and-mend design proposal (1c541f5); concept's furniture-in-interiors (ab042f9); the critic's s342 report and producer housekeeping (e82fd23).

**Merging.** Nothing queued.

**Done.** Wrote Michael's six answers (the fist, bare body, guard armour, sailing, cargo trading, trackpad lock-on) to decisions.md, closed issues #80/83/85/87/88/89, replied in each Slack thread; confirmed auto/backlog green 9/9 and auto/systems 8/9 (one re-run on a timing-flake-looking failure unrelated to its diff); closed out the critic-fixes epic, 24/24; no STUCK issues, nothing new for the inbox.

**Team.** Look builder — Session 388, a CI fix only (snowrepaint's cost check, q7world's timeout). Systems builder — Sessions 386–387, the duel and the keeper-counter fixes; the producer merged main into the branch after it went unmergeable.

**Blocked.** Nothing beyond ordinary CI waits.

**Roadmap.** The critic-fixes epic closed in full, the second after look and feel. Roughly 155 of 175 stories done, up from 128 of 160 three days ago.

## 2 Oct 2026

**Waiting on you.** Nothing today. Both code branches are green but conflict with main in two docs files; their builders merge main next run, then each card turns ready for your Approve.

**Landed on main since yesterday.** Systems sessions 382–401 (9b6232d): the punch lands, duel and counter fixes and more. Look sessions 394–410 (d7ba1c7). The merge queue retired; the producer now merges through GitHub (a5875da). Concept's counter and chest on the parchment (6edf854). Quest writer run 5 and its draft, Back to Their Bread (f507988). The designer's platforming page (311d9a8). The critic's s360 report (4bbc887). Build s360.

**Answered.** Platforming B (hand-built jump, mantle and falls first, then generated places) and the beasts' deaths C (a ragdoll on the wolf's joints), both written to decisions.md.

**Team.** Systems builder: Sessions 423–426, the duel test on fixed ticks, inn keepers' room directions, the priest's tithe, three of the critic's bugs. Look builder: Sessions 414–422, the unarmed guard, ragdoll deaths, the beasts' prototype.

**Blocked.** Nothing beyond the docs conflicts above.

**Roadmap.** 147 of 193 stories done; five new stories under way on auto/systems (inn rooms, tithe, three critic fixes).

## 3 Oct 2026

**Waiting on you.** Start the Fable card "Keep the door open for co-op: two saves and the rules" on the control room (your A on online play). Systems sessions 431–448 return for one more tap after the systems builder merges main this morning.

**Landed on main since yesterday.** Systems sessions 404–429 (8ca3e23): fall damage, the duel and counter fixes, the priest's tithe. The Fable rivers, 430–433 (df59d46): ranges ringed round basin lakes, named rivers, sixteen a ship can sail, quays. Look sessions 414–435 (f823295): the unarmed body in third person, ragdoll deaths for foes, wolves, boars and bears. Docs: the books-and-notices concept, the online-play page, quest writer run 6, the critic's river-quay playtest. Build s372.

**Answered.** Online play A (the door kept open, nothing networked) and the lake-locked places A (moved to the shore); both written to decisions.md.

**Blocked.** Your approval of Systems 431–448 (f73ff2d) no longer merges after the look sessions landed: one test line both builders edited. The systems builder merges main next run.

**Team.** Systems builder: the 43 places to the shore next. Look builder: nothing left in H. Critic: a storm crossing under sail.

**Roadmap.** 165 of 196 stories done (161 yesterday); ragdolls and the unarmed body closed, online play answered, one new story for the lake places.

## 4 Oct 2026

**Waiting on you.** Three decisions: unblock main (A, the builders make the slow tests wait), an exhausted power attack breaking a guard (A, it doesn't), and the journal and calendar (B, a calendar the world keeps). One Fable card to start: break up 80-world.js. Both builders are waiting on it for the co-op ids.

**Landed on main since yesterday.** Fable 456, the co-op door (6c9e3da): every save is two rows, character and world, with a World export. Look 453 (tests only). Quest writer run 7, the journal-and-calendar page, the creator question. The build is s374.

**Blocked.** Main's CI has been red four runs running on tests that wait a fixed time. Systems 431–475 (93c73b6) carry the fixes, and their CI is running now; if green, the card comes back for one more tap. Your approval of 3f64ae8 no longer merges. Look 466, 469 are red on a third such test, export. The look builder takes it next run.

**Team.** Systems builder: seeded loot rolls, and the critic's three bugs fixed (a bought ship faces the sea, saves name their place). Look builder: nothing left in H. Critic: raise a sunk ship, then the ram.

**Roadmap.** 167 of 197 stories done (165 yesterday). Two stories waiting on you: the calendar and the spent guard break.

## 5 Oct 2026

**Waiting on you.** Five decisions: the calendar's era (A, years of the Peace), capes and cloaks (B, one small virtue each), the barber's fee (A, an inn room's price), the dragon's size (B, 4.5), and unblocking the design proposal (A, merge it). Two merges: Look sessions 512–529 and Systems sessions 485–511.

**Landed on main since yesterday.** Systems 431–483 (d8ad150). Look 466–483. The Fable world-file split, 484 (3c0d9f1): the world in nine files. The mesh inspector, 492–494. Look 505–506, the barber prototype (ad6cd24). The rest-and-rising concept, quest writer run 8, two critic playtests. Build s418.

**Answered.** Rest and rising A, the barber and dyer B, unblock main A.

**Blocked.** Main's CI is red on 7835cfd, a docs-only merge, on one test (sailtrim); its one re-run is going. The newer Systems head (513–533) is still in CI.

**Team.** Systems builder: waits on the calendar's names and the fee. Look builder: the ghoul's limp, hands on held weapons, the goblin. Critic: the town barrels, raising a sunk ship.

**Roadmap.** 174 of 215 stories done (167 yesterday); your inspector notes and the spent guard break are under way; four stories wait on you.

## 6 Oct 2026

**Waiting on you.** Five decisions: unblock main's red CI (A, treat interiors and yardplay as flakes), unique artifacts (B, the Makers' six tools), the dungeon's stairs (A, stone newel), the dungeon's passages, and the forts' interiors. Two merges: Look sessions 534–589 and Systems sessions 564–580.

**Landed on main since yesterday.** Systems 485–563 (e425d1d). The Journal concept prototypes. Quest writer run 9, First Words drafted. The critic's Giving in Coeur de Vie (s455). The unique-artifacts proposal. Build s455.

**Answered.** The old gates' look A, the swinging blades A, two houses of one name A; all three built overnight.

**Blocked.** Main's CI is red on 3152db7, a docs-only merge (yardplay); the decision above settles it. Systems 585–595 are still in CI.

**Team.** Systems builder: the critic's five s455 bugs and far quest marks done; next, yardplay. Look builder: waits on the stairs, passages and forts. Critic: the Giving walks to the gate, a proposal.

**Roadmap.** 176 of 226 stories done (175 yesterday on the larger count); the world map's sharpness and quest marks are under way; five stories wait on you.

## 7 Oct 2026

**Waiting on you.** Five decisions: the wolves and the cave bear (A, all of it), foes' chase speed and sight (A), lockpicks as loot (A), the ship in hand's dial (B, two new hulls), and unblock the design docs (A, merge anyway, docs only).

**Landed on main since yesterday.** Look sessions 534–589 and 598–611 (build s476): the stone newel stair, three new fort shapes, fort furniture solid only on its own floor. The wolf-and-bear prototype. Quest writer run 10, the Makers' Things. The critic's three forts (s476). The unique-artifacts proposal and the Giving playtest.

**Blocked.** Systems 564–628: the approved b37e86b no longer merges; the builder's new head 66dfbe1 is in CI and needs main merged in (backlog.md only). Main's CI went red on shard 1 (lod) after a docs-only merge; one re-run is going.

**Team.** Systems builder: the critic's s476 bugs fixed (S624–628); next, chase and lockpicks once answered. Look builder: the wolves on your answer; the Crypt's mound. Critic: a lair next.

**Roadmap.** 185 of 239 stories done (176 of 226 yesterday); three critic bugs under way on auto/systems; four stories wait on you.

## 8 Oct 2026

**Waiting on you.** Two decisions: the cutter's and the caravel's own hulls (#202, A recommended) and wolves staggered by every second greatclub swing (#206, A: raise the posture floor to 18). One merge: Look sessions 643–647, which fixes the two tests that kept every branch red.

**Landed on main since yesterday.** Look session 632 (build s477): the wolves' fiercer face and new sizes, the cave bear. Quest writer run 11, the Makers' Things second run. The critic's guild commission at Vieux Marché. The HUD and save-register concepts, with your answers on #198 (A) and #199 (B). Main's CI is green again on ba12f5b.

**Blocked.** Systems 564–655: four runs in a row were cut off at GitHub's 60-minute limit; the builder split CI into twelve shards (S652) and the new head 7c53d67 is in CI now. A fresh card goes up when it is green.

**Team.** Systems builder: the critic's four s477 bugs fixed (S648–651), a picture in each save, Told filed by person and place; next, the posture floor on your answer. Look builder: the hulls on your answer, then nets and stowage once systems lands. Critic: a lair next.

**Roadmap.** 186 of 247 stories done (185 of 239 yesterday); four critic bugs under way on auto/systems; two stories wait on you.

## 9 Oct 2026

**Waiting on you.** Four decisions: the pause menu on Esc (#208, B: the leaf plus a challenge setting), the war hammer's one-swing stagger (#211, A: raise the floor to 19), what guards the Root (#214, A: the Empty Weaver) and handing a guild task back (#217, A: a no-cost topic). One merge: Look sessions 665–668, the Mark's cutter and Aurenne's caravel on hulls of their own (c4b51b5, CI green).

**Landed on main since yesterday.** Look sessions 643–661 (fc16622). The pause-menu concept (#209). Quest writer run 12, the Root's six rooms. The critic's Mages' Guild at Ironhaven (s480). Main's CI is green on 59e2555.

**Blocked.** Systems 564–675: red on 7b76cf8, where thresholdname and stairrail still fail and the new deathplace test fails too; the builder's next run (about 09:00) owns the fix, then a fresh card goes up.

**Team.** Systems builder: the critic's four s480 guild bugs fixed same day (S672–675); next, the three red tests. Look builder: the hulls wait on you; nets and stowage after systems lands. Critic: a lair next.

**Roadmap.** 186 of 252 stories done (186 of 247 yesterday); four new critic bugs under way on auto/systems; two stories wait on you.

## 10 Oct 2026

**Waiting on you.** Three decisions: the world map sharp at every zoom with your quests on it (#220, A: numbered seals), witnesses in the street (#222, B: guards see all round, townsfolk by their cone) and what a lair cavern's master is (#225, A: the lair's own beast). Two merges: Systems sessions 564–692 (996368b, CI green) and Look sessions 676–687, the hearth that goes cold until the Mages' task is done (9ef5a55, CI green).

**Landed on main since yesterday.** Look sessions 665–668, the cutter's and caravel's own hulls (c4b51b5). Your answers on #208, #211, #214 and #217. The world-map concept (#221). Quest writer run 13, Asked in Passing and Findings 21–24 (#223). The critic's lair playtest at Carrigowen (#224). Main's CI is green on 7c81b8e.

**Blocked.** Nothing. The look branch's newest head (e1627df, the pause leaf on Esc) lost one shard to the hour limit; re-run this morning.

**Team.** Systems builder: seven of the critic's eight lair bugs fixed (S694–701), CI running; next the master's body after #225. Look builder: the pause leaf and its settings sheet. Critic: the cavern door 46 units out is still open.

**Roadmap.** 187 of 260 stories done (186 of 252 yesterday); seven new lair stories, six under way on auto/systems, one waiting on you.

## 11 Oct 2026

**Waiting on you.** Three decisions: Portclare's cut to the quay (#236, A: a dry-stone wall), the climb up a boarding net (#237, A: hand over hand), a householder at night (#240, A: asleep in bed 23h–5h). Two merges: Look sessions 704–731, the world map sharp with your work on it as seals (48a0d2f, CI green), and Systems sessions 728–730, how a town really is, in each people's voice (735aef9, CI green).

**Landed on main since yesterday.** Look sessions 676–693 (dc7b2d9). Systems sessions 564–722: witnesses by their cone, a lair's own beast as master, hoard metals by tier, the doubled glade, the lock's 150 ms floor (a2f4144). CI in twelve shards, so main's check finishes inside the hour (64edef4). Quest writer run 14, six more errands and Findings 25–27 (#235). Main's CI is green on a2f4144.

**Blocked.** Nothing on you. The systems branch's newest head (d43c4ae, Sessions 732–734) is red on its own new boss-bar test; the systems builder's next run. The critic's and concept artist's docs PRs wait on Systems 728–730, which fixes the test that keeps them red.

**Team.** Systems builder: four of the critic's five burglary bugs fixed (S732–734), the fifth waits on #240. Look builder: the quay wall and the net climb after your answers. Critic: a Cave Bear's master at level 1 is a wall, not a step up.

**Roadmap.** 219 of 272 stories done (187 of 260 yesterday); five new burglary stories, three under way, one waiting on you.

## 12 Oct 2026

**Waiting on you.** One decision: the gates by school, which foes each school's gate holds (#252, A: the canon's table with a level-1 foe in each). One merge: Look sessions 743–752, the climb up the boarding net, Portclare's dry-stone wall to the quay, a sleeper on their side under the quilt (6978ab3, CI green, merges cleanly).

**Landed on main since yesterday.** Look sessions 704–731, the world map sharp with your work on it as seals (dba88d8). Systems sessions 728–748, the burglary fixes, two gate guards, a lair left as it is (64a92af). Your answers to #243 and #245 (PR #246). The world's tone into the canon and the brief (Sessions 750–751); the gates by school, your A (Session 754). Quest writer run 15, Under Another Flag (#248). The critic's s585 playtest (PR #251). Main's CI is green on 3865c13, build s585, after one re-run.

**Blocked.** Nothing on you. Systems sessions 753–760 (twice the barrels, the war's notices, one name per place, a bought ship by the quay's net, occupied gates): CI running on e8949eb; its card goes up once green.

**Team.** Systems builder: the schools' rosters after #252. Look builder: the death screen as a leaf after #243 and its ragdoll. Quest writer: a line for a householder woken at night.

**Roadmap.** 225 of 279 stories done (219 of 272 yesterday); new: the death screen, twice the barrels, the gates by school.

## 13 Oct 2026

**Waiting on you.** Two decisions: shrines remembering, how many boons you keep for good (#267, A: one kept boon); unblock the critic's report PR #268 (A: merge anyway; a game test fails on a name clash, not on the report). One merge: Systems sessions 776–796, the Makers' six tools with their trials' frame, words and claimants (a409e2c, CI green, merges cleanly).

**Landed on main since yesterday.** Look sessions 743–752: the climb up the boarding net, Portclare's dry-stone wall, a sleeper on their side (ca4dbaf). Systems sessions 753–766: twice the barrels, one name per place, a bought ship by the quay, the gates by school (c66473e). Systems session 770: a sleeper's prompt and night line (98b1d86). Quest writer run 16, the Aurennais register (#265). Main's CI is green on c932e49, build s597.

**Blocked.** The critic's PR #268 (decision above). `poinames` finds two places named Border Road Bridge; filed for the systems builder.

**Team.** Systems builder: Sessions 797–798 (the Shuttle's trial, a sleeper's reach) with CI running; the other trials wait on their props. Look builder: the trials' five props and Droichead's two barrels in walls. Critic: a ship alongside the quay next.

**Roadmap.** 230 of 283 stories done (225 of 279 yesterday); new: a sleeper's reach, barrels in walls, the name clash, shrines remembering.

## 14 Oct 2026

**Waiting on you.** One decision: unblock Look sessions (A: merge b7067e4, Look 821–860, instead of the approved 9bc8062, which no longer merges after the bodies branch landed its own copies of 14 builder files). All ten of this morning's questions are answered and written down.

**Landed on main since yesterday.** F1, the renderer: three.js 0.170 behind a switch (Session 822, e7e07df). Look 804–820 (#279). Systems 776–796, the Makers' six tools, and 797–814, seventeen steadied tests (d020009). The CI retry (#271). The 2.0 scope and team (#290, #291). Concept art rounds 2 and 3. Quest writer run 17, the knot at the ring. The F2b build sheet. Bodies 839–856, prototypes. The critic on the new look. QA's flaky ledger. Build s627.

**Answered this morning.** #292 A the knot; #294 C domes by rank; #295 A merlons; #296 A pointed caps; #298 A the trials' set; #300 C 3 m cells, the Old Gates vast; #303 A rooms in the shell; #305 A the mine; #306 A the sloop; systems CI A.

**Blocked.** F2a waits on Systems 827–832 (CI now running on be20097) and the look branch. Main's shard 6 (lookpair) stays red until Systems 830 lands.

**Roadmap.** 239 of 303 stories done (230 of 283 yesterday); 2.0's new look has 1 of 15 cards done, F6, F8, F9 and F11 under way as prototypes.

## 15 Oct 2026

**Waiting on you.** Approve F2a, the scale pass (PR #315 at e82ad5c, CI green, merges cleanly; it ends the builders' freeze #297). Four decisions: #339 the sea grotto's ways in, #342 how fast the level comes, #345 the round tower's door, #347 whose rig on a hull in another island's dress.

**Landed on main since yesterday.** Systems 827–832, five steadied tests (63d1506). Look 821–924, prototypes only: Aurenne's buildings, the mine, the sloop, the grotto, the abbey, the cutter and caravel in each island's dress (#284, #340). Bodies prototypes (the frost bear and more of the creature kit; 925–928, the trolls and slimes, land when CI finishes). QA's sessions (#310, #317, #334, #344). The F2b build sheet, concept round 3, quest drafts, the critic on the Makers' things (three bugs filed in I). Build s632.

**Blocked.** Nothing open. The builders work in prototypes until F2a lands.

**Roadmap.** 239 of 303 stories done (unchanged since yesterday); 2.0's new look has 1 of 15 cards done, F2a in review, F6, F8, F9 and F11 under way as prototypes. The skills build sheet is written (#342).

## 16 Oct 2026

**Waiting on you.** Approve three: Combat's resolver (PR #356, f1976a3), Quest builds 979 (the Seventh Niche, 8417f89), Systems sessions 940–975 (skills by use and the first perks, e360f8f). Four decisions: #369 Steady's aim sway, #370 a cap on speed in the air, #373 enemies by place, #376 three perks whose rules the game lacks.

**Landed on main since yesterday.** F2a, the scale pass (3a18a10): one unit a metre, people the measure; the builders' freeze ended. Look 925–999, prototypes only: the shepherd's hut, the hunting cabin, the logging camp and more of the places off the road (#350, #358, #368, #372, #375). Bodies prototypes (#349). QA's sessions (#351, #360, #365). The double-jump build sheet (#371), quest review run, concept round, the critic. Build s639.

**Blocked.** Nothing. Systems 978–1002 had a backlog clash with main, resolved this morning; CI runs on 7378602 and the card moves to it when green.

**Roadmap.** 240 of 303 stories done (239 yesterday); 2.0's new look 2 of 15 cards done (F1, F2a); the core loop's resolver and skills both wait on your approval.

## 17 Oct 2026

**Waiting on you.** Approve one: Quest builds 979–1030 (the Seventh Niche and Back to Their Bread in the game, 4f25ccc, green). Two decisions: #394 does the loot follow the place too (A, the tier sets the metal); #396 the Gatelands' towns, lots to the house's size or houses to the lot's (A, lots to the house, new look only).

**Landed on main since yesterday.** Combat's resolver (60d7423): the attack table and one resolver. Look prototypes: places off the road for F8 (the shepherd's hut, the hunting cabin, the falls, the merchants' halt and more) and all five ship classes in three dresses. Bodies prototypes: the griffin, the gargoyles, the Aurennais' and Gatelanders' dress. QA's fixes to skillcurve, q7world and penance (d1ce93d). The loot-by-place build sheet, quest writer and critic runs. Build s666.

**Blocked.** Systems 940–1050 (skills by use, the first perks, the double jump, enemies by place, F2b's reach): the approved bf251d1 loses the Caer Slige rematch; CI runs on 1ae8a6b, and the builder still owes QA's skillcurve fix. Look 1031–1046 waits on Systems for a shrine-name fix. F3 waits for Systems to land.

**Roadmap.** 241 of 303 stories done (240 yesterday); 2.0's new look 2 of 15 cards done, F2b now under way; the core loop's resolver done, skills, enemies by place and the double jump under way.

## 18 Oct 2026

**Waiting on you.** Approve one: Quest builds 1092 (What the Stones Say, three lore books on the sigils, d7219d6, green). Three decisions: #422 how many carvings the main quest walks you to (A, nine); #429 the Weavers' ring of arches (A, 44 m and the script dead); #430 the foes' heavy attacks (A, one blow in four, a red glow). #431, gold piles by place, comes next run.

**Landed on main since yesterday.** Look sessions 1031–1053 (c2e0352). Quest builds 979–1030: the Seventh Niche and Back to Their Bread (9d3e2ba). Bodies sessions 1058–1092 (35b0027). The magic B build sheet (355169a), quest writer run 21, the critic's playtests (83588ae), three QA runs and the concept artist's helms. Build s645.

**Under way.** Look sessions 1062–1083, approved at 8aea55a (the Gatelands' towns from the new kit): main merged into PR #424 again, CI rerunning; it merges when green. Systems 940–1121: the approved bf251d1 stays red (the Caer Slige rematch); the new head faf8fa0 is in CI and comes back for one tap when green. F3 waits for Systems to land.

**Roadmap.** 241 of 303 stories done; 2.0's new look 2 of 15 cards done, F2b, F6, F8, F9 and F11 under way; the core loop's resolver done, skills, enemies by place and the double jump under way.

## 19 Oct 2026

**Waiting on you.** Approve one: Bodies sessions 1136–1154 (88ff7c6, green): a person killed against a wall slumps down it, people and beasts alike. One decision: #448, how a gate's inside gets its size (B, spaces first, then rooms, on one grid).

**Landed on main since yesterday.** Systems sessions 940–1141 (dad5f7c, merged anyway on your A): skills rise by use, the first perks, the double jump and air dash, enemies by place. Look sessions 1062–1083 (afd77ba). Bodies sessions (85ca786). QA's CI in 16 shards (#437). The concept artist's shrines (#440), two critic playtests (#428, #450), the designer's gate interiors (#449). Build s714.

**Blocked.** Look 1086–1134: three crime suites (beat, penance, crime2) are the branch's own failures; the look builder fixes them now FREEZE #441 is closed. Quest builds 1092 conflicts with main; the quest writer merges main, and your approval carries over. #443 (new look the default) waits on Claude (local). QA found a guard's heavy blow can kill before the yield is offered (systems builder).

**Roadmap.** 248 of 303 stories done (241 yesterday). The core loop is 4 of 5 done (magic B left). The new look is 2 of 15 cards done.

## 20 Oct 2026

**Waiting on you.** Two decisions, nothing to approve: #494, how often a gate is failing or catastrophic (A, 50/35/15); #498, which farmyard the Gatelands' farms take (A, round a yard behind the house).

**Landed on main since yesterday.** The new pipeline (#459, #460): PRs test what they touch and merge themselves on green; every merge to main gets its own full run (#463). F3, the land in the new look, both parts (#473, #487). F4's townsfolk and human foes on the builder's bodies (#497, #503). Systems 1173 and the last standing branches (#455, #467, #393, #414). Bodies to 1203 (helms by tier, the fur mantle); Look to 1199 (the farmstead, byre, barn, hunting cabin). The critic's F3 playtest, the gate interiors build sheet, the players by island. Build s754; main green.

**Under way.** F4 part four, the wolves (#506), under FREEZE #492; the builders work in prototypes until it lifts.

**Blocked.** #443 (the new look as default) is red on 13 shards; it waits on Claude (local).

**Roadmap.** 249 of 305 stories done (248 yesterday). The new look is 3 of 15 cards done (F3 this week), F4 under way.

## 21 Oct 2026

**Waiting on you.** One decision: #543, how the quality level is chosen (B recommended: a two-second probe on first entry that can set Low, once). One approval: #537, basic tests (six smoke suites on each PR, every suite weekly, a faster harness); green and clean at a13b520.

**Landed on main since yesterday.** The new look is the default and every suite boots it (#529, Session 1226). F4 is done: a foe's distant copy and the rebuilt people's bundle (#519). Systems 1218 and the #443 fixes (#518, #524). Bodies to 1238 (#525, #535, #539, #542). Look to 1243: the canal lock, the Mark's cliff terraces and aurora outpost, the townhouse door at 2.2 m (#538, #541, #546, #553, #523). QA's waylamp fix (#548); the critic's Portclare playtest; the designer's streaming page; quest drafts; the corruption concepts. Build s787.

**Under way.** F10, the player's body: part one on #555, part two running, FREEZE #547. Systems #554 takes eight suites off the skip list; bodies #549 and #556 (the boar and the cave bear).

**Blocked.** Main red on the new look's first full run (check 2337): saltwater and rowelines time out, ragdollsearch fails twice, shard 2 died. QA owns it. #527 waits on QA merging main.

**Roadmap.** 250 of 305 stories done (249 yesterday). The new look is 4 of 15 cards done (F4 this week), F10 under way.

## 22 Oct 2026

**Waiting on you.** Three decisions: Aurenne's tavern, where guests sleep (A, two storeys with three rooms) and which inns use it (A, every Aurennais inn), on #602; the main quest's floor-2 gates (A, the two quest gates keep a second floor), on #613. One approval: QA's budget suites (#606), green and clean at 1e9f591.

**Landed on main since yesterday.** F5 is done: the gates are laid out as spaces, with a massive gate's two floors joined by a stair hall, drawn by space under eight lights (#592, #599, #604, #609, Sessions 1283–1302). Bodies to 1306: the first-person hands now take the place's light (#578, #585, #594, #600, #608, #612). Look to 1305: the Mark's halls and Aurenne's houses from the kit, Aurenne's church on its own plot (#581, #597, #603, #611). The Mark's alehall with the keeper's bench lines (#595). QA 1280 (#589). The quality-levels build sheet, the critic's playtest, the quest drafts, the seasons concepts. Build s832.

**Under way.** Systems #614 carries #607 whole: 19 of 21 suites pass, and it is red on mainrun until #613 is answered.

**Blocked.** #527 (the bundle check) waits on QA to merge main into it. The main quest stops at Q2 on main (#613).

**Roadmap.** 257 of 316 stories done (250 yesterday). The new look is 6 of 15 cards done (F5 this week). No deep-work card is queued: F14 comes last.

## 23 Oct 2026

**Waiting on you.** Nothing. Yesterday's four decisions are answered and written: #602 and #613 (A), the moonless night (#629, C), and the coaching inn beside the main street toward the ring (#642, A). No PR is held.

**Landed on main since yesterday.** Systems to 1340: a gate's foes wait in pockets, a gate's condition by seed with gone spans and floating stones, its minimap and saves (F5's follow-ups), and F12's six great gates with the corruption level 0 to 6 (#622, #628, #635, #638, #645); twelve fixed suites off the skip list, your tap (#623). Bodies to 1337: the Spider, the Sand Scorpion and the Bog Crawler on the creature kit; the hair and the raised hood made cheap (#620, #624, #627, #634, #639). Look to 1339: Aurenne's tavern and house door, the cliff bridge, the Church of the Weaver inside with its six gods, the coaching inn on the kit (#616, #625, #631, #637, #643). QA's budget suites and four fixes (#606, #617). The Spire Held's words (#640), quest drafts, the hours concept. Build s857.

**Under way.** Nothing ran overnight. Systems' queue is thin: magic B's first session, and F5's fifth waits on a great gate in the world.

**Blocked.** #527 (the bundle check) still waits on QA's fresh branch. QA's #636 has no CI on its head.

**Roadmap.** 258 of 318 stories done (257 yesterday). The new look is 6 of 16 cards done; F12 under way. No deep-work card is queued: F14 comes last.

## 24 Oct 2026

**Waiting on you.** Four decisions, each with a recommendation: exported files after the unmaking (#650, A: refuse them); where Aldwyn stands in 2.0's Ironhaven (#656, A: the plaza beside the lord); the coaching inn's first floor at the front (#660, A: rooms to let); what a failing gate with no nave or chasm loses (#664, A: its crossings take gaps). No PR is held.

**Landed on main since yesterday.** Bodies to 1356: the Faolchú and the dragon on the creature kit, F4's last family (#649, #657), and the Skeleton, the kit's first biped on the people's driver (#665). Look to 1351: the coaching inn on its plot beside the main street with the lots re-pinned round it (#653), and its own room as a prototype (#661). QA to 1345: #636 carried onto main, the settings sheet's crash measured (#654). The build sheet for the great gates' two paths (#651) and the critic's playtest at s863 (#659). Build s869.

**Under way.** Systems #663 (Sessions 1355, 1358–1359): floor-one gaps in two-floor gates and the tolls from three torn; CI running.

**Blocked.** #527 (the bundle check) still waits on QA's fresh branch.

**Roadmap.** 258 of 318 stories done (258 yesterday). The new look is 6 of 16 cards done; F6, F9 and F12 under way. No deep-work card is queued: F14 comes last.

## 25 Oct 2026

**Waiting on you.** One decision: the fifteen words and the Mouth (#695, recommended 1 A, 2 A: the guild's readings or the word's stone, the Mouth the Uisce great gate). Weather sight (#679, C) and the great knot (#680, A) are answered and written. No PR is held.

**Landed on main since yesterday.** Look to 1406: a great gate's ring and knot in the game (#680 A), the coaching inn and cottage rooms in the game and lit by the hour (#667, #672, #675, #682, #698, #703). Bodies to 1404: the trolls, the Golem, the Marsh Hag, the Hollowed and the Ghoul on the builder's body, the mantle's pull in both views (#671, #684, #689, #694, #701). Systems to 1407: a gate's traps kept to side rooms, the journal's Great gates page, the spire's door, a home's prompt naming its resident (#670 to #704). QA's budget and fortwalk (#669, #699). The Spire Held's second slice, quest drafts, the critic at s896. Build s900.

**Under way.** Bodies #705 (the hag's cloak round her, the Ash Wight); CI running.

**Blocked.** The weekly run of every suite: ten red on main (systems 3, bodies 3, look 3, QA's foewarm), filed in backlog I for each builder's next run. QA's #687 waits on a fresh branch, then your Approve.

**Roadmap.** 265 of 323 stories done (258 yesterday). The new look is 6 of 16 cards done; F6, F9, F11 and F12 under way. No deep-work card is queued: F14 comes last.

## 26 Oct 2026

**Waiting on you.** Three decisions, each recommended A: the Mouth's carving raises any word you hold at Comprehension (#735); the farmsteads stand alone in the country (#744); the spear a one-handed thrust, the crossbow a 2.0 s span with bolts (#745). No PR is held.

**Landed on main since yesterday.** Look to 1442: Aurenne's courtyard house on the street and inside (#712, #717), the Gatelands townhouse's room in the game, its lamps out abed (#721, #738, #743). Bodies to 1435: the Marsh Hag's cloak, the Ash Wight, the Wraith and the Phantom on the kit, no arm through a cloak (#711 to #734). Systems to 1439: sight in the weather (#679 C), the blizzard and heavy rain (#723 A), witnesses and guards by floor and wall, no bubbles over heads (#710 to #741). QA: your approved #726, six suites back and the bundles checked on every PR. First Words built (#729); the words-and-Mouth build sheet, each island's air, quest drafts, the critic at s930. Build s931.

**Under way.** Bodies #747 (Sessions 1443–1449): the crown, the plait and shaved sides in the creator; braids ride the spine, not the head.

**Blocked.** Nothing new. The weekly run's reds sit in backlog I for each builder.

**Roadmap.** 268 of 327 stories done (265 yesterday). The new look is 6 of 17 done; F2b, F6, F8, F9, F11, F12 and F13 under way. No deep-work card is queued: F14 comes last.

## 27 Oct 2026

**Waiting on you.** One decision: how strong a made piece is against a found one (#781, survival B; recommended A, quality steps, never enchanted). No PR is held.

**Landed on main since yesterday.** Look to 1485: a farm at each Gatelands village's edge and nine alone in the country, with the byre, the barn and a place on the map (#753, #759, #784); the Mark's longhouse inside Markish homes (#750); the village Church of the Weaver in 24 of Aurenne's 39 churched villages (#789). Bodies to 1484: shaved sides, braids on the back, the brows (#747, #751); the spear and crossbow in your hand, a spearman's thrust, the crossbow's span (#764, #779); named foes and the creature kit no longer stall the frame (#771, #775, #787). Systems to 1486: the spear's and crossbow's rules, a foe's spear at 2.4 m (#754, #761); the farmer's day (#774); survival B's herbs and brewing, then fires and meals (#786, #790). QA's pictures and budgets (#760, #773, #785). The Aurennais Register built (#778); the survival build sheet, light indoors, quest drafts, the critic at s959. Answered: #735, #744, #745, #755, #762, #765. Build s963.

**Under way.** Bodies #791 (Session 1487, draft).

**Blocked.** Nothing new. The weekly run's reds sit in backlog I; corpsebody's Cave Bear joined them.

**Roadmap.** 274 of 335 stories done (268 yesterday). The new look is 6 of 17 done. No deep-work card is queued: F14 comes last.

## 28 Oct 2026

**Waiting on you.** Two decisions: what brings the keeper to look at a strongbox by day (#824; recommended C, the keeper hears a snapped pick), and what an ingot of another metal fletches (#829; recommended A, an arrow of each metal on the weapons' curve). No PR is held.

**Landed on main since yesterday.** Survival B nearly whole: the forge and its perks, Alchemy's and Cooking's perks, Felling as a deep-work card (#821), the bench with planks, bows, the wooden shield, fletching and the ship's patch, and the critic's three survival bugs fixed (Systems 1494–1527; #799, #803, #813, #830, #837). Light by day through the longhouse, barn, byre, taproom, alehall, tavern and church, then the halls' fixtures by island (#805 C: torches, sconces, lamps); the ore veins and the land's small things in fewer draws; far trees bring Dunmore under its triangles (Look 1490–1524). Bodies: braids, the crossbow's span, weapons at their own size, the pick and hatchet in hand, and the Shark in the kit's reef shark (to 1530, #836). QA: the budgets at s979, smoke's chimney flake (#812, #828). Asked in Passing's first slice, A Fever (#817). Answered: #805 C, #814 A. Build s999.

**Under way.** No PR is open.

**Blocked.** Nothing new. The weekly run's reds sit in backlog I.

**Roadmap.** 283 of 343 stories done (274 yesterday). The new look is 6 of 17. No deep-work card is queued: F14 comes last.

## 29 Oct 2026

**Waiting on you.** One decision: the ship's rail, how you go over the side once it holds you (#882; recommended A, E at the boarding net). Scenarios (#873, your B) wait until Claude (local) has checked where they came from. No PR is held.

**Landed on main since yesterday.** Card F11's five hulls in the kit: the sloop, cutter, caravel, cog and galleon in their yard's dress, their castles decks you walk, the holds below deck of the sloop, cutter and caravel, and the caravel's cabin (Look 1531–1566). Survival B's last perks and tasks: Felling, the Fighters' Supply in ore and then timber counted at the fall, Heartwood's mast spar, Lodestone's prospector's stone, an arrow of each metal, the keeper who hears a snapped pick, Bowyer's longbow and war bow (Systems 1533–1563; #824 C, #829 A, #851 A, #860 A, #864 A). Bodies: whales and dolphins in the kit, beasts standing on a slope with paws that turn, the long bows at their length, fur thinned past 6 m (a near wolf 260k to 105k triangles), loose hair framing the face (1536–1568). QA: the skip list is empty (1532–1560). Quests: The Unanswered Letter (1554). Answered: #855 C, #860 A, #864 A, #873 B. Build s1034.

**Under way.** No PR is open.

**Blocked.** Nothing.

**Roadmap.** 288 of 350 stories done (283 yesterday). The new look is 6 of 17. No deep-work card is queued: F14 comes last.

## 31 Oct 2026

**Waiting on you.** Two decisions: magic B's three school perks at 100, Tine, Uisce and Solas (#942; recommended A, all three as the sheet reads), and what the arenas' "League standing ±1" moves (#945; recommended A, favour at Caer Slige). No PR waits for your tap: QA's harness fix (#921) is back with QA to renumber its devlog first.

**Landed on main since 29 Oct.** The Broken Orrery stands on Aurenne's coast on a true headland, its script a bronze inlay by day and glyphs by night; the Skyfall Fields' seams burn lilac and the aurora shows from 20h to 5h (Look 1598, 1608–1609, 1614, 1634, 1642–1647). Magic B: Dorcha sent, Dul Thart worn, the readings, the hermits' old words and Súil's search (Systems 1601–1633). Bodies: tied hair's temple and ear line made clean, a slain slime slumps into a puddle and a fire elemental gutters out (1599–1641). Quests: Asked in Passing (1600) and Strange Places drafted. The arenas proposal and its build sheet. Answered: #914 B, #919 A, #926 B, #931 A. Build s1078.

**Under way.** Systems' arenas, the bout to the title (1636–1648, #943); QA's budgets (#936); bodies (#946).

**Blocked.** Nothing on main.

**Roadmap.** 289 of 351 stories done (288 on 29 Oct): the ship's rail. The new look is 6 of 17. No deep-work card is queued: F14 comes last.

## 1 Nov 2026

**Waiting on you.** Five decisions: when a legendary shows its power (#960; C, faint at rest, full when drawn), where Loscadh's dry brush grows (#973; A, lairs and dens), Sioc's touch on a lock (#976; A, the works stiffen), making a ship yours (#979; B, fittings in the hold, figureheads and crew found), and the peaceful animals (#984; A, present and huntable). No PR waits for your tap: QA's harness fix (#956) is back with QA to renumber its devlog.

**Landed on main since 31 Oct.** Magic B in the gates: Caor's touch lights braziers and burns webs, Sioc's freezes pools, the composing page, and your answers on the perks at 100 and League standing (Systems 1659–1680). The ladder's ring at every ladder site, the Drowned Ring in a Gatelands lough, gate braziers, webs and pools, an Aurennais chapel's own room (Look 1658–1690). Hair and beards: the plait, the fur collar, the short crop, the bearded chin (Bodies 1661–1693). The Debt built; The Mark's Rings drafted; legendary weapons prototyped; the ship page. Build s1114.

**Under way.** Systems 1691–1692 (#990, its gate red on the first run); QA's budget ledger (#992).

**Blocked.** QA's #956 conflicts with main since 31 Oct; QA's own next run.

**Roadmap.** 290 of 358 stories done (289 of 351 on 31 Oct). The new look is 6 of 17; no deep-work card is queued.

## 2 Nov 2026

**Waiting on you.** Three decisions: how loud the small wrongnesses are (#1005; B, one impossible thing each, nothing lit), how you take a river trout (#1014; A, by hand while swimming or struck from the bank), and how you get into the places under the land (#1026; A, through a mouth into a place of its own). One pipeline PR to approve: QA: Sessions 1713–1714 (#1011), no open-world ticks indoors and 150 minutes a shard for the weekly run.

**Landed on main since 1 Nov.** Making a ship yours, sessions 1–4: fittings, the bench, figureheads, crew, and the Shuttle's wreck line (#979 B; Systems 1726–1743). The peaceful animals graze and flee, Loscadh fires dry brush, Sioc stiffens locks (1707–1718). Card F8: a lair's cavern in living rock, the monastic ruin, the tower house, the passage cairn (Look 1711–1735). Bodies: the common, farm and island animals of all three islands, birds and fish (1704–1747). Asked in Passing's second errand built. QA: budgets flat at s1147. Build s1150.

**Under way.** Look 1750– (#1034, carrying the ruins' no-houses fix from the closed #1030).

**Blocked.** Nothing on main; last Sunday's weekly reds sit in section I.

**Roadmap.** 294 of 364 stories done (290 of 358 on 1 Nov). The new look is 6 of 17; no deep-work card is queued.

## 3 Nov 2026

**Waiting on you.** Five decisions: wagons and carts by island (#1046; B, each island its own three), the four aggressive island animals and the two river fish (#1050; A, animals that answer back), the last three perks (#1055; C, build No mark and Word given, rename Hearing), naval combat (#1064; B, boarding plus weapons on their arcs), and Aurenne's aqueduct (#1072; A, fit the arcade to the land). No PR waits for your tap: QA's harness fix (#1066) is back with QA to renumber its devlog.

**Landed on main since 2 Nov.** Card F8's places under the land: the tower house's cellar, the limestone cave, the smugglers' sea cave, the Mark's ice caves; ruins clear of houses, the Gatelands' snow line at 130 m (Look 1750–1778). The small wrongnesses (#1005 B): the Weaver doors, the carving, the watcher wolf that sits and turns its head first (Look 1782–1783, Systems 1784, Bodies 1785). The trout taken by hand, the islands' own animals in open country, wrecks keyed by place, the navigator's shoals (Systems 1759–1780). Winter and feast dress, the crew below deck, the creature prewarm 31 s to 11 s (Bodies 1756–1779). The Watch built; the naval combat page; the wagons prototype; today's playtest. Build s1184.

**Under way.** Look 1784 (#1071); QA's budget ledger (#1077, every view under its ceilings).

**Blocked.** Nothing on main; last Sunday's weekly reds sit in section I.

**Roadmap.** 298 of 369 stories done (294 of 364 on 2 Nov). The new look is 6 of 17; no deep-work card is queued.

## 4 Nov 2026

**Waiting on you.** Four decisions: the fire pot's clay pot (#1108; A, shops sell one for 3 gold), magical implements (#1111; B, each changes one form, not damage), which black sails sail where (#1115; A, by the water's danger tier), and the ballista's heavy arrow at a hand (#1120; A, 20–30 by Bow). Two PRs return for your tap once carried past conflicts: QA's harness fix (#1088, approved) and Aurenne's trade tunnel (#1117, held).

**Landed on main since 3 Nov.** Naval combat in nine parts (#1064 B): bars and rams, hooks, repel boarders, the ballista and fire bolt, the galleon's broadside, wrecks, piracy (Systems 1813–1827). Rooms you swim and climb in: the ice cave's lake, the grotto's water, ladders in the smugglers' cave and the mine (1805–1812). The last three perks (#1055 C), the animals that answer back and two river fish (#1050 A). The sea grotto, the silver mine, the aqueduct (your Approve), the flat over the dyer's shop, the gate kit's bridge (Look 1787–1831). Act I's cast in the builder with their lanterns, pipes, sticks and tankard; the coach's team by island (Bodies 1792–1832). A Prayer Carried built; magical implements proposed; today's playtest. Build s1221.

**Under way.** QA carries #1088; the look builder carries #1117.

**Blocked.** Nothing on main; Sunday's weekly reds sit in section I.

**Roadmap.** 300 of 371 stories done (298 of 369 on 3 Nov). The new look is 6 of 17; no deep-work card is queued (F14 waits on the rest).

## 5 Nov 2026

**Waiting on you.** Three decisions: plants that mark a gate (#1164; B, the ground tells you the gate), found implements' drop rate (#1169; A, a lair master 1 in 4, a rich chest 1 in 20), a found orb's price (#1176; A, the tome's 120). No PR waits on your tap.

**Landed on main since 4 Nov.** Magical implements end to end (#1111 B): the staff, wand, maul, tome and orb, held in both views, the Mages' Guild's stock, the gates' orbs, the counter's own glyphs (Systems 1849–1871, Bodies 1856, 1862). Naval combat finished: the heavy arrow by the water's tier, her hands douse the fire (1844, 1848). Your ship's paint and sails at the yard; the three banners drawn (1843–1847). The five strange beasts built and roaming the country (1852–1853, 1870). The smithies of the Gatelands, Aurenne and the Mark, street and room (1855–1869). A failing gate's wraith, skeletons, golem and gargoyle (1866–1873). The first-person hands no longer burn white in kit rooms (1872). A Fish for the Wedding (1857, 1859). Build s1260.

**Under way.** QA's #1180 (the wildlife flake; suite and docs only) lands on green.

**Blocked.** Nothing; main is green.

**Roadmap.** 301 of 376 stories done (300 of 371 on 4 Nov). The new look is 6 of 17; no deep-work card is queued.

## 6 Nov 2026

**Waiting on you.** Three decisions: where the corrupted animals appear (#1201; B, only in failing or catastrophic gates), what the Mark's and Aurenne's twenty new herbs do (#1202; A, four effects each, grown by island), and how hard climate's worse grade bites (#1211; A, regeneration halved and stamina capped at 80%). No PR waits on your tap.

**Landed on main since 5 Nov.** The deflect, your A on #1192: a perfect parry throws the foe open and your guard beats the blade aside (Bodies 1898–1899). The ground tells you the gate: three plants round each old gate, read on the map, Caverglow at lairs (Systems 1890–1891, 1896). Found implements and the orb's price (1888–1889). All the strange beasts in the country, the Bellthroat calling at dusk (1892–1895, 1906–1915, 1920). A failing gate's forms finished (1877–1879, 1882, 1897). Apothecaries on all three islands, Dunmore's market house and its room, the guild hall's sconces (Look 1876–1921). Climate B's milder grade: cold and heat wear your stamina (1917–1918). Her banner on the hulls and sold at the yard (1919, 1922). Each island's band (1901). A Rubbing to Be Read (1908, 1910). Build s1297.

**Under way.** QA's #1222 (keeperwalk back under its cap) and the bodies builder's draft #1221.

**Blocked.** Nothing on main; the corrupted animals, the new herbs and climate's worse grade wait on your three answers.

**Roadmap.** 309 of 384 stories done (301 of 376 on 5 Nov). The new look is 6 of 17; no deep-work card is queued.

## 7 Nov 2026

**Waiting on you.** One decision: Water (#1254; B recommended, a carried draught with no thirst meter). No PR waits on your tap.

**Landed on main since 6 Nov.** Your answers built: the corrupted animals in failing gates (#1201 B, Systems 1933); climate's worse grade stops stamina at four fifths (#1211 A, 1934); the Mark's and Aurenne's twenty herbs, their effects, islands and shapes (#1202 A, 1939–1942, 1946); a merchantman's two hands and their sailor's dress (#1225 A, 1935, 1941). Blows throw sparks, splinters, dust, stone, bone and fur (#1239 B, 1949–1952, 1955, 1960). Aurenne's warehouse, the Compact's tithe house and the Mages' academy (F6, Look 1948, 1956, 1959). A lane from each trade tunnel to its road (F8, 1938). The game fills the window (1943). The Stuck Cart and its two faults (1947, 1961); Cypress Blossom (1950). The long cloak hangs clean at the back (Bodies 1953, 1957–1958, 1962). QA steadied three suites; the budget is 4–8% lower (1937, 1944–1945, 1954). Build s1335.

**Under way.** No PR is open. The systems builder takes water once you answer.

**Blocked.** Nothing; main is green.

**Roadmap.** 313 of 386 stories done (309 of 384 on 6 Nov). The new look is 6 of 17; no deep-work card is queued.

## 8 Nov 2026

**Waiting on you.** Seven decisions: Water (#1254, B), striking a farm's animals (#1275, B), a foe's tell (#1278, B), the places off the road (#1292, A), animals by the hour (#1293, A), cooking (#1296, B), the Mark's tight lots (#1300, C). The systems builder has nothing to build until some are answered. No PR waits on your tap.

**Landed on main since 7 Nov.** The save register on the parchment (#199 B, Systems 1965); the farms' hens and herds (1973); a lair saved in loads as its cavern (1976); fire burns every way it comes (1979). Aurenne's Roman homes open on their own rooms, with a cedar wall plate (F9, Look 1968–1988). The Mark's tight lots prototyped three ways (1986). Braids and tails over a long cloak, the cloak's skirts going with the legs, island coats on the Mark's wolf and bear, every elder with a walking staff (Bodies 1966–1987). The Child at the Gate (1981). QA steadied gatesave, corruption and dungeonexit; the budget held (1970–1985). The cooking page. Build s1369.

**Under way.** Drafts from the bodies builder (#1308) and QA (#1309); the weekly run of every suite.

**Blocked.** STUCK #1307: a long cloak's hem breaks the arm check; the bodies builder's own next run.

**Roadmap.** 315 of 390 stories done (313 of 386 on 7 Nov). The new look is 6 of 17; no deep-work card is queued.

## 9 Nov 2026

**Waiting on you.** One decision: how long being fed lasts (#1339, B recommended: a filled stew 45 real minutes). No PR waits on your tap.

**Landed on main since 8 Nov.** Your answers built: water B, its vessels, sources, boiling and the flask (#1254, Systems 2010–2011, 2022); cooking B, the pot, the clay oven and the inn's dish of the day (#1296, 2028, 2033, 2035); a farm's beast killed is theft (#1275 B, 2007); animals by the hour (#1293 A, 2005); the Mark's tight lots take the two-storey town house (#1300 C, Look 2003). Places by the road (#1292 A, F8): the overturned coach, the hunters' camp, the charcoal burners, a fallen cottage over a locked cellar, the perched stone (2007–2034). A town's house keeps its roof from boot to boot (2032). The long cloak: STUCK #1313 cleared, the hem's side bones, and your own cloak takes them (Bodies 2006–2036). The Hedge, the last of Asked in Passing's six (2021). QA landed lookpair (2027). Build s1405.

**Under way.** QA's budget draft (#1349). The systems builder fixes the fire page's "a roast" label; the look builder the coach's black box.

**Blocked.** Nothing. The weekly run's reds (8 Nov) are filed by owner in section I.

**Roadmap.** 320 of 396 stories done (315 of 390 on 8 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 10 Nov 2026

**Waiting on you.** Two decisions: camp and rest (#1378, B recommended: beds by grade, plus a camp you make anywhere) and the places no cell draws (#1385, C recommended: a second chance for cells that drew nothing). No PR waits on your tap.

**Landed on main since 9 Nov.** Your answers built: a meal feeds ten times as long (#1339 B, Systems 2050); the found water bottle (#1355 A, 2062); the sheet's portrait, your own body lit in a bronze window (#1363 C, 2066). Súil seeks a word you name (2054); the innkeeper's dish by people (2058). Places off the road (F8): the Mark's hunting cabin, logging camp and unfinished camp, the Gatelands' merchants' camp, Aurenne's abandoned expedition (Look 2051–2065). Under Another Flag §3–5 (Quests 2055). A long cloak goes with your legs at a walk and a run (Bodies 2049–2067). QA held the budget: far places hidden past 450 m, Dunmore 42 calls lighter (2052–2068). Build s1443.

**Under way.** No PR open; #1371 closed as superseded by #1374. Camp and rest waits on #1378.

**Blocked.** Nothing. Dunmore at midnight at Low stands at 627 of 700 calls.

**Roadmap.** 320 of 397 stories done (320 of 396 on 9 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 11 Nov 2026

**Waiting on you.** Four decisions: the campfire (#1405, C recommended: laid as each island lays it), resources and crafting (#1420, B: hides and salt plus a house that works), Gaoth's gates (#1424, C: a wisp and the dusk eagle) and swords by island (#1425, B: looks only, Aurenne's Sword varies by seed). No PR waits on your tap.

**Landed on main since 10 Nov.** Your answers built: camp and rest B, with beds by grade, a roll, tent and lean-to you carry and a night in the open that can break (#1378, Systems 2085, 2090–2091, Look 2094); the critic's four camp faults fixed (Systems 2102). Empty cells get a second chance, so the merchants' camps and the falls stand in the world (#1385 C, Look 2083–2084). A foe's tell lights what it holds and the slam's ring is a line (#1278 B, Bodies 2092, Systems 2095). Places off the road: the shepherd's hut on its pasture (2088) and Aurenne's coastal watchtower (2101). Swords by island in the kit with their fittings (Bodies 2096, 2100), a Gaoth gargoyle (2082), Aldwyn the Royal Herald (2103), the portrait's staff (2087). Under Another Flag §6–7 (Quests 2093). QA held the budgets flat (2086, 2097). Build s1478.

**Under way.** Look #1427 (the Mark's ice mouth) conflicts and shares Session 2098 with systems; the look builder renumbers it.

**Blocked.** Nothing; main is green.

**Roadmap.** 321 of 398 stories done (320 of 397 on 10 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 12 Nov 2026

**Waiting on you.** Three decisions: children in the towns (#1445, B recommended: two to four at play by island), the black sails (#1454, A: the hull of her waters, the mark struck, no colours) and rare specimens and the field guide (#1463, B: the guide plus nine specimens by hour and weather). No PR waits on your tap.

**Landed on main since 11 Nov.** Your answers built: resources and crafting B, all five systems sessions (hides and salt, the tanner's and drying racks, the light line, a house's fittings, clay, the oven and kiln, the garden; Systems 2123–2142) and the look's racks in the yards and the workbench in your house (Look 2131, 2136, 2143); the fire laid as each island lays it (#1405 C, Look 2114); swords by island, on the item, in the hand and on the foes (#1425 B, Systems 2114, 2133, Bodies 2119, 2129); Gaoth's gates hold the Gale Wisp and the dusk eagle (#1424 C, Systems 2115–2116, Bodies 2118–2120). The merchantmen sail the kit's cog (Look 2126). Aldwyn's brooch, travelling dress, study dress, astrolabe and maps (Bodies 2106–2144). Under Another Flag §1–2 (Quests 2130). QA held the budgets flat (2104–2122). Build s1508.

**Under way.** QA #1467 (docs) lands on green. The look builder takes the oven, kiln and garden beds as kit pieces next.

**Blocked.** Nothing; main is green.

**Roadmap.** 323 of 405 stories done (321 of 398 on 11 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 13 Nov 2026

**Waiting on you.** Two decisions: the adventurer's kit (#1504, B recommended: the pack plus a spyglass, rod and net) and weather in a sneak and a shot (#1511, B: rain covers your steps, wind carries your arrows). No PR waits on your tap.

**Landed on main since 12 Nov.** Your answers built: rare specimens and the field guide (#1463 B; Systems 2157–2166); the black sails on their waters' hulls (#1454 A; Look 2162–2163); the garden grows crops only (#1495 A; Systems 2175); the clay oven, kiln and garden beds in your house (#1420 B; Look 2147, 2165, 2177). The beasts of burden: ox, donkey, mule, camel, reindeer, yak, giant goat (Bodies 2148–2173). Spears and crossbows by island, on the item and in your hand (Systems 2180, Bodies 2178–2185). The coaching road's vehicle by island (Look 2181); the whale fall (Look 2170). The Last Entry (Quests 2174). QA fixed `felling`, `autosave`, `pirateram` and `restslip`; a budget red at Dunmore's street was fixed by the bodies builder and is green again (2179–2186). Build s1546.

**Under way.** Look #1513 lands on green.

**Blocked.** Nothing; main is green.

**Roadmap.** 325 of 409 stories done (323 of 405 on 12 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 14 Nov 2026

**Waiting on you.** Nothing: all five decisions are answered (#1504 B, #1511 B, #1518 A, #1522 B, #1540 B). No PR waits on your tap.

**Landed on main since 13 Nov.** Your answers built: the pack, Kit tab, rod and net, and the pack on your back by island (#1504 B; Systems 2213–2215, Bodies 2217); rain covers your steps and the wind carries your arrows (#1511 B; Systems 2211, 2216); the Mark's town house on two floors (#1518 A; Look 2212); a beast's tell on its muzzle and jaw (#1522 B; Bodies 2210); children at play by island (#1445 B; Bodies 2206). The drowned places on the sea bed: arches, a sunken village, Aurenne's drowned quarter (Look 2201, 2203, 2208). Aurenne's watchtower, the smuggler's cove, the hunting cabin's door and bed, a wedding in the square (Look 2187–2205, Systems 2200). The ring's crowd, Aldwyn's seal and inkhorn, armed foes' tells on what they hold (Bodies 2191–2202). Law in three registers proposed; a Dunmore house playtested. QA kept the suites green and the budget flat (2193–2207). Build s1577.

**Under way.** QA #1552 (tests only) lands on green. Next: the spyglass (systems), the rod's and net's casts (bodies), law in three registers (#1540 B, systems).

**Blocked.** Nothing; main is green.

**Roadmap.** 328 of 415 stories done (325 of 409 on 13 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 15 Nov 2026

**Waiting on you.** One decision: the road between towns (#1587, B recommended: the road's people). One pipeline PR to approve: QA: Session 2255 (a change to a shared test kit runs the suites that import it).

**Landed on main since 14 Nov.** Your answers built: law in three registers (#1540 B): the Crown's court and the stocks, the Mark's yield, Aurenne's ledger and contract, poaching and the lord's licence, sacrilege, and the forester who walks his chase (Systems 2222–2254); a chase beside every lordly town (#1562 B; 2251); the tithe-ship's hail (#1570 A; 2252); the spyglass, rod and net (#1504 B; Systems 2221, Bodies 2224–2236, Look 2237). The ship's ballista in the game (#1580 A; Look 2250); prototypes of the merchant's house and the sea fight (Look 2240–2244). The stocks on the square, the drowned places solid to a swimmer, the traveller's pack, hair cheaper at distance (Look 2221–2226, Bodies 2231–2253). The Three Courts drafted; the road between towns proposed; a playtest. QA kept the budget flat. Build s1608.

**Under way.** Look #1594 (the galleon's guns run out) lands once renumbered. The weekly full run on main started 13:04 UTC.

**Blocked.** Nothing; main is green.

**Roadmap.** 331 of 421 stories done (328 of 415 on 14 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 16 Nov 2026

**Waiting on you.** Four decisions: the underworld's dress (#1611, B), festivals (#1628, B), the Mark's goods shop, armourer and barber inside (#1632, A), robbing the road's people (#1638, A). One pipeline PR to approve: QA: Session 2295 (the change you approved on #1596, carried again).

**Landed on main since 15 Nov.** Your answer built: the road's people (#1587 B): the day's travellers and the merchant's ambush, pilgrims, mourners carrying their dead, families with a handcart, the official's writ, the rider astride, saddled, reined and bridled; a bridge down that turns the coach at the bank; striking a traveller is an assault (Systems 2268–2292, Bodies 2273–2294, Look 2281). The ship's rig alight and a ship foundering (Look 2263–2264, F11). The merchant's house in the game, the Gatelands shop's wares redrawn, the Mark's trader's hall prototyped (Look 2272, 2290, 2293). Bridges walked on their setts; the Old Garrison off the Hearthwick road. Festivals proposed; a playtest of the road. QA fixed `hullshape`, `intreach` and four bodies reds from the weekly run. Build s1646.

**Under way.** QA #1643 waits for your tap. Next: the rider's tunic over the cantle (bodies), the weekly run's shard limit (QA).

**Blocked.** Nothing; main is green on every PR since. The weekly run's twelve reds are filed in section I.

**Roadmap.** 332 of 422 stories done (331 of 421 on 15 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 17 Nov 2026

**Waiting on you.** One decision: spells as keys, and secrets (#1678, B recommended: seals, mechanisms, hidden rooms and the script). No merge waits for you.

**Landed on main since 16 Nov.** Your answers built: the Mark's town-house shops, its short trader's hall and short smithy (#1653, #1662, #1666 A; Look 2305–2328); the guild heads in livery over their people's own (#1658 B; Bodies 2329); Riverfair's butts outside every Gatelands town (#1672 A; Look 2331); robbing the road's people and the official's guard (#1638 A; Systems 2301–2302); festivals (#1628 B): the nine on the calendar, Riverfair's butts, the Strait Fair's ring, the Commencement's disputation, champions, the Blaze, First Snow, the Night of the Lanterns (Systems 2313–2330); the underworld's five dressed (#1611 B; Bodies 2307). Your approved QA 2304 (the weekly run's 240-minute shards). The rider's skirt fixed (Bodies 2316). Spells as keys proposed; Festivals IV drafted; a playtest. QA kept the budgets flat. Build s1677.

**Under way.** Bodies #1688 (the far stand-in wears the builder's head, beard and cloak) lands on green.

**Blocked.** Nothing; main is green. STUCK #1652 is fixed on main and waits for the bodies builder to close it.

**Roadmap.** 337 of 433 stories done (332 of 422 on 16 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 18 Nov 2026

**Waiting on you.** Four decisions: spells as keys, and secrets (#1678, B recommended); the Lamps on the Water (#1699, B); the travellers (#1704, B); what a gate keeps, the altar's arc rate (#1718, B, built meanwhile). No merge waits for you.

**Landed on main since 17 Nov.** What a gate keeps (#1092 C) begun: the keep's coffer, the altar's arc, the crystal vein, the arcs joined on the armillary's needle (Systems 2370–2372); the keep dressed on the new look (Look 2375); a dead delver and his cold camp in one keep in three (Systems 2376). Festivals finished: the butts and the Strait Fair's ring on E, First Snow, the wager on the boats, the Caravan's bale, the Commencement's purse and reading, the Lamps prototyped (Systems 2337–2365; Look 2333, 2352). Guards dressed by their people (Bodies 2353, 2359); mail ringed, helms on an aventail (Look 2362–2363); swords carried lowered, the rider's skirt vented (Bodies 2366, 2374); the clay oven in every inn (Look 2368); foes walk and shoot from bridges (Systems 2361, 2367). QA brought `innrooms` to 591 s and split `budget`. Build s1708.

**Under way.** QA #1727 (`export` waits for the autosave) lands on green. Next: the critic's two notes, the butt's solid and the altar before the coffer.

**Blocked.** Nothing; main is green on every PR.

**Roadmap.** 338 of 438 stories done (337 of 433 on 17 Nov). The new look is 7 of 18; only F14 is left for deep work.

## 19 Nov 2026

**Waiting on you.** Three decisions: the Scarred Gate, spent or still waking (#1754, A recommended); what a gate's secret holds (#1757, B); the Hollow Below's door (#1761, A). No merge waits for you.

**Landed on main since 18 Nov.** Your seven answers of last night written, and three already built: spells as keys begun, the seals laid and opened by their six words, each holding a chest (Systems 2403, 2405); an arrow flies until it lands, up to 8 s (Systems 2392, 2402); the Lamps on the Water on the ebb in Aurennais ports (Look 2406). Four more Weaver ruins prototyped: the Drowned Spires, the Northlight Altar, the Scarred Gate, the Hollow Below (Look 2389, 2395, 2398, 2401). Capes laid evenly across the back and close over a bib or the breast (Bodies 2393, 2399, 2404, 2407); the tabard's mail fixed front and back (Bodies 2384, 2390); no children at play in a burned or sick town (Bodies 2397). QA timed twelve suites and re-measured the budgets (QA 2394, 2400). The critic played the five ruins and the ring. Build s1745.

**Under way.** No PR open. Next: the look builder's Drowned Spires in the game (#1737 B), spells as keys session 3 (the sliding wall, the hollow stair), the travellers' faces (#1704 B).

**Blocked.** The inn's hall +15% draw calls from the clay oven (look builder). The weekly run of 15 Nov still owes four bodies suites.

**Roadmap.** 343 of 441 stories done (338 of 438 on 18 Nov). The new look is 7 of 18.

## 20 Nov 2026

**Waiting on you.** Eight decisions: the Scarred Gate (#1754, A recommended); what a gate's secret holds (#1757, B); the Hollow Below (#1761, A); the shortcut back (#1774, B); the keep's cache (#1783, B); the Gate Isles (#1791, A); ground that pushes back (#1800, A); the Forgotten Aqueducts (#1808, A). No merge waits for you.

**Landed on main since 19 Nov.** Spells as keys built on the systems side: the sliding wall, the barricade, the stair under the floor, the sluice, the lift, the plates and the script, the turning chamber (Systems 2409–2423); foes stop at an open stair (2426) and stay off the wonders (2432); riders burn again and road caravans are their own (2436–2437); each weapon's hit has its sound again (2443). The Northlight Altar and the Drowned Spires in the game, ships stop at the towers, the script cut in stone (Look 2409–2425); the Gate Isles and the Forgotten Aqueducts prototyped (Look 2430–2450). The travellers in the builder's cast (Bodies 2414); capes, the apron and the headscarf finished (Bodies 2420–2444); a sheathed weapon worn at the hip or back (Bodies 2451). QA re-measured the budgets four times. Build s1783.

**Under way.** QA #1813 (`topnames`). Next: systems waits on #1774, #1783 and #1757; look the next OG-104 site; bodies a scabbard or L4's foes.

**Blocked.** The inn's hall +15% draw calls from the clay oven (look builder). The weekly run of 15 Nov still owes four bodies suites.

**Roadmap.** 344 of 445 stories done (343 of 441 on 19 Nov). The new look is 7 of 18.

## 21 Nov 2026

**Waiting on you.** One decision: Stormwatch’s ground (#1843, A recommended: raise a headland for it). No merge waits for you.

**Landed on main since 20 Nov.** Your ten answers of last night and rare materials (#1840 B) written. Ground that pushes back built: snow, mud and ice underfoot, hobnails’ grip and noise, mud that takes prints (Systems 2475–2483); the keep’s cache and the shortcut back (2469–2470); a held coach seat survives a load (2464); a cave is nobody’s home (2487). The Scarred Gate on Aurenne’s dunes, the Hollow Below in the Mark, the Gate Isles off a Gatelands shore (Look 2468–2488); Stormwatch and the Frostborn Vault prototyped. Scabbards with frog and baldric, the draw and the sheathe in first and third person, both hands on a two-hander’s grip (Bodies 2456–2489). `topnames` joins the smoke set (QA 2460). Build s1817.

**Under way.** No PR open. Next: look the Forgotten Aqueducts (#1808 A); bodies L4’s owed bodies (the dusk eagle); Stormwatch waits on #1843.

**Blocked.** The inn’s hall +15% draw calls from the clay oven (look builder). The weekly run of 15 Nov still owes four bodies suites.

**Roadmap.** 345 of 447 stories done (344 of 445 on 20 Nov). The new look is 7 of 18.

## 22 Nov 2026

**Waiting on you.** Two decisions: Workstations, the forge by grade, the still, or both (#1883, C recommended); the Frostborn Vault, where it goes (#1892, A recommended: take the Skyfall Fields’ fell). No merge waits for you.

**Landed on main since 21 Nov.** Your four answers written (#1843 A, #1858 B, #1861 A, #1864 A). Rare materials’ systems side done: skywood and the top bows, deep pearls and the top tempers, a fallen star marked on the map (Systems 2498–2520); the save keeps a bedroll’s kind and a sword’s make; the draw, the sheathe and a found place heard; no waiting mid-conversation (2508–2523). The crater, the skywood pine and the script stone in the game; the Hollow and the aqueducts shaded round; the Frostborn Vault’s kit and ground built, not placed (Look 2500–2524). Dressed by the trade: aprons, satchels, spectacles, hats, the farmer’s hoe, the innkeeper’s apron bleached (Bodies 2499–2525). The Strange and the Legendary, I, drafted; families and feuds dressed; a playtest of Lorcan’s Forge and a fallen star. Build s1855.

**Under way.** No PR open. Next: look Stormwatch’s headland; bodies L3’s common animals; systems the critic’s two lines; the vault waits on #1892.

**Blocked.** The weekly run of 15 Nov still owes four bodies suites; today’s weekly run has not started yet.

**Roadmap.** 347 of 452 stories done (345 of 447 on 21 Nov). The new look is 7 of 18.

## 23 Nov 2026

**Waiting on you.** Two decisions: the sea that pushes back (#1925, B recommended: races and reefs plus the serpent); the clergy's dress (#1936, B recommended: by island). No merge waits for you.

**Landed on main since 22 Nov.** Your two answers written (#1883 C, #1911 C). Workstations done: forges by grade, the great forge in a city keep worked at its corner and refused in the lord's own words, the still with dried herbs, vial and recipe leaf; the great forge follows a city's prosperity (Systems 2552–2568). Stormwatch on its headland, the crater blowing down its wood, your house's still as a piece, Briarweed a bramble at last (Look 2526–2569). Guards armoured by their town's fortune, the hoe on the shoulder, the run out of its crouch (Bodies 2529–2566). The weekly run's reds worked through by QA and the builders; a playtest, the sea proposal and quest drafts. Build s1893.

**Under way.** Bodies 2570 (#1937, the clergy prototype) lands on green. Next: look F6 in the kit and the Frostborn Vault's placing; systems waits on #1925.

**Blocked.** The 22 Nov weekly run's 20 reds: most fixed by their lanes (Sessions 2533–2555); what is left stays in backlog I.

**Roadmap.** 351 of 454 stories done (347 of 452 on 22 Nov): Workstations done. The new look is 7 of 18.

## 24 Nov 2026

**Waiting on you.** Eight decisions: the sea that pushes back (#1925, B); the clergy's dress (#1936, B); Stump (#1950, B); the pearl oysters' bed (#1952, A); the sea's creatures (#1954, A); the Mark's mine head (#1958, A); your house's fittings in a full townhouse (#1966, A); a town's day (#1971, B). No merge waits for you.

**Landed on main since 23 Nov.** #198 A's HUD finished: the wide compass band, the ledger of slips, the vitals plate at the bottom left, then the critic's three faults (shop slips over the stock, the controls line off a narrow window, an eleven-choice dialogue cut) fixed (Systems 2573–2605). The Frostborn Vault placed on the Fields' fell; Stormwatch's face in beds with a lip; the star iron's cold light and its scorched, leaning wood; the oyster bed and the mine head drawn and asked (Look 2574–2601). The sea line in the game: six sea fish, two rays, jelly, squid, octopus, turtle, tidecrab, the grey seal with a galumph ashore; the spyglass held steady (Bodies 2575–2606). QA's deadkeys fix and the shard rebalance; a playtest; quest drafts III; the town's day proposal; Stump's concept. Build s1931.

**Under way.** No PR open. Every builder's next item waits on one of the eight answers above; systems on #1954, bodies on #1936 and #1950, look on #1952, #1958 and #1966.

**Blocked.** Nothing beyond those answers. The 22 Nov weekly run's leftovers stay in backlog I.

**Roadmap.** 352 of 455 stories done (351 of 454 on 23 Nov): the critic's 24 Nov HUD faults done. The new look is 7 of 18.

## 25 Nov 2026

**Waiting on you.** Four decisions: a town's night, 21 or 23 (#2008, B); knocking at a shut shop (#2009, A); the sea serpent's speed (#2012, B); one tidal race on the default seed (#2016, A). No merge waits for you.

**Landed on main since 24 Nov.** Sessions 2607–2644, built from your 24 Nov answers. A town's day: shops keep their trade's hours, the street by the hour, the guard's handover; market day by island and prices by home (×0.85 at home, ×1.2 abroad). The sea's creatures by habitat, the tidal races and the reefs. OG-037's ring gates in the world, the home province's 20 authored gates among them; the oyster bed, the Mark's mine head, the Gatelands' windmills and a lighthouse by 30 of 34 ports. The clergy dressed by island, the gate eel and the sea serpent, Stump in the creature kit, keepers of their own people. Loose hair under 70k triangles; the windmills' far copy keeps Dunmore under budget. A playtest, quest drafts, the sea's build sheet. Build s1967.

**Under way.** No PR open. Systems: market day's square and stalls. Look: the critic's ring-gate notes, then the yard lean-to. Bodies: the serpent's girth once #2012 is answered.

**Blocked.** Nothing beyond the four answers. The 22 Nov weekly run's leftovers stay in backlog I.

**Roadmap.** 357 of 465 stories done (352 of 455 yesterday). The new look is 7 of 18.

## 26 Nov 2026

**Waiting on you.** Six decisions: notification cards (#2047, C); towns' lots (#2053, A); levelling too slow (#2059); the Gatelands' relief (#2063, A); what a place sounds like (#2071, B); a long cloak worn back (#2082, C). One merge: *Fable: towns dressed* (#2058), CI green on 25fcbdd.

**Landed on main since 25 Nov.** Sessions 2659–2699. Seven fixes from your 25 Nov playtest (stamina, the guard, the sheathe, foe spacing). The light by the hour, tuned against P10b: the islands' palettes, haze, painted clouds, night's colour (deep work). The look judged against P10b: eight fixed views at High beside their panels. First-person hands are skin; bare fists balled. A death you feel: the music breaks and you fall. The sea serpent coils and can be driven off; the race's set on the minimap. The camel and the Caravan couch. Gate, fort and Hollow exits from inside; the yard's lean-to. Aurenne's and the Gatelands' skylines from afar; the Mark's woods are snow-pines. Stall keepers take their own names. A playtest, quest drafts, the sound design page, the notification-card concepts. Build s2012.

**Blocked.** Main's full check of 26 Nov: eight suites red with no fix yet, for QA to route. Nothing is reverted.

**Roadmap.** 367 of 484 stories done (357 of 465 yesterday). The new look is 9 of 18; the core loop gained *a death you feel*.

## 27 Nov 2026

**Waiting on you.** Two decisions: an Aurenne harbour town from the water (#2110, C: on a hill); the Mark upland view's camera, out of the snow-pine stand (#2120, A). No merge waits for you.

**Landed on main since 26 Nov.** Sessions 2700–2733 and *Fable: towns dressed* (#2058, which you approved): walled yards, gardens, paddocks, carts and paved squares in every town. Your six answers of 26 Nov built: the first levels cheap and quests pay toward a level; the five moments as cards at the top; your long cloak worn back; what a place sounds like (wind, water, the town by the hour, rooms' echo). The Mark's fells, black moor and snow-pine stands; the Gatelands' sea a dark slate. A herb, an item and the counter heard by what they are. Tab, Esc and the pack pause. The camel kneels. The beat and watch suites green again; the gate at dusk lit after all eight views. A playtest, quest review, the place-sound build sheet, the item-card concepts. Build s2046.

**Under way.** Bodies: Session 2733 (the camel's tail while it kneels), CI green. Look: the market stalls owed from S2713.

**Blocked.** Main's full check of 26 Nov: QA has triaged six of eight; bodies and innrooms followed. The 22 Nov weekly leftovers stay in backlog I. Nothing is reverted.

**Roadmap.** 374 of 490 stories done (367 of 484 yesterday). The new look is 9 of 18.

## 28 Nov 2026

**Waiting on you.** Four decisions: the item card and the herbal card (#2136, B); a lesser gate's surroundings (#2143, B); market stalls by island (#2149, B); ranged by job (#2153, B). One deep-work card to start: *Towns on terraces*. No merge waits for you.

**Landed on main since 27 Nov.** Sessions 2734–2764. What a place sounds like, parts 3–5: the ground underfoot, a gate heard from outside, a gate's bed by school. A stall and a keeper for every trade on market day; a ring gate's script lights its court. The Gatelands' dry-stone wall laid; the Mark's moor as juniper and heather; the Mark upland's camera out of the stand. A weapon rolls the range its sheet shows; a load no longer remakes your weapon; a counter never buys back for more than it asks; a trade undone teaches no Speech. Your long cloak worn back hangs closer at the arms. The Veiled Merchant and Fiontán in the kit's cast, with the face mask, ledger and wheel. Prototypes of the gate's surroundings and the stalls; a playtest, quest review 60 (clean), the ranged-by-job page. Build s2085.

**Under way.** QA: Session 2765 (the budgets), draft.

**Blocked.** Main's full check of 26 Nov and the 22 Nov weekly leftovers stay in backlog I with QA and the builders. Nothing is reverted.

**Roadmap.** 377 of 497 stories done (374 of 490 yesterday). The new look is 9 of 18.

## 29 Nov 2026

**Waiting on you.** One decision: foes and bosses, how foes fight together and bosses in phases (#2204, B). No merge or deep-work card waits for you.

**Landed on main since 28 Nov.** Sessions 2765–2813 and *Fable: Towns on terraces* in six parts (S2793–S2811): Aurenne's ports climb from their quays with three storeys and belvederes at the core; every island's ports and sloping towns on terraces, a share of the rest on made hills and a cart road's switchback. Your answers built: the Great Club between the mace and the war hammer; ranged by job (heads made at the bench and fire, the quiver key, fire arrows on braziers and webs, an arrow's noise, a shot that cuts a chandelier's rope); the item and herbal cards in coloured ink; the Weavers' outworks at every lesser gate; the creator's height in metres, the four of you by people, the build as five silhouettes, the peoples distinct in face, frame and colouring. Bláthnat's ivy, bluebirds and twigs. The gate's way in paved and lit, its haze rising. Every window amber at night. A shipyard by a Gatelands port. Build s2136.

**Under way.** Bodies: S2812 (the spyglass at Strong), CI red on #2221. Today's weekly run of every suite has not started.

**Blocked.** Main's full check of 26 Nov and the 22 Nov weekly leftovers stay in backlog I. Nothing is reverted.

**Roadmap.** 381 of 502 stories done (377 of 497 yesterday). The new look is 9 of 18; Towns on terraces done.

## 30 Nov 2026

**Waiting on you.** One decision: how fast a broken pack flees (#2253, A). No merge or deep-work card waits for you.

**Landed on main since 29 Nov.** Sessions 2816–2856. Foes and bosses B, four of seven parts: foes take turns (two blades and two bows at once), archers fight from cover, shields guard their archer and a wolf works round to your back, and one elite in a hard place's pack. The archer's draw and a defender's guard posed on the new bodies. Your A on #2236: the courtyard house takes a block on a terraced town. The sky hazed lilac-blue, the storm's indigo lid with its bolt, the full moon's blue night. The Mark's fells as crags under blue-black heather; the ring gates' way in as broken flagstones. The Gatelanders' freckles, the Veiled Merchant in OG-054's shapes, the pull's hands kept on the ledge. Twelve of the weekly run's reds fixed. A playtest, a build sheet, quest drafts, the rare-specimen concepts. Build s2172.

**Under way.** Bodies (#2264) and QA (#2265) runs open.

**Blocked.** The weekly run of 29 Nov: 12 suites still red, with QA and their owners. Nothing is reverted.

**Roadmap.** 383 of 503 stories done (381 of 502 yesterday). The new look is 9 of 18; the core loop 8 of 12.

## 1 Dec 2026

**Waiting on you.** Five decisions: how fast a broken pack flees (#2253, A), the dragon's tail sweep (#2269, B), a home ring round the start town (#2273, B), under the sea (#2292, B), the valley view's keep (#2300, A). The first three hold the last of foes and bosses B. No merge or deep-work card waits.

**Landed on main since 30 Nov.** Sessions 2857–2892. Foes and bosses B: the phase machine (a boss rears at 60% and 30%, slams, stands open), the breath and the master's charge, gate archers in cover, a held turn capped at two; bosses rear and stand winded in the open world. Elites marked: a scarred eye, gilt weapons, a clawed shoulder. The Gatelands' sea cliffs, jointed, with lit stacks, a sea keep and hill keeps on knolls; the harbour mirrors the golden hour; the Mark's air halved. The court sits you in the stocks. Small Wrongnesses drafted (unapproved); the settings concepts; a playtest. Build s2208.

**Under way.** Bodies S2893 (#2304): a fallen Captain's sword laid flat.

**Blocked.** The 29 Nov weekly run's reds, with QA and their owners. Nothing is reverted.

**Roadmap.** 385 of 509 stories done (383 of 503 yesterday). The new look 9 of 18; the core loop 8 of 12.

## 2 Dec 2026

**Waiting on you.** Two decisions: the home ring leaves the home island no tier-3 land (#2328, A), and moving the Gatelands street view to a thatched village (#2334, A). Neither holds work up. No merge or deep-work card waits.

**Landed on main since 1 Dec.** Sessions 2893–2932. Foes and bosses B: a pack whose leader falls breaks at 4.2 m/s and is gone past 30 m (your A on #2253). Below ground the survivors run and cower, a camp is one pack by its site, and a ship's last man goes over the side. Your B on #2273: the home ring, tier 1 within 400 m of Dunmore and tier 2 within 800 m. Your A on #2300: a town's keep, whole, on its rise. The Mark under snow: drifts white on the crests and lilac in the hollows, blue-black pines in thick stands, heather in hard patches. White water at the sea stacks, and the harbour deep blue under a low sun. Rears, guards and draws posed; a slight woman's shoulders and a garment fold fixed. The creator fits on one sheet, and the weekly run is now 32 shards. Build s2242.

**Under way.** Systems: the dragon's 90°/s turn and tail sweep (#2269 B), then skills and perks A.

**Blocked.** saltwater2 and blacksail were red on main this morning; S2931 (#2340) fixed them. The weekly runs' reds stay with QA and their owners. Nothing is reverted.

**Roadmap.** 390 of 512 stories done (385 of 509 yesterday). The new look 9 of 18; the core loop 8 of 12.

## 3 Dec 2026

**Waiting on you.** One decision: riding (#2371, A recommended: a horse for the road that grows by use, no fighting from the saddle). It is the systems builder's next build. No merge or deep-work card waits.

**Landed on main since 2 Dec.** Sessions 2933–2962. Your A on #2334: the street view moves to Droichead's thatched cottage, and the Gatelands thatch is weathered russet. A dragon turns at 90° a second and its tail sweeps its back. Surf at the Gatelands' cliffs; the Mark's fells in slate-blue scree; a ring gate's way in of worn earth, fallen stone and sunk flags. Fiontán's patched cloak and Bláthnat's bark arms. On ice a knock throws you 1.5× as far; an arrow is heard by what it lands in; First blood is written once a kind across reloads. A perk sweep found nothing. Build s2276.

**Under way.** Bodies #2380 (Fiontán's cloak and construct mask); QA #2381 (the new look's ledger: no suite reads red).

**Blocked.** Nothing new. The weekly runs' reds stay with QA and their owners until the 6 Dec run confirms the fixes. Nothing is reverted.

**Roadmap.** 392 of 515 stories done (390 of 512 yesterday). The new look 9 of 18; the core loop 9 of 12.

## 4 Dec 2026

**Waiting on you.** Nothing: no decision, merge or deep-work card.

**Landed on main since 3 Dec.** Sessions 2974–3007. Riding, your A on #2371: buy a beast at an inn's stable, four gaits, the whistle, fast travel in the saddle; a blow lands on the beast and a hurt one bolts home; it grows by the kilometres ridden, and a cog carries it in her hold. You sit astride it, weapon slung and skirt seated. Your B on #2393: the Wildbloom Fens, a 313 m boardwalk over the water with flowers in drifts. The Shattered Ridge on a Gatelands fell; the Mark's far peaks cut by dark rock ribs; storm light breaking through the lid, with far curtains of rain; dark rock and white water on the strand. Qarara climbs its hill again. Bláthnat's bluebirds, the Veiled Merchant's gold, softer hairlines. Build s2311.

**Under way.** Bodies #2415: in first person in the saddle the hands hold the reins. The critic's four riding notes (a clock six hours behind, a gallop in town, a silent whistle at a wall, duplicate inn names) are with the systems builder.

**Blocked.** Nothing. Main is green.

**Roadmap.** 395 of 517 stories done (392 of 515 yesterday). The new look 9 of 18; the core loop 9 of 12.

## 5 Dec 2026

**Waiting on you.** Two decisions: the camp's pass mark (take out the Captain's old phase-2 blow?) and seasons in play (what should the year change?).

**Landed on main since 4 Dec.** Sessions 3008–3043. Your C on #2430 is written: the spirit stag is a stag of light. Your A on #2433 is built: a seasoned beast steps over a poorer village's rail ring. Riding's loose ends: no gallop in a town, a whistle that finds a way round a house, the saddlebag, reins in both fists on the horse, mule, reindeer and camel. Aurenne's ports rise in merchant towers, a campanile and a harbour light on its mole. Town nights: lamps burn amber with a halo under a dimmer moon. The coast's rocks and cliffs in dark umber; the Mark's heather frosted. The tawny owl and the greylag goose, with the critic's face and bill fixes. The Mouth's rules ahead of its place; the day count reads the clock. Build s2351.

**Under way.** No PR open. Next: the look builder's fire for town nights (a question first), the bodies builder's folded wings, the systems builder's camp once you answer.

**Blocked.** Nothing. Main is green; every PR's CI green since 4 Dec noon, and the skip list is empty.

**Roadmap.** 395 of 520 stories done (395 of 517 yesterday; three added). The new look 9 of 18; the core loop 9 of 12.

## 6 Dec 2026

**Waiting on you.** Two decisions: fire in a town at night (a fire basket, torches at the doors, or neither) and the spring market's seed (what makes it worth buying).

**Landed on main since 5 Dec.** Sessions 3054–3088. Your A on the camp's pass mark: no phase-2 blow. Your B on seasons in play, in five parts: the cargo's year, the garden's, the harvest stalls and spring seed, the herbs', and the lean months in the Journal. Your C: the spirit stag of light in the night wood. The first jump points: the opening, riding, sailing, farm beasts, a gate's first hall, a lair, a wyrm, a lock, an inn, the owl. Towns lit at night seen from outside; warm crags read as rock; snow-pine copses on the Mark; reed beds, alders and willows along the fens. The owl's folded wing, a bird perched with its hind toe, the owl in a tree. An inn's meals read as food and drink. Build s2391.

**Under way.** No PR open. The weekly full run of 6 Dec has not fired yet; QA files its reds. Next: skills and perks A (systems), backlog L's bodies, the town's fire once you answer.

**Blocked.** Nothing. Main is green.

**Roadmap.** 399 of 523 stories done (395 of 520 yesterday; three added). The new look 9 of 18; the core loop 9 of 12.

## 7 Dec 2026

**Waiting on you.** Two decisions: the Eldertree Vale (how old the wood looks) and the valley view at a long lens. One merge: QA's time cap that follows the runner's speed (#2544, pipeline).

**Landed on main since 6 Dec.** Sessions 3089–3127. Your B on fire at night: a basket in the square, torches at the inns and the market's arcade. Your C on the Veilwood: the chapel in its dell, the dead ring, mist and drifting wisps. Your A on the geese: a gaggle on the Gatelands' plains and fens that grazes in bouts. A camp wakes whole; the spring seed yields 6. A long skirt's back hem keeps with the walk and the run. A foe carries its sword lowered until it wakes. The street's cottage weathered; the keeps' far copy in the near model's tone. The 6 Dec weekly run's 28 reds triaged to their owners and being fixed. The gaggle and owl jumps fixed; a room's jump starts sheathed. Build s2426.

**Under way.** Bodies #2553 (grazers bow to the grass) and QA #2554 (`guardsindoor`), both landing on green. Next: the farm's hen, `ragdoll` on slow runners, the long lens once you answer.

**Blocked.** Nothing.

**Roadmap.** 401 of 528 stories done (399 of 523 yesterday; five added). The new look 9 of 18; the core loop 10 of 13.
