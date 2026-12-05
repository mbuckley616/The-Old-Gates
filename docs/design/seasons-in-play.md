# Seasons in play

The designer, 5 Dec 2026. Backlog L12, *Seasons in the land* (OG-139), its systems half. The look half, the trees by season with the snow left to the weather, is Michael's C on #579 and belongs to card F3's tree kit. It is not asked again here.

## The problem in Michael's words

> **Seasons in the land** (card F3's tree and grass kit; OG-139): blossom and new grass, full canopy, leaves turning and falling, bare trees in snow; muddy spring roads, dry summer ones; spring markets and harvest stalls; seasonal goods (morels and watercress, berries, mushrooms and nuts, winter herbs). Autumn colour is the Gatelands' alone, and Aurenne's snow stays on its eastern range (§1.1, §1.3).

## Today

The calendar is real (`calDay` in `60-shop.js`): twelve months of 28 days in four seasons of three, starting in Reaping, autumn. At one game minute a real second, a season is 84 game days, about 34 real hours, or roughly fourteen evenings of play. The year already reaches the weather (`seasonWx`, `heavyWx`), the cold (exposure), the townsfolk's winter coats (`hbSeasonDress`), the feasts and fairs (`FEASTS`, `FESTIVALS`) and the weekly market (`MARKET`, with prices by home island, `homeMul`). Nothing you gather, grow or sell changes with the season. The herbs are placed per chunk by `herbCandidates` from `HERB_PLACE` (biome and context), the same all year. The garden (`GARDEN_DAYS` 5, four beds) grows in Longnight as it does in Highsun. The factor's cargo is priced by `cargoAsk`, through `cargoWorld`'s war and sacking factors, and never by month.

One rule is already set. The field guide's page (#1463 B) keyed no rare specimen to a season: "at 34 real hours a season, a plant missed would be gone for weeks of play." Every direction below keeps to it. **Nothing a player needs is ever absent for a season.** The seasons change how much there is and what it is worth.

## Directions

### A. The year in the hedgerow

**The loop.** The same country gives different things by month: morels under the ash in Sowing, bilberries on the Mark's fells in Highsun, ceps and hazelnuts in Leaffall. They go into the pot as cooking's second ingredient (#1296 B), and a dish made in season keeps you fed longer. The herbs you know thicken and thin through the year.

**The rules.**

| Rule | Number | Why |
|---|---|---|
| Seasonal forage | eight goods, two an island-season where the canon has them (morels, watercress; bilberries, cloudberries; ceps, hazelnuts; sloes, rosehips); the quest writer names and places them by island | OG-139's own list, at a count one table can hold |
| Where | in season, one herb spot in six in the right biome and context is the forage instead, read from the chunk's own stream and the season (`<cx,cz>:<k>:<season>`) | no new placement system, and seeded by place and season under the co-op rules |
| Out of season | none of that good grows; the herb takes the spot back | food, not alchemy: nothing is lost by missing it, since a plain *produce* fills the same pot |
| In-season dish | a dish whose second ingredient is in season lasts +10 game minutes (roast 30, dish 40, filled 55) | Michael's ten-times rule (#1339) leaves room for this; worth gathering, never needed |
| The herbs' year | each herb gets a season of plenty (×2 weight in `herbCandidates`) and a lean one (×0.5), by its shape: leaves and ferns in spring, berries in summer, fungi in autumn, roots in winter; mosses, the sea's and the gate plants all year | nothing goes to zero; a herb hunt has a best month |

**What it touches.** `herbCandidates` and `HERB_PLACE` read the season. There are eight `FOOD` items, and `cookAt` gets the dish's +10. The field guide gets one line a herb, *Plentiful in …*. The new chunks pick up the season from the chunk's stream. Nothing is saved, because the season is read from the clock. On the look side, the forage reuses the herb kit's `fungus` and `berry` shapes.

**Cost.** Two ordinary systems sessions, plus a quest writer's run for the eight names and lines.

### B. A, plus the harvest in the market (recommended)

**The loop.** What the land gives cheaply in its season, the towns pay for in the lean months. You buy grain off the Gatelands' quays at Reaping and sell it in the Mark in Wolfmonth; you sow the house's beds in spring and leave them in winter. Over a season of fourteen evenings the calendar becomes something you plan around.

**The rules.** All of A, plus:

| Rule | Number | Why |
|---|---|---|
| The cargo's year | grain and salt beef ×0.75 at home in Reaping and Leaffall, ×1.35 everywhere in Wolfmonth and Lean; wool ×0.8 at home in Shearing; furs ×1.3 abroad in Culling and Longnight; salt fish ×0.85 at home in Highsun; the rest unchanged | at most the size of the home/abroad gap (0.6/1.4), so the islands stay the larger earner and the year a second one |
| Through | one factor beside `cargoWorld`'s, read from `calDay` | stacks with war and sacking; a sacked town in Lean is the dearest grain there is |
| Counters | food and herbs ×0.85 in their plenty, ×1.2 in their lean, beside `homeMul` | the counter at a third of the cargo's swing, as the town's-day page set `HOME_PRICE` |
| Harvest stalls | on market days in Reaping and Leaffall the square holds 2 stalls more (6 + prosperity ÷ 25), selling the island's food at ×0.85 | OG-139's harvest stalls through `tickMarketStalls`, already built |
| The spring market | on market days in Thaw and Sowing one stall sells seed for the house's beds, the island's crops, 3 gold a bed | the garden gets a reason to be visited |
| The garden's year | a bed sown in spring or summer is ready in 5 days, in autumn 7, in winter 10; Aurenne's beds 5 all year | the Gatelands and the Mark have a winter; Aurenne's coast barely does (§1.3) |
| The lean months at the inn | the inn's meal ×1.25 in Wolfmonth and Lean, except on a feast day (free) | a small price you feel at the year's end; the Kindling, the year's first day, ends it |

The co-op rules hold: every price is read from the clock and the place, nothing is rolled, and nothing new is saved except what a bed already saves (`worldState.garden`, the world's).

**What it touches.** All of A, plus `cargoAsk` (through a season factor beside `cargoWorld`), `shopCost` and `counterSellPrice` (a `seasonMul` beside `homeMul`), `tickMarketStalls` and `marketStallPack`, `gardenReady` and `gardenLeft` (days by season and island), the inn's meal price, and the Journal's Due view, which gets one line: *Grain is dear in the Mark until Thaw.*

**Conflicts.** A festival (#1628 B) still wins the square on its day. The cargo trade's rule of three factors becomes four. The factor's panel should say which one moved the price (*dear in the lean months*), or the number reads as noise.

**Cost.** A's two sessions, two more systems sessions (the cargo and counters; the stalls, the garden and the inn), and no look session: the stalls exist.

### C. B, plus the beasts' year

**The loop and rules.** In Leaffall the stags rut: an Elderstag or Ironpine Elk within 20 m charges at its tier's blow instead of bolting. In Lambing the does keep fawns at heel. From Longnight to Lean the Mark's bears den: none in the open, and one Mark cave chunk in four holds one asleep, ×1.5 hide and loot, woken by noise within 6 m. Reindeer come down to the Mark's lowlands in winter; geese pass in Leaffall and Thaw (`WILD` weights by month). It touches `wildWeight` (the month beside the hour), `wildFlee` (the rut) and the chunk's wild spawn (the den); the bodies builder makes the fawn and an antlerless doe.

**Conflicts.** It leans toward the *scenes* Michael left out when he chose A on #1293 (the hour and the rain in the tables, not the scenes). A charging stag also adds a foe to a peaceful wood, which the tone allows but the riding page's shy rules would have to answer.

**Cost.** B's four sessions, three more systems sessions and two bodies sessions.

## Recommendation

**B.** It gives the year a decision with a consequence you can see: the brief's first feeling. Grain bought at the harvest and carried to a winter quay, a hold kept full for twenty evenings against the price, a garden sown in the right month. It reads the systems the last three pages built (the market, the stalls, the garden, the cargo's factors) and costs four ordinary sessions with no look work. It keeps the field guide's rule: nothing you need disappears for a season, and only its price and plenty change. A alone makes the seasons a cooking bonus. C is good, but it asks for bodies work and leans toward scenes Michael has already passed over. It can follow on its own once B shows whether the year is felt.

## What must be true first

- The calendar's count, fixed by Session 3009, so the month turns at midnight. Landed.
- Cooking's second ingredient (#1296 B, built) and the market's stalls (a town's day B, built). Both are in.
- Nothing waits on the look half (#579 C). The two halves meet only when the forage is drawn, which A's herb shapes cover.

## Not asked

- **Muddy spring roads, dry summer ones.** Roads are firm in every weather today (`footingAt`). Making them muddy by season is the road's ground, A on #1587, which Michael passed over for the road's people. The mud off the road already follows the rain, and the rain follows the season.
- **Day length by season.** The journal's page left it out: dawn at 5 and dusk at 17 are read by the spawns, the locks, the townsfolk and the tide.
- **A specimen or quest that exists only in one season.** This is the field guide's rule, kept for the same reason.
- **Snow that shuts the Mark's passes.** The road's page refused it: locking a third of the Mark for 84 days chops the world.
