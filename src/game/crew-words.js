// What the crew say (Session 3953; docs/story/the-crew.md, chosen by Michael on 28 Dec 2026: “A, one bunk, two people”). WORDS ONLY, and every one of them a DRAFT of that
// session's, his to change: docs/devlog/3953.md lists them. The page decides who they are and what each wants; what each condition means and each line does is game/crew.js's.
//   the shape is game/ship-words.js's: `starts` [when, node], the last that holds; `nodes` tell (seen, in italics), say, opts [answer, node or null, when]
const BYE = ['(You leave.)', null];

/* Gervase, on his bench, once she floats. These stand beside the words of docs/story/the-ship.md that he has already, and change none of them */
export const GERVASE_HOME = {
  home: { tell: 'He is looking at her, and not at you.', say: 'Fifty years I’ve built ships, and I’ve watched every one of them leave.', opts: [['Did none of them come back?', 'home2'], ['She’s tied up. Come and look.', 'home2'], BYE] },
  home2: { say: 'Most did. I was always in the shed by then, building the next one. I’d like to see a ship come home. Just once.', opts: [['Then come out with me, and come in.', 'home3'], ['I’ll bring her back.', 'home2b'], BYE] },
  home2b: { say: 'Her last captain said that too. Forty sailed on her, and eleven came home.', opts: [['Then come out with me, and come in.', 'home3'], BYE] },
  home3: { say: 'Take me round the harbour, then. There are four floats out there, for the fishing nets. Go round all four, come home, and don’t scrape her on anything. I’ll hear it before you do.', opts: [['Get aboard.', 'home4'], ['Not today.', null]] },
  home4: { tell: 'He is already walking.', say: 'And you’ll tie her up yourself when we’re back. I’m only coming to watch.', opts: [BYE] },
  again: { say: 'I’m still here, if you want to take me round the harbour.', opts: [['Get aboard.', 'home4'], BYE] },
  hat: { say: 'I haven’t forgotten. You go aboard. I’m getting my hat.', opts: [BYE] },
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
    before: { say: [['', 'Go on, then. Take the wheel.']], opts: [BYE] },
    out: { say: [['', 'Don’t talk to me. Steer.']], opts: [BYE] },
    last: { say: [['', 'Not yet. She’s not home until she’s tied up.']], opts: [BYE] },
    home: { tell: [['', 'He has one hand flat on the rail, and is looking at the town.']], say: [['', 'So that’s what it looks like, coming home. Sailors always told me it was good to be back. Nobody told me how small the town looks.']], opts: [['Was it worth the wait?', 'worth'], ['There’s a bunk, if you want it.', 'bunk']] },
    worth: { say: [['', 'I’m seventy-four, and you ask me that. Yes. Don’t tell anybody.']], opts: [['There’s a bunk, if you want it.', 'bunk']] },
    bunk: { tell: [['', 'He takes his hand off the rail, and puts it back.']], say: [['', 'I’ll have the bunk by the casks. If one of them leaks, I want to be the first to know.']], opts: [['It’s yours.', 'yours']] },
    yours: { say: [['', 'Renaud still owes me money for her planks. He’ll have to send it out to sea. He’ll hate that.']], opts: [BYE] },
    day: { say: [['', 'Hear that?'], ['The second time', 'I’ve found a nail I don’t remember putting in. I remember all the others.'], ['After that', 'No leaks. I go round twice a day to make sure.']], opts: [['No.', 'hear', 'The first time only'], ['What is it?', 'hear', 'The first time only'], ['Take it out, then.', 'nail', 'The second time only'], ['Are you glad you came?', 'glad', 'After that only'], BYE] },
    hear: { say: [['', 'That’s the trouble. She’s stopped creaking. She’s creaked since before you were born, and I don’t like the quiet.']], opts: [BYE] },
    nail: { say: [['', 'I can’t. It’s holding a plank on. And nobody but me has ever worked on her, so I must have been clever that day.']], opts: [BYE] },
    glad: { say: [['', 'I’ve been seasick twice, and those stairs will kill me. Yes.']], opts: [BYE] },
    quay: { say: [['', 'I’ve spent my whole life on a quay. Tell me when we sail.']], opts: [BYE] },
    table: { say: [['', 'Sit down, sit down. Nobody eats until you do.']], opts: [BYE] },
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
    first: { tell: [['', 'A guard’s coat, with the badge cut off it. She looks at your hands before she looks at you.']], say: [['', 'I know you. You walked into Ashenmoor out of the crypt, and I thought you were going to be trouble. Then the real trouble came.']], opts: [['Sera. You’re alive.', 'alive'], ['What are you guarding?', 'guard']] },
    alive: { say: [['', 'The night it burned, I was guarding the road. Nothing came by the road.']], opts: [['How did you get here?', 'wagon'], ['What are you guarding?', 'guard']] },
    wagon: { say: [['', 'Corwin put the children in a wagon and drove them here. I walked behind it. Nobody told me to stop.']], opts: [['Where are they now?', 'kids'], ['What are you guarding?', 'guard']] },
    kids: { say: [['', 'Here, at the school. Finn has told his teacher that he is on leave.']], opts: [['What are you guarding?', 'guard']] },
    guard: { say: [['', 'The children from Ashenmoor. They sleep in that house, and anybody who came for them would come by boat, and land here. It’s a quiet town. I tell myself so every night.']], opts: [['When did you last sleep?', 'sleep'], BYE] },
    sleep: { say: [['', 'I don’t know. I lie down, I think I hear a boat coming, and I get up again.']], opts: [['Let me stand your watch.', 'offer'], BYE] },
    offer: { say: [['', 'You’ll want to sit down. Don’t. Nothing will happen for hours, and that’s the hard part.']], opts: [['One night. I’ll wake you at dawn.', 'go', 'It is dark'], ['I’ll wait here with you till dark.', 'go', 'It is not dark'], ['Another night.', null]] },
    go: { tell: [['', 'She lies down on the sailcloth by the wall with her boots on. She does not close her eyes.']], say: [['', 'If you hear a boat, wake me.']], opts: [['(You take the watch.)', null]] },
    again: { say: [['', 'Still here. So is the quay.']], opts: [['Let me stand your watch.', 'offer'], BYE] },
    asleep: { say: [['', 'Mm.']], opts: [['(Let her sleep.)', null]] },
    dawn: { tell: [['', 'She sits up all at once, and then does not know what to do next.']], say: [['', 'What happened?']], opts: [['Nothing.', 'nothing'], ['A lamp, a harbour master, and Finn.', 'all']] },
    all: { say: [['', 'And you didn’t wake me.']], opts: [['There was no boat.', 'oar']] },
    oar: { tell: [['', 'She laughs. It seems to surprise her.']], say: [['', 'No. I listened for one, and then it was morning.']], opts: [['There’s a bunk on my ship, if you want it.', 'bunk']] },
    nothing: { tell: [['', 'She says the word again, slowly.']], say: [['', 'Nothing. I’d forgotten that a night could go like that.']], opts: [['There’s a bunk on my ship, if you want it.', 'bunk']] },
    ask: { say: [['', 'I slept again last night. Only an hour. I didn’t mean to.']], opts: [['There’s a bunk on my ship, if you want it.', 'bunk'], BYE] },
    bunk: { say: [['', 'Has the room got a door?']], opts: [['No, but there’s a carpenter.', 'nodoor', 'Gervase is aboard'], ['No. Only a stair.', 'nodoor']] },
    nodoor: { say: [['', 'Then I’ll take the bunk that faces the stair. Who’s your lookout?']], opts: [['You are.', 'you'], ['Who’ll watch over the children?', 'window']] },
    window: { say: [['', 'Finn has offered. He asked for a sword and a whistle. I’ve given him the whistle.']], opts: [['Then you’re our lookout.', 'you']] },
    you: { say: [['', 'Then I’ll tell you what’s ahead before you hit it. That’s the whole job.']], opts: [['Come aboard.', null]] },
    day: { say: [['', 'If I’m talking to you, nobody’s watching the sea.'], ['The second time', 'I slept six hours last night.'], ['After that', 'I like the sea. It’s flat. Nobody can hide behind it.']], opts: [['Sorry.', 'sorry', 'The first time only'], ['Is that good?', 'six', 'The second time only'], ['What about under it?', 'under', 'After that only'], BYE] },
    sorry: { say: [['', 'I didn’t say go away.']], opts: [BYE] },
    six: { say: [['', 'It’s the most since Ashenmoor. I’d like to do it again.']], opts: [BYE] },
    under: { say: [['', 'Thank you. I was happy for nearly a minute.']], opts: [BYE] },
    quay: { say: [['', 'Go ashore, if you like. I’ll watch the ship.']], opts: [BYE] },
    table: { say: [['', 'There’s a wall behind me and supper in front of me. This is as happy as I get. Sit down.']], opts: [BYE] },
  },
};

