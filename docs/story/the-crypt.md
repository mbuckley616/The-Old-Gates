# The crypt: where you wake, and where the game teaches you

**Approved by Michael, 16 Dec 2026: "Build the crypt as written, keep the one line."** What is built of it so far is
at the foot of this page. He chose the small dungeon the same day: "Let's do the
small dungeon, write the room-by-room plan. And propose something to do with the text." It follows
[the opening](the-opening.md): you step off the glass, and this is where you wake.

## The idea in three lines
- Stepping off the glass is not a landing. You wake on a stone slab at the bottom of the crypt.
- You climb out. Five small rooms, about five minutes, each teaching one thing by making you do it.
- The last thing you do is push the door open on the same valley you saw from above.

It is the Crypt of First Light, so it runs from dark to light: you start at the deepest, darkest point and every room
is a little higher and a little brighter. Concept art for the look: OG-121, "Burial crypts and tombs".

## The rooms
```
   NORTH (the door, morning, the valley)
        [5] The door
         |
        [4] The long hall ──── the dark side niche (a secret)
         |
        [3] The offering room
         |
        [2] The broken stair
         |
        [1] The slab            SOUTH (deepest, darkest)
```

**1. The slab.** *Teaches: looking and walking.*
You open your eyes lying on a stone slab, with the weapon you chose on the glass lying on you. You get up holding it.
A small round room, almost dark, one way out. Five other slabs line the wall. Four have their lids on. One is open and
empty, with a pair of boots standing neatly beside it. (The voice said: "The last one wanted his boots.") Nothing
explains it.

**2. The broken stair.** *Teaches: running, jumping, climbing.*
A stair going up, half fallen in. One gap to jump, one waist-high block to climb over. You cannot fail it: a fall
drops you a metre onto rubble and you try again. The dead lie in niches along the wall and do not move.

**3. The offering room.** *Teaches: opening things, the inventory, wearing something, healing.*
A chest that people once left gifts in. Inside: a leather cap, two loaves, a few coins. The game asks you to open
your inventory and put the cap on. A second, smaller box holds a torch, and the next passage is dark enough to want it.

**4. The long hall.** *Teaches: fighting, your way.*
The only real room. One of the dead climbs out of a niche at the far end, slow and weak (half the health and half the
damage of the ones in the dungeon).
- **Sword:** it walks to you. Lock on, hit, block, roll.
- **Bow, staff, wand:** it starts behind a low broken wall and has to walk round, so your first three shots are free.
Then two more come together, so that you get hit, and the game shows you the healing flask the first time your health
drops. Three enemies in the whole crypt.
*A secret:* a narrow side passage off this hall, unlit and easy to walk past, ends in a niche with a healing potion
and twelve coins. Nothing points at it. It is there to say that looking around pays.

**5. The door.** *Teaches: nothing. It is the reward.*
A short stair up to a heavy stone door with daylight round its edges. You hold the button and push. White light, then
you are standing on the hill with the valley below you, the village smoking, and the game's name on screen.

## How it teaches
- **One short line at a time**, at the bottom of the screen, the first time you need a button. It goes when you have
  done the thing. It names the key or the pad button, whichever you are using.
- **Only in the crypt.** You chose "no button hints" for the game's interface, and that stands everywhere else.
- **Dying** wakes you on the slab again, with the rooms you cleared still cleared.
- **Skipping.** Holding Tab on the glass skips the glass and the crypt both: you start on the hill with what the chest
  holds. For a second character.

## What happens to the three lines of text
Today, after the fall, three lines sit on a black screen until you press a key:
1. "You do not remember lying down."
2. "Stone under your back. A sword laid on your chest, the way they lay a knight's." (one of four, by weapon)
3. "The door of the crypt stands open on morning."

**Proposal: keep one, cut two, and lose the key press.**
- **Keep line 2.** It is the best of the three, it is the bridge from falling to lying down, and your four versions of
  it (knight, hunter, pilgrim, healer) survive. It fades in on black by itself, holds four seconds, and fades out as
  you open your eyes on the slab. No "press any key".
- **Cut line 1.** The fall now says it, and your journal's first entry already has "no memory of lying down".
- **Cut line 3.** It stops being true: the door is shut, and opening it is the end of the crypt.
- One sentence of the journal's first entry changes to match, since it says "The door stood open on morning". A draft:
  "I climbed out of it into morning."

