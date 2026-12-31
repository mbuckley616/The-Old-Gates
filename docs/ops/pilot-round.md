# The pilot round: finish what was left, and see what the new rules cost

**Nothing here has started.** It starts when Michael says so. Best from **1 Jan, 10 pm Central**, when the week's limit resets, to **3 Jan, 6 pm Central**, when the holiday promotion ends; until then use counts half.

Nine drafts were open when the limit ran out on 29 Dec. All nine merge cleanly with main as it was on 30 Dec. One is wholly inside another, so there are eight pieces. **Four are finished and only need landing, three have a red check whose
cause is known, and one is built but not written up.** No new work is started: this is the cheapest way to try the new rule book on real sessions.

## Waiting on Michael
- Nothing now. **3677, one key to trade,** was held for #3686. He answered it on 29 Dec, 20:23 UTC: **A, take them all out** (`docs/decisions.md`). It lands as it is, in its place at the end of the order below.

## Who does what
All on Opus, so that the rule book is the only thing that changed. Six sessions at the most, the lead among them; two of the eight seats stay empty.

| Seat | Pieces | Starts |
|---|---|---|
| Lead | reads the meter, starts the rest, reviews, lands, keeps the table below | first |
| 1 | the finished four: 3674 (with 3669), 3701, 3708, 3677 | **alone, first** |
| 2 | 3695, who you can be | once seat 1 has passed the first look |
| 3 | 3707, the seven captains | the same |
| 4 | 3702, roofs and ledges | the same |
| 5 | 3704, blows that go in | the same |

**The first look.** The rules hook has passed its tests but has not run in a live session. Before seats 2 to 5 start, the lead asks seat 1 which area's rules it was handed and when, and has it run `node tools/usage.mjs`, which has not run in a cloud session either.
If either fails, the round stops there and the lead mends it.

**The order they land in:** 3674, 3701, 3708, 3695, 3707, 3704, 3702; and 3677. 3674 is first because it holds a mend that main needs: by its own count, one who only clicks with a greatsword now wins 8 fights of 10 at the tiltyard, and 1 of 10 with it.
3702 is last because it changes the floors of every region, so its checks should run over all the rest. 3677 and 3707 both change `src/world/mark-mine-folk.js`: whichever is second keeps both sides.

## For every seat
Read `docs/team/helpers.md`, your brief here, and the devlog entry it names. Nothing else of the backlog or the devlog.
- **The branch must still end at the commit named.** If it has moved, another session is at work on it: stop, and tell the lead.
- **Begin on main, then check the branch out**, or you start with the old rule book. Take main in **first** this time, for these branches are up to 143 commits behind; again at the end only if GitHub says it conflicts, or your brief names a piece that has landed since.
- Seats 1 to 3 mark theirs ready. **Seats 4 and 5 leave theirs a draft** and say it is done; the lead marks them ready in their turn.
- **Finish it; do not better it.** Anything else you see goes in your last message, in a line.
- **Stop at about $25** by `node tools/usage.mjs`: push, say what is left, end. (A building session of the baseline came to about $36.)
- No check is loosened to get green. Where a check's number is changed because the game was meant to change, the entry says which, from what to what, and why.

## The briefs

