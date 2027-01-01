# How each power is earned today

Session 4151, 1 January 2027 (brief 4151). For Michael's note: "We should add quest markers/make this a quest (honestly
should do the same for every power like this one)". Nothing in the game was changed.

**How to read it.** *Steps* means the journal has a stage that sends you to it. *Marks* means the compass and map point at it
(`src/game/questmarks.js`). *Where* is **game** (can be had in ordinary play) or **link** (test links only; `docs/rules/play.md`,
"Only on its links"). A jump-in is `?jump=<id>`. *Seen* says what a headless run of the jump-in showed: the state before, the
thing done to it, the state after. The run put the player on the spot and called what the prompt calls; nobody walked there
or played the fight or puzzle before it.

## The table

| Power | Where | What you do for it | Steps | Marks | Jump-in | Seen |
|---|---|---|---|---|---|---|
| **The Wind’s Run** (sprint) | game | *The Post Is Late*: after the Wind gate, shut the fort’s gates, corner Hodge’s hare and touch the stone (`world/hodge.js:42,45`; `game/harehunt.js:206`) | yes | yes | `hare-stone`, `hodge-rein` | stone: nothing → the run. Steps and the ring fort’s mark on `hodge-rein` |
| The same, second place | game (first act) | Touch the small stone beside the north door once the gate’s light is yours (`world/oldstones.js:21`) | no | no | `act-run` | nothing → the run; no step or mark for it |
| **The Great Jump** | game (first act only) | Climb the tall ruin over the bay and touch the stone on its roof, once the gate’s light is yours (`world/oldstones.js:20`) | no | no | `act-stone` | run → run and great jump; no step or mark for it |
| **The Glide** | game | Touch the milestone at the far end of the old road; it wakes only to one with the run and the great jump (`world/oldstones.js:19`) | no | no | `old-road-top` | both → and the glide |
| **Skating** | game | The stone on the drowned tower at sea. It wants water’s great gate done and the dead drawn to the tower’s foot (`world/seatown-live.js:158`; `world/orla.js:283`) | yes, if you have met Wen or Orla (`game/sitters-errands.js:37`) | yes, with the steps | `sea-town-stone` | nothing → skating. *One More Winter* and its mark on `orla-asleep` |
| **The Water Spout** (jump) | game | The dry fountain on the Coast: wind the gates, lift the stone, heave it over, touch it (`world/coast-fountain-play.js:125`) | no (Orla may mark your map, `world/orla.js:87`) | no | `coast-fountain-last` | nothing → the spout. Orla’s map mark read in the code only |
| **Turning to Water** (dodge) | game | Behind the great falls on the Coast: past what is in the ice, to the stone (`world/coast-scarp-ice-run.js:178`) | no (Orla may mark your map) | no | `coast-ice`, `coast-ice-stone` | nothing → the dodge, from `coast-ice-stone`. The fight before it not played |
| **Still Air** (spell) | game | The Wind gate’s seal, mended or taken (`game/sealgates.js:34`; `game/gatecast.js:244`) | yes | yes | `gate-seal`, `gate-seal-mend` | no spell before the seal, Still Air after |
| **The Spring** (spell) | game | Water’s great gate, under Ironhaven’s lake (`game/sealgates.js:48`; `game/act-two.js:26`) | yes | yes | `gate-water-seal`, `gate-water-mend` | not had before the seal, had after |
| **A horse** | game | Buy one at Hearthwick’s stable, 1200 gold (`world/wickstable.js:22`; `game/horses.js:25`) | no | no | `horse-buy` | the stall’s prompt opens; the purchase read in the code only |
| **Your ship** | game | *The One Tag*: three parts found, a name, the launch (`game/one-tag.js:73`) | yes | yes | `coast-one-tag-yard`, `coast-launch` | steps to Gervase and to the launch, each with its mark; the launch itself, which gives her, read in the code only |
| **The giant hare, on loan** | game | Finish *The Post Is Late*; then she is yours to ride at Hodge’s camp (`game/harehunt.js:224`) | yes (that quest) | yes | `hodge-borrow` | the link opens with the run had; the loan itself read in the code only |
| **The Charge** (sprint) | link | Stone’s gate done, then the stone on the sledge in the iron mine (`world/mark-stones-tunnel.js:80`) | no | no | `mark-stones-charge` | nothing → the charge |
| **The Wall** (guard) | link | Stone’s gate done, then the slab under the slope that slides (`world/mark-stones-wedge.js:66`) | no | no | `mark-stones-wall` | nothing → the wall |
| **The Pillar** (jump with guard) | link | Stone’s gate done, then the stone by the dead beacon (`world/mark-stones-beacon.js:80`) | no | no | `mark-stones-pillar` | nothing → the pillar |
| **The Crack** (heavy blow) | link | Stone’s gate done, then the stone by the ship in the ice (`world/mark-stones-ice.js:122`) | no | no | `mark-stones-crack` | nothing → the crack |
| **The Boulders** (spell) | link | Stone’s gate done, then the lesser stone across the gorge road (`world/mark-stones-gorge.js:94`) | no | no | `mark-stones-boulders` | nothing → the spell |
| **The Ring** (spell) | link | Stone’s great gate, in the Mark (`game/sealgates.js:46`, which has no quest) | no | no | `gate-cast-stone` | the link gives it outright; the seal giving it read in the code only |
| **Blown Apart** (wind’s dodge) | link | A test stone, nowhere in the game yet (`world/oldstones.js:26`) | no | no | `stone-wind-touch` | nothing → the dodge |
| **The schools’ other six**: the Burst, Flight, Left Behind, the Step, Daybreak, the Pane, and what each school does to a weapon | link | No place gives them; the links set them (`game/schools.js:5`; names at `game/earned.js:47`) | no | no | `schools-mix` | the link has the schools set; each power not tried |

