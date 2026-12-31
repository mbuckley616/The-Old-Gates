# The control room

Michael's desk for this game, on his phone: what waits on him, each thing with a button; the build and its jump-ins; the
plan by stage; the story plan and the writers' room; every conversation in the game, to read and to change; the team. He asked for it on 8 Dec 2026 (his 1C: "i still want a control room absolutely"), new and smaller
than the old game's.

- `index.html` is the whole page. It is published as a private artifact of his, "Old Gates Control Room II":
  https://claude.ai/artifact/6e72H54BQmfjWV8LP7gKrG (slug `2dabec8a-a695-4466-8a3e-efde2ab3a429`). It keeps that address
  (his tap, 8 Dec). The old game's page (slug `22d62284-16bb-4463-9e58-66d6fd37ea0e`) stays as it was on 7 Dec, a record.
- An artifact may not fetch another host, so the page cannot read GitHub. Everything on it is a document in the artifact's
  database, written from outside. The page itself writes three things only: Michael's taps, his notes and his changes to the dialog.
- `sync.mjs` prints the documents the repository can answer by itself (the build, the jump-ins, the stages):
  `node tools/control-room/sync.mjs`, or `--ref origin/main` to read that commit and not the working copy.
- `talk.mjs` prints the *Dialog* tab's documents, read from the game itself in headless Chromium (about twenty seconds):
  `node tools/control-room/talk.mjs`, or `--dir <folder>` for a file a document. It says on stderr what it could not put
  into plain words; teach it that rule before writing the copy.
- To look at the page away from claude.ai: `node tools/serve.mjs`, open `/tools/control-room/index.html`, and hand it a
  state in the console, `CR.show({meta:{…}, decisions:[…], …})`. Publishing is `publish_files` with the slug and the live
  version; the declaration (`db`, `user`) carries over.

## What goes on it
Only his moves, and what he needs to make them: a question with lettered answers, a pull request held for him, a fix to
choose for something stalled, a thing worth his eyes behind a link. A red suite, a budget, a lane's trouble is the team's and
stays off (his rule of 3 Dec 2026). Plain words, no markup; a link is `https://` or it is not shown as one.

## How to write a card (his note, 16 Dec 2026)
"It is a ton of word vomit that I often have trouble making sense of. Make these way more concise and pointed, and use
more common language." He reads a card on his phone after a day's work, with none of the
session's context. CLAUDE.md, "Writing for Michael", is the rule; this is its shape on a card.

| Field | What goes in it | Limit |
|---|---|---|
| `title` | What changed, as he would say it | 8 words |
| `what` (a look), `question` (a decision), `why` (a held PR) | What is different for the player, or the one thing to decide | 50 words |
| `try` | A list: what to do at the link | 3 steps, 12 words each |
| `ask` | The one question you want answered | 1 or 2 short sentences |
| `more` | A list of short paragraphs, folded under *More detail*: numbers he may want, a known rough edge | 60 words in all |
| an option's `label`, `note` | The choice, then what it means | 6 words, 15 words |

The page shows `what`, the steps and the question, and folds `more`. It also folds whatever runs past about 300 characters
of `what`, so a long card is hidden, not read. A card as it was written until now, and as it should be:

> **A foe that cannot reach you draws off, or uses its longest reach.** The third of the five on the list you passed on 15
> December: "a foe that cannot reach you draws off or uses its longest reach". Before, the keeper roused at one standing in
> the nave's east aisle walked straight at them and stuck between a brazier and a pier, 14 to 20 metres short. (… 420 words more)

> **Enemies that cannot reach you now give up.** You could stand where the dungeon boss could not get to you and shoot it
> dead for free. Now an enemy stuck for 6 seconds walks home and heals to full. It comes back when you move. Shooting from
> the safe spot will not pull it back; hitting it up close will. **Does a boss that walks off and fully heals feel fair?**

Leave out: how it was built or measured, the session's own history and corrections, who asked whom and when, what was
not changed, and a build number for something already live. That is the devlog's. One card asks one thing.

