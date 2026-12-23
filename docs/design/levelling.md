# How levelling up should work: where you rest, what you see, what you choose

*A local helper session, 23 Dec 2026 (Session 3451). This game's own design page, as `healing.md` is. It answers
Michael's note of the same day and ends in one choice for him. Nothing here is built, the pictures are mock-ups, and
every number proposed is a first guess to be set by play. The numbers under "Today" are the game's own.*

## The choice, and what I recommend

- You asked four things: where a level is taken, whether the world should have rest stations, what the level-up
  screen looks like, and whether a level gives named attributes or just a point in Health, Stamina or Magicka.
- Today a level is earned by using skills, waits until you rest at one of three places, and is then one of three
  buttons on a page nobody opens for you.
- **I recommend model B: wayshrines and beds.** Rest points out in the world that you light once, a level at any of
  them, the flask and the mortar there too, and a level-up screen that comes up by itself and says in plain numbers
  what each choice is worth.
- The choice stays Health, Stamina or Magicka. Named attributes would do the same job as the skills you already
  raise by use, and would punish swapping between sword, bow and staff.
- B changes one thing you picked on 15 Dec ("a level at a bed only"). The bed gets a different job.

Pictures: [today](../look/night/3451-levelup-today.jpg) · [A](../look/night/3451-levelup-a.jpg) ·
[B](../look/night/3451-levelup-b.jpg) · [C](../look/night/3451-levelup-c.jpg) ·
[D](../look/night/3451-levelup-d.jpg) · [where you rest](../look/night/3451-rest-points.jpg). The mock-ups
themselves are pages in `docs/design/levelling/`.

## Your words

> "We need to take a look at / evaluate the 'level up' interface, and consider where you should be able to
> rest/trigger a level up. Is it only at an Inn or a bed? Do we want rest stations like in souls like games? What does
> the level up interface actually look like? Do we have attributes like vigor, strength, wisdom, etc., or it it just
> 'put points into Health' or 'put points into magica' at each level up?" (23 Dec 2026)

What you have already said that bears on it:

- The brief: "A challenging, rewarding progression. Skills that grow by use, perks that change how you play." Under
  *Not this*: "A punishing Souls-like. Systems that reduce to *buy more/better*." And "Death costs a reload, nothing
  more."
- Skills are Morrowind's book: majors and minors, raised by use. A level costs "ten plus half the level" (15 Oct).
  On 25 Nov: "Leveling up feels veeeery slow now compared to before", so quests pay toward the level and the first
  five levels are cheap.
