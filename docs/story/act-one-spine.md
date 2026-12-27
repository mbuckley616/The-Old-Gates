# The first act, joined end to end

Session 3700, 27 Dec 2026. How Q3's end to Q7's end runs in the new game, **on test links only** (the world's flag `act`; the
ordinary game's quests, shut road and unburned village do not change). Every word shown is Michael's. *QW* is
[`quest_writing.md`](../quest_writing.md); *OG* is the old game's own code (`legacy-final`, `js/20-quests.js` and `22-dialogue.js`),
which QW names as the working version of Aldwyn's speeches and Oswin's burned talk, and which has not been polished since.

## The whole act, from waking, in the shape he has approved

His A of 24 Dec ([`the-wind-gate.md`](the-wind-gate.md)) moved the first gate to the Deepwood and barred the big one. This is the
act with that done. What is **joined** plays on the links now; **built** stands in the game but not in this order.

| | Step | Where it is |
|---|---|---|
| 1 | Wake in the crypt; down to the village | built |
| 2 | The big gate is barred, the Warden on its door | missing: he is the boss inside, and the door is open (his word: until the road is built) |
| 3 | *First Blood*: Bram's five dead | written and built, in the big gate |
| 4 | *Strange Markings*: Edna's ring, broken or locked | written and built, in the big gate |
| 5 | The Deepwood's small gate, where 3 and 4 go | the dungeon is built (`gate2`); no ring in it, no name |
| 6 | *The Merchant Knows*: Corwin, then the road | joined |
| 7 | Aldwyn; the Crypt of Embers | joined |
| 8 | Captain Brynn; the Vault of the Tide; twenty more | joined |
| 9 | The village burns; the wolf; Edna, Bram, Oswin | joined |
| 10 | Aldwyn's desk: the commission | joined |
| ? | Leave for the big gate, carried back to the Warden, who steps aside or is fought | missing: no words, and its place in the act is the question below |
| ? | The Wind gate climbed; its powers after it | the hall is built, its guards on test links (`gate-keepers`), the powers built |

**Where his old quests and this shape disagree**
- **Bram's five "inside the north door", "in the Shadows".** *Either* both early quests go to the small gate, in one trip (**my pick**:
  one place, and it has dead in it; but a first errand is then a kilometre and more from home). *Or* Bram's five are in the vale, at the barrow, and only
  Edna's ring is in the small gate.
- **Edna's ring "at the nave's end", and its keeper.** *Either* the ring is cut in the small gate's last room, behind the fire
  elemental, and Edna went down there at twenty-two (**my pick**: a change of place, not of story). *Or* her marks stay in the big gate, seen
  only late, which leaves her quest with nothing to do early.
- **"The three sites: Shadows, Embers, Tide" (Aldwyn).** *Either* "Shadows" becomes the small gate's name, once it has one (**my pick**: one word in
  each place). *Or* the line stands, and Shadows is the big gate you have not yet been let into.

**The question for him: when do you get leave to enter the big gate at home?**
- **A. When Aldwyn sends you home (my pick).** He already gives you a seal then and does not say what it is for. That is your leave. You come home to
  the fire with it, and go up to the gate when you are ready. No extra trip.
- **B. At the very end,** with the commission. Simple, but it means going all the way home once more after the story's last talk.
- **C. After the first dungeon in Ironhaven.** You come home while the village still stands and get your powers early. It means a whole extra trip there and
  back in the middle.

*In the code:* `barred()` in `game/act-one.js` answers no for now, and `LEAVE` keeps the errand's id free.

## The walks, and where a player would be bored
Walking is 4.3 m a second and running 6.9 while the breath lasts. Lengths are of the roads; the times, at 5.5, are estimates.

| Walk | Length | Time | After the first time |
|---|---|---|---|
| Ashenmoor to Aldwyn | 5.4 km | 16 min | new country all the way, and travel from any rest covers it after |
| Aldwyn to the Crypt of Embers | about 1.3 km | 4 min on foot | covered, both ways, from the wayshrine by the Crypt (Session 3708) to the inn in Low Town, once each has been found |
| the Lake Gate to the Vault | 0.5 km straight | 2 min | short |
| Home for the fire | 5.4 km | 16 min | covered at once: from the inn in Low Town to any wayshrine found in the vale. One who has found none but Ashenmoor's inn walks it, since that bed is gone |
| Back to Aldwyn | 5.4 km | 16 min | covered, from a wayshrine to Low Town |

