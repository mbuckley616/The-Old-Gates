# Foes and bosses: the build sheet

*The systems designer, 30 Nov 2026. Builds Michael's B on #2204; it re-asks nothing. Sessions 1 and 2 of 7 are built (turns, S2839; archers in cover, S2845). This sheet gives the numbers for sessions 3 to 7.*

## What Michael chose

"**Turns, roles, packs that break, bosses in phases** (B)." (29 Nov 2026, on #2204; `docs/decisions.md`, *Foes and bosses*.) The design page is `docs/design/foes-and-bosses.md`, direction B. Its rules hold as written. Where it gave a rule without a number, this sheet sets one and gives the reason.

## Today

**Turns** are built (`FOE_TURNS`, `foeTurnOpen`, `foeTurnTake`, `foeRingStep`, `foeShotOk` in `74-strikes.js`). Two melee foes at a time fight one target, through `targetOf`. The rest wait on a 3.5 to 5 m ring and side-step at 1.2 m/s. At most two shoot at once, 0.8 s apart. **Archers** are built too (`ARCHER_COVER`, `archerFindCover`, `archerStep`). They shoot from 8 to 20 m behind a solid within 8 m, step out for a 0.7 s draw, back off inside 6 m, and draw a knife after 3 s.

Everything else is still as the design page found it:
- The Shieldbearer and the Captain keep `shieldUp` but stand wherever the chase takes them.
- Beasts spread round you by S135's `e._flank` angle, fixed once per foe.
- `alertPack` wakes neighbours, and nothing ever sends a pack away. The dungeon's `canFlee` (90-main.js) runs one foe for 3 s below 30% health.
- The Faolchú has its own phase table in `BOSSES` (100/66/33%, tells ×1, ×0.85, ×0.55). A lair's master slams every 8 to 10 s from the first second (`tickMasterSlam`: `SLAM_TELL` 0.9, `SLAM_R` 3). A lair's dragon breathes every 5.5 to 7.5 s from the start (`dragonBreath`: 10 m, ±0.45 rad, a 0.9 s draw).

`dragonBreath` decides its hit inside a `setTimeout` and rolls its next breath on `Math.random`. That breaks two of CLAUDE.md's rules: a dropped frame or a pause must not change an outcome, and an outcome comes from a seeded stream. Session 7 fixes both.

## The numbers

### Defenders (session 3)

| Rule | Value | Why |
|---|---|---|
| Who | `shieldUp` foes: Shieldbearer, Captain | As on the page: the role comes from what a foe carries |
| Whom it guards | the nearest archer of its pack within 10 m; one defender per archer | Two defenders on one archer makes a wall you cannot get past; one gives you a door |
| Where it stands | on the line from the archer to you, min(4 m, half the distance) out from the archer | Close enough that the archer is behind it, far enough that you meet the shield before the bow |
| Re-picks its spot | every 0.5 s, at its walk | Fast enough to follow you round, slow enough that you can outpace it with a sprint |
| Takes a melee turn | only with you within 2 m, through `foeTurnOpen` as any blade | It holds ground; it does not chase |
| Guard broken (posture, as built) | 1.5 s stagger, then a plain blade for 6 s | 6 s is two of the archer's draws: the opening the page promises |
| No archer within 10 m | a plain blade with its guard up | As today |

### Flankers (session 3)

| Rule | Value | Why |
|---|---|---|
| Who | beasts (`shape` quadruped or the beast families) | As on the page |
| Where it goes while waiting | your back arc, 180° ± 40° from where you face, on the 3.5–5 m ring | Elden Ring's wolves: one circles behind while one holds your eye |
| Ring speed | 2.4 m/s, twice the human side-step | A wolf is quick. At 4.4 m that is half a turn round you in about 6 s |
| Behind you at once | at most one flanker | Two behind you and you cannot see either. One is a threat you can read |
| Unseen wind-up | any tell from a foe more than 45° off the camera's forward plays its cue at the tell's start | The view is 75° wide, so 37.5° plus a margin. Every tell is at least `TELL_MIN` 0.45 s, so the cue always comes in time |

The cue rule is for every family, not beasts alone: a bandit behind you is heard as well.

### The break (session 4)

| Rule | Value | Why |
|---|---|---|
| The pack | the foes `alertPack` woke together; its size n is counted once, at first alert | A count taken at the start means each one who falls counts toward the break |
| Never breaks | n ≤ 2; undead, slimes, constructs, every foe of a gate or a gate's dungeon, any boss | Two is a duel, not a rout. The canon's antibodies do not fear |
| Leader | a Captain; failing one, the highest `maxHp` (ties by id) | For beasts the largest, as on the page, read as the most health so a scale tweak cannot change it |
| Humans break | the leader falls, or ceil(2n/3) are down | As on the page; a pack of 6 breaks at the fourth down |
| Beasts break | the leader falls, or ceil(n/2) are down | As on the page; a pack of 4 wolves breaks at the second |
| Fleeing | straight away from `targetOf(e)`, turning at most 180°/s; holds no turn and strikes no blow | A rout, not a retreat that turns and fights |
| Flee speed | humans **4.2 m/s** (the open number, below); beasts 6.0 m/s | A wolf outruns you, as a wolf would |
| Struck while fleeing | keeps fleeing; damage as normal | Hitting one does not turn it back into a fight |
| Killed before 30 m | loot, skill use and the death as normal | A kill is a kill |
| Past 30 m from every target | gone: no corpse, no loot | As on the page. 30 m is past a sprint's reach and inside a bow's |
| Below ground (forts, lairs) | runs to the reachable cell farthest from you and cowers there, killable, no blow | A dungeon has no edge to vanish past |
| The camp | a broken pack marks its camp cleared, the same way its last foe's death does today | Killing the captain ends the camp. That is the page's honest piece of the first feeling |
| The words | the narrator line and one of the three cries by people (quest writer's draft, *Foes and Bosses*) | As drafted, word for word, once Michael approves |

The old `canFlee` stays as it is. It belongs to one foe and runs out after 3 s. The break supersedes it only while a pack is fleeing.

### Elites (session 5)

| Rule | Value | Why |
|---|---|---|
| Where | tiers 3 and 4 only (`DANGER_LV` 11 and 16), packs of n ≥ 3 | As on the page |
| How many | exactly one per pack, the leader included as a candidate | An elite captain is the harder break, and that is fine |
| Chosen by | the pack's seeded stream, keyed by the camp's or dungeon floor's id, never `Math.random` | The co-op rule: host and friend see the same elite |
| Health / posture | ×1.6 / ×1.25 on the tier's numbers | As on the page. Over a tier-4 foe (×3) that is ×4.8, strong without being a boss |
| Its heavy | the family's `third` move wherever it would roll `heavy`; a family with no third gets its heavy's tell ×0.9 (floored at 0.45 s) and blow ×1.15 | Every elite gets something new to read, not only more health |
| Loot | one more roll on its place's table | As on the page |
| Saved | nothing: `e.elite` is rolled again from the seed at each spawn | Nothing enters `worldState` |
| Its name and mark | the quest writer's names; the bodies builder's scar and better weapon | Their lanes |

### The phase machine (session 6)

A table, `BOSS_PHASES`, holds the thresholds, the tell multipliers and the added moves. The Faolchú's tick, `tickMasterSlam`, `lairFinish` and `tickDragons` read it. The sea serpent keeps its own.

| Rule | Value | Why |
|---|---|---|
| Thresholds | 100 / 60 / 30% health | As on the page. The Faolchú moves off its 66/33 |
| The rear | 1.2 s, cannot be staggered, then a 4 m ring, rolled through or stepped out of as the slam | A breath you can see coming, on rules you already know |
| The ring's blow | the boss's heavy, ×1.0 | It should hurt, but not more than its own heavy |
| Open after it | 1.5 s: no attacks, posture damage ×2 | The reward for reading the rear |
| Tells | ×0.9 a phase (×0.9, then ×0.81), never under `TELL_MIN` 0.45 s | The Faolchú's 0.55 s goes to 0.495, then 0.45 (floored), in place of today's 0.30 |
| Two thresholds in one blow | one transition, to the lower phase | One rear and one opening, never two stacked |
| The bar (`tickBossHud`) | ticks at 60 and 30; a log line at each phase (quest writer's draft) | As on the page |
| Saved | nothing; the phase is read from health on reload | As on the page |

### The masters' and dragons' moves (session 7)

| Move | Phase | Numbers | Why |
|---|---|---|---|
| Master's slam | from 2 (today from 1) | as built; the first slam 2 s after the opening ends | Phase 1 is its beast alone, so the fight has three acts |
| Master's charge | 3 | a 0.9 s tell with its line on the floor, 8 m × 1.2 m; crosses it in 0.6 s; heavy ×1.3; every 12–15 s, never within 3 s of a slam; a charge stopped by a solid stuns it 1.5 s | A line you step off. The wall stun rewards standing before stone, as in Monster Hunter |
| Dragon's tail sweep | 1 | you within 5 m in its back 120°; 0.7 s tell; heavy ×1.25, knocked 2 m; at most every 4 s | Its back is no longer the safe place |
| Dragon's breath | from 2 (today from the start) | as built: 10 m, ±0.45 rad, 0.9 s draw, 5.5–7.5 s | As on the page |
| The swept breath | 3 | after the draw, the cone sweeps 90° (−45° to +45°) over 1.2 s; it hits once at most | Rolled through, or outrun to its far side |
| The breath's clock | all | hit decided on `playClockS`, not a `setTimeout`; next breath on `e.rng` | The dropped-frame and seeded-stream rules |

## What it touches

- **Functions:** `foeRingStep` and `foeTurnOpen` (defenders and flankers); `alertPack`, `killZoneEnemy`, the dungeon chase in `90-main.js`, and the camp's clear (the break); `keyFoe`, `buildZoneEnemy` and the attack table's `heavy`/`third` pick (elites); `BOSSES`, the Faolchú's tick, `tickMasterSlam`, `lairFinish`, `tickDragons`, `dragonBreath` and `tickBossHud` (phases); the tell's sound cue (`telegraphPulse`'s caller).
- **`worldState`:** no new key. The camp's clear reuses the world's existing record (`worldState.camps` and the roads' clears), so a broken camp is the world's state, not the character's. `worldState.masters` is unchanged. Nothing is added to the S242 list or to `SS_CHAR_WS`.
- **Co-op rules:** every count is per target through `targetOf` (a pack fighting two players breaks by its own count, once); elites come from a seeded stream; the breath comes off the timer. Nothing relies on the pause.
- **UI:** the boss bar's two ticks. No new panel.

## The suites

| Rule | Suite | Sets up | Measures | Passes when |
|---|---|---|---|---|
| Defenders, flankers | `packturns` (extend) | a Captain and an archer 14 m off; four wolves | the Captain's distance from the line; wolves behind you; cues from behind | Captain within 1 m of its spot in ≥ 90% of samples; never two wolves in the back arc; every tell from > 45° off cued |
| The break | `packbreak` (new) | six Bandits with a Captain; four wolves; six skeletons | kill the Captain; kill 2 of 4 wolves; kill 4 skeletons | the Bandits flee and are gone past 30 m and the camp reads cleared; the wolves flee at 6 m/s; the skeletons fight on |
| Elites | `packbreak` | a tier-3 and a tier-1 pack of four, twice with one seed | the elite's flag, health and heavy | one elite at tier 3, the same foe both times, ×1.6 health; none at tier 1 |
| Phases | `bossphases` (new) | the Faolchú, a master, a dragon, health set by the test | phase, the rear, the opening, tells | phase 2 at ≤ 60%, 3 at ≤ 30%; one rear at a two-threshold blow; posture ×2 for 1.5 s; no tell under 0.45 s |
| The moves | `masterslam` (extend) | a master and a dragon at phase 1 and 3 | which moves fire | no slam or breath in phase 1; a charge and a swept breath in phase 3; the breath's hit unchanged with a 150 ms frame |

## Sessions

Five ordinary systems sessions, in the page's order: (3) defenders and flankers, (4) the break, (5) elites, (6) the phase machine, (7) the masters' and dragons' moves.

After session 5, the builder measures a level-6 character against a camp of six at tier 2, using `g.spin` time to kill, against the same fight on main before session 1. The pass is 0.8 to 1.5 times the time, and fewer deaths than before. Turns make fights easier, while roles and elites make them harder. The measure checks that they come out near even.

The bodies builder owes the archer's 0.7 s draw (S2845's note), the defender's guard stance, a cowering pose for below ground, and the elite's mark. The quest writer's words are drafted and wait on Michael's approval.

## The open number

**How fast does a broken human flee?** Your sprint is 4.7 m/s untrained, and a full bar lasts about 7 s at 14 a second.

- **A. 4.2 m/s.** A sprint closes 0.5 m/s, about 3.5 m on one bar. You catch the one who broke nearest, and the rest get away unless you shoot them. *(Recommended)*
- **B. 4.7 m/s.** The same as your sprint, so only a bow or a spell catches one.
- **C. 3.8 m/s.** A jog. You catch every one of them, and the break becomes a chase you always win.

Recommendation: A. The rout should feel won, the brief's first feeling, without becoming a chore of running down every last bandit. Athletics raises your sprint, so a trained runner catches more of them: progression you can feel, the brief's second.
