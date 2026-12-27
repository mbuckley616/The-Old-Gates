# The first act, joined end to end

Session 3700, 27 Dec 2026. How Q3's end to Q7's end runs in the new game, **on test links only** (the world's flag `act`; the
ordinary game's quests, shut road and unburned village do not change). Every word shown is Michael's. *QW* is
[`quest_writing.md`](../quest_writing.md); *OG* is the old game's own code (`legacy-final`, `js/20-quests.js` and `22-dialogue.js`),
which QW names as the working version of Aldwyn's speeches and Oswin's burned talk, and which has not been polished since.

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
word said; what was gathered stays in the pack.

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
| "Edna watched him fall. I saw what she saw" (Bram) | you may not have met her yet | **stands** |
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