export const IDIR = {
  starts: [
    ['You come to his fire', 'first'],
    ['He has asked you', 'wait'],
    ['You have tasted all three', 'which'],
    ['You have found the bad one', 'after'],
    ['He is one of the crew', 'day'],
    ['At a quay', 'quay'],
    ['At table', 'table'],
  ],
  nodes: {
    first: { tell: [['', 'There are three pots on the fire, and he is not speaking to any of them.']], say: [['', 'You! You can taste things. Come here.']], opts: [['What are you cooking?', 'what'], BYE] },
    what: { say: [['', 'My mother’s soup, from Aurenne. Two of these pots are right, and one is wrong. I’ve tasted them so often that I can’t tell which.']], opts: [['What should it taste of?', 'hers'], ['I’ll try them.', 'try']] },
    hers: { say: [['', 'You taste the lime first. Then it gets hot, slowly. And there is never any salt in it. She said there was enough of that in the sea.']], opts: [['I’ll try them.', 'try'], BYE] },
    try: { say: [['', 'Take your time. I’ve been trying to get it right for nine years.']], opts: [['(You pick up the spoon.)', null]] },
    wait: { say: [['', 'You haven’t tasted all three yet.']], opts: [['What should it taste of?', 'hers'], BYE] },
    one: { tell: [['', 'You taste lime. Then, slowly, it gets hot.']], say: [['', 'Well? No. Don’t tell me yet.']], opts: [['(You put the spoon down.)', null]] },
    two: { tell: [['', 'You taste lime. Then it gets hot. And there is salt in it.']], say: [['', 'You’re making a face. I’m not looking.']], opts: [['(You put the spoon down.)', null]] },
    three: { tell: [['', 'It is a little thin. You taste lime, and then it gets hot enough to make your nose run.']], say: [['', 'I was shouting at a gull when I made that one.']], opts: [['(You put the spoon down.)', null]] },
    which: { tell: [['', 'He has turned his back to the pots, so as not to help.']], say: [['', 'Which is the bad one?']], opts: [['The first.', 'no1'], ['The second.', 'yes'], ['The third.', 'no3'], ['Let me taste them again.', null]] },
    no1: { tell: [['', 'He tastes it for himself, for a long time.']], say: [['', 'No, that one is right. My mother would have finished the bowl, and then told me to cut my hair.']], opts: [['Let me try again.', null]] },
    no3: { say: [['', 'The one with the gull? No, that one is right. A little thin, but right.']], opts: [['Let me try again.', null]] },
    yes: { tell: [['', 'He tastes it, and puts the spoon down.']], say: [['', 'Yes! That one! It has salt in it, and she never used salt.']], opts: [['Then why did you put salt in?', 'why']] },
    why: { say: [['', 'Because my recipe says so. I made that pot from the recipe I wrote down, and the other two from memory. So the recipe is wrong. For nine years I’ve been cooking from a mistake.']], opts: [['There’s a stove on my ship.', 'stove'], BYE] },
    after: { say: [['', 'I’ve burned that recipe. I make her soup from memory now, and it’s right every time.']], opts: [['There’s a stove on my ship.', 'stove'], BYE] },
    stove: { say: [['', 'A real stove? Does it smoke?']], opts: [['A little.', 'smoke'], ['Not at all.', 'smoke']] },
    smoke: { say: [['', 'Every stove smokes. Never mind. Is there a table?']], opts: [['There’s a table.', 'yours']] },
    yours: { say: [['', 'Then everybody can sit down to eat. I serve supper at seven every night, whatever is chasing us.']], opts: [['Come aboard.', null]] },
    day: { say: [['', 'Good, you’re here. Hold this.'], ['The second time', 'Supper is at seven. If the sea is rough, supper is on the floor.'], ['After that', 'I’ve stopped writing recipes down. Now nobody but me knows how to cook anything.']], opts: [['What is it?', 'hold', 'The first time only'], ['And if you forget?', 'forget', 'After that only'], ['What’s for supper?', 'menu'], BYE] },
    hold: { say: [['', 'I don’t know. It was in the cupboard when I came aboard. I’ve boiled it twice, and it’s still hard.']], opts: [BYE] },
    /* what he makes, and he will make another if you ask (Session 4105; drafts): the same three as the crew's page has (`DISH`) */
    menu: { say: [['', 'Barley stew, at seven. It’s heavy. You’ll be harder to kill tomorrow.'], ['It is fish and limes', 'Fish and limes, at seven. It’s light. You could run on it all day.'], ['It is red soup', 'My mother’s red soup, at seven. She says it’s good for the head. You’ll have more magic in you tomorrow.']],
      opts: [['Make the barley stew. (More health)', 'stew', 'It is something else than stew'], ['Make the fish and limes. (More stamina)', 'fish', 'It is something else than fish'], ['Make the red soup. (More magicka)', 'soup', 'It is something else than soup'], ['That sounds good.', null]] },
    stew: { say: [['', 'Barley stew, then. Come hungry.']], opts: [BYE] }, fish: { say: [['', 'Fish, then. Somebody tell the fish.']], opts: [BYE] }, soup: { say: [['', 'Red soup, then. I’ll taste it twice.']], opts: [BYE] },
    forget: { say: [['', 'Then I’ll have to go home and ask my mother. So I won’t forget.']], opts: [BYE] },
    quay: { say: [['', 'I went ashore. I bought limes, and a man told me all about his knee. So I came back.']], opts: [['What’s for supper?', 'menu'], BYE] },
    table: { say: [['', 'Sit. Eat. And nobody adds salt. I know you’ve got some, Gervase.'], ['Gervase is not aboard', 'Sit. Eat. And nobody adds salt.']], opts: [BYE] },
  },
};

