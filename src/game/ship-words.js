// What the four say who have to do with your ship (docs/story/the-ship.md, passed by Michael on 28 Dec 2026, #3467; Session 3931). WORDS ONLY: copied by a script from
// the drafts on his Dialog tab (docs/story/talk/draft-ship-*.json) and never typed again; the `jumps` suite holds the two against each other. Reword a line here only when
// he has. What each condition means, and what each line does, is game/one-tag.js's.
//   starts   [when, node]: the last whose condition holds is where a talk opens
//   nodes    tell: what is seen, in italics; say: the line; each [when, text], and the last that holds is used. opts: [answer, node or null, when]
export const THURSTAN = {
  starts: [
    ['You have been to the bottom of the lake', 'offer'],
    ['You have heard, and not been to Portclare', 'still'],
    ['The ship is in the water', 'after'],
  ],
  nodes: {
    offer: { tell: [['', 'He has a chart open on the desk, and a cup on each corner of it.']], say: [['', 'Six gates, by the old count. You have stood in two. I have been up all night looking for the other four on this island. They are not here.']], opts: [['Where are they?', 'where'], ['Then I’ll need a ship.', 'ship']] },
    where: { say: [['', 'Two on the Mark, where they would hang us for asking. Two on Aurenne, where they would give us dinner and not mention it. Nobody who takes passengers goes to either.']], opts: [['Then I’ll need a ship.', 'ship']] },
    ship: { say: [['', 'The Crown owns a ship that it has forgotten. She went out in my teacher’s time to draw those same gates. Forty people sailed in her, and eleven came home. She has been at Portclare ever since. I doubt anyone has looked at her lately.']], opts: [['What’s wrong with her?', 'wrong'], ['I’ll take her.', 'take']] },
    wrong: { say: [['', 'I have only a report. It says “afloat”. The same clerk has written the same word every year, so I would not trust it.']], opts: [['I’ll take her.', 'take'], ['Not yet.', null]] },
    take: { say: [['', 'Renaud is the harbour master there. Show him the commission. If he asks what the Crown will pay to mend her, tell him it will pay what it paid last year.']], opts: [['What did it pay last year?', 'paid'], ['I’ll go.', null]] },
    paid: { say: [['', 'Nothing. He’ll laugh. It will get you in the door.']], opts: [['I’ll go.', null]] },
    still: { say: [['', 'The ship is still on the Crown’s books, if that helps. So am I.']], opts: [['What do I need to know?', 'take'], ['I’m on my way.', null]] },
    after: { say: [['', 'Renaud writes that the ship has gone, and his board is empty. He used a whole page to say it. I believe he is pleased.']], opts: [['(You leave.)', null]] },
  },
};
export const RENAUD = {
  starts: [
    ['You come without the commission', 'early'],
    ['You come with it', 'first'],
    ['You have the tag', 'where'],
    ['It is the evening of the launch', 'sand'],
    ['He has told you about the last post', 'again'],
    ['The ship is in the water', 'empty'],
    ['It is still the evening of the launch', 'more'],
    ['He has not told you where he tied your ship up', 'tied'],
  ],
  nodes: {
    early: { say: [['', 'If you want somewhere to tie up a boat, take any place you like. Take six. They’re all empty.']], opts: [['(You leave.)', null]] },
    first: { tell: [['', 'He wakes in his chair, and puts on his hat before he looks at you.']], say: [['', 'Harbour’s open.']], opts: [['(You show him the commission.)', 'paper']] },
    paper: { tell: [['', 'He reads it all. Then he turns round and looks at the board. Forty hooks, one tag.']], say: [['', 'You want the ship. That’s her tag up there. Nobody’s ever asked me for it.']], opts: [['What is she called?', 'name'], ['Thurstan says the Crown will pay what it paid last year.', 'pay']] },
    name: { tell: [['', 'He turns the tag over to see.']], say: [['', 'The Patience. Some clerk’s idea. It was meant kindly.']], opts: [['Where is she?', 'where'], ['Thurstan says the Crown will pay what it paid last year.', 'pay']] },
    pay: { tell: [['', 'He laughs. It goes on for some time.']], say: [['', 'That’s Thurstan all right. Here. Have the tag.']], opts: [['Where is she?', 'where']] },
    where: { say: [['', 'Out on the beach, past the south arm of the harbour, propped up like somebody’s old uncle. Ask Gervase. He was her carpenter. He’s sitting on my bench. He’s been sitting on my bench for twenty-six years.']], opts: [['(You leave.)', null]] },
    empty: { say: [['', 'You’ve taken the only tag I had. Now I’ve got nothing to look at but the wall.']], opts: [['She has nobody to sail her.', 'crew', 'You have bunks empty'], ['(You leave.)', null]] },
    /* the evening she goes in, on the sand (Session 4131; every line a draft, and the first half of `sand`, `tied` and most of `bunks` were called across the sand in 4055 and 4124): before the
       post goes, why the town is there and what is yours to do; once she is tied up, where, and whom to ask first; and what one may ask him, each with a way back to the list and out */
    sand: { say: [['', 'Everybody comes down to see a ship launched. We haven’t had one in years. They’re all waiting for you to knock out the last post under your ship. Hit it hard, and then stand back.']], opts: [['Remind me who you are.', 'me'], ['Why does it matter so much to them?', 'crowd'], ['Who is the man with the pot?', 'pot'], ['(You go to the post.)', null]] },
    again: { say: [['', 'The last post is still under your ship, and it can wait a minute. What do you want to know?']], opts: [['Remind me who you are.', 'me'], ['Why has everybody come?', 'crowd'], ['Who is the man with the pot?', 'pot'], ['(You go to the post.)', null]] },
    me: { say: [['', 'Renaud. I’m the harbour master. You got the ship’s tag from me, in my office by the quay.']], opts: [['I have another question.', 'again', 'The post still stands'], ['I have another question.', 'more', 'The post is down'], ['(You leave.)', null]] },
    crowd: { say: [['', 'This harbour has room for forty ships, and it has been empty for years. Tonight everybody in the town gets to see a ship go into the water.']], opts: [['I have another question.', 'again'], ['(You go to the post.)', null]] },
    pot: { say: [['', 'That’s the cook. He keeps his fire at the end of the harbour arm. Tonight he brought a pot down here, to fill everybody’s cup.']], opts: [['I have another question.', 'again'], ['(You go to the post.)', null]] },
    tied: { say: [['', 'I’ve tied your ship up by the cook’s fire, at the end of the harbour arm.'], ['Sera is on the quay', 'I’ve tied your ship up by the cook’s fire, where Sera of Ashenmoor stands guard every night.']], opts: [['What do I need now?', 'bunks'], ['(You leave.)', null]] },
    bunks: { say: [['', 'You’ll want a crew. Ask Gervase first. He mended your ship, and he’s sitting on the bench outside.'], ['It is still the evening of the launch', 'You’ll want a crew. Ask Gervase first. He mended your ship, and he’s standing right there.'], ['Gervase is aboard', 'You’ll want a crew. You have Gervase already, so that’s a start.']], opts: [['Who is Sera?', 'sera', 'Sera is on the quay'], ['Who is the cook?', 'fire'], ['Remind me who you are.', 'me'], ['(You leave.)', null]] },
    more: { say: [['', 'What else do you want to know?']], opts: [['Who is Sera?', 'sera', 'Sera is on the quay'], ['Who is the cook?', 'fire'], ['Remind me who you are.', 'me'], ['(You leave.)', null]] },
    sera: { say: [['', 'She was a guard in Ashenmoor, until it burned. Now she stands on the quay every night and watches for boats. Nobody pays her to.']], opts: [['I have another question.', 'more'], ['(You leave.)', null]] },
    fire: { say: [['', 'He cooks at the end of the harbour arm, next to your ship. He has three pots there. You’ll smell him before you see him.']], opts: [['I have another question.', 'more'], ['(You leave.)', null]] },
    /* who to ask, for one who asks again (Session 4055; drafts) */
    crew: { say: [['', 'A ship wants a carpenter, a lookout and a cook. Which haven’t you got?']], opts: [['Who is the carpenter?', 'carpenter', 'He is not aboard'], ['Who is the lookout?', 'lookout', 'She is not aboard'], ['Who is the cook?', 'cook', 'The cook is not aboard'], ['(You leave.)', null]] },
    carpenter: { say: [['', 'Gervase. He mended her. He’s on my bench again.']], opts: [['Who is the lookout?', 'lookout', 'She is not aboard'], ['Who is the cook?', 'cook', 'The cook is not aboard'], ['(You leave.)', null]] },
    lookout: { say: [['', 'There’s a guard from Ashenmoor on the quay. She’s looked at the sea for days, and nobody pays her to.']], opts: [['Who is the carpenter?', 'carpenter', 'He is not aboard'], ['Who is the cook?', 'cook', 'The cook is not aboard'], ['(You leave.)', null]] },
    cook: { say: [['', 'End of the harbour arm. A man with three pots. You’ll smell him before you see him.']], opts: [['Who is the carpenter?', 'carpenter', 'He is not aboard'], ['Who is the lookout?', 'lookout', 'She is not aboard'], ['(You leave.)', null]] },
  },
};
export const GERVASE = {
  starts: [
    ['You look at her before you have the tag', 'early'],
    ['You have the tag', 'first'],
    ['You come back with nothing', 'left'],
    ['The rudder has come', 'rudder'],
    ['The mast has come', 'mast'],
    ['The sails have come', 'sails'],
    ['All three are in', 'brush'],
    ['She is in the water', 'launched'],
    ['Any time you come back', 'after'],
  ],
  nodes: {
    early: { say: [['', 'She’s Crown property. Look all you like. Don’t stand under the middle.']], opts: [['(You leave.)', null]] },
    first: { tell: [['', 'He looks at the tag in your hand, and not at you.']], say: [['', 'You’re not from the Crown. They always send two people.']], opts: [['I mean to sail her.', 'sail'], ['What does she need?', 'need']] },
    sail: { say: [['', 'Where?']], opts: [['To the gates she was sent to draw.', 'went'], ['As far as she’ll go.', 'need']] },
    went: { say: [['', 'We got there. We drew two of them from the deck, and nobody was hurt. Then somebody wanted a closer look.']], opts: [['What does she need?', 'need']] },
    need: { say: [['', 'A mast, a set of sails and a rudder. And planks, but I have the planks. They’ve had twenty-six years to dry.']], opts: [['Where would I get a mast?', 'm'], ['And sails?', 's'], ['What became of the rudder?', 'r'], ['I’ll see what I can find.', null]] },
    m: { say: [['', 'There’s a wreck on the sands north of here, with three good masts still standing. A giant crab lives in it. Take whichever mast the crab isn’t using.']], opts: [['And sails?', 's'], ['What became of the rudder?', 'r'], ['I’ll see what I can find.', null]] },
    s: { say: [['', 'Thibault has them. He’s the soldier who guards the town. There’s only one. He’s put my mainsail over the top of his tower to keep the rain off, and my legs are too old to go up and ask for it.']], opts: [['Where would I get a mast?', 'm'], ['What became of the rudder?', 'r'], ['I’ll see what I can find.', null]] },
    r: { tell: [['', 'He looks at the water for a while.']], say: [['', 'I took it off her. The Crown wrote twice to send her out again. You can’t send out a ship that won’t steer.']], opts: [['Where is it?', 'rr']] },
    rr: { say: [['', 'It’s under the old warehouse, where the boats used to go in, on a shelf too high to reach. Swim in at seven, morning or evening, and the tide will lift you up to it. I had a ladder.']], opts: [['Where would I get a mast?', 'm'], ['And sails?', 's'], ['I’ll see what I can find.', null]] },
    left: { say: [['', 'I’ve cut the planks. They can wait for the rest. They’re used to waiting.']], opts: [['Tell me again what she needs.', 'need'], ['(You leave.)', null]] },
    rudder: { tell: [['', 'He is talking to the rudder.']], say: [['', 'There you are, you ugly thing.']], opts: [['Will it still steer?', 'rudder2'], ['(You leave.)', null]] },
    rudder2: { say: [['', 'It always did. That was the trouble with it.']], opts: [['(You leave.)', null]] },
    mast: { say: [['', 'That’s better than the one she lost. Did the crab mind?']], opts: [['It minded.', 'mast2'], ['It won’t mind again.', 'mast3']] },
    mast2: { say: [['', 'They do.']], opts: [['(You leave.)', null]] },
    mast3: { say: [['', 'Pity. It kept the boys from climbing about on that wreck.']], opts: [['(You leave.)', null]] },
    sails: { tell: [['', 'He turns the edge over, and turns it over again.']], say: [['', 'Thibault’s sewn a gutter in my sail, for the rain. Look at that. That’s good work.']], opts: [['Can you take it out?', 'sails2'], ['(You leave.)', null]] },
    sails2: { say: [['', 'I could. I’d rather leave it in. She’ll be the only ship on the coast with a gutter.']], opts: [['(You leave.)', null]] },
    brush: { tell: [['', 'He is under her stern with a pot of white paint, and nothing painted yet.']], say: [['', 'Her name was on the old boards, and they’ve rotted. I can paint the same name again, or you can tell me a new one.']], opts: [['Put it back. The Patience.', 'named'], ['I have another.', 'named'], ['What do you think?', 'think']] },
    think: { say: [['', 'I’m seventy-four, and I have to paint it one letter at a time. A short name would be kind.']], opts: [['Put it back. The Patience.', 'named'], ['I have another.', 'named']] },
    named: { tell: [['', 'He paints it. It takes a while, and nobody hurries him.']], say: [['', 'That’s straight. Don’t tell me if it isn’t. There’s one post left holding her up. Knock it out, and she’ll slide into the water. That’s your job.']], opts: [['With this?', 'hammer', 'only if you carry Bram’s hammer'], ['(You go to the post.)', null]] },
    hammer: { tell: [['', 'He takes the hammer, feels the weight of it, and hands it back.']], say: [['', 'That’s a smith’s hammer. Whose is it?']], opts: [['He was called Bram.', 'bram']] },
    bram: { say: [['', 'Then he can launch her.']], opts: [['(You go to the post.)', null]] },
    launched: { say: [['', 'She isn’t leaking. I’ve checked twice. So I’ve nothing to do tomorrow.']], opts: [['Come with me.', 'come'], ['Thank you.', 'thanks']] },
    come: { say: [['', 'No. I’ve been to sea already.']], opts: [['Thank you.', 'thanks'], ['(You leave.)', null]] },
    thanks: { say: [['', 'Bring her back. That’s all the thanks there is in it.']], opts: [['(You leave.)', null]] },
    after: { say: [['', 'How’s she steering? She always pulled a bit to the left. I never wrote it down.']], opts: [['(You leave.)', null]] },
  },
};
export const THIBAULT = {
  starts: [
    ['You climb up to him', 'first'],
    ['You left without the sail', 'sail'],
    ['You have the sail', 'after'],
  ],
  nodes: {
    first: { tell: [['', 'He is sitting in the dry under a sail, with a stool, a stove and a cat.']], say: [['', 'Halt. Sorry. I don’t get many visitors. Did you climb up the outside?']], opts: [['The stairs are broken.', 'stair'], ['That’s a ship’s sail over your head.', 'sail', 'only once Gervase has told you']] },
    stair: { say: [['', 'They are. I’ve written to the Crown about that.']], opts: [['That’s a ship’s sail over your head.', 'sail', 'only once Gervase has told you'], ['(You leave.)', null]] },
    sail: { tell: [['', 'He looks up at it.']], say: [['', 'It’s a roof.']], opts: [['Gervase needs it for his ship. She’s going out again.', 'give'], ['It’s a very good roof.', 'roof']] },
    roof: { say: [['', 'It is. I put the gutter in.']], opts: [['Gervase needs it for his ship. She’s going out again.', 'give'], ['(You leave.)', null]] },
    give: { tell: [['', 'He is already untying the corner.']], say: [['', 'The Patience? Going out to sea? You might tell him I kept his sail dry.']], opts: [['What will you do when it rains?', 'hat'], ['(You leave.)', null]] },
    hat: { say: [['', 'I’ve a hat. It’s the Crown’s, so it leaks.']], opts: [['(You leave.)', null]] },
    after: { say: [['Before she sails', 'I can see her from here. She looks better from here.'], ['After', 'I’ve written her in the book. “Ships, one.”']], opts: [['(You leave.)', null]] },
  },
};
