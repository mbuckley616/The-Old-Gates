# Writers’ room, session 19: the board, first question — the pirate

Laid out by Ruth, the chair. 2 Jan 2027. The question is brief 4208’s, from beat 6 of the ten beats, whose shape Michael approved on 17 Dec 2026.

## The question
**Somewhere out at sea there is a pirate called Oswy Blackhand. You have to run him down and board him, because he is carrying something you need. Who is he, and what do you do with him once he is beaten?**

**What a pitch is tonight.** Two from each writer, about 100 words each, and not two of the same. Each says, in this order:
1. What you see first of him, before anybody speaks. The picture comes first.
2. How you catch him. What you do with your hands. He must not come to you, as every other raider does.
3. Who he turns out to be, in what he does and not in what is told about him.
4. What he is carrying, as a thing you could pick up, and how you see what it does.
5. What you do with him. Sparing him and sinking him must each cost you something, and neither may be plainly right.
6. What is different afterwards, ashore or at sea, for a player who did the one and for a player who did the other.

Then the picture it grew from, and what it would cost to build: what stands already, what is changed, what is new.

**How it is told.** As what the player sees and does, in order. An evening at the most. No lore word before the thing itself. Nothing that has to be explained twice.

## What Michael has said that bears on it (`docs/decisions.md`)
- **Small, and good.** “Quality over quantity.” A hand-built world.
- **Raiders and Markmen** (29 Dec): “When we say the raiders’ snow island, we mean the Markmen, right? They are tall, burly vikings, but they aren’t all necessarily raiders.” He wants them “noticeably larger, not just a touch bigger than average.”
- **A captain who is beaten** (31 Dec): “I’d rather the raider captain get ‘downed’ when he or she is defeated, force a dialog exchange, and either ask for mercy or a swift death, in order to spare their crew (or themselves).” That is built, and every raider captain does it. Oswy’s ending must be more than that again.
- **Captains** (28 Dec): “I don’t like the ship’s boy. It should just be a less experienced captain, not a boy.” So no child for a pirate. “some may ask for more, some may be forgiving, some may be cruel.”
- **Mildred** (28 and 29 Dec): “I actually really like Mildred’s character, either as a crewmate or as a rival.” But: “maybe hamming it up a bit much for raiders that she may not even know. Them calling out to her and her having a back and forth with them is too much.” If she is aboard she gets one line or none.
- **Crews that cheer:** “corny and not adding much value.”
- **Against leading by the nose.** Of a chase over the water: “It’s too scripted. I kept trying to see what would happen if I stopped.” Of talk: “Feels like we are railroading you through a conversation sometimes when other questions could reasonably be asked.” Questions stay, and can be asked again.
- **Against saying it outright** (2 Jan): “I want to avoid saying anything that explicit up front.”
- **The ring of the seven captains** (31 Dec), whom you beat and may not kill, is his own and is approved. Oswy is no eighth.
- **Bram’s hammer** (21 Dec): you take it from the burned village and carry it. The pirate does not have it, never had it and is not after it.

## What is fixed
- **Where it comes.** Your village has burned, and Bram the smith is dead. You carry his hammer. The Crown has given you a ship. Lord Caldric, who rules the city of Ironhaven, has asked you to go and look at four great gates over the sea, two on the cold island (the Mark) and two on the warm one (Aurenne). You have just put to sea with your crew. **This is the first thing that happens out there,** before you have landed anywhere.
- **What he carries** is what makes Bram’s hammer able to break a great gate.
- **You may spare him or sink him.** Both must be real.
- **He is a Markman, and a free captain:** nobody’s subject. In the story bible he moves things by sea for people who will not say they asked him, and he keeps a log written “to the one who reads over my shoulder”. That phrase is Michael’s and is free to use. In the bible, what he carries is for Varek, the villain, though he may not know whom he works for.
- **Port Blackhand** is his haven: a real town, and it stands (below). Nobody in the game has ever said why it has that name.

**A great gate, for anyone who has lost the thread.** An enormous old building with a wheel of stone rings at its heart. The wheel keeps part of the world going: wind, water, the weight of things. Somebody has jammed each wheel by driving a wedge of **black stone** into it, covered in tiny, neat writing. You have been in two. At each you could pull the black stone out and let the wheel turn (*mend it:* the land heals, you get some power), or pull the light out for yourself (*take it:* more power, and the country round it goes bad). Varek does the jamming. Of the
black stone he says to your face: “A wedge is the only way I have to stop one.”

## A snag, for the whole room
In the ten beats, as Michael approved them, you cannot do anything to a great gate without a tool: the hammer breaks, and later a lock locks. But since 28 Dec **your bare hand is enough:** at the three gates that are built, you mend or take with your hand, he has passed it, and it stands. Nobody has said what the hammer then does that a hand cannot. The page that designed the gates lists it as open.
So **a pitch must show what this thing does, in a way a player would see at once,** and it must leave what is built alone. Two facts to lean on: what you do by hand can be changed back, by you or by anybody; and the end of the story only opens when all six gates are “alike”.

