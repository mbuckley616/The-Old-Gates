# Three whole ways to fight: steel, the bow, the staff

*A local session, 8 Dec 2026 (Session 3167; backlog 1.4). The page that 1.5, 1.6 and 1.7 are built from. It was put to
Michael as a proposal with three calls, and he answered the same day: **"A for all 3 please!"** (`docs/decisions.md`).
The grammar and the three A's below are settled. Every number is still a first guess, to be set by play.*

## The problem in Michael's words

> "Firearms could be cool, but we need to figure out adding ranged combat and magic in general. There isn't really a way to
> ONLY do magic currently - it's more of just an add-on to combat with melee or ranged. I'd like to find an in-universe way
> to justify a magic-based playstyle that allows you to use a staff or a wand." (7 Dec 2026)

The brief's third feeling is the test: "Fluid movement and weighty combat. Timing, dodge, parry, counters." And the plan
says when stage 1 is done: "a fighter, an archer and a mage can each go from the crypt to the Warden without borrowing
from the others."

## Today

**Steel is whole.** One set of buttons carries it: a tap swings and chains to three, a hold gathers a heavy blow, the guard
blocks, and raised in the fifth of a second before a blow lands it turns the blow and opens the foe to a riposte; the roll
passes through a blow. A swing holds you to it: nothing can cut it short before its chain point, about a third of a second
in. All of it is paid in stamina, 100 of it, which is back within four seconds of stopping.

**There is no bow.**

**The word is an add-on by its numbers.** Measured in the running game: a new character has 40 magicka, and it comes back
at 1.2 a second. Caor costs 13, so a fight holds three bolts and then one every eleven seconds. A bolt does 30 to an
outlaw, three and a half of a new character's sword blows, and 28 to the Warden, who has 480: eighteen bolts, of which
the pool pays for three. The other fifteen are two minutes and forty seconds of waiting. And nobody has a word at all
before the ring, which is behind the Warden. A mage cannot yet reach the first place a mage is made.

## One grammar

**The buttons never change their meaning. What is in the hand changes what they do.** Someone who has learnt the sword
already knows where everything is on the bow and the staff, on a pad or on keys, and a fight reads the same way: see the
blow coming, answer it, take the opening.

| The button | What it means | Steel (as built) | The bow | The staff, the wand |
|---|---|---|---|---|
| **Attack, tapped** | the quick act | a light blow; three chain | a snap shot: half a draw, loosed at once | a quick cast: a dart of the staff's word |
| **Attack, held** | the held act | the heavy blow, gathered | the full draw, loosed on letting go; the camera comes in over the shoulder | the gathered cast, loosed on letting go: the word's great shape, a burst where it lands |
| **Guard, held** | stop what comes | a block, paid in stamina | a fend: the stave across the body, a poor block | a ward, paid in magicka; it stops arrows and darts as well |
| **Guard, as the blow lands** | the turn | the blade beaten aside, the foe opened | the same, with the stave | the same: the ward flares |
| **Attack, into an opened foe** | the answer | the riposte | an arrow at arm's length | the gathered cast with no gathering |
| **Roll** | through the blow | then a thrust | then a shot on rising | then a dart |
| It runs on | | stamina | stamina; arrows | magicka; stamina only to roll and run |
| It raises | | Blade, Blunt, Hand-to-hand | Bow | Arcana (the schools, from 2.4) |

Four things hold for all three, so that none of them is a lesser copy:

- **The same clock.** The turn is the same fifth of a second whatever turns the blow. The roll is the same roll. A held act
  takes a little under a second and does two to three blows' harm; the answer does a little over three. Only the quick act
  differs: at range it does four-fifths of a blow, because it is made from where nothing can reach you.
- **The same commitment.** A swing roots you. A drawn bow lets you walk, slowly, and so does a cast, quick or gathered (since Session 3175, on his note of 9 Dec that being anchored while casting feels odd; this page had a gathered cast root you). A bow is
  not drawn nor a cast gathered at a sprint, and nothing is held through a roll.