## Who writes it (the roles he approved on 31 Dec 2026)
The producer, at each of its four runs, and nobody else but a chat at his word: `docs/team/producer.md`, and `docs/rules/routines.md`, "The control room". **While the producer is off, nothing reads his taps but a chat he writes in,** and the page says so at its top (`team/producer`: `state`, `lastRun.at`, and `cover`, who does it now).

## The documents
| Path | Who writes it | What it holds |
|---|---|---|
| `meta/build`, `meta/jumps`, `stages/s<N>` | the critic, from `sync.mjs`, each written whole | the build tag and site; the jump-ins; a stage with its items (`status` done, open, doing, yours) |
| `meta/state` | whoever wrote last | `by`, `synced_at`, and `carry`, one line shown under the title |
| `meta/switchon` | a local session | `steps` (`status` done, yours, todo; `text`; `note`): what is left before the team is on. Deleted once it is |
| `meta/queue` | the producer, from `node tools/next.mjs --queue`, written whole (Session 4135) | `at`, and `rows` (`n`, `role`, `title`, `state` next, waiting, building, landing, landed, checked; `why`; `words`, his that it came from): *What is being made*, on the Team tab |
| `meta/report` | the producer, from the critic's report | `title`, `lines`, `url`, `at`: its last report, in three lines |
| `meta/story` | the writers' room, each session, written whole | the *Story* tab (Session 3286): `sentence`, `sentenceNote`; `made` (`title`, `status` approved, built, yours, draft, next, later; `note`, `url`); `next`, `nextNote`; `room` (`name`, `seat`, `line`), `about`; `sessions` (`n`, `title`, `at`, `came`, `url`) |
| `team/<lane>` | each lane, its own `lastRun`; a local session the rest | `order`, `role`, `takes`, `state` (on, off, asked: it runs when he asks, gone: a role that is no more, not shown), `schedule`, `prompt`, `lastRun` (`at`, `did`, `next`, `pr`) |
| `decisions/<issue number>` (the writers' room: `decisions/writers-<n>`) | the lane that asks; the critic for one left without | `status` pending, `from` (places, systems, critic, writers, local), `asked`, `title`, `question`, `more`, `options` (`key`, `label`, `note`, `recommended`), `links`, `kind: 'blocker'` for something stalled |
| `merges/pr<number>` | the lane that holds it | `status` ready, `kind` (hold, pipeline), `pr`, `sha` (a pipeline one: the commit he approves), `title`, `why`, `more`, `url`, `links`, `asked` |
| `looks/<session>-<name>` | the lane that built it; the critic, three at most | `status` new, `from`, `session`, `at`, `title`, `what`, `try`, `ask`, `more`, `url`, `open` (the link's words), `links` |
| `notes/<id>` | the page | `text`, `at`, `status` new, `from`; the producer sets `status` taken, `takenBy` and `became` (what came of it, in a few words, shown to him) |
| `talk/<id>`, `meta/talk` | whoever changed talk, from `talk.mjs`, each written whole | one talker (or the opening's voice): `name`, `title`, `kind` (game, or `draft` for one not in the game: below), `order`, `build`, `at`, `src`, `starts` (`when`, `to`: which line opens, by where the player is), `nodes` (`<node>`: `say` (`when`, `text`: one row a version of the line), `does`, `opts` (`label`, `to`, `when`, `does`, `act` for a thing done and not said)). `meta/talk`: `at`, `build`, `people`, `lines`, `choices` |
| `edits/<id>` | the page | his change to one line or answer: `key` (`<talker>/<node>/say/<version>`, `…/tell/<version>` for a line of narration, or `…/opt/<answer>`), `who`, `name`, `node`, `part` (say, tell, opt), `index`, `was` (the words he saw), `text` (his wording, or empty), `note`, `at`, `status` new, `from`, `build`, `src` |

**A card with a link is written when the link works.** He opens a card within minutes of its arriving, so a `looks/`
card is written after its pull request has merged and the site has deployed it, and ten minutes after that for a new
jump-in (docs/rules/routines.md, "The control room"; Session 3349).

**What the page writes back.** A tap on a letter sets a decision to `status: 'answered'` with `answer: {key, note, at}`. *Release
it* sets a merge to `approved` with `answer: {note, at}`. *Looks right*, *Looks right, but…* and *Not right* set a look to `seen` with
`verdict: {ok, note, at}`: `ok` is true for the first two, and a note may come with either (his word, 28 Dec 2026; Session 3916). So a reader reads the
note whatever `ok` says: a yes with a note is an answer to act on, as a no is. *Take it back* undoes each until it is picked up. A note is a new document, and so is a change to the dialog (*Take it
back* sets that one `withdrawn`).

**What a reader does.** Read the document first: a write needs its version. Never overwrite `answer` or `verdict`: they are his
words. Once his answer is recorded where it belongs (`docs/decisions.md` for a decision, the pull request for a merge), set the
document's `status` to `done` (a merge: `merged`), and it leaves the page. A note taken up is set to `taken` with `takenBy`.
The statuses and the `decisions` and `merges` shapes are the old control room's.

## The Dialog tab (his word, 22 Dec 2026; Session 3363)
He asked for "an interface that maps all of our dialog, and choosing a dialog choice allows it to branch into the next
step(s) in the conversation. From that interface, I could make or propose edits." The tab lists who speaks; a person opens
on the moments their talk can begin from; a tap on an answer follows it; each line and answer shows in plain words when
it is offered and what it does, and takes his wording or a note.
- **His wording is the line** (CLAUDE.md, "Roles": a line of talk is Michael's). Whoever takes an edit with `text` puts
  those words into `src`, as they stand, where `was` stood (`key` says where: a line's versions are numbered in the
  order its source has them), names it in the devlog, sets the edit `done` with `doneBy` and `session`, and writes the
  copy again once that has merged. An edit that cannot be placed (the line has since changed) is left `new` and said so.
- **A note with no wording** asks for a rewrite: it is the writers' room's to read, and what it drafts comes back to him
  as a choice. It is set `taken` with `takenBy`; the page shows only `new` and `done`.
- **A draft** (his word, 22 Dec 2026: "Yes, add the sentence"; Session 3367) is a conversation not in the game, written
  to be walked and reworded before anything is built: `talk/draft-<name>` (the writers' room: `draft-<name>-<letter>`,
  one for each option of its card), `kind: 'draft'`, `order` 100 or more, the same shape, with a `title` that says whose
  it is and of what day. Its tree is kept in the repository as `docs/story/talk/<id>.json`, and the document is that
  file written whole. `talk.mjs` never writes or removes one. His change to a draft (an edit whose `who` begins
  `draft-`) belongs to whoever wrote the draft, never to a builder: the words go into the file and the document, and
  the edit is set `done`. A draft is deleted from the database when its conversation is in the game or he has dropped
  it; its file stays as the record.
- **The first act** (Session 3813, 27 Dec 2026) is spoken by trees of its own, `src/game/act-one-talk.js`, while it runs. `talk.mjs` begins the act and writes them as `talk/act-<who>`, order 60 on, each in
  the order of the act's steps. Who begins with what, and what the act's rules mean in plain words, is `act-talk.mjs`: a session that changes a rule there changes its words, and the run prints any
  rule it has none for. His wording for one of these lines goes into `act-one-talk.js`.
- **Narration** (Session 3445, 23 Dec 2026). A node may carry `tell`, rows shaped as `say`'s (`when`, `text`): what the
  player is told in italics as the node is come to, drawn on the tab before the spoken words and changed as they are
  (`part: 'tell'`). A node with narration and nothing spoken is shown as narration alone.
- **The copy is as old as its last writing.** `meta/talk.build` is shown on the tab. A session that changes talk and does
  not write the copy leaves him reading, and changing, words the game no longer has.
