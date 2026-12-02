# Under the sea: the build sheet

*The designer, 2 Dec 2026. The build sheet for Michael's B on #2292, `docs/design/under-the-sea.md`. Backlog L10, OG-125.*

## What Michael chose

> **A sea with a deep.** (2026-12-01, `docs/decisions.md`, *Under the sea: the shelf alone, a sea with a deep, or a deep with currents and the Abyss?*)

That is direction B of [under-the-sea.md](under-the-sea.md): the shelf as today, a slope to 30 m, the deep at 30 to 40 m; dark and cold by depth, a diver's stone, richer chests deep, whale falls back at depth, charts by depth. C's currents, sea caves and the Root's trench are not built.

## Today

`landH` (`80-world-terrain.js`) blends every sea point to −8 by `seaAt`'s weight, so the open sea is a flat plain 8 to 9 m down. `diveTick` (`85-world-sea.js`) sinks you at 2.2 m/s (look down, hold W), raises you at 2.4 and lets you drift up at 0.6. Breath is `BREATH_S` 40 s (`breathSecs()`: ×3 with Long breath, Athletics 50), then 6 health a second. Water Breathing (`fxOn('waterbreath')`) and `gateGift('uisce')` stop the clock. Under water, `atmosphere()` sets a fixed fog, colour 0x1a4a6a at density 0.06, at any depth. `exposureNow` (`50-travel.js`) already counts the Mark's water as Bitter outside summer, and the Gatelands' and Aurenne's water as nothing.

What lies under water is placed by `placeH` in a band: wrecks (`wreckSpot`) at 2.5 to 8 m, whale falls at 7 to 10, villages, arches and the quarter at 4.8 to 10, pearl beds at 8 or more, kelp at 1.2 to 9. Wreck loot rolls at `worldTierAt(x,z)`, and each island's deepest wreck keeps the maiden. `mapPixel` blends water to deep over 0 to −7 m, and `drawLocalMap` has one flat sea colour.

One thing already measures distance from land: the Gate Isles' search (`wonderIslesSite`, S2487, `82-world-structures.js`) runs rawH on a 50 m grid with two chamfer passes. The bed's grid is the same method, run over the whole world once.

## The numbers

### The bed

| Rule | Value | Why |
|---|---|---|
| Distance grid | 50 m squares, 576 × 576 over the world's 28.8 km, two chamfer passes, kept as whole metres to 1,000 m (Uint16, 0.66 MB) | the Gate Isles' method, proven. 50 m is fine for a slope 400 m long, read bilinearly |
| Land, for the grid | `seaBare(x,z,getCell(i,j).islets) < 0.5`, sampled at each square's middle | the bare land mask, keyed by seed and cell, never by what has loaded (S533). Port pads do not count, so a quay is not a shore |
| When it is built | at the first terrain call, beside `routeWorld`, with the same `RV.routing` guard | `rawH` must be the same from any boot. The budget is 400 ms on the laptop, about what routing costs now |
| Distance used | grid distance + (fbm at 600 m − 0.5) × 160 m | breaks the slope off a clean offset of the coast, so it does not read as a ring |
| 0 to 300 m | the bed as today, unchanged to the byte | every port, reef, race, wreck, arch, village and pearl bed lies here |
| 300 to 700 m | the bed falls from −8 to −30 by smoothstep | a slope you see dropping into blue from the shelf's edge, 1 in 18 at its steepest |
| past 700 m | −35 ± 5 (fbm at 400 m), plus ±1 m at 60 m | 40 m is the edge of an unaided breath (below). The swell keeps the floor from reading as a table |
| In `landH` | only the −8 in the sea blend becomes `seaBedAt(x,z)` | rivers, inlets and lakes carve after it, as now |

### The dive

| Rule | Value | Why |
|---|---|---|
| Sink, rise, drift | 2.2, 2.4, 0.6 m/s, unchanged | S1084's feel stays. Depth alone makes air count |
| Breath | 40 s, ×3 with Long breath, unchanged | the page's table rests on these |
| Diver's stone | 4 kg, 5 gold, `tool:'stone'`, stacks | the sponge divers' *skandalopetra*; `tool` is already saved |
| With a stone in the bag | down at 3.5 m/s; no drift (it holds you level); up with W at 1.2 m/s | a stone is a commitment |
| Space with a stone | drops one stone (bag −1, a splash of silt) and you rise at 2.4 | the dive's one decision; a dropped stone is gone, not saved |
| Sold at | every port's general store, 6 in stock, restocked with the shop | |

