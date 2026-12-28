# Voices: how the game's throats could sound alive

A plan, not a specification: it waits for Michael's choice on `index.html?voices` (Session 3906). His note is of 28 Dec 2026, on `?sounds`: what comes from a
throat sounds "very 8-bit", and might a few recorded noises go before a line of talk, as in Zelda? (Yes: that is what those games do.)

## What is wrong
About sixty sounds in the game come from a throat. Nearly all are one or two clean buzzes through one or two filters that stand still. A real throat never
opens twice alike, is full of breath, breaks into a rasp when strained, and its mouth moves. Worst first: the troll (it has the Warden's roar), the dead, the bear,
the man hurt and dying, shouts, the wolf, the boar, the wraith, the gulls and the cock. Least bad: a crowd's murmur (`core/chatter.js`), where the mouth already moves.
**Not there at all:** any effort at a swing, a jump or a landing; a woman's voice in a fight; a greeting, a laugh or a sigh from one person.

## The three ways, for the whole game
About 235 files either way, an estimate from the 18 made here: 60 for people in a fight and calling (two men, two women), 50 for talk (five voices, ten moods), 125 for creatures (25 kinds, five each).

| way | files | size | for | against |
|---|---|---|---|---|
| recorded | 235 | 2.2 MB | real throats; the best by every measure taken here | most can be had free and honestly (four fifths, at a guess); the rest must be found, or recorded by him |
| worked out in code, ahead | 235 | 2.2 MB | any creature, any mood, no two alike, nobody to credit | men and beasts come near; laughs and women do not yet |
| his own voice | 16 to 40 | 0.1 to 0.3 MB | nobody else's game has it; every man, and slowed every ogre | one throat: not the women, the wolf or the bear |

Working them out as the game runs would need no files, but takes about a tenth of a second of a desktop's time for each, so they are made ahead. The music's recorded
notes are 3.1 MB today. **The start waits for none of this:** the files come as the orchestra's do, after the first frame, a region's creatures with its region, and
until one is there the sound of today is played. A page that waits for one turns the `start` suite red.

## The plan, if he says yes
1. **One list** (`src/core/voicelist.js`): a voice (a man, a woman, somebody old, a wolf) and a moment (effort, hurt, death, call, greet, laugh, sigh) name two to
   four takes. `Sound.play('hurt')` asks it and falls back on what it does now, so nothing that plays a sound changes. A take is never played twice running, and is
   turned a few hundredths up or down each time. Clips take the same road as any sound, so echo, distance and the volume setting hold.
2. **Who is worst, first:** the player (hurt, death, swings, a jump, a landing; efforts on heavy blows and one light blow in three), then wolf, bear, boar, troll and
   the dead, then the rest by region. One session each for the player and the vale's creatures.
3. **Talk:** a mood on a line picks the small sound, beside the face `game/talkmood.js` already takes; about one line in three has one, never the same twice in a
   talk, and a switch in the settings. No line is voiced whole. Which line has which is his to correct.
4. **The player's own voice is his**, if he records it, with a woman's from the recordings for a woman's look.

**The leave.** Only the public domain, CC0, or CC BY with its credit; each file's maker and page in `sounds/voices/CREDITS.md`, opened and read again before a file goes
into the game. No voice of a known person, and none copied from anybody.
