# Quest review — the dialogue police

Every player-readable string added or changed in `index.html` and, since the split (Session 379), `js/*.js`, checked against the canon's register (§2) and facts. Findings are applied by the builders **exactly as written**, without a decision. The quest writer never edits `index.html`.

## Reviewed to

| Branch | Reviewed to | Note |
|---|---|---|
| main | `29e90bb7` | run 69: Sessions 3067–3118 as merged (build s2415), about 20 new player-readable lines, all the narrator's: the garden's *Planted. Ready in {n} days.* and *You have no {second}.*, *Seed {second}*, the stalls' *The Harvest, {town}’s market* and *Seed, {town}’s market*, the guide's *Plentiful in {season}.*, the Due line *Grain is dear in the Mark until Thaw.*, the factor's *cheap at the harvest* / *dear in the lean months* / *cheap at the shearing* / *dear in the cold months*, *{foe} roars.*, and the jump list's names and questions (Michael's own tool). Clean |
| (open PRs) | — | run 69: none open from an auto/* branch |
| main | `f7f88902` | run 68: Sessions 3030–3066 as merged (build s2378), about 40 new player-readable lines: the ostler's care in four voices, Finding 59 applied word for word (S3030, `MOUNT_CARE_LINES`), the jump list's names and questions (S3055–S3064, Michael's own tool, plain), *That world is gone.*; the owl, the goose, the stone, the rail and the crags add no line. Clean |
| auto/bodies-3066 | `d7b80254` | run 68: open PR #2491 (the legs over the rail, `34-creatures.js`): no line a player reads |
| main | `02b306f4` | run 67: Sessions 2989–3029 as merged (build s2334), about 45 new player-readable lines: riding as merged, Finding 58 applied word for word (S3001, `MOUNT_LINES`), the bolt, the care, the keep, the hold and the whistle's way, and the Mouth's carving (S3019). The narrator's are clean. One finding (59): the ostler's care topic in one voice again |
| (open PRs) | — | run 67: none open from an auto/* branch |
| main | `112673ec` | run 66: Sessions 2953–2988 as merged (build s2297), three new player-readable lines, the counter's and the loot's: *{item} is not worth a coin at the counter.*, the sale's *(the Crown's twentieth, {n})* (the one-piece sale's words, now on a stack too, S2970), and *Too heavy to carry!* said once for Take all (S2977, the line as it was). The arrows' landing, the stolen goods worn, the tally of gold, the First blood kept across a load, the storm, the strand and the far range add no line. Plain voice, no person speaks. Clean |
| auto/systems-2987 | `d6c9e54d` | run 66: open PR #2402 (riding, Sessions 2989–2991, `10-player.js`), about a dozen new lines. The narrator's are clean (*You whistle. Your {beast} comes.*, *… is too far off to hear.*, *Your {beast} is here.*, *Nothing outside hears you whistle in here.*, *Too steep for your {beast}.*, *Bought a {beast} at {inn} for {n} gold.*, the saddle's prompts). One finding (58): the innkeeper sells the stable's beasts in one voice on every island |
| main | `5f0f8173` | run 65: Sessions 2916–2952 as merged (build s2264), four new player-readable lines, all the narrator's at the dragon's tail sweep and a lair beast's charge (S2935, S2942): *{foe} swings its tail round.*, *{foe}’s tail sweeps you aside: {n}.*, *You roll under the tail.*, *{foe} bowls you over: {n}.*; *{site} is quiet now.* unchanged (a broken pack now clears its camp, S2920). The break, the packs, the stocks' hands, the ice's knock, the keeps, the heather and the surf add no line. Plain voice, no person speaks. Clean |
| (open PRs) | — | run 65: none open from an auto/* branch |
| main | `585c10f7` | run 64: Sessions 2882–2915 as merged (build s2227), five new player-readable lines: the creator's sheet (S2900: *Your look*, *Your beginning*, *Shuffle*, *‹ drag to turn ›*), and the bag's card no longer offering *Click to use* on Lantern Oil (S2906, a line removed). The stocks' bench (S2892), the foes' detour (S2888), the poses and the land add no line. The sheet's plain voice; no person speaks. Clean |
| auto/bodies-2915 | `7d0ce0cb` | run 64: open PR #2324 (the cowering pose in `32-people.js`): no line a player reads |
| main | `18787a57` | run 63: Sessions 2844–2881 as merged (build s2195), seven new player-readable lines, all the narrator's at a boss's moves (S2862–S2865): *{foe} draws breath.*, *Fire! {n} damage.* and *The fire misses you.* kept as they were, *{foe} rears up to strike the ground.*, *{foe} slams the ground under you: {n}.*, *{foe} lowers its head.*, *{foe} runs you down: {n}.*; the boss bar's ticks moved to 30% and 60%; the elites, the archers, the guards, the crags, the stacks, the keeps and the courtyard house add no line. Plain voice, no person speaks. Clean |
| (open PRs) | — | run 63: none open from an auto/* branch |
| main | `bfdae42e` | run 62: Sessions 2794–2843 as merged (build s2157), about 20 new player-readable lines: the creator's sheet (S2796, S2804–S2808: the drawn styles *Shorn*, *Cropped*, *Short*, *Shaggy*, *Long*, *Tied back*, *A braid*, *Two braids*, *A bun*, *A crown braid*, *A plait over the shoulder*, *Shaved sides*; the beards *None*, *Stubble*, *Trimmed*, *Full*, *Long*; *Height* with its metres and *1 cm shorter*/*1 cm taller*; *Build* with *Slight*, *Lean*, *Middling*, *Broad*, *Strong*); the turns (S2843) and the terraces, windows and storm add no line. The sheet's plain voice; no person speaks. Clean |
| (open PRs) | — | run 62: none open from an auto/* branch |
| main | `7c20ecc1` | run 61: Sessions 2753–2793 as merged (build s2112), about 40 new player-readable lines: the arrows by head (*Hunting Arrows*, *Broadheads*, *Bodkins*, *Fire Arrows*, the heads' sayings, *five arrows of any kind, dipped*, *No other arrows in the bag.*), the chandelier's *The rope parts.*, the item card (*Click to wear*, *Slot is empty*, *Click to eat · sells to apothecaries*, *learnt at the mortar*, *study to discover*, the riders' *… fire a blow*, *Light armour · 3% harder to notice while sneaking*, the hobnails' line), *Wooden Great Club*. The narrator's plain voice and the sheet's; no person speaks. Clean |
| auto/bodies-2793 | `c946fb1b` | run 61: open PR #2196 (the builder's resting hands): no line a player reads |
| main | `337ac6e2` | run 60: Sessions 2720–2752 as merged (build s2070), about 25 new player-readable lines: the notice cards (S2724ff: *New quest · {giver}*, *Done — report to {giver}.*, *Complete*, *Discovered*, *Level {n}*, *{Skill} rises to {n}.* with *{Attribute}’s skill*, *{Word}, held*), the level's line on the sheet (*marks … of … to the next — rest in a bed*), the Magic page's laid riders (S2747: *it freezes: the wave stands as a bridge …*, *it is hot …*, *it lights … m around for its time*, *the first foe across it is rooted … s*, *you heal … a second while you stand in it*, *it throws: the pillar throws you as it rises*, *{Word} does nothing to it laid*), the creator's *Wooden Bow* and *Wooden Great Club*, *Fists*, the quality row's *Ambience*. The narrator's plain voice and the sheet's; no person speaks. Clean |
| (open PRs) | — | run 60: none open from an auto/* branch |
| main | `dbd58acc` | run 59: Sessions 2685–2719 as merged (build s2033), about 15 new player-readable lines: Finding 57 applied word for word (S2688, `keeperVoice`, the knock and the refusal by people, at `knockDoor` and `openShop`); the port's foreign stall (*From {island}, {town}’s market*); the ship's arms rack (*No weapons in your bag.*, *The rack is empty.*); a herb's *Picked {herb}!* kept as it was; a quest that unlocks one (*{giver} has something for you: {title}.*, *{title} — speak with {giver}*). The narrator's plain voice; clean |
| (open PRs) | — | run 59: none open from an auto/* branch |
| main | `0d44ed6d` | run 58: Sessions 2632–2684 as merged (build s1995), about 30 new player-readable lines: the sea serpent and its scale, the reef, the market stalls and the island's market day, *{place} discovered*, the knock at a shut shop. The narrator's lines clean; one finding (57): the keeper's answer to the knock, and the refusal of a known thief (S156, never read before), in one voice on every island |
| auto/bodies-2684, auto/fable-light-grade, auto/fable-town-dressing | `d55f9f5d`, `6fc93d4d`, `18053e9a` | run 58: open PRs #2065 (`34-creatures.js`), #2062 (`89-world-land.js`) and #2058 (`83-world-generator.js`, the towns' dressing): no line a player reads |
| main | `f6428797` | run 57: Sessions 2593–2631 as merged (build s1952), about 20 new player-readable lines: the sea's creatures' names (*Starweed Ray*, *Sea Turtle*, *Tidecrab*, *Lantern Jelly*, *Coastal Tuna*, *Drifter Squid*, *Skyskimmer*, *Abyssal Angler*, *Blackcurrent Eel*, *Sailfin Ray*, *Reef Moray*, *Stonefish*, *Giant Octopus*, *Grey Seal*; *Gate Eel* and *Sea Serpent* named but not yet rolled), the dialog's fold cue *▾ more below*, the lord's *How fares the town?* with its stray space gone (no word changed), the shops' hours by trade (no new line: *locked till* reads the trade's opening), the weapon glyphs and the plate's tooltip. Plain names and the narrator's UI; clean |
| (open PRs) | — | run 57: none open from an auto/* branch |
| main | `0955a985` | run 56: Sessions 2557–2592 as merged (build s1915), about 40 new player-readable lines: Finding 56 applied word for word (S2558, the lord's six refusals of the great forge by people and reason, the narrator's line kept for `showMsg`); the still and the vial (*Glass Vial*, *A draught is bottled in a glass vial.*, *Press 'E' to work the still*, *It takes {n} bronze ingots (you have {n}).*); the recipe leaf (*The mortar*, *Recipes*, *Made*, *Nothing between them*, *Study to discover*, *Chosen, without its specimen: you carry none.*, *Three herbs ask Alchemy 50.*, *no pair has failed you*); the great forge's corner (*Press 'E' to work the forge*, *The great forge stands in the corner of the hall, by the door.*); the vitals plate's tooltips (*Bare hands · Inventory (I)*, *No magic (F)*); the compass's *Exit*. The narrator's plain voice throughout; clean |
| auto/bodies-2593 | `24bce157` | run 56: open PR #1963 (the spyglass raise in `54-thirdperson.js`: no line a player reads) |
| main | `12b04fd5` | run 55: Sessions 2512–2556 as merged (build s1879), about 60 new player-readable lines: the still and the drying rack (*Still*, *Draught of {brew}*, *Dried {herb}*, *It takes two tinctures of the one brew.*, *The still is {n} gold.*, *Hung, with a salt. Ready in {h} hours.*, *It wants a salt.*, *Hang a herb*); the deep pearls (*Press 'E' to open the oyster*, *A deep pearl.*, *The oyster is empty.*, *Only the shell is left.*, *Deep Pearl*); the forge by grade (*This forge works to {metal}. {Metal} wants a town’s forge.*, *No smith keeps this forge.*, *The smith asks {n} gold for the forge.*); the bedroll's prompt; *You cannot pass time in a dungeon.* The narrator's plain voice throughout. One finding (56): the lord answers *The great forge.* in the narrator's words and a stat line |
| (open PRs) | — | run 55: none open from an auto/* branch |
| main (run 54) | `84d863eb` | run 54: Sessions 2471–2511 as merged (build s1838), about 70 new player-readable lines: rare materials B's (*Star Iron*, *Obsidian*, *Skywood Log*, *Skywood Plank*, *Sigil stone of {School}*, *Dragon Scale*, *The rock turns the iron. It wants a steel pick.*, *The star iron turns the steel. It wants a mithril pick.*, *The skywood wants a steel hatchet.*, *The star is all cut out.*, *The stone is cut out.*, *You set to the sigil stone.*, *It wants a sigil stone, cut in a failing gate.*, *It needs a plank for the haft.*); the fallen star's news (*A star came down past {place}.*, in `liveRumours` beside the warm stone's, plain enough in every people's mouth) and the map's *A fallen star*; the ground underfoot (*Snow*, *Deep snow*, *Mud*, the ice's pill) and the hobnails (*Hobnails*, *Hobnailed*, *Draw the nails*, *No smith here nails boots.*, *Your boots are nailed.*, *The nails are drawn.*, *The smith asks {n} gold to draw them.*); the Hollow's place name (*The Hollow Below*) and its ways out (*Back along the passage to the mouth*, *Up the stair to the hatch, or west to the pit*, *E at the ladder to go on deck*); the animals' *Reindeer* and *Frost Troll*. The narrator's plain voice throughout; *Mithril* is the materials table's own tier. Clean |
| (open PRs) | — | run 54: none open from an auto/* branch |
| main (run 53) | `c8337528` | run 53: Sessions 2435–2470 as merged (build s1801), about 15 new player-readable lines: Finding 55 applied as written (every Mastery name in `WORDS` and `SPELLS` the canon's); the keep's cache (S2469: *Press 'E' to take what the niche holds*, *In the niche: {things}.*, *The niche is empty.*, *The dark stone gives way, and a niche stands open.*, *You stand at the niche, and its seal gives.*, *Rubbing: {gate}*); the shortcut back (S2470) and the Scarred Gate (S2468), no line; the coach seat's reload, the draw and the sheathe, no line. The narrator's plain voice; clean |
| auto/bodies-2471 | `72278f82` | run 53: open PR #1835 (the draw and the sheathe in `54-thirdperson.js`: no line a player reads) |
| main (run 52) | `25167512` | run 52: Sessions 2398–2434 as merged (build s1768), about 50 new player-readable lines: the spells' touches on the gate's things (*The brazier catches.*, *The web burns away to its moorings.*, *Nothing within reach.*), the gate's secrets by school (*The stone leaf grinds aside.*, *The block lifts and lodges on the lintel.*, *The stone does not answer that word.*), the barricade, the hollow slab and the pick (*Press 'E' to prise up the slab with the pick*), the sluice, the lift, the vane, the plates in sequence and the script (*The script is closed to you.*, the cold reading's *Something at the edge of your attention turns to look. You are colder.*, which is §3.3's window exactly), and the ship aground. The narrator's plain voice throughout; no person speaks. One finding (55), on the composing page, not on this diff: eight words have no true name though the canon gives one |
| (open PRs) | — | run 52: none open from an auto/* branch |
| main (run 51) | `dedc6788` | run 51: Sessions 2365–2397 as merged (build s1730), about 45 new player-readable lines: the festivals' last lines of drafts II and III (the Caravan's trader, the occupied Strait Fair and Caravan, the five *abroad* lines), word for word against the drafts; what a gate keeps (S2370–2376): the coffer's prompts and *The script round its lid is closed to you.*, the arc's lines (*An arc of {School}'s armillary: n of 3.*, *2 of 3 of Tine's armillary*, *A spare: gate salvage*), the crystal (*You set to the crystal.*, *The crystal is all cut out.*, *You need a pick.*), the join (*You set the arcs together.*, *The three arcs close into one: {School}'s armillary.*), the forge's *Set a crystal* and its refusals, the compass's *a shut coffer*, *A dead delver*, *A cold camp* and the journal's placeholder *The pages are stuck together with damp.*: plain narrator's English, in register. The guard's filter (S2385) adds no line. Clean. The armillary's names, the Crown's and the Prior's words and the eight journals are drafted this run (*What a Gate Keeps*, unapproved) |
| main (run 50) | `f05c131a` | run 50: Sessions 2317–2364 as merged (build s1695), about 130 new player-readable lines: the festivals' acts, keepers and evenings built from drafts I–III (the ribbon, the cup, the log, the night sat out, the lanternmaker, the wager on the boats, the caravan-master, the lampseller, the bursar, the alehall's Blaze and First Snow, the lords' day lines, the Commencement's reading, the ledger at dusk), checked line by line against the drafts: word for word, the draft's *A pause.* set as *…* and its italics dropped, both fine. Findings 52–54 on main as written (S2318). The disputation (S2319) speaks in placeholder lines (*The examiners are seated…*, *The examiners allow it.*, *You leave the table. The examiners enter it as withdrawn.*, *No disputation this year. The town has not subscribed the purse.*): plain and in register for the narrator, and draft IV (*Festivals on the Calendar, IV*, unapproved) replaces them with the examiners' own when Michael approves it. Bridges' foes, the guards' dress, the kit's rooms and the save store's errors (console only): no line a player reads. Clean |
| auto/bodies-2364 | `3c46de5e` | run 50: open PR #1713 (the guild livery's cape in `32-people.js`: no line a player reads) |
| main (run 49) | `5dd85826` | run 49: Sessions 2285–2316 as merged (build s1662), about 110 new player-readable lines: the nine festivals' greetings and due lines (*Festivals on the Calendar* I–III word for word, the draft's straight quotes curled), Findings 48–51 applied as written (the family's thanks by people, the Aurennais lord's bridge, the rider and the official by people, *Let me see your pack.*), robbing the road's people, Riverfair's butts and the Strait Fair's ring (S2314–2315, the narrator's plain voice, with placeholder speakers). Three findings (52–54), on the ring's fighters' names and the contests' hours and thin year |
| auto/qa-2304 | `40258bc7` | run 49: open PR #1651 (`.github/`, `docs/`: no line a player reads) |
| main (run 48) | `7f5000c6` | run 48: Sessions 2243–2284 as merged (build s1632), about 75 new player-readable lines: the tithe-ship, the fence, gate salvage, the road's people (the merchant, the pilgrim, the mourners, the family, the rider, the official) and the bridge down; four findings (48–51), all on the road's people's voices |
| auto/qa-2255 | `c667a247` | run 48: open PR #1596 (tests and `docs/pipeline.md`: no line a player reads) |
| main (run 47) | `69487e1b` | run 47: Sessions 2203–2242 as merged (build s1594), about 90 new player-readable lines: the pack, the rod, the net and the spyglass (the Kit tab's rows, *You cast the line.*, *A bite! Strike!*, *It got away.*, *You pay the net out over the side.*, *Sighted: {name}. Pencilled on your map.*, the ship's card's *A black sail* and *A merchantman*), the three courts (restitution, the stocks, the claim fought to a yield, the Compact's ledger, prison, the contract) and poaching. The narrator's plain voice throughout, right for it. Two findings: the chase's lord sells his licence as a clerk (Finding 46), and the yield still offers *a night in the cells* where the Crown's court gives the stocks and the Compact's gives its prison (Finding 47). Owed words the systems builder left to me (the reeve, the forester, the courts' spoken lines): drafted, *The Three Courts* |
| auto/bodies-2242, auto/systems-2240, auto/qa-2239 | `8f37052b`, `038aa9fc`, `a83d719e` | run 47: open PRs #1578 (the forester's and the inquisitor's dress in `32-people.js`: no line a player reads), #1576 (sacrilege: *Gate salvage, in a Prior's town: the {item} is taken for the Church, and {town} will not forget it.* and its log line, the narrator's, fine; the keeper's own word is in *The Three Courts* §5) and #1573 (tests only) |
| main (run 46) | `6372d862` | run 46: Sessions 2175–2202 as merged (build s1561), about 12 new player-readable lines: my own S2174 (*The Last Entry*, the draft's words, its back by the deaths: *Has not died. I would have known.*, *Died once. Stood up once. Where do you go?*); the garden's refusals (*{crop} does not grow in a bed.*, *{crop} will not grow on this island.*), the narrator's plain voice; the coaching road's vehicles by island (*the Crown's coach*, *the carved wagon*, *the covered carriage*: the Crown is canon's, §13, and *every “royal” string means this crown*); the ring's *Onlooker* and *Old Onlooker*; the hunting cabin's name; clean. The systems builder asked (Slack, 12 Nov) whether fold 7 of the worn paper reads as barely legible or only careless: read from `docs/prototypes/worn-paper-fold7.png`, it is a loose, tired hand, wide-spaced and leaning, and still easy to read. That is enough. The draft asks the hand to loosen fold by fold, not to hide the names: Ashenmoor's dead must be read, and the three blots are where the hand fails. The bodies builder's seal for Aldwyn (Slack, 13 Nov): the canon gives the Royal Mage Corps no device, so his own wheel-and-compass stands. Run 45 to `76ad904b`: Sessions 2130–2173 as merged (build s1530), about 110 new player-readable lines: my own S2130 (*Under Another Flag* §1–2, the draft's words); resources and crafting B's racks, fittings, clay, oven, kiln and garden (*Tanner’s rack*, *Drying rack*, *Shovel*, *Leather*, *You dig into the bank.*, *The bank is dug out here.*, *Clay is dug at a river’s or a lake’s edge.*, *Planted. Ready in …*, *The bed is bare.*, *It wants a salt.*, *Hung, with a salt.*, *The house has room for …; take one out first.*, *This is not your house.*, *Esc as you were*); the field guide (*A Field Guide to the Three Islands*, its preface, *Common*, *Uncommon*, *Rare*, *(seen shut)*); the nine rare specimens and their hours (*Bloodreed*, *Ironleaf*, *Miragebloom*, *Moonfen Orchid*, *Skyshard*, *Saltcrystal*, *Snowshroom*, *Sunglass*, *Whispercap*; *It opens at dusk.*, *It opens after a storm.*, *When it opens is not yet known.*), the catalysts (*Revealing*, *Steeping*, *Lasting*, *Binding*, *Nothing is left but harm. The herbs are kept.*); the animals' *Glacial Marmot* and *Greenward Stoat*; clean. The systems builder asked (Slack, 12 Nov) for my word on two names: **Skyshard** and **Saltcrystal** stand. The canon is silent on both; Skyshard's line (*A clear crystal of the high fells, bared by the storm’s rain.*) makes it a crystal of the ground, not a stone from the sky, and Saltcrystal (*Salt grown into clear cubes where the shore has dried.*) reads as a kind of the salt the harbours sell, which is what it is. A line for Edna giving the guide away is a rule (who gives it, and when), not a review: it waits for a draft. Run 44: Sessions 2093–2129 as merged (build s1496), about 20 new player-readable lines: my own S2093 (*Under Another Flag* §6–7, the draft's words); resources and crafting's first session (*Skinning Knife*, *Hide*, *Salt*, *Skin it (2 s)*, *Skinning…*, *Wants a skinning knife*, *You need a skinning knife to take the hide.*); the wake slip's full stop; Gaoth's *Gale Wisp* and *Dusk Eagle*; the swords' makes (kept on the item, not named to the player); the merchantmen's banners (no line); clean. Run 43 to `bd823074`: Sessions 2055–2092 as merged (build s1463), about 60 new player-readable lines: my own S2055 (*Under Another Flag* §3–5, the draft's words); Finding 45 applied as written (S2058); camp and rest B's beds, rolls, tent, lean-to and the broken night (S2085, S2088–2091); the cellar barrel's prompt; the wayside's *An unfinished camp*, *A merchants’ camp*, *An abandoned expedition*; clean. Run 42 to `b7e76d9d`: Sessions 2021–2054 as merged (build s1424), about 110 new player-readable lines: my own S2021 (*The Hedge*, the draft's words, with devlog 2021's plain fixes); Finding 44 applied as written (S2026, the farmer's refusal by people); cooking B's dishes, bakes and cups (*Root Stew with Oats* and its kin, *Fish Pie with Rye*, *Wheat Bread*, *Baked Fish*, *Roast Meat*, *Apple Cider*, *Berry Mead*, *Buttered Ale*, *Date Wine*, *Mint Tea*, *Wheat Beer*, the riders *Filling*, *Restoring*, *Rich*, *Warmth +1*, *Cool +1*, *A bake needs an oven.*, *A dish needs a pot: a hearth, or a mess kit at the fire.*, *Cook it at a fire.*, *You are still drinking.*, *A dish new to you.*, *keeps {n} days more*, *turned: half as long*), the *Mess Kit* and *Clay Pot*, the inn's *What’s cooking?*, the gate-fouled water (*It smells of the gate.*), Súil's seeking (*{word} seeks*, *the nearest unread stone*, *The eye finds nothing of {word} this side of the water.*), the map's *Off the road*. One finding (45). Run 41 to `9814d1b4`: Sessions 1981–2019 as merged (build s1388), about 30 new player-readable lines: my own S1981 (*The Child at the Gate*, the draft's words, with devlog 1981's plain fixes); water B's vessels and drink (*Waterskin*, *Canteen*, *Flask*, *Bottle*, *Boil Water*, *Melt Snow*, *Raw water, or water in a canteen*, *It would not slake a gull.*, *Your water is full.*, *You fill {vessel} at the well. It smells of the sickness.*, *The water is foul. Your stomach turns.*, *Watered: stamina regenerates a tenth faster, and Cool 1 in the heat*, *You pour the {vessel} through the charcoal. The water runs clear.*, *Queasy*); the wayside's *An overturned coach* and *By the road*; a farm's beast taken (*{name} saw you take what was not yours.*, the farmer's refusal); the animals' names in the hunt's list. One finding (44). Run 40 to `de0a29e1`: Sessions 1947–1980 as merged (build s1356), about 40 new player-readable lines: my own S1947 (*The Stuck Cart*, the draft's words, with devlog 1947's plain fixes); the save menu as *The Register* (S1965: *Choose a day to go back to.*, *An empty leaf*, *Choose a leaf to write this day in.*, *Not yet written in the register*, *Saved before the register kept the day.*, *Press again to load: the day as it was. What you have not saved is lost.*, *Press again to write over Slot {n}. The day it holds is lost.*, *Delete this save*, *Delete all their saves?*, *No saves yet.*, *Nothing written for this character.*, the people's names); *Cypress Blossom* (S1950); *The Academy* (S1963); the farms' *Cow*, *Sheep*, *Goat* and *Hen* (S1973). Clean: the Register's lines are the narrator's plain voice, and *the day as it was* sits well beside the calendar's. Run 39 to `4c70d9c1`: Sessions 1906–1946 as merged (build s1320), about 70 new player-readable lines: my own S1908 (*A Rubbing to Be Read*, the draft's words, with devlog 1908's plain fixes) and S1910's reading from the bag; Finding 42 applied as written (S1909); the Mark's nine and Aurenne's eleven herbs (*Icebloom*, *Frostcap*, *Rimeberry*, *Snowthyme*, *Pine Resin*, *Shardmoss*, *Glacier Lily*, *Gnarlroot*, *Stormthistle*, *Sandlotus*, *Amberbloom*, *Sagepalm*, *Sunpetal*, *Saltthorn*, *Drakesage*, *Spicethorn*, *Jade Aloe*, *Sunfungus*, *Cyprus Blossom*, *Desert Truffle*, and their one-line descriptions); climate B's grades (*Cold*, *Bitter*, *Hot*, *Scorching*), the meals' *Warmth 1* and *Cool 1*, *Plate · heavy in the sun*, the *Fur-lined Cloak* and the *Aurennais Short Cape*; a failing gate's corrupted animals (*Frost Wraith Bear*, *Blight Boar*, *Stag of Shadows*); a merchantman's hands (*Deckhand*, *Her hand cuts one of your lines.*, *Her hand cuts the last line. The {ship} is free of you, and runs.*); her banner at the yard (*She flies {nation}’s banner.*, *Her banner is struck.*, *She flies it already.*, *No such banner.*). One finding (43). Run 38 to `18244a5c`: Sessions 1857–1905 as merged (build s1282), about 40 new player-readable lines: my own S1857 (*A Fish for the Wedding*, the draft's words); the wedding's stew (*Hot Stew — the wedding’s meal, on the house.*); the plants that mark a gate (*Lichenbloom*, *Gatelotus*, *Gate Resin*, *Caverglow*, *Small caps that glow on a cave wall.*, *{plant} grows by a {cond} gate, coloured by its school. You will know it again.*, the map's * · {cond}, of {school}*); the chart table (*Press 'E' to read the chart*); the implements' rules (*Held 5.5 m · Laid 16 m*, *{school} −10% mana*); the *Market House*; OG-040's beasts by the catalogue's names (*Glasswing*, *Stormplume*, *Redcrest*, *Sunfan*, *Bellthroat*, *Crownstag*, *Lanternfox*, *Thornrunner*, *Frostmane*, *Stonejaw*). One finding (42). Run 37 to `94c58169`: Sessions 1817–1856 as merged (build s1243), about 70 new player-readable lines: my own S1817 (*A Prayer Carried*, the draft's words); the ship's crew by people (the carpenter's *A patch is a prayer with nails in it*, the cook's *I was engaged to cook, not to wish*, the navigator's *A pilot with no table is a harper with no harp*); naval combat's fire pot, ballista, broadside and black galleon (*The black galleon runs out her guns.*, *Grape sweeps her deck*, *The {ship}'s hands put out the fire in her rig.*, *{town} will not forget it.*); the yard's renaming and colours (*The {old} is the {new} now.*, *This yard paints only ships of its own island’s build.*); the magical implements (*{make} Tome*, *Orb*, *An orb keeps only a sent or a touched word.*, *The word kept in the orb fades.*); Speech's *Hearing*. Clean: each crew line holds its people's register (the Gatelander's proverbs, the Markman's *aye* and no honorific, the Aurennais's *Master* and contract terms, no oath). Run 36 to `62b2141b`: Sessions 1776–1816 as merged (build s1202), about 60 new player-readable lines: my own S1776 (*The Watch*, the draft's words) and S1789's sleep slip; naval combat's hooks and boarders; the under-places' names; the animals that answer back; Speech and Locks 75–100's log lines. Four findings (38–41). Run 35 to `e8e8cd32`: Sessions 1722–1775 as merged (build s1171), about 70 new player-readable lines: my own S1722 (*The Borrowed Thing*, word for word, its added lines as devlog 1722 lists them); the ship's fittings, rack, crew and figureheads (*She has no bunks for a crew.*, *Her bunks sleep two, and both are taken.*, *The carpenter's patch holds: hull {n} of {max}.*, *The cook has a {meal} in the sea chest for you.*, *The black sail sees the maiden at your bow and holds off. Ten seconds, no more.*, *the Wreck’s Maiden*, *the Weaver’s Shuttle*, *the Gate Stone*, the yard's carved *harp*, *dragon prow* and *sun*), the bench (*Splice with heartwood*), the cellar's and caves' prompts, the islands' 33 animals by the catalogue's names (OG-009, OG-030, OG-031), *Caught a Trout.* One finding (37). Run 34 to `1cb42422`: Sessions 1677–1718 as merged, about 40 new player-readable lines: my own S1677 (*The Debt*, word for word); Finding 36 applied as written (*No words known — they are carved in the walls of the old gates.*); magic B's touch on things and locks (*The brazier catches.*, *The web burns away to its moorings.*, *The pool freezes over.*, *The brush catches and burns.*, *Frost creeps into the lock’s works.*, *The works are stiff with frost.*, *The pin drops; the stiff works spare the pick.*); the yard's evening brawl (*Press 'E' to call a brawl: {n} gold a side, fists*); the guild hall's members (moved, unchanged); the animals' names (*Deer*, *Hind*, *Red Fox*, *Brown Hare*, *Badger*, *Otter*, *Raven*, *Crow*, *Trout*). Clean. Run 33 to `8c004759`: Sessions 1600–1676 as merged, about 140 new player-readable lines: my own S1600 (*Say the Name at the Door*, word for word); magic B's composing page, the readings, the hermits' words and the rubbings, Dorcha, Fréamh, Dul Thart and the schools' perks at 25–100 (*Steady voice*, *Thrift*, *Long burn*, *Catching*, *Deep cold*, *Shatter*, *Standing stone*, *Arrow ward*, *Long step*, *Unseen*, *Warm hand*, *Dawn*, *High wind*, *Downwind*); the arenas, sessions 1–5 (the yard's spar and brawl, the ladder, the wager, the fixer, the post, the title); the dungeon's prompts (*Press 'E' to work the forge*). One finding (36); the arenas' placeholders are answered by the draft *The Mark's Rings*. Run 32 to `6e6d9d7f`: Sessions 1555–1599 as merged, about 120 new player-readable lines. My own S1554 (*The Unanswered Letter*, word for word). Magic B's words, forms and tutor (the 24 words' Irish, English and Mastery names, every Mastery name the canon's §7 table; *What forms will you teach me?*, *At your rank: …*, *Study {word} with the tutor (two hours)*, *{word}, {English}. Say it slowly the first few times.*, *A copy of {word}. Without the word from its stone, the pages are only ink.*, *The words you hold are not yet spells you can cast.*, *The words won’t join.*, *Your book holds eight.*, *Too near the wall to lay it.*, *Sioc lays a floe only on open water.*, *Not enough mana: the word takes {n} health.*). Heartwood and Lodestone (*You need a heartwood log.*, *You set the heartwood to the mast.*, the perk's line). The rail (*You go over the side.*). The timber task (*{guild}: that's the timber. Come back.*). The herring and the Waylamp's mesh. Clean. Run 31 to `69df6d6b`: Sessions 1510–1553 as merged, about 90 new player-readable lines: my own S1510 (*A Fever*, word for word), felling (*You set to the tree.*, *The tree falls. {n} Logs.*, *It is down already.*, *Stand at a tree to fell it.*), the bench and the bowyer (*Planks*, *Spar*, *Longbow*, *War Bow*, *Wooden Buckler*, *Patch the hull*, *Splice the rig*, *Work it at a bench: a joiner’s kit is one.*), the ship's field work (*She must be hove to, and you at her side or in her cabin.*, *Her hull is as sound as field work makes it … The rest is the yard’s.*), the fletched arrows by metal, the Fighters' *Supply* (*The armoury is short of {ore}. Dig {n} from the veins of this country and bring them here.*), the shipwright and Corwin's note, the snapped pick heard (*{keeper} heard the pick snap.*), the new perks (*Field splice*, *Tight seams*, *Shipwright’s hand*); clean. Run 30 to `9e4fec68`: Sessions 1472–1509 as merged, about 160 new player-readable lines: my own S1474 (*The Aurennais Register*, word for word), survival B's herbs, brewing, fires, meals, veins and the forge (*The fire catches.*, *You need a mortar and pestle.*, *The vein is worked out.*, *Smelt it at a forge.*, *The smith asks {n} gold for the forge.*, the 22 effects' names, the meals, the perks), the lone farms (*{name}'s Farm*), S1508's *Walk south to exit* for a byre or barn; clean. Run 29 to `54d7cec6`: Sessions 1432–1471 as merged, about 90 new player-readable lines: my own S1432 (*First Words*, the approved draft's tables word for word), the crossbow's (*The crossbow is spanned.*, *The crossbow is not spanned yet.*, *No bolts equipped.*, *Loosed — {n} bolts left*, *Iron Bolt*), the farms (*{name}'s Farm*, *Your Farm*), the creator's and the barber's styles (*A crown braid*, *A plait over the shoulder*, *Shaved sides*), the inspector's farmstead parts; clean on these. One finding on a line already on main and read for the first time this run (Finding 35, the Old Blood's women's names). Run 28 to `791ba041`: Sessions 1387–1431 as merged, about 60 new player-readable lines: my own S1387 (the spire's sergeant, roof and Rowe, the draft's words), the systems builder's S1397–1398 (the journal's *Great gates* page and piece II §5's tool lines: the Old Blood greeting prefixes, the three lords' *The knife from the Ashfeld?*, the Prior's Church line), S1390 (*Press 'E' to talk* at the spire's door), S1407 (*Press E near {name} to talk*, *{name} is asleep · Press E to wake*), the foes' kit names (*Ash Wight*, *Marsh Hag*, *Hollowed*, *Phantom*, *Gargoyle*); every great-gates line is pieces I and II word for word; clean. Run 27 to `008a7dec`: Sessions 1338–1386 as merged (the great gates built from my approved pieces I–III by the systems builder, Sessions 1346–1377: the knot's lines, the ring, the knife, the note, the flagstone, the runner, Aldwyn, the gifts and the tolls, the talk, the last cut's ask; the coaching inn's eight rooms; Acrobatics' *Catch*; the Quality probe's *Set to Low for this machine*): every great-gates line is the drafts' word for word; one finding (Finding 34, the coaching inn's room names). Run 26 to `2ca98115`: Sessions 1286–1337 as merged (F5's gates as spaces and their two floors, F6 and F9's Church of the Weaver with the six gods' row and its board, Aurenne's tavern, the bench's lines merged, the dungeon saves): the church board reads in register; clean. Run 25: Sessions 1219–1284 as merged (F5's dungeon at true size, F10's player body and the creator's *Body*, *Height* (*Short*, *Middling*, *Tall*) and *Build* (*Slight*, *Middling*, *Strong*) rows, the bodies' kit, the herbs' ground, the witness reach); clean. Run 24: F3's land (the *Quality* row: Finding 33), F4's people and foes (the foes' dress table, the wolves' kit: no line a person reads), Systems 1218 (Finding 32 as written: *Bad Penny*), the look and bodies prototypes; one finding. Run 23 to `c91bf97`: Sessions 1143–1190 (the kit's church and keep, the inn's taproom, the two-hit string, the guard's blow at the yield's line, F3's land) and my own Session 1092 merged (PR #414); clean. Run 22: auto/systems' Sessions 1104–1141 merged (the Spire Held's watch, the draft's own lines word for word; the shelf's *You take … from the shelf.*; the heavy blow and the feint, no line), the Look's kit sessions and the concept and QA merges; clean. Before that, run 21 to `5521ba1`: the Look sessions 1031–1053, the Quest builds 979–1030; clean |
| auto/systems | `2b0ee4e` | run 22: merged into main (PR #353), nothing ahead. Run 21 to `9b2f0e1`: Sessions 1061–1089; clean |
| auto/fable-combat-resolver | `f1976a3` | run 20: merged into main, nothing ahead |
| auto/fable-f2a-scale, auto/wip-fable-f2a-scale | `e82ad5c`, `a5a4667` | run 19: merged into main, nothing ahead |
| auto/bodies, auto/backlog, auto/wip-town-plots, auto/producer, auto/producer-look, auto/producer-bodies, auto/producer-decisions, auto/qa, auto/qa-perkbody, auto/qa-skillcurve, auto/critic, auto/concept, auto/design, auto/wip-spear | `372b869`, `0272203`, `aa74c47`, `7a71e51`, `86f05bb`, `56e437c`, `570cd5e`, `db349a9`, `bac01b0`, `ff40184`, `92afe03`, `dc5902f`, `2b9d1d4`, `5a1b57d` | run 22: bodies (the wall hold) and backlog and wip-town-plots (the church, the bawn, the steward's route) add only the inspector's part names (*Church with a west tower*, *Bawn wall, gate and flankers*); auto/producer and auto/qa-skillcurve hold old merges of auto/systems read in runs 19–20; the rest nothing ahead of main in `js/` or `index.html` |
| auto/quests-build-2174 | — | run 45: no other lane's PR open; my own build, *The Last Entry* (the approved draft's words: the eight folds, the pickup's prompt and line, the back by the deaths) |
| auto/quests-build-2130 | — | run 44: no other lane's PR open; my own build, *Under Another Flag* §1–2 (the approved draft's words, with one plain fix listed in devlog 2130) |
| auto/quests-build-2093 | — | run 43: no other lane's PR open; my own build, *Under Another Flag* §6–7 (the approved draft's words, with `st.freed.by` added; listed in devlog 2093) |
| auto/look-2053, auto/quests-build-2055 | `33fc2a9e`, — | run 42: open PR #1371 (the logging camp off the road; its name *A logging camp* beside *A shepherd’s hut*, *A peat-cutting camp* and *A hunting cabin*: fine for a map) and my own build, PR #1372, *Under Another Flag* §3–5 (the approved draft's words) |
| auto/bodies-2020, auto/quests-build-2021 | `969dd33f`, — | run 41: open PR #1331 (the bodies in `32-people.js`: no line a player reads) and my own build, PR #1332, *The Hedge* (the approved draft's words, with the plain fixes and added lines listed in devlog 2021) |
| auto/look-1978, auto/quests-build-1981 | `2cb1827c`, — | run 40: open PR #1286 (the Aurennais homes' rooms in the kit: no line a player reads) and my own build, PR #1289, *The Child at the Gate* (the approved draft's words, with the plain fixes and added lines listed in devlog 1981) |
| auto/systems-1946, auto/quests-build-1947 | `10aaa929`, — | run 39: open PR #1248 (impact by surface in `74-strikes.js` and the hold in `90-main.js`: no line a player reads) and my own build, *The Stuck Cart* (the approved draft's words, with the lines it left unwritten listed in devlog 1947) |
| auto/bodies-1906, auto/quests-build-1908 | `a96526c9`, — | run 38: open PR #1205 (the last four of OG-040's beasts in `34-creatures.js`, by the catalogue's names: *Mossback*, *Sailshell*, *Shatterhorn*, *Mineprowler*; no other line a player reads) and my own build, *A Rubbing to Be Read* (the approved draft's words, with three plain fixes listed in devlog 1908) |
| auto/look-1800, auto/qa-1793 | `06ab4e95`, `9aaf8add` | run 36: open PRs #1094 (a town building in `82-world-structures.js`) and #1088 (tests only); no line a player reads |
| auto/bodies-1774, auto/quests-build-1776 | `2501094c`, — | run 35: open PR #1059 (the cloak check's log, the kit's shared hide programs: no line a player reads) and my own build, PR #1060, *The Watch* (the approved draft's words, with the lapse's narrator line added; listed in devlog 1776) |
| auto/bodies-1719, auto/qa-1713, auto/systems-1711, auto/systems-1690, auto/quests-build-1722 | `65b6d047`, `53a7505d`, `5f2cc16b`, `2d6f92dc`, — | run 34: open PRs #1016 (the creature kit in `34-creatures.js`: no line a player reads), #1011 (tests only), #1008 and #990 (carried to main by #1013 and #995; nothing new ahead), and my own build, PR #1017, *The Borrowed Thing* (the approved draft's words, with the lines it left unwritten added in its register; listed in devlog 1722) |
| auto/qa-1662, auto/quests-build-1677 | `e281215c`, — | run 33: open PR #956 (tests only, no line a player reads) and my own build, PR #970, *The Debt* (the approved draft's words, verbatim, and the debtor's four answers to* Keep it *the draft had left unwritten) |
| auto/systems-1598, auto/quests-build-1600 | `703beb51`, — | run 32: open PR #907, magic B's held form (*The Held form is not yet yours.*, *{word}, held*, *Your mana is spent.*, *{word} fizzles — the shape will not hold.*; clean), and my own build, *Say the Name at the Door* (the approved draft's words, verbatim) |
| auto/bodies-1553, auto/quests-build-1554 | `f8d3e89b`, — | run 31: open PR #867 (the bodies' kit in `54-thirdperson.js` and two others: no line a player reads) and my own build, PR #868, *The Unanswered Letter* (the approved draft's words, verbatim) |
| auto/look-1469, auto/quests-build-1472 | `396cbf77`, — | run 29: open PR #772 (the courtyard door and the lone farms; the inspector's *Farmhouse*, no new line a player reads) and my own build, PR #778, *The Aurennais Register* (the approved draft's words, verbatim; Corwin's brief now names the Compact's seat, which is no longer *Fortargent*) |
| auto/look-1430, auto/qa-1430, auto/quests-build-1432 | `c67dc814`, `95045962`, — | run 28: open PRs #728 (the townhouse room in the game: no new line a player reads), #726 (pipeline and tests only) and #729, my own build (*First Words*, the approved draft's words, verbatim) |
| auto/look-1380, auto/qa-1381, auto/quests-build-1387 | `71b92b97`, `fa174193`, — | run 27: open PRs #686 (the resident's role, no new line), #687 (tests only) and #690, my own build (the approved draft's words, verbatim) |
| auto/qa-1329, auto/quests-build-1338 | `eae9444`, — | run 26: open PRs #636 (tests only, no line a player reads) and #640, my own build (the approved draft's words, verbatim) |
| auto/bodies-1284, auto/systems-1282, auto/look-1280, auto/qa-1225 | `733c65f`, `2ed113e`, `7a6adf6`, `7140783` | run 25: open PRs #594, #591, #587, #527. #591 carries Finding 33 as written (*Middle suits most machines, Low a slow one*); the rest add no player-readable text in `js/` or `index.html` |
| claude/new-look-1226, auto/look-1224, claude/look-443-1217, auto/look-1216, auto/bodies-1230, auto/qa-1225, ci/basic-tests | `af9e22f`, `7664f32`, `b871782`, `1cd807a`, `4928b7a`, `7140783`, `9b67be7` | run 24: open PRs. auto/look-1224 hangs the six gods' plates at the town church (*An Mhuir*, *An Spéir*, *Na Beithígh*, *An Chloch*, *An Teallach*, *An Fíodóir*, with their common names), as canon §4.1 has them; the rest add no player-readable text in `js/` or `index.html` |
| auto/quests-build | `d7219d6` | run 23: merged into main (PR #414, 19 Oct), nothing ahead. Run 22: my own build, Session 1092 |
| auto/fable-f3-land-2 | `2d2cb0f` | run 23: F3's second PR (#487); no player-readable text |
| auto/wip-cloak-hang | `f4e973d` | run 17: nothing ahead of main in `js/` or `index.html` |
| auto/fable-f1-renderer | `026c76c` | run 17: merged into main (Session 822); no player-readable text but the settings sheet's *Renderer* row |
| claude/v2-scope | `f712a74` | run 17: docs only (the 2.0 scope, Michael's 1 B, 2 A, 3 A; the third art round) |
| auto/ci-shards, auto/wip-sitechest-load | `ef1c187`, `6b986b7` | run 19: no merge base with main now; unchanged since run 17 |
| auto/proto-ship-hulls | `fab53f6` | unchanged since run 12 |
| auto/proto-armour-lines, auto/proto-dungeon-traps, auto/proto-old-gates, auto/proto-dungeon-stairs, auto/proto-dungeon-wide, auto/proto-fort-layouts | `67487fc`, `261d0ce`, `8ce95be`, `b4ef176`, `8001604`, `36508b0` | unchanged since run 10 |
| auto/wip-moundsolid | `0ff2144` | unchanged since run 11 |
| auto/fable-co-op-door, auto/fable-world-file, auto/fable-rivers | — | no merge base with main; not read |
| auto/split | — | merged into main, nothing ahead |
| claude/lucid-faraday-6qlft7 | — | shares no history with main; not read |
---

## Run 68 — 6 Dec 2026

About 40 player-readable strings read on main from `02b306f4` to `f7f88902` (Sessions 3030–3066, build s2378) and on the one open PR from an auto/* branch (#2491, Bodies, no line a player reads). No finding.

**main.** Finding 59 is on main word for word (S3030): the ostler's eight care lines in each of four voices, `MOUNT_CARE_LINES` beside the sale's `MOUNT_LINES`, the Gatelander as the fallback. The jump list (S3055–S3064: `JUMPS`' names and one question each, *No jump named “{id}”.*) is Michael's playtest tool and speaks plainly to him, as it should. *That world is gone.* is the narrator's. Clean.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built but *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *The Road's People*, the quest-writer run Michael's B on *The road between towns* (15 Nov) owes: the five travellers' first words by island.

## Run 67 — 5 Dec 2026

About 45 player-readable strings read on main from `112673ec` to `02b306f4` (Sessions 2989–3029 as merged, build s2334): the riding PR (#2402) as merged, with Finding 58 applied word for word (S2998/S3001, `MOUNT_LINES`); the bolt, the care and the keep (S2997–S3000), the hold (S3004), the whistle's way (S3013), and the Mouth's carving (S3019). The narrator's lines are clean: *Your {beast} throws you and bolts for {stable}.*, *{foe}'s heavy blow throws you from the saddle.*, *Your {beast} shies at the wolf.*, *The ostler at {stable} keeps your {beast} until its care is paid: {n} gold.*, *Your {beast} is led into the hold.*, *Your {beast} swims clear; it will be at {stable} by dawn.*, *You whistle. Your {beast} cannot find a way to you.*, and the carving's six (reviewed in full in *The Register*'s §7, `quest_drafts.md`: clean, one line added there for the Mastery itself). One finding (59): the ostler's care topic is the stable's one voice again, as Finding 58 was.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built except *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *The Register* (magic-build's session 7 and words-and-the-mouth-build's session 5), unapproved: Aldwyn's six stars at Q7's turn-in, the hall's word at each rank, the Herald's letter that sends you to the Mouth, the hall's readings and the hermits' words by people, Niamh at readiness and after, and the Ashfeld reconciled as two meetings, the Mastery's (the canon's *You are now speaking what I speak. We will talk.*) and the log's.

### Finding 59 — main — the ostler's care is spoken in one voice on every island

**Where.** `10-player.js`, `mountCareTopics(house)` (S3000, S3009), called from `mountTopics` beside the stable's lines. The keeper's lines: `As you like.` (no beast) · `Not in yet. They come home by dawn, mostly.` · `Your ${R.name} is well.` · `In, and hurt. Its care is ${R.owed} gold.` · `It is paid.` · `That is ${R.owed} gold, and you have ${gold}.` · `Paid. Your ${R.name} is fit to ride.` · *Not today.* answered `It keeps.`

**Why.** §2 and §1.5, as Finding 58: the stable's sale now speaks by the keeper's people (`MOUNT_LINES`), and the same keeper, one topic down, goes back to a single plain voice, a Gatelander with a bare price and no turn on it, an Aurennais with no *Master* and no account. The player's labels (*My {beast} bolted.*, *Pay {n} gold.*, *Not today.*) are fine as they are.

**Replacement.** `mountCareTopics(house,people)`, called with the `people` `mountTopics` already has, the lines kept beside `MOUNT_LINES` (a `care` key on each people, or a `MOUNT_CARE` table of the same shape); any people not in the table reads as *gatelander*. `{beast}` is `R.name`, `{n}` the care owed, `{g}` the gold you have. The narrator's lines and the colours stay as they are. Exactly:
```
no beast of yours (the response's guard):
gatelander:  "There's nothing of yours in my stable, and I've looked twice."
markman:     "Nothing of yours here."
aurennais:   "The house holds nothing in your name at present, Master."
oldblood:    "Nothing of yours is here."

not in yet:
gatelander:  "Not in yet. A frightened beast goes home the long way round, but it goes home. Look for it by dawn."
markman:     "Not in. They come home by dawn. Mostly."
aurennais:   "It has not come in yet, Master. They return by dawn, as a rule, and the house will receive it when it does."
oldblood:    "Not yet. By dawn."

in, and well:
gatelander:  "Your {beast}'s in the stable and none the worse. Better fed than when it left, I'd say."
markman:     "Your {beast}'s fine. Eating."
aurennais:   "Your {beast} is in the house's keeping, Master, and in good health."
oldblood:    "It is well."

in, and hurt:
gatelander:  "It came in, and it came in hurt. I've dressed it. The dressing's {n} gold, and the hay I'll not count."
markman:     "In. Hurt. I've seen to it. {n} gold."
aurennais:   "It came in hurt, Master, and the house has had it seen to. The account stands at {n} gold."
oldblood:    "It is hurt. It is tended. {n} gold."

Pay, when already paid:
gatelander:  "That's settled. A debt paid twice is a gift, and I'd not take a gift off a rider."
markman:     "Paid already."
aurennais:   "The account is settled, Master."
oldblood:    "It is paid."

Pay, too little gold:
gatelander:  "{n} gold, and you've {g}. It'll eat my hay the while, but it'll wait."
markman:     "{n} gold. You've {g}. It stays."
aurennais:   "The account stands at {n} gold, Master, and your purse holds {g}. The house will keep the beast until it is settled."
oldblood:    "{n} gold. You have {g}."

Pay, paid:
gatelander:  "Then it's fit, and it's yours. Ride it gentler than whatever ran it off."
markman:     "Aye. Fit to ride."
aurennais:   "The account is settled, Master. Your {beast} is fit to ride."
oldblood:    "It is whole. Ride."

Not today.:
gatelander:  "It keeps. So does the bill, mind."
markman:     "It keeps. So does the bill."
aurennais:   "As you wish, Master. The account will keep."
oldblood:    "It waits."
```

## Run 66 — 4 Dec 2026

About 15 player-readable strings read: three on main from `5f0f8173` to `112673ec` (Sessions 2953–2988, build s2297), all the narrator's and clean, and a dozen on the open riding PR (#2402, `auto/systems-2987`), where the narrator's are clean and the innkeeper's are one finding.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built except *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *Townsfolk with Names, III* (backlog L2, OG-089 and OG-080), unapproved, the last of three runs: Tomás Mór, Portclare's ferrymaster, whose father's ferry lies off the point; Róisín, a Gatelands apothecary, who wants black berries off the Wastes for a salve that goes to old soldiers of both sides; Father Eamon, who walks the round of the six shrines and keeps a page in his book for no one; and Rhodion (Rivel on the sheet), a young chronicler at the academy, who has a blank on his map he would like filled by someone who walked there. Jora is *The Mark's Rings*' and is not drafted again. This closes the item.

### Finding 58 — auto/systems-2987 (PR #2402) — the stable's beasts are sold in one voice on every island

**Where.** `10-player.js`, `mountTopics(house)` (S2990), added to the inn's topics in `83-world-generator.js` beside `lampTopics(house,people)`. The innkeeper's lines: `Your ${R.name} is yours already. One is enough to keep.` · `'In the stable: '+…+'.'` (each beast as *a {beast}, {n} gold*, joined by `; `) · `Your ${mountRec().name} is yours already.` · `That is ${K.price} gold, and you have ${gold}.` · `The ${K.name} is yours. It waits at the door.` · *Not today.* answered `As you like.`

**Why.** §2 and §1.5 (*speech follows the speaker*). The inn's other talk is by the keeper's people (`LAMP_LINES`, Finding 57's knock, the coaching inn's Finding 4); this one is a single plain voice for a Gatelands innkeeper, who never gives a bare price without a turn on it, a Markman, who would not say *As you like* where *Suit yourself* is meant, and an Aurennais, who sells nothing without a *Master* and terms. The player's own labels (*A beast for the road?*, *The {beast}. {n} gold.*, *Not today.*) are fine as they are.

**Replacement.** `mountTopics(house,people)`, called with the inn's `people` as `lampTopics` is; any people not in the table reads as *gatelander*. `{beast}` is the beast's name as now (`R.name` or `K.name`), `{n}` its price, `{g}` the gold you have, and `{list}` the island's beasts, each as `{a} {beast} at {n} gold` (`a` or `an` as now), joined by ` or `. The narrator's lines and the colours stay as they are. Exactly:
```
already own one (the response, and the buy's own guard):
gatelander:  "You've a {beast} at the door already. A rider with two beasts feeds two mouths and sits the one saddle."
markman:     "You've one. One's plenty."
aurennais:   "You have a {beast} in your keeping already, Master. The house does not sell a second against the first."
oldblood:    "You have one. One is enough."

what the stable holds:
gatelander:  "There's {list} in the stable, if your road's long enough to want one."
markman:     "Stable's got {list}."
aurennais:   "The stable can offer {list}, Master, each sound in wind and foot."
oldblood:    "In the stable: {list}."

too little gold:
gatelander:  "{n} gold, and you've {g}. A beast is bought with the purse you have, not the one you mean to have."
markman:     "{n} gold. You've {g}. Come back with the rest."
aurennais:   "The price is {n} gold, Master, and your purse holds {g}. The house regrets it cannot write the difference."
oldblood:    "{n} gold. You have {g}."

bought:
gatelander:  "Then the {beast}'s yours, and the road's the shorter for it. It's waiting at the door."
markman:     "Aye. The {beast}'s yours. At the door."
aurennais:   "Then the {beast} is yours, Master, by fair sale. You will find it at the door."
oldblood:    "It is yours. It waits by the door."

Not today.:
gatelander:  "The stable'll keep. So will the beasts, more's the pity for my hay."
markman:     "Suit yourself."
aurennais:   "As you wish, Master. The offer stands."
oldblood:    "Then not."
```
Where *Townsfolk with Names, II* is built, the coaching inn that Oisín keeps the yard of gives this topic to him, in the *gatelander* lines, and the innkeeper there does not repeat it.

## Run 59 — 27 Nov 2026

About 15 player-readable strings read on main from `0d44ed6d` to `dbd58acc` (Sessions 2685–2719, build s2033). Finding 57 is on main as written (S2688). The rest is the narrator's plain voice and the stall's and the rack's labels. Clean; no finding. No PR open from an auto/* branch.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built except *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** nothing. Every story and faction item the backlog gives the quest writer is drafted, and the one left (the children's rites, L) is outside Michael's B on #1445, which built the games and not the school or the rites. Thirty-four unapproved drafts wait unread since 16 Oct; another would only lengthen the queue. The next run drafts again when Michael marks the page or the backlog owes a line.

## Run 58 — 26 Nov 2026

About 30 player-readable strings read on main from `f6428797` to `0d44ed6d` (Sessions 2632–2684, build s1995), and the three open PRs from other lanes (#2065 bodies, #2062 and #2058 deep work: no line a player reads). The sea serpent's lines (*A sea serpent rises.*, *The serpent coils about her.*, *The serpent lets her go.*, *The serpent strikes her. Hull −{n}.*, *The serpent is slain. {n} Serpent Scales.*, *The serpent dives and does not rise again. A scale floats where it went down.*, *You take up the Serpent Scale.*) and the scale's card (*A scale off the sea serpent, as broad as a hand. It goes in a brew.*), the reef's (*She comes off the reef.*, *Aground — she strikes the shallows. Hull −{n}.*), the market stalls (*Food*, *Remedies*, *Odds and ends*, *{wares}, {town}’s market*, the player's *What have you on the stall?*), the island's market day in the leads, *{place} discovered*, and the knock's narrator lines (*You knock at {house}. Nobody answers.*, *{keeper} comes down to the door.*): the narrator's plain voice, and a ship is *her*, as a sailor on any island has it. Fine. One finding (57): the keeper who answers the knock speaks one people's words in every town, and so does the shop that refuses a known thief, a line older than this diff that had never been read.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built except *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *The Signs Over the Doors* (owed since S1875, the critic's note of s1254), unapproved: the line under every generated shop's name, three by trade for each nation's people and one for the Old Blood, with the guilds', the keep's and the shipwright's, which have had none.

### Finding 57 — main — the knock and the refusal answer in one voice on three islands

**Where.** `86-world-crime.js`, `knockDoor` (S2639): `showMsg(`${who}: “Come back at ${HOUR_WORDS[lk.opens]||lk.opens}.”`)` when the town's favour is under `KNOCK_FAVOR`, and `showMsg(`${who}: “I know what you did. Take your custom elsewhere.”`)` when `refusesTrade(house)`. The same refusal is at `60-shop.js`, the top of `openShop` (S156): `showMsg(`${currentHouse.keeper||'The keeper'}: “I know what you did. Take your custom elsewhere.”`)`.

**Why.** §2 and §1.5 (*speech follows the speaker*). *Come back at seven.* is a Markman's bare order in a Gatelander's mouth, who never refuses outright, and in an Aurennais keeper's, who would give the hour as a term with a *Master* on it. *Take your custom elsewhere* is the same one voice for a shop that has been robbed, in every town of every island.

**Replacement.** Choose by the keeper's people: `keeperPeople(house)`, else `PEOPLES` of `nationOf(cellOf(house.doorX,house.doorZ))`'s people (as the knock's own `buildNPCMesh` reads it); any other value reads as *gatelander*. `{h}` is `HOUR_WORDS[lk.opens]||lk.opens` as now. The narrator's lines stay as they are. Exactly:
```
knock, too little favour (the keeper is home, but will not come down):
gatelander:  "{keeper}, through the door: “The door opens at {h}, and it opens no sooner for the knocking.”"
markman:     "{keeper}, through the door: “Shut. Come back at {h}.”"
aurennais:   "{keeper}, through the door: “The house opens at {h}, Master. Until then it is, regrettably, closed.”"
oldblood:    "{keeper}, through the door: “At {h}. Not before.”"

refused, a known thief (the knock and openShop alike):
gatelander:  "{keeper}: “A hand that’s been in my till won’t be shaken at my counter. Go on with you.”"
markman:     "{keeper}: “I know what you did. Get out.”"
aurennais:   "{keeper}: “This house no longer extends you terms, Master. You will find the reason in your own account.”"
oldblood:    "{keeper}: “You took. You do not come in.”"
```
`{keeper}` is `who` in `knockDoor` and `currentHouse.keeper||'The keeper'` in `openShop`; the colours stay as they are.

## Run 57 — 25 Nov 2026

About 20 player-readable strings read on main from `0955a985` to `f6428797` (Sessions 2593–2631, build s1952); no PR open from another lane. The sea's sixteen creature names are plain names, of the sort a fisher on any island would use, and none clashes with the canon (the backlog's *gate eel* is the canon's own word). *▾ more below* is UI. S2611's change to the lord's *How fares the town?* takes out a stray space and changes no word. Clean.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. No approved draft is waiting to be built. No `FREEZE:` issue is open.

**Drafted:** *The Strange and the Legendary, IV* (backlog L2, OG-001), unapproved: Godric called Knot, the Mariner, a Markman on a quay who says what lives in the water there and sends you down to his old ship; the Herald in the gold sun mask, who cries in the square at noon what has been done and gives the roll at the seventh cry (not the Crown's, and Aldwyn says so); and Ailbhe, the Child, a Gatelander's daughter in whom the Old Blood has come out, who points the way to warm stones and asks what one said. This closes the item.

## Run 56 — 24 Nov 2026

About 40 player-readable strings read on main from `12b04fd5` to `0955a985` (Sessions 2557–2592, build s1915), and the one open PR from another lane (#1963, bodies: no line a player reads). Clean. Finding 56 is on main exactly as written (S2558): at the great forge each people's lord refuses in their own words, and the favour number stays on the narrator's line.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built except *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *The Strange and the Legendary, III* (backlog L2, OG-079), unapproved: Fergal Ó Sáile the Salt King, Sister Cairenn the Gatewalker, the Hollow Bard and Ammonius the Wretched Abbot. OG-001's Veiled and Collector are folded into runs I and II. The Mariner, the Herald and the Child are owed to run IV.

## Run 55 — 23 Nov 2026

About 60 player-readable strings read on main from `84d863eb` to `12b04fd5` (Sessions 2512–2556, build s1879); no PR open from another lane. The still, the drying rack, the pearls and the forge's grades are the narrator's, plain and in register. One finding (56): when a city's lord refuses you the great forge, the lord speaks a line that belongs to the narrator.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built except *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *The Strange and the Legendary, II* (backlog L2, OG-071's four), unapproved.

### Finding 56 — main — the lord refuses the great forge in the narrator's words

**Where.** `87-world-quests.js`, `lordTopics`, the topic *The great forge.* (S2553): `const why=greatForgeLeave();if(why)return why;`. `greatForgeLeave` (`50-travel.js`) returns *The great forge is shut to you while the city holds a bounty on you.* or *The great forge is the lord’s, open to the city’s friends: its favour of {n} or better (yours is {f}).*, and the forge-master's salvage refusal (`greatForgePrior`, the Prior's law) reaches the same page.

**Why.** Those are the narrator's lines, and `showMsg` (`forgeNone`, the ingot's *use*) should go on using them. Here the lord says them in the dialogue box, speaking of himself as *the lord* and reading out a favour score. §2: a Gatelander lord does not refuse with a bare *no*, a Markman lord uses no forms, an Aurennais lord refuses as one ends a contract.

**Replacement.** Keep `greatForgeLeave` as it is for `showMsg`. In the topic's `fn`, when `why` is set, return the lord's line, chosen by `_lp` (the town's people, as `lordTopics` reads it already) and by the reason (a bounty: `bountyAt(id)>0`; else too little favour). Exactly:
```
gatelander, bounty:  "Nobody warms their hands at a hearth they’ve wronged. Settle with the city, and then we’ll talk of forges."
gatelander, favour:  "The forge is for the city’s friends, and a friend is made slower than a sword. Do the city some good first, and ask me again."
markman,    bounty:  "There’s a price on you in this city. Pay it. Then ask me about my forge."
markman,    favour:  "My forge is for the city’s friends. You’re not one. Yet."
aurennais,  bounty:  "Forgive me, but the city holds a claim against you, and the forge is not lent while a claim stands open. Settle it with the magistrates, and we may speak again."
aurennais,  favour:  "The forge is extended to the city’s friends, and that standing is earned, not bought. When your account with the city stands in better credit, I shall open it to you gladly."
```
Old Blood is never a lord's people; any other value reads as *gatelander*. The favour number stays where it is, on the narrator's line, when the player tries the forge.

## Run 53 — 21 Nov 2026

About 15 player-readable strings read on main from `25167512` to `c8337528` (Sessions 2435–2470, build s1801) and the one open PR from another lane (#1835, bodies: no line a player reads). Clean. Finding 55 is applied exactly as written (S2436 and after): Loscadh reads *The Clearing* at Mastery, and nobody remarks on it.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built but *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

**Drafted:** *Families and Feuds* (backlog L2, OG-090), unapproved: the house Velleius (renamed from the sheet's Velasco to the register's Roman root), the Ironmeres and the Stannards and their duel thirty-one years late, the house of Caelmont, the lines of Gleann an Bhróin (the Gatelanders' Sorrowvale) and the Redmarsh (the Compact's *Syndicate*). Each thread on machinery the game has: a *deliver*, a *find*, the tithe-ship's hail, and the yard at noon.

## Run 52 — 20 Nov 2026

About 50 player-readable strings read on main from `dedc6788` to `25167512` (Sessions 2398–2434, build s1768); no PR open from another lane. The diff is clean: every new line is the narrator's, plain and in the present (the secrets by school, the mechanisms, the plates and the script, the ship aground), and the cold reading of the script says what canon §3.3 says the Cold does without naming it. One finding (55), found while reading `64-spells.js` for today's draft.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built but *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

### Finding 55 — main — eight words reach Mastery and keep their English

**Where.** `64-spells.js`, `WORDS` (magic B, S1571 and after): `nameMa:null` on Loscadh, Tintreach, Tonn, Reo, Fréamh, Dorcha and Dul Thart; Éan's row in `WORDS` is null too, though its old `SPELLS` row (S1605) already carries *Wingless*. `bookLineGloss` falls back to `nameEn`, so at Mastery the book reads *Scorch*, *Chain Lightning*, *Force Wave*.

**Why.** Part I's *Three tiers of comprehension*: at Mastery "the name expands beyond the English translation to reveal what the original culture actually understood the spell to be." The canon's catalog gives all eight their true names; nothing here is invented. Loscadh's, *The Clearing*, is the same word §3.1 gives the makers' price (*an Glanadh*): it stands as the canon wrote it, and nobody remarks on it.

**Replacement.** In `WORDS`, exactly:
```
loscadh   nameMa:'The Clearing'
tintreach nameMa:'Speaking Thunder'
tonn      nameMa:'The Shore’s Answer'
reo       nameMa:'Still Point'
ean       nameMa:'Wingless'
freamh    nameMa:'What Holds'
dorcha    nameMa:'The Hour Before'
dul_thart nameMa:'The Space Between'
```
(the apostrophe in *Shore’s* curled, as the file's other strings are).

## Run 49 — 17 Nov 2026

About 110 player-readable strings read on main from `7f5000c6` to `5dd85826` (Sessions 2285–2316, build s1662) and on the one open PR from another lane (#1651, QA: `.github/` and docs, no line a player reads). Three findings (52–54).

**main.** The nine festivals (S2313) carry *Festivals on the Calendar* I–III's greetings and due lines word for word, by the speaker's people: the Gatelander's proverb, the Markman's four short sentences, the Aurennais's *Master* and his contracts, the Old Blood's older word. Findings 48–51 are applied exactly as written (S2286 and after). Robbing the road's people (S2301) speaks through the narrator and the theft's existing lines (*{name} saw you take what was not yours.*). The butts (S2314) and the ring (S2315) are the narrator's plain voice (*Shoot from the mark, or it doesn't count.*, *You walk off the mark. The marshal scratches your name.*, *The rope goes up. Three quarrels, fists, each to a yield.*, the keepsakes' *Won at the butts, Riverfair, in the {n}th year of the Peace.*), right for it; their speakers are placeholders, and their words are drafted today (*Festivals on the Calendar, IV*). Three small faults remain, below, which the builder can apply before that draft is approved.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built but *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

### Finding 52 — main — the Strait Fair's fighters are named for their quarrels

**Where.** `87-world-quests.js`, `FAIR_NAMES` and `fairRingFoe`/`fairRingBout` (S2315): `e.name=e.displayName=FAIR_NAMES[R.n]||'The quarrel'`, and between bouts `` `${e.name} is spared. ${FAIR_NAMES[R.n]}.` ``

**Text.** *The first quarrel goes down on one knee.* · *The first quarrel is spared. The second quarrel.* (and the name over the health bar, *The first quarrel*).

**Why.** A quarrel is the thing fought over, not the man fighting it: the town's fighters kneel, yield and are spared under the dispute's name, and the line between bouts announces nobody. The Mark names a fighter by a byname (§2); until *Festivals on the Calendar, IV* §2 gives each one a name and a quarrel, a plain name for the man stands.

**Replacement.** `FAIR_NAMES=['The first comer','The second comer','The third comer']`, the fallback `'The comer'`, and the line between bouts:
```
showMsg(`${e.name} is spared. ${FAIR_NAMES[R.n]} steps over the rope.`,'#e8d8a0');
```
The narrator's other lines (*The rope goes up. Three quarrels, fists, each to a yield.*, *Three quarrels, three yields.*) stay: there the quarrels are the quarrels.

### Finding 53 — main — the ring's thin year gives the wrong reason

**Where.** `87-world-quests.js`, `fairRingOpenFor` (S2315), the `h.state==='thin'` return.

**Text.** *No ring this year. There's nobody with a quarrel worth the rope.*

**Why.** A festival is thin when the town is poor or just out of a plague, a siege or a sack (`festivalState`; the design's table: *no contest, a line says why*). A town that has had a hard year has more quarrels, not fewer; what it lacks is the purse, as the butts' line says rightly (*The town can't find the purse.*).

**Replacement.** `return {say:'No ring this year. The town’s too lean to put a purse on it.'};`

### Finding 54 — main — the contests' hours read *10h* and *5h*

**Where.** `87-world-quests.js`, `buttsOpenFor` and `fairRingOpenFor` (S2314–2315).

**Text.** *The butts are shot from 10h to 14h.* · *The ring is fought from 5h till noon.*

**Why.** Nothing else the player reads gives an hour that way: the courts say *(from 6:00)*, the clock *7:40 am*. *10h* reads as a measure.

**Replacement.**
```
return {say:`The butts are shot from ${BUTT_OPEN}:00 to ${BUTT_CLOSE}:00.`};
return {say:`The ring is fought from ${FAIR_OPEN}:00 till noon.`};
```

## Run 48 — 16 Nov 2026

About 75 player-readable strings read on main from `69487e1b` to `7f5000c6` (Sessions 2243–2284, build s1632) and on the one open PR from another lane (#1596, QA: `tests/` and `docs/pipeline.md`, no line a player reads). Four findings (48–51), all on the road's people (#1587 B, Sessions 2268–2284), whose lines were written once for every people.

**main.** The tithe-ship (S2245–2250) speaks the Compact's tongue exactly: *Heave to, in the name of the Compact*, *Master*, *entered as bound for port*, *entered against you*; no oath, a ledger in every clause. The fence's lines, the factor's board and gate salvage's toast and log are the narrator's and plain. The yield's three voices are Finding 47's, applied as written. The chase's lord carries Finding 46 as written. The merchant's ambush (*Bandits of {camp} fall on {name}'s pack train!*, *The bandits are dead. {name} gathers his mule and goes on, and his prices are kinder for it today.*), the pilgrim's *Where are you bound?* and its answer, the rider's news (*There is sickness at {town}.*, *Word of the Crown’s post, {ago}.*) and the bridge's log lines are fine in any mouth. What is not fine is everything a person of the Mark or Aurenne says on the road, below.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built but *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

### Finding 48 — main — the road's families pray to one god

**Where.** `87-world-quests.js`, `familyGive(T,rd)` (S2275), the answers to the family's *Here. Take this. (15 gold)*. The speaker is `familyDef`'s first def, whose people is `nationOf(cellOf(home))`'s: any of the three.

**Text.** *You have given already. God keep you.* · *You have not the coin to spare. Nor have we.* · *Bless you. When {home} stands again, they will hear of this.*

**Why.** There is no *God* in the world: there are six gods with temples and a seventh without (§4.1), a Gatelander keeps you by the Weaver, a Markman by iron and blood, and an Aurennais swears by nothing at all (§2). *Bless you* is the Church's word in an Aurennais mouth and nobody's in the Mark's.

**Replacement.** In `familyGive`, read the family's people once and answer from a table (the `FR` pattern of `86-world-crime.js`). Before the first return:
```
const [fi,fj]=cellOf(home.x,home.z),fp=nationOf(fi,fj).people;
const FL={gatelander:{again:'You gave once, and the Weaver saw it the first time. Keep the rest for your own road.',none:'An empty hand can’t fill another. Keep your road, and we’ll keep ours.',thanks:`Weaver keep you. When ${home.name} stands again, it will know whose bread it ate on the road.`},
  markman:{again:'You gave already. That’s enough. Iron and blood, friend.',none:'You’ve nothing to spare. Nor have we. Go on.',thanks:`Aye. When ${home.name} stands again, they’ll know your name there.`},
  aurennais:{again:'You have given already, Master, and it is entered.',none:'You have not the sum to spare, Master. Nor have we.',thanks:`We are in your debt, Master. When ${home.name} stands again, the debt will be honoured.`}};
const fl=FL[fp]||FL.gatelander;
```
Then `return fl.again`, `return fl.none` and `return fl.thanks` for the three returns. The log line and the favour stay as they are.

### Finding 49 — main — the Aurennais lord says *aye* of his own bridge

**Where.** `87-world-quests.js`, `bridgeMendTopics(site)` (S2283), the town lord's three topics on a bridge down. The bridges are on every island, and so are their lords.

**Text.** *{bridge}, aye. The middle span went into the river {ago}. The masons ask {c} gold for {m} metres of it, and the town has not got it to spare. …* · *{c} gold, and you have {gold}. Come back when you have it.* · *{c} gold. The masons will be on it by morning, and it will stand in two days.* · *With your own hands? Then you'll want {n} planks for the span. You have {k}.* · *Then the timber's yours and the work is too. Two days, and it will carry a cart again.*

**Why.** In the Gatelands and the Mark these are right (*aye* is both peoples' word: `PEOPLES.gatelander.yes` is *I would, aye.*). In Aurenne a lord answers formally, with *Master*, and in the terms of a contract (§2); *aye* and *Come back when you have it* are not his.

**Replacement.** In `bridgeMendTopics`, `const aur=nationAt(site.x,site.z)==='aurenne';` at the top, and each of the five returns takes an Aurennais form when `aur` (the Gatelands' and the Mark's lines are left exactly as they are):
```
`${b.name}, Master. The middle span went into the river ${riderAgo(o.D.at)}. The masons’ estimate is ${bridgeCost(b)} gold for ${bridgeLen(b)} metres of it, and the town’s accounts will not bear it. Or a joiner could do it with ${BRDN_PLANKS} planks. Two days’ work, on either contract.`
`${c} gold, Master, and you hold ${gold}. We may settle when the sum is in hand.`
`${c} gold, received. The masons begin by morning, and it will stand in two days.`
`With your own hands, Master? Then the span wants ${BRDN_PLANKS} planks. You hold ${n}.`
`Then the timber is yours, and the work with it. Two days, and it will carry a cart again.`
```

### Finding 50 — main — the road's rider and its official speak the Gatelands' courtesy on every island

**Where.** `87-world-quests.js`, `riderTell(T,x,z,post)` (S2274) and `officialTell(T,rd,def)` (S2276). Both men are of their home's people (`nationOf`), and `RIDER_POST`/`OFFICIAL_POST` already give each island its own post.

**Text.** The rider: *Nothing on this road worth the telling. Good day to you.* The official: *The road is quiet, and long may it stay so. Good day to you.* · *The writ on that camp is paid. The road is the better for it.* · *You have my writ on {camp}. Clear it and it pays.* · *The bandits of {camp} have this road, {dir} of here. Clear the camp and the writ pays {n} gold. I have set it down.*

**Why.** *Good day to you* is a Gatelander's greeting (`PEOPLES.gatelander.greet`); a Markman says less and an Aurennais says *Master*. The writ's lines are right for the Gatelands' road-warden and are left alone there.

**Replacement.** Pass the people in: `riderTell(T,x,z,post,pp)` and `officialTell(T,rd,def)` reading `def.people` (makeDef sets it from `people:nat.people`); the rider's topic calls `riderTell(T,def.x,def.z,post,def.people)`. Then:
```
const RQ={gatelander:'Nothing on this road worth the telling. Good day to you.',markman:'Nothing worth telling. Go on.',aurennais:'Nothing on this road worth the entering, Master. Good day.'};
```
for the rider's empty return, `RQ[pp]||RQ.gatelander`; and for the official, when `def.people` is `markman` or `aurennais`, these in place of the four:
```
markman:   'Quiet road. Keep it so.' · 'That writ’s paid. Good work.' · `You’ve my writ on ${camp.name}. Clear it, get paid.` · `Bandits out of ${camp.name} have this road, ${compassWord(camp.x-def.x,camp.z-def.z)} of here. Clear the camp, the writ pays ${n} gold. It’s marked.`
aurennais: 'The road is quiet, Master, and the Compact would keep it so. Good day.' · 'That writ is settled, Master, and the account closed.' · `The writ on ${camp.name} stands in your name, Master. Clear the camp and it is honoured.` · `The bandits of ${camp.name} hold this road, ${compassWord(camp.x-def.x,camp.z-def.z)} of here, Master. Clear the camp and the writ pays ${n} gold. It is entered in your name.`
```
The quest's title, desc, objective and the paid toast are the narrator's and stay.

### Finding 51 — main — the player asks the road's merchant to browse

**Where.** `87-world-quests.js`, `merchantDef` (S2268), the topic `{label:'Browse your wares.',trade:true}`.

**Text.** *Browse your wares.*

**Why.** A topic's label is the player's own line, and the player is the one who browses: as written it tells the merchant to look through his own pack.

**Replacement.** `{label:'Let me see your pack.',trade:true, …}` — nothing else moves.

## Run 47 — 15 Nov 2026

About 90 player-readable strings read on main from `6372d862` to `69487e1b` (Sessions 2203–2242, build s1594) and on three open PRs from other lanes (#1578, #1576, #1573). Two findings (46, 47).

**main.** The pack, the rod, the net and the spyglass speak in the narrator's plain voice, and the Kit tab's rows (*the first 20 kg of tools and goods weigh nothing*, *cast at water 0.6 m deep; strike within a second of the bite*) say the rule and stop. The three courts' choices are labels and toasts, rightly plain (*Hand back the goods (the fine falls to {n} gold)*, *The stocks ({h} h).*, *Fight the claim. (from 6:00)*, *A contract. (the Factor's work, by {date})*, *{n} hours in the stocks on the plaza. … You are let go.*, *A night in the Compact's prison. … The ledger is clear. It is morning.*). The guard's yield was not moved with them: it still offers *a night in the cells* in the Gatelands and in Aurenne, where the topic beside it says the stocks or the prison (Finding 47). Poaching's walk-in line (*The lord's chase of {town}. Its deer, boar and hare are his; his licence is sold at the keep.*) is good; the lord who sells the licence speaks as a clerk (Finding 46). The systems builder left the reeve's words, the forester's and the courts' spoken lines to the quest writer: they are this run's draft, *The Three Courts*, not findings.

**The PRs.** #1578 (Bodies, Session 2242) dresses the forester and the inquisitor: no line a player reads. #1576 (Systems, Sessions 2240–2241) adds sacrilege's toast and log line, the narrator's and fine; the keeper says nothing as the piece is taken, which the draft gives him. #1573 is tests only.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** nothing. Every approved draft is built but *The Seventh Niche*'s niche, which waits on §1a's approval. No `FREEZE:` issue is open.

### Finding 46 — main — the chase's lord sells his licence as a clerk

**Where.** `86-world-crime.js`, `buyLicence(t)` (S2235), the response to the lord's *A hunting licence.* and *My hunting licence.* topics (`licenceTopics`, in `lordTopics`). The chase is only ever a Gatelands city's, so the speaker is always a Gatelands lord.

**Text.** *Your licence for the chase runs to {date}.* · *The licence is 30 gold. Come back when you have it.* · *The chase of {town} is yours to hunt until {date}. Deer, boar and hare.*

**Why.** Three bare statements: a receipt, not a lord of the Gatelands (§2: proverbs and indirection, never the bare thing). The fine's *Come back when you have it.* is an older line of the narrator's at the lord's table and is left alone; this is the lord's own voice, selling his own wood.

**Replacement.** In `buyLicence`, the three returns:
```
if(licenceHeld(t))return `Your licence runs to ${calDateLine(licenceUntil(t)-1)}. The wood keeps its own count, and so do I.`;
if(gold<LICENCE_GOLD)return `The licence is ${LICENCE_GOLD} gold, and a light purse never brought a stag home. Come back when it's heavier.`;
return `The chase of ${t.name} is open to you until ${calDateLine(until-1)}: deer, boar and hare. Take what the wood can spare, and it'll spare it again.`;
```
Nothing else moves: the price, the term and the log line stay.

### Finding 47 — main — the yield offers the cells where the court gives the stocks or the prison

**Where.** `86-world-crime.js`, `YIELD_LINES` (S254, Findings 2–3) and `offerYield(S,c)`. Since S2227 and S2229 the topic beside the greeting is *The stocks ({h} h).* in the Gatelands and *Prison ({n} nights).* in Aurenne; only the Mark keeps *The cells.*

**Text.** *A bent knee mends faster than a broken head. {d} gold, or a night in the cells.* (and the Markman's, the Aurennais's and the Old Blood's, each ending on the cells) · *You haven’t got it. Then it’s the cells, or the sword again, and I’d not choose the sword.* (and the three others)

**Why.** The guard names a punishment his court no longer gives. The greeting must say what the topic beside it does; the line is otherwise right and keeps its voice.

**Replacement.** Beside `YIELD_LINES`:
```
const YIELD_PEN={gatelands:c=>{const h=stocksHours(c);return `${h} ${h===1?'hour':'hours'} in the stocks`;},aurenne:c=>{const n=prisonNights(c);return `${n===1?'a night':n+' nights'} in the Compact’s prison`;}};
function yieldPen(S,c){const f=YIELD_PEN[courtOf(S)];return f?f(c):'a night in the cells';}
```
In `YIELD_LINES`, each `greet` takes the punishment as its second argument, and each `poor` stops naming the place:
```
gatelander: greet:(d,p)=>`A bent knee mends faster than a broken head. ${d} gold, or ${p}.`,
            poor:'You haven’t got it. Then it’s the other road, or the sword again, and I’d not choose the sword.',
markman:    greet:(d,p)=>`Yield, and it goes easier. ${d} gold, or ${p}.`,
            poor:'You haven’t got it. The other, then, or fight on.',
aurennais:  greet:(d,p)=>`Yield, and the terms improve. ${d} gold, Master, or ${p}.`,
            poor:'You have not the sum, Master. The other term, then, or we continue.',
oldblood:   greet:(d,p)=>`Yield. ${d} gold, or ${p}.`,
            poor:'You have not got it. The other, or the blade.',
```
In `offerYield`: `greeting:[L.greet(dbl,yieldPen(S,c))]`. The `pay` and `cells` lines stay (only the Mark's *The cells.* topic says `cells`). A test that reads the yield by its text reads the court's punishment.

## Run 43 — 11 Nov 2026

About 60 player-readable strings read on main from `b7e76d9d` to `bd823074` (Sessions 2055–2092, build s1463). No other lane's PR was open. Clean.

**main.** Finding 45 reads as written (S2058): the innkeeper's *What’s cooking?* is said by people. My own S2055 is the draft's words. Camp and rest B (S2085, S2088–2091) is the narrator's plain voice and right for it: the beds by grade (*Camp bedroll*, *Fort cot*, *Ship’s berth*, *Inn room*, *Guild bed*, *Your own bed*), *Rested* and *Well rested*, the rolls (*Blanket Roll*, *Wool Bedroll*, the Gatelands' *Quilted Plaid Roll*, the Mark's *Fur Sleeping Sack*, Aurenne's *Linen Hammock*, each the thing its island would carry), the *Tent*, *You cut a lean-to.*, *A tent needs a bedroll under it.*, *Lay out a bedroll in the open. Indoors, find a bed.*, *Not while she sails.*, and the broken night's *Something wakes you after {n}. You are not alone.*, which is the right size. The rest panel's *Tier {n}: 1 in {n} you are woken* is a rule's row in a rule's panel, as the shop's *Tier {n}* is; fine there. The cellar barrel's *Press 'E' to search the barrel*, the wayside's *An unfinished camp*, *A merchants’ camp* and *An abandoned expedition* (map names, in the family of *A shepherd’s hut*), the *Highwayman* in the road's foes: fine.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 2093, *Under Another Flag* §6–7 (approved 14 Oct), on `auto/quests-build-2093`. No `FREEZE:` issue is open.

## Run 42 — 10 Nov 2026

About 110 player-readable strings read on main from `9814d1b4` to `b7e76d9d` (Sessions 2021–2054, build s1424) and on the one open PR from another lane (#1371). One finding (45).

**main.** Finding 44 reads as written. Cooking B's dish and drink names are plain cook's names, as a fire's page should give them, and the riders' lines are the rule's own plain voice; *A dish needs a pot: a hearth, or a mess kit at the fire.* and *You are still drinking.* are right. *It smells of the gate.* is the right size beside *It smells of the sickness.* Súil's *this side of the water* is good. The innkeeper's dish of the day, taught at *What’s cooking?*, is one line for four peoples (Finding 45).

**The PR.** #1371 (Look, Session 2053) adds only the place's map name, *A logging camp*: fine.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 2055, *Under Another Flag* §3–5 (approved 14 Oct), on `auto/quests-build-2055`, PR #1372. No `FREEZE:` issue is open.

### Finding 45 — main — the innkeeper teaches a dish in one voice for four peoples

**Where.** `50-travel.js`, `dishTalkSay(h)` (S2035, cooking B's inn table), called from the innkeeper's *What’s cooking?* in `86-world-crime.js` (`innTopics`): `` return `${DISH_NAMES[p]}. Put ${S.name.toLowerCase()} in the pot and it's ${DISH_ADJ[S.r]}.`; ``

**Text.** *Root Stew with Butter. Put butter in the pot and it's rich.*

**Why.** It is the narrator's recipe card in an innkeeper's mouth, the same for every people. A Gatelander teaches by a saying (§2: proverbs and indirection); a Markman's would be shorter still and flatter; an Aurennais's wants *Master* and a word of warrant; the Old Blood say the older thing (the crock, not the pot). The innkeeper's other lines (the bed, the lamp, the bench) are all by people; this one should be too.

**Replacement.** In `innTopics`, pass the people: `{label:'What’s cooking?',fn:()=>typeof dishTalkSay==='function'?dishTalkSay(house,people):''}`. In `dishTalkSay`, the line by that people (the Gatelander's for any other):
```
function dishTalkSay(h,people){const p=dishTalk(h);if(!p)return '';learnDish(p);const S=DISH_SECONDS[p.split(':')[1]];
  const d=DISH_NAMES[p],s=S.name.toLowerCase(),a=DISH_ADJ[S.r];
  const L={gatelander:`${d}. A pot's only as good as what goes in it, they say: ${s}, and it's ${a}.`,
    markman:`${d}. ${s.charAt(0).toUpperCase()+s.slice(1)} in the pot. ${a.charAt(0).toUpperCase()+a.slice(1)}.`,
    aurennais:`${d}, Master. Put ${s} in the pot and the dish is ${a}; that much the kitchen will warrant.`,
    oldblood:`${d}. ${s.charAt(0).toUpperCase()+s.slice(1)} goes in the crock. It makes it ${a}.`};
  return L[people]||L.gatelander;}
```
Nothing else moves: the dish is still learnt when it is said, and the dish of the day is still sold at *Something to eat and drink?*. A test that reads the line by its text reads the innkeeper's people's line.

## Run 41 — 9 Nov 2026

About 30 player-readable strings read on main from `de0a29e1` to `9814d1b4` (Sessions 1981–2019, build s1388) and on the one open PR from another lane (#1331). One finding (44).

**main.** Water B's lines are the narrator's plain voice, and *It would not slake a gull.* is the right size for the sea. *An overturned coach* and *By the road* are fine for a map. *{name} saw you take what was not yours* sits beside the crime system's other witness lines. The farmer's refusal is one line for every people (Finding 44).

**The PR.** #1331 (Bodies, Session 2020) adds no line a player reads.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 2021, *Asked in Passing*'s second run, errand 11, *The Hedge* (approved 14 Oct), on `auto/quests-build-2021`, PR #1332. No `FREEZE:` issue is open.

### Finding 44 — main — the farmer refuses in one voice for four peoples

**Where.** `86-world-crime.js`, `farmerRefuses(def)` (S2007, a farm's beast killed is theft): `showMsg(`${def.name||'The farmer'}: “I know what you did.”`,'#e8a880')`, shown whenever the farmer of a farm you were seen to rob is spoken to, until the refusal runs out.

**Text.** *I know what you did.*

**Why.** It is a Markman's line: short, flat, no honorific. A Gatelander does not state a thing that bare (§2: proverbs and indirection), an Aurennais would put it formally, with *Master*, and in the terms of an account, and the Old Blood use the older word. A farmer of every people says this line, and only a Markman would say it this way.

**Replacement.** In `farmerRefuses`, the line by the farmer's people (`def.people`, the Gatelander's for any other):
```
const FR={gatelander:"The fox that's had the hen isn't asked in for the eggs.",markman:"I know what you did. Get off my land.",aurennais:"I keep no account with whoever took from my stock, Master. Ours is closed.",oldblood:"You took from the fold. Go."};
showMsg(`${def.name||'The farmer'}: “${FR[def.people]||FR.gatelander}”`,'#e8a880');
```
Nothing else in the rule moves: the refusal's length, the witness and the town's memory stay as they are. A test that reads the line by its text reads the farmer's people's line.

## Run 39 — 7 Nov 2026

About 70 player-readable strings read on main from `18244a5c` to `4c70d9c1` (Sessions 1906–1946, build s1320) and on the one open PR from another lane (#1248). One finding (43).

**main.** My own S1908 is the draft's words, and Finding 42 reads as written. The herbs' names are the atlas's and their descriptions say what a forager would see, in a narrator's plain voice; the climate grades are single words, as a chip should be; the merchantman's hands and her banner speak as a deck and a yard should. One herb's name is a place in our world (Finding 43).

**The PR.** #1248 (Systems, impact by surface) adds no line a player reads.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1947, *Asked in Passing*'s second run, errand 7, *The Stuck Cart* (approved 14 Oct), on `auto/quests-build-1947`. No `FREEZE:` issue is open.

### Finding 43 — main — a herb named for an island of our world

**Where.** `50-travel.js`, `ISLAND_HERB`'s `cyprusblossom` (S1938, from the atlas, OG-039): `name:'Cyprus Blossom'`, read by the herb's item name, the brewing page, the prompt and the map.

**Text.** *Cyprus Blossom*.

**Why.** Cyprus is an island of our world, and it is the only name of one a player would read anywhere in the game. The plant is a pink-flowered bush of Aurenne's hillside groves; the spelling is the tree's (the game's own *Cypress Stalker*, in Aurenne's swamps, has it right), and nothing in the canon puts a real place in Aurenne. The plainer thing is the tree.

**Replacement.** `name:'Cypress Blossom'`. The key `cyprusblossom` and the `desc` (*Pink blossom from the hillside groves.*) unchanged, so no save, test or table that reads the key moves; a test that reads the name by its text reads the new one.

## Run 38 — 6 Nov 2026

About 40 player-readable strings read on main from `94c58169` to `18244a5c` (Sessions 1857–1905, build s1282) and on the one open PR from another lane (#1205). One finding (42).

**main.** My own S1857 is the draft's words. The wedding's stew is the feast's line in the feast's shape. The gate plants' learnt line and the map's condition read plainly, as a narrator should, and the implements' rules are numbers, which the page asked for. The prompt for a gate plant not yet learnt drops its noun for two of the three plants (Finding 42).

**The PR.** #1205 (Bodies) adds only the catalogue's names for four beasts.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1908, *Asked in Passing*'s second run, errand 10, *A Rubbing to Be Read* (approved 14 Oct), on `auto/quests-build-1908`. No `FREEZE:` issue is open.

### Finding 42 — main — a gate plant's prompt loses its noun

**Where.** `87-world-quests.js`, `GATE_HERB`'s `seen` strings, read by `herbPromptName(h)` (S1886) into the world's prompt (`90-main.js`: *Press 'E' to harvest {name}*) for a plant you have not yet learnt. The prompt drops the first word of `seen` to put the school's colour in its place, which only works when the first word is an article.

**Text.** `lichen in flower on the stone` → *Press 'E' to harvest the red in flower on the stone* · `resin weeping from bare stone` → *Press 'E' to harvest the red weeping from bare stone*. (The lotus's *a lotus blooming in dry grass* → *the red lotus blooming in dry grass* is right.)

**Why.** Two of the three prompts are not English. The plant's look is the whole of what a player knows of it before it is learnt; it should read as a thing seen.

**Replacement.** In `GATE_HERB`: `lichenbloom`'s `seen:'a lichen in flower on the stone'`, `gateresin`'s `seen:'a bead of resin weeping from bare stone'`; `gatelotus` unchanged. The prompts then read *the red lichen in flower on the stone* and *the red bead of resin weeping from bare stone*, and the herbs' descriptions (`desc`, the same string capitalised) *A lichen in flower on the stone.* and *A bead of resin weeping from bare stone.* No other code reads `seen`.

## Run 36 — 4 Nov 2026

About 60 player-readable strings read on main from `e8e8cd32` to `62b2141b` (Sessions 1776–1816, build s1202) and on the two open PRs from other lanes (#1094, #1088). Four findings (38–41).

**main.** My own S1776 (*The Watch*) is the draft's words, with the lapse's narrator line and the sleep slip's *The night at the {fold} will be lost.* (S1789) in the same voice. The hooks and the boarders (S1813–1815) speak as a deck should (*Her hooks bite. Cut the lines, or her crew will be across.*, *The last line parts. She is free of you.*, *You set your knife to the line.*, *Close with her more slowly to throw the hooks*, *The lines go with her.*); the struck ship's *lies to, low in the water. Her deck is yours to take.* is right. The leak (*The {ship} is taking water: a hull point every ten seconds until she is mended.*) is the game's arithmetic said plainly, which is the narrator's right. The under-places' names (*{name} Ice Cave*, *{name} Mine*, *{name} Grotto*), the animals that answer back (*Gatefen Boar*, *Icecrab*, *Saltspine Monitor*, *River Pike*, *Riverjaw Salmon*), the crime log's *{shop} opened on a picked lock in {town}. The town thinks the less of strangers.* and *Word given at {town}: a fine of {n} gold for locks, waived.*, and Hearing's *A first word well taken at {town}: favour +1.* are clean. The findings: one hull line, two perk descriptions that no longer say what their perks do, and the crew's three roles, who since S1791–S1799 are Gatelanders, Markmen or Aurennais by their port but speak one voice.

**The PRs.** #1094 (Look, the town's building in `82-world-structures.js`) and #1088 (QA, tests only) add no line a player reads.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1817 (PR #1103), *Asked in Passing*'s second run, errand 12, *A Prayer Carried* (approved 14 Oct), on `auto/quests-build-1817`. No `FREEZE:` issue is open.

**Drafted:** *Ports and Their Trades* (backlog L, OG-093).

### Finding 38 — main — a hull holed in her sails

**Where.** `86-world-crime.js`, `HULL_SAY.light` (naval combat, S1813), read as `${otherWho(o)} ${HULL_SAY[now.k]}.`

**Text.** `is holed in her sails` (so: *The black sail is holed in her sails.*)

**Why.** The bar it reports is her hull, not her rig, and *the black sail … her sails* says the one word twice. The other two states speak of the hull (*is holed and slowing*, *is low in the water and sinking*).

**Replacement.** `is holed above the waterline` Nothing else changes.

### Finding 39 — main — Hearing promises what it no longer does

**Where.** `12-character.js`, `PERKS.speech[2]` (Speech 75), the perk's description on the skills page.

**Text.** `a person at favour −1 still talks`

**Why.** Since S1795 (Michael's C on #1055) Hearing raises a town's favour by one at the first talk with a stranger, once in each town a day (`hearingFirst`). The page promises a different rule, and a player who picks it for that rule is misled.

**Replacement.** `a first talk with a stranger raises the town’s favour, once a day in each town`

### Finding 40 — main — Word given is for locks, not trespass

**Where.** `12-character.js`, `PERKS.speech[3]` (Speech 100), the perk's description.

**Text.** `once a day a guard takes your word for a trespass`

**Why.** `wordGivenOk` waives a fine only when it is made wholly of lock crimes (`c.lockFine` covers the bounty). A trespass is not one; the line sends a player to a guard with the wrong crime.

**Replacement.** `once a day a guard takes your word on a fine for picked locks`

### Finding 41 — main — the crew speak one voice for three peoples

**Where.** `32-people.js`, `crewLine(r)`, the greeting of the carpenter, the cook and the navigator below deck (S1733; since S1791 and S1799 each hand is of the people of the port they were met at, `def.people` from `CREW_PEOPLE`).

**Text.** `She's at {h} of {max}. Under way I patch her, while the chest has planks and pitch.` · `At six each morning I cook a fish from the chest, or a joint if there’s no fish, and put it back there.` · `No galley, no fire. I can’t cook on good intentions.` · `With the chart table I see twice as far round her.` · `Fit her a chart table and I’ll earn my bunk.`

**Why.** The lines are a Gatelander's at best. A Markish carpenter does not run to a second clause, and an Aurennais cook would not address the master of the ship without an honorific or speak without a qualifier (§2). Each hand now has a people; the line should follow it.

**Replacement.** `crewLine(r, people)`, called with `P[0]` from the def's own `people`; any people not listed (and a missing one) takes the Gatelander's line. `{h}` is `Math.round(b.hull)`, `{max}` is `b.hullMax`, as now.

| Role, state | Gatelander | Markman | Aurennais |
|---|---|---|---|
| carpenter | `She's {h} of {max} sound. A patch is a prayer with nails in it, so under way I pray, while the chest has planks and pitch.` | `{h} of {max}. I patch her under way. Keep planks and pitch in the chest.` | `Her hull stands at {h} of {max}, Master. Under way I keep her in repair, provided the chest holds planks and pitch.` |
| cook, the galley fitted | `Six each morning I cook a fish from the chest, or a joint when the sea's been mean, and back in the chest it goes.` | `Six each morning. Fish from the chest, or a joint if there's none. Back in the chest.` | `At six each morning, Master, I cook a fish from the chest, or a joint should there be none, and return it there.` |
| cook, no galley | `No galley, no fire. You can’t cook on good intentions, though the Weaver knows I’ve tried.` | `No galley. No fire. No supper.` | `Without a galley there is no fire, Master. I was engaged to cook, not to wish.` |
| navigator, the table fitted | `With the chart table I see twice as far round her. A map's an eye that never sleeps.` | `Good table. I see twice as far round her.` | `With the chart table, Master, I read twice as far round her as I could without it.` |
| navigator, no table | `Fit her a chart table and I’ll earn my bunk. A pilot with no table is a harper with no harp.` | `No table, no use. Fit one, aye, and I earn my bunk.` | `Fit her a chart table, Master, and I will earn my bunk. Until then the terms are only half met.` |

---

## Run 35 — 3 Nov 2026

About 70 player-readable strings read on main from `1cb42422` to `e8e8cd32` (Sessions 1722–1775, build s1171) and on the one open PR from another lane (#1059). One finding.

**main.** My own *The Borrowed Thing* (S1722) is the draft's lines and the additions devlog 1722 lists, unchanged. The ship's fittings, the arms rack, the crew and the figureheads speak in the narrator's plain voice and call the ship *she*, as the sea's lines always have (*Her crew sleep in them: send them ashore first.*, *The rack takes weapons only.*, *The {name} stays with you.*, *{Carpenter} and {cook} swim for {port}, and wait there.*); the five found figureheads' names are the Makers' Things' and the legends' own (*the Weaver’s Shuttle*, *the Gate Stone*, *the Wreck’s Maiden*), and the yard carves each island's sign (*harp*, *dragon prow*, *sun*), which the canon allows and does not name. The islands' 33 animals take the catalogue's names as Michael wrote them (OG-009, OG-030, OG-031: *Elderstag*, *Skyraven*, *Sunbeak Vulture*, *Spined Gekko*); the spelling *Gekko* is the catalogue's and stays. The cellar's and the sea cave's prompts are plain (*Press 'E' to push up the hatch*, *Press 'E' to climb out of the pit*). The limestone cave's way out is the finding.

**The PR.** #1059 (bodies) adds no line a player reads.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1776, *Asked in Passing*'s errand 6, *The Watch* (approved 14 Oct), (PR #1060), on `auto/quests-build-1776`: the first run's six are all in the game. No `FREEZE:` issue is open.

### Finding 37 — main — the cave's way out promises the day at midnight

**Where.** `83-world-generator.js`, `limeCavePrompt` (the limestone cave's and the sea cave's way out, Sessions 1768 and 1773).

**Text.** `Press 'E' to go out into the day`

**Why.** The prompt is the same at every hour, and a cave left at two in the morning opens on the dark. The other ways out of the world's holes name the hole, not the hour (*Press 'E' to climb out of the pit*, *Press 'E' to push up the hatch*).

**Replacement.** `Press 'E' to go out of the cave` Nothing else changes; the way in (*Press 'E' to go into the cave*) stands.

---

## Run 33 — 1 Nov 2026

About 140 player-readable strings read on main from `6e6d9d7f` to `8c004759` (Sessions 1600–1676) and on the one open PR from another lane (#956, tests only). One finding.

**main.** My own *Say the Name at the Door* (S1600) is the draft's lines word for word. Magic B's composing page speaks as a book's margin should (*A made spell costs nothing to unmake; the words stay yours.*, *the English comes when {word} does*, *A worn word takes no second word.*), the readings and the hermits plainly (*You have no reading owed. Each task for the hall earns one.*, *{word}. {English}, in your tongue. It is cut in {gate}, {dir} of here.*, *None you lack, not this side of the water.*), the new words' lines in the narrator's voice (*It will not take root in water.*, *The fire hisses out.*, *The arrow turns on your ward.*). The schools' perk names are plain English and fit the words' own school; clean. The arenas (S1637–S1659) speak through the narrator and through placeholders the build sheet hands to me: the ladder's fighters are *The fighter of bout {n}*, the yard's *The trainer* and *The brawler*, and the master's and the fixer's words are the gate's. Those are not findings: the draft *The Mark's Rings* (this run) writes every one of them, and the builder takes them from it once Michael approves. The narrator's arena lines (*The ring closes. {stake} gold a side. Fists.*, *{name} goes down on one knee.*, *The yard goes quiet, and the rings of the Mark are shut to you.*, *Champion of the Mark: your own name, fresh in the wood.*) are right as they are.

**The PR.** #956 (QA) adds no line a player reads.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1677 (PR #970), *Asked in Passing*'s errand 5, *The Debt* (approved 14 Oct), on `auto/quests-build-1677`. No `FREEZE:` issue is open.

**Drafted:** *The Mark's Rings*, the arenas sheet's owed words: the fighters' bynames, the ring masters, the fixer, the trainers and Jora, Red Finn's legend, the watchers' barks.

### Finding 36 — main — the empty magic bar still sends you for sigils

**Where.** `66-hub.js`, `renderHubMagic` (the bar over the magic page when no word is known).

**Text.** `◯ No magic known — seek carved sigils in the deep places.`

**Why.** Magic B is words, not sigils: the carving holds a word, the tutor teaches forms of a word, and the line the F key gives in the same state already says so (*You know no magic. Words are carved into the walls deep in the gates.*, `62-actions.js`). The bar is the last place that still speaks of sigils, and *the deep places* is vaguer than the canon, which names the gates.

**Replacement.** `◯ No words known — they are carved in the walls of the old gates.` Nothing else changes.

---

## Run 31 — 29 Oct 2026

About 90 player-readable strings read on main from `9e4fec68` to `69df6d6b` (Sessions 1510–1553), and PR #867 (bodies, no new line). Clean.

**main.** My own *A Fever* (S1510) is the draft's lines word for word. The systems builder's felling, bench, bowyer and ship's field work speak as the narrator does, short and in the second person, with the work's own words (*hove to*, *splice*, *seams*, *the yard’s*); the Fighters' *Supply* is a guild's notice and reads as one. The look builder's sloop and cog lines (*The Compact deeded you a ship at {port}.*, *The {ship} refitted as a {class}.*) are the ledger's voice, which is right for the Compact. Nothing breaks §2.

**Michael's calls:** none newer than 16 Oct on the drafts page.

## Run 30 — 28 Oct 2026

About 160 player-readable strings read on main from `54d7cec6` to `9e4fec68` (Sessions 1472–1509). No PR from another lane was open. Clean.

**main.** My own *Aurennais Register* (S1474) is the draft's banks and lines word for word. The systems builder's survival B (S1483–S1503) speaks as the narrator speaks, plainly and in the second person: *The fire catches.*, *A fire needs a log.*, *There is no place for a fire here.*, *You are still eating.*, *Poison needs a blade in your hand.*, *The poison is spent.*, *You set to the copper ore.*, *You stop working the vein.*, *The vein is worked out.*, *Steel needs a charcoal.*, *It will take no more tempering.*, *The smith asks 5 gold for the forge.*; the effects (*Restore Health*, *Night Eye*, *Featherfall*, *Vanish*), the meals (*Pottage*, *Hot Stew*, *Mulled Cider*, *Roast Meat*) and the perks (*Third hand*, *Double measure*, *Shared pot*, *Rich vein*) are names a Gatelands kitchen or forge would use. *Too heavy to carry!* is the old line from `harvestHerb`, reused. The look builder's S1508 answers the critic's note of 27 Oct: a byre or barn says only *Walk south to exit*, not *No one is in*.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1510 (PR #817), *Asked in Passing*'s frame and errand 3, *A Fever* (approved 14 Oct), on `auto/quests-build-1510`. No `FREEZE:` issue is open.

**Drafted:** *Travellers*, the five of OG-051 (backlog L2).

---

## Run 29 — 27 Oct 2026

About 90 player-readable strings read on main from `791ba041` to `54d7cec6` (Sessions 1432–1471) and on the one open PR from another lane. One finding, on a line older than the range.

**main.** My own *First Words* (S1432) is the draft's tables word for word. The systems builder's crossbow (S1457) reads plainly: *The crossbow is spanned.*, *The crossbow is not spanned yet.*, *No bolts equipped.* (the arrows' line in its own word), *🏹 Loosed — {n} bolts left*, the item *Iron Bolt*. The look builder's farms are *{keeper}'s Farm* (a Gatelands farmer's: *Pádraig's Farm*) and, bought, *Your Farm*, as every house is. The bodies builder's hair styles (*A crown braid*, *A plait over the shoulder*, *Shaved sides*) sit with the creator's other rows. Reading the Old Blood's lines beside *First Words* turned up the women's name bank, which is older than the range (Finding 35).

**The PR.** #772 (look) adds only the inspector's *Farmhouse*.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1474 (PR #778), *The Aurennais Register* (approved 14 Oct), on `auto/quests-build-1472`. Aurenne's capital re-rolled with it (*Fortargent* is *Darona* on the default seed), so Corwin's brief, which named Fortargent by hand, now reads the seat's name. No `FREEZE:` issue is open.

**Drafted:** *Faith*, the five of OG-091 (backlog L2).

### Finding 35 — main — a man's name in the Old Blood's women's bank

**Where.** `87-world-quests.js`, `NAMES.oldblood.f`, read by `makeDef` (an Old Blood townsperson's name) and by `lordFor` and the keepers through `PEOPLES.oldblood.names`.

**Text.** `f:['Sadb','Étaín','Muirenn','Lasair','Fionnuala','Damhnait','Gormlaith','Bébinn','Caílte','Ercnat']`

**Why.** *Caílte* is a man's name: Caílte mac Rónáin, the Fianna's runner, the one who lives on to tell their stories. An Old Blood woman named for him reads as a slip to anyone who knows the register.

**Replacement.** `f:['Sadb','Étaín','Muirenn','Lasair','Fionnuala','Damhnait','Gormlaith','Bébinn','Sárnat','Ercnat']` (*Sárnat*, an Old Irish woman's name, in no other bank and borne by no one in the cast). Nothing else changes.

---

## Run 27 — 25 Oct 2026

About 130 player-readable strings read on main from `2ca98115` to `008a7dec` (Sessions 1338–1386) and on the two open PRs from other lanes. One finding.

**main.** Most of the new text is the great gates, built by the systems builder from my approved pieces I to III. That covers the knot's lines at the ring, the knife and its card, Varek's note, the flagstone, the Herald's runner and Aldwyn's folder, the needle, the six gifts' and tolls' lines, *Any news?* by the count torn, the lords' *The great gates?*, and the last cut's ask. Every sentence matched the drafts word for word, checked by machine against `quest_drafts.md` and then read. The lines the drafts did not give are UI and read plainly: the knot's and the door's prompts, *Go down to the ring.*, *Go in.*, *Every saved game in this browser will be deleted.*, *The Loosing Knife cannot be stashed.*, the Quality probe's *Set to Low for this machine. Settings can change it.*, and Acrobatics' *Catch* (*mantle to 2.2 m, and catch an edge while falling*). The one fault is the coaching inn's new room names (Finding 34).

**The PRs.** #686 (look) gives a house's keeper the role *Resident* and adds no line. #687 (QA) is tests only. #690 is this run's build.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1387 (PR #690), the second and last slice of *The Spire Held*'s words: the night sergeant, the roof and its stone, Rowe's morning. No `FREEZE:` issue is open.

**Drafted:** *Festivals on the Calendar, III*, Aurenne's three.

### Finding 34 — main — the coaching inn's rooms are named like an inventory

**Where.** `83-world-generator.js`, `COACH_ROOM_NAMES` (Session 1368), read by `innRoomName` (`86-world-crime.js`) into the keeper's offer, *paid* and *made* lines and the log's *Rented … at …*.

**Text.** `['first floor’s west front room','first floor’s middle front room','first floor’s east front room','second floor’s west front room','second floor’s middle front room','second floor’s east front room','first floor’s west back room','first floor’s east back room']`, so the keeper says *"12 gold, and thank you. The first floor’s west front room, up the stairs, and yours till this time tomorrow."*

**Why.** Three qualifiers stacked on a possessive floor read like a builder's plan, not a keeper showing a guest up. Nobody of any people says *the first floor's west front room*. They name the room and then the floor. The fix is word order alone, and it reads right in every line that takes the name, in all four peoples' keepers' mouths.

**Replacement.** `const COACH_ROOM_NAMES=['west front room on the first floor','middle front room on the first floor','east front room on the first floor','west front room on the second floor','middle front room on the second floor','east front room on the second floor','west back room on the first floor','east back room on the first floor'];` (with `innRoomName`'s `'the '+` and `cap()` unchanged: *The west front room on the first floor, up the stairs, and yours till this time tomorrow.*). Nothing else changes.

---

## Run 26 — 23 Oct 2026

About 45 player-readable strings read on main from `02c95529` to `2ca98115` (Sessions 1286–1337) and on the one open PR from another lane. No finding.

**main.** Most of it adds no line: F5's gates laid as spaces, two floors and the stair hall, the dungeon's save, the bodies' kit, the people's builder. *The Dungeon of Shadows*, *The Crypt of Embers* and *The Vault of the Tide* keep their names and gain a second floor. The bench's lines (my own Session 1285) went in as written. One new text: the board by the six gods' row in Aurenne's Church of the Weaver (`38-kit.js`, the row's sign sheet): *THE CHURCH OF THE WEAVER · This shrine is kept by order of the Prior of the parish. · Offerings at the box. · A candle is one copper. · No rubbings to be taken. · The gate is shut at the evening bell.* That is the Church's voice, plain and in order. *Prior* is the canon's office (§1.3). *No rubbings* is the Church's view of the gate trade (§1.3, *sacrilege*). Copper is already in the game's coin (the Sea-Folk Shrine's bowl). Clean.

**The PRs.** #636 (QA) adds no line a player reads. #640 is this run's build.

**Michael's calls:** none newer than 16 Oct on the drafts page.

**Built:** Session 1338 (PR #640), the first slice of *The Spire Held*'s words: the Captain's *The spire?*, Rowe once held, the rumours. No `FREEZE:` issue is open.

**Drafted:** *Festivals on the Calendar, II*, the Mark's three.

---

## Run 25 — 22 Oct 2026

About 15 player-readable strings read on main from `862f6075` to `02c95529` (220 commits, Sessions 1219–1284) and on the four open PRs. No finding.

**main.** The creator's new rows read plainly: *Body* (*Man*, *Woman*), *Height* (*Short*, *Middling*, *Tall*), *Build* (*Slight*, *Middling*, *Strong*). F5's dungeon changes move the markers' *Ascend* and *Exit* and the lock's *The lock gives.* without changing a word. Clean.

**The PRs.** #591 applies Finding 33 word for word. #594, #587 and #527 add no line a player reads.

**Michael's calls:** none newer than 16 Oct on the drafts page. DECISION #588 (22 Oct) is A: the quest writer writes the Markish keeper's words for the alehall's bench first. Done as build Session 1285 (PR #595), and drafted below the others in `quest_drafts.md` as *The Markish Bench*.

**Built:** Session 1285, the bench's lines (PR #595). FREEZE #583 names the dungeon's files only; none of mine.

---

## Run 24 — 21 Oct 2026

About 20 player-readable strings read on main from `c91bf97` to `862f6075` (F3's land, F4's people and foes, Systems 1218, the prototypes) and on the seven open PRs. One finding, on main.

**main.** Finding 32 is in as written (Session 1218): *Bad Penny* for *Kestrel*. The human foes' dress table names only the kinds the game already has (*Bandit*, *Highwayman*, *Deserter*, *Cultist*, …), and the wolves' kit adds none. The one new line a player reads is the settings sheet's *Quality* row, whose note speaks the builders' word for a frame's cost (Finding 33).

**The PRs.** The town church's row of seven (auto/look-1224) names the six on their plates in the deep register, with the common name under each, as canon §4.1 has them; the seventh niche stays empty, as the Guest has none. Clean.

**Michael's calls:** none newer than 16 Oct.

**Built:** nothing. FREEZE #528 (no `Paths:` line) holds all of `js/`, `index.html` and `tests/` while the new look lands. *The Spire Held*'s words stay first in the build queue.

**Drafted:** *Festivals on the Calendar, I — the Greening, Riverfair and the Night of the Lanterns* (`docs/quest_drafts.md`, on the page as `festivals-1`): all nine of OG-107's festivals named and dated, and the Gatelands' three in full.

### Finding 33 — main — the Quality row speaks the builders' word

**Where.** `92-creator.js`, the settings sheet's rows (the `quality` row, pushed when `OG_LOOK==='new'`).

**Text.** `note:'the land: grass, shadows, clouds; middle is the budget’s'`

**Why.** *The budget* is the builders' word for what a frame may cost (`PERF`, QA's budgets). A player reads *middle is the budget's* as a sentence missing its noun. The settings sheet speaks plain UI, not in-world, so the fix is plain words: what the row changes, and which choice suits whom.

**Replacement.** `note:'the land: grass, shadows, clouds; Middle suits most machines, Low a slow one'`. Nothing else changes.

---

## Run 23 — 20 Oct 2026

About 30 player-readable strings read on main since `3d7a660` (most of them my own Session 1092, as built) and F3's second branch; none new outside the build but the inspector's part names. Clean, no findings.

## Run 22 — 19 Oct 2026

About 25 player-readable strings read: auto/systems' Sessions 1104–1141 as merged into main (PR #353), and the look builder's kit branches. One finding, on a line older than this run's diffs, found while drafting.

**main.** *The Spire Held*'s watch (Session 1112) carries the draft's §4 narration word for word (`SPIRE_LINES`), and its quest title and objective are the draft's. The shelf (Session 1121): *Press E near the keeper to talk · Walk south to exit*, *You take ${def.name} from the shelf.* and its log line are UI, plain. The heavy blow and the feint (1135–1140) add no line. Clean.

**The branches.** The look builder's (auto/backlog, auto/wip-town-plots) add only inspector part names. Nothing else is ahead of main in `js/`.

**Michael's calls:** none newer than 16 Oct.

**Built:** nothing. FREEZE #441 is open while the waiting branches land; *The Spire Held*'s rule is on main now (Session 1112), so its words (the topics, the night sergeant, Rowe) are next in the build queue once the freeze lifts. PR #414 (*What the Stones Say*) waits with the others.

**Drafted:** *Sea Legends, I — the ships' names, the singing ship, and the tales at the quay* (`docs/quest_drafts.md`, on the page as `sea-legends-1`). Its names and tales can be built on what the game has; the singing ship needs the systems builder, the look builder and a sound.

### Finding 32 — main — the player's ship can be named for the villain's courier's

**Where.** `84-world-interiors.js`: `SHIP_NAMES`, read by `spawnShip` (`85-world-sea.js`) when a ship is bought or granted.

**Text.** `'Kestrel'`, one of the ten names a bought ship can take.

**Why.** The *Kestrel* is Oswy Blackhand's ship (`story:oswy`, the courier step's marker *the Kestrel*). A player who sails a *Kestrel* of their own meets the courier's *Kestrel* in Act II, and the marker, the map and the log cannot tell them apart. The canon gives Oswy his ship, so the player's list gives the name up.

**Replacement.** In `SHIP_NAMES`, `'Kestrel'` becomes `'Bad Penny'`. A saved ship already named *Kestrel* keeps the name (`worldState.ship.name` is read first). Nothing else changes.

---

## Run 21 — 18 Oct 2026

About 40 player-readable strings read: main's merges (the kit's building names, my own builds of 16 and 17 Oct, read last run on their branch) and auto/systems' Sessions 1061–1089. No findings.

**auto/systems.** Four new lines, all in the game's plain UI voice: *You draw the ${weapon}.*, *You sheathe the ${weapon}.*, *✋ You tear the weapon from ${e.name}'s grip!* (Catch the blade) and *🛡 The arrow glances off your shield.* The perk cards (*Ringing*, *Throw*, *Catch the blade*, *Draw cut*) describe rules and nobody speaks them. The guild's *you still owe us* now has a line for each people (*You'll not plough two fields with the one ox*, the Aurennais *one contract is closed before the next is entered*, the Old Blood *Yours is not done*); all four were read in run 20 and are in register. Clean.

**Michael's calls:** none newer than 16 Oct.

**Built:** *What the Stones Say*, Session 1092 on auto/quests-build (PR #414): the treatise, the sheet, the glossary in the library roll and both heads' lines. `stonessay` 9/9. *The Spire Held* (approved 14 Oct, older) needs a night watch on the roof, a new rule of play, so it is filed in backlog A for the systems builder. *Back to Their Bread* is on main (17 Oct).

**Drafted:** *The Great Gates, V — what was bound: Act III, reconciled* (`docs/quest_drafts.md`, on the page as `great-gates-5`), the last piece of the six great gates. DECISION #413 asks what six torn leaves.

## Run 20 — 17 Oct 2026

About 60 player-readable strings read, all on auto/systems (Sessions 982–1028); main has only the combat resolver, read on its branch last run. No findings.

**auto/systems.** Finding 31 is in as written (`TALKED_LINES`, `talkedGreet`, Session 986): the guard who is talked down gives way in his people's voice. The Wolf-Mother's Cloak (Session 992) carries the draft's four lines, prompt and log word for word. The Waylamp's sight line (Session 1000) keeps *A lamp burns over the inn’s door in broad day.* and its rain clause, now said only by day and in rain, which is what the draft meant. The Crown's blade topic's labels (*The blade from the stone.*, *The licence.*, *I’ll keep it.*, *Not now.*) are plain. The perks, the double jump, the dash and the sway add no line a person says. Clean.

**Michael's calls:** *The Great Gates, II* and *III* approved (16 Oct), recorded in `decisions.md`.

**Built:** *Back to Their Bread*, Session 1030 on auto/quests-build (PR #367): the three descriptions after the open ending, and Varek at the fields. `backtobread` 9/9.

**Drafted:** *The Great Gates, IV — Varek's two arcs* (`docs/quest_drafts.md`, on the page as `great-gates-4`).

---

## Run 19 — 16 Oct 2026

About 130 player-readable strings read, nearly all on auto/systems (Sessions 940–978, skills by use and the first perks) and the combat resolver; main has nothing new but F2a, read on its branch last run. One finding.

**auto/systems.** Finding 30 is in as written, the four guild heads' *Yours is still on the board* and the rest, in `offer` and `cloakContract`. The rest is menu text and is plain: the 23 skills' names (*Scáth* and the other schools keep the Old Blood words), the perks (*Draw cut*, *Cat’s fall*, *Swallow’s turn*, *Second skin*), *… rises to …*, the level panel's *nothing rose under it this level*, the creator's *majors 3 of 5*, the traps' *The blade catches you*, and the fine's log line *Talked the fine at … down to …*. The one gap is where the player's *Talk it down. (Speech)* meets the guard: the fine halves and the halt opens again on its first line, so the guard who has just given way says *Halt. There’s a fine of 6 gold on you* as if the player had said nothing. That is Finding 31. Session 978 names one shrine a god's and leaves the rest their own names, which adds no line.

**auto/fable-combat-resolver** (Sessions 939–963): combat's flat lines (*You are still drinking.*, *…'s guard breaks!*, *… bowls you over*, *…'s heavy blow: …*) are combat talk and UI, plain. Clean.

### Finding 31 — auto/systems — the guard gives way on the fine and says nothing about it

**Where.** `86-world-crime.js`: `talkDownTopic(S,c,reopen)`, which halves the fine through `talkDownFine` and reopens the halt; and `confront(n,S,c)` and `confrontIndoor(s,S,c)`, whose greeting is `L.greet(fine,S.site.name)+feastFineLine(S,c)`.

**Text.** The reopened halt's greeting, e.g. `` `Halt. There’s a fine of ${f} gold on you in ${t}. Pay it, or I draw.` `` straight after the fine was talked down.

**Why.** The perk's rule is right; the guard's voice is missing. Every other turn at the halt (pay, poor, refuse, yield, the feast day) has a line in each people's voice. Here the guard has just been argued down by half and greets the player as a stranger. An Aurennais guard would put terms to it, a Gatelander would give way with a proverb, and a Markman would give way grudgingly, briefly.

**Replacement.** Add beside `YIELD_LINES` in `86-world-crime.js`:
`const TALKED_LINES={gatelander:f=>`A soft word turns a hard fine, they say, and you’ve a softer word than most. Half, so: ${f} gold, and we’ll say no more about it.`,markman:f=>`Aye, all right. Half. ${f} gold, and don’t make me sorry.`,aurennais:f=>`You argue it well, Master. The town will accept half, on these terms: ${f} gold, and the matter closed.`,oldblood:f=>`Half, then. ${f} gold.`};`
In `talkDownTopic`'s `fn`, after `talkDownFine` succeeds, set `c.talkedNow=1`. In `confront` and `confrontIndoor`, the greeting becomes `c.talkedNow?(TALKED_LINES[peopleOfSite(S.site)]||TALKED_LINES.markman)(fine):L.greet(fine,S.site.name)+feastFineLine(S,c)`, and `c.talkedNow` is cleared (`delete c.talkedNow`) as the dialog opens, so the next halt in that town greets as before. The topics, the fine and the log line are unchanged.

---

## Run 18 — 15 Oct 2026

No player-readable string has changed since run 17. Main moved from `1379510` to `2553a6d` with the build tag alone in `index.html`, and the merged Bodies, Look and Systems sessions are prototypes, tests and docs. On the branches, F2a (`auto/fable-f2a-scale`, Sessions 880–905) changes nineteen files in `js/` for measures and placement and adds no line anyone reads. No findings.

**Drafted:** *The Great Gates, II — the knife and the needle*. The Loosing Knife comes by Varek's unsigned note and lies under a flagstone at the Ashfeld. The Binding Needle is handed over by Aldwyn after the first cut. The draft also corrects piece I: the Church's knot is *the Nodus*, not *le Nœud*, under the approved Aurennais register.

---

## Run 17 — 14 Oct 2026

About 210 player-readable strings read, all on main (`c66473e..1379510`); nothing a player reads is ahead of main on any branch. One finding.

**main** (Sessions 776–820, F1). Nearly all of it is this desk's *Makers' Things*, both runs, approved on #263: the hermit's folder, the altars' verses, the six descriptions, the trials' lines (*It comes out of the stone the way a key comes out of a lock: all at once, after nothing.*; *At noon the cairn has no shadow, and the ring is only a ring.*), the Waylamp's innkeepers in four peoples, the claimants (the Crown's *the rolls never forget a thing they never saw*, the Compact's cog, the Prior's *la Navette*), and Corwin's word from Aldwyn. Checked against the draft, they are in word for word, *the Noon Ring* included. Finding 29's four night lines are in as written. The guild's hand-back (*I can’t do it.*) answers in four voices, and the Gatelander's *Better a thing set down than a thing dropped* is right. The menu lines (*Took the Gate-Blade from the stone by …*, *The Compact refitted the … as a cog.*, *Rented … ; the Waylamp's bearer is not charged.*) are plain and right. F1's settings row (*The renderer*) is menu text. The one line out of voice is the guild head's refusal of a second task, which every people says in the same Markish words: Finding 30.

**Drafted:** *The Great Gates, I — the knot at the ring* (`docs/quest_drafts.md`), the first piece of the six great gates, which Michael put first on 13 Oct. It covers the act at a great gate on both paths: where it happens (the knot in the dark at the heart of the ring), cutting and binding with their lines by school, the gain and the cost as one tier of the school's spells, the undo and the way back to the ring, the lock at six bound, and the people's *Any news?* from one torn gate to five, with the three powers' word on each act. The act is asked as **DECISION #292** (A the knot, recommended; B the door; C the heart carried). Next run: the two artifacts' names and lines.

### Finding 30 — main — the guild head turns down a second task in a Markman's words, whoever the head is

**Where.** `83-world-generator.js`, `function offer(g,site)`, its first statement; and `87-world-quests.js`, `function cloakContract(site,p,fee)`, its first statement (grep `You still owe us`). The first is older; the second (Session 789) copies it, so both are found here.

**Text.** `` `You still owe us: ${st.active.short}. ${progressLine(st.active)}.` ``

**Why.** The guild head speaks in the people of the hall's town (`guildDef`, Session 254, quest review run 1, finding 1); every other line the head says, the hand-back beside it included, is written four times. This one is a Markman's: blunt, a debt, no honorific. An Aurennais head would not say it without *Master* and a clause, and a Gatelander would not refuse you without a proverb.

**Replacement.** Add at the top level of `83-world-generator.js` (outside every function, so the later `87-world-quests.js` reaches it; no file declares `OWE_LINES` today):
`const OWE_LINES={gatelander:(s,p)=>`You'll not plough two fields with the one ox. Yours is still on the board: ${s}. ${p}.`,markman:(s,p)=>`You still owe us: ${s}. ${p}.`,aurennais:(s,p)=>`Forgive me, Master; one contract is closed before the next is entered. Yours is still open: ${s}. ${p}.`,oldblood:(s,p)=>`Yours is not done: ${s}. ${p}.`};`
In `offer`, the first statement becomes `if(st.active)return (OWE_LINES[gp]||OWE_LINES.markman)(st.active.short,progressLine(st.active));`. `offer` takes the head's people as a third argument: `offer(g,site,gp)`, called as `fn:()=>offer(g,site,gp)` in the topics getter, where `gp` is already in scope for `handBack`. In `cloakContract` the same line becomes `(OWE_LINES[p]||OWE_LINES.markman)(st.active.short,progressLine(st.active))` (`p` is the head's people there already).

---

## Run 16 — 13 Oct 2026

About 30 player-readable strings read: some 15 on main (Sessions 743–767), about 15 on auto/systems (Sessions 770, 776–779; auto/producer carries 770 too). One finding: the four night lines Michael's A on #255 asked this desk for, which the code holds a place for and does not have.

**main** (Sessions 743–767). Finding 28 is in the code as written: *the Captains' League has laid siege to …*, *… sieges broken, 1 town lost.*, and the lord's two war lines in three voices. New and good: *Bought a sack of grain for 12 gold. Into the hold.* and *The hold is full: you carry it.* (S758), *Too spent to break the guard.* on its own line (S761), the places' forms kept round a free name, *Shrine of …*, *… Spire*, *…'s Lair* (S756). The damage numbers and the gates' rosters carry no words. Clean.

**auto/systems** (Sessions 770, 776–779). Over a sleeper, *Sinéad (asleep) — Press 'E' to wake*: right. `WOKEN_LINES` is empty, so all four peoples say the decision's placeholder; Finding 29 fills it. The Makers' tools: *Took the Gate-Blade.*, the journal's *Things not yet yours* and its rows (*The Gate-Blade — Hollow Gate. Might 30.*), *One of the six things the Makers left.*, and the two items' plain rules lines are in the menu voice and right. *The Sundial Ring* is the page's working name; this desk's draft calls it *the Noon Ring*, and DECISION #263 has the choice before Michael, so no finding.

**claude/bold-fermi-1wf6zu** (Session 771, docs). Michael's six great gates and their two paths, sealed or torn, go into the canon with a note that the Act III outline is *to be reconciled with them by the quest writer*. Not on main yet. Once it is, that reconciliation is owed by this desk: the Root, the Final Monologue and Varek's last stand at the sixth gate, and the endings table (§11).

Also owed and not done this run: the read of the dialog pools against §10a (backlog J, *The world's tone*).

**Drafted:** *The Aurennais Register — names, places, signs and talk* (`docs/quest_drafts.md`): the name banks backlog J owes for Aurenne since Michael dropped its Norman register, a people's names, a place-name bank, rivers, peaks, lakes, signs, inns and the *Any news?* pool, and what in the code takes them. No decision needed.

### Finding 29 — auto/systems and auto/producer — a householder woken at night says the same words in four peoples

**Where.** `86-world-crime.js`, `const WOKEN_LINES={};` (grep `WOKEN_LINES`), Session 770.

**Text.** `WOKEN_LINES={}`, so every woken householder says the fallback, *What — who's there? It's the middle of the night.*

**Why.** Michael's A on #255 asks the quest writer for four, one per people. The fallback is a Markman's short sentences in a Gatelander's mouth, and an Aurennais would not say it without an honorific. Each line below is startled and not hostile (no crime is done, and the usual talk follows), with one dry turn, as §10a has people *kind, busy and funny*.

**Replacement.** `const WOKEN_LINES={};` becomes:
`const WOKEN_LINES={gatelander:"Weaver keep us — who's that? It's the black of the night. A friend knocks, and a friend knocks by day.",markman:"Iron and blood! Who's there? Middle of the night, friend. Say it quick.",aurennais:"Who is there? Master — it is the middle of the night. Whatever our arrangement was, I do not recall it including this hour.",oldblood:"Who stands there. It is meán oíche. The door was shut."};`
The fallback in `wokenLine` stays for a people with no line.

---

## Run 15 — 12 Oct 2026

About 35 player-readable strings read, all on main (Sessions 723–748); nothing a player reads is ahead of main on any branch. One finding, an old one, found while drafting.

**main** (Sessions 723–748). Findings 25, 26 and 27 are in the code word for word (Sessions 727–729, 735): the honest answer by people and state, the barber's three taglines and *A barber?*, the doubled glade's card and the lair rumours. The rest is without words or plain: a householder asleep from 23h to 5h, woken by E or by a step within two units, is named *the resident* when there is no keeper's name, so *the resident saw you …* would open lowercase; no home is built without a keeper's name, so no finding. The guard's fine no longer opens with his introduction (S734): right. The nets, the hold on deck, the quay's retaining wall and the second gate guard carry no text.

**auto/backlog** (Sessions 743–744, 749). The hand-over-hand climb and the dry-stone wall at Portclare's cut: no text. Clean.

**claude/bold-fermi-1wf6zu** (Session 750, docs). Michael's tone, in his words, goes into the canon as Part II §10a and supersedes Part I's *creeping dread*: high fantasy at the core, *the world is largely pleasant*, grimdark and cosmic horror only in the villains and the metaphysics, people *mostly kind, busy and funny*. It is not on main yet, so nothing is reviewed against it this run. Once it is, this desk owes the read the session asks for: the dialog pools against §10a, for lines that make the surface world dreary. This run's draft is written to it already.

**Drafted:** *Under Another Flag — a town besieged, held and freed* (`docs/quest_drafts.md`): canon §12a's occupation and siege effects in what townsfolk say (who runs the town, the law, the Crown or League or Compact, trade and the tithe, the greeting by whose people you are), two jobs from the lord to break a siege and free a held town, the freed town's thanks, and the patrols §12a names. No decision needed.

### Finding 28 — main — the war's notices open lowercase, name the land not the power, and say *1 towns*; the lord's two war lines are one voice for three peoples

**Where.** `87-world-quests.js`: `lordTopics` (grep `Who holds the town?` and `label:'The siege?'`), `laySiege` (grep `has laid siege to`), `endWarIf` (grep `sieges broken`), `tickSieges` (grep `'s camp outside` and `'s garrison holds`), all reading `nationName(nk)`.

**Text.**
- `${by}. Their captain sits in my chair and their soldiers hold the plaza. Kill the garrison and it's ours again; until then I've nothing to give you but my thanks for asking.`
- `${by}'s camp sits on the road. Twelve days of that and the gates open from hunger. Break the camp and you'll have the town's thanks and mine.`
- `${nationName(by)} has laid siege to ${t.name}.` · `${nationName(by)}'s camp outside ${t.name}.` · `${nationName(by)}'s garrison holds ${t.name}.`
- `Peace between ${nationName(W.a)} and ${nationName(W.b)}. ${W.broken} sieges broken, ${W.lost} towns lost.`

**Why.** `nationName` gives *the Gatelands*, *the Mark* or *Aurenne*, so four of these open with a lowercase *the* (*the Mark. Their captain sits in my chair …*, *the Mark's camp outside Dunmore.*). A land does not lay siege or keep a garrison: canon §1 gives each island a power, *the Crown*, *the Captains' League*, *the Compact*, and the game already holds them as `NATIONS[nk].crown`. The peace says *1 towns lost* and *1 sieges broken*. And the lord answers the two questions a town is most itself in, the same words in a Markish garrison and an Aurennais port: a Markman with *I've nothing to give you but my thanks for asking*, an Aurennais without an honorific. (The war's declaration and *has fallen to …* read the land mid-sentence and are right as they are.)

**Replacement.**
- Beside `function nationName`, add: `function polityName(nk,cap){const s=NATIONS[nk]?NATIONS[nk].crown:String(nk);return cap?s.charAt(0).toUpperCase()+s.slice(1):s;} /* the power that acts in a war: the Crown, the League, the Compact */`
- In `laySiege`, `` `${nationName(by)} has laid siege to ${t.name}.` `` becomes `` `${polityName(by,true)} has laid siege to ${t.name}.` ``
- In `tickSieges`, `` `${nationName(by)}'s camp outside ${t.name}.` `` becomes `` `${polityName(by,true)}'s camp is on the road outside ${t.name}.` ``, and `` `${nationName(by)}'s garrison holds ${t.name}.` `` becomes `` `${polityName(by,true)}'s garrison holds ${t.name}.` ``
- In `endWarIf`, `` `… ${W.broken} sieges broken, ${W.lost} towns lost.` `` becomes `` `… ${W.broken} ${plural(W.broken,'siege')} broken, ${W.lost} ${plural(W.lost,'town')} lost.` ``
- In `lordTopics`, the two lines (236–237 today) become:
`` const _st=TS(site),_lp=nationOf(...cellOf(site.x,site.z)).people; ``
`` if(_st.flags.occupied!=null){const P=polityName(_st.occupier),Pc=polityName(_st.occupier,true);const L={gatelander:`${Pc}, for now. Their captain sits in my chair and their soldiers stand on my plaza. A town's not taken till it's kept, and they've not kept it yet. Clear the plaza and there's nothing in this town I'd not give you.`,markman:`${Pc}. Their captain's in my chair, their men are on the plaza. Kill the lot and the town's ours again. I'd do it myself if I had the arm.`,aurennais:`${Pc}, Master, under terms we were not asked to sign. Their captain keeps my chair and their men keep the plaza. Should the garrison cease, the town reverts to its proper holders, and its gratitude to you would be entered in the books.`};return [{label:'Who holds the town?',response:L[_lp]||L.gatelander}];} ``
`` if(_st.flags.besieged!=null){const Pc=polityName(_st.siegeBy,true);const L={gatelander:`${Pc}'s camp is on the road and the gate is shut. Twelve days, the granary says, and then hunger opens it for them. A camp's only canvas and the men in it. Break it and the town will owe you more than it can say.`,markman:`${Pc}'s camp. On the road, past the gate. Twelve days of bread, then we open or we starve. Break the camp.`,aurennais:`${Pc} has encamped on the road, Master. By the granary's accounts we can hold twelve days; after that the gate opens on hunger's terms rather than ours. Should the camp be broken, the town would count itself in your debt, and say so in writing.`};return [{label:'The siege?',response:L[_lp]||L.gatelander}];} ``
  `_lp` is the lord's own people, the province's (`lordFor` draws the lord from it), not the occupier's. *Twelve days* is the rule in `tickWarDay`. The draft below gives these two topics a job to take; until it is approved they answer as here.