The other ways, for comparison: **cut all three** (cleanest, but loses the knight's line); or **keep all three**
(nothing lost, but two of them now repeat or contradict what you just played).

## Calls inside this plan that are yours
- **The boots.** A small joke that pays off the voice's line. It also hints that others woke here before you, which
  your story notes hold as a possible late reveal. Cut it if that is too early.
- **Who the three dead are.** Planned as the crypt's own old burials, nameless. Not earlier arrivals like you.
- **The torch.** One more thing to learn in room 3. Easy to drop.

## What it costs
A third indoor area beside the valley and the dungeon, built by hand: about five or six sessions. Roughly two for the
rooms and their light, two for the teaching, the weak dead and dying inside, one to join New Game to the glass to the
crypt, one for what a playtest finds. Each room gets its own jump link.

## What is built
- The text: one line, by weapon, which fades by itself (Session 3274).
- The five rooms and their light (Session 3275). You wake beside the slab with your weapon in your hands, climb the
  broken stair (one jump, one ledge), cross the offering room and the long hall, and push the door open onto the hill.
  Links: `?jump=crypt-slab`, `crypt-stair`, `crypt-offering`, `crypt-hall`, `crypt-door`.
- What is in the rooms, and the hints outside the fight (Session 3276). The chest on the offering table holds the
  leather cap, two loaves and 12 coins; the small box by the other wall holds the torch; the box at the end of the
  unlit side passage holds a healing draught and 12 coins. One who wakes here starts with no loaves and no coins:
  the chest is where they come from.
- The hints so far, each gone once you have done it. **These words are drafts, yours to change:**
  *Look around* · *Walk* · *Hold to run* · *Jump the gap* · *Jump at the ledge to climb it* ·
  *Open your pack and put the cap on* · *It is dark ahead. A torch goes in your other hand*.
- The fight (Session 3278). One of the dead kneels beyond the low wall in the long hall, gets up when you come in
  and walks round the wall's broken end to you. When it is down, two more come down the far stair together. Each has
  half the health and does half the damage of the dungeon's, and once down stays down, so dying sends you back to
  the slab with what you cleared still cleared. With a bow, three shots land before the first one reaches you.
  Links: `?jump=crypt-hall`, `?jump=crypt-hall-bow`.
- One hint more since Session 3294, a draft: *Walk to what fell out to pick it up*, after the chest is opened. What
  a chest holds is thrown onto the floor now and is yours when you walk to it.
- The fight's hints, also drafts: *Lock on* · *Strike* (bow: *Draw, and let go to shoot*; staff: *Gather, and let
  go to cast*; wand: *Cast*) · *Guard* · *Roll clear* (when the two come) · *Drink from your flask* (the first time
  your health has dropped by a third).
- The glass leads here (Session 3279). Step off the glass and you wake on the slab with only what was laid on you.
  Die inside and you wake by the slab again, with the dead you put down still down. Hold Tab on the glass and you
  skip both, and stand on the hill with the cap, the loaves and the coins. One link plays all of it: `?jump=opening`.
- **The title's New Game is the glass** (Session 3280; his A of 16 Dec: "straight to the glass"). Your five favoured
  skills follow the thing you take up. The old character sheet is no longer reached from the title.
- **You rise through your own eyes** (Session 3293; his note of 17 Dec 2026: "the camera faces the ceiling, from the
  perspective of the player lying on the stone slab. But the player is already visibly standing, and does not move.
  That doesn't make sense. We need to embody the player's POV, and demonstrate them rising from the tomb/coffin").
  About ten seconds, all of it seen from your head: your eyes open, shut and open on the vault; you look to one
  side and the other; you sit up, with the way out past your feet; your legs go over the side and the floor comes
  up; you stand. Then the view draws back out of your head to its usual place behind you. Your body is not drawn
  until that last moment, so it is never seen standing while you lie. Six moments of it, as drawn (the room is as
  dark as it was): [the rising](crypt/0-rising.jpg).
- Also not yet: the journal's first entry still says the door stood open; a body seen from outside lying and
  getting up (the rising above is through your eyes only); the map inside the crypt.

## Still open, and not part of this
- Where the five favoured skills are chosen once New Game starts on the glass. Today's character sheet holds them.
- The voice's lines on the glass, which are still drafts.