- **One skill a button.** Attack raises what is in the hand. Guard raises Guard, whether a shield, a stave or a ward stopped
  the blow. The roll raises Acrobatics. So a mage and an archer have as much reason as a fighter to take Guard as a major,
  and the curve (Session 3166) already pays a blow, an arrow and a cast alike.
- **The word button stays everyone's.** It speaks the word you have received, bare-handed, as now: a fighter's bolt, an
  archer's mending. The staff does not replace it. The staff casts **what is cut in it**, and the word button speaks what
  is yours. A mage therefore has two things to say where a fighter has one, and a character whose only received word is a
  mending can still fight. (Backlog 1.7 says the staff casts "the readied word"; this is a correction to it.)

**Aiming, in third person** (his C2 A). Locked on, a shot or a cast flies at the foe's body, as the bolt does today. It
takes time to arrive (an arrow at 40 metres a second snapped and 85 at a full draw since Session 3174, where this page had 45; a dart at 30), so a wolf crossing at a run can be missed, and loosing
at the right moment is the archer's timing. Not locked, it flies where the camera looks: holding the act brings the camera
in over the shoulder with a small mark at the centre. On a pad the mark leans a little toward a body near it, as a free
swing leans toward the nearest foe today.

## What each runs on

| | The acts | The guard | The roll | What runs low over an evening |
|---|---|---|---|---|
| Steel | stamina | stamina | stamina | nothing but the flasks |
| The bow | stamina to hold a full draw | stamina | stamina | arrows: twenty to start, most got back from where they landed |
| The staff, the wand | magicka | magicka | stamina | nothing but the flasks |

> **Changed by his words of 25 and 28 Dec 2026** (`docs/decisions.md`, "What a staff and a wand run on"; Session 3927): darts and
> the ward cost stamina, held casts and spells magicka, and magicka comes back two and a half times as fast with a staff or a wand
> in the hand as without. The numbers are `MAGE` in `src/game/moves.js`. What follows is the page as he first passed it.

The mage is the one that needs a new rule, and it is the page's first call. The proposal: **magicka is a mage's breath.**
With a staff or a wand in the hand, magicka returns at a fighting pace: after a second without spending, and with your
feet on the ground, sixteen a second. In any other hand it trickles as it does now. In the world's terms this is the
footing he chose (C8): a staff is a carving you carry, which speaks with you and takes the cost. Without one, a word is
paid for out of your own warmth, and that comes back slowly.

So a mage spends magicka as a fighter spends breath. A dart costs five and a gathered cast fourteen: eight darts empty
the pool, and three and a half seconds bring it back. A ward and a dart are paid from the same purse, as a block and a
swing are, and a ward costs what a block costs, harm for harm, out of a purse two-fifths the size: it is for a blow or
two, and the roll is for the rest. With none left the word does not answer (nothing a player casts draws on health, his
rule of 7 Dec), and that is a pause of seconds, not a wait of minutes. The fighter's bolt stays what it is, three to a
fight, because a sword does not speak.

Two things follow that he should know before he says yes. **The glide** runs on the same magicka, so a staff in the hand
makes it quicker to glide again once landed; it still cannot refill in the air, so feathering stays the skill he asked
for. And **Slán** must cost most of a pool, thirty of forty as a first guess, or a mage with the mending could close
every wound between blows.