### 1. The finished four
```
Do:        land four pieces that are built, checked and written up. Build nothing.
Each:      take main in; node tests/run.mjs --parse, then the five suites; read the PR's body against its entry; its jump-ins open; mark it ready.
           One at a time, in this order. Do not wait for one to merge before you begin the next.
```
| PR | Branch, ends at | Entry | What to look at |
|---|---|---|---|
| [3674](https://github.com/mbuckley616/The-Old-Gates/pull/3674) a sword's fourth blow, great axes and mauls | `claude/fourth-blow-4077`, `70fbaa170` | 4077, 4078 | The fourth blow stays on its link only, `swing-fourth`: whether every weapon gets one is Michael's to answer on its card. Holds every commit of [3669](https://github.com/mbuckley616/The-Old-Gates/pull/3669): use both cards, and close 3669 as landed with it. Fight the tiltyard with a greatsword by clicking alone: about 1 win in 10 |
| [3701](https://github.com/mbuckley616/The-Old-Gates/pull/3701) the giant's hands | `claude/giant-hands-4074`, `693b858e2` | 4074, the last part | Both it waited for have landed. The body needs a card: `titan-hand`, `titan-fight` |
| [3708](https://github.com/mbuckley616/The-Old-Gates/pull/3708) the boulders and the gorge | `claude/boulders-4100`, `4b9b7ae57` | 4100 | What it waited for has landed. The card is written |
| [3677](https://github.com/mbuckley616/The-Old-Gates/pull/3677) one key to trade | `claude/one-trade-4090`, `e23ebadb9` | 4090 | #3686 is answered, **A: as it is** |

*Done when* each is ready with its suites green, and the lead has the numbers.

### 2. Who you can be: [3695](https://github.com/mbuckley616/The-Old-Gates/pull/3695)
```
Do:        mend one red check, and land it.
Decided:   Michael's C on #3673: man or woman, one of three peoples, a small gift for each.
Branch:    claude/who-you-are-4102, ends at bf1a76f56. Entry: 4102.
Red:       jumps-sea, "a rest takes the levels earned…". It expects magicka of 1.06 after two points of Will and reads 1.17. That is 1.06 × 1.1, the Gatelander's
           gift, which every plain test character now has. The change is meant; the check is out of date.
Mend:      in tests/jumps-sea.test.mjs, hold the figure to the gift as the game gives it, not to a new bare number. Then look for any other check that reads
           magicka's return on a plain character.
Not yours: braids, a row for the face, prices by people. The entry lists them as owed; they stay owed.
Done when: jumps-sea, saves and moments are green; the card is in the body (jump-ins opening and peoples-six; the fifteen greetings are drafts, said so).
```

### 3. The seven captains: [3707](https://github.com/mbuckley616/The-Old-Gates/pull/3707)
```
Do:        give each captain's token a shape of its own, and land it.
Decided:   Michael's A on #3630: win it in a fight, then strike it yourself.
Branch:    claude/adamant-earned-4103, ends at b379af45b (30 Dec). **Its old session woke by itself and finished it before it was stopped,** so what is left is to look
           and to land: main is in, and the red below is mended there (a second ring on Ketil's and Svala's tokens; `smoke` 62 of 62). Also in: the great axe and the maul on the
           breaker's list, the chisel in her own hand, and Osk runs down one who keeps off and shoots. One who only clicks lost 9 of 10 to Svala and to Osk. Entry: 4103.
Red:       smoke, "every item in the game has a shape…": Ketil's token is drawn like Osk's and Svala's like Inga's. They differ in colour only, because the towers'
           signs do (SEVEN, src/world/mark-keep-kit.js): bars twice, peak twice.
Mend:      in src/actors/things.js, the token_ rows. Keep each captain's sign and colour, so that token, flag and tower still agree, and tell the pairs apart by
           something cut or worn into the bone itself. How is yours to decide, at the size the pack shows it.
Not yours: the captains' strength, the anvil's timing, the towers' signs.
Done when: smoke and saves are green, and a picture shows the seven tokens side by side. The body's card stands; its lines are drafts, said so.
```

### 4. Roofs, wall tops and ledges: [3702](https://github.com/mbuckley616/The-Old-Gates/pull/3702)
```
Do:        mend two red checks that the change itself caused, and land it. The only one of the nine with a fault a player would meet.
Decided:   Michael, 29 Dec, on the watch tower: "i phased straight through."
Branch:    claude/tops-everywhere-4085, ends at 2f4541c0e. Entry: 4085.
Red one:   moments-wild, "Greywatch…": thirteen jumps, ten with a pull, climb the tower to 20 m; now two pulls, and the climber is at 0.3 m. Likely something the
           new tops made solid stands in the way up. Find which (src/world/tops.js, called from src/world/regions.js) and leave the climb as it was.
Red two:   jumps, "with a wall at your back the camera comes in…": out on the inn's floor the camera stands 2.9 m behind, and the check asks for 3 or more.
           Likely the same cause: a new top or the raised bounds in src/world/build.js that the camera now meets. Find it; do not move the bound.
Look also: for other climbs with a pull that the change stopped, by the suites that climb.
Not yours: crane arms that swing, things under a metre across, the four fights one can stand above. The entry leaves them as they are.
Done when: both checks pass as they were written; roof-inn, roof-gate, roof-town and mark-watch-top hold; the vale's ten-metre drops still hurt.
```

### 5. A blow that is seen to go in: [3704](https://github.com/mbuckley616/The-Old-Gates/pull/3704)
```
Do:        measure it, write it up, land it. The code is in and all nineteen checks passed; the entry says only "In work".
Branch:    claude/blows-count-4082, ends at 4a8cd68a6. Entry: 4082, yours to write. What asked for it is not written down: say so, and do not guess.
What it is: a great creature's body is asked where it is drawn (src/actors/drawnbody.js), so a blade through a wing, a leg or a flank counts and the air beside
           it does not; the step of a blow goes as far as the skin (src/actors/player.js); game/combat.js asks both.
Measure:   node tools/blows.mjs <jump-in> <kind> 50, and again with OLD=1, for the bear, troll, gargoyle, spider-nest (spider) and faolchu. Then the time a frame
           takes before the troll with and without it, and one fight with each by G.bot, won and lost as on main.
Watch:     3674 and 3695 change combat.js and player.js too. Land after them.
If a number is worse than on main, say so and stop. Do not begin another round of design.
Done when: the table is in the entry, the card is written (one creature, one jump-in, one question), and the suites are green.
```

## What the round is judged by
The lead fills this in from each session's `Usage:` line, and puts it in the closing entry.

| Piece | Seat | Calls | Average context | Most | Cost | Sent back, and why |
|---|---|---|---|---|---|---|
| 3674, 3669, 3701, 3708: checked and landed | Opus | 41 | 156k | 194k | $3.10 | none |
| 3695 who you can be: one check mended | Sonnet | 40 | 127k | 158k | $1.31 | none |
| 3702 roofs: two reds, cause not known | Opus | 72 | 166k | 267k | $6.99 | none |
| 3704 blows: measured, one number mended | Opus | 70 | 181k | 266k | $7.75 | once: two numbers worse than main |
| **New pieces after it** | | | | | | |
| 4116 Markmen as athletes | Opus | 132 | 190k | 266k | $13.99 | once: hips too wide |
| 4117 three small faults | Sonnet | 137 | 177k | 266k | $6.60 | none; two questions to the lead |
| 4118 the giant’s climb | Opus | 89 | 184k | 266k | $8.84 | none |
| 4119 skaters are not grabbed | Sonnet | 76 | 192k | 246k | $3.01 | none |
| 4120 the sword’s held attack | Opus | 74 | 178k | 267k | $6.87 | none |
| 4121 the marks on the ice | Opus | 40 | 178k | 217k | $3.67 | none |
| 4122 the guard check | Sonnet | 62 | 153k | 193k | $2.01 | none |
| 4123 raids, in the cloud | Opus | 57 | 182k | 256k | $5.73 | none |
| 4124 the launch, in the cloud | Opus | 38 | 167k | 254k | $4.94 | none |
| 4125 two code faults | Sonnet | 28 | 142k | 171k | $1.16 | none |

**What it came to (31 Dec 2026, Session 4128).** 956 calls, $75.97, 7.9 cents a call; Opus 10.1 ($61.88, 613 calls), Sonnet 4.1 ($14.09, 343 calls); the baseline's building sessions, 17. 3707 and 3677 were finished by older sessions and only reviewed here.
- **Met:** no seat went past 300,000 tokens, every average is under 200,000, and none was sent back for a rule it had not been given.
- **Not shown:** that a finished piece costs less. The meter went from 90 to 93 over all of it, moves in whole points, and is shared.
- **Sonnet is cheap when the brief is one decided thing in one known place** ($1 to $3). Three faults in one brief, one of them a measurement, cost $6.60, as much as an Opus piece.
- **The lead carried the most:** more than 300,000 tokens at times, which no seat did. A fresh lead for each round, from a short handover.
- **One browser at a time on Michael’s machine was the slowest part:** 45% of the first eleven sessions’ working time went on runs or on waiting for one, and one session waited 68 minutes for a turn. Since 31 Dec Opus’s pieces run in the cloud (his word: "Yes, use the cloud"), each on a machine of its own, and `tools/usage.mjs` works there. Sonnet’s stay on his machine.
- **Cards:** a seat writes its card in the pull request and does not wait for the merge; the lead posts them to the control room once the site is live. The lead forgot this for a day, and twelve went up late.

- **It worked** if no session went past 300,000 tokens of context, the average is under 200,000, a call cost about 12 cents or less (the baseline's building sessions: 17; 26% less is 12), and nothing was sent back for a rule it had not been given.
- **What it cannot show.** Finishing is lighter than building, so a low cost here is not yet a saving. After it, two new pieces from the backlog are built the same way and set beside the baseline. Then the Sonnet trial (`docs/team/sonnet.md`).
- The four scheduled runs stay off throughout.