Wind and water also have a test stone for the water jump (`stone-water-touch`, seen giving it), which is the fountain’s move.

Not in the table, because they are not earned: swimming, climbing, the roll and the guard are had from the start; diving on
the open sea comes with being there; staff and wand darts come with the weapon. The old healing spell is not given anywhere.

## Those with no steps, the easiest first

"Easiest" means least to build: a place that already stands in the ordinary game, one mark, one or two stages.

1. **The run, at the door stone.** Ronan speaks of the stone only if asked (`game/act-one-talk.js:247`). A step would say:
   the old stone beside the north door has woken; put your hand on it.
2. **The great jump.** As the gate's light is taken a note says "Three stones out in the world have woken"
   (`game/act-one.js:200`) and names none. A step would say: one is on the roof of the tall ruin over the bay, and the way
   up is through its breach.
3. **The glide.** One book tells of a milestone on the old road that "told me cold" (`story/register.js:41`), and a loading line
   says a cold stone waits for something (`ui/loadlines.js:72`). A step would say: the milestone, far out along the old road
   over the bay, and that it wants both the run and the great jump. It would begin when you have both.
4. **Turning to water.** Orla speaks of a place behind the great falls, if you sit with her. A step would say who or what
   sends you there, that the way is a low door behind the falls, and that something is shut in the ice before the stone.
5. **The water spout.** Orla speaks of a fountain that has never run. A step would say: it is the dry fountain in the Coast's
   capital, its water has to be let through by its wheels, and the round stone at its heart then lifts.
6. **The horse.** Nothing outside the stable says one can be bought. A step would say: Hearthwick's stable sells horses, for
   1200 gold. (It is a purchase, so he may not want a quest at all.)
7. **Stone's six, on links only** (the Charge, the Wall, the Pillar, the Crack, the Boulders, the Ring). Each place has its
   own one-line hint once you stand in it. A step would say where in the Mark each stone is, and that none wakes before
   stone's gate (`world/mark-stones-plan.js:6`). They can wait until the Mark leaves its link.
8. **Blown Apart and the schools' other six.** No place gives them, so a step has nothing to point at: the place comes first.

## Noticed beside the brief

- The great jump is given in the first act alone (`world/oldstones.js:14,20`). A character begun on the old road before 28
  December cannot earn it, and so cannot earn the glide either. Read in the code only.
- Skating is listed with steps, but they begin only with Wen or Orla. Someone who climbs the tower without meeting either has
  none; the stone is cold until water's gate is done, and nothing in the journal says why.