---

## Run 14 — 11 Oct 2026

About 60 player-readable strings read: some 40 on main (the pause leaf, its keys and the settings sheet), 6 on auto/backlog (the map's seals), about 15 on auto/systems. Three findings: one new line on auto/systems, two owed lines this desk was asked for.

**main** (Sessions 676, 690–691). The pause leaf and the settings sheet are in the menu voice and good: *The world waits for you.*, *write this day in the register*, *go back to a day you kept*, *what you have not saved is lost*, *Leave without saving?*, *As they were*, *Adept is the game as it was.* No finding.

**auto/backlog** (Session 704). *Where your work is*, *Report to {giver}*, *Bring {item} to {giver}*, *Report to the guild*, *{place}, as you were told*: plain and right. No finding.

**auto/systems** (Sessions 692–722). Findings 23 and 24 are in the code as written. New and good: *The master of this place is dead. Its hoard is where you left it.*, *Something large is waiting further in.*, *A locked door* / *A good lock*, *slew Carrigowen — Marsh Hag* and *slew an Ogre* (`foeLogName`), the born-here who are eighteen or older, *Steel Sword* named for its tier. Finding 25 is the honest answer about the town, which lost its number in Session 698 and now says one thing twice. Finding 27 answers Session 719's ask for the doubled glade's card line, with the lair rumour canon §12 also owes.

**Drafted:** *Asked in Passing, the second run — six more errands* (`docs/quest_drafts.md`): a cart in the ditch, a child at a gate, a fish for a wedding, a rubbing to be read, a hedge two neighbours both ask you about, a prayer carried to a shrine. No decision needed.

### Finding 25 — auto/systems — *How are things here, honestly?* says *Getting by. We get by.*, and praises an occupied town

**Where.** `richTopics` in `87-world-quests.js` (grep `How are things here, honestly`).

**Text.** `${stateSaid(site)…}. ${prosperity(site)>=60?'Better than my father saw.':prosperity(site)>=35?'We get by.':'You can see for yourself.'}`

**Why.** Session 698 rightly took the number out, and the word is now said aloud: between 40 and 59 the answer is *Getting by. We get by.*, the same thing twice. The second sentence reads only prosperity, so an occupied or besieged town at 60 or more says *Occupied. Better than my father saw.* And it is one voice for four peoples, on the question a person answers most like themselves: a Gatelander does not answer *honestly?* with a bare word.

**Replacement.** The topic becomes:
`` t.push({cat:'place',label:'How are things here, honestly?',get response(){const st=TS(site),p=prosperity(site),pp=def.people||NAT.people;const k=st.flags.besieged!=null?'siege':st.flags.occupied!=null?'held':p>=60?'good':p>=35?'fair':'poor';const H={gatelander:{good:"Fat years, these. Better than my father saw. You don't say so aloud, mind, or the weather hears.",fair:"Neither fat nor lean. A middling year's a good one, if you've lived through the other kind.",poor:"You've eyes. An empty street says more than I'd like to.",siege:"Their camp's on the road and the gate's shut. A town under siege counts its loaves, not its blessings.",held:"Their flag's on the gate and their boots are on the square. We keep our heads down and our names to ourselves."},markman:{good:"Good. Better than my father saw. Don't spread it.",fair:"We get by. Could be worse. Has been.",poor:"Bad. You've eyes.",siege:"Siege. Their camp's on the road. We eat less and sharpen more.",held:"Their soldiers on our square. For now."},aurennais:{good:"Prosperous, Master, by any accounting. The books have not looked so well in my lifetime.",fair:"Solvent, Master, though not by much. The accounts balance, which is more than some towns can say.",poor:"In arrears, Master, and not only in coin. You can see it from the street.",siege:"Under siege, Master. A town that cannot trade cannot long pay what it owes.",held:"Under another's administration, Master. Their terms are not ours, and we were not asked to sign them."},oldblood:{good:"Full. The barns and the wells.",fair:"Enough. Not more.",poor:"Thin. As the year before a hunger.",siege:"Shut in. The camp is on the road.",held:"Held. Not by us."}};return (H[pp]||H.gatelander)[k];}}); ``
The lord's *How fares the town?* (`lordTopics`) is reached only when the town is neither held nor besieged, and *{town} is getting by.* reads well; it stays.

### Finding 26 — main and auto/systems — the barber has no tagline and cannot be asked the way to

**Where.** `TAGLINES.barber` in `82-world-structures.js` (grep `no tagline until the quest writer`), and `WAY_ASK` / `WAY_ORDER` in `83-world-generator.js` (grep `const WAY_ASK`). Owed to this desk since Session 512; the critic's s455 note (backlog I) is the empty reply it leaves to *What do you sell?*.

**Text.** `barber:[''],` — and no barber in `WAY_ASK`, so *Where can I find …* lists every shop in a town but the barber.

**Why.** A blank tagline is a blank answer in the keeper's mouth. The taglines are sign-words, in no people's voice, like the smith's *"If it bends, I did not make it."*

**Replacement.**
- `barber:[''], // S512 — no tagline until the quest writer gives the barber one` becomes `barber:['"Shorn, shaved, or dyed. Sit still."','"A sharp razor and a steady hand."','"Come in rough, go out kempt."'],`
- In `WAY_ASK`, after `misc:[…],` add `barber:['A barber?','barbers'],`
- In `WAY_ORDER`, `'misc','shipwright'` becomes `'misc','barber','shipwright'`.

### Finding 27 — auto/systems — the doubled glade has no line, and canon §12's lair rumour none either

**Where.** `mapEntries` in `83-world-generator.js` (grep `const SUB={glade:'Glade'`), and `liveRumours` in `87-world-quests.js` (grep `function liveRumours`). Session 719 asked this desk for the glade's card line; the critic's s482 notes found §12's *a rumour within two provinces* unbuilt.

**Text.** A glade's card reads *Glade* whether or not its herbs are doubled; no townsperson within two provinces mentions a lair, live or dead.

**Why.** Canon §12: *`lairs[id].dead` … stays dead; nearest glade doubles herbs; a rumour within two provinces.* The first two are built; nothing tells the player either the glade or the town has noticed. Rumours are one voice in `liveRumours` already, and these keep to it.

**Replacement.**
- In `mapEntries`, `sub:SUB[t.kind]||…` becomes `sub:t.kind==='glade'&&typeof gladeDoubled==='function'&&gladeDoubled(t)?'Glade · grown thick since the beast died':SUB[t.kind]||…` (the rest of the expression as it is). If the map's draw finds `gladeDoubled` dear, it may be cached by the game-day.
- In `liveRumours`, before `if(isNight())`, add:
`` {const L=worldState.lairs||{};for(let i=Math.max(0,ci-2);i<=Math.min(GRID-1,ci+2);i++)for(let j=Math.max(0,cj-2);j<=Math.min(GRID-1,cj+2);j++){const cc=getCell(i,j);if(!cc||!cc.sites)continue;for(const l of cc.sites){if(l.kind!=='lair')continue;const d=Math.hypot(l.x-site.x,l.z-site.z);if(L[l.id]==null){if(d<700)out.push(`Something lives up at ${l.name}. The sheep won't graze that way, and you can't make them.`);continue;}const g=cc.sites.find(t=>t.kind==='glade'&&typeof gladeDoubled==='function'&&gladeDoubled(t));out.push(g?`Somebody killed the thing at ${l.name}. The herbs have come up thick in ${g.name} since.`:`Somebody killed the thing at ${l.name}. The sheep go that way again.`);}}} ``
  (*within two provinces* is the five-by-five cells round the town; a live lair is spoken of only within 700, the reach at which it harms a town.)

## Run 13 — 10 Oct 2026

About 30 player-readable strings read on auto/systems, none on main or auto/backlog. Two findings: one new line in one voice for four peoples, and one old pool found while drafting.

**auto/systems** (Sessions 672–689). Findings 21 and 22 are in the code as written: the yard's note on a ship being raised, and Varek's three lines at the Ashfeld. New and good: *This is the cold hearth. Stand by it and cast a flame (F).* (unchanged, now only for a flame), the Standing page's *1 service* and *1 task*, *Handed back to the {guild}.* in the Journal, the label *I can't do it.*, and the challenge's five names (*Novice* to *Master*, menu voice). The death of a traveller outdoors now reads *the open country*, not the last gate entered: right. Finding 23 is the guild head's hand-back line, which Session 682 left to this desk by name.

**main** and **auto/backlog** add no string a player reads (the hulls, the inspector's ship entries, the cold hearth's ash and flames, test fixes).

**Drafted:** *Asked in Passing — six townsfolk's errands* (`docs/quest_drafts.md`), the first piece of Michael's 5 Oct note on *50–100 quests to stumble upon, that make you talk to people*. No decision needed. Finding 24 is old text met while drafting it: the townsfolk's worries name a king and a tithe in every nation.

### Finding 23 — auto/systems — the guild head hands a task back in one voice for four peoples

**Where.** `handBack` in `83-world-generator.js` (grep `Then it goes back on the board`), and its topic row in `guildDef` (grep `fn:()=>handBack(g)`). Session 682's comment: *The guild head's line in each people's voice is the quest writer's.*

**Text.** *Then it goes back on the board. Ask when you want another.*

**Why.** The head who greets you in their people's voice (`GUILD_GREET`, Finding 1) answers this in one plain voice. A Markman would not say *Ask when you want another* to someone who has just given up; an Aurennais would speak of the contract and say *Master*; a Gatelander would not let a thing go without a proverb over it; the Old Blood would say less. No line blames: Michael's A on #217 says no mark against your standing, so none of them scolds.

**Replacement.**
- The topic row's `fn:()=>handBack(g)` becomes `fn:()=>handBack(g,gp)` (`gp` is the head's people, already in scope in `guildDef`).
- `function handBack(g){` becomes `function handBack(g,gp){`.
- Its last line, `return 'Then it goes back on the board. Ask when you want another.';}`, becomes:
`` return ({gatelander:"Better a thing set down than a thing dropped. It goes back on the board, and there'll be another when you want one.",markman:"Aye. Back on the board. Come back when you want another.",aurennais:"Then the contract is void, Master, and nothing is owed on either side. It returns to the board; another can be drawn up when you wish.",oldblood:"Then it goes back. Someone else will carry it. Come when you want another."})[gp]||"Then it goes back on the board. Come back when you want another.";} ``