- **A level at a bed only.** You picked it twice: 15 Dec, B, "At a bed only" ("The shrine and the fire still pass
  the night and heal; a level waits until you sleep in a bed. The inn becomes somewhere you go back to"), and 16 Dec,
  the words for it. It is not built yet: the game still gives a level at any rest.
- Enemies by place, not by your level: "nothing grows with your level" (10 Dec).
- Magic is a way to play of its own, and "nothing a player casts draws on health" (7 Dec). The glide and the great
  jump run on magicka; the great jump should "make you feel god-like", nearer to Varek as you grow (20 Dec).
- Getting about is on foot and by horse inside a region. Fast travel across a map was left behind (7 Dec).
- Healing, today: C, the brewed flask. "We can have alchemy stations at most rest points", and "maybe there's a way to
  raise the baseline effect through unlocks / leveling / relics you find."
- Co-op: the door stays open. Each friend brings their own character; nothing may lean on the pause.

Two of these pull against each other. "A bed only" makes one place in the vale matter. "Alchemy stations at most rest
points" imagines many rest points, each worth stopping at. The models below take one side or the other.

## Today, measured

**How a level is earned.** Every skill rises by use: Blade by landing blows, Guard by blocking, Acrobatics by rolling
through a blow, and so on. Each rise in one of your ten major or minor skills is one mark. A finished quest pays two
marks, a story quest three. A level costs 5, 6, 7, 8 and 9 marks for the first five, then ten plus half the level.

**What a level gives.** One choice: Health +10, Stamina +10 or Magicka +8. A new character has 100, 100 and 40.
Nothing else reads your level: enemies, loot and prices do not. What changes how you fight comes from the skills
themselves: a sword does 0.6 to 1.4 times its damage by your Blade skill, armour stops 0.75 to 1.25 times its rating
by your Armour skill, and six skills hand out a perk at 25, 50, 75 and 100 (Blade 25: the third blow of a chain
hits a quarter harder).

**Where it is taken.** At a rest. There are three, all in the first region (the vale) and all on its middle road:
the wayshrine by the crypt, a bed at the inn (5 gold) and the Crown's camp fire by the dungeon door. The second
region (the Deepwood) has none, and no dungeon has one inside. A rest passes six hours (a night at the inn), fills
health, stamina, magicka and the flask, brings the enemies back, saves, and is where you wake if you die. It is
refused with enemies within about 30 m.

**What you see** ([picture](../look/night/3451-levelup-today.jpg)).
1. When the last mark lands: a banner, "You have grown. Rest, and the level is yours", and a small line under your bars.
2. At the rest: the screen fades, "Rested", then a second banner: "Level 2. Open your character sheet (K) to choose
   what grows."
3. Nothing opens. The small line now reads "A level waits in your book (K)".
4. In the book, on the Character page, a box with three buttons. One tap; all three bars refill.

**What is wrong with it.** The choice is easy to miss, and it can wait unclaimed for ever. The buttons do not say what
ten health or eight magicka is worth. And a level is three small banners and a box: it never feels like an event.

**What a character is at each stop.** The measuring fighter plays the vale once through in about 25 minutes of its
own time (it does no exploring; a person takes a few hours).

| Stop | Level | Best skill | Minute |
|---|---|---|---|
| Down to the village | 1 | 15 | 1 |
| The smith's five undead | 3 | Blade 16 | 6 |
| The old wolf | 4 | Blade 20 | 9 |
| The watchtower's outlaws | 6 | Blade 26 | 18 |
| The dungeon hall | 6, with a level earned and waiting | Blade 27 | 22 |
| The Warden (the dungeon boss) | 6, with two levels waiting | Blade 32 | 25 |
| The vale's end, after a rest | 8 | Blade 32 | 25 |

So a level comes every three or four minutes of fighting, and **two levels sat unclaimed through the whole dungeon and
its boss**, because there is no rest between the camp fire and the Warden. Under "a bed only" they would have waited
since the inn.

**What a point is worth, in the game's own numbers.**
- *Health +10.* A tenth more to lose. A flask drink heals half your health, so each drink heals 5 more.
- *Stamina +10.* A light sword blow costs 11, a heavy one 24, a roll 17. So about one more swing before you are winded.
- *Magicka +8.* A staff's dart costs 7 (a pool of 40 is five darts; 48 is six), a gathered cast 14, the healing word
  30. The glide burns 4.5 a second, so 8 more is about 20 m farther. The great jump can spend up to 80 in one charge:
  a new character's 40 is half a jump, and each choice of Magicka adds a tenth of its height.

Magicka is already the most interesting of the three, because the three powers spend it whatever is in your hand.

## Four whole models

Each answers all four questions. Sessions are builder sessions, first guesses.

### A. The bed

*What you have picked, finished. A level is taken only by sleeping in a bed; the choice is today's three buttons.*
[Picture](../look/night/3451-levelup-a.jpg).

- **Where.** A bed: the inn's, later one in each town and the cabin of your ship. Shrines and fires still rest you
  (six hours, health, the flask, enemies back, where you wake) and get the mortar, but give no level.
- **The screen.** You wake, and the book opens by itself on the Character page with the three buttons. One tap.
- **What you choose.** Health +10, Stamina +10 or Magicka +8.
- **A first hour.** Level 2 is earned on the road down from the crypt and taken at the inn a minute later: good. Levels
  3 to 5 come out by the wolves and the watchtower, each a 600 m run from the bed.
- **A boss.** Nothing changes in the fight. Whatever you earned on the way in waits until you are back in the village.
- **Hour twenty.** Somewhere near level 18. Each region has one or two beds; you go back to town every few levels,
  with two or three waiting. Coming home to sleep is a pleasant habit or a tax, depending on the walk.
- **The three ways to fight and the powers.** Untouched. Magicka stays the pick for anyone who glides.
- **Work.** 2 sessions (systems), already owed as plan item 3.2. A bed in each new town (places).
- **Co-op.** The weakest. Sleeping moves the host's clock for everyone, so a friend's level waits on the whole party
  going to bed.
- **What could go wrong.** A region with no town (the Deepwood today) gives no levels at all. Levels pile up unseen.
  The walk back is a chore of the kind you have turned down before. And it sits badly with today's "alchemy stations at
  most rest points": the places you stop at most would not be the places you grow.
- **Fights a decision of yours?** No. It is your decision.

### B. Wayshrines and beds (my pick)

*Rest points in the world that you light once. A level at any rest point. The screen comes to you and tells you what
you are choosing.* [Picture](../look/night/3451-levelup-b.jpg) · [the map](../look/night/3451-rest-points.jpg).

- **Where.** Three kinds of rest point, all doing the same things: a **wayshrine** (the vale already has one by the
  crypt), a **bed**, and a friendly **fire**. A wayshrine is dark until you reach it; lighting it is free and is kept
  for good. About nine in the vale where there are three: one at each dungeon's door, and nowhere on a road much more
  than 500 m from one. Six new ones are proposed on the map, four at places already built (the hilltop shrine, the
  hermit's garden, the hamlet, the old mill). None inside a dungeon.
- **What a rest point does.** Rests you (six hours, health, the flask, enemies back, saved, where you wake if you
  fall). Gives the level you earned. Has the mortar where you choose what the flask is steeped with (healing's C): at
  wayshrines and inns, not at a bare fire. **No travel between them**: you walk, as the plan has it.
- **The bed's own job.** You sleep until morning and wake *well rested*: skills grow a little faster until you next
  sleep (first guess: a tenth). And your chest is at its foot. So the inn is still worth going back to, but nothing is
  held hostage there.
- **The screen.** As you rise from the rest, one leaf of parchment comes up by itself. *Since your last level*: which
  skills rose, which quests you finished, any perk you earned. Then three cards, each with the bar growing and one
  line of what it means with the game's real numbers ("each drink from the flask heals 65, where it healed 60"). One
  tap on a card, one to take it. Two levels waiting are two leaves, one after the other.
- **What you choose.** Health +10, Stamina +10 or Magicka +8, as now. The perks stay where they are, in the skills,
  earned by use.
- **A first hour.** You wake in the crypt, light the wayshrine at its door and learn what one is. Level 2 at the inn.
  By the watchtower you have lit two more and never carried a level for more than a few minutes.
- **A boss.** You rest at the fire by the dungeon door, take what you earned, pick your steep, and go in. The fight
  is unchanged; the walk back after a death is 50 m, as it is today for this one dungeon and would be for every one.
- **Hour twenty.** Near level 18: seventeen choices made. All in Health is 270, with drinks worth 135. All in Magicka
  is 176: a full great jump twice over, 25 darts. Most players will have split them, and the split is their build.
  A new region begins with finding its shrines.
- **The three ways to fight and the powers.** The choice maps onto them without any new rule: a fighter and an archer
  spend stamina, a mage spends magicka, everyone has health, and the powers pull every build toward some magicka.
  Nothing punishes picking up a different weapon, because damage still comes from the skill you raise by using it.
- **"Raise the baseline through leveling."** The Health card already does it: a drink is half your health. I would
  leave the count of drinks to things found, as healing's C has it.
- **Work.** About 4 sessions: the level leaf (1, interface); lighting a shrine and the rest rules, with the bed's
  bonus (1, systems); a wayshrine as a piece and six placed in the vale, three in the Deepwood (2, places). The mortar
  comes with healing's second step, already owed.
- **Co-op.** Good. Lit shrines are yours (the character's row), so a friend lights their own. Taking a level and
  filling the flask are yours alone; passing the hours and bringing enemies back are the host's world, and need the
  party. The leaf does not stop the world, and a rest is refused with enemies near, so nothing leans on the pause.
- **What could go wrong.** Too many shrines and the world feels safe everywhere; too few and it is A with extra
  steps. If every rest brings the enemies back, a shrine by the watchtower lets you farm it (that rule is an open
  question from healing, and stays one). The bed's bonus may be too small to notice or large enough to feel like a
  duty. Three plain choices may feel thin by level 15; the fix then is a larger step, not a second system.
- **Fights a decision of yours?** One: "a level at a bed only" (15 and 16 Dec). It keeps that call's aim, that the
  inn is somewhere you go back to, by another means.

### C. Waystones and attributes

*The souls-like, whole. Every level, refill and journey goes through a stone you have woken, and a level is points
placed in five named attributes.* [Picture](../look/night/3451-levelup-c.jpg).

- **Where.** Waystones, in the same nine places as B's shrines. Beds and fires are only for passing the night. A woken
  stone has a menu: Rest, Grow, Steep the flask, Travel to another woken stone.
- **The screen.** Five rows with a minus and a plus, the numbers they change shown beside them, Confirm. Three to
  five taps a level.
- **What you choose, and what each would feed here.** Two points a level among:
  - *Vigour*: health, 10 a point.
  - *Endurance*: stamina, 8 a point; heavy armour slows a roll less (each heavy piece adds a tenth to its cost today).
  - *Might*: swords, axes and maces hit 2% harder a point.
  - *Finesse*: bows and daggers hit 2% harder a point.
  - *Will*: magicka, 8 a point; a staff's darts 2% harder.
- **A first hour.** A screen of five words to learn before the first wolf. The first stone is a real moment.
- **A boss.** Lost three times, the answer becomes "go and put four points in Vigour". That is the grind a souls-like
  is known for, and it works only if enemies are tuned against a level, which you have said they are not.
- **Hour twenty.** A character built for one weapon. Thirty-four points placed; a sword build's staff is a toy.
- **The three ways to fight and the powers.** This is where it fights the game. Damage would come from two places at
  once: the skill (0.6 to 1.4 times, by use) and the attribute. Either the attribute is small and the choice is hollow,
  or it is large and skills by use stop mattering. And "what is in the hand changes what the buttons do" promises you
  can pick up a bow tomorrow; points sunk in Might say you cannot.
- **Work.** 8 to 10 sessions: attributes through damage, armour and costs (2, systems); the screen and the stone's
  menu (2, interface); travel and the map (2); stones (2, places); every fight and the curve tuned again (2 or more).
- **Co-op.** Workable: a stone each, as B. Travel must take the party or split it.
- **What could go wrong.** Two ladders to climb where one is already working. A wrong early point that cannot be taken
  back, or a respec system to build as well. Travel between stones shrinks a world built small on purpose.
- **Fights a decision of yours?** Four: skills by use as the source of what you can do; "not a punishing souls-like";
  no fast travel inside a region; and a level at a bed.

### D. No screen

*The level arrives the moment you earn it, wherever you are. What grows follows what you practised. Every fifth level
you pick one knack from the skills you use most.* [Picture](../look/night/3451-levelup-d.jpg).

- **Where.** Anywhere. Rest points stay today's three kinds and do today's things, plus the mortar.
- **The screen.** None for a level: a banner, "Level 6", and under it what grew. Every fifth level a leaf with three
  cards, opened from the book whenever you like: two taps, once every five levels.
- **What you choose.** At most levels, nothing. Each level gives Health +4, and 6 more shared between stamina and
  magicka by which skills made the level: sword, bow, guard, running and rolling feed stamina; casting and the three
  powers feed magicka. At levels 5, 10, 15 and so on, one **knack** of three, each drawn from one of your three
  highest skills ("a heavy blow costs a fifth less stamina").
- **A first hour.** Five levels with no interruption at all, then the first knack as you reach the village. Smooth,
  and a little invisible.
- **A boss.** A level can land in the middle of the Warden. It refills nothing, so it does not save you.
- **Hour twenty.** Three knacks chosen, and bars shaped like the way you played. A swordsman who wants to glide
  farther must glide more: true to "by use", but he cannot simply decide it.
- **The three ways to fight and the powers.** The purest "skills by use" of the four. It needs about thirty knacks
  written and built, and they sit beside the perks the skills already give at 25, 50, 75 and 100: two lists of the
  same kind of thing.
- **Work.** 5 to 6 sessions: growth by practice (1, systems); knacks, about thirty (3, systems; their names are
  yours or the writers'); the leaf (1, interface).
- **Co-op.** The best: nothing waits on a place, a clock or a pause.
- **What could go wrong.** A level stops being a moment; it is a line of text during a fight. The game loses its one
  regular reason to stop at a rest point and look at your character. Knacks and perks blur.
- **Fights a decision of yours?** One: a level at a bed. It also gives up the Morrowind habit of the plan ("ten ups
  to a level", then a choice).

### Side by side

| | A. The bed | B. Wayshrines and beds | C. Waystones and attributes | D. No screen |
|---|---|---|---|---|
| Where a level is taken | a bed only | any rest point | a stone only | anywhere |
| Rest points in the vale | 3 (1 gives levels) | about 9 | about 9, with travel | 3 |
| What you choose | one of three bars | one of three bars, explained | two points in five attributes | nothing; a knack every fifth |
| Taps a level | 1 | 2 | 3 to 5 | 0 (2 every fifth) |
| A level feels like an event | on waking | yes | yes | no |
| Keeps skills by use in charge | yes | yes | no | most |
| Free to swap sword, bow, staff | yes | yes | no | yes |
| Sessions | 2 (owed) | about 4 | 8 to 10 | 5 to 6 |
| Co-op | weakest | good | workable | best |
| Decisions of yours it changes | none | one | four | one |

## How other games have handled it

In general terms, and copying none of them.

- **Games with rest stations** tie everything to them: the heal, the refill, the level, the respawn, later travel.
  It works because the station is the only safe breath in a hostile world, and because levels there are bought with
  something you can lose on death. This game's death costs nothing and its world is mostly pleasant, so only half of
  that bargain applies: the station as a welcome place, not as a relief.
- **Games with skills by use** began with a bed and a page of attributes whose bonuses depended on which skills you
  had raised, and players learned to practise the wrong skills on purpose to get good bonuses. Their later answers
  were to cap or flatten the bonuses, and then to drop attributes for a plain choice of three bars plus perks. The
  lesson: when skills already say what you are good at, attributes on top are a second answer to the same question.
- **Games that level you with no screen** feel smooth and are forgotten quickest; the ones people remember add a pick
  every few levels so that there is something to look forward to.

## My recommendation, and why

**B, wayshrines and beds.**

1. **It fits what you picked this morning.** The brewed flask wants "alchemy stations at most rest points". B makes
   those rest points and gives each one three reasons to stop: the flask, the mortar, the level.
2. **It keeps skills by use in charge.** What you can do comes from what you practise. The level adds the one thing
   practice cannot decide for you: how much of your growth goes to staying alive, to swinging, or to magic and the
   powers.
3. **The choice is already a real one in this game.** Magicka is glide distance and jump height for every build;
   health is what each drink is worth; stamina is one more roll. The screen only has to say so, and today it does not.
4. **It is not a souls-like's bargain.** Nothing is lost on death, nothing is bought, enemies do not scale. A shrine
   is a pleasant place to sit down, in a world that is mostly pleasant.
5. **It answers "no reward for exploring"** a little: a dark shrine on a far hill is a thing to find and keep.
6. **It is the cheapest change that fixes what is wrong today**: the missed choice, the unexplained buttons, the
   levels that wait through a dungeon, the regions with nowhere to rest.
7. **It can stop early.** The leaf alone (1 session) can be played at today's three rests before a single shrine is
   placed.

**What would change my mind.**
- If you want the inn to be *the* place, and the walk home to be part of the evening, A is right and costs least.
  B's leaf can still be A's screen.
- If, playing B, three bars feel thin by the second region, add D's knack every fifth level to B before reaching for
  attributes.
- If you want builds that commit, where a mage cannot pick up a sword and do well, C is the honest answer, and the
  skills book would need to step back to make room for it.
- If a level-up screen of any kind feels like an interruption when you play, D.

## What stays open after your choice

Each is yours later, as its own short question:

1. **Do enemies come back at every rest?** Today, yes. With nine rest points it matters more. (Also open from healing.)
2. **The numbers.** +10, +10 and +8; how far apart shrines stand; the bed's bonus. All by play.
3. **The wayshrine's look and its name**, and what lighting one looks like. The places builder's and the writers'.
4. **Travel between lit shrines.** B says no. The ship and the horse are the plan's answers to distance.
5. **Inside a great dungeon.** Healing proposed a carving that fills the flask once. Whether it also lets you take a
   level is a small call.
6. **The mark that earns a level.** Whether the powers (glide, great jump) should count as practice, and toward what.
7. **A level cap, and what the last levels cost.** Not needed before the second island.