/* Finn, on the quay at Portclare: what he shouts is your name, and he is at lessons there */
export const FINN = {
  starts: [['You have docked', 'first'], ['Not for the first time', 'more'], ['At night, on Sera’s watch', 'night']],
  nodes: {
    first: { say: [['', 'I saw you from the window! I told the teacher I had a stomach ache. I do, a bit, from running.']], opts: [['Shouldn’t you be at lessons?', 'lessons'], ['What did I miss?', 'miss'], BYE] },
    lessons: { say: [['', 'The lesson was about ships. I said, there’s one out there, I’ll go and look at it. That’s learning.']], opts: [BYE] },
    miss: { say: [['', 'A man fell in. He got out again. Everyone here says it was better last year.']], opts: [BYE] },
    more: { say: [['', 'You came back! You always do. I’m keeping count.']], opts: [['Shouldn’t you be at lessons?', 'lessons'], ['Do you want to come aboard?', 'aboard'], BYE] },
    aboard: { say: [['', 'I’m not allowed until I know my seven times table. I’ve got as far as four sevens.']], opts: [BYE] },
    night: { tell: [['', 'He is in his nightshirt and somebody else’s boots.']], say: [['', 'Is she asleep?']], opts: [['She is.', 'look']] },
    look: { say: [['', 'But she never sleeps! Can I see?']], opts: [['From here. Quietly.', 'cross']] },
    cross: { tell: [['', 'He looks for some time.']], say: [['', 'She looks cross even when she’s asleep.']], opts: [['Bed, Finn.', 'bed']] },
    bed: { say: [['', 'I’m on watch too. I keep watch from my window. She thinks I’m asleep.']], opts: [['Then go back to your window.', null]] },
  },
};