### Finding 24 — main and auto/systems — every townsperson's worry can be a king and a tithe

**Where.** `WORRIES` in `87-world-quests.js` (grep `took the king's coin`). The pool is one list for all three nations; `bioFor` picks from it for anyone.

**Text.** *my brother took the king's coin and never wrote* · *the tithe went up again and nobody says why*

**Why.** Canon §1: the Gatelands has a Crown, the Mark *no king and a scorn for the word*, Aurenne a Compact; *every "royal" string in the game means this crown and no other* (§10: *the crown* only of the Gatelands). A tithe is the Compact's (§1.3). In the Mark both lines are wrong, and in the Gatelands the second is. Each line keeps its worry and loses the nation: the brother who went soldiering and never wrote serves the Unanswered Letter (drafted this run), and any lord's dues can go up.

**Replacement.** In `WORRIES`, `"my brother took the king's coin and never wrote"` becomes `"my brother went for a soldier and never wrote"`, and `"the tithe went up again and nobody says why"` becomes `"the dues went up again and nobody says why"`. The other six stay.


## Run 12 — 9 Oct 2026

About 45 player-readable strings read on auto/systems and none on main or the other branches. Two findings: one new, and one old line found while drafting.

**auto/systems** (Sessions 640–667). Finding 20 is in the code as written, all three lines. The factor's board and the yard are now panels. Most of their text is the chat rows' lines moved, and those were read in runs 5 and 8. New: *You have no ship to fill.*, *Took aboard N × crate of iron for N gold.*, *The yard at {town}*, *Sold as a sloop; refitted as a caravel for N gold more.*, and the dial's *N kn bare, N under full sails*. All plain, all right. The Journal's *Told* (*told by Gráinne, Niamh*, *first met …*, *← All you were told*, *Nothing you were told matches.*) is in the menu voice and good. *1 task done.* is right. The shipwright's *Hulls. Sound ones. And rope, if you ask nicely.* is older than the baseline and stays. Finding 21 is the yard's note on a sunk ship.

