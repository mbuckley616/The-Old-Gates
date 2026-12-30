# What the team costs to run: the baseline, 30 Dec 2026

Taken before anything was changed, from data that already existed: the weekly meter's hourly history, GitHub, session transcripts on Michael's machine, and one cloud run's log. No model was run to measure. From here on each session
measures itself with `node tools/usage.mjs` (a script; it costs nothing) and pastes the line into its pull request.

## The week the limit ran out
| | |
|---|---|
| The limit | reset 26 Dec, 04:00 UTC; 99% by 29 Dec, 08:57 UTC: **77 hours of 168** |
| The holiday promotion | 21 Dec to **3 Jan 2027, 4 pm Pacific**: use counts **half** ([Anthropic's page](https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion)) |
| So, at the ordinary weight | that pace lasts about **38 hours**, and filling the week at it needs **77% less**, not the 54% first reported |
| 27 and 28 Dec | 57 points of the meter, 280 sessions landed: 0.20 points each then, **0.41 at the ordinary weight** |
| Sessions at once | at least 51 different ones committed on 28 Dec, 2.7 landings each |
| GitHub, 22 to 29 Dec | 823 pull requests, 808 merged; about 1,384 merges of main into branches; 752 of 1,937 check runs cancelled |

The meter is shared with two other games and with Michael's own chats, and moves in whole points, so a figure for one landing is a high one.

## Where a session's cost goes
**Length.** What a session has read is paid for again at each call. Sixteen local building sessions, 3,446 calls, about $571 at API prices:

| Context a call carried | Of the calls | Of the cost |
|---|---|---|
| under 200,000 tokens | 25% | 14% |
| 200,000 to 400,000 | 42% | 32% |
| over 400,000 | 33% | **54%** |

Re-costed with the context held under 300,000, the same work comes to a third less; under 200,000, only three points better, for twice the interruptions. Nearly all of the gain is in the few longest sessions, some of them the old
game's, and none is in a session that already kept short. The model leaves out what is read again after a compaction.

**The rule book.** About 47,000 tokens, in every call. Slimmed, about 5% of a long session. It was **not** also being opened a second time, as first feared: 2 of 1,857 local transcripts did, and the cloud run did not.

**Reading.** In the building sessions slices of files were 45 to 59% of all text that came back from tools, and suites 13 to 18%. Results over 8,000 characters were 18 to 81% of it. One session looked at `player.js` 153 times and the backlog 123.

**Coordination.** One places run (Session 4056, 29 Dec), about 128 tool calls in 65 minutes:

| | Calls | |
|---|---|---|
| finding out what to do | 28 | Slack 29,000 characters, the backlog's one item 24,000, decisions 16,000, cards 15,000 |
| building, looking, testing | 73 | |
| landing, waiting, cards, Slack | 27 | the last 30 minutes; three waits of 7 to 10 minutes |

It is one run, and a clean one. Those last calls carry the largest context of the session.

**Handing one session a second task.** The Warden's session averaged 272,000 tokens a call over 391 calls, about $63, and was then given another item on top.

## What the changes should save
Estimates, to be replaced by the pilot's figures. The first two are arithmetic on a session like the Warden's; the rest are judgements.

| | Saving |
|---|---|
| Five Opus and three Sonnet, before any rework | 19% |
| The slim rule book | about 5% of what is left |
| Shorter sessions: one task each, the 300,000 cap | 3 to 10% |
| Landing: main taken in once, no waiting for merges | 5 to 10% |
| Reading: search first, long output to a file | 3 to 8% |
| **Together** | **about 31 to 42%, less what Sonnet's rework costs** |

26 to 37% stays the planning figure. It now leans on shorter sessions and cheaper landings, where it first leaned on the rule book being read twice. Past 40% needs a fourth Sonnet seat (six points) and a catalogue of ready pieces.

## A pace that lasts the week
At the ordinary weight, with 20 of the 100 points kept for Michael's chats and the other games:

| Cost of a landing | Landings a week | A day |
|---|---|---|
| as on 27 and 28 Dec | 197 | 28 |
| 26% less | 266 | 38 |
| 37% less | 312 | 45 |
| 50% less | 393 | 56 |

27 and 28 Dec landed 140 a day. **No saving on this page makes that pace last a week; fewer sessions at once does.** A lead and seven workers at 2.7 landings each is about 19 a day, inside every row.
The eleven scheduled runs a day there were before the pause would take about 31 points a week of the 80, so how often they run is settled with Michael before they are resumed.

**The rule for a round:** before starting one, the lead reads the meter (`get_usage`, free). If the share of the limit used is over the share of the week gone by more than ten points, no new round starts.

## The order from here
1. **The pilot.** One round on the new rule book and briefs, all on Opus. Best on 2 or 3 Jan: the limit resets on 2 Jan at 04:00 UTC and use still counts half for the first 44 hours. *Done when* each session's `Usage:` line is in its pull request and the round is set beside
   this page **in dollars, not points**, because the points change weight on 3 Jan.
2. **The Sonnet trial** (`docs/team/sonnet.md`). *Done when* cost per accepted piece is known for both models, review and rework included.
3. **A catalogue of ready pieces:** what each kit holds, a picture and a call for each. *Done when* a dressing brief can be written from it alone. This is what lets Sonnet take more.
4. **The seats and the scheduled runs** are looked at again with Michael, on those figures.