**The staff and the wand** differ in handling, never in harm (his B on #1111). The staff takes both hands: its gathered
cast bursts two and a half metres wide, and its ward is its only guard. The wand takes one: its dart is quicker and flies
half as far again, its gathered cast is a single heavy bolt, and the other hand holds a shield or a torch. A wand and a
shield is a mage who guards with stamina and keeps magicka for harm.

*As built, Session 3178, each number a first guess:* the wand's dart leaves at 0.15 of a second where the staff's leaves
at 0.2, and flies at 45 metres a second where the staff's flies at 30, so in a dart's three seconds half as far again. A
dart costs and does the same from either, and so does the gathered cast: from the wand it is one bolt, in one body. With
no shield beside it the wand's guard is a ward, as the staff's is; with one, the shield is the guard.

## Why each can stand alone

The vale's four hard cases, and what each way does about them.

- **Two wolves at the bridge** (they close 22 metres in three and a half seconds, two at once). Steel waits and
  answers. The bow has time for one full draw, which takes most of the first wolf, then rolls through the second's bite
  and snaps a shot into its back. The staff bursts the pair as they bunch, and wards the bite.
- **The Toll-keeper** (a shield). A shield stops an arrow and a dart from the front as it stops a blade. All three do the
  same thing about it: strike when he swings, or shake the shield down with held acts.
- **The nave** (nine that do not flinch, and slow). No light blow stops them, so the answer for all three is to be
  elsewhere when the chop lands: the roll. The bow and the staff have room to work here, and it is the place a careless
  one is walked into a wall.
- **The Warden** (480 health, a charge it will start from fourteen metres off, a slam that shakes the floor). The charge
  is why range is not safety: after a tell of a little over a second it covers eleven metres in under half of one. A
  ward that meets the slam loses four-fifths of the pool to it, so a mage rolls it or jumps the shock, as a fighter does.

## What keeps range honest

Range should buy the first blow of a fight and never the fight. Three rules, for 1.6, 1.7, 1.8 and 1.11 to keep:

1. **You cannot shoot and outrun.** Drawing or casting you move at about two metres a second. The slowest thing in the
   vale comes on at 2.7, an outlaw at 4.3, a wolf at 6.4. A foe struck from beyond its reach comes on at its run.
2. **What stops a blade stops an arrow.** A raised shield, a roll, a turn. That holds both ways: an arrow or a dart sent
   at you can be blocked, rolled through or turned, like any blow.
3. **Foes shoot back.** From 1.6 the outlaws have an archer, and from 1.11 the gate has an uncleared that keeps its
   distance. A fighter then has to close under fire, which is what a shield is for, and an archer is answered in kind.

## Three calls for Michael

**Answered, 8 Dec 2026: A, A and A.** The options are kept as they were put.

**1. What magicka is to a mage.**
- **A (my pick). A mage's breath.** As above: with a staff or wand in hand it returns at a fighting pace; otherwise it
  trickles as now. Everything a mage does is paid in magicka, and a spent mage is out for seconds.
- **B. The small cast is free.** A dart costs nothing; magicka pays for the gathered cast, the ward and the word button,
  and returns slowly for everyone. A mage is never empty-handed and the glide and the mending are untouched; but "runs on
  magicka" is then half true, and a mage who empties the pool has no guard and no heavy for half a minute.
- **C. A pool and draughts.** Casts are cheap, the pool grows with Arcana and a magicka draught sits beside the flask.
  Morrowind's way. It makes magic a store to keep stocked, which is the kind of chore he has said he dislikes.

**2. What a new archer or mage wakes with.** Today every character wakes with "a sword laid on your chest", and the
first word is at the ring. A mage needs something to cast from the first minute.
- **A (my pick). What is laid on you is yours to choose** (with 1.1): a sword, a bow and a quiver of twenty, or an old
  staff. The staff is cut with one plain mark by a hand that was not yours: a copy, which the canon allows (Part II,
  §7: what is taught or copied is real but weaker, and only a carving gives a word whole). It casts that one word. The
  ring still gives your first word of your own. Which word the staff carries is the author's to name; the page's
  stand-in is Solas, light, since the crypt is named for first light and the dead in the nave are what light's failing
  leaves. Whose hand cut it can go unsaid.
- **B. A staff needs no word.** Bare of any mark it throws plain force, and words change what it does from the ring on.
  Simpler, and against his C8, where a word must pass through something that bears its mark.
- **C. Everyone wakes with the sword.** A bow and a staff are bought in the village. An archer is whole from the
  village on; a mage borrows steel until the ring, and stage 1's test fails for the mage.

**3. The guard button with a bow in the hand.** This is the one place the grammar strains.
- **A (my pick). The same guard.** A fend: the stave stops two-fifths of a blow where a sword stops four-fifths and a
  shield all of it, and the turn works exactly as with a sword, answered by an arrow at arm's length. An archer's real
  guard is the roll and the distance; a perfect turn is still paid.
- **B. The guard button aims.** Hold it to bring the camera in, and attack looses: Elden Ring's bow, and the easier one to
  aim on a pad. The bow then has no guard at all, and "a draw you hold" moves off the attack button.
- **C. A shove.** The guard button pushes a foe in reach two metres back: space, which is what an archer wants, with no
  timing in it.

## What gets built, and in what order

1. **The hand's row** (one systems session; the first half of 1.5). `actors/player.js` names its moves today (`light1`,
   `heavy`, `thrust`, `riposte`). It reads them instead from a table keyed by what the main hand holds: the quick act,
   the held act, the guard, the answer, what follows a roll, the fuel, the skill. Steel's row first and nothing else
   changed. *Done, Session 3168 (`HANDS` in `game/moves.js`), and proved by a check in the smoke suite: the curve's
   table cannot show it, since two runs of one build do not print the same table.*