**main**, **auto/backlog** and **auto/proto-ship-hulls** add no string a player reads (the stair's posts, the two hulls, the inspector's chrome).

**Drafted:** *The Root — the rooms beneath all the gates* (`docs/quest_drafts.md`), backlog A's last open story item. The draft needs one call, DECISION #214 (what guards the Root). Finding 22 is old text met while drafting it: the field scene that sends you to the Root argues against the canon's Varek.

### Finding 21 — auto/systems — the yard says *ask about raising her* after you have paid to raise her

**Where.** The yard panel, `yardPanelDraw` in `86-world-crime.js` (grep `Ask about raising her.`).

**Text.** *The ${name} lies on the bottom. Ask about raising her.*

**Why.** Once the raising is paid (`st.raise` set), `upgradeTopics` offers nothing, because the work is in hand. The note still sends you to ask, and there is nothing to ask. The note should say the work is under way, and when it will be done.

**Replacement.** The line becomes:
`` if(st&&st.sunk){const n=st.name||SHIP.name;if(st.raise){const d=Math.max(1,Math.ceil((st.raise.due-(worldState.gameTimeAbsMinutes||0))/1440)),y=(siteAnywhere(st.raise.site)||{}).name||'the quay';note=`The ${n} lies on the bottom. The yard at ${y} is raising her: ${d===1?'one day':d+' days'} yet.`;}else note=`The ${n} lies on the bottom. Ask about raising her.`;} ``
(the `else if(!st&&cls!=='sloop')` branch after it is unchanged).

