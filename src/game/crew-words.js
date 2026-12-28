// What the crew say (Session 3953; docs/story/the-crew.md, chosen by Michael on 28 Dec 2026: “A, one bunk, two people”). WORDS ONLY, and every one of them a DRAFT of that
// session's, his to change: docs/devlog/3953.md lists them. The page decides who they are and what each wants; what each condition means and each line does is game/crew.js's.
//   the shape is game/ship-words.js's: `starts` [when, node], the last that holds; `nodes` tell (seen, in italics), say, opts [answer, node or null, when]
const BYE = ['(You leave.)', null];

/* Gervase, on his bench, once she floats. These stand beside the words of docs/story/the-ship.md that he has already, and change none of them */
export const GERVASE_HOME = {
  home: { tell: 'He is looking at her, and not at you.', say: 'Fifty years I’ve built them. I’ve seen a great many sterns.', opts: [['Sterns?', 'home2'], ['She’s tied up. Come and look.', 'home2'], BYE] },
  home2: { say: 'They go out. That’s the end you see, from a quay. Somebody else gets the bow, coming in. I never have. I was always on the next one by then.', opts: [['Then come out with me, and come in.', 'home3'], ['I’ll bring her back.', 'home2b'], BYE] },
  home2b: { say: 'So said the last one. Eleven came home of forty, and I was in the shed.', opts: [['Then come out with me, and come in.', 'home3'], BYE] },
  home3: { say: 'Round the harbour. There’s four floats out there for the fishing. Round those and home, and no scraping. I’ll hear it before you do.', opts: [['Get aboard.', 'home4'], ['Not today.', null]] },
  home4: { tell: 'He is already walking.', say: 'You’ll tie her up yourself, mind. I’m only there to see it.', opts: [BYE] },
  again: { say: 'The floats are still there. So am I.', opts: [['Get aboard.', 'home4'], BYE] },
  went: { say: 'She’s that way. I’ve not forgotten. I’m getting my hat.', opts: [BYE] },
};

/* Gervase aboard: on his round, at the end of it, and as one of hers */
export const GERVASE = {
  starts: [
    ['Aboard, and not begun', 'before'],
    ['On the round', 'out'],
    ['All four floats, and not tied up', 'last'],
    ['Home, and tied up', 'home'],
    ['He is one of the crew', 'day'],
    ['At a quay', 'quay'],
    ['At table', 'table'],
  ],
  nodes: {
    before: { say: [['', 'Go on. The wheel’s that end.']], opts: [BYE] },
    out: { say: [['', 'Don’t talk to me. Steer.']], opts: [BYE] },
    last: { say: [['', 'Not yet. She’s not home till she’s tied.']], opts: [BYE] },
    home: { tell: [['', 'He has one hand flat on the rail, and is looking at the town.']], say: [['', 'So that’s what it looks like. Every one of them came home and said it was good to be back. Not one of them said it was small.']], opts: [['Was it worth the wait?', 'worth'], ['There’s a bunk, if you want it.', 'bunk']] },
    worth: { say: [['', 'Seventy-four years? Don’t be soft.']], opts: [['There’s a bunk, if you want it.', 'bunk']] },
    bunk: { tell: [['', 'He takes his hand off the rail, and puts it back.']], say: [['', 'It was, though. I’ll have the one by the casks. Casks leak, and I’d want to know first.']], opts: [['It’s yours.', 'yours']] },
    yours: { say: [['', 'Renaud owes me for the planks. He’ll have to write to me at sea. He’ll hate that.']], opts: [BYE] },
    day: { say: [['', 'Hear that?'], ['The second time', 'I’ve found a nail I don’t remember. I remember all of them.'], ['After that', 'She’s dry. I go round twice a day to be told it.']], opts: [['No.', 'hear', 'The first time only'], ['What is it?', 'hear', 'The first time only'], ['Take it out, then.', 'nail', 'The second time only'], ['Are you glad you came?', 'glad', 'After that only'], BYE] },
    hear: { say: [['', 'Nothing. No creak. She’s creaked since before you were born, and I don’t like the quiet.']], opts: [BYE] },
    nail: { say: [['', 'I can’t. It’s holding something. Whoever put it in knew more than I do, and I was the only one there.']], opts: [BYE] },
    glad: { say: [['', 'I’ve been sick twice and Idir puts limes in everything. Yes.']], opts: [BYE] },
    quay: { say: [['', 'That’s a quay. I know about those. Wake me when we go.']], opts: [BYE] },
    table: { say: [['', 'Sit down, sit down. He won’t serve till everybody’s sat.']], opts: [BYE] },
  },
};