What a breath buys, from the surface, rounded:

| Bed | Unaided: down + up / left on the bed | With a stone | With Long breath and a stone |
|---|---|---|---|
| 8 m | 7 s / 33 s | 6 s / 34 s | 114 s |
| 30 m | 26 s / 14 s | 21 s / 19 s | 99 s |
| 40 m | 35 s / 5 s | 28 s / 12 s | 92 s |

The stone buys about 7 s at the deep's floor: a chest, not a look round. Long breath or Water Breathing turns a dive into a visit, which is why you buy them before you sail (Morrowind's Water Breathing scrolls, bought for the one wreck you meant to reach).

### Dark and cold

| Rule | Value | Why |
|---|---|---|
| Fog colour | 0x1a4a6a at 10 m, falling to a quarter of that by 30 m (linear between) | the shelf looks as it does now. The deep is dusk |
| Fog density | 0.06 at 10 m to 0.10 at 30 m | half-hidden at 8 m instead of 14: you find a wreck by coming on it |
| Light or Night Eye | today's colour and density at any depth | the spells you already have are the answer, not a new item |
| Pearlweed's glow | its `glowRad` ×1.5 below 10 m | a lamp in the dark is what you swim towards |
| Cold below 20 m | one grade colder than the surface's water: the Mark Bitter all year (2), the Gatelands Cold (1), Aurenne nothing (the deep cancels the day's heat) | Climate B's grades and remedies: regeneration ×0.75 at Cold, ×0.5 and stamina capped at 80% at Bitter |
| Depth read | the camera's depth below `SEA_Y`, smoothed over 0.5 s | no flicker as you bob over a ridge |

### The finds

| Find | Rule | Why |
|---|---|---|
| Shelf wrecks | `wreckSpot` unchanged: 2.5 to 8 m, 1 chunk in 16, reefs' wrecks as now | the maiden's three, the navigator's pointer and every placed village and quarter (they exclude a wreck's chunk) keep their places |
| Deep wrecks | new `deepWreckSpot`, its own hash salt: 1 chunk in 128 of those whose middle is past 300 m, the first of nine spots with its bed below −10 | about 700 in the world: one a 3 km crossing. A separate function leaves every shelf exclusion alone |
| The chest's tier | `min(4, worldTierAt + 1)` below 15 m, `+2` below 30 m | the tier steps enemies by place already use. The step is added over the home ring's cap: the ring keeps foes gentle and does not limit a reward |
| The maiden | stays in each island's deepest wreck, now read over shelf and deep together | "deepest" was always the rule. She moves out to 30 to 40 m, which is the prize the deep was made for |
| Whale falls | band 7–10 → 25–40 m at all five points, odds 1 in 800 of chunks past 700 m | back to the depth S1118 drew them at. About 110 in the world (144 today) |
| Villages, arches, quarter | unchanged, plus their bands must also lie within 300 m (the grid) | so a lane never runs down onto the slope |
| Pearl beds | 8 to 10 m only, and within 300 m | #1861 A was set on the shelf; uncapped, every bed would slide onto the slope |
| Reef rocks | a rock whose bed is below −10 is not laid | a reef is a shelf thing; a 30 m pillar reads as a stack |
| Kelp | `bed<-9` filter unchanged | it already stays on the shelf |
| Deep wreck, second form | one deep wreck in four is S1101's Aurenne galleon, upright and reef-grown, in place of `wreckGeo` | the look session's piece. A deep wreck should look like one |

### Charts

| Map | Rule | Why |
|---|---|---|
| World map (`mapPixel`) | water blends to deep over 0 to −8 (it is −7 now), then to a third, darker blue over −8 to −30 | a chart's soundings. Shoals and reefs as now |
| Local map (`drawLocalMap`) | the flat `#3a5a78` becomes three tones: shelf, slope, deep | plan the dive from the minimap. The shoal colour stays on top |

