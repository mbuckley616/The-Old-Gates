# Play: the flow of the game, quests, saves, pages and what loads when
For `src/game/`, `src/ui/`, `src/story/`, `src/main.js`, `src/core/`'s plumbing. The first part is the rules; a hook hands it to a session the first time it
touches one of those files. Numbers are sessions (`docs/devlog/`, and `build-log.md` beside this page).

## Musts
**What a start waits for** (3669, 3800). Three lists: the start's own files; what any game needs (`src/game/late-all.js`, reached through `LATE.all`); what a region needs
(`world/far.js`). A start's file never does `import … from` on the other two: a module that matters only once a game is on, or on a test link, is one line of `late-all.js`. The
`start` suite names the file that breaks this. What a start's file asks of `G` that a later file puts there is asked with a guard; try a new link with `&far=late`.

**Only on its links until Michael passes it.** These sit behind a flag or a jump-in and are never put into the ordinary game without his yes: the six schools' powers as a full set (`S.c.schools`; the moves
that `game/earned.js` gives are in the game), riding's test course (`ride`), the rooftop chase (`game/chase.js`), a raid at sea and the crew's part in it (`G.raid.begin`, `world/searaid.js`), diving anywhere but the
open sea (`dive`), the stand-in companion (`actors/ally.js`), the sword's fourth blow, the wisps of the five gates that are not the vale's, the Mark and all that is in it. **A unique fight met only on its jump-in joins no
region's table until Michael says where it lives.** In the ordinary game since, and off this list: the Wind gate's guard, its wisps, the Sky Leviathan, the Faolchú and Ashenmoor burned (a new game is the first act, 3898), the hull that
can be holed (4059), a great gate's seal and its cast (3932, 3933), the fights with the ice and the giant in Ironhaven's two dungeons. The list is as of 31 Dec 2026 (Session 4134) and may miss one: a thing with a flag or only a link is
one of them. Check the devlog for a later yes before you treat one as open, and record his yes when it comes.

**Saves**
- State is changed through its named action, in the row it describes (`CLAUDE.md`, co-op rules). A key renamed, moved or given a new meaning, or an item or quest id renamed, adds a step to
  `STEPS` (`game/save.js`) and a check to `saves`; a step that has landed is never edited. A new key with a default in `fresh()` needs none.
- `setFlag(x, undefined)` **sets** the flag: hand it `false`.
- A save that cannot be read is never destroyed. Only the player's own press, asked twice, deletes one.

**Quests and talk**
- Where an errand points is one list, `game/questmarks.js` (3977): a new stage wants a mark in `MARKS` and a row of `WHAT`, or a line in `NONE`, or `smoke` names it. What is to be found is an area, never a point.
- The crypt's hints keep the order of `docs/story/the-crypt.md`: *Lock on* while the enemy walks to you, then the blow, sooner for one that shoots (`game/tutor.js`).
- A line the player must act on says who and what in its own words; no *it* that points at the line before (his note, 28 Dec).
- **A question stays to be asked** (Michael, 31 Dec 2026: "I don't like 'deleting' dialog options as the conversation progresses. You should be able to ask questions again, in case you forgot the response / misclicked. We should try to follow the Elder Scrolls dialog model"; and "just because someone says 'go do a thing' doesn't mean the conversation always ends"). And on 1 Jan 2027: bold what has not been picked, and let the player go back ("Feels like we are railroading you"). It is done once for everybody in `Talk` (`offered`, `src/game/quests.js`; 4165): an answer with a question mark in it is a question and stays; beside what a line leads on to stand the questions of the lists before it; where a line leads nowhere on, its list comes back whole. What goes is only what is no longer true (an errand taken, a thing handed over) and what you have answered. So: write a question with its question mark; give an answer that is not always true a condition, never one that means only "you have not asked"; what a line does as it is come to must bear being done twice; `ends: true` on a tree whose last word is the last (the stranger, the toll, the raid). What has been picked is `S.c.picked`, by the words themselves: a reworded answer is new.
- A talk is read cold before it lands (`node tools/talkorder.mjs <name>`; 4058): a line leans only on what is certain to have been said by then, whatever was picked, and every node a talk can open on names whom it means. An answer that ends a talk must not shut off the others (his note, 29 Dec).
- New words are Michael's to approve: only what is on an approved page of `docs/story/` goes in, as it is written there. `S.w.wick` is written once, by `tellWat`.
- A date shown asks `dateOf(day)`. Who sells is `game/sellers.js`; how rare a thing is, `rarity(id)`; a thing found in one place alone, a row of `TREASURE`.
- A book is drawn, never described: `booked(text, kind)` (3922).