/* the three suppers (Session 4105; drafts): its name, what it does in one plain line, and what Idir says as he puts it on the table. `none`: with no cook aboard */
export const DISH = {
  stew: { name: 'Barley stew', gives: 'health', at: 'Barley stew. Eat all of it. Tomorrow something will hit you.' }, fish: { name: 'Fish and limes', gives: 'stamina', at: 'Fish and limes. Mind the bones. You’ll be quick on your feet tomorrow.' },
  soup: { name: 'Red soup', gives: 'magicka', at: 'Red soup. Without salt, as my mother makes it. It clears the head.' }, none: { name: 'Bread and cheese', gives: 'stamina' },
};

/* what is left to say when each has said all their own (Session 4096): one short line for a place, by where the ship is, and then nothing until she is somewhere else. `sea`, `quay`: said in turn,
   the next each time; `night` and `fog` before either */
export const MORE = {
  gervase: { sea: ['She’s dry below. I’ve just looked.', 'Listen to that rudder. That’s good work, that is.', 'My knees say rain. My knees are usually wrong.'], quay: ['I’ve checked the lines. You tie a fair knot.', 'She looks well from the quay. I went and stood there.'], night: ['I’ll sleep when she does.'], fog: ['Go slowly. I’ve no more planks that long.'] },
  sera: { sea: ['Nothing yet. I’ll shout.', 'Three gulls. One of them has a plan.', 'Clear all round. I’ve looked twice.'], quay: ['Quiet here. I counted who came and went.', 'I’m watching the plank. Go and buy something.'], night: ['I can hear better than I can see. Go on.'], fog: ['I can’t see my own hand. Keep talking to me.'] },
  idir: { sea: ['Hold on to something. I’m carrying a hot pot.', 'The stove slides when you turn. Turn less.', 'I’ve got limes for a month. Don’t tell Gervase.'], quay: ['The bread here is good. I’m not happy about it.', 'I’ve been to the market. We’re rich in onions.'], night: ['There’s soup left, if you’re up late.'], fog: ['I’ll bang a pot. Somebody might bang back.'] },
  mildred: { sea: ['Good wind. I’d rob somebody, on a day like this.', 'I’ve tied that rope my way. It’s better.', 'I miss shouting. Give me a reason.'], quay: ['Nobody here has recognised me. I’m a little hurt.', 'I paid for a drink. Paid! With money!'], night: ['I used to do my best work at this hour.'], fog: ['I never raided in fog. You hit things.'] },
  wilf: { sea: ['I’m not looking down. I’m fine if I don’t look down.', 'Eleven coils of rope. There were eleven yesterday too.', 'It’s lovely out here. I’m holding on to the rail.'], quay: ['I’ve paid one of them. He was very surprised.', 'I like a quay. It stays where you left it.'], night: ['I counted the stars. I lost my place.'], fog: ['Would you mind if I stood near you?'] },
};

