// What the sitters say (docs/story/the-sitters-lines.md, approved by Michael on 27 Dec 2026: "Yes, use them"; Sessions 3812, 3829, 3830).
// WORDS ONLY, and all of them his: copied by a script from the four drafts he read (docs/story/talk/draft-sitter-*.json), never typed
// again. Reword a line here only when he has. (What he asked for on 28 Dec 2026, Hodge gladder and your speed spoken of first, is drafts for him to read: `seen`, and what follows his first paragraph in
// `caught`; Session 3964.) What each condition means in the game is said by each person’s own module (world/hodge.js is the first), by the same words.
//   starts   [when, node]: the last whose condition holds is where a talk opens
//   nodes    tell: what is seen, in italics; say: the line; each [when, text], and the last that holds is used. opts: [answer, node or null, when]
export const HODGE = {
  starts: [
    ['The first time', 'first'],
    ['You put him off, or have not caught her', 'still'],
    ['The stone woke for you before you caught her', 'ahead'],
    ['You have caught her', 'caught'],
    ['You ran her down with what the stone gave you', 'seen'],
    ['The stone has woken', 'woke'],
    ['He has said what he saw', 'hand'],
    ['Any time after', 'after'],
    ['After, if you told Orla: once', 'fireout'],
    ['After, if you said nothing to Orla: once', 'chair'],
  ],
  nodes: {
    first: {
      tell: [['', 'He is sitting against the old stone with one boot on.']],
      say: [['', 'Did you pass a hare? Saddled. She’d have been going the other way.']],
      opts: [
        ['A hare the size of a horse?', 'her'],
        ['No.', 'her'],
      ],
    },
    her: {
      say: [['', 'That’s Dorcas. I’m Hodge. I ride her with the post. The inn we were at caught fire, so I cut her rope to let her out, and we left by different doors.']],
      opts: [
        ['What’s on the saddle?', 'bag'],
        ['Why wait here?', 'wait'],
        ['I’ve bread, if you want it.', 'bread', 'you have a loaf, and have not given him one'],
        ['I’ll catch her.', 'go'],
        ['Not today.', null],
      ],
    },
    bag: {
      say: [['', 'The post. Four of those letters are for people in Ashenmoor. I know where three of the people went.']],
      opts: [
        ['Why wait here?', 'wait'],
        ['I’ll catch her.', 'go'],
        ['Not today.', null],
      ],
    },
    wait: {
      say: [['', 'She comes past about once an hour. I whistle. She looks at me.']],
      opts: [
        ['Why by the stone?', 'stone'],
        ['I’ve bread, if you want it.', 'bread', 'you have a loaf, and have not given him one'],
        ['I’ll catch her.', 'go'],
        ['Not today.', null],
      ],
    },
    stone: {
      say: [['', 'The stone’s supposed to have company. The mages pay for Dorcas’s oats, so when I’m passing I sit with it for them. I’ve done it nine years. It’s a good stone to lean on.']],
      opts: [
        ['What does it do?', 'does'],
        ['What’s on the saddle?', 'bag'],
        ['I’ll catch her.', 'go'],
        ['Not today.', null],
      ],
    },
    does: {
      say: [['', 'I wrote to the mages once and asked. I’m the postman, so I’d have brought the answer myself. There never was one.']],
      opts: [
        ['What’s on the saddle?', 'bag'],
        ['I’ll catch her.', 'go'],
        ['Not today.', null],
      ],
    },
    bread: {
      tell: [['', 'He eats most of it standing up. The crust goes in his pocket.']],
      say: [['', 'That bit’s for Dorcas.']],
      opts: [
        ['I’ll catch her.', 'go'],
        ['Not today.', null],
      ],
    },
    go: {
      say: [['', 'Don’t run after her. Everybody runs after her. Shut the gates in the field walls; she can jump a gate, but she won’t with the bag on.\n\nThen chase her in here, and I’ll stand in the gap so she can’t get out.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    still: {
      say: [['you have only just begun, or put him off', 'She’s still out there. You can hear the stirrups.'],
        ['she has outrun you once', 'That was her walking.'],
        ['she has outrun you again', 'She let you get that close so she could have a look at you.'],
        ['you left a gate open', 'There’s a gate open. She found it before I did.'],
        ['you have been a long time at it', 'Sit down a minute. She will, if you do.']],
      opts: [
        ['I’ve bread, if you want it.', 'bread', 'you have a loaf, and have not given him one'],
        ['I’ll catch her.', 'go', 'you put him off before'],
        ['I’ll try again.', null, 'you have begun'],
      ],
    },
    ahead: {
      tell: [['', 'He is looking at the place where you were. Then he points at Dorcas.']],
      say: [['', 'Whatever that was, do it again. That way.']],
      opts: [
        ['I’ll try again.', null],
      ],
    },
    seen: {
      tell: [['', 'He is looking at your feet.']],
      say: [['', 'You were there. And then you were over there.\n\nNobody’s ever caught her. I haven’t. She stops, and I say thank you.']],
      opts: [
        ['I ran.', 'legs'],
        ['She’s here. She’s well.', 'caught'],
      ],
    },
    legs: {
      say: [['', 'I ride a hare. I’ve seen running.']],
      opts: [
        ['She’s here. She’s well.', 'caught'],
      ],
    },
    caught: {
      tell: [['', 'He comes up slowly and puts his face against her neck.'],
        ['you gave him bread', 'He gives her the crust out of his pocket.']],
      say: [['', 'Look at you. Look at the state of you. No, not you.\n\nHa! I thought she’d died in that fire. I kept telling everybody she was only late.\n\nThank you. Come here. No, she’ll want to be first.']],
      opts: [
        ['Are the letters all there?', 'letters'],
        ['She’s a fine animal.', 'fine'],
      ],
    },
    letters: {
      tell: [['', 'He counts them twice.']],
      say: [['the stone has not woken yet', 'All there. She’s sat on one.\n\nPut your hand on the stone, if you like, while you get your breath. People do.'],
        ['it has', 'All there. She’s sat on one.']],
      opts: [
        ['(You get your breath.)', null, 'you have not woken the stone'],
        ['The stone was warm.', 'hand', 'you have woken the stone'],
      ],
    },
    fine: {
      say: [['the stone has not woken yet', 'Don’t. She can hear you.\n\nPut your hand on the stone, if you like, while you get your breath. People do.'],
        ['it has', 'Don’t. She can hear you.']],
      opts: [
        ['(You get your breath.)', null, 'you have not woken the stone'],
        ['The stone was warm.', 'hand', 'you have woken the stone'],
      ],
    },
    woke: {
      tell: [['', 'He has stopped with a strap in his hand.']],
      say: [['', 'You were there. And then you were over there.']],
      opts: [
        ['I ran.', 'ran'],
        ['The stone was warm.', 'hand'],
      ],
    },
    ran: {
      say: [['', 'I ride a hare. I’ve seen running.']],
      opts: [
        ['The stone was warm.', 'hand'],
      ],
    },
    hand: {
      tell: [['', 'He lays his palm on it, and then the back of his hand, as you would to a child’s forehead.']],
      say: [['', 'It’s cold for me. Well, it knows me. I’ve eaten my dinner off it for nine years.\n\nSo the stones do wake. I always tell people they do.']],
      opts: [
        ['I’m sorry.', 'sorry'],
        ['Are there others?', 'mark'],
      ],
    },
    sorry: {
      say: [['', 'What for? I’ll have this story in every inn from here to the Coast.']],
      opts: [
        ['Are there others?', 'mark'],
      ],
    },
    mark: {
      say: [['', 'There’s another stone out at sea, on top of a drowned church. A woman called Orla sits with that one. She’s waited thirty years for it to wake. So I wouldn’t turn up looking too pleased.']],
      opts: [
        ['Thirty years?', 'post'],
        ['I’ll go and look.', 'post'],
      ],
    },
    post: {
      say: [['', 'Give Orla this letter. It’s from her daughter. I put one on the herring boat for her every three months, and she’s never once written back.']],
      opts: [
        ['I’ll see she gets it.', null],
        ['Can I ride Dorcas?', 'ride'],
      ],
    },
    ride: {
      say: [['', 'You’d have to ask her. I still do.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    after: {
      say: [['', 'She’s eating. I’m letting her. The post can be late.']],
      opts: [
        ['Can I ride Dorcas?', 'ride'],
        ['Farewell.', null],
      ],
    },
    fireout: {
      say: [['', 'The herring boat took Orla’s lamp oil out to her, and there was nobody there. They left it where her fire used to be. They didn’t know what else to do with it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    chair: {
      say: [['', 'Orla’s written to me for a second chair. I’m to bring it on a hare.']],
      opts: [
        ['Farewell.', null],
      ],
    },
  },
};
export const ORLA = {
  starts: [
    ['The first time', 'first'],
    ['You come back, and the stone has not woken', 'back'],
    ['You have just touched the stone, too early, and it was cold', 'cold'],
    ['The stone has woken for you, and you come back to her camp', 'asleep'],
    ['You said nothing: your next visit', 'chair'],
    ['You said nothing: later visits', 'tar'],
    ['You said nothing, and have since found the fountain’s stone: once, if she has not marked the falls already', 'falls'],
  ],
  nodes: {
    first: {
      tell: [['', 'She has on a blue coat that was once a very good one. The one chair faces the water.']],
      say: [['', 'You’re stood in front of it.']],
      opts: [
        ['In front of what?', 'what'],
        ['(You step aside.)', 'aside'],
      ],
    },
    aside: {
      tell: [['', 'She looks past you a while longer.']],
      say: [['', 'There. Sit on something. Not the chair.']],
      opts: [
        ['What are you looking at?', 'what'],
      ],
    },
    what: {
      say: [['', 'The tower. There’s an old stone at the top. The rest of it’s a church, under the sea, and I’m the only one who still turns up.']],
      opts: [
        ['What are you waiting for?', 'wake'],
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    wake: {
      say: [['', 'For the stone to wake.']],
      opts: [
        ['And then?', 'then'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
      ],
    },
    then: {
      say: [['', 'Then I’ll know, won’t I?']],
      opts: [
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    thirty: {
      say: [['', 'It’ll be thirty years in the spring. Everybody pulls that face. Have some soup, it helps with the face.\n\nThe first winter I put a tent up, down by the water. You only do that once.']],
      opts: [
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    wen: {
      say: [['', 'There’s always a room. Tell her one more winter. When the stone’s woken I’ll be glad of a bed.']],
      opts: [
        ['She can’t keep it much longer.', 'longer'],
        ['She has children now.', 'children'],
        ['I’ll tell her.', null],
      ],
    },
    longer: {
      say: [['', 'I’d look a fool, wouldn’t I, if I went home and it woke the week after?']],
      opts: [
        ['And if it doesn’t wake?', 'if'],
        ['I’ll tell her.', null],
      ],
    },
    if: {
      tell: [['', 'She takes the lid off the pot, and looks, and puts it back.']],
      say: [['', 'Does that smell as if it’s catching, to you?']],
      opts: [
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    children: {
      say: [['', 'Has she? She was eight when I looked last. She wouldn’t touch a crust. Does she eat her crusts now?']],
      opts: [
        ['She eats the children’s.', 'crusts'],
        ['She’d like to see you.', 'longer'],
      ],
    },
    crusts: {
      tell: [['', 'She stirs a pot that does not need it.']],
      say: [['', 'Does she?']],
      opts: [
        ['I’ll tell her you asked.', null],
        ['I’ll go up.', 'climb'],
      ],
    },
    letter: {
      tell: [['', 'She looks at the writing, and puts it in a tin with the others. None of them has been opened.']],
      say: [['', 'That’s Wen. She presses harder every year.']],
      opts: [
        ['Aren’t you going to read it?', 'read'],
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    read: {
      say: [['', 'I’m saving them. You don’t eat all your winter food in the autumn.']],
      opts: [
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    things: {
      tell: [['', 'She counts the oil first.']],
      say: [['', 'How’s Bartle? No, don’t tell me, he’s cleaned the floor.\n\nIf you come again, bring onions. I’ve told the soup all about them.']],
      opts: [
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    whose: {
      say: [['', 'Where? Whose stone was it?']],
      opts: [
        ['Hodge’s.', 'hodge'],
        ['The one in the ring fort.', 'hodge'],
      ],
    },
    hodge: {
      tell: [['', 'She laughs until she has to hold on to the awning pole. Then she looks at the tower.']],
      say: [['', 'Hodge! He eats his dinner off that stone.\n\nSo they’ve started to wake. One more winter, then.']],
      opts: [
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    climb: {
      say: [['', 'Leave your ship here. It’s all rocks at the foot of the tower. Swim across, and go by day. There are drowned men in that town, and they’re worse after dark. They still come when a bell rings.\n\nYou can’t have my boat. You can have my bunk. I sleep in the chair, in case the stone wakes.']],
      opts: [
        ['Why can’t I have the boat?', 'boat'],
        ['I’ll take the bunk.', null],
        ['Farewell.', null],
      ],
    },
    boat: {
      say: [['', 'It’s for the day the stone wakes. I’m not turning up wet.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    back: {
      say: [['you have not been up', 'Go on, then. It won’t come to you. I’ve tried that.'],
        ['you have, and it was cold', 'You can try it again. I’d give it a year.']],
      opts: [
        ['Wen says there’s a room for you.', 'wen', 'Wen has asked you, and you have not said it yet'],
        ['Hodge gave me this for you.', 'letter', 'you have the letter'],
        ['Bartle sent you these.', 'things', 'you have his blankets and oil'],
        ['A stone woke for me, in the vale.', 'whose', 'the ring fort’s stone has woken, and you have not told her'],
        ['How long have you been here?', 'thirty', 'you have not asked'],
        ['I’ll go up.', 'climb'],
        ['Farewell.', null],
      ],
    },
    cold: {
      tell: [['', 'She is holding out a bowl before you have sat down.']],
      say: [['', 'Cold? Join the queue.']],
      opts: [
        ['Who else is in it?', 'queue'],
        ['(You take the soup.)', null],
      ],
    },
    queue: {
      say: [['', 'You’re behind me.']],
      opts: [
        ['(You take the soup.)', null],
      ],
    },
    asleep: {
      tell: [['', 'She is asleep in the chair, facing the tower, with the lamp lit. As you come up she opens one eye, and looks at your boots.']],
      say: [['you have met her', 'You’re dry. Didn’t you go to the tower?'],
        ['you have never met her', 'You’re dry. Nobody comes back from that tower dry.']],
      opts: [
        ['I went up. It was cold.', 'soup'],
        ['(You hold out your hands to the fire.)', 'soup'],
        ['I went up. It woke.', 'told'],
      ],
    },
    soup: {
      tell: [['', 'She gives you the big bowl.']],
      say: [['', 'Cold? Join the queue.']],
      opts: [
        ['(You eat the soup.)', 'mark'],
      ],
    },
    mark: {
      say: [['you have not found the fountain’s stone', 'Give me that map. There’s another stone on the Coast, in the capital. They built a fountain round it, and the fountain’s never worked. Nobody sits with that one. You can’t put a tent up in a city square.'],
        ['you have found the fountain’s, and not the one behind the falls', 'Give me that map. One of us used to sit with a stone behind the great falls, on the Coast. He wrote that his bread was never dry.'],
        ['you have found them both', 'Give me that map. No, you’ve been to all our stones already. You want to pick one and stay with it.']],
      opts: [
        ['What happens, when one wakes?', 'knew'],
        ['Thank you for the soup.', 'thanks'],
      ],
    },
    knew: {
      say: [['', 'If I knew that, I’d be at home.']],
      opts: [
        ['Thank you for the soup.', 'thanks'],
      ],
    },
    thanks: {
      say: [['', 'One more winter. You’ll see. You want to be here for it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    told: {
      tell: [['', 'She does not get up.']],
      say: [['', 'How long had you your hand on it?']],
      opts: [
        ['Not long.', 'row'],
        ['I only touched it.', 'row'],
      ],
    },
    row: {
      tell: [['', 'She takes the oars down and does not ask you to come. You watch her lamp go up the tower, and stay there, and a long time after come down.']],
      say: [['', 'It’s cold.']],
      opts: [
        ['I’m sorry.', 'sorry'],
        ['(You begin to take down the awning.)', 'tent'],
      ],
    },
    sorry: {
      say: [['', 'What for? You were only passing.']],
      opts: [
        ['(You begin to take down the awning.)', 'tent'],
        ['(You wait.)', 'tin'],
      ],
    },
    tent: {
      say: [['', 'Leave that. I put it up.']],
      opts: [
        ['(You leave it.)', 'tin'],
      ],
    },
    tin: {
      tell: [['', 'She has turned the chair round. She opens the tin of letters and begins with the oldest.']],
      say: [['', 'My daughter says the room she keeps for me looks on the lake. She says so in the very first letter.']],
      opts: [
        ['There’s this one, too.', 'last', 'you still have the letter'],
        ['I could take you to her.', 'walk'],
        ['(You leave her to read.)', null],
      ],
    },
    last: {
      say: [['', 'That goes at the back.']],
      opts: [
        ['I could take you to her.', 'walk'],
        ['(You leave her to read.)', null],
      ],
    },
    walk: {
      say: [['', 'I have a boat. I’ve kept it ready for thirty years.']],
      opts: [
        ['(You leave her to read.)', null],
      ],
    },
    chair: {
      tell: [['', 'There are more blankets than there were, and a second chair beside hers, facing the same way.']],
      say: [['', 'That’s yours, for when it wakes. You’ll want to be sat down.']],
      opts: [
        ['I’ve onions.', 'onions', 'you have onions'],
        ['I’ve another blanket.', 'blanket', 'you have one'],
        ['Wen has let the room.', 'let', 'you have seen it, and have not told her'],
        ['How are you keeping?', 'keep'],
        ['Farewell.', null],
      ],
    },
    onions: {
      say: [['', 'Look at that. I’d told the soup they were red.']],
      opts: [
        ['How are you keeping?', 'keep'],
        ['Farewell.', null],
      ],
    },
    blanket: {
      say: [['', 'Put it on the pile. That’ll keep the north wind out. There are only three more winds.']],
      opts: [
        ['How are you keeping?', 'keep'],
        ['Farewell.', null],
      ],
    },
    keep: {
      say: [['', 'There were two gannets on the tower this morning. That’s a good sign. I keep a list of good signs.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    let: {
      tell: [['', 'She moves the second chair a little nearer the fire.']],
      say: [['', 'Good. A room wants using.']],
      opts: [
        ['How are you keeping?', 'keep'],
        ['Farewell.', null],
      ],
    },
    tar: {
      tell: [['', 'There are more blankets again. The boat is black with new tar.']],
      say: [['', 'Don’t lean on the boat, it’s wet. I paint it every year. I want it ready.']],
      opts: [
        ['I’ve onions.', 'onions', 'you have onions'],
        ['I’ve another blanket.', 'blanket', 'you have one'],
        ['Wen has let the room.', 'let', 'you have seen it, and have not told her'],
        ['How are you keeping?', 'keep'],
        ['Farewell.', null],
      ],
    },
    falls: {
      say: [['', 'Cold? Don’t say, it’s all over your face.\n\nGive me the map. One of us used to sit with a stone behind the great falls, on the Coast. He wrote that his bread was never dry.']],
      opts: [
        ['Is he still there?', 'wrote'],
        ['(You take the soup.)', null],
      ],
    },
    wrote: {
      say: [['', 'He’s stopped writing.']],
      opts: [
        ['(You take the soup.)', null],
      ],
    },
  },
};
export const WEN = {
  starts: [
    ['The first time, before you have said it woke or eaten the soup', 'first'],
    ['She has asked you, and Orla has not come', 'back'],
    ['You said nothing to Orla', 'gone'],
    ['You said nothing to Orla: later visits', 'lodger'],
    ['You told Orla', 'boots'],
    ['You told Orla: later visits', 'table'],
  ],
  nodes: {
    first: {
      tell: [['', 'She is cutting the crusts off a child’s bread, and eating them herself.']],
      say: [['', 'If it’s about the room, it isn’t to let. It’s my mother’s.']],
      opts: [
        ['Where is your mother?', 'mother'],
        ['Farewell.', null],
      ],
    },
    mother: {
      say: [['', 'Out at sea, minding a stone. She went when I was eight, and said it wouldn’t be long.\n\nMy youngest thinks his grandmother is a lake. I say she’s over the water, and he points at the lake.']],
      opts: [
        ['Is she called Orla? I’ve met her.', 'know', 'you have met Orla'],
        ['Have you been to see her?', 'been'],
        ['What do you want done?', 'ask'],
      ],
    },
    know: {
      say: [['', 'Then you’ve had the soup.']],
      opts: [
        ['Have you been to see her?', 'been'],
        ['What do you want done?', 'ask'],
      ],
    },
    been: {
      say: [['', 'I used to go every summer. Then it was every other summer. She gives you soup, and you come home.']],
      opts: [
        ['What do you want done?', 'ask'],
      ],
    },
    ask: {
      say: [['', 'Bring her home. I’ve kept that room eleven years. A man has asked me twice if he can rent it, and I’ve three children to feed. I can’t say no to him much longer.']],
      opts: [
        ['I’ll ask her.', 'go'],
        ['What if she won’t come?', 'wont'],
        ['Not today.', null],
      ],
    },
    wont: {
      say: [['', 'Then come back and tell me. She never tells me herself.']],
      opts: [
        ['I’ll ask her.', 'go'],
        ['Not today.', null],
      ],
    },
    go: {
      say: [['', 'Say I’ve had the chimney swept. No. Don’t say that. Just ask her.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    back: {
      tell: [['', 'She looks behind you first.']],
      say: [['', 'Did she say one more winter?']],
      opts: [
        ['Yes.', 'said', 'you asked Orla'],
        ['I haven’t asked her yet.', 'notyet', 'you have not'],
        ['I’ll go back to her.', null],
      ],
    },
    said: {
      say: [['', 'She said it when I was married. She said it when each of these was born.\n\nThe man who wants the room has been again. I told him I’d let him know.']],
      opts: [
        ['I’ll go back to her.', null],
      ],
    },
    notyet: {
      say: [['', 'No. It’s a long way to go to be told no.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    gone: {
      say: [['you have met her', 'If it’s about the room, it’s gone.\n\nOh. It’s you. Did my mother say when she’s coming?'],
        ['you have never met her', 'If it’s about the room, it’s gone.']],
      opts: [
        ['One more winter.', 'let', 'you have met her'],
        ['(You shake your head.)', 'let', 'you have met her'],
        ['Whose was it?', 'whose', 'you have never met her'],
        ['Farewell.', null],
      ],
    },
    whose: {
      say: [['', 'My mother’s. She never saw it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    let: {
      say: [['', 'Yes. I thought so.\n\nThe man who has the room now pays on Hearthday. He’s very quiet. He keeps the shutter closed; he says the light off the water wakes him.']],
      opts: [
        ['She’s well.', 'well'],
        ['Farewell.', null],
      ],
    },
    well: {
      say: [['', 'She always is.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    lodger: {
      tell: [['', 'A man you don’t know goes up the stair with a candle, and shuts the door at the top.']],
      say: [['', 'That’s the man who has the room. He’s no trouble.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    boots: {
      tell: [['', 'Orla is at the table with a small boy on her knee. She has her back to the window. She does not look round.']],
      say: [['', 'So you’re the one with the dry boots.']],
      opts: [
        ['How is she?', 'how'],
        ['She told you, then.', 'told'],
        ['(You say something to Orla.)', 'orla'],
        ['Farewell.', null],
      ],
    },
    told: {
      say: [['', 'She told me your boots were dry. She won’t tell me anything else.']],
      opts: [
        ['How is she?', 'how'],
        ['I’m glad she’s home.', 'glad'],
        ['(You say something to Orla.)', 'orla'],
        ['Farewell.', null],
      ],
    },
    how: {
      say: [['', 'She’s been all through my kitchen. She says I’ve never made a proper soup in my life.']],
      opts: [
        ['I’m glad she’s home.', 'glad'],
        ['(You say something to Orla.)', 'orla'],
        ['Farewell.', null],
      ],
    },
    glad: {
      say: [['she asked you to bring her', 'I asked you to bring her. I didn’t ask you how.'],
        ['she never asked you', 'She came in at that door with a tin under her arm and asked me where the salt was.']],
      opts: [
        ['(You say something to Orla.)', 'orla'],
        ['Farewell.', null],
      ],
    },
    orla: {
      tell: [['', 'The boy looks at you, and points at the window. “That’s a lake,” Orla tells him. “Eat your egg.”']],
      say: [['', 'Leave her a while.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    table: {
      tell: [['', 'Orla is showing the boy how to fold a blanket. She sees you, and goes on folding.']],
      say: [['', 'The first night, she turned the bed in her room round, so that it doesn’t face the water.']],
      opts: [
        ['(You say something to Orla.)', 'orla2'],
        ['Farewell.', null],
      ],
    },
    orla2: {
      tell: [['', 'She folds the blanket in half, and in half again.']],
      say: [['', 'She heard you.']],
      opts: [
        ['Farewell.', null],
      ],
    },
  },
};
export const BARTLE = {
  starts: [
    ['The first time', 'first'],
    ['You have his things and have not taken them to Orla', 'carrying'],
    ['You have taken them', 'back'],
    ['You said nothing to Orla', 'more'],
    ['You told Orla', 'one'],
    ['Any other time', 'after'],
  ],
  nodes: {
    first: {
      tell: [['', 'He opens the door as far as his foot.']],
      say: [['', 'Everyone’s out. They’ve been out since my grandfather’s day.']],
      opts: [
        ['Out where?', 'out'],
        ['I can wait.', 'wait'],
        ['Farewell.', null],
      ],
    },
    wait: {
      say: [['', 'That’s what they said.']],
      opts: [
        ['Out where?', 'out'],
        ['May I come in?', 'in'],
      ],
    },
    out: {
      say: [['', 'Sitting with their stones. They have one each, a long way from here. They’ll want dry beds when they come home, so I air the beds.']],
      opts: [
        ['What are the stones for?', 'for'],
        ['May I come in?', 'in'],
        ['Farewell.', null],
      ],
    },
    for: {
      say: [['', 'You’d have to ask one of them. They’re out.']],
      opts: [
        ['May I come in?', 'in'],
        ['Farewell.', null],
      ],
    },
    in: {
      tell: [['', 'There are forty pegs along the wall, each with a name over it, and nothing hanging on any.']],
      say: [['', 'Wipe your feet. I’ve that floor ready for them.']],
      opts: [
        ['What’s the book?', 'book'],
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
    book: {
      say: [['', 'It’s where they write about their stones. You can read it, but you can’t write in it. Even I don’t write in it.']],
      opts: [
        ['(You read it.)', 'read'],
        ['There’s a page torn out.', 'torn', 'you have seen where a page is torn out'],
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
    read: {
      say: [['', 'It’s not a long read, is it?']],
      opts: [
        ['There’s a page torn out.', 'torn', 'you have seen where a page is torn out'],
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
    torn: {
      say: [['', 'We know. It was already gone when my grandfather had the book, and he couldn’t say who’d torn it out, or when. I asked him twice. The second time he gave me the stairs to scrub.']],
      opts: [
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
    need: {
      say: [['', 'Orla’s out at sea with her stone. I’ve had blankets and lamp oil here for her since spring. I can’t take them myself. What if one of the others came home, and the door was shut?']],
      opts: [
        ['I’ll take them.', 'carry'],
        ['Not today.', null],
      ],
    },
    carry: {
      say: [['', 'Tell Orla her bed’s ready. Say it as if I’d only just thought of it.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    carrying: {
      say: [['', 'Orla will be cold, you know. She won’t say so.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    back: {
      say: [['', 'Did Orla say anything about coming in?']],
      opts: [
        ['She says you’ll have cleaned the floor.', 'floor'],
        ['No.', 'no'],
      ],
    },
    floor: {
      tell: [['', 'He looks at it.']],
      say: [['', 'She always did notice a floor.']],
      opts: [
        ['What’s the book?', 'book'],
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
    no: {
      say: [['', 'No. Well, I’ll air her bed again.']],
      opts: [
        ['What’s the book?', 'book'],
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
    warm: {
      tell: [['', 'He looks at the book. He does not open it.']],
      say: [['', 'I don’t know what you write in the book for that. And there’s nobody at home to ask.']],
      opts: [
        ['What’s the book?', 'book'],
        ['Farewell.', null],
      ],
    },
    more: {
      say: [['', 'Orla’s sent for more blankets. You don’t send for blankets if you’re coming home.']],
      opts: [
        ['I’ll take her one.', 'take'],
        ['What’s the book?', 'book'],
        ['Farewell.', null],
      ],
    },
    take: {
      say: [['', 'Take the thick one. It’s off her bed.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    one: {
      tell: [['', 'There is a blue coat on one of the pegs.']],
      say: [['', 'One of them’s been home! It was Orla. She only came to shout at me. But she hung her coat up first.']],
      opts: [
        ['Where is she now?', 'where'],
        ['What’s the book?', 'book'],
        ['Farewell.', null],
      ],
    },
    where: {
      say: [['', 'At her daughter’s. She went off without the coat. So I’ve put her down as home.']],
      opts: [
        ['Farewell.', null],
      ],
    },
    after: {
      say: [['', 'They’re all still out. Mind the floor.']],
      opts: [
        ['What’s the book?', 'book'],
        ['Is there anything you need?', 'need', 'you have not taken his things to Orla, and she is still out there'],
        ['I touched a stone. It woke.', 'warm', 'a stone has woken for you'],
        ['Farewell.', null],
      ],
    },
  },
};