## What it touches

- **Code:** `landH`, the new `seaBedAt` and `atmosphere()` (80); `seaBare` and `getCell`, read only (81); `diveTick`, `deepWreckSpot`, `spawnWreck`'s tier, the whale's, village's, arches' and quarter's spots (85); `seaWrecks`, `maidenWrecks`, `reefOfChunk` (86); `exposureNow`, `pearlBedSpot` (50); `mapPixel`, `drawLocalMap` (83); the stone's item and the ports' stock (14, 22). The water's sheen over the deep (`landWater`, 89) is card F11's to judge on `look_shots`.
- **The Gate Isles** (`wonderIslesSite`, 82) look for a first isle in 8 to 30 m at 250 to 600 m from shore, which now falls on the slope, so the search may pick another line. The deep-work session reruns it and either accepts the new site or reads the old −8 bed for that search. The Storm's search (`stormMeasure`) reads inside 300 m and is checked, not changed.
- **Save:** no new `worldState` key, so nothing for the S242 list or `SS_CHAR_WS`. The stone is a bag item (the character's), and its `tool` field is already saved. The bed, the finds and the loot keys (`wreck:<chunk>:<day>`, a deep wreck `dwreck:<chunk>:<day>`) are keyed by place, as the co-op rules ask.

## The suites

All four extend suites that exist.

| Suite | Sets up | Measures | Pass |
|---|---|---|---|
| `seaseed` +3 | two boots, one at the start and one jumped across the world by `WORLD.enter` | `seaBedAt` at 200 fixed points; build time | identical to 0.01 m; past 700 m all between −41 and −29; within 300 m equal to `landH`'s old −8 blend; grid ≤ 800 ms headless |
| `swimdepth` +4 | a diver at a 35 m point, `g.spin()` | the seconds to the bed with and without a stone; Space with a stone; the breath left at the bed | 14–16 s unaided, 9–10 s with a stone (from the swimmer's line to 0.9 m over the bed); bag −1 and rising at 2.4; breath 0 at the bed within ±2 s of the table |
| `climate` +2 | a diver at 25 m on the Mark in summer, and in the Gatelands | `exposureNow` | Mark grade 2, Gatelands grade 1; at 5 m, the surface's grade |
| `wreck` +4 | the world's wreck walk | count of deep wrecks, a deep chest's tier, the maiden's depth, whale falls' beds | 400–1,100 deep wrecks; tier = min(4, place + 2) below 30 m; each island's maiden below −25; every whale between −40 and −25 |

The fog by depth and the charts are checked once in `tests/tmp/` and judged on the sheets, not kept as suites (basic tests, Michael 20 Oct).

## Sessions

Five, in this order. The first freezes `js/80-world-terrain.js` and `js/85-world-sea.js` for its run.

1. **Deep work: the bed.** `seaBedAt` and its grid, `landH`'s blend, whale falls re-seated, the 300 m test on villages, arches, quarter and pearls, the reef rocks' cap, the Gate Isles rerun. `seaseed`. Then `look_shots --before=origin/main` for the shotlist's views with sea in them, with sheets under `docs/look/s<N>/`.
2. **Systems: dark and cold.** `atmosphere()`'s fog by depth, Light and Night Eye, Pearlweed's glow, `exposureNow`. `climate`.
3. **Systems: the stone and the charts.** The item, the ports' stock, `diveTick`, `mapPixel`, `drawLocalMap`. `swimdepth`.
4. **Systems: finds by depth.** `deepWreckSpot`, the tier step, `seaWrecks` and the maiden. `wreck`.
5. **Look: the deep's floor.** `groundColor` below −12 m (dark silt, scattered stone, no weed), and S1101's galleon as the deep wreck's second form. `look_shots` for any view that shows the open sea.

Sessions 2 to 4 can run in any order once 1 has landed. Session 5 waits on 1.

## The open number

None. This sheet settled what the page left open: the deep wrecks' odds (1 in 128 past 300 m, so the shelf's wrecks and everything keyed off them stay put), the stone's climb (1.2 m/s) and the cold by island. Each is one constant the critic can push on after a playtest.
