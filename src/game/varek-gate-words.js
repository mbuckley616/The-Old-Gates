// What Varek says at the seal of the Wind gate (Session 3932). WORDS ONLY, and drafts, every one: the same as docs/story/talk/draft-varek-gate.json, which is the page Michael reads and changes on
// his Dialog tab; the `jumps` suite holds the two against each other, so a line is changed in both. What each condition means is said in game/gatetalk.js. The form is game/wick-words.js's.
// He is never named, by himself or by the page. None of docs/story/varek-first-meeting.md is used up here, neither its lines nor its question: what you answer is kept for that talk.
export const VAREK_WIND = {
  starts: [
    ['You mended it', 'm1'],
    ['You took its light', 't1'],
    ['You have given back what you took: once', 'undone'],
    ['You have taken what you had mended: once', 'redone'],
  ],
  nodes: {
    m1: {
      tell: [['', 'He is standing where you saw him in the light. The wind goes through the whole hall, and round him.']],
      say: [['', 'That stone took me eleven years to cut. You had it out in the time it takes to lift a gate latch.']],
      opts: [['You put it there?', 'm1a'], ['It didn’t belong there.', 'm1b'], ['(You go for your weapon.)', 'mdraw']],
    },
    m1a: { say: [['', 'I did. It held that wheel still. I’d have asked the gate, but it won’t answer me.']], opts: [['It answered me.', 'm2']] },
    m1b: { say: [['', 'No. Nor does a splint on a broken leg, and nobody takes one of those off to be kind.']], opts: [['It was hurting.', 'm2']] },
    mdraw: {
      tell: [['', 'Your hand closes on nothing. Your weapon is in his, and he is reading something on it. Then he holds it out for you to take.'], ['Your hands are empty', 'You step at him, and you are standing where you were. He has not moved.']],
      say: [['', 'It’s a good one. Somebody cared about it.'], ['Your hands are empty', 'Your fists. That’s most people’s second idea.']],
      opts: [['(You stay where you are.)', 'm2']],
    },
    m2: {
      tell: [['', 'He is not looking at the wheel. He is looking at your hands.']],
      say: [['', 'But it let you. In two hundred years no one has laid a hand on one of these and had it move.\n\nHow did you know to?']],
      opts: [['I didn’t. I just knew.', 'm2a'], ['Anyone could see it was jammed.', 'm2b'], ['Who are you?', 'm2c']],
    },
    m2a: { say: [['', 'That’s what I was afraid of. Or hoping for. I’ll let you know.']], opts: [['So why are you here?', 'm3']] },
    m2b: { say: [['', 'Anyone can see it. I thought I was the only one it bothered.']], opts: [['So why are you here?', 'm3']] },
    m2c: { say: [['', 'Someone who got here before you, and not as easily.']], opts: [['So why are you here?', 'm3']] },
    m3: {
      say: [['', 'To see whose hand it was.\n\nThe wheel turns now, so the world stays as it is. You’ve walked about out there. You’ve seen how it is.\n\nThere are five more gates like this. At the next one, take the light. One of us should have it, and it won’t come to me.']],
      opts: [['No.', 'm4a'], ['And do what with it?', 'm4b'], ['And if I mend them all?', 'm4c']],
    },
    m4a: { say: [['', 'That was quick. Most people ask what’s in it for them.']], opts: [['You’re not going to stop me?', 'mlast']] },
    m4b: { say: [['', 'I know what I’d do. I’d like to see what you would.']], opts: [['You’re not going to stop me?', 'mlast']] },
    m4c: { say: [['', 'Then I’ll have cut a great deal of stone for nothing. I don’t think you will. You like to know what things do.']], opts: [['You’re not going to stop me?', 'mlast']] },
    mlast: { tell: [['', 'He thinks about it. You can see him think about it.']], say: [['', 'I ought to. I find I’d rather see what you do next.']], opts: [['(You let him go.)', null]] },
    t1: {
      tell: [['', 'He is standing where you saw him in the light, and he is pleased. Nothing in his face says so. You know it all the same.']],
      say: [['', 'There. I have waited two hundred years to see somebody do that. You didn’t so much as hesitate.'], ['You let go of it before you took it', 'There. I have waited two hundred years to see somebody do that. You let go of it first. I’d have thought less of you if you hadn’t.']],
      opts: [['What did I just do?', 't1a'], ['That was you, in the light.', 't1b'], ['(You go for your weapon.)', 'tdraw']],
    },
    t1a: { say: [['', 'What I couldn’t. I’ve asked it, and begged it, and it won’t give me so much as a spark. I had to drive a wedge in it to make it hold still.']], opts: [['It screamed.', 't2']] },
    t1b: { say: [['', 'It was. You weren’t meant to see me. Nobody does.']], opts: [['I saw you.', 't2']] },
    tdraw: {
      tell: [['', 'Your hand closes on nothing. Your weapon is in his, and he is reading something on it. Then he holds it out for you to take.'], ['Your hands are empty', 'You step at him, and you are standing where you were. He has not moved.']],
      say: [['', 'It’s a good one. Somebody cared about it.'], ['Your hands are empty', 'Your fists. That’s most people’s second idea.']],
      opts: [['(You stay where you are.)', 't2']],
    },
    t2: {
      tell: [['', 'He holds a hand out near yours and does not touch it, the way you would to a fire.']],
      say: [['', 'It went to you as if you’d called it by name. I have never seen that.\n\nHow does it feel?']],
      opts: [['Good.', 't2a'], ['Wrong.', 't2b'], ['Who are you?', 't2c']],
    },
    t2a: { say: [['', 'Yes. I can see that from here.']], opts: [['What happens now?', 't3']] },
    t2b: { say: [['', 'That’s the gate’s opinion. It’ll wear off.']], opts: [['What happens now?', 't3']] },
    t2c: { say: [['', 'Someone who has been trying to do that for longer than you’d believe.']], opts: [['What happens now?', 't3']] },
    t3: {
      say: [['', 'There are five more gates like this one.\n\nTake the light of those as well, and nobody will ever again be able to tell you that a thing can’t be helped. I’ve been told it for long enough.']],
      opts: [['What happens to the land?', 't4a'], ['What do you get out of it?', 't4b'], ['I could put it back.', 't4c']],
    },
    t4a: { say: [['', 'The land round here goes bad. People go hungry, for a while. I won’t tell you otherwise. I’d rather you knew that, and did it.']], opts: [['(You look at your hand.)', 'tlast']] },
    t4b: { say: [['', 'Company. That’s the truth. It surprised me too.']], opts: [['(You look at your hand.)', 'tlast']] },
    t4c: { say: [['', 'You could. You’d still remember what it was to hold it.']], opts: [['(You look at your hand.)', 'tlast']] },
    tlast: { say: [['', 'Mind the stairs. I had stopped expecting you.']], opts: [['(You let him go.)', null]] },
    undone: { tell: [['', 'He is looking at the wheel, and not at you.']], say: [['', 'You put it back. Nobody has ever put it back.']], opts: [['(You let him go.)', null]] },
    redone: { say: [['', 'I thought you might. It’s hard to leave alone, once you know it moves for you.']], opts: [['(You let him go.)', null]] },
  },
};
