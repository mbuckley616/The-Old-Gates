// What is said on the night the raiders come for your ship, and by the two who want her last bunk (docs/story/the-crew.md, parts 4 to 6). WORDS ONLY, and every one of them a DRAFT, his
// to change; the devlog entry lists them. The measure is Michael's of 28 Dec 2026: somebody tired, reading a line once, knows what is meant.
//   the shape is game/crew-words.js's; what each condition means and each line does is game/crew-raid.js's
const BYE = ['(You leave.)', null];

export const CRIES = {
  warn: ['Sera', 'A black boat has gone past the harbour twice since noon, and it isn’t fishing. Sleep aboard tonight.'],
  boat: ['Sera', 'Captain! That black boat! They’re coming alongside!'],
  rail: ['Mildred', 'Up and over, lads! Mind the paint, she’s ours now!'],
  wilf: ['A man tied to their mast', 'Hello! I’m not with them!'],
  hurt: ['Sera', 'I’m all right! Keep going!'],
  lost: 'The harbour guard drove the raiders off. They will be back tomorrow night.',
};

export const MILDRED = {
  starts: [
    ['She is beaten', 'beaten'],
    ['She has sent you to her boat', 'sent'],
    ['She is waiting to hear', 'wait'],
    ['You have all had supper', 'ask'],
    ['She is one of the crew', 'day'],
    ['At a quay', 'quay'],
    ['At table', 'table'],
  ],
  nodes: {
    beaten: { tell: [['', 'She is on one knee, out of breath, and grinning.']], say: [['', 'Well! I came for a ship and I found a captain. That’s the best fight I’ve had in years. Mildred. I’d shake your hand, but you’d think it was a trick.']], opts: [['Why my ship?', 'why'], ['Send your crew home.', 'home']] },
    why: { say: [['', 'Because she could get me home. I’m from the Mark, across the sea. I’ve had two years on this island with a rowing boat that has no roof.']], opts: [['You could have asked.', 'asked'], ['Send your crew home.', 'home']] },
    asked: { say: [['', 'Could I? Huh. Nobody’s ever said yes to me, so I stopped asking.']], opts: [['Send your crew home.', 'home']] },
    home: { say: [['', 'They’re done. Look at them. The harbour guard can have them, and my boat too. But go and untie the man at my mast first, will you?']], opts: [['Who is he?', 'who'], ['(You go and look.)', null]] },
    who: { say: [['', 'Wilf. He’s a trader. I robbed him on Tuesday, and he hasn’t stopped talking since.']], opts: [['(You go and look.)', null]] },
    sent: { say: [['', 'He’s tied to my mast. You can’t miss him. You’ll hear him first.']], opts: [BYE] },
    wait: { tell: [['', 'Her feet are bare. Sera is wearing two pairs of boots.']], say: [['', 'Your guard took my boots so I wouldn’t run off. I like her. I hear there’s an empty bunk.']], opts: [['You tried to steal my ship.', 'steal'], ['What can you do?', 'can'], ['Say sorry to Wilf.', 'sorry'], BYE] },
    ask: { say: [['', 'That was good soup. Have you decided about the bunk?']], opts: [['The bunk is yours.', 'sure', 'She lies at Portclare'], ['I’ll decide at Portclare.', null, 'She is somewhere else'], ['What can you do?', 'can'], ['Say sorry to Wilf.', 'sorry'], BYE] },
    steal: { say: [['', 'I did, and I nearly had her. Take it as a compliment. I’ve seen a hundred ships and I only ever tried to steal one.']], opts: [['What can you do?', 'can'], BYE] },
    can: { say: [['', 'I can handle sails in any weather. The raiders out there all know me, so they’ll shout hello before they attack you, and you’ll have time to get ready. And I sing. You don’t get to choose about the singing.']], opts: [BYE] },
    sorry: { tell: [['', 'She thinks about it, honestly, as if it had never come up.']], say: [['', 'You’re right. I took everything he had. I’ll tell him. I wouldn’t have thought of it by myself, and you should know that before you choose.']], opts: [BYE] },
    sure: { say: [['', 'Me? And what about him?']], opts: [['Wilf goes ashore. My mind is made up.', 'yours'], ['Let me think again.', null]] },
    yours: { say: [['', 'Ha! You won’t be sorry! Well, you will, about the third verse. Tell Wilf I owe him a cart.']], opts: [BYE] },
    day: { say: [['', 'I’ve written a song about you. It’s nine verses long, and you’re in two of them.'], ['The second time', 'If raiders come, let me do the shouting. They’ll still attack us. But they’ll say hello first, because it’s me.'], ['After that', 'Good wind today. Don’t waste it on talking to me.']], opts: [['Sing me one.', 'song'], ['Who are the other seven about?', 'seven', 'The first time only'], BYE] },
    seven: { say: [['', 'Me. I’m in all nine.']], opts: [BYE] },
    song: { tell: [['', 'She sings it very loudly, leaning back on the rope.']], say: [['', '“Oh, I went to steal a ship one night, with all my merry crew. The captain hit me on the head, and now I live here too!”']], opts: [['It’s very good.', 'good'], ['Is there more?', 'more'], BYE] },
    good: { say: [['', 'It’s all true, as well. That’s rare in a song.']], opts: [BYE] },
    more: { say: [['', 'There’s always more. Ask the cook. He’s begged me to stop twice.']], opts: [BYE] },
    quay: { say: [['', 'Harbours make me itch. The guard here looks at me as if I’d stolen something. I haven’t, this week.']], opts: [BYE] },
    table: { say: [['', 'Sit, sit! I’m on my third bowl, and the cook’s started to like me.']], opts: [BYE] },
  },
};

