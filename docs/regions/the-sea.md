# The sea on paper (backlog stage 7; Session 3689)

This is the chart backlog stage 7 promised Michael before anything is built. **Nothing here is built, and nothing is a
specification until he has answered it.** The numbers are `the-sea-chart.mjs`, the maps `the-sea.html`, the painted views
`the-sea-draw.mjs`: change a number there and draw them again.

Three kinds of thing are on this page. **His word**: the sea free to sail, "maybe less intense"; a ship of his own as "your
own mobile base and storage system"; eight regions on three small islands. **The canon**: the three islands, Portclare,
Coeur de Vie, Caer Slige, raiders from the Mark and the Crown's patrols against them. **Drafts**: everything else, the seven
places and their names included. No story is made up here: a place that seems to want one says so.

**Made wide in Session 4097** (his note, 29 Dec 2026: "make the distances between the islands at least twice as vast. Getting
to another island should feel like a real journey"). The table and the chart below are as the sea was first built; it is now
Portclare to Aurenne 9.7 km (11½ minutes in an ordinary wind, 16 against it), Portclare to the Mark 14.0 km (17, 23 against),
the Mark to Aurenne 8.9 km (10½, 15 against). Along the home coast nothing moved. The seven places are spread over it, and the
rule of the distances is another one: something to steer for always, but it may be a light, a sail, birds or a hill on the
horizon, and once or twice in a crossing nothing is within two or three minutes. Every number is in `src/world/seachart.js`.

## 1. The chart

![The chart](the-sea.jpg)

The home island's coast is the game's own land wherever a region is built or drawn. The Mark and Aurenne are outlines at the
right size for two regions each, and no more.

| Way | Ordinary wind | Wind behind you | Wind against you | Distance |
|---|---|---|---|---|
| Portclare to Aurenne | 6 minutes | 5 | 8 | 4.7 km |
| Portclare to the Mark | 8 minutes | 7 | 11½ | 6.9 km |
| The Mark to Aurenne | 5 minutes | 4 | 7 | 4.0 km |
| Portclare to Redmouth | 3 minutes | 3 | 4½ | 2.7 km |

**The minutes are a guess until he has steered.** They rest on a ship of 14 metres a second: nearly twice your run, a little
under the magic sprint. A ship feels fast or slow by the water going past her and not by her number. The first test link, on
the vale's own bay, settles the speed. The islands are then moved nearer or farther to keep the minutes he chooses.

**One rule sets the distances: there is always something to steer for.** Along all four ways a harbour or one of the seven
places is never more than 1.3 km off, measured along each line.

### The seven places

Each is made by hand, each is the only one of its kind, and each is the best place in the sea for one thing you can do.

| | Place | What you do there | With no power at all? |
|---|---|---|---|
| 1 | **The dark lighthouse**, alone in the middle | Climb it from outside and in, and light it. It burns every night after and can be seen from every way across. There is a bed in it: a rest point at sea | **Yes** |
| 2 | **The ship on the rock**, a whole ship forty metres up a pillar of stone | The great jump reaches her deck. Nothing says how she got there | No |
| 3 | **The drowned town**, roofs under your keel | Tie up to the one church tower that is dry, and climb it. Dive to the streets | **Yes**, the tower |
| 4 | **The five rings**, stone rings on five sheer rocks | Glide through all five in a line. The rising air between them is weaker each time | No |
| 5 | **The fog that stays**, eleven ships moored side by side, nobody aboard | Leave your own ship and walk theirs, deck to deck, with the way back harder to find than the way in | **Yes** |
| 6 | **The island that breathes**, in a new place each day | Land, take what grows there, and get off when it dives. Only the magic sprint is quick enough; without it you swim and lose what you had gathered | Yes, at a price |
| 7 | **The blue ice**, a drifting mountain near the Mark | Walk into its hall. There is something in the hall | **Yes**, a fight |

So a new sailor with no power has four places to go, and three to look at and come back to.

- **The drowned town leans on diving,** which is still a test on its links. If diving does not stay, the town is its dry
  tower alone, climbed inside and out above roofs you can see and not reach.
- **The five rings and the ship on the rock** use the glide and the great jump as they are now, at their present cost.
- **The island that breathes** asks for the most new work: ground that moves with you on it. It is the last one built.
- **Sky ships** are a flavour at most: a far one crossing the sky, now and then. Nothing here depends on them.

## 2. One voyage, minute by minute

Portclare to Aurenne, the first time, an ordinary wind, late afternoon.

![Under way](the-sea-sail.jpg)

| Minute | What you see | What you decide |
|---|---|---|
| 0 | You take the wheel and let the sails down. The quay slides off. A red sail, the Crown's patrol, crosses the harbour mouth | How much sail among the moored boats |
| 1 | Clear of the headland. The coast opens behind you, the best view of the home island there is. The swell begins | Look back, or let your companion take the wheel and walk your own deck |
| 2 | A thin black pillar on the right, with something on top of it that cannot be there | Turn off for it, about forty seconds away, or hold on |
| 3 | The pillar is beside you: it is a ship. Aurenne is a line of tawny hills. Far off, a low green island that the chart does not have | The green island, or the port |
| 4 | A black sail ahead, turning toward you | Turn up into the wind, where her one great sail is no use and yours still draws; stand on or run before it, and she comes alongside; or make for the patrol (as built, Session 3862: it was written here the other way about) |
| 5 | She drops back, or there has been a fight on your deck. The water goes pale over a sandbar. The port has windows now | Cut straight over the sandbar at half sail, or go round |
| 6 | Bells, a stone quay, ropes thrown | Step ashore, or sleep aboard |

That is something to see or settle once a minute, and the raider comes on perhaps one crossing in three. **What it must not be
is six minutes of holding one key.** Three things see to that:

1. **She holds her course.** Let go of the wheel and she sails on as she was pointed. You can be anywhere aboard.
2. **You never have to sail a crossing twice.** Once you have tied up in a harbour, you can point to it on the chart in your
   cabin and give your companion the wheel. The hours pass, and you wake at that quay. With nobody aboard, a rest in your own
   bed does the same between harbours you know.
3. **Turning off is cheap.** On the ways to the other islands, one of the seven is never more
   than three minutes off, and mostly far less.

If the first test shows that a minute at the wheel is dull with all this in it, the islands move closer. That is a change of
a few numbers while the sea is still grey, which is why the test comes first.

## 3. The ship

![Her size, and what is aboard](the-sea-ship.jpg)

**Her size.** 28 metres of hull, two masts, seven and a half metres wide. She is under twice the length of Redmouth's biggest
boat (16 m), and longer than the Sky Leviathan (16 m). She is the brigantine of the concept art (OG-072), at its smaller end:
large enough to fight on, small enough to know every corner of.

**What is aboard.** Your cabin under the wheel, with a bed (a real rest point), a chest and the chart table; three more
chests below; a room with a table and a stove for whoever sails with you; a small hold in the bow, empty until there are
goods to carry. **What is in her chests is there in every harbour,** and she waits at the last quay you left her at. A
rented room's chest is kept in the save under the room's name; the ship's would be kept under hers in the same list, and
opened from the ship or from any quay.

**How she is steered.** Keys you know, doing what you would guess:

| Key | At the wheel |
|---|---|
| The use key | Take the wheel, or let go of it |
| Forward, back | More sail, less sail: stopped, half, full. It stays where you leave it |
| Left, right | Turn the wheel. She answers slowly at first, and turns tighter at half sail |
| The mouse | Look about. The camera stands off behind her, high enough to see past the sails |
| Map | The chart, with where you are on it |

**The wind helps and never stops you.** It is behind you, beside you or against you, and that is the difference between 16,
14 and 10 metres a second. A long pennant at the masthead shows it. She trims her own sails. You never zigzag, are never
stopped by a calm, and never touch a rope. Rain and mist come out to sea with you, as on land: a rough day rolls the deck
and hides what is far off, and that is all it does.

**What hurts her** is a rock under full sail, or a raider. What happens then is question 3.

## 4. What it costs, and what is not known

**Measured.** An empty square of sea with this ship, a pillar, a second ship and a far shore was put into the game to draw
the pictures on this page. It was made in 0.2 seconds and drew in 107 calls and 1.2 million triangles at High, against a
limit of 1,000 and 4 million. An empty sea is cheap. That was on a machine with no graphics card, so it says nothing about
frames a second.

**How it would work.** The sea is one more region, 12 km across, with no fine ground of its own: only the sea places have
that, each its own small patch. The three islands stand on its horizon in a rough copy of their own land. A coast is loaded
as you near it and the sea let go, still one region at a time. A coast takes 3.3 to 3.7 seconds the first time and a
twentieth of a second after that, so the first landfall anywhere is the hard one. The plan is to make the coast ready in
pieces while you are still minutes out.

**Not known, plainly:**
- **Walking a deck that moves.** Every floor in the game stands still. A body has to be carried by one that rolls, turns and
  moves at 14 metres a second, and so do a companion, an enemy and whatever falls on the deck. This is the largest risk of
  the stage, and it comes in the first piece.
- **Changing regions under sail without a dark moment.** The land crossings all go through a fade. At sea it might be hidden
  behind the horizon; it might need a short bank of mist. Nobody has tried it.
- **Waves.** The sea today is a flat sheet that shimmers. A swell that lifts the ship means a new water surface, and its cost
  on Michael's own machine is not known. The first test uses the flat sea and rocks the ship.
- **Distance.** The game has never drawn a place 12 km wide. Things far from the middle may shake. The usual cure is to keep
  the ship at the middle and move the sea.
- **The far islands' look** through the haze, and whether they pop as a coast is loaded.

## 5. The pieces, in the order they would be built

1. **A ship to steer in the vale's bay,** on a test link. The grey ship of these pictures, the wheel, the sails, the wind, the
   flat water that is there, and you walking her deck as she moves. One or two sessions. It settles the speed, the camera and
   the moving deck, and the chart's minutes follow from it.
2. **The sea in grey:** its square, the three islands on the horizon, the chart in the book, one crossing from end to end
   with grey blocks for the seven places. This is where the voyage of section 2 is judged.
3. **From a coast to the sea and back,** starting at the vale's bay, which is built. Portclare follows the Gilded Coast.
4. **The ship made properly:** her body, her cabin, the bed and the chests, how she comes to be yours. Then a companion
   aboard, and the wheel handed over.
5. **The sea's own looks and sounds:** swell, wake, weather, gulls, and night with the lighthouse lit.
6. **The four places that need no power:** the lighthouse, the drowned town's tower, the fog, the ice.
7. **The three that do:** the ship on the rock, the rings, the island that breathes.
8. **Other ships,** read by their sails: trader, patrol, raider. They pass, hail and chase; nothing is fought yet.
9. **Fights on deck,** after their design has been put to him (backlog 7.4). Whether ships carry guns is his call C10 and is
   not asked here.
10. **Goods between harbours** (backlog 7.5), last and small.

**What waits.** The crew, the captains and any story at sea are the writers' room's and his, and nothing above needs them.
How the ship is come by (won or bought at Portclare) is left to piece 4.

**What leans on the Gilded Coast's four questions** (#3203 to #3206): the capital's harbour mark goes if the city meets the
sea with gardens and no quay (#3204); how good minute 1's look back is rests on the great sight (#3203). #3205 matters only
if you first arrive by sea, which would need piece 3 before the coast opens. Nothing here leans on #3206.

## 6. The questions for Michael

**1. How long should it take to sail between two islands?** (picture: `the-sea-card.jpg`)
- **A. About six minutes.** There is something to see each minute, and you can skip any crossing you have already made. *(pick)*
- **B. About three minutes.** The islands sit closer, and there are fewer places between them.
- **C. Ten minutes or more.** A real voyage, with long quiet stretches.

**2. One ship, or several?** (picture: `the-sea-sail.jpg`)
- **A. One ship for the whole game.** She starts plain, and you improve her: sails, hull, cabin. *(pick)*
- **B. Start in a small boat** and trade up to bigger ships.
- **C. Own several,** and choose one at the harbour.

**3. Can you lose your ship?** (picture: `the-sea-hurt.jpg`)
- **A. No.** Beaten, she limps to the nearest harbour and you pay to mend her. Your chests are safe. *(pick)*
- **B. She can sink,** and you pay to raise her. Your chests are safe.
- **C. She can sink with what is aboard,** and you dive for it.