export const SERA = {
  starts: [
    ['You find her on the quay', 'first'],
    ['You have asked, and gone away', 'again'],
    ['She is asleep', 'asleep'],
    ['It is dawn', 'dawn'],
    ['You have not asked her aboard', 'ask'],
    ['She is one of the crew', 'day'],
    ['At a quay', 'quay'],
    ['At table', 'table'],
  ],
  nodes: {
    first: { tell: [['', 'A guard’s coat, with the badge cut off it. She looks at your hands before she looks at you.']], say: [['', 'You came through Ashenmoor out of the crypt. I had you down as trouble. I had the wrong direction.']], opts: [['Sera. You’re alive.', 'alive'], ['What are you guarding?', 'guard']] },
    alive: { say: [['', 'I held the road. Nothing came by the road.']], opts: [['How did you get here?', 'wagon'], ['What are you guarding?', 'guard']] },
    wagon: { say: [['', 'Corwin put the children in a wagon. I walked behind it. Nobody told me to stop.']], opts: [['Where are they now?', 'kids'], ['What are you guarding?', 'guard']] },
    kids: { say: [['', 'At lessons. Finn has told the master that he is on leave.']], opts: [['What are you guarding?', 'guard']] },
    guard: { say: [['', 'There’s a window up there with four children asleep behind it. What wants them would have to land here. It’s a quiet town. I’ve told myself so.']], opts: [['When did you last sleep?', 'sleep'], BYE] },
    sleep: { say: [['', 'I lie down. Then I hear an oar, or I don’t hear an oar.']], opts: [['Let me stand your watch.', 'offer'], BYE] },
    offer: { say: [['', 'You’ll want to sit. Don’t. Nothing will happen for hours, and you’ll want to tell somebody. Don’t do that either.']], opts: [['One night. I’ll wake you at dawn.', 'go', 'It is dark'], ['I’ll wait here with you till dark.', 'go', 'It is not dark'], ['Another night.', null]] },
    go: { tell: [['', 'She lies down on the sailcloth by the wall with her boots on. She does not close her eyes.']], say: [['', 'Wake me for an oar.']], opts: [['(You take the watch.)', null]] },
    again: { say: [['', 'Still here. So is the quay.']], opts: [['Let me stand your watch.', 'offer'], BYE] },
    asleep: { say: [['', 'Mm.']], opts: [['(Let her sleep.)', null]] },
    dawn: { tell: [['', 'She sits up all at once, and then does not know what to do next.']], say: [['', 'What happened?']], opts: [['Nothing.', 'nothing'], ['A lamp, a harbour master, and Finn.', 'all']] },
    all: { say: [['', 'And you didn’t wake me.']], opts: [['There wasn’t an oar.', 'oar']] },
    oar: { tell: [['', 'She laughs. It seems to surprise her.']], say: [['', 'No. I listened for one, and then it was morning.']], opts: [['There’s a bunk on my ship, if you want it.', 'bunk']] },
    nothing: { tell: [['', 'She tries the word herself, to see if it will bear weight.']], say: [['', 'Nothing. I’d forgotten it could do that.']], opts: [['There’s a bunk on my ship, if you want it.', 'bunk']] },
    ask: { say: [['', 'I slept again. An hour. I didn’t mean to.']], opts: [['There’s a bunk on my ship, if you want it.', 'bunk'], BYE] },
    bunk: { say: [['', 'Is there a door on it?']], opts: [['No. There’s a carpenter.', 'nodoor', 'Gervase is aboard'], ['No. There’s a stair.', 'nodoor']] },
    nodoor: { say: [['', 'Then I’ll take the one that faces the stair. Who looks out, on this ship?']], opts: [['You do.', 'you'], ['What about the window?', 'window']] },
    window: { say: [['', 'Finn has offered. He asked for a sword and a whistle. I’ve given him the whistle.']], opts: [['Then you’re our lookout.', 'you']] },
    you: { say: [['', 'Then I’ll tell you what’s there before you hit it. That’s all of the job. I’ve seen it done the other way.']], opts: [['Come aboard.', null]] },
    day: { say: [['', 'If I’m talking to you, nobody’s looking at that.'], ['The second time', 'I slept six hours. I counted them after.'], ['After that', 'It’s flat. I keep looking at it. Nobody can hide behind it.']], opts: [['Sorry.', 'sorry', 'The first time only'], ['And?', 'six', 'The second time only'], ['Except the things in it.', 'under', 'After that only'], BYE] },
    sorry: { say: [['', 'I didn’t say go.']], opts: [BYE] },
    six: { say: [['', 'There were six. I checked it twice. I’d like to do it again.']], opts: [BYE] },
    under: { say: [['', 'Thank you. I had been getting on so well.']], opts: [BYE] },
    quay: { say: [['', 'I’ve looked at the quay. It’s a quay. Go ashore, I’ve got her.']], opts: [BYE] },
    table: { say: [['', 'My back’s to a wall and there’s soup. Sit where I can see you.']], opts: [BYE] },
  },
};

