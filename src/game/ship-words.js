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
    offer: { tell: [['', 'He has a chart open on the desk, and a cup on each corner of it.']], say: [['', 'Six gates, by the old count. You have stood in two. I have been up all night trying to make the other four be on this island.']], opts: [['Where are they?', 'where'], ['Then I’ll need a ship.', 'ship']] },
    where: { say: [['', 'Two on the Mark, where they would hang us for asking. Two on Aurenne, where they would give us dinner and not mention it. Nobody who takes passengers goes to either.']], opts: [['Then I’ll need a ship.', 'ship']] },
    ship: { say: [['', 'The Crown owns one it has forgotten. She went out in my teacher’s time to draw those same gates, and came home with eleven aboard of forty. She has been at Portclare since. I doubt anyone has counted her lately.']], opts: [['What’s wrong with her?', 'wrong'], ['I’ll take her.', 'take']] },
    wrong: { say: [['', 'I have only the paper. The paper says “afloat”. It has said so every year in the same hand, so I would not lean on it.']], opts: [['I’ll take her.', 'take'], ['Not yet.', null]] },
    take: { say: [['', 'Renaud is harbour master. Show him the commission. If he asks what the Crown will pay toward her, tell him what it paid last year.']], opts: [['What did it pay last year?', 'paid'], ['I’ll go.', null]] },
    paid: { say: [['', 'Nothing. He’ll laugh. It will get you in the door.']], opts: [['I’ll go.', null]] },
    still: { say: [['', 'She is still on the books, if that helps. So am I.']], opts: [['What do I need to know?', 'take'], ['I’m on my way.', null]] },
    after: { say: [['', 'Renaud writes that his board is empty. He used a whole sheet to say it. I believe he is pleased.']], opts: [['(You leave.)', null]] },
  },
};
export const RENAUD = {
  starts: [
    ['You come without the commission', 'early'],
    ['You come with it', 'first'],
    ['You have the tag', 'where'],
    ['The ship is in the water', 'empty'],
  ],
  nodes: {
    early: { say: [['', 'If it’s a berth you want, take any. Take six.']], opts: [['(You leave.)', null]] },
    first: { tell: [['', 'He wakes in his chair, and puts on his hat before he looks at you.']], say: [['', 'Harbour’s open.']], opts: [['(You show him the commission.)', 'paper']] },
    paper: { tell: [['', 'He reads it all. Then he turns round and looks at the board. Forty hooks, one tag.']], say: [['', 'You want the tag. Nobody’s wanted the tag.']], opts: [['What is she called?', 'name'], ['Thurstan says the Crown will pay what it paid last year.', 'pay']] },
    name: { tell: [['', 'He turns the tag over to see.']], say: [['', 'The Patience. Some clerk’s idea. It was meant kindly.']], opts: [['Where is she?', 'where'], ['Thurstan says the Crown will pay what it paid last year.', 'pay']] },
    pay: { tell: [['', 'He laughs. It goes on for some time.']], say: [['', 'That’s Thurstan all right. Here. Have the tag.']], opts: [['Where is she?', 'where']] },
    where: { say: [['', 'Out on the strand, past the south arm, propped up like somebody’s uncle. Ask Gervase. He was her carpenter. He’s on my bench. He’s been on my bench twenty-six years.']], opts: [['(You leave.)', null]] },
    empty: { say: [['', 'You’ve left me an empty board. I’ll have to look at the wall.']], opts: [['She has nobody to sail her.', 'crew', 'You have bunks empty'], ['(You leave.)', null]] },
    /* who to ask, for one who asks again (Session 4055; drafts) */
    crew: { say: [['', 'A ship wants a carpenter, a lookout and a cook. Which haven’t you got?']], opts: [['Who is the carpenter?', 'carpenter', 'He is not aboard'], ['Who is the lookout?', 'lookout', 'She is not aboard'], ['Who is the cook?', 'cook', 'The cook is not aboard'], ['(You leave.)', null]] },
    carpenter: { say: [['', 'Gervase. He mended her. He’s on my bench again.']], opts: [['Who is the lookout?', 'lookout', 'She is not aboard'], ['Who is the cook?', 'cook', 'The cook is not aboard'], ['(You leave.)', null]] },
    lookout: { say: [['', 'There’s a guard from Ashenmoor on the quay. She’s looked at the sea for days, and nobody pays her to.']], opts: [['Who is the carpenter?', 'carpenter', 'He is not aboard'], ['Who is the cook?', 'cook', 'The cook is not aboard'], ['(You leave.)', null]] },
    cook: { say: [['', 'End of the harbour arm. A man with three pots. You’ll smell him before you see him.']], opts: [['Who is the carpenter?', 'carpenter', 'He is not aboard'], ['Who is the lookout?', 'lookout', 'She is not aboard'], ['(You leave.)', null]] },
  },
};
/* the evening she goes in, when the cheering is done: what Renaud calls to you across the sand, a line at a time (Session 4055; drafts) */
export const BUNKS_EMPTY = {
  all: 'She’s got four bunks and nobody in them. Get a crew before you take her far.', gervase: 'You want a carpenter. Ask Gervase. He’ll be on my bench by morning.',
  sera: 'You want a lookout. There’s a guard from Ashenmoor on the quay who never sleeps.', idir: 'And you want a cook. End of the harbour arm. Follow the smell.',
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
    first: { tell: [['', 'He looks at the tag in your hand, and not at you.']], say: [['', 'You’re not from the Crown. They’d have sent two.']], opts: [['I mean to sail her.', 'sail'], ['What does she need?', 'need']] },
    sail: { say: [['', 'Where?']], opts: [['To the gates she was sent to draw.', 'went'], ['As far as she’ll go.', 'need']] },
    went: { say: [['', 'We drew two of them. You can draw a gate very well from the deck. So of course somebody rowed in.']], opts: [['What does she need?', 'need']] },
    need: { say: [['', 'A mast, a suit of sails and a rudder. And planks, but I’ve planks. I’ve had twenty-six years to season them.']], opts: [['Where would I get a mast?', 'm'], ['And sails?', 's'], ['What became of the rudder?', 'r'], ['I’ll see what I can find.', null]] },
    m: { say: [['', 'There’s a wreck on the sands north of here with three good ones standing in her. Take whichever the crab isn’t using.']], opts: [['And sails?', 's'], ['What became of the rudder?', 'r'], ['I’ll see what I can find.', null]] },
    s: { say: [['', 'Thibault has them. He’s the garrison. All of it. He’s got my mainsail over the top of his tower to keep the rain off, and I’ve never had the legs to go up and say so.']], opts: [['Where would I get a mast?', 'm'], ['What became of the rudder?', 'r'], ['I’ll see what I can find.', null]] },
    r: { tell: [['', 'He looks at the water for a while.']], say: [['', 'I took it off her. The Crown wrote twice to send her out again. You can’t send out a ship that won’t steer.']], opts: [['Where is it?', 'rr']] },
    rr: { say: [['', 'Under the old warehouse, where the boats went in. There’s a shelf, too high to reach. At seven, morning or evening, the tide will lift you to it. I had a ladder.']], opts: [['Where would I get a mast?', 'm'], ['And sails?', 's'], ['I’ll see what I can find.', null]] },
    left: { say: [['', 'I’ve cut the planks. They’ll keep. They’ve had the practice.']], opts: [['Tell me again what she needs.', 'need'], ['(You leave.)', null]] },
    rudder: { tell: [['', 'He is talking to the rudder.']], say: [['', 'There you are, you ugly thing.']], opts: [['Will it still steer?', 'rudder2'], ['(You leave.)', null]] },
    rudder2: { say: [['', 'It never did anything else. That was the trouble.']], opts: [['(You leave.)', null]] },
    mast: { say: [['', 'That’s better than the one she lost. Did the crab mind?']], opts: [['It minded.', 'mast2'], ['It won’t mind again.', 'mast3']] },
    mast2: { say: [['', 'They do.']], opts: [['(You leave.)', null]] },
    mast3: { say: [['', 'Pity. It kept the boys off.']], opts: [['(You leave.)', null]] },
    sails: { tell: [['', 'He turns the edge over, and turns it over again.']], say: [['', 'He’s sewn a gutter in it. Look at that. That’s good work.']], opts: [['Can you take it out?', 'sails2'], ['(You leave.)', null]] },
    sails2: { say: [['', 'I could. I’d leave it. She’ll be the only ship on the coast that drains.']], opts: [['(You leave.)', null]] },
    brush: { tell: [['', 'He is under her stern with a pot of white paint, and nothing painted yet.']], say: [['', 'Her name went with the old boards. I can put it back as it was, or you can tell me another.']], opts: [['Put it back. The Patience.', 'named'], ['I have another.', 'named'], ['What do you think?', 'think']] },
    think: { say: [['', 'I think it’s one letter at a time either way. I’m seventy-four. Short is kind.']], opts: [['Put it back. The Patience.', 'named'], ['I have another.', 'named']] },
    named: { tell: [['', 'He paints it. It takes a while, and nobody hurries him.']], say: [['', 'That’s straight. Don’t tell me if it isn’t. There’s one post left holding her, and it’s yours to knock out.']], opts: [['With this?', 'hammer', 'only if you carry Bram’s hammer'], ['(You go to the post.)', null]] },
    hammer: { tell: [['', 'He takes the hammer, feels the weight of it, and hands it back.']], say: [['', 'That’s a smith’s. Whose?']], opts: [['He was called Bram.', 'bram']] },
    bram: { say: [['', 'Then he can launch her.']], opts: [['(You go to the post.)', null]] },
    launched: { say: [['', 'She’s dry. I’ve been round twice. I’ve nothing to do tomorrow.']], opts: [['Come with me.', 'come'], ['Thank you.', 'thanks']] },
    come: { say: [['', 'No. I’ve been.']], opts: [['Thank you.', 'thanks'], ['(You leave.)', null]] },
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
    first: { tell: [['', 'He is sitting in the dry under a sail, with a stool, a stove and a cat.']], say: [['', 'Halt. Sorry. I don’t get many. Did you come up the outside?']], opts: [['The stair’s out.', 'stair'], ['That’s a ship’s sail over your head.', 'sail', 'only once Gervase has told you']] },
    stair: { say: [['', 'It is. I’ve written about that.']], opts: [['That’s a ship’s sail over your head.', 'sail', 'only once Gervase has told you'], ['(You leave.)', null]] },
    sail: { tell: [['', 'He looks up at it.']], say: [['', 'It’s a roof.']], opts: [['Gervase needs it for his ship. She’s going out again.', 'give'], ['It’s a very good roof.', 'roof']] },
    roof: { say: [['', 'It is. I put the gutter in.']], opts: [['Gervase needs it for his ship. She’s going out again.', 'give'], ['(You leave.)', null]] },
    give: { tell: [['', 'He is already untying the corner.']], say: [['', 'The Patience? Out? You might tell him I kept it dry.']], opts: [['What will you do when it rains?', 'hat'], ['(You leave.)', null]] },
    hat: { say: [['', 'I’ve a hat. It’s the Crown’s, so it leaks.']], opts: [['(You leave.)', null]] },
    after: { say: [['Before she sails', 'I can see her from here. She looks better from here.'], ['After', 'I’ve written her in the book. “Ships, one.”']], opts: [['(You leave.)', null]] },
  },
};
