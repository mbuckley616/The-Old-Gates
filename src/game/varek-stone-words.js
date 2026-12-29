// What Varek says at the seal of the gate of stone (Session 4083). WORDS ONLY, and drafts, every one: the same as docs/story/talk/draft-varek-gate-stone.json, the page Michael reads and changes on his Dialog tab;
// the `jumps` suite holds the two against each other. What each condition means is said in game/gatetalk.js, and the form is varek-gate-words.js's. He is never named, and nothing of docs/story/varek-first-meeting.md
// is used up. A first line is by what was done at the gates of wind and of water; the row with no condition is for one who has not been to both.
const DRAW = {
  tell: [['', 'Your hand closes on nothing. Your weapon is in his, and he is already holding it out to you.'], ['Your hands are empty', 'You step at him, and you are standing where you were. He has not moved.']],
  say: [['', 'No. But I don’t blame you for it.'], ['You went for him at a gate before', 'I’d have missed that, if you hadn’t.']],
};
export const VAREK_STONE = {
  starts: [
    ['You mended it', 'm1'],
    ['You took its light', 't1'],
    ['You have given back what you took: once', 'undone'],
    ['You have taken what you had mended: once', 'redone'],
  ],
  nodes: {
    m1: {
      tell: [['', 'It is the man you saw in the light. Behind him the giant is up on his knees again, with the mountain in his hands.']],
      say: [['', 'So he’s holding it up again. That was you.'], ['You mended the gates of wind and of water', 'That’s three you’ve mended. I’ve stopped telling myself you’ll get tired of it.'], ['You took the light of the gates of wind and of water', 'You took the light from the other two. And here, with him lying there, you couldn’t do it.'], ['You mended one of those gates and took the light of the other', 'You mended one, and you took one, and now this. I’ve stopped guessing what you’ll do.']],
      opts: [['He got up by himself.', 'm1a'], ['The mountain would have come down.', 'm1b'], ['(You go for your weapon.)', 'mdraw']],
    },
    m1a: { say: [['', 'He did. So does an ox when it sees the yoke. That doesn’t mean it likes it.']], opts: [['What would you have done?', 'm2']] },
    m1b: { say: [['', 'It would. He has held it up since before there were people, and nobody ever offered to take a turn.']], opts: [['What would you have done?', 'm2']] },
    mdraw: { ...DRAW, opts: [['What would you have done here?', 'm2']] },
    m2: {
      say: [['', 'Let the giant put it down. For once in his life he had nothing on his back, and you sent him back to work.\n\nI’m not angry. I thought somebody should say it to you.']],
      opts: [['(You look up at the giant.)', 'm3']],
    },
    m3: {
      tell: [['', 'He looks up too, a long way, and then down at you.']],
      say: [['', 'And you beat him first. I’d have told anybody it couldn’t be done. How did you dare?']],
      opts: [['Somebody had to.', 'm3a'], ['I didn’t think about it.', 'm3b'], ['You could have helped.', 'm3c']],
    },
    m3a: { say: [['', 'Nobody had to. That’s what I like about you.']], opts: [['What is it you want?', 'm4']] },
    m3b: { say: [['', 'No. I’ve done nothing but think about it. That may be where I went wrong.']], opts: [['What is it you want?', 'm4']] },
    m3c: { say: [['', 'I could. I wanted to see if you’d need me. You didn’t.']], opts: [['What is it you want?', 'm4']] },
    m4: {
      say: [['', 'Every gate dark, so that the world can change. I can’t do it. They won’t open for me, and they open for you.\n\nSo I’m asking. Take the next one, and I’ll stand beside you.']],
      opts: [['People would get hurt.', 'm5a'], ['Change into what?', 'm5b'], ['No.', 'm5c']],
    },
    m5a: { say: [['', 'They would. They’re hurt now. They’re only used to it.']], opts: [['(You say nothing.)', 'mlast']] },
    m5b: { say: [['', 'I don’t know. Nobody does. I’d want you there when we find out.']], opts: [['(You say nothing.)', 'mlast']] },
    m5c: { say: [['', 'You didn’t raise your voice. I’ll take that home with me.']], opts: [['(You say nothing.)', 'mlast']] },
    mlast: { say: [['', 'When you’re in bed tonight, and warm, think about him. He’ll still be holding it.']], opts: [['(You let him go.)', null]] },
    t1: {
      tell: [['', 'It is the man you saw in the light. Behind him the mountain has come down on the giant. He is not smiling.']],
      say: [['', 'He didn’t get out from under it.'], ['You mended the gates of wind and of water', 'You mended the other two. And then you did it here, where it costs the most.'], ['You took the light of the gates of wind and of water', 'That’s all three. I ought to be pleased. Give me a minute.'], ['You mended one of those gates and took the light of the other', 'You mended one, and you took one, and now this. I’d like to know how you decide.']],
      opts: [['Is he dead?', 't1a'], ['He was in my way.', 't1b'], ['(You go for your weapon.)', 'tdraw']],
    },
    t1a: { say: [['', 'I don’t know. He has held that up since before there were people. I’d hoped he would crawl out.']], opts: [['You’re sorry for him.', 't2']] },
    t1b: { say: [['', 'He was in mine, too. I wouldn’t say it so loudly in front of him.']], opts: [['You’re sorry for him.', 't2']] },
    tdraw: { ...DRAW, opts: [['Are you sorry for the giant?', 't2']] },
    t2: {
      say: [['', 'Yes. I’d still want it done. He would never have put it down by himself.\n\nThe city pays too. The peak has dropped, and people’s walls will crack. You ought to know that.']],
      opts: [['(You look at the giant.)', 't3']],
    },
    t3: {
      tell: [['', 'He looks back at the giant, and then at you.']],
      say: [['', 'And you beat him first. I’d have told anybody it couldn’t be done. How did you dare?']],
      opts: [['Somebody had to.', 't3a'], ['I didn’t think about it.', 't3b'], ['You could have helped.', 't3c']],
    },
    t3a: { say: [['', 'Nobody had to. That’s what I like about you.']], opts: [['What is it you want?', 't4']] },
    t3b: { say: [['', 'No. I’ve done nothing but think about it. That may be where I went wrong.']], opts: [['What is it you want?', 't4']] },
    t3c: { say: [['', 'I could. I wanted to see if you’d need me. You didn’t.']], opts: [['What is it you want?', 't4']] },
    t4: {
      say: [['', 'Every gate dark, so that the world can change. They won’t open for me, and they open for you.\n\nI used to think only about the gates. Now I think about you. I’m not sure that’s good for me.']],
      opts: [['Change into what?', 't5a'], ['And if I stop here?', 't5b'], ['I could give it back.', 't5c']],
    },
    t5a: { say: [['', 'I don’t know. Nobody does. I’d want you there when we find out.']], opts: [['(You look at your hand.)', 'tlast']] },
    t5b: { say: [['', 'Then I’ll be sorry. But you don’t like to leave a thing half done.']], opts: [['(You look at your hand.)', 'tlast']] },
    t5c: { say: [['', 'You could. He might even get up, and hold out his hands for the mountain. Ask yourself if that’s kind.']], opts: [['(You look at your hand.)', 'tlast']] },
    tlast: { say: [['', 'Come away from here soon. You don’t have to keep looking at him. I will.']], opts: [['(You let him go.)', null]] },
    undone: { tell: [['', 'The giant is up on his knees again, with the mountain in his hands. The man you saw in the light is watching him do it.']], say: [['', 'You gave it back, and he got up. After all that, he got up.']], opts: [['(You let him go.)', null]] },
    redone: { tell: [['', 'The mountain has come down on the giant. The man you saw in the light is standing with his back to it.']], say: [['', 'You had him on his feet again, and then you did that. I’m not sure I could have.']], opts: [['(You let him go.)', null]] },
  },
};