export const IDIR = {
  starts: [
    ['You come to his fire', 'first'],
    ['He has asked you', 'wait'],
    ['You have tasted all three', 'which'],
    ['You have found the bad one', 'measured'],
    ['He is one of the crew', 'day'],
    ['At a quay', 'quay'],
    ['At table', 'table'],
  ],
  nodes: {
    first: { tell: [['', 'There are three pots on the fire, and he is not speaking to any of them.']], say: [['', 'You. You have a mouth. Come here.']], opts: [['What are you cooking?', 'what'], BYE] },
    what: { say: [['', 'My mother’s soup, from Aurenne. Three pots of it. Two are hers. One is not, and I have tasted them so often that I can’t taste.']], opts: [['What should it taste of?', 'hers'], ['I’ll try them.', 'try']] },
    hers: { say: [['', 'Lime first. You think: how pleasant. Then the heat, from behind, like a cousin. And never salt. She said the sea had been asked already.']], opts: [['I’ll try them.', 'try'], BYE] },
    try: { say: [['', 'Take your time. I’ve been nine years at it.']], opts: [['(You pick up the spoon.)', null]] },
    wait: { say: [['', 'That isn’t three.']], opts: [['What should it taste of?', 'hers'], BYE] },
    one: { tell: [['', 'Lime. You have just time to think how pleasant it is. Then the heat comes, from behind.']], say: [['', 'Well? No. Don’t tell me yet.']], opts: [['(You put the spoon down.)', null]] },
    two: { tell: [['', 'It is hot at once, and stays hot. Under it is the lime, and under the lime, very evenly, there is salt.']], say: [['', 'You’re making a face. I’m not looking.']], opts: [['(You put the spoon down.)', null]] },
    three: { tell: [['', 'Thinner than you expected. Lime, a pause, and then something red climbs the back of your nose.']], say: [['', 'That one I made while I was shouting at a gull.']], opts: [['(You put the spoon down.)', null]] },
    which: { tell: [['', 'He has turned his back to the pots, so as not to help.']], say: [['', 'Which is the bad one?']], opts: [['The first.', 'no1'], ['The second.', 'yes'], ['The third.', 'no3'], ['Let me taste them again.', null]] },
    no1: { tell: [['', 'He tastes it for himself, for a long time.']], say: [['', 'No. She’d have eaten that one, and told me what was wrong with my hair.']], opts: [['Let me try again.', null]] },
    no3: { say: [['', 'The gull’s? No. That one I would put in front of her, and stand well back.']], opts: [['Let me try again.', null]] },
    yes: { tell: [['', 'He tastes it. He puts the spoon down with great care.']], say: [['', 'That’s the one I measured.']], opts: [['Measured?', 'measured']] },
    measured: { say: [['', 'With spoons. Level ones. The others I made as she does, talking. Nine years I’ve been writing it down, and it was the writing down.']], opts: [['There’s a stove on my ship.', 'stove'], BYE] },
    stove: { say: [['', 'Does it draw?']], opts: [['It smokes a little.', 'smoke'], ['It does.', 'smoke']] },
    smoke: { say: [['', 'They all say that. Is there a table?']], opts: [['There’s a table.', 'yours']] },
    yours: { say: [['', 'Then people will sit at it. At seven. I don’t mind what’s chasing us.']], opts: [['Come aboard.', null]] },
    day: { say: [['', 'Out of the light. No, stay. Hold this.'], ['The second time', 'It’s rough out there? It’s rough in here, and I haven’t moved.'], ['After that', 'I’ve stopped writing it down. Now nobody knows how it’s made, and it’s perfect.']], opts: [['What is it?', 'hold', 'The first time only'], ['What’s for supper?', 'supper', 'The second time only'], ['And if you forget?', 'forget', 'After that only'], BYE] },
    hold: { say: [['', 'I don’t know. It was here when I came, and it won’t boil down.']], opts: [BYE] },
    supper: { say: [['', 'What there is. And lime.']], opts: [BYE] },
    forget: { say: [['', 'Then I’ll shout at a gull.']], opts: [BYE] },
    quay: { say: [['', 'I’ve been ashore. I bought limes, and a man told me about his knee. Now I’m back.']], opts: [BYE] },
    table: { say: [['', 'Sit. Eat. Nobody touches the salt. I know there is some, Gervase.'], ['Gervase is not aboard', 'Sit. Eat. Nobody touches the salt.']], opts: [BYE] },
  },
};