/* said where one is not stopped to hear it: a line in quotes at the edge of the picture, with who says it */
export const SAID = {
  start: ['Gervase', 'She pulls a bit to the left. She always has.'],
  floats: [['Gervase', 'That’s one. Don’t look at me, look where you’re going.'], ['Gervase', 'I put that rail on her myself. I was thirty.'], ['Gervase', 'I don’t know what to do with my hands.'], ['Gervase', 'That’s all four. Now take us home, slowly. I want to see it.']],
  scrape: ['Gervase', 'You scraped her! I felt it in my teeth. Start again, from the first float.'],
  scrapeHome: ['Gervase', 'You scraped her, and we were nearly home! Go round the last float again, and bring her in.'],
  near: ['Gervase', 'There’s home, then.'],
  renaud: ['Renaud', 'Forty hooks. Forty hooks.'],
  /* what Sera calls, before one could make it out: never what it is, only what a lookout sees. {way}: “ahead”, “off to the left”, “off to the right” */
  light: 'Rock {way}. Something tall on it, and no light.', lit: 'The lighthouse, {way}.', perch: 'Rock {way}. There’s a mast on top of it. I’m only telling you.', town: 'Flat water {way}. Too flat.', rings: 'Rocks {way}, five of them. The birds like it there.',
  fog: 'Fog {way}. It isn’t moving.', back: 'Low land {way}. It isn’t on the chart.', ice: 'Ice {way}. A lot of it.', arch: 'An arch of rock {way}. We’d fit, if you steer well.', whales: 'Something breathing, {way}. More than one.', stacks: 'Stacks {way}. Leave them some room.',
  redmouth: 'Redmouth, {way}. I can see the jetty.', portclare: 'Portclare, {way}. Finn will be shouting.', slige: 'Caer Slige, {way}.', aurenne: 'Aurenne, {way}. It’s warmer already.',
  trader: 'A ship {way}, low in the water. She has a full hold.', patrol: 'A ship {way}, one of the Crown’s. Look honest.', raider: 'A ship {way}, with far too many people on deck. I don’t like it.',
};