## People he must not be again
1. **Mildred:** loud, red-haired, funny, a raider who tried to steal your ship and may now sail with you.
2. **The five raider captains** you meet at sea: one who treats it as trade; a fat greedy one in a hat; a frightened new one whose sword shakes; an old one who was once let go himself and leans on a mace; a silent woman in black who just kills you. All five chase you, and all five go down on one knee and ask.
3. **The seven captains** of the city of Caer Slíge: Osk, Svala, Hakon, Gunnar, Ketil, Inga, Eirik. Each is ashamed of or sorry for something long ago. Nina’s objection to them was: “By the fourth I know the trick: tough person, hidden hurt, pick A or B.” **So Oswy has no hidden hurt.**
4. **Varek:** a quiet old man who keeps a book of names. If Oswy keeps a log, it must not be another book of the dead.
5. **Halfpay,** a soldier who is owed eleven weeks’ wages. Oswy is not about being owed.

## What the game holds tonight (read in the code)
**Port Blackhand** (`world/mark-port.js`, `mark-rooms-captains.js`, `mark-rooms-alehouse.js`). A town on a black beach, and nobody there has ever built a house: every ship they take is stripped, hauled up, turned keel up and lived in. You come in under two crossed horns. **In the square stands a black wooden hand, as tall as a house, open, fingers up.** Nobody says whose. The captains’ hall is the biggest ship they ever took, upside down: a long table with ten captains at it after dark, no two chairs alike and **no seat at its head**; eight figureheads
looking down; a painted black hand on a sheet; a bell; a chart to quarrel over. An alehouse in the hull of a fat trader. A half-built lookout, a whole prow stood on end, with the harbour light at the top. People live there by day and by night, and **none of them has a word of talk about him yet.** It is on test links, as the whole island is.
**The sea.** Traders, a Crown patrol ship and raiders sail it. A raider is a long low black ship under one huge black sail with a broken ring painted on it, and a red lantern on a pole. She is faster than you on every wind (16 to 19 metres a second against your 14 to 16), but only a little faster across it.
**A fight at sea** (`world/searaid.js`, on test links). She hunts you; her bowmen shoot; a man throws a harpoon on a rope into your side and hauls her in; you can cut the rope; they climb over in twos and threes, and you may jump to her deck instead and fight there. Up to fifteen of them. Two of your crew fight beside you. Beaten, the captain kneels, a talk box opens, you choose mercy or a quick death, and it is remembered.
**Not there:** a ship that runs away from you. You throwing a harpoon. Any other ship being holed, burning or going down (only your own can). Any other ship being kept from one day to the next. A raider’s ship has no rooms below.
**What you can do out there that they cannot:** climb your own mast, jump off it and glide. Skate over the water on ice as fast as a ship, if you have learnt it. Swim, dive, and climb up the side of any ship that is hardly moving. Sail through a squall, which hides you, or round the fog, or among rocks where a long ship dares not go.
**The waters:** green shoals with reefs; the deep blue with the longest waves; a storm that stands still; grey flat water round a bank of fog; white ice by the Mark.

## Who is aboard with you, perhaps
Gervase, an old ship’s carpenter. Sera, the lookout, from the burned village. Idir, the cook. And either Mildred or Wilf, a trader she once robbed. You may have none of them: it must work with an empty ship.

## The rules of talk
In the talk box, with answers to pick. Nobody’s words float over their head. Every question can be asked again. Names and lines are drafts until he passes them. No Chosen One, no prophecy. “Uplifting and exciting, never depressing to play.” He likes a picture, a choice with a real cost, and people who are funny without trying to be.

## Pictures
All in the repository.
1. **`docs/look/night/4028-square.jpg`**: the great black hand in the square at Port Blackhand, and the ships-turned-houses round it.
2. **`docs/look/night/4028-sea.jpg`**: the same town from the water, two long black ships at the jetties, and the leaning prow with its light.
3. **`docs/look/night/4037-captains.jpg`**: the captains’ hall inside the upturned ship, the odd chairs, the painted hand.
4. **`docs/look/night/3862-raider.jpg`**: a raider’s ship under her black sail, the ring on it broken.
5. **`docs/look/night/3911-chase.jpg`**: that ship closing on yours.
6. **`docs/look/night/4188-squall.jpg`**: the squall, from your own wheel.
7. **OG-079** (`docs/art/thumbs/OG-079.jpg`): five legendary figures; the first is a smuggler in a long red and blue coat with a lantern, who “feeds starving villages and runs blockades”.
8. **OG-049** (`docs/art/thumbs/OG-049.jpg`): legendary ships.

## Who reads this
Edmund, Rosa and Derek, each alone, one after another, because other work fills the machine. Nina is given none of it: only the pitches, by letter, and five lines on who she is in the game.