/* Finn, on the quay at Portclare: what he shouts is your name, and he is at lessons there */
export const FINN = {
  starts: [['You have docked', 'first'], ['Not for the first time', 'more'], ['At night, on Sera’s watch', 'night']],
  nodes: {
    first: { say: [['', 'I saw you from the window! I said I had a stomach ache. I do, a bit, from running.']], opts: [['Shouldn’t you be at lessons?', 'lessons'], ['What did I miss?', 'miss'], BYE] },
    lessons: { say: [['', 'It was ships. I said, that’s one there, I’ll go and look at it. That’s learning.']], opts: [BYE] },
    miss: { say: [['', 'A man fell in. He got out again. Everyone here says it was better last year.']], opts: [BYE] },
    more: { say: [['', 'You came back! That’s every time. I’m writing them down.']], opts: [['Shouldn’t you be at lessons?', 'lessons'], ['Do you want to come aboard?', 'aboard'], BYE] },
    aboard: { say: [['', 'I’m not allowed until I can do sevens. I’ve done them up to four.']], opts: [BYE] },
    night: { tell: [['', 'He is in his nightshirt and somebody else’s boots.']], say: [['', 'Is she asleep?']], opts: [['She is.', 'look']] },
    look: { say: [['', 'She doesn’t do that. Can I see?']], opts: [['From here. Quietly.', 'cross']] },
    cross: { tell: [['', 'He looks for some time.']], say: [['', 'She does it like she’s cross with it.']], opts: [['Bed, Finn.', 'bed']] },
    bed: { say: [['', 'I’m on watch as well. I do the window. She thinks I’m asleep.']], opts: [['Then go and do the window.', null]] },
  },
};

/* said where one is not stopped to hear it: a line in quotes at the edge of the picture, with who says it */
export const SAID = {
  start: ['Gervase', 'She pulls a bit to the left. She always has.'],
  floats: [['Gervase', 'That’s one. Don’t look at me. Look at her.'], ['Gervase', 'I put that rail on. I was thirty.'], ['Gervase', 'I don’t know what to do with my hands.'], ['Gervase', 'That’s the lot. Now home, and slowly. I want to see it.']],
  scrape: ['Gervase', 'That’s a scrape. I felt it in my teeth. From the first float again.'],
  scrapeHome: ['Gervase', 'That’s a scrape, and in sight of home. Round the last one, and bring her in again.'],
  near: ['Gervase', 'There it is, then.'],
  renaud: ['Renaud', 'Forty hooks. Forty hooks.'],
  /* what Sera calls, before one could make it out: never what it is, only what a lookout sees. {way}: “ahead”, “off to the left”, “off to the right” */
  light: 'Rock {way}. Something tall on it, and no light.', lit: 'The lighthouse, {way}.', perch: 'Rock {way}. There’s a mast on top of it. I’m only telling you.', town: 'Flat water {way}. Too flat.', rings: 'Rocks {way}, five of them. The birds like it there.',
  fog: 'Fog {way}. It isn’t moving.', back: 'Low land {way}. It isn’t on the chart.', ice: 'Ice {way}. A lot of it.', arch: 'An arch of rock {way}. There’s room, if you’re sure.', whales: 'Something breathing, {way}. More than one.', stacks: 'Stacks {way}. Leave them some room.',
  redmouth: 'Redmouth, {way}. I can see the jetty.', portclare: 'Portclare, {way}. Somebody will be shouting.', slige: 'Caer Slige, {way}.', aurenne: 'Aurenne, {way}. Tell Idir.',
  trader: 'A sail {way}. Deep in the water. She’s carrying.', patrol: 'A sail {way}. The Crown’s. Look honest.', raider: 'A sail {way}, and too many people at the rail.',
};

