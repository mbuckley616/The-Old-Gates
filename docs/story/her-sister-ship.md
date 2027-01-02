# Her sister ship

**A proposal (the writers’ room, session 18, 2 Jan 2027); for him.** The errand is his: “a merchant asking you to look for her sister ship”, one of the things met by chance on a crossing (`docs/regions/the-wide-sea.md`, his A, 29 Dec 2026). The room was asked what you find, and what you tell her. Two choices. Every name and line is a draft. The argument is in
[the minutes](sessions/018-minutes.md), what the sea holds today is on [the board](sessions/018-board.md), and the merchant’s half of A can be walked as a conversation ([the file](talk/draft-sister-yamina.json), for the *Dialog* tab).

![A trader of Aurenne alongside your ship, with the plank across, as it stands in the game](../look/night/3910-market.jpg)

**The same under both.** You meet her by chance on a crossing: early, late or never. Nothing in the story waits for her. Your crew call her out, she heaves to, and you can buy from her without hearing a word about it. Say no, or sail away, and nothing is lost: she asks again another day.

## A. In the cloud
*The room’s pick. About 20 minutes, and a second meeting later. 4½ sessions.*

![A squall, seen from your own wheel](../look/night/4188-squall.jpg)

1. **A morning crossing, with one black cloud over the water.** A painted ship lies near it. Her master has a cup poured for you before your foot is off the plank. A parcel tied with string is lying on the hatch. Nobody mentions it.
   > “There you are. You haven’t passed my other one, have you?”
2. **She has two ships.** “That cloud went over two of us and left one.” Ask who is aboard: “Glass, lemons and my daughter. And the men, of course.” Ask how she knows where the ship is: “She isn’t lost. She’s in there. At six it was the linen cupboard.” Ask why she doesn’t go in herself: “And have her think I was worried?”
3. **You steer into it.** Hard wind, hard rain, and hardly anything to see. You find the other ship by her bell, and by two lamps lit in the middle of the day. She is keeping under the cloud on purpose.
4. **The girl at the wheel is called Kenza.**
   > “You smell of lemons. She sent you. I’m nineteen, before you start.”

   She wants to go to Redmouth and mend boats. “There’s a man there. He let me hold the other end of a plank.” Why not sail there? “Her ship, her men, her lemons. The bag’s mine.” Has she told her mother? “I did tell her. She said how lovely, and gave me a ship.”
5. **You choose what to do about her.**
   - ***Get your bag. I’ll take you.*** “Now? Yes. No, now’s good. I’ve been packed since spring.” She sails with you, eats at your table, and gets off at Redmouth.
   - ***Come and tell her yourself.*** “Would you stand next to me? You needn’t say anything.”
   - ***I’m staying out of it.*** “No, that’s fair. Mind the plank, it’s wet.”
6. **And you choose what to tell her mother,** who is a mile behind the cloud, and does not ask. “Say you saw rain,” says Kenza. “You did see rain.”
   - **The truth.** “Redmouth.” She looks at the deck. “In those shoes?” Then she gives you the parcel off the hatch: a pair of winter boots. Nobody says how long they have been there.
   - **“I only saw rain.”** “Just rain? Well, thank you for getting wet. It’ll be the next one.” From then on she sails into every black cloud there is. Meet her in one, soaked to the skin: “Looking? No, no. We like the rain.” One sentence mends it, any day you like.
   - **You bring Kenza, and say nothing.** She gets a cup too, and the same “There you are”. It goes on for some time. Keep quiet long enough and she says it herself.

**Afterwards.** Kenza works beside the shipwright on Redmouth’s jetty, and mends your hull for nothing. If you left her where she was, or brought her to her mother and sailed off before it was said, she asks the next time you meet: “Are you going anywhere near Redmouth?” Once her mother knows, the two ships are seen sailing side by side again.

## B. The steady lamp
*About 15 minutes, and a second meeting on another night. 3½ sessions.*

![Your own deck by night, and two small lights a long way off](../look/night/3861-deck-night.jpg)

1. **A clear night. A merchant has every sail up,** chasing a small light low down ahead. It is her sister’s lamp. She has been after it since dusk and not gained a yard.
2. **You sail at it with her.** However long you sail, it gets no bigger. Nobody remarks on it.
3. **There is another small light, behind you both.** Turn for that one and it grows: a shabby old oak ship, with the sister aboard, waving. She has been following all night. The cook is on her ship, and the supper is going cold.
4. **You go back and tell the merchant, “She’s behind you.”** She looks round. Then she looks at the light ahead. “Then whose is that?”
   - **You shrug.** The next clear night you meet her, she is after it again.
   - **“It’s a star.”** “Who else knows?” She never chases it again, and sells to you cheaply for as long as you keep it quiet.
   - **You tell the sister.** The next time you see that shabby ship there is a gold star painted on her stern, and you pay what everybody pays.