export const WILF = {
  starts: [
    ['He is tied up', 'tied'],
    ['He is waiting to hear', 'wait'],
    ['You have all had supper', 'ask'],
    ['He is one of the crew', 'day'],
    ['At a quay', 'quay'],
    ['At table', 'table'],
    ['He has his stall', 'stall'],
  ],
  nodes: {
    tied: { tell: [['', 'He is tied to the mast by the middle, and trying to look as if he had meant to be.']], say: [['', 'Good evening. Is this a rescue, or am I being robbed again? If it’s a robbery, I’m sorry, there’s nothing left.']], opts: [['It’s a rescue.', 'free'], ['Who are you?', 'name']] },
    name: { say: [['', 'Wilf. I sell candles and pots. I did, until Tuesday. She took my cart, my stock and my hat.']], opts: [['Hold still. I’ll untie you.', 'free']] },
    free: { say: [['', 'Thank you. Oh, that’s better. Would you mind if I came with you? I don’t like her boat, and I’ve nowhere else to be.']], opts: [['Come aboard.', null]] },
    wait: { say: [['', 'I’ve been told there’s soup at seven. Nobody has given me soup in a long time. Is it all right if I stay for that?']], opts: [['What did you lose?', 'lose'], ['What can you do?', 'can'], ['What do you want, now?', 'want'], BYE] },
    ask: { say: [['', 'I didn’t know a table could be that loud. I liked it. I’m not going to ask about the bunk. I’m only standing near it.']], opts: [['The bunk is yours.', 'sure', 'She lies at Portclare'], ['I’ll decide at Portclare.', null, 'She is somewhere else'], ['What can you do?', 'can'], ['What do you want, now?', 'want'], BYE] },
    lose: { say: [['', 'A cart, a mule, and eleven years of work. The mule will be fine. She found a better owner within the hour.']], opts: [['What do you want, now?', 'want'], BYE] },
    can: { say: [['', 'I can mend rope and handle sails, though I’m frightened of heights. And I know every trader out there. If one comes by at supper time, they’ll come aboard, and traders always have news.']], opts: [BYE] },
    want: { say: [['', 'To go home to the Mark without being ashamed of coming back with nothing. And I’d like Mildred to say sorry. I don’t think she knows how.']], opts: [BYE] },
    sure: { say: [['', 'Mine? Really? What happens to her?']], opts: [['Mildred goes ashore. My mind is made up.', 'yours'], ['Let me think again.', null]] },
    yours: { tell: [['', 'He opens his mouth twice before anything comes out.']], say: [['', 'I’ll climb your mast for you. I’ll do it with my eyes shut, but I’ll do it. Thank you.']], opts: [BYE] },
    day: { say: [['', 'I went up the mast this morning. I’m told the view is lovely.'], ['The second time', 'Mildred said sorry, you know. She came all the way back up the quay to say it. Then she took my spoon.'], ['After that', 'I’ve counted the stores and the rope, and I’ve written it all down. It’s the best week I’ve had this year.']], opts: [['Do you miss your cart?', 'cart', 'He has told you of his cart'], BYE] },
    cart: { say: [['', 'I miss the bell on it. You could hear me coming from two streets away. People used to come out.']], opts: [BYE] },
    quay: { say: [['', 'I’ll wait here, if you don’t mind. I owe two people money in this town, and I’d like to pay them before they see me.']], opts: [BYE] },
    table: { say: [['', 'I’ve saved you the end with the good bread.']], opts: [BYE] },
    stall: { say: [['', 'Good morning, Captain. Candles, pots and cloth. What can I get you?'], ['The second time', 'Good morning, Captain. Mildred sends me a song now and then. I haven’t written back.'], ['After that', 'Good morning, Captain. The same as last time?']], opts: [['Show me what you have.', 'shop'], ['I’m sorry about the bunk.', 'bunk'], BYE] },
    shop: { say: [['', 'Of course. Take all the time you like.']], opts: [['(You look over the stall.)', null]] },
    bunk: { say: [['', 'Please don’t be. You had one bunk and there were two of us. It was a lovely supper.']], opts: [['Show me what you have.', 'shop'], BYE] },
  },
};