/* at supper, one a night, turn about: who says it, what they say; and at the end what you may answer: [your words, who answers, what they say]. `needs`: who must be at the table */
export const SUPPERS = [
  { id: 'chair', needs: ['gervase', 'sera', 'idir'], say: [['gervase', 'That chair’s empty.'], ['idir', 'It’s laid. When it’s laid it isn’t empty, it’s early.'], ['sera', 'Who’s it for?']], opts: [['I don’t know yet.', 'gervase', 'Whoever it is, they’ll be sat next to me. I’m sorry for them already.'], ['Somebody who can climb.', 'gervase', 'Good. I’ve looked at that mast from the top, and I’d as soon somebody else did.']] },
  { id: 'good', needs: ['gervase', 'sera', 'idir'], say: [['sera', 'It’s good.'], ['idir', 'It’s what?'], ['sera', 'Good.'], ['gervase', 'She’ll say it again in a week, if you leave her alone.']], opts: [['It is good.', 'idir', 'Two! In one night! Nobody speak to me, I’m going to stand by the stove.'], ['It wants salt.', 'idir', 'I’ll be civil, because it’s your ship.']] },
  { id: 'far', needs: ['gervase', 'sera', 'idir'], say: [['sera', 'What’s the furthest from home any of you has been?'], ['gervase', 'Here.'], ['sera', 'Here.'], ['idir', 'It’s further for me.']], opts: [['Do you miss it?', 'idir', 'I miss my mother. I don’t miss being told so.'], ['Where’s home?', 'sera', 'I’ll let you know. Pass the bread.']] },
  { id: 'hammer', needs: ['gervase', 'sera'], say: [['sera', 'You hammer at dawn.'], ['gervase', 'I’m old. I’m up.'], ['sera', 'I was asleep.'], ['gervase', 'I’ll hammer at eight.']], opts: [['That was well settled.', 'sera', 'It was a truce.'], ['What were you mending?', 'gervase', 'Nothing. I like her to know I’m here.']] },
  { id: 'limes', needs: ['gervase', 'idir'], say: [['gervase', 'There’s a lime in my tea.'], ['idir', 'Yes.'], ['gervase', 'I’m only saying it’s there.'], ['idir', 'And you’re only alive, at seventy-four, at sea. I say nothing about it.']], opts: [['Drink your tea, Gervase.', 'gervase', 'I’m drinking it. It’s watching me.'], ['I like the lime.', 'idir', 'You see? This is why it’s your ship.']] },
  { id: 'window', needs: ['sera', 'idir'], say: [['idir', 'You sit facing the stair every night.'], ['sera', 'Yes.'], ['idir', 'Nobody has come down it but us.'], ['sera', 'You’re welcome.']], opts: [['Try the other side, one night.', 'sera', 'One night. Not this one.'], ['Leave her be, Idir.', 'idir', 'I am. I’m giving her more bread.']] },
  { id: 'alone-g', needs: ['gervase'], say: [['gervase', 'I’ve built tables. I’ve not often been asked to sit at one.']], opts: [['Eat, then.', 'gervase', 'I’m looking at the joints.']] },
  { id: 'alone-s', needs: ['sera'], say: [['sera', 'It’s bread and cheese. I can guard a village. I can’t cook.']], opts: [['It’s fine.', 'sera', 'You’re a poor liar. That’s good, in a captain.']] },
  { id: 'alone-i', needs: ['idir'], say: [['idir', 'A pot for eight, and two of us. Eat for four.']], opts: [['I’ll try.', 'idir', 'She used to say that. My mother. Then she’d watch until you had.']] },
];
