# Foes and bosses: the build sheet

*The systems designer, 30 Nov 2026. Builds Michael's B on #2204; it re-asks nothing. Sessions 1 and 2 of 7 are built (turns, S2839; archers in cover, S2845). This sheet gives the numbers for sessions 3 to 7.*

## What Michael chose

"**Turns, roles, packs that break, bosses in phases** (B)." (29 Nov 2026, on #2204; `docs/decisions.md`, *Foes and bosses*.) The design page is `docs/design/foes-and-bosses.md`, direction B. Its rules hold as written. Where it gave a rule without a number, this sheet sets one and gives the reason.

## Today

**Turns** (`FOE_TURNS`, `foeTurnOpen`, `foeRingStep`, `foeShotOk`) and **archers** (`ARCHER_COVER`, `archerFindCover`, `archerStep`) are built in `74-strikes.js`, as the page wrote them.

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
| Where it goes while waiting | your back arc, 180° ± 40° from where you face, on the 3.5–5 m ring | Elden Ring's wolves: one behind, one in your eye |
| Ring speed | 2.4 m/s, twice the human side-step | A wolf is quick. At 4.4 m that is half a turn round you in about 6 s |
| Behind you at once | at most one flanker | Two behind you and you cannot see either. One is a threat you can read |
| Unseen wind-up | any tell from a foe more than 45° off the camera's forward plays its cue at the tell's start | The view is 75° wide, so 37.5° plus a margin. Every tell is at least `TELL_MIN` 0.45 s, so the cue always comes in time |

### The break (session 4)

| Rule | Value | Why |
|---|---|---|
| The pack | the foes `alertPack` woke together; its size n is counted once, at first alert | So each fall counts |
| Never breaks | n ≤ 2; undead, slimes, constructs, every foe of a gate or a gate's dungeon, any boss | Two is a duel, not a rout. The canon's antibodies do not fear |
| Leader | a Captain; failing one, the highest `maxHp` (ties by id) | The largest, read as health so a scale tweak cannot move it |
| Humans break | the leader falls, or ceil(2n/3) are down | As on the page; a pack of 6 breaks at the fourth down |
| Beasts break | the leader falls, or ceil(n/2) are down | As on the page; a pack of 4 wolves breaks at the second |
| Fleeing | straight away from `targetOf(e)`, turning at most 180°/s; holds no turn and strikes no blow | A rout |
| Flee speed | humans **4.2 m/s** (the open number, below); beasts 6.0 m/s | A wolf outruns you, as a wolf would |
| Struck while fleeing | keeps fleeing; damage as normal | |
| Killed before 30 m | loot, skill use and the death as normal | A kill is a kill |
| Past 30 m from every target | gone: no corpse, no loot | As on the page. 30 m is past a sprint's reach and inside a bow's |
| Below ground (forts, lairs) | runs to the reachable cell farthest from you and cowers there, killable, no blow | A dungeon has no edge to vanish past |
| The camp | a broken pack marks its camp cleared, the same way its last foe's death does today | Kill the captain and the camp is over |
| The words | the narrator line and one of the three cries by people (quest writer's draft, *Foes and Bosses*) | As drafted, word for word, once Michael approves |

The old `canFlee` (one foe, 3 s) stays; the break overrides it while a pack flees.

### Elites (session 5)

| Rule | Value | Why |
|---|---|---|
| Where | tiers 3 and 4 only (`DANGER_LV` 11 and 16), packs of n ≥ 3 | As on the page |
| How many | exactly one per pack, the leader included as a candidate | An elite captain is the harder break, and that is fine |
| Chosen by | the pack's seeded stream, keyed by the camp's or dungeon floor's id, never `Math.random` | The co-op rule: host and friend see the same elite |
| Health / posture | ×1.6 / ×1.25 on the tier's numbers | As on the page. Over a tier-4 foe (×3) that is ×4.8, strong without being a boss |
| Its heavy | the family's `third` move wherever it would roll `heavy`; a family with no third gets its heavy's tell ×0.9 (floored at 0.45 s) and blow ×1.15 | Something new to read, not only more health |
| Loot | one more roll on its place's table | As on the page |
| Saved | nothing: `e.elite` is rolled again from the seed at each spawn | Nothing enters `worldState` |
| Its name and mark | the quest writer's names; the bodies builder's scar and better weapon | Their lanes |

### The phase machine (session 6)

A table, `BOSS_PHASES`, holds the thresholds, the tell multipliers and the added moves. The Faolchú's tick, `tickMasterSlam`, `lairFinish` and `tickDragons` read it. The sea serpent keeps its own.

| Rule | Value | Why |
|---|---|---|
| Thresholds | 100 / 60 / 30% health | As on the page. The Faolchú moves off its 66/33 |
| The rear | 1.2 s, cannot be staggered, then a 4 m ring, rolled through or stepped out of as the slam | A breath you can see coming, on rules you already know |
| The ring's blow | the boss's heavy, ×1.0 | No more than its own heavy |
| Open after it | 1.5 s: no attacks, posture damage ×2 | The reward for reading the rear |
| Tells | ×0.9 a phase (×0.9, then ×0.81), never under `TELL_MIN` 0.45 s | The Faolchú's 0.55 s goes to 0.495, then 0.45 (floored), in place of today's 0.30 |
| Two thresholds in one blow | one transition, to the lower phase | One rear and one opening, never two stacked |
| The bar (`tickBossHud`) | ticks at 60 and 30; a log line at each phase (quest writer's draft) | As on the page |
| Saved | nothing; the phase is read from health on reload | As on the page |

### The masters' and dragons' moves (session 7)

| Move | Phase | Numbers | Why |
|---|---|---|---|
| Master's slam | from 2 (today from 1) | as built; the first slam 2 s after the opening ends | Three acts |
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

~~After session 5, the builder measures a level-6 character against a camp of six at tier 2, using `g.spin` time to kill, against the same fight on main before session 1. The pass is 0.8 to 1.5 times the time, and fewer deaths than before.~~ Replaced on 5 Dec by *The camp's pass mark*, below: Session 2873 found that no bot clears the camp on either build, so the ratio has no number.

The bodies builder owes the archer's 0.7 s draw (S2845's note), the defender's guard stance, a cowering pose for below ground, and the elite's mark. The quest writer's words are drafted and wait on Michael's approval.

## The camp's pass mark (5 Dec, for backlog I's s2168)

**The question the measure left.** Session 2873 ran four bots, with the level-6 reference player (175 health, Blade 20, the heavy kit of `kitTier(6)`, an Iron Sword), against a tier-2 camp of six: a Captain (109), two archers (35) and three Bandits (44). The turns took 25 to 59% off what the fight cost on main before them, in every mode. But no bot cleared the camp in 150 s, or in 300 s going for the archers first, so the 0.8 to 1.5 ratio of time could not be read. The critic's line asks whether a camp of six at its own tier is meant to be cleared by trading blows.

**The answer: no.** Standing in the middle of six and swinging at the nearest one should lose. The brief asks for Elden Ring's shape at Dragonwilds' difficulty, and a world that pushes back. In Elden Ring a camp that is rushed kills you, and one that is read (the archer on the wall first, the leader pulled out, the rest taken at a doorway) falls to a character of its level. Skyrim's camps fall to anyone holding the attack button and drinking potions. That is the click-and-swing fight Michael asked the combat page to leave behind. But the brief also says *not a punishing Souls-like*: a camp at your own tier has to be clearable, by play anyone can learn, at a cost an evening can carry. The camp already has the tools: archers who die in seconds once reached, a Captain whose death breaks the rest (#2253, 4.2 m/s), and turns that hold four of six back in a ring.

**The pass mark.** The builder adds a fifth bot, **played**, to Session 2873's script. It makes the measure:

| Step | What the played bot does | Why |
|---|---|---|
| 1 | sprints to the nearer archer, then the other (the *hunt* bot's opening) | the camp's ranged pressure is the one thing the ring does not hold back |
| 2 | then the Captain, through the ring | his death is the break: the Bandits flee and the camp reads cleared |
| 3 | parries a tell within 3.2 m at its last 0.1 s, then strikes into the opening; blocks when the parry would fall outside the window | the parry bot's timing, with the riposte the combat page built it for |
| 4 | rolls away from the ring when two tells are live within 3.2 m at once | the move the earlier bots never had |

| Bot | Pass | Fail means |
|---|---|---|
| played | clears the camp (all dead, or the break) within **180 s**, spending **1.0 healths or less** (175 damage), in at least **3 of 4** trials (the four fan turns) | the camp is too hard at its tier |
| swing | spends **1.0 healths or more** before the camp is clear, in every trial | the camp can be face-tanked: too easy |
| hunt, block, parry | no mark; recorded beside the played bot, as in S2873 | |

**Why 180 s and 1.0 health.** A full health is what a level-6 player carries, plus about two draughts of Restore Health. A fight that costs one health costs them those draughts, which is a price you notice, and not a reload. Three minutes is a long fight for one camp. An evening (one to three hours, the brief) holds several of them, between the road and a gate. The swing line keeps the other side of it honest: if mashing at the nearest Bandit wins as cheaply, the turns have made the camp a crowd, not a fight.

**If the played bot fails,** the builder turns these, in this order, at tiers 1 and 2 only. Tier 3 and up keep the sheet's numbers, since its elites are what hardens them. Re-measure after each change, and stop at the first that passes:
1. The archers' rest between loosings, 2.1–2.9 s to 3.0–3.6 s. The critic's run found the archers alone take a reference player's health in about 40 s; this makes it about 55 s, and the archers stay the first thing to deal with.
2. `FOE_TURNS.gap` 0.8 to 1.2 s, the time between one blade's turn and the next. This leaves a riposte's length between tells.
3. `FOE_TURNS.melee` 2 to 1 against one target. This is the last resort: it makes a small camp a line of duels, which Michael's B on #2204 did not ask for.

**If the swing bot clears it cheaply,** undo the last step taken. If none was taken, raise the Bandit's blow at tier 2 by 10%, one step of `blowRef`, and measure again.

The measure stays a script in `tests/tmp/`, not a suite (CLAUDE.md: basic tests), and its table goes in the session's devlog. Nothing here is a new number a player would feel without the measure behind it, so no DECISION is raised. A tier step that turns out to need a change outside tiers 1 and 2 would be one.

## The open number

**How fast does a broken human flee?** Your sprint is 4.7 m/s untrained, and a full bar lasts about 7 s at 14 a second.

- **A. 4.2 m/s.** A sprint closes 0.5 m/s, about 3.5 m on one bar. You catch the one who broke nearest, and the rest get away unless you shoot them. *(Recommended)*
- **B. 4.7 m/s.** The same as your sprint, so only a bow or a spell catches one.
- **C. 3.8 m/s.** A jog. You catch every one of them, and the break becomes a chase you always win.

Recommendation: A. The rout should feel won, the brief's first feeling, without becoming a chore of running down every last bandit. Athletics raises your sprint, so a trained runner catches more of them: progression you can feel, the brief's second.
