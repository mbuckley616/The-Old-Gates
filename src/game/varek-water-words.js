// What Varek says at the seal of water's great gate (Session 4083). WORDS ONLY, and drafts, every one: the same as docs/story/talk/draft-varek-gate-water.json, the page Michael reads and changes on his Dialog tab;
// the `jumps` suite holds the two against each other. What each condition means is said in game/gatetalk.js, and the form is varek-gate-words.js's. He is never named, and nothing of docs/story/varek-first-meeting.md
// is used up. A first line is by what was done at the gate of wind; the row with no condition is for one who has not been there.
const DRAW = {
  tell: [['', 'Your hand closes on nothing. Your weapon is in his, and he is already holding it out to you.'], ['Your hands are empty', 'You step at him, and you are standing where you were. He has not moved.']],
  say: [['', 'No. But I don’t blame you for it.'], ['You went for him at a gate before', 'Again? I don’t mind. It’s good to know you haven’t changed.']],
};
export const VAREK_WATER = {
  starts: [
    ['You mended it', 'm1'],
    ['You took its light', 't1'],
    ['You have given back what you took: once', 'undone'],
    ['You have taken what you had mended: once', 'redone'],
  ],
  nodes: {
    m1: {
      tell: [['', 'It is the man you saw in the light. He is standing by the way out, and the water has come up to the edge of the floor all round him.']],
      say: [['', 'You pulled the black stone out. I came to see who would.'], ['You mended the gate of wind', 'That’s two you’ve mended. I told myself the first one was luck.'], ['You took the light of the gate of wind', 'You took the light at the gate of wind. And here you mend the wheel. I had you wrong.'], ['You changed your mind at the gate of wind', 'At the gate of wind you went back and changed what you had done. I wondered which you’d do here.']],
      opts: [['Did you jam this one too?', 'm1a'], ['It works again. Look at it.', 'm1b'], ['(You go for your weapon.)', 'mdraw']],
    },
    m1a: { say: [['', 'Yes. A wedge is the only way I have to stop one. You can take the light right out, and you won’t.']], opts: [['Did you come here to stop me?', 'm2']] },
    m1b: { say: [['', 'I am looking. It’s beautiful. I never said it wasn’t.']], opts: [['Did you come here to stop me?', 'm2']] },
    mdraw: { ...DRAW, opts: [['(You stay where you are.)', 'm2']] },
    m2: {
      tell: [['', 'He looks you over, slowly, as if for something broken.']],
      say: [['', 'I came to look at you. For two hundred years I have crept past that thing in the pool on my toes. You killed it, and here you stand.']],
      opts: [['It nearly killed me.', 'm2a'], ['It was in my way.', 'm2b'], ['You sound worried.', 'm2c']],
    },
    m2a: { say: [['', 'Then be more careful. I mean that. I’ve only just found you.']], opts: [['What do you want from me?', 'm3']] },
    m2b: { say: [['', 'It was in mine. I never once thought of that as something one could change.']], opts: [['What do you want from me?', 'm3']] },
    m2c: { say: [['', 'I am, a little. There’s only one of you.']], opts: [['What do you want from me?', 'm3']] },
    m3: {
      say: [['', 'Take the light out of the next gate.\n\nThere is a price. The land round a dark gate goes bad, and the people who live there go hungry. But the gates keep everything as it is. Ask anybody up there what has changed since they were born. They won’t be able to tell you.']],
      opts: [['Those people never agreed to go hungry.', 'm4a'], ['Maybe they like things as they are.', 'm4b'], ['What would change?', 'm4c']],
    },
    m4a: { say: [['', 'No. They never agreed to this, either. Nobody asked them.']], opts: [['I’m not going to help you.', 'mlast']] },
    m4b: { say: [['', 'Some do. They’re mostly the ones with a warm house.']], opts: [['I’m not going to help you.', 'mlast']] },
    m4c: { say: [['', 'I don’t know. It’s a long time since I could say that about anything.']], opts: [['I’m not going to help you.', 'mlast']] },
    mlast: { tell: [['', 'He smiles, a little late, as if he had to remember how.']], say: [['', 'Not today. I’ll be at the next one. I find I look forward to it.']], opts: [['(You let him go.)', null]] },
    t1: {
      tell: [['', 'It is the man you saw in the light. He is standing by the way out, and looking past you at the dark wheel.']],
      say: [['', 'You took it. I came to see if anybody would.'], ['You mended the gate of wind', 'You mended the gate of wind, and I gave you up. And now look what you’ve done.'], ['You took the light of the gate of wind', 'That’s two. It was easier this time, wasn’t it?'], ['You changed your mind at the gate of wind', 'At the gate of wind you went back and changed what you had done. I wondered which you’d do here.']],
      opts: [['I wanted it.', 't1a'], ['I didn’t do it for you.', 't1b'], ['(You go for your weapon.)', 'tdraw']],
    },
    t1a: { say: [['', 'Good. Most people would have told me it was for somebody else.']], opts: [['Did you come all this way to say so?', 't2']] },
    t1b: { say: [['', 'No. I’d have been disappointed if you had.']], opts: [['Then why are you here?', 't2']] },
    tdraw: { ...DRAW, opts: [['(You stay where you are.)', 't2']] },
    t2: {
      tell: [['', 'He looks you over, slowly, as if for something broken.']],
      say: [['', 'I came to look at you. For two hundred years I have crept past that thing in the pool on my toes. You killed it, and here you stand.']],
      opts: [['It nearly killed me.', 't2a'], ['It was in my way.', 't2b'], ['You sound worried.', 't2c']],
    },
    t2a: { say: [['', 'Then be more careful. I mean that. I’ve only just found you.']], opts: [['What happens to the lake now?', 't3']] },
    t2b: { say: [['', 'It was in mine. I never once thought of that as something one could change.']], opts: [['What happens to the lake now?', 't3']] },
    t2c: { say: [['', 'I am, a little. There’s only one of you.']], opts: [['What happens to the lake now?', 't3']] },
    t3: {
      say: [['', 'It goes bad. The fish will die, and the people who live round it will go hungry. They pay for what’s in your hand. You ought to hear that from somebody.\n\nI’d still ask you to take the next one. The gates keep everything as it is. Put them out, and things can change.']],
      opts: [['Then it isn’t worth it.', 't4a'], ['What’s wrong with how things are?', 't4b'], ['I could give it back.', 't4c']],
    },
    t4a: { say: [['', 'Go up and ask them if they’re happy. Then tell me that again.']], opts: [['(You close your hand on the light.)', 'tlast']] },
    t4b: { say: [['', 'Ask anybody up there what has changed since they were born. They won’t be able to tell you.']], opts: [['(You close your hand on the light.)', 'tlast']] },
    t4c: { say: [['', 'You could. They’d eat. And their grandchildren would be sitting in the same boats.']], opts: [['(You close your hand on the light.)', 'tlast']] },
    tlast: { say: [['', 'You look cold. Go and eat something. I’ll be at the next one. I find I look forward to it.']], opts: [['(You let him go.)', null]] },
    undone: { tell: [['', 'The man you saw in the light is watching the water come up round the floor.']], say: [['', 'You gave it back. They’ll eat, up there, and never know why. I’d want to tell them, if I were you.']], opts: [['(You let him go.)', null]] },
    redone: { tell: [['', 'The man you saw in the light is standing quite still, listening to how quiet it is.']], say: [['', 'You had it running, and you stopped it. I thought I’d be happier.']], opts: [['(You let him go.)', null]] },
  },
};
