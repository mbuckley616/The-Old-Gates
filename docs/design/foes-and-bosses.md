# Foes and bosses: packs that fight as one, bosses in three phases

*The systems designer, 29 Nov 2026. A proposal, not a spec.*

## The problem in Michael's words

Backlog L11, *Foes and bosses* (OG-130): "a visual rule per family, six telegraphs (a body wind-up, a flash before a heavy, a ground ring for an area attack, a lean into the swing, a sound for an unblockable, a glow for a projectile), packs that flank, archers who hit and fall back, defenders behind cover; three bosses in three phases (the Faolchú with sigil-scarred limbs, a Sigil Guardian of bound stone, Varek as a later fight, the quest writer's call); elites and stronger kinds in harsher places, as enemies-by-place wants. No summoned reinforcements."

The telegraphs are built (#1278 B, S2095, #1522 B). Left: how foes fight *together*, and how a boss fight changes as it goes. Combat B gave every family its moves; nothing decides who uses them when.

## Today

Every foe fights alone. Outdoors `tickZoneEnemies` (`42-zone-enemies.js`) spreads an alerted pack round you (S135, `e._flank`) and `alertPack` wakes its neighbours; in a dungeon the loop in `90-main.js` paths each foe on the cell grid. Any foe in its `foeReach` with its cooldown spent winds up, so four wolves can all be in their tell at once. Archers (`/Archer|Slinger/`) keep 6–13 m and back off when you close, shooting flat every 2.2–3 s (`fireZoneArrow`); a dungeon's ranged foes (Phantom, Wraith, the Fire Elemental) hold at 3–5 m. The Shieldbearer and a Captain hold a frontal guard (`shieldUp`). Nobody takes cover or flees.

Bosses are three separate builds. The Faolchú has a phase table in `BOSSES` (100/66/33%, its tell ×1, ×0.85, ×0.55, the lesser Faolchús shed, the Caor fireball). A lair's master (`lairFinish`) is the deepest foe at ×3 health with the slam every 8–10 s from the first second (`tickMasterSlam`); a lair's dragon is ×6 with its breath every 5.5–7.5 s (`dragonBreath`). A finding: the Faolchú's third phase runs its 0.55 s tell at ×0.55, 0.30 s, under combat B's floor of 0.45 s (`TELL_MIN`). Every direction fixes that first.

## Directions

### A. Turns alone

**The loop.** Four bandits stop being four wind-ups at once. Two come at you; the others circle and step in when one backs out. A pack is a longer fight, not a sudden death.

**The rules.** At most **2 melee foes** may be in a wind-up, strike or recovery against one target at a time; the rest hold a ring at **3.5–5 m**, side-stepping at 1.2 m/s and facing you. A turn ends 0.6 s after its blow's recovery and passes to the foe that has waited longest (ties by id, so a host and a friend see one order). A foe you strike takes a free turn at once, so hitting a waiting one draws it in. Ranged foes: **2 shooting**, loosings at least **0.8 s apart**, so each arrow can be blocked on its own. Turns are counted per target through `targetOf(e)`: six foes against two players is three on each.

Elden Ring's camps close on you, but rarely more than two swing in one breath. Skyrim has no such rule, which is why its players back into doorways.

**Touches and cost.** One function, `foeTurn(e)`, read by both wind-up checks; the ring beside S135's spread; nothing saved. Two ordinary sessions, one suite (`packturns`).

### B. Turns, roles, a pack that breaks, and one phase machine for every boss *(recommended)*

**The loop.** A camp is a shape you read before you go in: two archers on the rocks, a shieldbearer before them, three blades, a captain. Take the archers through the trees, break the shield, or kill the captain and watch the rest run. A boss fight has three acts with a breath between them.

**Turns.** A's rules, as written.

**Roles**, by what a foe carries, not by a new list of kinds:

| Role | Who | What it does |
|---|---|---|
| Blade | everyone else | takes melee turns (A) |
| Archer | Bandit Archer, Slinger, the gates' ranged | shoots from **8–20 m**; within 6 m backs off at ×1.2 its walk for 3 s, then draws a knife and takes a melee turn. Stands at the edge of the nearest solid within 8 m that breaks your line (a tree, rock or wall; in a gate a pillar or jamb), steps out for the 0.7 s draw, back after it looses |
| Defender | Shieldbearer, Captain | stands between you and the nearest archer within 10 m, guard up; takes a melee turn only within 2 m. Breaking its guard (as built) opens the archer |
| Leader | a Captain; in a beast pack its largest | its fall is the pack's break (below) |
| Flanker | beasts | waiting, a wolf circles to your back; a blow from outside your view always starts with a sound at its wind-up, so none is silent |

**A pack that breaks.** A human pack breaks when its leader falls or two in three are down; a beast pack when its largest falls or half are down. Those left flee past 30 m and are gone, with nothing to loot. Undead, slimes, constructs and every foe of a gate never break: the canon's antibodies are the world's immune response, and do not fear. Oblivion and Skyrim give each actor a confidence that sends it running; counting it for the pack makes a rout, not one bandit jogging in circles.

**Elites by place.** In tier 3 and tier 4 places (`DANGER_LV` 11 and 16, `enemies-by-place-build.md`), one foe in a pack of three or more is an elite, chosen on its seeded stream (`e.rng`, `keyFoe`): ×1.6 health, ×1.25 posture, its family's third move whenever it would roll a heavy, a name from the quest writer, and one more roll on its place's table. The bodies builder marks it (a scar, a better weapon).

**One phase machine.** Every boss reads one table: the Faolchú, a lair's master and a lair's dragon (the serpent keeps its own). Three phases at **100 / 60 / 30%** health. At each change the boss rears for 1.2 s and strikes a 4 m ring (the slam's rules: roll or step out), then stands open for **1.5 s** at ×2 posture damage, the moment to hit hardest. Each phase adds one move and runs its tells ×0.9, never under 0.45 s.

| Boss | Phase 1 | Phase 2 adds | Phase 3 adds |
|---|---|---|---|
| The Faolchú | bite, lunge | the lesser Faolchús shed (built; extruded, the canon's word, not summoned) | the Caor fireball (built), embers |
| A lair's master | its beast's moves | the slam (built; today from the first second) | a charge across the room: 8 m, a 0.9 s tell, its line on the floor |
| A lair's dragon | bite, a tail sweep at its back | the breath (built; today from the start) | the breath swept through 90° |

The boss bar (`tickBossHud`) marks 60 and 30. Nothing about a phase is saved.

**What it touches.** `foeTurn`; the archer's branch and `fireZoneArrow`; `alertPack` and `killZoneEnemy` (the break); one `BOSS_PHASES` read by the Faolchú's tick, `tickMasterSlam`, `lairFinish` and `tickDragons`; `tickBossHud`. An elite is a flag on a keyed foe; nothing enters `worldState`, `SS` or the S242 list.

**Conflicts.** Turns make fights easier, roles and elites harder; the builder measures a level-6 character against a camp of six before and after. The arena's bouts are one against one and untouched.

**Cost.** Seven ordinary systems sessions (turns; archers; defenders and flankers; the break; elites; the phase machine; the masters' and dragons' moves), one for the bodies builder, one quest-writer run for the names. Suites: `packturns`, `archercover`, `packbreak`, `bossphases`.

### C. B, plus the guardians

B, and a Sigil Guardian of bound stone in the ring chamber of each great gate, one by school (Tine's burns its floor, Uisce's floods its ring, Cloch's drops stone, Scáth's puts out the light, Solas's blinds, Gaoth's throws you), on B's phase machine. It is OG-130's drawn fight and gives every great gate an end you remember, but it needs F5's spaces, six bodies, six hazards and the canon's word on what a guardian is: a deep-work card on top of B, about fourteen sessions across four lanes.

## Recommendation

**B.** The brief's third feeling: the parry and the roll work one to one, and turns and roles carry them into a fight with five, where today they collapse into a doorway. The break gives the first feeling a small, honest piece (kill the captain and the camp is over), and elites make the harsher tiers harsher by more than numbers. The phase machine is one session because the Faolchú has one already. C is right later, as its own card, once F5's gates are spaces and the canon names what stands at their heart.

## What must be true first

Nothing waits: the resolver, `targetOf`, the tiers and the tells are built. The Faolchú's 0.30 s tell can be fixed now as a section I item whatever is chosen. C waits on F5 and the canon.

## Not asked

Varek as a fight is the quest writer's, as OG-130 says. A foe that yields and can be spared is a real decision but a quest system, with the crime code behind it: its own page. A boss's health with a friend in the world waits for co-op. No new kinds of foe and no reinforcements.