/* the supper before the choice: six at one table. `ask`: each of the answers may be given, one after another */
export const FOUR = { id: 'six', ask: true, say: [
  ['idir', 'Six at one table! My mother would cry. Eat, eat, before I do.'],
  ['wilf', 'This is wonderful. The last thing I ate was one of my own candles.'],
  ['mildred', 'He told me they were good ones, so I left him one.'],
  ['gervase', 'She came over my rail in boots. There’s a mark on it.'],
  ['sera', 'There are six of us. There are four bunks. One’s empty. Somebody had to say it.'],
  ['mildred', 'We can both count, love.'],
], opts: [
  ['Why should it be you, Mildred?', 'mildred', 'Because I’m good at this, and you’ll laugh every day. I’ve robbed people. I robbed him. I’m not going to tell you I cried about it.'],
  ['Why should it be you, Wilf?', 'wilf', 'I’m not brave, and I talk too much. But I’ve never taken anything that wasn’t mine. That’s all I have to offer. It’s a short list.'],
] };
/* and the suppers after it, with whichever of them has the bunk */
export const AFTER = [
  { id: 'm-song', needs: ['gervase', 'mildred'], say: [['gervase', 'You sang all night.'], ['mildred', 'You’re welcome!'], ['gervase', 'I wasn’t thanking you.']], opts: [['I liked it.', 'mildred', 'You hear that? The captain wants the long version!'], ['No singing after ten.', 'mildred', 'Fair. I’ll start at nine.']] },
  { id: 'm-boots', needs: ['sera', 'mildred'], say: [['mildred', 'When do I get my boots back?'], ['sera', 'When I trust you.'], ['mildred', 'You’re wearing them.'], ['sera', 'They’re good boots.']], opts: [['Give her the boots, Sera.', 'sera', 'One a week.'], ['Keep them.', 'mildred', 'I’ve sailed barefoot for years. I only want them to hang on the wall.']] },
  { id: 'm-first', needs: ['idir', 'mildred'], say: [['idir', 'You eat like somebody is going to take it away.'], ['mildred', 'Somebody usually was.'], ['idir', 'Not here. Slow down. There is more.']], opts: [['There’s always more here.', 'mildred', 'I’ll slow down tomorrow.'], ['Who took it?', 'mildred', 'Five brothers. I was the smallest, if you can believe that.']] },
  { id: 'w-thanks', needs: ['gervase', 'wilf'], say: [['wilf', 'I mended the step.'], ['gervase', 'I saw. It’s crooked.'], ['wilf', 'Oh. I’m sorry.'], ['gervase', 'I left it. It’s a good first step.']], opts: [['It holds my weight.', 'wilf', 'Does it? Good. I’ve been stepping over it.'], ['Teach him, Gervase.', 'gervase', 'I am teaching him. I didn’t shout.']] },
  { id: 'w-watch', needs: ['sera', 'wilf'], say: [['wilf', 'How do you do it? Climb up there and just look down?'], ['sera', 'I don’t look down.'], ['wilf', 'That’s all? That’s the secret?'], ['sera', 'That’s all.']], opts: [['Try it tomorrow.', 'wilf', 'I will. If I scream, it’s only a noise. Ignore it.'], ['I look down.', 'sera', 'Then don’t help him.']] },
  { id: 'w-price', needs: ['idir', 'wilf'], say: [['wilf', 'What did you pay for these limes?'], ['idir', 'Four gold.'], ['wilf', 'Four! For a dozen?'], ['idir', 'For the first one. Then I felt I had to buy the rest.']], opts: [['Take Wilf with you next time.', 'wilf', 'I’d love to. I haven’t argued about fruit in weeks.'], ['They’re good limes.', 'idir', 'For four gold each, they should sing.']] },
];
/* raiders at sea who see Mildred on your deck: a shout, and hers back. They attack all the same */
export const HAILS = [   /* [a raider, to her], [she, to them], [she, to you] (Session 4068) */
  ['Is that Mildred? Hello, Mildred!', 'Hello, boys!', 'Captain, those are raiders, and they’re going to attack us. Get ready!'],
  ['Mildred! You owe me a boat!', 'Come over here and get it, then!', 'Captain, those raiders are coming for our ship. Get your sword!'],
  ['Sorry about this, Mildred! Nothing personal!', 'You always say that, boys!', 'Captain, those raiders will be on our deck in a minute. Get ready!'],
];
/* and again as they haul themselves in: `side` is where they come over */
export const NEAR = ['Here we come, Mildred!', 'I can see that, boys!', (side) => `Captain, the raiders will climb over on the ${side}. I’m with you!`];
/* the one captain whose people call to nobody (world/raidcaptains.js, `quiet`) */
export const UNHAILED = 'Captain, nobody on that black ship will say hello to me. I know their captain. She doesn’t want gold. She kills people.';
/* the crew in a fight on your deck (world/crewfight.js): `won`, once the raiders have given up; `sore`, the same, for one who was knocked down in it */
export const FOUGHT = {
  sera: { won: 'The raiders have given up, Captain. The last time I had to fight for a place, we lost the village. We didn’t lose the ship.', sore: 'I’m all right, Captain. One of the raiders knocked me down. I’ll be sore tomorrow, and so will he.', quay: 'I’ll watch the others, Captain. Go and hear what their captain has to say.', down: 'I’m all right! Keep fighting!' },
  mildred: { won: 'We won! I’ve fought beside raiders and I’ve fought against them. Against them is better. The food is better, too.', sore: 'I’m fine! I’ve been knocked down by better raiders than that one.', down: 'I’m only sitting down for a moment! Hit the raiders for me!' },
  idir: { pot: 'Get off our ship! That was my good pot!' },
  wilf: { hides: 'Captain, there are raiders! I’m going to hide in my bunk! I’ll come out when you’ve beaten them!' },
};
/* Wilf, when it is Mildred who is coming */
export const HIDES = 'That’s Mildred. If she asks, I’m not here.';
/* a trader who has come aboard for Wilf's supper, with news of one place at sea that is not on your chart. `name` is what your journal says */
export const NEWS = {
  light: ['the dark lighthouse', 'There’s a lighthouse out in the middle of the sea with no light in it. Everybody I know would pay to see it lit.'],
  perch: ['the ship on the rock', 'There’s a whole ship sitting on top of a tall rock, on the way to Aurenne. I know how that sounds. Go and look.'],
  town: ['the drowned town', 'There’s a town under the water, north of Portclare. You can see its church tower sticking out. Don’t swim there after dark.'],
  rings: ['the five rings', 'Far to the north there are five stone rings standing in the sea. The gulls fly through them all day.'],
  fog: ['the fog that stays', 'There’s a bank of fog in the west that never moves. I’ve heard a bell in it. I sail round it.'],
  ice: ['the blue ice', 'There’s a mountain of blue ice floating in the far north. You can walk right inside it. I didn’t.'],
};
export const GUESTS = [
  { look: 'guest_a', hi: 'Good evening, all. Wilf said there would be soup, and Wilf doesn’t lie about soup.', bye: 'I will. You’ll see it on your chart, I’ve drawn it in for you.' },
  { look: 'guest_b', hi: 'Is this seat free? I’ve eaten nothing but cheese for nine days. I sell cheese.', bye: 'Gladly. Give me your chart, and I’ll mark the place.' },
];
export const TELL = { wilf: 'This is the friend I told you about. Tell the captain what you saw.', ask: ['Can you show me where?', 'Is that true?'], true: 'I saw it myself. I’ve put it on your chart, so you can call me a liar in person.', note: (n) => `A trader has marked ${n} on your chart.` };
/* a line when it is done */
export const DONE = {
  morning: 'By morning the harbour guard has taken the raiders and their boat. Mildred and Wilf are both still aboard your ship.',
  mildred: 'Mildred has the last bunk on your ship. Wilf has gone ashore, to begin again with a stall on the quay.',
  wilf: 'Wilf has the last bunk on your ship. The harbour guard has come for Mildred, and she went with them whistling.',
};
