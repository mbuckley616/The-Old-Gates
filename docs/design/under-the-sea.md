# Under the sea: air, depth and currents

*The designer, 1 Dec 2026. A proposal: nothing here is a spec until `docs/decisions.md` carries a `Michael:` line under it. Backlog L10, OG-125.*

## The problem in Michael's words

The backlog's note (L10, *Under the sea*, from OG-125) lists the places, from drowned arches to "the Abyss at the end (the Root)", and then: "**Air, currents and depth as the risks; Water Breathing and a breathing draught as the gear, never a rebreather or a brass suit.**"

The places are built (prototypes in Sessions 1100–1120; the whale fall, arches, village and quarter in the game in Sessions 2170–2208). The risks are not. This page is about the risks.

## Today

The open sea is one flat plain. `rawH` (`80-world-terrain.js`) blends every sea point toward −8 m, so 109,931 of 121,663 sea chunks have their middle 8 to 9 m down and none is deeper than 9 (S2170's count). Diving is `diveTick` (`85-world-sea.js`, and `roomWaterTick` for Aurenne's grotto). You sink at 2.2 m/s (look down, hold W), rise at 2.4 and drift up at 0.6. Breath lasts `BREATH_S` 40 s (`breathSecs()`, three times that with Long breath at Athletics 50). After that you lose 6 health a second. Water Breathing (spell, 60/120/240 s; or Pearlweed's draught, 60 s × strength) and the torn Uisce gate (`gateGift('uisce')`) stop the clock. The underwater fog is a fixed blue (density 0.06, half-hidden at about 14 m). Nothing changes with depth and nothing under the surface moves; the tidal races (`raceSet`, S2636) push ships only.

So the bed is 3.6 s down and 3.3 s up, and 33 of the 40 s are free: air never runs out unless you forget it, and Water Breathing (250 to 900 gold) saves nothing. Every place drawn at its own depth was lifted to 8 m (the whale from 31 m, the galleon from 25.8, the quarter's church from 23). Michael's A on #1861 put the deep pearls "in the deepest water there is, 8 m or more" rather than cut a trench for them; that was the pearls' call, and this page asks about the whole sea.

## Direction A: air that counts on the shelf

**The loop.** The sea stays 8 m deep. Air is spent going *in*, not going down. A wreck's chest moves inside the hull, under its deck, 6 to 10 m in from the break. A drowned cottage's chest goes behind its door. The `seaSolSpan` roof rule from S2220 already makes stone overhead a ceiling. A diver who swims 10 m into a hold at 1.6 m/s spends 12 to 15 s of the 40 getting in and out. One wreck in three keeps an air pocket under its upturned stern (seeded by the wreck's key), and the pocket refills breath at the surface's rate (full in 4 s).

**Touches and cost.** `wreckSpot`, `spawnSunkenVillage` and `diveTick` (85); no new `worldState` key. Two systems sessions and one look session to open the holds. Nothing is displaced, and nothing is done for Water Breathing or the Root.

## Direction B: a sea with a deep *(recommended)*

**The loop.** Near land the sea stays as it is; further out the bed falls away, and depth is what you plan around. The shelf's wrecks, arches and pearl beds stay within your own breath. The deep is dark and cold, and a 40 s breath reaches its floor with seconds to spare; Long breath, a diver's stone or Water Breathing make it yours, and what lies there is worth more.

**The bed.** The bed depends on how far a point is from land. That distance is worked out once per seed on the cell grid, the way `routeWorld` fills `RVG`, so a chunk's depth never depends on what has loaded (S533's rule).

| From land | Bed | Why |
|---|---|---|
| 0 to 300 m | as today, the blend to −8 | every port, reef, race, wreck, arch, village and pearl bed built so far lies here and stays put (#1861 A stands) |
| 300 to 700 m | the slope, −8 to −30, smoothstep | a slope you can see falling away into blue from the shelf's edge |
| past 700 m | the deep, −30 to −40, low noise at 400 m | 40 m is the edge of an unaided breath (below) |

**What a breath buys.** Sinking at 2.2 m/s and rising at 2.4 m/s:

| Bed | Down + up | On the bed with 40 s | With Long breath (120 s) |
|---|---|---|---|
| 8 m (shelf) | 7 s | 33 s | 113 s |
| 30 m (deep's edge) | 26 s | 14 s | 94 s |
| 40 m (deep's floor) | 35 s | 5 s | 85 s |

At 30 m an unaided diver gets one look and one chest; at 40 m, a touch and a turn for home. The Greek sponge divers' *skandalopetra* is the gear the note allows.

**The diver's stone.** A 4 kg stone on a cord, 5 gold at the ports. In the bag it sinks you at 3.5 m/s (30 m in 8.6 s); Space drops it, and it is gone. A bag item, the character's.

**Depth's other two costs.** Both reuse systems that exist.
- *Dark.* From 10 m to 30 m the underwater fog's colour falls to a quarter of its brightness and its density rises from 0.06 to 0.10 (half-hidden at 8 m instead of 14). Light and Night Eye give back today's sight. Pearlweed's glow reads from further off.
- *Cold.* Below 20 m, `exposureNow` counts one band colder. The Mark's deep is Bitter, the Gatelands' is Cold, and Aurenne's is mild. Climate B's warmth and Resist Cold answer it. No new rule.

**What the deep holds.**

| Find | Where | Rule |
|---|---|---|
| Wrecks | `wreckSpot`'s band widens from 2.5–8 m to 2.5–35 m | the chest is one tier up below 15 m and two below 30 m, the same tier steps as enemies by place |
| Whale falls | moved to the deep, 25–35 m | the depth they were drawn at (S1118) |
| The galleon wreck | the deep only | S1101's 25.8 m Aurenne galleon, as drawn |
| Pearl beds, reefs, races, arches, villages | the shelf, unchanged | #1861 A; races and reefs need the shelf's bed |

**Charts.** The local and world maps shade the sea by depth, shelf pale to deep dark, as a chart's soundings do, so a dive can be planned.

**What it touches.** `rawH` and `placeH` (80), with the new distance grid built once per seed. `diveTick` (85) for the stone. The underwater branch of `atmosphere()` (80) for fog by depth. `exposureNow` (50). `wreckSpot`, `whaleFallSpot` and the chest's tier (85). `spawnSeaHerbs`' `bed<-9` filter, so kelp stays on the shelf. `drawLocalMap` and `mapPixel` (83). The water's sheen over the deep (`landWater`, 89) is card F11's to judge with `look_shots`. No new `worldState` key. The bed is seeded by place, so co-op needs nothing.

**What it displaces.** Nothing built: grounding only cares about shallow water.

**Cost.** Five sessions:
1. One deep-work session for the bed: the distance grid, re-seating every undersea spawn by place, and checking the coast views with `look_shots`.
2. Three systems sessions: dark and cold by depth; the stone and the chart's shading; finds by depth.
3. One look session to dress the deep's floor: dark silt, scattered stone, no kelp.

## Direction C: B, plus currents and the Abyss

As B, and the sea moves under you, and the end is reached the way the canon says.
- **Currents under water.** A tidal race carries a diver at 60% of its surface set (`raceSet` read at depth), so a slack-water dive (0, 6, 12 or 18h) is the safe one.
- **Sea caves with air.** S1103's cave in the game: a mouth 9 m down, a tunnel rising 30 m to a pocket of air, the tide through it at 1.2 m/s, in on the flood and out on the ebb (`isTideOut`).
- **The Abyss.** The Root's door moves from its islet to a trench floor 80 m down (36 s unaided), reached "by ship and Water Breathing", as §8.3 has it.

**Cost.** Nine sessions: B's five, one for currents, a look and a systems session for the caves, and one for the Root's descent with the quest writer.

## Recommendation

**B.** It is the smallest change that turns the note's risks into decisions: air becomes a budget against depth, and Water Breathing, Long breath and Resist Cold become things you want before you sail out. The places drawn at 25 to 31 m go back to their depths, everything on the shelf stays (#1861 included), and no `worldState` key is added. A keeps the sea a pond. C's Root moves the main quest's last door, which belongs with the quest writer's unapproved Act III pieces; its currents can follow B.

## What must be true first

- No FREEZE on `80-world-terrain.js` when the bed is taken; the coast sessions (S2861–2884) touch the shelf, not the open sea.
- Michael's A on #419 (the water by island) stands; depth only darkens it, judged on card F11.

## Not asked

- **Pressure and the bends.** Punishing and unseen; the brief rules out a punishing Souls-like.
- **Foes of the deep.** #1954's sea creatures by habitat, later.
- **The lit gates under the sea.** Card F5's and the Mouth's.