**The loop**
- Input is read as actions, never keys. `Input.buffered(a)` takes the press it finds: put the cheap condition first (3370). Fade with `fadeTo`, never by the uniform.
- The bus carries four things after the name; a fifth is dropped without a word: send one object.
- A prompt is given only for what stands on the player's own floor (3620). `G.built`, `G.hall`, `G.crypt` and the people are unset until the whole vale stands (`raiseVale`): ask before you use them.
- What a rest does is `restNow()`; its rows are `G.restOptions`; every leaf of it can be left by a click. Loot goes on the ground through `Drops`, never straight into the pack.
- A jump-in's `at` is worked out before any land is baked, and its `setup` runs before its region is loaded: ask the land's height in `open` (3608, 3950).

## Input and the save, word for word
- **Input is read as actions**, never keys: `forward back left right sprint walk jump dodge interact flask spell lock attack
  heavy block inventory journal map character pause rest`.
- **The save is two rows:** `S.c`, the character, and `S.w`, the world, written by `Save` to `localStorage` as `og2.save.c` and
  `og2.save.w`; the settings are `og2.settings`. (The old game's keys began `og.` and `og_`, and are left alone.)
  Since Session 3598 there are several characters with several saves each, every one such a pair, told apart by its key alone
  (the head of `game/save.js` is the rule; no list is kept beside them); `ui/register.js` is the page, `game/picture.js` a
  save's picture, in IndexedDB. A pair is written whole or not at all, and only the player's own press, asked twice, deletes one.
- **Each row carries the number of its shape, `v`** (Session 3155). A change to what a row holds (a key renamed, moved or
  given a new meaning; an item or quest id renamed) adds a step to `STEPS` in `game/save.js`, which lifts an older row by one,
  and a check to the `saves` suite. A step that has landed is never edited. A new key with a default in `fresh()` needs no
  step: a save is merged over a fresh state. A save that cannot be read is never destroyed: the title and the register
  say why, and a new game is a character of its own that touches no other.
- Three quality levels sit in Settings, and the picture's resolution gives way on its own when frames run long.

## What has bitten us here, word for word
- `Play.update` writes the fade every frame: fade with `fadeTo(v, secs)`, never by setting the uniform (the title was black).
- The handlers of `'shop'`, `'rest'` and `'ending'` run a microtask later (`later` in `game/play.js`), so the talk that raised
  them closes first: in a test they have not run until the `page.evaluate` that raised them returns.
- The bus carries four things after the name (`emit(name, a, b, c, d)`, `game/ctx.js`): a fifth is dropped without a
  word. Send more as one object (Session 3294: an enemy's loot never reached the ground).
- Opening a chest or killing something gives you nothing yet: what it held lies on the ground (`S.w.drops`) until the
  player is within `DROP.pull` of it, about two seconds after it is thrown. A check walks to each thing lying, or
  calls `G.Drops.gather()` (Session 3294).
- A browser that a script drives waits for every file before it starts; a player's has them come after the first frame. A line in `game/play.js` read `G.crossing` before it was there, and any link or save within 420 m of a way was black and silent for him while
  every suite was green (Session 3895). Whatever a start's own file asks of `G` that a later file puts there is asked for with a guard; try a new link with `&far=late`.
