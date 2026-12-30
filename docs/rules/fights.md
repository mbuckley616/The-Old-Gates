# Fights: enemies, blows, magic, the eye and how a body moves
For `src/actors/` and the fighting files of `src/game/`. The first part is the rules; a hook hands it to a session the first time it
touches one of those files. Numbers are sessions (`docs/devlog/`, and `build-log.md` beside this page).

## Musts
**The view is the hand's** (3684; his note: "somewhat annoying"). Nothing but a lock-on, a glider's turn, the saddle or a creature that has hold of you
may turn, tilt or raise it; the one exception is the great gates' half minute of held views (3913). With rock at your back the eye comes in along its own line and is never
lifted. In a tight place the body is drawn through, never the camera moved. An enemy high overhead tilts a locked view by `cam.tiltTo` and hangs out before the player.

**A new enemy**
- Its row in `KINDS` hands the fight to its module by `think`. It gets a row in `game/weakness.js` or is plain, a voice (`people.md`), a `family` if it is one of the dead,
  and a row of `NONE` (`game/headshots.js`) if it has no head to hit. Grades: `WHERE`, `WHO`, `ROWS` in `game/grades.js`.
- It must be readable from its pose and its sound alone: a ring, a line or a shadow on the ground asks `groundMarks()` whether to be **drawn**, and never decides anything.
- Too big or strange for the ordinary tests: `swept`, `within`, `shove`, `eye`, `aimAt` on the enemy itself. One that hides is asked for with `shown(foe)` and `hid(f)` before anything tells of it.
- One that beats a player who only clicks has `clearBlow` or `PRESSED` (`actors/clearing.js`), and from grade 3 `answers.js`. A grab is built on `actors/taken.js`.
- Enemies answer for each other by `band` and `gangs`; never grouped: the unique fights, what runs, the crypt's three, spiders. No two on one mark begin a blow within `TURN`.
- One that flies off carries `farLock` (`lockReach`, `actors/player.js`; 3884), or the lock on it is lost. The fog's crews take hold and never strike (`foggrab.js`).
- Its pain bends joints only within what they allow (3834). Its body is kept out of what is solid (`standOff`).
- A group is held to a place by its band's `lost(p)`: a leash set on one enemy is undone when the group is roused (4053).

**Damage and cost**
- Damage goes through `strike`; what does not asks `yours()` or `theirs()` itself (`game/challenge.js`). A foe's target is `targetOf(e)`.
- Blows have a rhythm (4077): `END` (`game/moves.js`) is the breath after a chain's last blow, whose extra is paid only into an enemy that missed, was parried or was staggered; a blow a shield turns ends the chain. Count one who only clicks with **every** weapon: the greatsword won 8 of 10 while the sword won none.
- `MAGE` (3927): darts and the ward cost stamina; held casts and spells cost magicka. Nothing a player casts draws on health. A better staff or wand never does more damage: it has a `casts` row.
- A gate's spell is had by `gateGives(school, how)` alone and its numbers read through `stats(id)`, never the row. `SPELLS.slan` and `caor` are for old saves: give neither.
- How a weapon hangs, is held or meets a body is the look only; what a blow does is read from the weapon at rest.
- Every weapon has a blow in the water, on top and under: a new one is given both (`game/waterfight.js`, whose head is the rule, and `waterblow-pose.js`; 3920).
- What is found is held by your level (`game/metals.js`, `foundAs`). A Healing Draught refills a drink where it lies: never carried, sold or in a chest.
- Hot ground: the first touch is free, and it never kills.

**Moving**
- A body carried by anything is let go when that thing ends or is replaced. A new climb is `st.climb = wayOf({ p, out, y0, step })` and writes no pose (3905); its pace is `PACES`.
- Only rising air lifts a glider. A horse goes the way you push, and only the player steers it. Skating ends when the key is let go.
- A move is earned at its stone (`earnStone`, `game/earned.js`), or given by `learn(k)`.
- An ally is a side of its own (`'ally'`), kept in `G.ally`, never in `G.foes`.
- Anything that divides by the last step must bound what it gets, and a frame's step is never negative.

**Measuring a fight**: `checks.md`, "Measuring". `G.bot` fights with a blade's habits, so it says nothing about a bow, a staff or a wand; a measure that held an old number of health is brought up by hand.

## What has bitten us here, word for word
- Under the sky a body's ground is held 1.25 m under the water's top (`actors/actor.js`; −1.25 in the vale): without it fall speed builds while swimming, and the
  landing kills.
- A blade is tested against a body at least 1.5 m tall (`game/combat.js`): the sweep passed over a 0.95 m wolf.
- Bodies are pushed apart by `apart()` in `main.js`, by their radii as they are (never radius × scale), and not while the
  player rolls.
- A move with no hit window (the flask, the word) has no `d.hit`: guard it. A missing aim yaw becomes NaN, and a NaN yaw draws
  the hero with no head and no cape.
- `Input.buffered(a)` takes the press it finds: `buffered('heavy') && this.grounded` ate every heavy press made in
  the air before anything after it could ask. Put the cheap condition first (Session 3370).
- One who stands on a floor more than 0.6 m over the land is held only by land that stands over the knees, as a body
  in the air is (`actors/actor.js`; Session 3393): the steep-rise rule asked the land's height whatever a body stood
  on, and refused every step along a ledge on a cliff. And a frame's step is never negative: in a slow start the first
  one was minus three seconds, and a runner was a kilometre away in a second (`main.js` clamps it; Session 3393).
