# How healing should work: the flask, potions, or both

**No longer how it works.** What was built is the flask, which a rest fills, with drinks that do more than heal
(`game/brew.js`), and the Healing Draught as a pickup that refills one drink where it lies and is never carried, sold or
in a chest (`refill`, `game/state.js`). This page is kept for its reasons.

*A local helper session, 23 Dec 2026 (Session 3429). This game's own design page, as `three-ways-to-fight.md` is. It
answers Michael's note on the critic's question (#2831) and ends in one choice for him. Nothing here is built, and
every number proposed is a first guess to be set by play. The numbers under "Today" are measured.*

## The choice, and what I recommend

Two things heal today: a flask on R that refills when you rest, and Healing Draughts drunk from the inventory. You
asked which the game should be built round: the flask (simple, tense, close to a souls-like), or potions you gather
herbs for and brew (richer, closer to Elder Scrolls).

**I recommend both, with one job each: model C, the brewed flask.** The flask stays the only thing that heals in the
middle of a fight, so a boss stays tense. Herbs and brewing decide what is in it and how well it heals, so every herb
is worth picking. Brewed potions do other things than heal. It can be built in three steps, and the first step is
the B you already picked.

## Your words

> "I'm really torn on this. I think it could really change gameplay. Frankly, if we just have a flask that can be
> refilled, then harvestable herbs are kind of useless. That makes me think we should scrap the flask, and have various
> potions, and the ability to make them as well (alchemy stations). Then maybe having a hotkey system where you can
> choose between different weapons or herbs would be ideal to compliment that. However, flasks simplify the game quite
> a bit, and makes it lean more towards a true souls-like. We'd have to think through the proper progression, where to
> refill flasks, how to upgrade them, etc." (23 Dec 2026)

What you have already said that bears on it:

- The brief: "Elden Ring's shape at Dragonwilds' difficulty", and under *Not this*: "A punishing Souls-like. Systems
  that reduce to *buy more/better*." Also "Death costs a reload, nothing more" and "Difficulty is fixed: one tuned
  experience, the same for everyone in a shared world."
- The brief keeps the door open for "Survival skills (mining, woodcutting, cooking, alchemy) as part of the
  progression." On 7 Dec you kept alchemy and left cooking, camp and hunger behind: "The rest is kinda fluff."
- Alchemy, 30 Sep: "Alchemy should have 3-4 effects per harvestable item / herb, like elder scrolls. Unlocked on
  successful combinations." The plan's 2.6 is built on that: herbs learnt by tasting, a mortar, Mira's shelf.
- Magicka, 8 Dec. Offered "a pool and draughts" (keep a stock of magicka potions), you picked the other way: magicka
  that comes back by itself. That page called a stock to keep topped up "the kind of chore he has said he dislikes".
- 21 Dec, on the open land: "No reward for exploring. We just need more 'stuff' in general."
- 23 Dec: the Warden (the dungeon boss) is "far and away the most interesting fight so far", and you want more like it.

So the brief pulls both ways, as you do. The fights you like best need healing that runs out. The world you want needs
things worth picking up.

## Today, measured

**The flask.** R (Y on a pad). Three drinks, four after Mira's herb errand. A drink heals half your health (50 of a
new character's 100) and takes about a second, at a slow walk. It refills when you rest and when you die. It is not
in the inventory, and nothing on screen says how it refills.

**Healing Draughts.** Heal 45 at once. 18 gold from Mira or Corwin. The outlaws' chief always drops one, a pack's
leader drops one half the time, the undead one time in ten, and about a third of what a chest's supplies hold is
draughts. **They are drunk from the inventory, and the world stands still while the inventory is open.** So a draught
is a free, safe heal in the middle of any fight, as many as you carry. Food works the same way (an apple 7, boar
meat 26).

**Other healing.** The village well gives 20, as often as you like. Edna heals you fully for nothing. The healing
word (Slán) gives 45 for 30 magicka, and with a staff in hand that magicka is back in under three seconds.

**Herbs.** One kind, moonwort: 21 plants in the vale (14 in the river meadows, 7 in the hermit's garden), each back
after three days. Worth 4 gold. Its only use is Mira's errand, once. Your worry is already true of the game as it is.

**Rests.** Three in the vale: the shrine by the crypt, a bed at the inn (5 gold), the Crown's camp fire, which is 50 m
from the dungeon door. The inn to the dungeon is 600 to 700 m, about two minutes at a run. There is no rest in the Deepwood
(the second region) and none inside the dungeon. A rest brings the enemies back.

**What fights cost.** You leave a rest with a full health bar and three drinks. A drink is half a bar, so that is
five drinks' worth of health in all, six with Mira's fourth.

The measuring fighter (`tools/curve.mjs --fights`) played the vale six times: three as a careful player (waits for
openings, rolls or blocks three blows in four) and three as a careless one (swings without stopping, avoids one blow
in four). It never drinks, it meets enemies one at a time and it is made whole before each, so this is the least a
stretch can cost. The table is health lost, counted in drinks.

| Stretch between two rests | Careful | Careless | Deaths with no drink (careful / careless) |
|---|---|---|---|
| The road and the dungeon's first five undead | 0.8 to 1.3 | 1.0 to 2.0 | none |
| The wolves' den and the old wolf | 1.8 to 3.0 | 2.2 to 2.6 | none |
| The watchtower: four outlaws and their chief | 2.9 to 4.4 | 3.9 to 5.3 | 0 to 3 / 0 to 1 |
| The dungeon hall: eleven undead, two wraiths | 1.5 to 2.2 | 1.9 to 2.3 | none |
| The Warden | 1.7 to 1.8 | 3.6 to 4.1 (on its jump-in) | none / every try, in about 40 s |

The route puts no rest between the dungeon hall and the Warden: together they cost a careful player 3.2 to 4.0 of
the five or six carried. A rest came every three to nine minutes of the fighter's time, which does no exploring;
for a person, perhaps every ten to twenty.

**The nine big fights.** On their jump-ins, with a starting character (110 health, so a drink is 55 and the bar is
two drinks; the Warden's character has 130). "Reads it" is the fighter each fight's own session wrote, which answers
that enemy's warnings (devlogs 3397 to 3412): how many drinks it used. "Does not" is mine: it walks in, swings, and
rolls or blocks only an ordinary swung blow; it cannot die, its lost health is counted, and the column is how many
drinks it would have needed to live.

| Fight | Reads it: drinks used | Does not: drinks needed | How long |
|---|---|---|---|
| The Warden | 0 to 2 | 0.5 to 2.5 | 1 to 2 min |
| The bear | 0 to 1 | 0 to 1.6 | 30 to 40 s |
| The quilled stalker | 0 to 2 | 0.3 to 3.6 | 30 to 60 s |
| The Clearing Light | 0 to 2 | 1.7 to 5.3 | 30 to 100 s |
| The cave troll | 0 to 3 | 9 to 20 in three minutes, and it still stood | 1.5 to 3 min |
| The duelist | 0 to 2 | 0 to 2.4 | 20 to 90 s |
| The gargoyle | 0 to 1 | 0 to 4.5 | 1 to 3 min |
| The mimic | 0 to 1 | about 1 (its session's plain fighter died with it nearly dead) | 30 to 60 s |
| The fire elemental | 0 to 1 | 7 to 22: it stands in the fire | 1 to 3 min |

**What the numbers say.**
1. A player who reads a big fight needs none to three drinks. One who does not needs more than the flask's three
   or four on five of the nine: up to five on three of them, and the troll and the fire elemental cannot be
   out-drunk at all. **The flask's size is what makes reading the fight matter.** That is why the Warden feels the way it does.
2. Draughts take that away. Five in the inventory (90 gold, or an evening's drops) are worth four more drinks,
   taken with the world stopped. That carries a player who reads nothing through seven of the nine.
3. Three or four drinks is about the right size for the vale: its hardest stretch uses three to four and a half of
   the five or six, for a careful player meeting enemies one at a time.
4. Herbs do nothing.

## Four whole models

For each: a boss, a long dungeon, an hour of wandering; what you gather, buy and upgrade; the buttons; the work; co-op;
what could go wrong. Sessions are builder sessions, first guesses.

The buttons the game reads now: `flask` (R, pad Y), `spell` (F, LT), `sheath` (X, D-pad down), `sneak` (D-pad up),
`inventory`, and the fighting ones. D-pad left and right and the number keys are free.

### A. The flask alone

*The only thing that heals in the field is the flask. Healing Draughts go; chests and enemies give coin, arrows,
embers and gear in their place. Food is flavour, or is taken out.*

- **Where it refills.** Any rest: a bed, a fire, a shrine. More of them: one within about 500 m of anywhere on a
  road, one at every dungeon's door, and inside a great dungeon a carving that fills the flask once, as a carving
  already feeds an enchanted blade (plan 1.13).
- **How it grows.** More drinks, from 3 to perhaps 7 over the game, one from a herbalist in each region as Mira
  gives the fourth today. Each drink heals half your health, so it grows as your health does.
- **What herbs are for.** The errand that earns each new drink, and coin. Alchemy (plan 2.6) makes only potions that
  do not heal, or is cut down.
- **A boss.** As the Warden is now. Every try starts the same. You win by reading it.
- **A long dungeon.** Each stretch between two refills is a puzzle of how few drinks you spend. The builders set the
  difficulty by where they put the refills.
- **An hour of wandering.** Nothing to manage, and nothing to find that helps you live. After the errand, a herb is
  4 gold.
- **Buttons.** None new.
- **Work.** About 2 sessions: take draughts out of loot and shops, show the flask in the inventory, say how it
  refills. Then a rest or two per region from the places builder as each is built.
- **Co-op.** The best of the four. Each friend has their own flask, nothing leans on the pause, and the fight is the
  same size for everyone.
- **What could go wrong.** It is the "true souls-like" you named, and the brief says *not* a punishing one. Your worry
  about herbs stands untouched. Chests lose a kind of reward when you have just asked for more reward for exploring.

### B. Potions alone

*No flask. Healing potions in three or four strengths: brewed from herbs at a mortar (an alchemy station), bought, or
found. Herbs have three or four effects each, learnt by tasting and by brewing (your 30 Sep answer).*

- **How many you carry.** As many as you like in the inventory, but only the **belt** can be reached in a fight:
  four loops, more on a better belt. With enemies near the inventory will not hand you a potion.
- **What stops drinking through a boss.** Three things, and it needs all three: the belt's size; a drink takes a
  second, as the flask does; and a potion heals over four or five seconds, a second one drunk meanwhile adding only
  what the first has not yet given.
- **A boss.** Won partly before it starts: what you brewed and what is on the belt. A strong brewer has a softer
  fight than a poor one, so "one tuned experience" no longer holds. Lose with a thin belt and the answer is to go
  and pick herbs, which is the chore you have turned down before.
- **A long dungeon.** The belt is refilled from the inventory between fights, so a dungeon is as long as your
  stock. A hoarder never runs low; a new player runs out.
- **An hour of wandering.** The best of the four. Every plant is a future potion, tasting one teaches something,
  and a new region's herbs are a reason to go there.
- **What you gather, buy, upgrade.** Three to five herbs a region; recipes found by trying; a better mortar and
  still; an Alchemy skill raised by brewing; a bigger belt.
- **Buttons.** `flask` becomes *use what is on the belt*. Two new actions step along the belt (D-pad left and right;
  keys 1 to 4 drink a loop directly). A weapon swap is a third new action (below).
- **Work.** The most. All of alchemy must exist before anything heals at all: herbs and effects, the brewing page,
  the belt and its place on screen, new loot and shop lists, and every fight tuned again. About 9 to 11 sessions,
  plus plants in each region, and tuning that never quite ends.
- **Co-op.** It works, since the belt needs no pause. But each friend's stock differs, so the same boss is four
  different fights. Handing a friend a potion is a nice touch.
- **What could go wrong.** Hoarding ("too good to use"); the best potion bought, not made, which is "buy
  more/better"; boss fights that cannot be tuned because nobody knows what the player walked in with; an inventory
  full of bottles.

### C. The brewed flask (my pick)

*One flask on R, and it is the only thing that heals quickly. It always refills when you rest. Herbs decide how good
the refill is. Brewed potions do other things.*

- **The refill.** A rest fills the flask for nothing with a **plain steep**: each drink heals about four-tenths of
  your health. If you have the herbs for the **steep** you have chosen, the rest uses them (two or three herbs a
  refill, not a menu: it happens as you sit down) and each drink heals half or more and carries the steep's gift.
  You are never without healing, and you are always a little better off for having picked what you passed.
- **Steeps.** Chosen at a mortar: Mira's table, any apothecary, later the cabin of your ship. Moonwort is the
  healing base; a second herb adds its gift to every drink. First guesses at gifts: keeps mending for a few seconds
  more; gives back stamina; turns fire aside for half a minute; clears poison; warms you in the cold. A steep is
  learnt by tasting herbs and trying pairs, as your alchemy answer has it.
- **Healing Draughts stay, with a new job.** A draught pours one drink back into the flask, and only with no enemy
  near (the rule a rest already has). You carry three at most. This is the B you picked on #2831, with that one rule
  added. So a chest can still hold something that keeps you alive, a boss is still fought on the flask alone, and a
  long dungeon is the flask and three more.
- **Nothing in the inventory heals at once.** Food mends slowly (boar meat: its 26 over ten seconds, stopped by a
  blow), so it is for the road between fights and the flask is not spent on scratches.
- **Other potions** are what alchemy (plan 2.6) makes, and none of them heals: stamina, resistances, sight in the
  dark, breath under water, an oil for a blade, a poison for arrows. They sit on a small belt with a button of
  their own.
- **How the flask grows.** More drinks: one from a herbalist in some regions, 3 to about 6 over the game, as Mira's
  fourth today. Better drinks: the Alchemy skill, raised by brewing and tasting, lifts what a steep heals. Richer
  steeps: each region's herbs open new gifts.
- **A boss.** The Warden as it is now: three or four drinks, each a second you must find. And one new decision made
  beforehand: which steep. The fire-proof one against the fire elemental is the weapon-and-word choice of plan 1.8
  again, for the flask.
- **A long dungeon.** The flask, three draughts, and a carving somewhere inside that fills it once. Enough to be
  generous; not endless.
- **An hour of wandering.** Herbs are always worth picking, because every rest uses a few. A new herb is a new
  steep to try. Food mends you as you walk. Nothing is lost by ignoring all of it but the better drink.
- **Buttons.** `flask` stays R and Y. Two new actions for the belt: `belt` steps to the next potion (D-pad left)
  and `use` drinks it (D-pad right); keys 1 to 4 drink a loop directly. One for weapons, `swap` (key G; on a pad,
  hold D-pad down, which tapped is still the sheath): it changes between two sets of what is in your hands, say
  sword and shield, and bow. That is the hotkey idea of your note, and it stands whichever model you pick.
- **Work, in three steps, each playable by you before the next.**
  1. *Your B, and the pause closed* (1 session, systems). The flask in the inventory with its drinks and "refills
     when you rest"; a draught pours a drink back, not with enemies near, three carried; food mends slowly.
  2. *Steeps, with alchemy* (4 to 5 sessions, systems; plan 2.6, already owed). The mortar's page, herbs with
     effects, tasting, the plain and the steeped refill. Two or three more herbs in the vale (places, 1 session).
  3. *The belt and the swap* (2 sessions, systems and interface). The other potions, their two buttons, the weapon
     swap, all three on screen.
  About 4 sessions more than the plan already holds.
- **Co-op.** Good. A flask each, nothing leans on the pause, and the fight's size is set by the flask, not by a
  hoard. A picked herb is gone from the host's world for three days: whether friends share plants is a small open
  rule.
- **What could go wrong.** It is two things to learn where A is one. If the plain refill is too good, herbs are
  ignored again; too poor, and picking them is a tax. One best steep, found once, makes the choice dull: the gifts
  must matter in different places. "Only with no enemy near" must be shown plainly or it will feel like a bug.

### D. The flask for the fight, the pack for the road

*The smaller hybrid. The flask as it is today, and it never changes but for more drinks. Everything else that heals
(draughts, food, brewed mending potions) heals slowly, over ten seconds or so, and a blow stops it.*

- **A boss.** The flask alone, as now.
- **A long dungeon.** Fights on the flask; between fights you mend from the pack. Only a single fight can wear you
  down, never the dungeon as a whole. The flask still refills only at a rest, so it is what sends you home.
- **An hour of wandering.** Close to Elder Scrolls: eat, drink, pick, brew. Herbs matter for everything except the
  one heal that decides a fight.
- **What you gather, buy, upgrade.** Herbs and potions as in B, with no limit; flask drinks from errands, as in A.
- **Buttons.** As C.
- **Work.** 1 session for the rule, then alchemy and the belt as already planned (2.6, and 2 sessions).
- **Co-op.** Good, for C's reasons.
- **What could go wrong.** Two kinds of healing stay, which is what the critic's question began with, though now
  with a job each. The flask has nothing to grow into but its count. And slow healing without limit means stock
  still softens everything but the single fight.

### Side by side

| | A. Flask alone | B. Potions alone | C. Brewed flask | D. Flask and pack |
|---|---|---|---|---|
| A boss stays tense | yes | only if three limits all hold | yes | yes |
| Herbs matter | no | most | yes, at every rest | yes, off the flask |
| Things to keep stocked | none | many | a few herbs; never needed | many; never needed |
| Same fight for every player | yes | no | nearly | yes in a fight |
| New buttons | 0 | 3 | 3 | 3 |
| Sessions beyond the plan | 2 | 9 to 11 | about 4 | about 1 |
| Co-op | best | workable | good | good |

## How other games have handled it

In general terms, and copying none of them.

- **Games built on a refilling flask** began with a fixed count refilled at a checkpoint that also brings the enemies
  back. Almost all of them then added things to find for it: pieces that add a drink, pieces that strengthen one, a
  choice of how to split drinks between health and magic, and in later ones a second flask whose effects the player
  mixes. The open-world ones also hand a drink back for clearing a camp, so that exploring does not mean walking
  back to rest. The lesson: a bare flask did not stay bare anywhere. Players wanted to find things for it.
- **Games built on potions** began with a bag of bottles and a menu that stops the world, and drinking through any
  fight was the well-known result. Their later answers were limits: a drinking motion, healing over time, a shared
  wait between potions, a poison meter that fills as you drink, a belt with a few slots, a cap on each kind carried.
  One well-loved answer is nearly a flask: brew a potion once, and it refills by itself whenever you rest so long
  as you carry the common base. The lesson: every potion game ends up building a cap.
- **Hunting games** cap each potion carried, let you make more in the field from what grows there, and make
  drinking slow and risky. Gathering then matters in the middle of an outing, not only before it.
- **Survival games** make food a slow, lasting mend with a few slots, and keep fast healing rare.

The two kinds have been walking toward each other for years: a capped heal for the fight, things the player makes
that change it, slow healing between fights. Model C is that meeting point, sized for this game.

## My recommendation, and why

**C, the brewed flask, built in its three steps.**

1. **It keeps what you like best.** The Warden is tense because healing runs out, and the numbers show the flask's
   size is what makes reading a fight matter. A, C and D keep it; B has to rebuild it
   from three rules and then tune every fight for a player whose belt nobody can know.
2. **It answers your worry directly.** In C a herb is not for a side system; it goes into the one thing you drink
   in every fight. Of the four it is the only one where picking a herb and beating a boss are the same subject.
3. **It is not a chore.** The flask fills without herbs. You chose magicka that comes back by itself over a stock
   of potions for the same reason. Herbs make it better; they never stand between you and trying again.
4. **It is not "buy more".** The count is earned by errands, the strength by a skill raised by use, the gifts by
   finding herbs. A shop sells the plain draught and little else.
5. **It adds a decision** (the brief's first feeling): which steep for where you are going.
6. **It keeps co-op and the fixed difficulty**, and closes the pause hole whatever else happens.
7. **It can stop early.** Step 1 is your B. After it you have, near enough, model D to play. If the flask with slow
   food already feels right, steeps need never be built and little is lost.

**What would change my mind.**
- If, playing step 1, running out of drinks in the open world feels stingy and not tense, the game wants to lean
  toward B: then keep the flask for dungeons and bosses and let potions loose outdoors.
- If steeps, once built, come down to one best recipe, cut them back to D rather than adding more herbs to fix it.
- If you find you want fights you prepare for more than fights you read, B is the honest answer, and its three
  limits are written above.
- If a simpler game matters more to you now than herbs do, A costs two sessions and can grow into C later; nothing
  in A is thrown away by C.

## What stays open after your choice

Whichever you pick, these are yours later, each as its own short question:

1. **Rests.** How close together, and whether a rest always brings the enemies back. The Deepwood has none yet.
2. **The numbers.** Drinks at the start and at the end of the game; what a plain and a steeped drink heal; how many
   draughts are carried. All by play.
3. **The healing word.** With a staff in hand it heals 45 every three seconds or so, without end. It needs a limit
   under any model (it is behind the Warden, so few have met it).
4. **The well and Edna.** Free healing in the village is harmless; say if it should stay.
5. **Which herbs, and their names.** Each region's plants are the places builder's and the writers'.
6. **The weapon swap.** How many sets, and whether a set includes the shield or torch hand.
7. **Death.** Today you wake at your last rest with a full flask. Under C, whether the herbs a rest used come back
   with you (I would say yes: death costs a reload, nothing more).
8. **The inventory in a fight.** Step 1 stops healing from it. Whether it should stop the world at all is a
   co-op question for later.