**The dull one was the way back from the Crypt.** A wayshrine now stands where the cart track leaves the last good grass for the grey fields: straight
ahead of one who comes out of the iron door, 91 m down the track, and beside one who climbs out of the chimney. No nearer, because the dead
walk about the court by night. It is in the ordinary game too, on the city's country, which only the test links reach.

## The wolf in the square, measured
The hardest fight of the act, by a fighter in code that knows what is coming and answers it late, by a roll or the shield, and drinks when low. It had what the act gives by then: 160
health, level 9, the steel sword, the sworn man's mail, the round shield, three drinks. *With care* answers 78 blows in a hundred and strikes at openings;
*carelessly* answers 45 and swings whenever it is near. Five tries each.

| | won | seconds | health left | drinks used |
|---|---|---|---|---|
| With care | 5 of 5 | 184 to 209 | 92 to 145 | 2 or 3 |
| Carelessly | 4 of 5 | 88 to 106 | 123 to 143 | 2 or 3 |

**What it shows.** It is fair to one who arrives with what the act gives, and it takes most of the flask. Going at it is quicker than waiting for openings and riskier: the one loss came
in its last part, with the flask untouched. The sworn man's mail matters: the same careless fighter in Session 3681's lighter coat won one of five, a careful one four. Nothing in the fight was changed. A person has to learn what the fighter knew, and these runs cannot say how often they fall while learning it.

## Stage by stage

| Quest, stage | Where, who | What you do | His words, and when | Gives | Built already (jump) |
|---|---|---|---|---|---|
| **Q3 The Merchant Knows** 20 | the road north; Aldwyn in the Royal Herald's Office | walk the Deepwood into Ironhaven, tell him of Edna's marks | greeting QW; "Sigil markings on the deep walls…" OG; journal at the end QW | 60 gold, *Of Binding Stones* | the way `grise`; `iron-herald` |
| **Q4 The Crypt of Embers** 10 | Aldwyn, then the Crypt on the east heath | reach the oldest stone (room 9), look, touch nothing | his brief OG; "ready" QW as you look | | `iron-embers` (jumps `ironhaven-embers…`) |
| 20 | Aldwyn | tell him | "You saw them…" OG; journal QW | 100 gold | |
| **Q5 Lord Caldric's Commission** 10 | Captain Brynn at the Lake Gate, then the Vault | put down the eight on its floor | the order OG; "ready" QW at the eighth | | `iron-vault` (`ironhaven-vault…`) |
| 20 | Brynn | report | "Clean work…" OG; journal QW | a sworn man's mail, 120 gold | |
| **Q6 The Binding Stone** 10 | Aldwyn, then either dungeon | twenty more | "I've pieced it together…" OG; "ready" QW | | both |
| 20 | Aldwyn | report; he sends you home | "It's done. Good — sit a moment…" OG; journal QW | Aldwyn's Seal, 150 gold | |
| *The turn* | | **the village is burned from this moment** | nothing on screen but his lines | | `burned` |
| **Q7 The Rubbing** 10 | the road home | come home | "I need to get home. Fast." QW | | |
| 20 | the square | kill the wolf-thing | "burned to the ground" QW, as you see it; its own lines in the fight | the Mark, off the body | `burned-wolf` |
| 30 | the forge, the oratory, Edna's cottage, any order | see to all three; take the hammer | QW for each place; talk QW and OG, by who has been seen | the Forge-Man's Hammer | |
| 40 | Edna | "I saw to them both." | QW and OG; journal QW | the rubbing | |
| 50 | Aldwyn, the door shut | the Mark first, if you have it; the rubbing; the desk | QW, both branches | the commission | |

