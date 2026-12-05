# Jump-ins and clips

Drafted by Claude (chat) on 5 Dec 2026 from Michael's words the same day. His approval of the pull request that adds this file is his word on it; until then it is a proposal.

## Why

Michael works full time and tests in what is left. Asked what stops him playtesting (chat, 5 Dec 2026):

> "Honestly if we can add 'jump-in' links that would be HUGE. That is my biggest pain point by far. And recordings to react to would be incredible as well. […] It's just the tedium of grinding to get to certain areas in each game to even begin testing them. If I can immediately test them, this pain point vanishes."

His last hands-on playtests of The Old Gates were 6 and 21 October; `docs/playtest.md` is empty, and most sessions since have left a *Needs eyes* list nobody has looked at. So: nobody asks Michael to play through the game to judge one thing. Every request for his eyes carries a link that puts him in that moment, and where it helps, a short clip he can watch on his phone.

## A jump point

A jump point is a named, saved setup that puts a player in one moment of the game within a few seconds of opening a link on the GitHub Pages build:

`https://mbuckley616.github.io/The-Old-Gates/?jump=<id>`

`?jump` with no id shows the list, one line each, as buttons.

A jump point says: the place (a town, a camp, a gate's inside and its floor, a ship at sea, or a spot by its coordinates), the hour and the weather, the character (people, level, skills, what is worn and held), the company (a horse, a ship), what is set up (the camp's five awake and its Captain; a fine just refused), and optionally a `demo`: a few seconds of scripted input for the clip (walk here, fight this).

Rules:
1. **It is one table and one function.** `JUMPS` (an entry a few lines long) and `jumpTo(id)`, which the page calls when the address carries `?jump=`: past the title and the creator with a stock character, into the world through `WORLD.enter` (never `goToZone`: "Things that have bitten us"), then `forceTime`, the weather, the kit and the entry's own setup. It adds no `<script>` tag.
2. **It never touches the real save.** A jump writes only to slots under its own key, autosave included. The player's own slots read the same before and after.
3. **It opens ready to play.** No title, no creator, no intro lines, no quest popup. A small banner at the top for about six seconds: the jump's name, the build tag, and the question being asked. One key restarts the jump.
4. **It starts the same way every time.** Seed 1 and fixed rolls, so two looks see the same place and a clip matches its link.
5. **It works on the build GitHub Pages serves.** The link is what Michael taps.
6. **One suite boots them all.** `jumps` opens every id in `JUMPS` and checks it reaches play with no page error. Basic, not bulletproof; it is the kind of thing that would hurt to lose unnoticed.

## The first jump points

`start-crypt` (the opening as a new player meets it), `dunmore-noon`, `dunmore-night`, `portclare-square` (the budget's worst spot), `camp-dunowen` (outside the camp, armed, at the level the armour table expects: the fight), `gate-first` (inside a lesser gate, its first hall), `riding` (astride at Dunmore's gate), `sailing` (at the helm outside a port), `fens-boardwalk`, `qarara-dusk`, and the eight views of `docs/art/shotlist.json` under their own names. Then one for whatever each new session builds (below).

## The standing rule for every session

A session whose devlog file has anything under **Needs eyes** names the jump point for it, adding one when none fits: `jump: camp-dunowen`. A request for Michael's eyes without a jump id is not finished, unless the thing cannot be jumped to, and then the entry says why. This starts once the mechanism is on main.

A jump link shows `main`, which a merged PR reaches within minutes.

## The playtest list (the producer)

Playtests are their own list, apart from decisions (Michael, chat, 5 Dec: "Could we also have a tab logging needed playtests in the control rooms … I want to differentiate it from the 'decisions' lists a bit."). The control room's **Playtests** tab shows the collection `jumpins`, one document a playtest, never a `decisions` card:

`{title, question, jump, jump_url, clip_url, refs, status: needed|played|dropped, asked, batch, answer: {key: good|off|broken, note, at}, frames: {median, worst}, rank, filed_at, filed_to, slack_ts}`

- `title`: what to look at, in a few plain words. `question`: one sentence a player can answer after two minutes ("Does the Captain's shield bash give you time to react?").
- `jump` and `jump_url`: the jump id and its hosted link. `clip_url`: the clip, when one exists. `refs`: the sessions it covers.
- The tab lists what is `needed` first, each with **Jump in** and **Clip** buttons, three answers (good, off, broken) and a note box; under it, the log of what was `played`, newest first, with his answer.

Once a week, for the first run after 08:00 Central on Saturday, the producer adds a batch of at most five: the changes since the last batch that most alter how the game plays or looks, not the newest. The batch is one Slack message listing them with their links, not one message each; he may answer there or on the tab. An answer of off or broken is filed as his note in the backlog in his words; good closes the item's wait for eyes. Playtests are not decisions and not stalls: they are not counted among the decisions waiting on him, never nudged and never raised as blockers, and one still `needed` when the next batch goes out is set `dropped` (its item still waits for eyes). A merge card that waits for his look carries a jump link the same way. When the producer has filed an answer it sets `filed_at` and `filed_to` (where it went), which ends the page's Undo. The tab has been on the control room's page since 5 Dec 2026; it shows whatever is in `jumpins`.

## The one-time backfill (Michael, 5 Dec 2026)

Michael (chat, 5 Dec 2026), asked whether what was already waiting would reach the list: "Do a one time backfill, all at once please." The weekly batch only looks forward, so the producer sweeps once what is already waiting for his eyes and puts all of it on the Playtests tab at once, in the tab's **Backlog** section, apart from the week's five.

- **What is swept:** the lines of backlog section G (*Playtest checks*) that are not struck through; the open backlog lines that quote Michael's own playtests (6 and 21 October); and the *Needs eyes* lists of the sessions of the last fourteen days that no critic entry has judged.
- **One playtest a thing, not a session.** Fold every entry about the same place, fight, screen or creature into one playtest; leave out anything since replaced, removed or already answered by him; leave out what a person cannot judge in a few minutes from a link.
- **Each is a `jumpins` document** like any other, with `batch: "backfill"`, `status: "needed"`, and `rank` (1 first): the order he should take them in, what most changes how the game plays or looks first. `refs` names the sessions and backlog lines it covers. `jump` is the id it needs; `jump_url` stays empty until that jump point is on main, and the tab says so.
- **It never crowds the week.** Backfill playtests are not part of the Saturday five, are never nudged and are never dropped when a new batch goes out. They leave the Backlog only when he answers them or the thing they ask about is gone (then `dropped`).
- **Clips:** the desktop runner records them in rank order as it has time, the first ten before the rest.
- **Done once.** When the sweep is written, the producer adds a line under this section, `Done: <date>, <N> playtests`, and never sweeps again; after that, new work reaches the list only through the weekly batch.

Done: 5 Dec 2026, 20 playtests (written by Claude in Michael's chat, since the producer's run after the merge had not swept). Do not sweep again.

## Clips (the desktop runner)

With each batch the producer queues one desktop-runner to-do, "Record this week's clips", listing the jump ids. On Michael's PC, with its real GPU, the runner opens each link in a headed browser, plays the jump's `demo` (or stands and fights with the test bot when it has none), and records 45 to 60 seconds at 1280 x 720 as an mp4. It notes the median frame rate and the worst frame of the recording on the card, uploads the clip to the batch's Slack thread, and sets the card's `Clip` link. Clips never go in the repository. A clip it cannot record comes back on the to-do with the reason, and the batch goes out with links alone. Those frame rates are the real-GPU numbers `docs/qa/budget.md` has never had: QA copies them there.
