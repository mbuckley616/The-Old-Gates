# Sonnet's seats: building what has been decided

The place finisher, the quest builder and the tester read this at the start of a run that has a brief. **When is a piece not yours?** "What it may be given" and "It stops" below say it.

**Provisional** (Michael, 30 Dec 2026): five Opus and three Sonnet to begin with, looked at again as Sonnet proves itself and the catalogue of ready pieces grows. Opus decides how the game looks, moves, sounds, is laid out and plays. Sonnet builds what
has been decided in enough detail to be built, and decides nothing a player would see, hear or feel.

## What it may be given
| Sonnet | Always Opus |
|---|---|
| dressing a place from a plan that gives the pieces and where they stand | a new shape, creature, face, garment, texture or effect |
| a room or a house from a kit, to a drawn plan | where things stand in a place, and what one sees first |
| wiring: a mark, a row, a shop's stock, a chest, a jump-in, a page in a style that exists | animation and the feel of a blow, sound and music |
| a mend whose cause is known; a red check; a measured slowness with a named cause | a new system, the save, the renderer, loading |
| checks, tools, audits, tidying | an encounter, a rule, a price, a line of talk, a name |

## When a brief is ready
The producer writes it, from the plan of the Opus session whose design it is, in the form of `docs/ops/queue/README.md`. Every line of that is filled in, or the work goes to an Opus seat. What must be in it, whatever the heading:
```
Build:      <one thing, in a sentence>
Decided by: <his `Michael:` line, the card he passed, or the Opus session and its PR>
Looks like: <the jump-in, picture or panel it must match>
Pieces:     <the kit's calls or the modules to use, by name>
Where:      <positions, sizes, turns, colours, in numbers, or the plan that has them>
Free:       <what it may settle itself, and how far: "each barrel within 0.3 m, any turn">
Files:      <its own, and the shared ones it may add a line to>
Done when:  <the checks, and the view to compare>
```
**It stops and says so in its pull request** (`run.md`), with what it needs and nothing built on a guess, when: a piece it needs does not exist; two instructions disagree; the plan does not fit the ground; it looks wrong though it is as described; or it would have to choose anything
in the right-hand column. A stop is a good result, and counts against the brief.

## The trial
On the three Sonnet roles' first pieces: twelve in one round, two of each kind on each model: dressing from a plan, wiring, a mend. Briefs of the same form for both; the producer gives the Opus six to the designers. One row each, in `docs/ops/sonnet-trial.md`, kept by the producer:

| Piece | Kind | Model | Brief $ | Build $ | Review $ | Rework $ | Rounds | Stops | Accepted | **Total $** |
|---|---|---|---|---|---|---|---|---|---|---|

- **Build** is the session's `Usage:` line. **Rework** is every later session or call that mends it, whoever does it. **Review** is done by a subagent of the producer for each piece, so that it has a transcript of its own to read the cost from. **Brief** likewise.
- **Accepted** means `gate` green, the producer's review passed against *Done when* and *Looks like*, and, where a player sees it, Michael's *Looks right*. A piece given up is in the total of those that were accepted.
- **Cost per accepted piece** = everything spent on a model's pieces ÷ the number accepted.

**What decides it.** Six pieces a model is a small sample: it can show a clear answer, not a close one.
- *Keep three seats:* Sonnet's cost per accepted piece is at most 70% of Opus's, at least four of six were accepted with no more than one round of rework, and no creative decision was taken unasked.
- *Go to four:* at most 60%, and five of six, in two rounds running, with the catalogue covering that kind of work.
- *Fewer, or another kind of work:* anything else. A kind that fails goes back to Opus by itself; the others stay.