**The turn, for what is yours.** *The rented room* at Ashenmoor's inn ends with the inn. Its chest is found in the ruin, whole,
with everything still in it, for as long as you leave it. *The bed* there can no longer be travelled to or woken at; one
whose last rest it was wakes at the crypt hill. *Your horse*, if it stood in the village, stands on the road above it. *The
market* is not held. *Open errands* of the village (Tom's wolf, Corwin's box, Mira's moonwort) leave the list, unpaid and with no
word said; what was gathered stays in the pack, and Corwin's box can then be put in a chest or sold.

**Out of order.** Home before Q6 ends: the ordinary village. The stone looked at, or the eight killed, before being sent: it counts
the moment you are sent (and there is always a twentieth enemy: the Vault's come back at each rest). A talk left half way
begins again. The three places may be seen before the Mark is picked up, but not before the wolf is dead.

## Where his old text no longer fits

*Cut* and *changed* are what the test links show now. *Stands* is shown as written, and is his to judge.

| The words | Why not | The smallest mend |
|---|---|---|
| **The rubbing has already left Edna.** "Four pages, and the rubbing inside" (Q2's end, this game); then "She kept this. Thirty years" (Q7) | it goes north with her account, so she cannot hand it to you later | **cut** "and the rubbing" in three places: her line, the journal, the account's description. She keeps it |
| "go to the second floor", "reach the second floor" (Aldwyn, Q3, Q4) | the Crypt is one descent; "the lower floor" is true | **cut**; the other branch already says "Reach the lower floor" |
| "Find the sigils. … Touch nothing" against the old "touch sigil" | | looking is enough, as the dungeon's page settled |
| "a goblin's axe" (Bram, twice) | no goblins in this game | **cut** to "an axe" |
| "Twenty targets first", "Act One … I hand you Act Two" (Aldwyn, Q6); "Act Two begins at the gatehouse" (twice, Q7) | they name the game's own chapters aloud | **stands**; I would cut the sentences |
| "Shadows, Embers, Tide … one binding" (Q6) | since 24 Dec the vale's gate is wind's, barred, and six great gates are six powers | **stands**: which three is his |
| Kill counts: "five down in the Shadows" is this game's Q1 | since 24 Dec the first ring is to be the Deepwood's | not touched here |
| "He pointed me at…", Q1 and Q2's old journal | this game has its own, his | not used |
| "Heavy cuirass" (Q5) | no such item | the Crown's mail, which is what a sworn man wears |
| "by morning", "before the week is out", "deploys tomorrow" | nothing waits for a day | **stands**; Brynn has the order at once |
| "west of the keep" (the gatehouse) | the Lake Gate is south | **cut** |
| "carriage-masters", "the academies", Dagna's "back-room stock", "a kitchen two doors down" | none is in the game yet | **stands**, as promises |
| "across the realm" (QW), "across the Gatelands" (OG) | two versions | QW's |
| "Corwin and the children" (arrival) | fits: Edna says he drove them east | stands |
| "the kind of things that come out of the Shadows. More than I'd ever seen" (Edna) against the wolf alone | what came is not shown | **stands** |
| "Edna watched him fall. I saw what she saw" (Bram) | you may not have met her yet | **stands**; the map now points at her cottage first, though all three are free |
| Oswin sits, in the text | he does now, on the floor before the altar | none owed |
| Edna's "garden wall", "floorboard … next to the hearth" | both can be there | stands |
| "He went out the south side of the forge" | the forge's yard is on its west | **stands**; he lies in the yard |
| The Vault's last carving turns Varek to you (7A, backlog 5.6) | no line of his marks it in Q4 to Q7 | the flag is kept; nothing said |
| The Mark "around your neck" (Aldwyn's other opening) | here it is a thing in the pack, not worn | only "in your bag" is used |

## Missing altogether, and left silent
- A line for Aldwyn and for Brynn while a task is unfinished: they say the brief again. Between the wolf and the rubbing Aldwyn has
  nothing to say and cannot be asked; Brynn the same, once you are past the order.
- “Her name belongs to her mother to speak first.” (QW) has no moment that calls for it, and is not used.
- *Of Binding Stones* has no description. The prompts “Look at the sigils”, “See to Bram”, “Loot” and “Open your chest” are
  labels of the interface, not lines of his.
- What Aldwyn does with Edna's account. It leaves your pack as you tell him.
- Anyone at La Porte Grise, or on the road, remarking that it is open.
- A word for Tom's, Mira's and Corwin's errands ended by the fire, and for the chest in the inn.
- Oswin's and Edna's words once all is done; Bram has none by design.
- Which Brynn is: she is given a guard's kit and a face of nobody's.
- Any line where the Forge-Man's Hammer is taken, and its description (the canon's words are used).
- Lord Caldric is only spoken of. His first scene (QW, the safehouse) comes after this.

## The links
`act-one` (from Corwin, the whole of it), then one at each quest's start: `act-road`, `act-herald`, `act-embers`, `act-brynn`,
`act-binding`, `act-home`, `act-survivors`, `act-last`. `node tests/run.mjs act` walks it once.
