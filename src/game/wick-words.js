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
      say: [['', 'Mind that one, he bites. He doesn’t mean it. He’s been waiting a long time.\n\nI’m Wat. Are you leaving one or fetching one? Say fetching.']],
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
      say: [['', 'People’s. You come in on a tired one, I lend you a fresh one, you go north, and you bring mine back. It’s a good trade. My father did it.']],
      opts: [
        ['When do they come back?', 'back'],
      ],
    },
    back: {
      tell: [['', 'He points along the stalls with the bucket.']],
      say: [['', 'That’s Till Stoneday. That’s Two Nights. The biter’s Don’t Unsaddle Him.\n\nSix in here, three in the field. All eating.']],
      opts: [
        ['How long have they been here?', 'long'],
        ['And the nine of yours they took?', 'mine'],
      ],
    },
    long: {
      say: [['', 'The first was at lambing. I’ve swept round him since lambing.']],
      opts: [
        ['So they’re not coming back.', 'ask'],
      ],
    },
    mine: {
      say: [['', 'Lovely horses. I don’t say it to be sad. I’m only saying, I lent them.']],
      opts: [
        ['So they’re not coming back.', 'ask'],
      ],
    },
    ask: {
      tell: [['', 'He looks to see who heard. Then he opens the book he has under his arm and holds it out. Every page is oats.']],
      say: [['', 'Nobody here will say it. We say late.\n\nYou’ll be gone in the morning, so you could tell me. Do I sell them, or do I keep them?']],
      opts: [
        ['What happens if you sell?', 'ifsell'],
        ['What happens if you keep them?', 'ifkeep'],
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['I’ll think about it.', null],
      ],
    },
    ifsell: {
      say: [['', 'Aoife at the mill gets her wheel mended, and everybody gets bread. I get a night’s sleep.\n\nAnd if one of them walks in here, I’ve got to stand in front of him.']],
      opts: [
        ['What happens if you keep them?', 'ifkeep'],
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['I’ll think about it.', null],
      ],
    },
    ifkeep: {
      say: [['', 'Then I find the oats. I always find the oats. I’ve still got my old grey to sell.\n\nThe mill’s wheel can wait. It’s good at it.']],
      opts: [
        ['What happens if you sell?', 'ifsell'],
        ['Sell them.', 'sell'],
        ['Keep them.', 'keep'],
        ['I’ll think about it.', null],
      ],
    },
    sell: {
      tell: [['', 'He shuts the book. It takes him two goes.']],
      say: [['', 'Right. Sell. There’s a market on Guestday.']],
      opts: [
        ['It’s the right thing to do.', 'right'],
        ['(You leave him with them.)', null],
      ],
    },
    right: {
      say: [['', 'Don’t tell me that. Tell me it was you.']],
      opts: [
        ['It was me.', null],
      ],
    },
    keep: {
      tell: [['', 'He has the bucket in his hand again already.']],
      say: [['', 'Right. Keep. Good. I’ll go and tell the grey.']],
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
      say: [['', 'They’ve had their breakfast. That’s all that’s changed.']],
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
      say: [['', 'All gone by noon. The biter bit the man who bought him.\n\nI slept right through. Everybody says it’s good for you.']],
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
      say: [['', 'All eating. The grey’s gone to a farm. He walked off without looking round, so that’s good. That means he liked the man.']],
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
      say: [['', 'No. It’s my book. Thirty-three.']],
      opts: [
        ['(You leave them to it.)', null],
      ],
    },
    riderkept: {
      say: [['', 'Look! Look who it is! I said late. Didn’t I say late?']],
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
      say: [['', 'He walked. All the way, in those boots. So I didn’t bring it up.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    coins: {
      say: [['', 'The one who came back for his mare, he put her money down there and said thank you. I’d sooner he’d hit me.']],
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
      say: [['', 'Home. On foot. I offered him any horse I had. He said he’d got used to it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    morning: {
      say: [['', 'The one who came back, he’s taking his mare in the morning. He says so every night, so I’ve put a blanket out.']],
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
      say: [['', 'He gets her as far as the yard gate, and then she won’t, he says.\n\nShe’s never once stopped at that gate for me.']],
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
      say: [['', 'Under it? There’s that old door. I mow round it.']],
      opts: [
        ['I’ll look.', null],
      ],
    },
    mended: {
      tell: [['', 'The horses are standing every way there is. One of them is asleep.']],
      say: [['', 'Look at that. All anyhow. Isn’t it nice?\n\nThe meadow’s stopped, though. I cut it on Skyday and it’s just sat there. So that’s my hay.']],
      opts: [
        ['What will you do?', 'oats'],
        ['Farewell.', null],
      ],
    },
    oats: {
      say: [['', 'Oats. I’ll find them.']],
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
      tell: [['', 'He is smiling, but he has moved the bucket in front of him.']],
      say: [['', 'They like you.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    bolt: {
      say: [['the horses are still here', 'That’s Back By Supper. He’s over my fence every evening and off up to the falls, and he comes home wet.\n\nI used to follow him. He goes and stands at the pool, looking at the water. I can’t swim.'], ['you said sell', 'That’s Back By Supper. I’ve sold him three times already.\n\nHe goes up to the falls and stands at the pool, looking at the water. I followed him once. I can’t swim.']],
      opts: [
        ['I’ll follow him.', null],
        ['Not today.', null],
      ],
    },
    falls: {
      tell: [['', 'He turns it over to see if there is any more of it.']],
      say: [['', 'That’s Back By Supper’s rider. He was behind the water. That’s no way at all. I could have shouted.']],
      opts: [
        ['He was there eleven days.', 'eleven'],
      ],
    },
    eleven: {
      say: [['', 'He’d only to come down. I had the kettle on.\n\nYou’d better take that to Hild, who cuts the stones. She’s been wanting a day.']],
      opts: [
        ['I’ll take it to her.', null],
      ],
    },
    trunk: {
      say: [['', 'That’s his captain’s trunk, and his captain’s horse. The captain isn’t late. We know about the captain.\n\nNobody’s liked to put a tag on it. I took him out a stool. He won’t sit on it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    smoke: {
      say: [['', 'The man who took the news up changed horses here. I gave him the quick one.\n\nGo on. Don’t stand there talking to me.']],
      opts: [
        ['(You go.)', null],
      ],
    },
    straw: {
      tell: [['', 'There is new straw in every empty stall, and a folded blanket on every manger.']],
      say: [['', 'Nobody’s asked me to. I only thought, it’s a long road up from Ashenmoor, and I’ve got all this room.\n\nI never used to have the room.']],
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
      say: [['', 'I’m taking them over the pass. There’ll be people that side who can’t walk.\n\nThey’re only lent. I’ll say that to everybody who gets on one.']],
      opts: [
        ['What if their owners come?', 'late'],
        ['What about the ninth?', 'ninth'],
        ['Farewell.', null],
      ],
    },
    late: {
      say: [['', 'Then I’ll be late.']],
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
      say: [['', 'Eight out. It’s all in the book. I’ve put “late” down the side, to save time.']],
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
      say: [['', 'You’ll be the one who walked out of the crypt. I’ve sold you twice this morning, so don’t contradict me.']],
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
      say: [['', 'That you got up out of your grave, and the great gate lit itself behind you. You’re taller in it.']],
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
      say: [['', 'It never is. What was it like? There’s a supper in it.']],
      opts: [
        ['(You tell her.)', 'mine'],
        ['I’ll buy my own supper.', null],
      ],
    },
    mine: {
      tell: [['', 'She listens to the whole of it.']],
      say: [['', 'No. I’ll stay with mine.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    horses: {
      say: [['', 'I know what Wat spends on oats and I know what he earns. What I think about it isn’t for sale. Nor’s what’s in my loft.\n\nGo and ask to see his book. He’ll ask you something. Answer him.']],
      opts: [
        ['Why me?', 'why'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    why: {
      say: [['', 'Because if it goes wrong, I’d like it to have been somebody who’s left.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    loft: {
      say: [['', 'Other people’s weeks. “Only for the week, Oda.” I’ve a beam up there that’s started to say something.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    any: {
      say: [['', 'Ale’s one price. Anything else is another.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    sold: {
      say: [['', 'So you told Wat, and now you’re off. That’s just right. Thank you.\n\nMy loft’s been cleared as well. I didn’t see who by. He paid me not to.']],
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
      say: [['', 'One of Wat’s riders came back. He sat there an hour. I asked him what it’s like up north. I’ve asked that for thirty years, and there’s always an answer in the second mug.\n\nHe said it was good ale.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    smoke: {
      say: [['', 'There’s been smoke over the pass since last night. I’ve heard it three ways from three people, and I haven’t charged for one of them.']],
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
      say: [['', 'Bram had that stool, twice a year, when he came for iron. He never finished a story. He’d stop, and ask was anybody cold.']],
      opts: [
        ['He’s dead.', 'dunstan'],
        ['(You look at the stool.)', 'dunstan'],
      ],
    },
    dunstan: {
      say: [['', 'Dunstan at the smithy doesn’t know. I’ve had it since noon and I’ve not told him. I don’t know how it’s done for nothing.']],
      opts: [
        ['I’ll tell him.', null],
        ['(You go out to the smithy.)', null],
      ],
    },
    after: {
      say: [['', 'You’ll want to know what they’re saying about you. Nothing. I’ve stopped.']],
      opts: [
        ['What do you know about the horses in the stable?', 'horses', 'you have not told Wat'],
        ['What’s in your loft?', 'loft', 'she has spoken of it, and you have not told Wat'],
        ['Who left number nine?', 'nine', 'Sorcha has told you about it, and you have not paid'],
        ['A bed for the night.', null],
        ['Farewell.', null],
      ],
    },
    nine: {
      say: [['', 'That’s ten gold.']],
      opts: [
        ['(You pay her.)', 'ghost', 'you have ten gold'],
        ['Not today.', null],
      ],
    },
    ghost: {
      say: [['', 'I’ve no idea. But there’s a man drinks here who comes down from Greywatch, and shouldn’t. He says the tower’s haunted. It comes down at night and eats their bread.']],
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
