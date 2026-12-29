// What Hearthwick's people say (docs/story/the-deepwood-lines.md, chosen by Michael on 28 Dec 2026, issue #3444: "Yes, with people from
// burned Ashenmoor"; Session 3901). WORDS ONLY: copied by a script from the drafts on his Dialog tab (docs/story/talk/draft-wick-*.json) and never typed
// again; the `jumps` suite holds the two against each other. Reword a line here only when he has. What each condition means is said by each person's own module (world/wat.js, world/oda.js).
//   starts   [when, node]: the last whose condition holds is where a talk opens
//   nodes    tell: what is seen, in italics; say: the line; each [when, text], and the last that holds is used. opts: [answer, node or null, when]
export const WAT = {
  starts: [
    ['The first time', 'first'],
    ['You have not told him yet', 'still'],
    ['You said sell', 'sold'],
    ['You said keep', 'kept'],
    ['You said sell, and the quiet rider has come: once', 'ridersold'],
    ['You said keep, and the quiet rider has come: once', 'riderkept'],
    ['You said sell: any time after that', 'coins'],
    ['You said keep: any time after that', 'morning'],
    ['The small gate’s ring is mended, and he has shown you the horses: once', 'mended'],
    ['You took from the small gate’s ring, and he has shown you the horses: once', 'took'],
    ['You are riding home because of the smoke: once', 'smoke'],
    ['You said sell, and you have seen Ashenmoor burned: from then on', 'straw'],
    ['You said keep, and you have seen Ashenmoor burned: once', 'lent'],
    ['You said keep, and the horses have gone over the pass', 'empty'],
  ],
  nodes: {
    first: {
      tell: [['', 'He is going down the stalls with a bucket, and says thank you to each horse as it finishes.']],
      say: [['', 'Mind that one, he bites. He doesn’t mean it. He’s been waiting a long time for his rider.\n\nI’m Wat. Are you leaving a horse, or fetching one? Please say fetching.']],
      opts: [
        ['I need a horse.', 'need', 'you have no horse'],
        ['Neither. Whose are they all?', 'whose'],
        ['Farewell.', null],
      ],
    },
    need: {
      say: [['', 'The bay, the grey and the black are mine to sell. It’s written up what they cost. The rest aren’t mine.']],
      opts: [
        ['Whose are they?', 'whose'],
        ['Farewell.', null],
      ],
    },
    whose: {
      say: [['', 'Travellers’. You come in on a tired horse and leave it with me. I lend you a fresh one, you ride north, and you bring mine back. It’s a good trade. My father did it.']],
      opts: [
        ['When do they come back?', 'back'],
      ],
    },
    back: {
      tell: [['', 'He points along the stalls with the bucket.']],
      say: [['', 'They all said soon. I call each horse by what its rider told me. That’s Till Stoneday. That’s Two Nights. The one that bites is Don’t Unsaddle Him.\n\nThere are six in here and three in the field, and they all want feeding.']],
      opts: [
        ['How long have they been here?', 'long'],
        ['And the nine of yours they took?', 'mine'],
      ],
    },
    long: {
      say: [['', 'The first one came in the spring, when the lambs were born. I’ve swept round him ever since.']],
      opts: [
        ['So they’re not coming back.', 'ask'],
      ],
    },
    mine: {
      say: [['', 'They were lovely horses. I’m not complaining. I’m only saying, I lent them. I didn’t give them.']],
      opts: [
        ['So they’re not coming back.', 'ask'],
      ],
    },
    ask: {
      tell: [['', 'He looks to see who heard. Then he opens the book he has under his arm and holds it out. Every page is what he has spent on oats.']],
      say: [['', 'Nobody here will say the riders are dead. We say they’re late.\n\nYou’ll be gone in the morning, so you could tell me. Do I sell them, or do I keep them?']],
      opts: [
        ['What happens if you sell?', 'ifsell'],
        ['What happens if you keep them?', 'ifkeep'],
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['I’ll think about it.', null],
      ],
    },
    ifsell: {
      say: [['', 'The money mends the wheel at Aoife’s mill, and everybody gets bread. I get a night’s sleep.\n\nAnd if one of the riders walks in here, I’ll have to tell him I sold his horse.']],
      opts: [
        ['What happens if you keep them?', 'ifkeep'],
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['I’ll think about it.', null],
      ],
    },
    ifkeep: {
      say: [['', 'Then I have to pay for their oats. I’ll manage. I can sell my own old grey.\n\nAnd the wheel at the mill stays broken. It can wait. It’s good at waiting.']],
      opts: [
        ['What happens if you sell?', 'ifsell'],
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['I’ll think about it.', null],
      ],
    },
    sell: {
      tell: [['', 'He shuts the book. It takes him two goes.']],
      say: [['', 'Right. I’ll sell them. There’s a market on Guestday.']],
      opts: [
        ['It’s the right thing to do.', 'right'],
        ['(You leave him with them.)', null],
      ],
    },
    right: {
      say: [['', 'Don’t tell me it’s right. Tell me it was you who decided.']],
      opts: [
        ['It was me.', null],
      ],
    },
    keep: {
      tell: [['', 'He has the bucket in his hand again already.']],
      say: [['', 'Right. I’ll keep them. Good. Now I’ll have to go and tell my old grey.']],
      opts: [
        ['What will you tell him?', 'grey'],
        ['(You leave him with them.)', null],
      ],
    },
    grey: {
      say: [['', 'That somebody wants to buy him. He’s nineteen. He’ll be flattered.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    still: {
      say: [['', 'They’ve had their breakfast. Nothing else has changed. Do I sell them, or do I keep them?']],
      opts: [
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
    sold: {
      tell: [['', 'He is sweeping a stall that is clean.']],
      say: [['', 'They were all sold by noon. The one that bites bit the man who bought him.\n\nI slept right through the night. Everybody tells me that’s good.']],
      opts: [
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
    kept: {
      tell: [['', 'An old collar hangs on a nail, with no horse under it.']],
      say: [['', 'All nine are eating well. I sold my old grey to a farmer. He walked off without looking round, so that’s good. It means he liked the man.']],
      opts: [
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
    ridersold: {
      tell: [['', 'Wat is counting coins into the man’s hand. He loses count, and begins again.']],
      say: [['', 'Thirty, thirty-one. I got a fair price for your mare. A nice man bought her. Thirty-two.']],
      opts: [
        ['It was me who told him to sell.', 'blame'],
        ['(You wait.)', null],
      ],
    },
    blame: {
      say: [['', 'No. It’s my stable, so it was me. Thirty-three.']],
      opts: [
        ['(You leave them to it.)', null],
      ],
    },
    riderkept: {
      say: [['', 'Look! Look who it is! I said he was only late. Didn’t I say so?']],
      opts: [
        ['Where has he been?', 'been'],
        ['Did he bring yours back?', 'yours'],
        ['Farewell.', null],
      ],
    },
    been: {
      say: [['', 'I asked him that. He asked me if his mare had been eating.']],
      opts: [
        ['Did he bring yours back?', 'yours'],
        ['Farewell.', null],
      ],
    },
    yours: {
      say: [['', 'No. He walked here, all the way, in those boots. So I didn’t like to ask.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    coins: {
      say: [['', 'The man who came back for his mare wouldn’t take the money I got for her. He put it down just there, and said thank you. I’d sooner he’d hit me.']],
      opts: [
        ['Where did he go?', 'south', 'you have not asked'],
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
    south: {
      say: [['', 'Home, on foot. I offered him any horse I had. He said he’d got used to walking.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    morning: {
      say: [['', 'The man who came back says he’s taking his mare home in the morning. He says so every night, so I’ve put a blanket out for him.']],
      opts: [
        ['Why doesn’t he go?', 'gate', 'you have not asked'],
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
    gate: {
      say: [['', 'He says his mare walks as far as the yard gate, and then she won’t go through it.\n\nShe’s never once stopped at that gate for me.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    north: {
      tell: [['', 'He looks along the row. Every head is to the north wall.']],
      say: [['', 'So they are. I thought there was a draught.']],
      opts: [
        ['What do you feed them?', 'hay'],
      ],
    },
    hay: {
      say: [['', 'Hay! It’s lovely hay, and it’s free. I cut it on the Greenmeadow. Nobody else will touch it.']],
      opts: [
        ['Why won’t they?', 'green'],
        ['What’s under the meadow?', 'under'],
      ],
    },
    green: {
      say: [['', 'They say it’s too green. How can grass be too green?']],
      opts: [
        ['What’s under the meadow?', 'under'],
      ],
    },
    under: {
      say: [['', 'Under it? There’s an old door in the ground. I mow round it.']],
      opts: [
        ['I’ll look.', null],
      ],
    },
    mended: {
      tell: [['', 'The horses are standing every way there is. One of them is asleep.']],
      say: [['', 'Look at that. They’re all facing different ways. Isn’t it nice?\n\nThe grass has stopped growing, though. I cut the meadow on Skyday and it hasn’t come back. So that’s the end of my free hay.']],
      opts: [
        ['What will you do?', 'oats'],
        ['Farewell.', null],
      ],
    },
    oats: {
      say: [['', 'I’ll buy oats. I’ll find the money somewhere.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    took: {
      say: [['', 'They’ve stopped looking north.\n\nWalk over there a minute. No, the other side. Now come back.']],
      opts: [
        ['(You walk across the yard and back.)', 'follow'],
      ],
    },
    follow: {
      tell: [['', 'Every horse has turned its head to follow you. He is smiling, but he has moved the bucket in front of him.']],
      say: [['', 'They like you.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    bolt: {
      say: [['the horses are still here', 'That’s the horse we call Back By Supper. He jumps my fence every evening and goes up to the falls, and he comes home wet.\n\nI followed him once. He just stands by the pool and looks at the waterfall. I can’t swim, so I couldn’t see what he was looking at.'], ['you said sell', 'That’s the horse we call Back By Supper. I’ve sold him three times, and he always gets out.\n\nHe goes up to the falls. I followed him once. He just stands by the pool and looks at the waterfall. I can’t swim, so I couldn’t see what he was looking at.']],
      opts: [
        ['I’ll follow him.', null],
        ['Not today.', null],
      ],
    },
    falls: {
      tell: [['', 'You give him the torn tag. He turns it over to see if there is any more of it.']],
      say: [['', 'This belonged to Back By Supper’s rider. So he was only behind the waterfall. That’s no distance at all. I could have shouted to him.']],
      opts: [
        ['He was there eleven days.', 'eleven'],
      ],
    },
    eleven: {
      say: [['', 'He only had to come down the hill. I had the kettle on.\n\nYou’d better take that tag to Hild, who cuts the gravestones. She needs to know what day he died.']],
      opts: [
        ['I’ll take it to her.', null],
      ],
    },
    trunk: {
      say: [['', 'That’s his captain’s horse, and his captain’s trunk. The captain isn’t late. The captain’s dead, and we all know it.\n\nSo nobody’s liked to put a tag on the horse. I took the man out a stool. He won’t sit on it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    smoke: {
      say: [['', 'You’ll be going to Ashenmoor. The man who took the news of the fire up to Ironhaven changed horses here, and I gave him my quickest.\n\nGo on. Don’t stand there talking to me.']],
      opts: [
        ['(You go.)', null],
      ],
    },
    straw: {
      tell: [['', 'There is new straw in every empty stall, and a folded blanket on every manger.']],
      say: [['', 'Nobody’s asked me to do this. I only thought, people will be coming up from Ashenmoor, and it’s a long road, and they could sleep here.\n\nI never used to have the room.']],
      opts: [
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
    lent: {
      tell: [['', 'Eight horses are roped in a line down the yard, with their tags still on. The mare is not one of them.']],
      say: [['', 'I’m taking them over the pass. There’ll be people from Ashenmoor on the other side who can’t walk.\n\nThey’re only lent. I’ll say that to everybody who gets on one.']],
      opts: [
        ['What if their owners come?', 'late'],
        ['What about the ninth?', 'ninth'],
        ['Farewell.', null],
      ],
    },
    late: {
      say: [['', 'Tell them I’m not gone. I’m only late.']],
      opts: [
        ['What about the ninth?', 'ninth'],
        ['Farewell.', null],
      ],
    },
    ninth: {
      say: [['', 'Her rider’s back. He’s taking her in the morning.']],
      opts: [
        ['What if their owners come?', 'late'],
        ['Farewell.', null],
      ],
    },
    empty: {
      say: [['', 'That’s eight horses lent out. It’s all in my book. I’ve written “late” beside every one already, to save time.']],
      opts: [
        ['They all stand facing the same way.', 'north', 'the small gate’s ring has not been touched, and you have not asked'],
        ['You said three in the field. I counted two.', 'bolt', 'the horses are still here, and you have not asked'],
        ['Is that one of yours, loose on the road?', 'bolt', 'you said sell, and have not asked'],
        ['I went behind the falls.', 'falls', 'you have the torn tag from behind the falls'],
        ['Who’s the man with the bay?', 'trunk', 'you have not asked'],
        ['Farewell.', null],
      ],
    },
  },
};
export const ODA = {
  starts: [
    ['The first time', 'first'],
    ['Any other time', 'any'],
    ['You told Wat to sell: once', 'sold'],
    ['You told Wat to keep them: once', 'kept'],
    ['The quiet rider has come: once', 'rider'],
    ['You are going home because of the smoke', 'smoke'],
    ['You have seen Ashenmoor burned: once', 'burned'],
    ['Any time after that', 'after'],
  ],
  nodes: {
    first: {
      tell: [['', 'She has looked at your boots, your hands and your purse before you have the door shut.']],
      say: [['', 'You’ll be the one who walked out of the crypt. I’ve sold your story twice this morning, so don’t tell me I’ve got it wrong.']],
      opts: [
        ['What have you been telling people?', 'me'],
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    me: {
      say: [['', 'That you got up out of your grave, and the great gate lit itself behind you. You’re taller, the way I tell it.']],
      opts: [
        ['It wasn’t like that.', 'true'],
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    true: {
      say: [['', 'It never is. What was it like, then? Tell me, and your supper’s free.']],
      opts: [
        ['(You tell her.)', 'mine'],
        ['I’ll buy my own supper.', null],
      ],
    },
    mine: {
      tell: [['', 'She listens to the whole of it.']],
      say: [['', 'No. I’ll keep my story. It sells better.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    horses: {
      say: [['', 'I know what Wat earns, and I know he spends more than that on oats. What I think about it isn’t for sale. Nor is what’s in my loft.\n\nGo and talk to him about them. He’ll ask you a question. Answer it.']],
      opts: [
        ['Why me?', 'why'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    why: {
      say: [['', 'Because if it goes wrong, I’d like us all to blame somebody who’s left.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    loft: {
      say: [['', 'Things people asked me to keep. “It’s only for a week, Oda.” There’s so much of it by now that the beam has started to creak.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    any: {
      say: [['', 'Ale is one price. Anything I know is another.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    sold: {
      say: [['', 'So you told Wat to sell, and now you’ll be off, and we can all blame you. That’s just right. Thank you.\n\nSomebody’s cleared out my loft as well. I didn’t see who. He paid me not to.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    kept: {
      say: [['', 'So we’re keeping the horses. I’ve told everybody it was you.\n\nBread’s gone up. I’ve told them that was you as well.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    rider: {
      say: [['', 'One of Wat’s riders came back. He sat there an hour. I asked him what it’s like up north. I’ve asked people that for thirty years, and by the second mug they always tell me something.\n\nHe told me it was good ale.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    smoke: {
      say: [['', 'There’s been smoke over Ashenmoor since last night. Three people have told me three different stories about it, and I haven’t sold one of them.']],
      opts: [
        ['(You go.)', null],
      ],
    },
    burned: {
      tell: [['', 'She puts down what she is holding.']],
      say: [['', 'What did you see? I’m not buying. I’m asking.']],
      opts: [
        ['It’s gone. All of it.', 'bram'],
        ['(You shake your head.)', 'bram'],
      ],
    },
    bram: {
      say: [['', 'Bram the smith sat on that stool, twice a year, when he came for iron. He never finished a story. He’d stop in the middle and ask if anybody was cold.']],
      opts: [
        ['He’s dead.', 'dunstan'],
        ['(You look at the stool.)', 'dunstan'],
      ],
    },
    dunstan: {
      say: [['', 'Dunstan, our smith, was Bram’s apprentice, and he doesn’t know Bram’s dead. I’ve known since noon, and I haven’t told him. I’ve only ever sold news. I don’t know how you give it.']],
      opts: [
        ['I’ll tell him.', null],
        ['(You go out to the smithy.)', null],
      ],
    },
    after: {
      say: [['', 'You’ll want to know what story I’m telling about you now. None. I’ve stopped.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    nine: {
      say: [['', 'It’ll cost you ten gold to find out.']],
      opts: [
        ['(You pay her.)', 'ghost', 'you have ten gold'],
        ['Not today.', null],
      ],
    },
    ghost: {
      say: [['', 'I’ve no idea. But one of the outlaws from Greywatch comes down here to drink, and he shouldn’t. He says their tower’s haunted. The ghost comes down at night and eats their bread.']],
      opts: [
        ['That’s worth ten gold?', 'worth'],
        ['Farewell.', null],
      ],
    },
    worth: {
      say: [['', 'Have you ever heard of a ghost eating bread?']],
      opts: [
        ['Farewell.', null],
      ],
    },
  },
};
