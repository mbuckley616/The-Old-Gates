# The first act: every line, in its new order

**Approved by Michael as they stand** (27 Dec 2026, his A on #3341, "Yes, use them"), written by Session 3801 and put into the game, on the act's links, by Session 3799. The order is [`act-one-order.md`](act-one-order.md), which he approved.
Any line can still be changed: the game's copy is `src/game/act-one-talk.js`.

**How to read it.** Each line has a key, who says it and what you have just done. Then one of three marks:
*his* (kept word for word: from `quest_writing.md`, the old game, or the game he plays now), *his, mended* (his with something changed; his words underneath),
*new* (ours). An answer with no mark is new. *Seen, in italics* is what somebody does; nobody speaks it. A name in [brackets] is filled in by the game.

**What each person is doing under the words**
- **Bram** may have carried you up that hill. He never says so. He asks if you are cold; he is tired of that hill; and the last time you see him he gives you the bread he forgot.
- **Edna** has laid out everybody who has died here for thirty years, and she did not lay you out. She sends you to the ring fort "for Tom", and is frightened.
- **Corwin** knows where the man in marble went. He only tells you whom to ask. The wagon is always packed.
- **Thurstan** is ashamed of the ones he sent before you. He keeps their names, and nobody has asked for them.
- **Captain Ronan** held his door while the village burned under it. Nothing came past him.
- **Brother Oswin** did not open the door to a child. He got up and opened it to you.

## 1. You wake in the crypt

Nobody speaks. The hints on the screen are Session 3785’s, and the journal’s two pages stand.

### The journal

**Out of the Dark** (name: *his*). Step 1. Nothing here changes; the crypt’s own hints are Session 3785’s.

- **10**, as you wake. Tracker (*his*): “Go down to the village in the vale”

  *his*
  > I woke on a stone bier in a crypt on a hill, with a rusted sword laid on me like a knight’s [or his words for the bow, the staff, the wand] and no memory of lying down. The door stood open on morning. There is a village below, and smoke, and somebody’s hammer going.

- **100**, in the village. Tracker (*his*): “Speak with Bram at the forge”

  *his*
  > Ashenmoor, they call it. Lime walls, thatch, a forge older than the rest. People looked at the hill I had come down and then looked at me.

## 2. Bram, and the four at the burnt farm

Which line opens: The first time → `first`; You put him off → `offer`; The four are not all dead → `wait`; The four are dead, but the tongs are still lying there → `tools`; All four are dead → `done`; The great gate is burning → `street`; Corwin has given you the road → `parting`; Any other time → `after`.

**`first`** · The first word anybody says to you. You have walked in at the forge.

*Seen, in italics (new):* *The hammer stops in the air. He sets it down on the anvil without a sound.*

*his, mended*

> You came down off the crypt hill. Nobody comes down off the crypt hill. They get carried up it. I’ve had the feet end of—
>
> Are you cold?

<sub>was: You came down off the crypt hill. Nobody comes down off the crypt hill. They get carried up it.</sub>

- “No.” → `hand`
- “I woke up there. I don’t know how I came to it.” → `woke` (his)
- “Where is this?” → `where` (his)

**`hand`** · You said you were not cold.

*Seen, in italics (new):* *He takes hold of your wrist the way he’d touch iron he wasn’t sure had cooled.*

*new*

> Warm. Right.
>
> I don’t know your face. I’ve been stood here trying to.

- “I woke up there. I don’t know how I came to it.” → `woke` (his)
- “Where is this?” → `where` (his)

**`where`** · You asked where you are.

*his*

> Ashenmoor. Last hearth before An Bealach Mór and the north door. My grandfather lit the first forge here and the village grew round it like moss round a stone.

- “I woke up on that hill. I don’t know how I came to it.” → `woke` (his, mended)
- “I’m not cold.” → `hand`

**`woke`** · You have told him, or he has seen it.

*Seen, in italics (new):* *He cuts a piece of bread, and then another, and forgets to give you either.*

*his, mended*

> Then you know less than I do, and I know little enough. Edna will want a look at you. That’s her side of it. I only do the carrying.

<sub>was: Then you know less than I do, and I know little enough. Edna will want a look at you. But not before I’ve had one.</sub>

- “Is that bread for me?” → `ask`
- “What needs doing?” → `ask`

**`ask`** · He looks at what you carry, and gets to what he wants.

*new* · if you woke with the sword

> That sword was laid on you, was it. Can you use it?

*new* · if you woke with the bow

> They left you a bow. Do you know what to do with it?

*new* · if you woke with the staff

> Is that for walking on, or for the other thing?

*new* · if you woke with the wand

> That stick. Is it the kind that does something?

- “Well enough.” → `errand`
- “I couldn’t tell you. I woke up with it.” → `errand`

**`errand`** · The same breath. He hates asking.

*new*

> There’s four men at the burnt farm, south-west over the fields. One gable and a chimney; you’ll see their smoke. It was a hen, and then it was a sack, and last week they had my grandfather’s tongs off that wall, and I stood here and let them.
>
> I’m not asking. I’m telling you where they are.

- “I’ll see to them.” → `go` (The errand begins)
- “Isn’t there a guard for that?” → `crown`
- “Not yet.” → ends (his)

**`crown`** · You asked about the guard.

*new*

> There’s Sera, and there’s one of her. And there’s the Crown’s man up at the north door, with all his spears, minding a wall. I walked up and told him. He wrote it down.

- “I’ll see to them.” → `go` (The errand begins)
- “Not yet.” → ends (his)

**`go`** · You have said yes.

*new*

> One of them has a bow.
>
> And come back on your own feet. I’m tired of that hill.

- “Farewell.” → ends

**`offer`** · You said not yet, and have come back.

*new*

> They’re still at the burnt farm. So are the tongs.

- “I’ll see to them.” → `go` (The errand begins)
- “Isn’t there a guard for that?” → `crown`
- “Not yet.” → ends (his)

**`wait`** · You come back before the four are down.

*his, mended*

> Four. I’ll know if it’s three. You’re at [how many], by the look of your sleeves.

<sub>was: Five. I’ll know if it’s four. You’re at [how many], by the look of your sleeves.</sub>

- “I need better steel.” → ends (his; His shop opens)
- “Farewell.” → ends

**`tools`** · The four are dead and you have come back without the tongs.

*Seen, in italics (new):* *He looks at your hands first.*

*new*

> You didn’t see a pair of tongs.

- “I’ll go back for them.” → ends
- “They’re only tongs.” → `only`

**`only`** · You said they are only tongs.

*new*

> They are.

- “I’ll go back for them.” → ends

**`done`** · You are back, with the tongs. He says less than he might.

*Seen, in italics (new):* *He takes the tongs and hangs them on the wall, and stands with his back to you until they stop swinging.*

*his, mended* · if you fight with the sword

> Four. Hm. You don’t look it.
>
> Here. That’s my work, not my charity — it was owed the moment you walked back.

<sub>was: Five. Hm. You don’t look it. Here. That’s my work, not my charity — it was owed the moment you walked back out.</sub>

*his, mended* · if you fight with the bow

> Four. Hm. You don’t look it.
>
> Here. I don’t make bows. This was my father’s, for deer. The heads on the arrows are mine, and it was owed the moment you walked back.

*his, mended* · if you fight with the staff

> Four. Hm. You don’t look it.
>
> Here. That’s my work, not my charity. I don’t understand a staff, so I did the parts I do: a foot on it, and four bars round the head. The marks I left alone. I didn’t like to touch them.

*his, mended* · if you fight with the wand

> Four. Hm. You don’t look it.
>
> Here. That’s my work, not my charity. There’s iron on both ends of it now. What the middle does is between you and the middle.

*Then:* He gives you the iron step of the weapon you woke with (the bow: the Hunting Bow and arrows), and 50 gold.

- “I’m obliged.” → `hammer`
- “You said you weren’t asking.” → `hammer`

**`hammer`** · He is not quite finished. He gives you his forge hammer.

*his, mended*

> Take this as well. It’s a forge hammer and it’s never been anything else. But things walk by night. The uncleared, we call them. They’re old mail with nothing left inside to bleed, and an edge only skates on them. Break them.
>
> Now go and see Edna. She won’t take my word for it that you’re alive.

<sub>was: Not with that, you won’t. Here. It’s a forge hammer and it’s never been anything else. But those things are old mail with nothing left inside to bleed, and an edge only skates on them. Break them. / Now go and see Edna. She has waited thirty years to tell somebody something, and I think it’s you.</sub>

*Then:* You have the smith’s hammer. First Blood ends.

- “I’ll go to her.” → ends (his)

### The journal

**First Blood** (name: *his*). Step 2.

- **10**, Bram has told you. Tracker (*new*): “Clear the outlaws from the burnt farm, south-west of the village (0/4)”

  *new*
  > Bram the smith asked me if I was cold before he asked me anything else. There are four men at the burnt farm, south-west over the fields, and the village has been feeding them. They have his grandfather’s tongs. He says he is not asking.

- **20**, the fourth is dead (if the tongs are still there, the tracker says “Find the tongs at the burnt farm”; once you have them, this). Tracker (*his*): “Return to Bram”

  *new*
  > Four of them, and a lean-to full of other people’s things. I have the tongs. Back to Bram.

- **100**, he has paid you.

  *his, mended* · if you fight with the sword
  > Bram counted nothing and believed me anyway. He put an iron sword in my hand — owed, he said, not given — and sent me to Edna, who is to say whether I am alive.

  <sub>was: … and sent me to Edna, who has waited thirty years to tell somebody something.</sub>

  *his, mended* · if with the bow
  > Bram counted nothing and believed me anyway. He put his father’s bow in my hand — owed, he said, not given — and sent me to Edna, who is to say whether I am alive.

  *his, mended* · if with the staff
  > Bram counted nothing and believed me anyway. He put a staff in my hand that he had shod himself — owed, he said, though he would not look at the marks on it — and sent me to Edna, who is to say whether I am alive.

  *his, mended* · if with the wand
  > Bram counted nothing and believed me anyway. He put a wand in my hand with iron at both ends — owed, he said, not given — and sent me to Edna, who is to say whether I am alive.

## 3. Edna, and the ring fort

Which line opens: The first time → `look`; You have not finished with Bram → `early`; Bram is done and she has looked at you → `send`; You have not been down yet → `wait`; You have been down, and the gate is burning → `back`; She has written it → `after`; Corwin has given you the road → `parting`.

**`look`** · The first time you go in at her door, whoever sent you.

*Seen, in italics (new):* *She puts two fingers under your jaw, and counts.*

*his, mended*

> So you’re the one from the hill. Sit down. Look at the window. Now at me.

<sub>was: So you’re the one from the hill. Sit down. My knees are bad and I will not say this twice.</sub>

- “Well?” → `oil`

**`oil`** · She has finished counting.

*new*

> You’re alive. I’ll look again tomorrow and see if you still are.
>
> There’s oil in your hair. Somebody laid you out, and did it properly. It wasn’t me, and in this village it’s always me.
>
> What do you remember?

- “A stone, and getting up off it.” → `nothing`
- “Somebody asked me my name.” → `name` (only if you heard the voice on the glass)

**`nothing`** · You remember nothing.

*new*

> Then leave it be. It may come back, and you may wish it hadn’t.

- “What now?” → `early` (only if you have not finished with Bram)
- “What now?” → `send` (only if Bram is done)
- “I’m hurt. Can you help?” → `heal` (his)

**`name`** · You told her about the voice.

*new*

> Did you give it?

- “Yes.” → `given`
- “It was a dream.” → `given`

**`given`** · Either way.

*new*

> I see.
>
> Don’t tell Finn that one. He’ll want it to be a ghost, and he’ll want to go up there.

- “What now?” → `early` (only if you have not finished with Bram)
- “What now?” → `send` (only if Bram is done)
- “I’m hurt. Can you help?” → `heal` (his)

**`early`** · She has looked at you, but Bram still wants you.

*his, mended*

> Bram hasn’t finished with you, and I’ll not have his leavings. Come back when he has.

<sub>was: Bram sent you? No. Then he hasn’t finished with you, and I’ll not have his leavings. Come back when he has. / You’re favouring that side. Sit.</sub>

- “I’m hurt. Can you help?” → `heal` (his)
- “Farewell.” → ends

**`heal`** · You are hurt.

*his*

> Hold still. It’s moonwort and it stings; that’s how you know it’s working.

*Then:* You are healed.

- “Thank you.” → ends (his)

**`send`** · Bram’s errand is done. She asks for something, and does not say why.

*new*

> Tom’s sheep won’t graze by the old ring fort. It’s west, in the wood under the scarp. Two stones stand at the gap, and in the middle there’s a stair going down.
>
> Somebody ought to look, and it isn’t going to be these knees.

- “Look for what?” → `what`
- “What is it to you?” → `you`
- “I’ll go.” → `go` (his; The errand begins)

**`what`** · You asked what to look for.

*new*

> If I tell you, you’ll see it.

- “I’ll go.” → `go` (his; The errand begins)
- “Not yet.” → ends (his)

**`you`** · You asked why it matters to her.

*new*

> To me? Nothing. I’m asking for Tom.

- “I’ll go.” → `go` (his; The errand begins)
- “Not yet.” → ends (his)

**`go`** · You have said yes.

*new*

> Take a light. And keep your hands off the floor.

- “Farewell.” → ends

**`wait`** · You come back before you have been down.

*new*

> In the trees, under the west scarp. You’d have mud to the knee if you’d been.

- “I’m hurt. Can you help?” → `heal` (his)
- “Farewell.” → ends

### Tom, if you ask him

**`sheep`** · Tom, once Edna has sent you to the ring fort. Your answer to him: “Edna says your sheep won’t graze by the ring fort.”

*new*

> They get as far as the bank and stop. Dog too. So I stopped taking them. Edna’s the first who’s asked.

- “Farewell.” → ends

### The journal (Edna’s errand, steps 3 and 4)

**Strange Markings** (name: *his*). Steps 3 and 4. It now ends when Edna has written her account; the ring in the small gate has a quest of its own (step 5).

- **5**, Bram has sent you. Tracker (*his*): “Speak with Edna, the healer”

  *his*
  > Bram says Edna will want to look at me.

- **10**, Edna has asked you to go. Tracker (*new*): “Go down under the old ring fort, west of the village”

  *new*
  > I am alive; Edna has counted. She says somebody laid me out, and did it properly, and that it was not her. Then she asked me to look down a stair for the sake of Tom’s sheep. I do not think it is for Tom’s sheep.

- **15**, you stand over the marks in its floor. Tracker (*new*): “Climb back up to the daylight”

  *new*
  > They were on their knees, all of them, and all one way, at a wall with nothing on it. There are marks cut in the floor. The cuts are still white. I stood where they had knelt and tried to think what lies on the far side of the rock.

- **20**, you come up the stair and see it. Tracker (*his*): “Return to Edna”

  *new*
  > The great gate. That is what they were facing. Its writing is burning, every line of it, and I can read none of it from here or anywhere.

- **100**, she has written it down.

  *his, mended*
  > Edna went into the old gates when she was young and found a ring of marks cut in a floor: not letters, and certainly writing. She made a rubbing and said nothing for thirty years. I have seen it now. It is the same writing.

  <sub>was: Edna went into that door at twenty-two and found a ring of marks cut in the floor at the nave’s end: not letters, and certainly writing. She made a rubbing and said nothing for thirty years. …</sub>

### On the screen

- “Bram’s Tongs”, in your pack: *new*, “A smith’s tongs, older than Bram. The grips are worn to somebody’s hand.”
- Looking at the marks in the ring fort’s floor (the prompt: “Look at the marks”): *new*, “Marks, cut in the floor. They are not letters. The edges are still white.”
- The gate, as you come up the stair: the line across the screen: *new*, “The great gate is burning.”
- “Edna’s Account”, in your pack: *his, mended*, “Four close-written pages, for a man named Thurstan in Ironhaven.”

## 4. The great gate stirs

It begins as you come up out of the ring fort, so it is burning while you walk home, and Edna is told of the kneeling under it.

### The street, one line each

Bram stands here too (`street`, below).

**`mira`** · Mira, the apothecary, who notices things.

*new*

> There hasn’t been a bird since it started. Listen.

- “Farewell.” → ends

**`tom`** · Tom, the farmer, who complains.

*new*

> My sheep are stood with their backs to it. All of them. I went round and counted.

- “Farewell.” → ends

**`finn`** · Finn, the boy. The one time he does not shout your name.

*new*

> [Your name]. Is it meant to do that?

- “I don’t know.” → ends
- “Go indoors, Finn.” → ends

**`sera`** · Sera, the guard.

*new*

> I told them all to go inside. Somebody asked me what from.

- “Farewell.” → ends

**`oswin`** · Brother Oswin, who writes everything down.

*new*

> I came out to write down the hour. I have the book here. I have not written the hour.

- “Farewell.” → ends

**`barnaby`** · Barnaby, the shopkeeper.

*new*

> Somebody tried to buy every candle I have. I said no. I don’t know why I said no.

- “Farewell.” → ends

**`nessa`** · Nessa, the innkeeper.

*new*

> There’s stew. It’s free. Will one of you please come in and eat it.

- “Farewell.” → ends

**`ronan`** · Captain Ronan, under the burning door.

*new*

> It hasn’t opened. That’s all I can tell you, and you can tell them that. It hasn’t opened.

- “Farewell.” → ends

### Bram, in the street and after

**`street`** · Step 4. The gate is burning and he is out in the street with the rest.

*his, mended*

> I’ve asked the council thirty years to take that door seriously.
>
> I’ve left the fire in. I never leave the fire in.

<sub>was: I’ve asked the council thirty years to take that door seriously.</sub>

- “What do I do?” → `edna`
- “I’ll leave you to it.” → ends

**`edna`** · You asked him what to do. (His old line about Edna, kept for here.)

*his, mended*

> Go and see Edna. She has waited thirty years to tell somebody something, and I think it’s you.

<sub>was: Now go and see Edna. She has waited thirty years …</sub>

- “I’ll go to her.” → ends (his)

**`parting`** · Corwin has sent you to Ironhaven. The last time you see Bram alive. Once.

*Seen, in italics (new):* *This time he gives you the bread.*

*new*

> Ironhaven. That’s a long road.
>
> On your own feet, mind.

*Then:* He gives you bread.

- “On my own feet.” → `after`
- “Who was Aldred?” → `aldred`

**`after`** · Any other time.

*his*

> Forge is hot. Say what you need.

- “I need better steel.” → ends (his; His shop opens)
- “Who was Aldred?” → `aldred` (only if Corwin has told you of him)
- “What is An Bealach Mór?” → `road` (his)
- “Farewell.” → ends

**`aldred`** · You asked who the man in marble was. (His own line, which had no place left.)

*his*

> My father spoke of Aldred. Said he healed three children in this village without asking a coin. Said he had a way of looking at things like he could see through them. I used to think that was just an old man’s exaggeration.

- “And now?” → `now`
- “Thank you.” → `after` (his)

**`now`** · You pressed him.

*new*

> Now you’ve walked in here.

- “I’ll get on.” → `after`

**`road`** · You asked about the road.

*his, mended*

> The great road. West through the wood, and north to Ironhaven. The Crown’s clerks write it “the Ballagh,” because they can’t be bothered with the rest. I can be bothered.

<sub>was: The great road. North through the pass to Ironhaven.</sub>

- “Thank you.” → `after` (his)

### Edna, told of it

**`back`** · You are back from the ring fort. The gate is burning over the roofs.

*new*

> I have eyes. I can see the gate. Tell me what was down there.

- “The dead, on their knees. All of them facing the gate.” → `kneel`
- “You knew.” → `knew`

**`knew`** · You said she knew.

*new*

> I was afraid of it. That isn’t knowing. What was down there?

- “The dead, on their knees. All of them facing the gate.” → `kneel`

**`kneel`** · You have told her.

*Seen, in italics (new):* *She sits down.*

*new*

> And in the floor. Was there anything in the floor?

- “Marks. Not letters. Cut this year.” → `show`

**`show`** · You have told her the rest.

*Seen, in italics (new):* *She is a while at the hearth, with her back to you. She comes back with a folded paper, black with charcoal.*

*new*

> Like this?

- “Like that.” → `confess`
- “What is that?” → `confess`

**`confess`** · Thirty years of silence. This is his, nearly whole.

*his, mended*

> My knees are bad and I will not say this twice.
>
> Thirty years ago I went into all three of the doors in this country, because I was young and nothing had ever hurt me. Nobody stood guard on them then. In the deep of the small one, in the Deepwood, there is a ring of marks cut in the floor. Not letters. I read four tongues and it was none of them, and it was certainly writing.
>
> I made a rubbing. I came home. I said nothing, for thirty years, because what would I have said?

<sub>was: In the deep of the north one, at the end of the nave, there is a ring of marks cut in the floor. (And no word of a guard.)</sub>

- “Why now?” → `why` (his)
- “You could have told Bram.” → `told`

**`told`** · You named Bram.

*new*

> Bram would have gone up there with a hammer. I had only just got him well.

- “Why now?” → `why` (his)

**`why`** · You asked why now.

*his, mended*

> Because the sheep won’t graze, and the dead walk by night, and it is getting worse faster. And because I am too old to go and look.
>
> You’ve seen one this year. All I have is a drawing. Wait while I write.

<sub>was: Because the sheep won’t graze the north pasture, and the dead walk by night, and it is getting worse faster. And because I am too old to go and look. So you will go and look. The end of the nave. Tell me whether the marks are still as I drew them. Take the rubbing — I know it by heart.</sub>

- (You wait.) → `account`

**`account`** · She has written it.

*Seen, in italics (new):* *She writes for a long time, and crosses nothing out.*

*his, mended*

> There. Four pages. The rubbing stays with me.
>
> This goes to Corwin, at the east edge by the fields. He is not what he sells himself as. He’ll know where it should go — and you’ll tell him exactly what you saw down there, because he will know anyway.

<sub>was: There. Four pages, and the rubbing inside. This goes to Corwin … and you’ll tell him exactly what you did in there, because he will know anyway.</sub>

*Then:* You have Edna’s Account. Strange Markings ends; The Merchant Knows begins.

- “I’ll take it to him.” → `ring` (his)

**`ring`** · As you turn to go.

*his, mended*

> If Corwin sends you to Ironhaven, the small door is beside the road. Go in. Tell me whether the marks are still as I drew them.
>
> There is a keeper before the ring; there always was. I got past it by being twenty-two. You’ll have to manage some other way.

<sub>was: The end of the nave. There is a keeper before the ring; there always was. …</sub>

*Then:* As She Drew It begins.

- “I’ll go and look.” → ends
- “And if they aren’t?” → `arent`

**`arent`** · You asked what then.

*new*

> Then I kept quiet too long. Go on, before I think about it.

- “Farewell.” → ends

**`after`** · You are still in the village.

*his*

> Thirty years. I keep saying it. Go on — Corwin’s waiting, and I’ve a hip to rest.

- “I’m hurt. Can you help?” → `heal` (his)
- “Farewell.” → ends

**`parting`** · Corwin has given you the road. She looks at you once more.

*new*

> Tomorrow, I said. Look at the window. Now at me.
>
> Still alive. Go on, then.

- “I’m hurt. Can you help?” → `heal` (his)
- “Farewell.” → ends

### Corwin

Which line opens: The first time you meet him → `first`; You have Edna’s account → `account`; He has already told you where to go → `later`.

**`first`** · The first time you meet him, at any time.

*his*

> A customer who walks out of a crypt. I do get the interesting ones.
>
> Corwin. I buy, I sell, I mind my own business and a little of everyone else’s.

- “I’ve something from Edna.” → `account` (his; only if you have her account)
- “What do you sell?” → ends (his; His shop opens)
- “Farewell.” → ends

**`account`** · You give him the four pages.

*his, mended*

> Edna wrote it down. Thirty years late and four pages long; that’s Edna.
>
> They want the Crown sent for, up the street. The Crown won’t read four pages. There is a man in Ironhaven named Thurstan who will. He keeps the Royal Herald’s rolls, and several other things. He will want this. He will want you.

<sub>was: There is a man in Ironhaven named Aldwyn who keeps the Royal Herald’s rolls, and several other things. He will want this. He will want you.</sub>

- “What am I walking into?” → `aldred` (his)
- “You’re not coming?” → `staying`

**`staying`** · You asked if he will come.

*new*

> The wagon’s packed, if that’s what you’re looking at. The wagon is always packed.
>
> No. I’ll stay a while.

- “What am I walking into?” → `aldred` (his)

**`aldred`** · He tells you about the man in marble.

*his, mended*

> You’ll pass a man in marble, in the King’s Square. You must be the one soul in this country who needs telling, so: Aldred. He healed the sick and wouldn’t take their money, and half the boys in Ironhaven are named for him.
>
> Ask Thurstan where he went after. Don’t say it loudly. And don’t say it in the square.

<sub>was: You’ll want a name before you meet him, so here is one, and it’s the only thing I’ll give you free: Aldred. Don’t say it loudly. And don’t say it in there.</sub>

- “After what?” → `who`
- “I’ll go.” → `go`

**`who`** · You asked after what.

*his, mended*

> After the part they carved. He went through a door two hundred and fifty years ago, and by every account I trust, has not finished coming back. Ask Thurstan. He’ll tell you the rest more carefully than I would.

<sub>was: A man who went through a door two hundred and fifty years ago, and by every account I trust, has not finished coming back. Ask Aldwyn. He’ll tell you the rest more carefully than I would.</sub>

- “I’ll go.” → `go`

**`go`** · You are going.

*new*

> West first, through the Deepwood, and north after. Everyone sets off north. Everyone comes back and asks me.

*Then:* The Merchant Knows goes on: the road to Ironhaven is open.

- “Farewell.” → ends

**`later`** · You speak to him again before you leave.

*new*

> Still here? He’s an old man. I shouldn’t leave him long.

- “Tell me again.” → `aldred`
- “What do you sell?” → ends (his; His shop opens)
- “Farewell.” → ends

### The journal

**The Merchant Knows** (name: *his*). Step 4, and the road.

- **10**, you have her account. Tracker (*his*): “Bring Edna’s account to Corwin, by the east fields”

  *his, mended*
  > Edna has written it all down at last: four pages. It goes to Corwin, the merchant at the east edge. He is not what he sells himself as, she says.

  <sub>was: … four pages and the rubbing. …</sub>

- **20**, Corwin has sent you. Tracker (*his, mended*): “Take the road to Ironhaven: west into the Deepwood, then north”

  *his, mended*
  > There is a man in marble in Ironhaven, Corwin says, and anyone will tell me what he did. Nobody will tell me where he went after. He gave me a man to ask: Thurstan, who keeps the Royal Herald’s rolls. The road is long.

  <sub>was: Corwin gave me a name to carry — Aldred — and a man to carry it to: Aldwyn, who keeps the Royal Herald’s rolls in Ironhaven. Don’t say it loudly, he said, and don’t say it in there. The road north is long.</sub>

## 5. The small gate, beside the Deepwood road

Nobody speaks. What Edna would have said about the ring is kept for after the fire (`ringm`, `ringt`).

### The ring

**`first`** · You stand over the ring, its keeper dead. Nobody speaks; this is what you see.

*his, mended*

> A ring of marks, cut a hand deep in the floor and filled with slow amber light. You know it from Edna’s rubbing — almost. Strokes have been lengthened since. A circle has been closed that was open.
>
> It is warm. It knows your hand is there.
>
> You find you know two things you could do.

<sub>was: Edna’s rubbing matches it — almost.</sub>

- “Mend it. Draw the strokes back as Edna drew them.” → ends (his)
- “Take what it holds.” → ends (his)
- “Leave it, for now.” → ends (his)

### The journal

**As She Drew It** (name: *new*). The ring in the small gate, split off from Strange Markings. Its words are nearly all his.

- **10**, Edna has asked you to look. Tracker (*new*): “Find the ring of marks at the bottom of the small gate, beside the Deepwood road”

  *his, mended*
  > If the road takes me to Ironhaven it goes by the small gate, in the Deepwood. Edna’s ring is at the bottom of it. She wants to know if the marks are still as she drew them. There is a keeper before them. There always was.

  <sub>was: … She wants to know if the marks are still as she drew them. There is a keeper before them. There always was.</sub>

- **20**, the keeper is dead. Tracker (*his, mended*): “Decide what to do with the ring of marks”

  *his*
  > The keeper is down. The ring is here, and it is not as Edna drew it. Strokes have been lengthened. A circle has been closed that was open. It is warm under the hand, and it knows the hand is there.

- **100**, you have chosen.

  *his* · if you mended it
  > I set my hand to the ring and drew the long strokes short again, and opened the circle that had been closed — I do not know how I knew to. The warmth went out of the stone. Something, a long way off, stopped what it was doing and looked up. I came away with a word in my mouth I did not have before: slán.

  *his* · if you took from it
  > I set my hand to the ring and took what it held. It came up my arm like heat from a forge door, and the marks ran like wax behind it. The light outside will be different now; I knew that before I saw it. Something, a long way off, stopped what it was doing and looked up. I came away with a word in my mouth I did not have before: caor.

## 6. Thurstan, and the Crypt of Embers

Which line opens: You come with Edna’s pages → `hello`; The Crypt is still to do → `wait`; You have been to the Crypt → `back`; He has sent you home → `home`; You have the rubbing, but have not climbed the great gate → `notyet`; You have the rubbing, and have climbed the gate → `shut`; The act is over → `rest`.

**`hello`** · You walk into his office.

*his, mended*

> Welcome to Ironhaven, [your name]. Thurstan — the Royal Herald, in such capacity as the Reach still has need of one. Do come in. There’s tea, of a sort.

<sub>was: … Aldwyn — the Royal Herald …</sub>

- “Edna of Ashenmoor sent you this.” → `pages`
- “Where did Aldred go, after?” → `aldred`
- “Farewell.” → ends

**`aldred`** · You asked what Corwin told you to ask.

*Seen, in italics (new):* *He looks past you at the door, which is open.*

*new*

> Everyone asks me about the statue. I can give you its height, and what it cost.
>
> Nobody asks me that. Ask me again when I can shut that door.

- “Edna of Ashenmoor sent you this.” → `pages` (only if you still have the pages)
- “I will.” → ends

**`pages`** · You give him the four pages.

*Seen, in italics (new):* *He reads all four standing up, and then the first one again.*

*his, mended*

> Sigil markings, in the deep floors. Yes. I know them. I’ve been trying to get someone to corroborate what I found for two years — and Edna saw them too? That changes things. Those marks aren’t decorative, traveler. They’re binding inscriptions — holding whatever is inside those dungeons in place. And they’re failing.

<sub>was: Sigil markings on the deep walls. …</sub>

*Then:* The Merchant Knows ends. He gives you Of Binding Stones, and 60 gold.

- “The great gate is burning. The whole valley can see it.” → `burned`
- “What do you mean, ‘failing’?” → `failing` (his)
- “You’ve been sitting on this for two years?” → `sitting` (his)

**`burned`** · You told him of the gate.

*new*

> Burning. Which line went first? No. No, you wouldn’t have—
>
> How many people live under it?

- “A village.” → `believe`
- “Everyone I know.” → `believe`

**`failing`** · You asked what failing means.

*his*

> Degrading. Weakening. The oldest examples are in the Crypt of Embers. If what’s down there matches what I’ve been calculating, Ironhaven has one season before the containment breaks entirely.

- “The great gate at home is burning.” → `burned`
- “Then send somebody.” → `believe`

**`sitting`** · You asked about the two years.

*his*

> Sitting on unverifiable speculation, yes. Now it’s not speculation.

- “The great gate at home is burning.” → `burned`
- “Then send somebody.” → `believe`

**`believe`** · He believes you, and cannot act.

*new*

> I believe you. That’s worth less than you’d hope. I keep the rolls. Lord Caldric keeps the soldiers, and he has had a letter from me every month for two years. He wants proof.
>
> I can’t go down there for it myself. I’d like to say that was my duties.

- “I’ll go.” → `brief`
- “Have you sent anyone before me?” → `sent`

**`sent`** · You asked who went before you.

*Seen, in italics (new):* *He squares Edna’s four pages against the edge of the desk.*

*new*

> Yes. Some of them came back.
>
> I can give you the names of the others. Nobody has ever asked me for them.

- “Later. Tell me what to do.” → `brief`
- “I’ll hear them when I’m back.” → `brief`

**`brief`** · What he asks of you.

*his, mended*

> The sigils at the Crypt of Embers are the oldest binding stones in the region. If that site is degrading at the rate I calculate, it fails first — and whatever the original builders locked inside gets out. Find the sigils. Memorise what you see. Touch nothing.

<sub>was: You’ll want the details I wasn’t ready to give you a moment ago. The sigils at …</sub>

- “I’ll report back with what I see.” → `q4a` (his; The errand begins)
- “What exactly am I looking for?” → `q4b` (his; The errand begins)
- “And if the builders are still around?” → `q4c` (his; The errand begins)

**`q4a`** · You said you would report.

*his*

> Good. Travel well — and if something down there moves that shouldn’t, don’t fight it. Retreat and come back.

- “Farewell.” → ends

**`q4b`** · You asked what to look for.

*his*

> Patterns. Unbroken inscriptions form a closed ring — each sigil flows into the next. If any are cracked, chipped, overwritten, or simply absent, that’s what I need to know. Missing ones worst of all.

- “Farewell.” → ends

**`q4c`** · You asked about the builders.

*his*

> Then we have a much larger problem than broken stone. Don’t confirm what isn’t yours to confirm. Look at the marks. Come back.

- “Farewell.” → ends

**`wait`** · You come back before you have been to the Crypt.

*new*

> East, over the heath. An iron door. I’m told one can’t mistake it.
>
> Look, and touch nothing.

- “I found Edna’s ring, in the Deepwood. I mended it.” → `mended` (only if you mended it)
- “I found Edna’s ring, in the Deepwood. I took what was in it.” → `took` (only if you took from it)
- “Where did Aldred go, after?” → `aldred`
- “Farewell.” → ends

**`mended`** · You mended the ring.

*new*

> Mended it. With what?
>
> No. I’ve read everything there is on this, and nothing I’ve read has that in it. Drink your tea.

- “Farewell.” → ends

**`took`** · You took from the ring.

*new*

> I see. Thank you for telling me.
>
> I’m not your judge. But I’d ask you not to do it again, and I’d ask you not to tell Lord Caldric it can be done.

- “Farewell.” → ends

**`back`** · You have seen the oldest stone, and you are back.

*his*

> You saw the marks. Broken — I expected that. But the overwrites down there are recent. Months, not centuries. Someone is down there working.

- “Working on what?” → `q4ra` (his)
- “Who would be down there working?” → `q4rb` (his)
- “There are marks like that at home. Cut this year.” → `one`

**`q4ra`** · You asked on what.

*his, mended*

> On making the bindings fail faster. Which is — to be direct — a catastrophic piece of information. I need to bring this to Lord Caldric tonight. Wait here.

<sub>was: … tonight. Speak with Captain Brynn at the gatehouse. She’ll have orders for you by morning.</sub>

- (You wait.) → `help`

**`q4rb`** · You asked who.

*his, mended*

> That is the question. I do not have a good answer yet — and I will not guess at one aloud. Wait here. Lord Caldric is going to be told tonight.

<sub>was: … What I need from you now is the next step. Go to Captain Brynn at the gatehouse. Lord Caldric will be briefed before morning.</sub>

- (You wait.) → `help`

**`one`** · You told him about the ring fort.

*his, mended*

> They aren’t separate systems. They’re fragments of one binding inscription, split between the anchor places and reinforcing each other. Weaken one, you weaken them all. Someone has been doing exactly that, deliberately, for a long time.
>
> Wait here. Lord Caldric is going to be told tonight.

<sub>was: The sigils in the three sites — Shadows, Embers, Tide — aren’t separate systems. They’re fragments of one binding inscription, split between three anchor points and reinforcing each other. Weaken one, you weaken them all. Someone has been doing exactly that, deliberately, for a long time.</sub>

- (You wait.) → `help`

**`help`** · He comes back from Lord Caldric.

*Seen, in italics (new):* *He is gone an hour. You hear him on the stair long before you see him.*

*his, mended*

> Lord Caldric will send men. He wouldn’t say how many, and he wouldn’t say when. I have learned to be glad of the first part.
>
> And this. It is leave to go in at your great gate, for Captain Ronan, who will want to read it twice. There are two seals on it. The second is the Royal Mage corps. Don’t ask how I have it.

<sub>was: Here. Wax seal, Royal Mage corps. Don’t ask how I have it. Carry it on you from now on.</sub>

*Then:* The Crypt of Embers ends. You have the Sealed Paper, and 100 gold.

- “What do I do in there?” → `inside`
- “Thank you.” → `rider`

**`inside`** · You asked what to do in the gate.

*new*

> Get to the end of it, if it has one. See whether the marks there have been cut again. I’d tell you what else to expect, but I’ve never met anyone who could say.

- “I’ll go tonight.” → `rider`

**`rider`** · He has kept this until last.

*his, mended*

> One other thing, and I want you to hear it plainly. A rider came in from the South Road an hour ago. He says there’s smoke on the horizon — Ashenmoor direction, more than a hearth fire. Probably nothing. Probably a stubble burn run late. But go home first. Before anything else. Check on your people. Then come find me.

<sub>was: It’s done. Good — sit a moment. … One other thing, and I want you to hear it plainly. (From here on it is all his.)</sub>

*Then:* From this moment the village has burned. The Rubbing begins.

- “Smoke. From Ashenmoor.” → `q6ra` (his)
- “What’s the second seal for?” → `q6rb` (his, mended)
- “And the person behind all this?” → `q6rc` (his)
- “I’ll head home.” → `q6rd` (his)

**`q6ra`** · You asked about the smoke.

*his*

> Could be a dozen things. Rider wasn’t sure. I wouldn’t send you if I thought you could do more good here tonight. Go see. If it’s nothing, you’ve lost an evening. If it’s something — I’d rather it be you than me who walks into it first.

- “I’ll head home.” → `q6rd` (his)

**`q6rb`** · You asked about the seal.

*his, mended*

> For later. A name goes with it — I’ll give you the name when you come back and the smoke is explained. Until then, show the paper to Ronan and keep your mouth shut about it to everyone else. That’s the whole instruction.

<sub>was: … Until then, keep the seal pocketed and keep your mouth shut about it. That’s the whole instruction.</sub>

- “I’ll head home.” → `q6rd` (his)

**`q6rc`** · You asked who is behind it.

*his*

> I have a working theory and a name I’ve been sitting on. I’ll share it with you next time we speak. Not tonight — there’s only so much weight a night holds. Go see to your village.

- “I’ll head home.” → `q6rd` (his)

**`q6rd`** · You are going.

*his*

> Good. Don’t ride hard — you’re tired and the road isn’t kind to tired riders. Go carefully. I’ll be here.

- “Farewell.” → ends

**`home`** · You come back to him without having been home.

*new*

> Go home. I say it kindly. Go home first.

- “Farewell.” → ends

**`notyet`** · You have the rubbing but have not climbed the great gate.

*new*

> You haven’t been up yet. I can see you haven’t.
>
> The gate first. I’ll be here. I have had a good deal of practice at being here.

- “Farewell.” → ends

### The journal

**The Merchant Knows** (name: *his*). Its last page.

- **100**, Thurstan has read the pages.

  *his, mended*
  > The marks aren’t decorative — they’re binding inscriptions. They hold whatever’s inside the dungeons in place, and they’re failing. Thurstan calculates one season before the containment breaks. He believes me. He says that is worth less than I’d hope.

  <sub>was: … Aldwyn calculates one season before the containment breaks. He sent me to the Crypt of Embers next to confirm the state of those sigils. Touch nothing, he said.</sub>

**The Crypt of Embers** (name: *his*). 

- **10**, he has sent you. Tracker (*his*): “Find the sigils in the Crypt of Embers”

  *his, mended*
  > Lord Caldric wants proof before he will spend a soldier. Thurstan sent me to the Crypt of Embers to confirm the state of the sigils there. Touch nothing, he said.

  <sub>was: He sent me to the Crypt of Embers next to confirm the state of those sigils. Touch nothing, he said.</sub>

- **20**, you have looked. Tracker (*his, mended*): “Return to Thurstan”

  *his, mended*
  > The sigils at the Crypt are damaged. Not weathered — chipped, cracked, OVERWRITTEN. New strokes cut on top of the original work, fresh enough the dust hasn’t filled them. Thurstan needs to see what I saw. Walking back to Ironhaven.

  <sub>was: … Aldwyn needs to see what I saw. …</sub>

- **100**, the paper is yours, and the rider has come.

  *his, mended*
  > Months, not centuries. Thurstan says someone is down there working — making the bindings fail faster. He took it up to Lord Caldric, and came down with a promise of men and a paper for me: leave to go in at the great gate at home.
  >
  > And — a rider came in from the South Road an hour ago. Smoke on the horizon. Ashenmoor direction. More than a hearth fire. Thurstan says probably a stubble burn run late. He told me to go home first. Before anything else.

  <sub>was: Months, not centuries. Aldwyn says someone is down there working — making the bindings fail faster. He’s bringing it to Lord Caldric tonight. Captain Brynn at the gatehouse will have orders for me by morning. (The second paragraph is the end of The Binding Stone, whole.)</sub>

### On the screen

- “Sealed Paper”, in your pack: *new*, “For the hand of Captain Ronan, Warden of the North Door. Two seals: Lord Caldric’s, and one that nobody has used in a long time.”
- “Of Binding Stones”: the book’s second line: *his, mended*, “… Thurstan of Ironhaven, revised.”
- and its last: *his, mended*, “— T., Royal Herald’s Office, spring.”
- The Vault of the Tide’s shut door, if you try it (it belongs to the second act): *new*, “It does not move.”
- Captain Brynn, if you speak to her in this act, after her greeting: *new*, “I’ve no orders for you. When I have, you won’t need to ask.”
- The Crypt, the first time its dead get up again: *his*, “They rise again until the fire in this room is lit.”

## 7. Home

Which line opens: Edna, first → `sit`; Edna, when you come back → `cameback`; Edna, after that → `tea`; Edna, once you have the rubbing → `gone`; Oswin, first: you knocked, and the bar was drawn → `knocked`; Oswin, when you come back → `held`; Oswin, after that → `up`.

### Edna

She lies on the floor by her hearth, under what is left of the roof. In `sit`, `cameback` and `tea` the same questions are offered.

**`sit`** · Edna. You have pushed her door in. She is on the floor by the hearth.

*his, mended*

> Sit, if you can. I can’t stand, so I won’t.

<sub>was: Sit, if you can. I can’t stand long, so I won’t.</sub>

- “What do you need from me, Edna?” → `ask` (his; only if you have been to neither of the others)
- “I found Bram at the forge.” → `bram` (his; only if you have been to Bram and not to Oswin)
- “Brother Oswin is alive. He’s in the oratory.” → `oswin` (his; only if you have been to Oswin and not to Bram)
- “I saw to them both.” → `both` (his; only if you have been to both)
- “What happened here?” → `what` (his)
- “I found your ring.” → `ringm` (only if you mended it, and have not told her)
- “I found your ring.” → `ringt` (only if you took from it, and have not told her)
- “Why didn’t you leave with the others?” → `leave` (his)
- “What about the old gate?” → `gate` (his)
- “Take care of yourself, Edna.” → ends (his)

**`cameback`** · You come back to her.

*his, mended*

> You came back. Good.

<sub>was: You came back. Good. Iron sword — clean-forged, my own hammer on it. Keep it sharp. (A smith’s words.)</sub>

- “What do you need from me, Edna?” → `ask` (his; only if you have been to neither of the others)
- “I found Bram at the forge.” → `bram` (his; only if you have been to Bram and not to Oswin)
- “Brother Oswin is alive. He’s in the oratory.” → `oswin` (his; only if you have been to Oswin and not to Bram)
- “I saw to them both.” → `both` (his; only if you have been to both)
- “What happened here?” → `what` (his)
- “I found your ring.” → `ringm` (only if you mended it, and have not told her)
- “I found your ring.” → `ringt` (only if you took from it, and have not told her)
- “Why didn’t you leave with the others?” → `leave` (his)
- “What about the old gate?” → `gate` (his)
- “Take care of yourself, Edna.” → ends (his)

**`tea`** · You come back again.

*his*

> I won’t offer tea. There isn’t any. Sit anyway.

- “What do you need from me, Edna?” → `ask` (his; only if you have been to neither of the others)
- “I found Bram at the forge.” → `bram` (his; only if you have been to Bram and not to Oswin)
- “Brother Oswin is alive. He’s in the oratory.” → `oswin` (his; only if you have been to Oswin and not to Bram)
- “I saw to them both.” → `both` (his; only if you have been to both)
- “What happened here?” → `what` (his)
- “I found your ring.” → `ringm` (only if you mended it, and have not told her)
- “I found your ring.” → `ringt` (only if you took from it, and have not told her)
- “Why didn’t you leave with the others?” → `leave` (his)
- “What about the old gate?” → `gate` (his)
- “Take care of yourself, Edna.” → ends (his)

**`ask`** · You asked what she needs.

*his*

> Two things. My legs won’t carry me that far and I need to know. Go to the forge — Bram went out there, I watched him fall. Then walk to the oratory. Brother Oswin was inside when it started. The door is stone and heavy and I think he’s alive in there, but I can’t walk that far to check. See to both of them and come back to me. Then I’ll tell you what I’ve been holding.

- “I’ll go. I’ll come back when I’ve seen them both.” → `ask1` (his)
- “What are you holding?” → `ask2` (his)

**`ask1`** · You said you would go.

*his*

> Thank you. Bram first or Oswin first — either way. Just come back.

- “Farewell.” → ends

**`ask2`** · You asked what she is holding.

*his, mended*

> Something I showed you once, that matches something that has been carved onto my west wall. That is the whole answer. You’ll see the rest when you’ve checked on the others. Go. Please.

<sub>was: Something I made thirty years ago that matches something that has been carved onto my west wall. …</sub>

- “Farewell.” → ends

**`bram`** · You have found Bram, and not yet Oswin.

*his*

> I know. I felt it when you walked in. You don’t have to say the rest — not yet. Later.
>
> I was watching through the window when it happened. I saw enough. Thank you for going to him.

- “What else do you need?” → `bram1` (his)

**`bram1`** · You asked what else.

*his*

> Brother Oswin. He stayed inside the oratory when it started — I heard him barring the door. The door is stone and heavy; I believe he is alive in there. I cannot walk that far. Please — go and see.

- “I’ll go.” → ends (his)

**`oswin`** · You have found Oswin, and not yet Bram.

*his*

> Thank God. Truly. I’ve been sitting here trying not to imagine the worst of it for him. That’s one piece of news I needed and couldn’t get for myself.

- “What else do you need?” → `oswin1` (his)

**`oswin1`** · You asked what else.

*his, mended*

> Bram. He went out into the yard of the forge when they came. I watched him go. I watched him fall. Please — please walk to the forge and tell me what you see. I need to know for certain.

<sub>was: Bram. He went out the south side of the forge when they came. …</sub>

- “I’ll go to the forge.” → ends (his)

**`both`** · You have been to both.

*his*

> Thank you for going. Bram — no, you don’t have to say it. I watched it from the window. Someone going to him was what I needed. I’ll grieve him. Later. Right now this is what I need you to do. Under that floorboard. No — the one next to the hearth. Yes. Bring it up. That’s the one.

- (You lift the board, and give her the rubbing.) → `thirty`

**`thirty`** · She has the rubbing in her hands.

*his, mended*

> Thirty years. I made this when I was a younger woman than you probably think, and I couldn’t read what was on the floor then and I still can’t. But last summer — last summer someone carved something on the outside of my cottage that matches this. Not the same. Mirrored. Inverted. Like someone who could read it, rewriting it.
>
> Take this to Thurstan in Ironhaven. Tell him Edna sent it and tell him the mark on my west wall is dated — I haven’t scrubbed it. He’ll know what that means.

<sub>was: … I couldn’t read what was on the wall then … Take this to Aldwyn in Ironhaven. … He’ll know what that means. Go carefully. And take your time getting back.</sub>

- “You never said there was a mark on your wall.” → `never`
- “I have leave to go in at the great gate.” → `first` (only if you have not climbed it)
- “I’ll take it to him. Straight there.” → `first` (his; only if you have not climbed it)
- “I’ll take it to him. Straight there.” → `name` (his; only if you have already climbed it)

**`never`** · You caught her in it.

*new*

> No. I told you I’d read four tongues and seen a ring. I should have told you I’d stopped sleeping with my back to that wall.

- “I have leave to go in at the great gate.” → `first` (only if you have not climbed it)
- “I’ll take it to him.” → `name` (only if you have already climbed it)

**`first`** · She sends you up to the great gate.

*new*

> The gate first. That door burned, and then we did.
>
> I went into it once, and came out, and said nothing. You go in and come out and tell somebody.

- “And then Ironhaven.” → `name`

**`name`** · The last thing she says to you in the act.

*his, mended*

> Good. And — one thing more. Thurstan has been sitting on a name. He’ll share it with you when he sees what I’ve sent. Don’t press him for it on the road. Wait till you’re in his office with the door shut. That’s a scholar’s conversation, not a market one. Go now.

<sub>was: Good. And — one thing more. Aldwyn has been sitting on a name. …</sub>

*Then:* You have the rubbing. The Wind Gate begins.

- “Farewell.” → ends

**`gone`** · You come back to her once you have it.

*new*

> You’re still here, and it’s still in your bag. I can see the corner of it.

- “What about the old gate?” → `gate` (his)
- “Take care of yourself, Edna.” → ends (his)

**`what`** · You asked what happened.

*his, mended*

> You tell me what you saw on the way in and I’ll tell you which of them were ours. Bram went out at the forge. He went out the way he was going to. Corwin got the children into his wagon and drove them east — I don’t know how far they got before nightfall. Mira and Barnaby and Tom and Nessa went together up the Ironhaven road. Sera fought. I watched her fight. I didn’t see her after.

<sub>was: … Corwin got the children into a cart and drove them east — I don’t know if they made the Bealach road before nightfall. Mira and Barnaby and Tom went together up the Ironhaven road. …</sub>

- “Who did this?” → `whodid` (his)
- “You weren’t hurt worse?” → `worse` (his)
- “Take care of yourself, Edna.” → ends (his)

**`whodid`** · You asked who.

*his, mended*

> I have a guess and Thurstan has the name. I’ll keep mine to myself tonight. What came to Ashenmoor were the kind of things that come out of the old gates. More than I’d ever seen. They didn’t come to fight. They came to erase.

<sub>was: … and Aldwyn has the name. … the kind of things that come out of the Shadows. …</sub>

- “You weren’t hurt worse?” → `worse` (his)
- “Take care of yourself, Edna.” → ends (his)

**`worse`** · You asked how badly she is hurt.

*his*

> Oh, I was. I walked out of the cottage with my hip broken and sat down against the garden wall and counted the ones I could hear screaming. When I’d counted everyone I knew, I pulled myself back inside and I watched the rest through the window. My hip will mend. The counting won’t.

- “Who did this?” → `whodid` (his)
- “Take care of yourself, Edna.” → ends (his)

**`leave`** · You asked why she stayed.

*his*

> I told them to go and I told myself I’d follow. I haven’t, yet. My knees were giving before this and they’re giving more now. And I wanted to see the village once more in daylight, whatever state it was in. That’s the honest answer. Everything else is pride.

- “Take care of yourself, Edna.” → ends (his)

**`gate`** · You asked about the great gate.

*his, mended*

> Still there. Ronan’s still in front of it. What was holding things in is what broke. If you go in, be careful. I won’t be patching you up this time.

<sub>was: Still there. Still open. The gate didn’t close — why would it? What was holding things in is what broke. If you go back through, don’t expect the same dungeon. Whatever he did to the anchors, it shows in the lower floors first. Be careful. I won’t be patching you up this time.</sub>

- “Take care of yourself, Edna.” → ends (his)

**`ringm`** · You mended the ring in the small gate. (His lines, moved here: you could not tell her before the fire.)

*his, mended*

> You mended it.
>
> I stood in front of that ring at twenty-two and did not know it could be mended. I thought it was a thing you looked at. Thirty years.
>
> No — don’t say anything kind.

<sub>was: … No — don’t say anything kind. Take this, and this. And wait while I write.</sub>

- “It noticed me, Edna.” → `noticed` (his)
- “Take care of yourself, Edna.” → ends (his)

**`ringt`** · You took from the ring. (His lines, moved here.)

*his, mended*

> The marks are changed. Don’t tell me they aren’t; I can see the sky from here.
>
> You took from it. I won’t say I wouldn’t have, at twenty-two. I will say I’m glad I didn’t know how.

<sub>was: … Sit. Take what you’re owed. And wait while I write, because this goes further than me now.</sub>

- “It noticed me, Edna.” → `noticed` (his)
- “Take care of yourself, Edna.” → ends (his)

**`noticed`** · You told her what it was like.

*his*

> Something did. I felt it in my teeth from here.

- “Take care of yourself, Edna.” → ends (his)

### Brother Oswin

The door was barred and he says he cannot get up. So: he got up once, for you.

**`knocked`** · Brother Oswin. You knocked; after a while the bar was drawn. He is on the floor by the altar again.

*new*

> You knocked, and I got up. I don’t know why I could do it for you.

- “Edna sent me to check on you.” → `edna` (his; only if you have been to her)
- “I came to see if you made it.” → `made` (his; only if you have not)
- “What happened here?” → `owhat` (his)
- “Why didn’t you fight?” → `fight` (his)
- “Will you stay here?” → `stay` (his)
- “What about the old gate?” → `ogate` (his)
- “Rest, Brother. I’ll come back.” → ends (his)

**`held`** · You come back to him.

*his, mended*

> Come in. The door held. It’s the one thing that did.

<sub>was: Come in, if you’re coming. The door held. It’s the one thing that did.</sub>

- “Edna sent me to check on you.” → `edna` (his; only if you have been to her)
- “I came to see if you made it.” → `made` (his; only if you have not)
- “What happened here?” → `owhat` (his)
- “Why didn’t you fight?” → `fight` (his)
- “Will you stay here?” → `stay` (his)
- “What about the old gate?” → `ogate` (his)
- “Rest, Brother. I’ll come back.” → ends (his)

**`up`** · You come back again.

*his, mended*

> You should sit. I got as far as the bar, that once. I won’t get up again. I’m sorry.

<sub>was: You should sit. I won’t get up. I’m sorry. I’ve been trying to and I can’t.</sub>

- “Edna sent me to check on you.” → `edna` (his; only if you have been to her)
- “I came to see if you made it.” → `made` (his; only if you have not)
- “What happened here?” → `owhat` (his)
- “Why didn’t you fight?” → `fight` (his)
- “Will you stay here?” → `stay` (his)
- “What about the old gate?” → `ogate` (his)
- “Rest, Brother. I’ll come back.” → ends (his)

**`edna`** · Edna sent you.

*his*

> Edna. Edna is alive then. I didn’t know — I heard her cry out near the end and then nothing, and I thought — tell her I’m sorry I wasn’t the one who went out. Tell her that. And tell her I’m alive, and I will come see her when I can walk that far.

- “She said you’d be inside.” → `edna1` (his)
- “Rest, Brother. I’ll come back.” → ends (his)

**`edna1`** · You told him what she said.

*his*

> She knows me. She knows what I am. She’s a better judge of men than the men she judges.

- “Rest, Brother. I’ll come back.” → ends (his)

**`made`** · You have not been to Edna.

*his*

> I’m alive. That’s as much as I can honestly claim today.
>
> Edna — have you seen Edna? I haven’t heard anything from her cottage. I’ve been sitting here imagining and unable to walk that far to know.

- “I’ll go check on her next.” → `made1` (his)

**`made1`** · You said you would go to her.

*his*

> Thank you. Tell her I’m alive. Tell her I will come to her when I can walk the distance. And tell her I’m sorry I wasn’t the one who went out.

- “Farewell.” → ends

**`owhat`** · You asked what happened.

*his*

> Someone pounded on the door. I know who — I recognized the voice. One of the Glenn children, the middle one. I didn’t open it. I heard her for a while and then I didn’t. That was perhaps an hour in. I stopped counting after that. There were other voices. I didn’t know all of them.

- “You couldn’t have opened it.” → `owhat1` (his)
- “You survived. That matters.” → `owhat2` (his)
- “Rest, Brother. I’ll come back.” → ends (his)

**`owhat1`** · You excused him.

*his*

> I know. I know that. I am a grown man who did not open a door when a child was dying behind it, and I know with my whole intellect that opening the door would have meant both of us dying in the next minute. I know that. It does not help.

- “Rest, Brother. I’ll come back.” → ends (his)

**`owhat2`** · You said it matters.

*his*

> It does. Someone needs to remember the names and someone needs to say the last words over what can be found. I will do both of those things. Tomorrow. Today I cannot.

- “Rest, Brother. I’ll come back.” → ends (his)

**`fight`** · You asked why he did not fight.

*his*

> I am not a fighting man. I haven’t been since I was seventeen and I went to the capital and saw what a fighting man actually was, and came home and asked the old priest here to teach me something else. I would have died in the first minute. I would have saved no one. All of that is true. All of that can be true and the shame can still be the shape it is.

- “That’s not cowardice.” → `fight1` (his)
- “Rest, Brother. I’ll come back.” → ends (his)

**`fight1`** · You told him it is not cowardice.

*his*

> I know. I’ll get to knowing it. Give me time.

- “Rest, Brother. I’ll come back.” → ends (his)

**`stay`** · You asked if he will stay.

*his*

> I’ll walk to Ironhaven when my legs work. Not tonight. There’s work here first — the people I can find, I will say the words over. I don’t want company for it. It isn’t a brave thing I’m doing. It’s the only thing I know how to do, and it still has to be done.

- “Rest, Brother. I’ll come back.” → ends (his)

**`ogate`** · You asked about the gate.

*his, mended*

> I’ve been writing about those sigils for eleven years and I have never been so afraid of them as I have been this afternoon. Whatever was done, it wasn’t a binding being strained. It was a binding being edited. That is a different kind of harm. Tell Thurstan I said so. He’ll understand what I mean.

<sub>was: … Tell Aldwyn I said so. …</sub>

- “Rest, Brother. I’ll come back.” → ends (his)

### The journal

**The Rubbing** (name: *his*). 

- **10**, the same moment. Tracker (*his*): “Return to Ashenmoor”

  *his, mended*
  > Probably nothing, he said. But he wouldn’t have sent me if he believed that.
  >
  > I need to get home. Fast.

  <sub>was: Aldwyn heard smoke on the south road — Ashenmoor direction, more than a hearth fire. Probably nothing, he said. …</sub>

- **20**, you see the village. Tracker (*his*): “Drive off the wolf-shape stalking the ruins”

  *his*
  > Ashenmoor has been burned to the ground.
  >
  > Bram. Edna. Corwin and the children. Brother Oswin. I don’t know who’s alive and I don’t know who isn’t. Someone came through here while I was in Ironhaven.
  >
  > And something is moving in the ruins. I can hear it from here.

- **30**, the wolf-thing is dead. Tracker (*his*): “See to Bram at the forge. Check on Edna at her cottage. Check on Brother Oswin at the oratory”

  *his, mended*
  > The thing in the square is dead. Wolf-shaped, near enough, but the proportions were wrong from the shoulders down — too much chest, the back arched like a horse rather than slung low like a wolf, and from the spine seam two arms grew where no arms should be. Almost human, knuckled and clawed. The seams along its back glowed red until I closed them.
  >
  > It went to ash. Something is still in it — bone, half-buried where the binding tried to close. I should look at that before I do anything else. Some of the buildings in the village are still standing. I should check for any survivors.

  <sub>was: … Something is still on the body — bone, half-buried in the seam where the binding tried to close. … (Session 3790’s mend.)</sub>

- **the Mark**, you take it from the ash. Tracker (*new*): “Look at what is lying in the ash”

  *his, mended*
  > I took it out of the ash. A disc of blackened bone, strung on a sinew cord. There’s a carving on the face — the strokes look like writing, but the order is wrong, as if the hand that made it didn’t know what shape it was making.
  >
  > Thurstan will likely want to see this.

  <sub>was: I took it off the seam. … Aldwyn will likely want to see this.</sub>

- **Bram**, you have seen to him.

  *his, mended*
  > Bram went out the way he always said he would. Hammer in one hand, axe still stuck in the other. Edna watched him fall.
  >
  > He was a good man. He put the first good weapon I ever owned in my hand. The forge behind him is ash now and I can hear him in it.
  >
  > He is at the foot of the crypt hill. Somebody will have to do the carrying.

  <sub>was: … Edna watched him fall. I saw what she saw. / He was a good man. He made the first weapon I ever owned. The forge behind him is ash now and I can hear him in it.</sub>

- **Oswin**, you have spoken to him.

  *his, mended*
  > Brother Oswin is alive.
  >
  > He stayed inside when it started. The oratory door is stone and heavy. He heard the Glenn child through it and did not open. He knows it was the right tactical choice. He is not treating it that way.
  >
  > He opened it for me.
  >
  > He said something I need to carry to Thurstan: “It wasn’t a binding being strained. It was a binding being edited.” I don’t know what it means. He said Thurstan will.

  <sub>was: (Without “He opened it for me”, and with Aldwyn’s name.)</sub>

- **Edna**, you have spoken to her.

  *his*
  > Edna is alive. Her hip is broken and she would not leave. She watched most of it through her window.
  >
  > She is holding something she made thirty years ago. She won’t tell me what yet. She wants me to check on the others first, and then she says she will tell me the whole of it.

- **40**, you have been to all three. Tracker (*his, mended*): “Return to Edna”

- **50**, she has given you the rubbing. Tracker (*his, mended*): “Bring the rubbing to Thurstan in Ironhaven”

  *his, mended*
  > Edna’s rubbing is in my bag. Thirty years old; the crease of long storage still in the paper. She made it when she was younger and she never knew what it said. Someone who CAN read it has been writing back to her cottage in the dark.
  >
  > She wants this in Thurstan’s hands. Says he’s been sitting on a name and will share it when he sees this. Says not to press him on the road — that’s a scholar’s conversation, not a market one.
  >
  > The gate first. Then Ironhaven. Thurstan’s office. The door shut.

  <sub>was: … She wants this in Aldwyn’s hands. … Ironhaven, then. Aldwyn’s office. The door shut.</sub>

### On the screen

- As you come in sight of it: *his*, “Ashenmoor has been burned to the ground.”
- Bram, at the forge: *his*, “He’s gone. An axe is still in his hand. The forge behind him is a ruin.”
- “The Forge-Man’s Hammer”, in your pack: *his*, “Bram’s last work, recovered from his body in the burned Ashenmoor.”

## 8. The great gate

Captain Ronan speaks outside it. Inside, nobody speaks.

Which line opens: Any time before the village burns → `turned`; The village has burned, and you have the paper → `paper`; You strike him once → `strike1`; You strike him again → `strike2`; A third time, and he fights → `fight`; You have beaten him → `beaten`; The door is open, by the paper → `open`; The door is open, because you beat him → `openfought`; You have climbed the gate and come out → `out`.

**`turned`** · You come to him, or try the door.

*new*

> The Crown holds this door. Nobody goes in but by my leave, and I don’t give it.

- “What’s inside?” → `inside` (his)
- “Farewell.” → ends

**`inside`** · You asked what is inside.

*new*

> Wind. You can hear it through the bars if you stand where I stand.

- “Farewell.” → ends

**`paper`** · You come up from the burned village.

*his*

> The Crown holds this door.

- (You hand him the sealed paper.) → `reads`
- “You could see the village from here.” → `saw`

**`saw`** · You said what he can see from there.

*new*

> All night.

- (You hand him the sealed paper.) → `reads`
- “You could have come down.” → `down`

**`down`** · You said he could have come.

*new*

> I could. My orders are the door. I’ve read them again since.

- (You hand him the sealed paper.) → `reads`

**`reads`** · He reads the paper.

*Seen, in italics (new):* *He reads it twice.*

*new*

> Nothing came past me. I want that known. I held this door all night, and nothing came past me, and look at it down there.

- “Let me in.” → `goin`
- “I know.” → `goin`

**`goin`** · He gives you his leave.

*his, mended*

> Then go in. It’s your funeral, and Lord Caldric’s conscience.

<sub>was: Bram sent you? Then go in. It’s your funeral and his conscience.</sub>

*Then:* He keeps the paper and steps aside. The bars go up.

- “Farewell.” → ends

**`strike1`** · You hit him. He only looks at you.

*new*

> Don’t.

- (He stands where he was.) → ends

**`strike2`** · You hit him again.

*new*

> That’s twice. I can count to two.

- (He stands where he was.) → ends

**`fight`** · You hit him a third time.

*new*

> All right.

- (He fights you.) → ends

**`beaten`** · He is down on one knee, and lives.

*new*

> Go in, then. I’ll write that I was beaten. It’ll make a change to write something true.

- (He stands aside. The bars go up.) → ends

**`open`** · You speak to him again before you go in.

*new*

> You have my leave. I’d use it before I read that again.

- “Farewell.” → ends

**`openfought`** · The same, if you fought him.

*new*

> It’s open. You know how it came to be open.

- “Farewell.” → ends

**`out`** · You have been to the top, and you are back.

*new*

> I’d put you in the book already. I’ll have to cross that out.

- “Farewell.” → ends

### The journal

**The Wind Gate** (name: *his*). The climb had no words at all.

- **10**, Edna has sent you. Tracker (*his, mended*): “Show the sealed paper to Captain Ronan at the great gate, above Ashenmoor. Once he has read it: Climb to the ring of marks at the end of the Wind Gate”

  *new*
  > The gate burned, and then the village did. I have leave to go in, with two seals on it, and Edna has told me to use it. Captain Ronan has the door. He has had it all along.

- **100**, you have touched the ring at the top.

  *new*
  > Nobody up there. Wind, and the thing that lived in it, and a ring of marks at the end of everything with no one to read it. I put my hand to it and it gave me what it had. It did not feel like a gift. It felt like being let past.
  >
  > Coming out, I saw how much of Ashenmoor you can see from that door.

### On the screen

- The name shown as you first go in: *his*, “The Wind Gate”
- The ring at the top, touched: *his*, “The gate’s light is yours. Three stones out in the world have woken.”
- A stone, before the ring is touched: *his*, “The stone is cold under your hand.”
- A stone, after: *his*, “The old carving warms under your hand.”
- The same stone again: *his*, “The stone is warm, and has no more to give you.”

## 9. The name

His office, the door shut. Nearly all of this is his. Before, only one of two answers told you the names; now every way through does.

**`shut`** · Step 9. You are back, with everything. The last scene.

*Seen, in italics (new):* *He gets up, and shuts the door himself.*

*new*

> I told you it was a stubble burn. I have thought of very little else.

- (He looks at your pack.) → `bag` (only if you have the Mark)
- “Edna’s rubbing. Here. There’s a match for it on her west wall.” → `rub` (his, mended; only if you have not got the Mark)

**`bag`** · He has seen the Mark.

*his*

> Wait. What’s that in your bag? — Set it on the desk before the rubbing. Carefully. The bone is fresher than it looks.

- “I took it out of the ash.” → `mark` (his, mended)

**`mark`** · He looks at it for a long time.

*his*

> Yes. The strokes are right. The order is wrong. This is the deep tongue — or it’s trying to be. The script the binding’s makers carved in. Not a hand at work here, traveler. The binding itself, misfiring.
>
> I have been waiting for one of these. Longer than I should admit.
>
> I will not translate this for you tonight. I want to be careful with it. What I can tell you is what it confirms — what is happening underground is not a strain that can be reinforced. It is a structure being unwritten, and the world is producing... transcription errors. Like this one. You killed the first I have heard of by name.
>
> Now. The rubbing.

- “Edna’s rubbing. Here. There’s a match for it on her west wall.” → `rub` (his, mended)

**`rub`** · You give him the rubbing.

*his*

> She kept this. Thirty years. And a match on her own wall — the same mark, inverted. Look at the strokes here, and here. That’s not weathering, traveler. That’s the inversion operator I’ve only ever seen in one hand. He was in Ashenmoor. In her house. While she slept. He is faster than I estimated.

- “Is this enough to move on him?” → `ruba` (his)
- “Who?” → `who`
- “Aldred. The man in the square.” → `rubb` (his, mended; only if Corwin or Bram told you of him)

**`ruba`** · You asked if it is enough.

*his, mended*

> On him? No. He has been careful for two hundred years and we have a drawing. But it’s enough to change how we look. And it’s enough to change what I can give you.

<sub>was: … what I can give you. Come to the desk.</sub>

- “Two hundred years. Who?” → `who`

**`who`** · You ask for the name. Every way through the talk now comes to it.

*his, mended*

> You walked under him to get here. It’s a good likeness.
>
> Aldred. That’s the name he buried. The man who carries it now is called Varek — on the few occasions anyone sees him carry anything. Do not say the two together to a stranger. I mean that plainly. Now — the desk.

<sub>was: That’s the name he buried. The man who carries it now is called Varek — on the few occasions anyone sees him carry anything. Do not say either name to a stranger. I mean that plainly. Now — the desk.</sub>

- (You follow him to the desk.) → `desk`

**`rubb`** · You said the name yourself.

*his, mended*

> That’s the name he buried. The man who carries it now is called Varek — on the few occasions anyone sees him carry anything. Do not say the two together to a stranger. I mean that plainly. Now — the desk.

<sub>was: … Do not say either name to a stranger. …</sub>

- (You follow him to the desk.) → `desk`

**`desk`** · He gives you the commission.

*his*

> Royal Mage corps commission. Full ink, full seal. It says you act under Lord Caldric’s authority in matters of anomalous magic across the realm. Dagna at War Supplies will show you her back-room stock when she sees it. The carriage-masters will take you on routes that don’t exist on any public schedule. And — this matters — the academies must let you in. Whether they like it or not.

*Then:* You have the Royal Mage Commission. The Rubbing ends.

- (You take it.) → `rest`

**`rest`** · The last thing he says in the act.

*his, mended*

> Keep the commission on you. Always. It doesn’t guarantee safety — the opposite, sometimes — but it guarantees doors open. I’ve told Captain Brynn you’ll be returning. There is a gate under the lake, and she keeps the way to it. Not today. Rest.

<sub>was: … I’ve told Captain Brynn you’ll be returning. When you’re ready, Act Two begins at the gatehouse. Not today. Rest.</sub>

- “I’ll rest, then.” → `resta` (his)
- “Where’s Edna now?” → `restb` (his)
- “I climbed it. The great gate.” → `climbed`
- “You said you had their names.” → `names` (only if you asked who went before you)

**`resta`** · You said you would rest.

*his*

> Do. And eat. You look like you haven’t. There’s a kitchen two doors down that feeds the Herald’s office — tell them you’re on my ledger.

- “Farewell.” → ends

**`restb`** · You asked after Edna.

*his*

> Still at her cottage. She wouldn’t leave. I’ve sent a cart; if she wants to come to Ironhaven she can. I don’t expect her to. Some people root.

- “I’ll rest, then.” → `resta` (his)
- “Farewell.” → ends

**`climbed`** · You told him of the climb.

*new*

> I know. Every glass on that shelf rang. Nobody else in the building remarked on it.

- “I’ll rest, then.” → `resta` (his)
- “Farewell.” → ends

**`names`** · You kept your word and asked.

*Seen, in italics (new):* *He does not need the book.*

*new*

> Sit down, then. It takes a little while.

- “I’ll rest, then.” → `resta` (his)
- “Farewell.” → ends

### The journal

**The Rubbing** (name: *his*). The last page of the act.

- **100**, you have the commission.

  *his, mended*
  > Royal Mage Corps commission. Full ink, full seal. I have the name now — Aldred, the man he used to be, and Varek the man he is now. Thurstan was sitting on both of them. The academies must let me in. The carriage-masters have routes I can take. And Thurstan has told Captain Brynn to expect me back when I’m ready.
  >
  > There is another gate here, under the lake. Not tonight. Rest tonight.

  <sub>was: … Aldwyn was sitting on both of them. … And Aldwyn has told Captain Brynn to expect me back when I’m ready. / Not tonight. Rest tonight. Act Two begins at the gatehouse.</sub>

### On the screen

- The tracker, when the act is done: *his, mended*, “Ashenmoor is ash, and you have a name. The land is still yours to walk”
- “Royal Mage Commission”, in your pack: *his, mended*, “A sealed letter of commission from the Royal Mage Corps, signed by Thurstan and countersealed with Lord Caldric’s wax. Grants authority in matters of anomalous magic and access to royal infrastructure: quartermaster back-rooms, uncatalogued carriage routes, and the academies.”

## The thirty lines that were owed

The numbers are those of [`act-one-lines-owed.md`](act-one-lines-owed.md).

| Owed | Where it is now |
|---|---|
| 1 leave for the gate | 6, `help` |
| 2 the paper | 6, on the screen |
| 3 back from the climb | 9, `climbed` |
| 4, 20, 21 Captain Brynn’s order | with the second act; one line of hers in 6 |
| 5 how the sites connect | 6, `one` |
| 6 “Act One”, “Act Two” | gone; 9, `rest` |
| 7 to 12 Captain Ronan | 8, `turned` to `out` |
| 13, 14 Bram’s five, and the way | gone: the burnt farm, 2, `errand` |
| 15 Edna’s ring | 4, `confess` and `ring` |
| 16 all three doors | 4, `confess`: “Nobody stood guard on them then.” |
| 17, 27 the rubbing | 4, `show` and `account`: she shows it and keeps it |
| 18 the gate after the fire | 7, `gate` |
| 19 Mira notices | not needed: you are not home between the ring and the fire. Her old line stands, cut as it was, for one who turns back |
| 22 the climb in the journal | 8 |
| 23 the Vault’s door | 6, on the screen |
| 24, 25 the ring at the top; the gate’s name | 8, on the screen |
| 26 a smith’s words in Edna’s mouth | 7, `cameback` |
| 28 An Bealach Mór | 4, Bram, `road` |
| 29 “The road is long” | 4, the journal |
| 30 the last page | 9, the journal |

## His lines that have no place in this order

Nothing is thrown away; they are where they were in his book and in the game’s history.
- Bram: “Put five of them down. Come back, and I’ll know what I’m talking to”; “Not with that, you won’t”; and “There’s a name people don’t say here”, since everybody says it.
- Edna: “Take the rubbing — I know it by heart.”
- Corwin: “And you’ve been at the ring yourself — no, don’t; I can smell it on you like smoke.” You have not been, yet.
- Thurstan: everything about the twenty more, the seal as a thing of its own, and “Come to the desk.”
- Captain Brynn and Lord Caldric: all of the Vault’s order, for the second act.
- Captain Ronan’s description of the nave: there is no nave now.

## For whoever builds it

- **Brother Oswin, before the fire** (`record`) already says “the binding is not being strained. It is being edited.” It is his great line after the fire, so I would end the early one at “I have it by heart.”
- Bram’s bread: he forgets it in `woke` and gives it in `parting`, which plays once.
- Corwin’s wagon should be gone from the burned village: he took the children in it.
- The gate goes on burning from the ring fort until you leave for Ironhaven. No line says when it stops.
- One who beat Captain Ronan early and has already climbed goes from `thirty` straight to `name`.
- The street lines replace each person’s usual one until you leave the vale; their shops and errands stay as they are.

**The keys Session 3799 builds by**, and where each is on this page. Step 2 is Bram, and so on; a key with no line needs none.

| Key | Here |
|---|---|
| `bram.first` `.offer` `.go` `.wait` `.done` | 2: `first` to `errand`; `offer`; `go`; `wait`; `done` and `hammer` |
| `bram.wait.tools` | 2: `tools`, `only` |
| `bram.stirs` | 4: `street`, `edna` |
| `edna.early` `.sheep` `.why` `.wait` | 3: `early`; `send` and `go`; `what` and `you`; `wait` |
| `edna.marks` `.lesser` `.after` | 4: `back` to `account`; `ring` and `arent`; `after` |
| `edna.rubbing` | 7: `both` to `name` |
| `stir.sera` and the six others | 4: the street, by name |
| `corwin.account` `.road` | 4: `account` to `go`; `later` |
| `ronan.barred` `.stirs` | 8: `turned`; 4: `ronan` |
| `ronan.paper` `.struck` `.fight` `.beaten` `.aside` | 8: `paper` to `goin`; `strike1` and `strike2`; `fight`; `beaten`; `open`, `openfought` and `out` |
| `herald.hello` `.edna` `.proof` `.smoke` | 6: `hello`; `pages` to `q4c`; `back` to `inside`; `rider` to `q6rd` |
| `herald.notyet` `.end` `.rest` | 6: `notyet`; 9: `shut` to `desk`; `rest` to `names` |
| `log.farm` `.farm.done` | First Blood 10, 20 |
| `log.rath` `.rath.marks` `.stirs` `.account` | Strange Markings 10, 15, 20, 100 |
| `log.lesser` | As She Drew It 10 and 20, and 100 for each choice |
| `log.road` `.proof` `.leave` | The Merchant Knows 20; The Crypt of Embers 20, 100 |
| `log.climbed` `.end` | The Wind Gate 100; The Rubbing 100 |