**Afterwards.** The star is real. It hangs in the same place every clear night, over the sea and from every shore, from the first night of the game.

## The strongest thing against the pick
There is a right answer in A, and Nina found it at once: take the girl, tell her mother, and have your ship mended for nothing. Only the lie costs you anything, and it is the girl who asks you for it. And all of it hangs on one moving cloud. If the cloud slides off while you are talking, you have two ships in the sun a mile apart, and no story.

Against B: it is the easiest to tell a friend and the first to be forgotten.

## If you want A for less
**Two sessions:** the cloud, the two ships, both talks at half their length, and the truth or the lie. What goes is the girl sailing with you, Redmouth, the boots and the free mending.

## What needs his leave
1. **A: Kenza at Redmouth.** The hamlet’s story is his and approved, and she would be somebody new on its jetty.
2. **A: she mends your hull for nothing,** where the shipwright charges. It is the one thing in it that changes what you pay.
3. **B: a new star,** in every clear night’s sky for good.
4. **The names:** Yamina and Kenza, mother and daughter; the second ship is the *Kenza* as well. The two sisters in B have none yet.
5. **An idea for later, and no part of either choice: one house at Redmouth with a ship’s bow for its roof,** keel up, and smoke coming out of it. Its people are known for taking what the sea brings. A woman at the door has one line: “Gran came in on her. There should have been two.” One session. He knows that shore well, so he would see a picture first.

## For a builder
Read in the code, not run; the sizes are sums. One session is one builder’s evening. **★ is paid for once:** whichever of A and B is built second is 1¾ sessions cheaper, so both together are 6¼.

| | Under `src/` | State | A | B |
|---|---|---|---|---|
| The ships, their crews, the hail, the plank, the market | `world/seaships.js`, `seaships-crew.js`, `seaships-trade.js` | ready | 0 | 0 |
| The squall: its wind, rain and dark | `world/seasquall.js` | ready | 0 | |
| A passenger’s place on deck, supper, bed, going ashore | `game/crew.js`, `world/crew-aboard.js` | ready | 0 | |
| ★ A ship that is kept from day to day, saved, and put back where she was | `world/seakept.js` new; `world/seaships.js`, `seaships-course.js` | new | 1 | 1 |
| ★ A master with her own face and talk | `world/seaships-crew.js`, `game/seamasters.js` | changed | ¼ | ¼ |
| ★ Keeping pace with a cloud, or with another ship | `world/seaships-helm.js` | changed | ½ | ½ |
| The cloud waits until you have been in it; two ships tied together drift with it; lamps and bell by day | `world/seasquall.js`, `game/sail.js`, `world/seaships-trade.js`, `sealamps.js` | changed | ¾ | |
| The talks and what comes of them | `game/sister-words.js` | new | ½ | ½ |
| Kenza aboard, and below decks when her mother is near; bringing her to her mother | `game/crew.js`, `world/crew-aboard.js` | changed | ½ | |
| Kenza at Redmouth | `world/hullyard.js` | new | ½ | |
| Meeting them again | `world/seakept.js`, `game/seatrader.js` | new | ¼ | ¼ |
| The star; the gold star on the stern | `render/sky.js`, `world/seaships-kinds.js` | new | | ¾ |
| Her row among the things met by chance, test links, a check | `world/seachance.js`, `game/jumps.js` | new | ¼ | ¼ |
| | | | **4½** | **3½** |

- **She is one of the things met by chance, and not a second system.** Brief 4189 makes the list (`world/seachance.js`), and she is a row in it. A row needs three things that brief does not ask for yet: *when* (A: a morning with a squall; B: a clear night), *once* (when it is settled she is not drawn again), and *holds* (while it is open nothing else is drawn).
- **A’s rules.** Choose the squall and put the mother behind it; never choose the day. The player must have seen one squall before. The other ship keeps the middle of the cloud. It stops ageing when you say you will look, for fifteen minutes at the most. The mother follows a mile behind it. No raider hunts you until it is over. Kenza goes below before her mother can see your deck. If you take her, the old mate keeps the ship in the clouds: “He’d rather have the rain than my mother.” One passenger at a time.
- **B’s rules.** The sister is 800 metres astern. The star is the colour of a lamp, and is hung where a night’s sailing towards it is all open water. It shows over the sea and the coasts only: everywhere else a low light means a place.
- **Lemons are not in the game.** The traders sell glass and oranges; lemons are one new ware.