2. **1.6, the bow** (two systems sessions, one bodies): shots that fly and can be blocked, rolled through and turned; the
   draw and the camera; arrows carried and got back; an outlaw archer. *Done, Sessions 3169 and 3170 (jumps: `archer`,
   `tower-bow`, `hunt`).*
3. **1.7, the staff and the wand** (two systems, one bodies): the dart, the burst and the ward; magicka's return; the old
   staff; then the wand and its off hand. *The staff in the hand is in, Session 3171 (jump: `mage`), and the wand, Session 3178 (jump: `wand`). The torch for
   its other hand is in, Session 3179 (jump: `torch`): held where a shield is, it lights what is near and guards nothing.*
4. **1.5, weapons by family**: each a row of the same table. *The dagger is in, Session 3180 (jump: `dagger`): a family
   differs in handling, and its row says how close its step stops (`near`). **For steel a family differs in harm as
   well** (his note on the dagger and his B on the two-hander, both 9 Dec; Session 3188): by the second, against a sword
   of the same iron, a dagger does about a sixth less and a two-hander about a fifth more; the axe and the mace are
   the sword's equal, and the blow that answers a turned one is the same in every hand. The staff and the wand keep
   his B on #1111: alike in harm. The axe and the mace are one weight and one pace, Session 3181 (jump: `axe`): fewer
   blows, each of them more, and harder on a foe's footing. Each is swung its own way since Session 3189 (his note of
   9 Dec; jump: `tower-mace`): the mace has a row of its own, the axe's numbers with motions that go round where the
   axe's come down. The two-hander is in, Session 3182 (jump: `greatsword`):
   both hands, the slowest blows and the longest, nothing held beside it. Whether both hands should also do more harm
   was put to Michael in that session's devlog, and he answered that they should, by a fifth. The sheath button is in, Session 3183 (`X`; jump: `torch`): the weapon
   away or out by hand, the other hand left alone. That is all of 1.5.*
5. **The test.** `src/curve.js` gains an archer and a mage who play the route the fighter plays. Stage 1's "without
   borrowing from the others" becomes a table: three ways from the crypt to the keeper, ending within a level of each
   other, none giving the keeper up. And each way gets a jump-in at the bridge, for his hands.

Every number on this page is a first guess to be tuned by play: the four-fifths, the sixteen a second, what a dart and
a ward cost, the thirty for Slán, the speeds, the two-fifths of a fend. The grammar and the three calls are what is
being asked.

## Not asked

- **Proposed with it, his to strike:** a quick act at range does four-fifths of a blow; Guard is raised by a ward and a
  fend as by a shield; a wand's other hand takes a shield or a torch and never a second weapon.
- **Firearms** wait until the bow and the staff have been played, as he said (C10).
- **Arrow heads by job** (his A and B on #2153) come with 1.8, when a foe first shrugs off one kind of harm. The longbow,
  the crossbow and thrown things are later still.
- **The orb and the tome** (#1111), the held and laid forms, and how a word you have received is cut into a staff of your
  own all belong to 2.4, with the forms.
- **The charge and the embers** (1.13) touch enchanted things only; a plain staff holds none (his C12 A).
- A shot from hiding (2.1), a companion's part in a fight (stage 4), two weapons at once, fighting from the saddle.