### Finding 22 — main and auto/systems — at the Ashfeld, Varek argues for closing the window, which is the canon's *stop him*

**Where.** `tickAshfeld`, `88-world-ticks.js` (grep `They were never a loom`): the first topic's response, and the `stop` and `help` rows. Older than the baseline; run 6 noted it and did not find it. It is a finding now because the Root's draft follows the canon, so the field and the Root would argue opposite things one scene apart.

**Text.**
- *Then what are you doing to the sigils?* → *Writing over them. Every one I can reach. Not to take — to *close*. They were never a loom. They're a window, and the ones who built them opened it, and something has been reading us through it since. I've spent two hundred years pulling the shutters. You've spent a season undoing it, gate by gate, for coin.*
- *Stop. Leave the gates.* → *You'd have me stop, and let it read. Then go and see what it is. …*
- *I'll help you close them.* → *… Meet me there and we'll shut the last window with our hands.*

**Why.** Canon §3.1: his heresy is *"they built a cage and called it a loom"*, and it is about the Clearing; *he believes unbinding will let the dead stay*. §11: *help him* means *unbind*, and the code's `help` choice leads to the Root's *Break it*. As written, he wants the opposite of what he wants, and helping him reads as sealing. His voice stays his own (Part I: he asks questions; he is tired, not angry), and so does the shape of each line. *Two hundred years* becomes the canon's *two hundred and fifty*.

