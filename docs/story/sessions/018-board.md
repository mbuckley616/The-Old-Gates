# Writers’ room, session 18: the board

Laid out by Ruth, the chair. 2 Jan 2027. The question is brief 4197’s, from a line on a page Michael approved whole on 30 Dec 2026 (`docs/regions/the-wide-sea.md`, #3697).

## The question
**Far out at sea a merchant hails you: she has lost sight of the ship she sails with. What do you find, and what do you tell her?**

**What he approved,** whole: “**Things met by chance,** one on most crossings and never the same one twice running: a man on a hatch cover, a boat with a lamp lit and nobody in it, a bottle, flying fish all over your deck, a merchant asking you to look for her sister ship.”

Two ships that are built alike and sail together are sister ships. *Her* sister ship may be a ship, and may also be her sister’s. A pitch may use that.

**What a pitch is tonight.** Two from each writer, about 100 words each, and not two of the same. Each says, in this order:
1. What you see first, before anybody speaks. The picture comes first.
2. Where you look, and what tells you where. Something in the sea or in her words, not an arrow.
3. What you find.
4. What you do about it. The choice, if there is one, and what it costs you.
5. What you tell her, and how she takes it.
6. What is different the next time you sail there.

Then the picture it grew from, and what it would cost to build: what stands already, what is changed, what is new.

**How it is told.** As what the player sees and does, in order, about twenty minutes of it. No lore word before the thing itself. Nothing that has to be explained twice.

## What he has said that bears on it (`docs/decisions.md`)
- **Small, and good.** “Quality over quantity.” A hand-built world. This is one errand.
- **What he loves on the road,** of eleven small finds (28 Dec): “this is the kind of thing I would love more of! A bit more whimsy, but a mixture of fun and lighthearted encounters with some mysterious, ominous, or contemplative ones.”
- **Traders** (28 Dec): they slow down if you approach, and are mostly from Aurenne, the warm island. He expected “a small list of dialog options”. The talk they have since was passed.
- **Carrying people** (28 Dec): “letting people on board and potentially ferrying people to different islands as part of quests would be interesting.” The game can do it, and no quest does.
- **Against leading by the nose.** Of a chase at sea: “It’s too scripted. I kept trying to see what would happen if I stopped.” Of talk: “Feels like we are railroading you through a conversation sometimes when other questions could reasonably be asked.” Questions stay, and can be asked again.
- **Against ham.** Of raiders who knew Mildred: “I think her backstory is cool, but we’re maybe hamming it up a bit much.” Of the crew’s cheers after a fight: “corny and not adding much value”. Of words that pop up: “I don’t see why we’d have random callouts when we can just serve this through our regular dialog mechanism.”
- **Against saying it outright.** “I think I want to avoid saying anything that explicit up front.”
- **Against the convenient.** Of two sailors who stood waiting by your boat: “conveniently just right at the dock ready to board?” Somebody is where they are for a reason.
- **What he settled about ships:** yours is the only one you ever have, and she can be holed and sunk, and raised again. Raiders are mostly from the Mark, the cold island. A beaten raider captain goes down on one knee and you choose, mercy or a quick death.

## Five stories it must not be
The sea has lost a good many ships already.
1. **The fire on the tower** (in the game tonight). Nell lights a fire every night for a husband who is not coming home. She will not hear it, and learns it. So: not somebody waiting for one who is dead, and not a talk where you break it to her.
2. **Nadira’s brother** (approved, not built). A companion looks for a ship that never came back, with her brother aboard, to close an account.
3. **Eleven empty ships in the fog** (in the game). Their crews walked out of it, and want your ship for the twelfth.
4. **The ship on the rock** (in the game). Forty metres up, sails set, nobody aboard, and nobody ever says how.
5. **The ship in the ice** (approved, to be built). Fast since autumn, her crew aboard and burning the furniture. You get her out, and meet her again under sail.

Next door, and being written as briefs: the boat with a lamp lit and nobody in it, and the man on a hatch cover whom you carry to harbour (4189). The merchant is the fifth of that set: she must feel like one of them, met on a crossing and never twice, and nothing in her may explain the empty boat.

## What is fixed
- **She is met by chance.** Early, late or never. So nothing in the main story may hang on her, nothing in her may need it, and she must be true whichever gates you have broken or mended. You have a ship, so by then your own village has burned and you know the home island from end to end.
- **The five waters,** which he passed on 2 Jan: “These look great! Let’s continue to flesh these out.”

| Water | What you see and hear |
|---|---|
| **The Green Shoals,** off Aurenne | Clear green. The sand under your keel, dark weed, heads of reef with surf on them. A diver lands on the sand he sees |
| **The Long Blue,** the open middle | Dark blue and the biggest waves of all, long and smooth: the ship climbs each and goes down behind it. Another ship would be there, and gone, and there |
| **The Drum,** the far west | A storm that stands still. A black wall with lightning in it, seen ten minutes off. Inside it is dusk at noon, rain and steep water |
| **The Hush,** round the fog | Grey and flat, and no edge between sea and sky. Almost no sound, so that a small one carries |
| **The Floes,** by the Mark | White ice to the horizon, icebergs you can stand on, a low gold sun all day, green lights at night |

- **The squall,** since today: one dark cloud with its rain under it, crossing the open sea at its own pace. You see it ten minutes off. Under it you go half as fast again and can see nothing, for about a minute.
- **Crossings:** the home coast to Aurenne eleven and a half minutes, to the Mark sixteen and a half, the Mark to Aurenne ten and a half, in an ordinary wind.
- **Who sails with you,** if you have taken them: *Gervase,* the old ship’s carpenter; *Sera,* the lookout, who calls out what is ahead before you could see it; *Idir,* the cook, from Aurenne; and either *Mildred,* who used to be a raider, or *Wilf,* the trader she robbed. You may have none of them. An errand must work with an empty ship.
- **Talk** is in the talk box, with answers to pick. Nobody’s words float over their head.
- **Names and lines are drafts** until he passes them. No “Chosen One”, no prophecy. Tone: “uplifting and exciting, never depressing to play.”

## What the sea holds tonight (read in the code)
**Stands in the ordinary game for whoever has a ship**
- **Traders,** of two sorts: a round, tall, painted ship of Aurenne with three pointed sails of white and blue, and a plain Gatelands oak carrier with one square, patched, orange sail. Up to five leave harbour in a day, never two in sight of each other, and by night their lamps are lit. Steer for one and she takes in her sails, runs up a white and green cloth and lies still; her people work her in beside you, and a plank goes across. You walk over. Her master stands at the hatch and talks: where from, where to, what is worth seeing, trade. (`world/seaships.js`, `seaships-trade.js`, `game/seamasters.js`)
- **A place for this errand in that talk:** an empty list called `ERRANDS`, “where a master may ask something of you later”.
- **Any ship can be swum to and climbed,** up the rungs in her side, if she is hardly moving. You can stand, walk and jump on her deck. She has no rooms: her cabin doors are painted on. Four or five people work her, and nobody on her can be hit.
- **A ship of theirs can be steered:** along a way, lying still, coming to your side and keeping station there, or chasing you. Two of Aurenne’s can be drawn at once, with a crew on the nearer one only; one of the Gatelands’. None has ever been lost, sunk, broken, towed or kept from one day to the next: which are out is worked out from the day and the hour, and nothing is saved.
- **A passenger:** somebody taken aboard your ship, with a place on deck by day, a chair at supper and a bed, who goes ashore by themselves when you tie up at their harbour. Built, and used by nobody yet. (`game/crew.js`, `RIDERS`)
- **Supper** on your ship at seven, if you have a cook, with a short talk round the table.
- **Your own hull** can be holed, is patched from inside with boards and a hammer, and lists when it is hurt.
- **Harbours you can tie up at:** Redmouth, a fishing hamlet, and Portclare, the busy one. Aurenne’s and the Mark’s are grey shapes in the distance still: no errand can end there.
- **Going over the side:** swimming, and diving in the open sea. Skating over the water on ice, for who has learnt it.
- **Seen a long way off:** gulls working over a shoal, a whale that breathes, a spar off some wreck, and by night a patch of water that glows. Only to look at.
- **Heard:** ships’ bells, a pipe, a hail across the water.
- **Your sea chart** takes a mark when somebody tells you of a place.

**Stands on test links only:** a fight with raiders at sea, and the whole of the Mark ashore.
**Being built or queued:** thirty whales going north through the Long Blue; the man on the hatch cover; the sea that lights up at night where it is touched; the reef maze in the Shoals.
**Not there at all:** one ship pulling another; a ship on her side, broken, burning or going down, but for your own; a person in the water who is not an enemy; an animal on a deck.

## Pictures
All in the repository, by path, and all from the game but the last three.
1. **`docs/look/night/3862-trader.jpg`**: the plain oak carrier under her one orange sail, and a second, darker ship behind her.
2. **`docs/look/night/3910-market.jpg`**: a blue and white ship of Aurenne lying at your side, the plank down, her goods laid out on the hatch.
3. **`docs/look/night/4173-five-waters.jpg`**: the five waters from behind your own ship.
4. **`docs/look/night/4188-squall.jpg`**: the squall seen, met, in it, and out of it.
5. **`docs/look/night/3861-deck-night.jpg`**: your own deck by night, and two small lights on the sea a long way off.
6. **`docs/look/night/3999-trader.jpg`**: supper in your ship, with a stranger at the table.
7. **OG-049** (`docs/art/thumbs/OG-049.jpg`): legendary ships. One that has circled the world for generations, one seen only at dusk, a mirage.
8. **OG-004** (`docs/art/thumbs/OG-004.jpg`): the ships of the three islands side by side, from the smallest to the largest.
9. **OG-064** (`docs/art/thumbs/OG-064.jpg`): five heads of guilds, a merchant prince of Aurenne among them, in cream and gold.

## Who reads this
Edmund, Rosa and Derek, each alone, one after another, because other work fills the machine tonight. Nina is given none of it: only the pitches, by letter, and five lines on who she is in the game.