/* at supper, one a night, turn about: who says it, what they say; and at the end what you may answer: [your words, who answers, what they say]. `needs`: who must be at the table */
export const SUPPERS = [
  { id: 'chair', needs: ['gervase', 'sera', 'idir'], say: [['gervase', 'That chair’s empty. So is the last bunk.'], ['idir', 'I lay a place there anyway. I’d like it to be somebody who eats.'], ['sera', 'I’d like somebody who can take a watch.']], opts: [['And you, Gervase?', 'gervase', 'Somebody who can climb. That mast needs climbing, and I’m seventy-four.'], ['Nobody’s asked for it yet.', 'gervase', 'Whoever does, they’ll be sat next to me. I’m sorry for them already.']] },
  { id: 'good', needs: ['gervase', 'sera', 'idir'], say: [['sera', 'It’s good.'], ['idir', 'It’s what?'], ['sera', 'Good.'], ['gervase', 'She’ll say it again in a week, if you leave her alone.']], opts: [['It is good.', 'idir', 'Two! In one night! Nobody speak to me, I’m going to stand by the stove.'], ['It wants salt.', 'idir', 'I’ll be civil, because it’s your ship.']] },
  { id: 'far', needs: ['gervase', 'sera', 'idir'], say: [['sera', 'What’s the furthest from home any of you has been?'], ['gervase', 'Here.'], ['sera', 'Here.'], ['idir', 'I’m further than any of you.']], opts: [['Do you miss it?', 'idir', 'I miss my mother. I don’t miss her opinions.'], ['Where’s home?', 'sera', 'I’ll let you know. Pass the bread.']] },
  { id: 'hammer', needs: ['gervase', 'sera'], say: [['sera', 'You hammer at dawn.'], ['gervase', 'I’m old. I’m up.'], ['sera', 'I was asleep.'], ['gervase', 'I’ll hammer at eight.']], opts: [['That was well settled.', 'sera', 'It was a truce.'], ['What were you mending?', 'gervase', 'Nothing. I like her to know I’m here.']] },
  { id: 'limes', needs: ['gervase', 'idir'], say: [['gervase', 'There’s a lime in my tea.'], ['idir', 'Yes.'], ['gervase', 'I’m only saying it’s there.'], ['idir', 'It keeps you well at sea. You’re seventy-four. Drink it.']], opts: [['Drink your tea, Gervase.', 'gervase', 'I’m drinking it. It’s watching me.'], ['I like the lime.', 'idir', 'You see? This is why it’s your ship.']] },
  { id: 'window', needs: ['sera', 'idir'], say: [['idir', 'You sit facing the stair every night.'], ['sera', 'Yes.'], ['idir', 'Nobody has ever come down it but us.'], ['sera', 'That’s because I’m watching it.']], opts: [['Try the other side, one night.', 'sera', 'One night. Not this one.'], ['Leave her be, Idir.', 'idir', 'I am. I’m giving her more bread.']] },
  { id: 'alone-g', needs: ['gervase'], say: [['gervase', 'I’ve built tables. I’ve not often been asked to sit at one.']], opts: [['Eat, then.', 'gervase', 'In a minute. I’m looking at how it’s made.']] },
  { id: 'alone-s', needs: ['sera'], say: [['sera', 'It’s bread and cheese. I can guard a village. I can’t cook.']], opts: [['It’s fine.', 'sera', 'You’re a poor liar. That’s good, in a captain.']] },
  { id: 'alone-i', needs: ['idir'], say: [['idir', 'A pot for eight, and two of us. Eat for four.']], opts: [['I’ll try.', 'idir', 'My mother never took “I’ll try” for an answer. She’d watch until the bowl was empty.']] },
];