**Replacement** (each line whole; the `fn`s are unchanged):
- The first topic's `response`: `"Unwriting them. Every one I can reach. They built a cage and called it a loom, and the dead pay for its keeping. Take it apart, and the dead can stay. I've spent two hundred and fifty years at it, stone by stone. You've spent a season keeping it running, gate by gate, for coin. Did anyone ever tell you what it runs on?"`
- The `stop` row's return: `"You'd have me leave it running. Then go and see what it runs on. The place beneath all the gates is on the far side of Aurenne, under the water. The Root. I'll be there before you, because I always am. Decide there."`
- The `help` row's `label`: `"I'll help you unbind it."`; its return: `"Then there is one gate left that matters, and it isn't a gate. The Root, under the water off Aurenne's far shore. Everything runs back to it. Meet me there, and we'll take the last stone out with our hands."`
- The `third` row is canon as written and stays.

---

## Run 11 — 8 Oct 2026

No new strings on main (the wolves are shape only). About 20 on auto/systems, Sessions 621–639; one finding, three lines older than the baseline that Session 638's boarding nets made untrue. The systems builder named them in the channel on 7 Oct.

**auto/systems.** Finding 19 is in the code as written (*Born here, and here these N years.*). The new lines are good: *The ${ship} goes down. Any shipwright can raise her.*, *sank with N crates in her hold*, *You climb aboard. E again for the wheel.*, *Refit her as a cutter (the yard pays N gold)*, *Better sails, tier N*, and *Press 'E' to rest* on a fort's cot. The shipwrights' refit lines in four peoples are unchanged; cut at the first full stop for a hull no longer than hers, each still stands as a sentence in its register (*She is a caravel now, Master.*, *A cutter now.*).

**Drafted:** *The Makers' Things, the second run* (`docs/quest_drafts.md`): the Drowned Bell, the Noon Ring, the Waylamp and the Shuttle, with the Compact's claim and the Church's.

### Finding 20 — auto/systems — three lines still say *E beside her to board*

**Where.** The shipwright's sale, `buyShip` in `85-world-sea.js` (grep `press E beside her`), and Corwin's sea line, `tutSeaStage` in `88-world-ticks.js`: the `ship` stage and the `board` stage.

**Why.** Since Session 638 you board by the net with your eye on it, or by swimming against it, and the black sails' nets work the same way. A player told to stand *beside her* stands beside her and nothing happens. Corwin is a Gatelander, but these are a tutor's instructions, and his old lines are plain on purpose; the mending keeps his voice and his order of things.

**Text, and replacement** (each line whole; keep the file's `\u2019` escapes in the first):

1. *Walk out, press E beside her to board, E again for the wheel.* (the end of the sale line) →
   `` Walk to the end of the quay, look at the net down her side and press E to climb aboard; E again for the wheel. ``
2. `ship` stage: *…they owe me for a winter's timber. E beside her to board, E at the wheel. W and S for the sails, A and D to steer."* →
   `` Corwin: "Now buy a hull. Any shipwright. Show them my note — a quarter off; they owe me for a winter's timber. There's a net down each side of her: put your eye on it and press E, and up you go. E again at the wheel. W and S for the sails, A and D to steer." ``
3. `board` stage: *Don't run — come alongside, E to board, and clear her deck.* →
   `` Corwin: "Out on the water you'll meet black sails. They shoot first. Don't run — come alongside, put your eye on her net and press E, and clear her deck once you're over the rail. The captain's chest is yours after." ``

---

## Run 10 — 7 Oct 2026

About 35 new strings on main and 60 on auto/systems; one finding, on a line older than the baseline that auto/systems touched this week.

**main** (`598e95e..9ecc10d`). Finding 17 is in the code as written (*Not enough gold: the visit is ${fee}.*, *Not enough gold.*). The barber's *Leave as you came* and *You rise from the chair as you sat down.* are good. The rest is the inspector's chrome (*Plants, trees, rocks*, *Your body in robes*) and the armour kit's names (*Bracers*, *Leggings*, *Soft Boots*, *Under-robe*, *Worn Breeches*, *Tattered Tunic*), which are plain and right.

**auto/systems** (Sessions 591–618). Finding 18 is in the code as written: the pious temper keeps *The Weaver keeps this door.* and *Go with the Weaver.* The new house names (*Old ${nm}'s House*, *${nm} the Cooper's House at the north end*), the quest markers on the map (*Where you were told*, *On your compass*), *An arrow!*, the trades' articles (*an armourer*, *an Adept*) and *It's done.* shown only when something is done (Michael's note of 5 Oct, second sentence) are all good. The strongbox's keepsakes (*A lock of hair in paper*, *A child’s top*) are the best item names in the build. Finding 19 is old text in a line Session 597 changed.

**Drafted:** *The Makers' Things* (`docs/quest_drafts.md`), the first of the two runs Michael's B on #175 gives the quest writer.

### Finding 19 — main and auto/systems — every townsperson born in their town says *man and boy*

**Where.** `richTopics`, the *Who are you?* answer, `87-world-quests.js` (grep `man and boy`).

**Text.** *Born here. ${bio.years} years, man and boy.*

**Why.** Every woman in a town she was born in says *man and boy* of herself (a townsperson's sex is the name's, `female` in `makeDef`). The line needs neither sex nor people to say what it says, so it is mended once for all four peoples.

**Replacement.** `` `Born here, and here these ${bio.years} years.` ``

---

## Run 9 — 6 Oct 2026

About 110 new strings on main, 10 on auto/systems and 30 on auto/backlog; two findings, one new and one old. Since the world files have not moved since `178e96f`, this run went back to line diffs.

**main** (`178e96f..598e95e`). Findings 14, 15 and 16 are in the code as written: the Prior's tail by faction, the six claims by where the ship is, *The Compact mended the … and refitted her as a …*. The four feasts' greetings, the innkeeper's free meal and the guard's feast-day half-fine are the *Year's Names* draft word for word, and the French day names are the Church's. The dated work (*the date has passed. The work is taken back.*; *Pay is 40 gold; 50 if it is done by …*), the rest slip (*How long will you sleep?*, *Waiting restores nothing; a bed does.*, *You are ready to advance, but only sleep takes the level.*) and the journal's chrome are in the plain menu voice. The guild commissions only changed their ids. The cloak virtues (*barter +2% at Aurenne’s counters*) are item text and fine. Finding 18 is old text, found while drafting *First Words*.

**auto/systems** (Sessions 564–567). The Mages' Guild head's *Browse your wares.* and the light and robe armour names add nothing to judge.

**auto/backlog** (Sessions 568–573) and the three prototypes. The barber's panel brings Finding 17. *Press 'E' to sit in the barber’s chair*, *You rise from the chair, changed.* and *${fee} gold for the visit, whatever is changed; nothing, if nothing is.* are good.

Michael's note of 5 Oct on greetings (*"You're a markmen? those people kill bears at 10!"*) is a change of rule, not a line, so it is drafted, not found: *First Words*, `docs/quest_drafts.md`.

### Finding 17 — auto/backlog — the barber's panel speaks like the inquisitor

**Where.** The barber's chair, `92-creator.js` (grep `` You have not the ${fee} gold. ``).

**Text.** *You have not the 12 gold.* and *You have not the fee.*

**Why.** The panel is menu chrome, which says *Not enough gold* everywhere else. *You have not the sum, Master.* is the Church's inquisitor in `86-world-crime.js`, an Aurennais voice; in the chrome it reads as a slip.

**Replacement.** `` `Not enough gold: the visit is ${fee}.` `` and `'Not enough gold.'`

### Finding 18 — main — the pious temper prays to a Light the canon does not have

**Where.** `TEMPERS.pious`, `87-world-quests.js` (grep `The Light keeps this door.`). Any generated townsperson of any people can draw the temper.

**Text.** greet *The Light keeps this door.*; bye *Walk in light.*

**Why.** The gods are the Makers (§4.1) and the Church is the Church of the Weaver. There is no Light in the canon. It has been in the game since before the split and no run caught it.

**Replacement.** In `greet`, `"The Light keeps this door."` becomes `"The Weaver keeps this door."`. In `bye`, `"Walk in light."` becomes `"Go with the Weaver."`. The other four lines stay.

---

## Run 8 — 5 Oct 2026

About 140 new strings on main and 60 on auto/systems, three findings, all on main and all in the Compact's claim. Since Session 484 split the world file into nine, a line diff shows every world string as new; this run compared the sets of string literals at `551e9ec`, `0fbebd9` (run 7's systems head) and each branch head instead, and read what was new.

**main** (`551e9ec..178e96f`) carries Sessions 461–484 from auto/systems and the look sessions to 483. Findings 10–13 are in the code as written: Rowe found on the land greets you *Aye. Thought it'd be you.*; the Prior's after and claim lines are Aurennais; the doubled names are gone. The co-op door's menu text was read in run 7. New: the Compact's refit (Session 467, Michael's B on #128), which brings Findings 14–16. The mesh inspector (Sessions 492–494) is a developer's tool opened from the console; its labels are not read.

**auto/systems** (Sessions 485–503). *Too spent to break the guard.* is plain combat chrome. The dated work lines (*the date has passed. The work is taken back.*, *Pay is 40 gold; 50 if it is done by …*) are the game's plain terms and break no register. The Journal's chrome (*Nothing falls due.*, *Nobody has told you anything worth keeping yet.*, *Write a line of your own*) is in the menu voice. The shrine's *It is the Sea’s day. You are restored, and carry the Road two days.* reads right, and will read *It is Seaday.* with the names drafted this run (*The Year's Names*, `docs/quest_drafts.md`; the era is DECISION #146). The day and month placeholders in `CAL` are the subject of that draft, not findings.

**auto/backlog** (S505) adds no string.

### Finding 14 — main — the Prior is promised the house and the ship twice at the rank-up

**Where.** The faction's *Serve* turn-in, `87-world-quests.js` (grep `` There's ${F.house} in it, when you want it. ``).

**Text.** On the rank to Prior after *The Black Sail*: *The Compact names you Prior. The strait is quieter, and the Compact is in your debt, Prior, which it does not admit to many. A house and a ship are entered in your name; claim them when you please. Factor Rowe has gone north to the League, I am told. Their ledgers are shorter. There's a house and a ship in it, when you want it.* (The systems builder noted it in #old-gates, 4 Oct.)

**Why.** Finding 12's after already hands over the claim, and the tail says it again in a Markman's plain words (*There's … in it*) from an Aurennais mouth. The Crown's tail is a Gatelander lord's and wants his turn of phrase; the League's is a Markman's and is right as it stands.

**Replacement.** The tail, by faction, when `st.rank===3`:
- `compact`: nothing when `_aft` is not empty; otherwise `" A house and a ship are entered in your name, Prior; claim them when you please."`
- `crown`: `" There's a keep goes with it. A roof's only a roof till someone sleeps under it, so come and claim it when you will."`
- `league`: unchanged, `" There's a garrison in it, when you want it."`

### Finding 15 — main — the claim says *the ship at the quay* when the ship is elsewhere, on the bottom, or the one you had

**Where.** The rank-3 claim, `87-world-quests.js` (grep `` Entered in your name, Prior: the house, and the ship at the quay. ``), and what `grantShip` returns (`85-world-sea.js`).

**Text.** *Entered in your name, Prior: the house, and the ship at the quay.* — said in every case.

**Why.** Since Session 457 a Prior with no ship gets a sloop at the nearest Compact quay (Beaurouge, when the seat is inland Fortargent), and since Session 467 a Prior with a ship gets her refitted where she lies, or raised by the shipwright nearest her wreck. The line is true only when the seat is itself the port. The systems builder raised it on 4 Oct.

**Replacement.** `compactRefit` returns `{cls, up:!!next}` instead of `{cls}`, and the claim keeps `grantShip`'s result `g` and answers from it (`siteAnywhere` gives the shipwright's town):
- a new ship, at the seat (`g.id===site.id`): `"Entered in your name, Prior: the house, and the ship at the quay."`
- a new ship, at another port (`g.id` set and not the seat's): `` `Entered in your name, Prior: the house here, and the ship at the quay at ${g.name}.` ``
- refitted afloat, a class up: `` `Entered in your name, Prior: the house. You keep a ship already, so the Compact has seen to her where she lies: mended, and refitted as a ${g.cls}, at its own charge.` ``
- refitted afloat, already a galleon: `"Entered in your name, Prior: the house. You keep a ship already, so the Compact has seen to her where she lies: mended, at its own charge. There is no larger hull to enter."`
- sunk, being raised (`g.due!=null`): `` `Entered in your name, Prior: the house. Your ship lies on the bottom; the shipwright at ${(siteAnywhere(g.site)||{}).name||'the nearest quay'} has the Compact's order to raise her, a class better, and three days to do it.` ``
- no port found (`g` is null): `"Entered in your name, Prior: the house. The ship is entered also; the Compact will name her berth when it has one."`

### Finding 16 — main — the refit's log line puts *mended* last

**Where.** `compactRefit`, `85-world-sea.js` (grep `` refitted the ${nm} as a ${next}, mended. ``).

**Text.** *The Compact refitted the Kestrel as a cog, mended.*

**Why.** Narration, so no register to keep, but the trailing *mended* reads as a slip.

**Replacement.** `` `The Compact mended the ${nm} and refitted her as a ${next}.` `` The other three refit lines stand.

---

## Run 7 — 4 Oct 2026

About 60 player-readable strings read, and four findings, all on auto/systems. Each was raised by the systems builder in #old-gates (Sessions 445, 458 and 460) and checked here against the code.

**main** (`206b697..551e9ec`) is the merge of the rivers (Sessions 430–433) and the look sessions 414–435, both read in run 6, plus Session 453 (tests only) and the build tag. Finding 9's peaks and lakes are as run 6 left them on main; the fix is on auto/systems and arrives with its merge.

**auto/systems** (Sessions 442–460). Findings 7, 8 and 9 are in the code word for word: `INN_ROOM_LINES` carries the four voices as written, the coaching inn passes its nation's people, the French long names read as French, and the peaks and lakes take their people's word (*Sliabh*/*Cnoc*, *Mont*/*Pic*, *Fell*/*Tor*, *Loch*/*Lac*/*Mere*, and *La* for Aurenne's rivers). The new lines read well: the log's *The Compact deeded you a ship at* PORT is plain narration, and Rowe found in her own words (Session 457) takes the generic *Home? Yes. Yes, all right.* off her. Sessions 451 (the Torch at the counter) and 455–460 add no other new string, but walking Rowe's three lines brought older lines into view: Findings 10–12. Finding 13 is the doubled names the builder found in forts and gates after Finding 8.

**auto/fable-co-op-door** (the two saves, character and world; Michael's A on #119) adds menu and toast text: *No world was saved with this character — the world starts fresh.*, the export and import toasts, and the buttons *⤒ Export* and *⤱ World* with their tooltips. All of it is out-of-world chrome in the game's plain menu voice, and none of it breaks a register.

### Finding 10 — auto/systems — Rowe, found on the land, speaks as a stranger to the place

**Where.** The `find` spawn in the world tick (grep `if(q.kind==='find'&&!q.data.spawned`). Rowe is built by `makeDef(site,…,'Villager',…)` from the seat's site, then made a Markman.

**Text.** Her greeting comes from the Villager pool (*Fine day for it.*, *You're not from here. That's all right.*, *Keep to the road after dark.*, *Haven't seen a traveller in a week.*). Her topics are the townsperson's: *What is this place?* answered with the seat's blurb, though she sits on open ground three days out; *Where do the roads go?*; *Anything dangerous nearby?*; and *Any news?* from the seat's region's rumours. Her role shows as *Villager*.

**Why.** She is the rival of three faction lines, a Markman (§2: short sentences, *aye*), and one rank above the player. A Villager's stock line, and a description of a town she is not standing in, make her a stranger in her own scene.

**Replacement.** When `q.rival` is set:
- `role` is her rank: `Warden` (crown), `Reeve` (league), `Factor` (compact).
- `greeting` is `["Aye. Thought it'd be you. Sit, if you're stopping — I'm not getting up yet."]`
- Her topics are only `q.data.topics` (*The seat sent me for you.*, unchanged) and *Farewell.*. No place, roads, dangers, news or folders.

### Finding 11 — auto/systems — the three *Where is Rowe?* briefs say it twice, and the Compact's sends you to the wrong place

**Where.** `FLINES` (grep `title:'Where Is`) and `factionQuestFor`, which appends the town quest's own words to an authored brief (grep `const mech=q.desc.replace`).

**Text.** The journal reads, for each faction:
- Crown: *Rowe rode out three days ago on Crown business and hasn't sent word. That isn't like her. Rowe went out north three days ago and hasn't come back. Find her — there's a camp out that way — and bring her back.*
- League: *Rowe went up the hill road alone. Reeves don't go alone. Find her. Rowe went out north three days ago and hasn't come back. Find her — there's a camp out that way — and bring her back.*
- Compact: *Rowe went to a gate the Church had sealed. She should not have. Find her — and don't touch the seal. Rowe went out north …*

**Why.** Each brief says *three days* or *Find her* twice. The Compact's sends you to a sealed gate and tells you not to touch its seal, but she sits by a camp on open ground and there is no seal to touch. The Compact's lord is Aurennais and gives the order with no honorific or qualifier.

**Replacement.** For a rival `find`, the description is the brief alone, with `{dir}` the compass word from the seat to her spot (`compassWord(q.data.x-site.x,q.data.z-site.z)`). Do not append the town quest's words:
- crown: `"Rowe rode out {dir} three days ago on Crown business and hasn't sent word, and a Warden who sends no word is a letter you'd rather not open. There's a camp out that way. Bring her back to us."`
- league: `"Rowe took the hill road {dir}, alone. Reeves don't go alone. There's a camp out that way. Bring her back."`
- compact: `"Factor Rowe went {dir} to look at a gate the Church had sealed, without the Compact's leave, and has not reported since. The seal is whole, I am told, and she is not at it. There is a camp in that country. Kindly bring her back to her ledgers."`

### Finding 12 — auto/systems — the Prior is given the house and the ship twice, and Rowe is called *cold-eyes*

**Where.** The Black Sail's `after` in `FLINES.compact` (grep `The strait's quieter`), and the rank-3 claim (grep `` `Claim ${F.house}.` ``).

**Text.** After *The Black Sail*: *The strait's quieter. Prior — and the house and the ship are yours. Rowe's gone north with the League, they say. Cold-eyes always find their own.* Then the topic *Claim a house and a ship.* answers *It's yours. The ship is at the quay under your name.*

**Why.** The turn-in hands over the house and ship, and the next topic hands them over again. *Cold-eyes* is the word for the Old Blood (§2), and Rowe is a Markman. Run 3 noted this, and the *Yard* draft owed it. The speaker is Aurennais, so the lines want an honorific and a qualifier, and *they say* is a Gatelander's hedge, not a Factor's.

**Replacement.**
- after: `"The strait is quieter, and the Compact is in your debt, Prior, which it does not admit to many. A house and a ship are entered in your name; claim them when you please. Factor Rowe has gone north to the League, I am told. Their ledgers are shorter."`
- the claim's response, for `compact` only: `"Entered in your name, Prior: the house, and the ship at the quay."` The Crown's and the League's stay *It's yours.*

### Finding 13 — auto/systems — forts, peaks, lakes and gates still double a word

**Where.** `genName` in the world module (grep `function genName`), which names forts (`… Hold/Keep/Watch/Gate/Tower`), peaks and lakes. `uniqueSiteNames` already renames a doubled *place*, but nothing renames these. And `dungeonName` in `20-quests.js`, which names the generated gates, including the Act II etched gates.

**Text.** *Montmont Tower*, *Clairclair Keep*, *Ardard Watch*, *Mont Montmont*; and *The Lost Chasm of the Lost*, *The Deep Depths of the Deep*, *The Whispering Manse of Whispers*, *The Ruined Ruin of Ash*.

**Why.** It is Finding 8's fault in the names Finding 8 did not reach. A name that says its word twice reads as a stammer in every people's register.

**Replacement.** Both changes draw nothing new from the RNG, so only names that doubled change: 552 of 30,000 gate names (seeds 0–4,999, six themes), for example *The Lost Chasm of Silence*, *The Deep Abyss of Ash*, *The Ruined Remnant of Ash*. A save keeps its ids, and an etched gate already in `worldState.story.gates` keeps its old name.

```js
function genName(r,reg){const s=SYL[reg]||SYL.irish;const a=s[0][Math.floor(r()*s[0].length)];let k=Math.floor(r()*s[1].length);if(a.replace('-','').toLowerCase()===s[1][k])k=(k+1)%s[1].length;const b=s[1][k];return a.endsWith('-')?a+b.charAt(0).toUpperCase()+b.slice(1):a+b;}
```

In `dungeonName`, replace the last four lines with:

```js
  const pre=pick(PREFIXES[theme]||PREFIXES.ruins,1);
  const NL=NOUNS[theme]||NOUNS.ruins,lc=w=>{w=w.toLowerCase();return w==='depths'?'deep':w;},same=(a,b)=>{a=lc(a);b=lc(b);const n=Math.min(4,a.length,b.length);return a.slice(0,n)===b.slice(0,n);};
  let ni=h(seed*37+2)%NL.length;if(same(NL[ni],pre))ni=(ni+1)%NL.length;const noun=NL[ni];
  const said=[pre,...noun.split(' ')];let si=h(seed*37+3)%SUFFIXES.length;
  while(SUFFIXES[si].split(' ').filter(w=>w!=='of'&&w!=='the').some(w=>said.some(x=>same(x,w))))si=(si+1)%SUFFIXES.length;
  return `The ${pre} ${noun} ${SUFFIXES[si]}`;
```

**Noted, not findings** (canon against canon; for the author):
- *How many died at Ashenmoor.* Varek's verbatim line (`quest_writing.md`, his strongest line) says *Forty-three people died in Ashenmoor when the binding broke.* Edna's board in the legacy village (grep `FORTY-ONE souls at dawn`) counts forty-one at dawn and fourteen at dusk, and names eleven dead and two travellers *whose names we did not record*; the others fled east. The two can stand together only if the dead include the fled who died on the road. The draft *The Last Entry* (below, in `quest_drafts.md`) gives Ashenmoor's names without a number, so it takes neither side.

---

## Run 6 — 3 Oct 2026

About 75 player-readable strings read. Three findings: one on main (older lines that Session 424 touched), one on auto/systems, one on auto/fable-rivers.

**main** (`6edf854..206b697`) is the systems merge of Sessions 404–429. Findings 5 and 6 are in the build word for word: the shipwright speaks in his harbour's people's voice, and *Eadwulf* and *Wigmund* stand in the Mark's bank where *Aldhelm* and *Ealdred* were. The new narration reads well: the fall (*You roll with the fall. N damage.*, *A hard landing. N damage.*), the master's slam (*You roll through the blow.*, *The ground cracks where you stood.*), the ram (*You ram her*, *The black sail rams you*, *The hulls strike. Hull −N.*), the inn's doors (*Another guest's room.*, *An empty room, not the one you took. Yours is the second door on the right.*), and the dialogue hint, *1–9, 0 to choose*. Session 424 changed how the innkeeper names your room, and that brings the innkeeper's room lines into the window. They are Finding 7.

**auto/systems** (Sessions 430–441) adds one rule a player reads: Session 432 gives every place its own name (Michael's A on #110), and when a culture's bank runs out it builds longer names. The Irish and Anglo long forms read as real names (*Ballynamore*, *Oxenford*). The French ones do not. That is Finding 8. Corwin following you along the coast, the guards standing down and the sacked towns change no line.

**auto/backlog** (Sessions 414–435: the jab's guard, the ragdolls) adds no string a player reads.

**auto/fable-rivers** (Sessions 430–433) names the ranges, the rivers and the lakes. The rivers are named by nation and read well: *An Dubh*, *An Bhán* and *An Ghlas* follow *An Dearg*, with the lenition right for a feminine river, and the Mark's *Blackwater* and *Wulfwater* are good Anglo. The peaks and lakes take their word at random or out of order. That is Finding 9.

**Noted, not findings** (older than the baseline; for the producer and the author):
- *Gatelands places with names from no people.* The critic heard *Biafaira*, *Fiandbaios* and *Dotriair* among the Gatelands ports (2 Oct). They come from the five generated cultures (`makeCulture`, grep `CUL_ONSETS`). `cultureOfCell` gives each province the culture of its nearest culture capital, whatever the island, so a Gatelands province can be named, styled and peopled in rumours from syllables no people speaks, or in French or Anglo. Canon §1.5 says the opposite: *inland provinces are homogeneous: one people, one house style, one dialect, one set of names*, and §2 fixes each people's register. The people in those provinces already take the nation's people (`nationOf(ci,cj).people`), so the person and the place disagree. The plain fix is one line, `cultureOfCell` returning the nation's register (`irish`, `anglo`, `french`) with blends only at ports. But it renames places in every save and changes house styles, as #110 did, so it is Michael's call and not a finding. I have not opened a decision. The producer may want to put it to him beside #110's follow-up.
- `genName`'s French short names, older than Session 432, print *Saint-rouge* and *Saint-ferrand* with a small letter after the hyphen. Finding 8 corrects that as well, since the two must agree.

### Finding 7 — main — the innkeeper lets the rooms in one voice

**Where.** `innTopics(house)` in the world module (grep `a bed, a bolt on the door`). Session 424 changed `innRoomName`, so these lines are in this window. The text itself is older (v80 S141, noted in run 2). The coaching inn uses the same function (grep `_extra:innTopics(house)`), so its Aurennais keeper greets *Be welcome, Master* from Finding 4 and then lets the room with *Suit yourself. The fire's free.* One person, two voices.

**Text.**
- `'Your room’s made up already. Upstairs.'` / `` `${Room} — made up already. The key’s in the door.` ``
- `'The house is empty tonight.'` / `'One other guest in tonight.'` / `` `${taken} guests in tonight.` ``
- `` `${others} A room is ${price} gold — ${room}, a bed, a bolt on the door, and breakfast if you’re up for it. Shall I make it up?` ``
- `'Every room’s taken tonight, and I’ll not put two strangers in one. The fire’s free.'`
- `` `That’s ${price} gold, and you’ve ${gold}. Come back with it.` ``
- `` `${price} gold, thank you. ${Room}, up the stairs — yours till this time tomorrow. The other doors aren’t mine to open.` ``
- *Not tonight.* → `'Suit yourself. The fire’s free.'`

**Why.** The innkeeper has a people (`def.people`, from `makeDef`), and the coaching inn's keeper has `nationOf(ci,cj).people`. The lines are good Markish and wrong in a Gatelands or Compact house. It is the same fault as Findings 1–5, with the same fix.

**Replacement.** `innTopics(house, people)`. The town inn passes `def.people` (grep `def._extra.unshift(...innTopics(house))`), and the coaching inn passes `nationOf(ci,cj).people`. Where there is no row, use `markman`, which is today's text unchanged. `R` is the room's name with its first letter capitalised, as the code makes it now, and `r` is the room's name as it is. The player's own labels (*A bed for the night?*, *Yes. N gold.*, *Not tonight.*) and the log line stay.

```js
const INN_ROOM_LINES={
  gatelander:{
    made:'Your room’s made up already, and the bed’s getting no warmer for the waiting. Upstairs.',
    madeNamed:R=>`${R}, made up already. The key’s in the door, where a key does the most good.`,
    empty:'The house is empty tonight, and an empty house is a cold one, so you’re doubly welcome.',
    one:'There’s one other guest in tonight.',
    many:n=>`There’s ${n} guests in tonight.`,
    offer:(o,p,r)=>`${o} A room is ${p} gold — ${r}, a bed, a bolt on the door, and breakfast if you’re up for it. Will I make it up for you?`,
    full:'Every room’s taken tonight, and two strangers in the one room never made a friend of either. The fire’s free, and the chair by it.',
    poor:(p,g)=>`That’s ${p} gold, and you’ve ${g}. A purse is like a well: you’ll not draw from it what isn’t in it. Come back when it’s filled.`,
    paid:(p,R)=>`${p} gold, and thank you. ${R}, up the stairs, and yours till this time tomorrow. The other doors aren’t mine to open, nor yours either.`,
    not:'The road’s long and the night’s longer. The fire’s free, if you change your mind.'},
  markman:{
    made:'Your room’s made up already. Upstairs.',
    madeNamed:R=>`${R} — made up already. The key’s in the door.`,
    empty:'The house is empty tonight.',
    one:'One other guest in tonight.',
    many:n=>`${n} guests in tonight.`,
    offer:(o,p,r)=>`${o} A room is ${p} gold — ${r}, a bed, a bolt on the door, and breakfast if you’re up for it. Shall I make it up?`,
    full:'Every room’s taken tonight, and I’ll not put two strangers in one. The fire’s free.',
    poor:(p,g)=>`That’s ${p} gold, and you’ve ${g}. Come back with it.`,
    paid:(p,R)=>`${p} gold, thank you. ${R}, up the stairs — yours till this time tomorrow. The other doors aren’t mine to open.`,
    not:'Suit yourself. The fire’s free.'},
  aurennais:{
    made:'Your room is made up, Master, as agreed. Upstairs.',
    madeNamed:R=>`${R}, Master, made up as agreed. The key is in the door.`,
    empty:'The house has no other guests tonight, Master.',
    one:'One other guest is entered tonight, Master.',
    many:n=>`${n} guests are entered tonight, Master.`,
    offer:(o,p,r)=>`${o} A room is ${p} gold: ${r}, a bed, a bolt on the door, and breakfast at the posted hour. Shall I enter you for it?`,
    full:'Every room is let tonight, Master, and the house does not lodge two strangers in one room. The fire is free of charge.',
    poor:(p,g)=>`The room is ${p} gold, Master, and you have ${g}. The house does not extend credit.`,
    paid:(p,R)=>`${p} gold, received with thanks. ${R}, up the stairs, until this hour tomorrow. The other doors are let to others, and are not mine to open.`,
    not:'As you wish, Master. The fire is free of charge.'},
  oldblood:{
    made:'Your room is ready. Upstairs.',
    madeNamed:R=>`${R}. Ready. The key is in the door.`,
    empty:'No one else tonight.',
    one:'One other tonight.',
    many:n=>`${n} others tonight.`,
    offer:(o,p,r)=>`${o} ${p} gold. ${r[0].toUpperCase()+r.slice(1)}, a bed, a bolt, bread in the morning. Shall I make it ready?`,
    full:'Every room is taken. I do not put strangers together. The fire is free.',
    poor:(p,g)=>`${p} gold. You have ${g}.`,
    paid:(p,R)=>`${p} gold. ${R}, up the stairs, until this hour tomorrow. The other doors are not mine to open.`,
    not:'The fire is free.'}};
// const L=INN_ROOM_LINES[people]||INN_ROOM_LINES.markman;
// mine==null ? L.made : L.madeNamed(R); others = taken===0 ? L.empty : taken===1 ? L.one : L.many(taken);
// response L.offer(others,price,r); full L.full; poor L.poor(price,gold); paid L.paid(price,R); Not tonight L.not.
```

### Finding 8 — auto/systems — the French long names are not French

**Where.** `nameBanks(reg)` in the world module (grep `'-le-'+cap(b2)`), Session 432. The short-name half of the same fix is `genName` (grep `function genName`), which is older.

**Text.** The long French form is `a+b+'-le-'+cap(b2)`, from `SYL.french`. It gives names like *Saint-ferrand-le-Rouge*, *Montmont-le-Brun*, *Clairclair-le-Vert*, *Beauneuf-le-Argent* and *Valclair-le-Ancy*. The short list it starts from includes *Montmont*, *Clairclair* and *Saint-rouge*, and `genName` draws the same short names for every French place.

**Why.** A French place name puts a whole word after *le*. *-ancy* is an ending, not a word, so *le Ancy* means nothing. *Argent* takes *l'*, not *le*. Two halves that are the same word (*Montmont*, *Clairclair*, and in the Irish bank *Ardard*) read as a stammer. After *Saint-* the name takes a capital. The Aurennais are the people of *ledgers, learning, paper over oaths* (§1.3). Their place names are the ones most likely to be spelled right on a map.

**Replacement.**
- In `genName`, a first half that ends in a hyphen takes a capital after it. This changes no draw:
  ```js
  function genName(r,reg){const s=SYL[reg]||SYL.irish;const a=s[0][Math.floor(r()*s[0].length)],b=s[1][Math.floor(r()*s[1].length)];return a.endsWith('-')?a+b.charAt(0).toUpperCase()+b.slice(1):a+b;}
  ```
- In `nameBanks`, the short names are built the same way and skip a doubled pair. The French long form takes a short name and one of six real qualifiers:
  ```js
  function nameBanks(reg){const s=SYL[reg]||SYL.irish,A=s[0],B=s[1],short=[],long=[];
    const cap=w=>w.charAt(0).toUpperCase()+w.slice(1);
    A.forEach(a=>B.forEach(b=>{if(a.toLowerCase()===b)return;short.push(a.endsWith('-')?a+cap(b):a+b);}));
    if(reg==='irish')A.forEach(a=>B.forEach(b=>long.push(a+'na'+b)));
    else if(reg==='french')short.forEach(n=>['-sur-Mer','-le-Vieux','-la-Forêt','-en-Val','-les-Prés','-sous-Bois'].forEach(q=>long.push(n+q)));
    else if(reg==='anglo')A.forEach(a=>B.forEach(b=>long.push(a+'en'+b)));
    else A.forEach(a=>A.forEach(a2=>{if(a2!==a)B.forEach(b=>long.push(a+a2.toLowerCase()+b));}));
    return [short,long];}
  ```
- In `uniqueSiteNames`, a drawn name whose two halves are the same word counts as lost, so it is renamed from the bank: `for(const t of list){if(taken.has(t.name)||/^(.+)\1$/i.test(t.name))lost.push(t);else taken.add(t.name);}`.

### Finding 9 — auto/fable-rivers — the peaks and lakes take their word from the wrong tongue

**Where.** The peaks (grep `['Sliabh','Mont','Ben','Cnoc']`), the lakes (grep `['Loch','Lac','Mere']`) and `RIVER_NAMES.aurenne`, Session 432.

**Text.**
- Peaks: `` `${['Sliabh','Mont','Ben','Cnoc'][Math.floor(rp()*4)]} ${genName(rp,reg)}` `` gives *Mont Ballymore* in the Gatelands, *Sliabh Ashford* in the Mark and *Ben Beaumont* in Aurenne. *Ben* is the Scots word, and no people of the canon speaks Scots.
- Lakes: `` `${['Loch','Lac','Mere'][…]} ${genName(rl,c.reg)}` `` gives *Mere Ashford* in the Mark. A generated culture falls to *Loch*.
- Rivers in Aurenne: `'la Dorée','la Blanche','la Sauvage','la Verte','la Lente','la Claire'`, with a small *la* at the start of a name that heads a map label or a line (*la Dorée is in flood* would be wrong).

**Why.** A feature's word is the people's word, as the river names already are (§1.5, §2). The Gatelands say *Sliabh* and *Cnoc*, Aurenne *Mont* and *Pic*. In the Mark's Anglo register the hill word comes after the name, as *mere* does (*Ashford Fell*, *Grimley Mere*).

**Replacement.** The forms are chosen by the place's register. A generated culture takes its nation's people's register. One `rp()` is still drawn for the form before `genName`, so no later draw moves.

```js
const PEAK_FORM={irish:[n=>`Sliabh ${n}`,n=>`Cnoc ${n}`],french:[n=>`Mont ${n}`,n=>`Pic ${n}`],anglo:[n=>`${n} Fell`,n=>`${n} Tor`]};
const LAKE_FORM={irish:n=>`Loch ${n}`,french:n=>`Lac ${n}`,anglo:n=>/mere$/.test(n)?`${n} Water`:`${n} Mere`};
const REG_OF_PEOPLE={gatelander:'irish',markman:'anglo',aurennais:'french',oldblood:'irish'};
function formReg(reg,i,j){return PEAK_FORM[reg]?reg:REG_OF_PEOPLE[nationOf(i,j).people]||'irish';}
// peaks: const f=PEAK_FORM[formReg(reg,i,j)][Math.floor(rp()*2)]; … name:f(genName(rp,reg)) …
// lakes: lk.name=LAKE_FORM[formReg(c.reg,i,j)](genName(rl,c.reg));
// RIVER_NAMES.aurenne:['La Dorée','La Blanche','La Sauvage','La Verte','La Lente','La Claire']
```

---

## Run 5 — 2 Oct 2026

About 55 player-readable strings read. Two findings: one on auto/systems, and one in the name bank on main that the critic met in play this week.

**main** (`7733a5b..6edf854`) is the systems merge of Sessions 382–401 and the look sessions merged with it. The new strings are cargo trading at the harbourmaster's (*Cargo — the factor’s prices*, *Bought a sack of grain for N gold.*, *Sold a crate of dyes for N gold (the Compact's tithe, N).*, *That is not sold here.*, *A horse goes in a ship's hold, and your ship is not here.*), the pirates at the hold (*They come over your rail behind you and take 2 × crate of iron from the hold.*), *Raiders! N of them. Hold {town}.*, and the controls line's *Middle-click or R — lock on*. All of it is UI or narration, and it reads well. The goods are plain and right by island: grain, wool, hides and horses from the Gatelands, iron, silver, timber and furs from the Mark, salt, dyes, glass and fish from Aurenne (§1.1–1.3).

**auto/backlog** (Sessions 394–410: the armour kit, fists, the helmed foes) adds no string a player reads.

**auto/systems** (Sessions 404–413) adds the cavern master's slam (*{name} rears up to strike the ground.*, *The ground cracks where you stood.*), the checked blow at the yield (*You check the blow.*), and the ship's wear: *Aground — shallows ahead.*, *The {ship} is waterlogged. She will make two knots and a half.*, *The {ship} goes down. Any shipwright can raise her.*, the wreck on the map (*Where she went down*) and the sea bar (*Sea: rough*). The narration is clean. The shipwright's new replies are Finding 5.

**Noted, not findings** (older than the baseline; for the author's audit). Read while drafting this run's *Back to Their Bread*:
- Varek at the Ashfeld (`tickAshfeld`, grep `They were never a loom`) says the sigils are *a window* and that he has spent two hundred years *pulling the shutters*, and *I'll help you close them* sets the choice to `help`. Canon §3.1 has his heresy as *"they built a cage and called it a loom"*, about the Clearing, and §11 has *help him* mean *unbind*. As written, helping Varek means closing, which is the canon's *stop him*. The Root's three choices (*Break it*, *Seal it*, *Leave it open*) are the canon's and are not tied to the Ashfeld answer, so nothing breaks in play, but the field scene argues the opposite of his canon position.

### Finding 5 — auto/systems — the shipwright speaks Markish in every harbour

**Where.** `upgradeTopics(site)` in the world module (grep `Lads'll have her alongside`), Sessions 411 and 413. The two older replies in the same function (grep `That canvas is` and `The carpentry's`) are older than the baseline. They are the same exchange and should change with it, as Finding 3 did with Finding 2.

**Text.**
- *Raise the {ship}*: `` `Raising her is ${c} gold.` `` / `` `Three days, and she'll be lying at the quay here.` ``
- *Fetch the {ship} to this harbour*: `` `Bringing her round is ${fee} gold.` `` / `` `Lads'll have her alongside by the time you've finished your drink. She's at the quay.` ``
- *Mend her*: `` `Putting her right is ${m.gold} gold.` `` / `` `${h===1?'An hour':h+' hours'} in the yard. She's sound again, hull and rig.` ``
- *Refit her as a {class}*: `` `A ${next} hull is ${p} gold.` `` / `` `She's a ${next} now. Longer, broader, and she'll carry more sail.` ``
- *Better sails* (older): `` `That canvas is ${p} gold.` `` / `` `New canvas. She'll make ${k} knots with a wind.` ``
- *Bigger hold* (older): `` `The carpentry's ${p} gold.` `` / `` `More room below. You'll carry ${n} more aboard her.` ``

**Why.** The shipwright is a townsperson of the harbour's people, with a name from that people's bank. The replies are good Markish (*Lads'll*, short and bare) and wrong in a Gatelands or Compact port. An Aurennais yard quotes terms and says *Master*; a Gatelander turns a price into a proverb. It is the same fault as Findings 1–4, and it has the same fix.

**Replacement.** Pick by `peopleOfSite(site)`. Where there is no row, use `markman`, which is today's text unchanged. `hw` is the hour phrase the code already builds (`h===1?'An hour':h+' hours'`); `k` is `shipTopSpeed().toFixed(1)`; `n` in `held` is `25*(cargo+1)`.

```js
const SHIPWRIGHT_LINES={
  gatelander:{
    raisePoor:c=>`Raising her is ${c} gold. The sea gives nothing back for less, and it gives grudgingly then.`,
    raised:`Three days, and she'll be lying at the quay here, Weaver willing. A drowned boat comes up slow, like a man who knows he's in the wrong.`,
    fetchPoor:f=>`Bringing her round is ${f} gold. A boat on the wrong shore is no boat at all, but a shipwright working for thanks is no shipwright either.`,
    fetched:`The lads'll have her alongside before your cup's cold. She's at the quay.`,
    mendPoor:g=>`Putting her right is ${g} gold. A stitch in time, they say, and they never once say it's free.`,
    mended:hw=>`${hw} in the yard, and she's sound again, hull and rig. Treat her kindly and she'll return it.`,
    refitPoor:(n,p)=>`A ${n} hull is ${p} gold. A bigger boat's a bigger bill, the same as a bigger house.`,
    refitted:n=>`She's a ${n} now. Longer, broader, and she'll carry more sail. You'll hardly know her, and she'll hardly know you.`,
    sailsPoor:p=>`That canvas is ${p} gold. Good cloth was never cheap, and cheap cloth was never good.`,
    sailed:k=>`New canvas. She'll make ${k} knots with a wind, and the wind is the Weaver's business, not mine.`,
    holdPoor:p=>`The carpentry's ${p} gold. Wood is dear, and the joiner dearer.`,
    held:n=>`More room below. You'll carry ${n} more aboard her, and you'll find a way to fill it.`},
  markman:{
    raisePoor:c=>`Raising her is ${c} gold.`,
    raised:`Three days, and she'll be lying at the quay here.`,
    fetchPoor:f=>`Bringing her round is ${f} gold.`,
    fetched:`Lads'll have her alongside by the time you've finished your drink. She's at the quay.`,
    mendPoor:g=>`Putting her right is ${g} gold.`,
    mended:hw=>`${hw} in the yard. She's sound again, hull and rig.`,
    refitPoor:(n,p)=>`A ${n} hull is ${p} gold.`,
    refitted:n=>`She's a ${n} now. Longer, broader, and she'll carry more sail.`,
    sailsPoor:p=>`That canvas is ${p} gold.`,
    sailed:k=>`New canvas. She'll make ${k} knots with a wind.`,
    holdPoor:p=>`The carpentry's ${p} gold.`,
    held:n=>`More room below. You'll carry ${n} more aboard her.`},
  aurennais:{
    raisePoor:c=>`The raising is ${c} gold, Master, payable before the work.`,
    raised:`Three days, Master, and she will be lying at the quay here. The yard's receipt is entered.`,
    fetchPoor:f=>`Bringing her round is ${f} gold, Master. The fee covers the crew and the tow.`,
    fetched:`The yard's crew has her alongside, Master. She is at the quay, as agreed.`,
    mendPoor:g=>`The repair is ${g} gold, Master, at the yard's posted rate.`,
    mended:hw=>`${hw} in the yard, Master. She is sound again, hull and rig, and the work is warranted to the next storm, if not through it.`,
    refitPoor:(n,p)=>`A ${n} hull is ${p} gold, Master. The yard does not extend credit on hulls.`,
    refitted:n=>`She is a ${n} now, Master: longer, broader, and rated for more sail. The new rating is entered against her name.`,
    sailsPoor:p=>`That canvas is ${p} gold, Master.`,
    sailed:k=>`New canvas, Master. Under a fair wind she should make ${k} knots. The yard warrants the cloth, not the wind.`,
    holdPoor:p=>`The joinery is ${p} gold, Master.`,
    held:n=>`More room below, Master. She is rated for ${n} more aboard.`},
  oldblood:{
    raisePoor:c=>`${c} gold, to raise her.`,
    raised:`Three days. She will be at the quay.`,
    fetchPoor:f=>`${f} gold, to bring her round.`,
    fetched:`She is at the quay.`,
    mendPoor:g=>`${g} gold.`,
    mended:hw=>`${hw} in the yard. Sound again, hull and rig.`,
    refitPoor:(n,p)=>`A ${n} hull is ${p} gold.`,
    refitted:n=>`A ${n} now. Longer. Broader. More sail.`,
    sailsPoor:p=>`${p} gold, the canvas.`,
    sailed:k=>`New canvas. ${k} knots, with a wind.`,
    holdPoor:p=>`${p} gold, the joinery.`,
    held:n=>`More room below. ${n} more.`}};
// const L=SHIPWRIGHT_LINES[peopleOfSite(site)]||SHIPWRIGHT_LINES.markman; each return in upgradeTopics takes its row.
```

### Finding 6 — main — two names in the Mark's bank break the Ald- rule

**Where.** `NAMES.anglo.m` in the world module (grep `'Wulfstan','Eadric','Godwin'`). It is older than the baseline. It is a finding because it breaks a rule the canon states outright, and the critic met it in play this week: the yard-sergeant at Caer Slige was *Aldhelm* (critic, 1 Oct).

**Text.** `'Aldhelm'` and `'Ealdred'` in the list of men's names.

**Why.** Canon, *Personal-name conventions*: the Ald- root belongs to Aldwyn and to Aldred, Varek's birth name, and *avoid reusing the Ald- prefix for any other character. The rhyme is load-bearing.* Brother Oswin was renamed from *Brother Aldhelm* for exactly this. *Ealdred* is the Old English spelling of *Aldred* itself, so any Markish sergeant or keeper can carry the villain's buried name. The Act II reveal depends on that name being heard nowhere else.

**Replacement.** In `NAMES.anglo.m`, `'Aldhelm'` becomes `'Eadwulf'` and `'Ealdred'` becomes `'Wigmund'`. Neither is a named character, and neither takes the Ald- root. Names already saved on generated people (`_curNM`) keep whatever they were given, and that is the builder's call. The place-name syllable `'Ealdor'` in the town-name parts names places, not people, and stays.

---

## Run 4 — 1 Oct 2026

About 70 player-readable strings read. All of it is clean, and there are no findings this run.

**How it was read.** Main went from one file to `index.html` plus 33 files in `js/` (Session 379), so a plain diff of `index.html` shows the whole script deleted. The new tree was joined back into one file with `scripts/join.py --out`, and that was diffed by word against `421afdf:index.html`. The joined file differs from the pre-split `e994dbf` only by the build tag.

**main** (`421afdf..7733a5b`) is the systems merge of Sessions 342–378 and the look merge of 275–377, and then the split, which changed no string. Almost every new line is *The Yard at Caer Slige*, built in Sessions 373–374. Every line of that draft's sections 1–9 is in the build word for word: the brief, the sergeant's rules, Rowe's four greetings, the watchers' calls, the yield, the three ways to lose, both turn-ins, Rowe at the seat in both states and the murder rumour. One placeholder was filled: *The ring goes up again on the {weekday or 'seventh day'}* became *in seven days*, which is plain and right. The build also puts *The Captains' League names you Captain.* in capitals, as the draft asked. Section 10, the Compact's *cold-eyes* line, was left for the author, as it should be.

The rest is UI and narration, and it reads well: *A bedroll — Press 'E' to rest and take your level*, *{item} is not worth a coin at the counter.*, the coach's *leaves at six* / *leaves at six in the evening* / *goes on when the road is clear*, and the Fortune card's *+N% gold found*, *+N% item drop chance*.

**Every other branch** is level with main or ahead in docs only.

---

## Run 3 — 30 Sep 2026

About 140 player-readable strings read. All of it is clean, and there are no findings this run.

**main** (`8c0d74a..421afdf`) is almost all the auto/systems merge, sessions 176–341. It carries Findings 1–4 into the build word for word: the guild heads, the halt, the yield and the coaching inn now speak in their people's voice, with Markish as the fallback. The rest is UI: the combat lines, the Fortune card, the coach prompts, *The door you saved behind has moved on*, and *Luibh Uisce — Mana fully restored!*.

**auto/systems** since main (sessions 350–359) adds narration only. *The {build} at {town} is/are standing. {lord} will want to see you.* reads well.

**auto/backlog** (sessions 342–356) and **auto/proto-sails** add no strings a player reads.

**Noted, not findings.** These are older than the baseline, so they go to the author's audit. The quest draft *The Yard at Caer Slige* covers the first two.
- The Compact's ninth *after* line calls Hesket Rowe, a Markman, *cold-eyes*, which is the word for the Old Blood.
- The faction rank line opens in lower case: *"the Captains' League names you Captain."*
- The lord's turn-in lines (*Good.* / *The town won't forget it.* / *There'll be more.*) and *How fares the town?* speak in one voice for every people, as the inn's lines do.

---

## Run 2 — 29 Sep 2026

About 110 player-readable strings read. **main** (`bd5ca7a..8c0d74a`, the look sessions 166–274 and the docs merges) adds none a player reads: the bridge and wyrm names were only re-commented. **auto/backlog** (sessions 284–296) is clean too. The black sail's *a black-sailed ship* is unchanged. **auto/systems** (sessions 265–299) has one finding. Run 1's three findings went into Session 265 word for word: the guild heads, the halt and the yield now choose their lines by the town's people. The combat lines (*Too winded to roll.*, *Your guard breaks!*, *(RIPOSTE)*, *(FINISHER)*, *strikes empty air*) are UI, and they read well. The Q7-in-the-world sessions only moved existing strings.

### Finding 4 — auto/systems — the coaching inn speaks Markish on every road

**Where.** `coachInn()` in the world module (grep `Fire's lit. Take a seat.`), `seatTopic()` (grep `Your name's on it`), and `coachInnFolk()` (grep `Horses first, then me.`), Sessions 237–238 and 267.

**Text.**
- Keeper greeting: `"Fire's lit. Take a seat."`, `"Bed's upstairs. Bowl's on the way."`, `"We don't ask where you've been. Boots off, though."`
- *What is this place?*: `` `${name}, halfway between ${A} and ${B}. The coach stops, we feed whoever gets off, and the horses drink.` ``
- *My seat on the coach?*: `` `The ${t} for ${d}. Your name's on it. If you're not at the door when it calls, it waits — an hour, no more.` ``
- *A seat on the next coach?*: `` `The ${t} for ${d}. It's yours, and it costs nothing; the driver knows to wait. An hour, no more.` ``
- Driver: `"Horses first, then me."`, `"Quarter of an hour and we're off."`, `"Mind the step when she's in."`; *How's the road?*: `"There's trouble on the road. We stand here till it's cleared."` / `"Clear, today."`
- Traveller: `"Waiting on the coach, same as you."`, `"Sit, if you like. It won't come faster standing."`, `"Is it six yet?"`

**Why.** The keeper has a people (`def.people=nationOf(ci,cj).people`), and the driver and the travellers are drawn from the same people's name bank (`P`). The lines are good Markish and wrong on every other island's road. An Aurennais keeper would not greet without an honorific or a term, a Gatelander would not speak this bare, and the Old Blood say less than this. It is the same fault as Findings 1–3 and has the same fix.

**Replacement.** Choose the lines by the keeper's people, `def.people`; the folk use the same key. Where there is no row, use `markman`, which is today's text unchanged. The board (*When does the coach come through?*), the travellers' reasons (*Family.*, *A wedding. Not mine.* and so on), the rumours and the weather stay as they are.

```js
const COACH_INN_LINES={
  gatelander:{
    greet:["The fire's lit, and there's a chair by it with nobody's name on it.","A full bowl makes a short road. Sit, and it'll come to you.","We don't ask where you've been; a road's its own business. Boots off, though."],
    place:(n,a,b)=>`${n}, halfway between ${a} and ${b}. A house on a road is only ever half a house; the other half is whoever comes in. The coach stops, we feed them, and the horses drink.`,
    seatHas:(t,d)=>`The ${t} for ${d}. Your name's on it, and a name given is a name kept. If you're not at the door when it calls, it waits an hour, and not a breath more.`,
    seatGive:(t,d)=>`The ${t} for ${d}. It's yours, and it'll cost you nothing but being there; the driver knows to wait. An hour, mind. Patience has a bottom to it.`,
    driver:["The horses first, then me, and then whoever's left.","A quarter hour and we're off, and the road won't shorten for the waiting.","Mind the step when she's in. It's older than it looks, like the rest of us."],
    road:{trouble:"There's trouble on the road, and trouble doesn't move for a coach. We stand here till it's cleared.",clear:"Clear today, and I'd not promise you tomorrow."},
    trav:["Waiting on the coach, same as yourself. A watched road never brings it.","Sit, if you like. It'll come no faster for standing.","Would it be six yet, do you think?"]},
  markman:{
    greet:["Fire's lit. Take a seat.","Bed's upstairs. Bowl's on the way.","We don't ask where you've been. Boots off, though."],
    place:(n,a,b)=>`${n}, halfway between ${a} and ${b}. The coach stops, we feed whoever gets off, and the horses drink.`,
    seatHas:(t,d)=>`The ${t} for ${d}. Your name's on it. If you're not at the door when it calls, it waits — an hour, no more.`,
    seatGive:(t,d)=>`The ${t} for ${d}. It's yours, and it costs nothing; the driver knows to wait. An hour, no more.`,
    driver:["Horses first, then me.","Quarter of an hour and we're off.","Mind the step when she's in."],
    road:{trouble:"There's trouble on the road. We stand here till it's cleared.",clear:"Clear, today."},
    trav:["Waiting on the coach, same as you.","Sit, if you like. It won't come faster standing.","Is it six yet?"]},
  aurennais:{
    greet:["Be welcome, Master. The fire is lit, and the seats by it are free.","A bed upstairs, Master, and the kitchen is open. The terms are at the counter.","We keep no register of travellers, Master; only of accounts."],
    place:(n,a,b)=>`${n}, Master, halfway between ${a} and ${b}. The coach stops here under the road's contract. We feed its passengers and water its horses, at the posted rates.`,
    seatHas:(t,d)=>`The ${t} for ${d}, Master. Your name is entered. Should you not be at the door when it calls, it will wait one hour and no longer. That is the term.`,
    seatGive:(t,d)=>`The ${t} for ${d}, Master. The seat is entered at no charge, and the driver is instructed to wait. One hour, and no longer.`,
    driver:["The horses are seen to first, Master, and then the passengers.","We depart in a quarter of an hour, Master, on the timetable.","Mind the step when she is in, Master. The company accepts no claims for ankles."],
    road:{trouble:"The road is obstructed, Master. We are held here until it is cleared.",clear:"Clear today, Master."},
    trav:["Waiting on the coach, as are you. It is posted for six.","Do sit. Standing will not advance the timetable.","Is it six yet? The notice says six."]},
  oldblood:{
    greet:["The fire is lit. Sit.","Bed above. Bread soon.","Boots off. The rest is yours."],
    place:(n,a,b)=>`${n}. Halfway between ${a} and ${b}. The coach stops. We feed who gets off. The horses drink.`,
    seatHas:(t,d)=>`The ${t} for ${d}. Your name is on it. It waits an hour.`,
    seatGive:(t,d)=>`The ${t} for ${d}. Yours, and no charge. It waits an hour, no more.`,
    driver:["Horses first.","A quarter hour.","Mind the step."],
    road:{trouble:"Trouble on the road. We wait.",clear:"Clear."},
    trav:["Waiting.","Sit. It comes when it comes.","Six yet?"]}};
// const L=COACH_INN_LINES[def.people]||COACH_INN_LINES.markman;
// keeper greeting L.greet; What is this place? L.place(name,A?A.name:'one town',B?B.name:'the next');
// seatTopic gets the keeper's people as an argument: L.seatHas(hm(S.tod),dest(S.dir)) and L.seatGive(hm(c.tod),dest(c.dir));
// coachInnFolk: the driver's greeting L.driver, road() returns L.road.trouble or L.road.clear, and each traveller's greeting is L.trav.
```

**Not reviewed.** The innkeeper's room lines (`innTopics`: *A room is N gold… Shall I make it up?*, *Every room’s taken tonight…*) and `weatherLine()` are shared by every inn and are older than the baseline (v80 S141). They have the same one-voice problem. That is noted here for the author's audit, and no finding is written against them.

---

## Run 1 — 28 Sep 2026

About 40 player-readable strings read across the three diffs (main `ea17974..bd5ca7a`: Sessions 166–175; auto/systems: the caravan attack and the coach stop; auto/backlog: the shape-kit sessions 176–232). Three findings, all on main: two in the window, and one older line that belongs with them. auto/systems and auto/backlog are clean: the caravan lines (*"Bandits of X fall on the A–B caravan!"*, *"…rights its cart and goes on."*) and the coach prompts are narration and UI and read well; the backlog branch adds no strings a player reads.

Lines older than the baseline are not reviewed here; the author's audit (`language_audit.md`, backlog A's docs purge) covers them.

### Finding 1 — main — the guild heads greet in one voice for all four peoples

**Where.** `guildDef()` in the world module (grep `The board's behind me`), Session 172, on the `Object.assign({name:keeper,people:gp,…` line.

**Text.**
- Fighters' Guild: `"The board's behind me. Work if you want it."`, `"You look like you can swing something."`
- Mages' Guild: `"Mind the shelves. Some of that bites."`, `"Yes? The Guild has need of feet, if not minds."`

**Why.** Session 172 gives the head a people (`gp`, from `peopleOfSite(site)`), a name from that people's bank and that people's body. The greeting ignores it. The Fighters' lines are Markish (short, blunt) and fit a Markman, but an Aurennais head in a Compact city would never greet without an honorific or terms, and a Gatelander would not speak that bare. The Mages' second line opens on a bare *"Yes?"*, which no Gatelander says, and its *"has need of"* is too stiff for a Markman. Canon §1.5: speech follows the speaker, not the province.

**Replacement.** Pick the greeting by `gp`. Where `gp` has no row, use the `markman` row.

```js
const GUILD_GREET={
  guild_f:{
    gatelander:["A blade on the wall cuts no bread. The board's behind me.","You've the look of someone who can swing a thing. The board will tell us the rest."],
    markman:   ["The board's behind me. Work if you want it.","You look like you can swing something."],
    aurennais: ["The contracts are posted behind me, Master. Each has its terms and its fee.","You have the look of someone who could take a contract, Master. Read the terms before you sign for one."],
    oldblood:  ["The board is behind me. The work is older than the board.","You carry a blade. Good. Most of the work wants one."]},
  guild_m:{
    gatelander:["Mind the shelves. What sits quiet on a shelf isn't always sleeping.","The Guild's never short of errands, whatever else it's short of. Is it work you're after, or answers?"],
    markman:   ["Mind the shelves. Some of that bites.","Guild needs feet more than minds. You've got feet."],
    aurennais: ["Mind the shelves, Master. Not all of the stock is inert, and breakage is charged.","The Guild has need of runners, Master, more than of scholars. The terms are fair and the pay is prompt."],
    oldblood:  ["Mind the shelves. Some of what is on them was not made to be read.","The Guild wants feet. Minds it has, of a kind."]}};
// greeting: (GUILD_GREET[g][gp]||GUILD_GREET[g].markman)
```

### Finding 2 — main — the yield speaks Markish in every town

**Where.** `offerYield()` in the world module (grep `Yield, and it goes easier`), Session 171.

**Text.** Greeting `` `Yield, and it goes easier. ${dbl} gold, or a night in the cells.` ``; responses `'You haven’t got it. The cells, then, or fight on.'`, `'Wise. Go on, then.'`, `'Come along, then.'`

**Why.** Session 171 gives the yield the drawn guard's name, which makes it a person, and a person of the town's people. The lines are good Markish and wrong everywhere else: an Aurennais guard sets terms and uses the honorific; a Gatelander guard gives a proverb, not an order.

**Replacement.** Pick by `peopleOfSite(S.site)`. Where there is no row, use the `markman` row, which is today's text unchanged. The three response keys match the three existing `return` strings: `pay` after paying double, `poor` when the purse is short, `cells` on *The cells.*

```js
const YIELD_LINES={
  gatelander:{greet:d=>`A bent knee mends faster than a broken head. ${d} gold, or a night in the cells.`,
    poor:'You haven’t got it. Then it’s the cells, or the sword again, and I’d not choose the sword.',
    pay:'That’s the wiser road. Go on, and go quiet.',
    cells:'Come along, so. The cells are dry, at least.'},
  markman:{greet:d=>`Yield, and it goes easier. ${d} gold, or a night in the cells.`,
    poor:'You haven’t got it. The cells, then, or fight on.',
    pay:'Wise. Go on, then.',
    cells:'Come along, then.'},
  aurennais:{greet:d=>`Yield, and the terms improve. ${d} gold, Master, or a night in the cells.`,
    poor:'You have not the sum, Master. The cells, then, or we continue.',
    pay:'Settled, and noted. You may go.',
    cells:'The cells, then. It will be entered in the town’s book.'},
  oldblood:{greet:d=>`Yield. ${d} gold, or the cells until light.`,
    poor:'You have not got it. The cells, or the blade.',
    pay:'It is paid. Go.',
    cells:'Come. The cells are quiet.'}};
```

### Finding 3 — main — the halt, the same problem (older than the baseline)

**Where.** `confront()` in the world module (grep `Pay it, or I draw`), Session 157. Older than this run's baseline, but it is the same exchange as Finding 2, and the two should change together.

**Text.** Greeting `` `Halt. There’s a fine of ${fine} gold on you in ${S.site.name}. Pay it, or I draw.` ``; responses `'You haven’t got it. Then find it, and quick.'`, `'Good. Keep your nose clean.'`, `'Then it’s the sword.'`

**Why.** Same as Finding 2.

**Replacement.** Pick by `peopleOfSite(S.site)`, with `markman` (today's text) as the fallback. `poor` and `pay` belong to *Pay the fine*; `refuse` belongs to *I’ll not pay.*

```js
const HALT_LINES={
  gatelander:{greet:(f,t)=>`Stand a moment. There’s a fine of ${f} gold owed in ${t}, and it won’t pay itself. Settle it, or I’ll have to draw.`,
    poor:'You haven’t got it. A debt only grows in the dark, so find it, and soon.',
    pay:'Paid is paid. Walk easy.',
    refuse:'Then the sword, and Weaver forgive the both of us.'},
  markman:{greet:(f,t)=>`Halt. There’s a fine of ${f} gold on you in ${t}. Pay it, or I draw.`,
    poor:'You haven’t got it. Then find it, and quick.',
    pay:'Good. Keep your nose clean.',
    refuse:'Then it’s the sword.'},
  aurennais:{greet:(f,t)=>`A moment, Master. There is a fine of ${f} gold entered against you in ${t}. Settle it now, or I am obliged to draw.`,
    poor:'You have not the sum, Master. Find it before the town finds you.',
    pay:'Settled, and struck from the book. Good day.',
    refuse:'Then you leave me no other term.'},
  oldblood:{greet:(f,t)=>`Stop. ${t} is owed ${f} gold by you. Pay, or I draw.`,
    poor:'You have not got it. Find it.',
    pay:'It is paid.',
    refuse:'Then the blade.'}};
```
